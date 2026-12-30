import { SAE_DUAL } from './saejae.dual';
import { MOTOR_LEVELS, MOTOR_ROADS } from './saejae.motorway';
import { SEAM_LEVELS, SEAM_ROADS, SEAM_TILTS } from './saejae.seams';
import { LAND_CLEAR, LAND_WAYSIDE } from './saejae.fields';
import { YEONPUNG } from './saejae.yeonpung';
import { SAE_BANK, SAE_FENCES, SAE_RELIEF, SAE_SEEN, SAE_WAYSIDE } from './saejae.wayside';
import { NORTH_BANK, NORTH_PONDS, NORTH_BARE, NORTH_DROP, NORTH_LEVELS, NORTH_PATHS, NORTH_RELIEF, NORTH_SEEN, NORTH_TEMP, NORTH_TURF, NORTH_WAYSIDE } from './saejae.north';
import { MID_BANK, MID_BARE, MID_DROP, MID_LEVELS, MID_PATHS, MID_RELIEF, MID_SEEN, MID_TURF, MID_WAYSIDE, MID_WIRED } from './saejae.mid';
import { PASS_BACKS, PASS_BANK, PASS_BARE, PASS_NO_GUARDS, PASS_PATHS, PASS_RELIEF, PASS_SEEN, PASS_TURF, PASS_VIADUCTS, PASS_WAYSIDE, PASS_WIRED } from './saejae.pass';
import { RIVER_CLEAR, RIVER_LOTS, RIVER_RELIEF } from './saejae.river';
import { SOUTH_BANK, SOUTH_BARE, SOUTH_BRIDGES, SOUTH_DROP, SOUTH_LIFT, SOUTH_PATHS, SOUTH_RELIEF, SOUTH_SEEN, SOUTH_TURF, SOUTH_WAYSIDE, SOUTH_WIRED } from './saejae.south';
import { FRONT_PAVES, FRONT_TILTS } from './saejae-fronts';
import { YARDS_DROP, YARDS_RELIEF, YARDS_WAYSIDE, yardClear } from './saejae.yards';
import { TAIL_BANK, TAIL_BARE, TAIL_DROP, TAIL_BRIDGES, TAIL_PATHS, TAIL_PONDS, TAIL_CLEAR, TAIL_RELIEF, TAIL_SEEN, TAIL_TURF, TAIL_WAYSIDE, TAIL_WIRED, TAIL_DIPS, TAIL_LIFT, TAIL_NUDGE, TAIL_SPANS } from './saejae.tail';
import { LEVEE_PATHS, LEVEE_RELIEF, LEVEE_WAYSIDE, YEONG_BANK, YEONG_BRIDGES, YEONG_DROP, YEONG_PATHS, YEONG_RELIEF, YEONG_SEEN, YEONG_SPAN, YEONG_TURF, YEONG_WAYSIDE, YEONG_DIPS, YEONG_NUDGE } from './saejae.yeong';
import { PAIRS_BACKS, PAIRS_CLEAR, PAIRS_LEVELS, PAIRS_RELIEF, PAIRS_WAYSIDE, pairsClear } from './saejae.pairs';
import { MOUTH_WAYSIDE, openWayside } from './saejae.mouths';
import { BUL_DROP, BUL_RELIEF, BUL_WAYSIDE } from './saejae.bul';
import { SANG_WAYSIDE } from './saejae.sang';
import { SUAN_RELIEF, SUAN_WAYSIDE } from './saejae.suan';
import { SUANTOWN_WAYSIDE } from './saejae.suantown';
import { MARKS_WAYSIDE } from './saejae.marks';
import { ROADSIDE, START_ROAD, START_TURN } from './saejae.turns';
import { RIGHT_ROAD, RIGHT_WALK } from './saejae.right';
import type { PathDef, SectionDef, WaysideDef } from './types';

