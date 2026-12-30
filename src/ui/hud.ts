import { rideNotes } from './guide';
import { PhotoViewer } from './photos';
import * as THREE from 'three';
import { ARRIVE, certNotice, CertWatch, tellArrive, type CertPoint } from '../core/certs';
import type { RideController } from '../core/controller';
import { elevationAt } from '../core/elevation';
import { lerp, toLocal } from '../core/math';
import type { PlayerState } from '../core/player';
import type { TerrainField } from '../core/terrain-field';
import type { Course } from '../sections/registry';
import type { PoiDef } from '../sections/types';
import type { Rect } from '../world/ground-paint';
import { CourseBar } from './course-bar';
import { clock, km, put } from './format';
import { ROUTES } from '../routes/routes';
import { SpeedPanel } from './speed-panel';
import { trueColor } from './true-color';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
export interface HudEvents { jump(s: number): void; resetTrip(): void; toggleAuto(): void; flatSpeed(kmh: number): void; timeScale(x: number): void; leave(): void }


interface FarLabel { el: HTMLElement; pos: THREE.Vector3; dist: HTMLElement; visible: boolean }

export class Hud {
  private readonly labels: FarLabel[] = [];
  private readonly map = $<HTMLCanvasElement>('#minimap');
  private cardId = '';
  private readonly photos = new PhotoViewer();
  private peaks = false;
  private toastTimer = 0;
  private tick = 0;
  readonly bar = new CourseBar();
  readonly speed: SpeedPanel;

  private course!: Course;
  private certs: CertPoint[] = [];
  private field!: TerrainField;
  private paint!: { canvas: HTMLCanvasElement; rect: Rect };

