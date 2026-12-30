import { clamp, damp, smoothstep, wrapAngle } from './math';
import type { PlayerState } from './player';
import { HALF, type Route, type RouteHit } from './route';
import type { TerrainField } from './terrain-field';
import { MODEL, Timetable } from '../plan/model';
import { climbNear, findClimbs, gradeAt, type Climb } from './grade';

export interface RideInput { throttle: number; steer: number; sprint: boolean }
export type Obstacle = (x: number, z: number) => { nx: number; nz: number; depth: number } | null;

const REVERSE = -2;
const ROAM = 260; // 노선에서 벗어날 수 있는 거리(m)
const LANE = 0.8, END = 2, /* 포장 끝과 몸 가운데 사이에 두는 폭(m) */ ROOM = 0.55;
export { TIME_SCALES } from './time-scale';
/** 평지 속도의 범위(km/h) */
export const SPEED_RANGE = { min: 10, max: 40, initial: 20 };
/** Shift 로 더 내는 배율과, 길 밖에서 줄어드는 배율 */
const SPRINT = 1.8, OFF_ROAD = 0.6;

/** 3D 노선의 길 높이에서 시간표용 고도 단면을 만든다(50m 간격, 앞뒤 약 200m 평균) */
export const PROFILE_STEP = 50;
export function rideProfile(route: Route, step = PROFILE_STEP): number[] {
  const n = Math.ceil(route.length / step) + 1;
  let e = Array.from({ length: n }, (_, i) => route.at(Math.min(route.length, i * step)).y);
  for (let k = 0; k < 3; k++) e = e.map((_, i) => { let sum = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { sum += e[j]; c++; } return sum / c; });
  return e;
}

/** 손을 놓고 굽이를 돌 때 버티는 옆 힘과 굽이 앞에서 늦추는 세기(m/s²) */
const BEND_GRIP = 2.7, BEND_BRAKE = 2.5;
/** 앞의 굽이가 이 속도(m/s)보다 느리게 돌라고 하면 급한 굽이로 본다 */
const TIGHT = 6;

/** 입력 → PlayerState 갱신. 화면 코드와 분리돼 있어 서버 검증에도 그대로 쓸 수 있다. */
export class RideController {
  /** 평지 기준 속도(km/h). 오르막에서는 시간표에 따라 느려진다. */
  flatKmh: number = SPEED_RANGE.initial;
  /** 자동 주행의 시간 배속 */
  timeScale: number = 1;
  /** 진행 방향 */
  dir: 1 | -1 = 1;
  /** 달린 거리(m)와 주행 시간(초). 바로가기로 건너뛴 거리는 넣지 않는다. */
  readonly trip = { dist: 0, sec: 0 };
  onAutoEnd?: (reason: 'manual' | 'finish') => void;
  /** 직접 달려 노선의 끝에 닿았다. 끝에서 멀어졌다가 다시 와야 또 알린다 */
  onArrive?: () => void;
  private reached: number | null = null;
  readonly profile: number[];
  private readonly hills = new Map<1 | -1, Climb[]>();
  private readonly tables = new Map<string, Timetable>();
  /** 자동 주행 중 노선 위 옆 위치. null이면 아직 길로 돌아가는 중 */
  private lane: number | null = null;
  /** 길로 돌아가다 막힌 시간(초). 물가나 건물에 막히면 옆으로 미끄러뜨려 길에 올린다 */
  private stuck = 0;
  /** 손을 놓은 채로 길을 벗어났는가. 스스로 핸들을 돌려 나간 때는 거짓이라 끌어오지 않는다 */
  private strayed = false;

  /** route 는 노선 전체, field 와 obstacle 은 지금 불러온 조각의 땅과 건물 */
  constructor(private readonly route: Route, private field: TerrainField, private obstacle: Obstacle) { this.profile = rideProfile(route); }
  setWorld(field: TerrainField, obstacle: Obstacle) { this.field = field; this.obstacle = obstacle; }


