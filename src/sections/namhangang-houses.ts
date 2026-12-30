import { onto } from './namhangang-seomgang';
import type { HouseSite } from '../core/house-sites';
import { E } from './namhangang-chungju-kit';
import { MID_HOUSES, MID_WORKS, MID_YARDS } from './namhangang-houses-mid';
import { LATE_RELIEF } from './namhangang-houses-late';
import type { SectionDef, PaveKind, ReliefDef, WaysideDef } from './types';

/** 남한강 67.6~128km 길가 건물과 그 마당. 모형은 scripts/assets/buildings_namhangang_east.py.
 *  자리와 바닥꼴, 지붕 색은 참고 자료(2026-12), 벽과 창과 높이는 참고 자료(강천면 2026-09, 부론면 2025-04)에서 쟀다. 터의 높이는 참고 자료에서 어림했다 */
const EAST = 'namhangang-east', FAR: [number, number] = [150, 90];
export const EAST_HOUSES: HouseSite[] = [
  // 244번 왼쪽 옹벽 위의 세 집과 울타리
  { model: 'cream244', kit: EAST, ground: true, at: [33306.8, 31790, 0], foot: [-6, 6, -16, -5], plots: [[-16, 7, -18.5, 14, 1.6], [10, 28.5, -13, 23, 2.7], [33, 57, -10, 15, 5]], far: FAR },
  { model: 'white244', kit: EAST, ground: true, at: [33325.8, 31780, 0], foot: [-1, 9.6, 0, 12], far: FAR }, { model: 'metal244', kit: EAST, ground: true, at: [33342.8, 31789, 6], foot: [-4, 19.4, 0.5, 14.4], far: FAR }, { model: 'fence244', kit: EAST, at: [33306.8, 31809.6, -6], far: [120, 70] },
  // 246번 왼쪽 언덕 위의 집들
  { model: 'home246', kit: EAST, ground: true, at: [33518, 32303, 60], foot: [-9, 27, -7, 7], plot: [-11, 28, -9, 9, 0.8], far: FAR }, { model: 'white246', kit: EAST, ground: true, at: [33556.2, 32337.7, 250], foot: [-8, 8, -6.4, 6.4], plot: [-9, 9, -10, 7.5, 2.4], far: FAR },
  { model: 'red246', kit: EAST, ground: true, at: [33584, 32375, -25], foot: [-7, 6, -6.6, 9.4], plot: [-8, 7, -8, 10, 3], far: FAR }, { model: 'blue246', kit: EAST, ground: true, at: [33552, 32386, -10], foot: [-4.4, 4.4, -3.4, 3.4], plot: [-5, 5, -4, 4, 1.7], far: FAR },
  // 251번 오른쪽의 흰 돌판, 262번 왼쪽의 고물 마당
  { model: 'stones251', kit: EAST, ground: true, at: [34033, 33488, 300], foot: [-3, 3.6, 0.1, 1], plot: [-8, 5, -3.5, 2, -0.5], far: [110, 70] }, { model: 'yard262', kit: EAST, at: [35781, 32570, 0], plot: [4, 20, 27, 44, 0.5], far: [110, 70] },
  // 264번 오른쪽: 기와 대문과 흰 난간 담, 이층집, 옆의 평지붕 건물
  { model: 'gate264', kit: EAST, ground: true, at: [36176, 32440, 8.6], plots: [[-26, 10, -18, 24, -0.3], [12, 41, -15, 20, -0.3]], far: [120, 70] }, { model: 'house264', kit: EAST, ground: true, at: [36176, 32440, 8.6], foot: [-13, 0.6, -17, -6.6], far: FAR }, { model: 'diner264', kit: EAST, ground: true, at: [36176, 32440, 8.6], foot: [14.6, 40, -13.6, -2.6], far: FAR },
  // 82.04km 흥원창 자리: 길 양쪽에 반씩 선 나무 돛배, 물결 무늬 마당, 찻길 쪽 옹벽
  { model: 'ship82', kit: EAST, s: onto(82044), lat: 0, foot: [-9.3, -2.9, -1, 7.4], plots: [[-8.6, 9.6, -9, 12.5, -0.13]], far: [170, 100] }, { model: 'yard82', kit: EAST, s: onto(82044), lat: 0, floor: true, far: [170, 100] }, { model: 'wall82', kit: EAST, s: onto(82044), lat: 0, far: [110, 70] },
  ...MID_HOUSES,
];

