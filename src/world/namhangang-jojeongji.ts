import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { HUTS_4 } from '../sections/namhangang-112-118';
import { HUTS_5 } from '../sections/namhangang-118';
import { before, onto } from '../sections/namhangang-seomgang';
import ponds from '../sections/namhangang-112-ponds.json';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 조각의 땅에서도 전체 노선 거리로 적는다. 조각은 startS 가 조각 처음만큼 줄어 있다(sections/shift.ts) */
/** 여기와 HUTS 의 거리는 섬강교 고리를 넣기 전 거리다. 이 한 곳에서 지금 거리로 옮긴다 */
const whole = (field: TerrainField) => { const R = field.route, P = 0 - field.data.def.startS; return { from: before(P), to: before(P + R.length), offset: (s: number, l: number) => R.offset(onto(s) - P, l), at: (s: number) => R.at(onto(s) - P) }; };
/** 충주 조정지댐(지점 383)과 109km 를 건너는 철길 다리의 흰 아치. 자리는 참고 자료(1px 20cm), 모양은 참고 자료(2026-10, 2023-03), 높이는 카메라 높이를 자로 삼은 어림이다.
 *  세로는 서쪽 끝(A)에서 동쪽으로 잰 거리 e, 가로는 상류(진행 방향 오른쪽)가 + */
type P2 = readonly [number, number];
const A: P2 = [49022.06, 54589.38], B: P2 = [49257.68, 54887.49], LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], YAW = Math.atan2(-U[0], -U[1]);
/** 수문 기둥. 앞의 셋은 발전소 물길, 나머지는 17.55m 마다 */
const PIERS = [1.6, 16, 30, ...Array.from({ length: 19 }, (_, i) => 47.6 + i * 17.55)];
const CONCRETE = '#96948c', OLD = '#767369', STEEL = '#b4bbbb', TEAL = '#9db5b1', GATE = '#7f9a97', RAIL = '#868e91';
/** 철길 아치의 두 끝. 선로 가운데 위에 있다(참고 자료: 길이 77m, 폭 9m) */
const ARCH: [P2, P2] = [[50412.9, 52497.6], [50480.3, 52536.9]], RIB = 4.5;
let coat: THREE.Material | undefined;
const paint = () => (coat ??= weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), 0.9));
/** floor: 밟고 설 수 있는 윗면 */
const show = (group: THREE.Group, list: THREE.BufferGeometry[], floor = false) => { const m = new THREE.Mesh(merge(list), paint()); if (floor) m.userData.floor = true; m.castShadow = m.receiveShadow = true; m.layers.enable(1); group.add(m); };

