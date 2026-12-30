import type { WorkDef } from '../world/namhangang-works';
import table from './namhangang-moved.json';
import type { PathDef, SectionDef, WaysideDef } from './types';

/** 남한강 노선의 거리 바꿈. 받은 노선이 두 줄로 나뉜 자전거길 네 곳에서 반대쪽(상행) 줄을 타고 있어 바른(하행) 줄로 옮겼다(scripts/routes/namhangang.json 의 swap).
 *  노선이 조금 길어지고 시작점도 2.8m 앞으로 나와 거리가 밀린다. 손으로 적은 거리는 모두 옮기기 전 거리(OLD)이고, 여기 now() 로만 새 거리로 바꾼다.
 *  표(namhangang-moved.json)는 가공 스크립트가 노선과 함께 만든다. 지점, 인증센터, 고도는 좌표와 route.json 에서 나오므로 따로 바꿀 것이 없다 */
const MOVED = table.moved as [number, number][];
export function now(old: number): number {
  if (old <= 0) return 0; const m = MOVED; if (old <= m[0][0]) return old + m[0][1] - m[0][0];
  for (let i = 1; i < m.length; i++) if (old <= m[i][0]) { const [a, x] = m[i - 1], [b, y] = m[i]; return x + ((old - a) / (b - a)) * (y - x); }
  const [a, x] = m[m.length - 1]; return old + x - a;
}
const range = <T extends { from: number; to: number }>(l: T[]) => l.map((q) => ({ ...q, from: now(q.from), to: now(q.to) }));
export const nowRange = range;

