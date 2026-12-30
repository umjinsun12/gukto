import * as THREE from 'three';
import { box, cyl, T } from './geo';
type G = THREE.BufferGeometry;

/** 반포 안내센터 앞(22.74~22.81km 오른쪽)의 건물 세 채. x 는 길 오른쪽, z 는 뒤쪽이다.
 *  바닥꼴과 지붕 빛은 참고 자료로, 매점의 높이 5.5m 와 돛대 9m, 노란 화장실의 높이 3m 는 78번 자료의 화소로 쟀다.
 *  참고 자료에 안 보이는 뒷면과 강 쪽 계단의 방향, 셋째 채의 높이는 어림이다. 상호는 넣지 않았다 */
/** 두 층 매점: 회색 판벽과 유리, 넓게 내민 지붕, 네 모서리의 흰 돛대, 강 쪽 바깥 계단, 남쪽 마당의 접이 양산 */
export const jamStore = (): G[] => {
  const W = 9, L = 18.2, GREY = '#8d959b', PALE = '#a9afb2', GLASS = '#43525a', DARK = '#3d4346', g: G[] = [
    box(W, 0.25, L, '#8f8c85', T(0, 0.1, 0)), box(W - 0.9, 2.55, L - 0.8, GREY, T(0.2, 1.5, 0)), box(W - 0.2, 0.28, L, PALE, T(0, 2.9, 0)),
    // 위층은 강 쪽으로 2m 물러나 난간 두른 자리를 남긴다
    box(W - 2.8, 2.2, L - 2.2, GREY, T(1.1, 4.1, 0)), box(W + 0.9, 0.24, L + 0.9, '#b9bcbc', T(-0.1, 5.36, 0)), box(W + 0.92, 0.1, L + 0.92, DARK, T(-0.1, 5.21, 0)), box(W - 3, 0.1, L - 3.2, '#c9cbca', T(0.8, 5.52, 0)),
  ];
  for (let i = 0; i < 6; i++) { const z = -7.3 + i * 2.9; g.push(box(0.06, 1.95, 2.3, GLASS, T(-3.87, 1.35, z)), box(0.06, 1.6, 2.2, GLASS, T(-2.02, 4.1, z))); }
  for (const x of [-2.6, 1.6]) g.push(box(1.7, 1.9, 0.06, i0(x) ? GLASS : '#59666c', T(x, 1.35, L / 2 - 0.37)));
  for (const x of [1.0, 2.35, 3.6]) g.push(box(1.05, 1.5, 0.06, GLASS, T(x, 4.15, L / 2 - 1.07)));
  for (const z of [-L / 2 + 0.3, -L / 6, L / 6, L / 2 - 0.3]) g.push(box(0.12, 2.3, 0.12, DARK, T(-W / 2 + 0.35, 4.1, z)));
  // 난간: 위아래 가로대와 유리빛 판
  g.push(box(0.05, 0.06, L - 0.4, '#c7cbcc', T(-W / 2 + 0.12, 4.05, 0)), box(0.03, 0.8, L - 0.5, '#93a5ad', T(-W / 2 + 0.12, 3.55, 0)));
  for (const e of [-1, 1]) g.push(box(2, 0.06, 0.05, '#c7cbcc', T(-W / 2 + 1.1, 4.05, e * (L / 2 - 0.15))), box(2, 0.8, 0.03, '#93a5ad', T(-W / 2 + 1.1, 3.55, e * (L / 2 - 0.15))));
  for (const x of [-W / 2 + 0.5, W / 2 - 0.6]) for (const z of [-L / 2 + 0.6, L / 2 - 0.6]) g.push(cyl(0.09, 0.11, 3.7, 12, '#eceeed', T(x, 7.25, z)));
  // 강 쪽 바깥 계단: 앞으로 가며 위층까지 오른다
  const N = 17, run = 0.66, a = Math.atan2(2.9, N * run); for (let i = 0; i < N; i++) g.push(box(1.5, 0.08, run, '#7d8386', T(-5.45, 0.17 * (i + 1), 5.4 - i * run)));
  g.push(box(1.5, 0.12, 2.6, '#7d8386', T(-5.45, 2.95, -7.4)), box(1.2, 0.12, 1.5, '#7d8386', T(-4.6, 2.95, -7.8)));
  for (const x of [-6.2, -4.72]) g.push(box(0.05, 0.05, N * run, '#c7cbcc', T(x, 2.5, 0.1, 0, a)), box(0.03, 0.75, N * run, '#7f97a3', T(x, 2.05, 0.1, 0, a)), box(0.06, 0.26, N * run, DARK, T(x, 1.4, 0.1, 0, a)));
  for (const z of [-8.5, -6.3, -1.5]) g.push(cyl(0.06, 0.06, z < -5 ? 2.9 : 1.6, 10, DARK, T(-5.45, z < -5 ? 1.45 : 0.8, z)));
  // 남쪽 나무 마당과 보랏빛 양산
  g.push(box(8.6, 0.1, 9.2, '#7a6048', T(0.2, 0.08, 14.6)));
  for (const [z, x] of [[13.7, -0.5], [15.9, 1.5], [16.1, 3.7], [16.6, -3], [18.4, -2.9], [18.4, -0.5], [18.4, 2.3]]) g.push(cyl(0.05, 1.15, 0.55, 8, '#77749a', T(x, 2.35, z)), cyl(0.025, 0.025, 2.2, 8, '#c9cac8', T(x, 1.2, z)), cyl(0.42, 0.42, 0.04, 14, '#d8d5cc', T(x, 0.78, z)));
  return g;
};
const i0 = (x: number) => x < 0;
/** 노란 테를 두른 나무살 화장실 몸체. w 는 옆 폭, l 은 길 방향 길이 */
const slatBox = (w: number, l: number, x: number, h = 2.75): G[] => {
  const YEL = '#d9b23a', g: G[] = [box(w - 0.5, h - 0.1, l - 0.5, '#5b4739', T(x, h / 2 + 0.1, 0)), box(w, 0.24, l, YEL, T(x, h + 0.16, 0)), box(w - 0.4, 0.06, l - 0.4, '#e3cf95', T(x, h + 0.3, 0)), box(0.3, h, l, YEL, T(x - w / 2 + 0.15, h / 2 + 0.1, 0)), box(w, 0.16, l, '#8f8a7e', T(x, 0.06, 0))];
  // 나무살: 앞뒤와 동쪽 벽에 가로로 댄다
  for (let y = 0.35; y < h; y += 0.2) { for (const e of [-1, 1]) g.push(box(w - 0.34, 0.11, 0.05, '#8d6d55', T(x + 0.14, y, e * (l / 2 - 0.22)))); g.push(box(0.05, 0.11, l - 0.44, '#8d6d55', T(x + w / 2 - 0.22, y, 0))); }
  for (const e of [-1, 1]) g.push(box(0.02, 2.05, 1.1, '#3f4447', T(x - w / 2 - 0.005, 1.2, e * l * 0.24)));
  return g;
};
/** 짙은 바닥판과 난간으로 두른 노란 지붕 화장실 */
export const jamToilet = (): G[] => {
  const g: G[] = [box(9, 0.16, 12.5, '#5f5852', T(0, 0.07, 0)), ...slatBox(5.2, 8.6, -0.4)], hw = 4.45, hl = 6.2;
  // 강 쪽 가운데는 드나드는 자리로 비운다
  const rail = (x: number, z: number, w: number, l: number) => { for (const y of [0.55, 1.02]) g.push(box(w, 0.05, l, '#d6d4cc', T(x, y, z))); const n = Math.max(1, Math.round(Math.max(w, l) / 1.5)); for (let i = 0; i <= n; i++) g.push(box(0.06, 1, 0.06, '#d6d4cc', T(x + (w > l ? (i / n - 0.5) * w : 0), 0.55, z + (l > w ? (i / n - 0.5) * l : 0)))); };
  rail(hw, 0, 0.05, 2 * hl); rail(0, hl, 2 * hw, 0.05); rail(0, -hl, 2 * hw, 0.05); rail(-hw, 4.2, 0.05, 4); rail(-hw, -4.2, 0.05, 4); return g;
};
/** 강 쪽에 나무살 그늘막이 붙은 둘째 노란 지붕 건물 */
export const jamRest = (): G[] => {
  const g: G[] = [box(9.6, 0.12, 11.4, '#a39c8e', T(-1.6, 0.05, 0)), ...slatBox(6, 8.4, 0)];
  for (let i = 0; i < 9; i++) g.push(box(0.16, 0.16, 9.8, '#6a564a', T(-6.4 + i * 0.36, 2.62, 0)));
  for (const x of [-6.4, -3.6]) for (const z of [-4.6, 0, 4.6]) g.push(box(0.14, 2.55, 0.14, '#5f4c41', T(x, 1.3, z)));
  for (const z of [-4.6, 0, 4.6]) g.push(box(3.1, 0.14, 0.14, '#5f4c41', T(-5, 2.48, z))); return g;
};
