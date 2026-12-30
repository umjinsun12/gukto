import { clamp, lerp } from './math';

export interface RoutePoint { x: number; y: number; z: number; tx: number; tz: number; bridge: boolean }
export interface RouteHit { s: number; d: number; lateral: number; y: number; bridge: boolean; /** 거꾸로 달릴 때 고리의 반대편을 도는 줄 위의 자리 */ back?: true }
/** 회전교차로. 노선은 정방향으로 섬을 왼쪽에 두고 돌고, 거꾸로 달릴 때는 반대편 호를 돈다. r 은 고리 가운데의 반지름 */
export interface Ring { x: number; z: number; r: number; from: number; to: number }
interface Back { a: number; b: number; /** 정방향 순서로 놓인 점 */ p: { x: number; z: number }[] }

const STEP = 4;
const HASH = 40;

/** 노선 중심선. 거리 s(m)로 위치를 찾거나, 위치에서 가장 가까운 s를 찾는다. */
/** 자전거길 오른쪽에 붙은 보행로의 폭(m). 노선은 자전거 차로 3m 의 가운데다 */
export const WALK = 1.5;
/** 자전거 차로의 반폭(m). 포장 가장자리의 기본값은 왼쪽 -HALF, 오른쪽 HALF + WALK(남한강 모양) */
export const HALF = 1.72;
/** 길 단면이 다른 범위: 포장 왼쪽·오른쪽 끝(m)과, 그 바깥으로 길과 같은 높이로 평평한 반폭(m) */
export interface Edge { from: number; to: number; l: number; r: number; flatL?: number; flatR?: number;
  /** 왼쪽 줄의 옆 거리 [토막 처음, 토막 끝]과 오른쪽 줄의 옆 거리 */ lane?: [number, number]; laneR?: number;
  /** 줄의 구실. 같은 구실끼리만 잇는다. none 은 그리지 않는 줄, off 는 포장 밖으로 밀어 감춘 줄 */ roleL?: string; roleR?: string;
  /** 앞 토막과 잇지 않고 뚝 끊는 까닭(다리 어귀, 건널목처럼 참고 자료에서 끊기는 곳) */ cut?: string; /** 앞 토막의 폭과 줄에서 옮겨 오는 길이(m). 적지 않으면 옮기는 거리에 맞춘다 */ ease?: number;
  /** 오가는 두 자전거 차로를 가르는 줄의 옆 거리. 기본 0 */ mid?: number; /** 이 토막의 끝에서 그 줄이 다음 토막의 자리로 옮겨 가는 길이(m). 적지 않으면 30 */ midOut?: number;
  /** 평평한 폭만 덮어쓴다 */ flatOnly?: boolean; /** 이 토막 안에서는 폭이 바뀌지 않는다 */ hold?: boolean }
/** 한 자리의 단면: 포장의 양 끝과 양쪽 줄의 옆 거리(m) */
export interface Section { l: number; r: number; L: number; R: number }
/** 두 토막이 만나는 자리. a~b 에 걸쳐 앞 단면에서 뒤 단면으로 옮겨 간다 */
export interface Seam { s: number; a: number; b: number; cut?: string; /** 두 줄이 옮겨 가는 옆 거리 */ L?: Shift; R?: Shift }
type Shift = [number, number, number, number];
type Piece = Edge & { lane: [number, number]; laneR: number };

