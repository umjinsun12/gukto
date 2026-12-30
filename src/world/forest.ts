import * as THREE from 'three';
import { rng, seeded, smoothstep } from '../core/math';
import { Cells } from '../core/cells';
import type { Pace } from '../core/pace';
import type { RouteHit } from '../core/route';
import { COVER, type TerrainField } from '../core/terrain-field';
import { AIR_GLSL, AIR_HAZE, AMBIENT_GLSL, SUN_COLOR, SUN_DIR, SUN_POWER } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { KIT_TREES } from '../core/tree-height';
import { buildCanopy, MIST_GLSL } from './canopy';
import { isSlim } from './slim-trees';
import { type Impostors, SPECIES, treeFade, treeMaterial, VIEWS, type Species, type TreeModel } from './tree-models';
import { DEEP, deepen, shadeOf } from './namhangang-leaves';

interface Spot { x: number; y: number; z: number; s: number; yaw: number; k: number; r: number; g: number; b: number; /** 가까워도 입체로 바꾸지 않고 그림으로만 그린다 */ flat?: boolean; /** 앞줄에 가려진 줄의 나무(types.ts 의 behind) */ behind?: 'far' | 'always'; /** 가까워도 가장 자세한 모형 대신 중간 모형을 쓴다 */ mid?: boolean }
const K = Object.fromEntries(SPECIES.map((s, i) => [s, i])) as Record<Species, number>;
/** 수종은 가까운 축령산·서리산 식물상 논문을 참고했고(참나무류, 소나무, 잣나무, 낙엽송), 섞는 비율은 어림값이다 */
const MIX: Record<'leaf' | 'pine' | 'edge' | 'rim' | 'shore', [Species, number][]> = {
  leaf: [['oakA', 0.3], ['oakB', 0.26], ['oakC', 0.2], ['green', 0.05], ['zelkova', 0.05], ['redpine', 0.08], ['larch', 0.06]],
  pine: [['nutpineA', 0.34], ['nutpineB', 0.2], ['redpine', 0.3], ['larch', 0.06], ['oakB', 0.1]],
  edge: [['zelkova', 0.3], ['cherry', 0.36], ['oakC', 0.14], ['green', 0.2]],
  // 숲 가장자리: 빛을 받아 아래까지 가지가 달린 나무
  rim: [['green', 0.2], ['zelkova', 0.22], ['cherry', 0.24], ['oakC', 0.26], ['nutpineA', 0.08]],
  shore: [['willow', 0.72], ['green', 0.12], ['oakC', 0.16]],
};
const pickOf = (m: [Species, number][], v: number) => { for (const [s, p] of m) { v -= p; if (v <= 0) return K[s]; } return K[m[0][0]]; };
const SHRUB = K.shrub, GRID = 60;

const planted_ = new WeakMap<TerrainField, (x: number, z: number) => number | undefined>();
/** 구간 자료의 treeCells: 그 자리에 적어 둔 나무 키(m). 없으면 undefined */
export function plankCells(field: TerrainField) {
  const old = planted_.get(field); if (old) return old;
  const gd = field.data.vector.grid, x1 = gd.x0 + (gd.w - 1) * gd.cell, set = new Map<number, number>(), cell = (x: number, z: number) => Math.floor(x / 5) * 65536 + Math.floor(z / 5);
  for (const [h, x, ...p] of field.data.def.treeCells ?? []) if (x > gd.x0 - 5 && x < x1) for (let i = 0; i < p.length; i += 2) for (let z = p[i]; z <= p[i + 1]; z += 5) set.set(cell(x + 1, z + 1), h);
  const at = (x: number, z: number) => (set.size ? set.get(cell(x, z)) : undefined); planted_.set(field, at); return at;
}

