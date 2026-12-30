import * as THREE from 'three';
import type { Route } from '../core/route';
import { GANG_WALL, gangWall, GANGCHON, MOUTH } from '../sections/bukhangang.gangchon';
import { BeamBatch, box, merge, resample, sweepBy, T, tint, type Station } from './geo';

type P = [number, number];
const THICK = 0.95, CONC = '#a9a79f', ROAD = '#7c7c78';

/** 54.66km 강촌대교: 세거리로 벌어지는 어귀 상판, 교대, 강을 건너는 상판, 바깥으로 기운 주탑 두 쌍.
 *  상판 높이는 세거리 차도에 맞추고, 상판 두께와 주탑 높이(14m)는 2015년 8월 참고 자료에서 푼 어림이다 */
export function buildGangchon(route: Route, off: number, height: (x: number, z: number) => number, water: number, mesh: (g: THREE.BufferGeometry, cast: boolean) => THREE.Mesh, add: (o: THREE.Object3D) => void) {
  if (54660 < off - 200 || 54660 > off + route.length + 200) return;
  const g: THREE.BufferGeometry[] = [], Y = height(28663, -31109) + 0.05;
  const tris = (pos: number[], c: string) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); g.push(tint(q, c)); };
  const flat = (poly: P[], y: number, c: string, down = false) => { const v = poly.map((q) => new THREE.Vector2(...q)), pos: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const q = t.map((i) => v[i]), s = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x); for (const k of s > 0 !== down ? [q[0], q[2], q[1]] : q) pos.push(k.x, y, k.y); } tris(pos, c); };
  /** 양쪽에서 보이는 벽 띠. y 는 점마다 [아래, 위] */
  const wall = (p: P[], y: (i: number) => [number, number], c: string) => { const pos: number[] = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], [a0, a1] = y(i - 1), [b0, b1] = y(i), v = [[a, a0], [b, b0], [b, b1], [a, a0], [b, b1], [a, a1]] as [P, number][]; for (const q of [v, [v[0], v[2], v[1], v[3], v[5], v[4]]]) for (const [m, h] of q) pos.push(m[0], h, m[1]); } tris(pos, c); };
  /** 노면에 칠한 줄 */
  const paint = (p: P[], w: number, c: string, y = Y + 0.03) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * (w / 2), nz = ((b[0] - a[0]) / L) * (w / 2); flat([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y, c); } };
  /** 상판 가의 콘크리트 난간벽과 그 위의 쇠 난간 */
  const rail = new BeamBatch(), parapet = (p: P[], y: (i: number) => number) => {
    wall(p, (i) => [y(i) - 0.45, y(i) + 0.62], CONC); const q = p.map((v, i): P => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.sign((28673 + (v[1] + 31080) * 0.2 - v[0]) * -(b[1] - a[1])) || 1; return [v[0] + (-(b[1] - a[1]) / L) * k * 0.3, v[1] + ((b[0] - a[0]) / L) * k * 0.3]; });
    wall(q, (i) => [y(i), y(i) + 0.62], CONC); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], c = q[i], d = q[i - 1], pos: number[] = []; for (const o of [[a, b, c, a, c, d], [a, c, b, a, d, c]]) o.forEach((v) => pos.push(v[0], (v === a || v === d ? y(i - 1) : y(i)) + 0.62, v[1])); tris(pos, CONC); const V = (u: P, w: P, t: number, h: number, j: number, k: number) => new THREE.Vector3((u[0] * (1 - t) + w[0] * t), y(j) * (1 - t) + y(k) * t + h, u[1] * (1 - t) + w[1] * t), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5)); const m0: P = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m1: P = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]; rail.add(V(m0, m1, 0, 1.1, i - 1, i), V(m0, m1, 1, 1.1, i - 1, i), 0.09); for (let e = 0; e < n; e++) rail.add(V(m0, m1, e / n, 0.6, i - 1, i), V(m0, m1, e / n, 1.1, i - 1, i), 0.08); }
  };

  // --- 어귀 상판 ---
  const { left, right, north, mid, wide } = GANGCHON, L: P[] = [north[0], ...left, [28665.6, -31058.9]], R: P[] = [...right, [28685.8, -31063.1]];
  flat(MOUTH, Y, ROAD); flat(MOUTH, Y - THICK, '#8d8b83', true); wall([...MOUTH, MOUTH[0]], () => [Y - THICK, Y], CONC); parapet(L, () => Y); parapet(R, () => Y);
  for (const q of GANGCHON.isle) { flat(q, Y + 0.14, '#a2544a'); wall([...q, q[0]], () => [Y, Y + 0.15], '#c9c7bf'); }
  for (let i = 0; i < 9; i++) { const x = 28656.6 + i * 1.55; paint([[x, -31104.6 - i * 0.14], [x + 0.6, -31100 - i * 0.1]], 0.55, '#d9d9d3'); }
  const yellow: P[] = [[28665.2, -31098.6], [28668.6, -31085], [28672, -31071], [28675.3, -31060.6]];
  for (const e of [-0.13, 0.13]) paint(yellow.map(([x, z]): P => [x + e, z]), 0.12, '#cfa333');
  for (const [p, dash] of [[[[28661.6, -31097.6], [28665, -31083.5], [28668.4, -31069.5], [28670.6, -31060.8]], 0], [[[28671.2, -31095], [28674.2, -31083.5], [28677.4, -31070.5], [28680.2, -31062]], 0]] as [P[], number][]) paint(p, dash || 0.13, '#d9d9d3');

  // --- 강을 건너는 상판 ---
  const path: Station[] = resample(mid, 6), end = height(...mid[mid.length - 1]) + 0.12, last = path.length - 1; path.forEach((p, i) => { p.y = Y + (end - Y) * Math.max(0, (i - 8) / (last - 8)); }); path[0].tx = 0.204; path[0].tz = 0.979;
  const e = wide / 2, sec = path.map((_, i): P[] => { const D = 1.5 + Math.min(1, i / 4) * 1.2; return [[-e, 0], [-e, -0.45], [-6, -1], [-4.4, -D], [4.4, -D], [6, -1], [e, -0.45], [e, 0]]; });
  const loose = (q: THREE.BufferGeometry) => (q.index ? q.toNonIndexed() : q), body = loose(sweepBy(path, sec)), top = sweepBy(path, path.map((): P[] => [[-e, 0], [e, 0]])); body.computeVertexNormals(); for (const [q, c] of [[body, CONC], [loose(top), ROAD]] as const) { q.deleteAttribute('uv'); g.push(tint(q, c)); }
  const side = (u: number, i: number): P => [path[i].x - path[i].tz * u, path[i].z + path[i].tx * u]; for (const k of [-1, 1]) parapet(path.map((_, i) => side(k * e, i)), (i) => path[i].y);
  const line = (u: number, w: number, c: string, dash = false) => { for (let i = 0; i < last; i++) if (!dash || i % 2) { const a = side(u, i), b = side(u, i + 1), y = Math.max(path[i].y, path[i + 1].y) + 0.03; paint([a, b], w, c, y); } };
  line(-0.13, 0.12, '#cfa333'); line(0.13, 0.12, '#cfa333'); for (const u of [-4.8, 4.8]) line(u, 0.13, '#d9d9d3', true);

  // --- 주탑 두 쌍과 줄. 다리벽 가운데에 아치꼴 구멍이 있다 ---
  const leg = new BeamBatch(), wire = new BeamBatch();
  for (const z of GANGCHON.towers) {
    const i = path.reduce((m, p, k) => (Math.abs(p.z - z) < Math.abs(path[m].z - z) ? k : m), 0), p = path[i], at = (u: number, y: number, s = 0) => new THREE.Vector3(p.x - p.tz * u + p.tx * s, y, p.z + p.tx * u + p.tz * s), low = Math.min(water, height(p.x, p.z)) - 2.5;
    g.push(box(17.6, 3, 3.4, CONC, T(p.x, p.y - 4, p.z, Math.atan2(p.tx, p.tz))));
    for (const k of [-1, 1]) {
      leg.add(at(k * 5.2, low), at(k * 8.4, p.y - 3), 3.2, 4.2); leg.add(at(k * 8.6, p.y - 5.4), at(k * 12.4, p.y + 6), 3, 2.2); leg.add(at(k * 12.2, p.y + 5.4), at(k * 15, p.y + 14), 2.4, 1.8);
      for (const d of [-1, 1]) for (let n = 0; n < 6; n++) { const s = d * (14 + n * 5.4), j = Math.max(0, Math.min(last, i + Math.round(s / 6))), [x, zz] = side(k * (e + 0.4), j), t = 0.42 + n * 0.1; wire.add(at(k * (12.2 + 2.8 * t), p.y + 5.4 + 8.6 * t), new THREE.Vector3(x, path[j].y - 0.2, zz), 0.13); }
    }
  }

  // --- 길 왼쪽 벽: 회색 블록 벽(위에 붉은 줄) → 교대 → 콘크리트 옹벽 ---
  const { block, abut, conc } = GANG_WALL, at = (s: number, l: number): P => { const q = route.offset(s - off, -l); return [q.x, q.z]; }, base = (s: number) => route.at(s - off).y - 0.6;
  const crest = (s: number) => (s >= abut[0] && s <= abut[1] ? Y - THICK + 0.05 : Math.max(base(s) + 1, height(...at(s, gangWall(s) + 2.1)) + 0.3));
  const run = (a: number, b: number, c: string, cap?: string) => {
    const n = Math.ceil((b - a) / 2), s = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), f = s.map((q) => at(q, gangWall(q))), r = s.map((q) => at(q, gangWall(q) + 0.45)), h = s.map(crest);
    wall(f, (i) => [base(s[i]), h[i] - (cap ? 0.42 : 0)], c); if (cap) wall(f, (i) => [h[i] - 0.42, h[i]], cap); wall(r, (i) => [base(s[i]), h[i]], c);
    for (let i = 1; i <= n; i++) tris([f[i - 1], f[i], r[i], f[i - 1], r[i], r[i - 1]].flatMap((q, k) => [q[0], [h[i - 1], h[i], h[i], h[i - 1], h[i], h[i - 1]][k], q[1]]), cap ?? c), tris([f[i - 1], r[i], f[i], f[i - 1], r[i - 1], r[i]].flatMap((q, k) => [q[0], [h[i - 1], h[i], h[i], h[i - 1], h[i - 1], h[i]][k], q[1]]), cap ?? c);
    for (const i of [0, n]) wall([f[i], r[i]], () => [base(s[i]), h[i]], c);
  };
  run(block[0], block[1], '#8d908f', '#6d3a34'); run(abut[0], abut[1], '#a5a196'); run(conc[0], conc[1], '#9b968a');
  mesh(merge(g), true); const lm = new THREE.MeshStandardMaterial({ color: CONC, roughness: 0.88, metalness: 0 }); add(leg.build(lm)); add(wire.build(new THREE.MeshStandardMaterial({ color: '#dcdcd6', roughness: 0.6, metalness: 0 }), false, true)); add(rail.build(new THREE.MeshStandardMaterial({ color: '#8f9698', roughness: 0.6, metalness: 0 }), false));
}
