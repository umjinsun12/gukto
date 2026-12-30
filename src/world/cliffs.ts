import * as THREE from 'three';
import { own } from '../core/disposer';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { WaysideDef } from '../sections/types';
import { merge } from './geo';
import { weathered } from './weather';

export type Cliff = Extract<WaysideDef, { kind: 'cliff' }>;
/** 바위에 붙은 식물 자리. n 은 바깥을 보는 방향, up 은 그 자리가 위를 보는 정도(0 벽 ~ 1 선반) */
export interface Perch { p: THREE.Vector3; n: THREE.Vector3; kind: 'pine' | 'shrub' | 'grass' | 'vine'; size: number; lit: number }

/** 어긋난 칸마다 고른 값. 칸 가장자리까지의 여유(0 이면 갈라진 틈)도 함께 돌려준다 */
export function blocks(seed: number) {
  const h = (i: number, j: number, k: number) => { let a = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k + seed, 1274126177)) | 0; a = Math.imul(a ^ (a >>> 13), 1103515245); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
  return (x: number, y: number, k: number) => {
    const i0 = Math.floor(x), j0 = Math.floor(y); let d1 = 9, d2 = 9, ci = 0, cj = 0, cx = 0, cy = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const px = i + 0.12 + 0.76 * h(i, j, k), py = j + 0.12 + 0.76 * h(i, j, k + 1), d = Math.max(Math.abs(px - x), Math.abs(py - y)) * 0.6 + Math.hypot(px - x, py - y) * 0.4; if (d < d1) { d2 = d1; d1 = d; ci = i; cj = j; cx = x - px; cy = y - py; } else if (d < d2) d2 = d; }
    return { v: h(ci, cj, k + 2), a: h(ci, cj, k + 3) - 0.5, b: h(ci, cj, k + 4) - 0.5, t: h(ci, cj, k + 5), dx: cx, dy: cy, gap: d2 - d1 };
  };
}

