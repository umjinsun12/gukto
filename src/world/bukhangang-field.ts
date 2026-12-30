import { clamp, lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import type { SectionData } from '../sections/types';
import { BANK_WORKS, COVES, DROP_BUILDINGS, SHELVES, type Shelf } from '../sections/bukhangang.works';
import { BROOKS, BROOK_TUFTS, FORD, MID_FILLS } from '../sections/bukhangang.mid';
import { LANDS as GANG_LANDS } from '../sections/bukhangang.gang';
import { NEAR_LANDS } from '../sections/bukhangang-0-28-look';
import { LOOK_LANDS, RAISED, scarpAt, SCARP } from '../sections/bukhangang-28-57-look';
import { UIAM_LANDS } from '../sections/bukhangang.uiam';
import { LAKE_LANDS } from '../sections/bukhangang.lake';
import { SEO_LANDS } from '../sections/bukhangang.seomyeon';
import { GANGCHON, gangWall, gangchonRoad, MOUTH } from '../sections/bukhangang.gangchon';
import { CROSS_LOTS } from '../sections/bukhangang.cross';
import { dropRoads } from '../sections/adjust';
import { levelAt, nearestIn, rideAt, underBed } from '../sections/bukhangang.levels';
import { yardFloor, yardGround } from './bukhangang-yard';
import { cutGround } from './bukhangang-spots9';
import { alleyGround, turnGround, turnRoads } from './bukhangang-turns';
import { clearBelow, damLevel, fillLake } from './bukhangang-dam';
import { farGround } from './bukhangang-far';
import { onOverRail } from './bukhangang-overrail';
import { endGround } from './bukhangang-end';
import { crossGround } from './bukhangang-cross';
import { dropExpressway, expresswayGround } from './bukhangang-expressway';
import { certGround, certRoads } from './bukhangang-certs';
import { villageGround } from './bukhangang-village';
import { Ponds } from './bukhangang-ponds';
import { Strands } from './bukhangang-strand';
import { cleanStreams, clearSongchon, creekAt, creekGround, laneAt, songchonGround } from './bukhangang-links';
import { jojongAt, jojongGround, jojongShore } from './bukhangang-jojong';
import { terraceGround } from './bukhangang-terraces';
import { NamhangangField, TubeRoute } from './namhangang-field';
import { pondGround, pondWater } from './bukhangang-pools';
import { railCut, type RailCut } from './bukhangang-railcut';

const LANDS = [...GANG_LANDS, ...UIAM_LANDS, ...LAKE_LANDS, ...SEO_LANDS, ...LOOK_LANDS, ...NEAR_LANDS];
/** 이 토막에서 이웃한 두 마디가 가장 크게 꺾인 각의 코사인. 모서리 바깥에서는 옆 거리가 실제 거리의 이만큼까지 줄어든다 */
function cosTurn(route: Route, from: number, to: number) {
  let least = 1, last: { x: number; z: number } | null = null;
  for (let i = Math.max(0, Math.floor(from / 4)), b = Math.min(Math.floor(route.length / 4), Math.ceil(to / 4)); i < b; i++) { const p = route.at(i * 4), q = route.at((i + 1) * 4), l = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = { x: (q.x - p.x) / l, z: (q.z - p.z) / l }; if (last) least = Math.min(least, last.x * d.x + last.z * d.z); last = d; }
  return least;
}
/** 호수로 내민 데크 옆의 땅(204·205번). 공용 땅 규칙은 다리 둘레를 9m 까지 낮추므로, 자료(SHELVES)에 적은 범위에서만
 *  왼쪽은 돌축대 위의 풀띠·찻길·바위 비탈로, 오른쪽은 난간 바로 밑까지 물로 바꾼다 */
export class BukhangangField extends NamhangangField {
  /** 28~48km: 숲 면을 옆길과 찻길, 물가에서 비우는 정도(0~1). 이 물음이 있으면 숲 가장자리도 들쭉날쭉해진다(canopy.ts) */
  thin?: (x: number, z: number) => number;
  private readonly strands: Strands | null; private readonly ponds: Ponds | null; private readonly shelves: Shelf[]; private readonly off: number; private banks?: [number, number, number, number, number][]; private dips?: { from: number; to: number; water: number | [number, number][]; off: number; left?: true }[];
  constructor(data: SectionData, route: Route) {
    const off = data.part?.from ?? 0, shelves = SHELVES.filter((q) => q.to > off && q.from < off + route.length); fillLake(data); for (const q of shelves) fit(data, route, q, off); coves(data, route, off); drop(data, route, off); const ponds = Ponds.of(data); ponds?.grid(data); const strands = Strands.of(data); strands?.grid(data); jojongShore(data); clearBelow(data); turnRoads(data, off, route.length); dropExpressway(data); clearSongchon(data); certRoads(data); cleanStreams(data.vector, route, off); for (const r of data.vector.roads) if (gangchonRoad(r)) r.n = GANGCHON.name;
    // 뱃나들이교(4번): OSM 의 다리 구간이 참고 자료의 상판 이음매보다 앞에서 시작해 어귀의 땅이 비므로 이음매에 맞춘다
    for (const b of route.bridges) if (b.from + off > 780 && b.to + off < 960) { b.from = 817.5 - off; b.to = Math.min(b.to, 906 - off); }
    // 10.47km 자전거 다리: 참고 자료의 상판은 10.449~10.488km 다
    for (const b of route.bridges) if (b.from + off > 10420 && b.to + off < 10500) { b.from = 10449 - off; b.to = 10487.5 - off; }
    // 79번 낮은 길: 참고 자료에서 물은 카메라 5m 앞부터다. 그 앞은 풀이 난 땅이다
    for (const b of route.bridges) if (b.from + off > 23056 && b.from + off < 23120 && b.to + off > 23156) b.from = 23122 - off;
    // 92번 옛 철교: 참고 자료의 다리 끝에 맞춘다
    for (const b of route.bridges) if (b.to + off > 26699 && b.from + off < 26896) { b.from = Math.max(b.from, 26699.5 - off); b.to = Math.min(b.to, 26863.7 - off); }
    // 115번 육교: 참고 자료의 다리는 33.485km 에서 끝나고 그 뒤 붉은 포장은 땅 위다
    for (const b of route.bridges) if (b.from + off < 33480 && b.to + off > 33490 && b.to + off < 33600) b.to = 33488 - off;
    // 240번 데크 끝: 물가 갈대밭부터는 땅에 붙은 데크다(2015년 참고 자료)
    for (const b of route.bridges) if (b.from + off > 69090 && b.from + off < 69140 && b.to + off < 70210) b.to = 70157 - off;
    // 터널이 있는 노선은 불러올 때 지도 찻길을 빼지 않으므로 여기서 뺀다. 그 앞은 따로 그린 찻길이 덮고 있어 그대로 둔다
    dropRoads({ ...data.def, dropRoads: data.def.dropRoads?.filter((k) => k.from + off >= 53586) }, route, data.vector);
    super(data, route); this.off = off; this.shelves = shelves; this.ponds = ponds; this.strands = strands;
    if (off + route.length > 27800 && off < 48900) this.thin = (x, z) => { const c = creekAt(x, z), w = this.roads.nearestWay(x, z, 14); return smoothstep(0.8, 5, laneAt(x, z)) * (c ? smoothstep(1, 5, c.e) : 1) * (w ? smoothstep(1.5, 6.5, w.d - this.roads.ways[w.id].half) : 1); };
  }
  /** 북한강 터널은 길 가운데에 있고 조금 높다(bukhangang-tunnel.ts) */
  override get bore() { return { hole: 2.35, off: 0, top: 6.3 }; }
  override mouths() { return []; }
  /** 난간 바로 밑이 물인 구간: 물가 줄 밖의 땅을 물 밑으로 낮춘다 */
  private cove(x: number, z: number, y: number) {
    if (!this.dips) { const off = this.data.part?.from ?? 0; this.dips = COVES.filter((q) => !q.push && q.to > off && q.from < off + this.route.length).map((q) => ({ from: q.from - off, to: q.to - off, water: q.water, off, left: q.left })); }
    if (!this.dips.length) return y; const h = this.route.nearest(x, z, 60); if (!h || Math.abs(h.lateral) < 1.2) return y;
    const q = this.dips.find((w) => h.s > w.from && h.s < w.to && !!w.left === h.lateral < 0); if (!q) return y; const l = Math.abs(h.lateral);
    const k = smoothstep(0, 14, Math.min(h.s - q.from, q.to - h.s)), at = edgeAt(q.water, h.s + q.off); const W = damLevel(x, z, this.water); return lerp(y, Math.min(y, Math.max(W - 3, W - 0.3 - (l - at) * 0.5)), k * smoothstep(q.left ? 4 : 1.2, at, l));
  }
  /** 길 왼쪽을 찻길 높이까지 돋운다(BANK_WORKS) */
  private bank(x: number, z: number, y: number) {
    this.banks ??= BANK_WORKS.filter((q) => q[1] > (this.data.part?.from ?? 0) && q[0] < (this.data.part?.from ?? 0) + this.route.length);
    if (!this.banks.length) return y; const h = this.route.nearest(x, z, 40); if (!h || h.lateral > -1) return y; const s = h.s + (this.data.part?.from ?? 0);
    const q = this.banks.find((w) => s > w[0] && s < w[1]); if (!q) return y;
    return Math.max(y, lerp(y, h.y - 0.14 + q[4] * smoothstep(-q[2], -q[3], -h.lateral), smoothstep(0, 14, Math.min(s - q[0], q[1] - s)) * smoothstep(36, 20, -h.lateral)));
  }
  private fills?: typeof MID_FILLS;
  /** 옹벽 뒤를 채운다(MID_FILLS) */
  private fill(x: number, z: number, y: number) {
    const off = this.data.part?.from ?? 0; this.fills ??= MID_FILLS.filter((q) => q[1] > off && q[0] < off + this.route.length);
    if (!this.fills.length) return y; const h = this.route.nearest(x, z, 40); if (!h) return y; const s = h.s + off, q = this.fills.find((w) => s > w[0] && s < w[1]); if (!q) return y;
    const o = h.lateral - lerp(q[4], q[5], Math.min(1, (s - q[2]) / (q[3] - q[2]))); const e = smoothstep(0, 12, s - q[0]) * smoothstep(0, 45, q[1] - s); if (h.lateral < 0) return y; if (o < 0.4) return Math.max(y, lerp(y, h.y + q[8] * smoothstep(-6.4, -0.6, o), e)); return Math.max(y, lerp(y, h.y + q[8] + (q[6] - q[8]) * smoothstep(0.4, 2.2, o) + q[7] * smoothstep(2, 9, o), e * smoothstep(34, 18, o)));
  }
  private lands?: { q: (typeof LANDS)[number]; x: number; z: number; r: number; side: number; far: number; /** 이보다 멀면 옆 거리도 far 를 넘는다 */ most: number }[];
  /** 비탈과 마당의 높이(LANDS). 길이 겹쳐 지나는 강촌에서도 그 토막만 보고 잰다 */
  private readonly landCells = new Map<number, NonNullable<BukhangangField['lands']>>();
  private land(x: number, z: number, y: number) {
    const off = this.data.part?.from ?? 0;
    this.lands ??= LANDS.filter((q) => q.to > off && q.from < off + this.route.length).map((q) => { const o = this.route.at((q.from + q.to) / 2 - off), far = Math.abs(q.pts[q.pts.length - 1][0]) + 14; return { q, x: o.x, z: o.z, r: (q.to - q.from) / 2 + far, side: Math.sign(q.pts[0][0]), far, most: q.from < off || q.to > off + this.route.length ? Infinity /* 조각 끝에서 잘린 토막은 끝 너머에서 옆 거리가 얼마든지 줄어든다 */ : far / Math.max(1e-9, cosTurn(this.route, q.from - off - 8, q.to - off + 8)) + 0.01 }; });
    if (!this.lands.length) return y;
    // 16m 칸마다 닿을 수 있는 곳만 추려 둔다. 칸 가운데에서 모서리까지 11.4m 를 더해 재므로 빠지는 것이 없다
    const ix = Math.floor(x / 16), iz = Math.floor(z / 16), key = (ix + 16384) * 32768 + iz + 16384; let list = this.landCells.get(key);
    if (!list) { const mx = ix * 16 + 8, mz = iz * 16 + 8; this.landCells.set(key, list = this.lands.filter(({ q, most }) => this.route.within(mx, mz, q.from - off - 8, q.to - off + 8, most + 12))); }
    for (const { q, x: cx, z: cz, r, side, far } of list) {
      if ((x - cx) ** 2 + (z - cz) ** 2 > r * r) continue; const h = nearestIn(this.route, x, z, q.from - off - 8, q.to - off + 8); if (!h) continue; const s = h.s + off, d = h.lateral * side; if (s <= q.from || s >= q.to || d <= 0 || d > far) continue;
      const p = q.pts, i = p.findIndex((w) => Math.abs(w[0]) >= d), a = Math.abs(p[0][0]); if (i === 0) continue; const last = p[p.length - 1], v = i < 0 ? last[1] : lerp(p[i - 1][1], p[i][1], (d - Math.abs(p[i - 1][0])) / Math.abs(p[i][0] - p[i - 1][0]));
      let k = smoothstep(0, q.ramp, Math.min(s - q.from, q.to - s)) * smoothstep(a, a + 1, d) * (i < 0 ? smoothstep(far, far - 14, d) : 1); const o = this.route.nearest(x, z, 12); if (o && Math.abs(o.s + off - s) > 60) k *= smoothstep(5, 11, o.d);
      y = lerp(y, h.y - 0.14 + v, k);
    }
    return y;
  }
  /** 옛 철교 둘레에서 강가 길과 위쪽 마을 앞길 사이의 옹벽(SCARP): 벽 앞은 완만한 풀밭, 벽 뒤는 마을길 높이 */
  private scarp(x: number, z: number, y: number) {
    const off = this.data.part?.from ?? 0, a = SCARP.wall[0][0], b = SCARP.wall[SCARP.wall.length - 1][0]; if (off > b || off + this.route.length < a) return y;
    this.brow ??= this.route.at((a + b) / 2 - off); if ((x - this.brow.x) ** 2 + (z - this.brow.z) ** 2 > 66 ** 2) return y;
    /* 53.68~53.71km 다리 밑: 위쪽 마을 길에 끌려 올라온 땅이 아래 찻길을 덮지 않게, 찻길 밖 1m 까지 눌러 두고 거기서 비탈로 오른다 */
    { const h = nearestIn(this.route, x, z, 53674 - off, a - off + 4); if (h && h.lateral > 2.6 && h.lateral < 14 && h.s + off > 53674.5 && h.s + off < a + 3.5) y = Math.min(y, h.y - 0.14 - 0.08 * smoothstep(3, 5, h.lateral) + Math.max(0, h.lateral - 11.2) * 1.8); }
    /* 옹벽 뒤쪽 53.85km 까지의 찻길 바깥쪽 */ { const h = nearestIn(this.route, x, z, b - off, b - off + 56); if (h && h.s + off > b && h.lateral > 3 && h.lateral < 9.2) y = Math.min(y, h.y - 0.14 - 0.06 * smoothstep(3, 5, h.lateral)); }
    const h = nearestIn(this.route, x, z, a - off, b - off); if (!h || h.lateral < 2.6 || h.lateral > 26) return y; const s = h.s + off, w = scarpAt(s); if (!w) return y;
    const d = h.lateral - w.lat, k = smoothstep(0, 5, Math.min(s - a, b - s)); /* 위쪽 마을길에 끌려 올라온 땅이 아래 찻길을 덮지 않게 */ if (h.lateral < 9.2) return Math.min(y, lerp(y, h.y - 0.14 - 0.06 * smoothstep(3, 5, h.lateral), smoothstep(0, 1.5, Math.min(s - a, b - s))));
    return lerp(y, d < 0.8 ? h.y - 0.14 + 0.2 * (h.lateral - 9.2) : d > 1.5 ? Math.max(y, w.top - 0.2) : lerp(h.y - 0.14 + 0.2 * (h.lateral - 9.2), w.top - 0.2, (d - 0.8) / 0.7), k * (d > 2 ? smoothstep(5, 2, d) : 1));
  }
  /** 옹벽 위로 한 층 높은 마당(RAISED) */
  private raise(x: number, z: number, y: number) {
    const off = this.data.part?.from ?? 0; this.terraces ??= RAISED.filter((q) => q.pts[0][0] > off && q.pts[0][0] < off + this.route.length).map((q) => ({ q, o: this.route.at(q.pts[0][0] - off) }));
    for (const { q, o } of this.terraces) {
      if ((x - o.x) ** 2 + (z - o.z) ** 2 > 70 ** 2) continue; const h = nearestIn(this.route, x, z, q.pts[0][0] - off - 20, q.pts[0][0] - off + 70); if (!h) continue; const s = h.s + off, l = h.lateral; let on = false, d = 1e9;
      for (let i = 0, j = q.pts.length - 1; i < q.pts.length; j = i++) { const [a, b] = q.pts[i], [c, e] = q.pts[j], u = c - a, v = e - b, t = clamp(((s - a) * u + (l - b) * v) / (u * u + v * v), 0, 1); if (b > l !== e > l && s < ((c - a) * (l - b)) / (e - b) + a) on = !on; d = Math.min(d, Math.hypot(s - a - u * t, l - b - v * t)); }
      if (on) y = lerp(y, h.y - 0.14 + q.up, smoothstep(0, q.soft, d) * smoothstep(q.back[1], q.back[0], l));
    }
    return y;
  }
  private terraces?: { q: (typeof RAISED)[number]; o: { x: number; z: number } }[];
  private brow?: { x: number; z: number };
  private links?: ReturnType<typeof creekGround>;
  /** 28~48km 의 물줄기(sections/bukhangang.links.ts)를 판다 */
  private creek(x: number, z: number, y: number) { if (this.links === undefined) this.links = this.roads ? creekGround(this.route, this.roads, (a, b) => this.height(a, b), this.water) : null; if (this.jojong === undefined) this.jojong = this.roads ? jojongGround(this.route, this.roads) : null; if (this.jojong) y = this.jojong(x, z, y); return this.links ? this.links(x, z, y) : y; }
  /** 23.1~24.65km 왼쪽 조종천(sections/bukhangang.jojong.ts) */
  private jojong?: ReturnType<typeof jojongGround>;
  private brooks?: typeof BROOKS;
  /** 강보다 높이 흐르는 개울(BROOKS): 물가 안쪽을 물 밑으로 낮춘다 */
  private brook(x: number, z: number, y: number) {
    const off = this.data.part?.from ?? 0; this.brooks ??= BROOKS.filter((q) => q[q.length - 1][0] > off && q[0][0] < off + this.route.length);
    if (!this.brooks.length) return y; const h = this.route.nearest(x, z, 110); if (!h) return y; const s = h.s + off;
    for (const q of this.brooks) { const w = brookAt(q, s); if (!w) continue; const k = smoothstep(-7, 2, Math.min(h.lateral - w[0], w[1] - h.lateral)) * smoothstep(-1, 7, Math.min(s - q[0][0], q[q.length - 1][0] - s)); if (k > 0) y = lerp(y, Math.min(y, w[2] - 0.8), k); if (s > 25990 && s < 26220) for (const [a, b, r] of BROOK_TUFTS) { const d = r - Math.hypot(x - a, z - b); if (d > -1) y = Math.max(y, w[2] + 0.04 + Math.min(0.24, d * 0.3)); } }
    if (s > FORD[0][0] - 25 && s < FORD[FORD.length - 1][0] + 12) y = this.ford(s, h.lateral, y);
    return y;
  }
  /** 조종천(24.7~26.8km)의 물 위에는 풀과 덤불이 서지 않게 물로 알린다 */
  override cover(x: number, z: number) {
    const pond = this.ponds?.at(x, z); if (pond && pond.wet < 0) return 6; const bar = this.strands?.at(x, z); if (bar && bar.rim > 1) return bar.edge < 0.4 ? 6 : 0;
    if (this.links) { const c = creekAt(x, z); if (c && c.e < 0.7) return 6; }
    if (this.jojong) { const c = jojongAt(x, z); if (c && c.e < 0.7) return 6; if (c?.eyot) return 0; }
    this.pond ??= pondWater(this.route) ?? (() => false); if (this.pond(x, z)) return 6; const v = super.cover(x, z), off = this.data.part?.from ?? 0; this.streams ??= BROOKS.filter((q) => q[0][0] > 24600 && q[0][0] < 26856 && q[q.length - 1][0] > off && q[0][0] < off + this.route.length);
    if (!this.streams.length) return v; if (BROOK_TUFTS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) return 0; const h = this.route.nearest(x, z, 150); if (!h) return v; const s = h.s + off;
    return this.streams.some((q) => { const w = brookAt(q, s); return !!w && h.lateral > w[0] - 0.8 && h.lateral < w[1] - 1 && (q[0][0] > 24656 || Math.abs(h.lateral) > 8); }) ? 6 : v;
  }
  override shore(x: number, z: number) { const v = super.shore(x, z), b = this.strands?.at(x, z); if (b) return this.strands!.shore(b, v); const q = this.ponds?.at(x, z); return q ? this.ponds!.shore(q, v) : v; }
  private streams?: typeof BROOKS;
  private pond?: (x: number, z: number) => boolean;
  /** 옛 철교 밑 낮은 길이 놓일 자리를 깎는다 */
  private ford(s: number, l: number, y: number) {
    for (let i = 1; i < FORD.length; i++) { const a = FORD[i - 1], b = FORD[i], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((s - a[0]) * u + (l - a[1]) * v) / (u * u + v * v), 0, 1), d = Math.hypot(s - a[0] - u * t, l - a[1] - v * t); if (d < 16) y = Math.min(y, lerp(a[2], b[2], t) - 0.12 + Math.max(0, d - 3.4) * 0.55); }
    return y;
  }
  /** 자료를 적용하는 정도(0~1). 양 끝에서 원래 땅으로 돌아간다 */
  private at(x: number, z: number) {
    const h = this.shelves.length ? this.route.nearest(x, z, 80) : null; if (!h) return null;
    const s = h.s + this.off, q = this.shelves.find((w) => s > w.from && s < w.to); return q ? { q, h, s, k: smoothstep(0, 10, Math.min(s - q.from, q.to - s)) } : null;
  }
  private deck?: ReturnType<typeof yardFloor>;
  override ground(x: number, z: number, here?: number): number {
    if (here !== undefined) rideAt(here);
    // 길이 위아래로 겹치는 자리: 지금 달리는 쪽의 포장에 선다
    const lv = levelAt(this.route, this.data.part?.from ?? 0, x, z); if (lv) { const [a, b] = this.route.edge(lv.hit.s), y = lv.hit.y; if (lv.over ? lv.hit.d < 4 : lv.hit.lateral > a - 0.2 && lv.hit.lateral < b + 0.2) return this.floor?.paved(x, z, y, 0.3) ?? y; const h = this.height(x, z); return this.floor?.top(x, z, h) ?? h; }
    this.deck ??= yardFloor(this.route, this.data.part?.from ?? 0); return this.deck(x, z, super.ground(x, z, here)); }
  /** 터널 어귀인가: 산을 덮은 숲과 나무가 입구 벽 앞으로 흘러내려 굴을 막지 않게, 벽 안쪽 11m 까지 비운다(forest 의 veto 가 묻는다).
   *  숲 면(canopy)은 7.5m 칸이라 낮은 어귀와 높은 숲을 잇는 칸이 굴을 가로지르지 않게 한 칸 더(wide) 비운다 */
  private crag?: { x: number; z: number };
  gate(x: number, z: number, wide = false): boolean {
    if (onOverRail(x, z) || (this.rail()?.near(x, z) ?? 99) < (wide ? 9 : 5)) return true;
    const bar = this.strands?.at(x, z); if (bar && bar.rim > 2) return true; // 강가 자갈밭의 나무는 자료(bukhangang.strand.ts)에 적은 것만 세운다
    // 35.09~35.19km 바위 절벽: 울타리 앞, 바위 앞에 서는 숲 나무를 뺀다(참고 자료의 나무는 울타리 뒤에 있다)
    const o = this.data.part?.from ?? 0; if (!wide && o < 35190 && o + this.route.length > 35086) { this.crag ??= this.route.at(35138 - o); if ((x - this.crag.x) ** 2 + (z - this.crag.z) ** 2 < 4900) { const h = this.route.nearest(x, z, 14); if (h && h.s + o > 35086 && h.s + o < 35190 && h.lateral > 2.9 && h.lateral < 9.4) return true; } }
    const r = this.route; if (!(r instanceof TubeRoute) || !r.tunnels.length) return false; const h = r.through(x, z, 26);
    return !!h && r.tunnels.some((t) => { const a = Math.min(h.s - t.from, t.to - h.s); return a > -16 && a < (wide ? 15 : 11) && Math.abs(h.lateral) < (wide ? 14 : a < 0 ? 5.5 : 10); });
  }
  /** 색현터널은 어귀 앞 2m 까지 땅을 도려낸다. 굵은 땅 그물의 비탈 끝이 포장 위로 쐐기처럼 솟지 않게 한다. 그 자리는 포장이 덮는다 */
  override hole(x: number, z: number) {
    const v = super.hole(x, z), off = this.off, r = this.route; if (off === undefined || !(r instanceof TubeRoute) || off > 34700 || off + r.length < 34180) return v; const h = r.through(x, z, 20); if (!h) return v;
    const s = h.s + off, a = Math.min(s - 34217, 34640 - s); return a > -6 && a < 3 ? Math.min(v, Math.max(Math.abs(h.lateral) - 2.7, -a - 2)) : v;
  }
  /** 색현터널 두 어귀의 깎은 자리를 조금 넓힌다. 굵은 땅 그물이 가파른 옆 비탈을 길 어깨 위로 걸쳐 그리지 않게 한다 */
  private portals?: { a: number; b: number; x: number; z: number }[];
  private cutBack(x: number, z: number, y: number) {
    const off = this.off; if (off === undefined) return y; this.portals ??= ([[34196, 34217], [34640, 34668]] as const).filter(([a, b]) => a <= off + this.route.length && b >= off).map(([a, b]) => { const o = this.route.at((a + b) / 2 - off); return { a, b, x: o.x, z: o.z }; });
    // 어귀에서 먼 점은 노선을 훑지 않는다(바로 재면 이 조각을 짓는 시간이 두 배가 된다)
    for (const c of this.portals) { if ((x - c.x) ** 2 + (z - c.z) ** 2 > 1600) continue; const q = nearestIn(this.route, x, z, c.a - 4 - off, c.b + 4 - off); if (q && q.d < 14 && q.s + off > c.a && q.s + off < c.b) y = Math.min(y, q.y - 0.14 + Math.max(0, q.d - 5.4) / 1.3); }
    return y;
  }
  private yard?: ReturnType<typeof yardGround>;
  private tracks?: RailCut | null;
  /** 철길 자리(bukhangang-railcut.ts). 조종천 어귀(23.2~24.7km)는 따로 맞춘 땅이라 뺀다 */
  private rail() { if (this.tracks === undefined) { const off = this.data.part?.from ?? 0; this.tracks = railCut(this.data, (x, z) => this.natural(x, z), (x, z) => { const h = this.route.nearest(x, z, 700); return !h || (h.s + off > 23200 && h.s + off < 24700) ? null : this.route.at(h.s); }); } return this.tracks; }
  override height(x: number, z: number) {
    const y = underBed(this.route, this.data.part?.from ?? 0, x, z, this.formed(x, z)), v = this.rail()?.cut(x, z, y) ?? y; if (v > y - 0.02) return y;
    const h = this.route.nearest(x, z, 20); return h ? lerp(y, v, smoothstep(5, 14, h.d)) : v;
  }
  private formed(x: number, z: number) {
    let y = this.dry(x, z); const b = this.strands?.at(x, z), q = this.ponds?.at(x, z); if (b) { const h = this.route.nearest(x, z, 16), k = !h || h.bridge ? 1 : smoothstep(4, 11, h.d); if (k > 0) y = lerp(y, this.strands!.ground(b, y, this.water), k); } if (!q) return y; if (this.jojong) { const c = jojongAt(x, z); if (c && !c.end && c.y < 25.1 && (c.e < 0 || q.wet < 0)) return y; } // 호수로 드는 여울은 jojongGround 가 이미 팠다. 여기서 더 파면 깊은 네모가 물에 비친다
    const h = this.route.nearest(x, z, 14); return lerp(y, this.ponds!.ground(q, x, z, y, damLevel(x, z, this.water)), !h ? 1 : h.bridge ? 1 : smoothstep(3, 8, h.d));
  }
  private dry(x: number, z: number) {
    if (this.yard === undefined) { const off = this.data.part?.from ?? 0, a = yardGround(this.route, off), b = villageGround(this.route, off), c = cutGround(this.route, off), all = [a, b, c, turnGround(this.route, off), alleyGround(this.route, off), terraceGround(this.route), plotGround(this.route, off), endGround(this.route), farGround(this.route), certGround(this.route, off)].filter((q) => !!q); this.yard = all.length ? (x, z, y) => all.reduce((v, q) => q!(x, z, v), y) : null; const p = pondGround(this.route, (x, z) => this.formed(x, z)); if (p) all.push(p); if (p && !this.yard) this.yard = (x, z, y) => p(x, z, y); }
    const y0 = this.land(x, z, this.creek(x, z, this.brook(x, z, this.fill(x, z, this.bank(x, z, this.cove(x, z, this.cutBack(x, z, super.height(x, z)))))))), y = this.raise(x, z, this.scarp(x, z, songchonGround(x, z, expresswayGround(x, z, crossGround(this.route, x, z, this.yard ? this.yard(x, z, y0) : y0))))), a = this.shelves?.length ? this.at(x, z) : null; if (!a) return y;
    const { q, h, s, k } = a, l = h.lateral, deck = h.y, W = damLevel(x, z, this.water);
    if (l > -q.wall[0]) return l > q.water - 0.6 ? lerp(y, Math.min(this.natural(x, z), W - 0.4 - (l - q.water) * 0.35), k) : lerp(y, Math.min(y, W - 0.4), k);
    const d = -l, [foot, top] = q.wall, bare = q.rock.reduce((m, [a, b]) => Math.max(m, smoothstep(a - 5, a, s) * (1 - smoothstep(b, b + 5, s))), 0), out = Math.max(0, d - q.cliff - bare * 1.9), wave = 0.5 + 0.3 * Math.sin(s * 0.21) + 0.2 * Math.sin(s * 0.057 + 1);
    let v = d < top ? lerp(W - 0.4, deck - 0.5, smoothstep(foot, top, d)) : deck - 0.5 + 0.12 * smoothstep(top, top + 2, d);
    const hill = this.natural(x, z) - Math.max(0, 9 - out) * 0.6, ease = q.ease ? smoothstep(q.ease[0], q.ease[0] + 12, s) * smoothstep(q.ease[1], q.ease[1] - 8, s) : 0;
    if (out > 0) v = Math.max(v + Math.min(q.rise * (0.75 + 0.4 * wave), lerp(out * 1.25, Math.min(out * 2, 3.6) + Math.max(0, out - 1.8), bare)), lerp(hill, Math.min(hill, v + out * 1.1), ease));
    v -= 0.5 * bare * smoothstep(q.cliff - 0.1, q.cliff + 0.5, d) * (1 - smoothstep(q.cliff + 1.9, q.cliff + 2.8, d)); // 바위 밑동 앞으로 땅이 비어져 나오지 않게
    return lerp(y, v, k);
  }
}

