import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { FOLDER_MIME } from './constants.js';
import { AuthError, drive } from './state.js';
import { driveFetch, listFolder } from './api.js';
import { texSearchCache } from './textures.js';

const showMessage = (text, isError = false) => emit(EV.DRIVE_MESSAGE, { text, isError });

export async function openRoot(folderId) {
  if (!/^[\w-]+$/.test(folderId)) { showMessage('Неправильне посилання на папку.', true); return; }
  drive.rootId = folderId;
  drive.stack = [];
  texSearchCache.clear();
  emit(EV.DRIVE_CRUMBS);
  showMessage('Завантажую папку…');
  try {
    const meta = await (await driveFetch(`files/${folderId}`, { fields: 'id, name, mimeType', supportsAllDrives: 'true' })).json();
    if (meta.mimeType !== FOLDER_MIME) throw new Error('Це посилання веде на файл, а не на папку.');
    drive.stack = [{ id: folderId, name: meta.name }];
    await loadCurrentFolder();
  } catch (e) {
    if (!(e instanceof AuthError)) showMessage(e.message, true);
  }
}

export async function loadCurrentFolder() {
  const top = drive.stack.at(-1);
  if (!top) return;
  emit(EV.DRIVE_CRUMBS);
  showMessage('Завантажую список…');
  try {
    const items = await listFolder(top.id);
    if (drive.stack.at(-1) !== top) return;
    drive.items = items;
    emit(EV.DRIVE_ITEMS);
  } catch (e) {
    if (!(e instanceof AuthError)) showMessage(e.message, true);
  }
}

export function enterFolder(item) {
  drive.stack.push({ id: item.id, name: item.name });
  loadCurrentFolder();
}

export function goToCrumb(index) {
  if (index === drive.stack.length - 1) return;
  drive.stack = drive.stack.slice(0, index + 1);
  loadCurrentFolder();
}

export function refreshFolder() {
  texSearchCache.clear();
  loadCurrentFolder();
}
