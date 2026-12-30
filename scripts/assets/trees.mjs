// 나무 뼈대와 잎 카드 배치를 만든다: node scripts/assets/trees.mjs public/models/trees.bin
// 활엽수는 공간 점유(space colonization) 방식, 침엽수는 돌려나기 가지 규칙. 외부 모형을 쓰지 않는다.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(...a), nor = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const TILE = { oak0: 0, oak1: 1, oak2: 2, gold0: 3, gold1: 4, olive: 5, willow: 6, bare: 7, pine0: 8, pine1: 9, fir0: 10, larch: 11, brush: 12 };

class Mesh { constructor() { this.v = []; this.i = []; } // [x,y,z, nx,ny,nz, u,v, ao]
  vert(p, n, u, v, ao) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, ao); return this.v.length / 9 - 1; } }

/** 가지 마디를 이어 붙인 관 */
function tube(m, pts, rad, sides, vScale = 1) {
  let up = Math.abs(nor(sub(pts[1], pts[0]))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], L = 0, prev = null;
  pts.forEach((p, i) => {
    const d = nor(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), x = nor(cross(up, d)), y = cross(d, x); up = y;
    if (i) L += len(sub(p, pts[i - 1]));
    const row = [];
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, n = add(mul(x, Math.cos(a)), y, Math.sin(a)); row.push(m.vert(add(p, n, rad[i]), n, (k / sides) * Math.max(1, Math.round(rad[i] * 6)), L * vScale, Math.min(1, 0.55 + p[1] * 0.05))); }
    if (prev) for (let k = 0; k < sides; k++) m.i.push(prev[k], prev[k + 1], row[k], prev[k + 1], row[k + 1], row[k]);
    prev = row;
  });
}
/** 접힌 잎 카드: 뿌리 p 에서 d 방향으로 size 만큼 */
function card(m, p, d, face, size, tile, center, ext, r, fold = 0.22, flat = false) {
  d = nor(d); const s = nor(cross(d, face)), n = nor(cross(s, d)), hang = tile < 0, tl = hang ? -1 - tile : tile, u0 = (tl % 4) / 4, v0 = 1 - Math.floor(tl / 4) / 4 - 0.25, e = 0.002, f = r() < 0.5 ? 1 : -1;
  const V = (a, b, c) => { const q = add(add(add(p, d, b * size), s, a * size), n, c * size);
    const o = nor([(q[0] - center[0]) / ext[0], (q[1] - center[1]) / ext[1] + 0.15, (q[2] - center[2]) / ext[2]]), depth = Math.hypot((q[0] - center[0]) / ext[0], (q[1] - center[1]) / ext[1], (q[2] - center[2]) / ext[2]);
    const w = dot(n, o) < 0 ? mul(n, -1) : n, N = nor(add(mul(o, 0.85), w, 0.24));
    const ao = Math.max(0.3, Math.min(1, 0.2 + depth * 0.72 + (q[1] - center[1]) / ext[1] * 0.16));
    return m.vert(q, N, u0 + (0.5 + a * f) * (0.25 - 2 * e) + e, v0 + e + (hang ? 1 - b : b) * (0.25 - 2 * e), ao); };
  if (flat) { const a = V(-0.5, 0, 0), c = V(0.5, 0, 0), A = V(-0.5, 1, 0), C = V(0.5, 1, 0); m.i.push(a, c, A, c, C, A); return; }
  const a = V(-0.5, 0, 0), b = V(0, 0, fold), c = V(0.5, 0, 0), A = V(-0.5, 1, 0), B = V(0, 1, fold * 0.6), C = V(0.5, 1, 0);
  m.i.push(a, b, A, b, B, A, b, c, B, c, C, B);
}

