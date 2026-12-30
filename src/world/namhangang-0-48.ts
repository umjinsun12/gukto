import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import map from '../sections/namhangang-0-48.json';
import { shifted } from '../sections/namhangang-0-48';
import { leafFace } from './namhangang-48-97';
import { BeamBatch, box, cyl, merge, T } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 0~48km 길가의 벽과 난간(namhangang-0-48.ts 가 자리를 적는다). 자리는 참고 자료, 모양은 참고 자료, 높이는 카메라 높이 2.4m 를 자로 삼은 어림이다.
 *  땅은 약 3m 칸이라 벽 위아래의 턱을 벽 안쪽으로 물려 두고, 벽 위는 여기서 판으로 덮는다 */
export const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color, ...o });
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type Row = THREE.Vector3[];
export const tiled = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const t = canvasTexture(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** 두 줄 사이의 면. u 는 줄을 따라, v 는 두 줄 사이(m) */
export function sheet(a: Row, b: Row, size: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let u = 0;
  a.forEach((p, i) => { if (i) u += p.distanceTo(a[i - 1]); const q = b[i]; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); uv.push(u / size, 0, u / size, -p.distanceTo(q) / size); if (i) { const k = i * 2 - 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, floor = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = !floor; o.receiveShadow = true; if (floor) o.userData.floor = true; g.add(o); return o; };
export const both = { side: THREE.DoubleSide } as const;
export const pick = (T: number[][], s: number) => { let i = 1; while (i < T.length - 1 && T[i][0] < s) i++; const [a, u] = T[i - 1], [b, v] = T[i], k = Math.min(1, Math.max(0, (s - a) / (b - a))); return u + (v - u) * k; };
export const every = (a: number, b: number, d: number) => { const o: number[] = []; for (let s = a; s < b; s += d) o.push(s); o.push(b); return o; };
/** 자잘한 알갱이가 섞인 바닥 */
export const grain = (base: string, seed: number) => tiled(512, 512, (c) => { const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '34,34,30' : '196,194,180'},${0.05 + r() * 0.16})`; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); } });
/** 짧은 풀이 덮인 바닥: 얼룩진 바탕에 잎을 하나하나 긋는다 */
export const turf = (seed: number) => tiled(1024, 1024, (c) => { const r = rng(seed); c.fillStyle = '#5d6238'; c.fillRect(0, 0, 1024, 1024); const wrap = (x: number, y: number, f: (x: number, y: number) => void) => { for (const a of [-1024, 0]) for (const b of [-1024, 0]) f(x + a, y + b); };
  for (let i = 0; i < 90; i++) { const R = 40 + r() * 110, k = r() < 0.4 ? '122,108,66' : r() < 0.5 ? '64,78,34' : '104,116,58', al = 0.12 + r() * 0.2; wrap(r() * 1024, r() * 1024, (x, y) => { const q = c.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${k},${al})`); q.addColorStop(1, `rgba(${k},0)`); c.fillStyle = q; c.fillRect(x - R, y - R, R * 2, R * 2); }); }
  for (let i = 0; i < 26000; i++) { const x = r() * 1024, y = r() * 1024, a = r() * 6.3, l = 8 + r() * 22; c.strokeStyle = `hsla(${r() < 0.16 ? 44 + r() * 10 : 70 + r() * 22},${22 + r() * 24}%,${17 + r() * 30}%,0.8)`; c.lineWidth = 1 + r() * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
/** 네모나게 다듬은 돌을 켜켜이 쌓은 벽. pick 은 돌 하나의 색 */
export const ashlar = (seed: number, joint: string, rows: number, wide: number, tint: (r: () => number) => string) => tiled(1024, 1024, (c) => {
  const r = rng(seed), h = 1024 / rows; c.fillStyle = joint; c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < rows; j++) { const cut = [0]; while (cut[cut.length - 1] < 1024 - wide * 0.7) cut.push(Math.min(1024, cut[cut.length - 1] + wide * (0.75 + r() * 0.6))); cut[cut.length - 1] = 1024; const shift = r() * wide;
    for (let i = 1; i < cut.length; i++) { const w = cut[i] - cut[i - 1], fill = tint(r), grit = Array.from({ length: 16 }, () => [r(), r(), 2 + r() * 9, 1 + r() * 4, r() < 0.5 ? 1 : 0, 0.05 + r() * 0.13]); for (const o of [-1024, 0]) { const x = cut[i - 1] + shift + o, y = j * h; c.fillStyle = fill; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.fillStyle = 'rgba(24,22,16,0.26)'; c.fillRect(x + 2, y + h - 8, w - 4, 6); for (const [a, b, p, q, k, al] of grit) { c.fillStyle = `rgba(${k ? '20,18,14' : '240,232,206'},${al})`; c.fillRect(x + 4 + a * (w - 16), y + 4 + b * (h - 12), p, q); } } } }
});

/** 벽에 붙은 잔 덩굴. 잎은 5cm 안팎이고 한 장이 4.6m 다. 네 변이 이어진다 */
const ivyLeaf = (c: CanvasRenderingContext2D, r: () => number, x: number, y: number, W: number, H: number, wrapY: boolean, big = 1) => { const a = (8 + r() * 9) * big, t = r() * 6.3; c.fillStyle = `hsl(${78 + r() * 34},${28 + r() * 20}%,${12 + r() * r() * 26 + r() * 6}%)`; for (const o of [0, W, -W]) for (const p of wrapY ? [0, H, -H] : [0]) { if (x + o < -20 || x + o > W + 20 || y + p < -20 || y + p > H + 20) continue; c.beginPath(); c.moveTo(x + o + Math.cos(t) * a * 1.25, y + p + Math.sin(t) * a * 1.25); for (const [d, k] of [[0.9, 0.62], [1.7, 1], [2.7, 0.55], [3.6, 0.55], [4.6, 1], [5.4, 0.62]]) c.lineTo(x + o + Math.cos(t + d) * a * k, y + p + Math.sin(t + d) * a * k); c.closePath(); c.fill(); } };
export const ivyFace = (seed: number, big = 1, holes = 9) => tiled(2048, 2048, (c) => { const r = rng(seed), hole = Array.from({ length: holes }, () => [r() * 2048, r() * 2048, 60 + r() * 130, 90 + r() * 240]);
  for (let i = 0; i < 30000 / Math.pow(big, 1.6); i++) { const x = r() * 2048, y = r() * 2048; if (r() < 0.93 && hole.some(([a, b, u, v]) => { const dx = Math.abs(x - a), dy = Math.abs(y - b), e = Math.min(dx, 2048 - dx) / u, f = Math.min(dy, 2048 - dy) / v; return e * e + f * f < 0.7 + 0.5 * Math.sin(x * 0.03 + y * 0.021); })) continue; ivyLeaf(c, r, x, y, 2048, 2048, true, big); } });
