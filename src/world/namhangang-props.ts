import * as THREE from 'three';
import { YEOJUBO } from '../sections/namhangang-weirs-2';
import { box, cyl, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 여주보와 비내섬 인증센터 둘레의 작은 것. 자리는 참고 자료(2026-12), 모양과 높이는 참고 자료(여주보 2015-08, 비내섬 2026-10)에서 어림했다. 표지의 글은 옮기지 않고 판의 색과 꼴만 둔다. 좌표는 세계 좌표(m) */
const PIPE = '#aeb3b4', STEEL = '#8f9698', BLUE = '#2350b4', PALE = '#d5d9da';
/** 두 점을 잇는 둥근 관 */
const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: string) => { const d = b.clone().sub(a), l = d.length(); return cyl(r, r, l, 6, c, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)), new THREE.Vector3(1, 1, 1))); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** 화살 꼴 길 안내판. turn 은 화살이 가리키는 쪽(동쪽에서 반시계) */
function arrow(x: number, y: number, z: number, turn: number, w: number, h: number, c: string) {
  const s = new THREE.Shape([[0.05, 0], [w - 0.13, 0], [w, h / 2], [w - 0.13, h], [0.05, h]].map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.translate(0, -h / 2, -0.015);
  const line = (dy: number, l: number) => box(l, 0.035, 0.036, c === BLUE ? '#e4e9ef' : '#8d9fc0', T(x, y, z, turn).multiply(T(0.18 + l / 2, dy, 0)));
  return [tint(g, c, T(x, y, z, turn)), line(0.045, w * 0.55), line(-0.05, w * 0.36)];
}
const done = (bits: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.1 }), 0.4)); m.castShadow = m.receiveShadow = true; m.layers.enable(1); return m; };

export function yeojuProps(height: (x: number, z: number) => number) {
  const y0 = YEOJUBO.y, bits: THREE.BufferGeometry[] = [], P: [number, number] = [YEOJUBO.x - 0.2, YEOJUBO.z - 5.25];
  // 북쪽 돌기둥 위의 갈림길 표지: 은빛 기둥 둘에 파란 화살판 셋과 흰 판 하나
  for (const d of [-0.07, 0.07]) bits.push(cyl(0.04, 0.04, 1.62, 8, PIPE, T(P[0] + d, y0 + 2.75, P[1])));
  bits.push(...arrow(P[0] + 0.1, y0 + 3.36, P[1], 0.32, 1.12, 0.3, BLUE), ...arrow(P[0] + 0.1, y0 + 2.98, P[1], 0.32, 1.12, 0.3, PALE), ...arrow(P[0] - 0.05, y0 + 3.5, P[1] - 0.05, 2.2, 0.95, 0.3, BLUE), ...arrow(P[0] - 0.05, y0 + 3.3, P[1] + 0.06, 3.9, 0.95, 0.3, BLUE));
  // 돌기둥에서 보 난간이 시작하는 곳까지 이은 다섯 줄 난간
  const a = V(P[0] + 0.35, y0, P[1] - 0.2), b = V(26062.6, y0, 23474.4), up = (p: THREE.Vector3, h: number) => V(p.x, p.y + h, p.z);
  for (const h of [0.28, 0.46, 0.64, 0.82, 1.08]) bits.push(tube(up(a, h), up(b, h), h > 1 ? 0.05 : 0.032, PIPE));
  for (const t of [0.05, 0.95]) bits.push(box(0.08, 1.1, 0.14, STEEL, T(a.x + (b.x - a.x) * t, y0 + 0.55, a.z + (b.z - a.z) * t, 0.6)));
  // 초소 뒤 풀밭의 큰 파란 표지(글 없음, 흰 테)
  const sx = 26047.2, sz = 23470, sy = height(sx, sz), turn = 0.66, S = (w: number, h: number, d: number, c: string, dx: number, dy: number, dz: number) => box(w, h, d, c, T(sx, sy, sz, turn).multiply(T(dx, dy, dz)));
  for (const d of [-1.05, 1.05]) bits.push(S(0.2, 4.6, 0.2, '#83898b', d, 2.1, -0.12)); bits.push(S(3.5, 1.45, 0.05, '#e3e8ee', 0, 3.75, 0), S(3.4, 1.35, 0.05, BLUE, 0, 3.75, 0.012), S(0.62, 0.42, 0.05, '#dfe6f0', -1.15, 3.85, 0.022));
  // 벽돌 광장의 검은 돌
  const stone = new THREE.IcosahedronGeometry(0.24, 1); stone.scale(1, 0.95, 0.85); bits.push(tint(stone, '#232322', T(26064.7, y0 + 0.36, 23483.5, 0.5)));
  // 보 들머리의 흰색과 주황색 빗금 띠: 자전거길을 가로지른다
  const c0 = V(26067.9, y0 + 0.016, 23470.9), c1 = V(26071.4, y0 + 0.016, 23475.7), L = c0.distanceTo(c1), ux = (c1.x - c0.x) / L, uz = (c1.z - c0.z) / L, n = 14, flat: number[] = [], col: number[] = [], w = 0.5, c = new THREE.Color();
  for (let i = 0; i < n; i++) { const q = (u: number, v: number) => [c0.x + ux * u - uz * v, c0.y, c0.z + uz * u + ux * v], k = (t: number, v: number) => q(Math.min(L, Math.max(0, t + v * 0.5)), v), t0 = (L / n) * i, t1 = (L / n) * (i + 1); const A = k(t0, -w), B = k(t1, -w), C = k(t1, w), D = k(t0, w); flat.push(...A, ...B, ...C, ...A, ...C, ...D); c.set(i % 2 ? '#e2ddd2' : '#d99544').multiplyScalar(0.62); for (let j = 0; j < 6; j++) c.toArray(col, col.length); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const paint = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 })); paint.receiveShadow = true;
  const group = new THREE.Group(); group.add(done(bits), paint); return group;
}

