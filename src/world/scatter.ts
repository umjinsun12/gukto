import * as THREE from 'three';
import { SUN_DIR } from '../render/atmosphere';

/** 지금 화면: 카메라 자리, 보는 방향, 가로 시야의 절반, 숙였을 때까지 셈한 옆 폭, 그림자가 닿는 거리. world.ts 가 프레임마다 적는다 */
export const sight = { x: 0, y: 0, z: 0, aim: 0, half: 0, span: 0, far: 95 };
const SX = -SUN_DIR.x / SUN_DIR.y, SZ = -SUN_DIR.z / SUN_DIR.y;
/** 둘레 r 인 것이 화면 옆끝 안에 드는지, 그 그림자가 가까운 장과 먼 장(SunLight) 가운데 어디에 드는지. 다시 고르기 전까지 움직이고 도는 만큼 넉넉히 잡는다 */
function gaze() {
  const { x: ex, y: ey, z: ez, aim, half, span, far } = sight, ax = Math.sin(aim), az = Math.cos(aim), wide = Math.min(Math.PI, span + 0.16), down = span > half + 0.25, ws = Math.sin(wide), wc = Math.cos(wide), split = (far + Math.sqrt(0.1 * far)) / 4 + 3, lean = Math.hypot(SX, SZ);
  const seen = (px: number, pz: number, r: number) => { const dx = px - ex, dz = pz - ez, a = dx * ax + dz * az, b = Math.abs(dx * az - dz * ax); return b * wc - a * ws < r && (a > 0 || wide > 1.5 || Math.hypot(dx, dz) < r); };
  const cast = (x: number, y: number, z: number, tall: number, r: number) => {
    const fall = Math.max(tall, y + tall - ey + 6), n = Math.ceil((fall * lean) / 4); let k = 0;
    for (let q = 0; q <= n && k < 3; q++) { const px = x + (SX * fall * q) / n, pz = z + (SZ * fall * q) / n; if (!seen(px, pz, r)) continue; const a = (px - ex) * ax + (pz - ez) * az; if (down || a < split + r) k |= 1; if (down || a > split * 0.8 - 6 - r) k |= 2; }
    return k;
  };
  return { seen, cast };
}
/** 같은 모양을 많이 심고, 보는 자리에서 가까운 순서로 자세한 모형을 골라 쓴다. 모양 하나·단계 하나가 그리기 한 번이다 */
export class Scatter {
  private m: number[] | Float32Array = []; private c: number[] | Float32Array = []; private v: number[] | Uint8Array = []; private readonly meshes: (THREE.InstancedMesh | null)[][] = []; private readonly casts: (THREE.InstancedMesh | null)[][][] = [[], []]; private readonly eyes: THREE.Camera[] = [];
  /** far[l] 까지 l 단계를 쓴다. wide 안쪽은 등 뒤에 있어도 그린다(그림자) */
  constructor(private readonly geos: THREE.BufferGeometry[][], private readonly mat: THREE.Material, private readonly far: number[], private readonly o: { cast?: number; wide?: number; receive?: boolean; order?: number; /** 가장 가까운 단계의 그림자를 다음 단계 모형으로 드리운다. 화면의 모습은 그대로이고 그림자의 삼각형만 준다 */ softCast?: boolean; /** 이보다 멀면 거리에 맞춰 솎고 남은 것을 키운다. 심은 수가 많아도 그리는 수가 늘지 않는다 */ thin?: number; /** 가장 먼 단계의 모형에 곱하는 색. 가까운 모형과 잎 색이 다를 때 맞춘다 */ last?: readonly number[] } = {}) {}
  add(v: number, m: THREE.Matrix4, r = 1, g = r, b = r) { (this.v as number[]).push(v); (this.m as number[]).push(...m.elements); (this.c as number[]).push(r, g, b); }
  get size() { return this.v.length; }
  build(group: THREE.Group) {
    this.m = new Float32Array(this.m); this.c = new Float32Array(this.c); this.v = new Uint8Array(this.v); const n = new Array(this.geos.length).fill(0); for (const v of this.v) n[v]++;
    const make = (g: THREE.BufferGeometry, v: number, k: number, cast: boolean) => {
      if (!n[v] || (cast && k >= (this.o.cast ?? 0))) return null; if (!g.boundingSphere) g.computeBoundingSphere(); const q = new THREE.InstancedMesh(g, this.mat, n[v]); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n[v] * 3), 3); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.instanceColor.setUsage(THREE.DynamicDrawUsage);
      q.count = 0; q.frustumCulled = false; q.castShadow = cast; q.receiveShadow = this.o.receive ?? true; if (this.o.order) q.renderOrder = this.o.order; q.matrixAutoUpdate = false; group.add(q);
      return q;
    };
    this.geos.forEach((l, v) => this.meshes.push(l.map((g, k) => make(g, v, k, false))));
    // 그림자는 가까운 쪽과 먼 쪽 두 장으로 나뉜다. 장마다 그 안에 그림자가 드는 것만 따로 담는다. 화면에는 그리지 않는다
    this.casts.forEach((set, c) => this.geos.forEach((l, v) => set.push(l.map((g, k) => {
      const q = make(this.o.softCast && k === 0 && l[1] ? l[1] : g, v, k, true); if (!q) return null; let all = 0; const { eyes } = this;
      q.onBeforeRender = () => { all = q.count; q.count = 0; }; q.onAfterRender = () => { q.count = all; };
      q.onBeforeShadow = (_r, _o, _c, eye) => { if (!eyes.includes(eye)) eyes.push(eye); all = q.count; if (eyes.indexOf(eye) !== c) q.count = 0; }; q.onAfterShadow = () => { q.count = all; }; return q;
    }))));
  }
  /** x, z 는 묶음 원점 기준. (dx, dz) 는 보는 방향, cone 은 그 옆으로 그릴 각의 코사인 */
  update(x: number, z: number, dx: number, dz: number, cone: number, k: number, /** 가려서 보일 수 없는 자리를 뺀다(터널 안) */ gate?: (x: number, z: number) => boolean) {
    const { m, c, v, far, meshes, casts } = this, all = [meshes, ...casts].flat(2), look = gaze(), ox = sight.x - x, oz = sight.z - z, end = far[far.length - 1] * k, wide = this.o.wide ?? 14, last = this.o.last, thin = (this.o.thin ?? 1e9) * k; for (const q of all) if (q) q.count = 0;
    for (let i = 0, j = 0; i < v.length; i++, j += 16) {
      const ax = m[j + 12] - x, az = m[j + 14] - z, d = Math.hypot(ax, az); if (d > end || (d > wide && ax * dx + az * dz < d * cone - 6) || (gate && !gate(m[j + 12], m[j + 14]))) continue;
      let up = 1; if (d > thin) { const q = Math.max(0.05, (thin / d) ** 1.4); if ((i * 0.6180339) % 1 > q) continue; up = Math.min(2.6, q ** -0.5); }
      let l = 0; while (l < far.length - 1 && d > far[l] * k) l++; const main = meshes[v[i]][l]; if (!main) continue;
      const ball = main.geometry.boundingSphere!, big = Math.max(Math.hypot(m[j], m[j + 1], m[j + 2]), Math.hypot(m[j + 4], m[j + 5], m[j + 6]), Math.hypot(m[j + 8], m[j + 9], m[j + 10])) * up, r = (ball.radius + Math.hypot(ball.center.x, ball.center.z)) * big + 4, wx = m[j + 12] + ox, wz = m[j + 14] + oz;
      const put = (q: THREE.InstancedMesh) => { const n = q.count++, M = q.instanceMatrix.array as Float32Array, C = q.instanceColor!.array as Float32Array; for (let e = 0; e < 16; e++) M[n * 16 + e] = e < 12 && (e < 4 || e > 7) ? m[j + e] * up : e < 8 ? m[j + e] * Math.min(1.5, up) : m[j + e]; C[n * 3] = c[i * 3]; C[n * 3 + 1] = c[i * 3 + 1]; C[n * 3 + 2] = c[i * 3 + 2]; if (last && l === far.length - 1) for (let e = 0; e < 3; e++) C[n * 3 + e] *= last[e]; };
      if (look.seen(wx, wz, r)) put(main);
      const near = casts[0][v[i]][l]; if (near) { const s = look.cast(wx, m[j + 13], wz, (ball.center.y + ball.radius) * big, r); if (s & 1) put(near); if (s & 2) put(casts[1][v[i]][l]!); }
    }
    for (const q of all) if (q) { q.visible = q.count > 0; for (const [a, w] of [[q.instanceMatrix, 16], [q.instanceColor!, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, q.count * w); a.needsUpdate = true; } }
  }
}
