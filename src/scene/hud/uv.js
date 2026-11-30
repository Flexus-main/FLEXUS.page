import { $, nextPaint } from '../../core/dom.js';
import { on } from '../../core/bus.js';
import { EV } from '../../core/events.js';
import { hotkey } from '../../core/hotkeys.js';
import { nf } from '../../core/format.js';
import { view } from '../state.js';
import { applyWireframe } from '../model.js';
import { analyzeUV } from '../assets/uv-analysis.js';
import { applyUvView, restoreUvView } from '../assets/uv-view.js';

let active = false;      // режим увімкнено кнопкою; зберігається між файлами
let cache = null;        // { root, result }
let token = 0;           // відкидає застарілий аналіз, якщо модель змінилась під час розрахунку
let result = null;
let offscreen = null;    // карта покриття розгортки (синій — одне покриття, червоний — перекриття)
const cam = { s: 1, ox: 0, oy: 0 }; // 2D-вигляд: масштаб (пікселів на одиницю UV) і зсув початку координат
let drawQueued = false;

const f = (x, d = 1) => x.toLocaleString('uk-UA', { maximumFractionDigits: d });

function item(kind, text, hint) {
  const li = document.createElement('li');
  li.className = kind;
  li.textContent = text;
  if (hint) li.title = hint;
  $('uv-report').append(li);
}

function listNames(arr) {
  const shown = arr.slice(0, 3).map((m) => `${m.name} (${nf.format(m.tris)})`).join(', ');
  return arr.length > 3 ? `${shown} та ще ${arr.length - 3}` : shown;
}

function renderReport(r) {
  const ul = $('uv-report');
  ul.textContent = '';
  item('info', `Меші: ${nf.format(r.meshes)} · трикутники: ${nf.format(r.tris)}`);
  if (r.missing.length) item('bad', `Немає UV: ${listNames(r.missing)}`, 'Такі меші на моделі показано рожевим. Без UV текстура на них не ляже.');
  else item('ok', 'UV є в усіх мешах');
  if (r.nanVerts) item('bad', `Зіпсовані UV (NaN): ${nf.format(r.nanVerts)} верш.`, 'У файлі некоректні числа замість координат. Такі трикутники пропущено.');

  if (r.triCount) {
    const b = r.bounds;
    if (r.outVerts) {
      item('warn', `Поза 0–1: ${f((r.outVerts / r.uvVerts) * 100)}% верш. · U ${f(b.umin, 2)}…${f(b.umax, 2)}, V ${f(b.vmin, 2)}…${f(b.vmax, 2)}`,
        'Текстура повторюється (тайлінг), на моделі такі місця підфарбовано помаранчевим. Для атласу персонажа це зазвичай помилка, для підлоги чи стін — норма.');
    } else item('ok', 'Усі UV в межах 0–1');

    if (r.overlap) {
      const o = r.overlap;
      if (o.pct > 0.5) item('warn', `Перекриття: ${f(o.pct)}% зайнятої площі${o.partial ? ' (неповна перевірка)' : ''}`,
        'Різні частини моделі лягають на те саме місце текстури. Для симетричних половин це може бути навмисним, для запікання освітлення чи ручного малювання — помилка. На розгортці показано червоним.');
      else item('ok', 'Перекриттів немає');
      item('info', `Заповнення полотна 0–1: ${f(o.util * 100, 0)}%`, 'Яку частку квадрата текстури займає розгортка. Чим більше — тим краще використано текстуру.');
    } else {
      item('info', 'Перекриття не перевірено: забагато трикутників');
    }

    const n = r.pos + r.neg, minority = Math.min(r.pos, r.neg);
    if (n && minority / n >= 0.01) {
      item('info', `Дзеркальні трикутники: ${f((minority / n) * 100, 0)}%`,
        'Частина розгортки віддзеркалена. Для симетричних моделей це нормально, але нормал-мапа і текст на таких місцях виглядають інакше. На шахівниці дзеркало видно по написах (літери задом наперед).');
    }
    if (r.degenerate) item('warn', `Вироджені трикутники UV: ${nf.format(r.degenerate)}`, 'Трикутники, схлопнуті в лінію чи точку на розгортці: на них текстура розтягується в смугу.');
    if (r.density.spread > 3) item('warn', `Щільність пікселів нерівна: ×${f(r.density.spread)} (${r.density.mesh})`,
      'Порівняно розмір ділянки на моделі з її розміром на розгортці. Між найрозтягнутішими й найстисненішими трикутниками різниця в стільки разів. На шахівниці це видно як різний розмір клітинок.');
    else if (r.density.mesh) item('ok', `Щільність пікселів рівна (×${f(r.density.spread)})`);
  }
}

