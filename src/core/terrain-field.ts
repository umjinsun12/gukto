import type { ReliefDef, SectionData } from '../sections/types';
import { clamp, lerp, smoothstep } from './math';
import type { Floor } from './floor';
import type { Route } from './route';
import { RoadBed } from './road-bed';
import { roadWidth } from './road-width';
import { DamGround } from './hagudduk-ground';
import { SiteGround } from './site-ground';
import { StreetGround } from './street-ground';
import { IhwaGround } from './ihwa-ground';
import { onPlots, plotBox, plotsOf, type Plot } from './house-sites';
import { Cells } from './cells';

export const COVER = { open: 0, forest: 1, farm: 2, urban: 3, wetland: 4, park: 5, water: 6, pine: 7 } as const;

export interface Pad { x: number; z: number; r: number; y: number; /** 포장된 마당: 풀과 나무를 두지 않는다 */ hard?: boolean }

/** 노선을 따라 [처음, 끝] 이 있는 것들. s 가 드는 100m 칸의 것만 차례대로 돌려준다 */
class Spread<T> {
  private readonly cells = new Map<number, T[]>();
  constructor(items: readonly T[], range: (q: T) => [number, number]) { for (const q of items) { const [a, b] = range(q); for (let k = Math.floor(a / 100); k <= Math.floor(b / 100); k++) { const c = this.cells.get(k); if (c) c.push(q); else this.cells.set(k, [q]); } } }
  at(s: number): readonly T[] { return this.cells.size ? this.cells.get(Math.floor(s / 100)) ?? NONE : NONE; }
}
const NONE: never[] = [];

