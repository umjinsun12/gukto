import * as THREE from 'three';
import { getFile } from '../core/at';
import { clamp, damp } from '../core/math';
import { R } from './bike';
import { outfit, type RiderAssets } from './rider';

/** scripts/assets/bake_peer.mjs 가 적은 모형: 페달 여덟 자리와 선 자세의 꼭짓점 */
export interface PeerKit { V: number; poses: number; groups: number[]; uv: Float32Array; pos: Int16Array; rest: Int16Array; index: Uint16Array; nor: Int8Array; color: Uint8Array; kind: Uint8Array }
export async function loadPeer(base: string): Promise<PeerKit> {
  const r = await getFile(`${base}models/peer.bin`); if (!r.ok) throw new Error(`peer.bin ${r.status}`);
  const b = await r.arrayBuffer(), [ver, V, I, poses, ...groups] = new Uint32Array(b, 0, 8); if (ver !== 1) throw new Error('peer.bin 판이 다릅니다');
  let at = 32; const next = <T>(C: new (b: ArrayBuffer, o: number, n: number) => T, n: number, size: number) => { const a = new C(b, at, n); at += n * size; return a; };
  return { V, poses, groups, uv: next(Float32Array, V * 2, 4), pos: next(Int16Array, V * 3 * poses, 2), rest: next(Int16Array, V * 3, 2), index: next(Uint16Array, I, 2), nor: next(Int8Array, V * 3 * poses, 1), color: next(Uint8Array, V * 4, 1), kind: next(Uint8Array, V, 1) };
}

/** 달리는 카메라만 켜는 층이라 물에는 비치지 않는다. 1번 층은 물에 비친 장면의 카메라가 쓰고, 거기에만 있는 낮은 땅이 있어 달리는 카메라가 켜면 안 된다 */
export const PEER_LAYER = 2;
const SCALE = 1 / 16000, AXLE = [0, -0.465, 0.525];

/** 같이 달리는 사람. 내 캐릭터(RiderView)를 7분의 1쯤의 면으로 줄인 것이고, 자세는 적어 둔 것 사이를 잇는다 */
export class PeerView {
  readonly group = new THREE.Group();
  private readonly tilt = new THREE.Group();
  readonly mesh: THREE.Mesh;
  private phase = Math.random() * 6; private roll = 0; private stand = 1; private lean = 0;
  constructor(jersey: string, assets: RiderAssets, private readonly kit: PeerKit) {
    const { V, uv, rest, index, color, groups } = kit, g = new THREE.BufferGeometry(), tone = new THREE.Color(jersey), c = new THREE.Color(), col = new Float32Array(V * 3);
    for (let i = 0; i < V; i++) { if (color[i * 4 + 3]) c.copy(tone); else c.setRGB(color[i * 4] / 255, color[i * 4 + 1] / 255, color[i * 4 + 2] / 255, THREE.SRGBColorSpace); c.toArray(col, i * 3); }
    const move = (n: number) => { const a = new THREE.BufferAttribute(new Float32Array(V * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', move(3)); g.setAttribute('normal', move(3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aRest', new THREE.BufferAttribute(Float32Array.from(rest, (v) => v * SCALE), 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
    let at = 0; groups.forEach((n, i) => { g.addGroup(at, n, i); at += n; }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
    const { cloth, head, shoe } = outfit(jersey, assets, 'aRest');
    this.mesh = new THREE.Mesh(g, [cloth, head, shoe, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.1 })]); this.mesh.name = 'peer'; this.mesh.receiveShadow = true; this.mesh.layers.set(PEER_LAYER);
    this.tilt.add(this.mesh); this.group.add(this.tilt); this.pose();
  }
  /** ds 는 이번에 나아간 거리(m), v 는 속도(m/s) */
  update(x: number, y: number, z: number, heading: number, pitch: number, lean: number, v: number, ds: number, dt: number) {
    this.group.position.set(x, y, z); this.group.rotation.y = heading;
    this.stand = damp(this.stand, v < 0.35 ? 1 : 0, 6, dt); this.lean = damp(this.lean, clamp(lean, -1, 1), 5, dt);
    // 빨리 감기로 달리는 사람도 페달은 사람이 돌릴 수 있는 만큼만 돈다
    this.phase += Math.min(Math.abs(ds) * clamp(8.3 / Math.max(v, 2.6), 0.7, 3), dt * 10); this.roll += Math.min(Math.abs(ds), dt * 12) / R;
    this.tilt.rotation.set(-pitch, 0, this.lean * 0.42 * (1 - this.stand) - this.stand * 0.13); this.pose();
  }
  private pose() {
    const { V, pos, nor, kind, poses } = this.kit, g = this.mesh.geometry, P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, n = V * 3, ring = poses - 1;
    const f = (((this.phase / (Math.PI * 2)) % 1) * ring + ring) % ring, i = Math.floor(f) % ring, w = this.stand, t = f - Math.floor(f), ka = (1 - t) * (1 - w), kb = t * (1 - w), a = i * n, b = ((i + 1) % ring) * n, s = ring * n, cos = Math.cos(this.roll), sin = Math.sin(this.roll);
    for (let k = 0; k < n; k++) { P[k] = (pos[a + k] * ka + pos[b + k] * kb + pos[s + k] * w) * SCALE; N[k] = nor[a + k] * ka + nor[b + k] * kb + nor[s + k] * w; }
    for (let v = 0; v < V; v++) if (kind[v]) { const k = v * 3, z0 = AXLE[kind[v]], y = P[k + 1] - R, z = P[k + 2] - z0; P[k + 1] = R + y * cos - z * sin; P[k + 2] = z0 + y * sin + z * cos; const ny = N[k + 1], nz = N[k + 2]; N[k + 1] = ny * cos - nz * sin; N[k + 2] = ny * sin + nz * cos; }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
  dispose() { this.group.removeFromParent(); this.mesh.geometry.dispose(); for (const m of this.mesh.material as THREE.Material[]) m.dispose(); }
}
