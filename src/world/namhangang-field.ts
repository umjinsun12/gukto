import { BANKS } from '../sections/namhangang-bridges';
import { CERT_YARDS } from '../sections/namhangang-certs';
import { clamp } from '../core/math';
import { Route, type RouteHit } from '../core/route';
import { TerrainField } from '../core/terrain-field';
import type { SectionData, TunnelDef } from '../sections/types';
import type { GutterDef } from './namhangang-works';

/** 터널 단면(m). 안쪽 반폭 HOLE, 천장 높이 CROWN, 입구 벽 꼭대기 TOP 과 반폭 FACE, 노란 줄에서 터널 가운데까지 OFF(오른쪽에 보행로가 있어 치우친다). 48번 자료에서 줄 간격 3m 를 자로 삼아 잰 어림값 */
export const HOLE = 2.4, CROWN = 4.45, TOP = 5.9, FACE = 4.6, OFF = 0.38;
/** 입구 벽 바로 뒤, 땅이 길 높이에서 벽 꼭대기까지 올라서는 자리 */
const BACK = 2.7;

/** 터널이 있는 조각 노선. 터널 안쪽 자리는 땅 위의 풀·나무·시설에게는 길이 아니므로 nearest 가 비켜 준다.
 *  멀리 찾을 때(150m 넘게)는 지형을 잘게 나누는 데 쓰므로 그대로 돌려준다. 길 위의 자리는 through 로 찾는다 */
export class TubeRoute extends Route {
  constructor(of: Route, from: number, to: number, readonly tunnels: TunnelDef[] = []) { super([], [], { of, from, to }); }
  tube(s: number) { return this.tunnels?.find((t) => s > t.from && s < t.to); }
  /** 시설과 풀을 놓는 코드는 다리처럼 여기고 지나간다 */
  override isBridge(s: number) { return super.isBridge(s) || !!this.tube(s); }
  through(x: number, z: number, max = 200, near?: number): RouteHit | null { const h = super.nearest(x, z, max, near); if (h) h.bridge = super.isBridge(h.s); return h; }
  override nearest(x: number, z: number, max = 200, near?: number): RouteHit | null { const h = this.through(x, z, max, near); return h && max <= 150 && this.tube(h.s) ? null : h; }
}
const through = (r: Route, x: number, z: number, max: number) => (r instanceof TubeRoute ? r.through(x, z, max) : r.nearest(x, z, max));

/** 터널 위의 산과, 이웃 조각에서 이어 그린 길(tails)을 함께 아는 땅 */
export class NamhangangField extends TerrainField {
  readonly tails: NamhangangField[];
  constructor(data: SectionData, route: Route) {
    super(data, route);
    for (const w of data.def.works ?? []) if (w.type === 'pad') { const p = route.offset(w.from, w.lat); this.pads.push({ x: p.x, z: p.z, r: w.h, y: route.at(w.from).y - 0.12, hard: !w.soft }); }
    for (const c of CERT_YARDS) { const h = c.level && route.nearest(...c.at, 60); if (h) for (const [x, z, r, up = 0] of c.level!) this.pads.push({ x, z, r, y: route.at(h.s).y - 0.12 + up }); }
    for (const [x, z, r, y] of BANKS) if (route.nearest(x, z, 90)) this.pads.push({ x, z, r, y });
    this.tails = (data.part?.tails ?? []).map((t) => new NamhangangField({ ...data, def: t.def, part: undefined }, t.route));
  }
  /** 터널 구멍의 반폭, 가운데가 노란 줄에서 밀린 거리, 입구 벽 높이 */
  get bore() { return { hole: HOLE, off: OFF, top: TOP }; }
  private get gutters() { return this.ditches ??= (this.data.def.works ?? []).filter((w): w is GutterDef => w.type === 'gutter'); }
  private ditches?: GutterDef[];
  /** 이 자리를 맡은 이어 그린 길. 본 길이 더 가까우면 없다 */
  private tailAt(x: number, z: number, max: number) {
    let best: NamhangangField | null = null, d = this.tails.length ? through(this.route, x, z, max)?.d ?? Infinity : 0;
    for (const t of this.tails) { const h = through(t.route, x, z, max); if (h && h.d < d) { d = h.d; best = t; } }
    return best;
  }
  /** 이어 그린 길 위인가: 풀과 나무를 두지 않는다 */
  onTail(x: number, z: number, room = 0) { return this.tails.some((t) => { const h = t.route.nearest(x, z, 14); if (!h) return false; if (t.route.beside(h) < 1.9 + room) return true; /* 두 노선이 맞닿는 이음새의 몇 m 틈도 길로 본다 */ const p = t.route.at(h.s), dx = x - p.x, dz = z - p.z; return (h.s < 1 || h.s > t.route.length - 1) && Math.abs(dx * p.tx + dz * p.tz) < 7 && Math.abs(dz * p.tx - dx * p.tz) < 1.9 + room; }); }

