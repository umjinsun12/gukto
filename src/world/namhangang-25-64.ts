import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, resample, sweep, sweepBy, T, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 25~65km 에 세울 것(땅과 풀은 sections/namhangang-r32.ts). 자리와 너비는 참고 자료, 모양은 참고 자료, 다리 높이와 교각 자리는 어림이다 */
type P2 = [number, number];
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
const show = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, floor = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; if (floor) o.userData.floor = true; g.add(o); return o; };
/** 세계 좌표의 여러모를 y0 에서 y1 까지 세운 기둥 */
function prism(p: P2[], y0: number, y1: number) { const s = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }); s.rotateX(-Math.PI / 2); s.translate(0, y0, 0); return s; }
/** a 에서 b 까지의 벽: 두께는 a→b 의 오른쪽으로 */
const wallOf = (a: P2, b: P2, thick: number): P2[] => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(-(b[1] - a[1]) / L) * thick, ((b[0] - a[0]) / L) * thick]; return [a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; };

/** 25.4km 6번 국도 고읍교: 자전거길 위를 비스듬히 건너는 다리. 상판 옆띠는 옅은 하늘색, 동쪽 끝받침과 날개벽은 짙은 파랑, 밑은 잿빛 콘크리트(2026-09 참고 자료) */
export function road25(field: TerrainField, g: THREE.Group) {
  const way: P2[] = [[12122.8, 2946.9], [12127.4, 2948.8], [12158.6, 2961.6], [12175.7, 2968.6], [12192.8, 2977], [12218.4, 2991.7], [12222.6, 2994.4]];
  const path = resample(way, 4), n = path.length - 1; const over = (s: Station) => Math.max(...[-9.6, -5, 0, 5, 9.6].map((v) => field.height(s.x - s.tz * v, s.z + s.tx * v))) + 0.07; path.forEach((p, i) => { p.y = Math.max(36.06 + 0.1 * Math.sin((Math.PI * i) / n), over(p)); });
  const at = (u: number): Station => { const k = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(k), t = k - i, a = path[i], b = path[i + 1], m = (p: number, q: number) => p + (q - p) * t; return { x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), tx: m(a.tx, b.tx), tz: m(a.tz, b.tz) }; };
  const V = (u: number, v: number, h: number) => { const p = at(u); return new THREE.Vector3(p.x - p.tz * v, p.y + h, p.z + p.tx * v); };
  const beton = weathered(std('#b3b1a8'), 1.1), under = weathered(std('#8d8c86'), 1.1), sky = weathered(std('#7fbbe4', { roughness: 0.6 }), 0.4), blue = weathered(std('#2467b4', { roughness: 0.7 }), 0.6);
  show(g, sweep(path, [[-9.7, 0], [9.7, 0]], 4), weathered(std('#6f7072'), 0.8), true);
  // 지도의 찻길은 이음보다 조금 앞에서 끊긴다. 둑 위 땅을 따라 상판까지 포장을 잇는다
  for (const p of [[[12113, 2943.6], [12116, 2944.6], [12122.8, 2946.9]], [[12222.6, 2994.4], [12229, 2999.2]]] as P2[][]) {
    const q = resample(p, 1.5); for (const s of q) s.y = Math.max(36.075, over(s));
    show(g, sweep(q, [[-9.7, -0.35], [-9.7, 0], [9.7, 0], [9.7, -0.35]], 4), weathered(std('#6f7072'), 0.8), true);
  }
  // 1m 높이의 하늘색 옆띠와 안쪽 턱, 그 밑의 콘크리트 상자
  for (const e of [-1, 1]) { show(g, sweep(path, e < 0 ? [[-10, -0.78], [-10, 0.24], [-9.6, 0.24], [-9.6, 0]] : [[9.6, 0], [9.6, 0.24], [10, 0.24], [10, -0.78]], 4), sky); show(g, sweep(path, e < 0 ? [[-9.3, -0.5], [-9.3, -0.78], [-10, -0.78]] : [[10, -0.78], [9.3, -0.78], [9.3, -0.5]], 4), under); }
  show(g, sweep(path, [[9.6, -0.6], [7.8, -1.25], [-7.8, -1.25], [-9.6, -0.6]], 4), under);
  // 지도의 찻길은 이음보다 조금 앞에서 끊긴다. 둑 위 땅을 따라 상판까지 포장을 잇는다
  for (const p of [[[12113, 2943.6], [12116, 2944.6], [12122.8, 2946.9]], [[12222.6, 2994.4], [12229, 2999.2]]] as P2[][]) {
    const q = resample(p, 1.5); for (const s of q) s.y = Math.max(36.075, over(s));
    show(g, sweep(q, [[-9.7, -0.35], [-9.7, 0], [9.7, 0], [9.7, -0.35]], 4), weathered(std('#6f7072'), 0.8), true);
  }
  // 턱과 상판 옆면, 밑의 거더 다섯 줄
  for (const e of [-1, 1]) show(g, sweep(path, e < 0 ? [[-10, -0.3], [-10, 0.22], [-9.6, 0.22], [-9.6, 0]] : [[9.6, 0], [9.6, 0.22], [10, 0.22], [10, -0.3]], 4), beton);
  show(g, sweep(path, [[10, -0.3], [-10, -0.3]], 4), beton);
  // 끝받침: 두 이음 모두 길과 비스듬하다
  const west: [P2, P2] = [[12119.1, 2955.8], [12135.6, 2941.9]], eastEnd: [P2, P2] = [[12228.7, 2984.9], [12208.2, 2998.6]];
  for (const [[a, b], m] of [[west, beton], [eastEnd, blue]] as [[P2, P2], THREE.Material][]) { const low = Math.min(...[a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].map(([x, z]) => field.height(x, z))) - 2.5; show(g, prism(wallOf(b, a, 1.1), Math.min(low, 30), 34.82), m); show(g, prism(wallOf(b, a, 0.4), 34.8, 35.98), beton); }
  // 동쪽 끝받침 북쪽의 날개벽: 참고 자료에서 길 쪽으로 14m 벌어지고, 끝으로 갈수록 낮아진다
  { const a = [12226.8, 2986.7], d = [0.923, -0.385], pos: number[] = []; for (const [u, h] of [[0, 35.98], [14.3, 34.2], [14.3, 29.5], [0, 29.5]]) for (const w of [0, 0.5]) pos.push(a[0] + d[0] * u - d[1] * w, h, a[1] + d[1] * u + d[0] * w); const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 ? [] : [pos[i] / 4, pos[i + 1] / 4])), 2)); w.setIndex([0, 2, 4, 0, 4, 6, 1, 5, 3, 1, 7, 5, 0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]); const flat = w.toNonIndexed(); flat.computeVertexNormals(); show(g, flat, blue); }
  // 교각: 둥근 기둥 둘씩, 머리가 두 쪽으로 벌어진다. 참고 자료 세 자리의 방향을 엇걸어 잰 자리(서쪽 하나는 간격으로 어림)
  for (const [x, z] of [[12207, 2978], [12189.5, 2968.5], [12171, 2960], [12153, 2952.8]]) for (const u of [0, 12]) {
    const k: P2 = [-0.83, 0.558], px = x + k[0] * u, pz = z + k[1] * u, bot = Math.min(field.height(px, pz), field.water) - 1.5, cap = new THREE.Shape([[-0.85, 0], [0.85, 0], [3.1, 1.35], [3.1, 1.75], [-3.1, 1.75], [-3.1, 1.35]].map(([a, b]) => new THREE.Vector2(a, b))), e = new THREE.ExtrudeGeometry(cap, { depth: 1.5, bevelEnabled: false });
    e.translate(0, 0, -0.75); e.applyMatrix4(T(px, 33.12, pz, Math.atan2(-k[1], k[0]))); show(g, e, beton); show(g, cyl(0.75, 0.75, 33.2 - bot, 16, '#ffffff', T(px, (33.2 + bot) / 2, pz)), beton);
  }
  // 가드레일 두 줄, 가운데 분리대, 줄
  const rail = new BeamBatch(), white = new BeamBatch(), yellow = new BeamBatch(), N = Math.round(n * 2);
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N;
    for (const v of [-9.8, 9.8]) { rail.add(V(a, v, 0.2), V(a, v, 1.02), 0.12); for (const h of [0.58, 0.95]) rail.add(V(a, v, h), V(b, v, h), 0.07, 0.13); }
    rail.add(V(a, 0, 0), V(a, 0, 0.78), 0.1); rail.add(V(a, 0, 0.66), V(b, 0, 0.66), 0.16, 0.3);
    for (const v of [-8.6, 8.6]) white.add(V(a, v, 0.004), V(b, v, 0.004), 0.15, 0.016); if (i % 4 < 2) for (const v of [-4.7, 4.7]) white.add(V(a, v, 0.004), V(b, v, 0.004), 0.12, 0.016);
    for (const v of [-0.6, 0.6]) yellow.add(V(a, v, 0.004), V(b, v, 0.004), 0.14, 0.016);
  }
  g.add(rail.build(std('#c3c8ca', { roughness: 0.45, metalness: 0.4 })), white.build(std('#e6e6e0'), false), yellow.build(std('#d6a634'), false));
}

