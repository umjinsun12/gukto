import type { WorkDef } from '../world/namhangang-works';
import type { ReliefDef, WaysideDef } from './types';

/** 능내역~양수역(전국 참고 자료 22~45번)에서 예전 21지점 사이의 빈 곳. 거리는 이 구간의 자기 거리(긴 노선의 거리 - 5916).
 *  두 참고 자료 모음의 촬영 연월은 거의 같아(2015-07) 새 참고 자료는 그 사이를 채우는 자료다. 자리와 크기는 참고 자료에서 카메라 높이를 자로 삼아 어림했다 */
type Of<K extends WaysideDef['kind']> = Extract<WaysideDef, { kind: K }>;
const pave = (from: number, to: number, a: number, b: number, mat: Of<'pave'>['mat']): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat });
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Of<'green'>['leaf'], over = false): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf, over });
/** size 는 높이(m) */
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Of<'trees'>['species'], more: Partial<Of<'trees'>> = {}): WaysideDef => ({ kind: 'trees', from, to, lat, gap, size: species === 'redpine' ? size / 13.2 : size, species, ...more });
const prop = (type: Of<'prop'>['type'], s: number, lat: number, to?: number, text?: string): WaysideDef => ({ kind: 'prop', type, s, lat, to, text });
const mown = (from: number, to: number, a: number, b: number): WaysideDef => ({ kind: 'mown', from, to, lat: [a, b] });
const place = (look: Extract<WorkDef, { type: 'place' }>['look'], s: number, to = s): WorkDef => ({ type: 'place', look, from: s, to });

export const RELIEF_22: ReliefDef[] = [
  // 27 두 다리 사이: 오른쪽은 찻길까지 낮은 풀밭, 왼쪽은 낮은 덤불 둔덕
  // 25 왼쪽 다산로는 길보다 낮게 지나 다리 밑으로 든다. 참고 자료에서 읽은 높이차는 2~4m
  { from: 940, to: 1004, lat: [-70, -9], dy: -2.6, ramp: 14 },
  { from: 1490, to: 1568, lat: [4, 44], dy: -0.5, flat: 4 }, { from: 1512, to: 1560, lat: [-26, -4], dy: 0.9, flat: 3 },
  // 29 돌 축대 위의 마당
  { from: 2112, to: 2164, lat: [12.2, 27], dy: 1.5 },
  // 36 오른쪽은 산울타리 뒤로 낮다
  { from: 4072, to: 4200, lat: [6, 20], dy: -0.5 },
];

