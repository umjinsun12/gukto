import './together.css';
import { el, km, put } from '../ui/format';
import { routeOf, shortName } from '../routes/order';
import { colorOf } from './crowd';
import type { Line, Refusal, Who } from './link';
import { anyName, NAME_MAX, type Me } from './me';
import { Outbox, type Fate } from './outbox';
import { trueColor } from '../ui/true-color';

export interface PanelEvents { join(name: string): void; alone(): void; say(text: string): boolean; name(name: string): void; hidden(): void; opened(): void }
const WHY: Record<Exclude<Fate, 'sent'>, string> = { lost: '연결이 끊겨 갔는지 알 수 없습니다. 글은 남겨 두었습니다', offline: '서버에 이어지지 않아 보내지 못했습니다. 글은 남겨 두었습니다', gap: '조금 뒤에 다시 보내 주세요', same: '같은 글은 2분 뒤에 다시 보낼 수 있습니다', link: '링크, 전화번호, 다른 모임으로 부르는 글은 보낼 수 없습니다', mute: '', busy: '지금 글이 많습니다. 조금 뒤에 보내 주세요', off: '지금은 채팅을 쉽니다' };
const button = (cls: string, text: string, run: () => void) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', run); return b; };
/** 노선 이름을 채팅에 붙일 만큼 줄인다: "한강 자전거길" → "한강" */
const place = (section: string) => { const r = routeOf(section); return r ? shortName(r).replace(/ 자전거길$/, '') : ''; };
const clock = (t: number) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** 같이 달리기 단추와 창. 받은 글은 모두 글자로만 넣는다(textContent) */
export class Panel {
  /** 단추: 말풍선, 글자, 이 노선의 사람 수, 안 읽은 글의 수 */
  readonly button = el('button'); private readonly label = el('b'); private readonly count = el('span', 'tg-n'); private readonly badge = el('i', 'tg-new'); private readonly root = el('section'); private readonly title = el('h2'); private readonly gear: HTMLButtonElement;
  private readonly first = el('div', 'tg-first'); private readonly run = el('div', 'tg-run'); private readonly set = el('div', 'tg-set');
  private readonly people = el('ul', 'tg-people'); private readonly none = el('p', 'tg-none'); private readonly log = el('ol', 'tg-log'); private readonly quiet = el('p', 'tg-none', '아직 글이 없습니다'); private readonly form = el('form'); private readonly input = el('input'); private readonly note = el('p', 'tg-note'); private readonly ask = el('div', 'tg-ask');
  private lines: Line[] = []; private who: Who[] = []; private total = 0; private up = false; private chat = true; /** 안 읽은 글의 수, 끝내 보내지 못한 글이 있는지, 본 마지막 글 */ private unread = 0; private failed = false; private last = 0; private noteTimer = 0; private view: 'first' | 'run' | 'set' = 'run';
  private myId = '';
  /** 간 것이 확인될 때까지 글 칸 위에 보인다. 가지 못한 글은 글 칸으로 돌아오고, 그 사이 다른 글을 적고 있었으면 그 위에 남는다 */
  private readonly wait = el('ul', 'tg-out'); private kept: string[] = [];
  private readonly out = new Outbox((m) => this.ev.say(m), (text, fate, wait) => this.settle(text, fate, wait));
  constructor(host: HTMLElement, private readonly me: Me, private readonly ev: PanelEvents) {
    this.button.type = 'button'; this.button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4.5V17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M7 8.2h10M7 11.8h6.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>'; this.button.append(this.label, this.count, this.badge); trueColor(this.button); this.button.id = 'btn-together'; this.button.setAttribute('aria-controls', 'together'); this.button.addEventListener('click', () => this.toggle(!this.isOpen)); host.querySelector('#corner')!.append(this.button);
    this.root.id = 'together'; this.root.hidden = true; this.root.setAttribute('aria-label', '같이 달리기');
    const head = el('header'); this.gear = button('tg-gear', '설정', () => this.show(this.view === 'set' ? 'run' : 'set')); head.append(this.title, this.gear, button('tg-close', '닫기', () => { this.toggle(false); this.button.focus({ preventScroll: true }); }));
    this.log.setAttribute('role', 'log'); this.log.setAttribute('aria-label', '전체 채팅'); this.log.tabIndex = 0; this.note.setAttribute('role', 'status'); this.ask.hidden = true;
    Object.assign(this.input, { type: 'text', maxLength: 100, placeholder: '모두에게 말하기', autocomplete: 'off', enterKeyHint: 'send' }); this.input.setAttribute('aria-label', '채팅 글'); const send = el('button', '', '보내기'); send.type = 'submit'; this.form.append(this.input, send);
    this.form.addEventListener('submit', (e) => { e.preventDefault(); const m = this.input.value.trim(); if (!m) return; if (!this.out.put(m)) { this.tell('앞 글을 보내는 중입니다. 조금 뒤에 다시 보내 주세요'); return; } this.input.value = ''; this.tell(''); this.drawOut(); });
    this.run.append(this.none, this.people, this.quiet, this.log, this.ask, this.wait, this.note, this.form); this.root.append(head, this.first, this.run, this.set); host.append(this.root);
    // 글을 쓰는 동안: 자판이 가린 만큼 창을 올리고, 터치 화면에서는 속도 단추와 방향 동그라미를 잠시 치운다
    const fit = () => { const v = window.visualViewport, a = document.activeElement, typing = a instanceof HTMLInputElement && this.root.contains(a); host.classList.toggle('tg-typing', typing && !this.root.hidden); if (v) { this.root.style.setProperty('--vv-top', `${Math.round(v.offsetTop)}px`); this.root.style.setProperty('--vv-h', `${Math.round(v.height)}px`); } this.follow(); };
    // 단추를 눌러도 글 칸의 초점을 뺏지 않는다. 뺏으면 자판이 내려가며 창이 움직여 누르던 단추를 놓친다
    this.root.addEventListener('mousedown', (e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });
    this.root.addEventListener('focusin', fit); this.root.addEventListener('focusout', () => setTimeout(fit)); window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);
    this.root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.stopPropagation(); if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur(); else this.toggle(false); } });
    addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing || e.repeat || document.activeElement !== document.body || host.hidden || this.button.hidden || document.querySelector('dialog[open], #planner:not([hidden])')) return; e.preventDefault(); this.toggle(true); if (this.view === 'run' && this.chat) this.input.focus({ preventScroll: true }); });
    // 메뉴, 지점 설명과 겹치는 화면에서는 하나만 연다
    for (const q of ['#btn-menu', '#btn-map']) host.querySelector(q)!.addEventListener('click', () => { if (matchMedia('(max-width: 760px), (max-height: 480px)').matches) this.toggle(false); });
    // 가장 새 글을 보고 있었으면 칸의 크기가 바뀌어도(자판, 보내는 중 줄, 알림) 그대로 따라간다. 스스로 위로 올렸을 때만 멈춘다
    this.log.addEventListener('scroll', () => { const y = this.log.scrollTop; if (y >= this.log.scrollHeight - this.log.clientHeight - 8) this.newest = true; else if (y < this.top - 1) this.newest = false; this.top = y; });
    new ResizeObserver(() => this.follow()).observe(this.log);
    this.show(me.mode === null ? 'first' : 'run');
  }
  get isOpen() { return !this.root.hidden; }
  get typing() { return document.activeElement instanceof HTMLInputElement && this.root.contains(document.activeElement); }
  toggle(on: boolean) {
    if (on && !this.isOpen && matchMedia('(max-width: 760px), (max-height: 480px)').matches) { const m = document.querySelector<HTMLElement>('#menu'); if (m && !m.hidden) document.querySelector<HTMLElement>('#btn-menu')!.click(); document.querySelector<HTMLElement>('#card:not([hidden]) .close')?.click(); }
    if (!on && this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.root.hidden = !on; this.button.setAttribute('aria-expanded', String(on)); document.querySelector('#hud')!.classList.toggle('tg-open', on); this.ask.hidden = true;
    if (on) { this.failed = false; if (this.note.textContent) this.tell(this.note.textContent); if (this.view !== 'first') this.show(this.me.mode === 'alone' ? 'set' : 'run'); this.ev.opened(); this.bottom(); } this.draw();
  }
  show(view: 'first' | 'run' | 'set') {
    this.view = view; this.first.hidden = view !== 'first'; this.run.hidden = view !== 'run'; this.set.hidden = view !== 'set'; this.gear.hidden = view === 'first' || this.me.mode !== 'together'; put(this.gear, view === 'set' ? '채팅' : '설정');
    if (view === 'first') this.first.replaceChildren(...this.nameForm('같이 달리기', (n) => this.ev.join(n)), button('tg-plain', '혼자 달리기', () => this.ev.alone()));
    if (view === 'set') this.drawSet(); if (view === 'run') { this.newest = true; this.drawLog(); if (this.isOpen) this.unread = 0; } this.draw();
  }
  private nameForm(go: string, done: (name: string) => void): Node[] {
    const f = el('form', 'tg-name'), l = el('label', '', '별명'), i = el('input'), row = el('div'), b = el('button', 'tg-go', go), id = 'tg-name'; Object.assign(i, { id, type: 'text', maxLength: NAME_MAX, value: this.me.name, autocomplete: 'off', spellcheck: false }); l.htmlFor = id; b.type = 'submit';
    row.append(i, button('tg-plain', '다른 별명', () => { i.value = anyName(); })); f.append(l, row, el('p', 'tg-say', '별명과 달리는 자리가 다른 사람에게 보입니다.'), b);
    f.addEventListener('submit', (e) => { e.preventDefault(); i.blur(); done(i.value.trim() || anyName()); }); return [f];
  }
  private drawSet() {
    const alone = this.me.mode === 'alone', n = this.me.hidden.length, out: Node[] = [...this.nameForm(alone ? '같이 달리기' : '별명 바꾸기', (name) => (alone ? this.ev.join(name) : (this.ev.name(name), this.show('run'))))];
    if (!alone) { out.push(button('tg-plain', '혼자 달리기', () => this.ev.alone()), el('p', 'tg-say', '혼자 달리면 아무것도 보내지 않고 다른 사람도 보이지 않습니다.')); if (n) out.push(button('tg-plain', `숨긴 사람 ${n}명 다시 보기`, () => { this.me.showAll(); this.ev.hidden(); this.drawSet(); })); }
    this.set.replaceChildren(...out);
  }
  // --- 받은 것 ---
  state(up: boolean) { this.up = up; if (!up) { this.who = []; this.total = 0; this.out.left(); } this.drawOut(); this.drawPeople(() => undefined, 0, 1); this.draw(); }
  welcome(id: string, chat: boolean, log: Line[]) { this.myId = id; this.lines = log.slice(); if (this.last) for (const l of log) this.fresh(l); this.last = Math.max(this.last, ...log.map((l) => l.i), 1); this.setChat(chat); this.drawLog(); this.out.joined(); this.drawOut(); }
  setChat(on: boolean) { this.chat = on; if (!on) this.lines = []; this.form.hidden = !on; put(this.quiet, on ? '아직 글이 없습니다' : '지금은 채팅을 쉽니다'); this.drawLog(); }
  add(l: Line) { if (l.id === this.myId) { this.out.echoed(); this.newest = true; } this.lines.push(l); if (this.lines.length > 60) this.lines.shift(); this.fresh(l); this.last = Math.max(this.last, l.i); if (this.me.hides(l.id)) return; if (this.view === 'run') this.drawLog(); this.draw(); }
  /** 창을 닫아 둔 사이에 온 남의 글을 센다. 끊겼다 다시 이어지며 받은 글도 센다 */
  private fresh(l: Line) { if (l.i > this.last && l.id !== this.myId && !this.me.hides(l.id) && !(this.isOpen && this.view === 'run')) this.unread++; }
  remove(i: number) { this.lines = this.lines.filter((l) => l.i !== i); this.drawLog(); }
  refuse(why: Refusal, wait = 0) { this.out.refused(why, wait); }
  /** 글이 갔거나, 끝내 가지 않았다. 가지 않은 글은 까닭을 보이고 돌려놓는다 */
  private settle(text: string, fate: Fate, wait = 0) {
    if (fate !== 'sent') { if (this.input.value.trim()) this.kept.push(text); else this.input.value = text; }
    this.drawOut(); if (fate === 'sent') return;
    this.tell(fate === 'mute' ? `글을 너무 자주 보냈습니다. ${wait < 60 ? `${wait}초` : `${Math.ceil(wait / 60)}분`} 뒤에 보낼 수 있습니다` : WHY[fate]);
    if (!this.isOpen) { this.failed = true; this.draw(); }
  }
  private drawOut() {
    const row = (text: string, tail: Node) => { const li = el('li'); li.append(el('p', '', text), tail); return li; }, again = (text: string, i: number) => button('tg-plain', '다시 쓰기', () => { this.kept.splice(i, 1); const now = this.input.value.trim(); if (now) this.kept.push(now); this.input.value = text; this.input.focus({ preventScroll: true }); this.drawOut(); });
    this.wait.replaceChildren(...this.kept.map((t, i) => row(t, again(t, i))), ...this.out.pending.map((t) => row(t, el('small', '', this.up ? '보내는 중' : '이어지면 보냄')))); this.wait.hidden = !this.wait.childElementCount;
  }
  /** 창이 닫혀 있으면 다시 열어 볼 때까지 둔다 */
  private tell(text: string) { put(this.note, text); clearTimeout(this.noteTimer); if (this.isOpen) this.noteTimer = window.setTimeout(() => put(this.note, ''), 6000); }
  setWho(total: number, who: Who[]) { this.total = total; this.who = who; this.draw(); }

  /** 단추와 제목. 같은 노선의 사람 수에는 나도 들어간다 */
  private draw() {
    const on = this.me.mode === 'together', n = Math.max(1, this.total), news = this.unread; put(this.label, on ? '채팅' : '같이 달리기·채팅'); put(this.count, on ? (this.up ? `${n}명` : '잇는 중') : ''); put(this.badge, news ? (news > 99 ? '99+' : String(news)) : this.failed ? '!' : ''); this.button.classList.toggle('new', !!news || this.failed);
    this.button.setAttribute('aria-label', on ? `채팅${this.up ? `, 이 노선에 ${n}명` : ', 잇는 중'}${news ? `, 안 읽은 글 ${news}개` : ''}${this.failed ? ', 보내지 못한 글 있음' : ''}` : '같이 달리기·채팅 열기');
    put(this.title, this.view === 'first' ? '같이 달리기·채팅' : this.view === 'set' ? '같이 달리기 설정' : this.up ? `지금 이 노선 ${n}명` : '잇는 중입니다');
  }
  /** 나와의 거리는 달리는 동안 바뀌므로 1초에 한 번 다시 쓴다 */
  drawPeople(at: (id: string) => number | undefined, s: number, dir: 1 | -1) {
    if (!this.isOpen || this.view !== 'run') return; const list = this.who.filter((w) => !this.me.hides(w[0])).map(([id, name, was]) => ({ id, name, s: at(id) ?? was })).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s));
    this.none.hidden = list.length > 0 || !this.up; this.people.hidden = !list.length; put(this.none, '이 노선에 다른 사람이 없습니다');
    while (this.people.children.length > list.length) this.people.lastElementChild!.remove();
    list.forEach((p, i) => {
      let li = this.people.children[i] as HTMLElement | undefined; if (!li) { li = el('li'); const b = button('', '', () => this.askHide(li!.dataset.id!, li!.dataset.name!)); b.append(el('i'), el('b')); li.append(b, el('span')); this.people.append(li); }
      if (li.dataset.id !== p.id) { li.dataset.id = p.id; li.querySelector('i')!.style.background = colorOf(p.id); } if (li.dataset.name !== p.name) { li.dataset.name = p.name; put(li.querySelector('b')!, p.name); }
      const d = (p.s - s) * dir; put(li.querySelector('span')!, Math.abs(d) < 5 ? '바로 옆' : `${d > 0 ? '앞' : '뒤'} ${km(Math.abs(d))}`);
    });
  }
  private drawLog() {
    const list = this.lines.filter((l) => !this.me.hides(l.id)), rows = [...this.log.children] as HTMLElement[], y = this.log.scrollTop, seen = this.newest ? undefined : rows.find((e) => e.offsetTop + e.offsetHeight > y), gap = seen ? seen.offsetTop - y : 0; this.quiet.hidden = list.length > 0; this.log.hidden = !list.length;
    this.log.replaceChildren(...list.map((l) => {
      const li = el('li'); li.dataset.i = String(l.i); const mine = l.id === this.myId, who = mine ? el('b', '', l.name) : button('tg-who', l.name, () => this.askHide(l.id, l.name)), t = el('time', '', clock(l.at)); if (mine) li.className = 'mine'; who.style.setProperty('--who', mine ? 'var(--ink)' : colorOf(l.id));
      li.append(who, el('small', '', place(l.r)), t, el('p', '', l.m)); return li;
    }));
    // 옛 글을 읽는 중이면 읽던 글을 제자리에 둔다
    const same = seen && ([...this.log.children] as HTMLElement[]).find((e) => Number(e.dataset.i) >= Number(seen.dataset.i)); if (same) this.top = this.log.scrollTop = same.offsetTop - gap; this.follow();
  }
  /** 가장 새 글을 따라가는 중인지, 마지막으로 본 스크롤 자리 */
  private newest = true; private top = 0;
  private bottom() { this.newest = true; this.follow(); }
  /** 가장 새 글이 칸 안에 온전히 보이게 한다. 칸보다 길면 이름과 글을 한 줄로 이어 줄인다 */
  private follow() {
    const last = this.log.lastElementChild as HTMLElement | null; if (!last || !this.log.clientHeight) return; for (const e of this.log.querySelectorAll('.tight')) e.classList.remove('tight');
    if (last.offsetHeight > this.log.clientHeight) last.classList.add('tight'); if (this.newest) this.top = this.log.scrollTop = this.log.scrollHeight;
  }
  private askHide(id: string, name: string) {
    this.ask.hidden = false; const no = button('tg-plain', '그대로 두기', () => { this.ask.hidden = true; });
    this.ask.replaceChildren(el('p', '', `${name}님을 숨길까요? 이 기기에서 글과 모습이 보이지 않습니다.`), button('tg-go', '숨기기', () => { this.me.hide(id, name); this.ask.hidden = true; this.ev.hidden(); this.drawLog(); }), no);
  }
}
