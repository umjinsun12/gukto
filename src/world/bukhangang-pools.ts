import * as THREE from 'three';
import { Cells } from '../core/cells';
import { lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { PONDS, STEPS } from '../sections/bukhangang.wet';
import { BROOK_RILLS } from '../sections/bukhangang.brook12';
import { brookSkin } from './bukhangang-spots3';

/** 물가 생태공원과 둑 밑의 못(sections/bukhangang.wet.ts). 땅을 파고, 물을 채우고, 가장자리에 돌을 두른다 */
interface Pool { edge: 'stone' | 'reed' | 'river' | 'fen'; y: number; p: readonly number[]; a: number; b: number; c: number; d: number }
type Height = (x: number, z: number) => number;
const known = new WeakMap<Route, Pool[]>();
/** 물 높이는 둘레 2m 밖 땅 가운데 낮은 쪽(아래에서 넷째 몫)에서 잰다. 자리만 볼 때는 land 를 비운다 */
function pools(route: Route, land?: Height): Pool[] {
  const had = known.get(route); if (had) return had; const list = lay(route); if (!land) return list;
  for (const q of list) if (q.edge !== 'river' && q.edge !== 'fen') { const cx = (q.a + q.b) / 2, cz = (q.c + q.d) / 2, ring: number[] = []; for (let i = 0; i < q.p.length; i += 2) { const u = q.p[i] - cx, v = q.p[i + 1] - cz, l = Math.hypot(u, v) || 1; ring.push(land(q.p[i] + (u / l) * 2, q.p[i + 1] + (v / l) * 2)); } ring.sort((a, b) => a - b); q.y = ring[Math.floor(ring.length / 4)] - q.y; }
  known.set(route, list); return list;
}
const lay = (route: Route): Pool[] => PONDS.map(([edge, y, ...p]) => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2 === 1); return { edge, y, p, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }; }).filter((q) => route.nearest((q.a + q.b) / 2, (q.c + q.d) / 2, 250));
/** 물가 줄까지의 거리. 못 안이 양수 */
function depth(q: { p: readonly number[] }, x: number, z: number) {
  const p = q.p; let on = false, m = 1e9;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1]; if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) on = !on;
    const u = bx - ax, v = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); m = Math.min(m, Math.hypot(x - ax - u * t, z - az - v * t));
  }
  return on ? m : -m;
}
/** 자리마다 못을 모두 훑지 않게 칸에 나누어 담는다. r 은 못 밖으로 살피는 거리 */
const around = (list: Pool[], r: number) => new Cells(list, (q) => [q.a - r, q.b + r, q.c - r, q.d + r]);
const near = (q: Pool, x: number, z: number, r: number) => x > q.a - r && x < q.b + r && z > q.c - r && z < q.d + r;
/** 못 바닥과 물가의 땅 높이. 물보다 낮은 둘레는 돋우고, 높은 둘레는 비스듬히 깎는다 */
export function pondGround(route: Route, land: Height): ((x: number, z: number, y: number) => number) | null {
  const list = pools(route, land); if (!list.length) return null; const cells = around(list, 5);
  return (x, z, y) => {
    const here = cells.at(x, z); if (!here.length) return y;
    // 이어진 개울의 안쪽은 옆 칸의 물가로 돋우지 않는다
    let bed = 1e9; for (const q of here) if (near(q, x, z, 0)) { const d = depth(q, x, z); if (d > 0) /* 강: 물가 줄에서 물 높이와 똑같게 두고 양쪽으로 고르게 기울인다. 턱을 두면 2.5m 땅 그물의 칸마다 물가가 톱니가 된다. 갈대밭(fen): 평평하게 두고 물줄기를 그 위에 깐다 */ bed = Math.min(bed, q.edge === 'fen' ? q.y - lerp(0.06, d * 0.55, smoothstep(4930, 4936, x)) : q.edge === 'river' ? q.y - Math.min(2.3, d * 0.55) : q.y - 0.12 - Math.min(0.9, d * 0.5)); } if (bed < 1e8) return Math.min(y, bed);
    for (const q of here) {
      if (!near(q, x, z, 5)) continue; const d = depth(q, x, z); if (d < -5) continue;
      if (q.edge === 'river' || q.edge === 'fen') { const fen = q.edge === 'fen', e = q.y - (fen ? 0.06 * smoothstep(4936, 4930, x) : 0) - d * 0.45; y = lerp(fen ? e : Math.min(y, e), y, smoothstep(0.8, 4.8, -d)); continue; }
      y = lerp(lerp(q.y + 0.22, y, smoothstep(0.2, 4.6, -d)), y, y > q.y + 0.1 && y < q.y + 0.4 ? 1 : 0);
    }
    return y;
  };
}
/** 못 위에는 풀과 나무가 나지 않게 한다 */
export function pondWater(route: Route): ((x: number, z: number) => boolean) | null { const list = pools(route), cells = around(list, 0.4); return list.length ? (x, z) => cells.at(x, z).some((q) => near(q, x, z, 0.4) && (q.edge === 'fen' ? inRills(x, z) : depth(q, x, z) > -0.4)) : null; }
/** 갈대밭 안의 물줄기와 다리 밑 물 */
const rills = BROOK_RILLS.map((p) => ({ p })), inRills = (x: number, z: number) => rills.some((q) => depth(q, x, z) > -0.3);

