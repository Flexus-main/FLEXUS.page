import { CACHE_HOST, CACHE_NAME } from './constants.js';

export const cacheKey = (item) => `${CACHE_HOST}${item.id}?v=${encodeURIComponent(item.md5 || item.modifiedTime || '')}`;

export async function cacheGet(key) {
  try {
    const res = await (await caches.open(CACHE_NAME)).match(key);
    return res ? await res.arrayBuffer() : null;
  } catch { return null; }
}

export async function cachePut(key, id, buffer) {
  try {
    const cache = await caches.open(CACHE_NAME);
    for (const req of await cache.keys()) if (req.url.startsWith(`${CACHE_HOST}${id}?`) && req.url !== key) await cache.delete(req);
    await cache.put(key, new Response(buffer));
  } catch { /* кеш необов'язковий */ }
}

export async function cacheClear() {
  try { await caches.delete(CACHE_NAME); } catch { /* немає доступу до кешу */ }
}
