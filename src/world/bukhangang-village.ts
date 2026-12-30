import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { nearestIn } from '../sections/bukhangang.levels';
import { brookSkin } from './bukhangang-spots3';
import { box, cyl, gable, merge, T, tint } from './geo';

/** 강촌 마을 안쪽(53.87~54.2km 둘레): 개울을 건너는 다리, 마을 길과 마당, 집. 노선이 여기서 되돌아 굽어 거리와 옆 거리로는 자리를 적기 어려우므로
 *  53415m 자리에서 동쪽 x, 남쪽 z 로 잰 m 로 적는다. 자리, 바닥꼴, 지붕 색은 2026년 12월에 본 참고 자료에서 쟀다(화소 0.5m).
 *  층수와 벽, 창, 다리 난간은 참고 자료로 알 수 없어 그림자 길이로 본 어림이고, 간판은 넣지 않는다 */
const AT = 54011;
type Pt = [number, number];
export type PadKind = 'cream' | 'tar' | 'lot' | 'brick' | 'bare';
/** 바닥: 꼭짓점을 매끈하게 잇는 다각형 */
const PADS: { kind: PadKind; rise?: number; pts: Pt[] }[] = [
  // 53.6~53.69km 콘크리트 빈터. 가장자리는 참고 자료의 굽은 선
  { kind: 'cream', pts: ([[-32.3, -23.4], [-27, -20.4], [-20, -13], [-14, -8.2], [-8, -4], [-2, -1], [3, 1.6], [7, 3.6], [9.2, 0.6], [12.3, 1], [15.4, 4.9], [18.5, 8.8], [24.3, 16.8], [30.3, 24.8], [33, 28.6], [32, 33], [28, 37.5], [24.5, 41], [21, 47], [17.4, 43.6], [14, 40], [9.5, 35], [5, 30], [1, 23], [-4, 16.6], [-10, 10], [-17, 4], [-25, -2], [-31, -9.6], [-36.2, -17.4]] as Pt[]).map(([x, z]) => [x - 124.96, z - 307.43]) },
  // 모퉁이에서 다리로 이어지는 바닥, 다리 앞에서 남쪽으로 가는 좁은 길
  { kind: 'tar', rise: -0.05, pts: [[13.4, -36.8], [17, -35], [26.5, -20.5], [23.5, -18.6], [17, -16.6], [17.4, -27]] },
  { kind: 'tar', rise: 0.01, pts: [[21, -18], [26, -20.8], [34, -14.6], [40, -9], [38, -5], [31, -10.4], [23, -15.4]] },
  // 마을 앞길 남쪽
  { kind: 'lot', rise: -0.02, pts: [[-31, 5], [-37, 13], [-32, 25], [-21, 37], [-11, 52], [-4, 62], [5, 74], [21, 74], [14, 58], [8, 45], [1, 35], [-5, 26], [-14.5, 15], [-11.5, 11], [-6, 8], [-14, 3]] },
  // 끝이 둥근 흰 건물의 벽돌 마당과 옆 빈터
  { kind: 'brick', pts: [[-7, 21], [-6.6, 12], [-3.6, 7], [1, 5], [6, 6], [9.4, 9], [12, 15], [16, 22], [21, 29], [27.4, 25.4], [28.6, 28.6], [10.4, 44], [8, 42.4], [1, 31.4], [-4.4, 24]] },
  { kind: 'bare', pts: [[8, -1], [13, -6], [21, 1], [34, 15], [32, 21], [28, 27.4], [21, 28.6], [16, 20], [10.6, 8.6]] }, { kind: 'cream', rise: 0.01, pts: [[12, 45], [25, 35], [28, 38], [18, 46.4]] },
  // 마을 안길 둘
  { kind: 'tar', pts: [[-76, 33], [-60, 28.6], [-45, 21.4], [-33, 16.6], [-31, 20], [-43, 24.6], [-58, 31.6], [-76, 36.4]] },
  { kind: 'tar', pts: ([[-6, 2], [2, -1], [10, -6], [11.6, -4.4], [4, 0.4], [-3.4, 4.6], [-4.4, 18], [0, 26], [-1, 27], [-8, 30], [-23, 45], [-25, 42], [-11, 25], [-9, 18], [-7.4, 4]] as Pt[]).map(([x, z]) => [x - 95.55, z - 55.07]) },
  // 다리 건너 네거리와 북쪽 길, 남동쪽 길, 서쪽 콘크리트 길, 넓은 아스팔트 마당, 둥근 콘크리트 마당
  { kind: 'tar', pts: [[4.4, 30.6], [-2.2, 23.3], [2.2, 20], [9, 18.3], [13.3, 21], [14.4, -13.3], [14, -80], [19.4, -80], [19, -13.3], [18.3, 21], [21.4, 23], [23, 29], [34.4, 42.2], [42, 56.7], [63, 80], [58, 80], [37.8, 61], [25.5, 47.8], [15.5, 41.7], [13.3, 44.4]].map(([x, z]) => [x + 52.07, z - 102.06]) },
  { kind: 'cream', pts: [[-73.3, -27.8], [-46.7, -8.9], [-9, 10], [6.7, 14.4], [9, 18.3], [2.2, 20], [-11, 14], [-47.8, -4.4], [-75, -24]].map(([x, z]) => [x + 52.07, z - 102.06]) },
  { kind: 'tar', pts: [[-63, -73], [12, -74], [12, -14.4], [-11, -15.5], [-32, -24.4], [-50, -35.5], [-62, -54]].map(([x, z]) => [x + 52.07, z - 102.06]) },
  { kind: 'cream', pts: Array.from({ length: 24 }, (_, i): Pt => [30.37 + 9.4 * Math.cos((i / 12) * Math.PI), -74.86 + 9.4 * Math.sin((i / 12) * Math.PI)]) },
];
/** 집: 가운데, u 방향 길이, 너비, u 의 각도(동쪽에서 시계 방향, 도), 처마 높이, 벽, 지붕, 꼴. gable 의 용마루는 긴 쪽 */
type House = [number, number, number, number, number, number, string, string, ('flat' | 'gable' | 'rim' | /** 자리만 비우고 집은 bukhangang-shops.ts 가 그린다 */ 'own')?];
const w1 = '#d9d9d4', w2 = '#cbc6b9', w3 = '#b9b5aa';
const HOUSES: House[] = [
  // 마을 앞길 서쪽(북쪽부터)
  [-107.5, -93.5, 10, 4.5, 78, 3, w1, '#e2e4e2', 'flat'], [-109, -83, 6, 6, -25, 3, w2, '#b7bdbf', 'flat'],
  [-73.5, -28.4, 20.6, 10.3, 59.3, 6.2, w2, '#46546a', 'rim'], [-85, -29.3, 8, 4.5, 50, 2.8, w1, '#4f86bd', 'gable'], [-90, -22, 19, 10, 47, 4, w1, '#e4e6e4', 'gable'], [-102.5, -16, 13, 11, 48, 3.2, w3, '#8d9088', 'flat'], [-96.5, -5.5, 12, 10, -30, 3.4, w1, '#dfe2e0', 'gable'], [-89, 6.4, 13, 9, 65, 3.4, w2, '#c4c19a', 'gable'], [-78.5, -1.6, 18, 10, 60, 5, w2, '#86625f', 'rim'],
  [-117, -32, 21, 13, -59, 3.6, w1, '#7cb0ae', 'rim'], [-123.5, 6, 15, 12, 35, 3.4, w2, '#77bf9b', 'gable'],
  [-46.5, 13.5, 14, 11, -20, 6, w1, '#a3a8ab', 'flat'], [-63, 20, 13, 7.6, 78, 4.6, w2, '#67b08c', 'rim'], [-44, 32, 13, 8, 62, 3.3, w3, '#45494e', 'gable'], [-38.7, 24.8, 4, 3, 62, 2.5, w1, '#6fa9d0', 'flat'], [-29.5, 51.5, 13, 9, -42, 3.4, w2, '#62b09c', 'gable'], [-33, 41, 6, 5, -20, 2.9, w1, '#6fb0d4', 'flat'], [-14.5, 61.5, 17.5, 12, 40, 6.4, w1, '#c3c9ca', 'rim'], [-47.5, 61.5, 11, 8, 10, 3.4, w1, '#dfe1de', 'gable'],
  // 두 찻길 사이. 붉은 지붕 두 채와 그 끝의 흰 덧지붕은 참고 자료(0.25m)의 바닥꼴이다
  [-9.3, -31.8, 23, 7.6, 41.8, 5, '#b9b3a6', '#8f3a33', 'own'], [0.8, -24.7, 5.2, 2, -43, 2.6, w1, '#e4e6e4', 'own'], [-11.2, -14.3, 11.2, 6.3, -42.3, 5.6, '#a9a49b', '#7a4540', 'own'], [-16.4, -9.2, 5.2, 2.2, 45, 2.6, w1, '#e4e6e4', 'own'],
  [-75, -96.9, 3.8, 3.4, 70, 2.5, w1, '#e2e4e2', 'flat'],
  // 흰 건물 남쪽의 긴 평지붕, 다리 건너
  [33.5, 55, 28, 10, 55, 3.8, w2, '#b5b1a5', 'flat'], [58.2, -112.6, 10, 6, 3, 3, w3, '#4f8fcf', 'gable'], [48.2, -115.8, 9, 3, 10, 2.6, w3, '#5a97d2', 'flat'], [77, -162, 34, 9, 111, 4, w2, '#45484c', 'gable'], [75.4, -129.9, 18, 5.6, 90, 3, w1, '#c9c6b8', 'flat'], [81.5, -66.6, 15, 4, 52, 2.8, w1, '#a9c4b4', 'flat'], [75.4, -76.6, 5, 4, 60, 2.8, w2, '#b5523f', 'gable'],
];

