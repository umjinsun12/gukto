import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import type { SectionData } from '../sections/types';
import { beamMatrix, box, cyl, merge, T, tint } from './geo';

/** 강촌교 북쪽 네거리(187번, 54.6~54.7km). 찻길의 꼴과 칠은 참고 자료(2026-12), 육교·신호등·분리대는 2025년 4월 참고 자료에서 읽었다. 높이는 어림이다.
 *  고도 자료로는 산비탈에 묻힌 찻길이 자전거길보다 4~8m 높아져, 다리 끝 높이로 평평하게 고른다 */
type Pt = [number, number];
const Y0 = 62.42;
/** 경춘로 가운데 선(세상 좌표) */
const AXIS: Pt[] = [[28340, -31290], [28440, -31222], [28500, -31187], [28541, -31164], [28588, -31140], [28620, -31127.5], [28655, -31118], [28700, -31115], [28740, -31117], [28770, -31119.5], [28805, -31124], [28870, -31133]];
const NORTH: Pt[] = [[28538, -31176.3], [28584.3, -31154.4], [28592.5, -31150.7], [28600.8, -31147], [28610.7, -31142.4], [28620.6, -31139.1], [28640.5, -31136.5], [28660.3, -31131.3]];
const SOUTH: Pt[] = [[28538, -31153.2], [28560.3, -31142.4], [28577.7, -31132.5], [28586.8, -31130], [28590.9, -31126.3], [28593, -31121.8]];
const EAST: Pt[] = [[28603.5, -31117.6], [28609, -31118], [28616.5, -31117.2], [28625.6, -31114.3], [28637.2, -31110.6], [28650.4, -31105.4], [28655, -31103]];
/** 강촌대교 어귀부터 등선교 앞까지의 포장. 오가는 찻길이 28770 에서 둘로 갈라진다 */
const FAR_N: Pt[] = [[28660.3, -31131.3], [28670, -31129.8], [28690, -31127.4], [28700, -31127], [28720, -31127.2], [28740, -31128.3], [28760, -31129.7], [28780, -31131.7], [28800, -31134.7], [28812, -31136.5]];
const SPLIT: Pt[] = [[28812, -31128.5], [28805, -31127.2], [28790, -31124], [28770, -31119.4], [28790, -31118.9], [28803, -31121]];
const FAR_S: Pt[] = [[28803, -31111], [28799, -31111], [28790, -31109.5], [28770, -31107], [28750, -31105.5], [28730, -31104.2], [28710, -31103.3], [28692, -31102.5], [28685.5, -31099.7], [28656.8, -31099.7], [28655, -31103]];
const WEST = [...NORTH, ...EAST.slice().reverse(), [28601.6, -31118.6] as Pt, ...SOUTH.slice().reverse()], FAR = [...FAR_N, ...SPLIT, ...FAR_S];

function along(line: Pt[], x: number, z: number) {
  let best = { d: 1e9, x: 0 };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, L = Math.hypot(u, v), k = clamp(((x - a) * u + (z - b) * v) / (L * L), 0, 1), d = Math.hypot(x - a - u * k, z - b - v * k);
    if (d < Math.abs(best.d)) best = { d: (z - b) * u - (x - a) * v > 0 ? d : -d, x: a + u * k };
  }
  return best;
}

/** 찻길 자리를 고르고, 북쪽은 깎은 비탈로, 남쪽은 둑으로 잇는다 */
export function crossGround(route: Route, x: number, z: number, y: number) {
  if (x < 28340 || x > 28870 || z < -31330 || z > -31085) return y;
  const a = along(AXIS, x, z), k = smoothstep(28345, 28430, a.x) * (1 - smoothstep(28812, 28862, a.x)), half = lerp(12.5, 15.5, smoothstep(28500, 28570, a.x)); if (k <= 0 || Math.abs(a.d) > 60) return y;
  const out = Math.abs(a.d) - half; let v = y;
  if (out <= 0) v = Y0; else if (a.d < 0) v = Math.min(y, Y0 + Math.max(0, out - 1.2) * 1.25); else v = clamp(y, Y0 - out / 1.4, Y0 + Math.max(0, out - 6) * 0.3);
  const h = route.nearest(x, z, 12); return lerp(y, v, k * (h ? smoothstep(1.9, 3.4, h.d) : 1));
}

