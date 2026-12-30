import * as THREE from 'three';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import { blocks } from './cliffs';

type At = (s: number, d: number, y: number) => THREE.Vector3;
const geo = (pos: number[], col: number[], uv: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };

/** 길가의 낮은 바위: 비스듬히 누운 큰 바위면이 이어지고 면과 면은 좁은 금으로만 갈라진다. 색은 면마다 바꾸지 않고 넓은 얼룩으로 천천히 바뀐다.
 *  at(s, 길에서 떨어진 거리, 그 자리 바닥에서 높이) 는 세계 좌표, h 는 앞에서 뒤로 고르게 나눈 바위 높이(m), slope 는 뒤 비탈의 높이. 돌려주는 것은 바위와 틈에 난 풀 */
export function ledges(at: At, from: number, to: number, foot: number, h: number[], slope: (s: number, d: number) => number): { rock: THREE.BufferGeometry; grass: THREE.BufferGeometry } {
  const seed = Math.round(from), r = rng(seed), cell = blocks(seed), dip = 0.44, cos = Math.cos(dip), sin = Math.sin(dip), L = to - from, STEP = 0.2, nu = Math.round(L / STEP), CAP = 4;
  const tall = (s: number) => { const f = clamp((s - from) / L, 0, 1) * (h.length - 1), i = Math.min(h.length - 2, Math.floor(f)); return lerp(h[i], h[i + 1], smoothstep(0, 1, f - i)); };
  const wave = (x: number, y: number) => Math.sin(x * 0.9 + Math.sin(y * 1.3 + seed) * 1.4) * 0.5 + Math.sin(x * 0.37 - y * 0.8 + 1.7) * 0.35 + Math.sin(x * 2.1 + y * 1.7) * 0.15;
  const top = Math.max(...h), nv = Math.ceil(top / STEP), R = nv + 1 + CAP, P: THREE.Vector3[] = [], C: number[][] = [], U: number[][] = [], tufts: [number, number, number, number][] = [];
  for (let i = 0; i <= nu; i++) {
    const s = from + (L * i) / nu, end = smoothstep(0, 5, Math.min(s - from, to - s)), crest = cell(s * 0.32, 0.5, 41), H = Math.max(0.35, tall(s) * (0.82 + 0.3 * crest.v) * (0.2 + 0.8 * end)); let d = 0, y = 0;
    for (let j = 0; j <= nv; j++) {
      const inner = i > 0 && i < nu && j > 0 && j < nv, js = inner ? s + (r() - 0.5) * STEP * 0.5 : s; y = (H * j) / nv + (inner ? (r() - 0.5) * STEP * 0.3 : 0);
      // 층을 따라 간 거리 a 와 층에 수직인 b. 큰 면은 길고 납작하다
      const a = js * cos + y * sin, b = y * cos - js * sin, A = cell(a / 5.2, b / 1.9, 1), B = cell(a / 1.9 + 5, b / 0.72, 9), split = smoothstep(0.35, 0.65, A.t); // 어떤 면은 잘게 갈라지고 어떤 면은 통째로 남는다
      const big = smoothstep(0.075, 0, A.gap), small = smoothstep(0.09, 0, B.gap) * split;
      /* 면은 모두 금에서 같은 깊이로 만난다. 턱이 바로 지면 톱니처럼 보인다 */ const out = -0.3 + smoothstep(0, 0.15, A.gap) * (0.3 + (A.v - 0.5) * 0.8 + A.a * A.dx * 1.3 + (A.b * 0.7 - 0.45) * A.dy * 0.9 + smoothstep(0, 0.16, B.gap) * (0.08 + (B.v - 0.5) * 0.34 + B.a * B.dx * 0.45 + B.b * B.dy * 0.35) * split);
      d = Math.max(foot - 0.02, foot + 0.6 * smoothstep(0, 0.45, y) + y * 0.4 - out * end * smoothstep(-0.1, 0.5, y)); P.push(at(js, d, y + 0.24));
      const rust = smoothstep(-0.1, 0.75, wave(a * 0.55, b * 0.9)), pale = smoothstep(0.1, 0.8, wave(a * 0.4 + 9, b * 0.7 + 4)), litter = smoothstep(0.55, 0.05, y + wave(js * 2, 0) * 0.15), k = (0.96 + (A.v - 0.5) * 0.1) * (1 - big * 0.78) * (1 - small * 0.6), q = [lerp(lerp(1.42, 1.6, rust), 1.24, pale * 0.7), lerp(lerp(1.02, 0.9, rust), 1.06, pale * 0.7), lerp(lerp(0.56, 0.35, rust), 0.74, pale * 0.7)];
      C.push([lerp(q[0] * k, 0.86, litter), lerp(q[1] * k, 0.58, litter), lerp(q[2] * k, 0.32, litter)]); U.push([(js * 0.9 + y * 0.43) / 3.6, (y * 0.9 - js * 0.43 + d * 0.5) / 3.6]);
      if (inner && ((big > 0.55 && r() < 0.13) || (small > 0.6 && r() < 0.035) || (j === 1 && r() < 0.16))) tufts.push([js, d - 0.05, y + 0.24, 0.2 + r() * 0.3]);
    }
    if (i % 2 && r() < 0.75) tufts.push([s, d + r() * 0.5, y + 0.29, 0.25 + r() * 0.35]); y += 0.24;
    // 윗머리는 뒤의 흙비탈로 물러나 묻힌다
    for (let q = 1; q <= CAP; q++) { const e = d + q * q * 0.2, g = slope(s, e), v = q === CAP ? Math.min(g, y) - 0.5 : Math.max(g + 0.03, y - q * 0.05 + (r() - 0.5) * 0.12); P.push(at(s, e, v)); C.push(q === 1 ? [0.8, 0.62, 0.42] : [0.6, 0.45, 0.29]); U.push([s / 3.6, e / 3.6]); }
  }
  const pos: number[] = [], col: number[] = [], uv: number[] = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + R; for (const k of (i + j) % 2 ? [a, b, a + 1, b, b + 1, a + 1] : [a, b, b + 1, a, b + 1, a + 1]) { const p = P[k]; pos.push(p.x, p.y, p.z); col.push(...C[k]); uv.push(...U[k]); } }
  // 틈의 풀: 끝이 처지는 가는 잎. 마른 잎과 푸른 잎이 섞인다
  const gp: number[] = [], gc: number[] = [], gu: number[] = [];
  for (const [s, d, y, size] of tufts) { const dry = r(), n = 16 + Math.floor(r() * 10), c = dry < 0.55 ? [0.5, 0.4, 0.19] : [0.25, 0.33, 0.1]; for (let q = 0; q < n; q++) {
    const a = (r() - 0.5) * 2.4, l = size * (0.6 + r() * 0.8), w = 0.012 + r() * 0.012, up = 0.5 + r() * 0.6, x = s + (r() - 0.5) * 0.2, m = 0.75 + r() * 0.5, A = at(x - w, d + 0.06, y - 0.03), B = at(x + w, d + 0.06, y - 0.03), M2 = at(x + a * l * 0.35 - w, d - l * 0.3, y + l * up * 0.7), M = at(x + a * l * 0.35 + w, d - l * 0.3, y + l * up * 0.7), T = at(x + a * l * 0.75, d - l * 0.62, y + l * up * 0.45);
    for (const [v, t] of [[A, 0.6], [B, 0.6], [M, 1], [M, 1], [M2, 1], [T, 1.25], [A, 0.6], [M, 1], [M2, 1]] as [THREE.Vector3, number][]) { gp.push(v.x, v.y, v.z); gc.push(c[0] * m * t, c[1] * m * t, c[2] * m * t); gu.push(0, 0); } } }
  return { rock: geo(pos, col, uv), grass: geo(gp, gc, gu) };
}

