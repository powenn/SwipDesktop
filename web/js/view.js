// Where and how large the desktop is drawn, and the pointer picture on top of it.
import RFB from '../vendor/novnc/core/rfb.js';
import { $, clamp, el, scale, density, D, S } from './state.js';
import { sendSoon } from './pointer.js';

const view = $('view'), stage = $('stage'), cur = $('cur'), txt = $('txt');

// The desktop is resized to the visible area, also while the keyboard is open.
let timer = 0, tries = 0;
export function wantSize() {
  clearTimeout(timer);
  tries = 0;
  timer = setTimeout(applySize, 300);
}
// The key bar floats over the desktop. Only while typing does the desktop end above it,
// so that the last lines of a terminal stay visible.
const covered = () => $('bar').offsetHeight;   // 0 when hidden
// On a phone held sideways too little would be left. There the desktop keeps its size and the
// view shows the part around the pointer.
let fullHeight = 0, lastWidth = 0, idleHeight = 0;
const sideways = () => D.keyboard && fullHeight < 500 && innerWidth > fullHeight && idleHeight > 0;
const room = () => sideways() ? idleHeight : view.clientHeight - (D.keyboard ? covered() : 0);

const wanted = () => [view.clientWidth, room()].map(n => Math.round(n * density() / 2) * 2);
// With several devices connected, the desktop follows the one being used.
export function claimSize() {
  const [w, h] = wanted();
  if (D.live && (w !== D.w || h !== D.h)) wantSize();
}
function applySize() {
  if (!D.live) return;
  if (!D.rfb._supportsSetDesktopSize) {
    if (++tries < 20) timer = setTimeout(applySize, 250);
    return;
  }
  const [w, h] = wanted();
  if (w < 200 || h < 160 || (w === D.w && h === D.h)) return;
  RFB.messages.setDesktopSize(D.rfb._sock, w, h, D.rfb._screenID, D.rfb._screenFlags);
}

export function layout(follow = S.mode === 'pad') {
  const vw = view.clientWidth, vh = view.clientHeight, bottom = vh - covered();
  D.fit = Math.min(vw / D.w, room() / D.h);
  if (D.keyboard && D.w * D.fit < vw * .9) D.fit = vw / D.w;   // until the resize arrives
  const s = scale(), w = D.w * s, h = D.h * s;
  if (follow) {
    // Zoomed in, keep the pointer well inside the view; otherwise only clear of the bar.
    const mx = D.zoom > 1 ? vw * .2 : 0, my = sideways() ? bottom / 3 : D.zoom > 1 ? vh * .2 : 16;
    D.px = clamp(D.px, mx - D.x * s, vw - mx - D.x * s);
    D.py = clamp(D.py, my - D.y * s, bottom - my - D.y * s);
  }
  const left = Math.max(0, (vw - w) / 2), top = Math.max(0, (room() - h) / 2);
  D.px = clamp(D.px, Math.min(left, vw - w), left);
  D.py = clamp(D.py, Math.min(top, bottom - h), top);   // the end of the desktop can move above the bar
  stage.style.transform = `translate(${D.px}px,${D.py}px) scale(${s})`;
  // The pointer follows the display size, but not zooming, where it would cover too much.
  cur.style.transform = `translate(${D.px + D.x * s}px,${D.py + D.y * s}px) scale(${S.size / 100})`;
}

// Moving the view by hand takes the pointer along, so it never ends up off screen.
export function pan(dx, dy) {
  const vw = view.clientWidth, vh = view.clientHeight;
  D.px += dx;
  D.py += dy;
  layout(false);
  if (S.mode !== 'pad') return;
  const s = scale();
  const x = clamp(D.x, (vw * .2 - D.px) / s, (vw * .8 - D.px) / s);
  const y = clamp(D.y, (vh * .2 - D.py) / s, (vh - covered() - vh * .2 - D.py) / s);
  if (x === D.x && y === D.y) return;
  D.x = clamp(x, 0, D.w - 1);
  D.y = clamp(y, 0, D.h - 1);
  layout(false);
  sendSoon();
}

export function zoomAt(zoom, ax = view.clientWidth / 2, ay = view.clientHeight / 2) {
  zoom = clamp(zoom, 1, 5);
  const k = zoom / D.zoom;
  D.zoom = zoom;
  pan((ax - D.px) * (1 - k), (ay - D.py) * (1 - k));
}

export function resized(w, h) {
  stage.style.width = w + 'px';
  stage.style.height = h + 'px';
  D.x = D.x / D.w * w;
  D.y = D.y / D.h * h;
  D.w = w;
  D.h = h;
  layout();
}

export function drawCursor(rgba, hotx, hoty, w, h) {
  const canvas = $('shape');
  let visible = false;
  for (let i = 3; i < rgba.length && !visible; i += 4) visible = rgba[i] > 0;
  canvas.hidden = !visible;
  $('arrow').toggleAttribute('hidden', visible);
  if (!visible) return;
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
  canvas.style.transform = `translate(${-hotx}px,${-hoty}px)`;
}

export function clickRing(right) {
  const ring = el('div', { className: right ? 'ring r' : 'ring' });
  ring.style.left = D.px + D.x * scale() + 'px';
  ring.style.top = D.py + D.y * scale() + 'px';
  view.append(ring);
  setTimeout(() => ring.remove(), 400);
}

// Follow the visual viewport: iOS shrinks it when the keyboard opens.
export function fitWindow() {
  const v = window.visualViewport, h = v ? v.height : innerHeight, top = v ? v.offsetTop : 0;
  if (innerWidth !== lastWidth) {
    lastWidth = innerWidth;
    fullHeight = h;
  }
  fullHeight = Math.max(fullHeight, h);
  const before = D.keyboard;
  D.keyboard = document.activeElement === txt && fullHeight - h > 120;
  document.body.classList.toggle('kb', D.keyboard);
  for (const e of [$('app'), $('shade')]) {
    e.style.height = h + 'px';
    e.style.top = top + 'px';
    e.style.bottom = 'auto';
  }
  scrollTo(0, 0);
  if (!D.keyboard) idleHeight = view.clientHeight;
  if (D.keyboard && !before && sideways()) layout(true);
  else layout();
  wantSize();
}
(window.visualViewport || window).addEventListener('resize', fitWindow);
window.visualViewport?.addEventListener('scroll', fitWindow);
addEventListener('resize', fitWindow);
txt.addEventListener('blur', () => setTimeout(fitWindow, 60));
