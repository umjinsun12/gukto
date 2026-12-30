import * as THREE from 'three';
import { loadRider, RiderView, type Figure } from './avatar/rider';
import { ChaseCamera } from './camera';
import { placeCerts, type CertPoint } from './core/certs';
import { RideController } from './core/controller';
import { Handover } from './core/handover';
import { Pace } from './core/pace';
import { raiseHill } from './core/grade';
import { createPlayer, PlayerStore } from './core/player';
import { InputHub } from './input/input';
import { Pipeline } from './render/pipeline';
import { HIGH, LOW, type Tier } from './render/tier';
import { CERT_CENTERS } from './sections/cert-centers';
import { nextRoute, routeOf, shortName } from './routes/order';
import { findSection, openCourse, type Course } from './sections/registry';
import type { SectionDef } from './sections/types';
import { Hud } from './ui/hud';
import { COMMON, received, whatFailed } from './core/loads';
import type { LoadBar, Progress } from './ui/loading';
import { HandoverPanel } from './ui/handover';
import { fronts } from './world/landmarks';
import { reach, Stage } from './world/stage';
import { sweep, turn } from './core/shelf';
import { forgetBuildingKits } from './world/buildings-kit';
import { loadAssets, type Assets } from './world/world';
import type { Companion } from './together';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

/** 시작 화면에서 고른 자리를 미리 지어 둔 것 */
interface Wish { id: string; /** 출발 자리. 없으면 구간이 정한 처음 자리 */ s?: number; course: Course | null; stage: Stage | null; closed: boolean; done: Promise<void> }

export interface RideEvents { bar: LoadBar; paused(): boolean; leave(): void; /** 이어 달려 다른 노선에 들어섰다 */ moved(section: string): void }
interface Session { def: SectionDef; course: Course; stage: Stage; ride: RideController; chase: ChaseCamera; certs: CertPoint[] }
/** 이어 달릴 때 그대로 넘기는 것. 속도와 배속은 속도판이 들고 있다. told 는 앞 노선 끝에서 이미 알린 인증센터 */
interface Carry { trip: { dist: number; sec: number }; auto: boolean; told: string[] }
/** 미리 받아 둔 다음 노선. blocked 면 맞닿는 쪽 끝이 아직 열리지 않아 이어 갈 수 없다 */
interface Upcoming { key: string; name: string; closed: boolean; stage: Stage | null; course: Course | null; at: number; blocked: boolean; failed: boolean; error?: unknown; done: Promise<void> }

/** 3D 주행 화면. 그리는 장치와 나무·하늘은 한 번만 만들고, 노선은 고를 때마다 갈아 끼운다. */
export class Ride {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly tier: Tier;
  private readonly pipeline: Pipeline;
  private readonly camera = new THREE.PerspectiveCamera(58, 1, 0.3, 15000);
  private readonly input: InputHub;
  private readonly hud: Hud;
  private readonly players = new PlayerStore('local');
  private readonly views = new Map<string, Figure>();
  private readonly timer = new THREE.Timer();
  private readonly maxRatio: number;
  private ratio: number;
  private detail = 1;
  private slow = 0; private fast = 0; private tick = 0; private jumping = false; /** 덜 지은 길 앞에서 늦춘 몫(1 이면 그대로)과 늦추기 앞의 속도, 화면에 보인 속도 */ private ease = 1; private full = 0; private shown = 0; private told = '';
  private assets: Promise<[Assets, Awaited<ReturnType<typeof loadRider>>]> | null = null;
  private wish: Wish | null = null;
  private got = false;
  private riderAssets!: Awaited<ReturnType<typeof loadRider>>;
  private on: Session | null = null;
  private readonly panel: HandoverPanel;
  private next: Upcoming | null = null;
  /** 노선 끝에 닿아 다음 노선을 기다리는 중 */
  private handover: Handover | null = null;
  private retryAt = 0;
  // 사진과 같은 자리에서 비교 화면을 찍을 때만 쓴다
  private readonly probe: { pose: { p: [number, number, number]; yaw: number; pitch: number; fov: number } | null } = { pose: null };
  private readonly stats = { frames: 0, time: 0, fps: 0, worst: 0, calls: 0, triangles: 0 };

