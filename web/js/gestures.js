// Turns fingers on the pad into pointer actions.
import { $, D, S } from './state.js';
import { claimSize, pan, zoomAt } from './view.js';
import { LEFT, RIGHT, moveBy, place, button, click, drag, releaseAll, startScroll, scrollBy, coast, stopCoasting } from './pointer.js';

const pad = $('pad');
const HOLD = 450, DOUBLE = 300;   // milliseconds

const fingers = new Map();
let g = null;                     // the gesture in progress
let holdTimer = 0, lastTap = { t: -1e9, x: 0, y: 0 };

function pair() {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
}

export function cancelGesture() {
  clearTimeout(holdTimer);
  fingers.clear();
  g = null;
  releaseAll();
}

// A real mouse, on a computer or a tablet.
function mouse(e) {
  pad.style.cursor = 'none';
  place(e.clientX, e.clientY);
  if (e.type === 'pointerdown') claimSize();
  const bit = [1, 2, 4][e.button];
  if (e.type !== 'pointermove' && bit) button(bit, e.type === 'pointerdown');
}

function onHold() {
  if (!g || g.fingers !== 1 || g.moved) return;
  if (S.mode === 'pad') {
    g.mode = 'drag';
    drag(true);
  } else {
    g.mode = 'done';
    click(RIGHT);
  }
}

pad.addEventListener('pointerdown', e => {
  e.preventDefault();
  stopCoasting();
  try { pad.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse') return mouse(e);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });

  if (fingers.size === 1) {
    claimSize();
    const near = Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < (S.mode === 'pad' ? 120 : 28);
    g = { t: e.timeStamp, x: e.clientX, y: e.clientY, fingers: 1, moved: false, mode: '',
          again: near && e.timeStamp - lastTap.t < DOUBLE, vx: 0, vy: 0 };
    if (D.moving) {
      g.mode = 'move';
      return;
    }
    if (S.mode === 'direct' && !g.again) place(e.clientX, e.clientY);
    holdTimer = setTimeout(onHold, HOLD);
  } else if (g) {
    clearTimeout(holdTimer);
    if (g.mode === 'drag') drag(false);
    g.fingers = Math.max(g.fingers, fingers.size);
    if (fingers.size === 2) {
      g.mode = '';
      g.start = g.prev = g.sample = pair();
      g.sampleT = e.timeStamp;
      startScroll();
    }
  }
});

function oneFinger(e, f) {
  const dx = e.clientX - f.x, dy = e.clientY - f.y, dt = e.timeStamp - f.t;
  if (g.mode === 'done') return;
  if (!g.moved && !g.mode) {
    if (Math.hypot(dx, dy) < 6) return;
    clearTimeout(holdTimer);
    if (g.again || S.mode === 'direct') {
      g.mode = 'drag';
      drag(true);
    }
  }
  g.moved = true;
  Object.assign(f, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  if (g.mode === 'move') pan(dx, dy);
  else if (S.mode === 'direct') place(e.clientX, e.clientY);
  else moveBy(dx, dy, dt);
}

function twoFingers(e) {
  const now = pair();
  if (!g.mode) {
    if (Math.abs(now.d - g.start.d) > 24) g.mode = 'pinch';
    else if (Math.hypot(now.x - g.start.x, now.y - g.start.y) > 9)
      g.mode = D.moving || (S.mode === 'direct' && D.zoom > 1.02) ? 'pan' : 'scroll';
    else return;
    g.moved = true;
    g.prev = g.sample = now;
    g.sampleT = e.timeStamp;
    return;
  }
  const dx = now.x - g.prev.x, dy = now.y - g.prev.y;
  if (g.mode === 'pinch') {
    const r = pad.getBoundingClientRect();
    zoomAt(D.zoom * now.d / Math.max(g.prev.d, 1), now.x - r.left, now.y - r.top);
    pan(dx, dy);
  } else if (g.mode === 'pan') {
    pan(dx, dy);
  } else {
    scrollBy(dx, dy);
    const dt = e.timeStamp - g.sampleT;
    if (dt >= 8) {
      g.vx = .6 * g.vx + .4 * (now.x - g.sample.x) / dt;
      g.vy = .6 * g.vy + .4 * (now.y - g.sample.y) / dt;
      g.sample = now;
      g.sampleT = e.timeStamp;
    }
  }
  g.prev = now;
}

pad.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') return mouse(e);
  const f = fingers.get(e.pointerId);
  if (!f || !g) return;
  if (g.fingers === 1) return oneFinger(e, f);
  Object.assign(f, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  if (fingers.size === 2 && g.start) twoFingers(e);
});

function onUp(e) {
  if (e.pointerType === 'mouse') return mouse(e);
  if (!fingers.delete(e.pointerId) || !g) return;
  const lifted = e.type === 'pointerup';
  if (g.mode === 'scroll' && fingers.size === 1 && lifted && e.timeStamp - g.sampleT < 60) coast(g.vx, g.vy);
  if (fingers.size) return;
  clearTimeout(holdTimer);
  const done = g;
  g = null;
  if (done.mode === 'drag') return drag(false);
  if (!lifted || done.mode || done.moved || e.timeStamp - done.t > HOLD) return;
  if (done.fingers === 1) {
    click(LEFT);
    lastTap = { t: e.timeStamp, x: done.x, y: done.y };
  } else if (done.fingers === 2) {
    click(RIGHT);
  }
}
pad.addEventListener('pointerup', onUp);
pad.addEventListener('pointercancel', onUp);

pad.addEventListener('wheel', e => {
  e.preventDefault();
  const k = (e.deltaMode ? 18 : .5) * (S.natural ? -1 : 1);
  scrollBy(e.deltaX * k, e.deltaY * k);
}, { passive: false });
for (const type of ['touchstart', 'touchmove', 'mousedown', 'contextmenu'])
  pad.addEventListener(type, e => e.preventDefault(), { passive: false });
// Only the panels and the key bar may scroll. Anything else would drag the whole page on iOS.
document.addEventListener('touchmove', e => {
  const panel = e.target.closest?.('#sheet');
  if (panel ? panel.scrollHeight <= panel.clientHeight && e.target.type !== 'range' : !e.target.closest?.('#bar')) e.preventDefault();
}, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('blur', cancelGesture);
