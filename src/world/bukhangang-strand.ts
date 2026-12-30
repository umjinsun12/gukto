import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import { own } from '../core/disposer';
import { STRANDS, STRAND_ROCKS } from '../sections/bukhangang.strand';
import { TILTH } from '../sections/bukhangang.tilth';
import type { Route } from '../core/route';
import { merge } from './geo';
import type { SectionData } from '../sections/types';

/** 북한강 강가의 물길과 자갈밭(sections/bukhangang.strand.ts). 2m 칸 자료로 땅의 높이와 물가 줄, 바닥 색, 풀을 비울 자리를 함께 정한다. 좌표가 세계 좌표라 노선을 다듬어도 자리가 바뀌지 않는다 */
const CELL = 2, /** 들 바닥 색 자료(TILTH)의 칸 */ FIELD = 4;
interface Sheet { x: number; z: number; w: number; h: number; /** 0 자료 없음 1 물 2 풀 3~5 맨땅 6 덤불 */ cls: Uint8Array; /** 물가까지의 거리(m). 물이 음수 */ edge: Float32Array; /** 자료 끝까지의 거리(m) */ rim: Float32Array; /** 맨땅의 정도 0~1 */ bare: Float32Array; soft: Float32Array }
let sheets: Sheet[] | null = null;
function open(): Sheet[] {
  if (sheets) return sheets;
  return (sheets = STRANDS.map(({ x, z, w, h, cells }) => {
    const n = w * h, cls = new Uint8Array(n), wet = new Float32Array(n).fill(60), dry = new Float32Array(n).fill(60), rim = new Float32Array(n).fill(60), bare = new Float32Array(n); let k = 0;
    for (const [, c, v] of cells.matchAll(/([0-9a-z]*)([.WA-E])/g)) { const e = k + (c ? parseInt(c, 36) : 1), q = '.WABCDE'.indexOf(v); if (q) cls.fill(q, k, e); k = e; }
    for (let i = 0; i < n; i++) { const c = cls[i]; if (!c) rim[i] = 0; else if (c === 1) wet[i] = 0; else dry[i] = 0; bare[i] = c > 2 && c < 6 ? [0.3, 0.65, 1][c - 3] : c === 1 ? 0.75 : 0; }
    // 57.0km: 자료가 시작되는 서쪽 변이 곧은 색 경계로 보이지 않게, 앞의 16~40m 를 들쭉날쭉하게 풀빛으로 옅게 한다
    if (x === 30806) for (let j = 0; j < h; j++) { const end = 14 + 4 * Math.sin(j * 0.21) + 3 * Math.sin(j * 0.53 + 1.3); for (let i = 0; i < end; i++) if (cls[j * w + i] !== 1) bare[j * w + i] *= Math.min(1, Math.max(0, (i - end * 0.35) / (end * 0.65))); }
    for (const d of [wet, dry, rim]) spread(d, w, h);
    const edge = new Float32Array(n); for (let i = 0; i < n; i++) edge[i] = (wet[i] - dry[i]) + (wet[i] > 0 ? -CELL / 2 : CELL / 2);
    return { x, z, w, h, cls, edge, rim, bare, soft: blur(bare, w, h, 3) };
  }));
}
/** 0 인 칸까지의 거리(m)를 온 칸에 퍼뜨린다 */
function spread(d: Float32Array, w: number, h: number) {
  const a = CELL, b = CELL * Math.SQRT2, get = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 60 : d[j * w + i]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = Math.min(d[j * w + i], get(i - 1, j) + a, get(i, j - 1) + a, get(i - 1, j - 1) + b, get(i + 1, j - 1) + b);
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) d[j * w + i] = Math.min(d[j * w + i], get(i + 1, j) + a, get(i, j + 1) + a, get(i + 1, j + 1) + b, get(i - 1, j + 1) + b);
}
function blur(v: Float32Array, w: number, h: number, r: number) {
  const pass = (src: Float32Array, n: number, m: number, step: number, line: number) => { const o = new Float32Array(src.length); for (let j = 0; j < m; j++) { let s = 0; const at = (i: number) => src[j * line + clamp(i, 0, n - 1) * step]; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < n; i++) { o[j * line + i * step] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } return o; };
  return pass(pass(v, w, h, 1, w), h, w, w, 1);
}
export interface StrandAt { edge: number; rim: number; bare: number; soft: number }
export class Strands {
  private constructor(private readonly list: Sheet[], private readonly tilth: typeof TILTH) {}
  static of(data: SectionData): Strands | null {
    if (data.def.id !== 'bukhangang') return null; const { x0, z0, cell, w, h } = data.vector.grid;
    const on = (q: { x: number; z: number; w: number; h: number }, c = CELL) => q.x + q.w * c > x0 && q.x < x0 + w * cell && q.z + q.h * c > z0 && q.z < z0 + h * cell, tilth = TILTH.filter((q) => on(q, FIELD));
    const bars = STRANDS.some((q) => on(q)); return bars || tilth.length ? new Strands(bars ? open().filter((q) => on(q)) : [], tilth) : null;
  }
  at(x: number, z: number): StrandAt | null {
    for (const q of this.list) {
      const u = (x - q.x) / CELL - 0.5, v = (z - q.z) / CELL - 0.5; if (u < 0 || v < 0 || u >= q.w - 1 || v >= q.h - 1) continue;
      const i = Math.floor(u), j = Math.floor(v), k = j * q.w + i, a = u - i, b = v - j; if (!q.cls[k] && !q.cls[k + 1] && !q.cls[k + q.w] && !q.cls[k + q.w + 1]) return null;
      const mix = (d: Float32Array) => lerp(lerp(d[k], d[k + 1], a), lerp(d[k + q.w], d[k + q.w + 1], a), b); return { edge: mix(q.edge), rim: mix(q.rim), bare: mix(q.bare), soft: mix(q.soft) };
    }
    return null;
  }
  /** 물길은 물 밑으로 낮추고, 물가는 완만한 모래톱으로 고친다. 강둑의 높이는 그대로 둔다 */
  ground(q: StrandAt, y: number, water: number) {
    const e = q.edge; let v: number;
    if (e < 0) v = Math.min(y, water - 0.12 - Math.min(2.4, -e * 0.2)); else { const low = water + 0.1 + Math.min(0.5, e * 0.1); v = Math.max(y, low); const top = water + 0.25 + e * 0.17; if (v > top) v = lerp(v, top, clamp(q.soft * 1.3, 0, 1) * smoothstep(26, 14, e)); }
    return lerp(y, v, smoothstep(0, 7, q.rim));
  }
  shore(q: StrandAt, v: number) { return q.rim < 1 ? v : q.edge < 0 ? Math.min(v, q.edge) : Math.max(1.6, Math.min(q.edge, Math.abs(v))); }
  /** 맨자갈 자리라 풀을 비울지. 풀과 자갈의 경계가 흐트러지게 자리마다 문턱을 다르게 둔다 */
  clear(x: number, z: number) { const q = this.at(x, z); if (!q || q.edge < 0) return !!q; const v = Math.sin(Math.floor(x * 1.7) * 12.9898 + Math.floor(z * 1.7) * 78.233) * 43758.5453; return q.bare > 0.3 + 0.55 * (v - Math.floor(v)); }
  /** 15m 칸의 물가 그림도 맞춘다 */
  grid(data: SectionData) {
    if (Strands.done.has(data.vector)) return; Strands.done.add(data.vector); const { x0, z0, cell, w, h } = data.vector.grid;
    for (const s of this.list) for (let j = Math.max(0, Math.floor((s.z - z0) / cell)); j <= Math.min(h - 1, Math.ceil((s.z + s.h * CELL - z0) / cell)); j++) for (let i = Math.max(0, Math.floor((s.x - x0) / cell)); i <= Math.min(w - 1, Math.ceil((s.x + s.w * CELL - x0) / cell)); i++) {
      const q = this.at(x0 + i * cell, z0 + j * cell), c = j * w + i; if (!q || q.rim < 1) continue; data.shore[c] = clamp(Math.round(128 + this.shore(q, data.shore[c] - 128)), 0, 255); if (data.cover) data.cover[c] = q.edge < 0 ? 6 : 0;
    }
  }
  private static readonly done = new WeakSet<object>();
  /** 바닥 색에 쓰는 맨땅 그림. 붉은 값이 맨땅의 정도, 푸른 값이 자료 안쪽(가장자리 8m 에 걸쳐 옅어진다) */
  textures() {
    return this.list.map((q) => { const n = q.w * q.h, a = new Uint8Array(n * 2); for (let i = 0; i < n; i++) if (q.cls[i] && q.rim[i] > 0) { a[i * 2] = Math.round(q.bare[i] * 255); a[i * 2 + 1] = Math.round(clamp(q.rim[i] / 8, 0, 1) * 255); } const t = own(new THREE.DataTexture(a, q.w, q.h, THREE.RGFormat)); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { map: t, uv: new THREE.Vector4(1 / (q.w * CELL), 1 / (q.h * CELL), -q.x / (q.w * CELL), -q.z / (q.h * CELL)) }; }).concat(this.tilth.map(tilthMap));
  }
}
/** 들의 바닥 색: 붉은 값이 흙, 초록 값이 자료 안쪽(가장자리 24m 에 걸쳐 옅어진다), 푸른 값은 이 그림이 들 자료라는 표시, 알파가 짙은 나무 */
function tilthMap({ x, z, w, h, cells }: (typeof TILTH)[number]) {
  const a = new Uint8Array(w * h * 4); let k = 0;
  for (const [, c, v] of cells.matchAll(/([0-9a-z]*)([GSDY])/g)) for (const e = k + (c ? parseInt(c, 36) : 1); k < e; k++) { const i = k % w, j = Math.floor(k / w); a.set([v === 'S' ? 255 : v === 'Y' ? 126 : 0, Math.round(clamp(Math.min(i, j, w - 1 - i, h - 1 - j) / 6, 0, 1) * 255), 255, v === 'D' ? 255 : 0], k * 4); }
  const t = own(new THREE.DataTexture(a, w, h, THREE.RGBAFormat)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { map: t, uv: new THREE.Vector4(1 / (w * FIELD), 1 / (h * FIELD), -x / (w * FIELD), -z / (h * FIELD)) };
}
/** 땅 셰이더에 더하는 말. 사진 재질의 자갈 무늬에 모래색을 입히고, 가장자리는 잡음으로 흐트러뜨린다 */
export const strandGlsl = (n: number) => Array.from({ length: n }, (_, i) => `{ vec2 su_ = vWp.xz * uBarUv${i}.xy + uBarUv${i}.zw; if (min(min(su_.x, su_.y), min(1.0 - su_.x, 1.0 - su_.y))  > 0.0) { if (texture2D(uBar${i}, su_).b > 0.5) {
        /* 들: 겨울 위성 색이 희게 뜬 바닥을 참고 자료의 풀과 푸른 밭, 갈아 놓은 흙 색으로 바꾼다. 길섶 가까이는 심은 풀의 바닥을 그대로 둔다 */
        vec4 ti_ = texture2D(uBar${i}, su_ + (texture2D(uNoise, vWp.xz * 0.031).rg - 0.5) * 5.0 * uBarUv${i}.xy); float tw_ = texture2D(uBar${i}, su_).g * smoothstep(5.0, 16.0, edge) * smoothstep(12.0, 60.0, dist) * smoothstep(0.3, 1.0, vWp.y - uWater) * (1.0 - forest * smoothstep(500.0, 1200.0, dist));
        vec3 tg_ = mix(vec3(0.066, 0.098, 0.034), vec3(0.1, 0.128, 0.048), smoothstep(0.38, 0.62, n2.g * 0.6 + n1.r * 0.4)), ts_ = mix(vec3(0.17, 0.126, 0.082), vec3(0.245, 0.185, 0.122), smoothstep(0.36, 0.64, n2.r * 0.6 + n3.g * 0.4));
        vec3 tc_ = mix(mix(tg_, ts_, smoothstep(0.35, 0.65, ti_.r)), vec3(0.045, 0.066, 0.024), ti_.a * 0.8) * (0.86 + 0.28 * n3.r); col = mix(col, tc_, tw_ * 0.92);
        } else {
        /* 멀리서 쓰는 위성 색이 고가 그늘처럼 짙은 자리는 둘레 풀밭만큼 밝힌다 */
        col += vec3(0.105, 0.115, 0.045) * smoothstep(0.1, 0.03, dot(col, vec3(0.3, 0.6, 0.1))) * smoothstep(40.0, 160.0, dist) * smoothstep(1.7, 5.0, edge) * texture2D(uBar${i}, su_).g;
        float sb_ = texture2D(uBar${i}, su_ + (texture2D(uNoise, vWp.xz * 0.047).rg - 0.5) * 7.0 * uBarUv${i}.xy).r, sn_ = texture2D(uNoise, vWp.xz * vec2(0.31, 0.27)).g;
        sb_ = smoothstep(0.22, 0.86, sb_ + (n3.g - 0.5) * 0.7 + (sn_ - 0.5) * 0.8) * smoothstep(1.7, 3.2, edge);
        if (sb_ > 0.01) { vec3 pa_ = texture(uGa, vec3(vWp.xz * 0.55, 3.0)).rgb, pb_ = texture(uGa, vec3(w2 * 0.12, 3.0)).rgb; float pl_ = dot(mix(pa_, pb_, smoothstep(15.0, 90.0, dist)), vec3(0.34)), up_ = vWp.y - uWater;
          vec3 sc_ = mix(vec3(0.2, 0.154, 0.104), vec3(0.325, 0.258, 0.182), smoothstep(0.34, 0.66, n2.g * 0.5 + n3.r * 0.5)) * (0.55 + 0.45 * clamp(pl_ / 0.2, 0.3, 2.1)); sc_ *= mix(0.55, 1.0, smoothstep(0.05, 0.55, up_)); sc_ = mix(sc_ * vec3(0.3, 0.36, 0.34), sc_, smoothstep(-0.35, 0.05, up_)); col = mix(col, sc_, sb_ * 0.94); } } } }`).join('\n      ');
/** 58.45~59.27km 물가의 바위: 모난 돌을 눌러 땅에 반쯤 묻는다 */
export function strandRocks(route: Route, height: (x: number, z: number) => number): THREE.BufferGeometry | null {
  const g: THREE.BufferGeometry[] = [], tone = new THREE.Color(), rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < STRAND_ROCKS.length; i += 3) {
    const [x, z, r] = STRAND_ROCKS.slice(i, i + 3); if (!route.nearest(x, z, 90)) continue;
    const q = new THREE.IcosahedronGeometry(1, 0), p = q.attributes.position, n = p.count, c = new Float32Array(n * 3), turn = rnd(i) * 6.28, wide = r * (0.95 + rnd(i + 1) * 0.5), deep = r * (0.75 + rnd(i + 2) * 0.4), high = Math.min(0.95, r * (0.42 + rnd(i + 3) * 0.4));
    // 같은 자리의 꼭짓점은 같은 만큼 밀어야 틈이 벌어지지 않는다
    for (let k = 0; k < n; k++) { const a = p.getX(k), b = p.getY(k), d = p.getZ(k), m = 0.78 + 0.44 * rnd(Math.round(a * 50) * 3 + Math.round(b * 50) * 7 + Math.round(d * 50) * 13 + i); p.setXYZ(k, a * m * wide, b * m * high, d * m * deep); }
    q.rotateY(turn); q.translate(x, height(x, z) + high * 0.22, z); q.computeVertexNormals(); q.deleteAttribute('uv');
    tone.setHSL(0.085 + rnd(i + 4) * 0.02, 0.1 + rnd(i + 5) * 0.08, 0.27 + rnd(i + 6) * 0.13); for (let k = 0; k < n; k++) c.set([tone.r, tone.g, tone.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.push(q);
  }
  return g.length ? merge(g) : null;
}
