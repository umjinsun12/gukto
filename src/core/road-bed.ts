import type { RoadData } from '../sections/types';
import type { Route } from './route';
import { clamp } from './math';
import { wayWidth } from './road-width';

const STEP = 6, CELL = 16, REACH = 24, MARGIN = 2.4;
const LOOSE = 1 + 1e-9;
interface Way { k: string; name: string; /** 따로 그리는 길: 땅만 고르고 포장은 깔지 않는다 */ own?: boolean; half: number; /** 땅을 고르는 반폭. 넓은 한 방향 찻길은 포장보다 조금 좁게 잡아 둘레 비탈을 덜 바꾼다 */ bed: number; /** 한 방향 찻길의 차로 수 */ lanes?: number; x: number[]; y: number[]; z: number[] }

/** 높이를 정해 둔 선에서 8m 안이면 그 높이, 아니면 null */
const levelAt = (levels: number[][], x: number, z: number) => {
  let best = 8, y: number | null = null;
  for (const c of levels) for (let i = 0; i < c.length - 3; i += 3) { const ex = c[i + 3] - c[i], ez = c[i + 5] - c[i + 2], k = clamp(((x - c[i]) * ex + (z - c[i + 2]) * ez) / (ex * ex + ez * ez), 0, 1), d = Math.hypot(x - c[i] - ex * k, z - c[i + 2] - ez * k); if (d < best) { best = d; y = c[i + 1] + (c[i + 4] - c[i + 1]) * k; } }
  return y;
};

/** 도로 자리의 땅을 고른다. 고도 격자(약 10m)만 쓰면 비탈의 도로가 출렁이므로,
 *  도로마다 길이 방향으로 매끈한 높이를 정하고 좌우를 평평하게 깎거나 돋운다. */
export class RoadBed {
  readonly ways: Way[] = [];
  /** 고가 끝에 이으려고 올린 찻길 */
  private readonly lifted = new Set<number>();
  private readonly grid = new Map<number, number[]>();
  private stamp = 0; private seen: Int32Array; private best: Float64Array; private at: Float64Array;

