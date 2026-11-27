import { $ } from '../../core/dom.js';
import { on } from '../../core/bus.js';
import { EV } from '../../core/events.js';
import { dtf, formatBytes, nf } from '../../core/format.js';
import { view } from '../state.js';

function renderInfo({ meta, stats: { verts, tris, bones, mannequin } }) {
  $('empty-state').hidden = true;
  $('info').hidden = false;
  $('info-name').textContent = meta.name;
  const details = [];
  if (meta.size) details.push(formatBytes(meta.size));
  if (meta.modifiedTime) details.push(`змінено ${dtf.format(new Date(meta.modifiedTime))}`);
  if (meta.modifiedBy) details.push(meta.modifiedBy);
  $('info-name').title = details.length ? `${meta.name} — ${details.join(' · ')}` : meta.name;
  const badge = $('info-source');
  badge.textContent = meta.source === 'drive' ? 'Google Диск' : 'локальний файл';
  badge.className = `badge ${meta.source}`;
  const parts = [];
  if (view.hasMeshes) parts.push(`Верш. ${nf.format(verts)}`, `Трик. ${nf.format(Math.round(tris))}`);
  else parts.push(mannequin ? 'Без моделі, показано манекен' : bones ? 'Лише скелет' : 'Без полігональної геометрії');
  if (bones) parts.push(`Кіст. ${nf.format(bones)}`);
  $('model-stats').textContent = parts.join(' · ');
  $('model-stats').hidden = false;
}

export function initInfo() {
  on(EV.MODEL_SHOWN, renderInfo);
  on(EV.MODEL_CLEARED, () => {
    $('info').hidden = true;
    $('model-stats').hidden = true;
    $('empty-state').hidden = false;
  });
}
