// The panels that slide up: menu, clipboard, settings and help.
import { $, clamp, el, touch, set, SIZE, D, S } from './state.js';
import { wantSize, zoomAt } from './view.js';
import { combo, type } from './keyboard.js';
import { toast } from './messages.js';
import { reconnect } from './connection.js';
import { setMoving, showBar, buildBar } from './bar.js';
import { barEditor } from './bar-editor.js';
import { pickFiles } from './upload.js';
import { openWindows } from './windows.js';
import { canShare, openShare } from './share.js';
import { t } from './i18n.js';

const shade = $('shade'), sheet = $('sheet');

export function open(build, keepPlace) {
  const place = keepPlace ? sheet.scrollTop : 0;
  sheet.replaceChildren(...build());
  shade.hidden = false;
  sheet.scrollTop = place;
}
export function close() { shade.hidden = true; }
shade.addEventListener('click', e => { if (e.target === shade) close(); });

export const title = text => el('h2', { textContent: text });
export const btn = (text, onclick, className = '') => el('button', { textContent: text, type: 'button', onclick, className });
export const row = (...items) => el('div', { className: 'row' }, ...items);
const grid = (...items) => el('div', { className: 'grid' }, ...items);
const shortcut = (text, ...keys) => btn(text, () => { close(); combo(...keys); });
const terms = rows => el('dl', {}, ...rows.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]));

// The Super shortcuts are defined in config/xfconf/xfce4-keyboard-shortcuts.xml.
const menu = () => [
  title(t('open')), grid(
    shortcut(t('terminal'), 'Super', '1'), shortcut(t('files'), 'Super', '2'),
    shortcut('Firefox', 'Super', '3'), shortcut(t('apps'), 'Super', '4')),
  title(t('windows')), grid(
    btn(t('next'), openWindows), shortcut(t('maximize'), 'Alt', 'F10'),
    shortcut(t('desktop'), 'Ctrl', 'Alt', 'd'), shortcut(t('close'), 'Alt', 'F4')),
  title(`${t('view')} ${S.size}%`), grid(
    btn(t('showMore'), () => { resize(S.size - 10); openMenu(); }),
    btn(t('showLarger'), () => { resize(S.size + 10); openMenu(); }),
    btn(t('moveView'), () => { close(); setMoving(true); }),
    D.zoom > 1 ? btn(t('resetZoom'), () => { zoomAt(1); setMoving(false); close(); })
      : btn(t('hideBar'), () => { close(); showBar(false); }),
    ...canFullscreen ? [btn(t('fullscreen'), () => { close(); toggleFullscreen(); })] : []),
  title(t('edit')), grid(
    shortcut(t('copy'), 'Ctrl', 'c'), shortcut(t('paste'), 'Ctrl', 'v'),
    shortcut(t('selectAll'), 'Ctrl', 'a'), shortcut(t('undo'), 'Ctrl', 'z'),
    shortcut(t('termCopy'), 'Ctrl', 'Shift', 'C'), shortcut(t('termPaste'), 'Ctrl', 'Shift', 'V')),
  title(t('tools')), grid(
    btn(t('clipboard'), () => open(clipboard)), btn(t('sendFiles'), () => { close(); pickFiles(); }),
    btn(t('editKeys'), () => open(barEditor)), btn(t('settings'), () => open(settings)),
    btn(t('gestures'), openHelp), ...canShare ? [btn(t('share'), openShare)] : [], btn(t('reconnect'), () => { close(); reconnect(); })),
];
// iPhones usually refuse this; tablets and computers allow it.
const page = document.documentElement;
const canFullscreen = document.fullscreenEnabled || document.webkitFullscreenEnabled;
function toggleFullscreen() {
  if (document.fullscreenElement || document.webkitFullscreenElement)
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (page.requestFullscreen || page.webkitRequestFullscreen).call(page);
}
function resize(percent) {
  set('size', clamp(percent, SIZE.min, SIZE.max));
  zoomAt(1);
  wantSize();
}
export const openMenu = () => open(menu);

export async function copyField(field) {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.focus();
    field.setSelectionRange(0, field.value.length);
    try { return document.execCommand('copy'); } catch { return false; }
  }
}
function clipboard() {
  const field = el('textarea', { value: D.clip, placeholder: t('clipHint') });
  return [
    title(t('clipboard')), field,
    row(
      btn(t('toDesktop'), () => {
        D.clip = field.value;
        D.rfb?.clipboardPasteFrom(D.clip);
        close();
        toast(t('ready'));
      }, 'main'),
      btn(t('typeIt'), () => { close(); type(field.value, true); })),
    row(
      btn(t('toPhone'), async () => {
        const ok = await copyField(field);
        toast(t(ok ? 'phoneOk' : 'phoneFail'));
        if (ok) close();
      }),
      btn(t('clear'), () => { field.value = ''; field.focus(); })),
  ];
}

function choice(name, options, after) {
  return row(...options.map(([value, text]) => btn(text, () => {
    set(name, value);
    after?.();
    open(settings);
  }, S[name] === value ? 'on' : '')));
}
function slider(name, text) {
  const input = el('input', { type: 'range', min: .4, max: 2.5, step: .1 });
  input.value = S[name];
  input.oninput = () => set(name, +input.value);
  return el('label', {}, text, input);
}
function sizeControl() {
  const input = el('input', { type: 'range', min: SIZE.min, max: SIZE.max, step: 5 });
  const label = el('span', { className: 'value' });
  const show = () => { label.textContent = input.value + '%'; };
  const apply = () => { resize(+input.value); show(); };
  const step = d => () => { input.value = +input.value + d; apply(); };
  input.value = S.size;
  input.oninput = show;
  input.onchange = apply;   // resizing the desktop is slow, so only when the finger lifts
  show();
  return el('div', { className: 'size' }, btn('−', step(-5)), input, btn('+', step(5)), label);
}
function settings() {
  return [
    title(t('size')), sizeControl(), el('p', { textContent: t('sizeHint') }),
    title(t('keyBar')), row(btn(t('editKeys'), () => open(barEditor))),
    title(t('language')), choice('lang', [['auto', t('system')], ['zh', '中文'], ['en', 'English']], buildBar),
    title(t('mode')), choice('mode', [['pad', t('touchpad')], ['direct', t('direct')]]),
    title(t('speed')), slider('speed', t('pointer')), slider('scroll', t('scrolling')),
    title(t('saving')), choice('save', [[true, t('on')], [false, t('off')]]), el('p', { textContent: t('savingHint') }),
    title(t('direction')), choice('natural', [[true, t('natural')], [false, t('reversed')]]),
    row(btn(t('done'), close, 'main')),
  ];
}

function help() {
  const pad = S.mode === 'pad';
  const lines = pairs => terms(pairs.map(pair => pair.map(name => name === 'Ctrl, Alt' ? name : t(name))));
  return [
    title(t(pad ? 'gesturesPad' : 'gesturesDirect')),
    lines(pad
      ? [['slide1', 'doMove'], ['tap', 'doClick'], ['tap2', 'doRight'], ['slide2', 'doScroll'], ['pinch', 'doZoom'], ['holdSlide', 'doDrag']]
      : [['tap', 'doClickHere'], ['hold', 'doRight'], ['slide1', 'doDragHere'], ['slide2', 'doScrollPan'], ['pinch', 'doZoom']]),
    title(t('keyBar')),
    lines([['Ctrl, Alt', 'modsHelp'], ['move', 'moveHelp'], ['swipe', 'swipeHelp']]),
    row(btn(t('gotIt'), close, 'main')),
  ];
}
export const openHelp = () => open(help);