function buildOffscreen(r) {
  offscreen = null;
  if (!r.overlap) return;
  const { cov, size } = r.overlap;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let k = 0; k < cov.length; k++) {
    const v = cov[k];
    if (!v) continue;
    const o = k * 4;
    if (v === 1) { d[o] = 143; d[o + 1] = 168; d[o + 2] = 255; d[o + 3] = 70; }
    else { d[o] = 255; d[o + 1] = 72; d[o + 2] = 72; d[o + 3] = 190; }
  }
  g.putImageData(img, 0, 0);
  offscreen = c;
}

// ----- 2D-розгортка -----

function resizeCanvas() {
  const c = $('uv-canvas');
  const w = c.clientWidth || 300, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(w * dpr); }
  return dpr;
}

function fitView() {
  const c = $('uv-canvas');
  const size = c.clientWidth || 300;
  const b = result?.bounds || { umin: 0, umax: 1, vmin: 0, vmax: 1 };
  const umin = Math.min(0, b.umin), umax = Math.max(1, b.umax), vmin = Math.min(0, b.vmin), vmax = Math.max(1, b.vmax);
  const span = Math.max(umax - umin, vmax - vmin) * 1.12;
  cam.s = size / span;
  cam.ox = size / 2 - ((umin + umax) / 2) * cam.s;
  cam.oy = size / 2 + ((vmin + vmax) / 2) * cam.s; // екранна y початку координат: v росте вгору
}

function queueDraw() {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}


// ----- швидке малювання ребер -----

let wire = null; // { size, canvas, img, u32, hit, hitOut }

function wireLine(arr, size, x0, y0, x1, y1) {
  // обрізання відрізка по полотну (Ліанга — Барскі), щоб при великому наближенні не крокувати мільйони пікселів
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0, max = size - 1;
  const p = [-dx, dx, -dy, dy], q = [x0, max - x0, y0, max - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return; if (r > t0) t0 = r; } else { if (r < t0) return; if (r < t1) t1 = r; }
  }
  const ax = x0 + t0 * dx, ay = y0 + t0 * dy, bx = x0 + t1 * dx, by = y0 + t1 * dy;
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) | 0;
  if (steps === 0) { const k = (ay | 0) * size + (ax | 0); if (arr[k] < 255) arr[k]++; return; }
  const sx = (bx - ax) / steps, sy = (by - ay) / steps;
  let x = ax, y = ay;
  for (let i = 0; i <= steps; i++, x += sx, y += sy) {
    const k = (y | 0) * size + (x | 0);
    if (arr[k] < 255) arr[k]++;
  }
}

function drawWire(g, size, cssSize, dpr) {
  if (!wire || wire.size !== size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    wire = { size, canvas: c, ctx, img, u32: new Uint32Array(img.data.buffer), hit: new Uint8Array(size * size), hitOut: new Uint8Array(size * size) };
  }
  const { hit, hitOut, u32 } = wire;
  hit.fill(0); hitOut.fill(0);
  const uv = result.triUV, out = result.triOut, n = result.triCount;
  const s = cam.s * dpr, ox = cam.ox * dpr, oy = cam.oy * dpr;
  for (let t = 0; t < n; t++) {
    const o = t * 6;
    const ax = ox + uv[o] * s, ay = oy - uv[o + 1] * s, bx = ox + uv[o + 2] * s, by = oy - uv[o + 3] * s, cx = ox + uv[o + 4] * s, cy = oy - uv[o + 5] * s;
    if ((ax < 0 && bx < 0 && cx < 0) || (ay < 0 && by < 0 && cy < 0) || (ax >= size && bx >= size && cx >= size) || (ay >= size && by >= size && cy >= size)) continue;
    const arr = out[t] ? hitOut : hit;
    wireLine(arr, size, ax, ay, bx, by);
    wireLine(arr, size, bx, by, cx, cy);
    wireLine(arr, size, cx, cy, ax, ay);
  }
  for (let k = 0; k < u32.length; k++) {
    const o = hitOut[k], h = hit[k];
    if (o) u32[k] = ((Math.min(255, 170 + o * 40) << 24) | (60 << 16) | (140 << 8) | 255) >>> 0;
    else if (h) u32[k] = ((Math.min(255, 80 + h * 45) << 24) | (255 << 16) | (180 << 8) | 160) >>> 0;
    else u32[k] = 0;
  }
  wire.ctx.putImageData(wire.img, 0, 0);
  g.drawImage(wire.canvas, 0, 0, cssSize, cssSize);
}