// --- 길 단면. 지점마다 참고 자료를 보고 적은 조사표에서 옮겼다(seen). 폭은 어림이고, 바뀌는 자리는 OSM 의 다리 끝이나 지점 사이의 가운데다.
// 사진이 없는 지점(97·98·103번 등)은 seen 에 넣지 않고 앞뒤와 같은 모습으로 이었다. 찻길에서 찍힌 지점은 그 찻길의 단면이다 ---
/** 찻길을 함께 쓰는 곳은 w 가 양쪽 가장자리 줄 사이의 폭(또는 [왼쪽, 오른쪽] 반폭)이고 sl, sr 은 줄 밖 갓길의 폭이다.
 *  tone 은 blue 파란 줄, redR·redL·redB 붉은 갓길(오른쪽·왼쪽·양쪽), oneblue 한쪽 길에 파란 줄, four 네 차로, way1 줄이 하나인 좁은 길,
 *  mono 노란 중앙선, duo 흰 중앙선, cement 콘크리트 농로, clay 흙길, ochre 황토색 자전거길, redpath 붉은 길(world/saejae-road.ts) */
const way = (from: number, to: number, tone: PathDef['tone'], w: number | [number, number], sl: number, sr: number, seen?: number[]): PathDef => {
  const [l, r] = typeof w === 'number' ? [w / 2, w / 2] : w; return { from, to, look: 'lone', tone, l: -(l + sl), r: r + sr, lane: -l, laneR: r, flatL: Math.max(7.5, l + sl + 1.2), flatR: Math.max(7.5, r + sr + 1.2), seen };
};
const paths: PathDef[] = [
  ...NORTH_PATHS(way), { ...way(9088, 9660, 'blueR', [2.8, 3.1], 1.1, 1.75, [32, 33]), flatR: 8.8 /* 턱 밑까지 평평하게. 어림 */ },
  way(9660, 9980, 'mono', [2.9, 3], 1.3, 1.7, [34]), way(9980, 11104, 'mono', [2.8, 2.9], 0.3, 0.25, [35, 36, 37, 38]), ...MID_PATHS(way),
  ...PASS_PATHS(way), ...[...SOUTH_PATHS(way), ...YEONG_PATHS(way), ...TAIL_PATHS(way), ...LEVEE_PATHS(way)].sort((a, b) => a.from - b.from),
];

/** 집과 마당 앞이 트인 자리 [from, to, 옆 왼쪽, 옆 오른쪽](m). 참고 자료에서 나무가 없는 곳이다. 나무 줄과 0.6m 넘는 덤불을 여기서 끊는다 */
const OPEN: [number, number, number, number][] = [[4752, 4842, -9, -3], [32876, 32934, -26, -3], [35757, 35845, -26, -3], [36122, 36300, 3, 24], [37072, 37140, -26, -3]];
const opened = (list: WaysideDef[]): WaysideDef[] => OPEN.reduce((all, [a, b, l, r]) => all.flatMap((w) => {
  if ((w.kind !== 'trees' && w.kind !== 'green') || w.to <= a || w.from >= b || (w.kind === 'green' && w.h <= 0.6)) return [w];
  const [w0, w1] = w.kind === 'trees' ? [w.lat, w.lat] : [Math.min(...w.lat), Math.max(...w.lat)];
  return w1 < l || w0 > r ? [w] : [...(w.from < a - 2 ? [{ ...w, to: a }] : []), ...(w.to > b + 2 ? [{ ...w, from: b }] : [])];
}), list);
/** 49.4~49.6km 는 물에 비친 화면까지 그려 삼각형이 많다. 거기서 멀리 보이는 50.3~52.9km 의 뒷줄(길에서 14m 넘는 나무 줄)을 성기게 심는다 */
const sparser = (list: WaysideDef[]): WaysideDef[] => list.map((w) => (w.kind === 'trees' && w.from >= 50300 && w.to <= 52925 && Math.abs(w.lat) > 14 ? { ...w, gap: w.gap * 1.6 } : w));

