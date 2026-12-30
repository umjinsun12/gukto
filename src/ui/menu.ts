import { rideTime, ROUTES, type RouteInfo } from '../routes/routes';
import { STARTS } from '../routes/starts';
import { certSpots, loadGuide, renderCommon, renderGuide } from './guide';
import { loadTrack, mapPoint, nearestOn, RouteMap, whereabouts, type Spot } from './route-map';
import { ridingRoute, stampButton } from './stamps';

export interface MenuEvents { start(section: string, s: number | undefined): void; /** 고른 자리가 바뀌었다. 미리 지어 둘 자리이고, null 이면 고른 노선이 없다 */ chosen(at: { section: string; s?: number } | null): void }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

const COMMON = 'common';
/** 첫 화면. 한반도 지도나 목록에서 노선을 고르면 그 노선으로 확대되고, 지도나 목록에서 출발할 자리를 고른다 */
export class Menu {
  private id: string | null = null;
  /** 고른 출발 자리(노선 거리 m). undefined 면 구간이 정한 처음 자리 */
  private from: number | undefined;
  private busy = false;
  private asked = 0;
  private readonly detail: HTMLElement;
  private readonly map: RouteMap;

  constructor(private readonly root: HTMLElement, private readonly ev: MenuEvents) {
    this.detail = root.querySelector<HTMLElement>('.m-detail')!;
    this.map = new RouteMap(root.querySelector<HTMLElement>('.m-map')!, { route: (id) => this.pick(id, true), whole: () => this.back(), start: (s, spot) => { if (!this.busy) this.choose(s, spot); } });
    root.querySelector('.m-routes')!.append(...ROUTES.map((r) => {
      const b = el('button'); b.type = 'button'; b.dataset.id = r.id; if (r.section) b.dataset.section = r.section;
      b.append(el('b', '', r.name), el('span', 'm-km', `${r.km}km`), el('span', 'm-ends', r.about ?? `${r.from} → ${r.to}`), el('span', 'm-sub', `${rideTime(r.km)}, 인증센터 ${r.certs}곳`));
      if (!r.section) b.append(el('em', '', '3D 준비 중')); else if (r.part) b.append(el('em', '', '일부 구간')); else if (r.matched) b.append(el('em', '', r.matched));
      b.addEventListener('click', () => this.pick(r.id, true));
      return b;
    }));
    root.querySelector('.m-routes')!.after(stampButton(() => ROUTES.find((r) => r.id === this.id)?.book ?? this.id));
    root.querySelector('.m-common')!.addEventListener('click', () => this.pick(COMMON, true));
    addEventListener('popstate', () => { if (!this.root.hidden) this.pick(null, false); });
  }

  /** 노선(구간 id)마다 지금 달리는 사람 수를 목록과 지도에 건다. 0명이거나 알 수 없으면 띄우지 않는다 */
  people(rooms: Record<string, number>) {
    const by: Record<string, number> = {}; for (const r of ROUTES) { const n = [...new Set([r.section, ...(r.within ?? [])])].reduce((a, s) => a + ((s && rooms[s]) || 0), 0); if (n) by[r.id] = n; }
    for (const b of this.root.querySelectorAll<HTMLElement>('.m-routes button')) { const n = by[b.dataset.id!]; let e = b.querySelector('.m-live'); if (!n) { e?.remove(); continue; } if (!e) b.querySelector('b')!.append(e = el('span', 'm-live')); const t = `${n}명 달리는 중`; if (e.textContent !== t) e.textContent = t; }
    this.map.people(by);
  }

  get current() { return this.id; }
  open(id: string | null) { this.root.hidden = false; this.pick(id, false); }
  show() { this.root.hidden = false; this.tell(); this.root.querySelector<HTMLElement>('#start')?.focus({ preventScroll: true }); }
  hide() { this.root.hidden = true; }
  /** 고른 자리를 알린다. 화살표로 훑는 동안에는 멈춘 자리만 */
  private tell() {
    clearTimeout(this.asked);
    this.asked = window.setTimeout(() => { const r = ROUTES.find((x) => x.id === this.id); if (!this.root.hidden && !this.busy) this.ev.chosen(r?.section ? { section: r.section, s: this.from } : null); }, 150);
  }
  loading(on: boolean) {
    this.busy = on;
    const b = this.root.querySelector<HTMLButtonElement>('#start'); if (!b) return;
    b.disabled = on; b.textContent = on ? '준비하는 중' : '달리기 시작';
  }
  /** 고른 자리에서 다시 출발한다 */
  go() { this.root.querySelector<HTMLButtonElement>('#start')?.click(); }