function dam(field: TerrainField, group: THREE.Group) {
  const mid = field.route.nearest((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 60); if (!mid) return;
  const y0 = field.route.at(mid.s).y, at = (e: number, l: number, h: number) => new THREE.Vector3(A[0] + U[0] * e - U[1] * l, y0 + h, A[1] + U[1] * e + U[0] * l), M = (e: number, l: number, h: number) => { const p = at(e, l, h); return T(p.x, p.y, p.z, YAW); };
  const g: THREE.BufferGeometry[] = [], block = (e0: number, e1: number, l0: number, l1: number, h0: number, h1: number, c: string) => g.push(box(l1 - l0, h1 - h0, e1 - e0, c, M((e0 + e1) / 2, (l0 + l1) / 2, (h0 + h1) / 2)));
  // 상판과 양쪽 턱, 상류 쪽 점검로
  block(-6, LEN + 2, -3.35, 3.5, -1.3, -0.04, CONCRETE); block(-6, LEN + 2, -3.35, -3, -0.04, 0.2, '#b3ae9f'); block(-6, LEN + 2, 3.05, 3.4, -0.04, 0.2, '#b3ae9f'); block(28, LEN, 9, 10.4, -1.2, -0.2, STEEL); block(28, LEN, 9.9, 10.4, -0.2, 0, TEAL);
  PIERS.forEach((e, i) => {
    // 물속 기둥과 상류 쪽 둥근 코
    block(e - 1.25, e + 1.25, -3.6, 11.6, -22, -1.2, OLD); block(e - 1.25, e + 1.25, 3.4, 11.6, -1.2, -0.3, CONCRETE); g.push(cyl(1.25, 1.25, 21.8, 20, CONCRETE, M(e, 11.6, -11.1)));
    // 위로 솟은 기둥: 문틀 홈이 앞뒤로 패였다
    block(e - 1.15, e + 1.15, 4.9, 8, -0.3, 8.6, CONCRETE); for (const k of [-1, 1]) for (const l of [5.75, 7.15]) block(e + k * 1.15 - 0.04, e + k * 1.15 + 0.04, l - 0.2, l + 0.2, -0.3, 8.6, '#5e5b53');
    // 넓어지는 머리와 권양기
    g.push(tint(new THREE.CylinderGeometry(3.3, 2.1, 1.1, 4).rotateY(Math.PI / 4), CONCRETE, M(e, 6.45, 9.1).multiply(T(0, 0, 0, 0, 0, 0, 1.12, 1, 1))));
    block(e - 2.3, e + 2.3, 3.9, 9, 9.6, 9.95, CONCRETE); block(e - 0.9, e + 0.9, 4.9, 7.4, 9.95, 11.2, TEAL); g.push(cyl(0.55, 0.55, 2.2, 16, '#c3cbc9', M(e, 6.2, 11.3).multiply(T(0, 0, 0, 0, 0, Math.PI / 2))));
    const n = PIERS[i + 1]; if (n === undefined && i < PIERS.length - 1) return; const b = n ?? LEN;
    // 기둥 머리를 잇는 철제 보, 수문
    if (n !== undefined) for (const l of [4.9, 7.9]) block(e + 2.3, b - 2.3, l - 0.16, l + 0.16, 9.1, 9.75, STEEL);
    block(e + 1.25, b - 1.25, 7.6, 8.1, -14, -1.6, GATE); for (const h of [-3.2, -5.4, -7.6]) block(e + 1.25, b - 1.25, 7.45, 8.25, h - 0.12, h + 0.12, '#6c8683');
  });
  show(group, g);
  // 난간: 왼쪽은 회색 가로대와 철망, 오른쪽은 두 겹(383번)
  const rail = new BeamBatch(), dark = new BeamBatch(), net: number[] = [], E = LEN + 1, step = (a: number, b: number, d: number, f: (e: number, i: number) => void) => { const n = Math.round((b - a) / d); for (let i = 0; i <= n; i++) f(a + ((b - a) * i) / n, i); };
  for (const h of [0.5, 0.78, 1.06]) rail.add(at(-4, -3.12, h), at(E, -3.12, h), 0.07); rail.add(at(-4, -3.3, 1.45), at(E, -3.3, 1.45), 0.05); step(-4, E, 3, (e) => { rail.add(at(e, -3.12, 0.1), at(e, -3.12, 1.08), 0.1); rail.add(at(e, -3.3, 0.1), at(e, -3.3, 1.45), 0.05); });
  for (const [l, b, c] of [[3.22, 1.05, dark], [4.4, 1.05, rail]] as const) { for (const h of [0.3, 0.55, 0.8, b]) c.add(at(-4, l, h), at(E, l, h), h === b ? 0.075 : 0.05); step(-4, E, 2.4, (e) => c.add(at(e, l, -0.05), at(e, l, b), 0.08)); }
  for (const h of [0.35, 1.05]) rail.add(at(29, 10.3, h), at(E, 10.3, h), 0.05); step(29, E, 2.4, (e) => rail.add(at(e, 10.3, 0), at(e, 10.3, 1.05), 0.05));
  const quad = (l: number, a: number, h0: number, h1: number) => { const p = [at(a, l, h0), at(E, l, h0), at(E, l, h1), at(a, l, h1)]; for (const i of [0, 1, 2, 0, 2, 3]) net.push(p[i].x, p[i].y, p[i].z); }; quad(-3.3, -4, 0.2, 1.45); quad(10.3, 29, 0, 1.05);
  const mesh = new THREE.BufferGeometry(); mesh.setAttribute('position', new THREE.Float32BufferAttribute(net, 3)); mesh.computeVertexNormals(); group.add(new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({ color: '#a9b4b4', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })));
  group.add(rail.build(weathered(new THREE.MeshStandardMaterial({ color: RAIL, roughness: 0.55, metalness: 0.3 }), 0.4)), dark.build(new THREE.MeshStandardMaterial({ color: '#3f4447', roughness: 0.6 })));
  // 푸른 회색 외팔 가로등(왼쪽)
  const lamp: THREE.BufferGeometry[] = []; step(38, LEN - 20, 40, (e) => { lamp.push(cyl(0.07, 0.11, 7, 12, '#5f7283', M(e, -3.15, 3.5)), cyl(0.2, 0.05, 0.5, 8, '#41566b', M(e, -3.15, 6.6))); let p = at(e, -3.15, 7); for (let k = 1; k <= 6; k++) { const a = (k / 6) * 1.35, q = at(e, -3.15 + 1.9 * Math.sin(a), 7 + 0.95 * (1 - Math.cos(a)) * 0.9), d = q.clone().sub(p), r = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); lamp.push(cyl(0.05, 0.05, d.length() + 0.04, 8, '#5f7283', r)); p = q; } lamp.push(box(0.75, 0.12, 0.28, '#4b4f52', M(e, -0.95, 7.72))); });
  show(group, lamp);
}