/** 옆으로 1m 옮기는 데 드는 길이(m)와, 이음매 하나의 가장 짧은·긴 길이. 자전거로 지날 때 꺾인 느낌이 없는 1:10 을 잡았다(설계 기준이 아니라 어림) */
const EASE = 10, EASE_MIN = 6, EASE_MAX = 40;
/** 다리와 터널에서 이만큼 안에 있는 이음매는 바깥쪽에서만 옮겨 간다 */
const HOLD = 16;
/** 이음매에서 포장 끝 밖으로 평평하게 두는 폭(m). 이보다 좁으면 성긴 땅 그물이 비탈에서 포장 위로 넘어온다(터널 어귀) */
const SHELF = 1.7;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** 토막마다 적은 단면을 이어 준다. 폭, 줄, 색 띠의 경계가 모두 여기서 나온다. */
export class Profile {
  readonly pieces: Piece[] = [];
  /** seams[i] 는 pieces[i] 의 처음 */
  readonly seams: Seam[] = [];
  constructor(list: Edge[], length: number, hold: { from: number; to: number }[] = []) {
    const known = list.filter((q) => !q.flatOnly && q.to > q.from).sort((a, b) => a.from - b.from), P = this.pieces;
    const put = (q: Edge) => P.push({ ...q, lane: q.lane ?? [-1.5, -1.5], laneR: q.laneR ?? 1.5 });
    // 적지 않은 자리는 기본 폭이다(남한강에 끼운 기존 구간). 1m 가 안 되는 틈은 앞 토막을 늘여 메운다
    const blank = (from: number, to: number) => { put({ from, to, l: -HALF, r: HALF + WALK, hold: true }); }; let end = 0;
    for (const q of known) { if (q.from > end + 1) blank(end, q.from); else if (P.length && q.from > end) P[P.length - 1].to = q.from; put(q); end = q.to; }
    if (end < length - 1) blank(end, length); if (P.length) { P[0].from = Math.min(0, P[0].from); P[P.length - 1].to = Math.max(length, P[P.length - 1].to) + 200; }
    const near = [...hold, ...P.filter((q) => q.hold)];
    P.forEach((q, i) => {
      const p = P[i - 1]; if (!p || q.cut) { this.seams.push({ s: q.from, a: q.from, b: q.from, ...(q.cut ? { cut: q.cut } : {}) }); return; }
      const L = this.pair(p, q, 'L'), R = this.pair(p, q, 'R'), far = (x: Shift) => Math.max(Math.abs(x[1] - x[0]), Math.abs(x[3] - x[2])), d = Math.max(Math.abs(q.l - p.l), Math.abs(q.r - p.r), far(L), far(R));
      const T = d < 0.002 ? 0 : q.ease ?? Math.min(EASE_MAX, Math.max(EASE_MIN, d * EASE)), room = (x: Edge) => (x.to - x.from) * 0.48;
      // 다리와 터널 안에서는 폭이 바뀌지 않게 한쪽으로 몬다
      const h = near.find((x) => q.from > x.from - HOLD && q.from < x.to + HOLD && (q.from < x.from + HOLD || q.from > x.to - HOLD)), side = !h ? 0 : q.from < (h.from + h.to) / 2 ? -1 : 1;
      const before = side > 0 ? 0 : Math.min(side ? T : T / 2, room(p)), after = side < 0 ? 0 : Math.min(side ? T : T / 2, room(q));
      this.seams.push({ s: q.from, a: q.from - before, b: q.from + after, L, R });
    });
  }
  /** 이음매에서 줄이 옮겨 가는 옆 거리: 앞 토막의 [자기 값, 갈 값], 뒤 토막의 [온 값, 자기 값]. 구실이 같으면 서로 잇고, 다르면 저마다 포장 끝과 나란히 간다. 가운데를 나누는 줄은 제자리에 둔다 */
  private pair(p: Piece, q: Piece, k: 'L' | 'R'): Shift {
    const [a, b, ra, rb, ea, eb] = k === 'L' ? [p.lane[1], q.lane[0], p.roleL, q.roleL, p.l, q.l] : [p.laneR, q.laneR, p.roleR, q.roleR, p.r, q.r], rim = (r?: string) => !r || r === 'lane' || r === 'none' || r === 'off';
    return (ra ?? 'lane') === (rb ?? 'lane') ? [a, b, a, b] : [a, rim(ra) ? eb + a - ea : a, rim(rb) ? ea + b - eb : b, b];
  }
  index(s: number) { const P = this.pieces; let a = 0, b = P.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (P[m].from <= s) a = m; else b = m - 1; } return a; }
  /** s 자리의 단면. within 은 어느 토막의 것인지 정하는 거리(토막의 끝점에서 앞뒤를 가릴 때) */
  at(s: number, within = s): Section {
    const P = this.pieces, i = this.index(within), q = P[i]; if (!q) return { l: -HALF, r: HALF + WALK, L: -1.5, R: 1.5 };
    const line = (x: typeof q, u: number) => lerp(x.lane[0], x.lane[1], clamp((u - x.from) / (x.to - x.from), 0, 1)), out = { l: q.l, r: q.r, L: line(q, s), R: q.laneR };
    for (const j of [i, i + 1]) {
      const m = this.seams[j]; if (!m || !j || m.b - m.a < 0.01 || (j === i ? s >= m.b : s <= m.a)) continue;
      const p = P[j - 1], n = P[j], t = smooth(clamp((s - m.a) / (m.b - m.a), 0, 1)); out.l = lerp(p.l, n.l, t); out.r = lerp(p.r, n.r, t);
      const k = j === i ? 2 : 0; if (m.L) out.L = lerp(m.L[k] + line(p, s) - p.lane[1], m.L[k + 1] + line(n, s) - n.lane[0], t); if (m.R) out.R = lerp(m.R[k], m.R[k + 1], t);
    }
    return out;
  }
  /** a~b 사이에서 단면이 바뀌는 자리는 1m, 나머지는 4m 간격으로 나눈 거리 */
  stops(a: number, b: number, step = 4) {
    const cut = [a, b]; for (let j = Math.max(1, this.index(a)); j < this.seams.length && this.seams[j].a < b; j++) { const m = this.seams[j]; if (m.b > m.a) cut.push(m.a, m.b); }
    const k = [...new Set(cut.filter((s) => s >= a && s <= b))].sort((x, y) => x - y), out = [a];
    for (let i = 1; i < k.length; i++) { const m = (k[i - 1] + k[i]) / 2, fine = this.seams.some((q) => m > q.a && m < q.b), n = Math.max(1, Math.round((k[i] - k[i - 1]) / (fine ? 1 : step))); for (let j = 1; j <= n; j++) out.push(k[i - 1] + ((k[i] - k[i - 1]) * j) / n); }
    return out;
  }
}

