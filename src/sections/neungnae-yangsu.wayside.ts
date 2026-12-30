import { EXTRA, RELIEF_22 } from './namhangang-22-45';
import type { FenceDef, PaveKind, ReliefDef, SectionDef, WaysideDef } from './types';

/** 능내역~양수역 길가 모습. 번호는 참고 자료의 지점이다.
 *  지점의 자리는 받은 위도·경도를 노선에 투영한 값이다.
 *  참고 자료에 보이는 범위(대략 앞뒤 60m)만 확인한 것이고, 시작과 끝 거리는 참고 자료에서 어림했다. */
const pave = (from: number, to: number, a: number, b: number, mat: Extract<WaysideDef, { kind: 'pave' }>['mat']): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat });
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf'], over = false): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf, over });
type Tree = Extract<WaysideDef, { kind: 'trees' }>;
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Tree['species'], stake = false): WaysideDef => ({ kind: 'trees', from, to, lat, gap, size, species, stake });
type Prop = Extract<WaysideDef, { kind: 'prop' }>;
const prop = (type: Prop['type'], s: number, lat: number, to?: number, text?: string): WaysideDef => ({ kind: 'prop', type, s, lat, to, text });
const path = (mat: PaveKind, w: number, ...pts: [number, number][]): WaysideDef => ({ kind: 'path', mat, w, pts });
type House = Extract<WaysideDef, { kind: 'house' }>;
const house = (from: number, to: number, a: number, b: number, h: number, look: House['look'], wall: string, roof: string): WaysideDef => ({ kind: 'house', from, to, lat: [a, b], h, look, wall, roof });

/** 길보다 낮은 땅. 고도 자료가 성글어 드러나지 않는 높이차를 참고 자료의 난간 너머 모습에서 어림했다 */
export const relief: ReliefDef[] = [...RELIEF_22,
  { from: 3118, to: 3222, lat: [8, 24], dy: -0.15 },
  { from: 3690, to: 3850, lat: [9, 75], dy: -4.1, flat: 5 }, { from: 3700, to: 3826, lat: [-24, -8], dy: -3, flat: 3.4 },
  { from: 4330, to: 4440, lat: [-100, -9], dy: -9.4, flat: 4.2, ramp: 34 }, { from: 4325, to: 4395, lat: [10, 60], dy: -5.2, flat: 4.6, ramp: 18 },
  { from: 5060, to: 5262, lat: [-110, -9], dy: -4.5, flat: 4.6 }, { from: 5060, to: 5262, lat: [9, 90], dy: -5.5, flat: 5 },
  { from: 5960, to: 6075, lat: [8, 45], dy: -0.5 },
];

