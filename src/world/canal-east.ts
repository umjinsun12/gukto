import * as THREE from 'three';
import type { Route } from '../core/route';
import type { TerrainField } from '../core/terrain-field';
import { rng, smoothstep } from '../core/math';
import type { CanalBridgeDef, PropKind, WaysideDef } from '../sections/types';
import type { PropTools } from './canal';
import { merge, BeamBatch, box, cyl, T, tint, type Station } from './geo';
import { stakeSets } from '../core/stakes';
import { lamp } from './lamps';
import { board, signTexture } from './landmarks';
import { canvasTexture, FONT } from './textures';
import { weathered } from './weather';

type Prop = Extract<WaysideDef, { kind: 'prop' }>;
/** 아라 자전거길 동쪽 절반(아라폭포 다음~아라한강갑문)에만 있는 시설. 자리와 모양은 참고 자료를 보고 어림해 만들었다 */
export type EastKind = 'drain-chute' | 'stakes' | 'life-ring' | 'way-sign' | 'slow-sign' | 'foot-rail' | 'glass-curve' | 'glass-tower' | 'tiers' | 'arch-shelter' | 'rope-posts' | 'pinwheels' | 'lorry' | 'bus' | 'street-lamp' | 'solar-lamp' | 'wave-parasol' | 'gate-tower' | 'vend-arch' | 'info-stand' | 'cap-lamp' | 'over-sign' | 'cross-stair' | 'lamp-sign' | 'road-text' | 'far-bank' | 'lift-tower' | 'road-guide' | 'signal' | 'two-legs' | 'panel-wall' | 'pallets' | 'fuel-stop' | 'v-pier' | 'plank-fence' | 'mesh-line' | 'edge-line' | 'box-row' | 'rest-board' | 'median' | 'lock' | 'wood-steps' | 'slat-gate' | 'lattice-tower' | 'pipe-rail' | 'picket-rail' | 'rope-rail' | 'lane-dash' | 'revet-wall' | 'pinwheel-field' | 'beacon' | 'groove-wall' | 'slope-slab' | 'cable-tower' | 'cable-bridge' | 'cut-bank' | 'road-rail' | 'block-wall' | 'bamboo';
const DARK = '#26282a', ZINC = '#a7adae';

/** 노선 끝을 넘은 거리는 마지막 방향으로 곧게 이어 잰다. 갑문 앞 굽은 길과 쉼터가 노선 끝 바깥에 있기 때문이다 */
export function reach(route: Route): Route {
  const far = Object.create(route) as Route;
  far.offset = (s, l) => { const p = route.offset(s, l), k = s - route.length; return k > 0 ? { ...p, x: p.x + p.tx * k, z: p.z + p.tz * k } : p; };
  return far;
}

// --- 노면 그림 -------------------------------------------------------------------------------
/** 길 단면 그림의 번호. trail.ts 의 LOOK 에 이어 붙인다 */
export const EAST_LOOK = { stone: 11, net: 12, fan: 13, bare: 14, dash: 15, worn: 16, seam: 17, cross: 18, tar: 19 } as const;
/** 보행로 무늬: 짙은 줄눈의 막돌(11), 흰 줄눈의 막돌(12), 흰 줄 부채꼴(13) */
export const EAST_WALK = /* glsl */ `
        if (look == 12) {
          vec2 q_ = p + vec2(sin(p.y * 3.1 + p.x * 1.7) + 0.5 * sin(p.y * 7.7), sin(p.x * 3.7 + p.y * 1.3) + 0.6 * sin(p.x * 8.3 + p.y * 2.9)) * 0.035; float row_ = floor(q_.y / 0.36), h0_ = fract(sin(row_ * 78.233) * 43758.5), x_ = q_.x / 0.46 + h0_ * 7.0, i_ = floor(x_), a_ = fract(sin(i_ * 12.9898 + row_ * 4.1) * 43758.5) * 0.5, b_ = fract(sin((i_ + 1.0) * 12.9898 + row_ * 4.1) * 43758.5) * 0.5, u_ = x_ - i_;
          float e_ = u_ < a_ ? a_ - u_ : min(u_ - a_, 1.0 + b_ - u_), fy_ = abs(fract(q_.y / 0.36 + 0.5) - 0.5) * 0.36, id_ = fract(sin((u_ < a_ ? i_ - 1.0 : i_) * 41.3 + row_ * 17.7) * 9731.1);
          // 큰 돌은 가운데에서 한 번 더 갈라진다
          float cut_ = id_ > 0.62 ? abs(fract(q_.y / 0.36) - 0.5) * 0.36 : 1.0, d_ = min(min(e_ * 0.46, fy_), cut_), w_ = 0.016 + 0.012 * nf.b, gap_ = smoothstep(w_ + max(0.006, fwidth(d_)), w_ - 0.004, d_) * (1.0 - smoothstep(16.0, 46.0, away));
          walk *= 0.84 + 0.3 * id_; walk = mix(walk, vec3(0.42, 0.50, 0.44), gap_ * 0.88);
        }
        if (look == 11) {
          vec2 v_ = p / (look == 12 ? vec2(0.31, 0.35) : vec2(0.40, 0.46)), c0_ = floor(v_); float f1_ = 9.0, f2_ = 9.0, id_ = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g_ = c0_ + vec2(float(i), float(j)), h_ = fract(sin(vec2(dot(g_, vec2(127.1, 311.7)), dot(g_, vec2(269.5, 183.3)))) * 43758.5); float d_ = length(g_ + 0.15 + 0.7 * h_ - v_); if (d_ < f1_) { f2_ = f1_; f1_ = d_; id_ = h_.x; } else if (d_ < f2_) f2_ = d_; }
          float gap_ = smoothstep(look == 12 ? 0.17 : 0.10, look == 12 ? 0.09 : 0.04, f2_ - f1_) * (1.0 - smoothstep(16.0, 46.0, away)); walk *= 0.86 + 0.28 * id_; walk = mix(walk, look == 11 ? vec3(0.018, 0.075, 0.062) : vec3(0.42, 0.50, 0.44), gap_ * (look == 11 ? 0.75 : 0.85));
        }
        if (look == 13) {
          vec2 q_ = vec2(p.x + 2.5, p.y) / 0.46; float r_ = 0.0, an_ = 0.0, j0_ = ceil((q_.y - 1.0) / 0.5);
          for (int k = 0; k < 4; k++) { float j = j0_ + float(k); vec2 d_ = vec2(mod(q_.x + mod(j, 2.0) + 1.0, 2.0) - 1.0, q_.y - j * 0.5); float l_ = length(d_); if (l_ < 1.0 && d_.y > -0.6) { r_ = l_; an_ = atan(d_.x, d_.y); break; } }
          float ring_ = r_ * 4.0, n_ = floor(ring_) * 3.0 + 3.0, arc_ = abs(fract(ring_ + 0.5) - 0.5) / 4.0, spoke_ = abs(fract(an_ / 6.283 * n_ + 0.5 * mod(floor(ring_), 2.0) + 0.5) - 0.5) * 6.283 / n_ * r_;
          walk = mix(walk, vec3(0.50, 0.56, 0.50), smoothstep(0.052, 0.028, min(arc_, spoke_)) * 0.46 * (1.0 - smoothstep(16.0, 46.0, away)));
        }`;
/** 붉은 칠이 없는 회색 길: 줄 없는 길(14), 가운데 노란 점선과 흰 가장자리(15) */
export const EAST_ROAD = /* glsl */ `
        if (look == 14 || look == 15) {
          col = mix(a, a2, 0.35) * vec3(0.99, 0.965, 0.93) * 0.72 * (0.8 + 0.34 * nz.r); col *= 1.0 - 0.3 * joint;
          if (look == 15) { float d15_ = band(p.x, 0.055) * step(mod(p.y, 5.0), 2.8), e15_ = band(abs(p.x) - (vWr.z > 0.0 ? 1.5 + vWr.z : 1.78), 0.055); col = mix(col, vec3(0.66, 0.42, 0.055) * (0.75 + 0.8 * a.r), d15_ * worn); col = mix(col, vec3(0.6, 0.59, 0.55) * (0.7 + a.g), e15_ * worn * 0.9); }
        }
        // 찻길 옆 길(65~69): 흰 실선 하나(17), 밝은 붉은 횡단과 흰 점선(18), 짙은 아스팔트(19)
        if (look >= 17) {
          float s17_ = -1.5 - vWr.x; vec3 w17_ = vec3(0.6, 0.59, 0.55) * (0.7 + a.g);
          if (look == 19) col = mix(a, a2, 0.35) * vec3(0.95, 0.95, 0.97) * 0.46 * (0.8 + 0.34 * nz.r);
          else if (look == 18) { col = vec3(0.46, 0.125, 0.115) * grit; col = mix(col, w17_, max(band(p.x, 0.05) * step(mod(p.y, 3.4), 2.0), band(abs(p.x) - 1.2, 0.06)) * worn); }
          else { col = (aged > 0.5 ? vec3(0.30, 0.145, 0.105) : mix(vec3(0.150, 0.108, 0.108), vec3(0.150, 0.080, 0.072), step(s17_, p.x))) * grit; col = mix(col, w17_, band(p.x - s17_, 0.06) * worn); }
          col *= 1.0 - 0.3 * joint;
        }`;

export type EastPave = 'rest' | 'rose' | 'slabs' | 'long' | 'sand' | 'redway' | 'small';
/** 광장 바닥: rest 회색 블록에 분홍 무늬, rose 분홍 블록에 노란 띠, slabs 흰 판석에 회색 토막과 어두운 줄, long 길쭉한 회색 블록 */
const eastTexture = (kind: EastPave) => canvasTexture(512, 512, (g) => {
  const r = rng(kind.length * 97 + kind.charCodeAt(0)), put = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x + 1, y + 1, w - 1.6, h - 1.6); };
  g.fillStyle = kind === 'slabs' ? '#8f8f8a' : kind === 'rose' ? '#7d675d' : '#6b6a66'; g.fillRect(0, 0, 512, 512);
  if (kind === 'sand' || kind === 'redway') { const [h, s, l] = kind === 'sand' ? [38, 34, 66] : [8, 17, 37]; g.fillStyle = `hsl(${h} ${s}% ${l}%)`; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${h + r() * 8 - 4} ${s}% ${l + r() * 16 - 8}% / 0.5)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } }
  else if (kind === 'slabs') { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) put(i * 64, j * 64, 64, 64, `hsl(45 4% ${72 + r() * 7}%)`); for (let j = 0; j < 8; j += 2) for (let i = 0; i < 8; i += 2) put(i * 64 + ((j / 2) % 2) * 64, j * 64 + 18, 64, 26, `hsl(210 3% ${52 + r() * 6}%)`); g.fillStyle = '#6c6d6b'; g.fillRect(0, 0, 512, 22); }
  else if (kind === 'small') for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) put(i * 32 + (j % 2) * 16, j * 16, 32, 16, `hsl(${50 + r() * 14} 8% ${55 + r() * 8}%)`);
  else if (kind === 'long') for (let i = 0; i < 16; i++) for (let j = -1; j < 8; j++) put(i * 32, j * 64 + (i % 2) * 32, 32, 64, `hsl(${30 + r() * 8} 15% ${((i + 2 * j + 32) % 16 < 7 ? 45 : 56) + r() * 8}%)`);
  else for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { const band = kind === 'rose' ? j % 16 < 3 : false, pink = kind === 'rest' && Math.abs(((i + 20) % 17) - 8) + Math.abs(j - 16) < 9, l = r(); put(i * 32 + (j % 2) * 16, j * 16, 32, 16, kind === 'rose' ? (band ? `hsl(42 32% ${62 + l * 7}%)` : r() < 0.05 ? '#c98d5b' : `hsl(${6 + l * 8} 19% ${54 + l * 9}%)`) : pink ? `hsl(4 17% ${54 + l * 8}%)` : `hsl(40 4% ${56 + l * 10}%)`); }
}, true);
export const EAST_BARE: Record<EastPave, number> = { rest: 1, rose: 1, slabs: 1, long: 1, sand: 1, redway: 1, small: 1 };
/** 교각마다 두꺼워지는 여러 칸 강상자형교(귤현대교). 칸이 길수록 교각 위가 두껍다. 교각은 위로 벌어진 벽 */
function steelBox(field: TerrainField, path: Station[], w: number, lats: number[]) {
  const lat = path.map((p) => field.route.nearest(p.x, p.z, 900)?.lateral ?? 1e9), spot = (v: number) => { for (let i = 1; i < lat.length; i++) if ((lat[i - 1] - v) * (lat[i] - v) <= 0 && Math.abs(lat[i] - lat[i - 1]) < 60) return i - 1 + (v - lat[i - 1]) / (lat[i] - lat[i - 1] || 1); return -1; };
  const P = lats.map(spot).filter((q) => q >= 0).sort((a, b) => a - b); if (P.length < 2) return null; const step = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z), thin = 3;
  const deep = (span: number) => thin + Math.min(4.2, Math.max(0, span * step - 60) * 0.05), D = P.map((_, k) => deep(Math.max(P[k] - (P[k - 1] ?? P[k]), (P[k + 1] ?? P[k]) - P[k])));
  const depth = (i: number) => { let d = thin; P.forEach((p, k) => { const reach = Math.max(4, ((i < p ? p - (P[k - 1] ?? p - 9) : (P[k + 1] ?? p + 9) - p)) / 2), t = Math.min(1, Math.abs(i - p) / reach); d = Math.max(d, thin + (D[k] - thin) * (1 - t) ** 2); }); return d; };
  const at = (f: number) => { const i = Math.min(path.length - 2, Math.floor(f)), t = f - i, a = path[i], b = path[i + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, tx: a.tx, tz: a.tz }; };
  const pos: number[] = [], ring = (i: number) => { const p = at(i), d = depth(i), e = w * 0.3; return ([[-w / 2, 0], [w / 2, 0], [w / 2, -0.6], [e + 0.2, -1.1], [e, -d], [-e, -d], [-e - 0.2, -1.1], [-w / 2, -0.6]] as const).map(([l, y]) => [p.x - p.tz * l, p.y + y, p.z + p.tx * l]); };
  for (let u = 0; u < path.length - 1; u += 0.5) { const q = ring(u), n = ring(u + 0.5); for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; pos.push(...q[j], ...q[k], ...n[j], ...q[k], ...n[k], ...n[j]); } }
  const deck = new THREE.BufferGeometry(); deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); deck.computeVertexNormals(); deck.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const piers = P.map((f, k) => { const p = at(f), bottom = Math.min(field.natural(p.x, p.z), field.water) - 5, h = p.y - D[k] - bottom, g = box(w * 0.78, h, 3.2, '#a5a49c', T(0, 0, 0)), v = g.getAttribute('position'), foot = 5 / h; for (let i = 0; i < v.count; i++) if (v.getY(i) < 0) v.setX(i, v.getX(i) * (0.62 - foot * 0.2)); g.computeVertexNormals(); return g.applyMatrix4(T(p.x, bottom + h / 2, p.z, Math.atan2(p.tx, p.tz))); });
  return { deck, piers, near: () => true };
}
// --- 노면 재질 -------------------------------------------------------------------------------
export const eastPaving = (kind: EastPave) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: eastTexture(kind), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0.7);

