import * as THREE from 'three';
import { cross30 } from '../sections/namhangang-30-paint';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, sweep, T, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 30~70km 에 세울 것(땅과 줄은 sections/namhangang-e30-r31.ts). 자리와 크기는 참고 자료, 47.1km 수문의 모양은 참고 자료, 나머지 높이는 어림이다 */
type P2 = [number, number];
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
const show = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, floor = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; if (floor) o.userData.floor = true; g.add(o); return o; };
/** 세계 좌표의 여러모를 y0 에서 y1 까지 세운 기둥 */
function prism(p: P2[], y0: number, y1: number) { const s = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }); s.rotateX(-Math.PI / 2); s.translate(0, y0, 0); return s; }
/** 땅을 따라 덮는 여러모: step m 칸으로 나눈다 */
function drape(field: TerrainField, p: P2[], up: number, step = 1.5, size = 4) {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), pos: number[] = [], uv: number[] = [], idx: number[] = [], id = new Map<string, number>();
  const has = (x: number, z: number) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; };
  /** 테두리 밖의 꼭짓점은 테두리로 끌어당긴다 */
  const snap = (x: number, z: number): P2 => { if (has(x, z)) return [x, z]; let best = Infinity, r: P2 = [x, z]; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], ex = p[i][0] - ax, ez = p[i][1] - az, k = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), qx = ax + ex * k, qz = az + ez * k, d = Math.hypot(x - qx, z - qz); if (d < best) { best = d; r = [qx, qz]; } } return r; };
  const x0 = Math.min(...xs), z0 = Math.min(...zs), at = (i: number, j: number) => { const k = `${i},${j}`; let v = id.get(k); if (v === undefined) { v = pos.length / 3; id.set(k, v); const [x, z] = snap(x0 + i * step, z0 + j * step); pos.push(x, field.height(x, z) + up, z); uv.push(x / size, z / size); } return v; };
  for (let i = 0; x0 + i * step < Math.max(...xs); i++) for (let j = 0; z0 + j * step < Math.max(...zs); j++) if (has(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step)) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 깬 돌을 깐 바닥 그림 */
