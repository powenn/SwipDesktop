// Sends files from this device to the downloads folder of the desktop.
import { el, password } from './state.js';
import { toast } from './messages.js';
import { t } from './i18n.js';

const send = (file, progress) => new Promise((done, failed) => {
  const request = new XMLHttpRequest();
  request.open('PUT', '/api/files/' + encodeURIComponent(file.name));
  request.setRequestHeader('X-Password', password);
  request.upload.onprogress = e => progress(Math.floor(e.loaded / Math.max(e.total, 1) * 100));
  request.onload = () => request.status === 200 ? done() : failed(request.status);
  request.onerror = () => failed(0);
  request.send(file);
});

export async function upload(files) {
  let sent = 0;
  try {
    for (const file of files) {
      await send(file, percent => toast(`${file.name} ${percent}%`, true));
      sent++;
    }
    toast(`${t('uploaded')} (${sent})`);
  } catch (status) {
    toast(t(status === 507 ? 'diskFull' : 'uploadFailed'));
  }
}
export function pickFiles() {
  const input = el('input', { type: 'file', multiple: true, hidden: true });
  input.onchange = () => { upload([...input.files]); input.remove(); };
  document.body.append(input);
  input.click();
}
