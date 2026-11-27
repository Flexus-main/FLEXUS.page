import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { nextPaint } from '../core/dom.js';
import { FBX_RE, IMAGE_RE, mimeFor } from '../core/files.js';
import { plural } from '../core/format.js';
import { toast } from '../core/toast.js';
import { drive } from '../drive/index.js';
import { parseFBX, showLoading, showModel, view } from '../scene/index.js';
import { readHash, writeHash } from './hash.js';
import { beginLoad, endLoad, isCurrent } from './load.js';

export const local = { textures: new Map(), entries: [], activeId: null };

export const isLocalActive = (entry) => entry.id === local.activeId && view.meta?.source !== 'drive';

export function handleLocalFiles(fileList) {
  const files = [...fileList];
  let images = 0;
  for (const f of files) {
    if (!IMAGE_RE.test(f.name)) continue;
    const key = f.name.toLowerCase();
    if (local.textures.has(key)) URL.revokeObjectURL(local.textures.get(key));
    local.textures.set(key, URL.createObjectURL(f.slice(0, f.size, mimeFor(f.name))));
    images++;
  }
  const fbx = files.filter((f) => FBX_RE.test(f.name));
  if (!fbx.length) {
    if (!images) { toast('Це не FBX-файл. Перетягніть файл із розширенням .fbx.', 'error'); return; }
    const current = local.entries.find((e) => e.id === local.activeId);
    if (current && view.meta?.source === 'local') { toast(`Додано ${images} ${plural(images, 'текстуру', 'текстури', 'текстур')}, перевідкриваю модель.`); openLocal(current); }
    else toast(`Додано ${images} ${plural(images, 'текстуру', 'текстури', 'текстур')}. Тепер відкрийте FBX.`);
    return;
  }
  let first = null;
  for (const f of fbx) {
    const id = `${f.name}|${f.size}|${f.lastModified}`;
    let entry = local.entries.find((e) => e.id === id);
    if (!entry) { entry = { id, file: f }; local.entries.push(entry); }
    first ??= entry;
  }
  openLocal(first);
}

export async function openLocal(entry) {
  const ctl = beginLoad();
  local.activeId = entry.id;
  drive.activeId = null;
  emit(EV.LOCAL_LIST);
  emit(EV.DRIVE_ACTIVE);
  showLoading(`Відкриваю ${entry.file.name}…`);
  try {
    const buffer = await entry.file.arrayBuffer();
    if (!isCurrent(ctl)) return;
    await nextPaint();
    const { object, missing } = parseFBX(buffer, local.textures);
    if (!isCurrent(ctl)) return;
    showModel(object, { name: entry.file.name, source: 'local', size: entry.file.size }, [], missing);
    if (readHash().file) writeHash({ folder: drive.rootId || readHash().folder, file: '' });
  } catch (e) {
    if (isCurrent(ctl)) toast(e.message, 'error');
  } finally {
    endLoad(ctl);
  }
}