/** 기준점에서 잰 [동, 북] 을 지도 좌표로 */
const yard = (x: number, z: number, from: number, to: number) => (mat: PaveKind, pts: [number, number][], up = 0): WaysideDef => ({ kind: 'patch', mat, from, to, xz: [pts.flatMap(([e, n]) => [x + e, z - n])], ...(up ? { up } : {}) });
const A = yard(33306.8, 31790, 71290, 71380), B = yard(33530, 32330, 71860, 71990), D = yard(36176, 32440, 77370, 77450), F = yard(38919, 34504, 82020, 82060);
const GROUND: WaysideDef[] = [
  A('till', [[-17, -1], [6, -1], [6, 10], [-17, 10]]), A('concrete', [[-12, -14.5], [-9, -3], [-6.6, -3], [-6.6, -17.4], [6, -17.4], [6, -18.3], [-10.8, -19.5]]), A('dirt', [[8.5, 12], [10, -15.5], [24, -14.5], [25.5, 4], [18.4, 9.4], [15, 14]]), A('till', [[26.6, -14], [32, -13.4], [32, -3], [26.6, -3]]), A('concrete', [[37.6, 1.6], [48, 0.6], [48, 6], [38, 6]]),
  B('dirt', [[-20, 10], [-15, 17.5], [-7, 20.5], [-4, 13], [1, 4], [-11, -2], [-16, 5]]), B('cream', [[-41, 34], [-37.5, 34.5], [-32, 22], [-20, 11], [-22.5, 8.4], [-34.5, 19.6]]), B('cream', [[27, 6], [32, 7], [41, -14], [35, -15.4], [31, -2]]), B('till', [[-19, -20], [-2, -13], [5, -28], [30, -24], [42, -37], [27, -43], [-9, -50]]), B('till', [[-5, 40], [8, 44], [20, 10], [12, 6]]),
  D('dirt', [[-40.2, 40.7], [-28.4, 38.4], [-16.7, 36.4], [-4.9, 34.5], [7.0, 32.5], [18.8, 30.6], [30.6, 28.8], [31.2, 32.7], [19.4, 34.5], [7.6, 36.4], [-4.2, 38.4], [-16.1, 40.3], [-27.7, 42.3], [-39.5, 44.5]]),
  D('cream', [[11.6, 21], [17, 20.2], [18, 12], [28, 9.5], [33, 14], [35, 17.4], [41, 16.2], [41, 0], [31.4, -0.6], [31, -4.8], [13.8, -3.6], [13, -17], [40, -20], [40, -22], [4, -20], [3, -6], [10.4, 0]]), D('brick', [[2.2, 26], [5.4, 25.6], [4.6, 22], [2, 14], [-0.6, 5], [-3, 5], [0, 14]]), D('cream', [[-3, 5], [-1, 5], [4, -1], [4, -20], [1.4, -19.6], [1.4, -6], [-3, -2]]),
  F('asphalt', [[-4.4, 17.6], [-1, 16.8], [4, 17.2], [7, 19.5], [16, 23], [17, 12], [11.2, 11.8], [9.4, 12.9], [6.6, 13.9], [2.4, 13.9], [0, 12], [-1.4, 8.4]]), F('concrete', [[-5, 6.9], [-8.6, 1.6], [-11, -4], [-11, -7], [-9, -9.6], [-5, -11.6], [2.8, -14.6], [0.4, -8.6], [-2.6, 0.4]]), F('dirt', [[11.4, 12], [11.6, 4], [11.8, 0], [11.4, -5], [10, -9.6], [8.6, -13], [12, -22], [18, -22], [15, -8], [14.4, 2], [15.4, 10]]), F('concrete', [[1.2, 4.2], [9, 7.4], [9.6, 4], [9.6, -5], [7.4, -11], [6.1, -11.4], [4, -6]]),
];
type Tree = [s: number, lat: number, h: number, species: Extract<WaysideDef, { kind: 'trees' }>['species']];
/** 마당과 집 둘레의 나무(참고 자료의 수관, 참고 자료의 갈래와 키) */
const TREES: Tree[] = [
  // 244
  [71367.0, -61.2, 4.6, 'broad-tree'], [71347.0, -59.7, 3.2, 'young-zelkova'], [71332.0, -61.9, 5.6, 'spread-pine'], [71335.0, -58.5, 4.4, 'broad-tree'], [71370.0, -69.9, 2.4, 'young-zelkova'], [71343.0, -12.0, 2.6, 'young-zelkova'], [71349.0, -9.8, 2.4, 'young-zelkova'], [71327.0, -40.6, 3.2, 'broad-tree'],
  // 246
  [71886.0, -76.9, 8.5, 'broad-tree'], [71898.0, -50.6, 5, 'broad-tree'], [71902.0, -44.5, 5.4, 'broad-tree'], [71952.0, -70.0, 8.4, 'broad-tree'], [71956.0, -66.1, 7, 'broad-tree'], [71962.0, -70.7, 7.6, 'broad-tree'], [71938.0, -71.3, 6.5, 'spread-pine'], [71935.0, -77.0, 6, 'broad-tree'], [71938.0, -84.5, 6.2, 'broad-tree'], [71942.0, -34.3, 6, 'broad-tree'], [71950.0, -27.0, 6.4, 'broad-tree'], [71989.0, -76.6, 3.4, 'broad-tree'],
  // 262
  [76699.0, -11.6, 6.2, 'cherry-tree'], [76706.0, -10.7, 5.6, 'cherry-tree'],
  // 264
  [77384.0, 11.6, 6, 'spread-pine'], [77390.0, 12.2, 5.4, 'spread-pine'], [77395.0, 10.4, 5.2, 'spread-pine'], [77405.0, 9.3, 5, 'spread-pine'], [77395.0, 19.5, 4.6, 'spread-pine'], [77404.0, 21.5, 4.2, 'spread-pine'], [77411.0, 23.9, 4.4, 'spread-pine'], [77417.0, 10.4, 7, 'spread-pine'], [77421.0, 12.3, 7.4, 'spread-pine'], [77425.0, 9.6, 8, 'layer-pine'], [77430.0, 11.8, 5, 'spread-pine'], [77372.0, 39.5, 8, 'broad-tree'], [77377.0, 41.6, 7.4, 'broad-tree'], [77371.0, 44.0, 7, 'broad-tree'],
  // 82
  [82035.0, -6.1, 2.8, 'spread-pine'],
];
/** 264번 담 안쪽의 떨기와 옆 주차 마당 앞 화단 */
const HEDGES: WaysideDef[] = ([[77378, 77396.6, 6.3, 8.2, 1.4], [77404.6, 77411, 6.3, 8, 1.4], [77414, 77433, 5.4, 8.4, 0.9]] as const).map(([from, to, a, b, h]) => ({ kind: 'green', from, to, lat: [a, b], h, leaf: 'bush' }));
/** 262번 오른쪽 난간 너머 도랑가의 우거진 덤불(2026-09 참고 자료. 참고 자료에서는 폭 10m 남짓이고 그 너머는 밭이다), 82.0km 강 쪽 비탈의 마른 덤불 */
const BANKS: WaysideDef[] = [
  ...([[76640, 76740, 5, 9, 2.6], [76646, 76736, 9, 14, 3.6]] as const).map(([from, to, a, b, h]): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf: 'thicket' })), ...Array.from({ length: 13 }, (_, i): WaysideDef => ({ kind: 'trees', from: 76642 + i * 7.6, to: 76642.5 + i * 7.6, lat: 10.5 + ((i * 7) % 5) * 0.9, gap: 1, size: 4.6 + ((i * 5) % 4) * 0.6, species: i % 3 ? 'spread-tree' : 'broad-tree', beside: true })),
  { kind: 'green', from: 81930, to: 82028, lat: [6.5, 20], h: 0.8, leaf: 'dry' },
];
/** 82.0km 들머리: 오른쪽 파란 난간을 마당의 유리 난간까지 잇고, 왼쪽 찻길가에 전봇대와 가로등을 세운다 */
export const HOUSE_WORKS: NonNullable<SectionDef['works']> = [E('azure', 82026, 82036, 2.9), E('pole', 82041, 82041, -15.8), { type: 'lamp', from: 82037, to: 82037, lat: -14.9, h: 6.4, arm: 1.1 }, ...MID_WORKS];
const mown = (from: number, to: number, a: number, b: number): WaysideDef => ({ kind: 'mown', from, to, lat: [a, b] });
export const HOUSE_YARDS: WaysideDef[] = [mown(71305, 71385, -90, -12), mown(71880, 72000, -130, -40), mown(76690, 76730, -40, -8), mown(77370, 77450, 3, 52), mown(82025, 82065, -13, 14), ...HEDGES, ...BANKS, ...GROUND, ...TREES.map(([s, lat, size, species]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 1, size, species, beside: true })), ...MID_YARDS];
/** 82.05km 왼쪽 찻길은 마당보다 1.8m 낮다. 북쪽 어귀에서 길 높이로 오른다 */
export const HOUSE_RELIEF: ReliefDef[] = [{ from: 82036, to: 82080, lat: [-36, -12.6], dy: -2.1, fall: 1.6, ramp: 14 }, { from: 81950, to: 82026, lat: [7, 27], dy: -2.8, fall: 4, ramp: 14 }, ...LATE_RELIEF];
