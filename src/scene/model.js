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

export function applyWireframe() {
  view.root?.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) m.wireframe = view.wireframe;
  });
}
