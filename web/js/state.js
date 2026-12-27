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

export const S = { mode: 'pad', speed: 1, scroll: 1, natural: true, density: touch ? 1.4 : 1 };
try { Object.assign(S, JSON.parse(localStorage.SwipDesktop || '{}')); } catch {}
export function set(key, value) {
  S[key] = value;
  try { localStorage.SwipDesktop = JSON.stringify(S); } catch {}
}
