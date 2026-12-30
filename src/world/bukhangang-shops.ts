import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, gable, T, tint } from './geo';

type Part = THREE.BufferGeometry;
/** 강촌 네거리와 옛 역 앞의 가게들(54.0km, 54.25km). 자리와 바닥꼴, 지붕 색은 최근 참고 자료, 벽과 창, 차양, 계단은 2025-04 참고 자료를 따랐다. 뒷면과 높이는 어림이고 상호와 그림은 넣지 않는다.
 *  지역 좌표: x 왼쪽(+), z 진행 방향 */
export function buildShops({ has, V, put }: SpotKit) {
  const white = '#e2e3df', glass = '#2c3338', wood = '#3b2c25';
  if (has(54010)) {
    const y = V(54010, 0, 0).y, g: Part[] = [], F = 1.12;
    // ---- 오른쪽: 돌담 위의 낮은 흰 가게. 넓은 흰 띠와 파란 차양, 짙은 통유리 ----
    const X = -18.2, W = 8.8, z0 = -5.4, z1 = 8.8, D = z1 - z0, zc = (z0 + z1) / 2;
    g.push(box(10.4, F + 1, 15.6, '#7a766b', T(-17.7, (F - 1) / 2, 1.3)), box(1.1, 0.03, 15.4, '#5d7340', T(-13.05, F + 0.02, 1.4)));
    g.push(box(W, 2.6, D, white, T(X, F + 1.3, zc)), box(W + 0.5, 1.45, D + 0.4, '#eceeec', T(X, F + 3.3, zc)), gable(W - 0.2, D - 2, 1.1, '#e8e9e6', T(X, F + 4, zc - 0.8)));
    for (const e of [-1, 1]) g.push(box(4.7, 0.12, D - 1.8, '#6f3f38', T(X + e * 2.2, F + 4.6, zc - 0.8, 0, 0, -e * 0.24)), box(0.5, 0.1, D, '#4a7fb8', T(X + e * 4.45, F + 4.08, zc)));
    for (let i = 0; i < 4; i++) { const z = z0 + 0.35 + (i + 0.5) * 3.4; g.push(box(0.08, 2.05, i === 0 ? 1.2 : 2.9, glass, T(X + W / 2 + 0.02, F + 1.2, z))); }
    for (let i = 0; i < 5; i++) g.push(box(0.26, 2.6, 0.26, '#f0f1ee', T(X + W / 2 + 0.06, F + 1.3, z0 + 0.3 + i * 3.42)));
    for (const [z, e] of [[z0, -1], [z1, 1]]) for (const u of [-2.2, 1.6]) g.push(box(2.6, 1.9, 0.08, glass, T(X + u, F + 1.25, z + e * 0.02)));
    g.push(box(1.15, 0.07, D + 0.5, '#2f64b0', T(X + W / 2 + 0.72, F + 2.5, zc, 0, 0, -0.26)), box(0.05, 0.2, D + 0.5, '#28569a', T(X + W / 2 + 1.27, F + 2.27, zc)));
    // ---- 그 옆 붉은 지붕의 낮은 흰 집과, 모퉁이를 도는 돌담 위의 나무 널마루 ----
    const E = 1.7, deck = new THREE.Shape([[12.3, -7.2], [13.5, -12], [15.7, -15.5], [19, -19], [21, -18.6], [19.6, -7.2]].map(([l, z]) => new THREE.Vector2(-l, -z))), slab = new THREE.ExtrudeGeometry(deck, { depth: E + 0.8, bevelEnabled: false }).rotateX(-Math.PI / 2);
    g.push(tint(slab, '#5d4a3f', T(0, -0.8, 0)));
    const m = T(-30.4, 0, -10.9, -0.17), h: Part[] = [box(23, E + 3.6, 8.2, white, T(0, (E + 2.6) / 2 - 0.5, 0)), gable(8.2, 22.9, 1.5, white, T(0, E + 2.6, 0, Math.PI / 2))];
    for (const e of [-1, 1]) h.push(box(24, 0.13, 4.75, '#8e3b33', T(0, E + 3.42, e * 2.25, 0, e * 0.35)));
    for (const z of [-3, -0.4, 2.4]) h.push(box(0.08, 1.25, 1.7, '#414b50', T(11.53, E + 1.5, z)), box(0.05, 1.45, 1.9, '#f1f2ef', T(11.51, E + 1.5, z)));
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) h.push(box(2.2, 1.3, 0.08, '#414b50', T(-9.4 + i * 3.7, E + 1.5, e * 4.13)));
    for (const p of h) g.push(p.applyMatrix4(m));
    const edge: [number, number][] = [[12.35, -7.3], [13.6, -12], [15.8, -15.5], [19, -18.9]];
    for (let i = 1; i < edge.length; i++) { const [l0, a] = edge[i - 1], [l1, b] = edge[i], L = Math.hypot(l1 - l0, b - a), t = Math.atan2(-(l1 - l0), b - a), n = Math.round(L / 1.7), d = L / n; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, M = T(-(l0 + (l1 - l0) * u), E, a + (b - a) * u, t), q = [box(0.13, 1.1, 0.13, wood, T(0, 0.5, -d / 2)), box(0.12, 0.09, d, wood, T(0, 1.02, 0)), box(0.09, 0.09, d, wood, T(0, 0.16, 0))], r = Math.atan2(0.78, d); for (const e of [-1, 1]) q.push(box(0.06, 0.07, Math.hypot(0.78, d), wood, T(0, 0.59, 0, 0, e * r))); for (const p of q) g.push(p.applyMatrix4(M)); } }
    // ---- 왼쪽: 둥근 가게로 오르는 짙은 나무 계단과 큰 돌 ----
    const up = T(4.1, 0, 0.2, Math.atan2(3.6, 5)), st: Part[] = []; for (let i = 0; i < 8; i++) st.push(box(5.2, 0.14, 0.66, i % 2 ? '#3d322c' : '#453932', T(0, 0.09 + i * 0.155, i * 0.6)), box(5.1, 0.9, 0.1, '#2c2521', T(0, -0.3 + i * 0.155, i * 0.6 - 0.26))); for (const p of st) g.push(p.applyMatrix4(up));
    for (const [x, z, r, c] of [[2.6, 4.3, 0.55, 0], [2.9, 5.6, 0.62, 1], [3, 7, 0.5, 2], [3.1, 8.3, 0.66, 0], [3.2, 9.9, 0.58, 1], [3.5, 11.3, 0.5, 2], [4.2, 5.4, 0.42, 1], [4.4, 7.6, 0.48, 0], [7.6, -0.6, 0.5, 2], [8.8, 0.3, 0.6, 1]]) g.push(tint(new THREE.IcosahedronGeometry(r * 1.1, 0).scale(1, 0.85, 1.3), ['#757064', '#67635a', '#827d71'][c], T(x, r * 0.35, z, x * 7)));
    put(54010, 0, g, 0, y);
  }
  // ---- 54.26km 왼쪽: 잿빛 타일 상자 건물. 길 쪽은 푸른 통유리와 나무 살, 위는 검은 띠 ----
  if (has(54265)) {
    const y = V(54265, -9.5, 0).y, X = 13.1, W = 4.4, D = 10.6, h = 3.15, grey = '#b3b3ae', g: Part[] = [box(W, h + 1, D, grey, T(X, h / 2 - 0.5, 0)), box(W + 0.12, 0.72, D + 0.12, '#2e2d2e', T(X, h + 0.3, 0)), box(W - 0.3, 0.1, D - 0.3, '#4b4446', T(X, h + 0.68, 0))], f = X - W / 2;
    for (const y1 of [0.75, 1.5, 2.25]) g.push(box(W + 0.02, 0.025, D + 0.02, '#94948f', T(X, y1, 0))); for (let i = 1; i < 5; i++) g.push(box(0.025, h, 0.02, '#94948f', T(X - W / 2 + (i * W) / 5, h / 2, -D / 2 - 0.01)));
    g.push(box(1.35, 2.5, 0.1, '#232325', T(X + 1.1, 1.25, -D / 2 - 0.03)), box(0.7, 2.1, 0.06, '#c9cac6', T(X + 1, 1.15, -D / 2 - 0.08)), box(1.9, 0.18, 0.7, '#3a3836', T(X + 1.1, 0.02, -D / 2 - 0.4)));
    for (const z of [-3.6, -0.3, 3]) { g.push(box(0.08, 2.3, 2.1, '#35586c', T(f - 0.02, 1.55, z))); for (const o of [-0.7, 0, 0.7]) g.push(box(0.1, 2.3, 0.05, '#20292e', T(f - 0.05, 1.55, z + o))); }
    for (const z of [-2, 1.35, 4.65]) for (let k = 0; k < 9; k++) g.push(box(0.1, 0.17, 1.05, '#4a3a2f', T(f - 0.05, 0.52 + k * 0.26, z)));
    g.push(box(0.4, 0.95, 4, '#e6e7e3', T(f - 0.12, h + 0.12, 3.4)), box(2.6, 2.7, 2, '#3b3a3a', T(X + 0.4, 1.2, D / 2 + 1)));
    put(54265, 0, g, 0, y);
  }
  // 앞마당 가의 검은 가는 기둥 울타리와 은색 난간
  for (let s = 54246; s < 54259; s += 2.2) if (has(s)) put(s, -9.75, [box(0.05, 1.35, 0.05, '#2b2b2c', T(0, 0.65, 0)), ...[0.45, 0.85, 1.25].map((h) => box(0.02, 0.02, 2.2, '#3a3a3b', T(0, h, 1.1)))], 0, V(s, 0, 0).y);
  for (let s = 54233; s < 54245; s += 2) if (has(s)) put(s, -9.75, [...[0, 0.33, 0.66, 1, 1.33, 1.66].map((z) => box(0.035, 0.85, 0.035, '#b4b7b6', T(0, 0.55, z))), ...[0.14, 1].map((h) => cyl(0.03, 0.03, 2, 6, '#c2c5c4', T(0, h, 1, 0, Math.PI / 2)))], 0, V(s, 0, 0).y);
  // 마당의 옅은 잿빛 조립식 막사 둘과, 옹벽 끝에서 마당을 가로지르는 흰 높이 제한 틀
  for (const [s, l, turn, W, D] of [[54240, -17, 0.55, 2.6, 3.6], [54223.5, -24.6, 0.22, 2.6, 6]]) if (has(s)) put(s, l, [box(W, 3.2, D, '#b9bcba', T(0, 0.85, 0)), box(W + 0.3, 0.14, D + 0.3, '#dcdcd4', T(0, 2.52, 0)), box(0.06, 0.8, 1.1, '#4a555b', T(-W / 2 - 0.01, 1.4, D / 4)), box(0.06, 1.9, 0.8, '#cfd2cf', T(-W / 2 - 0.01, 0.95, -D / 5)), box(1, 0.8, 0.06, '#4a555b', T(0, 1.4, -D / 2 - 0.01))], turn, V(s, l, 0, true).y);
  // 54.21km 옹벽 끝: 윗면 높이를 지키며 비탈 속으로 비스듬히 꺾여 들어간다
  if (has(54213)) { const top = V(54212.5, -22.8, 0, true).y + 8, a = V(54212.8, -22.9, 0), b = V(54219, -31, 0), D = Math.hypot(b.x - a.x, b.z - a.z); put(54215.9, -26.95, [box(0.5, 11, D, '#817f78', T(0, -5.5, 0)), box(0.62, 0.14, D + 0.1, '#97948b', T(0, 0.05, 0))], Math.atan2(8.1, 6.2), top); }
  if (has(54213)) { const y = V(54213, -9, 0).y; put(54213, -18.6, [box(9.4, 0.42, 0.16, '#dfe5ea', T(0, 3.1, 0)), ...[-4.6, 4.6].map((x) => box(0.16, 4, 0.16, '#d5dade', T(x, 1.2, 0)))], 0, y); }
}