export const ivyHem = (seed: number) => tiled(2048, 512, (c) => { const r = rng(seed); for (let i = 0; i < 8200; i++) { const x = r() * 2048, y = Math.pow(r(), 1.5) * 512, lim = 512 * (0.5 + 0.22 * Math.sin((x / 2048) * 6.2832 * 3 + seed) + 0.2 * Math.sin((x / 2048) * 6.2832 * 11 + seed * 2)); if (y > lim) continue; ivyLeaf(c, r, x, y, 2048, 512, false); } });
/** 1.23~1.8km: 콘크리트 벽(자전거길 왼쪽) 위의 큰길 갓길과 한 차로 옆길, 그 너머의 누런 돌벽과 초록 가드레일(2026-06) */
export function lane15(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 1500, P = (s: number, l: number, y: number) => { const q = R.offset(base + s, l - shifted(s)); return V(q.x, y, q.z); }, lane = (s: number) => (s < 1440 ? pick(map.HW, s) : pick(map.LN, s)), hwy = (s: number) => pick(map.HW, s);
  // 벽과 옆길 사이: 턱을 덮는 판. 옆길이 갈라진 뒤에는 좁은 풀 띠다
  const A = every(1232, 1440, 6), B = every(1440, 1790, 6), road = weathered(std('#ffffff', { map: grain('#6c6d6a', 151), ...both }), 0.5), weeds = weathered(std('#ffffff', { map: turf(152), ...both }), 0.7);
  put(g, sheet(A.map((s) => P(s, -9.4, lane(s) + 0.02)), A.map((s) => P(s, -6.1 + shifted(s) / 2, lane(s) + 0.02)), 3), road, true);
  const inner = (s: number) => pick([[1440, -8.4], [1560, -8.4], [1700, -7.8], [1790, -6.6]], s) - 0.1; put(g, sheet(B.map((s) => P(s, inner(s) - 1.5, lane(s) - 0.06)), B.map((s) => P(s, Math.max(-6.1 + shifted(s) / 2, inner(s) + 0.6), lane(s) + 0.03)), 3), weeds); // 벽 위의 덮개일 뿐 달리는 바닥이 아니다
  // 돌벽: 옆길이 내려간 만큼 큰길을 받친다
  const W = every(1456, 1612, 4), wall = (s: number) => pick([[1456, -11.9], [1540, -11.9], [1612, -11.4]], s), top = (s: number) => Math.max(lane(s) + 0.35, hwy(s) + 0.12);
  put(g, sheet(W.map((s) => P(s, wall(s), top(s))), W.map((s) => P(s, wall(s) + 0.12, lane(s) - 0.4)), 2.5), weathered(std('#ffffff', { map: ashlar(150, '#7a6c52', 9, 170, (r) => `hsl(${36 + r() * 8},${19 + r() * 12}%,${50 + r() * 15}%)`), ...both }), 0.5));
  put(g, sheet(W.map((s) => P(s, wall(s) - 3.4, hwy(s) + 0.03)), W.map((s) => P(s, wall(s), top(s))), 3), weeds, true);
  // 초록 기둥의 가드레일 두 줄: 벽 위와 자전거길 쪽
  const post = new BeamBatch(), bar = new BeamBatch(), rail = (S: number[], l: (s: number) => number, y: (s: number) => number) => S.slice(1).forEach((s, i) => { const a = P(S[i], l(S[i]), y(S[i])), b = P(s, l(s), y(s)); post.add(a.clone().setY(a.y - 0.2), a.clone().setY(a.y + 0.82), 0.12); for (const h of [0.42, 0.7]) bar.add(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.13); });
  rail(W, (s) => wall(s) - 0.45, top); g.add(post.build(std('#4d7a63', { roughness: 0.6, metalness: 0.2 })), bar.build(std('#aeb9b0', { roughness: 0.5, metalness: 0.3 })));
}

/** 24.31~24.54km: 자전거길 왼쪽을 받친 검게 때 탄 돌벽과 그 위의 은빛 관 난간. 밑으로 농로가 지난다(2026-09) */
export function farm245(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 24400, S = every(24309, 24543, 3), P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); }, low = (s: number) => Math.min(-0.25, pick(map.D, s)) - 0.45;
  put(g, sheet(S.map((s) => P(s, -2.55, 0.02)), S.map((s) => P(s, -2.62, low(s))), 2.4), weathered(std('#ffffff', { map: ashlar(245, '#191a1b', 13, 210, (r) => { const k = r(); return k < 0.12 ? `hsl(${200 + r() * 30},${2 + r() * 4}%,${38 + r() * 14}%)` : `hsl(${30 + r() * 190},${2 + r() * 4}%,${13 + r() * 14}%)`; }), ...both }), 0.6));
  put(g, sheet(S.map((s) => P(s, -2.6, 0.02)), S.map((s) => P(s, -1.45, 0.0)), 3), weathered(std('#ffffff', { map: grain('#8d897c', 246), ...both }), 0.7), true);
  // 자전거길 오른쪽 가장자리: 땅의 턱을 포장 밑으로 물린 자리를 풀로 덮는다
  put(g, sheet(S.map((s) => P(s, 1.4, -0.06)), S.map((s) => P(s, 4.6, 0.62)), 3), weathered(std('#ffffff', { map: turf(247), ...both }), 0.7), true);
  const curb: Row[] = [[-2.65, -0.4], [-2.65, 0.14], [-2.4, 0.14], [-2.4, 0]].map(([l, e]) => S.map((s) => P(s, l, e))), dark = weathered(std('#474846', both), 0.6); for (let i = 1; i < 4; i++) put(g, sheet(curb[i - 1], curb[i], 3), dark);
  // 난간: 2.4m 마다 한 틀. 틀의 어깨가 둥글게 굽는다
  const pipe = new BeamBatch(), N = Math.floor((24541 - 24313) / 2.5); for (let i = 0; i < N; i++) { const a = 24313 + i * 2.5, b = a + 2.38, q = (s: number, h: number) => P(s, -2.52, 0.12 + h); for (const [u, v] of [[[a, 0], [a, 1.02]], [[a, 1.02], [a + 0.16, 1.18]], [[a + 0.16, 1.18], [b - 0.16, 1.18]], [[b - 0.16, 1.18], [b, 1.02]], [[b, 1.02], [b, 0]], [[a, 0.72], [b, 0.72]], [[a, 0.34], [b, 0.34]]]) pipe.add(q(u[0], u[1]), q(v[0], v[1]), 0.055); }
  g.add(pipe.build(std('#7f8685', { roughness: 0.45, metalness: 0.45 })));
  // 난간 안쪽의 가로등 넷(자리는 참고 자료)
  const lamp: THREE.BufferGeometry[] = []; for (const s of [24306, 24393, 24428, 24488]) { const p = P(s, -2.05, 0), q = R.at(base + s), M = T(p.x, p.y, p.z, Math.atan2(-q.tx, -q.tz) + Math.PI / 2); lamp.push(...[cyl(0.06, 0.09, 6.6, 10, '#a6aaa9', T(0, 3.3, 0)), box(0.09, 0.09, 1.7, '#a6aaa9', T(0, 6.6, 0.8)), box(0.2, 0.1, 0.55, '#c6c9c7', T(0, 6.58, 1.75))].map((k) => k.applyMatrix4(M))); }
  put(g, merge(lamp), std('#ffffff', { vertexColors: true, roughness: 0.6 }));
}

