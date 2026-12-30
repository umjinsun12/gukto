import * as THREE from 'three';
import { rng, seeded } from '../core/math';
import type { Pace } from '../core/pace';
import type { RouteHit } from '../core/route';
import { COVER, type TerrainField } from '../core/terrain-field';
import type { WaysideDef } from '../sections/types';
import { foliageLighting } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { ART, greensAtlas } from './leaf-art';
import { reach } from './canal-east';
import { keepOff } from './keep-off';
import { DEEP, deepen, extraLeaves, shadeOf } from './namhangang-leaves';

type Green = Extract<WaysideDef, { kind: 'green' }>;
const LEN = 30;
type Art = readonly [number, number];
/** 식물 그림, 밝기, 카드 크기(m), 1㎡에 두는 장수 */
/** 비탈과 들의 새 풀은 models.ts 가 그린다. 모형이 듣지 않는 곳에서는 이 모습으로 대신한다 */
const WILD = { art: [ART.weed, ART.weed, ART.reed], tone: 1.05, size: 0.95, per: 8 };
const LOOK: Record<Green['leaf'], { art: Art[]; tone: number; size: number; per: number }> = {
  vine: { art: [ART.kudzu, ART.kudzu2, ART.kudzu2], tone: 0.88, size: 0.62, per: 8 }, hedge: { art: [ART.shrub, ART.shrub, ART.kudzu2, ART.weed], tone: 0.95, size: 0.62, per: 7.5 }, dark: { art: [ART.shrub], tone: 0.72, size: 0.8, per: 6 },
  daisy: { art: [ART.daisy, ART.weed, ART.weed, ART.kudzu2], tone: 1, size: 0.6, per: 10 }, tall: { art: [ART.weed, ART.weed, ART.reed], tone: 1.05, size: 0.95, per: 8 }, flower: { art: [ART.bloom, ART.weed, ART.weed, ART.shrub], tone: 0.95, size: 0.62, per: 5 },
  // 물가에 드문드문 난 여린 풀
  sedge: { art: [ART.weed], tone: 1.3, size: 0.6, per: 7 },
  gold: { art: [ART.daisy, ART.daisy, ART.daisy, ART.weed, ART.shrub], tone: 1.05, size: 0.5, per: 19 },
  azalea: { art: [ART.shrub, ART.shrub, ART.sprig], tone: 0.8, size: 0.3, per: 34 },
  bush: { art: [ART.shrub, ART.shrub, ART.shrub, ART.sprig], tone: 0.8, size: 0.3, per: 34 },
  // 마른 갈색 풀과 덤불(지점 37~41의 비탈, 52의 겨울 들판)
  dry: { art: [ART.weed, ART.weed, ART.shrub, ART.reed], tone: 0.9, size: 0.72, per: 7 },
  // 야생화테라스 앞(지점 42)
  trim: { art: [ART.shrub], tone: 0.98, size: 0.3, per: 70 }, cane: { art: [ART.sprig, ART.sprig, ART.reed], tone: 1.05, size: 0.44, per: 90 }, spray: { art: [ART.sprig], tone: 1.05, size: 0.36, per: 9 },
  turf: WILD, lawn: WILD, weedy: WILD, briar: WILD, bank: WILD, thicket: WILD, fresh: WILD, creeper: WILD, 'creeper-thin': WILD, kudzu: WILD, mass: WILD, snarl: WILD, 'kudzu-even': WILD, 'kudzu-light': WILD, tangle: WILD, grove: WILD, wildwood: WILD, bluff: WILD, sward: WILD, saeVerge: WILD, brow: WILD, hay: WILD, fleabane: WILD, daisyrow: WILD, rank: WILD, cosmos: WILD, clipped: WILD, dense: WILD, verge: WILD, scrub: WILD, parched: WILD, heath: WILD, clover: WILD, slope: WILD, twig: WILD, bloom: WILD, meadow: WILD, layer: WILD, cattail: WILD, reed: WILD,
  // 반듯하게 다듬은 산울타리
  box: { art: [ART.shrub], tone: 0.66, size: 0.42, per: 17 },
};
/** 곧게 서는 그림은 눕히지 않는다 */
const UPRIGHT = new Set<Art>([ART.weed, ART.daisy, ART.bloom, ART.reed]);

