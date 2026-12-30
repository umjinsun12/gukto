import { RING_SIDE, RING_WAYSIDE } from './saejae.ring';
import { beside, RIGHT_PATHS, RIGHT_RELIEF, RIGHT_SIDE, RIGHT_WAYSIDE } from './saejae.right';
import { YEONPUNG_FIELDS, YEONPUNG_SIDE } from './saejae.yeonpung';
import type { SideDef } from './saejae.side';
import type { PathDef, ReliefDef, SectionDef, WaysideDef } from './types';

/** 새재 30.4~55.0km(105~189번)의 길가. 참고 자료를 보고 적었다. 거리는 충주탄금대에서 잰 m.
 *  지점마다 이웃 두 지점의 가운데까지를 그 지점의 모습으로 이었다(어림). 사진이 없는 지점(107~109, 112, 113, 119, 123, 127, 131, 135, 139, 143, 145, 146, 149, 150, 155, 159, 163, 167~169, 175, 179, 180번)과
 *  다시 찍을 지점(115, 117, 130, 141, 156, 157, 178번)은 이웃에서 이었다. 145번과 162~163번 둘레의 숲은 saejae.wayside.ts 에 먼저 적은 것을 쓴다.
 *  건물은 두지 않았다 */
type Green = Extract<WaysideDef, { kind: 'green' }>; type Tree = Extract<WaysideDef, { kind: 'trees' }>; type Tint = Tree['tint']; type RGB = [number, number, number];
/** 104~190번 지점의 노선 거리(m) */
const S = [30236, 30521, 30806, 31092, 31377, 31660, 31947, 32229, 32519, 32805, 33090, 33377, 33663, 33947, 34244, 34538, 34832, 35126, 35420, 35715, 36009, 36303, 36597, 36891, 37185, 37479, 37775, 38065, 38356, 38647, 38937, 39228, 39518, 39809, 40100, 40396, 40686, 40978, 41268, 41560, 41851, 42142, 42432, 42724, 43015, 43306, 43597, 43888, 44180, 44471, 44762, 45053, 45344, 45631, 45918, 46205, 46492, 46779, 47067, 47354, 47641, 47928, 48215, 48503, 48790, 49077, 49365, 49652, 49939, 50225, 50513, 50800, 51088, 51375, 51662, 51942, 52222, 52501, 52781, 53061, 53342, 53622, 53902, 54182, 54461, 54743, 55022];
const a = (n: number) => Math.round((S[n - 105] + S[n - 104]) / 2), b = (n: number) => Math.round((S[n - 104] + S[n - 103]) / 2);
const green = (n: number, m: number, l0: number, l1: number, h: number, leaf: Green['leaf']): WaysideDef => ({ kind: 'green', from: a(n), to: b(m), lat: [l0, l1], h, leaf });
const greens = (from: number, to: number, l0: number, l1: number, h: number, leaf: Green['leaf']): WaysideDef => ({ kind: 'green', from, to, lat: [l0, l1], h, leaf });
const trees = (n: number, m: number, lat: number, gap: number, size: number, species: Tree['species'], tint?: Tint, skip = 0): WaysideDef => ({ kind: 'trees', from: a(n) + 2 + skip, to: b(m), lat, gap, size, species, ...(tint ? { tint } : {}) });
const row = (from: number, to: number, lat: number, gap: number, size: number, species: Tree['species'], tint?: Tint): WaysideDef => ({ kind: 'trees', from, to, lat, gap, size, species, ...(tint ? { tint } : {}) });
/** 과수원: 참고 자료의 줄 간격을 따른 낮은 나무 줄(키는 어림) */
const orchard = (from: number, to: number, side: 1 | -1, off: number, n: number): WaysideDef[] => Array.from({ length: n }, (_, i) => row(from + (i % 2) * 2, to, side * (off + i * 5.5), 5, 2.4, 'broad-tree'));
const pave = (from: number, to: number, l0: number, l1: number, mat: Extract<WaysideDef, { kind: 'pave' }>['mat']): WaysideDef => ({ kind: 'pave', from, to, lat: [l0, l1], mat });
const prop = (type: Extract<WaysideDef, { kind: 'prop' }>['type'], s: number, lat: number, to?: number, text?: string): WaysideDef => ({ kind: 'prop', type, s, lat, ...(to ? { to } : {}), ...(text ? { text } : {}) });
/** 물든 잎, 노란 연두, 응달, 노랑 */
const ELM: Tint = [1.02, 1.08, 0.74], LIME: Tint = [1.14, 1.16, 0.72], SHADE: Tint = [0.62, 0.66, 0.6], AMBER: Tint = [1.2, 1.2, 0.72];
/** 한 지점의 산비탈 숲: 길 쪽 덤불 띠와 세 줄의 나무. e 는 숲 앞 가장자리, h 는 나무 키 */
const slope = (n: number, m: number, e: number, h: number, tint: Tint, front: Green['leaf'] = 'brow', gap = 7.4): WaysideDef[] => { const k = Math.sign(e), c = (x: number) => e + k * x, band = (x: number, y: number): [number, number] => (k < 0 ? [c(y), c(x)] : [c(x), c(y)]); return [
  green(n, m, ...band(0, 4.2), 1.6, front), green(n, m, ...band(4, 7), 2.2, 'brow'), trees(n, m, c(2.6), gap, h * 0.78, 'broad-tree', tint), trees(n, m, c(6.4), gap * 1.3, h, 'spread-tree', tint, 1), trees(n, m, c(11), 19, h * 1.08, 'broad-tree', tint, 3)]; };

