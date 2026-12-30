import * as THREE from 'three';
import { Cancelled, Pace } from '../core/pace';
import type { Progress } from '../ui/loading';
import type { Tier } from '../render/tier';
import type { Course } from '../sections/registry';
import { buildWorld, type Assets, type World } from './world';

interface Job { index: number; /** 이 범위(m)만 먼저 짓는 조각. 없으면 조각 전부 */ win?: Win; /** 지을 때 정한 출발 자리. 여기서 먼 건물은 뒤로 미룬다 */ at?: number; pace: Pace; /** 조각 자료를 받은 몫 */ data: number; error?: unknown; done: Promise<World | null>; world: World | null; failed: boolean }

/** 다음 조각을 미리 만들기 시작하는 거리(m)와, 경계에서 왔다 갔다 해도 바뀌지 않게 두는 여유(m) */
const AHEAD = 2400, HOLD = 330, SLACK = 40;

type Win = [from: number, to: number];
/** 노선 첫머리에서 떠날 때 먼저 짓는 앞쪽(m), 첫머리로 치는 거리, 짓는 동안 자리를 옮겼을 때 앞에 남아야 하는 거리 */
const FRONT = 1400, NEAR = 100, LEFT = 900;
/** 조각을 바꾸기 앞에 새 조각을 준비하는 화면 수 */
const PRIME = 10;

/** 한 번에 한 조각만 짓는다. 만드는 중인 그림을 모으는 자리(core/disposer.ts)가 하나라, 다음 노선을 미리 지을 때도 섞이면 안 된다 */
let building: Promise<unknown> = Promise.resolve();
/** 이 거리 안에 들면 다음을 미리 만든다 */
export const reach = (speed: number) => Math.max(AHEAD, speed * 45);

/** 긴 노선을 조각으로 달리게 한다. 지금 조각과 다음 조각만 들고 있고, 지나간 조각은 바로 버린다. */
export class Stage {
  world!: World;
  index = -1;
  /** 출발점 둘레만 지은 조각을 쓰는 동안 그 범위. 달리는 동안 전부 지어 바꾸면 없어진다 */
  win: Win | null = null;
  /** 다음 조각이 아직 없어 더 나아가면 안 되는가 */
  waiting = false;
  /** 멈춰야 하는 자리까지 남은 거리(m). 앞이 다 지어져 있으면 끝이 없다 */
  room = Infinity;
  onSwap: (w: World) => void = () => {};
  /** 조각 하나를 다 지었다 */
  onBuilt: (w: World) => void = () => {};
  readonly log: { index: number; ms: number; steps: [string, number][] }[] = [];
  private job: Job | null = null;
  private retryAt = 0;
  /** 바꾸기 앞에 새 조각의 풀과 나무를 미리 놓은 화면 수. -1 이면 아직 바꿀 때가 아니다 */
  private primed = -1;
  private closed = false;

  constructor(private readonly course: Course, private readonly tier: Tier, private readonly renderer: THREE.WebGLRenderer, /** 함께 쓰는 자료. 조각 자료를 받는 동안 함께 받는다 */ private readonly assets: () => Promise<Assets>, private readonly camera: THREE.PerspectiveCamera) {}

  partAt(s: number) { const { parts } = this.course, i = parts.findIndex((p) => s < p.to); return i < 0 ? parts.length - 1 : i; }

  /** 출발점 둘레만 지을 범위. 노선 첫머리에서 떠날 때만 쓴다. 도중에서는 나무 하나하나의 꼴을 정하는 난수가 앞쪽 물건 수에 따라 밀려,
   *  전부 지은 조각으로 바꿀 때 눈앞의 나무가 달라진다 */
  private around(index: number, s: number): Win | undefined {
    const p = this.course.parts[index], [a, b] = p.span; if (!this.course.windowed || p.own || s - a > NEAR) return undefined;
    const w: Win = [a, Math.min(b, Math.ceil(s + FRONT))]; return w[1] - w[0] < (b - a) * 0.75 ? w : undefined;
  }
  /** 그 자리에서 출발해도 되는 범위인가 */
  private holds(win: Win | null | undefined, s: number) { return !win || (s - win[0] <= NEAR && win[1] - s >= LEFT); }

  private build(index: number, pace: Pace, at?: number, win?: Win): Job {
    const before = this.job, t0 = performance.now();
    const job: Job = { index, win, at, pace, data: 0, world: null, failed: false, done: Promise.resolve(null) };
    job.done = (async () => {
      // 버린 조각이 정리를 마친 뒤에 시작한다. 두 조각을 한꺼번에 만들지 않는다
      if (before) { before.pace.cancelled = true; (await before.done)?.dispose(); }
      let w: World | null = null;
      try {
        const [data, assets] = await Promise.all([this.course.load(index, (k) => { job.data = k; }, win), this.assets()]);
        if (pace.cancelled) { data.ground?.image.close(); return null; }
        const prev = building; let free = () => {}; building = new Promise<void>((r) => { free = r; }); await prev;
        try { w = await buildWorld(data, this.tier, this.renderer, assets, pace, at); } finally { free(); }
        const t = performance.now(); await w.warm(this.camera, pace); w.log.push(['미리 올리기', Math.round(performance.now() - t)]);
        this.log.push({ index, ms: Math.round(performance.now() - t0), steps: w.log });
        job.world = w; this.onBuilt(w); return w;
      } catch (e) {
        w?.dispose();
        if (!(e instanceof Cancelled)) { job.failed = true; job.error = e; console.error(e); if (this.index < 0) throw e; }
        return null;
      }
    })();
    return job;
  }