type P3 = [number, number, number];
/** 줄기 서넛이 위로 벌어진 어린나무(노선 방향, 높이, 옆). 굵은 줄기 하나에서 갈라져 6~7m 까지 가늘게 자란다 */
export function sapling(s: number, size: number, leafy = 5) {
  const r = rng(Math.round(s * 10) + 7), wood: [P3, P3, number][] = [], leaf: P3[] = [], n = 3 + Math.floor(r() * 2), fork = 0.75 + r() * 0.5, a0 = r() * 6.283;
  wood.push([[0, -0.1, 0], [0, fork, 0], 0.095]);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * 6.283) / n + (r() - 0.5) * 0.7, o = 0.65 + r() * 0.75, H = (4.9 + r() * 1.7) * size, wob = r() * 6;
    const at = (t: number): P3 => [Math.cos(a) * o * Math.pow(t, 0.8) + Math.sin(t * 5 + wob) * 0.09, fork + (H - fork) * t, Math.sin(a) * o * Math.pow(t, 0.8) + Math.cos(t * 4 + wob) * 0.09];
    for (let k = 0; k < 6; k++) wood.push([at(k / 6), at((k + 1) / 6), 0.062 - k * 0.0088]);
    for (let k = 0; k < 8; k++) {
      const t = 0.34 + k * 0.085, p = at(t), b = a + (r() - 0.5) * 4.4, l = (0.55 + r() * 0.75) * (1.25 - t * 0.55), q: P3 = [p[0] + Math.cos(b) * l * 0.75, p[1] + l * 0.62, p[2] + Math.sin(b) * l * 0.75]; wood.push([p, q, 0.014]); for (let e = 0; e < 2; e++) { const m = 0.45 + e * 0.35, c = b + (e ? 0.9 : -0.9); wood.push([[p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m, p[2] + (q[2] - p[2]) * m], [p[0] + (q[0] - p[0]) * m + Math.cos(c) * 0.24, p[1] + (q[1] - p[1]) * m + 0.26, p[2] + (q[2] - p[2]) * m + Math.sin(c) * 0.24], 0.009]); }
      for (let e = 0; e < leafy; e++) { const u = 0.35 + r() * 0.75; leaf.push([p[0] + (q[0] - p[0]) * u + (r() - 0.5) * 0.22, p[1] + (q[1] - p[1]) * u + (r() - 0.5) * 0.18, p[2] + (q[2] - p[2]) * u + (r() - 0.5) * 0.22]); }
    }
  }
  return { wood, leaf };
}

/** 길섶을 덮은 칡·환삼덩굴과 덤불 울타리. 잎 카드를 둔덕 모양으로 쌓는다.
 *  자리와 높이는 참고 자료(2015년 7월)를 보고 어림했고, 참고 자료 사이 구간은 낮은 덤불을 추정해 두었다. */
