import type { WorkDef } from '../world/namhangang-works';
import planted from './namhangang-67-trees.json';
import plaza from './namhangang-plaza.json';
import line from './namhangang-67-line.json';
import cover from './namhangang-67-cover.json';
import hills from './namhangang-67-hills.json';
import shores from './namhangang-67-banks.json';
import { later, onward } from './namhangang-distance';
import { green, mown, trees } from './namhangang.wayside';
import { E, L, mid, one, P, pale, plot, red, road, seen, stripe, wide, young } from './namhangang-67-kit';
import { NORTH } from './namhangang-67-north';
import { SOUTH, townLevels } from './namhangang-67-south';
import { ipoboCrest } from './namhangang-weirs';
import { gangcheonCrest } from './namhangang-weirs-3';
import { TILTS } from './namhangang-67-land';
import { CERT_TILTS, IPO_LAWN } from './namhangang-certs';
import { yeojuCrest, yeojuGround, yeojuLevels, shoreLevels } from './namhangang-weirs-2';
import type { FenceDef, PathDef, ReliefDef, SectionDef, WaysideDef } from './types';

const NUDGE = line.nudge as [number, number][], SINWON = NUDGE.filter(([m]) => m < 40000), BELOW = NUDGE.filter(([m]) => m >= 40000);

/** 남한강 50~67.9km(지점 176~235). 거리는 지점 표(참고 자료)의 거리이고, 끝에서 onward 가 지금 거리(882.79m 뒤)로 바꾼다.
 *  여주보 둘레(54.5~58.3km, 지점 192~203)는 여기에, 그 앞은 namhangang-67-north.ts, 그 뒤 강천보까지는 namhangang-67-south.ts 에 적는다.
 *  옆 거리는 최근 참고 자료(1px 12.5cm)에서 재고, 높이와 모양은 참고 자료(대부분 2015-08)에서 어림했다. 둘이 다르면 참고 자료를 따랐다 */
const paths: PathDef[] = [
  ...NORTH.paths,
  red(54540, 54800, 4.7, [192]), red(54800, 54962, 4.6), red(54962, 55236, 3.9, [193]),
  wide(55236, 55396, -2, 4.4, 1.9, [194]), wide(55396, 55606, -1.7, 4.1, 2.05, [195]), wide(55606, 56212, -2, 4.1, 2.05, [196]), wide(56212, 56222, -2, 4.4, 2.1, [197]), wide(56222, 56231, -2, 4.1, 2.1),
  red(56231, 56512, 3.6, undefined, { cut: '보에서 내려온 넓은 길이 갈림목의 붉은 바닥에서 끝나고 강둑길이 시작되는 자리(197번)' }), road(56512, 56549, -1.95, 1.95, 'namBlue', [198], { lane: -1.68, laneR: 1.68 }), pale(56549, 58330, seen(199, 203)), ...SOUTH.paths,
];
const CUT: Record<number, string> = { ...NORTH.cut, ...SOUTH.cut, 54800: '다리 앞의 회색 이음판', 54962: '다리 뒤의 회색 이음판', 56512: '붉은 길이 끝나고 회색 아스팔트가 시작되는 자리', 56549: '아스팔트가 끝나고 콘크리트가 시작되는 자리' };

/** 길 옆의 평평한 반폭(지금 거리) */
export const BANKS_67 = ([[54335, 54540, 9.6, 5.4], [54540, 54600, 9.6, 6], [54600, 54640, 7.4, 6], [54640, 54800, 6, 4.4], [54800, 54962, 3.2, 3.2], [54962, 55236, 4.4, 5], [55236, 55396, 3.6, 6.2], [56236, 56560, 3.6, 5], [56560, 57100, 4.6, 5], [57100, 58010, 4, 6], [58010, 58330, 4, 4.4], [60240, 61930, 3, 2.8]] as [number, number, number, number][]).map(([from, to, flatL, flatR]) => ({ from: later(from), to: later(to), flatL, flatR }));