/** 돌무더기. s·l 가운데, a·c 길을 따라간 반지름과 가로 반지름(m), dome 가운데 높이, n 돌 수, size 돌 크기, tone 돌 색, base 바닥 색 */
export interface Heap { s: number; l: number; a: number; c: number; dome: number; n: number; size: [number, number]; tone: [number, number, number]; base: [number, number, number] }
/** 물가로 쏟아진 자갈과 돌비탈. at(s, l) 은 땅 위의 세계 좌표 */
export function heap(at: (s: number, l: number) => THREE.Vector3, w: Heap) {
  const r = rng(Math.round(w.s * 7 + w.l)), pos: number[] = [], col: number[] = [], uv: number[] = [], N = 36, K = 5, rim = Array.from({ length: N }, (_, i) => 0.84 + 0.13 * Math.sin((i / N) * 12.566 + w.s) + 0.1 * Math.sin((i / N) * 31.416) + (r() - 0.5) * 0.1);
  const spot = (i: number, t: number, up = 0) => { const q = (i / N) * Math.PI * 2, e = rim[((Math.floor(i) % N) + N) % N] * t, p = at(w.s + Math.cos(q) * w.a * e, w.l + Math.sin(q) * w.c * e); p.y += up; return p; }, lift = (t: number) => w.dome * (1 - t * t) + (t > 0.95 ? -0.12 : 0.05);
  const tri = (A: THREE.Vector3, B: THREE.Vector3, D: THREE.Vector3, c: number[]) => { for (const p of [A, B, D]) { pos.push(p.x, p.y, p.z); col.push(...c); uv.push(p.x / 1.5, p.z / 1.5); } };
  const grid = Array.from({ length: K + 1 }, (_, j) => Array.from({ length: N }, (_, i) => spot(i, j / K, lift(j / K) + (j && j < K ? (r() - 0.5) * 0.08 : 0))));
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, m = 0.9 + r() * 0.14, c = w.base.map((v) => v * m); if (j) tri(grid[j][i], grid[j][e], grid[j + 1][i], c); tri(grid[j][e], grid[j + 1][e], grid[j + 1][i], c); }
  const S = Array.from({ length: 3 }, () => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, m = new Map<string, number>(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), f = m.get(k) ?? 0.72 + r() * 0.5; m.set(k, f); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.68, p.getZ(i) * f * 0.85); } return p; });
  const v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (let n = 0; n < w.n; n++) { const t = Math.sqrt(r()) * 0.98, i = r() * N, p = spot(i, t, lift(t)), k = (w.size[0] + (w.size[1] - w.size[0]) * r() ** 2) / 2, q = S[n % 3], yaw = r() * 6.3, m = 0.84 + r() * 0.28; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).multiplyScalar(k).applyAxisAngle(Y, yaw); pos.push(p.x + v.x, p.y + v.y + k * 0.15, p.z + v.z); col.push(w.tone[0] * m, w.tone[1] * m, w.tone[2] * m); uv.push((v.x + v.y) / 1.5 + yaw, (v.z + v.y) / 1.5); } }
  return geo(pos, col, uv);
}
