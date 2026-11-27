import { CONFIG } from '../config.js';

// URL hash (#folder=…&file=…)
export function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  return { folder: p.get('folder') || CONFIG.DEFAULT_FOLDER_ID || '', file: p.get('file') || '' };
}

export function writeHash({ folder, file }) {
  const p = new URLSearchParams();
  if (folder) p.set('folder', folder);
  if (file) p.set('file', file);
  const h = p.toString();
  history.replaceState(null, '', h ? `#${h}` : location.pathname + location.search);
}