  table(dir: 1 | -1 = this.dir) {
    const k = `${this.flatKmh}/${dir}`;
    let t = this.tables.get(k);
    if (!t) this.tables.set(k, t = new Timetable(this.profile, PROFILE_STEP, this.flatKmh, dir, this.route.length));
    return t;
  }
  /** 진행 방향의 경사 */
  gradeAt(s: number, dir: 1 | -1 = this.dir) { return gradeAt(this.profile, PROFILE_STEP, s, dir); }
  /** 진행 방향의 오르막. 평탄한 노선에서는 비어 있다 */
  climbs(dir: 1 | -1 = this.dir) { let c = this.hills.get(dir); if (!c) this.hills.set(dir, c = findClimbs(this.profile, PROFILE_STEP, dir)); return c; }
  climbNear(s: number) { return climbNear(this.climbs(), s, this.dir); }
  /** 시간표가 걷는 속도까지 내려간 자리인가 */
  private walkAt(s: number) { return this.flatKmh > MODEL.walkKmh && this.table().kmhAt(s) < MODEL.walkKmh + 0.05; }
  /** 진행 방향의 구간 끝 */
  get goal() { return this.dir > 0 ? this.route.length - END : END; }
  /** 정한 속도로 s까지 가는 데 걸리는 시간(초) */
  eta(from: number, to: number) { return this.table().between(from, to); }
  resetTrip() { this.trip.dist = this.trip.sec = 0; }

  teleport(p: PlayerState, s: number) {
    const r = this.route;
    s = clamp(s, 6, r.length - 6);
    this.lane = null;
    const m = r.mid(s), q = r.offset(s, m ? m + LANE : Math.max(0.2, Math.min(LANE, r.edge(s)[1] - ROOM)));
    this.dir = s > r.length - 40 ? -1 : 1;
    Object.assign(p, { x: q.x, z: q.z, y: q.y, s, speed: 0, lean: 0, pitch: 0, grade: this.gradeAt(s), walk: this.walkAt(s), heading: Math.atan2(q.tx * this.dir, q.tz * this.dir) });
  }

  setAuto(p: PlayerState, on: boolean) {
    if (on && !p.auto) {
      const hit = this.route.nearestBack(p.x, p.z, 400);
      if (hit) {
        const t = this.route.way(hit.s, 0, hit.back ? -1 : 1);
        this.dir = Math.sin(p.heading) * t.tx + Math.cos(p.heading) * t.tz >= 0 ? 1 : -1;
        if (hit.s > this.route.length - 15) this.dir = -1;
        if (hit.s < 15) this.dir = 1;
      }
    }
    p.auto = on;
    this.lane = null;
  }

