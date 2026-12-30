import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { SCARP, scarpAt } from '../sections/bukhangang-28-57-look';
import { box, cyl, T } from './geo';

/** 강촌 옛 철교(53.74km). 폭과 굽이, 쇠다리가 끝나는 자리는 최근 참고 자료, 들보와 기둥, 받침벽의 모양과 높이는 2015-08 참고 자료.
 *  지역 좌표: x 왼쪽(+), z 진행 방향, 원점은 53,735m 의 자전거길 가운데. 마을 앞길이 실제보다 낮게 놓여 있어 받침벽 위에서 다리 높이까지 비스듬히 오른다(어림) */
const AT = 53735, HIGH = 7.9;
/** 가로 거리, 다리의 낮은 쪽 끝, 철길과 보행로의 경계, 높은 쪽 끝(z), 윗면 높이 */
const DECK: [number, number, number, number, number][] = [
  [14, -15, -11, -7.8, 5.7], [9.9, -13.7, -9.8, -6.5, 6.5], [1, -10.6, -5, -2.5, HIGH - 0.1], [-2.8, -9.3, -4.2, -1.1, HIGH], [-26, -1.2, 2.7, 6, HIGH], [-54, 5.2, 8.6, 12.3, HIGH], [-84, 9, 11.8, 15.6, HIGH],
];
/** 강 쪽으로 내민 전망 자리의 앞뒤 끝(가로 거리) */
const LOOK = [-27, -45.2];
/** 쇠다리 너머 철둑의 가운데 줄 */
const BANK: [number, number][] = [[-83.5, 13.2], [-97, 13.8], [-110, 13.9], [-122, 13.6], [-135, 12.6], [-148, 10.6], [-160, 8.2], [-172, 5.2], [-185, 1.6]];

