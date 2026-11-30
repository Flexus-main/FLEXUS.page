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

// Сітка як у Blender / Unity: одна площина-шейдер. Дрібні й великі клітинки (крок ×10) плавно з'являються й зникають
// залежно від масштабу, осі X (червона) і Z (синя) проходять через початок координат, удалині сітка згасає.
const GRID_VERT = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const GRID_FRAG = /* glsl */ `
varying vec3 vW;
uniform vec2 uCenter;
uniform float uCell;
uniform float uPx;
uniform float uFade;
const vec3 LINE = vec3(0.80, 0.84, 0.93);
const vec3 AXIS_X = vec3(0.94, 0.33, 0.37);
const vec3 AXIS_Z = vec3(0.29, 0.56, 0.97);

// Покриття лінії сітки з кроком cell: відстань до найближчої лінії в пікселях екрана.
float lineCover(vec2 p, float cell, out float spacingPx) {
  vec2 q = p / cell;
  vec2 d = max(fwidth(q), vec2(1e-6));
  vec2 g = abs(fract(q - 0.5) - 0.5) / d;
  spacingPx = 1.0 / max(d.x, d.y);
  return clamp(1.0 - (min(g.x, g.y) - 0.5), 0.0, 1.0);
}
// Яскравість рівня залежить лише від розміру клітинки на екрані, тому перемикання рівнів не дає стрибків.
float levelAlpha(float px) {
  float vis = smoothstep(6.0, 24.0, px) * (1.0 - smoothstep(1500.0, 6000.0, px));
  return vis * mix(0.10, 0.34, smoothstep(10.0, 200.0, px));
}
float axisCover(float coord) {
  float d = abs(coord) / max(fwidth(coord), 1e-6);
  return clamp(1.5 - d, 0.0, 1.0);
}
void main() {
  vec2 p = vW.xz;
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    float cell = uCell * pow(10.0, float(i));
    float sp;
    float c = lineCover(p, cell, sp);
    float anti = smoothstep(2.0, 6.0, sp); // лінії, що зливаються в муар, гасимо
    a = a + c * anti * levelAlpha(cell * uPx) * (1.0 - a);
  }
  float fade = 1.0 - smoothstep(uFade * 0.3, uFade, length(p - uCenter));
  float ax = axisCover(vW.z); // вісь X: лінія z = 0
  float az = axisCover(vW.x); // вісь Z: лінія x = 0
  float sx = vW.x >= 0.0 ? 1.0 : 0.45; // від'ємну половину осі показуємо тьмянішою, як стрілки вказівника
  float sz = vW.z >= 0.0 ? 1.0 : 0.45;
  float aax = ax * 0.95 * sx, aaz = az * 0.95 * sz;
  vec3 col = LINE;
  float aOut = a;
  if (aax > 0.0) { float t = aax; col = (col * aOut * (1.0 - t) + AXIS_X * t) / max(aOut + t * (1.0 - aOut), 1e-4); aOut = aOut + t * (1.0 - aOut); }
  if (aaz > 0.0) { float t = aaz; col = (col * aOut * (1.0 - t) + AXIS_Z * t) / max(aOut + t * (1.0 - aOut), 1e-4); aOut = aOut + t * (1.0 - aOut); }
  aOut *= fade;
  if (aOut < 0.003) discard;
  gl_FragColor = vec4(col, aOut);
}`;

const gridMaterial = new THREE.ShaderMaterial({
  vertexShader: GRID_VERT,
  fragmentShader: GRID_FRAG,
  uniforms: { uCenter: { value: new THREE.Vector2() }, uCell: { value: 1 }, uPx: { value: 100 }, uFade: { value: 50 } },
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, // ступні моделі на рівні підлоги не мерехтять
});
const gridGeo = new THREE.PlaneGeometry(1, 1);
gridGeo.rotateX(-Math.PI / 2);
const grid = new THREE.Mesh(gridGeo, gridMaterial);
grid.frustumCulled = false;
grid.renderOrder = -1;
scene.add(grid);

const timer = new THREE.Timer();
timer.connect(document);

const gridScaleEl = $('grid-scale') || document.createElement('div'); // старий шаблон з кешу не має ламати сцену
let gridLabel = '';
const fmtCell = (x) => (+x.toPrecision(6)).toLocaleString('uk-UA', { maximumFractionDigits: 6 });

// Положення й масштаб сітки залежать від камери: площина їде за точкою, на яку дивиться камера, а крок клітинки обирається за відстанню.
function updateGrid() {
  grid.visible = view.showGrid;
  gridScaleEl.hidden = !view.showGrid || !view.root;
  if (!grid.visible) return;
  const d = Math.max(camera.position.distanceTo(controls.target), 1e-6);
  const H = renderer.domElement.height || 1;
  const pxPerUnit = H / (2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  const c0 = 10 ** Math.ceil(Math.log10(6 / pxPerUnit)); // найдрібніший крок, що ще ≥ 6 пікселів
  const fadeR = d * 14;
  gridMaterial.uniforms.uCell.value = c0;
  gridMaterial.uniforms.uPx.value = pxPerUnit;
  gridMaterial.uniforms.uFade.value = fadeR;
  gridMaterial.uniforms.uCenter.value.set(controls.target.x, controls.target.z);
  grid.position.x = controls.target.x;
  grid.position.z = controls.target.z;
  grid.scale.setScalar(fadeR * 2.2);
  const label = `Клітинка: ${fmtCell(c0)} / ${fmtCell(c0 * 10)}`;
  if (label !== gridLabel) { gridLabel = label; gridScaleEl.textContent = label; }
}

export function setGridVisible(visible) {
  grid.visible = visible;
}

// Підлога — нижня межа моделі. Розмір і центр більше не потрібні: сітка безкінечна й сама обирає крок.
export function fitGrid(size, x, y, z) {
  grid.position.y = y;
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
    updateGrid();
    renderer.render(scene, camera);
  });
}
