import { ARRIVE, certAside, certWhere, nextCert, offRoute, type CertPoint } from '../core/certs';
import type { RideController } from '../core/controller';
import { elevationAt, elevationView, NEAR, NEAR_FROM, nearSpan, type ElevationView, type Span } from '../core/elevation';
import type { PlayerState } from '../core/player';
import type { Course } from '../sections/registry';
import { el, eta, km, put } from './format';
import { RECOLORS, trueColor } from './true-color';

/** 글과, 휴대전화에서는 빼는 뒤의 글 */
const two = (e: Element, t: string, more = '') => { if (!e.firstElementChild) e.replaceChildren('', el('span', 'w')); const a = e.firstChild!, b = e.lastElementChild!; if (a.nodeValue !== t) a.nodeValue = t; put(b, more); };

interface Mark { s: number; name: string; short: string; cert: CertPoint | null; btn: HTMLButtonElement; tag: HTMLElement }

const NS = 'http://www.w3.org/2000/svg';
const svg = (cls: string) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '0 0 1000 100'); e.setAttribute('preserveAspectRatio', 'none'); e.setAttribute('class', cls); return e; };

/** 화면 아래의 노선 막대와 고도 그림. 내 자리, 지나온 거리와 남은 거리, 인증센터와 그 사이 거리, 주요 지점이 모두 같은 가로 눈금을 쓴다.
 *  그림은 노선·방향·보는 범위가 바뀔 때만 다시 그리고, 달리는 동안에는 내 표시와 지나온 부분의 폭만 옮긴다 */
export class CourseBar {
  readonly root = el('section'); readonly head = el('div', 'head');
  private readonly rail = el('div', 'rail'); private readonly gone = el('span', 'gone'); private readonly left = el('span', 'left'); private readonly cert = el('p');
  private readonly plot = el('div', 'plot'); private readonly all = svg('all'); private readonly past = svg('past'); private readonly pin = el('i', 'pin'); private readonly hi = el('span', 'hi'); private readonly lo = el('span', 'lo'); readonly zoom = el('button', 'zoom');
  /** 지금 보는 범위의 그림. near 면 내 앞 몇 km 만 크게 본다 */
  private view!: ElevationView; private near = false; private route!: Course['route']; private readonly done = el('i', 'done'); private readonly me = el('i', 'me'); private readonly marks = el('div', 'marks'); private readonly gaps = el('div', 'gaps'); private readonly tip = el('div', 'tip');
  private list: Mark[] = []; private certs: CertPoint[] = []; private length = 1; private ride!: RideController; private dir = 0;
  /** 최고 고도 글의 제자리와 폭, 그림의 폭과 높이, 지금 놓은 자리(px) */
  private readonly high = { x: 0, tw: 0, w: 0, h: 0, now: -1 };
  private picked: Mark | null = null; private timer = 0; private s = 0; private at = -1e9;
  /** 다음 인증센터와, 거기 닿았는지 */
  next: CertPoint | null = null; here = false;