export const wayside: WaysideDef[] = [
  // 전국 참고 자료 22~45번에 맞춘 자리는 namhangang-22-45.ts
  // 1 나무 그늘막과 왼쪽 덤불 비탈
  prop('pergola', 90, 5.1, 114), pave(89.5, 114.5, 3.24, 6.9, 'deck'), green(30, 118, -11, -2.3, 1.9, 'hedge'), green(40, 114, 7.2, 12, 2, 'hedge'), ...EXTRA,
  // 2 능내역 서쪽: 흙 갓길, 버팀목을 댄 가로수와 자연석, 콘크리트 길, 대여소 앞 바닥
  pave(395, 432, -4.1, -1.75, 'gravel'), pave(432, 545, -4.35, -1.75, 'dirt'), trees(497, 545, -3.55, 5.8, 0.62, 'zelkova', true), prop('boulders', 500, -3.6, 545),
  pave(410, 545, -13, -9.4, 'concrete'), pave(403, 431.6, 3.25, 12.5, 'concrete'), prop('bike-sign', 432.2, 3.75, undefined, '10'),
  green(436, 540, 4.7, 9.5, 2.6, 'dark'), trees(438, 536, 6.6, 5.5, 0.62, 'green'), trees(456, 520, 9.6, 9, 0.72, 'nutpineA'),
  // 3 능내역 앞: 나무 마루, 낮은 은색 난간, 배수구 덮개, 넓은 콘크리트 앞마당
  pave(546, 574, -2.05, -1.74, 'concrete'), pave(546, 574, -4.5, -2.05, 'deck'), prop('silver-rail', 546, -4.55, 574), prop('racks', 553, -3.6, 559), prop('station-lamp', 571, -8.4), prop('slab', 590, -2.9), prop('benches', 549, -6.1, 566),
  pave(545, 612, 3.3, 3.85, 'grate'), pave(545, 612, 3.85, 9.3, 'concrete'), pave(560, 582, 9.3, 15.5, 'gravel'), prop('posts', 562, 8.9, 570), prop('benches', 572, 9.4, 583), prop('canopy', 570, 14, 582), prop('shop', 551, 13.5, 561),
  prop('board', 588, 8, undefined, '능내역 안내도'), prop('racks', 584, 6.6, 594), trees(585, 600, 10.5, 6, 0.6, 'cherry'), trees(546, 600, 20, 6, 0.8, 'green'), green(596, 640, 5.2, 11, 1.8, 'dark'), trees(604, 640, 8.6, 6, 0.75, 'green'),
  // 4 옛 철길을 따라 난 풀밭과 덤불
  green(790, 925, -12, -6.4, 1.9, 'hedge'), green(700, 925, -6.2, -5.1, 0.35, 'vine'), green(780, 925, 5.6, 8.5, 0.6, 'vine'), trees(862, 890, 6.6, 8, 0.6, 'zelkova'), trees(896, 925, 7.4, 13, 0.62, 'green'), prop('board', 868, 8, undefined, '다산길 안내'), prop('board', 859, 8.6, undefined, '남양주'),
  // 5 침목이 드러난 옛 선로와 왼쪽 숲
  green(1050, 1200, -11, -5.4, 2.1, 'hedge'), green(1050, 1200, -5.3, -4.6, 0.3, 'vine'), green(1026, 1250, 3.9, 8.5, 0.6, 'vine'), trees(1062, 1200, 8.2, 11, 0.7, 'green'), prop('bike-sign', 1175, 4.2),
  // 6 칡 비탈, 낮은 산울타리, 통신탑
  green(1400, 1522, -11, -2.7, 0.55, 'vine'), green(1405, 1522, 3.7, 5.2, 0.95, 'hedge'), prop('telecom', 1580, -34),
  // 7 양쪽 난간과 덩굴, 가는 어린나무
  green(1640, 1800, -10, -2.5, 0.85, 'vine'), green(1640, 1800, 3.9, 8, 1, 'vine'), { ...(trees(1757, 1880, -3.1, 8, 0.8, 'sapling', true) as Tree), leafy: 3 }, { ...(trees(1700, 1800, 5.2, 11, 1, 'sapling') as Tree), leafy: 4 }, trees(1650, 1800, -10.5, 8, 0.8, 'green'),
  // 8 왼쪽 밭과 모래 둔덕, 오른쪽 비닐하우스
  pave(1985, 2084, -5.6, -2.4, 'dirt'), green(1980, 2092, 3.9, 5.4, 0.7, 'vine'), trees(2045, 2052, -7, 9, 0.95, 'willow'), prop('greenhouse', 2053, 12.5, 2073), prop('greenhouse', 2053, 19, 2073), prop('container', 2095, -34),
  // 9 양쪽 배수구 덮개와 버팀목을 댄 나무, 숲 비탈
  pave(2190, 2368, -2.45, -1.95, 'grate'), pave(2190, 2368, 3.45, 3.95, 'grate'), trees(2201, 2410, -3.5, 7, 0.55, 'cherry', true), trees(2204, 2368, 4.9, 7, 0.55, 'cherry', true), green(2190, 2415, -11, -4.1, 0.9, 'hedge'), green(2190, 2372, 5.6, 11, 1.2, 'dark'),
  // 10 왼쪽 숲 벽과 배수구. 2015년의 그늘막과 벽돌 바닥은 최근 참고 자료에 없어 뺐다
  pave(2430, 2650, -2.95, -2.35, 'grate'), green(2430, 2690, -5, -3.1, 0.5, 'vine'), green(2430, 2650, -11, -4.8, 3.2, 'hedge'), trees(2432, 2650, -8.4, 7, 0.75, 'green'),
  green(2430, 2650, 3.95, 11, 0.75, 'vine'), trees(2589, 2599, 13, 9, 0.62, 'redpine'), prop('pylon', 2591, 36), prop('pylon', 2513, 24),
  // 11 우거진 나무 그늘과 덤불, 난간 없음
  pave(2752, 2925, -2.75, -2.3, 'grate'), green(2752, 2925, -9, -3, 2.3, 'hedge'), trees(2756, 2925, -5.6, 7, 0.85, 'green'), green(2752, 2925, 4, 8.5, 1.8, 'hedge'), prop('pylon', 2915, 26),
  // 12 진중리 건널목: 보도블록과 점자블록, 화강석 턱, 주황 봉, 나란한 찻길과 머리 위 가로 신호등
  pave(3153, 3240, 5, 7.1, 'block'), prop('tactile', 3153, 6.2, 3240), prop('curb', 3153, 7.2, 3240), /* 큰길까지 이어진 아스팔트와 왼쪽 마을 찻길 어귀(2025-11, 자리는 참고 자료) */ pave(3126, 3152, 2.2, 7.5, 'asphalt'), pave(3127, 3149, -9, -2.2, 'asphalt'), path('asphalt', 11, [3138, -7], [3137, -16], [3134, -30]), prop('cross-sign', 3154, 4.6, undefined, '신호'), pave(3116, 3226, 7.3, 23.4, 'asphalt'), prop('yellow-line', 3118, 7.9, 3224), prop('yellow-line', 3118, 15.9, 3224), prop('yellow-line', 3118, 16.2, 3224), prop('stripes', 3120, 12.1, 3222, '#e2e0d8,0.13,3,8'), prop('stripes', 3160, 19.6, 3202, '#a8412f,3,1.6,5.2'),
  prop('flex-posts', 3152, 12.2, 3195), prop('signal-arm', 3156.5, 21.2, undefined, '8'), prop('guardrail', 3118, 23.7, 3224), prop('wires', 3110, 25.2, 3246), green(3116, 3224, 24.4, 31, 1.6, 'hedge'), trees(3120, 3224, 29, 9, 0.75, 'green'),
  green(3163, 3240, 3.5, 4.8, 0.7, 'hedge'), trees(3203, 3240, -7, 14, 0.6, 'cherry'), trees(3228, 3235, 6, 20, 0.7, 'zelkova'),
  // 13 칡이 덮은 왼쪽 비탈과 개망초
  green(3310, 3512, -19, -3, 1.3, 'vine'), green(3330, 3512, -2.9, -2, 0.45, 'daisy'), green(3310, 3506, 3.9, 8, 0.7, 'vine'), trees(3476, 3500, 6.4, 24, 0.6, 'cherry'),
  // 14 진중삼거리: 비닐하우스 뼈대와 그물 밭, 둑 아래 찻길과 양수로, 색색 조형물, 조명탑
  { kind: 'mown', from: 3700, to: 3840, lat: [-24, -3.3] }, { kind: 'mown', from: 3690, to: 3852, lat: [3.3, 36] }, green(3640, 3700, -8, -2.6, 0.6, 'vine'), green(3700, 3800, -4.4, -2.6, 0.32, 'vine'), green(3640, 3835, 3.6, 5.6, 0.4, 'vine'), green(3640, 3748, 5.6, 10, 0.45, 'tall'), green(3764, 3835, 5.6, 10, 0.45, 'tall'), pave(3705, 3800, -22, -7, 'dirt'), prop('hoops', 3710, -12, 3798), prop('nets', 3738, -18.6, 3796),
  pave(3732, 3834, 10.5, 16.8, 'block'), prop('curb', 3732, 17, 3834), pave(3690, 3852, 17.1, 29, 'asphalt'), prop('yellow-line', 3692, 23, 3850), prop('yellow-line', 3692, 23.3, 3850), prop('stripes', 3692, 20, 3850, '#e2e0d8,0.13,3,8'), prop('stripes', 3692, 26.4, 3850, '#e2e0d8,0.13,3,8'), path('asphalt', 12, [3746, 28], [3744, 44], [3740, 62], [3734, 84]),
  prop('stripes', 3766, 18.4, 3770.5, '#e2e0d8,2.4,0.45,0.9'), prop('stripes', 3766, 22.9, 3770.5, '#e2e0d8,2.4,0.45,0.9'), prop('stripes', 3766, 27.2, 3770.5, '#e2e0d8,2.4,0.45,0.9'),
  prop('letters', 3750.6, 9.3), prop('light-tower', 3764, 29.4), prop('signal-arm', 3762, 16.4, undefined, '4'), prop('signal-arm', 3790, 30.5, undefined, '8'), prop('guide-sign', 3796, 16.6, undefined, '양수리/서울'), prop('guide-sign', 3741, 30.4, undefined, '진중삼거리|#1d5fa8'), prop('wires', 3692, 31, 3850), prop('board', 3840, 13, undefined, '진중삼거리'),
  house(3782, 3796, 42, 52, 4.2, 'store', '#d8d2c4', '#3c7d55'), house(3800, 3811, 40, 49, 6.4, 'brick', '#a5705a', '#5d5f60'), house(3818, 3832, 41, 52, 3.4, 'gable', '#d6cfbf', '#8a4b3b'), house(3712, 3726, 40, 50, 3.4, 'gable', '#cfc7b6', '#47667f'), trees(3694, 3726, 34, 8, 0.7, 'zelkova'), trees(3800, 3850, 34, 9, 0.7, 'zelkova'),
  // 15 왼쪽 큰 나무 그늘과 배수구, 오른쪽 키 큰 풀밭
  pave(3900, 4072, -2.8, -2.35, 'grate'), trees(3905, 4072, -5.2, 7, 0.9, 'green'), green(3895, 4072, -9, -3.2, 1.7, 'dark'), green(3895, 4068, 4, 10, 1, 'tall'), prop('pylon', 4045, 30),
  // 16 밝은광장: 둑 아래로 내려다보이는 꽃밭과 산책로, 덩굴이 넘어온 판 난간, 미끄럼주의 표지, 검은 이층 쉼터.
  //    산책로와 찻길 자리는 참고 자료(2024년), 둑 높이와 꽃은 참고 자료(2015년)를 보았다
  { kind: 'mown', from: 4326, to: 4452, lat: [-104, -3.3] }, { kind: 'mown', from: 4326, to: 4400, lat: [7, 40] }, green(4300, 4346, 3.8, 8, 1.3, 'vine'), green(4346, 4385, 3.45, 8, 1.3, 'vine'), green(4385, 4412, 3.8, 8, 1.3, 'vine'), green(4300, 4330, -8.5, -2.25, 0.8, 'vine'), green(4330, 4425, -4.8, -2.25, 0.5, 'vine'), green(4330, 4425, -13, -4.8, 0.55, 'vine'), green(4346, 4385, 3.5, 6, 1.15, 'flower'), green(4385, 4412, 3.9, 6, 1.15, 'flower'), green(4345, 4425, -4.4, -2.4, 0.4, 'daisy'), green(4300, 4330, -24, -9, 0.9, 'hedge'), green(4330, 4425, -26, -13, 0.45, 'vine'), { ...(trees(4306, 4425, -3.3, 7, 1.05, 'sapling') as Tree), leafy: 1 }, prop('bike-sign', 4381.4, 3.9), prop('slip-sign', 4389.4, 3.55, undefined, '미끄럼주의'),
  trees(4407, 4407.5, 13.6, 9, 0.92, 'green'), trees(4404, 4410, 25.5, 5, 0.95, 'cherry'), trees(4369, 4378, 27, 5, 1.05, 'green'), trees(4346, 4357, 26, 6, 0.95, 'green'), trees(4300, 4342, 24, 8, 0.8, 'green'), green(4325, 4400, 9, 20, 1.3, 'hedge'),
  path('concrete', 2.6, [4351, -31], [4360, -34], [4381, -88]), /* 인증센터 부스가 선 나무 바닥(2025년 사진) */ path('deck', 4, [4374.1, -90.9], [4383.9, -87.6]), path('concrete', 2.6, [4379, -76], [4407, -63]), path('concrete', 2.6, [4415, -77], [4398, -34]), path('concrete', 2.6, [4404, -50], [4429, -33]), path('concrete', 3.2, [4361, -32], [4384, -31], [4406, -27], [4429, -32]),
  path('asphalt', 5.5, [4347, -105], [4383, -93], [4414, -81], [4433, -69], [4444, -52], [4453, -32], [4460, -12]), path('asphalt', 5.5, [4311, 22], [4353, 26], [4389, 35], [4420, 34], [4452, 18]), 
  green(4366, 4396, -58, -36, 0.75, 'flower'), green(4400, 4426, -48, -36, 0.75, 'flower'), green(4386, 4404, -62, -44, 0.75, 'flower'), green(4404, 4428, -74, -54, 0.75, 'flower'), green(4384, 4402, -86, -74, 0.7, 'flower'), green(4335, 4356, -80, -38, 0.7, 'tall'), house(4387, 4392, -101, -97, 2.6, 'shed', '#c9c4b6', '#a8642c'),
  trees(4364, 4428, -29, 7, 0.3, 'zelkova'), trees(4366, 4396, -42, 7.5, 0.28, 'zelkova'), trees(4388, 4428, -52, 8, 0.28, 'zelkova'), trees(4390, 4428, -72, 8, 0.28, 'cherry'), trees(4318, 4350, -40, 8, 0.75, 'willow'), trees(4320, 4350, -24, 9, 0.7, 'green'),
  // 17 북한강철교 들머리: 네모 기둥, 등나무 덩굴, 남양주시 표지
   green(4436.5, 4457, -4.2, -1.95, 1.75, 'hedge', true), green(4437, 4453.5, -2.9, -2.3, 1.75, 'vine', true), green(4437, 4453, -2.8, -2.25, 1.6, 'hedge', true), green(4438, 4452, -2.7, -2.3, 1.7, 'vine', true), trees(4458, 4476, 12, 5.5, 0.62, 'redpine'),
  // 18 양수리: 시멘트 바닥, 판 난간, 버팀목을 댄 가는 나무. 왼쪽 아래 찻길과 고가 밑 자재 마당, 오른쪽 벽돌 건물
  { kind: 'mown', from: 5050, to: 5290, lat: [-64, -3.3] }, { kind: 'mown', from: 5050, to: 5290, lat: [3.3, 24] }, green(5030, 5275, 3.75, 9, 0.8, 'tall'), green(5030, 5047, -11, -2.3, 0.8, 'tall'), green(5075, 5275, -11, -2.3, 0.8, 'tall'), /* 양수리 쪽 다리를 내려온 자리의 나무 데크(2015-07) */ pave(5048, 5074, -7.5, -2, 'deck'), trees(5105, 5275, -2.9, 9, 1.05, 'sapling', true), trees(5110.5, 5275, 4.6, 9, 1.05, 'sapling', true), trees(5165, 5165.5, 12, 8, 0.95, 'zelkova'), trees(5173, 5190, 14, 8, 0.8, 'zelkova'), prop('telecom', 5210, 14.5),
  path('concrete', 8, [5050, -34], [5082, -31], [5150, -23], [5225, -20], [5271, -17], [5300, -16]), path('concrete', 2, [5082, -25.8], [5150, -17.8], [5225, -14.8]), pave(5154, 5212, -47, -29, 'dirt'), pave(5098, 5122, -39, -33, 'dirt'), green(5060, 5152, -48, -36, 1, 'tall'), green(5060, 5290, -72, -62, 1.6, 'hedge'), prop('blocks', 5090, -31.6, 5146), prop('blocks', 5150, -29.4, 5206),
  
  house(5152, 5198, -60, -49, 5.2, 'shed', '#4f8f96', '#8fb6c9'), house(5070, 5082, -78, -66, 4, 'gable', '#cdc6b6', '#4d6f8c'), house(5107, 5119, -72, -62, 6.2, 'brick', '#a9775c', '#6a6d6c'), house(5139, 5151, -84, -74, 6.4, 'brick', '#c6bca8', '#76716a'), house(5188, 5202, -124, -110, 12, 'flats', '#e4e3dd', '#b9bbb7'), house(5206, 5217, -96, -82, 9, 'flats', '#e2dfd6', '#b9bbb7'), house(5236, 5248, -94, -82, 9, 'flats', '#dedcd4', '#a9aba8'),
  house(5117.5, 5132, 23, 33, 7.9, 'brick', '#d3d5d2', '#aeb0ac'), house(5132.2, 5137.4, 22, 32, 10, 'plain', '#928579', '#a59a90'), house(5198, 5232, 84, 97, 12.5, 'flats', '#cfd2d2', '#6f777b'), house(5187, 5196, 15, 24, 4.6, 'gable', '#d5cdbd', '#8f4a38'), house(5201, 5211, 22, 32, 5.6, 'gable', '#b98a6d', '#8f4a38'), house(5222, 5236, 24, 36, 6, 'brick', '#a96d54', '#5f6262'), prop('greenhouse', 5243, 29, 5268, '#b4bbb4'), prop('greenhouse', 5243, 35, 5268, '#b4bbb4'), prop('greenhouse', 5243, 41, 5268, '#b4bbb4'), pave(5240, 5268, 11, 23, 'dirt'), green(5240, 5268, 11.5, 22, 0.55, 'weedy'),
  green(5100, 5188, 11, 16, 2.4, 'dark'), trees(5144, 5182, 24, 6, 0.6, 'green'), trees(5142, 5190, 31, 6, 0.66, 'cherry'), trees(5146, 5196, 40, 7, 0.68, 'green'), trees(5070, 5116, 27, 7, 0.68, 'green'), trees(5060, 5114, 38, 7, 0.74, 'zelkova'), trees(5140, 5196, 52, 7, 0.72, 'green'), trees(5070, 5230, 66, 8, 0.8, 'green'),
  // 20 용담리: 차도와 나란한 길. 돌담과 초록 철망, 방음벽, 보도블록 인도
  pave(5690, 5832, 3.2, 7.1, 'asphalt'), prop('curb', 5690, 7.2, 5832), pave(5690, 5832, 7.3, 10.4, 'block'), prop('mesh-wall', 5724, -2.9, 5784), green(5724, 5784, -4.4, -3.1, 1.7, 'vine', true), prop('noise-wall', 5828, -2.9, 5932), prop('yellow-line', 5690, 6.7, 5832), prop('yellow-line', 5690, 3.5, 5832),
  green(5690, 5800, 10.8, 13, 0.5, 'vine'), trees(5694, 5800, 13, 8, 0.85, 'zelkova'),
  // 21 양수역 앞 광장: 붉은 벽돌 바닥, 큰 느티나무 화단, 돌 말뚝, 길 건너 주차장과 이층 상가
  { kind: 'mown', from: 5960, to: 6070, lat: [3.3, 46] }, pave(5986, 6062, -13, -1.74, 'brick'), pave(5986, 5998, 3.24, 8, 'brick'), pave(6006, 6016, 3.24, 8, 'brick'), pave(6016, 6025, 3.24, 6.3, 'brick'), pave(6025, 6062, 3.24, 8, 'brick'), pave(5966, 6016, 8.1, 21.4, 'asphalt'), pave(6016, 6025, 6.3, 21.4, 'asphalt'), pave(6025, 6064, 8.1, 21.4, 'asphalt'), prop('curb', 5968, 8.1, 6016), prop('curb', 6025, 8.1, 6062), prop('tactile', 6006, -2.6, 6060), // 44번 앞·오른쪽 참고 자료(2015-07)에서 푼 자리: 나무는 낮은 풀 띠에 서 있고 네모난 화단은 없다
  pave(6028.5, 6034, -5.1, -3.1, 'soil'), green(6028.5, 6034, -5.1, -3.1, 0.16, 'sward'), pave(6029, 6050, 3.5, 5.2, 'soil'), green(6029, 6050, 3.5, 5.2, 0.16, 'sward'),
  trees(6004.5, 6005, 5.2, 9, 0.78, 'zelkova'), trees(6031.5, 6032, -4, 9, 0.62, 'zelkova'), trees(6031.7, 6032.2, 5, 9, 0.84, 'zelkova'), trees(6041, 6041.5, 5, 9, 0.7, 'zelkova'), trees(6070, 6100, -5, 9, 0.6, 'zelkova'),
  prop('racks', 5996, -7.2, 6007), prop('stones', 6028, 7.4, 6058), prop('posts', 6017.9, 5.5, 6017.9, '#2b2c2d'), prop('posts', 6019, 5.5, 6019, '#b98d3c'), prop('posts', 6020.2, 5.5, 6020.2, '#b98d3c'), prop('posts', 6021.4, 5.5, 6021.4, '#2b2c2d'), prop('stones', 6015.9, 3.9, 6016), prop('racks', 6029.5, 6.2, 6038), prop('stones', 5988, 7.4, 6008), prop('kiosk', 6009.2, 5.6), prop('stripes', 6000.5, 14.6, 6004.5, '#dedcd4,11,0.5,1'),
  trees(5966, 5971, 23, 9, 0.75, 'redpine'), house(5946, 5966, 25, 38, 6.4, 'store', '#cdbfae', '#8a3f34'), 
];