export function buildOldRail({ has, V, put }: SpotKit) {
  if (!has(AT)) return; const base = V(AT, 0, 0).y, g: THREE.BufferGeometry[] = [], rust = '#4c2b25', red = '#5d352b', conc = '#8b8475';
  type P = [number, number, number]; const v = ([l, y, z]: P) => new THREE.Vector3(-l, y, z);
  /** 두 점을 잇는 각재. 점은 [가로, 높이, z] */
  const beam = (a: P, b: P, w: number, h: number, c: string) => { const p = v(a), q = v(b), f = q.clone().sub(p), D = f.length(); f.normalize(); const x = new THREE.Vector3(0, 1, 0).cross(f).normalize(), y = f.clone().cross(x); g.push(box(w, h, D, c, new THREE.Matrix4().makeBasis(x, y, f).setPosition(p.add(q).multiplyScalar(0.5)))); };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let i = 1; i < DECK.length; i++) {
    const A = DECK[i - 1], B = DECK[i], L = Math.hypot(B[0] - A[0], B[2] - A[2]), steel = i > 1;
    /** 토막 위의 점: 길이 비율 t, 폭 비율 u(0 낮은 쪽, 1 경계, 2 높은 쪽), 높이 더하기 */
    const at = (t: number, u: number, dy: number): P => { const z = (Q: typeof A) => (u <= 1 ? mix(Q[1], Q[2], u) : mix(Q[2], Q[3], u - 1)); return [mix(A[0], B[0], t), mix(A[4], B[4], t) + dy, mix(z(A), z(B), t)]; };
    const wide = (u0: number, u1: number, dy: number, h: number, c: string) => { const n = Math.ceil(L / 8); for (let k = 0; k < n; k++) { const W = Math.abs(at((k + 0.5) / n, u1, 0)[2] - at((k + 0.5) / n, u0, 0)[2]) * 0.97; beam(at(k / n, (u0 + u1) / 2, dy), at((k + 1) / n, (u0 + u1) / 2, dy), W, h, c); } };
    // 옛 역 쪽 넓은 덮개와 보행로는 회색 바닥, 철길은 붉은 갈색 침목
    wide(0, 1, -0.07, 0.14, i > 2 ? '#6b6c6e' : '#47474a'); wide(1, 2, -0.09, 0.18, i > 2 ? '#573730' : '#47474a');
    if (steel) {
      for (const u of [1.12, 1.88]) { beam(at(0, u, -0.78), at(1, u, -0.78), 0.12, 1.15, rust); beam(at(0, u, -0.24), at(1, u, -0.24), 0.42, 0.08, red); beam(at(0, u, -1.36), at(1, u, -1.36), 0.46, 0.08, red); }
      beam(at(0, 0.08, -0.36), at(1, 0.08, -0.36), 0.14, 0.42, red);
      const n = Math.round(L / 2.4); for (let k = 0; k <= n; k++) { beam(at(k / n, 0.05, -0.3), at(k / n, 1.12, -0.42), 0.14, 0.2, rust); beam(at(k / n, 1.12, -1.2), at(k / n, 1.88, -1.2), 0.12, 0.12, rust); beam(at(k / n, 1.12, -0.35), at(k / n, 1.88, -1.15), 0.08, 0.08, rust); if (k < n) beam(at(k / n, 1.12, -1.2), at((k + 1) / n, 1.88, -1.2), 0.1, 0.08, rust); }
    }
    if (i > 2) { for (const u of [1.3, 1.7]) beam(at(0, u, 0.1), at(1, u, 0.1), 0.09, 0.16, '#5a4a42'); const n = Math.floor(L / 1.4); for (let k = 0; k < n; k++) beam(at((k + 0.5) / n, 1.18, 0.03), at((k + 0.5) / n, 1.82, 0.03), 0.26, 0.06, '#6a4a3e'); }
    if (i > 1) { const u = 1.98, n = Math.round(L / 2), c = '#6d3d32'; for (const y of [0.4, 0.75, 1.12]) beam(at(0, u, y), at(1, u, y), y > 1 ? 0.07 : 0.04, y > 1 ? 0.07 : 0.04, c); for (let k = 0; k <= n; k++) beam(at(k / n, u - 0.001, 0), [at(k / n, u, 0)[0] + 0.001, at(k / n, u, 1.12)[1], at(k / n, u, 0)[2]], 0.06, 0.06, c); }
    // 강 쪽 보행로의 난간: 밖으로 활처럼 굽은 청회색 기둥과 은빛 가로대 일곱 줄(2025-04 참고 자료). 전망 자리 앞은 튼다
    { const bow = (t: number, y: number): P => { const p = at(t, 0.03, y); return [p[0], p[1], p[2] - 0.2 * Math.sin((y / 1.2) * Math.PI * 0.8)]; }, n = Math.round(L / 1.9), open = (k: number) => { const l = mix(A[0], B[0], (k + 0.5) / n); return l < LOOK[0] && l > LOOK[1]; };
      for (let k = 0; k <= n; k++) { if (k < n && !open(k)) for (const y of [0.16, 0.34, 0.52, 0.7, 0.88, 1.06, 1.2]) beam(bow(k / n, y), bow((k + 1) / n, y), y > 1.1 ? 0.06 : 0.035, y > 1.1 ? 0.06 : 0.035, '#c3c9c4'); if (k < n ? !open(k) : true) for (let q = 0; q < 4; q++) beam(bow(k / n, q * 0.3), bow(k / n, q * 0.3 + 0.3), 0.05, 0.1, '#5d7a74'); } }
  }
  // 보행로 옆으로 내민 전망 자리: 쇠살 바닥과 흰 난간, 밑을 받치는 비스듬한 팔, 끝의 흰 기둥과 상자(2025-04 참고 자료). 기둥 높이는 어림
  { const low = (l: number) => { let i = 1; while (i < DECK.length - 1 && l < DECK[i][0]) i++; const A = DECK[i - 1], B = DECK[i]; return mix(A[1], B[1], (l - A[0]) / (B[0] - A[0])); }, [l0, l1] = LOOK, W = 3.3, n = 12, white = '#dfe2de', p = (k: number, w: number, dy: number): P => { const l = mix(l0, l1, k / n); return [l, HIGH + dy, low(l) - w]; };
    for (let k = 0; k < n; k++) for (let q = 0; q < 6; q++) beam(p(k, 0.28 + q * 0.55, -0.04), p(k + 1, 0.28 + q * 0.55, -0.04), 0.5, 0.06, (k + q) % 2 ? '#9aa39d' : '#a7aea8');
    for (const w of [0.05, W]) beam(p(0, w, -0.16), p(n, w, -0.16), 0.12, 0.2, rust);
    for (let k = 0; k <= n; k += 2) { beam(p(k, 0, -0.2), p(k, W, -0.2), 0.12, 0.16, rust); beam(p(k, -1.4, -1.1), p(k, W - 0.4, -0.28), 0.1, 0.1, rust); }
    for (const y of [0.3, 0.6, 0.9, 1.2]) { const t = y > 1 ? 0.07 : 0.04; beam(p(0, W, y), p(n, W, y), t, t, white); for (const k of [0, n]) beam(p(k, 0, y), p(k, W, y), t, t, white); }
    for (let k = 0; k <= n; k++) beam(p(k, W, 0), p(k, W + 0.001, 1.2), 0.06, 0.06, white); for (const k of [0, n]) beam(p(k, W / 2, 0), p(k, W / 2 + 0.001, 1.2), 0.06, 0.06, white);
    const m = p(3, W + 0.3, 0); g.push(cyl(0.11, 0.14, HIGH + 9, 10, white, T(-m[0], (HIGH - 1) / 2 + 1, m[2])), box(1, 0.9, 1, '#d4d8d4', T(-m[0], HIGH + 5, m[2])), box(1.25, 0.06, 1.25, white, T(-m[0], HIGH + 4.4, m[2])), cyl(0.02, 0.03, 2.4, 6, white, T(-m[0], HIGH + 6.6, m[2]))); }
  // 둥근 콘크리트 기둥과 난간을 두른 녹슨 머리. 첫 기둥은 자전거길 바로 옆
  for (const [l, z] of [[-4.6, -1.6], [-46, 8.4], [-82, 13.4]]) {
    const H = HIGH - 1.42; g.push(cyl(0.88, 1.12, H + 6, 24, '#a59d8a', T(-l, H / 2 - 3, z)), cyl(0.95, 0.95, 0.75, 24, '#80563b', T(-l, H - 1, z)), cyl(1.35, 1, 0.5, 24, rust, T(-l, H - 0.4, z)), cyl(1.42, 1.42, 0.08, 24, red, T(-l, H - 0.12, z)));
  }
  // 받침벽: 찻길 옆 땅 밑에서 다리 밑까지 선다
  const foot = -1.6; for (const [z0, z1, l0, h] of [[-14.4, -6.9, 9.95, 5.55], [-15.6, -7.3, 10.7, 5.95]]) g.push(box(13.6 - l0, h - foot, z1 - z0, conc, T(-(13.6 + l0) / 2, (h + foot) / 2, (z0 + z1) / 2)));
  g.push(box(3.8, 0.22, 7.7, '#9b9484', T(-11.7, 5.5, -10.65)), ...[1.6, 3.3].map((y) => box(0.03, 0.05, 7.5, '#6f6a5e', T(-9.94, y, -10.65))));
  // 받침벽 양쪽으로 마을 앞길을 받치는 콘크리트 옹벽. 갓돌이 위쪽 자전거길 가장자리로 들어가지 않게 얇게 둔다
  const cut = SCARP.wall.length; for (let i = 1; i < cut; i++) { const [a, l0] = SCARP.wall[i - 1], [b, l1] = SCARP.wall[i], n = Math.max(1, Math.round((b - a) / 3)); if (b - a < 0.5) continue;
    for (let k = 0; k < n; k++) { const s0 = mix(a, b, k / n), s1 = mix(a, b, (k + 1) / n), l = mix(l0, l1, (k + 0.5) / n), top = scarpAt((s0 + s1) / 2)!.top, p = V(s0, mix(l0, l1, k / n), 0), q = V(s1, mix(l0, l1, (k + 1) / n), 0), D = Math.hypot(q.x - p.x, q.z - p.z), h = top - p.y + 1.4; put((s0 + s1) / 2, l, [box(0.6, h, D + 0.12, k % 2 ? conc : '#857e70', T(-0.3, top - h / 2, 0)), box(0.68, 0.18, D + 0.12, '#9b9484', T(-0.28, top + 0.02, 0))], Math.atan2(-(l1 - l0), b - a), 0); }
  }
  // 쇠다리 너머: 철둑 위로 침목과 레일이 이어진다
  const side = (i: number) => { const a = BANK[Math.max(0, i - 1)], b = BANK[Math.min(BANK.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, pos: number[] = [], col: number[] = [], grass = new THREE.Color('#59683a'), stone = new THREE.Color('#77695f'), E = HIGH - 0.12;
  const rim = BANK.map(([l, z], i) => { const [a, b] = side(i); return ([[-13, -6], [-3.4, E], [3.4, E], [13, -6]] as const).map(([o, y]) => v([l + a * o, y, z + b * o])); });
  for (let i = 1; i < rim.length; i++) for (let k = 0; k < 3; k++) { const c = k === 1 ? stone : grass; for (const p of [rim[i - 1][k], rim[i][k], rim[i][k + 1], rim[i - 1][k], rim[i][k + 1], rim[i - 1][k + 1]]) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals(); if (m.attributes.normal.getY(8) < 0) { for (let i = 0; i < pos.length; i += 9) for (let q = 0; q < 3; q++) [pos[i + 3 + q], pos[i + 6 + q]] = [pos[i + 6 + q], pos[i + 3 + q]]; m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals(); } m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.push(m);
  for (let i = 1; i < BANK.length; i++) { const [l0, z0] = BANK[i - 1], [l1, z1] = BANK[i], [a, b] = side(i), D = Math.hypot(l1 - l0, z1 - z0), n = Math.round(D / 1.3); for (const o of [-0.72, 0.72]) beam([l0 + a * o, E + 0.14, z0 + b * o], [l1 + a * o, E + 0.14, z1 + b * o], 0.09, 0.14, '#5a4a42'); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, l = mix(l0, l1, t), z = mix(z0, z1, t); beam([l - a * 1.2, E + 0.03, z - b * 1.2], [l + a * 1.2, E + 0.03, z + b * 1.2], 0.26, 0.1, '#54473e'); } }
  put(AT, 0, g, 0, base);
}
