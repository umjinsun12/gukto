import type { WaysideDef } from './types';
import type { MidPath } from './bukhangang.mid';
import type { LineWork, RailWork } from './bukhangang.works';

/** 2026년 12월에 실제 길대로 고친 자리(구운교 끝과 가평2교 앞의 되돌이 경사로, 32.3km 보행 다리, 달전교 앞과 자라섬 원형 교차로의 건널목).
 *  자리와 폭은 참고 자료, 포장과 난간은 가까운 참고 자료에서 읽었다: 구운교 경사로는 2015년 7월 자전거길, 보행 다리는 2015년 8월과 2026년 8월,
 *  가평2교 경사로는 2015년 8월·2024년 1월 자전거길과 2026년 8월 찻길. 높이는 어림이다 */
const line = (from: number, to: number, lat: number, w: number, color: LineWork['color']): LineWork => ({ from, to, lat, w, color });
const r = (from: number, to: number, lat: number, kind: RailWork['kind'], more: Partial<RailWork> = {}): RailWork => ({ from, to, lat, kind, ...more });
type W = WaysideDef;
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<W, { kind: 'green' }>['leaf']): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Extract<W, { kind: 'trees' }>['species']): W => ({ kind: 'trees', from, to, lat, gap, size, species });
const bare = (from: number, to: number, a: number, b: number, c: number, d: number): W[] => [{ kind: 'mown', from, to, lat: [a, b] }, { kind: 'mown', from, to, lat: [c, d] }];

