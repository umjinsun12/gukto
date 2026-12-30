import type { Pace } from '../core/pace';
import { use } from '../core/shelf';
import { keepOff } from './keep-off';
import { yardsClear } from './bukhangang-yards';
import * as THREE from 'three';
import { clearNear } from './tree-models';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { rng, seeded } from '../core/math';
import { own } from '../core/disposer';
import type { Floor } from '../core/floor';
import type { TerrainField } from '../core/terrain-field';
import type { PathDef, SectionData, SectionDef, WaysideDef } from '../sections/types';
import { foliageLighting } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { reach } from './canal-east';
import { KIT_TREES } from '../core/tree-height';
import { boulders, buildCliff, rockMaterial, type Cliff } from './cliffs';
import { inFields } from '../core/bukhangang-fields';
import { bareGround } from './wayside';
import { merge, sweep } from './geo';
import { kitParts, KC, NORMAL_RG, ROUGH_B, SHADE, type RailKit } from './rails';
import { Scatter } from './scatter';
import type { GroundTextures } from './terrain';
import { loadPicture } from './textures';

/** 블렌더로 만든 길가 부품(scripts/assets/ara_parts.py)과 그 재질을 심는다.
 *  자리·폭·있고 없음은 sections 자료를 그대로 따르고, 여기서는 모양·재질·그늘만 맡는다.
 *  RANGES 에 적은 전체 노선 거리 안에서만 듣고, 나머지는 예전 코드가 그린다(서해갑문 광장은 이미 확인한 모습 그대로 둔다). */
const RANGES: Record<string, [number, number][]> = { ara: [[1000, 20600]], bukhangang: [[0, 71400]] };
/** 범위가 없는 노선에서도 이 이름을 적은 자리에는 새 모형을 심는다. 다른 풀과 나무는 예전 코드가 그대로 그린다 */
const ANYWHERE = new Set<string>(['thicket', 'fresh', 'kudzu', 'creeper', 'creeper-thin', 'mass', 'snarl', 'kudzu-even', 'kudzu-light', 'tangle', 'grove', 'wildwood', 'bluff', ...KIT_TREES, 'sward', 'saeVerge', 'brow', 'hay', 'fleabane', 'daisyrow', 'rank', 'cosmos', 'clipped', 'dense', 'verge', 'heath', 'scrub', 'parched']);

/** 노면, 턱, 보도블록, 배수로 덮개, 화단 흙, 작은 표지까지 새 모형으로 바꿀지. 끄면 풀과 나무만 새로 그린다 */
const SURFACES = false;
/** 길과 배수로를 사진에 맞춰 따로 다듬은 구간(지점 26). 켜 두어도 그쪽 모습을 따른다 */
const FITTED: [number, number] = [7330, 7550];

type Trees = Extract<WaysideDef, { kind: 'trees' }>; type Green = Extract<WaysideDef, { kind: 'green' }>; type Prop = Extract<WaysideDef, { kind: 'prop' }>; type Pave = Extract<WaysideDef, { kind: 'pave' }>;
export interface Kit { geo: Map<string, THREE.BufferGeometry>; hard: THREE.Material; leaf: THREE.Material; /** 나무 잎과 가지 */ tree: THREE.Material; ascon: THREE.Material; curb: THREE.Material; block: THREE.Material; plain: THREE.Material; grate: THREE.Material; soil: THREE.Material; shade: THREE.Material; plane: THREE.BufferGeometry; wind: { value: number }; all: { dispose(): void }[] }
/** 이 조각에서 새 모형이 맡을 것 */
interface Share { paths: PathDef[]; trees: Trees[]; greens: Green[]; curbs: Prop[]; signs: Prop[]; paves: Pave[]; cliffs: Cliff[]; from: number }

// ---------------------------------------------------------------- 재질
/** tree: 나무에만 쓰는 것. 카메라를 가리는 잎과 가지를 비운다 */
function leafMaterial(map: THREE.Texture, wind: { value: number }, tree = false) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.3, alphaToCoverage: true }); m.customProgramCacheKey = () => `kit-leaf${tree}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${KC} uniform float uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vKc = kc; { vec3 at_ = instanceMatrix[3].xyz; float h_ = kc.z * position.y; transformed.xz += vec2(sin(uWind * 1.2 + at_.x * 0.4 + position.y * 3.0), cos(uWind * 0.95 + at_.z * 0.5)) * h_ * 0.012 + sin(uWind * 3.1 + position.x * 31.0 + position.z * 27.0) * kc.z * 0.0022; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKc;')
      // 잎마다 밝기와 누런 정도가 조금씩 다르다. 껍질 띠(그림 맨 아래)는 그대로 둔다
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (vMapUv.y < 0.947) diffuseColor.rgb *= mix(vec3(0.72, 0.8, 0.8), vec3(1.24, 1.14, 0.94), vKc.g); else if (vKc.g > 0.7) { /* 자작나무: 흰 껍질에 가로로 터진 검은 자국 */ vec2 b_ = vec2(vMapUv.x * 15.0, (vMapUv.y - 0.9474) / 0.0526 * 3.0), i_ = floor(b_); vec3 h_ = fract(sin(vec3(dot(i_, vec2(12.99, 78.23)), dot(i_, vec2(39.35, 11.14)), dot(i_, vec2(73.16, 52.24)))) * 43758.5); float t_ = abs(fract(b_.x) - 0.5) - 0.05 - 0.16 * h_.y, e_ = max(fwidth(b_.x), 0.03), d_ = step(0.42, h_.x) * (1.0 - smoothstep(-e_, e_, t_)) * smoothstep(0.02, 0.2, 0.5 * (0.35 + h_.z) - abs(fract(b_.y) - 0.5)); d_ = mix(d_, 0.1, smoothstep(0.5, 1.2, e_)) * step(fwidth(b_.x), 6.0); diffuseColor.rgb = mix(vec3(0.74, 0.70, 0.62) * (0.82 + 2.2 * diffuseColor.g), vec3(0.055, 0.05, 0.045), d_); } else diffuseColor.rgb *= min(1.0, vKc.g * 2.0); // 껍질: 벚나무처럼 어두운 줄기는 g 를 낮춰 적는다')
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.08) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.03) discard;');
    if (tree) clearNear(sh);
    foliageLighting(sh, { ao: 'vKc.r', through: '0.5' });
  };
  return m;
}
const FLAT = { roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
/** 띠 재질: 그림 한 장에 큰 얼룩을 곱해 같은 무늬가 되풀이돼 보이지 않게 한다 */
function stripMaterial(key: string, map: THREE.Texture, normalMap: THREE.Texture | null, noise: THREE.Texture, extra = '') {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, ...FLAT, roughness: normalMap ? 1 : 0.7 }); m.customProgramCacheKey = () => `kit-${key}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ls; varying vec2 vLs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLs = ls;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLs; uniform sampler2D uNoise;')
      .replace('#include <map_fragment>', `#include <map_fragment>\n{ vec3 n_ = texture2D(uNoise, vLs * vec2(0.11, 0.037)).rgb, f_ = texture2D(uNoise, vLs * 0.43 + 0.2).rgb; ${extra} diffuseColor.rgb *= 0.8 + 0.3 * n_.r + 0.14 * (f_.g - 0.2); }`)
      .replace('#include <roughnessmap_fragment>', normalMap ? ROUGH_B : '#include <roughnessmap_fragment>').replace('#include <normal_fragment_maps>', NORMAL_RG);
  };
  return m;
}
/** 바래고 갈라진 붉은 아스콘. 색은 참고 자료 23(노출이 가장 맞는 것)의 화소에 맞춘 값 */
function asconMaterial(ground: GroundTextures, noise: THREE.Texture, crack: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ ...FLAT, roughness: 0.93 }); m.customProgramCacheKey = () => 'kit-ascon';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGa: { value: ground.albedo }, uGn: { value: ground.normal }, uNoise: { value: noise }, uCrack: { value: crack } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ls; varying vec2 vLs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLs = ls;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vLs; uniform mediump sampler2DArray uGa, uGn; uniform sampler2D uNoise, uCrack; vec2 pb = vec2(0.0); float dent = 0.0;
      float band(float x, float w){ float f = max(fwidth(x), 0.0001); return clamp((w - abs(x)) / f + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / f + 0.15); }`)
      .replace('#include <map_fragment>', `
        vec2 p = vLs; float away = length(vViewPosition), close = 1.0 - smoothstep(14.0, 60.0, away);
        vec3 a = texture(uGa, vec3(p * 0.62, 0.0)).rgb, a2 = texture(uGa, vec3(p.yx * 1.9 + 0.3, 0.0)).rgb; pb = (texture(uGn, vec3(p * 0.62, 0.0)).xy * 2.0 - 1.0 + (texture(uGn, vec3(p.yx * 1.9 + 0.3, 0.0)).yx * 2.0 - 1.0) * 0.6) * close;
        vec3 nz = texture2D(uNoise, p * vec2(0.13, 0.027)).rgb, nf = texture2D(uNoise, p * 0.55).rgb, n2 = texture2D(uNoise, p * vec2(0.031, 0.012) + 0.37).rgb;
        // 알갱이: 두 크기의 골재
        float grit = mix(0.94, 0.55 + 1.35 * a.g + 0.55 * (a2.g - 0.3), close * 0.9 + 0.1);
        vec3 col = mix(vec3(0.310, 0.103, 0.078), vec3(0.345, 0.130, 0.100), smoothstep(0.3, 0.7, nz.g)) * grit * (0.9 + 0.2 * n2.r);
        // 색이 벗겨져 골재가 드러난 자리, 바퀴가 지나 매끈하고 조금 짙은 자리
        col = mix(col, vec3(0.30, 0.185, 0.150) * grit, 0.24 * smoothstep(0.5, 0.78, nf.g * 0.6 + nz.r * 0.4));
        col *= 1.0 - 0.07 * smoothstep(0.42, 0.0, abs(abs(p.x) - 0.75));
        col = mix(col, vec3(0.30, 0.25, 0.20) * grit, 0.35 * smoothstep(1.52, 1.72, abs(p.x) + (nf.r - 0.5) * 0.12));
        // 줄: 양 끝 흰 줄은 또렷하고 가운데 노란 줄은 닳았다
        float worn = smoothstep(0.16, 0.42, nf.g * 0.6 + nz.g * 0.25 + a.g * 0.35), dash = step(mod(p.y, 6.0), 3.0);
        float wh = band(abs(p.x) - 1.5, 0.055) * (0.72 + 0.28 * worn), ye = band(p.x, 0.05) * dash * worn * 0.72;
        col = mix(col, vec3(0.74, 0.73, 0.69) * (0.78 + 0.55 * a.g), wh); col = mix(col, vec3(0.72, 0.56, 0.24) * (0.75 + 0.7 * a.g), ye);
        // 금: 실금은 가까이에서만, 굵은 금에는 흙과 풀이 끼었다
        vec3 ck = texture2D(uCrack, vec2(p.x / 3.44 + 0.5, p.y / 12.0)).rgb; float some = smoothstep(0.42, 0.6, texture2D(uNoise, vec2(0.31, p.y * 0.006)).r + (nz.b - 0.5) * 0.2);
        float fine = ck.r * smoothstep(0.35, 0.6, nz.g + 0.12) * close; col *= 1.0 - 0.5 * fine; col = mix(col, vec3(0.085, 0.066, 0.048), ck.g * 0.7 * some); col = mix(col, vec3(0.13, 0.135, 0.055), ck.b * some * 0.45); dent = max(ck.g * some, fine * 0.6);
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - 0.1 * smoothstep(0.42, 0.0, abs(abs(vLs.x) - 0.75)) + 0.06 * dent;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(pb.x * 0.7 + dFdx(dent) * 0.0, 0.0, -pb.y * 0.7, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', SHADE('1.0 - 0.45 * dent'));
  };
  return m;
}
/** 화단 흙: 마른 모래흙에 검불. 우거진 자리 밑은 그늘지고 턱 쪽은 밝다 */
function soilMaterial(ground: GroundTextures, noise: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ ...FLAT, roughness: 0.98 }); m.customProgramCacheKey = () => 'kit-soil';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGa: { value: ground.albedo }, uGn: { value: ground.normal }, uNoise: { value: noise } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ls; attribute float dim; varying vec2 vLs; varying float vDim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLs = ls; vDim = dim;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLs; varying float vDim; uniform mediump sampler2DArray uGa, uGn; uniform sampler2D uNoise; vec2 pb = vec2(0.0);')
      .replace('#include <map_fragment>', `vec2 p = vLs; vec3 d_ = texture(uGa, vec3(p * 0.7, 4.0)).rgb, s_ = texture(uGa, vec3(p * 0.55, 1.0)).rgb, n_ = texture2D(uNoise, p * vec2(0.21, 0.09)).rgb; pb = texture(uGn, vec3(p * 0.7, 4.0)).xy * 2.0 - 1.0;
        float g_ = dot(d_, vec3(0.333)), q_ = dot(s_, vec3(0.333)); vec3 dry = vec3(0.35, 0.29, 0.19) * (0.35 + 3.6 * g_), litter = vec3(0.27, 0.255, 0.115) * (0.4 + 2.6 * q_);
        diffuseColor.rgb = mix(dry, litter, smoothstep(0.35, 0.62, n_.g + (q_ - 0.2) * 0.5));`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(pb.x * 0.8, 0.0, -pb.y * 0.8, 0.0)).xyz);').replace('#include <aomap_fragment>', SHADE('vDim'));
  };
  return m;
}

export async function loadKit(base: string, fence: Promise<RailKit>, soil: Promise<GroundTextures>, noise: THREE.Texture): Promise<Kit> {
  const all: Kit['all'] = [], tex = async (f: string, color: boolean, repeat = true) => { const t = await loadPicture(`${base}tex/${f}.webp`, false); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; all.push(t); return t; };
  const [rails, ground, gltf, leaves, crack, bc, bn, cc, cn, gc] = await Promise.all([fence, soil, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}models/ara-parts.glb`), tex('ara_leaves', true, false), tex('ascon_crack', false), tex('block_c', true), tex('block_n', false), tex('curb_c', true), tex('curb_n', false), tex('grate_c', true)]);
  const geo = new Map([...rails.geo, ...kitParts(gltf.scene, all)]);
  const wind = { value: 0 }, soft = document.createElement('canvas'); soft.width = soft.height = 64; { const g = soft.getContext('2d')!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(0,0,0,${(1 - i / 8) ** 2})`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const st = new THREE.CanvasTexture(soft), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // 회록색 블록 사이의 바랜 붉은 마름모 무늬
  const motif = 'vec2 b_ = vec2(floor(vLs.x / 0.22 + 0.5 * mod(floor(vLs.y / 0.11), 2.0)), floor(vLs.y / 0.11)); float dia = step(abs(mod(b_.y, 48.0) - 24.0) + abs(b_.x + 0.5 - 21.0) * 2.0 + (f_.r - 0.5) * 7.0, 9.5); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.93, 1.0, 0.9), diffuseColor.rgb * vec3(1.06, 0.70, 0.60), dia * 0.5);';
  const kit: Kit = {
    geo, wind, plane, hard: rails.hard, leaf: leafMaterial(leaves, wind), tree: leafMaterial(leaves, wind, true), ascon: asconMaterial(ground, noise, crack), curb: stripMaterial('curb', cc, cn, noise), block: stripMaterial('block', bc, bn, noise, motif), plain: stripMaterial('plain', bc, bn, noise), grate: stripMaterial('grate', gc, null, noise), soil: soilMaterial(ground, noise),
    shade: new THREE.MeshBasicMaterial({ map: st, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), all,
  };
  all.push(st, plane, kit.leaf, kit.tree, kit.ascon, kit.curb, kit.block, kit.plain, kit.grate, kit.soil, kit.shade); return kit;
}

/** 묶음에 넣었던 모형을 빼고 지운다 */
function unload(kit: Kit, geo: Map<string, THREE.BufferGeometry>, all: Kit['all'], keep: Set<unknown>) { for (const n of geo.keys()) kit.geo.delete(n); const gone = new Set(all); kit.all.splice(0, kit.all.length, ...kit.all.filter((x) => !gone.has(x))); for (const x of gone) { keep.delete(x); x.dispose(); } }

let cherry: Promise<{ geo: Map<string, THREE.BufferGeometry>; all: Kit['all'] }> | null = null;
/** 늙은 벚나무 모형(SectionDef.cherry)을 받아 묶음에 넣는다. 만드는 것은 scripts/assets/cherry.py. 받지 못하면 예전 벚나무로 그린다 */
export async function loadCherry(base: string, kit: Kit, keep: Set<unknown>) {
  use('cherry', (k) => { const p = cherry; cherry = null; p?.then((q) => unload(kit, q.geo, q.all, k), () => {}); });
  if (kit.geo.has('oldcherry_0_0')) return; cherry ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}models/cherry.glb`).then((g) => { const all: Kit['all'] = []; return { geo: kitParts(g.scene, all), all }; }).catch((e) => { cherry = null; throw e; });
  const { geo, all } = await cherry; for (const [n, g] of geo) kit.geo.set(n, g); for (const x of all) { kit.all.push(x); keep.add(x); }
}

/** 첫 화면을 늦추지 않게 따로 둔 모형 묶음. 조각을 지을 때 그 조각이 쓰는 것만 받는다(scripts/assets/split_parts.py 가 나눈다): [파일, 모형 이름, 쓰는 나무와 풀] */
const EXTRA: [string, RegExp, Set<string>][] = [
  ['far-parts', /^(cherry|young|privet)_/, new Set(['cherry-tree', 'young-zelkova', 'clipped', 'brow', 'dense'])],
  ['big-parts', /^(broad|spread|poplar|weeping)_/, new Set(['broad-tree', 'spread-tree', 'poplar', 'weeping', 'grove', 'wildwood'])],
  ['river-parts', /^(river|sapcherry|birch)_/, new Set(['river-tree', 'river-wide', 'river-tall', 'sapling-cherry', 'birch'])],
  ['row-parts', /^(blossom|plane|osier|tier)_/, new Set(['cherry-row', 'plane', 'tall-willow', 'spread-pine', 'layer-pine'])],
];
const extra = new Map<string, Promise<{ geo: Map<string, THREE.BufferGeometry>; all: Kit['all'] }>>();
export async function loadExtra(kit: Kit, def: TerrainField['data']['def'], keep: Set<unknown>) {
  const used = new Set((def.wayside ?? []).map((w) => (w.kind === 'trees' ? w.species : w.kind === 'green' ? w.leaf : '')));
  await Promise.all(EXTRA.filter(([, , names]) => [...names].some((n) => (used as Set<string>).has(n))).map(([file]) => {
    if (!extra.has(file)) extra.set(file, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${import.meta.env.BASE_URL}models/${file}.glb`).then((q) => { const all: Kit['all'] = [], geo = kitParts(q.scene, all); for (const [n, g] of geo) kit.geo.set(n, g); kit.all.push(...all); all.forEach((x) => keep.add(x)); return { geo, all }; }).catch((e) => { extra.delete(file); throw e; }));
    const p = extra.get(file); use(file, (k) => { extra.delete(file); p?.then((q) => unload(kit, q.geo, q.all, k), () => {}); }); return p;
  }));
}

