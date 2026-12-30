import type { WaysideDef } from './types';
import type { MidPath } from './bukhangang.mid';
import type { LineWork, RailWork, RoadWork } from './bukhangang.works';

/** 강촌 마을 53.63~54.66km(185~187번). 강가 길로 강촌교 밑을 지나 마을 다리 앞까지 갔다가, 마을 앞 찻길로 돌아와 강촌교를 건넌다.
 *  길 폭과 색, 찻길, 건물 바닥꼴은 2026년 12월에 본 참고 자료에서 쟀다. 강촌교의 들보와 난간, 옛 역 건물의 벽은 2015년 8월 참고 자료(185·186번)를 따랐다.
 *  185번 오른쪽의 식당 건물은 최근 참고 자료에 없어 흰 콘크리트 빈터로 두었다. 건물 높이와 뒤쪽 벽은 어림이다 */
const line = (from: number, to: number, lat: number, w: number, color: LineWork['color']): LineWork => ({ from, to, lat, w, color });
export const CHON_PATHS: MidPath[] = [
  { from: 53630, to: 53676, l: -2.15, r: 1.85, deck: 'tar', flatL: 6, seen: [], lines: [line(53630, 53676, -1.32, 0.12, 'white'), line(53630, 53676, 0.05, 0.13, 'yellow'), line(53630, 53676, 1.42, 0.12, 'white')] },
  { from: 53676, to: 53756, l: -2.15, r: 1.85, deck: 'fawn', flatL: 6, seen: [], lines: [line(53676, 53756, 0.05, 0.12, 'yellow')] }, { from: 53756, to: 53843, l: -2.15, r: 1.85, deck: 'mauve', flatL: 3, seen: [], lines: [line(53756, 53843, 0.05, 0.12, 'yellow')] },
  { from: 53843, to: 53966, l: -2.15, r: 1.85, deck: 'blush', flatL: 4.5, seen: [], lines: [line(53843, 53966, 0.05, 0.12, 'yellow')] },
  { from: 53966, to: 53988, l: -1.5, r: 1.5, deck: 'coral', seen: [] }, /* 2025-04 참고 자료: 바랜 붉은 띠에 찻길 쪽 하늘색 줄 */ { from: 53988, to: 54022, l: -1.3, r: 1.3, deck: 'blush', seen: [], lines: [line(53988, 54022, 1.12, 0.16, 'sky')] }, { from: 54022, to: 54048, l: -1.5, r: 1.5, deck: 'tar', seen: [] },
  { from: 54048, to: 54186, l: -1.25, r: 1.25, deck: 'coral', flatL: 9, seen: [] }, { from: 54186, to: 54294, l: -1.3, r: 1.3, deck: 'bark', flatL: 9, seen: [] },
  { from: 54294, to: 54316, l: -1.3, r: 1.3, deck: 'coral', flatL: 9, seen: [186], lines: [line(54296, 54323, -1.2, 0.14, 'yellow'), line(54296, 54323, 1.15, 0.12, 'sky')] },
  // 참고 자료와 186번에서 붉은 칠은 다리 어귀 기둥에서 끝나고 상판은 옅은 콘크리트다. 끝 7m 는 바랜 색으로 잇는다
  { from: 54316, to: 54323, l: -1.3, r: 1.2, deck: 'blush', flatL: 9, seen: [] }, { from: 54323, to: 54605, l: -1.15, r: 1.05, deck: 'ashen', seen: [] },
  { from: 54605, to: 54626, l: -1.3, r: 1.3, deck: 'coral', seen: [187], lines: [line(54605, 54626, 1.15, 0.12, 'sky')] },
];