export const PASS_WAYSIDE: WaysideDef[] = [...RIGHT_WAYSIDE, ...beside<WaysideDef>([
  ...RING_WAYSIDE,
  // 105~109번: 큰길로 오르는 왼쪽 덤불 비탈, 오른쪽 마른 풀과 106번 사과밭
  green(105, 105, -8, -3, 1.9, 'thicket'), greens(b(105), 31245, -8, -3.6, 1.1, 'kudzu'), greens(a(105), 31245, -13, -7.6, 2, 'brow'), trees(105, 105, -6.6, 6.5, 4.4, 'broad-tree', LIME), row(b(105), 31245, -5.2, 13, 4.4, 'broad-tree'), row(a(105) + 3, 31245, -10.5, 10, 5.4, 'broad-tree'),
  greens(31638, 31662, -12.4, -8.8, 1.7, 'kudzu'), greens(31664, 31674, 10.6, 15, 1.5, 'kudzu'), /* 109번: 정류장까지 넓은 아스팔트. 옆길 어귀는 참고 자료 */ pave(31645, 31674, 3.7, 9.2, 'asphalt'),
  // 107번: 오른쪽 자갈 마당. 108번: 왼쪽 다듬은 생울타리와 물드는 단풍나무, 오른쪽 풀 도랑
  pave(31072, 31112, 2, 13, 'gravel'), greens(31255, 31405, -3.3, -2.3, 1, 'clipped'), row(31262, 31400, -5.6, 9, 4.8, 'broad-tree', AMBER), greens(31255, 31440, 3.2, 8, 0.6, 'heath'), greens(31480, 31640, 3.4, 5.4, 0.8, 'heath'),
  green(105, 105, 2, 12, 0.35, 'heath'), greens(30530, 30560, 5, 9, 0.9, 'heath'), greens(30664, 31070, 1.9, 3.2, 0.3, 'sward'), greens(31114, 31250, 1.9, 3.2, 0.3, 'sward'), ...[7.5, 12, 16.5].map((l, i) => row(30826 + i, 30940, l, 5.6, 2.8, 'broad-tree', LIME)),
  // 110~113번: 왼쪽 낙엽 갓길과 산비탈, 오른쪽 플라타너스 줄과 그 너머 낮은 들
  green(110, 110, -8.6, -5.8, 1.4, 'thicket'), green(110, 110, -12, -8, 2.2, 'brow'), trees(110, 110, -10.6, 7, 4.6, 'broad-tree', LIME), trees(110, 110, -14, 9, 7.4, 'broad-tree', LIME, 3), green(110, 110, 6.6, 8.6, 1.1, 'dense'), trees(110, 110, 6.1, 13, 7.6, 'broad-tree', LIME, 6),
  ...slope(111, 113, -6.6, 8.4, LIME, 'heath'), row(a(111), 32440, 6.4, 9, 9.4, 'broad-tree', LIME), greens(a(111), 32440, 5.7, 14, 0.7, 'heath'), row(a(111), 32440, 15, 9, 4.6, 'broad-tree'),
  // 112번: 오른쪽 자연석과 다듬은 소나무가 있는 꽃밭, 왼쪽 18m 앞 갈림길. 113번: 오른쪽 풀 비탈과 12m 앞에서 다시 서는 플라타너스 줄
  { kind: 'trees', from: 32536, to: 32580, lat: 8.4, gap: 11, size: 2.6, species: 'seapine' }, greens(32500, 32600, 6.6, 12, 0.6, 'thicket'), greens(32620, b(113), 5.4, 16, 0.25, 'sward'), row(32817, b(113), 6.6, 8.4, 9.4, 'broad-tree', LIME), greens(32826, b(113), 9, 15, 1, 'heath'),
  // 114번: 난간 바로 뒤로 덩굴이 오른 나무들, 너머는 골짜기
  green(114, 114, 5.6, 10, 1.7, 'kudzu'), trees(114, 114, 7.6, 6, 5.6, 'broad-tree', SHADE), trees(114, 114, 11, 7, 7, 'broad-tree', SHADE, 3), ...slope(114, 115, -6.8, 8, ELM, 'heath'),
  // 115번: 왼쪽 이끼 낀 턱을 덮은 칡과 짙은 숲, 오른쪽 통나무 난간 너머 성긴 나무
  green(115, 115, -8.4, -5.7, 3, 'kudzu'), trees(115, 115, -8, 5.4, 8.6, 'broad-tree', SHADE), green(115, 115, 5.8, 9, 1, 'heath'), trees(115, 115, 7.4, 9, 7, 'broad-tree', SHADE), trees(115, 115, 11, 11, 7, 'broad-tree', SHADE, 4),
  // 116번: 왼쪽 어두운 침엽수 숲, 오른쪽 볕 드는 소나무
  green(116, 116, -8.4, -5.4, 1.8, 'thicket'), trees(116, 116, -7.2, 5.2, 0.7, 'nutpineA', SHADE), trees(116, 116, -10.4, 6, 0.77, 'nutpineA', SHADE, 2), trees(116, 116, -14, 13, 0.95, 'nutpineA', SHADE, 1), trees(116, 116, 7.6, 8, 5.4, 'seapine', LIME), trees(116, 116, 11, 7, 6, 'broad-tree', AMBER, 3), green(116, 116, 5.8, 12, 0.8, 'heath'),
  // 117번 소조령(다시 찍을 지점): 왼쪽 노란 나무와 빈터, 오른쪽 짙은 숲
  trees(117, 117, -10, 11, 6.6, 'broad-tree', AMBER), green(117, 117, -13, -9, 0.6, 'heath'), row(33985, 34040, -12.5, 14, 6, 'seapine'), ...slope(117, 117, 5.4, 9.6, SHADE, 'brow', 10),
  // 118~119번: 왼쪽 정류장 뒤 숲, 오른쪽 흙과 바위 비탈의 노란 나무
  green(118, 118, -12.5, -8.8, 1, 'thicket'), trees(118, 118, -9.8, 8.4, 7.4, 'broad-tree', SHADE), trees(118, 118, -12.6, 13, 8, 'seapine', SHADE, 3), prop('board', 34262, -6.8),
  { kind: 'cliff', from: a(118), to: b(118), lat: 6.2, h: [2, 4, 5, 4, 2], look: 'soil', lean: 0.8, green: 0.5, tone: [0.7, 0.62, 0.55] }, trees(118, 118, 8, 8, 7.6, 'broad-tree', AMBER), trees(118, 118, 11.6, 22, 9.4, 'broad-tree', SHADE, 2), green(118, 118, 5.8, 9, 1, 'heath'),
  // 119~120번: 왼쪽 나무 사이로 트인 골짜기, 오른쪽 자연석 위의 어린 소나무
  trees(119, 119, -7, 5.6, 6, 'broad-tree', AMBER), trees(120, 120, -7.6, 7, 6.6, 'broad-tree', LIME), trees(119, 120, -10, 15, 6.6, 'seapine', undefined, 6), green(119, 120, -9.5, -5.6, 0.7, 'heath'), { kind: 'cliff', from: a(119), to: b(119), lat: 6.4, h: [2, 3.5, 4, 3, 1], look: 'soil', lean: 0.8, green: 0.6, tone: [0.7, 0.6, 0.45] }, trees(119, 119, 8.4, 6, 7, 'broad-tree', AMBER), trees(119, 119, 12, 9, 8, 'broad-tree', AMBER, 3), green(119, 119, 5.6, 9, 0.8, 'heath'), trees(120, 120, 8.4, 5.2, 2.6, 'seapine', LIME), trees(120, 120, 12, 10, 3.6, 'seapine', LIME, 2), green(120, 120, 7.2, 15, 0.5, 'heath'), green(120, 120, 5, 6, 0.25, 'sward'),
  // 121번 삼거리: 오른쪽 턱 뒤의 숲, 왼쪽 노란 나무
  ...slope(121, 121, 6.2, 8, LIME, 'thicket'), row(35136, 35272, -9, 8, 4.6, 'broad-tree', AMBER), greens(a(121), 35030, -9, -5.4, 0.6, 'heath'), greens(35030, 35110, -11, -7.6, 0.6, 'heath'), greens(35152, 35206, -12, -7.6, 0.7, 'heath'), greens(35206, b(121), -11, -6.4, 0.7, 'heath'),
  // 122~123번: 오른쪽 돌무늬 옹벽을 덮고 내려오는 칡, 왼쪽 풀밭과 비닐하우스
  green(122, 123, 4.9, 6.1, 0.5, 'thicket'), green(122, 123, 7.2, 14, 1.9, 'kudzu-even'), green(122, 123, 6.7, 8.4, 1.6, 'creeper'), greens(35702, b(123), 6, 8, 2.4, 'kudzu'), trees(122, 123, 13, 8, 5, 'broad-tree'), green(122, 122, -9, -5, 0.35, 'sward'), prop('planter', 35437, -6.4), trees(123, 123, -7, 6.5, 6.4, 'broad-tree', LIME), green(123, 123, -11, -5, 0.8, 'thicket'),
  // 124번: 왼쪽 냇가 풀 비탈, 오른쪽 유리벽 정류장
  green(124, 124, -16, -4.8, 0.6, 'bank'), row(35990, 36130, -17, 9, 4, 'broad-tree'), green(124, 124, 4.4, 9, 0.3, 'sward'), trees(124, 124, 12.5, 7, 6.4, 'broad-tree', undefined, 40), green(124, 124, 10, 15, 1.2, 'thicket'), prop('guide-sign', 36075, 5.2, undefined, '|#1f5a3c'),
  // 125번: 왼쪽 묘목밭, 오른쪽 칡 비탈
  pave(36302, 36316, -9, -4.3, 'dirt'), greens(36170, 36206, -9, -4.4, 0.6, 'heath'), prop('boulders', 36312, -7), green(125, 125, 4.4, 13, 0.7, 'kudzu'), trees(125, 125, 14.6, 6.4, 6.6, 'broad-tree'), trees(125, 125, 18.6, 7, 8, 'broad-tree', SHADE, 2),
  // 126~127번: 오른쪽 길에 바짝 붙은 어두운 숲, 왼쪽 냇가 나무
  ...slope(126, 127, 5.6, 8.6, SHADE), green(126, 127, -8.6, -4.9, 1, 'thicket'), trees(126, 126, -8.6, 6.4, 5.6, 'broad-tree', SHADE), trees(127, 127, -7.4, 9, 7.4, 'broad-tree', LIME), prop('telecom', 36936, -8), pave(36890, 36904, 4.2, 8, 'soil'),
  // 128번: 양쪽 나무 사이의 곧은 길
  trees(128, 128, -6.8, 5.6, 6.6, 'broad-tree', SHADE), trees(128, 128, -10, 7, 7.4, 'broad-tree', undefined, 2), green(128, 128, -11, -5.6, 1, 'thicket'), green(128, 128, 5, 8, 1.7, 'brow'), trees(128, 128, 7, 11, 9, 'seapine'), trees(128, 128, 7.4, 11, 8, 'broad-tree', undefined, 5), trees(128, 128, 11, 6.4, 10, 'broad-tree', SHADE, 2),
  // 129번: 양쪽 밭. 130~131번(다시 찍을 지점): 왼쪽 파헤친 흙, 오른쪽 둥근 나무
  ...YEONPUNG_SIDE, prop('over-sign', 37500, -5.1), ...orchard(30772, 30840, 1, 9, 4), ...orchard(40058, 40090, 1, 9, 5), pave(36040, 36070, 7.4, 18, 'dirt'), { kind: 'trees', from: 37872, to: 37878, lat: 9, gap: 6, size: 7, species: 'spread-tree' }, greens(37884, b(131), 4.6, 6.4, 0.4, 'sward'), { kind: 'trees', from: 38082, to: 38084, lat: 6, gap: 9, size: 3.6, species: 'seapine' }, greens(37888, b(131), -6.4, -4.6, 0.4, 'sward'),
  // 132~133번: 왼쪽 소나무 줄, 오른쪽 덤불 띠와 작은 나무, 밭과 논
  trees(132, 132, -6.2, 9, 6, 'seapine', undefined, 4), trees(133, 133, -6, 12, 5.4, 'seapine', undefined, 4), green(132, 133, -7, -4.6, 0.45, 'sward'), green(132, 132, 4.6, 6.4, 0.4, 'sward'), trees(132, 132, 6.2, 34, 4.4, 'seapine', undefined, 20), green(133, 133, -11, -7, 0.7, 'thicket'), green(133, 133, 4.7, 6.8, 0.7, 'thicket'), trees(133, 133, 6.4, 11, 3.4, 'broad-tree', LIME),
  // 134~135번: 왼쪽 덩굴이 넘어온 파란 가림막과 사과밭, 오른쪽 길섶 덤불
  green(134, 134, -7.3, -6.5, 2.3, 'creeper'), ...[-8, -12, -16.5].map((l, i) => trees(134, 134, l, 4.6, 3.9, 'broad-tree', SHADE, i)), green(134, 134, 4.6, 7.4, 1.35, 'thicket'),
  // 135번: 오른쪽 길에 바짝 붙은 키 큰 덤불과 소나무, 왼쪽 낮은 밭과 덤불, 큰길 옹벽
  greens(39100, 39400, 2.4, 5.6, 2.4, 'dense'), row(39104, 39400, 5, 9, 4.4, 'seapine'), greens(39100, 39250, -9, -3.4, 0.7, 'thicket'), row(39250, 39256, -6, 9, 3.6, 'broad-tree'), greens(39262, 39386, -5, -3.2, 0.8, 'kudzu'),
  // 136번: 왼쪽 흙과 칡, 큰길 옹벽, 오른쪽 소나무와 비닐 깐 사과밭
  pave(39412, b(136), -4.2, -2.5, 'soil'), greens(39412, b(136), -6.6, -4, 0.9, 'kudzu'), { kind: 'trees', from: 39562, to: 39565, lat: -5, gap: 9, size: 5, species: 'broad-tree', tint: SHADE }, greens(39404, b(136), 2.4, 4, 0.35, 'sward'), row(39408, b(136), 4.6, 11, 4.6, 'seapine', LIME),
  // 137번: 왼쪽 칡 둑, 오른쪽 손질한 소나무와 누런 논
  green(137, 137, -8, -2.8, 1.2, 'kudzu'), trees(137, 137, -9, 26, 4.4, 'seapine', undefined, 14), green(137, 137, 2.7, 5, 0.35, 'sward'), trees(137, 137, 5.6, 15, 3.8, 'seapine', undefined, 6),
  // 138~139번: 왼쪽 한 단 위 큰길의 가드레일과 칡, 오른쪽 콘크리트 마당
  greens(a(138), 40158, -5.6, -3.4, 1, 'brow'), greens(40158, 40204, -5.6, -3.4, 0.16, 'lawn'), pave(40060, 40216, 2.9, 9, 'asphalt'), greens(40060, 40184, 9.6, 14, 1.2, 'thicket'), prop('guide-sign', 40196, 5, undefined, '|#1f5a3c'),
  // 139번: 오른쪽 넓은 갈림길, 왼쪽 풀밭 뒤 바위가 드러난 산자락
  pave(40366, 40434, 4.1, 17, 'asphalt'), greens(40366, 40440, -11, -4.6, 0.4, 'sward'), row(40374, 40440, -15, 6, 7, 'broad-tree', SHADE), greens(40372, 40440, -16, -11, 1.6, 'brow'), { kind: 'cliff', from: 40372, to: 40404, lat: -11, h: [2, 4, 4.5, 3], look: 'rock', lean: 0.7, green: 0.75, tone: [0.4, 0.42, 0.36] },
  // 140번: 왼쪽 짙은 침엽수, 오른쪽 낮은 밭
  greens(40440, b(140), -8.6, -5.6, 1.4, 'thicket'), row(40442, b(140), -7.4, 4.8, 0.7, 'nutpineA', SHADE), row(40444, b(140), -10.6, 5.6, 0.77, 'nutpineA', SHADE), row(40443, b(140), -14, 8, 0.95, 'nutpineA', SHADE), greens(40446, b(140), 5.4, 9.4, 0.8, 'thicket'), greens(40446, b(140), 9.4, 14, 0.5, 'heath'),
  // 141번: 왼쪽 통나무 난간 너머 덤불과 밭(40.90~41.01km), 오른쪽 칡과 뾰족한 침엽수 한 그루
  greens(a(141), 40896, -10.4, -6.2, 1.7, 'brow'), row(a(141), 40896, -8, 6, 8, 'broad-tree', SHADE), greens(40902, 41008, -8.6, -5.6, 1.1, 'thicket'), row(40906, 41006, -7.4, 10, 5.4, 'broad-tree'), greens(41012, 41123, -10.4, -6.2, 1.7, 'brow'), row(41014, 41123, -8, 6, 8, 'broad-tree', SHADE), green(141, 141, 5.2, 12, 1, 'kudzu'), { kind: 'trees', from: 41002, to: 41005, lat: 8.6, gap: 9, size: 9, species: 'seapine' }, greens(41123, 41300, -10.4, -6.1, 1.7, 'brow'), row(41125, 41300, -7.8, 5, 0.75, 'nutpineA', SHADE), row(41127, 41300, -11.4, 6, 0.77, 'nutpineA', SHADE), greens(41123, 41345, 5.8, 9, 1, 'thicket'), row(41286, 41294, 7.6, 5, 0.7, 'nutpineA', SHADE), greens(41345, 41650, 6, 9.6, 1.4, 'brow'), row(41348, 41650, 8.4, 9, 0.6, 'nutpineA', SHADE), row(41352, 41650, 12, 9, 8, 'broad-tree', SHADE),
  // 147~148번: 왼쪽 철망 뒤 비탈을 덮은 숲
  row(42620, 43100, -17, 9, 8, 'broad-tree', SHADE), row(42624, 43100, -25, 10, 9, 'spread-tree', SHADE), row(42628, 43100, -34, 11, 9, 'broad-tree', SHADE),
  // 149~151번: 왼쪽 칡이 벽처럼 덮은 비탈과 소나무, 솔잎이 덮인 갓길
  ...([[43100, 43544], [43684, a(151)]] as const).flatMap(([p, q]) => [greens(p, q, -10, -6.1, 1.7, 'brow'), row(p + 2, q, -8.2, 6.4, 9, 'broad-tree', SHADE), row(p + 4, q, -12.4, 8, 10.4, 'spread-tree', SHADE)]),
  // 145번 오른쪽 짙은 침엽수, 146번 양쪽 칡, 150번 왼쪽 덤불이 덮은 바위 절개지
  row(42070, 42280, 7.6, 7, 0.75, 'nutpineA', SHADE), green(146, 146, -8, -6, 2.3, 'kudzu'), green(146, 146, 6, 8, 1.8, 'kudzu'), { kind: 'cliff', from: 43546, to: 43682, lat: -6.8, h: [4, 7, 9, 8, 4], look: 'rock', lean: 0.4, green: 0.62, tone: [0.42, 0.44, 0.4], drape: true }, greens(43546, 43682, -7.6, -6, 1.2, 'thicket'), row(43550, 43680, -12, 7, 8, 'seapine', SHADE), greens(a(151), 43899, -8, -6.2, 2.4, 'kudzu'), greens(a(151), 43899, -11, -7.8, 3.8, 'kudzu'), row(a(151) + 2, 43902, -11.4, 7, 7.4, 'broad-tree', SHADE), row(43901, b(151), -7.4, 5.4, 7.4, 'seapine', SHADE), row(43908, b(151), -10.4, 6, 8.6, 'seapine', SHADE), greens(43902, b(151), -8, -6.2, 0.4, 'heath'), greens(43902, b(151), -13, -8, 2.2, 'brow'),
  // 152~155번: 왼쪽 그물을 씌운 바위 절개지. 위쪽에 소나무
  { kind: 'cliff', from: a(152), to: b(152), lat: -6.3, h: [5, 9, 11, 11, 9, 6], look: 'rock', lean: 0.36, green: 0.85, tone: [0.36, 0.46, 0.38], drape: true }, { kind: 'cliff', from: 44668, to: 44846, lat: -6.3, h: [5, 9, 10, 9, 6], look: 'rock', lean: 0.36, green: 0.8, tone: [0.3, 0.38, 0.31], drape: true },
  greens(a(152), 44192, -7.6, -5.6, 1.7, 'thicket'), greens(44172, b(152), -6.4, -5.4, 0.35, 'sward'), row(a(152) + 3, b(152), -12, 9, 6, 'seapine'), greens(a(145), b(145), -11.5, -7.4, 3.4, 'bluff'), greens(a(147), b(148), -13, -7.8, 2.6, 'brow'), greens(b(152), b(153), -8.4, -5.8, 1.1, 'thicket'), { kind: 'cliff', from: b(152), to: 44506, lat: -7.8, h: [6, 8, 8, 7, 4], look: 'rock', lean: 0.4, green: 0.62, tone: [0.4, 0.5, 0.46], drape: true }, row(b(152) + 4, b(153), -13.4, 7, 9.4, 'broad-tree', SHADE), { kind: 'trees', from: 44512, to: 44515, lat: -9, gap: 9, size: 8.6, species: 'broad-tree', tint: LIME }, greens(44640, 44850, -7.6, -5.6, 1.5, 'thicket'), row(44670, 44846, -11.6, 11, 6.6, 'seapine'),
  greens(44350, 44640, 6, 8, 1.4, 'brow'), greens(44800, 45292, 6, 8, 1.4, 'brow'), row(44352, 45292, 7.6, 17, 8.4, 'spread-tree'), row(44623, b(154), 6.6, 19, 6, 'seapine'), row(44768, 44800, 9.6, 8, 7.6, 'seapine', SHADE), greens(44640, 44800, 6, 8.4, 2.6, 'brow'), row(44642, 44822, 7.4, 5.4, 5.6, 'broad-tree', SHADE), greens(44846, b(155), -10.6, -6.4, 1.6, 'brow'), row(44852, 45316, -9.4, 11, 7.4, 'broad-tree', SHADE), row(44856, 45316, -8, 6.4, 0.72, 'nutpineA', LIME), row(44966, 45312, 8.6, 9, 8.6, 'spread-tree', SHADE),
  // 156번 이화령 고개: 마당, 터널, 축대, 표지석, 휴게소, 부스, 전망 자리와 바닥은 world/saejae-ihwa.ts 가 맡고 여기서는 나무만 적는다. 자리는 참고 자료(2024-09), 키는 어림이다
  ...([[45331, 23, 6.6], [45326, 21, 6], [45421.5, -15.5, 6], [45438.5, -16.5, 7]] as const).map(([s, l, h]): WaysideDef => ({ kind: 'trees', from: s, to: s + 2, lat: l, gap: 9, size: h, species: 'seapine' })), /* 이화령 마당: 부스 뒤의 큰 소나무와 쉼터 오른쪽의 층진 소나무. 참고 자료 여섯 장의 방위를 엇갈려 자리와 키를 쟀다 */ row(45348.5, 45349.5, 61, 9, 9, 'seapine'), row(45345, 45346, 59.5, 9, 7.4, 'seapine'), row(45351, 45352, 48.5, 9, 8.6, 'seapine'), row(45352.2, 45353.2, 49.6, 9, 5.8, 'seapine'), row(45350, 45351, 49.2, 9, 5.5, 'seapine'), row(45337, 45339, 30, 9, 6.4, 'broad-tree', SHADE), row(45447.5, 45449, -9.5, 9, 6.5, 'broad-tree', SHADE),
  greens(45294, 45322, -9.6, -7, 0.9, 'thicket'), greens(45318, 45334, -11, -8.2, 1.6, 'thicket'), row(45306, 45336, -10.5, 6, 8, 'broad-tree', SHADE), row(45309, 45336, -15, 7, 9, 'spread-tree', SHADE),
  // 157번: 왼쪽 통나무 난간 너머 키 큰 침엽수, 오른쪽 울타리 뒤로 비탈을 덮은 넓은잎나무
  greens(45484, b(157), -9, -5, 1.4, 'brow'), row(45485, b(157), -6.6, 7, 0.77, 'nutpineA', SHADE), row(45489, b(157), -8.4, 21, 4.4, 'broad-tree', SHADE), greens(45484, b(157), 6.4, 9, 1.8, 'brow'), row(45484, b(157), 8, 7.4, 8.8, 'broad-tree', LIME),
  // 158~159번: 왼쪽 난간 너머 낙엽송과 관목, 오른쪽 어두운 숲
  green(158, 159, -9, -5.7, 1.3, 'thicket'), trees(158, 159, -8.4, 12, 0.77, 'nutpineA', SHADE), trees(158, 159, -7.6, 10, 5.8, 'broad-tree', undefined, 3), green(158, 158, 5.9, 9, 1.4, 'brow'), trees(158, 158, 7.8, 6.4, 0.77, 'nutpineA', SHADE), green(159, 159, 5.5, 8.4, 2.3, 'brow'), trees(159, 159, 7.4, 7.4, 8.6, 'broad-tree', SHADE), trees(159, 159, 9.6, 21, 0.77, 'nutpineA', SHADE, 4),
  // 160번: 왼쪽 볕 드는 나무, 오른쪽 짙은 침엽수
  green(160, 160, -9, -5.6, 1, 'thicket'), trees(160, 160, -7, 5.6, 5.4, 'broad-tree', LIME), trees(160, 160, -10.6, 7, 6.6, 'broad-tree', ELM, 2), green(160, 160, 5.8, 9, 1.5, 'brow'), trees(160, 160, 7.8, 5.6, 0.7, 'nutpineA', SHADE), trees(160, 160, 11.4, 6, 0.77, 'nutpineA', SHADE, 2),
  // 161번: 왼쪽 키 큰 뾰족 나무, 오른쪽 들풀과 칡 덤불
  green(161, 161, 5.4, 7.6, 0.6, 'heath'), greens(46786, 46830, 7.4, 11, 1.7, 'thicket'), green(161, 161, 7.6, 14, 1, 'kudzu'), trees(161, 161, 15, 9, 5.6, 'broad-tree'), green(161, 161, -11, -6, 0.9, 'thicket'), trees(161, 161, -8.6, 7, 7, 'broad-tree', undefined), trees(161, 161, -12, 7, 0.77, 'nutpineA', SHADE, 3), prop('road-text', 46784, 1.4, undefined, '자전거|2.4|2'),
  // 167~169번: 사진 없음. 164~166번과 170번의 모습을 이었다
  // 167번: 왼쪽 난간 너머 붉은 쉼터 마당(48.446~48.52km). 168번: 왼쪽 낙엽송
  pave(48446, 48522, -13, -5.4, 'redway'), greens(48446, 48522, -17, -14, 1.2, 'brow'), row(48450, 48522, -16, 7, 7, 'broad-tree', SHADE), row(48462, 48522, -17.4, 21, 0.95, 'nutpineA', SHADE),
  ...([[48276, 48444], [48524, 48640], [48934, a(170)]] as const).flatMap(([p, q]) => [greens(p, q, -9, -6, 1.4, 'brow'), row(p + 2, q, -7.8, 7, 8, 'broad-tree', LIME), row(p + 5, q, -11.4, 9, 9.4, 'spread-tree')]), greens(48642, 48932, -9, -6, 1.4, 'thicket'), row(48644, 48932, -7.8, 9, 0.75, 'nutpineA', LIME), row(48648, 48932, -11, 8, 7, 'broad-tree', SHADE), greens(48940, 49220, 6.3, 8.2, 2.1, 'kudzu'), greens(48276, a(170), 9.6, 16, 1.6, 'thicket'), greens(48276, a(170), 6.4, 9.6, 1.5, 'brow'), row(48279, a(170), 8, 6.4, 9, 'broad-tree', SHADE), row(48280, a(170), 11.8, 8, 10.6, 'spread-tree', SHADE),
  // 170번: 왼쪽 낙엽송과 연두 나무, 오른쪽 턱 위의 숲. 171번: 왼쪽 낮은 골짜기 밭, 오른쪽 칡 비탈
  green(170, 170, -9, -5.6, 1, 'thicket'), trees(170, 170, -7.6, 9, 6, 'broad-tree', LIME), trees(170, 170, -9.6, 15, 0.77, 'nutpineA', undefined, 7), ...slope(170, 170, 6.4, 9.6, SHADE, 'heath', 9),
  green(171, 171, 5.2, 12, 0.8, 'kudzu'), trees(171, 171, 17, 12, 6, 'seapine'), green(171, 171, -9, -5.6, 1, 'thicket'), green(171, 171, -12, -9, 0.9, 'kudzu'), row(49668, 49672, -8, 9, 3.4, 'broad-tree'),
  // 172번: 굽이 바깥쪽 덤불과 나무. 173번: 오른쪽 철망 뒤 숲
  green(172, 172, 6.6, 11, 1.4, 'thicket'), trees(172, 172, 8.6, 9, 6, 'broad-tree', LIME), trees(172, 172, 12, 13, 5, 'broad-tree', undefined, 3), green(172, 172, 11, 19, 1.8, 'brow'), green(172, 172, -9, -5.6, 0.8, 'heath'), ...slope(173, 173, 6.6, 9, SHADE), { kind: 'prop', type: 'boulders', s: 49938, lat: 5.9 },
  // 174~175번: 고가 밑 들판. 왼쪽 풀과 나란한 흙길, 오른쪽 과수원
  greens(a(174), 50830, -9, -5, 0.3, 'sward'), { kind: 'path', mat: 'dirt', w: 2.6, pts: [[a(174) + 6, -11.4], [50470, -11.6], [50560, -12], [50700, -12]] }, { kind: 'trees', from: 50560, to: 50580, lat: -20, gap: 10, size: 5, species: 'spread-tree' }, ...([[a(174), 50422], [50486, 50566]] as const).flatMap(([p, q]) => [...[8, 11.4, 14.8, 18.2].map((l, i) => row(p + 2 + i, q, l, 2.4, 3.6, 'poplar', SHADE)), greens(p, q, 7.4, 9.6, 2.3, 'brow'), greens(p, q, 12, 14, 2.6, 'brow')]), pave(a(174), 50566, 5.7, 7, 'dirt'),
  // 175번: 왼쪽 풀섶 어린 나무와 사과밭, 오른쪽 풀 갓길과 콘크리트 마당(건물은 목록에)
  ...([[50596, 50680], [50696, 50786]] as const).flatMap(([p, q]) => [-10, -14, -18, -22].map((l, i) => row(p + 2 + i, q, l, 3, 3.4, 'poplar', SHADE))), row(50668, 50672, -7, 9, 3, 'broad-tree', LIME), greens(50570, 50786, 5.6, 9, 0.35, 'sward'), row(50758, 50786, 14, 3, 3.4, 'poplar', SHADE), row(50759, 50786, 18, 3, 3.4, 'poplar', SHADE), greens(50786, 50830, 5.6, 8, 0.35, 'sward'), pave(50790, 50846, 8, 22, 'concrete'), pave(50792, 50834, -26, -11, 'dirt'), greens(50786, 50836, -11, -4.6, 0.5, 'heath'),
  // 176번: 왼쪽 얕은 자갈 하천과 건너편 나무, 오른쪽 턱 위 비탈과 길 위로 뻗은 나무
  pave(51016, b(176), -13, -7.6, 'gravel'), greens(51010, b(176), -6.6, -3.7, 0.5, 'thicket'), greens(51010, b(176), -14.6, -12.8, 0.5, 'sward'), row(51012, b(176), -16.5, 5.4, 6.4, 'broad-tree', LIME), row(51014, b(176), -20, 7, 7, 'spread-tree'), greens(51010, b(176), -21, -15, 1.2, 'thicket'), greens(51010, b(176), 3.9, 10, 0.9, 'thicket'), row(51013, b(176), 6.4, 8.4, 9.6, 'broad-tree', SHADE), row(51016, b(176), 9.6, 9, 9.6, 'spread-tree', SHADE),
  // 177번: 왼쪽 파이프 터널과 붉은 보행로, 오른쪽 넓은 잎 덩굴밭
  pave(51306, 51440, -6.2, -4.6, 'redway'), greens(51306, 51440, -4.6, -3.3, 0.22, 'sward'), { kind: 'trees', from: 51386, to: 51389, lat: -17, gap: 11, size: 8.6, species: 'broad-tree', tint: SHADE }, { kind: 'trees', from: 51416, to: 51440, lat: -14, gap: 11, size: 8.6, species: 'spread-tree' }, greens(51240, 51440, -20, -9.4, 0.2, 'lawn'), greens(51391, 51440, -8.9, -6.9, 1, 'heath'), greens(51231, 51446, 3.6, 8, 0.8, 'thicket'), greens(51231, 51446, 8, 13, 0.7, 'kudzu'), row(51404, 51445, 11, 9, 4.6, 'spread-tree', LIME),
  // 178번 새재교 앞: 초록 표지. 51.4~51.65km 의 마당과 나무는 saejae.yards.ts
  pave(51641, 51686, -5.5, -3.3, 'brick'), prop('guide-sign', 51668, 3.9, undefined, '문경새재|#1a7a55'), ...[0, 1, 2, 3, 4].map((i) => prop('posts', 51664 - i * 3.4, 6 + i * 0.7)),
  // 179~181번: 왼쪽 보도와 자연석 화단, 덩굴밭과 숲, 오른쪽 낮은 덤불
  pave(52092, b(181), -8.9, -7.35, 'moss'), pave(52092, b(181), -10.4, -8.9, 'redway'), greens(52092, b(181), -20, -11.6, 0.5, 'kudzu'), row(52096, b(181), -8.2, 17, 3.4, 'cherry-tree'),
  // 179번은 saejae.right.ts
  greens(52092, b(181), -27, -20, 2.6, 'brow'), row(52094, b(181), -23, 6.4, 10, 'broad-tree', SHADE), row(52096, b(181), -28, 7.4, 12.6, 'spread-tree', SHADE), greens(52410, 52617, 8.4, 13, 0.9, 'thicket'), /* 52.62km 작은 건물 자리(lat 4.3~9.3)를 비운다 */ greens(52617, 52629, 8.4, 9.6, 0.9, 'thicket'), greens(52629, b(181), 8.4, 13, 0.9, 'thicket'), row(52300, 52614, 12, 12, 4.6, 'broad-tree'), row(52633, b(181), 12, 12, 4.6, 'broad-tree'), prop('guide-sign', 52540, 8.6, undefined, '문경온천|#1f56a8'),
  // 182번: 왼쪽 칡밭과 어린 가로수, 뒤는 숲
  pave(a(182), b(182), -8.9, -7.35, 'moss'), pave(a(182), b(182), -10.2, -8.9, 'redway'), green(182, 182, -25, -10.6, 0.4, 'kudzu'), trees(182, 182, -9.6, 11, 4.2, 'cherry-tree', undefined, 40), green(182, 182, -28.5, -25, 2.6, 'brow'), trees(182, 182, -27, 6.6, 9.6, 'broad-tree', SHADE), trees(182, 182, -32, 8, 11.6, 'spread-tree', SHADE, 3), green(182, 182, 8.2, 11, 0.5, 'thicket'), prop('guide-sign', 52822, 8.8, undefined, '문경온천|#1f56a8'),
  // 183번: 왼쪽 황토색 블록 옹벽과 그 위의 숲, 오른쪽 넓은 흙 빈터
  green(183, 183, -14.4, -12.8, 0.5, 'bank'), trees(183, 183, -18, 5.6, 9, 'broad-tree', SHADE), trees(183, 183, -22.5, 7, 11, 'spread-tree', SHADE, 2), pave(53010, 53112, 8.6, 34, 'dirt'),
  // 184번: 왼쪽 콩밭과 소나무 숲, 오른쪽 누런 풀밭과 층진 잔디 비탈
  trees(184, 184, -48, 7, 9, 'seapine', SHADE), trees(184, 184, -54, 8, 12, 'spread-tree', SHADE, 3), green(184, 184, 8.4, 20, 0.5, 'heath'), green(184, 184, 20, 46, 0.2, 'lawn'),
  // 185번: 왼쪽 다듬은 생울타리와 느티나무, 오른쪽 옹벽 위 밭
  pave(a(185), b(185), -8.9, -7.35, 'moss'), pave(a(185), b(185), -10.2, -8.9, 'redway'), green(185, 185, -13.4, -10.8, 0.65, 'clipped'), trees(185, 185, -14.6, 14, 9, 'spread-tree', SHADE), green(185, 185, -30, -15, 0.2, 'lawn'), { kind: 'path', mat: 'asphalt', w: 5, pts: [[53560, 14.4], [53600, 14.2], [53630, 12.6], [53656, 7]] }, { kind: 'path', mat: 'asphalt', w: 5.4, pts: [[53652, 7], [53664, 13], [53670, 22], [53668, 34]] }, greens(a(185), 53654, 17.6, 23, 1.2, 'kudzu'), row(a(185), 53652, 22, 7, 6, 'broad-tree'), row(a(185), 53652, 27, 8, 9, 'seapine', SHADE),
  // 186번: 왼쪽 벚나무 가로수와 생울타리, 오른쪽 칠한 담과 덩굴 비탈
  pave(a(186), b(186), -10.4, -7.35, 'moss'), trees(186, 186, -8.9, 8.6, 6.4, 'cherry-tree'), green(186, 186, -12.4, -10.8, 0.85, 'clipped'), pave(a(186), b(186), 7.35, 10, 'moss'), trees(186, 186, 9, 15, 3.8, 'cherry-tree'), green(186, 186, 11.2, 20, 0.7, 'kudzu'),
  // 187번: 왼쪽 빈터와 가로수 섬, 오른쪽 흙 덮인 보도의 가로수
  pave(54246, 54255, -11.4, -7.35, 'soil'), row(54203, b(187), -9.2, 10, 5.2, 'cherry-tree', LIME), pave(a(187), b(187), 7.35, 9.6, 'soil'), trees(187, 187, 8.4, 15, 5, 'cherry-tree', LIME, 4), row(54246, 54300, 11, 14, 5.4, 'seapine'),
  // 188~189번: 회색 블록 보도와 풀밭, 양쪽 벚나무 가로수
  pave(a(188), 54466, 7.35, 10.6, 'sand'), greens(a(188), 54470, 10.8, 30, 0.2, 'lawn'), row(54328, 54458, -9, 14, 5.4, 'cherry-tree', LIME), pave(54330, 54460, -10.4, -7.35, 'sand'),
])];