/** 두 찻길이 만나는 네거리와 다리 어귀의 칠(참고 자료 2026-12, 0.25m). 세상 좌표를 가운데(28597.7, -30589.8)에서 잰 값으로 바꿔 쓴다 */
const W0 = (l: Pt[]) => l.map(([x, z]): Pt => [x - 28597.7, z + 30589.8]);
const RED: [number, Pt[]][] = [[1.7, W0([[28572.8, -30590.3], [28577, -30589.7], [28580.2, -30588.2], [28582.4, -30584.8], [28584.7, -30579.6]])], [1.7, W0([[28614.4, -30621.6], [28617, -30617], [28620.4, -30611.8]])]];
/** 흰 줄: 폭과 점 */
const WHITE: [number, Pt[]][] = ([
  [0.42, [[28556.8, -30592.8], [28559.8, -30594.7]]], [0.42, [[28566.2, -30585], [28569.3, -30586.7]]], [0.42, [[28567.1, -30577.5], [28570, -30579.3]]], [0.42, [[28584.6, -30592.2], [28588.2, -30587.8]]], [0.2, [[28582.8, -30592.2], [28584.6, -30592.2]]],
  [0.35, [[28578.3, -30582.8], [28580.3, -30580.5]]], [0.4, [[28610.8, -30606.8], [28613, -30604.3]]], [0.4, [[28582.9, -30560.4], [28585.6, -30562]]], ...[0, 1, 2, 3, 4, 5].map((i): [number, Pt[]] => [0.18, [[28579.7 - i * 0.4, -30579.2 + i * 1.7], [28579.5 - i * 0.4, -30578.2 + i * 1.7]]]),
  ...Array.from({ length: 9 }, (_, i): [number, Pt[]] => [0.12, [[28582.6 + (i < 3 ? 1.6 - i * 0.6 : 0), -30577.6 + i], [28586.6, -30578.6 + i]]]), [0.3, [[28586.8, -30579.4], [28583.6, -30577.2], [28582, -30573.4], [28582, -30568.4]]],
] as [number, Pt[]][]).map(([w, l]) => [w, W0(l)]);
const GOLD: [number, Pt[]][] = ([[0.14, [[28563.6, -30589], [28569.8, -30580]]], [0.14, [[28560, -30587.6], [28565, -30580.8], [28569.6, -30574]]]] as [number, Pt[]][]).map(([w, l]) => [w, W0(l)]);
/** 건널목: 양 끝, 줄 수, 줄이 뻗은 쪽(단위), 한 줄의 길이, 엇갈린 두 겹인지 */
const ZEBRA: [Pt, Pt, number, Pt, number, boolean][] = ([[[28560.1, -30589.4], [28565.2, -30592.3], 8, [0.55, 0.835], 1.75, true], [[28579.7, -30593.2], [28586.5, -30580.6], 18, [0.88, -0.475], 1.85, true], [[28577.6, -30563.2], [28582.4, -30566], 8, [0.55, 0.835], 1.75, true], [[28614.8, -30605], [28620.2, -30610], 10, [0.62, 0.78], 2, false], [[28490.8, -30835.1], [28502.7, -30830], 14, [0.33, -0.944], 1.9, true]] as [Pt, Pt, number, Pt, number, boolean][]).map(([a, b, ...r]) => [W0([a])[0], W0([b])[0], ...r]);
const ISLE = W0([[28571.4, -30586.6], [28572, -30587.3], [28579.2, -30587.1], [28580, -30586.3], [28579.6, -30584.7], [28575.5, -30580.9], [28574, -30580.8], [28572.2, -30584]]);
/** 강촌교 남쪽 어귀(54.3km)의 건널목, 멈춤 줄, 붉은 바닥. 길 높이에 맞춰 깐다 */
const GATE = { from: 54285, to: 54330, red: [[2.2, W0([[28493.6, -30844.6], [28492, -30840.4], [28491.4, -30837.8]])], [1.9, W0([[28491.4, -30837.4], [28495, -30836.6], [28498.6, -30835.2]])]] as [number, Pt[]][], white: [[0.42, W0([[28493.4, -30839.6], [28496.2, -30838.4]])], [0.42, W0([[28491.7, -30829.6], [28494.8, -30828.6]])]] as [number, Pt[]][] };
/** 다리와 땅 사이의 이음쇠 */
const JOINT = W0([[28612.6, -30618.6], [28621.2, -30610.2]]);

