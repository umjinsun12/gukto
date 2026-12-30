import { grow, spot, type Work } from './namhangang-r33';
import type { SectionDef, WaysideDef } from './types';

/** 남한강 98~125km 에서 참고 자료와 다르던 자리(여섯 번째). look35 바깥에서 감싼다. 집 모형은 namhangang-r32e, 자리는 참고 자료, 높이는 참고 자료에서 어림했다 */
type P2 = [number, number];
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
type Tilt = NonNullable<SectionDef['tilts']>[number];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf, over: false });
const works = (look: string, from: number, to: number, lat: number, o: Record<string, unknown> = {}) => ({ type: 'east', look, from, to, lat, ...o }) as unknown as Work;
const is = (w: { from: number; to: number }, from: number, to: number) => Math.abs(w.from - from) < 0.5 && Math.abs(w.to - to) < 0.5;

/** 98.78km 집의 뜰은 길보다 1.4m 높다. 124.77km 집은 데크 옆 떨기 비탈 위에 있다 */
const TILTS: Tilt[] = [
  { p: [44531.3, 48325.8, 44533.3, 48321.1, 44536.0, 48317.8, 44539.7, 48316.6, 44542.1, 48318.6, 44545.9, 48324.4, 44551.3, 48332.8, 44550.3, 48334.2, 44535.7, 48341.2, 44529.8, 48333.8], fade: 1.5, bank: true, c: [44541.7, 48318.5, 63.5, 44550, 48333.6, 63.35, 44527.7, 48326.7, 63.6] },
  { p: [53832.0, 57826.3, 53815.6, 57835.9, 53810.7, 57828.7, 53810.3, 57816.6, 53827.6, 57811.6], fade: 6, bank: true, c: [53828.6, 57828, 77.1, 53816.5, 57832, 77, 53825.5, 57815.5, 77.1] },
  { p: [53828.9, 57801.3, 53814.3, 57803.1, 53811.9, 57782.9, 53826.5, 57781.1], fade: 6, bank: true, c: [53827.9, 57800.2, 75.8, 53815, 57801.8, 75.7, 53825.8, 57782.4, 75.8] },
];

/** 121.0km 세 갈래 길. 점은 참고 자료 그림의 칸(16.0714칸이 1m)이고 MID 가 그림 가운데의 세계 좌표다 */
const MID: P2 = [52031.92, 59583.21], px = (x: number, y: number): P2 => [(x - 450) / 16.0714, (y - 450) / 16.0714];
const WHITE = '#dcded8', YELLOW = '#c9a13a', BAND = '#75514c';
type Line = [string, number, number, P2[]];
const line = (color: string, w: number, dash: number, ...p: P2[]): Line => [color, w, dash, p.map((q) => px(...q))];
/** 화살표 머리: a 에서 b 로 좁아지는 세모를 다섯 토막으로 그린다. w 는 밑변(m) */
const head = (a: P2, b: P2, w: number): Line[] => [0, 1, 2, 3, 4].map((i) => line(WHITE, w * (1 - (i + 0.35) / 5), 0, [a[0] + ((b[0] - a[0]) * i) / 5, a[1] + ((b[1] - a[1]) * i) / 5], [a[0] + ((b[0] - a[0]) * (i + 1)) / 5, a[1] + ((b[1] - a[1]) * (i + 1)) / 5]));
/** 붉은 띠(폭 1.1m): 길턱의 꺾인 자리에서 뜨지 않게 네 가닥, 0.25m 토막으로 나눈다 */
const band = (p: P2[]): Line[] => [-1.5, -0.5, 0.5, 1.5].map((e) => line(BAND, 0.28, 0, ...p.slice(1).flatMap((b, i) => {
  const a = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4), o = (e * 0.275 * 16.0714) / L;
  return Array.from({ length: n + 1 }, (_, j): P2 => [a[0] + ((b[0] - a[0]) * j) / n - (b[1] - a[1]) * o, a[1] + ((b[1] - a[1]) * j) / n + (b[0] - a[0]) * o]);
})));
const ring = (...p: P2[]) => line(YELLOW, 0.14, 0, ...p, p[0]);
const JUNCTION = works('marks', 121000, 121060, 0, { mid: MID, lines: [
  ...band([[485, 122], [395, 262], [300, 402], [205, 572]]),
  // 정지선 앞의 두 차로: 왼쪽으로 꺾는 화살표와 곧은 화살표
  line(WHITE, 0.45, 0, [377.5, 531], [458, 575]), line(WHITE, 0.15, 0, [359, 673], [415, 557]), line(WHITE, 0.15, 0, [303, 790], [330, 735]), line(WHITE, 0.15, 0, [262, 894], [275, 855]),
  line(WHITE, 0.2, 0, [357.5, 635], [383, 582]), line(WHITE, 0.24, 0, [384.5, 582.5], [375, 577.5]), ...head([376, 578], [360, 570], 1.15),
  line(WHITE, 0.2, 0, [393, 655], [413.5, 613]), ...head([412.5, 615], [427, 585], 0.95),
  // 맞은편 차로의 정지선과 화살표, 갈림길의 정지선과 화살표
  line(WHITE, 0.45, 0, [448, 308], [490, 338]), line(WHITE, 0.2, 0, [516, 246], [497, 279]), ...head([498, 277], [481, 306], 0.95),
  line(WHITE, 0.45, 0, [316, 336], [278, 374]), line(WHITE, 0.2, 0, [232, 298], [264, 323]), ...head([262, 321.5], [287, 339], 0.95),
  line(WHITE, 0.15, 0, [205, 770], [250, 680]), line(WHITE, 0.2, 0, [168, 757], [168.5, 800]), ...head([168.4, 798], [169, 828], 0.95),
  // 돌아 나가는 길을 알려 주는 끊어진 줄, 갈림길의 가운데 줄, 빗금 섬의 테두리
  line(WHITE, 0.2, 0.8, [340, 354], [396, 366], [432, 368], [480, 364], [508, 350]), line(WHITE, 0.2, 0.8, [346, 358], [372, 398], [384, 430], [387, 478], [382, 518]),
  line(YELLOW, 0.13, 0, [40, 5], [318, 330]), line(YELLOW, 0.13, 0, [34, 11], [312, 335]),
  ring([264, 188], [416, 198], [552, 156], [426, 318]), ring([318, 212], [462, 206], [427, 290]), ring([370, 222], [436, 220], [422, 262]),
  ring([212, 306], [364, 456], [270, 640], [252, 420]), ring([272, 420], [342, 460], [287, 572]), ring([292, 446], [318, 462], [297, 510]),
] });
/** 갈림길 어귀의 아스팔트 */
const MOUTH: WaysideDef = { kind: 'patch', mat: 'asphalt', from: 121000, to: 121060, up: 0.07, xz: [([[-10, 165], [70, 245], [125, 310], [158, 380], [176, 450], [184, 540], [172, 620], [250, 640], [330, 470], [440, 270], [540, 90], [555, 8], [500, 62], [440, 88], [380, 97], [310, 94], [240, 74], [180, 40], [130, 0], [60, -80]] as P2[]).flatMap(([x, y]) => px(x, y).map((v, i) => Math.round((v + MID[i]) * 100) / 100))] };

