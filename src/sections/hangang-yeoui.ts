import type { HanLineDef, HanMarkDef, HanRailDef, HanStripDef, HanYardDef, Hue } from './hangang-parts';
import type { PathDef, ReliefDef, WaysideDef } from './types';
import { YEOUI_FLOOR } from './hangang-yeoui-floor';

/** 여의도 앞(11.64~14.72km)의 지금 모습. 거리는 모두 옮긴 노선의 거리(m)이고, 옆 거리는 자전거길 가운데(hangang-trace.ts)에서 잰다.
 *  2010년대의 참고 자료(40~51번)는 하늘색 줄과 넓은 아스팔트지만, 참고 자료(2026-12-26 에 봄, 한 화소 12.5cm)에서는 폭 4.6m 의 두 차로가 이어지고 13.2km 부터 6m 로 넓어진다.
 *  가장자리 줄은 흰색이고, 13,615m 횡단보도부터 14,125m 까지만 하늘색이다. 왼쪽에는 주황 보도가 붙거나 풀띠를 두고 나란하다.
 *  붉은 줄무늬와 노란 띠, 횡단보도의 자리는 참고 자료에서 읽었다. 높이는 어림이다 */
export const YEOUI: [number, number] = [11640, 14720];
const P = (from: number, to: number, r: number, edge: 'white' | 'sky', walk: Hue | null, w = 0, o: Partial<PathDef> = {}): PathDef => ({ from, to, look: walk ? 'joint' : 'lone', asphalt: 'smooth', l: -r - w, r, flatL: r + w + 2, flatR: 4, han: { base: 'asphalt', edge, ...(walk ? { walk } : {}) }, ...o });
export const YEOUI_PATHS: PathDef[] = [
  P(11640, 11945, 2.3, 'white', 'orange', 1.9), P(11945, 12110, 2.3, 'white', null, 0, { flatL: 5, flatR: 9 }), P(12110, 12145, 2.3, 'white', null, 0, { flatL: 14, flatR: 12 }), P(12145, 12212, 2.3, 'white', null, 0, { flatL: 14, flatR: 24 }), P(12212, 12345, 2.3, 'white', null, 0, { flatL: 11, flatR: 14 }), P(12345, 12452, 2.3, 'white', null, 0, { flatL: 7.4, flatR: 3.4 }),
  P(12452, 12744, 2.3, 'white', 'orange', 2.1, { flatR: 4.4 }), P(12744, 12796, 2.4, 'white', null, 0, { flatL: 9 }), P(12796, 12844, 2.3, 'white', 'orange', 1.8, { flatL: 9 }), P(12844, 13036, 2.1, 'white', 'orange', 1.6), P(13036, 13068, 2.1, 'white', 'beige', 1.6), P(13068, 13099, 2.1, 'white', 'orange', 1.7), P(13099, 13165, 2.3, 'white', null, 0, { flatL: 7 }),
  P(13165, 13265, 3.4, 'white', null, 0, { flatL: 16.8, flatR: 6, han: { base: 'asphalt', edge: 'white', plain: true } }), P(13265, 13615, 3.15, 'white', null, 0, { flatL: 12, flatR: 6 }),
  P(13615, 13985, 3.05, 'sky', null, 0, { flatL: 10, flatR: 5 }), P(13985, 14062, 3.05, 'sky', null, 0, { flatL: 16, flatR: 44 }), P(14062, 14125, 3.05, 'sky', null, 0, { flatL: 10, flatR: 5 }), P(14125, 14566, 3.05, 'white', null, 0, { flatL: 6, flatR: 9 }), P(14566, 14720, 2.9, 'white', null, 0, { flatL: 14, flatR: 14 }),
];
const S = (from: number, to: number, a: number, b: number, hue: Hue, o: Partial<HanStripDef> = {}): HanStripDef => ({ from, to, lat: [a, b], hue, ...o });
export const YEOUI_STRIPS: HanStripDef[] = [
  // 자전거길 오른쪽에 붙은 주차장 찻길. 12,051m 부터는 붉은 바탕에 회색 네모가 엇갈려 박힌 노면이다(이어지는 바닥은 hangang-yeoui-floor.ts)
  S(11955, 12051, 2.45, 8.4, 'asphalt'), S(12051, 12114, 2.45, 8.7, 'red', { skin: 'check' }), S(12114, 12146, 2.45, 9, 'asphalt'),
  // 갈림길 앞에서 오른쪽으로 넓어지는 포장
  S(12643, 12688, 2.2, 4, 'asphalt'), S(13282, 13371, 3.3, 6, 'asphalt'),
  // 서강대교 밑 광장이 길가에 닿는 띠
  S(13988, 14060, -6.5, -3.15, 'concrete'),
  S(14240, 14600, 6.2, 8.4, 'beige', { skin: 'dirt' }),
];
const line = (from: number, to: number, lat: number, color: HanLineDef['color'], w = 0.12, dash?: [number, number]): HanLineDef => ({ from, to, lat, color, w, ...(dash ? { dash } : {}) });
/** 붉은 줄무늬를 칠한 자리 */
const RED: [number, number, number, (1 | -1)?][] = [[12127, 12134, 1.95, 1], [12162, 12178, 1.95, 1], [12698, 12745, 1.95, 1], [12757, 12765, 1.95, 1], [12803, 12823, 1.95, -1], /* 13.3km 부터는 참고 자료에서 잰 자리 */ [13317.2, 13326.9, 2.7], [13342.3, 13354.1, 2.7], [13489, 13496, 2.7], [13502.6, 13512, 2.7], [13697.8, 13703.6, 2.7], [13713, 13718.6, 2.7], [13730.2, 13735.8, 2.7], [13748.8, 13754.4, 2.7], [13844.1, 13849.8, 2.7], [13863, 13868.7, 2.7], [13979.9, 13985.6, 2.7], [13998.6, 14004.3, 2.7], [14096.6, 14102.3, 2.7], [14130, 14140.7, 2.7], [14155.3, 14167.3, 2.7], [14187.9, 14199.4, 2.7], [14213.2, 14225.3, 2.7], [14249.5, 14260.5, 2.7], [14275.3, 14287.6, 2.7], [14331.4, 14339.4, 2.7], [14355.1, 14366.8, 2.7], [14401.9, 14413.6, 2.7], [14429.3, 14442, 2.7], [14636.9, 14645.5, 2.7], [14669.2, 14706.8, 2.7]];
export const YEOUI_LINES: HanLineDef[] = [
  ...RED.flatMap(([a, b, r, one]) => (one ? [one] : [-1, 1]).map((k) => line(a, b, k * (r / 2 + 0.06), 'maroon', r - 0.2, [0.9, 0.35]))),
  // 13.17~13.28km: 두 차로 사이의 노란 빗금 자리
  line(13165, 13282, 0, 'yellow'), line(13165, 13225, 1.5, 'yellow'), line(13225, 13262, 1.15, 'yellow'),
];
const K = (text: string, s: number, lat: number, w: number, l: number, turn: 0 | 180 = 0, wear = 0.25, color?: string): HanMarkDef => ({ text, s, lat, w, l, turn, wear, ...(color ? { color } : {}) });
/** 한 줄 횡단보도 */
const zebra = (x: number, r: number): HanMarkDef[] => Array.from({ length: Math.floor((2 * r) / 0.82) + 1 }, (_, i) => K('=', x, -r + i * 0.82, 0.44, 4.4));
export const YEOUI_MARKS: HanMarkDef[] = [
  ...([[11957.3, 2.1], [12180.8, 2.1], [12246, 2.1], [12322, 2.1]] as const).flatMap(([s, r]) => zebra(s, r)),
  // 참고 자료에서 잰 자리: [줄마다 앞끝과 뒤끝], 멈춤선 오른쪽 차로·왼쪽 차로
  ...([
    [[[12783.4, 12786.2], [12786.7, 12789.5]], 0, 12793.4], [[[13330.3, 13334.1], [13334.6, 13338.4]], 13321.2, 13354.1], [[[13384.7, 13388.4], [13388.9, 13392.7]], 13381.4, 13395.8], [[[13499, 13502]], 13495.8, 13505], [[[13530.7, 13533.4], [13533.9, 13536.6]], 13528, 13539.4],
    [[[13607.9, 13611.7], [13612, 13615.8]], 13604.9, 13618.8], [[[13706.9, 13709.9]], 13703.6, 13712.8], [[[13739.2, 13742.1], [13742.5, 13745.4]], 13736.1, 13748.6], [[[13853.5, 13856.3], [13856.7, 13859.6]], 13850, 13862.8], [[[13989.1, 13992], [13992.2, 13995.2]], 13985.8, 13998.3],
    [[[14087.1, 14090.1], [14090.4, 14093.3]], 0, 14096.4], [[[14145.4, 14148.3], [14148.6, 14151.4]], 14142.2, 14154.7], [[[14203.5, 14206.3], [14206.7, 14209.5]], 14200.1, 14212.7], [[[14265.6, 14268.4], [14268.8, 14271.6]], 14263.1, 14274.3], [[[14345.3, 14348], [14348.5, 14351.3]], 14342, 14354.3],
    [[[14417.6, 14421.3], [14421.8, 14425.5]], 14414.6, 14428.4], [[[14653.3, 14657], [14657.5, 14661.3]], 14648.6, 14665.8], [[[14715.1, 14718.9], [14719.3, 14723]], 14710.3, 14734.5],
  ] as [[number, number][], number, number][]).flatMap(([rows, right, left]) => { const r = rows[0][0] < 13000 ? 2.2 : 2.8; return [...rows.flatMap(([a, b]) => Array.from({ length: Math.floor((2 * r) / 0.82) + 1 }, (_, i) => K('=', (a + b) / 2, -r + i * 0.82, 0.44, (b - a) * 1.25))), ...(right ? [K('=', right, r / 2 + 0.05, r - 0.3, 0.45)] : []), K('=', left, -r / 2 - 0.05, r - 0.3, 0.45)]; }),
    // 노란 띠
  ...([[11944.1, 4], [12049.4, 4], [12302, 4], [12341, 4], [12797.9, 4], [12824.5, 4], [13689.6, 5.6], [13722.3, 5.6], [13762.6, 5.6], [13836.4, 5.6], [13876.6, 5.6], [13972, 5.6], [14012.2, 5.6], [14110.3, 5.6]] as const).map(([s, w]) => K('hump-y', s, 0, w, 3.6, 0, 0.08, '#e4e1d6')),
  ...Array.from({ length: 58 }, (_, i) => K('=', 13167 + i * 1.95, 0.68, 1.2, 0.13, 0, 0.3, '#c79a3a')),
  // 두 방향 화살표
  ...[11660, 11790, 11930, 12110, 12280, 12500, 12550, 12600, 12655, 12850, 12980, 13085, 13125, 13185, 13250, 13470, 13585, 13780, 13890, 13960, 14030, 14175, 14250, 14385, 14450, 14510, 14560].flatMap((s) => { const w = s > 13200 ? 1.5 : 1.1; return [K('^', s, -w, 0.72, 2.9, 180, 0.35), K('^', s, w, 0.72, 2.9, 0, 0.35)]; }),
];
/** 보도와 흙길 사이의 키 작은 산울타리(14.24~14.6km) */
export const YEOUI_GREEN: WaysideDef[] = [
  /* 갈림길과 마당 어귀의 포장 */ ...([[12744, 12796, -9, -2.3], [12146, 12208, 2.3, 14], [12134, 12420, -7.4, -2.3], [12241, 12284, 2.3, 9], [12304, 12341, 2.3, 9], [13036, 13100, -7, -2.3], [13313, 13346, -9, -3.2], [13370, 13410, 3.2, 8], [13985, 14062, -9, -3], [14008, 14062, 3, 12]] as const).map(([from, to, a, b]): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat: 'concrete', hidden: true })),
  /* 새 띠 위에는 풀이 돋지 않는다 */ ...YEOUI_STRIPS.map((q): WaysideDef => ({ kind: 'pave', from: q.from, to: q.to, lat: q.lat, mat: 'concrete', hidden: true })),
  { kind: 'green', from: 14240, to: 14600, lat: [3.7, 5.4], h: 0.95, leaf: 'hedge', sure: true } as WaysideDef];