/** 다리 밑 개울과 그 아래 넓은 물(참고 자료의 물가). 물 높이는 길에서 2.7m 아래로 어림했다 */
const POND: Pt[] = ([[-64, -73], [-60, -74], [-48, -60], [-36, -48], [-24, -37], [-12, -28], [2, -24], [9, -26.4], [16, -23], [20, -16], [36, -7], [50, 9], [57, 20], [66, 30], [75, 42], [73, 48], [62, 38], [50, 31], [43, 30.6], [34, 24], [24, 17], [12, 6], [5, -4], [-3, -11], [-14, -22], [-27, -33], [-39, -44], [-52, -58]] as Pt[]).map(([x, z]) => [x + 36.57, z - 11.76]);
const POND_Y = -2.7;
/** 물 위 디딤돌 줄(참고 자료의 흰 점): 반달꼴 하나와 건너는 줄 하나 */
const STONES: Pt[][] = ([[[35, -6], [32, -2], [31, 3], [32, 8], [36, 12], [41, 13.4], [46, 12], [50, 8.6]], [[45, 31], [58, 18]]] as Pt[][]).map((l) => l.map(([x, z]): Pt => [x + 36.57, z - 11.76]));

const inside = (pts: readonly Pt[], x: number, z: number) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on; } return on; };
const gapTo = (pts: readonly Pt[], x: number, z: number) => { let m = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[j], u = pts[i][0] - a, v = pts[i][1] - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1); m = Math.min(m, Math.hypot(x - a - u * t, z - b - v * t)); } return m; };
const centre = (route: Route, off: number) => (AT < off || AT > off + route.length ? null : route.at(AT - off));
/** 마을 앞길을 따라 간 거리 t(남동쪽 +)와 길에서 남서쪽으로 떨어진 거리 w */
const street = (x: number, z: number): Pt => [(x + 30) * 0.5 + (z - 10) * 0.866, -(x + 30) * 0.866 + (z - 10) * 0.5];

