import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { PlayerState } from '../core/player';
import { clamp, damp, smoothstep } from '../core/math';
import { BB, buildBike, CRANK, HOOD, PEDAL_X, R, SADDLE } from './bike';
import { loadPicture } from '../world/textures';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0);
export interface RiderAssets { model: THREE.Object3D; body: THREE.Texture; bodyN: THREE.Texture; head: THREE.Texture; shoe: THREE.Texture }

export async function loadRider(base: string): Promise<RiderAssets> {
  const t = async (n: string, srgb: boolean) => { const x = await loadPicture(`${base}tex/${n}.webp`, false); x.anisotropy = 8; x.wrapS = x.wrapT = THREE.RepeatWrapping; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
  const [g, body, bodyN, head, shoe] = await Promise.all([new GLTFLoader().loadAsync(`${base}models/rider.glb`), t('rider_body', true), t('rider_body_n', false), t('rider_head', true), t('rider_shoe', true)]);
  return { model: g.scene, body, bodyN, head, shoe };
}

/** 통풍구가 있는 자전거 헬멧. 머리뼈 기준(앞 +z, 위 +y) */
function helmet(jersey: string) {
  const shell = new THREE.MeshPhysicalMaterial({ color: '#e9eae7', roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.18, vertexColors: true, side: THREE.DoubleSide }), g = new THREE.SphereGeometry(1, 180, 84, 0, Math.PI * 2, 0, Math.PI * 0.56), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(jersey);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), side = Math.abs(x), wave = Math.cos(x * 15.7), body = smoothstep(0.12, 0.35, y) * smoothstep(0.93, 0.7, Math.abs(z)) , rib = smoothstep(-0.25, 0.2, wave), hole = body * (1 - rib) * smoothstep(0.8, 0.6, side) * smoothstep(-0.2, 0.1, Math.cos(z * 6.2 + (Math.round(x * 2.5) % 2) * 1.6) + 0.55);
    const r = 1 - hole * 0.16 + 0.018 * rib, tail = z < 0 ? 1.06 + 0.09 * Math.pow(-z, 3) : 1.02;
    p.setXYZ(i, x * 0.093 * r, 0.02 + y * 0.108 * r * (z < 0 ? 1 + z * 0.1 : 1) + (z > 0 ? 0.012 * z : 0), z * 0.128 * r * tail);
    const dark = 1 - 0.975 * smoothstep(0.18, 0.34, hole), st = Math.abs(side - 0.4) < 0.07 && hole < 0.1 ? 1 : 0; col.set([dark * (st ? a.r : 1), dark * (st ? a.g : 1), dark * (st ? a.b : 1)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Group(), black = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.7 });
  const liner = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(0.086, 0.099, 0.121).translate(0, 0.018, 0), black);
  const strap = (s: number, z: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.082, 0.02, z), V(s * 0.079, -0.05, 0.02), V(s * 0.05, -0.115, 0.055), V(0, -0.132, 0.062)]), 12, 0.0032, 5);
  const straps = new THREE.Mesh(mergeGeometries([strap(1, 0.06), strap(-1, 0.06), strap(1, -0.04), strap(-1, -0.04)])!, black);
  // 고글형 안경
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.078, 0.042, 32, 1, true, -1.05, 2.1).scale(0.92, 1, 1.06).translate(0, -0.012, 0.024), new THREE.MeshPhysicalMaterial({ color: '#101214', roughness: 0.08, metalness: 0.6, clearcoat: 1, side: THREE.DoubleSide }));
  const arms = new THREE.Mesh(mergeGeometries([1, -1].map((s) => new THREE.BoxGeometry(0.003, 0.007, 0.09).translate(s * 0.077, 0.0, 0.025)))!, black);
  o.add(new THREE.Mesh(g, shell), liner, straps, lens, arms); o.traverse((m) => { m.castShadow = true; m.receiveShadow = true; });
  return o;
}

/** 끌고 걸을 때 몸이 자전거 가운데에서 왼쪽으로 떨어진 거리(m) */
const WALK_X = 0.46;