export function binaeProps(level: (x: number, z: number) => number) {
  const bits: THREE.BufferGeometry[] = [], G = '#dcdedb';
  /** 물결 단면의 흰 가드레일을 한 폭의 판 셋으로 */
  const rail = (p: [number, number][], h: number, beam: boolean) => p.slice(1).forEach((q, i) => {
    const o = p[i], a = V(o[0], level(...o), o[1]), b = V(q[0], level(...q), q[1]), l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / 2)), r = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let k = 0; k <= n; k++) { const m = a.clone().lerp(b, k / n); bits.push(cyl(0.055, 0.055, h + 0.3, 7, '#c4c8c6', T(m.x, m.y + h / 2 - 0.12, m.z))); }
    for (const [dy, th, d] of beam ? [[0, 0.09, 0.05], [0.11, 0.1, 0.09], [0.22, 0.09, 0.05]] : [[0.16, 0.05, 0.05], [-0.12, 0.05, 0.05]]) bits.push(tint(new THREE.BoxGeometry(l, th, d), G, T((a.x + b.x) / 2, (a.y + b.y) / 2 + h - 0.25 + dy, (a.z + b.z) / 2, r, 0, Math.atan2(b.y - a.y, l))));
  });
  // 남쪽 작은 다리목: 길 옆 가드레일과 안길을 따라 들어가는 난간(참고 자료의 흰 선)
  rail([[44097.6, 47493.6], [44099, 47498.6]], 0.75, true); rail([[44098.8, 47493], [44105.4, 47490.4], [44112.4, 47487.8]], 0.95, false);
  // 섬 들머리 길 양옆의 낮은 흰 울타리
  const fence = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.16), r = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), y = level(...a); for (let k = 0; k <= n; k++) bits.push(box(0.05, 0.78, 0.03, '#e6e8e6', T(a[0] + ((b[0] - a[0]) * k) / n, y + 0.44, a[1] + ((b[1] - a[1]) * k) / n, r))); for (const h of [0.2, 0.7]) bits.push(box(l, 0.06, 0.05, '#e6e8e6', T((a[0] + b[0]) / 2, y + h, (a[1] + b[1]) / 2, r))); };
  fence([44099.4, 47460.6], [44101, 47463]); fence([44102.2, 47466.6], [44104.9, 47464.9]);
  // 찻길가의 검은 돌기둥(글 없음): 받침, 몸, 밝은 판, 넓은 머릿돌
  const [x, z] = [44092, 47478.6], y = level(x, z), S = (w: number, h: number, d: number, c: string, dy: number, dz = 0) => box(w, h, d, c, T(x, y, z, -1.05).multiply(T(0, dy, dz)));
  bits.push(S(0.56, 0.2, 0.56, '#4c4f52', 0.08), S(0.4, 1.75, 0.4, '#3b3f44', 1.0), S(0.2, 0.95, 0.02, '#8b9094', 1.15, 0.205), S(0.58, 0.1, 0.58, '#50545a', 1.92), S(0.4, 0.12, 0.4, '#454a50', 2.02));
  return done(bits);
}