  update(p: PlayerState, input: RideInput, dt: number) {
    if (p.auto && (Math.abs(input.throttle) > 0.2 || Math.abs(input.steer) > 0.2)) {
      p.auto = false;
      this.onAutoEnd?.('manual');
    }
    const route = this.route;
    const hit = this.near(p.x, p.z, 500, p.s);
    const mid = hit ? route.mid(hit.s) : 0, off = hit ? Math.abs(hit.lateral - mid) : 0; // 차로 가운데 줄에서 벗어난 거리
    const onPath = !!hit && (hit.d < 3 || (mid !== 0 && off < 1.8));
    if (p.auto && hit && (this.lane !== null || (mid ? off : hit.d) < 1.8 || this.stuck > 1.5)) { this.stuck = 0; this.rail(p, hit.lateral, dt); return; }
    let target: number, steer = 0, bend = Infinity; // bend: 손을 놓았을 때 앞의 굽이가 허락하는 속도(m/s)

    if (p.auto && hit) {
      // 길에서 벗어나 있으면 먼저 길로 돌아간다. 이때는 배속을 쓰지 않는다
      target = this.flatKmh / 3.6;
      const ahead = route.way(clamp(hit.s + this.dir * (5 + Math.abs(p.speed) * 0.55), 0, route.length), this.side(hit.s) * this.dir, this.dir);
      const err = wrapAngle(Math.atan2(ahead.x - p.x, ahead.z - p.z) - p.heading);
      target *= clamp(1.25 - Math.abs(err) * 1.1, 0.25, 1);
      const rate = clamp(err * 3.2, -2.4, 2.4);
      p.heading = wrapAngle(p.heading + rate * dt);
      steer = clamp(-rate * Math.abs(p.speed) * 0.09, -1, 1);
    } else {
      const cruise = (onPath && hit ? this.table().kmhAt(hit.s) : this.flatKmh) / 3.6;
      target = input.throttle > 0 ? input.throttle * cruise * (input.sprint ? SPRINT : 1) : input.throttle < 0 ? REVERSE * -input.throttle : 0;
      if (!onPath && target > 0) target *= OFF_ROAD;
      const v = Math.abs(p.speed), free = Math.abs(input.steer) < 0.05;
      if (!free || onPath) this.strayed = free;
      if (this.strayed && hit && (this.facing(p, hit) > 0 ? route.length - hit.s : hit.s) < 8) this.strayed = false; // 노선 끝을 지나 나가는 것은 벗어난 것이 아니다
      if (free && hit && p.speed > 1 && target > 0 && (onPath || (this.strayed && hit.d < 40))) { bend = this.bendCap(hit, this.facing(p, hit), p.speed); target = Math.min(target, bend); }
      let rate = -input.steer * smoothstep(0, 2.5, v) * (2.1 - smoothstep(4, 17, v) * 1.15) * Math.sign(p.speed || 1);
      // 핸들에서 손을 떼면 길을 따라 살짝 되돌아온다
      if (onPath && hit && free && p.speed > 1) {
        const d = this.facing(p, hit);
        const [l, r] = route.edge(hit.s), tight = route.ringed(hit.s) || bend < TIGHT || hit.lateral < l || hit.lateral > r; // 고리와 급한 굽이에서 멀리 보면 안쪽으로 질러가 벽이나 섬에 걸린다
        const ahead = route.way(clamp(hit.s + d * (6 + v * 0.8) * (tight ? 0.6 / this.pace(hit.s, d) : 1), 0, route.length), this.keep(hit, tight), d);
        const err = wrapAngle(Math.atan2(ahead.x - p.x, ahead.z - p.z) - p.heading);
        if (Math.abs(err) < 0.7 || this.strayed) rate += clamp(err * 2.4, -1.6, 1.6);
      } else if (this.strayed && hit && p.speed > 0.5) {
        // 손을 놓은 채 벗어났으면 가까운 노선 점의 조금 앞으로 바로 돌아온다
        const back = route.way(clamp(hit.s + this.dir * 4, 0, route.length), 0, this.dir), err = wrapAngle(Math.atan2(back.x - p.x, back.z - p.z) - p.heading);
        target *= clamp(1.25 - Math.abs(err) * 0.8, 0.3, 1); rate = clamp(err * 3.2, -2.4, 2.4);
      }
      p.heading = wrapAngle(p.heading + rate * dt);
      steer = clamp(-rate * v * 0.09, -1, 1);
    }

    const braking = input.throttle < 0 && p.speed > 0;
    const before = p.speed;
    p.speed = damp(p.speed, target, braking ? 3.2 : target > p.speed ? 0.9 : p.auto ? 1.6 : 0.55, dt);
    if (p.speed > bend) p.speed = Math.max(bend, Math.min(p.speed, before - BEND_BRAKE * 1.3 * dt)); // 굽이 앞에서는 미끄러지듯 늦추지 않고 브레이크를 잡는다
    if (Math.abs(p.speed) < 0.03 && target === 0) p.speed = 0;
    p.lean = damp(p.lean, steer, 6, dt);
    p.grade = damp(p.grade, onPath && hit ? this.gradeAt(hit.s) : 0, 3, dt);
    p.walk = onPath && !!hit && p.speed >= 0 && !input.sprint && this.walkAt(hit.s);

    const x = p.x, z = p.z;
    this.move(p, dt);
    const moved = Math.hypot(p.x - x, p.z - z);
    this.trip.dist += moved;
    if (moved > 1e-4) this.trip.sec += dt;
    this.stuck = p.auto && moved < 0.5 * dt ? this.stuck + dt : 0;
    if (!p.auto && p.speed > 1) {
      const h = this.near(p.x, p.z, 500), t = route.way(p.s, 0, h?.back ? -1 : 1), along = Math.sin(p.heading) * t.tx + Math.cos(p.heading) * t.tz;
      if (Math.abs(along) > 0.5) this.dir = along > 0 ? 1 : -1;
    }
    if (this.reached !== null && Math.abs(p.s - this.reached) > 30) this.reached = null;
    if (!p.auto && this.onArrive && p.speed > 0.3 && (this.goal - p.s) * this.dir <= 0 && this.reached !== this.goal && (this.near(p.x, p.z, 500)?.d ?? 99) < 12) { this.reached = this.goal; p.speed = 0; this.onArrive(); }
  }