  constructor() {
    this.root.id = 'course'; this.root.setAttribute('aria-label', '노선 진행');
    this.cert.id = 'cert'; this.cert.append(el('i'), el('b'), el('span'), el('em'));
    const { head } = this; head.append(this.gone, this.cert, this.left, this.zoom);
    this.zoom.type = 'button'; this.zoom.addEventListener('click', () => { this.near = !this.near; this.zoom.blur(); this.look(true); });
    this.plot.setAttribute('aria-hidden', 'true'); this.plot.append(this.all, this.past, this.hi, this.lo, this.pin, this.me);
    this.tip.hidden = true;
    const line = el('div', 'line'); line.append(this.done);
    this.rail.append(line, this.plot, this.marks, this.tip);
    this.root.append(head, this.rail, this.gaps); trueColor(this.me); trueColor(this.cert.querySelector('i')!);
    // 어디를 누르든 가장 가까운 지점을 알려 준다
    const near = (e: PointerEvent) => { const r = this.rail.getBoundingClientRect(), { a: from, b: to } = this.view, s = from + ((e.clientX - r.left) / r.width) * (to - from); return this.list.reduce<Mark | null>((a, m) => (!this.inView(m.s) ? a : !a || Math.abs(m.s - s) < Math.abs(a.s - s) ? m : a), null); };
    this.rail.addEventListener('pointerdown', (e) => this.pick(near(e), 4000));
    this.rail.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.pick(near(e)); });
    this.rail.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.pick(null); });
    new ResizeObserver(() => { if (this.view) this.arrange(); }).observe(this.rail);
  }

  /** keep 은 이어 달릴 때 "앞길 크게" 를 그대로 둔다 */
  open(course: Course, certs: CertPoint[], ride: RideController, keep = false) {
    this.length = course.route.length; this.route = course.route; this.near = keep && this.near && this.length >= NEAR_FROM; this.zoom.hidden = this.length < NEAR_FROM; this.certs = certs; this.ride = ride; this.dir = 0; this.at = -1e9; this.next = null; this.here = false; this.pick(null);
    // 인증센터와 같은 곳을 가리키는 지점은 눈금을 겹쳐 두지 않는다
    const same = (name: string, s: number) => certs.some((c) => Math.abs(c.s - s) < 300 && (name.includes(c.def.name) || c.def.name.includes(name)));
    const mk = (s: number, name: string, short: string, cert: CertPoint | null): Mark => {
      const btn = el('button', cert ? (offRoute(cert) ? 'c off' : 'c') : 'p'), tag = el('span', '', short), m = { s, name, short, cert, btn, tag };
      btn.type = 'button'; btn.setAttribute('aria-label', `${name}, 출발에서 ${km(s)}${cert && offRoute(cert) ? `, ${certAside(cert)}` : ''}`);
      btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) this.pick(m); }); btn.addEventListener('blur', () => { if (this.picked === m) this.pick(null); });
      if (cert && offRoute(cert)) tag.append(el('small', '', '본선 밖'));
      btn.append(tag); if (cert && RECOLORS) { const i = el('i'); btn.append(i); trueColor(i); } return m;
    };
    this.list = [...certs.map((c) => mk(c.s, c.name, c.def.name, c)), ...course.def.pois.filter((p) => !same(p.name, p.s)).map((p) => mk(p.s, p.name, p.short, null))].sort((a, b) => a.s - b.s);
    this.marks.replaceChildren(...this.list.map((m) => m.btn));
    this.show({ a: 0, b: this.length });
  }

  private frac(s: number) { return (s - this.view.a) / (this.view.b - this.view.a); }
  private pct(s: number) { return `${(this.frac(s) * 100).toFixed(3)}%`; }
  private inView(s: number) { return s >= this.view.a - 1 && s <= this.view.b + 1; }

  /** 볼 범위를 정한다. 전체를 볼 때는 그대로, 크게 볼 때는 달린 만큼 다음 장으로 넘긴다 */
  private look(force = false, turned = false) {
    const now = this.view, to: Span = this.near ? nearSpan(this.s, this.ride.dir, this.length, force ? null : now, turned) : { a: 0, b: this.length };
    if (force || turned || to.a !== now.a || to.b !== now.b) this.show(to);
  }
  /** a~b 를 그리고 표시들을 같은 눈금에 놓는다 */
  private show(span: Span) {
    const v = (this.view = elevationView(this.route, span, 500)), X = (s: number) => (this.frac(s) * 1000).toFixed(1), Y = (h: number) => (100 - v.y(h) * 100).toFixed(1);
    const path = (d: string, cls: string) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); return p; };
    const line = (pts: [number, number][]) => pts.map(([s, h]) => `${X(s)} ${Y(h)}`).join('L'), area = (pts: [number, number][]) => `M${X(pts[0][0])} 100L${line(pts)}L${X(pts.at(-1)![0])} 100Z`;
    // 오르막은 진행 방향에 따라 다르다
    const climbs = this.ride.climbs().map((c) => v.pts.filter(([s]) => s >= Math.min(c.from, c.to) && s <= Math.max(c.from, c.to))).filter((q) => q.length > 1);
    this.all.replaceChildren(path(area(v.pts), 'land'), ...climbs.map((q) => path(area(q), 'climb')), path(`M${line(v.pts)}`, 'ridge'));
    this.past.replaceChildren(path(area(v.pts), 'land'), path(`M${line(v.pts)}`, 'ridge'));
    for (const [e, name, q] of [[this.hi, '최고', v.hi], [this.lo, '최저', v.lo]] as const) { put(e, `${name} ${Math.round(q.v)}m`); e.style.bottom = `${(v.y(q.v) * 100).toFixed(1)}%`; }
    for (const m of this.list) { m.btn.hidden = !this.inView(m.s); m.btn.style.left = this.pct(m.s); }
    this.drawGaps(); put(this.zoom, this.near ? '전체 보기' : '앞길 크게'); this.zoom.setAttribute('aria-label', this.near ? '고도 그림을 노선 전체로 보기' : `고도 그림을 내 앞 ${NEAR / 1000}km 만 크게 보기`);
    if (this.picked && !this.inView(this.picked.s)) this.pick(null);
    this.at = -1e9; this.arrange(); this.move();
  }
  /** 막대 아래: 전체를 볼 때는 인증센터 사이 거리, 크게 볼 때는 양 끝이 몇 km 인지 */
  private drawGaps() {
    this.gaps.classList.toggle('ends', this.near);
    if (this.near) { this.gaps.replaceChildren(el('span', '', km(this.view.a)), el('span', '', km(this.view.b))); return; }
    this.gaps.replaceChildren(...this.certs.slice(1).map((c, i) => { const a = this.certs[i], g = el('p'); g.style.left = this.pct(a.s); g.style.width = `${((c.s - a.s) / this.length) * 100}%`; g.append(el('span', '', km(c.s - a.s))); g.setAttribute('aria-label', `${a.def.name}에서 ${c.def.name}까지 ${km(c.s - a.s)}`); return g; }));
  }
  /** 내 표시: 고도 선 위의 점과 세로선, 지나온 부분 */
  private move() {
    const { s } = this, { a, b } = this.view; if (Math.abs(s - this.at) < (b - a) / 3000) return;
    const f = this.frac(s), h = this.view.y(elevationAt(this.route, s)), left = `${(f * 100).toFixed(3)}%`, back = this.ride.dir < 0; this.at = s;
    this.me.style.left = this.pin.style.left = left; this.me.style.bottom = `${(h * 100).toFixed(2)}%`;
    this.done.style.transform = `scaleX(${back ? 1 - f : f})`; this.past.style.clipPath = back ? `inset(-9px -9px -9px ${left})` : `inset(-9px ${((1 - f) * 100).toFixed(3)}% -9px -9px)`; this.dodge();
  }

  /** 최고 고도 글이 내 점에 가리면 점 왼쪽으로, 자리가 없으면 오른쪽으로 비킨다 */
  private dodge() {
    const { x, tw, w, h } = this.high; if (!w) return;
    const me = this.frac(this.s) * w, r = 12, low = (this.view.y(this.view.hi.v) - this.view.y(elevationAt(this.route, this.s))) * h, hit = low < r - 4 && me + r > x && me - r < x + tw;
    const to = !hit ? x : me - r - tw >= 0 ? me - r - tw : me + r; if (Math.abs(to - this.high.now) < 0.5) return; this.high.now = to; this.hi.style.left = `${to.toFixed(1)}px`;
  }

  /** 이름이 서로 겹치면 인증센터를 먼저 남기고 나머지를 숨긴다 */
  private arrange() {
    const w = this.rail.clientWidth; if (!w) return;
    const used: [number, number][] = [];
    for (const m of [...this.list].filter((m) => this.inView(m.s)).sort((a, b) => Number(!!b.cert) - Number(!!a.cert))) {
      m.tag.style.display = ''; m.tag.style.transform = '';
      const tw = m.tag.offsetWidth, x = this.frac(m.s) * w, a = Math.min(w - tw + 8, Math.max(-8, x - tw / 2)), hit = used.some(([p, q]) => a < q + 10 && a + tw > p - 10);
      m.tag.style.display = hit ? 'none' : ''; if (hit) continue;
      m.tag.style.transform = `translateX(${(a - x).toFixed(1)}px)`; used.push([a, a + tw]);
    }
    // 최고·최저 글은 화면 끝에서 안쪽으로 붙이고, 막대에 붙는 최저 글은 인증센터와 눈금을 비켜 가까운 빈자리에 둔다
    const icons = this.list.filter((m) => this.inView(m.s)).map((m) => ({ x: this.frac(m.s) * w, r: m.cert ? 9 : 3, cert: !!m.cert }));
    const place = (e: HTMLElement, s: number, free: (a: number, b: number) => boolean) => {
      const tw = e.offsetWidth, x0 = Math.min(w - tw, Math.max(0, this.frac(s) * w - tw / 2)); let x = x0;
      for (let d = 0; d < w; d += 3) { const c = [x0 - d, x0 + d].find((v) => v >= 0 && v <= w - tw && free(v, v + tw)); if (c !== undefined) { x = c; break; } if (d > 90) return false; }
      e.style.left = `${x.toFixed(1)}px`; if (e === this.hi) Object.assign(this.high, { x, tw, w, h: this.plot.clientHeight, now: x }); return true;
    };
    const clear = (certsOnly: boolean) => (a: number, b: number) => icons.every((k) => (certsOnly && !k.cert) || k.x + k.r < a || k.x - k.r > b);
    place(this.hi, this.view.hi.s, () => true); if (!place(this.lo, this.view.lo.s, clear(false))) place(this.lo, this.view.lo.s, clear(true));
    this.dodge();
    if (!this.near) for (const g of this.gaps.children as HTMLCollectionOf<HTMLElement>) g.classList.toggle('tight', g.offsetWidth < 52);
  }

  private pick(m: Mark | null, ms = 0) {
    clearTimeout(this.timer); if (m && ms) this.timer = window.setTimeout(() => this.pick(null), ms);
    if (m !== this.picked) { this.picked?.btn.classList.remove('on'); m?.btn.classList.add('on'); this.picked = m; this.tip.hidden = !m; }
    if (m) this.drawTip();
  }
  private drawTip() {
    const m = this.picked; if (!m) return;
    const d = (m.s - this.s) * this.ride.dir, c = m.cert, where = Math.abs(d) < ARRIVE ? '지금 여기' : d > 0 ? `${km(d)} 앞, ${eta(this.ride.eta(this.s, m.s))}` : `${km(-d)} 지나옴`;
    const lines = [m.name, `출발에서 ${km(m.s)}, 고도 ${Math.round(elevationAt(this.route, m.s))}m`, where, ...(c && offRoute(c) ? [`본선 밖, ${certWhere(c, this.ride.dir)}`] : [])];
    if (this.tip.dataset.t !== lines.join('|')) { this.tip.dataset.t = lines.join('|'); this.tip.replaceChildren(...lines.map((t, i) => el(i ? 'span' : 'b', '', t))); }
    const w = this.rail.clientWidth, tw = this.tip.offsetWidth, x = this.frac(m.s) * w;
    this.tip.style.transform = `translateX(${Math.min(w - tw + 8, Math.max(-8, x - tw / 2)).toFixed(1)}px)`;
  }

  update(p: PlayerState, ride: RideController) {
    const dir = ride.dir, s = (this.s = Math.min(this.length, Math.max(0, p.s)));
    if (dir !== this.dir) { this.dir = dir; this.root.classList.toggle('back', dir < 0); this.look(true, true); } else this.look();
    this.move();
    const left = Math.max(0, (ride.goal - s) * dir), end = left < 5;
    put(this.gone, `${km(dir > 0 ? s : this.length - s)} 지나옴`);
    if (end) two(this.left, '도착'); else two(this.left, `${km(left)} 남음, ${eta(ride.eta(s, ride.goal))}`, ' 뒤 도착');

    const c = (this.next = nextCert(this.certs, s, dir)), [, name, dist, aside] = this.cert.children; this.here = false;
    this.cert.style.visibility = c ? '' : 'hidden';
    if (c) {
      const at = Math.hypot(c.x - p.x, c.z - p.z) < 25, here = (this.here = at || Math.abs(c.s - s) <= ARRIVE), off = offRoute(c);
      this.cert.classList.toggle('here', here); this.cert.classList.toggle('off', off);
      two(name, c.def.name, ' 인증센터'); if (here) two(dist, off && !at ? certWhere(c, dir) : '도착'); else two(dist, km(Math.abs(c.s - s)), `, ${eta(ride.eta(s, c.s))}`); put(aside, off && !here ? '본선 밖' : '');
    } else { two(name, ''); two(dist, ''); put(aside, ''); }
    this.drawTip();
  }
}
