import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { endAt, endLength, ENDS, sideTrack } from '../sections/namhangang-rail-ends';
import { BeamBatch, box, merge, resample, sweep, T, type Station } from './geo';
import { canvasTexture } from './textures';
import { gravel } from './namhangang-decks';
import { weathered } from './weather';

/** 비스듬히 자른 말굽꼴 터널 입구(2015-07 참고 자료와 2026-12 참고 자료): 발에서 꼭대기까지 11m 물러나고, 바깥 폭은 약 12m, 높이는 레일 위 약 8m(어림) */
const HOOD = { half: 5.3, up: 7.6, lean: 11, deep: 30, rim: 0.95 };
/** 아치의 점: t 0~1 이 왼발에서 꼭대기를 넘어 오른발까지. grow 만큼 바깥으로 넓힌다 */
const arch = (t: number, grow = 0): [number, number] => { const a = Math.PI * (1.12 - 1.24 * t), c = HOOD.up - HOOD.half; return [Math.cos(a) * (HOOD.half + grow), Math.max(-0.7, c + Math.sin(a) * (HOOD.half + grow))]; };

/** 남한강 0~22km 의 끊긴 철길 끝(sections/namhangang-rail-ends.ts)에서 선로 말고 필요한 것: 터널 입구, 침목, 곁선로, 연두 철망, 기계함 */
export function buildRailEnds(field: TerrainField, group: THREE.Group) {
  const r = field.route, std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, ...o });
  const solid: THREE.BufferGeometry[] = [], hood: THREE.BufferGeometry[] = [], lining: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], ties: THREE.BufferGeometry[] = [], beds: THREE.BufferGeometry[] = [], nets: THREE.BufferGeometry[] = [], posts = new BeamBatch(), rust = new BeamBatch();
  const surface = (rows: THREE.Vector3[][], into: THREE.BufferGeometry[]) => { const w = rows[0].length, pos = rows.flat().flatMap((p) => [p.x, p.y, p.z]), idx: number[] = []; for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); into.push(g); };
  ENDS.forEach((e, n) => {
    const L = endLength(n), c = endAt(n, L / 2); if (!r.nearest(c.x, c.z, 700)) return;
    const line = (u0: number, u1: number, v: number, step: number): Station[] => Array.from({ length: Math.max(2, Math.round((u1 - u0) / step) + 1) }, (_, i, l = Math.max(2, Math.round((u1 - u0) / step) + 1)) => endAt(n, u0 + ((u1 - u0) * i) / (l - 1), v));
    // 본선의 침목: 두 줄의 자리는 참고 자료의 두 선로와 같다
    for (const k of [0, 2] as const) { const own = resample(e.pair.map((q): [number, number] => [q[k], q[k + 1]]), 5); let s = 0; const path = own.map((p, i) => { s += i ? Math.hypot(p.x - own[i - 1].x, p.z - own[i - 1].z) : 0; return { ...p, y: endAt(n, Math.min(L, s)).y }; }).filter((_, i) => i * 5 > e.lead); ties.push(sweep(path, [[-1.25, 0.05], [1.25, 0.05]], 0.6)); }
    // 곁선로
    const side = sideTrack(n); if (side) { const path = resample(side.map((p): [number, number] => [p[0], p[1]]), 5).map((p) => { let y = side[0][2], d0 = 1e9; for (let i = 1; i < side.length; i++) { const [ax, az, ay] = side[i - 1], ex = side[i][0] - ax, ez = side[i][1] - az, k = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez))), d = Math.hypot(p.x - ax - ex * k, p.z - az - ez * k); if (d < d0) { d0 = d; y = ay + (side[i][2] - ay) * k; } } return { ...p, y }; });
      beds.push(sweep(path, [[-2.7, -0.6], [-1.5, 0], [1.5, 0], [2.7, -0.6]], 2.4)); ties.push(sweep(path, [[-1.25, 0.05], [1.25, 0.05]], 0.6)); for (let k = 0; k + 1 < path.length; k++) for (const u of [-0.72, 0.72]) { const q = (p: Station) => new THREE.Vector3(p.x - p.tz * u, p.y + 0.12, p.z + p.tx * u); rust.add(q(path[k]), q(path[k + 1]), 0.1, 0.16); } }
    // 연두 철망 울타리: 땅을 따라 선다
    for (const [u0, u1, v] of e.fences) { const p = line(u0, Math.min(u1, L), v, 2.5).filter((q) => { const h = r.nearest(q.x, q.z, 6); return !h || h.d > 3.4; }); const at = (q: Station) => field.height(q.x, q.z); for (let i = 0; i < p.length; i++) { const q = p[i], y = at(q); posts.add(new THREE.Vector3(q.x, y - 0.2, q.z), new THREE.Vector3(q.x, y + 1.85, q.z), 0.07); const o = p[i + 1]; if (!o || Math.hypot(o.x - q.x, o.z - q.z) > 4) continue; const z = at(o), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([q.x, y + 0.08, q.z, o.x, z + 0.08, o.z, o.x, z + 1.8, o.z, q.x, y + 1.8, q.z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2.5, 0, 2.5, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); nets.push(g); } }
    if (!e.mouth) return;
    const { at, to, strip, boxes } = e.mouth, y = e.level[e.level.length - 1][1], ry = Math.atan2(to[0], to[1]), P = (u: number, v: number, h: number) => new THREE.Vector3(at[0] + to[0] * u - to[1] * v, y + h, at[1] + to[1] * u + to[0] * v);
    // 자른 면은 발에서 꼭대기로 갈수록 뒤로 물러난다
    const back = (h: number) => Math.max(0, (h + 0.7) / (HOOD.up + 0.7)) * HOOD.lean, N = 28, T_ = Array.from({ length: N + 1 }, (_, i) => i / N);
    const inner = T_.map((t) => arch(t)), outer = T_.map((t) => arch(t, HOOD.rim)), front = (q: [number, number], d = 0) => P(back(q[1]) + d, q[0], q[1]);
    surface([outer.map((q) => front(q, -0.15)), inner.map((q) => front(q, 0.1))], hood); surface([outer.map((q) => P(HOOD.lean + 6, q[0], q[1])), outer.map((q) => front(q, -0.15))], hood);
    surface([inner.map((q) => front(q, 0.1)), inner.map((q) => P(HOOD.lean + 1, q[0], q[1])), inner.map((q) => P(HOOD.deep, q[0], q[1]))], lining);
    // 땅이 솟기 전(입구에서 4.6m 안)에 어둠을 세운다. 꼭대기 쪽은 비스듬히 자른 면 뒤로 물린다
    { const end = [P(4.6, 0, 2.5), ...inner.map((q) => P(Math.max(4.6, back(q[1]) + 0.3), q[0], q[1]))], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(end.flatMap((p) => [p.x, p.y, p.z]), 3)); g.setIndex(Array.from({ length: N }, (_, i) => [0, i + 1, i + 2]).flat()); g.computeVertexNormals(); dark.push(g); }
    // 아치 위를 두르는 낮은 철망과, 비탈을 오르는 흰 콘크리트 띠
    for (let i = 4; i < N - 3; i++) { const a = front(outer[i], 0.5), b = front(outer[i + 1], 0.5); for (const h of [0.1, 0.6, 1.1]) posts.add(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.05); posts.add(a, a.clone().setY(a.y + 1.15), 0.06); }
    { const p = Array.from({ length: 8 }, (_, i): Station => { const q = P(-3 + i * 2.2, strip * (HOOD.half + 2.6 + i * 0.12), 0); return { x: q.x, y: Math.max(field.height(q.x, q.z), y - 0.4) + 0.3, z: q.z, tx: to[0], tz: to[1] }; }); solid.push(...p.slice(0, -1).map((a, i) => { const b = p[i + 1], m = Math.max(a.y, b.y); return box(1.1, 1.4, 2.3, '#d3d1ca', T((a.x + b.x) / 2, m - 0.62, (a.z + b.z) / 2, ry)); })); }
    for (const [d, v] of boxes) { const q = P(-d, v, 0); solid.push(box(1.1, 1.5, 2.3, '#a9b5ab', T(q.x, y + 0.45, q.z, ry)), box(1.25, 0.1, 2.45, '#c3cac3', T(q.x, y + 1.24, q.z, ry)), box(1.3, 0.35, 2.6, '#a8a59c', T(q.x, y - 0.42, q.z, ry))); }
  });
  const add = (l: THREE.BufferGeometry[], m: THREE.Material, cast = true) => { if (!l.length) return; const o = new THREE.Mesh(merge(l), m); o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  add(solid, weathered(std({ vertexColors: true }))); add(hood, weathered(std({ color: '#b9b5aa', side: THREE.DoubleSide }), 0.9));
  add(lining, std({ color: '#3b3a37', side: THREE.DoubleSide }), false);
  if (dark.length) group.add(new THREE.Mesh(merge(dark), new THREE.MeshBasicMaterial({ color: '#0d0d0c', side: THREE.DoubleSide })));
  for (const g of beds) { const u = g.attributes.uv; for (let q = 0; q < u.count; q++) u.setX(q, [0, 0.46, 1.71, 2.16][q % 4]); } add(beds, std({ map: gravel(23, [118, 108, 94]) }), false);
  if (ties.length) { const map = canvasTexture(64, 64, (c) => { c.fillStyle = '#857867'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.fillStyle = (i * 7919) % 97 > 48 ? 'rgba(178,168,150,0.45)' : 'rgba(78,66,54,0.45)'; c.fillRect((i * 37) % 64, (i * 53) % 64, 3, 3); } c.fillStyle = '#aaa598'; c.fillRect(0, 18, 64, 26); }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; add(ties, std({ map }), false); }
  if (nets.length) { const map = canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#8fbf4d'; c.lineWidth = 5; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 32); c.lineTo(128, i * 32); c.stroke(); } c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, 128); c.stroke(); } }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; add(nets, std({ map, alphaTest: 0.12, alphaToCoverage: true, side: THREE.DoubleSide }), false); }
  group.add(posts.build(std({ color: '#86b548', roughness: 0.7 }), false), rust.build(std({ color: '#6b5344' }), false));
}