// --- 배가 고픈 상자형 콘크리트 다리 ---------------------------------------------------------------
/** 교각 위가 두껍고 가운데가 얇은 상자형교(다남교, 벌말교, 백운교, 전호대교). look.pier 는 자전거길 옆 교각의 옆 거리.
 *  건너편 교각은 뱃길 가운데를 두고 마주 세운다. 굵기와 간격은 참고 자료에서 어림했다 */
export function haunch(field: TerrainField, path: Station[], over: boolean[], w: number, look: CanalBridgeDef) {
  if (look.piers) return steelBox(field, path, w, look.piers);
  const step = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z), L = (path.length - 1) * step, want = look.pier ?? -7;
  const at = (u: number): Station => { const f = Math.min(path.length - 1.001, Math.max(0, u / step)), i = Math.floor(f), t = f - i, a = path[i], b = path[i + 1], m = (k: 'x' | 'y' | 'z' | 'tx' | 'tz') => a[k] + (b[k] - a[k]) * t; return { x: m('x'), y: m('y'), z: m('z'), tx: m('tx'), tz: m('tz') }; };
  const find = (lat: number) => { let best = 6, k = -1; for (let u = 0; u <= L; u += 1) { const p = at(u), h = field.route.nearest(p.x, p.z, Math.max(60, Math.abs(lat) + 30)); if (h && Math.abs(h.lateral - lat) < best) { best = Math.abs(h.lateral - lat); k = u; } } return k; }, p1 = find(want), q2 = look.pier2 === undefined ? -1 : find(look.pier2);
  const a = over.indexOf(true), b = over.lastIndexOf(true); if (p1 < 0 || a < 0) return null;
  const p2 = q2 >= 0 ? q2 : (a + b) * step - p1, lo = Math.min(p1, p2), hi = Math.max(p1, p2), span = hi - lo, side = span * 0.62, [D, thin, fatR = 1.7] = look.deep ?? [Math.min(5.2, 1.9 + span * 0.034), 1.9];
  if (span < 20) return null;
  const R = look.arch ?? 0, fat = (u: number) => { if (!R) return 0; let k = 0; for (const [p, dir] of [[p1, Math.sign(p1 - p2)], [p2, Math.sign(p2 - p1)]] as const) { const x = (u - p) * dir - w * 0.12, r = x > 0 ? R : R * 0.4, a = Math.abs(x) - 1.6; if (a < r) k = Math.max(k, a <= 0 ? 1 : 1 - Math.sqrt(1 - (1 - a / r) ** 2)); } return k * 9; };
  const depth = (u: number) => fat(u) + (() => { if (u >= lo && u <= hi) return thin + (D - thin) * Math.abs((2 * (u - lo)) / span - 1) ** 2; const t = Math.min(1, (u < lo ? lo - u : u - hi) / side); return thin + (D - thin) * (1 - t) ** 2; })();
  const pos: number[] = [], ring = (u: number) => { const p = at(u), d = depth(u), e = w * 0.27; return ([[-w / 2, 0], [w / 2, 0], [w / 2, -0.35], [e + 0.5, -0.85], [e, -d], [-e, -d], [-e - 0.5, -0.85], [-w / 2, -0.35]] as const).map(([l, y]) => [p.x - p.tz * l, p.y + y, p.z + p.tx * l]); };
  const du = R ? 0.5 : 2; for (let u = 0; u < L - 0.01; u += du) { const q = ring(u), n = ring(Math.min(L, u + du)); for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; pos.push(...q[j], ...q[k], ...n[j], ...q[k], ...n[k], ...n[j]); } }
  const deck = new THREE.BufferGeometry(); deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); deck.computeVertexNormals();
  const uv = new Float32Array((pos.length / 3) * 2); deck.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const piers = [p1, p2].map((u) => { const p = at(u), bottom = Math.min(field.natural(p.x, p.z), field.water) - 5, h = p.y - D - 0.25 - bottom, ry = Math.atan2(p.tx, p.tz); return look.round ? cyl(fatR, fatR, h, 24, '#b1ada2', T(p.x, bottom + h / 2, p.z)) : box(w * 0.5, h, 3.4, '#b4b0a4', T(p.x, bottom + h / 2, p.z, ry)); });
  return { deck, piers: R ? [] : piers, near: (i: number) => i * step > lo - side * 0.8 && i * step < hi + side * 0.8 };
}

