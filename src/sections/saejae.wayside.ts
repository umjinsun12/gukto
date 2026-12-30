import { covered, type SideDef } from './saejae.side';
import type { FenceDef, ReliefDef, SectionDef, WaysideDef } from './types';

/** 새재 자전거길의 난간. 참고 자료에 보이는 지점만 적었다(거리는 충주탄금대에서 잰 m).
 *  있는 자리와 쪽은 참고 자료로 확인했고, 앞뒤 60m 와 이웃 지점까지 이어진 길이는 어림이다. 모양은 이미 있는 것 가운데 가까운 것을 골랐다:
 *  낙석 울타리와 덩굴 울타리는 mesh, 나무 무늬 통나무 울타리는 wood 로 대신했다. 싯계교·이화령·영강처럼 따로 만든 난간은 saejae.side.ts 에 있다. 노란 콘크리트 토막 줄(284~289번 등)과 임시 공사 시설은 아직 두지 않았다.
 *  큰길에서 찍혀 자전거길 어느 쪽인지 알 수 없는 난간도 적지 않았다. 다리 위 난간은 다리 모형이 그린다. */
const f = (from: number, to: number, side: 1 | -1, style: FenceDef['style']): FenceDef => ({ from, to, side, style });

const FENCES: FenceDef[] = [
  f(14150, 14276, 1, 'guard'), // 49번 다리 앞
  { from: 1600, to: 1868, side: -1, style: 'mesh', lat: -7.4, h: 1.2 }, // 7번
  ...[[5860, 5985, 13], [5880, 5990, 26], [5935, 6100, 40], [6120, 6310, 19], [6150, 6310, 34]].map(([from, to, lat]): FenceDef => ({ from, to, side: 1, style: 'mesh', lat, h: 0.9 })), // 21~22번 파크골프장의 초록 그물
  f(9141, 9261, -1, 'mesh'), // 32번
  f(10039, 10159, -1, 'mesh'), // 35번
  f(10000, 10560, 1, 'guard'), // 35~36번
  f(8780, 9086, 1, 'guard'), // 31번
  { from: 6345, to: 6990, side: 1, style: 'guard', lat: 10.8 }, // 23~24번
  f(10635, 10755, -1, 'mesh'), // 37번
  f(14221, 14279, -1, 'rail'), // 49번
  f(14221, 14279, 1, 'rail'), // 49번
];
export const SAE_FENCES = FENCES.filter((q) => q.style !== 'guard' && !covered(q.from, q.to, q.side));
/** 찻길 가드레일은 은색 물결 단면으로 world/saejae-side.ts 가 그린다 */
export const SAE_GUARDS = FENCES.filter((q) => q.style === 'guard' && !covered(q.from, q.to, q.side)).map(({ from, to, side, lat }): SideDef => ({ kind: 'beam', from, to, side, lat }));
/** 물가를 참고 자료에서 본 자리로 당긴다(지도의 물 윤곽은 20~40m 더 멀다). 32~36번과 43~46번은 오른쪽 달천, 49번 다리 앞은 오른쪽, 311번은 왼쪽 영강. 옆 거리는 참고 자료의 물가 화소로 어림 */
export const SAE_BANK: NonNullable<SectionDef['bank']> = [{ from: 8960, to: 10560, lat: 17 }, { from: 12500, to: 13560, lat: 18 }, { from: 14240, to: 14390, lat: 44 }];
/** 길보다 낮은 둘레. 311번 자전거길은 둑 위라 양쪽이 바로 낮아진다. 고도 자료의 물이 길에서 1.8m 아래라 밭은 1.1m 까지만 낮아진다(참고 자료에서는 2m 쯤) */
export const SAE_RELIEF: ReliefDef[] = [
  // 49번: 다리 왼쪽은 난간 아래로 낮은 밭이고 그 너머에 숲이 선다
  { from: 14250, to: 14345, lat: [-20, -3], dy: -3, flat: 5.3 }, { from: 14245, to: 14279, lat: [3, 20], dy: -3, flat: 5.3 }];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
