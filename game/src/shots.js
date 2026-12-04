// The screenshot scenes behind ?shot=start|play|mid|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot (fly toward the nearest unsurveyed world,
// scan it in range, hold a slow pass to survey it, detour for fuel when low), so every frame is
// what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, scan, stepWorld } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 45;
const MID_SECONDS = 150;
const END_LIMIT_SECONDS = 1200;
const SAMPLE = STEP;

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** The autopilot's next control: chase a velocity that points at the target and slows near it. */
function autopilot(state) {
  const ship = state.ship;
  let target = null;
  let targetKind = 'planet';
  if (state.fuel < 30) {
    let best = null;
    let bestD = Infinity;
    for (const c of state.canisters) {
      if (c.taken) continue;
      const d = Math.hypot(c.x - ship.x, c.y - ship.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best && state.fuel < 55) { target = best; targetKind = 'canister'; }
  }
  if (!target) {
    let best = null;
    let bestD = Infinity;
    for (const planet of state.planets) {
      if (planet.done) continue;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (d < bestD) { bestD = d; best = planet; }
    }
    target = best;
  }
  if (!target) return { thrust: false, turn: 0, brake: true };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Aim at the planet's edge, not its centre, so the survey pass starts in range.
  const aimDist = targetKind === 'planet' ? Math.max(0, dist - (target.radius + 20)) : dist;
  const wantSpeed = Math.min(200, Math.max(36, aimDist * 0.45));
  const wantVx = (dx / dist) * wantSpeed;
  const wantVy = (dy / dist) * wantSpeed;
  const errX = wantVx - ship.vx;
  const errY = wantVy - ship.vy;
  const err = Math.hypot(errX, errY);
  if (err < 18) return { thrust: false, turn: 0, brake: false };
  const wantAngle = Math.atan2(errY, errX);
  const diff = angleDiff(ship.angle, wantAngle);
  return {
    thrust: Math.abs(diff) < 0.8,
    turn: Math.abs(diff) > 0.1 ? Math.sign(diff) : 0,
    brake: false,
  };
}

/** Scan whenever a world is in range, exactly as a player pressing E would. */
function maybeScan(state) {
  for (const planet of state.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
    if (d < 340 + planet.radius) { scan(state); return; }
  }
}

/**
 * Set `world` to the named scene (start, play, mid or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name !== 'play' && name !== 'mid' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) stepWorld(world, SAMPLE, { thrust: false, turn: 0, brake: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'mid' ? MID_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    maybeScan(state);
    events = stepWorld(world, SAMPLE, autopilot(state));
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break;
    if (name === 'mid' && state.surveyed >= 2) break;
  }
  if (state.won) return { screen: SCREEN_COMPLETE, best: state.score };
  if (state.over) return { screen: SCREEN_OVER, best: state.score };
  return { screen: SCREEN_PLAY, best: state.score };
}