/** 54.6km 세거리의 차도를 다리 어귀 높이로 고르게 편다. 차도 밖 9m 에서 원래 땅으로 돌아간다 */
const inside = (p: [number, number][], x: number, z: number) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
function plotGround(route: Route, off: number) {
  if (54612 < off || 54612 > off + route.length) return null; const p = CROSS_LOTS[0].slice(2) as number[], y0 = route.at(54612 - off).y - 0.08, n = p.length / 2;
  return (x: number, z: number, y: number) => {
    // 동쪽은 강촌대교 상판(약 4.1m 위)에 이어지게 오르고, 서쪽은 산 밑 찻길로 완만히 오른다. 오르는 자리와 높이는 어림
    if (x < 28480 || x > 28772 || z < -31215 || z > -31058) return y; let on = false, d = 1e9;
    for (let i = 0, j = n - 1; i < n; j = i++) { const ax = p[j * 2], az = p[j * 2 + 1], bx = p[i * 2], bz = p[i * 2 + 1], u = bx - ax, v = bz - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - ax - u * t, z - az - v * t)); if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) on = !on; }
    const top = y0 + 4.1 * clamp((x - 28612) / 43, 0, 1) + 3 * clamp((28575 - x) / 45, 0, 1), h = route.nearest(x, z, 18); let v = on ? top : lerp(top, y, smoothstep(0.5, x < 28530 ? 48 : 9, d));
    // 강촌대교 어귀 상판 밑은 상판보다 낮게, 다리 왼쪽 옹벽 뒤는 찻길 높이로 채운다
    if (!on && d > 0.6 && inside(MOUTH, x, z)) v = Math.min(v, top - 1.3); if (!h) return v; const s = h.s + off; if (h.lateral < -3) v = Math.max(v, lerp(v, Math.min(top - 0.3, h.y + 4.6), smoothstep(54688, 54696, s) * (1 - smoothstep(54752, 54772, s)) * (1 - smoothstep(12, 18, h.d))));
    return h.lateral < 0 ? lerp(Math.min(v, h.y - 0.1), v, smoothstep(gangWall(s) + 0.55, gangWall(s) + 1.7, h.d)) : h.d < 8 ? lerp(Math.min(v, h.y - 0.1), v, smoothstep(2.6, 7, h.d)) : v; // 자전거길은 앞으로 갈수록 낮아진다
  };
}

