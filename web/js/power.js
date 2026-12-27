// Saves power: while nobody touches the page the picture is only fetched now and then,
// and not at all while the page is in the background.
import RFB from '../vendor/novnc/core/rfb.js';
import { D, S } from './state.js';

const IDLE = 10000, PAUSE = 700;
let slow = false, last = Date.now(), timer = 0, waiting = null;

// Normally the server sends changes by itself. When that is switched off, noVNC asks for the next
// picture after each one; those requests are held back here.
const request = RFB.messages.fbUpdateRequest;
RFB.messages.fbUpdateRequest = (sock, incremental, ...area) => {
  if (!slow || !incremental) return request(sock, incremental, ...area);
  waiting = () => request(sock, incremental, ...area);
  schedule();
};
function schedule() {
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(ask, PAUSE);
}
function ask() {
  const now = waiting;
  waiting = null;
  if (D.live) now?.();
}
const next = rfb => RFB.messages.fbUpdateRequest(rfb._sock, true, 0, 0, D.w, D.h);

function rest() {
  if (slow || !D.live) return;
  slow = true;
  if (D.rfb._supportsContinuousUpdates) RFB.messages.enableContinuousUpdates(D.rfb._sock, false, 0, 0, 0, 0);
  next(D.rfb);
}
function wake() {
  last = Date.now();
  if (!slow) return;
  slow = false;
  clearTimeout(timer);
  waiting = null;
  if (!D.live) return;
  if (D.rfb._supportsContinuousUpdates) {
    D.rfb._enabledContinuousUpdates = true;
    D.rfb._updateContinuousUpdates();
  }
  next(D.rfb);
}
// A new connection starts at full speed.
export function fullSpeed() {
  slow = false;
  waiting = null;
  clearTimeout(timer);
  last = Date.now();
}
export const resting = () => slow;

for (const type of ['pointerdown', 'pointermove', 'keydown', 'input', 'wheel'])
  document.addEventListener(type, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => document.hidden ? rest() : wake());
setInterval(() => { if (S.save && !document.hidden && Date.now() - last > IDLE) rest(); }, 1000);