function broad(o) {
  const r = rng(o.seed), H = o.h, base = o.base, lobes = [];
  // 수관: 겹친 타원체 여러 개라 윤곽이 울퉁불퉁하다
  for (let i = 0; i < o.lobes; i++) { const a = i * 2.4 + r() * 0.8, t = (i + 0.5) / o.lobes, h = base + (H - base) * (0.22 + 0.66 * t), R = o.r * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.12, (t * 0.85 + (o.vase ?? 0.12))))), 0.8); lobes.push({ c: [Math.cos(a) * R * 0.56, h, Math.sin(a) * R * 0.56], e: [R * (0.48 + r() * 0.18), (H - base) * (0.17 + r() * 0.08), R * (0.48 + r() * 0.18)] }); }
  const pts = [];
  while (pts.length < o.n) { const l = lobes[Math.floor(r() * lobes.length)], q = nor([r() - 0.5, r() - 0.5, r() - 0.5]), k = Math.pow(r(), 0.42); pts.push([l.c[0] + q[0] * l.e[0] * k, Math.max(base * 0.75, l.c[1] + q[1] * l.e[1] * k), l.c[2] + q[2] * l.e[2] * k]); }
  const D = o.step, nodes = [], node = (p, par) => { nodes.push({ p, par, kids: 0, r: 0 }); return nodes.length - 1; };
  const stems = o.stems ?? 1;
  for (let k = 0; k < stems; k++) { let i = node([(r() - 0.5) * 0.2 * (stems - 1), 0, (r() - 0.5) * 0.2 * (stems - 1)], -1), d = nor([(r() - 0.5) * (stems > 1 ? 1.1 : 0.12), 1, (r() - 0.5) * (stems > 1 ? 1.1 : 0.12)]); while (nodes[i].p[1] < base * (o.lead ?? 1.1)) { d = nor(add(d, [(r() - 0.5) * o.bend, 0.12, (r() - 0.5) * o.bend])); i = node(add(nodes[i].p, d, D), i); } }
  const near = pts.map(() => [1e9, 0]); let done = 0;
  for (let it = 0; it < 130; it++) {
    for (; done < nodes.length; done++) pts.forEach((p, k) => { if (near[k]) { const q = nodes[done].p, l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l < near[k][0]) near[k] = [l, done]; } });
    const pull = new Map();
    pts.forEach((p, k) => { if (!near[k]) return; if (near[k][0] < o.kill) { near[k] = null; return; } if (near[k][0] > o.reach) return; const i = near[k][1], d = nor(sub(p, nodes[i].p)), c = pull.get(i); pull.set(i, c ? add(c, d) : d); });
    if (!pull.size) break;
    for (const [i, d] of pull) { if (nodes[i].kids > 3) { nodes[i].kids++; if (nodes[i].kids > 9) continue; } const par = nodes[i].par, keep = par >= 0 ? nor(sub(nodes[i].p, nodes[par].p)) : [0, 1, 0]; const g = nor(add(add(nor(d), keep, 0.45), [(r() - 0.5) * 0.5, o.grav ?? 0.05, (r() - 0.5) * 0.5])); node(add(nodes[i].p, g, D), i); nodes[i].kids++; }
  }
  // 굵기: 가지 단면적 합
  nodes.forEach((n) => { n.kids = 0; }); nodes.forEach((n) => { if (n.par >= 0) nodes[n.par].kids++; });
  const P = 2.35; for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; n.r = n.kids ? Math.pow(n.sum, 1 / P) : o.tip; if (n.par >= 0) nodes[n.par].sum = (nodes[n.par].sum ?? 0) + Math.pow(n.r, P); }
  const k0 = o.trunk / nodes[0].r; nodes.forEach((n) => { n.r *= n.r > o.tip * 2 ? k0 + (1 - k0) * Math.max(0, 1 - n.r / nodes[0].r) * 0.5 : 1; });
  const center = [0, (base + H) / 2, 0], ext = [o.r, (H - base) / 2 * 1.05, o.r];
  const big = new Array(nodes.length).fill(-1); nodes.forEach((n, i) => { if (n.par >= 0 && (big[n.par] < 0 || nodes[big[n.par]].r < n.r)) big[n.par] = i; });
  const build = (minR, sides, frac, scale, flat = false, dup = 1) => {
    const wood = new Mesh(), leaf = new Mesh(), q = rng(o.seed + 99);
    nodes.forEach((n, i) => { if (n.r < minR || (n.par >= 0 && big[n.par] === i)) return; const line = n.par >= 0 ? [n.par] : []; for (let j = i; j >= 0 && nodes[j].r >= minR * 0.8; j = big[j]) line.push(j); if (line.length < 2) return;
      const R = line.map((j, k) => (k === 0 && n.par >= 0 ? n.r : nodes[j].r)); if (n.par < 0) { R[0] *= 1.45; R[1] *= 1.12; } R[R.length - 1] *= 0.5; tube(wood, line.map((j) => nodes[j].p), R, n.r > 0.09 ? sides : n.r > 0.035 ? Math.max(3, sides - 3) : 3, o.bark ?? 0.6); });
    nodes.forEach((n, i) => { if (n.par < 0 || n.r > o.leafR) return; const tip = !n.kids; if (q() > (tip ? 1 : o.inner) * frac) return;
      const d = nor(sub(n.p, nodes[n.par].p)), out = nor(sub(n.p, center)); let dir = add(add(d, out, 0.5), [(q() - 0.5) * 0.9, (q() - 0.5) * 0.7 + (o.sag ?? 0), (q() - 0.5) * 0.9]);
      if (o.hang && q() < 0.86) { dir = [(q() - 0.5) * 0.35 + out[0] * .15, -1, (q() - 0.5) * 0.35 + out[2] * .15]; const sz = o.card * (0.8 + q() * 0.7); card(leaf, n.p, mul(dir, 1), [q() - 0.5, 0.05, q() - 0.5], sz, -1 - TILE[o.tiles[0]], center, ext, q, 0.22, flat); return; }
      for (let k = 0; k < dup; k++) { // 작은 가지를 여러 방향으로 겹쳐 잎이 한 덩어리로 보이지 않게 한다
        const tile = TILE[o.tiles[Math.floor(q() * o.tiles.length)]], sz = o.card * (0.6 + q() * 0.75) * scale, turn = k ? [(q() - 0.5) * 1.8, (q() - 0.5) * 1.5, (q() - 0.5) * 1.8] : [0, 0, 0];
        card(leaf, add(n.p, nor(dir), -sz * 0.28), add(dir, turn), [q() - 0.5, q() * 0.9, q() - 0.5], sz, tile, center, ext, q, 0.3, flat); } });
    return { wood, leaf };
  };
  return [build(o.minR, 9, 1, 0.74, false, o.hang ? 1 : 2), build(o.minR * 3.2, 5, 1, o.deep ? 1.02 : 0.8, true, o.hang || o.deep ? 1 : 2)];
}