/** 46.5km 다리의 물결 난간: 두 군데씩 바깥으로 부풀고, 부푼 만큼 바닥도 넓다 */
export function wave46(field: TerrainField, g: THREE.Group, mid: number) {
  const pipe = new BeamBatch(), bar = new BeamBatch(), floor = weathered(std('#7d7c78'), 0.8), side = weathered(std('#b7b5ac'), 1.1);
  // 거리는 다리 가운데(46,540m)에서 잰다
  for (const [e, lat, u0, u1, list] of [[1, 4.6, -39.2, 30, [[-25, -10], [2, 16]]], [-1, 10.6, -35, 37, [[-17, -3], [9, 23]]]] as [number, number, number, number, P2[]][]) {
    const from = mid + u0, to = mid + u1, bays = list.map(([p, q]): P2 => [mid + p, mid + q]);
    const swell = (s: number) => { const b = bays.find(([p, q]) => s > p && s < q); return b ? 1.4 * Math.sin((Math.PI * (s - b[0])) / (b[1] - b[0])) ** 0.75 : 0; };
    const V = (s: number, out: number, h: number) => { const p = field.route.at(s), v = e * (lat + swell(s) + out); return new THREE.Vector3(p.x - p.tz * v, p.y + h, p.z + p.tx * v); };
    const n = Math.round(to - from), d = (to - from) / n; for (let i = 0; i < n; i++) { const a = from + i * d, b = a + d; pipe.add(V(a, 0, 1.12), V(b, 0, 1.12), 0.09); pipe.add(V(a, 0, 0.18), V(b, 0, 0.18), 0.06); if (i % 3 === 0) pipe.add(V(a, 0, -0.05), V(a, 0, 1.12), 0.075); }
    for (let s = from + 0.14; s < to; s += 0.28) { bar.add(V(s, 0, 0.18), V(s, 0.14, 0.52), 0.028); bar.add(V(s, 0.14, 0.52), V(s, 0, 1.1), 0.028); }
    for (const [p, q] of bays) {
      const path = Array.from({ length: Math.round(q - p) + 1 }, (_, i): Station & { s: number } => { const s = Math.min(q, p + i), r = field.route.at(s); return { x: r.x, y: r.y, z: r.z, tx: r.tx, tz: r.tz, s }; });
      const top = path.map(({ s }): P2[] => { const o = lat + swell(s) + 0.14; return e > 0 ? [[lat - 0.3, 0.012], [o, 0.012]] : [[-o, 0.012], [-lat + 0.3, 0.012]]; }), edge = path.map(({ s }): P2[] => { const o = lat + swell(s) + 0.14; return e > 0 ? [[o, 0.012], [o, -0.75], [lat - 0.3, -0.75]] : [[-lat + 0.3, -0.75], [-o, -0.75], [-o, 0.012]]; });
      show(g, sweepBy(path, top), floor, true); show(g, sweepBy(path, edge), side);
    }
  }
  const paint = std('#dcebf0', { roughness: 0.5 }); g.add(pipe.build(paint), bar.build(paint, false));
}

