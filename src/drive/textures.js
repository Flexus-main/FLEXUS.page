import { extractTextureRefs, mimeFor, stemOf } from '../core/files.js';
import { FOLDER_MIME } from './constants.js';
import { AuthError, drive } from './state.js';
import { driveFetch, normalizeItem } from './api.js';
import { cacheGet, cacheKey, cachePut } from './cache.js';

// Пошук текстур за назвою по всьому Диску (свої файли й ті, якими поділилися). Результат пам'ятаємо до оновлення списку.
export const texSearchCache = new Map(); // stem → items[]
async function searchDriveTextures(stems, signal) {
  const todo = stems.filter((s) => !texSearchCache.has(s));
  for (let i = 0; i < todo.length; i += 15) {
    const chunk = todo.slice(i, i + 15);
    const names = chunk.map((s) => `name contains '${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`).join(' or ');
    const data = await (await driveFetch('files', {
      q: `(${names}) and trashed = false and mimeType != '${FOLDER_MIME}'`,
      fields: 'files(id, name, mimeType, size, modifiedTime, md5Checksum, parents)',
      pageSize: '200',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    }, { signal })).json();
    for (const s of chunk) texSearchCache.set(s, []);
    for (const item of (data.files || []).map(normalizeItem)) {
      if (item.kind === 'image' && texSearchCache.has(stemOf(item.name))) texSearchCache.get(stemOf(item.name)).push(item);
    }
  }
  return stems.flatMap((s) => texSearchCache.get(s) || []);
}

// Текстури, на які посилається FBX: спершу в тій самій папці, потім будь-де на Диску.
// Підходить і той самий файл з іншим розширенням (у FBX .psd, на Диску .png).
export async function resolveDriveTextures(buffer, folderItems, folderId, signal) {
  const map = new Map();
  const refs = extractTextureRefs(buffer);
  if (!refs.size) return map;
  const refByStem = new Map([...refs].map((r) => [stemOf(r), r]));
  const pathIds = new Set(drive.stack.map((f) => f.id));
  const best = new Map(); // stem → { item, score }
  const consider = (item, sameFolder) => {
    const stem = stemOf(item.name);
    if (item.kind !== 'image' || !refByStem.has(stem)) return;
    const score = (sameFolder || item.parent === folderId ? 8 : pathIds.has(item.parent) ? 4 : 0) + (refs.has(item.name.toLowerCase()) ? 2 : 0);
    const cur = best.get(stem);
    if (!cur || score > cur.score || (score === cur.score && item.modifiedTime > cur.item.modifiedTime)) best.set(stem, { item, score });
  };
  for (const item of folderItems || []) consider(item, true);
  const unresolved = [...refByStem.keys()].filter((s) => !best.has(s));
  if (unresolved.length) {
    try {
      for (const item of await searchDriveTextures(unresolved, signal)) consider(item, false);
    } catch (e) {
      if (e.name === 'AbortError' || e instanceof AuthError) throw e;
      console.warn('Пошук текстур на Диску не вдався:', e);
    }
  }
  await Promise.all([...best.values()].map(async ({ item: img }) => {
    try {
      const key = cacheKey(img);
      let data = await cacheGet(key);
      if (!data) {
        data = await (await driveFetch(`files/${img.id}`, { alt: 'media', supportsAllDrives: 'true' }, { signal })).arrayBuffer();
        cachePut(key, img.id, data);
      }
      map.set(img.name.toLowerCase(), URL.createObjectURL(new Blob([data], { type: mimeFor(img.name) })));
    } catch (e) {
      if (e.name === 'AbortError' || e instanceof AuthError) throw e;
    }
  }));
  return map;
}