/** 16.51km: 신원역 앞마당 남쪽의 자전거 보관대. 초록 지붕이 둥글게 휜다(2026-09) */
export function shed165(field: TerrainField, g: THREE.Group) {
  const A = [5465.4, 1283.6], B = [5476, 1277.6], n = 6, ux = (B[0] - A[0]) / n, uz = (B[1] - A[1]) / n, L = Math.hypot(ux, uz), nx = -uz / L, nz = ux / L, y = field.height((A[0] + B[0]) / 2, (A[1] + B[1]) / 2) + 0.1, at = (i: number, o: number, h: number) => V(A[0] + ux * i + nx * o, y + h, A[1] + uz * i + nz * o);
  const frame = new BeamBatch(), rack = new BeamBatch(); for (let i = 0; i <= n; i += 2) { frame.add(at(i, -0.9, -0.2), at(i, -0.9, 1.9), 0.08); frame.add(at(i, -0.9, 1.9), at(i, 1.1, 2.25), 0.06); } for (let k = 0; k < 17; k++) { const i = 0.3 + k * 0.34; rack.add(at(i, -0.5, 0), at(i, -0.5, 0.75), 0.035); rack.add(at(i, -0.5, 0.75), at(i, 0.35, 0.75), 0.035); rack.add(at(i, 0.35, 0.75), at(i, 0.35, 0), 0.035); }
  g.add(frame.build(std('#8d9593', { roughness: 0.5, metalness: 0.4 })), rack.build(std('#b4b9b8', { roughness: 0.4, metalness: 0.5 })));
  const arc = [[-1.15, 1.75], [-0.8, 2.0], [-0.1, 2.24], [0.7, 2.32], [1.25, 2.24]], roof = std('#3f7f70', { ...both, roughness: 0.5 }); for (let k = 1; k < arc.length; k++) { const row = ([o, h]: number[]) => [0, n / 2, n].map((i) => at(i + (i ? 0.1 : -0.1), o, h)); put(g, sheet(row(arc[k - 1]), row(arc[k]), 2), roof); }
}

/** 4.38~4.6km: 다산로를 깎아 낸 바위 벽과 그 밑의 콘크리트 턱. 벽에는 덩굴이 붙어 있다(2025-11 참고 자료). 자전거길은 벽 위를 지난다 */
export function cliff45(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 4480, S = every(4392, 4560, 3), foot = (s: number) => pick(map.DS, s) - 4.2, top = (s: number) => Math.max(3.95, foot(s) - 1.4), low = (s: number) => pick(map.DY, s) - 0.35, r = rng(45), P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); };
  // 갈라진 바위: 얼룩, 비스듬한 틈, 켜
  const rock = tiled(1024, 1024, (c) => { const k = rng(46); c.fillStyle = '#7b7365'; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 900; i++) { const x = k() * 1024, y = k() * 1024, a = 14 + k() * 60; c.fillStyle = `hsla(${30 + k() * 16},${8 + k() * 10}%,${26 + k() * 34}%,0.45)`; for (const o of [0, -1024]) for (const p of [0, -1024]) { c.beginPath(); c.moveTo(x + o, y + p); c.lineTo(x + o + a, y + p + a * (k() - 0.3)); c.lineTo(x + o + a * 0.7, y + p + a * 0.8); c.lineTo(x + o - a * 0.2, y + p + a * 0.5); c.closePath(); c.fill(); } }
    for (let i = 0; i < 150; i++) { let x = k() * 1024, y = k() * 1024; const d = 0.9 + k() * 0.7; c.strokeStyle = `rgba(34,30,24,${0.25 + k() * 0.4})`; c.lineWidth = 1 + k() * 3; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += Math.cos(d) * 26 + (k() - 0.5) * 18; y += Math.sin(d) * 26; c.lineTo(x, y); } c.stroke(); } });
  // 위에서 아래로 다섯 켜. 켜마다 들쑥날쑥하고, 밑 2m 는 반듯한 콘크리트다
  const N = 5, body = (s: number) => low(s) + Math.min(2, -low(s) * 0.3), rows = Array.from({ length: N + 1 }, (_, k) => S.map((s, i) => { const u = k / N, j = k && k < N ? (r() - 0.5) * 0.55 : 0; return P(s, top(s) + (foot(s) - 0.12 - top(s)) * Math.pow(u, 0.8) + j * Math.min(1, -low(s) / 5), -0.02 + (body(s) + 0.02) * u + (i % 2 ? 0.12 : -0.12) * (k && k < N ? 1 : 0)); }));
  const stone = weathered(std('#ffffff', { map: rock, ...both }), 0.5); for (let k = 0; k < N; k++) put(g, sheet(rows[k], rows[k + 1], 4.5), stone);
  put(g, sheet(S.map((s) => P(s, foot(s) - 0.12, body(s))), S.map((s) => P(s, foot(s), low(s))), 3), weathered(std('#ffffff', { map: grain('#847f72', 48), ...both }), 0.9));
  // 잔 덩굴이 바위를 거의 다 덮고 콘크리트 위쪽에서 들쭉날쭉 끝난다. 참고 자료는 2025-11 이라 말랐지만 여름이니 푸르게 둔다
  for (const [seed, out, drop] of [[45, 0.14, 0.5], [82, 0.3, 0.1]]) {
    const row = (u: number) => S.map((s, i) => P(s, top(s) + (foot(s) - top(s)) * Math.pow(u, 0.8) + out + Math.sin(s * 0.9 + u * 7 + seed) * 0.12 * u, 0.1 + (body(s) - drop - 0.1) * u + (i % 2 ? 0.05 : 0))), skin = std('#ffffff', { map: ivyFace(seed), alphaTest: 0.5, ...both }), hem = std('#ffffff', { map: ivyHem(seed + 1), alphaTest: 0.5, ...both });
    for (let k = 0; k < 4; k++) put(g, sheet(row(k / 4), row((k + 1) / 4), 4.6), skin);
    const low1 = row(1), low2 = S.map((s) => P(s, foot(s) + out, body(s) - drop - 1.1)); const h = sheet(low1, low2, 4.6), v = h.attributes.uv; for (let n = 0; n < v.count; n++) v.setY(n, n % 2); put(g, h, hem);
  }
  // 강 쪽: 낮은 콘크리트 턱과 그 너머의 떨기, 은빛 외팔 가로등 셋(자리는 참고 자료의 그림자)
  const E = every(4416, 4560, 4), rim = (s: number) => pick(map.DS, s) + 4.05, base2 = (s: number) => pick(map.DY, s), curb: Row[] = [[0, -0.1], [0, 0.16], [0.28, 0.16], [0.28, -0.3]].map(([o, e]) => E.map((s) => P(s, rim(s) + o, base2(s) + e))), edge = weathered(std('#a8a498', both), 0.7);
  for (let k = 1; k < 4; k++) put(g, sheet(curb[k - 1], curb[k], 3), edge);
  const lamp: THREE.BufferGeometry[] = []; for (const s of [4422, 4464, 4506, 4557]) { const p = P(s, rim(s) + 0.6, base2(s)), q = R.at(base + s), M = T(p.x, p.y, p.z, Math.atan2(-q.tx, -q.tz) + Math.PI / 2); lamp.push(...[cyl(0.07, 0.11, 8, 10, '#b2b6b5', T(0, 4, 0)), box(0.09, 0.09, 2.1, '#b2b6b5', T(0, 8, -1)), box(0.24, 0.1, 0.7, '#cfd2d0', T(0, 7.98, -2.2))].map((k) => k.applyMatrix4(M))); }
  put(g, merge(lamp), std('#ffffff', { vertexColors: true, roughness: 0.55, metalness: 0.2 }));
  put(g, sheet(S.map((s) => P(s, Math.min(2.9, foot(s) - 3.1), -0.1)), S.map((s) => P(s, top(s) + 0.02, -0.02)), 3), weathered(std('#ffffff', { map: turf(47), ...both }), 0.7), true);
}