export const saejae: SectionDef = {
  id: 'saejae',
  title: '새재 자전거길',
  subtitle: '충주탄금대에서 상주상풍교까지',
  evenWoods: 1, flatShade: true, cherry: 'old', asphalt: 'used', noPatch: true, asphaltSides: [[71396, 71800, 'old']], season: 'summer', turning: 0, turns: [[55000, 97861, 0.012]], // 여름으로 통일한다. 참고 자료는 2024년 9월과 10월이 섞여 있지만 물든 나무는 거의 두지 않는다
  lawn: [[55100, 97972.5, [0.54, 0.72, 0.4], 520, 900]], // 55km 뒤의 들: 9월이라 푸르다. 앞쪽의 9월 위성 영상이 늦가을 영상으로 바뀌는 55.1~56.0km 에서 함께 짙어진다
  long: true,
  railway: true,
  railLift: [...SOUTH_LIFT, ...TAIL_LIFT, /* 29.46km: 길 위를 지나는 중부내륙선 고가. 참고 자료로 잰 어림 */ { from: 29000, to: 30200, up: 6.5, round: true }],
  /* 4.55km: 길 위를 가로지르는 충북선 철교. 들보 밑이 길에서 3.5m 쯤 */ railGirders: [{ from: 4500, to: 4700, color: '#1f3d31', top: 6.2 }],
  // 0~0.23km: 높이 자료에 옆 탄금대 언덕이 섞여 최고 3m 높았다. 1번 자료의 길은 평평해 둘레 평지(71.5~72.5m)에 맞춘다. 값은 어림
  dips: [{ from: -400, to: -40, dy: -3.3, ramp: 270 }, /* 남한강 끝(71.90m)과 단차가 없게 */ { from: -400, to: 0, dy: -0.29, ramp: 60 }, ...YEONG_DIPS, ...TAIL_DIPS],
  spans: TAIL_SPANS,
  // 회전교차로 둘(40.2, 55.1km). 가운데는 참고 자료에서 잰 섬의 가운데, r 은 달리는 줄의 반지름. 거꾸로 달릴 때는 반대편 호로 돈다(core/route.ts)
  corners: [[56, 104], [425, 548], /* 새재교 앞 세거리, 54.84km 횡단보도 */ [51690, 51775], [54730, 54900], /* 좁은 길의 굽이: 손을 놓으면 바퀴가 가장자리를 밟던 곳 */ [6985, 7030], [22975, 23010], [23145, 23180], [66880, 66925], [70710, 70750], [83365, 83410], [94830, 94870], [97290, 97335], [97660, 97695]], // 0.45~0.54km 보도와 횡단보도의 모퉁이
  rings: [{ x: -6853.9, z: -3066.4, r: 15.4, from: 40190, to: 40284 }, { x: 2687.4, z: 1413.6, r: 14, from: 55103, to: 55160 }],
  // 이화령(45.28~45.51km): 참고 자료의 노란 중앙선에 맞춰 옆으로 옮긴다. OSM 선은 터널에서 4m 어긋나 있다
  nudge: [START_ROAD, /* 광장의 붉은 띠 가운데로(남한강 437번 광장 모형) */ [[0, 0.65], [36, 0.55], [64, 0]], START_TURN, ROADSIDE, RIGHT_ROAD, RIGHT_WALK, /* 34.74~35.92km: 참고 자료의 노란 가운데 줄로 */ [[34735, 0], [34780, -1.2], [34860, -1], [34880, -0.3], [34900, 0.6], [34920, 1.8], [34940, 2.6], [34960, 3.1], [34980, 3.6], [35000, 4], [35020, 4.5], [35040, 4.4], [35060, 4.2], [35080, 3.9], [35100, 3.6], [35120, 3.4], [35150, 3.4], [35180, 3], [35200, 2.2], [35220, 1.1], [35240, 0.6], [35260, 0.7], [35290, 1.4], [35320, 2.2], [35340, 2.3], [35370, 1.7], [35400, 1.8], [35430, 1.3], [35460, 1.1], [35490, 1.2], [35520, 0.1], [35540, -1.3], [35560, -1.1], [35590, 0.3], [35620, 1.6], [35640, 1.8], [35680, 0.8], [35700, -0.2], [35730, -1.8], [35760, -2.8], [35780, -2.4], [35800, -1.2], [35840, 0], [35860, 0.7], [35880, 0.7], [35925, 0]], YEONPUNG, /* 회전교차로 둘: 둥근 차로의 가운데로. 손을 놓고 달려도 섬에 올라타지 않는다 */ [[40170, 0], [40212, 2.2], [40256, 2.2], [40292, 0]], [[55075, 0], [55105, -1.2], [55140, -1.2], [55165, 0]], /* 60.03~60.45km 소야솔밭: 노선이 찻길 오른쪽 나무 데크 위에 치우쳐 있어 찻길 가운데로 */ [[60030, 0], [60064, -2.9], [60110, -3.3], [60330, -3.2], [60400, -2.7], [60452, 0]], [[45276, 0], [45280, -0.48], [45284, -0.97], [45288, -1.45], [45292, -1.81], [45296, -1.81], [45300, -1.41], [45304, -1.07], [45308, -1.08], [45312, -1.25], [45316, -1.41], [45320, -1.54], [45324, -1.65], [45328, -1.72], [45332, -1.79], [45336, -1.9], [45340, -2.12], [45344, -2.15], [45348, -1.66], [45352, -1.07], [45356, -0.77], [45360, -0.78], [45364, -1.25], [45368, -2.07], [45372, -2.73], [45376, -3.08], [45380, -3.26], [45384, -3.4], [45388, -3.6], [45392, -3.84], [45396, -4], [45400, -4.06], [45404, -4.01], [45408, -3.82], [45412, -3.4], [45416, -2.56], [45420, -1.11], [45424, 0.54], [45428, 1.34], [45432, 1.01], [45436, 0.49], [45440, 0.38], [45444, 0.53], [45448, 0.76], [45452, 1.07], [45456, 1.51], [45460, 2.05], [45464, 2.63], [45468, 3.04], [45472, 3.19], [45476, 3.18], [45480, 3.06], [45484, 2.76], [45488, 2.37], [45492, 1.97], [45496, 1.58], [45500, 1.18], [45504, 0.79], [45508, 0.39], [45512, 0]], ...YEONG_NUDGE, ...(TAIL_NUDGE ?? [])],
  // 37.59km 연풍역 앞 고가: 130번 자료에서 길 위 약 9m. 남쪽 굴 어귀와 북쪽 역 마당의 땅 높이를 이은 값이다. 아치 자리는 참고 자료, 솟은 높이는 어림
  railLevel: { at: [-5576.8, -5326.7], y: 261.6, reach: 250, arch: { to: [-5437, -5005], from: 18, span: 74, rise: 11 } },
  onRoad: true,
  roadLevels: [...PAIRS_LEVELS, ...MOTOR_LEVELS, ...SEAM_LEVELS],
  dataPath: 'data/saejae',
  startLabel: '충주 방면',
  endLabel: '상주 방면',
  startS: 0,
  peaks: ['계명산', '남산', '대미산', '수주팔봉', '조령산', '신선봉', '주흘산', '백화산', '오정산', '작약산'],
  paths,
  fences: { border: 0, known: SAE_FENCES },
  wayside: [...FRONT_PAVES, ...RIVER_LOTS, ...pairsClear([...openWayside([...yardClear([...sparser(opened([...NORTH_WAYSIDE, ...NORTH_TEMP, ...MID_WAYSIDE, ...PASS_WAYSIDE])), /* 36.14~36.23km 마당 앞의 작은 나무 */ ...[36142, 36150, 36158, 36166, 36174, 36194, 36232].map((s): WaysideDef => ({ kind: 'trees', from: s, to: s + 1, lat: 7, gap: 8, size: 3, species: 'broad-tree' })), ...sparser(LAND_WAYSIDE), ...sparser(SAE_WAYSIDE), ...SOUTH_WAYSIDE, ...YEONG_WAYSIDE, ...TAIL_WAYSIDE, ...LEVEE_WAYSIDE]), ...YARDS_WAYSIDE]), ...MOUTH_WAYSIDE, ...SUAN_WAYSIDE, ...SUANTOWN_WAYSIDE, ...SANG_WAYSIDE, ...BUL_WAYSIDE]), ...PAIRS_WAYSIDE, ...MARKS_WAYSIDE],
  relief: [...SUAN_RELIEF, ...BUL_RELIEF, { from: 37771, to: 37792, lat: [8, 44], dy: -3, flat: 5 }, ...NORTH_RELIEF, ...MID_RELIEF, ...PASS_RELIEF, ...SAE_RELIEF, ...SOUTH_RELIEF, ...YEONG_RELIEF, ...TAIL_RELIEF, ...LEVEE_RELIEF, ...YARDS_RELIEF, ...PAIRS_RELIEF, ...RIVER_RELIEF],
  dropSpots: [/* 0.53km 자전거 거치대: 참고 자료에서는 찻길 한가운데라 뺀다 */ [-15692.5, -27260.2], [-5693.1, -5157.7], [-5681.9, -5222.3], /* 62.93km 지도의 화장실: 참고 자료에서는 빈 포장 위 */ [3828.2, 7873.1]], // 연풍역 앞 새 길: 옛 정류장과 화장실은 2026년 참고 자료에 없다
  ponds: [...NORTH_PONDS, ...TAIL_PONDS],
  bank: [...NORTH_BANK, ...MID_BANK, ...PASS_BANK, ...SAE_BANK, ...SOUTH_BANK, ...YEONG_BANK, ...TAIL_BANK],
  noPoles: [/* 새 찻길이 난 자리. 2026년 참고 자료에 전봇대가 없다 */ [40, 300], ...MID_WIRED, ...PASS_WIRED, ...SOUTH_WIRED, ...YEONG_SPAN, ...TAIL_WIRED],
  noGuards: [[430, 560], [3424, 3512], /* 30.15km 교차로 안에 가드레일이 서지 않게 */ [30138, 30196], /* 8.72km 사거리의 넓은 찻길 한가운데 */ [8712, 8742], ...PASS_NO_GUARDS, [56100, 97861]],
  bridges: PASS_VIADUCTS, shortBridges: true, deckLines: true,
  noThicket: [...NORTH_BARE, ...MID_BARE, ...PASS_BARE, ...SOUTH_BARE, ...YEONG_SPAN, ...TAIL_BARE],
  tilts: [...FRONT_TILTS, ...SEAM_TILTS], dual: [...SAE_DUAL, ...MOTOR_ROADS, ...SEAM_ROADS], groundRoads: [[6504.4, 10758.6], /* 51.0~51.08km: 지도에는 다리지만 참고 자료에서는 땅 위의 샛길이다 */ [-167.6, -448.3]], /* 20.72km: 자전거길 옆 둑의 비탈까지 상판이 더 뻗는다 */ deckReach: { 문강1교: 9, 소야교: 11, tertiary: 17 }, dropRoads: [/* 40.33km 행촌교와 그 남쪽: 참고 자료대로 옆 거리 106m 까지 이은 다리 하나로 그린다(saejae.seams.ts) */ { from: 40310, to: 40420, lat: [-30, 104], names: ['행촌교', '중원대로'] }, /* 20.72, 59.97km: 자전거길 옆 비탈로 내려오던 찻길 끝 */ { from: 20699, to: 20724, lat: [-20, -6], names: [''] }, { from: 59974, to: 60000, lat: [-13, 2], names: [''] }, ...NORTH_DROP, ...MID_DROP, { from: 37640, to: 37830, lat: [-90, 15], names: [''] }, { from: 37770, to: 37812, lat: [-115, -80], names: [''] }, ...SOUTH_DROP, ...BUL_DROP, ...YEONG_DROP, ...TAIL_DROP, ...YARDS_DROP],
  vinyl: true,
  air: 'clear', airAt: [[0, 0.5], [1000, 1]], // 뿌연 남한강 끝에서 넘어온다
  water: [[0, 11400, 'azure'], [11400, 55022, 'green'], [55022, 97861, 'green']], // 40·42·49번 자료의 물은 짙은 녹갈색이다
  noScrub: [[0, 97861, true]],
  levels: [...NORTH_LEVELS, ...MID_LEVELS],
  hideBuildings: [[313, 9], [329, 13.5], [350, 19.5], [2664, -26], [2664, -32.5], [45357, 80]], // 2번 오른쪽: 지도의 건물이 참고 자료에는 없다. 10번: 길과 나란한 앞줄 비닐하우스로 바꾼다
  canopy: [[0, 94857.5, 0.85], /* 325번: 숲 덮개가 어풍로 위로 넘어온다 */ [94917.5, 1e9, 0.85]],
  /* 64.38km 왼쪽 강 건너: 옛 철길 다리가 닿는 둑. 고도 자료(2000년)에 없어 다리 높이까지 돋운 어림 */ mounds: [{x0: 4324, z0: 8856, cell: 4, w: 11, d: [0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 20, 2, 0, 0, 0, 0, 0, 0, 0, 0, 27, 26, 4, 0, 0, 0, 0, 0, 0, 0, 1, 33, 31, 7, 0, 0, 0, 0, 0, 0, 0, 9, 38, 35, 9, 0, 0, 0, 0, 0, 0, 0, 25, 43, 40, 11, 0, 0, 0, 0, 0, 0, 0, 31, 47, 44, 20, 0, 0, 0, 0, 0, 0, 5, 37, 51, 48, 22, 0, 0, 0, 0, 0, 0, 11, 44, 55, 52, 24, 0, 0, 0, 0, 0, 0, 25, 50, 59, 57, 25, 0, 0, 0, 0, 0, 0, 31, 57, 63, 59, 27, 0, 0, 0, 0, 0, 3, 37, 63, 68, 61, 29, 0, 0, 0, 0, 0, 10, 43, 69, 72, 63, 32, 0, 0, 0, 0, 0, 24, 51, 77, 76, 65, 34, 0, 0, 0, 0, 0, 32, 59, 84, 82, 68, 37, 0, 0, 0, 0, 0, 4, 41, 67, 69, 56, 28, 0, 0, 0, 0, 0, 0, 2, 33, 34, 12, 0, 0, 0, 0]}], noWoods: [/* 57.8km 와 58.9km 강물 위: 옛 나무 자료에만 있는 숲 */ [3813, 3841, 4155, 4183], [3789, 3817, 4154, 4181], [3765, 3793, 4152, 4179], [3811, 3839, 4179, 4207], [3788, 3815, 4177, 4205], [3764, 3791, 4176, 4203], [3810, 3837, 4203, 4231], [3786, 3813, 4201, 4229], [3762, 3789, 4200, 4227], [3808, 3835, 4227, 4255], [3784, 3812, 4225, 4253], [3760, 3788, 4224, 4251], [3806, 3834, 4251, 4279], [3782, 3810, 4249, 4277], [3758, 3786, 4247, 4275], [3804, 3832, 4275, 4303], [3780, 3808, 4273, 4301], [3756, 3784, 4271, 4299], [3846, 3878, 3520, 3552], [3819, 3851, 3511, 3543], [3837, 3869, 3546, 3578], [3810, 3842, 3537, 3569], [3828, 3860, 3573, 3605], [3801, 3834, 3564, 3596], [3819, 3851, 3599, 3631], [3792, 3825, 3590, 3623], [3810, 3842, 3626, 3658], [3784, 3816, 3617, 3649], [3863, 3888, 3423, 3448], [3842, 3867, 3416, 3441], [3856, 3881, 3444, 3469], [3835, 3860, 3437, 3462], /* 철길 다리 위 */ [4337, 4348, 8916, 8960], [4334, 4343, 8960, 9020], [4328, 4340, 9020, 9088]],
  backWoods: [...PASS_BACKS, ...PAIRS_BACKS],
  noWood: [...LAND_CLEAR, ...TAIL_CLEAR, ...PAIRS_CLEAR, ...RIVER_CLEAR, /* 55.4km 보 아래 못 */ [55345, 55530, 18, 88], /* 회전교차로 */ [40195, 40290, -45, 14], [55108, 55160, -40, 12]],
  noLone: [...NORTH_SEEN, ...MID_SEEN, ...PASS_SEEN, ...SAE_SEEN, ...SOUTH_SEEN, ...YEONG_SEEN, ...TAIL_SEEN],
  turf: [...NORTH_TURF, ...MID_TURF, ...PASS_TURF, ...SOUTH_TURF, ...YEONG_TURF, ...TAIL_TURF],
  pois: [
    { id: 'tangeumdae', name: '충주탄금대 인증센터', short: '탄금대', s: 4, side: 1, noSign: true, text: '남한강 자전거길이 끝나고 새재 자전거길이 시작되는 곳입니다.' },
    { id: 'habang', name: '하방교', short: '하방교', s: 1498, side: 1, noSign: true, text: '달천을 건넙니다. 다리의 길이는 약 125m입니다.' },
    { id: 'singye', name: '싯계교', short: '싯계교', s: 14433, side: 1, noSign: true, text: '달천을 다시 건넙니다. 다리의 길이는 약 300m입니다.' },
    { id: 'palbong', name: '팔봉교', short: '팔봉교', s: 16073, side: 1, noSign: true, text: '수주팔봉 가까이에서 달천을 건넙니다.' },
    { id: 'togye', name: '토계교', short: '토계교', s: 17633, side: 1, noSign: true, text: '석문동천을 따라 수안보 쪽으로 갑니다.' },
    { id: 'suanbo', name: '수안보온천 인증센터', short: '수안보', s: 27705, side: 1, noSign: true, text: '물탕공원 옆을 지나 수안보온천 거리로 들어섭니다.' },
    { id: 'sojo', name: '소조령', short: '소조령', s: 33947, side: 1, noSign: true, text: '수안보에서 연풍으로 넘어가는 고개입니다. 실제 경사대로 오르고 내립니다.', approx: '고개의 높이(약 372m)는 고도 자료로 어림한 값입니다.' },
    { id: 'yeonpung', name: '연풍역', short: '연풍역', s: 37806, side: -1, noSign: true, text: '이화령 오르막이 시작되기 전의 마지막 들판입니다.' },
    { id: 'ihwaryeong', name: '이화령휴게소 인증센터', short: '이화령', s: 45345, side: 1, noSign: true, text: '충북 괴산과 경북 문경의 경계가 되는 백두대간 고개입니다. 약 4.4km를 평균 6%로 오릅니다.', approx: '길의 높이(약 530m)는 고도 자료로 어림한 값이고, 고개 위 능선은 548m입니다.' },
    { id: 'saejaegyo', name: '새재교', short: '새재교', s: 51690, side: 1, noSign: true, text: '이화령을 내려와 문경읍 쪽으로 갑니다.' },
    { id: 'oncheon', name: '온천교', short: '온천교', s: 55068, side: 1, noSign: true, text: '문경온천 옆에서 조령천을 건넙니다.' },
    { id: 'jinnam', name: '진남교', short: '진남교', s: 64255, side: 1, noSign: true, text: '진남교반에서 영강을 건넙니다.' },
    { id: 'buljeong', name: '문경불정역 인증센터', short: '불정역', s: 67206.5, side: 1, noSign: true, text: '옛 문경선 불정역 앞을 지납니다.' },
    { id: 'gyeontan', name: '견탄교', short: '견탄교', s: 70800.5, side: 1, noSign: true, text: '영강을 건너 점촌 쪽 강변으로 갑니다.' },
    { id: 'yeonggang', name: '영강 둑길', short: '영강', s: 78935.5, side: 1, noSign: true, text: '영강을 따라 낙동강 쪽으로 내려갑니다.' },
    { id: 'sangpunggyo', name: '상주상풍교 인증센터', short: '상풍교', s: 97860, side: -1, noSign: true, text: '새재 자전거길의 끝입니다. 낙동강 자전거길로 이어집니다.' },
  ],
  farLabels: [],
  landmarks: [], /* 지도의 정자 점: 참고 자료에는 네모난 널마루가 있어 world/saejae-sang.ts 가 그린다 */ noGazebo: [[97820, 97861]],
  bridgeStyles: [{ from: 1427, to: 1561, style: 'girder', rail: 'own' }, { from: 14270, to: 14600, style: 'girder', rail: 'own' }, ...[[15975, 16170], [17585, 17692], [29646, 29716]].map(([from, to]) => ({ from, to, style: 'girder' as const, rail: 'own' as const })), { from: 37757, to: 37793, style: 'girder', rail: 'own' }, ...SOUTH_BRIDGES, ...YEONG_BRIDGES, ...TAIL_BRIDGES],
  // 362번 양수장 앞: 붉은 자전거 차로가 나무 바닥으로 바뀐다
  surfaces: [{ from: 88466.5, to: 88556.5, kind: 'wood' }, /* 어풍로 옆 물가 마루 길 */ { from: 94858.5, to: 94930.5, kind: 'wood' }, { from: 94938.5, to: 95002.5, kind: 'wood' }],
};
