import type { SectionDef, WaysideDef } from './types';

/** 남한강 0~22km 에서 풀밭 속으로 사라지던 중앙선. 받은 고도 자료에는 철길을 낸 골이 없어 선로가 언덕 속에 묻혀 있었다(깊은 곳 25m).
 *  선로의 자리는 참고 자료(2026-12 에 봄)에서 두 줄을 따로 재었고, 선로의 높이와 깎은 비탈의 폭은 참고 자료(2015-07)의 자전거길에서 본 높이 차로 셈한 어림이다. 열차는 두지 않는다 */
type P2 = [number, number];
type Tilt = NonNullable<SectionDef['tilts']>[number];
interface End {
  /** 자갈밭을 그릴 노선 거리 */ s: number;
  /** 왼쪽 선로와 오른쪽 선로의 세계 좌표 [x, z, x, z] */ pair: [number, number, number, number][];
  /** 레일 높이 [처음에서 잰 거리, 해발 m] */ level: P2[];
  /** 자갈밭의 반폭, 깎은 비탈의 폭 */ half: number; fade: number;
  /** 앞쪽에서 지도 선로에 잇는 거리(m) */ lead: number;
  /** 끝의 터널 입구: 아치 발이 닿는 점과 들어가는 방향 */ mouth?: { at: P2; to: P2; /** 비탈을 오르는 콘크리트 띠의 쪽(왼쪽 -1) */ strip: 1 | -1; /** 입구 앞 기계함 [입구에서 앞으로, 옆] */ boxes: P2[] };
  /** 선로와 자전거길 사이의 고른 밭: u0~u1, 옆 v 까지 */ field?: [number, number, number];
  /** 곁선로 하나(본선보다 up 만큼 높은 단) */ side?: { p: P2[]; up: number };
  /** 울타리: 선로 가운데에서 옆으로 [처음, 끝 거리, 옆 거리] */ fences: [number, number, number][];
}
export const ENDS: End[] = [
  { // 12.31~12.65km 왼쪽: 용담터널 옆 지금 선로의 터널까지
    s: 12400, half: 5.6, fade: 9, lead: 30, field: [170, 300, 13], level: [[0, 36], [60, 36.1], [180, 36.3], [360, 37]],
    pair: [[2033.5, -684.6, 2031.2, -680.8], [2080.8, -656.6, 2078.6, -652.9], [2123.8, -631.2, 2121.5, -627.2], [2164, -606.5, 2161.6, -602.4], [2203.4, -584.2, 2201.3, -580.2], [2251.4, -557.9, 2249.1, -554.3], [2260.5, -553.7, 2258.2, -549.9], [2291.5, -537.3, 2289.1, -533.4], [2304.7, -530.7, 2302.6, -526.7], [2324, -520.6, 2321.9, -516.4]],
    mouth: { at: [2301.5, -530.1], to: [0.884, 0.468], strip: -1, boxes: [[14.5, 6.6], [10, 6.4], [17, -6.6]] }, /* 12.48~12.58km 의 오른쪽은 옛 철길 쉼터(world/namhangang-park.ts)의 철망이 막는다 */ fences: [[6, 134, 6.6], [238, 318, 6.6], [6, 306, -6.6]],
  },
  { // 17.42~17.77km 왼쪽
    s: 17600, half: 5.8, fade: 15, lead: 40, level: [[0, 38], [40, 37.6], [65, 37.45], [130, 37.6], [420, 38.6]],
    pair: [[5872.1, 1857.1, 5868.6, 1859.6], [5905.2, 1909.5, 5901.7, 1912.2], [5927.5, 1942.8, 5923.7, 1945.7], [5935.7, 1955.4, 5931.9, 1958.4], [5973.6, 2015.8, 5969.8, 2018.1], [6003.1, 2062.3, 5999.3, 2064.7], [6030.3, 2104.2, 6026.7, 2106.5], [6060.2, 2150.4, 6056.4, 2152.7], [6076, 2173.6, 6071.8, 2176.1], [6089.8, 2193.3, 6085.4, 2195.9], [6102, 2210.6, 6097.6, 2213.2]],
    mouth: { at: [6086.4, 2192.4], to: [0.575, 0.818], strip: 1, boxes: [[10.5, 6.3], [6, 6.5]] }, fences: [[110, 392, 7], [110, 396, -7]],
  },
  { // 21.15~21.6km 왼쪽: 국수역 구내의 동쪽 끝에서 다음 다리까지
    s: 21200, half: 5.6, fade: 16, lead: 30, level: [[0, 47.35], [58, 48.1], [380, 49.9]],
    pair: [[8515.8, 2244.3, 8517, 2248.6], [8573.7, 2228.3, 8574.8, 2232.7], [8631.8, 2213.3, 8633, 2217.8], [8676.2, 2203.6, 8677.3, 2208.1], [8725, 2192.6, 8726.1, 2197], [8773.9, 2181.8, 8774.9, 2186.4], [8788.6, 2179.6, 8789.6, 2184.4], [8837.6, 2169.5, 8838.6, 2174.2], [8886.9, 2161.4, 8887.7, 2166]],
    side: { p: [[8543.8, 2225.5], [8565.4, 2219.3], [8630, 2201.7], [8677.2, 2190.6], [8726, 2179.7], [8751.4, 2174.1]], up: 0.5 }, fences: [[60, 372, 6.4], [245, 372, -6.4]],
  },
];