export function buildPonds(route: Route, group: THREE.Group, height: (x: number, z: number) => number) {
  // 징검다리: 네모난 돌을 1.15m 마다
  const steps = STEPS.filter((q) => route.nearest(q[1], q[2], 200)).flatMap(([y, x, z, X, Z]) => { const L = Math.hypot(X - x, Z - z), n = Math.round(L / 1.15), a = Math.atan2(X - x, Z - z); return Array.from({ length: n + 1 }, (_, i) => new THREE.Matrix4().makeRotationY(a + Math.sin(i * 7.3) * 0.06).setPosition(lerp(x, X, i / n), y, lerp(z, Z, i / n))); });
  if (steps.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.9, 0.7), new THREE.MeshStandardMaterial({ color: '#a7a498', roughness: 0.95, metalness: 0 }), steps.length); steps.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; group.add(m); }
  const list = pools(route); if (!list.length) return; const r = rng(2200), skin = brookSkin('#20433f', true, false, '0.40, 0.47, 0.51'), bed = new THREE.MeshStandardMaterial({ color: '#0b5647', roughness: 1, metalness: 0, side: THREE.DoubleSide }), stones: THREE.Matrix4[] = [], tone: THREE.Color[] = [], o = new THREE.Object3D();
  for (const q of list) {
    if (q.edge === 'fen') { for (const p of BROOK_RILLS) { const v = Array.from({ length: p.length / 2 }, (_, i) => new THREE.Vector2(p[i * 2], p[i * 2 + 1])), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((b) => [b.x, q.y + 0.03, b.y]), 3)); g.setIndex(THREE.ShapeUtils.triangulateShape(v, []).flat()); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap(() => [0, 1, 0]), 3)); const m = new THREE.Mesh(g, skin); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); } continue; }
    const river = q.edge === 'river'; // 강물 면이 이미 깔려 있으므로 그 밑에 어두운 바닥만 둔다
    // 물은 가장자리 밖으로 0.5m 넓게 깔고 땅이 가린다
    const v: THREE.Vector2[] = []; for (let i = 0; i < q.p.length; i += 2) v.push(new THREE.Vector2(q.p[i], q.p[i + 1])); const n = v.length, out = THREE.ShapeUtils.area(v) > 0 ? 1 : -1;
    const wide = v.map((b, i) => { const a = v[(i + n - 1) % n], c = v[(i + 1) % n], u = c.clone().sub(a).normalize(); return new THREE.Vector2(b.x + u.y * 0.5 * out, b.y - u.x * 0.5 * out); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wide.flatMap((b) => [b.x, river ? q.y - 0.35 : q.y, b.y]), 3)); g.setIndex(THREE.ShapeUtils.triangulateShape(wide, []).flat()); g.setAttribute('normal', new THREE.Float32BufferAttribute(wide.flatMap(() => [0, 1, 0]), 3));
    const m = new THREE.Mesh(g, river ? bed : skin); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
    if (q.edge !== 'stone') continue;
    for (let i = 0; i < n; i++) {
      const a = v[i], b = v[(i + 1) % n], L = a.distanceTo(b); for (let t = r() * 0.6; t < L; t += 0.75 + r() * 0.7) {
        const x = lerp(a.x, b.x, t / L) + (r() - 0.5) * 0.7, z = lerp(a.y, b.y, t / L) + (r() - 0.5) * 0.7, s = 0.24 + r() * 0.24; o.position.set(x, Math.max(q.y, height(x, z)) + s * 0.1, z); o.rotation.set(r() * 0.5, r() * 6.3, r() * 0.5); o.scale.set(s * 1.3, s * 0.72, s); o.updateMatrix();
        stones.push(o.matrix.clone()); const k = 0.72 + r() * 0.3; tone.push(new THREE.Color(k, k * 0.98, k * 0.93)); } }
  }
  if (!stones.length) return; const m = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#807e74', roughness: 0.95, metalness: 0, flatShading: true }), stones.length);
  stones.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, tone[i]); }); m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; group.add(m);
}
