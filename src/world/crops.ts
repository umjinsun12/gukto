import * as THREE from 'three';
import { discard, use } from '../core/shelf';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { FIELD_PLOTS, inPlot } from '../core/bukhangang-fields';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { NAM_FIELDS } from '../sections/namhangang-fields';
import type { WaysideDef } from '../sections/types';
import { foliageLighting } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { merge } from './geo';
import { KC, kitParts } from './rails';
import { layers } from './walls';
import { sharedNoise } from './weather';

/** 길가의 밭과 논. 길에서 near(기본 25m) 안은 줄지어 심은 모형이고, 그 밖과 먼 곳은 위에서 본 그림을 입힌 바닥이 작물 높이로 이어진다.
 *  모형과 그림은 scripts/assets/crops.py 가 만든다 */
export type CropLook = /** 배추. 줄 사이로 흙이 보인다 */ 'cabbage' | /** 콩이나 고추처럼 무릎 높이의 짙은 초록 */ 'soy' | /** 푸른 벼 */ 'rice' | /** 익은 벼 */ 'ripe';
export interface CropSpec { look: CropLook; /** 색에 곱하는 값(붉은빛, 초록빛, 푸른빛) */ tone?: [number, number, number]; /** 키에 곱하는 값 */ tall?: number; /** 모형을 심는 거리(길 가운데에서 m). 기본 25 */ near?: number; /** 노선과 나란하지 않은 밭의 네 귀 [x, z]: 처음 안쪽, 처음 바깥쪽, 끝 안쪽, 끝 바깥쪽. 이때 from, to 는 길이, lat 은 폭과 모형을 심는 거리에만 쓴다 */ quad?: [number, number][]; /** 길에서 먼 끝이 가까운 끝보다 앞으로 밀린 거리(m). 옆이 기운 밭 */ lean?: number; /** 비스듬한 밭: 끝(to)에서의 양 끝 옆 거리. 적지 않으면 lat 그대로 */ lat2?: [number, number]; /** 앞뒤로 같은 밭이 이어지는지. 이어진 쪽은 가장자리를 내리지 않는다 */ join?: [boolean, boolean] }
type Crop = Extract<WaysideDef, { kind: 'crop' }>;
/** 거리는 이 조각의 m, lat 은 밭의 양 끝 옆 거리 */
export type CropRun = CropSpec & { from: number; to: number; lat: [number, number]; /** 밭둑이 비스듬한 밭: 세계 좌표의 꼭짓점과 두둑이 뻗은 각. 있으면 from, to, lat 은 쓰지 않는다 */ plot?: { p: [number, number][]; turn: number; /** 바닥을 땅에서 띄우는 높이(m). 기본 0.09. 가장자리는 땅에 붙는다 */ up?: number; /** 줄 사이(m). 기본 1.2. 적으면 고랑을 따로 그리지 않고 위에서 본 그림의 줄을 여기에 맞춘다 */ row?: number; /** 포기의 폭에 곱하는 값 */ wide?: number } };
/** 밭 안의 자리 */
const spot = (field: TerrainField, w: CropRun) => { const Q = w.quad, { route } = field; if (!Q) return (s: number, l: number) => route.offset(s, l); const a = w.lat[0], d = w.lat[1] - a || 1, L = w.to - w.from || 1; return (s: number, l: number) => { const u = (s - w.from) / L, v = (l - a) / d, k = [(1 - u) * (1 - v), (1 - u) * v, u * (1 - v), u * v]; return { x: Q[0][0] * k[0] + Q[1][0] * k[1] + Q[2][0] * k[2] + Q[3][0] * k[3], z: Q[0][1] * k[0] + Q[1][1] * k[1] + Q[2][1] * k[2] + Q[3][1] * k[3] }; }; };

