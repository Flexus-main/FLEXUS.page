import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { dtf, formatBytes } from '../core/format.js';
import { download, downloadDriveItem, openDriveItem } from '../app/index.js';
import { AuthError, drive, goToCrumb, listFolder, refreshFolder } from '../drive/index.js';
import { ICONS } from './icons.js';
import { folderColor, openFolderColors } from './folder-colors.js';

// Дерево папок Диска. Стан живе лише тут: які папки розгорнуті (expanded) і що в них уже завантажено (nodes).
// Ключ папки — шлях з id від кореня («id/id»), бо ярлик може показати ту саму папку в кількох місцях.
const tree = { rootId: '', expanded: new Set(), nodes: new Map() };
// id файлів, які зараз зберігаються кнопкою в рядку: поки файл качається, кнопка неактивна.
const saving = new Set();

function renderBreadcrumbs() {
  const nav = $('breadcrumbs');
  const nodes = [];
  drive.stack.forEach((f, i) => {
    if (i) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = '/'; nodes.push(s); }
    const b = document.createElement('button');
    b.textContent = f.name;
    b.title = f.name;
    b.addEventListener('click', () => goToCrumb(i));
    nodes.push(b);
  });
  nav.replaceChildren(...nodes);
}

export function renderListMessage(text, isError = false) {
  const li = document.createElement('li');
  li.className = `list-msg${isError ? ' error' : ''}`;
  li.style.padding = '10px 14px';
  li.textContent = text;
  $('file-list').replaceChildren(li);
}

const isListed = (i) => i.kind === 'folder' || i.kind === 'fbx';

function sortedItems(items, sort) {
  return items.filter(isListed).sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
    if (sort === 'new' && a.kind === 'fbx') return (b.modifiedTime || '').localeCompare(a.modifiedTime || '');
    return a.name.localeCompare(b.name, 'uk', { numeric: true, sensitivity: 'base' });
  });
}

async function loadChildren(folder, key) {
  const node = { items: null, error: null };
  tree.nodes.set(key, node);
  let items = null;
  try {
    items = await listFolder(folder.id);
  } catch (e) {
    if (e instanceof AuthError) return;
    node.error = e;
  }
  // Запізніла відповідь: дерево вже скинули чи оновили або сесія закінчилась.
  if (tree.nodes.get(key) !== node || drive.state !== 'signed-in') return;
  if (items) {
    // parent потрібен, щоб текстури шукались поруч із файлом.
    for (const i of items) i.parent = folder.id;
    node.items = items;
    loadExpanded(items, `${key}/`);
  }
  renderDriveList();
}

// Довантажує вміст розгорнутих папок, якого ще немає: після оновлення списку або коли завантажилась батьківська папка.
function loadExpanded(items, path) {
  for (const i of items) {
    if (i.kind === 'folder' && tree.expanded.has(path + i.id) && !tree.nodes.has(path + i.id)) loadChildren(i, path + i.id);
  }
}

function toggleFolder(item, key) {
  if (tree.expanded.has(key)) tree.expanded.delete(key);
  else {
    tree.expanded.add(key);
    const node = tree.nodes.get(key);
    if (!node || node.error) loadChildren(item, key);
  }
  renderDriveList();
}

// Рядок-примітка під розгорнутою папкою, у якій нема чого показати.
function noteRows(node, depth) {
  if (!node) return [];
  if (node.error) return [{ note: node.error.message, isError: true, depth }];
  if (!node.items) return [{ note: 'Завантажую…', depth }];
  return node.items.some(isListed) ? [] : [{ note: 'Порожньо', depth }];
}

// Рядки дерева зверху вниз. Під час пошуку папка з видимими нащадками показується розгорнутою, хоч би як її лишили.
function treeRows(items, depth, path, q, sort) {
  const rows = [];
  for (const item of sortedItems(items, sort)) {
    const match = !q || item.name.toLowerCase().includes(q);
    if (item.kind === 'fbx') {
      if (match) rows.push({ item, depth, siblings: items });
      continue;
    }
    const key = path + item.id;
    const node = tree.nodes.get(key);
    const expanded = tree.expanded.has(key);
    const inner = node?.items && (q || expanded) ? treeRows(node.items, depth + 1, `${key}/`, q, sort) : [];
    if (!match && !inner.length) continue;
    const open = expanded || inner.length > 0;
    rows.push({ item, depth, key, open });
    if (open) rows.push(...(inner.length ? inner : noteRows(node, depth + 1)));
  }
  return rows;
}

