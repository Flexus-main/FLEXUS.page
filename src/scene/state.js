import * as THREE from 'three';

// Стан сцени. Змінює його лише scene/; іншим напрямкам — тільки читати.
export const view = {
  root: null, mixer: null, action: null, clips: [], skeleton: null,
  playing: false, scrubbing: false, loop: true, fps: 30, speed: 1,
  showGrid: true, showSkeleton: false, wireframe: false, follow: false, hasMeshes: true, hasBones: false,
  rootBone: null, followPos: new THREE.Vector3(),
  ownedUrls: [], meta: null,
};