export async function buildForest(pace: Pace, imp: Impostors, field: TerrainField, blocked: (x: number, z: number) => boolean, t: Tier, wind: { value: number }, models: TreeModel[], tex: { leaves: THREE.Texture; bark: THREE.Texture; pinebark: THREE.Texture }, bare: (h: RouteHit) => number = () => 0, /** 다 심은 뒤 솎아 낼 자리(난수 순서를 바꾸지 않는다) */ veto?: (x: number, z: number) => boolean) {
  const def = field.data.def, summer = def.season === 'summer', lone = (s: number, d = 0) => !!def.noLone?.some(([a, b, far]) => s > a && s < b && d < (far ?? 45)), reach = Math.max(0, ...(def.noLone ?? []).map((q) => q[2] ?? 0));
  const open = (x: number, z: number, d: number) => { if (!def.noForest?.length || d > 200) return false; const h = route.nearest(x, z, 160); return !!h && def.noForest.some(([a, b, p, q]) => h.s > a && h.s < b && h.lateral > p && h.lateral < q); };
  const group = new THREE.Group(), route = field.route, r = seeded(20240), long = !!field.data.part && !field.data.part.keep, s0 = long ? field.data.part!.from : 0, spots: Spot[] = [];
  const gb = field.data.vector.grid, bare0 = (field.data.def.noWoods ?? []).filter((q) => q[1] > gb.x0 && q[0] < gb.x0 + gb.w * gb.cell && q[3] > gb.z0 && q[2] < gb.z0 + gb.h * gb.cell);
  const bareBox = def.noWood ?? [], bareIn = (x: number, z: number) => { if (!bareBox.length || distAt(x, z) > 200) return false; const h = route.nearest(x, z, 170); return !!h && bareBox.some(([a, b, l, m]) => h.s > a && h.s < b && h.lateral > l && h.lateral < m); };
  // 산의 자리마다 묻는다. 네모는 160m 칸에 나누어 담고, 터는 먼 것을 먼저 거른다
  const bareAt = new Cells(bare0, (q) => q, 160), boxed = (x: number, z: number) => { for (const q of bareAt.at(x, z)) if (x > q[0] && x < q[1] && z > q[2] && z < q[3]) return true; return false; };
  const onPad = (x: number, z: number) => { for (const p of field.pads) { const u = x - p.x, v = z - p.z, k = p.r + 1.5; if (Math.abs(u) <= k && Math.abs(v) <= k && Math.hypot(u, v) < k) return true; } return false; };
  const clear = (x: number, z: number) => onPad(x, z) || boxed(x, z) || bareIn(x, z);
  const gd = field.data.vector.grid, gx1 = gd.x0 + (gd.w - 1) * gd.cell, gz1 = gd.z0 + (gd.h - 1) * gd.cell;

  // 노선까지의 거리표(40m 칸)
  const G = 40, gw = Math.ceil((gx1 - gd.x0) / G), gh = Math.ceil((gz1 - gd.z0) / G), dist = new Float32Array(gw * gh);
  const line: [number, number][] = []; for (let s = 0; s <= route.length; s += 60) { const p = route.at(s); line.push([p.x, p.z]); }
  for (let j = 0; j < gh; j++) { if (pace.due) await pace.rest(); for (let i = 0; i < gw; i++) { const x = gd.x0 + (i + 0.5) * G, z = gd.z0 + (j + 0.5) * G; let d = 1e9; for (const [a, b] of line) d = Math.min(d, (a - x) ** 2 + (b - z) ** 2); dist[j * gw + i] = Math.sqrt(d); } }
  const distAt = (x: number, z: number) => dist[Math.min(gh - 1, Math.max(0, Math.floor((z - gd.z0) / G))) * gw + Math.min(gw - 1, Math.max(0, Math.floor((x - gd.x0) / G)))];

  /** 한 줄의 x 자리(차례로 더한 값 그대로)와 거리표 칸. 거리로 거르는 일이 셀 수 없이 많아 줄마다 다시 셈하지 않는다 */
  const across = (x0: number, step: number) => { const xs: number[] = []; for (let x = x0; x < gx1 - 20; x += step) xs.push(x); return { xs, at: Int32Array.from(xs, (x) => Math.min(gw - 1, Math.max(0, Math.floor((x - gd.x0) / G)))) }; }, rowAt = (z: number) => Math.min(gh - 1, Math.max(0, Math.floor((z - gd.z0) / G))) * gw;

  // 위성 영상의 색을 수관 색에 옮긴다
  const photo = field.data.ground?.image; let shot: Uint8ClampedArray | null = null; const PW = 1060, PH = Math.round((PW * (gd.h - 1)) / (gd.w - 1));
  if (photo) { await pace.rest(); const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(photo, 0, 0, PW, PH); await pace.rest(); shot = g.getImageData(0, 0, PW, PH).data; await pace.rest(); }
  const c = new THREE.Color();
  let row = false; // 자리와 수종을 적은 나무에는 노란 잎을 섞지 않는다
  const tone = (x: number, z: number, k: number): [number, number, number] => {
    const j0 = 0.78 + r() * 0.44, h = (r() - 0.5) * 0.16; let R = j0 * (1 + h), Gn = j0, B = j0 * (1 - h);
    if (shot) {
      const i = Math.min(PW - 1, Math.max(0, Math.floor(((x - gd.x0) / (gx1 - gd.x0)) * PW))), j = Math.min(PH - 1, Math.max(0, Math.floor(((z - gd.z0) / (gz1 - gd.z0)) * PH))), q = (j * PW + i) * 4;
      c.setRGB(shot[q] / 255, shot[q + 1] / 255, shot[q + 2] / 255, THREE.SRGBColorSpace);
      const l = (c.r + c.g + c.b) / 3 || 1, L = Math.min(1.35, Math.max(0.7, Math.pow(l / 0.075, 0.35)));
      R *= L * Math.min(1.1, Math.max(0.82, Math.pow(c.r / l / 1.12, k))); Gn *= L * Math.min(1.25, Math.max(0.75, Math.pow(c.g / l / 1.08, k))); B *= L * Math.min(1.25, Math.max(0.7, Math.pow(c.b / l / 0.8, k)));
    }
    // 위성 영상은 갈색이 도는 철이라 여름에는 붉은 기를 덜어 낸다
    if (summer) { const m = (R + Gn + B) / 3; R = m * 0.94 + (R - m) * 0.3; Gn = m * 1.02 + (Gn - m) * 0.3; B = m * 0.92; }
    // 10월: 몇 그루는 노랗다. 난수 순서를 건드리지 않도록 자리로 정한다
    if (def.turning && !row) { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, q = v - Math.floor(v); if (q < def.turning) { const w = 0.45 + (0.55 * q) / def.turning; R *= 1 + 1.15 * w; Gn *= 1 + 0.32 * w; B *= 1 - 0.3 * w; } }
    return [R, Gn, B];
  };
  const mark = (q: Spot, behind: Spot['behind'], hue?: [number, number, number]) => { q.behind = behind; if (hue) { q.r *= hue[0]; q.g *= hue[1]; q.b *= hue[2]; } };
  const woody = (x: number, z: number) => { const c = field.cover(x, z); return c === COVER.forest || c === COVER.pine; };
  // 위성에서 잰 나무 높이(2019년): 자료가 있는 곳은 나무의 자리·높이·빈 곳을 이 값으로 정한다
  const cp = field.data.vector.canopy, cd = field.data.canopy;
  // 높이 자료에 빠져 참고 자료에서 찾아 적은 물가 나무 칸(5m)
  const planks = plankCells(field);
  /** 참고 자료로 나무를 하나하나 확인한 물가 평지(lowWoods). 어림으로 흩는 나무와 떨기를 두지 않는다 */
  const plain = (x: number, z: number) => !!def.lowWoods && s0 < def.lowWoods[1] && distAt(x, z) < 300 && field.height(x, z) < field.water + def.lowWoods[0];
  const canopy = (x: number, z: number): { h: number; f: number } | null => {
    const own = planks(x, z); if (own) return { h: own, f: 1 };
    if (!cp || !cd) return null; const i = Math.floor((x - cp.x0) / cp.cell), j = Math.floor((z - cp.z0) / cp.cell);
    if (i < 0 || j < 0 || i >= cp.w || j >= cp.h) return null; const q = (j * cp.w + i) * 4; return { h: cd[q] / 8, f: cd[q + 1] / 255 };
  };
  /** 길에서 m 미터 넘게 떨어졌는가. 거리표(40m 칸)로 거르고 가까우면 정확히 잰다 */
  const beyond = (x: number, z: number, m: number) => distAt(x, z) > m + 30 || !route.nearest(x, z, m);
  const backs = def.backWoods ?? [], backwood = (x: number, z: number) => { if (!backs.length) return false; const h = route.nearest(x, z, 40); return !!h && backs.some(([a, b, m]) => h.s > a && h.s < b && h.d > m); };
  const put = (x: number, z: number, k: number, s: number, lit = 1) => { const [a, b, d] = tone(x, z, 0.4).map((v, i) => v * lit * (def.woodland?.tint[i] ?? 1)), y = field.plant(x, z) - 0.12; if (field.pass && !row) s = Math.max(0.05, Math.min(s, (field.pass.lid(x, z) - y) / models[k].h)); spots.push({ x, y, z, s, yaw: r() * 6.283, k, r: a, g: b, b: d }); };

  // 산 전체를 덮는 숲 표면. 적은 구간에서만 쓰고, 그 안의 먼 나무는 뺀다
  const pixel = (x: number, z: number): [number, number, number] | null => { if (!shot) return null; const q = (Math.min(PH - 1, Math.max(0, Math.floor(((z - gd.z0) / (gz1 - gd.z0)) * PH))) * PW + Math.min(PW - 1, Math.max(0, Math.floor(((x - gd.x0) / (gx1 - gd.x0)) * PW)))) * 4; c.setRGB(shot[q] / 255, shot[q + 1] / 255, shot[q + 2] / 255, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
  const top = def.canopy ? await buildCanopy(pace, field, t, { distAt, bare: def.lowWoods ? plain : undefined, tall: (x, z) => (planks(x, z) && distAt(x, z) < 300 ? { h: 0, f: 0 } : canopy(x, z)), photo: pixel, lush: /-0[6-9]-/.test(field.data.ground?.meta.date ?? ''), /* 볕 드는 비탈의 바닥이 9월 참고 자료보다 누렇게 떠서 짙은 초록으로 낮춘다 */ leaf: def.id === 'saejae' ? [0.6, 0.82, 0.62] : undefined, blocked: (x, z) => blocked(x, z) || clear(x, z), start: (s) => (backs.some(([a, b]) => s > a && s < b) ? 17 : undefined) }, def.canopy) : null;

  // 거리 띠마다 간격을 넓히고 나무를 키워 숲이 끊기지 않게 한다
  const soft = !!cp && (def.looseWoods ?? []).some(([a, b]) => b > (field.data.part?.from ?? 0) && a < (field.data.part?.from ?? 0) + route.length); // 높이 자료의 네모 칸이 숲 가장자리에 드러나지 않게 읽는 자리를 흩는다
  const bands = [[0, 170, 5.2, 1], [170, 520, 7.6, 1.12], [520, 1500, 11.5, 1.4], [1500, t.forestFar, 18, 2]] as const;
  for (const [d0, d1, st, grow] of bands) {
    const step = st * (d0 >= 170 ? t.forestStep : t.name === 'low' ? 1.2 : 1);
    // 긴 노선은 조각의 가장자리와 상관없는 격자에 맞춘다
    const lo = (v: number) => (long ? Math.ceil((v + 20) / step) * step : v + 20);
    const b = [bands.findIndex((q) => q[0] === d0), bands.length], from = top ? 0.3 : 0, col = across(lo(gd.x0), step); for (let z = lo(gd.z0); z < gz1 - 20; z += step) { pace.part((z - gd.z0) / (gz1 - gd.z0), from + (0.6 - from) * b[0] / b[1], from + (0.6 - from) * (b[0] + 1) / b[1]); if (pace.due) await pace.rest(); const J = rowAt(z); for (let i = 0; i < col.xs.length; i++) {
      const d = dist[J + col.at[i]]; if (d < d0 || d >= d1) continue; const x = col.xs[i];
      if (long) r.seed(Math.round(x / step), Math.round(z / step), d0 + 1);
      const px = x + r() * step, pz = z + r() * step, roll = r(), pick = r(), size = r(), cover = field.cover(px, pz);
      if (cover === COVER.water) continue;
      const wood = cover === COVER.forest || cover === COVER.pine, shore = field.shore(px, pz); if (shore < 2) continue;
      let cv = soft && d < 170 ? canopy(px + (r() - 0.5) * cp!.cell * 2, pz + (r() - 0.5) * cp!.cell * 2) : canopy(px, pz); if (top && cv && wood && cv.h < 3.5 && top.wooded(px, pz)) cv = null;
      // 덮개는 있는데 나무 높이 자료가 빈 급비탈: 나무를 남기기로 한 구간에서는 어린 나무와 떨기로 채운다
      const young = !!top && !cv && wood && top.keep(px, pz) > 0 && !!canopy(px, pz) && top.wooded(px, pz), tall = cv ? cv.h : 0;
      const own = planks(px, pz), p = own ? 1 : cv ? (tall < 3.5 || (def.soft && (tall < 5 || cv.f < 0.3)) ? 0 : cv.f * (d < 170 ? 0.82 : 0.96)) : wood ? 0.94 : d > 520 ? 0 : shore < 16 ? 0.12 : cover === COVER.park ? 0.05 : cover === COVER.urban ? 0.02 : cover === COVER.open ? 0.035 : 0.004;
      if (!own && d > 40 && !(cv && (wood || cv.h >= 3.5)) && plain(px, pz)) continue;
      // 입체로 그리는 거리의 나무를 덜 심는다(한 지점 300만 삼각형 아래). 나무를 그림으로만 남기는 덮개 구간은 그대로 둔다
      if (!own && roll > (d < 90 && !(d > 45 && top?.keep(px, pz)) ? p * (def.soft ? 0.5 : def.woodland?.near ?? 1) : p)) continue;
      if (d < 600 && (blocked(px, pz) || clear(px, pz) || open(px, pz, d))) continue;
      if (d < 60) { const h = route.nearest(px, pz, 40); if (h && h.d < (h.bridge ? 9 : 6.2)) continue; if (h && h.d < 9 && size > 0.4) continue; if (h && bare(h)) continue; if (h && h.d < 45 && lone(h.s, backs.some(([a, b]) => h.s > a && h.s < b) ? h.d : 0)) continue; }
      if (reach && d < reach + 30) { const h = route.nearest(px, pz, reach); if (h && lone(h.s, h.d)) continue; }
      const full = (x: number, z: number) => { const q = canopy(x, z); return q ? q.f > 0.45 && q.h > 4 : woody(x, z); };
      const rim = (wood || tall > 0) && d < 700 && !(full(px + 11, pz) && full(px - 11, pz) && full(px, pz + 11) && full(px, pz - 11));
      if (top && d > 24) { const v = top.cover(px, pz); if (top.track(px, pz) || v > 0.5 && (d > 600 || !rim || v > 0.95) && size > Math.max(d < 240 ? 0.24 : d < 600 ? 0.16 : 0, top.keep(px, pz) * smoothstep(1500, 500, d))) continue; }
      const kind = young && size < 0.4 ? SHRUB : rim ? pickOf(MIX.rim, pick) : shore < 16 && !wood ? pickOf(MIX.shore, pick) : wood ? pickOf(cover === COVER.pine ? MIX.pine : MIX.leaf, pick) : pickOf(MIX.edge, pick);
      // 높이 자료는 한 칸의 높은 쪽 값이라 나무마다 조금씩 낮춘다
      const scale = cv ? Math.min(1.7, Math.max(0.34, (tall * (0.8 + size * 0.28)) / models[kind].h)) * (1 + (grow - 1) * 0.4) : young ? (kind === SHRUB ? 1.5 + pick * 1.1 : 0.42 + size * 0.28) : (0.72 + size * 0.5) * grow * (d < 40 ? 0.9 : 1);
      put(px, pz, kind, scale, wood && !rim ? 1 : 1.18); if (top && top.keep(px, pz) && (beyond(px, pz, t.name === 'low' ? 24 : 36) || backwood(px, pz))) spots[spots.length - 1].flat = true;
      // 숲 가장자리와 홀로 선 나무 밑에는 덤불이 붙는다
      if (d > 34 && d < 700 && (rim || (!wood && pick < 0.7))) for (let q = 0; q < (rim ? 2 : 1); q++) { const a = r() * 6.283, o = 1 + r() * 2.6, sx = px + Math.cos(a) * o, sz = pz + Math.sin(a) * o; if (!blocked(sx, sz) && field.shore(sx, sz) > 1) put(sx, sz, r() < 0.7 ? SHRUB : K.shrubRed, (rim ? 1.15 : 0.8) + r() * 0.8, 1.1); }
    } }
  }
  // 나무를 남기는 덮개 구간의 숲 바닥: 면이 바위처럼 드러나지 않게 떨기를 촘촘히 얹는다. 멀수록 크고 성기다
  // backWoods 를 쓰는 노선(새재)은 떨기를 성기게 심고 그만큼 키운다. 다른 노선은 예전 간격
  if (top) for (const [d0, d1, st] of def.backWoods ? [[0, 110, 3.9], [110, 260, 6.3]] as const : [[0, 110, 3.1], [110, 260, 4.6]] as const) { const step = st * (t.name === 'low' ? 1.5 : 1), lo = (v: number) => Math.ceil((v + 20) / step) * step, col = across(lo(gd.x0), step); for (let z = lo(gd.z0); z < gz1 - 20; z += step) { pace.part((z - gd.z0) / (gz1 - gd.z0), d0 ? 0.67 : 0.6, d0 ? 0.72 : 0.67); if (pace.due) await pace.rest(); const J = rowAt(z); for (let i = 0; i < col.xs.length; i++) {
    const d = dist[J + col.at[i]]; if (d < d0 || d >= d1) continue; const x = col.xs[i]; if (!top.keep(x, z)) continue; if (long) r.seed(Math.round(x / step), Math.round(z / step), 17 + d0);
    const px = x + r() * step, pz = z + r() * step, size = r(), pick = r(); if (!(top.wooded(px, pz) || top.cover(px, pz) > 0.02) || field.shore(px, pz) < 2 || top.track(px, pz) || blocked(px, pz) || clear(px, pz)) continue;
    if (d < 60) { const h = route.nearest(px, pz, 40); if (h && (h.d < 12 || (bare(h) || lone(h.s, backs.some(([a, b]) => h.s > a && h.s < b) ? h.d : 0)) && top.cover(px, pz) < 0.05)) continue; }
    // 가파를수록 위아래로 벌어지므로 그만큼 키운다. 길에서 18m 넘게 떨어진 것은(휴대폰 단계는 모두) 늘 그림으로 그려 입체 모형이 늘지 않게 한다
    const g = Math.hypot(field.height(px + 2, pz) - field.height(px - 2, pz), field.height(px, pz + 2) - field.height(px, pz - 2)) / 4;
    put(px, pz, pick < 0.8 ? SHRUB : K.shrubRed, (0.9 + size * 0.7) * (st / 3.1) * Math.min(1.6, Math.sqrt(1 + g * g)), 0.95); const s = spots[spots.length - 1]; s.y += Math.max(0, top.rise(px, pz) - 0.6); s.flat = t.name === 'low' || beyond(px, pz, 18);
  } } }
  // 급비탈은 넓이가 바닥보다 몇 배 넓고, 숲 면의 앞 가장자리는 그 비탈에 벽처럼 선다. 적은 노선은 벽에도 떨기 그림을 얹어 어두운 맨 면이 보이지 않게 한다
  if (top && def.steepBrush) for (let z = Math.ceil((gd.z0 + 20) / 2.6) * 2.6, col = across(Math.ceil((gd.x0 + 20) / 2.6) * 2.6, 2.6); z < gz1 - 20; z += 2.6) { if (pace.due) await pace.rest(); const J = rowAt(z); for (let i = 0; i < col.xs.length; i++) {
    if (dist[J + col.at[i]] > 170) continue; const x = col.xs[i]; if (!top.keep(x, z)) continue; const gx = (field.height(x + 1.5, z) - field.height(x - 1.5, z)) / 3, gz = (field.height(x, z + 1.5) - field.height(x, z - 1.5)) / 3, g = Math.hypot(gx, gz); if (g < 0.75) continue;
    if (!(Math.max(top.cover(x, z), top.cover(x + 5, z), top.cover(x - 5, z), top.cover(x, z + 5), top.cover(x, z - 5)) > 0.02) || top.track(x, z) || field.shore(x, z) < 2 || !beyond(x, z, 18)) continue;
    { const h = route.nearest(x, z, 220); if (!h) continue; const q = route.at(h.s); if ((q.x - x) * gx + (q.z - z) * gz > 0) continue; } // 길을 등진 비탈은 보이지 않는다
    r.seed(Math.round(x / 2.6), Math.round(z / 2.6), 29); for (let n = Math.min(6, Math.round(g * 1.5)); n > 0; n--) { const qx = x + (r() - 0.5) * 2.6, qz = z + (r() - 0.5) * 2.6; put(qx, qz, r() < 0.8 ? SHRUB : K.shrubRed, 1.4 + r() * 0.9, 1); const w = spots[spots.length - 1]; w.y += Math.max(0, top.rise(qx, qz) - 0.6); w.flat = true;
      // 7.5m 칸으로 짠 숲 면은 벽에서 몇 m 앞으로 나온다. 그 앞에 서도록 비탈 아래쪽으로 내민다
      if (g > 1.1) { const e = 1.5 + r() * Math.min(9, 3 * g); w.x -= (gx / g) * e; w.z -= (gz / g) * e; } }
  } }
  // 급비탈에서는 나무 높이보다 숲 면이 앞으로 나와 나무 그림이 면 속에 묻힌다. 적은 범위에서는 나무 머리가 면 위로 나오게 올린다
  if (top && def.liftWoods) for (const w of spots) { if (pace.due) await pace.rest(); if (!w.flat || w.k >= SHRUB || top.cover(w.x, w.z) < 0.02) continue; const h = route.nearest(w.x, w.z, 700); if (!h || !def.liftWoods.some(([a, b]) => h.s + s0 > a && h.s + s0 < b)) continue; w.y += Math.max(0, top.rise(w.x, w.z) - models[w.k].h * w.s * 0.45); }
  // 빈 비탈과 물가의 억새·덤불: 풀을 그리는 거리 밖이 민둥해 보이지 않게 한다
  const scrub = t.name === 'low' ? 11 : 7.5;
  const lo = (v: number) => (long ? Math.ceil((v + 20) / scrub) * scrub : v + 20);
  const col = across(lo(gd.x0), scrub); for (let z = lo(gd.z0); z < gz1 - 20; z += scrub) { pace.part((z - gd.z0) / (gz1 - gd.z0), 0.72, 0.84); if (pace.due) await pace.rest(); const J = rowAt(z); for (let i = 0; i < col.xs.length; i++) {
    const d = dist[J + col.at[i]]; if (d > 460) continue; const x = col.xs[i];
    if (long) r.seed(Math.round(x / scrub), Math.round(z / scrub), 7);
    const px = x + r() * scrub, pz = z + r() * scrub, roll = r(), size = r(), c0 = field.cover(px, pz), cv = canopy(px, pz); if (c0 === COVER.water || c0 === COVER.farm || (cv ? cv.h >= 3.5 && cv.f > 0.3 : woody(px, pz))) continue;
    const shore = field.shore(px, pz), n = Math.sin(px * 0.031 + Math.sin(pz * 0.047) * 1.6) * Math.cos(pz * 0.027 + 1.3); if (shore < 1.5) continue;
    if (d > 40 && !(cv && cv.h > 1.8) && plain(px, pz)) continue;
    if (def.soft && d > 60 && !(cv && cv.h > 1.8)) continue; // 새 남한강 구간: 자료에 없는 들판의 덤불은 심지 않는다
    if (roll > (shore < 14 ? 0.62 : c0 === COVER.urban ? 0.07 : cv && cv.h > 1.2 ? 0.5 : (0.1 + 0.34 * Math.max(0, n)) * (d > 150 ? 0.3 : 1))) continue;
    if (blocked(px, pz) || clear(px, pz) || open(px, pz, d)) continue; const h = d < 80 ? route.nearest(px, pz, 60) : null; if (h && h.d < 12) continue;
    if (def.noScrub && d > 40) { const q = h ?? route.nearest(px, pz, 460); if (q && def.noScrub.some(([a, b, both]) => q.s > a && q.s < b && (both ? shore >= 14 : q.lateral < 0))) continue; }
    put(px, pz, SHRUB, 0.4 + size * 0.6, 1.5);
  } }
  // 숲 가장자리와 길가의 덤불
  for (let s = 0; s < route.length; s += 1.9 / (t.name === 'low' ? 0.5 : 1)) for (const side of [-1, 1]) {
    if (long) { if (side < 0 && pace.due) await pace.rest(); r.seed(Math.round((s + s0) * 10), side, 11); }
    const roll = r(), lat = 5 + Math.pow(r(), 1.3) * 26, size = r(), which = r(); const q = route.offset(s, side * lat);
    if (route.isBridge(s) || lone(s) || blocked(q.x, q.z) || clear(q.x, q.z) || bare({ ...q, s, d: lat, lateral: side * lat, bridge: false })) continue;
    const cover = field.cover(q.x, q.z), shore = field.shore(q.x, q.z), wood = cover === COVER.forest || cover === COVER.pine;
    if (cover === COVER.water || shore < 2 || roll > (wood ? 0.62 : shore < 20 ? 0.26 : 0.17)) continue;
    put(q.x, q.z, which < 0.62 ? SHRUB : K.shrubRed, 0.55 + size * 0.75);
  }
  // 길 옆 비탈 숲(wildwood)은 models 가 심는다. 그 자리에 겹치거나 바로 뒤(8m)에 가리는 나무는 뺀다
  const wilds = (def.wayside ?? []).filter((w) => w.kind === 'green' && w.leaf === 'wildwood') as { from: number; to: number; lat: [number, number] }[];
  if (wilds.length) { let n = 0; for (let i = 0; i < spots.length; i++) { if (pace.due) await pace.rest(); const s = spots[i], q = distAt(s.x, s.z) < 60 ? route.nearest(s.x, s.z, 60) : null; if (!q || !wilds.some((w) => q.s > w.from && q.s < w.to && q.lateral > w.lat[0] - (w.lat[0] < 0 ? 8 : 1) && q.lateral < w.lat[1] + (w.lat[1] > 0 ? 8 : 1))) spots[n++] = s; } spots.length = n; }
  // 자리를 확인한 가로수(sections 의 wayside)
  const rows = (def.wayside ?? []).filter((w) => w.kind === 'trees'), planted = (s: number, side: number) => rows.some((w) => s > w.from - 8 && s < w.to + 8 && Math.sign(w.lat) === side);
  row = true; for (const w of rows) if (w.species !== 'sapling' && !KIT_TREES.has(w.species) && !isSlim(w.species)) for (let s = w.from; s < w.to; s += w.gap) { if (pace.due) await pace.rest(); r.seed(Math.round((s + s0) * 10), Math.round(w.lat * 10), 31); const q = route.offset(s + (r() - 0.5) * 0.5, w.lat + (r() - 0.5) * 0.3); if (!route.isBridge(s) || (Math.abs(w.lat) > 8 && field.shore(q.x, q.z) > 1)) put(q.x, q.z, K[w.species as Species], w.size * (0.86 + r() * 0.28), 1.15 * (w.tint?.[1] ?? 1)), mark(spots[spots.length - 1], w.behind, w.hue); }
  row = false;
  // 이화령의 벽 뒤와 터널 위
  row = true; for (const w of field.pass?.woods() ?? []) { const k = w.kind === 'shrub' ? SHRUB : w.kind === 'pine' ? K.redpine : w.kind === 'fir' ? K.nutpineA : pickOf(MIX.rim, r()); put(w.x, w.z, k, w.kind === 'shrub' ? w.h : w.h / models[k].h, w.lit); if (w.kind === 'tree' || w.kind === 'shrub') spots[spots.length - 1].mid = true; if (w.kind === 'shrub' || beyond(w.x, w.z, t.name === 'low' ? 9 : 14)) spots[spots.length - 1].flat = true; }
  row = false;
  // 길가 나무: 낱그루 위치 자료가 없어 근사로 드문드문 둔다
  await pace.rest();
  for (let s = long ? Math.ceil((30 + s0) / 17) * 17 - s0 : 30; s < route.length - 10; s += 17) {
    if (pace.due) await pace.rest();
    if (long) r.seed(s + s0, 13);
    if (route.isBridge(s) || route.isBridge(s - 9) || route.isBridge(s + 9) || lone(s)) continue;
    const phase = Math.sin((s + s0) * 0.0031) + Math.sin((s + s0) * 0.0123 + 2);
    for (const side of [-1, 1]) { const skip = r(), jx = r(), a = r(); if (phase * side < 0.35 || skip < 0.3) continue; const q = route.offset(s + jx * 6, side * (5.2 + a * 1.6)); if (blocked(q.x, q.z) || clear(q.x, q.z) || planted(s + jx * 6, side)) continue; const cv = canopy(q.x, q.z), k = phase * side > 1.1 ? K.zelkova : K.cherry, v = r(); if (cv && (cv.h < 4 || cv.f < 0.2)) continue; put(q.x, q.z, k, cv ? Math.min(1.5, (cv.h * (0.8 + v * 0.25)) / models[k].h) : 0.74 + v * 0.3); }
  }

  // 옛 역 앞 화단의 둥근 나무(2026년 사진. 수종은 어림)
  for (const l of field.data.def.landmarks) if (l.kind === 'old-station') {
    for (let d = -14; d < 13; d += 1.05) { const q = route.offset(l.s! + d, l.lateral! + 8 + r() * 1.1); put(q.x, q.z, SHRUB, 0.36 + r() * 0.2, 1.2); }
  }

  if (veto) { let n = 0; for (let i = 0; i < spots.length; i++) { if (pace.due) await pace.rest(); const s = spots[i]; if (!veto(s.x, s.z)) spots[n++] = s; } spots.length = n; }

  // 숲이 아닌 먼 비탈의 떨기: 길에서 보이는 꼭대기와 그 뒤 나무 사이를 이어진 띠로 메우고, 아래로는 드물게 흩는다. 그림으로만 그린다
  for (const [from, to, lat0, lat1, share, full] of def.brush ?? []) {
    const ST = 2, side = Math.sign(lat1), a = Math.abs(lat0), b = Math.abs(lat1), first = Math.max(0, Math.ceil((from - s0) / ST) * ST), end = Math.min(route.length, to - s0), crest: number[] = [], wood: number[] = [];
    for (let s = first; s < end; s += ST) {
      if (pace.due) await pace.rest();
      const eye = route.at(s).y + 1.6; let best = -1, top = b, tree = b; for (let l = a; l <= b; l += 4) { const q = route.offset(s, side * l), c = canopy(q.x, q.z), k = (field.height(q.x, q.z) - eye) / l; if (k > best) { best = k; top = l; } if (c && c.h >= 3.5 && c.f > 0.3) { tree = l; break; } }
      crest.push(top); wood.push(tree);
    }
    const even = (v: number[], i: number) => { let t = 0, n = 0; for (let k = Math.max(0, i - 8); k <= Math.min(v.length - 1, i + 8); k++) { t += v[k]; n++; } return t / n; };
    for (let i = 0; i < crest.length; i++) { if (pace.due) await pace.rest(); const s = first + i * ST, c = even(crest, i), w = full ? b : Math.min(b, Math.max(c + 6, even(wood, i) + 4)), g = s + s0, wide = 11 + 4 * Math.sin(g * 0.031) + 3 * Math.sin(g * 0.083 + 1); for (let l = a; l < w; l += ST) {
      r.seed(Math.round(g / ST), Math.round(l / ST), 23); const q = route.offset(s + r() * ST, side * (l + r() * ST)), roll = r(), size = r(), down = c - wide - l;
      // 띠 아래로는 멀어질수록 드물게
      const p = full || down <= 0 ? 1 : 0.45 * smoothstep(9, 0, down) + 0.05 * smoothstep(30, 0, down);
      if (roll > share * p || field.shore(q.x, q.z) < 2 || blocked(q.x, q.z) || clear(q.x, q.z)) continue;
      put(q.x, q.z, SHRUB, down <= 0 ? 0.48 + size * 0.36 : 0.24 + size * 0.2, 2.2 + size * 0.7); spots[spots.length - 1].flat = true;
    } }
    if (full) continue;
    // 능선의 나무는 해를 등진 면이라 검게 보인다. 참고 자료만큼 밝힌다
    for (const q of spots) { if (q.flat || distAt(q.x, q.z) < a - 30 || distAt(q.x, q.z) > b + 120) continue; const h = route.nearest(q.x, q.z, b + 90); if (h && h.lateral * side > a && h.s > from - s0 && h.s < to - s0) { q.r *= 1.7; q.g *= 1.7; q.b *= 1.6; } }
  }
  const deep = shadeOf(def); if (deep) for (const s of spots) { const [a, b, c] = deepen(deep(s.x, s.z), DEEP.forest); s.r *= a; s.g *= b; s.b *= c; }
  // 앞줄에 가리는 숲은 적은 구간에서만 가까워도 그림으로 그린다
  if (def.flatWoods) for (const q of spots) { if (q.flat || distAt(q.x, q.z) > 110) continue; const h = route.nearest(q.x, q.z, 90); if (h && def.flatWoods.some(([a, b, l0, l1]) => h.s + s0 > a && h.s + s0 < b && h.lateral > l0 && h.lateral < l1)) q.flat = true; }
  if (field.pass) for (const q of spots) { const d = field.pass.behind(q.x, q.z); if (d > 3) q.mid = true; if (d > 14) q.flat = true; }
  // --- 가까운 나무: 입체 모형. 움직일 때마다 둘레의 나무만 추려 채운다 ---
  const cells = new Map<number, Spot[]>(), key = (i: number, j: number) => i * 4096 + j;
  for (const s of spots) { if (s.flat) continue; const k = key(Math.floor((s.x - gd.x0) / GRID), Math.floor((s.z - gd.z0) / GRID)), a = cells.get(k); if (a) a.push(s); else cells.set(k, [s]); }
  const barks = [tex.bark, tex.pinebark], leafMat = treeMaterial(tex.leaves, true, wind, summer), barkMat = barks.map((b) => treeMaterial(b, false, wind));
  // 떨기는 카메라 코앞에서도 그대로 둔다
  const low = [SHRUB, K.shrubRed] as number[], lowLeaf = treeMaterial(tex.leaves, true, wind, summer, false), lowBark = barks.map((b) => treeMaterial(b, false, wind, false, false));
  treeFade.uFade.value.set(t.treeMid - 14, t.treeMid);
  const cap = [70, 420, 420], hidden = new Set(spots.filter((s) => s.behind).map((s) => s.k)); // 셋째 칸은 앞줄에 가려진 나무: 성긴 모형, 그림자 없음
  const nearWhole = () => models.map((m, k) => (hidden.has(k) ? [...m.lods, m.lods[1]] : m.lods).map((l, lod) => { const mk = (g: THREE.BufferGeometry, mat: THREE.Material) => { const im = new THREE.InstancedMesh(g, mat, cap[lod]); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap[lod] * 3), 3); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; group.add(im); return im; }; return [mk(l.wood, (low.includes(k) ? lowBark : barkMat)[m.bark]), mk(l.leaf, low.includes(k) ? lowLeaf : leafMat)]; }));
  const stock = (g: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const im = new THREE.InstancedMesh(g, mat, n); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; group.add(im); return im; };
  // 단계 0 가까이, 1 중간, 2 멀리(잎 판을 반으로 줄이고 그만큼 키운다)
  const build = (m: TreeModel, k: number, forms: [THREE.BufferGeometry, THREE.BufferGeometry][]) => forms.map(([w, l], lod) => [stock(w, (low.includes(k) ? lowBark : barkMat)[m.bark], cap[lod]), stock(l, low.includes(k) ? lowLeaf : leafMat, cap[lod])]);
  const nearSplit = () => models.map((m, k) => { const [a, b] = m.lods; return build(m, k, [[a.wood, a.leaf], [b.wood, b.leaf], [b.wood, fewCards(b.leaf, 2)]]); });
  // 그림자는 화면의 가까운 쪽과 먼 쪽 두 장으로 나뉜다(SunLight). 장마다 그 안에 그림자가 드는 나무만 따로 담는다. 화면에는 그리지 않는다
  // 그림자용: 가까운 나무는 굽은 잎 판을 평평하게(4→2 삼각형), 멀리 드는 그림자는 잎 판을 줄여 그만큼 키우고 잔가지를 뺀다
  const eyes: THREE.Camera[] = [];
  // 남한강 밖에서는 그림자도 화면과 같은 모형으로 드리운다(모습 그대로, 장마다 드는 나무만 추린다)
  await pace.rest(); const casts = [0, 1].map((k) => models.map((m, i) => { const [a, b] = m.lods; if (!def.thrifty) return build(m, i, k && def.flatShade ? [[a.wood, flatCards(a.leaf)], [b.wood, flatCards(b.leaf)]] : [[a.wood, a.leaf], [b.wood, b.leaf]]); return build(m, i, k ? [[bigParts(b.wood, 0.25), fewCards(b.leaf, 6)]] : [[a.wood, flatCards(a.leaf)], [bigParts(b.wood, 0.6), fewCards(b.leaf, 2)], [bigParts(b.wood, 0.3), fewCards(b.leaf, 4)]]); }));
  casts.forEach((set, k) => set.flat(2).forEach((im) => {
    let all = 0; im.castShadow = true;
    im.onBeforeRender = () => { all = im.count; im.count = 0; }; im.onAfterRender = () => { im.count = all; };
    im.onBeforeShadow = (_r, _o, _c, eye) => { if (!eyes.includes(eye)) eyes.push(eye); all = im.count; if (eyes.indexOf(eye) !== k) im.count = 0; }; im.onAfterShadow = () => { im.count = all; };
  }));
  await pace.rest(); const near = def.thrifty ? nearSplit() : nearWhole();
  // 줄기에는 계절색을 곱하지 않는다
  const last = new THREE.Vector2(1e9, 1e9), seen = new THREE.Vector2(1e9, 1e9), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); let farMul = 1;
  let aimed = 9, spanned = 0;
  // 해가 드는 쪽으로 높이 1m 마다 그림자가 뻗는 거리
  const sunX = -SUN_DIR.x / SUN_DIR.y, sunZ = -SUN_DIR.z / SUN_DIR.y, SPLIT = (t.shadowFar + Math.sqrt(0.1 * t.shadowFar)) / 2 / 2 + 3; let dim = false;
  const refill = (x: number, z: number, aim: number, half: number, span: number, ex: number, ey: number, ez: number, sight?: (x: number, z: number) => boolean) => {
    last.set(x, z); seen.set(ex, ez); aimed = aim; dim = !!sight; spanned = span; const zero = () => near.map(() => [0, 0, 0]), n = zero(), nc = [zero(), zero()], R = t.treeMid * farMul + 8, hiR = t.treeNear * farMul * (deep && deep(x, z) > 0 ? 0.55 : 1), i0 = Math.floor((x - R - gd.x0) / GRID), i1 = Math.floor((x + R - gd.x0) / GRID), j0 = Math.floor((z - R - gd.z0) / GRID), j1 = Math.floor((z + R - gd.z0) / GRID);
    // 새 남한강 구간에서는 20m 안의 나무만 그림자를 드리운다. 다른 구간은 모두 드리운다
    const cast = deep && deep(x, z) > 0 ? 20 : 1e9, ax = Math.sin(aim), az = Math.cos(aim), wide = Math.min(Math.PI, span + 0.09), down = span > half + 0.25, ws = Math.sin(wide), wc = Math.cos(wide);
    /** span 은 카메라를 숙였을 때까지 셈한 옆 폭. 카메라가 다시 채우기 전까지 움직이고 도는 만큼 넉넉히 잡아, 둘레 r 인 것이 화면 옆끝 안에 드는지. 앞뒤 거리 a 로는 어느 그림자 장인지 고른다 */
    const inView = (px: number, pz: number, r: number) => { const dx = px - ex, dz = pz - ez, a = dx * ax + dz * az, b = Math.abs(dx * az - dz * ax); return b * wc - a * ws < r && (a > 0 || wide > 1.5 || Math.hypot(dx, dz) < r); };
    const put = (set: THREE.InstancedMesh[][][], m: number[][], s: Spot, lod: number) => {
      const c = m[s.k][lod]; if (c >= cap[lod]) return; m[s.k][lod]++;
      const [w, l] = set[s.k][lod]; w.setMatrixAt(c, M); l.setMatrixAt(c, M);
      (l.instanceColor!.array as Float32Array).set([s.r, s.g, s.b], c * 3); (w.instanceColor!.array as Float32Array).fill(0.8, c * 3, c * 3 + 3);
    };
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of cells.get(key(i, j)) ?? []) {
      const d = Math.hypot(s.x - x, s.z - z); if (d > R || (sight && !sight(s.x, s.z))) continue;
      // 화면 밖의 먼 나무는 뺀다. 그림자가 들어올 수 있는 여유(20m)는 남긴다
      if (d > 42 && Math.abs(Math.atan2(Math.sin(Math.atan2(s.x - x, s.z - z) - aim), Math.cos(Math.atan2(s.x - x, s.z - z) - aim))) > half + 0.2 + 20 / d) continue;
      const lod = def.thrifty ? (d < hiR ? 0 : d < hiR * 1.8 ? 1 : 2) : s.behind && (d >= hiR || s.behind === 'always') ? 2 : d < hiR && !s.mid ? 0 : 1, tall = models[s.k].h * s.s, r = tall * 0.5 + 4;
      M.compose(P.set(s.x, s.y, s.z), Q.setFromAxisAngle(Y, s.yaw), S.setScalar(s.s));
      if (inView(s.x, s.z, r)) put(near, n, s, lod);
      if (d >= cast || (!def.thrifty && lod === 2)) continue;
      // 그림자가 지나는 자리를 4m 마다 짚어, 가까운 장과 먼 장 가운데 드는 곳에만 담는다
      const fall = Math.max(tall, s.y + tall - ey + 6), steps = Math.ceil((fall * Math.hypot(sunX, sunZ)) / 4); let a0 = false, a1 = false;
      for (let q = 0; q <= steps && !(a0 && a1); q++) { const px = s.x + (sunX * fall * q) / steps, pz = s.z + (sunZ * fall * q) / steps; if (!inView(px, pz, r)) continue; const a = (px - ex) * ax + (pz - ez) * az; if (down || a < SPLIT + r) a0 = true; if (down || a > SPLIT * 0.8 - 6 - r) a1 = true; }
      if (a0) put(casts[0], nc[0], s, !def.thrifty ? lod : d < 13 ? 0 : d < 36 ? 1 : 2); if (a1) put(casts[1], nc[1], s, def.thrifty ? 0 : lod);
    }
    const show = (set: THREE.InstancedMesh[][][], m: number[][]) => set.forEach((a, k) => a.forEach((b, lod) => b.forEach((im) => { im.count = m[k][lod]; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; })));
    show(near, n); casts.forEach((set, k) => show(set, nc[k]));
  };

  await pace.rest();
  // --- 먼 숲: 카메라를 향하는 그림 나무 ---
  const uNearCut = { value: 1 }, uWoodsLift = { value: typeof def.woodsLift === 'number' ? def.woodsLift : def.woodsLift?.[0][1] ?? 1 };
  const mat = new THREE.ShaderMaterial({
    alphaToCoverage: true, fog: false,
    uniforms: { uHaze: AIR_HAZE, uA: { value: imp.albedo }, uN: { value: imp.normal }, uSize: { value: imp.size.map((s) => new THREE.Vector2(s.w, s.h)) }, uFade: treeFade.uFade, uNearCut, uEven: { value: def.evenWoods ?? 0 }, uWoodsLift, uMist: { value: !!top && !def.soft }, uSun: { value: SUN_DIR }, uSunC: { value: new THREE.Color().copy(SUN_COLOR).multiplyScalar(SUN_POWER) } },
    vertexShader: /* glsl */ `
      attribute vec4 at; attribute vec4 tint; attribute vec2 lean; uniform float uEven, uWoodsLift; uniform sampler2D uA; uniform bool uMist; varying vec4 vLean; varying vec3 vMean; varying vec3 vLift; varying vec2 vGrey; uniform vec2 uSize[${imp.rows}]; uniform vec2 uFade; uniform float uNearCut;
      varying vec2 vU; varying vec3 vT; varying vec3 vRay; varying float vF; varying vec2 vRot; varying float vH; varying float vDist; varying float vDeep;
      void main(){
        int k = int(tint.w); float yaw = fract(tint.w) * 6.2831853; vec2 sz = uSize[k] * abs(at.w);
        vec2 to = cameraPosition.xz - at.xz; float d = length(to); to /= max(d, 0.001);
        // 멀어질수록 한 그루의 명암 대신 산비탈의 명암이 보이고, 나무갓은 옆으로 이어진다
        bool close = uWoodsLift > 1.0; float even = uEven * (close ? smoothstep(40.0, 240.0, d) : smoothstep(110.0, 850.0, d)); vLean = vec4(normalize(vec3(lean.x * 1.74, 1.0, lean.y * 1.74)), even); sz *= mix(vec2(1.0), vec2(1.22, 0.84), even);
        // 중간 거리부터 잎의 노란빛을 누르고, 멀수록 대기의 푸른빛에 묻히지 않게 풀빛을 조금 올린다. 그늘진 비탈도 참고 자료에서는 잎 색이 보인다
        vGrey = uEven * vec2(smoothstep(60.0, 240.0, d) * (close ? mix(0.3, 0.65, clamp((uWoodsLift - 1.0) / 1.2, 0.0, 1.0)) : 0.42), (uMist ? 0.25 : 1.0) * smoothstep(60.0, 180.0, d));
        vLift = mix(vec3(1.0), uMist ? vec3(1.1, 1.12, 1.0) : vec3(1.5, 1.52, 0.98), uEven * smoothstep(110.0, 520.0, d)) * mix(1.0, uWoodsLift, uEven * smoothstep(40.0, 140.0, d));
        vF = at.w < 0.0 ? 1.0 : mix(1.0, smoothstep(uFade.x - 9.0, uFade.x - 1.0, d), uNearCut);
        float a = atan(to.x, to.y) - yaw, v = mod(floor(a / 6.2831853 * ${VIEWS}.0 + 0.5) + ${VIEWS}.0, ${VIEWS}.0);
        vec2 right = vec2(to.y, -to.x);
        vec3 w = at.xyz + vec3(right.x, 0.0, right.y) * position.x * sz.x + vec3(0.0, position.y * sz.y, 0.0);
        vU = vec2((v + 0.5 + position.x * 0.492) / ${VIEWS}.0, (float(k) + mix(0.004, 0.996, position.y)) / ${imp.rows}.0);
        vMean = vec3(0.0); if (even > 0.01) { vec4 m = textureLod(uA, vec2((v + 0.5) / ${VIEWS}.0, (float(k) + 0.55) / ${imp.rows}.0), 6.0); vMean = m.rgb / max(m.a, 0.05); vMean *= vMean; } vT = tint.rgb; vRay = w - cameraPosition; vRot = vec2(cos(yaw), sin(yaw)); vH = position.y; vDist = d; vDeep = at.w < 0.0 && k >= ${SHRUB} ? 0.3 : 0.75;
        gl_Position = vF < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vLean; varying vec3 vMean; varying vec3 vLift; varying vec2 vGrey; uniform sampler2D uA, uN; uniform vec3 uSun, uSunC; uniform bool uMist; varying vec2 vU; varying vec3 vT; varying vec3 vRay; varying float vF; varying vec2 vRot; varying float vH; varying float vDist; varying float vDeep;
      ${AMBIENT_GLSL} uniform float uHaze; ${AIR_GLSL} ${MIST_GLSL}
      void main(){
        vec4 c = texture2D(uA, vU); float mip = max(0.0, log2(max(length(dFdx(vU)) * ${(imp.albedo.image as { width: number }).width}.0, 1.0)));
        float a = clamp((c.a * (1.0 + mip * 0.22) - 0.42) / max(fwidth(c.a), 0.1) + 0.5, 0.0, 1.0) * vF;
        if (a < 0.04) discard;
        vec3 alb = c.rgb / max(c.a, 0.05); alb *= alb; alb = mix(alb, vMean, vLean.w * 0.72); vec4 q = texture2D(uN, vU);
        vec3 n = normalize(q.xyz * 2.0 - 1.0); n = vec3(n.x * vRot.x + n.z * vRot.y, n.y, -n.x * vRot.y + n.z * vRot.x);
        // 숲 속은 옆 나무에 가려 아래로 갈수록 어둡다
        float ao = q.a * mix(1.0, smoothstep(-0.25, 0.8, vH), vDeep);
        ao = mix(ao, 0.52 + 0.34 * vH, vLean.w * 0.85); n = normalize(mix(n, vLean.xyz, vLean.w * 0.8));
        vec3 leaf = alb * vT; leaf = mix(leaf, dot(leaf, vec3(0.3, 0.6, 0.1)) * vec3(0.95, 1.08, 0.92), vGrey.x) * vLift;
        vec3 V = normalize(vRay); float nl = dot(n, uSun);
        vec3 light = uSunC * (max(nl, 0.0) * smoothstep(0.05, 0.75, ao) + (max(-nl, 0.0) * 0.3 + pow(max(dot(V, uSun), 0.0), 4.0) * 0.45) * ao) + skyIrradiance(n) * ao;
        light *= 1.0 + vGrey.y * (1.0 - smoothstep(-0.1, 0.5, nl));
        vec3 col = leaf * light * 0.31831;
        gl_FragColor = vec4(uMist ? mist(col, vRay) : aerial(col, vRay), a);
      }`,
  });
  const BIG = 520, big = new Map<string, Spot[]>();
  for (const s of spots) { if (s.k >= SHRUB && !s.mid && !distAt(s.x, s.z)) continue; const k = `${Math.floor(s.x / BIG)}|${Math.floor(s.z / BIG)}${def.brushFar && s.k >= SHRUB ? '|떨기' : ''}`, a = big.get(k); if (a) a.push(s); else big.set(k, [s]); }
  const quad = new THREE.PlaneGeometry(2, 1); quad.translate(0, 0.5, 0);
  const far = new THREE.Group();
  for (const list of big.values()) {
    if (pace.due) await pace.rest();
    const thin = def.woodsThin !== undefined && list[0].k < SHRUB; if (thin) { const q = rng(list.length); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } }
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    const at = new Float32Array(list.length * 4), ti = new Float32Array(list.length * 4), le = new Int8Array(list.length * 2), box = new THREE.Box3();
    if (def.thrifty) for (let i = list.length - 1, h = 7; i > 0; i--) { h = (h * 48271) % 2147483647; const j = h % (i + 1); [list[i], list[j]] = [list[j], list[i]]; } // 반만 그려도 고루 남도록 섞는다
    list.forEach((s, i) => { at.set([s.x, s.y - 0.1 * s.s, s.z, s.flat ? -s.s : s.s], i * 4); ti.set([s.r, s.g, s.b, s.k + Math.min(0.999, s.yaw / 6.2832)], i * 4); box.expandByPoint(P.set(s.x, s.y, s.z)); if (def.evenWoods) { const e = 18; le.set([(field.height(s.x - e, s.z) - field.height(s.x + e, s.z)) / (2 * e), (field.height(s.x, s.z - e) - field.height(s.x, s.z + e)) / (2 * e)].map((v) => Math.max(-127, Math.min(127, Math.round(v * 84)))), i * 2); } });
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('lean', new THREE.InstancedBufferAttribute(le, 2, true)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(ti, 4)); g.instanceCount = list.length;
    box.expandByScalar(16); box.max.y += 14; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(g, mat), all = list.length, mid = g.boundingSphere; mesh.matrixAutoUpdate = false;
    // 물에 비칠 때는 700m 밖의 숲을 반만 그린다
    if (def.thrifty) mesh.onBeforeRender = (_r, _s, eye) => { g.instanceCount = uNearCut.value === 0 && mid.center.distanceTo(eye.position) - mid.radius > 700 ? all >> 1 : all; }; mesh.layers.enable(1); if (!thin && (!def.brushFar || list[0].k < SHRUB)) { far.add(mesh); continue; }
    // 떨기는 멀면 한 점도 되지 않으므로 적은 거리보다 먼 묶음은 그리지 않는다
    const lod = new THREE.LOD(), c = g.boundingSphere.center; lod.position.copy(c); mesh.matrix.makeTranslation(-c.x, -c.y, -c.z); lod.addLevel(mesh, 0);
    // 먼 나무 그림은 숲 면 위에 겹쳐 서므로, 적은 거리보다 먼 묶음은 섞어 놓은 것의 앞쪽 절반만 그린다
    if (thin) { const h = new THREE.InstancedBufferGeometry(); h.index = g.index; for (const [k, v] of Object.entries(g.attributes)) h.setAttribute(k, v); h.instanceCount = Math.ceil(list.length / 2); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; const half = new THREE.Mesh(h, mat); half.matrixAutoUpdate = false; half.matrix.copy(mesh.matrix); half.layers.enable(1); lod.addLevel(half, g.boundingSphere.radius + def.woodsThin!); }
    else lod.addLevel(new THREE.Object3D(), g.boundingSphere.radius + def.brushFar!); lod.updateMatrixWorld(true); far.add(lod);
  }
  group.add(far); if (top) group.add(top.group);
  // 숲의 밝기를 자리마다 적은 구간: 지금 선 거리의 값으로 천천히 바뀐다
  const lifts = Array.isArray(def.woodsLift) ? def.woodsLift : null, lit = new THREE.Vector2(1e9, 1e9), relight = (x: number, z: number) => {
    if (!lifts || Math.hypot(x - lit.x, z - lit.y) < 4) return; lit.set(x, z); const h = route.nearest(x, z, 300); if (!h) return;
    const i = lifts.findIndex(([s]) => s >= h.s); if (i <= 0) { uWoodsLift.value = lifts[i ? lifts.length - 1 : 0][1]; return; } const [a, u] = lifts[i - 1], [b, v] = lifts[i]; uWoodsLift.value = u + (v - u) * ((h.s - a) / (b - a || 1));
  };

  return {
    group, count: spots.length, trim: top?.trim,
    /** 물에 비친 장면을 그릴 때는 가까운 나무도 그림으로 */
    reflecting(on: boolean) { uNearCut.value = on ? 0 : 1; },
    detail(k: number) { farMul = k; treeFade.uFade.value.set(t.treeMid * k - 14 * k, t.treeMid * k); last.set(1e9, 1e9); },
    /** sight 는 가려서 보일 수 없는 나무를 가린다(터널 안) */
    update(x: number, z: number, aim: number, half: number, span: number, eye: { x: number; y: number; z: number }, sight?: (x: number, z: number) => boolean) {
      relight(x, z);
      if (!!sight !== dim || Math.hypot(x - last.x, z - last.y) > (dim ? 1.5 : 3.5) || Math.hypot(eye.x - seen.x, eye.z - seen.y) > (dim ? 1.5 : 3.5) || Math.abs(Math.sin((aim - aimed) / 2)) > 0.04 || Math.abs(span - spanned) > 0.07) refill(x, z, aim, half, span, eye.x, eye.y, eye.z, sight);
    },
  };
}

