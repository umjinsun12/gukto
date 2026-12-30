import { clamp, damp } from '../core/math';

/** 2초에 한 번 오는 자리 사이를 부드럽게 잇는다. 화면을 모르는 셈이라 그대로 시험한다 */
export class Drift {
  s: number; /** 화면에서 실제로 나아가는 빠르기(m/s) */ v = 0; dir: 1 | -1;
  private base: number; private speed: number; private at: number;
  constructor(s: number, v: number, dir: 1 | -1, age: number, now: number) { this.base = s; this.speed = v; this.dir = dir; this.at = now - age; this.s = this.aim(now); this.v = v; }
  /** 받은 자리에서 그 속도로 계속 갔다면 지금 있을 자리. 소식이 끊기면 6초까지만 앞서 간다 */
  aim(now: number) { return this.base + this.dir * this.speed * clamp((now - this.at) / 1000, 0, 6); }
  hear(s: number, v: number, dir: 1 | -1, age: number, now: number) {
    const turned = dir !== this.dir; this.base = s; this.speed = v; this.dir = dir; this.at = now - age;
    if (turned || Math.abs(this.aim(now) - this.s) > Math.max(60, v * 5)) { this.s = this.aim(now); this.v = v; } // 바로가기로 옮겼거나 돌아섰다
  }
  /** 어긋난 만큼을 1초쯤에 걸쳐 속도에 보태 따라잡는다. 앞서 있으면 늦출 뿐 뒤로 가지는 않는다. 이번에 나아간 거리를 돌려준다 */
  step(dt: number, now: number) {
    const late = now - this.at > 6000 ? 0 : this.speed, off = (this.aim(now) - this.s) * this.dir, want = Math.max(0, late + clamp(off / 0.9, -late, Math.max(6, late)));
    this.v = damp(this.v, Math.abs(off) < 0.3 && late < 0.2 ? 0 : want, 5, dt); if (this.v < 0.02) this.v = 0;
    const ds = this.v * dt; this.s += ds * this.dir; return ds;
  }
}