type Tree = Extract<WaysideDef, { kind: 'trees' }>;
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Tree['species'], tint?: Tree['tint']): WaysideDef => ({ kind: 'trees', from, to, lat, gap, size, species, ...(tint ? { tint } : {}) });
/** 10월의 노란 잎 */
/** 49번 다리 왼쪽 숲: 참고 자료에서 응달진 짙은 초록 */
const DIM: Tree['tint'] = [0.55, 0.55, 0.55];
const GOLD: Tree['tint'] = [1.2, 1.2, 0.72];
/** 길가의 식물과 바닥. 종류와 줄은 다섯 지점과 그 이웃의 참고 자료에서, 사이 간격과 키는 어림이다. 산을 덮은 숲은 따로 두지 않는다 */
export const SAE_WAYSIDE: WaysideDef[] = [
  // 32~33번: 오른쪽 턱 너머 물가 풀, 앞쪽의 노란 나무 몇 그루, 왼쪽 비탈 밑의 덤불과 가는 나무
  green(9088, 9660, 6.9, 9.6, 0.9, 'thicket'), green(9088, 9660, 9.6, 14, 0.7, 'creeper'), trees(9529, 9566, 7.6, 7, 5.4, 'broad-tree', GOLD), // 왼쪽 비탈: 덤불 위로 조금 드러난 누런 바위
  { kind: 'cliff', from: 9490, to: 9524, lat: -10.2, h: [5, 9, 10.5, 9.5, 6], look: 'rock', lean: 0.42, green: 0.75 },
  green(9088, 9660, -7.4, -5.4, 0.9, 'heath'), green(9088, 9660, -10, -7.2, 2.8, 'thicket'), green(9088, 9488, -13, -9.4, 3, 'brow'), green(9526, 9660, -13, -9.4, 3, 'brow'), trees(9090, 9486, -10.4, 8, 8, 'broad-tree'), trees(9511, 9660, -9.6, 5, 8.5, 'cherry-tree', [1.05, 1.14, 0.72]), trees(9528, 9660, -12.5, 7, 9, 'broad-tree'),
  // 49번: 다리 앞 오른쪽 가로수, 다리 왼쪽의 짙은 나무와 칡, 왼쪽 앞의 낮은 밭과 덤불, 오른쪽 습지 풀
  trees(14195, 14274, 7.4, 6, 8, 'spread-tree', [1, 1.08, 0.7]), trees(14294, 14335, -14, 6.5, 1.2, 'green', DIM), trees(14291, 14335, -19, 8, 1.22, 'zelkova', DIM), trees(14300, 14335, -12.5, 14, 1, 'redpine'), trees(14289, 14330, -10, 5, 0.42, 'green', DIM), green(14235, 14279, -13, -6.5, 1.1, 'thicket'), green(14235, 14279, 6.6, 16, 0.9, 'heath'),
  // 142~154번: 왼쪽 철망 너머와 오른쪽 통나무 난간 너머에서 길을 덮는 숲. 앞쪽 왼편은 노란 줄나무. 41.95km 부터는 삼각형 수를 줄이려고 줄 사이를 넓혔다
  green(41300, 41950, -10.5, -6.1, 1.9, 'brow'), green(41950, 43100, -8, -6.1, 1.6, 'brow'), trees(41303, 41840, -8.6, 6, 9, 'broad-tree'), trees(41843, 41868, -10.2, 6, 8, 'broad-tree', [1.08, 1.16, 0.74]), trees(41908, 41950, -7.9, 9, 9.5, 'broad-tree'), trees(41950, 43100, -7.9, 10.6, 9.5, 'broad-tree'), trees(41300, 41950, -11, 10, 0.76, 'nutpineA'), trees(41950, 43100, -11, 18, 0.76, 'nutpineA'), trees(41872, 41904, -7.6, 3.6, 11.1, 'poplar', [1.05, 1.12, 0.66]),
  green(41650, 41950, 6, 10.5, 1.9, 'brow'), green(41950, 44350, 6, 8, 1.7, 'brow'), trees(41652, 41950, 8, 6.6, 10, 'cherry-tree', [0.62, 0.66, 0.6]), trees(41950, 44350, 7.3, 9, 10, 'spread-tree'), trees(41650, 41950, 11.5, 20, 11, 'broad-tree', [0.6, 0.62, 0.58]), trees(41950, 44350, 10.6, 24, 10.8, 'broad-tree'), green(41209, 41650, 6, 10, 1.4, 'brow'), trees(41209, 41650, 8.5, 13, 7, 'broad-tree'),
  // 162~166번: 왼쪽 통나무 난간 너머의 큰 잣나무 숲, 오른쪽 울타리 너머 비탈의 넓은잎나무
  ...([[46960, 47270], [47500, 48276]] as const).flatMap(([p, q]) => [green(p, q, -10.5, -6, 1.5, 'brow'), trees(p + 2, q, -7.6, 5.2, 0.77, 'nutpineA'), trees(p + 5, q, -13, 8.5, 1, 'nutpineA'), trees(p + 30, q, -10.4, 16, 8, 'spread-tree')]),
  // 163번: 왼쪽은 키 낮은 연두 나무 위로 골짜기가 트인다
  green(47270, 47500, -9, -6, 1.2, 'thicket'), trees(47272, 47500, -7.6, 5, 3.8, 'broad-tree', [1.25, 1.2, 0.65]),
  green(46960, 48276, 7.6, 11, 1.8, 'brow'), trees(46962, 48276, 9, 6.4, 10, 'broad-tree'), trees(46965, 48276, 12.4, 9, 13, 'broad-tree'),
];
/** 낱낱이 심은 곳: 자료 없이 어림으로 세우는 길가 나무를 두지 않는다 */
export const SAE_SEEN: ([number, number] | [number, number, number])[] = [[9088, 9660], [14150, 14600, 62], [41209, 42560, 95], [42560, 43140, 13], [43140, 44822, 95], [46960, 48276, 75], [90572.5, 90912.5]];