// ---------------------------------------------------------------- 자료 나누기
/** 조각 자료를 예전 코드가 그릴 것(rest)과 새 모형이 그릴 것(mine)으로 나눈다 */
export function shareOut(field: TerrainField): { rest: TerrainField; mine: Share | null } {
  const data = field.data, def = data.def, off = data.part?.from ?? 0, only = !RANGES[def.id], own = only && (def.wayside ?? []).some((w) => w.kind === 'cliff' || (w.kind === 'green' && ANYWHERE.has(w.leaf)) || (w.kind === 'trees' && ANYWHERE.has(w.species))), spans = (RANGES[def.id] ?? (own ? [[-1e6, 1e6]] : [])).map(([a, b]) => [Math.max(0, a - off), Math.min(field.route.length, b - off)] as const).filter(([a, b]) => b - a > 1);
  if (!spans.length) return { rest: field, mine: null };
  const mine: Share = { paths: [], trees: [], greens: [], curbs: [], signs: [], paves: [], cliffs: [], from: off }, noThicket = [...(def.noThicket ?? [])];
  /** 범위 안팎으로 토막 낸다. 나무는 심는 박자를 지킨다. beyond 면 노선 끝을 넘은 자리(아라한강갑문 쉼터)도 가져온다 */
  const cut = <X extends { from: number; to: number; gap?: number }>(w: X, take: (x: X) => void, beyond = false): X[] => {
    let out = [w]; for (const [a, b0] of spans) out = out.flatMap((q) => {
      const b = beyond && (!only || def.past) && b0 === field.route.length ? 1e6 : b0; if (q.to <= a || q.from >= b) return [q]; const start = (s: number) => (q.gap ? q.from + Math.max(0, Math.ceil((s - q.from) / q.gap)) * q.gap : Math.max(q.from, s)), l: X[] = [], end = Math.min(q.to, b);
      if (q.from < a) l.push({ ...q, to: a }); if (start(a) < end) take({ ...q, from: start(a), to: end }); if (q.to > b && start(b) < q.to) l.push({ ...q, from: start(b) }); return l;
    }); return only ? [] : out; // 범위가 없는 노선: 새 이름은 조각 밖으로 걸친 토막도 예전 코드에 넘기지 않는다
  };
  const w0 = (w: WaysideDef) => ('from' in w ? w.from : 's' in w ? w.s : 0), w1 = (w: WaysideDef) => ('from' in w ? w.to : 's' in w ? w.to ?? w.s : 0), within = (s: number) => spans.some(([a, b]) => s >= a && s < b);
  const wayside = (def.wayside ?? []).flatMap((w): WaysideDef[] => {
    if (w.kind === 'cliff') { mine.cliffs.push(w); return []; }
    if (only && !(w.kind === 'green' ? ANYWHERE.has(w.leaf) || w.level : w.kind === 'trees' && ANYWHERE.has(w.species))) return [w];
    // 해송은 서해갑문(이미 확인한 모습)을 지난 뒤부터 새 모형으로 그린다
    if (w.kind === 'trees' && (w.species === 'slim' || KIT_TREES.has(w.species) || w.species === 'spire' || (w.species === 'seapine' && off + w.from > 800))) {
      return cut(w, (x) => mine.trees.push(x), true); // 받침대는 wayside.ts 가 세운다
    }
    if (w.kind === 'green' && !w.over && (w.leaf in MIX || w.leaf in BEDS || w.leaf === 'mass' || w.leaf === 'kudzu-even' || w.leaf === 'kudzu-light' || w.leaf === 'grove' || w.leaf === 'wildwood' || w.leaf === 'bluff' || w.leaf === 'clipped' || w.leaf === 'dense' || w.leaf === 'verge' || (w.leaf === 'box' && off + w.from > 800) || w.leaf === 'cane' || w.leaf === 'spray')) return cut(w, (x) => { mine.greens.push(x); noThicket.push([x.from, x.to]); }, true);
    const paved = SURFACES && !(off + w0(w) < FITTED[1] && off + w1(w) > FITTED[0]); if (paved && w.kind === 'pave' && (w.mat === 'motif' || w.mat === 'grate' || w.mat === 'long')) return cut(w, (x) => mine.paves.push(x));
    if (paved && w.kind === 'prop' && w.type === 'curb') return cut({ ...w, from: w.s, to: w.to ?? w.s + 2 }, (x) => mine.curbs.push({ ...x, s: x.from })).map((x) => ({ ...x, s: x.from }));
    if (paved && w.kind === 'prop' && within(w.s) && w.type === 'round-sign') { mine.signs.push(w); return []; }
    return [w];
  });
  const paths = def.paths?.flatMap((q) => (SURFACES && q.look === 'split' && !q.tone && !(off + q.from < FITTED[1] && off + q.to > FITTED[0]) ? cut(q, (x) => mine.paths.push(x)) : [q]));
  const restDef: SectionDef = { ...def, wayside, noThicket, ...(paths ? { paths } : {}) }, restData: SectionData = { ...data, def: restDef };
  return { rest: Object.create(field, { data: { value: restData } }) as TerrainField, mine };
}

const MIX = { hedge: [1.7, 0.46, 0.05, 0.05, 0.22, 0.22, 0, 0], dark: [1.5, 0.3, 0.5, 0.05, 0.08, 0.07, 0, 0], flower: [1.9, 0.12, 0, 0.12, 0.42, 0.34, 0, 0], gold: [7, 0, 0, 0.015, 0.14, 0.24, 0.6, 0], daisy: [3, 0.01, 0, 0.02, 0.55, 0.14, 0, 0.28], } as const, SHRUB = [[0.96, 0.98, 0.8], [0.86, 0.9, 0.8], [0.74, 0.72, 0.6]] as const;

/** 비탈과 들판의 심기 표. 지점마다 참고 자료의 풀 구성이 달라 종류를 나눈다.
 *  q(up, f, n, m) 은 그 자리에서 이 풀이 차지하는 몫: up 은 길 쪽 가장자리에서 잰 거리(m, 들쭉날쭉하게 흔든 값), f 는 폭에 대한 비율, n 은 3m 쯤의 무리, m 은 0.8m 쯤의 잔무리(0~1).
 *  w, k 는 높이 h 에 대한 폭과 키, c 는 색. 색은 각 참고 자료의 평균색에 맞췄다 */