type Look = NonNullable<Extract<SideDef, { kind: 'field' }>['look']>;
const field = (from: number, to: number, side: 1 | -1, off: number, w: number, look: Look): SideDef => ({ kind: 'field', from, to, side, off, w, look });
const strip = (from: number, to: number, side: 1 | -1, kind: 'kerb' | 'litter', off: number, w: number, h?: number): SideDef => ({ kind, from, to, side, off, w, h });
const rail = (from: number, to: number, side: 1 | -1, kind: string, o: Partial<SideDef> = {}): SideDef => ({ kind, from, to, side, ...o }) as SideDef;
const wall = (from: number, to: number, side: 1 | -1, h: number, look: 'concrete' | 'stone' | 'moss' | 'worn' | 'block', off: number, o: Partial<SideDef> = {}): SideDef => ({ kind: 'wall', from, to, side, h, look, off, ...o }) as SideDef;
const band = (from: number, to: number, lat: number, w: number, tone?: RGB, up?: number): SideDef => ({ kind: 'band', from, to, lat, w, ...(tone ? { tone } : {}), ...(up ? { up } : {}) });
/** 미끄럼막이로 덧댄 짙은 가로 띠. gap 마다 하나, 띠 길이 0.7m. 자리와 간격은 참고 자료에서 재었다 */
const slats = (from: number, to: number, gap: number, lat: number, w: number, tone: RGB = [0.085, 0.082, 0.078], len = 0.7): SideDef[] => Array.from({ length: Math.floor((to - from) / gap) }, (_, i) => band(from + i * gap, from + i * gap + len, lat, w, tone));
const RED: RGB = [0.3, 0.075, 0.05], YEL: RGB = [0.6, 0.38, 0.05], WHITE: RGB = [0.6, 0.59, 0.55], GRN: RGB = [0.15, 0.75, 0.5];
/** 가장자리가 흐린 덧댄 자리. 밑 노면과 한 단계만 다르다 */
const soft = (from: number, to: number, lat: number, w: number): SideDef => ({ kind: 'band', from, to, lat, w, look: 'soft', tone: [0.085, 0.082, 0.078], edge: [0.125, 0.12, 0.112] });
/** 횡단보도: 길을 가로지르는 흰 토막 */
const cross = (s: number, l0: number, l1: number): SideDef[] => Array.from({ length: Math.floor((l1 - l0) / 1.1) }, (_, i) => band(s, s + 4, l0 + 0.4 + i * 1.1, 0.55));
const OCHRE: RGB = [1, 0.72, 0.3];
export const PASS_SIDE: SideDef[] = [...RIGHT_SIDE, ...beside<SideDef>([
  ...RING_SIDE,
  // 109번: 노랑·하늘색 줄무늬 과속방지턱, 왼쪽 돌무늬 벽과 붉은 벽돌 보도, 큰길 밑 굴다리의 콘크리트 벽(높이는 어림)
  ...Array.from({ length: 11 }, (_, i) => band(31664.5, 31668.5, -4.25 + i * 0.85, 0.44, i % 2 ? [0.2, 0.42, 0.6] : YEL)), /* 왼쪽 벽과 벽돌 보도는 갈림의 포장 끝에 둔다(saejae.mouths.ts) */ rail(31665, 31669, 1, 'stop', { lat: 7.6 }), wall(31662, 31674, 1, 1.5, 'block', 5.5, { tone: [0.85, 0.85, 0.8] }),
  // 161번 앞 오른쪽 차로(참고 자료 46,703~46,828m), 166번 앞 오른쪽 차로, 141번 두 차로의 미끄럼막이 띠
  soft(46722, 46727.5, 1.7, 2.3), soft(46793, 46797, 1.9, 2), ...slats(40924, 41112, 4.4, -1.55, 2.6, [0.045, 0.044, 0.043], 1.2), ...slats(40924, 41112, 4.4, 1.55, 2.6, [0.045, 0.044, 0.043], 1.2), ...slats(48218, 48262, 4, 1.75, 2.8),
  // 105~109번: 왼쪽 얕은 수로와 턱, 오른쪽 낮은 초록 그물, 전봇대
  { kind: 'ditch', from: a(105), to: 30700, side: -1, off: 2.3, w: 0.7, h: 0.05 }, strip(30700, 31440, -1, 'kerb', 0.15, 0.25, 0.1), strip(a(105), 31440, 1, 'kerb', 0.08, 0.14, 0.05), rail(30580, 30960, 1, 'chain', { off: 0.7, h: 0.85, tone: GRN }), { kind: 'poles', from: 30570, to: 31400, side: 1, off: 1.6, gap: 46 }, 
  // 110~117번 새재로: 통나무 난간(114번은 뒤에 가드레일), 낙엽 띠, 115번 이끼 낀 턱
  rail(31890, 32440, 1, 'logs', { off: 1.3, tone: [1.25, 1.1, 0.95] }), rail(b(113), b(115), 1, 'logs', { off: 1.3, tone: [1.25, 1.1, 0.95] }), { kind: 'rocks', from: 32496, to: 32572, side: 1, off: 1.1, h: 0.7 }, rail(32505, 32529, -1, 'beam', { off: 0.5 }), rail(a(114), b(114), 1, 'beam', { off: 1.75 }), rail(a(116), 33790, 1, 'logs', { off: 1, tone: [1.9, 1.7, 1.35] }), wall(a(115), b(115), -1, 0.6, 'moss', 1.1), strip(a(110), b(117), -1, 'litter', 0.7, 1.4), strip(a(110), b(117), 1, 'litter', 0.6, 1.1),
  { kind: 'poles', from: 31906, to: 32300, side: -1, off: 1.5, gap: 52 }, field(32606, 32650, 1, 25, 30, 'soy'), field(32776, 32834, 1, 24, 28, 'soy'),
  // 118~121번 원풍로: 왼쪽 붉은 띠, 갈색 난간, 자연석, 콘크리트 턱
  band(a(118), b(118), -4.15, 1.15, RED), strip(a(118), b(118), 1, 'litter', 0.6, 1.2), strip(a(118), b(118), -1, 'litter', 0.5, 0.9), { kind: 'poles', from: 34248, to: 34340, side: -1, off: 1.4, gap: 60, look: 'plain' },
  ...[...Array.from({ length: 6 }, (_, i) => 35042 + i * 8), ...Array.from({ length: 8 }, (_, i) => 35140 + i * 8)].map((s) => band(s, s + 3, -3.2, 0.13)), rail(34251.5, 34255.5, -1, 'stop', { lat: -6.0 }), rail(b(118), b(120), -1, 'logs', { off: 0.7 }), strip(a(119), b(119), 1, 'kerb', 0.25, 0.25, 0.16), strip(a(119), b(119), 1, 'litter', 0.9, 1.4), { kind: 'poles', from: 34420, to: 34680, side: -1, off: 1.8, gap: 50 }, { kind: 'rocks', from: a(120), to: b(120), side: 1, off: 1.9, h: 1.15, tone: [1.95, 1.75, 1.45] }, { kind: 'poles', from: 34700, to: 34979, side: 1, off: 2.7, gap: 50 },
  rail(a(121), 35112, -1, 'beam', { off: 0.8 }), rail(35152, b(121), -1, 'beam', { off: 1.6 }), wall(a(121), b(121), 1, 0.6, 'concrete', 1.3), strip(a(121), b(121), 1, 'litter', 0.7, 1.2), { kind: 'poles', from: 35094, to: 35420, side: -1, off: 2.4, gap: 44 },
  // 122~123번: 돌무늬 콘크리트 옹벽
  wall(a(122), 35702, 1, 3, 'block', 2.1, { tone: [0.85, 0.85, 0.8] }), rail(35440, 35760, -1, 'beam', { off: 0.9 }), rail(35845, b(123), -1, 'beam', { off: 0.9 }), { kind: 'poles', from: 35474, to: 35900, side: -1, off: 1.8, gap: 48 },
  // 124~125번: 왼쪽 말굽 난간과 콘크리트 턱, 흰 가장자리
  rail(36027, 36031, 1, 'stop', { lat: 5.8 }), rail(a(124), b(124) - 20, -1, 'hoop', { off: 0.45 }), strip(a(124), b(125), -1, 'kerb', 0.12, 0.26, 0.06), strip(a(124), b(125), 1, 'kerb', 0.12, 0.26, 0.06), { kind: 'poles', from: 36060, to: 36172, side: -1, off: 1.4, gap: 37 }, { kind: 'poles', from: 36228, to: 36450, side: -1, off: 1.4, gap: 46 }, { kind: 'poles', from: 36030, to: 36160, side: 1, off: 6.6, gap: 60 },
  // 참고 자료로 본 밭과 과수원(작물은 옆 참고 자료의 철에 맞춘 어림)
  field(35156, 35200, -1, 11, 28, 'plough'), { kind: 'field', from: 35646, to: 35736, side: -1, off: 18, w: 36, look: 'sparse', tone: [0.72, 0.68, 0.7] }, field(36026, 36098, -1, 21, 28, 'soy'), field(36102, 36148, -1, 21, 24, 'plough'), field(38802, 38848, 1, 8, 28, 'green'), field(39050, 39094, -1, 9, 34, 'soy'), 
  // 126~131번
  strip(a(126), b(127), 1, 'litter', 0.5, 0.9), rail(36836, b(127), -1, 'beam', { off: 0.5 }), field(36768, 36826, -1, 9, 12, 'plough'), { kind: 'poles', from: 36660, to: 37330, side: -1, off: 1.6, gap: 50 }, rail(a(128), b(128), -1, 'beam', { off: 0.5 }), ...YEONPUNG_FIELDS, { kind: 'poles', from: 37510, to: 37720, side: -1, off: 1.8, gap: 46 },
  rail(37757, 37793, 1, 'three', { off: 0.35, up: 0.2, tone: OCHRE }), rail(37757, 37793, -1, 'three', { off: 0.35, up: 0.2, tone: OCHRE }), rail(37744, 37757, 1, 'three', { off: 0.5, tone: OCHRE }), rail(37793, 37799, 1, 'three', { off: 0.5, tone: OCHRE }),
  // 132~135번: 38~38.8km 의 밭과 논은 참고 자료의 구획(saejae.fields.ts)을 따른다. 135번까지 이은 파란 가림막
  field(37843, 37867, 1, 7, 85, 'plough'), field(37882, 37944, 1, 7, 26, 'soy'), field(37898, 37938, -1, 6.4, 30, 'plough'), { kind: 'lamps', from: 38030, to: 38180, side: -1, off: 1.4, gap: 40 }, { kind: 'poles', from: 38090, to: 38200, side: 1, off: 2.4, gap: 50 }, { kind: 'poles', from: 38060, to: 38780, side: -1, off: 2.6, gap: 50 }, { kind: 'poles', from: 38800, to: 39090, side: -1, off: 1.4, gap: 52 },
  { kind: 'poles', from: 39190, to: 39400, side: 1, off: 1.2, gap: 50 }, wall(a(134), 39080, -1, 1.45, 'concrete', 0.45, { tone: [0.02, 0.04, 0.11] }),
  // 136~138번 중원대로 옆길: 콘크리트 턱, (큰길 옹벽은 saejae.seams.ts)
  strip(39404, b(136), -1, 'kerb', 0.35, 0.34, 0.16), field(39410, b(136), 1, 6.4, 24, 'plough'), { kind: 'poles', from: 39530, to: 39650, side: 1, off: 1.3, gap: 48 },
  field(a(137), 39736, 1, 5, 45, 'green'), field(39738, 39838, 1, 12.4, 16.6, 'soy'), { kind: 'field', from: 39738, to: 39838, side: 1, off: 30, w: 20, look: 'green', tone: [0.84, 0.9, 0.8] }, { kind: 'field', from: 39840, to: b(137), side: 1, off: 5, w: 45, look: 'green', tone: [1.08, 1.05, 0.9] }, { kind: 'poles', from: 39826, to: 39950, side: 1, off: 1.6, gap: 60 }, { kind: 'poles', from: 39790, to: 40000, side: -1, off: 3.6, gap: 56 },
  rail(a(138), 40160, -1, 'beam', { off: 2.8, up: 0.5 }), strip(a(138), 40204, -1, 'kerb', 0.1, 0.2, 0.16), field(a(138), 40056, 1, 5, 30, 'beans'), { kind: 'poles', from: 40100, to: 40180, side: 1, off: 1.2, gap: 50 },
  // 139번: 오른쪽 파란 두 줄 사이의 붉은 길, 갈림길의 노란 빗금
  band(40296, 40440, 3.2, 1.2, RED), band(40296, 40440, 2.55, 0.13, [0.055, 0.27, 0.56]), band(40296, 40440, 3.88, 0.13, [0.055, 0.27, 0.56]), { kind: 'hatch', from: 40376, to: 40424, lat: 7, w: 4, gap: 5 },
  // 140~141번 이화령로 들머리
  rail(40440, b(140), -1, 'chain', { off: 0.7, h: 0.9 }), rail(40446, b(140), 1, 'logs', { off: 0.8 }), strip(40446, 41209, 1, 'litter', 0.5, 0.8), strip(40400, 41650, -1, 'litter', 0.5, 0.9), rail(40884, 41012, -1, 'logs', { off: 0.8 }), field(40912, 40936, -1, 12, 24, 'plough'), { kind: 'field', from: 40938, to: 40998, side: -1, off: 13, w: 34, look: 'soy', tone: [0.75, 0.78, 0.6] }, { kind: 'poles', from: 40703, to: 40890, side: 1, off: 1.3, gap: 48 },
  // 143번: 오른쪽 붉은 기가 남은 갓길, 왼쪽 철망. 145번 왼쪽 철망, 149번 왼쪽 막돌 담, 150번 왼쪽 절개지 그물
  // 142번: 파란 줄 밖으로 난 짙은 아스팔트 갓길(폭은 참고 자료에서 어림)
  ...[0, 1, 2, 3, 4].map((i) => band(41150 + i * 40, 41190 + i * 40, 4.75, 1.1, [0.062, 0.062, 0.06])),
  band(41430, 41690, 4.28, 0.6, [0.16, 0.075, 0.055]), rail(41430, 41700, -1, 'chain', { off: 1.1, up: 0.1 }), rail(a(145), b(145), -1, 'chain', { off: 1.1, up: 0.1 }), wall(43246, 43324, -1, 1.1, 'stone', 1.6, { tone: [0.62, 0.55, 0.42] }), 
  // 149~155번: 151번 솔잎 덮인 갓길과 낮은 턱, 152·154번 절개지 그물, 153번 나무 전망 자리의 X 자 난간
  strip(43075, b(151), -1, 'kerb', 0.9, 0.24, 0.16), strip(43075, b(155), -1, 'litter', 0.45, 0.9), 
  { kind: 'lane', from: 41277, to: 41277.5, lat: 6.3 }, { kind: 'bend', from: 44483, to: 44483.5, lat: 6.2 }, { kind: 'words', from: 44476.4, to: 44478, lat: 3.72, w: 1, look: 'bike' }, { kind: 'words', from: 44479.5, to: 44481.1, lat: -3.72, w: 1, look: 'bike' }, rail(44822, 45286, 1, 'logs', { off: 0.95 }), strip(44822, 45286, 1, 'litter', 0.45, 0.8), rail(44474, 44482, 1, 'xrail', { lat: 6.4 }), rail(44474, 44482, 1, 'xrail', { lat: 9.4 }),
  // 157~161번: 오른쪽 위가 굽은 울타리, 통나무 난간과 가드레일, 158번 흰 외줄 난간
  rail(45482, b(157), 1, 'bent', { off: 1.15 }), wall(45482, b(157), 1, 0.45, 'moss', 0.75), rail(45482, b(157), -1, 'logs', { off: 0.7, guard: true, tone: [1.25, 1.22, 1.1] }), rail(a(158), b(158), -1, 'logs', { off: 0.7, guard: true, tone: [1.25, 1.22, 1.1] }), rail(a(159), b(159), -1, 'picket', { off: 0.7 }), rail(a(159), b(159), 1, 'chain', { off: 0.8, h: 1.2 }), rail(45900, 45944, 1, 'onebar', { off: 0.8 }), rail(a(160), b(160), -1, 'logs', { off: 0.7, tone: [1.6, 1.45, 1.15] }),
  strip(45482, 46923, 1, 'litter', 0.5, 0.8), strip(45775, 46923, -1, 'litter', 0.4, 0.7), { kind: 'poles', from: 46530, to: 46640, side: 1, off: 1.5, gap: 60 }, { kind: 'poles', from: 46822, to: 46960, side: 1, off: 2.6, gap: 50 },
  // 161번: 찻길의 초록 바탕 흰 글자. 뒤 글자는 참고 자료에서 잘려 비웠다
  band(46781.5, 46787, 1.4, 2.9, [0.02, 0.17, 0.09]),
  // 167~169번: 양옆 지점에서 이은 난간. 170번 턱과 전봇대, 172번 굽이의 가드레일
  rail(48276, 49305, -1, 'logs', { off: 0.75, guard: true, tone: [1.25, 1.22, 1.1] }), rail(48276, 48933, 1, 'chain', { off: 0.95, tone: [0.7, 0.72, 0.72] }), rail(48448, 48520, -1, 'logs', { lat: -13.2 }), rail(48940, 49220, 1, 'three', { off: 0.75, up: 0.5, tone: [0.62, 0.62, 0.6] }), band(a(168), b(168), 5.15, 0.12, WHITE), strip(48276, a(171), 1, 'litter', 0.5, 0.7), wall(48933, a(171), 1, 0.5, 'moss', 0.7), { kind: 'poles', from: 49376, to: 49790, side: -1, off: 1.6, gap: 50 }, { kind: 'poles', from: 49690, to: 49940, side: 1, off: 1.6, gap: 50 },
  rail(49713, a(172), -1, 'logs', { off: 0.75, tone: [1.7, 1.6, 1.35] }), rail(49860, 50040, 1, 'beam', { off: 1.1 }), strip(a(172), b(173), 1, 'litter', 0.5, 0.8), { kind: 'poles', from: 50430, to: 50790, side: 1, off: 1.4, gap: 50 }, { kind: 'poles', from: 50813, to: 50840, side: 1, off: 1.8, gap: 60 },
  // 176~178번: 턱 위 가드레일, 파이프 터널, 화분 난간
  rail(51006, 51232, -1, 'beam', { off: 0.35, up: 0.08 }), strip(51006, 51232, -1, 'kerb', 0.35, 0.3, 0.12), strip(51006, 51232, 1, 'kerb', 0.15, 0.26, 0.2), rail(51316, 51440, -1, 'arbor', { lat: -7.9, tone: [0.55, 0.57, 0.57] }), strip(51306, 51440, -1, 'kerb', 1.45, 0.14, 0.1), ...Array.from({ length: 35 }, (_, i) => band(51512.2 + i * 2.5, 51512.33 + i * 2.5, 6.2, 5, WHITE)), ...Array.from({ length: 23 }, (_, i) => band(51543 + i * 2.5, 51543.13 + i * 2.5, 35, 5, WHITE)), { kind: 'lamps', from: 51398, to: 51600, side: 1, off: 2.6, gap: 60 }, rail(51664, 51686, -1, 'planters', { lat: -5.6 }), rail(51668, 51686, 1, 'planters', { off: 0.5 }), strip(51641, 51688, -1, 'kerb', 0.15, 0.26, 0.16),
  // 179~182번 새재로 4차로: 연석, 자연석 화단, 가운데 주황 시선유도봉, 오른쪽 가드레일
  rail(52092, 54240, -1, 'edging', { off: 0.12 }), rail(a(181), 53482, 1, 'beam', { off: 0.7 }), field(52252, 52330, 1, 12, 34, 'green'), { kind: 'rocks', from: 52300, to: 52620, side: -1, lat: -11, h: 0.95 }, { kind: 'flex', from: 52115, to: a(182), side: 1, lat: 0, gap: 4.5 },
  { kind: 'lamps', from: 52762, to: 54040, side: -1, lat: -7.9, off: 0, gap: 62, tone: [1.05, 0.5, 0.26] }, { kind: 'poles', from: 51860, to: 52560, side: 1, off: 3, gap: 50 }, { kind: 'poles', from: 52772, to: 52920, side: -1, off: 1.4, gap: 60 }, { kind: 'poles', from: 52850, to: 53480, side: 1, off: 4, gap: 52 },
  // 183~184번: 가운데 분리대와 철망, 왼쪽 가드레일, 황토색 옹벽
  { kind: 'glare', from: b(182) + 4, to: b(184) - 10, side: -1, lat: 0 }, rail(a(183), b(183), -1, 'beam', { off: 0.65 }), ...[[0, 40, 4.4], [40, 90, 6.4], [90, 170, 7.4], [170, 210, 5.6], [210, 240, 3.4]].map(([p, q, h]) => wall(a(183) + p, a(183) + q, -1, h, 'block', 7.4, { tone: [0.62, 0.31, 0.12] })), field(a(184), b(184), -1, 10.6, 32, 'beans'),
  // 185~186번: 오른쪽 옹벽과 칠한 담, 가운데 노랑·검정 난간, 붉은 가장자리 띠
  wall(53560, 53636, 1, 0.9, 'worn', 3.2), wall(53560, 53652, 1, 1.3, 'concrete', 9.8, { tone: [0.5, 0.5, 0.47] }), rail(a(186), 54040, -1, 'crank', { lat: 0 }), { kind: 'hatch', from: a(186), to: 54040, lat: 0, w: 1.1, gap: 5 }, ...([[0.36, 0.5, 0.2], [0.13, 0.32, 0.58], [0.44, 0.42, 0.52], [0.2, 0.42, 0.55]] as RGB[]).flatMap((tone, i) => [0, 1].map((k) => wall(a(186) + i * 34 + k * 136, a(186) + (i + 1) * 34 + k * 136, 1, 1.2, 'concrete', 3.2, { tone }))),
  { kind: 'poles', from: 53640, to: 54240, side: -1, off: 4, gap: 54 }, rail(a(186), 54464, 1, 'edging', { off: 0.12 }),
  // 187~189번: 횡단보도, 붉은 띠, 중앙 난간과 시선유도봉, 빗금
  ...cross(54185.6, -6.6, 6.6), ...cross(54466, -6.6, 5.6).map((q) => ({ ...q, up: 0.06 })), rail(54380, 54456, -1, 'crank', { lat: 0 }), 

])];

