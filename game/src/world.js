// The survey itself: ship physics, planets to scan and survey, fuel, hull, asteroids, the
// discovery log and the win/lose conditions. No drawing here, only state and rules.
import {
  ASTEROID_COUNT, CANISTER_FUEL, CANISTERS, PLANETS, SCAN_RANGE, SHIP, STATION,
  SURVEY_RANGE, SURVEY_SECONDS, SURVEY_SPEED, WORLD,
} from './config.js';

export const EVENT_SURVEY = 1;
export const EVENT_SCAN = 2;
export const EVENT_HIT = 4;
export const EVENT_CANISTER = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;

const LOG_MAX = 6;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh survey run: ship beside Meridian Station, nothing surveyed yet, log open. */
export function createWorld(random) {
  const asteroids = [];
  let guard = 0;
  while (asteroids.length < ASTEROID_COUNT && guard < 4000) {
    guard += 1;
    const x = random.range(140, WORLD.width - 140);
    const y = random.range(140, WORLD.height - 140);
    if (distance(x, y, STATION.x, STATION.y) < 320) continue;
    let clear = true;
    for (const planet of PLANETS) {
      if (distance(x, y, planet.x, planet.y) < planet.radius + 190) { clear = false; break; }
    }
    if (!clear) continue;
    asteroids.push({
      x, y,
      radius: random.range(12, 30),
      vx: random.range(-14, 14),
      vy: random.range(-14, 14),
      spin: random.range(-0.6, 0.6),
      angle: random.range(0, Math.PI * 2),
      crags: [random.range(0.75, 1), random.range(0.75, 1), random.range(0.75, 1), random.range(0.75, 1)],
    });
  }

  const state = {
    time: 0,
    ship: { x: STATION.x, y: STATION.y + 150, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    ore: 0,
    ice: 0,
    data: 0,
    score: 0,
    surveyed: 0,
    planets: PLANETS.map((p) => ({ ...p, scanned: false, done: false, survey: 0 })),
    canisters: CANISTERS.map((c) => ({ ...c, taken: false })),
    asteroids,
    particles: [],
    log: [],
    over: false,
    overReason: '',
    won: false,
    stranded: 0,
    invulnerable: 0,
    docked: false,
    scanFlash: 0,
  };
  addLog(state, 'Survey launched from Meridian Station.');
  addLog(state, 'Six worlds to chart. Scan them, then survey up close.');
  return { state, random };
}

export function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > LOG_MAX) state.log.shift();
}

function resourceLabel(kind) {
  return kind === 'ore' ? 'Ore' : kind === 'ice' ? 'Ice' : 'Data';
}

function addResource(state, kind, amount) {
  if (kind === 'ore') state.ore += amount;
  else if (kind === 'ice') state.ice += amount;
  else state.data += amount;
}

/** The ship's scan: the nearest unscanned world inside range gives up its secret. */
export function scan(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of state.planets) {
    if (planet.scanned) continue;
    const d = distance(state.ship.x, state.ship.y, planet.x, planet.y);
    if (d < SCAN_RANGE + planet.radius && d < bestDistance) {
      best = planet;
      bestDistance = d;
    }
  }
  if (!best) return 0;
  best.scanned = true;
  state.scanFlash = 0.9;
  addLog(state, `Scanned ${best.name} — ${best.blurb}; holds ${best.amount} ${resourceLabel(best.resource)}.`);
  return EVENT_SCAN;
}

