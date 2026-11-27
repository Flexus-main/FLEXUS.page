import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { setSetting, settings } from '../core/settings.js';
import { chooseDownloadFolder, clearDownloadFolder, download } from '../app/index.js';
import { togglePopover } from './popovers.js';

// Віконце налаштувань (кнопка з шестернею): керування камерою і папка для кнопки «Скачати».
// Самі режими миші виконує scene/navigation.js, файл зберігає app/download.js.
function renderMouseMode() {
  const select = $('mouse-mode');
  select.value = settings.mouseMode;
  if (select.selectedIndex < 0) select.value = 'orbit'; // у сховищі лежить невідомий режим
}

// Браузер віддає сайту лише назву вибраної папки, без повного шляху.
// Де вибору папки немає (Firefox, Safari), кнопок не видно, а файли йдуть у папку завантажень браузера.
function renderDownloadFolder() {
  const name = download.folderName;
  $('download-folder').textContent = name || (download.canPickFolder ? 'Не вибрано' : 'Лише в Chrome та Edge');
  $('download-folder').title = name;
  $('download-folder').classList.toggle('unset', !name);
  $('download-pick').hidden = !download.canPickFolder;
  $('download-clear').hidden = !name;
}

export function initSettings() {
  $('settings-btn').addEventListener('click', () => togglePopover('settings-menu'));
  $('mouse-mode').addEventListener('change', (e) => setSetting('mouseMode', e.target.value));
  $('download-pick').addEventListener('click', chooseDownloadFolder);
  $('download-clear').addEventListener('click', clearDownloadFolder);

  on(EV.SETTINGS_CHANGED, ({ key }) => { if (key === 'mouseMode') renderMouseMode(); });
  on(EV.DOWNLOAD_FOLDER, renderDownloadFolder);

  renderMouseMode();
  renderDownloadFolder();
}
