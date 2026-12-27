// The list of open windows: tap one to go to it, or close it.
import { call, el } from './state.js';
import { open, close, title, btn } from './sheets.js';
import { combo } from './keyboard.js';
import { toast } from './messages.js';
import { t } from './i18n.js';

const act = (id, what) => call('windows', { id, do: what }).catch(() => toast(t('failed')));

export async function openWindows() {
  let list;
  try { list = await call('windows'); } catch {   // no wmctrl on the desktop
    close();
    return combo('Alt', 'Tab');
  }
  open(() => [
    title(t('windows')),
    ...list.length ? list.map(w => el('div', { className: 'item' },
      btn(w.title || w.app, () => { close(); act(w.id, 'show'); }),
      Object.assign(btn('✕', async () => {
        await act(w.id, 'close');
        setTimeout(() => document.querySelector('#shade:not([hidden]) .item') && openWindows(), 500);
      }), { ariaLabel: t('close') }))) : [el('p', { textContent: t('noWindows') })],
  ]);
}
