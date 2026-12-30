import type * as THREE from 'three';
import type { RiderAssets } from '../avatar/rider';
import type { PlayerState } from '../core/player';
import type { Route } from '../core/route';
import type { TerrainField } from '../core/terrain-field';
import { colorOf, Crowd } from './crowd';
import { homeLink, type FromServer, type Link, type Who } from './link';
import { Me } from './me';
import { Panel } from './panel';

/** 달리는 화면이 한 프레임마다 알려 주는 것 */
export interface RideFrame { section: string; me: PlayerState; dir: 1 | -1; /** 배속까지 넣은 빠르기(m/s) */ speed: number; route: Route; field: TerrainField; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; assets: RiderAssets }
/** 작은 지도에 찍을 다른 사람. s 는 노선 거리(m) */
export interface Dot { s: number; color: string }
export interface Companion { frame(f: RideFrame): void; /** 같은 노선을 달리는 다른 사람들. 숨긴 사람은 뺀다 */ dots(): Dot[]; /** 달리는 화면을 나갔다 */ gone(): void }

/** 자리를 보내는 간격(초): 달릴 때, 멈췄을 때. 시작 화면의 사람 수를 묻는 간격 */
const MOVING = 2, STILL = 15, COUNT = 30;

/** 같이 달리기. 서버에 닿을 때만 화면에 나타나고, 닿지 않으면 아무것도 바꾸지 않는다 */
export class Together implements Companion {
  private readonly me = new Me(); private readonly crowd: Crowd; private readonly panel: Panel; private readonly names = new Map<string, string>();
  private riding: RideFrame | null = null; private joined = false; private up = false; private alive = false; private last = { t: 0, s: 0, r: '', d: 1, still: true }; private listed = 0; private counted = 0;
  /** counts: 시작 화면에 노선(구간 id)마다의 사람 수를 건다. 알 수 없으면 빈 것을 준다 */
  constructor(private readonly link: Link, private readonly home: HTMLElement, private readonly counts: (rooms: Record<string, number>) => void) {
    const hud = document.querySelector<HTMLElement>('#hud')!; this.crowd = new Crowd(document.querySelector<HTMLElement>('#cert-label')!);
    this.panel = new Panel(hud, this.me, {
      join: (name) => { this.me.name = name; this.me.mode = 'together'; this.panel.show('run'); this.join(); }, alone: () => { this.me.mode = 'alone'; this.part(); this.panel.toggle(false); this.panel.show('run'); this.counts({}); },
      say: (m) => this.link.send({ t: 'say', m }), name: (name) => { this.me.name = name; this.link.send({ t: 'name', name }); }, hidden: () => { this.hear(this.near); this.listed = 0; }, opened: () => { this.listed = 0; },
    });
    this.panel.button.hidden = true; setInterval(() => this.tick(), 1000); void this.count();
  }

  frame(f: RideFrame) {
    const was = this.riding; this.riding = f; if (!was) this.enter(); else if (was.section !== f.section) { this.near = []; this.who = []; this.names.clear(); this.crowd.clear(); this.panel.setWho(0, []); this.last.t = 0; this.tick(); } // 다음 노선으로 이어 달렸다
    if (this.joined) this.crowd.frame(f);
    if (this.asking !== null && Math.abs(f.me.s - this.asking) > 25 && !this.panel.typing) { this.asking = null; if (this.me.mode === null) this.panel.toggle(false); }
    const now = performance.now(); if (now - this.listed > 1000) { this.listed = now; this.panel.drawPeople((id) => this.crowd.at(id), f.me.s, f.dir); }
  }
  dots() { return this.who.filter(([id]) => !this.me.hides(id)).map(([id, , s]) => ({ s: this.crowd.at(id) ?? s, color: colorOf(id) })); }
  gone() { this.riding = null; this.part(); this.panel.toggle(false); this.counted = 0; }