const KERB = '#aaa79c', JOINT = '#8d8a82';
const works: WorkDef[] = [
  ...NORTH.works, ...SOUTH.works,
  // 붉은 길의 흰 콘크리트 턱(192·193)
  ...[-1, 1].flatMap((e) => [stripe(54560, 54798, e * 2.42, 0.16, KERB), stripe(54964, 55232, e * 2.03, 0.16, KERB), stripe(56262, 56510, e * 1.78, 0.16, KERB)]),
  // 다리 양 끝의 이음판
  E('paint', 54799, 54803.5, 0, { w: 5, color: JOINT }), E('paint', 54958.5, 54963, 0, { w: 4.8, color: JOINT }),
  ...[-1, 1].map((e) => E('deckrail', 54798, 54964, e * 2.55)),
  // 참고 자료의 넓은 회색 땜질 한 곳(되풀이하지 않는다)
  E('paint', 55263, 55278, 1.2, { w: 6.3, color: '#85807a' }),
  // 198 갈림목의 파란 표지, 201 긴 의자, 200 안내판 둘, 203 앞의 경고 표지
  one('blue-sign', 56541, -0.2, { text: 'plate' }), one('bench', 57427.5, 2.7), one('board', 57196, -7.4), one('board', 57202, -7.4), one('warn', 58062, -4.6),
  // 192 오른쪽 비탈의 돌 붙임, 203 오른쪽 턱
  E('stone-slope', 54568, 54600, 17, { w: 27 }), E('stone-slope', 54600, 54745, 13.5, { w: 24 }), stripe(58015, 58095, 2.35, 0.25, KERB),
  // 203 왼쪽 물가의 나무 기둥과 줄
  E('cable', 58020, 58300, -2.75),
];

