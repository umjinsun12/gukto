import type * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, gable, T } from './geo';

type Part = THREE.BufferGeometry;

/** 강촌 마을 둘레(185~187번). 강촌교의 들보와 기둥, 옛 역 건물의 벽과 지붕은 2015년 8월 참고 자료, 바닥꼴과 지붕 색은 최근 참고 자료를 따랐다.
 *  기둥 간격, 건물 높이, 뒤쪽 벽은 어림이고 간판과 벽의 글은 넣지 않는다 */
export function buildSpots7({ has, V, put }: SpotKit, water: number) {
  // ---- 강촌교: 옥색 강철 들보 넷, 콘크리트 상판과 기둥. 지역 좌표 x 는 왼쪽(+) ----
  const A = 54323, B = 54606, n = 20, L = (B - A) / n, mid = -4.6, teal = '#7fb79c', pale = '#94c6ae', conc = '#8f8b7f';
  for (let i = 0; i < n; i++) {
    const s = A + (i + 0.5) * L; if (!has(s)) continue; const g: Part[] = [box(11.7, 0.42, L + 0.04, '#7d786c', T(0, -0.3, 0))];
    for (const x of [-4.4, -1.5, 1.5, 4.4]) g.push(box(0.12, 1.7, L + 0.04, teal, T(x, -1.36, 0)), box(0.55, 0.06, L + 0.04, pale, T(x, -2.22, 0)));
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) g.push(box(0.16, 1.66, 0.05, pale, T(e * 4.5, -1.36, -L / 2 + (k + 0.5) * (L / 5))));
    put(s, mid, g, 0, V(s, mid, 0).y);
  }
  const pier = (s: number, two: boolean) => {
    if (!has(s)) return; const y = V(s, mid, 0).y, foot = Math.min(V(s, mid, 0, true).y, water) - 1.5 - y, top = -3.3, h = top - foot, c = (top + foot) / 2, g: Part[] = [box(9.8, 0.95, 1.7, conc, T(0, -2.75, 0))];
    if (two) g.push(...[-3, 3].map((x) => box(1.3, h, 1.3, conc, T(x, c, 0))), box(5, 0.7, 0.8, conc, T(0, top - 2.4, 0))); else g.push(box(6.4, 0.7, 1.7, conc, T(0, -3.5, 0)), box(2, h, 1.7, conc, T(0, c, 0)));
    put(s, mid, g, 0, y);
  };
  for (let s = 54360, k = 0; s < 54596; s += 30, k++) pier(s, k > 0);
  // 강가 길 오른쪽의 두 기둥(185번). 길과 나란히 비스듬히 선다
  for (const [s, l] of [[54341.5, -2.7], [54345, -8.8]]) if (has(s)) { const y = V(s, l, 0).y, foot = V(s, l, 0, true).y - 1 - y; put(s, l, [box(1.25, -2.25 - foot, 1.25, conc, T(0, (foot - 2.25) / 2, 0, 0.8))], 0, y); }
  // 다리 어귀의 콘크리트 기둥(186·187번)
  for (const s of [54325.3, 54604.6]) for (const l of [1.65, -10.8]) if (has(s)) put(s, l, [box(0.7, 1.35, 1.9, '#b5b1a5', T(0, 0.55, 0)), box(0.86, 0.14, 2.1, '#a19d92', T(0, 1.28, 0)), /* 어귀 바깥으로 낮아지며 벌어지는 돌벽 */ ...[0, 1, 2, 3, 4].map((i) => { const e = s < 54400 ? -1 : 1, o = l < -5 ? 1 : -1, h = [0.95, 0.78, 0.62, 0.52, 0.48][i]; return box(0.62, h + 0.5, 0.62, i % 2 ? '#aaa69a' : '#b3afa3', T(o * i * i * 0.075, (h - 0.5) / 2, e * (1.2 + i * 0.56), o * e * i * 0.13)); })], 0, V(s, l, 0).y);

  // 강가 길 위를 넘는 옛 철길 다리는 bukhangang-oldrail.ts

  // ---- 옛 강촌역 건물: 흰 벽에 주황 지붕. 길 쪽으로 다리를 뻗은 2층 이음채 ----
  const wall = '#d3d1c8', roofC = '#c97a55', dark = '#3a4246', house = (s: number, l: number, turn: number, W: number, D: number, h: number, up: number, more?: (g: Part[]) => void, y0 = 0) => {
    if (!has(s)) return; const g: Part[] = [box(W, h - y0 + (y0 ? 0 : 1), D, wall, T(0, (h + y0) / 2 - (y0 ? 0 : 0.5), 0)), gable(W, D - 0.1, up, wall, T(0, h - 0.02, 0))], a = Math.atan2(up, W / 2), k = Math.hypot(up, W / 2) + 0.6;
    for (const e of [-1, 1]) g.push(box(k, 0.16, D + 0.9, roofC, T((e * (W / 2 + 0.55 * Math.cos(a))) / 2, h + up / 2 - 0.27 * Math.sin(a) + 0.1, 0, 0, 0, -e * a)));
    more?.(g); put(s, l, g, turn, V(s, Math.max(l, -7), 0, true).y);
  };
  // 낮은 앞 건물(16×10m), 높은 가운데 건물(18×11m), 강 쪽 이음채와 긴 채
  house(54293, -18.5, 0.12, 10, 16, 3.3, 1.7, (g) => { for (const z of [-5, 0, 5]) g.push(box(0.1, 1.9, 2.6, dark, T(-5.02, 1.2, z))); g.push(box(1.6, 0.18, 7, '#b86a4a', T(-5.7, 2.9, 1))); });
  house(54302.8, -24.5, -0.75, 11, 17, 8, 3.4, (g) => { for (const z of [-5, 0, 5]) g.push(box(0.1, 1.3, 1.8, dark, T(-5.52, 6.1, z))); for (const x of [-2.6, 2.6]) g.push(box(1.8, 1.3, 0.1, dark, T(x, 6.1, 8.52))); });
  house(54310.5, -28.1, 0.55, 5, 15, 8.4, 1.5, (g) => { for (const z of [-5.5, -2, 2, 5.5]) for (const e of [-1, 1]) g.push(box(0.1, 1.2, 2.2, dark, T(e * 2.52, 7, z))); for (const z of [-6.5, 0, 6.5]) for (const x of [-2, 2]) g.push(box(0.35, 6, 0.35, '#5d5a54', T(x, 2.4, z))); }, 5.4);
  house(54319.2, -33.2, -1.84, 5.5, 22, 4.2, 1.6);

  // ---- 마을 앞길 둘레의 작은 집(참고 자료의 지붕 색과 바닥꼴. 벽과 높이는 어림) ----
  const low = (a: number, b: number, far: number, near: number, h: number, c: string, top: string, along = true, turn = 0) => {
    const s = (a + b) / 2, l = (far + near) / 2, W = near - far, D = b - a, side = Math.sign(l); if (!has(s)) return; const M = along ? W : D, N = along ? D : W, up = M * 0.13, t = along ? 0 : Math.PI / 2, m = T(0, 0, 0, t), g: Part[] = [box(M, h + 1, N, c, T(0, h / 2 - 0.5, 0)), gable(M, N - 0.1, up, c, T(0, h - 0.02, 0))], q = Math.atan2(up, M / 2), k = Math.hypot(up, M / 2) + 0.45;
    for (const e of [-1, 1]) g.push(box(k, 0.13, N + 0.7, top, T((e * (M / 2 + 0.4 * Math.cos(q))) / 2, h + up / 2 - 0.2 * Math.sin(q) + 0.2, 0, 0, 0, -e * q))); for (const p of g) p.applyMatrix4(m);
    for (const e of [-1, 1]) for (const y of h > 4.5 ? [1.5, 4.2] : [1.5]) for (const x of [-W / 5, W / 5]) g.push(box(1.5, 1.2, 0.1, '#48525a', T(x, y, (e * D) / 2)));
    const cnt = Math.max(1, Math.round(D / 4)); for (let i = 0; i < cnt; i++) g.push(box(0.1, 1.3, 1.7, '#48525a', T((side * W) / 2, 1.5, -D / 2 + ((i + 0.5) * D) / cnt))); put(s, l, g, turn, V(s, near < 0 ? near : far, 0, true).y);
  };
  // 두 찻길 사이의 붉은 지붕 집 둘은 bukhangang-village.ts 에 세상 좌표로 둔다. 굽이에서 거리로 적으면 찻길을 문다
  low(54053, 54062, -20, -11.4, 3, '#c2bcae', '#cf7435', false); low(54062, 54067, -20, -10.6, 2.8, '#b9bab4', '#9ec3cf', false); low(54067, 54077, -21, -12.4, 3, '#a7a49c', '#3d3d42', false); // 그 안쪽과 남쪽 집은 bukhangang-village.ts
  low(54159, 54167, 3.4, 11, 3, '#9fb0ac', '#4fb5ae');
}
