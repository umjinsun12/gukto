import * as THREE from 'three';
import { box, cyl, T, tint } from './geo';
type G = THREE.BufferGeometry;

/** 고덕~팔당(140~177번)의 길가 시설. x 는 길 오른쪽, z 는 뒤쪽이다 */
/** 태양광 등: 굵은 회색 밑동, 밤색 기둥, 길 쪽으로 꺾인 회색 목과 기운 검은 판(151~155번) */
export const sunLamp = (): G[] => [cyl(0.2, 0.26, 0.16, 18, '#9da1a0', T(0, 0.1, 0)), cyl(0.1, 0.12, 1.35, 16, '#a3a7a7', T(0, 0.75, 0)), cyl(0.06, 0.085, 3.9, 14, '#5a3527', T(0, 3.3, 0)), cyl(0.045, 0.05, 0.95, 12, '#a3a7a7', T(0, 5.7, 0)), cyl(0.04, 0.04, 0.62, 12, '#a3a7a7', T(-0.2, 6.32, 0, 0, 0, 0.7)), box(0.95, 0.07, 0.42, '#23272b', T(-0.5, 6.62, 0, 0, 0, -0.55)), box(0.99, 0.04, 0.46, '#6d7274', T(-0.5, 6.58, 0, 0, 0, -0.55))];
/** 둑을 오르는 넓은 콘크리트 계단(157, 159, 160, 166~168번). h 는 길 방향 너비, 열두 단에 4m. 옆은 얇은 막이만 살짝 솟고 그 아래는 흙이 막는다 */
export const bankSteps = (_w = 0, h = 22): G[] => {
  const g: G[] = [], rise = 0.333, run = 0.56;
  for (let i = 0; i < 12; i++) { const y = (i + 1) * rise, x = 0.28 + i * run; g.push(box(run + 0.02, rise + 0.35, h, '#7d776c', T(x, y - 0.34, 0)), box(run + 0.06, 0.07, h + 0.02, '#a0977f', T(x - 0.02, y - 0.04, 0)), box(run + 0.05, 0.012, h + 0.01, '#c0a375', T(x - 0.02, y, 0))); }
  for (const e of [-1, 1]) {
    // 단의 끝을 가리는 벽: 아래는 땅속, 위는 단의 코를 잇는 선까지만 솟는다. 앞쪽 끝은 풀이 덮은 흙이라 조금 낮다(160, 168번)
    const s = new THREE.Shape((e < 0 ? [[-0.05, -1.2], [-0.05, 0.4], [6.16, 4.06], [7.6, 4.06], [7.6, -1.2]] : [[-0.05, -1.2], [-0.05, 0.12], [0.3, 0.3], [6.9, 3.98], [7.6, 3.98], [7.6, -1.2]]).map(([x, y]) => new THREE.Vector2(x, y))), w = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); w.deleteAttribute('uv');
    g.push(tint(w.index ? w.toNonIndexed() : w, e < 0 ? '#857a63' : '#565c30', T(0, 0, e > 0 ? h / 2 : -h / 2 - 0.12)));
  }
  return g;
};
/** 자전거 바퀴 같은 고리를 단 산책로의 등(156, 160, 165번) */
export const ringLamp = (): G[] => { const g: G[] = [cyl(0.14, 0.18, 0.4, 16, '#8c8272', T(0, 0.2, 0)), cyl(0.055, 0.075, 2.5, 14, '#9b8f79', T(0, 1.45, 0))]; for (const e of [-1, 1]) { for (const [y, r] of [[2.5, 0.2], [2.08, 0.14]] as const) { const t = new THREE.TorusGeometry(r, 0.03, 6, 22); g.push(tint(t.toNonIndexed(), '#a89c86', T(e * r, y, 0))); } } g.push(cyl(0.1, 0.1, 0.22, 14, '#c9cac2', T(0, 2.8, 0))); return g; };
/** 지붕에 실외기를 얹은 흰 상자 화장실(141번) */
export const whiteBox = (): G[] => [box(2.35, 2.2, 7.7, '#dcdedd', T(0, 1.18, 0)), box(2.42, 0.1, 7.78, '#c3c6c6', T(0, 2.28, 0)), box(2.42, 0.12, 7.78, '#8f9393', T(0, 0.12, 0)), box(0.36, 0.7, 0.9, '#d2d4d2', T(-0.3, 2.68, 1.2)), box(0.02, 0.5, 0.6, '#74797b', T(-0.11, 2.68, 1.2)), ...[-2.6, 2.4].flatMap((z) => [box(0.03, 1.9, 0.86, '#c9cccc', T(1.18, 1.12, z)), box(0.04, 0.08, 0.16, '#6f7476', T(1.2, 1.1, z + 0.3))]), box(0.03, 0.24, 0.42, '#f0f0ee', T(1.19, 1.72, 0.3)), box(0.035, 0.12, 0.1, '#b5312c', T(1.2, 1.72, 0.2)), box(0.035, 0.12, 0.1, '#2f3437', T(1.2, 1.72, 0.4)), ...Array.from({ length: 13 }, (_, i) => box(0.02, 2.0, 0.03, '#cdd0cf', T(1.18, 1.18, -3.6 + i * 0.6)))];
/** 동그란 표지의 기둥. 표지 앞면은 hangang.ts 의 faces 가 붙인다 */
export const signPole = (_w = 0, h = 2.55, c = '#a4a9aa'): G[] => [cyl(0.035, 0.035, h + 0.3, 12, c, T(0, (h + 0.3) / 2, 0)), cyl(0.31, 0.31, 0.03, 30, '#a9aeb0', T(0, h, 0.03, 0, Math.PI / 2))];
/** 등받이 있는 나무 의자(173번) */
export const backBench = (): G[] => [...[0, 1, 2, 3].map((i) => box(1.6, 0.04, 0.1, '#77583f', T(0, 0.44, -0.18 + i * 0.12))), ...[0, 1, 2].map((i) => box(1.6, 0.1, 0.035, '#77583f', T(0, 0.58 + i * 0.13, 0.27 + i * 0.03, 0, 0.18))), ...[-0.65, 0.65].flatMap((x) => [box(0.06, 0.44, 0.42, '#33312e', T(x, 0.22, 0)), box(0.05, 0.5, 0.05, '#33312e', T(x, 0.68, 0.3, 0, 0.18))])];
/** 풀밭의 초록 안내판(173번). 글은 읽히지 않아 비워 둔다 */
export const greenBoard = (): G[] => [box(1.7, 0.85, 0.04, '#5f9a78', T(0, 0.98, 0)), box(1.56, 0.7, 0.045, '#79ad8e', T(0, 0.98, 0.003)), ...[-0.8, 0.8].map((x) => box(0.06, 1.4, 0.06, '#8f9593', T(x, 0.7, -0.03)))];
/** 전봇대(146, 149번) */
export const utilityPole = (_w = 0, h = 8.6): G[] => [cyl(0.075, 0.115, h, 16, '#6f6c65', T(0, h / 2, 0)), box(1.5, 0.09, 0.09, '#77756f', T(0, h - 0.5, 0)), ...[-0.65, 0, 0.65].map((x) => cyl(0.05, 0.06, 0.16, 10, '#d8d8d2', T(x, h - 0.36, 0)))];
/** 둑 아래 밭의 비닐하우스(142, 143, 146번). 길 방향으로 h 만큼 길고, 활대가 비쳐 보인다 */
export const vinylHouse = (_w = 0, h = 46): G[] => { const skin = new THREE.CylinderGeometry(2.7, 2.7, h, 24, 1, false, 0, Math.PI); skin.rotateZ(Math.PI / 2); skin.rotateY(Math.PI / 2); const g: G[] = [tint(skin, '#b9c0c1', T(0, 0.35, 0)), box(5.44, 0.42, h + 0.04, '#8f9896', T(0, 0.18, 0)), box(1.5, 1.9, 0.08, '#7d8687', T(0, 1.0, h / 2 + 0.02))]; for (let z = -h / 2; z <= h / 2 + 0.01; z += 2) { const a = new THREE.TorusGeometry(2.71, 0.022, 5, 20, Math.PI); g.push(tint(a, '#969fa1', T(0, 0.35, z))); } for (const a of [0.45, Math.PI / 2, Math.PI - 0.45]) g.push(box(0.05, 0.05, h, '#8f999b', T(Math.cos(a) * 2.72, 0.35 + Math.sin(a) * 2.72, 0))); return g; };