/** 176번 왼쪽 얕은 자갈 하천과 178번 새재교 앞 조령천. 옆 거리는 참고 자료의 물가 화소로 어림 */
export const PASS_BANK: NonNullable<SectionDef['bank']> = [];
export const PASS_RELIEF: ReliefDef[] = [...RIGHT_RELIEF, ...beside<ReliefDef>([
  // 큰길로 오르는 왼쪽 비탈(105~109), 오른쪽 낮은 들(110~114), 골짜기 밭(119~120, 140, 171)
  { from: a(105), to: 31245, lat: [-15, -3], dy: 0.8, flat: 3.6 }, { from: 31800, to: b(113), lat: [7, 60], dy: -5, flat: 7 }, { from: a(114), to: b(114), lat: [6, 40], dy: -4, flat: 6.2 }, { from: a(119), to: b(120), lat: [7, 16], dy: 1.4, flat: 6.4 }, { from: a(119), to: b(120), lat: [-40, -6], dy: -4, flat: 5.8 },
  // 옹벽 위의 비탈(122~123), 냇가(124), 밭(129~134)
  { from: a(122), to: b(123), lat: [7, 20], dy: 5.2, flat: 5.8 }, { from: a(124), to: b(124), lat: [-20, -4.6], dy: -1.6, flat: 4.6 }, { from: 37900, to: b(133), lat: [5, 55], dy: -0.5, flat: 5 }, { from: 37900, to: b(133), lat: [-55, -5], dy: -0.4, flat: 5 }, { from: a(134), to: 39080, lat: [6.4, 40], dy: -0.9, flat: 6 },
  // 136~138번: 옆길보다 높은 큰길
  { from: a(137), to: b(137), lat: [-24, -5], dy: 1.6, flat: 3 }, { from: a(138), to: 40160, lat: [-24, -5.6], dy: 0.7, flat: 4 }, { from: a(136) + 40, to: b(137), lat: [5, 50], dy: -0.4, flat: 4.6 },
  { from: 40400, to: b(140), lat: [6.6, 40], dy: -3, flat: 6 }, { from: a(171), to: b(171), lat: [7.4, 18], dy: 4.4, flat: 6.6 }, { from: a(171), to: b(171), lat: [-50, -7], dy: -4, flat: 6.2 },
  // 176번 하천, 181~186번 4차로 둘레
  { from: 51014, to: b(176), lat: [-15, -5.4], dy: -2.2, flat: 3.8 }, { from: 51014, to: b(176), lat: [6.6, 11], dy: 2.2, flat: 6 }, { from: 52092, to: 53482, lat: [8.6, 40], dy: -0.8, flat: 8.4 }, { from: 52092, to: 54474, lat: [-11, -7], dy: 0.02, flat: 11 }, { from: a(183) + 190, to: b(183), lat: [-30, -15.4], dy: 6.4, flat: 14.4 }, { from: a(184), to: b(184), lat: [22, 46], dy: 5, flat: 20 }, { from: 53560, to: 53652, lat: [17, 34], dy: 1.4, flat: 17 }, { from: a(186), to: 54185, lat: [7, 10.4], dy: 0.02, flat: 10.5 }, { from: a(186), to: b(186), lat: [11, 30], dy: 1.4, flat: 10.6 }, { from: 54170, to: 54226, lat: [-33, -7], dy: 0.02, flat: 33 },
])];
export const PASS_TURF: NonNullable<SectionDef['turf']> = [[30420, 55022, 0.45]];
export const PASS_BARE: [number, number][] = [[30420, 55022]];
/** 낱낱이 심은 곳. 산비탈은 심은 세 줄 뒤부터 숲을 남긴다. 41.2~44.8km, 47.0~48.3km 는 saejae.wayside.ts */
/** 앞의 두 줄 뒤로 숲을 바짝 붙인 곳(참고 자료에서 숲이 길가까지 닿는다) */
export const PASS_BACKS: NonNullable<SectionDef['backWoods']> = [[17690, 19340, 8], [24620, 25680, 8], [26880, 27500, 8], [31880, 34400, 8], [36450, 37332, 8], [41209, 44640, 9], [44822, 45300, 7.5], [45300, 46960, 9], [46960, 49360, 9]];
export const PASS_SEEN: NonNullable<SectionDef['noLone']> = [[30420, 31480, 22], [31480, 32662, 40], [32662, 34400, 30], [34400, 35860, 28], [35860, 36450, 24], [36450, 37332, 16], [37332, 40300, 50], [40300, 41209, 24], [44822, 45284, 14], [45482, 46960, 14], [48276, 49500, 20], [49500, 50370, 40], [50370, 51240, 24], [51240, 51800, 24], [51800, 52920, 34], [52920, 53482, 50], [53482, 55022, 45]];
/** 지도에 있는 고가. 높이와 색은 122·173·174번 자료에서 어림했다(길에서 상판 윗면까지 14.5m, 30m) */
export const PASS_VIADUCTS: NonNullable<SectionDef['bridges']> = [/* 8.98km 유주막다리: 초록 들보(참고 자료 2026-10) */ { n: '유주막다리', h: 0, look: 'girder', color: '#3f8f66', on: [8850, 9100] }, /* 7.0km 오른쪽 단월교는 saejae.sites.ts 가 따로 그린다 */ { n: '단월교', h: 0, look: 'plain', own: true }, /* 66.96~67.21km 왼쪽 국도 다리 둘: 하늘색 들보, 길보다 높은 상판(참고 자료 2024-09, 높이는 어림) */ { n: 'trunk', h: 0, look: 'girder', color: '#5e9ea6', on: [66950, 67225], along: [[66950, 0.95], [66962, 1.1], [66985, 3], [67010, 4.4], [67225, 4.6]] }, /* 59.97km 소야교와 샛다리 둘, 71.77km 별암교: 자전거길이 낮은 다리 밑을 지난다. 길에서 상판까지의 높이는 참고 자료(2024-09, 2021-02)로 본 어림 */ ...['소야교', 'tertiary'].map((n) => ({ n, h: 0, look: 'plain' as const, on: [59900, 60060] as [number, number], along: [[59900, 4.4], [60060, 4.4]] as [number, number][] })), { n: '별암교', h: 0, look: 'plain', along: [[71650, 4.7], [71860, 4.7]] }, /* 36.75km, 64.76km: 청록 강상자 고가(참고 자료) */ ...['신풍교', '진남1교'].map((n) => ({ n, h: 0, look: 'girder' as const, tint: '#3b7470', rail: 4000, /* 진남1교는 길에서 들보 밑까지 7m 안팎(참고 자료의 어림) */ ...(n === '진남1교' ? { deck: [[-260, 0], [-70, 20.2], [70, 20.2], [260, 0]] as [number, number][], /* 들보 다섯 줄과 둥근 기둥은 참고 자료, 49m 간격은 참고 자료의 방향과 참고 자료의 상판을 맞춘 어림 */ soffit: { beams: 5, all: '#3b7470' }, bare: true, posts: { near: [4392.6, 9359.4] as [number, number], gap: 49, r: 1.2, head: 'tee' as const } } : {}) })), ...['수옥정교', '수옥정2교'].map((n) => ({ n, h: 0, look: 'girder' as const, deck: [[-900, 258], [900, 258]] as [number, number][], tint: '#3f7a55' })),
  // 109번: 큰길이 비스듬히 넘는 굴다리. 참고 자료에서 양옆이 넓은 옹벽이고 폭은 참고 자료, 높이는 어림
  { n: '은행정교', on: [31600, 31760], h: 0, look: 'plain', w: 22, bare: true, box: { lat: [-6.4, 6.9], reach: 95, clear: 4.7 } }, /* 50.95km: 국도와 양옆 갓길 밑 57m 굴다리. 폭은 참고 자료, 높이는 어림. 두 방향 찻길이 따로 놓여 서로 겹치게 넓힌다 */ { n: '문경대로', on: [50900, 51000], h: 0, look: 'plain', w: 52, curb: 0, bare: true, /* 차로 줄은 참고 자료(상행과 하행이 2~3m 어긋난 지도 줄에 맞춘 어림) */ lanes: [[7.5, 0.5, -2.5, -10], [4, -6.2]], box: { lat: [-4.3, 6.3], reach: 60, clear: 4.7, planks: '#978e6c' } }, { n: '중부내륙고속도로', on: [50300, 50800], h: 0, look: 'girder', w: 12, deck: [[-900, 186], [900, 186]] }, /* 78.5km: 상판 하나로 saejae.tail.ts 가 따로 그린다 */ { n: '흥덕과선교', h: 0, look: 'plain', own: true }];
