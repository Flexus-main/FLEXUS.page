import * as THREE from 'three';
import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { view } from './state.js';
import { scene } from './stage.js';
import { frameModel } from './camera.js';
import { attachAnimation } from './animation.js';
import { applyMaterialFallbacks } from './assets/materials.js';
import { buildMannequin, findHumanoid } from './assets/mannequin.js';
import { restoreUvView } from './assets/uv-view.js';

function disposeObject(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const k of Object.keys(m)) if (m[k]?.isTexture) m[k].dispose();
      m.dispose();
    }
  });
}

export function clearModel() {
  restoreUvView(); // повертаємо справжні матеріали до знищення, інакше вони лишилися б не звільненими
  if (view.mixer) view.mixer.stopAllAction();
  if (view.root) { scene.remove(view.root); disposeObject(view.root); }
  if (view.skeleton) { scene.remove(view.skeleton); view.skeleton.dispose(); }
  for (const u of view.ownedUrls) URL.revokeObjectURL(u);
  Object.assign(view, { root: null, mixer: null, action: null, clips: [], skeleton: null, rootBone: null, ownedUrls: [], meta: null, playing: false });
  emit(EV.MODEL_CLEARED);
}

// meta: { name, source: 'drive'|'local', size, fileId?, modifiedBy?, modifiedTime? }
export function showModel(object, meta, ownedUrls, missing) {
  clearModel();
  view.root = object;
  view.meta = meta;
  view.ownedUrls = ownedUrls;
  scene.add(object);

  let verts = 0, tris = 0, meshes = 0, bones = 0;
  object.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      o.frustumCulled = false; // інакше анімовані моделі іноді зникають біля краю кадру
      const g = o.geometry;
      const pos = g?.attributes?.position;
      if (pos) { verts += pos.count; tris += (g.index ? g.index.count : pos.count) / 3; }
    }
    if (o.isBone) {
      bones++;
      if (!view.rootBone && !o.parent?.isBone) view.rootBone = o;
    }
  });
  view.hasMeshes = meshes > 0;
  view.hasBones = bones > 0;
  applyMaterialFallbacks(object);
  // Анімація без моделі: для гуманоїдного скелета показуємо стандартний манекен (до запуску анімації, поки скелет у вихідній позі).
  let mannequin = 0;
  if (!view.hasMeshes && view.hasBones) {
    const humanoid = findHumanoid(object);
    if (humanoid) mannequin = buildMannequin(humanoid);
  }

  view.skeleton = new THREE.SkeletonHelper(object);
  view.skeleton.visible = view.showSkeleton || (!view.hasMeshes && !mannequin);
  scene.add(view.skeleton);
  applyWireframe();

  attachAnimation(object);

  frameModel(true);

  emit(EV.MODEL_SHOWN, { meta, stats: { verts, tris, bones, mannequin }, missing });
}

// Сітка моделі (ребра трикутників) малюється помаранчевими лініями поверх звичайної моделі, як у Blender. Саму модель не ховаємо:
// для кожного мешу додається дочірній меш з тією самою геометрією, а справжні матеріали трохи відсуваються вглиб, щоб лінії не тонули в поверхні.
const WIRE_COLOR = 0xffa028;
let wireMat = null;

function addWireOverlay(mesh) {
  wireMat ??= new THREE.MeshBasicMaterial({ color: WIRE_COLOR, wireframe: true, toneMapped: false });
  const w = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, wireMat) : new THREE.Mesh(mesh.geometry, wireMat);
  if (mesh.isSkinnedMesh) { w.bindMode = mesh.bindMode; w.bind(mesh.skeleton, mesh.bindMatrix); }
  w.morphTargetInfluences = mesh.morphTargetInfluences;
  w.morphTargetDictionary = mesh.morphTargetDictionary;
  w.userData.wireOverlay = true;
  w.frustumCulled = false;
  w.renderOrder = 1;
  mesh.add(w);
  mesh.userData.wire = w;
}

export function applyWireframe() {
  const on = view.wireframe;
  const meshes = [];
  view.root?.traverse((o) => { if (o.isMesh && !o.userData.wireOverlay) meshes.push(o); });
  for (const mesh of meshes) {
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!m) continue;
      m.polygonOffset = on;
      m.polygonOffsetFactor = on ? 1 : 0;
      m.polygonOffsetUnits = on ? 1 : 0;
    }
    if (on && !mesh.userData.wire) addWireOverlay(mesh);
    if (mesh.userData.wire) mesh.userData.wire.visible = on;
  }
}
