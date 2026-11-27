import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { formatBytes } from '../core/format.js';
import { isLocalActive, local, openLocal } from '../app/index.js';
import { ICONS } from './icons.js';

function renderLocalList() {
  const ul = $('local-list');
  ul.hidden = local.entries.length < 2;
  ul.replaceChildren(...local.entries.map((entry) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = isLocalActive(entry) ? 'active' : '';
    b.innerHTML = `<span class="ico">${ICONS.file}</span><span class="name"></span><span class="meta"></span>`;
    b.querySelector('.name').textContent = entry.file.name;
    b.querySelector('.meta').textContent = formatBytes(entry.file.size);
    b.addEventListener('click', () => openLocal(entry));
    li.append(b);
    return li;
  }));
}

export function initLocalList() {
  on(EV.LOCAL_LIST, renderLocalList);
}
