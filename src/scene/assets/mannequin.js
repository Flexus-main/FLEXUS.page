import * as THREE from 'three';

// Розпізнає гуманоїдний скелет за назвами й ієрархією кісток (Mixamo, AdvancedSkeleton, Unreal, 3ds Max Biped тощо).
const HELPER_BONE_RE = /twist|roll|part\d|helper|bend|adjust|correct|(^|[^a-z])ik|pole|ctrl|control|target|nub|end|attach|socket|weapon|prop/;
const FINGER_RE = /thumb|index|middle|ring|pinky|pinkie|little|finger|digit|carpal|nail/;

function boneSide(raw) {
  const lower = raw.toLowerCase();
  if (/left/.test(lower) || /(^|[^a-z])l([^a-z]|$)/.test(lower) || /[a-z0-9]L$/.test(raw)) return 'L';
  if (/right/.test(lower) || /(^|[^a-z])r([^a-z]|$)/.test(lower) || /[a-z0-9]R$/.test(raw)) return 'R';
  return '';
}

export function findHumanoid(root) {
  const bones = [], info = new Map();
  root.traverse((o) => {
    if (!o.isBone) return;
    const raw = o.name.replace(/^.*[:|]/, '');
    let depth = 0;
    for (let p = o.parent; p; p = p.parent) depth++;
    bones.push(o);
    info.set(o, { lower: raw.toLowerCase(), side: boneSide(raw), depth });
  });
  if (bones.length < 12) return null;
  const isHelper = (b) => HELPER_BONE_RE.test(info.get(b).lower);
  const top = (test) => bones.filter((b) => !isHelper(b) && test(info.get(b))).sort((a, b) => info.get(a).depth - info.get(b).depth)[0] || null;
  const up = (b) => { let p = b?.parent; while (p?.isBone && isHelper(p)) p = p.parent; return p?.isBone ? p : null; };
  const isAncestor = (a, b) => { for (let p = b?.parent; p; p = p.parent) if (p === a) return true; return false; };
  const common = (a, b) => { for (let p = a; p?.isBone; p = p.parent) if (p === b || isAncestor(p, b)) return p; return null; };
  // FBXLoader дублює кістку дочірньою з тим самим ім'ям, коли до скелета прив'язано кілька мешів — такі дублікати пропускаємо
  const kids = (b) => b.children.filter((c) => c.isBone && c.name !== b.name);

  const h = {};
  for (const s of ['L', 'R']) {
    const hand = top((i) => i.side === s && /hand|wrist/.test(i.lower) && !FINGER_RE.test(i.lower));
    const foot = top((i) => i.side === s && /foot|ankle/.test(i.lower) && !/toe|ball/.test(i.lower));
    const lowerArm = up(hand), upperArm = up(lowerArm), lowerLeg = up(foot), upperLeg = up(lowerLeg);
    if (!hand || !foot || !upperArm || !upperLeg) return null;
    const toe = kids(foot).find((c) => /toe|ball/.test(info.get(c).lower)) || null;
    h[s] = { hand, lowerArm, upperArm, foot, lowerLeg, upperLeg, toe, toeEnd: toe ? kids(toe)[0] || null : null, fingers: kids(hand) };
  }
  const head = top((i) => !i.side && /head/.test(i.lower));
  const chest = common(h.L.upperArm, h.R.upperArm);
  const hips = common(h.L.upperLeg, h.R.upperLeg);
  if (!head || !chest || !hips || !isAncestor(chest, head) || !(hips === chest || isAncestor(hips, chest))) return null;
  for (const s of ['L', 'R']) {
    const c = up(h[s].upperArm);
    h[s].clavicle = c && c !== chest && isAncestor(chest, c) ? c : null;
  }
  const n = up(head);
  h.neck = n && n !== chest && isAncestor(chest, n) ? n : null;
  h.torsoTop = h.neck || chest;
  h.chain = [];
  for (let b = h.torsoTop; b !== hips; b = b.parent) { if (!b) return null; h.chain.unshift(b); }
  h.chain.unshift(hips);
  let headEnd = null;
  head.traverse((c) => { if (!headEnd && c !== head && c.isBone && /end|top|nub/.test(c.name.toLowerCase())) headEnd = c; });
  Object.assign(h, { head, chest, hips, headEnd });
  return h;
}

