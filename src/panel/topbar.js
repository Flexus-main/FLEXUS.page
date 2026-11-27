import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { toast } from '../core/toast.js';
import { handleLocalFiles, openFolder } from '../app/index.js';
import { parseFolderId } from '../drive/index.js';
import { closePopovers, togglePopover } from './popovers.js';
import { renderListMessage } from './drive-list.js';

export function initTopbar() {
  $('open-local').addEventListener('click', () => $('file-input').click());
  $('file-input').addEventListener('change', (e) => { handleLocalFiles(e.target.files); e.target.value = ''; });

  $('link-btn').addEventListener('click', () => togglePopover('folder-form'));
  $('folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = parseFolderId($('folder-link').value);
    if (!id) { toast('Не схоже на посилання на папку Google Диска. Скопіюйте його з адресного рядка, відкривши папку.', 'error'); return; }
    $('folder-link').value = '';
    closePopovers();
    await openFolder(id);
  });

  on(EV.SESSION_START, ({ folder }) => {
    if (folder) { $('folder-link').value = ''; return; }
    renderListMessage('Натисніть кнопку з ланцюжком угорі й вставте посилання на папку Google Диска з анімаціями. Або відкрийте посилання, яке вам надіслала команда.');
    togglePopover('folder-form', true);
  });
}