/** 흰 겹아치. 다리 상판(viaducts)의 높이는 위에서 내려다보아 잰다 */
function arch(field: TerrainField, group: THREE.Group, decks: THREE.Object3D) {
  const [a, b] = ARCH, c: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!field.route.nearest(c[0], c[1], 200)) return;
  decks.updateMatrixWorld(true); const top = (x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 200, z), new THREE.Vector3(0, -1, 0)).intersectObject(decks, true).map((h) => h.point.y);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = 16, lats = [-4.2, -3, -1.8, -0.9, 0.9, 1.8, 3, 4.2];
  // 선로가 조금씩 비껴 가므로 옆으로 여러 자리를 재어 가운데 값을 쓰고, 다리를 못 만난 칸은 가까운 칸을 따른다
  const middle = (q: number[]) => q.slice().sort((x, y) => x - y)[q.length >> 1], raw = Array.from({ length: n + 1 }, (_, i) => lats.flatMap((l) => top(a[0] + (u[0] * L * i) / n - u[1] * l, a[1] + (u[1] * L * i) / n + u[0] * l).slice(0, 1)));
  if (!raw.some((q) => q.length)) return;
  const ys = raw.map((_, i) => { let w = 1, q: number[] = []; while (!q.length) q = raw.slice(Math.max(0, i - w), i + ++w).flat(); return middle(q); }), level = (t: number) => { const i = Math.min(n - 1, Math.floor(t * n)); return ys[i] + (ys[i + 1] - ys[i]) * (t * n - i); };
  const at = (t: number, l: number, h: number) => new THREE.Vector3(a[0] + u[0] * L * t - u[1] * l, level(t) + h, a[1] + u[1] * L * t + u[0] * l), rise = (t: number) => 15 * 4 * t * (1 - t), white = new BeamBatch();
  for (const l of [-RIB, RIB]) for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; white.add(at(p, l, rise(p) + 0.2), at(q, l, rise(q) + 0.2), 0.75, 0.95); white.add(at(p, l, 0.3), at(q, l, 0.3), 0.5, 1.1); if (i) white.add(at(p, l, 0.3), at(p, l, rise(p)), 0.16); }
  // 두 아치 사이에서 상판을 받치는 가로보
  for (let i = 0; i <= n; i++) white.add(at(i / n, -RIB, -0.3), at(i / n, RIB, -0.3), 0.4, 0.7);
  for (let i = 4; i <= n - 4; i++) { const p = i / n; white.add(at(p, -RIB, rise(p) + 0.2), at(p, RIB, rise(p) + 0.2), 0.36); if (i < n - 4) { const q = (i + 1) / n; white.add(at(p, i % 2 ? -RIB : RIB, rise(p) + 0.2), at(q, i % 2 ? RIB : -RIB, rise(q) + 0.2), 0.3); } }
  group.add(white.build(weathered(new THREE.MeshStandardMaterial({ color: '#e6e8e6', roughness: 0.55 }), 0.3)));
}

