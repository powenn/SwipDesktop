// Shared state, saved settings and small helpers.
export const $ = id => document.getElementById(id);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};

export const touch = matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0;

// D is the remote desktop as this page sees it.
export const D = {
  rfb: null, live: false,
  w: 560, h: 960,          // desktop size
  x: 280, y: 480, mask: 0, // pointer position and pressed buttons
  px: 0, py: 0,            // where the desktop's corner is drawn
  zoom: 1, fit: 1,         // fit makes the desktop fill the view; zoom is on top of that
  keyboard: false,         // the phone keyboard is open
  moving: false,           // one finger drags the view instead of the pointer
  clip: '',
};
export const scale = () => D.fit * D.zoom;

// size is a percentage: at 100 one screen pixel holds BASE desktop pixels, at 50 twice as many.
const BASE = touch ? 1.4 : 1;
export const SIZE = { min: 50, max: 150 };
export const density = () => BASE * 100 / S.size;

const params = new URLSearchParams(location.hash.slice(1));
export const password = params.get('password') || '';
const browserOnly = params.has('local');   // the tests leave the saved settings alone

export const S = {
  lang: 'auto', keys: null, host: '',   // the same on every device; keys: null means the usual ones
  mode: 'pad', speed: 1, scroll: 1, natural: true, size: 100, bar: true, save: true, dot: [.97, .97],
};

// Settings are kept where SwipDesktop is installed (see lib/server.py), one set for touch screens
// and one for computers. The browser's own copy is used until the answer arrives.
const SHARED = ['lang', 'keys', 'host'];
const KIND = touch ? 'touch' : 'computer';
try { Object.assign(S, JSON.parse(localStorage.SwipDesktop || '{}')); } catch {}

const api = options => fetch('/api/settings', { ...options, headers: { 'X-Password': password } });
// Asks the desktop's web server something; with a body it is told to do something.
export async function call(name, body) {
  const answer = await fetch('/api/' + name, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'X-Password': password } });
  if (!answer.ok) throw new Error(answer.status);
  return answer.json();
}
let unsaved = {}, timer = 0;
export function set(key, value) {
  S[key] = value;
  try { localStorage.SwipDesktop = JSON.stringify(S); } catch {}
  if (browserOnly) return;
  (unsaved[SHARED.includes(key) ? 'all' : KIND] ??= {})[key] = value;
  clearTimeout(timer);
  timer = setTimeout(save, 600);
}
async function save() {
  clearTimeout(timer);
  const now = unsaved;
  if (!Object.keys(now).length) return;
  unsaved = {};
  try {
    if (!(await api({ method: 'PUT', body: JSON.stringify(now), keepalive: true })).ok) throw 0;
  } catch {   // goes along with the next change
    for (const part in now) unsaved[part] = { ...now[part], ...unsaved[part] };
  }
}
addEventListener('pagehide', save);

export async function loadSettings() {
  if (browserOnly) return;
  try {
    const answer = await api();
    if (!answer.ok) return;
    const saved = await answer.json();
    Object.assign(S, saved.all, saved[KIND], unsaved.all, unsaved[KIND]);
    localStorage.SwipDesktop = JSON.stringify(S);
  } catch {}
}
