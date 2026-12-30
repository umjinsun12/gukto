import type { SectionDef, WaysideDef } from '../sections/types';
import type { Route } from './route';

/** 나무 버팀목 막대가 땅에 닿는 자리. 포장, 경계석, 배수로를 밟지 않게 방향을 돌리고, 그래도 닿으면 그 막대만 덜 벌린다 */
export type StakeKind = 'stakes_wide' | 'stakes_mid' | 'stakes_tall' | 'three' | 'thin';
type Leg = { a: number; r: number };
const ring = (n: number, a0: number, r: number): Leg[] => Array.from({ length: n }, (_, k) => ({ a: a0 + (k * 2 * Math.PI) / n, r }));
/** 막대 끝이 땅에 닿는 방향(+x 에서 +z 쪽으로 잰 각)과 줄기에서의 거리(m). 앞의 셋은 scripts/assets/ara_lamps.py 의 값, 뒤의 둘은 wayside.ts 의 가는 막대 셋 */
export const LEGS: Record<StakeKind, Leg[]> = {
  stakes_wide: [...ring(4, -0.55, 2), ...ring(4, -0.95, 1.5)], stakes_mid: ring(4, -0.5, 1.6), stakes_tall: ring(4, -0.5, 1.25),
  three: [0, 1, 2].map((k) => ({ a: Math.PI / 2 - k * 2.09 - 0.5, r: 0.8 })), thin: [0, 1, 2].map((k) => ({ a: Math.PI / 2 - k * 2.09 - 0.5, r: 1.21 })),
};
/** 막대 굵기와 비탈에서 더 뻗는 몫 */
const ROOM = 0.14, CURB = 0.09;
type Strip = { from: number; to: number; a: number; b: number; soft: boolean; /** 길 폭이 옮겨 가는 이음매에서 그릴 때처럼 포장 끝을 따라 옮긴 옆 거리 */ at?: (s: number) => [number, number] };
type Path = Extract<WaysideDef, { kind: 'path' }>;

/** 막대를 세울 수 없는 자리인지 묻는 함수를 만든다. 흙길 안에 심은 나무는 그 흙길을 밟아도 된다 */
export function hardGround(def: SectionDef, route: Route, /** 지도에서 온 찻길과 산책로 */ road: (s: number, l: number, room: number) => boolean = () => false) {
  const cells = new Map<number, Strip[]>(), L = route.length, add = (q: Strip) => { if (q.from < 1) q.from -= 4; if (q.to > L - 1) q.to += 4; for (let c = Math.floor((q.from - 3) / 50); c <= Math.floor((q.to + 3) / 50); c++) { const l = cells.get(c); if (l) l.push(q); else cells.set(c, [q]); } };
  const paths: Path[] = [];
  for (const w of def.wayside ?? []) {
    if (w.kind === 'pave') add({ from: w.from, to: w.to, a: w.lat[0], b: w.lat[1], at: (s) => route.hugStrip(s, w.lat, w.from, w.to), soft: w.mat === 'dirt' || w.mat === 'soil' || w.mat === 'gravel' });
    else if (w.kind === 'prop' && w.type === 'curb') add({ from: w.s, to: w.to ?? w.s, a: w.lat - CURB, b: w.lat + CURB, soft: false, at: (s) => { const l = route.hug(s, w.lat, w.s, w.to ?? w.s); return [l - CURB, l + CURB]; } });
    else if (w.kind === 'path') paths.push(w);
  }
  /** 노선 거리 s0, 옆 거리 home 에 선 나무 둘레(3m)에서, 그 자리가 단단한 바닥인지 묻는 함수를 돌려준다. room 은 떨어져 있어야 할 거리 */
  return (s0: number, home: number) => {
    const near = (cells.get(Math.floor(s0 / 50)) ?? []).filter((q) => s0 > q.from - 3 && s0 < q.to + 3 && home > q.a - 3 && home < q.b + 3 && !(q.soft && home > q.a && home < q.b));
    const lines = paths.flatMap((w) => w.pts.slice(1).map((b, i) => ({ a: w.pts[i], b, h: w.w / 2 + 1.3 /* 그릴 때는 지도 위의 굽은 선으로 이어서 이만큼 벗어난다 */ }))).filter(({ a, b, h }) => s0 > Math.min(a[0], b[0]) - h - 3 && s0 < Math.max(a[0], b[0]) + h + 3 && home > Math.min(a[1], b[1]) - h - 3 && home < Math.max(a[1], b[1]) + h + 3);
    return (s: number, l: number, room = 0) => {
      const [e0, e1] = route.edge(s); if (l > e0 - room && l < e1 + room) return true;
      for (const q of near) if (s > q.from - room && s < q.to + room) { const [a, b] = q.at?.(s) ?? [q.a, q.b]; if (l > a - room && l < b + room) return true; }
      for (const { a: [as, al], b: [bs, bl], h } of lines) { const ds = bs - as, dl = bl - al, k = Math.min(1, Math.max(0, ((s - as) * ds + (l - al) * dl) / (ds * ds + dl * dl || 1))); if (Math.hypot(s - as - ds * k, l - al - dl * k) < h + room) return true; }
      return road(s, l, room);
    };
  };
}
export type Hard = ReturnType<typeof hardGround>;

