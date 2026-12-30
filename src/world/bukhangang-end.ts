import * as THREE from 'three';
import { clamp, lerp, rng, smoothstep } from '../core/math';
import type { Route } from '../core/route';
import { JOIN, LANE_FENCE, LANE_POLES, PLAZA, TAIL_PATH, TURFSTONE } from '../sections/bukhangang.end';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, merge, T } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

type Pt = [number, number];
/** 신매대교 인증센터에서 노선이 끝난 뒤의 길과 쉼터(자료는 sections/bukhangang.end.ts). 이 조각에서만 만든다 */
export const atEnd = (route: Route) => { const e = route.at(route.length); return Math.hypot(e.x - TAIL_PATH[0][0], e.z - TAIL_PATH[0][1]) < 6; };
const RUN = TAIL_PATH.reduce<number[]>((o, p, i) => [...o, i ? o[i - 1] + Math.hypot(p[0] - TAIL_PATH[i - 1][0], p[1] - TAIL_PATH[i - 1][1]) : 0], []), LONG = RUN[RUN.length - 1];
/** 길 면의 높이: 노선 끝의 높이에서 둑을 따라 조금 오르내린다(땅 자료와 다리 밑 틈에 맞춘 어림) */
const rise = (d: number) => 0.45 * smoothstep(20, 110, d) - 0.45 * smoothstep(130, 200, d);
/** 끝난 자리에서 앞으로 d(m), 오른쪽으로 l(m) */
function tail(d: number, l: number) { let i = 1; while (i < RUN.length - 1 && RUN[i] < d) i++; const a = TAIL_PATH[i - 1], b = TAIL_PATH[i], L = RUN[i] - RUN[i - 1], t = (d - RUN[i - 1]) / L, u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L; return { x: lerp(a[0], b[0], t) - v * l, z: lerp(a[1], b[1], t) + u * l, u, v }; }

/** 길과 쉼터가 놓일 땅을 길 높이로 고르고, 오른쪽은 물가까지 완만한 비탈로 둔다 */
export function endGround(route: Route): ((x: number, z: number, y: number) => number) | null {
  if (!atEnd(route)) return null; const top = route.at(route.length).y;
  return (x, z, y) => {
    if (z > -42429 || z < -42720 || x < 35470 || x > 35660) return y; let best = 1e9, side = 0, d = 0;
    for (let i = 1; i < TAIL_PATH.length; i++) { const [a, b] = TAIL_PATH[i - 1], L = RUN[i] - RUN[i - 1], u = (TAIL_PATH[i][0] - a) / L, v = (TAIL_PATH[i][1] - b) / L, t = clamp((x - a) * u + (z - b) * v, 0, L), e = Math.hypot(x - a - u * t, z - b - v * t); if (e < best) { best = e; side = (z - b) * u - (x - a) * v; d = RUN[i - 1] + t; } }
    const k = smoothstep(-42429, -42436, z) * smoothstep(-42720, -42690, z), Y = top + rise(d) - 0.14; if (side > 0) { const far = lerp(Y, top - 2.6, smoothstep(2.9, 27, best)); return lerp(y, lerp(far, y, smoothstep(27, 34, best)), k); }
    return lerp(y, lerp(Y, y, smoothstep(d < 100 ? 24 : 5, d < 100 ? 52 : 20, best)), k);
  };
}

