// The remote mouse: moving, clicking, dragging and scrolling.
import RFB from '../vendor/novnc/core/rfb.js';
import { $, clamp, scale, D, S } from './state.js';
import { layout, clickRing } from './view.js';
import { modsDown, modsUp } from './keyboard.js';

export const LEFT = 1, RIGHT = 4;
const UP = 8, DOWN = 16, WHEEL_LEFT = 32, WHEEL_RIGHT = 64;
const NOTCH = 18;   // finger travel, in pixels, for one wheel step

let queued = false;
export function sendNow() {
  queued = false;
  if (D.live) RFB.messages.pointerEvent(D.rfb._sock, Math.round(D.x), Math.round(D.y), D.mask);
}
export function sendSoon() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { if (queued) sendNow(); });
}

function moveTo(x, y) {
  D.x = clamp(x, 0, D.w - 1);
  D.y = clamp(y, 0, D.h - 1);
  layout();
  sendSoon();
}
// Touchpad movement: slow fingers are precise, fast ones cover more ground.
export function moveBy(dx, dy, dt) {
  const speed = Math.hypot(dx, dy) / Math.max(dt, 4);
  const k = S.speed * clamp(.75 + speed * .9, .75, 3) / scale();
  moveTo(D.x + dx * k, D.y + dy * k);
}
export function place(clientX, clientY) {
  const r = $('view').getBoundingClientRect();
  moveTo((clientX - r.left - D.px) / scale(), (clientY - r.top - D.py) / scale());
}

export function button(bit, down) {
  D.mask = down ? D.mask | bit : D.mask & ~bit;
  sendNow();
}
function tap(bit) {
  button(bit, true);
  button(bit, false);
}
export function click(bit) {
  modsDown();
  sendNow();
  tap(bit);
  modsUp();
  clickRing(bit === RIGHT);
}
export function drag(on) {
  if (on === !!(D.mask & LEFT)) return;
  if (on) {
    modsDown();
    sendNow();
  }
  button(LEFT, on);
  if (!on) modsUp();
  $('cur').classList.toggle('drag', on);
}
export function releaseAll() {
  if (D.mask) {
    D.mask = 0;
    sendNow();
  }
  $('cur').classList.remove('drag');
}

let restX = 0, restY = 0, glide = 0;
export function startScroll() { restX = restY = 0; }
export function scrollBy(dx, dy) {
  const f = (S.natural ? 1 : -1) * S.scroll;
  restX += dx * f;
  restY += dy * f;
  for (let n = 0; Math.abs(restY) >= NOTCH && n < 12; n++) {
    tap(restY > 0 ? UP : DOWN);
    restY -= NOTCH * Math.sign(restY);
  }
  for (let n = 0; Math.abs(restX) >= NOTCH && n < 12; n++) {
    tap(restX > 0 ? WHEEL_LEFT : WHEEL_RIGHT);
    restX -= NOTCH * Math.sign(restX);
  }
}
// Keep scrolling after the fingers lift. Velocities are in pixels per millisecond.
export function coast(vx, vy) {
  stopCoasting();
  const v = Math.hypot(vx, vy);
  if (v < .35) return;
  const cap = Math.min(1, 1.8 / v);
  vx *= cap;
  vy *= cap;
  let last = performance.now();
  const step = now => {
    const dt = clamp(now - last, 0, 40), k = Math.exp(-dt / 300);
    last = now;
    vx *= k;
    vy *= k;
    if (Math.hypot(vx, vy) < .06) return;
    scrollBy(vx * dt, vy * dt);
    glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
export function stopCoasting() { cancelAnimationFrame(glide); }