/** 옮긴 노선의 거리로, 지금 모습에서 사라진 옛 줄과 글씨를 뺀다 */
/** 새 보도와 겹치는 옛 풀숲은 바깥으로 물리고, 넓어진 길 안에 들어온 낮은 기둥과 막이 블록은 가장자리로 옮긴다 */
export const refit = (q: WaysideDef): WaysideDef => {
  /* 주차장 찻길이 꺾이는 자리 */ if (q.kind === 'green' && q.from === 12156 && q.lat[0] > 0) return { ...q, from: 12210 };
  if (q.kind !== 'green' || q.to <= YEOUI[0] || q.from >= YEOUI[1]) return q;
  const wide = Math.max(...[...YEOUI_PATHS.filter((p) => p.to > q.from + 0.5 && p.from < q.to - 0.5).map((p) => -p.l!), ...YEOUI_STRIPS.filter((p) => p.lat[1] < 0 && p.to > q.from + 0.5 && p.from < q.to - 0.5).map((p) => -p.lat[0])]) + 0.2;
  return q.lat[1] < 0 && q.lat[1] > -wide && q.lat[0] < -wide - 0.4 ? { ...q, lat: [q.lat[0], -wide] } : q;
};
/** 넓은 길에 맞춘 난간: 짙은 말뚝에 줄(12.35~12.7km)과 낮은 턱은 지금 보이지 않는다 */
export const refitRail = (q: HanRailDef): HanRailDef[] => q.from === 12346 && q.style === 'rope' || q.from === 12761 && q.style === 'curb' ? [] : q.style === 'stopper' && q.from > 13165 && q.to < 13320 ? [{ ...q, to: 13335, lat: 3.75, edge: [[13171, 3.75], [13264, 3.75], [13290, 6.15], [13335, 6.3]] as [number, number][] }] : q.style === 'stub' && q.from > 11900 && q.to < 12000 ? [{ ...q, to: 11954 }] : [q];
export const outside = (q: { from: number; to: number }) => q.to <= YEOUI[0] || q.from >= YEOUI[1];