/** 2.33~4.39km: 자전거길 아래 다산로의 옹벽과 강 쪽 돌담, 전봇대. 60m 토막마다 부른다. 벽 높이는 2.5, 3.5km 참고 자료에서 잰 3~4.4m 를 자로, 길과 자전거길이 가까운 곳은 높이 차이만큼 높인 어림이다(2025-11) */
let mortar: THREE.Material | null = null, slate: THREE.Material | null = null, brush: THREE.Material | null = null, moss: THREE.Material | null = null;
export function dasan(field: TerrainField, g: THREE.Group, from: number) {
  const R = field.route, base = field.data.part?.from ?? 0, a = from + base, z = a + 60, Y = (s: number) => 30.55 + pick(map.DY, s), P = (s: number, l: number, y: number) => { const q = R.offset(s - base, l); return V(q.x, y, q.z); }, r = rng(Math.round(a)), ds = (s: number) => pick(map.DS, s) - shifted(s); // 노선을 옮긴 만큼 되돌려 다산로 벽은 제자리에 둔다
  // 거칠게 바른 콘크리트 옹벽: 아래 1.8m 는 허옇게 바랜 때, 위는 잔돌이 드러난 갈색
  mortar ??= weathered(std('#ffffff', { map: tiled(1024, 1024, (c) => { const k = rng(25); c.fillStyle = '#6f695d'; c.fillRect(0, 0, 1024, 1024); const wrap = (x: number, y: number, f: (x: number, y: number) => void) => { for (const o of [-1024, 0]) f(x + o, y); };
    for (let i = 0; i < 260; i++) { const x = k() * 1024, y = 200 + k() * 824, R2 = 20 + k() * 90; c.fillStyle = `hsla(${34 + k() * 12},${8 + k() * 10}%,${30 + k() * 40}%,0.12)`; wrap(x, y, (u, v) => { c.beginPath(); c.ellipse(u + 512, v, R2, R2 * (0.3 + k() * 0.5), 0, 0, 7); c.fill(); }); }
    for (let i = 0; i < 5200; i++) { const w = 2 + k() * 8; c.fillStyle = `hsla(${30 + k() * 20},${6 + k() * 10}%,${k() < 0.6 ? 22 + k() * 14 : 48 + k() * 18}%,${0.15 + k() * 0.3})`; c.beginPath(); c.ellipse(k() * 1024, 236 + k() * 788, w, w * (0.4 + k() * 0.4), k() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#8f8b81'; c.fillRect(0, 0, 1024, 224); for (let i = 0; i < 620; i++) { const w = 6 + k() * 40; c.fillStyle = `hsla(${38 + k() * 20},${4 + k() * 8}%,${k() < 0.4 ? 38 + k() * 12 : 66 + k() * 18}%,0.2)`; c.beginPath(); c.ellipse(k() * 1024, k() * 224, w, w * 0.5, k() * 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(50,46,36,0.5)'; c.fillRect(0, 222, 1024, 5);
    for (let i = 0; i < 44; i++) { c.fillStyle = `rgba(38,36,28,${0.05 + k() * 0.12})`; c.fillRect(k() * 1024, 0, 5 + k() * 30, 1024); } }), ...both }), 0.6);
  moss ??= weathered(std('#ffffff', { map: turf(251), ...both }), 0.7); brush ??= std('#ffffff', { map: leafFace(253, 1024, 512), alphaTest: 0.5, ...both });
  for (const [u, v] of map.WALL) { const A = Math.max(a, u), B = Math.min(z, v); if (B - A < 1) continue;
    const S = every(A, B, 4), h = (s: number) => pick(map.HT, s), foot = (s: number) => ds(s) - 4.15, head = (s: number) => Math.max(3.95, foot(s) - h(s) * 0.12), back = (s: number) => Math.max(3.9, ds(s) - 11.5);
    put(g, sheet(S.map((s) => P(s, foot(s), Y(s) - 0.3)), S.map((s) => P(s, head(s), Y(s) + h(s))), 8), mortar);
    // 벽 위에서 비탈까지: 땅의 턱을 덮는 풀
    put(g, sheet(S.map((s) => P(s, back(s), Math.max(Y(s) + h(s), field.height(P(s, back(s), 0).x, P(s, back(s), 0).z)) + 0.05)), S.map((s) => P(s, head(s) + 0.06, Y(s) + h(s) + 0.02)), 3), moss);
    // 풀 위에 얹힌 덤불과 덩굴 잎
    put(g, sheet(S.map((s) => P(s, back(s), Math.max(Y(s) + h(s), field.height(P(s, back(s), 0).x, P(s, back(s), 0).z)) + 0.55)), S.map((s) => P(s, head(s) - 0.05, Y(s) + h(s) + 0.3)), 6), brush);
    // 군데군데 늘어진 덩굴
    if (r() < 0.75 && B - A > 24) { const c = A + 4 + r() * (B - A - 24), T = every(c, c + 9 + r() * 9, 3), k = 0.45 + r() * 0.4, q = T.map((s) => [P(s, head(s) + 0.12, Y(s) + h(s) + 0.1), P(s, head(s) + (foot(s) - head(s)) * k + 0.16, Y(s) + h(s) * (1 - k))]), pos: number[] = [], uv: number[] = [], idx: number[] = [];
      q.forEach(([t, b], i) => { pos.push(t.x, t.y, t.z, b.x, b.y, b.z); uv.push((T[i] - c) / 7, 0, (T[i] - c) / 7, 1); if (i) { const n = i * 2 - 2; idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } }); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); m.computeVertexNormals(); put(g, m, brush); } }
  // 강 쪽: 검은 돌을 얇게 쌓은 낮은 담을 4.6m 마다 끊어 놓았다
  slate ??= weathered(std('#ffffff', { map: tiled(1024, 256, (c) => { const k = rng(252); c.fillStyle = '#26262a'; c.fillRect(0, 0, 1024, 256); for (let y = 0; y < 8; y++) for (let x = -40; x < 1024; ) { const w = 50 + k() * 110; c.fillStyle = `hsl(${220 + k() * 50},${3 + k() * 6}%,${24 + k() * 17}%)`; c.fillRect(x + 2, y * 32 + 3, w - 4, 27); x += w; } }) }), 0.4);
  const n = Math.floor(60 / 4.6), lay = new THREE.InstancedMesh(new THREE.BoxGeometry(4.25, 0.95, 0.42), slate, n), M = new THREE.Matrix4(), one = V(1, 1, 1), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const s = a + 2.3 + (i * 60) / n, p = P(s - 2, ds(s - 2) + 4.2, 0), q = P(s + 2, ds(s + 2) + 4.2, 0); E.set(0, Math.atan2(p.z - q.z, q.x - p.x), 0); M.compose(V((p.x + q.x) / 2, Y(s) + 0.22, (p.z + q.z) / 2), new THREE.Quaternion().setFromEuler(E), one); lay.setMatrixAt(i, M); }
  lay.castShadow = lay.receiveShadow = true; lay.computeBoundingSphere(); g.add(lay);
  // 2.42~2.9km 강 쪽 전봇대와 전깃줄
  const T = [2420, 2462, 2506, 2550, 2592, 2634, 2688, 2735, 2780, 2826, 2872], pole = new BeamBatch(), wire = new BeamBatch(), top = (s: number, k: number, e: number) => { const q = P(s, ds(s) + 5 + k, Y(s) + e); return q; };
  T.forEach((s, i) => { if (s < a || s >= z) return; pole.add(top(s, 0, -0.5), top(s, 0, 11.5), 0.3); for (const e of [10.2, 11]) pole.add(top(s, -1.1, e), top(s, 1.1, e), 0.09); pole.add(top(s, 0.35, 8.2), top(s, 0.35, 9.2), 0.5);
    if (i + 1 < T.length) for (const [k, e] of [[-1, 11.1], [0, 11.6], [1, 11.1], [0.2, 7.6]]) for (let j = 0; j < 6; j++) { const f = (j: number) => { const v = top(s, k, e).lerp(top(T[i + 1], k, e), j / 6); v.y -= 0.9 * (1 - (j / 3 - 1) ** 2); return v; }; wire.add(f(j), f(j + 1), 0.022); } });
  if (T.some((s) => s >= a && s < z)) g.add(pole.build(std('#8f8b82', { roughness: 0.9 })), wire.build(std('#22242a', { roughness: 0.7 })));
}

