import * as THREE from 'three';

const TEX_SLOTS = ['map', 'normalMap', 'bumpMap', 'specularMap', 'emissiveMap', 'alphaMap', 'aoMap', 'lightMap', 'displacementMap'];
const DEFAULT_COLOR = 0xc8c8c8;
const isDark = (c) => !c || c.r + c.g + c.b < 0.03;

function makeDefaultMaterial(src, keepColor = false) {
  const m = new THREE.MeshStandardMaterial({ name: src?.name || 'default', color: DEFAULT_COLOR, roughness: 0.7, metalness: 0 });
  if (src) {
    m.side = src.side;
    m.vertexColors = src.vertexColors;
    // справжній колір матеріалу зберігаємо; білий або чорний — це лише множник для текстури
    if (keepColor && !isDark(src.color) && Math.min(src.color.r, src.color.g, src.color.b) < 0.8) m.color.copy(src.color);
  }
  m.userData.fallback = true;
  return m;
}

// Матеріал без знайденої текстури, чорний матеріал або його відсутність замінюються дефолтним. Повертає кількість замін.
export function applyMaterialFallbacks(root) {
  const replaced = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.mannequin) return;
    const col = o.geometry?.attributes?.color;
    let blackVC = false;
    if (col) { blackVC = true; for (let i = 0; i < col.array.length && blackVC; i++) if (Math.abs(col.array[i]) > 0.02) blackVC = false; }
    const fix = (m) => {
      if (!m) return makeDefaultMaterial(null);
      if (m.userData.fallback) return m;
      if (blackVC && m.vertexColors) { m.vertexColors = false; m.needsUpdate = true; }
      if (replaced.has(m)) return replaced.get(m);
      let lostMap = false;
      for (const k of TEX_SLOTS) {
        if (!m[k]?.userData?.failed) continue;
        if (k === 'map') lostMap = true;
        m[k] = null;
        m.needsUpdate = true;
      }
      const noMaterial = m.name === THREE.Loader.DEFAULT_MATERIAL_NAME;
      const dark = !m.map && !m.vertexColors && isDark(m.color) && isDark(m.emissive);
      const out = noMaterial || lostMap || dark ? makeDefaultMaterial(m, lostMap && !noMaterial) : m;
      replaced.set(m, out);
      if (out !== m) m.dispose();
      return out;
    };
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
  });
  return [...replaced].filter(([a, b]) => a !== b).length;
}