/** 모형 하나의 폭, 지붕처럼 이어지는 높이, 가까이에서도 깔아 두는 높이 */
const KIND: Record<CropLook, { row: number; top: number; bed: number; layer: number; /** 참고 자료의 화소에 맞춘 색 */ tint: [number, number, number] }> = { cabbage: { row: 0.6, top: 0.26, bed: 0.02, layer: 0, tint: [0.50, 0.50, 0.76] }, soy: { row: 1.2, top: 0.52, bed: 0.26, layer: 1, tint: [0.72, 0.70, 0.74] }, rice: { row: 1.2, top: 0.66, bed: 0.36, layer: 2, tint: [0.8, 0.8, 0.7] }, ripe: { row: 1.2, top: 0.66, bed: 0.36, layer: 3, tint: [0.79, 0.89, 0.18] } };
/** 길에서 멀어지며 모형이 드문드문해지고 바닥이 작물 높이로 올라오는 폭(m) */
const FADE = 9;
const LEN = 2.4, CELL = 24, FAR = [11, 34, 92], VARIANTS = [3, 2, 1], CC = 1.25, key = (x: number, z: number) => (Math.floor(x / CC) + 40000) * 80000 + Math.floor(z / CC) + 40000;

/** 이 조각에 있는 밭을 모으고, 밭이 덮은 자리를 알려 준다(나무와 풀을 심지 않게) */
export async function sowing(pace: Pace, field: TerrainField, more: CropRun[] = []) {
  const { route } = field, list = ([...(field.data.def.wayside ?? []).filter((w): w is Crop => w.kind === 'crop'), ...more] as CropRun[]).filter((w) => w.to > 1 && w.from < route.length - 1).map((w): CropRun => ({ ...w, ...(w.quad ? {} : { from: Math.max(0, w.from), to: Math.min(route.length, w.to) }), lat: w.lat[0] + w.lat[1] > 0 ? [Math.min(...w.lat), Math.max(...w.lat)] : [Math.max(...w.lat), Math.min(...w.lat)], ...(w.lat2 && { lat2: w.lat[0] + w.lat[1] > 0 ? [Math.min(...w.lat2), Math.max(...w.lat2)] : [Math.max(...w.lat2), Math.min(...w.lat2)] }) }));
  const set = new Set<number>(); for (const w of list) { if (pace.due) await pace.rest(); if (w.quad) { const at = spot(field, w), [a, b] = w.lat, n = Math.ceil(Math.abs(b - a) / 0.6); for (let s = w.from; s <= w.to; s += 0.6) for (let i = 0; i <= n; i++) { const p = at(s, a + ((b - a) * i) / n); set.add(key(p.x, p.z)); } } else for (let s = w.from; s <= w.to; s += 0.8) { const p = route.at(s), u = w.lat2 ? (s - w.from) / Math.max(0.01, w.to - w.from) : 0, v = w.lat.map((q, i) => q + ((w.lat2?.[i] ?? q) - q) * u), a = Math.min(...v), b = Math.max(...v); for (let l = a; l <= b; l += 0.8) { const q = w.lean ? route.at(s + slide(w, l)) : p; set.add(key(q.x - q.tz * l, q.z + q.tx * l)); } } }
  const fill = (p: [number, number][]) => { const x = p.map((q) => q[0]), z = p.map((q) => q[1]); for (let a = Math.min(...x); a <= Math.max(...x); a += 0.8) for (let b = Math.min(...z); b <= Math.max(...z); b += 0.8) if (inPlot(p, a, b)) set.add(key(a, b)); };
  if (field.data.def.id === 'bukhangang') for (const f of FIELD_PLOTS) { // 북한강 48~71km 의 이랑진 밭
    const s = f.s - (field.data.part?.from ?? 0); if (s < -150 || s > route.length + 150) continue;
    if (pace.due) await pace.rest(); list.push({ look: f.look === 'G' ? 'soy' : 'cabbage', tone: f.look === 'G' ? [0.8, 0.9, 0.9] : [0.9, 0.95, 0.8], from: 0, to: 0, lat: [0, 0], ...(f.look === 'Y' && { tall: 1.6 }), plot: f.look === 'Y' ? { ...f, wide: 1.5 } : f }); // 8월 참고 자료(64.1, 65.3, 69.0km)에서 줄마다 잎이 무릎까지 온다
    fill(f.p);
  }
  if (field.data.def.id === 'namhangang') for (const f of NAM_FIELDS) { const s = f.s - (field.data.part?.from ?? 0); if (s > -150 && s < route.length + 150) { list.push(f); fill(f.plot!.p); } }
  return { list, covers: (x: number, z: number) => set.size > 0 && set.has(key(x, z)) };
}

/** 옆이 기운 밭에서 옆 거리 l 의 줄이 앞으로 밀린 거리 */
const slide = (w: CropRun, l: number) => { const a = Math.abs(w.lat[0]), b = Math.abs(w.lat[1]), lo = Math.min(a, b); return ((w.lean ?? 0) * (Math.abs(l) - lo)) / (Math.abs(b - a) || 1); };