let shared: { rock: THREE.Material; soil: THREE.Material; wall: THREE.Material } | null = null;
/** 재질은 절벽이 있는 노선에서만 내려받는다 */
function materials() {
  if (shared) return shared;
  const load = (f: string, color: boolean) => { const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}tex/${f}.webp`); if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, map = load('rock_c', true), normalMap = load('rock_n', false);
  const mk = (n: number) => weathered(new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(n, n), vertexColors: true, roughness: 0.96, metalness: 0 }), 0.35);
  return (shared = { rock: mk(1.1), soil: mk(0.75), wall: weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), 0.7) });
}

/** 완만하게 만나는 면끼리는 이어서 밝히고, 꺾인 모서리만 날카롭게 남긴다. 가늘고 긴 삼각형이 줄무늬로 보이지 않는다 */
function creased(id: ArrayLike<number>, p: ArrayLike<number>) {
  const n = id.length, F = new Float32Array(n), U = new Float32Array(n), out = new Float32Array(n * 3), at = new Map<number, number[]>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) { a.fromArray(p, id[t] * 3); b.fromArray(p, id[t + 1] * 3).sub(a); c.fromArray(p, id[t + 2] * 3).sub(a); b.cross(c).toArray(F, t); b.normalize().toArray(U, t); for (let q = 0; q < 3; q++) { const l = at.get(id[t + q]); if (l) l.push(t); else at.set(id[t + q], [t]); } }
  for (let t = 0; t < n; t += 3) for (let q = 0; q < 3; q++) { a.set(0, 0, 0); for (const u of at.get(id[t + q])!) if (U[t] * U[u] + U[t + 1] * U[u + 1] + U[t + 2] * U[u + 2] > 0.64) a.add(b.fromArray(F, u)); a.normalize().toArray(out, (t + q) * 3); }
  return out;
}

/** 바위 면마다 가장 넓게 보이는 쪽에서 무늬를 입힌다. 튀어나온 덩어리의 옆면과 선반에서 그림이 늘어나지 않는다. at 은 꼭짓점의 (길 방향, 높이, 길에서 떨어진 거리) */
function faceted(g: THREE.BufferGeometry, at: Float32Array, tile: number) {
  const id = g.index!.array, n = id.length, p = g.attributes.position.array, c = g.attributes.color.array, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let t = 0; t < n; t += 3) {
    const [a, b, d] = [id[t] * 3, id[t + 1] * 3, id[t + 2] * 3], e = [0, 1, 2].map((k) => at[b + k] - at[a + k]), f = [0, 1, 2].map((k) => at[d + k] - at[a + k]);
    const wall = Math.abs(e[0] * f[1] - e[1] * f[0]) * 1.15, cheek = Math.abs(e[2] * f[1] - e[1] * f[2]), shelf = Math.abs(e[0] * f[2] - e[2] * f[0]);
    for (let q = 0; q < 3; q++) {
      const k = id[t + q] * 3, o = t + q; for (let m = 0; m < 3; m++) { pos[o * 3 + m] = p[k + m]; col[o * 3 + m] = c[k + m]; }
      const x = cheek > wall && cheek >= shelf ? at[k + 2] + 1.7 : at[k], y = shelf > wall && shelf > cheek ? at[k + 2] + 3.1 : at[k + 1]; uv[o * 2] = (x * 0.45 + y * 0.89) / tile; uv[o * 2 + 1] = (y * 0.45 - x * 0.89) / tile;
    }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('normal', new THREE.BufferAttribute(creased(id, p), 3)); o.computeBoundingSphere(); g.dispose(); return o;
}

/** 길가에 솟은 바위와 깎은 흙벽, 그 밑의 콘크리트 막이벽. 좌표는 origin 기준 */
export function buildCliff(field: TerrainField, w: Cliff, origin: THREE.Vector3, low: boolean, /** 아주 멀리서 쓸 성긴 면(가로세로 세 칸을 한 칸으로)도 만든다 */ distant = false): { meshes: THREE.Mesh[]; perches: Perch[]; far?: THREE.Mesh } {
  const { route } = field, soil = w.look === 'soil', seed = Math.round(Math.abs(w.lat) * 10) + Math.round((w.to - w.from) * 7), r = rng(seed + 91), cell = blocks(seed), side = Math.sign(w.lat), foot = Math.abs(w.lat), lean = w.lean ?? (soil ? 0.62 : 0.16), L = w.to - w.from, mat = materials();
  const tall = (s: number) => { const f = clamp((s - w.from) / L, 0, 1) * (w.h.length - 1), i = Math.min(w.h.length - 2, Math.floor(f)); return w.h.length < 2 ? w.h[0] : lerp(w.h[i], w.h[i + 1], smoothstep(0, 1, f - i)); };
  const ground = (s: number) => { const p = route.offset(s, side * foot); return field.height(p.x, p.z); };
  const st = (soil ? 0.7 : 0.42) * (low ? 1.6 : 1), top = Math.max(...w.h), nu = Math.max(4, Math.round(L / st)), nv = Math.max(4, Math.round((top * 1.15) / st)), cap = 5, N = nu + 1, R = nv + 1 + cap;
  const tile = soil ? 4.2 : 5.2, pos = new Float32Array(N * R * 3), col = new Float32Array(N * R * 3), uv = new Float32Array(N * R * 2), idx: number[] = [], out = new Float32Array(N * R), crack = new Float32Array(N * R), at = new Float32Array(soil ? 0 : N * R * 3);
  /** 벽면에서 길 쪽으로 튀어나온 거리와 색 */
  const shape = (s: number, v: number, c: number[]) => {
    if (soil) {
      const a = Math.sin(s * 0.31 + v * 0.42 + 1) * Math.sin(v * 0.23 - s * 0.11), b = cell(s * 0.16 + v * 0.1, v * 0.3 - s * 0.05, 1), rill = Math.max(0, Math.sin((s * 0.9 + v * 0.75) * 1.15 + a * 1.4)) ** 10, e = smoothstep(0.07, 0, b.gap) * smoothstep(5.5, 1.5, v);
      // 물이 흘러내린 줄, 아래쪽의 푸른 이끼 기운, 밝고 어두운 얼룩
      const m = smoothstep(4.5, 0.5, v + a * 1.6), k = 0.84 + b.t * 0.26 + a * 0.16 - rill * 0.3 - e * 0.42; c[0] = lerp(0.98, 0.62, m) * k; c[1] = lerp(0.585, 0.5, m) * k; c[2] = lerp(0.26, 0.23, m) * k;
      return a * 0.45 + (b.v - 0.5) * 0.28 + (b.a * b.dx + b.b * b.dy) * 0.3 - rill * 0.2 - e * 0.2;
    }
    // 층이 비스듬히 누운 바위: 큰 덩어리 → 중간 → 잔 조각
    const x = s * 0.88 + v * 0.47, y = v * 0.88 - s * 0.47, A = cell(x / 6.4, y / 7.6, 1), B = cell(x / 2.5 + 7, y / 3.1, 7), C = cell(x / 1.0, y / 1.15 + 3, 13);
    const ga = smoothstep(0.11, 0.0, A.gap), gb = smoothstep(0.13, 0, B.gap), t = 0.5 * A.t + 0.3 * B.t + 0.2 * C.t, rust = smoothstep(0.6, 0.85, B.t) * smoothstep(0.35, 0.7, A.t), k = (0.62 + 0.5 * t) * (1 - ga * 0.62) * (1 - gb * 0.4);
    // 참고 자료 205: 밝은 회갈색 바탕에 주황빛으로 바랜 면과 회색 면이 섞인다
    const grey = smoothstep(0.36, 0.12, A.t); c[0] = lerp(lerp(1.5, 0.98, grey), 1.55, rust) * k; c[1] = lerp(lerp(1.24, 0.94, grey), 0.95, rust) * k; c[2] = lerp(lerp(0.92, 0.8, grey), 0.45, rust) * k; crackNow = Math.max(ga, gb * 0.7);
    return (A.v - 0.45) * 2.8 + (A.a * A.dx * 6.4 + A.b * A.dy * 7.6) * 0.42 + (B.v - 0.5) * 0.85 + (B.a * B.dx * 2.5 + B.b * B.dy * 3.1) * 0.5 + (C.v - 0.5) * 0.07 - ga * 0.8 - gb * 0.26;
  };
  let crackNow = 0; const c = [1, 1, 1], put = (k: number, s: number, l: number, y: number) => { const p = route.offset(s, side * l); pos.set([p.x - origin.x, y - origin.y, p.z - origin.z], k * 3); };
  for (let i = 0; i < N; i++) {
    const s = w.from + (L * i) / nu, end = smoothstep(0, soil ? 7 : 4, Math.min(s - w.from, w.to - s) + 0.2), y0 = ground(s) - 0.4, H = Math.max(0.6, tall(s) * (soil ? 1 : 0.86 + 0.24 * cell(s / 3.1, 0.5, 31).v) * (0.25 + 0.75 * end));
    let l = 0, y = 0; for (let j = 0; j <= nv; j++) {
      const k = i * R + j, f = j / nv, v = f * H, js = i && i < nu ? s + (r() - 0.5) * st * 0.55 : s, jv = j && j < nv ? v + (r() - 0.5) * st * (soil ? 0.4 : 0.22) : v, d = shape(js, jv, c) * end * smoothstep(-0.05, 0.12, f);
      l = Math.max(foot - 2.2, foot + lean * jv + (soil ? 1.6 * f * f * f : 2.6 * f ** 5) - d); y = y0 + jv; put(k, js, l, y); out[k] = d; crack[k] = crackNow; if (w.tone) for (let e = 0; e < 3; e++) c[e] *= w.tone[e]; if (soil) uv.set([(js - w.from) / tile + d * 0.12, jv / tile], k * 2); else at.set([js - w.from, jv, l], k * 3); col.set(w.tint ? [c[0] * w.tint[0], c[1] * w.tint[1], c[2] * w.tint[2]] : c, k * 3);
    }
    // 윗면: 뒤쪽 산비탈을 만날 때까지 물러난다
    for (let q = 1; q <= cap; q++) { const k = i * R + nv + q, b = l + q * q * 0.55, p = route.offset(s, side * b), g = field.height(p.x, p.z); put(k, s, b, q === cap ? g - 0.6 : Math.max(g - 0.5, y + 0.25 - q * 0.25 + (r() - 0.5) * 0.3)); uv.set([(s - w.from) / 2.7, (H + b - l) / 2.7], k * 2); if (!soil) at.set([s - w.from, H, b], k * 3); col.set(soil ? [0.5, 0.42, 0.2] : [0.3, 0.34, 0.13], k * 3); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + R; if (side < 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  const mk = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(own(q), m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.layers.enable(1); return o; }, meshes = [mk(soil ? g : faceted(g, at, tile), soil ? mat.soil : mat.rock)], perches: Perch[] = [];

  // --- 틈과 선반의 풀, 떨기나무, 소나무, 벽을 타는 덩굴 ---
  const green = w.green ?? (soil ? 0 : 0.5), nr = g.attributes.normal, P = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  if (green > 0) {
    const many = L * top * green, tries = Math.round(many * (low ? 1.6 : 3.2));
    for (let q = 0; q < tries; q++) {
      const i = 1 + Math.floor(r() * (nu - 1)), j = 1 + Math.floor(r() * (nv + 1)), k = i * R + j, n = new THREE.Vector3(nr.getX(k), nr.getY(k), nr.getZ(k)), f = j / nv, ledge = n.y > 0.42, s = w.from + (L * i) / nu, clump = 0.5 + 0.5 * Math.sin(s * 0.23 + f * 3 + seed), want = (ledge ? 0.9 : crack[k] > 0.3 ? 0.5 : 0.16 * green) * (0.35 + 0.9 * clump) * (0.4 + 0.8 * f) * (0.45 + green); if (r() > want) continue;
      const big = r(), kind: Perch['kind'] = (ledge || f > 0.55) && f > 0.3 && big < 0.05 + 0.05 * (1 - green) ? 'pine' : big < 0.3 + 0.2 * f ? 'shrub' : !ledge && big < 0.3 + 0.5 * green ? 'vine' : 'grass';
      perches.push({ p: P(k), n, kind, size: kind === 'pine' ? 2.6 + r() * 3.2 : kind === 'shrub' ? 0.8 + r() * 1.3 : kind === 'vine' ? 1.3 + r() * 1.3 : 0.35 + r() * 0.5, lit: (0.72 + r() * 0.36) * (1 - 0.28 * Math.max(0, green - 0.5) * (1 - f)) });
    }
    // 윗머리: 뒤의 숲과 이어지는 떨기나무와 소나무
    for (let s = w.from + 0.8; s < w.to; s += 1.5 / (0.5 + green)) { const i = Math.min(nu, Math.round(((s - w.from) / L) * nu)), k = i * R + nv + 1 + Math.floor(r() * 3), pine = r() < 0.5 - 0.28 * green; perches.push({ p: P(k), n: new THREE.Vector3(0, 1, 0), kind: pine ? 'pine' : 'shrub', size: pine ? 3.4 + r() * 3.6 : 1.1 + r() * 1.5, lit: 0.75 + r() * 0.3 }); }
  }

  // --- 윗머리의 낙석 막이 철망: 밝은 쇠기둥과 푸른 회색 그물 ---
  if (w.net) {
    const v: number[] = [], n: number[] = [], u: number[] = [], id: number[] = [], posts: THREE.BufferGeometry[] = [], gap = 2.6, m = Math.max(1, Math.round(L / gap)), head = (i: number) => P(i * R + nv + 1), T = w.net;
    for (let e = 0; e <= m; e++) { const p = head(Math.round((e / m) * nu)), q = new THREE.CylinderGeometry(0.035, 0.035, T + 0.5, 6); q.translate(p.x, p.y + T / 2 - 0.2, p.z); posts.push(q); }
    for (let i = 0; i <= nu; i++) { const p = head(i), s = (L * i) / nu; for (const y of [0, T]) { v.push(p.x, p.y + y, p.z); n.push(0, 1, 0); u.push(s / 0.32, y / 0.32); } if (i) { const a = i * 2 - 2; id.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(id); q.computeBoundingSphere();
    const a = new THREE.Mesh(own(q), netMaterial()), b = mk(merge(posts), postMaterial()); a.renderOrder = 4; a.matrixAutoUpdate = false; meshes.push(a, b);
  }

  // --- 바위 면에 붙은 낙석 그물: 튀어나온 돌에 걸려 팽팽한 가는 녹색 그물과 마름모로 건 쇠줄 ---
  if (w.drape && !soil) {
    const I = Array.from({ length: Math.floor(nu / 2) + 1 }, (_, i) => Math.min(nu, i * 2)), J = Array.from({ length: Math.floor(nv / 2) + 1 }, (_, j) => Math.min(nv, j * 2)), M = J.length, v: number[] = [], u: number[] = [], id: number[] = [], K = new THREE.Vector3();
    for (const i of I) for (const j of J) {
      let l = 1e9; for (let a = Math.max(0, i - 3); a <= Math.min(nu, i + 3); a++) for (let b = Math.max(0, j - 3); b <= Math.min(nv, j + 3); b++) l = Math.min(l, at[(a * R + b) * 3 + 2] + lean * (at[(i * R + j) * 3 + 1] - at[(a * R + b) * 3 + 1]));
      const s = w.from + (L * i) / nu, p = route.offset(s, side * (l - 0.08)); v.push(p.x - origin.x, pos[(i * R + j) * 3 + 1], p.z - origin.z); u.push(s / 0.36, at[(i * R + j) * 3 + 1] / 0.36);
    }
    for (let i = 1; i < I.length; i++) for (let j = 1; j < M; j++) { const a = (i - 1) * M + j - 1, b = a + M; if (side < 0) id.push(a, b, a + 1, b, b + 1, a + 1); else id.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(id); q.computeVertexNormals(); q.computeBoundingSphere(); const m = new THREE.Mesh(own(q), hungMaterial()); m.renderOrder = 4; m.matrixAutoUpdate = false; meshes.push(m);
    // 쇠줄: 4.5m 마다 엇갈려 거는 빗줄. 그물에서 3cm 밖에 폭 5cm 로 놓는다
    const nm = q.attributes.normal, cv: number[] = [], ci: number[] = [], step = Math.max(2, Math.round(4.5 / ((L / nu) * 2))), rise = Math.max(2, Math.round(4.5 / ((at[nv * 3 + 1] / nv) * 2 || st * 2)));
    const node = (i: number, j: number, up: number) => { const k = i * M + j; K.set(nm.getX(k), nm.getY(k), nm.getZ(k)); return [v[k * 3] + K.x * 0.03, v[k * 3 + 1] + K.y * 0.03 + up, v[k * 3 + 2] + K.z * 0.03]; };
    for (const d of [-1, 1]) for (let o = -M * 2; o < I.length + M * 2; o += step) for (let j = 0, was = -1; j < M; j++) { const i = Math.round(o + (d * j * step) / rise); if (i < 0 || i >= I.length) { was = -1; continue; } const e = cv.length / 3; cv.push(...node(i, j, -0.025), ...node(i, j, 0.025)); if (was >= 0) ci.push(was, e, was + 1, was + 1, e, e + 1); was = e; }
    if (ci.length) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3)); g2.setIndex(ci); g2.computeVertexNormals(); g2.computeBoundingSphere(); const r2 = new THREE.Mesh(own(g2), cableMaterial()); r2.matrixAutoUpdate = false; meshes.push(r2); }
  }

  // --- 밑의 콘크리트 막이벽: 앞으로 조금 기운 앞면, 세로 줄눈, 뒤의 콘크리트 바닥 ---
  if (w.wall) {
    const { lat, h } = w.wall, a = Math.abs(lat), sec: [number, number, number[]][] = [[a - 0.02, -0.4, [0.5, 0.48, 0.44]], [a, 0.05, [0.62, 0.6, 0.55]], [a + 0.03, 0.14, [0.8, 0.78, 0.72]], [a + 0.2, h, [0.86, 0.84, 0.78]], [a + 0.2, h, [0.5, 0.49, 0.46]], [a + 0.46, h, [0.52, 0.51, 0.48]], [a + 0.46, h - 0.12, [0.4, 0.38, 0.34]], [foot + 0.7, h - 0.05, [0.44, 0.38, 0.3]]], v: number[] = [], vc: number[] = [], id: number[] = [], K = sec.length; let n = 0;
    const ring = (s: number, shade: number, dl: number) => { const p0 = route.offset(s, lat), y = Math.max(route.offset(s, 0).y - 0.3, Math.min(route.offset(s, 0).y + 0.3, field.height(p0.x, p0.z))); for (const [l, dy, k] of sec) { const p = route.offset(s, side * (l + (dy > 0 && l <= a + 0.21 && dy <= h ? dl : 0))); v.push(p.x - origin.x, y + dy - origin.y, p.z - origin.z); vc.push(k[0] * shade, k[1] * shade, k[2] * shade); } n++; };
    // 줄눈은 1.0m 마다 좁고 어두운 홈
    for (let s = w.from; s < w.to - 0.02; s += 1) { const e = Math.min(w.to, s + 1), t = 0.95 + r() * 0.08; ring(s + 0.012, t, 0); ring(e - 0.012, t, 0); ring(e - 0.011, 0.45, 0.02); ring(e + 0.011, 0.45, 0.02); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < K - 1; j++) { const e = i * K + j, f = e + K; if (side < 0) id.push(e, f, e + 1, f, f + 1, e + 1); else id.push(e, e + 1, f, f, e + 1, f + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); q.setIndex(id); q.computeVertexNormals(); q.computeBoundingSphere(); meshes.push(mk(q, mat.wall));
  }
  if (!distant) return { meshes, perches };
  const every = (n: number) => [...Array.from({ length: Math.ceil(n / 3) }, (_, i) => i * 3), n], I = every(nu), J = every(R - 1), thin: number[] = [];
  for (let a = 1; a < I.length; a++) for (let b = 1; b < J.length; b++) { const p = I[a - 1] * R + J[b - 1], q = I[a] * R + J[b - 1], s = I[a - 1] * R + J[b], t = I[a] * R + J[b]; if (side < 0) thin.push(p, q, s, q, t, s); else thin.push(p, s, q, q, s, t); }
  const h = new THREE.BufferGeometry(); for (const k of ['position', 'color', 'uv', 'normal']) h.setAttribute(k, g.getAttribute(k)); h.setIndex(thin); h.boundingSphere = g.boundingSphere!.clone();
  const far = mk(soil ? h : faceted(h, at, tile), soil ? mat.soil : mat.rock); far.castShadow = false; far.visible = false; return { meshes, perches, far };
}

let hung: THREE.Material | null = null, cable: THREE.Material | null = null;
const cableMaterial = () => (cable ??= new THREE.MeshStandardMaterial({ color: '#a9b0a8', roughness: 0.7, metalness: 0, side: THREE.DoubleSide }));
/** 바위에 붙은 가는 녹색 그물. 바위가 비쳐 보이게 실을 가늘게 둔다 */
function hungMaterial() {
  if (hung) return hung; const S = 64, px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.min(...[x + y, x - y].map((q) => { const a = (((q * 4) / S) % 1 + 1) % 1; return Math.min(a, 1 - a); })); px.set([44, 116, 96, d < 0.067 ? 190 : 0], (y * S + x) * 4); }
  const map = new THREE.DataTexture(px, S, S); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  return (hung = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}
let net: THREE.Material | null = null, post: THREE.Material | null = null;
const postMaterial = () => (post ??= new THREE.MeshStandardMaterial({ color: '#c9ccc8', roughness: 0.6, metalness: 0.2 }));
/** 마름모 그물. 멀리서는 옅은 막으로 보인다 */
function netMaterial() {
  if (net) return net; const S = 64, px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.min(...[x + y, x - y].map((q) => { const a = (((q * 4) / S) % 1 + 1) % 1; return Math.min(a, 1 - a); })); px.set([88, 112, 104, d < 0.11 ? 235 : 0], (y * S + x) * 4); }
  const map = new THREE.DataTexture(px, S, S); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  return (net = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}
export const rockMaterial = () => materials().rock;
/** 땅에 박힌 모난 바위 셋. 폭 약 2m */
export function boulders(): THREE.BufferGeometry[] {
  return [3, 17, 29].map((seed) => {
    const g = own(new THREE.IcosahedronGeometry(1, 3)), r = rng(seed), p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), v = new THREE.Vector3();
    // 여러 면으로 잘라 모난 덩어리로 만든다
    const cuts = Array.from({ length: 11 }, () => { const a = r() * 6.283, y = r() * 1.5 - 0.6, k = Math.hypot(1, y); return { n: new THREE.Vector3(Math.cos(a) / k, y / k, Math.sin(a) / k), d: 0.58 + r() * 0.3, t: 0.85 + r() * 0.3 }; });
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); let t = 1; for (const c of cuts) { const e = v.dot(c.n) - c.d; if (e > 0) { v.addScaledVector(c.n, -e); t = c.t; } } p.setXYZ(i, v.x, v.y * 0.85, v.z * 0.8); const k = t * (0.7 + 0.3 * clamp(v.y + 0.6, 0, 1)); col.set([1.2 * k, 1.05 * k, 0.82 * k], i * 3); uv.set([(v.x + v.z * 0.5) / 2.2, (v.y + v.z * 0.4) / 2.2], i * 2); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  });
}
