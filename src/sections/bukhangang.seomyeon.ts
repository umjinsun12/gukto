import type { WaysideDef } from './types';
import type { MidPath } from './bukhangang.mid';
import type { Land } from './bukhangang.gang';
import type { LineWork, RailWork, RoadWork } from './bukhangang.works';

/** 북한강 67.24~71.37km(231~244번). 거리는 밝은광장에서 잰 m, 옆 거리는 진행 방향 오른쪽이 +.
 *  참고 자료는 2015년 8월이다. 길과 광장, 청록 보행로, 밭과 지붕, 전망 자리는 2026년 12월에 본 참고 자료에서 쟀다(화소 0.5m). 비탈과 지붕의 높이는 어림이다 */
const line = (from: number, to: number, lat: number, w: number, color: LineWork['color']): LineWork => ({ from, to, lat, w, color });
const blue = (a: number, b: number, e = 1.35): LineWork[] => [line(a, b, -e, 0.12, 'sky'), line(a, b, 0, 0.13, 'yellow'), line(a, b, e, 0.12, 'sky')];
const pave = (from: number, to: number, deck: MidPath['deck'], seen: number[] = [], lines: LineWork[] = [], l = -1.5, r = 1.5): MidPath => ({ from, to, l, r, deck, seen, lines });
export const SEO_PATHS: MidPath[] = [
  pave(67236, 67694, 'tar', [231], blue(67236, 67694)), pave(67694, 67708, 'blush'), pave(67708, 67851, 'tar', [232], blue(67723, 67851)), pave(67851, 67896, 'ash'), pave(67896, 68101, 'tar', [233], blue(67896, 68101)), pave(68101, 68114, 'ash'), pave(68114, 68141, 'peach'),
  pave(68141, 69080, 'tar', [234, 235, 236], blue(68141, 69080)), pave(69080, 69090, 'blush'),
];
/** 70.2km 뒤 */
export const SEO_PATHS2: MidPath[] = [
  pave(70192, 70828, 'tar', [241, 242], blue(70192, 70828)), pave(70828, 70918, 'shell', [], [], -1.6, 1.8), pave(70918, 70958, 'ash', [], [], -1.6, 1.8), pave(70958, 71142, 'shell', [243], [], -2.6, 2.6), pave(71142, 71364, 'ash', [244], [...blue(71156, 71364)]),
];