interface CropKit { geo: Map<string, THREE.BufferGeometry>; leaf: THREE.Material; floor: THREE.Material; wind: { value: number }; reach: { value: THREE.Vector2 }; all: { dispose(): void }[] }
let loading: Promise<CropKit> | null = null;
async function load(base: string, small: boolean): Promise<CropKit> {
  const all: CropKit['all'] = [], [gltf, map, tops] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}models/crops.glb`), new THREE.TextureLoader().loadAsync(`${base}tex/crops_c.webp`), layers(`${base}tex/crops_t.webp`, true, small, 4)]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.flipY = false; const wind = { value: 0 }, reach = { value: new THREE.Vector2(44, 88) }, kit: CropKit = { geo: kitParts(gltf.scene, all), leaf: leafMaterial(map, wind), floor: floorMaterial(tops, reach), wind, reach, all }; all.push(map, tops, kit.leaf, kit.floor); return kit;
}

function leafMaterial(map: THREE.Texture, wind: { value: number }) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.3, alphaToCoverage: true }); m.customProgramCacheKey = () => 'crop-leaf';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${KC} uniform float uWind;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKc = kc; { vec3 at_ = (instanceMatrix * vec4(position, 1.0)).xyz; float g_ = sin(uWind * 0.7 + at_.x * 0.11 + at_.z * 0.07); transformed.xz += (vec2(sin(uWind * 1.5 + at_.x * 0.5 + at_.z * 0.3), cos(uWind * 1.2 + at_.z * 0.6)) * 0.03 + 0.035 * g_) * kc.z; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKc;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(0.80, 0.86, 0.84), vec3(1.20, 1.12, 0.96), vKc.g);')
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.08) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.03) discard;');
    foliageLighting(sh, { ao: 'vKc.r', through: '0.55' });
  };
  return m;
}

/** 바닥: 가까이에서는 흙으로 낮게 깔리고, 모형이 끝나는 거리에서 작물 높이로 올라와 위에서 본 그림이 된다.
 *  cp: 작물 높이, 가까이에서의 높이, 늘 올라와 있는 정도, 그림 칸. ls: 무늬의 자리(m) */
function floorMaterial(tops: THREE.Texture, reach: { value: THREE.Vector2 }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'crop-floor';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTop: { value: tops }, uNz: { value: sharedNoise() }, uReach: reach });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cp; attribute vec2 ls; attribute float rim; uniform vec2 uReach; varying vec4 vCp; varying vec2 vLs; varying float vSteep;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float d_ = distance((modelMatrix * vec4(position, 1.0)).xz, cameraPosition.xz), k_ = max(cp.z, smoothstep(uReach.x, uReach.y, d_)); vCp = vec4(k_, rim, cp.y / max(cp.x, 0.01), cp.w); vLs = ls; vec3 to_ = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz; vSteep = to_.y / max(length(to_), 0.1); transformed.y += mix(cp.y, cp.x, k_) * rim; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCp; varying vec2 vLs; varying float vSteep; uniform mediump sampler2DArray uTop; uniform sampler2D uNz;')
      .replace('#include <map_fragment>', `vec3 t_ = texture(uTop, vec3(vLs / ${LEN.toFixed(1)}, floor(mod(vCp.w, 10.0) + 0.5))).rgb; vec3 n_ = texture2D(uNz, vLs * vec2(0.037, 0.021)).rgb, f_ = texture2D(uNz, vLs * 0.31).rgb; float low_ = 1.0 - (vCp.x > 0.999 ? 1.0 : smoothstep(0.22, 0.78, vCp.x + (f_.r - 0.5) * 0.9));
        t_ *= mod(vCp.w, 10.0) > 1.5 ? vec3(1.20, 1.25, 1.66) : mod(vCp.w, 10.0) > 0.5 ? vec3(1.35, 1.40, 1.35) : vec3(1.45, 2.15, 1.44); /* 볕이 잎을 뚫고 나와 모형이 위에서 본 그림보다 밝다 */ vec3 soil_ = vec3(0.075, 0.056, 0.036) * (0.62 + 0.75 * f_.g); t_ *= 0.84 + 0.32 * n_.r; diffuseColor.rgb = mix(mix(vec3(0.040, 0.055, 0.018), t_ * vColor.rgb, vCp.w > 19.5 ? 1.0 : smoothstep(0.8, 1.0, vCp.y)), mix(mix(soil_, t_ * vColor.rgb * 0.55, max(smoothstep(0.25, 0.5, vCp.z), vCp.w > 19.5 ? smoothstep(0.02, 0.2, vCp.x) : 0.0)), t_ * vColor.rgb, 0.92 * smoothstep(0.42, 0.75, vSteep)), low_); /* 모형 밑의 바닥은 잎 그늘만큼만 어둡고, 높은 곳에서 내려다보면 먼 밭과 같은 색이라 모형이 끝나는 줄이 드러나지 않는다 */ if (vCp.w > 29.5) { /* 밭둑으로 오린 밭: 1.2m 마다 고랑의 흙이 드러난다 */ float r_ = abs(fract(vLs.x / 1.2) - 0.5) * 2.0, w_ = fwidth(vLs.x / 0.6), g_ = mix(0.80, 0.42, 1.0 - step(30.5, vCp.w)), e_ = mix(smoothstep(g_ - w_ * 0.5, g_ + w_ * 0.5 + 0.12, r_), 1.0 - g_, smoothstep(0.7, 1.6, w_)); e_ *= vCp.w > 30.5 ? 0.35 + 0.65 * smoothstep(0.35, 0.6, texture2D(uNz, vLs * vec2(0.11, 0.013)).g) : 1.0; vec3 dirt_ = vec3(0.235, 0.165, 0.105) * (0.8 + 0.4 * f_.g); diffuseColor.rgb = mix(diffuseColor.rgb, dirt_, e_); if (vCp.w < 30.5) diffuseColor.rgb = mix(diffuseColor.rgb, dirt_, low_ * 0.7 * (1.0 - smoothstep(0.02, 0.2, vCp.x))); } if (vCp.w > 19.5) { /* 밭둑으로 오린 밭의 가장자리는 풀 덮인 두둑이 되어 땅에 닿는다 */ vec3 bank_ = mix(vec3(0.090, 0.128, 0.034), vec3(0.170, 0.210, 0.068), f_.g) * (0.75 + 0.5 * n_.r); diffuseColor.rgb = mix(bank_, diffuseColor.rgb, smoothstep(0.35, 0.95, vCp.y + (f_.r - 0.5) * 0.35)); }`)
      .replace('#include <color_fragment>', '').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // 밭 가장자리를 뒷면에서 보아도 어두워지지 않게 한다
  };
  return m;
}

/** 이 조각의 밭을 모두 심는다. 밭이 없으면 아무것도 받지 않는다 */
export async function buildCrops(pace: Pace, field: TerrainField, base: string, t: Tier, keep: Set<unknown>, list: CropRun[], land?: (x: number, z: number) => number | undefined) {
  const group = new THREE.Group(), idle = { group, detail(_: number) {}, update(_t: number, _camera: THREE.PerspectiveCamera) {} }; if (!list.length) return idle;
  const low = t.name === 'low', own = (loading ??= load(base, low).catch((e) => { loading = null; throw e; })), kit = (use('crops', (k) => { loading = null; discard(own, (q) => [...q.all, ...q.geo.values()])(k); }), await own), { route } = field, O = route.at(route.length / 2); for (const x of [...kit.all, ...kit.geo.values()]) keep.add(x);
  group.position.set(O.x, 0, O.z);
  const high = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < field.flat(s, l) - 0.05 || route.isBridge(s) ? p.y - 0.03 : Math.max(field.height(p.x, p.z), land?.(p.x, p.z) ?? -1e9, field.water - 0.3); };
  interface Bed { look: CropLook; cells: Map<number, { x: number; z: number; d: number[] }>; mesh: THREE.InstancedMesh[][]; n: number } const beds = new Map<CropLook, Bed>(), /** 바닥은 480m 씩 묶어 그리기 호출을 줄인다 */ floors = new Map<number, THREE.BufferGeometry[]>(), /** 밭둑으로 오린 밭의 바닥도 480m 씩 묶는다 */ plots = new Map<number, THREE.BufferGeometry[]>();
  /** 비스듬한 밭: 두둑 방향으로 자른 칸을 밭둑으로 오려 바닥을 깔고, 길에서 26m 안에만 모형을 심는다 */
  const sow = async (w: CropRun, { p, turn, up = 0.09, row, wide = 1 }: NonNullable<CropRun['plot']>) => {
    const K = KIND[w.look], ROW = row ?? 1.2, tall = w.tall ?? 1, c = Math.cos(turn), s = Math.sin(turn), tone = (w.tone ?? [1, 1, 1]).map((v, i) => v * K.tint[i]), NEAR = w.near ?? 26, [cx, cz] = p[0], local = p.map(([x, z]): [number, number] => [(x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c]), U = local.map((q) => q[0]), V = local.map((q) => q[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), out = (u: number, v: number): [number, number] => [cx + u * c - v * s, cz + u * s + v * c], y = (x: number, z: number) => Math.max(field.height(x, z), land?.(x, z) ?? -1e9, field.water - 0.3);
    /** 가장 가까운 밭둑까지의 거리. 둘레 1.3m 는 풀 덮인 두둑이 되어 땅까지 내려간다 */
    const brink = (u: number, v: number) => { let m = 1e9; local.forEach((a, i) => { const b = local[(i + 1) % local.length], x = b[0] - a[0], z = b[1] - a[1], t = Math.min(1, Math.max(0, ((u - a[0]) * x + (v - a[1]) * z) / (x * x + z * z || 1))); m = Math.min(m, Math.hypot(u - a[0] - x * t, v - a[1] - z * t)); }); return m; };
    // 논은 모형 밑에도 잎이 깔리고, 밭은 흙이 낮게 깔린다. 논과 줄 사이를 적은 밭에는 고랑을 따로 그리지 않는다
    const STEP = 1.6, pos: number[] = [], cp: number[] = [], uv: number[] = [], rim: number[] = [], bed0 = w.look === 'rice' || w.look === 'ripe' ? K.bed : 0.03, code = K.layer + (w.look === 'rice' || row ? 20 : 30), seen = new Map<string, [number, number, number, number, number]>();
    const add = (u: number, v: number) => { const k = `${u.toFixed(2)},${v.toFixed(2)}`; let q = seen.get(k); if (!q) { const [x, z] = out(u, v), h = route.nearest(x, z, 60), r = THREE.MathUtils.smoothstep(brink(u, v), 0, 1.3); seen.set(k, (q = [x - O.x, y(x, z) + 0.06 + (up - 0.06) * r, z - O.z, h ? THREE.MathUtils.smoothstep(h.d, NEAR - 1, NEAR + FADE) : 1, r])); } pos.push(q[0], q[1], q[2]); cp.push(K.top * tall, bed0 * tall, q[3], code); uv.push(((v - v0) * (row ? K.row : 1)) / (row ?? 1), u - u0); rim.push(q[4]); };
    const half = (q: [number, number][], k: 0 | 1, at: number, e: number) => { const r: [number, number][] = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], da = (a[k] - at) * e, db = (b[k] - at) * e; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return r; };
    for (let v = v0; v < v1; v += STEP) { if (pace.due) await pace.rest(); const strip = half(half(local, 1, v, 1), 1, v + STEP, -1); if (strip.length < 3) continue; for (let u = u0; u < u1; u += STEP) { const q = half(half(strip, 0, u, 1), 0, u + STEP, -1); if (q.length < 3) continue; for (const t of THREE.ShapeUtils.triangulateShape(q.map((a) => new THREE.Vector2(...a)), [])) for (const i of t) add(q[i][0], q[i][1]); } }
    const n = pos.length / 3; for (let i = 0; i < n; i += 3) { const a = i * 3, k = (pos[a + 3] - pos[a]) * (pos[a + 8] - pos[a + 2]) - (pos[a + 5] - pos[a + 2]) * (pos[a + 6] - pos[a]); if (k > 0) for (const [l, z] of [[pos, 3], [cp, 4], [uv, 2], [rim, 1]] as const) for (let e = 0; e < z; e++) { const x = l[(i + 1) * z + e]; l[(i + 1) * z + e] = l[(i + 2) * z + e]; l[(i + 2) * z + e] = x; } }
    const g = new THREE.BufferGeometry(), set = (k: string, v: number[], z: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)), N = pos.length / 3; set('position', pos, 3); set('normal', Array.from({ length: N * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3); set('cp', cp, 4); set('ls', uv, 2); set('rim', rim, 1); set('color', Array.from({ length: N * 3 }, (_, i) => tone[i % 3]), 3); const m = Math.floor((route.nearest(cx, cz, 400)?.s ?? 0) / 480), a = plots.get(m); if (a) a.push(g); else plots.set(m, [g]);
    const bed: Bed = beds.get(w.look) ?? { look: w.look, cells: new Map(), mesh: [], n: 0 }; beds.set(w.look, bed);
    for (let v = v0 + 0.35 + ROW / 2; v < v1 - 0.3; v += ROW) {
      if (pace.due) await pace.rest();
      // 줄이 밭둑과 만나는 자리를 찾아 그 사이를 빈틈없이 나눈다
      const cut: number[] = []; local.forEach((a, i) => { const b = local[(i + 1) % local.length]; if (a[1] > v !== b[1] > v) cut.push(a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1])); }); cut.sort((a, b) => a - b);
      for (let e = 0; e + 1 < cut.length; e += 2) { const a0 = cut[e] + 0.35, L = cut[e + 1] - 0.35 - a0, M = Math.max(1, Math.round(L / LEN)), len = L / M; if (L < 1) continue; for (let i = 0; i < M; i++) {
        const u = a0 + (i + 0.5) * len, [x, z] = out(u, v), r = route.nearest(x, z, NEAR + FADE); if (!r) continue; const q = Math.sin(u * 127.1 + v * 311.7 + w.from) * 43758.5453, h = q - Math.floor(q); if (r.d > NEAR && (h * 31) % 1 < (r.d - NEAR) / FADE) continue;
        const f = h < 0.5 ? 1 : -1, ya = y(...out(u - len / 2, v)), yb = y(...out(u + len / 2, v)), k = 1e6 + Math.floor(x / CELL) * 4096 + Math.floor(z / CELL), bright = 0.9 + 0.2 * ((h * 13) % 1); let cell = bed.cells.get(k); if (!cell) bed.cells.set(k, (cell = { x: 0, z: 0, d: [] }));
        cell.d.push(x - O.x, (ya + yb) / 2 + up - 0.09, z - O.z, (c * f * len) / LEN, ((yb - ya) * f) / LEN, (s * f * len) / LEN, tall * (0.93 + 0.14 * ((h * 7) % 1)), Math.floor(h * 96), tone[0] * bright, tone[1] * bright, tone[2] * bright, wide); bed.n++;
      } }
    }
  };
  for (const w of list) {
    if (w.plot) { await sow(w, w.plot); continue; }
    const at = spot(field, w), high_ = (s: number, l: number) => { if (!w.quad) return high(s, l); const p = at(s, l); return Math.max(field.height(p.x, p.z), field.water - 0.3); };
    const K = KIND[w.look], [m0, m1] = w.lat2 ? [(w.lat[0] + w.lat2[0]) / 2, (w.lat[1] + w.lat2[1]) / 2] : w.lat, e = Math.sign(m0 + m1) || 1, a0 = Math.abs(m0), a1 = Math.abs(m1), out = a0 >= (w.near ?? 25) - 1, near = Math.min(a1, Math.max(a0, w.near ?? 25)), rise = !out && near < a1 - 1 ? Math.min(FADE, a1 - near) : 0, tone = (w.tone ?? [1, 1, 1]).map((v, i) => v * K.tint[i]), tall = w.tall ?? 1, L = w.to - w.from; if (L < 1 || a1 - a0 < 0.5) continue;
    /** 가운데에서 잰 옆 거리를 비스듬한 밭의 s 자리로 옮긴다 */
    const skew = (s: number, l: number) => { if (!w.lat2) return l; const u = (s - w.from) / L - 0.5, p = (w.lat2[0] - w.lat[0]) * e * u, q = (w.lat2[1] - w.lat[1]) * e * u; return l + p + ((q - p) * (l - a0)) / (a1 - a0); };
    // ---- 바닥
    { const n = Math.max(1, Math.round(L / 3)), ls = [a0, a0 + 0.25]; for (let l = a0 + 3; l < near - 2.6; l += 3) ls.push(l); if (rise) { for (let i = 0; i <= 4; i++) ls.push(near - 1.5 + ((rise + 1) * i) / 4); } if (rise || out) for (let l = near + rise + 4; l < a1 - 2; l += 5) ls.push(l); ls.push(a1 - 0.25, a1); const lats = ls.filter((l) => l >= a0 && l <= a1).sort((a, b) => a - b).filter((l, i) => !i || l > ls[i - 1] + 0.01), m = lats.length, rows = [w.from, Math.min(w.from + 0.25, w.to), ...Array.from({ length: Math.max(0, n - 1) }, (_, i) => w.from + (L * (i + 1)) / n), Math.max(w.to - 0.25, w.from), w.to];
      const pos: number[] = [], nor: number[] = [], cp: number[] = [], uv: number[] = [], rim: number[] = [], col: number[] = [], idx: number[] = [];
      rows.forEach((s, i) => lats.forEach((l, j) => { const q = skew(s, l) * e, p = at(s + slide(w, l), q), edge = (i === 0 && !w.join?.[0]) || j === 0 || (i === rows.length - 1 && !w.join?.[1]) || j === m - 1; pos.push(p.x - O.x, high_(s + slide(w, l), q) - (edge ? 0.12 : 0) + 0.05, p.z - O.z); nor.push(0, 1, 0); cp.push(K.top * tall, K.bed * tall, rise ? THREE.MathUtils.smoothstep(l, near - 1.5, near + rise - 0.6) : out ? 1 : 0, K.layer); uv.push(l - a0, s % 240); rim.push(edge ? 0 : 1); col.push(...tone); }));
      // 무늬가 끊기는 자리(240m)는 한 칸이 거꾸로 이어지지 않게 앞 칸의 값을 넘겨 쓴다
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < m; j++) { const q = (i * m + j) * 2 + 1; while (uv[q] < uv[q - m * 2]) uv[q] += 240; }
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; if (e > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(), set = (k: string, v: number[], z: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); set('position', pos, 3); set('normal', nor, 3); set('cp', cp, 4); set('ls', uv, 2); set('rim', rim, 1); set('color', col, 3); g.setIndex(idx); g.computeBoundingSphere(); const k = Math.floor((w.from + w.to) / 2 / 480), a = floors.get(k); if (a) a.push(g); else floors.set(k, [g]); }
    // ---- 줄지어 심은 모형
    const bed: Bed = beds.get(w.look) ?? { look: w.look, cells: new Map(), mesh: [], n: 0 }; beds.set(w.look, bed); const N = Math.max(1, Math.round(L / LEN)), R = Math.floor((near + rise - a0) / K.row + 0.15), dl = L / N;
    for (let k = 0; k < N; k++) {
      if (pace.due) await pace.rest();
      const b0 = w.from + k * dl, A0 = route.at(b0), B0 = route.at(b0 + dl);
      for (let r = 0; r < R; r++) {
        const l = (a0 + (r + 0.5) * K.row) * e, s0 = b0 + slide(w, l), s1 = s0 + dl, la = skew(b0, Math.abs(l)) * e, lb = skew(b0 + dl, Math.abs(l)) * e, A = w.lean ? route.at(s0) : A0, B = w.lean ? route.at(s1) : B0, qa = w.quad && at(s0, l), qb = w.quad && at(s1, l), ax = qa ? qa.x : A.x - A.tz * la, az = qa ? qa.z : A.z + A.tx * la, bx = qb ? qb.x : B.x - B.tz * lb, bz = qb ? qb.z : B.z + B.tx * lb, ya = high_(s0 + 0.01, la), yb = high_(s1 - 0.01, lb), len = Math.hypot(bx - ax, bz - az); if (len < 0.4 * LEN) continue; // 굽은 길 안쪽에서 겹치는 자리
        const q = Math.sin(k * 127.1 + r * 311.7 + w.from) * 43758.5453, h = q - Math.floor(q); if (rise && Math.abs(l) > near - 1 && (h * 31) % 1 < (Math.abs(l) - near + 1) / (rise + 0.5)) continue; // 끝이 줄로 보이지 않게 흩는다
        const f = h < 0.5 ? 1 : -1, x = (ax + bx) / 2 - O.x, z = (az + bz) / 2 - O.z, tx = (bx - ax) / len, tz = (bz - az) / len, c = Math.floor((s0 + s1) / 2 / CELL) * 2 + (e > 0 ? 1 : 0), up = tall * (0.93 + 0.14 * ((h * 7) % 1)), bright = 0.9 + 0.2 * ((h * 13) % 1);
        let cell = bed.cells.get(c); if (!cell) bed.cells.set(c, (cell = { x, z, d: [] }));
        // x, y, z, 길 방향(길이를 곱한 값) x·y·z, 키, 고르는 수, 색, 폭
        cell.d.push(x, (ya + yb) / 2, z, (tx * len * f) / LEN, ((yb - ya) * f) / LEN, (tz * len * f) / LEN, up, Math.floor(h * 96), tone[0] * bright, tone[1] * bright, tone[2] * bright, 1); bed.n++;
      }
    }
  }
  for (const a of [...floors.values(), ...plots.values()]) { const g = a.length > 1 ? merge(a) : a[0]; if (a.length > 1) for (const x of a) x.dispose(); g.computeBoundingSphere(); const o = new THREE.Mesh(g, kit.floor); o.receiveShadow = true; group.add(o); }
  for (const b of beds.values()) {
    // 거리마다 보일 수 있는 가장 많은 수만큼만 자리를 잡는다
    const area = KIND[b.look].row * LEN; b.mesh = FAR.map((far, l) => Array.from({ length: VARIANTS[l] }, (_, v) => { const cap = Math.min(b.n, Math.ceil(((far + 4) ** 2 * 3.2) / area / VARIANTS[l]) + 60), m = new THREE.InstancedMesh(kit.geo.get(`${b.look}_${v}_${l}`)!, kit.leaf, cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; group.add(m); return m; }));
    for (const c of b.cells.values()) { let x = 0, z = 0; for (let i = 0; i < c.d.length; i += 12) { x += c.d[i]; z += c.d[i + 2]; } c.x = (x * 12) / c.d.length; c.z = (z * 12) / c.d.length; }
  }
  let D = low ? 0.6 : 1, k = 1, last = [1e9, 1e9, 0, 0]; const look = new THREE.Vector3(); const reach = () => kit.reach.value.set(FAR[2] * 0.48 * D * k, FAR[2] * 0.96 * D * k); reach();
  return {
    group,
    detail(v: number) { if (Math.abs(v - k) > 0.02) { k = v; reach(); last[0] = 1e9; } },
    update(time: number, camera: THREE.PerspectiveCamera) {
      const { x, z } = camera.position, yaw = (camera.getWorldDirection(look), Math.atan2(look.x, look.z)), half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect); kit.wind.value = time; if (Math.hypot(x - last[0], z - last[1]) < 0.6 && Math.abs(yaw - last[2]) < 0.05 && Math.abs(half - last[3]) < 0.02) return; last = [x, z, yaw, half]; reach();
      const px = x - O.x, pz = z - O.z, dx = Math.sin(yaw), dz = Math.cos(yaw), cone = Math.cos(Math.min(Math.PI, half + 0.24)), end = FAR[2] * D * k;
      for (const b of beds.values()) {
        for (const l of b.mesh) for (const m of l) m.count = 0;
        for (const c of b.cells.values()) {
          if (Math.hypot(c.x - px, c.z - pz) > end + 24) continue; const d = c.d;
          for (let i = 0; i < d.length; i += 12) {
            const ax = d[i] - px, az = d[i + 2] - pz, r = Math.hypot(ax, az); if (r > end || (r > 4 && ax * dx + az * dz < r * cone - 3)) continue;
            const l = r < FAR[0] * D * k ? 0 : r < FAR[1] * D * k ? 1 : 2, m = b.mesh[l][d[i + 7] % VARIANTS[l]], n = m.count; if (n >= m.instanceMatrix.count) continue; m.count++;
            const M = m.instanceMatrix.array as Float32Array, C = m.instanceColor!.array as Float32Array, o = n * 16, X = d[i + 3], Y = d[i + 4], Z = d[i + 5], q = d[i + 11] / (Math.hypot(X, Z) || 1);
            M[o] = Z * q; M[o + 1] = 0; M[o + 2] = -X * q; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = d[i + 6]; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = X; M[o + 9] = Y; M[o + 10] = Z; M[o + 11] = 0; M[o + 12] = d[i]; M[o + 13] = d[i + 1]; M[o + 14] = d[i + 2]; M[o + 15] = 1; C[n * 3] = d[i + 8]; C[n * 3 + 1] = d[i + 9]; C[n * 3 + 2] = d[i + 10];
          }
        }
        for (const l of b.mesh) for (const m of l) { m.visible = m.count > 0; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor!, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * w); a.needsUpdate = true; } }
      }
    },
  };
}
