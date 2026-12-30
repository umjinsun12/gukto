import * as THREE from 'three';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import type { WaysideDef } from '../sections/types';
import { merge } from './geo';
import { sharedNoise } from './weather';

/** 비닐하우스: 곧은 옆벽 위에 둥근 지붕을 얹은 터널. 비닐 너머로 반대편 활대와 바닥이 비친다.
 *  비치는 속은 화소마다 눈길이 닿는 안쪽 자리를 셈해 그리므로 겉면 한 겹만 그리고, 투명한 면을 겹쳐 그리지 않는다 */
export type VinylCover = /** 비치는 비닐 */ 'clear' | /** 검은 차광막을 덮은 것 */ 'black' | /** 초록 덮개를 덮은 것 */ 'green';
export interface VinylSpec {
  /** 나란히 세우는 동 수(기본 1). 길에서 먼 쪽으로 늘어난다 */ n?: number;
  /** 한 동의 폭(기본 6.4m) */ w?: number;
  /** 동 사이의 빈틈(기본 0.4m) */ gap?: number;
  /** 꼭대기 높이(기본 2.9m). 여러 개를 적으면 길 쪽 동부터 차례로 쓴다 */ h?: number | number[];
  /** 덮개. 여러 개를 적으면 길 쪽 동부터 차례로 쓴다 */ cover?: VinylCover | VinylCover[];
  /** 옆 비닐을 말아 올린 높이(기본 0.45m). 0 이면 땅까지 덮는다 */ roll?: number;
  /** 길과 직각으로 세울 때의 길이(m). lat 에서 바깥쪽으로 뻗고, 여러 동은 from 부터 길을 따라 늘어선다(to 는 쓰지 않는다) */ across?: number;
  /** 길과 나란하지 않은 한 동의 가운데 줄 [x, z]. 적으면 자리는 이 줄을 따르고 from, to, lat 은 어느 조각에 들지만 정한다 */ line?: [number, number][];
  /** 지붕 군데군데에 걸친 검은 환기 띠 */ vents?: boolean;
  /** 곧은 옆벽의 높이 ÷ 꼭대기 높이(기본 0.44, 새재 70번 오른쪽). 새재 9~11번처럼 둥글게 땅까지 내려오는 것은 0.24 */ wall?: number;
  /** 비닐의 푸른 기운 0~1(기본 0.2). 새재 9~11번은 0.8 */ blue?: number;
}
export type VinylRun = VinylSpec & { from: number; to: number; /** 길에서 가장 가까운 동의 가운데 */ lat: number; /** to 에서의 가운데 자리. 길과 비스듬히 선 동에 적는다(적지 않으면 lat) */ lat2?: number };
/** 한 동. at 은 가운데 줄이 지나는 자리들(x, z) */
export interface VinylHouse { at: [number, number][]; w: number; h: number; roll: number; cover: VinylCover; vents: boolean; wall: number; blue: number }
const WALL = 0.44;
const pick = <T>(v: T | T[] | undefined, i: number, d: T): T => (v === undefined ? d : Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);
type Def = Extract<WaysideDef, { kind: 'vinyl' }>;