export class Route {
  readonly length: number;
  readonly bridges: { from: number; to: number }[] = [];
  private readonly x: Float64Array;
  private readonly y: Float64Array;
  private readonly z: Float64Array;
  private readonly grid = new Map<number, number[]>();
  private readonly n: number;
  /** 노선이 제 밑을 다시 지나는 자리(강천보 동쪽 비탈): 아래로 지나는 토막 */
  readonly unders: { from: number; to: number }[] = [];
  /** 4m 점마다 [-, -, 왼쪽 평평한 폭, 오른쪽 평평한 폭]. 없으면 기본값 */
  private edges: Float32Array | null = null;
  /** 이어진 단면(전체 노선에서 한 번 만들고 조각이 함께 쓴다)과, 이 조각의 0 이 전체 노선의 어디인지 */
  private profile: Profile | null = null;
  private base = 0;

  constructor(p: number[], bridge: number[], part?: { of: Route; from: number; to: number }) {
    if (part) {
      // 전체 노선에서 한 조각을 잘라 낸다. 같은 4m 점을 그대로 쓰므로 조각이 바뀌어도 길이 어긋나지 않는다
      const { of, from, to } = part, a = Math.round(from / STEP), b = Math.min(of.n - 1, Math.round(to / STEP));
      this.x = of.x.subarray(a, b + 1); this.y = of.y.subarray(a, b + 1); this.z = of.z.subarray(a, b + 1); this.n = b - a + 1; this.length = (this.n - 1) * STEP;
      for (const q of of.bridges) if (q.to > a * STEP && q.from < b * STEP) this.bridges.push({ from: Math.max(0, q.from - a * STEP), to: Math.min(this.length, q.to - a * STEP) });
      if (of.edges) this.edges = of.edges.subarray(a * 4, (b + 1) * 4);
      this.profile = of.profile; this.base = of.base + a * STEP;
      this.index(); return;
    }
    const cnt = p.length / 3;
    const cum = [0];
    for (let i = 1; i < cnt; i++) cum.push(cum[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 2] - p[i * 3 - 1]));
    const total = cum[cnt - 1];
    this.n = Math.floor(total / STEP) + 1;
    this.length = (this.n - 1) * STEP;
    const raw = [0, 1, 2].map((k) => {
      const out = new Float64Array(this.n);
      for (let i = 0, j = 1; i < this.n; i++) {
        const s = i * STEP;
        while (j < cnt - 1 && cum[j] < s) j++;
        out[i] = lerp(p[(j - 1) * 3 + k], p[j * 3 + k], clamp((s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1), 0, 1));
      }
      // 꺾인 점을 부드럽게
      for (let pass = 0; pass < 6; pass++) {
        const src = out.slice();
        for (let i = 1; i < this.n - 1; i++) out[i] = (src[i - 1] + src[i] * 2 + src[i + 1]) / 4;
      }
      return out;
    });
    [this.x, this.y, this.z] = raw as [Float64Array, Float64Array, Float64Array];
    for (let i = 1; i < cnt; i++) {
      if (!bridge[i]) continue;
      const last = this.bridges.at(-1);
      if (last && cum[i - 1] - last.to < 12) last.to = cum[i];
      else this.bridges.push({ from: cum[i - 1], to: cum[i] });
    }
    this.index();
  }
  private index() {
    this.empty.clear(); this.last.r = -1; this.last.x = NaN; this.wide.clear(); this.short.clear(); this.cell.cx = NaN;
    for (let i = 0; i < this.n; i++) {
      const k = this.key(this.x[i], this.z[i]);
      const cell = this.grid.get(k);
      if (cell) cell.push(i); else this.grid.set(k, [i]);
    }
    for (let i = 0; i < this.n; i++) {
      const cx = Math.floor(this.x[i] / HASH), cz = Math.floor(this.z[i] / HASH); let low = false;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of this.grid.get((cx + a + 4096) * 8192 + cz + b + 4096) ?? []) if (Math.abs(k - i) > 12 && this.y[k] - this.y[i] > 3.5 && Math.hypot(this.x[k] - this.x[i], this.z[k] - this.z[i]) < STEP) low = true;
      if (!low) continue;
      const last = this.unders.at(-1), from = Math.max(0, (i - 4) * STEP), to = Math.min(this.length, (i + 4) * STEP); if (last && from <= last.to) last.to = to; else this.unders.push({ from, to });
    }
  }
  /** from~to(m, 4의 배수)만 떼어 낸 노선. 거리는 from 에서 다시 0부터 센다 */
  cut(from: number, to: number) { return new Route([], [], { of: this, from, to }); }

  /** hold 는 폭이 바뀌면 안 되는 자리(터널). 다리는 스스로 안다 */
  setEdges(list: Edge[], hold: { from: number; to: number }[] = []) {
    const e = (this.edges = new Float32Array(this.n * 4)), P = (this.profile = new Profile(list, this.length, [...this.bridges, ...hold]));
    for (let i = 0; i < this.n; i++) e.set([-HALF, HALF + WALK, 7.5, 7.5], i * 4);
    for (const q of list) for (let i = Math.max(0, Math.ceil(q.from / STEP)); i < this.n && i * STEP < q.to; i++) e.set([q.l, q.r, q.flatL ?? 7.5, q.flatR ?? 7.5], i * 4);
    // 폭이 옮겨 가는 자리는 평평한 폭도 포장 끝을 따라간다
    for (const m of P.seams) if (m.b > m.a) for (let i = Math.max(0, Math.floor(m.a / STEP) - 1); i < this.n && (i - 2) * STEP < m.b; i++) { const q = P.at(i * STEP); e[i * 4 + 2] = Math.max(e[i * 4 + 2], SHELF - q.l); e[i * 4 + 3] = Math.max(e[i * 4 + 3], SHELF + q.r); }
  }
  /** 포장의 왼쪽 끝과 오른쪽 끝(m) */
  edge(s: number): [number, number] { if (!this.profile) return [-HALF, HALF + WALK]; const q = this.profile.at(this.base + clamp(s, 0, this.length)); return [q.l, q.r]; }
  /** 포장의 양 끝과 양쪽 줄. within 은 어느 토막의 단면인지(토막 끝에서 앞뒤를 가린다) */
  section(s: number, within = s): Section { return this.profile ? this.profile.at(this.base + s, this.base + within) : { l: -HALF, r: HALF + WALK, L: -1.5, R: 1.5 }; }
  /** 오가는 자전거 차로를 가르는 줄의 옆 거리. 앞뒤 토막과 다르면 30m(midOut 을 적었으면 그만큼)에 걸쳐 옮겨 가고, 이음매 15m 뒤에서 끝난다 */
  mid(s: number): number {
    const P = this.profile; if (!P) return 0; const u = this.base + s, i = P.index(u), own = P.pieces[i]?.mid ?? 0;
    for (const j of [i, i + 1]) { const q = P.pieces[j], p = P.pieces[j - 1]; if (!q || !p || (q.mid ?? 0) === (p.mid ?? 0)) continue; const all = p.midOut ?? 30, after = 15, t = (u - q.from - after + all) / all; if (t > 0 && t < 1) return lerp(p.mid ?? 0, q.mid ?? 0, smooth(t)); }
    return own;
  }
  /** 이음매에서 시작하거나 끝나는 옆 띠(from~to)의 옆 거리를 옮겨 가는 포장 끝에 맞춘다. 포장 끝에서 1m 안에 붙은 것은 나란히 따라가고, 더 먼 것은 포장에 먹히지 않게만 한다. 이음매를 지나 죽 이어지는 띠는 그대로 둔다 */
  hug(s: number, lat: number, from: number, to: number): number {
    const P = this.profile; if (!P) return lat; const u = this.base + s, j = [P.index(u), P.index(u) + 1].find((i) => { const m = P.seams[i]; return m && u > m.a && u < m.b; }); if (j === undefined) return lat;
    const m = P.seams[j]; from += this.base; to += this.base; if (from <= m.a && to >= m.b) return lat;
    const own = P.pieces[to >= m.b || (from + to) / 2 > m.s ? j : j - 1], e = lat < 0 ? -own.l : own.r, now = P.at(u), edge = lat < 0 ? -now.l : now.r, gap = Math.abs(lat) - e;
    return gap < -0.3 ? lat : Math.sign(lat) * (gap <= 1 ? edge + gap : Math.max(Math.abs(lat), edge + 0.1));
  }
  /** 폭이 있는 띠: 길 쪽 끝이 포장을 따라간다. 1m 가 안 되는 좁은 띠는 폭을 지킨 채 함께 옮긴다 */
  hugStrip(s: number, lat: [number, number], from: number, to: number): [number, number] {
    const [a, b] = lat; if (a < 0 && b > 0) return lat; const left = a + b < 0, near = left ? b : a, n = this.hug(s, near, from, to), far = left ? a : b, out = b - a < 1 ? far + n - near : left ? Math.min(far, n) : Math.max(far, n); return left ? [out, n] : [n, out];
  }
  /** 길바닥을 나눌 자리 */
  stops(a: number, b: number): number[] { return this.profile ? this.profile.stops(this.base + a, this.base + b).map((s) => s - this.base) : [a, b]; }
  /** 단면이 바뀌는 이음매(시험과 점검용) */
  get shape() { return this.profile; }
  /** 길과 같은 높이로 평평한 반폭 */
  flat(s: number, lateral: number) { if (!this.edges) return 7.5; const f = clamp(s / STEP, 0, this.n - 1.001), i = Math.floor(f), k = i * 4 + (lateral < 0 ? 2 : 3); return lerp(this.edges[k], this.edges[k + 4], f - i); }
  /** 포장 끝에서의 거리를 자전거 차로 끝(HALF)부터 잰 값으로 옮긴다: 풀과 시설을 포장 밖에 두는 데 쓴다 */
  beside(h: { s: number; d: number; lateral: number }) { const [l, r] = this.edge(h.s); return h.d - (h.lateral > 0 ? r : -l) + HALF; }

  private backs: Back[] = [];
  /** 고리마다 반대편 호를 만든다: 노선에서 갈라져 고리 가운데 원에 닿고, 다시 노선에 합쳐지는 매끈한 줄 */
  setRings(list: Ring[], reach = 7, lead = 0.8) {
    this.backs = list.map((q): Back => {
      const far = (s: number) => { const p = this.at(s); return Math.hypot(p.x - q.x, p.z - q.z); };
      let a = q.from, b = q.to; while (a > q.from - 40 && far(a) < q.r + reach) a -= 0.25; while (b < q.to + 40 && far(b) < q.r + reach) b += 0.25;
      const A = this.at(a), B = this.at(b), t0 = Math.atan2(A.z - q.z, A.x - q.x), t1 = Math.atan2(B.z - q.z, B.x - q.x), sweep = (t1 - t0 + Math.PI * 4) % (Math.PI * 2);
      const cut = Math.min(lead, sweep * 0.4), on = (t: number) => ({ x: q.x + Math.cos(t) * q.r, z: q.z + Math.sin(t) * q.r, tx: -Math.sin(t), tz: Math.cos(t) }), raw: { x: number; z: number }[] = [];
      const bend = (m: { x: number; z: number; tx: number; tz: number }, n: typeof m) => { const k = Math.hypot(n.x - m.x, n.z - m.z) * 1.1; for (let i = 0; i <= 40; i++) { const u = i / 40, v = u * u, w = v * u, h0 = 2 * w - 3 * v + 1, h1 = w - 2 * v + u, h2 = 3 * v - 2 * w, h3 = w - v; raw.push({ x: h0 * m.x + h1 * k * m.tx + h2 * n.x + h3 * k * n.tx, z: h0 * m.z + h1 * k * m.tz + h2 * n.z + h3 * k * n.tz }); } };
      bend(A, on(t0 + cut)); for (let i = 1; i < 60; i++) raw.push(on(t0 + cut + ((sweep - cut * 2) * i) / 60)); bend(on(t0 + sweep - cut), B);
      // 노선 거리와 줄의 길이가 달라도 갈라지고 합쳐지는 곳에서 빠르기가 튀지 않게 고르게 나눈다
      const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].z - raw[i - 1].z));
      const L = cum[cum.length - 1], n = Math.ceil((b - a) * 2), k = Math.min(1.9, (b - a) / L) - 1, p: Back['p'] = [];
      for (let i = 0, j = 1; i <= n; i++) { const u = i / n, d = L * (u + k * u * (1 - u) * (1 - 2 * u)); while (j < raw.length - 1 && cum[j] < d) j++; const t = clamp((d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1), 0, 1); p.push({ x: lerp(raw[j - 1].x, raw[j].x, t), z: lerp(raw[j - 1].z, raw[j].z, t) }); }
      return { a, b, p };
    });
  }
  /** 직각에 가깝게 꺾는 자리 [처음, 끝]. 고리처럼 가까이 보고 돈다. 줄의 꼴을 바꾸는 bends 와는 다르다 */
  corners: [number, number][] = [];
  /** 회전교차로 고리나 직각 모퉁이 위인지 */
  ringed(s: number) { return this.backs.some((q) => s > q.a && s < q.b) || this.corners.some(([a, b]) => s > a && s < b); }
  /** dir 방향으로 달리는 줄 위의 자리. 고리 밖에서는 offset 과 같다. 방향(tx, tz)과 옆 거리는 늘 정방향으로 센다 */
  way(s: number, lateral: number, dir: number): RoutePoint {
    const q = dir < 0 ? this.backs.find((e) => s > e.a && s < e.b) : undefined; if (!q) return this.offset(s, lateral);
    const f = ((s - q.a) / (q.b - q.a)) * (q.p.length - 1), i = Math.min(Math.floor(f), q.p.length - 2), t = f - i, m = q.p[i], n = q.p[i + 1], o = q.p[Math.max(0, i - 1)], e = q.p[Math.min(q.p.length - 1, i + 2)];
    const dx = lerp(n.x - o.x, e.x - m.x, t), dz = lerp(n.z - o.z, e.z - m.z, t), l = Math.hypot(dx, dz) || 1, tx = dx / l, tz = dz / l;
    return { x: lerp(m.x, n.x, t) - tz * lateral, y: this.at(s).y, z: lerp(m.z, n.z, t) + tx * lateral, tx, tz, bridge: false };
  }
  /** 거꾸로 달리는 자리에서 가장 가까운 곳. 고리에서는 반대편 호까지 함께 본다 */
  nearestBack(x: number, z: number, maxD = 200, near?: number): RouteHit | null {
    let hit = this.nearest(x, z, maxD, near);
    for (const q of this.backs) {
      if (Math.hypot(q.p[0].x - x, q.p[0].z - z) > q.b - q.a + 20) continue; // 고리가 크면 끝점이 첫 점에서 60m 넘게 떨어진다
      for (let i = 0; i < q.p.length - 1; i++) {
        const m = q.p[i], n = q.p[i + 1], dx = n.x - m.x, dz = n.z - m.z, l2 = dx * dx + dz * dz || 1, t = clamp(((x - m.x) * dx + (z - m.z) * dz) / l2, 0, 1), ex = x - m.x - dx * t, ez = z - m.z - dz * t, d = Math.hypot(ex, ez);
        if (d < 6 && (!hit || d < hit.d - 1e-6)) { const s = q.a + ((i + t) / (q.p.length - 1)) * (q.b - q.a); hit = { s, d, lateral: (-ex * dz + ez * dx) / Math.sqrt(l2), y: this.at(s).y, bridge: false, back: true }; }
      }
    }
    return hit;
  }

  private key(x: number, z: number) { return (Math.floor(x / HASH) + 4096) * 8192 + Math.floor(z / HASH) + 4096; }

  /** 곡선으로 이을 범위 */
  bends: [number, number][] = [];
  bent(s: number) { return this.bends.some(([a, b]) => s > a && s < b); }
  isBridge(s: number) { const B = this.bridges; for (let i = 0; i < B.length; i++) if (s >= B[i].from && s <= B[i].to) return true; return false; }

  at(s: number): RoutePoint {
    const f = clamp(s / STEP, 0, this.n - 1.0001);
    const i = Math.floor(f), t = f - i;
    const a = Math.max(i - 1, 0), b = Math.min(i + 2, this.n - 1);
    const dx = lerp(this.x[i + 1] - this.x[a], this.x[b] - this.x[i], t);
    const dz = lerp(this.z[i + 1] - this.z[a], this.z[b] - this.z[i], t);
    const l = Math.hypot(dx, dz) || 1;
    // 급하게 꺾인 자리(bends)는 점 사이를 곧은 선 대신 곡선으로 잇는다. 곧은 선과의 차이는 가장 큰 곳이 0.2m 쯤이다
    const bend = this.bent(s), c = (p: Float64Array) => { if (!bend) return lerp(p[i], p[i + 1], t); const u = (p[i + 1] - p[a]) / (i - a + 1), v = (p[b] - p[i]) / (b - i), t2 = t * t, t3 = t2 * t; return p[i] * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + p[i + 1] * (3 * t2 - 2 * t3) + v * (t3 - t2); };
    return { x: c(this.x as Float64Array), y: lerp(this.y[i], this.y[i + 1], t), z: c(this.z as Float64Array), tx: dx / l, tz: dz / l, bridge: this.isBridge(s) };
  }

  /** 진행 방향 오른쪽이 +lateral */
  offset(s: number, lateral: number) {
    const p = this.at(s);
    return { ...p, x: p.x - p.tz * lateral, z: p.z + p.tx * lateral };
  }

  nearest(x: number, z: number, maxD = 200, near?: number): RouteHit | null {
    const hit = this.closest(x, z, maxD); if (!hit || !this.unders.length) return hit;
    if (near !== undefined) near -= this.base;
    // 위아래로 겹친 자리. near(지금 있는 자리의 전체 노선 거리)를 주면 그 토막에 머물고, 주지 않으면 줄까지 더 가까운 쪽을 고른다
    for (const u of this.unders) {
      if (near !== undefined) { if (Math.abs(hit.s - near) > 24 && (hit.s > u.from && hit.s < u.to || near > u.from && near < u.to)) { const own = this.within(x, z, near - 20, near + 20, 6); if (own) return own; } }
      else if (hit.s < u.from || hit.s > u.to) { const low = this.within(x, z, u.from, u.to, hit.d); if (low) return low; }
    }
    return hit;
  }
  /** 가장 긴 마디. 한 마디에서 e 만큼 떨어졌으면 k 마디 뒤에서도 e - (k + 1) × 이 길이보다 가까울 수 없다 */
  private longest = 0;
  /** from~to 토막에서 가장 가까운 자리. most 보다 멀면 null. 더 가까울 수 없는 마디는 건너뛰며, 답은 다 훑은 것과 같다 */
  within(x: number, z: number, from: number, to: number, most = Infinity): RouteHit | null {
    if (!this.longest) { for (let i = 0; i < this.n - 1; i++) this.longest = Math.max(this.longest, Math.hypot(this.x[i + 1] - this.x[i], this.z[i + 1] - this.z[i])); this.longest += 1e-3; }
    let hit: RouteHit | null = null, best = most; const end = Math.min(this.n - 1, Math.ceil(to / STEP));
    for (let i = Math.max(0, Math.floor(from / STEP)); i < end;) {
      const ax = this.x[i], az = this.z[i], dx = this.x[i + 1] - ax, dz = this.z[i + 1] - az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez);
      if (d < best) { best = d; hit = { s: (i + t) * STEP, d, lateral: (-ex * dz + ez * dx) / Math.sqrt(l2), y: lerp(this.y[i], this.y[i + 1], t), bridge: false }; i++; } else i += Math.max(1, Math.floor((d - best) / this.longest));
    }
    if (hit) hit.bridge = this.isBridge(hit.s); return hit;
  }
  /** 칸마다 점이 처음 나오는 고리. 노선에서 먼 자리는 빈 칸을 다시 돌지 않는다. 음수면 -r-1 고리까지 비었다 */
  private readonly empty = new Map<number, number>();
  private firstRing(cx: number, cz: number, rMax: number) {
    const key = (cx + 4096) * 8192 + cz + 4096, was = this.empty.get(key); if (was !== undefined && (was >= 0 || -was - 1 >= rMax)) return was;
    for (let r = was === undefined ? 0 : -was; r <= rMax; r++) for (let i = -r; i <= r; i++) for (let j = -r, step = i === -r || i === r || r === 0 ? 1 : 2 * r; j <= r; j += step) if (this.grid.has((cx + i + 4096) * 8192 + cz + j + 4096)) { this.empty.set(key, r); return r; }
    this.empty.set(key, -rMax - 1); return -rMax - 1;
  }
  /** 바로 앞에 물은 자리: 땅 높이 하나를 재며 같은 자리를 여러 번 묻는다. r 은 그때 다 돌아본 고리 수(모자라면 -1) */
  private readonly last = { x: NaN, z: NaN, i: -1, r: -1 };
  /** 고리를 넓혀 가며 찾은 가장 가까운 점의 번호. 목록을 만들 때와 찾는 범위 끝에서만 쓴다 */
  private search(x: number, z: number, maxD: number): number {
    let best = Infinity, bi = -1;
    const cx = Math.floor(x / HASH), cz = Math.floor(z / HASH), rMax = Math.ceil(maxD / HASH), last = this.last, same = last.x === x && last.z === z && last.r >= 0 && rMax >= last.r;
    if (same) bi = last.i;
    else { last.x = x; last.z = z; last.r = -1; }
    const start = same ? 0 : this.firstRing(cx, cz, rMax); if (start < 0 || start > rMax) return -1;
    if (!same) for (let r = start; r <= rMax; r++) {
      if (best < ((r - 1) * HASH) ** 2) { last.i = bi; last.r = r - 1; break; }
      // 고리의 칸만 돈다. 칸까지의 거리가 이미 찾은 점보다 멀면 볼 것이 없다
      for (let i = -r; i <= r; i++) for (let j = -r, step = i === -r || i === r || r === 0 ? 1 : 2 * r; j <= r; j += step) {
        const u = i < 0 ? x - (cx + i + 1) * HASH : i > 0 ? (cx + i) * HASH - x : 0, v = j < 0 ? z - (cz + j + 1) * HASH : j > 0 ? (cz + j) * HASH - z : 0;
        if (u * u + v * v >= best) continue;
        const cell = this.grid.get((cx + i + 4096) * 8192 + cz + j + 4096);
        if (cell) for (const k of cell) {
          const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2;
          if (d < best) { best = d; bi = k; }
        }
      }
    }
    return bi;
  }

  /** 칸마다 '이 칸 어디에서 물어도 가장 가까울 수 있는 점'만 추려 둔 목록(번호 차례). 넓은 칸(40m)에서 먼저 추리고 작은 칸(10m)에서 다시 추린다.
   *  조각 하나를 짓는 동안 수백만 번 묻는다. 답은 모든 점을 훑은 것과 비트까지 같다 */
  private readonly wide = new Map<number, number[]>();
  private readonly short = new Map<number, number[]>();
  private readonly cell: { cx: number; cz: number; list: number[] } = { cx: NaN, cz: NaN, list: [] };
  private shortlist(cx: number, cz: number): number[] {
    const X = this.x, Z = this.z, x0 = cx * HASH, z0 = cz * HASH, mx = x0 + HASH / 2, mz = z0 + HASH / 2, c = this.search(mx, mz, 1e6), D = Math.hypot(X[c] - mx, Z[c] - mz) + HASH * 1.42, all: number[] = [];
    for (let i = Math.floor((mx - D) / HASH); i <= Math.floor((mx + D) / HASH); i++) for (let j = Math.floor((mz - D) / HASH); j <= Math.floor((mz + D) / HASH); j++) { const g = this.grid.get((i + 4096) * 8192 + j + 4096); if (g) for (const k of g) all.push(k); }
    return this.trim(all, x0, z0, HASH).sort((a, b) => a - b);
  }
  /** 칸 가운데에서 가장 가까운 점 c 보다 네 모서리에서 모두 먼 점은 칸 안 어디에서도 c 보다 멀다 */
  private trim(all: number[], x0: number, z0: number, size: number): number[] {
    const X = this.x, Z = this.z, x1 = x0 + size, z1 = z0 + size, e = 1e-3, out: number[] = []; let best = Infinity, c = 0;
    for (let m = 0; m < all.length; m++) { const a = X[all[m]] - x0 - size / 2, b = Z[all[m]] - z0 - size / 2, d = a * a + b * b; if (d < best) { best = d; c = all[m]; } }
    const A = (X[c] - x0) ** 2 + e, B = (X[c] - x1) ** 2 + e, C = (Z[c] - z0) ** 2, D = (Z[c] - z1) ** 2;
    for (let m = 0; m < all.length; m++) { const k = all[m], p = X[k] - x0, q = X[k] - x1, r = Z[k] - z0, t = Z[k] - z1, P = p * p, Q = q * q, R = r * r, T = t * t; if (k === c || P + R < A + C || Q + R < B + C || P + T < A + D || Q + T < B + D) out.push(k); }
    return out;
  }
  private around(x: number, z: number, maxD: number): number[] | null {
    const c = this.cell, cx = Math.floor(x / 10), cz = Math.floor(z / 10); if (c.cx === cx && c.cz === cz) return c.list;
    const key = (cx + 16384) * 32768 + cz + 16384; let list = this.short.get(key);
    if (!list) {
      const bx = Math.floor(x / HASH), bz = Math.floor(z / HASH), k = (bx + 4096) * 8192 + bz + 4096, far = Math.ceil(maxD / HASH); list = this.wide.get(k);
      if (!list) { const r = this.firstRing(bx, bz, far); if (r < 0 || r > far) return null; this.wide.set(k, (list = this.shortlist(bx, bz))); }
      if (list.length > 4) list = this.trim(list, cx * 10, cz * 10, 10);
      if (this.short.size > 80000) this.short.clear(); this.short.set(key, list);
    }
    c.cx = cx; c.cz = cz; return (c.list = list);
  }
  private closest(x: number, z: number, maxD: number): RouteHit | null {
    const list = this.around(x, z, maxD); if (!list) return null;
    const X = this.x, Y = this.y, Z = this.z; let best = Infinity, bi = -1;
    for (let m = 0; m < list.length; m++) { const k = list[m], a = X[k] - x, b = Z[k] - z, d = a * a + b * b; if (d < best) { best = d; bi = k; } }
    // 가장 가까운 점이 찾을 고리 밖에 있으면 고리 안에서만 다시 찾는다
    if (best > maxD * maxD) { const r = Math.ceil(maxD / HASH), far = (p: number, q: number) => Math.abs(Math.floor(p / HASH) - Math.floor(q / HASH)) > r; if (far(X[bi], x) || far(Z[bi], z)) bi = this.search(x, z, maxD); }
    if (bi < 0) return null;
    // 점의 앞뒤 두 토막. 어느 쪽인지는 제곱으로 가리고, 거의 같을 때만 둘 다 정확히 잰다
    let t1 = 0, x1 = 0, z1 = 0, l1 = 1, u1 = 0, v1 = 0, e1 = Infinity, t2 = 0, x2 = 0, z2 = 0, l2 = 1, u2 = 0, v2 = 0, e2 = Infinity;
    if (bi > 0) { const px = x - X[bi - 1], pz = z - Z[bi - 1]; u1 = X[bi] - X[bi - 1]; v1 = Z[bi] - Z[bi - 1]; l1 = u1 * u1 + v1 * v1 || 1; t1 = clamp((px * u1 + pz * v1) / l1, 0, 1); x1 = px - u1 * t1; z1 = pz - v1 * t1; e1 = x1 * x1 + z1 * z1; }
    if (bi < this.n - 1) { const px = x - X[bi], pz = z - Z[bi]; u2 = X[bi + 1] - X[bi]; v2 = Z[bi + 1] - Z[bi]; l2 = u2 * u2 + v2 * v2 || 1; t2 = clamp((px * u2 + pz * v2) / l2, 0, 1); x2 = px - u2 * t2; z2 = pz - v2 * t2; e2 = x2 * x2 + z2 * z2; }
    const least = Math.min(e1, e2); if (!(least <= maxD * maxD * (1 + 1e-9))) return null;
    let first = e1 <= e2, d: number; if (Math.abs(e1 - e2) <= least * 1e-9) { const a = Math.hypot(x1, z1), b = Math.hypot(x2, z2); first = !(b < a); d = first ? a : b; } else d = first ? Math.hypot(x1, z1) : Math.hypot(x2, z2);
    if (d > maxD) return null;
    if (first) { const i = bi - 1, s = (i + t1) * STEP; return { s, d, lateral: (-x1 * v1 + z1 * u1) / Math.sqrt(l1), y: lerp(Y[i], Y[bi], t1), bridge: this.isBridge(s) }; }
    const s = (bi + t2) * STEP; return { s, d, lateral: (-x2 * v2 + z2 * u2) / Math.sqrt(l2), y: lerp(Y[bi], Y[bi + 1], t2), bridge: this.isBridge(s) };
  }
}
