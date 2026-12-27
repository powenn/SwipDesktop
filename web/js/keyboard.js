// Typing: the phone keyboard, hardware keyboards and sticky modifier keys.
import { $, D } from './state.js';
import { claimSize } from './view.js';

const txt = $('txt');

export const K = {
  Escape: 0xff1b, Tab: 0xff09, Enter: 0xff0d, Backspace: 0xff08, Delete: 0xffff, Insert: 0xff63,
  ArrowLeft: 0xff51, ArrowUp: 0xff52, ArrowRight: 0xff53, ArrowDown: 0xff54,
  Home: 0xff50, End: 0xff57, PageUp: 0xff55, PageDown: 0xff56,
};
for (let i = 1; i <= 12; i++) K['F' + i] = 0xffbd + i;

// state: 0 off, 1 for the next key, 2 locked
export const mods = {
  Ctrl: { sym: 0xffe3, state: 0 }, Alt: { sym: 0xffe9, state: 0 },
  Shift: { sym: 0xffe1, state: 0 }, Super: { sym: 0xffeb, state: 0 },
};
const send = (sym, down) => D.rfb?.sendKey(sym, null, down);

export function paintMods() {
  for (const m of Object.values(mods)) if (m.button) m.button.className = ['', 'once', 'lock'][m.state];
}
export function modsDown() {
  for (const m of Object.values(mods)) if (m.state) send(m.sym, true);
}
export function modsUp() {
  for (const m of Object.values(mods)) {
    if (m.state) send(m.sym, false);
    if (m.state === 1) m.state = 0;
  }
  paintMods();
}

export function key(sym) {
  if (!D.live) return;
  claimSize();
  modsDown();
  D.rfb.sendKey(sym, null);
  modsUp();
}
export function combo(...names) {
  if (!D.live) return;
  const syms = names.map(n => mods[n]?.sym ?? K[n] ?? n.codePointAt(0));
  syms.forEach(s => send(s, true));
  syms.reverse().forEach(s => send(s, false));
}

function symOf(c) {
  if (c === '\n' || c === '\r') return K.Enter;
  if (c === '\t') return K.Tab;
  const n = c.codePointAt(0);
  return n < 256 ? n : 0x1000000 | n;
}

// iOS replaces straight quotes and dashes while typing; undo that.
const PLAIN = { '‘': "'", '’': "'", '“': '"', '”': '"', '—': '--', '…': '...', '\u00a0': ' ' };

// Characters go out in order. Ones the X server has no key for need a moment each to be mapped.
const queue = [];
let running = false;
export function type(text, exact) {
  for (const c of text) queue.push(...Array.from(exact ? c : PLAIN[c] || c, symOf));
  if (!running) run();
}
// A single key from the bar: waits its turn behind text that is still being typed.
export function press(sym) {
  if (!running) return key(sym);
  queue.push(sym);
}
async function run() {
  running = true;
  for (let n = 0; queue.length && D.live;) {
    const sym = queue.shift(), wide = sym >= 0x1000000;
    key(sym);
    if (wide || ++n % 24 === 0) await new Promise(r => setTimeout(r, wide ? 30 : 20));
  }
  if (!D.live) queue.length = 0;
  running = false;
}

// The hidden field holds filler text, so backspace always has something to delete.
const FILL = '_'.repeat(40);
let last = FILL, composing = false;
function refill() {
  txt.value = last = FILL;
  txt.setSelectionRange(FILL.length, FILL.length);
}
function flush() {
  const before = [...last], after = [...txt.value];
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  for (let n = before.length - same; n > 0; n--) press(K.Backspace);
  type(after.slice(same).join(''));
  last = txt.value;
  if (same < 8 || after.length > 200 || after.at(-1) === '\n') refill();
}
txt.addEventListener('compositionstart', () => { composing = true; });
txt.addEventListener('compositionend', () => {
  composing = false;
  setTimeout(() => { if (!composing) flush(); });
});
txt.addEventListener('input', e => { if (!composing && !e.isComposing) flush(); });
txt.addEventListener('focus', () => { refill(); $('kb').classList.add('once'); });
txt.addEventListener('blur', () => $('kb').classList.remove('once'));

export const keyboardOpen = () => document.activeElement === txt;
export const toggleKeyboard = () => keyboardOpen() ? txt.blur() : txt.focus({ preventScroll: true });

// Hardware keyboards, whether or not the phone keyboard is open.
document.addEventListener('keydown', e => {
  if (!$('shade').hidden || composing || e.isComposing || e.key === 'Process') return;
  const open = keyboardOpen(), char = [...e.key].length === 1;
  const held = [[e.ctrlKey, 'Ctrl'], [e.altKey, 'Alt'], [e.metaKey, 'Super'], [e.shiftKey, 'Shift']]
    .filter(([down]) => down).map(([, name]) => mods[name].sym);
  if (open && !held.length && (e.key === 'Backspace' || e.key === 'Enter')) return;   // see flush()
  const shortcut = char && (e.ctrlKey || e.metaKey || (e.altKey && !open));
  if (K[e.key] || shortcut) {
    e.preventDefault();
    held.forEach(s => send(s, true));
    key(K[e.key] || symOf(e.key));
    held.reverse().forEach(s => send(s, false));
  } else if (char && !open) {
    e.preventDefault();
    type(e.key, true);
  }
});