/** 잣나무·낙엽송·메타세쿼이아 꼴 */
function conifer(o) {
  const center = [0, o.base + (o.h - o.base) * 0.38, 0], ext = [o.r, (o.h - o.base) * 0.62, o.r];
  const build = (lod) => {
    const r = rng(o.seed), wood = new Mesh(), leaf = new Mesh(), P = [], R = [], n = 12; let x = 0, z = 0;
    for (let i = 0; i <= n; i++) { const t = i / n; P.push([x, t * o.h, z]); R.push(Math.max(0.015, o.trunk * Math.pow(1 - t, 0.85) * (i ? 1 : 1.35))); x += (r() - 0.5) * 0.12; z += (r() - 0.5) * 0.12; }
    const at = (h) => { const f = Math.min(n - 0.001, (h / o.h) * n), i = Math.floor(f); return add(P[i], sub(P[i + 1], P[i]), f - i); };
    tube(wood, P, R, lod ? 5 : 9, 0.6);
    let turn = 0;
    for (let h = o.base; h < o.h - 0.25; h += o.gap * (0.8 + r() * 0.4)) {
      const t = (h - o.base) / (o.h - o.base), k = Math.max(3, Math.round(o.whorl * (1 - t * 0.35))); turn += 0.7 + r();
      for (let j = 0; j < k; j++) {
        const drop = r(), a = turn + (j / k) * 6.283 + (r() - 0.5) * 0.5, L = o.r * o.shape(t) * (0.72 + r() * 0.42), rise = o.rise + t * 0.55; if (drop < (o.gaps ?? 0.08)) continue;
        const root = at(h + (r() - 0.5) * 0.18), pts = [root]; let d = nor([Math.cos(a), rise, Math.sin(a)]); const m = 5; for (let i = 0; i < m; i++) { d = nor(add(d, [(r() - 0.5) * 0.12, o.curl, (r() - 0.5) * 0.12])); pts.push(add(pts[i], d, L / m)); }
        if (!lod || L > 1.4) tube(wood, pts, pts.map((_, i) => Math.max(0.006, 0.012 + L * 0.0135) * (1 - i / (m + 0.6))), 3, 0.6);
        const side = nor(cross(d, [0, 1, 0])), cnt = Math.max(1, Math.round(L * o.dens * (lod ? 0.8 : 1)));
        for (let q = 0; q < cnt; q++) { const u = 0.22 + 0.78 * ((q + r()) / cnt), f = Math.min(m - 0.001, u * m), i = Math.floor(f), p = add(pts[i], sub(pts[i + 1], pts[i]), f - i), s = q % 2 ? 1 : -1, sz = o.card * (0.7 + r() * 0.6) * (1.1 - t * 0.45) * (lod ? 1.12 : 1), roll = r();
          const dir = add(add(mul(d, 0.75 + u * 0.6), side, s * (1.05 - u * 0.65)), [0, (r() - 0.5) * 0.5 + (o.sag ?? 0), 0]);
          card(leaf, add(p, nor(dir), -sz * 0.18), dir, roll < 0.6 ? [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7] : [r() - 0.5, 0.25, r() - 0.5], sz, TILE[o.tiles[Math.floor(r() * o.tiles.length)]], center, ext, r, 0.16, !!lod); }
      }
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; card(leaf, at(o.h - o.card * 0.8), [0.12 * Math.cos(a), 1, 0.12 * Math.sin(a)], [Math.sin(a), 0, Math.cos(a)], o.card * 1.1, TILE[o.tiles[0]], center, ext, r, 0.1); }
    return { wood, leaf };
  };
  return [build(0), build(1)];
}