const cm = (v: number) => Math.round(v * 100) / 100, ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const mids = ENDS.map((e) => e.pair.map((q): P2 => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]));
const runs = mids.map((m) => { let s = 0; return m.map((p, i) => (s += i ? Math.hypot(p[0] - m[i - 1][0], p[1] - m[i - 1][1]) : 0)); });
const levelAt = (e: End, u: number) => { const l = e.level; let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))); };
/** 가운데 줄에서 처음부터 u, 오른쪽으로 v 인 자리 */
export function endAt(n: number, u: number, v = 0) { const m = mids[n], r = runs[n]; let i = 1; while (i < m.length - 1 && r[i] < u) i++; const [a, b] = [m[i - 1], m[i]], L = r[i] - r[i - 1], tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, d = u - r[i - 1]; return { x: a[0] + tx * d - tz * v, z: a[1] + tz * d + tx * v, y: levelAt(ENDS[n], u), tx, tz }; }
export const endLength = (n: number) => runs[n][runs[n].length - 1];

/** 잰 선로 위(3.2m 안)의 레일 높이와 그 몫. 앞쪽 lead 에서 지도 선로의 높이로 잇는다. 터널이 없는 끝도 그렇다 */
export function onEnd(x: number, z: number): { y: number; w: number } | null {
  for (let n = 0; n < ENDS.length; n++) {
    const m = mids[n], r = runs[n], e = ENDS[n]; if (Math.hypot(x - m[0][0], z - m[0][1]) > endLength(n) + 40) continue; let best = 5.8, u = -1;
    for (let i = 1; i < m.length; i++) { const [ax, az] = m[i - 1], ex = m[i][0] - ax, ez = m[i][1] - az, L = r[i] - r[i - 1], k = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (L * L))), d = Math.hypot(x - ax - ex * k, z - az - ez * k); if (d < best) { best = d; u = r[i - 1] + L * k; } }
    if (u >= 0) return { y: levelAt(e, u), w: ease(u / e.lead) * (e.mouth ? 1 : ease((endLength(n) - u) / 40)) };
  }
  return null;
}
/** 지도 선로의 묻힌 토막을 잰 자리로 바꾼다. kinds 는 바꾼 뒤의 갈래(0 땅 위, 2 터널)를 답한다 */
export function reroute(tracks: P2[][]): { tracks: P2[][]; kind(x: number, z: number): number | null } {
  const holes: P2[][] = [], done = tracks.map((t) => t.slice());
  ENDS.forEach((e, n) => {
    const m = mids[n], A = m[0], B = m[m.length - 1], [ux, uz] = [(m[1][0] - A[0]) / runs[n][1], (m[1][1] - A[1]) / runs[n][1]];
    const spot = (t: P2[], p: P2) => { let best = Infinity, s = 0, at = 0, q: P2 = t[0]; for (let i = 1; i < t.length; i++) { const [ax, az] = t[i - 1], ex = t[i][0] - ax, ez = t[i][1] - az, L = Math.hypot(ex, ez) || 1, k = Math.min(1, Math.max(0, ((p[0] - ax) * ex + (p[1] - az) * ez) / (L * L))), c: P2 = [ax + ex * k, az + ez * k], d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < best) { best = d; at = s + L * k; q = c; } s += L; } return { d: best, at, q }; };
    const hit = done.map((t, i) => ({ i, a: spot(t, A), b: spot(t, B) })).filter((h) => h.a.d < 14 && h.b.d < 26).map((h) => ({ ...h, l: (h.a.q[1] - A[1]) * ux - (h.a.q[0] - A[0]) * uz })).sort((p, q) => p.l - q.l); if (hit.length !== 2) return;
    hit.forEach((h, k) => {
      const t = done[h.i], back = h.a.at > h.b.at, road = back ? t.slice().reverse() : t, a = spot(road, A).at, b = spot(road, B).at + (e.mouth ? 50 : 34), own = e.pair.map((q): P2 => (k ? [q[2], q[3]] : [q[0], q[1]]));
      let s = 0; const head: P2[] = [], tail: P2[] = []; road.forEach((p, i) => { s += i ? Math.hypot(p[0] - road[i - 1][0], p[1] - road[i - 1][1]) : 0; if (s < a - 26) head.push(p); if (s > b) tail.push(p); });
      // 성긴 지도 선로에서도 이을 자리가 멀지 않게 자른 점을 하나씩 더한다
      const cut = (d: number): P2 | null => { let c = 0; for (let i = 1; i < road.length; i++) { const L = Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]); if (c + L >= d && d >= 0) { const f = (d - c) / L; return [road[i - 1][0] + (road[i][0] - road[i - 1][0]) * f, road[i - 1][1] + (road[i][1] - road[i - 1][1]) * f]; } c += L; } return null; };
      const p0 = cut(a - 26), p1 = cut(b), out = [...head, ...(p0 ? [p0] : []), ...own, ...(p1 ? [p1] : []), ...tail]; if (e.mouth && p1) holes.push([own[own.length - 1], p1]); done[h.i] = back ? out.reverse() : out;
    });
  });
  const near = (p: P2[], x: number, z: number, r: number) => p.some((b, i) => { if (!i) return false; const a = p[i - 1], ex = b[0] - a[0], ez = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * k, z - a[1] - ez * k) < r; });
  const own = ENDS.flatMap((e) => [e.pair.map((q): P2 => [q[0], q[1]]), e.pair.map((q): P2 => [q[2], q[3]])]);
  return { tracks: done, kind: (x, z) => (own.some((p) => near(p, x, z, 0.6)) ? 0 : holes.some((p) => near(p, x, z, 0.6)) ? 2 : null) };
}

