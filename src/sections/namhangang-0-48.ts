import type { WorkDef } from '../world/namhangang-works';
import map from './namhangang-0-48.json';
import shift from './namhangang-shift.json';
import type { PathDef, SectionDef, WaysideDef } from './types';

/** 0~48km 를 0.5km 마다 최근 참고 자료에 견주어 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  4.38~4.6km 옹벽 밑의 다산로, 1.44~1.8km 벽 위의 옆길과 돌벽, 5.35~5.9km 능내 앞길, 16.45~16.53km 신원역 앞마당, 24.25~24.55km 돌벽 밑 농로, 38.5km 와 39.14km 길가, 41.5km 돌 축대, 46.5km 포장 이음매.
 *  자리는 참고 자료에서 재고, 벽과 바닥의 높이는 참고 자료의 카메라 높이(2.4m)를 자로 삼은 어림이다. 벽과 난간은 world/namhangang-0-48.ts 가 그린다 */
type E = Extract<WorkDef, { type: 'east' }>;
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const patch = (mat: Extract<WaysideDef, { kind: 'patch' }>['mat'], from: number, to: number, ...xz: number[][]): WaysideDef => ({ kind: 'patch', mat, from, to, xz });
/** 1.0~1.7, 4.32~4.64, 41.1~42.1, 43.1~44.4km: 노선이 최근 참고 자료의 자전거 차로 가운데에서 왼쪽으로 1~2.5m 벗어나 있던 만큼(4m 마다) */
const SHIFT = shift as [number, number][][];
export const shifted = (s: number) => { for (const q of SHIFT) if (s >= q[0][0] && s <= q[q.length - 1][0]) { const k = Math.min(q.length - 2, Math.floor((s - q[0][0]) / 4)), [a, u] = q[k], v = q[k + 1][1]; return u + ((v - u) * (s - a)) / 4; } return 0; };
/** 용담대교의 교각 [노선 거리, x, z, 다리 방향]: 굵은 외기둥에 벌어진 머리보와 점검 발판(2026-09 참고 자료 14.0km). 13.87~14.12km 의 네 개는 참고 자료의 각도에서 풀었고, 나머지는 같은 84m 간격으로 이은 어림이다 */
export const YONGDAM: [number, number, number, number][] = [[13432, 2808.5, 153.1, 1.714], [13490, 2891.7, 141.1, 1.714], [13548, 2974.9, 129.4, 1.702], [13620, 3058.1, 118.4, 1.702], [13701, 3141.8, 110.5, 1.645], [13787, 3225.5, 104.7, 1.625], [13871, 3309.4, 100.6, 1.603], [13953, 3393.4, 98.2, 1.57], [14029, 3477.4, 98.9, 1.51], [14112, 3561, 106.1, 1.448], [14193, 3644.1, 118.6, 1.399], [14290, 3726.7, 133.5, 1.385], [14411, 3809.3, 149, 1.385], [14514, 3891.2, 167.4, 1.289], [14584, 3971.6, 191.9, 1.25], [14688, 4049.8, 222.3, 1.156], [14768, 4126.6, 256.2, 1.154], [14853, 4201.6, 294.1, 1.082], [14938, 4276.4, 332.3, 1.108], [15021, 4350.5, 371.8, 1.075], [15106, 4422.4, 415, 0.994], [15189, 4492.4, 461.4, 0.975], [15276, 4562, 508.6, 0.975], [15361, 4631.3, 555.9, 0.971], [15445, 4701, 602.9, 0.979], [15529, 4771.7, 648.3, 0.994], [15613, 4845.2, 688.7, 1.109], [15696, 4921.5, 723.8, 1.171], [15781, 4994.7, 764.3, 0.937]];
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const WHITE = '#d3d1c8';

/** 신원역 앞마당 가운데의 둥근 화단(자리와 크기는 참고 자료) */
const ISLAND = Array.from({ length: 16 }, (_, i) => [+(5455.8 + 8.2 * Math.cos((i * Math.PI) / 8)).toFixed(1), +(1264.6 + 8.8 * Math.sin((i * Math.PI) / 8)).toFixed(1)]).flat();
/** 횡단보도의 흰 칸. 가운데 점에서 한 칸씩 (dx, dz) 로 나아간다 */
const zebra = (at: number, x: number, z: number, n: number, dx: number, dz: number, bar: [number, number]): WorkDef => E('marks', at, at + 1, 0, { mid: [x, z], lines: Array.from({ length: n }, (_, i): [string, number, number, [number, number][]] => { const k = i - (n - 1) / 2; return [WHITE, 0.45, 0, [[k * dx - bar[0], k * dz - bar[1]], [k * dx + bar[0], k * dz + bar[1]]]]; }) });