/** 마을이 앉은 땅. 고도 자료는 둘레 산에 끌려 올라가 마을 자리까지 비탈이므로, 앞길에서 완만히 오르는 터로 고르고 뒤에서 산으로 잇는다(오르는 정도는 어림) */
export function villageGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  const c = centre(route, off); if (!c) return null;
  return (x, z, y) => {
    const X = x - c.x, Z = z - c.z; if (X > -36 && X < 120 && Z > -94 && Z < 45) { const g = gapTo(POND, X, Z), d = inside(POND, X, Z) ? -g : g; if (d < 4.5) { const h = route.nearest(x, z, 12); y = lerp(y, Math.min(y, c.y + POND_Y - 0.6), smoothstep(4.5, -0.3, d) * (h ? smoothstep(4.5, 9, h.d) : 1)); } }
    if (X < -175 || X > 80 || Z < -170 || Z > 130) return y; const [t, w] = street(X, Z), east = t < 0 ? 4 : lerp(4, -40, smoothstep(0, 14, t));
    const k = smoothstep(-140, -124, t) * smoothstep(106, 78, t) * smoothstep(t < 14 ? east - 4 : -58, east, w) * smoothstep(70, 44, w); if (k <= 0) return y;
    const h = route.nearest(x, z, 60); if (h && h.d < 4) return y; const base = h && t < 20 ? lerp(h.y, c.y, smoothstep(0, 20, t)) : c.y, to = base - 0.05 + Math.max(0, t - 8) * 0.018 + Math.max(0, w - 8) * 0.05;
    return lerp(y, to, k * (h ? smoothstep(4, 8, h.d) : 1));
  };
}
/** 풀과 나무를 두지 않을 자리: 바닥, 집 둘레, 다리, 마을 터 */
export function villageClear(route: Route, off: number): (x: number, z: number) => boolean {
  const c = centre(route, off); if (!c) return () => false;
  return (x, z) => {
    const X = x - c.x, Z = z - c.z; if (X < -170 || X > 125 || Z < -335 || Z > 100) return false; const [t, w] = street(X, Z); if (t > -124 && t < 78 && w > 3 && w < 40) return true;
    return PADS.some((p) => inside(p.pts, X, Z) || gapTo(p.pts, X, Z) < 0.35) || HOUSES.some(([a, b, L, W, d]) => { const q = (d * Math.PI) / 180, u = (X - a) * Math.cos(q) + (Z - b) * Math.sin(q), v = -(X - a) * Math.sin(q) + (Z - b) * Math.cos(q); return Math.abs(u) < L / 2 + 0.8 && Math.abs(v) < W / 2 + 0.8; }) || inside(BRIDGE, X, Z) || inside(POND, X, Z);
  };
}
/** 개울을 건너는 다리의 네 귀: 남서쪽 둘, 북동쪽 둘 */
const BRIDGE: Pt[] = [[16, -34], [25.5, -19.5], [65.4, -57.7], [56.5, -71.5]];