type W = WaysideDef;
type Leaf = Extract<W, { kind: 'green' }>['leaf']; type Kind = Extract<W, { kind: 'trees' }>['species'];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Kind): W => ({ kind: 'trees', from, to, lat, gap, size, species });
export const CHON_WAYSIDE: W[] = [
  { kind: 'mown', from: 53630, to: 54021, lat: [-36, -1.5] }, { kind: 'mown', from: 53630, to: 54021, lat: [21, 40] }, /* 53.86~53.89km 오른쪽 24m 밖은 크게 돌아 나온 54.11~54.16km 의 길가라 여기서 심지 않는다 */ { kind: 'mown', from: 53630, to: 54021, lat: [1.5, 21] }, { kind: 'mown', from: 54021, to: 54324, lat: [-14, -1.3] }, { kind: 'mown', from: 54196, to: 54324, lat: [-45, -14] }, { kind: 'mown', from: 54021, to: 54126, lat: [1.3, 30] }, { kind: 'mown', from: 54126, to: 54296, lat: [1.3, 2.6] },
  // 강가 길: 왼쪽은 풀 비탈과 마른 풀밭 너머 개울, 오른쪽은 찻길 건너 나무 비탈
  green(53630, 53662, -8, -2, 0.7, 'thicket'), green(53630, 53646, 2.4, 6, 0.7, 'weedy'), green(53691, 53966, -5, -1.9, 0.5, 'weedy'), green(53700, 53836, -7.5, -5, 0.5, 'weedy'), green(53836, 53962, -8, -5, 0.9, 'thicket'), green(53836, 53962, -20, -13, 0.5, 'weedy'),
  { kind: 'trees', from: 53739, to: 53740, lat: -10, gap: 50, size: 4, species: 'spread-tree' },
  green(53731, 53858, 9.8, 13, 1, 'thicket'), trees(53741, 53851, 13.4, 9, 6.5, 'broad-tree'), green(53858, 53880, 10, 17, 0.7, 'weedy'),
  // 마을 앞길: 오른쪽은 나무 비탈, 왼쪽 산 밑
  /* 54.24km 부터는 강이 트여 보인다(2025-04 참고 자료) */ green(54158, 54242, 2.7, 9, 1.1, 'thicket'), green(54242, 54296, 2.7, 6, 0.5, 'weedy'), /* 다리 남쪽 물가 길 옆 나무 무더기(참고 자료의 자리, 키는 어림) */ trees(53991.3, 53992.2, -20.2, 50, 8, 'broad-tree'), trees(53990.8, 53991.7, -26.4, 50, 9, 'broad-tree'), trees(53992.3, 53993.2, -26.8, 50, 9, 'broad-tree'), trees(53990.6, 53991.4, -33.2, 50, 9, 'broad-tree'), trees(53991.8, 53992.7, -34.7, 50, 9, 'broad-tree'), trees(53991.1, 53991.9, -39.5, 50, 10, 'broad-tree'), trees(53992.1, 53992.9, -42.5, 50, 9, 'broad-tree'), trees(53988.6, 53989.4, -44.7, 50, 8, 'broad-tree'), trees(53991.6, 53992.4, -48.2, 50, 9, 'broad-tree'), trees(53990.1, 53990.9, -52.4, 50, 8, 'broad-tree'), trees(53991.6, 53992.4, -55.2, 50, 7, 'broad-tree'), trees(53999.8, 54000.7, -36.9, 50, 8, 'broad-tree'), trees(54006.6, 54007.4, -37.8, 50, 7, 'broad-tree'), trees(53991.1, 53991.9, -59.2, 50, 7, 'broad-tree'), green(53989, 53993, -42, -19, 1.6, 'thicket'), trees(54180, 54244, 5.4, 7.4, 6, 'broad-tree'), trees(54184, 54244, 9.4, 8, 7.5, 'broad-tree'), green(54171, 54224, -14, -9.6, 1.1, 'thicket'), green(54126, 54141, 9, 16, 0.8, 'weedy'),
];

