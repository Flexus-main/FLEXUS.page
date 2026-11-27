import * as THREE from 'three';
import { view } from './state.js';
import { camera, controls, fitGrid, keyLight, rimLight } from './stage.js';

// Камера рухається разом із кореневою кісткою, якщо в анімації є переміщення (root motion).
const _followTmp = new THREE.Vector3();
export function followRoot() {
  if (!view.follow || !view.rootBone) return;
  view.rootBone.getWorldPosition(_followTmp);
  const dx = _followTmp.x - view.followPos.x, dz = _followTmp.z - view.followPos.z;
  if (dx || dz) {
    camera.position.x += dx; camera.position.z += dz;
    controls.target.x += dx; controls.target.z += dz;
  }
  view.followPos.copy(_followTmp);
}

function resetFollow() {
  if (view.rootBone) view.rootBone.getWorldPosition(view.followPos);
}

export function toggleFollow() {
  view.follow = !view.follow;
  if (view.follow && view.rootBone) {
    // ставимо персонажа в центр кадру по горизонталі, далі камера їде за ним
    view.rootBone.getWorldPosition(_followTmp);
    const dx = _followTmp.x - controls.target.x, dz = _followTmp.z - controls.target.z;
    camera.position.x += dx; camera.position.z += dz;
    controls.target.x += dx; controls.target.z += dz;
  }
  resetFollow();
}

// Перехід до вигляду вздовж осі: напрямок від цілі до камери плавно обертається, ціль і відстань до неї не змінюються.
const VIEW_TIME = 0.2;
const _viewOffset = new THREE.Vector3();
let viewDir = null, viewT = 0, viewPhi = 0, viewTheta = 0, viewDPhi = 0, viewDTheta = 0;

export function setView(dir) {
  viewPhi = controls.getPolarAngle();
  viewTheta = controls.getAzimuthalAngle();
  viewDPhi = Math.acos(dir.y) - viewPhi;
  // довкола вертикалі — коротшим шляхом
  viewDTheta = THREE.MathUtils.euclideanModulo(Math.atan2(dir.x, dir.z) - viewTheta + Math.PI, 2 * Math.PI) - Math.PI;
  viewDir = dir;
  viewT = 0;
}

export function cancelView() {
  viewDir = null;
}

// Положення щокадру рахується від поточної цілі, тому перехід не заважає стеженню за персонажем.
export function tickView(dt) {
  if (!viewDir) return;
  viewT = Math.min(viewT + dt / VIEW_TIME, 1);
  const dist = camera.position.distanceTo(controls.target);
  if (viewT < 1) {
    const k = viewT * viewT * (3 - 2 * viewT);
    _viewOffset.setFromSphericalCoords(dist, viewPhi + viewDPhi * k, viewTheta + viewDTheta * k);
  } else {
    _viewOffset.copy(viewDir).multiplyScalar(dist);
    viewDir = null;
  }
  camera.position.copy(controls.target).add(_viewOffset);
}

function computeBounds(object) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    const v = new THREE.Vector3();
    object.traverse((o) => { if (o !== object) box.expandByPoint(o.getWorldPosition(v)); });
  }
  if (box.isEmpty() || box.getSize(new THREE.Vector3()).length() < 1e-6) {
    const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
    box.setFromCenterAndSize(c, new THREE.Vector3(1, 1, 1));
  }
  return box;
}

export function frameModel(updateGrid = false) {
  if (!view.root) return;
  cancelView();
  const box = computeBounds(view.root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const radius = Math.max(size.length() / 2, 1e-3);
  const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2)) * 1.2;
  const dir = new THREE.Vector3(0.55, 0.3, 1).normalize();
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.near = dist / 200;
  camera.far = dist * 200;
  camera.updateProjectionMatrix();
  controls.target.copy(center);
  controls.update();
  resetFollow();

  keyLight.position.copy(center).add(new THREE.Vector3(radius * 2, radius * 4, radius * 3));
  keyLight.target.position.copy(center);
  rimLight.position.copy(center).add(new THREE.Vector3(-radius * 3, radius * 2, -radius * 4));
  rimLight.target.position.copy(center);

  if (updateGrid) fitGrid(Math.max(size.x, size.y, size.z) * 4, center.x, box.min.y, center.z);
}