/** 노선 거리 s 에서 개울의 [물가 둘, 물 높이] */
export function brookAt(q: [number, number, number, number][], s: number): [number, number, number] | null {
  const i = q.findIndex((w) => w[0] >= s); if (i < 0 || (i === 0 && s < q[0][0])) return null; if (i === 0) return [q[0][1], q[0][2], q[0][3]];
  const a = q[i - 1], b = q[i], k = smoothstep(a[0], b[0], s); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
}

const done = new WeakSet<object>();
/** 찻길 가운데와 물가를 참고 자료에서 잰 자리로 옮긴다. 자료를 받은 뒤 한 번만 한다 */
function fit(data: SectionData, route: Route, q: Shelf, off: number) {
  const v = data.vector; if (done.has(v)) return; done.add(v);
  for (const r of v.roads) if (r.n === q.road.name) {
    // 굽은 점 사이가 길어 6m 마다 점을 넣고 옮긴다
    const p: number[] = [r.p[0], r.p[1]]; for (let i = 2; i < r.p.length; i += 2) { const dx = r.p[i] - r.p[i - 2], dz = r.p[i + 1] - r.p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 6)); for (let k = 1; k <= n; k++) p.push(r.p[i - 2] + (dx * k) / n, r.p[i - 1] + (dz * k) / n); }
    for (let i = 0; i < p.length; i += 2) { const h = route.nearest(p[i], p[i + 1], 40); if (!h) continue; const s = h.s + off, k = smoothstep(q.from - 60, q.from + 20, s) * (1 - smoothstep(q.to - 20, q.to + 60, s)); if (k <= 0) continue; const o = route.offset(h.s, lerp(h.lateral, q.road.lat, k)); p[i] = o.x; p[i + 1] = o.z; }
    r.p = p;
  }
  const { x0, z0, cell, w, h } = v.grid;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, n = route.nearest(x, z, 60); if (!n || n.lateral < -30 || n.lateral > 45) continue;
    const s = n.s + off; if (s < q.from - 8 || s > q.to + 8) continue;
    const c = j * w + i; data.shore[c] = clamp(Math.min(data.shore[c], Math.round(128 + q.water - n.lateral)), 0, 255); if (n.lateral > q.water && data.cover) data.cover[c] = 6;
  }
}