type W = WaysideDef;
type Leaf = Extract<W, { kind: 'green' }>['leaf']; type Kind = Extract<W, { kind: 'trees' }>['species'];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const trees = (from: number, to: number, lat: number, gap: number, size: number, species: Kind): W => ({ kind: 'trees', from, to, lat, gap, size, species });
const way = (mat: Extract<W, { kind: 'path' }>['mat'], w: number, ...pts: [number, number][]): W => ({ kind: 'path', mat, w, pts });
const bare = (from: number, to: number, a: number, b: number, c: number, d: number): W[] => [{ kind: 'mown', from, to, lat: [a, b] }, { kind: 'mown', from, to, lat: [c, d] }];
/** 물가 쪽: 난간 밖 풀. 나무는 bukhangang.belts.ts */
const shore = (a: number, b: number): W => green(a, b, 2.4, 8, 0.9, 'thicket');
export const SEO_WAYSIDE: W[] = [
  // 231번: 왼쪽 칡밭과 밭, 오른쪽 난간 너머 줄나무와 물가 숲
  ...bare(67236, 67711, -26, -1.6, 1.6, 20), green(67236, 67556, -4, -1.6, 0.35, 'weedy'), green(67272, 67556, -9, -4, 0.7, 'kudzu'), green(67442, 67546, -24, -9, 0.5, 'weedy'), shore(67236, 67586), 
  green(67556, 67691, -14, -2.4, 0.9, 'kudzu'), green(67586, 67708, 2.4, 9, 0.9, 'thicket'), way('dirt', 2, [67559, -1.6], [67568, -4], [67584, -9]), way('concrete', 2.4, [67692.5, -1.5], [67692.5, -9], [67693, -20]),
  // 232번: 왼쪽 산울타리와 드문 나무, 긴 의자와 표지석. 오른쪽은 공원 잔디밭
  ...bare(67711, 68156, -26, -1.6, 1.6, 26), green(67723, 67851, -7, -1.6, 0.14, 'turf'), green(67736, 67836, -9.4, -7.4, 1.2, 'clipped'), green(67723, 67851, -18, -9.6, 0.6, 'weedy'), green(67723, 67846, 4, 24, 0.14, 'turf'), green(67896, 67976, 3.6, 24, 0.14, 'turf'), green(67858, 67896, 11, 24, 0.14, 'turf'), way('concrete', 1.4, [67872, -2], [67872.5, -8], [67872, -16]),
  // 233번: 원형 광장 사이의 잔디밭과 청록 보행로
  green(67896, 68096, -8, -1.6, 0.14, 'turf'), green(67896, 68086, -20, -8, 0.5, 'weedy'), green(67980, 68102, 1.8, 24, 0.14, 'turf'), green(68114, 68156, 4.4, 24, 0.5, 'weedy'),
  // 234·235번: 왼쪽 밭과 낮은 집, 오른쪽 줄나무
  ...bare(68156, 69094, -26, -1.6, 1.6, 20), green(68206, 68256, -24, -1.7, 0.4, 'weedy'), green(68256, 68726, -4.4, -1.6, 0.45, 'weedy'), green(68256, 68446, -18, -4.4, 0.8, 'kudzu'), green(68446, 68726, -12, -4.4, 0.9, 'kudzu'), green(68156, 68226, 4.6, 14, 0.6, 'weedy'), shore(68226, 69076),
  green(68726, 68926, -10, -1.6, 0.6, 'weedy'), way('dirt', 1.4, [68734.6, -1.6], [68734.2, -9], [68736, -14]), green(68926, 68971, -9, -1.7, 0.7, 'weedy'), green(68971, 69076, -4.6, -1.6, 0.5, 'weedy'), green(69080, 69094, 3, 7, 0.8, 'reed'),
  // 237~240번: 데크 왼쪽의 숲 비탈. 238번은 바위가 드러난다
  ...bare(69094, 70196, -26, -1.9, 1.9, 14), /* 데크는 다리로 적혀 있어 다리 위에도 나는 덩굴과 sure 나무로 심는다 */ ...([[69096, 69550], [69630, 70032]] as [number, number][]).flatMap(([a, b]): W[] => [green(a, b, -9, -2.7, 1.2, 'kudzu-even'), ...([[-4.6, 6.2, 5], [-8, 6.6, 7.5], [-12.5, 7.4, 9], [-18, 8.6, 10]] as const).map(([l, gap, h], i) => ({ ...trees(a + 3 + i * 1.7, b, l, gap, h, i % 2 ? 'spread-tree' : 'broad-tree'), sure: true }) as W)]), green(70036, 70128, -14, -6.4, 1.3, 'reed'), /* 240번: 왼쪽은 난간까지, 오른쪽은 데크 끝 물가에 갈대 */ green(70157, 70190, -6, -2.3, 1, 'weedy'), green(70157, 70188, -14, -5, 1.25, 'reed'), green(70128, 70157, -16, -9.2, 1.25, 'reed'), green(70157, 70200, 2.3, 8, 1.3, 'reed'), trees(69946, 70036, -9, 7, 6.5, 'broad-tree'), 
  { kind: 'cliff', from: 69550, to: 69632, lat: -2.35, h: [3, 7, 9.5, 10.5, 10, 8, 4], look: 'rock', lean: 0.22, green: 0.2 },
  // 241·242번: 왼쪽 과수와 밭, 오른쪽 물가 버드나무
  ...bare(70192, 71364, -26, -1.6, 1.8, 20), green(70192, 70828, -2.8, -1.6, 0.25, 'weedy'), shore(70196, 70918), way('dirt', 2, [70546, -2], [70548, -9], [70551, -20]), green(70680, 70824, -4, -1.6, 0.5, 'weedy'), way('concrete', 4, [70838, -1.6], [70834, -8], [70829, -20]),
  green(70842, 70853, -18, -4, 0.14, 'turf'), green(70896, 70918, -18, -2, 0.4, 'weedy'),
  // 243번 앞: 큰 나무 그늘, 마을 앞 넓은 콘크리트 길
  green(70920, 70956, -14, -1.8, 0.6, 'weedy'), green(70962, 71142, 3, 9, 0.8, 'weedy'), green(71041, 71364, 9, 14, 0.9, 'bank'), 
  // 244번: 왼쪽 풀밭의 나무와 농로, 오른쪽 물가 숲
  green(71142, 71364, 2.4, 9, 0.9, 'thicket'), green(71152, 71364, -5, -1.6, 0.4, 'weedy'), green(71186, 71364, -9, -5, 0.4, 'weedy'), way('concrete', 1.4, [71279.4, -1.5], [71279, -13]),
];

