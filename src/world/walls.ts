import { at } from '../core/at';
import * as THREE from 'three';
import { discard, use } from '../core/shelf';
import type { TerrainField } from '../core/terrain-field';
import type { WaysideDef } from '../sections/types';
import { sharedNoise } from './weather';

/** 되풀이해 쓰는 담과 벽. 길이와 높이는 부르는 쪽이 정하고, 무늬는 m 단위로 붙어서 길이를 늘려도 늘어나지 않는다.
 *  모양은 면 몇 장뿐이고 줄눈, 돌, 벗겨진 칠, 블록 구멍, 아치 속은 무늬와 셰이더가 그린다. 무늬는 scripts/assets/wall_tex.py 가 만든다 */
export type WallLook = /** 회색 시멘트 블록 40×20cm */ 'block' | /** 붉은 벽돌 */ 'brick' | /** 둥근 막돌을 쌓은 담 */ 'rubble' | /** 네모나게 다듬은 돌 */ 'ashlar' | /** 칠한 콘크리트. 군데군데 벗겨진다 */ 'paint' | /** 구멍 난 블록 벽 */ 'lattice' | /** 시멘트를 바른 낡은 담 */ 'daub';
export interface WallSpec {
  look: WallLook; /** 높이(m). 여러 개 적으면 처음부터 끝까지 고르게 나눈 자리의 높이 */ h: number | number[];
  /** 담의 평균색. 적지 않으면 참고 자료에서 읽은 기본색 */ tone?: string; /** 이끼의 양 0~1 */ moss?: number;
  /** paint 는 칠이 벗겨진 정도, daub 는 얼룩의 짙기 0~1. 기본 1 */ worn?: number;
  /** 윗면 덮개. slab 은 얇은 덮개돌, lip 은 앞으로 나온 두꺼운 윗단(칠한 담). 적지 않으면 block 은 slab, paint 는 lip */ cap?: 'slab' | 'lip' | 'none'; capTone?: string;
  /** 맨 윗줄의 블록을 눕혀 네모 구멍이 보인다(새재 198) */ cores?: boolean;
  /** 1m 오를 때 뒤로 물러나는 거리 */ lean?: number; thick?: number;
  /** 담 위에 벽돌 기둥과 쇠창살을 세운다(새재 202) */ grille?: boolean;
  /** 밑에 어두운 돌 아치를 줄지어 낸다(새재 236). every 간격, w 폭, foot 바닥, spring 아치가 휘기 시작하는 높이 */ arch?: { every: number; w: number; foot: number; spring: number };
  /** 벽을 뚫은 네모 통로. at 은 from 에서 잰 가운데 */ gate?: { at: number; w: number; h: number };
}
export type Masonry = Extract<WaysideDef, { kind: 'masonry' }>;
/** 벽 밑동의 점. x·y·z 는 길 쪽 면의 바닥, (nx, nz) 는 길에서 멀어지는 쪽의 단위 벡터, s 는 무늬를 맞추는 거리(m) */
export interface WallFoot { x: number; y: number; z: number; nx: number; nz: number; s: number }

const LAYER: Record<WallLook, number> = { block: 0, brick: 1, rubble: 2, ashlar: 3, paint: 4, lattice: 5, daub: 6 };
const TONE: Record<WallLook, string> = { block: '#6c706a', brick: '#64443a', rubble: '#54554a', ashlar: '#66665e', paint: '#d8a545', lattice: '#544a45', daub: '#8b826c' };
const BAY = 3.6, POST = 0.55;

export interface WallKit { mat: THREE.Material; bars: THREE.Material; all: { dispose(): void }[] }
let loading: Promise<WallKit> | null = null;
/** 담이 있는 조각을 처음 만들 때 한 번만 받는다. small 이면 그림을 절반 크기로 줄여 그래픽 메모리를 아낀다 */
export function loadWallKit(base: string, small = false) { const p = (loading ??= load(base, small).catch((e) => { loading = null; throw e; })); use('walls', (keep) => { loading = null; discard(p, (q) => q.all)(keep); }); return p; }

