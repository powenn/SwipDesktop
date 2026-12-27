import { $, D, S, loadSettings } from './state.js';
import { buildBar } from './bar.js';
import { fitWindow, layout, wantSize } from './view.js';
import { connect } from './connection.js';
import { resting } from './power.js';
import './gestures.js';

buildBar();
fitWindow();
connect();
loadSettings().then(() => { buildBar(); layout(); wantSize(); });

// Used by the tests.
window.touchState = () => ({
  live: D.live, fw: D.w, fh: D.h, x: Math.round(D.x), y: Math.round(D.y), mask: D.mask,
  px: Math.round(D.px), py: Math.round(D.py), zoom: +D.zoom.toFixed(2), fit: D.fit,
  moving: D.moving, kbOpen: D.keyboard, size: S.size, clip: D.clip, mode: S.mode, resting: resting(), shape: !$('shape').hidden,
});
