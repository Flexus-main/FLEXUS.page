import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { setSetting, settings } from '../core/settings.js';
import { chooseDownloadFolder, clearDownloadFolder, download } from '../app/index.js';
import { togglePopover } from './popovers.js';

// Віконце налаштувань (кнопка з шестернею): керування камерою і папка для кнопки «Скачати».
// Самі режими миші виконує scene/navigation.js, файл зберігає app/download.js.
const MOUSE_HINTS = {
  orbit: 'Ліва кнопка — обертання.\nПрава кнопка — рух.\nКолесо — наближення: прокручувати або затиснути й тягнути.',
  wheel: 'Ліва кнопка — обертання.\nЗатиснуте колесо — рух.\nПрокручування колеса — наближення.\nПрава кнопка — теж наближення.',
  unity: 'Ліва кнопка або Alt + ліва — обертання довкола моделі.\nЗатиснуте колесо — рух.\nПрава кнопка — огляд з місця.\nW A S D — політ, Q і E — вниз і вгору, з Shift швидше.\nКолесо або Alt + права кнопка — наближення.',
};

function renderMouseMode() {
  const mode = settings.mouseMode in MOUSE_HINTS ? settings.mouseMode : 'orbit';
  $('mouse-mode').value = mode;
  $('mouse-hint').textContent = MOUSE_HINTS[mode];
}

// Браузер віддає сайту лише назву вибраної папки, без повного шляху.
function renderDownloadFolder() {
  const name = download.folderName;
  $('download-folder').textContent = name || 'Не вибрано';
  $('download-folder').title = name;
  $('download-folder').classList.toggle('unset', !name);
  $('download-pick').hidden = !download.canPickFolder;
  $('download-clear').hidden = !name;
  $('download-hint').textContent = !download.canPickFolder
    ? 'Цей браузер не дає сайту зберігати файли у вибрану папку, тому вони потрапляють у папку завантажень браузера. Вибір папки працює в Chrome та Edge.'
    : name
      ? 'Файл з такою самою назвою в цій папці замінюється. Після перезапуску браузер може ще раз спитати дозвіл на запис.'
      : 'Поки папку не вибрано, файли потрапляють у папку завантажень браузера.';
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
