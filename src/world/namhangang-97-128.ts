import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { box, merge, sweep, T, type Station } from './geo';
import { vines } from './namhangang-48-97';
import { weathered } from './weather';

/** 97~128km 의 세울 것(자리는 sections/namhangang-97-128.ts). 모양은 2026년 10월 참고 자료, 크기는 어림이다 */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color, ...o });

/** 123.49~123.76km 찻길과 자전거길 사이: 주황 봉마다 밑에 놓인 노랑과 검정 멈춤 턱 */
export function stop123(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 123600, L: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 138; i++) { const s = base + 123481.3 + i * 2.05, q = R.offset(s, -0.62), M = T(q.x, q.y, q.z, Math.atan2(-q.tx, -q.tz)), c = i % 2 ? '#c99a1c' : '#2b2b2a'; L.push(...[box(0.2, 0.13, 1.25, c, T(0, 0.065, 0)), box(0.12, 0.05, 1.15, c, T(0, 0.15, 0))].map((k) => k.applyMatrix4(M))); }
  const m = new THREE.Mesh(merge(L), weathered(std('#ffffff', { vertexColors: true }), 0.6)); m.castShadow = m.receiveShadow = true; g.add(m);
}

/** 100.5km 논길 오른쪽의 콘크리트 물길: 양쪽 턱과 어두운 바닥 */
export function ditch100(field: TerrainField, g: THREE.Group, at: number) {
  const R = field.route, base = at - 100520, S: Station[] = []; for (let s = 100504; s <= 100532; s += 2) { const q = R.offset(base + s, R.edge(base + s)[1] + 0.75); S.push({ x: q.x, y: Math.max(field.height(q.x, q.z), q.y - 0.3) + 0.04, z: q.z, tx: q.tx, tz: q.tz }); }
  const add = (p: [number, number][], m: THREE.Material) => { const o = new THREE.Mesh(sweep(S, p, 1), m); o.castShadow = o.receiveShadow = true; g.add(o); };
  const lip = weathered(std('#9b978b', { side: THREE.DoubleSide }), 0.7);
  for (const e of [-1, 1]) add(([[-0.07, -0.4], [-0.07, 0.12], [0.07, 0.12], [0.07, -0.4]] as [number, number][]).map(([a, b]) => [a + e * 0.32, b]), lip);
  add([[-0.26, 0.01], [0.26, 0.01]], std('#34362f', { side: THREE.DoubleSide }));
}

/** 120.5km 오른쪽 철판 담을 넘은 덩굴 */
export function vine120(field: TerrainField, g: THREE.Group, at: number) {
  const base = at - 120520, y = (s: number) => { const q = field.route.offset(s, 4.2); return field.height(q.x, q.z) + 0.15; };
  vines(field, g, base + 120490, base + 120503, 4.1, y, 2.3, 33); vines(field, g, base + 120507, base + 120518, 4.1, y, 2.3, 121); vines(field, g, base + 120523, base + 120534, 4.1, y, 2.3, 57);
}