/** 저지, 얼굴, 신발의 재질. rest 는 뼈대를 펴 둔 자세의 자리가 든 꼭짓점 자료의 이름 */
export function outfit(jersey: string, assets: RiderAssets, rest = 'position') {
  const cloth = new THREE.MeshStandardMaterial({ map: assets.body, normalMap: assets.bodyN, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.78 });
  const tone = new THREE.Color(jersey);
  cloth.onBeforeCompile = (sh) => { sh.uniforms.uJersey = { value: tone }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uJersey;').replace('#include <map_fragment>', 'vec4 kit = texture2D(map, vMapUv); diffuseColor.rgb = kit.rgb * mix(vec3(1.0), uJersey, kit.a);'); };
  const head = new THREE.MeshStandardMaterial({ map: assets.head, roughness: 0.62 });
  // 얼굴 모형에 딸린 윗가슴은 저지 깃으로 덮는다(뼈대를 펴 둔 자세의 높이로 가른다)
  head.onBeforeCompile = (sh) => { sh.uniforms.uJersey = { value: tone };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;${rest === 'position' ? '' : `\nattribute vec3 ${rest};`}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = ${rest};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uJersey; varying vec3 vRest;').replace('#include <map_fragment>', `#include <map_fragment>
      float neck = vRest.y - 0.28 * max(-vRest.z - 0.01, 0.0) * 0.0; float col_ = smoothstep(1.512, 1.509, neck), body_ = smoothstep(1.472, 1.47, neck); float zip = step(abs(vRest.x), 0.003) * step(0.0, vRest.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.036), uJersey * 0.86, body_), col_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05), zip * body_);`); };
  const shoe = new THREE.MeshStandardMaterial({ map: assets.shoe, roughness: 0.6 });
  return { cloth, head, shoe };
}

/** 사람 하나의 옷과 뼈대. 타는 자세는 물려받은 쪽이 정한다 */
export abstract class Figure {
  readonly group = new THREE.Group();
  protected readonly tilt = new THREE.Group();
  /** 뼈대는 장면에 넣지 않고 자전거 좌표에서 따로 계산한다 */
  protected readonly rig: THREE.Object3D;
  protected readonly bones = new Map<string, THREE.Bone>();
  protected readonly rest = new Map<THREE.Bone, THREE.Quaternion>();
  constructor(jersey: string, assets: RiderAssets, protected readonly hat: THREE.Group) {
    this.group.add(this.tilt);
    this.rig = clone(assets.model);
    const { cloth, head, shoe } = outfit(jersey, assets);
    const skins: THREE.SkinnedMesh[] = [];
    this.rig.traverse((o) => { if ((o as THREE.Bone).isBone) { const b = o as THREE.Bone; this.bones.set(b.name.replace(/^Bip01_?/, ''), b); this.rest.set(b, b.quaternion.clone()); } if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh); });
    for (const m of skins) {
      const n = (m.material as THREE.Material).name; m.material = n === 'body' ? cloth : n.endsWith('head') ? head : shoe;
      m.removeFromParent(); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.bindMode = 'detached'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.tilt.add(m);
    }
    this.tilt.add(this.hat);
  }

  protected at(b: THREE.Bone) { return V().setFromMatrixPosition(b.matrixWorld); }
  protected turn(b: THREE.Bone, q: THREE.Quaternion) { const pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()), wq = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(pq.invert().multiply(wq)); b.updateMatrixWorld(true); }
  protected pitch(name: string, a: number, axis = X) { this.turn(this.bones.get(name)!, new THREE.Quaternion().setFromAxisAngle(axis, a)); }
  protected aim(name: string, child: string, dir: THREE.Vector3) { const b = this.bones.get(name)!, c = this.at(this.bones.get(child)!).sub(this.at(b)).normalize(); this.turn(b, new THREE.Quaternion().setFromUnitVectors(c, dir.clone().normalize())); }
  /** 두 마디 관절: 끝이 target 에 닿고 가운데 관절은 pole 쪽으로 굽는다 */
  protected reach(a: string, b: string, c: string, target: THREE.Vector3, pole: THREE.Vector3) {
    const A = this.at(this.bones.get(a)!), B = this.at(this.bones.get(b)!), C = this.at(this.bones.get(c)!), l1 = A.distanceTo(B), l2 = B.distanceTo(C), t = target.clone().sub(A), d = clamp(t.length(), 0.05, l1 + l2 - 0.002), n = t.normalize(), k = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), side = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
    this.aim(a, b, n.clone().multiplyScalar(k).addScaledVector(side, h)); this.aim(b, c, A.addScaledVector(n, d).sub(this.at(this.bones.get(b)!)));
  }

  abstract update(p: PlayerState): void;
}

/** 자전거를 탄 사람. 내 캐릭터와 (나중에) 다른 접속자가 같은 코드를 쓴다. */
export class RiderView extends Figure {
  private readonly bike: ReturnType<typeof buildBike>;
  private phase = 0.6; private odo = NaN; private stand = 1; private last = 0;
  /** 0~1: 안장에서 일어섬, 내려서 끌고 걸음, 페달을 멈춤. climbing 은 오르막에 들어선 뒤의 시간 */
  private rise = 0; private walk = 0; private coast = 0; private climbing = 0; private step = 0; private breath = 0;

  constructor(jersey: string, assets: RiderAssets) { super(jersey, assets, helmet(jersey)); this.bike = buildBike(jersey); this.tilt.add(this.bike.root); }

  update(p: PlayerState) {
    const now = performance.now() / 1000, dt = clamp(now - this.last, 0, 0.1); this.last = now; this.breath += dt;
    this.group.position.set(p.x, p.y, p.z);
    this.group.rotation.set(0, p.heading, 0);
    // 순간 이동하면 페달을 그만큼 돌리지 않는다
    const ds = Number.isFinite(this.odo) && Math.abs(p.odometer - this.odo) < 8 ? p.odometer - this.odo : 0; this.odo = p.odometer;
    const v = Math.abs(p.speed); this.stand = damp(this.stand, v < 0.35 && !p.walk ? 1 : 0, 6, dt);
    // 오르막에서는 페달이 느려지고, 가파르면 이따금 일어선다. 내리막에서는 페달을 멈춘다. 아주 급하면 내려서 끈다
    const g = v > 0.35 ? p.grade : 0; this.climbing = g > 0.04 ? this.climbing + dt : 0;
    const lift = smoothstep(0.045, 0.07, g) * smoothstep(-0.25, 0.25, Math.sin(this.climbing * 0.16) + (g > 0.08 ? 0.55 : 0));
    this.rise = damp(this.rise, p.walk ? 0 : lift, 2.5, dt); this.walk = damp(this.walk, p.walk ? 1 : 0, 4, dt); this.coast = damp(this.coast, smoothstep(-0.02, -0.035, g), 2, dt);
    this.phase += ds * clamp(8.3 / Math.max(v, 2.6), 0.7, 3) * (1 - 0.35 * smoothstep(0.015, 0.07, g)) * (1 - this.coast) * (1 - this.walk); this.step += ds * 5.8;
    const sway = Math.sin(this.phase) * 0.012 * smoothstep(1, 5, v) * (1 - this.stand) * (1 - this.walk), w = this.stand, up = this.rise, k = smoothstep(0, 1, this.walk), rock = Math.sin(this.phase) * 0.07 * up;
    this.tilt.rotation.set(-p.pitch, 0, p.lean * 0.42 * (1 - k) + sway * 0.5 + rock - w * 0.13);
    const { bike } = this; for (const o of bike.wheels) o.rotation.x = p.odometer / R;
    bike.steer.quaternion.setFromAxisAngle(bike.axis, -p.lean * 0.3 - sway * 0.8 - rock * 0.5 + w * 0.16);
    const a = this.phase; bike.crank.rotation.x = a;

    // --- 자세 ---
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    this.rig.position.set(0, 0, 0); this.rig.updateMatrixWorld(true);
    const B = (n: string) => this.bones.get(n)!;
    this.pitch('Pelvis', (0.56 - w * 0.12) * (1 - k) + k * 0.16 + up * 0.06); this.pitch('Spine', 0.09); this.pitch('Spine1', 0.15 + Math.sin(this.breath * 1.9) * 0.006); this.pitch('Spine2', 0.12); this.pitch('Neck', -0.3 + k * 0.12); this.pitch('Head', -0.42 + k * 0.2);
    if (sway) this.pitch('Pelvis', sway * 1.6, V(0, 0, 1));
    const hip = this.at(B('L_Thigh')).add(this.at(B('R_Thigh'))).multiplyScalar(0.5), want = V(Math.sin(a) * -0.004 + rock * 0.9, SADDLE.y + 0.082 + up * 0.03, SADDLE.z + 0.012 + up * 0.2).lerp(V(WALK_X, 0.89 + Math.abs(Math.cos(this.step)) * 0.02, 0.1), k); this.rig.position.copy(want.sub(hip)); this.rig.updateMatrixWorld(true);
    for (const [s, n] of [[-1, 'R'], [1, 'L']] as const) {
      const cy = Math.cos(a) * s * CRANK, cz = Math.sin(a) * s * CRANK, toe = 0.3 + 0.2 * Math.sin(a + (s > 0 ? 0 : Math.PI) - 2.2); // 발끝을 살짝 내리고 돌린다
      const pedal = V(s * PEDAL_X, BB.y + cy, BB.z + cz), ball = pedal.clone().add(V(0, 0.018, 0)), foot = V(0, -Math.sin(toe), Math.cos(toe)), heel = V(0, Math.cos(toe), Math.sin(toe));
      const ankle = ball.addScaledVector(foot, -0.125).addScaledVector(heel, 0.082);
      let dir = foot; const pole = V(s * 0.1, 0.25, 1);
      if (k > 0.001) { // 자전거 왼쪽에서 걷는다. 디딘 발은 땅에 붙어 뒤로 가고, 드는 발은 앞으로 나온다
        const q = this.step + (s > 0 ? 0 : Math.PI), fwd = Math.cos(q) * 0.27, air = Math.max(0, -Math.sin(q)); ankle.lerp(V(WALK_X + s * 0.09, 0.1 + air * 0.13, 0.08 + fwd), k); dir = foot.clone().lerp(V(0, fwd < 0 && air > 0 ? -0.7 : 0.05, 1), k); }
      if (s > 0 && w > 0.001) { ankle.lerp(V(0.21, 0.2, -0.02), w); dir = foot.clone().lerp(V(0.12, -0.75, 0.75), w); }
      this.reach(`${n}_Thigh`, `${n}_Calf`, `${n}_Foot`, ankle, pole); this.aim(`${n}_Foot`, `${n}_Toe0`, dir.clone().add(V(s * 0.05, -0.18, 0)));
      bike.pedals[s < 0 ? 0 : 1].rotation.x = -a + toe * (s > 0 ? 1 - w : 1);
      // 손: 브레이크 후드를 잡는다
      const turned = V(s * HOOD.x, HOOD.y, HOOD.z).sub(bike.steer.position).applyQuaternion(bike.steer.quaternion).add(bike.steer.position), wrist = turned.clone().add(V(s * 0.012, 0.022, -0.078)); const palm = V(-s * 0.12, -0.22, 1), elbow = V(s * 0.75, -1, -0.35);
      if (k > 0.001) { // 오른손은 핸들 가운데를 밀고 왼팔은 걸음에 맞춰 흔든다
        const swing = -Math.cos(this.step) * 0.16; if (s < 0) wrist.lerp(V(0.06, 0.93, 0.36), k); else { wrist.lerp(V(WALK_X + 0.27, 0.88 + Math.abs(swing) * 0.15, 0.16 + swing), k); palm.lerp(V(0, -1, 0.25), k); elbow.lerp(V(0.25, 0, -1), k); } }
      this.reach(`${n}_UpperArm`, `${n}_Forearm`, `${n}_Hand`, wrist, elbow); this.aim(`${n}_Hand`, `${n}_Finger2`, palm);
      for (const [f, k] of [[1, 0.35], [2, 0.75], [3, 0.95], [4, 1.05]] as const) for (const j of ['', '1', '2']) { const b = this.bones.get(`${n}_Finger${f}${j}`); if (b) this.turn(b, new THREE.Quaternion().setFromAxisAngle(V(0.9, -s * 0.35, 0).normalize(), k * (j ? 0.75 : 0.55))); }
      { const b = this.bones.get(`${n}_Finger0`); if (b) this.turn(b, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s * 0.25)); }
    }
    const h = B('Head'); this.hat.position.copy(this.at(h)); this.hat.quaternion.setFromAxisAngle(X, 0.56 + 0.36 - 0.72 - w * 0.12 - k * 0.08 + up * 0.06); this.hat.position.add(V(0, 0.118, 0.028).applyQuaternion(this.hat.quaternion));
  }
}