  constructor(private readonly ev: RideEvents) {
    const params = new URLSearchParams(location.search), mobile = matchMedia('(pointer: coarse)').matches, canvas = $<HTMLCanvasElement>('#view');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.info.autoReset = false; r.debug.checkShaderErrors = import.meta.env.DEV; // 셰이더 글을 되묻는 일이 첫 화면에서 0.3초를 쓴다
    this.tier = (params.get('tier') ?? (mobile || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high')) === 'low' ? LOW : HIGH;
    this.pipeline = new Pipeline(r, this.tier);
    this.ratio = this.maxRatio = Math.min(devicePixelRatio, this.tier.maxRatio);
    r.setPixelRatio(this.ratio);
    this.input = new InputHub(canvas, $('#stick'), $('#stick i'));
    // 플레이어: 지금은 나 혼자지만 저장소와 아바타는 여러 명을 전제로 한다
    this.players.upsert(createPlayer('local', '나', '', '#d9482b'));
    this.hud = new Hud({
      jump: (s) => void this.jump(s), toggleAuto: () => this.setAuto(!this.me.auto), resetTrip: () => this.on?.ride.resetTrip(), leave: () => this.ev.leave(),
      flatSpeed: (v) => { if (this.on) this.on.ride.flatKmh = v; }, timeScale: (v) => { if (this.on) { this.on.ride.timeScale = v; this.on.chase.follow = 3.4 + v * 0.6; } },
    });
    this.panel = new HandoverPanel($('#hud'), { stop: () => { this.stopHere(); this.hud.toast('여기서 멈췄습니다'); }, go: () => this.handover?.skip() });
    this.input.onKey = (code, big) => {
      if (!this.on || this.ev.bar.open || document.querySelector('dialog[open]') || this.ev.paused()) return;
      if (code === 'KeyE') this.setAuto(!this.me.auto);
      // - + 는 평지 속도, [ ] 는 빨리 감기
      const { speed } = this.hud, bump: -1 | 0 | 1 = code === 'Minus' || code === 'NumpadSubtract' ? -1 : code === 'Equal' || code === 'NumpadAdd' ? 1 : 0, wind = code === 'BracketLeft' ? -1 : code === 'BracketRight' ? 1 : 0;
      if (bump) speed.bumpFlat(bump, big);
      if (wind) { if (this.me.auto) speed.bumpScale(wind); else this.hud.toast('빨리 감기는 자동 주행(E)을 켜면 쓸 수 있습니다'); }
      const n = /^Digit([1-9])$/.exec(code), poi = n && this.on.def.pois[+n[1] - 1];
      if (poi) void this.jump(poi.s);
    };
    addEventListener('resize', () => this.resize());
    this.timer.connect(document);
  }

  /** 같이 달리기. 없으면 혼자 달린다 */
  friends: Companion | null = null;
  get me() { return this.players.local; }
  flatKmh() { return this.hud.speed.flat; }

  /** 노선을 연다. s 를 주지 않으면 처음 자리에서 출발한다 */
  async open(id: string, s?: number) {
    this.close(); this.resize(); this.ahead(id, s, new Pace(60));
    const w = this.wish!;
    try {
      await w.done; const { course, stage } = w, at = s ?? course!.def.startS;
      await Promise.all([stage!.prepare(at, true), this.common()]); if (w.closed) return;
      this.wish = null; this.enter(course!, stage!, at);
    } catch (e) { this.forget(); throw e; }
  }
  /** 모든 노선이 함께 쓰는 자료: 하늘, 바닥 사진, 나무와 시설 모형, 탄 사람. 시작 화면이 뜨면 미리 받는다 */
  common() {
    return (this.assets ??= Promise.all([loadAssets(this.tier, this.renderer, true), loadRider(import.meta.env.BASE_URL)]).then((a) => { this.riderAssets = a[1]; this.kept = a[0].keep; this.got = true; return a; }).catch((e) => { this.assets = null; throw e; }));
  }
  /** 건물 모형을 받아 둔 노선 */
  private kitsOf = ''; private kept?: Set<unknown>;
  /** 시작 화면에서 고른 자리의 첫 조각을 미리 짓는다. 같은 조각 안에서 자리만 옮기면 그대로 두고, 다른 조각이나 노선이면 앞의 것을 버린다 */
  ahead(id: string, s?: number, pace = new Pace(24, true)) {
    if (this.on) return; if (this.wish?.id !== id) this.forget(); if (this.kitsOf !== id) { this.kitsOf = id; forgetBuildingKits(this.kept); turn(); }
    const go = (w: Wish) => {
      const c = w.course!, at = w.s ?? c.def.startS;
      if (w.stage && w.stage.building !== w.stage.partAt(at)) { w.stage.dispose(); w.stage = null; }
      w.stage ??= this.stageOf(c); w.stage.onBuilt = (n) => { if (this.wish === w && this.kept) { sweep(this.kept); this.unload(n.scene, this.kept); } }; w.stage.warm(at, pace, true);
    };
    if (this.wish) { this.wish.s = s; if (this.wish.course) go(this.wish); return; }
    const w: Wish = this.wish = { id, s, course: null, stage: null, closed: false, done: Promise.resolve() };
    w.done = (async () => { const def = await findSection(id); if (!def) throw new Error(`없는 구간: ${id}`); const c = await openCourse(def); this.hill(c); if (!w.closed) { w.course = c; go(w); } })();
    w.done.catch((e) => { console.info('미리 짓지 못했습니다', e); if (this.wish === w) this.forget(); });
  }
  /** 함께 쓰는 모형 가운데 이 세상에 서지 않은 것은 그래픽 장치에 올린 사본만 내린다. 자료는 남아 있어 다음에 그릴 때 저절로 다시 올라간다 */
  private unload(scene: THREE.Scene, kept: Set<unknown>) {
    // 꼭짓점 자료를 나눠 쓰는 다른 모형이 서 있으면 두어야 한다
    const live = new Set<unknown>(), parts = (g: THREE.BufferGeometry) => [g, g.index, ...Object.values(g.attributes)]; scene.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) for (const x of parts(g)) if (x) live.add(x); });
    for (const x of kept) if (x instanceof THREE.BufferGeometry && !parts(x).some((q) => live.has(q))) x.dispose();
  }
  /** 미리 짓던 것을 버린다 */
  forget() { const w = this.wish; if (!w) return; this.wish = null; w.closed = true; w.stage?.dispose(); }
  /** 시작을 누르고 기다리는 동안 막대에 보일 진행 */
  get progress(): Progress { const q = this.wish?.stage?.progress ?? { k: 0, text: '길 받는 중' }, c = this.got ? 1 : Math.min(0.97, received() / COMMON); return { k: 0.2 * c + (this.wish?.course ? 0.03 : 0) + 0.77 * q.k, text: this.got ? q.text : '나무와 하늘 받는 중' }; }
  private hill(course: Course) { const hill = new URLSearchParams(location.search).get('hill'); if (hill) raiseHill(course.route, hill); } // 시험용 언덕
  private stageOf(course: Course) { return new Stage(course, this.tier, this.renderer, async () => (await Promise.all([this.common(), this.fonts(course.def)]))[0][0], this.camera); }

  /** 안내판 글자를 그리기 전에 글꼴을 받아 둔다 */
  private fonts(def: SectionDef) {
    const glyphs = [...new Set(def.pois.map((p) => p.name).join('') + def.landmarks.map((l) => l.name).join('') + CERT_CENTERS.map((c) => c.name + c.en).join('') + '자전거국토종주인증센터길수첩에도장을찍어주세요' + '종점까지구간팔당0123456789.km')].join('');
    return Promise.race([Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 40px "IBM Plex Sans KR"`, glyphs))), new Promise((r) => setTimeout(r, 2500))]).catch(() => null);
  }

  /** 준비가 끝난 노선을 화면에 건다. carry 가 있으면 앞 노선에서 이어 달리는 것이다 */
  private enter(course: Course, stage: Stage, at: number, carry?: Carry) {
    const { def } = course, certs = placeCerts(course.route, course.origin, CERT_CENTERS);
    const w = stage.world, ride = new RideController(course.route, w.field, w.obstacle), chase = new ChaseCamera(this.camera, w.field), me = this.me;
    this.on = { def, course, stage, ride, chase, certs }; this.retryAt = 0;
    if (carry) Object.assign(ride.trip, carry.trip);
    me.sectionId = def.id; me.auto = false;
    ride.onAutoEnd = (why) => { if (why === 'finish') this.arrive(true); else this.hud.toast('직접 조작으로 바꿨습니다'); };
    ride.onArrive = () => this.arrive(false);
    this.hud.open(course, certs, ride, carry?.told);
    stage.onSwap = (n) => { ride.setWorld(n.field, n.obstacle); chase.setField(n.field); this.hud.setWorld(n); for (const v of this.views.values()) n.scene.add(v.group); if (this.detail < 1) n.detail(this.detail); this.expose(); };
    stage.onSwap(w);
    ride.teleport(me, at);
    if (!carry) this.input.yaw = this.input.pitch = 0; this.input.enabled = true;
    chase.snap(me);
    if (carry) { chase.update(me, this.input, 1); if (carry.auto) ride.setAuto(me, true); } // 보던 거리와 방향, 자동 주행을 그대로 잇는다
    this.slow = -2; this.fast = 0; // 첫 몇 초는 풀과 셰이더를 만드느라 늦을 수 있어 세지 않는다
    this.hud.show();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  /** passing 이면 다음 노선으로 갈아타는 중이라 같이 달리기의 연결을 끊지 않는다 */
  close(passing = false) {
    const o = this.on; this.stopHere(); this.dropNext(); if (!o) return;
    this.on = null; this.input.enabled = false; this.probe.pose = null; this.renderer.setAnimationLoop(null);
    this.hud.hide();
    if (!passing) this.friends?.gone(); for (const v of this.views.values()) v.group.removeFromParent();
    o.stage.dispose();
    delete (window as { __gukto?: unknown }).__gukto;
  }

  private get speedNow() { return Math.abs(this.me.speed) * (this.me.auto ? this.on!.ride.timeScale : 1); }

  /** 노선의 끝이나 시작에 닿았다. 이어 갈 노선이 있으면 알림 뒤에 세기 시작한다 */
  private arrive(auto: boolean) {
    const o = this.on!, { dir } = o.ride, r = routeOf(o.def.id), name = r ? shortName(r) : '', still = () => this.on === o;
    if (o.course.short && dir > 0) { this.hud.toastNext(`여기까지 만들었습니다.${name ? ` ${name}의 나머지는 만드는 중입니다` : ''}`, 5000, still); return; }
    this.hud.toastNext(name ? `${name} ${dir > 0 ? '끝' : '시작점'}에 도착했습니다` : '구간 끝에 도착했습니다', 2400, still);
    const n = nextRoute(o.def.id, dir); if (!n) return;
    this.handover = new Handover(auto); this.hud.autoNext = auto;
    if (this.next?.failed) this.dropNext();
    this.next ??= this.fetchNext(n.section, shortName(n), dir);
  }
  /** 이어 가지 않고 이 자리에 남는다 */
  private stopHere() { this.handover = null; this.hud.autoNext = null; this.panel.hide(); }

  /** 다음 노선의 중심선을 받고 첫 조각을 천천히 만들기 시작한다. 마지막 조각에서는 "다음 조각" 자리가 비어 있어, 그때도 들고 있는 것은 두 조각뿐이다 */
  private fetchNext(section: string, name: string, dir: 1 | -1): Upcoming {
    const n: Upcoming = { key: `${section}/${dir}`, name, closed: false, stage: null, course: null, at: 0, blocked: false, failed: false, done: Promise.resolve() };
    n.done = (async () => {
      try {
        const def = await findSection(section); if (!def) throw new Error(`없는 구간: ${section}`);
        const course = await openCourse(def); this.hill(course); if (n.closed) return;
        n.course = course; n.at = dir > 0 ? 6 : course.route.length - 6;
        if (dir < 0 && course.short) { n.blocked = true; return; }
        n.stage = this.stageOf(course); n.stage.warm(n.at);
      } catch (e) { n.failed = true; n.error = e; console.error(e); }
    })();
    return n;
  }
  private dropNext() { const n = this.next; if (!n) return; this.next = null; n.closed = true; n.stage?.dispose(); }

  /** 끝이 가까우면 다음 노선을 미리 받고, 돌아서거나 멀어지면 버린다 */
  private prefetch() {
    const { def, course, stage, ride } = this.on!, n = course.short && ride.dir > 0 ? null : nextRoute(def.id, ride.dir), left = (ride.goal - this.me.s) * ride.dir, ahead = reach(this.speedNow);
    if (this.next && (this.next.key !== `${n?.section}/${ride.dir}` || left > ahead + 600)) this.dropNext();
    // 끝에 닿아 이어 가려는 중이면 버리지 않는다. pass 가 받지 못한 까닭을 알린다
    if (this.next?.failed && !this.handover) { this.dropNext(); this.retryAt = performance.now() + 8000; }
    if (!n || this.next || left > ahead || !stage.idle || stage.index !== stage.partAt(ride.goal) || performance.now() < this.retryAt) return;
    this.next = this.fetchNext(n.section, shortName(n), ride.dir);
  }

  private stepHandover(dt: number) {
    const h = this.handover!, n = this.next; if (!n) { this.stopHere(); return; }
    if (n.blocked) { this.stopHere(); this.hud.toastNext(`${n.name}은 이쪽 끝까지 아직 만들지 않아 여기서 멈춥니다`, 5000, () => true); return; }
    if (h.update(dt, this.hud.telling) && h.phase === 'count') this.panel.show(n.name);
    if (h.phase === 'count') this.panel.draw(h); else if (h.phase === 'go') void this.pass();
  }

  /** 화면을 덮고 다음 노선으로 갈아탄다. 다음 노선이 준비된 뒤에 앞 노선을 버리므로, 받지 못하면 앞 노선에 그대로 남는다 */
  private async pass() {
    const o = this.on!, h = this.handover!, n = this.next!, fade = $('#fade'); if (this.jumping) return;
    this.jumping = true; fade.classList.add('on'); if (!n.stage?.warmed) this.ev.bar.show(`다음 노선: ${n.name}`, () => { const q = n.stage?.progress ?? { k: 0, text: '길 받는 중' }; return { ...q, k: (n.course ? 0.05 : 0) + 0.95 * q.k }; });
    try {
      await Promise.all([n.done, new Promise((r) => setTimeout(r, 300))]);
      if (this.on !== o) return;
      if (n.blocked) return; // 다음 프레임의 stepHandover 가 알린다
      if (!n.stage || !n.course) throw new Error('다음 노선을 받지 못했습니다');
      await n.stage.prepare(n.at);
      if (this.on !== o) return;
      const { me } = this, carry = { trip: { ...o.ride.trip }, auto: h.auto, told: o.certs.filter((c) => Math.abs(c.s - me.s) < 300).map((c) => c.def.id) };
      this.next = null; this.close(true); this.enter(n.course, n.stage, n.at, carry); this.ev.moved(n.course.def.id); this.ev.bar.hide();
    } catch (e) {
      console.error(e); if (this.on === o) { this.stopHere(); this.dropNext(); this.retryAt = performance.now() + 8000; this.ev.bar.show(`다음 노선: ${n.name}`, () => ({ k: 0, text: '' })); this.ev.bar.fail(whatFailed(n.error ?? e), [{ text: '다시 시도', run: () => this.again(h.auto) }, { text: '여기 남기', run: () => {} }]); }
    } finally { if (this.on !== o || n.blocked) this.ev.bar.hide(); fade.classList.remove('on'); this.jumping = false; }
  }

  /** 받지 못한 다음 노선을 지금 다시 받는다 */
  private again(auto: boolean) { if (!this.on) return; this.retryAt = 0; this.arrive(auto); }

  private setAuto(on: boolean) {
    // 다음 노선을 기다리는 동안에는 이어진 뒤의 자동 주행을 고른다
    if (this.handover) { this.handover.auto = this.hud.autoNext = !this.handover.auto; return; }
    this.on?.ride.setAuto(this.me, on); this.hud.toast(on ? '자동 주행을 시작합니다' : '자동 주행을 껐습니다');
  }

  private async jump(to: number) {
    const o = this.on; if (this.jumping || !o) return;
    this.jumping = true;
    const auto = this.handover?.auto ?? this.me.auto, s = Math.max(6, to - 45), fade = $('#fade'), far = o.stage.partAt(s) !== o.stage.index; this.stopHere();
    fade.classList.add('on'); if (far) this.ev.bar.show('고른 곳으로 가는 중', () => o.stage.progress);
    try {
      await Promise.all([o.stage.prepare(s), new Promise((r) => setTimeout(r, 300))]);
      if (this.on !== o) return;
      o.ride.teleport(this.me, s);
      this.me.auto = auto; this.input.yaw = this.input.pitch = 0; o.chase.snap(this.me); this.slow = -1;
      this.ev.bar.hide();
    } catch (e) { console.error(e); if (this.on === o) this.ev.bar.fail(whatFailed(e), [{ text: '다시 시도', run: () => void this.jump(to) }, { text: '그대로 있기', run: () => {} }]); } finally { if (this.on !== o) this.ev.bar.hide(); fade.classList.remove('on'); this.jumping = false; }
  }

  private resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight; this.camera.fov = this.camera.aspect < 0.8 ? 66 : 56;
    this.camera.updateProjectionMatrix();
    this.pipeline.resize();
  }
  // 캔버스 크기를 바꾸면 그림이 지워지므로 다음 프레임을 그리기 직전에 바꾼다. 한 프레임에 장면을 두 번 그리지 않는다
  private rescaled = false;
  private rescale() { this.rescaled = false; this.renderer.setPixelRatio(this.ratio); this.pipeline.resize(); }

  private syncRiders() {
    const { def, stage } = this.on!, seen = new Set<string>(), here = new Set([...this.players.all()].map((p) => p.id));
    for (const p of this.players.all()) {
      if (p.sectionId !== def.id) continue;
      const { id } = p; seen.add(id);
      let v = this.views.get(id);
      if (!v) { v = new RiderView(p.jersey, this.riderAssets); this.views.set(id, v); }
      if (v.group.parent !== stage.world.scene) stage.world.scene.add(v.group);
      v.update(p);
    }
    for (const [id, v] of this.views) if (!seen.has(id)) { v.group.removeFromParent(); if (!here.has(id)) this.views.delete(id); }
  }

  /** 한 프레임 달린다. 앞길을 아직 짓는 중이면 그 앞에서 천천히 멈추고, 다 지으면 천천히 제 속도로 돌아온다 */
  private roll(dt: number) {
    const { stage, ride } = this.on!, { me } = this;
    if (me.speed !== this.shown) this.full = me.speed; // 바로가기나 도착처럼 밖에서 속도를 바꿨다
    const v = Math.abs(this.full) * (me.auto ? ride.timeScale : 1), brake = Math.min(160, (v * v) / 7), near = stage.room < brake;
    this.ease = near ? Math.min(this.ease, Math.sqrt(Math.max(0, stage.room) / brake)) : Math.min(1, this.ease + dt * 0.4);
    if (near && v > 1) this.tell('앞길을 그리는 중이라 속도를 줄입니다'); else if (!near) this.told = '';
    me.speed = this.full; ride.update(me, this.input.read(), dt * this.ease);
    this.full = me.speed; me.speed = this.shown = this.full * this.ease;
  }
  /** 앞길이 다 될 때까지 서 있는다 */
  private hold() {
    const { me } = this; if (me.speed !== this.shown) this.full = me.speed;
    if (!me.auto) this.full = 0;
    this.ease = 0; me.speed = this.shown = 0; this.tell('앞길을 그리는 동안 잠시 멈춥니다');
  }
  /** 까닭과 진행을 함께 보인다. 진행이 5% 바뀔 때만 다시 쓴다 */
  private tell(why: string) {
    const text = `${why} ${Math.floor(this.on!.stage.progress.k * 20) * 5}%`, now = performance.now();
    if (text !== this.told || now - this.toldAt > 800) { this.told = text; this.toldAt = now; this.hud.toast(text, 1500); }
  }
  private toldAt = 0;

  private frame(now: number) {
    const { stage, ride, chase } = this.on!, { me, camera, probe, stats } = this;
    this.timer.update(now);
    const raw = this.timer.getDelta(), dt = Math.min(raw, 0.05), t = this.timer.getElapsed();
    // 계획 화면이 떠 있는 동안과 다음 길을 다 못 그린 동안은 주행을 멈춘다
    if (!this.ev.paused()) {
      if (stage.waiting) this.hold(); else if (this.handover) { if (!this.jumping && !document.querySelector('dialog[open]')) this.stepHandover(Math.min(raw, 0.5)); } else this.roll(dt);
      chase.lower = innerHeight <= 480 && camera.aspect >= 0.8 ? 0.45 : 0; chase.update(me, this.input, dt);
    }
    if (!this.jumping) { stage.update(me.s, ride.dir, this.speedNow); this.prefetch(); }
    const world = stage.world;
    if (probe.pose) {
      const { p, yaw, pitch, fov } = probe.pose;
      camera.position.set(...p); camera.rotation.set(pitch, yaw, 0, 'YXZ');
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
    this.syncRiders();
    this.friends?.frame({ section: this.on!.def.id, me, dir: ride.dir, speed: this.speedNow, route: this.on!.course.route, field: world.field, scene: world.scene, camera, renderer: this.renderer, assets: this.riderAssets });
    const at = probe.pose ? { x: probe.pose.p[0], z: probe.pose.p[2] } : me;
    this.renderer.info.reset();
    stage.prime(t, at.x, at.z); world.update(t, at.x, at.z, camera);
    // 그림자와 물에 비친 장면은 한 프레임씩 번갈아 새로 그린다. 둘 다 그릴 때의 행렬을 함께 써서 어긋나 보이지 않는다
    if (this.tick++ % 2) world.reflect(camera); else this.renderer.shadowMap.needsUpdate = true;
    if (this.rescaled) this.rescale();
    this.pipeline.render(world.scene, camera);
    this.hud.others = this.friends?.dots() ?? []; this.hud.update(me, ride, camera, innerWidth, innerHeight);

    // 프레임이 밀리면 해상도를 낮추고, 여유가 이어지면 되돌린다
    stats.frames++; stats.time += raw; stats.worst = Math.max(stats.worst, raw);
    if (stats.time > 1) {
      stats.fps = stats.frames / stats.time; stats.calls = this.renderer.info.render.calls; stats.triangles = this.renderer.info.render.triangles;
      if (stats.fps < 48) { this.slow++; this.fast = 0; } else if (stats.fps > 57) { this.fast++; this.slow = 0; } else this.slow = this.fast = 0;
      if (this.slow >= 2) {
        this.slow = 0;
        if (this.ratio > 0.9) { this.ratio = Math.max(0.9, this.ratio * 0.84); this.rescaled = true; }
        else if (this.detail > 0.35) { this.detail = Math.max(0.35, this.detail - 0.25); world.detail(this.detail); }
      } else if (this.fast >= 15) {
        this.fast = 0;
        if (this.detail < 1) { this.detail = Math.min(1, this.detail + 0.25); world.detail(this.detail); }
        else if (this.ratio < this.maxRatio) { this.ratio = Math.min(this.maxRatio, this.ratio * 1.12); this.rescaled = true; }
      }
      stats.frames = stats.time = stats.worst = 0;
    }
  }

  /** 자동 점검에서 읽는 상태값. route 는 노선 전체, scene 과 trees 는 지금 조각 */
  private expose() {
    const { course, stage, ride } = this.on!, w = stage.world, { probe, me, stats, camera, renderer } = this;
    Object.assign(window, { __gukto: {
      probe, fronts, height: (x: number, z: number) => w.field.height(x, z), me, ride, stats, route: course.route, certs: w.certs, trees: w.treeCount, scene: w.scene, camera, stage, renderer,
      jump: async (s: number) => { this.jumping = true; /* 짓는 동안 옛 자리의 다음 조각이 일감을 밀어내지 않게 */ try { await stage.prepare(s); ride.teleport(me, s); } finally { this.jumping = false; } }, relay: () => ({ next: this.next && { key: this.next.key, ready: !!this.next.stage?.warmed, blocked: this.next.blocked }, phase: this.handover?.phase ?? null, left: this.handover?.left ?? null }), ratio: () => this.ratio, tier: () => ({ name: this.tier.name, ratio: this.ratio, detail: this.detail }),
    } });
  }
}