/** 봉황천을 건너는 낮은 콘크리트 다리. 자리와 폭은 참고 자료, 상판 높이는 양쪽 땅에 맞춘 어림 */
const LOW: { a: P2; b: P2; w: number; curb: number; color: string; rail?: string; pier?: boolean }[] = [
  { a: [50182.5, 51736.8], b: [50229.0, 51697.9], w: 2.5, curb: 0, color: '#9d9484' },
  { a: [49528.3, 53517.7], b: [49646.4, 53527.2], w: 6, curb: 0.35, color: '#b3af9b', rail: '#b9bec0' },
  // 387 왼쪽 개울을 건너는 갈색 좁은 다리(113.27km)
  { a: [0, 0], b: [0, 0], w: 1.4, curb: 0.12, color: '#7d6352', rail: '#6b5445' },
];
function low(field: TerrainField, group: THREE.Group) {
  const foot = LOW[2], p = whole(field).offset(113275.4, -12.6), q = whole(field).offset(113253.5, -50); foot.a = [p.x, p.z]; foot.b = [q.x, q.z];
  for (const { a, b, w, curb, color, rail } of LOW) {
    const near = field.route.nearest(a[0], a[1], 40); if (!near || near.s < 1 || near.s > field.route.length - 1) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ya = field.height(a[0], a[1]) + 0.16, yb = Math.max(field.height(b[0], b[1]) + 0.06, ya - L * 0.03), yaw = Math.atan2(u[0], u[1]), tilt = -Math.atan2(yb - ya, L);
    const M = (e: number, l: number, h: number) => T(a[0] + u[0] * e - u[1] * l, ya + ((yb - ya) * e) / L + h, a[1] + u[1] * e + u[0] * l, yaw, tilt), g: THREE.BufferGeometry[] = []; const n = Math.ceil(L / 6); show(group, Array.from({ length: n }, (_, i) => box(w, 0.55, L / n, color, M((L * (i + 0.5)) / n, 0, -0.275))), true);
    if (curb) for (const k of [-1, 1]) g.push(box(0.3, curb, L, '#dcdacb', M(L / 2, k * (w / 2 - 0.15), curb / 2)));
    for (let e = 8; e < L - 5; e += 10) g.push(box(w - 0.3, 9, 0.8, OLD, M(e, 0, -5.05)));
    if (rail) { const r = new BeamBatch(), at = (e: number, l: number, h: number) => new THREE.Vector3(0, 0, 0).applyMatrix4(M(e, l, h)), n = Math.round(L / 2.4); for (const k of [-1, 1]) { const l = k * (w / 2 - 0.12); for (let i = 0; i <= n; i++) r.add(at((L * i) / n, l, curb), at((L * i) / n, l, curb + 0.9), 0.08); for (const h of [0.45, 0.86]) r.add(at(0, l, curb + h), at(L, l, curb + h), 0.06); } group.add(r.build(new THREE.MeshStandardMaterial({ color: rail, roughness: 0.6 }))); }
    show(group, g);
  }
}

/** 371 파란 다리 밑의 둥근 콘크리트 기둥과 머리 보. 자리는 참고 자료, 굵기는 어림. 높이는 다리 밑면에 맞춘다 */
function columns(field: TerrainField, group: THREE.Group, decks: THREE.Object3D) {
  if (!field.route.nearest(50320, 51974, 60)) return; const g: THREE.BufferGeometry[] = [];
  for (const [[ax, az], [bx, bz]] of [[[50320.5, 51974.4], [50342.3, 51980.3]], [[50311.6, 51961.6], [50334.8, 51965.1]]] as [P2, P2][]) {
    const tops = [0.2, 0.35, 0.5, 0.65, 0.8].flatMap((t) => new THREE.Raycaster(new THREE.Vector3(ax + (bx - ax) * t, 200, az + (bz - az) * t), new THREE.Vector3(0, -1, 0)).intersectObject(decks, true).slice(0, 1).map((h) => h.point.y)).sort((x, y) => x - y); if (!tops.length) continue;
    const y = tops[tops.length >> 1] - 2.9, L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    for (const [x, z] of [[ax, az], [bx, bz]]) { const y0 = field.height(x, z) - 1; g.push(cyl(1.05, 1.05, y - 1.5 - y0, 28, '#c3b6a6', T(x, (y - 1.5 + y0) / 2, z))); }
    g.push(box(2.3, 1.5, L + 4.4, '#bdb1a2', T((ax + bx) / 2, y - 0.75, (az + bz) / 2, yaw)));
  }
  if (g.length) show(group, g);
}

