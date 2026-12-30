import { floorOn } from './hangang-floor';
import { HAN_TRACE } from './hangang-trace';
import type { HanMarkDef, HanYardDef, HanStripDef, Hue } from './hangang-parts';
import type { PathDef, WaysideDef } from './types';

/** 서래섬 옆(75~76번, 21.55~22.34km)의 지금 모습. 두 방향 자전거길이 폭 1.5m 안팎의 풀 띠를 사이에 두고 나란하고, 노선은 오른쪽 길을 따른다. 왼쪽은 회색 블록 보도다.
 *  참고 자료(2026-12-26 에 봄, 한 화소 12.5cm)를 노선을 따라 펴서 읽은 거리와 옆 거리(m, 오른쪽 +)이고, 풀의 키는 참고 자료 75·76 으로 어림했다 */
export const SEORAE: [number, number] = [21556, 22338];
const [A, B] = SEORAE;
export const SEORAE_PATHS: PathDef[] = [{ from: A, to: B, look: 'lone', l: -1.5, r: 1.5, flatL: 14.5, flatR: 6, seen: [75, 76], han: { base: 'asphalt', edge: 'white', plain: true } }];
const S = (from: number, to: number, a: number, b: number, hue: Hue, o: Partial<HanStripDef> = {}): HanStripDef => ({ from, to, lat: [a, b], hue, ...o }), BLOCK = { skin: 'paver', shade: 0.92 } as const;
/** 흰 횡단보도가 두 길을 함께 건너는 자리. 그 앞뒤로 길 사이와 길가가 블록이다(76번 자료의 어귀) */
const CROSS = [21606, 21694, 21702, 21720, 21728, 21834, 21862, 21909, 21981, 22104, 22111, 22118];
/** 노란 방지턱 */
const HUMPS = [21590, 21630.5, 21675, 21745, 21814, 21883.5, 21921, 21962, 22002, 22069, 22133, 22200, 22219, 22274];
export const SEORAE_STRIPS: HanStripDef[] = [
  S(A, B, -5.85, -2.85, 'asphalt', { edge: 'white' }), S(21612, B, -13, -7.4, 'concrete', BLOCK),
  ...([[21688, 21732], [21828, 21838], [21857, 21867], [21904, 21914], [21976, 21986], [22099, 22123]] as const).flatMap(([a, b]) => [S(a, b, -7.4, -5.85, 'concrete', BLOCK), S(a, b, -2.85, -1.5, 'concrete', BLOCK), S(a, b, 1.5, 5, 'concrete', BLOCK)]),
];
const K = (text: string, s: number, lat: number, w: number, l: number, o: Partial<HanMarkDef> = {}): HanMarkDef => ({ text, s, lat, w, l, turn: 0, wear: 0.3, ...(lat < -2 ? { up: 0.035 } : {}), ...o });
export const SEORAE_MARKS: HanMarkDef[] = [
  ...HUMPS.flatMap((s) => [-4.35, 0].map((lat) => K('hump-y', s, lat, 2.7, 3.4, { wear: 0.08, color: '#e4e1d6' }))),
  ...CROSS.flatMap((s) => [-4.35, 0].flatMap((c) => [-1.1, -0.36, 0.38, 1.12].map((d) => K('=', s, c + d, 0.4, 3)))),
  ...[21650, 21765, 21848, 21940, 22035, 22085, 22160, 22240].flatMap((s) => [K('^', s, 0, 0.6, 2.6), K('^', s + 7, -4.35, 0.6, 2.6, { turn: 180 })]),
];
const { between, YARD } = floorOn(HAN_TRACE.find((q) => q.from === 21500)!);
/** 옛 단면에서 넘어오는 자리: 오른쪽 공원 찻길은 비껴 멀어지고, 왼쪽 보도는 바깥으로 벌어진다 */
export const SEORAE_YARDS: HanYardDef[] = [YARD([21546, 21616], { faces: [
  { poly: between([[21554, 3.3], [21566, 4.2], [21578, 5.6], [21590, 7.4]], [[21554, 8.9], [21566, 9.2], [21578, 10.2], [21590, 11.6]]), hue: 'asphalt' },
  { poly: between([[21554, -7.6], [21575, -9.8], [21595, -11.8], [21613, -13]], [[21554, -5.9], [21575, -7.1], [21595, -7.4], [21613, -7.4]]), hue: 'concrete', skin: 'paver' },
] })];
type W = WaysideDef;
const holes = [...CROSS].map((s): [number, number] => [s - 3, s + 3]), green = (from: number, to: number, a: number, b: number, h: number, leaf: 'turf' | 'weedy'): W[] => {
  let x = from; const out: W[] = []; for (const [p, q] of [...holes, [to, to] as [number, number]]) { if (p <= from) continue; if (p - x > 2) out.push({ kind: 'green', from: x, to: Math.min(p, to), lat: [a, b], h, leaf }); x = Math.max(x, q); } return out;
};
/** 두 길 사이와 보도 앞의 낮은 풀. 참고 자료에서는 무릎 아래다 */
const hide = (from: number, to: number, a: number, b: number): W => ({ kind: 'pave', from, to, lat: [a, b], mat: 'concrete', hidden: true });
export const SEORAE_SIDE: W[] = [/* 길과 보도 위에는 풀을 심지 않는다 */ hide(A, B, -6, -2.7), hide(21612, B, -13.1, -7.3), ...CROSS.flatMap((s) => [hide(s - 4, s + 4, -7.6, 5)]), { kind: 'mown', from: 21612, to: B, lat: [-32, -13.1] }, /* 길과 주차장 사이에 선 작은 나무. 키는 어림이다 */ ...[21762, 21785, 21808, 21826, 21846, 21995, 22012, 22034, 22052, 22078, 22092, 22138, 22158, 22176, 22188].map((s, i): W => ({ kind: 'trees', from: s, to: s + 0.5, lat: 3.9 + (i % 3) * 0.3, gap: 5, size: 4.4 + (i % 4) * 0.4, species: i % 2 ? 'young-zelkova' : 'broad-tree' })), ...green(A + 4, B, -2.6, -1.8, 0.16, 'turf'), ...green(A + 4, B, -7.1, -6.15, 0.16, 'turf'), { kind: 'mown', from: A, to: B, lat: [1.6, 9] }, { kind: 'mown', from: A, to: B, lat: [-7.4, -5.9] }, { kind: 'mown', from: A, to: B, lat: [-2.85, -1.5] }];
const within = (a: number, b: number) => a < B && b > A;
/** 옛 자료에서 새로 적은 범위를 비운다. 왼쪽 13m, 오른쪽 15m 안의 것만 */
export const offSeorae = <T extends { from: number; to: number; lat?: number | [number, number] }>(q: T): T[] => {
  if (!within(q.from, q.to) || q.lat === undefined) return [q];
  const [a, b] = typeof q.lat === 'number' ? [q.lat, q.lat] : q.lat; if (b < -13.2 || a > 15 || (typeof q.lat === 'number' && Math.abs(q.lat) > 8)) return [q];
  return [...(q.from < A ? [{ ...q, to: A }] : []), ...(q.to > B ? [{ ...q, from: B }] : [])];
};
export const inSeorae = (s: number) => s > A && s < B;