/** COVES 의 물가 옆 거리: 한 값이거나 [거리, 옆 거리] 줄 */
function edgeAt(w: number | [number, number][], s: number) {
  if (typeof w === 'number') return w; const i = w.findIndex((p) => p[0] >= s); if (i < 0) return w[w.length - 1][1]; if (i === 0) return w[0][1]; return lerp(w[i - 1][1], w[i][1], (s - w[i - 1][0]) / (w[i][0] - w[i - 1][0]));
}

const dipped = new WeakSet<object>();
/** COVES 의 물가 줄을 난간 쪽으로 당긴다. 자료를 받은 뒤 한 번만 한다 */
function coves(data: SectionData, route: Route, off: number) {
  const list = COVES.filter((q) => q.to > off && q.from < off + route.length), { x0, z0, cell, w, h } = data.vector.grid; const wide = Math.max(60, ...list.map((q) => q.reach ?? 0)); if (!list.length || dipped.has(data.vector)) return; dipped.add(data.vector);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = route.nearest(x0 + i * cell, z0 + j * cell, wide); if (!n) continue; const q = list.find((k) => n.s + off > k.from && n.s + off < k.to && (k.left ? n.lateral < 4 : n.lateral >= -4)); if (q?.left) n.lateral = -n.lateral; if (!q || n.lateral > (q.reach ?? 45)) continue; const edge = edgeAt(q.water, n.s + off), W = damLevel(x0 + i * cell, z0 + j * cell, data.vector.waterLevel);
    const c = j * w + i; if (W < data.vector.waterLevel - 2) { if (n.lateral > edge + 2) data.height[c] = Math.min(data.height[c], Math.round((W - Math.min(3, (n.lateral - edge) * 0.4)) * 10)); continue; } if (q.push) { if (n.lateral < edge) data.shore[c] = Math.max(data.shore[c], Math.round(128 + edge - n.lateral)); continue; } data.shore[c] = clamp(Math.min(data.shore[c], Math.round(128 + edge - n.lateral)), 0, 255); if (n.lateral > edge && data.cover) data.cover[c] = 6; if (q.reach && n.lateral > edge + 2) data.height[c] = Math.min(data.height[c], Math.round((W - Math.min(3, (n.lateral - edge) * 0.4)) * 10));
  }
}