function renderRow(row) {
  const li = document.createElement('li');
  li.style.setProperty('--depth', row.depth);
  if (row.note) {
    li.className = `note${row.isError ? ' error' : ''}`;
    li.textContent = row.note;
    return li;
  }
  const { item } = row;
  const isFolder = item.kind === 'folder';
  li.className = item.kind;
  const b = document.createElement('button');
  if (item.id === drive.activeId) b.className = 'active';
  b.innerHTML = isFolder
    ? `<span class="arrow">${ICONS.arrow}</span><span class="ico">${ICONS.folder}</span><span class="name"></span>`
    : `<span class="ico">${ICONS.file}</span><span class="name"></span><span class="meta"></span>`;
  b.querySelector('.name').textContent = item.name;
  b.title = item.name;
  if (isFolder) {
    b.title = `${item.name}\nПрава кнопка миші — колір папки`;
    b.setAttribute('aria-expanded', String(row.open));
    b.addEventListener('click', () => toggleFolder(item, row.key));
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); openFolderColors(item, e.clientX, e.clientY); });
    const color = folderColor(item.id);
    if (color) li.style.setProperty('--folder-color', color);
  } else {
    const meta = [];
    if (item.size) meta.push(formatBytes(item.size));
    if (item.modifiedTime) meta.push(dtf.format(new Date(item.modifiedTime)));
    if (item.modifiedBy) meta.push(item.modifiedBy);
    b.querySelector('.meta').textContent = meta.join(' · ');
    b.addEventListener('click', () => openDriveItem(item, row.siblings));
  }
  li.append(b);
  if (!isFolder) li.append(downloadButton(item));
  return li;
}

// Кнопка «Скачати» праворуч у рядку файла. Окрема від кнопки рядка, бо кнопку в кнопку вкладати не можна.
function downloadButton(item) {
  const b = document.createElement('button');
  b.className = 'dl';
  b.innerHTML = ICONS.download;
  b.title = download.folderName ? `Скачати в папку «${download.folderName}»` : 'Скачати на комп\'ютер';
  b.setAttribute('aria-label', `Скачати ${item.name}`);
  b.disabled = saving.has(item.id);
  b.addEventListener('click', async () => {
    saving.add(item.id);
    renderDriveList();
    try {
      await downloadDriveItem(item);
    } finally {
      saving.delete(item.id);
      renderDriveList();
    }
  });
  return b;
}

function renderDriveList() {
  if (drive.state !== 'signed-in' || !drive.stack.length || !drive.items) return;
  const ul = $('file-list');
  const q = $('filter').value.trim().toLowerCase();
  const rows = treeRows(drive.items, 0, '', q, $('sort').value);
  if (!rows.length) {
    renderListMessage(q ? 'Нічого не знайдено.' : 'У цій папці поки немає FBX-файлів.');
    return;
  }
  const top = ul.scrollTop;
  ul.replaceChildren(...rows.map(renderRow));
  ul.scrollTop = top;
}

// Вміст кореневої папки завантажено. Якщо це та сама папка (оновлення), розгорнуті папки лишаються і завантажуються наново.
function showDriveItems() {
  if (tree.rootId !== drive.rootId) { tree.rootId = drive.rootId; tree.expanded.clear(); }
  tree.nodes.clear();
  loadExpanded(drive.items, '');
  $('list-tools').hidden = false;
  renderDriveList();
}

export function initDriveList() {
  $('filter').addEventListener('input', renderDriveList);
  $('sort').addEventListener('change', renderDriveList);
  $('refresh').addEventListener('click', refreshFolder);

  on(EV.DRIVE_CRUMBS, renderBreadcrumbs);
  on(EV.DRIVE_MESSAGE, ({ text, isError }) => { tree.nodes.clear(); renderListMessage(text, isError); });
  on(EV.DRIVE_ITEMS, showDriveItems);
  on(EV.DRIVE_ACTIVE, renderDriveList);
  on(EV.DOWNLOAD_FOLDER, renderDriveList); // підказка на кнопці скачування називає папку
  on(EV.SETTINGS_CHANGED, ({ key }) => { if (key === 'folderColors') renderDriveList(); });
}