const wayside: WaysideDef[] = [
  // 19.777~19.789km 오른쪽 그늘막과 시멘트 바닥(높이와 기둥 꼴은 어림)
  { kind: 'pave', from: 19772.5, to: 19793, lat: [3.4, 7.8], mat: 'concrete' }, { kind: 'prop', type: 'pergola', s: 19777.4, lat: 5.6, to: 19789 },
  // 17.07~17.16km 오른쪽 줄나무(최근 참고 자료의 그림자로 잰 자리), 그 옆 공사 터의 맨흙, 굽이 바깥의 시멘트 바닥
  ...[17075, 17081, 17086.5, 17092, 17098, 17105, 17111, 17117, 17123, 17129, 17135, 17141, 17154].map((s): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat: 2.9, gap: 4, size: 4.2, species: 'cherry-tree' })),
  patch('barren', 17080, 17240, [5730.5, 1714.9, 5748.4, 1710.6, 5781.4, 1757.2, 5813.1, 1804.5, 5792.5, 1817.7, 5789.8, 1800.5, 5768.5, 1766.6, 5702.8, 1807.3, 5669.5, 1755.1, 5710.2, 1727.9]),
  patch('concrete', 17150, 17185, [5735.1, 1703.7, 5746.7, 1700.4, 5756.3, 1712.7, 5748.7, 1710.4, 5737.5, 1711.1]),
  // 1.985~2.01km 왼쪽에서 내려와 만나는 넓은 포장길과 그 앞의 큰 나무
  patch('asphalt', 1980, 2014, [-4809.5, -339.5, -4802.8, -335, -4796.3, -331, -4792.6, -327.8, -4793.6, -324.2, -4796.9, -321.9, -4776.9, -322, -4776.6, -322.9, -4782.1, -327.3, -4789, -332.2, -4795.4, -337.1, -4803, -341.6]),
  { kind: 'trees', from: 1989.5, to: 1990, lat: -7.6, gap: 4, size: 7, species: 'spread-tree' },
  // 2.01~2.04km 칡 비탈 위의 나무와 덤불(참고 자료의 갓)
  ...([[2010, -12.5, 7], [2015, -16, 8], [2036, -10, 5.4], [2040, -13.5, 7]] as const).map(([s, lat, size]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 4, size, species: 'broad-tree' })),
  // 0.985~1.04km 왼쪽: 풀 비탈과 그 너머의 맨흙 터, 길가의 나무
  green(985, 1052, [-9.6, -5.6], 0.6, 'rank'), green(1000, 1040, [-9, -5.4], 1, 'kudzu'), { kind: 'trees', from: 974, to: 974.5, lat: -5.2, gap: 4, size: 8.4, species: 'broad-tree' },
  // 1.75~1.81km: 옆길과 자전거길 사이의 덤불 띠, 오른쪽 난간 너머의 덤불과 버들(2026-06 참고 자료)
  green(1750.8, 1806, [-5.3, -2.9], 0.8, 'thicket'), green(1750.8, 1806, [4.4, 7.6], 1.2, 'thicket'), green(1750.8, 1800, [8.6, 17], 2.6, 'mass'), { kind: 'trees', from: 1756, to: 1800, lat: 11, gap: 14, size: 4.7, species: 'tall-willow' },
  // 3.0~3.05km 오른쪽: 난간을 넘어 드리운 숲(2015-06 참고 자료에도 나무가 붙어 선다)
  { kind: 'trees', from: 2992, to: 3050, lat: 6.2, gap: 6.5, size: 7.4, species: 'broad-tree' }, green(2990, 3013, [3.9, 7.2], 2.6, 'bluff'),
  // 5.285~5.345km 왼쪽 숲 끝
  { kind: 'trees', from: 5288, to: 5342, lat: -12.5, gap: 6, size: 7.6, species: 'broad-tree' }, { kind: 'trees', from: 5291, to: 5342, lat: -18, gap: 6.5, size: 9, species: 'broad-tree' },
  // 5.712~5.9km 왼쪽: 길가의 나무 줄과 그 바깥의 흙마당, 그 뒤로 이어지는 숲
  { kind: 'trees', from: 5713, to: 5760, lat: -6.2, gap: 5.4, size: 7, species: 'spread-tree' }, green(5712, 5760, [-8.6, -4.6], 1.1, 'thicket'),
  { kind: 'trees', from: 5764, to: 5868, lat: -7.4, gap: 6, size: 9, species: 'broad-tree' }, { kind: 'trees', from: 5767, to: 5868, lat: -12.5, gap: 6.5, size: 10, species: 'broad-tree' }, green(5764, 5866, [-21, -14], 7, 'grove'),
  // 13.2~13.29km 왼쪽: 바위가 아니라 난간 너머의 묵은 풀밭과 밭, 13.3~13.385km 오른쪽: 포장한 쉼터와 화장실·매점 상자(높이와 색은 어림)
  green(13184, 13258, [-9, -2.9], 0.7, 'rank'), { kind: 'pave', from: 13260, to: 13287, lat: [-19, -4.6], mat: 'till' }, ...[-12.5, -10.8].map((l): WaysideDef => ({ kind: 'pave', from: 13334, to: 13352, lat: [l, l + 1.7], mat: 'till' })), green(13288, 13384, [-7, -2.9], 0.6, 'rank'),
  { kind: 'trees', from: 13188, to: 13254, lat: -13, gap: 8, size: 7.5, species: 'broad-tree' }, { kind: 'trees', from: 13298, to: 13330, lat: -11, gap: 8, size: 8, species: 'broad-tree' }, { kind: 'trees', from: 13356, to: 13384, lat: -10, gap: 7, size: 8.6, species: 'broad-tree' },
  { kind: 'path', mat: 'asphalt', w: 8, pts: [[13301, 2.4], [13307, 2.9], [13315, 4.3], [13324, 5.7], [13344, 5.8], [13365, 5.7], [13376, 3.6], [13385, 2.4]], ws: [1, 2.4, 5.2, 8, 8.2, 8, 3.8, 1] },
  ...([[13326, 13333.6, 6.8, 9.6, 2.6, '#d9d8d1', '#e2e1db'], [13342, 13346.6, 5.6, 9.4, 2.7, '#6d5142', '#7d4a37'], [13351.4, 13356.4, 7, 9.6, 2.5, '#d5d3cb', '#dcdad3']] as const).map(([from, to, a, b, h, wall, roof]): WaysideDef => ({ kind: 'house', from, to, lat: [a, b], h, look: 'plain', wall, roof })),
  green(13320, 13370, [10.6, 14], 1.6, 'thicket'), green(13296, 13318, [7, 12], 1.2, 'thicket'),
  // 13.46~13.56km: 왼쪽은 초록 철망 뒤의 우거진 비탈, 오른쪽은 자갈 섶 너머의 덤불(2015-07 참고 자료)
  { kind: 'trees', from: 13466, to: 13576, lat: -6.4, gap: 6, size: 9, species: 'broad-tree' }, green(13462, 13577, [-9, -3.4], 2.2, 'thicket'), { kind: 'pave', from: 13484, to: 13560, lat: [1.8, 3.2], mat: 'gravel' },
  // 17.7~17.79km 왼쪽: 길을 덮은 숲(2015-07 참고 자료)
  green(17700, 17792, [-9, -4.4], 1.6, 'thicket'), { kind: 'trees', from: 17702, to: 17792, lat: -8, gap: 6.4, size: 9.4, species: 'broad-tree' }, { kind: 'trees', from: 17705, to: 17792, lat: -13.5, gap: 7, size: 10, species: 'broad-tree' },
  // 19.245~19.28km 쉼터: 왼쪽의 나무 마루와 밝은 돌바닥, 돌망태 벽, 오른쪽의 비스듬한 지붕과 소나무(2015-07 참고 자료)
  { kind: 'pave', from: 19249, to: 19252.6, lat: [-5.2, -1.9], mat: 'deck' }, { kind: 'pave', from: 19252.6, to: 19265.4, lat: [-8.4, -1.9], mat: 'deck' }, { kind: 'pave', from: 19265.4, to: 19280, lat: [-8.6, -1.9], mat: 'block' },
  { kind: 'masonry', from: 19250, to: 19279, lat: -8.9, look: 'rubble', h: 1 }, { kind: 'prop', type: 'pavilion', s: 19264, lat: 6.2, text: 'wood' }, green(19242.7, 19283, [-14, -10.2], 2.2, 'thicket'), ...([[19250, 5.6], [19256.5, 5.4], [19272, 5], [19279, 5.2]] as const).map(([s, lat]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 4, size: 0.7, species: 'redpine' })),
  // 1.44~1.8km 벽 위의 한 차로 옆길(2026-06)
  patch('asphalt', 1440, 1800, map.lanePatch),
  // 5.35~5.55km 왼쪽: 잔디와 꽃밭, 물가의 흙길
  { kind: 'pave', from: 5503, to: 5600, lat: [-11.6, -10.2], mat: 'dirt' }, green(5505, 5600, [-9.8, -3.2], 0.45, 'rank'),
  // 16.5km 신원역 앞마당: 자전거길까지 이어진 아스팔트, 가운데 큰 나무 화단, 자전거 보관대 앞의 블록 바닥(2026-09)
  patch('asphalt', 16455, 16515, map.fore, ISLAND),
  patch('lawn', 16470, 16500, ISLAND), patch('block', 16500, 16522, [5466, 1285.5, 5477, 1279, 5482, 1288, 5471, 1296, 5464, 1288]),
  // 24.29~24.55km 돌벽 밑의 농로, 붉은 네거리, 주차장(2026-09)
  patch('asphalt', 24300, 24410, map.farmA), patch('concrete', 24428, 24548, map.farmB), patch('redtile', 24405, 24430, map.plaza), patch('asphalt', 24285, 24304, map.lot),
  // 20.516~20.6km 국수역 앞 오른쪽 풀 띠와 그 너머의 옆길, 왼쪽 역 건물 앞의 생울타리와 소나무 세 그루
  { kind: 'pave', from: 20514, to: 20600, lat: [8.6, 13.4], mat: 'asphalt' }, green(20518, 20600, [6.4, 7.8], 0.7, 'thicket'), green(20497, 20516, [-11.4, -10.2], 0.9, 'clipped'),
  ...[[20524, -7.6], [20527.5, -9.4], [20529, -6.6]].map(([s, lat]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 4, size: 0.8, species: 'redpine' })),
  // 24.44~24.55km 농로 왼쪽: 사람 키를 넘는 덤불 띠와 어린나무(2026-09)
  green(24438, 24546, [-12.8, -9.4], 2.8, 'thicket'), green(24440, 24544, [-9, -7.6], 0.5, 'rank'), { kind: 'trees', from: 24446, to: 24544, lat: -12, gap: 10, size: 4.6, species: 'spread-tree' }, green(24312, 24400, [-3.6, -2.75], 0.5, 'rank'), green(24432, 24530, [-3, -2.75], 0.4, 'rank'),
  // 38.5km 왼쪽: 콘크리트 턱 뒤의 잘 다듬은 큰 떨기(2026-08)
  // 5.76~5.9km: 가는 풀 띠를 사이에 둔 왼쪽 옛길과 그 바깥 비탈의 덤불
  green(5762, 5895, [-1.5, -1.08], 0.22, 'rank'), green(5764, 5862, [-9.4, -4.9], 1.3, 'thicket'),
  // 3.0~4.4km 다산로 아래 강가의 우거진 풀
  green(3000, 4390, [22, 31], 0.9, 'rank'), green(3000, 4390, [31, 40], 0.9, 'rank'), green(3000, 4390, [40, 48], 0.7, 'rank'),
  // 14.5km 고가 끝의 받침 양옆 비탈과 받침 앞(2026-09 참고 자료)
  green(14501.5, 14511, [-11, -2.9], 1.5, 'thicket'), green(14501.5, 14511, [2.9, 10], 1.3, 'thicket'), green(14502.4, 14504, [-8, -3], 0.5, 'rank'),
  // 28.4~28.5km 6번 국도의 오른쪽 가드레일 밑 칡(2026-08 참고 자료)
  ...([[28392, 28415, -14.4, -11], [28415, 28435, -11.8, -8.6], [28435, 28474, -7.4, -5], [28474, 28484, -10, -6.8], [28484, 28492, -14, -9.4], [28492, 28500, -19, -13]] as const).map(([a, b, l, r]) => green(a, b, [l, r], 0.8, 'kudzu')),
  green(38497, 38533, [-10.6, -7.3], 2.7, 'dark'),
  // 39.14km 왼쪽: 산으로 드는 아스팔트 옆길과 집 앞의 밝은 콘크리트 마당
  patch('asphalt', 39128, 39146, [19238, 11229, 19247.8, 11229, 19249, 11222, 19251, 11210, 19254, 11199, 19256.5, 11188, 19250.5, 11188, 19247.5, 11202, 19244, 11213, 19240.5, 11222]),
  patch('namCream', 39118, 39138, [19224, 11204, 19230, 11200, 19243, 11197.5, 19247, 11200, 19243.5, 11212, 19239.5, 11218.5, 19225.5, 11218]),
  // 46.5km 왼쪽 여양로: 콘크리트가 아스팔트로 바뀌는 비스듬한 이음매
  patch('namCream', 46497, 46507, map.seam),
  // 18.98~19.05km 도곡터널 앞: 왼쪽 산비탈의 칡과 나무, 오른쪽 돌망태 벽 뒤의 밭(2015-07 참고 자료)
  green(18980, 19028, [-9, -3], 0.8, 'kudzu'), { kind: 'trees', from: 18984, to: 19026, lat: -9.5, gap: 6, size: 7.5, species: 'broad-tree' }, { kind: 'trees', from: 18982, to: 19030, lat: -14, gap: 6, size: 9, species: 'broad-tree' }, { kind: 'pave', from: 18988, to: 19010, lat: [4.6, 11.2], mat: 'till' }, green(19012, 19030, [4.4, 8], 0.9, 'kudzu'),
  { kind: 'trees', from: 19012, to: 19030, lat: 10, gap: 6, size: 7.5, species: 'broad-tree' }, { kind: 'trees', from: 18989, to: 19010, lat: 24, gap: 6, size: 8, species: 'broad-tree' }, green(18980, 18987, [3.8, 9], 0.8, 'kudzu'),
  // 20.0km 오른쪽 흙마당과 왼쪽 비탈의 나무(2026-09 참고 자료)
  { kind: 'pave', from: 20007, to: 20024.4, lat: [2.04, 10.3], mat: 'dirt' }, { kind: 'trees', from: 20005, to: 20005.5, lat: -7, gap: 4, size: 8.5, species: 'spread-tree' }, { kind: 'trees', from: 20012, to: 20012.5, lat: -8, gap: 4, size: 8, species: 'spread-tree' }, { kind: 'trees', from: 20056, to: 20062, lat: -11, gap: 5.5, size: 6.6, species: 'spread-tree' },
  // 13.9~14.09km 자전거길과 경강로 사이의 나무와 덤불(2026-09 참고 자료)
  // 오른쪽은 난간 너머 낮은 덤불에 나무가 드문드문하고 그 뒤로 용담대교가 보인다(2015년 7월 참고 자료의 나무 자리).
  ...([[13892, 13960, 6.4], [13960, 14003, 7.4], [14019, 14040, 10], [14040, 14090, 12]] as const).map(([a, b, l]) => green(a, b, [l - 1.6, l + 1], 1, 'thicket')), /* 14.003~14.019km 는 나무 없는 풀밭이라 찻길이 보인다 */ green(14003, 14019, [8.4, 11], 0.4, 'rank'),
  green(13894, 13908, [6.2, 8.4], 3.6, 'thicket'), green(13967, 13981, [7, 9.2], 3.4, 'thicket'), green(14032, 14048, [10.6, 12.8], 3.6, 'thicket'),
  ...([[13896, 8, 8.4], [13904, 8.8, 9], [13970, 8, 8], [13978, 8.8, 9.4], [13988, 10.4, 10], [13997, 12.8, 11], [14023, 14.8, 10], [14033, 12, 9], [14043, 13, 10.6], [14053, 13.8, 10.4]] as const).map(([s, lat, size]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 4, size, species: 'broad-tree' })),
  // 17.965~18.06km 오른쪽은 덤불이 아니라 풀밭이고 그 앞에 텃밭이 있다(2015-07 참고 자료의 장작더미와 창고는 없어졌다)
  { kind: 'pave', from: 17927, to: 17941, lat: [7.5, 14.5], mat: 'till' }, { kind: 'pave', from: 17944, to: 17962, lat: [7.5, 14], mat: 'till' },
  // 20.9~21.01km 오른쪽 길섶의 칡(2026-09 참고 자료)
  green(20885, 20903, [5, 7.8], 1.1, 'kudzu'), green(20903, 20962, [4.6, 7.4], 1.1, 'kudzu'), green(20976, 21012, [4.6, 8.6], 1.2, 'kudzu'),
  // 22.95~23.09km 자전거길 양옆의 어린 가로수(참고 자료의 그림자 간격)와 둑의 칡(2026-09 참고 자료)
  { kind: 'trees', from: 22956, to: 23092, lat: -3.6, gap: 8, size: 7.6, species: 'spire' }, { kind: 'trees', from: 22953, to: 23092, lat: 3.3, gap: 5.6, size: 2.6, species: 'sapling-cherry' }, green(22900, 23044, [-6.8, -4.2], 1.3, 'kudzu'),
];
// 2.3~4.3km 자전거길과 다산로 사이 비탈: 떨기와 나무(참고 자료의 숲지붕 자리)
for (const [a, b, l, r, tree] of map.slope) { const o = shifted((a + b) / 2); if (tree) wayside.push({ kind: 'trees', from: a, to: b, lat: l - o, gap: 8, size: 6, species: 'broad-tree' }); else if (r - o > l + 0.8) wayside.push(green(a, b, [l, r - o], 1.1, 'thicket')); }
/** 2.0~2.34km 나란한 외줄 차로 둘의 줄(참고 자료에서 잰 [거리, 옆]): 오른쪽 길의 흰 줄과 안쪽 노란 줄, 본길의 오른쪽 노란 줄, 오른쪽 포장 끝 */
export const FORK20 = {
  white: [[1994, 1.3], [2000, 1.9], [2005, 3], [2011.7, 4.9], [2018.3, 6.6], [2024, 7.5], [2033, 7.9], [2040, 7.7], [2050, 7], [2062, 5.7], [2075, 4.6], [2088, 4.1], [2313, 4.1], [2321.7, 3.3], [2328, 2.5], [2335, 1.85], [2341, 1.5], [2345, 1.4], [2350, 1.4]],
  inner: [[2001, 0.05], [2007, 1.3], [2011.7, 2.9], [2018.3, 5], [2024, 5.7], [2033, 6.1], [2040, 6], [2050, 5.4], [2062, 4.2], [2075, 3.2], [2088, 2.7], [2313, 2.7], [2321, 2], [2330, 0.8], [2335.5, 0], [2345, 0]],
  main: [[2001, 0.05], [2007, 0.75], [2013, 0.95], [2313, 0.95], [2325, 0.6], [2334, 0], [2345, 0]],
  edge: [[1994, 1.5], [2000, 2.3], [2005, 3.35], [2011.7, 5.25], [2018.3, 6.95], [2024, 7.95], [2033, 8.35], [2040, 8.15], [2050, 7.5], [2062, 6.9], [2075, 6.4], [2088, 5.9]],
} as const satisfies Record<string, [number, number][]>;
const alongFork = (T: readonly (readonly [number, number])[], from: number, to: number): [number, number][] => { const at = (s: number) => { let v = 0; for (let k = -3; k <= 3; k++) { let i = 1; while (i < T.length - 1 && T[i][0] < s + k) i++; const [[a, x], [b, y]] = [T[i - 1], T[i]]; v += x + (y - x) * Math.min(1, Math.max(0, (s + k - a) / (b - a))); } return v / 7; }, n = Math.ceil((to - from) / 2); return Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n; return [s, +at(s).toFixed(3)]; }); };
// 2.0km 쪽은 world/namhangang-0-24.ts 의 lane20 이 길과 같은 높이로 놓는다. 여기서는 그 밑의 풀만 비운다
wayside.push({ kind: 'path', mat: 'asphalt', w: 2.6, up: 0.09, pts: [[1999, 1.4], [2005, 2.4], [2011, 3.8], [2018, 5.6], [2025, 6.6]] }, { kind: 'path', mat: 'asphalt', w: 2.8, up: 0.08, pts: [[2006, 1.9], [2014, 2.4], [2025, 2.6]] }, { kind: 'path', mat: 'asphalt', w: 2.4, up: 0.08, pts: [[2014, 4.2], [2025, 4.6]] }, { kind: 'path', mat: 'asphalt', w: 2.6, up: 0.09, pts: [[2049, 6.2], [2062, 5], [2075, 4.4], [2090, 4.2]] },
  { kind: 'path', mat: 'asphalt', w: 3.4, pts: [[2305, 4.4], [2316, 4.1], [2324, 3.4], [2332, 2.4], [2337, 1.9]] }, { kind: 'path', mat: 'asphalt', w: 3.2, pts: [[2333.5, 1.7], [2338, 1.72], [2344.3, 1.82]] }, { kind: 'path', mat: 'asphalt', w: 1.8, pts: [[2313, 1.9], [2322, 1.8], [2332, 1.3]] });