// --- 시설 -----------------------------------------------------------------------------------
export function eastProps({ group, water, Y, V, place, hang, alongside, stake, hug }: PropTools): Record<EastKind & PropKind, (w: Prop, to: number) => void> {
  const banks: { pos: number[]; M: number }[] = [], mats = new Map<string, BeamBatch>(), beam = (c: string) => { let b = mats.get(c); if (!b) mats.set(c, (b = new BeamBatch())); return b; };
  /** 낱개 부재는 색마다 모아 한 번에 그린다. wayside 가 시설을 다 놓은 뒤에 붙도록 다음 차례로 미루지 않고, 부를 때마다 새 묶음을 붙인다 */
  const flush = () => { for (const [c, b] of mats) { const m = b.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: c }), 0.6)); m.computeBoundingSphere(); group.add(m); } mats.clear(); };
  const pts = (w: Prop) => (w.text ?? '').split(' ').map((q) => q.split(',').map(Number)).map(([a, l]) => [w.s + a, l] as const);
  const line = (w: Prop, gap: number, f: (a: readonly [number, number], b: readonly [number, number], last: boolean) => void) => { const p = pts(w); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)), at = (k: number) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as const; for (let k = 0; k < n; k++) f(at(k), at(k + 1), i === p.length - 1 && k === n - 1); } flush(); };
  const seat = (x: number, z: number, ry: number) => [box(1.9, 0.07, 0.42, '#3b3431', T(x, 0.62, z, ry)), box(0.08, 0.42, 0.36, '#4d5254', T(x + 0.75 * Math.cos(ry), 0.4, z - 0.75 * Math.sin(ry), ry)), box(0.08, 0.42, 0.36, '#4d5254', T(x - 0.75 * Math.cos(ry), 0.4, z + 0.75 * Math.sin(ry), ry))];
  const lift = (g: THREE.BufferGeometry[], y: number) => g.map((q) => q.applyMatrix4(T(0, y, 0)));
  const wheels = (x: number, zs: number[], r = 0.5) => zs.flatMap((z) => [-x, x].map((e) => cyl(r, r, 0.3, 16, '#17181a', T(e, r, z, 0, 0, Math.PI / 2))));
  return {
    // 가로수를 받치는 긴 막대: 1.9m 와 1.2m 두 층에서 넓게 벌어진다(지점 48~51)
    stakes: (w) => stakeSets(w).forEach(stake),
    // 난간 기둥 앞에 파란 안내판, 가로줄 뒤에 주황 구명환(참고 자료 48: 바깥지름 0.71m, 난간 높이의 절반 남짓)
    'life-ring': (w) => { const e = -Math.sign(w.lat); place(w.s, w.lat, [tint(new THREE.TorusGeometry(0.29, 0.065, 10, 24), '#b34c1c', T(e * -0.12, 1.05, 0.12, Math.PI / 2)), box(0.02, 0.34, 0.5, '#3f7fd6', T(e * 0.09, 1.15, -0.12)), box(0.024, 0.05, 0.36, '#cfe0f2', T(e * 0.09, 1.25, -0.12)), ...[1.17, 1.11, 1.05].map((y, k) => box(0.024, 0.022, 0.4 - k * 0.05, '#a9c8ea', T(e * 0.09, y, -0.12)))]); },
    // 자전거·보행자 표지와 통행 방향 판
    'way-sign': (w) => {
      place(w.s, w.lat, [cyl(0.055, 0.06, 4.9, 10, ZINC, T(0, 2.45, -0.1)), box(1.34, 1.95, 0.05, '#c9cdcc', T(0, 3.99, 0)), box(1.34, 1.95, 0.05, '#b9bebe', T(-0.06, 3.94, -0.22))]);
      const wheel = (c: CanvasRenderingContext2D, x: number, y: number, k: number) => { c.lineWidth = 7 * k; for (const q of [0, 74]) { c.beginPath(); c.arc(x + q * k, y, 25 * k, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22 * k, y - 38 * k); c.lineTo(x + 62 * k, y - 38 * k); c.lineTo(x + 74 * k, y); c.moveTo(x + 22 * k, y - 38 * k); c.lineTo(x + 38 * k, y); c.lineTo(x + 62 * k, y - 38 * k); c.moveTo(x + 22 * k, y - 38 * k); c.lineTo(x + 26 * k, y - 54 * k); c.lineTo(x + 46 * k, y - 54 * k); c.moveTo(x + 50 * k, y - 48 * k); c.lineTo(x + 72 * k, y - 48 * k); c.stroke(); };
      const walker = (c: CanvasRenderingContext2D, x: number, y: number, k: number) => { c.beginPath(); c.arc(x, y - 78 * k, 9 * k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 13 * k, y - 66 * k); c.lineTo(x + 13 * k, y - 66 * k); c.lineTo(x + 21 * k, y - 36 * k); c.lineTo(x + 14 * k, y - 34 * k); c.lineTo(x + 9 * k, y - 48 * k); c.lineTo(x + 10 * k, y); c.lineTo(x + 2 * k, y); c.lineTo(x, y - 30 * k); c.lineTo(x - 3 * k, y); c.lineTo(x - 11 * k, y); c.lineTo(x - 9 * k, y - 48 * k); c.lineTo(x - 15 * k, y - 34 * k); c.lineTo(x - 21 * k, y - 37 * k); c.closePath(); c.fill(); };
      hang(w.s, w.lat, board(signTexture(400, 582, '#e6e8e7', (c) => {
        c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#3a3e40'; c.lineWidth = 4; c.beginPath(); c.roundRect(9, 9, 382, 564, 18); c.stroke();
        c.fillStyle = '#2459c4'; c.beginPath(); c.arc(200, 172, 126, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = '#f4f6f6'; wheel(c, 108, 200, 0.98); c.fillRect(213, 92, 7, 162); walker(c, 254, 226, 1.12); walker(c, 300, 224, 0.62); c.lineWidth = 6; c.beginPath(); c.moveTo(270, 178); c.lineTo(290, 192); c.stroke();
        c.strokeStyle = c.fillStyle = '#1d1f20'; c.lineWidth = 4; c.beginPath(); c.roundRect(72, 330, 256, 206, 16); c.moveTo(72, 488); c.lineTo(328, 488); c.stroke();
        for (const [x, d] of [[104, 1], [146, -1]]) { const m = 408; c.fillRect(x - 6, m - 48, 12, 96); c.beginPath(); c.moveTo(x, m - d * 62); c.lineTo(x - 17, m - d * 34); c.lineTo(x + 17, m - d * 34); c.fill(); } wheel(c, 204, 436, 1.1);
        c.font = `600 38px ${FONT}`; c.fillText(w.text ?? '자전거 양방통행', 200, 514, 236);
      }), 1.3, 1.91, false), 0, 3.99, 0.03);
    },
    // 낮은 콘크리트 벽의 길 쪽 면에 세로로 촘촘히 판 홈(37). lat 은 벽 가운데
    'groove-wall': (w, to) => { const c = beam('#8b877b'), l = w.lat - 0.168; for (let s = w.s; s < to; s += 0.3) c.add(V(s, l, 0.1), V(s, l, 0.42), 0.028); for (let s = w.s; s < to; s += 3) for (const h of [0.08, 0.44]) c.add(V(s, l, h), V(Math.min(to, s + 3), l, h), 0.02); flush(); },
    // 흰 말뚝 위의 주황 경고등(56)
    beacon: (w) => place(w.s, w.lat, [cyl(0.08, 0.08, 1.45, 10, '#e4e4de', T(0, 0.72, 0)), cyl(0.15, 0.15, 0.06, 12, '#3b3d3e', T(0, 1.46, 0)), cyl(0.11, 0.135, 0.24, 14, '#e2661c', T(0, 1.6, 0))]),
    // 둑 비탈을 덮은 콘크리트 면(55). text 는 비탈 위쪽 끝의 옆 거리
    'slope-slab': (w, to) => { const top = parseFloat(w.text ?? '32'), n = 14, c = beam('#b7ad99'); for (let i = 0; i < n; i++) { const a = w.lat + ((top - w.lat) * i) / n, b = w.lat + ((top - w.lat) * (i + 1)) / n, m = (w.s + to) / 2; c.add(V(m, a, 0.3), V(m, b, 0.3), to - w.s, 0.5); } flush(); },
    // 사장교의 판 모양 주탑과 양쪽으로 나란히 건 줄(전호대교). text 는 상판 높이,꼭대기 높이,줄이 닿는 옆 거리 둘. 높이는 길에서 잰 m
    'cable-tower': (w) => { const [deck = 17, top = 42, ...ends] = (w.text ?? '').split(',').map(Number), y0 = Y(w.s, 0), P = (l: number, h: number) => { const v = V(w.s, l, 0); v.y = y0 + h; return v; }, a = beam('#c3c8c8'), c = beam('#c9cdcd'); a.add(P(w.lat - 2.2, (deck + top) / 2 - 4), P(w.lat + 2.2, (deck + top) / 2 - 4), 2.6, top - deck + 8); for (const e of ends) for (let k = 0; k < 11; k++) c.add(P(w.lat, top - 2 - k * 1.45), P(w.lat + (e - w.lat) * (1 - k * 0.075), deck + 0.6), 0.09); flush(); },
    // 멀리 흐릿하게 보이는 사장교(행주대교). text 는 다리 줄의 두 끝과 주탑 둘의 [앞 거리,옆 거리]. 자리는 OSM, 높이는 참고 자료에서 읽은 어림
    'cable-bridge': (w) => {
      const [A, B, ...towers] = pts(w), a = beam('#8b9ba7'), b = beam('#8696a3'), D = 15, H = 47, P = (q: readonly [number, number], h: number) => { const v = V(q[0], q[1], 0); v.y = water + h; return v; }, L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L] as const, at = (q: readonly [number, number], k: number, e = 0) => [q[0] + u[0] * k - u[1] * e, q[1] + u[1] * k + u[0] * e] as const;
      a.add(P(A, D), P(B, D), 15, 2.2); for (let k = 40; k < L; k += 60) a.add(P(at(A, k), -2), P(at(A, k), D), 7, 3);
      for (const t of towers) { for (const e of [-8, 8]) { a.add(P(at(t, 0, e), 0), P(at(t, 0, e), H), 2.6); for (const d of [-1, 1]) for (let k = 0; k < 7; k++) b.add(P(at(t, 0, e), H - 3 - k * 3), P(at(t, d * (58 - k * 7), e), D + 1), 0.42); } a.add(P(at(t, 0, -8), H - 6), P(at(t, 0, 8), H - 6), 2, 2.4); }
      flush();
    },
    // 가로등 기둥에 단 '노면 고르지 못함'(세모)과 '천천히 SLOW'(거꾸로 선 세모)
    'slow-sign': (w) => {
      const Z = 0.16, tri = (y: number, flip: boolean) => [tint(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 3), '#c3272b', T(0, y, Z, 0, flip ? Math.PI / 2 : -Math.PI / 2)), tint(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 3), flip ? '#f1efe8' : '#e8a51f', T(0, y, Z + 0.005, 0, flip ? Math.PI / 2 : -Math.PI / 2))];
      place(w.s, w.lat, [...tri(2.95, false), ...tri(2.1, true), box(0.3, 0.05, 0.02, '#1b1c1d', T(0, 2.79, Z + 0.035)), ...[-0.075, 0.075].map((x) => tint(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 14, 1, false, Math.PI / 2, Math.PI), '#1b1c1d', T(x, 2.81, Z + 0.035, 0, -Math.PI / 2)))]);
      const plate = (y: number, W: number, H: number, l: string[], px: number) => hang(w.s, w.lat, board(signTexture(320, Math.round((320 * H) / W), '#f1efe8', (c) => { c.fillStyle = '#1b1c1d'; c.font = `700 ${px}px ${FONT}`; l.forEach((q, i) => c.fillText(q, 160, ((320 * H) / W) * ((i + 0.55) / l.length))); }), W, H), 0, y, Z + 0.045);
      plate(2.52, 0.86, 0.2, ['노면 고르지 못함'], 42); plate(2.18, 0.36, 0.24, ['천천히', 'SLOW'], 96);
    },
    // 난간 중간의 세로살 문
    'slat-gate': (w, to) => { const c = beam('#46352a'), n = 7; for (let i = 0; i <= n; i++) { const s = w.s + ((to - w.s) * i) / n, k = i % n ? 0.07 : 0.11; c.add(V(s, w.lat, 0.1), V(s, w.lat, 1.22), k); } for (const h of [0.25, 1.1]) c.add(V(w.s, w.lat, h), V(to, w.lat, h), 0.06, 0.09); flush(); },
    // 가는 철골 조명탑. text 는 높이
    'lattice-tower': (w) => { const H = parseFloat(w.text ?? '15'), g: THREE.BufferGeometry[] = [], c = '#5c6163'; for (const x of [-0.28, 0.28]) for (const z of [-0.28, 0.28]) g.push(box(0.06, H, 0.06, c, T(x, H / 2, z))); for (let y = 0.6, k = 1; y < H; y += 0.8, k = -k) for (const e of [-0.28, 0.28]) g.push(box(0.03, 0.98, 0.03, c, T(0, y, e, 0, 0, k * 0.61)), box(0.03, 0.98, 0.03, c, T(e, y, 0, 0, k * 0.61))); for (const y of [H - 0.9, H]) { g.push(box(1.7, 0.08, 0.5, c, T(0, y, 0))); for (let i = 0; i < 4; i++) g.push(box(0.32, 0.4, 0.2, '#3c4042', T(-0.66 + i * 0.44, y + 0.26, 0.2))); } place(w.s, w.lat, g); },
    'foot-rail': (w, to) => { const c = beam('#6a4a33'), n = Math.max(1, Math.round((to - w.s) / 1.6)), d = (to - w.s) / n; for (let i = 0; i <= n; i++) { const s = w.s + i * d; c.add(V(s, w.lat, -0.1), V(s, w.lat, 1), 0.11); if (i < n) for (const h of [0.45, 0.9]) c.add(V(s, w.lat, h), V(s + d, w.lat, h), 0.05, 0.1); } flush(); },
    // 계양대교 밑의 반투명 유리 곡면 건물. text 는 반지름
    'glass-curve': (w) => {
      const R = parseFloat(w.text ?? '8'), H = 11, g = [cyl(R + 0.25, R + 0.3, 0.5, 56, '#a5a096', T(0, 0.2, 0)), cyl(R - 1.6, R - 1.6, H, 48, '#33423e', T(0, H / 2, 0)), cyl(R + 0.2, R + 0.2, 0.45, 56, '#aeb6b3', T(0, H, 0)), cyl(R + 0.05, R + 0.05, 0.16, 56, '#c3cbc8', T(0, 5.2, 0)), cyl(R - 0.25, R - 0.25, 0.8, 48, '#93a39d', T(0, 1, 0))];
      for (let i = 0; i < 116; i++) { const a = (i / 116) * 6.283; g.push(box(0.035, H, 0.05, '#7d8e88', T(Math.sin(a) * (R - 0.02), H / 2, Math.cos(a) * (R - 0.02), a))); }
      place(w.s, w.lat, g);
      const pane = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, H - 0.3, 56, 1, true), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0, color: '#5b7068', transparent: true, opacity: 0.72, side: THREE.DoubleSide })); hang(w.s, w.lat, pane, 0, H / 2, 0);
    },
    // 계양대교로 오르는 회청색 유리 승강기 탑. text 는 높이
    'glass-tower': (w) => { const H = parseFloat(w.text ?? '30'), g = [box(4.4, H, 4.4, '#8fa3aa', T(0, H / 2, 0)), box(4.8, 0.6, 4.8, '#c6ccca', T(0, H, 0)), box(5, 3, 5, '#a8a59c', T(0, 1.4, 0))]; for (let y = 3; y < H; y += 2.4) g.push(box(4.5, 0.12, 4.5, '#c0c9ca', T(0, y, 0))); for (const e of [-2.2, 2.2]) for (const f of [-2.2, 0, 2.2]) g.push(box(0.2, H, 0.2, '#c0c9ca', T(e, H / 2, f)), box(0.2, H, 0.2, '#c0c9ca', T(f, H / 2, e))); place(w.s, w.lat, g); },
    // 광장 옆 콘크리트 계단식 앉을 자리
    tiers: (w, to) => { const e = Math.sign(w.lat); for (let s = w.s; s < to; s += 4) { const L = Math.min(4, to - s); place(s + L / 2, w.lat, [0, 1, 2].map((k) => box(1.5, 0.45 * (k + 1), L, k % 2 ? '#aba69a' : '#b8b3a7', T(e * k * 1.5, 0.225 * (k + 1), 0)))); } },
    // 두리나루 광장의 쉼터(55): 모서리가 둥근 회색 틀, 안쪽은 나무. 네 귀퉁이만 다리로 내려와 옆도 트였다
    'arch-shelter': (w) => {
      const W = 8.2, H = 3.7, D = 4.8, k = 0.34, r = 1, arch = (p: THREE.Path, a: number, t: number, q: number) => { p.moveTo(-a, 0); p.lineTo(-a, t - q); p.quadraticCurveTo(-a, t, -a + q, t); p.lineTo(a - q, t); p.quadraticCurveTo(a, t, a, t - q); p.lineTo(a, 0); };
      const hoop = (a0: number, h0: number, thin: number, cut: number, depth: number, z: number, c: string) => { const s = new THREE.Shape(), q = new THREE.Path(); arch(s, a0, h0, r); arch(q, a0 - thin, h0 - thin, r - thin * 0.6); for (const p of q.getPoints(8).reverse()) s.lineTo(p.x, Math.max(p.y, 0)); if (cut) for (const p of s.getPoints(8)) p.y = Math.max(p.y, cut); const g = new THREE.ExtrudeGeometry(cut ? new THREE.Shape(s.getPoints(8).map((p) => new THREE.Vector2(p.x, Math.max(p.y, cut)))) : s, { depth, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, z); return tint(g, c); };
      place(w.s, w.lat, [...[-D / 2, D / 2 - 0.62].flatMap((z) => [hoop(W / 2, H, k * 0.6, 0, 0.62, z, '#9aa0a2'), hoop(W / 2 - k * 0.6, H - k * 0.6, k * 0.4, 0, 0.56, z + 0.03, '#7f5338')]), hoop(W / 2, H, k * 0.6, H - r * 0.9, D - 1.2, -D / 2 + 0.6, '#9aa0a2'), hoop(W / 2 - k * 0.6, H - k * 0.6, k * 0.4, H - r * 0.9, D - 1.2, -D / 2 + 0.6, '#7f5338'), box(0.42, 0.07, D - 1.3, '#4a3b31', T(-W / 2 + 0.5, 0.5, 0)), box(0.42, 0.07, D - 1.3, '#4a3b31', T(W / 2 - 0.5, 0.5, 0)), box(W - 1.6, 0.07, 0.42, '#4a3b31', T(0, 0.5, -D / 2 + 0.4)), ...[-2.6, 0, 2.6].map((x) => box(0.08, 0.46, 0.34, '#4d5254', T(x, 0.24, -D / 2 + 0.4)))], parseFloat(w.text ?? '0'));
    },
    // 흰 밧줄을 건 낮은 말뚝
    'rope-posts': (w, to) => { const a = beam('#8b8d88'), b = beam('#e2dfd4'); for (let s = w.s; s < to; s += 2.4) { a.add(V(s, w.lat, -0.1), V(s, w.lat, 0.72), 0.1); if (s + 2.4 < to) { const m = V(s + 1.2, w.lat, 0.42); b.add(V(s, w.lat, 0.62), m, 0.04); b.add(m, V(s + 2.4, w.lat, 0.62), 0.04); } } flush(); },
    pinwheels: (w, to) => { const col = ['#d84a3c', '#e8b32e', '#3f86c8', '#e27aa2', '#57a657']; for (let s = w.s, i = 0; s <= to; s += 1.7, i++) { const g = [cyl(0.02, 0.02, 1.5, 6, '#e6e4dc', T(0, 0.75, 0))]; for (let k = 0; k < 4; k++) g.push(box(0.14, 0.3, 0.02, col[(i + k) % 5], T(Math.sin(k * 1.571) * 0.17, 1.5 + Math.cos(k * 1.571) * 0.17, 0.03, 0, 0, -k * 1.571 + 0.35))); place(s, w.lat + (i % 3) * 0.8, g, 0.4); } },
    // 뱃길조각공원 잔디밭의 검정·적갈색 낮은 상자들
    'box-row': (w) => { const col = ['#17181a', '#4a281c', '#4d4a2e']; (w.text ?? '').split(' ').forEach((q, i) => { const [d, l, a, h, c] = q.split(',').map(Number); place(w.s + d, w.lat + l, [box(a, h + 0.4, a * 0.8, col[c], T(0, h / 2 - 0.2, 0))], ((i * 7) % 5) * 0.16 - 0.3); }); },
    // 쉼터의 긴 사진 안내판(내용은 옮기지 않음)과 앞의 판석
    'rest-board': (w) => {
      const t = alongside(w.lat); place(w.s, w.lat, [box(0.28, 2.2, 0.28, DARK, T(-1.75, 1.1, 0)), box(0.28, 2.2, 0.28, DARK, T(1.75, 1.1, 0)), box(4.5, 1.9, 0.08, '#cfd4d3', T(0, 2, 0.12)), ...Array.from({ length: 7 }, (_, i) => box(0.6, 0.07, 1.1, '#d3d1c8', T(-2.1 + i * 0.7, 0.12, 1)))], t);
      hang(w.s, w.lat, board(signTexture(1024, 430, '#dfe6e6', (c) => { c.fillStyle = '#4fa3cf'; c.fillRect(0, 0, 1024, 84); c.fillStyle = '#fff'; c.font = `700 44px ${FONT}`; c.fillText(w.text ?? '', 512, 44); for (let i = 0; i < 5; i++) { const x = 18 + i * 200; c.fillStyle = ['#a9bcc6', '#b7a48c', '#8fa9b5', '#c2b295', '#7f9aa6'][i]; c.fillRect(x, 100, 188, 250); c.fillStyle = ['#7d8f86', '#6f7f84', '#8a7a66', '#5f8296', '#87907f'][i]; c.fillRect(x, 220 + (i % 3) * 18, 188, 130 - (i % 3) * 18); } c.fillStyle = '#31619a'; c.fillRect(0, 366, 1024, 64); }), 4.4, 1.84, false), 0, 2, 0.13, t);
    },
    // 짐칸이 네모난 화물차. text 는 색|방향(도)|짐칸 길이|운전석 색
    lorry: (w) => { const [c = '#e9eaea', deg = '0', len = '8', cab] = (w.text ?? '').split('|'), L = parseFloat(len), hd = cab ?? c, g = [box(2.4, 2.5 * Math.min(1, 0.55 + L / 18), L, c, T(0, 1.05 + 1.25 * Math.min(1, 0.55 + L / 18), 0)), box(2.2, 0.35, L + 2, '#2c2f31', T(0, 0.8, 0.8)), box(2.3, 1.9, 1.7, hd, T(0, 1.75, L / 2 + 1.15)), box(2.1, 0.8, 0.08, '#1b2226', T(0, 2.05, L / 2 + 2.01)), box(2.34, 0.65, 0.8, '#1b2226', T(0, 2.05, L / 2 + 1.4)), box(2.32, 0.3, 0.1, '#3a3d3f', T(0, 0.85, L / 2 + 2)), ...wheels(1.05, L > 6 ? [-L / 2 + 1, -L / 2 + 2.2, L / 2 + 1] : [-L / 2 + 0.8, L / 2 + 0.9], L > 6 ? 0.52 : 0.42)]; place(w.s, w.lat, lift(g, 0.1), (parseFloat(deg) * Math.PI) / 180); },
    // 관광버스: 유리창 여덟 칸, 흰 지붕, 옆구리의 흰 빗금과 앞 유리. 상표는 넣지 않는다
    bus: (w) => {
      const [c = '#c0262b', deg = '0'] = (w.text ?? '').split('|'), g = [box(2.5, 2.55, 11.6, c, T(0, 1.75, 0)), box(2.44, 0.26, 11.4, '#e4e4e0', T(0, 3.14, 0)), box(1.7, 0.2, 2.6, '#cfd1ce', T(0, 3.34, -1.5)), box(2.52, 0.16, 11.62, '#8f1b20', T(0, 0.62, 0)), ...wheels(1.12, [-3.3, 3.7])];
      for (const e of [-1, 1]) { for (let k = 0; k < 8; k++) g.push(box(0.03, 0.92, 1.18, '#1b2227', T(e * 1.255, 2.42, -5 + k * 1.24))); g.push(box(0.03, 1.95, 0.85, '#20282d', T(e * 1.255, 1.75, 5.05)), box(0.035, 0.07, 10.2, '#ece9e2', T(e * 1.255, 1.86, -0.55)), box(0.035, 0.05, 10.2, '#d9b45a', T(e * 1.255, 1.74, -0.55))); for (let k = 0; k < 4; k++) g.push(box(0.035, 0.95, 0.2, '#ece9e2', T(e * 1.256, 1.24, -4.9 + k * 0.42, 0, 0.6))); for (const z of [-3.3, 3.7]) g.push(cyl(0.24, 0.24, 0.05, 14, '#b9bcbc', T(e * 1.28, 0.5, z, 0, 0, Math.PI / 2))); g.push(box(0.5, 0.2, 0.05, '#f0eee2', T(e * 0.9, 0.95, 5.82)), box(0.42, 0.24, 0.05, '#7d1417', T(e * 0.98, 1.1, -5.82)), box(0.12, 0.5, 0.2, '#222628', T(e * 1.42, 2.5, 5.85))); }
      g.push(box(2.3, 1.4, 0.05, '#1b2227', T(0, 2.25, 5.82)), box(2.2, 0.85, 0.05, '#1b2227', T(0, 2.4, -5.82)), box(2.3, 0.3, 0.06, '#e4e4e0', T(0, 1.35, 5.82)), box(1.9, 0.2, 0.06, '#2a2d2f', T(0, 0.72, 5.83)));
      place(w.s, w.lat, lift(g, 0.1), (parseFloat(deg) * Math.PI) / 180);
    },
    // 찻길의 회색 가로등. text 는 높이
    // 찻길 가로등. 길 오른쪽 둑 위의 등은 자전거길이 아니라 그 너머 찻길(오른쪽)을, 왼쪽에 선 등은 오른쪽 찻길을 본다(지점 48~62, 67~69)
    'street-lamp': (w) => place(w.s, w.lat, [/* 음수로 적으면 팔이 왼쪽으로 뻗는다 */ lamp('road', w.text?.startsWith('-') ? -1 : 1, Math.abs(parseFloat(w.text ?? '9')) / 8.6)]),
    // 햇빛 전지판을 얹은 회색 가로등
    'solar-lamp': (w) => { const e = -Math.sign(w.lat); place(w.s, w.lat, [cyl(0.065, 0.085, 5.6, 12, '#9aa1a3', T(0, 2.8, 0)), box(1.1, 0.05, 0.7, '#2f3e55', T(0, 5.78, 0, 0.3, 0, 0.32)), box(1.15, 0.04, 0.75, '#c9cdcd', T(0, 5.74, 0, 0.3, 0, 0.32)), box(1, 0.05, 0.07, '#9aa1a3', T(e * 0.5, 4.95, 0, 0, 0, -e * 0.08)), box(0.42, 0.05, 0.16, '#dfe2e1', T(e * 1.05, 4.92, 0))]); },
    // 갑문 쉼터의 물결 천막: 갈색 기둥 하나, 위로 모이는 줄, 물결치는 크림색 막, 나무 바닥과 긴 의자
    'wave-parasol': (w) => {
      const N = 48, R = 2.75, pos: number[] = [], P = (i: number, k: number): [number, number, number] => { const a = (i / N) * 6.283, r = R * k; return [Math.sin(a) * r * 1.18, 3.05 - 0.28 * k * k + 0.36 * k * k * Math.cos(a * 4), Math.cos(a) * r]; };
      for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) { const a = P(i, k / 5), b = P(i + 1, k / 5), c = P(i, (k + 1) / 5), d = P(i + 1, (k + 1) / 5); pos.push(...a, ...c, ...b, ...b, ...c, ...d); }
      const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.computeVertexNormals(); const low = top.clone(); { const p = low.attributes.position.array as Float32Array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + k]; p[i + k] = p[i + 3 + k]; p[i + 3 + k] = t; } low.translate(0, -0.03, 0); low.computeVertexNormals(); }
      const g = [tint(top, '#eee6d2'), tint(low, '#d8cdb2'), cyl(0.12, 0.13, 3.4, 14, '#6a3f33', T(0, 1.75, 0)), cyl(0.05, 0.12, 1.1, 12, '#c9c4b8', T(0, 3.9, 0)), cyl(2.5, 2.5, 0.24, 28, '#77695e', T(0, 0.14, 0)), ...lift([...seat(1.5, 0, Math.PI / 2), ...seat(-1.5, 0, Math.PI / 2), ...seat(0, 1.55, 0)], 0.05)];
      for (let i = 0; i < 4; i++) { const a = P(i * 12, 0.98), l = Math.hypot(a[0], a[2]), h = 4.4 - a[1], m = new THREE.CylinderGeometry(0.018, 0.018, Math.hypot(l, h), 5); m.rotateX(-Math.atan2(l, h)); g.push(tint(m, '#b9b6ac', T(a[0] / 2, a[1] + h / 2, a[2] / 2, Math.atan2(a[0], a[2]), 0))); }
      for (let i = 0; i < N; i++) { const a = P(i, 1), b = P(i + 1, 1), d = Math.hypot(b[0] - a[0], b[2] - a[2]); g.push(box(0.06, 0.05, d + 0.03, '#c5bda6', T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], d)))); }
      place(w.s, w.lat, g, parseFloat(w.text ?? '0'));
    },
    // 갑문 관제탑: 갈색 아래층, 초록 유리, 위로 벌어진 꼭대기와 안테나
    'gate-tower': (w) => {
      const g = [box(13, 10, 13, '#7b4d3b', T(6.5, 1, 0)), box(13.4, 0.5, 13.4, '#cfd0cb', T(6.5, 6.1, 0)), box(11, 25, 11, '#5f978a', T(0, 14.5, 0)), box(3, 25.4, 3, '#cdd2cf', T(-5.6, 14.6, -5.6))];
      for (let y = 6.5; y < 27; y += 3.4) g.push(box(11.3, 0.7, 11.3, '#c6d3cd', T(0, y, 0))); const f = new THREE.CylinderGeometry(9.6, 7.8, 4.4, 4); f.rotateY(Math.PI / 4); g.push(tint(f, '#4c8478', T(0, 29, 0)), box(14.4, 0.7, 14.4, '#d5d8d4', T(0, 31.4, 0)), cyl(0.12, 0.2, 9, 8, '#d8d8d4', T(0, 36, 0)), box(5, 0.12, 0.12, '#d8d8d4', T(0, 38, 0)), box(3.4, 0.12, 0.12, '#d8d8d4', T(0, 36, 0)), cyl(1, 1, 0.4, 14, '#e4e4df', T(3.4, 33, 2)));
      const [turn = 0, up = 0] = (w.text ?? '').split(',').map(Number); place(w.s, w.lat, lift(g, up), turn);
    },
    // 둥글게 휜 지붕 아래 초록 자판기 다섯
    'vend-arch': (w) => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5; g.push(box(6.4, 0.07, 0.42, '#8a6a4d', T(0, 1.05 + Math.cos(a) * 1.85, Math.sin(a) * 2.05, 0, a))); } for (const x of [-3, 3]) for (const z of [-1.2, 1.2]) g.push(box(0.1, 2.5, 0.1, '#5a5f60', T(x, 1.25, z))); g.push(box(6.2, 2.1, 0.06, '#d5d8d5', T(0, 1.15, -1.2))); for (let i = 0; i < 5; i++) g.push(box(1.08, 1.9, 0.8, i % 2 ? '#2c9a68' : '#1f8a58', T(-2.3 + i * 1.15, 1, -0.65)), box(0.8, 0.8, 0.04, '#e2ebe4', T(-2.3 + i * 1.15, 1.35, -0.23)), box(0.8, 0.22, 0.04, '#1b2a24', T(-2.3 + i * 1.15, 0.5, -0.23))); place(w.s, w.lat, g, parseFloat(w.text ?? '0')); },
    // 어두운 작은 안내대
    'info-stand': (w) => place(w.s, w.lat, [box(0.16, 1.1, 0.12, DARK, T(0, 0.5, 0)), box(1.15, 0.62, 0.07, '#4a4644', T(0, 1.25, 0, 0, -0.18)), box(0.9, 0.05, 0.02, '#d8d4ca', T(0, 1.4, 0.05, 0, -0.18)), box(0.9, 0.22, 0.02, '#8f8a80', T(0, 1.2, 0.05, 0, -0.18))], alongside(w.lat) + parseFloat(w.text ?? '0')),
    // 둥근 손잡이가 달린 짙은 쇠 난간(59)
    'pipe-rail': (w, to) => { const c = beam('#4a3c35'), n = Math.max(1, Math.round((to - w.s) / 2)), d = (to - w.s) / n, tube: THREE.BufferGeometry[] = []; for (let i = 0; i <= n; i++) { const s = w.s + i * d; c.add(V(s, w.lat, -0.1), V(s, w.lat, 1.08), 0.05, 0.09); if (i < n) { for (const h of [0.3, 0.55, 0.8]) c.add(V(s, w.lat, h), V(s + d, w.lat, h), 0.028); const a = V(s, w.lat, 1.14), b = V(s + d, w.lat, 1.14), g = new THREE.CylinderGeometry(0.042, 0.042, a.distanceTo(b) + 0.02, 10, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); tube.push(g); } } const m = new THREE.Mesh(merge(tube), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3, color: '#6b5a50' })); m.castShadow = true; group.add(m); flush(); },
    // 세로살 쇠 난간(56의 물가)
    // 회갈색 세로살 울타리. 69번에서 기둥 간격 약 3.4m, 높이 약 1.7m. text 를 적으면 그 색의 나무 살(높이 1.9m)
    'picket-rail': (w, to) => {
      if (w.text === 'steel') { // 다리 난간: 윗대 두 줄과 촘촘한 세로살이 든 밝은 회색 철제
        const c = beam('#c9cfcf'), D = 2; for (let s = w.s; s < to; s += D) { const e = Math.min(to, s + D); c.add(V(s, w.lat, -0.2), V(s, w.lat, 1.14), 0.11); for (const [h, k] of [[1.12, 0.08], [0.96, 0.05], [0.14, 0.05]]) c.add(V(s, w.lat, h), V(e, w.lat, h), k); for (let q = s + 0.17; q < e - 0.05; q += 0.17) c.add(V(q, w.lat, 0.14), V(q, w.lat, 0.96), 0.024); }
        return flush();
      }
      const wood = !!w.text, c = beam(w.text ?? '#6a6560'), D = 3.4, H = wood ? 1.9 : 1.6, g = wood ? 0.15 : 0.17; for (let s = w.s; s < to; s += D) { const e = Math.min(to, s + D); c.add(V(s, w.lat, -0.3), V(s, w.lat, H + 0.1), 0.15); for (const h of [0.2, H - 0.12]) c.add(V(s, w.lat, h), V(e, w.lat, h), 0.05); for (let q = s + g; q < e; q += g) c.add(V(q, w.lat, wood ? 0.9 : 0.12), V(q, w.lat, H + (wood ? 0.08 * Math.sin(q * 9) : 0)), wood ? 0.1 : 0.045); } flush(); },
    // 나무 말뚝에 흰 줄 둘을 팽팽하게 건 낮은 울타리(56)
    'rope-rail': (w, to) => { const lat = (s: number) => hug(s, w.lat, w.s, to), a = beam('#4f3628'), b = beam('#e6e4dc'); for (let s = w.s; s < to; s += 1.95) { a.add(V(s, lat(s), -0.2), V(s, lat(s), 0.8), 0.13); if (s + 1.95 < to) for (const h of [0.34, 0.64]) b.add(V(s, lat(s), h), V(s + 1.95, lat(s + 1.95), h), 0.028); } flush(); },
    // 비탈에 줄지어 꽂은 바람개비(56): 노랑, 끝쪽은 연보라
    'pinwheel-field': (w, to) => { const y = beam('#dda312'), v = beam('#b27bc0'), p = beam('#dcdad0'), q = rng(56); for (let s = w.s; s < to; s += 0.95) for (let k = 0; k < 10; k++) { const a = s + q() * 0.4, l = w.lat + k * 0.8 + q() * 0.3, h = 0.72 + q() * 0.12, c = V(a, l, h), b = l > 1.55 * (a - w.s + 2) || (k > 7 && s > w.s + 12) ? v : y, t = q(); p.add(V(a, l, 0), c, 0.014); for (let i = 0; i < 4; i++) { const g = t + i * 1.571; b.add(c, V(a, l + Math.cos(g) * 0.115, h + Math.sin(g) * 0.115), 0.014, 0.07); } } flush(); },
    // 차선 점선. text 는 색
    // 색, 길이, 시작에서 시작까지의 간격, 폭. 바닥 그림 묶음(line)에 넣어야 찻길 면에 가리지 않는다
    'lane-dash': (w, to) => { const [c = '#d6d4cb', l = '3', gap = '8', wide = '0.13', /* 줄 높이. 길 겉면이 낮은 lone 길에서는 0.036 */ up = '0.15'] = (w.text ?? '').split(',').map((v) => v || undefined); for (let s = w.s; s < to; s += +gap) place(s + +l / 2, w.lat, [box(+wide, 0.01, +l, c, T(0, +up, 0))], 0, true); },
    // 건너편 물가의 돌 축대(37~41): 건너편 물가 줄을 찾아 물에서 약 4m 높이로 세운다. 높이는 참고 자료에서 읽은 어림
    'revet-wall': (w, to) => {
      const pos: number[] = [], uv: number[] = [], top: number[] = [], H = parseFloat(w.text ?? '4'), slab = !!w.text?.includes('slab'), foot = (s: number) => { for (let l = -40; l > -150; l -= 1) if (Y(s, l) > water + 0.25) return l; return NaN; };
      /* 끝까지 채우게 칸을 고르게 나눈다 */ const n = Math.max(1, Math.round((to - w.s) / 8)), d = (to - w.s) / n, raw: number[] = []; for (let k = 0; k <= n; k++) raw.push(foot(w.s + k * d)); const ls = raw.map((_, i) => { const q = raw.slice(Math.max(0, i - 3), i + 4).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b); return q.length > 3 ? q[q.length >> 1] : NaN; });
      const P = (s: number, l: number, h: number) => { const v = V(s, l, 0); return [v.x, water + h, v.z]; };
      for (let i = 0; i + 1 < ls.length; i++) { const [a, b] = [ls[i], ls[i + 1]], s = w.s + i * d, e = s + d; if (Number.isNaN(a + b) || Math.abs(a - b) > 12) continue; const q = [P(s, a, -1), P(e, b, -1), P(e, b - 1.8, H), P(s, a - 1.8, H), P(e, b - 4.2, H), P(s, a - 4.2, H)]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); const u0 = s / (slab ? 64 : 8), u1 = e / (slab ? 64 : 8); uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); top.push(...q[3], ...q[2], ...q[4], ...q[3], ...q[4], ...q[5]); }
      if (!pos.length) return; const mk = (p: number[], t: number[] | null, m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t ?? new Array((p.length / 3) * 2).fill(0), 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o); };
      // slab: 돌을 박은 회갈색 면 군데군데에 밝은 콘크리트 판, 물에 젖은 검은 밑단(33~36번)
      const map = slab ? canvasTexture(2048, 160, (g) => { const r = rng(33); g.fillStyle = '#716a5a'; g.fillRect(0, 0, 2048, 160);
        for (let i = 0; i < 3600; i++) { g.fillStyle = `hsla(${32 + r() * 14} ${7 + r() * 10}% ${32 + r() * 30}% / 0.6)`; g.beginPath(); g.ellipse(r() * 2048, r() * 160, 3 + r() * 9, 2 + r() * 5, r() * 0.6 - 0.3, 0, 7); g.fill(); }
        for (const [x, w0, c] of [[150, 230, '#9b9585'], [1180, 150, '#878170'], [1730, 70, '#806f55']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x, 14); g.lineTo(x + w0, 14); g.lineTo(x + w0 - 6, 118 + r() * 14); g.lineTo(x + 8, 124 + r() * 12); g.fill(); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '84,78,62' : '190,184,168'},${0.1 + r() * 0.22})`; g.beginPath(); g.ellipse(x + r() * w0, 20 + r() * 96, 3 + r() * 14, 2 + r() * 7, 0, 0, 7); g.fill(); } }
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${90 + r() * 30},${100 + r() * 24},58,${0.25 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 2048, 16 + r() * 30, 10 + r() * 34, 4 + r() * 8, 0, 0, 7); g.fill(); }
        g.fillStyle = '#c0baaa'; g.fillRect(0, 0, 2048, 13); g.fillStyle = 'rgba(50,46,36,0.55)'; g.fillRect(0, 13, 2048, 3); const f = g.createLinearGradient(0, 86, 0, 132); f.addColorStop(0, 'rgba(38,36,26,0)'); f.addColorStop(0.6, 'rgba(38,36,26,0.7)'); f.addColorStop(1, 'rgba(34,32,24,0.95)'); g.fillStyle = f; g.fillRect(0, 86, 2048, 74); }, true)
        : canvasTexture(512, 320, (g) => { const r = rng(37); g.fillStyle = '#8f897b'; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 1500; i++) { g.fillStyle = `hsla(${38 + r() * 12} ${6 + r() * 8}% ${42 + r() * 26}% / 0.7)`; g.beginPath(); g.ellipse(r() * 512, r() * 320, 5 + r() * 15, 4 + r() * 9, r() * 0.6 - 0.3, 0, 7); g.fill(); } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(62,58,46,${0.15 + r() * 0.35})`; g.fillRect(r() * 512, r() * 320, 3 + r() * 24, 2 + r() * 8); } g.fillStyle = 'rgba(212,208,196,0.7)'; g.fillRect(0, 0, 512, 22); g.fillStyle = 'rgba(62,64,52,0.5)'; g.fillRect(0, 280, 512, 40); }, true);
      mk(pos, uv, new THREE.MeshStandardMaterial({ map, ...(slab ? { color: new THREE.Color(0.94, 0.93, 0.9) } : {}), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })); mk(top, null, new THREE.MeshStandardMaterial({ color: '#b9b5a8', roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
    },
    // 건너편 물가: 물에 닿는 흰 돌 띠, 그 위의 마른 갈색 비탈(brown) 또는 풀빛 비탈(green). 물가는 땅 높이에서 찾는다. 색은 43~63번 자료를 보고 맞췄다
    // 찻길 건너 가장자리의 가드레일: 물결 철판, 위의 가는 가로대, 밑의 그늘(54)
    'road-rail': (w, to) => { const a = beam('#6f7371'), b = beam('#8b908e'), d = beam('#3c3f38'); for (let s = w.s; s < to; s += 2) { a.add(V(s, w.lat, -0.1), V(s, w.lat, 1), 0.08); const e = Math.min(to, s + 2); b.add(V(s, w.lat - 0.09, 0.62), V(e, w.lat - 0.09, 0.62), 0.06, 0.2); b.add(V(s, w.lat, 0.98), V(e, w.lat, 0.98), 0.06); d.add(V(s, w.lat + 0.22, 0.2), V(e, w.lat + 0.22, 0.2), 0.12, 0.46); } flush(); },
    // 건너편의 깎은 비탈(37~41): 물가 돌 위에서 능선까지, 옆으로 층진 단 셋과 떨기. text 는 rock 바위가 드러남, dry 마른 풀, scrub 풀과 떨기, green 풀빛(층 없음)
    // 비탈을 곧게 내려오는 콘크리트 배수로(35): 양쪽 두둑 사이의 어두운 골을 5m 남짓마다 넓은 가로 덮개가 막는다. 앞서 그린 cut-bank 의 겉을 따라간다
    'drain-chute': (w) => { const p0 = V(w.s, w.lat, 0), side = V(w.s + 1, w.lat, 0).sub(V(w.s - 1, w.lat, 0)).setY(0).normalize(), hit = banks.map((b) => { let i = 0; for (let k = 0; k * b.M < b.pos.length / 3; k++) { const q = (n: number) => { const o = n * b.M * 3; return Math.abs((b.pos[o] - p0.x) * side.x + (b.pos[o + 2] - p0.z) * side.z); }; if (q(k) < q(i)) i = k; } const o = i * b.M * 3; return { b, i, d: Math.abs((b.pos[o] - p0.x) * side.x + (b.pos[o + 2] - p0.z) * side.z) }; }).sort((a, b) => a.d - b.d)[0]; if (!hit || hit.d > 3) return;
      const path: THREE.Vector3[] = []; for (let j = 0; j < hit.b.M; j++) { const o = (hit.i * hit.b.M + j) * 3, p = new THREE.Vector3(hit.b.pos[o], hit.b.pos[o + 1], hit.b.pos[o + 2]); if (!path.length || p.distanceTo(path[path.length - 1]) > 0.4) path.push(p); } const top = path[0].y + 24, wall = beam('#c2bba9'), slab = beam('#cbc5b4'), pit = beam('#4d473c'), up = (p: THREE.Vector3, x: number, y: number) => p.clone().addScaledVector(side, x).setY(p.y + y);
      for (let i = 1, run = 0, next = 2.2; i < path.length && path[i].y < top; i++) { const a = path[i - 1], b = path[i]; for (const x of [-0.95, 0.95]) wall.add(up(a, x, 0.4), up(b, x, 0.4), 0.55, 0.7); pit.add(up(a, 0, 0.18), up(b, 0, 0.18), 1.4, 0.25); run += a.distanceTo(b); if (run > next) { next += 4.8; const d = b.clone().sub(a).normalize(); slab.add(up(b, 0, 0.42), up(b.clone().addScaledVector(d, 1.2), 0, 0.42), 2.5, 0.75); } } flush(); },
    'cut-bank': (w, to) => {
      const BENCH = new THREE.Color('#5d6535');
      const S = 3, N = (w.text ?? '').split(',')[2] ? 44 : 30, r = rng(Math.round(w.s)), [look = 'dry', end = '0', step = '0'] = (w.text ?? '').split(','), C = (c: string) => new THREE.Color(c), noise = (x: number, y: number) => { const h = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
      const tone = { rock: ['#aca48f', '#7f8c4c', '#66803a', 0.62, 0.3, 0.010], dry: ['#948f6c', '#76863f', '#5f7a34', 0.12, 0.5, 0.012], scrub: ['#84804f', '#687a36', '#54702c', 0.2, 0.6, 0.022], green: ['#86924a', '#7a8c3c', '#5f7f2c', 0, 0.75, 0.016] }[look] as [string, string, string, number, number, number], [rock, dry, lush] = tone.slice(0, 3).map((c) => C(c as string)), [bare, moss, thick] = tone.slice(3) as number[];
      const mid = (v: number[]) => v.map((_, i) => { const q = v.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b); return q[q.length >> 1]; }), ss: number[] = []; for (let s = w.s; s < to + S; s += S) ss.push(Math.min(s, to));
      const low = mid(ss.map((s) => { let l = -60; while (l > -150 && Y(s, l) < water + (look === 'green' ? 1.8 : 3.9)) l--; return l; })), high = mid(ss.map((s, i) => { if (+end) return +end; let l = low[i] - 24; while (l > -175 && Y(s, l) - Y(s, l - 5) < -0.55) l--; return l - 3; }));
      const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], bushes: THREE.BufferGeometry[] = [], c = new THREE.Color();
      /** 엇갈려 세운 잎 무늬 판 셋. 앞뒤를 따로 그려 빛이 위에서 고르게 든다 */
      const card = (v: THREE.Vector3, w0: number, h: number, hue: string, t: number, thin = 0) => { const b = C(hue).multiplyScalar(t), y = r() * 3.14, p: number[] = [], q: number[] = [], o: number[] = [], z: number[] = []; for (let e = 0; e < 3; e++) { const x = Math.cos(y + e * 1.047) * w0, d = Math.sin(y + e * 1.047) * w0; for (const [u, w] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, 1], [1, 1], [-1, 0], [-1, 1]]) { p.push(v.x + x * u, v.y + w * h, v.z + d * u); q.push(0, 1, 0); o.push((u + 1) / 4 + thin / 2, w); z.push(b.r * (0.6 + 0.5 * w), b.g * (0.6 + 0.5 * w), b.b * (0.6 + 0.5 * w)); } } const k = new THREE.BufferGeometry(); for (const [n1, d1, z1] of [['position', p, 3], ['normal', q, 3], ['uv', o, 2], ['color', z, 3]] as const) k.setAttribute(n1, new THREE.Float32BufferAttribute(d1, z1)); bushes.push(k); };
      // 39: 물가 위에 고르게 선 노란 연두 어린나무 한 줄, 능선의 가는 나무
      if (look === 'green') { const bark = beam('#6b5c48'); for (let s = w.s + 3; s < to - 3; s += 8) { const v = V(s, -106, 0.6), h = 6 + r() * 1.2; bark.add(v.clone().setY(v.y - 1), v.clone().setY(v.y + h * 0.7), 0.16); for (const [y, k, e] of [[0.24, 1.75, 0.36], [0.44, 1.5, 0.34], [0.64, 0.95, 0.36]]) card(v.clone().setY(v.y + h * y), k * (0.85 + 0.3 * r()), h * e, '#b9c84a', 1.05 + 0.25 * r(), 1); }
        for (let s = w.s + 5; s < to - 3; s += 7 + r() * 16) { const v = V(s, high[Math.min(high.length - 1, Math.round((s - w.s) / S))] - 1, 0), h = 3.4 + r() * 3; bark.add(v, v.clone().setY(v.y + h), 0.13); card(v.clone().setY(v.y + h * 0.42), 0.8 + 0.5 * r(), h * 0.3, '#7d8a45', 0.8, 1); card(v.clone().setY(v.y + h * 0.7), 0.5 + 0.4 * r(), h * 0.32, '#7d8a45', 0.9, 1); } flush(); }
      ss.forEach((s, i) => { const y0 = Y(s, low[i]), y1 = Y(s, high[i]), H = Math.max(1, y1 - y0), amp = look === 'green' ? 0 : H * 0.3 * (0.45 + 0.7 * noise(s * 0.021, 3)); for (let j = 0; j <= N; j++) {
        const l = low[i] + ((high[i] - low[i]) * j) / N, v = V(s, l, 0), e = Math.min(0.999, Math.max(0, (v.y - y0) / H)), f = (e * 3) % 1, lift = (f < 0.4 ? f * 2.1 : 0.84 + (f - 0.4) * 0.267) - f, n = noise(s * 0.035, l * 0.09), m = noise(s * 0.21 + 50, l * 0.3), edge = j === 0 || j === N ? 0 : 1; v.y += (0.8 + amp * lift + (m - 0.4) * 0.7) * edge - (1 - edge) * 0.2;
        const face = f < 0.42 && e > 0.02 ? 1 : 0.25, k = 0.78 + 0.34 * m + 0.12 * (r() - 0.5); c.copy(dry).lerp(lush, Math.min(1, Math.max(0, (n * 0.6 + m * 0.4 - (1 - moss) * 0.7) * 3))).lerp(rock, Math.min(1, Math.max(0, (bare * face * 1.7 + noise(s * 0.05 + 9, l * 0.16) - 0.95) * 3))).multiplyScalar(k * (1 - 0.22 * (f > 0.86 ? 1 : 0)));
        // 가로로 길게 이어지는 층(33~36): 흙이 드러난 가파른 줄과 풀이 난 턱이 번갈아 온다. step 은 한 층의 높이(m)
        const q = +step ? (e * H) / +step + 0.9 * noise(s * 0.014, e * 4 + 20) : 0, b = q - Math.floor(q), bench = +step ? smoothstep(0.5, 0.68, b) * (1 - smoothstep(0.9, 1, b)) * smoothstep(0.1, 0.32, noise(s * 0.045 + 31, Math.floor(q) * 3.7)) : 0; if (+step) { const riser = (1 - smoothstep(0.34, 0.5, b)) * smoothstep(0.18, 0.5, noise(s * 0.03 + 77, Math.floor(q) * 5.3)); c.lerp(rock, riser * (look === 'rock' ? 0.95 : 0.6)).multiplyScalar(1 + 0.16 * riser).lerp(BENCH, bench * 0.85); } pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); uv.push(s / 16, (v.y - l) / 12);
        const ridge = j === N - 1 && look === 'scrub' && !+end && r() < 0.35;
        // 떨기는 큰 것 하나에 작은 것 몇이 붙어 뭉친다
        if (ridge || edge && r() < thick * (+step ? 0.9 + 6 * bench : 2.5) * (0.2 + 3 * noise(s * 0.05 + 70, l * 0.12) ** 2)) for (let q = 1 + Math.floor(r() * 5), big = 1.1 + 2.3 * r() * r(), k0 = 0; k0 < q; k0++) { const ds = k0 ? (r() - 0.5) * 7 : 0, dl = k0 ? (r() - 0.5) * 4 : 0, a = big * (k0 ? 0.3 + 0.5 * r() : 1), p = V(s + ds, l + dl, 0); p.y += v.y - Y(s, l) - 0.4; card(p, a * (0.95 + 0.4 * r()), a * (1.1 + 0.6 * r()), r() < 0.2 || ridge ? '#93a432' : '#617a24', 0.6 + 0.5 * r()); }
      } if (i) for (let j = 0; j < N; j++) { const a = (i - 1) * (N + 1) + j, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } });
      banks.push({ pos, M: N + 1 }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const map = canvasTexture(512, 512, (x) => { const q = rng(37); x.fillStyle = '#cfcabd'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const t = q(); x.fillStyle = t < 0.42 ? `rgba(70,76,34,${0.2 + q() * 0.45})` : t < 0.7 ? `rgba(96,80,54,${0.15 + q() * 0.4})` : `rgba(255,250,232,${0.15 + q() * 0.45})`; const a = q() * 512, b = q() * 512, d = 1 + q() * 4.5; x.beginPath(); x.ellipse(a, b, d * 1.5, d, 0, 0, 7); x.fill(); } }, true);
      const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.97, metalness: 0, side: THREE.DoubleSide }), o = new THREE.Mesh(g, mat); o.receiveShadow = true; group.add(o);
      if (bushes.length) { const leaf = canvasTexture(512, 256, (x) => { const q = rng(5); x.clearRect(0, 0, 512, 256); /* 왼쪽은 빽빽한 떨기, 오른쪽은 하늘이 비치는 성긴 잎 */ for (let i = 0; i < 1760; i++) { const side = i < 1500 ? 0 : 256; const e = q() * Math.PI, d = Math.sqrt(q()) * (0.78 + 0.22 * Math.sin(e * 7) ** 2), a = side + 128 + Math.cos(e) * d * 118, b = 250 - Math.sin(e) * d * 215, l = 95 + (1 - b / 256) * 90 + q() * 70; x.fillStyle = `rgb(${l},${l},${l * 0.92})`; x.beginPath(); x.ellipse(a, b, 5 + q() * 5, 3 + q() * 4, q() * 3, 0, 7); x.fill(); } });
        const m = new THREE.Mesh(merge(bushes), new THREE.MeshLambertMaterial({ map: leaf, alphaTest: 0.4, vertexColors: true })); m.receiveShadow = true; group.add(m); }
    },
    'far-bank': (w, to) => {
      const S = 4, dry = w.text !== 'green', r = rng(911), foot = (s: number) => { for (let l = -60; l > -225; l -= 0.5) if (Y(s, l) > water + 0.05 && Y(s, l - 3) > water + 0.05) return l; return NaN; };
      const raw: number[] = []; for (let s = w.s; s <= to; s += S) raw.push(foot(s)); const ls = raw.map((_, i) => { const q = raw.slice(Math.max(0, i - 3), i + 4).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b); return q.length > 3 ? q[q.length >> 1] : NaN; });
      const off = [-1, 0.6, 2.2, 2.6, 5.5, 9, 13, 18], tone = (dry ? ['#8d897c', '#b9b5a8', '#c4c0b3', '#93825c', '#8b744c', '#89784c', '#7c7c45', '#6a753c'] : ['#8d897c', '#b9b5a8', '#c4c0b3', '#8f9058', '#7c8646', '#76833f', '#70803e', '#6a773c']).map((c) => new THREE.Color(c)), n = off.length, pos: number[] = [], col: number[] = [], idx: number[] = [];
      ls.forEach((l, i) => { const s = w.s + i * S, wave = 0.93 + 0.09 * Math.sin(s * 0.061) + 0.06 * Math.sin(s * 0.23); off.forEach((d, j) => { const v = V(s, (Number.isNaN(l) ? -100 : l) - d, 0), k = (j < 3 ? 0.55 + 0.5 * r() : wave * (0.62 + 0.2 * r())), c = tone[j]; pos.push(v.x, Math.max(Y(s, (Number.isNaN(l) ? -100 : l) - d), water - 0.1) + (j === 0 ? 0 : j < 3 ? 0.3 : 0.16), v.z); col.push(c.r * k, c.g * k, c.b * k); }); if (i && !Number.isNaN(l + ls[i - 1]) && Math.abs(l - ls[i - 1]) < 9) for (let j = 0; j < n - 1; j++) { const a = (i - 1) * n + j, b = i * n + j; idx.push(a, b, a + 1, b, b + 1, a + 1); } });
      if (!idx.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide })); o.receiveShadow = true; group.add(o);
    },
    // 길 높이에서 곧게 선 회색 블록 옹벽과 그 위 나무 난간 데크(42). 양 끝은 비탈을 따라 길 쪽으로 계단처럼 낮아진다. text 는 높이,끝이 닿는 옆 거리
    'block-wall': (w, to) => {
      const [H, foot] = (w.text ?? '4.5,3').split(',').map(Number), g0 = (s: number, l: number, h: number) => { const v = V(s, l, 0); v.y = Y(w.s, 0) + (Y(to, 0) - Y(w.s, 0)) * ((s - w.s) / (to - w.s)) + h; return v; }, pos: number[] = [], uv: number[] = [], cap: number[] = [];
      const quad = (o: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { for (const q of [a, b, c, a, c, d]) o.push(q.x, q.y, q.z); };
      for (let s = w.s; s < to; s += 4) { const e = Math.min(to, s + 4); quad(pos, g0(s, w.lat, -0.4), g0(e, w.lat, -0.4), g0(e, w.lat + 0.35, H), g0(s, w.lat + 0.35, H)); const u = (s - w.s) / 4, v = (e - w.s) / 4; uv.push(u, 0, v, 0, v, 1, u, 0, v, 1, u, 1); quad(cap, g0(s, w.lat + 0.3, H), g0(e, w.lat + 0.3, H), g0(e, w.lat + 7, H + 1.2), g0(s, w.lat + 7, H + 1.2)); }
      const n = 14, step = (w.lat - foot) / n; for (const [s, k] of [[w.s, 1], [to, -1]]) for (let i = 0; i < n; i++) { const a = w.lat - i * step + 0.1, b = a - step, h = H * (1 - (i + 1) / (n + 1)); quad(pos, g0(s, a, -0.4), g0(s, b, -0.4), g0(s, b, h), g0(s, a, h)); const u = a / 4, v = b / 4, t = h / H; uv.push(u, 0, v, 0, v, t, u, 0, v, t, u, t); quad(cap, g0(s, a, h), g0(s, b, h), g0(s - k * 0.4, b, h), g0(s - k * 0.4, a, h)); }
      const mk = (p: number[], t: number[] | null, m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t ?? new Array((p.length / 3) * 2).fill(0), 2)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = o.castShadow = true; group.add(o); };
      // 겉을 거칠게 쪼갠 돌 블록: 돌마다 색이 다르고 어두운 틈과 얼룩이 있다
      const rough = (relief: boolean) => canvasTexture(1024, 1024, (g) => {
        const r = rng(42), ink = (h: number, s: number, l: number, a = 1) => relief ? `rgb(${l * 2.55} ${l * 2.55} ${l * 2.55} / ${a})` : `hsl(${h} ${s}% ${l}% / ${a})`; g.fillStyle = relief ? '#000' : '#3a372f'; g.fillRect(0, 0, 1024, 1024);
        for (let k = 0; k < 22; k++) for (let i = -1; i < 10; i++) { const x = i * 113.8 + (k % 2) * 57 + r() * 5, y = k * 46.55, l = (relief ? 46 : 42) + r() * 13, h = 42 + r() * 12, s = 7 + r() * 5;
          g.fillStyle = ink(h, s, l); g.beginPath(); g.moveTo(x + r() * 3, y + r() * 2.5); g.lineTo(x + 111 + r() * 3, y + r() * 2.5); g.lineTo(x + 111 + r() * 3, y + 44 + r() * 3); g.lineTo(x + r() * 3, y + 44 + r() * 3); g.fill();
          for (let n = 0; n < 26; n++) { const a = x + 8 + r() * 90, b = y + 6 + r() * 30, d = 4 + r() * 16; g.fillStyle = ink(h, s, l + (r() - 0.58) * 26, 0.45); g.beginPath(); g.moveTo(a, b); g.lineTo(a + d, b + (r() - 0.4) * d * 0.6); g.lineTo(a + d * r(), b + d * 0.7); g.fill(); } }
        if (!relief) for (let n = 0; n < 26; n++) { const x = r() * 1024, d = 20 + r() * 70; const v = g.createLinearGradient(0, 0, 0, 1024); v.addColorStop(0, 'rgba(22,20,14,0.1)'); v.addColorStop(1, 'rgba(22,20,14,0)'); g.fillStyle = v; g.fillRect(x, 0, d, 1024); }
      }, !relief);
      mk(pos, uv, new THREE.MeshStandardMaterial({ map: rough(false), bumpMap: rough(true), bumpScale: 6, roughness: 1, metalness: 0, side: THREE.DoubleSide })); mk(cap, null, new THREE.MeshStandardMaterial({ color: '#6f7a45', roughness: 1, metalness: 0, side: THREE.DoubleSide }));
      const b = beam('#7d684d'), d = beam('#5d4c39'), l = w.lat + 0.9, y0 = H + 0.95, z1 = to - 3; for (let s = w.s; s < z1; s += 1.8) { const e = Math.min(z1, s + 1.8); d.add(g0(s, l + 1.2, y0), g0(e, l + 1.2, y0), 2.4, 0.14); d.add(g0(s, l, y0 - 0.14), g0(e, l, y0 - 0.14), 0.1, 0.26); d.add(g0(s, l + 0.2, H - 0.2), g0(s, l + 0.2, y0), 0.16); b.add(g0(s, l, y0), g0(s, l, y0 + 1.25), 0.12); for (const h of [0.14, 1.2]) b.add(g0(s, l, y0 + h), g0(e, l, y0 + h), 0.08); for (let q = s + 0.2; q < e; q += 0.2) b.add(g0(q, l, y0 + 0.14), g0(q, l, y0 + 1.2), 0.045); }
      flush();
    },
    // 가는 대나무 줄기와 이를 잇는 가로대(42)
    bamboo: (w, to) => { const a = beam('#a89a55'), q = rng(43); for (let s = w.s; s < to; s += 0.95) { const l = w.lat + q() * 0.9, h = 4.6 + q() * 1.6, x = (q() - 0.5) * 0.7; a.add(V(s, l, -0.1), V(s + x, l + 0.2, h), 0.027); } beam('#b3a88a').add(V(w.s, w.lat - 0.1, 1.55), V(to, w.lat - 0.1, 1.5), 0.036); flush(); },
    // 이어진 판 담. text 는 색,높이
    'panel-wall': (w, to) => { const [c = '#e3e4e1', h = '2.6'] = (w.text ?? '').split(','), H = +h; for (let s = w.s; s < to; s += 4) { const d = Math.min(4, to - s); place(s + d / 2, w.lat, [box(0.12, H, d + 0.02, c, T(0, H / 2, 0)), box(0.2, H + 0.1, 0.1, '#b9bdbb', T(0, H / 2, d / 2))]); } },
    // 비닐을 씌워 쌓은 회색 화물 더미