const WAYSIDE: WaysideDef[] = [
  // 98.78km: 화단 위의 다듬은 소나무(2026-10 참고 자료). 마을길 어귀와 집으로 드는 길은 참고 자료의 자리와 폭
  ...grow('redpine', [98773, 8.2, 0.46], [98779.5, 8.6, 0.32], [98784.5, 8.4, 0.29], [98767.4, 8.4, 0.4]), green(98740, 98756, 9, 22, 1.2, 'thicket'),
  { kind: 'path', mat: 'namCream', w: 5, pts: [[98755.5, 3.1], [98755.5, 4.6], [98760.5, 12], [98765, 22.8], [98766, 35], [98766, 56]], ws: [12.5, 10, 4.8, 4.6, 3.4, 3], up: 0.08, snug: true },
  { kind: 'path', mat: 'concrete', w: 4.2, pts: [[98791.5, 2.8], [98789.2, 14.6]], up: 0.09, snug: true },
  // 118.88~118.9km: 왼쪽 갈래 길이 만나는 어귀. 두 길 사이의 풀 띠가 흙바닥에서 끊긴다
  { kind: 'patch', mat: 'bar', from: 118876, to: 118900, up: 0.11, xz: [([[318, 262], [345, 240], [385, 268], [430, 292], [480, 306], [520, 292], [552, 318], [540, 350], [560, 400], [535, 420], [505, 432], [465, 425], [425, 392], [370, 357], [330, 325]] as P2[]).flatMap(([x, y]) => [Math.round((x / 15 - 30 + 50702.3) * 100) / 100, Math.round((y / 15 - 30 + 59984) * 100) / 100])] },
  // 119.99km: 길과 비스듬한 비닐집 한 동
  { kind: 'vinyl', from: 119984, to: 119992, lat: 11, n: 1, w: 5.6, h: 2.7, cover: 'clear', roll: 0, line: [[51479.3, 60348.9], [51495.7, 60356.5]] },
  // 124.77km: 데크 오른쪽 비탈을 덮은 떨기
  ...([[4, 8, 1.3], [8, 12, 1.7]] as const).map(([a, b, h]): WaysideDef => ({ ...green(124735, 124802, a, b, h, 'thicket'), sure: true }) as WaysideDef), MOUTH,
  // 120.0km: 비닐집 앞의 맨흙 마당(2026-10 참고 자료)
  { kind: 'pave', from: 119999.5, to: 120013, lat: [2.4, 9.4], mat: 'loam' },
  // 120.03km: 앞은 검은 차광막, 뒤 여덟 걸음은 비치는 비닐이다(2026-10 참고 자료)
  ...([[120013.5, 120042, 'black'], [120042, 120051, 'clear']] as const).map(([from, to, cover]): WaysideDef => ({ kind: 'vinyl', from, to, lat: 4.75, n: 1, w: 5.4, h: 2.45, cover, roll: 0, wall: 0.24 })),
];
const WORKS: Work[] = [
  // 98.78km: 떼를 층층이 심은 화단. 길 쪽 비탈과 마을길 쪽 비탈을 한 줄로 감싼다
  { type: 'reach85', look: 'turfrows', from: 98764, to: 98788, lat: 6.6, rows: 13, w: 0.24, top: [[44530.4, 48325.4], [44532.4, 48320.6], [44535.4, 48317], [44539.8, 48315.6], [44542.9, 48318], [44546.7, 48323.9], [44552.1, 48332.3]] },
  spot('pole', 98766.5, 13, { h: 9 }), spot('pole', 114977, 3, { h: 9 }), spot('pole', 115008.5, 3, { h: 9 }),
  works('bluebeam', 116192, 116356, 2.1), JUNCTION, spot('pole', 119988, 3.1, { h: 9 }),
  // 119.98km: 비닐집 앞의 큰 돌무더기
  ...([[119986.5, 119992, 4], [119987, 119992, 5.4], [119986, 119989, 7.2], [119983.5, 119986.5, 9.4], [119981, 119984, 11.4], [119979, 119981.5, 13.6]] as const).map(([a, b, l]) => works('rocks', a, b, l, { h: 0.3 })),
];

