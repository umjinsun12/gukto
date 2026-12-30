import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { aged, type AsphaltAge } from './asphalt';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../core/math';
import { yardCells } from '../sections/hangang-parts';
import type { Route, RouteHit } from '../core/route';
import type { TerrainField } from '../core/terrain-field';
import type { PaveKind, PropKind, SectionDef, WaysideDef } from '../sections/types';
import { canalProps, type CanalKind } from './canal';
import { WEST_BARE, westPaving, westProps, type WestKind } from './canal-west';
import type { R38Kind } from './ara-r38';
import { lamp } from './lamps';
import { fitStakes, foot, hardGround, LEGS, squeeze, stakeSets, type StakeSet } from '../core/stakes';
import { EAST_BARE, eastPaving, eastProps, reach, type EastKind } from './canal-east';
import { BeamBatch, box, cyl, gable, merge, T, tint } from './geo';
import { board, signTexture } from './landmarks';
import { sunsetProps, type SunsetKind } from './jeongseojin';
import type { GroundTextures } from './terrain';
import { sapling } from './greens';
import { canvasTexture, FONT } from './textures';
import { PLOT_BARE, plotMaterial } from './plots';
import { sideLook } from './asphalt';
import { blocks, blush, bricks, namIvory, pavers, pavingMaterial, planks, slabs } from './trail';
import { reachOnly } from './split-beams';
import { weathered } from './weather';
import { slant } from './yeoju-walk';
const R38_KINDS: readonly R38Kind[] = ['seg-wall', 'timber-shelter', 'slat-bench', 'tree-pit', 'ramp-fill', 'yard-stack', 'hatch', 'ridges', 'low-roof', 'pine-grove', 'bench-wall', 'facets', 'ivy', 'culvert', 'mast', 'green-hall', 'cladding', 'guard-rail'];