  constructor(roads: RoadData[], private readonly route: Route, natural: (x: number, z: number) => number, water: number, width: (k: string) => number, private readonly flat: (s: number, lateral: number) => number = () => 7.5, /** 고가의 양 끝 [x, 높이, z]. 여기서 끝나는 찻길은 그 높이까지 둑으로 올린다 */ ends: [number, number, number, /** 찻길 끝을 찾는 거리(m) */ number?][] = [], /** 높이를 정해 둔 선 [x, 높이, z, …](SectionDef.roadLevels) */ levels: number[][] = []) {
    const bridges = ends.length;
    // 높이를 정해 둔 선은 노선 전체의 것이 들어온다. 찻길마다 8m 안에 들 수 있는 선만 골라 본다
    const spread = (p: number[], step: number, off: number, pad: number) => { let a = Infinity, b = -Infinity; for (let i = off; i < p.length; i += step) { if (p[i] < a) a = p[i]; if (p[i] > b) b = p[i]; } return [a - pad, b + pad]; }, boxes = levels.map((c) => [spread(c, 3, 0, 8), spread(c, 3, 2, 8)]);
    const raw = (x: number, z: number) => (natural(x, z) * 2 + natural(x + 7, z) + natural(x - 7, z) + natural(x, z + 7) + natural(x, z - 7)) / 6;
    const list = roads.filter((r) => !r.b && width(r.k) >= 3.5 && r.p.length >= 4).sort((a, b) => width(b.k) - width(a.k));
    for (const r of list) {
      const half = Math.max(width(r.k), r.o ? wayWidth(r) : 0) / 2, bed = r.o ? Math.max(width(r.k) / 2, half - 0.8) : half, X: number[] = [], Z: number[] = [];
      const cum = [0]; for (let i = 2; i < r.p.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]));
      const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / STEP));
      for (let i = 0, j = 1; i <= n; i++) { const s = (L * i) / n; while (j < cum.length - 1 && cum[j] < s) j++; const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1); X.push(r.p[j * 2 - 2] + (r.p[j * 2] - r.p[j * 2 - 2]) * t); Z.push(r.p[j * 2 - 1] + (r.p[j * 2 + 1] - r.p[j * 2 - 1]) * t); }
      if (!X.some((x, i) => route.nearest(x, Z[i], 330))) continue;
      const [x0, x1] = spread(X, 1, 0, 0), [z0, z1] = spread(Z, 1, 0, 0), close = levels.filter((_, i) => { const [bx, bz] = boxes[i]; return bx[0] <= x1 && bx[1] >= x0 && bz[0] <= z1 && bz[1] >= z0; });
      const limit = X.map((x, i) => { const y = close.length ? levelAt(close, x, Z[i]) : null; return y === null ? this.limits(x, Z[i], bed) : ([y, y] as [number, number]); }), hold = (i: number, y: number) => Math.max(water + 0.9, clamp(y, limit[i][0], limit[i][1]));
      let Y = X.map((x, i) => hold(i, raw(x, Z[i])));
      // 먼저 놓인 넓은 도로와 만나는 끝은 그 도로 높이에 맞춘다
      const pin = X.map(() => false);
      for (const e of [0, n]) { pin[e] = true; const w = this.nearestWay(X[e], Z[e], 5); if (w) Y[e] = w.y; }
      for (let pass = 0; pass < 26; pass++) { const s = Y.slice(); for (let i = 1; i < n; i++) if (!pin[i]) Y[i] = hold(i, (s[i - 1] + s[i] * 2 + s[i + 1]) / 4); }
      // 한 면으로 그린 4차로(SectionDef.dual)에 붙는 나들목 길은 4차로 높이에 맞춘다. 높이가 다르면 사이로 풀이 솟는다
      if (!r.k.startsWith('dual') && this.ways.some((w) => w.k.startsWith('dual'))) for (let i = 0; i <= n; i++) { const w = this.nearestWay(X[i], Z[i], 23); if (!w || !this.ways[w.id].k.startsWith('dual')) continue; const u = clamp((w.d - this.ways[w.id].half - half - 1) / 7, 0, 1); Y[i] = w.y + (Y[i] - w.y) * u; }
      // 높이를 적은 찻길: 적은 점 사이는 그 높이로 곧게 잇고, 적지 않은 점 쪽으로는 잰 높이로 풀린다
      if (r.h) { const v = r.h; for (let i = 0, j = 1; i <= n; i++) { const s = (L * i) / n; while (j < cum.length - 1 && cum[j] < s) j++; const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1), a = v[j - 1], b = v[j]; Y[i] = (a ?? Y[i]) * (1 - t) + (b ?? Y[i]) * t; } }
      this.insert({ k: r.k, name: r.n, own: r.own, half, bed, ...(r.o && { lanes: r.l || 1 }), x: X, y: Y, z: Z });
    }
    // 올린 찻길의 다른 끝에 이어지는 찻길도 차례로 올린다
    const reach = 130, done = new Set<string>();
    for (let k = 0; k < ends.length && k < Math.max(40, bridges * 3); k++) for (const [id, w] of this.ways.entries()) for (const e of [0, w.x.length - 1]) {
      const [x, y, z] = ends[k], up = y - 0.12 - w.y[e], n = w.x.length - 1, tag = `${id}|${e}`; if (Math.hypot(x - w.x[e], z - w.z[e]) > (k < bridges ? ends[k][3] ?? 12 : 3) || up < (k < bridges ? -0.3 : 0.4) || done.has(tag)) continue; done.add(tag); this.lifted.add(id);
      const short = n * STEP < 60; // 짧은 토막은 통째로 올리고 다음 찻길에서 낮춘다
      for (let i = 0, d = 0; i <= n; i++) { const j = Math.abs(e - i), u = short ? 1 : clamp(1 - d / reach, 0, 1); w.y[j] += (y - 0.12 - w.y[j]) * u * u * (3 - 2 * u); if (i < n) { const q = Math.abs(e - i - 1); d += Math.hypot(w.x[q] - w.x[j], w.z[q] - w.z[j]); } }
      ends.push([w.x[n - e], w.y[n - e] + 0.12, w.z[n - e]]);
    }
    this.seen = new Int32Array(this.ways.length); this.best = new Float64Array(this.ways.length); this.at = new Float64Array(this.ways.length);
  }

  /** 자전거길 성토·절토와 어긋나지 않는 높이 범위 */
  private limits(x: number, z: number, half: number): [number, number] {
    const r = this.route.nearest(x, z, 60); if (!r) return [-1e4, 1e4];
    if (r.bridge) return [-1e4, r.y - 4.4 + Math.max(0, r.d - 9) * 0.35];
    const e = Math.max(0, r.d - this.flat(r.s, r.lateral) - half - MARGIN), bed = r.y - 0.14; return [bed - e / 1.9, bed + e / 1.7];
  }
  private key(i: number, j: number) { return (i + 4096) * 8192 + j + 4096; }
  private insert(w: Way) {
    const id = this.ways.push(w) - 1;
    for (let i = 0; i < w.x.length - 1; i++) {
      const x0 = Math.min(w.x[i], w.x[i + 1]) - REACH, x1 = Math.max(w.x[i], w.x[i + 1]) + REACH, z0 = Math.min(w.z[i], w.z[i + 1]) - REACH, z1 = Math.max(w.z[i], w.z[i + 1]) + REACH;
      for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) { const k = this.key(a, b), c = this.grid.get(k); if (c) c.push(id, i); else this.grid.set(k, [id, i]); }
    }
  }
  /** 찻길 토막까지의 거리의 제곱. 먼 것은 이것만으로 거르고, 남는 것만 Math.hypot 으로 잰다(답은 그대로다) */
  private gap(id: number, i: number, x: number, z: number) {
    const w = this.ways[id], ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = x - ax - dx * t, v = z - az - dz * t; this.u = u; this.v = v; this.t = t; return u * u + v * v;
  }
  private u = 0; private v = 0; private t = 0;
  private rise(id: number, i: number) { const y = this.ways[id].y; return y[i] + (y[i + 1] - y[i]) * this.t; }
  private hit(id: number, i: number, x: number, z: number): [number, number] {
    const w = this.ways[id], ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return [Math.hypot(x - ax - dx * t, z - az - dz * t), w.y[i] + (w.y[i + 1] - w.y[i]) * t];
  }
  nearestWay(x: number, z: number, max: number, skip = -1) {
    const c = this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))); let best: { id: number; d: number; y: number } | null = null;
    if (c) for (let q = 0; q < c.length; q += 2) { if (c[q] === skip) continue; const most = best ? best.d : max; if (this.gap(c[q], c[q + 1], x, z) > most * most * LOOSE) continue; const d = Math.hypot(this.u, this.v); if (d < max && (!best || d < best.d)) best = { id: c[q], d, y: this.rise(c[q], c[q + 1]) }; }
    return best;
  }
  /** 올린 찻길을 받치는 둑의 높이. 노면 폭은 평평하고 그 밖은 비탈이다. 올린 찻길이 없으면 null */
  embank(x: number, z: number) {
    if (!this.lifted.size) return null;
    const c = this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!c) return null;
    let d = Infinity, y = 0; for (let q = 0; q < c.length; q += 2) if (this.lifted.has(c[q])) { const [e, h] = this.hit(c[q], c[q + 1], x, z), k = Math.max(0, e - this.ways[c[q]].bed - 2); if (e < REACH && k - h * 1e-3 < d) { d = k - h * 1e-3; y = h - k * 1.25; } }
    return d < Infinity ? y : null;
  }
  /** 도로에 맞춰 고른 땅 높이 */
  shape(x: number, z: number, h: number) {
    const c = this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!c) return h;
    const now = ++this.stamp, ids: number[] = [];
    for (let q = 0; q < c.length; q += 2) { const id = c[q], fresh = this.seen[id] !== now, most = fresh ? REACH : this.best[id]; if (this.gap(id, c[q + 1], x, z) > most * most * LOOSE) continue; const d = Math.hypot(this.u, this.v); if (d > REACH) continue; if (fresh) { this.seen[id] = now; this.best[id] = d; this.at[id] = this.rise(id, c[q + 1]); ids.push(id); } else if (d < this.best[id]) { this.best[id] = d; this.at[id] = this.rise(id, c[q + 1]); } }
    // 가까운 도로가 마지막에 오도록 먼 것부터 적용한다
    if (ids.length > 1) ids.sort((a, b) => this.best[b] - this.ways[b].bed - (this.best[a] - this.ways[a].bed));
    for (const id of ids) { const out = Math.max(0, this.best[id] - this.ways[id].bed - MARGIN), y = this.at[id]; h = clamp(h, y - out / 1.7, y + out / 1.4); }
    return h;
  }
}
