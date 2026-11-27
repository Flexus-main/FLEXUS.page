export const FBX_RE = /\.fbx$/i;
export const IMAGE_RE = /\.(png|jpe?g|tga|psd|bmp|gif|webp|tiff?)$/i;

export function baseName(url) {
  if (!url || url.startsWith('blob:') || url.startsWith('data:')) return '';
  let s = url.split(/[?#]/)[0].split(/[\\/]/).pop();
  try { s = decodeURIComponent(s); } catch { /* лишаємо як є */ }
  return s.toLowerCase();
}

export function mimeFor(name) {
  const ext = name.split('.').pop().toLowerCase();
  return { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', bmp: 'image/bmp', gif: 'image/gif', webp: 'image/webp', tga: 'image/x-tga', psd: 'image/vnd.adobe.photoshop', tif: 'image/tiff', tiff: 'image/tiff' }[ext] || 'application/octet-stream';
}

export const stemOf = (name) => name.toLowerCase().replace(/\.[^.]+$/, '');

// Імена файлів текстур, на які посилається FBX (і бінарний, і текстовий). Файл читається частинами, щоб не тримати його весь як рядок.
const TEX_REF_RE = /[^\x00-\x1f\\/:*?"<>|]{1,160}?\.(?:png|jpe?g|gif|bmp|webp|tiff?|tga|psd|dds)(?![a-z0-9])/gi;
export function extractTextureRefs(buffer) {
  const found = new Set();
  const bytes = new Uint8Array(buffer);
  const dec = new TextDecoder('latin1');
  const CHUNK = 8 << 20, OVERLAP = 1024;
  for (let off = 0; off < bytes.length; off += CHUNK) {
    const text = dec.decode(bytes.subarray(Math.max(0, off - OVERLAP), Math.min(bytes.length, off + CHUNK)));
    for (const m of text.matchAll(TEX_REF_RE)) found.add(m[0].trim().toLowerCase());
  }
  return found;
}

// Текстура за ім'ям з FBX: спершу точний збіг, потім той самий файл з іншим розширенням (FBX просить .psd, а поруч лежить .png).
export function lookupTexture(map, name) {
  if (!name) return null;
  if (map.has(name)) return map.get(name);
  const stem = stemOf(name);
  for (const [k, v] of map) if (stemOf(k) === stem) return v;
  return null;
}
