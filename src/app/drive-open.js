import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { nextPaint } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { AuthError, cacheGet, cacheKey, cachePut, downloadDriveFile, drive, driveFetch, listFolder, normalizeItem, resolveDriveTextures } from '../drive/index.js';
import { parseFBX, showLoading, showModel, view } from '../scene/index.js';
import { writeHash } from './hash.js';
import { beginLoad, endLoad, isCurrent } from './load.js';
import { local } from './local.js';

export async function openDriveFileById(fileId) {
  if (!/^[\w-]+$/.test(fileId)) return;
  try {
    const meta = await (await driveFetch(`files/${fileId}`, {
      fields: 'id, name, mimeType, size, modifiedTime, md5Checksum, parents, lastModifyingUser(displayName)',
      supportsAllDrives: 'true',
    })).json();
    const item = normalizeItem(meta);
    if (item.kind !== 'fbx') { toast('Посилання веде не на FBX-файл.', 'error'); return; }
    const top = drive.stack.at(-1);
    const siblings = item.parent && top?.id === item.parent ? drive.items : await listFolder(item.parent).catch(() => []);
    await openDriveItem(item, siblings);
  } catch (e) {
    if (!(e instanceof AuthError)) toast(`Не вдалося відкрити анімацію з посилання. ${e.message}`, 'error');
  }
}

export async function openDriveItem(item, folderItems) {
  const ctl = beginLoad();
  drive.activeId = item.id;
  local.activeId = null;
  emit(EV.DRIVE_ACTIVE);
  emit(EV.LOCAL_LIST);
  writeHash({ folder: drive.rootId, file: item.id });
  const label = `Завантажую ${item.name}`;
  showLoading(`${label}…`, item.size ? 0 : null);
  try {
    const key = cacheKey(item);
    let buffer = await cacheGet(key);
    if (!buffer) {
      buffer = await downloadDriveFile(item, ctl.abort.signal, (p) => { if (isCurrent(ctl)) showLoading(`${label} — ${Math.round(p * 100)}%`, p); });
      if (!isCurrent(ctl)) return;
      cachePut(key, item.id, buffer);
    }
    showLoading('Підтягую текстури…');
    const textures = await resolveDriveTextures(buffer, folderItems, item.parent || drive.stack.at(-1)?.id || '', ctl.abort.signal);
    if (!isCurrent(ctl)) { for (const u of textures.values()) URL.revokeObjectURL(u); return; }
    showLoading('Розбираю FBX…');
    await nextPaint();
    const { object, missing } = parseFBX(buffer, textures);
    if (!isCurrent(ctl)) return;
    showModel(object, { name: item.name, source: 'drive', size: buffer.byteLength, fileId: item.id, md5: item.md5, modifiedBy: item.modifiedBy, modifiedTime: item.modifiedTime }, [...textures.values()], missing);
  } catch (e) {
    if (e.name === 'AbortError' || !isCurrent(ctl)) return;
    if (!(e instanceof AuthError)) toast(e.message, 'error');
    drive.activeId = view.meta?.fileId || null;
    emit(EV.DRIVE_ACTIVE);
  } finally {
    endLoad(ctl);
  }
}