/** 민무늬 콘크리트 벽 한 덩어리: 거푸집 줄눈(세로 1.8m, 가로 1.2m), 지붕 밑의 처마와 그 밑의 물때, 땅에 닿는 곳의 때. 바닥이 y0, 땅이 ground */
const plainWall = (w: number, d: number, y0: number, top: number, ground: number, c: string, x: number, z: number): G[] => {
  const g: G[] = [box(w, top - y0, d, c, T(x, (top + y0) / 2, z)), box(w + 0.24, 0.14, d + 0.24, '#d2d0c9', T(x, top - 0.02, z))], line = '#b3b1aa', tone = (k: number) => new THREE.Color(c).lerp(new THREE.Color('#6f6a5d'), k).getStyle();
  for (const [k, y, h] of [[0.26, 0, 0.16], [0.17, 0.16, 0.2], [0.09, 0.36, 0.3], [0.04, 0.66, 0.4]] as const) g.push(box(w + 0.012, h, d + 0.012, tone(k), T(x, ground + y + h / 2, z)));
  for (const [k, y, h] of [[0.12, 0.09, 0.12], [0.05, 0.21, 0.24]] as const) g.push(box(w + 0.012, h, d + 0.012, tone(k), T(x, top - y - h / 2, z)));
  for (let y = ground + 1.2; y < top - 0.5; y += 1.2) g.push(box(w + 0.02, 0.025, d + 0.02, line, T(x, y, z)));
  const nx = Math.max(1, Math.round(w / 1.8)), nz = Math.max(1, Math.round(d / 1.8)), H = top - ground, m = ground + H / 2; for (let i = 1; i < nx; i++) g.push(box(0.025, H, d + 0.02, line, T(x - w / 2 + (w * i) / nx, m, z))); for (let i = 1; i < nz; i++) g.push(box(w + 0.02, H, 0.025, line, T(x, m, z - d / 2 + (d * i) / nz)));
  return g;
};
/** 34.44km 오른쪽의 단층집. 평면과 지붕은 참고 자료(2026-12-27 에 봄) 그대로: 8.9×7.8m 가 길에서 13도 틀어졌고 붉은 바닥의 평지붕에 흰 턱, 앞 왼쪽 모서리의 흰 옥탑, 오른쪽의 길쭉한 흰 틀.
 *  가장 가까운 참고 자료(2015년 8월)보다 뒤에 지어 창과 문은 알 수 없어 만들지 않았고 콘크리트 줄눈과 때만 두었다. 높이는 어림이다 */