/** 한 판으로 고른 찻길 어귀(SectionDef.tilts) */
type Tilt = NonNullable<SectionData['def']['tilts']>[number] & { box: number[]; zones: Map<number, Zone> };
/** 판을 8m 칸으로 나누어, 그 칸에서 답이 될 수 있는 변과 줄기 토막만 적는다. 차례는 그대로라 답이 바뀌지 않는다 */
interface Zone { /** 0 밖, 1 안, 2 재어 보아야 안다 */ inside: number; /** 칸 전체가 판의 몫 0 */ off: boolean; edges: number[]; spine: number[] }
const ZONE = 8, HALFZ = ZONE * 0.7072;
const boxed = (q: NonNullable<SectionData['def']['tilts']>[number]): Tilt => { const f = q.fade, xs = q.p.filter((_, i) => i % 2 === 0), zs = q.p.filter((_, i) => i % 2 === 1); return { ...q, zones: new Map(), box: [Math.min(...xs) - f, Math.max(...xs) + f, Math.min(...zs) - f, Math.max(...zs) + f] }; };
/** 가장 가까운지 가릴 때 제곱으로 먼저 거른다. 남는 값은 Math.hypot 그대로라 결과가 바뀌지 않는다 */
const LOOSE = 1 + 1e-12;
/** 한 자리의 높이를 재며 같은 판을 여러 번 묻는다(옹벽 마당). 바로 앞의 답을 들고 있는다: w 는 판의 몫, y 는 줄기를 따라 고른 높이 */
const lastTilt = { q: null as Tilt | null, x: NaN, z: NaN, w: 0, y: NaN };
const inPoly = (p: number[], x: number, z: number) => { let inside = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const az = p[j + 1]; if (p[i + 1] > z !== az > z && x < p[j] + ((p[i] - p[j]) * (z - az)) / (p[i + 1] - az)) inside = !inside; } return inside; };
const reach = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const ex = bx - ax, ez = bz - az, k = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); return Math.hypot(x - ax - ex * k, z - az - ez * k); };
function zoneAt(q: Tilt, x: number, z: number): Zone {
  const i = Math.floor((x - q.box[0]) / ZONE), j = Math.floor((z - q.box[2]) / ZONE), key = i * 65536 + j, was = q.zones.get(key); if (was) return was;
  const mx = q.box[0] + (i + 0.5) * ZONE, mz = q.box[2] + (j + 0.5) * ZONE, { p, fade } = q, c = 'c' in q ? q.c : [], e: number[] = [], s: number[] = [];
  for (let k = 0, m = p.length - 2; k < p.length; m = k, k += 2) e.push(reach(mx, mz, p[m], p[m + 1], p[k], p[k + 1]));
  for (let k = 0; k < c.length - 3; k += 3) s.push(reach(mx, mz, c[k], c[k + 1], c[k + 3], c[k + 4]));
  // 길이가 0 인 변이 있으면 줄이지 않는다
  const raw = [...e, ...s].some(Number.isNaN), near = Math.min(...e), core = Math.min(...s), pick = (d: number[], least: number, step: number) => d.flatMap((v, k) => (raw || v <= least + HALFZ * 2 + 0.01 ? [k * step] : []));
  const inside = raw || near < HALFZ + 0.01 ? 2 : inPoly(p, mx, mz) ? 1 : 0, zone: Zone = { inside, off: !inside && near > fade + HALFZ + 0.01, edges: pick(e, near, 2), spine: pick(s, core, 3) }; q.zones.set(key, zone); return zone;
}
function tiltAt(q: Tilt, x: number, z: number) {
  const m = lastTilt; if (m.q === q && m.x === x && m.z === z) return m;
  const { p, fade } = q, zone = zoneAt(q, x, z), E = zone.edges, S = zone.spine; let d = Infinity, w = 1, y = NaN; m.q = q; m.x = x; m.z = z;
  if (zone.off) { m.w = 0; m.y = NaN; return m; }
  const inside = zone.inside === 2 ? inPoly(p, x, z) : zone.inside === 1;
  if (!inside) {
    for (let n = 0, d2 = Infinity; n < E.length; n++) {
      const i = E[n], j = i ? i - 2 : p.length - 2, ax = p[j], az = p[j + 1], ex = p[i] - ax, ez = p[i + 1] - az, k = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), u = x - ax - ex * k, v = z - az - ez * k, e = u * u + v * v;
      if (!(e > d2 * LOOSE)) { d2 = Math.min(d2, e); d = Math.min(d, Math.hypot(u, v)); }
    }
    w = 1 - smoothstep(0, fade, d);
  }
  if (w > 0 && 'c' in q) { // 줄기를 따라 고른 바닥: 가장 가까운 점의 높이
    const c = q.c; let best = Infinity, b2 = Infinity;
    for (let n = 0; n < S.length; n++) { const i = S[n], ex = c[i + 3] - c[i], ez = c[i + 4] - c[i + 1], k = clamp(((x - c[i]) * ex + (z - c[i + 1]) * ez) / (ex * ex + ez * ez), 0, 1), u = x - c[i] - ex * k, v = z - c[i + 1] - ez * k, g = u * u + v * v; if (g > b2 * LOOSE) continue; const e = Math.hypot(u, v); if (e < best) { best = e; b2 = g; y = lerp(c[i + 2], c[i + 5], k); } }
  }
  m.w = w; m.y = y; return m;
}
function onTilt(q: Tilt, x: number, z: number, h: number) {
  const { box } = q; if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return h;
  const { w, y: along } = tiltAt(q, x, z); if (w <= 0) return h;
  if ('c' in q) return Number.isNaN(along) ? h : lerp(h, along, w);
  const { o, t, line, rise } = q, dx = x - o[0], dz = z - o[1], u = dz * t[0] - dx * t[1], v = dx * t[0] + dz * t[1]; let i = 1; while (i < line.length - 1 && line[i][0] < u) i++;
  const [a, b] = [line[i - 1], line[i]], y = lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)) + Math.max(0, v - rise[0]) * rise[1] * clamp(-u / rise[2], 0, 1); return lerp(h, y, w);
}