/** 41.48~41.52km 왼쪽: 희끗한 큰 바윗돌을 두 켜로 쌓은 축대와 그 위의 잔디(2015-07 참고 자료, 자리는 참고 자료) */
export function rocks415(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 41480, r = rng(415), P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); }, list: THREE.BufferGeometry[] = [];
  const skin = weathered(std('#ffffff', { map: tiled(512, 512, (c) => { const k = rng(416); c.fillStyle = '#9a9a94'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const w = 2 + k() * 16; c.fillStyle = `hsla(${40 + k() * 160},${2 + k() * 6}%,${k() < 0.4 ? 30 + k() * 18 : 64 + k() * 24}%,${0.12 + k() * 0.3})`; c.beginPath(); c.ellipse(k() * 512, k() * 512, w, w * (0.2 + k() * 0.4), 0.6 + k() * 0.7, 0, 7); c.fill(); } }) }), 0.5);
  for (const [row, step, size, up, back] of [[0, 1.02, 0.66, 0.34, 0], [1, 0.86, 0.55, 0.98, 0.42]]) for (let s = 41478 + row * 0.4; s < 41521; s += step * (0.85 + r() * 0.3)) {
    const q = new THREE.DodecahedronGeometry(1, 1), a = q.attributes.position, t = r() * 9; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = 1 + 0.16 * Math.sin(x * 3.1 + t) + 0.14 * Math.sin(y * 4.3 + t * 2) + 0.13 * Math.sin(z * 3.7 + t * 3); a.setXYZ(i, x * n, y * n, z * n); }
    const o = P(s, -4.95 - back - r() * 0.12, up + r() * 0.08), w = size * (0.85 + r() * 0.4); q.applyMatrix4(T(o.x, o.y, o.z, (r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3, w, size * (0.72 + r() * 0.2), w)); q.computeVertexNormals(); list.push(q); }
  put(g, merge(list), skin);
  const S = every(41476, 41523, 3), e = (s: number) => Math.min(1, (s - 41475) / 3, (41524 - s) / 3), low = (s: number, l: number) => { const p = P(s, l, 0); return field.height(p.x, p.z) - p.y; }, soil = weathered(std('#ffffff', { map: turf(417), ...both }), 0.7);
  put(g, sheet(S.map((s) => P(s, -9.4, low(s, -9.4) + 0.03)), S.map((s) => P(s, -6.2, Math.max(low(s, -6.2) + 0.05, 1.22 * e(s)))), 3), soil); put(g, sheet(S.map((s) => P(s, -6.2, Math.max(low(s, -6.2) + 0.05, 1.22 * e(s)))), S.map((s) => P(s, -5.15, 1.12 * e(s))), 3), soil); put(g, sheet(S.map((s) => P(s, -5.15, 1.12 * e(s))), S.map((s) => P(s, -5.05, -0.2)), 3), soil);
}

/** 20.5km 국수역 앞: 역 건물 앞의 둥근 지붕 정류장, 안내판, 길 건너 가게 마당의 초록 천막(2026-09 참고 자료. 자리는 참고 자료, 높이는 어림) */
export function guksu205(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 20505, P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); }, frame = new BeamBatch(), blue = new BeamBatch();
  // 지붕: 길 쪽으로 활처럼 휜 갈색 투명판, 기둥 둘은 위에서 두 갈래로 벌어진다
  const S = every(20503, 20511, 1), arc = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 2 - 1; return [-6.4 + t * 1.35, 2.95 - 0.55 * t * t] as const; }), panel = std('#8d7560', { ...both, transparent: true, opacity: 0.72, roughness: 0.35 });
  for (let i = 1; i < arc.length; i++) { put(g, sheet(S.map((s) => P(s, ...arc[i - 1])), S.map((s) => P(s, ...arc[i])), 2), panel); for (const s of every(20503, 20511, 2)) frame.add(P(s, ...arc[i - 1]), P(s, ...arc[i]), 0.06); }
  for (const k of [0, 4, 8]) frame.add(P(20503, ...arc[k]), P(20511, ...arc[k]), 0.07);
  for (const s of [20504.2, 20509.8]) { frame.add(P(s, -6.4, 0), P(s, -6.4, 2.1), 0.15); for (const e of [-1, 1]) frame.add(P(s, -6.4, 2.05), P(s, -6.4 + e * 1.1, 2.62), 0.09); }
  for (const h of [0.45, 0.8]) frame.add(P(20505.4, -6.9, h), P(20508.6, -6.9, h), 0.06); for (const s of [20505.4, 20508.6]) frame.add(P(s, -6.9, 0), P(s, -6.9, 0.8), 0.06);
  blue.add(P(20506.6, -5.1, 2.32), P(20511, -5.1, 2.32), 0.06, 0.3); blue.add(P(20503.4, -5.3, 1.75), P(20503.4, -5.95, 1.75), 0.06, 0.62);
  // 안내판
  for (const l of [-8.8, -7.2]) frame.add(P(20514.5, l, 0), P(20514.5, l, 2.5), 0.09); frame.add(P(20514.5, -8.8, 2.46), P(20514.5, -7.2, 2.46), 0.09);
  put(g, sheet([P(20514.45, -8.7, 2.35), P(20514.45, -7.3, 2.35)], [P(20514.45, -8.7, 0.85), P(20514.45, -7.3, 0.85)], 2), std('#7d9a86', both));
  // 마당 끝의 전봇대와 버팀대
  const wood = new BeamBatch(); wood.add(P(20519, 7.1, -0.2), P(20519, 7.1, 9.6), 0.3); wood.add(P(20516.6, 7.3, -0.2), P(20519, 7.1, 6.4), 0.24); for (const h of [8.3, 9.2]) wood.add(P(20519, 6, h), P(20519, 8.2, h), 0.1);
  // 다음 전봇대(참고 자료의 그림자 자리)와 그 사이의 전깃줄, 집으로 드는 줄
  wood.add(P(20548, 8.4, -0.4), P(20548, 8.4, 9.6), 0.3); for (const h of [8.3, 9.2]) wood.add(P(20548, 7.3, h), P(20548, 9.5, h), 0.1); wood.add(P(20519, 7.45, 6.6), P(20519, 7.45, 7.5), 0.42);
  const wire = new BeamBatch(), hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => { const f = (k: number) => { const v = a.clone().lerp(b, k / 8); v.y -= sag * (1 - (k / 4 - 1) ** 2); return v; }; for (let k = 0; k < 8; k++) wire.add(f(k), f(k + 1), 0.022); };
  for (const [o, h, s] of [[-1, 9.3, 0.5], [0, 9.65, 0.5], [1, 9.3, 0.5], [-0.8, 8.4, 0.6], [0.8, 8.4, 0.6], [0.1, 6.9, 0.9], [0.1, 6.5, 1]]) hang(P(20519, 7.1 + o, h), P(20548, 8.4 + o, h), s);
  for (const [l, h] of [[15.4, 3.6], [16.6, 3.8]]) hang(P(20519, 7.2, 7.2), P(20519.6, l, h), 0.4); g.add(wire.build(std('#22242a', { roughness: 0.7 })));
  // 마당 안쪽의 갈색 벽 집(크기는 참고 자료의 지붕, 높이는 어림)
  { const p = P(20520.4, 17.2, 0), y = field.height(p.x, p.z), q = R.at(base + 20520.4), M = T(p.x, y, p.z, Math.atan2(-q.tx, -q.tz)); put(g, merge([box(5.2, 3.6, 6, '#9b6c49', T(0, 1.6, 0)), box(1.5, 1, 0.06, '#38444a', T(-1, 1.7, 3.02)), box(0.95, 2, 0.06, '#5d6a6e', T(1.2, 1.1, 3.02)), box(0.06, 1, 1.6, '#38444a', T(-2.62, 1.7, 0.6))].map((k) => k.applyMatrix4(M))), weathered(std('#ffffff', { vertexColors: true }), 0.5));
    const v = (x: number, h: number, z: number) => V(x, h, z).applyMatrix4(M), roof = weathered(std('#8e9290', both), 0.4), wall = weathered(std('#9b6c49', both), 0.5); for (const e of [-1, 1]) { put(g, sheet([v(0, 5, -3.4), v(0, 5, 3.4)], [v(e * 3, 3.2, -3.4), v(e * 3, 3.2, 3.4)], 3), roof); put(g, sheet([v(-2.6, 3.4, e * 3), v(0, 4.94, e * 3)], [v(-2.6, 3.3, e * 3), v(0, 3.3, e * 3)], 3), wall); put(g, sheet([v(0, 4.94, e * 3), v(2.6, 3.4, e * 3)], [v(0, 3.3, e * 3), v(2.6, 3.3, e * 3)], 3), wall); } }
  g.add(wood.build(weathered(std('#8e8a80'), 0.6)));
  // 길 건너 초록 천막 둘
  const cloth = weathered(std('#2f7a55', both), 0.3), leg = new BeamBatch(), G = (s: number, l: number, e: number) => { const q = P(s, l, 0); return V(q.x, field.height(q.x, q.z) + e, q.z); };
  for (const [a, b, l0, l1] of [[20511.6, 20517, 9.9, 14], [20505.6, 20511, 13, 17.4]]) { const m = (l0 + l1) / 2; for (const s of [a, b]) for (const l of [l0, l1]) leg.add(G(s, l, 0), G(s, l, 2.1), 0.05); for (const l of [l0, l1]) put(g, sheet([G(a, l, 2.08), G(b, l, 2.08)], [G(a, m, 2.85), G(b, m, 2.85)], 2), cloth); }
  g.add(frame.build(weathered(std('#7b6a58', { roughness: 0.5, metalness: 0.4 }), 0.4)), blue.build(std('#2b6cb0', { roughness: 0.5 })), leg.build(std('#a9adab', { roughness: 0.6 })));
}