// 갈림길 왼쪽 비탈의 칡과 오른쪽 난간 너머의 덤불(2015-06 참고 자료)
wayside.push({ kind: 'green', from: 2012, to: 2052, lat: [-6.6, -2.4], h: 0.9, leaf: 'kudzu' }, { kind: 'green', from: 2012, to: 2046, lat: [-9.6, -6], h: 1.5, leaf: 'thicket' }, { kind: 'green', from: 1997, to: 2008, lat: [6, 9.4], h: 1.3, leaf: 'thicket' }, { kind: 'green', from: 2008, to: 2020, lat: [8.8, 12.4], h: 1.4, leaf: 'thicket' });
/** 2.089~2.34km 의 줄과 끝의 빗금 */
const forkLines = (): WorkDef => { const W = '#cfcdc4', C = '#c3b071', at = (T: readonly (readonly [number, number])[], s: number) => alongFork(T, s, s + 2)[0][1], hatch: [string, number, number, [number, number][]][] = []; for (let s = 2314; s < 2331; s += 1.5) { const m = at(FORK20.main, s), e = s + 0.5 * (at(FORK20.inner, s) - m), y = at(FORK20.inner, e); if (y - m > 0.45) hatch.push([C, 0.16, 0, [[s, m], [e, y]]]); }
  return { type: 'east', look: 'marks', from: 2089, to: 2346, lat: 0, along: true, lines: [[W, 0.11, 0, alongFork([[2089, -1.08], [2341, -1.3]], 2089, 2335.8)], [W, 0.11, 0, alongFork(FORK20.white, 2089, 2344.6)], [C, 0.11, 0, alongFork(FORK20.main, 2089, 2338)], [C, 0.11, 0, alongFork(FORK20.inner, 2089, 2338)], ...hatch] }; };