const rubble = (base: string, seed: number, hue: number, light: number) => { let q = seed; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; const t = canvasTexture(512, 512, (c) => { c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const x = r() * 512, y = r() * 512, a = 7 + r() * 13, k = 5 + Math.floor(r() * 3), o = r() * 6; for (const [dx, dy] of [[0, 0], [-512, 0], [0, -512], [512, 0], [0, 512]]) { c.fillStyle = `hsl(${hue + r() * 14},${5 + r() * 8}%,${light + r() * 20}%)`; c.beginPath(); for (let n = 0; n < k; n++) { const w = o + (n / k) * 6.283, d = a * (0.75 + 0.25 * Math.sin(n * 2.7 + o)); c.lineTo(x + dx + Math.cos(w) * d, y + dy + Math.sin(w) * d); } c.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** 30.0km 양근교: 냇물을 건너는 여섯 차로의 찻길 다리. 앞은 남동쪽, 오른쪽은 남서쪽(자전거길 쪽)이다 */
export function bridge30(field: TerrainField, g: THREE.Group) {
  const deck = (u: number) => (u < 26 ? 35.975 + ((35.275 - 35.975) * Math.max(0, u + 26)) / 52 : 35.275), B = (u: number, v: number): P2 => [15424 + 0.733 * u - 0.68 * v, 4700.5 + 0.68 * u + 0.733 * v];
  const V = (u: number, v: number, h: number) => { const [x, z] = B(u, v); return new THREE.Vector3(x, deck(u) + h, z); };
  const run = (a: number, b: number, n = 14): Station[] => Array.from({ length: n + 1 }, (_, i) => { const u = a + ((b - a) * i) / n, [x, z] = B(u, 0); return { x, y: deck(u), z, tx: 0.733, tz: 0.68 }; });
  const beton = weathered(std('#a8a69e'), 1.1), pale = weathered(std('#cfcdc4'), 0.8), white = weathered(std('#e2e4e2', { roughness: 0.6 }), 0.5), road = weathered(std('#77787a'), 0.8);
  const walk = canvasTexture(256, 512, (c) => { c.fillStyle = '#b5aca0'; c.fillRect(0, 0, 256, 512); c.fillStyle = '#a5847a'; c.fillRect(0, 0, 256, 190); c.strokeStyle = 'rgba(70,60,55,0.28)'; c.lineWidth = 1.5; for (let y = 0; y < 512; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); for (let x = (y / 16) % 2 ? 16 : 0; x < 256; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } }); walk.wrapS = walk.wrapT = THREE.RepeatWrapping;
  const block = std('#ffffff', { map: walk, roughness: 0.92 });
  show(g, sweep(run(-30, 32), [[-10.25, 0], [11.85, 0]], 1), road, true);
  const lines = new Map<string, BeamBatch>(); for (const [c, w, , p] of cross30(true)) { const b = lines.get(c) ?? new BeamBatch(); lines.set(c, b); for (let i = 0; i + 1 < p.length; i++) b.add(V(p[i][0], p[i][1], 0.004), V(p[i + 1][0], p[i + 1][1], 0.004), w, 0.016); }
  for (const [c, b] of lines) g.add(b.build(std(c), false));
  // 상판과 보, 두 줄의 교각
  show(g, sweep(run(-28, 31.5), [[-13.3, -0.04], [-13.3, -0.55], [-12.4, -0.62], [14, -0.62], [15, -0.55], [15, -0.04]], 1), beton);
  for (const v of [-11, -6.3, -1.6, 3.1, 7.8, 12.5]) show(g, sweep(run(-28, 31.5, 8), [[v - 0.35, -0.6], [v - 0.35, -1.75], [v + 0.35, -1.75], [v + 0.35, -0.6]], 1), beton);
  const legs: THREE.BufferGeometry[] = [], yaw = Math.atan2(-0.68, 0.733);
  for (const u of [-8.5, 9.5]) { const y = deck(u) - 1.75, [x, z] = B(u, 0.75); legs.push(box(1.3, 0.9, 26.5, '#a19f97', T(x, y - 0.45, z, yaw))); for (const v of [-10, -3, 4, 11]) { const [a, b] = B(u, v), bot = Math.min(field.height(a, b), field.water) - 1; legs.push(cyl(0.6, 0.6, y - 0.8 - bot, 14, '#a19f97', T(a, (y - 0.8 + bot) / 2, b))); } }
  show(g, merge(legs), weathered(std('#ffffff', { vertexColors: true }), 1.1));
  // 끝받침과 날개벽
  const wall = (p: P2[], y0: number, y1: number, m = beton) => show(g, prism(p.map(([u, v]) => B(u, v)), y0, y1), m);
  wall([[-21, -13.4], [-18, -13.4], [-25, 15], [-28, 15]], 28.5, 35.3); wall([[27.2, -13.4], [30, -13.4], [28.6, 15], [25.4, 15]], 28.5, 34.7);
  wall([[-24.3, -20.2], [-23.6, -20.5], [-18.3, -13.6], [-19.2, -13.3]], 28.5, 36.35, white); wall([[27.4, -13.8], [38.6, -13.8], [38.6, -13.3], [27.4, -13.3]], 28.5, 35.4); wall([[38.1, -13.5], [39.4, -19], [40, -18.8], [38.7, -13.4]], 28.5, 35.4);
  for (const [a, b] of [[[25.6, 14.6], [30.6, 18.6]], [[30.6, 18.6], [34.8, 26.4]], [[34.8, 26.4], [37.2, 31.4]]] as [P2, P2][]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / L * 0.35, (b[0] - a[0]) / L * 0.35], top = a[1] > 25 ? 34.75 : 35.15; wall([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 28.5, top); }
  // 인도와 턱
  for (const [a, b, l, r] of [[-33, 38, -13.2, -10.5], [-27, 26, 12.1, 14.6]]) { show(g, sweep(run(a, b, 20), [[l, 0.15], [r, 0.15]], 5), block, true); show(g, sweep(run(a, b, 20), l < 0 ? [[r, 0.15], [r + 0.25, 0.15], [r + 0.25, -0.05]] : [[l - 0.25, -0.05], [l - 0.25, 0.15], [l, 0.15]], 1), pale); }
  // 가운데의 반달 전망대
  const moon: P2[] = [[-6.6, 14.6], ...Array.from({ length: 11 }, (_, i): P2 => { const a = Math.PI - (Math.PI * i) / 10; return [Math.cos(a) * 6.2 - 0.3, 15 + Math.pow(Math.sin(a), 0.7) * 4.4]; }), [6, 14.6]];
  { const [m0, m1] = [deck(0) - 0.6, deck(0) + 0.15]; wall(moon, m0, m1, pale); }
  // 바깥 난간: 낮은 콘크리트 턱 위의 흰 세로살. 찻길 쪽에는 흰 가드레일
  const rail = new BeamBatch(), thin = new BeamBatch(), line = (p: P2[], gap: number) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2)), at = (t: number, h: number) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h); for (let k = 0; k < n; k++) { rail.add(at(k / n, 0.1), at(k / n, 1.35), 0.1); rail.add(at(k / n, 1.32), at((k + 1) / n, 1.32), 0.1); rail.add(at(k / n, 0.5), at((k + 1) / n, 0.5), 0.06); } rail.add(at(0, 0.24), at(1, 0.24), 0.26, 0.24); const m = Math.round(L / gap); for (let k = 0; k < m; k++) thin.add(at((k + 0.5) / m, 0.5), at((k + 0.5) / m, 1.3), 0.028); } };
  line([[-19, -13.25], [38.4, -13.25]], 0.16); line([[-26.5, 14.85], [-6.6, 14.85], ...moon.slice(1, -1), [6, 14.85], [26, 14.85]], 0.16);
  const guard = new BeamBatch(); for (const v of [-10.42, 12.02]) for (let u = v < 0 ? -20 : -25; u < 25; u += 2) { guard.add(V(u, v, 0.1), V(u, v, 0.85), 0.1); for (const h of [0.5, 0.78]) guard.add(V(u, v, h), V(u + 2, v, h), 0.05, 0.16); }
  g.add(rail.build(white), thin.build(white, false), guard.build(white));
}

