// The key bar below the desktop. It slides sideways, so keys fire on release.
import { $, el, D } from './state.js';
import { zoomAt } from './view.js';
import { click, RIGHT } from './pointer.js';
import { K, mods, paintMods, press, type, toggleKeyboard } from './keyboard.js';
import { toast } from './messages.js';
import { openMenu } from './sheets.js';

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
    if (mods[name].state === 2) toast(name + ' 已鎖定，再按一次放開');
  });
}

export function setMoving(on) {
  D.moving = on;
  $('move').classList.toggle('lock', on);
  if (!on) return;
  if (D.zoom < 1.05) zoomAt(1.6);
  toast('一指拖動畫面，兩指縮放。再按「移動」結束');
}

export function buildBar() {
  add('⌨', toggleKeyboard, { id: 'kb', name: '鍵盤' });
  add('☰', openMenu, { name: '選單' });
  addKey('Esc', 'Escape');
  addKey('Tab', 'Tab');
  addMod('Ctrl');
  addKey('←', 'ArrowLeft', true);
  addKey('↓', 'ArrowDown', true);
  addKey('↑', 'ArrowUp', true);
  addKey('→', 'ArrowRight', true);
  add('右鍵', () => click(RIGHT));
  add('移動', () => setMoving(!D.moving), { id: 'move' });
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
}
