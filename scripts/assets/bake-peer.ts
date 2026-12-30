// 같이 달리는 사람의 가벼운 모형을 만든다. bake_peer.mjs 가 브라우저에서 부른다.
// 내 캐릭터(RiderView)를 페달 여덟 자리와 선 자세로 세워 꼭짓점을 적고, 면을 줄인다. 자전거는 적은 면으로 새로 만든다
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { createPlayer } from '../../src/core/player';
import { loadRider, RiderView } from '../../src/avatar/rider';
import { BB, CRANK, HOOD, PEDAL_X, R, rod, SADDLE } from '../../src/avatar/bike';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), REAR = -0.465, FRONT = 0.525, PHASES = 8, POSES = PHASES + 1;
type Part = { rest: Float32Array; uv: Float32Array; color: Uint8Array; kind: Uint8Array; index: Uint32Array; pos: Float32Array[]; nor: Float32Array[] };
/** 옷 색을 입힐 꼭짓점의 표시 */ const JERSEY = 255;

/** 남은 면이 쓰는 꼭짓점만 남긴다 */
function pack(p: Part, index: Uint32Array): Part {
  const map = new Map<number, number>(), idx = new Uint32Array(index.length); index.forEach((v, i) => { if (!map.has(v)) map.set(v, map.size); idx[i] = map.get(v)!; });
  const take = <T extends Float32Array | Uint8Array>(a: T, n: number) => { const o = new (a.constructor as { new(n: number): T })(map.size * n); for (const [f, t] of map) for (let k = 0; k < n; k++) o[t * n + k] = a[f * n + k]; return o; };
  return { rest: take(p.rest, 3), uv: take(p.uv, 2), color: take(p.color, 4), kind: take(p.kind, 1), index: idx, pos: p.pos.map((a) => take(a, 3)), nor: p.nor.map((a) => take(a, 3)) };
}
const thin = (p: Part, tris: number) => { const [i] = S.simplify(p.index, p.rest, 3, tris * 3, 0.2); return pack(p, i); };
/** 자세마다 면에서 법선을 다시 잰다. 같은 자리의 꼭짓점은 함께 잰다 */
function normals(p: Part) {
  const same = new Map<string, number>(), id = new Uint32Array(p.rest.length / 3); for (let i = 0; i < id.length; i++) { const k = [0, 1, 2].map((c) => Math.round(p.rest[i * 3 + c] * 2e4)).join(); if (!same.has(k)) same.set(k, i); id[i] = same.get(k)!; }
  p.nor = p.pos.map((q) => { const n = new Float32Array(q.length), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0); for (let t = 0; t < p.index.length; t += 3) { const [i, j, k] = [0, 1, 2].map((e) => p.index[t + e]); a.fromArray(q, i * 3); b.fromArray(q, j * 3).sub(a); c.fromArray(q, k * 3).sub(a); b.cross(c); for (const v of [i, j, k]) { n[id[v] * 3] += b.x; n[id[v] * 3 + 1] += b.y; n[id[v] * 3 + 2] += b.z; } } const o = new Float32Array(q.length); for (let i = 0; i < id.length; i++) a.fromArray(n, id[i] * 3).normalize().toArray(o, i * 3); return o; });
}