/** 19.24~19.89km 는 보행로가 왼쪽에 붙는다: 보행로의 흰 줄, 자전거 차로의 노란 가운데 줄, 오른쪽 흰 줄 */
const leftWalk: WorkDef[] = Array.from({ length: 9 }, (_, k) => { const from = 19241.4 + k * 71.9, row = (l: number): [number, number][] => Array.from({ length: 37 }, (_, i) => [+(from + (i * 71.9) / 36).toFixed(2), l]); return { type: 'east', look: 'marks', from, to: from + 71.9, lat: 0, along: true, lines: [['#cfcdc4', 0.11, 0, row(0)], ['#c3b071', 0.11, 0, row(1.45)], ['#cfcdc4', 0.11, 0, row(3)]] }; });
const works: WorkDef[] = [
  ...leftWalk,
  // 0.97~1.05km 왼쪽: 돌을 쌓은 비탈 밑단(2015-06 참고 자료). 그 뒤의 옹벽은 큰길을 넓히며 새로 세운 것이다(2026-06 참고 자료)
  E('riprap', 966, 1050, -2.75, { h: 0.52 }),
  forkLines(),
  // 2.33~4.39km 다산로의 옹벽과 강 쪽 돌담, 전봇대
  ...Array.from({ length: 35 }, (_, i): WorkDef => ({ type: 'place', look: 'dasan', from: 2330 + i * 60, to: 2330 + i * 60 })),
  { type: 'place', look: 'lane15', from: 1500, to: 1500 }, { type: 'place', look: 'lane20', from: 2020, to: 2020 }, { type: 'place', look: 'deck170', from: 17054, to: 17054 }, { type: 'place', look: 'hill26', from: 2590, to: 2590 }, { type: 'place', look: 'rock40', from: 3980, to: 3980 }, { type: 'place', look: 'gab190', from: 19000, to: 19000 }, { type: 'place', look: 'yard200', from: 20000, to: 20000 }, { type: 'place', look: 'road14', from: 14000, to: 14000 }, ...YONGDAM.map(([s]): WorkDef => ({ type: 'place', look: 'pier14', from: s, to: s })), { type: 'place', look: 'kudzu210', from: 21000, to: 21000 }, { type: 'place', look: 'wall240', from: 24000, to: 24000 }, { type: 'place', look: 'farm245', from: 24400, to: 24400 }, { type: 'place', look: 'cliff45', from: 4480, to: 4480 }, { type: 'place', look: 'shed165', from: 16500, to: 16500 }, { type: 'place', look: 'yard445', from: 44560, to: 44560 },
  // 16.5km 앞마당 어귀의 횡단보도 둘
  zebra(16475, 5441.9, 1258, 7, 0.5, 0.88, [1.3, -0.74]), zebra(16495, 5454.7, 1276, 5, 0.5, 0.85, [1.1, -0.65]),
  // 24.25~24.3km: 밝은 턱과 붉은 자전거길
  E('paint', 24250, 24256.5, 0, { w: 3, color: '#c4b48f' }), E('paint', 24257, 24299, 0, { w: 3, color: '#93402f' }),
  // 17.26~17.39km 붉은 포장은 가운데 줄 없이 양쪽 가장자리만 밝다
  ...[-1.3, 1.3].map((lat): WorkDef => ({ type: 'stripe', from: 17263, to: 17312, lat, w: 0.12, color: WHITE })), ...[-1.55, 1.55].map((lat): WorkDef => ({ type: 'stripe', from: 17312, to: 17387, lat, w: 0.12, color: WHITE })),
  ...Array.from({ length: 14 }, (_, i): WorkDef => ({ type: 'stripe', from: 24258 + i * 3, to: 24259.8 + i * 3, lat: -1.42, w: 0.14, color: WHITE })),
  // 24.29km 주차장의 흰 칸
  E('marks', 24290, 24291, 0, { along: true, lines: [...Array.from({ length: 11 }, (_, i): [string, number, number, [number, number][]] => { const l = -12.5 - i * 2.7, s = 24287.5 - (i * 2.7 * 3) / 33; return [WHITE, 0.12, 0, [[s, l], [s + 4.6, l - 0.4]]]; }), ...Array.from({ length: 11 }, (_, i): [string, number, number, [number, number][]] => { const l = -11.5 - i * 2.6, s = 24304 - (i * 2.6 * 2.8) / 30; return [WHITE, 0.12, 0, [[s, l], [s - 4.6, l + 0.4]]]; })] }),
  // 38.5km: 왼쪽 콘크리트 턱, 오른쪽 초록 철망(2026-08)
  { type: 'low-wall', from: 38470, to: 38560, lat: -6.75, h: 0.22, color: '#b3a996' }, E('net', 38507, 38562, 4.2),
  // 39.14km 옆길 어귀의 큰 돌, 41.48~41.52km 왼쪽 바윗돌 축대
  E('rocks', 39143, 39149, -6.6, { h: 0.5 }), { type: 'place', look: 'rocks415', from: 41480, to: 41480 }, { type: 'place', look: 'guksu205', from: 20505, to: 20505 },
  // 3.0~4.3km 강가의 큰 돌
  ...[[3010, 3022, 44], [3130, 3138, 47], [3262, 3276, 43], [3390, 3399, 46], [3530, 3546, 42], [3668, 3676, 45], [3785, 3800, 41], [3930, 3941, 44], [4085, 4100, 40], [4180, 4190, 45], [4268, 4284, 41]].map(([a, b, l]) => E('rocks', a, b, l, { h: 0.45 })),
  // 14.51km 고가 끝의 받침, 18.49km 다리 밑길의 받침벽
  { type: 'place', look: 'lane58', from: 5830, to: 5830 }, { type: 'place', look: 'seat145', from: 14508, to: 14508 }, { type: 'place', look: 'under185', from: 18495.6, to: 18495.6 },
  // 28.5km 6번 국도의 굽은 길 표지
  E('chevron', 28498, -19, -1),
];

