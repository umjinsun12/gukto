import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { GATE_STONES, LOCK, type GatePt } from '../sections/hangang-gate';
import { BeamBatch, box, cyl, merge, T } from './geo';
import { weathered } from './weather';

/** 여러모꼴 안인지 */
export const within = (p: readonly GatePt[], x: number, z: number) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) on = !on; } return on; };
/** 한강갑문의 초록 유리 관제탑과 그 서쪽의 낮은 건물, 갑문을 두른 흰 울타리와 문, 태양광 가로등, 울타리 동쪽의 돌 비탈.
 *  자리와 크기는 참고 자료(2026-12), 벽과 층, 지붕의 모습은 2015-06 참고 자료에서 보았다. 탑의 높이는 참고 자료에서 잰 각도로 셈한 어림이다 */
export function gateLock(field: TerrainField, group: THREE.Group) {
  const Y = (x: number, z: number) => field.height(x, z) + 0.1, road = field.route.at(0).y, solid: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [];
  const put = (l: THREE.BufferGeometry[], m: THREE.Matrix4, ...g: THREE.BufferGeometry[]) => l.push(...g.map((q) => q.applyMatrix4(m)));
  { // 관제탑. 틀의 +z 가 남쪽 앞면
    const { x, z, w, d, turn } = LOCK.tower, y0 = road - 0.3, m = T(x, y0, z, (turn * Math.PI) / 180).multiply(T(0, 0, -d / 2)), H0 = 3.7, H1 = 21.2, GREEN = ['#6fa596', '#69a091', '#76ab9c'];
    put(solid, m, box(w - 4.4, H0 + 1.2, d - 4, '#8c4f3c', T(0, H0 / 2 - 0.6, 0)), box(w - 0.3, 0.5, d - 0.3, '#c3c7c5', T(0, H0 - 0.1, 0)));
    for (const a of [-1, 1]) for (const b of [-1, -0.34, 0.34, 1]) put(solid, m, cyl(0.42, 0.42, H0 + 1.4, 14, '#c9ccca', T(a * (w / 2 - 0.9), H0 / 2 - 0.7, b * (d / 2 - 0.9))));
    // 초록 유리벽: 0.9m 칸마다 세로 살, 위쪽 두 층은 짙은 창 띠
    const rows: [number, number, boolean][] = [[H0, 9.4, false], [9.4, 12.7, true], [12.7, 14.2, false], [14.2, 17.2, true], [17.2, H1, false]];
    for (const [a, b, win] of rows) for (const [L, D, ry, off] of [[w, d, 0, 0], [w, d, Math.PI, 1], [d, w, Math.PI / 2, 2], [d, w, -Math.PI / 2, 3]] as const) {
      const n = Math.round(L / 1.15), t = L / n; for (let i = 0; i < n; i++) { const u = -L / 2 + t * (i + 0.5), s = new THREE.Matrix4().makeRotationY(ry); put(glass, m, box(t - 0.07, b - a - 0.08, 0.1, win ? (i + off) % 3 ? '#3f6660' : '#4a736b' : GREEN[(i + off) % 3], T(u, (a + b) / 2, D / 2 - 0.05).premultiply(s))); }
      put(solid, m, box(L, 0.12, 0.16, '#9dbbb2', T(0, b, D / 2).premultiply(new THREE.Matrix4().makeRotationY(ry))));
      for (let i = 0; i <= n; i++) put(solid, m, box(0.07, b - a, 0.16, '#8fb0a6', T(-L / 2 + t * i, (a + b) / 2, D / 2).premultiply(new THREE.Matrix4().makeRotationY(ry))));
    }
    put(solid, m, box(w - 0.4, H1 - H0, d - 0.4, '#4d7a70', T(0, (H0 + H1) / 2, 0)));
    // 옆면의 층마다 내민 가는 차양
    for (let y = 5.6; y < H1; y += 1.9) for (const a of [-1, 1]) put(solid, m, box(0.8, 0.07, d - 1.6, '#a9b7b2', T(a * (w / 2 + 0.4), y, 0)));
    // 꼭대기: 짙은 유리의 관제실과 양쪽으로 내민 흰 지붕, 남쪽으로 기운 흰 판, 안테나 기둥
    put(solid, m, box(w - 1.2, 2.1, d - 1.6, '#39474a', T(0, H1 + 1.05, 0)), box(w - 1, 0.18, d - 1.4, '#c9d0cf', T(0, H1 + 0.1, 0)));
    for (const a of [-1, 1]) put(solid, m, box(w * 0.36, 1.7, d + 0.6, '#d9dcdb', T(a * w * 0.33, H1 + 2.7, 0, 0, 0, a * 0.05)), cyl(0.85, 0.85, d + 0.6, 12, '#d3d7d6', T(a * w * 0.505, H1 + 2.66, 0, 0, Math.PI / 2)));
    put(solid, m, box(w * 0.34, 0.5, d * 0.8, '#e6e8e7', T(0, H1 + 2.5, -1)), cyl(0.1, 0.22, 10.5, 8, '#cfd3d3', T(0.4, H1 + 7.6, 0)), cyl(1.5, 0.7, 0.5, 14, '#b9bfbf', T(0.4, H1 + 4.4, 0)), box(3.2, 0.12, 0.18, '#c4c9c9', T(0.4, H1 + 6.4, 0)), box(2.2, 0.12, 0.18, '#c4c9c9', T(0.7, H1 + 8.2, 0)));
  }
  for (const [x, z, w, d, turn, h, wall, roof] of LOCK.sheds) { const m = T(x, road - 0.4, z, (turn * Math.PI) / 180); put(solid, m, box(w, h + 1, d, wall, T(0, h / 2 - 0.5, 0)), box(w + 0.4, 0.22, d + 0.4, roof, T(0, h + 0.1, 0))); }
  // 흰 울타리: 2.4m 마다 기둥, 가로대 셋과 가는 세로 살
  const white = new BeamBatch(), V = (x: number, z: number, h: number) => new THREE.Vector3(x, Y(x, z) + h, z);
  for (const line of LOCK.fences) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.4)), P = (t: number): GatePt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n); white.add(V(...p, -0.3), V(...p, 1.9), 0.09); for (const h of [0.2, 1, 1.8]) white.add(V(...p, h), V(...q, h), 0.05); for (let e = 1; e < 8; e++) { const r = P((k + e / 8) / n); white.add(V(...r, 0.2), V(...r, 1.8), 0.022); } }
  }
  const f = white.build(new THREE.MeshStandardMaterial({ color: '#dfe1de', roughness: 0.6, metalness: 0.1 })); if (f) group.add(f);
  for (const [x, z, turn] of LOCK.lamps) put(solid, T(x, Y(x, z), z, (turn * Math.PI) / 180), cyl(0.09, 0.12, 5.7, 12, '#9ea3a4', T(0, 2.75, 0)), box(1.35, 0.06, 0.75, '#39424c', T(0.05, 5.8, 0, 0, 0, 0.42)), box(1.41, 0.04, 0.81, '#c9cdcd', T(0.05, 5.76, 0, 0, 0, 0.42)), box(1.1, 0.06, 0.08, '#a8adad', T(0.55, 4.95, 0)), box(0.5, 0.07, 0.2, '#c6caca', T(1.2, 4.94, 0)));
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; group.add(q); };
  add(merge(solid), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }), 0.35)); add(merge(glass), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.25 }));
  // 울타리 동쪽 비탈의 돌: 0.4~0.9m 짜리 잿빛 돌을 촘촘히 깐다
  const r = rng(913), xs = GATE_STONES.map((q) => q[0]), zs = GATE_STONES.map((q) => q[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), W = Math.max(...xs) - x0, D = Math.max(...zs) - z0, spots: GatePt[] = [];
  for (let i = 0; i < W * D * 2.4; i++) { const x = x0 + r() * W, z = z0 + r() * D; if (within(GATE_STONES, x, z)) spots.push([x, z]); }
  const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3 + p.getZ(i) * 7.7)); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals();
  const s = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, flatShading: true }), spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color();
  spots.forEach(([x, z], i) => { const k = 0.42 + r() * r() * 0.55; Q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.8, r() * 6.28, (r() - 0.5) * 0.8)); s.setMatrixAt(i, M.compose(new THREE.Vector3(x, field.height(x, z) + 0.02 + k * 0.15, z), Q, new THREE.Vector3(k, k * (0.7 + r() * 0.4), k))); s.setColorAt(i, C.setHSL(0.08 + r() * 0.05, 0.05 + r() * 0.06, 0.2 + r() * 0.2)); });
  s.computeBoundingSphere(); s.receiveShadow = true; group.add(s);
}
