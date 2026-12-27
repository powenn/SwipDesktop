// Lets other devices on the same network in, and shows which ones are connected.
import { call, el, password, set, S } from './state.js';
import { open, title, btn, row, copyField } from './sheets.js';
import { toast } from './messages.js';
import { t } from './i18n.js';

// Someone who came in through a shared link cannot change the sharing.
export const canShare = location.protocol !== 'https:';

const SYSTEMS = [['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android/], ['Windows', /Windows/], ['Mac', /Macintosh/], ['Linux', /Linux/]];
const BROWSERS = [['Edge', /Edg/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]];
const find = (list, agent) => list.find(([, test]) => test.test(agent))?.[0];
const deviceName = agent => [find(SYSTEMS, agent), find(BROWSERS, agent)].filter(Boolean).join(' · ') || t('unknownDevice');
const clock = seconds => new Date(seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const status = now => !now.on ? t('shareHint')
  : now.until ? `${t('sharedUntil')} ${clock(now.until)}` : t('sharedOpen');
const devices = now => now.viewers.map(v => el('p', { className: 'device',
  textContent: `${deviceName(v.agent)}（${t(v.shared ? 'viaShare' : 'thisPhone')}，${clock(v.since)}）` }));

async function turn(on, minutes = 0) {
  toast(t('wait'), true);
  try {
    await call('share', { on, minutes });
    toast(t(on ? 'shareOn' : 'shareOff'));
  } catch { toast(t('failed')); }
  openShare();
}

export async function openShare() {
  let now;
  try { now = await call('share'); } catch { return toast(t('needsRestart')); }
  const state = el('p', { textContent: status(now) }), box = el('div', {}, ...devices(now));
  open(() => [title(t('share')), state, ...now.on ? link(now) : [
    row(btn(t('oneHour'), () => turn(true, 60), 'main'), btn(t('untilOff'), () => turn(true)))],
    title(t('connected')), box]);
  const timer = setInterval(async () => {
    if (!box.isConnected || box.closest('[hidden]')) return clearInterval(timer);
    try {
      const next = await call('share');
      if (!box.isConnected || box.closest('[hidden]')) return;
      if (next.on !== now.on) { clearInterval(timer); return openShare(); }
      box.replaceChildren(...devices(next));
    } catch {}
  }, 3000);
}

function link(now) {
  // The phone's address cannot be found out from here. A connected device tells which one it used.
  const host = el('input', { type: 'text', id: 'sharehost', placeholder: '192.168.1.23', inputMode: 'decimal', autocomplete: 'off',
    value: S.host || now.viewers.find(v => v.shared)?.host || '' });
  const url = el('textarea', { readOnly: true, id: 'sharelink', hidden: true });
  const code = el('img', { id: 'qr', alt: 'QR code', hidden: true });
  const update = async () => {
    const address = host.value.trim();
    const valid = /^[\w.-]+$/.test(address);
    url.hidden = !valid;
    if (!valid) { code.hidden = true; return; }
    const text = url.value = `https://${address}:${now.port}${location.pathname}#password=${password}`;
    try {
      const { svg } = await call('qr', { text });
      if (url.value !== text) return;
      code.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
      code.hidden = false;
    } catch { code.hidden = true; }
  };
  host.onchange = () => { set('host', host.value.trim()); update(); };
  update();
  return [
    title(t('phoneAddress')), host, el('p', { textContent: t('addressHint') }), code, url,
    row(btn(t('copyLink'), async () => {
      if (url.hidden) return toast(t('addressMissing'));
      toast(t(await copyField(url) ? 'phoneOk' : 'phoneFail'));
    }), btn(t('stopShare'), () => turn(false), 'main')),
    el('p', { textContent: t('shareWarning') }),
  ];
}
