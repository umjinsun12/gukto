import type { Route } from '../core/route';
import { wayWidth } from '../core/road-width';
import type { SectionDef, SectionVector } from './types';

/** 노선의 4m 점을 옆으로 옮긴다. 점마다의 거리 s 는 그대로라 거리 표시와 다른 지점의 자리는 밀리지 않는다.
 *  점 표는 Route 안에만 있어 여기서 직접 고치고 찾기 표를 다시 만든다. 조각을 자르기 전에 한 번만 부른다. */
export function nudgeRoute(route: Route, list: SectionDef['nudge']) {
  if (!list?.length) return;
  const q = route as unknown as { x: Float64Array; z: Float64Array; grid: Map<number, number[]>; index(): void }, moved: [number, number, number][] = [];
  // 다시 딴 선: 고른 간격의 점을 그 범위의 4m 점에 차례로 나눠 담는다. 길이가 조금 달라도 범위 밖의 거리는 밀리지 않는다
  for (const t of list) if (!Array.isArray(t) && 'to' in t && 'p' in t) for (let i = Math.ceil(t.from / 4); i * 4 <= t.to; i++) { const k = ((i * 4 - t.from) / (t.to - t.from)) * (t.p.length - 1), j = Math.min(t.p.length - 2, Math.floor(k)), [a, b] = [t.p[j], t.p[j + 1]]; moved.push([i, a[0] + (b[0] - a[0]) * (k - j), a[1] + (b[1] - a[1]) * (k - j)]); }
  for (const t of list) if (!Array.isArray(t) && 'to' in t && 'p' in t && t.bridge) for (const b of route.bridges) if (b.from < t.to && b.to > t.from) [b.from, b.to] = t.bridge;
  // 지도에는 다리로 적혔지만 흙 위에 놓인 길
  for (const t of list) if (!Array.isArray(t) && 'land' in t) for (let i = route.bridges.length - 1; i >= 0; i--) { const b = route.bridges[i]; if (b.from < t.to && b.to > t.land) route.bridges.splice(i, 1); }
  // 4m 점을 차례로 적은 선(한강)
  for (const e of list) if (!Array.isArray(e) && !('to' in e)) for (let k = 0; k * 2 < e.p.length; k++) moved.push([Math.round(e.from / 4) + k, e.p[k * 2], e.p[k * 2 + 1]]);
  for (const line of list) if (Array.isArray(line)) for (let i = Math.ceil(line[0][0] / 4), n = 0; i * 4 <= line[line.length - 1][0]; i++) {
    const s = i * 4; while (line[n][0] < s) n++; /* s 는 커지기만 하니 앞에서부터 다시 찾지 않는다 */ const k = Math.max(1, n), [a, u] = line[k - 1], [b, v] = line[k], t = (s - a) / (b - a), p = route.at(s), d = u + (v - u) * t * t * (3 - 2 * t);
    moved.push([i, p.x - p.tz * d, p.z + p.tx * d]);
  }
  for (const [i, x, z] of moved) { q.x[i] = x; q.z[i] = z; }
  q.grid.clear(); q.index();
}

/** 고도 자료보다 사진이 바른 자리의 길 높이를 바꾼다. 꺾인 곳은 앞뒤 32m 로 고르게 편다. 조각을 자르기 전에 한 번만 부른다 */
export function levelRoute(route: Route, list: SectionDef['grades']) {
  for (const line of list ?? []) {
    const y = (route as unknown as { y: Float64Array }).y, a = Math.ceil(line[0][0] / 4), b = Math.floor(line[line.length - 1][0] / 4), was = y.slice(), last = line.length - 1;
    const P = line.map(([s, h], i): [number, number] => [s, i && i < last ? h : route.at(s).y]);
    const raw = (i: number) => { const s = i * 4; if (i <= a || i >= b) return was[Math.min(was.length - 1, Math.max(0, i))]; const k = Math.max(1, P.findIndex(([q]) => q >= s)), [c, u] = P[k - 1], [d, v] = P[k]; return u + ((v - u) * (s - c)) / (d - c); };
    for (let i = a - 8; i <= b + 8; i++) { let t = 0, w = 0; for (let j = -8; j <= 8; j++) { const q = 9 - Math.abs(j); t += raw(i + j) * q; w += q; } y[i] = t / w; }
  }
}