export interface VillageKit { skin: (k: PadKind) => [THREE.Material, number]; mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; solid: THREE.Material; height: (x: number, z: number) => number }
export function buildVillage(route: Route, off: number, kit: VillageKit) {
  const c = centre(route, off); if (!c) return;
  // ---- 바닥: 다각형을 삼각형으로 나누고 1.6m 아래로 잘게 쪼개 땅을 따라 깐다. 길 옆 6m 는 길 높이 ----
  const at = (X: number, Z: number, rise: number) => { const x = c.x + X, z = c.z + Z, h = route.nearest(x, z, 10), g = kit.height(x, z) + 0.05; return (h ? lerp(h.y + 0.002, Math.max(g, h.y - 0.4), smoothstep(5, 10, h.d)) : g) + rise; };
  for (const p of PADS) {
    const [m, k] = kit.skin(p.kind), v = p.pts.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = [], uv: number[] = []; if (THREE.ShapeUtils.area(v) > 0) v.reverse();
    const cut = (a: THREE.Vector2, b: THREE.Vector2, d: THREE.Vector2) => { const e = [a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)], i = e.indexOf(Math.max(...e)); if (e[i] < 2.2) { /* 빈터 끝이 마을 비탈을 타고 올라 조각나 비친다: 가파른 조각은 깔지 않는다 */ if (p === PADS[0]) { const h = [a, b, d].map((q) => at(q.x, q.y, 0)); if (Math.max(...h) - Math.min(...h) > 0.2 * e[i]) return; } for (const q of [a, b, d]) { pos.push(c.x + q.x, at(q.x, q.y, p.rise ?? 0), c.z + q.y); uv.push(q.x / k, q.y / k); } return; } const q = [a, b, d], A = q[i], B = q[(i + 1) % 3], C = q[(i + 2) % 3], M = A.clone().add(B).multiplyScalar(0.5); cut(A, M, C); cut(M, B, C); };
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(v, [])) cut(v[i], v[j], v[l]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < pos.length; i += 9) for (let q = 0; q < 3; q++) [pos[i + 3 + q], pos[i + 6 + q]] = [pos[i + 6 + q], pos[i + 3 + q]]; for (let i = 0; i < uv.length; i += 6) for (let q = 0; q < 2; q++) [uv[i + 2 + q], uv[i + 4 + q]] = [uv[i + 4 + q], uv[i + 2 + q]]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); }
    { const q = g.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, 0, 1, 0); } // 조각마다 밝기가 달라 보이지 않게 위를 본다
    kit.mesh(g, m).userData.floor = true;
  }

  // ---- 네거리의 칠: 붉은 자전거길 띠, 건널목, 멈춤 줄, 세모섬 ----
  {
    const flat = (color: string, k = -5) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k * 3 }), pos: Record<string, number[]> = { white: [], gold: [], red: [], joint: [] };
    const deckY = Math.max(at(16.6, -33, 0), at(21, -27, 0), at(25, -20.6, 0)) + 0.012;
    const high = (X: number, Z: number) => { const h = Z < -200 ? nearestIn(route, c.x + X, c.z + Z, GATE.from - off, GATE.to - off) : null; return h ? h.y + 0.004 : Math.max(at(X, Z, 0), inside(BRIDGE, X, Z) ? deckY : -1e9); };
    /** 꺾은 선을 폭 w 의 띠로, 1.2m 마다 바닥에 붙인다 */
    const strip = (o: number[], l: readonly Pt[], w: number, up: number) => {
      const q: Pt[] = []; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [d, e] = l[i], n = Math.ceil(Math.hypot(d - a, e - b) / 1.2); for (let j = i > 1 ? 1 : 0; j <= n; j++) q.push([lerp(a, d, j / n), lerp(b, e, j / n)]); }
      const e = q.map(([x, z], i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / L) * (w / 2), v = ((b[0] - a[0]) / L) * (w / 2); return [[x - u, z - v], [x + u, z + v]].map(([X, Z]) => [c.x + X, high(X, Z) + up, c.z + Z]); });
      for (let i = 1; i < e.length; i++) for (const p of [e[i - 1][0], e[i - 1][1], e[i][0], e[i - 1][1], e[i][1], e[i][0]]) o.push(...p);
    };
    for (const [w, l] of [...RED, ...GATE.red]) strip(pos.red, l, w, 0.035); for (const [w, l] of [...WHITE, ...GATE.white]) strip(pos.white, l, w, 0.05); for (const [w, l] of GOLD) strip(pos.gold, l, w, 0.05);
    for (const [a, b, n, [u, v], len, two] of ZEBRA) for (let i = 0; i < n; i++) for (const e of two ? [-1, 1] : [0]) { const t = (i + (e < 0 ? 0.25 : e > 0 ? 0.75 : 0.5)) / n, x = lerp(a[0], b[0], t) + (u * e * (len + 0.2)) / 2, z = lerp(a[1], b[1], t) + (v * e * (len + 0.2)) / 2; strip(pos.white, [[x - (u * len) / 2, z - (v * len) / 2], [x + (u * len) / 2, z + (v * len) / 2]], 0.42, 0.05); }
    strip(pos.joint, JOINT, 0.4, 0.05); strip(pos.white, JOINT.map(([x, z]): Pt => [x + 0.2, z + 0.2]), 0.1, 0.06);
    const k = 4, red = flat('#9e4a38'); for (const [n, m] of [['red', red], ['white', flat('#d6d6d0', -6)], ['gold', flat('#c39a3c', -6)], ['joint', flat('#54524d')]] as const) { const p = pos[n], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((x, i) => (i % 3 === 0 ? [(x - c.x) / k, (p[i + 2] - c.z) / k] : [])), 2)); kit.mesh(g, m).userData.floor = true; }
    // 세모섬: 옅은 턱을 두른 흙바닥에 돌과 낮은 떨기 몇 무더기(높이는 어림)
    const y = at(28575.5 - 28597.7, -30584.5 + 30589.8, 0), g: THREE.BufferGeometry[] = [], v = ISLE.map(([x, z]) => new THREE.Vector2(x, -z)), soil = new THREE.ExtrudeGeometry(new THREE.Shape(v), { depth: 0.55, bevelEnabled: false }).rotateX(-Math.PI / 2); soil.deleteAttribute('uv');
    g.push(tint(soil, '#8d8370', T(0, -0.43, 0))); for (let i = 0; i < ISLE.length; i++) { const [a, b] = ISLE[i], [d, e] = ISLE[(i + 1) % ISLE.length], L = Math.hypot(d - a, e - b); g.push(box(L + 0.16, 0.6, 0.2, '#c2bcae', T((a + d) / 2, -0.12, (b + e) / 2, -Math.atan2(e - b, d - a)))); }
    for (const [x, z, r, col] of [[28573, -30585.6, 0.34, '#5d6a3f'], [28574.2, -30584.4, 0.3, '#8c887c'], [28575.4, -30585.6, 0.42, '#55643a'], [28576, -30584.2, 0.32, '#a09b8e'], [28576.8, -30585.4, 0.36, '#617043'], [28574.8, -30582.6, 0.3, '#5d6a3f'], [28577.8, -30585.8, 0.28, '#8c887c']] as const) g.push(tint(new THREE.IcosahedronGeometry(r, 1), col, T(x - 28597.7, 0.12 + r * 0.45, z + 30589.8)));
    kit.mesh(merge(g.map((q) => q.applyMatrix4(T(c.x, y, c.z)))), kit.solid, true);
  }

  // ---- 집 ----
  const cells = new Map<string, THREE.BufferGeometry[]>(), add = (x: number, z: number, g: THREE.BufferGeometry[], m: THREE.Matrix4) => { const k = `${Math.floor(x / 60)}|${Math.floor(z / 60)}`, l = cells.get(k) ?? []; cells.set(k, l); for (const p of g) l.push(p.applyMatrix4(m)); };
  const put = (x: number, z: number, deg: number, y: number, g: THREE.BufferGeometry[]) => add(x, z, g, T(c.x + x, y, c.z + z, (-deg * Math.PI) / 180));
  const windows = (g: THREE.BufferGeometry[], L: number, W: number, h: number) => { for (let y = 1.5; y < h - 0.6; y += 2.9) for (const [A, B, side] of [[L, W, 0], [W, L, 1]] as const) { const n = Math.max(1, Math.round(A / 3.6)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = -A / 2 + ((i + 0.5) * A) / n, w = Math.min(1.8, (A / n) * 0.55); for (const [a, b, o, col] of [[w + 0.18, 1.33, 0.03, '#e2e2dd'], [w, 1.15, 0.06, '#414c52']] as const) g.push(side ? box(o * 2, b, a, col, T((e * B) / 2, y, u)) : box(a, b, o * 2, col, T(u, y, (e * B) / 2))); } } };
  for (const [x, z, L, W, deg, h, wall, roof, kind = 'flat'] of HOUSES) if (kind !== 'own') {
    const y = kit.height(c.x + x, c.z + z), g: THREE.BufferGeometry[] = [box(L, h + 2.4, W, wall, T(0, h / 2 - 1.2, 0))];
    if (kind === 'gable') { const long = L >= W, A = long ? W : L, B = long ? L : W, up = Math.min(1.7, A * 0.16), r = long ? Math.PI / 2 : 0, q = Math.atan2(up, A / 2), k = Math.hypot(up, A / 2) + 0.42; g.push(gable(A, B - 0.1, up, wall, T(0, h - 0.02, 0, r))); for (const e of [-1, 1]) g.push(box(k, 0.14, B + 0.7, roof, T((e * (A / 2 + 0.36 * Math.cos(q))) / 2, up / 2 - 0.18 * Math.sin(q) + 0.08, 0, 0, 0, -e * q)).applyMatrix4(T(0, h, 0, r))); }
    else { g.push(box(L + 0.3, 0.2, W + 0.3, kind === 'rim' ? '#d6d6d0' : roof, T(0, h + 0.1, 0))); if (kind === 'rim') { g.push(box(L - 0.2, 0.22, W - 0.2, roof, T(0, h + 0.33, 0))); for (const e of [-1, 1]) g.push(box(L + 0.3, 0.5, 0.25, wall, T(0, h + 0.4, (e * W) / 2)), box(0.25, 0.5, W + 0.3, wall, T((e * L) / 2, h + 0.4, 0))); } }
    windows(g, L, W, h); put(x, z, deg, y, g);
  }
  // 붉은 지붕 집의 초록 차양
  put(-4.2, -35.4, 41.8, kit.height(c.x - 4.2, c.z - 35.4), [box(14.5, 0.1, 3, '#5fae6a', T(0, 2.75, 0, 0, -0.1)), ...[-7, -2.3, 2.3, 7].map((x) => cyl(0.04, 0.04, 2.8, 8, '#8d9290', T(x, 1.3, -1.35)))]);
  // 끝이 둥근 가게: 돌 기단 위에 흰 기둥과 통유리, 내민 콘크리트 처마, 짙은 띠와 가는 옥색 줄(2025-04 참고 자료). 뒤채는 참고 자료의 바닥꼴
  {
    const y = kit.height(c.x + 5, c.z + 20) - 0.05, white = '#e3e4e0', deg = 61, F = 1.25, g: THREE.BufferGeometry[] = [cyl(7.2, 7.35, 2.2, 40, '#837e72', T(0, F - 1.1, 0)), cyl(7.25, 7.25, 0.12, 40, '#a9a598', T(0, F, 0)), cyl(5.9, 5.9, 0.5, 40, white, T(0, F + 0.25, 0)), cyl(5.84, 5.84, 2, 40, '#39474b', T(0, F + 1.4, 0)), cyl(5.95, 5.95, 0.42, 40, '#9fb4b6', T(0, F + 0.72, 0)), cyl(7.3, 7.15, 0.3, 40, '#c9c4b7', T(0, F + 2.5, 0)), cyl(6.75, 6.75, 1.05, 40, '#38323a', T(0, F + 3.15, 0)), cyl(6.79, 6.79, 0.13, 40, '#4fa9ae', T(0, F + 3.42, 0)), cyl(6.8, 6.8, 0.1, 40, '#d6d3c9', T(0, F + 3.72, 0)), cyl(6.1, 6.1, 0.1, 40, '#e9ecea', T(0, F + 3.78, 0)), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return box(0.62, 2.4, 0.3, white, T(5.95 * Math.cos(a), F + 1.2, 5.95 * Math.sin(a), Math.PI / 2 - a)); })];
    put(1, 14.5, deg, y, g); const b: THREE.BufferGeometry[] = [box(17.5, 6, 11, white, T(0, 1.9, 0)), box(17.9, 0.16, 11.4, '#eceeec', T(0, 4.95, 0)), box(6, 5.6, 6, white, T(-10.5, 1.9, 0)), box(17.7, 0.8, 11.2, '#4a444a', T(0, 4.4, 0))]; windows(b, 17.5, 11, 4.2); put(10.3, 30.2, deg, y, b);
  }
  // 흰 숙소(54.14km 왼쪽): 둥근 앞채와 각진 뒤채, 길 쪽의 낮은 담채
  {
    const y = kit.height(c.x - 99.5, c.z - 75), white = '#dfe0dc', g: THREE.BufferGeometry[] = [cyl(8.4, 8.4, 11.5, 36, white, T(0, 4, 0)), cyl(8.6, 8.6, 0.4, 36, '#eceeec', T(0, 9.9, 0)), box(13, 11.5, 12, white, T(-8.6, 4, 4.4)), box(13.4, 0.4, 12.4, '#eceeec', T(-8.6, 9.9, 4.4))];
    /* 앞면은 1층 기둥 뒤의 통유리, 돌 띠, 그 위 두 층 반의 푸른 유리벽(2015-08 참고 자료) */ g.push(cyl(8.43, 8.43, 2.5, 48, '#333f3e', T(0, 1.4, 0)), cyl(8.75, 8.75, 0.75, 48, '#a79f92', T(0, 3.1, 0)), cyl(8.46, 8.46, 5.7, 48, '#5b7d79', T(0, 6.35, 0)), cyl(8.62, 8.62, 0.7, 48, '#c9c5bb', T(0, 9.45, 0)), ...[4.6, 5.9, 7.2, 8.4].map((h) => cyl(8.52, 8.52, 0.09, 48, '#b9c2be', T(0, h, 0))), ...Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return box(0.12, 5.7, i % 5 ? 0.09 : 0.9, i % 5 ? '#b9c2be' : '#a79f92', T(8.47 * Math.cos(a), 6.35, 8.47 * Math.sin(a), -a)); }), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return box(0.4, 2.8, 0.5, '#a79f92', T(8.4 * Math.cos(a), 1.4, 8.4 * Math.sin(a), -a)); }));
    for (const h of [1.6, 4.6, 7.6]) { for (const u of [-13, -9.4, -5.8]) g.push(box(1.8, 1.4, 0.12, '#46525a', T(u, h, 10.42))); }
    put(-99.5, -75, 0, y, g); const b = [box(19, 3.8, 4.6, white, T(0, 0.8, 0)), box(19.4, 0.2, 5, '#eceeec', T(0, 2.8, 0))]; windows(b, 19, 4.6, 2.7); put(-94.5, -62.6, -39, kit.height(c.x - 94.5, c.z - 62.6), b);
  }
  // 둥근 마당 북쪽의 흰 지붕, 빈 밭을 두른 담
  put(33.2, -86.6, 20, kit.height(c.x + 33, c.z - 86.6), [box(11, 0.25, 5, '#e6e8e5', T(0, 4, 0, 0, 0.12)), ...[-5, 0, 5].flatMap((x) => [-2.1, 2.1].map((z) => cyl(0.08, 0.08, 5, 8, '#b9bcba', T(x, 1.5, z))))]);
  { const P: Pt[] = [[-100.2, -38], [-100, -50.6], [-83.5, -59.6], [-75, -45]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [d, e] = P[i], n = Math.ceil(Math.hypot(d - a, e - b) / 4); for (let j = 0; j < n; j++) { const s = (j + 0.5) / n, x = lerp(a, d, s), z = lerp(b, e, s); put(x, z, (Math.atan2(e - b, d - a) * 180) / Math.PI, kit.height(c.x + x, c.z + z), [box(Math.hypot(d - a, e - b) / n + 0.05, 2, 0.25, '#77746c', T(0, 0.4, 0))]); } } }

  // ---- 다리 밑 개울물과 디딤돌 ----
  {
    const v = POND.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = []; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of t) pos.push(c.x + v[i].x, c.y + POND_Y, c.z + v[i].y);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); kit.mesh(g, brookSkin('#26342f', false, true));
    for (const l of STONES) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [d, e] = l[i], L = Math.hypot(d - a, e - b), n = Math.max(1, Math.round(L / 1.5)); for (let j = 0; j < n; j++) put(lerp(a, d, j / n), lerp(b, e, j / n), (Math.atan2(e - b, d - a) * 180) / Math.PI, c.y + POND_Y, [box(0.85, 1.1, 1, '#c4c1b6', T(0, -0.25, 0))]); }
  }

  // ---- 개울을 건너는 콘크리트 다리 ----
  {
    const [a, b, d, e] = BRIDGE, y0 = Math.max(at(16.6, -33, 0), at(21, -27, 0), at(25, -20.6, 0)) + 0.012, y1 = Math.max(y0 - 0.2, at(62.4, -65.6, 0)), deck: number[] = [], P = (u: number, v: number, dy = 0): [number, number, number] => { const l: Pt = [lerp(a[0], e[0], u), lerp(a[1], e[1], u)], r: Pt = [lerp(b[0], d[0], u), lerp(b[1], d[1], u)]; return [c.x + lerp(l[0], r[0], v), lerp(y0, y1, u) + dy, c.z + lerp(l[1], r[1], v)]; };
    const quad = (p: [number, number, number][], g: number[]) => { for (const i of [0, 1, 2, 0, 2, 3]) g.push(...p[i]); }, body: number[] = [], line: number[] = [], n = 14, [m] = kit.skin('cream'), uv: number[] = [];
    for (let i = 0; i < n; i++) { const u = i / n, w = (i + 1) / n; quad([P(u, 0), P(u, 1), P(w, 1), P(w, 0)], deck); for (const [q, r] of [[u, 0], [u, 1], [w, 1], [u, 0], [w, 1], [w, 0]]) uv.push((q * 54) / 8, (r * 16) / 8); quad([P(u, 0, -1.3), P(w, 0, -1.3), P(w, 1, -1.3), P(u, 1, -1.3)], body); quad([P(u, 0), P(w, 0), P(w, 0, -1.3), P(u, 0, -1.3)], body); quad([P(u, 1), P(u, 1, -1.3), P(w, 1, -1.3), P(w, 1)], body); if (i % 2 === 0) quad([P(u, 0.41, 0.012), P(u, 0.418, 0.012), P(w, 0.418, 0.012), P(w, 0.41, 0.012)], line); quad([P(u, 0.78, 0.012), P(u, 0.787, 0.012), P(w, 0.787, 0.012), P(w, 0.78, 0.012)], line); }
    const make = (p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }, top = make(deck); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); kit.mesh(top, m).userData.floor = true;
    kit.mesh(make(body), new THREE.MeshStandardMaterial({ color: '#8f8b80', roughness: 0.9, side: THREE.DoubleSide }), true); kit.mesh(make(line), new THREE.MeshStandardMaterial({ color: '#d9d7cd', roughness: 0.7, side: THREE.DoubleSide }));
    const deg = (Math.atan2(-37.5, 39.2) * 180) / Math.PI; for (const u of [0.02, 0.34, 0.66, 0.98]) { const [x, y, z] = P(u, 0.5); put(x - c.x, z - c.z, deg, y, [box(u > 0.1 && u < 0.9 ? 1.2 : 2, 5.6, 15.4, '#8a867b', T(0, -4, 0)), box(1.8, 0.7, 16, '#96928a', T(0, -1.6, 0))]); }
    // 난간: 옅은 쇠기둥 2.4m 마다와 가로대 둘. 모양은 어림
    for (const v of [0.008, 0.992]) for (let i = 0; i < 23; i++) { const p = new THREE.Vector3(...P(i / 23, v)), q = new THREE.Vector3(...P((i + 1) / 23, v)), l = p.distanceTo(q), a_ = Math.atan2(q.z - p.z, q.x - p.x), g = [box(0.09, 1.15, 0.09, '#b4b8b7', T(0, 0.55, 0)), box(l, 0.18, 0.3, '#a5a197', T(l / 2, 0.09, 0)), ...[0.62, 1.1].map((y) => box(l, 0.07, 0.07, '#c3c7c5', T(l / 2, y, 0)))]; add(p.x - c.x, p.z - c.z, g, T(p.x, p.y, p.z, -a_)); }
  }
  for (const g of cells.values()) kit.mesh(merge(g), kit.solid, true);
}
