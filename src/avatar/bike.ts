import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** 56 크기 로드바이크. 앞이 +z, 왼쪽이 +x, 바닥이 y=0. 단위 m */
export const R = 0.336, BB = new THREE.Vector3(0, 0.27, -0.06), CRANK = 0.1725, REAR = -0.465, FRONT = 0.525, PEDAL_X = 0.128;
export const SADDLE = new THREE.Vector3(0, 0.955, -0.262), HOOD = new THREE.Vector3(0.205, 0.925, 0.5);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Geo = THREE.BufferGeometry;
const clean = (g: Geo) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
export class Kit {
  private readonly m = new Map<THREE.Material, Geo[]>();
  add(mat: THREE.Material, ...g: Geo[]) { const a = this.m.get(mat) ?? []; a.push(...g.map(clean)); this.m.set(mat, a); return this; }
  build() { const o = new THREE.Group(); for (const [mat, g] of this.m) { const x = new THREE.Mesh(mergeGeometries(g)!, mat); x.castShadow = x.receiveShadow = true; o.add(x); } return o; }
}
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, seg = 14, flat = 1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1); if (flat !== 1) g.scale(flat, 1, 1); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
export const curve = (p: THREE.Vector3[], r: number, n = 24, seg = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), n, r, seg);
export const disc = (r0: number, r1: number, w: number, x: number, seg = 40) => new THREE.LatheGeometry([[r0, -w], [r1, -w], [r1, w], [r0, w], [r0, -w]].map(([a, b]) => new THREE.Vector2(a, b)), seg).rotateZ(-Math.PI / 2).translate(x, 0, 0);
export const cube = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function buildBike(accent: string) {
  const std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const paint = new THREE.MeshPhysicalMaterial({ color: '#1b2229', roughness: 0.42, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.14 });
  const trim = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.4, metalness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.14 });
  const rubber = std('#17181a', 0.86), black = std('#1a1b1d', 0.55, 0.1), carbon = std('#141517', 0.36, 0.2), steel = std('#a9adb2', 0.32, 0.95), dark = std('#55585c', 0.4, 0.9), tape = std('#222325', 0.92), bottle = std('#d9dcdc', 0.45), lamp = std('#6a0d0b', 0.35, 0, { emissive: '#ff2414', emissiveIntensity: 1.6 });
  const root = new THREE.Group();

  // --- 바퀴 ---
  const wheel = (rear: boolean) => {
    const k = new Kit(), prof = [[R - 0.062, 0.004], [R - 0.055, 0.0105], [R - 0.036, 0.0125], [R - 0.026, 0.0118], [R - 0.026, -0.0118], [R - 0.036, -0.0125], [R - 0.055, -0.0105], [R - 0.062, -0.004], [R - 0.062, 0.004]];
    k.add(carbon, new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 72).rotateZ(-Math.PI / 2));
    k.add(rubber, new THREE.TorusGeometry(R - 0.0145, 0.0145, 12, 80).rotateY(Math.PI / 2));
    const hubW = rear ? 0.034 : 0.036; k.add(black, new THREE.CylinderGeometry(0.014, 0.014, 0.075, 16).rotateZ(Math.PI / 2), disc(0.008, 0.026, 0.0015, hubW), disc(0.008, 0.026, 0.0015, -hubW));
    const n = 24; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, a = (i / n) * Math.PI * 2, b = a + (i % 4 < 2 ? 0.62 : -0.62); k.add(steel, rod(V(side * hubW, Math.cos(b) * 0.024, Math.sin(b) * 0.024), V(side * 0.003, Math.cos(a) * (R - 0.06), Math.sin(a) * (R - 0.06)), 0.0011, 0.0011, 4)); }
    k.add(steel, disc(0.056, 0.08, 0.0009, 0.048)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.add(dark, rod(V(0.048, Math.cos(a) * 0.012, Math.sin(a) * 0.012), V(0.048, Math.cos(a + 0.4) * 0.06, Math.sin(a + 0.4) * 0.06), 0.003, 0.003, 5)); }
    if (rear) for (let i = 0; i < 9; i++) { const r = 0.024 + i * 0.0042; k.add(i % 2 ? steel : dark, disc(0.016, r, 0.0009, -0.045 + i * 0.0032, 32)); }
    k.add(steel, rod(V(0, R - 0.062, 0), V(0, R - 0.1, 0), 0.0022, 0.0022, 6)); // 밸브
    return k.build();
  };
  const rearWheel = wheel(true); rearWheel.position.set(0, R, REAR); root.add(rearWheel);

  // --- 차체 ---
  const k = new Kit(), st = V(0, 0.785, -0.212), htT = V(0, 0.835, 0.322), htB = V(0, 0.69, 0.37), axle = V(0, R, REAR);
  const smoothTube = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, flat = 1) => rod(a, b, r0, r1, 20, flat);
  k.add(paint, smoothTube(BB, htB.clone().lerp(htT, 0.12), 0.025, 0.0225), smoothTube(BB, st, 0.0195, 0.0165), smoothTube(st.clone().lerp(BB, 0.07), htT.clone().lerp(htB, 0.16), 0.0155, 0.0175), smoothTube(htB, htT, 0.024, 0.0215), new THREE.SphereGeometry(0.03, 16, 12).scale(1.2, 1, 1).translate(BB.x, BB.y, BB.z));
  k.add(black, new THREE.CylinderGeometry(0.0225, 0.0225, 0.086, 20).rotateZ(Math.PI / 2).translate(BB.x, BB.y, BB.z));
  for (const s of [-1, 1]) {
    k.add(paint, curve([BB.clone().add(V(s * 0.03, 0, -0.02)), V(s * 0.045, 0.285, -0.2), V(s * 0.062, R - 0.004, REAR + 0.03), V(s * 0.064, R, REAR)], 0.0095), curve([V(s * 0.016, 0.7, -0.192), V(s * 0.04, 0.62, -0.25), V(s * 0.06, 0.42, -0.41), V(s * 0.064, R, REAR)], 0.0068));
    k.add(black, rod(axle.clone().setX(s * 0.05), axle.clone().setX(s * 0.071), 0.011));
  }
  k.add(trim, rod(BB.clone().lerp(htB, 0.36), BB.clone().lerp(htB, 0.62), 0.0247, 0.0238, 20));
  // 싯포스트와 안장
  k.add(carbon, rod(st, V(0, 0.905, -0.252), 0.0137), cube(0.03, 0.02, 0.04, 0, 0.908, -0.254)); for (const s of [-1, 1]) k.add(steel, curve([V(s * 0.02, 0.928, -0.35), V(s * 0.022, 0.912, -0.3), V(s * 0.02, 0.912, -0.22), V(s * 0.01, 0.93, -0.14)], 0.0035, 14, 6));
  { const g = new THREE.SphereGeometry(1, 36, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (z + 1) / 2, w = 0.019 + 0.054 * Math.pow(Math.max(0, 1 - t * 1.12), 1.35) + 0.006; p.setXYZ(i, x * w, 0.942 + (y > 0 ? y * 0.013 : y * 0.022 * (1 - t * 0.4)) + 0.012 * Math.pow(1 - t, 4) - (y > 0 && Math.abs(x) < 0.22 && t < 0.75 ? 0.004 : 0), SADDLE.z - 0.09 + t * 0.262); } g.computeVertexNormals(); k.add(black, g); }
  // 안장 가방과 뒷불
  { const g = new THREE.SphereGeometry(1, 18, 12).scale(0.036, 0.032, 0.058).translate(0, 0.892, -0.352); k.add(tape, g); k.add(lamp, new THREE.BoxGeometry(0.022, 0.03, 0.014).translate(0, 0.845, -0.256)); k.add(black, cube(0.026, 0.036, 0.012, 0, 0.845, -0.247)); }
  // 물통
  for (const [a, b, m] of [[BB, htB, bottle], [BB, st, black]] as const) { const d = b.clone().sub(a).normalize(), n = V(0, -d.z, d.y).multiplyScalar(a === BB && b === htB ? 1 : -1); const o = b === st ? V(0, 0, 1) : n; const p0 = a.clone().addScaledVector(d, 0.13).addScaledVector(b === st ? V(0, -d.z, d.y).normalize() : o, 0.058), p1 = p0.clone().addScaledVector(d, 0.15); k.add(m, rod(p0, p1, 0.0355), rod(p1, p1.clone().addScaledVector(d, 0.022), 0.033, 0.018), rod(p1.clone().addScaledVector(d, 0.022), p1.clone().addScaledVector(d, 0.045), 0.012)); k.add(carbon, rod(p0.clone().addScaledVector(d, 0.06), p0.clone().addScaledVector(d, 0.068), 0.0375)); }
  // 변속기와 체인
  const cx = -0.044, cog = V(cx, R, REAR), cr = 0.081, rr = 0.036, dir = BB.clone().sub(cog).setX(0).normalize(), up = V(0, dir.z, -dir.y), j1 = V(cx, R - 0.072, REAR + 0.028), j2 = V(cx, R - 0.128, REAR + 0.045);
  const link = (a: THREE.Vector3, b: THREE.Vector3) => rod(a, b, 0.0042, 0.0042, 6, 0.8);
  k.add(dark, link(cog.clone().addScaledVector(up, rr), V(cx, BB.y, BB.z).addScaledVector(up, cr)), link(j2.clone().add(V(0, -0.011, 0)), V(cx, BB.y, BB.z).addScaledVector(up, -cr)), link(cog.clone().add(V(0, -rr, 0.012)), j1.clone().add(V(0, 0.004, 0.013))), link(j1.clone().add(V(0, 0, -0.012)), j2.clone().add(V(0, 0, 0.012))));
  k.add(black, rod(j1, j2, 0.008, 0.007, 8, 0.7), disc(0.003, 0.0115, 0.002, 0).translate(cx, j1.y, j1.z), disc(0.003, 0.0115, 0.002, 0).translate(cx, j2.y, j2.z), curve([V(-0.066, R - 0.012, REAR + 0.005), V(-0.075, R - 0.04, REAR + 0.02), V(-0.06, j1.y, j1.z)], 0.009, 8, 8), cube(0.018, 0.045, 0.03, 0.05, R + 0.062, REAR + 0.05), cube(0.012, 0.05, 0.03, cx, 0.375, -0.115));
  root.add(k.build());

  // --- 앞쪽(조향) ---
  const steer = new THREE.Group(), pivot = V(0, 0.69, 0.37), axis = htT.clone().sub(htB).normalize(); steer.position.copy(pivot); const f = new Kit(), S = (x: number, y: number, z: number) => V(x, y, z).sub(pivot);
  for (const s of [-1, 1]) f.add(paint, curve([S(s * 0.018, 0.685, 0.378), S(s * 0.04, 0.65, 0.4), S(s * 0.052, 0.5, 0.452), S(s * 0.054, R, FRONT)], 0.0115)), f.add(black, rod(S(s * 0.045, R, FRONT), S(s * 0.062, R, FRONT), 0.01));
  f.add(paint, new THREE.SphereGeometry(0.028, 16, 12).translate(0, 0.688 - pivot.y, 0.374 - pivot.z)); f.add(black, cube(0.016, 0.045, 0.028, 0.052, 0.41 - pivot.y, 0.462 - pivot.z));
  f.add(carbon, rod(S(0, 0.836, 0.322), S(0, 0.882, 0.307), 0.0185), rod(S(0, 0.868, 0.314), S(0, 0.886, 0.41), 0.0155, 0.0165), rod(S(-0.045, 0.887, 0.412), S(0.045, 0.887, 0.412), 0.0158));
  for (const s of [-1, 1]) {
    f.add(carbon, rod(S(s * 0.04, 0.887, 0.412), S(s * 0.12, 0.887, 0.412), 0.0133));
    f.add(tape, curve([S(s * 0.115, 0.887, 0.412), S(s * 0.185, 0.887, 0.414), S(s * 0.206, 0.886, 0.44), S(s * 0.208, 0.878, 0.487), S(s * 0.21, 0.838, 0.508), S(s * 0.212, 0.788, 0.49), S(s * 0.214, 0.765, 0.44), S(s * 0.216, 0.762, 0.375)], 0.0158, 40, 10));
    { const g = new THREE.SphereGeometry(1, 16, 12).scale(0.0165, 0.02, 0.05).rotateX(-0.22).translate(s * 0.207, 0.898 - pivot.y, 0.512 - pivot.z); f.add(rubber, g, new THREE.SphereGeometry(1, 12, 10).scale(0.012, 0.024, 0.014).translate(s * 0.206, 0.925 - pivot.y, 0.549 - pivot.z)); }
    f.add(dark, curve([S(s * 0.208, 0.888, 0.548), S(s * 0.215, 0.845, 0.563), S(s * 0.222, 0.795, 0.55)], 0.0062, 12, 8));
    f.add(black, curve([S(s * 0.19, 0.878, 0.43), S(s * 0.09, 0.85, 0.46), S(s * 0.02, 0.76, 0.44), S(s * 0.028, 0.66, 0.41)], 0.0026, 24, 5));
  }
  f.add(black, cube(0.048, 0.012, 0.075, 0, 0.905 - pivot.y, 0.455 - pivot.z)); // 속도계
  f.add(std('#0b1416', 0.12, 0.1, { emissive: '#1c3a3a', emissiveIntensity: 0.4 }), cube(0.04, 0.002, 0.058, 0, 0.912 - pivot.y, 0.455 - pivot.z)); f.add(black, rod(S(0, 0.862, 0.428), S(0, 0.862, 0.49), 0.013, 0.015));
  steer.add(f.build()); const frontWheel = wheel(false); frontWheel.position.copy(S(0, R, FRONT)); steer.add(frontWheel); root.add(steer);

  // --- 크랭크 ---
  const crank = new THREE.Group(), c = new Kit(); crank.position.copy(BB);
  c.add(dark, disc(0.062, 0.083, 0.0012, -0.044, 56), disc(0.052, 0.068, 0.0012, -0.051, 48)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; c.add(carbon, rod(V(-0.056, 0, 0), V(-0.05, Math.cos(a) * 0.07, Math.sin(a) * 0.07), 0.009, 0.006, 8)); }
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; c.add(dark, cube(0.002, 0.006, 0.0055, 0, 0, 0).translate(0, 0.0845, 0).rotateX(a).translate(-0.044, 0, 0)); }
  const pedals: THREE.Group[] = [];
  for (const s of [-1, 1]) { const y = s * CRANK; c.add(carbon, rod(V(s * 0.058, 0, 0), V(s * 0.07, y, 0), 0.0145, 0.0095, 12, 0.62), rod(V(s * 0.045, 0, 0), V(s * 0.068, 0, 0), 0.013), rod(V(s * 0.066, y, 0), V(s * 0.082, y, 0), 0.008));
    const p = new THREE.Group(), q = new Kit(); q.add(black, cube(0.082, 0.014, 0.072, 0, 0, 0), rod(V(-s * 0.05, 0, 0), V(s * 0.04, 0, 0), 0.007)); p.add(q.build()); p.position.set(s * PEDAL_X, y, 0); crank.add(p); pedals.push(p); }
  crank.add(c.build()); root.add(crank);
  return { root, steer, axis, crank, pedals, wheels: [rearWheel, frontWheel] };
}
