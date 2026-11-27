// Бічна панель: кнопки вгорі, вхід, список локальних файлів і папка Google Диска.
import { initPopovers } from './popovers.js';
import { initTopbar } from './topbar.js';
import { initAccount } from './account.js';
import { initLocalList } from './local-list.js';
import { initDriveList } from './drive-list.js';
import { initFolderColors } from './folder-colors.js';
import { initSettings } from './settings.js';

export function initPanel() {
  initTopbar();
  initPopovers();
  initAccount();
  initSettings();
  initLocalList();
  initDriveList();
  initFolderColors();
}
