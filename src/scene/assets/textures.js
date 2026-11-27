import * as THREE from 'three';
import { TGALoader } from 'three/addons/loaders/TGALoader.js';
import { baseName } from '../../core/files.js';
import { decodePSD } from './psd.js';

// Розпізнає формат за вмістом файла, а не за розширенням з FBX.
function sniffImage(b, hint) {
  const s = String.fromCharCode(...b.subarray(0, 12));
  if (s.startsWith('\x89PNG')) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (s.startsWith('GIF8')) return 'gif';
  if (s.startsWith('BM')) return 'bmp';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp';
  if (s.startsWith('8BPS')) return 'psd';
  if (s.startsWith('DDS ')) return 'dds';
  if (s.startsWith('II*\0') || s.startsWith('MM\0*')) return 'tiff';
  if (/tga/i.test(hint)) return 'tga';
  return '';
}

const tgaParser = new TGALoader();
async function decodeTexture(url, hint) {
  const blob = await (await fetch(url)).blob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const kind = sniffImage(bytes, `${blob.type} ${hint}`);
  let source;
  if (kind === 'psd') source = decodePSD(bytes);
  else if (kind === 'tga') { const t = tgaParser.parse(bytes.buffer); source = new ImageData(new Uint8ClampedArray(t.data.buffer), t.width, t.height); }
  else if (['png', 'jpg', 'gif', 'bmp', 'webp'].includes(kind)) source = blob;
  else throw new Error(`формат ${kind || 'невідомий'} не підтримується браузером`);
  return createImageBitmap(source, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

// Завантажувач для всіх текстур FBX. Файл, якого немає ні у FBX, ні серед знайдених, позначається як відсутній
// (без запитів до сайту), а матеріал потім отримує дефолтний вигляд замість чорного.
export class SmartTextureLoader {
  constructor(manager, missing, onFail) { this.manager = manager; this.missing = missing; this.onFail = onFail; this.path = ''; }
  setPath(p) { this.path = p || ''; return this; }
  load(url) {
    const texture = new THREE.Texture();
    const name = baseName(url);
    const resolved = this.manager.resolveURL(url);
    const fail = () => { texture.userData.failed = true; if (name) this.missing.add(name); };
    if (!/^(blob|data):/.test(resolved)) { fail(); return texture; }
    this.manager.itemStart(resolved);
    decodeTexture(resolved, name)
      .then((img) => { texture.image = img; texture.flipY = false; texture.needsUpdate = true; })
      .catch((e) => { console.warn(`Текстура ${name || '(вбудована)'}: ${e.message}`); fail(); this.onFail?.(texture); })
      .finally(() => this.manager.itemEnd(resolved));
    return texture;
  }
}
