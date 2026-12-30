import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { box, cyl, T, tint } from './geo';

/** 84번 청평교 남쪽 네거리. 자리는 다리 어귀(노선 24338m)에서 앞 f, 오른쪽 l 로 적는다.
 *  가장자리와 줄은 84번 오른쪽·왼쪽 참고 자료에서 땅에 닿은 화소로 풀었고, 오른쪽으로 30m 넘는 곳과 다리 서쪽은 어림이다 */
const AT = 24594, WEST = -19, EAST = 60;
const line = (t: [number, number][]) => (l: number) => { const i = Math.max(1, t.findIndex((q) => q[0] >= l)), a = t[i - 1], b = t[i] ?? a; return lerp(a[1], b[1], clamp((l - a[0]) / (b[0] - a[0] || 1), 0, 1)); };
/** 강 쪽 턱과 건물 쪽 턱 */
const north = line([[-19, -13.2], [-12, -8], [-9.6, -3.6], [-3, -3.4], [3.6, -3.2], [4.7, -3.6], [15.4, -5.9], [30, -6.3], [60, -7.5]]);
const south = line([[-19, -21], [-10, -25], [-5, -24.4], [0, -21.6], [10, -22.8], [14, -22.3], [27, -17.8], [41, -13.4], [60, -14]]);
const level = (f: number, l: number) => 37.02 + (l > 0 ? l * 0.02 : l * 0.009) + Math.max(0, -f - 12) * 0.02;

function frame(route: Route, off: number) {
  const o = route.at(AT - off);
  return { to: (f: number, l: number) => [o.x + o.tx * f - o.tz * l, o.z + o.tz * f + o.tx * l] as const, of: (x: number, z: number) => { const dx = x - o.x, dz = z - o.z; return [dx * o.tx + dz * o.tz, -dx * o.tz + dz * o.tx] as const; }, yaw: Math.atan2(o.tx, o.tz) };
}

/** 네거리 자리의 땅을 길 높이로 고른다 */
export function yardGround(route: Route, off: number): ((x: number, z: number, y: number) => number) | null {
  if (AT < off || AT > off + route.length) return null; const { of } = frame(route, off);
  return (x, z, y) => {
    const [f, l] = of(x, z); if (l < WEST - 8 || l > EAST + 8 || f > 4 || f < -34) return y; const c = clamp(l, WEST, EAST);
    const k = smoothstep(1.2, 0, f - (north(c) + 2.2)) * smoothstep(7, 2.5, south(c) - f) * smoothstep(8, 0, Math.max(WEST - l, l - EAST)) * (l > -4.5 && l < 4.6 ? smoothstep(-2.4, -3.4, f) : 1);
    const v = lerp(y, level(f, c) - 0.08, k); if (v <= y) return v;
    // 노선 둘레 4m 는 길보다 낮게 둔다. 눈에 보이는 바닥은 그 위의 네거리 포장이다
    const h = route.nearest(x, z, 8); return h ? Math.max(y, Math.min(v, h.y - 0.14 + 2 * Math.max(0, h.d - 4))) : v;
  };
}
/** 네거리 포장 위에서 바퀴가 닿는 높이. 가장자리 1.5m 는 길 높이에서 이어 올린다 */
export function yardFloor(route: Route, off: number): (x: number, z: number, y: number) => number {
  if (AT < off || AT > off + route.length) return (_x, _z, y) => y; const { of } = frame(route, off);
  return (x, z, y) => { const [f, l] = of(x, z), e = Math.min(l - WEST, EAST - l, north(l) - f, f - south(l)); return e <= 0 ? y : Math.max(y, lerp(y, level(f, l) - 0.015, smoothstep(0, 1.5, e))); };
}
/** 네거리 안인가(풀과 나무를 두지 않는다) */
export function yardClear(route: Route, off: number): (x: number, z: number) => boolean {
  if (AT < off || AT > off + route.length) return () => false; const { of } = frame(route, off);
  return (x, z) => { const [f, l] = of(x, z); return l > WEST - 1 && l < EAST + 1 && f < north(l) + 2.6 && f > south(l) - (l < 12 ? 9.5 : 3.4); };
}

