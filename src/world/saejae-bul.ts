import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BUL, BUL_ISLE, BUL_KERB, BUL_TRACKS, type BulPt } from '../sections/saejae.bul';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 문경불정역 앞: 녹슨 철길 두 줄과 침목, 승강장, 마당 길의 턱, 주차 줄, 나무 정자, 석등, 파란 고리가 달린 가로등.
 *  자리는 참고 자료, 모양은 2021-02 참고 자료. 높이는 어림이고 글자는 넣지 않는다. 역에 서 있던 열차는 최근 참고 자료에서 보이지 않아 넣지 않았다 */
export function buildBul(field: TerrainField, land?: (x: number, z: number) => number | undefined) {
  const group = new THREE.Group(), near = field.route.nearest(BUL.booth[0], BUL.booth[1], 40); if (!near) return group;
  const O = new THREE.Vector3(BUL.booth[0], field.height(...BUL.booth), BUL.booth[1]), r = rng(6720); group.position.copy(O);
  const Y = (x: number, z: number) => { const h = field.height(x, z); return Math.max(h, land?.(x, z) ?? h) - O.y; }, V = (x: number, z: number, up = 0) => new THREE.Vector3(x - O.x, Y(x, z) + up, z - O.z);
  const walk = (p: readonly BulPt[], step: number, f: (x: number, z: number, u: number, v: number) => void) => { let left = 0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L; for (; left < L; left += step) f(a[0] + u * left, a[1] + v * left, u, v); left -= L; } };
  const batch = () => new BeamBatch(), steel = batch(), ties = batch(), pale = batch(), kerb = batch(), paint = batch(), stop = batch();
  for (const line of BUL_TRACKS) {
    const c = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), q = c.getSpacedPoints(Math.ceil(c.getLength() / 2)).map((p): BulPt => [p.x, p.z]);
    walk(q, 0.66, (x, z, u, v) => { const w = 1.2 + r() * 0.1, y = 0.1 + r() * 0.02; (r() < 0.7 ? ties : pale).add(V(x - v * w, z + u * w, y), V(x + v * w, z - u * w, y), 0.22, 0.12); });
    for (const e of [-0.72, 0.72]) { const t = q.map((p, i): BulPt => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / L) * e, p[1] + ((b[0] - a[0]) / L) * e]; }); for (let i = 1; i < t.length; i++) { steel.add(V(...t[i - 1], 0.24), V(...t[i], 0.24), 0.07, 0.13); steel.add(V(...t[i - 1], 0.175), V(...t[i], 0.175), 0.13, 0.03); } }
  }
  for (const line of [BUL_KERB, [...BUL_ISLE, BUL_ISLE[0]]]) { const q: BulPt[] = []; walk(line, 2, (x, z) => q.push([x, z])); q.push(line[line.length - 1]); for (let i = 1; i < q.length; i++) kerb.add(V(...q[i - 1], 0.13), V(...q[i], 0.13), 0.18, 0.26); }
  // 북쪽 주차 줄과 바퀴 멈춤턱
  walk(BUL.stalls, 2.6, (x, z, u, v) => { const [n, m] = [v, -u], s = n < 0 ? 1 : -1; const a = V(x + n * s * 0.6, z + m * s * 0.6, 0.1), b = V(x + n * s * 5, z + m * s * 5, 0.1); paint.add(a, b, 0.1, 0.02); stop.add(V(x + n * s * 0.9 + u * 0.5, z + m * s * 0.9 + v * 0.5, 0.14), V(x + n * s * 0.9 + u * 2.1, z + m * s * 0.9 + v * 2.1, 0.14), 0.14, 0.12); });
  const bits: THREE.BufferGeometry[] = [], put = (m: THREE.Matrix4, ...g: THREE.BufferGeometry[]) => bits.push(...g.map((q) => q.applyMatrix4(m)));
  { // 나무 정자: 기둥 네 쌍, 긴 보, 촘촘한 서까래, 마주 보는 긴 의자
    const [a, b] = BUL.arbor, L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = T((a[0] + b[0]) / 2 - O.x, Y((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.08, (a[1] + b[1]) / 2 - O.z, -Math.atan2(b[1] - a[1], b[0] - a[0])), W = '#8a6a34', D = '#6d5128';
    for (let i = 0; i < 4; i++) for (const z of [-0.95, 0.95]) put(m, box(0.17, 2.5, 0.17, W, T((i / 3 - 0.5) * (L - 0.7), 1.25, z)), box(0.3, 0.12, 0.3, '#9b9a94', T((i / 3 - 0.5) * (L - 0.7), 0.06, z)));
    for (const z of [-0.95, 0.95]) put(m, box(L + 0.6, 0.2, 0.12, W, T(0, 2.58, z)), box(L - 1, 0.06, 0.4, '#5f4c35', T(0, 0.45, z * 0.75)), ...[-0.4, 0, 0.4].map((k) => box(0.08, 0.45, 0.34, '#33363a', T(k * (L - 1.4), 0.22, z * 0.75))));
    const n = Math.round(L / 0.3); for (let i = 0; i <= n; i++) put(m, box(0.08, 0.15, 2.9, i % 2 ? W : D, T((i / n - 0.5) * (L + 0.4), 2.75, 0)));
  }
  { // 석등: 넓은 돌 받침 위에 네모 기둥과 지붕돌
    const m = T(BUL.lantern[0] - O.x, Y(...BUL.lantern) + 0.05, BUL.lantern[1] - O.z, 0.49), G = '#b9b8b0', oct = (a: number, b: number, h: number, y: number, c = G) => cyl(a, b, h, 8, c, T(0, y, 0));
    put(m, box(4.4, 0.4, 3.4, '#96988f', T(0, 0.12, 0)), oct(0.62, 0.75, 0.3, 0.35), oct(0.36, 0.5, 0.18, 0.58), oct(0.2, 0.24, 0.5, 0.9), oct(0.5, 0.3, 0.2, 1.24), box(0.46, 0.46, 0.46, '#aaa9a1', T(0, 1.55, 0)), ...[0, Math.PI / 2].map((q) => box(0.2, 0.26, 0.48, '#3b3c3a', T(0, 1.55, 0, q))), oct(0.3, 0.78, 0.26, 1.9), oct(0.08, 0.2, 0.28, 2.15));
  }
  { // 승강장: 두 색 블록을 엇갈려 깐 낮은 대
    const [a, b] = BUL.platform, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.1), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, ry = Math.atan2(u, v);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) * L) / n, x = a[0] + u * t, z = a[1] + v * t, m = T(x - O.x, Y(x, z), z - O.z, ry); put(m, box(3, 0.6, L / n + 0.01, '#8d8b84', T(0, 0.28, 0)), ...[-1, 0, 1].map((k) => box(1, 0.03, L / n + 0.01, (i + k) % 2 ? '#a8705c' : '#c9b9a4', T(k, 0.59, 0)))); }
  }
  { // 가로등: 휜 팔과 파란 고리
    const [x, z] = BUL.lamp, m = T(x - O.x, Y(x, z), z - O.z, 0.49), ring = new THREE.TorusGeometry(0.42, 0.09, 8, 24); put(m, cyl(0.08, 0.13, 7.4, 10, '#6f777b', T(0, 3.7, 0)), tint(ring, '#2456a8', T(0.2, 5.9, 0)), box(2.4, 0.08, 0.08, '#9aa3a7', T(1.1, 7.45, 0, 0, 0, 0.12)), box(0.7, 0.1, 0.24, '#5c6468', T(2.4, 7.62, 0, 0, 0, 0.12)));
  }
  const matte = (color: string, rough = 0.9) => weathered(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }), 0.6);
  for (const [b, c, q] of [[steel, '#5a4436', 0.6], [ties, '#4e443a', 0.95], [pale, '#857b6d', 0.95], [kerb, '#8b8c87', 0.9], [paint, '#cfcec6', 0.9], [stop, '#2b2c2c', 0.9]] as const) { const m = b.build(matte(c, q), b !== paint); if (m) group.add(m); }
  const m = new THREE.Mesh(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), 0.5)); m.castShadow = m.receiveShadow = true; group.add(m);
  return group;
}