/** 구운교 끝: 붉은 포장에 흰 가장자리 줄, 왼쪽으로 치우친 노란 줄, 보행로를 나누는 흰 줄 */
export const TURN_PATHS1: MidPath[] = [
  { from: 16298, to: 16548, l: -2.05, r: 2.05, deck: 'taupe', seen: [], lines: /* 참고 자료: 옅은 줄 둘뿐이고 난간이 옮겨 가는 곳에서 자리가 어긋난다 */ ([[16309, 16400, -0.55, 0.95], [16412, 16500, -0.93, 0.56], [16500, 16548, -1.25, 0.1]] as const).flatMap(([a, b, y, w]) => [line(a, b, y, 0.13, 'yellow'), line(a, b, w, 0.12, 'white')]) },
  { from: 16548, to: 16560, l: -1.9, r: 1.9, deck: 'cream', seen: [] },
];
/** 가평2교 앞: 네거리 모퉁이 보도, 옆길 북쪽 보도, 원형 교차로의 붉은 보도, 옹벽 옆 경사로 */
export const TURN_PATHS2: MidPath[] = [
  { from: 40848, to: 40862, l: -1.6, r: 1.6, deck: 'coral', seen: [] }, { from: 40862, to: 40893, l: -1.4, r: 1.4, deck: 'ash', seen: [] }, { from: 40893, to: 40903, l: -1.5, r: 1.5, deck: 'coral', seen: [] },
  { from: 40903, to: 41050, l: -1.5, r: 1.5, flatL: 11, deck: 'ash', seen: [], lines: [line(40903, 41050, 0, 0.11, 'sky'), line(40908, 41050, -5.9, 0.13, 'yellow'), line(40908, 41050, -9.6, 0.13, 'white'), line(40908, 41050, -2.1, 0.13, 'white')] },
  { from: 41050, to: 41086, l: -1.5, r: 1.5, deck: 'coral', seen: [], lines: [line(41050, 41086, 0, 0.11, 'sky')] },
  { from: 41086, to: 41280, l: -1.55, r: 1.45, deck: 'ash', seen: [], lines: [line(41086, 41280, 0, 0.09, 'sky')] },
];
export const TURN_RAILS: RailWork[] = [
  // 구운교 상판의 짙은 난간, 경사로 바깥쪽의 흰 관 난간
  r(16205, 16298, 3.05, 'deck'), r(16205, 16298, -3.05, 'deck'), ...[r(16302, 16408, 2.45, 'road'), r(16306, 16334, -2.55, 'road'), r(16412, 16540, -2.45, 'road')].map((q) => ({ ...q, white: true as const })),
  // 32.3km 보행 다리
  r(32297, 32333, -1.12, 'deck'), r(32297, 32333, 1.12, 'deck'),
  r(40910, 40947, -12.7, 'wave'), r(40971, 41044, -12.7, 'wave'),
  // 가평2교 경사로 오른쪽의 짙은 네 줄 난간
  r(41100, 41280, 1.62, 'deck'),
];
export const TURN_DECKS: { from: number; to: number; lat: [number, number]; kind: 'kerb' | 'ash' | 'coral' | 'tar' }[] = [
  { from: 32297, to: 32334, lat: [-1.24, -1.0], kind: 'kerb' }, { from: 32297, to: 32334, lat: [1.0, 1.24], kind: 'kerb' },
  { from: 40862, to: 40893, lat: [1.4, 1.6], kind: 'kerb' }, { from: 40906, to: 41062, lat: [-1.72, -1.5], kind: 'kerb' }, /* 보도 왼쪽의 옆길 */ { from: 40906, to: 41058, lat: [-10, -1.72], kind: 'tar' }, { from: 40908, to: 41046, lat: [-10.2, -10], kind: 'kerb' }, { from: 40908, to: 41046, lat: [-12.4, -10.2], kind: 'ash' },
];
export const TURN_WAYSIDE: W[] = [
  // 새로 옮긴 길 위(빈 자리 표가 옛 길만 알아 떨기가 길 가운데에 섰다)와 187번 매점 자리
  ...([[16256, 16564], [32216, 32380], [39216, 39356], [40564, 40648], [40840, 41304]] as const).map(([from, to]): W => ({ kind: 'mown', from, to, lat: [-2.4, 2.4] })), { kind: 'mown', from: 54608, to: 54620, lat: [2, 7] },
  // 구운교 경사로: 왼쪽 위는 풀밭과 꽃 떨기, 가운데 비탈은 풀, 되돌이 밖은 소나무 숲
  ...bare(16298, 16400, -14, -1.9, 1.9, 9), ...bare(16400, 16445, -7, -1.9, 1.9, 6), ...bare(16445, 16560, -5, -1.9, 1.9, 9),
  green(16302, 16396, -3.4, -2.2, 0.3, 'weedy'), green(16312, 16372, -5, -3.3, 1.1, 'flower'), green(16302, 16396, -10, -4.6, 0.45, 'weedy'), green(16302, 16396, 2.6, 8, 0.5, 'weedy'),
  green(16440, 16544, -4.2, -2.6, 0.5, 'weedy'), green(16440, 16514, -9, -4.4, 1.3, 'thicket'), green(16440, 16544, 2.2, 8, 0.5, 'weedy'),
  trees(16412, 16440, -8, 6.5, 0.6, 'redpine'), trees(16414, 16440, -13, 7, 0.65, 'redpine'), trees(16446, 16500, -13, 12, 6, 'broad-tree'),
  // 가평2교 경사로: 오른쪽은 난간 너머 덤불과 둥근 가로수, 옆길 보도와의 사이도 덤불이다
  ...bare(40848, 40903, -5, -1.4, 1.4, 14), ...bare(40903, 41062, -12, -1.5, 1.5, 3), ...bare(41086, 41280, -8, -1.5, 1.5, 3), /* 41.0km(2026년 8월 참고 자료): 오른쪽은 막돌 위의 우거진 나무, 왼쪽은 보도와 짙은 난간 너머의 나무 */ green(40910, 41046, 3.2, 5.4, 1.4, 'thicket'), trees(40912, 41046, 4.6, 5.6, 7.5, 'broad-tree'), { kind: 'mown', from: 40903, to: 41050, lat: [-30, -12] }, /* 연습장 앞은 트여 있고, 그 남쪽은 전봇대의 덩굴과 풀밭, 41.01km 부터 나무 */ green(40912, 40946, -13.6, -13, 0.45, 'weedy'), green(40976, 40980, -14.8, -13.2, 2.6, 'thicket'), green(40980, 41046, -18, -13.2, 0.9, 'weedy'), green(41012, 41046, -15.4, -13.1, 1.9, 'thicket'), trees(41013, 41046, -14.3, 4.6, 3.6, 'broad-tree'), trees(41015, 41046, -15.4, 7.5, 6.5, 'broad-tree'), green(41098, 41276, 1.9, 4.2, 1.3, 'thicket'),
  trees(41112, 41236, 5.2, 10.5, 6, 'broad-tree'), green(41088, 41103, -7, -1.9, 0.5, 'weedy'), green(41108, 41240, -9, -5.4, 0.5, 'weedy'),
];