/** 191 왼쪽: 붉은 길과 아스팔트 길 사이의 떨기 화단 [처음, 끝] */
const BEDS: [number, number][] = [[54345, 54355], [54375, 54385], [54405, 54413], [54437, 54444], [54465, 54475], [54495, 54505], [54528, 54538], [54558, 54570], [54589, 54600]];
const wayside: WaysideDef[] = [
  ...NORTH.wayside, ...SOUTH.wayside,
  // 191 왼쪽에 나란한 회색 아스팔트 길과 그 바깥의 콘크리트 길, 언덕으로 오르는 갈래
  P('asphalt', 3.5, [54320, -7.2], [54400, -7.2], [54500, -7.4], [54560, -7.3], [54590, -6.8], [54604, -5.6]),
  P('cream', 2.6, [54320, -16.7], [54440, -16.8], [54462, -15.8], [54480, -12.6], [54498, -9.4]), P('cream', 3, [54453, -17.6], [54447, -25], [54441, -34], [54433, -46]),
  ...BEDS.map(([a, b]) => green(a, b, L(a, -4.7), L(a, a === 54528 ? /* 잎이 포장을 33cm 덮어 물린다 */ -3.75 : -3.5), 0.9, 'hedge')),
  // 191 오른쪽에 10m 마다, 왼쪽 두 길 사이에 20m 마다 선 어린나무
  ...Array.from({ length: 27 }, (_, i) => young(54332 + i * 10, 5.4 + (i % 3) * 0.3, 3.4 + ((i * 7) % 5) * 0.3, false)),
  // 192 왼쪽의 짙은 숲: 소나무와 참나무가 섞이고 밑은 떨기가 덮는다. 길섶은 짧은 풀
  green(54742, 54800, L(54770, -30), L(54770, -10.5), 9.5, 'wildwood'), green(54744, 54800, L(54770, -11.5), L(54770, -9), 1.4, 'thicket'),
  mown(54600, 54792, -13, -2.6), mown(54962, 55246, -30, 60), mown(55236, 55396, -60, 60), mown(56236, 56345, 2, 50),
  // 194 넓은 길 양옆의 떨기 띠
  green(55254, 55394, -3.3, -2.15, 0.85, 'bush'), green(55258, 55394, 4.55, 5.7, 0.85, 'bush'),
  // 192 오른쪽 개울 쪽의 떨기, 왼쪽의 소나무 숲 가장자리
  green(54690, 54794, 2.9, 6, 1.1, 'briar'),
  // --- 여주보를 지나 ---
  // 197 오른쪽 길가의 다듬지 않은 떨기 울타리(참고 자료). 뜰로 드는 벽돌 바닥 앞은 비운다
  green(56247, 56254.5, 3.1, 4.6, 1.15, 'thicket'), green(56265, 56332, 2.9, 4.6, 1.25, 'thicket'),
  // 인증센터 뒤 오른쪽의 가꾼 뜰: 굽은 갈색 길과 나무
  mown(56222, 56262, -7, 5),
  green(56264, 56274, 13, 16, 0.8, 'flower'), green(56300, 56312, 5, 7, 0.9, 'bush'),
  // 198 왼쪽과 오른쪽의 우거진 떨기
  green(56470, 56512, L(56490, -9), L(56490, -4.2), 1.7, 'thicket'), green(56512, 56545, L(56528, -10), L(56528, -6.4), 1.7, 'thicket'), green(56545, 56640, L(56590, -9), L(56590, -5.6), 1.6, 'thicket'),
  green(56546, 56600, L(56572, 1.6), L(56572, 5), 1.7, 'thicket'), green(56600, 56652, L(56625, 2), L(56625, 4.6), 1.3, 'bush'),
  // 198 왼쪽의 흙길에서 올라오는 블록 계단길
  P('slab', 2.4, [56596, -29], [56596, -6]),
  // 199 둘레의 밭
  plot(56763, 56811, 12, 34, 'till'), plot(56820, 56875, 9, 17, 'rows'), plot(57755, 57840, 11.5, 36, 'till'), plot(57853, 57898, 12, 28, 'barren'), plot(57935, 57962, 12, 34, 'rows'),
  // 길가 쉼터를 두른 낮은 콘크리트 테(안은 풀밭)
  ...[56831, 57270].map((s) => P('cream', 0.45, ...Array.from({ length: 9 }, (_, i): [number, number] => [s - 5.4 * Math.cos((i * Math.PI) / 8), mid(s) + 2 + 2.7 * Math.sin((i * Math.PI) / 8)]))), P('cream', 3.4, [57935, 0], [57934, 12], [57931, 28], [57928, 45]),
  // 오른쪽에 약 25m 마다 선 둥글게 다듬은 작은 소나무(202번)
  ...Array.from({ length: 43 }, (_, i) => 56778 + i * 25).filter((s) => Math.abs(s - 56833) > 8 && Math.abs(s - 57270) > 8).map((s, i): WaysideDef => green(s - 0.65, s + 0.65, 3.1 + (i % 3) * 0.2, 4.4 + (i % 3) * 0.2, 1 + (i % 4) * 0.12, 'box')),
  // 200~203 오른쪽 비탈을 덮은 덤불. 가까운 띠는 잎이 보이게, 그 위는 멀리서 보는 떨기로
  green(57030, 57262, 7.4, 13.5, 1.5, 'creeper'), green(57304, 57560, 8.6, 14, 1.4, 'creeper'), green(57560, 57752, 9, 13.5, 1.8, 'thicket'), green(58096, 58320, 5.2, 11.5, 1.8, 'creeper'),
  // 199·201·202 왼쪽 풀밭의 낱나무와 오른쪽 어린나무
  // 참고 자료의 길가 나무는 줄기가 곧고 가는 어린나무다
  ...([[56846, -6.5, 6.2], [57154, -8, 5], [57330, -8, 5], [57383, -7, 5], [57442, -5.5, 4.6], [57483, -8, 5], [57613, -8, 5], [57633, -8, 5.4], [57752, -5, 4.4], [56844, 5.5, 6.2], [57148, 5, 4.6], [57440, 5, 4.4], [57736, 4.6, 5]] as const).map(([s, l, h]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat: L(s, l), gap: 1, size: h, species: 'young-zelkova' })),
  // 203 오른쪽: 바위가 드러난 가파른 비탈, 그 위와 틈의 나무
  { kind: 'cliff', from: 58012, to: 58112, lat: 8.6, h: [2.4, 7.5, 11, 12.5, 12.5, 11, 7.5, 3], look: 'rock', lean: 0.42, green: 0.42, tint: [0.62, 0.6, 0.54] }, green(58014, 58110, 6.4, 8.6, 1.1, 'thicket'), green(58020, 58106, 15.5, 30, 9, 'wildwood'),
  // 큰길 건너 마을의 집. 자리와 지붕빛은 참고 자료, 높이와 벽은 어림. 간판은 만들지 않는다
  { kind: 'house', from: 56480, to: 56504, lat: [83.0, 93.0], h: 4, wall: '#a9b4b8', roof: '#5fa9bd', look: 'gable' },
  { kind: 'house', from: 56474, to: 56486, lat: [75.2, 84.2], h: 3.6, wall: '#b3a899', roof: '#6d463b', look: 'gable' },
  { kind: 'house', from: 56550, to: 56566, lat: [40.0, 54.0], h: 4.2, wall: '#8d8f8f', roof: '#4b5156', look: 'shed' },
  { kind: 'house', from: 56551, to: 56563, lat: [59.9, 71.9], h: 5, wall: '#a19c92', roof: '#3d4246', look: 'shed' },
  { kind: 'house', from: 56642, to: 56657, lat: [6.1, 16.1], h: 3.8, wall: '#c3b8a6', roof: '#8c4c3c', look: 'gable' },
  { kind: 'house', from: 56656, to: 56664, lat: [8.2, 17.2], h: 3, wall: '#b9c2c6', roof: '#9fb9c6', look: 'shed' },
  { kind: 'house', from: 56509, to: 56526, lat: [110.2, 122.2], h: 3.8, wall: '#b4aa9a', roof: '#77523f', look: 'gable' },
  { kind: 'house', from: 57290, to: 57303, lat: [L(57296, 11), L(57296, 18.5)], h: 3.4, wall: '#b9b2a2', roof: '#8d9092', look: 'gable' },
  { kind: 'house', from: 57902, to: 57910, lat: [15, 21], h: 3, wall: '#a9aaa6', roof: '#4a6f9c', look: 'shed' }, { kind: 'house', from: 57911, to: 57921, lat: [17, 23], h: 2.8, wall: '#b4b0a6', roof: '#b9bcbc', look: 'shed' },
];
const fences: FenceDef[] = [];
/** 고도 자료(칸이 넓다)가 둑과 비탈을 뭉갠 곳을 사진에서 본 높이로 */
const relief: ReliefDef[] = [
  { from: 54340, to: 54600, lat: [-18, -9], dy: 0.2 }, { from: 54600, to: 54790, lat: [-14, -6], dy: 0.1 }, { from: 54560, to: 54792, lat: [8, 50], dy: -4.6, fall: 18 },
  // 강가 풀밭은 길보다 조금 낮고, 200번부터는 물가까지 비스듬히 내려간다
  { from: 56620, to: 57000, lat: [-28, -6], dy: -1.3, fall: 12 }, { from: 57010, to: 57840, lat: [-40, -4], dy: -3.5, fall: 12 }, { from: 57840, to: 57900, lat: [-31, -4], dy: -3.5, fall: 12, ramp: 6 }, { from: 57900, to: 57950, lat: [-25, -4], dy: -3.5, fall: 12, ramp: 6 }, { from: 57950, to: 58010, lat: [-19, -4], dy: -3.5, fall: 12, ramp: 6 }, { from: 57585, to: 57965, lat: [6, 38], dy: 0.6 },
  // 여주 시내의 강둑: 물가 길에서 풀 비탈을 올라 돌담 위가 찻길이다
  { from: 62236, to: 62356, lat: [-17.5, -2.4], dy: 0, fall: 4, ramp: 8 },
  // 세종대교 옆 콘크리트 찻길, 여양로와 주내로: 자전거길과 같은 높이로 평평하다(217·218번 자료)
  { from: 59212, to: 59420, lat: [-13, -2.4], dy: -0.16, fall: 7, ramp: 8 }, { from: 62100, to: 62236, lat: [1.4, 50], dy: 0, fall: 12, ramp: 12 }, { from: 62112, to: 62232, lat: [-16, -1.5], dy: 0.1, fall: 14, ramp: 14 }, { from: 62236, to: 62420, lat: [1.4, 25], dy: 0, fall: 9, ramp: 4 }, { from: 62420, to: 62720, lat: [1.4, 22], dy: 0, fall: 9, ramp: 10 },
  { from: 60290, to: 61930, lat: [7, 8], dy: 0.12, fall: 1.8, ramp: 60 }, { from: 60290, to: 61930, lat: [10.3, 40], dy: 4.3, fall: 11.3, ramp: 60 }, { from: 60290, to: 61930, lat: [19.65, 40], dy: 5.85, fall: 1.4, ramp: 60 }, { from: 60260, to: 61930, lat: [-60, -9], dy: -4.4, fall: 11, ramp: 50, dig: true }, { from: 60330, to: 61930, lat: [-7.6, -7], dy: -0.95, fall: 5, ramp: 30 },
  // 강천보 문화관의 뜰은 자전거길보다 1.7m 높고, 풀 비탈로 이어진다. 동쪽 기슭의 길은 바로 옆이 물이다
  { from: 66430, to: 66690, lat: [10, 70], dy: 1.85, fall: 22, ramp: 12 }, { from: 67370, to: 67386, lat: [6.5, 40], dy: -14, alt: 33.7, wet: true, fall: 4, ramp: 4 }, { from: 67392, to: 67546, lat: [5.4, 34], dy: -9, alt: 34.4, wet: true, flat: 2.1, fall: 3, ramp: 6 }, { from: 67564, to: 67900, lat: [8, 70], dy: -9, alt: 36, wet: true, fall: 6, ramp: 12 },
];
/** 가까운 띠 위의 비탈을 멀리서 보는 떨기로 덮는다 */
const brush: NonNullable<SectionDef['brush']> = [[57020, 57262, 13, 60, 0.75, true], [57304, 57560, 14, 60, 0.7, true], [57560, 57750, 13, 50, 0.7, true], [58096, 58330, 11, 60, 0.8, true]];
const pois: SectionDef['pois'] = [
  { id: 'yeojubo', name: '여주보', short: '여주보', s: 56232, side: 1, noSign: true, text: '앙부일구와 물시계에서 모양을 따온 보입니다. 둥근 섬과 돛 모양 탑을 지나 보 위를 건너면 인증센터와 문화관이 있습니다.' },
  { id: 'gangcheonbo', name: '강천보', short: '강천보', s: 66572, side: -1, noSign: true, text: '남한강을 오가던 황포돛배를 본떠 만든 보입니다. 옆 한강문화관 쪽에 인증센터가 있습니다.' },
];