type Pave = Extract<WaysideDef, { kind: 'pave' }>;
type Prop = Extract<WaysideDef, { kind: 'prop' }>;
type House = Extract<WaysideDef, { kind: 'house' }>;
/** 잔잔한 물 재질: 해가 하얀 원으로 비치지 않게 직접 받은 반짝임만 낮춘다. 하늘이 비친 빛은 그대로 */
const stillWater = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular *= 0.04;'); }; m.customProgramCacheKey = () => 'still-water'; return m; };
/** 풀과 덤불을 두지 않을 정도(0~1). 흙길과 자갈에는 드문드문 남긴다 */
const BARE: Record<PaveKind, number> = { concrete: 1, slant: 1, cement: 1, saeTurf: 1, creek: 1, saeCourt: 1, saeDeck: 1, clay: 1, faded: 1, bar: 0.96, brick: 1, block: 1, deck: 1, asphalt: 1, grate: 1, paver: 1, motif: 1, slab: 1, blush: 1, namIvory: 1, namCream: 1, chalk: 1, fresh: 1, ...PLOT_BARE, dirt: 0.93, yard: 0.9, lawn: 1, saeTeal: 1, shade: 1, skyway: 1, soil: 0.4, loam: 0.3, gravel: 0.72, ...EAST_BARE, ...WEST_BARE };
export function bareGround(def: SectionDef) {
  const list = (def.wayside ?? []).filter((w): w is Pave => w.kind === 'pave'), cells = new Map<number, Pave[]>();
  for (const p of list) for (let c = Math.floor((p.from - 1) / 50); c <= Math.floor((p.to + 1) / 50); c++) cells.set(c, [...(cells.get(c) ?? []), p]);
  const track = def.oldTrack;
  return (h: RouteHit) => {
    let k = 0; for (const p of cells.get(Math.floor(h.s / 50)) ?? []) if (h.s > p.from - 0.2 && h.s < p.to + 0.2 && h.lateral > p.lat[0] - 0.12 && h.lateral < p.lat[1] + 0.12) k = Math.max(k, BARE[p.mat]);
    if (track && h.lateral < 0 && h.s > track.from && h.s < track.to && Math.abs(h.lateral - trackLat(track, h.s)) < 1.35) k = Math.max(k, 0.86);
    return k;
  };
}
/** 산책로·건물·넓은 포장이 놓인 자리. 숲과 풀을 두지 않는다 */
export function clearings(line: Route, def: SectionDef) {
  const route = reach(line);
  // 넓게 깎은 풀밭은 칸으로 적지 않고 노선까지의 자리로 바로 가린다
  const lawn = (def.wayside ?? []).filter((w): w is Extract<WaysideDef, { kind: 'mown' }> => w.kind === 'mown' && !!def.long && w.lat[1] - w.lat[0] > 5), wide = Math.max(1, ...lawn.map((w) => Math.max(-w.lat[0], w.lat[1])));
  const C = 1.25, laid = new Set<number>(), mown = new Set<number>(), key = (x: number, z: number) => (Math.floor(x / C) + 40000) * 80000 + Math.floor(z / C) + 40000, mark = (s: number, l: number, set = laid) => { const p = route.offset(s, l); set.add(key(p.x, p.z)); };
  for (const w of def.wayside ?? []) {
    if (w.kind === 'house' || (w.kind === 'pave' && w.mat !== 'reeds' && Math.max(Math.abs(w.lat[0]), Math.abs(w.lat[1])) > 9)) { const e = w.kind === 'house' ? 1 : 0; for (let s = w.from - e; s <= w.to + e; s += 0.8) for (let l = w.lat[0] - e; l <= w.lat[1] + e; l += 0.8) mark(s, l); }
    if (w.kind === 'prop' && w.type === 'apron') { const p = route.offset(w.s, w.lat), [L, B] = (w.text ?? '12|11').split('|').map(Number); for (let a = 0; a < L; a += 0.8) for (let b = -B / 2; b <= B / 2; b += 0.8) laid.add(key(p.x - p.tx * a - p.tz * b, p.z - p.tz * a + p.tx * b)); }
    if (w.kind === 'prop' && w.type === 'egg') for (let s = -27; s <= 27; s += 0.8) for (let l = -27; l <= 27; l += 0.8) if (s * s + l * l < 480) mark(w.s + s, w.lat + l);
    if (w.kind === 'mown' && !lawn.includes(w)) for (let s = w.from; s <= w.to; s += 0.8) for (let l = w.lat[0]; l <= w.lat[1]; l += 0.8) mark(s, l, mown);
    if (w.kind === 'lot') { const X = w.pts.map((p) => p[0]), Z = w.pts.map((p) => p[1]), inside = (x: number, z: number) => { let k = false; for (let i = 0, j = X.length - 1; i < X.length; j = i++) if (Z[i] > z !== Z[j] > z && x < ((X[j] - X[i]) * (z - Z[i])) / (Z[j] - Z[i]) + X[i]) k = !k; return k; }; for (let x = Math.min(...X); x <= Math.max(...X); x += 0.8) for (let z = Math.min(...Z); z <= Math.max(...Z); z += 0.8) if (inside(x, z)) laid.add(key(x, z)); }
    if (w.kind === 'path') for (let i = 1; i < w.pts.length; i++) { const [a, b] = [w.pts[i - 1], w.pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let k = 0; k <= n; k++) for (let W = w.ws ? w.ws[i - 1] + ((w.ws[i] - w.ws[i - 1]) * k) / n : w.w, o = -W / 2; o <= W / 2; o += 0.8) if (!(w.tip && ((i === 1 && (k / n) * d < w.tip[0] * 0.7) || (i === w.pts.length - 1 && (1 - k / n) * d < w.tip[1] * 0.7)))) mark(a[0] + ((b[0] - a[0]) * k) / n - ((b[1] - a[1]) / d) * o, a[1] + ((b[1] - a[1]) * k) / n + ((b[0] - a[0]) / d) * o); }
  }
  for (const y of def.hangang?.yards ?? []) for (const [x, z] of yardCells(y, 0.6)) laid.add(key(x, z));
  const pairs = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i): [number, number] => [v[i * 2], v[i * 2 + 1]]);
  for (const rings of [...(def.clear ?? []).map((f) => [f]), ...(def.wayside ?? []).flatMap((w) => (w.kind === 'patch' && w.mat !== 'reeds' ? [w.xz.map(pairs)] : []))]) { const zs = rings[0].map((p) => p[1]); for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1) { const cut: number[] = []; for (const f of rings) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; if (a[1] <= z !== b[1] <= z) cut.push(a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }); cut.sort((a, b) => a - b); for (let i = 1; i < cut.length; i += 2) for (let x = cut[i - 1]; x <= cut[i]; x += 1) laid.add(key(x, z)); } }
  return { laid: (x: number, z: number) => laid.has(key(x, z)), mown: (x: number, z: number) => { if (mown.has(key(x, z))) return true; if (!lawn.length) return false; const h = route.nearest(x, z, wide); return !!h && lawn.some((w) => h.s >= w.from && h.s <= w.to && h.lateral >= w.lat[0] && h.lateral <= w.lat[1]); } };
}
/** 옛 선로의 옆 거리 */
export function trackLat(t: NonNullable<SectionDef['oldTrack']>, s: number) {
  const p = t.lat; if (s <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (s < p[i][0]) { const u = (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u * u * (3 - 2 * u); }
  return p[p.length - 1][1];
}

/** 바닥 사진 재질의 한 층을 그대로 까는 재질. 3 자갈 4 흙 */
function groundMaterial(ground: GroundTextures, layer: number, tone: [number, number, number], /** 넓게 깔 때: 큰 얼룩을 섞어 무늬가 되풀이되어 보이지 않게 한다 */ broad = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.customProgramCacheKey = () => `ground${layer}|${tone}|${broad}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGa = { value: ground.albedo };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform mediump sampler2DArray uGa;')
      .replace('#include <map_fragment>', `vec3 a_ = texture(uGa, vec3(vG * 0.47, ${layer}.0)).rgb * ${broad ? '0.3' : '0.6'} + texture(uGa, vec3(vG.yx * 0.13, ${layer}.0)).rgb * ${broad ? '0.2' : '0.4'}${broad ? ` + texture(uGa, vec3(mat2(0.8, 0.6, -0.6, 0.8) * vG * 0.027, ${layer}.0)).rgb * 0.5` : ''}; diffuseColor.rgb = mix(vec3(dot(a_, vec3(0.333))), a_, 0.5) * vec3(${tone.map((v) => v.toFixed(2)).join(',')});`);
  };
  return m;
}
/** 구멍이 있을 수 있는 다각형을 CELL 칸으로 잘라 만든 바닥. 무늬는 가장 긴 변을 따라 놓는다 */
function patchGeometry(xz: number[][], size: number, height: (x: number, z: number) => number, /** 무늬의 방향(도). 없으면 가장 긴 변 */ turn?: number) {
  const CELL = 2, rings = xz.map((v) => { const r = Array.from({ length: v.length / 2 }, (_, i) => new THREE.Vector2(v[i * 2], v[i * 2 + 1])); return r; });
  if (THREE.ShapeUtils.isClockWise(rings[0])) rings[0].reverse(); for (const r of rings.slice(1)) if (!THREE.ShapeUtils.isClockWise(r)) r.reverse();
  const all = rings.flat(), pos: number[] = [], uv: number[] = [], idx: number[] = [], seen = new Map<string, number>(); let dir = new THREE.Vector2(1, 0), long = 0;
  rings[0].forEach((a, i) => { const d = rings[0][(i + 1) % rings[0].length].clone().sub(a), l = d.length(); if (l > long) { long = l; dir = d.divideScalar(l); } });
  if (turn !== undefined) dir.set(Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180));
  const at = (x: number, z: number) => { const k = `${x.toFixed(2)},${z.toFixed(2)}`; let i = seen.get(k); if (i === undefined) { i = pos.length / 3; seen.set(k, i); pos.push(x, height(x, z), z); uv.push((-x * dir.y + z * dir.x) / size, (x * dir.x + z * dir.y) / size); } return i; };
  type V = [number, number]; const clip = (p: V[], axis: 0 | 1, v: number, side: 1 | -1) => { const o: V[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[axis] - v) * side, db = (b[axis] - v) * side; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
  for (const f of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
    const t = f.map((i): V => [all[i].x, all[i].y]), x0 = Math.min(...t.map((p) => p[0])), x1 = Math.max(...t.map((p) => p[0]));
    for (let c = Math.floor(x0 / CELL); c * CELL < x1; c++) {
      const col = clip(clip(t, 0, c * CELL, 1), 0, (c + 1) * CELL, -1); if (col.length < 3) continue; const z0 = Math.min(...col.map((p) => p[1])), z1 = Math.max(...col.map((p) => p[1]));
      for (let r = Math.floor(z0 / CELL); r * CELL < z1; r++) { const q = clip(clip(col, 1, r * CELL, 1), 1, (r + 1) * CELL, -1); if (q.length < 3) continue; const v = q.map(([x, z]) => at(x, z)); for (let i = 1; i < v.length - 1; i++) if (v[0] !== v[i] && v[i] !== v[i + 1] && v[0] !== v[i + 1]) idx.push(v[0], v[i + 1], v[i]); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const grateTexture = () => canvasTexture(128, 64, (g) => {
  g.fillStyle = '#25282a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#8b9092'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, 128, 3);
  for (const x of [0, 58, 121]) g.fillRect(x, 0, 7, 64);
}, true);

/** 참고 자료에서 확인한 길가 바닥과 시설. 자리는 sections 의 wayside 자료, 모양은 참고 자료를 보고 어림해 만들었다 */
/** whole 은 새 모형(models.ts)에 나눠 주기 전의 온전한 자료. 버팀목은 새 모형이 그리는 나무 것까지 여기서 세우고, 피할 포장과 턱도 여기서 찾는다 */
export async function buildWayside(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture, whole: SectionDef = field.data.def, /** 그린 땅의 높이(core/floor). 바닥 다각형(patch)이 땅에 묻히지 않게 한다 */ land: (x: number, z: number) => number | undefined = () => undefined, /** 바닥과 길도 그려진 땅 그물 위에 얹는다(새재의 들) */ rise = false) {
  const lie = (x: number, z: number) => { const h = field.height(x, z); return rise ? Math.max(h, land(x, z) ?? h) : h; };
  const group = new THREE.Group(), def = field.data.def, route = reach(field.route), r = rng(90210), list = def.wayside ?? [];
  // --- 바닥 ---
  /** 바닥을 얹을 높이. 그린 땅의 그물이 더 높은 곳에서는 그 위에 얹는다(남한강 85~107km 농로가 토막 나 보이던 것) */
  const raised = (s: number) => def.liftPaving?.some(([a, b]) => s >= a && s <= b), lift = (x: number, z: number, up: number, on = true) => { const h = field.height(x, z); return on ? Math.max(h, land(x, z) ?? h) + up : lie(x, z) + up; };
  const flat = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...p });
  const mats: Record<PaveKind, THREE.Material> = {
    cement: weathered(flat({ color: new THREE.Color(0.245, 0.203, 0.15) }), 0.6), creek: stillWater(flat({ color: '#414b40', roughness: 0.24, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })), bar: groundMaterial(ground, 5, [2.8, 2.75, 2.3], true), saeTurf: weathered(flat({ color: '#35533a' }), 0.5), saeDeck: flat({ map: planks(), color: '#86685f' }), saeCourt: weathered(flat({ color: '#2a4068', roughness: 0.8 }), 0.5), faded: weathered(flat({ color: '#95746a' }), 0.5), clay: weathered(flat({ color: '#744237' }), 0.5), concrete: weathered(flat({ color: '#b3ad9f' }), 1), namCream: weathered(flat({ color: '#9c9487' }), 1), brick: weathered(flat({ map: bricks() }), 0.8), block: weathered(flat({ map: blocks() }), 0.8), deck: flat({ map: planks(true) }),
    slant: weathered(flat({ map: slant() }), 0.8), paver: weathered(flat({ map: pavers() }), 0.8), motif: weathered(flat({ map: pavers(true) }), 0.8), slab: weathered(flat({ map: slabs() }), 0.7), blush: weathered(flat({ map: blush() }), 0.7), namIvory: weathered(flat({ map: namIvory() }), 0.6),
    grate: flat({ map: grateTexture(), roughness: 0.6 }), dirt: groundMaterial(ground, 4, [4.3, 3.25, 1.85]), yard: groundMaterial(ground, 4, [2.3, 2.0, 1.6]), soil: groundMaterial(ground, 4, [1.35, 1.0, 0.66]), loam: groundMaterial(ground, 4, [0.72, 0.62, 0.42]), lawn: groundMaterial(ground, 0, [0.34, 0.52, 0.17]), saeTeal: weathered(flat({ color: '#2f6b66' }), 0.5), shade: weathered(flat({ color: '#2a2d2e' }), 0.8), skyway: weathered(flat({ color: new THREE.Color(0.13, 0.33, 0.47) }), 0.5), gravel: groundMaterial(ground, 3, [1.35, 1.28, 1.15]), asphalt: pavingMaterial(ground, noise, def.air === 'clear'),
    paddy: plotMaterial('paddy'), mulch: plotMaterial('mulch'), straw: plotMaterial('straw'), tilth: plotMaterial('tilth'), fallow: plotMaterial('fallow'), tan: plotMaterial('tan'), vinyl: plotMaterial('vinyl'), till: plotMaterial('till'), rows: plotMaterial('rows'), barren: plotMaterial('barren'), worn: plotMaterial('worn'), sandy: plotMaterial('sandy'), reeds: plotMaterial('reeds'), turf: plotMaterial('turf'), court: plotMaterial('court'), sward: plotMaterial('sward'), crop: plotMaterial('crop'), chalk: flat({ color: '#c9c7bf' }), fresh: weathered(flat({ color: '#2c2d30' }), 0.8),
    moss: westPaving('moss'), redtile: westPaving('redtile'), sand: westPaving('sand'), ash: westPaving('ash'), ivory: westPaving('ivory'), cream: westPaving('cream'), tawny: westPaving('tawny'), slate: westPaving('slate'), rosy: westPaving('rosy'), loess: westPaving('loess'), rubber: westPaving('rubber'), play: westPaving('play'), teal: westPaving('teal'), aqua: westPaving('aqua'), plain: westPaving('plain'), grit: westPaving('grit'), mauve: westPaving('mauve'),
    rest: eastPaving('rest'), rose: eastPaving('rose'), slabs: eastPaving('slabs'), long: eastPaving('long'), redway: eastPaving('redway'), small: eastPaving('small'),
  };
  /** 길과 같은 높이로 평평한 반폭 */
  const even = (s: number, l: number) => Math.min(7.4, field.flat(s, l) - 0.1);
  const drape = (from: number, to: number, lat: (s: number) => [number, number], mat: PaveKind) => {
    const on = raised(from), pos: number[] = [], uv: number[] = [], idx: number[] = [], [a0, b0] = lat(from), nu = Math.max(1, Math.ceil((b0 - a0) / 1.3)), n = Math.max(1, Math.round((to - from) / 2)), size = mat === 'grate' ? 0.32 : mat === 'deck' ? 5 : mat === 'asphalt' ? 1 : 3.44;
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, [a, b] = lat(s);
      for (let j = 0; j <= nu; j++) { const l = a + ((b - a) * j) / nu, p = route.offset(s, l); pos.push(p.x, (Math.abs(l) < even(s, l) ? p.y - 0.015 : lift(p.x, p.z, 0.125, on)) + (mat === 'redtile' ? 0.012 : 0), p.z); if (mat === 'grate') uv.push(j / nu, s / size); else uv.push(l / size, s / size); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (mat === 'asphalt') sideLook(g, def, (i) => from + ((to - from) * Math.floor(i / (nu + 1))) / n).setAttribute('hw', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(1e6), 1));
    return g;
  };
  const worn = (g: THREE.BufferGeometry, age?: AsphaltAge) => (age ? g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(aged(0, age)), 1)) : g);
  const paves = new Map<string, THREE.BufferGeometry[]>(), addPave = (from: number, to: number, lat: (s: number) => [number, number], mat: PaveKind, age?: AsphaltAge) => { for (let s = from; s < to - 0.01; s += 200) { const k = `${Math.floor(s / 400)}|${mat}${age ? `|${age}` : ''}`, g = worn(drape(s, Math.min(to, s + 200), lat, mat), age); paves.set(k, [...(paves.get(k) ?? []), g]); } };
  await pace.rest(); for (const w of list) if (w.kind === 'pave' && !w.hidden) { if (pace.due) await pace.rest(); const { lat: q, taper: e } = w; addPave(w.from, w.to, e ? (s) => { const t = Math.min(1, Math.max(0, (s - w.from) / (w.to - w.from))); return [q[0] + (e[0] - q[0]) * t, q[1] + (e[1] - q[1]) * t]; } : (s) => field.route.hugStrip(s, q, w.from, w.to), w.mat, w.asphalt); }
  // 노선과 나란하지 않은 산책로와 찻길
  // 넓은 길은 오목한 비탈 밑에서 성긴 지형 면에 묻히므로, 둘레를 이은 높이와 견주어 높은 쪽을 쓴다
  const chord = (x: number, z: number): number => { let h = field.height(x, z); for (const [a, b] of [[2, 0], [0, 2], [1.4, 1.4], [1.4, -1.4]]) h = Math.max(h, (field.height(x + a, z + b) + field.height(x - a, z - b)) / 2); return h; };
  for (const w of list) if (w.kind === 'path') {
    if (pace.due) await pace.rest();
    const on = raised(w.pts[0][0]), line = w.pts.map(([s, l]) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, 0, p.z); }), c = new THREE.CatmullRomCurve3(line, false, 'centripetal'), wet = w.mat === 'creek' || w.mat === 'bar', n = Math.max(2, Math.ceil(c.getLength() / (wet ? 1.4 : 2))), wide = w.ws ? Math.max(...w.ws) : w.w, nu = Math.max(2, Math.ceil(wide / (w.w > 5 ? 0.7 : 1.3))), pos: number[] = [], uv: number[] = [], idx: number[] = [], size = w.mat === 'asphalt' ? 1 : 3.44, long = c.getLength(), slim = (t: number) => { if (!w.tip) return 1; const f = (d: number, r: number) => (r ? Math.sqrt(Math.min(1, Math.max(0, d / r))) : 1); return Math.max(0.03, Math.min(f(t * long, w.tip[0]), f((1 - t) * long, w.tip[1])) * (t > 0 && t < 1 ? 1 + 0.07 * Math.sin(t * long * 1.7) : 1)); }; let run = 0, q: THREE.Vector3 | null = null;
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); if (q) run += p.distanceTo(q); q = p; let W = w.w; if (w.ws) { const u = c.getUtoTmapping(i / n, 0) * (line.length - 1), k = Math.min(line.length - 2, Math.floor(u)), f = u - k, e = f * f * (3 - 2 * f); W = w.ws[k] + (w.ws[k + 1] - w.ws[k]) * e; } for (let j = 0; j <= nu; j++) { const o = (j / nu - 0.5) * W * slim(i / n), x = p.x - t.z * o, z = p.z + t.x * o; pos.push(x, on ? lift(x, z, 0.17) : (w.w > 5 || w.snug ? Math.max(chord(x, z), lie(x, z)) : lie(x, z)) + (w.up ?? 0.14), z); uv.push(o / size, run / size); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + 1, e = a + nu + 1; idx.push(a, b, e, b, e + 1, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (w.mat === 'asphalt') sideLook(g, def, w.pts[0][0]).setAttribute('hw', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(1e6), 1));
    const k = `${Math.floor(w.pts[0][0] / 400)}|${w.mat}${w.asphalt ? `|${w.asphalt}` : ''}`; paves.set(k, [...(paves.get(k) ?? []), worn(g, w.asphalt)]);
  }
  // 여러모꼴 바닥: 세모로 나눈 뒤 땅의 굴곡을 따르도록 변이 3m(길가 25m 안은 1.5m) 아래가 될 때까지 쪼갠다
  for (const w of list) if (w.kind === 'lot') {
    if (pace.due) await pace.rest();
    const V = w.pts.map(([x, z]) => new THREE.Vector2(x, z)), pos: number[] = [], uv: number[] = [], size = w.mat === 'asphalt' ? 1 : 3.44, y = (p: THREE.Vector2) => { const h = route.nearest(p.x, p.y, 9); return (h && Math.abs(h.lateral) < even(h.s, h.lateral) ? Math.max(route.at(h.s).y - 0.015, (land?.(p.x, p.y) ?? -1e4) + 0.03) : lie(p.x, p.y) + 0.14) + (w.up ?? 0); };
    const put = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => { const e = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], k = e.indexOf(Math.max(...e)), [p, q, o] = [[a, b, c], [b, c, a], [c, a, b]][k]; if (e[k] > 3 || (e[k] > 1.5 && route.nearest(p.x, p.y, 25))) { const m = p.clone().add(q).multiplyScalar(0.5); put(p, m, o); put(m, q, o); return; } for (const v of (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0 ? [a, c, b] : [a, b, c]) { pos.push(v.x, y(v), v.y); uv.push(v.x / size, v.y / size); } };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V, [])) put(V[a], V[b], V[c]);
    const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); raw.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const g = mergeVertices(raw, 0.01); g.computeVertexNormals(); if (w.mat === 'asphalt') sideLook(g, def, w.from).setAttribute('hw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1e6), 1));
    const k = `${Math.floor(w.from / 400)}|${w.mat}`; paves.set(k, [...(paves.get(k) ?? []), g]);
  }
  // 지도 좌표로 적은 바닥: 세모로 나눈 뒤 2m 칸으로 잘라 땅의 굴곡을 따라 덮는다
  for (const w of list) if (w.kind === 'patch') {
    if (pace.due) await pace.rest();
    const g = patchGeometry(w.xz, w.mat === 'asphalt' ? 1 : 3.44, (x, z) => { const h = route.nearest(x, z, 9); return (h && !h.bridge && Math.abs(h.lateral) < even(h.s, h.lateral) ? route.at(h.s).y - 0.015 : Math.max(field.height(x, z), land(x, z) ?? -1e9) + 0.125) + (w.up ?? 0); }, w.turn);
    if (w.mat === 'asphalt') sideLook(g, def, w.from).setAttribute('hw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1e6), 1));
    const k = `${Math.floor(w.from / 400)}|${w.mat}|마당`; paves.set(k, [...(paves.get(k) ?? []), g]);
  }
  const track = def.oldTrack;
  if (track) { let s = track.from; for (const b of [...route.bridges.filter((b) => b.to > track.from && b.from < track.to), ...(track.gaps ?? []).map(([from, to]) => ({ from, to })), { from: track.to, to: track.to }].sort((p, q) => p.from - q.from)) { if (b.from > s) addPave(s, b.from, (q) => [trackLat(track, q) - 1.3, trackLat(track, q) + 1.3], 'gravel'); s = Math.max(s, b.to); } }
  for (const [k, g] of paves) { if (pace.due) await pace.rest(); const m = new THREE.Mesh(merge(g), mats[k.split('|')[1] as PaveKind]); m.receiveShadow = true; m.userData.floor = true; if (def.id === 'namhangang' && k.endsWith('|마당')) reachOnly(m, 1500); /* 여주 시내의 골목과 마당: 둔치 길에서 1.5km 밖의 납작한 바닥은 한 줄보다 얇다 */ group.add(m); }

  // --- 시설 ---
  const cells = new Map<number, THREE.BufferGeometry[]>(), Y = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < even(s, l) ? p.y - 0.04 : Math.max(field.height(p.x, p.z), field.water - 0.3); };
  /** 노선을 따른 자리에 놓는다. x 는 오른쪽, z 는 되돌아보는 쪽(다가오는 사람을 마주 본다) */
  const frame = (s: number, l: number, turn = 0) => { const p = route.offset(s, l); return T(p.x, Y(s, l), p.z, Math.atan2(-p.tx, -p.tz) + turn); };
  const place = (s: number, l: number, parts: THREE.BufferGeometry[], turn = 0, line = false) => { const m = frame(s, l, turn), k = Math.floor(s / 300) + (line ? 1000 : 0); cells.set(k, [...(cells.get(k) ?? []), ...parts.map((g) => g.applyMatrix4(m))]); };
  const hang = (s: number, l: number, o: THREE.Object3D, x: number, y: number, z: number, turn = 0) => { const g = new THREE.Group(); o.position.set(x, y, z); g.add(o); g.applyMatrix4(frame(s, l, turn)); group.add(g); };
  const mesh = new BeamBatch(), greenBars = new BeamBatch(), twigs = new BeamBatch(), stout = new BeamBatch(), wire = new BeamBatch(), V = (s: number, l: number, dy: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, Y(s, l) + dy, p.z); };
  /** 노선 방향·높이·옆으로 잰 어긋남을 실제 방향으로 */
  const along = (s: number, [x, y, z]: [number, number, number]) => { const p = route.at(s); return new THREE.Vector3(p.tx * x - p.tz * z, y, p.tz * x + p.tx * z); };
  const disc = (d: number, draw: (g: CanvasRenderingContext2D) => void) => { const paint = (g: CanvasRenderingContext2D) => { g.clearRect(0, 0, 256, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); }, t = canvasTexture(256, 256, paint), /* 뒤에서는 그림이 비치지 않는 같은 꼴의 회색 민판 */ gray = canvasTexture(256, 256, (g) => { paint(g); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#8f9496'; g.fillRect(0, 0, 256, 256); }), back = new THREE.Mesh(new THREE.PlaneGeometry(d, d), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: gray, transparent: true, alphaTest: 0.4, side: THREE.BackSide })), m = new THREE.Mesh(new THREE.PlaneGeometry(d, d), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: t, transparent: true, alphaTest: 0.4, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.1 })); m.add(back); return m; };
  const wheel = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => { g.lineWidth = 7 * k; for (const e of [-30, 30]) { g.beginPath(); g.arc(x + e * k, y, 19 * k, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 30 * k, y); g.lineTo(x - 10 * k, y - 30 * k); g.lineTo(x + 20 * k, y - 30 * k); g.lineTo(x, y); g.closePath(); g.moveTo(x + 30 * k, y); g.lineTo(x + 16 * k, y - 42 * k); g.lineTo(x + 28 * k, y - 44 * k); g.stroke(); };
  /** 나무 버팀목 한 벌. 막대 끝이 포장, 경계석, 배수로를 밟지 않게 맞춰 세운다 */
  const hard = hardGround(whole, route, (s, l, room) => { const p = route.offset(s, l), w = field.roads.nearestWay(p.x, p.z, 14); return !!w && w.d < field.roads.ways[w.id].half + 0.5 + room; }), feet: number[] = []; group.userData.stakes = feet;
  const stake = (q: StakeSet) => {
    const { kind, s, lat: l, size } = q, fit = fitStakes(hard, q); if (!fit) return;
    const parts = kind === 'three' || kind === 'thin' ? [0, 1, 2].map((k) => { const a = k * 2.09 + 0.5; return kind === 'thin' ? cyl(0.026, 0.03, 2, 6, '#948871', T(Math.sin(a) * 0.62, 0.72, Math.cos(a) * 0.62, a, -0.68)) : cyl(q.grey ? 0.027 : 0.029, q.grey ? 0.031 : 0.033, 2, 6, q.grey ? '#8b8a84' : '#8d806b', T(Math.sin(a) * 0.42, 0.85, Math.cos(a) * 0.42, a, -0.42)); }) : [lamp(kind)];
    for (const g of parts) { squeeze(g.getAttribute('position') as THREE.BufferAttribute, kind, fit); g.applyMatrix4(new THREE.Matrix4().makeRotationY(fit.turn).scale(new THREE.Vector3(size, size, size))); }
    place(s, l, parts); const m = frame(s, l), v = new THREE.Vector3();
    LEGS[kind].forEach((g, k) => { const [ds, dl] = foot(g, fit.turn, size, fit.k[k], fit.d[k]); v.set(dl, 0, -ds).applyMatrix4(m); feet.push(s, l, v.x, v.z); });
  };
  const alongside = (l: number) => (l > 0 ? -Math.PI / 2 : Math.PI / 2); // +z 가 길을 본다

  /** 포장 위에 그은 줄의 높이 */
  const paint = (s: number, l: number) => (Math.abs(l) < even(s, l) ? 0.036 : 0.14);

  /** 경계석 한 토막. 굽은 길에서도 이웃 토막과 모서리가 맞게 두 끝을 바로 잇는다 */
  const kerb = (s0: number, l0: number, s1: number, l1: number, w: number, top: number, color: string) => {
    const a = route.offset(s0, l0), b = route.offset(s1, l1), s = (s0 + s1) / 2, l = (l0 + l1) / 2, m = route.offset(s, l), dx = b.x - a.x, dz = b.z - a.z, ry = Math.atan2(-dx, -dz), turn = ry - Math.atan2(-m.tx, -m.tz), ex = (a.x + b.x) / 2 - m.x, ez = (a.z + b.z) / 2 - m.z;
    place(s, l, [box(w, 0.42, Math.hypot(dx, dz) + 0.03, color, T(ex * Math.cos(ry) - ez * Math.sin(ry), top - 0.21, ex * Math.sin(ry) + ez * Math.cos(ry)))], turn);
  };
  const own: Record<Exclude<Prop['type'], CanalKind | SunsetKind | EastKind | WestKind | R38Kind>, (w: Prop, to: number) => void> = {
    // 나무 그늘막: 위로 휜 갈색 살 지붕, 회색 철제 보, 나무 난간과 긴 의자
    pergola: (w, to) => {
      const L = to - w.s, g: THREE.BufferGeometry[] = [], brown = '#7d5138', dark = '#653f2c', side = Math.sign(w.lat), W = 3.3, y = (x: number) => 2.78 + 0.16 * Math.cos((x / W) * 2.2) + x * 0.05;
      for (let z = -L / 2 + 0.3; z <= L / 2; z += Math.max(3, (L - 0.6) / Math.max(1, Math.round(L / 3.4)))) for (const x of [-1.25, 1.25]) g.push(box(0.17, 2.9, 0.17, brown, T(x * side, 1.45, z)));
      for (let k = 0; k < 9; k++) { const x0 = -W / 2 - 0.35 + (k * (W + 0.7)) / 9, x1 = x0 + (W + 0.7) / 9, a = Math.atan2(y(x1) - y(x0), x1 - x0); g.push(box((W + 0.7) / 9 - 0.07, 0.06, L + 0.8, k % 2 ? brown : '#8c5c40', T(((x0 + x1) / 2) * side, (y(x0) + y(x1)) / 2 + 0.2, 0, 0, 0, a * side))); }
      for (let z = -L / 2 + 0.3; z <= L / 2; z += 1.7) for (let k = 0; k < 4; k++) { const x0 = -W / 2 + (k * W) / 4, x1 = x0 + W / 4, a = Math.atan2(y(x1) - y(x0), W / 4); g.push(box(W / 4 + 0.02, 0.12, 0.07, '#8d9294', T(((x0 + x1) / 2) * side, (y(x0) + y(x1)) / 2 + 0.08, z, 0, 0, a * side))); }
      for (let z = -L / 2; z <= L / 2; z += 0.36) g.push(cyl(0.06, 0.06, 1.05, 8, brown, T((W / 2 + 0.1) * side, 0.52, z)));
      g.push(box(0.16, 0.09, L, dark, T((W / 2 + 0.1) * side, 1.08, 0)), box(0.1, 0.08, L, dark, T((W / 2 + 0.1) * side, 0.45, 0)));
      for (let z = -L / 2 + 1.6; z < L / 2 - 1; z += 3) g.push(box(0.44, 0.08, 2, '#7a4c38', T((W / 2 - 0.55) * side, 0.46, z)), box(0.4, 0.42, 0.12, dark, T((W / 2 - 0.55) * side, 0.22, z - 0.8)), box(0.4, 0.42, 0.12, dark, T((W / 2 - 0.55) * side, 0.22, z + 0.8)));
      place((w.s + to) / 2, w.lat, g);
    },
    boulders: (w, to) => { for (let s = w.s; s < to; s += 5.8) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.16 * Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 + y * 2 + s); p.setXYZ(i, x * k, Math.min(0.62, y * k), z * k); } g.computeVertexNormals(); place(s, w.lat + (r() - 0.5) * 0.3, [tint(g, r() < 0.5 ? '#a59e8e' : '#958d7c', T(0, 0.12, 0, r() * 0.4, 0, 0, 0.42 + r() * 0.12, 0.42 + r() * 0.12, 0.8 + r() * 0.3))]); } },
    posts: (w, to) => { for (let s = w.s; s <= to + 0.01; s += 1.5) place(s, w.lat, w.text ? [cyl(0.085, 0.085, 0.95, 14, w.text, T(0, 0.47, 0)), ...[0.68, 0.84].map((h) => cyl(0.088, 0.088, 0.05, 14, '#d9b233', T(0, h, 0)))] : [cyl(0.06, 0.06, 0.8, 10, '#7f9a2c', T(0, 0.4, 0)), cyl(0.063, 0.063, 0.09, 10, '#dfe06a', T(0, 0.66, 0)), cyl(0.063, 0.063, 0.09, 10, '#dfe06a', T(0, 0.46, 0))]); },
    'silver-rail': (w, to) => { const n = Math.round((to - w.s) / 1.6), d = (to - w.s) / n; for (let i = 0; i <= n; i++) { mesh.add(V(w.s + i * d, w.lat, 0), V(w.s + i * d, w.lat, 0.95), 0.05); if (i < n) for (const [h, t] of [[0.95, 0.055], [0.7, 0.02], [0.5, 0.02], [0.3, 0.02], [0.12, 0.03]]) mesh.add(V(w.s + i * d, w.lat, h), V(w.s + i * d + d, w.lat, h), t); } },
    'station-lamp': (w) => { const g = [cyl(0.06, 0.09, 3.6, 12, '#e6e6e1', T(0, 1.8, 0))]; for (const e of [-1, 1]) { g.push(box(1.05, 0.07, 0.07, '#e6e6e1', T(0, 3.66, e * 0.5, Math.PI / 2, 0, e * -0.12))); g.push(box(0.16, 0.09, 0.5, '#d2d4d0', T(0, 3.72, e * 1.2))); } place(w.s, w.lat, g); },
    slab: (w) => { const g = [box(1, 3, 0.16, '#777c80', T(0, 1.5, 0))]; for (let i = 0; i < 9; i++) g.push(box(1.02, 0.03, 0.18, '#5b6064', T(0, 0.9 + i * 0.22, 0))); place(w.s, w.lat, g); },
    board: (w) => {
      place(w.s, w.lat, [box(0.1, 2.3, 0.1, '#5b4634', T(-1.1, 1.15, 0)), box(0.1, 2.3, 0.1, '#5b4634', T(1.1, 1.15, 0)), box(2.3, 1.35, 0.07, '#e9e7df', T(0, 1.55, 0)), box(2.6, 0.1, 0.5, '#5b4634', T(0, 2.36, 0))], alongside(w.lat) * 0.75);
      hang(w.s, w.lat, board(signTexture(512, 300, '#eef0ea', (c) => { c.fillStyle = '#3b7fa0'; c.fillRect(0, 0, 512, 58); c.fillStyle = '#fff'; c.font = `700 36px ${FONT}`; c.fillText(w.text ?? '안내도', 256, 31); c.fillStyle = '#9cc08a'; c.fillRect(24, 80, 250, 196); c.fillStyle = '#8fb8cf'; c.beginPath(); c.moveTo(60, 276); c.quadraticCurveTo(150, 170, 274, 150); c.lineTo(274, 276); c.fill(); c.strokeStyle = '#d3472f'; c.lineWidth = 6; c.beginPath(); c.moveTo(34, 230); c.quadraticCurveTo(120, 120, 264, 110); c.stroke(); c.fillStyle = '#9a9a92'; for (let i = 0; i < 8; i++) c.fillRect(300, 88 + i * 23, 120 + ((i * 53) % 70), 8); }), 2.15, 1.25), 0, 1.55, 0, alongside(w.lat) * 0.75);
    },
    // 초록 지붕 평상 쉼터
    canopy: (w, to) => { const L = to - w.s, g = [box(5, 0.12, L, '#2f6b45', T(0, 2.75, 0, 0, 0, -0.07)), box(5.1, 0.22, 0.06, '#3c7d55', T(0, 2.66, L / 2)), box(0.06, 0.22, L, '#3c7d55', T(-2.5, 2.8, 0))]; for (let z = -L / 2 + 0.2; z <= L / 2; z += (L - 0.4) / 3) for (const x of [-2.3, 2.3]) g.push(box(0.09, 2.7, 0.09, '#6f7a70', T(x, 1.35, z))); for (let z = -L / 2 + 1.4; z < L / 2 - 0.5; z += 2.4) for (const x of [-1.1, 1.2]) g.push(box(1.7, 0.08, 1, '#8f6a48', T(x, 0.72, z)), box(1.7, 0.42, 0.28, '#6d5038', T(x, 0.21, z - 0.75)), box(1.7, 0.42, 0.28, '#6d5038', T(x, 0.21, z + 0.75)), box(0.1, 0.7, 0.8, '#5c432f', T(x, 0.35, z))); place((w.s + to) / 2, w.lat, g); },
    // 기와지붕 가게: 앞에 자판기와 차양
    shop: (w, to) => { const L = to - w.s, g = [box(L, 2.5, 5, '#b9a98c', T(0, 1.25, -2.5)), gable(6.4, L + 1, 1.35, '#55585a', T(0, 2.5, -2.5, Math.PI / 2)), box(L * 0.8, 0.06, 1.6, '#476b57', T(0, 2.3, 0.7, 0, 0.2)), box(1, 1.85, 0.8, '#2f7d59', T(-L / 2 + 1, 0.93, 0.45)), box(0.9, 1.8, 0.75, '#3a4d8a', T(-L / 2 + 2.1, 0.9, 0.45)), box(2.6, 2, 0.08, '#5f4a34', T(0.6, 1, 0.03)), box(1.4, 1.1, 0.08, '#35434a', T(L / 2 - 1.3, 1.45, 0.03))]; for (const x of [-L * 0.38, L * 0.38]) g.push(box(0.07, 2.1, 0.07, '#85898a', T(x, 1.05, 1.4))); place((w.s + to) / 2, w.lat, g, alongside(w.lat)); },
    benches: (w, to) => { for (let s = w.s; s < to; s += 2.7) place(s, w.lat, [box(0.55, 0.09, 2, '#9a5e33', T(0, 0.5, 0)), box(0.4, 0.46, 0.1, '#55585a', T(0, 0.23, -0.75)), box(0.4, 0.46, 0.1, '#55585a', T(0, 0.23, 0.75))]); },
    'bike-sign': (w) => {
      place(w.s, w.lat, [cyl(0.045, 0.05, 3.5, 10, '#a9adae', T(0, 1.75, -0.04))]);
      hang(w.s, w.lat, disc(0.62, (g) => { g.fillStyle = '#1f5fb4'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; wheel(g, 82, 146, 1.05); g.fillRect(142, 60, 5, 136); g.beginPath(); g.arc(190, 84, 13, 0, 7); g.fill(); g.fillRect(180, 100, 20, 46); g.fillRect(180, 146, 8, 40); g.fillRect(193, 146, 8, 40); }), 0, 3.2, 0.03);
      if (w.text) hang(w.s, w.lat, disc(0.6, (g) => { g.fillStyle = '#c3272b'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill(); g.fillStyle = '#17181a'; g.font = `700 118px ${FONT}`; g.fillText(w.text!, 128, 136); }), 0, 2.56, 0.03);
    },
    'slip-sign': (w) => {
      place(w.s, w.lat, [cyl(0.045, 0.05, 2.7, 10, '#a9adae', T(0, 1.35, -0.04))]);
      hang(w.s, w.lat, disc(0.95, (g) => { g.fillStyle = '#c3272b'; g.beginPath(); g.moveTo(128, 8); g.lineTo(252, 226); g.lineTo(4, 226); g.fill(); g.fillStyle = '#f2c21c'; g.beginPath(); g.moveTo(128, 48); g.lineTo(216, 206); g.lineTo(40, 206); g.fill(); g.strokeStyle = '#17181a'; g.save(); g.translate(128, 168); g.rotate(-0.25); wheel(g, 0, 0, 0.9); g.restore(); }), 0, 2.55, 0.03);
      hang(w.s, w.lat, board(signTexture(320, 84, '#f3f1ea', (c) => { c.fillStyle = '#b3262a'; c.font = `700 58px ${FONT}`; c.fillText(w.text ?? '미끄럼주의', 160, 44); }), 1, 0.26, false), 0, 1.96, 0);
    },
    'city-sign': (w) => { place(w.s, w.lat, [cyl(0.05, 0.05, 2.5, 8, '#4c5356', T(-0.6, 1.25, -0.05)), cyl(0.05, 0.05, 2.5, 8, '#4c5356', T(0.6, 1.25, -0.05)), box(1.86, 1.16, 0.05, '#17407f', T(0, 2, 0))], alongside(w.lat)); hang(w.s, w.lat, board(signTexture(512, 320, '#2456a6', (c) => { c.strokeStyle = '#dfe7f2'; c.lineWidth = 6; c.strokeRect(12, 12, 488, 296); c.fillStyle = '#fff'; c.font = `700 88px ${FONT}`; c.fillText(w.text ?? '', 256, 128); c.strokeStyle = '#fff'; wheel(c, 256, 254, 1.05); }), 1.8, 1.1), 0, 2, 0, alongside(w.lat)); },
    'cross-sign': (w) => { if (w.text) place(w.s, w.lat, [box(0.42, 1.2, 0.3, '#dca51c', T(-0.36, 3.75, 0)), ...[4.12, 3.75, 3.38].flatMap((y, i) => [cyl(0.15, 0.15, 0.06, 14, ['#7b1f1a', '#6d5a1e', '#1f5f47'][i], T(-0.36, y, 0.16, 0, Math.PI / 2)), box(0.36, 0.04, 0.24, '#c89312', T(-0.36, y + 0.17, 0.26))]), cyl(0.06, 0.06, 1.6, 10, '#a9adae', T(0, 3.6, -0.04))]); place(w.s, w.lat, [cyl(0.05, 0.06, 3, 10, '#a9adae', T(0, 1.5, -0.04)), cyl(0.1, 0.1, 0.9, 10, '#d8b422', T(0, 0.45, -0.04))]); hang(w.s, w.lat, disc(0.85, (g) => { g.fillStyle = '#1f5fb4'; g.beginPath(); g.moveTo(128, 4); g.lineTo(254, 128); g.lineTo(254, 250); g.lineTo(2, 250); g.lineTo(2, 128); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 30); g.lineTo(212, 176); g.lineTo(44, 176); g.fill(); g.fillStyle = '#17181a'; g.beginPath(); g.arc(128, 84, 12, 0, 7); g.fill(); g.fillRect(118, 98, 20, 38); g.fillRect(110, 134, 10, 34); g.fillRect(136, 134, 10, 34); g.fillStyle = '#fff'; g.font = `700 40px ${FONT}`; g.fillText('횡단보도', 128, 216); }), 0, 2.55, 0.03); },
    // 비닐하우스: 반원통. hoops 는 비닐을 걷은 뼈대
    // text 는 비닐의 색. 남한강에서는 밑단의 색이다
    greenhouse: (w, to) => { if (field.data.def.vinyl) return; /* buildings.ts 의 둥근 비닐 터널이 선다 */ const L = to - w.s, sink = Math.max(0, route.at((w.s + to) / 2).y - 1.7 - Y((w.s + to) / 2, w.lat)), g = new THREE.CylinderGeometry(2.6, 2.6, L, 18, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); place((w.s + to) / 2, w.lat, [tint(g, (!def.thrifty && w.text) || '#d5dcdd', T(0, 0.25 + sink, 0)), box(5.25, 0.5 + sink, L + 0.02, (def.thrifty && w.text) || '#4e7fae', T(0, 0.25 + sink / 2, 0)), box(1.3, 1.9, 0.06, '#8d9698', T(0, 1.1 + sink, L / 2 + 0.02))]); },
    hoops: (w, to) => { for (let s = w.s; s < to; s += 1.1) { let q: THREE.Vector3 | null = null; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI, p = route.offset(s, w.lat - Math.cos(a) * 2.7), v = new THREE.Vector3(p.x, Y(s, w.lat) + Math.sin(a) * 2.1, p.z); if (q) mesh.add(q, v, 0.07); q = v; } } for (const a of [0.9, 1.57, 2.24]) for (let s = w.s; s < to - 5; s += 5) { const P = (q: number) => { const p = route.offset(q, w.lat - Math.cos(a) * 2.7); return new THREE.Vector3(p.x, Y(q, w.lat) + Math.sin(a) * 2.1, p.z); }; mesh.add(P(s), P(s + 5), 0.035); } },
    container: (w) => place(w.s, w.lat, [box(2.5, 2.5, 6, '#c9531f', T(0, 1.35, 0)), box(2.55, 0.12, 6.05, '#9b4119', T(0, 2.6, 0)), box(0.05, 0.9, 1.2, '#30393d', T(1.27, 1.6, 0.8))]),
    telecom: (w) => { const g: THREE.BufferGeometry[] = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.push(box(0.12, 26, 0.12, '#a5abad', T(a * 0.75, 13, b * 0.75, 0, -b * 0.03, a * 0.03))); for (let y = 1; y < 26; y += 2) { const k = 1.1 - y * 0.03; for (const [x, z, ry] of [[0, k, 0], [0, -k, 0], [k, 0, Math.PI / 2], [-k, 0, Math.PI / 2]]) g.push(box(k * 2.7, 0.07, 0.07, '#a5abad', T(x, y, z, ry, 0, (y / 2) % 2 < 1 ? 0.7 : -0.7))); } for (let i = 0; i < 6; i++) g.push(box(0.3, 1.9, 0.14, '#dfe2e1', T(Math.sin(i * 1.05) * 1.3, 24.5 - (i % 2) * 3, Math.cos(i * 1.05) * 1.3, i * 1.05))); g.push(cyl(1.5, 1.5, 0.12, 14, '#90979a', T(0, 23.2, 0))); place(w.s, w.lat, g); },
    pylon: (w) => { const g: THREE.BufferGeometry[] = [cyl(0.2, 0.42, 22, 10, '#8d9496', T(0, 11, 0))]; for (const y of [15.5, 18, 20.5]) { g.push(box(4.6, 0.16, 0.16, '#8d9496', T(0, y, 0))); for (const x of [-2.1, 2.1]) g.push(cyl(0.08, 0.08, 0.9, 6, '#5f5148', T(x, y - 0.5, 0))); } place(w.s, w.lat, g); },
    'light-tower': (w) => { const g = [cyl(0.22, 0.42, 20, 14, '#8f979a', T(0, 10, 0))]; for (const y of [18.2, 19.8]) { g.push(cyl(1.25, 1.25, 0.09, 10, '#7f878a', T(0, y, 0))); for (let i = 0; i < 8; i++) g.push(box(0.42, 0.5, 0.26, '#6b7376', T(Math.sin(i * 0.785) * 1.2, y + 0.45, Math.cos(i * 0.785) * 1.2, i * 0.785))); } for (let i = 0; i < 8; i++) g.push(cyl(0.035, 0.035, 2.4, 5, '#7f878a', T(Math.sin(i * 0.785) * 1.25, 19.3, Math.cos(i * 0.785) * 1.25))); for (const x of [-0.95, -0.45]) g.push(box(0.05, 17, 0.05, '#9ba2a4', T(x, 9.5, 0.1))); for (let y = 1.4; y < 18; y += 0.6) g.push(box(0.5, 0.04, 0.04, '#9ba2a4', T(-0.7, y, 0.1))); for (let y = 3; y < 18; y += 3) g.push(box(0.8, 0.06, 0.06, '#9ba2a4', T(-0.5, y, 0.05))); place(w.s, w.lat, g); },
    // 색색의 둥근 글자 조형물(글자는 옮기지 않고 모양과 색만)
    letters: (w) => { [['#b52a35', 3.2, 5.4], ['#e0a11f', 1.7, 3.4], ['#4456b8', 0.4, 3.2], ['#3e8f4e', -0.9, 3]].forEach(([c, z, a], i) => place(w.s + (z as number) * 1.75, w.lat, [tint(new THREE.TorusGeometry(0.92, 0.33, 12, 26, a as number), c as string, T(0, 1.3, 0, -1.2, 0, i * 0.8)), box(1.1, 0.16, 0.9, '#7e7c76', T(0, 0.08, 0))])); },
    // 철교 들머리의 위가 좁은 네모 기둥
    pillar: (w) => { const g = new THREE.CylinderGeometry(0.27, 0.35, 3.1, 4).toNonIndexed(); g.computeVertexNormals(); g.rotateY(Math.PI / 4); const p = [tint(g, '#575350', T(0, 1.55, 0)), box(0.62, 0.12, 0.62, '#8b887f', T(0, 0.07, 0))]; for (let i = 0; i < 5; i++) p.push(box(0.26, 0.022, 0.02, '#24211f', T(0, 2.86 - i * 0.07, 0.205))); place(w.s, w.lat, p); },
    // 길가의 검은 이층 카페. 아래층은 길 높이에 맞추고 비탈 쪽은 벽을 내린다
    cafe: (w) => {
      const k = '#282726', d = '#191818', gl = '#5d757f', up = route.at(w.s).y - 0.15 - Y(w.s, w.lat), g = [box(11, 4 + up, 6.4, k, T(0, 1.15 - up / 2, 0)), box(6.2, 2.6, 5, '#302e2d', T(-1.7, 4.55, -0.4)), box(11.8, 0.22, 7.6, d, T(0, 3.2, 0.3)), box(7.6, 0.22, 6.4, d, T(-1.7, 5.95, -0.2)), box(4.6, 1.9, 0.08, gl, T(-2.4, 1.55, 3.24)), box(3.4, 1.9, 0.08, gl, T(3, 1.55, 3.24)), box(5.2, 1.5, 0.08, gl, T(-1.7, 4.6, 2.14)), box(0.08, 1.7, 4.6, gl, T(-5.54, 1.6, 0)), box(0.08, 1.4, 3.6, gl, T(-4.84, 4.6, -0.4)), box(0.08, 1.7, 4.6, gl, T(5.54, 1.6, 0)), box(3.2, 0.5, 0.1, '#d9d3c4', T(-2.6, 2.85, 4.12)), box(5, 0.16, 2.4, '#7d5f45', T(0, 0.02, 4.3))];
      for (let x = -5.4; x <= 5.5; x += 1.35) g.push(box(0.05, 0.95, 0.05, d, T(x, 3.75, 3.9))); g.push(box(11, 0.06, 0.06, d, T(0, 4.2, 3.9)), box(11, 0.04, 0.04, d, T(0, 3.95, 3.9)));
      for (const x of [-3.2, -0.6, 2, 4.3]) g.push(box(0.1, 1.9, 0.12, d, T(x, 1.55, 3.26)));
      place(w.s, w.lat, g.map((q) => q.applyMatrix4(T(0, up, 0))), alongside(w.lat));
    },
    parasols: (w, to) => { for (let s = w.s, i = 0; s <= to; s += 2.6, i++) { const up = route.at(s).y - 0.1 - Y(s, w.lat); place(s, w.lat, [cyl(0.03, 0.03, 2.5 + up, 6, '#d8d8d2', T(0, 1.25 + up / 2, 0)), tint(new THREE.ConeGeometry(1.35, 0.5, 8), ['#eef0ee', '#3f6fae', '#e9ebea'][i % 3], T(0, 2.45 + up, 0)), cyl(0.5, 0.5, 0.05, 12, '#e5e3dc', T(0, 0.74 + up, 0))]); } },
    // 세운 차. 번호판은 만들지 않는다. text 는 색과 방향(도)
    car: (w) => {
      const [col = '#c4c8ca', deg = '0'] = (w.text ?? '').split('|'), truck = deg.startsWith('t'), k = '#1b2024', g: THREE.BufferGeometry[] = [];
      if (truck) g.push(box(1.75, 0.35, 4.9, '#2f3336', T(0, 0.55, 0)), box(1.75, 1.35, 1.5, col, T(0, 1.25, 1.7)), box(1.6, 0.6, 0.06, k, T(0, 1.6, 2.46)), box(1.79, 0.5, 0.8, k, T(0, 1.6, 1.8)), box(1.8, 0.45, 3.1, col, T(0, 0.95, -0.7)));
      else { const c = new THREE.CylinderGeometry(0.93, 1.32, 0.62, 4).toNonIndexed(); c.rotateY(Math.PI / 4); c.computeVertexNormals(); g.push(box(1.78, 0.62, 4.4, col, T(0, 0.62, 0)), tint(c.clone(), k, T(0, 1.22, -0.15, 0, 0, 0, 0.9, 1, 1.45)), box(1.24, 0.05, 1.75, col, T(0, 1.55, -0.15)), box(1.7, 0.16, 0.06, '#e8e6da', T(0, 0.75, 2.2)), box(1.7, 0.14, 0.06, '#8d2320', T(0, 0.78, -2.2))); }
      for (const x of [-0.82, 0.82]) for (const z of [-1.4, 1.4]) g.push(cyl(0.32, 0.32, 0.2, 14, '#17181a', T(x, 0.32, z, 0, 0, Math.PI / 2)));
      place(w.s, w.lat, g.map((q) => q.applyMatrix4(T(0, 0.12, 0))), (parseFloat(truck ? deg.slice(1) : deg) * Math.PI) / 180);
    },
    // 자재 더미: 각목, 판자, 파란 덮개, 고철
    pile: (w, to) => { for (let s = w.s; s <= to; s += 2.2) { const g: THREE.BufferGeometry[] = [], q = rng(Math.round(s * 13)), col = ['#8d7d66', '#b09a78', '#6f7274', '#a8aaa6', '#5b6b78', '#9a5b3c', '#d0cdc2', '#4e5a4a']; for (let i = 0; i < 30; i++) { const h = q(), b = q(), long = b < 0.6; g.push(box(long ? 0.14 + h * 0.3 : 0.5 + h * 0.7, 0.1 + q() * (long ? 0.12 : 0.55), long ? 1.4 + q() * 2 : 0.5 + q() * 0.8, col[Math.floor(q() * col.length)], T((q() - 0.5) * 3, 0.12 + q() * q() * 2, (q() - 0.5) * 2.6, q() * 3.1, (q() - 0.5) * 0.25))); } if (q() < 0.4) g.push(tint(new THREE.SphereGeometry(1, 10, 6, 0, 6.3, 0, 1.5), q() < 0.6 ? '#2f62a6' : '#c9581e', T(q() - 0.5, 0, q() - 0.5, 0, 0, 0, 1.3, 0.9, 1.1))); place(s, w.lat, g); } },
    // 차도 위로 뻗은 팔에 가로로 단 신호등. text 는 팔 길이, 등 색, 돌린 각(도)
    'signal-arm': (w) => {
      const [arm = '6', tone = '#dba51d', turn = '0'] = (w.text ?? '6').split(','), v = parseFloat(arm), L = Math.abs(v), k = v < 0 ? -1 : 1 /* 음수면 팔이 오른쪽으로 뻗는다 */, H = 5.9, g = [cyl(0.1, 0.15, H + 0.9, 12, '#a7acad', T(0, (H + 0.9) / 2, 0)), box(L, 0.13, 0.13, '#a7acad', T((-k * L) / 2, H, 0)), box(L * 0.55, 0.06, 0.06, '#a7acad', T(-k * L * 0.27, H + 0.42, 0, 0, 0, -0.16 * k))];
      for (const x of (L > 5 ? [-L + 0.6, -L + 3] : [-L + 0.6]).map((x) => x * k)) { g.push(box(1.4, 0.44, 0.3, tone, T(x, H - 0.1, 0.16))); ['#8a1f1a', '#6d5a1e', '#1e8a5c'].forEach((c, i) => g.push(cyl(0.15, 0.15, 0.06, 16, c, T(x - 0.43 + i * 0.43, H - 0.1, 0.33, 0, Math.PI / 2)), box(0.36, 0.04, 0.26, tone === '#dba51d' ? '#c08c14' : tone, T(x - 0.43 + i * 0.43, H + 0.09, 0.44)))); }
      place(w.s, w.lat, g, (+turn * Math.PI) / 180);
    },
    // 도로 방향 안내판
    'guide-sign': (w) => { const [t = '', col = '#1f5a3c', flip] = (w.text ?? '').split('|'), X = flip ? 1.2 : -1.2 /* 셋째 칸을 적으면 판이 오른쪽으로 뻗는다 */; place(w.s, w.lat, [cyl(0.09, 0.12, 5.6, 10, '#a7acad', T(0, 2.8, -0.12)), box(3.1, 1.7, 0.07, '#d9dcdb', T(X, 4.8, 0))]); hang(w.s, w.lat, board(signTexture(512, 280, col, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(10, 10, 492, 260); c.fillStyle = '#fff'; c.font = `700 84px ${FONT}`; t.split('/').forEach((q, i, a) => c.fillText(q, 256, 140 + (i - (a.length - 1) / 2) * 100)); }), 3, 1.62, false), X, 4.8, 0.04); },
    // 전봇대와 처진 전선
    wires: (w, to) => { const n = Math.max(1, Math.round((to - w.s) / 34)), d = (to - w.s) / n, H = 9.2; for (let i = 0; i <= n; i++) { const s = w.s + i * d; place(s, w.lat, [cyl(0.13, 0.19, H + 0.6, 10, '#a09a8f', T(0, H / 2, 0)), box(1.9, 0.1, 0.1, '#8b8f8f', T(0, H, 0)), box(1.3, 0.1, 0.1, '#8b8f8f', T(0, H - 1, 0))]); if (i < n) for (const [x, y] of [[-0.85, H + 0.1], [0, H + 0.2], [0.85, H + 0.1], [0.3, H - 1.7]]) for (let q = 0; q < 6; q++) { const P = (u: number) => { const a = V(s, w.lat + x, y), b = V(s + d, w.lat + x, y); a.lerp(b, u); a.y -= 3.2 * u * (1 - u); return a; }; wire.add(P(q / 6), P((q + 1) / 6), 0.028); } } },
    /** text 를 적으면 '거리:옆거리 …' 의 꺾은선을 따라간다. 거리는 노선 전체에서 잰 값이다 */
    guardrail: (w, to) => { const n = Math.round((to - w.s) / 4), d = (to - w.s) / n, p = w.text?.split(' ').map((q) => q.split(':').map(Number)), o = p ? p[0][0] - w.s : 0, L = (s: number) => { if (!p) return w.lat; const i = Math.min(p.length - 1, Math.max(1, p.findIndex(([a]) => a >= s + o))), [a, u] = p[i - 1], [b, v] = p[i]; return u + ((v - u) * (s + o - a)) / (b - a); }; for (let i = 0; i < n; i++) { const s = w.s + i * d; mesh.add(V(s, L(s), 0), V(s, L(s), 0.78), 0.12); mesh.add(V(s, L(s), 0.6), V(s + d, L(s + d), 0.6), 0.07, 0.3); } },
    // 노랑·검정 주차 턱
    blocks: (w, to) => { for (let s = w.s, i = 0; s < to; s += 1, i++) place(s, w.lat, [box(0.2, 0.26, 0.98, i % 2 ? '#d2a81f' : '#2b2c2c', T(0, 0.2, 0))]); },
    // 길을 가로지르는 막대 줄. text 는 색,폭,두께,간격
    stripes: (w, to) => { const [c = '#e4e2da', a = '3', b = '0.45', e = '0.9'] = (w.text ?? '').split(','); for (let s = w.s; s <= to; s += +e) place(s, w.lat, [box(+a, 0.012, +b, c, T(0, paint(s, w.lat), 0))], 0, true); },
    // 검은 차광막을 씌운 반원 하우스
    nets: (w, to) => { const L = to - w.s, g = new THREE.CylinderGeometry(3, 3, L, 16, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); const p = [tint(g, '#2c312f', T(0, 0.1, 0))]; for (let z = -L / 2; z <= L / 2; z += 3) p.push(tint(new THREE.TorusGeometry(3.03, 0.04, 5, 18, Math.PI), '#7d8685', T(0, 0.1, z))); place((w.s + to) / 2, w.lat, p); },
    // 주황 지붕 관광 안내대
    kiosk: (w) => { const g = [box(0.16, 2.5, 0.16, '#2f7a45', T(-1.7, 1.25, 0)), box(0.16, 2.5, 0.16, '#2f7a45', T(1.7, 1.25, 0)), box(3.3, 1.6, 0.12, '#35443f', T(0, 1.5, 0)), box(1.4, 1.2, 0.04, '#bfcfc0', T(-0.8, 1.5, 0.08)), box(1.4, 1.2, 0.04, '#cdbf9a', T(0.8, 1.5, 0.08)), box(3.6, 0.34, 0.16, '#e4e2da', T(0, 2.5, 0)), box(3.4, 0.5, 0.5, '#8f8c85', T(0, 0.25, 0))]; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.7; g.push(box(0.52, 0.12, 1, '#d98a1f', T(Math.sin(a) * 2.3, 1.15 + Math.cos(a) * 2, 0, 0, 0, -a * 0.86))); } place(w.s, w.lat, g, alongside(w.lat)); },
    // 돌담 위의 초록 철망
    'mesh-wall': (w, to) => { const n = Math.round((to - w.s) / 2); for (let i = 0; i < n; i++) { const s = w.s + i * 2; for (let k = 0; k < 4; k++) place(s + 0.25 + k * 0.5, w.lat, [box(0.36, 0.26, 0.47, ['#8b867b', '#a09a8c', '#7d796f'][Math.floor(r() * 3)], T(0, 0.13, 0)), box(0.36, 0.26, 0.47, ['#8b867b', '#a09a8c', '#7d796f'][Math.floor(r() * 3)], T(0.02, 0.4, 0))]); greenBars.add(V(s, w.lat, 0.5), V(s, w.lat, 2.1), 0.07); for (const h of [0.6, 1, 1.4, 1.8, 2.06]) greenBars.add(V(s, w.lat, h), V(s + 2, w.lat, h), 0.025); for (let q = 0.2; q < 2; q += 0.2) greenBars.add(V(s + q, w.lat, 0.56), V(s + q, w.lat, 2.06), 0.014); } },
    /** text 를 적으면 세로 골이 진 회색 판과 아래 콘크리트 턱(지점 15: 턱 0.85m, 판 2.55m, 기둥 간격 4m, 골 간격 약 0.32m), 없으면 초록 가로 판 */
    'noise-wall': (w, to) => { if (w.text) { const [tint_, k_ = '1'] = w.text.split('|'), hi = Number(k_); for (let s = w.s; s < to - 0.5; s += 4) { const e = Math.min(to, s + 4), a = V(s, w.lat, 0), b = V(e, w.lat, 0), L = Math.hypot(b.x - a.x, b.z - a.z) + 0.04, n = Math.round(L / 0.32), g = [box(0.34, 1.65, L, '#a9a69c', T(0, 0.025, 0)), box(0.05, 2.55, L, '#8d9291', T(0, 2.12, 0)), box(0.17, 2.62, 0.13, '#8b9294', T(0, 2.15, L / 2)), box(0.14, 0.04, L, '#9ba1a1', T(0, 3.4, 0))]; for (let k = 0; k < n; k++) g.push(box(0.13, 2.53, 0.17, tint_, T(0, 2.12, ((k + 0.5) / n - 0.5) * L))); place((s + e) / 2, w.lat, hi === 1 ? g : g.map((q) => q.scale(1, hi, 1))); } return; } for (let s = w.s; s < to; s += 4) { const g = [box(0.18, 3.5, 0.18, '#9da5a5', T(0, 1.75, 2))]; for (let k = 0; k < 6; k++) g.push(box(0.1, 0.53, 3.9, w.text ? (k % 2 ? w.text : '#a7adac') : k > 3 ? '#7fa79a' : k % 2 ? '#2c6b50' : '#347a5c', T(0, 0.45 + k * 0.55, 0))); place(s + 2, w.lat, g); } },
    // text 는 길에서 윗면까지의 높이(m), 또는 '#색,낮춘 양(m)'
    curb: (w, to) => { const [c = '', d = '0'] = (w.text ?? '').split(','), own = c.startsWith('#'), top = own ? 0.18 - Number(d) : Number(w.text ?? 0.18); for (let s = w.s; s < to - 0.02; s += 2) { const e = Math.min(to, s + 2); kerb(s, field.route.hug(s, w.lat, w.s, to), e, field.route.hug(e, w.lat, w.s, to), 0.18, top, own ? c : '#a7a59d'); } },
    // 화단 테두리: 안쪽 끝과 뒤쪽을 모서리까지 이어 두른다. text 는 뒤쪽 경계석의 옆 거리와 윗면 높이
    'bed-frame': (w, to) => { const [back, top] = (w.text ?? '2.84,0.04').split(',').map(Number); for (let s = w.s; s < to - 0.02; s += 2) kerb(s, back, Math.min(to, s + 2), back, 0.12, top, '#b3b1a9'); for (const s of [w.s, to]) kerb(s, w.lat, s, back, 0.14, top, '#b3b1a9'); },
    // 돌 테를 두른 네모 화단
    planter: (w) => { const g = [box(1.9, 0.06, 1.9, '#4f6a2b', T(0, 0.24, 0))]; for (const [x, z, a, b] of [[0, 1.05, 2.3, 0.2], [0, -1.05, 2.3, 0.2], [1.05, 0, 0.2, 2.3], [-1.05, 0, 0.2, 2.3]]) g.push(box(a, 0.36, b, '#8f8c85', T(x, 0.18, z))); place(w.s, w.lat, g); },
    stones: (w, to) => { for (let s = w.s; s <= to; s += 2.4) place(s, w.lat, [cyl(0.19, 0.21, 0.42, 12, '#79766f', T(0, 0.21, 0))]); },
    'flex-posts': (w, to) => {
      // text 가 red 이면 흰 띠 셋을 두른 빨간 봉(정서진남로, 2026-08 참고 자료: 키 0.8m, 약 2.8m 간격)
      if (w.text === 'red') { for (let s = w.s; s <= to; s += 2.8) place(s, w.lat, [cyl(0.042, 0.048, 0.76, 10, '#b8261c', T(0, 0.4, 0)), cyl(0.03, 0.05, 0.05, 10, '#a82018', T(0, 0.8, 0)), ...[0.38, 0.53, 0.68].map((y) => cyl(0.0465, 0.0475, 0.065, 10, '#eceae4', T(0, y, 0))), cyl(0.06, 0.125, 0.05, 12, '#a82018', T(0, 0.025, 0))]); return; }
      for (let s = w.s; s <= to; s += 3) place(s, w.lat, [cyl(0.045, 0.055, 0.72, 10, '#d2451f', T(0, 0.36, 0)), cyl(0.05, 0.05, 0.09, 10, '#e9e4d6', T(0, 0.56, 0)), cyl(0.12, 0.13, 0.04, 10, '#26282a', T(0, 0.02, 0))]);
    },
    racks: (w, to) => {
      for (let s = w.s, i = 0; s < to; s += 0.8, i++) {
        place(s, w.lat, [tint(new THREE.TorusGeometry(0.4, 0.025, 6, 14, Math.PI), '#a9aeb0', T(0, 0.35, 0)), box(0.05, 0.36, 0.05, '#a9aeb0', T(-0.4, 0.18, 0)), box(0.05, 0.36, 0.05, '#a9aeb0', T(0.4, 0.18, 0))]);
        if (r() < 0.55) { const col = ['#2a63a8', '#30363a', '#cfd0cc', '#8d2f2f'][i % 4], g: THREE.BufferGeometry[] = [], M = T(0.1, 0, 0.28, 0.2); for (const x of [-0.52, 0.52]) g.push(tint(new THREE.TorusGeometry(0.32, 0.022, 5, 16), '#1f2123', T(x, 0.34, 0))); g.push(box(0.62, 0.035, 0.035, col, T(0.05, 0.7, 0)), box(0.035, 0.52, 0.035, col, T(-0.2, 0.54, 0, 0, 0, 0.25)), box(0.035, 0.62, 0.035, col, T(0.44, 0.58, 0, 0, 0, 0.3)), box(0.55, 0.035, 0.035, col, T(0.12, 0.46, 0, 0, 0, 0.75)), box(0.03, 0.03, 0.46, '#202224', T(0.36, 0.93, 0)), box(0.24, 0.05, 0.13, '#202224', T(-0.26, 0.84, 0))); place(s, w.lat, g.map((q) => q.applyMatrix4(M))); }
      }
    },
    tactile: (w, to) => { for (let s = w.s; s < to; s += 1.2) place(s + 0.6, w.lat, [box(0.3, 0.012, 1.18, '#a98528', T(0, 0.048, 0))]); },
    // 길 건너 이층 상가
    mart: (w, to) => { const L = to - w.s, mid = (w.s + to) / 2, up = Math.max(0, route.at(mid).y - 0.3 - Y(mid, w.lat)), g = [box(L, 3.4, 9, '#cfc8ba', T(0, 1.7, -4.5)), box(L, 3, 8, '#b9b2a6', T(0, 4.9, -5)), box(L + 0.6, 0.9, 0.3, '#b9562a', T(0, 3.5, 0.2)), box(L + 0.5, 0.3, 8.6, '#7f7a72', T(0, 6.5, -5)), box(L * 0.92, 2.2, 0.08, '#3c4a50', T(0, 1.4, 0.04)), box(L * 0.9, 1.5, 0.08, '#4c5d66', T(0, 5, -0.96))]; for (let x = -L / 2 + 1.5; x < L / 2; x += 3) g.push(box(0.16, 6, 0.14, '#8f887c', T(x, 3, 0.08))); place(mid, w.lat, g.map((q) => q.applyMatrix4(T(0, up, 0))), alongside(w.lat)); },
    'yellow-line': (w, to) => { for (let s = w.s; s < to; s += 4) if (field.route.bent(s + 2) || field.route.bent(s) || field.route.bent(s + 4)) /* 곡선으로 이은 굽이에서는 0.5m 마다 끊어 줄이 각지거나 톱니처럼 어긋나지 않게 한다 */ for (let e = s; e < Math.min(to, s + 4) - 0.01; e += 0.5) place(e + 0.25, w.lat, [box(0.13, 0.01, 0.5 + Math.abs(w.lat) * 0.03 + 0.02, w.text ?? '#c9981f', T(0, paint(e, w.lat), 0))], 0, true); else place(s + 2, w.lat, [box(0.13, 0.01, 4.02, w.text ?? '#c9981f', T(0, paint(s, w.lat), 0))], 0, true); },
  };
  const tools = { floor: (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < even(s, l) ? p.y - 0.015 : field.height(p.x, p.z) + 0.125; }, hug: (s: number, lat: number, a: number, b: number) => field.route.hug(s, lat, a, b), group, r, water: field.water, Y, V, place, hang, green: greenBars, alongside, stake, ground: (x: number, z: number) => field.height(x, z) }, build = { ...own, ...canalProps(tools), ...sunsetProps(tools), ...eastProps(tools), ...westProps(tools), /* 아라 11·18.5·20km 의 시설은 그 조각에서만 받는다 */ ...((list.some((w) => w.kind === 'prop' && (R38_KINDS as readonly string[]).includes(w.type)) ? (await import('./ara-r38')).r38Props(tools) : {}) as Record<R38Kind & PropKind, (w: Prop, to: number) => void>) };
  const house = (w: House) => {
    const L = w.to - w.from, B = w.lat[1] - w.lat[0], s = (w.from + w.to) / 2, l = (w.lat[0] + w.lat[1]) / 2, y0 = Y(s, l), corner = [w.from, w.to].flatMap((a) => w.lat.map((b) => Y(a, b) - y0)), lo = Math.min(...corner) - 0.4, up = Math.max(...corner), H = w.h, g: THREE.BufferGeometry[] = [box(B, H + up - lo, L, w.wall, T(0, (H + up + lo) / 2, 0))], near = -Math.sign(l);
    const floors = w.look === 'shed' || w.look === 'plain' ? 0 : Math.max(1, Math.round(H / 3)), F = H / Math.max(1, floors), face = (len: number, put: (u: number, y: number, a: number, b: number, c: string, out: number) => void) => {
      const n = Math.max(1, Math.round(len / (w.look === 'flats' ? 2.9 : 3.4))), d = len / n;
      for (let f = 0; f < floors; f++) { if (w.look === 'store' && !f) { put(0, up + F * 0.45, len * 0.9, F * 0.72, '#3b4a51', 0.03); put(0, up + F * 0.93, len, 0.6, w.roof, 0.14); continue; } for (let i = 0; i < n; i++) { const u = (i + 0.5) * d - len / 2, y = up + F * (f + 0.55), a = w.look === 'flats' ? d * 0.72 : 1.5; put(u, y, a + 0.16, 1.46, '#dfe1de', 0.02); put(u, y, a, 1.3, r() < 0.3 ? '#69767c' : '#3d4a51', 0.05); if (w.look === 'flats') put(u, y - 0.95, d * 0.8, 0.5, '#a5a9a8', 0.1); } }
    };
    for (const e of [-1, 1]) { face(L, (u, y, a, b, c, o) => g.push(box(o * 2, b, a, c, T((e * B) / 2, y, u)))); face(B, (u, y, a, b, c, o) => g.push(box(a, b, o * 2, c, T(u, y, (e * L) / 2)))); }
    const top = up + H;
    if (w.look === 'gable') g.push(L > B ? gable(B + 1, L + 0.9, B * 0.26, w.roof, T(0, top, 0)) : gable(L + 1, B + 0.9, L * 0.26, w.roof, T(0, top, 0, Math.PI / 2)));
    else if (w.look === 'shed') { g.push(gable(B + 0.8, L + 0.6, Math.min(2, B * 0.13), w.roof, T(0, top, 0))); for (let z = -L / 2 + 0.6; z < L / 2; z += 1.2) g.push(box(0.05, H * 0.96, 0.08, '#6b7f80', T((near * B) / 2, up + H / 2, z))); for (let z = -L / 2 + 5; z < L / 2 - 2; z += 9) g.push(box(0.12, 3.4, 4, '#4b5357', T((near * B) / 2, up + 1.7, z))); }
    else if (B > 3) { const p = 0.75; for (const e of [-1, 1]) g.push(box(0.22, p, L, w.look === 'store' ? w.wall : w.roof, T(e * (B / 2 - 0.08), top + p / 2, 0)), box(B, p, 0.22, w.look === 'store' ? w.wall : w.roof, T(0, top + p / 2, e * (L / 2 - 0.08)))); g.push(box(B, 0.08, L, '#8e8d86', T(0, top + 0.03, 0)), box(Math.min(3.4, B * 0.4), 2.4, Math.min(4, L * 0.35), w.wall, T(-near * B * 0.2, top + 1.2, L * 0.2))); }
    place(s, l, g);
  };
  for (const w of list) { if (pace.due) await pace.rest(); if (w.kind === 'prop') build[w.type](w, w.to ?? w.s); else if (w.kind === 'house') house(w); }
  // 가로수 버팀목
  for (const w of whole.wayside ?? []) if (w.kind === 'trees') for (const q of stakeSets(w)) if (pace.due && (await pace.rest(), false)) continue; else if (!route.isBridge(q.s)) { stake(q); if (w.species === 'sapling' && def.id !== 'ara') place(q.s, q.lat, [box(0.34, 0.85, 0.2, '#79b4d4', T(0.1, 0.4, 0.12, q.s))]); }

  // 어린나무 줄기와 잔가지
  for (const w of list) if (w.kind === 'trees' && w.species === 'sapling') for (let s = w.from; s < w.to; s += w.gap) for (const [a, b, k] of sapling(s, w.size, w.leafy ?? 5).wood) (w.stout ? stout : twigs).add(V(s, w.lat, 0).add(along(s, a)), V(s, w.lat, 0).add(along(s, b)), k * (w.stout ?? 1));
  const mat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true }), 0.6);
  // 줄은 포장보다 앞으로 당겨 그린다
  const lineMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
  for (const [k, g] of cells) { if (pace.due) await pace.rest(); const m = new THREE.Mesh(merge(g.map((q) => { if (q.attributes.uv) q.deleteAttribute('uv'); return q; })), k >= 1000 ? lineMat : mat); m.castShadow = m.receiveShadow = true; group.add(m); }
  // 옛 선로: 침목과 두 줄 레일
  if (track) {
    const ties = new Map<number, BeamBatch[]>(), at = (s: number, u: number, dy: number) => V(s, trackLat(track, s) + u, dy);
    for (let s = track.from; s < track.to; s += 0.62) {
      if (route.isBridge(s) || track.gaps?.some(([a, b]) => s > a && s < b) || (def.blueEdge ?? []).some((b) => b.zebra.some((z) => Math.abs(z - s) < 4 && z > track.from + 20))) continue;
      const k = Math.floor(s / 150); let b = ties.get(k); if (!b) ties.set(k, (b = [new BeamBatch(), new BeamBatch()]));
      b[0].add(at(s, -1.12, 0.02), at(s, 1.12, 0.02), 0.22, 0.12); for (const u of [-0.72, 0.72]) b[1].add(at(s, u, 0.13), at(s + 0.62, u, 0.13), 0.075, 0.13);
    }
    const wood = weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: '#6d6154' }), 1.2), iron = weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: '#7b5340' }), 0.8);
    for (const [a, b] of ties.values()) for (const m of [a.build(wood, false), b.build(iron, false)]) { m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); }
  }
  group.add(mesh.build(new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, color: '#aeb3b4' })), greenBars.build(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#1f7044' }), false), twigs.build(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: '#6d655b' })), stout.build(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, color: '#3d352c' })), wire.build(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: '#3a3d3e' }), false));
  return group;
}