/** 지금 참고 자료와 다른 옛 바닥색과 줄 색(옮긴 노선의 거리).
 *  - 0.034~1.126km: 콘크리트와 베이지로 보이던 길은 지금 흰 가장자리 줄이 있는 아스팔트다. 337~377m 다리만 갈색 판이다
 *  - 7.648~7.948km(27번)와 22.462~22.818km(78번), 30.63~32.09km(105~109번): 붉은 빛은 옛 포장이거나 노을빛이고, 지금은 앞뒤와 같은 회색이다
 *  - 31.54~32.41km(107~109번)의 갈색과 주황 보도는 지금 모래빛이다
 *  - 3.168km 뒤의 하늘색 가장자리 줄은 지금 흰색이다(400~700m 마다 확인). 여의도의 13.615~14.125km 와 줄무늬가 있는 1.316~1.383km 만 하늘색이다 */
export const RECENT: { from: number; to: number; base?: Hue; walk?: Hue; edge?: 'white' }[] = [
  { from: 34, to: 335, base: 'asphalt', edge: 'white' }, { from: 368, to: 1126, base: 'asphalt', edge: 'white' }, { from: 7600, to: 7990, base: 'asphalt', walk: 'orange', edge: 'white' }, { from: 22400, to: 22900, base: 'asphalt', edge: 'white' }, { from: 1125, to: 1228, edge: 'white' }, { from: 30600, to: 31540, base: 'asphalt' }, { from: 32740, to: 33260, edge: 'white' }, { from: 31540, to: 32410, base: 'asphalt', walk: 'beige' },
];

