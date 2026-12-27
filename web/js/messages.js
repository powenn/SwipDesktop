import { $ } from './state.js';

// Full-screen message with an optional button. Call without arguments to hide it.
export function message(text, button, onclick) {
  $('msg').hidden = !text;
  $('msgt').textContent = text || '';
  $('msgb').hidden = !button;
  $('msgb').textContent = button || '';
  $('msgb').onclick = onclick || null;
}

let timer = 0;
// stay: until the next toast
export function toast(text, stay) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(timer);
  if (!stay) timer = setTimeout(() => $('toast').classList.remove('on'), 1600);
}
