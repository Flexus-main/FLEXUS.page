import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $ } from '../core/dom.js';
import { view } from './state.js';

// Полотно має потрапити в документ до створення OrbitControls, тому розмітку сцени монтує main.js ще до імпорту цього модуля.
const viewportEl = $('viewport');
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewportEl.prepend(renderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a3d45);
export const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000);
camera.position.set(2.5, 1.8, 3.5);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.35; // майже без інерції: камера зупиняється за кілька кадрів після відпускання миші
controls.target.set(0, 0.8, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f4b, 2.4));
export const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(3, 6, 4);
scene.add(keyLight, keyLight.target);
export const rimLight = new THREE.DirectionalLight(0x9fb4ff, 0.8);
rimLight.position.set(-4, 3, -5);
scene.add(rimLight, rimLight.target);

let grid = makeGrid(10);
scene.add(grid);

const timer = new THREE.Timer();
timer.connect(document);

function makeGrid(size) {
  const g = new THREE.GridHelper(size, 20, 0x666c7a, 0x4a4e58);
  g.material.transparent = true;
  g.material.opacity = 0.9;
  g.material.depthWrite = false;
  return g;
}

function niceSize(x) {
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 1e-6)));
  for (const m of [1, 2, 5, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}

export function setGridVisible(visible) {
  grid.visible = visible;
}

export function fitGrid(size, x, y, z) {
  scene.remove(grid);
  grid.geometry.dispose();
  grid.material.dispose();
  grid = makeGrid(niceSize(size));
  grid.position.set(x, y, z);
  grid.visible = view.showGrid;
  scene.add(grid);
}

const frameHandlers = []; // викликаються щокадру перед рендером, у порядку додавання
export function onFrame(fn) {
  frameHandlers.push(fn);
}

export function startStage() {
  new ResizeObserver(() => {
    const w = viewportEl.clientWidth, h = viewportEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(viewportEl);

  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.1); // після важкого розбору файлу не перескакуємо вперед
    for (const fn of frameHandlers) fn(dt);
    controls.update();
    renderer.render(scene, camera);
  });
}
