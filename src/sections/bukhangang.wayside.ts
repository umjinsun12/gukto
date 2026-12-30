import { UIAM_FENCES, UIAM_WAYSIDE } from './bukhangang.uiam';
import { LAKE_FENCES, LAKE_WAYSIDE } from './bukhangang.lake';
import { SEO_WAYSIDE } from './bukhangang.seomyeon';
import { MID_WAYSIDE } from './bukhangang.mid';
import { LOW_WAYSIDE } from './bukhangang.low';
import { SKY_WAYSIDE } from './bukhangang.sky';
import { NEAR_WAYSIDE } from './bukhangang-0-28-look';
import { LOOK_WAYSIDE } from './bukhangang-28-57-look';
import { CHON_WAYSIDE } from './bukhangang.chon';
import { GANG_FENCES, GANG_WAYSIDE } from './bukhangang.gang';
import { UP_FENCES, UP_WAYSIDE } from './bukhangang.up';
import { BIRCH } from './bukhangang.works';
import type { FenceDef, WaysideDef } from './types';

/** 북한강 자전거길의 난간. 참고 자료에 보이는 지점만 적었다(거리는 밝은광장에서 잰 m).
 *  있는 자리와 쪽은 참고 자료로 확인했고, 앞뒤로 이어진 길이와 모양은 어림이다. 모양은 이미 있는 것 가운데 가까운 것을 골랐다:
 *  밧줄 난간(89~91번)과 초록·갈색 관 난간(180~185번)은 rail 로 대신했다. 52·53번, 188~194번, 204번 뒤의 파란 난간은 bukhangang.works.ts 에 있다.
 *  다리 위 난간은 다리 모형이 그린다. */
const f = (from: number, to: number, side: 1 | -1, style: FenceDef['style']): FenceDef => ({ from, to, side, style });

export const BUK_FENCES: FenceDef[] = [
  f(6713, 6833, -1, 'rail'), // 24번
  f(6713, 6922, 1, 'rail'), // 24번
  f(7518, 7816, 1, 'rail'), // 27번
  { ...f(29346, 29470, -1, 'mesh'), h: 1.25 }, // 101번
  f(29881, 30100, -1, 'rail'), // 103번
  { ...f(13494, 13516, 1, 'mesh'), lat: 2.7, h: 1.5 }, // 13.5km 솔밭 앞 초록 철망(2025년 11월 참고 자료)
  ...GANG_FENCES, ...UP_FENCES, // 107·108·117·140번. 105~137번의 나머지 난간은 bukhangang.up.ts 의 UP_RAILS
  ...UIAM_FENCES, ...LAKE_FENCES, // 201~203·221번
];
/** 길가의 낱낱 모습은 참고 자료와 맞추는 다음 단계에서 채운다. 확인하지 않은 나무와 시설을 미리 두지 않는다 */
type W = WaysideDef;
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<W, { kind: 'green' }>['leaf']): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Extract<W, { kind: 'trees' }>['species'], more: Partial<Extract<W, { kind: 'trees' }>> = {}): W => ({ kind: 'trees', from, to, lat, gap, size, species, ...more });