/** 자갈밭과 깎은 골의 테두리: u0~u1, 옆으로 v0~v1 */
const ring = (n: number, u0: number, u1: number, v0: number, v1: number): number[] => { const us = [u0, ...runs[n].filter((u) => u > u0 + 1 && u < u1 - 1), u1]; return [...us.map((u) => endAt(n, u, v0)), ...us.reverse().map((u) => endAt(n, u, v1))].flatMap((p) => [cm(p.x), cm(p.z)]); };
const SINK = 0.55, DEEP = 11.5;
const beds = ENDS.flatMap((e, n): Tilt[] => {
  const L = endLength(n), M = e.mouth, u1 = M ? L - 20 + DEEP * 0.55 : L - 18, us = [...runs[n].filter((u) => u > e.lead * 0.5 && u < u1 - 2), u1], c = [e.lead * 0.5, ...us].flatMap((u) => { const p = endAt(n, u); return [cm(p.x), cm(p.z), cm(p.y - SINK)]; });
  const cut: Tilt = { p: ring(n, e.lead * 0.5, u1, -e.half - 1, e.half + 1), fade: e.fade, c };
  const out: Tilt[] = [];
  if (M) { // 입구 위의 흙마루: 아치 꼭대기를 덮을 만큼만 남기고 산비탈로 잇는다
    const P = (u: number, v: number): P2 => [cm(M.at[0] + M.to[0] * u - M.to[1] * v), cm(M.at[1] + M.to[1] * u + M.to[0] * v)], y = levelAt(e, L);
    out.push({ p: [P(DEEP - 1, -11), P(DEEP + 17, -11), P(DEEP + 17, 11), P(DEEP - 1, 11)].flat(), fade: 14, c: [...P(DEEP - 1, 0), cm(y + 8.4), ...P(DEEP + 17, 0), cm(y + 10.5)] });
  }
  if (e.field) { const [u0, u1, v] = e.field, us = Array.from({ length: 6 }, (_, i) => u0 + ((u1 - u0) * i) / 5); out.push({ p: ring(n, u0, u1, 0, v), fade: 7, c: us.flatMap((u) => { const q = endAt(n, u); return [cm(q.x), cm(q.z), cm(q.y - 0.7)]; }) }); }
  if (e.side) { const p = e.side.p, q = p.map((a, i): [number, number, number, number, number] => { const s = p[Math.max(0, i - 1)], t = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(t[0] - s[0], t[1] - s[1]), tx = (t[0] - s[0]) / d, tz = (t[1] - s[1]) / d; return [a[0], a[1], tx, tz, i]; }); const rim = (v: number) => q.map(([x, z, tx, tz]): P2 => [cm(x - tz * v), cm(z + tx * v)]); out.push({ p: [...rim(-3.6), ...rim(3).reverse()].flat(), fade: 14, c: q.flatMap(([x, z]) => [x, z, cm((onEndFar(n, x, z) ?? 0) + e.side!.up - SINK)]) }); }
  return [...out, cut];
});
/** 곁선로에서 가장 가까운 본선의 높이 */
function onEndFar(n: number, x: number, z: number) { const L = endLength(n); let best = Infinity, y = null as number | null; for (let u = 0; u <= L; u += 2) { const p = endAt(n, u), d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; y = p.y; } } return y; }
export const sideTrack = (n: number) => { const e = ENDS[n].side; return e ? e.p.map(([x, z]): [number, number, number] => [x, z, onEndFar(n, x, z)! + e.up]) : null; };
const gravel = ENDS.flatMap((e, n): WaysideDef[] => {
  const L = endLength(n), u1 = e.mouth ? L - 15 : L - 18, N = Math.ceil((u1 - e.lead * 0.5) / 90), at = (i: number) => e.lead * 0.5 + ((u1 - e.lead * 0.5) * i) / N;
  return Array.from({ length: N }, (_, i): WaysideDef => ({ kind: 'patch', mat: 'gravel', from: e.s, to: e.s + 10, up: 0.03, xz: [ring(n, at(i), at(i + 1), -e.half, e.half)] }));
});
/** 풀과 나무를 두지 않는 자리: 자갈밭과 그 바로 옆, 입구 앞 */
const CLEAR: P2[][] = ENDS.flatMap((e, n) => { const L = endLength(n), g = ring(n, 0, e.mouth ? L - 6 : L, -e.half - 3, e.half + 3), pts = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i): P2 => [p[i * 2], p[i * 2 + 1]]); return [pts(g), ...(e.side ? [[...e.side.p.map(([x, z]): P2 => [x + 1, z + 4]), ...e.side.p.slice().reverse().map(([x, z]): P2 => [x - 1, z - 4])]] : [])]; });
/** 지도의 용담2리길 끝토막: 참고 자료(2026-12)에는 없고 깎은 비탈에 걸린다 */
const DEAD_LANE = { from: 12568, to: 12610, lat: [-44, -10] as [number, number], names: ['용담2리길'] };
/** 21.15~21.6km 선로 북쪽 비탈: 깎은 땅이 가팔라 숲이 저절로 섰지만 참고 자료(2026-12)에는 마른 풀과 흙, 드문드문한 덤불뿐이다. 원래 있던 나무 무더기(x 8607~8630, 8739~8767, 8807~8884)는 남긴다 */
const BARE21: [number, number, number, number][] = [[8505, 8648, 2172, 2232], [8648, 8711, 2150, 2200], [8711, 8729, 2140, 2192], [8729, 8778, 2160, 2188], [8778, 8800, 2132, 2186], [8800, 8884, 2161, 2180]];
const SCRUB21: WaysideDef[] = [
  ...[[8618, 2192, 8620, 2183, 8640, 2172, 8660, 2163, 8691, 2160, 8694, 2172, 8672, 2178, 8640, 2187], [8776, 2156, 8800, 2148, 8838, 2143, 8842, 2157, 8812, 2164, 8786, 2170]].map((xz): WaysideDef => ({ kind: 'patch', mat: 'fallow', from: 21200, to: 21210, xz: [xz] })),
  ...([[21200, -85.7, 2.4, 0.9], [21206, -90.3, 3.2, 1.2], [21195, -92.4, 2, 0.7], [21233, -105.3, 3.6, 0.9], [21242, -119.8, 2.4, 1.2], [21281, -149.6, 3.2, 0.7], [21291, -145.8, 2, 0.9], [21295, -157.2, 3.6, 1.2], [21305, -154.6, 2.4, 0.7], [21311, -165.5, 3.2, 0.9], [21321, -161.7, 2, 1.2], [21327, -171.7, 3.6, 0.7], [21337, -169.0, 2.4, 0.9], [21343, -176.6, 3.2, 1.2], [21269, -133.1, 2, 0.7], [21163, -69.5, 3.6, 0.9], [21174, -76.7, 2.4, 1.2], [21388, -174.4, 3.2, 0.7]] as const).map(([s, lat, r, h]): WaysideDef => ({ kind: 'green', from: s - r, to: s + r, lat: [lat - r * 0.7, lat + r * 0.7], h, leaf: 'rank' })),
];
/** 끼운 구간(능내~양수)에는 땅과 나무만 맞춘다. 자갈밭은 이어 그린 길이 깐다 */
export const railEnds = (d: SectionDef, floor = true): SectionDef => ({ ...d, tilts: [...(d.tilts ?? []), ...beds], clear: [...(d.clear ?? []), ...CLEAR], ...(floor ? { dropRoads: [...(d.dropRoads ?? []), DEAD_LANE] } : {}), noWoods: [...(d.noWoods ?? []), ...BARE21], wayside: [...(d.wayside ?? []), ...(floor ? [...gravel, ...SCRUB21] : [])] });
