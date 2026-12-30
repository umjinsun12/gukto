import { TURN_DECKS, TURN_PATHS2, TURN_RAILS, TURN_WAYSIDE } from './bukhangang.turns';
import type { FenceDef, WaysideDef } from './types';
import type { MidPath } from './bukhangang.mid';
import type { LineWork, RailWork } from './bukhangang.works';

/** 북한강 30.45~41.63km(105~143번). 거리는 밝은광장에서 잰 m, 옆 거리는 진행 방향 오른쪽이 +.
 *  길 폭과 줄, 난간, 담, 가로등 자리는 참고 자료 화소에서 카메라 높이 1.85m(138~140번은 2.45m)로 재었다(가까운 것 0.2m, 20m 밖은 1~2m 어림).
 *  지점 사이가 약 290m 라 같은 모습이 이어지는 범위의 양 끝은 이웃 지점까지의 가운데로 어림했다.
 *  121·122번 왼쪽 가림벽은 참고 자료에서 지워져 있어 모양을 몰라 두지 않았다. 세워 둔 차와 쌓아 둔 짐도 두지 않았다 */
const line = (from: number, to: number, lat: number, w: number, color: LineWork['color']): LineWork => ({ from, to, lat, w, color });
const dots = (from: number, to: number, lat: number, on: number, off: number, color: LineWork['color'] = 'white', w = 0.12): LineWork => ({ ...line(from, to, lat, w, color), dash: [on, off] });
/** 옛 경춘선 자리의 단면: 노란 가운데 줄과 흰 줄 셋. 오른쪽 한 칸은 보행로 */
const rail = (from: number, to: number, seen: number[], deck: MidPath['deck'] = 'tar'): MidPath => ({ from, to, l: -1.5, r: 2.95, deck, seen, lines: [line(from, to, -1.38, 0.12, 'white'), line(from, to, 0, 0.13, 'yellow'), line(from, to, 1.45, 0.13, 'white'), line(from, to, 2.8, 0.12, 'white')] });
/** 가평제방길(39.99~40.57km)의 노란 가운데 줄과 양쪽 흰 줄. 참고 자료를 노선 따라 펴서 쟀다.
 *  40.24km 뒤의 오른쪽 줄은 잰 자리(-2.6~+0.2m)보다 최대 1.8m 왼쪽에 두었다. 노선이 턱 위에 걸려 옮길 수 없어서다 */
const LEVEE = {
  mid: [[39990, -2.6], [40090, -4.3], [40125, -3.2], [40165, -0.8], [40182, -1.2], [40200, -1.9], [40240, -4.3], [40280, -4.9], [40330, -4.6], [40385, -4.8], [40430, -6], [40480, -5.2], [40505, -5.3], [40520, -4.9], [40568, -4.8]],
  left: [[39990, -5.4], [40040, -6], [40090, -7.2], [40125, -6.4], [40165, -4.4], [40190, -4.6], [40200, -5.2], [40240, -7.3], [40290, -8], [40330, -7.7], [40385, -7.9], [40430, -9.2], [40480, -8.4], [40505, -8.6], [40520, -8.1], [40568, -7.9]],
  right: [[39990, 0.6], [40000, 1.6], [40020, 1], [40060, 0], [40090, -1], [40125, -0.2], [40150, 2.6], [40165, 3], [40185, 2.4], [40200, 1], [40224, 0.2], [40240, -1.5], [40290, -1.8], [40330, -1.65], [40385, -1.7], [40435, -2.6], [40470, -2], [40505, -2], [40520, -1.7], [40568, -1.7]],
} satisfies Record<string, [number, number][]>;
const shift = (q: [number, number][], d: number): [number, number][] => q.map(([s, l]) => [s, l + d]);
const levee = (from: number, to: number): LineWork[] => ([['yellow', LEVEE.mid], ['white', LEVEE.left], ['white', LEVEE.right]] as const).map(([color, bend]) => ({ ...line(from, to, 0, 0.13, color), bend }));
const on = (q: [number, number][], s: number) => { const i = Math.max(1, q.findIndex((p) => p[0] >= s)), [a, u] = q[i - 1], [b, v] = q[i]; return u + ((v - u) * (s - a)) / (b - a); };
/** 건널목의 흰 막대 */
const zebra = (from: number, to: number): LineWork[] => { const a = on(LEVEE.left, from) + 0.5, b = on(LEVEE.right, from) - 0.4, n = Math.round((b - a) / 0.95); return Array.from({ length: n + 1 }, (_, i) => line(from, to, a + ((b - a) * i) / n, 0.45, 'white')); };
export const UP_PATHS: MidPath[] = [
  { from: 30446, to: 30736, l: -1.25, r: 1.25, deck: 'putty', seen: [105], lines: [dots(30446, 30736, 1.08, 1.4, 0.7, 'sky', 0.1)] },
  { from: 30736, to: 31020, l: -1.5, r: 1.45, deck: 'putty', seen: [106], lines: [line(30736, 30940, -1.35, 0.1, 'sky'), /* 2026년 8월 참고 자료(31.0km): 바랜 하늘색 점선이 길 가운데에 있다 */ dots(30940, 31020, 0, 1.6, 1.4, 'sky', 0.09)] },
  { from: 31020, to: 31305, l: -2.1, r: 2.3, deck: 'putty', seen: [107], lines: [dots(31020, 31305, 0, 1.6, 1.4, 'sky'), line(31020, 31305, 2.15, 0.12, 'white')] },
  /* 31.31~31.39km: 가게 앞은 줄이 없는 회색 바닥이다 */ { from: 31305, to: 31386, l: -2.6, r: 1.6, deck: 'ashen', seen: [108], lines: [line(31305, 31386, -2.45, 0.1, 'white')] }, rail(31386, 32169, [108, 109, 110]),
  { from: 32169, to: 32294, l: -1.6, r: 2.3, deck: 'ash', seen: [111], lines: [line(32169, 32290, -1.15, 0.12, 'sky'), dots(32169, 32290, 1.9, 1.4, 0.5, 'sky')] },
  // 자전거길은 찻길 다리가 아니라 그 옆의 좁은 보행 다리로 건넌다
  { from: 32294, to: 32337, l: -1, r: 1, deck: 'oxide', seen: [] },
  { from: 32337, to: 32424, l: -1.6, r: 2.3, deck: 'ash', seen: [], lines: [line(32341, 32424, -1.15, 0.12, 'sky'), dots(32341, 32424, 1.9, 1.4, 0.5, 'sky')] },
  { from: 32424, to: 32714, l: -2.0, r: 1.6, deck: 'ash', seen: [112], lines: [line(32424, 32714, 1.48, 0.1, 'sky')] },
  { from: 32714, to: 32890, l: -1.5, r: 1.25, deck: 'ash', seen: [113], lines: [dots(32714, 32890, 1.1, 0.8, 0.7, 'sky', 0.1)] }, /* 참고 자료의 나무 사이(32.94~32.96km)와 33.0km 참고 자료에 노란 줄과 흰 줄이 보인다 */ rail(32890, 33004, []),
  rail(33004, 33329, [114]), rail(33329, 33492, [115], 'clay'),
  // 33.5km: 다리를 건너면 왼쪽 샛길과 만나는 넓은 붉은 포장. 노란 줄은 갈림에서 끊긴다(참고 자료). 끝은 사진이 비는 33.504~33.524km 사이로 어림
  { ...rail(33492, 33518, [], 'clay'), flatL: 9.5, lines: [line(33508, 33518, -1.38, 0.12, 'white'), dots(33494, 33518, 0, 1.4, 1.6, 'yellow', 0.13), line(33492, 33518, 1.45, 0.13, 'white'), line(33492, 33518, 2.8, 0.12, 'white')] }, rail(33518, 34205, [116, 117]),
];
/** 38.13~38.18km 붉은 가로 띠: 약 4m 간격으로 포장 폭 전체(참고 자료에서 잰 자리, 1m 안팎 어림) */
const RED_BARS = [38131, 38136.5, 38143, 38148.4, 38152.3, 38156.2, 38160.2, 38164.2, 38168.1, 38172.1, 38176.3];
export const UP_PATHS2: MidPath[] = [
  ((q: MidPath): MidPath => ({ ...q, lines: [...(q.lines ?? []), ...RED_BARS.map((s) => line(s - 0.5, s + 0.5, 0.72, 4.2, 'red'))] }))(rail(34652, 38222, [120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131])),
  { from: 38222, to: 38520, l: -3.1, r: 2.5, deck: 'putty', seen: [132] }, { from: 38520, to: 38800, l: -3.1, r: 2.6, deck: 'putty', seen: [133], lines: [line(38520, 38800, 2.44, 0.1, 'white')] },
  { from: 38800, to: 39090, l: -1.95, r: 1.75, deck: 'putty', seen: [134], lines: [line(38800, 39090, -1.72, 0.11, 'sky'), line(38800, 39090, 1.52, 0.11, 'sky')] }, { from: 39090, to: 39384, l: -2.5, r: 2.4, deck: 'putty', seen: [135] },
  { from: 39384, to: 39674, l: -2.2, r: 1.15, deck: 'putty', seen: [136] }, { from: 39674, to: 39990, l: -2.2, r: 1.75, deck: 'ash', seen: [137] },
  // 138·139번: 가평제방길 찻길. 노란 줄이 노선 왼쪽 0.9m 에 있다
  { from: 39990, to: 40236, l: -4.4, r: 3.1, flatL: 12, deck: 'ash', seen: [138], lines: [...levee(39990, 40236), ...zebra(40165.5, 40171.5)] },
  // 40.24km 부터 노선은 턱 너머의 자전거길을 달린다. 2015년 참고 자료의 파란 줄과 주황 봉은 2026년 8월 참고 자료(40.24·40.33·40.41·40.44km)에 없어 넣지 않았다
  { from: 40236, to: 40570, l: -1, r: 3.1, flatL: 13, deck: 'ash', seen: [139], lines: [...levee(40236, 40568), ...zebra(40454.5, 40460), ...zebra(40560.5, 40565)] },
  { from: 40570, to: 40584, l: -4.4, r: 3.1, flatL: 9, deck: 'ash', seen: [] }, { from: 40584, to: 40594, l: -1.3, r: 1.3, flatL: 14, deck: 'ash', seen: [] }, { from: 40594, to: 40612, l: -1.5, r: 1.5, flatL: 14, deck: 'coral', seen: [] }, { from: 40612, to: 40626, l: -1.3, r: 1.3, flatL: 14, deck: 'ash', seen: [] }, // 원형 교차로 동쪽의 모퉁이 보도와 붉은 건널목
  { from: 40626, to: 40848, l: -4.3, r: 2.15, flatL: 10, deck: 'ash', seen: [140], lines: [line(40630, 40848, -0.9, 0.13, 'yellow'), line(40630, 40848, -4.0, 0.13, 'white'), line(40630, 40848, 1.6, 0.13, 'white')] },
  ...TURN_PATHS2,
];
export const UP_PATHS3: MidPath[] = [{ from: 41593, to: 41628, l: -1.7, r: 1.1, deck: 'cream', seen: [143] }];