function tend(w: WaysideDef): WaysideDef[] {
  // 118.67~119.1km: 뒤에 생긴 나란한 길도 자전거길과 같은 콘크리트다(2026-10 참고 자료)
  if (w.kind === 'path' && w.mat === 'dirt' && w.w === 2.6 && w.pts[0][0] > 118660 && w.pts[0][0] < 119000) {
    const first = w.pts[0][0] < 118880, pts: P2[] = first ? [...w.pts.filter((q) => q[0] < 118878), [118881, -4.28]] : [[118896.5, -4.3], ...w.pts.filter((q) => q[0] > 118903)];
    return [{ ...w, mat: 'concrete', pts }];
  }
  if (w.kind === 'trees' && is(w, 118884, 118884.4)) return [];
  if (w.kind === 'path' && w.mat === 'namCream' && (w.pts[0][0] === 98759 || w.pts[0][0] === 98760.5) && w.pts[0][1] < 3) return [];
  if (w.kind === 'vinyl' && (is(w, 119985, 119991) || is(w, 120017, 120032.6) || is(w, 120032.6, 120053))) return [];
  // 121.01km: 갈림길 어귀의 아스팔트를 덮던 숲을 물린다
  if (w.kind === 'green' && w.from === 120852 && w.to === 121020) return [{ ...w, to: w.leaf === 'grove' ? 121000 : 121003 }];
  if (w.kind === 'green' && w.leaf === 'thicket' && is(w, 120999, 121046)) return [{ ...w, lat: [5.6, 8] }];
  // 99.0km: 옹벽의 돌무늬를 가리던 잎을 걷는다
  if (w.kind === 'green' && w.leaf === 'thicket' && w.lat[0] === 3.35 && w.from > 98990 && w.from < 99020) return [];
  if (w.kind === 'green' && w.leaf === 'hedge' && is(w, 98768, 98785)) return [];
  if (w.kind === 'trees' && is(w, 98765, 98765.4) && w.lat === 6) return [];
  return [w];
}
function build(w: Work): Work[] {
  // 98.78km: 돌단이 아니라 줄지어 심은 잔디 비탈이다
  if (w.type === 'east' && w.look === 'stone-wall' && w.from > 98766 && w.from < 98770 && w.to === 98786) return [];
  if (w.type === 'east' && w.look === 'pole' && w.from === 98766) return [];
  // 124.67km: 찻길의 노란 두 줄이 3.2cm 떠 있던 것을 바닥에 붙인다
  if (w.type === 'east' && w.look === 'lane' && w.color === '#d0a23a' && w.from > 124200 && w.from < 124700) return [{ ...w, snug: true }];
  // 121.0km: 정지선 앞뒤의 가운데 줄은 JUNCTION 이 끊는다
  if (w.type === 'stripe' && w.color === YELLOW && w.from > 120950 && w.from < 121050) return [];
  return [w];
}
/** 121km 의 노란 두 줄은 어귀에서 끊긴다 */
const CENTER: Work[] = ([[120952, 120992, -1.9], [120992, 121017.5, -2], [121036, 121042, -2], [121042, 121092, -2.4]] as const).flatMap(([from, to, l]) => [0, 0.26].map((d) => ({ type: 'stripe', from, to, lat: l + d, w: 0.13, color: YELLOW }) as Work));
export const look36 = (d: SectionDef): SectionDef => ({ ...d, tilts: [...(d.tilts ?? []), ...TILTS], fences: d.fences && { ...d.fences, known: d.fences.known.map((f) => (is(f, 116192, 116538) ? { ...f, from: 116356 } : f)) }, wayside: [...(d.wayside ?? []).flatMap(tend), ...WAYSIDE], works: [...(d.works ?? []).flatMap(build), ...CENTER, ...WORKS] });
