import { emit, on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { toast } from '../core/toast.js';
import { AuthError, cacheGet, cacheKey, downloadDriveFile } from '../drive/index.js';
import { view } from '../scene/index.js';

// Кнопка «Скачати»: зберігає відкритий файл з Диска на комп'ютер.
// Якщо в налаштуваннях вибрано папку (File System Access API — є в Chrome та Edge), файл пишеться просто в неї.
// Інакше його зберігає сам браузер у свою папку завантажень.
export const download = { canPickFolder: typeof window.showDirectoryPicker === 'function', folderName: '' };

// Вибрана папка — FileSystemDirectoryHandle. У localStorage його не покласти, тому між відвідинами він лежить в IndexedDB.
const DB_NAME = 'fbx-preview', STORE = 'handles', DIR_KEY = 'download-dir';
let dir = null;
let busy = false;

function withStore(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

function setFolder(handle) {
  dir = handle;
  download.folderName = handle?.name || '';
  emit(EV.DOWNLOAD_FOLDER);
  // Без IndexedDB (приватний режим) папка діє до закриття вкладки.
  withStore('readwrite', (s) => (handle ? s.put(handle, DIR_KEY) : s.delete(DIR_KEY))).catch(() => {});
}

export async function chooseDownloadFolder() {
  try {
    setFolder(await window.showDirectoryPicker({ id: 'fbx-preview-download', mode: 'readwrite' }));
  } catch (e) {
    if (e.name !== 'AbortError') toast('Не вдалося вибрати папку.', 'error', undefined, e.message);
  }
}

export function clearDownloadFolder() {
  setFolder(null);
}

// Після перезапуску браузер знову питає дозвіл на запис. Просити його можна лише одразу після кліку.
async function canWrite() {
  const mode = { mode: 'readwrite' };
  return (await dir.queryPermission(mode)) === 'granted' || (await dir.requestPermission(mode)) === 'granted';
}

async function writeToFolder(name, buffer) {
  const existed = await dir.getFileHandle(name).then(() => true, () => false);
  const out = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await out.write(buffer);
  await out.close();
  return existed;
}

function saveViaBrowser(name, buffer) {
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/octet-stream' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function downloadCurrent() {
  const meta = view.meta;
  if (busy || meta?.source !== 'drive') return;
  busy = true;
  try {
    if (dir && !(await canWrite())) {
      toast(`Немає дозволу записувати в папку «${dir.name}».`, 'error', undefined, 'Натисніть «Скачати» ще раз і дозвольте доступ у вікні браузера або виберіть іншу папку в налаштуваннях.');
      return;
    }
    // Щойно відкритий файл уже лежить у кеші, тож повторно з Диска він зазвичай не качається.
    const item = { id: meta.fileId, name: meta.name, size: meta.size, md5: meta.md5, modifiedTime: meta.modifiedTime };
    const buffer = (await cacheGet(cacheKey(item))) || await downloadDriveFile(item, undefined, () => {});
    const name = meta.name.replace(/[\\/:*?"<>|]/g, '_'); // символи, яких не можна в імені файла на Windows
    if (dir) {
      const existed = await writeToFolder(name, buffer);
      toast(`${existed ? 'Замінено в папці' : 'Збережено в папку'} «${dir.name}»: ${name}`, 'info', undefined, '');
    } else {
      saveViaBrowser(name, buffer);
      toast(`Збережено в папку завантажень браузера: ${name}`, 'info', undefined, download.canPickFolder ? 'Свою папку можна вибрати в налаштуваннях — кнопка з шестернею вгорі панелі.' : '');
    }
  } catch (e) {
    if (e instanceof AuthError) return;
    if (e.name === 'NotFoundError' && dir) toast(`Папку «${dir.name}» не знайдено.`, 'error', undefined, 'Можливо, її перейменували або видалили. Виберіть папку заново в налаштуваннях.');
    else toast('Не вдалося зберегти файл.', 'error', undefined, e.message);
  } finally {
    busy = false;
  }
}

export async function initDownload() {
  on(EV.DOWNLOAD_REQUEST, downloadCurrent);
  if (!download.canPickFolder) return;
  try {
    const saved = await withStore('readonly', (s) => s.get(DIR_KEY));
    if (!saved || dir) return;
    dir = saved;
    download.folderName = saved.name;
    emit(EV.DOWNLOAD_FOLDER);
  } catch { /* папку доведеться вибрати заново */ }
}