/** 2.59km: 자전거길 밑을 지나 다산로에서 마을로 오르는 콘크리트 비탈길의 받침벽과 바닥. 2.89km: 비탈에 쇠기둥으로 받친 집(자리와 폭은 참고 자료, 높이와 색은 2025-11 참고 자료의 어림) */
export function hill26(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 2590, P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l - shifted(s)); return V(q.x, R.at(base + s).y + e, q.z); }, G = (s: number, l: number, e: number) => { const q = P(s, l, 0); return V(q.x, field.height(q.x, q.z) + e, q.z); };
  const gray = weathered(std('#ffffff', { map: grain('#a29e93', 26), ...both }), 0.8), slab = weathered(std('#ffffff', { map: grain('#b9b4a5', 27), ...both }), 0.6);
  // 비탈길: 가운데 줄을 따라 1m 마다 끊어 땅에 얹는다 [노선 거리, 옆 거리, 반폭]
  for (const L of [[[2610.5, 20.6, 4.6], [2606, 18.6, 3.6], [2600, 15, 2.9], [2594.5, 10.4, 2.8], [2591, 5.4, 3], [2590.3, 0, 3.4], [2590.4, -5, 3.4]], [[2590.4, -5, 3.4], [2591.4, -9.4, 3], [2596, -13, 2.3], [2604, -15.4, 2.1], [2613, -17, 2.2], [2619, -21, 2.3], [2620.6, -27, 2.5], [2618.6, -33, 2.6]]]) {
    const at2 = (k: number) => { const i = Math.min(L.length - 2, Math.floor(k)), f = k - i; return L[i].map((v, n) => v + (L[i + 1][n] - v) * f); }, rows: Row[] = [];
    for (let k = 0; k <= L.length - 1 + 1e-6; k += 0.125) { const [s, l, w] = at2(k), [a, b] = at2(Math.max(0, k - 0.1)), [c, d] = at2(Math.min(L.length - 1.001, k + 0.1)), h = Math.hypot(c - a, d - b) || 1, ns = -(d - b) / h, nl = (c - a) / h; rows.push(Array.from({ length: 7 }, (_, n) => { const o = (n / 3 - 1) * w; const u = s + ns * o, m = l + nl * o, v = G(u, m, 0); /* 땅 그물이 성글어 한 점의 높이만 쓰면 풀이 바닥을 뚫는다 */ for (const [x, y] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) v.y = Math.max(v.y, G(u + x, m + y, 0).y - 0.12); return v.setY(v.y + 0.1); })); }
    for (let k = 1; k < rows.length; k++) put(g, sheet(rows[k - 1], rows[k], 3), slab, true); }
  // 다리 밑의 양쪽 받침벽과 날개벽
  for (const s of [2585.7, 2595.1]) put(g, sheet([P(s, -4.4, -0.35), P(s, 5.4, -0.35)], [P(s, -4.4, -5.2), P(s, 5.4, -5.2)], 4), gray);
  const wing = (W: number[][], low: number) => { const top = W.map(([s, l, e]) => P(s, l, e)), bot = W.map(([s, l, e]) => P(s, l, Math.min(low, e - 0.3))), back = W.map(([s, l, e], i) => { const [a, b] = W[Math.max(0, i - 1)], [c, d] = W[Math.min(W.length - 1, i + 1)], h = Math.hypot(c - a, d - b); return P(s - ((d - b) / h) * -0.3, l + ((c - a) / h) * -0.3, e); }); put(g, sheet(top, bot, 4), gray); put(g, sheet(back, top, 4), gray); put(g, sheet(back, back.map((v) => v.clone().setY(v.y - 1.2)), 4), gray); };
  wing([[2595.1, 5.4, -0.2], [2597, 8.6, -1], [2600, 10.8, -2.2], [2604.4, 12.6, -3.4]], -6.2); wing([[2585.7, 5.4, -0.2], [2586.6, 7.6, -1.1], [2588.4, 10, -2.6]], -6);
  wing([[2595.1, -4.4, -0.2], [2596, -8, 0.4], [2599, -10.8, 0.7]], -4.6); wing([[2585.7, -4.4, -0.2], [2585.6, -8, 0.3], [2588, -11.6, 0.6]], -4.6);
  // 2.89km 집: 바닥은 자전거길과 같은 높이이고 강 쪽은 비탈 위에 쇠기둥으로 떠 있다. 난간을 두른 마루가 다산로 위로 나온다
  { const s0 = 2885.6, s1 = 2893.6, l0 = 5, l1 = 13.4, H = 2.75, wall = weathered(std('#cfc6b4', both), 0.6), wood = weathered(std('#7d6a57', both), 0.6), glass = std('#3b474c', { roughness: 0.25, ...both }), iron = new BeamBatch(), white = new BeamBatch(), r = (a: number, b: number, l: number, e: number) => [P(a, l, e), P(b, l, e)], c = (s: number, a: number, b: number, e: number) => [P(s, a, e), P(s, b, e)];
    for (const l of [l0, l1]) put(g, sheet(r(s0, s1, l, H), r(s0, s1, l, l === l0 ? -0.8 : -0.35), 3), wall); for (const s of [s0, s1]) put(g, sheet(c(s, l0, l1, H), c(s, l0, l1, -0.35), 3), wall);
    put(g, sheet(r(s0 - 0.3, s1 + 0.3, l0 - 0.3, H + 0.12), r(s0 - 0.3, s1 + 0.3, l1 + 0.3, H + 0.02), 3), wood); for (const l of [l0 - 0.3, l1 + 0.3]) put(g, sheet(r(s0 - 0.3, s1 + 0.3, l, H + 0.12), r(s0 - 0.3, s1 + 0.3, l, H - 0.12), 3), wood); for (const s of [s0 - 0.3, s1 + 0.3]) put(g, sheet(c(s, l0 - 0.3, l1 + 0.3, H + 0.12), c(s, l0 - 0.3, l1 + 0.3, H - 0.12), 3), wood);
    for (const [a, b] of [[2886.6, 2888.6], [2890.4, 2892.6]]) { put(g, sheet(r(a, b, l0 - 0.03, 2), r(a, b, l0 - 0.03, 0.9), 3), glass); put(g, sheet(r(a, b, l1 + 0.03, 2.2), r(a, b, l1 + 0.03, 0.5), 3), glass); }
    // 마루와 흰 난간
    put(g, sheet(r(s0 - 1, s1 + 1, l0 + 2, -0.36), r(s0 - 1, s1 + 1, l1 + 1.6, -0.36), 3), wood); put(g, sheet(r(s0 - 1, s1 + 1, l1 + 1.6, -0.3), r(s0 - 1, s1 + 1, l1 + 1.6, -0.6), 3), wood);
    for (const h of [0.72, -0.2]) white.add(P(s0 - 1, l1 + 1.55, h), P(s1 + 1, l1 + 1.55, h), 0.06); for (let s = s0 - 1; s <= s1 + 1.01; s += 0.25) white.add(P(s, l1 + 1.55, -0.3), P(s, l1 + 1.55, 0.72), 0.03); for (const s of [s0 - 1, s1 + 1]) { white.add(P(s, l1, 0.72), P(s, l1 + 1.55, 0.72), 0.06); for (let l = l1; l < l1 + 1.5; l += 0.25) white.add(P(s, l, -0.3), P(s, l, 0.72), 0.03); }
    for (const s of [s0 - 0.8, 2889.6, s1 + 0.8]) for (const l of [9.4, l1 + 1.4]) { iron.add(G(s, l, -0.3), P(s, l, -0.4), 0.13); } for (const s of [s0 - 0.8, 2889.6]) iron.add(G(s, l1 + 1.4, 0.4), P(s + 4, l1 + 1.4, -0.6), 0.07);
    g.add(white.build(std('#d9dbd6', { roughness: 0.6 })), iron.build(std('#5a5350', { roughness: 0.7, metalness: 0.3 })));
    // 길가의 초록 천막 간이칸
    const tent = std('#2f9a77', both); put(g, sheet(r(2882.6, 2884.6, 4.3, 2.2), r(2882.6, 2884.6, 6, 1.9), 3), tent); for (const s of [2882.6, 2884.6]) put(g, sheet(c(s, 4.3, 6, 2), c(s, 4.3, 6, -0.6), 3), tent); }
}
/** 14.51km 고가 끝의 콘크리트 받침과, 18.49km 다리 밑길이 돌아 나가는 받침벽(2026-09 참고 자료. 자리는 참고 자료의 다리 끝, 높이와 너비는 어림) */
export function under185(field: TerrainField, g: THREE.Group, at: number, seat: boolean) {
  const R = field.route, P = (s: number, l: number, e: number) => { const q = R.offset(at + s, l); return V(q.x, R.at(at).y + e, q.z); };
  const stain = (seed: number, base: string, cell: boolean) => tiled(1024, 1024, (c) => { const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 1024, 1024); if (cell) for (let x = 0; x < 1024; x += 64) for (let y = 0; y < 1024; y += 128) { c.strokeStyle = 'rgba(48,46,40,0.55)'; c.lineWidth = 3; c.strokeRect(x + 3, y + 3 + ((x / 64) % 2) * 34, 58, 122); c.strokeStyle = 'rgba(226,222,208,0.35)'; c.strokeRect(x + 6, y + 6 + ((x / 64) % 2) * 34, 58, 122); }
    for (let i = 0; i < 46; i++) { const x = r() * 1024, w = 6 + r() * 46, h = 120 + r() * 620, q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(30,29,25,${0.08 + r() * 0.2})`); q.addColorStop(1, 'rgba(30,29,25,0)'); c.fillStyle = q; c.fillRect(x, 0, w, h); } });
  const way = (s0: number, s1: number, l0: number, l1: number, e: number, m: THREE.Material) => { for (const s of every(s0, s1 - 1.2, 1.2)) { const row = (u: number) => every(l0, l1, 1).map((l) => { const q = P(u, l, 0); return V(q.x, field.height(q.x, q.z) + e, q.z); }); put(g, sheet(row(s), row(Math.min(s1, s + 1.2)), 3), m); } };
  const slab = (a: number, b: number, s: number, low: number, ta: number, tb: number, m: THREE.Material) => put(g, sheet([P(s, a, ta), P(s, b, tb)], [P(s, a, low), P(s, b, low)], 4), m);
  if (seat) { const m = weathered(std('#ffffff', { map: stain(145, '#a9a69c', false), ...both }), 0.6); // 거더가 얹힌 받침
    slab(-2.7, 2.7, -1.2, -4.3, -1.35, -1.35, m); for (const l of [-2.7, 2.7]) put(g, sheet([P(-1.2, l, -1.35), P(2.4, l, -1.35)], [P(-1.2, l, -4.3), P(2.4, l, -4.3)], 4), m); put(g, sheet([P(-1.2, -2.7, -1.35), P(-1.2, 2.7, -1.35)], [P(0.2, -2.7, -1.35), P(0.2, 2.7, -1.35)], 4), m); way(-13.4, -7.8, -24, 14, 0.06, weathered(std('#ffffff', { map: grain('#b9b19d', 146), ...both }), 0.6)); way(-7.8, -5, -9, 13, 0.05, weathered(std('#ffffff', { map: grain('#8f8268', 147), ...both }), 0.6));
    // 받침 양옆 비탈과 받침 앞에 뒤덮인 칡과 덤불. 땅은 가파른 턱이라 잎을 두 겹으로 기대어 얹는다
    const ivy = std('#ffffff', { map: leafFace(148, 1024, 768), alphaTest: 0.5, ...both }), bed = weathered(std('#8d9a6a', { map: turf(149), ...both }), 0.7);
    for (const [l0, l1, cap] of [[-13, -2.6, 0.55], [2.6, 12, 0.35], [-2.8, 2.8, -2.7]]) for (const k of [0, 1, 2]) { const L = every(l0, l1, 0.9), n = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
      L.forEach((l, i) => { for (let j = 0; j <= n; j++) { const u = 1 - j / n, bump = Math.sin(l * 1.9 + j * 1.3) * 0.22 + Math.sin(l * 0.8 - j * 2.1 + k) * 0.2, q = P(-3.5 + u * 4.3 - k * 0.22 + Math.sin(l * 1.3) * 0.4 * (1 - u), l, 0), e = field.height(q.x, q.z) - R.at(at).y; pos.push(q.x, R.at(at).y + (j === n ? e - 0.05 + k * 0.1 : Math.max(e, Math.min(cap, -4.25 + (cap + 4.6) * Math.pow(u, 0.75)) + bump) + k * 0.22), q.z); uv.push(l / 3.6 + k * 0.37, k ? (j / n) * 0.9 : (j / n) * 1.6); if (i && j) { const a = (i - 1) * (n + 1) + j - 1; idx.push(a, a + 1, a + n + 1, a + n + 1, a + 1, a + n + 2); } } });
      const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); m.computeVertexNormals(); put(g, m, k ? ivy : bed); } return; }
  const pale = weathered(std('#ffffff', { map: stain(185, '#a8a598', true), ...both }), 0.4), dark = weathered(std('#d0cec6', { map: stain(186, '#7f7d74', true), ...both }), 0.7), low = -4.6;
  slab(-2.35, 2.35, 0, low, -1.0, -1.0, pale); slab(-5, -2.35, -0.12, low, -0.3, -0.3, dark); slab(2.35, 6.2, -0.12, low, -1.55, -2.1, dark);
  for (const [l, e] of [[-5, -0.3], [6.2, -2.1]]) put(g, sheet([P(-0.12, l, e), P(5, l, e)], [P(-0.12, l, low), P(5, l, low)], 4), dark);
  put(g, sheet([P(-0.12, -5, -0.3), P(-0.12, -2.35, -0.3)], [P(0.35, -5, -0.3), P(0.35, -2.35, -0.3)], 4), dark); put(g, sheet([P(-0.12, 2.35, -1.55), P(-0.12, 6.2, -2.1)], [P(0.35, 2.35, -1.55), P(0.35, 6.2, -2.1)], 4), dark);
  way(-12.4, -0.6, -12, 17, 0.06, weathered(std('#ffffff', { map: grain('#6f7070', 187), ...both }), 0.5)); const red = std('#a5574a', both); for (const [a, b] of [[-10.5, -6], [3.5, 14]]) for (const s of [-9.6, -7.4, -5.2]) way(s, s + 1.3, a, b, 0.085, red);
  // 날개벽 뒤를 메운 흙
  const sod = weathered(std('#ffffff', { map: turf(188), ...both }), 0.7); put(g, sheet([P(0, -5, -0.32), P(0, -2.35, -0.32)], [P(5, -5, -0.12), P(5, -2.35, -0.12)], 3), sod); put(g, sheet([P(0, 2.35, -1.57), P(0, 6.2, -2.12)], [P(5, 2.35, -0.12), P(5, 6.2, -0.12)], 3), sod);
  // 받침 앞의 노란 줄
  const ring: [number, number][] = [[-0.25, -5.4], [-0.6, -5.15], [-0.85, -4.6], [-0.85, 0], [-0.85, 5.8], [-0.6, 6.35], [-0.25, 6.6]], G = ([s, l]: [number, number], o: number) => { const q = P(s - o, l, 0); return V(q.x, field.height(q.x, q.z) + 0.1, q.z); };
  put(g, sheet(ring.map((q) => G(q, 0)), ring.map((q) => G(q, 0.14)), 2), std('#c89a2e', both), true);
}

/** 5.76~5.9km: 가는 풀 띠를 사이에 두고 자전거길 왼쪽을 나란히 가는 옛 포장길 */
export function lane58(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 5830, S = every(5760, 5897, 4), P = (s: number, l: number, e: number) => { const q = R.offset(base + s, l); return V(q.x, R.at(base + s).y + e, q.z); }, m = weathered(std('#ffffff', { map: turf(59), ...both }), 0.6);
  put(g, sheet(S.map((s) => P(s, -1.75, 0.02)), S.map((s) => P(s, -1.4, 0.07)), 3), m); put(g, sheet(S.map((s) => P(s, -1.4, 0.07)), S.map((s) => P(s, -1.02, 0.02)), 3), m);
}

/** 44.55km: 마당과 여양로 사이의 회색 블록 담과 검은 울타리(2026-09 참고 자료. 담 1.1m, 울타리 1.2m 는 어림) */
export function yard445(field: TerrainField, g: THREE.Group) {
  const K = [[20749.8, 14844.4], [20754.7, 14855.3], [20759.7, 14866.2], [20764.7, 14877], [20767.4, 14882.8]], S: number[][] = []; for (let i = 1; i < K.length; i++) { const [a, b] = [K[i - 1], K[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let j = i > 1 ? 1 : 0; j <= n; j++) S.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
  const hi = S.map(([x, z]) => field.height(x, z)), top = S.map((_, i) => (hi[Math.max(0, i - 1)] + hi[i] + hi[Math.min(hi.length - 1, i + 1)]) / 3 + 1.1), row = (o: number, y: (i: number) => number) => S.map(([x, z], i) => V(x + 0.905 * o, y(i), z - 0.42 * o)), low = (i: number) => hi[i] - 0.5, up = (i: number) => top[i];
  const m = weathered(std('#ffffff', { map: ashlar(445, '#6d6c67', 12, 190, (r) => `hsl(${44 + r() * 16},${3 + r() * 4}%,${52 + r() * 13}%)`), ...both }), 0.5); put(g, sheet(row(0.12, up), row(0.12, low), 2.4), m); put(g, sheet(row(-0.12, up), row(-0.12, low), 2.4), m); put(g, sheet(row(-0.15, up), row(0.15, up), 2), weathered(std('#a3a29c', both), 0.5));
  const bar = new BeamBatch(), at = (i: number, k: number, h: number) => { const j = Math.min(S.length - 1, i + 1); return V(S[i][0] + (S[j][0] - S[i][0]) * k, top[i] + (top[j] - top[i]) * k + h, S[i][1] + (S[j][1] - S[i][1]) * k); };
  for (let i = 0; i < S.length - 1; i++) { bar.add(at(i, 0, 0), at(i, 0, 1.25), 0.06); for (const h of [0.12, 1.1]) bar.add(at(i, 0, h), at(i, 1, h), 0.04); for (let k = 1; k < 14; k++) bar.add(at(i, k / 14, 0.12), at(i, k / 14, 1.1), 0.018); } bar.add(at(S.length - 1, 0, 0), at(S.length - 1, 0, 1.25), 0.06);
  g.add(bar.build(std('#23252a', { roughness: 0.6, metalness: 0.3 })));
}
