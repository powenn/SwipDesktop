// The VNC connection, with automatic retries.
import RFB from '../vendor/novnc/core/rfb.js';
import { $, D } from './state.js';
import { layout, resized, drawCursor, wantSize } from './view.js';
import { sendNow } from './pointer.js';
import { cancelGesture } from './gestures.js';
import { message, toast } from './messages.js';
import { t } from './i18n.js';

const password = new URLSearchParams(location.hash.slice(1)).get('password') || '';
const TRIES = 6;
let failures = 0, timer = 0, denied = false;

export function connect() {
  clearTimeout(timer);
  if (D.rfb || denied) return;
  message(t(failures ? 'reconnecting' : 'connecting'));
  $('stage').textContent = '';
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  const rfb = D.rfb = new RFB($('stage'), `${scheme}://${location.host}/websockify`, { credentials: { password } });
  rfb.focusOnClick = false;
  rfb.background = 'transparent';
  rfb.qualityLevel = 6;
  rfb.compressionLevel = 1;

  // noVNC has no public events for these two. The copy in vendor/ is fixed at 1.6.0.
  const { _resize, _updateCursor } = rfb;
  rfb._resize = (w, h) => { _resize.call(rfb, w, h); resized(w, h); sendNow(); };
  rfb._updateCursor = (...args) => { _updateCursor.apply(rfb, args); drawCursor(...args); };

  rfb.addEventListener('connect', () => {
    D.live = true;
    failures = 0;
    message();
    waitForPicture(rfb);
    layout();
    sendNow();   // claim the pointer, or the server paints a second cursor into the picture
    wantSize();
    stayAwake();
  });
  rfb.addEventListener('securityfailure', () => { denied = true; });
  rfb.addEventListener('credentialsrequired', () => { denied = true; rfb.disconnect(); });
  rfb.addEventListener('clipboard', e => {
    D.clip = e.detail.text;
    if (D.clip) toast(t('copied'));
  });
  rfb.addEventListener('disconnect', onDisconnect);
}

// Right after starting, the screen is black until XFCE draws something. Say so.
function waitForPicture(rfb) {
  const began = Date.now();
  const look = () => {
    if (D.rfb !== rfb || !D.live) return;
    if (Date.now() - began > 60000 || hasPicture($('stage').querySelector('canvas'))) return message();
    if (Date.now() - began > 700) message(t('starting'));
    setTimeout(look, 350);
  };
  look();
}
function hasPicture(canvas) {
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 0; i < pixels.length; i += 4 * 97)
    if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 60) return true;
  return false;
}

function onDisconnect() {
  D.rfb = null;
  D.live = false;
  cancelGesture();
  if (denied) return message(t('badPassword'));
  if (document.hidden) return;
  if (++failures > TRIES) return message(t('unreachable'), t('retry'), reconnect);
  message(t('reconnecting'));
  timer = setTimeout(connect, Math.min(500 * 2 ** failures, 5000));
}

export function reconnect() {
  failures = 0;
  if (D.rfb) D.rfb.disconnect();   // onDisconnect connects again
  else connect();
}

// Keep the phone from locking, which would suspend the desktop too. Not every browser allows it.
let wake = null;
async function stayAwake() {
  try { if (!wake || wake.released) wake = await navigator.wakeLock.request('screen'); } catch {}
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return cancelGesture();
  stayAwake();
  if (!D.rfb) reconnect();
});
