import { clamp, lerp } from '../core/math';
import type { Route, RouteHit } from '../core/route';

/** 자전거길이 자기 위아래를 지나는 자리. 위는 다리, 아래는 그 밑을 지나는 길이다.
 *  가까운 길 찾기(nearest)는 높이를 모르므로, 겹치는 자리에서는 달려온 쪽의 길을 골라 준다 */
export interface Crossing { x: number; z: number; /** 두 길을 헷갈릴 수 있는 반지름(m) */ r: number; over: [number, number]; under: [number, number] }
export const CROSSINGS: Crossing[] = [
  // 경강교 끝: 고리길로 내려와 지나온 데크 밑을 서쪽으로 지난다
  { x: 19168.8, z: -32268.5, r: 10, over: [42156, 42338], under: [42338, 42556] },
  // 강촌교 남쪽 끝: 강가 길이 다리 밑을 지나고, 마을을 돌아와 그 위로 건넌다
  { x: 28510.7, z: -30865.5, r: 11, over: [54016, 54576], under: [53556, 54016] },
];
/** 지금 달리는 거리(전체 노선). 플레이어는 한 명이다 */
const now = { s: 0 };
export const rideAt = (s: number) => { now.s = s; };
const inside = (q: [number, number], s: number) => s >= q[0] && s < q[1];

/** from~to 사이에서 가장 가까운 자리. s 는 이 노선의 거리. 땅 높이를 잴 때마다 부르므로 4m 점을 바로 읽고, 한 토막이 길어야 6m 라 멀리 있으면 그만큼 건너뛴다 */
export function nearestIn(route: Route, x: number, z: number, from: number, to: number): RouteHit | null {
  const { x: X, z: Z } = route as unknown as { x: Float64Array; z: Float64Array }, a = Math.max(0, Math.floor(from / 4)), b = Math.min(Math.floor(route.length / 4), Math.ceil(to / 4)); if (b <= a) return null;
  let d = Infinity, n = a, u = 0;
  for (let i = a; i < b;) {
    const px = X[i], pz = Z[i], dx = X[i + 1] - px, dz = Z[i + 1] - pz, t = clamp(((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = Math.hypot(x - px - dx * t, z - pz - dz * t);
    if (e < d) { d = e; n = i; u = t; i++; } else i += Math.max(1, Math.floor((e - d) / 6));
  }
  const dx = X[n + 1] - X[n], dz = Z[n + 1] - Z[n], ex = x - X[n] - dx * u, ez = z - Z[n] - dz * u, s = (n + u) * 4;
  return { s, d, lateral: (-ex * dz + ez * dx) / Math.sqrt(dx * dx + dz * dz || 1), y: lerp(route.at(n * 4).y, route.at((n + 1) * 4).y, u), bridge: route.isBridge(s) };
}
/** 이 자리에서 지금 달리는 쪽의 길. 겹치는 자리가 아니면 undefined */
export function levelAt(route: Route, off: number, x: number, z: number): { hit: RouteHit; over: boolean } | undefined {
  const c = CROSSINGS.find((q) => q.over[0] < off + route.length && q.over[1] > off && Math.hypot(x - q.x, z - q.z) < q.r); if (!c) return undefined;
  const over = inside(c.over, now.s) ? true : inside(c.under, now.s) ? false : undefined; if (over === undefined) return undefined;
  const [a, b] = over ? c.over : c.under, hit = nearestIn(route, x, z, a - off, b - off); return hit ? { hit, over } : undefined;
}

/** 노선 전체에 한 번 건다. 달리는 코드가 offset 과 nearest 로 묻는 자리에서 지금 거리를 알아낸다 */
export function levelRoute(route: Route) {
  const near = route.nearest.bind(route), offset = route.offset.bind(route), about = (s: number) => CROSSINGS.some((c) => s > Math.min(c.over[0], c.under[0]) - 60 && s < Math.max(c.over[1], c.under[1]) + 60);
  route.offset = (s, lateral) => { if (about(s) || about(now.s)) now.s = s; return offset(s, lateral); };
  route.nearest = (x, z, maxD, here) => {
    if (here !== undefined && about(here)) now.s = here; // 달리는 쪽이 지금 거리를 알려 주면 그것을 쓴다
    const l = levelAt(route, 0, x, z); if (l) return l.hit.d > (maxD ?? 200) ? null : l.hit;
    const h = near(x, z, maxD, here); if (h && h.d < 12 && (about(h.s) || about(now.s))) now.s = h.s; return h;
  };
}

/** 다리 밑을 지나는 길의 바닥. 가까운 길이 다리로 잡히는 자리에서도 아래 길 둘레를 길 높이로 고른다 */
export function underBed(route: Route, off: number, x: number, z: number, y: number): number {
  for (const c of CROSSINGS) {
    if (Math.hypot(x - c.x, z - c.z) > 34 || c.under[0] > off + route.length || c.under[1] < off) continue;
    const h = nearestIn(route, x, z, c.under[0] - off, c.under[1] - off); if (!h) continue;
    const flat = Math.max(2.6, route.flat(h.s, h.lateral)), bed = h.y - 0.14, out = h.d - flat, o = nearestIn(route, x, z, c.over[0] - off, c.over[1] - off);
    if (o && !o.bridge && o.d < h.d) continue; // 다리 앞의 둑은 그대로 둔다
    y = out <= 0 ? bed : clamp(y, bed - out / 1.7, bed + out / 1.5);
  }
  return y;
}