/** 길을 따라 놓는 줄을 한 동씩으로 푼다. 휜 길에서는 터널도 함께 휜다 */
export function vinylAlong(field: TerrainField, r: VinylRun): VinylHouse[] {
  const from = Math.max(0, r.from), to = Math.min(field.route.length, r.to), w = r.w ?? 6.4, e = Math.sign(r.lat) || 1; if (r.across ? r.from < 0 || r.from > field.route.length : to - from < 4) return [];
  const look = (i: number) => ({ w, h: pick(r.h, i, 2.9), roll: r.roll ?? 0.45, cover: pick(r.cover, i, 'clear' as VinylCover), vents: !!r.vents, wall: r.wall ?? WALL, blue: r.blue ?? 0.2 });
  if (r.line) return [{ at: r.line, ...look(0) }];
  if (r.across) return Array.from({ length: r.n ?? 1 }, (_, i) => { const s = r.from + (i + 0.5) * w + i * (r.gap ?? 0.4), a = field.route.offset(s, r.lat), b = field.route.offset(s, r.lat + e * r.across!); return { at: [[a.x, a.z], [b.x, b.z]] as [number, number][], ...look(i) }; });
  return Array.from({ length: r.n ?? 1 }, (_, i) => { const lat = r.lat + e * i * (w + (r.gap ?? 0.4)), m = Math.max(1, Math.round((to - from) / 15)); return { at: Array.from({ length: m + 1 }, (_, k): [number, number] => { const p = field.route.offset(from + ((to - from) * k) / m, lat + ((r.lat2 ?? r.lat) - r.lat) * (k / m)); return [p.x, p.z]; }), ...look(i) }; });
}
/** 지도의 비닐하우스 윤곽(x, z 가 번갈아 든 줄)을 가장 긴 변과 나란한 약 6.5m 폭의 동으로 나눈다 */
export function vinylIn(p: number[], spec: VinylSpec = {}): VinylHouse[] {
  const n = p.length / 2, X = (i: number) => p[(i % n) * 2], Z = (i: number) => p[(i % n) * 2 + 1], out: VinylHouse[] = []; let best = 0, ux = 1, uz = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const dx = X(i + 1) - X(i), dz = Z(i + 1) - Z(i), l = Math.hypot(dx, dz); cx += X(i) / n; cz += Z(i) / n; if (l > best) { best = l; ux = dx / l; uz = dz / l; } }
  const at = Array.from({ length: n }, (_, i) => [(X(i) - cx) * ux + (Z(i) - cz) * uz, (Z(i) - cz) * ux - (X(i) - cx) * uz]), v0 = Math.min(...at.map((q) => q[1])), v1 = Math.max(...at.map((q) => q[1])), k = Math.max(1, Math.round((v1 - v0) / 6.5)), w = (v1 - v0) / k;
  for (let i = 0; i < k; i++) {
    const v = v0 + (i + 0.5) * w, cut: number[] = []; at.forEach((a, j) => { const b = at[(j + 1) % n]; if (a[1] > v !== b[1] > v) cut.push(a[0] + ((v - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }); cut.sort((a, b) => a - b);
    for (let j = 0; j + 1 < cut.length; j += 2) { const [a, b] = [cut[j] + 0.4, cut[j + 1] - 0.4]; if (b - a < 4) continue; const m = Math.max(1, Math.round((b - a) / 30)); out.push({ at: Array.from({ length: m + 1 }, (_, q): [number, number] => { const u = a + ((b - a) * q) / m; return [cx + ux * u - uz * v, cz + uz * u + ux * v]; }), w: w * 0.94, h: pick(spec.h, i, Math.min(2.9, w * 0.5)), roll: spec.roll ?? 0.45, cover: pick(spec.cover, i, 'clear'), vents: spec.vents ?? b - a > 30, wall: spec.wall ?? WALL, blue: spec.blue ?? 0.2 }); }
  }
  return out;
}

/** 이 조각에 세울 비닐하우스를 모으고, 덮인 자리를 알려 준다(나무와 풀을 심지 않게) */
export async function vinyls(pace: Pace, field: TerrainField, more: VinylHouse[] = []) {
  const list = [...(field.data.def.wayside ?? []).filter((w): w is Def => w.kind === 'vinyl').flatMap((w) => vinylAlong(field, w)), ...more], set = new Set<number>(), C = 1.25, key = (x: number, z: number) => (Math.floor(x / C) + 40000) * 80000 + Math.floor(z / C) + 40000;
  for (const h of list) for (let i = 1; i < h.at.length; i++) { if (pace.due) await pace.rest(); const [a, b] = [h.at[i - 1], h.at[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let u = 0; u <= L; u += 0.8) for (let v = -h.w / 2 - 0.2; v <= h.w / 2 + 0.2; v += 0.8) set.add(key(a[0] + ux * u - uz * v, a[1] + uz * u + ux * v)); }
  return { list, covers: (x: number, z: number) => set.size > 0 && set.has(key(x, z)) };
}

const COVERS: VinylCover[] = ['clear', 'black', 'green'];

export async function buildVinyl(pace: Pace, field: TerrainField, list: VinylHouse[]) {
  const group = new THREE.Group(); if (!list.length) return group;
  const { route } = field, near: { x: number; z: number }[] = []; for (let s = 0; s <= route.length; s += 25) near.push(route.at(s));
  const cells = new Map<string, THREE.BufferGeometry[]>(), put = (k: string, g: THREE.BufferGeometry) => { const c = cells.get(k); if (c) c.push(g); else cells.set(k, [g]); };
  for (const [hi, q] of list.entries()) {
    if (pace.due) await pace.rest();
    // 카메라는 길 위에만 있으므로 길에서 떨어진 만큼 처음부터 성기게 만든다
    let d = 1e9; for (const p of near) for (const c of q.at) d = Math.min(d, Math.hypot(p.x - c[0], p.z - c[1])); d -= q.w / 2;
    for (let i = 1; i < q.at.length; i++) { const [a, b] = [q.at[i - 1], q.at[i]], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1; for (const p of near) { const t = THREE.MathUtils.clamp(((p.x - a[0]) * (b[0] - a[0]) + (p.z - a[1]) * (b[1] - a[1])) / l2, 0, 1); d = Math.min(d, Math.hypot(a[0] + (b[0] - a[0]) * t - p.x, a[1] + (b[1] - a[1]) * t - p.z) - q.w / 2); } }
    const W = q.w / 2, hw = q.h * q.wall, arch = d < 45 ? 16 : d < 160 ? 10 : d < 600 ? 6 : 4, prof: [number, number][] = [[-W, -0.5], ...Array.from({ length: arch + 1 }, (_, i): [number, number] => { const t = (Math.PI * i) / arch; return [-Math.cos(t) * W, hw + Math.sin(t) * (q.h - hw)]; }), [W, -0.5]], P = prof.length;
    const m = q.at.length, dir = (i: number) => { const a = q.at[Math.max(0, i - 1)], b = q.at[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const len = [0]; for (let i = 1; i < m; i++) len.push(len[i - 1] + Math.hypot(q.at[i][0] - q.at[i - 1][0], q.at[i][1] - q.at[i - 1][1])); const L = len[m - 1], seed = (Math.abs(Math.sin(q.at[0][0] * 12.9898 + q.at[0][1] * 78.233) * 43758.5453) + hi * 0.618) % 1, gy = q.at.map(([x, z]) => field.height(x, z));
    const pos: number[] = [], nor: number[] = [], vp: number[] = [], va: number[] = [], vs: number[] = [], vx: number[] = [], idx: number[] = [];
    const add = (i: number, [o, h]: [number, number], n: [number, number, number]) => { const [ux, uz] = dir(i); pos.push(q.at[i][0] - uz * o, gy[i] + h, q.at[i][1] + ux * o); nor.push(-uz * n[0] + ux * n[2], n[1], ux * n[0] + uz * n[2]); vp.push(o, h, len[i], L); va.push(ux, uz, W); vs.push(q.h, q.roll, COVERS.indexOf(q.cover) + (q.vents ? 0.5 : 0), seed); vx.push(q.wall, q.blue); return pos.length / 3 - 1; };
    for (let i = 0; i < m; i++) for (let j = 0; j < P; j++) { const [o, h] = prof[j], nx = h <= hw ? Math.sign(o) : o / W ** 2, ny = h <= hw ? 0 : (h - hw) / (q.h - hw) ** 2, l = Math.hypot(nx, ny) || 1; add(i, prof[j], [nx / l, ny / l, 0]); }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < P - 1; j++) { const a = i * P + j, b = a + 1, c = a + P, e = c + 1; idx.push(a, b, c, b, e, c); }
    for (const [i, s] of [[0, -1], [m - 1, 1]] as const) { const ids = prof.map((p) => add(i, p, [0, 0, s])); for (let j = 1; j < P - 1; j++) if (s < 0) idx.push(ids[0], ids[j + 1], ids[j]); else idx.push(ids[0], ids[j], ids[j + 1]); }
    const g = new THREE.BufferGeometry(), set = (k: string, v: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); set('position', pos, 3); set('normal', nor, 3); set('vp', vp, 4); set('va', va, 3); set('vs', vs, 4); set('vx', vx, 2); g.setIndex(idx);
    const cell = d < 160 ? 240 : 700, key = `${cell}|${Math.floor(q.at[0][0] / cell)}|${Math.floor(q.at[0][1] / cell)}`; put(`film|${key}`, g.toNonIndexed());
    if (d < 45) put(`pipe|${key}`, frame(q, prof, gy, dir, d < 25 ? 6 : 4));
  }
  const mats: Record<string, THREE.Material> = { film: filmMaterial(), pipe: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }) };
  for (const [k, l] of cells) { const kind = k.split('|')[0], o = new THREE.Mesh(merge(l), mats[kind]); o.castShadow = kind === 'film'; o.receiveShadow = kind === 'pipe'; group.add(o); }
  return group;
}

/** 가까운 동에만 붙는 것: 말아 올린 비닐 뭉치, 옆 파이프, 앞면의 기둥과 문틀 */
function frame(q: VinylHouse, prof: [number, number][], gy: number[], dir: (i: number) => number[], K: number) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color(), W = q.w / 2, hw = q.h * q.wall, m = q.at.length;
  const world = (i: number, o: number, h: number, out: number) => { const [ux, uz] = dir(i); return new THREE.Vector3(q.at[i][0] - uz * o + ux * out, gy[i] + h, q.at[i][1] + ux * o + uz * out); };
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: string) => { const t = b.clone().sub(a).normalize(), s = new THREE.Vector3(0, 1, 0); if (Math.abs(t.y) > 0.9) s.set(1, 0, 0); s.cross(t).normalize(); const v = t.clone().cross(s); c.set(color); const ring = (p: THREE.Vector3, k: number) => { const f = (Math.PI * 2 * k) / K, n = s.clone().multiplyScalar(Math.cos(f)).addScaledVector(v, Math.sin(f)); return [p.clone().addScaledVector(n, r), n] as const; }; for (let k = 0; k < K; k++) { const [A, na] = ring(a, k), [B, nb] = ring(a, k + 1), [C] = ring(b, k), [D] = ring(b, k + 1); for (const [p, n] of [[A, na], [B, nb], [C, na], [B, nb], [D, nb], [C, na]] as const) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } } };
  for (const e of [-1, 1]) for (let i = 0; i < m - 1; i++) { if (q.roll > 0.05) bar(world(i, e * (W + 0.03), q.roll, 0), world(i + 1, e * (W + 0.03), q.roll, 0), 0.055, q.cover === 'black' ? '#1d1e20' : q.cover === 'green' ? '#2c4a38' : '#b9c0c0'); bar(world(i, e * (W + 0.02), hw + 0.06, 0), world(i + 1, e * (W + 0.02), hw + 0.06, 0), 0.022, '#7d8487'); }
  for (const [i, s] of [[0, -1], [m - 1, 1]] as const) {
    const z = s * 0.03, door = 1.05; for (const o of [-W, W]) bar(world(i, o, -0.4, z), world(i, o, hw, z), 0.035, '#a7adae'); for (const o of [-door, door]) bar(world(i, o, -0.4, z), world(i, o, 2.08, z), 0.032, '#a7adae');
    bar(world(i, -Math.min(W, 2.4), 2.1, s * 0.07), world(i, Math.min(W, 2.4), 2.1, s * 0.07), 0.04, '#8f9698');
    const arc = prof.slice(1, -1); for (let j = 0; j < arc.length - 1; j++) bar(world(i, arc[j][0], arc[j][1], z), world(i, arc[j + 1][0], arc[j + 1][1], z), 0.03, '#a7adae');
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

function filmMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }); m.customProgramCacheKey = () => 'vinyl-film';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNz = { value: sharedNoise() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vp; attribute vec3 va; attribute vec4 vs; attribute vec2 vx; varying vec2 vX; varying vec4 vP; varying vec3 vA; varying vec4 vS; varying vec3 vWp; varying vec3 vNw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = vp; vA = va; vS = vs; vX = vx; vWp = (modelMatrix * vec4(position, 1.0)).xyz; vNw = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */ `#include <common>
      varying vec4 vP; varying vec3 vA; varying vec4 vS; varying vec2 vX; varying vec3 vWp; varying vec3 vNw; uniform sampler2D uNz; float gThrough = 0.0, gHoop = 0.0, gRough = 0.0;
      const float GAP = 0.8;
      /* 간격 gap 마다 있는 폭 w 의 줄. 멀어서 화소보다 가늘어지면 고른 흐림이 된다 */
      float stripe(float u, float gap, float w, float px) { float f = max(px, w * 0.35), a = abs(fract(u / gap + 0.5) - 0.5) * gap; return mix(smoothstep(w * 0.5 + f, w * 0.5 - f * 0.4, a) * min(1.0, w / f + 0.15), w / gap, smoothstep(gap * 0.22, gap * 0.6, px)); }
      float band(float x, float c, float w, float px) { float f = max(px, w * 0.3); return smoothstep(w * 0.5 + f, w * 0.5 - f * 0.4, abs(x - c)) * min(1.0, w / f); }`)
      .replace('#include <map_fragment>', /* glsl */ `
      { vec2 ax = normalize(vA.xy); vec3 V = normalize(vWp - cameraPosition), d = vec3(dot(V.xz, vec2(-ax.y, ax.x)), V.y, dot(V.xz, ax)); float W = vA.z, H = vS.x, hw = H * vX.x, L = vP.w, seed = vS.w; vec3 p = vP.xyz;
        d += step(abs(d), vec3(1e-4)) * 1e-4;
        float cover = floor(vS.z + 0.01), vents = step(0.25, fract(vS.z + 0.01)), face = smoothstep(0.6, 0.8, abs(dot(vNw.xz, ax))), pu = fwidth(p.z), po = fwidth(p.x), ph = fwidth(p.y), away = distance(vWp, cameraPosition);
        vec3 n1 = texture2D(uNz, vec2(p.z * 0.11 + seed, (p.x + p.y) * 0.17)).rgb, n2 = texture2D(uNz, vec2(p.z * 0.013 + seed * 3.0, p.x * 0.05)).rgb;
        /* 눈길이 안쪽에서 닿는 자리: 바닥, 옆벽, 둥근 지붕, 끝면 가운데 가장 가까운 곳 */
        float tf = d.y < 0.0 ? (p.y + 0.02) / -d.y : 1e3, ts = (sign(d.x) * W - p.x) / d.x, te = ((d.z > 0.0 ? L : 0.0) - p.z) / d.z;
        if (p.y + d.y * ts > hw) { vec2 q = vec2(p.x / W, (p.y - hw) / (H - hw)), e = vec2(d.x / W, d.y / (H - hw)); float a = dot(e, e), b = dot(q, e), c = dot(q, q) - 1.0; ts = (-b + sqrt(max(b * b - a * c, 0.0))) / a; }
        float t = max(min(tf, min(ts, te)), 0.0); vec3 h = p + d * t; float blur = pu + t * 0.012 + 0.012;
        float rows = smoothstep(0.2, 0.42, abs(fract(h.x / 1.3 + 0.5) - 0.5)); vec3 plant = mix(vec3(0.085, 0.066, 0.048), seed < 0.62 ? vec3(0.055, 0.115, 0.030) : vec3(0.11, 0.095, 0.07), rows * smoothstep(0.25, 0.55, n2.g + 0.12)) * 0.5;
        vec3 far_ = mix(mix(vec3(0.27, 0.31, 0.36), vec3(0.13, 0.27, 0.43), vX.y), vec3(0.055, 0.062, 0.07), stripe(h.z, GAP, 0.05, blur) * 0.85); far_ = mix(far_, vec3(0.07, 0.08, 0.06), 1.0 - smoothstep(vS.y - 0.05, vS.y + 0.05, h.y)); far_ = mix(far_, vec3(0.24), band(h.y, hw, 0.05, blur) * 0.7);
        if (cover > 0.5) far_ *= mix(0.22, 1.0, 1.0 - smoothstep(0.5, 0.7, h.y));
        vec3 inside = tf < min(ts, te) ? mix(plant, vec3(0.24, 0.25, 0.24), 0.16) : te < ts ? vec3(0.21, 0.25, 0.30) : far_; inside *= mix(0.72, 1.0, smoothstep(0.0, 1.6, h.y)); if (cover > 0.5) inside *= 0.55;
        /* 비닐: 비스듬히 볼수록, 물기가 맺힌 데일수록 뿌옇다 */
        float cs = abs(dot(normalize(vNw), V)), see = mix(0.12, 0.62, smoothstep(0.05, 0.9, cs)) * (0.72 + 0.56 * n1.g) * mix(0.8, 1.15, fract(seed * 7.0)) * (1.0 - 0.35 * face);
        vec3 film = mix(vec3(0.265, 0.305, 0.36), vec3(0.115, 0.270, 0.460), vX.y) * (0.88 + 0.24 * n2.r); film = mix(film, film * vec3(0.80, 0.77, 0.70), smoothstep(0.55, 0.0, p.y) * 0.6 + smoothstep(0.62, 0.8, n2.b) * 0.35);
        /* 끝면: 가운데의 미닫이문. 절반은 열려 속이 보인다 */
        float door = face * step(abs(p.x), 1.05) * step(p.y, 2.08), ajar = door * step(0.45, seed) * smoothstep(-0.35 - po, -0.35 + po, p.x), open_ = (1.0 - face) * (1.0 - smoothstep(vS.y - ph, vS.y + ph, p.y)) * step(0.05, vS.y);
        see = mix(see, 1.0, max(open_, ajar)); vec3 c_ = mix(film, inside, clamp(see, 0.0, 1.0));
        /* 앞쪽 활대와 가로 파이프 */
        gHoop = (1.0 - face) * (1.0 - smoothstep(0.25, 0.7, pu / GAP)); float hoop = (1.0 - face) * stripe(p.z, GAP, 0.036, pu), pipe = (1.0 - face) * (band(p.y, hw + 0.06, 0.05, ph) + band(p.y, H * 0.72, 0.03, ph) * 0.45 + band(p.x, 0.0, 0.035, po) * step(hw, p.y) * 0.45);
        float bars = face * max(max(stripe(p.x - 0.35, 1.4, 0.04, po) * (1.0 - ajar), band(p.y, 1.05, 0.04, ph) * (1.0 - ajar)), max(band(p.y, 2.1, 0.06, ph), band(abs(p.x), 1.05, 0.05, po) * step(p.y, 2.1)));
        c_ = mix(c_, vec3(0.075, 0.085, 0.10), clamp(max(max(hoop * 0.8, pipe * 0.8), bars * 0.8), 0.0, 1.0)); gThrough = (1.0 - see) * 0.8; gRough = max(open_, ajar) * 0.6;
        /* 덮개와 환기 띠 */
        if (cover > 0.5) { float hem = 0.22 + 0.10 * (n1.r - 0.5), k = smoothstep(hem - ph, hem + ph, p.y) * (1.0 - face); vec3 net = cover < 1.5 ? vec3(0.030, 0.031, 0.034) : vec3(0.040, 0.115, 0.062); net *= (0.72 + 0.6 * n1.g) * (1.0 + 0.25 * smoothstep(0.6, 0.8, n2.r)); net = mix(net, net * 0.6 + 0.02, stripe(p.z, 3.2, 0.03, pu) * 0.7); c_ = mix(c_, net, k); gThrough *= 1.0 - k; gRough = mix(gRough, 0.55, k); }
        else if (vents > 0.5) { float k = floor(p.z / 31.0), r = fract(sin(k * 12.9898 + seed * 78.233) * 43758.5453), c = (k + 0.2 + 0.6 * fract(r * 7.0)) * 31.0, s = band(p.z + 0.12 * sin(p.x * 2.0), c, 0.48, pu) * step(r, 0.5) * step(hw * 0.95, p.y) * step(-0.4, p.x * (fract(r * 13.0) < 0.5 ? 1.0 : -1.0)) * (1.0 - face); c_ = mix(c_, vec3(0.03, 0.035, 0.045), s); gThrough *= 1.0 - s; gRough = max(gRough, s * 0.5); }
        diffuseColor.rgb = c_; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1.0, roughness + gRough + 0.12 * smoothstep(80.0, 400.0, distance(vWp, cameraPosition)));')
      // 활대 사이로 비닐이 살짝 처진 결
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 a_ = normalize((viewMatrix * vec4(vA.x, 0.0, vA.y, 0.0)).xyz); float w_ = texture2D(uNz, vec2(vP.z * 0.23, vP.y * 0.31 + vS.w)).g - 0.5; normal = normalize(normal + a_ * (sin(vP.z / GAP * 6.2832) * 0.16 + w_ * 0.13) * gHoop); }')
      // 해를 등진 면도 비닐을 지난 볕으로 환하다
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n{ float back_ = 1.0 - max(dot(normal, directLight.direction), 0.0); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * back_ * 0.5 * gThrough * 0.3183; }');
  };
  return m;
}