export const deckHouse = (): G[] => {
  const W = '#e4e3de', g: G[] = [...plainWall(8.7, 7.6, -1.6, 3.4, -0.1, '#cfcdc6', 0, 0), box(8.5, 0.06, 7.4, '#a95f45', T(0, 3.43, 0))];
  for (const e of [-1, 1]) g.push(box(8.9, 0.95, 0.2, W, T(0, 3.75, e * 3.8)), box(0.2, 0.95, 7.8, W, T(e * 4.35, 3.75, 0)));
  g.push(box(4.2, 2.5, 4.1, W, T(-2.1, 4.65, -2.1)), box(4.4, 0.14, 4.3, '#f1f0ec', T(-2.1, 5.95, -2.1)));
  for (const x of [1.95, 3.55]) g.push(box(0.16, 0.7, 6.4, W, T(x, 3.8, -0.3))); for (const z of [-3.4, 2.8]) g.push(box(1.7, 0.7, 0.16, W, T(2.75, 3.8, z))); g.push(box(1.45, 0.04, 6, '#77797a', T(2.75, 3.62, -0.3)));
  return g.map((q) => q.applyMatrix4(T(0, 0, 0, -0.23)));
};
/** 38.36km 오른쪽의 흰 집. 평면과 지붕은 참고 자료(2026-12-27 에 봄) 그대로: 길 쪽 6×8m 몸, 가로 5×18m 몸, 둑으로 건너가는 폭 3.4m 다리, 남쪽의 흰 담.
 *  가장 가까운 참고 자료(2015년 4월)보다 뒤에 지어 창과 문은 알 수 없어 만들지 않았고 콘크리트 줄눈과 때만 두었다. 다리는 둑 높이에 맞추고 지붕은 그보다 한 층 위로 어림했다 */