const r = (from: number, to: number, lat: number, kind: RailWork['kind'], more: Partial<RailWork> = {}): RailWork => ({ from, to, lat, kind, ...more });
const lake = (from: number, to: number, lat = 1.95): RailWork => r(from, to, lat, 'lake', { bars: 2 });
export const SEO_RAILS: RailWork[] = [lake(67236, 67690), lake(67694, 67708, -1.9), lake(68208, 69078), lake(70196, 70828), lake(71156, 71362)];
type Deck = { from: number; to: number; lat: [number, number]; kind: 'loam' | 'cream' | 'earth' | 'tar' | 'lot' | 'mint' | 'peach' | 'tarmac' | 'shell' | 'bare' | 'paver'; flow?: true; top?: true; out?: [number, number][]; inn?: [number, number][] };
/** 청록 보행로: 가운데의 [거리, 옆], 폭 */
const mint = (w: number, ...m: [number, number][]): Deck => ({ from: m[0][0], to: m[m.length - 1][0], lat: [1.5, 8], kind: 'mint', flow: true, out: m.map(([s, l]) => [s, l - w / 2]), inn: m.map(([s, l]) => [s, l + w / 2]) });
export const SEO_DECKS: Deck[] = [
  { from: 67254, to: 67271, lat: [-13, -3.6], kind: 'earth', flow: true }, { from: 67272, to: 67324, lat: [-24, -9], kind: 'loam', flow: true }, { from: 67324, to: 67340, lat: [-15, -9], kind: 'loam', flow: true, out: [[67324, -20], [67340, -12]] },
  // 67.72km 광장과 청록 보행로
  { from: 67711, to: 67723, lat: [-6, -1.5], kind: 'cream', flow: true }, { from: 67711, to: 67723, lat: [1.5, 5], kind: 'cream', flow: true }, mint(2.2, [67723, 2.75], [67786, 2.75], [67844, 2.65], [67850.6, 3.6]), mint(1.9, [67896, 2.6], [67982, 2.5]),
  { from: 67851, to: 67898, lat: [1.5, 9.6], kind: 'cream', flow: true, inn: [[67851, 8], [67858, 9.4], [67880, 9.8], [67887, 6], [67898, 2]] }, { from: 67851, to: 67896, lat: [-2.6, -1.5], kind: 'cream', flow: true },
  { from: 68101, to: 68114, lat: [1.5, 9.8], kind: 'cream', flow: true, inn: [[68101, 5], [68103.5, 8], [68107.5, 9.8], [68111.5, 8], [68114, 6]] }, { from: 68114, to: 68141, lat: [1.5, 4], kind: 'peach', flow: true, inn: [[68114, 7], [68126, 6.4], [68141, 1.7]] }, { from: 68112, to: 68141, lat: [-3.6, -1.5], kind: 'peach', flow: true },
  { from: 68156, to: 68206, lat: [1.5, 4], kind: 'tar', flow: true, inn: [[68156, 1.6], [68174, 4], [68188, 3.4], [68206, 1.6]] }, { from: 68166, to: 68200, lat: [-3, -1.5], kind: 'cream', flow: true }, { from: 68178, to: 68190, lat: [-18, -3], kind: 'loam', flow: true },
  // 234~236번 왼쪽 밭과 마당
  { from: 68800, to: 68926, lat: [-13.4, -11], kind: 'loam', flow: true }, { from: 68928, to: 68958, lat: [-20, -9], kind: 'earth', flow: true }, // 68.97~69.07km 밭은 참고 자료로 딴 자료에 있다
  { from: 69080, to: 69090, lat: [1.5, 3], kind: 'peach', flow: true, inn: [[69080, 1.6], [69085, 2.8], [69090, 1.6]] }, { from: 69079, to: 69091, lat: [-5, -1.5], kind: 'peach', flow: true, out: [[69079, -1.8], [69081, -4], [69085, -5.2], [69089, -4], [69091, -1.8]] },
  // 241·242번 왼쪽 밭, 70.6~70.9km 마당
  ...[70489, 70514, 70549].map((s): Deck => ({ from: s - 2.4, to: s + 2.4, lat: [1.5, 3.4], kind: 'cream', flow: true })), { from: 70640, to: 70680, lat: [-14, -2.4], kind: 'lot', flow: true }, { from: 70832, to: 70840, lat: [1.8, 6], kind: 'cream', flow: true },
  // 243번: 마을 앞 콘크리트 마당
  { from: 70958, to: 70996, lat: [-7, -2.5], kind: 'shell', flow: true, out: [[70958, -3], [70964, -5], [70996, -5]] }, { from: 71082, to: 71096, lat: [-16, -2.5], kind: 'bare', flow: true }, { from: 71126, to: 71366, lat: [-9, -4], kind: 'cream', flow: true, inn: [[71126, -2], [71146, -4.4], [71196, -8.4], [71236, -10], [71286, -14], [71366, -18]], out: [[71126, -4], [71146, -8], [71196, -12], [71236, -13], [71286, -17], [71366, -21]] },
];
/** 68.12~68.17km 왼쪽에서 굽어 나가는 찻길 */
const TURN: [number, number][] = [[68118, -10.9], [68128, -8.9], [68148, -8.6], [68162, -9.6], [68170, -13]];
export const SEO_ROADS: RoadWork[] = [{ from: 68118, to: 68170, poly: true, drop: [-20, 1], late: 6, mid: TURN, edge: TURN.map(([s, l]) => [s, l + 3.6]), lanes: [{ to: 68170, l: 3.2, r: 3.2, side: 0.3 }] }];
export const SEO_PLAIN: [number, number, number, number][] = [[67236, 71364, -30, 26]];
export const SEO_LANDS: Land[] = [
  // 237·239번: 데크 왼쪽 난간 바로 밖에서 숲 비탈이 올라간다. 땅 자료에서는 호수라 물 틈이 있었다. 물매는 참고 자료로 본 어림
  { from: 69090, to: 69558, ramp: 8, pts: [[-2.2, -1.3], [-3.4, -0.2], [-7, 2.6], [-14, 6.2], [-24, 10]] },
  { from: 69624, to: 70040, ramp: 8, pts: [[-2.2, -1.3], [-3.4, -0.2], [-7, 2.6], [-14, 6.2], [-24, 10]] },
  // 둑 위의 길이라 왼쪽 밭과 집이 길보다 낮다(234~236번 자료에서 잰 어림). 2m 넘게 낮추면 호수 높이 아래로 내려가 물이 비친다
  { from: 67236, to: 67706, ramp: 24, pts: [[-2.6, 0], [-9, -0.6], [-28, -0.8]] }, { from: 67706, to: 68156, ramp: 24, pts: [[-2.6, 0], [-28, 0.2]] }, { from: 67706, to: 68156, ramp: 24, pts: [[2.6, 0], [28, 0]] },
  { from: 68196, to: 69076, ramp: 24, pts: [[-2.6, 0], [-7.6, -1.3], [-28, -1.4]] }, { from: 70157, to: 70192, ramp: 3, pts: [[-1.9, -0.5], [-3, -0.9], [-16, -1.2]] }, { from: 70157, to: 70192, ramp: 3, pts: [[1.9, -0.5], [3, -1], [10, -1.9]] }, { from: 70196, to: 70836, ramp: 20, pts: [[-2.6, 0], [-28, 0]] }, { from: 70826, to: 71364, ramp: 20, pts: [[-3.4, 0], [-28, 0.4]] },
];
