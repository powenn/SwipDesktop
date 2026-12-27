// The key bar below the desktop. It slides sideways, so keys fire on release.
import { $, clamp, el, set, D, S } from './state.js';
import { zoomAt, layout } from './view.js';
import { click, RIGHT } from './pointer.js';
import { K, mods, paintMods, press, type, toggleKeyboard } from './keyboard.js';
import { toast } from './messages.js';
import { openMenu } from './sheets.js';
import { t, language } from './i18n.js';

function add(label, action, { repeat = false, id = '', name = '' } = {}) {
  const b = el('button', { textContent: label, type: 'button', tabIndex: -1, id });
  if (name) b.setAttribute('aria-label', name);
  let delay = 0, timer = 0, repeated = false;
  const stop = () => {
    clearTimeout(delay);
    clearInterval(timer);
    b.classList.remove('hit');
  };
  if (repeat) b.addEventListener('pointerdown', () => {
    stop();
    repeated = false;
    b.classList.add('hit');
    delay = setTimeout(() => {
      repeated = true;
      action();
      timer = setInterval(action, 70);
    }, 380);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
  for (const t of ['mousedown', 'contextmenu']) b.addEventListener(t, e => e.preventDefault());
  b.addEventListener('click', () => {
    if (!repeated) action();
    repeated = false;
  });
  $('bar').append(b);
  return b;
}
const addKey = (label, name, repeat) => add(label, () => press(K[name]), { repeat });
function addMod(name) {
  mods[name].button = add(name, () => {
    mods[name].state = (mods[name].state + 1) % 3;
    paintMods();
    if (mods[name].state === 2) toast(name + ' ' + t('locked'));
  });
}

export function setMoving(on) {
  D.moving = on;
  $('move').classList.toggle('lock', on);
  if (!on) return;
  if (D.zoom < 1.05) zoomAt(1.6);
  toast(t('moveHint'));
}

// The round button that brings the bar back. It can be dragged anywhere and stays there.
// Its place is kept as a fraction of the free space, so it is always on screen.
const dot = $('unbar');
function placeDot() {
  const [x, y] = S.dot;
  dot.style.left = `calc((100% - ${dot.offsetWidth || 46}px) * ${x})`;
  dot.style.top = `calc((100% - ${dot.offsetHeight || 46}px) * ${y})`;
}
let grip = null, dragged = false;
dot.addEventListener('pointerdown', e => {
  const r = dot.getBoundingClientRect();
  try { dot.setPointerCapture(e.pointerId); } catch {}
  grip = { x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top };
  dragged = false;
});
dot.addEventListener('pointermove', e => {
  if (!grip) return;
  if (!dragged && Math.hypot(e.clientX - grip.x0, e.clientY - grip.y0) < 8) return;
  dragged = true;
  const v = $('view').getBoundingClientRect();
  S.dot = [
    clamp((e.clientX - grip.dx - v.left) / (v.width - dot.offsetWidth), 0, 1),
    clamp((e.clientY - grip.dy - v.top) / (v.height - dot.offsetHeight), 0, 1),
  ];
  placeDot();
});
for (const type of ['pointerup', 'pointercancel']) dot.addEventListener(type, () => {
  if (grip && dragged) set('dot', S.dot);
  grip = null;
});
dot.addEventListener('click', () => { if (!dragged) showBar(true); });
for (const type of ['mousedown', 'contextmenu']) dot.addEventListener(type, e => e.preventDefault());

export function showBar(on) {
  set('bar', on);
  $('app').classList.toggle('nobar', !on);
  layout();
}

// Builds the bar in the current language; called again when the language changes.
export function buildBar() {
  document.documentElement.lang = language() === 'zh' ? 'zh-Hant' : 'en';
  $('bar').replaceChildren();
  dot.setAttribute('aria-label', t('showBar'));
  placeDot();
  $('app').classList.toggle('nobar', !S.bar);
  add('⌄', () => showBar(false), { name: t('hideBar') });
  add('⌨', toggleKeyboard, { id: 'kb', name: t('keyboard') });
  add('☰', openMenu, { name: t('menu') });
  addKey('Esc', 'Escape');
  addKey('Tab', 'Tab');
  addMod('Ctrl');
  addKey('←', 'ArrowLeft', true);
  addKey('↓', 'ArrowDown', true);
  addKey('↑', 'ArrowUp', true);
  addKey('→', 'ArrowRight', true);
  add(t('rightClick'), () => click(RIGHT));
  add(t('move'), () => setMoving(!D.moving), { id: 'move' });
  addMod('Alt');
  addMod('Shift');
  addMod('Super');
  addKey('Enter', 'Enter');
  addKey('⌫', 'Backspace', true);
  addKey('Del', 'Delete', true);
  for (const c of '|/-~') add(c, () => type(c, true));
  addKey('Home', 'Home');
  addKey('End', 'End');
  addKey('PgUp', 'PageUp', true);
  addKey('PgDn', 'PageDown', true);
  for (let i = 1; i <= 12; i++) addKey('F' + i, 'F' + i);
  paintMods();
  $('move').classList.toggle('lock', D.moving);
}