/** 112~118km 의 못(강과 높이가 다른 물)과 물가의 나무 바닥. 못 물 높이는 길에서 내려다본 어림 */
function ponded(field: TerrainField, group: THREE.Group) {
  const R = whole(field), has = (s: number) => s > R.from && s < R.to; if (R.to < 112400 || R.from > 118300) return; const water = new THREE.MeshStandardMaterial({ color: '#223f38', roughness: 0.85, metalness: 0, envMapIntensity: 0.25 });
  const THIN = 64.12, outline = (p: [number, number][]) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const { level: deep, p, cut } of ponds as unknown as { level: number; p: [number, number][]; cut: [number, number][] }[]) { if (!field.route.nearest(...p[0], 120)) continue; const thin = deep === 63, level = thin ? THIN : deep, s = outline(p), m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, level, 0), water); m.receiveShadow = true; m.layers.enable(1); group.add(m);
    // 118.2km 못은 땅을 파지 않고 땅 위에 얇게 얹은 물이다. 강 쪽 낮은 가장자리는 풀 둑이 받친다
    if (thin) { const rim = outline(cut); rim.holes.push(new THREE.Path(s.getPoints())); show(group, [tint(new THREE.ExtrudeGeometry(rim, { depth: 1.8, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, level - 1.68, 0), '#4a5f33')]); }
  }
  // 낚시터의 하얀 둘레 길
  const white: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [], rails = new BeamBatch(), W = (s: number, l: number) => { const q = R.offset(s, l); return new THREE.Vector3(q.x, 0, q.z); };
  const walk = (list: THREE.BufferGeometry[], pts: ([number, number] | THREE.Vector3)[], w: number, y: number, c: string) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]].map((q) => (q instanceof THREE.Vector3 ? q : W(...q))), L = a.distanceTo(b); const top = Math.max(y, field.height(a.x, a.z) + 0.05, field.height((a.x + b.x) / 2, (a.z + b.z) / 2) + 0.05, field.height(b.x, b.z) + 0.05); list.push(box(w, 0.35 + top - y, L + w * 0.4, c, T((a.x + b.x) / 2, (top + y - 0.35) / 2, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z)))); } };
  if (has(112460)) for (const ring of [[[49181.6, 55094.3], [49197.5, 55105.7], [49203.4, 55115.3], [49185.5, 55174.0], [49163.7, 55192.5]], [[49136.3, 55168.6], [49164.9, 55131.1], [49148.2, 55111.9], [49161.4, 55093.8]]] as [number, number][][]) walk(white, ring.map(([x, z]) => new THREE.Vector3(x, 0, z)), 1.7, ponds[0].level + 0.75, '#e6e7e3');
  // 물 위의 낚시 자리 둘(117.98, 118km): 좁은 다리 끝에 부채꼴 바닥
  const water0 = 63, flat = (pts: [number, number][], s0: number, y: number) => { const v = pts.map(([s, l]) => W(s0 + s, l)), g = new THREE.ExtrudeGeometry(new THREE.Shape(v.map((q) => new THREE.Vector2(q.x, -q.z))), { depth: 0.3, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - 0.3, 0); wood.push(tint(g, '#a87f68')); };
  for (const s of [117974.5, 117996.5]) { if (!has(s)) continue; walk(wood, [[s, 3], [s, 17.5]], 1.4, water0 + 0.75, '#a87f68'); flat([[-9.6, 21.8], [-7.6, 17.2], [7.6, 17.2], [9.8, 21.4], [5, 22.8], [1, 24.8], [-1, 24.8], [-5, 23.2]], s, water0 + 0.75); const at = (a: number, l: number, h: number) => W(s + a, l).setY(water0 + 0.75 + h), ring: [number, number][] = [[-0.7, 17.3], [-7.4, 17.4], [-9.3, 21.6], [-5, 23], [-1, 24.6], [1, 24.6], [5, 22.6], [9.5, 21.2], [7.4, 17.4], [0.7, 17.3]]; for (let i = 0; i + 1 < ring.length; i++) { const [a, b] = [ring[i], ring[i + 1]]; rails.add(at(a[0], a[1], -0.05), at(a[0], a[1], 1.05), 0.1); for (const h of [0.4, 0.72, 1.02]) rails.add(at(a[0], a[1], h), at(b[0], b[1], h), 0.06); } }
  // 강가 묘목밭의 기둥과 그늘막 줄(402)
  const frame = new BeamBatch();
  for (const [a, b, l0, l1] of [[116645, 116676, -50, -9], [117172, 117196, -48, -26], [117200, 117250, -50, -28], [117500, 117520, -36, -11], [117520, 117562, -37, -11], [117562, 117624, -36, -12], [117625, 117642, -32, -11], [117706, 117744, -50, -28], [117764, 117792, -40, -22]]) { if (!has(a)) continue; const n = Math.round((b - a) / 6), m = Math.round((l1 - l0) / 5), at = (i: number, j: number, h: number) => { const p = W(a + ((b - a) * i) / n, l0 + ((l1 - l0) * j) / m); return p.setY(field.height(p.x, p.z) + h); }; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { frame.add(at(i, j, -0.2), at(i, j, 3.4), 0.1); if (i < n) frame.add(at(i, j, 3.4), at(i + 1, j, 3.4), 0.05); if (j < m) frame.add(at(i, j, 3.4), at(i, j + 1, 3.4), 0.05); } }
  group.add(frame.build(new THREE.MeshStandardMaterial({ color: '#4a5052', roughness: 0.7 })));
  // 398 뒤 물가의 반달 바닥(116.47km)
  const c = [116473, 15.5], arc = (r: number, k: number): [number, number] => [Math.cos(k) * r * 1.02, c[1] - Math.sin(k) * r], ks = Array.from({ length: 13 }, (_, i) => 0.18 + (i * (Math.PI - 0.36)) / 12);
  if (has(116473)) flat([...ks.map((k) => arc(13, k)), ...ks.slice().reverse().map((k) => arc(9.8, k))], c[0], R.at(116473).y + 0.06);
  if (white.length) show(group, white); if (wood.length) show(group, wood.map((g) => (g.index ? g.toNonIndexed() : g))); group.add(rails.build(new THREE.MeshStandardMaterial({ color: '#6b5445', roughness: 0.75 })));
}