/** 고도 격자 + 자전거길 성토·절토. 화면과 이동 계산이 같은 높이를 쓴다. */
const within = (p: [number, number][], s: number, l: number) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > l !== p[j][1] > l && s < ((p[j][0] - p[i][0]) * (l - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
const rise = (d: number | [number, number][], s: number) => { if (typeof d === 'number') return d; let i = 1; while (i < d.length - 1 && d[i][0] < s) i++; const [a, u] = d[i - 1], [b, v] = d[i]; return lerp(u, v, clamp((s - a) / (b - a), 0, 1)); };
export class TerrainField {
  readonly water: number;
  /** 시설물 터: 원형으로 평평하게 고른다 */
  readonly pads: Pad[] = [];
  readonly roads: RoadBed;
  /** 화면에 그린 바닥. 세계를 다 지은 뒤 채운다. 화면 없이 돌리는 점검에서는 비어 있다 */
  floor: Floor | null = null;
  /** 옹벽과 비탈을 따로 잰 자리 */
  readonly site: SiteGround | DamGround | null;
  /** 따로 그린 찻길과 교차로의 터 */
  readonly streets: StreetGround | null;
  /** 이화령 고갯마루의 고른 터와 벽 뒤 흙(새재에만) */
  readonly pass: IhwaGround | null;
  /** 길가 작은 건물이 앉는 터 */
  private readonly plots: Cells<Plot>;
  /** 물가에 곧게 선 벽(ReliefDef.sheer) */
  private readonly quays: { from: number; to: number; sheer: number; wet?: boolean; reach?: number; ease?: boolean }[];
  private readonly shut: Spread<TerrainField['quays'][number]>;
  /** 한 판으로 고른 어귀와 주차장 */
  private readonly tilts: Cells<Tilt>;
  private readonly reliefs: { d: ReliefDef; reach: number; x0: number; x1: number; z0: number; z1: number }[];
  /** 높이 하나를 재며 노선 전체의 손질을 훑지 않게, 구실마다 나누어 칸에 담은 것. 차례는 적힌 그대로다 */
  private readonly near: Cells<TerrainField['reliefs'][number]>; private readonly humps: Cells<NonNullable<SectionData['def']['mounds']>[number]>;
  private readonly part: Record<'flat' | 'lean' | 'cut' | 'wet', Spread<ReliefDef>>;
  constructor(readonly data: SectionData, readonly route: Route) {
    this.water = data.vector.waterLevel;
    this.quays = (data.def.relief ?? []).flatMap((d) => (d.sheer === undefined ? [] : [{ from: d.from, to: d.to, sheer: d.sheer, wet: d.wet, reach: d.reach, ease: d.ease }]));
    this.shut = new Spread(this.quays, (q) => [q.from, q.to]);
    // 벽 바깥은 물가 거리 자료도 깊은 물로 맞춘다. 물 빛과 물가 자갈이 이 자료를 따른다
    for (const q of this.quays) { const { x0, z0, cell, w, h } = data.vector.grid, side = Math.sign(q.sheer), wall = Math.abs(q.sheer); for (let s = Math.max(0, q.from); s <= Math.min(route.length, q.to); s += cell / 2) for (let u = wall + 1; u < (q.reach ?? 60); u += cell / 2) { const p = route.offset(s, side * u), i = Math.round((p.x - x0) / cell), j = Math.round((p.z - z0) / cell); if (i < 0 || j < 0 || i >= w || j >= h) continue; const n = route.nearest(x0 + i * cell, z0 + j * cell, 90); if (!n || n.lateral * side < wall + 1) continue; const k = j * w + i; data.shore[k] = Math.min(data.shore[k], 128 - Math.min(30, 4 + n.lateral * side - wall)); } }
    this.tilts = new Cells((data.def.tilts ?? []).map(boxed), (q) => q.box);
    this.reliefs = (data.def.relief ?? []).filter((d) => d.sheer === undefined).map((d) => {
      const reach = Math.max(Math.abs(d.lat[0]), Math.abs(d.lat[1])) + 16, box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      for (let s = d.from - 30; s <= d.to + 30; s += 10) { const p = route.at(clamp(s, 0, route.length)); box.x0 = Math.min(box.x0, p.x - reach); box.x1 = Math.max(box.x1, p.x + reach); box.z0 = Math.min(box.z0, p.z - reach); box.z1 = Math.max(box.z1, p.z + reach); }
      return { d, reach, ...box };
    });
    this.near = new Cells(this.reliefs.filter(({ d }) => !d.cut), (q) => [q.x0, q.x1, q.z0, q.z1], 64);
    this.humps = new Cells(data.def.mounds ?? [], ({ x0, z0, cell, w, d }) => [x0, x0 + (w - 1) * cell, z0, z0 + (d.length / w) * cell], 64);
    const all = this.reliefs.map(({ d }) => d), some = (f: (d: ReliefDef) => unknown) => new Spread(all.filter(f), (d) => [d.from - (d.ramp ?? 22), d.to + (d.ramp ?? 22)]);
    this.part = { flat: some((d) => d.flat), lean: some((d) => d.lean), cut: some((d) => d.cut), wet: some((d) => d.wet && d.flat) };
    this.beds = (data.def.hangang?.beds ?? []).map((q) => ({ ...q, y: route.at(q.s).y + q.dy }));
    this.plots = new Cells(plotsOf(data.def.id, route, data.part?.from ?? 0), plotBox);
    if (data.def.id === 'nakdong-hagudduk') DamGround.flood(data);
    this.site = data.def.id === 'nakdong-hagudduk' ? new DamGround(route) : SiteGround.for(data.def.id, route, data.part?.from ?? 0);
    this.streets = data.def.streets ? new StreetGround(data.def.streets, route, data.part?.from ?? 0) : null;
    this.pass = IhwaGround.for(data.def.id, route, data.part?.from ?? 0);
    this.roads = new RoadBed(data.vector.roads, route, (x, z) => this.natural(x, z), this.water, roadWidth, (s, l) => this.flat(s, l), (data.vector.spans ?? []).filter((q) => data.def.hangang?.meet?.some((k) => q.n.includes(k)) || data.def.hangang?.joins?.some(([x, z]) => Math.hypot(q.p[0] - x, q.p[2] - z) < 4)).flatMap((q) => [[q.p[0], q.p[1], q.p[2]], q.p.slice(-3)].map((e) => (q.n ? e : [...e, 4]) as [number, number, number, number?])).concat((data.vector.spans ?? []).flatMap((q) => [q.t! & 1 ? q.p.slice(0, 3) : [], q.t! & 2 ? q.p.slice(-3) : []].filter((e) => e.length).map((e) => [...e, 4] as [number, number, number, number]))), data.def.roadLevels);
  }
  /** 다각형으로 적은 광장(SectionDef.yards)의 높이. 뒤에 적은 것이 앞선다. 광장 밖이면 null */
  private square(s: number, l: number): number | null {
    let out: number | null = null; for (const q of this.data.def.yards ?? []) if (s >= q.from && s <= q.to && within(q.poly, s, l)) out = rise(q.dy, s); return out;
  }
  /** 땅 그물의 높이. 계단과 낮은 광장이 있는 자리에서는 한 칸 넓게 낮춘다 */
  sunk(x: number, z: number, y: number) {
    if (!this.data.def.yards?.some((q) => q.sunk)) return y; const r = this.route.nearest(x, z, 60); if (!r || r.bridge) return y;
    for (const q of this.data.def.yards) if (q.sunk && r.s >= q.from && r.s <= q.to && within(q.sunk, r.s, r.lateral)) y = Math.min(y, r.y - 0.14 + rise(q.dy, r.s)); return y;
  }
  private along(d: ReliefDef, s: number) { const k = d.ramp ?? 22; return smoothstep(d.from - k, d.from, s) * (1 - smoothstep(d.to, d.to + k, s)); }
  /** 자전거길 둑 위의 평평한 반폭 */
  flat(s: number, lateral: number) {
    let f = this.route.flat(s, lateral); for (const d of this.part.flat.at(s)) if (d.flat && Math.sign(d.lat[0] + d.lat[1]) === Math.sign(lateral)) f = lerp(f, Math.min(f, d.flat), this.along(d, s));
    return f;
  }

  /** 깎은 비탈이 있는 범위. 촘촘한 띠(world/cut-mesh.ts)로 따로 그린다 */
  get cuts() { return this.reliefs.flatMap(({ d }) => (d.cut ? [{ ...d, cut: d.cut }] : [])); }
  /** 땅 그물은 칸이 2.5m 라 비탈 밑동에서 길 쪽으로 삐져나온다. 띠 밑에서는 비탈을 한 칸 뒤로 물린 높이를 쓴다 */
  low(x: number, z: number) { this.shift = 2.9; const h = this.height(x, z); this.shift = 0; return h; }
  private shift = 0;
  /** 길에서 잰 깎은 비탈의 높이. 곧은 판으로 보이지 않게 기울기를 조금 흔든다 */
  private cut(s: number, l: number) {
    let top = -99;
    for (const d of this.part.cut.at(s)) {
      if (!d.cut || Math.sign(d.lat[0] + d.lat[1]) !== Math.sign(l)) continue; const k = this.along(d, s), turn = d.dy / d.cut[1], x = Math.abs(l) - d.cut[0] - this.shift * (1 - smoothstep(turn - 1, turn + 7, Math.abs(l) - d.cut[0])), far = Math.max(Math.abs(d.lat[0]), Math.abs(d.lat[1])); if (k <= 0 || x <= 0) continue;
      const g = d.cut[1] * (1 + 0.09 * Math.sin(s / 19) + 0.06 * Math.sin(s / 7.3 + x * 0.35)) * k;
      top = Math.max(top, (Math.min(x, turn) * g + Math.max(0, x - turn) * 0.16) * (1 - smoothstep(far, far + 12, Math.abs(l))));
    }
    return top;
  }

  private sample(arr: Int16Array | Uint8Array, x: number, z: number) {
    const { x0, z0, cell, w, h } = this.data.vector.grid;
    const fx = clamp((x - x0) / cell, 0, w - 1.001), fz = clamp((z - z0) / cell, 0, h - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i;
    return lerp(lerp(arr[k], arr[k + 1], u), lerp(arr[k + w], arr[k + w + 1], u), v);
  }

  /** 물가까지의 거리. 양수는 땅, 음수는 물 */
  shore(x: number, z: number) { return this.sample(this.data.shore, x, z) - 128; }

  cover(x: number, z: number) {
    const { x0, z0, cell, w, h } = this.data.vector.grid;
    const i = clamp(Math.round((x - x0) / cell), 0, w - 1), j = clamp(Math.round((z - z0) / cell), 0, h - 1);
    return this.data.cover[j * w + i];
  }

  natural(x: number, z: number) {
    let h = this.sample(this.data.height, x, z) / 10;
    for (const { x0, z0, cell, w, d } of this.humps.at(x, z)) { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), j = Math.floor(v), k = j * w + i; if (i >= 0 && j >= 0 && i < w - 1 && k + w + 1 < d.length) h += lerp(lerp(d[k], d[k + 1], u - i), lerp(d[k + w], d[k + w + 1], u - i), v - j) / 10; }
    for (const { d, reach, x0, x1, z0, z1 } of this.near.at(x, z)) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const r = this.route.nearest(x, z, reach); if (!r) continue;
      if (d.line) {
        // 길가에서 오르는 비탈의 선: 끝자리와 높이가 노선을 따라 바뀐다
        const q = d.line, sd = Math.sign(d.lat[0] + d.lat[1]), u = r.lateral * sd, from = d.slope ?? 5; if (u < from - 0.5) continue;
        let i = 0; while (i < q.length - 2 && q[i + 1][0] < r.s) i++; const A = q[i], B = q[i + 1], t = clamp((r.s - A[0]) / (B[0] - A[0] || 1), 0, 1), end = lerp(A[1], B[1], t), rise = lerp(A[2], B[2], t), top = lerp(A[3], B[3], t);
        const up = u <= end ? rise * clamp((u - from) / Math.max(0.5, end - from), 0, 1) : lerp(rise, top, clamp((u - end - (d.level ?? 0)) / (d.lip ?? 4), 0, 1)), k = this.along(d, r.s) * (1 - smoothstep(end + 34, end + 50, u)) * (d.wet ? 1 : smoothstep(-1, 6, this.shore(x, z)));
        if (k > 0) h = lerp(h, Math.max(this.water + 0.7, r.y - 0.14 + up), k); continue;
      }
      const [a, b] = d.lat, l = r.lateral, near = a + b > 0 ? a : b, far = a + b > 0 ? b : a, side = Math.sign(a + b);
      const up = d.slope === undefined ? 1 : clamp((l * side - d.slope) / (near * side - d.slope), 0, 1), k = this.along(d, r.s) * (d.slope === undefined ? smoothstep(near * side - 6, near * side - 6 + (d.fall ?? 8), l * side) : l * side > d.slope - 0.5 ? 1 : 0) * (1 - smoothstep(far * side, far * side + 16, l * side)) * (d.wet || d.dig ? 1 : smoothstep(-1, 6, this.shore(x, z)));
      if (k > 0) { const to = Math.max(this.water + 0.7, d.alt ?? r.y - (d.slope === undefined ? 0 : 0.14) + d.dy * up); h = lerp(h, d.dig ? Math.min(h, to) : to, k); }
    }
    return h;
  }

  height(x: number, z: number) { const h = this.base(x, z); return this.site ? this.site.shape(x, z, h) : this.pass ? this.pass.shape(x, z, h) : h; }
  /** 풀과 나무가 서는 높이. 터널 위처럼 따로 그린 흙이 덮는 자리에서만 height 와 다르다 */
  plant(x: number, z: number) { return this.pass?.top(x, z, () => this.base(x, z)) ?? this.height(x, z); }

  private base(x: number, z: number) {
    const h = this.bedded(x, z); if (!this.route.unders.length) return h;
    // 노선이 제 밑을 다시 지나는 자리는 아랫길 위로 흙을 두지 않는다
    let low = h; for (const u of this.route.unders) { const r = this.route.within(x, z, u.from, u.to, 14); if (r) low = Math.min(low, r.y - 0.14 + Math.max(0, r.d - 2.6) / 0.9); } return low;
  }
  private bedded(x: number, z: number) {
    let h = this.shaped(x, z);
    for (const q of this.beds) {
      let d = Infinity; for (let i = 1; i < q.pts.length; i++) { const [ax, az] = q.pts[i - 1], dx = q.pts[i][0] - ax, dz = q.pts[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
      const out = Math.max(0, d - q.half); if (out < 14) h = clamp(h, q.y - out / 1.2, q.y + out / 1.2);
    }
    return h;
  }
  /** 고른 터(HangangDef.beds) */
  private readonly beds: { pts: [number, number][]; half: number; y: number }[];

  private shaped(x: number, z: number) {
    let h = this.natural(x, z);
    for (const p of this.pads) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r + 14) h = lerp(p.y, h, clamp((d - p.r) / 14, 0, 1));
    }
    h = onPlots(this.plots.at(x, z), x, z, h);
    h = this.roads.shape(x, z, h);
    for (const q of this.tilts.at(x, z)) h = onTilt(q, x, z, h);
    if (this.streets) h = this.streets.shape(x, z, h);
    // 옹벽으로 받친 마당은 자전거길의 비탈이나 다리 밑이 깎지 않는다
    for (const q of this.tilts.at(x, z)) if (q.bank && Math.abs(onTilt(q, x, z, 0) - onTilt(q, x, z, 1)) < 1e-6) return h;
    const r = this.route.nearest(x, z, 90);
    if (!r) return h;
    // 다리 끝에 붙은 고리: 다리 밑이라고 땅을 깎지 않고, 고리 바깥 3m 까지 받친 뒤 비탈로 내려간다
    if (r.bridge) for (const q of this.data.def.rings ?? []) { const d = Math.hypot(x - q.x, z - q.z) - q.r - 3.2; if (d < 9 && r.d < 40) return Math.max(r.y - 0.14 - Math.max(0, d) / 1.3, Math.min(h, r.y - 4.2)); }
    if (r.bridge && this.shut.at(r.s).some((q) => q.wet && r.s >= q.from && r.s <= q.to && r.lateral * Math.sign(q.sheer) > Math.abs(q.sheer) && Math.abs(r.lateral) < (q.reach ?? 1e9))) return Math.min(h, this.water - 1.2);
    if (r.bridge) return r.d < 9 ? Math.min(h, r.y - 4.2) : Math.min(h, r.y - 4.2 + (r.d - 9) * 0.8);
    for (const q of this.shut.at(r.s)) if (r.s >= q.from && r.s <= q.to && r.lateral * Math.sign(q.sheer) > Math.abs(q.sheer)) return Math.min(h, q.ease ? this.water + 0.7 - (Math.abs(r.lateral) - Math.abs(q.sheer)) * 0.5 : this.water - 1.2);
    const flat = this.flat(r.s, r.lateral), bed = r.y - 0.14, yard = this.square(r.s, r.lateral); if (yard !== null) return bed + yard;
    if (r.d <= flat) return bed;
    const out = r.d - flat; let fall = 1 / this.lean(r.s, r.lateral);
    // 길 바로 옆이 옹벽 밑 물길인 자리(강천보 어도)는 흙이 옹벽 밖으로 나오지 않게 곧게 떨어뜨린다
    for (const d of this.part.wet.at(r.s)) if (d.wet && d.flat && d.lat[0] * r.lateral > 0) fall = lerp(fall, 5, this.along(d, r.s));
    const y = Math.max(clamp(h, bed - out * fall, bed + out / 1.5), bed + this.cut(r.s, r.lateral)), e = this.roads.embank(x, z);
    return e === null ? y : Math.max(y, Math.min(e, bed + (out < 2 ? out / 1.5 : 1.33 + (out - 2) * 1.9)));
  }

  /** 길 아래로 내려가는 비탈의 한계: 1m 내려가는 데 드는 거리 */
  private lean(s: number, l: number) { let k = 1.7; for (const d of this.part.lean.at(s)) if (d.lean && Math.sign(d.lat[0] + d.lat[1]) === Math.sign(l)) k = lerp(k, d.lean, this.along(d, s)); return k; }

  /** 자전거가 서는 높이. 교량 위라면 상판 높이, 포장 위라면 그린 포장의 높이 */
  ground(x: number, z: number, /** 지금 있는 노선 거리: 길이 위아래로 겹친 자리에서 제 길을 고른다 */ near?: number) {
    let r = this.route.nearest(x, z, 6, near);
    // 옆 찻길과 한 판인 넓은 다리는 상판이 6m 밖까지 이어진다
    if (!r && this.route.bridges.length) { const w = this.route.nearest(x, z, 14); if (w?.bridge) { const [a, b] = this.route.edge(w.s); if (w.lateral > a && w.lateral < b) r = w; } }
    if (this.floor && !r?.bridge) { if (r) { const [a, b] = this.route.edge(r.s); if (r.lateral > a && r.lateral < b) return this.floor.paved(x, z, r.y, 0.2) ?? this.floor.top(x, z, r.y); } return this.floor.top(x, z, this.height(x, z)); }
    if (r && this.route.beside(r) < (r.lateral > 0 ? 2.4 : r.bridge ? 3.4 : 2.6)) return this.floor?.paved(x, z, r.y, 0.2) ?? r.y;
    return this.height(x, z);
  }
}
