import { controls, renderer } from './stage.js';

// Курсор під час дії мишею: обертання — кругові стрілки, переміщення — рука, наближення — стрілки вперед/назад, огляд з місця — око.
// Для руки й стрілок це системні курсори; системних курсорів обертання й огляду немає, тому вони намальовані в тому ж стилі.
const ROTATE_CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
<g stroke="#000" stroke-width="4.2" fill="none" stroke-linecap="round"><path d="M5.42 9.61A7 7 0 0 1 18.58 9.61"/><path d="M18.58 14.39A7 7 0 0 1 5.42 14.39"/></g>
<g fill="#000" stroke="#000" stroke-width="2.2" stroke-linejoin="round"><path d="M19.61 12.43L21.02 8.72L16.14 10.5Z"/><path d="M4.39 11.57L2.98 15.28L7.86 13.5Z"/><circle cx="12" cy="12" r="1.6"/></g>
<g stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"><path d="M5.42 9.61A7 7 0 0 1 18.58 9.61"/><path d="M18.58 14.39A7 7 0 0 1 5.42 14.39"/></g>
<g fill="#fff"><path d="M19.61 12.43L21.02 8.72L16.14 10.5Z"/><path d="M4.39 11.57L2.98 15.28L7.86 13.5Z"/><circle cx="12" cy="12" r="1.6"/></g></svg>`;
const LOOK_CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
<path d="M2.6 12C5.1 8 8.3 6.2 12 6.2S18.9 8 21.4 12C18.9 16 15.7 17.8 12 17.8S5.1 16 2.6 12Z" fill="#fff" stroke="#000" stroke-width="1.7" stroke-linejoin="round"/>
<circle cx="12" cy="12" r="3.3" fill="#000"/><circle cx="13.2" cy="10.8" r="1" fill="#fff"/></svg>`;
const DRAG_CURSORS = {
  rotate: `url("data:image/svg+xml,${encodeURIComponent(ROTATE_CURSOR_SVG)}") 16 16, move`,
  pan: 'grabbing',
  dolly: 'ns-resize',
  look: `url("data:image/svg+xml,${encodeURIComponent(LOOK_CURSOR_SVG)}") 16 16, crosshair`,
};
const STATE_CURSOR = ['rotate', 'dolly', 'pan', 'rotate', 'pan', 'dolly', 'dolly']; // індекс = controls.state (ROTATE, DOLLY, PAN, TOUCH_*)

// Для дій, які OrbitControls не виконує сам (scene/navigation.js). Порожній рядок повертає звичайний курсор.
export function setDragCursor(kind) {
  renderer.domElement.style.cursor = DRAG_CURSORS[kind] || '';
}

export function initCursors() {
  controls.addEventListener('start', () => { renderer.domElement.style.cursor = DRAG_CURSORS[STATE_CURSOR[controls.state]] || ''; });
  controls.addEventListener('end', () => { renderer.domElement.style.cursor = ''; });
}
