// Сценарії, що зв'язують напрямки: відкриття файлів, вхід і вихід, адреса сторінки. Інші напрямки імпортують лише звідси.
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { auth, drive, openRoot } from '../drive/index.js';
import { readHash, writeHash } from './hash.js';
import { handleLocalFiles } from './local.js';
import { openDriveFileById } from './drive-open.js';
import { initDrive } from './session.js';
import { initDownload } from './download.js';

export { chooseDownloadFolder, clearDownloadFolder, download, downloadDriveItem } from './download.js';
export { handleLocalFiles, isLocalActive, local, openLocal } from './local.js';
export { openDriveItem } from './drive-open.js';
export { signOut } from './session.js';

export async function openFolder(folderId) {
  writeHash({ folder: folderId, file: '' });
  await openRoot(folderId);
}

export function initApp() {
  on(EV.FILES_DROPPED, handleLocalFiles);

  window.addEventListener('hashchange', async () => {
    if (!auth.token) return;
    const { folder, file } = readHash();
    if (folder && folder !== drive.rootId) await openRoot(folder);
    if (file && file !== drive.activeId && auth.token) await openDriveFileById(file);
  });

  initDownload();
  initDrive();
}