function draw() {
  const canvas = $('uv-canvas');
  if (!result || $('uv-panel').hidden) return;
  const dpr = resizeCanvas();
  const g = canvas.getContext('2d');
  const W = canvas.width / dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#12151b';
  g.fillRect(0, 0, W, W);

  const X = (u) => cam.ox + u * cam.s, Y = (v) => cam.oy - v * cam.s;
  const u0 = Math.floor(-cam.ox / cam.s), u1 = Math.ceil((W - cam.ox) / cam.s);
  const v0 = Math.floor((cam.oy - W) / cam.s), v1 = Math.ceil(cam.oy / cam.s);

  // квадрат 0–1: тло, чверті, рамка
  g.fillStyle = '#1b2029';
  g.fillRect(X(0), Y(1), cam.s, cam.s);
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(255,255,255,.07)';
  g.beginPath();
  for (let k = 1; k < 8; k++) {
    g.moveTo(X(k / 8), Y(0)); g.lineTo(X(k / 8), Y(1));
    g.moveTo(X(0), Y(k / 8)); g.lineTo(X(1), Y(k / 8));
  }
  g.stroke();
  // цілі тайли довкола (UDIM / повторення)
  g.strokeStyle = 'rgba(255,255,255,.14)';
  g.beginPath();
  for (let u = Math.max(u0, -50); u <= Math.min(u1, 50); u++) { g.moveTo(X(u), 0); g.lineTo(X(u), W); }
  for (let v = Math.max(v0, -50); v <= Math.min(v1, 50); v++) { g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); }
  g.stroke();

  if (offscreen) {
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(X(0), Y(0));
    g.scale(cam.s, -cam.s);
    g.drawImage(offscreen, 0, 0, 1, 1);
    g.restore();
  }

  // ребра трикутників: звичайні й ті, що виходять за 0–1. Векторний stroke на сотнях тисяч ребер гальмує секундами,
  // тому лінії малюємо в піксельний буфер самі, а густину ребер показуємо яскравістю.
  drawWire(g, canvas.width, W, dpr);

  g.strokeStyle = 'rgba(143,168,255,.9)';
  g.lineWidth = 1.5;
  g.strokeRect(X(0), Y(1), cam.s, cam.s);
}

function initCanvasInput() {
  const c = $('uv-canvas');
  let drag = null;
  c.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = c.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    const k = Math.exp(-e.deltaY * 0.0015);
    const ns = Math.min(Math.max(cam.s * k, 5), 20000);
    const real = ns / cam.s;
    cam.ox = mx - (mx - cam.ox) * real;
    cam.oy = my - (my - cam.oy) * real;
    cam.s = ns;
    queueDraw();
  }, { passive: false });
  c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    const u = (e.clientX - r.left - cam.ox) / cam.s, v = (cam.oy - (e.clientY - r.top)) / cam.s;
    $('uv-coord').textContent = `U ${f(u, 3)} · V ${f(v, 3)}`;
    if (!drag) return;
    cam.ox += e.clientX - drag.x; cam.oy += e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    queueDraw();
  });
  c.addEventListener('pointerup', () => { drag = null; });
  c.addEventListener('pointerleave', () => { $('uv-coord').textContent = ''; });
  c.addEventListener('dblclick', () => { fitView(); queueDraw(); });
}

// ----- режим -----

async function showReport() {
  const my = ++token;
  const root = view.root;
  if (cache?.root === root) {
    result = cache.result;
  } else {
    $('uv-report').textContent = 'Аналіз розгортки…';
    await nextPaint();
    if (my !== token || view.root !== root || !active) return;
    result = analyzeUV(root);
    cache = { root, result };
    buildOffscreen(result);
  }
  if (!offscreen) buildOffscreen(result);
  renderReport(result);
  fitView();
  queueDraw();
}

function sync() {
  const usable = !!view.root && view.hasMeshes;
  $('t-uv').disabled = !usable;
  const show = active && usable;
  $('t-uv').classList.toggle('on', show);
  $('uv-panel').hidden = !show;
  if (show) {
    applyUvView(view.root);
    applyWireframe(); // відсув у глибину для сітки моделі діє й на матеріали шахівниці
    showReport();
  } else {
    token++;
    restoreUvView();
    applyWireframe();
  }
}

function toggle() {
  if ($('t-uv').disabled) return;
  active = !active;
  sync();
}

export function initUV() {
  if (!$('t-uv')) return; // старий шаблон з кешу: кнопки ще немає
  $('t-uv').addEventListener('click', toggle);
  $('uv-close').addEventListener('click', () => { active = false; sync(); });
  hotkey('KeyU', toggle);
  initCanvasInput();
  on(EV.MODEL_SHOWN, () => { cache = null; sync(); });
  on(EV.MODEL_CLEARED, () => { cache = null; result = null; offscreen = null; sync(); });
  window.addEventListener('resize', () => queueDraw());
}