/** 강 건너 옛 철길이 숲 밑으로 들어가고 나오는 자리(x). 참고 자료에서 쟀다 */
const HIDDEN_RAIL = [31392, 31812] as const;
/** 15.86km 옆 찻길의 옮길 점(x, z) */
const SAG = [[5675.2, -15053.3], [5673.1, -15089.3], [5671.6, -15116.1]] as const;
/** 꺾은선을 x 에서 둘로 가른다. 지나지 않으면 그대로다 */
function split(p: number[], x: number): number[][] {
  for (let i = 2; i < p.length; i += 2) { const a = p[i - 2], b = p[i]; if ((a - x) * (b - x) >= 0) continue; const z = p[i - 1] + ((p[i + 1] - p[i - 1]) * (x - a)) / (b - a); return [[...p.slice(0, i), x, z], [x, z, ...p.slice(i)]]; }
  return [p];
}

/** 참고 자료에 없는 지도 건물(DROP_BUILDINGS)은 그리지 않는다 */
function drop(data: SectionData, route: Route, off: number) {
  // 강촌의 옛 철길 다리는 bukhangang-spots7.ts 가 그린다. 지금은 전차가 다니지 않아 전차선 기둥도 없다
  data.vector.rails = data.vector.rails.filter((r) => !(r.b && Math.hypot(r.p[0] - 28758.9, r.p[1] + 31084.1) < 3));
  // 57.56~57.85km 강 건너: 참고 자료에서 선로가 숲 밑으로 들어갔다가 나온다(지도에 없는 굴로 보인다). 두 어귀 사이를 굴로 적어 두면 선로를 그리지 않고 숲도 비우지 않는다
  data.vector.rails = data.vector.rails.flatMap((r) => { const [a, b] = HIDDEN_RAIL; if (r.t || Math.abs(r.p[1] + 31700) > 700) return [r]; const cut = split(r.p, a).flatMap((p) => split(p, b)); return cut.length < 2 ? [r] : cut.map((p) => { const x = (p[0] + p[p.length - 2]) / 2; return x > a && x < b ? { ...r, p, t: 1 } : { ...r, p }; }); });
  // 19.55km 철길 위 다리(bukhangang-overrail.ts): 이어지는 찻길이 깎인 비탈로 처져 내려가지 않게 상판 밑에서 자른다
  for (const [ex, ez, at] of [[6752.8, -18046.5, 6740], [6755.8, -18058.8, 6740], [6775.5, -18060.8, 6792], [6777.6, -18072.5, 6792]]) for (const r of data.vector.roads) {
    if (r.b) continue; const n = r.p.length, first = Math.hypot(r.p[0] - ex, r.p[1] - ez) < 1; if (!first && Math.hypot(r.p[n - 2] - ex, r.p[n - 1] - ez) > 1) continue;
    const q = split(r.p, at); if (q.length === 2) r.p = q[first ? 1 : 0];
  }
  // 그 다리로 이어지는 찻길: 한 방향 두 차로라 가운데 점선은 희고, 노란 줄은 중앙분리대 쪽 가장자리에만 있다(2026년 8월 참고 자료)
  data.vector.roads = data.vector.roads.flatMap((r) => {
    if (r.b || r.n !== '경춘로' || r.o || !r.p.some((v, i) => i % 2 === 0 && v > 6690 && v < 6900 && r.p[i + 1] < -18000 && r.p[i + 1] > -18230)) return [r];
    return split(r.p, 6700).flatMap((p) => split(p, 6880)).map((p) => { const x = (p[0] + p[p.length - 2]) / 2; return x > 6700 && x < 6880 ? { ...r, p, o: 1 as const, l: 2 } : { ...r, p }; });
  });
  // 15.86km 왼쪽 찻길: 자전거길 쪽 가장자리가 돌망태 비탈로 처져 내려가 바닥이 18cm 어긋났다. 참고 자료의 가장자리(x 5678)에 맞춰 70cm 왼쪽으로 옮긴다
  for (const r of data.vector.roads) if (r.n === '경춘로') for (let i = 0; i < r.p.length; i += 2) if (SAG.some(([x, z]) => Math.hypot(r.p[i] - x, r.p[i + 1] - z) < 0.3)) r.p[i] -= 0.7;
  for (const [s, l] of DROP_BUILDINGS) { if (s < off || s > off + route.length) continue; const o = route.offset(s - off, l); for (const b of data.vector.buildings) { let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / n; z += b.p[i + 1] / n; } if (Math.hypot(x - o.x, z - o.z) < 6) b.k = 'model'; } }
}
