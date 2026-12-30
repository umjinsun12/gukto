import type { HangangDef } from './hangang-parts';
import type { PathDef, SectionDef, WaysideDef } from './types';

/** 받은 노선에서 잰 거리를 옮긴 노선의 거리로 바꾸는 표 [옛 거리, 새 거리] */
export type RebaseTable = readonly (readonly [number, number])[];

/** 옛 거리 s 의 새 거리. 표 밖은 양 끝의 차이를 그대로 쓴다 */
export function rebased(t: RebaseTable, s: number) {
  if (s <= t[0][0]) return s + t[0][1] - t[0][0];
  const e = t[t.length - 1]; if (s >= e[0]) return s + e[1] - e[0];
  let a = 0, b = t.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m][0] <= s) a = m; else b = m; }
  const [p, q] = [t[a], t[b]]; return p[1] + ((q[1] - p[1]) * (s - p[0])) / (q[0] - p[0] || 1);
}

/** 정의 전체의 노선 거리를 표 하나로 옮긴다. 옆 거리(lat)는 그대로 둔다 */
export function rebaseDef(d: SectionDef, t: RebaseTable): SectionDef {
  const at = (s: number) => Math.round(rebased(t, s) * 100) / 100, range = <T extends { from: number; to: number }>(q: T): T => ({ ...q, from: at(q.from), to: at(q.to) }), head = <T extends readonly number[]>(l: T): T => [at(l[0]), ...l.slice(1)] as unknown as T, pair = ([a, b]: [number, number]): [number, number] => [at(a), at(b)];
  /** 간격을 두고 세우는 것: 하나하나가 제자리에 남도록, 늘어난 곳에서 토막을 나눈다 */
  const spaced = <T extends { from: number; to: number; gap: number }>(q: T): T[] => {
    const out: T[] = []; let from = q.from, last = q.from; const flush = (end: number) => out.push({ ...q, from: at(from), to: Math.min(at(q.to), Math.max(at(end), at(last) + 0.01)) });
    for (let s = q.from; s < q.to; s += q.gap) { if (Math.abs(at(s) - at(from) - (s - from)) > 0.8) { flush(last + q.gap / 2); from = s; } last = s; }
    flush(q.to); return out;
  };
  const wayside = d.wayside?.flatMap((w): WaysideDef[] => w.kind === 'prop' ? [{ ...w, s: at(w.s), ...(w.to === undefined ? {} : { to: at(w.s) + w.to - w.s }) }] : w.kind === 'path' ? [{ ...w, pts: w.pts.map(head) }] : w.kind === 'trees' ? spaced(w) : [range(w)]);
  const han = (h: HangangDef): HangangDef => ({
    ...h, rails: h.rails.map((q) => ({ ...range(q), ...(q.edge ? { edge: q.edge.map(head) } : {}) })), strips: h.strips.map((q) => ({ ...range(q), ...(q.bounds ? { bounds: q.bounds.map(head) } : {}) })), lamps: h.lamps.flatMap(spaced), props: h.props.map((q) => ({ ...q, s: at(q.s) })),
    covers: h.covers?.map((q) => ({ ...range(q), ...(q.edge ? { edge: q.edge.map(head) } : {}) })), walls: h.walls?.map((q) => ({ ...range(q), ...(q.line ? { line: q.line.map(head) } : {}) })), shelves: h.shelves?.map((q) => ({ ...range(q), line: q.line.map(head) })), lines: h.lines?.map(range), marks: h.marks?.map((q) => ({ ...q, s: at(q.s) })),
  });
  return {
    ...d, wayside, startS: at(d.startS), paths: d.paths?.map(range), bridgeStyles: d.bridgeStyles.map(range), relief: d.relief?.map((q) => ({ ...range(q), ...(q.line ? { line: q.line.map(head) } : {}) })), hangang: d.hangang && han(d.hangang), fences: d.fences && { border: at(d.fences.border), known: d.fences.known!.map(range) },
    pois: d.pois.map((p) => ({ ...p, s: at(p.s), ...(p.signS === undefined ? {} : { signS: at(p.signS) }) })), noThicket: d.noThicket?.map(pair), noPoles: d.noPoles?.map(pair), noLone: d.noLone?.map(([a, b, far]) => (far === undefined ? [at(a), at(b)] : [at(a), at(b), far])), noScrub: d.noScrub?.map(([a, b, both]) => [at(a), at(b), both]), noForest: d.noForest?.map(([a, b, p, q]) => [at(a), at(b), p, q]), dropRoads: d.dropRoads?.map(range), turf: d.turf?.map(([a, b, k]) => [at(a), at(b), k]),
  };
}

/** 단면 표에서 새 토막이 덮는 범위를 비우고 끼운다 */
export function overlayPaths(base: PathDef[], over: PathDef[]): PathDef[] {
  let out = base; for (const o of over) out = out.flatMap((q) => q.to <= o.from || q.from >= o.to ? [q] : [...(q.from < o.from ? [{ ...q, to: o.from }] : []), ...(q.to > o.to ? [{ ...q, from: o.to }] : [])]);
  return [...out, ...over].sort((a, b) => a.from - b.from);
}