type W = WaysideDef;
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<W, { kind: 'green' }>['leaf']): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Extract<W, { kind: 'trees' }>['species'], more: Partial<Extract<W, { kind: 'trees' }>> = {}): W => ({ kind: 'trees', from, to, lat, gap, size, species, ...more });
const one = (s: number, lat: number, size: number, species: Extract<W, { kind: 'trees' }>['species'], more: Partial<Extract<W, { kind: 'trees' }>> = {}): W => trees(s, s + 1, lat, 50, size, species, more);
const crop = (from: number, to: number, a: number, b: number, look: 'rice' | 'soy'): W => ({ kind: 'crop', from, to, lat: [a, b], look, ...(look === 'rice' ? { tone: [1.35, 1.25, 1] as [number, number, number] } : {}) });
/** 저절로 나는 억새와 숲 나무를 두지 않는 양쪽 띠 */
const bare = (from: number, to: number, a: number, b: number, c: number, d: number): W[] => [{ kind: 'mown', from, to, lat: [a, b] }, { kind: 'mown', from, to, lat: [c, d] }];
export const UP_WAYSIDE: W[] = [
  ...TURN_WAYSIDE, /* 40.2km 오른쪽 난간 밖의 나무 줄: 2026년 8월 참고 자료. 종류와 키는 어림 */ trees(40204, 40227, 5.8, 5.4, 5.5, 'cherry-tree'), trees(40235, 40258, 5.8, 5.4, 5.5, 'cherry-tree'),
  // 105번: 왼쪽 낮은 철망 너머의 벚나무 줄, 오른쪽 논
  ...bare(30446, 30736, -16, -1.3, 1.3, 40), trees(30578, 30736, -3.4, 5.2, 8, 'cherry-tree'), trees(30582, 30736, -7.4, 9.4, 6.5, 'spread-tree'), /* 30.5km(2026년 8월 참고 자료): 왼쪽은 새로 깐 흙 바닥과 가드레일, 오른쪽은 덩굴 덮인 밭 울타리 */ green(30446, 30545, -11, -6.2, 0.7, 'weedy'), green(30446, 30545, 1.9, 3.1, 1.15, 'kudzu'), one(30512, 3.6, 3.6, 'spread-tree'), green(30545, 30736, -5, -1.7, 1.0, 'kudzu'), green(30545, 30736, -9, -5, 0.5, 'weedy'), green(30446, 30736, 1.3, 2.1, 0.35, 'weedy'), crop(30462, 30534, 6, 28, 'rice'), crop(30546, 30607, 2.1, 14, 'rice'), crop(30677, 30726, 2.6, 36, 'rice'),
  // 106번: 왼쪽 철망과 칡, 우거진 나무. 오른쪽 흙마당, 덩굴 감긴 나무, 그 너머 밭
  ...bare(30736, 31020, -14, -1.6, 1.5, 34), green(30736, 31020, -4.6, -1.75, 1.0, 'kudzu'), green(30736, 31020, -7.5, -4.4, 1.7, 'thicket'), trees(30738, 31020, -5.6, 8.4, 7.5, 'spread-tree'), trees(30741, 31020, -10, 13, 9, 'broad-tree'),
  one(30891.4, 2.6, 5.4, 'broad-tree'), green(30889.6, 30893.4, 1.7, 3.6, 2.2, 'kudzu'), green(30893, 30972, 1.6, 4, 0.4, 'weedy'), green(30893, 30897.5, 8, 14, 0.95, 'clipped'), green(30736, 30856, 1.6, 6, 0.35, 'weedy'), green(30897, 30972, 4, 15, 0.35, 'weedy'), /* 31.0km: 길가의 어린 나무 줄과 그 밑의 맨흙(2026년 8월 참고 자료) */ ...[[30976, 3.6, 5.8], [30983, 3.6, 6.2], [31001, 3.5, 6], [31007, 3.8, 6.6], [31013.5, 3.6, 5.8], [31020, 3.8, 6.4], [31027, 3.8, 5.6]].map(([s, l, h]) => one(s, l, h, 'spread-tree')), green(30898, 30901, 16, 20, 1.1, 'thicket'),
  // 107번: 왼쪽 철망 너머 벚나무 줄과 풀밭, 오른쪽 논과 비닐하우스
  ...bare(31020, 31305, -26, -2.15, 2.4, 40), trees(31022, 31386, -3.8, 5.6, 8.5, 'cherry-tree'), trees(31164, 31384, -7.4, 10, 7, 'spread-tree'), green(31020, 31305, -4.6, -2.45, 0.85, 'kudzu'), green(31020, 31305, -11, -4.6, 0.35, 'weedy'), crop(31170, 31225, 2.9, 34, 'rice'), crop(31246, 31282, 3.4, 34, 'rice'), green(31036, 31170, 2.6, 4.6, 0.25, 'weedy'),
  // 108번: 왼쪽 마른 풀 비탈, 오른쪽 초록 기둥 울타리 너머 빈터
  ...bare(31386, 31591, -20, -1.6, 3.1, 34), green(31386, 31591, -5, -1.6, 0.35, 'weedy'), green(31396, 31591, -10, -5, 0.6, 'weedy'), { kind: 'mown', from: 31305, to: 31386, lat: [2.4, 34] }, green(31305, 31591, 3.2, 4.2, 0.2, 'weedy'),
  // 109번: 양쪽 난간 너머의 덤불과 나무
  ...bare(31591, 31826, -14, -1.6, 3.1, 26), green(31591, 31826, -3.6, -1.6, 0.5, 'weedy'), green(31591, 31826, -10, -3.4, 1.1, 'thicket'), one(31742, -7.6, 5, 'spread-tree'), trees(31748, 31816, -9.5, 8, 5, 'spread-tree'), green(31591, 31826, 3.4, 9, 0.9, 'kudzu'), green(31591, 31826, 9, 20, 1.1, 'thicket'),
  // 110번: 왼쪽 칡 비탈과 나무 하나, 오른쪽 자갈 빈터
  ...bare(31826, 32169, -26, -1.6, 3.05, 34), green(31826, 32169, -3.1, -1.55, 0.55, 'kudzu'), green(31826, 32169, -12, -3.1, 0.6, 'kudzu'), green(31826, 32086, -20, -12, 0.7, 'weedy'), one(32040, -13, 7.5, 'broad-tree'), /* 나무 줄은 2015년 참고 자료에 없고 최근 참고 자료에 있다. 키는 어림으로 낮게 두어 뒤의 파란 건물이 보인다 */ trees(31924, 32058, -5.4, 6.4, 2.7, 'spread-tree'), green(31826, 31896, 3, 24, 0.35, 'weedy'), green(32039, 32169, 3, 24, 0.4, 'weedy'), /* 참고 자료: 길가는 풀밭과 나무 줄 */ green(31896, 32039, 3.05, 15, 0.45, 'weedy'), trees(31946, 31962, 4.8, 5.4, 5.2, 'spread-tree'), one(31968, 4.6, 3.4, 'spread-tree'), trees(31979, 31986, 4.6, 5, 5, 'spread-tree'), trees(32016, 32048, 4.6, 5.2, 4.4, 'spread-tree'),
  // 111번: 왼쪽 덩굴이 덮은 철망 너머 개울가의 나무, 오른쪽 붉은 담
  ...bare(32169, 32424, -24, -1.7, 2.4, 24), green(32245, 32297, -4.2, -2.9, 1.25, 'kudzu'), green(32169, 32245, -5, -1.7, 0.45, 'weedy'), green(32169, 32297, -12, -4.4, 0.6, 'weedy'), /* 111번(2015년)의 개울가 큰 나무는 최근 참고 자료에 없어 낮은 덤불만 둔다 */ green(32284, 32297, -26, -14, 0.9, 'thicket'), green(32331, 32424, -5, -1.7, 0.45, 'weedy'), green(32331, 32424, 2.4, 6, 0.35, 'weedy'),
  // 112번: 왼쪽 다듬은 산울타리와 잔디, 오른쪽 큰 나무 줄
  ...bare(32424, 32714, -20, -2.05, 1.65, 18), green(32520, 32620, -4.6, -3.3, 0.85, 'dense'), green(32565, 32620, -13, -4.8, 0.1, 'turf'), green(32424, 32714, -3.1, -2.1, 0.12, 'turf'), green(32424, 32520, -9, -3.1, 0.4, 'weedy'), green(32620, 32714, -9, -3.1, 0.4, 'weedy'), trees(32430, 32714, 3.4, 6.4, 8.5, 'cherry-tree'), trees(32427, 32510, -3.6, 5.6, 7.5, 'cherry-tree'), trees(32632, 32714, -3.6, 5.6, 7.5, 'cherry-tree'), green(32424, 32714, 1.8, 3.4, 0.25, 'weedy'), green(32424, 32714, 4, 8, 0.6, 'weedy'),
  // 113번: 숲 그늘 길
  ...bare(32714, 32890, -12, -1.6, 1.35, 14), ...bare(32890, 33004, -12, -1.6, 3.05, 14), trees(32716, 32948, -3.4, 7.6, 7.5, 'cherry-tree'), green(32714, 33004, -5.4, -1.9, 0.9, 'thicket'), trees(32720, 32888, 3.4, 7.8, 9, 'cherry-tree'), trees(32896, 32948, 5, 7.8, 8, 'cherry-tree'), green(32714, 32886, 1.6, 6, 1.0, 'thicket'), green(32886, 33004, 3.2, 7.5, 1.4, 'thicket'),
  // 114번: 왼쪽 난간 너머 숲, 오른쪽 덤불 비탈과 숲
  ...bare(33004, 33329, -9, -1.6, 3.1, 16), /* 2015년 참고 자료에는 나무가 없지만 최근 참고 자료에는 길 양쪽에 새로 심은 가로수 두 줄(갓 4.5~5m, 간격 5.6m)이 32.95km 부터 이어진다. 종류와 키는 어림. 그 밑은 참고 자료의 덩굴 난간과 덩굴 비탈, 오른쪽 뒤는 빽빽한 숲 */ trees(32952, 33324, -4.0, 5.6, 5, 'cherry-tree'), trees(32954, 33208, 4.8, 5.6, 5, 'cherry-tree'), green(33004, 33329, -3.4, -1.9, 1.15, 'kudzu'), green(33004, 33329, -6, -3.3, 1.0, 'thicket'), green(33004, 33329, 3, 4.6, 0.75, 'kudzu'), green(33004, 33329, 4.2, 6.6, 1.7, 'kudzu'), green(33004, 33208, 6.2, 10, 3, 'thicket'), trees(33006, 33208, 10.5, 5, 9, 'broad-tree'), trees(33008, 33208, 15, 5.5, 11, 'broad-tree'), trees(33212, 33324, 5, 7, 7, 'broad-tree'),
  // 115번 다리 옆 아래
  green(33445, 33482, 4.6, 7, 0.8, 'weedy'), one(33467, -31, 9, 'spire'),
  // 116번: 참고 자료(2015년)의 왼쪽 콩밭은 최근 참고 자료에서 풀밭이고, 길 양쪽에 어린 가로수 두 줄이 새로 섰다(33.52~33.99km, 간격 5.6m). 나무 종류는 앞뒤 가로수를 보고 어린 벚나무로 어림했다. 오른쪽 숲은 33.67~33.84km
  ...bare(33547, 33860, -30, -1.6, 3.05, 40), green(33547, 33860, -3.1, -1.6, 0.35, 'weedy'), green(33547, 33860, -10, -3.1, 0.4, 'weedy'), green(33547, 33670, 3.05, 12, 0.45, 'weedy'), green(33670, 33860, 3.05, 6.6, 0.8, 'weedy'), green(33672, 33842, 7, 10, 2.2, 'thicket'), trees(33674, 33840, 11, 6, 9, 'broad-tree'), trees(33677, 33840, 16.5, 7, 11, 'broad-tree'),
  /* 33.5km 다리 끝 양쪽의 큰 나무. 다리에서 9m 밖에만 설 수 있다 */ ...([[33470, 9.3, 7, 8.5, 'broad-tree'], [33474, 14, 7.5, 9, 'broad-tree'], [33508, -10.5, 6.5, 7, 'spread-tree'], [33510, -15, 8, 7.5, 'spread-tree']] as const).map(([from, lat, gap, size, species]): W => ({ kind: 'trees', from, to: 33524, lat, gap, size, species, beside: true })), trees(33526, 33994, -4.3, 5.6, 5, 'sapling-cherry'), trees(33526, 33966, 5.5, 5.6, 5, 'sapling-cherry'),
  // 117번: 왼쪽 꽃 섞인 풀(참고 자료의 칡 들판은 최근 참고 자료에서 풀밭), 오른쪽 덤불 띠와 그 너머 밭
  ...bare(33860, 34190, -32, -1.6, 3.05, 34), green(33860, 34180, -3.7, -1.65, 0.6, 'weedy'), green(33860, 34180, -3.6, -2, 0.8, 'fleabane'), green(33860, 34180, -9, -4.2, 0.4, 'weedy'), green(33860, 34180, 3.1, 4.8, 0.6, 'weedy'), green(33860, 33965, 4.8, 9, 0.4, 'weedy'), green(34012, 34180, 4.4, 9, 1.8, 'thicket'), trees(34016, 34175, 6.2, 5.6, 6, 'spread-tree'),
  // 120번: 왼쪽 난간 밑의 칡과 낮은 턱, 흙마당. 오른쪽 풀 비탈과 소나무
  ...bare(34652, 35032, -36, -1.6, 3.05, 20), green(34666, 35032, -3.9, -1.6, 0.75, 'kudzu'), green(34666, 35032, -7, -3.9, 0.6, 'kudzu'), green(34666, 35032, 3.05, 7, 0.9, 'weedy'), trees(34896, 34962, 10.4, 5.2, 0.84, 'redpine'), green(34860, 34966, 11, 13, 2.2, 'thicket'), /* 참고 자료: 덩굴 덮인 숲이 길가까지 온다 */ green(34970, 35027, 5, 12, 9.5, 'wildwood'), trees(34666, 34710, 12, 7, 8, 'broad-tree'), trees(34806, 34890, 12, 12, 8, 'broad-tree'),
  // 121·122번: 양쪽 숲(참고 자료에서 왼쪽은 35.09~35.58km). 오른쪽은 35.03~35.08km 흰 지붕과 34.97~35km 텃밭에서 트인다
  ...bare(35032, 35612, -5, -1.6, 3.05, 5), green(35032, 35612, -4.2, -1.6, 0.45, 'weedy'), green(35032, 35088, -10, -4, 0.6, 'kudzu'), green(35090, 35472, -9.5, -4.4, 9, 'wildwood'), green(35472, 35582, -9.5, -4.4, 8, 'wildwood'), green(35582, 35612, -10, -4, 0.6, 'kudzu'), green(35032, 35612, 3.05, 5.4, 0.6, 'weedy'), green(35090, 35186, 13.4, 17, 9, 'wildwood'), green(35186, 35222, 5.4, 14, 0.4, 'weedy'), green(35222, 35612, 5.4, 9.5, 9, 'wildwood'),
  // 123번: 양쪽 난간. 왼쪽 비닐하우스, 오른쪽 어두운 숲
  ...bare(35612, 35875, -34, -1.6, 3.05, 20), green(35612, 35875, -2.4, -1.6, 0.35, 'weedy'), green(35612, 35875, -6.4, -2.7, 0.55, 'weedy'), { kind: 'vinyl', from: 35772, to: 35808, lat: -16.8, n: 1, w: 7, h: 2.9 }, green(35612, 35875, 3.6, 5.6, 0.7, 'thicket'), green(35612, 35686, 5.6, 11, 9, 'wildwood'), green(35734, 35792, 5.6, 11, 9, 'wildwood'), green(35792, 35846, 5.6, 11, 1.6, 'thicket'),
  // 124번: 왼쪽 자갈 앞마당, 오른쪽 난간 너머 칡과 나무
  ...bare(35915, 36192, -40, -1.6, 3.05, 30), green(36100, 36192, -8, -1.6, 0.45, 'weedy'), green(35915, 36015, -8, -1.6, 0.45, 'weedy'), green(35915, 36192, 3.5, 7, 0.9, 'kudzu'), green(35915, 36192, 7, 11, 1.0, 'thicket'), one(36063, 7.4, 4.8, 'broad-tree'),
  // 125번: 왼쪽 풀밭의 버팀목 나무와 찻길가 큰 나무 줄, 오른쪽 덩굴 감긴 난간과 들
  ...bare(36192, 36481, -34, -1.6, 3.05, 34), green(36192, 36481, -9, -1.6, 0.4, 'weedy'), green(36192, 36481, -18, -5, 0.35, 'weedy'), one(36302, -20, 8, 'broad-tree'), one(36315, -20.5, 8, 'broad-tree'), one(36346, -22, 9, 'broad-tree'), green(36192, 36481, 3.2, 4.6, 0.95, 'kudzu'), green(36192, 36481, 4.6, 14, 0.8, 'weedy'), one(36342.5, 6.6, 3.8, 'spread-tree'), one(36362, 8, 4, 'spread-tree'),
  // 126번: 양쪽 난간, 어린 나무
  ...bare(36481, 36771, -20, -1.6, 3.05, 34), green(36481, 36771, -2.6, -1.6, 0.4, 'weedy'), green(36481, 36771, -6, -2.8, 0.5, 'weedy'), one(36638, -4.4, 3.4, 'slim'), one(36660, -4.4, 3.4, 'slim'), green(36481, 36771, 4, 16, 0.6, 'weedy'), one(36633, 5.8, 4.2, 'young-zelkova'), one(36644, 5.4, 3, 'slim'), one(36666, 5.4, 3, 'slim'),
  // 127번: 왼쪽 칡 비탈, 오른쪽 덤불과 나무
  ...bare(36771, 37062, -20, -1.6, 3.05, 34), green(36771, 37062, -9, -1.6, 0.75, 'kudzu'), one(36926, -4.2, 3.6, 'slim'), green(36771, 37062, 3.05, 6, 0.7, 'kudzu'), green(36771, 36992, 6, 16, 1.1, 'thicket'), green(37016, 37062, 6, 13, 1.1, 'thicket'), trees(36924, 36992, 8.5, 7, 4.6, 'spread-tree'), trees(37034, 37062, 8.5, 7, 4.6, 'spread-tree'), /* 37.0km 왼쪽 물가의 떨기나무 */ trees(36988, 37022, -7.5, 5.5, 4.2, 'spread-tree'), trees(36991, 37020, -11.5, 6.5, 4.8, 'broad-tree'),
  // 128번: 왼쪽 콘크리트 담 앞의 노란 꽃 띠, 오른쪽 난간 너머 비닐하우스
  ...bare(37062, 37353, -14, -1.6, 3.05, 34), green(37062, 37353, -5.3, -1.6, 0.4, 'weedy'), green(37150, 37330, -5, -1.75, 0.6, 'gold'), green(37062, 37353, 3.3, 7, 0.45, 'weedy'), one(37216, 7.2, 2.8, 'spread-tree'),
  // 129번: 참고 자료(2015년)의 왼쪽 나무 그늘은 최근 참고 자료에 없다. 풀띠 바로 너머가 경춘로다. 오른쪽 난간 너머 떨기나무와 갈대밭
  ...bare(37353, 37643, -7, -1.6, 3.05, 34), green(37353, 37643, -5.6, -1.6, 0.5, 'weedy'), /* 37.5km 찻길과의 사이: 참고 자료의 나무 줄 */ trees(37476, 37600, -4.3, 6.2, 5.4, 'spread-tree'), green(37476, 37600, -6, -3.2, 1.5, 'thicket'), green(37353, 37643, 3.4, 9, 0.4, 'weedy'), trees(37505, 37528, 6.4, 5, 4.4, 'spread-tree'), green(37504, 37530, 5, 8.4, 1.3, 'thicket'), trees(37615, 37660, 6.2, 8, 4, 'spread-tree'),
  // 130번: 왼쪽 풀 덮인 돌턱, 오른쪽 큰 떨기. 참고 자료의 둥근 나무 둘은 최근 참고 자료에 없다(그 자리가 찻길)
  ...bare(37643, 37932, -7, -1.6, 3.05, 34), green(37643, 37932, -4.5, -1.6, 0.65, 'weedy'), green(37643, 37932, -6.8, -4.5, 0.6, 'weedy'), green(37643, 37932, 3.6, 12, 0.45, 'weedy'), one(37795, 7.8, 5.4, 'spread-tree'), one(37799, 8.6, 5, 'spread-tree'), green(37792, 37802, 4.6, 8.4, 1.5, 'thicket'),
  // 131번: 왼쪽 꽃 섞인 풀과 비탈의 나무 줄, 오른쪽 풀띠와 논
  ...bare(37932, 38186, -11, -1.6, 3.05, 40), green(37932, 38120, -6, -1.6, 0.45, 'weedy'), green(37932, 38120, -5, -2, 0.55, 'fleabane'), /* 131번 왼쪽 큰 가로수: 자리는 참고 자료의 나무, 키는 2015년 참고 자료와 2026년 8월 찻길 참고 자료에서 어림 */ ...([[37909.7, -6, 7.5], [37925.8, -6.2, 8.5], [37966.4, -7.4, 8.5], [37974.8, -7.6, 8], [37984, -7, 6], [37989.4, -6.6, 6], [38033.8, -6.2, 6.5], [38040, -6.3, 6.5], [38057.6, -6.5, 8.5], [38065.4, -7.4, 9], [38074, -8.2, 10], [38089.8, -7.6, 10.5], [38103.3, -8.4, 8.5], [38111, -8.6, 8.5], [38127.8, -9.2, 11], [38131.8, -15, 11], [38131.8, -21, 10], [38135.8, -34.5, 11]] as const).map(([s, l, h]) => one(s, l, h, 'broad-tree')), green(37932, 38186, 3.05, 7, 0.5, 'weedy'), crop(37920, 37982, 7.4, 34, 'rice'),
  // 132번: 왼쪽 가드레일 너머 떨기나무, 오른쪽 논
  ...bare(38243, 38520, -20, -3.15, 2.55, 36), green(38243, 38520, -9, -3.7, 0.6, 'weedy'), trees(38377, 38510, -5.6, 8, 4.8, 'spread-tree'), green(38243, 38520, 2.55, 4.4, 0.4, 'weedy'), crop(38256, 38366, 17, 40, 'rice'), crop(38376, 38467, 4, 23, 'rice'), crop(38484, 38512, 9, 22, 'rice'), one(38370.5, 6, 3.8, 'spread-tree'), one(38374, 8.4, 3.6, 'spread-tree'), green(38368.5, 38375, 4, 9, 1.4, 'thicket'), green(38378, 38381, 2.8, 4.8, 1.9, 'thicket'), green(38243, 38368, 3.4, 20, 0.45, 'weedy'),
  // 133번: 왼쪽 가드레일 너머 풀밭과 떨기, 오른쪽 풀밭
  ...bare(38520, 38800, -36, -3.15, 2.65, 36), green(38520, 38800, -6, -3.7, 0.5, 'weedy'), green(38520, 38800, -30, -6, 0.5, 'weedy'), one(38660.5, -6.2, 3.4, 'spread-tree'), one(38677, -6, 4, 'slim'), trees(38686, 38710, -6, 7, 4, 'spread-tree'), green(38520, 38800, 2.65, 8, 0.4, 'weedy'), green(38600, 38776, 8, 30, 0.35, 'weedy'), one(38676, 10, 4, 'spread-tree'), one(38682, 7.4, 3.4, 'spread-tree'),
  // 134번: 길가의 큰 벚나무와 밭
  ...bare(38892, 39090, -26, -2.6, 2.5, 34), { kind: 'mown', from: 38800, to: 38892, lat: [-26, -2.6] }, green(38800, 39090, -6, -2.7, 0.5, 'weedy'), green(38800, 39090, -22, -6, 0.6, 'weedy'), one(38949.8, -3.7, 8.5, 'cherry-tree'), one(38978, -4.4, 5.5, 'broad-tree'), one(38986, -3.9, 4, 'slim'), one(39000.5, -3.7, 7.5, 'cherry-tree'), trees(39012, 39060, -4.2, 11, 4, 'slim'), one(39031, 3.6, 5, 'spread-tree'), one(39046, 3.4, 4.4, 'spread-tree'), green(38998, 39060, 2.9, 4.6, 0.9, 'thicket'), one(38955, 7.4, 7, 'cherry-tree'), one(38963, 10.6, 6, 'cherry-tree'), green(38800, 39090, 1.85, 5, 0.35, 'weedy'), green(38782, 38892, 7, 24, 9, 'wildwood'), green(38896, 38965, 5, 30, 0.4, 'weedy'), green(39025, 39090, 5, 30, 0.4, 'weedy'),
  // 135번: 양쪽 가드레일 오르막, 왼쪽 갈림길, 오른쪽 흙길과 콩밭
  ...bare(39090, 39384, -30, -2.6, 2.5, 40), green(39090, 39230, -8, -2.6, 0.4, 'weedy'), green(39247, 39288, -4.9, -3, 0.45, 'weedy'), green(39261, 39292, -16, -9.5, 0.7, 'thicket'), green(39090, 39235, 2.5, 6.5, 0.35, 'weedy'), green(39244, 39288, 2.9, 5, 0.5, 'weedy'), crop(39241, 39263, 13, 30, 'soy'), green(39308, 39384, -8, -2.6, 0.5, 'weedy'), green(39308, 39384, 2.5, 8, 0.5, 'weedy'),
{ kind: 'path', mat: 'concrete', w: 2.8, pts: [[39227, -1.5], [39237, -4], [39248, -6.6], [39261, -10.5], [39275, -12], [39286, -12.2]] }, { kind: 'path', mat: 'dirt', w: 3.2, pts: [[39231, 2.4], [39236, 5.6], [39245, 8.4], [39257, 9.6], [39267, 13], [39276, 18], [39283, 26]] }, { kind: 'path', mat: 'dirt', w: 2.6, pts: [[39235, 5], [39236, 14], [39236, 28]] },
  // 136번: 왼쪽 가드레일 밑 칡과 개울, 오른쪽 돌턱 위의 관목
  ...bare(39384, 39674, -34, -2.3, 1.2, 18), /* 39.5km(2026년 8월 참고 자료): 가드레일 밖의 큰 나무와 오른쪽의 우거진 덤불 */ one(39506, -5.6, 11, 'broad-tree'), one(39494, -4.8, 8, 'spread-tree'), one(39474, -4.4, 4.4, 'spread-tree'), one(39497, 4.8, 7, 'spread-tree'), one(39513.5, 5.4, 5.4, 'spread-tree'), green(39501, 39528, 2, 6.5, 1.9, 'thicket'), green(39384, 39486, -6.6, -2.7, 0.6, 'kudzu'), green(39486, 39564, -5.4, -2.7, 0.4, 'kudzu'), green(39564, 39674, -6.6, -2.7, 0.6, 'kudzu'), green(39384, 39486, -8.4, -6.4, 0.5, 'weedy'), green(39486, 39564, -9, -5.4, 0.2, 'weedy'), green(39564, 39674, -8.4, -6.4, 0.5, 'weedy'), one(39489, -4.8, 5, 'spread-tree'), one(39502, -7.2, 7.5, 'broad-tree'), green(39536, 39544, 1.9, 4.2, 1.15, 'dense'), green(39529, 39535.6, 2, 4.4, 1.25, 'dense'), green(39384, 39674, 1.2, 1.9, 0.12, 'turf'),
  // 137번: 왼쪽 가드레일 밖에서 길 위로 드리운 나무, 오른쪽 풀띠
  ...bare(39674, 39928, -14, -2.3, 1.8, 16), trees(39676, 39928, -4.2, 4.6, 6.5, 'spread-tree'), green(39674, 39928, -8, -2.8, 1.2, 'thicket'), green(39674, 39864, 1.8, 3.3, 0.16, 'lawn'), green(39902, 39928, 1.8, 3.3, 0.16, 'lawn'), one(39824, 9, 5.4, 'spread-tree'),
  // 138·139번: 가평제방길
  ...bare(39990, 40570, -30, -3.3, 2.2, 30), /* 40.0km 가게 옆 빈터의 키 큰 풀(2026년 8월 참고 자료) */ green(40014, 40040, -15, -7.8, 1.1, 'weedy'), green(40036, 40046, -13, -8.4, 2.4, 'thicket'), ...bare(40570, 40620, -14, -3.3, 2.2, 62), trees(39999, 40068, 8.6, 4.8, 6.4, 'broad-tree'), trees(40001, 40066, 11.5, 6.5, 6, 'spread-tree'), green(39996, 40070, 7.2, 12, 1.3, 'thicket'), green(40124, 40209, 6.6, 12, 0.4, 'weedy'), trees(40130, 40209, 14, 8, 6, 'spread-tree'), green(40336, 40370, -13, -7.4, 0.95, 'dense'), trees(40370, 40380, -13, 7, 5, 'spread-tree'), green(40324, 40554, 3.4, 8, 0.45, 'weedy'), trees(40374, 40554, 9, 7.5, 6, 'spread-tree'),
  // 140번: 왼쪽 주차장의 큰 나무, 오른쪽 담 너머 나무 줄
  ...bare(40620, 40848, -40, -3.2, 1.3, 26), one(40673, -24, 6.5, 'broad-tree'), green(40644, 40848, 2.7, 7.6, 0.55, 'weedy'), trees(40658, 40840, 11.5, 6, 5.4, 'spread-tree'), trees(40661, 40840, 15, 8, 0.5, 'nutpineA'),
  // 143번: 두 다리 사이 쉼터의 큰 나무와 관목
  /* 41.6km 섬 위 찻길 바닥에는 심지 않는다 */ { kind: 'mown', from: 41558, to: 41682, lat: [-24.6, -1.6] }, ...bare(41593, 41628, -8, -1.6, 1.1, 18), one(41609, 11.4, 9, 'broad-tree'), one(41615, 14, 9, 'broad-tree'), one(41599.4, 5.4, 4.6, 'sapling-cherry'), one(41602.2, 5, 4.2, 'sapling-cherry'), one(41608, 6, 4.4, 'sapling-cherry'), one(41613, 4.4, 4.6, 'sapling-cherry'), green(41598.4, 41600.2, 4.3, 5.9, 0.7, 'dense'), green(41600.8, 41601.8, 4.1, 5, 0.5, 'dense'), green(41604, 41604.8, 4.6, 5.4, 0.5, 'dense'), green(41601, 41614, 6.8, 7.8, 0.75, 'dense'),
  // 경강교 인증센터 둘레: 그늘막 뒤의 큰 나무, 보도의 어린 가로수, 주차장 앞의 넓은 나무 줄(참고 자료에서 잰 자리)
  one(40641.2, 8.8, 8, 'broad-tree'), one(40647.5, 18.7, 8, 'broad-tree'), one(40611.1, 20.9, 3.4, 'slim'), one(40611.1, 26.2, 3.2, 'slim'), one(40611.3, 15.1, 3, 'slim'), one(40611.2, 17.7, 7, 'spread-tree'), one(40611, 23, 7, 'broad-tree'), one(40611.8, 26.2, 7.5, 'spread-tree'), one(40610.7, 33, 6.5, 'broad-tree'),
];