export async function buildGreens(pace: Pace, field: TerrainField, blocked: (x: number, z: number) => boolean, bare: (h: RouteHit) => number, t: Tier, wind: { value: number }, /** 포장 위까지 덮는 풀(over)도 비울 자리 */ spread?: (x: number, z: number) => boolean) {
  const group = new THREE.Group(), route = reach(field.route), r = seeded(5150), s0 = field.data.part?.from ?? 0, summer = field.data.def.season === 'summer', list = (field.data.def.wayside ?? []).filter((w): w is Green => w.kind === 'green');
  // 참고 자료 사이의 빈 곳: 길섶에서 조금 떨어진 낮은 덤불
  const auto: Green[] = [];
  if (summer) for (const side of [-1, 1] as const) for (let s = 0; s < route.length; s += 10) {
    const n = Math.sin(s * 0.021 + side) * 0.5 + Math.sin(s * 0.057 + side * 2) * 0.5, q = route.offset(s, side * 6);
    if (n < -0.35 || field.data.def.noThicket?.some(([a, b]) => s + 10 > a && s < b) || route.isBridge(s) || route.isBridge(s + 10) || field.cover(q.x, q.z) === COVER.farm || list.some((w) => Math.sign(w.lat[0] + w.lat[1]) === side && s < w.to + 6 && s + 10 > w.from - 6)) continue;
    /* 찻길을 함께 쓰는 넓은 길에서는 포장 끝에서 잰다 */ const a = (field.data.def.onRoad ? side * route.edge(s)[side < 0 ? 0 : 1] + 1.5 : Math.max(2.5 + (side > 0 ? 1.5 : 0), 0.4 + Math.max(...[s, s + 5, s + 10].map((q) => side * route.edge(q)[side < 0 ? 0 : 1])))) + 0.5 * (1 - n); auto.push({ kind: 'green', from: s, to: s + 10, lat: side < 0 ? [-a - 4, -a] : [a, a + 4], h: 0.5 + 0.75 * Math.max(0, n), leaf: n > 0.35 ? 'hedge' : 'vine' });
  }
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let k = 0; k < 2; k++) { const c = Math.cos(k * 1.57), s = Math.sin(k * 1.57), b = pos.length / 3; for (const y of [-0.5, 0.5]) for (const x of [-0.5, 0.5]) { pos.push(x * c, y * 0.92, x * s + y * 0.38); uv.push(x + 0.5, y + 0.5); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const map = greensAtlas(t.name === 'high' ? 512 : 256, 6);
  const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.3, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 look; uniform float uWind; varying float vAo;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((look.x + mix(0.02, 0.98, uv.x)) * 0.25, 1.0 - (look.y + 1.0 - mix(0.02, 0.98, uv.y)) * 0.5); vAo = look.z;')
      // 멀수록 장수를 줄이는 대신 크게 그린다(update 의 grow 와 같은 식)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 at_ = instanceMatrix[3].xyz; transformed *= 1.0 + clamp((distance(at_.xz, cameraPosition.xz) - 9.0) / 42.0, 0.0, 1.7); transformed.xz += sin(uWind * 1.6 + at_.x * 0.6 + at_.z * 0.4 + position.y * 2.0) * 0.025;')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * normalize(vec3(0.0, 1.0, 0.0) + (mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0)) * 0.45);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;')
      .replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb /= max(diffuseColor.a, 0.12);${summer ? '' : ' diffuseColor.rgb *= vec3(1.25, 0.86, 0.7);'}`)
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.08) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.03) discard;');
    foliageLighting(sh, { ao: 'vAo', through: '0.6' });
  };
  interface Chunk { m: THREE.InstancedMesh; n: number; x: number; z: number }
  const chunks: Chunk[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const cells = new Map<string, number[][]>(), tidy = field.data.def.id === 'bukhangang';
  const clear = keepOff(field, undefined, field.data.def.id === 'namhangang' ? 0.2 : 0), shape = [geo];
  const all = [...list, ...auto]; for (const [i, w] of all.entries()) {
    pace.part(i / all.length, 0, 0.8); if (pace.due) await pace.rest(); r.seed(Math.round((s0 + w.from) * 10), Math.round(w.lat[0] * 10), 43); // 물건마다 자리로 씨를 정한다(models.ts 와 같다)
    const look = LOOK[w.leaf], W = w.lat[1] - w.lat[0], n = Math.round((w.to - w.from) * W * look.per * (0.8 + w.h * 0.35) * (t.name === 'low' ? 0.5 : 1)), near = w.lat[0] + w.lat[1] > 0 ? w.lat[0] : w.lat[1];
    // 땅 높이와 물가는 2m 칸으로 미리 재어 둔다
    const ns = Math.ceil((w.to - w.from) / 2) + 1, nl = Math.ceil(W) + 1, hs = new Float32Array(ns * nl), ok = new Uint8Array(ns * nl);
    if (!w.over) for (let i = 0; i < ns; i++) for (let j = 0; j < nl; j++) { const s = w.from + ((w.to - w.from) * i) / (ns - 1), l = w.lat[0] + (W * j) / (nl - 1), q = route.offset(s, l); hs[i * nl + j] = field.height(q.x, q.z); let good = !route.isBridge(s) && field.shore(q.x, q.z) >= 1; if (good && Math.abs(l) > 6) { const h = route.nearest(q.x, q.z, 12); if (h && route.beside(h) < 2) good = false; } ok[i * nl + j] = +good; }
    for (let i = 0; i < n; i++) {
      let s = w.from + r() * (w.to - w.from), l = w.lat[0] + r() * W; const a = r(), b = r(), c = r(), d = r(), hue = r(), out = Math.abs(l - near), back = out > 3;
      // 길에서 먼 쪽은 성글게 두고 크게 그린다
      if (back && r() > 0.5) continue;
      const rise = w.leaf === 'cane' ? 1 - Math.sqrt(1 - a) : a; if (w.leaf === 'cane') { const k = 1.02 - rise; s = (w.from + w.to) / 2 + (s - (w.from + w.to) / 2) * k; l = (w.lat[0] + w.lat[1]) / 2 + (l - (w.lat[0] + w.lat[1]) / 2) * k; }
      const fi = ((s - w.from) / (w.to - w.from)) * (ns - 1), fj = ((l - w.lat[0]) / W) * (nl - 1), gi = Math.min(ns - 2, Math.floor(fi)), gj = Math.min(nl - 2, Math.floor(fj)), u = fi - gi, v = fj - gj, k0 = gi * nl + gj;
      if (!w.over && !w.sure && !ok[Math.round(fi) * nl + Math.round(fj)]) continue;
      if (!w.over) l = route.hug(s, l, w.from, w.to);
      if (spread && !w.over && s + (field.data.part?.from ?? 0) < 28100) { /* 북한강: 잎이 포장 위로 눕지 않게 끝에서 0.35m 를 띄운다 */ const [e0, e1] = route.edge(s); if (l > 0.5 && l > e1 - 1.8) l = Math.max(l, e1 + 0.35 + 0.2 * b); else if (l < -0.5 && l < e0 + 1.8) l = Math.min(l, e0 - 0.35 - 0.2 * b); }
      const q = route.offset(s, l);
      if (w.over && spread?.(q.x, q.z)) continue;
      if (w.sure && field.data.def.hangang?.yards && Math.abs(l) > 4.2 && blocked(q.x, q.z)) continue;
      if (!w.over && !w.sure && ((Math.abs(l) > 4.2 && blocked(q.x, q.z)) || bare({ s, d: Math.abs(l), lateral: l, y: q.y, bridge: false }) > 0.5)) continue;
      const y0 = w.over ? q.y - 0.1 : (hs[k0] * (1 - v) + hs[k0 + 1] * v) * (1 - u) + (hs[k0 + nl] * (1 - v) + hs[k0 + nl + 1] * v) * u;
      // 길 쪽은 낮고 안으로 갈수록 높은 둔덕
      const art = look.art[Math.floor(c * look.art.length)], stand = UPRIGHT.has(art), lump = w.sure ? 0.3 + 0.95 * Math.pow(Math.abs(Math.sin(s * 0.83 + 1.3 * Math.sin(l * 0.7)) * Math.sin(l * 0.95 + 1.1 * Math.sin(s * 0.41))), 0.6) : 0.66 + 0.34 * Math.sin(s * 0.9 + l) * Math.sin(s * 0.37 + l * 1.7), top = w.h * (w.leaf === 'box' ? 0.96 : lump) * (w.over ? 1 : Math.min(1, (w.leaf === 'box' ? 0.85 : 0.35) + out / Math.max(0.8, w.h * 0.9))), up = w.leaf === 'daisy' || w.leaf === 'flower' || w.leaf === 'gold' ? 0.7 : Math.sqrt(a), size = look.size * (0.7 + b * 0.6) * Math.min(1, 0.6 + w.h * 0.5) * (back ? 1.35 : 1);
      const k = `${Math.floor(s / LEN)}|${l > 0}`, patch = 0.9 + 0.2 * Math.sin(s * 0.31 + l * 0.8), tone = look.tone * patch * (0.78 + d * 0.44) * (w.sure ? 0.34 + 0.46 * lump : 1), y = y0 + (w.leaf === 'cane' ? 0.1 + rise * w.h : w.leaf === 'spray' ? 1.1 + a * (w.h - 1.1) : w.leaf === 'trim' ? 0.08 + Math.sqrt(a) * (w.h - 0.16) * (0.9 + 0.1 * lump) : Math.max(size * 0.3, top * up - size * 0.12)), e = cells.get(k) ?? []; if (!e.length) cells.set(k, e);
      e.push([q.x, y, q.z, (b - 0.5) * (stand ? 0.25 : 1.5), c * 40, (d - 0.5) * (stand ? 0.4 : 2.4), size, art[0], art[1], 0.42 + 0.58 * Math.min(1, up * (0.5 + 0.5 * Math.min(1, out + 0.4))), ...(w.leaf === 'trim' || w.leaf === 'cane' || w.leaf === 'spray' ? (w.leaf === 'trim' ? [tone * (1.5 + hue * 0.95), tone * (1.24 - hue * 0.06), tone * 0.34] : [tone * (1.35 + hue * 0.5), tone * 1.12, tone * 0.36]) : w.leaf === 'azalea' && hue < 0.74 ? [tone * (2.5 + hue * 0.9), tone * (0.42 + hue * 0.16), tone * 0.62] : w.leaf === 'dry' ? [tone * (1.12 + hue * 0.3), tone * (0.66 + hue * 0.12), tone * (1 + hue * 0.3)] : w.leaf === 'gold' && art === ART.daisy ? [tone * 0.78, tone * 0.5, 0.004] : [tone * (0.92 + hue * 0.34), tone * 0.97, tone * (0.72 + hue * 0.3)])]);
    }
  }
  // 가는 어린나무의 성긴 잎. 줄기는 wayside 에서 세운다
  for (const w of field.data.def.wayside ?? []) if (w.kind === 'trees' && w.species === 'sapling') for (let s = w.from; s < w.to; s += w.gap) {
    r.seed(Math.round((s0 + s) * 10), Math.round(w.lat * 10), 47); const o = route.offset(s, w.lat), y0 = field.height(o.x, o.z); for (const [x, y, z] of sapling(s, w.size, w.leafy ?? 5).leaf) {
      const k = `${Math.floor(s / LEN)}|${w.lat > 0}`, e = cells.get(k) ?? [], v = 0.5 + r() * 0.35; if (!e.length) cells.set(k, e);
      e.push([o.x + o.tx * x - o.tz * z, y0 + y, o.z + o.tz * x + o.tx * z, (r() - 0.5) * 2.4, r() * 40, (r() - 0.5) * 2.8, 0.2 + r() * 0.14, ART.sprig[0], ART.sprig[1], 0.95, v, v, v]);
    }
  }
  for (const { s, o } of extraLeaves(field)) { const k = `${Math.floor(s / LEN)}|x`, e = cells.get(k) ?? []; if (!e.length) cells.set(k, e); e.push(o); }
  // 북한강: 넓어진 포장 안의 잎은 빼고, 가장자리에 걸친 잎은 카드 반폭만큼 바깥으로 물린다. 머리 위로 뻗은 잎은 그대로 둔다
  if (tidy) for (const [k, e] of cells) cells.set(k, e.filter((o) => { const h = field.route.nearest(o[0], o[2], 6); if (!h || o[1] > h.y + 2.6 || o[1] < h.y - 1) return true; const p = field.route.at(h.s), [L, R] = field.route.edge(h.s), side = h.lateral > (L + R) / 2 ? 1 : -1, rim = side > 0 ? h.lateral - R : L - h.lateral, need = o[6] * 0.62 - 0.08; if (rim < -0.05) return false; if (rim < need) { o[0] -= p.tz * side * (need - rim); o[2] += p.tx * side * (need - rim); } return true; }));
  const deep = shadeOf(field.data.def); if (deep) for (const e of cells.values()) for (const o of e) { const q = deepen(deep(o[0], o[2]), DEEP.greens); for (let i = 0; i < 3; i++) o[10 + i] *= q[i]; }
  for (const e of cells.values()) {
    if (pace.due) await pace.rest(); r.seed(e.length, 0, 53);
    for (let i = e.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [e[i], e[j]] = [e[j], e[i]]; } // 멀리서 앞쪽만 그려도 고르게 남도록 섞는다
    const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, e.length), look = new Float32Array(e.length * 3); let x = 0, z = 0;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(e.length * 3), 3);
    e.forEach((o, i) => { M.compose(P.set(o[0], o[1], o[2]), Q.setFromEuler(E.set(o[3], o[4], o[5])), S.setScalar(o[6])); clear?.(shape, M.elements, 0, 0, 0, undefined, field.data.def.id === 'namhangang' ? 0.6 : undefined); m.setMatrixAt(i, M); look.set([o[7], o[8], o[9]], i * 3); m.setColorAt(i, C.setRGB(o[10], o[11], o[12])); x += o[0]; z += o[2]; });
    g.setAttribute('look', new THREE.InstancedBufferAttribute(look, 3)); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.computeBoundingSphere(); group.add(m);
    chunks.push({ m, n: e.length, x: x / e.length, z: z / e.length });
  }
  let k = 1;
  return {
    group,
    detail(v: number) { k = v; },
    /** 멀수록 적고 크게, 420m 밖은 그리지 않는다 */
    update(x: number, z: number) { for (const c of chunks) { const d = Math.max(0, Math.hypot(c.x - x, c.z - z) - LEN * 0.55), grow = 1 + Math.min(1.7, Math.max(0, (d - 9) / 42)); c.m.visible = d < 420 * k; c.m.count = Math.max(1, Math.round((c.n / Math.pow(grow, 1.75)) * (0.5 + 0.5 * k))); } },
  };
}