const B = { step: 0.3, kill: 0.46, reach: 3, tip: 0.012, minR: 0.017, leafR: 0.05, inner: 1, bend: 0.12, card: 0.86 };
const SPECIES = [
  ['oakA', 0, broad({ ...B, deep: true, seed: 11, h: 11.5, base: 3.4, r: 3.7, lobes: 9, n: 2600, trunk: 0.2, tiles: ['oak0', 'oak1', 'oak2'] })],
  ['oakB', 0, broad({ ...B, deep: true, seed: 12, h: 13.5, base: 5.2, r: 3.2, lobes: 9, n: 2400, trunk: 0.19, tiles: ['oak1', 'oak2', 'oak1'], bend: 0.2 })],
  ['oakC', 0, broad({ ...B, seed: 13, h: 11.2, base: 2.9, r: 3.4, lobes: 8, n: 2100, trunk: 0.17, tiles: ['oak2', 'bare', 'bare'], inner: 0.3, minR: 0.013 })],
  ['zelkova', 0, broad({ ...B, seed: 14, h: 10.5, base: 1.8, r: 4.3, lobes: 13, n: 3400, trunk: 0.24, tiles: ['gold1', 'gold0', 'oak0'], vase: 0.2, lead: 0.9, inner: 0.95, card: 0.72 })],
  ['cherry', 0, broad({ ...B, seed: 15, h: 7.4, base: 1.3, r: 3.3, lobes: 11, n: 2200, trunk: 0.17, tiles: ['gold1', 'bare', 'bare'], bend: 0.3, inner: 0.9, card: 0.6 })],
  ['green', 0, broad({ ...B, seed: 16, h: 10.4, base: 1.5, r: 3.5, lobes: 12, n: 2900, trunk: 0.2, tiles: ['olive', 'olive', 'gold0'], card: 0.76 })],
  ['redpine', 1, broad({ ...B, deep: true, seed: 17, h: 12.5, base: 6.4, r: 3.3, lobes: 8, n: 1900, trunk: 0.21, tiles: ['pine0', 'pine1'], bend: 0.42, card: 1.05, inner: 0.5, lead: 1.15, sag: 0.25 })],
  ['nutpineA', 1, conifer({ seed: 18, h: 14, base: 2.4, r: 2.9, trunk: 0.19, gap: 0.62, whorl: 6, rise: 0.05, curl: 0.09, dens: 3, card: 1.15, tiles: ['pine1', 'pine0'], shape: (t) => Math.pow(1 - t, 0.72) + 0.06, gaps: 0.12 })],
  ['nutpineB', 1, conifer({ seed: 19, h: 12, base: 3.2, r: 2.5, trunk: 0.16, gap: 0.58, whorl: 5, rise: 0.12, curl: 0.1, dens: 3.1, card: 1.05, tiles: ['pine0', 'fir0'], shape: (t) => Math.pow(1 - t, 0.62) * (0.8 + 0.3 * Math.sin(t * 9)) + 0.07, gaps: 0.2 })],
  ['larch', 1, conifer({ seed: 20, h: 15, base: 3, r: 2.3, trunk: 0.18, gap: 0.5, whorl: 5, rise: -0.02, curl: 0.07, dens: 3.2, card: 0.95, tiles: ['larch'], shape: (t) => Math.pow(1 - t, 0.8) + 0.05, gaps: 0.1 })],
  ['willow', 0, broad({ ...B, seed: 21, h: 8.6, base: 1.9, r: 4, lobes: 10, n: 2100, trunk: 0.26, tiles: ['willow'], hang: true, card: 1.75, bend: 0.3, inner: 0.35, grav: 0.02 })],
  ['shrub', 0, broad({ ...B, seed: 22, h: 2.3, base: 0.35, r: 1.25, lobes: 7, n: 260, step: 0.15, kill: 0.24, reach: 1.4, trunk: 0.03, tip: 0.006, minR: 0.006, stems: 6, tiles: ['brush', 'bare', 'brush'], card: 0.62, inner: 0.35 })],
  ['shrubRed', 0, broad({ ...B, seed: 23, h: 1.7, base: 0.3, r: 1.1, lobes: 6, n: 220, step: 0.14, kill: 0.23, reach: 1.4, trunk: 0.028, tip: 0.006, minR: 0.006, stems: 5, tiles: ['oak1', 'gold1', 'brush'], card: 0.55, inner: 0.35 })],
];

