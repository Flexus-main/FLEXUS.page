import * as THREE from 'three';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { settings } from '../core/settings.js';
import { camera, controls, onFrame, renderer } from './stage.js';
import { cancelView } from './camera.js';
import { setDragCursor } from './cursors.js';

// Керування камерою мишею, режим обирають у налаштуваннях (settings.mouseMode).
// Обертання довкола цілі, рух і наближення виконує OrbitControls — тут лише розкладка кнопок.
// У режимі «як в Unity» права кнопка й клавіші обробляються тут: огляд з місця, політ на W A S D, наближення з Alt.
const { ROTATE, DOLLY, PAN } = THREE.MOUSE;
const MODES = {
  orbit: { LEFT: ROTATE, MIDDLE: DOLLY, RIGHT: PAN },
  wheel: { LEFT: ROTATE, MIDDLE: PAN, RIGHT: DOLLY },
  unity: { LEFT: ROTATE, MIDDLE: PAN, RIGHT: null },
};
const LOOK_SPEED = 0.004;  // радіанів на піксель
const ZOOM_SPEED = 0.005;  // частка відстані на піксель
const FLY_SPEED = 1;       // відстаней до цілі за секунду; з Shift — утричі швидше
const FLY_KEYS = { KeyD: [1, 0, 0], KeyA: [-1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0], KeyW: [0, 0, 1], KeyS: [0, 0, -1] }; // [вправо, вгору, вперед]

const held = new Set(); // затиснуті клавіші польоту (KeyboardEvent.code, тож розкладка клавіатури не важить)
let drag = '';          // дія правої кнопки: 'look' | 'dolly' | ''
let lastX = 0, lastY = 0, fast = false;
const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3(), _move = new THREE.Vector3();
const _sph = new THREE.Spherical();

const isUnity = () => settings.mouseMode === 'unity';

function applyMode() {
  Object.assign(controls.mouseButtons, MODES[settings.mouseMode] || MODES.orbit);
  held.clear();
  endDrag();
}

function onPointerDown(e) {
  if (!isUnity() || e.button !== 2 || e.pointerType === 'touch') return;
  drag = e.altKey ? 'dolly' : 'look';
  lastX = e.clientX; lastY = e.clientY;
  cancelView();
  setDragCursor(drag);
}

function onPointerMove(e) {
  if (!drag) return;
  if (!(e.buttons & 2)) { endDrag(); return; }
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  _fwd.copy(controls.target).sub(camera.position);
  if (drag === 'dolly') {
    // праворуч або вниз — ближче, як в Unity; ціль лишається на місці
    const dist = Math.max(_fwd.length() * Math.exp(-(dx + dy) * ZOOM_SPEED), camera.near * 2);
    camera.position.copy(controls.target).addScaledVector(_fwd.normalize(), -dist);
  } else {
    // камера стоїть, ціль обертається довкола неї; OrbitControls сам розверне камеру на ціль
    _sph.setFromVector3(_fwd);
    _sph.theta -= dx * LOOK_SPEED;
    _sph.phi = THREE.MathUtils.clamp(_sph.phi + dy * LOOK_SPEED, 0.01, Math.PI - 0.01);
    controls.target.copy(camera.position).add(_fwd.setFromSpherical(_sph));
  }
}

function endDrag() {
  if (!drag) return;
  drag = '';
  setDragCursor('');
}

function onKey(e) {
  fast = e.shiftKey;
  // Alt сам по собі переводить фокус у меню браузера, і після Alt + миша пробіл та стрілки перестали б працювати.
  if (e.key === 'Alt' && isUnity()) { e.preventDefault(); return; }
  if (!(e.code in FLY_KEYS)) return;
  if (e.type === 'keyup') { held.delete(e.code); return; }
  if (!isUnity() || e.ctrlKey || e.metaKey || e.altKey || !(e.target instanceof Element) || e.target.closest('input, select, textarea, button')) return;
  held.add(e.code);
  cancelView();
}

// Політ: камера і ціль зсуваються разом, тому обертання лівою кнопкою далі йде довкола точки перед камерою.
function tickFly(dt) {
  if (!held.size) return;
  let x = 0, y = 0, z = 0;
  for (const code of held) { const k = FLY_KEYS[code]; x += k[0]; y += k[1]; z += k[2]; }
  if (!x && !y && !z) return;
  _fwd.copy(controls.target).sub(camera.position);
  const dist = _fwd.length();
  _fwd.normalize();
  _right.crossVectors(_fwd, camera.up).normalize();
  _up.crossVectors(_right, _fwd);
  _move.set(0, 0, 0).addScaledVector(_right, x).addScaledVector(_up, y).addScaledVector(_fwd, z).normalize();
  _move.multiplyScalar(dist * FLY_SPEED * (fast ? 3 : 1) * dt);
  camera.position.add(_move);
  controls.target.add(_move);
}

export function initNavigation() {
  applyMode();
  on(EV.SETTINGS_CHANGED, ({ key }) => { if (key === 'mouseMode') applyMode(); });

  // OrbitControls на час натискання захоплює вказівник, тож рух і відпускання приходять і з-поза полотна.
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', () => { held.clear(); endDrag(); });
  onFrame(tickFly);
}