export interface YardKit { skin: (k: 'tar' | 'redpave' | 'paver' | 'lot') => [THREE.Material, number]; white: THREE.Material; yellow: THREE.Material; mesh: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => THREE.Mesh; solids: (S: number, l: number, list: THREE.BufferGeometry[], turn?: number, y?: number) => void; height: (x: number, z: number) => number }
export function buildYard(route: Route, off: number, kit: YardKit) {
  if (AT < off || AT > off + route.length) return; const { to, yaw } = frame(route, off), o = route.at(AT - off);
  const onRoad = (x: number, z: number, y: number) => { const h = route.nearest(x, z, 8); return h && h.lateral > -2.2 && h.lateral < 3.7 ? Math.max(y, h.y) : y; };
  /** l 방향으로 이어지는 띠. a, b 는 앞뒤 가장자리 */
  const sheet = (l0: number, l1: number, a: (l: number) => number, b: (l: number) => number, dy: number, k: number, ground = false, step = 1.6) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = Math.max(1, Math.ceil((l1 - l0) / step)), m = Math.max(1, Math.ceil(Math.abs(a((l0 + l1) / 2) - b((l0 + l1) / 2)) / step));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const l = l0 + ((l1 - l0) * i) / n, f = lerp(a(l), b(l), j / m), [x, z] = to(f, l); pos.push(x, (ground ? kit.height(x, z) : level(f, l)) + dy, z); uv.push(l / k, f / k); if (i < n && j < m) { const c = i * (m + 1) + j; idx.push(c, c + 1, c + m + 1, c + 1, c + m + 2, c + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const floor = (g: THREE.BufferGeometry, m: THREE.Material) => { kit.mesh(g, m).userData.floor = true; }, up = (d: number) => (l: number) => north(l) + d, dn = (d: number) => (l: number) => south(l) - d;
  { const [m, k] = kit.skin('tar'); floor(sheet(WEST, EAST, north, south, -0.03, k), m); }
  { const [m, k] = kit.skin('redpave'); floor(sheet(4.4, EAST, up(1.9), up(0.16), 0.12, k), m); }
  { const [m, k] = kit.skin('paver'); floor(sheet(-14, EAST, dn(0.16), dn(2.3), 0.12, k), m); }
  { const [m, k] = kit.skin('lot'); floor(sheet(-14, 11, dn(2.3), dn(9), 0.04, k, true), m); }

  // 턱, 난간, 울타리, 주황 말뚝: 상자와 막대를 한 번에 모은다
  const P = (f: number, l: number, dy: number) => { const [x, z] = to(f, l); return new THREE.Vector3(x, level(f, l) + dy, z); }, list: THREE.BufferGeometry[] = [];
  const base = new THREE.Vector3(o.x, 37, o.z), bar = (a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, c: string) => { const d = b.clone().sub(a), m = new THREE.Matrix4().makeTranslation((a.x + b.x) / 2 - base.x, (a.y + b.y) / 2 - base.y, (a.z + b.z) / 2 - base.z), q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0, 'YXZ')); list.push(tint(new THREE.BoxGeometry(w, h, d.length()), c, m.multiply(q))); };
  const run = (l0: number, l1: number, at: (l: number) => number, dy: number, w: number, h: number, c: string, step = 4) => { const n = Math.max(1, Math.round((l1 - l0) / step)); for (let i = 0; i < n; i++) { const a = l0 + ((l1 - l0) * i) / n, b = l0 + ((l1 - l0) * (i + 1)) / n; bar(P(at(a), a, dy), P(at(b), b, dy), w, h, c); } };
  run(4.4, EAST, north, 0.03, 0.18, 0.2, '#a5a299'); run(-14, EAST, south, 0.03, 0.18, 0.2, '#a5a299');
  // 강 쪽 난간: 검은 기둥 2m 마다, 위는 살구색 둥근 막대. 다리 서쪽에도 이어진다
  for (const [a, b, d] of [[4.6, EAST, 2], [WEST, -9.4, 0.9]] as const) {
    const n = Math.round((b - a) / 2); for (let i = 0; i <= n; i++) { const l = a + ((b - a) * i) / n; bar(P(north(l) + d, l, -0.3).add(new THREE.Vector3(0, 0, 0.001)), P(north(l) + d, l, 1.05), 0.12, 0.12, '#3a3734'); }
    run(a, b, up(d), 1.1, 0.08, 0.08, '#b58d72'); for (const h of [0.35, 0.72]) run(a, b, up(d), h, 0.05, 0.05, '#4a4541');
  }
  // 건물 쪽 흰 살 울타리(현수막은 넣지 않는다)
  { const at = (l: number) => south(l) - 6.4, a = -14, b = 9.5; for (const h of [0.25, 1.05]) run(a, b, at, h + 0.06, 0.04, 0.05, '#d5d8d6'); for (let l = a; l <= b; l += 0.22) bar(P(at(l), l, 0.05), P(at(l), l, 1.25), 0.03, 0.03, '#d5d8d6'); for (let l = a; l <= b; l += 2.2) bar(P(at(l), l, -0.2), P(at(l), l, 1.3), 0.07, 0.07, '#c4c8c6'); }
  for (let i = 0; i < 8; i++) { const l = 15.4 + i * 3, p = P(-11.6 + i * 0.12, l, 0), m = (y: number) => T(p.x - base.x, p.y - base.y + y, p.z - base.z); list.push(cyl(0.045, 0.045, 0.72, 10, '#c9421f', m(0.36)), cyl(0.048, 0.048, 0.1, 10, '#dcd8cf', m(0.5)), cyl(0.11, 0.12, 0.04, 12, '#2b2b2b', m(0.02))); }
  // 가운데 턱 앞의 주황 말뚝 셋
  for (const [f, l] of [[-5.6, -1.5], [-5, -2.9], [-6.6, -3.3]]) { const p = P(f, l, 0), m = (y: number) => T(p.x - base.x, p.y - base.y + y, p.z - base.z); list.push(cyl(0.045, 0.045, 0.76, 10, '#dd4a1c', m(0.38)), ...[0.5, 0.66].map((y) => cyl(0.048, 0.048, 0.07, 10, '#e2dfd8', m(y))), cyl(0.12, 0.13, 0.04, 12, '#2b2b2b', m(0.02))); }
  // 벽돌 보도 끝의 전봇대
  { const p = P(-4.6, 17.3, 0), m = (y: number, x = 0) => T(p.x - base.x + x, p.y - base.y + y, p.z - base.z); list.push(cyl(0.11, 0.18, 13, 12, '#a9a59b', m(6.5)), ...[12.4, 11.3].map((y) => box(1.8, 0.09, 0.09, '#8a8c8b', m(y))), ...[-0.75, 0, 0.75].map((x) => cyl(0.05, 0.05, 0.22, 8, '#3c3f40', m(12.6, x)))); }
  kit.solids(AT, 0, list, -yaw, base.y);

  // 흰 줄: 다리 어귀 건널목, 동쪽 길 건널목, 휘어 도는 끊긴 가운데 줄. 턱 앞 노란 줄
  const quads: number[][] = [], quad = (f: number, l: number, df: number, dl: number, w: number) => { const n = Math.hypot(df, dl), a = -dl / n * w / 2, b = df / n * w / 2; quads.push([f + a, l + b, f - a, l - b, f + df + a, l + dl + b, f + df - a, l + dl - b]); };
  for (let l = 4.1; l > -7.4; l -= 0.92) quad(-4.6 - Math.max(0, -l - 3) * 0.45, l, -2.7, -0.15, 0.46);
  for (let i = 0; i < 16; i++) { const t = i / 15; quad(lerp(-6.4, -20.2, t), lerp(6.4, 11.2, t), 0.35, 2.7, 0.46); }
  for (let i = 0; i < 7; i++) { const t = (i / 7) * 1.35, R = 9.5; quad(-7.8 - R * Math.sin(t) * 0.62, 0.6 + R * (1 - Math.cos(t)), -0.62 * R * Math.cos(t) * 0.11, R * Math.sin(t) * 0.11 + 0.02, 0.13); }
  for (let l = 17; l < EAST - 3; l += 5) quad(lerp(north(l), south(l), 0.5), l, lerp(north(l + 2), south(l + 2), 0.5) - lerp(north(l), south(l), 0.5), 2.4, 0.13);
  const paint = (list: number[][], m: THREE.Material) => { const pos: number[] = [], idx: number[] = []; for (const q of list) { const b = pos.length / 3; for (let i = 0; i < 8; i += 2) { const [x, z] = to(q[i], q[i + 1]); pos.push(x, onRoad(x, z, level(q[i], q[i + 1])) + 0.012, z); } idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; if (n.getY(0) < 0) { const a = g.index!.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); } kit.mesh(g, m); };
  paint(quads, kit.white); quads.length = 0;
  for (let l = 4.9; l < EAST; l += 2) quad(north(l) - 0.42, l, north(l + 2) - north(l), 2, 0.13); for (let l = -4; l < 40; l += 2) quad(south(l) + 0.42, l, south(l + 2) - south(l), 2, 0.13); paint(quads, kit.yellow);
}