/** 다리 밑으로 내려가는 곳의 높이와, 노선 자료에 없는 작은 다리를 더한다. nudgeRoute 와 같이 조각을 자르기 전에 한 번만 부른다 */
export function dipRoute(route: Route, dips: SectionDef['dips'], spans: SectionDef['spans']) {
  const y = (route as unknown as { y: Float64Array }).y, ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
  for (const q of dips ?? []) for (let i = Math.max(0, Math.floor((q.from - q.ramp) / 4)); i * 4 < q.to + q.ramp && i < y.length; i++) y[i] += q.dy * ease(Math.min(i * 4 - q.from + q.ramp, q.to + q.ramp - i * 4) / q.ramp);
  if (spans?.length) { for (const [from, to] of spans) route.bridges.push({ from, to }); route.bridges.sort((a, b) => a.from - b.from); }
}

/** 노선 자료가 물보다 길게 잡은 다리에서 실제로는 땅인 토막을 뺀다. 조각을 자르기 전에 한 번만 부른다 */
export function landRoute(route: Route, list: SectionDef['ashore']) {
  for (const [a, b] of list ?? []) route.bridges.splice(0, route.bridges.length, ...route.bridges.flatMap((q) => (q.to <= a || q.from >= b ? [q] : [{ from: q.from, to: Math.min(q.to, a) }, { from: Math.max(q.from, b), to: q.to }].filter((v) => v.to - v.from > 1))));
}

/** 지도보다 먼저 시작하는 고가: 이름에 n 이 든 고가의 at 쪽 끝을 pts 까지 늘이고, 그 자리의 평지 찻길(땅을 둑으로 올린다)을 걷는다 */
export function stretchSpans(def: SectionDef, v: SectionVector) {
  for (const k of def.hangang?.slide ?? []) for (const q of v.spans ?? []) {
    const n = q.p.length, a = Math.hypot(q.p[0] - k.at[0], q.p[2] - k.at[1]) < 3, b = Math.hypot(q.p[n - 3] - k.at[0], q.p[n - 1] - k.at[1]) < 3; if (!a && !b) continue;
    const p = q.p.map((c, i) => c + (i % 3 === 0 ? k.by[0] : i % 3 === 2 ? k.by[1] : 0)), m = k.drop * 3, rest = a ? p.slice(m) : p.slice(0, n - m), y = a ? rest[1] : rest[rest.length - 2];
    q.p = a ? [k.end[0], y, k.end[1], ...rest] : [...rest, k.end[0], y, k.end[1]]; q.w = k.w;
  }
  for (const k of def.hangang?.redraw ?? []) for (const r of v.roads) { const n = r.p.length, near = (i: number, [x, z]: [number, number]) => Math.hypot(r.p[i] - x, r.p[i + 1] - z) < 0.5; if (near(0, k.ends[0]) && near(n - 2, k.ends[1])) { r.p = k.pts.flatMap(([x, z]) => [x, z]); if (k.pts.some((q) => q[2] !== undefined)) r.h = k.pts.map((q) => q[2]); if (k.l) r.l = k.l; } }
  for (const k of def.hangang?.stretch ?? []) {
    let on = false;
    for (const q of v.spans ?? []) { if (!q.n.includes(k.n)) continue; const n = q.p.length, a = Math.hypot(q.p[0] - k.at[0], q.p[2] - k.at[1]) < 3, b = Math.hypot(q.p[n - 3] - k.at[0], q.p[n - 1] - k.at[1]) < 3; if (!a && !b) continue; on = true; q.p = a ? [...[...k.pts].reverse().flat(), ...q.p] : [...q.p, ...k.pts.flat()]; if (k.ramp) q.f = a ? [k.ramp, 0] : [0, k.ramp]; }
    if (!on) continue;
    const line: [number, number][] = [k.at, ...k.pts.map(([x, , z]): [number, number] => [x, z])], end = line[line.length - 1];
    const near = (x: number, z: number) => line.slice(1).some((c, i) => { const a = line[i], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 2.5; });
    v.roads = v.roads.flatMap((r) => { const pts: [number, number][] = []; for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i], r.p[i + 1]]); if (r.k !== 'trunk' || !pts.some(([x, z]) => near(x, z))) return [r]; if (pts.every(([x, z]) => near(x, z))) return []; while (near(...pts[0])) pts.shift(); while (near(...pts[pts.length - 1])) pts.pop(); return [{ ...r, p: (Math.hypot(pts[0][0] - end[0], pts[0][1] - end[1]) < Math.hypot(pts[pts.length - 1][0] - end[0], pts[pts.length - 1][1] - end[1]) ? [end, ...pts] : [...pts, end]).flat() }]; });
  }
}
/** 따로 그린 찻길과 겹치는 OSM 도로를 뺀다. 범위를 지나는 토막만 빼고 나머지는 남긴다.
 *  cross 를 적으면 그 범위에서 노선을 건너는 다리를 통째로 뺀다(위아래 차로를 한 장으로 그릴 때) */