/** 47.1km 오른쪽 배수 수문(163번): 여덟 짝의 수문 위로 놓인 콘크리트 바닥판과, 길에서 건너가는 좁은 다리(참고 자료) */
export function gates47(field: TerrainField, g: THREE.Group, at: number) {
  const Y = field.route.at(at).y + 0.5, A: P2 = [20995, 17055.3], D: P2 = [0.2622, 0.965], L = 43.1, yaw = Math.atan2(-D[1], D[0]);
  const P = (u: number, v: number): P2 => [A[0] + D[0] * u - D[1] * v, A[1] + D[1] * u + D[0] * v], V = (u: number, v: number, h: number) => { const [x, z] = P(u, v); return new THREE.Vector3(x, Y + h, z); }, M = (u: number, v: number, h: number) => { const [x, z] = P(u, v); return T(x, Y + h, z, yaw); };
  const gray = '#aaa89f', parts: THREE.BufferGeometry[] = [box(L, 0.42, 3.4, '#b4b2a9', M(L / 2, 0, -0.21))], boxes: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const u = 1.6 + i * 5.08, w = u + 2.3; for (const e of [-0.52, 0.52]) boxes.push(box(1.95, 0.82, 1.9, '#d9dad7', M(w + e * 2, 0.25, 0.41))); boxes.push(box(4.1, 0.08, 2.05, '#eceded', M(w, 0.25, 0.86)));
    const [x, z] = P(u + 4.55, 0), bot = field.height(x, z) - 1, H = Y - 0.4 - bot; parts.push(box(1.05, H, 1.9, gray, T(x, bot + H / 2, z, yaw)), box(1.5, 0.5, 3, gray, M(u + 4.55, 0, -0.62)));
    for (const v of [-0.95, 0.95]) { const [a, b] = P(u + 4.55, v); parts.push(cyl(0.525, 0.525, H, 14, gray, T(a, bot + H / 2, b))); }
    for (const [du, v] of [[1, -1.2], [3.5, 1.35]]) { const [a, b] = P(u + du, v), y0 = field.height(a, b) - 0.5; dark.push(cyl(0.11, 0.11, Y - 0.3 - y0, 10, '#2b2c2d', T(a, (Y - 0.3 + y0) / 2, b)), cyl(0.16, 0.16, 0.28, 10, '#2b2c2d', M(u + du, v, v > 0 ? 1.0 : 0.14))); }
  }
  // 끝의 배전함
  boxes.push(box(0.8, 1.7, 0.6, '#a9b3a4', M(L - 0.9, 0.7, 0.85)));
  const S: P2 = [21001.6, 17076.2], E: P2 = [21024.6, 17067.6], ey = field.route.at(at).y - 0.1, len = Math.hypot(E[0] - S[0], E[1] - S[1]), d: P2 = [(E[0] - S[0]) / len, (E[1] - S[1]) / len], K = (u: number, v: number, h: number) => new THREE.Vector3(S[0] + d[0] * u - d[1] * v, Y + ((ey - Y) * u) / len + h, S[1] + d[1] * u + d[0] * v);
  const slab = new BeamBatch(); slab.add(K(0, 0, -0.15), K(len, 0, -0.15), 1.25, 0.3);
  for (const u of [6.5, 13]) { const q = K(u, 0, 0), bot = field.height(q.x, q.z) - 0.6; if (q.y - bot > 1.2) parts.push(cyl(0.22, 0.22, q.y - 0.25 - bot, 12, gray, T(q.x, (q.y - 0.25 + bot) / 2, q.z))); }
  const m = weathered(std('#ffffff', { vertexColors: true }), 1.2); show(g, merge(parts), m); show(g, merge(boxes), weathered(std('#ffffff', { vertexColors: true }), 0.6)); show(g, merge(dark), std('#ffffff', { vertexColors: true, roughness: 0.6 })); g.add(slab.build(weathered(std('#b4b2a9'), 1.1)));
  const rail = new BeamBatch(), run = (f: (u: number, h: number) => THREE.Vector3, a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 1.6)); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; rail.add(f(u, 0), f(u, 1.1), 0.055); if (i < n) for (const h of [1.08, 0.72, 0.38]) rail.add(f(u, h), f(u + (b - a) / n, h), h > 1 ? 0.055 : 0.035); } };
  const mid = (S[0] - A[0]) * D[0] + (S[1] - A[1]) * D[1]; run((u, h) => V(u, 1.6, h), 0, L); run((u, h) => V(u, -1.6, h), 0, mid - 0.7); run((u, h) => V(u, -1.6, h), mid + 0.7, L); for (const u of [0.05, L - 0.05]) run((v, h) => V(u, v, h), -1.6, 1.6);
  for (const v of [-0.55, 0.55]) run((u, h) => K(u, v, h), 0, len); g.add(rail.build(std('#a9adae', { roughness: 0.5, metalness: 0.35 })));
}