export const oldTrack: SectionDef['oldTrack'] = { from: 386, to: 1284, gaps: [[925, 1050], [1200, 1284]], lat: [[386, -6], [432, -6], [446, -5.45], [540, -5.45], [552, -6.1], [585, -6.1], [625, -4.7], [700, -3.9], [1284, -3.65]], carriage: 427 };

const f = (from: number, to: number, side: 1 | -1, style: FenceDef['style']): FenceDef => ({ from, to, side, style });
export const fences: FenceDef[] = [
  f(0, 160, -1, 'none'), f(0, 160, 1, 'none'), f(385, 444, -1, 'none'), f(385, 925, 1, 'none'), f(925, 1026, 1, 'rail'),
  // 능내역 앞 세로살 난간: 경기도 기사 사진(2026-10-06)
  f(444, 494, -1, 'bars'), f(494, 582, -1, 'none'), f(582, 690, -1, 'bars'), f(690, 925, -1, 'none'), f(925, 1050, -1, 'rail'), f(1050, 1200, -1, 'none'), f(1200, 1330, -1, 'rail'), f(1026, 1330, 1, 'rail'),
  f(1420, 1522, -1, 'rail'), f(1522, 1640, -1, 'none'), f(1400, 1620, 1, 'none'), f(1650, 1751, -1, 'rail'), f(1751, 1900, -1, 'none'), f(1650, 1800, 1, 'rail'), f(1800, 1958, 1, 'none'), f(1900, 1958, -1, 'none'), f(1960, 2134, -1, 'rail'), f(1960, 2095, 1, 'rail'), f(2095, 2178, 1, 'none'),
  f(2180, 2424, -1, 'none'), f(2180, 2399, 1, 'none'), f(2424, 2652, -1, 'none'), f(2652, 2750, -1, 'rail'), f(2399, 2750, 1, 'rail'), f(2750, 2925, -1, 'none'), f(2750, 2925, 1, 'none'), f(2925, 2968, -1, 'rail'), f(2968, 3040, -1, 'none'), f(2925, 3040, 1, 'rail'),
  f(3120, 3240, -1, 'none'), f(3120, 3240, 1, 'none'), f(3310, 3515, -1, 'none'), f(3515, 3640, -1, 'rail'), f(3310, 3630, 1, 'rail'), f(3640, 3836, -1, 'rail'), f(3640, 3836, 1, 'rail'), f(3890, 4210, -1, 'none'), f(3890, 4210, 1, 'none'),
  f(4300, 4432, -1, 'panel'), f(4300, 4441, 1, 'panel'), f(5030, 5046, -1, 'panel'), f(5046, 5076, -1, 'none'), f(5076, 5276, -1, 'panel'), f(5030, 5276, 1, 'panel'), f(5560, 5950, -1, 'none'), f(5560, 5950, 1, 'none'), f(5950, 6107, -1, 'none'), f(5950, 6107, 1, 'none'), f(6250, 6324, -1, 'none'), f(6250, 6324, 1, 'panel'),
];