type Rgb = readonly [number, number, number]; interface Part { set: 'wild' | 'herb' | 'bush'; v: number; w: number; k: number; c: Rgb; q: (up: number, f: number, n: number, m: number) => number }
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = (set: Part['set'], v: number, w: number, k: number, c: Rgb, q: Part['q']): Part => ({ set, v, w, k, c, q });
const DRY: Rgb = [0.74, 0.65, 0.56], FINE: Rgb = [0.68, 0.6, 0.38], LUSH: Rgb = [0.62, 0.62, 0.36];
const BEDS: Partial<Record<Green['leaf'], { /** 제곱미터마다 심는 수 */ per: number; /** 위쪽의 나무 */ trees?: boolean; parts: Part[] }>> = {
  turf: { per: 13, parts: [P('herb', 0, 2.3, 1.25, [0.6, 0.56, 0.32], () => 0.8), P('wild', 0, 1.1, 0.8, [0.66, 0.6, 0.46], (_u, _f, n) => 0.05 + 0.1 * n), P('wild', 1, 1, 1.1, [0.6, 0.56, 0.32], () => 0.1)] },
  // 49·52: 토끼풀이 섞인 짧은 풀, 안쪽 덤불 밑에는 마른 풀과 흰 꽃
  clover: { per: 12, parts: [P('wild', 4, 2.1, 1.15, [0.88, 0.8, 0.56], (_u, _f, n) => 0.25 + 0.45 * n), P('herb', 0, 2.5, 1.2, [0.7, 0.68, 0.4], (_u, _f, n, m) => 0.35 + 0.35 * (1 - n) * m), P('wild', 1, 1.3, 1.5, [0.7, 0.62, 0.4], (_u, f) => 0.05 + 0.18 * sm(0.6, 0.95, f)), P('wild', 0, 1.6, 1.3, DRY, (_u, f, n) => 0.02 + 0.2 * sm(0.7, 1, f) * n), P('wild', 3, 1.5, 2.2, [0.74, 0.7, 0.56], (_u, f, _n, m) => 0.14 * sm(0.72, 1, f) * m)] },
  // 37~40: 아래는 마른 풀이 늘어지고 그 위로 가는 풀과 작은 관목. 마른 풀과 푸른 풀은 무리의 가장자리에서 서로 섞인다
  slope: { per: 3.4, trees: true, parts: [P('wild', 0, 1.35, 0.95, DRY, (u, _f, n, m) => 0.24 + 1.5 * sm(2.8, 0.3, u) + 0.4 * sm(0.25, 0.85, n * 0.6 + m * 0.4)), P('wild', 1, 1.05, 0.8, FINE, (u, _f, n) => 0.42 + 0.3 * sm(0.9, 0, u) + 0.2 * (1 - n)), P('wild', 2, 1.35, 1, [0.62, 0.53, 0.32], (u, _f, n) => sm(1.2, 2.8, u) * (0.05 + 0.2 * (1 - n))), P('wild', 3, 1, 1.15, [0.68, 0.6, 0.5], (u) => 0.09 * sm(0.8, 2, u))] },
  // 41: 갈색 도는 잔가지 떨기나무 사이로 마른 줄기가 선다
  twig: { per: 3.6, parts: [P('wild', 2, 1.4, 1.1, [0.44, 0.38, 0.66], (u, _f, n) => 0.22 + 0.25 * n * sm(0.4, 2, u)), P('wild', 0, 1.3, 0.95, [0.52, 0.51, 0.72], (_u, f, _n, m) => 0.42 + 0.3 * m + 0.35 * sm(0.75, 1, f)), P('wild', 1, 1.05, 0.85, [0.5, 0.5, 0.62], () => 0.08), P('bush', 10, 0.8, 1, [1.15, 1.05, 1.05], (u, _f, _n, m) => 0.4 * sm(0.8, 2, u) * m), P('wild', 3, 1, 1.15, [0.66, 0.6, 0.5], () => 0.06)] },
  // 45·46·48: 노란 잔꽃이 짙은 잎 위에 점점이. 위로 갈수록 가는 풀에 섞여 사라진다
  bloom: { per: 9, parts: [P('wild', 4, 1.1, 0.75, [0.66, 0.66, 0.42], (u) => 0.12 + 0.9 * sm(0.7, 0, u)), P('wild', 6, 1.25, 1, [0.98, 0.92, 0.36], (u, f, n, m) => 1.7 * sm(0.1, 0.7, u) * sm(1, 0.45, f) * sm(0.24, 0.5, n * 0.6 + m * 0.4)), P('wild', 2, 1.3, 1, [0.52, 0.56, 0.32], (_u, _f, n) => 0.08 + 0.3 * (1 - n)), P('wild', 1, 1.15, 1.05, FINE, (_u, f) => 0.1 + 0.9 * sm(0.5, 1, f))] },
  // 14 비탈처럼 깎지 않은 풀밭: 누런 연두의 가는 풀에 잡풀과 마른 풀이 섞인다
  tall: { per: 5.5, parts: [P('wild', 1, 1.35, 1.2, [0.8, 0.72, 0.44], (_u, _f, n) => 0.5 + 0.3 * n), P('wild', 2, 1.6, 1, [0.7, 0.7, 0.42], (_u, _f, n) => 0.1 + 0.5 * (1 - n)), P('wild', 0, 1.4, 1, [0.72, 0.62, 0.44], (_u, _f, n, m) => 0.3 * n * m), P('wild', 3, 1.2, 1.3, [0.74, 0.7, 0.5], () => 0.05), P('herb', 0, 1.4, 0.9, [0.8, 0.76, 0.46], () => 0.25)] },
  // 26 앞쪽 비탈: 누런 연두의 짧은 잔디
  lawn: { per: 11, parts: [P('herb', 0, 3.4, 1.3, [1, 0.88, 0.48], () => 0.7), P('wild', 1, 2.4, 1.3, [0.95, 0.84, 0.5], (_u, _f, n) => 0.1 + 0.15 * n), P('wild', 4, 2, 0.8, [0.72, 0.72, 0.44], (_u, _f, n, m) => 0.12 * (1 - n) * m)] },
  // 26 동쪽 비탈·46: 아래는 짙은 초록 잡풀과 낮은 떨기가 빽빽하고, 위로 갈수록 볏짚빛 가는 풀이 섞인다
  weedy: { per: 6.5, parts: [P('wild', 2, 1.3, 0.95, [0.52, 0.64, 0.46], (_u, f, n) => 1.5 * sm(0.42, 0.1, f + 0.2 * n) + 0.1), P('bush', 2, 0.9, 0.8, [0.72, 0.84, 0.62], (_u, f, n) => 0.12 * n * sm(0.5, 0.1, f)), P('wild', 1, 1.1, 0.95, [0.66, 0.62, 0.56], (_u, f, _n, m) => 0.08 + 0.1 * m + 0.55 * sm(0.2, 0.5, f)), P('wild', 0, 1.15, 0.85, [0.7, 0.6, 0.62], (_u, f, n) => 0.02 + 0.5 * (0.4 + n) * sm(0.28, 0.62, f)), P('wild', 3, 0.9, 1.1, [0.66, 0.62, 0.56], (_u, f) => 0.03 + 0.05 * f)] },
  // 32~36 비탈: 마른 갈색 풀이 바탕, 발치는 짙은 잡풀, 중턱 아래에 푸른 떨기와 마른 가지가 드문드문
  scrub: { per: 3.6, trees: true, parts: [P('wild', 0, 1.35, 0.95, [0.62, 0.58, 0.54], (u, _f, n) => 1.7 * sm(0.7, 2, u) * (0.7 + 0.5 * n)), P('wild', 2, 1.3, 0.9, [0.36, 0.43, 0.28], (u) => 2 * sm(1.8, 0.4, u) + 0.05), P('bush', 1, 1.3, 1.5, [0.62, 0.56, 0.44], (u, f, n) => 0.2 * sm(0.6, 2, u) * sm(0.75, 0.3, f) * n), P('bush', 2, 1.2, 1.35, [0.56, 0.62, 0.36], (u, f, n) => 0.24 * sm(0.6, 1.6, u) * sm(0.6, 0.15, f) * sm(0.5, 0.75, n)), P('wild', 1, 1.15, 1, [0.66, 0.6, 0.42], (u, _f, n) => 0.12 + 0.45 * sm(0.55, 0.2, n) * sm(0.6, 2, u))] },
  // 31 비탈: 누런 올리브빛 마른 풀, 발치는 싱싱한 잡풀에 노란 꽃 몇 송이
  // 아라 33·35: 갈색 마른 풀과 덩굴이 비탈을 덮고, 초록 덤불은 발치 1m 남짓과 드문 무리에만
  parched: { per: 5.6, trees: true, parts: [P('wild', 0, 1.45, 1.05, [0.8, 0.67, 0.62], (u, _f, n) => 1.8 * sm(-0.2, 0.7, u) * (0.75 + 0.4 * n)), P('wild', 1, 1.2, 1.05, [0.78, 0.66, 0.56], (u, _f, n) => 0.35 * sm(0.3, 1.2, u) * (1.2 - n)), P('wild', 2, 1.2, 0.75, [0.38, 0.47, 0.32], (u) => 1.9 * sm(0.9, 0.2, u)), P('wild', 2, 1.4, 1, [0.44, 0.44, 0.32], (u, _f, n) => 0.7 * sm(1, 3, u) * sm(0.7, 0.86, n)), P('bush', 2, 1.15, 1.3, [0.5, 0.54, 0.36], (u, _f, n) => 0.045 * sm(1.2, 3, u) * sm(0.7, 0.86, n)), P('bush', 1, 1.2, 1.3, [0.7, 0.6, 0.52], (u, _f, n) => 0.035 * sm(0.8, 2.4, u) * n)] },
  heath: { per: 4.4, parts: [P('wild', 0, 1.3, 0.9, [0.68, 0.64, 0.6], (u, _f, n) => 1.5 * sm(1, 3, u) * (0.5 + n)), P('wild', 1, 1.15, 0.95, [0.74, 0.66, 0.54], (u) => 0.3 + 0.5 * sm(0.5, 2, u)), P('wild', 2, 1.4, 0.95, [0.52, 0.64, 0.44], (u, _f, n) => 1.5 * sm(2.2, 0.5, u) + 0.25 * n), P('wild', 6, 0.55, 0.95, [0.86, 0.76, 0.26], (u, _f, _n, m) => 0.1 * m * sm(6, 1, u)), P('bush', 2, 1.1, 1.3, [0.6, 0.62, 0.42], (_u, f, n) => 0.1 * sm(0.5, 1, f) * sm(0.5, 0.8, n)), P('wild', 3, 1, 1.15, [0.78, 0.72, 0.56], () => 0.06)] },
  // 길가 덤불(남한강 10·81): 여러 잎이 섞인 짙은 떨기가 겹치고 발치에 잡풀이 깔린다. h 는 떨기의 키
  fresh: { per: 1.7, parts: [P('bush', 7, 1.1, 1.1, [1.4, 1.5, 0.6], (_u, _f, n) => 0.35 + 0.7 * n), P('bush', 7, 0.95, 0.85, [1.2, 1.25, 0.6], (_u, _f, n) => 0.75 * (1 - n)), P('bush', 4, 0.9, 1.15, [1.25, 1.35, 0.55], (_u, _f, _n, m) => 0.2 * m), P('wild', 2, 0.6, 0.4, [0.9, 0.95, 0.45], (u) => 1.6 * sm(0.9, 0.2, u) + 0.06)] },
  thicket: { per: 1.7, parts: [P('bush', 7, 1.1, 1.05, [0.68, 0.7, 0.47], (_u, _f, n) => 0.25 + 0.7 * n), P('bush', 7, 0.95, 0.85, [0.5, 0.58, 0.46], (_u, _f, n) => 0.8 * (1 - n)), P('bush', 4, 0.9, 1.15, [0.62, 0.68, 0.42], (_u, _f, _n, m) => 0.16 * m), P('wild', 2, 0.6, 0.4, [0.6, 0.66, 0.4], (u) => 2.2 * sm(0.9, 0.2, u) + 0.06)] },
  // 덩굴이 덮은 비탈(남한강 70·81): 낮은 덩굴이 땅을 빈틈없이 덮고 군데군데 솟는다. h 는 덮개의 두께
  creeper: { per: 2.4, parts: [P('bush', 8, 2, 1.25, [1.06, 0.98, 0.52], (_u, _f, n) => 0.15 + 0.9 * sm(0.3, 0.7, n)), P('bush', 8, 1.8, 1, [0.64, 0.7, 0.48], (_u, _f, n) => 0.8 * sm(0.65, 0.3, n)), P('bush', 7, 1.6, 2.3, [0.66, 0.7, 0.44], (_u, _f, n, m) => 0.5 * sm(0.55, 0.75, n * 0.65 + m * 0.35)), P('wild', 2, 1.2, 0.9, [0.7, 0.76, 0.46], (u) => 0.9 * sm(0.9, 0.1, u) + 0.12)] },
  // 덩굴 비탈의 듬성한 변형: 덩굴이 무리 지어 덮고 사이로 흙이 드러난다
  'creeper-thin': { per: 2.4, parts: [P('bush', 8, 2, 1.25, [1.06, 0.98, 0.52], (_u, _f, n, m) => 1.3 * sm(0.5, 0.68, n * 0.7 + m * 0.3)), P('bush', 7, 1.5, 1.9, [0.66, 0.7, 0.44], (_u, _f, n) => 0.3 * sm(0.6, 0.8, n)), P('wild', 0, 1.1, 0.7, [0.7, 0.6, 0.5], (_u, _f, n) => 0.12 * sm(0.55, 0.3, n)), P('wild', 2, 1.1, 0.8, [0.7, 0.76, 0.46], (_u, _f, n, m) => 0.2 * m * sm(0.35, 0.55, n)), P('bush', -1, 0, 0, DRY, (_u, _f, n, m) => 1.1 * sm(0.6, 0.42, n * 0.7 + m * 0.3))] },
  // 칡이 섞인 덤불(남한강 10, 북한강, 새재): 짙은 떨기 위로 크고 둥근 칡잎이 무리 지어 덮는다
  kudzu: { per: 1.8, parts: [P('bush', 9, 1.35, 0.95, [0.8, 0.84, 0.5], (_u, _f, n, m) => 0.08 + 0.9 * sm(0.46, 0.7, n * 0.6 + m * 0.4)), P('bush', 7, 1.05, 1, [0.62, 0.66, 0.46], (_u, _f, n) => 0.35 + 0.5 * (1 - n)), P('bush', 4, 0.9, 1.15, [0.62, 0.68, 0.42], (_u, _f, _n, m) => 0.12 * m), P('bush', 9, 0.8, 0.45, [0.86, 0.9, 0.52], (u, _f, n) => 0.9 * n * sm(1, 0.2, u)), P('wild', 2, 0.6, 0.4, [0.6, 0.66, 0.4], (u) => 1.2 * sm(0.9, 0.2, u) + 0.05)] },
  // 한강 17~30 비탈: 짧게 깎인 누런 연두 풀이 바탕(땅빛은 BED_PAINT 가 얼룩지게 칠한다), 드문드문 웃자란 잡풀 포기, 발치는 베어 누운 마른 풀. h 는 웃자란 포기의 키
  sward: { per: 2.6, parts: [P('wild', 9, 2, 0.8, [1.07, 1.03, 0.56], (u) => 0.62 * sm(0.3, 1.2, u)), P('wild', 9, 1.9, 1.25, [0.88, 0.96, 0.48], (_u, _f, n, m) => 0.5 * sm(0.5, 0.8, n * 0.5 + m * 0.5)), P('wild', 1, 1.5, 1.15, [0.98, 0.96, 0.46], (u, _f, _n, m) => 0.16 * sm(0.6, 0.9, m) * sm(1, 2, u)), P('wild', 2, 2, 1.1, [0.75, 0.84, 0.42], (u, _f, n) => 0.05 * sm(0.6, 0.8, n) * sm(1, 2, u)), P('wild', 0, 1.7, 0.5, [0.72, 0.68, 0.46], (_u, _f, n) => 0.14 * sm(0.45, 0.2, n)), P('wild', 8, 2.7, 0.8, [0.72, 0.66, 0.5], (u) => 1.1 * sm(1.5, 0.5, u))] },
  // 여름 길섶: sward 와 같은 짧은 풀에 마른 풀 없이 푸른 잡풀이 발치를 덮는다(새재 55km 뒤)
  saeVerge: { per: 2.6, parts: [P('wild', 9, 2, 0.8, [0.82, 1, 0.5], (u) => 0.62 * sm(0.3, 1.2, u)), P('wild', 9, 1.9, 1.25, [0.7, 0.92, 0.44], (_u, _f, n, m) => 0.5 * sm(0.5, 0.8, n * 0.5 + m * 0.5)), P('wild', 1, 1.5, 1.15, [0.72, 0.86, 0.42], (u, _f, _n, m) => 0.16 * sm(0.6, 0.9, m) * sm(1, 2, u)), P('wild', 2, 2, 1.1, [0.62, 0.8, 0.4], (u, _f, n) => 0.05 * sm(0.6, 0.8, n) * sm(1, 2, u)), P('herb', 0, 2, 1, [0.62, 0.72, 0.36], (u) => 0.55 * sm(1.6, 0.4, u))] },
  // 비탈 위쪽의 짙은 덤불 띠: 떨기마다 키가 달라 윗선이 울퉁불퉁하다
  brow: { per: 0.95, parts: [P('bush', 7, 1.15, 1.05, [0.75, 0.84, 0.59], (_u, _f, n) => 0.3 + 0.5 * n), P('bush', 11, 1.2, 0.8, [0.72, 0.81, 0.62], (_u, _f, n) => 0.7 * (1 - n)), P('bush', 4, 1.1, 1.3, [0.87, 0.94, 0.59], (_u, _f, n, m) => 0.3 * n * m), P('bush', 9, 0.9, 0.6, [0.87, 0.94, 0.59], (u) => 0.5 * sm(1, 0.2, u))] },
  // 베어 누운 마른 풀(한강 3·6~9): 볏짚빛 풀이 납작하게 깔리고 사이로 짧은 풀이 조금 돋는다. h 는 0.2 안팎
  hay: { per: 3.4, parts: [P('wild', 8, 5.2, 2.6, [0.55, 0.525, 0.47], (_u, _f, n) => 0.7 + 0.3 * n), P('wild', 8, 4.6, 2.2, [0.455, 0.445, 0.365], (_u, _f, n) => 0.35 * (1 - n)), P('wild', 9, 2.6, 1.1, [0.67, 0.64, 0.45], (_u, _f, _n, m) => 0.16 * m)] },
  // 흰 개망초 들판(한강 2·3): 길섶 두어 걸음은 푸른 잡풀과 가는 풀, 그 안쪽은 잔 흰 꽃이 윗면에 넓게 흩어진다. h 는 꽃의 키
  fleabane: { per: 3.4, parts: [P('wild', 10, 1.15, 1, [0.96, 0.98, 0.84], (u, _f, n, m) => sm(0.8, 4, u) * (0.1 + 0.8 * sm(0.38, 0.72, n * 0.6 + m * 0.4)) + 0.05 * m), P('wild', 1, 1.1, 1, [0.72, 0.64, 0.37], (_u, _f, n) => 0.42 + 0.35 * (1 - n)), P('wild', 2, 0.95, 0.7, [0.52, 0.59, 0.34], (u, _f, n) => 0.3 * sm(3.4, 0.6, u) * n + 0.1 * (1 - n)), P('wild', 7, 0.8, 1, [0.67, 0.66, 0.38], (_u, _f, n) => 0.1 + 0.2 * (1 - n)), P('wild', 0, 1.1, 0.8, [0.65, 0.53, 0.4], (_u, _f, n) => 0.07 * n)] },
  // 길섶의 좁은 흰 개망초 띠(북한강 1.0km): 길 가장자리부터 빽빽하게 핀다
  daisyrow: { per: 6.5, parts: [P('wild', 10, 1.15, 1, [0.98, 1, 0.88], (_u, _f, n) => 0.55 + 0.45 * n), P('wild', 2, 0.95, 0.6, [0.52, 0.6, 0.34], (_u, _f, n) => 0.22 * (1 - n) + 0.06)] },
  // 우거진 잡풀 둑(한강 7): 사람 키의 풀과 넓은 잎 사이로 흰 꽃과 마른 풀이 섞인다
  rank: { per: 3, parts: [P('wild', 7, 0.85, 1, [0.53, 0.52, 0.37], (_u, _f, n) => 0.3 + 0.3 * (1 - n)), P('wild', 3, 0.85, 0.95, [0.64, 0.56, 0.48], (_u, _f, n, m) => 0.55 * sm(0.35, 0.7, n * 0.5 + m * 0.5)), P('wild', 1, 0.8, 0.7, [0.53, 0.45, 0.32], (u) => 0.25 + 0.6 * sm(1.4, 0.2, u)), P('wild', 0, 0.8, 0.6, [0.53, 0.41, 0.35], (u, _f, n) => 0.12 + 0.3 * n * sm(2.5, 0.6, u)), P('bush', 7, 0.6, 0.62, [0.46, 0.46, 0.34], (_u, _f, n) => 0.12 * n)] },
  // 황화코스모스 꽃밭(한강 40): 짙은 초록 잎줄기 위로 주황 꽃이 점점이. 길 쪽은 낮다
  cosmos: { per: 4.4, parts: [P('wild', 11, 1.05, 1, [0.98, 0.94, 0.72], (_u, _f, n, m) => 0.55 + 0.6 * sm(0.3, 0.6, n * 0.5 + m * 0.5)), P('wild', 1, 0.95, 0.8, [0.54, 0.59, 0.32], () => 0.3), P('wild', 7, 0.7, 0.85, [0.54, 0.59, 0.32], (_u, f) => 0.2 * sm(0.4, 0.9, f))] },
  // 엉킨 마른 가지(35·36): 다른 풀 위에 겹쳐 심는다
  snarl: { per: 0.6, parts: [P('bush', 10, 1.4, 1, [1.36, 1.42, 1.46], (_u, _f, n) => sm(0.34, 0.56, n)), P('bush', -1, 0, 0, DRY, (_u, _f, n) => sm(0.56, 0.34, n))] },
  // 엉킨 굵은 덩굴 줄기(43): 잎이 거의 없는 회갈색 덩어리. h 는 비탈에서 솟은 높이
  tangle: { per: 1.1, parts: [P('bush', 13, 1.9, 1, [0.82, 0.77, 0.8], () => 1)] },
  // 50 물가: 난간 너머 비탈의 싱싱한 잡풀과 군데군데 솟은 떨기, 가는 풀
  bank: { per: 6, parts: [P('wild', 2, 1.4, 0.95, [0.66, 0.84, 0.46], (_u, _f, n) => 0.7 + 0.4 * n), P('bush', 4, 1.2, 1.35, [0.74, 0.86, 0.46], (_u, _f, n) => 0.16 * sm(0.5, 0.75, n)), P('wild', 1, 1.1, 1.1, [0.76, 0.8, 0.48], (_u, _f, n) => 0.12 + 0.3 * (1 - n)), P('wild', 3, 0.9, 1.45, [0.7, 0.66, 0.46], (_u, _f, _n, m) => 0.03 * m), P('herb', 1, 0.8, 1, [0.8, 0.9, 0.55], () => 0.1)] },
  // 46: 짙은 떨기가 우거지고 그 위에 노란 잔꽃이 드문드문 앉는다
  briar: { per: 4.6, parts: [P('wild', 2, 1.4, 1, [0.42, 0.5, 0.3], (_u, _f, n) => 0.5 + 0.5 * n), P('wild', 4, 1, 0.55, [0.5, 0.56, 0.36], (u) => 0.1 + 0.9 * sm(0.8, 0, u)), P('wild', 6, 0.3, 1.02, [0.9, 0.8, 0.16], (u, _f, _n, m) => (1.5 + 0.6 * m) * sm(0, 0.3, u) * sm(13, 5, u)), P('wild', 1, 1.2, 1.05, [0.56, 0.54, 0.36], (_u, f, n) => 0.08 + 0.35 * sm(0.4, 1, f) * n), P('bush', 2, 1, 1.15, [0.62, 0.62, 0.42], (u, _f, n) => 0.05 * sm(1.5, 3, u) * (1 - n))] },
  // 45 위쪽·48 비탈·52: 볏짚빛 도는 가는 풀에 흰 꽃이 무리 진다
  meadow: { per: 5, parts: [P('wild', 1, 1.15, 1, [0.98, 0.82, 0.62], () => 0.62), P('wild', 0, 1.3, 0.95, [0.94, 0.86, 0.68], (_u, _f, n) => 0.16 + 0.26 * n), P('herb', 2, 0.95, 1.2, [0.96, 0.92, 0.84], (_u, _f, n, m) => 0.7 * sm(0.45, 0.75, n * 0.5 + m * 0.5)), P('wild', 3, 0.9, 1.25, [0.78, 0.7, 0.56], () => 0.1), P('wild', 2, 1.1, 0.9, [0.56, 0.54, 0.32], (_u, _f, n) => 0.1 * (1 - n))] },
  // 50: 길섶 1.5m 는 낮은 풀, 그 뒤로 사람 키의 부들밭. 51: 밝은 갈대가 한쪽으로 눕는다
  cattail: { per: 3.4, parts: [P('wild', 4, 0.46, 0.2, [0.62, 0.62, 0.4], (u) => 5 * sm(1.9, 1, u)), P('wild', 1, 0.45, 0.4, LUSH, (u) => 0.8 * sm(2.4, 1.2, u)), P('wild', 5, 0.86, 1, [0.98, 0.98, 0.76], (u) => sm(1.1, 1.9, u)), P('wild', 7, 0.62, 0.8, [0.7, 0.72, 0.48], (u, _f, n) => 0.28 * n * sm(1, 1.7, u))] },
reed: { per: 5.2, parts: [P('wild', 4, 0.56, 0.3, [0.6, 0.62, 0.4], (u) => 4 * sm(2.1, 1.1, u)), P('wild', 1, 0.5, 0.5, LUSH, (u) => 0.6 * sm(2.6, 1.3, u)), P('wild', 7, 0.95, 1, [0.62, 0.66, 0.46], (u) => 0.62 * sm(1, 2, u)), P('wild', 5, 0.95, 0.98, [0.74, 0.78, 0.5], (u, _f, n) => (0.2 + 0.3 * n) * sm(1.2, 2, u)), P('wild', 1, 0.95, 0.72, [0.6, 0.66, 0.38], (u) => 0.4 * sm(1.2, 2, u))] },
  // 49·44·46: 가지가 옆으로 층진 깃꼴잎 덤불. 밑동에는 마른 풀과 흰 꽃
  layer: { per: 2.6, parts: [P('bush', 4, 1.15, 1, [0.8, 0.84, 0.6], (u) => 0.75 * sm(0.3, 1.5, u)), P('bush', 2, 0.9, 0.85, [0.84, 0.82, 0.5], (u, _f, n) => 0.22 * n * sm(0.3, 1.2, u)), P('wild', 2, 0.6, 0.55, [0.66, 0.6, 0.38], (u) => 0.2 + 1.2 * sm(1.6, 0.2, u)), P('wild', 3, 0.42, 0.5, [0.74, 0.7, 0.56], (u) => 0.12 + 1.1 * sm(1.4, 0.1, u)), P('wild', 1, 0.42, 0.42, [0.72, 0.64, 0.42], (u) => 1.6 * sm(1.3, 0, u))] },
};
/** 한강과 아라는 봄(3월) 참고 자료의 마른 풀을 여름 풀로 바꾼다. 다른 노선의 섞임(BEDS)은 그대로 둔다 */
const SUMMER: typeof BEDS = {
  hay: { per: 4.6, parts: [P('wild', 9, 2.4, 1.15, [0.8, 0.98, 0.5], (_u, _f, n) => 0.55 + 0.3 * n), P('wild', 2, 1.7, 1.15, [0.56, 0.72, 0.4], (_u, _f, n) => 0.2 + 0.4 * (1 - n)), P('wild', 1, 1.3, 1.2, [0.62, 0.74, 0.36], (_u, _f, _n, m) => 0.22 * m)] },
  sward: { per: 2.6, parts: [P('wild', 9, 2, 0.8, [0.84, 0.98, 0.52], (u) => 0.62 * sm(0.1, 1, u)), P('wild', 9, 1.9, 1.25, [0.72, 0.92, 0.46], (_u, _f, n, m) => 0.5 * sm(0.5, 0.8, n * 0.5 + m * 0.5)), P('wild', 1, 1.5, 1.15, [0.76, 0.92, 0.44], (u, _f, _n, m) => 0.16 * sm(0.6, 0.9, m) * sm(1, 2, u)), P('wild', 2, 2, 1.1, [0.66, 0.84, 0.42], (u, _f, n) => 0.08 * sm(0.6, 0.8, n) * sm(1, 2, u)), P('wild', 9, 2.4, 0.8, [0.74, 0.9, 0.46], (u) => 0.6 * sm(1.5, 0.5, u))] },
  layer: { per: 2.6, parts: BEDS.layer!.parts.map((q, i) => ({ ...q, c: ([[0.58, 0.76, 0.46], [0.6, 0.76, 0.42], [0.52, 0.62, 0.34], [0.66, 0.7, 0.48], [0.6, 0.68, 0.38]] as Rgb[])[i] })) },
  // 아라 9~12km 비탈: 섞임의 짜임(발치 잡풀, 무리, 떨기)은 그대로 두고 마른 줄기를 푸른 잎으로 바꾼다
  slope: { per: 3.4, trees: true, parts: [P('wild', 1, 1.35, 0.95, [0.56, 0.68, 0.36], (u, _f, n, m) => 0.24 + 1.5 * sm(2.8, 0.3, u) + 0.4 * sm(0.25, 0.85, n * 0.6 + m * 0.4)), P('wild', 1, 1.05, 0.8, [0.66, 0.76, 0.4], (u, _f, n) => 0.42 + 0.3 * sm(0.9, 0, u) + 0.2 * (1 - n)), P('wild', 2, 1.35, 1, [0.54, 0.66, 0.38], (u, _f, n) => sm(1.2, 2.8, u) * (0.15 + 0.35 * (1 - n))), P('wild', 3, 1, 1.15, [0.64, 0.7, 0.46], (u) => 0.09 * sm(0.8, 2, u))] },
  twig: { per: 3.6, parts: [P('wild', 2, 1.4, 1.1, [0.5, 0.62, 0.36], (u, _f, n) => 0.22 + 0.25 * n * sm(0.4, 2, u)), P('wild', 1, 1.3, 0.95, [0.58, 0.7, 0.38], (_u, f, _n, m) => 0.42 + 0.3 * m + 0.35 * sm(0.75, 1, f)), P('wild', 1, 1.05, 0.85, [0.64, 0.74, 0.4], () => 0.08), P('bush', 7, 0.8, 1, [0.56, 0.66, 0.42], (u, _f, _n, m) => 0.4 * sm(0.8, 2, u) * m), P('wild', 3, 1, 1.15, [0.62, 0.7, 0.46], () => 0.06)] },
  scrub: { per: 3.6, trees: true, parts: [P('wild', 1, 1.35, 0.95, [0.56, 0.68, 0.38], (u, _f, n) => 1.7 * sm(0.7, 2, u) * (0.7 + 0.5 * n)), P('wild', 2, 1.3, 0.9, [0.42, 0.54, 0.3], (u) => 2 * sm(1.8, 0.4, u) + 0.2), P('bush', 1, 1.3, 1.5, [0.54, 0.64, 0.4], (u, f, n) => 0.2 * sm(0.6, 2, u) * sm(0.75, 0.3, f) * n), P('bush', 2, 1.2, 1.35, [0.52, 0.64, 0.36], (u, f, n) => 0.24 * sm(0.6, 1.6, u) * sm(0.6, 0.15, f) * sm(0.5, 0.75, n)), P('wild', 1, 1.15, 1, [0.62, 0.72, 0.4], (u, _f, n) => 0.12 + 0.45 * sm(0.55, 0.2, n) * sm(0.6, 2, u))] },
  parched: { per: 5.6, trees: true, parts: [P('wild', 1, 1.45, 1.05, [0.58, 0.7, 0.38], (u, _f, n) => 1.3 * sm(-0.2, 0.7, u) * (0.75 + 0.4 * n)), P('wild', 2, 1.35, 1, [0.5, 0.62, 0.36], (u, _f, n) => 0.8 * sm(0.3, 1.2, u) * (1.2 - n)), P('wild', 2, 1.2, 0.75, [0.44, 0.58, 0.32], (u) => 1.9 * sm(0.9, 0.2, u)), P('wild', 2, 1.4, 1, [0.46, 0.58, 0.34], (u, _f, n) => 0.7 * sm(1, 3, u) * sm(0.7, 0.86, n)), P('bush', 2, 1.15, 1.3, [0.5, 0.62, 0.36], (u, _f, n) => 0.045 * sm(1.2, 3, u) * sm(0.7, 0.86, n)), P('bush', 1, 1.2, 1.3, [0.54, 0.64, 0.4], (u, _f, n) => 0.035 * sm(0.8, 2.4, u) * n)] },
  snarl: { per: 0.6, parts: [P('bush', 7, 1.3, 0.9, [0.6, 0.7, 0.42], (_u, _f, n) => sm(0.34, 0.56, n)), P('bush', -1, 0, 0, DRY, (_u, _f, n) => sm(0.56, 0.34, n))] },
  heath: { per: 4.4, parts: [P('wild', 1, 1.25, 0.95, [0.56, 0.68, 0.36], (u, _f, n) => 1.1 * sm(1, 3, u) * (0.5 + n)), P('wild', 1, 1.15, 0.95, [0.64, 0.74, 0.4], (u) => 0.3 + 0.5 * sm(0.5, 2, u)), P('wild', 2, 1.4, 0.95, [0.52, 0.66, 0.42], (u, _f, n) => 1.5 * sm(2.2, 0.5, u) + 0.4 * n), P('wild', 6, 0.55, 0.95, [0.86, 0.76, 0.26], (u, _f, _n, m) => 0.1 * m * sm(6, 1, u)), P('bush', 2, 1.1, 1.3, [0.52, 0.64, 0.4], (_u, f, n) => 0.1 * sm(0.5, 1, f) * sm(0.5, 0.8, n)), P('wild', 3, 1, 1.15, [0.66, 0.72, 0.46], () => 0.06)] },
};
const SUMMER_GROUND: typeof BED_GROUND = { hay: [0.76, 0.86, 0.5], sward: [0.92, 0.98, 0.56], heath: [0.6, 0.68, 0.42], slope: [0.66, 0.72, 0.44], twig: [0.56, 0.62, 0.38], scrub: [0.52, 0.58, 0.36], parched: [0.6, 0.68, 0.42] };
/** 새재(9월)의 깎은 비탈: 남한강 가을 참고 자료의 누런 풀과 달리 푸르다 */
const SAE_BEDS: typeof BEDS = {
  sward: { per: 2.6, parts: [P('wild', 9, 2, 0.8, [0.86, 1.02, 0.54], (u) => 0.62 * sm(0.3, 1.2, u)), P('wild', 9, 1.9, 1.25, [0.74, 0.95, 0.47], (_u, _f, n, m) => 0.5 * sm(0.5, 0.8, n * 0.5 + m * 0.5)), P('wild', 1, 1.5, 1.15, [0.82, 0.95, 0.46], (u, _f, _n, m) => 0.16 * sm(0.6, 0.9, m) * sm(1, 2, u)), P('wild', 2, 2, 1.1, [0.75, 0.84, 0.42], (u, _f, n) => 0.05 * sm(0.6, 0.8, n) * sm(1, 2, u)), P('wild', 0, 1.7, 0.5, [0.72, 0.68, 0.46], (_u, _f, n) => 0.14 * sm(0.45, 0.2, n)), P('wild', 8, 2.7, 0.8, [0.6, 0.66, 0.46], (u) => 0.4 * sm(1.5, 0.5, u))] },
};
const isSummer = (def: SectionDef) => !!def.hangang || def.id === 'ara';
/** 심은 풀 밑의 땅빛. up 은 길 쪽 가장자리에서 잰 거리 */
export const bedTone = (def: SectionDef, leaf: Green['leaf'], s: number, up: number): Rgb => {
  if (def.id === 'saejae') { const k = SAE_PAINT[leaf]?.(s, up) ?? BED_PAINT[leaf]?.(s, up) ?? SAE_GROUND[leaf]; if (k) return k; }
  const c = isSummer(def) ? SUMMER_GROUND[leaf] : undefined; if (!c) return BED_PAINT[leaf]?.(s, up) ?? BED_GROUND[leaf]!;
  const k = 0.86 + 0.28 * (0.6 * blot(s * 0.11, up * 0.42) + 0.4 * blot(s * 0.31 + 50, up * 0.8)); return [c[0] * k, c[1] * k, c[2] * k];
};
/** 화단 산울타리의 어두운 속 */
const CORE = new THREE.MeshLambertMaterial({ color: '#22301a', side: THREE.DoubleSide });
/** 심은 풀 사이로 보이는 땅빛(예전 잔디 색에 곱한다). lawn.ts 가 쓴다 */
export const BED_GROUND: Partial<Record<Green['leaf'], Rgb>> = { turf: [0.86, 0.66, 0.5], clover: [0.86, 0.7, 0.5], slope: [0.92, 0.62, 0.62], twig: [0.72, 0.52, 0.58], bloom: [0.7, 0.62, 0.46], meadow: [1.2, 0.86, 0.72], cattail: [0.6, 0.56, 0.44], reed: [0.7, 0.68, 0.46], layer: [0.62, 0.54, 0.44], lawn: [1.35, 1.05, 0.68], tall: [0.95, 0.8, 0.55], weedy: [0.5, 0.55, 0.42], bank: [0.62, 0.62, 0.4], thicket: [0.42, 0.38, 0.32], fresh: [0.42, 0.38, 0.32], creeper: [0.42, 0.42, 0.32], 'creeper-thin': [1.0, 0.62, 0.66], kudzu: [0.42, 0.38, 0.32], mass: [0.3, 0.3, 0.24], 'kudzu-even': [0.3, 0.32, 0.22], 'kudzu-light': [0.36, 0.38, 0.24], tangle: [0.36, 0.32, 0.3], grove: [0.3, 0.3, 0.22], sward: [1.2, 1.02, 0.62], brow: [0.34, 0.36, 0.26], hay: [1.2, 0.9, 0.88], fleabane: [0.7, 0.7, 0.46], rank: [0.6, 0.56, 0.4], cosmos: [0.5, 0.52, 0.34], clipped: [0.34, 0.32, 0.26], dense: [0.3, 0.3, 0.24], verge: [0.7, 0.7, 0.42], scrub: [0.72, 0.6, 0.6], parched: [0.82, 0.66, 0.6], heath: [0.82, 0.7, 0.64], briar: [0.44, 0.42, 0.32], wildwood: [0.2, 0.2, 0.15], bluff: [0.5, 0.4, 0.32] };
/** 격자 잡음(0~1): 사인 무늬처럼 되풀이되는 둥근 얼룩이 생기지 않는다 */
/** 새재에서 갈아 끼우는 풀 바닥 색. 가을 참고 자료에 맞춘 붉은 흙빛 대신 풀빛이다 */
const SAE_GROUND: typeof BED_GROUND = { heath: [0.66, 0.78, 0.46], lawn: [0.98, 1.12, 0.62] };
const SAE_PAINT: typeof BED_PAINT = {
  sward: (s, up) => { const n = 0.6 * blot(s * 0.11, up * 0.42) + 0.4 * blot(s * 0.31 + 50, up * 0.8), t = 0.84 + 0.32 * n, y = sm(0.62, 0.3, n), d = sm(2.2, 0.4, up); return [(1.06 + 0.22 * y) * t * (1 - d) + 1.08 * d, (1.34 + 0.02 * y) * t * (1 - d) + 1.04 * d, (0.52 + 0.1 * y) * t * (1 - d) + 0.7 * d]; },
};
const cell = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
/** 덤불 비탈(bluff)의 떨기별 색: 섞인 떨기, 덩굴, 칡, 쥐똥나무 */
const BLUFF: Record<number, Rgb> = { 7: [0.72, 0.8, 0.5], 8: [0.74, 0.78, 0.46], 9: [0.46, 0.52, 0.34], 11: [0.72, 0.82, 0.5] };
const blot = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
/** 얼룩진 땅빛: 깎은 풀 비탈은 짙은 데와 옅은 데가 비탈을 따라 가로로 길게 섞이고, 발치(길 쪽 가장자리에서 1.5m)는 조금 바랬다. 여름 풀빛이다. up 은 길 쪽 가장자리에서 잰 거리 */
export const BED_PAINT: Partial<Record<Green['leaf'], (s: number, up: number) => Rgb>> = {
  sward: (s, up) => { const n = 0.6 * blot(s * 0.11, up * 0.42) + 0.4 * blot(s * 0.31 + 50, up * 0.8), t = 0.84 + 0.32 * n, y = sm(0.62, 0.3, n), d = sm(2.2, 0.4, up); return [(1.48 + 0.34 * y) * t * (1 - d) + 1.35 * d, (1.36 + 0.02 * y) * t * (1 - d) + 0.98 * d, (0.52 + 0.1 * y) * t * (1 - d) + 0.8 * d]; },
  saeVerge: (s, up) => { const n = 0.6 * blot(s * 0.11, up * 0.42) + 0.4 * blot(s * 0.31 + 50, up * 0.8), t = 0.84 + 0.32 * n, y = sm(0.62, 0.3, n); return [(1.02 + 0.2 * y) * t, (1.16 + 0.04 * y) * t, (0.5 + 0.08 * y) * t]; },
};

