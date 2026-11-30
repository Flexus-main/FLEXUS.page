import * as THREE from 'three';
import { view } from '../state.js';

// Режим перевірки UV на моделі: усі меші показуємо з шахівницею, меші без UV — яскраво-рожевим.
// Оригінальні матеріали зберігаємо й повертаємо, тому текстури не перезавантажуються.

const saved = new Map(); // mesh → оригінальний матеріал
let checkerMat = null, missingMat = null;

function makeCheckerTexture() {
  const N = 1024, cells = 8, cs = N / cells;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${cs * 0.34}px system-ui, sans-serif`;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      // клітинка A1 — внизу ліворуч (u,v = 0,0); літера росте з U, цифра — з V, тому дзеркальна розгортка видна по написах
      const x = col * cs, y = (cells - 1 - row) * cs;
      const dark = (row + col) % 2 === 0;
      g.fillStyle = `hsl(${col * 40} 45% ${dark ? 40 : 62}%)`;
      g.fillRect(x, y, cs, cs);
      g.strokeStyle = 'rgba(255,255,255,.22)';
      g.lineWidth = 1;
      g.beginPath();
      for (let k = 1; k < 4; k++) {
        g.moveTo(x + (cs * k) / 4, y); g.lineTo(x + (cs * k) / 4, y + cs);
        g.moveTo(x, y + (cs * k) / 4); g.lineTo(x + cs, y + (cs * k) / 4);
      }
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.strokeStyle = 'rgba(0,0,0,.45)';
      g.lineWidth = 4;
      const label = `${'ABCDEFGH'[col]}${row + 1}`;
      g.strokeText(label, x + cs / 2, y + cs / 2);
      g.fillText(label, x + cs / 2, y + cs / 2);
    }
  }
  g.strokeStyle = 'rgba(0,0,0,.55)';
  g.lineWidth = 3;
  for (let k = 0; k <= cells; k++) {
    g.beginPath(); g.moveTo(k * cs, 0); g.lineTo(k * cs, N); g.moveTo(0, k * cs); g.lineTo(N, k * cs); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function materials() {
  if (checkerMat) return;
  checkerMat = new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  checkerMat.name = 'uv-checker';
  // Усе, що виходить за 0–1, текстура повторює, тому такі місця підфарбовуємо помаранчевим.
  checkerMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
        if (vMapUv.x < -0.001 || vMapUv.x > 1.001 || vMapUv.y < -0.001 || vMapUv.y > 1.001) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.42, 0.05), 0.5);
      #endif`);
  };
  checkerMat.customProgramCacheKey = () => 'uv-checker';
  missingMat = new THREE.MeshStandardMaterial({ color: 0xff2bd6, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  missingMat.name = 'uv-missing';
}

const hasUV = (m) => (m.geometry?.attributes?.uv?.count || 0) > 0;

export function applyUvView(root) {
  materials();
  checkerMat.wireframe = missingMat.wireframe = view.wireframe;
  root.traverse((o) => {
    if (!o.isMesh || o.userData.mannequin) return;
    if (!saved.has(o)) saved.set(o, o.material);
    o.material = hasUV(o) ? checkerMat : missingMat;
  });
}

export function restoreUvView() {
  for (const [mesh, mat] of saved) mesh.material = mat;
  saved.clear();
}