// 비닐로 묶어 촘촘히 쌓은 자재(65): 철망보다 조금 높다. text 는 "줄 수,높이"
    pallets: (w, to) => { const [n = 5, H = 1.42] = (w.text ?? '').split(',').filter(Boolean).map(Number), q = rng(65), e = Math.sign(w.lat); for (let s = w.s; s < to; s += 1.22) { const g: THREE.BufferGeometry[] = []; for (let k = 0; k < n; k++) { const x = e * k * 1.24, h = H + Math.floor(q() * 3) * 0.09 - 0.09, c = ['#a9b8c1', '#b7c3ca', '#9cacb6'][Math.floor(q() * 3)]; g.push(box(1.1, 0.13, 1.08, '#8f7551', T(x, 0.12, 0)), box(1.08, h - 0.2, 1.06, c, T(x, 0.2 + (h - 0.2) / 2, 0)), box(1.1, 0.1, 1.08, '#4478ad', T(x, h - 0.07, 0)), box(1, 0.03, 0.98, '#c4d0d6', T(x, h, 0))); for (let y = 0.33; y < h - 0.15; y += 0.125) g.push(box(1.095, 0.02, 1.075, '#768994', T(x, y, 0))); for (const v of [-0.27, 0, 0.27]) g.push(box(0.02, h - 0.34, 1.09, '#8597a1', T(x + v, 0.2 + (h - 0.34) / 2, 0)), box(1.11, h - 0.34, 0.02, '#8597a1', T(x, 0.2 + (h - 0.34) / 2, v))); } place(s, w.lat, g); } },
    // 주유소: 네 기둥 위 넓은 지붕과 낮은 건물
    'fuel-stop': (w) => { const g = [box(13, 1, 20, '#e6e7e3', T(0, 6.9, 0)), box(13.1, 0.4, 20.1, w.text ?? '#d2652a', T(0, 6.75, 0)), box(6, 3.6, 12, '#d6d8d4', T(10.5, 1.8, 0)), box(0.1, 2, 9, '#46565e', T(7.45, 1.6, 0))]; for (const x of [-3.6, 3.6]) for (const z of [-6, 6]) g.push(box(0.5, 6.5, 0.5, '#dadcd8', T(x, 3.25, z)), box(0.9, 1.7, 1.6, '#3f8a58', T(x, 0.95, z + 2))); place(w.s, w.lat, w.lat > 0 ? g : g.map((q) => q.applyMatrix4(T(0, 0, 0, Math.PI)))); },
    // 김포아라대교의 V 꼴 교각: 굵은 밑동에서 두 팔이 벌어진다. text 는 높이,벌어진 폭
    // 두꺼운 판으로 된 V 자 교각(64). text 는 상판 밑까지의 높이. 길 쪽 팔이 짧고 두껍고, 바깥쪽 팔은 길고 끝이 얇다
    'v-pier': (w) => {
      const H = parseFloat(w.text ?? '16.4'), k = H / 16.4, wide = 4.6, y0 = Y(w.s, w.lat), up = y0 - V(w.s, w.lat, 0).y;
      const face = new THREE.Shape(([[-2.3, -2], [2.3, -2], [2.3, 5.8], [34, 15.4], [34, 16.4], [18, 16.4], [1.2, 10.6], [1.2, 16.4], [-1.2, 16.4], [-1.2, 10.8], [-8, 16.4], [-17.5, 16.4], [-2.3, 5.2]] as const).map(([x, y]) => new THREE.Vector2(x, y > 0 ? y * k : y)));
      const g = new THREE.ExtrudeGeometry(face, { depth: wide, bevelEnabled: false }); place(w.s, w.lat, [tint(g, '#d4d1c7', T(0, up * 0, -wide / 2))]);
    },
    // 삿갓을 쓴 낮은 공원 등(65)
    'cap-lamp': (w) => place(w.s, w.lat, [cyl(0.07, 0.09, 4, 10, '#4b4f4f', T(0, 2, 0)), cyl(0.15, 0.15, 0.42, 12, '#5a5e5d', T(0, 4.15, 0)), cyl(0.05, 0.5, 0.16, 16, '#3f4343', T(0, 4.42, 0))]),
    // 찻길 위로 팔을 뻗은 초록 도로 표지(65). 참고 자료에서 글이 읽히지 않아 비워 둔다
    // 계양대교의 둥근 승강기 탑. 자리와 지름(8.6m)은 위성 사진, 높이(text)는 참고 자료 46 에서 쟀다
    'lift-tower': (w) => {
      const H = parseFloat(w.text ?? '50'), R = 4.3, y0 = water - Y(w.s, w.lat) - 1, h = H - y0, map = canvasTexture(256, 512, (g) => { g.fillStyle = '#9fb3b1'; g.fillRect(0, 0, 256, 512); const r = rng(46); for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${165 + r() * 20} ${8 + r() * 6}% ${47 + r() * 13}%)`; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); } g.strokeStyle = 'rgba(92,106,108,0.75)'; g.lineWidth = 5; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(i * 128, j * 128); g.lineTo(i * 128 + 128, j * 128 + 128); g.moveTo(i * 128 + 128, j * 128); g.lineTo(i * 128, j * 128 + 128); g.stroke(); } }, true);
      map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, h / 13.5); const g = new THREE.CylinderGeometry(R, R, h, 32, 1, true), p = V(w.s, w.lat, y0 + h / 2); g.translate(p.x, p.y, p.z); const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.1 }), 0.4)); m.castShadow = true; group.add(m);
      place(w.s, w.lat, [cyl(R + 0.35, R + 0.35, 1.1, 32, '#c4cac9', T(0, H, 0)), cyl(R - 0.5, R - 0.5, 1.6, 24, '#8d9696', T(0, H + 1, 0)), cyl(R + 0.3, R + 0.3, 4, 32, '#a9aca7', T(0, y0 + 2, 0))]);
    },
    // 큰 도로 표지. text 는 참고 자료의 지점 번호: 69 갈래 화살표 하나, 67 세 칸짜리 문형 표지(읽히지 않는 글은 비웠다)
    'road-guide': (w) => {
      const G = '#07493b', arrow = (c: CanvasRenderingContext2D, x: number, y: number, a: number, L: number, b = 12) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#f3f6f4'; c.fillRect(-L / 2, -b / 2, L - b * 1.6, b); c.beginPath(); c.moveTo(L / 2, 0); c.lineTo(L / 2 - b * 2, -b * 1.5); c.lineTo(L / 2 - b * 2, b * 1.5); c.fill(); c.restore(); }, say = (c: CanvasRenderingContext2D, t: string, x: number, y: number, z: number, max: number) => { c.fillStyle = '#f3f6f4'; c.font = `700 ${z}px ${FONT}`; c.fillText(t, x, y, max); };
      if (w.text === '69') {
        place(w.s, w.lat, [cyl(0.11, 0.14, 7.2, 16, '#a7acad', T(0, 3.6, 0)), box(3.22, 1.52, 0.07, '#dfe3e1', T(-2.2, 5.26, 0.2)), ...[4.8, 5.7].map((y) => box(0.8, 0.1, 0.16, '#2f3436', T(-0.35, y, 0.1)))]);
        hang(w.s, w.lat, board(signTexture(1024, 474, G, (c) => { c.strokeStyle = '#f3f6f4'; c.lineWidth = 7; c.strokeRect(9, 9, 1006, 456); c.fillStyle = '#e8edf2'; c.beginPath(); c.ellipse(180, 78, 48, 36, 0, 0, 7); c.fill(); c.fillStyle = '#2c4f8f'; c.font = `700 46px ${FONT}`; c.fillText('88', 180, 80); say(c, '올림픽대로', 380, 78, 74, 290); say(c, 'Olympic Expwy', 700, 90, 54, 320); say(c, '아라김포여객부두', 184, 316, 62, 326); say(c, 'Ara Gimpo Passenger Port', 184, 384, 40, 326); say(c, '김포공항', 850, 312, 76, 290); say(c, 'Gimpo Airport', 850, 386, 48, 290); arrow(c, 520, 290, -Math.PI / 2, 270, 26); arrow(c, 440, 352, Math.PI, 150, 24); arrow(c, 600, 352, 0, 150, 24); }), 3.14, 1.45, false), -2.2, 5.26, 0.25);
        return;
      }
      place(w.s, w.lat, [cyl(0.15, 0.2, 6.1, 14, '#a3a9aa', T(0, 3.05, 0)), box(5.4, 0.16, 0.16, '#a3a9aa', T(-2.6, 5.4, 0)), box(4.36, 1.12, 0.07, '#dfe3e1', T(-3, 4.7, 0.1)), box(1.74, 0.58, 0.07, '#dfe3e1', T(-4.3, 5.86, 0.1))]);
      hang(w.s, w.lat, board(signTexture(1024, 256, G, (c) => { c.strokeStyle = '#f3f6f4'; c.lineWidth = 6; for (const [x, b] of [[6, 336], [348, 328], [682, 336]]) c.strokeRect(x, 6, b, 244); say(c, '경인항', 176, 84, 60, 300); arrow(c, 176, 196, Math.PI, 190, 22); arrow(c, 392, 128, -Math.PI / 2, 190, 20); say(c, '김포공항', 545, 48, 52, 240); say(c, 'Gimpo Airport', 545, 94, 30, 240); say(c, '올림픽대로', 545, 156, 52, 240); say(c, 'Olympic Expwy', 545, 206, 30, 240); arrow(c, 850, 196, 0, 190, 22); }), 4.3, 1.07, false), -3, 4.7, 0.15);
      hang(w.s, w.lat, board(signTexture(512, 160, G, (c) => { c.strokeStyle = '#f3f6f4'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 148); arrow(c, 130, 112, Math.PI, 150, 20); }), 1.7, 0.54, false), -4.3, 5.86, 0.15);
    },
    // 검은 통의 가로 신호등. text 는 팔 길이(왼쪽,오른쪽)
    signal: (w) => {
      const [l, r = 0] = (w.text ?? '5').split(',').map(Number), H = 5.7, g = [cyl(0.1, 0.15, 6.9, 12, '#8f9697', T(0, 3.45, 0)), box(l + r, 0.12, 0.12, '#8f9697', T((r - l) / 2, H, 0))];
      for (const x of [...(l ? [-l + 0.7] : []), ...(l > 4 ? [-l * 0.45] : []), ...(r > 4 ? [r * 0.45] : []), ...(r ? [r - 0.7] : [])]) { g.push(box(1.45, 0.42, 0.24, '#1f2224', T(x, H - 0.28, 0.12))); ['#5d1a18', '#5a4a1c', '#2fc08a'].forEach((c, i) => g.push(cyl(0.14, 0.14, 0.05, 14, c, T(x - 0.45 + i * 0.45, H - 0.28, 0.26, 0, Math.PI / 2)))); }
      place(w.s, w.lat, g);
    },
    // 나무 한 그루에 막대 두 개만 댄 받침(64). 묶은 높이 1.55m
    'two-legs': (w) => { const c = beam('#7a7770'), n = beam('#5b4a38'); place(w.s, w.lat, [cyl(0.055, 0.085, 1.6, 10, '#51472f', T(0, 0.7, 0))]); c.add(V(w.s - 0.75, w.lat - 0.85, -0.1), V(w.s, w.lat - 0.06, 1.62), 0.055); c.add(V(w.s + 0.5, w.lat + 0.12, -0.1), V(w.s + 0.06, w.lat + 0.05, 1.62), 0.055); n.add(V(w.s - 0.08, w.lat, 1.55), V(w.s + 0.08, w.lat, 1.55), 0.12, 0.06); flush(); },
    /** 길 위로 뻗은 표지판. 글(한글|로마자)을 적으면 왼쪽(길 쪽)으로 뻗은 파란 도로명판이다 */
    'over-sign': (w) => {
      if (!w.text) { place(w.s, w.lat, [cyl(0.13, 0.16, 6.9, 12, '#8e9798', T(0, 3.45, 0)), box(4.4, 0.14, 0.14, '#8e9798', T(2.1, 6.4, 0)), box(3.3, 1.2, 0.07, '#e6e9e6', T(2.6, 5.62, 0.1)), box(3.2, 1.1, 0.07, '#147a5b', T(2.6, 5.62, 0.12)), box(1.3, 0.5, 0.06, '#8fb4d6', T(3.3, 6.72, 0.1))]); return; }
      const [name = '', roman = ''] = w.text.split('|');
      place(w.s, w.lat, [cyl(0.15, 0.19, 7.2, 12, '#8e9798', T(0, 3.6, 0)), box(4.4, 0.14, 0.14, '#8e9798', T(-2.1, 6.7, 0)), box(3.4, 1.5, 0.07, '#d9dcdb', T(-2.6, 5.75, 0.1))]);
      hang(w.s, w.lat, board(signTexture(640, 280, '#1f55a8', (c) => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(10, 10, 620, 260); c.fillStyle = '#fff'; c.font = `700 74px ${FONT}`; c.fillText(name, 220, 112); c.font = `600 44px ${FONT}`; c.fillText(roman, 220, 188); c.fillRect(520, 60, 26, 170); c.fillRect(450, 118, 80, 24); c.beginPath(); c.moveTo(455, 96); c.lineTo(412, 130); c.lineTo(455, 164); c.fill(); }), 3.3, 1.42), -2.6, 5.75, 0.15);
    },
    // 땅에서 고가로 올라가는 두 번 꺾인 계단(65). text 는 [첫 계단 밑, 꺾이는 곳, 끝]의 w.s 에서 앞으로:옆 거리:높이
    'cross-stair': (w) => {
      const p = (w.text ?? '').split(' ').map((q) => q.split(':').map(Number)).map(([a, b, c, d]) => [w.s + a, b, c, d]), slab = beam('#c3c2b8'), edge = beam('#8298aa'), bar = beam('#aab4b8'), post = beam('#a9bccb'), W = 1.1;
      for (let i = 1; i < p.length; i++) { const [s0, l0, h0] = p[i - 1], [s1, l1, h1] = p[i], n = Math.max(1, Math.round(Math.abs(h1 - h0) / 0.18)), d = Math.hypot(s1 - s0, l1 - l0) || 1, os = ((l1 - l0) / d) * W, ol = (-(s1 - s0) / d) * W, P = (t: number, e: number, y: number) => V(s0 + (s1 - s0) * t + os * e, l0 + (l1 - l0) * t + ol * e, h0 + (h1 - h0) * t + y);
        slab.add(P(0, 0, -0.2), P(1, 0, -0.2), W * 2, 0.25); if (h1 !== h0) for (let k = 0; k < n; k += 2) slab.add(P(k / n, -1, 0), P(k / n, 1, 0), 0.3, 0.16);
        for (const e of [-1, 1]) { (h0 === 0 ? slab : edge).add(P(0, e, -0.1), P(1, e, -0.1), 0.12, 0.5); for (const y of [0.55, 1.1]) bar.add(P(0, e, y), P(1, e, y), 0.05); const m = Math.max(2, Math.round(d / 1.5)); for (let k = 0; k <= m; k++) bar.add(P(k / m, e, 0), P(k / m, e, 1.1), 0.04); } if (h1 > 3 && i < p.length - 1 && p[i][3] !== 0) post.add(V(s1, l1, -0.5), V(s1, l1, h1 - 0.3), 0.6); }
      flush();
    },
    // 가로등 기둥에 단 파란 둥근 자전거·보행 표지와, 길 쪽으로 내민 흰 주의 표지(69)
    'lamp-sign': (w) => { hang(w.s, w.lat, board(signTexture(256, 256, '#e9ebea', (c) => { c.fillStyle = '#1f5fb4'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 9; for (const x of [70, 132]) { c.beginPath(); c.arc(x, 168, 26, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(70, 168); c.lineTo(94, 124); c.lineTo(122, 124); c.stroke(); c.beginPath(); c.arc(184, 84, 14, 0, 7); c.fill(); c.fillRect(174, 102, 20, 76); }), 0.62, 0.62), 0, 2.5, 0.16);
      place(w.s, w.lat, [box(1.7, 0.05, 0.05, '#a7adae', T(-0.8, 3.95, 0.1)), box(1.15, 0.75, 0.05, '#f0efe9', T(-1.1, 3.5, 0.12)), tint(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 3), '#d2622a', T(-1.36, 3.52, 0.16, 0, -Math.PI / 2)), tint(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 3), '#c3272b', T(-0.84, 3.58, 0.16, 0, Math.PI / 2)), tint(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 3), '#f1efe8', T(-0.84, 3.58, 0.165, 0, Math.PI / 2))]); },
    // 찻길에 길게 늘여 쓴 흰 글자. text 는 글|폭|길이|각도
    'road-text': (w) => { const [t = '', a = '2.6', b = '5', deg = '0'] = (w.text ?? '').split('|'), W = +a, H = +b, tex = canvasTexture(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.fillStyle = '#e4e4de'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(256, 270); c.font = `700 400px ${FONT}`; const m = c.measureText(t).width; c.scale(500 / m, 1.2); c.fillText(t, 0, 0); c.restore(); }), m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 })); m.receiveShadow = true; m.geometry.rotateX(-Math.PI / 2); m.geometry.rotateY((+deg * Math.PI) / 180); hang(w.s, w.lat, m, 0, 0.175, 0); },
    // 갈색 나무 난간을 꺾은선으로. text 는 [노선 거리 차,옆 거리] 를 띄어 쓴 점들
    'plank-fence': (w) => { const c = beam('#5b3a28'); line(w, 2, (a, b, last) => { for (const q of last ? [a, b] : [a]) c.add(V(q[0], q[1], -0.3), V(q[0], q[1], 1.22), 0.13); for (const h of [0.34, 0.6, 0.86, 1.15]) c.add(V(a[0], a[1], h), V(b[0], b[1], h), 0.05, 0.11); }); },
    // 흰 철망 울타리를 꺾은선으로
    'mesh-line': (w) => { const c = beam('#d9dbd7'); line(w, 2.4, (a, b, last) => { for (const q of last ? [a, b] : [a]) c.add(V(q[0], q[1], -0.2), V(q[0], q[1], 1.9), 0.08); for (const h of [0.2, 0.7, 1.2, 1.85]) c.add(V(a[0], a[1], h), V(b[0], b[1], h), 0.035); for (let k = 1; k < 8; k++) { const p = V(a[0], a[1], 0.2).lerp(V(b[0], b[1], 0.2), k / 8), q = p.clone(); q.y += 1.65; c.add(p, q, 0.016); } }); },
    // 굽은 길의 가장자리 줄. text 는 plank-fence 와 같다. lat 이 1 이면 줄 대신 연석
    'edge-line': (w) => { const kerb = w.lat === 1, c = beam(kerb ? '#a7a59d' : '#d6d4cb'); line(w, 1.5, (a, b) => (kerb ? c.add(V(a[0], a[1], 0.08), V(b[0], b[1], 0.08), 0.18, 0.42) : c.add(V(a[0], a[1], 0.2), V(b[0], b[1], 0.2), 0.12, 0.03))); },
    // 찻길 가운데의 검정·노랑 봉과 줄
    median: (w, to) => { const a = beam('#2a2c2d'), y = beam('#d8ab22'); for (let s = w.s; s < to; s += 3) { const v = V(s, w.lat, 0); a.add(v, V(s, w.lat, 0.95), 0.13); for (const h of [0.45, 0.72]) y.add(V(s, w.lat, h), V(s, w.lat, h + 0.1), 0.14); if (s + 3 < to) for (const h of [0.4, 0.62, 0.86]) a.add(V(s, w.lat, h), V(s + 3, w.lat, h), 0.045); } flush(); },
    // 갑문: 노선과 나란한 콘크리트 두 벽과 문짝. 물길은 벽 사이에 따로 깐다. text 는 물길 폭
    lock: (w, to) => {
      const W = parseFloat(w.text ?? '18'), L = to - w.s, m = (w.s + to) / 2, top = 7.6 - (Y(m, w.lat) - water), g: THREE.BufferGeometry[] = [box(W + 0.4, 0.2, L, '#3f5148', T(0, Math.max(top - 2.4, 0.35), 0))];
      for (const e of [-1, 1]) { g.push(box(5, 8, L, '#b3afa3', T(e * (W / 2 + 2.5), top - 4, 0)), box(0.08, 0.06, L, '#dfe1dd', T(e * (W / 2 + 0.3), top + 1.1, 0)), box(0.08, 0.06, L, '#dfe1dd', T(e * (W / 2 + 0.3), top + 0.6, 0))); for (let z = -L / 2 + 2; z < L / 2; z += 4) g.push(box(0.08, 1.1, 0.08, '#dfe1dd', T(e * (W / 2 + 0.3), top + 0.55, z))); }
      for (const z of [-L / 2 + 10, L / 2 - 28]) { g.push(box(W, 5, 1.4, '#4f6b76', T(0, top - 1.4, z)), box(W, 0.12, 1.8, '#c3c8c6', T(0, top + 1.1, z))); for (const e of [-1, 1]) g.push(box(5, 3.4, 9, '#c9c6bb', T(e * (W / 2 + 3), top + 1.7, z)), box(5.4, 0.3, 9.4, '#8f9290', T(e * (W / 2 + 3), top + 3.5, z))); }
      place(m, w.lat, g);
    },
    // 비탈을 곧게 오르는 콘크리트 계단과 짧은 나무 난간
    'wood-steps': (w) => { const e = Math.sign(w.lat), g: THREE.BufferGeometry[] = [], y0 = Y(w.s, w.lat); for (let k = 0; k < 30; k++) { const x = e * k * 0.42, y = Math.max(k * 0.2, Y(w.s, w.lat + x) - y0 + 0.12); g.push(box(0.46, 0.34, 1.8, '#a7a297', T(x, y - 0.08, 0))); } for (const z of [-1.05, 1.05]) for (let k = 0; k < 3; k++) g.push(box(0.1, 1.1, 0.1, '#6a4a33', T(e * k * 0.8, 0.5 + k * 0.38, z))); for (const z of [-1.05, 1.05]) for (const h of [0.5, 0.95]) g.push(box(1.9, 0.1, 0.06, '#6a4a33', T(e * 0.8, h + 0.36, z, 0, 0, e * 0.44))); place(w.s, w.lat, g); },
  };
}
