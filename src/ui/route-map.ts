import { getFile } from '../core/at';
import { COMING, ROUTES, type RouteInfo } from '../routes/routes';
import { KOREA } from './korea-outline';

/** 지도에서 누를 수 있는 자리. s 는 노선 거리(m) */
export interface Spot { name: string; s: number; cert?: boolean }
/** 노선의 중심선. xy 는 routes.ts 의 노선도 선과 같은 좌표(km), s 는 점마다의 노선 거리(m) */
export interface Track { xy: Float64Array; s: Float64Array; length: number }

const KX = 111.32 * Math.cos((37 * Math.PI) / 180), KY = 110.99;
export const mapPoint = (lat: number, lon: number): [number, number] => [(lon - 126.6) * KX, (lat - 37) * KY];

const tracks = new Map<string, Promise<Track>>();
/** 달릴 때 쓰는 노선 자료를 그대로 읽는다. 브라우저가 들고 있어 달리기를 시작할 때 다시 받지 않는다 */
export function loadTrack(section: string) {
  let t = tracks.get(section);
  if (!t) {
    t = getFile(`${import.meta.env.BASE_URL}data/${section}/route.json`).then(async (r) => {
      if (!r.ok) throw new Error(`노선 자료를 받지 못했습니다 (${section}, ${r.status})`);
      const { p, origin: [lat, lon] } = (await r.json()) as { p: number[]; origin: [number, number] }, n = p.length / 3, xy = new Float64Array(n * 2), s = new Float64Array(n), k = 111320 * Math.cos((lat * Math.PI) / 180);
      for (let i = 0; i < n; i++) {
        [xy[i * 2], xy[i * 2 + 1]] = mapPoint(lat - p[i * 3 + 2] / 110988, lon + p[i * 3] / k);
        if (i) s[i] = s[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 2] - p[i * 3 - 1]);
      }
      return { xy, s, length: s[n - 1] };
    });
    t.catch(() => tracks.delete(section)); tracks.set(section, t);
  }
  return t;
}
/** 점에서 가장 가까운 선 위의 자리. until 뒤는 보지 않는다 */
export function nearestOn(t: Track, x: number, y: number, until = Infinity) {
  let d = Infinity, s = 0;
  for (let i = 1; i < t.s.length && t.s[i - 1] < until; i++) {
    const ax = t.xy[i * 2 - 2], ay = t.xy[i * 2 - 1], bx = t.xy[i * 2] - ax, by = t.xy[i * 2 + 1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), e = Math.hypot(ax + bx * u - x, ay + by * u - y);
    if (e < d) { d = e; s = Math.min(until, t.s[i - 1] + (t.s[i] - t.s[i - 1]) * u); }
  }
  return { d, s };
}
export function pointAt(t: Track, s: number): [number, number] {
  let a = 0, b = t.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.s[m] <= s) a = m; else b = m; }
  const u = Math.max(0, Math.min(1, (s - t.s[a]) / (t.s[b] - t.s[a] || 1))); return [t.xy[a * 2] + (t.xy[b * 2] - t.xy[a * 2]) * u, t.xy[a * 2 + 1] + (t.xy[b * 2 + 1] - t.xy[a * 2 + 1]) * u];
}

/** 가까운 지점의 이름으로 자리를 말한다 */
export function whereabouts(spots: Spot[], s: number) {
  const q = spots.reduce<Spot | null>((a, b) => (!a || Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), null); if (!q) return '고른 자리';
  const d = (s - q.s) / 1000; return Math.abs(d) < 0.95 ? `${q.name} 부근` : d > 0 ? `${q.name}에서 ${d.toFixed(1)}km 지난 곳` : `${q.name} ${(-d).toFixed(1)}km 앞`;
}

