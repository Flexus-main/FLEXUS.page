import * as THREE from 'three';
import { $ } from '../../core/dom.js';
import { camera, controls, onFrame } from '../stage.js';
import { cancelView, setView, tickView } from '../camera.js';

// Вказівник осей: обертається разом із камерою, клік по кінцю осі ставить камеру на цю вісь.
const AXIS = 30; // довжина осі в одиницях viewBox
const ALIGNED = 1 - 1e-8; // камера точно на осі (із запасом на відступ від полюса в OrbitControls)
// Вигляд: напрямок від цілі до камери та назва.
const VIEWS = {
  right: { dir: new THREE.Vector3(1, 0, 0), name: 'Справа' },
  left: { dir: new THREE.Vector3(-1, 0, 0), name: 'Зліва' },
  top: { dir: new THREE.Vector3(0, 1, 0), name: 'Зверху' },
  bottom: { dir: new THREE.Vector3(0, -1, 0), name: 'Знизу' },
  front: { dir: new THREE.Vector3(0, 0, 1), name: 'Спереду' },
  back: { dir: new THREE.Vector3(0, 0, -1), name: 'Ззаду' },
};

const ends = []; // кінці осей: { el, line, dir, name, depth }
const _drawn = new THREE.Quaternion(0, 0, 0, 0);
const _toView = new THREE.Quaternion();
const _v = new THREE.Vector3();
const byDepth = (a, b) => a.depth - b.depth;
let viewName = '';

function draw() {
  if (Math.abs(_drawn.dot(camera.quaternion)) > 1 - 1e-12) return; // орієнтація камери не змінилась
  _drawn.copy(camera.quaternion);
  _toView.copy(_drawn).invert();
  // «Зверху» і «Знизу» — лише коли +X дивиться праворуч, тобто вигляд не повернуто довкола вертикалі
  const level = _v.set(1, 0, 0).applyQuaternion(_toView).x > ALIGNED;
  let name = '';
  for (const end of ends) {
    _v.copy(end.dir).applyQuaternion(_toView); // x — праворуч, y — вгору, z — до глядача
    const x = _v.x * AXIS, y = -_v.y * AXIS;
    end.el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    if (end.line) { end.line.setAttribute('x1', (-x).toFixed(2)); end.line.setAttribute('y1', (-y).toFixed(2)); }
    end.depth = _v.z;
    if (_v.z > ALIGNED && (!end.dir.y || level)) name = end.name;
  }
  // у SVG немає z-index: ближчі до глядача кінці мають стояти в розмітці пізніше
  ends.sort(byDepth);
  const axes = $('gizmo-axes');
  for (let i = 0; i < ends.length; i++) {
    if (axes.children[i] === ends[i].el) continue;
    for (const end of ends) axes.appendChild(end.el);
    break;
  }
  if (name !== viewName) {
    viewName = name;
    $('gizmo-view').textContent = name;
    $('gizmo-view').hidden = !name;
  }
}

export function initGizmo() {
  for (const el of $('gizmo-axes').children) ends.push({ el, line: el.querySelector('line'), depth: 0, ...VIEWS[el.dataset.view] });
  $('gizmo').addEventListener('click', (e) => {
    const end = e.target.closest('.end');
    if (end) setView(VIEWS[end.dataset.view].dir);
  });
  // користувач сам повів камеру — перехід скасовано; колесо миші (state = -1) переходу не заважає
  controls.addEventListener('start', () => { if (controls.state >= 0) cancelView(); });
  onFrame(tickView);
  onFrame(draw);
  draw();
  $('gizmo').hidden = false;
}
