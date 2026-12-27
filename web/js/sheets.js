// The panels that slide up: menu, clipboard, settings and help.
import { $, el, touch, set, D, S } from './state.js';
import { wantSize, zoomAt } from './view.js';
import { combo, type } from './keyboard.js';
import { toast } from './messages.js';
import { reconnect } from './connection.js';
import { setMoving } from './bar.js';

const shade = $('shade'), sheet = $('sheet');

function open(build) {
  sheet.replaceChildren(...build());
  shade.hidden = false;
  sheet.scrollTop = 0;
}
function close() { shade.hidden = true; }
shade.addEventListener('click', e => { if (e.target === shade) close(); });

const title = text => el('h2', { textContent: text });
const btn = (text, onclick, className = '') => el('button', { textContent: text, type: 'button', onclick, className });
const row = (...items) => el('div', { className: 'row' }, ...items);
const grid = (...items) => el('div', { className: 'grid' }, ...items);
const shortcut = (text, ...keys) => btn(text, () => { close(); combo(...keys); });
const terms = rows => el('dl', {}, ...rows.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]));

// The Super shortcuts are defined in config/xfconf/xfce4-keyboard-shortcuts.xml.
const menu = () => [
  title('開啟'), grid(
    shortcut('終端機', 'Super', '1'), shortcut('檔案', 'Super', '2'),
    shortcut('Firefox', 'Super', '3'), shortcut('所有程式', 'Super', '4')),
  title('視窗'), grid(
    shortcut('切換', 'Alt', 'Tab'), shortcut('放大／還原', 'Alt', 'F10'),
    shortcut('顯示桌面', 'Ctrl', 'Alt', 'd'), shortcut('關閉', 'Alt', 'F4')),
  title('畫面'), grid(
    btn('放大', () => zoomAt(D.zoom * 1.3)), btn('縮小', () => zoomAt(D.zoom / 1.3)),
    btn('原始大小', () => { zoomAt(1); setMoving(false); close(); }),
    btn('移動畫面', () => { close(); setMoving(true); })),
  title('編輯'), grid(
    shortcut('複製', 'Ctrl', 'c'), shortcut('貼上', 'Ctrl', 'v'),
    shortcut('全選', 'Ctrl', 'a'), shortcut('復原', 'Ctrl', 'z'),
    shortcut('終端機複製', 'Ctrl', 'Shift', 'C'), shortcut('終端機貼上', 'Ctrl', 'Shift', 'V')),
  title('工具'), grid(
    btn('剪貼簿', () => open(clipboard)), btn('設定', () => open(settings)),
    btn('手勢說明', openHelp), btn('重新連線', () => { close(); reconnect(); })),
];
export const openMenu = () => open(menu);

async function copyToPhone(field) {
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
  const field = el('textarea', { value: D.clip, placeholder: '長按這裡貼上手機的文字，或在桌面複製後從這裡取用' });
  return [
    title('剪貼簿'), field,
    row(
      btn('放進桌面剪貼簿', () => {
        D.clip = field.value;
        D.rfb?.clipboardPasteFrom(D.clip);
        close();
        toast('可以在桌面貼上了');
      }, 'main'),
      btn('直接打進桌面', () => { close(); type(field.value, true); })),
    row(
      btn('複製到手機', async () => {
        const ok = await copyToPhone(field);
        toast(ok ? '已複製到手機' : '無法自動複製，請長按文字複製');
        if (ok) close();
      }),
      btn('清空', () => { field.value = ''; field.focus(); })),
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
function settings() {
  const sizes = touch ? [1.7, 1.4, 1.15, .95] : [1.25, 1, .8, .65];
  return [
    title('操作模式'), choice('mode', [['pad', '觸控板'], ['direct', '直接點']]),
    title('文字大小'), choice('density', sizes.map((v, i) => [v, ['小', '中', '大', '特大'][i]]), () => { zoomAt(1); wantSize(); }),
    title('速度'), slider('speed', '游標'), slider('scroll', '捲動'),
    title('捲動方向'), choice('natural', [[true, '跟著手指'], [false, '相反']]),
    row(btn('完成', close, 'main')),
  ];
}

function help() {
  const pad = S.mode === 'pad';
  return [
    title(`手勢（${pad ? '觸控板' : '直接點'}模式）`),
    terms(pad ? [
      ['一指滑動', '移動游標'], ['點一下', '左鍵；連點兩下是雙擊'], ['兩指點一下', '右鍵'], ['兩指滑動', '捲動'],
      ['兩指開合', '縮放，可同時拖著畫面走'], ['長按後滑動', '拖曳或選取文字，游標會發亮'],
    ] : [
      ['點一下', '在手指的位置按左鍵'], ['長按', '右鍵'], ['一指滑動', '拖曳或選取文字'],
      ['兩指滑動', '捲動；放大時是移動畫面'], ['兩指開合', '縮放'],
    ]),
    title('按鍵列'),
    terms([['Ctrl、Alt', '按一次只用一次，按兩次鎖定'], ['移動', '一指拖動放大後的畫面'], ['左右滑', '還有更多按鍵']]),
    row(btn('知道了', () => {
      try { localStorage.SwipDesktopSeen = 1; } catch {}
      close();
    }, 'main')),
  ];
}
export const openHelp = () => open(help);
export function helpOnFirstVisit() {
  try { if (touch && !localStorage.SwipDesktopSeen) openHelp(); } catch {}
}