/** 짧은 푸른 풀(잔디 위에 토끼풀이 섞임) */
const verge = (from: number, to: number, a: number, b: number): W[] => [green(from, to, a, b, 0.3, 'weedy'), { kind: 'green', from: from + 1, to, lat: [a, b], h: 0.1, leaf: 'clover', over: true }];
/** 흰 개망초가 풀을 덮은 띠 */
const bloom = (from: number, to: number, a: number, b: number): W[] => [green(from, to, a, b, 0.5, 'fleabane')];
/** 길가 풀과 나무. 참고 자료에 보이는 범위만 적고, 앞뒤 끝은 이웃 지점까지의 어림이다 */
export const BUK_WAYSIDE: WaysideDef[] = [
  ...LOW_WAYSIDE, ...SKY_WAYSIDE, // 참고 자료의 가로수와 샛길(0~5.9km, 16~30km)
  // 1번 밝은광장: 부스 앞 버팀목 나무와 짧은 잔디, 데크 너머 연두 풀밭
  trees(30.8, 31, -4.9, 50, 7.7, 'slim', { stake: 'thin', airy: true }), green(25.8, 32.8, -7, -3.5, 0.07, 'lawn'), green(22, 63, -26, -10, 0.5, 'weedy'),
  // 2번: 찻길 옆 자전거길. 오른쪽 마른 풀 둔덕과 덩굴, 왼쪽 묵은 밭
  { kind: 'mown', from: 72, to: 452, lat: [-34, -11] }, { kind: 'mown', from: 72, to: 382, lat: [2, 26] }, green(150, 382, 2.5, 7, 0.5, 'heath'), green(200, 330, 7, 11, 0.45, 'weedy'), green(236, 249, 6.2, 9, 1.0, 'creeper'), green(200, 330, -26, -12.6, 0.6, 'weedy'),
  // 3번: 왼쪽 벚나무 꼴 나무와 흰 들꽃, 오른쪽으로 뻗은 나무, 낮은 덩굴 풀밭
  { kind: 'mown', from: 452, to: 815, lat: [-30, -1.9] }, { kind: 'mown', from: 382, to: 815, lat: [1.9, 30] }, /* 0.4~0.52km 왼쪽은 찻길이라 풀은 길섶에만 */ green(468, 505, -2.6, -1.95, 0.12, 'turf'), ...verge(505, 810, -4, -1.9), ...verge(382, 810, 1.9, 4.4), ...bloom(512, 552, -6.5, -3.6), green(556, 800, -14, -10, 0.3, 'weedy'), green(552, 800, -10, -4, 0.3, 'weedy'), green(500, 600, 4.2, 18, 0.5, 'weedy'), green(505, 560, 5, 18, 0.35, 'creeper-thin'), green(600, 800, 4.4, 14, 0.5, 'weedy'),
  trees(526.4, 526.8, 7.4, 50, 8, 'cherry-tree'),
  // 4번: 다리 어귀 양쪽의 덤불
  green(811.5, 817, -5.2, -2.7, 0.85, 'thicket'), green(808, 817, 2.7, 6, 0.6, 'weedy'), green(808, 817, 6, 12, 0.7, 'weedy'),
  // 5·6번: 왼쪽 산울타리와 개망초, 오른쪽 개망초와 키 큰 풀밭, 버팀목 어린 나무. 나무 자리는 화면에 보이는 것만 맞고 사이는 어림
  { kind: 'mown', from: 906, to: 1557, lat: [-30, -1.75] }, { kind: 'mown', from: 906, to: 1557, lat: [1.75, 22] },
  /* 길섶 양쪽의 흰 꽃 띠(2015년 참고 자료의 풀 띠) */ green(940, 1557, -3.3, -1.85, 0.62, 'daisyrow'), green(940, 1557, -4.6, -3.5, 0.75, 'dense'), green(940, 1557, -8.2, -4.2, 0.35, 'weedy'), ...bloom(940, 1557, -14, -10.4), ...verge(940, 1557, 1.76, 2.8), green(940, 1557, 3.5, 6, 0.65, 'daisyrow'), ...bloom(940, 1557, 5.2, 12), green(940, 1557, 7, 15, 0.7, 'rank'),
  { kind: 'path', mat: 'soil', w: 1.4, pts: [[1190, -9.4], [1300, -9.2], [1412, -8.9], [1500, -9.2], [1557, -9.4]] },
  trees(1113, 1123, -14, 9, 5.5, 'sapling-cherry'),
  trees(1452, 1453, 24, 50, 8, 'weeping'), trees(1440, 1476, 33, 12, 8, 'spread-tree'),
  // 7번: 왼쪽 짧은 풀과 도랑, 오른쪽 들꽃과 큰 나무 숲
  { kind: 'mown', from: 1557, to: 2818, lat: [-30, -1.8] }, { kind: 'mown', from: 1557, to: 2818, lat: [3.05, 22] },
  ...verge(1557, 1990, -4, -1.78), green(1557, 1990, -12, -4.7, 0.55, 'weedy'), ...verge(1557, 1990, 3.02, 5.8), ...bloom(1557, 1990, 5.8, 11),
  trees(1721.6, 1740, -8.3, 9, 4.2, 'sapling-cherry'), trees(1714, 1776, 14.5, 9, 9, 'broad-tree'), green(1712, 1776, 11.6, 17, 2.2, 'thicket'),
  // 8번: 왼쪽 줄기가 갈라진 나무와 쌓아 둔 나뭇가지, 흰 꽃, 멀리 양쪽 큰 나무. 오른쪽의 파헤친 땅(2015년 공사)은 옮기지 않았다
  ...verge(1990, 2140, -2.4, -1.78), ...bloom(1990, 2140, -4.4, -2.1), green(2004, 2020, -10, -4.6, 0.4, 'weedy'), green(2020, 2140, -14, -4.6, 0.5, 'weedy'), ...verge(1990, 2140, 3.02, 5.4), green(1990, 2140, 5.4, 16, 0.35, 'weedy'),
  trees(2064, 2128, -7, 9, 7, 'broad-tree'), trees(2056, 2128, 6.4, 10, 7, 'broad-tree'),
  // 9번: 왼쪽 버팀목 자작나무 두 줄과 벚나무 꼴 나무, 오른쪽 낮은 덩굴 띠와 나무. 오른쪽 철판 가림벽은 2015년 공사용이라 넣지 않았다
  ...verge(2140, 2560, -3, -1.78), green(2140, 2290, -5, -3, 0.35, 'weedy'), ...bloom(2290, 2410, -5, -3), green(2290, 2420, -13, -5.2, 0.55, 'weedy'), green(2410, 2560, -5, -3, 0.35, 'weedy'), green(2140, 2560, 3.05, 5.1, 0.5, 'weedy'), green(2290, 2360, 3.3, 5.1, 0.5, 'creeper-thin'), green(2140, 2560, 5.1, 13, 0.45, 'weedy'),
  ...BIRCH.lat.map((l, r) => trees(BIRCH.from + r * 1.6, BIRCH.to, l, BIRCH.gap, 9, 'birch')),
  // 10번: 왼쪽 개망초와 텃밭, 오른쪽 개망초 띠와 갈대밭
  green(2560, 2606, -3.6, -1.8, 0.5, 'weedy'), green(2560, 2606, -9, -3.6, 0.35, 'weedy'), ...verge(2606, 2818, -2.4, -1.78), ...bloom(2606, 2818, -4.6, -2.2), ...verge(2560, 2818, 3.02, 4.2), ...bloom(2560, 2818, 3.8, 7), green(2560, 2818, 7, 18, 0.95, 'rank'),
  // 11번: 왼쪽 숲 덤불, 오른쪽 낮은 습지 풀과 칡
  { kind: 'mown', from: 2818, to: 2946, lat: [2.2, 26] }, green(2886, 2946, -9, -4.4, 2.1, 'thicket'), green(2886, 2946, 2.4, 24, 0.5, 'weedy'), green(2905, 2925, 12, 20, 1.3, 'kudzu'), trees(2889, 2990, -9.5, 8, 6, 'spread-tree'),
  // 12번: 왼쪽 산울타리, 오른쪽 풀띠, 작은 소나무 줄과 덤불, 하우스 뒤 큰 나무 줄
  { kind: 'mown', from: 2946, to: 3420, lat: [-7, -1.75] }, { kind: 'mown', from: 2946, to: 3420, lat: [3.5, 22] }, green(3170, 3300, -3.5, -2.25, 1.05, 'dense'), green(2946, 3170, -5, -1.85, 0.4, 'weedy'), green(3170, 3300, -6.6, -3.5, 0.5, 'weedy'), green(2946, 3420, 1.78, 2.1, 0.1, 'turf'), ...verge(2946, 3420, 3.47, 4.4), ...bloom(2946, 3420, 4.2, 6), green(2946, 3420, 6, 15, 1.2, 'bank'),
  trees(3210.8, 3260, 5.8, 3.6, 0.3, 'redpine'), trees(3182, 3246, -19, 7, 8.5, 'broad-tree'),
  // ---- 13~21번 ----
  // 13번: 왼쪽 초록 그물 울타리 밑의 산울타리와 키 큰 잣나무 줄, 오른쪽 흙 갓길의 느티나무. 그물과 의자는 bukhangang-spots2.ts
  { kind: 'mown', from: 3420, to: 3643, lat: [-30, -1.75] }, { kind: 'mown', from: 3420, to: 3643, lat: [1.8, 22] }, green(3420, 3643, -2.95, -1.95, 0.95, 'dense'), trees(3424, 3643, -4.6, 5.2, 0.77, 'nutpineA'), trees(3427, 3643, -8.5, 8, 0.77, 'nutpineA'),
  trees(3500.4, 3501, 2.9, 50, 7.5, 'young-zelkova'), trees(3507, 3643, 3.2, 7.4, 7.5, 'young-zelkova'), trees(3430, 3490, 3.3, 8.6, 7.5, 'young-zelkova'), green(3420, 3643, 7.1, 9.5, 0.45, 'weedy'), green(3420, 3643, 1.8, 2.3, 0.1, 'turf'),
  // 14번: 왼쪽 잔디 공원과 낮은 산울타리, 굽은 산책로, 버팀목 나무. 오른쪽 개망초 띠와 짙은 풀밭
  { kind: 'mown', from: 3643, to: 3950, lat: [-30, -1.75] }, { kind: 'mown', from: 3643, to: 3950, lat: [3.05, 24] }, green(3643, 3803, -3.4, -1.9, 0.75, 'thicket'), green(3818, 3950, -3.4, -1.9, 0.6, 'thicket'), ...verge(3643, 3950, -9, -3.4), green(3803, 3823, -13, -8, 0.9, 'dense'), green(3643, 3950, -16, -9, 0.3, 'lawn'),
  trees(3809, 3851, -24, 11, 7, 'broad-tree'), trees(3803, 3841, -34, 9, 0.5, 'redpine'), { kind: 'path', mat: 'blush', w: 1.6, pts: [[3804, -1.7], [3806, -4], [3806, -7.5], [3809, -11], [3815, -14], [3825, -15]] },
  ...bloom(3643, 3950, 3.05, 5), green(3643, 3950, 5, 16, 1.0, 'rank'),
  // 15번: 왼쪽 짧은 풀과 비닐하우스, 오른쪽 낮은 울타리와 키 작은 소나무
  { kind: 'mown', from: 3950, to: 4250, lat: [-34, -1.75] }, { kind: 'mown', from: 3950, to: 4250, lat: [3.5, 22] }, ...verge(3950, 4250, -7.5, -1.8), green(3950, 4250, -16, -7.5, 0.35, 'weedy'), ...verge(3950, 4250, 3.5, 6), green(3950, 4250, 6, 14, 0.45, 'weedy'), trees(4096.5, 4097.5, -3.3, 50, 6, 'young-zelkova', { stake: true }), trees(4104, 4146, 7.5, 5, 0.26, 'redpine'),
  // 16번: 왼쪽 과수밭과 길가 떨기, 오른쪽 짧은 풀과 꽃
  { kind: 'mown', from: 4250, to: 4545, lat: [-30, -1.75] }, { kind: 'mown', from: 4250, to: 4545, lat: [3.05, 24] }, green(4250, 4545, -3.2, -1.85, 0.85, 'thicket'), green(4250, 4545, -12, -3.2, 1.15, 'rank'), trees(4389, 4457, -7.5, 4, 3.6, 'sapling-cherry'), trees(4391, 4457, -12, 4, 3.6, 'sapling-cherry'),
  ...verge(4250, 4545, 3.05, 6), ...bloom(4392, 4427, 5, 7.5), green(4250, 4545, 6, 15, 0.45, 'weedy'), trees(4409, 4422, 13, 7, 5, 'spread-tree'), trees(4421, 4422, -2.6, 50, 7, 'young-zelkova'),
  // 17번: 왼쪽 낮은 산울타리 두 겹과 멀리 나무 줄, 오른쪽 풀밭의 큰 나무 둘
  { kind: 'mown', from: 4545, to: 4840, lat: [-34, -1.75] }, { kind: 'mown', from: 4545, to: 4840, lat: [3.5, 30] }, green(4545, 4840, -2.9, -1.85, 0.5, 'clipped'), green(4545, 4706, -6, -3, 1.05, 'thicket'), ...bloom(4690, 4702, -4.8, -3.6), green(4545, 4840, -14, -6, 0.35, 'weedy'), trees(4706, 4766, -17, 7, 7.5, 'spread-tree'), trees(4700, 4706, -3.4, 50, 5.6, 'young-zelkova'), trees(4689, 4690, -15, 50, 7, 'broad-tree'),
  ...verge(4545, 4840, 3.5, 7), green(4545, 4840, 7, 17, 0.4, 'weedy'), ...bloom(4682, 4700, 7, 10), trees(4697.5, 4698, 12.5, 50, 14, 'broad-tree'), trees(4717, 4718, 9, 50, 9.5, 'young-zelkova'),
  // 18번: 양쪽 밭, 왼쪽 떨기 하나, 오른쪽 밭 너머 나무 줄
  { kind: 'mown', from: 4840, to: 5130, lat: [-34, -1.75] }, { kind: 'mown', from: 4840, to: 5130, lat: [3.5, 26] }, ...verge(4840, 5130, -4.2, -1.8), green(4990, 4998, -3.6, -2.1, 1.5, 'thicket'), green(4840, 5130, -24, -20, 1.4, 'thicket'), ...verge(4840, 5130, 3.5, 5.2), trees(4987, 5075, 12.5, 5, 7, 'broad-tree'), trees(4989, 5075, 15.5, 7, 9, 'spread-tree'), green(4983, 5075, 10.6, 13, 1.6, 'thicket'),
  // 19번: 왼쪽 사람 키의 풀과 개망초, 오른쪽 풀 비탈과 둥근 나무
  { kind: 'mown', from: 5130, to: 5440, lat: [-30, -1.75] }, { kind: 'mown', from: 5130, to: 5440, lat: [3.5, 26] }, green(5130, 5440, -3, -1.85, 0.55, 'weedy'), green(5130, 5440, -13, -4.2, 1.45, 'rank'), green(5130, 5440, -4.2, -3, 0.9, 'thicket'), ...verge(5130, 5440, 3.5, 5.5), ...bloom(5284, 5308, 5.4, 7.6), green(5130, 5440, 5.5, 14, 0.6, 'weedy'),
  green(5296, 5345, 10, 17, 2, 'thicket'), trees(5305, 5306, 13.5, 50, 10.5, 'broad-tree'), trees(5312, 5313, 9.6, 50, 7.5, 'broad-tree'), trees(5298, 5299, 16.5, 50, 8.5, 'broad-tree'), trees(5330, 5331, 7, 50, 8, 'spread-tree'),
  // 20번: 왼쪽 키 큰 산울타리와 길가의 낮은 산울타리, 오른쪽 풀
  { kind: 'mown', from: 5440, to: 5730, lat: [-30, -1.75] }, { kind: 'mown', from: 5440, to: 5730, lat: [3.05, 24] }, green(5564, 5614, -6.4, -4.6, 3.1, 'dense'), green(5564, 5614, -4.9, -4.2, 1.2, 'dense'), green(5440, 5730, -2.7, -1.85, 0.5, 'clipped'), green(5440, 5575, -7, -2.7, 0.5, 'weedy'), green(5614, 5719, -7, -2.7, 0.5, 'weedy'), ...verge(5440, 5730, 3.05, 5), green(5440, 5730, 5, 8, 0.7, 'weedy'), green(5583, 5589, 6.5, 9.5, 1.1, 'kudzu'), trees(5596, 5597, -9, 50, 0.4, 'redpine'),
  // 21번: 앞에 은행나무 하나, 왼쪽 흙길과 떨기, 멀리 산울타리와 소나무, 오른쪽 아래 자갈길
  { kind: 'mown', from: 5730, to: 5945, lat: [-34, -1.75] }, { kind: 'mown', from: 5730, to: 5945, lat: [1.8, 24] }, green(5881, 5885.5, -3.8, -2, 1.0, 'thicket'), green(5730, 5888, -7, -1.9, 0.4, 'weedy'), green(5892, 5937, -9, -2, 0.4, 'weedy'), green(5889, 5927, -16.5, -14.8, 1.3, 'dense'), trees(5891, 5917, -19, 8, 0.42, 'redpine'), trees(5890.5, 5891, 2.9, 50, 11.2, 'poplar'), green(5730, 5945, 1.8, 6.5, 0.12, 'turf'),
  { kind: 'path', mat: 'soil', w: 3, pts: [[5886, -1.9], [5887, -6], [5886, -12], [5880, -22]] }, { kind: 'path', mat: 'soil', w: 3.4, pts: [[5730, 9], [5879, 8.8], [5907, 7.6], [5937, 7.4]] },
  // ---- 22~35번 ----
  // 22번: 난간 너머의 짙은 덤불, 건물 벽 앞의 작은 상록수
  { kind: 'mown', from: 5945, to: 6006, lat: [-34, -17.5] }, { kind: 'mown', from: 6006, to: 6076, lat: [-34, -15] }, { kind: 'mown', from: 6076, to: 6108, lat: [-34, -19.2] }, { kind: 'mown', from: 6108, to: 6265, lat: [-34, -12.7] }, { kind: 'mown', from: 5945, to: 6265, lat: [2, 36] }, /* 5.96~6.00km 는 건물 앞마당이라 덤불이 없다(2025년 참고 자료) */ green(6112, 6228, -17.5, -13, 1.5, 'thicket'), green(6240, 6252, -20, -15.5, 1.5, 'thicket'), trees(6183.5, 6184, 14.2, 50, 0.42, 'nutpineA'), trees(6190.5, 6191, 13.8, 50, 0.4, 'nutpineA'), trees(6197, 6204, 13, 5, 0.36, 'nutpineA'),
  // 23번: 왼쪽 칡이 덮은 비탈, 오른쪽 풀과 떨기 하나. 24번: 왼쪽 짙은 덤불과 나무
  { kind: 'mown', from: 6265, to: 6700, lat: [-14, -1.75] }, { kind: 'mown', from: 6265, to: 6700, lat: [1.8, 22] }, green(6330, 6700, -8, -2.6, 1.3, 'kudzu'), green(6330, 6700, -13, -8, 2.6, 'thicket'), green(6330, 6700, 1.8, 7, 0.55, 'weedy'), green(6330, 6700, 7, 11, 0.6, 'bank'), green(6488, 6494, 6, 8.8, 2, 'thicket'), trees(6477, 6519, -11, 8, 6.5, 'broad-tree'),
  { kind: 'mown', from: 6700, to: 6922, lat: [1.8, 24] }, green(6713, 6922, -7, -3.1, 2.3, 'thicket'), trees(6716, 6922, -6, 5.4, 7.5, 'spread-tree'), green(6713, 6922, 2.2, 5, 0.4, 'weedy'),
  // 25번: 찻길 건너 사암 담, 오른쪽 흙과 강물. 26번: 가드레일과 길 사이의 벚나무 줄, 철선 난간 너머의 덤불
  { kind: 'mown', from: 6922, to: 7518, lat: [-16.5, -11] }, green(6922, 7030, -21, -11.4, 1.3, 'thicket'), { kind: 'mown', from: 7100, to: 7205, lat: [-62, -11] }, { kind: 'mown', from: 7374, to: 7442, lat: [-32, -11] }, green(7200, 7366, -21, -11.6, 1.3, 'thicket'), green(7446, 7518, -21, -11.6, 1.3, 'thicket'), green(7036, 7096, -27, -20, 1.7, 'thicket'), { kind: 'mown', from: 6922, to: 7518, lat: [1.8, 24] }, green(6922, 7260, 4.4, 7, 0.35, 'weedy'), green(7089, 7096, 2.6, 4.4, 1.2, 'thicket'), green(7036, 7104, -20, -14.6, 0.7, 'kudzu'), trees(7267, 7518, -1.9, 7.4, 6.5, 'cherry-tree'), green(7100, 7518, -2.9, -1.6, 0.18, 'turf'), green(7100, 7300, -5.8, -2.9, 0.45, 'weedy'), green(7384, 7518, -4.2, -2.6, 0.45, 'weedy'), green(7260, 7518, 2, 5.4, 1.2, 'bank'),
  // 27번: 붉은 가림벽 위의 잡풀, 오른쪽 난간 너머의 나무숲
  /* 2025년 참고 자료: 길과 찻길 사이의 띠, 오른쪽 소나무밭 */ green(7560, 7700, -5, -2.4, 0.5, 'weedy'), trees(7612, 7708, -3.9, 10.5, 3.6, 'spread-tree'), green(7806, 7868, -3.2, -2, 0.4, 'weedy'), ...[7, 10.2, 13.4, 16.6].map((l, i) => trees(7806 + i, 7902, l, 3.6, 0.34, 'redpine')),
  green(7620, 7690, -43, -26, 0.7, 'weedy'), green(7690, 7765, -44, -26, 0.7, 'weedy'), { kind: 'mown', from: 7560, to: 7690, lat: [-60, -5] }, { kind: 'mown', from: 7690, to: 7820, lat: [-84, -5] }, trees(7658, 7763, 6.2, 5.5, 6.5, 'spread-tree'), green(7643, 7740, 4.4, 6.2, 1.4, 'thicket'),
  // 28번: 오른쪽 벚나무 줄과 그 밑의 억새, 가게 마당
  { kind: 'mown', from: 7880, to: 8240, lat: [-34, -10] }, { kind: 'mown', from: 7880, to: 8240, lat: [1.8, 34] }, trees(7947, 7982, 2.9, 5.7, 7, 'cherry-tree'), green(7940, 8000, 2.3, 4.6, 0.95, 'reed'), green(7880, 8240, 4.6, 9, 0.2, 'weedy'), trees(8062, 8063, -12, 50, 4.5, 'spread-tree'),
  // 29번: 왼쪽 도랑가 풀과 큰 나무 하나, 오른쪽 돌쌓기 위의 가는 측백 줄
  { kind: 'mown', from: 8240, to: 8500, lat: [-24, -10] }, { kind: 'mown', from: 8240, to: 8500, lat: [1.8, 36] }, green(8240, 8400, -18, -13.4, 0.5, 'weedy'), trees(8281, 8282, -19, 50, 7.5, 'broad-tree'), green(8278, 8285, -21.5, -16.5, 2, 'thicket'), trees(8277, 8298, 5, 1.7, 0.17, 'nutpineA'),
  // 30번: 왼쪽 건물 앞을 비움. 31번: 왼쪽 비탈을 덮은 덩굴과 덤불, 오른쪽 흰 담 뒤 소나무
  { kind: 'mown', from: 8500, to: 8640, lat: [-30, -9.8] }, { kind: 'mown', from: 8500, to: 9000, lat: [1.8, 36] }, green(8640, 8800, -17, -14.2, 1.5, 'kudzu'), green(8640, 8800, -21, -17, 2.2, 'thicket'), green(8800, 9000, -14, -10.6, 1.5, 'kudzu'), green(8800, 9000, -19, -14, 2.2, 'thicket'), trees(8856, 8872, 8, 5.2, 0.24, 'redpine'), green(8863, 8876, 11.6, 13, 0.6, 'dense'),
  // 32번: 양쪽 난간 밑의 칡, 왼쪽 난간 뒤 벚나무 줄. 33번: 왼쪽 길섶 풀과 큰 나무 터널. 34번: 왼쪽 돌 틈의 풀
  { kind: 'mown', from: 9000, to: 9604, lat: [1.8, 22] }, green(9000, 9306, -3, -2.1, 0.7, 'kudzu'), green(9000, 9306, 2.1, 3.6, 0.6, 'kudzu'), trees(9008, 9186, -3, 9, 8, 'cherry-tree'), trees(9234, 9304, -3, 9, 8, 'cherry-tree'), /* 30·31번 사이: 길과 찻길 사이의 나무와 덤불 */ green(8606, 8796, -4.2, -1.9, 0.9, 'thicket'), trees(8606, 8800, -3, 10, 7.5, 'spread-tree'), { kind: 'mown', from: 9000, to: 9306, lat: [-20, -2] },
  green(9306, 9604, -3.4, -1.75, 0.7, 'weedy'), ...bloom(9452, 9472, -3.2, -2), trees(9308, 9604, -4, 8.4, 7, 'spread-tree'), green(9306, 9604, -5.6, -3.4, 0.5, 'weedy'), green(9440, 9604, -17, -10.8, 2.6, 'thicket'), trees(9459, 9460, -4.2, 50, 8.5, 'cherry-tree'), green(9306, 9604, 1.6, 2.1, 0.12, 'turf'), green(9306, 9604, 2.4, 4, 0.5, 'bank'),
  // 34번 찻길 건너의 깎은 바위 비탈. 높이는 참고 자료에서 재고 앞뒤 끝은 어림
  { kind: 'cliff', from: 9620, to: 9870, lat: -16.4, h: [3, 6, 7, 7, 7.5, 8, 7.5, 7, 6, 3], look: 'rock', lean: 0.5, green: 0.55 }, { kind: 'mown', from: 9620, to: 9870, lat: [-20, -12] },
  { kind: 'mown', from: 9604, to: 9902, lat: [-5.4, -1.9] }, trees(9608, 9728, -4.8, 9.5, 5.5, 'spread-tree'), { kind: 'mown', from: 9604, to: 9902, lat: [1.8, 22] }, green(9604, 9902, -5.7, -4.5, 0.75, 'weedy'), green(9604, 9902, -5.7, -3.9, 0.9, 'heath'), green(9604, 9902, -4.5, -2.3, 0.6, 'weedy'), green(9604, 9902, 2.4, 4.4, 0.7, 'bank'), trees(9779, 9781, 4.6, 50, 4.5, 'spread-tree'),
  // 35번: 왼쪽 돌담 위의 덩굴, 오른쪽 나무숲
  green(9990, 10110, -16.5, -14.4, 1.4, 'kudzu'), trees(9990, 10100, 4.4, 5.4, 6.5, 'spread-tree'), trees(9993, 10100, 8, 6.4, 9, 'broad-tree'), green(9990, 10100, 2.6, 5, 0.5, 'weedy'),
  // ---- 36~50번 ----
  { kind: 'mown', from: 10090, to: 10498, lat: [-40, -9] }, /* 참고 자료: 찻길 바로 왼쪽까지 산비탈 숲 */ { kind: 'mown', from: 10498, to: 10600, lat: [-13, -9] }, /* 앞줄 나무에 가리는 뒤쪽은 비워 삼각형을 줄인다 */ { kind: 'mown', from: 10498, to: 10600, lat: [-40, -21] }, { kind: 'mown', from: 10090, to: 14470, lat: [1.8, 38] }, { kind: 'mown', from: 10800, to: 14470, lat: [-40, -9] },
  // 36번: 왼쪽 마당 끝의 소나무, 오른쪽 자갈 마당 너머의 떨기나무. 37번: 왼쪽 비탈의 덤불, 오른쪽 울타리 너머 마른 덤불
  trees(10369, 10371, -24, 50, 0.45, 'redpine'), /* 참고 자료: 갓길 너머 나무숲 */ trees(10262, 10336, 6.5, 6.5, 7, 'spread-tree'), trees(10265, 10330, 12, 7, 8, 'broad-tree'), green(10258, 10340, 4.4, 8, 0.8, 'weedy'), green(10346, 10352, 8, 14, 0.9, 'thicket'), green(10371, 10415, -22, -9, 0.4, 'hay'),
  green(10600, 10800, -20, -11.6, 1.4, 'kudzu'), trees(10675, 10683, -12.5, 6, 4.5, 'spread-tree'), green(10600, 10740, 4.1, 7.5, 0.8, 'kudzu'),
  // 38번: 왼쪽 밭과 덩굴에 덮인 헛간. 39번: 왼쪽 소나무와 활엽수, 오른쪽 마당의 큰 나무 둘과 소나무
  green(10966, 10991, -14.6, -12.4, 2, 'kudzu'), green(10890, 10964, -20, -13, 0.25, 'weedy'), trees(11253, 11270, -18, 6, 0.55, 'redpine'), trees(11258, 11278, -23, 7, 8, 'broad-tree'), trees(11263.5, 11264, 7.2, 50, 10, 'young-zelkova'), trees(11267, 11268, 8.6, 50, 10, 'young-zelkova'), 
  // 40번: 왼쪽 턱 너머의 산울타리와 멀리 나무 줄, 오른쪽 낙엽 깔린 풀밭의 나무숲
  green(11505, 11601, -15, -13, 1.15, 'clipped'), trees(11553, 11605, -36, 7, 7, 'spread-tree'), green(11520, 11690, 3.8, 18, 0.12, 'lawn'), trees(11548, 11665, 6.4, 6.6, 6.5, 'spread-tree'), trees(11546, 11665, 11.5, 7.4, 7, 'cherry-tree'), green(11554, 11561, 8.5, 11, 1.4, 'thicket'), trees(11617, 11618, -13.4, 50, 4.5, 'spread-tree'),
  // 41번: 왼쪽 담 앞 떨기. 42번: 왼쪽 밭둑의 마른 풀. 43번: 오른쪽 자갈 마당 너머 나무
  green(11869, 11880, -13.5, -11.5, 1.5, 'thicket'), green(12136, 12243, -16, -12.8, 0.5, 'heath'), trees(12454, 12477, 19, 7.5, 8, 'spread-tree'), trees(12471, 12476, 13, 50, 4.4, 'spread-tree'),
  // 44번: 왼쪽 가드레일 너머 떨기와 버드나무. 45번: 왼쪽 떨기 띠, 오른쪽 주유소 뒤 나무
  green(12696, 12706, -16, -11.4, 1.3, 'thicket'), green(12768, 12786, -16, -11.4, 1.3, 'thicket'), trees(12751, 12752, -13, 50, 5, 'weeping'), green(13031, 13066, -16, -11.4, 1.2, 'thicket'), trees(13100, 13124, 16, 8, 10, 'poplar'), trees(13041, 13043, 24, 50, 10, 'spread-tree'),
  // 47번: 왼쪽 마당 뒤의 소나무 숲과 노란 나무, 오른쪽 건물 앞 소나무. 48번: 왼쪽 비탈 숲, 마당 끝 산울타리
  trees(13655, 13681, -26, 6, 0.6, 'redpine'), trees(13659, 13663, -13, 50, 7.5, 'broad-tree'), trees(13653, 13659, 8, 5, 0.32, 'redpine'), trees(13934, 13981, -20, 11, 5.5, 'broad-tree'), green(13916, 13947, -13, -10.4, 1.1, 'thicket'), trees(13951, 13952, -13, 50, 0.4, 'redpine'),
  // 49번: 오른쪽 막돌 담 앞의 잎 성긴 나무, 산기슭 숲. 왼쪽 나무는 뒤로 물러 있다
  trees(14232, 14233, 3.3, 50, 4.6, 'slim', { airy: true }), trees(14240, 14258, 10, 7, 8, 'spread-tree'), trees(14216, 14290, 25, 7, 8, 'spread-tree'), trees(14212, 14213, -17, 50, 6, 'sapling-cherry'),
  // 50번: 왼쪽 돌 축대 위의 마당과 떨기, 키 큰 나무 하나. 오른쪽 자갈 갓길, 큰 나무와 숲
  { kind: 'mown', from: 14490, to: 14640, lat: [-13, -2] }, green(14524, 14625, -22, -12, 0.7, 'weedy'), { kind: 'mown', from: 14490, to: 14640, lat: [2, 9] }, green(14534, 14548, -10, -6, 0.9, 'dense'), green(14521, 14536, -4.05, -3.65, 0.6, 'weedy'), green(14538, 14640, -6.5, -3.4, 0.4, 'weedy'), trees(14541, 14542, -7.4, 50, 10, 'young-zelkova'), trees(14529, 14530, 7.4, 50, 6.8, 'cherry-tree'), green(14533, 14605, 4.6, 7, 1.0, 'thicket'), trees(14538, 14640, 10, 6, 9, 'broad-tree'), trees(14541, 14640, 15, 7, 11, 'broad-tree'), green(14490, 14533, 4.2, 8, 0.2, 'weedy'),
  // 52~53번: 난간 밑 풀은 길 끝까지, 왼쪽 칡 비탈, 오른쪽 자갈 갓길과 칡 띠, 난간 바로 뒤의 낮은 숲
  green(14850, 15409, -2.95, -1.98, 0.26, 'turf'), green(14980, 15300, -15, -2.9, 1.15, 'kudzu'), ...[-15, -10, -5, 0, 5, 10].map((l) => ({ kind: 'mown' as const, from: 14820, to: 14850, lat: [l, l + 5] as [number, number] })), /* 터널 입구: 숲 덮개가 길로 내려오지 않게 5m 띠로 비운다(터널 위는 노선 거리로 가리지 못한다) */ { kind: 'mown', from: 14850, to: 15409, lat: [-70, -2.7] }, { kind: 'mown', from: 14850, to: 15409, lat: [3.6, 26] }, green(14850, 15409, 2.7, 3.2, 0.12, 'turf'), green(14850, 15409, 3.1, 3.9, 0.28, 'weedy'), trees(15079, 15080, -8.2, 50, 3.4, 'slim'), green(14850, 15409, 3.8, 6.8, 0.5, 'kudzu'),
  green(14850, 15330, 6.8, 9.8, 1.7, 'thicket'), trees(14860, 15330, 10, 7, 3.9, 'spread-tree'), trees(14863, 15330, 15, 11, 5, 'broad-tree'), green(15330, 15409, 6.8, 10, 1.6, 'bank'),
  // 53번 왼쪽의 큰 나무 줄과 그 밑의 짙은 덤불
  trees(15346, 15412, -8.6, 8.2, 11, 'spread-tree'), trees(15350, 15412, -13.5, 9, 13, 'broad-tree'), green(15300, 15358, -6.4, -3.4, 1.0, 'kudzu'), green(15346, 15409, -17, -11, 2.4, 'thicket'), green(15358, 15409, -8, -2.9, 0.25, 'weedy'),
  ...MID_WAYSIDE, ...UP_WAYSIDE, ...GANG_WAYSIDE, ...CHON_WAYSIDE, ...LOOK_WAYSIDE, ...NEAR_WAYSIDE,
  ...UIAM_WAYSIDE, ...LAKE_WAYSIDE, ...SEO_WAYSIDE,
];