export async function buildModels(pace: Pace, field: TerrainField, mine: Share | null, kit: Kit, t: Tier, floor: Floor) {
  const group = new THREE.Group(), all: Scatter[] = [], idle = { group, detail(_: number) {}, update(_x: number, _z: number, _yaw: number, _fov: number, _sight?: (x: number, z: number) => boolean) {} }; if (!mine) return idle;
  const route = reach(field.route), high = t.name === 'high', D = high ? 1 : 0.55, G = (n: string) => { const g = kit.geo.get(n) ?? (EXTRA.some(([, x]) => x.test(n)) ? kit.geo.get('slim_0_2') /* 이 노선에서 심지 않는 종류의 빈자리 */ : undefined); if (!g) throw new Error(`모형 없음: ${n}`); return g; }, lods = (n: string) => [0, 1, 2].map((l) => G(`${n}_${l}`));
  const anchor = [...mine.paths, ...mine.trees][0], O = route.at(anchor ? (anchor.from + anchor.to) / 2 : 0), /** 물건마다 자리로 씨를 다시 정한다. 앞쪽 물건이 늘거나 줄어도, 앞부분만 먼저 지어도 뒤의 나무와 풀이 달라지지 않는다 */ r = seeded(7311 + Math.round(mine.from)); group.position.set(O.x, O.y, O.z);
  const even = (s: number, l: number) => Math.min(7.4, field.flat(s, l) - 0.1);
  /** 길과 나란히 평평한 자리는 길 높이, 그 밖은 땅 높이 */
  const H = (s: number, l: number, dy = 0) => { const p = route.offset(s, l); return (Math.abs(l) < even(s, l) || (route.isBridge(s) && Math.abs(l) < 9) ? p.y - 0.02 : Math.max(field.plant(p.x, p.z), field.water - 0.3)) + dy; };
  // 그려진 땅은 2.5m 넘는 칸의 세모라 잰 높이와 30cm 까지 다르다. 식물은 그려진 면(floor.land)에 맞춰 심는다
  const ground = (x: number, z: number) => { const { site } = field; return site && site.inside(...site.local(x, z)) > 0 ? field.height(x, z) + 0.02 : field.pass?.top(x, z, () => field.height(x, z)) ?? floor.land(x, z) ?? field.height(x, z); };
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), g = (s: number) => s + mine.from;
  /** z 축이 노선 방향에서 turn 만큼 돌아간 자세로 놓는다 */
  /** 남한강: 잎이 포장으로 넘어가지 않게, 포장 끝에서 잎 폭의 절반 가까이 물러나 심는다. 포장 안에 일부러 둔 것은 그대로 */
  const soft = !!(field.data.def.soft || field.data.def.woodland), tidy = field.data.def.id === 'bukhangang', /* 북한강 0~28km: 뿌리내린 것은 잎이 포장 위로 넘어오지 않게 물리고, 넓어진 포장 안에 심길 것은 바깥으로 되비춘다 */ clip = (s: number, l: number, k: number, tall: number) => { const [el, er] = route.edge(s), m = tall > 2.6 ? 0.8 : Math.min(3.1, k * 0.95 + Math.max(0, k - 1.4) * 1.3); return l > 0.5 && l < er + m && l > er - 1.8 ? er + m + (er + m - l) * 0.4 : l < -0.5 && l > el - m && l < el + 1.8 ? el - m - (l - el + m) * 0.4 : l; }, back = (s: number, l: number, k: number) => { if (!soft) return l; const [el, er] = route.edge(s), m = Math.min(0.9, k * 0.5); return l > 0.5 ? Math.max(l, er + m) : l < -0.5 ? Math.min(l, el - m) : l; };
  /** 새재: 잎이 포장을 덮으면 옆으로 물려 심는다. planted 는 마지막으로 put 한 노선 거리 */
  const river = field.data.def.id === 'namhangang', clear = keepOff(field, ground, river ? 0.3 : 0); let planted = 0;
  /** 노선 끝을 지난 자리에 심을 때 더 간 거리(trees 의 ahead) */
  let ahead = 0;
  /** 북한강: 잎 모형을 심을 때마다 꼭짓점을 재어, 달리는 높이(2.4m 아래)에서 포장 안으로 들어온 만큼 바깥으로 물린다(scripts/check-overgrow.mjs 와 같은 잣대).
   *  큰 나무는 먼저 돌려 보고 폭을 줄여, 밑동은 되도록 제자리에 둔다 */
  const now = { s: 0, l: 0 }, tips = new Map<THREE.BufferGeometry, number[]>(), tip = (g: THREE.BufferGeometry) => {
    let q = tips.get(g); if (q) return q; q = []; const P = g.attributes.position, jump = Math.max(1, Math.floor(P.count / 160)); for (let i = 0; i < P.count; i += jump) q.push(P.getX(i), P.getY(i), P.getZ(i)); tips.set(g, q); return q;
  };
  const stepBack = (geos: THREE.BufferGeometry[], m: THREE.Matrix4, again = 0) => {
    const e = m.elements, near = route.nearest(e[12] + O.x, e[14] + O.z, 14), wide = Math.hypot(e[0], e[1], e[2]); let { s, l } = now;
    // 심은 줄의 거리와 실제로 가장 가까운 거리가 다르면(길이 크게 돌아 다시 만나는 곳) 가까운 쪽 길을 본다. 그 길의 포장 안에 선 것은 심지 않는다
    if (near) { const [a, b] = route.edge(near.s), in_ = near.lateral > a && near.lateral < b, y = route.at(near.s).y - O.y; if (in_ && Math.abs(near.s - s) > 8 && Math.abs(e[13] - y) < 3) { m.scale(new THREE.Vector3(0, 0, 0)); return; }
      // 꺾인 길의 안쪽은 여러 자리가 한 점으로 모인다. 모인 만큼 솎는다
      if (!again && e[5] < 2.6 && Math.abs(l) < 12) { const u = route.offset(Math.max(0, s - 1), l), v = route.offset(Math.min(route.length, s + 1), l), k = Math.hypot(v.x - u.x, v.z - u.z) / 2; if (k < 0.5 && (Math.abs(Math.sin(s * 91.7 + l * 37.3)) * 97) % 1 > k * 2) { m.scale(new THREE.Vector3(0, 0, 0)); return; } }
      s = near.s; l = near.lateral; }
    const p = route.at(s), [L, R] = route.edge(s), side = l > (L + R) / 2 ? 1 : -1, rim = (side > 0 ? l - R : L - l); let far = 0; for (const g of geos) { if (!g.boundingSphere) g.computeBoundingSphere(); far = Math.max(far, g.boundingSphere!.radius + g.boundingSphere!.center.length()); }
    if (rim > far * wide || l < L - 12 || l > R + 12) return;
    // 굽은 길과 폭이 바뀌는 곳까지 맞게, 앞뒤 8m 의 포장 끝을 이 자리의 가로세로로 옮겨 둔다
    const rims: number[] = [], rimAt = (i: number) => (rims[i] ??= (() => { const u = Math.min(route.length, Math.max(0, s + (i - 16) / 2)), q = route.offset(u, route.edge(u)[side > 0 ? 1 : 0]); return -(q.x - p.x) * p.tz + (q.z - p.z) * p.tx; })()) /* 잎이 닿는 자리만 잰다 */, ox = e[12] + O.x - p.x, oy = e[13] + O.y - p.y, oz = e[14] + O.z - p.z;
    const deep = (c: number, d: number, k: number) => { let w = 0; for (const g of geos) { const q = tip(g); for (let i = 0; i < q.length; i += 3) { const x = (q[i] * c + q[i + 2] * d) * k, z = (q[i + 2] * c - q[i] * d) * k, y = q[i + 1], h = e[1] * x + e[5] * y + e[9] * z + oy; if (h < 0 || h > 2.5) continue; const X = e[0] * x + e[4] * y + e[8] * z + ox, Z = e[2] * x + e[6] * y + e[10] * z + oz, at = -X * p.tz + Z * p.tx, edge = rimAt(Math.max(0, Math.min(32, Math.round((X * p.tx + Z * p.tz) * 2) + 16))); w = Math.max(w, side > 0 ? edge - at : at - edge); } } return w; };
    let best = deep(1, 0, 1), turn = 0, k = 1; if (best <= 0.08) return;
    if (e[5] > 2.6) { for (const f of [1, 0.85, 0.7]) { for (let n = 0; n < 12 && best > 0.08; n++) { const b = (n * Math.PI) / 6, v = deep(Math.cos(b), Math.sin(b), f); if (v < best - 0.02) { best = v; turn = b; k = f; } } if (best <= 0.08) break; } m.multiply(new THREE.Matrix4().makeRotationY(turn)).scale(new THREE.Vector3(k, 1, k)); }
    if (best > 0.08) { const d = side * (best - 0.05); e[12] -= p.tz * d; e[14] += p.tx * d; /* 꺾인 길의 안쪽에서는 물린 자리가 옆 토막에 걸릴 수 있어 다시 재고, 끝내 자리가 없으면 심지 않는다 */ if (again < 3) stepBack(geos, m, again + 1); else if (best > 0.2) m.scale(new THREE.Vector3(0, 0, 0)); }
  };
  /** 북한강: 풀과 덤불의 뿌리가 땅에 붙은 지도 찻길의 노면 안이면 심지 않고(false), 노면 끝 밖에서 잎이 넘어오면 넘어온 만큼 바깥으로 물린다. 물리면 달리는 길에 닿는 좁은 틈에서는 폭을 줄인다. 노면이 땅에서 떨어진 곳(다리, 고가)의 땅은 그대로 심는다 */
  const spans = new Map<THREE.BufferGeometry, number>(), span = (q: THREE.BufferGeometry) => { let r = spans.get(q); if (r === undefined) { r = 0; const P = q.attributes.position; for (let i = 0; i < P.count; i++) r = Math.max(r, Math.hypot(P.getX(i), P.getZ(i))); spans.set(q, r); } return r; };
  const offCars = (geos: THREE.BufferGeometry[], e: number[]) => {
    const wide = Math.max(...geos.map(span)) * Math.hypot(e[0], e[1], e[2]), roads = field.roads;
    for (let pass = 0, skip = -1; pass < 2; pass++) {
      const x = e[12] + O.x, z = e[14] + O.z, w = roads.nearestWay(x, z, 9, skip); if (!w) return true; skip = w.id; const q = roads.ways[w.id]; if (q.own || w.d > q.half + wide) continue; const y = field.height(x, z); // 높이는 비싸서 길에 닿는 것만 잰다
      if (Math.abs(e[13] + O.y - y) > 1.2 || y - w.y > 2.6 /* 찻길 높이보다 돋운 땅에도 포장은 땅을 따라 깔린다. 더 높으면 굴 위의 산 */ || w.y - y > 1 /* 낮은 둑 위의 길까지 */) continue; if (w.d < q.half) return false;
      const by = q.half + wide - 0.25 - w.d; if (by <= 0) continue; const d = (a: number, b: number) => roads.nearestWay(a, b, 12, -1)?.d ?? w.d, u = d(x + 0.2, z) - w.d, v = d(x, z + 0.2) - w.d, n = Math.hypot(u, v) || 1, X = x + (u / n) * by, Z = z + (v / n) * by, h = route.nearest(X, Z, 14), [a, b] = h ? route.edge(h.s) : [0, 0];
      if (h && h.lateral > a - wide && h.lateral < b + wide) { const k = Math.max(0.4, 1 - by / wide); for (const i of [0, 1, 2, 8, 9, 10]) e[i] *= k; continue; }
      e[12] = X - O.x; e[14] = Z - O.z; e[13] += field.height(X, Z) - y;
    } return true;
  };
  const put = (s: number, at: number, turn: number, k = 1, ky = k, dy = 0, root = false) => { const l = tidy && root && g(s) < 28100 ? clip(s, at, k, ky) : back(s, at, k), p = route.offset(s, l); planted = s; now.s = s; now.l = l; if (tidy && root && g(s) < 28100 && Math.abs(l) < 9) { /* 급히 꺾인 모퉁이 안쪽: 가까운 길 토막에서 다시 물린다 */ const a = route.at(s - 5), b = route.at(s + 5); if (a.tx * b.tx + a.tz * b.tz < 0.9) for (let i = 0; i < 2; i++) { const h = route.nearest(p.x, p.z, 12); if (h) Object.assign(p, route.offset(h.s, clip(h.s, h.lateral, k, ky))); } } p.x += p.tx * ahead; p.z += p.tz * ahead; const a = Math.atan2(p.tx, p.tz) + turn; Z.set(Math.sin(a), 0, Math.cos(a)); X.crossVectors(UP, Z).multiplyScalar(k); Z.multiplyScalar(k); Y.set(0, ky, 0); return M.makeBasis(X, Y, Z).setPosition(p.x - O.x, (root ? Math.max(ground(p.x, p.z), field.water - 0.3) + dy : H(s, l, dy)) - O.y, p.z - O.z); };
  // 잎이 짙게 겹치는 남한강 새 구간(soft)은 성긴 모형으로 조금 일찍 바꿔 삼각형을 줄인다
  const scatter = (geos: THREE.BufferGeometry[][], mat: THREE.Material, far: number[], o?: ConstructorParameters<typeof Scatter>[3]) => { const q = new Scatter(geos, mat, far.map((d, i) => d * D * (field.data.def.soft && i < far.length - 1 ? 0.84 : 1)), o); all.push(q); if (tidy && mat !== kit.shade && mat !== kit.hard) { const add = q.add.bind(q); q.add = (v, m, r, g, b) => { if (!ahead) stepBack(geos[v], m); if (mat === kit.leaf && !offCars(geos[v], m.elements)) return; add(v, m, r, g, b); }; } if (clear && (mat === kit.leaf || mat === kit.tree)) { const add = q.add.bind(q); q.add = (v, m, ...c) => { clear(mat === kit.tree ? geos[v].slice(0, 2) : geos[v], m.elements, O.x, O.y, O.z, planted, river || mat === kit.tree ? 1.2 : undefined); add(v, m, ...c); }; } return q; };
  const shade = scatter([[kit.plane]], kit.shade, [high ? 70 : 60], { receive: false, order: 1, wide: 4 }), dark = (s: number, l: number, w: number, k = 1) => shade.add(0, put(s, l, 0, w, 1, 0.035), 1, 1, k);

  // --- 표지. 가로등은 시설 쪽 모형(lamps.ts)이 그리고 여기서는 밑의 그늘만 깐다 ---
  const sign = scatter([[G('sign_round')], [G('sign_plate')]], kit.hard, [400], { cast: 1, wide: 20 });
  for (const w of field.data.def.wayside ?? []) if (w.kind === 'prop' && w.type === 'arm-lamp') dark(w.s, w.lat, 1.1);
  for (const w of mine.signs) { sign.add(1, put(w.s, w.lat, Math.PI)); dark(w.s, w.lat, 0.4); }

  // --- 나무 ---
  // 늙은 벚나무는 가지가 넓어 길 위로 뻗는다. 길 위 2.5m 아래로 내려오는 가지가 없도록 돌려 심고, 그래도 닿으면 길 쪽 가지를 들어 올리면서 폭을 줄인다
  const lows = new Map<number, [number, number, number][]>(), lowOf = (v: number) => {
    let l = lows.get(v); if (l) return l; const low = new Map<number, [number, number, number]>();
    for (const o of old && v >= old ? [kit.geo.get(`oldcherry_${v - old}_0`)!] : shapes[v]) { const p = o.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 0.08) continue; const c = Math.floor((Math.atan2(z, x) + Math.PI) * 10.18) * 64 + Math.floor(d / 0.03), q = low.get(c); if (!q || y < q[1]) low.set(c, [x, y, z]); } }
    lows.set(v, (l = [...low.values()])); return l;
  };
  /** 늙은 벚나무 한 그루의 자리: [폭 배수, 길 쪽 가지를 드는 기울기] 를 약한 것부터 써 본다. 뒤의 셋은 길 폭 밖 0.3m 의 여유를 두지 않는다 */
  const LIFT = [[1, 0], [1, 0.2], [0.85, 0.2], [0.85, 0.4], [0.72, 0.4], [0.72, 0.6], [0.6, 0.6], [0.5, 0.75], [0.42, 0.9], [0.42, 1.1]], shear = new THREE.Matrix4();
  const overhead = (v: number, s: number, lat: number, turn: number, wide: number, tall: number, tries = LIFT.length, gone?: () => void) => {
    const p = route.offset(s, lat), base = Math.max(ground(p.x, p.z), field.water - 0.3) - 0.03 - route.at(s).y, [L, R] = route.edge(s), to = lat > (L + R) / 2 ? 1 : -1, pts = lowOf(v); let a = turn, k = wide, q = 0, most = -1e9;
    find: for (let n = 0; n < tries * 12; n++) {
      const [f, u] = LIFT[Math.floor(n / 12)], gap = n < 84 ? 0.3 : 0, b = turn + (n % 12) * (Math.PI / 6), c = Math.cos(b), d = Math.sin(b); let min = 1e9;
      for (const [x, y, z] of pts) { const e = x * c + z * d, l = lat - e * wide * f; if (l > L - gap && l < R + gap) min = Math.min(min, (y + e * to * u) * tall + base); }
      if (min > most) { most = min; a = b; k = wide * f; q = u * to; } if (min >= 2.5) { break find; }
    }
    if (gone && most < 2.4) gone();
    const m = put(s, lat, a, k, tall, -0.03, true); return q ? m.multiply(shear.makeShear(q * Math.cos(a), 0, 0, 0, 0, q * Math.sin(a))) : m;
  };
  /** 가지치기한 가로수: 키의 절반 아래에 달린 잎(이어진 꼭짓점 8개까지의 조각)을 없앤다. 줄기와 가지는 그대로다 */
  const pruned = (o: THREE.BufferGeometry) => {
    const x = o.index!, p = o.attributes.position, up = Array.from({ length: p.count }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < x.count; i += 3) { const a = top(x.getX(i)); up[top(x.getX(i + 1))] = a; up[top(x.getX(i + 2))] = a; }
    const n = new Map<number, [number, number]>(); for (let i = 0; i < p.count; i++) { const q = n.get(top(i)) ?? [0, 0]; q[0]++; q[1] += p.getY(i); n.set(top(i), q); }
    const drop = (i: number) => { const q = n.get(top(i))!; return q[0] <= 8 && q[1] / q[0] < 0.58; }, to = new Map<number, number>(), idx: number[] = [];
    for (let i = 0; i < x.count; i++) { const k = x.getX(i); if (drop(k)) continue; let j = to.get(k); if (j === undefined) to.set(k, j = to.size); idx.push(j); }
    const g = new THREE.BufferGeometry(), keep = [...to.keys()]; for (const [name, a] of Object.entries(o.attributes)) { const src = a as THREE.BufferAttribute, T = src.array.constructor as Float32ArrayConstructor, out = new THREE.BufferAttribute(new T(keep.length * a.itemSize), a.itemSize, a.normalized); keep.forEach((k, j) => { for (let c = 0; c < a.itemSize; c++) out.setComponent(j, c, src.getComponent(k, c)); }); g.setAttribute(name, out); }
    return g.setIndex(idx);
  };
  const KINDS = ['spire_0', 'spire_1', 'spire_2', 'spire_3', 'slim_0', 'slim_1', 'slim_2', 'slim_3', 'lawn_0', 'lawn_1', 'pine_0', 'pine_1', 'pine_2', 'open_0', 'open_1', 'cherry_0', 'cherry_1', 'budded_0', 'budded_1', 'young_0', 'young_1', 'broad_0', 'broad_1', 'broad_2', 'spread_0', 'spread_1', 'spread_2', 'poplar_0', 'poplar_1', 'weeping_0', 'weeping_1', 'sapcherry_0', 'sapcherry_1', 'sapcherry_2', 'birch_0', 'birch_1', 'birch_2', 'river_0', 'river_1', 'river_2', 'river_3', 'blossom_0', 'blossom_1', 'plane_0', 'osier_0', 'tier_0', 'tier_1'], old = field.data.def.cherry === 'old' && kit.geo.has('oldcherry_0_0') ? KINDS.push('oldcherry_0', 'oldcherry_1', 'oldcherry_2') - 3 : 0, street = field.data.def.id === 'ara' ? ['spire_0', 'spire_1', 'spire_2', 'spire_3', 'lawn_0', 'lawn_1', 'open_0', 'open_1'] : [], cutAt = KINDS.length, shapes = [...KINDS.map(lods), ...street.map((n) => lods(n).map(pruned))], tree = scatter(shapes, kit.tree, [...(field.data.def.id === 'saejae' ? [22, 64] : [27, 85]), 1200], { cast: 2, wide: 26, softCast: field.data.def.id === 'saejae' || field.data.def.id === 'hangang' || field.data.def.id === 'namhangang', ...(field.data.def.id === 'saejae' ? { thin: 280 } : {}), /* 한강은 멀리 겹쳐 선 나무가 많아 550m 밖에서 솎는다 */ ...(field.data.def.id === 'hangang' ? { thin: 550 } : {}) });
  /** 큰 나무: [모형 첫 번호, 갈래 수, 폭 흔들림, 잎 색]. 잎 색은 참고 자료의 짙은 초록에 맞춘 값 */
  /** 물가의 나무 띠(belt): 80m 밖은 솎고 남은 갓을 키운다 */
  const belt = scatter(mine.trees.some((w) => w.belt) ? KINDS.map(lods) : [], kit.tree, [9, 29, 1000], { cast: 1, wide: 20, thin: 80 });
  /** 비탈 숲(wildwood)의 나무: 덤불 뒤에 그늘져 서므로 가까이에서도 한 단계 낮은 모형을 쓴다. KINDS 21~26 */
  const wildTree = scatter(mine.greens.some((w) => w.leaf === 'wildwood') ? KINDS.slice(21, 27).map((n) => lods(n).slice(1)) : [], kit.tree, [40, 1200], { cast: 1, wide: 20 });
  /** 앞나무 뒤에 서는 나무(back)도 그렇게 한다. KINDS 37~40 */
  const backTree = scatter(mine.trees.some((w) => w.back) ? KINDS.slice(37, 41).map((n) => lods(n).slice(1)) : [], kit.leaf, [44, 700], { cast: 1, wide: 16 });
  /** 과수원: 심은 수가 많아 가까이부터 한 단계 낮은 모형을 쓰고, 멀면 떨기 모형으로 바꾼다 */
  const grove = scatter(mine.trees.some((w) => w.packed) ? [21, 22, 23].map((v) => [...lods(KINDS[v]).slice(1), G('shrub_2')]) : [], kit.tree, [14, 36, 1200], { cast: 1, wide: 16, last: [0.62, 0.78, 0.86] });
  /** light 를 단 비탈(cliff) 위의 소나무: 높이 떨어져 서므로 한 단계 낮은 모형을 쓴다 */
  const ledgePine = scatter(mine.cliffs.some((w) => w.light) ? KINDS.slice(10, 13).map((n) => lods(n).slice(1)) : [], kit.tree, [60, 1200], { cast: 1, wide: 20 });
  const BIG: Record<string, readonly [number, number, number, Rgb]> = { 'broad-tree': [21, 3, 0.24, [0.58, 0.58, 0.56]], 'spread-tree': [24, 3, 0.2, [0.53, 0.53, 0.53]], poplar: [27, 2, 0.16, [0.82, 0.76, 0.86]], weeping: [29, 2, 0.2, [0.66, 0.63, 0.62]], 'sapling-cherry': [31, 3, 0.16, [0.84, 0.84, 0.74]], birch: [34, 3, 0.18, [0.62, 0.68, 0.72]], 'river-tree': [37, 2, 0.16, [0.60, 0.64, 0.56]], 'river-wide': [39, 1, 0.12, [0.60, 0.64, 0.56]], 'river-tall': [40, 1, 0.12, [0.60, 0.64, 0.56]], 'cherry-row': [41, 2, 0.14, [0.86, 0.88, 0.62]], plane: [43, 1, 0.16, [0.80, 0.84, 0.58]], 'tall-willow': [44, 1, 0.12, [0.60, 0.62, 0.52]], 'spread-pine': [45, 1, 0.16, [0.82, 0.82, 0.74]], 'layer-pine': [46, 1, 0.16, [0.60, 0.62, 0.64]] };
  const grow = (kind: string, s: number, l: number, size: number, lit = 1, girth = 1, hue: readonly number[] = [1, 1, 1], to = tree, base = 0) => { const [v, n, j, c] = BIG[kind], k = size * (0.88 + r() * 0.26), h = (0.84 + r() * 0.32) * lit, warm = 0.94 + r() * 0.14; to.add(v - base + Math.floor(r() * n), put(s, l, r() * 6.283, k * (1 - j / 2 + r() * j) * girth, k, -0.05, true), c[0] * h * warm * hue[0], c[1] * h * hue[1], c[2] * h * hue[2]); };
  for (const w of mine.trees) for (let s = w.from; s < w.to; s += w.gap) {
    if (pace.due) await pace.rest();
    r.seed(Math.round(g(s) * 10), Math.round(w.lat * 10), 31);
    ahead = w.ahead ?? 0;
    const q = route.offset(s, w.lat); if (w.belt ? field.shore(q.x, q.z) < -16 || inFields(q.x, q.z) : !w.sure && ((route.isBridge(s) && !(w.beside && Math.abs(w.lat) > 8)) || field.shore(q.x, q.z) < 0.5)) continue;
    // slim 은 낮게 갈라져 둥글게 퍼지는 나무(참고 자료 23·24·64), spire 는 곧은 나무. 귤현 쪽 곧은 나무는 가지가 드물고 잎이 끝에만 조금 달렸다(참고 자료 48·49·52). 그 사이 50·51 은 잎이 더 많다
    if (w.species === 'seapine') { const k = w.size * (0.88 + r() * 0.28), h = 0.86 + r() * 0.28; tree.add(10 + Math.floor(r() * 3), put(s, w.lat, r() * 6.283, k * (0.92 + r() * 0.28), k, -0.03, true), h * 0.64 * (w.hue?.[0] ?? 1), h * 0.66 * (w.hue?.[1] ?? 1), h * 0.68 * (w.hue?.[2] ?? 1)); dark(s, w.lat, 1.5); continue; }
    // 늙은 벚나무 가로수: 자리와 키는 그대로 두고 모형만 바꾼다. 폭이 키보다 넓은 모형이라 폭은 덜 흔든다
    if (old && w.species === 'cherry-tree') { const k = w.size * (0.86 + r() * 0.28), h = 0.86 + r() * 0.28, v = Math.floor(r() * 3); tree.add(old + v, overhead(old + v, s, w.lat, r() * 6.283, k * (0.92 + r() * 0.14), k), h * 0.94, h * 0.92, h * 0.72); dark(s, w.lat, 1.8); continue; }
    if (w.species === 'cherry-tree') { const k = w.size * (0.86 + r() * 0.28), h = 0.86 + r() * 0.28; tree.add(15 + Math.floor(r() * 2), put(s, w.lat, r() * 6.283, k * (0.95 + r() * 0.2), k, -0.03, true), h * 1.0, h * 0.9, h * 0.68); dark(s, w.lat, 1.6); continue; }
    if (w.belt && w.species in BIG) { grow(w.species, s, w.lat, w.size, 1, 1, [1, 1, 1], belt); if (Math.abs(w.lat) < 12) dark(s, w.lat, w.size * 0.45, 0.8); continue; }
    if (w.packed && w.species === 'broad-tree') { grow(w.species, s, w.lat, w.size, 1, w.girth, w.tint, grove, 21); if (Math.abs(w.lat) < 30) dark(s, w.lat, w.size * 0.45, 0.8); continue; }
    if (w.species in BIG) { ahead = w.ahead ?? 0; grow(w.species, s, w.lat, w.size, w.lit ?? 1, (w.girth ?? 1) * (w.wide ?? 1), w.hue ?? w.tint, w.back ? backTree : tree, w.back ? 37 : 0); ahead = 0; if (!w.ahead) dark(s, w.lat, w.size * 0.45, 0.8); continue; }
    if (w.species === 'young-zelkova') { const k = w.size * (0.9 + r() * 0.2), h = 0.88 + r() * 0.24; (w.belt ? belt : tree).add(19 + Math.floor(r() * 2), put(s, w.lat, r() * 6.283, k * (0.92 + r() * 0.16), k, -0.03, true), h * 0.40, h * 0.47, h * 0.42); dark(s, w.lat, 1.2); continue; }
    const wide = w.species === 'slim', bud = !wide && !w.bare && g(s) > 14090 && g(s) < 14740, bare = w.bare || (!wide && !bud && g(s) > 13540 && g(s) < 14860), gold = wide && !!w.tint, girth = w.girth ?? 1, open = gold || !(w.dense ?? w.size >= 6), k = w.size * (0.84 + r() * 0.32), h = 0.86 + r() * 0.28;
    const v = wide && !w.bare ? (open || w.airy ? 13 : 8) + Math.floor(r() * 2) : bud ? 17 + Math.floor(r() * 2) : (bare ? 4 : 0) + Math.floor(r() * 4), turn = r() * 6.283, broad = k * (0.9 + r() * 0.2) * girth;
    // 아라 가로수도 사람 키 아래의 가지가 길 위로 나오지 않게 돌려 심는다(참고 자료 17·19·20·24·30·63·64번). 서해갑문 둘레는 그대로 둔다
    let kind = v, stand = field.data.def.id === 'ara' && g(s) > 3000 ? overhead(v, s, w.lat, turn, broad, k, 3, () => { const at = street.indexOf(KINDS[v]); if (at >= 0) kind = cutAt + at; }) : put(s, w.lat, turn, broad, k, -0.03, true); if (kind !== v) stand = overhead(kind, s, w.lat, turn, broad, k, 8);
    tree.add(kind, stand, ...((gold ? [1.22, 1.1, 0.58] : wide ? [0.86, 0.94, 0.72] : [1.02, 1, 0.95]).map((c, i) => h * c * (w.hue?.[i] ?? 1)) as [number, number, number])); dark(s, w.lat, wide ? 1.3 : 0.9);
  }

  ahead = 0;
  // --- 바닥 띠 ---
  const strips = new Map<string, THREE.BufferGeometry[]>(), CH = 120;
  /** sec: [옆 거리, 높이, 그늘]. tile 은 그림 한 장의 크기(m), u0 은 그림이 시작하는 옆 거리 */
  const strip = (mat: keyof Kit, from: number, to: number, sec: [number, number, number?][], tile: [number, number], u0 = 0) => {
    for (let a = from; a < to - 0.01;) {
      const b = Math.min(to, (Math.floor(a / CH + 1e-6) + 1) * CH), n = Math.max(1, Math.round((b - a) / (route.bends.some(([x, y]) => x < b && y > a) ? 1 : 4))), k = sec.length, pos: number[] = [], uv: number[] = [], ls: number[] = [], dim: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; for (const [l, dy, q] of sec) { const p = route.offset(s, l); pos.push(p.x - O.x, H(s, l, dy + (Math.abs(l) < even(s, l) ? 0 : 0.12)) - O.y, p.z - O.z); uv.push((l - u0) / tile[0], s / tile[1]); ls.push(l, s); dim.push(q ?? 1); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const e = i * k + j; idx.push(e, e + 1, e + k, e + 1, e + k + 1, e + k); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ls', new THREE.Float32BufferAttribute(ls, 2)); if (mat === 'soil') g.setAttribute('dim', new THREE.Float32BufferAttribute(dim, 1)); g.setIndex(idx); g.computeVertexNormals();
      const key = `${mat}|${Math.floor(a / CH + 1e-6)}`; strips.set(key, [...(strips.get(key) ?? []), g]); a = b;
    }
  };
  for (const q of mine.paths) { const [l, e] = route.edge((q.from + q.to) / 2); strip('ascon', q.from, q.to, [[l - 0.16, -0.24], [l, 0], [-0.8, 0.018], [0.8, 0.018], [e, 0], [e + 0.16, -0.24]], [1, 1]); }
  /** 콘크리트 턱: 길 면보다 조금만 올라온다(참고 자료 24·25). 높이 2cm 는 어림 */
  const kerb = (from: number, to: number, a: number, b: number, h = 0.02) => strip('curb', from, to, [[a, -0.1], [a + 0.004, h - 0.008], [a + 0.014, h], [b - 0.014, h], [b - 0.004, h - 0.008], [b, -0.1]], [1, 1], a);
  for (const w of mine.curbs) { const up = g(w.s) >= 13400; /* 귤현부터는 한 뼘 올라온 턱(참고 자료 48·49·64) */ kerb(w.s, w.to!, w.lat - 0.09, w.lat + (up ? 0.13 : 0.09), up ? 0.13 : 0.02); }
  const cover = scatter([[G('grate')]], kit.hard, [9], { wide: 9 });
  for (const w of mine.paves) {
    if (pace.due) await pace.rest(); const [a, b] = w.lat;
    if (w.mat === 'motif') { strip('block', w.from, w.to, [[a, 0.012], [(a + b) / 2, 0.016], [b, 0.012]], [1.76, 1.76]); kerb(w.from, w.to, a - 0.13, a + 0.01, 0.028); }
    else if (w.mat === 'long') { strip('plain', w.from, w.to, [[a, 0.012], [(a + b) / 2, 0.016], [b, 0.012]], [1.76, 1.76]); kerb(w.from, w.to, a - 0.1, a + 0.01, 0.028); kerb(w.from, w.to, b - 0.01, b + 0.1, 0.028); }
    else { strip('grate', w.from, w.to, [[a, 0.004], [b, 0.004]], [b - a, 1], a); kerb(w.from, w.to, a - 0.13, a, 0.02); kerb(w.from, w.to, b, b + 0.13, 0.02); }
  }

  // --- 화단과 비탈의 풀, 떨기나무 ---
  const lake = field.data.def.id === 'bukhangang' && (field.data.part?.from ?? 0) + route.length > 64500; // 66.2km: 전시관과 나무 띠가 겹쳐 많은 곳. 덤불의 가까운 단계를 좁게 쓴다
  const bush = scatter(['hedge', 'leggy', 'shrub', 'mound', 'layer', 'bamboo', 'culm', 'thicket', 'creeper', 'kudzu', 'snarl', 'privet', 'drape', 'tangle'].map(lods), kit.leaf, lake ? [7, 17, 420] : [9, 28, 420], { wide: 6, thin: field.data.def.id === 'saejae' ? 46 : field.data.def.soft ? 43 : lake ? 34 : 60 }), herb = scatter(['grass', 'weed', 'daisy'].map(lods), kit.leaf, [9, 24, 260], { wide: 5, thin: 26 }), wild = scatter(['thatch', 'sedge', 'bramble', 'panicle', 'clover', 'cattail', 'gold', 'reed', 'mown', 'stubble', 'fleabane', 'cosmos'].map(lods), kit.leaf, lake ? [9, 20, 420] : [12, 32, 420], { wide: 5, thin: 38 }), keep = high ? 1 : 0.55, stone = scatter(mine.greens.some((w) => w.leaf === 'wildwood') ? boulders().map((q) => [q]) : [], rockMaterial(), [160], { cast: 1 });
  const plant = (to: Scatter, v: number, s: number, l: number, w: number, h: number, c: readonly [number, number, number], root = false) => { const q = 0.84 + r() * 0.32; if (tidy && !root && g(s) < 28100) { /* 잎이 포장 위로 넘어오지 않게 폭의 반만큼 물린다 */ const [e0, e1] = route.edge(s), out = w * 0.52; if (l < 0 && l > e0 - out && l < e0 + 0.6) l = e0 - out; else if (l > 0 && l < e1 + out && l > e1 - 0.6) l = e1 + out; } to.add(v, put(s, l, r() * 6.283, w * (0.85 + r() * 0.3), h * (0.8 + r() * 0.4), -0.02, root), c[0] * q, c[1] * q, c[2] * q); };
  /** 포장이나 맨흙 위에는 심지 않는다(greens.ts 와 같은 기준) */
  const paved = bareGround(field.data.def), yards = field.data.def.id === 'bukhangang' ? yardsClear(field.route, field.data) : null, crops = field.data.def.id === 'bukhangang', off = (s: number, l: number, y: number) => { if (yards || crops) { const q = route.offset(s, l); if (yards?.(q.x, q.z) || (crops && inFields(q.x, q.z))) return true; } return paved({ s, d: Math.abs(l), lateral: l, y, bridge: false }) > 0.5; };
  const wave = (s: number, a: number) => 0.5 + 0.5 * Math.sin(s * 0.071 + a) * Math.sin(s * 0.193 + a * 2.3);
  const cores: THREE.BufferGeometry[] = [];
  // 넓이로 심는 풀밭은 노선 거리 250m 마다 끊어 심는다. 한 조각의 끝에서 잘린 풀밭도 앞쪽은 같은 자리에 난다
  const STEP = 250, sown = mine.greens.flatMap((w) => { const [a, b] = w.lat; if (w.level || ![MIX, BEDS, SUMMER, SAE_BEDS].some((q) => w.leaf in q) || ((w.leaf === 'hedge' || w.leaf === 'flower') && Math.max(Math.abs(a), Math.abs(b)) < 4.4 && b - a < 1.6)) return [w]; const l: typeof mine.greens = []; for (let s = w.from; s < w.to; ) { const e = Math.min(w.to, (Math.floor(g(s) / STEP + 1e-6) + 1) * STEP - mine.from); l.push({ ...w, from: s, to: e }); s = e; } return l; });
  for (const w of sown) {
    if (pace.due) await pace.rest();
    r.seed(Math.round(g(w.from) * 10), Math.round(w.lat[0] * 10), 37);
    const [a, b] = w.lat, W = b - a, seen = g(w.from) > 6300 && g(w.to) < 7700, bed = Math.max(Math.abs(a), Math.abs(b)) < 4.4 && W < 1.6 && (w.leaf === 'hedge' || w.leaf === 'flower'), L = w.to - w.from, full = w.leaf === 'hedge';
    if (bed) {
      const l0 = a - 0.12, l1 = b + 0.12; if (seen && SURFACES) strip('soil', w.from, w.to, [[l0, 0.004, 0.75], [a + W * 0.25, 0.03, full ? 0.16 : 0.62], [a + W * 0.75, 0.03, full ? 0.16 : 0.7], [l1, 0.004, 0.8]], [1, 1]);
      if (full) {
        // 참고 자료 24: 두 줄로 빈틈없이 이어진 울타리. 참고 자료 25(7km 뒤): 군데군데 끊기고 풀이 섞인다
        for (const row of [0.24, 0.76]) for (let s = w.from; s < w.to; s += 0.46 / keep) { const thin = g(s) > 6985 && wave(g(s), 1.3) < 0.56; if (thin) continue; const e = s + (r() - 0.5) * 0.3; plant(bush, 0, e, a + W * row + (r() - 0.5) * 0.16, 0.86 / Math.sqrt(keep), w.h * (0.95 + r() * 0.5), [0.74, 0.70, 0.60]); }
        for (let i = 0; i < L * 1.6 * keep; i++) { const s = w.from + r() * L, thin = g(s) > 6985 && wave(g(s), 1.3) < 0.56; if (!thin && r() < 0.72) continue; const wd = r() < 0.45; plant(herb, wd ? 1 : 0, s, thin ? a + r() * W : r() < 0.6 ? a - 0.1 : b, wd ? 0.42 : 0.5, wd ? 0.5 : 0.42, [0.88, 0.92, 0.68]); }
      } else {
        for (let s = w.from; s < w.to; s += 0.42 / keep) { if (wave(g(s), 4) < (g(s) > 6985 ? 0.6 : g(s) < 6700 ? 0.66 : 0.3)) continue; plant(bush, r() < 0.62 ? 1 : 0, s + (r() - 0.5) * 0.5, a + W * (0.2 + 0.6 * r()), 0.72, w.h * 1.35, [0.80, 0.80, 0.56]); }
        for (let i = 0; i < L * 6 * keep; i++) { const wd = r() < 0.3; plant(herb, wd ? 1 : 0, w.from + r() * L, a + r() * W, wd ? 0.3 : 0.4, wd ? 0.34 : 0.26, [0.88, 0.92, 0.68]); }
      }
      continue;
    }
    // 네모나게 다듬은 울타리(참고 자료 5·6): 같은 높이로 빈틈없이
    if (w.leaf === 'box' && w.level) {
      // 잎 사이로 바닥이 비치지 않게 어두운 속을 한 덩이 넣고, 떨기 두 줄로 덮는다. 윗면은 다듬은 듯 고르다
      const d = 0.34 / Math.sqrt(keep), e = Math.max(2, Math.round((L - 0.9) / 3)), h = w.h * 0.55;
      cores.push(sweep(Array.from({ length: e + 1 }, (_, i) => { const p = route.offset(w.from + 0.45 + ((L - 0.9) * i) / e, (a + b) / 2); return { ...p, x: p.x - O.x, y: p.y - O.y, z: p.z - O.z }; }), [[-W * 0.34, 0], [-W * 0.2, h], [W * 0.2, h], [W * 0.34, 0]], 1));
      for (const row of [0.3, 0.7]) for (let s = w.from + 0.4 + (row > 0.5 ? d / 2 : 0); s < w.to - 0.3; s += d) { const l = a + W * row, t = 0.84 + 0.32 * r(), q = route.offset(s, l); bush.add(0, put(s + (r() - 0.5) * 0.08, l, r() * 6.283, 0.84 / Math.sqrt(keep), w.h * (1.02 + 0.08 * r()), q.y - field.height(q.x, q.z), true), 0.35 * t, 0.5 * t, 0.38 * t); }
      continue;
    }
    if (w.leaf === 'box') { for (let l = a + 0.3; l < b; l += 0.45) for (let s = w.from; s < w.to; s += 0.42 / keep) plant(bush, 0, s + (r() - 0.5) * 0.12, l + (r() - 0.5) * 0.1, 0.85 / Math.sqrt(keep), w.h * 1.12, [0.5, 0.62, 0.5], true); continue; }
    // 다듬은 떨기 밭(참고 자료 18): 같은 떨기가 빈틈없이 이어지고 윗면이 고르다. 볕 드는 새순은 누렇다
    if (w.leaf === 'mass') { const d = 0.56 / Math.sqrt(keep); for (let l = a + 0.4; l < b - 0.1; l += d) for (let s = w.from + 0.3; s < w.to; s += d) { const y = blot(g(s) * 1.1, l * 1.1), t = 0.82 + 0.36 * r(), c = Math.min(1, 0.72 + 0.45 * Math.min(l - a, b - l)); plant(bush, r() < 0.7 ? 0 : 3, s + (r() - 0.5) * 0.3, l + (r() - 0.5) * 0.3, 1.12 / Math.sqrt(keep), w.h * c * (0.94 + 0.12 * r()), [(0.42 + 0.26 * y) * t, (0.56 + 0.18 * y) * t, 0.3 * t], true); } continue; }
    // 비탈 위의 짙은 숲 띠(한강 17·18·28): 키가 다른 큰 나무가 서로 겹쳐 하늘선이 울퉁불퉁하다. 앞줄은 조금 낮다
    // 길 옆 산비탈 숲(북한강 188~194): 키 작은 나무와 떨기가 땅이 보이지 않게 겹치고, 안쪽은 그늘져 검다. 밑동에는 바위와 풀
    if (w.leaf === 'wildwood') {
      // x 는 길 쪽 끝에서 잰 깊이. 왼쪽은 lat 이 음수라 a 가 산 쪽 끝이다
      const near = Math.abs(a) < Math.abs(b) ? a : b, side = near === a ? 1 : -1, at = (x: number) => near + side * Math.min(W, Math.max(0, x));
      const dry = (e: number, m: number) => { const q = route.offset(e, m); return !route.isBridge(e) && field.shore(q.x, q.z) > 1 && !field.site?.covered(q.x, q.z) && !off(e, m, q.y); }, d = 1.25 / Math.sqrt(keep), D2 = Math.max(2.8, w.h * 0.6) * (high ? 1 : 1.2);
      // 떨기: 앞 5m 는 빽빽하고, 앞줄에 가리는 안쪽은 크고 성기게, 8m(저사양 4.6m) 안쪽은 심지 않는다
      for (let x = 0.7; x < Math.min(W, high ? 8 : 4.6); x += d * (x > 4.6 ? 2 : 1)) for (let s = w.from + r() * d; s < w.to; s += d * (x > 4.6 ? 2 : 1)) { const e = s + (r() - 0.5) * 0.8, m = at(x + (r() - 0.5) * 0.7); if (!dry(e, m)) continue; const y = blot(g(e) * 0.32, m * 0.32 + 9), k = (1.0 + 0.95 * y) * (0.62 + 0.38 * Math.min(1, x / 2.5)) / Math.sqrt(keep), t = 0.36 + 0.36 * y * r() + 0.1 * r(); bush.add(r() < 0.55 ? 7 : 2, put(e, m, r() * 6.283, k * 1.2, k * (x > 4.6 ? 1.5 : 1.1), -0.1, true), t * 0.84, t, t * 0.66); }
      for (let x = 3; x < W; x += D2 * (x > 8 ? 1.75 : 1)) for (let s = w.from + r() * D2; s < w.to; s += D2 * (x > 8 ? 1.75 : 1)) { const e = s + (r() - 0.5) * D2 * 0.8, m = at(x + (r() - 0.5) * D2 * 0.6); if (dry(e, m)) grow(r() < 0.6 ? 'broad-tree' : 'spread-tree', e, m, w.h * (0.55 + 0.6 * blot(g(e) * 0.11, m * 0.11 + 5)) * (0.7 + 0.3 * Math.min(1, x / 7)), 0.66 + 0.3 * r(), 1, undefined, wildTree, 21); }
      for (let s = w.from + r() * 4; s < w.to; s += 2.2 + r() * 6) { const m = at(0.2 + r() ** 2 * 3.4), k = 0.3 + r() ** 2 * 0.8, t = 0.36 + r() * 0.2; if (dry(s, m)) stone.add(Math.floor(r() * 3), put(s, m, r() * 6.283, k, k * (0.6 + r() * 0.4), -k * 0.22, true), t, t, t); }
      for (let i = 0; i < L * 5 * keep; i++) { const e = w.from + r() * L, m = near + side * (r() * 1.3 - 0.3); if (dry(e, m)) plant(wild, 1, e, m, 0.6, 0.42, [0.72, 0.84, 0.56], true); }
      continue;
    }
    // 길가에 벽처럼 선 덤불 비탈(남한강 10~17). 떨기 하나를 벽 높이로 늘리면 잎까지 커지므로, 1m 남짓한 떨기를 비탈면을 따라 층층이 얹는다. h 는 벽의 높이
    if (w.leaf === 'bluff') {
      const near = Math.abs(a) < Math.abs(b) ? a : b, side = near === a ? 1 : -1, front = Math.min(W - 0.3, w.h * 0.5), arc = Math.hypot(front, w.h), d = 0.9 / Math.sqrt(keep);
      for (let v = 0.25; v < arc + W - front; v += v < arc ? d : d * 2.3) for (let s = w.from + r() * d; s < w.to; s += v < arc ? d * (v < 1.6 ? 1 : 1.24) : d * 2.3) {
        const e = s + (r() - 0.5) * 0.5, S = g(e), n = blot(S * 0.3, v * 0.45 + 3), m = blot(S * 0.95 + 20, v * 0.9), u = Math.min(1, v / arc), top = v > arc, x = 0.35 + (top ? front + v - arc : front * u) + (r() - 0.5) * 0.3 + (0.5 - n) * 1.3 * Math.min(1, v), l = near + side * Math.min(W, Math.max(0.3, x)), q = route.offset(e, l);
        if ((route.isBridge(e) && Math.abs(l) < 9) || field.shore(q.x, q.z) < 0.6 || field.site?.covered(q.x, q.z) || off(e, l, q.y)) continue; // 다리 옆 비탈에는 난다
        // 발치에는 낙엽이 드러나게 군데군데 비우고, 위로 갈수록 밝고 크다
        if (v < 0.6 && m < 0.36) continue;
        const kind = !top && n > 0.6 && u > 0.35 ? (m > 0.35 ? 9 : 7) : m > 0.62 ? 11 : m > 0.46 ? 7 : 8, k = ((top ? 2 : 1.08 + 0.3 * u) * (0.85 + 0.35 * r())) / Math.sqrt(keep), t = (0.5 + 0.5 * u) * (0.78 + 0.44 * r()) * (0.66 + 0.4 * n + 0.24 * m), c = BLUFF[kind];
        bush.add(kind, put(e, l, r() * 6.283, k * 1.12, k * (0.9 + 0.3 * r()), w.h * u * (0.78 + 0.34 * n) - 0.12 - 0.35 * k * u, true), c[0] * t, c[1] * t, c[2] * t);
      }
      // 떠 있는 떨기 밑으로 뒤쪽 땅이 비치지 않게, 안쪽에 어둡고 큰 덩굴을 두 단 세운다
      for (const up of [0, 1]) for (let s = w.from; s < w.to; s += up ? 1.5 : 1.1) { const l = near + side * Math.min(W, front * (0.4 + 0.3 * up) + 0.5 + 0.5 * r()), q = route.offset(s, l); if (route.isBridge(s) || field.shore(q.x, q.z) < 0.6 || field.site?.covered(q.x, q.z) || off(s, l, q.y)) continue; const t = 0.3 + 0.12 * r(); bush.add(8, put(s, l, r() * 6.283, 1.7, Math.min(1.9, w.h * 0.55), up * w.h * 0.36 - 0.4, true), t, t * 1.05, t * 0.66); }
      for (let i = 0; i < L * 3.5 * keep; i++) { const e = w.from + r() * L, x = r() * 0.8; plant(wild, r() < 0.45 ? 8 : 2, e, near + side * x, 0.7, 0.32, r() < 0.5 ? [0.5, 0.42, 0.34] : [0.5, 0.56, 0.34], true); }
      continue;
    }
    if (w.leaf === 'grove') { const d = w.h * 0.5; for (let l = a + d * 0.4; l < b; l += d) for (let s = w.from + r() * d; s < w.to; s += d) { const e = s + (r() - 0.5) * d * 0.7, m = Math.min(b, l + (r() - 0.5) * d * 0.6), q = route.offset(e, m); if (route.isBridge(e) || field.shore(q.x, q.z) < 1 || field.site?.covered(q.x, q.z) || off(e, m, q.y)) continue; const y = blot(g(e) * 0.06, m * 0.06 + 5); grow(r() < 0.72 ? 'broad-tree' : 'spread-tree', e, m, w.h * (0.68 + 0.5 * y) * (0.88 + 0.12 * Math.min(1, (m - a) / d)), 0.95 + 0.35 * r()); } continue; }
    // 칡이 고르게 덮은 비탈(70, 밝은 것은 43 위쪽): 같은 둔덕을 촘촘히 이어 심어 잎이 끊기지 않는다. 끝줄은 낮게 깔려 바닥까지 내려온다. light 는 크게 부푼 면
    if (w.leaf === 'kudzu-even' || w.leaf === 'kudzu-light') { const lit = w.leaf === 'kudzu-light', d = 0.64 / Math.sqrt(keep), n = Math.max(1, Math.round((W - 0.5) / d)); for (let j = 0; j <= n; j++) for (let s = w.from + 0.2 + d * 0.5 * (j % 2); s < w.to; s += d) { const l = a + 0.42 + ((W - 0.84) * j) / n, e = s + (r() - 0.5) * 0.24, q = route.offset(e, l); if (field.shore(q.x, q.z) < 0.6 || off(e, l, q.y)) continue; const y = blot(g(s) * (lit ? 0.45 : 0.7), l * (lit ? 0.45 : 0.7) + 11), t = (0.93 + 0.14 * r()) * (0.92 + 0.16 * y), low = 0.5 + 0.5 * Math.min(1, Math.min(l - a, b - l) / 1.1), c = lit ? [0.76, 0.62, 0.26] : [0.41, 0.40, 0.28]; bush.add(12, put(e, l + (r() - 0.5) * 0.2, r() * 6.283, (1.35 * (0.92 + 0.16 * r())) / Math.sqrt(keep), w.h * low * (lit ? 0.5 + 1.0 * y : 0.86 + 0.28 * y), -0.03, true), c[0] * t, c[1] * t, c[2] * t); } continue; }
    // 다듬은 산울타리(한강 39): 잔잎이 빽빽하고 윗면은 거의 고르다. 새순은 붉고 누렇고 옆면 아래는 짙다
    if (w.leaf === 'clipped') { const n = Math.max(1, Math.round((W - 0.2) / 0.62)), d = 0.6 / Math.sqrt(keep); for (let j = 0; j < n; j++) for (let s = w.from + 0.2; s < w.to; s += d) { const y = blot(g(s) * 0.9, j * 0.9 + 7), t = 0.82 + 0.36 * r(), red = r() < 0.2 ? 0.1 : 0; plant(bush, 0, s + (r() - 0.5) * 0.14, a + (W * (j + 0.5)) / n + (r() - 0.5) * 0.08, Math.max(1.02, (W / n) * 1.5) / Math.sqrt(keep), w.h * (1.02 + 0.1 * y), w.red ? [(0.33 + 0.13 * y) * t, 0.1 * t, 0.14 * t] : isSummer(field.data.def) ? [(0.36 + 0.1 * y) * t, (0.52 + 0.1 * y) * t, 0.34 * t] : [(0.40 + 0.14 * y + red) * t, (0.46 + 0.1 * y) * t, 0.36 * t], true); } continue; }
    // 다듬지 않은 짙은 산울타리(한강 9·39·40): 땅까지 잎이 찬 떨기가 이어지고 새순이 삐죽 솟는다
    if (w.leaf === 'dense' || w.leaf === 'verge') { const low = w.leaf === 'verge', hue = low ? 1.7 : 1, e = low ? 0.5 : 0.72 * Math.min(1.5, Math.max(0.9, w.h)), n = Math.max(1, Math.round(W / e)), d = e / Math.sqrt(keep); for (let j = 0; j < n; j++) for (let s = w.from + e * (0.3 + 0.35 * (j % 2)); s < w.to; s += d) { const y = blot(g(s) * 0.5, j * 0.8 + 3), t = (0.8 + 0.34 * r()) * hue; if (low && r() < 0.4) plant(wild, 1, s + (r() - 0.5) * 0.4, a + W * r(), 0.75, w.h * (1.1 + 0.7 * r()), [0.8 * t / hue, 0.76 * t / hue, 0.44 * t / hue], true); plant(bush, 11, s + (r() - 0.5) * 0.4, a + (W * (j + 0.5)) / n + (r() - 0.5) * 0.2, e * 1.6 / Math.sqrt(keep), w.h * (0.84 + 0.26 * y), [(0.52 + 0.14 * y) * t, (0.5 + 0.07 * y) * t, 0.6 * t], true); } continue; }
    const bedding = (isSummer(field.data.def) ? SUMMER[w.leaf] : field.data.def.id === 'saejae' ? SAE_BEDS[w.leaf] : undefined) ?? BEDS[w.leaf], /** 새재는 여름이라 가을 참고 자료의 붉은 잎을 초록으로 바꾼다 */ leaf = w.leaf === 'heath' && field.data.def.id === 'saejae' ? [0.7, 1.08, 0.74] : [1, 1, 1];
    if (bedding) {
      const sets = { wild, herb, bush }, side = Math.sign(a + b), near = side > 0 ? a : b, /** 잎 끝이 포장이나 배수로 덮개로 넘어가지 않게 물러서서 작게 심는다 */ inset = Math.min(0.3, W * 0.15), wt = bedding.parts.map(() => 0);
      for (let i = 0; i < L * W * bedding.per * keep; i++) {
        const s = w.from + r() * L, x = inset + r() * (W - inset), l = near + side * x, q = route.offset(s, l); if (field.shore(q.x, q.z) < 0.6 || (route.isBridge(s) && !(w.sure && Math.abs(l) > 3.4)) /* sure: 낮은 데크 옆 비탈에는 난다 */ || field.site?.covered(q.x, q.z) || off(s, l, q.y)) continue;
        const S = g(s), n = blot(S * 0.33, l * 0.45), m = blot(S * 1.27 + 40, l * 1.4), up = Math.max(0, x + (blot(S * 0.8 + 90, 3) - 0.5) * Math.min(1.8, x * 1.6) + (m - 0.5) * Math.min(1.2, x)), f = up / W; let sum = 0; bedding.parts.forEach((p, e) => (sum += wt[e] = Math.max(0, p.q(up, f, n, m)))); if (!sum) continue;
        let u = r() * sum, e = 0; while (e < wt.length - 1 && (u -= wt[e]) > 0) e++; const p = bedding.parts[e]; if (p.v < 0) continue; /* 비워 두는 자리 */ const k = w.h * (0.78 + 0.44 * r()) * (0.86 + 0.28 * n) * (0.62 + 0.38 * Math.min(1, x / 0.9)), t = (0.74 + 0.52 * r()) * (0.88 + 0.24 * m);
        plant(sets[p.set], p.v, s, l, p.w * k * (p.set === 'bush' ? 1 : keep ** -0.5), p.k * k, [p.c[0] * t * (0.95 + 0.1 * n) * leaf[0], p.c[1] * t * leaf[1], p.c[2] * t * leaf[2]], true);
      }
      // 위쪽의 나무: 비탈 가운데께부터 드문드문, 꼭대기로 갈수록 크고 빽빽하다
      if (bedding.trees && !(w.leaf === 'parched' && W < 8) /* 덧심은 좁은 띠 */) for (let i = 0; i < L * W * 0.16 * keep; i++) { const x = r(), s = w.from + r() * L, l = near + side * W * (0.6 + 0.4 * x); if (wave(g(s), 2) * 0.8 + x * 0.9 < 0.62) continue; const h = 1.6 + 2.6 * x * (0.6 + 0.4 * r()); plant(bush, 2, s, l, h * 1.05, h, [0.84, 0.72, 0.32], true); }
      continue;
    }
    // 대나무(참고 자료 42): 다발은 적은 네모 하나에 하나씩, 큰 대의 잎은 시설 쪽 줄기(bamboo)마다 하나씩
    if (w.leaf === 'cane') { const s = (w.from + w.to) / 2; for (const d of [-0.22, 0.22]) plant(bush, 5, s + d * L, (a + b) / 2 + (r() - 0.5) * 0.3, Math.max(L, W) * 0.95, w.h, [1.12, 1.0, 0.42], true); continue; }
    if (w.leaf === 'spray') { for (const c of field.data.def.wayside ?? []) if (c.kind === 'prop' && c.type === 'bamboo') { const q = rng(43); for (let s = c.s; s < (c.to ?? c.s); s += 0.95) { const l = c.lat + q() * 0.9, h = 4.6 + q() * 1.6, x = (q() - 0.5) * 0.7; if (s >= w.from - 1 && s < w.to + 1) plant(bush, 6, s + x * 0.5, l + 0.1, 5, h * 0.95, [1.15, 1.0, 0.45], true); } } continue; }
    // 비탈과 넓은 화단: 제곱미터마다 심는 수와 [덤불, 둥근 관목, 떨기, 풀, 넓은잎풀, 금계국, 개망초] 의 몫
    const [per, ...mix] = MIX[w.leaf as keyof typeof MIX], sum = mix.reduce<number>((q, v) => q + v, 0);
    for (let i = 0; i < L * W * per * keep; i++) {
      const s = w.from + r() * L, l = a + r() * W, q = route.offset(s, l); if (field.shore(q.x, q.z) < 1 || route.isBridge(s) || off(s, l, q.y)) continue; const lump = wave(g(s), l), out = Math.abs(l) - Math.min(Math.abs(a), Math.abs(b)), k = w.h * (0.62 + 0.6 * lump) * Math.min(1, 0.36 + out / Math.max(1, w.h * 1.3)); /* 길섶은 낮고 안으로 갈수록 높다 */ let u = r() * sum, e = 0; while (e < mix.length - 1 && (u -= mix[e]) > 0) e++;
      if (e < 3) { const h = Math.max(0.3, k); plant(bush, [2, 3, 0][e], s, l, Math.min(2.2, 0.6 + h * 0.8), h * 1.08, SHRUB[e], true); }
      // 꽃은 무리 지어 핀다
      else plant(e === 5 && lump >= 0.2 ? wild : herb, e === 5 ? (lump < 0.2 ? 1 : 6) : e === 6 ? 2 : e - 3, s, l, e === 5 ? 0.6 : 0.7, e === 5 ? Math.min(0.72, w.h * 1.15) * (0.75 + 0.35 * lump) : e === 6 ? Math.max(0.45, w.h) : Math.min(0.75, 0.3 + k * 0.5), e === 5 ? [0.78, 0.74, 0.6] : e === 6 ? [0.92, 0.88, 0.8] : w.leaf === 'daisy' ? [0.98, 0.86, 0.6] : [0.80, 0.80, 0.58], true);
    }
  }
  for (const w of mine.paves) if (w.mat === 'grate' && high) for (let s = Math.ceil(w.from); s < w.to - 1; s++) cover.add(0, put(s, (w.lat[0] + w.lat[1]) / 2, 0, (w.lat[1] - w.lat[0]) / 0.5, 1, 0.024), 0.95 + r() * 0.1);
  // --- 바위와 흙벽(cliffs.ts). 틈의 식물은 위의 묶음에 섞어 그리기 횟수를 늘리지 않는다 ---
  const distant: [THREE.Mesh, THREE.Mesh][] = []; // 가까운 바위와, 400m 밖에서 대신 쓰는 성긴 바위
  for (const w of mine.cliffs) {
    if (pace.due) await pace.rest();
    r.seed(Math.round(g(w.from) * 10), Math.round(w.lat * 10), 41);
    const { meshes, perches, far } = buildCliff(field, w, O as unknown as THREE.Vector3, !high, field.data.def.id === 'saejae'); group.add(...meshes); if (far) { group.add(far); distant.push([meshes[0], far]); }
    for (const { p, n, kind, size: k, lit: q } of perches) {
      const vine = kind === 'vine', up = vine ? n : UP, a = r() * 6.283; Z.set(Math.sin(a), 0, Math.cos(a)); if (vine) Z.addScaledVector(up, -Z.dot(up)).normalize(); X.crossVectors(up, Z); const ky = vine ? 0.55 : kind === 'grass' ? k : k * (0.8 + r() * 0.3);
      M.makeBasis(X.multiplyScalar(k), Y.copy(up).multiplyScalar(ky), Z.multiplyScalar(k)).setPosition(p.x, p.y - (vine ? 0 : k * 0.06), p.z);
      if (kind === 'pine') (w.light ? ledgePine : tree).add((w.light ? 0 : 10) + Math.floor(r() * 3), M, q * 0.6, q * 0.66, q * 0.58); else if (kind === 'shrub') bush.add(r() < 0.6 ? 2 : 7, M, q * 0.78, q * 0.86, q * 0.7); else if (vine) bush.add(8, M, q * 0.8, q * 0.88, q * 0.7); else wild.add(r() < 0.7 ? 1 : 0, M, q * 0.95, q, q * 0.75);
    }
  }
  for (const q of all) { if (pace.due) await pace.rest(); q.build(group); }
  if (cores.length) { const g = own(merge(cores)), m = new THREE.Mesh(g, CORE); g.computeBoundingSphere(); m.receiveShadow = true; group.add(m); }
  for (const [key, l] of strips) { if (pace.due) await pace.rest(); const g = own(merge(l)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, kit[key.split('|')[0] as 'ascon']); m.receiveShadow = true; m.userData.floor = true; m.matrixAutoUpdate = false; group.add(m); }
  let px = 1e9, pz = 1e9, py = 9, k = 1, dim = false; group.updateMatrixWorld(true);
  return {
    group,
    detail(v: number) { k = 0.7 + 0.3 * v; px = 1e9; },
    /** 3m 넘게 움직였거나 고개를 돌렸을 때만 다시 고른다. fov 는 가로 시야의 절반(라디안) */
    update(x: number, z: number, yaw: number, fov: number, sight?: (x: number, z: number) => boolean) {
      if (!!sight === dim && Math.hypot(x - px, z - pz) < (dim ? 1.5 : 3) && Math.abs(Math.atan2(Math.sin(yaw - py), Math.cos(yaw - py))) < 0.12) return; px = x; pz = z; py = yaw; dim = !!sight; for (const [a, b] of distant) { const s = a.geometry.boundingSphere!; b.visible = Math.hypot(x - O.x - s.center.x, z - O.z - s.center.z) > s.radius + 400; a.visible = !b.visible; }
      const cone = Math.cos(Math.min(Math.PI, fov + 0.2)); for (const q of all) q.update(x - O.x, z - O.z, Math.sin(yaw), Math.cos(yaw), cone, k, sight && ((a, b) => sight(a + O.x, b + O.z)));
    },
  };
}