const r = (from: number, to: number, lat: number, kind: RailWork['kind'], more: Partial<RailWork> = {}): RailWork => ({ from, to, lat, kind, ...more });
/** 강촌교 난간은 185·186번의 옅은 옥색 쇠 난간. 강가 길 난간은 185번에서 이어지는 것으로 보았다(다리 뒤는 어림) */
export const CHON_RAILS: RailWork[] = [r(53630, 53964, -2.35, 'tan'), r(53630, 53670, 2, 'tan'), /* 2015-08 참고 자료의 두 줄 가드레일. 건널목에서 끊는다 */ ...([[53672, 53732], [53740, 53780], [53788, 53889], [53897, 53961]] as const).map(([a, b]) => r(a, b, 2.35, 'guard', { two: true }))]; // 강촌교 난간은 bukhangang-28-57-look.ts;
/** 마을 앞 찻길과 강촌교 위 찻길(노선은 오른쪽 보도), 강가 찻길 */
const VILLAGE: [number, number][] = [[54032, -6.4], [54051, -6.2], [54096, -6.2], [54131, -4.9], [54176, -5.4], [54196, -5], [54236, -5.6], [54286, -5.3], [54323, -4.75], [54608, -4.75]];
const RIVER: [number, number][] = [[53596, 13.4], [53631, 14.5], [53656, 11.5], [53676, 8.2], [53696, 6.3], [53726, 6], [53776, 5.8], [53826, 6.3], [53886, 6.2], [53926, 6], [53966, 6], [54020, 6.4]];
const off = (mid: [number, number][], d: number) => mid.map(([s, l]): [number, number] => [s, l + d]);
export const CHON_ROADS: RoadWork[] = [
  /* 참고 자료에서는 찻길이 흰 빈터에 이어져 줄이 없다 */ { from: 53596, to: 53684, poly: true, drop: [1, 24], mid: RIVER, lanes: [] },
  { from: 53684, to: 54020, poly: true, drop: [1, 24], mid: RIVER, edge: off(RIVER, 3.3), lanes: [{ to: 53968, l: 2.9, r: 2.9, side: 0.3 }, { to: 53986, l: 2.9, r: 2.9, side: 0.3, bare: 'lc' }, { to: 54020, l: 2.9, r: 2.9, side: 0.3 }] },
  { from: 54032, to: 54606, poly: true, drop: [-14, -1], mid: VILLAGE, edge: off(VILLAGE, 3.45), lanes: [{ to: 54052, l: 3, r: 3, side: 0.45, bare: 'lcr' }, { to: 54323, l: 3, r: 3, side: 0.45 }, { to: 54606, l: 3, r: 3, side: 0.45, gold: true }] },
];
type Deck = { from: number; to: number; lat: [number, number]; kind: 'lot' | 'cream' | 'coral' | 'tar' | 'kerb' | 'redpave' | 'ash' | 'blush' | 'ashen'; flow?: true; top?: true; rise?: number };
export const CHON_DECKS: Deck[] = [
  // 53.6~53.69km 의 흰 빈터와 다리 앞, 마을 길 바닥은 world/bukhangang-village.ts 의 다각형이다. 옛 철길 다리 앞의 콘크리트 바닥
  { from: 54298.6, to: 54308, lat: [1.3, 5.6], kind: 'cream', flow: true },
  { from: 53892, to: 53938, lat: [9.6, 24], kind: 'cream', flow: true }, { from: 53966, to: 54022, lat: [1.5, 3.2], kind: 'tar', flow: true },
  { from: 54020, to: 54048, lat: [-14, 14], kind: 'lot' }, { from: 54052, to: 54120, lat: [1.4, 24], kind: 'cream', flow: true, rise: 0.12 }, { from: 54052, to: 54126, lat: [-14, -9.7], kind: 'cream', flow: true },
  { from: 54122, to: 54158, lat: [2.7, 5], kind: 'redpave', flow: true }, { from: 54228, to: 54260, lat: [-14, -9.2], kind: 'cream', flow: true }, { from: 54286, to: 54323, lat: [-26, -8.4], kind: 'redpave', flow: true },
  // 찻길의 누런 과속 방지턱 겸 건널목
  ...[53735.5, 53784, 53893].map((s): Deck => ({ from: s - 2, to: s + 2, lat: [2.9, 9.1], kind: 'cream', top: true })), ...[54126, 54300].map((s): Deck => ({ from: s - 2, to: s + 2, lat: [-8.2, -1.8], kind: 'cream', top: true })),
  { from: 54323, to: 54605, lat: [-10.25, -8.2], kind: 'ashen', top: true }, // 강촌교 왼쪽 보도
];
export const CHON_PLAIN: [number, number, number, number][] = [[54608, 54666, -8, 12]];
