// Keyboard and mouse, both first-class: arrows or WASD to fly, E or Space to scan, the mouse
// to steer toward a point, and clicks on the on-screen buttons.
import { SCAN_BUTTON } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  const keys = new Set();
  const actions = { bits: 0 };
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === 'Enter' || key === ' ') actions.bits |= ACTION_CONFIRM;
    if (key === 'p' || key === 'Escape') actions.bits |= ACTION_PAUSE;
    if (key === 'e') actions.bits |= ACTION_SCAN;
    if (key === 'r') actions.bits |= ACTION_RESTART;
    if (key === 'm') actions.bits |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
    actions.bits |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });
  window.addEventListener('pointermove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
  });

  /** The held keys and mouse as a flight control: { thrust, turn, brake }. */
  function direction(ship, camX, camY) {
    let turn = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) turn -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) turn += 1;
    let thrust = keys.has('w') || keys.has('ArrowUp');
    if (mouseDown) {
      // Steer toward the pointer and burn while the nose is roughly on it.
      const dx = mouseX - (ship.x - camX);
      const dy = mouseY - (ship.y - camY);
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turn = Math.abs(diff) > 0.12 ? Math.sign(diff) : 0;
      thrust = Math.abs(diff) < 0.9;
    }
    return { thrust, turn, brake: keys.has('s') || keys.has('ArrowDown') };
  }

  function takeActions() {
    const bits = actions.bits;
    actions.bits = 0;
    return bits;
  }

  /** True when the pointer is over the HUD's SCAN button right now. */
  function scanButtonHit() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const bx = w - SCAN_BUTTON.marginRight - SCAN_BUTTON.width;
    const by = h - SCAN_BUTTON.marginBottom - SCAN_BUTTON.height - 160;
    return mouseX >= bx && mouseX <= bx + SCAN_BUTTON.width && mouseY >= by && mouseY <= by + SCAN_BUTTON.height;
  }

  return { direction, takeActions, scanButtonHit };
}
