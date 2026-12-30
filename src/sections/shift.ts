import { shiftHangang } from './hangang-parts';
import type { SectionDef, StreetPlan, WaysideDef } from './types';

/** 전체 노선 거리로 적은 정의에서 a~b 만 골라 조각의 거리로 옮긴다. 세계를 만드는 코드는 조각만 본다. */
export function shiftDef(d: SectionDef, a: number, b: number, total: number): SectionDef {
  const L = b - a, hit = (f: number, t: number) => t > a && f < b, cut = (v: number) => Math.min(L, Math.max(0, v - a)), /** 마지막 조각의 길가 자료는 노선 끝을 넘어서도 둔다 */ past = b >= total - 4 ? 120 : 0, cutW = (v: number) => Math.min(L + past, Math.max(0, v - a)), hitW = (f: number, t: number) => t > a && f < b + past, at = (s: number) => s >= a && s <= b;
  const range = <T extends { from: number; to: number }>(l: T[] | undefined) => l?.filter((q) => hit(q.from, q.to)).map((q) => ({ ...q, from: cut(q.from), to: cut(q.to) }));
  const spans = (l?: [number, number][]) => l?.filter(([f, t]) => hit(f, t)).map(([f, t]) => [cut(f), cut(t)] as [number, number]);
  const wayside = d.wayside?.flatMap((w): WaysideDef[] => {
    if (w.kind === 'prop') return hitW(w.s, w.to ?? w.s + 0.01) ? [{ ...w, s: w.to === undefined ? w.s - a : cutW(w.s), ...(w.to === undefined ? {} : { to: cutW(w.to) }) }] : [];
    if (w.kind === 'path') return w.pts.some(([s]) => at(s)) ? [{ ...w, pts: w.pts.map(([s, l]) => [s - a, l] as [number, number]) }] : [];
    if (!hitW(w.from, w.to)) return [];
    // 줄지어 심은 나무는 심는 간격의 박자를 지킨다
    if (w.kind === 'trees') { const n = Math.max(0, Math.ceil((a - w.from) / w.gap)); return [{ ...w, from: w.from + n * w.gap - a, to: cutW(w.to) }]; }
    // 바위와 흙벽: 잘린 자리의 높이를 다시 나눈다
    if (w.kind === 'cliff') { const f = cutW(w.from) + a, t = cutW(w.to) + a, n = Math.max(2, w.h.length), at = (s: number) => { const q = ((s - w.from) / (w.to - w.from)) * (w.h.length - 1), i = Math.min(w.h.length - 1, Math.floor(q)), k = Math.min(w.h.length - 1, i + 1); return w.h[i] + (w.h[k] - w.h[i]) * (q - i); }; return t - f < 1 ? [] : [{ ...w, from: f - a, to: t - a, h: f === w.from && t === w.to ? w.h : Array.from({ length: n }, (_, i) => at(f + ((t - f) * i) / (n - 1))) }]; }
    // 담과 벽: 높이를 여러 개 적었으면 잘린 자리의 높이를 다시 나누고, 통로의 자리도 옮긴다
    if (w.kind === 'masonry') { const f = cutW(w.from) + a, t = cutW(w.to) + a, l = [w.h].flat(), n = l.length, high = (s: number) => { const q = ((s - w.from) / (w.to - w.from)) * (n - 1), i = Math.min(n - 1, Math.floor(q)); return l[i] + (l[Math.min(n - 1, i + 1)] - l[i]) * (q - i); }; return t - f < 0.5 ? [] : [{ ...w, from: f - a, to: t - a, h: n < 2 || (f === w.from && t === w.to) ? w.h : l.map((_, i) => high(f + ((t - f) * i) / (n - 1))), ...(w.gate ? { gate: { ...w.gate, at: w.gate.at - (f - w.from) } } : {}) }]; }
    return [{ ...w, from: cutW(w.from), to: cutW(w.to) }];
  });
  return {
    ...d, wayside, turning: d.turns?.find(([f, t]) => (a + b) / 2 >= f && (a + b) / 2 < t)?.[2] ?? d.turning, hangang: d.hangang && shiftHangang(d.hangang, a, b),
    startS: d.startS - a,
    pois: d.pois.filter((p) => at(p.signS ?? p.s)).map((p) => ({ ...p, s: p.s - a, left: total - p.s, ...(p.signS === undefined ? {} : { signS: p.signS - a }) })),
    landmarks: d.landmarks.filter((l) => l.s === undefined || at(l.s)).map((l) => ({ ...l, ...(l.s === undefined ? {} : { s: l.s - a }), ...(l.front ? { front: { ...l.front, s: l.front.s - a } } : {}) })),
    bridgeStyles: range(d.bridgeStyles)!, surfaces: range(d.surfaces), crossings: range(d.crossings), redPave: range(d.redPave), relief: range(d.relief)?.map((q) => (q.line ? { ...q, line: q.line.map(([s, ...r]) => [s - a, ...r] as [number, number, number, number]) } : q)), paths: range(d.paths), backWoods: d.backWoods?.filter(([f, t]) => hit(f, t)).map(([f, t, m]) => [cut(f), cut(t), m] as [number, number, number]), asphaltSides: d.asphaltSides?.filter(([f, t]) => hit(f, t)).map(([f, t, g]) => [cut(f), cut(t), g]), railLift: range(d.railLift),
    blueEdge: range(d.blueEdge)?.map((q) => ({ ...q, zebra: q.zebra.map((z) => z - a) })),
    fences: d.fences && { border: d.fences.border - a, known: range(d.fences.known)! },
    streets: joinStreets([...(a < 1500 && b > 860 && d.streets ? [d.streets] : []), ...(d.streetsAt?.filter(([f, t]) => f > a && t < b).map(([, , p]) => p) ?? [])]), streetsAt: undefined, bends: spans(d.bends), woodsLift: Array.isArray(d.woodsLift) ? d.woodsLift.map(([s, k]) => [s - a, k] as [number, number]) : d.woodsLift,
    roadTrim: d.roadTrim && { ...d.roadTrim, spans: spans(d.roadTrim.spans)!, rails: d.roadTrim.rails.filter(([f, t]) => hit(f, t)).map(([f, t, e]) => [cut(f), cut(t), e] as (typeof d.roadTrim & object)['rails'][number]) },
    noPoles: spans(d.noPoles), noGuard: spans(d.noGuard), noGazebo: spans(d.noGazebo), noBollard: spans(d.noBollard), redwoods: d.redwoods?.filter(([s]) => s >= a && s < b).map(([s, l, h, g]) => [s - a, l, h, g] as [number, number, number, number?]), noGuards: spans(d.noGuards), noThicket: spans(d.noThicket), noScrub: d.noScrub?.filter(([f, t]) => hit(f, t)).map(([f, t, both]) => (both ? [cut(f), cut(t), both] : [cut(f), cut(t)])), noForest: d.noForest?.filter(([f, t]) => hit(f, t)).map(([f, t, p, q]) => [f - a, t - a, p, q] as [number, number, number, number]), noWood: d.noWood?.filter(([f, t]) => hit(f, t)).map(([f, t, l, m]) => [cut(f), cut(t), l, m] as [number, number, number, number]), noLone: d.noLone?.filter(([f, t]) => hit(f, t)).map(([f, t, far]) => (far === undefined ? [cut(f), cut(t)] : [cut(f), cut(t), far]) as [number, number]), bank: range(d.bank), yards: range(d.yards)?.map((q) => ({ ...q, poly: q.poly.map(([s, l]) => [s - a, l] as [number, number]), ...(q.sunk ? { sunk: q.sunk.map(([s, l]) => [s - a, l] as [number, number]) } : {}), dy: typeof q.dy === 'number' ? q.dy : q.dy.map(([s, y]) => [s - a, y] as [number, number]) })), ponds: d.ponds?.filter((p) => p.pts.some(([s]) => at(s))).map((p) => ({ ...p, pts: p.pts.map(([s, l]) => [s - a, l] as [number, number]) })), dropRoads: range(d.dropRoads)?.map((q) => (q.move ? { ...q, move: q.move.map(([s, l]) => [s - a, l] as [number, number]) } : q)), liftPaving: spans(d.liftPaving), deckPaint: range(d.deckPaint), lawn: d.lawn?.filter(([f, t]) => hit(f, t)).map(([f, t, c, far, ramp, side]) => [f - a, t - a, c, far, ramp, side] as NonNullable<SectionDef['lawn']>[number]), turf: d.turf?.filter(([f, t]) => hit(f, t)).map(([f, t, k]) => [cut(f), cut(t), k] as [number, number, number]),
    marks: d.marks?.map((m) => m - a), levels: d.levels?.filter(([s]) => at(s)).map(([s, l, n]) => [s - a, l, n]), hideBuildings: d.hideBuildings?.filter(([s]) => at(s)).map(([s, l]) => [s - a, l]),
  };
}

/** 한 조각 안에 드는 찻길 그림을 하나로 모은다 */
function joinStreets(l?: StreetPlan[]): StreetPlan | undefined {
  if (!l?.length) return undefined; if (l.length === 1) return l[0]; const all = <K extends keyof StreetPlan>(k: K) => l.flatMap((p) => (p[k] ?? []) as unknown[]) as unknown as NonNullable<StreetPlan[K]>;
  return { areas: all('areas'), lines: all('lines'), zebra: all('zebra'), kerbs: all('kerbs'), fence: all('fence'), level: all('level'), bands: all('bands'), rows: all('rows'), flat: all('flat'), marks: all('marks'), gantry: all('gantry'), fields: all('fields'), bars: all('bars'), cross: all('cross'), rails: all('rails'), lamps: all('lamps'), walks: all('walks'), poles: all('poles'), wires: all('wires') };
}