export function dropRoads(def: SectionDef, route: Route, v: SectionVector) {
  if (def.dropSpots) v.spots = v.spots?.filter(([, x, z]) => !def.dropSpots!.some(([a, b]) => Math.hypot(a - x, b - z) < 3));
  if (!def.dropRoads?.length) return;
  const at = (x: number, z: number, d: number) => route.nearest(x, z, d);
  const lots = def.dropRoads.filter((k) => k.names.includes('주차장'));
  if (lots.length && v.parking) v.parking = v.parking.filter((p) => { const n = p.length / 2; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] / n; z += p[i + 1] / n; } return !lots.some((k) => { if (k.box) return x > k.box[0] && x < k.box[2] && z > k.box[1] && z < k.box[3]; const h = at(x, z, k.reach ?? 60); return h && h.s >= k.from && h.s <= k.to && h.lateral >= k.lat[0] && h.lateral <= k.lat[1]; }); });
  // 최근 참고 자료에 없는 버스 정류장
  const stops = def.dropRoads.filter((k) => k.names.includes('정류장')); if (stops.length) v.spots = v.spots?.filter(([k, x, z]) => { const h = k === 'bus' ? at(x, z, 60) : null; return !h || !stops.some((q) => h.s >= q.from && h.s <= q.to && h.lateral >= q.lat[0] && h.lateral <= q.lat[1]); });
  const mine = def.dropRoads.filter((k) => k.own);
  if (mine.some((k) => k.names.includes('거치대'))) v.spots = v.spots?.filter(([k, x, z]) => { const h = k === 'rack' ? at(x, z, 60) : null; return !h || !mine.some((q) => h.s >= q.from && h.s <= q.to); });
  if (mine.length) v.streams = v.streams.filter((p) => { for (let i = 0; i < p.length; i += 2) { const h = at(p[i], p[i + 1], 260); if (h && mine.some((k) => h.s >= k.from && h.s <= k.to)) return false; } return true; });
  v.roads = v.roads.flatMap((r) => {
    const rules = def.dropRoads!.filter((k) => k.names.includes(r.n ?? '')); if (!rules.length) return [r];
    const pts: [number, number][] = [];
    for (let i = 0; i < r.p.length; i += 2) {
      const [x, z] = [r.p[i], r.p[i + 1]], a = pts[pts.length - 1]; if (a) { const n = Math.floor(Math.hypot(x - a[0], z - a[1]) / 6); for (let j = 1; j < n; j++) pts.push([a[0] + ((x - a[0]) * j) / n, a[1] + ((z - a[1]) * j) / n]); }
      pts.push([x, z]);
    }
    const inside = ([x, z]: [number, number], k: (typeof rules)[number]) => { if (k.box) return x > k.box[0] && x < k.box[2] && z > k.box[1] && z < k.box[3]; const h = at(x, z, k.reach ?? (def.id !== 'saejae' ? 60 : Math.max(60, Math.abs(k.lat[0]), Math.abs(k.lat[1])))); return !!h && h.s >= k.from && h.s <= k.to && h.lateral >= k.lat[0] && h.lateral <= k.lat[1] && (k.big === undefined || !main || Math.abs(h.lateral) < half + k.big); }, main = /^(motorway|trunk|primary)/.test(r.k), half = wayWidth(r) / 2;
    if (rules.some((k) => k.cross && pts.some((p) => inside(p, k)))) return [];
    if (!r.b && !/trunk|primary|secondary|tertiary|motorway/.test(r.k) && rules.some((k) => k.own && pts.some((p) => inside(p, k)))) return [{ ...r, own: true }];
    const cuts = rules.filter((k) => !k.cross && !k.own); if (!cuts.length || !pts.some((p) => cuts.some((k) => inside(p, k)))) return [r];
    for (const k of cuts) if (k.move) pts.forEach((p, i) => {
      if (!inside(p, k)) return; const h = at(p[0], p[1], 60)!, m = k.move!, j = m.findIndex(([s]) => s >= h.s); if (j < 1) return;
      const [a, u] = m[j - 1], [b, w] = m[j], d = u + ((w - u) * (h.s - a)) / (b - a), o = route.at(h.s); pts[i] = [p[0] - o.tz * d, p[1] + o.tx * d];
    });
    const gone = cuts.filter((k) => !k.move), runs: [number, number][][] = [[]]; for (const p of pts) if (gone.some((k) => inside(p, k))) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
    return runs.filter((q) => q.length > 1).map((q) => ({ ...r, p: q.flat() }));
  });
}