/** turn 은 묶음을 돌리는 각, k 와 d 는 막대마다 벌어지는 폭에 곱하는 수와 따로 돌리는 각 */
export interface StakeFit { turn: number; k: number[]; d: number[] }
const STEP = Math.PI / 24;
/** 버팀목을 맞춘다. 먼저 묶음째 돌려 보고, 풀띠가 좁으면 막대를 하나씩 띠 쪽으로 돌린다. 줄기 둘레에 흙이 없으면 null */
export function fitStakes(hard: Hard, { kind, s, lat, size, turn }: StakeSet): StakeFit | null {
  const legs = LEGS[kind], n = legs.length, at = hard(s, lat);
  const reach = (t: number, g: Leg, d: number) => { for (let k = 1; k > 0.22; k -= 0.06) { const [ds, dl] = foot(g, t, size, k, d); if (!at(s + ds, lat + dl, ROOM)) return k; } return 0; };
  let best: StakeFit | null = null, score = -1; const none = legs.map(() => 0);
  const rate = (t: number, k: number[], d: number[], cost: number) => { const low = Math.min(...k), v = low * 3 + k.reduce((a, b) => a + b, 0) / n - cost; if (low > 0 && v > score) { score = v; best = { turn: t, k, d }; } return low; };
  for (let i = 0; i < 24; i++) { const t = turn + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * STEP; if (rate(t, legs.map((g) => reach(t, g, 0)), none, i * 0.004) === 1) break; }
  if (score < 2.4) for (let i = 0; i < 4; i++) {
    const t = turn + i * 3 * STEP, k: number[] = [], d: number[] = [];
    for (const g of legs) { let K = 0, D = 0, v = -1; for (let j = 0; j < 17; j++) { const e = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * STEP, q = reach(t, g, e), w = q - Math.abs(e) * 0.3; if (q > 0 && w > v) { v = w; K = q; D = e; } } k.push(K); d.push(D); }
    rate(t, k, d, 0.3);
  }
  return best;
}
/** 막대 끝의 자리: [노선 앞쪽으로, 오른쪽으로] m */
export function foot(g: Leg, turn: number, size: number, k: number, d = 0): [number, number] { const r = g.r * size * k, a = g.a + d - turn; return [-Math.sin(a) * r, Math.cos(a) * r]; }

/** 도형의 꼭짓점을 막대마다 정한 폭과 각으로 옮긴다. 줄기에 묶은 자리는 그대로 둔다 */
export function squeeze(P: { count: number; getX(i: number): number; getZ(i: number): number; setX(i: number, v: number): unknown; setZ(i: number, v: number): unknown }, kind: StakeKind, { k, d }: StakeFit) {
  if (k.every((q) => q === 1) && d.every((q) => q === 0)) return; const legs = LEGS[kind], R0 = 0.06;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (r < R0) continue;
    let near = 0, c0 = -2; legs.forEach((g, j) => { const c = (x * Math.cos(g.a) + z * Math.sin(g.a)) / r; if (c > c0) { c0 = c; near = j; } });
    const q = R0 + (r - R0) * k[near], a = Math.atan2(z, x) + d[near]; P.setX(i, Math.cos(a) * q); P.setZ(i, Math.sin(a) * q);
  }
}

export interface StakeSet { kind: StakeKind; s: number; lat: number; size: number; turn: number; /** 회색에 가까운 가는 막대(북한강 6·8·9번 어린 벚나무) */ grey?: boolean }
/** 길가 자료 한 줄에 딸린 버팀목 묶음들. 가는 어린 나무는 줄기에 바짝 묶은 굵은 막대 넷(지점 15) */
export function stakeSets(w: WaysideDef): StakeSet[] {
  if (w.kind === 'prop') return w.type === 'stakes' ? [{ kind: w.text === 'mid' ? 'stakes_mid' : 'stakes_wide', s: w.s, lat: w.lat, size: 1, turn: (w.s * 1.7) % 6.28 }] : [];
  if (w.kind !== 'trees' || !w.stake) return [];
  const slim = w.species === 'slim' || w.species === 'spire' || w.species === 'seapine', out: StakeSet[] = [];
  for (let s = w.from; s < w.to; s += w.gap) out.push(w.stake === 'thin' ? { kind: 'thin', s, lat: w.lat, size: 1, turn: 0 } : slim ? { kind: 'stakes_tall', s, lat: w.lat, size: Math.min(1.05, Math.max(0.7, w.size / 5)), turn: (s * 1.7) % 6.28 } : { kind: 'three', s, lat: w.lat, size: 1, turn: 0, grey: w.species === 'sapling-cherry' });
  return out;
}