/** 64.5km 왼쪽 냇물(222번): 낮은 콘크리트 둑과 그 위 바닥, 물을 건너는 긴 돌판 징검다리, 북동쪽 물가의 여울 돌과 짙은 돌 비탈 */
export function brook64(field: TerrainField, g: THREE.Group) {
  let q = 6450; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, beton = weathered(std('#b3ac9c'), 1.3), Y = (x: number, z: number) => field.height(x, z);
  // 둑과 양쪽의 콘크리트 바닥
  const dam = new BeamBatch(), top = 37.05; dam.add(new THREE.Vector3(31008.6, top - 1.6, 27064), new THREE.Vector3(31026, top - 1.6, 27050.6), 0.5, 3.2); g.add(dam.build(beton));
  for (const p of [[[31008, 27064], [31016, 27058], [31018, 27062], [31017.5, 27068.5]], [[31019.5, 27055.5], [31025, 27051], [31029, 27056], [31037, 27066], [31031, 27064]]] as P2[][]) show(g, drape(field, p, 0.24, 1), beton);
  const curb = new BeamBatch(); for (const [a, b] of [[[31023.2, 27040], [31026, 27051]], [[31026, 27051], [31030.5, 27060]], [[31030.5, 27060], [31038, 27066.5]]] as [P2, P2][]) { const n = 4; for (let i = 0; i < n; i++) { const f = (t: number) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return new THREE.Vector3(x, Y(x, z) + 0.2, z); }; curb.add(f(i / n), f((i + 1) / n), 0.4, 0.7); } } g.add(curb.build(beton));
  show(g, drape(field, [[31024, 27042], [31028, 27040], [31036, 27043], [31043, 27048], [31044.5, 27055], [31037.5, 27064.5], [31031, 27059.5], [31026.6, 27050.5]], 0.14, 1.5, 5), std('#ffffff', { map: rubble('#3f4344', 77, 200, 26), roughness: 0.95 }));
  // 징검다리: 물 흐르는 쪽으로 길게 놓인 돌판 열여섯
  const stones: THREE.BufferGeometry[] = [], a: P2 = [31021.6, 27073.2], b: P2 = [31036, 27066.2], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; stones.push(box(0.62, 0.75, 2.9 + r() * 0.3, ['#b3a98f', '#a89f88', '#bab098'][i % 3], T(x + (r() - 0.5) * 0.1, Y(x, z) + 0.28, z, yaw + (r() - 0.5) * 0.06))); }
  // 여울의 돌: 북동쪽 물가를 따라 5~7m 띠
  const edge: P2[] = [[31052, 27080], [31065, 27090], [31080, 27098], [31095, 27104], [31104, 27108.5]], rocks: THREE.BufferGeometry[] = [];
  for (let i = 0; i + 1 < edge.length; i++) { const [p, e] = [edge[i], edge[i + 1]], L = Math.hypot(e[0] - p[0], e[1] - p[1]), n: P2 = [-(e[1] - p[1]) / L, (e[0] - p[0]) / L]; for (let k = 0; k < L * 5; k++) { const t = r(), o = 0.3 + r() * r() * 7, x = p[0] + (e[0] - p[0]) * t + n[0] * o, z = p[1] + (e[1] - p[1]) * t + n[1] * o, s = 0.16 + r() * r() * 0.5, geo = new THREE.IcosahedronGeometry(1, 0); geo.applyMatrix4(T(x, Y(x, z) + 0.12 + s * 0.1, z, r() * 6).multiply(new THREE.Matrix4().makeScale(s * (0.9 + r() * 0.6), s * 0.55, s))); const c = new THREE.Color(['#8f8b7d', '#a29d8d', '#77756b', '#b2ab98'][k % 4]), N = geo.attributes.position.count, col = new Float32Array(N * 3); for (let j = 0; j < N; j++) c.toArray(col, j * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); rocks.push(geo); } }
  const m = weathered(std('#ffffff', { vertexColors: true, flatShading: true }), 1); show(g, merge(stones), m); show(g, merge(rocks), m);
}