  /** 시간표를 그대로 따라간다. 배속이나 프레임 수가 달라도 걸린 주행 시간은 같다. */
  private rail(p: PlayerState, lateral: number, dt: number) {
    const route = this.route, t = this.table(), goal = this.goal;
    if (this.lane === null) { this.lane = lateral; p.s = clamp(p.s, 0, route.length); }
    const left = t.between(p.s, goal), done = (goal - p.s) * this.dir <= 0, sec = done ? 0 : Math.min(left, dt * this.timeScale);
    const s = done ? p.s : sec >= left ? goal : t.advance(p.s, sec);
    this.trip.sec += sec; this.trip.dist += Math.abs(s - p.s);
    this.lane = damp(this.lane, this.side(s) * this.dir, 1.5 * Math.max(1, this.timeScale / 5), dt); // 5배속이 넘으면 그만큼 빨리 옮긴다. 그러지 않으면 줄이 옮겨 가는 자리를 옆걸음이 끝나기 전에 지나쳐 포장을 벗어난다
    // 자리는 시간표를 그대로 따르고, 보이는 속도와 바퀴만 칸이 바뀔 때 부드럽게 잇는다
    p.speed = damp(p.speed, t.kmhAt(s) / 3.6, 2.5 * this.timeScale, dt);
    p.grade = damp(p.grade, this.gradeAt(s), 3 * this.timeScale, dt); p.walk = this.walkAt(s);
    p.s = s;
    const q = route.way(s, this.lane, this.dir), shown = p.speed * this.timeScale;
    const a = route.way(clamp(s + this.dir * clamp(shown * 0.3, 5, 30), 0, route.length), this.lane, this.dir);
    p.odometer += p.speed * dt * Math.min(3, this.timeScale);
    p.x = q.x; p.z = q.z;
    p.y = this.timeScale > 1 ? this.field.ground(q.x, q.z, p.s) : damp(p.y, this.field.ground(q.x, q.z, p.s), 18, dt);
    const turn = Math.hypot(a.x - p.x, a.z - p.z) > 1 ? wrapAngle(Math.atan2(a.x - p.x, a.z - p.z) - p.heading) : 0;
    p.heading = wrapAngle(p.heading + turn * (1 - Math.exp(-(4 + this.timeScale) * dt)));
    p.lean = damp(p.lean, clamp(-turn * 1.6, -1, 1), 5, dt);
    const fx = Math.sin(p.heading) * 0.9, fz = Math.cos(p.heading) * 0.9;
    p.pitch = damp(p.pitch, clamp(Math.atan2(this.field.ground(p.x + fx, p.z + fz, p.s) - this.field.ground(p.x - fx, p.z - fz, p.s), 1.8), -0.5, 0.5), 8, dt);
    if (s === goal || done) { p.auto = false; p.speed = 0; this.lane = null; this.reached = goal; this.onAutoEnd?.('finish'); }
  }