/** 창고, 우리, 컨테이너: 창 없는 벽에 낮은 지붕과 길 쪽 문. shed 는 맞배, plain 은 한쪽으로 기운 지붕 */
function huts(field: TerrainField, group: THREE.Group) {
  if (!field.data.def.crests) return; const R = whole(field), by = new Map<number, THREE.BufferGeometry[]>();
  for (const [a, b, l0, l1, h, wall, roof, look] of [...HUTS_4, ...HUTS_5]) {
    const s = (a + b) / 2; if (s < R.from || s > R.to) continue; const l = (l0 + l1) / 2, p = R.offset(s, l), L = b - a, B = l1 - l0, near = -Math.sign(l), ys = [a, s, b].flatMap((u) => [l0, l, l1].map((v) => { const q = R.offset(u, v); return field.height(q.x, q.z); })), y = field.height(p.x, p.z), lo = Math.min(...ys) - 0.4, M = (x: number, h: number, z: number, rz = 0) => T(p.x, y, p.z, Math.atan2(-p.tx, -p.tz)).multiply(T(x, h, z, 0, 0, rz)), g: THREE.BufferGeometry[] = [box(B, h + y - lo, L, wall, M(0, (h - y + lo) / 2, 0))];
    if (look === 'shed') { const r = 0.24, w = B / 2 / Math.cos(r) + 0.35; for (const k of [-1, 1]) g.push(box(w, 0.07, L + 0.5, roof, M(k * (B / 4 + 0.12), h + (B / 4) * Math.tan(r), 0, -k * r))); for (const e of [-1, 1]) g.push(tint(new THREE.CylinderGeometry(0.001, B / 2, (B / 2) * Math.tan(r), 4, 1, false).rotateY(Math.PI / 4).scale(1.41, 1, 0.02), wall, M(0, h + (B / 4) * Math.tan(r), e * (L / 2 - 0.03)))); }
    else g.push(box(B + 0.5, 0.1, L + 0.5, roof, M(0, h + 0.12, 0, near * 0.05)));
    if (L > 3) g.push(box(0.06, Math.min(2.1, h - 0.3), Math.min(1.2, L * 0.3), '#4c5355', M(near * (B / 2 + 0.02), Math.min(2.1, h - 0.3) / 2, L * 0.18)));
    const k = Math.floor(s / 700); if (!by.has(k)) by.set(k, []); by.get(k)!.push(...g);
  }
  for (const g of by.values()) show(group, g);
}

export function buildJojeongji(field: TerrainField, decks: THREE.Object3D) {
  const group = new THREE.Group(); if (!field.data.def.crests) return group; dam(field, group); arch(field, group, decks); low(field, group); columns(field, group, decks); ponded(field, group); huts(field, group); return group;
}