// --- 저장: 위치 int16(5mm), 법선 int8, uv uint16(1/4096 → 잎은 0..1, 줄기는 되풀이), ao uint8 ---
const head = [], chunks = []; let off = 0;
const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); const o = off; off += b.length + pad; return o; };
for (const [name, bark, lods] of SPECIES) {
  const L = lods.map((l) => Object.fromEntries(['wood', 'leaf'].map((k) => {
    const m = l[k], n = m.v.length / 9, pos = new Int16Array(n * 3), nr = new Int8Array(n * 4), uv = new Uint16Array(n * 2);
    for (let i = 0; i < n; i++) { const v = m.v.slice(i * 9, i * 9 + 9); for (let c = 0; c < 3; c++) { pos[i * 3 + c] = Math.round(v[c] * 200); nr[i * 4 + c] = Math.round(v[3 + c] * 127); } nr[i * 4 + 3] = Math.round(v[8] * 127); uv[i * 2] = Math.round(v[6] * 1024 * (k === 'leaf' ? 64 : 1)) & 65535; uv[i * 2 + 1] = Math.round(v[7] * 1024 * (k === 'leaf' ? 64 : 1)) & 65535; }
    const idx = n > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i);
    return [k, { n, i: m.i.length, wide: n > 65535, pos: push(pos), nor: push(nr), uv: push(uv), idx: push(idx) }];
  })));
  const all = lods[0].leaf.v; let h = 0, w = 0; for (let i = 0; i < all.length; i += 9) { h = Math.max(h, all[i + 1]); w = Math.max(w, Math.hypot(all[i], all[i + 2])); }
  head.push({ name, bark, h, w, lod: L });
  console.log(name.padEnd(9), 'h', h.toFixed(1), 'w', w.toFixed(1), L.map((l) => `wood ${l.wood.i / 3} leaf ${l.leaf.i / 3}`).join(' | '));
}
const json = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(json.length + pad.length);
const out = process.argv[2]; mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, Buffer.concat([n, json, pad, ...chunks]));
console.log(((off + json.length) / 1024).toFixed(0), 'KB');
