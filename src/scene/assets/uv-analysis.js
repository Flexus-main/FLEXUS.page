// Перевірка UV-розгортки: чого бракує, що виходить за 0–1, перекриття, дзеркало, нерівна щільність пікселів.
// Рахує лише за геометрією (без текстур), тому працює і для сірих моделей.

const EPS_OUT = 1e-3;       // допуск виходу за межі 0–1
const EPS_AREA = 1e-9;      // трикутник UV меншої площі вважається виродженим
const RASTER_MAX_TRIS = 400000;
const RASTER_TIME_MS = 4000;

const meshName = (m) => m.name || m.geometry?.name || 'Mesh';

function rasterize(tri, count, G) {
  const cov = new Uint8Array(G * G);
  const t0 = performance.now();
  const e = 1e-9;
  let partial = false;
  for (let t = 0; t < count; t++) {
    if ((t & 1023) === 0 && performance.now() - t0 > RASTER_TIME_MS) { partial = true; break; }
    const o = t * 6;
    const x0 = tri[o] * G, y0 = tri[o + 1] * G, x1 = tri[o + 2] * G, y1 = tri[o + 3] * G, x2 = tri[o + 4] * G, y2 = tri[o + 5] * G;
    const denom = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(denom) < 1e-12) continue;
    const inv = 1 / denom;
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 0.5)), maxx = Math.min(G - 1, Math.ceil(Math.max(x0, x1, x2) - 0.5));
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 0.5)), maxy = Math.min(G - 1, Math.ceil(Math.max(y0, y1, y2) - 0.5));
    for (let j = miny; j <= maxy; j++) {
      const py = j + 0.5;
      for (let i = minx; i <= maxx; i++) {
        const px = i + 0.5;
        const w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) * inv;
        const w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) * inv;
        const w0 = 1 - w1 - w2;
        if (w0 > e && w1 > e && w2 > e) { const k = j * G + i; if (cov[k] < 2) cov[k]++; }
      }
    }
  }
  let covered = 0, over = 0;
  for (let k = 0; k < cov.length; k++) { if (cov[k] >= 1) covered++; if (cov[k] >= 2) over++; }
  return { cov, covered, over, partial };
}

/**
 * @returns {{
 *   meshes, tris, missing: {name, tris}[], uvVerts, outVerts, nanVerts, bounds: {umin, umax, vmin, vmax},
 *   degenerate, pos, neg, density: {spread, mesh}, overlap: null | {pct, util, partial, cov, size},
 *   triCount, triUV: Float32Array, triOut: Uint8Array
 * }}
 */
export function analyzeUV(root) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.mannequin && !o.userData.wireOverlay && o.geometry?.attributes?.position) meshes.push(o); });

  const res = {
    meshes: meshes.length, tris: 0, missing: [], uvVerts: 0, outVerts: 0, nanVerts: 0,
    bounds: { umin: Infinity, umax: -Infinity, vmin: Infinity, vmax: -Infinity },
    degenerate: 0, pos: 0, neg: 0, density: { spread: 1, mesh: '' }, overlap: null, triCount: 0, triUV: null, triOut: null,
  };

  let total = 0;
  for (const m of meshes) {
    const g = m.geometry;
    const n = Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3);
    res.tris += n;
    if (g.attributes.uv?.count) total += n;
  }
  const triUV = new Float32Array(total * 6), triOut = new Uint8Array(total);
  let tc = 0;

  const A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 }, C = { x: 0, y: 0, z: 0 };
  for (const mesh of meshes) {
    const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index;
    const n = Math.floor((idx ? idx.count : pos.count) / 3);
    if (!uv || !uv.count) { res.missing.push({ name: meshName(mesh), tris: n }); continue; }

    const vc = uv.count, bad = new Uint8Array(vc); // 1 — поза 0–1, 2 — NaN
    const b = res.bounds;
    for (let i = 0; i < vc; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (!Number.isFinite(u) || !Number.isFinite(v)) { bad[i] = 2; res.nanVerts++; continue; }
      if (u < b.umin) b.umin = u; if (u > b.umax) b.umax = u;
      if (v < b.vmin) b.vmin = v; if (v > b.vmax) b.vmax = v;
      if (u < -EPS_OUT || u > 1 + EPS_OUT || v < -EPS_OUT || v > 1 + EPS_OUT) { bad[i] = 1; res.outVerts++; }
    }
    res.uvVerts += vc;

    // коефіцієнт площі: перехід від локальних одиниць мешу до світових
    const det = Math.abs(mesh.matrixWorld.determinant());
    const s2 = Math.cbrt(det) ** 2 || 1;
    const ratios = new Float32Array(n);
    let rc = 0;

    for (let t = 0; t < n; t++) {
      const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      if (ia >= vc || ib >= vc || ic >= vc || bad[ia] === 2 || bad[ib] === 2 || bad[ic] === 2) continue;
      const u0 = uv.getX(ia), v0 = uv.getY(ia), u1 = uv.getX(ib), v1 = uv.getY(ib), u2 = uv.getX(ic), v2 = uv.getY(ic);
      const o = tc * 6;
      triUV[o] = u0; triUV[o + 1] = v0; triUV[o + 2] = u1; triUV[o + 3] = v1; triUV[o + 4] = u2; triUV[o + 5] = v2;
      triOut[tc] = bad[ia] === 1 || bad[ib] === 1 || bad[ic] === 1 ? 1 : 0;
      tc++;

      const area2 = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (Math.abs(area2) / 2 < EPS_AREA) { res.degenerate++; continue; }
      if (area2 > 0) res.pos++; else res.neg++;

      A.x = pos.getX(ia); A.y = pos.getY(ia); A.z = pos.getZ(ia);
      B.x = pos.getX(ib); B.y = pos.getY(ib); B.z = pos.getZ(ib);
      C.x = pos.getX(ic); C.y = pos.getY(ic); C.z = pos.getZ(ic);
      const abx = B.x - A.x, aby = B.y - A.y, abz = B.z - A.z, acx = C.x - A.x, acy = C.y - A.y, acz = C.z - A.z;
      const cx = aby * acz - abz * acy, cy = abz * acx - abx * acz, cz = abx * acy - aby * acx;
      const a3 = Math.sqrt(cx * cx + cy * cy + cz * cz) / 2 * s2;
      if (a3 > 1e-12) ratios[rc++] = Math.abs(area2) / 2 / a3;
    }

    if (rc >= 20) {
      const sorted = ratios.slice(0, rc).sort();
      const p5 = sorted[Math.floor(rc * 0.05)], p95 = sorted[Math.min(rc - 1, Math.floor(rc * 0.95))];
      if (p5 > 0) {
        const spread = Math.sqrt(p95 / p5); // щільність пікселів — це корінь із відношення площ
        if (spread > res.density.spread) res.density = { spread, mesh: meshName(mesh) };
      }
    }
  }

  res.triCount = tc;
  res.triUV = triUV.subarray(0, tc * 6);
  res.triOut = triOut.subarray(0, tc);
  if (!Number.isFinite(res.bounds.umin)) res.bounds = { umin: 0, umax: 1, vmin: 0, vmax: 1 };

  if (tc && tc <= RASTER_MAX_TRIS) {
    const G = tc > 150000 ? 512 : 1024;
    const r = rasterize(res.triUV, tc, G);
    res.overlap = { pct: r.covered ? (r.over / r.covered) * 100 : 0, util: r.covered / (G * G), partial: r.partial, cov: r.cov, size: G };
  }
  return res;
}