  /** 노선의 어느 쪽을 보고 있는가 */
  private facing(p: PlayerState, hit: RouteHit): 1 | -1 { const t = this.route.way(hit.s, 0, hit.back ? -1 : 1); return Math.sin(p.heading) * t.tx + Math.cos(p.heading) * t.tz >= 0 ? 1 : -1; }
  /** 손을 놓았을 때 지킬 옆자리. 다리에서는 난간에 붙은 채 멈추지 않게 난간에서 0.4m 안쪽까지만 간다 */
  private keep(hit: RouteHit, tight: boolean) {
    const mid = this.route.mid(hit.s);
    if (tight) return clamp(hit.lateral, mid - 0.3, mid + 0.3); // 고리와 급한 굽이에서는 가운데로 모은다. 옆자리를 지키면 앞을 질러 보는 만큼 안쪽으로 계속 밀린다
    if (!hit.bridge) return clamp(hit.lateral, mid - 1.6, mid + 1.6);
    const [l, r] = this.route.edge(hit.s); return clamp(hit.lateral, Math.min(0, Math.max(-1.6, l + HALF - 1.05)), Math.max(0, Math.min(1.6, r - HALF + 1.2)));
  }
  /** 노선 거리 1m 가 달리는 줄에서는 몇 m 인가. 고리의 반대편 호는 노선보다 길다(1.9배까지) */
  private pace(s: number, d: 1 | -1) { const a = this.route.way(s, 0, d), b = this.route.way(clamp(s + d * 2, 0, this.route.length), 0, d); return Math.max(1, Math.hypot(b.x - a.x, b.z - a.z) / 2); }
  /** 앞의 굽이를 돌 수 있는 속도(m/s). 먼 굽이는 그때까지 브레이크로 줄일 수 있는 만큼 빠르다.
   *  60m 는 늘 보고, 빠르면 멈추는 데 드는 거리까지 더 본다(시속 72km 에서 88m). 짧게 보면 급한 굽이를 늦게 알아 다 줄이지 못한다 */
  private bendCap(hit: RouteHit, d: 1 | -1, v = 0) {
    const r = this.route, at = (u: number) => r.way(clamp(hit.s + d * u, 0, r.length), 0, d); let cap = Infinity, a = at(-4), b = at(0);
    for (let u = 4, way = 0, far = Math.max(60, (v * v) / 2 / BEND_BRAKE + 8); u <= far; u += 4) {
      const c = at(u), l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.hypot(c.x - b.x, c.z - b.z);
      if (l > 0.5 && m > 0.5) { const bent = Math.abs(wrapAngle(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z))), v2 = (BEND_GRIP * (l + m)) / 2 / Math.max(bent, 1e-3); cap = Math.min(cap, v2 + 2 * BEND_BRAKE * Math.max(0, way - 2)); }
      way += m; a = b; b = c;
    }
    return Math.max(2.2, Math.sqrt(cap));
  }

  /** 거꾸로 달릴 때는 고리의 반대편 호도 길로 본다 */
  /** 자동 주행이 달리는 옆 거리. 폭 2m 다리처럼 좁은 길에서는 몸과 손잡이가 난간을 뚫지 않게 가운데로 당긴다 */
  private side(s: number) { const mid = this.route.mid(s); if (mid) return mid * this.dir + LANE; const [l, r] = this.route.edge(s); return clamp((this.dir < 0 ? -l : r) - ROOM, 0, LANE); }
  private near(x: number, z: number, maxD: number, s?: number) { return this.dir < 0 ? this.route.nearestBack(x, z, maxD, s) : this.route.nearest(x, z, maxD, s); }

  private move(p: PlayerState, dt: number) {
    const f = this.field, step = p.speed * dt;
    let nx = p.x + Math.sin(p.heading) * step, nz = p.z + Math.cos(p.heading) * step;
    const was = this.route.nearest(p.x, p.z, 8, p.s);
    let h = this.near(nx, nz, 500, p.s);

    if (h) {
      const bridgeNow = h.bridge && (was ? was.d < 3.3 : false);
      const limit = bridgeNow ? (h.lateral > 0 ? this.route.edge(h.s)[1] - HALF + 1.6 : -this.route.edge(h.s)[0] - HALF + 1.45) : ROAM;
      if (h.d > limit) {
        // 가운데 줄 쪽으로만 밀어 넣는다. 그 거리의 옆자리로 옮기면 꺾인 마디에서 앞으로 간 만큼 되돌려져 난간에 붙은 채 멈춘다
        const q = this.route.way(h.s, 0, h.back ? -1 : 1), k = limit / Math.max(limit, Math.hypot(nx - q.x, nz - q.z));
        nx = q.x + (nx - q.x) * k; nz = q.z + (nz - q.z) * k;
        if (bridgeNow) p.speed *= 1 - Math.min(1, dt * 1.5); else p.speed = 0;
      }
      const ob = bridgeNow ? null : this.obstacle(nx, nz);
      if (ob) { nx += ob.nx * ob.depth; nz += ob.nz * ob.depth; p.speed *= 1 - Math.min(1, dt * 5); }
      if (!bridgeNow) {
        const y = f.ground(nx, nz, p.s), dy = y - p.y, dist = Math.hypot(nx - p.x, nz - p.z);
        // 길과 포장의 턱(15cm 안팎)은 넘고, 0.6m 앞까지 계속 오르는 급경사에서만 멈춘다
        const steep = dist > 0.001 && dy / dist > 0.9 && dy > 0.05 && f.ground(p.x + ((nx - p.x) / dist) * 0.6, p.z + ((nz - p.z) / dist) * 0.6, p.s) - p.y > 0.3;
        if (y < f.water + 0.15 || steep) {
          // 물이나 급경사 앞에서는 멈춘다
          nx = p.x; nz = p.z; p.speed *= 1 - Math.min(1, dt * 8);
          if (Math.abs(p.speed) < 0.4) p.speed = 0;
        }
      }
      h = this.near(nx, nz, 500, p.s) ?? h;
      p.s = h.s;
    } else { nx = p.x; nz = p.z; p.speed = 0; }

    p.odometer += Math.hypot(nx - p.x, nz - p.z) * Math.sign(p.speed || 1);
    p.x = nx; p.z = nz;
    p.y = damp(p.y, f.ground(nx, nz, p.s), 18, dt);
    const fx = Math.sin(p.heading) * 0.9, fz = Math.cos(p.heading) * 0.9;
    p.pitch = damp(p.pitch, clamp(Math.atan2(f.ground(nx + fx, nz + fz, p.s) - f.ground(nx - fx, nz - fz, p.s), 1.8), -0.5, 0.5), 8, dt);
  }
}