/** 버팀목 다리가 옆 찻길 가장자리를 밟는 다섯 그루는 버팀목 없이 세운다 */
const NO_STAKE = [50340.2, 50589.8, 50683.4, 52337, 52347.4], bare = (w: WaysideDef): WaysideDef => (w.kind === 'trees' && w.stake && w.lat < -9 && NO_STAKE.some((s) => Math.abs(s - w.from) < 1.5) ? { ...w, stake: false } : w);

const part: SectionDef = {
  id: '', title: '', subtitle: '', dataPath: '', startLabel: '', endLabel: '', startS: 0, farLabels: [], landmarks: [], pois,
  paths: paths.map((p) => (CUT[p.from] ? { ...p, cut: CUT[p.from] } : p)), wayside: wayside.map(bare), works, relief, brush, fences: { border: 0, known: fences }, grades: [yeojuLevels, shoreLevels, townLevels],
  bridgeStyles: [{ from: 54780, to: 54985, style: 'girder', rail: 'none' }, { from: 55230, to: 56300, style: 'weir' }, { from: 52500, to: 52610, style: 'girder', rail: 'none' }, { from: 58690, to: 58770, style: 'girder', rail: 'none' }, { from: 59490, to: 59585, style: 'girder', rail: 'none' }, { from: 62985, to: 63085, style: 'girder', rail: 'none' }, { from: 63700, to: 63760, style: 'girder', rail: 'none' }, { from: 66780, to: 67400, style: 'weir' }],
  noPoles: [[50060, 67900]], noGuard: [[50060, 67900]], noGazebo: [[50060, 67900]], noLone: [[50060, 67900]], noThicket: [[50060, 54790], [54960, 67900]],
  // 이름 없는 길과 작은 물길은 참고 자료에서 빛과 폭을 재어 따로 그린다(namhangang-67-land.ts). 자전거 거치대는 참고 자료에 보이지 않아 뺀다
  dropRoads: [{ from: 62180, to: 62300, lat: [-1, 64], reach: 80, names: ['여양로', '주내로', '청심로', ''] }, { from: 62080, to: 62180, lat: [-12, 60], reach: 70, names: ['여양로'] }, { from: 62300, to: 62850, lat: [-12, 95], reach: 100, names: ['주내로'] }, { from: 49960, to: 50050, lat: [-80, -7], names: ['양촌로', ''], own: true }, { from: 50050, to: 52640, lat: [-60, 30], names: ['양촌로'], own: true }, { from: 65300, to: 65480, lat: [-40, 60], names: ['강변유원지길'], own: true }, { from: 50050, to: 67900, lat: [-250, 250], names: ['', '거치대'], reach: 260, own: true }],
  hideBuildings: [],
  // 여주보 위의 왼쪽 물가. 지형표(15m 칸)의 물결꼴 물가 대신 참고 자료에서 20m 마다 잰 선을 쓴다
  banks: (shores as { side: number; edge: [number, number][] }[]).map(({ edge }) => ({ level: 33, from: 14, edge: edge.map(([s, l]) => [s, L(s, l)] as [number, number]) })),
};
/** 길에서 150m 안의 낱나무와 떨기: 참고 자료의 수관에서 잰 [지금 거리, 옆 거리, 키 m, 종류]. 큰 숲은 지형표의 숲 칸이 맡는다.
 *  g 넓은잎나무, y 어린 느티나무, s 버팀목 세운 어린나무, p 소나무, m 메타세쿼이아, b 둥근 떨기. 키는 수관의 반지름에서 어림했다 */