/** 64.5km 냇물 건너 풀 둑의 돌계단(222번 참고 자료) */
export function steps64(field: TerrainField, g: THREE.Group) {
  const a: P2 = [31036.5, 27064.5], b: P2 = [31046, 27051], n = 26, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), tread = L / n, list: THREE.BufferGeometry[] = [];
  let last = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = Math.max(last, 37.2 + (6.5 * (i + 1)) / n, field.height(x, z) + 0.1); last = y; list.push(box(tread + 0.06, 1.3, 2.4, i % 2 ? '#a9a498' : '#b2ada1', T(x, y - 0.65, z, yaw))); }
  show(g, merge(list), weathered(std('#ffffff', { vertexColors: true }), 1.2));
}

/** 29.5km 자전거길과 오른쪽 주차장 사이의 자연석 축대(2026-09 참고 자료). 비탈에 큰 돌을 네 줄로 쌓는다 */
export function boulders29(field: TerrainField, g: THREE.Group, mid: number) {
  let q = 2947; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, list: THREE.BufferGeometry[] = [];
  const at = (s: number, l: number) => { const p = field.route.at(s); return [p.x - p.tz * l, p.z + p.tx * l, Math.atan2(-p.tz, p.tx)] as const; };
  const kerb = weathered(std('#a9a69d'), 0.8);
  // 길 쪽 위 끝에서 주차장 바닥까지 줄마다 0.5m 씩 물러나며 쌓는다. 높이가 낮아지면 줄 수도 준다
  for (let row = 0; row < 5; row++) for (let s = mid - 26 + r(); s < mid + 17; ) {
    const w = 0.42 + r() * 0.34, l = 6.85 - row * 0.3 + (r() - 0.5) * 0.15, [x, z, turn] = at(s + w, l), [fx, fz] = at(s + w, 7.4), foot = field.height(fx, fz), top = field.route.at(s + w).y + 0.2, h = 0.34 + r() * 0.12, y = foot + 0.22 + row * 0.56 + (r() - 0.5) * 0.1;
    s += w * 1.86; if (y - 0.2 > top) continue;
    const e = new THREE.IcosahedronGeometry(1, 1), a = e.attributes.position, k = r() * 6; for (let j = 0; j < a.count; j++) { const n = 1 + Math.sin(a.getX(j) * 4 + k) * 0.13 + Math.sin(a.getZ(j) * 3 + k * 2 + a.getY(j) * 3) * 0.13; a.setXYZ(j, a.getX(j) * n, Math.max(-0.85, Math.min(0.85, a.getY(j) * n)), Math.max(-0.75, Math.min(0.75, a.getZ(j) * n))); }
    e.computeVertexNormals(); e.applyMatrix4(T(x, y, z, turn + (r() - 0.5) * 0.35, (r() - 0.5) * 0.3, (r() - 0.5) * 0.35, w * 1.02, h, 0.5 + r() * 0.12)); const c = new THREE.Color().setHSL(0.08 + r() * 0.05, 0.05 + r() * 0.06, 0.11 + r() * 0.13), col = new Float32Array(a.count * 3); for (let j = 0; j < a.count; j++) c.toArray(col, j * 3); e.setAttribute('color', new THREE.BufferAttribute(col, 3)); list.push(e);
  }
  show(g, merge(list), weathered(std('#ffffff', { vertexColors: true, roughness: 0.95 }), 1));
  // 축대 밑 풀 띠와 주차장 사이의 낮은 턱
  for (let s = mid - 25; s < mid + 13; s += 1) { const [x, z, turn] = at(s + 0.5, 8.2); show(g, box(1.02, 0.3, 0.16, '#ffffff', T(x, field.height(x, z) + 0.03, z, turn)), kerb); }
  // 태양광 지붕의 오른쪽 벽: 지붕 처마까지 세운 검은 판과 흰 틀. 그 끝에서 돌 축대까지는 콘크리트 옹벽
  const face = (a: [number, number], b: [number, number], n: number, top: (s: number) => number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; let u = 0, px = 0, pz = 0;
    for (let i = 0; i <= n; i++) { const s = a[0] + ((b[0] - a[0]) * i) / n, l = a[1] + ((b[1] - a[1]) * i) / n, c = field.route.at(s), x = c.x - c.tz * l, z = c.z + c.tx * l, y = field.height(c.x - c.tz * (l + 0.8), c.z + c.tx * (l + 0.8)) - 0.3; if (i) u += Math.hypot(x - px, z - pz); px = x; pz = z; pos.push(x, y, z, x, top(s), z); uv.push(u / 2, 0, u / 2, (top(s) - y) / 2.2); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); return q;
  };
  const cells = canvasTexture(256, 256, (c) => { c.fillStyle = '#14181f'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(150,160,175,0.3)'; c.lineWidth = 1.5; for (let k = 0; k < 256; k += 21.3) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 256); c.moveTo(0, k); c.lineTo(256, k); c.stroke(); } c.strokeStyle = '#c9ced2'; c.lineWidth = 9; c.strokeRect(0, 0, 256, 128); c.strokeRect(0, 128, 256, 128); }, true);
  show(g, face([mid - 122, 9.95], [mid - 36, 9.95], 22, (s) => field.route.at(s).y + 3.45), std('#ffffff', { map: cells, roughness: 0.4, side: THREE.DoubleSide }));
  show(g, face([mid - 36, 9.95], [mid - 25.5, 6.5], 3, () => field.route.at(mid - 30).y + 0.75), weathered(std('#b9b6ac', { side: THREE.DoubleSide }), 1.2));
}
