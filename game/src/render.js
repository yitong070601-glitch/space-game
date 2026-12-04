// Everything the eye sees: the starfield, the six worlds, the survey ship, the HUD with its
// fuel and resource figures, the discovery log, the minimap, and the title / pause / end screens.
import { SCAN_BUTTON, SCAN_RANGE, SHIP, STATION, WORLD } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

const RESOURCE_COLOR = { ore: '#e8b64c', ice: '#7fd4f2', data: '#c39bf0' };

function planetCraters(random, planet) {
  const craters = [];
  const count = planet.kind === 'volcanic' ? 5 : planet.kind === 'ice' ? 4 : 7;
  for (let i = 0; i < count; i += 1) {
    const a = random.range(0, Math.PI * 2);
    const r = random.range(0, planet.radius * 0.55);
    craters.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, radius: random.range(planet.radius * 0.08, planet.radius * 0.2) });
  }
  return craters;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const decoration = new Map();
  let width = 0;
  let height = 0;
  let stars = [];
  let nebulae = [];

  function buildBackdrop(seed) {
    const random = createRandom(seed ^ 0x5eed);
    stars = [];
    for (let i = 0; i < 420; i += 1) {
      stars.push({
        x: random.range(0, WORLD.width),
        y: random.range(0, WORLD.height),
        size: random.range(0.6, 2.2),
        twinkle: random.range(0, Math.PI * 2),
        layer: random.next() < 0.5 ? 0.25 : 0.55,
      });
    }
    nebulae = [];
    const hues = ['#1d3a6e', '#3d2360', '#0e4a3a', '#5e1f08'];
    for (let i = 0; i < 14; i += 1) {
      nebulae.push({
        x: random.range(0, WORLD.width),
        y: random.range(0, WORLD.height),
        radius: random.range(180, 420),
        color: hues[i % hues.length],
      });
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawShip(state, camX, camY) {
    const ship = state.ship;
    const x = ship.x - camX;
    const y = ship.y - camY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 14 + Math.random() * 10;
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flicker, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    // The Kestrel: a dart hull with swept wings, pale against the dark.
    ctx.fillStyle = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0 ? '#ffd9a0' : '#e8eef7';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f7fd0';
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlanet(planet, camX, camY, time) {
    const x = planet.x - camX;
    const y = planet.y - camY;
    if (x < -planet.radius - 40 || x > width + planet.radius + 40 || y < -planet.radius - 40 || y > height + planet.radius + 40) return;
    if (!decoration.has(planet.id)) decoration.set(planet.id, planetCraters(createRandom(planet.x * 7 + planet.y), planet));
    const grad = ctx.createRadialGradient(x - planet.radius * 0.35, y - planet.radius * 0.35, planet.radius * 0.1, x, y, planet.radius);
    grad.addColorStop(0, planet.color);
    grad.addColorStop(1, planet.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks: craters, bands, or the anomaly's ring.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (const c of decoration.get(planet.id)) {
      ctx.beginPath();
      ctx.arc(x + c.x, y + c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.kind === 'volcanic') {
      ctx.strokeStyle = 'rgba(255,120,40,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - planet.radius * 0.6, y + planet.radius * 0.2);
      ctx.quadraticCurveTo(x, y - planet.radius * 0.1, x + planet.radius * 0.55, y + planet.radius * 0.35);
      ctx.stroke();
    }
    if (planet.kind === 'ocean' || planet.kind === 'garden') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y - planet.radius * 0.25, planet.radius * 0.9, planet.radius * 0.22, -0.3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (planet.kind === 'anomaly') {
      ctx.strokeStyle = 'rgba(195,155,240,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, planet.radius * 1.5, planet.radius * 0.45, -0.4 + Math.sin(time * 0.3) * 0.05, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (planet.kind === 'mineral') {
      ctx.fillStyle = 'rgba(255,230,150,0.8)';
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 20);
      ctx.lineTo(x + 14, y - 8);
      ctx.lineTo(x + 22, y + 16);
      ctx.closePath();
      ctx.fill();
    }
    // Survey progress ring and the surveyed tick.
    if (planet.survey > 0 && !planet.done) {
      ctx.strokeStyle = '#7fd4f2';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, planet.radius + 10, -Math.PI / 2, -Math.PI / 2 + planet.survey * Math.PI * 2);
      ctx.stroke();
    }
    if (planet.done) {
      ctx.strokeStyle = '#7de08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, planet.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7de08a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', x, y - planet.radius - 14);
    }
    // Name and, once scanned, what it holds — readable even at a glance.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, x, y + planet.radius + 24);
    if (planet.scanned && !planet.done) {
      ctx.fillStyle = RESOURCE_COLOR[planet.resource];
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${planet.amount} ${planet.resource === 'ore' ? 'ORE' : planet.resource === 'ice' ? 'ICE' : 'DATA'}`, x, y + planet.radius + 44);
    }
  }

  function drawStation(state, camX, camY, time) {
    const x = STATION.x - camX;
    const y = STATION.y - camY;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 0.2) * 0.06);
    ctx.strokeStyle = '#9fb4d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#22344f';
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius - 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fd4f2';
    ctx.fillRect(-STATION.radius - 26, -5, 26, 10);
    ctx.fillRect(STATION.radius, -5, 26, 10);
    ctx.fillStyle = '#e8eef7';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Meridian Station', x, y + STATION.radius + 24);
    ctx.fillStyle = '#7fd4f2';
    ctx.font = '14px sans-serif';
    ctx.fillText('dock slow to refuel + repair', x, y + STATION.radius + 44);
  }

  function drawMinimap(state) {
    const mw = 216;
    const mh = 152;
    const mx = width - mw - 16;
    const my = height - mh - 16;
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    roundRect(mx, my, mw, mh, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,170,220,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = '#7fd4f2';
    ctx.fillRect(mx + STATION.x * sx - 3, my + STATION.y * sy - 3, 6, 6);
    for (const planet of state.planets) {
      ctx.fillStyle = planet.done ? '#7de08a' : planet.scanned ? planet.color : '#5a6b8a';
      ctx.beginPath();
      ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.done ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const c of state.canisters) {
      if (c.taken) continue;
      ctx.fillStyle = '#e8b64c';
      ctx.fillRect(mx + c.x * sx - 2, my + c.y * sy - 2, 4, 4);
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HALCYON REACH', mx + 6, my + 13);
  }

  function bar(x, y, w, h, fraction, color, label, valueText) {
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    roundRect(x - 6, y - 6, w + 12, h + 26, 8);
    ctx.fill();
    ctx.fillStyle = '#9fb4d8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y + 1);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y + 1);
    ctx.fillStyle = '#1c2a44';
    roundRect(x, y + 6, w, h, 4);
    ctx.fill();
    ctx.fillStyle = color;
    if (fraction > 0) {
      roundRect(x, y + 6, Math.max(6, w * fraction), h, 4);
      ctx.fill();
    }
  }

  function drawHud(state, screen) {
    // Top-left: fuel and hull.
    bar(16, 20, 210, 12, state.fuel / SHIP.fuelMax, state.fuel < 25 ? '#e05a2a' : '#e8b64c', 'FUEL', `${Math.ceil(state.fuel)}`);
    bar(16, 64, 210, 12, state.hull / SHIP.hullMax, state.hull < 35 ? '#e05a2a' : '#7de08a', 'HULL', `${Math.ceil(state.hull)}`);
    if (state.docked) {
      ctx.fillStyle = '#7fd4f2';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DOCKED — refuelling + repairs', 16, 118);
    }
    if (state.fuel <= 0) {
      ctx.fillStyle = '#ff8a5c';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('OUT OF FUEL — coast to the station or a canister', 16, 118);
    }
    // Top-centre: the mission objective.
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    roundRect(width / 2 - 150, 14, 300, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SURVEY ${state.surveyed} / 6 WORLDS`, width / 2, 30);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '13px sans-serif';
    const minutes = Math.floor(state.time / 60);
    const seconds = Math.floor(state.time % 60).toString().padStart(2, '0');
    ctx.fillText(`MISSION TIME ${minutes}:${seconds}`, width / 2, 47);
    // Top-right: the resources and the score.
    ctx.fillStyle = 'rgba(8,14,28,0.9)';
    roundRect(width - 246, 14, 230, 92, 8);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = RESOURCE_COLOR.ore;
    ctx.fillText(`ORE  ${state.ore}`, width - 232, 36);
    ctx.fillStyle = RESOURCE_COLOR.ice;
    ctx.fillText(`ICE  ${state.ice}`, width - 232, 58);
    ctx.fillStyle = RESOURCE_COLOR.data;
    ctx.fillText(`DATA  ${state.data}`, width - 232, 80);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SCORE  ${state.score}`, width - 232, 101);
    // Bottom-left: the discovery log.
    const logLines = state.log.slice(-4);
    ctx.fillStyle = 'rgba(8,14,28,0.88)';
    roundRect(16, height - 30 - logLines.length * 20 - 26, 470, logLines.length * 20 + 30, 8);
    ctx.fill();
    ctx.fillStyle = '#9fb4d8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('— DISCOVERY LOG —', 28, height - 30 - logLines.length * 20 - 8);
    ctx.font = '14px sans-serif';
    logLines.forEach((line, i) => {
      ctx.fillStyle = i === logLines.length - 1 ? '#ffffff' : '#b9c6de';
      ctx.fillText(line, 28, height - 30 - (logLines.length - 1 - i) * 20);
    });
    // Bottom-right: minimap, and above it the SCAN button.
    drawMinimap(state);
    if (screen === SCREEN_PLAY) {
      const bx = width - SCAN_BUTTON.marginRight - SCAN_BUTTON.width;
      const by = height - SCAN_BUTTON.marginBottom - SCAN_BUTTON.height - 160;
      ctx.fillStyle = 'rgba(47,127,208,0.9)';
      roundRect(bx, by, SCAN_BUTTON.width, SCAN_BUTTON.height, 8);
      ctx.fill();
      ctx.strokeStyle = '#bfe3f2';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN  [E]', bx + SCAN_BUTTON.width / 2, by + 28);
    }
  }

  function drawOverlay(title, lines, accent, button) {
    ctx.fillStyle = 'rgba(4,8,18,0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(8,14,28,0.92)';
    roundRect(width / 2 - 330, height / 2 - 210, 660, 420, 14);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, height / 2 - 150);
    ctx.fillStyle = '#dbe4f5';
    ctx.font = '17px sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, height / 2 - 108 + i * 28);
    });
    if (button) {
      ctx.fillStyle = '#2f7fd0';
      roundRect(width / 2 - 110, height / 2 + 130, 220, 52, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(button, width / 2, height / 2 + 163);
    }
  }

  function draw(state, screen, best) {
    resize();
    const camX = Math.max(0, Math.min(WORLD.width - width, state.ship.x - width / 2));
    const camY = Math.max(0, Math.min(WORLD.height - height, state.ship.y - height / 2));
    // Deep space.
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#050914');
    bg.addColorStop(1, '#0a1226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    // Nebulae drift slower than the ship: parallax depth.
    for (const n of nebulae) {
      const nx = n.x * 0.6 - camX * 0.6;
      const ny = n.y * 0.6 - camY * 0.6;
      const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.radius);
      g.addColorStop(0, n.color + '55');
      g.addColorStop(1, n.color + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(nx, ny, n.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of stars) {
      const sx = s.x - camX * s.layer;
      const sy = s.y - camY * s.layer;
      const wrappedX = ((sx % width) + width) % width;
      const wrappedY = ((sy % height) + height) % height;
      const alpha = 0.5 + 0.5 * Math.sin(state.time * 1.5 + s.twinkle);
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.55 * alpha).toFixed(2)})`;
      ctx.fillRect(wrappedX, wrappedY, s.size, s.size);
    }
    // Scan pulse expanding from the ship.
    if (state.scanFlash > 0) {
      const r = (1 - state.scanFlash) * (SCAN_RANGE + 120);
      ctx.strokeStyle = `rgba(127,212,242,${(state.scanFlash * 0.8).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.ship.x - camX, state.ship.y - camY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawStation(state, camX, camY, state.time);
    for (const planet of state.planets) drawPlanet(planet, camX, camY, state.time);
    for (const c of state.canisters) {
      if (c.taken) continue;
      const x = c.x - camX;
      const y = c.y - camY;
      ctx.fillStyle = '#e8b64c';
      roundRect(x - 9, y - 13, 18, 26, 4);
      ctx.fill();
      ctx.fillStyle = '#1c2a44';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('F', x, y + 5);
    }
    for (const rock of state.asteroids) {
      const x = rock.x - camX;
      const y = rock.y - camY;
      if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.angle);
      ctx.fillStyle = '#6b5a4a';
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const r = rock.radius * rock.crags[i % 4];
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawShip(state, camX, camY);
    drawHud(state, screen);

    if (screen === SCREEN_TITLE) {
      drawOverlay('ASTRAL SURVEY', [
        'Chart the Halcyon Reach — six worlds, one small ship.',
        'Scan each world to learn what it holds, then hold a slow,',
        'close pass to survey it. Fuel is precious: canisters drift',
        'in the dark, and Meridian Station refuels the docked.',
        'W / ↑ thrust    A D steer    S brake    E scan',
        'Hold the mouse to fly toward it — or click SCAN.',
        'Survey all six worlds to complete the mission.',
        `Best score: ${best}`,
      ], '#7fd4f2', 'LAUNCH  [Enter]');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', [
        'The Reach waits for no one — except now.',
        'Press P or Enter to keep flying.',
      ], '#9fb4d8', 'RESUME');
    } else if (screen === SCREEN_OVER) {
      drawOverlay('MISSION LOST', [
        state.overReason,
        `Worlds surveyed: ${state.surveyed} / 6     Score: ${state.score}`,
        `Ore ${state.ore}   Ice ${state.ice}   Data ${state.data}`,
        'The Kestrel will fly again.',
      ], '#e05a2a', 'FLY AGAIN  [R]');
    } else if (screen === SCREEN_COMPLETE) {
      const minutes = Math.floor(state.time / 60);
      const seconds = Math.floor(state.time % 60).toString().padStart(2, '0');
      drawOverlay('MISSION COMPLETE', [
        'All six worlds of the Halcyon Reach surveyed.',
        `Time ${minutes}:${seconds}     Score: ${state.score}`,
        `Ore ${state.ore}   Ice ${state.ice}   Data ${state.data}`,
        `Best score: ${Math.max(best, state.score)}`,
      ], '#7de08a', 'SURVEY AGAIN  [R]');
    }
  }

  return { draw, buildBackdrop, resize };
}