/** 새로 적은 것이 대신하는 옛 바닥, 덤불, 나무 */
const WIDE209 = 20882;
function plant(w: WaysideDef): WaysideDef[] {
  if (!('from' in w)) return [w];
  // 14.0km 오른쪽 난간 너머 풀밭: 덩굴 대신 낮은 풀(51번 자료)
  if (w.kind === 'green' && near(w.from, 13882) && near(w.to, 14077) && near(w.lat[0], 2.9) && w.leaf === 'creeper') return [{ ...w, to: 14001 }, { ...w, from: 14001, to: 14020, lat: [3, 8.4], h: 0.25, leaf: 'sward' }, { ...w, from: 14020 }];
  // 20.0km 흙마당 앞의 덤불을 비운다
  if (w.kind === 'green' && near(w.from, 19904) && near(w.to, 20067) && w.lat[0] > 3) return [{ ...w, to: w.lat[0] > 6 ? 19999 : 20006 }, { ...w, from: 20025 }];
  // 18km 오른쪽 덤불을 낮은 풀로, 21km 넓은 포장이 덮는 길섶을 비운다
  if (w.kind === 'green' && w.leaf === 'thicket' && near(w.from, 17872) && w.lat[0] === 3.2) return [{ ...w, to: 17920 }, { ...w, from: 17920, to: 18056, h: 0.35, leaf: 'rank' }, { ...w, from: 18056 }];
  // 20.882km 부터 오른쪽 포장이 2m 에서 4m 로 넓어진다. 철망과 그 덩굴, 덤불 띠를 그 앞에서 끊는다
  if (w.kind === 'green' && near(w.from, 20682) && near(w.to, 20897) && w.lat[0] > 0) return [{ ...w, to: WIDE209 }];
  // 20.68~20.9km 왼쪽: 자갈 위에 줄지어 서던 나무를 뺀다. 철길과 길 사이에는 폭 2~4m 의 풀 띠만 있다(2026-09 참고 자료)
  if (w.kind === 'green' && w.leaf === 'grove' && w.lat[1] < 0 && (near(w.from, 20682) || near(w.from, 20734))) return [];
  if (w.kind === 'mown' && ((near(w.from, 20682) && near(w.to, 20897)) || near(w.from, 20902) || near(w.from, 21052)) && w.lat[0] < -4) return [{ ...w, lat: [-4, 9] }];
  if (w.kind === 'green' && near(w.from, 20902) && w.lat[0] === 2.3) return [{ ...w, lat: [6.8, 9] }];
  if (w.kind === 'pave' && w.mat === 'dirt' && near(w.from, 21015) && near(w.to, 21044)) return [{ ...w, lat: [4.1, 7.5] }];
  if (near(w.from, 2051) && near(w.to, 2331) && (w.kind === 'pave' || w.kind === 'green') && (w.lat[0] === 2.1 || w.lat[0] === 1.35)) return [w.kind === 'pave' ? { ...w, from: 2086, lat: [2.4, 5.9], to: 2309 } : { ...w, from: 2060, to: 2313 }];
  // 2.585~2.62km 자전거길 밑을 지나는 비탈길 둘레에는 덤불과 나무가 없다
  if (w.kind === 'green' && w.leaf === 'bluff' && near(w.to, 2651) && w.lat[1] < 0) return [{ ...w, to: 2584 }, { ...w, from: 2598, lat: [-8, -3.1] }];
  if (w.kind === 'mown' && near(w.from, 5746.6) && near(w.to, 5916)) return [{ ...w, lat: [-4.14, -3.9] }, { ...w, lat: [-1.55, -1] }, { ...w, to: 5759 }, { ...w, from: 5898 }];
  // 4.05km: 절벽의 덩굴이 넓은 콘크리트 길(4.062km 까지)을 덮지 않게 뒤로 물린다
  if (w.kind === 'green' && w.leaf === 'bluff' && near(w.from, 4054)) return [{ ...w, from: 4066 }];
  if (w.kind === 'green' && w.leaf === 'bluff' && near(w.from, 3940) && near(w.to, 4054)) return [{ ...w, to: 4040 }, { ...w, from: 4040, to: 4064, lat: [-8.8, -6.3] }];
  // 다산로 아래 강가는 깎은 잔디가 아니라 풀과 갈대가 우거진 땅이다
  if (w.kind === 'mown' && near(w.from, 2506.8) && near(w.to, 4431.2) && w.lat[1] === 60) return [{ ...w, lat: [3, 21] }];
  // 20.49~20.55km 국수역 앞 오른쪽: 벽돌 보도가 아니라 시멘트 마당이고, 20.516km 부터 찻길과 옆길 사이에 풀 띠가 있다(2026-09 참고 자료)
  if (w.kind === 'pave' && near(w.from, 20478) && near(w.to, 20552)) return w.mat === 'brick' ? [{ ...w, to: 20484 }, { ...w, from: 20484, to: 20514, lat: [7.3, 14.5], mat: 'concrete' }] : [{ ...w, to: 20484 }];
  if (w.kind === 'pave' && near(w.from, 20432) && near(w.to, 20552) && w.mat === 'asphalt') return [{ ...w, to: 20517 }];
  if (w.kind === 'green' && near(w.from, 20502) && w.leaf === 'bush') return [];
  if (w.kind === 'green' && near(w.from, 20522) && w.leaf === 'dense') return [{ ...w, from: 20525, lat: [13.8, 17], h: 2.2 }];
  if (w.kind === 'trees' && near(w.from, 20516) && near(w.to, 20540)) return [{ ...w, from: 20527, lat: 17 }];
  // 5.35~5.55km 의 두 번째 아스팔트와 풀 띠, 5.65~5.89km 오른쪽의 겹친 포장
  if (w.kind === 'pave' && w.mat === 'asphalt' && ((near(w.from, 5353.2) && w.lat[0] === -5) || (near(w.from, 5651.2) && w.lat[1] === 4.9))) return [];
  if (w.kind === 'green' && near(w.from, 5353.2) && (w.leaf === 'clipped' || w.lat[0] === -6.6)) return [];
  // 5.71~5.753km 왼쪽 흙마당은 길가 나무 줄 뒤에서 시작한다
  if (w.kind === 'pave' && near(w.from, 5709.2) && w.mat === 'concrete' && w.lat[0] === -15) return [{ ...w, lat: [-22, -9.4], mat: 'dirt' }];
  if (w.kind === 'trees' && w.species === 'sapling' && near(w.from, 5728.2)) return [];
  // 13.18~13.58km: 바위 절벽은 49번 자료(13.385km)에서 시작하는 토막뿐이다
  if (w.kind === 'cliff' && near(w.from, 13184) && near(w.to, 13577)) return [{ ...w, from: 13386, to: 13460, h: [3, 6.5, 7.8, 7, 3.4] }];
  if (near(w.from, 13180) && near(w.to, 13580) && w.kind === 'green') return w.lat[0] < 0 ? [{ ...w, from: 13386, to: 13462 }] : [{ ...w, to: 13292, h: 1 }, { ...w, from: 13388 }];
  if (w.kind === 'trees' && near(w.from, 13182) && near(w.to, 13580)) return [{ ...w, from: 13392 }];
  if (w.kind === 'trees' && near(w.from, 13184) && near(w.to, 13578)) return [];
  // 17.7km 뒤 왼쪽은 잔디가 아니라 숲이다
  if (w.kind === 'green' && w.leaf === 'sward' && near(w.from, 17557) && near(w.to, 17792)) return [{ ...w, to: 17700 }];
  // 19.773~19.793km 오른쪽 그늘막 자리를 비운다(19.771, 19.797km 의 나무는 참고 자료에 있다)
  if (near(w.to, 19892) && w.from > 19266 && w.from < 19400) { if (w.kind === 'green' && w.lat[0] > 4 && w.lat[0] < 5) return [{ ...w, to: 19772 }, { ...w, from: 19793 }]; if (w.kind === 'trees' && near(w.lat, 5)) return [{ ...w, to: 19772 }, { ...w, from: 19797 }]; }
  // 19.24~19.283km 쉼터 자리를 비운다
  if (near(w.from, 19242.7) && near(w.to, 19263.2) && (w.kind === 'green' || w.kind === 'trees')) return [];
  if (w.kind === 'trees' && near(w.from, 19244.7) && near(w.to, 19262.2)) return [];
  if (w.kind === 'green' && near(w.from, 19267) && near(w.to, 19892) && w.lat[1] <= -2.9) return [{ ...w, from: 19284 }];
  if (w.kind === 'trees' && w.lat < 0 && w.from > 19266 && w.from < 19280 && near(w.to, 19892)) return [{ ...w, from: 19286 }];
  if (w.kind === 'trees' && near(w.from, 19268) && near(w.to, 19340)) return [{ ...w, from: 19285 }];
  // 1.37~1.75km 벽 앞의 덤불은 벽에 붙어 자란다(7번 자료). 옆길이 놓인 벽 위는 비운다
  if (w.kind === 'green' && w.leaf === 'dense' && near(w.from, 1370.8)) return [{ ...w, to: 1610, lat: [-4.3, -3] }, { ...w, from: 1610, lat: [-5, -3] }];
  // 0.98~1.37km 벽 앞의 풀도 벽까지만
  if (w.kind === 'green' && w.leaf === 'sward' && near(w.from, 980.8) && w.lat[0] === -5.7) return [{ ...w, to: 1050 }, { ...w, from: 1050, to: 1130, lat: [-6, -2.3] }, { ...w, from: 1130, lat: [-4.6, -2.3] }];
  // 4.43~4.56km 오른쪽 덤불 자리는 다산로를 받친 옹벽 위의 좁은 턱이다
  if (w.kind === 'green' && w.leaf === 'creeper' && near(w.from, 4431.2) && w.lat[0] === 4) return [];
  // 12.48~12.51km 왼쪽: 철길 철망까지 낮은 풀이다. 덤불은 그 뒤에서 시작한다(2015-07)
  if (w.kind === 'green' && w.leaf === 'creeper' && near(w.from, 12482) && w.lat[0] === -6) return [{ ...w, to: 12508, h: 0.3, leaf: 'rank' }, { ...w, from: 12508 }];
  // 17.47~17.55km 오른쪽은 난간도 덤불도 없는 마른 풀이다(2015-07)
  if (w.kind === 'green' && w.leaf === 'kudzu' && near(w.from, 17322)) return [{ ...w, to: 17462 }, { ...w, from: 17558 }, { ...w, from: 17462, to: 17558, h: 0.3, leaf: 'rank' }];
  // 17.06~17.17km: 최근 참고 자료의 줄나무는 오른쪽에만 있다. 자리는 아래 wayside 에 하나씩 적는다. 17.08km 부터 오른쪽 덤불 자리는 맨흙 터다
  if (w.kind === 'trees' && w.species === 'cherry-tree' && w.from > 17060 && near(w.to, 17168)) return [];
  if (w.kind === 'green' && w.leaf === 'thicket' && near(w.from, 17060) && near(w.to, 17312)) return [{ ...w, from: 17182, lat: [2.6, 4.6], h: 0.4, leaf: 'rank' }, { ...w, to: 17078 }];
  if (w.kind === 'green' && w.leaf === 'rank' && near(w.from, 16998) && near(w.to, 17312)) return [{ ...w, to: 17150 }, { ...w, from: 17178, lat: [-4.4, -2.4], h: 0.5 }];
  // 24.24~24.55km 왼쪽: 돌벽이 대신한다
  if (near(w.from, 24237) && w.kind === 'pave' && w.mat === 'concrete' && w.lat[0] < 0) return [{ ...w, to: 24309 }];
  if (near(w.from, 24237) && w.kind === 'green' && w.lat[1] < 0) return [{ ...w, to: 24284, lat: [-6, -2.8] }];
  // 39.13~39.147km 왼쪽 옆길 어귀에는 나무가 없다
  if (w.kind === 'trees' && near(w.from, 39080) && near(w.to, 39480)) return [{ ...w, to: 39127 }, { ...w, from: 39149 }];
  if (w.kind === 'green' && near(w.from, 39146) && near(w.to, 39480)) return [{ ...w, from: 39150 }];
  // 67.45km 오른쪽 어린나무의 버팀목이 포장을 밟는다
  if (w.kind === 'trees' && near(w.from, 67454.5) && w.lat > 20 && w.lat < 21.5) return [{ ...w, stake: false }];
  // 강천보 인증센터: 부스와 안내판 앞을 가리던 어린나무는 참고 자료(2015년 8월)대로 쉼터와 안내판 뒤로 물린다
  if (w.kind === 'trees' && near(w.from, 67455.2) && w.lat > 2 && w.lat < 2.6) return [{ ...w, lat: 7.4 }];
  if (w.kind === 'trees' && near(w.from, 67461.5) && w.lat < -6 && w.lat > -7) return [{ ...w, lat: -10.4 }];
  if (w.kind === 'trees' && near(w.from, 67469.8) && w.lat < -4 && w.lat > -5.5) return [{ ...w, lat: -8.6 }];
  return [w];
}
function build(w: WorkDef): WorkDef[] {
  // 20.89~21.05km: 넓은 포장에 맞춰 왼쪽 파란 줄은 포장 끝으로, 전봇대를 감은 덩굴은 전봇대(way76)와 같이 1m 밖으로
  if (w.type === 'stripe' && near(w.from, 20682) && w.lat < 0) return [{ ...w, to: 20890 }, { ...w, from: 20890, lat: -1.38 }];
  if (w.type === 'drape' && near(w.from, 20682) && near(w.to, 20897)) return [{ ...w, to: WIDE209 }];
  if (w.type === 'ivy' && near(w.from, 21013) && w.lat === 3.9) return [{ ...w, lat: 4.9 }];
  // 4.27~4.43km 왼쪽 낙엽: 성기게 얹은 판이 굽은 땅에서 한 뼘 뜨던 것을, 땅을 촘촘히 따르는 판으로
  if (w.type === 'litter' && near(w.from, 4062) && near(w.to, 4431.2)) return [{ ...w, to: 4262 }, { ...w, from: 4262, lat: [-3.05, -1.95], solid: true, leafy: true }];
  // 0.98~1.74km 옹벽은 포장 끝에서 약 3m 떨어져 있다(6번, 7번 자료)
  if (w.type === 'low-wall' && w.lat === -6 && w.from > 980 && w.to < 1741) return Array.from({ length: 5 }, (_, i) => { const a = w.from + (i * (w.to - w.from)) / 5, b = w.from + ((i + 1) * (w.to - w.from)) / 5; const m = (a + b) / 2; return { ...w, from: a, to: b, lat: +wall10(m).toFixed(2), /* 첫머리는 흙 비탈에 묻혀 낮다 */ h: +(w.h * Math.min(1, 0.34 + Math.max(0, m - 1036) / 45)).toFixed(2) }; }).filter((q) => q.from > 1036);
  if (w.type === 'litter' && near(w.from, 5353.2)) return [];
  if (w.type === 'litter' && near(w.from, 17000) && near(w.to, 17312)) return [{ ...w, to: 17066 }];
  if (w.type === 'low-wall' && near(w.from, 24237) && w.lat < 0) return [{ ...w, to: 24309 }];
  // 벽 위 옆길이 땅 높이로 내려오는 끝에서는 벽도 낮아진다
  if (w.type === 'lamp' && w.lat === -7.5 && w.from > 24340 && w.from < 24500) return [{ ...w, lat: w.from < 24370 ? -9.8 : w.from < 24400 ? -12.4 : w.from < 24440 ? -15 : -7.9 }];
  // 46.5km 왼쪽 흰 난간은 물길을 건너는 자리에만 있다
  if (w.type === 'east' && w.look === 'deckrail' && near(w.from, 46500.8) && w.lat < -9) return [{ ...w, from: 46512, to: 46552 }];
  return [w];
}
/** 큰길 옹벽은 1.036km 에서 시작해 1.16km 까지 비스듬히 다가온다. 그 앞 왼쪽은 풀 비탈과 맨흙 터다 */
const wall10 = (s: number) => { const near = -6 - shifted(s) / 2; for (const [a, x, b, y] of [[1036, -11.5, 1060, -10.4], [1060, -10.4, 1110, -7.6], [1110, -7.6, 1160, -4.6]]) if (s < b) return Math.min(near, x + ((y - x) * (Math.max(s, a) - a)) / (b - a)); return near; };
const WALL_S = Array.from({ length: 30 }, (_, i) => 1036 + i * 24.4);
/** 급히 꺾이는 두 곳은 포장과 줄을 곡선으로 잇고, 2.0~2.336km 는 줄을 따로 긋는 외줄 차로다 */
/** 최근 참고 자료에서 붉게 칠한 포장 */
const RED: [number, number][] = [[17263, 17387]];
const rounded = (paths?: PathDef[]) => paths?.flatMap((p): PathDef[] => (near(p.from, 1886.5) && near(p.to, 2000.8) ? [{ ...p, to: 1956 }, { ...p, from: 1956, round: true, cut: undefined }] : near(p.from, 2000.8) && near(p.to, 2335.8) ? [{ ...p, to: 2064, tone: 'grey', l: -1.5, r: 1.3, round: true }, { ...p, from: 2064, tone: 'grey', l: -1.3, r: 1.3 }] : near(p.from, 2335.8) && near(p.to, 2508.1) ? [{ ...p, cut: '합류하는 줄은 forkLines 가 따로 긋는다' }] : p.from < 17120 && p.to > 17212 ? [{ ...p, to: 17132 }, { ...p, from: 17132, to: 17208, round: true, cut: undefined }, { ...p, from: 17208, cut: undefined }] : [p])).flatMap((p) => RED.reduce<PathDef[]>((l, [a, b]) => l.flatMap((q) => { const u = Math.max(a, q.from), v = Math.min(b, q.to); return v - u < 1 ? [q] : [...(u > q.from ? [{ ...q, to: u }] : []), { ...q, from: u, to: v, tone: 'red' as const }, ...(v < q.to ? [{ ...q, from: v }] : [])]; }), [p]));
export const look48 = (d: SectionDef): SectionDef => ({
  ...d,
  // 17.316~17.39km 는 지도에 다리지만 사진(2015-07)과 참고 자료에서는 흙 위의 길이다
  nudge: [...(d.nudge ?? []), ...SHIFT, { land: 17310, to: 17394 }],
  deckPaint: [...(d.deckPaint ?? []), { from: 1940, to: 2150, color: '#2b2927' }], slantPiers: [...(d.slantPiers ?? []), [1940, 2150]],
  // 5.34~5.75km 는 앞 구간과 같은 길이다: 노란 가운데 줄 오른쪽에 흰 줄과 보행로(2015-07). 5.46~5.48km 가게 천막에 닿지 않게 오른쪽을 0.3m 좁힌다. 그 뒤의 오른쪽 길은 참고 자료에서 3m 폭이다
  paths: rounded(d.paths)?.map((p): PathDef => (near(p.from, 19241.2) ? { ...p, tone: 'grey', mid: 1.45, midOut: 60 /* 빨리 감아도 자전거가 줄을 따라 포장 안에서 돌아오게 한다 */ } : near(p.from, 5341.2) ? { ...p, tone: 'rail', l: -1.72, r: 2.9, lane: undefined, laneR: undefined } : near(p.from, 5758.6) ? { ...p, r: 3 } : p)).flatMap((p): PathDef[] => (near(p.from, 20672) && near(p.to, 21048) ? [{ ...p, to: 20890 }, { ...p, from: 20890, l: -1.5, r: 4, lane: undefined, laneR: undefined }] : [p])),
  fences: { ...d.fences, known: (d.fences?.known ?? []).flatMap((f) => (near(f.from, 20682) && near(f.to, 20897) && f.side === 1 ? [{ ...f, to: WIDE209 }] : near(f.from, 17322) && f.side === 1 ? [{ ...f, to: 17462 }, { ...f, from: 17558 }] : near(f.from, 19267) && f.side === -1 ? [{ ...f, from: 19283 }] : [f])).flatMap((f) => (near(f.from, 19267) && f.side === 1 ? [{ ...f, to: 19773 }, { ...f, from: 19793 }] : [f])).concat([{ from: 1690.8, to: 1806, side: 1, style: 'timber' }, { from: 13184, to: 13382, side: -1, style: 'panel' }, { from: 13466, to: 13562, side: -1, style: 'mesh', lat: -2.7 }, { from: 15690, to: 15872, side: -1, style: 'panel' }, { from: 17492, to: 17546, side: 1, style: 'mesh', lat: 8.5, h: 2 }, { from: 5341.2, to: 5452, side: 1, style: 'rail' }, { from: 5488, to: 5650, side: 1, style: 'rail' }, { from: 5496, to: 5551.2, side: -1, style: 'rail' }]) } as SectionDef['fences'],
  // 다리와 앞 찻길에 닿지 않아 풀이 비치던 양 끝(1.22km, 1.615km)을 잇는다. 앞쪽은 이름을 같게 하면 앞 찻길이 그만큼 더 잘려 이름 없는 토막으로 둔다
  dual: [...(d.dual ?? []), { k: 'dual_s', n: '경강로', p: [...map.dual, -5104.4, -460.6, -5097.4, -455.4] }, { k: 'dual_s', n: '', p: [-5449.7, -677.8, -5433.2, -670.2] }, /* 먼 쪽 상판은 8m 뒤에서 시작한다 */ { k: 'primary', n: '', p: [-5099, -462, -5086.6, -452.7] }],
  dropRoads: [...(d.dropRoads ?? []), /* 큰길로 오르는 갈래 밑의 짧은 길은 최근 참고 자료에 없다 */ { from: 955, to: 1045, lat: [-24, -6], names: [''] }, { from: 1383, to: 1802, lat: [-14, -3], names: [''] },
    // 2.27~4.56km 다산로의 선을 참고 자료에 맞춘다
    { from: 2272, to: 4556, lat: [0, 40], names: ['다산로'], move: map.move as [number, number][] },
    // 13.9~14.1km 경강로의 선, 5.92~6.04km 옆길(아래에 참고 자료대로 다시 깐다)
    { from: 13890, to: 14098, lat: [8, 34], names: ['경강로'], move: [[13886, 0], [13920, 0.3], [13960, 0], [13985, 1.5], [14005, 2.3], [14040, 1], [14065, -0.8], [14090, -0.8], [14102, 0]] }, { from: 5925, to: 6034, lat: [9, 24], names: [''] }],
  // 다산로에는 가드레일이 없고 돌담과 옹벽뿐이다(2025-11 참고 자료)
  noGuard: [...(d.noGuard ?? []), [2280, 4600], [13880, 14098]],
  roadLevels: [...(d.roadLevels ?? []), map.hwy, map.dasan],
  // 첫 판: 0.98~1.04km 왼쪽. 큰길로 오르는 갈래의 끝은 흰 담이 아니라 흙과 풀로 덮인 비탈이다. 위의 콘크리트 턱만 남긴다(2026-06 참고 자료). 비탈의 기울기는 어림
  tilts: [...(d.tilts ?? []), { p: [-5665.8, -744.3, -5650.9, -737.8, -5634.9, -730.6, -5631.2, -738.8, -5647.2, -746.0, -5662.3, -752.5], c: [-5664, -748.5, 24.0, -5649, -742, 23.4, -5633, -734.8, 22.6], fade: 9 }, map.bayTilt, map.yard190, ...(map.under26 as unknown as NonNullable<SectionDef['tilts']>), map.hwyTilt, map.laneTilt, map.farmSoft, map.farmTilt, map.yard, map.foreTilt, ...map.bank, map.dasanLow, map.dasanSoft, map.dasanTilt], // 44.55km 남쪽 건물의 마당은 namhangang-38-46.ts 가 고른다
  // 24.3~24.55km: 돌벽 밑의 농로가 자전거길 높이로 끌려 올라오지 않게 평평한 길섶을 벽 앞까지로 줄인다
  relief: [...(d.relief ?? []), { from: 24312, to: 24541, lat: [-12, -3], dy: 0, flat: 2.6, ramp: 3 }],
  // 13.4~15.9km 용담대교: 경강로보다 3m 남짓 높은 짙은 강판 거더(2026-09 참고 자료. 높이는 카메라 높이를 자로 삼은 어림)
  bridges: [...(d.bridges ?? []), { n: '용담대교', h: 15.6, look: 'girder', tint: '#74756f', bare: true, posts: { at: [], r: 2.1, head: 'tee' } }], steelDecks: [...(d.steelDecks ?? []), '용담대교'],
  surfaces: [...(d.surfaces ?? []), { from: 2022.5, to: 2050, kind: 'wood', color: '#9a9084' }, { from: 17042, to: 17067, kind: 'wood', color: '#8a6a55' }],
  bridgeStyles: [...d.bridgeStyles, { from: 2004, to: 2064, style: 'girder', rail: 'none' }, { from: 2580, to: 2600, style: 'girder', rail: 'none' }, { from: 17036, to: 17072, style: 'girder', rail: 'none', lip: 0.16 }],
  noThicket: [...(d.noThicket ?? []), [16440, 16530]],
  // 1.0~1.74km: 옹벽 뒤 큰길의 높은 땅이 벽에서 1.4m 뒤라, 2.5m 칸의 땅 그물이 벽 앞으로 뿔처럼 비어져 나온다. 벽 뒤 3m 까지는 땅 그물만 낮춘다(위는 벽 위의 덮개 판이 덮는다)
  yards: [...(d.yards ?? []), { from: 19246, to: 19283, poly: [[19247, -1.8], [19282, -1.8], [19282, -10], [19247, -10]], dy: 0 }, { from: 986, to: 1036, poly: [[988, -4.6], [1034, -5.6], [1034, -9.4], [988, -10.4]], dy: 1.1 }, { from: 16136, to: 16145, poly: [], dy: 0, sunk: [[16136, 2.4], [16145, 2.4], [16145, 4.4], [16136, 4.4]] }, { from: 1036, to: 1744, poly: [], dy: 0, sunk: [...WALL_S.map((s): [number, number] => [s, -3]), ...[...WALL_S].reverse().map((s): [number, number] => [s, +(wall10(s) - 3).toFixed(2)])] }],
  wayside: [...(d.wayside ?? []).flatMap(plant), ...wayside],
  works: [...(d.works ?? []).flatMap(build), ...works],
});