/** 네거리 한가운데에 서는 지도 신호등과 단속기는 뺀다. 실제 자리의 것은 buildCross 가 세운다 */
export function crossSpots(data: SectionData) {
  data.vector.spots = data.vector.spots?.filter(([k, x, z]) => !((k === 'signal' || k === 'cctv') && x > 28580 && x < 28656 && z > -31150 && z < -31108));
  // 포장 위에는 풀과 덤불이 서지 않게 한다
  for (const q of [WEST, FAR, [[28588, -31104], [28599.5, -31101], [28603, -31109.5], [28611, -31117.5], [28606, -31124], [28591, -31124]] as Pt[]]) data.vector.areas.push({ k: 'pitch', r: [q.flat()] });
  // 포장이 새로 덮는 자리의 지도 찻길은 끊는다. 그대로 두면 길가 가드레일이 네거리 한가운데에 선다
  const inside = (x: number, z: number) => x > 28546 && x < 28800 && z > -31175 && z < -31100;
  data.vector.roads = data.vector.roads.flatMap((o) => {
    if (o.b || !['경춘로', '강촌로', ''].includes(o.n ?? '') || !['primary', 'secondary', 'secondary_link', 'tertiary'].includes(o.k)) return [o];
    let hit = false; const runs: number[][] = [[]]; for (let i = 0; i < o.p.length; i += 2) if (inside(o.p[i], o.p[i + 1])) { hit = true; if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(o.p[i], o.p[i + 1]);
    return hit ? runs.filter((p) => p.length > 2).map((p) => ({ ...o, p })) : [o];
  });
  // 강촌대교의 두 상판이 1m 겹쳐 얼룩지므로 바깥으로 벌린다. 어귀의 짧은 이음은 포장이 덮는다
  data.vector.roads = data.vector.roads.filter((o) => !(o.b && !o.n && o.p.length <= 6 && Math.hypot(o.p[0] - 28672, o.p[1] + 31081.9) < 2));
  for (const o of data.vector.roads) if (o.b && o.n === '강촌대교') { const k = o.p[1] < o.p[o.p.length - 1] ? -0.8 : 0.8; for (let i = 0; i < o.p.length; i += 2) o.p[i] += k; if (k > 0) o.p.splice(-2, 2, 28674, -31082.5, 28670.6, -31100.8); }
}

type Slab = (pts: Pt[], m: THREE.Material, up: number, k: number) => void;
export function buildCross(kit: { mesh: (g: THREE.BufferGeometry, m: THREE.Material, shadow?: boolean) => THREE.Mesh; slab: Slab; ribbon: (q: Pt[], w: number) => Pt[]; paint: (k?: number) => THREE.Material; speck: (base: string, seed: number, order?: number) => THREE.Material; ground: (x: number, z: number) => number; mouth: Pt[] }) {
  const { mesh, slab, ribbon, paint, speck, ground, mouth } = kit;
  // ---- 바닥과 칠 ----
  slab([...NORTH, ...EAST.slice().reverse(), ...mouth, ...SOUTH.slice().reverse()], speck('#63656a', 5461), 0.04, 5);
  const red = speck('#8c4438', 5462, 1), white = speck('#d3d3cd', 5463, 3), green = speck('#3f8e76', 5464, 2), tan = speck('#a5977c', 5465, 2), yellow = speck('#c0952f', 5466, 3), pink = speck('#b4685c', 5468, 3);
  slab(FAR, speck('#63656a', 5461), 0.04, 5);
  slab([[28621.5, -31138], [28652.9, -31133.9], [28650.4, -31120.3], [28618.6, -31128]], red, 0.055, 3);
  const line = (q: Pt[], w: number, m = white) => slab(ribbon(q, w), m, 0.07, 3);
  /** 두 점 사이를 비율로 나눈 자리와, 토막 난 줄 */
  const mix = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const dash = (a: Pt, b: Pt, on = 3, gap = 5, w = 0.14) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L - 1; s += on + gap) line([mix(a, b, s / L), mix(a, b, Math.min(1, (s + on) / L))], w); };
  // 분리대: 바랜 바닥에 노란 줄, 붉은 유도봉
  const MID: Pt[][] = [[[28538, -31168.4], [28562, -31155.8], [28585.5, -31143.7]], [[28618.6, -31127.6], [28634, -31123.4], [28650.4, -31119.8]]];
  const g: THREE.BufferGeometry[] = [], put = (x: number, z: number, list: THREE.BufferGeometry[], ry = 0) => { const m = T(x, ground(x, z), z, ry); for (const q of list) g.push(q.applyMatrix4(m)); };
  for (const q of MID) {
    slab(ribbon(q, 1.7), tan, 0.07, 3); const e = ribbon(q, 1.8), n = q.length; line(e.slice(0, n), 0.16, yellow); line(e.slice(n), 0.16, yellow);
    for (let i = 1; i < n; i++) for (let t = 0.05; t < 1; t += 0.13) for (const o of [-0.55, 0.55]) { const [x, z] = mix(q[i - 1], q[i], t); put(x, z + o, [cyl(0.04, 0.05, 0.75, 8, '#c5402f', T(0, 0.38, 0)), cyl(0.046, 0.046, 0.07, 8, '#dddcd6', T(0, 0.6, 0)), cyl(0.046, 0.046, 0.07, 8, '#dddcd6', T(0, 0.45, 0))]); }
  }
  // 붉은 바닥의 차로 줄과 멈춤 줄, 그 너머 차로
  line([[28618.6, -31128], [28621.5, -31138]], 0.5); for (const t of [0.34, 0.67]) { dash(mix([28618.6, -31128], [28621.5, -31138], t), mix([28650.4, -31120.3], [28652.9, -31133.9], t), 3, 3); }
  for (const o of [3.4, 6.8]) { dash([28538, -31176.3 + o * 1.12], [28592.5, -31150.7 + o * 1.12]); dash([28541, -31153.2 - o * 1.12], [28577, -31133.6 - o * 1.12]); dash([28612, -31117.6 - o * 1.05], [28651, -31105 - o * 1.05]); }
  line([[28540, -31175], [28592.8, -31150.1], [28611, -31141.8], [28621, -31138.4], [28640.6, -31135.9], [28660, -31130.7]], 0.14);
  line([[28610, -31117.4], [28616.6, -31116.7], [28625.7, -31113.8], [28637.3, -31110.1], [28650, -31105.2]], 0.14);
  line([[28541, -31151.2], [28560.6, -31141.7], [28578, -31132], [28586.6, -31129.5], [28590.4, -31126], [28592.6, -31121.6]].map(([x, z]): Pt => [x + 0.2, z - 0.4]), 0.14);
  // 다리로 도는 초록 유도선과 흰 화살
  const GUIDE: Pt[] = [[28600.2, -31118.6], [28601.6, -31122.6], [28604.4, -31126.4], [28609, -31129.6], [28614, -31131.2], [28620.6, -31130.9], [28636, -31127.2], [28652, -31123.4], [28676, -31122.6], [28700, -31121.9], [28730, -31122.1], [28764, -31123.7]];
  line(GUIDE, 0.6, green); for (const i of [2, 4, 6, 8, 9, 10]) { const [a, b] = [GUIDE[i], GUIDE[i - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L; slab([[a[0] + u * 1.4, a[1] + v * 1.4], [a[0] - v * 0.3, a[1] + u * 0.3], [a[0] + v * 0.3, a[1] - u * 0.3]], white, 0.08, 3); }
  // 강촌대교 어귀: 두 번째 붉은 바닥, 둥근 유도선 둘, 삼각섬, 빗금 자리
  const R2: Pt[] = [[28678.8, -31127.9], [28690, -31126.9], [28720, -31126.8], [28750, -31128.6], [28764, -31129.6], [28764, -31122.2], [28745, -31117.4], [28729, -31114.1], [28677.6, -31114.3]]; slab(R2, red, 0.055, 3);
  line([[28678.8, -31127.9], [28677.6, -31114.3]], 0.5); for (const [z, e] of [[-31124.6, 28763], [-31119.4, 28752], [-31117, 28741]]) dash([28680, z], [e, z - (e - 28700) * 0.02], 3, 3);
  for (const q of [[[28658.2, -31104.6], [28660, -31109], [28664, -31114], [28669.5, -31117.6], [28678, -31119.4]], [[28662, -31104.6], [28664, -31109], [28667.4, -31113], [28672, -31115.6], [28678, -31116.4]]] as Pt[][]) line(q, 0.3, pink);
  const TRI: Pt[][] = [[[28670.6, -31106.8], [28681.2, -31106.4], [28679, -31102.3], [28676, -31101.4], [28671.8, -31102]]]; for (const q of TRI) { slab(q, red, 0.12, 2.4); line([...q, q[0]], 0.26); }
  line([[28764, -31122], [28745, -31117.2], [28729, -31113.9], [28678, -31114]], 0.16, yellow); line([[28770, -31117], [28745, -31115.2], [28729, -31113.7]], 0.16, yellow);
  for (let i = 0; i < 16; i++) { const x = 28733 + i * 2.4, k = Math.min(1, (x - 28729) / 35); line([[x, -31114.3 - k * 1.6], [x + 1.6, -31114.6 - k * 7]], 0.28, yellow); }
  line(FAR_N.slice(1).map(([x, z]): Pt => [x, z + 0.6]), 0.14); line(FAR_S.slice(0, 8).map(([x, z]): Pt => [x, z - 0.6]), 0.14); line([[28812, -31129.1], [28805, -31127.8], [28790, -31124.6], [28772, -31120.6]], 0.14, yellow);
  dash([28682, -31110.6], [28742, -31112.2]); dash([28742, -31112.2], [28800, -31116]); dash([28694, -31106.8], [28750, -31109]); dash([28766, -31125.6], [28810, -31132]);
  for (let i = 0; i < 12; i++) { const x = 28656.6 + i * 1.2; line([[x, -31104.6 + i * 0.12], [x + 0.2, -31101.4 + i * 0.12]], 0.45); }
  // 붉은 벽돌 보도
  const brick = speck('#7a5148', 5467, 1); slab(ribbon(FAR_N.map(([x, z]): Pt => [x, z - 1.5]), 1.9), brick, 0.1, 1.6); slab(ribbon(FAR_S.slice(1, 8).map(([x, z]): Pt => [x, z + 1.5]), 1.9), brick, 0.1, 1.6);
  // 다리 어귀와 육교 밑의 건널목
  for (let i = 0; i < 9; i++) { const [x, z] = mix([28593.6, -31116.6], [28601.6, -31118.6], i / 8); line([[x - 0.45, z + 1.2], [x + 0.45, z - 1.2]], 0.45); }
  for (let i = 0; i < 7; i++) { const [x, z] = mix([28583.6, -31138.8], [28580.4, -31132.2], i / 6); line([[x - 0.2, z], [x + 4.2, z - 0.7]], 0.45); }
  line([[28590.2, -31139.3], [28586.5, -31131]], 0.35);

  // ---- 파란 육교 ----
  const blue = '#2f74b8', rail = '#c6cbca', H = 5.6, v3 = ([x, z]: Pt, y: number) => new THREE.Vector3(x, y, z), beam = (a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, c: string) => g.push(tint(new THREE.BoxGeometry(1, 1, 1), c, beamMatrix(a, b, w, h)));
  /** 들보와 바닥, 양쪽 난간. 비스듬하면 계단이나 경사로 */
  const span = (a: Pt, ya: number, b: Pt, yb: number, w: number, steps = 0) => {
    const u = b[0] - a[0], v = b[1] - a[1], L = Math.hypot(u, v), nx = -v / L, nz = u / L, deep = steps ? 0.45 : 0.85;
    for (const e of [-1, 1]) {
      const o = (p: Pt): Pt => [p[0] + nx * e * w / 2, p[1] + nz * e * w / 2], A = o(a), B = o(b); beam(v3(A, ya - deep / 2), v3(B, yb - deep / 2), 0.14, deep, blue);
      for (const h of [1.12, 0.16]) beam(v3(A, ya + h), v3(B, yb + h), 0.07, 0.07, rail); const n = Math.max(2, Math.round(L / 1.9)); for (let i = 0; i <= n; i++) { const q = mix(A, B, i / n), y = lerp(ya, yb, i / n); beam(v3(q, y - 0.05), v3(q, y + 1.25), 0.1, 0.1, rail); }
      const m = Math.round(L / 0.24); for (let i = 1; i < m; i++) { const q = mix(A, B, i / m), y = lerp(ya, yb, i / m); beam(v3(q, y + 0.18), v3(q, y + 1.1), 0.025, 0.025, rail); }
    }
    if (steps) for (let i = 0; i < steps; i++) { const t = (i + 0.5) / steps, q = mix(a, b, t); g.push(box(w - 0.14, 0.07, L / steps + 0.06, '#8f8d86', T(q[0], lerp(ya, yb, t), q[1], Math.atan2(u, v)))); }
    else beam(v3(a, ya - 0.05), v3(b, yb - 0.05), w - 0.1, 0.1, '#8f8d86');
  };
  const top = Y0 + H, N: Pt = [28590.8, -31152.4], S: Pt = [28578.6, -31131.2], foot = (p: Pt) => ground(p[0], p[1]) + 0.1; span(N, top, S, top, 2.6);
  const leg = (p: Pt, y: number) => { const b = ground(p[0], p[1]); g.push(box(0.5, y - b + 0.4, 0.5, blue, T(p[0], (y + b) / 2 - 0.2, p[1], -0.55)), box(0.9, 0.2, 0.9, '#8a8880', T(p[0], b + 0.05, p[1], -0.55))); };
  const arm = (a: Pt, b: Pt, steps: number) => { const y = foot(b); span(a, top, b, y, 1.9, steps); for (const t of steps ? [0.5] : [0.33, 0.68]) leg(mix(a, b, t), lerp(top, y, t) - 0.5); };
  leg(N, top - 0.8); leg(S, top - 0.8);
  arm([28592, -31152.9], [28604.4, -31147.4], 30); arm([28589.4, -31154], [28560, -31168], 0); arm([28579.6, -31129.6], [28590.4, -31120.6], 30); arm([28577, -31130.4], [28557, -31141.4], 0);

  // ---- 신호등과 가로등, 단속기, 빈 안내판 ----
  const steel = '#9aa0a1', head = (x: number, y: number, z: number, ry: number) => [box(1.15, 0.4, 0.26, '#15181a', T(x, y, z, ry)), ...[-0.36, 0, 0.36].map((d, i) => tint(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 14), i === 2 ? '#3fae8c' : '#33201e', T(x + Math.cos(ry) * d - Math.sin(ry) * 0.14, y, z - Math.sin(ry) * d - Math.cos(ry) * 0.14, ry, Math.PI / 2)))];
  const mast = (x: number, z: number, ry: number, reach: number, face: number, extra: THREE.BufferGeometry[] = []) => put(x, z, [cyl(0.11, 0.16, 7.4, 12, steel, T(0, 3.7, 0)), box(0.11, 0.11, reach, steel, T(0, 5.9, -reach / 2)), ...[0.55, 0.95].flatMap((t) => head(0, 5.65, -reach * t, face)), ...extra], ry);
  mast(28626, -31113.4, -0.28, 8.4, -Math.PI / 2, [box(0.08, 0.08, 6, steel, T(0, 7.1, -3)), box(0.24, 0.2, 0.42, '#50565a', T(0, 7.3, -5.9)), tint(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), '#b8322b', T(-0.08, 6.95, -4.6, 0, 0, Math.PI / 2)), tint(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), '#d9d9d4', T(-0.09, 6.95, -4.6, 0, 0, Math.PI / 2))]);
  mast(28643.5, -31138.6, Math.PI - 0.2, 6.8, -Math.PI / 2); mast(28652.6, -31102.6, 0.1, 8, -Math.PI / 2);
  for (const [x, z, ry] of [[28628.6, -31112.4, -0.3], [28606, -31146.6, Math.PI - 0.4], [28570, -31163.4, Math.PI - 0.45]]) put(x, z, [cyl(0.07, 0.11, 8.6, 10, steel, T(0, 4.3, 0)), box(0.07, 0.07, 2.2, steel, T(0, 8.7, -1, 0, 0.12)), box(0.22, 0.09, 0.7, '#53595c', T(0, 8.86, -2.1))], ry);
  put(28623.6, -31141.6, [cyl(0.15, 0.17, 7.2, 12, steel, T(0, 3.6, 0)), box(0.1, 0.1, 2.6, steel, T(0, 6.8, 1.2)), box(0.1, 0.1, 2.6, steel, T(0, 5.2, 1.2)), box(0.06, 2.5, 3.5, '#2b6b55', T(0.1, 6, 1.9)), box(0.05, 2.56, 3.56, '#b9beb9', T(0.06, 6, 1.9))], -0.15);
  // 길 끝의 충격흡수 통: 은빛 주름과 검고 노란 빗금 끝
  for (const [x, z, ry] of [[28614.6, -31115.6, 1.25], [28617.2, -31128, 1.3]]) put(x, z, [box(0.8, 0.78, 1.5, '#a9aeae', T(0, 0.45, 0)), ...[0, 1, 2, 3].map((i) => box(0.86, 0.05, 1.5, '#7f8586', T(0, 0.16 + i * 0.2, 0))), ...[0, 1, 2, 3].map((i) => box(0.82, 0.19, 0.06, i % 2 ? '#1c1d1e' : '#cfa01f', T(0, 0.16 + i * 0.2, -0.78)))], ry);
  // 북쪽 가장자리: 낮은 콘크리트 턱, 은색 난간, 비탈 앞의 철망 울타리
  const SIDE: Pt[] = [[28607, -31146.2], [28611.4, -31144.2], [28621, -31140.9], [28640.8, -31138.3], [28661, -31134], [28680, -31131.4], [28700, -31129.8], [28720, -31130], [28740, -31131.1], [28760, -31132.5], [28780, -31134.5], [28800, -31137.5]], fence = (q: Pt[], o: number, f: (a: Pt, b: Pt) => void) => { for (let i = 1; i < q.length; i++) { const L = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]), n = Math.ceil(L / 2.5); for (let k = 0; k < n; k++) { const a = mix(q[i - 1], q[i], k / n), b = mix(q[i - 1], q[i], (k + 1) / n); f([a[0], a[1] + o], [b[0], b[1] + o]); } } };
  const gy = (p: Pt, h: number) => v3(p, ground(p[0], p[1]) + h);
  fence(SIDE, 0, (a, b) => { beam(gy(a, 0.62), gy(b, 0.62), 0.07, 0.3, '#a7abab'); beam(gy(a, -0.1), gy(a, 0.8), 0.12, 0.12, '#a7abab'); });
  fence(SIDE, -2.2, (a, b) => { beam(gy(a, 0.15), gy(b, 0.15), 0.3, 0.6, '#8f8b80'); beam(gy(a, 0), gy(a, 2.7), 0.12, 0.12, '#7d8482'); for (const h of [0.9, 1.4, 1.9, 2.4]) beam(gy(a, h), gy(b, h), 0.02, 0.02, '#6f7674'); });
  // 자전거길과 찻길 사이의 초록빛 도는 난간
  fence([[28617, -31115.8], [28625.8, -31113], [28637.2, -31109.3], [28650, -31104.4]], 0.5, (a, b) => { beam(gy(a, 0.6), gy(b, 0.6), 0.06, 0.32, '#93a596'); beam(gy(a, -0.1), gy(a, 0.75), 0.1, 0.1, '#8b9489'); });
  fence([[28686, -31097.6], [28692, -31100], [28710, -31100.8], [28730, -31101.7], [28750, -31103], [28770, -31104.5], [28790, -31107], [28799, -31108.6]], 0, (a, b) => { beam(gy(a, 0.62), gy(b, 0.62), 0.07, 0.3, '#a7abab'); beam(gy(a, 1.05), gy(b, 1.05), 0.06, 0.06, '#a7abab'); beam(gy(a, -0.1), gy(a, 1.08), 0.12, 0.12, '#a7abab'); });
  mesh(merge(g), paint(0.7), true);
}
