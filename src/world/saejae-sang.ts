import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { SANG } from '../sections/saejae.sang';
import { box, cyl, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 상주상풍교 인증센터 옆 쉼터: 널마루와 낮은 난간, 흰 막 그늘막, 골진 회색 창고. 자리와 크기는 참고 자료, 높이와 기둥은 어림이다 */
export function buildSang(field: TerrainField) {
  const group = new THREE.Group(), end = field.route.at(field.route.length); if (Math.hypot(end.x - 16566, end.z - 26775) > 30) return group;
  const P = SANG.deck, cx = (P[0][0] + P[2][0]) / 2, cz = (P[0][1] + P[2][1]) / 2, ry = -Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), W = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), L = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]), y = Math.max(...P.map(([x, z]) => field.height(x, z))) + 0.16;
  group.position.set(cx, y, cz); const bits: THREE.BufferGeometry[] = [], put = (m: THREE.Matrix4, ...g: THREE.BufferGeometry[]) => bits.push(...g.map((q) => q.applyMatrix4(m)));
  { const m = T(0, 0, 0, ry), n = Math.round(L / 0.16); put(m, box(W - 0.04, 0.5, L - 0.04, '#3c3a38', T(0, -0.29, 0)));
    for (let i = 0; i < n; i++) put(m, box(W, 0.035, L / n - 0.012, ['#6b6661', '#736d67', '#645f5b', '#6f6a66'][(i * 7) % 4], T(0, -0.0175, ((i + 0.5) / n - 0.5) * L)));
    const post = (x: number, z: number) => put(m, box(0.09, 1.05, 0.09, '#5a4a3e', T(x, 0.5, z))), rail = (x: number, z: number, w: number, d: number) => { for (const h of [0.45, 0.98]) put(m, box(w, 0.07, d, '#66554a', T(x, h, z))); };
    for (let i = 0; i <= 6; i++) post(W / 2 - 0.08, ((i / 6) - 0.5) * (L - 0.2)); rail(W / 2 - 0.08, 0, 0.05, L - 0.2); for (let i = 0; i <= 3; i++) post((i / 3 - 0.5) * (W - 0.2), L / 2 - 0.08); rail(0, L / 2 - 0.08, W - 0.2, 0.05);
    for (const z of [-1.6, 1.6]) put(m, box(1.8, 0.06, 0.8, '#7b6a58', T(0.6, 0.72, z)), box(0.12, 0.7, 0.6, '#54483d', T(0, 0.35, z)), box(0.12, 0.7, 0.6, '#54483d', T(1.2, 0.35, z)), ...[-0.75, 0.75].map((d) => box(1.8, 0.06, 0.3, '#7b6a58', T(0.6, 0.44, z + d))), ...[-0.75, 0.75].map((d) => box(1.5, 0.4, 0.06, '#54483d', T(0.6, 0.22, z + d)))); }
  const cloth: THREE.BufferGeometry[] = [];
  { const [x, z, a, b, deg] = SANG.shade, h = field.height(x, z) + 0.02 - y, m = T(x - cx, h, z - cz, (-deg * Math.PI) / 180), N = 16, M = 10;
    // 네 귀가 둥근 막. 가운데가 조금 솟는다
    const at = (i: number, k: number): [number, number, number] => { const u = (i / N) * 2 - 1, v = (k / M) * 2 - 1, e = Math.pow(Math.abs(u), 6) * Math.pow(Math.abs(v), 6); return [(u * a * (1 - 0.13 * e)) / 2, 3.1 - 0.45 * u * u - 0.25 * v * v, (v * b * (1 - 0.24 * e)) / 2]; };
    for (const s of [0, 1]) { const pos: number[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const [p, q, r, t] = [at(i, k), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1)]; for (const c of s ? [p, q, r, q, t, r] : [p, r, q, q, r, t]) pos.push(c[0], c[1] - s * 0.03, c[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); cloth.push(tint(g, s ? '#d2d3d0' : '#eeefec', m)); }
    for (const i of [-1, 0, 1]) for (const k of [-1, 1]) put(m, cyl(0.05, 0.06, 2.55, 10, '#b9bcbd', T(i * a * 0.42, 1.27, k * b * 0.4))); }
  { const [x, z, a, b, deg] = SANG.shed, m = T(x - cx, field.height(x, z) - y, z - cz, (-deg * Math.PI) / 180); put(m, box(a, 2.5, b, '#a9adad', T(0, 1.2, 0)), box(a + 0.16, 0.08, b + 0.16, '#9a9e9f', T(0, 2.5, 0)), box(0.9, 1.95, 0.04, '#83888a', T(-a / 2 - 0.0, 1, 0.4, Math.PI / 2)));
    for (let i = 0; i < 9; i++) put(m, box(a + 0.18, 0.05, 0.16, '#c3c6c5', T(0, 2.56, ((i + 0.5) / 9 - 0.5) * b))); for (let i = 0; i < 14; i++) for (const e of [-1, 1]) put(m, box(0.03, 2.4, 0.09, '#b6baba', T(e * (a / 2 + 0.01), 1.2, ((i + 0.5) / 14 - 0.5) * b))); }
  const add = (g: THREE.BufferGeometry[], m: THREE.Material) => { const q = new THREE.Mesh(merge(g), m); q.castShadow = q.receiveShadow = true; group.add(q); };
  add(bits, weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 0.5)); add(cloth, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }));
  return group;
}