/** 참고 자료에서 읽은 자리: 틀의 원점에서 동쪽, 남쪽 m */
type ES = [number, number];
const face = (es: ES[]) => es.map(([e, s]): [number, number] => [-s, e]);
const band = (pts: ES[], half: number): ES[] => { const side = (k: 1 | -1) => pts.map(([x, y], i): ES => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / L) * half * k, y + ((b[0] - a[0]) / L) * half * k]; }); return [...side(1), ...side(-1).reverse()]; };
const FORK: [number, number] = [-9785.9, 1805.7], PLAZA: [number, number] = [-8622.8, 1828.8];
const at = (o: [number, number], es: ES[]) => es.map(([e, s]): [number, number] => [o[0] + e, o[1] + s]);
const TRACK: ES[] = [[11, 16.5], [5, 11.5], [-5, 7.6], [-15, 7.4], [-24, 11.5], [-31, 20], [-37, 30], [-42.5, 40], [-47, 49]];
export const YEOUI_YARDS: HanYardDef[] = [
  ...YEOUI_FLOOR,
  // 12.76km 세 갈래: 북동쪽으로 갈라져 약 100m 를 돌아 12,867m 에서 다시 만나는 길
  { s: [12735, 12880], at: FORK, dir: 0, faces: [
    { poly: face([[-4, -18.5], [4, -13.5], [10, -9.8], [18, -6], [19.5, -0.05], [13, -2.65], [8.6, -2.75], [5.2, -0.65], [3.5, 3.4], [3.2, 6], [0, 6], [-1, -4], [-1.5, -10], [-5, -16]]), hue: 'asphalt' },
  ] },
  { s: [12735, 12880], at: [0, 0], dir: 0, ways: [
    { pts: at(FORK, [[2, -12.2], [6.5, -9.4], [15, -5.2], [25, 0], [34, 4.6], [43, 9.4], [52, 13.2], [59, 16.8], [63.6, 21], [65.8, 27], [65.9, 30.6]]), bands: [{ lat: [-2.3, 2.3], hue: 'asphalt', edge: 'white', line: true }] },
  ] },
  // 13.99~14.06km 서강대교 밑: 왼쪽 콘크리트 광장과 갈라지는 산책로, 오른쪽 주차장과 파란 두 줄 트랙
  { s: [13960, 14090], at: PLAZA, dir: 0, faces: [
    { poly: face([[-50, -23], [-50, -28], [-36, -28], [-33, -26], [-10, -19], [5, -12.2], [14, -8.4], [22, -16], [26, -14], [22, 0], [19.6, 5.6], [0.8, -3.4], [-18, -11.2], [-37.5, -19.6]]), hue: 'concrete' },
    { poly: face([[-42, -28], [-37.6, -28], [-32, -48], [-36.4, -48]]), hue: 'concrete' }, { poly: face([[-36, -31], [-34, -28.3], [24, -33.8], [24, -36.6]]), hue: 'concrete' },
    { poly: face([[-26, -7.6], [-18, -3.8], [0, 4], [16, 12.4], [8, 25], [-6, 48], [-52, 48], [-42, 24], [-31, 3]]), hue: 'asphalt' },
    { poly: face(band(TRACK, 2.6)), color: '#4a7da6', up: 0.02 },
  ], lines: [-2.45, 0, 2.45].map((o) => { const b = band(TRACK, Math.abs(o) || 0.001), n = TRACK.length; return { pts: face(o < 0 ? b.slice(n) : b.slice(0, n)), color: 'white' as const, w: 0.1 }; }) },
  // 13.21km 인증 부스가 선 회색 벽돌 바닥(2014-03 참고 자료, 2026-12 참고 자료). 둘레에 밝은 경계돌
  { s: [13190, 13240], at: [0, 0], dir: 0, faces: [
    { poly: ([[-9411.75, 1708.6], [-9407, 1706.2], [-9405.3, 1708.6], [-9410.2, 1711.7]] as const).map(([x, z]): [number, number] => [-z, x]), color: '#c9c6bd' },
    { poly: ([[-9411.45, 1708.7], [-9407.1, 1706.5], [-9405.7, 1708.5], [-9410.15, 1711.35]] as const).map(([x, z]): [number, number] => [-z, x]), skin: 'slab', up: 0.03 },
  ] },
];
/** 참고 자료에서 길과 이어진 평평한 바닥: 주차장, 편의점 둘레, 마당(높이는 어림) */
export const YEOUI_RELIEF: ReliefDef[] = [{ from: 12026, to: 12226, lat: [10, 44], dy: 0, ramp: 8 }, { from: 12236, to: 12346, lat: [6, 18], dy: 0, ramp: 6 }, { from: 12116, to: 12346, lat: [-42, -9], dy: 0, ramp: 10 }, { from: 13034, to: 13070, lat: [-18, -9], dy: 0, ramp: 6 }];
/** 갈림길이 난 자리의 옛 띠와 풀숲(12.71~12.83km 왼쪽)은 뺀다 */
export const gone = (q: { from: number; to: number; lat: number | [number, number] }) => { const l = typeof q.lat === 'number' ? q.lat : (q.lat[0] + q.lat[1]) / 2; return q.from >= 12700 && q.to <= 12835 && l < -4 && l > -16; };