/** 난간. slim 짙은 네모 기둥에 가는 관 다섯과 손잡이(109~130번), slat 짙은 네모 기둥에 가로대 넷(120·123번), chain 철망, guard 은색 골판, amber 노란 가로대를 두른 다리 난간(111번) */
const r = (from: number, to: number, lat: number, kind: RailWork['kind'], more: Partial<RailWork> = {}): RailWork => ({ from, to, lat, kind, ...more });
export const UP_RAILS: RailWork[] = [
  ...TURN_RAILS,
  r(30446, 30545, -5.7, 'guard'), r(30545, 30736, -1.5, 'chain', { low: true }), r(30736, 31020, -1.95, 'chain', { low: true }), r(31020, 31305, -2.35, 'chain', { low: true }),
  /* 31.5km: 왼쪽 난간은 2024년 1월 참고 자료에도 있다 */ r(31460, 31794, 3.25, 'slim'), r(31388, 31826, -1.95, 'slim'), r(31826, 32084, -3.1, 'slim'),
  r(32245, 32297, -2.8, 'chain'),
  r(32920, 33326, -2.0, 'slim'), r(33329, 33493, -2.05, 'slim'), r(33518, 33547, -2.05, 'slim'), r(33329, 33547, 3.5, 'slim'),
  r(34827, 35067, -2.5, 'slat'), r(35698, 35873, -2.45, 'slat'), r(35698, 35873, 3.5, 'slat'), r(35917, 36481, 3.35, 'slim'), r(36481, 36686, 3.6, 'slim'), r(36566, 36686, -2.7, 'slim'),
  /* 37.0km 다리(2015년 8월 참고 자료) */ r(36944, 37040, -2.05, 'slim'), r(36944, 37026, 3.35, 'slim'), r(37148, 37643, 3.2, 'slim'), r(37643, 37848, 3.45, 'slim'), r(38050, 38120, -12.5, 'guard', { ground: true }),
  r(38250, 38520, -3.4, 'guard'), r(38520, 38800, -3.4, 'guard'), r(38800, 39090, -2.45, 'guard'), r(39245, 39290, -2.8, 'guard'), r(39244, 39289, 2.7, 'guard'), r(39384, 39926, -2.55, 'guard'), /* 2026년 8월 참고 자료: 찻길과 자전거길을 가르는 파란 턱과 주황 턱(바뀌는 자리는 40.24km 와 40.33km 사이로 어림), 오른쪽과 왼쪽 보도 끝의 짙은 난간 */ r(40240, 40290, 0.3, 'edge', { tone: 'sky', via: LEVEE.right }), r(40290, 40504, 0.3, 'edge', { tone: 'orange', via: LEVEE.right }), r(40205, 40494, -3.25, 'slim', { via: LEVEE.left }), r(40240, 40472, 3.15, 'slim'), r(40488, 40508, 3.4, 'slim'), r(40512, 40556, -1.2, 'slim', { via: LEVEE.left }), r(41593, 41628, -2.02, 'road'), r(41593, 41628, -1.72, 'low'),
];
/** 초록 철망: 107번 밭 앞의 낮은 그물, 108번 빈터의 높은 울타리, 117번 꽃밭 뒤의 그물. 140번 담 너머의 갈색 나무 울타리 */
export const UP_FENCES: FenceDef[] = [
  { from: 31167.5, to: 31170, side: 1, style: 'mesh', lat: 3, h: 1.1 }, /* 31.25km 밭을 두른 초록 그물(2026-08 참고 자료) */ { from: 31247, to: 31304, side: 1, style: 'mesh', lat: 3.1, h: 1.15 }, /* 31.4km 고물상 마당 앞(2024년 1월 참고 자료). 31.46km 뒤는 논이라 난간이다 */ { from: 31388, to: 31460, side: 1, style: 'mesh', lat: 3.2, h: 2.3 }, { from: 33920, to: 34170, side: -1, style: 'mesh', lat: -3.95, h: 0.95 }, { from: 40638, to: 40840, side: 1, style: 'timber', lat: 8.6 }, /* 40.48km 강 쪽 짙은 나무 난간 */ { from: 40473, to: 40487, side: 1, style: 'timber', lat: 3.4 }, /* 40.51~40.56km 오른쪽 갈색 난간(2026년 8월 참고 자료) */ { from: 40508, to: 40558, side: 1, style: 'timber', lat: 3.5 }, { from: 38998, to: 39062, side: 1, style: 'mesh', lat: 2.7, h: 1.25 }, /* 36.0km: 충전소 마당 앞 초록 철망 */ { from: 35962, to: 35990, side: -1, style: 'mesh', lat: -8.4, h: 1.5 }, /* 34.94~35.1km: 돌 야적장을 두른 검은 가림막 */ { from: 34944, to: 35084, side: -1, style: 'panel', lat: -9 },
];
/** 가로등: 참고 자료에서 자리를 잰 것(seen) 사이를 45m 안팎으로 고르게 나눠 이었다 */
const fill = (seen: number[]) => seen.flatMap((s, i) => { const e = seen[i + 1]; if (e === undefined) return [s]; const n = Math.max(1, Math.round((e - s) / 47)); return Array.from({ length: n }, (_, k) => +(s + ((e - s) * k) / n).toFixed(1)); });
const clear = (s: number) => ![[35870, 35920], [36944, 37006]].some(([a, b]) => s > a && s < b);
export const UP_LAMPS: { s: number[]; lat: number; kind: 'arm' | 'town'; inward?: true }[] = [
  { s: [32960, 33012, 33173], lat: -2.3, kind: 'arm', inward: true }, { s: [33968, 34037], lat: -3.1, kind: 'arm', inward: true }, { s: [33750], lat: -3.1, kind: 'arm', inward: true },
  { s: fill([34912, 35208, 35492]).filter(clear), lat: -3.1, kind: 'arm', inward: true }, { s: fill([35468.6, 35765.2]).slice(1).filter(clear), lat: -3.2, kind: 'arm', inward: true }, { s: fill([36050.8, 36351, 36644]).filter(clear), lat: -2.6, kind: 'arm', inward: true }, { s: fill([36942, 37216]).filter(clear), lat: -4.7, kind: 'arm', inward: true }, { s: [37802], lat: -4.4, kind: 'arm', inward: true },
  { s: [39270], lat: 6.8, kind: 'town', inward: true }, { s: [40092.5, 40132.5, 40172.5], lat: 4.2, kind: 'town', inward: true }, /* 자리는 참고 자료의 등 그림자 */ { s: [40258, 40306, 40358, 40414, 40467], lat: -1.15, kind: 'town' }, { s: [40658, 40698, 40738, 40778, 40818], lat: -4.7, kind: 'town', inward: true },
];
/** 전봇대 */
export const UP_POLES: { s: number[]; lat: number; h: number; plain?: true; /** 가는 은색 쇠기둥 */ steel?: true }[] = [
  { s: [30461, 30503], lat: 2.4, h: 11 }, { s: [30904, 30946, 30988], lat: 3.4, h: 11 }, { s: [31460, 31502, 31544], lat: -6.2, h: 11 }, { s: [31462], lat: -7.4, h: 6.5, plain: true }, { s: [32297, 32331], lat: 9, h: 10 }, { s: [33477, 33517], lat: -17, h: 10.5, plain: true },
  { s: [34910, 34955], lat: -26, h: 12 }, { s: [35763.8], lat: -2.15, h: 6.6, plain: true, steel: true }, { s: [36692, 36732], lat: 19, h: 11 }, { s: [36932, 36974, 37016, 37058, 37100, 37142], lat: -7, h: 9.5 }, { s: [37214.6, 37256, 37298, 37340], lat: -5.9, h: 10 },
  { s: [38967], lat: 4.6, h: 6, plain: true }, { s: [39003.5, 39045], lat: 2.4, h: 11 }, { s: [39275, 39318], lat: -8.8, h: 11.5 }, { s: [39548, 39590, 39632], lat: 3.6, h: 11 }, { s: [39828, 39870], lat: 4.4, h: 12.5 }, { s: [40366.6, 40409], lat: -7.6, h: 10 },
];
/** 길 왼쪽을 돋운 비탈: 128번 경춘로 쪽 담 뒤, 130번 돌턱 위 */
export const UP_BANKS: [number, number, number, number, number][] = [[37150, 37330, -6.2, -7.6, 1.6], [37750, 37830, -4.9, -7, 1.2]];
type Wall = { from: number; to: number; a: number; b: number; h: number; w: number; kind: 'conc' | 'rubble' | 'red' | 'rib' | 'orange' | 'stain' | 'grey' | 'old' | 'soot'; ivy?: number; plain?: true; bars?: true; cap?: true };
export const UP_WALLS: Wall[] = [
  { from: 31020, to: 31305, a: 2.4, b: 2.4, h: 0.16, w: 0.2, kind: 'conc' }, // 107번 논둑 턱
  { from: 32520, to: 32620, a: -3.12, b: -3.12, h: 0.1, w: 0.06, kind: 'orange' }, // 112번 산울타리 앞의 낮은 턱
  { from: 33329, to: 33489, a: -1.75, b: -1.75, h: 0.16, w: 0.28, kind: 'conc' }, { from: 33329, to: 33489, a: 3.15, b: 3.15, h: 0.16, w: 0.32, kind: 'conc' }, // 115번 다리 턱
  { from: 34840, to: 34980, a: -10, b: -10.6, h: 0.45, w: 0.3, kind: 'conc' }, // 120번 마당 앞의 낮은 턱
  { from: 37160, to: 37320, a: -5.7, b: -6, h: 1.35, w: 0.4, kind: 'old' }, { from: 37768, to: 37802, a: -4.7, b: -6.4, h: 1.0, w: 0.4, kind: 'old' }, // 128번 담, 130번 돌턱
  { from: 39524, to: 39544, a: 1.75, b: 2.2, h: 0.4, w: 0.4, kind: 'rubble' }, // 136번 관목 밑의 돌턱
  { from: 39799, to: 39864, a: 3.6, b: 3.6, h: 1.5, w: 0.08, kind: 'soot' }, // 137번 검은 그물을 친 담
  { from: 39996, to: 40072, a: 6.7, b: 6.7, h: 1.15, w: 0.2, kind: 'stain', bars: true }, // 40.0km 보도 끝의 무늬 담
  { from: 40506, to: 40556, a: -1.05, b: -1.05, h: 0.45, w: 0.25, kind: 'old', bars: true, cap: true }, /* 40.51km 찻길 쪽 무늬 턱과 창살 난간(2026년 8월 참고 자료) */ { from: 40632, to: 40848, a: 2.25, b: 2.25, h: 0.45, w: 0.25, kind: 'old', bars: true }, // 140번 담과 그 위의 난간
];
export const UP_SIGNS: { s: number; lat: number; w: number; h: number; up: number; face: string; post?: string; one?: true; bar?: string; /** 앞면의 검은 꺾쇠, 흰 글줄 */ mark?: 'chev' | 'text' }[] = [
  { s: 30880, lat: -1.75, w: 0.8, h: 0.7, up: 1.6, face: '#d8a21c', bar: '#c8382f', post: '#9fa3a3', one: true },
  ...([[31739, 5], [31746, 4.4], [31792, 3.9], [31805, 3.9]] as const).map(([s, lat]) => ({ s, lat, w: 0.45, h: 0.5, up: 1.15, face: '#d98a1e', post: '#3a3c3d', one: true as const, mark: 'chev' as const })),
  ...([[34019.2, -4.25], [34027, -4.25], [34035, -4.25], [34043, -4.25]] as const).map(([s, lat]) => ({ s, lat, w: 0.5, h: 0.5, up: 0.95, face: '#d98a1e', post: '#8f9495', one: true as const, mark: 'chev' as const })),
  ...([[35188.7, 5.8, 2.2], [35504, 4.6, 2.3], [36052.4, 5.0, 2.3], [36947, 9, 2.6]] as const).map(([s, lat, up]) => ({ s, lat, w: 0.8, h: 0.9, up, face: '#2f64b5', post: '#9fa3a3', one: true as const, mark: 'text' as const })),
  { s: 37794, lat: -7.3, w: 0.5, h: 0.6, up: 1.3, face: '#d99a1c', bar: '#b8352c', post: '#c9cbc8', one: true },
  { s: 40092, lat: 8.2, w: 0.6, h: 0.6, up: 1.7, face: '#e6e4de', bar: '#c8232b', post: '#9fa3a3', one: true },
  { s: 41592, lat: 1.7, w: 1.1, h: 0.36, up: 1.9, face: '#2f64b5', post: '#8b8f90', mark: 'text' },
];
/** 마당과 보도 */
export const UP_DECKS: { from: number; to: number; lat: [number, number]; kind: 'earth' | 'lot' | 'paver' | 'kerb' | 'gravel' | 'redpave' | 'block' | 'soil' | 'ash' | 'shingle' | 'teal' | 'clay' | 'coral' | 'tar' | 'mint'; flow?: true; top?: true; rise?: number; near?: number; out?: [number, number][]; inn?: [number, number][] }[] = [
  ...TURN_DECKS, /* 33.5km 샛길과 만나는 붉은 포장 */ { from: 33492, to: 33518, lat: [-8, -1.46], kind: 'clay', flow: true, top: true, rise: 0.05, out: [[33492, -2.2], [33496, -6.5], [33500, -8], [33507, -8], [33518, -1.6]] }, { from: 30446, to: 30545, lat: [-5.4, -1.35], kind: 'earth' }, // 30.5km 왼쪽 흙 바닥
  { from: 30856, to: 30916, lat: [1.5, 15], kind: 'earth' }, { from: 30974, to: 31034, lat: [1.5, 5.6], kind: 'earth' }, /* 107번 앞 네거리의 곁길 */ { from: 31228, to: 31242, lat: [2.3, 45], kind: 'lot' }, { from: 31406, to: 31460, lat: [3.4, 32], kind: 'lot' }, /* 111번 담 앞까지 이어진 포장 */ { from: 32250, to: 32299, lat: [2.3, 2.75], kind: 'ash' }, /* 114번 뒤쪽 마당, 115번 다리 왼쪽 아래의 넓은 찻길 */ { from: 33212, to: 33282, lat: [8, 15], kind: 'gravel' }, { from: 33320, to: 33360, lat: [8, 16], kind: 'lot' }, { from: 33442, to: 33466, lat: [-45, -8], kind: 'lot' }, { from: 32010, to: 32044, lat: [24, 46], kind: 'gravel' }, /* 115번 주차장: 꼴은 참고 자료에서 쟀다 */ { from: 33360, to: 33392, lat: [3.4, 10.5], kind: 'lot' }, { from: 33392, to: 33423, lat: [3.4, 23.5], kind: 'lot' }, { from: 33423, to: 33436, lat: [3.4, 96], kind: 'lot' }, { from: 33436, to: 33460, lat: [4.4, 117.6], kind: 'lot' }, { from: 33460, to: 33473, lat: [5, 95.5], kind: 'lot' }, { from: 33473, to: 33488, lat: [17.5, 75.6], kind: 'lot' }, { from: 33488, to: 33504, lat: [31, 52], kind: 'lot' }, { from: 34850, to: 34990, lat: [-34, -11], kind: 'earth' },
  { from: 36015, to: 36100, lat: [-9.5, -1.6], kind: 'shingle' }, { from: 34020, to: 34178, lat: [11, 33], kind: 'soil' }, { from: 36256, to: 36332, lat: [12, 40], kind: 'soil' }, { from: 36720, to: 36890, lat: [8, 42], kind: 'earth' }, { from: 37292, to: 37360, lat: [8, 30], kind: 'earth' }, { from: 38522, to: 38596, lat: [12, 45], kind: 'earth' }, { from: 38965, to: 39025, lat: [5, 26], kind: 'soil' }, { from: 39325, to: 39380, lat: [6.5, 27], kind: 'soil' },
  { from: 39289, to: 39315, lat: [-10, 11], kind: 'ash' }, // 135번 앞 달전교 네거리
  /* 가평제방길: 찻길 바닥, 왼쪽 턱과 보도, 오른쪽 초록 턱과 보행로, 40.24km 뒤 찻길과 자전거길 사이의 턱 */
  { from: 39994, to: 40236, lat: [-9, -4.37], kind: 'lot', out: shift(LEVEE.left, -0.35) }, { from: 40236, to: 40540, lat: [-9.6, -0.97], kind: 'lot', out: shift(LEVEE.left, -0.35) }, /* 왼쪽 끝까지 길 높이로: 땅에 눕히면 흰 줄이 바닥에서 7cm 뜬다 */ { from: 40540, to: 40568, lat: [-9.6, -0.97], kind: 'lot', near: 9, out: shift(LEVEE.left, -0.35) },
  { from: 39994, to: 40568, lat: [-9.8, -4.8], kind: 'kerb', flow: true, out: shift(LEVEE.left, -0.55), inn: shift(LEVEE.left, -0.35) }, { from: 39994, to: 40494, lat: [-12.2, -5], kind: 'paver', out: shift(LEVEE.left, -3.1), inn: shift(LEVEE.left, -0.55) },
  { from: 39996, to: 40092, lat: [-1, 2], kind: 'mint', flow: true, top: true, out: shift(LEVEE.right, 0.12), inn: shift(LEVEE.right, 0.42) }, { from: 39994, to: 40236, lat: [3.07, 5], kind: 'lot' },  { from: 40074, to: 40124, lat: [6.5, 19], kind: 'lot' },
  { from: 40658, to: 40848, lat: [-4.5, -4.3], kind: 'kerb' }, /* 140번 오른쪽 난간 너머의 콘크리트 보도 */ { from: 40665, to: 40840, lat: [2.7, 4.6], kind: 'paver' }, { from: 41593, to: 41606, lat: [1.1, 3.9], kind: 'teal' }, { from: 41593, to: 41596.5, lat: [3.9, 22], kind: 'teal' }, { from: 41593, to: 41628, lat: [-3.7, -1.7], kind: 'ash' }, { from: 41597.5, to: 41606, lat: [8.4, 15.5], kind: 'earth' },
];
export const UP_PLAIN: [number, number, number, number][] = [[30446, 41628, -30, 25]];
/** 자전거길을 덮은 태양광 지붕 [처음, 끝, 기울기 방향]. 2015년 참고 자료에는 없고 2026년 12월에 본 참고 자료와 옆 경춘로의 2026년 8월 참고 자료에 있다.
 *  자리와 폭(약 7m), 기둥 간격(약 6.2m)은 참고 자료에서, 높이와 기울기(약 7도)와 V자 버팀대는 참고 자료에서 쟀다(시야각 90도로 셈한 값이라 0.2m 안팎 어긋날 수 있다).
 *  along 은 판이 한 장씩 남쪽(지나온 쪽)으로 낮고, across 는 이어진 지붕이 오른쪽(내 쪽)으로 낮다 */
export const UP_SOLAR: [number, number, 'along' | 'across'][] = [/* 98·99번: 2024년 1월 참고 자료에는 없고 2026년 8월 참고 자료에 있다 */ [28671, 29028, 'along'], [35939, 36046, 'along'], [36090, 36570, 'along'], [37056, 37219, 'across'], [37283.5, 37468.5, 'across'], [37751.5, 37914, 'along'], [37926, 38120, 'along']];