const KIND = { g: 'broad-tree', y: 'young-zelkova', s: 'sapling-cherry', m: 'spire' } as const;
/** 길가에 바짝 선 것은 줄기(떨기는 잎 끝)가 포장에서 떨어지게 조금 밀어 놓는다. 수관에서 잰 옆 거리는 30cm 안팎이 어림이다 */
let spans: [number, number][] | null = null;
const clear = (s: number, l: number, room: number) => { spans ??= paths.map((q) => [later(q.from), later(q.to)]); const p = paths[spans.findIndex(([a, b]) => s >= a && s <= b)]; return p?.l === undefined || p.r === undefined || l < p.l - room || l > p.r + room ? l : +(l < (p.l + p.r) / 2 ? p.l - room : p.r + room).toFixed(2); };
const grove = ([...planted, ...plaza.trees] as [number, number, number, string][]).map(([s, l0, h, k]) => [s, clear(s, l0, k === 'b' ? h * 0.8 + 0.2 : 0.8), (k === 'g' || k === 'p') && Math.abs(l0) <= 12.5 ? Math.min(h, 10.8) : h, k] as const).map(([s, l, h, k]): WaysideDef => k === 'b' ? green(s - h * 0.8, s + h * 0.8, l - h * 0.8, l + h * 0.8, h, 'bush') : k === 'p' ? trees(s - 0.2, s + 0.2, l, 1, h, 'redpine') : { kind: 'trees', from: s - 0.2, to: s + 0.2, lat: l, gap: 1, size: h, species: KIND[k as keyof typeof KIND], beside: true, stake: k === 's' && 'thin' });
/** 이포보 전망대 밑 잔디 광장: 모형(ipobo.py 의 park)이 바닥과 길, 돌 관람석을 모두 가졌다. 그 전에 임시로 깔아 둔 네모 포장과 길은 모형을 덮으므로 뺀다 */
const underPark = (w: WaysideDef) => { const [a, b] = [later(43390), later(43535)]; return (w.kind === 'pave' && w.mat === 'slab' && w.from > a && w.to < b && w.lat[0] >= 24) || (w.kind === 'path' && (w.mat === 'cream' || w.mat === 'namCream') && w.pts.every(([s, l]) => s > a && s < b && l >= 37)); };
/** 앞 구간의 길과 옆 띠를 갈림목 바닥(50.04km)에서 끝낸다. 갈림목은 이 구간이 그린다 */
const EDGE = later(50042), meet = <T extends { from: number; to: number }>(p: T): T => (p.to === later(50060) && p.from > later(49800) ? { ...p, to: EDGE } : p);
/** 63.0~63.11km 붉은 보도와 큰길 사이의 가로수. 키는 어림이다 */
const street: WaysideDef[] = [62988, 62996, 63003, 63010, 63040, 63047, 63054, 63061, 63069, 63077, 63085, 63093, 63101, 63109].map((s) => ({ kind: 'trees', from: s, to: s + 0.4, lat: 3.3, gap: 1, size: 6, species: 'young-zelkova', beside: true }));
/** 59.07~59.44km 물가: 고도 자료의 작은 둔덕이 물을 가린다. 참고 자료(204번)처럼 물까지 비스듬히 내린다 */
const shore: ReliefDef[] = [{ from: 59070, to: 59440, lat: [-16, -6], dy: -1.5, dig: true, fall: 4, ramp: 10 }];
/** 인증센터 둘레를 새로 잰 바닥(namhangang-plaza.json)이 덮는 옛 바닥(첫 점으로 가린다) */
const covers = new Set(plaza.covers), repaved = (w: WaysideDef) => w.kind === 'patch' && covers.has(`${w.xz[0][0]},${w.xz[0][1]}`);
/** 새 거리로 바꾼 앞 구간들의 정의에 50~67.6km 를 덧붙인다 */
export const southward = (d: SectionDef): SectionDef => {
  const q = onward(part), join = <T>(a?: T[], b?: T[]) => [...(a ?? []), ...(b ?? [])];
  return {
    // 준설토 언덕: 코페르니쿠스 30m 높이(2011~2015)에서 재고, 지금도 있는지는 참고 자료로 보았다. 181번 왼쪽은 지금 파내는 중이라 길에서 57~84m 의 비탈 뒤쪽만 남겼다
    ...d, mounds: [...(d.mounds ?? []), ...hills], deckWidths: { '여주대교|secondary': 14.6, '여주대교|cycleway': 8.4, '세종대교|trunk': 9.8, '여주북로|trunk': 9.8 }, steelDecks: [...(d.steelDecks ?? []), '여주대교', '세종대교', '여주북로'], deckPaint: [...(d.deckPaint ?? []), { from: later(59100), to: later(59320), color: '#24704f' }, { from: later(61900), to: later(62180), color: '#4f7f9e' }], subtitle: '팔당대교에서 여주 강천보까지', paths: join(d.paths?.map(meet), q.paths), wayside: [...join(d.wayside?.filter((w) => !underPark(w) && !repaved(w)).map((w) => ('from' in w && w.kind !== 'mown' ? meet(w) : w)), q.wayside), ...grove, ...street], works: join(d.works, q.works), relief: join(d.relief, [...q.relief ?? [], ...shore]), brush: join(d.brush, q.brush), bridgeStyles: join(d.bridgeStyles, q.bridgeStyles),
    pois: join(d.pois.map((p) => (p.id === 'runway' ? { ...p, text: '예전에 비상 활주로로 쓰던 넓고 곧은 콘크리트 길입니다. 여기서 강변을 따라 여주보로 갑니다.' } : p)), q.pois),
    noPoles: join(d.noPoles, q.noPoles), noGuard: join(d.noGuard, q.noGuard), noGazebo: join(d.noGazebo, q.noGazebo), noLone: join(d.noLone, q.noLone), noThicket: join(d.noThicket, q.noThicket),
    grades: join(d.grades, q.grades), dropRoads: [...join(d.dropRoads, q.dropRoads), ...(plaza.drops as unknown as NonNullable<SectionDef['dropRoads']>)], nudge: join(d.nudge, [SINWON, BELOW] /* 한 줄로 이으면 그 사이 21km 의 다른 보정(개군 등)을 0 으로 덮는다 */), tilts: [...TILTS, ...CERT_TILTS], clear: [...join(d.clear, plaza.clears as [number, number][][]), IPO_LAWN], crests: [ipoboCrest, yeojuCrest, gangcheonCrest], streams: join(d.streams, yeojuGround), banks: join(d.banks, q.banks), recover: cover, undergrowth: 19700,
  };
};