export const EXTRA: WaysideDef[] = [
  // 22 찻길 건널목 앞: 그늘막이 끝난 뒤의 덤불, 볼라드 넷과 정지 표지는 world/namhangang-2245.ts
  green(112, 134, -9.5, -2.7, 1.5, 'thicket'), green(118, 160, -17, -9.5, 1.6, 'mass'), green(115.5, 120.5, 6.2, 11, 2.3, 'thicket'),
  // 24 양옆이 벽처럼 빽빽한 곳: 옛 선로 뒤의 덤불 비탈, 오른쪽은 포장 끝 배수구에서 바로 선 짙은 잎 벽
  mown(642, 790, -26, -2), mown(642, 782, 3.6, 24), green(646, 790, -11.5, -6.6, 3.6, 'bluff'), green(642, 782, 4.3, 11, 6, 'bluff'), green(642, 790, -5.6, -4.5, 0.5, 'weedy'), green(642, 790, -3.2, -2.1, 0.35, 'weedy'), pave(642, 782, 3.34, 3.8, 'grate'), trees(650, 786, -12, 13, 7.5, 'broad-tree'), trees(654, 780, 9.5, 18, 8, 'broad-tree'),
  // 25 양쪽 난간. 왼쪽 아래로 찻길, 오른쪽 아래로 길과 호수
  mown(925, 1012, -34, -2), mown(1012, 1050, -9, -2), mown(925, 1026, 3.4, 34), green(925, 1050, -4.6, -2.6, 0.4, 'sward'), green(930, 1026, 3.9, 7, 0.55, 'creeper'), green(990, 1002, -64, -42, 5, 'bluff'), green(1002, 1060, -62, -13, 5.5, 'bluff'), green(1004, 1060, -13.5, -9.1, 2.8, 'bluff'), green(1024, 1060, -9, -4.6, 0.9, 'thicket'), green(925, 993, -14, -4.6, 0.45, 'weedy'), trees(1024, 1050, -14, 6, 9, 'broad-tree'), trees(1024, 1050, -24, 7, 10.5, 'broad-tree'), trees(1024, 1050, -36, 8, 11.5, 'broad-tree'), trees(1024, 1050, -48, 9, 12.5, 'broad-tree'), trees(958, 959, 13, 9, 9, 'redpine'),
  // 26 양쪽 난간과 덩굴, 들판
  mown(1200, 1330, -26, -2), mown(1200, 1330, 3.4, 24), green(1200, 1330, -5.4, -2.6, 0.6, 'creeper'), green(1200, 1330, 3.8, 6.4, 0.45, 'sward'), pave(1200, 1330, 9.6, 16.6, 'asphalt'), prop('guardrail', 1200, 9.2, 1330), prop('guardrail', 1200, 17, 1330),
  // 27 다리 아래: 왼쪽 덤불 둔덕, 오른쪽 풀밭
  mown(1522, 1572, -20, -2), mown(1522, 1572, 3.4, 30), green(1522, 1562, -9, -2.7, 1, 'creeper'), green(1522, 1572, 3.5, 12, 0.4, 'sward'), green(1590, 1636, -9, -3, 2.4, 'thicket'), green(1592, 1636, 3.8, 9, 1.6, 'thicket'), trees(1582, 1583, 9, 5, 6.5, 'broad-tree'), trees(1590, 1591, 11, 5, 7, 'broad-tree'),
  // 28 양옆 숲이 길에 바싹 붙고 난간이 없다. 왼쪽 배수구
  mown(1802, 1956, -30, -2), mown(1802, 1956, 3.6, 30), pave(1802, 1956, -2.3, -1.88, 'grate'), green(1802, 1956, -4.4, -2.5, 0.4, 'weedy'), green(1802, 1956, -11, -4.6, 4.6, 'bluff'), green(1802, 1956, 4.6, 11, 4.4, 'bluff'), trees(1806, 1956, -9, 12, 8, 'broad-tree'), trees(1811, 1956, 9.5, 12, 8, 'broad-tree'),
  // 29 왼쪽 난간과 덩굴, 오른쪽 노란 연두 산울타리·찻길·돌 축대·다듬은 소나무
  green(2086, 2134, -6.5, -2.6, 0.7, 'creeper'), mown(2095, 2176, 3.3, 27), green(2096, 2139, 3.8, 5.1, 0.9, 'mass'), pave(2090, 2178, 5.9, 10.6, 'asphalt'), prop('rubble-wall', 2112, 11.9, undefined, '52,11.9,1.75,light'), prop('rubble-wall', 2112, 11.9, undefined, '0.4,27,1.75,light'),
  trees(2120, 2121, 16, 9, 5, 'redpine'), trees(2133, 2134, 15.5, 9, 4.4, 'redpine'), trees(2142, 2143, 18, 9, 5, 'broad-tree'), trees(2151, 2152, 16, 9, 4.6, 'redpine'), trees(2160, 2161, 19, 9, 5.5, 'redpine'), prop('posts', 2140.6, -1.5, undefined, '#c9481f'), prop('posts', 2140.6, 1.55, undefined, '#c9481f'), prop('posts', 2140.6, 3.05, undefined, '#c9481f'),
  green(2124, 2142, -12, -7, 2.6, 'thicket'),
  // 30 오른쪽 나무 데크 쉼터와 소나무. 데크는 world/namhangang-2245.ts
  mown(2374, 2412, 3.2, 16), pave(2380.8, 2399.2, 3.25, 5.6, 'deck'), green(2374, 2424, 7.4, 11, 1.3, 'thicket'), trees(2399, 2400, 8.6, 9, 6, 'cherry-tree'), trees(2407, 2408, 7.5, 9, 6.5, 'broad-tree'), trees(2390, 2391, 12, 9, 9, 'redpine'), green(2400, 2430, 3.9, 6, 0.6, 'creeper'),
  // 31 양쪽 난간: 왼쪽은 난간 바로 뒤의 숲, 오른쪽은 풀과 찻길
  mown(2652, 2750, -26, -2), green(2652, 2750, -4.6, -2.7, 0.6, 'creeper'), green(2652, 2750, -11, -4.6, 4.6, 'bluff'), trees(2656, 2750, -8.6, 12, 8.5, 'broad-tree'), mown(2652, 2750, 3.4, 30), green(2652, 2750, 3.9, 7, 0.5, 'creeper'), trees(2712, 2740, 8, 9, 3.4, 'broad-tree'),
  // 32 양쪽 난간(왼쪽은 2968 에서 끝난다). 오른쪽 풀밭의 가는 나무, 왼쪽 떨기나무와 붉은 단풍
  mown(2925, 3040, -14, -2), mown(2925, 3040, 3.4, 24), green(2925, 2972, -9, -3.4, 1.4, 'thicket'), green(2925, 2990, -11, -8, 3.6, 'bluff'), green(2974, 3020, -6, -3, 1.3, 'mass'), green(2925, 3040, 3.7, 12, 0.32, 'sward'), trees(2932, 3036, 6.6, 7.5, 3.4, 'sapling-cherry'), trees(2936, 3036, 10, 10, 4.2, 'broad-tree'), trees(2975, 2976, 6.4, 9, 7, 'sapling-cherry'), trees(2929, 2966, -10.5, 9, 7.5, 'broad-tree'),
  // 33 왼쪽 마른 풀이 붙은 비탈과 배수구, 앞의 큰 버드나무, 오른쪽 떨기나무
  mown(3240, 3308, -14, -2), mown(3240, 3308, 3.4, 16), pave(3240, 3308, -3.2, -2.75, 'grate'), green(3240, 3272, -8, -3.4, 1.1, 'scrub'), green(3240, 3308, -14, -7, 3.6, 'bluff'), green(3272, 3308, -8, -3.6, 2.2, 'thicket'), trees(3270, 3271, -7.4, 9, 10, 'weeping'), trees(3254, 3306, -11, 11, 8.5, 'broad-tree'), green(3240, 3308, 3.5, 5, 0.3, 'sward'), green(3258, 3308, 5, 10, 2.6, 'thicket'), green(3240, 3258, 5, 12, 0.6, 'creeper'),
  // 34 왼쪽 난간 뒤로 벽처럼 선 덩굴 숲, 오른쪽 난간 뒤 밝은 떨기나무 줄
  mown(3512, 3640, -20, -2), mown(3508, 3636, 3.4, 9.5), green(3512, 3640, -10, -3, 5, 'bluff'), trees(3516, 3638, -9, 13, 8.5, 'broad-tree'), green(3508, 3636, 3.5, 4.6, 0.35, 'sward'), green(3508, 3636, 4.9, 8.8, 2.3, 'fresh'),
  // 35 왼쪽 덤불과 비닐하우스·흰 건물, 건널목 앞의 나무 그늘막과 노란 볼라드
  green(3800, 3831, -9, -2.6, 0.8, 'creeper'), prop('pergola', 3834, -6.4, 3839), prop('greenhouse', 3802, -40, 3834, '#b4bbb4'), prop('greenhouse', 3802, -46.5, 3834, '#b4bbb4'), prop('greenhouse', 3856, -30, 3884, '#b4bbb4'), { kind: 'house', from: 3828, to: 3838, lat: [-36, -20], h: 3.2, look: 'gable', wall: '#e3e4e2', roof: '#cfd6d8' }, ...[3834.6, 3851.6].flatMap((s) => [-0.1, 1.55].map((l) => prop('posts', s, l, undefined, '#caa02a'))),
  // 36 왼쪽 풀 갓길과 버팀목을 댄 어린나무 뒤의 숲, 오른쪽 다듬지 않은 낮은 산울타리
  mown(4072, 4204, -24, -2), mown(4068, 4204, 3.3, 14), green(4072, 4204, -5.4, -1.9, 0.3, 'sward'), green(4072, 4204, -12, -6.2, 4.6, 'bluff'), trees(4077, 4204, -9.4, 11, 8.5, 'broad-tree'), trees(4104, 4105, -4.4, 9, 4.6, 'sapling-cherry', { stake: true }), green(4070, 4204, 3.85, 5.5, 1.1, 'dense'), trees(4103, 4104, 10, 9, 5.2, 'broad-tree'), trees(4100.5, 4101.5, 13, 9, 6, 'broad-tree'), prop('guide-sign', 4117, 18, undefined, '|#8e9698'), trees(4112, 4190, 9, 14, 4.4, 'broad-tree'),
  // 38 왼쪽 난간까지 올라온 떨기나무와 오른쪽 횡풍주의 표지
  green(4408, 4434, -7.5, -2.6, 1.5, 'mass'),
  // 41 오른쪽 밭과 비닐하우스는 원래 파일에 둔다. 42 오른쪽 물가 숲
  // 11.45~11.53km 오른쪽은 최근 참고 자료(2026-09)에서 찻길과 보도, 그 너머의 흙 공터다. 나무와 덤불은 찻길 건너 물가에만 있다
  trees(5527, 5552, 21, 8, 7, 'broad-tree'), green(5532, 5556, 17, 26, 1.6, 'thicket'), { kind: 'pave', from: 5564, to: 5614, lat: [16.5, 34], mat: 'dirt' }, green(5530, 5600, 3.2, 4.6, 0.5, 'rank'),
  // 43 노란 횡단보도(2026-09 참고 자료)
  ...Array.from({ length: 19 }, (_, i) => prop('stripes', 5759, -1.5 + i * 0.45, 5759, `${i % 2 ? '#dcdad2' : '#e0a81c'},0.45,3.2,9`)), prop('posts', 5761, -2.05, undefined, '#a02a24'),
  // 45 오른쪽 판 난간 뒤의 숲
  mown(6262, 6324, 3.3, 14), green(6262, 6324, 4, 7.5, 1.9, 'thicket'), trees(6266, 6324, 7, 6, 5.6, 'broad-tree'), mown(6262, 6324, -8, -2), green(6262, 6324, -4.6, -2.3, 0.4, 'weedy'),
];

export const WORKS_22: WorkDef[] = [
  place('way22', 114.5), place('way23', 409.6, 422.4), place('over27', 1541), place('way30', 2381, 2399), place('way38', 4440.6), place('way25', 985.5), place('way40', 4972.6), place('way45', 6314.1),
  // 33 넓은 길 가장자리의 하늘색 줄
  { type: 'stripe', from: 3240, to: 3256, lat: -1.6, w: 0.16, color: '#7fb4d4' }, { type: 'stripe', from: 3240, to: 3256, lat: 1.6, w: 0.16, color: '#7fb4d4' }, { type: 'stripe', from: 3256, to: 3292, lat: -1.42, w: 0.12, color: '#7fb4d4' }, { type: 'stripe', from: 3256, to: 3292, lat: 1.42, w: 0.12, color: '#7fb4d4' },
];