export async function bake() {
  await S.ready;
  const view = new RiderView('#ff0000', await loadRider('/')) as unknown as { group: THREE.Group; tilt: THREE.Group; hat: THREE.Group; phase: number; stand: number; coast: number; update(p: unknown): void };
  const p = createPlayer('x', '', '', '#ff0000'); p.speed = 6;
  const skins: THREE.SkinnedMesh[] = [], hats: THREE.Mesh[] = []; view.tilt.children.forEach((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh); }); view.hat.traverse((o) => { if ((o as THREE.Mesh).isMesh) hats.push(o as THREE.Mesh); });
  const name = (m: THREE.Mesh) => { const t = ((m.material as THREE.MeshStandardMaterial).map?.image as HTMLImageElement | undefined); return t?.currentSrc ?? t?.src ?? ''; };
  const blank = (g: THREE.BufferGeometry): Part => { const n = g.attributes.position.count; return { rest: Float32Array.from(g.attributes.position.array), uv: g.attributes.uv ? Float32Array.from(g.attributes.uv.array) : new Float32Array(n * 2), color: new Uint8Array(n * 4).fill(255), kind: new Uint8Array(n), index: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i), pos: [], nor: [] }; };
  const body = skins.map((m) => ({ m, part: blank(m.geometry) }));
  // 헬멧: 겉은 면을 많이 줄이고, 안감과 끈은 뺀다. 옷 색 줄은 표시만 남긴다
  const shell = hats[0], lens = hats[3], hatG = [shell, lens].map((m, k) => { const g = blank(m.geometry), c = m.geometry.attributes.color; for (let i = 0; i < g.kind.length; i++) { const r = c?.getX(i) ?? 1, gr = c?.getY(i) ?? 1, red = !k && r > 0.5 && gr < 0.4 * r; const v = k ? 26 : red ? 235 : Math.round(232 * Math.pow(Math.min(gr, 1), 1 / 2.2)); g.color.set([v, v, v, red ? JERSEY : 0], i * 4); } return { m, part: g }; });
  const poses = Array.from({ length: POSES }, (_, i) => i), q = V(0, 0, 0);
  // --- 자전거 ---
  const geos: { g: THREE.BufferGeometry; color: string; kind?: number; jersey?: boolean; crank?: number }[] = [], add = (color: string, g: THREE.BufferGeometry, more = {}) => geos.push({ g, color, ...more });
  const st = V(0, 0.785, -0.212), top = V(0, 0.835, 0.322), low = V(0, 0.69, 0.37), rear = V(0, R, REAR), front = V(0, R, FRONT);
  for (const [z, kind] of [[REAR, 1], [FRONT, 2]] as const) {
    add('#17181a', new THREE.TorusGeometry(R - 0.017, 0.017, 4, 22).rotateY(Math.PI / 2).translate(0, R, z), { kind }); add('#141517', new THREE.TorusGeometry(R - 0.046, 0.016, 3, 22).scale(1, 1, 0.7).rotateY(Math.PI / 2).translate(0, R, z), { kind });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add('#8d9196', rod(V(i % 2 ? 0.02 : -0.02, R, z), V(0, R + Math.cos(a) * (R - 0.05), z + Math.sin(a) * (R - 0.05)), 0.0016, 0.0016, 3), { kind }); }
  }
  const tube = (c: string, a: THREE.Vector3, b: THREE.Vector3, r: number, more = {}) => add(c, rod(a, b, r, r, 6), more), P = '#1b2229';
  tube(P, BB, low, 0.024); tube(P, BB, st, 0.018); tube(P, st, top, 0.017); tube(P, low, top, 0.023); tube(P, BB.clone().lerp(low, 0.34), BB.clone().lerp(low, 0.64), 0.0262, { jersey: true });
  for (const s of [-1, 1]) { tube(P, BB, rear.clone().setX(s * 0.06), 0.009); tube(P, st, rear.clone().setX(s * 0.06), 0.007); tube('#141517', low, front.clone().setX(s * 0.05), 0.012); tube('#222325', V(0, 0.905, 0.36), V(s * 0.2, 0.905, 0.38), 0.015); tube('#222325', V(s * 0.2, 0.905, 0.38), V(HOOD.x * s, HOOD.y + 0.005, HOOD.z + 0.02), 0.018); tube('#222325', V(HOOD.x * s, HOOD.y, HOOD.z), V(s * 0.21, 0.79, 0.42), 0.014); }
  tube('#141517', top, V(0, 0.905, 0.36), 0.018); tube('#141517', st, V(0, 0.93, -0.255), 0.0137);
  add('#1a1b1d', new THREE.SphereGeometry(1, 8, 5).scale(0.068, 0.022, 0.075).translate(0, SADDLE.y - 0.018, SADDLE.z - 0.055)); add('#1a1b1d', new THREE.SphereGeometry(1, 6, 4).scale(0.028, 0.02, 0.1).translate(0, SADDLE.y - 0.018, SADDLE.z + 0.06));
  add('#d9dcdc', rod(BB.clone().lerp(st, 0.35).add(V(0, 0, 0.045)), BB.clone().lerp(st, 0.72).add(V(0, 0, 0.045)), 0.034, 0.034, 8)); add('#ff3a24', new THREE.BoxGeometry(0.03, 0.045, 0.02).translate(0, 0.84, -0.26));
  add('#55585c', new THREE.CylinderGeometry(0.085, 0.085, 0.006, 14).rotateZ(Math.PI / 2).translate(-0.05, BB.y, BB.z));
  for (const s of [-1, 1]) add('#2b2d30', rod(V(s * 0.075, BB.y, BB.z), V(s * 0.085, BB.y + s * CRANK, BB.z), 0.013, 0.011, 5), { crank: 1 });
  for (const s of [-1, 1]) add('#1a1b1d', new THREE.BoxGeometry(0.09, 0.018, 0.075).translate(s * PEDAL_X, BB.y + s * CRANK, BB.z), { crank: 2, kind: 0 });
  const bike = geos.map(({ g, color, kind = 0, jersey, crank = 0 }) => {
    const h = g.index ? g : g, part = blank(h), c = new THREE.Color(color).convertLinearToSRGB(), side = Math.sign(h.attributes.position.getX(0)) || 1; part.kind.fill(kind); for (let i = 0; i < part.kind.length; i++) part.color.set([c.r * 255, c.g * 255, c.b * 255, jersey ? JERSEY : 0], i * 4);
    for (const k of poses) { const a = k < PHASES ? (k / PHASES) * Math.PI * 2 : 0.6, o = new Float32Array(part.rest.length); for (let i = 0; i < part.kind.length; i++) { q.fromArray(part.rest, i * 3); if (crank) { const cx = V(0, BB.y, BB.z); if (crank === 1) q.sub(cx).applyAxisAngle(V(1, 0, 0), a).add(cx); else { const from = V(0, side * CRANK, 0); q.sub(cx).sub(from).add(from.applyAxisAngle(V(1, 0, 0), a)).add(cx); } } q.toArray(o, i * 3); } part.pos.push(o); }
    return part;
  });
  // --- 자세 ---
  for (const k of poses) {
    view.phase = k < PHASES ? (k / PHASES) * Math.PI * 2 : 0.6; view.stand = k < PHASES ? 0 : 1; view.coast = 0; p.speed = k < PHASES ? 6 : 0; view.update(p); view.tilt.rotation.set(0, 0, 0); view.group.updateMatrixWorld(true);
    for (const { m, part } of body) { m.skeleton.update(); const o = new Float32Array(part.rest.length); for (let i = 0; i < part.kind.length; i++) { q.fromArray(part.rest, i * 3); m.applyBoneTransform(i, q); q.toArray(o, i * 3); } part.pos.push(o); }
    for (const { m, part } of hatG) { const o = new Float32Array(part.rest.length); for (let i = 0; i < part.kind.length; i++) q.fromArray(part.rest, i * 3).applyMatrix4(m.matrixWorld).toArray(o, i * 3); part.pos.push(o); }
  }
  const pick = (w: string) => body.filter(({ m }) => name(m).includes(w)).map((x) => x.part), groups: Part[][] = [pick('rider_body').map((x) => thin(x, 1900)), pick('rider_head').map((x) => thin(x, 620)), pick('rider_shoe').map((x) => thin(x, 220)), [thin(hatG[0].part, 420), thin(hatG[1].part, 24), ...bike]];
  for (const g of groups) g.forEach(normals);
  const all = groups.flat(), sum = (f: (p: Part) => number) => all.reduce((a, x) => a + f(x), 0), nV = sum((x) => x.kind.length), nI = sum((x) => x.index.length);
  const cat = (f: (x: Part) => ArrayLike<number>) => { const o: number[] = []; for (const x of all) for (const v of Array.from(f(x))) o.push(v); return o; }, clampR = (v: number) => Math.round(Math.max(-32767, Math.min(32767, v * 16000)));
  let at = 0; const index: number[] = []; for (const x of all) { for (const v of x.index) index.push(v + at); at += x.kind.length; }
  const chunks: ArrayBufferView[] = [new Uint32Array([1, nV, nI, POSES, ...groups.map((g) => g.reduce((a, x) => a + x.index.length, 0))]), new Float32Array(cat((x) => x.uv)), new Int16Array(poses.flatMap((k) => cat((x) => x.pos[k])).map(clampR)), new Int16Array(cat((x) => x.rest).map(clampR)), new Uint16Array(index), new Int8Array(poses.flatMap((k) => cat((x) => x.nor[k])).map((v) => Math.round(v * 127))), new Uint8Array(cat((x) => x.color)), new Uint8Array(cat((x) => x.kind))];
  const out = new Uint8Array(chunks.reduce((a, c) => a + c.byteLength, 0)); let o = 0; for (const c of chunks) { out.set(new Uint8Array(c.buffer, c.byteOffset, c.byteLength), o); o += c.byteLength; }
  let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.subarray(i, i + 8192));
  return { info: { V: nV, tris: nI / 3, groups: groups.map((g) => g.reduce((a, x) => a + x.index.length / 3, 0)), bytes: out.length, uv: [Math.min(...cat((x) => x.uv)), Math.max(...cat((x) => x.uv))] }, data: btoa(s) };
}