/** 두 갈래로 나뉜 4차로를 가운데 선 하나로 이은 한 면으로 바꾼다. 가운데 선에서 13m 안의 같은 이름 도로를 그 범위에서만 빼고, 다리로 적힌 토막도 이어서 땅에 깐다 */
export function joinDual(def: SectionDef, route: Route, v: SectionVector) {
  if (def.groundRoads) for (const r of v.roads) if (r.b && def.groundRoads.some(([x, z]) => Math.hypot(r.p[0] - x, r.p[1] - z) < 1)) r.b = 0;
  if (!def.dual?.length) return;
  const near = def.dual.flatMap((d) => {
    // 이 조각의 노선 가까이만 남긴다
    const runs: number[][] = [[]]; for (let i = 0; i < d.p.length; i += 2) { const [x, z] = [d.p[i], d.p[i + 1]]; if (route.nearest(x, z, 420)) runs[runs.length - 1].push(x, z); else if (runs[runs.length - 1].length) runs.push([]); }
    return runs.filter((p) => p.length >= 4).map((p) => ({ ...d, p }));
  });
  const inside = (x: number, z: number, n: string) => near.some((d) => {
    if (d.n !== n) return false; const m = d.p.length / 2;
    for (let i = 0; i < m - 1; i++) {
      const ax = d.p[i * 2], az = d.p[i * 2 + 1], dx = d.p[i * 2 + 2] - ax, dz = d.p[i * 2 + 3] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); if ((i === 0 && t < 0) || (i === m - 2 && t > 1)) continue;
      const u = Math.max(0, Math.min(1, t)); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < 13) return true;
    }
    return false;
  });
  v.roads = v.roads.flatMap((r) => {
    if ((!r.n && !/^(trunk|primary|secondary)$/.test(r.k)) || !near.some((d) => d.n === r.n)) return [r];
    const runs: number[][] = [[]]; let cut = false;
    for (let i = 0; i < r.p.length; i += 2) {
      const n = i ? Math.max(1, Math.ceil(Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]) / 4)) : 1;
      for (let j = 1; j <= n; j++) { const x = i ? r.p[i - 2] + ((r.p[i] - r.p[i - 2]) * j) / n : r.p[0], z = i ? r.p[i - 1] + ((r.p[i + 1] - r.p[i - 1]) * j) / n : r.p[1]; if (inside(x, z, r.n)) { cut = true; if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(x, z); }
    }
    return cut ? runs.filter((p) => p.length >= 4).map((p) => ({ ...r, p })) : [r];
  });
  v.roads.push(...near.map((d) => ({ k: d.k, n: d.n, p: d.p, b: 0, l: 0, ...(d.own && { own: true }) }) as typeof v.roads[number]));
}