  private pick(id: string | null, byUser: boolean) {
    if (this.busy) return;
    if (byUser && id && !this.id) history.pushState({ route: id }, '');
    this.id = id;
    this.root.classList.toggle('picked', !!id);
    this.root.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => { const on = b.dataset.id === id; b.classList.toggle('on', on); if (b instanceof HTMLButtonElement) b.setAttribute('aria-pressed', String(on)); });
    const r = ROUTES.find((x) => x.id === id); this.map.show(r ?? null);
    if (r) this.drawDetail(r); else if (id === COMMON) this.drawCommon(); else this.detail.replaceChildren();
    this.tell();
    if (byUser) { this.root.scrollTop = this.detail.parentElement!.scrollTop = 0; this.root.querySelector<HTMLElement>(id ? '.m-detail h2' : '.m-list h2')?.focus({ preventScroll: true }); }
  }

  private back() { if (this.busy) return; if (history.state?.route && !history.state.ride) history.back(); else this.pick(null, true); }
  private head(title: string) {
    const back = el('button', 'm-back', '노선 목록'); back.type = 'button';
    back.addEventListener('click', () => this.back());
    const h = el('h2', '', title); h.tabIndex = -1;
    return [back, h];
  }
  private guide(file: string, id: string, draw: typeof renderGuide) {
    const g = el('div', 'm-guide'); g.append(el('p', 'g-wait', '가이드를 불러오는 중입니다.'));
    void loadGuide(file).then((d) => { if (this.id === id) draw(g, d); });
    return g;
  }
  private drawCommon() {
    const top = el('header'); top.append(...this.head('떠나기 전에'), el('p', 'm-ends', '모든 노선에 함께 쓰는 안내입니다.'));
    this.detail.replaceChildren(top, this.guide('common.json', COMMON, renderCommon));
  }

  private drawDetail(r: RouteInfo) {
    const facts = el('dl', 'm-facts');
    for (const [k, v] of [['거리', `${r.km}km`], ['예상 시간', rideTime(r.km)], ['인증센터', `${r.certs}곳`]]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); facts.append(d); }
    const top = el('header'); top.append(...this.head(r.name), el('p', 'm-ends', `${r.about ? `${r.about}. ` : ''}${r.from}에서 ${r.to}까지`)); const about = el('div', 'm-about'); about.append(facts, el('p', 'm-basis', `시속 15km로 쉬지 않고 달릴 때의 시간입니다.${r.aside ? ` ${r.aside} 인증센터는 갈래길에 따로 있습니다.` : ''}`));
    const nodes: Node[] = [top, about];
    this.from = undefined; this.choose = () => {};
    if (r.section) nodes.push(...this.starter(r, r.section)); else nodes.push(el('p', 'm-note', '3D 길은 준비 중입니다. 가이드는 지금 볼 수 있습니다.'));
    nodes.push(this.guide(r.guide, r.id, renderGuide));
    this.detail.replaceChildren(...nodes);
  }

  /** 지도와 목록이 함께 부른다. 노선을 고를 때마다 그 노선의 것으로 바뀐다 */
  private choose: (s: number, spot?: Spot) => void = () => {};
  /** 고른 자리, 달리기 시작, 접어 둔 출발 지점 목록 */
  private starter(r: RouteInfo, section: string) {
    const until = r.ready ? r.ready * 1000 : Infinity, now = el('div', 'm-now'), name = el('b'), km = el('span'), set = el('fieldset'), list = el('details', 'm-starts'), go = el('div', 'm-go'), b = el('button', '', '달리기 시작');
    let spots: Spot[] = (STARTS[section] ?? []).map((q) => ({ ...q, cert: / 인증센터$/.test(q.name) })), end = r.km * 1000, at = spots[0]?.s ?? 0;
    now.setAttribute('role', 'status'); now.append(el('small', '', '출발'), name, km); b.type = 'button'; b.id = 'start';
    b.addEventListener('click', () => { ridingRoute(r.book ?? r.id); this.ev.start(section, this.from); });
    this.choose = (s, spot) => {
      const q = spot ?? spots.find((x) => Math.abs(x.s - s) < 5); at = q ? q.s : Math.max(6, Math.min(Math.min(end, until) - 6, s));
      // 이름이 있는 지점은 그 앞 45m 에서 출발해 지점이 눈에 들어온다. 첫 지점은 구간이 정한 처음 자리다
      this.from = !q ? at : q === spots[0] ? undefined : Math.max(6, q.s - 45);
      const text = q?.name ?? whereabouts(spots, at); name.textContent = text; km.textContent = `${(at / 1000).toFixed(1)}km`; this.map.select(at, / (지난 곳|앞)$/.test(text) ? '' : text); // 먼 지점으로 말하는 자리는 지도에 거리만 적는다
      this.tell();
      set.querySelectorAll('input').forEach((x) => { x.checked = !!q && Number(x.value) === q.s; });
    };
    const draw = () => {
      set.replaceChildren(el('legend', '', '출발 지점'), ...spots.filter((q) => q.s < until).map((q) => {
        const l = el('label'), inp = el('input'); inp.type = 'radio'; inp.name = 'from'; inp.value = String(q.s); inp.addEventListener('change', () => this.choose(q.s, q));
        l.append(inp, el('span', '', q.name), el('small', '', `${(q.s / 1000).toFixed(1)}km`)); return l;
      })); this.map.detail(null, spots); this.choose(at);
    };
    list.append(el('summary', '', '출발 지점 목록에서 고르기'), set); draw();
    // 정확한 선과, 목록에 없는 인증센터를 더한다. 받지 못해도 목록으로 고를 수 있다
    void Promise.all([loadTrack(section), loadGuide(r.guide)]).then(([t, g]) => {
      if (this.id !== r.id || !b.isConnected) return;
      end = t.length; const more = spots.slice();
      for (const c of certSpots(g)) { const s = Math.round(nearestOn(t, ...mapPoint(c.lat, c.lon)).s), q = more.find((x) => x.cert ? Math.abs(x.s - s) < 900 : Math.abs(x.s - s) < 150); if (q) { q.cert = true; if (!q.name.endsWith(' 인증센터')) q.name = `${c.name} 인증센터`; } else more.push({ name: `${c.name} 인증센터`, s, cert: true }); }
      spots = more.sort((x, y) => x.s - y.s); this.map.detail(t, spots); draw();
    }).catch((e) => console.info('지도에서 출발 자리를 고를 수 없습니다', e));
    if (r.part) go.append(el('p', 'm-note', `지금은 ${r.part}만 3D로 달릴 수 있습니다.`)); go.append(list); if (r.startNote) go.append(el('p', 'm-basis', r.startNote));
    return [now, b, go];
  }
}
