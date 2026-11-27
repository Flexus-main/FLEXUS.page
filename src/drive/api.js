import { FBX_RE, IMAGE_RE } from '../core/files.js';
import { DRIVE_API, FOLDER_MIME, SHORTCUT_MIME } from './constants.js';
import { AuthError, auth } from './state.js';
import { sessionExpired } from './auth.js';

export async function driveFetch(path, params = {}, { signal } = {}) {
  if (!auth.token || Date.now() > auth.expiresAt) { sessionExpired(); throw new AuthError('Сесія Google закінчилась — увійдіть ще раз.'); }
  const url = new URL(DRIVE_API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${auth.token}` }, signal });
  if (res.status === 401) { sessionExpired(); throw new AuthError('Сесія Google закінчилась — увійдіть ще раз.'); }
  if (!res.ok) {
    let reason = '';
    try { reason = (await res.json())?.error?.message || ''; } catch { /* не JSON */ }
    if (res.status === 404) throw new Error('Не знайдено або немає доступу. Попросіть власника папки поділитися нею з вашою поштою.');
    if (res.status === 403 && /insufficient|permission/i.test(reason)) throw new Error('Немає доступу до цього файлу. Попросіть власника папки поділитися нею з вашою поштою.');
    if (res.status === 403 || res.status === 429) throw new Error(`Google Диск тимчасово обмежив запити. Спробуйте за хвилину. ${reason}`.trim());
    throw new Error(`Помилка Google Диска (${res.status}). ${reason}`.trim());
  }
  return res;
}

export function parseFolderId(input) {
  const s = input.trim();
  const m = s.match(/\/folders\/([\w-]+)/) || s.match(/[?&]id=([\w-]+)/);
  if (m) return m[1];
  if (/^[\w-]{10,}$/.test(s)) return s;
  return '';
}

export function normalizeItem(f) {
  let id = f.id, mime = f.mimeType;
  if (mime === SHORTCUT_MIME && f.shortcutDetails) { id = f.shortcutDetails.targetId; mime = f.shortcutDetails.targetMimeType; }
  const kind = mime === FOLDER_MIME ? 'folder' : FBX_RE.test(f.name) ? 'fbx' : IMAGE_RE.test(f.name) ? 'image' : 'other';
  return {
    id, name: f.name, kind,
    size: Number(f.size) || 0,
    modifiedTime: f.modifiedTime || '',
    md5: f.md5Checksum || '',
    modifiedBy: f.lastModifyingUser?.displayName || '',
    parent: f.parents?.[0] || '',
  };
}

export async function listFolder(folderId, signal) {
  if (!/^[\w-]+$/.test(folderId)) throw new Error('Неправильний ідентифікатор папки.');
  const items = [];
  let pageToken = '';
  do {
    const params = {
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, size, modifiedTime, md5Checksum, lastModifyingUser(displayName), shortcutDetails(targetId, targetMimeType))',
      pageSize: '1000',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    };
    if (pageToken) params.pageToken = pageToken;
    const data = await (await driveFetch('files', params, { signal })).json();
    items.push(...(data.files || []).map(normalizeItem));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return items;
}

export async function downloadDriveFile(item, signal, onProgress) {
  const res = await driveFetch(`files/${item.id}`, { alt: 'media', supportsAllDrives: 'true' }, { signal });
  const total = item.size || Number(res.headers.get('content-length')) || 0;
  if (!res.body || !total) return res.arrayBuffer();
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(received / total, 1));
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out.buffer;
}