/** One fixed step of the survey. `controls` is { thrust, turn, brake } from keyboard or mouse. */
export function stepWorld(world, dt, controls) {
  const state = world.state;
  if (state.over || state.won) return 0;
  let events = 0;
  state.time += dt;
  const ship = state.ship;

  // Steering and thrust: the ship keeps its momentum, so every burn is a commitment.
  ship.angle += controls.turn * SHIP.turn * dt;
  const wantThrust = controls.thrust && state.fuel > 0;
  ship.thrusting = wantThrust;
  if (wantThrust) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
    spawnExhaust(state);
  }
  if (controls.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has edges: bounce softly off them rather than vanishing.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Meridian Station: dock slow and it refuels and patches the hull.
  const stationDistance = distance(ship.x, ship.y, STATION.x, STATION.y);
  state.docked = stationDistance < STATION.radius + 30 && speed < 60;
  if (state.docked) {
    if (state.fuel < SHIP.fuelMax) state.fuel = Math.min(SHIP.fuelMax, state.fuel + 30 * dt);
    if (state.hull < SHIP.hullMax) state.hull = Math.min(SHIP.hullMax, state.hull + 6 * dt);
  }

  // Survey: hold a slow, close pass over an unscanned world and its survey completes.
  for (const planet of state.planets) {
    if (planet.done) continue;
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    const near = d < planet.radius + SURVEY_RANGE;
    if (near && speed < SURVEY_SPEED) {
      planet.survey += dt / SURVEY_SECONDS;
      if (planet.survey >= 1) {
        planet.done = true;
        planet.survey = 0;
        if (!planet.scanned) planet.scanned = true;
        state.surveyed += 1;
        addResource(state, planet.resource, planet.amount);
        state.score += 100 + planet.amount;
        addLog(state, `Surveyed ${planet.name} — +${planet.amount} ${resourceLabel(planet.resource)}. (${state.surveyed}/6 worlds)`);
        spawnBurst(state, planet.x, planet.y, planet.color);
        events |= EVENT_SURVEY;
        if (state.surveyed === state.planets.length) {
          state.won = true;
          state.score += Math.max(0, Math.round(900 - state.time)) * 2;
          addLog(state, 'All six worlds surveyed. Mission complete!');
          events |= EVENT_WIN;
        }
      }
    } else {
      planet.survey = Math.max(0, planet.survey - dt * 0.5);
    }
  }

  // Fuel canisters: fly through one and it is yours.
  for (const canister of state.canisters) {
    if (canister.taken) continue;
    if (distance(ship.x, ship.y, canister.x, canister.y) < 34) {
      canister.taken = true;
      state.fuel = Math.min(SHIP.fuelMax, state.fuel + CANISTER_FUEL);
      addLog(state, `Fuel canister secured — +${CANISTER_FUEL} fuel.`);
      events |= EVENT_CANISTER;
    }
  }

  // Asteroids drift, spin, and hurt when the ship blunders into one.
  state.invulnerable = Math.max(0, state.invulnerable - dt);
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 0) rock.x += WORLD.width;
    if (rock.x > WORLD.width) rock.x -= WORLD.width;
    if (rock.y < 0) rock.y += WORLD.height;
    if (rock.y > WORLD.height) rock.y -= WORLD.height;
    if (state.invulnerable <= 0 && distance(ship.x, ship.y, rock.x, rock.y) < rock.radius + SHIP.radius - 2) {
      state.hull -= SHIP.asteroidDamage;
      state.invulnerable = 1.2;
      // Bounce the ship off the rock so one hit does not become a grind.
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const len = Math.hypot(dx, dy) || 1;
      ship.vx = (dx / len) * 160;
      ship.vy = (dy / len) * 160;
      addLog(state, `Asteroid impact! Hull −${SHIP.asteroidDamage}.`);
      spawnBurst(state, ship.x, ship.y, '#ffb35c');
      events |= EVENT_HIT;
      if (state.hull <= 0) {
        state.hull = 0;
        state.over = true;
        state.overReason = 'Hull destroyed by an asteroid.';
        events |= EVENT_OVER;
        return events;
      }
    }
  }

  // Out of fuel and barely moving, far from help: adrift is game over.
  if (state.fuel <= 0 && speed < 8 && stationDistance > STATION.radius + 60) {
    state.stranded += dt;
    if (state.stranded > 3) {
      state.over = true;
      state.overReason = 'Out of fuel, adrift in the dark.';
      events |= EVENT_OVER;
    }
  } else {
    state.stranded = 0;
  }

  // Particles fade; the scan flash fades.
  state.scanFlash = Math.max(0, state.scanFlash - dt);
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  return events;
}

function spawnExhaust(state) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  state.particles.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    life: 0.45,
    max: 0.45,
    color: '#ffb35c',
    size: 3,
  });
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

function spawnBurst(state, x, y, color) {
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * 90,
      vy: Math.sin(a) * 90,
      life: 0.8,
      max: 0.8,
      color,
      size: 3.5,
    });
  }
}

/** Reset the run in place so restart keeps the same seeded system. */
export function resetWorld(world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
}