export interface MapEvents { route(id: string): void; whole(): void; start(s: number, spot?: Spot): void }
interface View { k: number; x: number; y: number }
interface Box { x: number; y: number; w: number; h: number }
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** 가장 크게 볼 때의 배율(px/km). 100m 떨어진 두 지점(하굿둑)도 손가락으로 가려 누를 수 있다 */
export const CLOSEST = 250;
const NS = 'http://www.w3.org/2000/svg';
const mk = (tag: string, a: Record<string, string | number> = {}, text = '') => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, String(a[k])); if (text) e.textContent = text; return e; };
const trace = (l: ArrayLike<number>, close = false) => { let d = ''; for (let i = 0; i < l.length; i += 2) d += `${i ? 'L' : 'M'}${l[i].toFixed(3)} ${(-l[i + 1]).toFixed(3)}`; return close ? `${d}Z` : d; };
const el = (tag: string, cls: string, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** 전체 지도에서 노선 이름이 놓이는 자리: 노선 가운데에서 옆으로, 아래로 몇 px, 맞춤. 짧은 노선은 선보다 이름을 누르기 쉽다 */
const NAMES: Record<string, [number, number, 'start' | 'end']> = { ara: [-42, -28, 'end'], hangang: [-58, 24, 'end'], bukhangang: [40, -26, 'start'], namhangang: [50, 0, 'start'], saejae: [46, 0, 'start'], 'nakdong-hagudduk': [30, 32, 'start'] };
const short = (r: RouteInfo) => r.name.replace(/ 자전거길.*| \(.*/, '');
const len = (l: number[]) => { let a = 0; for (let i = 2; i < l.length; i += 2) a += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return a; };
/** 이은 선에서 길이의 몫 f 에 있는 점까지 자른 앞쪽 */
function upTo(l: number[], f: number) { let left = len(l) * f; for (let i = 2; i < l.length; i += 2) { const d = Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); if (d >= left) { const u = left / (d || 1); return [...l.slice(0, i), l[i - 2] + (l[i] - l[i - 2]) * u, l[i - 1] + (l[i + 1] - l[i - 1]) * u]; } left -= d; } return l; }

/** 시작 화면의 지도. 한반도 전체에서 노선을 고르고, 확대한 노선에서 출발할 자리를 고른다.
 *  손가락과 마우스로만 쓰는 지도라 화면 읽기에서는 뺀다. 같은 것을 노선 목록과 출발 지점 목록에서 키보드로 고를 수 있다 */
export class RouteMap {
  private readonly svg = mk('svg', { 'aria-hidden': 'true' });
  /** 지도를 그리는 칸. 휴대전화에서는 제목과 안내 글의 자리를 뺀 가운데만 쓴다(menu.css) */
  private readonly pane = el('div', 'm-view');
  private readonly world = mk('g');
  private readonly routes = mk('g');
  private readonly marks = mk('g');
  private readonly ghost = mk('circle', { r: 7, class: 'ghost', visibility: 'hidden' });
  private readonly whole = el('button', 'm-whole', '한반도 전체') as HTMLButtonElement;
  private readonly more = el('button', '', '+') as HTMLButtonElement;
  private readonly less = el('button', '', '−') as HTMLButtonElement;
  private readonly hint = el('p', 'm-hint');
  private readonly pen = document.createElement('canvas').getContext('2d')!;
  private size = { w: 0, h: 0 };
  private view: View = { k: 1, x: 0, y: 0 };
  private route: RouteInfo | null = null;
  private track: Track | null = null;
  private spots: Spot[] = [];
  private at: { s: number; name: string } | null = null;
  private moving = 0;
  /** 끌거나 키운 화면. null 이면 노선(또는 한반도)에 꼭 맞춘다 */
  private free = false;
  private dragged = false;
  /** 손가락이 닿은 자리. 브라우저는 click 의 자리를 곁에 있는 누를 만한 것으로 당겨, 붙어 있는 두 점을 가리지 못한다 */
  private down: { clientX: number; clientY: number; pointerType: string } | null = null;
  private queued = 0;
  /** 제목과 안내 글이 지도 밖에 있다(휴대전화). 이때는 이름을 제 점 곁에만 적고, 모자라면 숨겼다가 확대하면 보인다 */
  private strips = false;

  constructor(private readonly box: HTMLElement, private readonly ev: MapEvents) {
    this.world.append(mk('path', { d: KOREA.map((l) => trace(l, true)).join(''), class: 'land' }), this.routes);
    this.svg.append(this.world, this.marks, this.ghost); this.whole.type = 'button'; this.whole.addEventListener('click', () => ev.whole());
    const by = el('p', 'm-by', '자전거길 © OpenStreetMap 기여자, 윤곽 Natural Earth');
    const zoom = el('div', 'm-zoom'); zoom.append(this.more, this.less); this.more.type = this.less.type = 'button'; this.more.setAttribute('aria-label', '지도 크게'); this.less.setAttribute('aria-label', '지도 작게');
    this.more.addEventListener('click', () => this.nudge(2.2)); this.less.addEventListener('click', () => this.nudge(1 / 2.2));
    this.crowd.hidden = true; this.pane.append(this.svg, this.crowd); box.append(this.pane, this.whole, zoom, this.hint, by); this.gestures();
    this.svg.addEventListener('click', (e) => this.press(e as PointerEvent));
    this.svg.addEventListener('pointermove', (e) => this.hover(e as PointerEvent)); this.svg.addEventListener('pointerleave', () => this.ghost.setAttribute('visibility', 'hidden'));
    new ResizeObserver(() => { const w = this.pane.clientWidth, h = this.pane.clientHeight; this.strips = h < box.clientHeight; if (!w || !h || (w === this.size.w && h === this.size.h)) return; const was = this.size, v = this.view; this.size = { w, h }; this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); if (this.free && !this.moving) this.look({ k: v.k, x: v.x + (w - was.w) / 2, y: v.y + (h - was.h) / 2 }); else this.go(false); }).observe(this.pane);
    void document.fonts?.ready.then(() => { if (!this.moving) this.label(); });
  }

  /** 노선 id 마다 지금 달리는 사람 수. 없는 노선은 0명이거나 알 수 없는 것이다 */
  private live: Record<string, number> = {};
  private readonly crowd = el('p', 'm-people');
  people(by: Record<string, number>) { if (JSON.stringify(by) === JSON.stringify(this.live)) return; this.live = by; this.count(); if (!this.moving) this.label(); }
  /** 고른 노선의 사람 수. 지점 이름은 이 글을 비켜 놓인다 */
  private count() { const n = this.route ? this.live[this.route.id] ?? 0 : 0; this.crowd.hidden = !n; this.crowd.textContent = n ? `지금 ${n}명 달리는 중` : ''; }

  /** 노선 하나로 확대한다. null 이면 한반도 전체 */
  show(r: RouteInfo | null) {
    const same = this.route?.id === r?.id; this.route = r; if (!same) { this.track = null; this.spots = []; this.at = null; this.free = false; }
    this.whole.hidden = !r; this.box.classList.toggle('zoomed', !!r); this.count();
    this.hint.textContent = !r ? '달릴 길을 누르세요. 점선은 아직 만드는 중입니다.' : r.section ? '출발할 자리를 누르세요. 빨간 점은 인증센터입니다.' : '이 길은 아직 만드는 중입니다.';
    this.lines(); if (!same || !this.moving) this.go(!same);
  }
  /** 노선 자료가 오면 정확한 선과 지점을 건다 */
  detail(track: Track | null, spots: Spot[]) { if (track) this.track = track; this.spots = spots; this.lines(); if (!this.moving) this.label(); }
  select(s: number, name: string) {
    this.at = { s, name }; if (this.moving || !this.size.w) return;
    const [x, y] = this.place(s), { w, h } = this.size, out = this.free && (x < 24 || y < (this.strips ? 24 : 70) || x > w - 24 || y > h - (this.strips ? 24 : 60)); // 목록에서 고른 곳이 화면 밖이면 가운데로 옮긴다
    if (out) this.look({ ...this.view, x: this.view.x + w / 2 - x, y: this.view.y + h / 2 - y }); else this.label();
  }

  /** 달릴 수 있는 마지막 거리(m) */
  private get until() { return this.route?.ready ? this.route.ready * 1000 : Infinity; }
  private lines() {
    const out: Node[] = [mk('path', { d: trace(COMING.line), class: 'line soon' })];
    for (const r of ROUTES) {
      const on = r === this.route, g = mk('g', { class: on ? 'on' : '', 'data-line': r.id });
      if (on && this.track) {
        const { xy, s } = this.track, end = s.findIndex((v) => v >= this.until), i = end < 0 ? s.length : end + 1;
        if (i < s.length) g.append(mk('path', { d: trace(xy.subarray((i - 1) * 2)), class: 'line soon' })); g.append(mk('path', { d: trace(xy.subarray(0, i * 2)), class: 'line' }));
      } else { if (r.ready) g.append(mk('path', { d: trace(r.line), class: 'line soon' })); g.append(mk('path', { d: trace(r.ready ? upTo(r.line, r.ready / r.km) : r.line), class: r.section ? 'line' : 'line soon' })); }
      if (on) out.push(g); else out.splice(1, 0, g); // 고른 노선을 맨 위에 그린다
    }
    this.routes.replaceChildren(...out);
  }

  // --- 보는 자리 ---
  private aim(): View {
    const { w, h } = this.size, l = this.route ? this.route.line : KOREA[0], X = [...l].filter((_, i) => i % 2 === 0), Y = [...l].filter((_, i) => i % 2);
    let [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; if (!this.route) y0 = -422; // 제주까지
    const s = this.strips, top = s ? (this.route ? 30 : 8) : this.route ? 86 : 26, side = this.route ? Math.min(90, w * 0.14) : 12, low = s ? (this.route ? 30 : 8) : this.route ? 72 : 40, k = Math.min(80, (w - side * 2) / (x1 - x0), (h - top - low) / (y1 - y0));
    return { k, x: w / 2 - ((x0 + x1) / 2) * k, y: (top + h - low) / 2 + ((y0 + y1) / 2) * k };
  }
  /** 아주 가까이에서는 1:10m 해안선이 실제와 1km 넘게 어긋나 물을 그리지 않는다 */
  private set(v: View) { this.box.classList.toggle('close', v.k > 40); this.view = v; this.more.disabled = v.k > CLOSEST * 0.99; this.less.disabled = !this.free; this.world.setAttribute('transform', `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${v.k.toFixed(5)})`); }
  private go(ease: boolean) {
    cancelAnimationFrame(this.moving); this.moving = 0; if (!this.size.w) return;
    const to = this.aim(), from = this.view; this.ghost.setAttribute('visibility', 'hidden');
    if (!ease || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.set(to); this.label(); return; }
    this.marks.replaceChildren(); const t0 = performance.now(), { w, h } = this.size, mid = (v: View) => [(w / 2 - v.x) / v.k, (h / 2 - v.y) / v.k], a = mid(from), b = mid(to);
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / 420), u = t * t * (3 - 2 * t), k = from.k * (to.k / from.k) ** u, q = to.k === from.k ? u : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k); // 배율에 맞춰 옮겨 가는 곳이 화면 안에 머문다
      this.set({ k, x: w / 2 - (a[0] + (b[0] - a[0]) * q) * k, y: h / 2 - (a[1] + (b[1] - a[1]) * q) * k });
      if (t < 1) this.moving = requestAnimationFrame(step); else { this.moving = 0; this.set(to); this.label(); }
    };
    this.moving = requestAnimationFrame(step);
  }
  /** 키우거나 옮긴 화면을 건다. 꼭 맞춘 화면보다 작아지지 않고, 그 테두리 밖으로 나가지 않는다 */
  private look(v: View) {
    const fit = this.aim(), { w, h } = this.size, k = Math.min(CLOSEST, v.k); if (k <= fit.k * 1.001) { this.free = false; this.set(fit); this.label(); return; }
    const hold = (a: number, f: number, size: number) => { const m = size / 2, c = (m - a) / k, lo = (0 - f) / fit.k, hi = (size - f) / fit.k; return m - Math.max(lo, Math.min(hi, c)) * k; }; // 화면 가운데가 맞춘 화면 안에 머문다
    this.free = true; this.set({ k, x: hold(v.x, fit.x, w), y: hold(v.y, fit.y, h) }); this.ghost.setAttribute('visibility', 'hidden');
    if (!this.queued) this.queued = requestAnimationFrame(() => { this.queued = 0; if (!this.moving) this.label(); });
  }
  /** 화면의 한 점(px)을 붙잡고 배율을 f 배로 */
  private zoomAt(px: number, py: number, f: number, dx = 0, dy = 0) { const v = this.view, k = Math.min(CLOSEST, Math.max(this.aim().k, v.k * f)), q = k / v.k; this.look({ k, x: px - (px - v.x) * q + dx, y: py - (py - v.y) * q + dy }); }
  /** 단추: 고른 자리를 가운데로 데려오며 키운다 */
  private nudge(f: number) {
    if (this.moving || !this.size.w) return; const { w, h } = this.size, p = this.at && this.route ? this.place(this.at.s) : [w / 2, h / 2];
    if (f > 1) this.zoomAt(p[0], p[1], f, w / 2 - p[0], h / 2 - p[1]); else this.zoomAt(w / 2, h / 2, f);
  }
  /** 컴퓨터는 휠과 끌기, 휴대폰은 두 손가락. 한 손가락으로 밀면 페이지가 넘어간다 */
  private gestures() {
    const s = this.svg, spot = (e: { clientX: number; clientY: number }) => { const r = s.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
    s.addEventListener('wheel', (ev) => {
      const e = ev as WheelEvent, page = this.box.closest('#home')!; if (this.moving || (!e.ctrlKey && page.scrollHeight > page.clientHeight + 1)) return; // 화면이 좁아 페이지가 넘어가는 꼴이면 휠은 페이지 것이다
      e.preventDefault(); const [x, y] = spot(e); this.zoomAt(x, y, Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? 0.01 : 0.0022)));
    }, { passive: false });
    let from: { x: number; y: number; v: View } | null = null;
    s.addEventListener('pointerdown', (ev) => { const e = ev as PointerEvent; this.dragged = false; this.down = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }; if (e.pointerType !== 'touch' && e.button === 0 && !this.moving) from = { x: e.clientX, y: e.clientY, v: this.view }; });
    addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!this.dragged && Math.hypot(dx, dy) < 5) return; this.dragged = true; if (this.free) { s.classList.add('drag'); this.look({ ...from.v, x: from.v.x + dx, y: from.v.y + dy }); } });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { from = null; s.classList.remove('drag'); });
    let two: { x: number; y: number; d: number } | null = null; const pair = (t: TouchList) => { const [ax, ay] = spot(t[0]), [bx, by] = spot(t[1]); return { x: (ax + bx) / 2, y: (ay + by) / 2, d: Math.hypot(ax - bx, ay - by) }; };
    s.addEventListener('touchstart', (ev) => { const e = ev as TouchEvent; if (e.touches.length === 2 && !this.moving) { e.preventDefault(); two = pair(e.touches); this.dragged = true; } }, { passive: false });
    s.addEventListener('touchmove', (ev) => { const e = ev as TouchEvent; if (!two || e.touches.length !== 2) return; e.preventDefault(); const q = pair(e.touches); this.zoomAt(two.x, two.y, q.d / two.d, q.x - two.x, q.y - two.y); two = q; }, { passive: false });
    for (const k of ['touchend', 'touchcancel']) s.addEventListener(k, () => { two = null; });
  }
  private px(x: number, y: number): [number, number] { return [x * this.view.k + this.view.x, -y * this.view.k + this.view.y]; }

  // --- 이름과 점 ---
  private label() { if (!this.size.w) return; this.marks.replaceChildren(...(this.route ? this.spotMarks() : this.routeNames())); }
  private width(t: string, font: string) { this.pen.font = `${font} "IBM Plex Sans KR", sans-serif`; return this.pen.measureText(t).width; }
  private routeNames() {
    const rows: { x: number; y: number; tx: number; ty: number; w: number; side: 'start' | 'end'; id: string; name: string; sub: string; live: string }[] = [], put = (id: string, name: string, sub: string, l: number[], [dx, dy, side]: [number, number, 'start' | 'end']) => {
      const half = upTo(l, 0.5), [x, y] = this.px(half[half.length - 2], half[half.length - 1]), n = this.live[id], live = n ? `${n}명${this.strips ? '' : ' 달리는 중'}` : '', w = Math.max(this.width(name, '700 17px'), this.width(sub, '500 13px') + (live ? 8 + this.width(live, '700 13px') : 0));
      const tx = Math.max(side === 'end' ? w + 10 : 8, Math.min(this.size.w - (side === 'end' ? 8 : w + 10), x + dx)); rows.push({ x, y, tx, ty: y + dy, w, side, id, name, sub, live });
    };
    put('', COMING.name, '만드는 중', COMING.line, [44, 0, 'start']);
    for (const r of ROUTES) put(r.id, short(r), `${r.ready ?? r.km}km`, r.line, NAMES[r.id] ?? [44, 0, 'start']);
    // 같은 쪽의 이름은 위아래로 벌려 겹치지 않게 한다. 가장 가까운 두 이름부터 반씩 민다
    for (let n = 0; n < 40; n++) for (const side of ['start', 'end']) { const l = rows.filter((q) => q.side === side).sort((a, b) => a.ty - b.ty); for (let i = 1; i < l.length; i++) { const lack = (this.strips ? 46 : 49) - (l[i].ty - l[i - 1].ty); if (lack > 0) { l[i].ty += lack / 2; l[i - 1].ty -= lack / 2; } } }
    if (this.strips) for (const side of ['start', 'end']) { const l = rows.filter((q) => q.side === side).sort((a, b) => a.ty - b.ty); let y = this.size.h - 25; for (const q of l.slice().reverse()) { q.ty = Math.min(q.ty, y); y = q.ty - 46; } y = 25; for (const q of l) { q.ty = Math.max(q.ty, y); y = q.ty + 46; } } // 아래위로 넘치면 안으로 당긴다
    return rows.filter(({ x, y }) => x > 0 && y > 0 && x < this.size.w && y < this.size.h).map(({ x, y, tx, ty, w, side, id, name, sub, live }) => {
      const s = side === 'end' ? -1 : 1, g = mk('g', { class: `name${id ? '' : ' soon'}`, ...(id ? { 'data-id': id } : {}) });
      const low = mk('text', { x: tx, y: ty + 16, 'text-anchor': side, class: 'sub' }, sub); if (live) low.append(mk('tspan', { dx: 8, class: 'live' }, live));
      g.append(mk('path', { d: `M${x} ${y}L${tx - s * 5} ${ty}`, class: 'lead' }), mk('rect', { x: s > 0 ? tx - 6 : tx - w - 6, y: ty - 22, width: w + 12, height: 44, rx: 6 }), mk('text', { x: tx, y: ty - 1, 'text-anchor': side }, name), low); return g;
    });
  }
  private place(s: number): [number, number] { const r = this.route!, half = this.track ? pointAt(this.track, s) : upTo(r.line, Math.min(1, s / (r.km * 1000))).slice(-2) as [number, number]; return this.px(half[0], half[1]); }
  /** 점은 모두 그리고, 이름은 고른 곳, 양 끝, 인증센터, 나머지 차례로 서로 겹치지 않는 것만 적는다 */
  private spotMarks() {
    const out: Node[] = [], text: Node[] = [], home = this.pane.getBoundingClientRect(), near = this.strips, seen = ([x, y]: [number, number]) => x > -8 && y > -8 && x < this.size.w + 8 && y < this.size.h + 8, ends = [this.spots[0]?.s, this.spots[this.spots.length - 1]?.s];
    const pts = this.spots.map((q) => ({ q, p: this.place(q.s), off: q.s >= this.until })).filter((a) => seen(a.p));
    const taken: Box[] = [...this.box.parentElement!.querySelectorAll<HTMLElement>('h1, .m-whole, .m-zoom, .m-hint, .m-by, .m-people')].filter((e) => !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return { x: r.x - home.x - 4, y: r.y - home.y - 2, w: r.width + 8, h: r.height + 4 }; });
    const dots: Box[] = pts.map(({ p }) => ({ x: p[0] - 7, y: p[1] - 7, w: 14, h: 14 })), road: [number, number][] = []; if (this.track) { const step = Math.max(this.track.length / 3000, 8000 / this.view.k); for (let s = 0; s <= this.track.length; s += step) { const p = this.place(s); if (seen(p)) road.push(p); } }
    if (near) for (const l of [COMING.line, ...ROUTES.map((r) => (r === this.route && this.track ? [] : r.line)), ...(this.track ? [Array.from(this.track.xy)] : [])]) for (let i = 2, [ax, ay] = this.px(l[0], l[1]); i < l.length; i += 2) { const [bx, by] = this.px(l[i], l[i + 1]), n = Math.hypot(bx - ax, by - ay); if (n < 3 && i + 2 < l.length) continue; if (seen([ax, ay]) || seen([bx, by])) for (let u = 0; u <= n; u += 3) { const p: [number, number] = [ax + ((bx - ax) * u) / (n || 1), ay + ((by - ay) * u) / (n || 1)]; if (seen(p)) road.push(p); } [ax, ay] = [bx, by]; } // 이름은 다른 노선과 점선도 비킨다
    if (this.at) { const [x, y] = this.place(this.at.s); dots.push({ x: x - 12, y: y - 12, w: 24, h: 24 }); }
    const write = (name: string, of: number, [x, y]: [number, number], cls: string, must = false) => {
      const big = cls === 'pick', h = near ? (big ? 25 : 21) : big ? 24 : 19, w = this.width(name, big ? '700 17px' : cls === 'cert' ? '600 14px' : '500 14px') + 6, g = big ? 17 : 11; let best: Box | null = null, cost = Infinity, away = 0, clean = false;
      for (const far of near ? must ? [0, 7, 16, 26, 38, 52, 68, 86, 106].map((d) => g + d) : cls === 'cert' ? [g, g + 7, g + 15, g + 24] : [g, g + 7] : [g, g + 14, ...(must ? [g + 30, g + 46] : [])]) for (const [ax, ay] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 1], [-1, -1], [-1, 1]]) {
        const e = ax && ay ? 0.6 : 1, side = x + ax * far * e - (ax > 0 ? 0 : ax < 0 ? w : w / 2), b = { x: ax ? side : Math.max(4, Math.min(this.size.w - w - 4, side)), y: y + ay * far * e - (ay > 0 ? 0 : ay < 0 ? h : h / 2), w, h };
        if (b.x < 4 || b.y < 4 || b.x + w > this.size.w - 4 || b.y + h > this.size.h - 4 || taken.some((q) => hits(q, b))) continue;
        const over = dots.filter((q) => hits(q, b) && Math.hypot(q.x + q.w / 2 - x, q.y + q.h / 2 - y) > 1).length; if (over && !must) continue;
        const m = near ? 4 : 0, gap = (u: number, v: number) => Math.hypot(Math.max(b.x - u, 0, u - b.x - w), Math.max(b.y - v, 0, v - b.y - h));
        if (near && !must && pts.some((a) => Math.hypot(a.p[0] - x, a.p[1] - y) > 1 && gap(...a.p) < gap(x, y) + 3)) continue; // 다른 점이 더 가까우면 누구 이름인지 헷갈린다
        const on = road.filter(([u, v]) => u > b.x - m && u < b.x + w + m && v > b.y - m && v < b.y + h + m).length, c = far + over * 40 + on * 6; if ((must || on < (near ? 1 : 3)) && c < cost) { cost = c; best = b; away = far; clean = !over && !on; }
      }
      if (near && must && !clean && name.includes(' ')) { write(name.slice(name.lastIndexOf(' ') + 1), of, [x, y], cls, true); return; } // 이름이 들어갈 데가 없으면 거리만 적는다. 이름은 아래에 있다
      if (!best && near && cls === 'cert' && name.endsWith(' 인증센터')) { write(name.slice(0, -5), of, [x, y], cls); return; } // 자리가 모자라면 앞 이름만 적는다. 빨간 점이 인증센터라고 지도 아래에 적혀 있다
      if (!best) return; taken.push(best); if (near && away > g + 16) { const u = Math.max(best.x, Math.min(best.x + w, x)), v = Math.max(best.y, Math.min(best.y + h, y)); text.push(mk('path', { d: `M${x} ${y}L${u} ${v}`, class: 'lead' })); } text.push(mk('text', { x: best.x + 3, y: best.y + h * 0.76, class: cls, 'data-of': of }, name));
    };
    for (const { q, p, off } of pts) out.push(mk('circle', { cx: p[0], cy: p[1], r: q.cert ? 6 : 5, class: `spot${q.cert ? ' cert' : ''}${off ? ' off' : ''}`, 'data-s': q.s }));
    if (this.at && seen(this.place(this.at.s))) { const p = this.place(this.at.s); out.push(mk('circle', { cx: p[0], cy: p[1], r: 11, class: 'pick' }), mk('circle', { cx: p[0], cy: p[1], r: 4, class: 'core' })); write(`${this.at.name} ${(this.at.s / 1000).toFixed(1)}km`.trim(), this.at.s, p, 'pick', true); }
    const rank = pts.map((a) => ({ ...a, n: (near ? (a.q.cert ? 0 : ends.includes(a.q.s) ? 1 : 2) : ends.includes(a.q.s) ? 0 : a.q.cert ? 1 : 2) + (a.off ? 3 : 0) })).filter((a) => a.q.s !== this.at?.s).sort((a, b) => a.n - b.n);
    for (const a of rank) write(a.q.name, a.q.s, a.p, a.off ? 'off' : a.q.cert ? 'cert' : 'plain');
    return [...out, ...text];
  }

  // --- 누르기 ---
  private find(e: { clientX: number; clientY: number; pointerType: string }) {
    const r = this.svg.getBoundingClientRect(), px = e.clientX - r.x, py = e.clientY - r.y, x = (px - this.view.x) / this.view.k, y = (this.view.y - py) / this.view.k, touch = e.pointerType === 'touch';
    const on = this.route && this.track ? nearestOn(this.track, x, y, this.until) : null, spot = this.spots.filter((q) => q.s < this.until).map((q) => { const p = this.place(q.s); return { q, d: Math.hypot(p[0] - px, p[1] - py) }; }).sort((a, b) => a.d - b.d)[0];
    let other: string | null = null, near = touch ? 26 : 18;
    for (const q of ROUTES) if (q !== this.route) for (let i = 2; i < q.line.length; i += 2) { const [ax, ay] = this.px(q.line[i - 2], q.line[i - 1]), [bx, by] = this.px(q.line[i], q.line[i + 1]), vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(ax + vx * u - px, ay + vy * u - py); if (d < near) { near = d; other = q.id; } }
    return { on: on && on.d * this.view.k < (touch ? 34 : 24) ? on.s : null, spot: spot && spot.d < (touch ? 20 : 11) ? spot.q : null, other };
  }
  private press(e: PointerEvent) {
    if (this.moving || this.dragged) return;
    const name = (e.target as Element).closest('[data-id]')?.getAttribute('data-id'); if (name) { this.ev.route(name); return; }
    const f = this.find(this.down ?? e); if (f.spot) this.ev.start(f.spot.s, f.spot); else if (f.on !== null) this.ev.start(f.on); else if (f.other) this.ev.route(f.other);
  }
  private hover(e: PointerEvent) {
    if (e.pointerType === 'touch' || this.moving || this.svg.classList.contains('drag')) return;
    const f = this.find(e), s = f.spot?.s ?? f.on, name = (e.target as Element).closest('[data-id]')?.getAttribute('data-id') ?? (s === null ? f.other : null);
    this.svg.classList.toggle('hot', s !== null || !!name); this.routes.querySelectorAll('[data-line]').forEach((g) => g.classList.toggle('near', g.getAttribute('data-line') === name));
    this.ghost.setAttribute('visibility', s === null ? 'hidden' : 'visible'); if (s !== null) { const p = this.place(s); this.ghost.setAttribute('cx', String(p[0])); this.ghost.setAttribute('cy', String(p[1])); }
  }
}