  private hill(x: number, z: number) {
    let h = this.natural(x, z);
    for (const p of this.pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 14) h = p.y + (h - p.y) * clamp((d - p.r) / 14, 0, 1); }
    return this.roads.shape(x, z, h);
  }
  override height(x: number, z: number): number {
    const tail = this.tailAt(x, z, 90); if (tail) return tail.height(x, z);
    if (!(this.route instanceof TubeRoute) || !this.route.tunnels.length) return super.height(x, z);
    const r = this.route.through(x, z, 90), t = r && this.route.tube(r.s); if (!r || !t) return super.height(x, z);
    const along = Math.min(r.s - t.from, t.to - r.s) - BACK, l = Math.abs(r.lateral - this.bore.off), cut = r.y - 0.14 + Math.max(0, r.d - this.flat(r.s, r.lateral)) / 1.5, h = this.hill(x, z);
    if (along < 0) return clamp(h, r.y - 0.14 - Math.max(0, r.d - this.flat(r.s, r.lateral)) / 1.7, cut);
    // 벽 뒤에서 산으로 올라선다. 길 위의 흙은 천장보다 얇아지지 않는다
    const wall = r.y + this.bore.top - 0.25 - Math.max(0, l - FACE) * 1.15;
    return clamp(h, wall, Math.max(wall, cut) + along / 1.1);
  }
  override ground(x: number, z: number, near?: number): number {
    const tail = this.tailAt(x, z, 8); if (tail) return tail.ground(x, z);
    const tube = this.inTube(x, z); if (tube) return this.floor?.paved(x, z, tube.y, 0.2) ?? tube.y;
    // 다리 옆 6m 안에서도 계산한 땅이 아니라 그린 땅에 선다(다리 끝의 비탈은 그물과 0.8m 까지 다르다)
    const y = super.ground(x, z, near); if (!this.floor) return y; const h = this.height(x, z); return Math.abs(y - h) < 1e-6 ? this.floor.top(x, z, h) : y;
  }
  /** 터널 안에 있으면 그 자리의 노선 거리와 옆 거리 */
  inTube(x: number, z: number) {
    if (!(this.route instanceof TubeRoute)) return null;
    const h = this.route.through(x, z, 8); return h && this.route.tube(h.s) ? h : null;
  }
  /** 땅 그물에서 도려낼 터널 입구 자리. 음수면 구멍, 멀면 양수 */
  hole(x: number, z: number): number {
    const tail = this.tailAt(x, z, 20); if (tail) return tail.hole(x, z);
    if (!(this.route instanceof TubeRoute)) return 9; const cuts = this.gutters; if (!this.route.tunnels.length && !cuts.length) return 9;
    const h = this.route.through(x, z, 20); if (!h) return 9;
    let v = 9; for (const g of cuts) { const m = (g.lat[0] + g.lat[1]) / 2; v = Math.min(v, Math.max(Math.abs(h.lateral - m) - (g.lat[1] - g.lat[0]) / 2, g.from - h.s, h.s - g.to)); } for (const t of this.route.tunnels) for (const a of [h.s - t.from, t.to - h.s]) if (a > -9 && a < 16) v = Math.min(v, Math.max(Math.abs(h.lateral - this.bore.off) - this.bore.hole - 0.35, -a - 0.2, a - BACK - 2.9));
    return v;
  }
  /** 이 조각에 길가 도랑이 있는지 */
  get ditched() { return this.gutters.length > 0; }
  /** 도랑 가운데에서 잰 [옆, 앞뒤] 자리(폭과 길이의 절반을 1로). 두 값이 모두 1 안이면 도랑이다. 성긴 땅 그물의 꼭짓점 사이에서도 곧게 이어져, 도랑 위에 풀 조각이 남지 않는다 */
  ditch(x: number, z: number, out: Float32Array, k: number) {
    const h = through(this.route, x, z, 60); if (!h) return; let g = this.gutters[0]; for (const q of this.gutters) if (Math.abs(h.s - (q.from + q.to) / 2) < Math.abs(h.s - (g.from + g.to) / 2)) g = q;
    out[k] = (h.lateral - (g.lat[0] + g.lat[1]) / 2) / ((g.lat[1] - g.lat[0]) / 2); out[k + 1] = (h.s - (g.from + g.to) / 2) / ((g.to - g.from) / 2);
  }
  /** 터널 입구 안쪽의 낮은 땅: 풀과 덤불, 나무를 두지 않는다 */
  mouth(x: number, z: number, room = 0.6) { return this.hole(x, z) < room; }
  /** 터널 입구들의 자리(이어 그린 길 포함) */
  mouths(): { x: number; z: number }[] {
    const own = this.route instanceof TubeRoute ? this.route.tunnels.flatMap((t) => [t.from, t.to].filter((s) => s > -1 && s < this.route.length + 1).map((s) => this.route.offset(s, OFF))) : [];
    return [...own, ...this.tails.flatMap((t) => t.mouths())].map(({ x, z }) => ({ x, z }));
  }
  /** 터널 안을 달릴 때 카메라를 벽 안쪽에 붙잡아 둔 자리 */
  holdCamera(px: number, pz: number, x: number, z: number): { x: number; z: number } | null {
    const f = this.tailAt(px, pz, 8) ?? this; if (!f.inTube(px, pz) && !f.inTube(x, z)) return null;
    const { hole, off } = f.bore, c = through(f.route, x, z, 30); if (!c || Math.abs(c.lateral - off) < hole - 0.7) return null;
    return f.route.offset(c.s, off + Math.sign(c.lateral - off) * (hole - 0.7));
  }
}
export const makeField = (data: SectionData, route: Route) => (route instanceof TubeRoute || data.part?.tails?.length ? new NamhangangField(data, route) : new TerrainField(data, route));