// Манекен з капсул, прикріплених до кісток: рухається разом зі скелетом. Розміри — від зросту скелета.
export function buildMannequin(h) {
  h.hips.updateWorldMatrix(true, true);
  const P = (b) => b.getWorldPosition(new THREE.Vector3());
  const S = P(h.head).distanceTo(P(h.L.foot).add(P(h.R.foot)).multiplyScalar(0.5));
  if (!(S > 1e-6)) return 0;
  const lateral = P(h.R.upperArm).sub(P(h.L.upperArm));
  if (lateral.lengthSq() < 1e-12) lateral.set(1, 0, 0);
  lateral.normalize();
  const material = new THREE.MeshStandardMaterial({ name: 'mannequin', color: 0xb7c0cc, roughness: 0.55, metalness: 0 });
  const m = new THREE.Matrix4(), basis = new THREE.Matrix4(), q = new THREE.Quaternion();
  let parts = 0;

  const place = (parent, geometry, center, yDir, sx = 1, sz = 1) => {
    const y = yDir.clone().normalize();
    const x = lateral.clone().addScaledVector(y, -lateral.dot(y));
    if (x.lengthSq() < 1e-6) x.set(0, 0, 1).addScaledVector(y, -y.z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0).addScaledVector(y, -y.x);
    x.normalize();
    q.setFromRotationMatrix(basis.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
    m.compose(center, q, new THREE.Vector3(sx, 1, sz)).premultiply(parent.matrixWorld.clone().invert());
    const mesh = new THREE.Mesh(geometry, material);
    m.decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.userData.mannequin = true;
    mesh.frustumCulled = false;
    parent.add(mesh);
    parts++;
  };
  const capsule = (parent, a, b, r, { trimB = 0, sz = 1 } = {}) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-6) return;
    dir.divideScalar(len);
    const end = b.clone().addScaledVector(dir, -Math.min(trimB, len * 0.9));
    place(parent, new THREE.CapsuleGeometry(r, Math.max(a.distanceTo(end), 1e-4), 6, 16), a.clone().add(end).multiplyScalar(0.5), dir, 1, sz);
  };

  // тулуб і таз
  const chain = h.chain;
  for (let i = 0; i + 1 < chain.length; i++) {
    const last = i + 2 === chain.length;
    const r = S * (last ? 0.1 : 0.09);
    capsule(chain[i], P(chain[i]), P(chain[i + 1]), r, { sz: 0.62, trimB: last ? r * 0.8 : 0 });
  }
  capsule(h.hips, P(h.L.upperLeg), P(h.R.upperLeg), S * 0.075);

  // шия й голова
  const neckBase = h.torsoTop, hp = P(h.head);
  if (neckBase !== h.head) capsule(neckBase, P(neckBase), hp, S * 0.035);
  let center, r, upDir = hp.clone().sub(P(neckBase));
  if (h.headEnd) {
    const he = P(h.headEnd);
    center = hp.clone().add(he).multiplyScalar(0.5);
    r = THREE.MathUtils.clamp(hp.distanceTo(he) * 0.55, S * 0.06, S * 0.25);
    upDir = he.sub(hp);
  } else {
    r = S * 0.075;
    center = hp.clone().addScaledVector(upDir.clone().normalize(), r * 0.9);
  }
  if (upDir.lengthSq() < 1e-12) upDir.set(0, 1, 0);
  place(h.head, new THREE.SphereGeometry(r, 24, 16), center, upDir, 0.9, 0.95);

  // руки й ноги
  const worldUp = new THREE.Vector3(0, 1, 0);
  for (const s of ['L', 'R']) {
    const a = h[s];
    capsule(a.clavicle || h.chest, a.clavicle ? P(a.clavicle) : P(neckBase), P(a.upperArm), S * 0.038);
    capsule(a.upperArm, P(a.upperArm), P(a.lowerArm), S * 0.04);
    capsule(a.lowerArm, P(a.lowerArm), P(a.hand), S * 0.034);

    const hw = P(a.hand);
    let dir = null;
    if (a.fingers.length) {
      dir = a.fingers.reduce((acc, f) => acc.add(P(f)), new THREE.Vector3()).divideScalar(a.fingers.length).sub(hw);
      if (dir.length() < S * 0.02) dir = null;
    }
    if (!dir) dir = hw.clone().sub(P(a.lowerArm));
    const handLen = THREE.MathUtils.clamp((a.fingers.length ? dir.length() * 1.8 : S * 0.1), S * 0.08, S * 0.16);
    const rh = S * 0.03;
    capsule(a.hand, hw, hw.clone().addScaledVector(dir.normalize(), handLen), rh, { trimB: rh });

    capsule(a.upperLeg, P(a.upperLeg), P(a.lowerLeg), S * 0.058);
    capsule(a.lowerLeg, P(a.lowerLeg), P(a.foot), S * 0.048);

    const fp = P(a.foot);
    const tip = a.toeEnd ? P(a.toeEnd)
      : a.toe ? P(a.toe).sub(fp).multiplyScalar(1.4).add(fp)
      : fp.clone().addScaledVector(new THREE.Vector3().crossVectors(worldUp, lateral), S * 0.13);
    const rf = S * 0.036;
    const ground = Math.min(tip.y, fp.y - S * 0.03);
    const heel = fp.clone();
    const back = tip.clone().sub(fp).setY(0);
    if (back.lengthSq() > 1e-12) heel.addScaledVector(back.normalize(), -S * 0.035);
    heel.y = tip.y = ground + rf * 0.85;
    capsule(a.foot, heel, tip, rf, { trimB: rf * 0.9, sz: 0.75 });
  }
  return parts;
}
