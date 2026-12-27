// The panel for choosing what is on the key bar: sort, remove, add, and make your own keys.
import { el, set, S } from './state.js';
import { open, close, title, btn, row } from './sheets.js';
import { buildBar, currentKeys, labelOf, DEFAULT_KEYS } from './bar.js';
import { toast } from './messages.js';
import { t } from './i18n.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function save(keys) {
  set('keys', same(keys, DEFAULT_KEYS) ? null : keys);
  buildBar();
}
function add(entry) {
  save([...currentKeys(), entry]);
  reopen();
  toast(labelOf(entry) + ' ' + t('added'));
}
const reopen = () => open(barEditor, true);

// Tap removes, dragging sorts.
function sortable(keys) {
  const box = el('div', { className: 'chips sort' });
  let held = null, start = null, moved = false;
  for (const entry of keys) {
    const chip = el('button', { type: 'button', textContent: labelOf(entry) });
    chip.entry = entry;
    chip.addEventListener('pointerdown', e => {
      try { box.setPointerCapture(e.pointerId); } catch {}
      held = chip;
      start = [e.clientX, e.clientY];
      moved = false;
    });
    box.append(chip);
  }
  box.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // no scrolling while sorting
  box.addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (!moved && Math.hypot(dx, dy) < 8) return;
    moved = true;
    held.classList.add('held');
    const over = document.elementsFromPoint(e.clientX, e.clientY).find(x => x !== held && x.parentNode === box);
    if (!over) return;
    const all = [...box.children];
    over[all.indexOf(over) > all.indexOf(held) ? 'after' : 'before'](held);
  });
  const drop = tapped => {
    const chip = held;
    held = null;
    if (!chip) return;
    chip.classList.remove('held');
    if (moved) return save([...box.children].map(c => c.entry));
    if (!tapped) return;
    save(currentKeys().filter((_, i) => i !== [...box.children].indexOf(chip)));
    reopen();
  };
  box.addEventListener('pointerup', () => drop(true));
  box.addEventListener('pointercancel', () => drop(false));
  return box;
}

function unused(keys) {
  const left = DEFAULT_KEYS.filter(key => !keys.some(k => same(k, key)));
  if (!left.length) return [];
  return [title(t('unusedKeys')), el('div', { className: 'chips' }, ...left.map(key => btn(labelOf(key), () => add(key))))];
}

const SPECIAL = ['Enter', 'Tab', 'Esc', 'Del', '⌫', '←', '↓', '↑', '→', 'Home', 'End', 'PgUp', 'PgDn',
  ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1))];
function comboMaker() {
  const picked = new Set();
  const toggles = ['Ctrl', 'Alt', 'Shift', 'Super'].map(name => {
    const b = btn(name, () => b.classList.toggle('on', !picked.delete(name) && !!picked.add(name)));
    return b;
  });
  const char = el('input', { type: 'text', maxLength: 1, placeholder: t('letter'), autocapitalize: 'none', autocomplete: 'off', id: 'combochar' });
  const special = el('select', { id: 'combokey' }, ...['', ...SPECIAL].map(k => el('option', { value: k, textContent: k || t('otherKey') })));
  char.oninput = () => { special.value = ''; };
  special.onchange = () => { char.value = ''; };
  return [title(t('newCombo')), row(...toggles), row(char, special, btn(t('add'), () => {
    const key = special.value || char.value.trim();
    if (!key || !picked.size) return toast(t('comboMissing'));
    const names = ['Ctrl', 'Alt', 'Shift', 'Super'].filter(m => picked.has(m));
    add([...names, key.length === 1 ? key.toUpperCase() : key].join('+'));
  }, 'main'))];
}
function textMaker() {
  const text = el('input', { type: 'text', placeholder: t('textExample'), autocapitalize: 'none', autocomplete: 'off', spellcheck: false, id: 'keytext' });
  const label = el('input', { type: 'text', maxLength: 12, placeholder: t('keyName'), autocomplete: 'off', id: 'keyname' });
  const enter = el('input', { type: 'checkbox', id: 'keyenter' });
  return [title(t('newText')), text, row(label, el('label', {}, enter, t('withEnter')), btn(t('add'), () => {
    if (!text.value) return toast(t('textMissing'));
    add({ label: label.value.trim() || text.value.slice(0, 8), text: text.value + (enter.checked ? '\n' : '') });
  }, 'main'))];
}

export function barEditor() {
  const keys = currentKeys();
  return [
    title(t('keyBar')), el('p', { textContent: t('sortHint') }), sortable(keys),
    ...unused(keys), ...comboMaker(), ...textMaker(),
    row(btn(t('resetKeys'), () => { save(DEFAULT_KEYS); reopen(); }), btn(t('done'), close, 'main')),
  ];
}
