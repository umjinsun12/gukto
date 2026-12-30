import * as THREE from 'three';
import { clamp, damp, smoothstep, wrapAngle } from './core/math';
import type { PlayerState } from './core/player';
import type { TerrainField } from './core/terrain-field';
import { NamhangangField } from './world/namhangang-field';
import type { InputHub } from './input/input';
import { treeGuard } from './world/tree-models';

/** 달리는 사람의 가슴에서 카메라까지 지키는 거리(m) */
const CLEAR = 2;

/** 뒤따라가는 3인칭 카메라 */
export class ChaseCamera {
  private yaw = 0;
  private dist = 6;
  private slope = 0;
  /** 방향을 따라가는 빠르기. 배속이 높으면 올린다 */
  follow = 3.4;
  /** 바라보는 자리를 낮추는 높이(m). 휴대전화 가로에서는 바퀴가 아래 막대 위에 오게 조금 내려다본다 */
  lower = 0;
  private readonly look = new THREE.Vector3();
  constructor(readonly cam: THREE.PerspectiveCamera, private field: TerrainField) {}

  setField(f: TerrainField) { this.field = f; }
  snap(p: PlayerState) { this.yaw = p.heading; this.update(p, null, 1); }

  update(p: PlayerState, input: InputHub | null, dt: number) {
    if (input && !input.dragging && performance.now() - input.lastLook > 2200 && Math.abs(p.speed) > 1.2) {
      input.yaw = damp(input.yaw, 0, 1.6, dt);
      input.pitch = damp(input.pitch, 0, 1.2, dt);
    }
    this.yaw += wrapAngle(p.heading - this.yaw) * (1 - Math.exp(-this.follow * dt));
    const portrait = this.cam.aspect < 0.8;
    this.dist = damp(this.dist, (portrait ? 6.6 : 5.4) * (input?.zoom ?? 1) + Math.abs(p.speed) * 0.07, 5, dt);
    const a = this.yaw + (input?.yaw ?? 0), e = clamp(0.24 + (input?.pitch ?? 0), -0.12, 1.25);
    const flat = Math.cos(e) * this.dist;
    let x = p.x - Math.sin(a) * flat, z = p.z - Math.cos(a) * flat;
    // 철교 안에서는 트러스 밖으로 나가지 않게. 길을 가로질러 보는 동안에는 풀어 준다. 그때도 잡아 두면 카메라가 달리는 사람에게 붙는다
    const hit = this.field.route.nearest(p.x, p.z, 4, p.s);
    if (hit?.bridge && (input?.zoom ?? 1) < 1.6) {
      const c = this.field.route.nearest(x, z, 40);
      const t = this.field.route.at(hit.s), across = Math.abs(Math.sin(a) * t.tz - Math.cos(a) * t.tx);
      const room = 2.4 + Math.max(smoothstep(0.15, 1, Math.abs(input?.yaw ?? 0)), smoothstep(0.35, 0.85, across)) * 12;
      if (c && c.d > room) { const q = this.field.route.offset(c.s, Math.sign(c.lateral) * room); x = q.x; z = q.z; }
    }
    // 터널 안에서는 벽 밖으로 나가지 않게
    const tube = this.field instanceof NamhangangField ? this.field.holdCamera(p.x, p.z, x, z) : null; if (tube) { x = tube.x; z = tube.z; }
    // 경사의 일부만 따라 기울인다. 다 따라가면 오르막이 평지처럼 보이고, 안 따라가면 앞길이 가린다
    this.slope = damp(this.slope, clamp(p.grade, -0.15, 0.15) * Math.cos(wrapAngle(a - p.heading)) * 0.6, 1.6, dt);
    let y = Math.max(p.y + 1.35 + Math.sin(e) * this.dist - this.slope * flat, this.field.ground(x, z, p.s) + 0.6, this.field.water + 0.6);
    // 무엇에 밀리든 달리는 사람 몸속으로는 들어가지 않는다. 가까우면 위로 비켜 선다
    const near = Math.hypot(x - p.x, z - p.z);
    if (near < CLEAR) y = Math.max(y, p.y + 1.3 + Math.sqrt(CLEAR ** 2 - near ** 2));
    this.cam.position.set(x, y, z);
    this.look.set(p.x + Math.sin(p.heading) * 1.2, p.y + (portrait ? 1.75 : 1.5) - this.lower + this.slope * 1.2, p.z + Math.cos(p.heading) * 1.2);
    this.cam.lookAt(this.look);
    treeGuard.uRider.value.set(p.x, p.y + 0.95, p.z);
  }
}