  constructor(private readonly ev: HudEvents) {
    trueColor($('#btn-map')); trueColor($('#btn-menu')); $('#btn-menu').addEventListener('click', () => this.menu(!!$('#menu').hidden));
    $('#view').addEventListener('pointerdown', () => this.menu(false));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#hud').hidden && !document.querySelector('dialog[open]') && !$('#menu').hidden) { this.menu(false); $('#btn-menu').focus(); } });
    $('.links').addEventListener('click', () => this.menu(false));
    // 지점 설명은 지도를 누를 때만 연다
    $('#btn-map').addEventListener('click', (e) => { this.menu(false); this.showCard(this.cardId ? '' : this.nearest.id); (e.currentTarget as HTMLElement).blur(); });
    const peaks = $<HTMLInputElement>('#peaks'); peaks.addEventListener('change', () => { this.peaks = peaks.checked; peaks.blur(); });
    this.speed = new SpeedPanel({ ...ev, toggleAuto: () => ev.toggleAuto(), flatSpeed: (v) => { ev.flatSpeed(v); this.tick = 0; }, timeScale: (v) => ev.timeScale(v) });
    $('#now').after(this.speed.root, this.bar.root); $('#view').addEventListener('pointerdown', () => this.speed.open(false));
    // 휴대전화에서는 고도 그림의 단추도 속도 단추 안에 접어 둔다
    const small = matchMedia('(pointer: coarse), (max-width: 760px), (max-height: 480px)'), place = () => (small.matches ? this.speed.root : this.bar.head).append(this.bar.zoom); small.addEventListener('change', place); place();
    $('#btn-routes').addEventListener('click', () => { this.menu(false); ev.leave(); });
    $('#t-reset').addEventListener('click', (e) => { ev.resetTrip(); (e.currentTarget as HTMLElement).blur(); });
    $('#card .close').addEventListener('click', () => { this.showCard(''); });
  }
  /** 길가 장소의 한 줄 소개. s 순서로 두고 지나갈 때 한 번 띄운다 */
  private notes: { s: number; text: string; name: string; told: boolean }[] = [];
  private busyUntil = 0;
  private lastS = 0;
  private async loadNotes(course: Course) {
    const { def, route, origin } = course; this.notes = [];
    if (!def.guide) return;
    const list = await rideNotes(def.guide); if (this.course !== course) return;
    // 가이드의 km 는 노선 전체에서 잰 값이라 좌표로 자리를 찾고, 길에서 먼 곳은 가까운 항목과의 차이로 옮긴다
    const hits = list.map((n) => { const h = route.nearest(...toLocal(origin, n.lat, n.lon), 250); return h && h.s > 1 && h.s < route.length - 1 || h && h.d < 60 ? h.s : null; }), base = list.findIndex((_, i) => hits[i] !== null), shift = base < 0 ? null : hits[base]! - list[base].km * 1000;
    this.notes = list.flatMap((n, i) => { const s = hits[i] ?? (shift === null ? NaN : n.km * 1000 + shift); return s >= 0 && s <= route.length ? [{ s, name: n.name, text: n.line, told: false }] : []; }).sort((a, b) => a.s - b.s);
  }
  /** 다른 알림이 떠 있거나 인증센터가 가까우면 기다리고, 그 사이 지나쳐 버리면 띄우지 않는다 */
  private drawNote(p: PlayerState, ride: RideController) {
    const from = Math.abs(p.s - this.lastS) > 400 ? p.s : this.lastS; this.lastS = p.s;
    const fast = p.auto ? ride.timeScale : 1, late = 120 + 40 * fast;
    for (const n of this.notes) {
      const gone = (p.s - n.s) * ride.dir; // 앞에 있으면 음수
      if (Math.abs(p.s - n.s) > 600 + late) n.told = false;
      if (n.told || gone < -60 || (from - n.s) * ride.dir > late) continue;
      if (performance.now() < this.busyUntil || this.certs.some((c) => Math.abs(c.s - p.s) < ARRIVE + 25 * fast)) return;
      n.told = true; this.toast(`${n.name}: ${n.text}`, 4200); return;
    }
  }
  /** 이어 달리기를 기다리는 동안 보일 자동 주행 상태. null 이면 있는 그대로 */
  autoNext: boolean | null = null;
  /** 노선을 고를 때마다 바로가기와 인증센터를 새로 채운다 */
  open(course: Course, certs: CertPoint[], ride: RideController, told?: string[]) {
    this.course = course; this.certs = certs; this.watch = new CertWatch(certs); if (told) this.watch.skip(told); this.nearest = course.def.pois[0]; this.bar.open(course, certs, ride, !!told); this.showCard('');
    $('#places').replaceChildren(...course.def.pois.map((p) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = p.short; b.setAttribute('aria-label', `${p.name}(으)로 바로 이동`);
      b.addEventListener('click', () => { this.showCard(''); this.menu(false); this.ev.jump(p.s); });
      return b;
    }));
    this.speed.apply(); void this.loadNotes(course);
  }
  /** 조각이 바뀌면 땅과 지도 그림을 갈아 끼운다. 좌표의 원점은 노선마다 하나라 그대로다 */
  setWorld(w: { field: TerrainField; mapPaint: { canvas: HTMLCanvasElement; rect: Rect } }) {
    this.field = w.field; this.paint = w.mapPaint;
    const { data } = w.field, { def } = this.course, sat = data.ground?.meta;
    $('#osm-date').textContent = `내려받은 시점: ${this.course.osmTimestamp.slice(0, 10)}`;
    $('#sat').textContent = sat ? ` · ${sat.source.split(' ')[0]}` : '';
    this.labels.splice(0).forEach((l) => l.el.remove());
    const mk = (name: string, x: number, y: number, z: number) => {
      const el = document.createElement('div'), dist = document.createElement('small');
      el.append(name, dist); el.style.opacity = '0'; $('#labels').append(el);
      this.labels.push({ el, dist, pos: new THREE.Vector3(x, y, z), visible: false });
    };
    for (const p of data.vector.peaks) if (def.peaks?.includes(p.n)) mk(p.n, p.p[0], this.field.natural(p.p[0], p.p[1]) + 12, p.p[1]);
    for (const f of def.farLabels) { const [x, z] = toLocal(this.course.origin, f.lat, f.lon); mk(f.name, x, this.field.natural(x, z) + f.lift, z); }
  }
  hide() { $('#hud').hidden = true; $('#labels').hidden = true; $('#cert-label div').style.opacity = '0'; this.autoNext = null; this.menu(false); this.showCard(''); }


  private menu(on: boolean) { $('#menu').hidden = !on; $('#btn-menu').setAttribute('aria-expanded', String(on)); if (on) this.showCard(''); }
  show() { $('#hud').hidden = false; }
  toast(msg: string, ms = 2400, cert = false) {
    this.busyUntil = performance.now() + ms + 400;
    const t = $('#toast'); t.classList.toggle('cert', cert);
    t.textContent = msg; t.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.remove('on'), ms);
  }

  /** 인증센터 알림이 떠 있으면 조금 기다렸다가 알린다 */
  toastNext(msg: string, ms: number, still: () => boolean) {
    const wait = $('#toast').matches('.cert.on') ? Math.min(1800, Math.max(0, this.busyUntil - 400 - performance.now())) : 0;
    this.pending = true; setTimeout(() => { this.pending = false; if (still()) this.toast(msg, ms); }, wait);
  }
  private pending = false;
  /** 알림이나 도장 카드가 아직 보이는가 */
  get telling() { return this.pending || $('#toast').classList.contains('on') || !!document.querySelector('#stamped > *'); }

  private showCard(id: string) {
    if (id === this.cardId) return;
    this.cardId = id;
    const c = $('#card'), p = this.course.def.pois.find((q) => q.id === id);
    c.hidden = !p;
    if (!p) return;
    c.querySelector('h2')!.textContent = p.name;
    c.querySelector('.text')!.textContent = p.text;
    c.querySelector('.approx')!.textContent = p.approx ?? '';
    c.querySelector('.pics')!.replaceChildren(...(p.photos ? [this.photos.button(p.photos)] : []));
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
  }

  private nearest!: PoiDef;
  private watch!: CertWatch;
  /** 오르막 알림: 300m 앞에서 띄우고, 오르는 동안에는 꼭대기까지 남은 거리를 보여 준다 */
  private drawGrade(p: PlayerState, ride: RideController) {
    const pct = Math.round(p.grade * 100), onRoad = Math.abs(p.speed) > 0.3 || p.auto;
    put($('#grade span'), p.walk && onRoad ? '끌고 걷기' : `${pct > 0 ? '오르막' : pct < 0 ? '내리막' : '경사'} ${Math.abs(pct)}%`);
    $('#grade i').style.transform = `skewY(${(-Math.atan(Math.max(-0.15, Math.min(0.15, p.grade)) * 3) * 57.3).toFixed(1)}deg)`;
    put($('#ele'), `고도 ${Math.round(elevationAt(this.course.route, p.s))}m`);
    $('#grade').classList.toggle('up', pct >= 3);
    const c = ride.climbNear(p.s), el = $('#climb'); el.hidden = !c;
    if (!c) return;
    const to = (c.from - p.s) * ride.dir, len = Math.abs(c.to - c.from);
    put(el, to > 5 ? `${km(to)} 앞 오르막, ${km(len)}에 평균 ${(c.avg * 100).toFixed(1)}%` : `오르막 끝까지 ${km(Math.max(10, Math.abs(c.to - p.s)))}`);
  }
  /** 300m 안에 들어온 부스 위에 이름을 띄운다. 가까이 가면 부스의 이름판이 보이므로 지운다 */
  private drawCertLabel(cam: THREE.PerspectiveCamera, w: number, h: number) {
    const el = $('#cert-label div'), c = this.bar.next; let on = false;
    if (c && !this.bar.here) {
      const y = this.field.height(c.x, c.z) + 2.7, d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z), v = this.v.set(c.x, y, c.z).project(cam);
      const X = ((v.x + 1) / 2) * w, Y = ((1 - v.y) / 2) * h;
      on = d > 14 && d < 300 && v.z < 1 && X > 70 && X < w - 70 && Y > 150 && Y < h * 0.75;
      if (on) { el.firstElementChild!.textContent = c.name; el.style.transform = `translate(${X}px, ${Y}px) translate(-50%, -100%)`; }
    }
    el.style.opacity = on ? '1' : '0';
  }
  private drawTrip(p: PlayerState, ride: RideController) {
    this.bar.update(p, ride); this.drawGrade(p, ride);
    put($('#t-dist'), km(ride.trip.dist)); put($('#t-time'), clock(ride.trip.sec));
    const hit = this.watch.update(p.s); if (hit) { this.toast(certNotice(hit, ride.dir), 4000, true); tellArrive(hit, ROUTES.find((r) => r.section === this.course.def.id)?.id ?? this.course.def.id); }
    if (this.autoNext === null) this.drawNote(p, ride);
    const { pois } = this.course.def; this.nearest = pois.reduce((a, q) => (Math.abs(q.s - p.s) < Math.abs(a.s - p.s) ? q : a));
    const d = Math.abs(this.nearest.s - p.s);
    $('#btn-map').classList.toggle('near', d < (this.nearest.id === 'bukhangang-bridge' ? 260 : 90));
    const open = this.cardId && pois.find((q) => q.id === this.cardId); if (open && Math.abs(open.s - p.s) > 700 && open !== this.nearest) this.showCard('');
  }

  update(p: PlayerState, ride: RideController, camera: THREE.PerspectiveCamera, w: number, h: number) {
    const kmh = Math.round(Math.abs(p.speed) * 3.6);
    put($('#speed b'), String(kmh)); this.speed.sync(this.autoNext ?? p.auto, ride.timeScale);
    if (this.tick % 6 === 0) this.drawTrip(p, ride);
    this.tick++;
    if (this.tick % 3 === 0) this.drawMap(p);
    this.drawCertLabel(camera, w, h);
    this.drawLabels(camera, w, h);
  }

  private readonly v = new THREE.Vector3();
  private cardBox: DOMRect | null = null;
  private drawLabels(cam: THREE.PerspectiveCamera, w: number, h: number) {
    if (this.tick % 10 === 0) this.cardBox = this.cardId ? $('#card').getBoundingClientRect() : null;
    const box = this.cardBox;
    $('#labels').hidden = !this.peaks; if (!this.peaks) return;
    this.labels.forEach((l, i) => {
      const d = cam.position.distanceTo(l.pos);
      if ((this.tick + i * 7) % 30 === 0) {
        l.visible = d > 250;
        for (let k = 1; k < 40 && l.visible; k++) {
          const t = k / 40, x = lerp(cam.position.x, l.pos.x, t), z = lerp(cam.position.z, l.pos.z, t);
          if (this.field.natural(x, z) > lerp(cam.position.y, l.pos.y, t) + 2) l.visible = false;
        }
        l.dist.textContent = `${(d / 1000).toFixed(1)}km`;
      }
      const v = this.v.copy(l.pos).project(cam);
      const on = l.visible && v.z < 1 && Math.abs(v.x) < 0.96 && v.y < 0.86 && v.y > -0.5 && !(v.x > 1 - 420 / w && v.y > 1 - 540 / h)
        && !(box && ((v.x + 1) / 2) * w < box.right + 36 && ((1 - v.y) / 2) * h < box.bottom + 60);
      l.el.style.opacity = on ? '1' : '0';
      if (on) l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
    });
  }

  /** 같이 달리는 다른 사람. 노선 거리(m)와 옷 색 */
  others: { s: number; color: string }[] = [];
  private drawMap(p: PlayerState) {
    const g = this.map.getContext('2d')!, S = this.map.width, R = 420, k = S / (R * 2), { canvas, rect } = this.paint, m = canvas.width / rect.w;
    const X = (x: number) => (x - p.x) * k + S / 2, Z = (z: number) => (z - p.z) * k + S / 2;
    g.fillStyle = '#7fa7b8'; g.fillRect(0, 0, S, S);
    g.drawImage(canvas, 0, 0, rect.w * m, rect.h * m, X(rect.x), Z(rect.z), rect.w * k, rect.h * k);
    const r = this.course.route;
    g.lineJoin = g.lineCap = 'round';
    for (const [lw, col] of [[17, '#fff'], [10, '#1d5fa8']] as const) {
      g.beginPath();
      for (let s = Math.max(0, p.s - 1500), first = true; s <= Math.min(r.length, p.s + 1500); s += 20, first = false) { const q = r.at(s); if (first) g.moveTo(X(q.x), Z(q.z)); else g.lineTo(X(q.x), Z(q.z)); }
      g.lineWidth = lw; g.strokeStyle = col; g.stroke();
    }
    for (const poi of this.course.def.pois) {
      const q = r.at(poi.s), x = X(q.x), y = Z(q.z);
      if (x < -20 || y < -20 || x > S + 20 || y > S + 20) continue;
      g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1d5fa8'; g.stroke();
    }
    // 인증센터: 부스 자리의 붉은 네모. 지도 밖이면 다음 센터만 가장자리에 작게 둔다
    for (const c of this.certs) {
      let x = X(c.x) - S / 2, y = Z(c.z) - S / 2; const far = Math.hypot(x, y) / (S / 2 - 24), a = far > 1 ? 9 : 13;
      if (far > 1) { if (c !== this.bar.next) continue; x /= far; y /= far; }
      g.beginPath(); g.roundRect(x + S / 2 - a, y + S / 2 - a, a * 2, a * 2, 5); g.fillStyle = '#c4262f'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
    }
    // 다른 사람: 옷 색의 점. 늘 노선 위에 둔다. 지도 밖이면 앞뒤로 가장 가까운 한 사람씩만 가장자리에 작게 둔다.
    // 이 축척에서 100m 안은 내 화살표보다 짧아 앞뒤가 보이지 않으므로, 가까운 사람은 노선을 따라 화살표 끝까지 앞이나 뒤로 밀어 그린다(10m → 105m, 200m → 209m)
    const edge = [1, -1].map((d) => this.others.reduce<{ s: number } | null>((a, o) => ((o.s - p.s) * d > 0 && (!a || Math.abs(o.s - p.s) < Math.abs(a.s - p.s)) ? o : a), null));
    for (const o of this.others) {
      const d = o.s - p.s, q = r.at(Math.max(0, Math.min(r.length, p.s + Math.max(-1, Math.min(1, d / 5)) * Math.cbrt(Math.abs(d) ** 3 + 105 ** 3))));
      let x = X(q.x) - S / 2, y = Z(q.z) - S / 2; const far = Math.hypot(x, y) / (S / 2 - 22); if (far > 1) { if (!edge.includes(o)) continue; x /= far; y /= far; }
      g.beginPath(); g.arc(x + S / 2, y + S / 2, far > 1 ? 10 : 15, 0, 7); g.fillStyle = o.color; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
    }
    g.save(); g.translate(S / 2, S / 2); g.rotate(Math.PI - p.heading);
    g.beginPath(); g.moveTo(0, -27); g.lineTo(19, 20); g.lineTo(0, 11); g.lineTo(-19, 20); g.closePath();
    g.fillStyle = '#f2b632'; g.strokeStyle = '#16283a'; g.lineWidth = 4; g.stroke(); g.fill(); g.restore();
  }
}