type Lanes = { from: number; to: number; back: [number, number][] };
/** 첫째와 둘째 곳은 참고 자료에 모양이 보인다. 양 끝은 두 줄 사이가 빗금 친 포장이고 그 안쪽만 풀밭이며, 줄마다 양쪽에 흰 줄이 있다. 값은 풀밭이 시작하고 끝나는 거리(어림) */
const NOSE: ([number, number] | undefined)[] = [[now(2528), now(2546.6)], [now(2838), now(2913)], undefined, undefined, [2956.5, 2966], [3594, 3614]];
/** 받은 노선에는 없지만 참고 자료에 보이는 짧은 갈림 두 곳(지금 거리). 풀밭은 10m, 20m 뿐이다 */
const SHORT: Lanes[] = [{ from: 2941, to: 2988, back: [[2941, 0], [2956.5, -2.8], [2966, -3.1], [2988, 0]] }, { from: 3581, to: 3631, back: [[3581, 0], [3594, -2.7], [3603, -2.9], [3614, -2.5], [3631, 0]] }];
const backAt = (q: Lanes, s: number) => { const b = q.back; let i = 1; while (i < b.length - 1 && b[i][0] < s) i++; const [[a, x], [c, y]] = [b[i - 1], b[i]]; return x + (y - x) * Math.min(1, Math.max(0, (s - a) / (c - a))); };
/** 빗금 자리에서는 반대쪽 줄이 꺾이지 않고 풀밭 앞까지 부드럽게 벌어지게 한다 */
const eased = (q: Lanes, nose?: [number, number]): Lanes => {
  if (!nose) return q; const [a, b] = nose, soft = (t: number) => t * t * (3 - 2 * t), first = q.back[0], last = q.back[q.back.length - 1], step = (from: number, to: number) => { const n = Math.ceil((to - from) / 2); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
  return { ...q, back: [first, ...step(first[0], a).slice(1).map((s): [number, number] => [s, backAt(q, a) * soft((s - first[0]) / (a - first[0]))]), ...q.back.filter(([s]) => s > a + 1 && s < b - 1), ...step(b, last[0]).slice(0, -1).map((s): [number, number] => [s, backAt(q, b) * soft((last[0] - s) / (last[0] - b))]), last] };
};
/** 두 줄로 나뉜 곳(새 거리). back 은 반대쪽 줄의 [거리, 옆 거리]. 줄마다의 폭 2m 는 OSM 의 width 이고, 갈라지는 자리의 모양은 참고 자료에 없어 어림이다 */
const LANES = [...(table.lanes as Lanes[]), ...SHORT].map((q, i) => eased(q, NOSE[i])), LANE = 2, TIP = 4;
const wide = (l: (typeof LANES)[number]) => Math.max(...l.back.map(([, v]) => -v));
/** 빗금 자리에서 넓은 길의 값 v 를 풀밭 앞의 값(반대쪽 줄에서 d 만큼 옮긴 자리)까지 부드럽게 옮긴다. 풀밭 옆에서는 반대쪽 줄을 그대로 따른다 */
const flare = (q: Lanes, [a, b]: [number, number], s: number, v: number, d: number) => { const t = s < a ? (s - q.from) / (a - q.from) : s > b ? (q.to - s) / (q.to - b) : 1, k = Math.max(0, t); return t >= 1 ? backAt(q, s) + d : v + (backAt(q, s < a ? a : b) + d - v) * k * k * (3 - 2 * k); };
/** 달리는 줄의 왼쪽 끝과 흰 줄, 반대쪽 줄의 가운데에서 흰 줄까지, 그 포장 끝까지, 나뉜 곳에서 오른쪽 포장 끝 */
const EDGE = 1.25, INNER = 1.05, BACK = 0.95, RIM = 1.2, OUT = 2.5;
const cutTo = (all: PathDef[], a: number, b: number) => all.flatMap((p) => (p.to <= a || p.from >= b ? [p] : [...(p.from < a ? [{ ...p, to: a }] : []), ...(p.to > b ? [{ ...p, from: b }] : [])]));
/** 빗금 자리는 넓은 길이 반대쪽 줄까지 그대로 벌어지고, 풀밭이 있는 동안만 달리는 줄 하나의 폭이다. 오른쪽 끝은 24m 에 걸쳐 좁아지고 넓어진다 */
const gored = (paths: PathDef[], q: (typeof LANES)[number], [a, b]: [number, number]): PathDef[] => {
  const p = paths.find((x) => x.from <= q.from - 1 && x.to > q.from - 1), L = p?.l ?? -1.5, R = p?.r ?? 1.5, n = Math.ceil((q.to - q.from) / 2), out: PathDef[] = [];
  const stops = [...new Set([...Array.from({ length: n }, (_, i) => +(q.from + i * 2).toFixed(2)).filter((s) => Math.abs(s - a) > 0.8 && Math.abs(s - b) > 0.8), a, b, q.to])].sort((x, y) => x - y);
  for (let i = 0; i + 1 < stops.length; i++) {
    const s = stops[i], e = stops[i + 1], m = (s + e) / 2, open = m < a || m > b, near = Math.min(1, Math.max(0, Math.min(m - q.from - 2, q.to - 2 - m) / 24)), k = near * near * (3 - 2 * near);
    out.push({ from: s, to: e, look: 'lone', tone: 'grey', l: open ? flare(q, [a, b], m, L, -RIM) : -EDGE, r: R + (Math.min(R, OUT) - R) * k, ...(s === a || s === b ? { cut: '참고 자료: 빗금 친 포장이 풀밭 앞에서 곧게 끊긴다' } : {}) });
  }
  return [...cutTo(paths, q.from, q.to), ...out];
};
/** 빗금과 줄을 그린 두 곳의 처음과 끝, 그 안에서 왼쪽 포장 끝의 옆 거리 */
export const SPLITS = LANES.flatMap((q, i) => { const nose = NOSE[i]; return nose ? [{ from: q.from, to: q.to, rim: (s: number) => flare(q, nose, s, -1.72, -RIM) }] : []; });
/** 나뉜 곳의 흰 줄과 빗금. 점은 [거리, 옆 거리] */
const goreLines = (q: (typeof LANES)[number], [a, b]: [number, number]): WorkDef => {
  const W = '#cfcdc4', C = '#c9c2a4', soft = (t: number) => t * t * (3 - 2 * t), mid = (s: number) => (s < a ? -INNER * soft((s - q.from) / (a - q.from)) : s > b ? -INNER * soft((q.to - s) / (q.to - b)) : -INNER), far = (s: number) => flare(q, [a, b], s, 0, BACK);
  const run = (f: (s: number) => number): [number, number][] => { const n = Math.ceil((q.to - q.from) / 2); return Array.from({ length: n + 1 }, (_, i) => { const s = q.from + ((q.to - q.from) * i) / n; return [s, f(s)]; }); };
  const hatch: [string, number, number, [number, number][]][] = []; for (let s = q.from + 5; s < q.to - 5; s += 1.1) { const e = s + (s < a ? 0.9 : -0.9); if ((s < a - 0.3 && e < a - 0.2) || (s > b + 0.3 && e > b + 0.2)) { const l = far(e), r = mid(s); if (r - l > 0.6) hatch.push([C, 0.2, 0, [[s, r], [e, l]]]); } }
  return { type: 'east', look: 'marks', from: q.from, to: q.to, lat: 0, along: true, lines: [[W, 0.1, 0, run(() => 1.5)], [W, 0.1, 0, run(mid)], [W, 0.1, 0, run(far)], [W, 0.1, 0, run((s) => flare(q, [a, b], s, -1.5, -BACK))], ...hatch] };
};
/** 두 줄로 나뉜 곳의 노면: 달리는 줄 하나만 남기고, 줄은 긋지 않는다. 양 끝은 넓은 길에서 4m 씩 세 번에 걸쳐 좁아진다 */
const single = (paths: PathDef[]): PathDef[] => {
  let all = paths; const lane = (from: number, to: number, l: number, r: number): PathDef => ({ from, to, look: 'lone', tone: 'grey', l, r });
  for (const [i, q] of LANES.entries()) {
    const nose = NOSE[i]; if (nose) { all = gored(all, q, nose); continue; }
    const a = q.from + TIP, b = q.to - TIP, side = (s: number) => { const p = paths.find((p) => p.from <= s && p.to > s); return [p?.l ?? -1.5, p?.r ?? 1.5]; }, [al, ar] = side(q.from - 1), [bl, br] = side(q.to + 1), mix = (v: number, w: number, k: number) => v + (w - v) * k, h = LANE / 2;
    all = [...all.flatMap((p) => (p.to <= a || p.from >= b ? [p] : [...(p.from < a ? [{ ...p, to: a }] : []), ...(p.to > b ? [{ ...p, from: b }] : [])])),
      lane(a, a + 4, mix(al, -h, 0.35), mix(ar, h, 0.35)), lane(a + 4, a + 8, mix(al, -h, 0.7), mix(ar, h, 0.7)), lane(a + 8, b - 8, -h, h), lane(b - 8, b - 4, mix(bl, -h, 0.7), mix(br, h, 0.7)), lane(b - 4, b, mix(bl, -h, 0.35), mix(br, h, 0.35))];
  }
  // 두 줄로 나뉜 곳이 기존 구간에 바로 닿는 자리: 짧은 계단 토막을 지우고 한 줄 폭을 끝까지 늘인다. 기존 구간의 폭까지는 core/route.ts 의 Profile 이 20여 미터에 걸쳐 넓힌다
  const end = Math.round(now(5924)), lone = all.filter((p) => p.to <= end + 1).sort((x, y) => y.to - y.from - (x.to - x.from)), last = lone.filter((p) => p.from > end - 20 && p.to - p.from < 12);
  if (last.length) { const p = lone.find((x) => Math.abs(x.to - Math.min(...last.map((q) => q.from))) < 0.01); if (p) all = all.filter((x) => !last.includes(x)).map((x) => (x === p ? { ...x, to: end } : x)); }
  return all.sort((x, y) => x.from - y.from);
};
const other = (): WaysideDef[] => LANES.flatMap((q, i): WaysideDef[] => [
  { kind: 'path', mat: 'asphalt', w: NOSE[i] ? RIM * 2 : LANE, pts: q.back }, { kind: 'mown', from: q.from, to: q.to, lat: [-wide(q) - 1.6, -1] },
  // 넷째 곳은 두 줄이 2m 떨어져 맞붙는다
  ...(i !== 3 ? [] : [{ kind: 'path' as const, mat: 'asphalt' as const, w: 1.4, pts: q.back.slice(1, -1).map(([s, l]): [number, number] => [s, l / 2]) }]),
]);
/** 갈라진 곳은 반대쪽 줄까지 땅을 평평하게 한다 */
export const LANE_BANKS = LANES.map((q) => ({ from: q.from, to: q.to, flatL: wide(q) + 1.8, flatR: 5 }));
/** 빗금과 줄을 그린 두 곳: 왼쪽 비탈(NAM_BANKS)보다 앞서 왼쪽 줄의 포장 밖 1.4m 까지 평평하게 한다 */
export const SPLIT_BANKS = [...LANES.flatMap((q, i) => (NOSE[i] ? [{ from: q.from, to: q.to, flatL: wide(q) + RIM + 1.4, flatR: 5 }] : [])), /* 2.05~2.34km: 왼쪽 도랑 덮개와 오른쪽 갈래 찻길까지 평평하다 */ { from: 2048, to: 2338, flatL: 3.4, flatR: 7.4 }];

/** 정의 안의 거리를 모두 f 로 바꾼다. pois 는 부르는 쪽에서 바꾼다 */
type Movable = Partial<SectionDef> & { works?: WorkDef[] };
function move<T extends Movable>(d: T, f: (s: number) => number): T {
  const range = <Q extends { from: number; to: number }>(l: Q[]) => l.map((q) => ({ ...q, from: f(q.from), to: f(q.to) })), spans = <Q extends number[]>(l: Q[] | undefined) => l?.map(([a, b, ...k]) => [f(a), f(b), ...k] as unknown as Q);
  const wayside = d.wayside?.map((w): WaysideDef => (w.kind === 'prop' ? { ...w, s: f(w.s), ...(w.to === undefined ? {} : { to: f(w.to) }) } : w.kind === 'path' ? { ...w, pts: w.pts.map(([s, l]) => [f(s), l]) } : { ...w, from: f(w.from), to: f(w.to) }));
  return {
    ...d, wayside, paths: range(d.paths ?? []), works: range(d.works ?? []), relief: range(d.relief ?? []), surfaces: d.surfaces && range(d.surfaces), fences: d.fences && { ...d.fences, known: range(d.fences.known) },
    canopy: Array.isArray(d.canopy) ? d.canopy.map(([a, b, k]): [number, number, number?] => [f(a), f(b), k]) : d.canopy, brush: spans(d.brush as number[][] | undefined) as SectionDef['brush'], noPoles: spans(d.noPoles), noGuard: spans(d.noGuard), noGazebo: spans(d.noGazebo), noThicket: spans(d.noThicket), turf: spans(d.turf), lawn: spans(d.lawn as unknown as number[][]) as unknown as SectionDef['lawn'], hideBuildings: d.hideBuildings?.map(([s, l]) => [f(s), l]),
  };
}
/** 옮기기 전 거리로 적은 정의를 새 거리로 바꾸고, 두 줄로 나뉜 곳을 그린다 */
export function renumber<T extends Movable>(d: T): T {
  const m = move(d, now); return { ...m, works: [...(m.works ?? []), ...LANES.flatMap((q, i) => (NOSE[i] ? [goreLines(q, NOSE[i])] : []))], wayside: [...(m.wayside ?? []), ...other()], paths: single(m.paths ?? []), noThicket: [...(m.noThicket ?? []), ...LANES.map((q): [number, number] => [q.from, q.to])] };
}

/** 24.7~50km 를 적을 때의 거리(일방통행 네 곳을 옮긴 뒤, 양평 레포츠공원을 도는 길로 바꾸기 전)를 지금 거리로 바꾼다. 40,141m 앞은 그대로이고 40,316.5m 뒤는 882.79m 늘어난다.
 *  그 사이는 옛 노선이 온실과 마당을 지나던 곳이라 적어 둔 것이 없다. 새로 도는 길(40,141~41,199m)의 것은 처음부터 지금 거리로 namhangang-leports.ts 에 적는다 */
const EARLIER = 5924 - now(5924);
export const later = (s: number) => (s < 24000 ? s : cent(now(s + EARLIER)));
/** +x.toFixed(2) 와 같은 값. 꼭 반에 걸친 것만 느린 길로 간다 */
const cent = (x: number) => { const r = Math.round(x * 100); return Math.abs(x * 100 - r) < 0.499 ? r / 100 : +x.toFixed(2); };
/** 24.7~50km 정의의 거리를 지금 거리로 */
export const onward = <T extends Movable>(d: T): T => shift(d, later);
function shift<T extends Movable>(d: T, later: (s: number) => number): T {
  const m = move(d, later), range = <Q extends { from: number; to: number }>(l: Q[] | undefined) => l?.map((q) => ({ ...q, from: later(q.from), to: later(q.to) }));
  return { ...m, bridgeStyles: range(d.bridgeStyles), pois: d.pois?.map((p) => ({ ...p, s: later(p.s) })), deckPaint: range(d.deckPaint), dropRoads: range(d.dropRoads), asphaltSides: d.asphaltSides?.map(([a, b, k]) => [later(a), later(b), k]), banks: d.banks?.map((b) => ({ ...b, edge: b.edge.map(([s, l]) => [later(s), l] as [number, number]) })), grades: d.grades?.map((l) => l.map(([s, y]) => [later(s), y] as [number, number])) };
}
/** onward 와 같은 일을 다른 거리 바꿈 f 로 한다. 80km 뒤에서 쓰는 것(나무를 낱낱이 적은 범위, 바닥을 땅 위로 올리는 범위, 덤불을 두지 않는 범위)도 함께 옮긴다 */
export function carry(d: SectionDef, f: (s: number) => number): SectionDef {
  const spans = <T extends readonly unknown[]>(l?: T[]) => l?.map(([a, b, ...more]) => [f(a as number), f(b as number), ...more] as unknown as T);
  return { ...shift(d, f), noLone: spans(d.noLone), liftPaving: spans(d.liftPaving), noScrub: spans(d.noScrub), ashore: spans(d.ashore) };
}
