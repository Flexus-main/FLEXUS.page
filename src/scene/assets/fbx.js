import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { baseName, lookupTexture } from '../../core/files.js';
import { view } from '../state.js';
import { applyWireframe } from '../model.js';
import { applyMaterialFallbacks } from './materials.js';
import { SmartTextureLoader } from './textures.js';

function friendlyParseError(e) {
  const msg = String(e?.message || e);
  if (/version not supported/i.test(msg)) return 'Стара версія FBX. Переекспортуйте файл у FBX 2014 або новіше (бінарний формат).';
  if (/unknown format|version number/i.test(msg)) return 'Це не схоже на FBX-файл, або файл пошкоджений.';
  return `Не вдалося прочитати FBX: ${msg}`;
}

export function parseFBX(buffer, textureMap) {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => lookupTexture(textureMap, baseName(url)) || url);
  const missing = new Set();
  let object;
  // Текстура не розпізналась уже після показу моделі — перефарбовуємо її матеріал у дефолтний.
  const onFail = () => { if (object && view.root === object) { applyMaterialFallbacks(object); applyWireframe(); } };
  manager.addHandler(/./, new SmartTextureLoader(manager, missing, onFail));
  const loader = new FBXLoader(manager);
  try {
    object = loader.parse(buffer, '');
  } catch (e) {
    console.error(e);
    throw new Error(friendlyParseError(e));
  }
  return { object, missing };
}
