import type { HanYardDef, Hue } from './hangang-parts';

type P = [number, number];
/** 새로 그은 노선(hangang-trace.ts 의 한 항목)을 따라 바닥을 [노선 거리, 옆 거리] 로 적는 도우미 */
export function floorOn(T: { from: number; p: number[] }) {
  const N = T.p.length / 2;
  /** [노선 거리, 옆 거리] → 게임 좌표 */
  const world = ([s, l]: P): P => {
    const u = Math.min(N - 2, Math.max(0, (s - T.from) / 4)), i = Math.floor(u), f = u - i, X = (k: number) => T.p[2 * Math.min(N - 1, Math.max(0, k))], Z = (k: number) => T.p[2 * Math.min(N - 1, Math.max(0, k)) + 1];
    const dir = (k: number): P => { const x = X(k + 1) - X(k - 1), z = Z(k + 1) - Z(k - 1), h = Math.hypot(x, z); return [x / h, z / h]; }, a = dir(i), b = dir(i + 1), tx = a[0] + (b[0] - a[0]) * f, tz = a[1] + (b[1] - a[1]) * f, h = Math.hypot(tx, tz);
    return [X(i) + (X(i + 1) - X(i)) * f - (tz / h) * l, Z(i) + (Z(i + 1) - Z(i)) * f + (tx / h) * l];
  };
  /** 점들을 지나는 매끈한 곡선 */
  const soft = (p: P[], step = 1.4): P[] => p.flatMap((q, i): P[] => {
    if (i === p.length - 1) return [q];
    const a = p[Math.max(0, i - 1)], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - q[0], c[1] - q[1]) / step));
    return Array.from({ length: n }, (_, k): P => { const t = k / n, h = (j: 0 | 1) => 0.5 * (2 * q[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * q[j] + 4 * c[j] - d[j]) * t * t + (3 * q[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return [h(0), h(1)]; });
  });
  const face = (p: P[]): P[] => p.map(world).map(([x, z]) => [-z, x]);
  /** 두 가장자리 사이. 둘 다 거리가 늘어나는 차례로 적는다 */
  const between = (a: P[], b: P[]) => face([...soft(a), ...soft(b).reverse()]);
  /** 점 하나를 원점으로 [동쪽, 남쪽] m */
  const from = (o: P, p: P[]): P[] => p.map(([e, s]) => [-(o[1] + s), o[0] + e]);
  const way = (p: P[]) => soft(p, 3).map(world);
  /** 노면 그림이 옆 거리로 색을 고르므로, 좌표가 커지지 않게 바닥마다 원점을 가까이 둔다 */
  const YARD = (s: [number, number], q: Omit<HanYardDef, 's' | 'at' | 'dir'>): HanYardDef => {
    const o = world([(s[0] + s[1]) / 2, 0]), near = (p: P[]) => p.map(([d, l]): P => [d + o[1], l - o[0]]);
    return { s, at: o, dir: 0, ...q, ...(q.faces ? { faces: q.faces.map((f) => ({ ...f, poly: near(f.poly), ...(f.hole ? { hole: near(f.hole) } : {}) })) } : {}), ...(q.lines ? { lines: q.lines.map((f) => ({ ...f, pts: near(f.pts) })) } : {}), ...(q.kerbs ? { kerbs: q.kerbs.map((f) => ({ ...f, pts: near(f.pts) })) } : {}) };
  };
  const row = (a: number, b: number, step: number, l0: number, l1: number) => [...Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + ((b - a) * i) / Math.round((b - a) / step)).map((s): P[] => [[s, l0], [s, l1]]), [[a, l0 < l1 ? l1 : l0], [b, l0 < l1 ? l1 : l0]] as P[]];
  const white = (pts: P[], w = 0.11) => ({ pts, color: 'white' as const, w });
  const both = (half: number, hue: Hue = 'asphalt') => [{ lat: [-half, half] as [number, number], hue, edge: 'white' as const }];
  return { world, soft, face, between, from, way, YARD, row, white, both };
}