  /** 달리기 시작. 서버가 켜져 있을 때만 단추를 보인다. 처음이면 별명과 알림을 먼저 보이고, 고르기 전에는 아무것도 보내지 않는다 */
  private enter() { if (this.me.mode === 'together') this.join(); else if (this.alive) this.offer(); else void this.link.pulse().then((p) => { if (p.on) { this.alive = true; if (this.riding && !this.joined) this.offer(); } }); }
  private offer() { this.panel.button.hidden = false; if (this.me.mode !== null) return; this.panel.show('first'); if (!this.me.asked) { this.me.asked = true; this.panel.toggle(true); this.asking = this.riding?.me.s ?? null; } }
  /** 처음 알림을 스스로 연 자리. 고르지 않고 달려 나가면 접는다. 다시 스스로 뜨지 않고, 단추로 열 수 있다 */
  private asking: number | null = null;
  private join() {
    if (this.joined || !this.riding) return; this.joined = true; this.last.t = 0;
    this.link.open(() => ({ key: this.me.key, name: this.me.name }), (m) => this.got(m), (up) => { this.up = up; this.panel.state(up); if (up) { this.alive = true; this.panel.button.hidden = false; this.last.t = 0; } else { this.who = []; this.names.clear(); this.crowd.clear(); } });
  }
  private part() { if (!this.joined) return; this.joined = this.up = false; this.link.close(); this.names.clear(); this.near = []; this.who = []; this.crowd.clear(); this.panel.state(false); }

  private who: Who[] = [];
  private near: Extract<FromServer, { t: 'near' }>['p'] = [];
  private hear(p: typeof this.near) { this.near = p; this.crowd.hear(p.filter((x) => !this.me.hides(x[0])), this.names); }
  private got(m: FromServer) {
    switch (m.t) {
      case 'you': this.me.name = m.name; this.panel.welcome(m.id, m.chat, m.log); break;
      case 'name': this.me.name = m.name; break;
      case 'near': this.hear(m.p); break;
      case 'who': this.who = m.p; this.names.clear(); for (const [id, name] of m.p) this.names.set(id, name); this.crowd.rename(this.names); this.panel.setWho(m.n, m.p); this.listed = 0; break;
      case 'say': this.panel.add(m); break; case 'del': this.panel.remove(m.i); break; case 'chat': this.panel.setChat(m.on); break;
      case 'no': this.panel.refuse(m.why, m.wait);
    }
  }
  private tick() { if (this.up && this.riding) this.report(this.riding); if (!this.riding && this.home.isConnected && !this.home.hidden && !document.hidden && this.me.mode !== 'alone' && performance.now() - this.counted > COUNT * 1000) void this.count(); }
  /** 노선 거리, 빠르기, 방향만 보낸다. 멈춰 있으면 드물게 보낸다 */
  private report(f: RideFrame) {
    const now = performance.now(), l = this.last, sec = (now - l.t) / 1000, went = Math.abs(f.me.s - l.s), fresh = !l.t || l.r !== f.section || l.d !== f.dir;
    // 계획 화면을 열었거나 다른 탭에 가 있으면 속도가 남아 있어도 멈춘 것이다. 실제로 나아간 거리로 가린다
    const v = document.hidden || (!fresh && went < 0.3) ? 0 : Math.min(f.speed, 390), still = v < 0.3; // 출발하거나 멈춘 때는 바로 알린다
    if (!fresh && still === l.still && sec < MOVING - 0.1) return; if (!fresh && still && l.still && went < 1 && sec < STILL) return;
    if (this.link.send({ t: 'at', r: f.section, s: Math.round(f.me.s), v: Math.round(v * 10) / 10, d: f.dir })) this.last = { t: now, s: f.me.s, r: f.section, d: f.dir, still };
  }

  private async count() { this.counted = performance.now(); if (this.me.mode === 'alone') return; const p = await this.link.pulse(); this.alive = p.on; this.counts(p.on ? p.rooms : {}); }
}
export const together = (url: string, home: HTMLElement, counts: (rooms: Record<string, number>) => void) => new Together(homeLink(url), home, counts);
