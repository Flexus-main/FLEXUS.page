import { $ } from '../core/dom.js';
import { setSetting, settings } from '../core/settings.js';

// Колір папки в дереві Диска: права кнопка миші на папці відкриває палітру.
// Кольори лежать у налаштуваннях цього браузера за id папки, тож бачить їх лише той, хто їх задав.
// Перший кружок — стандартний колір: він знімає власний.
const COLORS = [
  ['', 'Стандартний'],
  ['#ff7a7a', 'Червоний'],
  ['#ff9f5a', 'Помаранчевий'],
  ['#59d3a4', 'Зелений'],
  ['#4fc3d9', 'Бірюзовий'],
  ['#8fa8ff', 'Синій'],
  ['#b993ff', 'Фіолетовий'],
  ['#ff8fc7', 'Рожевий'],
  ['#9aa3b5', 'Сірий'],
];
let folderId = '';

export const folderColor = (id) => settings.folderColors[id] || '';

export function openFolderColors(folder, x, y) {
  folderId = folder.id;
  const menu = $('folder-colors');
  const current = folderColor(folderId);
  for (const b of menu.children) b.setAttribute('aria-checked', String(b.dataset.color === current));
  menu.hidden = false;
  // палітра з'являється біля курсора, але не виходить за край вікна
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(x, window.innerWidth - r.width - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, window.innerHeight - r.height - 4))}px`;
}

function closeFolderColors() {
  $('folder-colors').hidden = true;
}

function pickColor(color) {
  const colors = { ...settings.folderColors };
  if (color) colors[folderId] = color;
  else delete colors[folderId];
  closeFolderColors();
  setSetting('folderColors', colors);
}

export function initFolderColors() {
  const menu = $('folder-colors');
  menu.replaceChildren(...COLORS.map(([color, name]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.color = color;
    b.title = name;
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-label', name);
    if (color) b.style.setProperty('--c', color);
    b.addEventListener('click', () => pickColor(color));
    return b;
  }));
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) closeFolderColors(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFolderColors(); });
  window.addEventListener('blur', closeFolderColors);
  $('file-list').addEventListener('scroll', closeFolderColors);
}