const pic = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number) => canvasTexture(w, h, (g) => draw(g, rng(seed)), true);
export function buildEnd(route: Route, { bar, mesh }: SpotKit, ground: (x: number, z: number) => number, paved: { m: THREE.Material; dress: (g: THREE.BufferGeometry) => THREE.BufferGeometry } | null) {
  if (!atEnd(route)) return; const end = route.at(route.length), top = end.y, S = 71360;
  const y = (d: number) => top + rise(d), at = (d: number, l: number, h: number) => { const p = tail(d, l); return new THREE.Vector3(p.x, y(d) + h, p.z); };
  const floor = (o: THREE.Mesh) => { o.userData.floor = true; };
  const decal = (order: number, o: THREE.MeshStandardMaterialParameters) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3 - order, polygonOffsetUnits: -6 - order * 4, ...o }), 0.9);
  // ---- 길: 두 줄 자전거길이 끝난 자리에서 그대로 이어져 신매강변길과 합치고 신매대교 밑으로 간다 ----
  const L0 = (d: number) => lerp(-1.5, -2.7, smoothstep(JOIN[0], JOIN[1], d)), R0 = (d: number) => lerp(1.5, 2, smoothstep(JOIN[0], JOIN[1], d));
  const strip = (from: number, to: number, l: (d: number) => number, r: (d: number) => number, h: number, m: THREE.Material, dress?: (g: THREE.BufferGeometry) => THREE.BufferGeometry) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = Math.ceil((to - from) / 2); for (let i = 0; i <= n; i++) { const d = lerp(from, to, i / n); for (const q of [l(d), (l(d) + r(d)) / 2, r(d)]) { const p = at(d, q, h); pos.push(p.x, p.y, p.z); uv.push(p.x, p.z); } if (i) for (const c of [0, 1]) { const a = i * 3 - 3 + c, b = a + 1; idx.push(a, b, a + 3, b, b + 3, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); floor(mesh(dress ? dress(g) : g, m));
  };
  strip(-0.1, LONG, L0, R0, 0, paved?.m ?? decal(0, { color: '#6f7070' }), paved?.dress);
  const ink = (c: string) => decal(3, { color: c }), sky = ink('#8fb6cf'), yellow = ink('#c9a23c'), white = ink('#c9cac6'), line = (from: number, to: number, l: (d: number) => number, w: number, m: THREE.Material) => strip(from, to, (d) => l(d) - w / 2, (d) => l(d) + w / 2, 0.012, m);
  line(0, JOIN[0], () => -1.35, 0.12, sky); line(0, LONG, (d) => R0(d) - 0.15, 0.12, sky); line(0, LONG, (d) => 0.55 * smoothstep(JOIN[0], JOIN[1], d), 0.13, yellow); line(JOIN[1], LONG, () => -0.9, 0.12, white); line(JOIN[1], LONG, () => -2.5, 0.12, white);
  // ---- 오른쪽 파란 난간: 노선의 것(71362m 까지)에 이어 다리까지 ----
  const G = 0.45; for (let d = -2; d < LONG - 2; d += 2) {
    const l = R0(d) + G, m = R0(d + 2) + G, p = (q: number, h: number, o = 0) => (q < 0 ? new THREE.Vector3(end.x + end.tx * q - end.tz * (l + o), top + h, end.z + end.tz * q + end.tx * (l + o)) : at(q, (q === d ? l : m) + o, h));
    bar(S, 'post', 'tube', p(d, -0.35), p(d, 1.19), 0.115); bar(S, 'yellow', 'tube', p(d, 1.01), p(d, 1.09), 0.121); bar(S, 'curb', 'bar', p(d, -0.14, -0.04), p(d + 2, -0.14, -0.04), 0.34, 0.24); bar(S, 'hand', 'tube', p(d, 1.22), p(d + 2, 1.22), 0.095); for (const h of [0.36, 0.84]) bar(S, 'sky', 'beam', p(d, h, -0.085), p(d + 2, h, -0.085), 0.06, 0.16);
  }
  // ---- 쉼터 바닥 ----
  const slab = (q: Pt[], h: number, m: THREE.Material, k: number, turn = 0) => {
    const v = q.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = [], uv: number[] = [], c = Math.cos(turn), s = Math.sin(turn); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [A, B, C] = t.map((i) => v[i]), cw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0; for (const p of cw ? [A, C, B] : [A, B, C]) { pos.push(p.x, top + h, p.y); uv.push((p.x * c - p.y * s) / k, (p.x * s + p.y * c) / k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); floor(mesh(g, m));
  };
  // 잔디 블록: 옅은 콘크리트 격자 사이로 풀이 난다
  slab(TURFSTONE, 0.0, decal(1, { map: pic(512, 512, (g, r) => { g.fillStyle = '#8f8a7c'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2 === 0) { g.fillStyle = `rgb(${74 + r() * 26},${92 + r() * 26},${40 + r() * 16})`; g.beginPath(); g.roundRect(i * 64 + 9, j * 64 + 15, 46, 34, 9); g.fill(); } for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,34,26,${r() * 0.16})` : `rgba(240,232,214,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } }, 244) }), 2.4, 0.15);
  // 짙은 회갈색 나무 데크
  slab(PLAZA, 0.05, decal(2, { map: pic(512, 512, (g, r) => { for (let i = 0; i < 16; i++) { const k = 78 + r() * 26; g.fillStyle = `rgb(${k + 6},${k - 1},${k - 9})`; g.fillRect(i * 32, 0, 32, 512); for (let n = 0; n < 26; n++) { g.fillStyle = `rgba(${r() < 0.6 ? '30,24,20' : '190,176,160'},${0.05 + r() * 0.1})`; g.fillRect(i * 32 + 2 + r() * 28, r() * 512, 1, 40 + r() * 200); } g.fillStyle = '#26211e'; g.fillRect(i * 32, 0, 3, 512); } }, 245) }), 2.3, 0.15);
  const list: THREE.BufferGeometry[] = [], put = (x: number, z: number, ry: number, q: THREE.BufferGeometry[], h = top) => { const m = T(x, h, z, ry); for (const g of q) list.push(g.applyMatrix4(m)); }, ry = Math.PI - 0.149; // 지역 +z 가 길의 앞쪽, +x 가 왼쪽
  PLAZA.forEach((a, i) => { const b = PLAZA[(i + 1) % PLAZA.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); list.push(box(0.07, 0.2, L + 0.06, '#4a413a', T((a[0] + b[0]) / 2, top - 0.045, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])))); });
  // 정자: 네모 기둥 넷, 두 겹 들보, 얇은 평지붕, 안을 두른 널 의자
  { const W = '#574c41', D = '#463d35', q: THREE.BufferGeometry[] = []; for (const x of [-1.35, 1.35]) for (const z of [-1.4, 1.4]) q.push(box(0.17, 2.6, 0.17, W, T(x, 1.3, z)));
    for (const x of [-1.35, 1.35]) q.push(box(0.1, 0.24, 3.9, '#6a5a48', T(x, 2.48, 0))); for (const z of [-1.75, -0.6, 0.6, 1.75]) q.push(box(3.5, 0.18, 0.09, '#6a5a48', T(0, 2.68, z))); q.push(box(3.7, 0.12, 4.3, D, T(0, 2.84, 0)), box(3.5, 0.05, 4.1, '#6a625a', T(0, 2.92, 0)));
    const bench = (x: number, z: number, w: number, l: number) => { for (let k = 0; k < 5; k++) q.push(box(w - 0.02, 0.07, l - 0.02, k % 2 ? '#62574b' : '#6d6154', T(x, 0.05 + k * 0.085, z))); q.push(box(w - 0.08, 0.4, l - 0.08, '#3a332d', T(x, 0.2, z))); };
    bench(0, -1.75, 3.5, 0.5); bench(0.2, 1.75, 2.9, 0.5); bench(1.55, 0, 0.5, 3); bench(-1.55, -1.25, 0.46, 0.6); bench(-1.45, 1.45, 0.46, 0.5); put(35578.3, -42452.9, ry, q); }
  // 자전거 거치대: 흰 관을 굽힌 낮은 고리 열
  for (let i = 0; i < 9; i++) { const t = i / 8, q: THREE.BufferGeometry[] = []; for (const [x, h] of [[-0.3, 0.52], [0.28, 0.36]]) { for (const z of [-0.12, 0.12]) q.push(cyl(0.022, 0.022, h, 7, '#c3c6c4', T(x, h / 2, z))); q.push(cyl(0.022, 0.022, 0.28, 7, '#c3c6c4', T(x, h, 0, 0, Math.PI / 2))); } q.push(...[-0.12, 0.12].map((z) => cyl(0.02, 0.02, 0.9, 7, '#c3c6c4', T(0, 0.03, z, 0, 0, Math.PI / 2)))); put(lerp(35581, 35578.7, t), lerp(-42435.4, -42444.6, t), ry, q, top + 0.05); }
  // 짙은 초록 판, 회색 안내판, 공기 주입기 기둥
  put(35577.9, -42433.8, ry + 0.35, [box(0.14, 1.95, 2.2, '#2f3a31', T(0, 1.05, 0)), ...[-1, 1].map((e) => box(0.1, 2.1, 0.1, '#252d27', T(0, 1.02, e * 1.12)))]);
  put(35583.9, -42431.4, ry, [box(0.07, 1.3, 1.45, '#8d979c', T(0, 1, 0)), box(0.03, 1.12, 1.27, '#a9b3b6', T(-0.04, 1, 0)), ...[-0.66, 0.66].map((z) => box(0.08, 1.66, 0.08, '#6e777b', T(0, 0.83, z)))]);
  put(35583, -42436.1, ry, [box(0.32, 1.7, 0.22, '#c4ccca', T(0, 0.85, 0)), box(0.34, 0.5, 0.24, '#3d8f8c', T(0, 1.05, 0)), cyl(0.03, 0.03, 0.5, 8, '#c4ccca', T(0, 1.9, 0)), cyl(0.2, 0.2, 0.05, 18, '#3d8f8c', T(0, 2.2, 0, 0, Math.PI / 2))]);
  // 흰 운동 기구 넷과 데크 뒤의 하나
  for (const [x, z, k] of [[35576.4, -42459, 0], [35575.5, -42464.1, 1], [35574.4, -42470.7, 0], [35572.9, -42478.9, 1], [35574.6, -42454.6, 1]] as const) put(x, z, ry - Math.PI / 2 + k * 0.4, [cyl(0.07, 0.07, 1.75, 10, '#ced2d0', T(0, 0.87, 0)), box(0.34, 0.5, 0.12, '#dfe2df', T(0, 1.62, 0)), box(0.42, 0.07, 0.36, '#55606a', T(0, 0.62, 0.42)), ...[-1, 1].flatMap((e) => [cyl(0.03, 0.03, 1.1, 8, '#ced2d0', T(e * 0.42, 1.05, 0.1, 0, 0, e * 0.25)), cyl(0.026, 0.026, 0.5, 8, '#ced2d0', T(e * 0.3, 1.5, 0.2, 0, Math.PI / 2)), cyl(0.03, 0.03, 0.8, 8, '#ced2d0', T(e * 0.25, 0.3, 0.3, 0, 0.9))]), cyl(0.26, 0.28, 0.06, 16, '#a9aca8', T(0, 0.03, 0))], ground(x, z));
  // ---- 신매강변길가의 흰 그물 울타리와 전봇대 ----
  { const net = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide, transparent: true, alphaTest: 0.04, map: pic(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#cfd2cf'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32, 256); g.stroke(); } g.lineWidth = 7; for (let j = 0; j < 2; j++) { g.beginPath(); g.moveTo(0, j * 128 + 64); g.lineTo(256, j * 128 + 64); g.stroke(); } }, 1) }), pos: number[] = [], uv: number[] = []; let run = 0;
    for (let i = 1; i < LANE_FENCE.length; i++) { const [a, b] = [LANE_FENCE[i - 1], LANE_FENCE[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.5); for (let k = 0; k < n; k++) { const p = [k / n, (k + 1) / n].map((t) => { const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return new THREE.Vector3(x, ground(x, z), z); }); const up = (v: THREE.Vector3, h: number) => v.clone().setY(v.y + h); bar(S, 'pale', 'tube', up(p[0], -0.2), up(p[0], 1.16), 0.07); for (const h of [0.08, 1.08]) bar(S, 'pale', 'tube', up(p[0], h), up(p[1], h), 0.035);
      const u0 = run / 0.4, u1 = (run + L / n) / 0.4; run += L / n; for (const [v, h, u] of [[p[0], 0.08, u0], [p[1], 0.08, u1], [p[1], 1.08, u1], [p[0], 0.08, u0], [p[1], 1.08, u1], [p[0], 1.08, u0]] as const) { pos.push(v.x, v.y + h, v.z); uv.push(u, h / 0.4); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); mesh(g, net);
    const heads = LANE_POLES.map(([x, z]) => { const h = ground(x, z); put(x, z, 0.08, [cyl(0.11, 0.17, 9, 12, '#a7a298', T(0, 4.5, 0)), box(1.5, 0.08, 0.08, '#8f9191', T(0, 8.5, 0))], h); return new THREE.Vector3(x, h + 8.6, z); });
    for (let i = 1; i < heads.length; i++) for (const o of [-0.65, 0, 0.65]) { const p = (t: number) => { const v = heads[i - 1].clone().lerp(heads[i], t); v.x += o; v.y -= 2.4 * t * (1 - t); return v; }; for (let k = 0; k < 8; k++) bar(S, 'dark', 'bar', p(k / 8), p((k + 1) / 8), 0.018); } }
  mesh(merge(list), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 0.7), true);
}