/** 위아래로 n 칸을 쌓은 그림을 칸마다 따로 되풀이할 수 있게 나눈다 */
export async function layers(url: string, srgb: boolean, small: boolean, n = Object.keys(LAYER).length) {
  const img = new Image(); img.crossOrigin = 'anonymous'; /* 다른 주소에서 받아도 그림을 읽을 수 있게 */ img.src = at(url); await img.decode(); const k = small ? 2 : 1, w = img.width / k, h = img.height / k / n, c = document.createElement('canvas'); c.width = w; c.height = h * n;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, w, h * n); const src = g.getImageData(0, 0, w, h * n).data, data = new Uint8Array(src.length);
  for (let q = 0; q < n; q++) for (let y = 0; y < h; y++) data.set(src.subarray((q * h + h - 1 - y) * w * 4, (q * h + h - y) * w * 4), (q * h + y) * w * 4);
  const t = new THREE.DataArrayTexture(data, w, h, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
async function load(base: string, small: boolean): Promise<WallKit> { const [c, n] = await Promise.all([layers(`${base}tex/wall_c.webp`, true, small), layers(`${base}tex/wall_n.webp`, false, small)]), mat = material(c, n, false), bars = material(c, n, true); return { mat, bars, all: [c, n, mat, bars] }; }

/** uv: 길을 따라간 거리와, 담 꼭대기에서 잰 높이(아래로 음수). aw: 무늬 칸, 담 높이, 이끼, 부위. ax: 아치 */
const FACE = 0, CAPPED = 1, CORES = 2, CAP = 3, GRILLE = 4, ARCH = 5;
/** 창살만 비치는 재질로 따로 둔다. 비침이 섞이면 가려진 면까지 다 칠하느라 느려진다 */
function material(color: THREE.Texture, normal: THREE.Texture, bars: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: bars }); m.customProgramCacheKey = () => (bars ? 'masonry-bars' : 'masonry');
  if (bars) m.defines = { ...m.defines, BARS: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWc: { value: color }, uWn: { value: normal }, uNz: { value: sharedNoise() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aw; attribute vec4 ax; varying vec2 vQ; varying vec4 vAw; varying vec4 vAx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv; vAw = aw; vAx = ax;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vQ; varying vec4 vAw; varying vec4 vAx; uniform mediump sampler2DArray uWc, uWn; uniform sampler2D uNz; vec3 wT, wB, wM = vec3(0.5, 0.5, 1.0); float wKeep = 1.0;
      float slot(vec2 p) { vec2 q = abs(vec2(fract(p.x / 0.2) - 0.5, 0.0) * 0.2 + vec2(0.0, p.y + 0.1)) - vec2(0.044, 0.046); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.022; }
      // 아치 안이면 음수. x 는 아치 가운데에서, y 는 바닥에서 잰다
      float fall(float a, float b, float x) { return 1.0 - smoothstep(b, a, x); } // a 에서 0, b 까지 내려가며 1
      float vault(vec2 p, float r, float y0) { return p.y > y0 ? length(p - vec2(0.0, y0)) - r : abs(p.x) - r; }`)
      .replace('#include <color_fragment>', `{
        int part = int(vAw.w + 0.5); vec2 p = vQ; float down = -p.y, up = p.y + vAw.y;
        { vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), n_ = normalize(vNormal); vec2 s0 = dFdx(vQ), s1 = dFdy(vQ); vec3 p1 = cross(e1, n_), p0 = cross(n_, e0); wT = p1 * s0.x + p0 * s1.x; wB = p1 * s0.y + p0 * s1.y; wT *= inversesqrt(max(dot(wT, wT), 1e-12)); wB *= inversesqrt(max(dot(wB, wB), 1e-12)); }
        vec3 look = normalize(-vViewPosition); float into = max(0.12, abs(dot(look, normalize(vNormal)))); vec2 slide = vec2(dot(look, wT), dot(look, wB)) / into; // 면 안으로 1m 들어갈 때 옆으로 가는 거리
        #ifdef BARS
        { // 쇠창살: 테두리, 세로살 20cm 마다, 위아래의 가로살
          vec2 q = vec2(mod(p.x, ${BAY.toFixed(1)}) - ${(BAY / 2).toFixed(1)}, up), f = fwidth(p) + 1e-5; float hw = ${((BAY - POST) / 2).toFixed(3)};
          #define BAR(d, r, f_) clamp((r - abs(d)) / f_ + 0.5, 0.0, 1.0) * min(1.0, 2.0 * r / f_ + 0.15)
          float v_ = BAR((fract(q.x / 0.2) - 0.5) * 0.2, 0.013, f.x), h_ = max(max(BAR(q.y - 0.09, 0.016, f.y), BAR(q.y - 0.22, 0.012, f.y)), max(BAR(q.y - vAw.y + 0.26, 0.012, f.y), BAR(q.y - vAw.y + 0.13, 0.016, f.y))), e_ = BAR(abs(q.x) - hw + 0.06, 0.018, f.x);
          diffuseColor.rgb = vec3(0.034, 0.029, 0.023); diffuseColor.a = max(max(v_, h_), e_) * step(0.07, q.y) * step(q.y, vAw.y - 0.11); if (diffuseColor.a < 0.04) discard; wKeep = 0.0; }
        #else
        {
          float lay = floor(vAw.x + 0.5); vec3 t_ = texture(uWc, vec3(p * vec2(0.25, 0.5), lay)).rgb; wM = texture(uWn, vec3(p * vec2(0.25, 0.5), lay)).rgb;
          float worn = vAx.w * mix(0.12, 1.0, smoothstep(0.50, 0.66, texture2D(uNz, vec2(p.x * 0.047, p.y * 0.13 + 0.6)).g)); // 벗겨진 얼룩은 4m 마다 되풀이되니 드문드문만 남긴다
          if (part != ${ARCH}) t_ = mix(vec3(0.296), t_, lay > 5.5 ? vAx.w : wM.b + (1.0 - wM.b) * worn); vec3 rel = t_ / 0.296, tone = vColor.rgb; float big = texture2D(uNz, p * vec2(0.071, 0.11) + 0.37).r, mid = texture2D(uNz, p * 0.43).g, run = texture2D(uNz, vec2(p.x * 0.31, down * 0.021)).g;
          vec3 c = mix(mix(vec3(0.25, 0.24, 0.22), tone, 0.35), tone, part == ${ARCH} ? wM.b : mix(1.0, wM.b, worn)) * rel;
          c *= 0.80 + 0.40 * big + 0.16 * (mid - 0.5);
          if (part != ${CAP}) { // 위에서 흘러내린 검은 물자국과 밑동의 흙때
            c *= 1.0 - 0.50 * (lay > 3.5 && lay < 4.5 ? clamp(vAx.w * 5.0, 0.0, 1.0) : 1.0) * smoothstep(0.46, 0.66, run) * exp(-max(down, 0.0) * 1.5); /* 새로 칠한 벽(worn 0.2 아래)은 물자국도 옅다 */ c = mix(c, vec3(0.105, 0.088, 0.055), 0.42 * fall(0.16 + 0.22 * mid, 0.0, up)); if (part == ${CAPPED} || part == ${CORES}) c *= 1.0 - 0.6 * fall(vAx.z + 0.08, vAx.z, down);
          } else c = mix(c, c * vec3(0.42, 0.40, 0.36), smoothstep(0.50, 0.72, mid * 0.6 + big * 0.4)); 
          if (part == ${CORES} && down < 0.2) { float f = fwidth(p.x) + 1e-5, d = slot(p), k = clamp(0.5 - d / f, 0.0, 1.0), deep = clamp(0.5 - slot(p + slide * 0.12) / max(f, 0.004), 0.0, 1.0); c = mix(c, mix(c * 0.30, vec3(0.006), deep), k * step(-0.2, p.y)); }
          float arch_ = 0.0;
          if (part == ${ARCH}) { // 아치: 눈길이 벽 안으로 들어가다 닿는 데를 찾아, 안쪽 벽은 어둡게, 깊은 곳은 검게 칠한다
            float ev = vAx.x, r = vAx.y * 0.5, y0 = vAx.w - vAx.z; vec2 q = vec2(mod(p.x, ev) - ev * 0.5, up - vAx.z); float d = vault(q, r, y0), f = fwidth(p.x) + fwidth(p.y) + 1e-5, in_ = clamp(0.5 - d / f, 0.0, 1.0) * step(0.0, q.y);
            float ring = fall(0.30, 0.27, d) * step(0.0, d) * step(0.0, q.y), a_ = atan(q.y - y0, q.x), jn = q.y > y0 ? abs(fract(a_ * 3.5) - 0.5) / 3.5 * r : abs(fract(q.y / 0.32) - 0.5) * 0.32; // 테두리 돌
            c = mix(c, tone * (1.25 + 0.5 * (mid - 0.5)) * (0.45 + 0.55 * smoothstep(0.0, 0.03, min(jn, abs(d - 0.28)))), ring * (1.0 - smoothstep(0.08, 0.3, f)));
            if (in_ > 0.0) { float z = 1.4; for (int i = 1; i <= 12; i++) { float t = float(i) * 0.12; vec2 w = q + slide * t; if (vault(w, r, y0) > 0.0 || w.y < 0.0) { z = t; break; } } arch_ = in_; c = mix(c, z > 1.39 ? vec3(0.004) : tone * (0.55 + 0.5 * mid) * exp(-z * 2.6) * 0.6, in_); wM = mix(wM, vec3(0.5, 0.5, 1.0), in_); }
          }
          float wet = vAw.z * (1.0 - arch_), seam = 1.0 - clamp(dot(rel, vec3(0.4)), 0.0, 1.0), g_ = smoothstep(0.80 - wet * 0.50, 0.98 - wet * 0.50, texture2D(uNz, p * 0.23 + 0.11).g * 0.62 + texture2D(uNz, p * 0.9).r * 0.34 + seam * 0.35 + 0.16 * fall(0.8, 0.0, up)); // 이끼는 틈과 밑동부터 낀다
          c = mix(c, vec3(0.066, 0.096, 0.018) * (0.55 + 0.7 * dot(rel, vec3(0.333)) + 0.6 * (mid - 0.5)), g_ * step(0.001, wet) * 0.88);
          diffuseColor.rgb = c; diffuseColor.a = 1.0;
        }
        #endif
        }`)
      .replace('#include <normal_fragment_maps>', '{ vec2 nm = wM.xy * 2.0 - 1.0; normal = normalize(normal + (wT * nm.x + wB * nm.y) * 1.15 * wKeep); }');
  };
  return m;
}

/** 벽을 세운다. 밑동의 점을 길을 따라 차례로 주면 된다(간격은 4m 안팎이면 넉넉하고, 곧은 곳은 알아서 성기게 줄인다) */
export function wallMeshes(kit: WallKit, feet: WallFoot[], spec: WallSpec): THREE.Mesh[] {
  const far = Math.floor(feet[0].s / 612) * 612; feet = feet.map((q) => ({ ...q, s: q.s - far })); // 무늬의 자리를 작은 수로 줄인다. 노선 거리(수만 m)를 그대로 쓰면 그래픽 카드에서 7mm 씩 튄다. 612m 는 무늬 4m, 기둥 3.6m, 아치 3.4m 의 공배수
  const L0 = feet[0].s, L1 = feet[feet.length - 1].s, hs = [spec.h].flat(), H = (s: number) => { const f = Math.min(hs.length - 1, Math.max(0, ((s - L0) / (L1 - L0 || 1)) * (hs.length - 1))), i = Math.min(hs.length - 2, Math.floor(f)); return hs.length < 2 ? hs[0] : hs[i] + (hs[i + 1] - hs[i]) * (f - i); };
  const at = (s: number): WallFoot => { let i = 1; while (i < feet.length - 1 && feet[i].s < s) i++; const a = feet[i - 1], b = feet[i], t = (s - a.s) / (b.s - a.s || 1), q = (k: keyof WallFoot) => a[k] + (b[k] - a[k]) * t, l = Math.hypot(q('nx'), q('nz')) || 1; return { x: q('x'), y: q('y'), z: q('z'), nx: q('nx') / l, nz: q('nz') / l, s }; };
  // 곧은 곳의 점은 뺀다. 5cm 넘게 벗어나거나 높이가 여러 개면 남긴다
  let line = [feet[0]]; for (let i = 1, a = 0; i < feet.length; i++) { const last = i === feet.length - 1; let ok = !last && feet[i + 1].s - feet[a].s < 24; if (ok) for (let k = a + 1; k <= i && ok; k++) { const A = feet[a], B = feet[i + 1], t = (feet[k].s - A.s) / (B.s - A.s); ok = Math.hypot(A.x + (B.x - A.x) * t - feet[k].x, A.y + (B.y - A.y) * t - feet[k].y, A.z + (B.z - A.z) * t - feet[k].z) < 0.05 && Math.abs(H(A.s) + (H(B.s) - H(A.s)) * t - H(feet[k].s)) < 0.03; } if (!ok) { line.push(feet[i]); a = i; } }
  const g0 = spec.gate ? L0 + spec.gate.at - spec.gate.w / 2 : 0, g1 = spec.gate ? g0 + spec.gate.w : 0; if (spec.gate) line = [...line.filter((q) => Math.abs(q.s - g0) > 0.2 && Math.abs(q.s - g1) > 0.2), at(g0), at(g1)].sort((a, b) => a.s - b.s);
  const O = feet[0], lay = LAYER[spec.look], lean = spec.lean ?? 0, D = spec.thick ?? (spec.look === 'paint' ? 0.28 : 0.2), moss = spec.moss ?? 0, cap = spec.cap ?? (spec.look === 'block' ? 'slab' : spec.look === 'paint' ? 'lip' : 'none'), tone = new THREE.Color(spec.tone ?? TONE[spec.look]), capTone = new THREE.Color(spec.capTone ?? (spec.look === 'paint' ? tone.clone().lerp(new THREE.Color('#e8d6b4'), 0.35) : tone.clone().multiplyScalar(0.9)));
  const lipD = cap === 'lip' ? 0.07 : 0.03, lipH = cap === 'lip' ? 0.18 : 0.06, part = spec.arch ? ARCH : spec.cores ? CORES : cap === 'none' && !spec.grille ? FACE : CAPPED, back = lean ? 0.3 : D;
  const pack = () => ({ pos: [] as number[], nor: [] as number[], uv: [] as number[], aw: [] as number[], ax: [] as number[], col: [] as number[], idx: [] as number[] }); type Pack = ReturnType<typeof pack>; const solid = new Map<number, Pack>(), bars = new Map<number, Pack>(), side = Math.sign((line[1].x - O.x) * O.nz - (line[1].z - O.z) * O.nx) || 1;
  const chunk = (m: Map<number, Pack>, s: number) => { const k = Math.floor((s - L0) / 120); let c = m.get(k); if (!c) m.set(k, (c = pack())); return c; };
  /** 네모 한 장. 꼭짓점은 (자리, 벽에서 물러난 거리, 땅에서 잰 높이, 무늬의 가로·세로) */
  type P = [q: WallFoot, u: number, v: number, a: number, b: number];
  const quad = (c: Pack, A: P, B: P, C: P, E: P, layer: number, H_: number, part: number, col: THREE.Color, wet: number) => {
    const n = c.pos.length / 3, w = [A, B, C, E].map(([q, u, v]) => new THREE.Vector3(q.x - O.x + q.nx * u, q.y - O.y + v, q.z - O.z + q.nz * u)), N = new THREE.Vector3().subVectors(w[1], w[0]).cross(new THREE.Vector3().subVectors(w[2], w[0])).normalize(); if (side > 0) N.negate(); const a = spec.arch;
    [A, B, C, E].forEach((p, i) => { c.pos.push(w[i].x, w[i].y, w[i].z); c.nor.push(N.x, N.y, N.z); c.uv.push(p[3], p[4]); c.aw.push(layer, H_, wet, part); c.ax.push(a?.every ?? 0, a?.w ?? 0, a ? a.foot : cap === 'lip' ? lipH : 0, a?.spring ?? spec.worn ?? 1); c.col.push(col.r, col.g, col.b); }); c.idx.push(...(side > 0 ? [n, n + 2, n + 1, n, n + 3, n + 2] : [n, n + 1, n + 2, n, n + 2, n + 3]));
  };
  /** 길을 따라 이은 띠. 단면의 두 점 (u0, v0) → (u1, v1) 은 길 쪽에서 볼 때 아래에서 위로, 앞에서 뒤로 적는다 */
  const strip = (a: WallFoot, b: WallFoot, f: (h: number) => [number, number, number, number], y: (h: number) => [number, number], layer: number, part: number, col = tone, H_?: number, wet = moss, m = solid) => { const ha = H(a.s), hb = H(b.s), [u0, v0, u1, v1] = f(ha), [w0, x0, w1, x1] = f(hb), [y0, y1] = y(ha), [z0, z1] = y(hb); quad(chunk(m, (a.s + b.s) / 2), [a, u0, v0, a.s, y0], [b, w0, x0, b.s, z0], [b, w1, x1, b.s, z1], [a, u1, v1, a.s, y1], layer, H_ ?? (ha + hb) / 2, part, col, wet); };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], through = spec.gate && a.s > g0 - 0.05 && b.s < g1 + 0.05 ? spec.gate.h : -0.5;
    strip(a, b, (h) => [lean * Math.max(0, through), through, lean * h, h], (h) => [through - h, 0], lay, part);
    if (spec.look === 'block' && spec.grille) { // 블록 위의 벽돌 띠
      strip(a, b, (h) => [-0.02, h, -0.02, h + 0.26], () => [-0.26, 0], LAYER.brick, FACE, new THREE.Color('#573a31'), 9, 0); strip(a, b, (h) => [-0.02, h + 0.26, D + 0.02, h + 0.26], () => [0, D], LAYER.paint, CAP, new THREE.Color('#573a31'), 9, 0); strip(a, b, (h) => [D, h + 0.26, D, through], (h) => [0, through - h - 0.26], lay, FACE);
    } else {
      if (cap !== 'none') { strip(a, b, (h) => [lean * h - lipD, h - (cap === 'lip' ? lipH : 0), lean * h - lipD, h + (cap === 'lip' ? 0 : lipH)], () => [-lipH, 0], LAYER.paint, CAP, capTone, 9, 0); strip(a, b, (h) => [lean * h - lipD, h - (cap === 'lip' ? lipH : 0), lean * h, h - (cap === 'lip' ? lipH : 0)], () => [0, lipD], LAYER.paint, CAP, capTone, 9, 0); }
      const top = cap === 'slab' ? lipH : 0; strip(a, b, (h) => [lean * h - (cap === 'none' ? 0 : lipD), h + top, lean * h + back + (cap === 'none' ? 0 : lipD), h + top], () => [0, back + lipD * 2], cap === 'none' ? lay : LAYER.paint, CAP, cap === 'none' ? tone : capTone, 9, moss);
      if (!lean) strip(a, b, (h) => [D, h + top, D, through], (h) => [0, through - h], lay, FACE);
    }
  }
  for (const q of [line[0], line[line.length - 1]]) { const h = H(q.s), c = chunk(solid, q === line[0] ? L0 + 0.01 : L1 - 0.01); quad(c, [q, 0, -0.5, 0, -h - 0.5], [q, lean * h + back, -0.5, back, -h - 0.5], [q, lean * h + back, h, back, 0], [q, lean * h, h, 0, 0], lay, h, FACE, tone, moss); }
  if (spec.grille) { // 붉은 벽돌 기둥과 그 사이의 창살. 기둥은 창살 무늬와 같은 3.6m 눈금에 선다
    const red = new THREE.Color('#573a31'), stone = new THREE.Color('#6e645c'), tall = 0.95;
    for (let s = Math.ceil(L0 / BAY) * BAY; s <= L1 + 0.01; s += BAY) {
      const c = chunk(solid, Math.min(s, L1 - 0.01)), a = at(Math.max(L0, s - POST / 2)), b = at(Math.min(L1, s + POST / 2)), y0 = H(s) + 0.26, y1 = y0 + tall, box = (d: number, v0: number, v1: number, layer: number, col: THREE.Color, w: number) => { const A = at(Math.max(L0, a.s - w)), B = at(Math.min(L1, b.s + w)), f = (P0: P, P1: P, P2: P, P3: P) => quad(c, P0, P1, P2, P3, layer, 9, FACE, col, 0); f([A, -d, v0, A.s, v0 - v1], [B, -d, v0, B.s, v0 - v1], [B, -d, v1, B.s, 0], [A, -d, v1, A.s, 0]); f([B, -d, v0, 0, v0 - v1], [B, D + d, v0, D + d * 2, v0 - v1], [B, D + d, v1, D + d * 2, 0], [B, -d, v1, 0, 0]); f([A, D + d, v0, 0, v0 - v1], [A, -d, v0, D + d * 2, v0 - v1], [A, -d, v1, D + d * 2, 0], [A, D + d, v1, 0, 0]); f([B, D + d, v0, A.s, v0 - v1], [A, D + d, v0, B.s, v0 - v1], [A, D + d, v1, B.s, 0], [B, D + d, v1, A.s, 0]); f([A, -d, v1, A.s, 0], [B, -d, v1, B.s, 0], [B, D + d, v1, B.s, D], [A, D + d, v1, A.s, D]); };
      box(0.03, y0, y1, LAYER.brick, red, 0); box(0.06, y1, y1 + 0.07, LAYER.paint, stone, 0.03);
      const e = s + BAY; if (e <= L1 + 0.01) { const A = at(s + POST / 2), B = at(e - POST / 2), y = (h: number) => h + 0.26; quad(chunk(bars, (A.s + B.s) / 2), [A, D / 2, y(H(A.s)), A.s, -tall], [B, D / 2, y(H(B.s)), B.s, -tall], [B, D / 2, y(H(B.s)) + tall, B.s, 0], [A, D / 2, y(H(A.s)) + tall, A.s, 0], 0, tall, GRILLE, red, 0); }
    }
  }
  return [solid, bars].flatMap((m, k) => [...m.values()].map((c) => {
    const g = new THREE.BufferGeometry(), set = (n: string, a: number[], z: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, z)); set('position', c.pos, 3); set('normal', c.nor, 3); set('uv', c.uv, 2); set('aw', c.aw, 4); set('ax', c.ax, 4); set('color', c.col, 3); g.setIndex(c.idx); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, k ? kit.bars : kit.mat); o.position.set(O.x, O.y, O.z); o.castShadow = !k; o.receiveShadow = true; return o;
  }));
}

/** 길을 따라 s = from~to 에 선 담의 밑동. lat 은 길 쪽 면의 옆 거리, base 는 이 조각이 노선에서 시작하는 거리 */
export function wallFeet(field: TerrainField, from: number, to: number, lat: (s: number) => number, base = 0, y?: (s: number, lat: number) => number): WallFoot[] {
  const { route } = field, n = Math.max(1, Math.ceil((to - from) / 3)), high = y ?? ((s: number, l: number) => { const p = route.offset(s, l); return route.isBridge(s) ? p.y : field.height(p.x, p.z); });
  return Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n, l = lat(s), p = route.offset(s, l), e = Math.sign(l) || 1; return { x: p.x, y: high(s, l), z: p.z, nx: -p.tz * e, nz: p.tx * e, s: s + base }; });
}

/** 노선마다 따로 만든 자료에서 넘겨주는 담. lat 은 자리마다 달라도 되고, y 로 바닥 높이를 바꿀 수 있다. from 과 to 는 이 조각의 거리 */
export type WallRun = WallSpec & { from: number; to: number; lat: number | ((s: number) => number); y?: (s: number, lat: number) => number };
/** 노선 자료의 masonry 와 more 를 모두 세운다. 하나도 없으면 그림을 받지 않는다 */
export async function buildWalls(field: TerrainField, base: string, small: boolean, keep: Set<unknown>, more: WallRun[] = []) {
  const group = new THREE.Group(), list: WallRun[] = [...(field.data.def.wayside ?? []).filter((w): w is Masonry => w.kind === 'masonry'), ...more].filter((w) => w.to > 0 && w.from < field.route.length); if (!list.length) return group;
  const kit = await loadWallKit(base, small), off = field.data.part?.from ?? 0; for (const x of kit.all) keep.add(x);
  for (const w of list) { const a = Math.max(0, w.from), b = Math.min(field.route.length, w.to); if (b - a > 0.5) group.add(...wallMeshes(kit, wallFeet(field, a, b, typeof w.lat === 'number' ? (s) => (w.lat as number) + (((w as Masonry).lat2 ?? (w.lat as number)) - (w.lat as number)) * Math.min(1, Math.max(0, (s - w.from) / (w.to - w.from))) : w.lat, off, w.y), w)); }
  return group;
}