/** 여섯 점, 네 삼각형인 굽은 잎 판을 네 귀퉁이만 이어 두 삼각형으로 */
function flatCards(g: THREE.BufferGeometry) {
  const I = g.index!.array, out: number[] = []; for (let i = 0; i < I.length; i += 12) { const a = I[i], c = I[i + 7], d = I[i + 2], f = I[i + 10]; out.push(a, c, d, c, f, d); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(out); return o;
}
/** 네 점짜리 잎 판을 n 장에 한 장만 남기고 넓이가 같도록 키운다 */
function fewCards(g: THREE.BufferGeometry, n: number) {
  const P = g.attributes.position, pos = new Float32Array(P.array as Float32Array), out: number[] = [], k = Math.sqrt(n);
  for (let c = 0; c * 4 < P.count; c += n) { const v = c * 4; for (let q = 0; q < 3; q++) { let m = 0; for (let i = 0; i < 4; i++) m += pos[(v + i) * 3 + q] / 4; for (let i = 0; i < 4; i++) pos[(v + i) * 3 + q] = m + (pos[(v + i) * 3 + q] - m) * k; } out.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const o = new THREE.BufferGeometry(); for (const a in g.attributes) o.setAttribute(a, a === 'position' ? new THREE.BufferAttribute(pos, 3) : g.attributes[a]); o.setIndex(out); return o;
}
/** 큰 삼각형부터 share 만큼만 남긴다(굵은 줄기와 가지) */
function bigParts(g: THREE.BufferGeometry, share: number) {
  const P = g.attributes.position, I = g.index!.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), size: [number, number][] = [], out: number[] = [];
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); size.push([b.cross(c).length(), i]); }
  size.sort((x, y) => y[0] - x[0]).slice(0, Math.ceil(size.length * share)).forEach(([, i]) => out.push(I[i], I[i + 1], I[i + 2]));
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(out); return o;
}
