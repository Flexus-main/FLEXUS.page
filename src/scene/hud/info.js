import { $ } from '../../core/dom.js';
import { on } from '../../core/bus.js';
import { EV } from '../../core/events.js';
import { dtf, formatBytes, nf, plural } from '../../core/format.js';
import { view } from '../state.js';

function renderInfo({ meta, stats: { verts, tris, bones, mannequin } }) {
  $('empty-state').hidden = true;
  $('info').hidden = false;
  $('info-name').textContent = meta.name;
  $('info-name').title = meta.name;
  const badge = $('info-source');
  badge.textContent = meta.source === 'drive' ? 'Google Диск' : 'локальний файл';
  badge.className = `badge ${meta.source}`;
  const parts = [];
  if (view.hasMeshes) parts.push(`${nf.format(verts)} ${plural(verts, 'вершина', 'вершини', 'вершин')}`, `${nf.format(Math.round(tris))} ${plural(Math.round(tris), 'трикутник', 'трикутники', 'трикутників')}`);
  else parts.push(mannequin ? 'без моделі, показано манекен' : bones ? 'лише скелет' : 'без полігональної геометрії');
  if (bones) parts.push(`${nf.format(bones)} ${plural(bones, 'кістка', 'кістки', 'кісток')}`);
  parts.push(`${view.clips.length} ${plural(view.clips.length, 'анімація', 'анімації', 'анімацій')}`, formatBytes(meta.size));
  $('info-stats').textContent = parts.join(' · ');
  const extra = [];
  if (meta.modifiedTime) extra.push(`змінено ${dtf.format(new Date(meta.modifiedTime))}`);
  if (meta.modifiedBy) extra.push(meta.modifiedBy);
  $('info-extra').textContent = extra.join(' · ');
  $('info-extra').hidden = !extra.length;
}

export function initInfo() {
  on(EV.MODEL_SHOWN, renderInfo);
  on(EV.MODEL_CLEARED, () => {
    $('info').hidden = true;
    $('empty-state').hidden = false;
  });
}
