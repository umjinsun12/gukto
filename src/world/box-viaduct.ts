import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { BoxDeck } from '../sections/types';
import { BeamBatch, box, merge, sweep, T, tint, type Station } from './geo';
import { weathered } from './weather';

type P2 = [number, number];
const DEEP = 2.8;
/** 상자꼴 콘크리트 상판과 모서리를 깎은 네모 기둥, 기둥 머리의 검은 점검 발판(등선교·의암교). 모양은 2015년 8월 참고 자료.
 *  상판 높이와 상자 두께는 참고 자료에서 푼 어림이다. sOf 는 상판 자리마다의 노선 거리(없으면 null) */
export function buildBoxDeck(field: TerrainField, def: BoxDeck, path: Station[], w: number, sOf: (number | null)[], add: (o: THREE.Object3D) => void) {
  const e = w / 2, n = path.length, tone = (c: string) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: c }), 0.7, 0, true), mats = { ribs: tone('#94948b'), box: tone('#a49b82'), pier: weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: '#b2ada0' }), 0.75, 0, true), steel: new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color: '#3b3f42' }), zinc: new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#8b9294' }) };
  // 위에 5cm 띄워 깐 포장과 멀리서 겹쳐 깨지지 않게 상판을 조금 뒤로 그린다
  for (const m of [mats.ribs, mats.box]) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 24 });
  const put = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; add(o); };
  const at = (i: number): Station => { const k = Math.max(0, Math.min(n - 2, Math.floor(i))), t = i - k, a = path[k], b = path[k + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: a.tx, tz: a.tz }; }, V = (p: Station, u: number, y: number, s = 0) => new THREE.Vector3(p.x - p.tz * u + p.tx * s, p.y + y, p.z + p.tx * u + p.tz * s);
  const ribbed = (i: number) => { const s = sOf[Math.min(n - 1, Math.round(i))]; return s !== null && !!def.ribs?.some(([a, b]) => s >= a && s < b); };
  const step = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z), rail = new BeamBatch(), rung = new BeamBatch(), lamp = new BeamBatch();

  // --- 상판. 날개 밑에 갈비살이 받치는 토막과 매끈한 토막이 번갈아 있다. 화면 밖을 덜 그리게 약 200m 씩 나눈다 ---
  for (let a = 0; a < n - 1;) {
    let b = a + 1; const r = ribbed(a); while (b < n - 1 && ribbed(b) === r && b - a < 25) b++;
    const part = path.slice(a, b + 1), t = r ? 2.15 : 2.75, d = r ? 1.95 : 2.05, sec: P2[] = [[-e, 0], [e, 0], [e, -0.3], [t, r ? -0.42 : -0.62], [d, -DEEP], [-d, -DEEP], [-t, r ? -0.42 : -0.62], [-e, -0.3]]; put(sweep(part, sec, 1, true), r ? mats.ribs : mats.box);
    if (r) { const pos: number[] = []; for (let k = a + 0.15; k < b; k += 2.5 / step) { const p = at(k); for (const g of [-1, 1]) { const q = [-0.12, 0.12].map((s) => [V(p, g * (e - 0.12), -0.3, s), V(p, g * (t - 0.05), -0.42, s), V(p, g * (t - 0.08), -1.25, s), V(p, g * (e - 0.12), -0.42, s)]), [A, B] = q; for (const f of [[A[0], A[1], A[2]], [A[0], A[2], A[3]], [B[0], B[2], B[1]], [B[0], B[3], B[2]], [A[3], A[2], B[2]], [A[3], B[2], B[3]]]) for (const v of g > 0 ? f : [f[0], f[2], f[1]]) pos.push(v.x, v.y, v.z); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); put(g, mats.ribs); }
    a = b;
  }
  // 물 쪽 날개 밑을 따라 매단 배수관, 난간벽 위의 쇠 난간, 물 쪽 가로등
  const ring: P2[] = [0, 1, 2, 3, 4].map((k) => [2.75 + 0.42 + Math.cos(k * 1.2566) * 0.16, -1.05 + Math.sin(k * 1.2566) * 0.16]); if (def.pipe) put(sweep(path, ring, 1, true), mats.zinc);
  for (const g of [-1, 1]) for (let i = 0; i < n - 1; i++) { rail.add(V(path[i], g * (e - 0.2), 1.28), V(path[i + 1], g * (e - 0.2), 1.28), 0.1); for (const k of g > 0 ? [0, 1 / 3, 2 / 3] : [0]) { const p = at(i + k); rail.add(V(p, g * (e - 0.2), 0.9), V(p, g * (e - 0.2), 1.28), 0.08); } }
  if (def.lamps) for (let i = 2; i < n - 1; i += def.lamps / step) { const p = at(i); lamp.add(V(p, e - 0.2, 0.9), V(p, e - 0.2, 9), 0.15); lamp.add(V(p, e - 0.2, 9), V(p, e - 2.4, 9.4), 0.1); lamp.add(V(p, e - 2.3, 9.36), V(p, e - 3, 9.5), 0.28, 0.12); }

  // --- 기둥 ---
  const spots: { x: number; z: number; p: Station }[] = [], [A, B] = def.pier;
  for (const s of def.at ?? []) { let k = -1; for (let i = 0; i < n - 1; i++) { const a = sOf[i], b = sOf[i + 1]; if (a !== null && b !== null && a !== b && (s - a) * (s - b) <= 0) { k = i + (s - a) / (b - a); break; } } if (k >= 0) { const p = at(k); spots.push({ x: p.x, z: p.z, p }); } }
  for (const [x, z] of def.near ?? []) { let k = 0, d = 1e9; for (let i = 0; i < n - 1; i += 0.1) { const p = at(i), q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; k = i; } } if (d > 5.5) continue; spots.push({ x, z, p: at(k) }); for (const g of [-1, 1]) for (let i = k + (g * def.gap!) / step; i > 1 && i < n - 2; i += (g * def.gap!) / step) { const p = at(i); spots.push({ x: p.x, z: p.z, p }); } }
  const piers: THREE.BufferGeometry[] = [];
  for (const { x, z, p } of spots) {
    const r = field.route.nearest(x, z, 4), g0 = field.height(x, z), top = p.y - DEEP - 0.3, low = Math.min(g0, field.natural(x, z), field.water + 8) - 5, a = A / 2, b = B / 2, c = 0.42, ry = Math.atan2(p.tx, p.tz); if (r || top - g0 < 2.5) continue; // 기둥은 포장에 닿지 않는다
    const poly: P2[] = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], pos: number[] = [], q = (u: P2, y: number) => pos.push(x - p.tz * u[0] + p.tx * u[1], y, z + p.tx * u[0] + p.tz * u[1]);
    poly.forEach((u, i) => { const v = poly[(i + 1) % 8]; q(u, low); q(v, top); q(u, top); q(u, low); q(v, low); q(v, top); if (i > 1) { q(poly[0], top); q(poly[i - 1], top); q(u, top); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); piers.push(tint(g, '#ffffff'));
    piers.push(box(A * 0.9, 0.34, B * 0.62, '#8a877e', T(x, top + 0.15, z, ry)));
    // 머리를 두른 점검 발판: 바닥 테, 세 줄 난간, 밑에서 받치는 빗살, 뭍 쪽 상판 끝으로 오르는 사다리
    const h: Station = { ...p, x, z, y: top }, U = a + 0.95, S = b + 0.95, corner: P2[] = [[-U, -S], [U, -S], [U, S], [-U, S]];
    corner.forEach((u, i) => { const v = corner[(i + 1) % 4]; for (const y of [-0.45, 0.1, 0.62]) rung.add(V(h, u[0], y, u[1]), V(h, v[0], y, v[1]), y < 0 ? 0.13 : 0.06); const m = i % 2 ? 3 : 4; for (let k = 0; k < m; k++) { const t = k / m, X = u[0] + (v[0] - u[0]) * t, Z = u[1] + (v[1] - u[1]) * t; rung.add(V(h, X, -0.45, Z), V(h, X, 0.62, Z), 0.06); rung.add(V(h, X, -0.45, Z), V(h, Math.max(-a, Math.min(a, X)), -1.1, Math.max(-b, Math.min(b, Z))), 0.08); } });
    for (const s of [-0.35, 0.35]) rung.add(V(h, -U, -0.4, s), V(h, -e + 0.1, DEEP - 0.1, s), 0.09); for (let k = 0; k < 9; k++) { const t = k / 9, X = -U + (U - e + 0.1) * t, Y = -0.4 + (DEEP + 0.3) * t; rung.add(V(h, X, Y, -0.35), V(h, X, Y, 0.35), 0.05); }
    if (def.drains) { const o = (a + 0.13) * (p.tx > 0 ? 1 : -1); for (const s of [-0.35, 0.45]) piers.push(box(0.2, top - g0 + 1, 0.2, '#7f8683', T(x - p.tz * o + p.tx * s, (top + g0 - 1) / 2, z + p.tx * o + p.tz * s, ry))); }
  }
  if (piers.length) { mats.pier.vertexColors = true; put(merge(piers.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), mats.pier); add(rung.build(mats.steel, false, true)); }
  add(rail.build(mats.zinc, false, true)); if (def.lamps) add(lamp.build(mats.zinc, false));
}
