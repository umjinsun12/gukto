import type { HanLineDef, HanMarkDef, HanPropDef, HanRailDef, HanShelfDef, HanStripDef, HanYardDef } from './hangang-parts';
import type { PathDef, ReliefDef, WaysideDef } from './types';

/** 참고 자료를 노선을 따라 펴서 읽은 구간을 통째로 새로 까는 도우미. 옆 거리는 모두 참고 자료에서 읽은 노선 기준 값이고,
 *  길 가운데(mid)를 노선에 맞추느라 둘레를 함께 옮긴다. 나무와 산울타리의 키는 참고 자료로 알 수 없어 어림이다 */
export type P = [number, number];
type W = WaysideDef;
export type Look = Pick<HanStripDef, 'hue'> & Partial<HanStripDef>;
export interface SkyPart {
  from: number; to: number; paths: PathDef[]; strips: HanStripDef[]; yards: HanYardDef[]; marks: HanMarkDef[]; lines: HanLineDef[]; rails: HanRailDef[]; props: HanPropDef[]; shelves: HanShelfDef[]; side: W[]; relief: ReliefDef[];
  /** 옛 자료의 곧은 물가(sheer) 대신 쓰는 물가의 옆 거리 [거리, 옆 거리]. 그 안쪽은 길과 거의 같은 높이의 둔치다 */ shore?: P[]; /** 물가 마당처럼 양 끝이 벽으로 끊긴 자리: 둔치가 앞뒤로 번지지 않는다 */ tight?: boolean; /** 비스듬한 물가를 잘게 나눠 계단지지 않게 하고, 둔치는 난간 밖에서 물가까지 비스듬히 내린다 */ smooth?: boolean;
  /** 옛 자료에서 이 옆 거리 안의 것을 비운다. 기본 [-24, 24] */ clear: P;
}
export const at = (p: P[], s: number) => { if (s <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (s <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (s - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
const steps = (a: number, b: number, d: number) => Array.from({ length: Math.max(1, Math.ceil((b - a) / d - 1e-6)) + 1 }, (_, i) => Math.min(b, a + i * d));
/** 늘 같은 값이 나오는 흩뜨림(0~1) */
const wob = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

export const CONC: Look = { hue: 'concrete', skin: 'pale', tint: '#b9b5aa' }, CLAYWALK: Look = { hue: 'orange', skin: 'pale', tint: '#bda28e' }, REDWALK: Look = { hue: 'red', skin: 'pale', tint: '#c4917a' }, TAR: Look = { hue: 'asphalt', skin: 'tarmac', tint: '#8d8a86' }, SOIL: Look = { hue: 'beige', skin: 'dirt', shade: 0.55 }, BLOCK: Look = { hue: 'concrete', skin: 'paver', shade: 0.9 };

/** 노란 방지턱의 칠. 바퀴가 잠기지 않게 길에 붙여 그린다 */
export const humpMark = (s: number, a: number, b: number, l = 3.6): HanMarkDef => ({ text: 'hump-y', s, lat: (a + b) / 2, w: b - a, l, turn: 0, color: '#e4e1d6', wear: 0.08 });
export function skyPart(from: number, to: number, mid: P[], road: [number, number, number, Partial<PathDef>?][], clear: P = [-24, 24]) {
  const m = (s: number) => at(mid, s), t = (s: number, l: number) => l - m(s);
  const q: SkyPart = { from, to, clear, paths: road.map(([a, b, h, o]): PathDef => ({ from: a, to: b, look: 'lone', l: -h, r: h, flatL: 7, flatR: 6, han: { base: 'asphalt', edge: 'white' }, ...o })), strips: [], yards: [], marks: [], lines: [], rails: [], props: [], shelves: [], side: [], relief: [] };
  /** 나란한 띠: [거리, 왼쪽 끝, 오른쪽 끝] 을 이은 바닥. 풀과 덤불도 함께 막는다 */
  const band = (look: Look, ...b: [number, number, number][]) => {
    const p: [number, number, number][] = []; for (let i = 1; i < b.length; i++) for (const s of steps(b[i - 1][0], b[i][0], 6).slice(i > 1 ? 1 : 0)) { const u = (s - b[i - 1][0]) / (b[i][0] - b[i - 1][0] || 1); p.push([s, t(s, b[i - 1][1] + (b[i][1] - b[i - 1][1]) * u), t(s, b[i - 1][2] + (b[i][2] - b[i - 1][2]) * u)]); }
    q.strips.push({ from: p[0][0], to: p[p.length - 1][0], lat: [Math.min(...p.map((e) => e[1])), Math.max(...p.map((e) => e[2]))], bounds: p, low: true, /* 뒤에 적은 바닥이 위에 놓인다. 먼 비탈에서는 땅 그물 위로 조금 더 든다 */ up: 0.008 + (q.strips.length % 16) * 0.003 + (Math.min(...p.map((e) => Math.abs(e[1] + e[2]) / 2)) > 9 ? 0.12 : 0), ...look });
    for (let i = 1; i < p.length; i++) q.side.push({ kind: 'pave', from: p[i - 1][0], to: p[i][0], lat: [Math.min(p[i - 1][1], p[i][1]) - 0.15, Math.max(p[i - 1][2], p[i][2]) + 0.15], mat: 'concrete', hidden: true, noLot: true } as W);
  };
  /** 비스듬한 오솔길: 가운데선 [거리, 옆 거리] 와 폭. 거리는 늘어나기만 한다 */
  const trail = (look: Look, w: number, ...p: P[]) => band(look, ...p.map(([s, l], i): [number, number, number] => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], k = Math.min(6, Math.hypot(1, (b[1] - a[1]) / (b[0] - a[0] || 1))); return [s, l - (w * k) / 2, l + (w * k) / 2]; }));
  /** 건널목. s 는 가운데, stops 는 멈춤 줄의 자리. rows 는 줄마다 가운데에서 떨어진 거리(보통 두 줄) */
  const zebra = (s: number, l0: number, l1: number, stops: number[] = [], rows = [-1.65, 1.65]) => {
    const n = Math.floor((l1 - l0) / 0.85); for (const d of rows) for (let i = 0; i <= n; i++) q.marks.push({ text: '=', s: s + d, lat: t(s, l0 + 0.25 + i * 0.85), w: 0.44, l: rows.length > 1 ? 2.7 : 3.8, turn: 0, wear: 0.12, low: true });
    const h = road.find((r) => s >= r[0] && s <= r[1])?.[2] ?? 2; for (const e of stops) q.marks.push({ text: '=', s: e, lat: e > s ? -h / 2 : h / 2, w: h - 0.5, l: 0.3, turn: 0, wear: 0.12 });
  };
  /** 노란 바탕에 흰 빗금을 친 과속방지턱 */
  const hump = (s: number, l0: number, l1: number) => { const h = road.find((r) => s >= r[0] && s <= r[1])?.[2] ?? 2, u = Math.max(-h, t(s, l0)), v = Math.min(h, t(s, l1)); q.marks.push(humpMark(s, u, v)); };
  /** 건널목 앞의 붉은 가로줄 칠 */
  const hatch = (a: number, b: number, w: number, l = 0) => q.lines.push({ from: a, to: b, lat: l, color: 'maroon', w, dash: [1, 1], fade: 0.55 });
  const hedge = (a: number, b: number, l0: number, l1: number, h = 0.8, leaf: 'dense' | 'clipped' | 'flower' | 'weedy' | 'hay' = 'dense') => { for (const s of steps(a, b, 6).slice(0, -1)) { const e = Math.min(b, s + 6); q.side.push({ kind: 'green', from: s, to: e, lat: [t((s + e) / 2, l0), t((s + e) / 2, l1)], h, leaf, sure: true } as W); } };
  const lawn = (a: number, b: number, l0: number, l1: number) => { for (const s of steps(a, b, 40).slice(0, -1)) { const e = Math.min(b, s + 40); q.side.push({ kind: 'mown', from: s, to: e, lat: [t((s + e) / 2, l0), t((s + e) / 2, l1)] } as W); } };
  /** 나무 하나하나: [거리, 옆 거리, 키] */
  const trees = (...p: [number, number, number][]) => p.forEach(([s, l, h], i) => q.side.push({ kind: 'trees', from: s, to: s + 0.5, lat: t(s, l), gap: 5, size: Math.min(h, Math.abs(t(s, l)) < 12.2 ? 10.2 : 14), species: h > 6.4 ? (i % 3 ? 'river-wide' : 'river-tree') : h > 5 ? 'broad-tree' : 'young-zelkova', ...(Math.abs(l) > 9 && h > 6.4 ? { back: true } : {}) } as W));
  /** 참고 자료에서 잎이 이어져 한 그루씩 가를 수 없는 숲 */
  const woods = (a: number, b: number, l0: number, l1: number, h = 9, gap = 6.5) => { let k = Math.round(a + l0 * 7); for (let s = a + gap / 2; s < b; s += gap) for (let l = l0 + gap / 2; l < l1; l += gap) { const [u, v, w] = [wob(k++), wob(k++), wob(k++)]; q.side.push({ kind: 'trees', from: s + (u - 0.5) * gap * 0.7, to: s + (u - 0.5) * gap * 0.7 + 0.5, lat: t(s, l + (v - 0.5) * gap * 0.6), gap: 5, size: Math.min(Math.abs(l) < 14.8 ? 10.2 : 14, h * (0.8 + w * 0.4)), species: k % 4 ? 'river-wide' : 'river-tree', back: true } as W); } };
  const prop = (type: HanPropDef['type'], s: number, l: number, o: Partial<HanPropDef> = {}) => q.props.push({ type, s, lat: t(s, l), ...o });
  const rail = (a: number, b: number, l: number, style: HanRailDef['style'], o: Partial<HanRailDef> = {}) => q.rails.push({ from: a, to: b, lat: t((a + b) / 2, l), style, edge: steps(a, b, 12).map((s): P => [s, t(s, l)]), ...o });
  return { q, t, band, trail, zebra, hump, hatch, hedge, lawn, trees, woods, prop, rail };
}

/** 참고 자료의 물가를 물가 벽과 평평한 둔치로 바꾼다 */
export const shoreRelief = (q: SkyPart): ReliefDef[] => (q.shore ?? []).slice(1).flatMap(([b, m], i): ReliefDef[] => { const [a, l] = q.shore![i]; const step = q.smooth ? Math.max(1, Math.min(60, (b - a) / Math.max(1, Math.ceil(Math.abs(m - l) / 0.5)))) : 60; return steps(a, b, step).slice(0, -1).flatMap((s): ReliefDef[] => { const e = Math.min(b, s + step), w = l + ((m - l) * ((s + e) / 2 - a)) / (b - a); return [q.smooth ? { from: s, to: e, lat: [-60, -12], dy: 0, sheer: w + 1.4, ease: true } : { from: s, to: e, lat: [-60, -12], dy: 0, sheer: w }, q.smooth ? { from: s, to: e, lat: [w - 40, w + 1.4], dy: -9, slope: 5.4, lean: 1, wet: true, ramp: 3 } : { from: s, to: e, lat: [w - 1, -7], dy: -0.25, wet: true, ramp: q.tight ? 0.5 : 6 }]; }); });
