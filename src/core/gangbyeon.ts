import type { SectionVector } from '../sections/types';
import { clamp, lerp, smoothstep } from './math';
import type { Route } from './route';

/** 하단동 강변대로의 단면(전체 노선 363.2~365.2km). 옆 거리는 붉은 자전거길 가운데(노선)에서 재고 오른쪽(강)이 +.
 *  참고 자료를 노선을 따라 곧게 펴서 차선, 턱, 화단, 가로등의 자리를 쟀고 2025-10-29, 11-04, 11-05 참고 자료로 확인했다. 높이는 모두 어림이다 */
export const ROAD = { from: -120, to: 2064, /** 여기부터 오른쪽 두 차로는 블렌더 모형(eastroad)이 맡는다 */ join: 2019.6, joinLat: -8.7, right: -3.25, curb: -3.6, median: [-19.65, -16.95] as const, left: -33.3, far: -50 };
type Line = [number, number][];
const on = (l: Line, x: number) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const a = l[i - 1], b = l[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** 남쪽 끝에서 하굿둑 다리 쪽으로 벌어지는 거리: 가운데 화단(중앙선)과 왼쪽 턱 */
const MID: Line = [[1990, 0], [2000, -0.6], [2010, -1], [2030, -2.2], [2050, -3.5], [2066, -4.7]], LEFT: Line = [[1990, 0], [2000, -1.7], [2020, -3.1], [2040, -4.2], [2066, -5]];
export const midShift = (s: number) => on(MID, s); export const leftShift = (s: number) => on(LEFT, s);
/** 찻길이 자전거길보다 낮은 깊이. 하굿둑 어귀에서는 모형의 찻길 높이로 올라온다 */
export const roadDrop = (s: number) => lerp(-0.2, -0.02, smoothstep(1985, ROAD.join, s));
/** 길가에 차를 세우는 콘크리트 자리 [처음, 끝]. 여기서는 턱이 자전거길 바로 옆으로 물러난다 */
export const BAY = [1465, 1660] as const;
export const rightEdge = (s: number) => (s > ROAD.join ? ROAD.joinLat : lerp(ROAD.right, -1.5, smoothstep(BAY[0] - 9, BAY[0], s) * (1 - smoothstep(BAY[1], BAY[1] + 9, s))));
/** 왼쪽으로 다른 길이 붙는 어귀 [처음, 끝] */
export const MOUTHS: [number, number][] = [[319, 343], [1195, 1223]];
export const mouth = (s: number) => MOUTHS.some(([a, b]) => s > a && s < b);
/** 왼쪽 보도의 [바깥, 안]. 1240m 부터는 나무를 심은 띠가 찻길과 보도 사이에 있다 */
export const walk = (s: number): [number, number] => { const e = leftShift(s); return s > 1240 ? [-39.6 + e, -36.6 + e] : [-36.8 + e, ROAD.left + e]; };
/** 물가의 낮은 담. 노선 옆 땅은 여기까지 평평하다 */
export const WALL = 6.9;
/** 담 너머 돌비탈이 물에 닿는 옆 거리와 그 높이(물 높이 0.9m 아래) */
export const BANK = { l: 14.8, y: 0.5 };
/** 1230~1256m 물가로 내민 전망 자리 */
export const LOOKOUT = [1230, 1257] as const;
export const slopeAt = (y: number, l: number) => lerp(y - 0.28, BANK.y, clamp((l - WALL - 0.15) / (BANK.l - WALL - 0.15), 0, 1.4));
/** 가운데 화단이 솟은 토막 [처음, 끝]. 사이는 건널목과 되돌아 도는 틈이다 */
export const BEDS: [number, number][] = [[-120, 0], [6, 107], [111, 213], [217, 312], [343, 421], [428, 526], [532, 618], [640, 737], [742, 842], [847, 950], [953, 1055], [1303, 1342], [1347, 1447], [1452, 1552], [1557, 1662], [1664, 1765], [1770, 1868], [1870, 1997]];
export const inBed = (s: number) => BEDS.some(([a, b]) => s > a && s < b);

/** 노선의 앞뒤를 곧게 늘려 잰 자리 */
export function roadAt(route: Route, x: number, z: number, reach: number): { s: number; l: number; y: number } | null {
  const h = route.nearest(x, z, reach); if (h && h.s > 0.5) return h.d > Math.abs(h.lateral) + 1 ? null : { s: h.s, l: h.lateral, y: h.y };
  const p = route.at(0), dx = x - p.x, dz = z - p.z, s = dx * p.tx + dz * p.tz, l = dz * p.tx - dx * p.tz; return Math.abs(l) > reach || s > 3 || s < ROAD.from - 30 ? null : { s: Math.min(s, 0.5), l, y: p.y };
}
const live = (s: number) => smoothstep(ROAD.from - 20, ROAD.from, s) * (1 - smoothstep(ROAD.to, ROAD.to + 14, s));

/** 단면대로 다듬은 땅 높이. h 는 고도 자료의 높이 */
export function roadGround(route: Route, x: number, z: number, h: number) {
  const q = roadAt(route, x, z, 52); if (!q || q.s < ROAD.from - 20 || q.s > ROAD.to + 14 || (q.l > -1.3 && q.l < 2)) return h; const { s, l, y } = q, c = midShift(s), k = live(s), low = y + roadDrop(s) - 0.03;
  if (l > 0) { const v = (l < WALL + 0.2 ? y - 0.06 : l < BANK.l + 3 ? slopeAt(y, l) - 0.4 : h) - (l > 6 && s > LOOKOUT[0] && s < LOOKOUT[1] ? 0.5 : 0); return lerp(h, v, live(s) * (1 - smoothstep(2006, 2014, s))); }
  if (s > ROAD.join - 14 && l > ROAD.joinLat - 0.4) return s < 2086 ? y - 0.17 : h;
  const [a, b] = ROAD.median, out = walk(s)[0], edge = ROAD.left + leftShift(s), v = l > rightEdge(s) ? y - 0.05 : l > edge ? (l > a + c && l < b + c && inBed(s) ? low + 0.19 : low) : mouth(s) ? lerp(low, h, smoothstep(0, 14, edge - l)) : l > out ? y - 0.05 : lerp(y - 0.05, h, smoothstep(0, 11, out - l));
  return lerp(h, v, k);
}
/** 포장과 화단 밑으로 내린 성긴 땅의 깊이. 땅은 2.5m 넘는 칸이라 그대로 두면 턱과 포장을 뚫고 나온다 */
export function roadUnder(route: Route, x: number, z: number) {
  const q = roadAt(route, x, z, 52); if (!q || q.s < ROAD.from || q.s > ROAD.to ) return 0; if (q.l < 0 && q.s > ROAD.join - 4 && q.l > ROAD.joinLat - 1) return q.l < -2 ? 0.3 : 0; if (q.l > 0) return q.l > 4 && q.l < 7 && q.s < 2010 ? 0.25 : 0;
  return q.l < -1.5 && q.l > ROAD.left + leftShift(q.s) - (mouth(q.s) ? 8 : 0.6) ? 0.7 : q.l < -1.5 && q.l > walk(q.s)[0] + 0.6 ? 0.25 : 0;
}
/** 풀과 나무를 두지 않는 포장 */
export function roadCovers(route: Route, x: number, z: number) {
  const q = roadAt(route, x, z, 52); if (!q || q.s < ROAD.from || q.s > ROAD.to + 6) return false; const { s, l } = q; if (l > 0) return s < 2012 && l > (s < 0 ? 0 : 4.3) && l < BANK.l + 1;
  const [a, b] = walk(s); if (l < rightEdge(s) + 0.1 && l > ROAD.left + leftShift(s) - 0.2) return true; if (s < 0 && l > -3.3) return true;
  return (l > a - 0.2 && l < b + 0.2) || (mouth(s) && l < 0 && l > -46);
}
/** 촘촘한 띠로 따로 그린 땅이라 식물을 잰 높이에 맞춰 심는 자리 */
export const nearRoad = (route: Route, x: number, z: number) => { const q = roadAt(route, x, z, 52); return !!q && q.s > ROAD.from && q.s < ROAD.to && ((q.l < -1.3 && q.l > walk(q.s)[0] - 1) || (q.l > 3 && q.l < 7.4 && q.s < 2010)); };

/** 왼쪽 길가의 창고와 상가(OSM 에 윤곽이 없다). 자리는 참고 자료, 층수와 빛깔은 참고 자료에서 어림했다: [처음, 끝, 바깥, 안, 높이, 꼴, 벽, 지붕] */
export type Low = [number, number, number, number, number, 'shed' | 'shop' | 'ribbon' | 'brick' | 'canopy', string, string];
export const LOWS: Low[] = [
  [-110, -4, -90, -47, 7.6, 'shed', '#a9b4bb', '#4f86c6'], [2, 62, -90, -47, 7.6, 'shed', '#a9b4bb', '#4f86c6'], [83, 143, -102, -46.5, 7.6, 'shed', '#aebab6', '#7fb9ad'], [162, 180, -120, -46.5, 7.4, 'shed', '#aebab6', '#7fb9ad'], [236, 312, -53, -47, 5, 'canopy', '#e8e9e6', '#e8e9e6'],
  [333, 350, -65, -47, 6, 'canopy', '#3c8f8a', '#e4e2da'], [389, 408, -56, -42, 5.4, 'canopy', '#3c8f8a', '#5a95cf'], [456, 487, -98, -47.5, 8, 'shed', '#c3c9cb', '#eceeee'], [488, 517, -92, -47.5, 8, 'shed', '#a9b6bd', '#4d8fc9'], [519, 549, -88, -47.5, 8.4, 'shed', '#aebbbd', '#68b3c4'], [551, 580, -82, -47.5, 8.4, 'shed', '#aebbbd', '#7ab8c0'], [582, 611, -76, -47.5, 8.4, 'shed', '#b9c4c6', '#7cc4d2'],
  [613, 640, -52, -41, 5, 'shed', '#cdd3d5', '#4b86bd'], [622, 636, -76, -53, 6.4, 'shed', '#d6dcde', '#8cc0dd'], [642, 654, -52, -40.5, 5, 'shed', '#d9d2c6', '#c79c85'], [656, 673, -52, -41, 6, 'shed', '#dcdfdf', '#b9bfc3'], [676, 700, -64, -40, 6.4, 'shed', '#d4d7d6', '#4b5a58'], [702, 718, -58, -39.5, 8, 'shed', '#e3e5e4', '#cfd3d4'],
  [720, 728, -58, -39.5, 10, 'shop', '#dfe2e3', '#a9a79f'], [730, 745, -50, -39.5, 13.4, 'ribbon', '#c9d0d3', '#6fae8f'], [748, 757, -51, -39.5, 7, 'shop', '#d9d6cd', '#8a8f8c'], [762, 780, -51, -39.5, 13.4, 'ribbon', '#a9b1b6', '#5f9c84'], [787, 802, -55, -41, 11, 'shop', '#e0e1de', '#d9dada'], [804, 822, -54, -39.5, 17, 'shop', '#ecdfd9', '#878d92'], [826, 843, -57, -39.5, 18.5, 'shop', '#dfe6ea', '#a9a79f'],
  [845, 853, -59, -40.5, 7, 'shed', '#d5dbdd', '#8fb9cc'], [855, 866, -60, -40.5, 7, 'shed', '#d5dbdd', '#3f7cc0'], [868, 877, -60, -40, 7, 'shop', '#e2e4e3', '#8cb6c4'], [880, 898, -56, -41, 11, 'shop', '#dde1e2', '#77bf9b'], [899, 935, -74, -46.5, 15, 'ribbon', '#eceeee', '#74bd98'], [938, 952, -80, -48, 14, 'ribbon', '#e4e7e8', '#74bd98'], [957, 995, -64, -41, 11, 'shop', '#ddd9cd', '#a19f98'],
  [998, 1015, -57, -45, 7.4, 'shop', '#eceded', '#dfe2e6'], [1018, 1057, -58, -46, 10, 'shop', '#eef0f0', '#b0aea4'], [1135, 1155, -53, -42.5, 8, 'brick', '#8a5a48', '#3c4146'],
];
/** 이 모형이 대신하는 OSM 도로 토막을 빼고, 길에서 보이는 아파트를 모형으로 돌린다 */
export function pruneRoad(v: SectionVector, route: Route) {
  const mine = (x: number, z: number, k: string) => { const q = roadAt(route, x, z, 60); if (!q || q.s < ROAD.from || q.s > ROAD.to) return false; return k === 'footway' || k === 'cycleway' || k === 'path' ? q.l > -40 && q.l < 9 : q.l > -38 && q.l < 3; };
  v.roads = v.roads.flatMap((r) => {
    const pts: [number, number][] = []; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i], z = r.p[i + 1], a = pts[pts.length - 1]; if (a) { const n = Math.floor(Math.hypot(x - a[0], z - a[1]) / 6); for (let j = 1; j < n; j++) pts.push([lerp(a[0], x, j / n), lerp(a[1], z, j / n)]); } pts.push([x, z]); }
    if (!pts.some(([x, z]) => mine(x, z, r.k))) return [r];
    const runs: [number, number][][] = [[]]; for (const p of pts) if (mine(...p, r.k)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
    return runs.filter((q) => q.length > 2).map((q) => ({ ...r, p: q.flat() }));
  });
  for (const b of v.buildings) if (tower(b, route)) b.k = 'model';
  const p = (a: number, l: number) => { const o = route.at(Math.max(0, a)), e = Math.min(0, a); return [o.x + o.tx * e - o.tz * l, o.z + o.tz * e + o.tx * l]; };
  for (const [a, b, l0, l1, h, look] of LOWS) if (look !== 'canopy') v.buildings.push({ ...v.buildings[0], p: [...p(a, l0), ...p(a, l1), ...p(b, l1), ...p(b, l0)], l: Math.max(1, Math.round(h / 3.4)), k: 'model', n: '' });
}
/** 길에서 보이는 고층 아파트: 흰 판상형(slab)과 짙은 띠가 선 탑상형(tower) */
export function tower(b: { p: number[]; l: number; k: string }, route: Route): 'slab' | 'tower' | null {
  if ((b.k !== 'apartments' && b.k !== 'model') || (b.l < 15 && b.l !== 0) || !b.l) return null; let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; }
  const h = route.nearest((x * 2) / b.p.length, (z * 2) / b.p.length, 300); if (!h || h.lateral > -70 || h.s > 2000) return null;
  return h.s > 1195 && h.lateral > -160 ? 'slab' : h.s > 600 && h.s < 1100 && b.l > 20 && h.lateral > -260 ? 'tower' : null;
}
