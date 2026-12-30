import * as THREE from 'three';
import { box, cyl, T, tint } from './geo';
type G = THREE.BufferGeometry;

/** 동작대교 남단(20.60km 왼쪽)의 전망 카페 탑과 그 옆의 작은 쉼터. x 는 길 오른쪽, z 는 뒤쪽이다.
 *  바닥꼴은 참고 자료(2026-12-27 에 봄, 한 화소 12.5cm)에서, 높이(유리 층 밑 20.8m, 처마 29.5m)와 계단 칸은 71번 자료의 화소로 쟀다.
 *  참고 자료에 안 보이는 강 쪽 면은 어림이다. 상호는 넣지 않았다 */
type Oval = { x: number; z: number; a: number; b: number };
const N = 48;
/** 타원 기둥의 옆면. rows 는 [높이, 배율], from~to 는 둘레의 일부(0~1) */
const wall = (o: Oval, rows: [number, number][], c: string, from = 0, to = 1): G => {
  const pos: number[] = [], idx: number[] = [], n = Math.max(2, Math.round(N * (to - from)));
  rows.forEach(([y, k], j) => { for (let i = 0; i <= n; i++) { const w = (from + ((to - from) * i) / n) * Math.PI * 2; pos.push(o.x + Math.cos(w) * o.a * k, y, o.z + Math.sin(w) * o.b * k); if (j && i) { const p = (j - 1) * (n + 1) + i - 1, q = p + n + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return tint(g.toNonIndexed(), c);
};
/** 타원 판: 윗면, 아랫면, 옆면 */
const slab = (o: Oval, y0: number, y1: number, k0: number, k1: number, c: string): G[] => [wall(o, [[y0, 0.001], [y0, k0]], c), wall(o, [[y0, k0], [y1, k1]], c), wall(o, [[y1, k1], [y1, 0.001]], c)];
export function viewTower(): G[] {
  const A: Oval = { x: -2, z: 2.2, a: 4.1, b: 3 }, S: Oval = { x: 4.2, z: -4, a: 3.7, b: 4 }, E: Oval = { x: -0.4, z: 0.4, a: 7.4, b: 5.6 }, F: Oval = { x: 3.6, z: -4.4, a: 4.7, b: 5.2 }, WHITE = '#e9e8e2', TAN = '#b8925a', g: G[] = [];
  // 흰 타원 기둥, 아래 문, 중간의 작은 발코니
  g.push(wall(A, [[-1, 1], [21, 1]], WHITE), box(1.7, 2.2, 0.2, '#8d9190', T(-0.6, 1.1, 5.1)), box(4.6, 0.18, 1.3, '#c9cbc8', T(1.5, 9.1, 5)), box(4.6, 0.06, 0.06, '#aeb2b1', T(1.5, 10.2, 5.6)), box(1.3, 1.5, 1, '#d5d8d6', T(-0.6, 9.9, 5)));
  for (let i = 0; i < 8; i++) g.push(box(0.05, 1.1, 0.05, '#aeb2b1', T(-0.7 + i * 0.63, 9.65, 5.6)));
  // 계단 탑: 층마다 두른 흰 난간벽, 가운데 심, 갈색 살창 두 줄
  g.push(cyl(1.1, 1.1, 21, 20, '#b4b3ad', T(S.x, 10.5, S.z)));
  for (let f = 0; f < 5; f++) { const y = 3.7 + f * 3.95; g.push(...slab(S, y - 0.2, y, 0.97, 0.97, '#cfcec8'), wall(S, [[y - 0.25, 1], [y + 1.35, 1]], WHITE), wall(S, [[y + 1.35, 1], [y + 1.35, 0.95]], WHITE), wall(S, [[y + 1.35, 0.95], [y, 0.95]], '#cfcec8')); }
  for (const w of [0.27, 0.02]) { const p = (w * 2 - 0.06) * Math.PI, e = 14; for (let i = 0; i < e; i++) { const q = p + (i / e) * 0.62; g.push(box(0.1, 20.4, 0.16, TAN, T(S.x + Math.cos(q) * (S.a + 0.12), 10.4, S.z + Math.sin(q) * (S.b + 0.12), -q))); } }
  for (const w of [0.12, 0.4, 0.62, 0.84]) g.push(box(0.5, 21, 0.5, '#d9d8d2', T(S.x + Math.cos(w * 6.283) * S.a * 0.93, 10.4, S.z + Math.sin(w * 6.283) * S.b * 0.93)));
  for (let i = 0; i < 6; i++) g.push(box(2.6, 0.17, 0.32, '#aaa9a3', T(3, 0.1 + i * 0.17, 1.9 - i * 0.32)));
  // 두 기둥을 잇는 보와 유리 층의 밑판
  g.push(box(9.6, 1.5, 2.2, WHITE, T(0.6, 19.9, 1.4, -0.35)));
  for (const o of [E, F]) g.push(...slab(o, 20.8, 21.4, 0.86, 0.93, WHITE), wall(o, [[21.4, 0.9], [25, 0.955]], '#3c5563'), wall(o, [[25, 0.965], [25.22, 0.97]], '#cdd3d5'), wall(o, [[25.22, 0.955], [28.8, 1.01]], '#34495a'));
  for (const o of [E, F]) for (let i = 0; i < 30; i++) { const w = (i / 30) * Math.PI * 2, k = 0.96, x = o.x + Math.cos(w) * o.a * k, z = o.z + Math.sin(w) * o.b * k; const u = o === E ? F : E; if (((x - u.x) / u.a) ** 2 + ((z - u.z) / u.b) ** 2 < 0.8) continue; g.push(box(0.09, 7.4, 0.12, '#aab4b9', T(x, 25.1, z, -w, 0, -0.085))); }
  // 큰 타원은 골진 회색 지붕, 뒤의 작은 타원은 난간을 두른 초록 바닥
  g.push(...slab(E, 28.8, 29.6, 1.03, 1.0, '#c9ccca'), wall(E, [[29.6, 0.97], [30.1, 0.5], [30.25, 0.001]], '#8f9698'), wall(F, [[28.8, 0.99], [29.5, 0.99], [29.5, 0.92], [28.6, 0.92], [28.6, 0.001]], '#c3c7c5'), wall(F, [[28.63, 0.9], [28.63, 0.001]], '#66786a'));
  return g.map((q) => (q.index ? q.toNonIndexed() : q));
}
/** 네 기둥 위에 살구빛 지붕을 얹은 쉼터와 짙은 나무 바닥. 기둥 넷은 71번 자료, 지붕은 참고 자료, 지붕 높이는 어림이다 */
export const padShelter = (): G[] => [
  box(11, 0.22, 7.4, '#a9a69f', T(0, 0.08, 0)), box(10.2, 0.12, 6.6, '#5d5550', T(0, 0.22, 0)), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => cyl(0.11, 0.11, 3.5, 14, '#b9bcbb', T(x * 3.3, 1.9, z * 1.7)))),
  box(8, 0.16, 4.6, '#d8b277', T(0, 3.68, 0)), box(8.2, 0.1, 0.12, '#8d8f8c', T(0, 3.66, 2.34)), box(8.2, 0.1, 0.12, '#8d8f8c', T(0, 3.66, -2.34)),
].map((q) => (q.index ? q.toNonIndexed() : q));

/** 한강대교 동쪽 옹벽 옆의 둥근 옛 취수탑(18.23km). 자리와 지름은 참고 자료, 벽돌 층과 난간은 2008년 참고 자료를 보고 만든 어림이다 */
export function intakeTower(): G[] {
  const g: G[] = [cyl(2.9, 2.9, 7, 28, '#4d5a35', T(0, 1.6, 0)), cyl(3.05, 3.05, 0.35, 28, '#a9a79c', T(0, 5.2, 0)), cyl(1.9, 1.9, 2.4, 8, '#8a5a45', T(0, 6.5, 0)), cyl(2.7, 2.7, 0.28, 28, '#7f9486', T(0, 7.8, 0))];
  for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2; g.push(cyl(0.03, 0.03, 1, 6, '#d5d8d6', T(Math.cos(w) * 2.9, 5.9, Math.sin(w) * 2.9)), box(1.15, 0.05, 0.05, '#d5d8d6', T(Math.cos(w + 0.196) * 2.86, 6.4, Math.sin(w + 0.196) * 2.86, Math.PI / 2 - w - 0.196))); }
  return g;
}

/** 한강대교 동쪽 옹벽 위의 흰 콘크리트 건물(18.22~18.27km 오른쪽). 바닥꼴과 옥상, 두 줄 계단의 자리는 참고 자료, 흰 벽은 2008년 참고 자료를 보고 만들었고
 *  높이, 창, 계단의 기울기는 어림이다. 가운데(옆 25m)의 땅에서 세운다. x 는 길 오른쪽, z 는 뒤쪽 */
export function terraceHall(): G[] {
  const W = '#cfcec8', TOP = '#cbc6ba', RAIL = '#e4e4df', g: G[] = [], H = 6.4;
  const block = (x0: number, x1: number, z0: number, z1: number, h: number, roof: string, open: (0 | 1 | 2 | 3)[] = []) => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; g.push(box(w, h + 7, d, W, T(x, (h - 7) / 2, z)), box(w - 0.3, 0.12, d - 0.3, roof, T(x, h + 0.02, z)));
    ([[x0 + 0.12, z, 0.24, d], [x1 - 0.12, z, 0.24, d], [x, z0 + 0.12, w, 0.24], [x, z1 - 0.12, w, 0.24]] as const).forEach(([a, b, c, e], i) => { if (!open.includes(i as 0)) g.push(box(c, 0.95, e, RAIL, T(a, h + 0.46, b))); });
  };
  block(-11, 9, -16, -7, H, TOP, [3]); block(-5, 9, -7, 14, H, TOP, [2]);
  // 옥상: 흰 계단실, 살 지붕, 둥근 화단, 오른쪽의 어두운 살창
  g.push(box(4, 2.7, 4, '#e9e8e3', T(-5.5, H + 1.35, -13)), box(1, 2, 0.1, '#6f7678', T(-5.5, H + 1, -10.96)));
  for (const x of [-4, 3]) for (const z of [-5, 2]) g.push(box(0.16, 2.7, 0.16, '#d8d6cf', T(x, H + 1.35, z))); for (let i = 0; i < 11; i++) g.push(box(7.6, 0.14, 0.36, '#e4dfd3', T(-0.5, H + 2.75, -5.2 + i * 0.75)));
  for (const [x, z] of [[-2.6, 5], [0.4, 8], [-0.6, 12]]) g.push(cyl(1.35, 1.35, 0.5, 20, '#b8b3a7', T(x, H + 0.28, z)), cyl(1.15, 1.15, 0.2, 20, '#74493c', T(x, H + 0.5, z)));
  for (let i = 0; i < 14; i++) g.push(box(1.4, 0.16, 0.5, '#43484a', T(8, H + 1.05, -4 + i * 1.2)));
  // 벽의 창
  for (let i = 0; i < 5; i++) g.push(box(0.08, 1.7, 2.6, '#46555c', T(-5.02, 3.6, -4.6 + i * 3.9))); for (const z of [-13.6, -9.8]) g.push(box(0.08, 1.6, 2.4, '#46555c', T(-11.02, 3.7, z)));
  // 낮은 초록 옥상
  g.push(box(12.4, 11.4, 10, W, T(3, -1.3, 24.5, -0.2)), box(12, 0.12, 9.6, '#5f8a7c', T(3, 4.46, 24.5, -0.2))); for (const e of [-1, 1]) { const c = Math.cos(-0.2), s = Math.sin(-0.2); g.push(box(12.4, 0.8, 0.22, RAIL, T(3 + s * e * 4.9, 4.8, 24.5 + c * e * 4.9, -0.2)), box(0.22, 0.8, 10, RAIL, T(3 + c * e * 6.1, 4.8, 24.5 - s * e * 6.1, -0.2))); }
  // 옥상으로 오르는 푸른 잿빛 계단 두 줄
  for (const [xa, za, ya, xb, zb] of [[-14, 20, -2.4, -10.2, -7], [-11, 17, -1.2, -6.6, -6.8]] as const) {
    const n = 26, L = Math.hypot(xb - xa, zb - za), ry = Math.atan2(xb - xa, zb - za), at = (t: number, u: number, y: number) => T(xa + (xb - xa) * t + Math.cos(ry) * u, ya + (H - ya) * t + y, za + (zb - za) * t - Math.sin(ry) * u, ry);
    for (let i = 0; i < n; i++) g.push(box(2.3, 0.5, L / n + 0.12, i % 2 ? '#8f9ba3' : '#97a3ab', at((i + 0.5) / n, 0, -0.1)));
    for (const u of [-1.2, 1.2]) for (let i = 0; i < 13; i++) { g.push(box(0.06, 1.05, 0.06, RAIL, at(i / 13, u, 0.6))); const m = new THREE.Matrix4().makeRotationX(-Math.atan2(H - ya, L)); for (const y of [0.62, 1.1]) g.push(box(0.05, 0.05, Math.hypot(L, H - ya) / 13, RAIL, at((i + 0.5) / 13, u, y).multiply(m))); }
    for (const t of [0.35, 0.7]) g.push(box(1.6, 9, 0.4, '#b4b5b0', at(t, 0, -4.8)));
  }
  return g.map((q) => (q.index ? q.toNonIndexed() : q));
}
/** 그 앞 옹벽 바로 뒤의 흰 별채(2008년 참고 자료). 크기는 참고 자료, 높이는 어림이다 */
export const terraceAnnex = (): G[] => [box(9, 8.6, 8, '#dddcd7', T(0, -1.6, 0)), box(8.7, 0.1, 7.7, '#c8c5bc', T(0, 2.74, 0)), ...[[-4.4, 0, 0.2, 8], [4.4, 0, 0.2, 8], [0, -3.9, 9, 0.2], [0, 3.9, 9, 0.2]].map(([x, z, w, d]) => box(w, 0.35, d, '#e6e5e0', T(x, 2.86, z)))].map((q) => (q.index ? q.toNonIndexed() : q));