export const PASS_NO_GUARDS: [number, number][] = [[30420, 55022]];
export const PASS_WIRED: [number, number][] = [[30420, 41209], [46500, 46960], [49360, 55022]];

/** 문경 쪽 내리막 노면의 밝기 */
const DOWN = 1.3;
export const PASS_PATHS = (way: (from: number, to: number, tone: PathDef['tone'], w: number | [number, number], sl: number, sr: number, seen?: number[]) => PathDef): PathDef[] => [
  way(30158, 30184, 'grey', 3.5, 0, 0, [104, 105, 106, 107, 108]), /* 참고 자료에서 불그스름한 자전거길 */ way(30184, 30386, 'redpath', 3.5, 0, 0, []), way(30386, 31476, 'grey', 3.5, 0, 0, []), way(31476, 31620, 'grey', 5, 0, 0), { ...way(31620, 31720, 'blue', 6.3, 1, 1, [109]), asphalt: 'fresh' },
  way(31720, 34095, 'blue', 6.3, 1, 1, [110, 111, 112, 113, 114, 115, 116, 117]), way(34095, 34391, 'blue', 6.3, 3, 1, [118]), way(34391, a(121), 'blue', 6.3, 1.5, 1.5, [119, 120]), { ...way(a(121), 35036, 'blue', 6.3, 1.5, 1.5, []), asphalt: 'old' }, /* 왼쪽에 좌회전 차로가 하나 더 있다 */ { ...way(35036, 35205, 'blue', [6.4, 3.15], 0.3, 1.5, [121]), asphalt: 'old', ease: 20 }, { ...way(35205, b(121), 'blue', 6.3, 1.5, 1.5, []), asphalt: 'old', ease: 20 }, way(b(121), 35860, 'blue', 6.3, 1.5, 1.5, [122, 123]), way(35860, 39094, 'blue', 6, 1.1, 1.1, [124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134]),
  way(39094, 39404, 'oneblue', [2.6, 1.2], 0, 0.6, [135]), way(39404, 39650, 'oneblue', 2, 0.75, 0.75, [136]), way(39650, 40000, 'oneblue', [2.5, 1], 0, 1.5, [137]), way(40000, 40216, 'oneblue', [3, 1.5], 0, 1.5, [138]),
  way(40216, 40283, 'grey', [2.6, 2.2], 0, 0) /* 회전교차로(saejae.ring.ts) */, way(40283, 40440, 'mono', [3.2, 2.3], 0.4, 1.9, [139]), way(40440, 40850, 'blue', 6.1, 1.2, 1.2, [140]), way(40850, 41100, 'bluered', 6.1, 1.2, 1.2, [141]),
// 노면 밝기: 참고 자료에서 41~55km 는 한 색으로 이어지고 끊긴 자리가 없다. 괴산 쪽 오르막은 한 값, 문경 쪽 내리막은 조금 밝은 한 값으로 두고 터널 안에서만 바꾼다
  way(41100, 44370, 'blue', [3.65, 3.9], 0.9, 0.7, [142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152]), way(44370, 44640, 'bluered', 6.1, 1.3, 1.3, [153]),
  way(44640, 45240, 'blue', 6.1, 1.2, 1.2, [154, 155]), { ...way(45240, 45280, 'blue', 6.1, 1.2, 1.2, []), redL: true /* 오른쪽만 파란 줄 */ }, { ...way(45280, 45392, 'mono', 6.5, 1.2, 1.2, [156]), own: true, shade: 0.8 }, { ...way(45392, 45455, 'mono', 6.5, 1.2, 1.2, []), own: true, shade: DOWN }, { ...way(45455, 45490, 'mono', [1.95, 3], 0.5, 1.5, []), own: true, shade: DOWN }, { ...way(45490, 45530, 'redR', [1.95, 3], 0.5, 1.5, []), shade: DOWN, crack: true, redL: true }, { ...way(45530, 45750, 'redR', 6, 0.5, 1.5, [157]), shade: DOWN, crack: true, redL: true, ease: 30 },
  { ...way(45750, 46650, 'redB', 6, 1.3, 1.3, [158, 159, 160]), shade: DOWN, faint: true, crack: true }, { ...way(46650, 46845, 'redW', [3.5, 3.55], 1.3, 1.85, [161]), shade: DOWN, pale: true, faint: true, redL: true, ease: 120 }, { ...way(46845, b(162), 'redW', [3.5, 3.55], 1.3, 1.85, [162]), shade: DOWN, pale: true, faint: true },
  { ...way(b(162), a(165), 'redW', [3.5, 3.55], 1.3, 1.85, [163, 164]), shade: DOWN, faint: true }, { ...way(a(165), 47970, 'darkR', [3.5, 3.55], 1.3, 1.85, [165]), shade: DOWN, faint: true }, { ...way(47970, a(168), 'redW', [3.5, 3.55], 1.3, 1.85, [166, 167]), shade: DOWN, faint: true }, { ...way(a(168), b(168), 'darkR', [3.5, 3.55], 1.3, 1.85, [168]), shade: DOWN, faint: true },
  // 49.4~50.0km: 붉은 갓길이 끝나고 시작하는 자리는 참고 자료에서 쟀다
  { ...way(b(168), 49626, 'redW', [3.5, 3.55], 1.3, 1.85, [169, 170]), shade: DOWN, faint: true, redL: true }, { ...way(49626, 49816, 'darkR', [3.5, 3.55], 1.3, 1.85, [171]), shade: DOWN, faint: true }, { ...way(49816, a(173), 'redB', [3.5, 3.55], 1.3, 1.85, [172]), shade: DOWN, faint: true }, { ...way(a(173), 50836, 'darkR', [3.5, 3.55], 1.3, 1.85, [173, 174, 175]), shade: DOWN },
  { ...way(50836, 50930, 'mono', [2.4, 4], 0.3, 0.3), shade: DOWN }, /* 굴다리 안의 어두운 바닥 */ { ...way(50930, 50985, 'mono', [2.4, 4], 0.3, 0.3), shade: 0.36 }, { ...way(50985, 51006, 'mono', [2.4, 4], 0.3, 0.3), shade: DOWN }, { ...way(51006, 51716, 'mono', 5.6, 0.2, 0.2, [176, 177, 178]), shade: 1.15, ease: 200 },
  ...RIGHT_PATHS(way),
];