export const bankHall = (): G[] => {
  const W = '#dfded9', roof = '#eceae5', top = 7, g: G[] = [];
  for (const [x, z, w, d] of [[-3.1, 0, 6.2, 8], [2, 0, 5, 18]] as const) { g.push(...plainWall(w, d, -2, top, x > 0 ? 0 : -0.75, W, x, z), box(w - 0.4, 0.05, d - 0.4, roof, T(x, top + 0.02, z))); for (const e of [-1, 1]) { g.push(box(w, 0.4, 0.2, W, T(x, top + 0.18, z + e * (d / 2 - 0.1)))); if (x > 0 || e < 0) g.push(box(0.2, 0.4, d, W, T(x + e * (w / 2 - 0.1), top + 0.18, z))); } }
  g.push(box(1.7, 1, 2.6, '#8d9296', T(-3.9, top + 0.5, 0)), box(1.2, 1, 3.6, '#8d9296', T(-1.2, top + 0.5, 0)), box(0.9, 0.8, 2.6, '#b9bec0', T(1.6, top + 0.4, -3)));
  // 둑으로 건너가는 다리: 흰 테두리 안에 잿빛 유리 지붕
  g.push(box(11.2, 0.4, 3.4, W, T(10, 3.7, -0.3)), box(9.4, 0.08, 2.6, '#a9b2b8', T(9.3, 6.4, -0.3)), box(1.8, 3, 3.6, W, T(14.8, 5.1, -0.3))); for (const e of [-1, 1]) { g.push(box(9.6, 0.3, 0.3, W, T(9.3, 6.4, -0.3 + e * 1.5)), box(9.6, 2.3, 0.05, '#9fb0b8', T(9.3, 5.05, -0.3 + e * 1.5))); for (let x = 5; x < 14; x += 1.8) g.push(box(0.08, 2.4, 0.1, '#d5d8d8', T(x, 5.05, -0.3 + e * 1.52))); }
  g.push(box(11.6, 2.6, 0.35, W, T(10, 1.1, 9.5, 0, 0, 0.3)));
  return g;
};
/** 36.65km 오른쪽의 단층 건물. 잿빛 골지붕과 흰 테는 참고 자료(2026-12-27 에 봄) 그대로, 벽과 높이는 어림이다 */
export const greyHall = (): G[] => { const g: G[] = [...plainWall(9, 15.8, -1.2, 3.8, 0, '#c9c8c2', 0, 0), box(9.8, 0.3, 16.8, '#eceae5', T(0, 3.9, 0)), box(9.2, 0.06, 16.2, '#7d8285', T(0, 4.07, 0))]; for (let x = -4.4; x < 4.5; x += 0.55) g.push(box(0.12, 0.07, 16.1, '#8c9194', T(x, 4.12, 0))); return g; };