  /** 짓고 있거나 지어 둔 조각. 없으면 -1 */
  get building() { return this.job && !this.job.failed ? this.job.index : -1; }
  /** 만들거나 기다리는 조각이 없다 */
  get idle() { return !this.job; }
  /** warm 으로 시작한 조각을 다 만들었다 */
  get warmed() { return this.index < 0 && !!this.job?.world; }
  /** 짓고 있는 조각의 진행 */
  get progress(): Progress { const j = this.job; return !j ? { k: 0, text: '길 받는 중' } : { k: j.world ? 1 : 0.1 * j.data + 0.9 * j.pace.read(), text: j.pace.text || '길 받는 중' }; }
  /** 화면에 쓰지 않고 그 자리의 조각을 만들기 시작한다. 이어 달릴 노선과 시작 화면에서 고른 자리의 첫 조각에 쓰고, prepare 가 이어받는다 */
  warm(s: number, pace = new Pace(6), quick = false) { const i = this.partAt(s); if (this.job?.index === i && !this.job.failed && this.holds(this.job.win, s)) return; const job = (this.job = this.build(i, pace, s, quick ? this.around(i, s) : undefined)); job.done = job.done.catch(() => null); }

  /** 출발이나 바로가기 전에 그 자리의 조각을 준비한다. quick 이면 둘레만 지은 것으로도 출발하고, 나머지는 달리는 동안 짓는다 */
  async prepare(s: number, quick = false) {
    const i = this.partAt(s);
    if (i === this.index && !this.win) return;
    if (this.job?.index !== i || this.job.failed || (this.job.win && !(quick && this.holds(this.job.win, s)))) this.job = this.build(i, new Pace(40), s, quick ? this.around(i, s) : undefined); else this.job.pace.hurry();
    const job = this.job, w = await job.done;
    if (this.closed || this.job !== job) return;
    if (!w) throw job.error ?? new Error('구간을 만들지 못했습니다');
    // 같은 조각의 다른 자리에서 출발한다. 미룬 건물이 가까울 수 있어 먼저 세운다
    if (job.at !== undefined && Math.abs(job.at - s) > 60) { await w.late(this.camera); if (this.closed || this.job !== job) return; }
    this.swap(i, w, job.win);
  }

  private swap(index: number, w: World, win?: Win) {
    const old = this.index >= 0 ? this.world : null;
    this.world = w; this.index = index; this.win = win ?? null; this.job = null; this.waiting = false; this.room = Infinity; this.primed = -1;
    w.activate(); this.onSwap(w); old?.dispose(true);
    // 못 받으면 조금 쉬었다가 두 번 더 받아 본다
    const late = (left: number) => { w.late(this.camera, 1500).catch((e) => { if (left) setTimeout(() => late(left - 1), 4000); else console.error(e); }); }; late(2);
  }

  /** 바꿀 조각이 생기면 PRIME 화면 동안 미리 놓게 하고, 다 놓았으면 참 */
  private get ready() { if (this.primed < 0) this.primed = 0; return this.primed >= PRIME; }
  /** 매 프레임. 바꾸기 앞의 조각에 풀과 나무를 미리 놓는다 */
  prime(t: number, x: number, z: number) { if (this.primed < 0) return; if (!this.job?.world) { this.primed = -1; return; } this.job.world.update(t, x, z, this.camera, true); this.primed++; }

  /** 매 프레임. speed 는 배속을 곱한 화면 속도(m/s) */
  update(s: number, dir: 1 | -1, speed: number) {
    const { parts } = this.course, p = parts[this.index], next = this.index + dir;
    // 이미 경계를 넘었으면 준비된 조각으로 바꾼다
    const want = this.partAt(s), past = want !== this.index && (s < p.from ? p.from - s : s - p.to) > SLACK;
    if (past && this.job?.world && this.job.index === want) { if (this.ready) this.swap(want, this.job.world); return; }
    // 둘레만 지어 출발했으면 같은 조각을 전부 지어, 다 되는 대로 바꾼다
    if (this.win && !past && this.job?.world && this.job.index === this.index) { if (this.ready) this.swap(this.index, this.job.world); return; }
    const [lo, hi] = this.win ?? p.span, end = dir > 0 ? hi - s : s - lo, part = !!this.win && (dir > 0 ? hi < p.span[1] : lo > p.span[0]), last = dir > 0 ? this.index === parts.length - 1 : this.index === 0;
    this.room = (past && !last) || part ? end - HOLD : Infinity; this.waiting = this.room < 0;
    const target = past ? want : this.win ? this.index : next >= 0 && next < parts.length && (dir > 0 ? p.to - s : s - p.from) < reach(speed) ? next : -1;
    if (target < 0 || performance.now() < this.retryAt) return;
    if (this.job?.failed) { this.job = null; this.retryAt = performance.now() + 4000; return; }
    if (this.job?.index !== target) this.job = this.build(target, new Pace(6));
    // 빨리 감기에서는 몇 초 만에 조각을 지나므로 프레임을 조금 내주고 서두른다
    if (!this.job.world) this.job.pace.budget = this.waiting ? 60 : speed > 80 ? 16 : speed > 35 ? 10 : 6;
  }

  dispose() {
    this.closed = true;
    const j = this.job; if (j) { j.pace.cancelled = true; void j.done.then((w) => w?.dispose(), () => {}); }
    if (this.index >= 0) this.world.dispose();
  }
}
