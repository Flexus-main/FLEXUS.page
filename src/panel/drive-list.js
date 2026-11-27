import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { dtf, formatBytes } from '../core/format.js';
import { openDriveItem } from '../app/index.js';
import { drive, enterFolder, goToCrumb, refreshFolder } from '../drive/index.js';
import { ICONS } from './icons.js';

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

function renderDriveList() {
  if (!drive.stack.length || !drive.items) return;
  const ul = $('file-list');
  const q = $('filter').value.trim().toLowerCase();
  const sort = $('sort').value;
  const visible = drive.items
    .filter((i) => (i.kind === 'folder' || i.kind === 'fbx') && (!q || i.name.toLowerCase().includes(q)))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      if (sort === 'new' && a.kind === 'fbx') return (b.modifiedTime || '').localeCompare(a.modifiedTime || '');
      return a.name.localeCompare(b.name, 'uk', { numeric: true, sensitivity: 'base' });
    });
  if (!visible.length) {
    renderListMessage(q ? 'Нічого не знайдено.' : 'У цій папці поки немає FBX-файлів.');
    return;
  }
  ul.replaceChildren(...visible.map((item) => {
    const li = document.createElement('li');
    li.className = item.kind;
    const b = document.createElement('button');
    if (item.id === drive.activeId) b.className = 'active';
    b.innerHTML = `<span class="ico">${item.kind === 'folder' ? ICONS.folder : ICONS.file}</span><span class="name"></span><span class="meta"></span>`;
    b.querySelector('.name').textContent = item.name;
    b.title = item.name;
    const meta = [];
    if (item.kind === 'fbx') {
      if (item.size) meta.push(formatBytes(item.size));
      if (item.modifiedTime) meta.push(dtf.format(new Date(item.modifiedTime)));
      if (item.modifiedBy) meta.push(item.modifiedBy);
    } else meta.push('папка');
    b.querySelector('.meta').textContent = meta.join(' · ');
    b.addEventListener('click', () => {
      if (item.kind === 'folder') { $('filter').value = ''; enterFolder(item); }
      else openDriveItem(item, drive.items);
    });
    li.append(b);
    return li;
  }));
}

export function initDriveList() {
  $('filter').addEventListener('input', renderDriveList);
  $('sort').addEventListener('change', renderDriveList);
  $('refresh').addEventListener('click', refreshFolder);

  on(EV.DRIVE_CRUMBS, renderBreadcrumbs);
  on(EV.DRIVE_MESSAGE, ({ text, isError }) => renderListMessage(text, isError));
  on(EV.DRIVE_ITEMS, () => { $('list-tools').hidden = false; renderDriveList(); });
  on(EV.DRIVE_ACTIVE, renderDriveList);
}
