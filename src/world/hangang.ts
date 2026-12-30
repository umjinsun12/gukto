import { getFile } from '../core/at';
import * as THREE from 'three';
import { clamp, lerp, smoothstep, toLocal } from '../core/math';
import { Floor } from '../core/floor';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { aged, sideAge, sideLook, sideTone } from './asphalt';
import { hanLook, pick, yardWorld, type HanLineDef, type HanPropKind, type HanRail } from '../sections/hangang-parts';
import { GIRDER, HAN_BESIDE, HAN_BRIDGES, SKYLINE, type BridgeShape, type HanBridge, type Skyline, HAN_ABREAST, HAN_BARE, HAN_EAVES, HAN_GOBLET, HAN_PAINT, HAN_PIERS } from '../sections/hangang-bridges';
import type { SpanData } from '../sections/types';
import { BeamBatch, box, cyl, merge, sweep, T, tint, type Station } from './geo';
import { drawnInDetail } from './blocks';
import { gayangGate, magokDeck, magokGate, yangGate } from './hangang-gayang-kit';
import { barge, capLamp, cruiseDock, barrier, endPylon, glassLift, noticeKiosk, pergola, tent, timberBox, walkSign, flag, thatch, waterSteps, waveHall, bluePylon, clockTower, lampClock, slopeStair, splitSign, tigerPost, tubeStand, weir, domeTent, stalls, gapBand, netBench, roseArch, roseHead, roundBack, stiltHall, warnSign } from './hangang-east-kit';
import { jamRest, jamStore, jamToilet } from './hangang-jamwon-kit';
import { padShelter, viewTower, intakeTower, terraceAnnex, terraceHall } from './hangang-dongjak-kit';
import { backBench, bankHall, bankSteps, deckHouse, greenBoard, greyHall, ringLamp, signPole, sunLamp, utilityPole, whiteBox, vinylHouse } from './hangang-hanam-kit';
import { cruiseShip, deckLift, ferryPier, twinPier, waveShelter } from './hangang-pier';
import { bollard, parkStore, riverTower, wheelStop, floatHall, lotSign, gateSign, bridgeSign, marinaHall, pathLamp, roadLamp, roadMark, roundSign, skin, toilet, type HanSkin, SLOGANS, slogan } from './hangang-kit';
import { isPaldang, paldang } from './hangang-paldang';
import { buildBanks } from './hangang-banks';
import { buildRamp } from './hangang-ramp';
import { buildRocks } from './hangang-rocks';
import { buildYards } from './hangang-yards';
import { buildHalls, poolside, sails } from './hangang-halls';
import type { GroundTextures } from './terrain';
import { drape, metric, oneWay, pavingMaterial } from './trail';
import { canvasTexture } from './textures';
import { weathered } from './weather';
import { reachOnly } from './split-beams';
import { gateRest } from './hangang-gate';

/** 물 비침에서는 이 거리(m)보다 먼 다리를 그리지 않는다. 물결에 흩어져 보이지 않는데 5~7km 앞 다리까지 두 번 그리고 있었다 */
const MIRROR = 2500;

/** 한강 구간에만 있는 것: 강을 건너는 다리와 고가, 먼 산과 시가지, 눈에 띄는 건물, 난간·가로등·산책로.
 *  다리의 길과 높이는 조각 자료의 spans, 모양은 sections/hangang-bridges.ts, 길가는 sections/hangang.ts 에 있다. */
type P3 = Station & { s: number };
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export async function buildHangang(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture) {
  const group = new THREE.Group(), { spans = [] } = field.data.vector;
  const far = await farLand(field).catch((e) => { console.info('먼 땅 없이 그립니다', e); return null; });
  if (far) group.add(far.group);
  await pace.rest();
  await buildSpans(pace, field, spans, group, pavingMaterial(ground, noise), Object.assign(pavingMaterial(ground, noise), { polygonOffset: false }));
  await pace.rest();
  for (const k of SKYLINE) { const o = skyline(k, field, far); if (o) group.add(o); }
  await buildEdges(pace, field, ground, noise, group);
  await buildBanks(pace, field, group);
  buildHalls(field, group);
  for (const q of field.data.def.hangang?.ramps ?? []) group.add(buildRamp(q, field));
  if (field.data.def.hangang?.rocks) buildRocks(field.data.def.hangang.rocks, field, group);
  // 강물에 비친다
  group.traverse((o) => { if (!o.userData.dry) o.layers.enable(1); });
  return group;
}

// ---------------------------------------------------------------- 다리와 고가

/** 12m 마디로 꺾인 진입로를 부드러운 곡선으로 잇는다(Catmull-Rom, 마디마다 셋으로 나눔) */
const curved = (p: number[]): number[] => {
  const n = p.length / 3, o: number[] = []; if (n < 4) return p;
  const q = (i: number, k: number) => p[clamp(i, 0, n - 1) * 3 + k];
  for (let i = 0; i < n - 1; i++) for (let e = 0; e < 3; e++) { const t = e / 3; for (let k = 0; k < 3; k++) { const a = q(i - 1, k), b = q(i, k), c = q(i + 1, k), d = q(i + 2, k); o.push(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); } }
  o.push(q(n - 1, 0), q(n - 1, 1), q(n - 1, 2)); return o;
};
const line = (p: number[]): P3[] => {
  const o: P3[] = []; let s = 0;
  for (let i = 0; i < p.length; i += 3) { if (i) s += Math.hypot(p[i] - p[i - 3], p[i + 2] - p[i - 1]); o.push({ x: p[i], y: p[i + 1], z: p[i + 2], tx: 0, tz: 1, s }); }
  o.forEach((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; });
  return o;
};
const along = (l: P3[], s: number): P3 => {
  let lo = 0, hi = l.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (l[m].s <= s) lo = m; else hi = m; }
  const a = l[lo], b = l[hi], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t), k = Math.hypot(tx, tz) || 1;
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), tx: tx / k, tz: tz / k, s };
};
const side = (p: P3, u: number, dy: number) => V3(p.x - p.tz * u, p.y + dy, p.z + p.tx * u);

/** 상판 단면. 위는 아스팔트, 옆은 콘크리트 난간벽, 아래는 거더 색 */
function deckGeometry(l: P3[], w: number, rail: boolean, minor: boolean, girder: string, d: number, ribs = 0, own?: { top: string; wall: string }, bars = false, rib = 0.29, /** 거더가 상판 끝까지 넓고 바닥판 밑도 거더 색인 강재 상자 */ full = false): THREE.BufferGeometry {
  const h = w / 2, up = bars ? 0.3 : minor ? 0.25 : rail ? 0.6 : 0.95, i = h - 0.28, g = h * (full ? 0.88 : w > 16 ? 0.8 : w < 8 ? 0.46 : 0.66);
  // 거더가 여럿인 다리: 바닥판 아래에 상자 거더를 나란히 단다
  if (ribs) { const flat = deckGeometry(l, w, rail, minor, '#5b554c', 0.75, 0, own, bars), W = (w * 0.86) / ribs, parts = [flat]; for (let k = 0; k < ribs; k++) { const u = (k - (ribs - 1) / 2) * W, e = W * rib, r = sweep(l, [[u - e, -0.7], [u + e, -0.7], [u + e * 0.86, -d], [u - e * 0.86, -d]], 1, true), m = r.attributes.position.count, c = new Float32Array(m * 3), q = new THREE.Color(girder); for (let v = 0; v < m; v++) c.set([q.r, q.g, q.b], v * 3); r.setAttribute('color', new THREE.BufferAttribute(c, 3)); r.deleteAttribute('uv'); parts.push(r); } return merge(parts); }
  const sec: [number, number][] = [[-h, up], [-i, up], [-i, 0], [i, 0], [i, up], [h, up], [h, -0.35], [g, -0.55], [g * 0.94, -d], [-g * 0.94, -d], [-g, -0.55], [-h, -0.35]];
  const geo = sweep(l, sec, 1, true), n = sec.length, c = new Float32Array(geo.attributes.position.count * 3);
  const top = new THREE.Color(own ? own.top : rail ? '#6f6a62' : minor ? '#8d877b' : '#4b4b4c'), wall = new THREE.Color(own ? own.wall : rail ? '#b3b2a8' : '#6f6d65'), low = new THREE.Color(girder);
  for (let v = 0; v < c.length / 3; v++) { const j = Math.floor((v % (n * 6)) / 6), k = j === 2 ? top : j >= (full ? 6 : 7) && j <= (full ? 10 : 9) ? low : wall; c.set([k.r, k.g, k.b], v * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.deleteAttribute('uv'); return geo;
}

/** 노량대교 가장자리: 낮은 콘크리트 턱 위에 선 어두운 철 난간(18.0~18.4km 참고 자료) */
function barRail(l: P3[], w: number): THREE.BufferGeometry[] {
  const q = new THREE.Color('#3f403f'), paint = (g: THREE.BufferGeometry) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const len = l[l.length - 1].s, out: THREE.BufferGeometry[] = [];
  for (const e of [-1, 1]) { const u = e * (w / 2 - 0.16); for (const y of [0.55, 0.85, 1.12]) out.push(paint(sweep(l, [[u - 0.04, y + 0.045], [u + 0.04, y + 0.045], [u + 0.04, y - 0.045], [u - 0.04, y - 0.045]], 1, true))); for (let s = l[0].s; s < len; s += 2.5) { const p = along(l, s), v = side(p, u, 0.72); out.push(box(0.16, 0.86, 0.12, '#3f403f', T(v.x, v.y, v.z, Math.atan2(p.tx, p.tz)))); } }
  return out;
}

/** 앞뒤 찻길과 이어진 고가의 노면 색과, 그 위의 줄(가운데 노란 줄, 양 가장자리 흰 줄) */
const ROAD_DECK = { top: '#666667', wall: '#77756d' };
const deckLines = (l: P3[], w: number) => ([[0, '#c3a042'], [0.62 - w / 2, '#bdbab0'], [w / 2 - 0.62, '#bdbab0']] as const).map(([u, c]) => { const g = sweep(l, [[u - 0.07, 0.03], [u + 0.07, 0.03]], 1, true), n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; });

/** 꺾은선 위의 가장 가까운 자리 */
function nearOn(l: P3[], q: { x: number; z: number }) {
  let best = 1e18, s = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = (a.x + dx * t - q.x) ** 2 + (a.z + dz * t - q.z) ** 2; if (d < best) { best = d; s = a.s + (b.s - a.s) * t; } }
  return { s, p: along(l, s) };
}
/** 상판 옆면 밑에서 땅속까지 곧게 선 옹벽 */
function sideWall(field: TerrainField, l: P3[], u: number) {
  const P: number[] = [], N: number[] = [], C: number[] = [], c = new THREE.Color('#8b897f'), at = l.map((p) => { const v = side(p, u, -0.3); return { v, low: Math.min(v.y, field.height(v.x, v.z)) - 0.6 }; }), out = Math.sign(u);
  for (let i = 1; i < l.length; i++) { const a = at[i - 1], b = at[i], q = [[a.v.x, a.v.y, a.v.z], [a.v.x, a.low, a.v.z], [b.v.x, b.v.y, b.v.z], [b.v.x, b.low, b.v.z]], n = [-l[i].tz * out, 0, l[i].tx * out]; for (const k of out > 0 ? [0, 1, 2, 1, 3, 2] : [0, 2, 1, 1, 2, 3]) { P.push(...q[k]); N.push(...n); C.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
}
/** 두 상판 사이를 메우는 콘크리트 판(위아래 두 면) */
function seam(l: { a: THREE.Vector3; b: THREE.Vector3; ok: boolean }[], tone = '#c6c3b9') {
  const P: number[] = [], N: number[] = [], C: number[] = [], top = new THREE.Color(tone), low = new THREE.Color('#5b554c');
  for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]]; if (!p.ok || !q.ok) continue; for (const [dy, c, ny] of [[0, top, 1], [-0.5, low, -1]] as const) { const v = [p.a, p.b, q.a, q.a, p.b, q.b], up = (p.b.z - p.a.z) * (q.a.x - p.a.x) - (p.b.x - p.a.x) * (q.a.z - p.a.z) > 0; for (const e of up === ny > 0 ? v : v.reverse()) { P.push(e.x, e.y + dy, e.z); N.push(0, ny, 0); C.push(c.r, c.g, c.b); } } }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
}
/** 상판에 덧댄 좁은 판 하나와 그 밑의 상자 거더. rim 은 난간벽이 선 바깥 판 */
function shelfStrip(l: P3[], w: number, rim: boolean): THREE.BufferGeometry {
  const h = w / 2, paint = (g: THREE.BufferGeometry, c: string) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const out = [paint(sweep(l, [[-h, 0], [h, 0], [h, -0.4], [-h, -0.4]], 1, true), '#5b554c'), paint(sweep(l, [[-h * 0.5, -0.38], [h * 0.5, -0.38], [h * 0.44, -1.9], [-h * 0.44, -1.9]], 1, true), '#3d3a34')];
  if (rim) out.push(paint(sweep(l, [[h - 0.28, 0.95], [h, 0.95], [h, -0.5], [h - 0.28, -0.5]], 1, true), '#6f6d65')); return merge(out);
}

/** 참고 자료의 그늘진 화소에서 옮겨 적어 갈색으로 보이던 콘크리트 색을 밝은 회색으로 바꾼다. 칠한 거더(파랑, 초록, 붉은색)와 노면처럼 어둡거나 또렷한 색은 그대로 둔다 */
const greyed = (g: THREE.BufferGeometry) => {
  const a = g.attributes.color; if (!a) return g; const c = new THREE.Color(), q = { h: 0, s: 0, l: 0 }; let key = '', out = [0, 0, 0];
  for (let i = 0; i < a.count; i++) {
    const r = a.getX(i), k = a.getY(i), b = a.getZ(i), id = `${r}|${k}|${b}`;
    if (id !== key) { key = id; c.setRGB(r, k, b).getHSL(q, THREE.SRGBColorSpace); if (q.s < 0.2 && q.l > 0.2 && q.l < 0.7 && r >= b) c.setHSL(q.h, q.s * 0.3, Math.min(0.7, q.l + (q.l > 0.36 ? 0.1 : 0.04)), THREE.SRGBColorSpace); out = [c.r, c.g, c.b]; }
    a.setXYZ(i, out[0], out[1], out[2]);
  }
  return g;
};

/** 상판을 땅에서 1m 안으로 낮은 토막과 나머지로 나눈다 */
const lowRuns = (field: TerrainField, l: P3[]) => {
  const out: [P3[], boolean][] = []; l.slice(1).forEach((p, i) => { const q = l[i], low = Math.min(p.y - field.height(p.x, p.z), q.y - field.height(q.x, q.z)) < 1, e = out[out.length - 1]; if (e && e[1] === low) e[0].push(p); else out.push([[q, p], low]); }); return out;
};
/** 찻길 상판의 윗면: 땅 위 찻길과 같은 포장으로 덮어 색이 이어지고, 한 방향이면 차로 수만큼 흰 점선을 긋는다. 줄 자리는 상판 폭을 고르게 나눈 어림이다 */
const deckTop = (field: TerrainField, l: P3[], w: number, lanes: number, up = 0.015) => {
  const h = w / 2 - 0.29, U = [-h, 0, h], pos: number[] = [], uv: number[] = [], idx: number[] = [], S: number[] = []; let last = 0;
  l.forEach((p, i) => { last = field.route.nearest(p.x, p.z, 320)?.s ?? last; S.push(last); for (const u of U) { pos.push(p.x - p.tz * u, p.y + up, p.z + p.tx * u); uv.push(u, p.s); } if (i) for (let j = 0; j < 2; j++) { const c = i * 3 + j, a = c - 3; idx.push(a, a + 1, c, a + 1, c + 1, c); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(lanes ? h + 100 : h), 1)); sideLook(g, field.data.def, (i) => S[Math.floor(i / 3)]);
  return lanes ? oneWay(g, lanes) : g;
};

async function buildSpans(pace: Pace, field: TerrainField, spans: SpanData[], group: THREE.Group, tar: THREE.Material, /** 땅에 거의 닿는 상판 끝의 윗면. 자전거길 바닥이 아니라 상판으로 다룬다 */ tarLow: THREE.Material) {
  const solid = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }), 0.6, 0, true), route = field.route;
  const cells = new Map<string, THREE.BufferGeometry[]>(), put = (x: number, z: number, ...g: THREE.BufferGeometry[]) => { const k = `${Math.floor(x / 700)}|${Math.floor(z / 700)}`, l = cells.get(k); if (l) l.push(...g); else cells.set(k, g); };
  // 팔당대교는 거푸집 결이 나무판처럼 보이지 않게 결을 거의 뺀 재질로 따로 담는다
  const slabMat = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, /* 바로 밑에 깔린 노선 포장이 멀리서 비쳐 나오지 않게 */ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 0.12), slabCells = new Map<string, THREE.BufferGeometry[]>(), putSlab = (x: number, z: number, ...g: THREE.BufferGeometry[]) => { const k = `${Math.floor(x / 700)}|${Math.floor(z / 700)}`, l = slabCells.get(k); if (l) l.push(...g); else slabCells.set(k, g); };
  /** 가는 쇠는 다리마다 따로 묶어 화면과 그림자 밖의 다리를 건너뛴다 */
  const tops = new Map<string, THREE.BufferGeometry[]>(); let area = 0; const steel = new Map<string, BeamBatch>(), beam = (color: string) => { const k = `${color}|${area}`; let b = steel.get(k); if (!b) steel.set(k, (b = new BeamBatch())); return b; };
  const { grid } = field.data.vector, inside = (x: number, z: number) => x > grid.x0 + 20 && z > grid.z0 + 20 && x < grid.x0 + (grid.w - 2) * grid.cell && z < grid.z0 + (grid.h - 2) * grid.cell;
  const wet = (p: P3) => inside(p.x, p.z) && field.shore(p.x, p.z) < -5;
  /** 기둥을 세워도 되는 자리: 자전거길과 찻길을 비운다 */
  // 참고 자료에서 자리를 잰 교각이 있는 곳
  const s0 = field.data.part?.from ?? 0, local = <T,>(l: T[], f: (q: T) => [number, number]) => l.filter((q) => { const [a, b] = f(q); return b > s0 && a < s0 + route.length; }), zone = (l: [number, number, number, number][]) => { const q = local(l, (e) => [e[0], e[1]]), far = Math.max(0, ...q.flatMap((e) => [-e[2], e[3]])); return (x: number, z: number) => { if (!q.length) return false; const h = route.nearest(x, z, far); return !!h && q.some((e) => h.s + s0 > e[0] && h.s + s0 < e[1] && h.lateral > e[2] && h.lateral < e[3]); }; };
  const bare = zone(HAN_BARE), bell = zone(HAN_GOBLET), decks: { l: P3[]; w: number; depth: number; n: string }[] = [], paint = local(HAN_PAINT, (q) => [q[0], q[0]]).map((q) => ({ p: route.offset(q[0] - s0, q[1]), c: q[2] }));
  const open = (x: number, z: number, r: number) => { if (bare(x, z)) return false; const h = route.nearest(x, z, 14); if (h && h.d < 4.2 + r + (h.lateral < 0 ? 1.4 : 0)) return false; const w = field.roads.nearestWay(x, z, 12); return !w || w.d > field.roads.ways[w.id].half + r; };
  const styles = new Map<HanBridge, SpanData[]>();
  /** 잔교까지 모형에 든 뜬 건물. 자료의 잔교는 그리지 않는다 */
  const docks = (field.data.def.hangang?.props ?? []).filter((q) => q.type === 'cruise-dock').map((q) => route.offset(q.s, q.lat));
  /** 끝의 높이를 참고 자료로 고친 고가 */
  const lifted = (s: SpanData): SpanData => {
    for (const q of field.data.def.hangang?.lifts ?? []) { const e = route.offset(q.s, q.lat), n = s.p.length, a = Math.hypot(s.p[0] - e.x, s.p[2] - e.z) < 6, b = Math.hypot(s.p[n - 3] - e.x, s.p[n - 1] - e.z) < 6; if (!a && !b) continue;
      let P: number[][] = []; for (let i = 0; i < n; i += 3) P.push(s.p.slice(i, i + 3)); if (b) P.reverse();
      let d = 0; const D = P.map((v, i) => (d += i ? Math.hypot(v[0] - P[i - 1][0], v[2] - P[i - 1][2]) : 0)), k = D.findIndex((v) => v > q.cut), t = (q.cut - D[k - 1]) / (D[k] - D[k - 1]);
      P = [P[k - 1].map((v, i) => v + (P[k][i] - v) * t), ...P.slice(k)].map((v, i) => [v[0], Math.max(v[1], e.y + q.h + (i ? D[k + i - 1] - q.cut : 0) * q.grade), v[2]]); if (b) P.reverse(); return { ...s, p: P.flat() }; }
    return s;
  };
  spans = spans.map((q) => { const b = q.n && q.w > 9 ? HAN_BRIDGES.find((e) => e.wide && e.name === q.n && q.w > (e.over ?? 9)) : undefined; return b ? { ...q, w: b.wide! } : q; });
  // 지도에 없는 다리는 옆 다리를 나란히 옮겨 만든다
  spans = [...spans, ...HAN_BESIDE.flatMap((b) => spans.filter((q) => q.n === b.of && q.x === b.x).flatMap((q) => {
    const l = line(q.p), move = (from: number, to: number): SpanData => ({ ...q, n: b.name, w: b.w, x: b.x + Math.round(b.off / 0.94) + 4, p: Array.from({ length: Math.ceil((to - from) / 12) + 1 }, (_, i, a = Math.min(to, from + i * 12)) => { const p = along(l, a), v = side(p, b.off, 0); return [v.x, p.y, v.z]; }).flat() });
    return [move(0, b.cut[0]), move(b.cut[1], l[l.length - 1].s)];
  }))];
  // 맞붙은 상판: 길 쪽 상판을 기준으로 나란히 놓고 사이를 콘크리트로 메운다
  for (const q of HAN_ABREAST) {
    const i = spans.findIndex((e) => e.n === q.name && e.x === q.lead); if (i < 0) continue;
    const lead = { ...spans[i], p: spans[i].p.map((v, k) => (k % 3 === 1 ? Math.min(v, q.top) : v)), w: q.wide ?? spans[i].w }; spans = spans.map((e, k) => (k === i ? lead : e)); let last = line(lead.p), wide = lead.w;
    for (const [x, off] of q.rows) {
      const n = spans.findIndex((e) => e.n === q.name && e.x === x); if (n < 0) break;
      if (q.wide) spans = spans.map((e, k) => (k === n ? { ...e, w: q.wide! } : e)); const base = line(lead.p), own = line(spans[n].p), end = own[own.length - 1].s, all = base[base.length - 1].s, flip = own[0].tx * nearOn(base, own[0]).p.tx + own[0].tz * nearOn(base, own[0]).p.tz < 0 ? -1 : 1;
      const p = q.wide ? spans[n].p : own.flatMap((e) => { const g = nearOn(base, e), k = THREE.MathUtils.smoothstep(Math.min(e.s, end - e.s, g.s, all - g.s), 0, q.ease), v = side(g.p, off, 0); return [lerp(e.x, v.x, k), lerp(Math.min(e.y, q.top), g.p.y, k), lerp(e.z, v.z, k)]; });
      const row = line(p), half = spans[n].w / 2, join = row.map((e) => { const g = nearOn(last, e), a = side(e, half * flip, -0.03), b = side(g.p, -wide / 2, -0.03); return { a, b, ok: g.s > 0.5 && g.s < last[last.length - 1].s - 0.5 && (b.x - a.x) * -e.tz * flip + (b.z - a.z) * e.tx * flip > 0.05 && a.distanceTo(b) < 14 && (!q.wide || Math.abs(a.y - b.y) < 1.6) }; });
      for (let k = 1; k < join.length; k += 40) { const part = join.slice(k - 1, k + 40), g = seam(part, q.tone); if (g) put(part[0].a.x, part[0].a.z, g); }
      spans = spans.map((e, k) => (k === n ? { ...e, p } : e)); last = flip < 0 ? line(Array.from({ length: p.length / 3 }, (_, k) => p.slice(p.length - 3 * k - 3, p.length - 3 * k)).flat()) : row; wide = spans[n].w;
    }
  }
  const twin = spans.filter(isPaldang); if (twin.length === 2) { const legs = spans.filter((q) => !q.n && q.w < 8 && !q.m && !q.rail && [0, q.p.length - 3].some((i) => twin.some((t) => t.p.some((v, k) => k % 3 === 0 && Math.hypot(v - q.p[i], t.p[k + 2] - q.p[i + 2]) < 6)))), kept = paldang(field, twin, legs, putSlab, beam, open, group); spans = [...spans.filter((q) => !twin.includes(q) && !legs.includes(q)), ...kept]; }
  /** 상판 끝에서 땅까지 내려가는 옹벽 비탈의 길이 [처음 쪽, 끝 쪽] */
  const walled = (s: SpanData) => (s.f ?? [0, 0]).map((n, e) => { let d = 0; for (let i = 0; i < n; i++) { const k = e ? s.p.length - 3 * i - 6 : 3 * i; d += Math.hypot(s.p[k] - s.p[k + 3], s.p[k + 2] - s.p[k + 5]); } return d; });
  for (const s0 of spans) {
    const fixed = lifted(s0), s = { ...fixed }, trimmed = fixed !== s0; area++;
    if (pace.due) await pace.rest();
    if (s.p.length < 6) continue;
    if (docks.some((q) => !s.n && Math.hypot(q.x - s.p[0], q.z - s.p[2]) < 40)) continue;
    const st = s.x === null || s.m && !/선유교/.test(s.n) ? undefined : HAN_BRIDGES.find((b) => Math.abs(b.x - s.x!) <= (b.near ?? 16) && (s.wet > 150 || s.w > 9)); if (st && s.wet > 120) styles.set(st, [...(styles.get(st) ?? []), s]);
    if (/전호대교/.test(s.n)) { jeonho(field, s, spans.filter((q) => /전호대교/.test(q.n)), put, beam); continue; }
    const joined = field.data.def.hangang?.joins?.some(([x, z]) => Math.hypot(s0.p[0] - x, s0.p[2] - z) < 4);
    // 이은 고가는 양 끝을 5m 늘여 찻길 끝과 겹친다
    if (joined) for (const [i, j] of [[0, 3], [s.p.length - 3, s.p.length - 6]]) { const [dx, dz] = [s.p[i] - s.p[j], s.p[i + 2] - s.p[j + 2]], k = 5 / Math.hypot(dx, dz); s.p = s.p.map((v, q) => (q === i ? v + dx * k : q === i + 2 ? v + dz * k : v)); }
    const l = line(s.w < 8 && !s.m && !s.rail ? curved(s.p) : s.p), L = l[l.length - 1].s, rail = !!s.rail, minor = !!s.m, plain = paint.find((q) => l.some((e) => Math.hypot(e.x - q.p.x, e.z - q.p.z) < 7))?.c ?? st?.girder ?? GIRDER.find(([k]) => k.test(s.n))?.[1], slip = plain ? undefined : (s.w < 10 && !minor && s.x !== null ? HAN_BRIDGES.reduce<HanBridge | undefined>((a, b) => { const d = Math.abs(b.x - s.x!); return d < 420 && (!a || d < Math.abs(a.x - s.x!)) ? b : a; }, undefined) : s.x === null && !minor && !s.n && s.w > 7.5 && s.w < 9 ? HAN_BRIDGES.find((b) => { if (!b.ramp || b.x < 0 || b.x > route.length) return false; const c = route.at(b.x); return l.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 200); }) : undefined), girder = plain ?? slip?.ramp ?? '#a39f95';
    const depth = minor ? 0.7 : st ? st.depth ?? 2.5 : s.w < 8 ? 2.2 : 1.9; if (!minor) decks.push({ l, w: s.w, depth, n: s.n });
    for (let a = 0; a < l.length - 1; a += 40) { const part = l.slice(a, Math.min(l.length, a + 41)), m = part[part.length >> 1]; put(m.x, m.z, deckGeometry(part, s.w, rail, minor, girder, depth, minor ? 0 : /노량대교/.test(s.n) ? Math.round(s.w / 4) : st?.ribs, HAN_BESIDE.find((b) => b.name === s.n) ?? (joined && !s.l ? ROAD_DECK : undefined), /노량대교/.test(s.n), st?.brace ? 0.11 : undefined, slip?.rampFull), ...(joined && !s.l ? deckLines(part, s.w) : []), ...(/노량대교/.test(s.n) ? barRail(part, s.w) : [])); if (s.l) for (const [run, low] of lowRuns(field, part)) { const k = `${low ? 'low' : ''}${Math.floor(m.x / 700)}|${Math.floor(m.z / 700)}`; tops.set(k, [...(tops.get(k) ?? []), deckTop(field, run, s.w, !s.o ? 0 : s.w > s.l * 3.3 + 4 ? Math.round((s.w - 1.4) / 3.4) : s.l, low ? 0.05 : undefined)]); } }
    // 땅으로 내려가는 비탈의 양옆을 콘크리트 옹벽으로 막는다
    const [fa, fb] = walled(s); for (const run of [l.filter((p) => p.s <= fa + 0.1), l.filter((p) => p.s >= L - fb - 0.1)]) if (run.length > 1) for (const e of [-1, 1]) put(run[0].x, run[0].z, sideWall(field, run, e * (s.w / 2 - 0.01)));
    // 상판 밑의 가로 보와 X 자 가새(한강대교). 노선에서 올려다보이는 곳만
    if (st?.brace && st.ribs) { const g = beam(st.girder), W = (s.w * 0.86) / st.ribs, us = Array.from({ length: st.ribs }, (_, k) => (k - (st.ribs! - 1) / 2) * W); for (let q = 1; q + st.brace < L; q += st.brace) { const a = along(l, q), b = along(l, q + st.brace); if (!inside(a.x, a.z) || (route.nearest(a.x, a.z, 60)?.d ?? 99) > 60) continue; for (const [y, w] of [[-depth + 0.32, 0.42], [-1.15, 0.2], [-1.6, 0.2]] as const) g.add(side(a, us[0], y), side(a, us[us.length - 1], y), w); us.slice(1).forEach((u, k) => { if (k % 2) return; g.add(side(a, us[k], -depth + 0.25), side(b, u, -depth + 0.25), 0.13); g.add(side(a, u, -depth + 0.25), side(b, us[k], -depth + 0.25), 0.13); }); for (const u of us) g.add(side(a, u - 0.32, -depth), side(b, u - 0.32, -depth), 0.06), g.add(side(a, u + 0.32, -depth), side(b, u + 0.32, -depth), 0.06); } }
    // 교각: 물에서는 넓게, 땅에서는 촘촘하게. 막힌 자리는 앞뒤로 비킨다
    // 끝을 참고 자료로 고친 고가: 끝에는 교각 대신 둔덕 위에 얹힌 콘크리트 교대(118번 자료)
    if (trimmed) { const fore = Math.hypot(s.p[0] - s0.p[0], s.p[2] - s0.p[2]) > 1, p = along(l, fore ? 0.9 : L - 0.9), ry = Math.atan2(p.tx, p.tz), top = p.y - depth, foot = field.height(p.x, p.z) - 2; put(p.x, p.z, box(s.w * 0.96, 1.5, 2.2, '#6f6a5e', T(p.x, top - 0.75, p.z, ry)), box(s.w * 1.1, top - 1.5 - foot, 3.4, '#837d6f', T(p.x, (top - 1.5 + foot) / 2, p.z, ry))); }
    const under = st?.shape?.find((q) => q.kind === 'under' && q.solid), W = minor ? 0.8 : s.w < 8 ? 1.7 : 1.5;
    // 염창교: 물가의 둥근 기둥이 16m 간격으로 촘촘하다(31번 자료의 기둥 굵기와 간격으로 어림)
    if (/염창교/.test(s.n)) {
      for (let q = 8; q < L - 4; q += 16) { const p = along(l, q), top = p.y - depth, ry = Math.atan2(p.tx, p.tz), us = [-s.w * 0.4, 0, s.w * 0.4].filter((u) => { const v = side(p, u, 0); return open(v.x, v.z, 0.9); }); if (!us.length || !inside(p.x, p.z)) continue; put(p.x, p.z, box(s.w * 0.98, 1.3, 1.7, '#6a675f', T(p.x, top - 0.6, p.z, ry))); for (const u of us) { const v = side(p, u, 0), foot = Math.min(field.height(v.x, v.z), field.water) - 2; put(p.x, p.z, cyl(0.78, 0.78, top - 1 - foot, 18, '#7b7870', T(v.x, (top - 1 + foot) / 2, v.z))); } }
      continue;
    }
    // 노량대교: 모를 딴 굵은 네모 기둥(폭 2.2m)이 보 없이 거더를 받친다(64~68번 자료)
    if (/노량대교/.test(s.n)) {
      const us = s.w > 14 ? [-s.w * 0.36, -s.w * 0.12, s.w * 0.12, s.w * 0.36] : [-s.w * 0.27, s.w * 0.27];
      // 64~67번 자료의 기둥 자리가 모두 맞는 간격은 37m 다(노선 거리 18764 기준)
      const qs: number[] = []; for (let q = 4, last: number | null = null; q < L - 4; q++) { const c = along(l, q), h = route.nearest(c.x, c.z, 60), k = Math.floor(((h ? h.s : q) - 18764) / 37); if (last !== null && k !== last) qs.push(q); last = k; }
      for (const q of qs) for (const u of us) { const p = along(l, q), v = side(p, u, 0); if (!inside(p.x, p.z) || !open(v.x, v.z, 1.1)) continue; const top = p.y - depth, foot = Math.min(field.height(v.x, v.z), field.water) - 2, ry = Math.atan2(p.tx, p.tz) + Math.PI / 8; if (top - foot < 2.6) continue; put(p.x, p.z, cyl(1.2, 1.2, top - foot, 8, '#8d8674', T(v.x, (top + foot) / 2, v.z, ry)), cyl(1.215, 1.215, 1.1, 8, '#4c483e', T(v.x, field.water + 0.2, v.z, ry))); }
      continue;
    }
    // 교각 자리를 참고 자료에서 잰 다리: 노선을 넘는 자리에서 강 쪽으로 잰 거리
    if (st?.bents) {
      let z = 0, zd = 1e9; for (let q = 0; q <= L; q += 2) { const p = along(l, q), h = route.nearest(p.x, p.z, 60); if (h && h.d < zd) { zd = h.d; z = q; } }
      const out = wet(along(l, clamp(z + 120, 0, L))) || wet(along(l, clamp(z + 220, 0, L))) ? 1 : -1, R = st.round ?? 1.2;
      for (const e of st.bents) { const p = along(l, z + e * out); if (z + e * out < 2 || z + e * out > L - 2) continue; const top = p.y - depth, cap = Math.min(2, R * 1.5), foot = wet(p) ? field.water - 3 : field.height(p.x, p.z) - 1.5, ry = Math.atan2(p.tx, p.tz); if (top - foot < 2) continue; put(p.x, p.z, box(s.w * (st.posts === 1 ? 1.04 : 0.92), cap, R * 1.9, '#8a857a', T(p.x, top - cap / 2, p.z, ry)), ...(st.posts === 1 ? [0] : [-s.w * 0.26, s.w * 0.26]).map((u) => { const v = side(p, u, 0); return cyl(R, R, top - cap - foot, 20, '#8f8a7f', T(v.x, (top - cap + foot) / 2, v.z)); })); }
    }
    for (let q = trimmed ? 34 : 14; q < L - (trimmed ? 34 : 8);) {
      const p0 = along(l, q), river = wet(p0), gap = minor ? 22 : river ? st?.gap ?? 50 : 34;
      const two = s.w > 8 ? [-s.w * 0.27, s.w * 0.27] : [0];
      if (st?.own && s.wet > 100 && (river || !st.bents) || river && st?.hammer && s.wet > 100) { q += 6; continue; }
      if (st?.bents && !river) { q += 6; continue; }
      if (q < fa + 4 || q > L - fb - 4) { q += 4; continue; }
      let spot: P3 | null = null;
      for (const e of [0, 5, -5, 10, -10]) { const p = along(l, clamp(q + e, 2, L - 2)); if (inside(p.x, p.z) && two.every((u) => { const v = side(p, u, 0); return open(v.x, v.z, W * 0.7); })) { spot = p; break; } }
      if (spot) {
        const deep = under && river ? (under as Extract<BridgeShape, { kind: 'under' }>).deep : depth, ry = Math.atan2(spot.tx, spot.tz), top = spot.y - deep, foot = river ? field.water - 3 : Math.min(...two.map((u) => { const v = side(spot!, u, 0); return field.height(v.x, v.z); })) - 1;
        if (top - foot > 1.6) {
          const c = st?.tone ?? '#74716a';
          if (s.w < 8 && !minor && !rail && bell(spot.x, spot.z)) { put(spot.x, spot.z, ...goblet(2.7, 6.4, 2.3, top - foot, Math.min(4.6, (top - foot) * 0.5), '#8e8b83').map((g) => g.applyMatrix4(T(spot!.x, foot, spot!.z, ry)))); q += gap; continue; }
          if (river && s.w > 8) { for (const u of two) { const v = side(spot, u, 0); put(spot.x, spot.z, st?.round ? cyl(st.round, st.round, top - foot, 18, st.tone ?? '#8f8b81', T(v.x, (top + foot) / 2, v.z)) : box(2.4, top - foot, 2.6, c, T(v.x, (top + foot) / 2, v.z, ry))); } put(spot.x, spot.z, box(s.w * 0.86, 2.2, 5, '#948f84', T(spot.x, field.water - 0.3, spot.z, ry))); }
          else for (const u of two) { const v = side(spot, u, 0); put(spot.x, spot.z, rail ? cyl(W * 0.62, W * 0.62, top - foot, 14, c, T(v.x, (top + foot) / 2, v.z)) : box(W, top - foot, W * 1.1, c, T(v.x, (top + foot) / 2, v.z, ry))); }
          if (!minor) put(spot.x, spot.z, box(s.w > 8 ? s.w * 0.8 : 3.2, s.w > 8 ? 1.1 : 0.7, W * 1.15, c, T(spot.x, top - 0.5, spot.z, ry)));
        }
      }
      q += gap;
    }
    // 가로등과 난간, 전철 가선 기둥
    if (!minor) for (let q = 20; q < L; q += rail ? 48 : 42) { const p = along(l, q), u = s.w / 2 - 0.15, g = beam('#8f9698'); if (rail) { g.add(side(p, u, 0), side(p, u, 6.4), 0.2); g.add(side(p, u, 5.9), side(p, -0.6, 5.9), 0.1); } else if (s.w > 8 && !HAN_BESIDE.some((b) => b.lampless && b.name === s.n)) { g.add(side(p, u, 0.8), side(p, u, 10), 0.17); g.add(side(p, u, 10), side(p, u - 2.2, 10.4), 0.12); } }
    else for (const e of [-1, 1]) for (let q = 0; q < L - 1; q += 6) { const g = beam('#6d7376'), a = along(l, q), b = along(l, Math.min(L, q + 6)); g.add(side(a, e * (s.w / 2 - 0.1), 0), side(a, e * (s.w / 2 - 0.1), 1.2), 0.08); g.add(side(a, e * (s.w / 2 - 0.1), 1.2), side(b, e * (s.w / 2 - 0.1), 1.2), 0.07); }
  }
  // 지도의 폭보다 넓은 상판: 길 쪽 끝에서 안으로 2.7m 폭의 판과 거더를 원래 상판에 닿을 때까지 나란히 단다
  for (const q of local(HAN_EAVES, (e) => [e.line[0][0], e.line[e.line.length - 1][0]])) {
    const W = 2.7, cut: { s: number; edge: number; right: number; y: number }[] = [], near = decks.filter((k) => q.name.test(k.n));
    for (let s = q.line[0][0]; s <= q.line[q.line.length - 1][0]; s += 6) {
      if (s < s0 || s > s0 + route.length) continue; const c = route.offset(s - s0, 0), i = Math.max(1, q.line.findIndex((e) => e[0] >= s)), [a, b] = [q.line[i - 1], q.line[i]]; let right = -1e9, y = 0;
      for (const k of near) for (let j = 1; j < k.l.length; j++) { const [m, n] = [k.l[j - 1], k.l[j]], d0 = (m.x - c.x) * c.tx + (m.z - c.z) * c.tz, d1 = (n.x - c.x) * c.tx + (n.z - c.z) * c.tz; if (d0 <= 0 === d1 <= 0) continue; const t = d0 / (d0 - d1), l = (m.x + (n.x - m.x) * t - c.x) * -c.tz + (m.z + (n.z - m.z) * t - c.z) * c.tx + k.w / 2; if (Math.abs(l) < 60 && l > right) { right = l; y = m.y + (n.y - m.y) * t; } }
      if (right > -60) cut.push({ s: s - s0, edge: a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]), right, y });
    }
    for (let k = 0; k < 9; k++) { let run: number[] = []; const end = () => { if (run.length > 3) { const l = line(run), m = l[l.length >> 1]; put(m.x, m.z, shelfStrip(l, W, k === 0)); } run = []; }; for (const e of cut) { const u = e.edge - (k + 0.5) * W; if (u < e.right - 1.5) end(); else { const p = route.offset(e.s, u); run.push(p.x, e.y, p.z); } } end(); }
  }
  // 참고 자료에서 자리를 잰 교각
  for (const q of local(HAN_PIERS, (e) => [e.s, e.s])) {
    const c = route.offset(q.s - s0, q.lat); let best: { k: (typeof decks)[number]; d: number; a: number } | null = null;
    for (const k of decks) for (const e of k.l) { const d = Math.max(0, Math.hypot(e.x - c.x, e.z - c.z) - k.w / 2); if (d < 16 && (!best || d < best.d)) best = { k, d, a: e.s }; }
    if (!best) continue;
    const { l, depth } = best.k, L = l[l.length - 1].s, color = q.color ?? '#87837a';
    for (const n of q.gap ? Array.from({ length: 21 }, (_, i) => i - 10).filter((i) => !q.span || (i >= q.span[0] && i <= q.span[1])) : [0]) {
      const a = best.a + n * (q.gap ?? 0); if (a < 0 || a > L) continue;
      const p = along(l, a), x = n ? p.x : c.x, z = n ? p.z : c.z; if (!inside(x, z) || (n && (!bare(x, z) || (route.nearest(x, z, 20)?.d ?? 99) < 4 + q.r))) continue;
      const top = p.y - depth, foot = Math.min(field.height(x, z), field.shore(x, z) < -5 ? field.water - 2 : 1e9) - 1.5, ry = Math.atan2(p.tx, p.tz), [W, H] = q.head ?? [0, 0]; if (top - H - foot < 2) continue;
      const h = top - H * 0.98 - foot, at = T(x, foot + h / 2, z, ry + (q.look === 'octagon' ? Math.PI / 8 : 0));
      if (q.look === 'taper') { const g = new THREE.BoxGeometry(q.r * 2, h, q.r * 1.7), v = g.attributes.position; for (let i = 0; i < v.count; i++) if (v.getY(i) > 0) { v.setX(i, v.getX(i) * 0.76); v.setZ(i, v.getZ(i) * 0.84); } g.computeVertexNormals(); const y = Math.max(field.height(x, z), field.water); put(x, z, tint(g, color, at), cyl(q.r * 1.75, q.r * 1.8, 1.1, 20, '#8f8b80', T(x, y - 0.1, z))); }
      else put(x, z, q.look === 'block' ? box(q.r * 2, h, q.r * 2.2, color, at) : cyl(q.r, q.r, h, q.look === 'round' ? 24 : 8, color, at)); if (W) put(x, z, tint(flare(q.r * 1.9, W, H, q.r * 2), color, T(x, top - H / 2, z, ry)));
    }
  }
  // 두 방향을 함께 받치는 굵은 외기둥: 위로 갈수록 벌어진다
  for (const [st, list] of styles) if (st.hammer) {
    const f = frame(list, wet, field), mid = st.shape?.find((q) => q.kind === 'under' && q.solid) as Extract<BridgeShape, { kind: 'under' }> | undefined, at = (k: number) => lerp(f.from, f.to, k), spots: [number, number][] = [];
    if (st.hammer.zero !== undefined) { for (let q = f.zero + st.hammer.zero; q < f.to - 8; q += st.gap ?? 50) spots.push([q, st.hammer.deep ?? st.depth ?? 2.5]); }
    else {
    const a = mid ? at(mid.at[0]) : f.to; for (let q = f.from + st.hammer.first; q < a - (st.gap ?? 50) * 0.5; q += st.gap ?? 50) spots.push([q, st.depth ?? 2.5]);
    if (mid) { const b = at(mid.at[1]), n = Math.max(1, Math.round((b - a) / mid.span)); for (let i = 0; i <= n; i++) spots.push([a + ((b - a) * i) / n, mid.deep]); for (let q = b + (st.gap ?? 50); q < f.to; q += st.gap ?? 50) spots.push([q, st.depth ?? 2.5]); }
    }
    for (const [q, deep] of spots) { const p = f.at(q), ry = Math.atan2(p.tx, p.tz), top = p.y - deep, foot = field.water - 3, W = f.half * 2, { width, thick, head = W * 0.86 } = st.hammer, c = st.hammer.color ?? '#6e6c64', cap = 3.4; if (st.hammer.smooth) { put(p.x, p.z, ...goblet(width, head, thick, top - foot, st.hammer.smooth, c).map((g) => g.applyMatrix4(T(p.x, foot, p.z, ry))), box(width + 4, 1.3, thick + 3.4, '#8b8a82', T(p.x, field.water + 0.2, p.z, ry))); continue; } put(p.x, p.z, box(width, top - cap - foot + 0.1, thick, c, T(p.x, (top - cap + foot) / 2, p.z, ry)), tint(flare(width, head, cap, thick), c, T(p.x, top - cap / 2, p.z, ry)), box(width + 2.6, 1.6, thick + 2.2, '#6f6c64', T(p.x, field.water + 0.1, p.z, ry))); }
  }
  // 가운데가 아치로 뚫린 돌 교각(한강철교)
  for (const [st, list] of styles) if (st.stone) for (const one of pairs(list)) {
    const f = frame(one, wet, field), W = f.half * 2 + 2.4;
    for (let q = f.zero + st.stone.first; q < f.to - 6; q += st.stone.gap) {
      const p = f.at(q), foot = field.water - 1, H = p.y - st.stone.deep - foot, ry = Math.atan2(p.tx, p.tz); if (H < 3 || !wet(p)) continue;
      const w = W / 2, r = w * 0.36, k = Math.max(0.2, H - r - 3), sh = new THREE.Shape(); sh.moveTo(-w - 0.5, 0); sh.lineTo(-r, 0); sh.lineTo(-r, k); sh.absarc(0, k, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.lineTo(w + 0.5, 0); sh.lineTo(w, H); sh.lineTo(-w, H); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -1.7); put(p.x, p.z, tint(g, '#8b8474', T(p.x, foot, p.z, ry)), box(W + 0.8, 0.7, 4.2, '#989080', T(p.x, foot + H - 0.35, p.z, ry)), ...[-1, 1].map((e) => { const v = side(p, e * (w + r + 0.5) / 2, 0); return box(w - r + 1.8, 1.3, 5, '#7f7a6e', T(v.x, foot + 1.1, v.z, ry)); }));
    }
  }
  // 큰 다리의 모양. 두 방향이 따로 그려진 다리는 가운데를 잡아 하나로 본다
  for (const [st, list] of styles) for (const shape of st.shape ?? []) {
    area++;
    if (pace.due) await pace.rest();
    for (const one of st.name === '한강철교' ? pairs(list) : [list]) buildShape(shape, frame(one, wet, field), beam, (g, x, z) => put(x, z, g));
  }
  for (const list of slabCells.values()) { const m = new THREE.Mesh(greyed(merge(list)), slabMat); reachOnly(m, Infinity, MIRROR); m.castShadow = m.receiveShadow = true; group.add(m); }
  for (const [k, list] of tops) { const m = new THREE.Mesh(merge(list), k.startsWith('low') ? tarLow : tar); m.receiveShadow = true; group.add(m); }
  for (const list of cells.values()) { const m = new THREE.Mesh(greyed(merge(list)), solid); reachOnly(m, Infinity, MIRROR); m.castShadow = m.receiveShadow = true; group.add(m); }
  const steelMat = new Map<string, THREE.Material>();
  for (const [k, b] of steel) {
    const c = k.split('|')[0]; let mt = steelMat.get(c); if (!mt) steelMat.set(c, (mt = weathered(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0 }), 0.5)));
    // 많은 묶음은 120m 칸으로 나뉘어 첫 칸이 나머지를 거느린다(BeamBatch). 멀면 끄는 것은 칸마다 건다
    const m = b.build(mt), rail = c === '#8f9698' || c === '#6d7376', lace = c === '#28523c' || c === '#4f5960'; group.add(m);
    for (const q of [m, ...m.children] as THREE.InstancedMesh[]) {
      if (c === '#4f5960') q.castShadow = false; if (rail || c === '#4f5960') q.userData.dry = true; // 당산철교의 촘촘한 트러스: 그늘은 상판이 만든다
      // 다리 위 가로등과 보도 난간은 1.2km, 철교의 가새는 3.5km 밖에서 한 점보다 가늘다
      q.userData.reach = rail ? 1200 : lace ? 3500 : 5500; q.userData.mirror = 700 /* 700m 밖 트러스의 물 비침은 한 점보다 가늘다 */; reachOnly(q, q.userData.reach, q.userData.mirror);
    }
  }
}
/** 전호대교(1번 앞쪽): 콘크리트 상자 거더의 엑스트라도즈드교. 경간 100+150+100m, 주탑 30m(아래 6.5×3m, 위 5.5×2m), 가운데 한 줄 케이블 11개씩은
 *  한국콘크리트학회지 24권 3호(2012.5) 공사기사의 제원. 상판 높이와 첫 주탑의 자리는 1번 자료의 방위로 풀었고, 물 건너편 절반의 높이는 어림이다 */
function jeonho(field: TerrainField, s: SpanData, both: SpanData[], put: (x: number, z: number, ...g: THREE.BufferGeometry[]) => void, beam: (c: string) => BeamBatch) {
  const DECK: [number, number][] = [[0, 12.5], [110, 16.8], [195, 21], [275, 23.4], [380, 25.6], [445, 25], [540, 20.5], [643, 14.5]], LINE = '#b3b1a8', north = (p: number[]) => (p[2] > p[p.length - 1] ? p : (() => { const o: number[] = []; for (let i = p.length - 3; i >= 0; i -= 3) o.push(...p.slice(i, i + 3)); return o; })());
  const lift = (p: number[]) => line(p).map((q) => { let i = 1; while (i < DECK.length - 1 && DECK[i][0] < q.s) i++; const [a, b] = [DECK[i - 1], DECK[i]]; return { ...q, y: a[1] + (b[1] - a[1]) * clamp((q.s - a[0]) / (b[0] - a[0]), 0, 1) }; });
  const l = lift(north(s.p)), L = l[l.length - 1].s, P = [294, 444], piers = [44, 94, 144, 194, ...P, 544, 594];
  for (let a = 0; a < l.length - 1; a++) { const part = l.slice(a, a + 2), q = part[0].s, d = 3 + 2.4 * Math.max(...P.map((p) => clamp(1 - Math.abs(q - p) / 45, 0, 1) ** 2)); put(part[0].x, part[0].z, deckGeometry(part, 14.8, false, false, LINE, d)); }
  for (const q of piers) { if (q > L - 5) continue; const p = along(l, q), tower = P.includes(q), foot = Math.min(field.height(p.x, p.z), field.water) - 2, top = p.y - (tower ? 5.2 : 2.9), ry = Math.atan2(p.tx, p.tz), w = tower ? 8.4 : 5; put(p.x, p.z, ...goblet(w, tower ? 11 : 8.6, tower ? 4.2 : 2.2, Math.max(3, top - foot), Math.min(4, (top - foot) * 0.7), '#aaa89e').map((g) => g.applyMatrix4(T(p.x, foot, p.z, ry)))); }
  for (let q = 20; q < L; q += 42) { const p = along(l, q), g = beam('#8f9698'), u = both[0] === s ? -7.1 : 7.1, k = Math.abs(u) - 2.2; g.add(side(p, u, 0.8), side(p, u, 10), 0.17); g.add(side(p, u, 10), side(p, Math.sign(u) * k, 10.4), 0.12); }
  if (both[0] !== s || !both[1]) return;
  // 가운데 선: 두 방향 상판 사이
  const o = lift(north(both[1].p)), mid = (q: number) => { const p = along(l, q); let e = o[0], d = 1e9; for (let r = 0; r < o[o.length - 1].s; r += 2) { const h = along(o, r), g = Math.hypot(h.x - p.x, h.z - p.z); if (g < d) { d = g; e = h; } } return { ...p, x: (p.x + e.x) / 2, z: (p.z + e.z) / 2 }; };
  for (const q of P) {
    const p = mid(q), ry = Math.atan2(p.tx, p.tz), parts: THREE.BufferGeometry[] = [];
    for (const e of [-1, 1]) { const g = new THREE.CylinderGeometry(1, 1.5, 30, 24).toNonIndexed(), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const t = v.getY(i) / 30 + 0.5; v.setZ(i, v.getZ(i) + e * (1.75 - 0 * t)); } parts.push(tint(g, '#c9c9c5', T(p.x, p.y + 15, p.z, ry))); }
    parts.push(box(1.7, 29.2, 3.5, '#bdbdb8', T(p.x, p.y + 14.6, p.z, ry))); put(p.x, p.z, ...parts);
    const c = beam('#d9dad7'); for (let k = 0; k < 11; k++) for (const e of [-1, 1]) { const m = mid(q + e * (14 + k * 5.5)); c.add(side(p, 0, 4.4 + k * 1.62), side(m, 0, 0.6), 0.17); }
  }
}
/** far 보다 멀면 그리지 않는다. 가는 난간과 가로등은 그쯤에서 한 점보다 가늘어진다 */
const reach = (m: THREE.InstancedMesh, far: number) => { const n = m.count, q = m.boundingSphere!; m.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements; m.count = Math.hypot(e[12] - q.center.x, e[14] - q.center.z) - q.radius > far ? 0 : n; }; m.onAfterRender = () => { m.count = n; }; };
/** 모서리가 둥근 기둥이 위 h 구간에서 부드럽게 벌어지는 교각. 바닥이 0 */
const goblet = (w: number, head: number, d: number, H: number, h: number, c: string) => {
  const N = 28, R = [0, H - h, ...[0.2, 0.4, 0.6, 0.8, 0.92, 1].map((t) => H - h + (h - 0.7) * t), H], pos: number[] = [];
  const at = (j: number, i: number) => { const t = clamp((R[j] - (H - h)) / (h - 0.7), 0, 1), W = lerp(w, head, t * t * 0.75 + t * 0.25) / 2, D = lerp(d, d * 1.18, t) / 2, a = (i / N) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), k = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(z), 5), -0.2); return [x * k * W, R[j], z * k * D]; };
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const A = at(j, i), B = at(j, i + 1), C = at(j + 1, i), E = at(j + 1, i + 1); pos.push(...A, ...C, ...B, ...B, ...C, ...E); }
  for (let i = 0; i < N; i++) pos.push(0, H, 0, ...at(R.length - 1, i + 1), ...at(R.length - 1, i));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.computeVertexNormals(); return [tint(g, c)];
};
/** 위가 넓은 사다리꼴 기둥머리 */
const flare = (low: number, high: number, h: number, d: number) => { const g = new THREE.BoxGeometry(low, h, d).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, Math.sign(p.getX(i)) * high / 2); g.computeVertexNormals(); return g; };
/** 나란한 철길을 둘씩 묶는다 */
const pairs = (l: SpanData[]) => { const o: SpanData[][] = [], s = [...l].sort((a, b) => a.x! - b.x!); for (let i = 0; i < s.length; i += 2) o.push(s.slice(i, i + 2)); return o; };

interface Frame { water: number; at(t: number): P3; /** 노선을 넘는 자리 */ zero: number; from: number; to: number; half: number }
/** 다리 한 채의 가운데 선과 반폭, 물 위 범위. 노선 쪽에서 건너편으로 간다 */
function frame(list: SpanData[], wet: (p: P3) => boolean, field: TerrainField): Frame {
  const main = [...list].sort((a, b) => b.wet - a.wet)[0]; let l = line(main.p);
  const near = (p: P3) => field.route.nearest(p.x, p.z, 4000)?.d ?? 1e9;
  if (near(l[0]) > near(l[l.length - 1])) { const q: number[] = []; for (let i = main.p.length - 3; i >= 0; i -= 3) q.push(...main.p.slice(i, i + 3)); l = line(q); }
  const L = l[l.length - 1].s; let a = 0, b = 0, run = -1, best = 0;
  for (let s = 0; s <= L; s += 10) { const w = wet(along(l, s)); if (w && run < 0) run = s; if ((!w || s + 10 > L) && run >= 0) { if (s - run > best) { best = s - run; a = run; b = s; } run = -1; } }
  const mid = along(l, (a + b) / 2); let lo = -main.w / 2, hi = main.w / 2;
  for (const o of list) if (o !== main) { let d = 1e9, u = 0; for (const q of line(o.p)) { const e = Math.hypot(q.x - mid.x, q.z - mid.z); if (e < d) { d = e; u = (q.x - mid.x) * -mid.tz + (q.z - mid.z) * mid.tx; } } if (Math.abs(u) < 45) { lo = Math.min(lo, u - o.w / 2); hi = Math.max(hi, u + o.w / 2); } }
  const c = (lo + hi) / 2; let zero = 0, zd = 1e9; for (let s = 0; s < Math.min(L, 900); s += 2) { const d = near(along(l, s)); if (d < zd) { zd = d; zero = s; } }
  return { water: field.water, zero, from: a, to: b, half: (hi - lo) / 2, at: (s) => { const p = along(l, s); return { ...p, x: p.x - p.tz * c, z: p.z + p.tx * c }; } };
}

function buildShape(q: BridgeShape, f: Frame, beam: (c: string) => BeamBatch, put: (g: THREE.BufferGeometry, x: number, z: number) => void) {
  const pos = (k: number) => lerp(f.from, f.to, k), b = beam(q.color);
  if (q.kind === 'arch') {
    const a = q.zero ? f.zero + q.zero[0] : pos(q.at[0]), e = q.zero ? f.zero + q.zero[1] : pos(q.at[1]), n = q.n ?? 1, S = (e - a) / n;
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
      const N = Math.max(10, Math.round(S / 9)), u = sd * (f.half + 0.4), y = (t: number) => 4 * q.rise * t * (1 - t);
      for (let k = 0; k < N; k++) {
        const t0 = k / N, t1 = (k + 1) / N, p0 = f.at(a + (i + t0) * S), p1 = f.at(a + (i + t1) * S), lean = (h: number) => u - sd * h * 0.1;
        const top = side(p0, lean(y(t0)), y(t0)), nxt = side(p1, lean(y(t1)), y(t1)), wide = q.rise > 20 ? 1.5 : 1.1; b.add(top, nxt, wide, wide * 1.2);
        if (q.truss) { const d = 6.5, up0 = side(p0, lean(y(t0)), y(t0) + d), up1 = side(p1, lean(y(t1)), y(t1) + d); b.add(up0, up1, 1); b.add(top, up0, 0.5); b.add(k % 2 ? top : up0, k % 2 ? up1 : nxt, 0.5); }
        if (k && y(t0) > 1.5) b.add(side(p0, u, 0), top, 0.22);
        if (sd > 0 && k > 1 && k < N - 1 && y(t0) > 7 && k % 2) b.add(top, side(p0, -lean(y(t0)), y(t0)), 0.55);
      }
    }
  } else if (q.kind === 'under') {
    const a = q.zero === undefined ? pos(q.at[0]) : f.zero + q.zero, e = q.zero === undefined ? pos(q.at[1]) : a + Math.floor((f.to - a) / q.span) * q.span, n = Math.max(1, Math.round((e - a) / q.span)), S = (e - a) / n, N = q.lace ? 22 : q.solid ? 14 : 8;
    // 교각이 토막의 양 끝이다. 거기서 깊고 가운데에서 얕다
    const depth = (t: number) => q.shallow + (q.deep - q.shallow) * Math.pow(Math.abs(2 * t - 1), 1.8);
    if (q.warren) {
      // 굵은 위아래 현재 사이를 세로대 없이 W 자로 엮는다. 가운데 긴 경간은 교각 쪽에서 아래 현재가 활처럼 내려온다
      const [d0, d1] = q.warren, M = 16, low = (i: number, t: number) => { const h = (k: number) => (k >= d0 && k <= n - d0 ? d1 - q.shallow : 0); return q.shallow + h(i) * Math.pow(Math.max(0, 1 - t * 2.6), 1.7) + h(i + 1) * Math.pow(Math.max(0, 1 - (1 - t) * 2.6), 1.7); };
      for (let i = 0; i < n; i++) for (let k = 0; k < M; k++) { const t0 = k / M, t1 = (k + 1) / M, p0 = f.at(a + (i + t0) * S), p1 = f.at(a + (i + t1) * S), D0 = -low(i, t0), D1 = -low(i, t1); for (const sd of [-1, 1]) { const u = sd * f.half * 0.8; b.add(side(p0, u, D0 + 0.5), side(p1, u, D1 + 0.5), 0.8, 1.0); b.add(side(p0, u, -1.7), side(p1, u, -1.7), 0.8, 1.1); b.add(side(p0, u, k % 2 ? D0 + 0.9 : -2.1), side(p1, u, k % 2 ? -2.1 : D1 + 0.9), 0.7, 0.75); } if (!(k % 2)) b.add(side(p0, -f.half * 0.8, D0 + 0.5), side(p0, f.half * 0.8, D0 + 0.5), 0.4); }
      return;
    }
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) for (let k = 0; k < N; k++) {
      const t0 = k / N, t1 = (k + 1) / N, p0 = f.at(a + (i + t0) * S), p1 = f.at(a + (i + t1) * S), u = sd * f.half * 0.84, y0 = -1.2, lo0 = side(p0, u, -depth(t0)), lo1 = side(p1, u, -depth(t1)), up0 = side(p0, u, y0), up1 = side(p1, u, y0);
      if (q.lace) { b.add(lo0, lo1, 0.42, 0.46); b.add(up0, up1, 0.42, 0.5); b.add(lo0, up0, 0.2, 0.24); b.add(k % 2 ? lo0 : up0, k % 2 ? up1 : lo1, 0.2, 0.26); } else { b.add(lo0, lo1, 0.7, 0.8); b.add(up0, up1, 0.6, 0.8); b.add(lo0, up0, 0.4); b.add(k % 2 ? lo0 : up0, k % 2 ? up1 : lo1, 0.4); }
      if (q.lace && sd > 0) { b.add(lo0, side(p0, -u, -depth(t0)), 0.2, 0.24); b.add(k % 2 ? lo0 : side(p0, -u, -depth(t0)), k % 2 ? side(p1, -u, -depth(t1)) : lo1, 0.15); }
    }
  } else if (q.kind === 'haunch') {
    // 성산대교: 교각에서 깊은 트러스가 활처럼 휘어 오르고, 가운데에서는 겉판이 상판 위로 솟는다
    const a0 = f.zero + q.zero, n = Math.floor((f.to - 10 - a0) / q.span), N = 20, plate = beam(q.color), hole = beam('#c3ccd0'), low = (t: number) => -4 - (q.deep - 4) * Math.pow(Math.abs(2 * t - 1), 1.7), mid = (t: number) => 2.4 - (q.deep + 0.6) * Math.pow(Math.abs(2 * t - 1), 1.9), half = (t: number) => 1 + 0.9 * (1 - Math.abs(2 * t - 1));
    const seg = (s0: number, s1: number, t0: number, t1: number, k: number, web: boolean) => { const p0 = f.at(s0), p1 = f.at(s1); for (const sd of [-1, 1]) { const u = sd * (f.half + 0.25), v = sd * f.half * 0.8; plate.add(side(p0, u, mid(t0)), side(p1, u, mid(t1)), 0.5, half((t0 + t1) / 2) * 2); b.add(side(p0, v, low(t0)), side(p1, v, low(t1)), 0.8, 1); if (web && low(t0) < -4.4) { b.add(side(p0, v, low(t0)), side(p0, v, -1), 0.4); b.add(side(p0, v, k % 2 ? low(t0) : -1), side(p1, v, k % 2 ? -1 : low(t1)), 0.4); } } if (low(t0) < -5) b.add(side(p0, -f.half * 0.8, low(t0)), side(p0, f.half * 0.8, low(t0)), 0.5); };
    for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) seg(a0 + (i + k / N) * q.span, a0 + (i + (k + 1) / N) * q.span, k / N, (k + 1) / N, k, true);
    // 양 끝 반 토막
    for (let k = 0; k < 8; k++) { const g = (e: number) => (e / 8) * 0.36; seg(a0 - g(k) * q.span, a0 - g(k + 1) * q.span, g(k), g(k + 1), k, true); const z = a0 + n * q.span; seg(z + g(k) * q.span, z + g(k + 1) * q.span, g(k), g(k + 1), k, true); }
    for (let i = 0; i < n; i++) for (let k = -4; k <= 4; k++) { const p = f.at(a0 + (i + 0.5) * q.span + k * 3.6); for (const sd of [-1, 1]) hole.add(side(p, sd * (f.half + 0.2), 2.4 - Math.abs(k) * 0.06 - 0.75), side(p, sd * (f.half + 0.2), 2.4 - Math.abs(k) * 0.06 + 0.75), 0.75 - Math.abs(k) * 0.03, 1.5 - Math.abs(k) * 0.1); }
    // 교각: 낮고 넓은 콘크리트 덩이와 물속으로 내려간 두 다리
    for (let i = 0; i <= n; i++) { const p = f.at(a0 + i * q.span), ry = Math.atan2(p.tx, p.tz), top = p.y - q.deep - 0.6, y = f.water; put(box(f.half * 2 + 4, Math.max(2, (top - y) * 0.62), 6.4, '#a3a29b', T(p.x, top - Math.max(2, (top - y) * 0.62) / 2, p.z, ry)), p.x, p.z); for (const e of [-1, 1]) { const v = side(p, e * f.half * 0.62, 0); put(box(f.half * 0.75, top - y + 3, 6, '#93928b', T(v.x, (top + y - 3) / 2 - 0.4, v.z, ry)), p.x, p.z); } }
  } else if (q.kind === 'truss') {
    const a = pos(q.at[0]), e = pos(q.at[1]), n = Math.max(2, Math.round((e - a) / q.panel)), d = (e - a) / n;
    for (let k = 0; k < n; k++) for (const sd of [-1, 1]) { const p0 = f.at(a + k * d), p1 = f.at(a + (k + 1) * d), u = sd * (f.half + 0.2), A = side(p0, u, 0.4), B = side(p1, u, 0.4), C = side(p0, u, q.h), D = side(p1, u, q.h); b.add(A, B, 0.6); b.add(C, D, 0.6); b.add(A, C, 0.35); b.add(k % 2 ? A : C, k % 2 ? D : B, 0.42); if (sd > 0 && !(k % 2)) b.add(C, side(p0, -u, q.h), 0.4); }
  } else {
    const cable = beam('#d9dcda');
    for (const t of q.towers) {
      const p = f.at(pos(t)), y = p.y, W = f.half + 1.4, H = q.h, low = -y - 2;
      const tip = q.look === 'lean' ? -0.22 : 0, X = (u: number, v: number, w: number) => { const m = side(p, u, v); return V3(m.x + p.tx * w, m.y, m.z + p.tz * w); };
      if (q.look === 'torch') { for (const u of [-1, 1]) for (const w of [-1, 1]) b.add(X(u * W, low, w * 9), X(u * 1.7, H - 24, w * 1.7), 3); for (const v of [0.62, 0.8]) b.add(X(-W * (1 - v) - 1.7, (H - 24) * v, 0), X(W * (1 - v) + 1.7, (H - 24) * v, 0), 2.4); put(cyl(3.4, 3.4, 16, 16, '#cfcbbf', T(p.x, y + H - 17, p.z)), p.x, p.z); put(tint(new THREE.ConeGeometry(4.6, 13, 14), '#d8a54a', T(p.x, y + H - 4, p.z)), p.x, p.z); }
      else if (q.look === 'diamond') { for (const u of [-1, 1]) { b.add(X(u * W * 0.45, low, 0), X(u * W, 0, 0), 4.2); b.add(X(u * W, 0, 0), X(u * 1.6, H * 0.66, 0), 3.6); } b.add(X(0, H * 0.62, 0), X(0, H - 20, 0), 5.4, 4.2); }
      else for (const u of [-1, 1]) { b.add(X(u * W, low, 0), X(u * W * 0.96, 0, 0), 3.6); b.add(X(u * W * 0.96, 0, 0), X(u * 1.4, H, H * tip), 3); if (u > 0) for (const v of [0.45, 0.7]) b.add(X(-W * (1 - v), H * v, H * v * tip), X(W * (1 - v), H * v, H * v * tip), 1.6); }
      const top = q.look === 'diamond' ? H - 22 : q.look === 'torch' ? H - 26 : H - 4, base = pos(t);
      for (const dir of [-1, 1]) for (let k = 1; k <= 12; k++) { const s = base + (dir * q.reach * (k + 0.6)) / 12.6; if (s < f.from - 60 || s > f.to + 60) continue; const c = f.at(s); for (const u of [-1, 1]) { const v = top * (0.62 + 0.38 * (k / 12)); cable.add(side(c, u * f.half * 0.94, 0.4), X(u * 0.8, v, v * tip), 0.24); } }
    }
  }
}

// ---------------------------------------------------------------- 먼 산과 시가지

interface Far { x0: number; z0: number; cell: number; w: number; h: number }
let farFile: Promise<{ m: Far; y: Uint16Array; g: Uint8Array; city: Int16Array }> | null = null;
const readFar = () => (farFile ??= (async () => {
  const base = `${import.meta.env.BASE_URL}data/hangang/far`, get = async (e: string) => { const r = await getFile(base + e); if (!r.ok) throw new Error(`${e} ${r.status}`); return r; };
  const [m, b, c] = await Promise.all([get('.json').then((r) => r.json() as Promise<Far>), get('.bin').then((r) => r.arrayBuffer()), get('-city.bin').then((r) => r.arrayBuffer())]), n = m.w * m.h; return { m, y: new Uint16Array(b, 0, n), g: new Uint8Array(b, n * 2, n), city: new Int16Array(c) };
})().catch((e) => { farFile = null; throw e; }));

/** 조각 밖 15km 까지의 땅. 산은 고도 자료, 색은 여름 위성의 초록 정도, 건물은 OSM 윤곽을 네모로 줄인 것이다 */
async function farLand(field: TerrainField) {
  const { m, y, g, city } = await readFar(), { grid } = field.data.vector, group = new THREE.Group(), bx = [grid.x0, grid.z0, grid.x0 + (grid.w - 1) * grid.cell, grid.z0 + (grid.h - 1) * grid.cell], cx = (bx[0] + bx[2]) / 2, cz = (bx[1] + bx[3]) / 2, far = 15000;
  const i0 = clamp(Math.floor((cx - far - m.x0) / m.cell), 0, m.w - 2), i1 = clamp(Math.ceil((cx + far - m.x0) / m.cell), 1, m.w - 1), j0 = clamp(Math.floor((cz - far - m.z0) / m.cell), 0, m.h - 2), j1 = clamp(Math.ceil((cz + far - m.z0) / m.cell), 1, m.h - 1), W = i1 - i0 + 1, H = j1 - j0 + 1;
  const pos = new Float32Array(W * H * 3), col = new Float32Array(W * H * 3), idx: number[] = [], c = new THREE.Color(), town = new THREE.Color('#8d8c86'), green = new THREE.Color('#39483a'), field_ = new THREE.Color('#6f7a5c'), wet = new THREE.Color('#5f7680');
  const X = (i: number) => m.x0 + (i + 0.5) * m.cell, Z = (j: number) => m.z0 + (j + 0.5) * m.cell, deep = (i: number, j: number) => { const x = X(i), z = Z(j); return Math.min(x - bx[0], bx[2] - x, z - bx[1], bx[3] - z); };
  const water = (k: number) => g[k] < 14 && y[k] < 30;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * m.w + i, o = ((j - j0) * W + i - i0) * 3, h = y[k] / 2, n = g[k] / 255, in_ = deep(i, j);
    // 조각 안쪽으로는 가라앉혀 가까운 땅 밑에 숨긴다
    pos.set([X(i), in_ > 0 ? Math.min(h, field.height(X(i), Z(j))) - 3 - Math.min(20, in_ * 0.1) : water(k) ? field.water - 0.5 : h, Z(j)], o);
    if (water(k)) c.copy(wet); else { c.copy(town).lerp(field_, smoothstep(0.25, 0.45, n)).lerp(green, smoothstep(0.45, 0.72, n)); }
    col.set([c.r, c.g, c.b], o);
    if (i < i1 && j < j1 && !(in_ > m.cell * 2.5)) { const a = (j - j0) * W + i - i0; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); land.frustumCulled = false; group.add(land);
  const at = (x: number, z: number) => { const i = clamp(Math.floor((x - m.x0) / m.cell), 0, m.w - 1), j = clamp(Math.floor((z - m.z0) / m.cell), 0, m.h - 1); return y[j * m.w + i] / 2; };
  // 시가지: OSM 의 큰 건물 네모(scripts/prepare_hangang.py 의 city). 조각이 직접 그리는 가까운 건물은 뺀다
  const mats: THREE.Matrix4[] = [], tones: THREE.Color[] = [];
  for (let k = 0; k < city.length; k += 6) {
    const x = city[k] * 0.8, z = city[k + 1] * 0.8, inside = x > bx[0] && z > bx[1] && x < bx[2] && z < bx[3], lv = city[k + 5] & 127, own = city[k + 5] > 127;
    if ((inside && own) || Math.hypot(x - cx, z - cz) > 9000) continue;
    const h = Math.max(7, lv * 3), l = 0.5 + ((k * 37) % 97) / 97 * 0.22, y0 = inside ? field.height(x, z) : at(x, z);
    mats.push(T(x, y0 + h / 2 - 2, z, city[k + 4] / 1000, 0, 0, city[k + 2] / 10, h + 4, city[k + 3] / 10)); tones.push(new THREE.Color(l, l * 0.985, l * 0.95));
  }
  if (mats.length) { const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }), mats.length); mats.forEach((q, i) => { mesh.setMatrixAt(i, q); mesh.setColorAt(i, tones[i]); }); mesh.frustumCulled = false; group.add(mesh); }
  return { group, at };
}

// ---------------------------------------------------------------- 눈에 띄는 건물

function skyline(k: Skyline, field: TerrainField, far: { at(x: number, z: number): number } | null) {
  if (drawnInDetail(field, k.name)) return null; // blocks.ts 가 자세히 그린다
  const { origin, grid } = field.data.vector, [x, z] = toLocal(origin, k.lat, k.lon), cx = grid.x0 + (grid.w * grid.cell) / 2, cz = grid.z0 + (grid.h * grid.cell) / 2;
  const inside = x > grid.x0 && z > grid.z0 && x < grid.x0 + grid.w * grid.cell && z < grid.z0 + grid.h * grid.cell, d = Math.hypot(x - cx, z - cz);
  if (!inside && (d > (k.h > 300 ? 16000 : k.h > 150 ? 11000 : 4500))) return null;
  const y = k.base ?? (inside ? k.look === 'sebit' ? field.water : field.height(x, z) : far?.at(x, z) ?? 15), g: THREE.BufferGeometry[] = [];
  /** 층마다 어두운 창 띠를 두른 네모 탑 */
  const tower = (w: number, h: number, dd: number, c: string, glass: string, step = 8, taper = 1) => { g.push(tint(tapered(w, h, dd, taper), glass, T(0, h / 2, 0))); for (let v = step; v < h; v += step) { const f = lerp(1, taper, v / h); g.push(box(w * f + 0.5, step * 0.34, dd * f + 0.5, c, T(0, v, 0))); } };
  if (k.look === 'gold63') { {
    // 베이지색 유리 상자가 위로 갈수록 조금 좁아지고, 가는 층 띠와 세로 골이 있다(53·54·56번 자료)
    tower(46, k.h, 26, '#b59d7a', '#c9b18f', 5, 0.82); g.push(box(66, 14, 54, '#a59c90', T(0, 7, 0)), cyl(0.5, 0.9, 24, 8, '#b9bcbd', T(-9, k.h + 12, 0)), cyl(0.5, 0.9, 16, 8, '#b9bcbd', T(9, k.h + 8, 0)), box(24, 5, 12, '#ab9574', T(0, k.h + 2, 0)));
    for (const [w, d] of [[46, 26]]) for (let q = -1; q <= 1; q += 0.25) for (const f of [-1, 1]) { const c = tapered(0.9, k.h, 0.5, 1), top = 0.82, lean = (x0: number, z0: number) => { const a = c.attributes.position; for (let i = 0; i < a.count; i++) { const v = (a.getY(i) + k.h / 2) / k.h, m = lerp(1, top, v); a.setXYZ(i, a.getX(i) + x0 * m, a.getY(i), a.getZ(i) + z0 * m); } }; lean((q * w) / 2, (f * (d + 0.6)) / 2); g.push(tint(c, '#7d7064', T(0, k.h / 2, 0))); }
  } }
  else if (k.look === 'assembly') {
    // OSM 외곽선은 계단을 빼고 164×123m, 돔까지 70m. 바깥을 두른 기둥 24개(앞뒤 8, 옆 4)와 얇고 넓은 처마는 43·44번 자료에서 잰 비율
    g.push(box(172, 9, 131, '#a8a498', T(0, 4.5, 0)), box(138, 36, 97, '#8f9290', T(0, 26, 0)), box(168, 5, 127, '#bdb9ad', T(0, 44, 0)), box(150, 3, 109, '#a9a69b', T(0, 48, 0)));
    for (let v = 15; v < 40; v += 6.2) g.push(box(138.6, 1.4, 97.6, '#b4b0a4', T(0, v, 0)));
    const post = (px: number, pz: number) => g.push(cyl(1.9, 2.2, 33, 8, '#c8c4b8', T(px, 25.5, pz)));
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) post(-79 + i * 22.57, e * 58.5);
    for (let i = 1; i < 5; i++) for (const e of [-1, 1]) post(e * 79, -58.5 + i * 23.4);
    g.push(cyl(33, 33, 4, 40, '#9fa79c', T(0, 50, 0)), tint(new THREE.SphereGeometry(33, 40, 14, 0, 7, 0, Math.PI / 2), '#7fa08e', T(0, 51.5, 0, 0, 0, 0, 1, 0.56, 1)));
  }
  else if (k.look === 'lotte') { const N = 16, r = (t: number) => 39 * (1 - 0.72 * Math.pow(t, 1.7)); for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, h = k.h / N; g.push(cyl(r(b), r(a), h, 20, i % 2 ? '#b3c1c9' : '#a7b7c1', T(0, k.h * a + h / 2, 0)), cyl(r(b) + 0.4, r(b) + 0.4, 1.4, 20, '#dfe4e5', T(0, k.h * b - 0.7, 0))); } }
  else if (k.look === 'namsan') { g.push(cyl(4.6, 6.6, 120, 18, '#d2cfc5', T(0, 60, 0)), cyl(15, 9, 7, 26, '#e5e2d8', T(0, 116, 0)), cyl(16, 16, 9, 26, '#5d6a72', T(0, 124, 0)), cyl(12, 15, 7, 26, '#e5e2d8', T(0, 132, 0)), cyl(3.4, 4.2, 30, 12, '#d8d5cb', T(0, 150, 0)), cyl(0.7, 2.2, 74, 8, '#c5452f', T(0, 200, 0))); }
  else if (k.look === 'sebit') for (const [a, b, r, h] of [[0, 0, 42, 25], [-96, 22, 30, 19], [78, -46, 26, 16]]) { g.push(cyl(r + 6, r + 6, 2.4, 30, '#b8bcbb', T(a, 1.2, b)), tint(new THREE.SphereGeometry(r, 28, 12, 0, 7, 0, Math.PI / 2), '#9fb9c1', T(a, 2.2, b, 0.4, 0, 0, 1, h / r, 0.82))); for (let i = 0; i < 5; i++) g.push(tint(new THREE.TorusGeometry(r * (1 - i * 0.12), 0.5, 5, 30), '#e8ecec', T(a, 3 + i * h * 0.2, b, 0.4, Math.PI / 2, 0, 1, 0.82, 1))); }
  else if (k.look === 'stadium') { const pts = [[86, 0], [104, 24], [107, 33], [92, 34], [80, 22]].map(([a, b]) => new THREE.Vector2(a, b)); g.push(tint(new THREE.LatheGeometry(pts, 48), '#cbc6ba', T(0, 0, 0, 0.4, 0, 0, 1.35, 1, 1.05))); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; g.push(box(2, 32, 6, '#dcd7cb', T(Math.cos(a) * 140, 16, Math.sin(a) * 109, -a))); } }
  else if (k.look === 'union') { // 168·169번: 위로 갈수록 조금 벌어지는 초록빛 몸통과 그 위의 흰 전망층
    for (let i = 0; i < 12; i++) { const a = i / 12, r = (v: number) => 7.2 + 2.6 * v * v; g.push(cyl(r(a + 1 / 12), r(a), 7.2, 28, '#' + new THREE.Color('#5f9a78').lerp(new THREE.Color('#a9c4bd'), a).getHexString(), T(0, 3.6 + i * 7.2, 0))); }
    g.push(cyl(13.4, 9.8, 5, 32, '#d9dedd', T(0, 88.9, 0)), cyl(13.4, 13.4, 5.2, 32, '#5d7480', T(0, 94, 0)), cyl(13.8, 13.8, 1, 32, '#e6e9e8', T(0, 97.1, 0)), cyl(9.4, 10.4, 6.4, 28, '#dfe3e2', T(0, 100.8, 0)), cyl(0.3, 0.4, 7, 8, '#c4c8c8', T(0, 107, 0))); }
  else { tower(k.w!, k.h, k.d!, k.look === 'parc' ? '#aebcc3' : '#c3c8c8', k.look === 'parc' ? '#768c98' : k.color!, 9); if (k.look === 'parc') for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(box(2.6, k.h + 6, 2.6, '#c2342c', T((a * k.w!) / 2, k.h / 2 + 3, (b * k.d!) / 2))); }
  const m = new THREE.Mesh(merge(g.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => { q.deleteAttribute('uv'); return q; })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: k.look === 'stadium' ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(x, y - 1, z); m.rotation.y = k.turn ?? 0; m.name = k.name; m.castShadow = inside; return m;
}
const tapered = (w: number, h: number, d: number, k: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); g.computeVertexNormals(); return g; };

// ---------------------------------------------------------------- 난간, 나란한 길, 가로등, 소품

async function buildEdges(pace: Pace, field: TerrainField, ground: GroundTextures, noise: THREE.Texture, group: THREE.Group) {
  const d = field.data.def.hangang!, route = field.route, L = route.length;
  if (pace.due) await pace.rest(); let level = false; const Y = (s: number, l: number) => { const p = route.offset(s, l); return level || Math.abs(l) < route.flat(s, l) || route.isBridge(s) ? p.y : field.height(p.x, p.z); };
  if (pace.due) await pace.rest(); const at = (s: number, l: number, dy: number) => { const p = route.offset(s, l); return V3(p.x, Y(s, l) + dy, p.z); };
  // 나란한 길: 본길과 같은 재질로 땅에 얹는다
  if (pace.due) await pace.rest(); const paving = pavingMaterial(ground, noise), skins = new Map<string, THREE.Material>(), skinOf = (k: HanSkin, shade = 1, tone?: string, over = false) => { const id = `${k}${shade}${tone ?? ''}${over ? '+' : ''}`; let m = skins.get(id); if (!m) skins.set(id, (m = weathered(new THREE.MeshStandardMaterial({ map: skin(k), color: new THREE.Color(tone ? tone : k === 'faded' ? '#cbc5bd' : k === 'brick' ? '#dccabd' : k === 'paver' ? '#c2bcae' : k === 'speck' ? '#d6d6d6' : k === 'dirt' || k === 'pale' ? '#fff6e6' : k === 'grass' ? '#e4e6cf' : '#f2e6dc').multiplyScalar(shade), roughness: 0.94, metalness: 0, ...(over ? { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14 } : {}) }), 0.6))); return m; };
  if (pace.due) await pace.rest(); for (const q of d.strips) if (q.bounds) {
    // 넓은 바닥 한 장: 노선 거리와 옆 거리의 눈금으로 엮어 땅에 얹는다
    const B = q.bounds, n = Math.max(1, Math.round((q.to - q.from) / 2)), wide = Math.max(...B.map((e) => Math.abs(e[2] - e[1]))), M = /* 가는 줄은 두 칸이면 되고, 좁은 길은 25cm 칸이면 된다 */ wide < 0.6 ? 2 : Math.min(44, Math.max(10, Math.ceil(wide / 0.25))), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { if (pace.due) await pace.rest(); const s = q.from + ((q.to - q.from) * i) / n; let k = 0; while (k < B.length - 2 && B[k + 1][0] < s) k++; const [A, C] = [B[k], B[k + 1]], t = Math.min(1, Math.max(0, (s - A[0]) / (C[0] - A[0] || 1))), lo = A[1] + (C[1] - A[1]) * t, hi = A[2] + (C[2] - A[2]) * t;
      for (let j = 0; j <= M; j++) { const l = lo + (hi - lo) * (j / M) ** 1.5, p = route.offset(s, l); pos.push(p.x, q.low ? field.height(p.x, p.z) + 0.165 + (q.up ?? 0) : Math.max(field.height(p.x, p.z) + 0.165, l < 12 ? p.y - 0.02 : -1e9), p.z); uv.push(l / (4 * (q.size ?? 1)), s / (4 * (q.size ?? 1))); if (i && j) { const e = i * (M + 1) + j, f = e - M - 1; idx.push(f - 1, f, e - 1, f, e, e - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, skinOf(q.skin ?? 'paver', q.shade, q.tint, q.over)); m.receiveShadow = m.userData.floor = true; m.userData.dry = true; group.add(m);
  } else for (let a = q.from; a < q.to - 4; a += 400) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, a + 400), n = Math.max(1, Math.round((b - a) / 3)), mid = (q.lat[0] + q.lat[1]) / 2, h = (q.lat[1] - q.lat[0]) / 2, st: Station[] = [], runs: Station[][] = [st], where = new Map<Station, number>(); let run = st;
    for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n; if (route.isBridge(s)) { if (run.length) runs.push((run = [])); continue; } const p = route.offset(s, mid); where.set(p, s); run.push(p); }
    const u = [-h - 0.15, -h, -h / 2, 0, h / 2, h, h + 0.15];
    /** 아스팔트를 켠 구간에서는 회색 찻길 띠를 자전거길과 같은 노면으로 그린다. 색을 입힌 띠는 그대로 */
    const tar = !!field.data.def.asphalt && q.skin === 'tarmac' && !q.tint && q.hue === 'asphalt';
    if (q.skin && !tar) { let from = a; for (const r of runs) if (r.length > 1) { const g = drape(r, u, field, 0.165 + (q.up ?? 0)), v = g.attributes.uv, e = g.attributes.position, w = u.length; for (let i = 0; i < v.count; i++) { const k = r[Math.floor(i / w)], l = i % w; const U = u[l] / (4 * (q.size ?? 1)), W = (from + v.getY(i)) / (4 * (q.size ?? 1)); v.setXY(i, q.along ? W : U, q.along ? U : W); if (l && l < w - 1) e.setY(i, Math.max(e.getY(i), k.y - (Math.abs(mid + u[l]) < (mid < 0 ? 14 : 12) && !q.up ? 0.02 : 99))); } g.computeVertexNormals(); const m = new THREE.Mesh(g, skinOf(q.skin, q.shade, q.tint)); m.receiveShadow = m.userData.floor = true; m.userData.dry = true; group.add(m); from += v.getY(v.count - 1); } continue; }
    for (const r of runs) if (r.length > 1) { const def = field.data.def, k = hanLook({ base: q.hue, edge: q.edge ?? 'none', plain: !q.line }), g = metric(drape(r, u, field, 0.165 + (q.up ?? 0)), u, h, aged(k, q.hue === 'asphalt' && (q.shade ?? 1) < 0.5 ? 'fresh' : undefined));
      // 회색 띠는 자리마다 옆 자전거길의 낡은 정도와 밝기를 따른다
      if (def.asphalt && q.hue === 'asphalt' && (q.shade ?? 1) >= 0.5) { const at = (i: number) => where.get(r[Math.floor(i / u.length)])!; g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).map((_, i) => aged(k, sideAge(def, at(i)))), 1)); sideTone(g, def, at); }
      const m = new THREE.Mesh(g, paving); m.receiveShadow = m.userData.floor = true; m.userData.dry = true; group.add(m); }
  }
  // 난간
  // 살이 촘촘한 난간은 짧게 묶어 가까이에서만 그린다(125~127번의 장미 길에 여러 줄이 겹친다)
  if (pace.due) await pace.rest(); const busy = new Set(['#dfe4e8', '#dfe4e9', 'o#dfe4e9', '#4d5250', 'o#453c35', 'o#3c342e', 'o#8f867a', 'o#7d5a45', '#4d5255', '#686e70', '#333836', 'o#c9c2b4', '#a9a297', 'o#a8a196']);
  if (pace.due) await pace.rest(); const cells = new Map<string, BeamBatch>(), put = (s: number, c: string) => { const k = `${Math.floor(s / (c[0] === 's' ? 20 : busy.has(c) ? 50 : 400))}|${c}`; let b = cells.get(k); if (!b) cells.set(k, (b = new BeamBatch())); return b; };
  // 가드레일의 철판: 얕은 물결이 진 얇은 판 한 장을 노선을 따라 잇는다
  if (pace.due) await pace.rest(); const slates = new Map<string, THREE.Vector3[][]>(), plates = new Map<string, number[]>(), sheet = (s: number, e: number, l: number, h: number, tall: number, k: number, c: string) => {
    const id = `${Math.floor(s / 400)}|${c}`, pos = plates.get(id) ?? []; plates.set(id, pos); const N = 16, ring = (x: number) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return at(x, l + k * 0.016 * Math.cos(t * Math.PI * 4) * (t < 0.06 || t > 0.94 ? 0.5 : 1), h + tall * t); }), A = ring(s), B = ring(e);
    for (let i = 0; i < N; i++) for (const p of [A[i], B[i], B[i + 1], A[i], B[i + 1], A[i + 1]]) pos.push(p.x, p.y, p.z);
  };
  /** 가는 스테인리스 관(149~177번 글귀판 난간): [굵은 관, 가는 살] */
  if (pace.due) await pace.rest(); const STEEL = ['#a8a196', '#a9a297'], nets: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, number, number][] = [];
  if (pace.due) await pace.rest(); const post = (s: number, l: number, h: number, w: number, c: string) => put(s, c).add(at(s, l, -0.3), at(s, l, h), w);
  if (pace.due) await pace.rest(); const bar = (s: number, e: number, l: number, h: number, w: number, c: string, t = w, l1 = l) => put(s, c).add(at(s, l, h), at(e, l1, h), w, t);
  if (pace.due) await pace.rest(); const step: Record<HanRail, number> = { 'twin-curb': 4, plat: 4, rope: 4.8, 'white-rope': 3, chain: 3, stake: 6, metal: 3, black: 2, bars: 2, silver: 2, block: 3, cone: 12, retain: 6, curb: 6, glass: 3, net: 2, wire: 2.08, gate: 3.2, 'green-rope': 2.2, 'low-rope': 5, lowwall: 6, guard: 4, stopper: 1.85, stub: 1.7, 'low-block': 1.5, quay: 4, pipe: 3, 'ring-rope': 4.8, terrace: 2.4, 'band-rope': 7, marker: 6.7, 'green-fence': 2.4, 'ball-rail': 2.8, 'yellow-bars': 1.45, 'yellow-kerb': 6, kerb: 3, 'grey-kerb': 2, 'pale-kerb': 2, 'four-rope': 7, tiger: 1.75, 'tiger-low': 1.8, 'cap-guard': 4, 'wave-guard': 4, 'low-post': 2.7, 'dark-rope': 3.8, song: 2, 'high-net': 14.7, 'timber-rope': 1.75, 'ball-net': 9, poles: 8, lace: 1.9, roses: 2.2, 'log-edge': 2.6, 'log-rail': 1.6, 'wide-net': 2.8, 'rib-wall': 3, mesh: 2.3, 'mesh-dark': 2.6, 'post-wire': 4.4, 'cone-red': 2.7, 'frame-net': 2.4, stout: 2.5, barrier: 3.2, seawall: 4, 'bridge-side': 4 };
  if (pace.due) await pace.rest(); const draw: Record<HanRail, (s: number, e: number, l: number, h?: number, l1?: number) => void> = {
    guard: (s, e, l, _h, l1) => { post(s, l, 0.82, 0.13, '#8d9395'); for (const h of [0.5, 0.66]) bar(s, e, l, h, 0.07, '#b4b9ba', 0.13, l1); bar(s, e, l, 0.58, 0.04, '#8f9596', 0.12, l1); },
    stopper: (s, _e, l) => { bar(s, s + 0.68, l, 0.12, 0.24, '#d9a80f', 0.3); bar(s + 0.05, s + 0.63, l, 0.29, 0.17, '#e6b820', 0.05); bar(s - 0.006, s + 0.686, l, 0.14, 0.252, '#1f1f1e', 0.115); },
    'low-block': (s, _e, l) => { bar(s, s + 0.5, l, 0.29, 0.28, '#dda413', 0.58); bar(s - 0.006, s + 0.506, l, 0.4, 0.29, '#e6e3da', 0.1); },
    // 땅이 아니라 길 높이에 놓는다: 물가의 턱, 물속까지 내려간 옹벽 앞면, 턱 위의 기둥과 줄 둘
    quay: (s, e, l) => { const on = (x: number, y: number) => { const p = route.offset(x, l); return V3(p.x, p.y + y, p.z); }; put(s, '#a2846a').add(on(s, -0.12), on(e, -0.12), 0.5, 0.46); put(s, '#837d71').add(on(s, -3), on(e, -3), 0.4, 5.4); put(s, '#77787a').add(on(s, 0.1), on(s, 1.04), 0.1); for (const h of [0.52, 0.9]) put(s, '#4e4c48').add(on(s, h), on(e, h), 0.02); },
    pipe: (s, e, l) => { post(s, l, 0.9, 0.13, '#c9a227'); for (const h of [0.45, 0.76]) bar(s, e, l, h, 0.07, '#d5d7d6'); },
    'band-rope': (s, e, l) => { post(s, l, 0.84, 0.17, '#7b8285'); for (const h of [0.16, 0.42, 0.68]) { put(s, '#5a6062').add(at(s, l, h - 0.035), at(s, l, h + 0.035), 0.2); bar(s, e, l + 0.09, h, 0.018, '#6f7270'); } },
    marker: (s, e, l, h) => { if (h) bar(s, e, l, h, 0.014, '#b9b7ae'); post(s, l, 0.72, 0.13, '#d2d1c9'); put(s, '#c99a1c').add(at(s, l, 0.7), at(s, l, 0.83), 0.15); },
    // 113번: 콘크리트 턱 위의 검은 관 난간
    'ball-rail': (s, e, l) => { post(s, l, 1.36, 0.13, '#25272a'); for (const h of [1.2, 1.28]) bar(s - 0.081, s + 0.081, l, h, 0.162, '#c9a227', 0.035); const p = at(s, l, 1.45); put(s, '#2d2f32').add(p.clone().setY(p.y - 0.07), p.clone().setY(p.y + 0.07), 0.13); for (const h of [0.2, 0.45, 0.7, 0.95, 1.2]) bar(s, e, l, h, 0.062, 'o#2b2e32'); },
    // 114번: 짙은 살 난간. 위와 안쪽에 노란 관을 둘렀다
    'yellow-bars': (s, e, l) => { const k = l < 0 ? 0.14 : -0.14; post(s, l, 1.02, 0.17, '#3a302b'); for (const h of [0.14, 0.93]) bar(s, e, l, h, 0.05, '#40352f'); for (let q = 0.24; q < e - s; q += 0.2) put(s, '#3a302b').add(at(s + q, l, 0.14), at(s + q, l, 0.93), 0.045); bar(s, e, l, 1.03, 0.06, '#c48f1f'); bar(s, e, l + k, 1.27, 0.07, '#d19a22'); put(s, '#3a302b').add(at(s, l, 1.0), at(s, l + k, 1.26), 0.05); },
    // 땅이 조금 꺼져도 뜨지 않게 밑을 땅속까지 내린다
    barrier: (s, e, l, _h, l1 = l) => { const u = Math.min(e, s + 2.95), m = l + ((l1 - l) * (u - s)) / (e - s || 1); if (u - s < 0.6) return; bar(s, u, l, 0.12, 0.44, '#dba51f', 0.96, m); bar(s - 0.006, u + 0.006, l, 0.4, 0.455, '#e6e3da', 0.13, m); },
    seawall: (s, e, l, _h, l1 = l) => { const on = (x: number, m: number, y: number) => { const p = route.offset(x, m); return V3(p.x, p.y + y, p.z); }; put(s, '#8f897c').add(on(s, l, -2.86), on(e, l1, -2.86), 0.4, 5.6); put(s, '#b5b0a4').add(on(s, l, 0.04), on(e, l1, 0.04), 0.5, 0.22); },
    'bridge-side': (s, e, l, h) => { const on = (x: number, m: number, y: number) => { const p = route.offset(x, m); return V3(p.x, p.y + y, p.z); }; put(s, '#8b867b').add(on(s, l, -0.5), on(e, l, -0.5), 0.36, 1.1); put(s, '#a7a296').add(on(s, l, 0.08), on(e, l, 0.08), 0.34, 0.2); if (h && Math.floor(s / 28) !== Math.floor((s + 4) / 28)) { put(s, '#7d786e').add(on(s, l - 0.2, -1.35), on(s, l + h + 0.2, -1.35), 1.1, 0.8); for (const u of [0.2, 0.8]) put(s, '#857f74').add(on(s, l + h * u, -1.7), on(s, l + h * u, -8), 1); } },
    plat: (s, e, l) => { bar(s, e, l, 0.05, 0.22, '#b9b7ae', 1.3); },
    'twin-curb': (s, e, l) => { for (const u of [-0.29, 0.29]) bar(s, e, l + u, 0.09, 0.2, '#a9aaa8', 0.34); bar(s, e, l, 0.03, 0.08, '#4a4a49', 0.3); },
    'yellow-kerb': (s, e, l) => { bar(s, e, l, 0.06, 0.3, '#cf9a18', 0.2); },
    // 115~123번: 밝은 콘크리트 턱, 회색 기둥에 줄 넷, 노랑·검정 말뚝(쇠사슬이 있는 것과 낮은 것), 노란 머리 기둥의 가드레일, 나무 기둥에 흰 줄 둘, 야구장의 초록 그물, 운동장 둘레의 기둥
    kerb: (s, e, l) => { bar(s, e, l, 0.02, 0.36, '#c3c2ba', 0.3); bar(s, e, l - Math.sign(l) * 0.181, 0.03, 0.012, '#bdbdb8', 0.27); put(s, '#8b887e').add(at(s, l - 0.182, 0.174), at(s, l + 0.182, 0.174), 0.014, 0.008); },
    'four-rope': (s, e, l) => { post(s, l, 1.42, 0.17, 'o#a2aaad'); put(s, 'o#8a9194').add(at(s, l, 1.42), at(s, l, 1.46), 0.19); put(s, '#8a8c88').add(at(s, l, 0), at(s, l, 0.03), 0.34); for (const h of [0.34, 0.68, 1.02, 1.34]) { bar(s, e, l, h, 0.022, '#8f9496'); put(s, 'o#5c6264').add(at(s, l, h - 0.02), at(s, l, h + 0.02), 0.182); } },
    tiger: (s, e, l, _h, l1) => { for (let i = 0; i < 6; i++) put(s, i % 2 ? 'o#232322' : 'o#e0b21c').add(at(s, l, i * 0.135 - (i ? 0 : 0.2)), at(s, l, (i + 1) * 0.135), 0.17); put(s, '#a29e92').add(at(s, l, -0.05), at(s, l, 0.03), 0.3); const L1 = l1 ?? l, m = at((s + e) / 2, (l + L1) / 2, 0.5); put(s, '#77756c').add(at(s, l, 0.68), m, 0.024); put(s, '#77756c').add(m, at(e, L1, 0.68), 0.024); },
    'tiger-low': (s, _e, l) => { for (let i = 0; i < 4; i++) put(s, i % 2 ? 'o#232322' : 'o#e0b21c').add(at(s, l, i * 0.13 - (i ? 0 : 0.2)), at(s, l, (i + 1) * 0.13), 0.17); },
    'cap-guard': (s, e, l) => { const k = Math.sign(l); post(s, l, 0.9, 0.14, 'o#a9aeae'); put(s, 'o#d9a71c').add(at(s, l, 0.76), at(s, l, 0.85), 0.146); sheet(s, e, l + k * 0.13, 0.25, 0.52, k, '#868f94'); },
    'low-post': (s, e, l) => { post(s, l, 0.74, 0.13, '#3b322b'); for (const h of [0.2, 0.42, 0.64]) bar(s, e, l, h, 0.018, '#7d7c74'); },
    'dark-rope': (s, e, l, h = 1.2) => { post(s, l, h, 0.12, 'o#2f3130'); put(s, 'o#c9a227').add(at(s, l, h - 0.14), at(s, l, h - 0.05), 0.126); for (const k of [0.27, 0.56, 0.86]) bar(s, e, l, h * k, 0.016, '#8b8d89'); },
    // 149~155번: 때 묻은 좁은 콘크리트 턱
    'grey-kerb': (s, e, l, _h, l1 = l) => { bar(s, e, l, 0.02, 0.17, '#989488', 0.24, l1); put(s, '#6f6b61').add(at(s, l - 0.086, 0.142), at(s, l + 0.086, 0.142), 0.012, 0.006); },
    // 156~169번: 둑 밑의 옅은 하늘빛 콘크리트 턱
    'pale-kerb': (s, e, l) => { bar(s, e, l, 0.06, 0.2, '#a3b5b3', 0.34); put(s, '#7d8b88').add(at(s, l - 0.101, 0.232), at(s, l + 0.101, 0.232), 0.012, 0.006); },
    song: (s, e, l, say) => { const E = STEEL[0], N = STEEL[1]; post(s, l, 0.98, 0.058, `o${E}`); put(s, 'o#d9a71c').add(at(s, l, 0.98), at(s, l, 1.07), 0.1); const a = s + 0.1, b = e - 0.1; for (const h of [0.14, 0.94]) bar(a, b, l, h, h > 0.5 ? 0.04 : 0.03, `o${E}`); for (const q of [a, b]) put(s, `o${E}`).add(at(q, l, 0.02), at(q, l, 0.94), 0.034); if (e - s < 1.5) return;
      for (const q of [0.4, 0.62, 1.38, 1.6]) put(s, N).add(at(s + q, l, 0.14), at(s + q, l, q > 0.5 && q < 1.5 ? 0.7 : 0.94), 0.022); bar(s + 0.62, s + 1.38, l, 0.7, 0.022, N); const ring = (c: number, y: number, r: number) => { for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2, u = ((i + 1) / 14) * Math.PI * 2; put(s, N).add(at(s + c + Math.cos(t) * r, l, y + Math.sin(t) * r), at(s + c + Math.cos(u) * r, l, y + Math.sin(u) * r), 0.024); } }; ring(0.8, 0.33, 0.16); ring(1.2, 0.33, 0.16); for (const [x0, y0, x1, y1] of [[0.8, 0.33, 0.94, 0.54], [0.94, 0.54, 1.12, 0.5], [1.12, 0.5, 1.2, 0.33], [0.94, 0.54, 1.02, 0.34], [1.02, 0.34, 1.12, 0.5]]) put(s, N).add(at(s + x0, l, y0), at(s + x1, l, y1), 0.022); ring(0.25, 0.54, 0.11); ring(1.75, 0.54, 0.11);
      const j = Math.floor(s / 2) % 3, k = say !== undefined ? say : l < 0 ? (2 * j + 1) % 3 : (j + 1) % 3, id = `${Math.floor(s / 100)}|${k}`, list = slates.get(id) ?? []; slates.set(id, list); const w = -Math.sign(l) * 0.02, c = [at(s + (l < 0 ? 0.64 : 1.36), l + w, 0.72), at(s + (l < 0 ? 1.36 : 0.64), l + w, 0.72), at(s + (l < 0 ? 1.36 : 0.64), l + w, 0.91), at(s + (l < 0 ? 0.64 : 1.36), l + w, 0.91)]; list.push(c); },
    'high-net': (s, e, l, h = 6.5) => { post(s, l, h, 0.17, 'o#9da2a2'); put(s, 'o#c9a227').add(at(s, l, 0), at(s, l, 0.32), 0.176); nets.push([at(s, l, 0.02), at(e, l, 0.02), at(e, l, h), at(s, l, h), e - s, h]); bar(s, e, l, h - 0.03, 0.022, '#8f9696'); put(s, '#a7a498').add(at(s - 0.85, l - 0.2, 0.0), at(s + 0.45, l - 0.2, 0.0), 0.95, 0.24); put(s, '#c9ccca').add(at(s, l, h), at(s + 4.6, l + 1.6, 0.1), 0.02); },
    // 113번 찻길 가: 기둥 앞에 댄 물결 철판
    'wave-guard': (s, e, l, h) => { const k = -Math.sign(l), y = h ?? 0; post(s, l, 0.74 + y, 0.13, '#8d9395'); sheet(s, e, l + k * 0.13, 0.38 + y, 0.34, k, '#b4babc'); },
    'timber-rope': (s, e, l) => { post(s, l, 1.0, 0.15, 'o#55311f'); for (const h of [0.45, 0.82]) { const m = at((s + e) / 2, l, h - 0.05); put(s, '#e2e2db').add(at(s, l, h), m, 0.026); put(s, '#e2e2db').add(m, at(e, l, h), 0.026); } },
    'ball-net': (s, e, l, h = 6.9, l1 = l) => { post(s, l, h, 0.2, 'o#2f6b4c'); for (let y = 0.3; y <= h; y += 0.3) bar(s, e, l, y, 0.012, '#6fb39d', 0.012, l1); for (let q = 0.3; q < e - s; q += 0.3) { const u = l + ((l1 - l) * q) / (e - s); put(s, '#6fb39d').add(at(s + q, u, 0.1), at(s + q, u, h), 0.012); } bar(s, e, l, h - 0.05, 0.03, '#3d6f58', 0.03, l1); },
    // 125·127번: 꽃 모양으로 굽은 흰 살 난간, 화단의 덩굴장미, 화단 밖 통나무 턱과 낮은 통나무 난간, 운동장의 높은 그물
    lace: (s, e, l) => { post(s, l, 0.98, 0.05, 'o#dfe4e9'); for (const h of [0.1, 0.6, 0.86]) bar(s, e, l, h, 0.016, '#dfe4e9'); const n = 6, d = (e - s) / n; for (let i = 0; i < n; i++) { const a = s + i * d, m = a + d / 2; put(s, '#dfe4e8').add(at(m, l, 0.1), at(m, l, 0.6), 0.008); put(s, '#dfe4e8').add(at(a, l, 0.36), at(m, l, 0.1), 0.007); put(s, '#dfe4e8').add(at(a, l, 0.36), at(m, l, 0.6), 0.007); put(s, '#dfe4e8').add(at(m, l, 0.6), at(a + d, l, 0.86), 0.008); put(s, '#dfe4e8').add(at(m, l, 0.86), at(a, l, 0.6), 0.008); } },
    // 장미: 덤불 윗면에 서너 송이씩 모여 핀다. h 는 덤불 윗면의 높이, 꽃 지름은 5~8cm
    roses: (s, _e, l, h = 0.4) => { const R = (n: number) => { const v = Math.sin(s * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; for (let g = 0; g < 8; g++) { const x0 = s + R(g) * 2.2, u0 = l + (R(g + 20) - 0.5) * 0.5, y0 = h - 0.06 + R(g + 40) * 0.12, c = R(g + 80), hue = c < 0.4 ? 's#a81f33' : c < 0.78 ? 's#c84a72' : 's#d9a0ae'; for (let i = 0; i < 2 + R(g + 60) * 3; i++) { const q = g * 7 + i, x = x0 + (R(q + 100) - 0.5) * 0.3, u = u0 + (R(q + 200) - 0.5) * 0.22, y = y0 + (R(q + 300) - 0.5) * 0.12, k = 0.05 + R(q + 400) * 0.03; put(s, hue).add(at(x, u, y), at(x + (R(q + 500) - 0.5) * k, u + (R(q + 600) - 0.5) * k, y + k * 0.7), k); } } },
    // 132번 주차장 가의 이동식 울타리: 둥근 관 틀과 검은 받침
    'frame-net': (s, e, l) => { const a = s + 0.06, b = e - 0.06, c = 'o#a9aeaf'; for (const x of [a, b]) { put(s, c).add(at(x, l, 0.02), at(x, l, 1.12), 0.042); put(s, '#262726').add(at(x, l - 0.2, 0.05), at(x, l + 0.2, 0.05), 0.22, 0.1); } for (const h of [0.18, 1.16]) put(s, c).add(at(a + (h > 1 ? 0.05 : 0), l, h), at(b - (h > 1 ? 0.05 : 0), l, h), 0.042); for (let y = 0.28; y < 1.14; y += 0.1) bar(a, b, l, y, 0.005, '#8f9596'); for (let q = 0.1; q < b - a; q += 0.1) put(s, '#8f9596').add(at(a + q, l, 0.18), at(a + q, l, 1.14), 0.005); },
    'log-edge': (s, e, l) => { bar(s, e, l, 0.12, 0.13, 'o#8f867a'); post(s, l, 0.24, 0.12, 'o#7d5a45'); },
    'log-rail': (s, e, l) => { post(s, l, 0.72, 0.1, 'o#3c342e'); bar(s, e, l, 0.56, 0.07, 'o#453c35'); bar(s, e, l, 0.28, 0.05, 'o#453c35'); },
    'wide-net': (s, e, l, h = 3) => { post(s, l, h, 0.08, 'o#565b58'); bar(s, e, l, h, 0.04, '#565b58'); for (let y = 0.25; y < h; y += 0.25) bar(s, e, l, y, 0.011, '#4d5250'); for (let q = 0.25; q < e - s; q += 0.25) put(s, '#4d5250').add(at(s + q, l, 0.1), at(s + q, l, h), 0.011); },
    // 129번 검은 골판 턱, 136번 콘크리트 턱 위의 철망(왼쪽 밝은 기둥, 오른쪽 짙은 기둥), 137번 짙은 철망, 139번 회색 기둥과 철선, 붉은 봉
    'rib-wall': (s, e, l) => { for (const [h, w] of [[0.02, 0.1], [0.13, 0.15], [0.24, 0.1], [0.35, 0.15], [0.46, 0.1]]) bar(s, e, l, h, w, '#4a4c4c', 0.11); },
    mesh: (s, e, l, h = 2) => { const c = l < 0 ? '#686e70' : '#4d5255'; bar(s, e, l, 0.12, 0.24, '#98948a', 0.5); post(s, l, h, 0.09, `o${c}`); for (let y = 0.45; y <= h; y += 0.2) bar(s, e, l, y, 0.008, c); for (let q = 0.12; q < e - s; q += 0.12) put(s, c).add(at(s + q, l, 0.36), at(s + q, l, h), 0.007); },
    'mesh-dark': (s, e, l, h = 1.85) => { post(s, l, h, 0.075, 'o#2c302e'); for (let y = 0.12; y <= h; y += 0.21) bar(s, e, l, y, 0.012, '#333836'); for (let q = 0.13; q < e - s; q += 0.13) put(s, '#333836').add(at(s + q, l, 0.1), at(s + q, l, h), 0.01); },
    'post-wire': (s, e, l) => { post(s, l, 1.36, 0.1, 'o#8b8f8e'); if (Math.round(s / 4.4) % 2) put(s, 'o#d6a41f').add(at(s, l, 1.18), at(s, l, 1.32), 0.106); for (const h of [0.35, 0.65, 0.95, 1.22]) bar(s, e, l, h, 0.014, '#a2a5a2'); },
    'cone-red': (s, _e, l) => { post(s, l, 0.78, 0.085, 'o#93412f'); put(s, 'o#6d3226').add(at(s, l, 0), at(s, l, 0.04), 0.2); for (const h of [0.42, 0.58, 0.7]) put(s, 'o#c9c2b4').add(at(s, l, h), at(s, l, h + 0.06), 0.09); },
    poles: (s, e, l) => { post(s, l, 3.5, 0.13, '#9a9f9f'); for (const h of [0.3, 3.4]) bar(s, e, l, h, 0.02, '#a9adad'); },
    'green-fence': (s, e, l) => { post(s, l, 0.85, 0.05, '#4c6a5a'); for (const h of [0.2, 0.5, 0.82]) bar(s, e, l, h, 0.03, '#557463'); },
    'ring-rope': (s, e, l) => { post(s, l, 1.18, 0.12, '#dcdcd8'); for (const h of [0.32, 0.56, 0.8, 1.02]) { put(s, '#c9cac6').add(at(s, l, h - 0.03), at(s, l, h + 0.03), 0.17); bar(s, e, l, h, 0.02, '#a3a5a1'); } },
    // 낮은 벽 위: 벽 뒤 땅이 다 오를 때까지를 덮는 판과, 벽 위에 선 두 줄 관 난간
    terrace: (s, e, l, h = 1.2) => { const sd = Math.sign(l); bar(s, e, l + sd * 1.45, h - 0.02, 3, '#a19b8d', 0.1); put(s, '#8f9293').add(at(s, l + sd * 0.12, h), at(s, l + sd * 0.12, h + 1.05), 0.06); for (const v of [0.55, 1.03]) bar(s, e, l + sd * 0.12, h + v, 0.042, '#a3a6a7'); },
    stub: (s, _e, l) => { post(s, l, 0.7, 0.12, '#2a2a29'); put(s, '#d8a818').add(at(s, l, 0.52), at(s, l, 0.62), 0.128); },
    rope: (s, e, l) => { post(s, l, 1.06, 0.105, '#55534e'); put(s, '#c2a24a').add(at(s, l, 1.0), at(s, l, 1.07), 0.112); for (const h of [0.26, 0.5, 0.74, 0.97]) bar(s, e, l, h, 0.016, '#77756f'); },
    'white-rope': (s, e, l) => { post(s, l, 1.1, 0.14, '#d9d9d3'); for (const h of [0.35, 0.62, 0.92]) bar(s, e, l, h, 0.022, '#a3a5a1'); },
    chain: (s, e, l) => { post(s, l, 1.05, 0.17, '#2c2b2a'); for (const [h, sag] of [[0.92, 0.3], [0.55, 0.26]]) for (let i = 0; i < 8; i++) { const c = (t: number) => at(s + (e - s) * t, l, h - sag * 4 * t * (1 - t)); put(s, '#6d6f6d').add(c(i / 8), c((i + 1) / 8), 0.035); } },
    stake: (s, e, l) => { post(s, l, 0.95, 0.12, '#5d5347'); bar(s, e, l, 0.6, 0.02, '#8f8f88'); },
    stout: (s, e, l) => { post(s, l, 1.12, 0.2, '#63625e'); for (const h of [0.36, 0.66, 0.96]) bar(s, e, l, h, 0.1, '#7b7a75'); },
    metal: (s, e, l) => { for (const o of [0, 0.22]) post(s + o, l, 1.12, 0.08, '#77797a'); bar(s, e, l, 1.08, 0.06, '#8d9091'); for (const h of [0.3, 0.55, 0.8]) bar(s, e, l, h, 0.03, '#8d9091'); },
    black: (s, e, l) => { post(s, l, 1.2, 0.09, '#2c2c2c'); for (const h of [0.25, 0.5, 0.75, 1.0, 1.2]) bar(s, e, l, h, 0.05, '#2c2c2c'); },
    bars: (s, e, l) => { post(s, l, 1.2, 0.1, '#47392f'); bar(s, e, l, 1.18, 0.08, '#47392f'); bar(s, e, l, 0.15, 0.05, '#47392f'); for (let q = 0.18; q < e - s; q += 0.18) put(s, '#47392f').add(at(s + q, l, 0.15), at(s + q, l, 1.16), 0.025); },
    silver: (s, e, l) => { post(s, l, 1.15, 0.1, '#b9bdbd'); put(s, '#d9b544').add(at(s, l, 1.15), at(s, l, 1.24), 0.1); for (const h of [0.18, 0.9, 1.08]) bar(s, e, l, h, 0.04, '#c2c6c6'); for (let q = 0.25; q < e - s; q += 0.25) put(s, '#c2c6c6').add(at(s + q, l, 0.18), at(s + q, l, 0.9), 0.022); },
    block: (s, _e, l) => { bar(s, s + 1.1, l, 0.28, 0.42, '#dba51f', 0.56); bar(s + 0.02, s + 1.08, l, 0.4, 0.43, '#e6e3da', 0.16); },
    cone: (s, _e, l) => { post(s, l, 0.75, 0.09, '#c9532a'); for (const h of [0.32, 0.55]) put(s, '#e8e5dc').add(at(s, l, h), at(s, l, h + 0.08), 0.1); },
    retain: (s, e, l, h = 3) => { const n = Math.max(1, Math.round(h / 0.9)); for (let i = 0; i < n; i++) bar(s, e, l, ((i + 0.5) * h) / n - 0.3, 0.5 + (i % 2) * 0.03, '#b7b2a6', h / n - 0.05); bar(s, e, l, h / 2 - 0.3, 0.42, '#7d786d', h + 0.5); bar(s, e, l, h - 0.18, 0.66, '#c2beb3', 0.24); },
    wire: (s, e, l) => { for (const o of [0, 0.13]) post(s + o, l, 1.08, 0.06, '#47433c'); post(s + 1.1, l, 1.06, 0.028, '#4d4942'); bar(s, e, l, 1.12, 0.07, '#7c5b49', 0.055); for (const h of [0.2, 0.4, 0.6, 0.8, 0.96]) bar(s, e, l, h, 0.011, '#5f5c55'); },
    gate: (s, e, l) => { post(s, l, 1.2, 0.13, '#56524b'); put(s, '#c2a24a').add(at(s, l, 1.18), at(s, l, 1.24), 0.135); for (const o of [0.3, 2.9]) post(s + o, l, 1.1, 0.07, '#4f4a42'); for (const h of [0.42, 0.74, 1.06]) bar(s + 0.3, Math.min(e, s + 2.9), l, h, 0.05, '#655d52'); },
    'green-rope': (s, e, l) => { post(s, l, 0.95, 0.15, '#474f45'); for (const h of [0.35, 0.58, 0.82]) { const m = at((s + e) / 2, l, h - 0.1); put(s, '#c9c8c0').add(at(s, l, h), m, 0.026); put(s, '#c9c8c0').add(m, at(e, l, h), 0.026); } },
    'low-rope': (s, e, l) => { post(s, l, 0.34, 0.05, '#dcdcd4'); bar(s, e, l, 0.3, 0.014, '#e4e4dc'); },
    lowwall: (s, e, l, h = 0.72) => { bar(s, e, l, h / 2 - 0.2, 0.26, '#7a7972', h + 0.36); bar(s, e, l + Math.sign(l) * 0.2, h + 0.03, 0.055, '#a4a7a6'); post(s + 1, l + Math.sign(l) * 0.2, h + 0.02, 0.09, '#7f8281'); },
    curb: () => {}, // hangang-banks.ts 가 한 줄로 잇는다
    net: (s, e, l, h = 1.9) => { post(s, l, h, 0.08, '#7d8283'); for (let y = 0.15; y <= h; y += 0.35) bar(s, e, l, y, 0.018, '#7d8283'); for (let q = 0.18; q < e - s; q += 0.18) put(s, '#7d8283').add(at(s + q, l, 0.12), at(s + q, l, h - 0.05), 0.012); },
    glass: (s, e, l, h = 2.4) => { post(s, l, h, 0.12, '#7c8486'); bar(s, e, l, h / 2 + 0.4, 0.04, '#9db4b6', h - 0.9); bar(s, e, l, 0.35, 0.24, '#a8a398', 0.8); },
  };
  /** 색 앞에 o 를 적은 것은 네모 대신 둥근 관으로, s 를 적은 것은 둥근 알로 그린다 */
  if (pace.due) await pace.rest(); const bead = roseHead(), speck = new THREE.OctahedronGeometry(0.55), pipe = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2);
  if (pace.due) await pace.rest(); for (const q of d.rails) { if (pace.due) await pace.rest(); level = !!q.level; const g = q.tall ? 2 : step[q.style]; for (let s = q.from; s < Math.min(q.to, L); s += g) { if (pace.due) await pace.rest(); const e = Math.min(s + g, q.to, L); draw[q.style](s, e, q.edge ? pick(q.edge, s) : q.lat, q.tall ? pick(q.tall, (s + e) / 2) : q.h, q.edge && pick(q.edge, e)); } }
  if (pace.due) await pace.rest(); for (const [k, list] of slates) { if (pace.due) await pace.rest(); const pos: number[] = [], uv: number[] = []; for (const c of list) for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(c[i].x, c[i].y, c[i].z); uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: slogan(SLOGANS[+k.split('|')[1]]), roughness: 0.6, metalness: 0, side: THREE.DoubleSide })); m.receiveShadow = true; group.add(m); }
  // 높은 그물: 마름모 눈을 그린 투명한 그림 한 장
  if (pace.due) await pace.rest(); if (nets.length) { const map = netTexture(), m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }), pos: number[] = [], uv: number[] = []; for (const q of nets) for (const i of [0, 1, 2, 0, 2, 3]) { const v = q[i] as THREE.Vector3; pos.push(v.x, v.y, v.z); uv.push(i === 1 || i === 2 ? q[4] / NET : 0, i > 1 ? q[5] / NET : 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); group.add(new THREE.Mesh(g, m)); }
  if (pace.due) await pace.rest(); for (const [k, pos] of plates) { if (pace.due) await pace.rest(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ color: k.split('|')[1], roughness: 0.62, metalness: 0, side: THREE.DoubleSide }), 0.4)); m.castShadow = m.receiveShadow = true; group.add(m); }
  /** 글귀판 난간의 가는 살: 굵은 관이나 옆 토막에 끝이 묻혀 보이지 않는 마개를 뺀 네모 막대 */
  if (pace.due) await pace.rest(); const rod = new THREE.BoxGeometry(1, 1, 1); rod.setIndex([...(rod.index!.array as Uint16Array)].slice(0, 24)); rod.clearGroups();
  if (pace.due) await pace.rest(); for (const [k, b] of cells) { if (pace.due) await pace.rest(); const c = k.split('|')[1], m = b.build(weathered(new THREE.MeshStandardMaterial({ color: c.replace(/^[os]/, ''), roughness: STEEL.includes(c.replace(/^o/, '')) ? 0.3 : 0.78, metalness: STEEL.includes(c.replace(/^o/, '')) ? 0.92 : 0 }), 0.5)); if (c[0] !== '#') { m.geometry.dispose(); m.geometry = (c[0] === 'o' ? pipe : bead) as unknown as typeof m.geometry; } if (c === STEEL[1]) for (const q of [m, ...m.children] as THREE.InstancedMesh[]) q.geometry = rod;
    // 많은 묶음은 120m 칸으로 나뉘어 첫 칸이 나머지를 거느린다(BeamBatch). 멀면 끄는 것은 칸마다 건다
    for (const q of [m, ...m.children] as THREE.InstancedMesh[]) { q.computeBoundingSphere(); reach(q, c[0] === 's' ? 4 : c === '#dfe4e8' ? 35 : busy.has(c) ? 90 : 450); } group.add(m);
    // 장미는 바로 옆에서만 둥글게, 그 밖에서는 팔면체로 그린다
    if (c[0] === 's') { m.castShadow = false; const f = new THREE.InstancedMesh(speck, m.material, m.count), n = m.count; f.instanceMatrix = m.instanceMatrix; f.boundingSphere = m.boundingSphere; f.receiveShadow = m.receiveShadow; const q = m.boundingSphere!; f.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements, d = Math.hypot(e[12] - q.center.x, e[14] - q.center.z) - q.radius; f.count = d > 4 && d < 60 ? n : 0; }; f.onAfterRender = () => { f.count = n; }; group.add(f); } }
  // 가로등: 회색 기둥 위에서 길 쪽으로 뻗은 팔 하나
  if (pace.due) await pace.rest(); const parts = new Map<number, THREE.BufferGeometry[]>(), place = (s: number, l: number, g: THREE.BufferGeometry[], turn = 0) => { const p = route.offset(s, l), m = T(p.x, Y(s, l) - 0.05, p.z, Math.atan2(-p.tx, -p.tz) + turn), k = Math.floor(s / 125); parts.set(k, [...(parts.get(k) ?? []), ...g.map((q) => q.applyMatrix4(m))]); };
  if (pace.due) await pace.rest(); for (const q of d.lamps) for (let s = q.from; s < q.to; s += q.gap) { if (route.isBridge(s)) continue; const k = -Math.sign(q.lat) * (q.out ? -1 : 1);
    if (q.road !== undefined) { const p = route.offset(s, q.lat), y = q.road + p.y - Y(s, q.lat); place(s, q.lat, roadLamp(y, q.twin ? [1, -1] : [-k])); continue; } const H = q.h ?? 6.4; place(s, q.lat, pathLamp(H, k, !!q.bands)); }
  if (pace.due) await pace.rest(); const ink = new Map<string, THREE.Material>(), signMat = new Map<string, THREE.Material>(), signs = (k: 'bike' | '20' | 'noped') => { let m = signMat.get(k); if (!m) signMat.set(k, (m = new THREE.MeshStandardMaterial({ map: roundSign(k), roughness: 0.55, metalness: 0 }))); return m; };
  if (pace.due) await pace.rest(); for (const q of d.props) { if (pace.due) await pace.rest(); 
    const g = prop[q.type](field.water - Y(q.s, q.lat), q.h, q.color, q.run); if (q.k) g.forEach((x) => x.scale(q.k!, q.k!, q.k!)); place(q.s, q.lat, g, (q.turn ?? 0) * Math.PI / 180);
    if (q.type === 'lot-sign') { const p = route.offset(q.s, q.lat), m = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.58), new THREE.MeshStandardMaterial({ map: lotSign(), roughness: 0.6, metalness: 0 })); m.applyMatrix4(T(p.x, Y(q.s, q.lat) - 0.05, p.z, Math.atan2(-p.tx, -p.tz)).multiply(T(0, 3.1, 0.15))); group.add(m); }
    if (q.type === 'gate-sign') { const p = route.offset(q.s, q.lat), m = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 0.9), new THREE.MeshStandardMaterial({ map: gateSign('반포나들목', '(고속터미널)'), roughness: 0.6, metalness: 0 })); m.applyMatrix4(T(p.x, Y(q.s, q.lat) - 0.05, p.z, Math.atan2(-p.tx, -p.tz) + (q.turn ?? 0) * Math.PI / 180).multiply(T(0, 2.6, 0.05))); group.add(m); }
    if (q.type === 'bridge-sign') { const p = route.offset(q.s, q.lat), m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.78), new THREE.MeshStandardMaterial({ map: bridgeSign(), roughness: 0.6, metalness: 0 })); m.applyMatrix4(T(p.x, Y(q.s, q.lat) - 0.05, p.z, Math.atan2(-p.tx, -p.tz) + (q.turn ?? 0) * Math.PI / 180).multiply(T(0, q.h ?? 6, 0.05))); group.add(m); }
    for (const [kind, x, y, z, r] of faces[q.type] ?? []) { const p = route.offset(q.s, q.lat), m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), signs(kind)); m.applyMatrix4(T(p.x, Y(q.s, q.lat) - 0.05, p.z, Math.atan2(-p.tx, -p.tz) + (q.turn ?? 0) * Math.PI / 180).multiply(T(x, q.type === 'sign20' && q.h ? q.h : y, z))); m.receiveShadow = true; group.add(m); } }
  if (pace.due) await pace.rest(); for (const [i, y] of (d.yards ?? []).entries()) { if (pace.due) await pace.rest(); const W = yardWorld(y); for (const q of y.props ?? []) { const [x, z] = W(q.d, q.l), h = route.nearest(x, z, 16), lay = h && Math.abs(h.lateral) < route.flat(h.s, h.lateral) ? h.y : field.height(x, z), g = prop[q.type as keyof typeof prop](field.water - lay, q.h, q.color); if (q.k) g.forEach((e) => e.scale(q.k!, q.k!, q.k!)); const m = T(x, lay - 0.05, z, (-y.dir + (q.turn ?? 0)) * Math.PI / 180); parts.set(-1 - i, [...(parts.get(-1 - i) ?? []), ...g.map((e) => e.applyMatrix4(m))]); } }
  // 짧은 줄과 막대는 재질과 100m 칸마다 한 덩이로 묶는다. 하나씩 그리면 줄무늬가 많은 자리에서 그리는 횟수가 크게 는다
  if (pace.due) await pace.rest(); const packs = new Map<string, { mat: THREE.Material; list: THREE.BufferGeometry[] }>(), pack = (g: THREE.BufferGeometry, mat: THREE.Material, s: number) => { const k = `${mat.uuid}|${Math.floor(s / 100)}`, q = packs.get(k); if (q) q.list.push(g); else packs.set(k, { mat, list: [g] }); };
  // 노면 글씨: 길의 굽이와 기울기를 따라 넷으로 나눈 띠에 그린다
  // 길 밖의 찻길이나 덧깐 바닥에 그리는 건널목 줄은 이 자리까지 깐 바닥의 높이를 찾아 붙인다
  if (pace.due) await pace.rest(); const lows = (d.marks ?? []).filter((q) => q.low).map((q) => route.offset(q.s, q.lat)), laid = new Floor(); if (lows.length) for (const m of group.children as THREE.Mesh[]) if (m.isMesh && m.userData.floor) laid.pave({ position: m.geometry.attributes.position.array, index: m.geometry.index?.array ?? null }, (x, z) => lows.some((c) => Math.hypot(c.x - x, c.z - z) < 90));
  if (pace.due) await pace.rest(); const onLaid = (x: number, z: number) => { const h = field.height(x, z); return laid.paved(x, z, h, 0.6) ?? h; };
  if (pace.due) await pace.rest(); for (const q of d.marks ?? []) { if (pace.due) await pace.rest(); const n = Math.max(4, Math.ceil(q.l / 0.8)), pos: number[] = [], uv: number[] = [], idx: number[] = []; const c = /* 폭이 넓은 턱은 바닥을 따라 휘도록 옆으로도 나눈다 */ q.text === 'hump-y' ? Math.max(1, Math.ceil(q.w / 1.2)) : 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= c; j++) { const e = (2 * j) / c - 1, s = q.s + (i / n - 0.5) * q.l, l = q.lat + (e * q.w) / 2, p = route.offset(s, l), v = i / n, u = (e + 1) / 2; pos.push(p.x, (q.low && (l < route.edge(s)[0] || l > route.edge(s)[1]) ? onLaid(p.x, p.z) + 0.012 : Math.abs(l) < route.flat(s, l) ? p.y : field.height(p.x, p.z) + 0.15) + 0.012 + (q.up ?? 0), p.z); uv.push(q.turn ? 1 - u : u, q.turn ? 1 - v : v); }
    for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) { const k = i * (c + 1) + j, v = k + c + 1; idx.push(k, k + 1, v, k + 1, v + 1, v); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const key = `${q.text}|${(q.l / q.w).toFixed(1)}|${q.color}|${q.wear}`; let mt = ink.get(key); if (!mt) ink.set(key, (mt = new THREE.MeshStandardMaterial({ map: roadMark(q.text, q.l / q.w, q.color ?? '#cfcbc0', q.wear ?? 0.35), transparent: true, depthWrite: false, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }))); pack(g, mt, q.s); }
  if (pace.due) await pace.rest(); const paintMat = Object.fromEntries(([['white', '#bdbab0'], ['yellow', '#c3a042'], ['sky', '#8fb3cc'], ['worn', '#96705a'], ['tar', '#59595b'], ['maroon', '#6b4242'], ['amber', '#d08a2c']] as const).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })])) as unknown as Record<HanLineDef['color'], THREE.Material>; Object.assign(paintMat.worn, { transparent: true, opacity: 0.55, depthWrite: false });
  if (pace.due) await pace.rest(); if (d.yards?.length) await buildYards(pace, d.yards, field, paving, skinOf, paintMat, group);
  await gateRest(pace, field, group); if (pace.due) await pace.rest();
  // 새로 깐 짙은 차로(tar)는 아스팔트를 켠 구간에서 새 아스팔트로 그린다
  if (pace.due) await pace.rest(); let fresh: THREE.Material | null = null; const newLane = () => { if (!fresh) { fresh = pavingMaterial(ground, noise); Object.assign(fresh, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); } return fresh; };
  // 노면에 그은 줄
  if (pace.due) await pace.rest(); const faded = new Map<string, THREE.Material>(), inkOf = (q: { color: HanLineDef['color']; fade?: number }) => { if (q.fade === undefined) return paintMat[q.color]; const k = `${q.color}${q.fade}`; let m = faded.get(k); if (!m) faded.set(k, (m = Object.assign(paintMat[q.color].clone(), { transparent: true, opacity: q.fade, depthWrite: false }))); return m; };
  if (pace.due) await pace.rest(); for (const q of d.lines ?? []) for (let step = q.dash ? q.dash[0] + q.dash[1] : 200, a = q.from; a < q.to - (q.dash ? 0.2 : 1); a += step) { const b = Math.min(q.to, a + (q.dash ? q.dash[0] : 200), L), n = Math.max(1, Math.ceil((b - a) / 3)), w = (q.w ?? 0.1) / 2, st: Station[] = []; for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n, p = route.offset(s, q.lat); st.push({ ...p, y: Math.abs(q.lat) < route.flat(s, q.lat) ? p.y + 0.012 : Y(s, q.lat) + 0.19 }); } const g = sweep(st, [[-w, 0], [w, 0]]), lane = q.color === 'tar' && field.data.def.asphalt, m = new THREE.Mesh(lane ? metric(g, [q.lat - w, q.lat + w], 1e6, aged(hanLook({ base: 'asphalt', edge: 'none', plain: true }), 'fresh')) : g, lane ? newLane() : inkOf(q)); if (q.dash && !lane) { pack(g, inkOf(q), a); continue; } m.receiveShadow = true; m.userData.dry = true; group.add(m); }
  if (pace.due) await pace.rest(); for (const { mat, list } of packs.values()) { if (pace.due) await pace.rest(); const m = new THREE.Mesh(merge(list), mat); m.receiveShadow = true; m.userData.dry = true; group.add(m); }
  if (pace.due) await pace.rest(); const mat = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }), 0.5);
  // 키 6m 가 안 되는 소품만 모인 묶음은 700m 밖에서 그리지 않는다
  if (pace.due) await pace.rest(); for (const g of parts.values()) { if (pace.due) await pace.rest(); const low = g.every((q) => { q.computeBoundingBox(); return q.boundingBox!.max.y - q.boundingBox!.min.y < 6; }), m = new THREE.Mesh(merge(g.map((q) => { q.deleteAttribute('uv'); return q; })), mat); m.castShadow = m.receiveShadow = true; if (!low) { group.add(m); continue; }
    m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere!, lod = new THREE.LOD(); lod.position.copy(c.center); m.geometry.translate(-c.center.x, -c.center.y, -c.center.z); lod.addLevel(m, 0); lod.addLevel(new THREE.Object3D(), c.radius + 700, 0.05); group.add(lod); }
}

/** 그물 그림 한 장의 너비(m)와 그림: 눈 8cm 의 마름모 */
const NET = 0.64;
const netTexture = () => { const t = canvasTexture(512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.fillStyle = 'rgba(96,168,150,0.10)'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(92,164,146,0.95)'; g.lineWidth = 5; for (let i = -8; i <= 16; i++) for (const k of [1, -1]) { g.beginPath(); g.moveTo(i * 64, k > 0 ? 0 : 512); g.lineTo(i * 64 + 512, k > 0 ? 512 : 0); g.stroke(); } }, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
/** 소품에 붙는 둥근 표지: [그림, x, y, z, 반지름] */
const faces: Partial<Record<HanPropKind, ['bike' | '20' | 'noped', number, number, number, number][]>> = { sign20: [['20', 0, 2.55, 0.05, 0.31]], 'sign-noped': [['noped', 0, 2.3, 0.05, 0.31]], bike20: [['bike', 0.14, 2.96, 0.128, 0.31], ['20', 0.14, 2.31, 0.128, 0.31]], 'bike-plate': [['bike', 0, 2.75, 0.128, 0.31]] };
const scaled = (k: number, g: THREE.BufferGeometry[]) => g.map((q) => q.scale(k, k, k));
/** 소품. x 오른쪽, z 되돌아보는 쪽. w 는 그 자리 땅에서 본 물 높이 */
const prop: Record<HanPropKind, (w: number, h?: number, color?: string, run?: number) => THREE.BufferGeometry[]> = {
  'chute-steps': (_w, h = 4.5, _c, run = 7.2) => { const n = Math.round(h / 0.19), t = run / n, a = Math.atan2(h, run), g: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const y = ((i + 1) * h) / n; g.push(box(t + 0.01, 0.62, 1.2, i % 2 ? '#a9a498' : '#a19c90', T((i + 0.5) * t, y - 0.29, 0)), box(0.07, 0.05, 1.21, '#d2cdc0', T(i * t + 0.03, y + 0.005, 0))); } for (const z of [-0.72, 0.72]) g.push(box(Math.hypot(h, run) + 0.1, 0.56, 0.2, '#c6c1b4', T(run / 2, h / 2 + 0.12, z, 0, 0, a))); return g; },
  'blue-post': () => [cyl(0.15, 0.15, 2.6, 18, '#3f78bd', T(0, 1.0, 0)), cyl(0.154, 0.154, 0.4, 18, '#dfe5ea', T(0, 1.2, 0)), cyl(0.154, 0.154, 0.5, 18, '#2c62ab', T(0, 1.75, 0)), cyl(0.154, 0.154, 0.05, 18, '#d9b13a', T(0, 2.16, 0)), cyl(0.09, 0.15, 0.1, 18, '#3f78bd', T(0, 2.35, 0))],
  // 모가 선 자연석: 다면체를 번호마다 다르게 눌러 만든다
  'field-stone': (_w, n = 0) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, h = (a: number) => { const v = Math.sin(a * 91.7 + n * 37.1) * 4375.5; return v - Math.floor(v); }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.42 * h(Math.round(x * 50) * 3.1 + Math.round(y * 50) * 7.7 + Math.round(z * 50) * 1.3); p.setXYZ(i, x * k * 0.5, clamp(y * k, -0.8, 0.85) * 0.62, z * k * 0.9); } g.computeVertexNormals(); return [tint(g, ['#67645d', '#77736a', '#5a5852', '#827d72'][n % 4], T(0, 0.2, 0))]; },
  // 참고 자료로 본 길이 6m, 폭 4m 의 흰 타원 천. 높이와 기둥은 어림이다
  'magok-deck': () => magokDeck(), 'magok-gate': () => magokGate(), 'gayang-gate': (w) => gayangGate(w), 'yang-gate': () => yangGate(),
  'flat-shade': (_w, h = 4, c = '#e8e9e6', run = 4) => { const n = Math.max(1, Math.round(h / 6)), m = Math.max(1, Math.round(run / 6)), g = [box(run, 0.16, h, c, T(0, 2.95, 0)), box(run - 0.1, 0.18, h - 0.1, '#8f9391', T(0, 2.8, 0))]; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i % n === 0 || j % m === 0) g.push(box(0.12, 2.8, 0.12, '#8d9192', T((j / m - 0.5) * (run - 0.5), 1.4, (i / n - 0.5) * (h - 0.5)))); return g; },
  parasol: (_w, _h, c = '#eceae3') => [cyl(0.03, 0.03, 2.3, 8, '#8d9192', T(0, 1.15, 0)), tint(new THREE.ConeGeometry(1.25, 0.5, 8), c, T(0, 2.35, 0)), cyl(0.45, 0.45, 0.05, 14, '#a9a498', T(0, 0.72, 0))],
  'dark-store': () => { const g = [box(16, 0.2, 18, '#7a5648', T(0, 0.1, 0)), box(11.6, 3.2, 13, '#3d4245', T(0.6, 1.7, -0.4)), box(12.4, 0.3, 13.8, '#565b5e', T(0.6, 3.4, -0.4)), box(8, 2.6, 7.4, '#dcdfdd', T(1.6, 4.8, -2.4)), box(8.3, 0.2, 7.7, '#eceeec', T(1.6, 6.15, -2.4))]; for (let i = 0; i < 5; i++) g.push(box(0.08, 2.1, 2.1, '#8ba1a8', T(-5.24, 1.5, -5.4 + i * 2.5))); for (const z of [-6.2, 5.4]) g.push(box(11, 0.05, 0.05, '#c7cbcc', T(0.6, 4.3, z)), box(11, 0.7, 0.03, '#8d9aa0', T(0.6, 3.9, z))); for (let i = 0; i < 5; i++) g.push(...[cyl(0.03, 0.03, 2.3, 8, '#8d9192', T(-6.8, 1.15, -6 + i * 3)), tint(new THREE.ConeGeometry(1.25, 0.5, 8), '#b23a34', T(-6.8, 2.35, -6 + i * 3))]); return g; },
  'oval-shade': () => [tint(new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#eceae4', T(0, 2.5, 0, 0, 0, 0, 2, 0.6, 3)), tint(new THREE.CylinderGeometry(1, 1, 0.06, 28), '#d9d7d1', T(0, 2.5, 0, 0, 0, 0, 2, 1, 3)), ...[[-1.2, -1.8], [1.2, -1.8], [1.2, 1.8], [-1.2, 1.8]].map(([x, z]) => cyl(0.05, 0.05, 2.5, 8, '#b9bcbc', T(x, 1.25, z)))],
  'dome-row': (_w, h = 8) => Array.from({ length: h }, (_, i) => domeTent().map((g) => g.scale(0.74, 0.86, 0.63).translate(0, 0, -(i + 0.5) * 4.8))).flat(),
  'peak-row': (_w, h = 4) => Array.from({ length: h }, (_, i) => tent(0, 4.4).map((g) => g.scale(0.98, 1, 0.86).translate(0, 0, -(i + 0.5) * 4.4))).flat(),
  'gold-kiosk': () => [box(4.2, 2.7, 7.6, '#c99a4a', T(0, 1.35, 0)), box(4.5, 0.16, 8, '#b98a3f', T(0, 2.78, 0)), box(0.06, 1.2, 5.2, '#4a5257', T(-2.12, 1.5, 0)), box(1.1, 0.08, 5.6, '#8f887c', T(-2.6, 2.2, 0)), box(0.5, 0.06, 5.2, '#d8d2c4', T(-2.3, 0.92, 0))],
  'teal-shelter': () => [box(6.2, 0.1, 4.4, '#7fa9aa', T(0, 2.65, 0)), box(6.3, 0.14, 0.1, '#6d7476', T(0, 2.6, 2.2)), box(6.3, 0.14, 0.1, '#6d7476', T(0, 2.6, -2.2)), ...[-2.8, 2.8].flatMap((x) => [-1.9, 1.9].map((z) => box(0.12, 2.6, 0.12, '#6d7476', T(x, 1.3, z)))), box(4.4, 0.08, 0.5, '#8a6d50', T(0, 0.45, 0)), ...[-1.8, 1.8].map((x) => box(0.1, 0.44, 0.44, '#5b5f61', T(x, 0.22, 0)))],
  'wide-stair': (w, h) => slopeStair(w, h).map((g) => g.scale(1, 1, 1.42)),
  'straw-shade': () => [cyl(0.09, 0.1, 2.7, 10, '#8d6f52', T(0, 1.35, 0)), tint(new THREE.ConeGeometry(1.35, 0.55, 18), '#8b7a5e', T(0, 2.78, 0)), cyl(1.35, 1.3, 0.08, 18, '#75664e', T(0, 2.5, 0)), cyl(0.05, 0.05, 0.3, 6, '#6b5a42', T(0, 3.1, 0))],
  'flower-pot': () => [cyl(0.42, 0.26, 0.36, 14, '#4a4c4b', T(0, 0.2, 0)), tint(new THREE.IcosahedronGeometry(0.36, 1), '#6d8a3c', T(0, 0.46, 0, 0, 0, 0, 1, 0.6, 1)), ...[0, 1, 2, 3, 4].map((i) => box(0.12, 0.1, 0.12, i % 2 ? '#c4574f' : '#d9a0a8', T(Math.cos(i * 1.3) * 0.22, 0.62, Math.sin(i * 1.3) * 0.22)))],
  bench: () => [box(1.5, 0.06, 0.42, '#4d4640', T(0, 0.44, 0)), box(0.06, 0.44, 0.38, '#3a3a39', T(-0.6, 0.22, 0)), box(0.06, 0.44, 0.38, '#3a3a39', T(0.6, 0.22, 0))],
  // 5번 자료의 화소로 잰 크기. 판의 그림은 색 면만 둔다
  'stone-post': () => [cyl(0.11, 0.12, 0.82, 14, '#d3d1c8', T(0, 0.41, 0)), cyl(0.09, 0.11, 0.04, 14, '#dbd9d1', T(0, 0.84, 0))],
  'blue-arrow': () => [cyl(0.04, 0.04, 2.8, 10, '#8d9294', T(0, 1.4, 0)), box(0.9, 0.9, 0.04, '#2148b8', T(0, 2.4, 0)), box(0.12, 0.5, 0.06, '#e4e8ec', T(0, 2.3, 0)), box(0.12, 0.34, 0.06, '#e4e8ec', T(-0.1, 2.55, 0, 0, 0, -0.75)), box(0.12, 0.34, 0.06, '#e4e8ec', T(0.1, 2.55, 0, 0, 0, 0.75))],
  'fork-board': () => [box(1.3, 0.86, 0.07, '#24262b', T(0, 1.05, 0)), box(1.14, 0.62, 0.09, '#6d86bd', T(0, 1.12, 0)), box(0.7, 0.3, 0.095, '#8fa9c8', T(0.12, 1.1, 0)), ...[-0.68, 0.68].map((x) => box(0.1, 1.52, 0.1, '#241f1e', T(x, 0.76, 0)))],
  'blue-board': () => [box(0.78, 2, 0.08, '#4d9ad2', T(0, 1.15, 0)), box(0.6, 0.5, 0.1, '#d6e6ef', T(0, 0.75, 0)), box(0.6, 0.1, 0.1, '#e6eef2', T(0, 1.8, 0)), box(0.8, 0.16, 0.12, '#6c7478', T(0, 0.1, 0))],
  bush: () => Array.from({ length: 7 }, (_, i) => tint(new THREE.IcosahedronGeometry(0.62 + (i % 3) * 0.12, 1), ['#4e6a1c', '#5f7d24', '#6d8c2c'][i % 3], T(Math.cos(i * 0.9) * (i ? 0.62 : 0), 0.62 + (i % 4) * 0.2, Math.sin(i * 0.9) * (i ? 0.62 : 0)))),
  // 가로등 기둥에 단 파란 보행·자전거 표지와 화살표 판(15번)
  'walk-bike': () => { const tri = new THREE.CylinderGeometry(0.42, 0.42, 0.03, 3); return [...pathLamp(6.4, -1, false), tint(tri, '#2b6fb8', T(0, 3.02, 0.12, 0, Math.PI / 2, 0)), box(0.62, 0.3, 0.03, '#2b6fb8', T(0, 2.72, 0.12)), box(0.09, 0.26, 0.04, '#e8ecee', T(-0.08, 2.86, 0.13)), box(0.09, 0.2, 0.04, '#e8ecee', T(0.1, 2.83, 0.13)), box(0.62, 0.22, 0.03, '#e8ecee', T(0, 2.42, 0.12)), box(0.32, 0.05, 0.04, '#25292b', T(0, 2.42, 0.13)), cyl(0.33, 0.33, 0.03, 24, '#2b6fb8', T(0, 2.0, 0.12, 0, Math.PI / 2)), box(0.34, 0.05, 0.04, '#e8ecee', T(0, 1.98, 0.13)), box(0.62, 0.22, 0.03, '#e8ecee', T(0, 1.55, 0.12)), box(0.3, 0.05, 0.04, '#25292b', T(0, 1.55, 0.13, 0, 0, 0.5))]; },
  zebra: () => Array.from({ length: 5 }, (_, i) => box(0.44, 0.012, 3, '#c4c2b8', T(-1.72 + i * 0.86, 0.075, 0))),
  // 139번 오른쪽 기둥의 파란 둥근 자전거 표지
  'bike-plate': () => [...pathLamp(7, -1, false), cyl(0.32, 0.32, 0.02, 32, '#b9bdbe', T(0, 2.75, 0.115, 0, Math.PI / 2))],
  bike20: () => [...pathLamp(7, -1, false), ...[2.96, 2.31].flatMap((y) => [cyl(0.32, 0.32, 0.02, 32, '#b9bdbe', T(0.14, y, 0.115, 0, Math.PI / 2)), cyl(0.3, 0.3, 0.02, 32, '#8d9294', T(-0.13, y - 0.02, -0.13, 0, Math.PI / 2)), box(0.3, 0.04, 0.24, '#8d9294', T(0, y, 0))])],
  'red-patch': () => [box(1.75, 0.012, 7, '#8d3f38', T(-0.95, 0.072, 0)), box(1.75, 0.014, 0.5, '#c4c2b8', T(-0.95, 0.074, 4.2))],
  'wave-shelter': (_w, h) => waveShelter(h),
  'cruise-ship': (w) => cruiseShip(w),
  'ferry-pier': (w) => ferryPier(w), 'twin-pier': (w, h) => twinPier(w, h), 'deck-lift': (_w, h) => deckLift(h),
  'bridge-sign': (_w, h = 6) => [box(2.64, 1.82, 0.05, '#8d9294', T(0, h, 0.01))],
  // 74번 오른쪽 마당: 컨테이너, 주황 가림막과 짐. 앞쪽이 -z, 길 쪽이 -x
  'site-box': (_w, _h, c = '#c9cac6') => [box(2.4, 2.6, 5.9, c, T(0, 1.55, 0)), box(2.5, 0.12, 6, '#a3a5a2', T(0, 2.88, 0)), box(2.2, 0.25, 5.6, '#2d2e2e', T(0, 0.12, 0)), ...[-1.7, 1.5].map((z) => box(0.06, 0.8, 1.2, '#4d5a63', T(-1.2, 1.95, z))), box(0.06, 1.9, 0.8, '#9b9d99', T(-1.2, 1.3, 0)), ...[-2.93, 2.93].map((z) => box(2.44, 2.62, 0.08, '#aeb0ac', T(0, 1.55, z)))],
  'work-yard': () => [...[-1.9, 0, 1.9].map((z) => box(0.05, 1.25, 0.05, '#6f6b62', T(1.1, 0.62, z))), box(0.05, 1.25, 3.9, '#e07a1a', T(1.1, 0.75, 0)), box(1.6, 1.25, 0.05, '#e07a1a', T(1.9, 0.75, 1.95)), box(2.4, 0.12, 3.2, '#c4b8a4', T(-0.9, 0.34, 0.6)), ...[-0.7, 1.9].map((z) => box(2.2, 0.26, 0.2, '#4b4640', T(-0.9, 0.14, z))), box(1.4, 1.45, 0.8, '#b9bfc0', T(2.3, 0.9, -4.4)), box(1.42, 0.16, 0.82, '#33383b', T(2.3, 0.1, -4.4)), ...[-0.22, 0.22].map((x) => box(0.07, 0.8, 0.07, '#6e5b45', T(-3.1 + x, 0.4, 2.4))), ...[0.6, 4.4].flatMap((x) => [-15.5, -11.8].map((z) => box(0.08, 2.5, 0.08, '#3a3d40', T(x, 1.25, z)))), box(4.2, 0.12, 4.1, '#2a2e36', T(2.5, 2.55, -13.6)), box(0.06, 2.4, 3.8, '#23262c', T(4.4, 1.25, -13.6)), box(3.8, 2.4, 0.06, '#23262c', T(2.5, 1.25, -15.5)), box(1.5, 0.9, 1.8, '#3f4650', T(3.2, 0.5, -13.8))],
  'gate-sign': () => [cyl(0.04, 0.04, 2.2, 8, '#8d9294', T(0, 1.1, 0)), box(1.15, 0.92, 0.04, '#138a6a', T(0, 2.6, 0.02))],
  'map-boards': () => [-0.72, 0, 0.72].flatMap((x) => [box(0.66, 1.4, 0.12, '#2a2b2a', T(x, 0.7, 0)), box(0.58, 0.42, 0.13, '#34507e', T(x, 1.1, 0)), box(0.58, 0.3, 0.135, '#8d7c56', T(x, 0.8, 0)), box(0.58, 0.05, 0.14, '#b9b7a8', T(x, 1.33, 0))]),
  'arrow-sign': () => [cyl(0.04, 0.04, 1.4, 8, '#8d9294', T(0, 0.7, 0)), box(0.62, 0.5, 0.04, '#e0951f', T(0, 1.35, 0)), box(0.12, 0.3, 0.06, '#26221c', T(-0.05, 1.42, 0, 0, 0, 0.7)), box(0.12, 0.3, 0.06, '#26221c', T(-0.05, 1.27, 0, 0, 0, -0.7))],
  transmission: (_w, h) => { if (h) return riverTower(h); const g: THREE.BufferGeometry[] = [], H = 42; for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(box(0.3, H, 0.3, '#93989a', T(a * 2.4, H / 2, b * 2.4, 0, -b * 0.1, a * 0.1))); for (let y = 4; y < H; y += 5) { const k = 4.6 * (1 - y / H) + 0.7; for (const [x, z, r] of [[0, k, 0], [0, -k, 0], [k, 0, Math.PI / 2], [-k, 0, Math.PI / 2]]) for (const e of [-1, 1]) g.push(box(Math.hypot(k * 2, 5), 0.13, 0.13, '#93989a', T(x, y, z, r, 0, e * Math.atan2(5, k * 2)))); } for (const y of [27, 33, 39]) g.push(box(13, 0.3, 0.5, '#93989a', T(0, y, 0))); return g; },
  snack: () => [box(9, 3.1, 4, '#d4a91e', T(0, 1.6, 0)), box(9.6, 0.25, 4.8, '#3a3a3a', T(0, 3.25, 0)), box(6.5, 1.8, 0.1, '#36424a', T(0, 1.5, 2.02)), box(10, 0.12, 2.4, '#9c8c74', T(0, 0.08, 3.1))],
  pavilion: () => { const g = [box(4.6, 0.3, 4.6, '#8f887a', T(0, 0.15, 0)), tint(new THREE.ConeGeometry(4, 1.5, 4), '#8a5f3a', T(0, 3.5, 0, Math.PI / 4))]; for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) g.push(box(0.18, 2.6, 0.18, '#6d4a30', T(a, 1.55, b))); return g; },
  canopy: () => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 3; i++) { g.push(cyl(0.12, 2.75, 0.75, 4, '#f1f1ee', T(0, 2.85, i * 3.9, Math.PI / 4)), box(3.86, 0.22, 3.86, '#e6e6e2', T(0, 2.42, i * 3.9))); for (const [x, z] of [[-1.85, -1.85], [1.85, -1.85], [1.85, 1.85], [-1.85, 1.85]]) g.push(cyl(0.035, 0.035, 2.4, 6, '#8d9091', T(x, 1.2, z + i * 3.9))); } return g; },
  shade: () => { const g: THREE.BufferGeometry[] = []; for (let i = -2; i <= 2; i++) g.push(cyl(0.05, 0.06, 2.6, 8, '#7d6048', T(0, 1.3, i * 4)), tint(new THREE.ConeGeometry(1.9, 0.8, 10), '#9b7b54', T(0, 2.8, i * 4)), box(1.6, 0.08, 1.6, '#8b6c4c', T(0, 0.45, i * 4))); return g; },
  cruise: (w) => [box(9, 2.4, 46, '#e4e6e4', T(0, w + 0.9, 0)), box(8, 2.6, 34, '#f0f0ec', T(0, w + 3.4, 2)), box(8.1, 1, 32, '#4b5c68', T(0, w + 3.6, 2)), box(7, 2.3, 22, '#f0f0ec', T(0, w + 5.8, 3)), box(7.1, 0.9, 20, '#4b5c68', T(0, w + 6, 3)), cyl(0.12, 0.12, 6, 6, '#c8ccca', T(0, w + 9.5, 6)), box(12, 1, 60, '#9aa09f', T(10, w + 0.3, 0))],
  'float-hall': (w) => floatHall(w, 56, 16, 17, '#dfe3e1', false),
  poolside, sails,
  'lot-sign': () => [box(1.1, 0.62, 0.05, '#23272b', T(0, 3.1, 0.12)), box(0.5, 0.05, 0.14, '#5d5c59', T(0, 3.1, 0.06))],
  toilet: () => toilet(),
  'park-booth': () => [box(5.2, 4.2, 4, '#2b2c2d', T(0, 2.1, 0)), box(5.4, 0.2, 4.2, '#1f2021', T(0, 4.2, 0)), box(0.14, 1, 0.05, '#e9e9e4', T(-2.0, 3.0, 2.03)), box(0.45, 0.14, 0.05, '#e9e9e4', T(-1.8, 3.43, 2.03)), box(0.45, 0.14, 0.05, '#e9e9e4', T(-1.8, 2.99, 2.03)), box(0.14, 0.5, 0.05, '#e9e9e4', T(-1.6, 3.2, 2.03)), box(1.4, 1.1, 0.05, '#596870', T(1.2, 1.8, 2.03))],
  mirror: () => [cyl(0.035, 0.035, 1.3, 10, '#d9dbd8', T(0, 0.65, 0)), cyl(0.36, 0.36, 0.05, 28, '#dfe2e0', T(0, 1.45, 0.02, 0, Math.PI / 2)), cyl(0.31, 0.31, 0.02, 28, '#c4d2da', T(0, 1.45, 0.055, 0, Math.PI / 2))],
  // 납작한 판 머리에 작은 조명 하나를 더 단 네모 기둥(46번)
  'vent-shaft': () => [box(2.9, 1.3, 3.4, '#b4b1a6', T(0, 0.6, 0)), box(2.1, 0.1, 2.6, '#5e7c72', T(0, 1.27, 0)), ...[-1.25, 1.25].map((x) => box(0.4, 0.14, 3.5, '#d3d2ca', T(x, 1.3, 0))), ...[-1.5, 1.5].map((z) => box(2.9, 0.14, 0.4, '#d3d2ca', T(0, 1.3, z)))],
  'arm-lamp': (_w, h = 6.4) => { const c = '#3f342e'; return [box(0.36, 0.06, 0.36, c, T(0, 0.08, 0)), box(0.15, h, 0.15, c, T(0, h / 2, 0)), box(1.9, 0.09, 0.13, c, T(0.86, h + 0.02, 0, 0, 0, 0.1)), box(0.7, 0.08, 0.26, '#332b27', T(1.75, h + 0.12, 0, 0, 0, 0.1)), box(0.6, 0.02, 0.2, '#d6d7d2', T(1.76, h + 0.07, 0, 0, 0, 0.1))]; },
  'garden-isle': (_w, h = 4.8) => { const g: THREE.BufferGeometry[] = [], f = (i: number) => { const v = Math.sin(i * 12.9898 + h) * 43758.5453; return v - Math.floor(v); };
    /* 잎이 뭉친 덤불: 겉이 거칠고 아래가 어둡다 */ const bush = (x: number, z: number, r: number, tall: number, c: string, n: number) => { const b = new THREE.IcosahedronGeometry(1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), w = p.getZ(i), k = 0.78 + 0.4 * f(Math.round(u * 40) * 3.1 + Math.round(v * 40) * 7.7 + Math.round(w * 40) * 1.3 + n); p.setXYZ(i, u * k, v * k, w * k); } /* 모서리가 지지 않게 둥근 결로 비춘다 */ { const q = b.attributes.normal; for (let i = 0; i < p.count; i++) { const m = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1; q.setXYZ(i, p.getX(i) / m, p.getY(i) / m, p.getZ(i) / m); } } g.push(tint(b, '#' + new THREE.Color(c).multiplyScalar(0.5 + f(n + 3) * 0.3).getHexString(), T(x, tall * 0.62, z, n, 0, 0, r, tall * 0.72, r))); };
    const n = Math.round(h * 15); for (let i = 0; i < n * 2; i++) { const a = ((i + f(i) * 0.5) / n / 2) * Math.PI * 2, r = h - 0.3 - (i % 2) * 0.3; bush(Math.cos(a) * r, Math.sin(a) * r, 0.27, 0.46 + f(i + 40) * 0.07, ['#7d8a35', '#6d7d32', '#87903a'][i % 3], i); }
    for (let i = 0; i < 70; i++) { const r = Math.sqrt((i + 0.5) / 70) * (h - 1.1), a = i * 2.39996; bush(Math.cos(a) * r, Math.sin(a) * r, 0.2 + f(i + 90) * 0.16, i % 7 ? 0.26 + f(i + 60) * 0.22 : 0.75, i % 7 ? ['#4f6b35', '#66763a', '#8a4a3a', '#5b7440', '#96743a', '#44602f'][Math.floor(f(i + 7) * 6)] : '#3f5a2e', i + 500); }
    return g; },
  'plate-lamp': (_w, h = 8.45) => { const c = '#43362f'; return [box(0.42, 0.05, 0.42, c, T(0, 0.03, 0)), box(0.2, h, 0.2, c, T(0, h / 2, 0)), box(2.2, 0.07, 0.62, '#4b403a', T(0.4, h, 0)), box(1.9, 0.03, 0.46, '#c9cbc6', T(0.42, h - 0.05, 0)), box(0.7, 0.05, 0.06, c, T(0.38, h - 1.72, 0)), box(0.62, 0.17, 0.34, '#3a3431', T(0.78, h - 1.75, 0, 0, 0, -0.22))]; },
  // 풀밭 턱에 선 가늘고 높은 갈색 기둥
  'spike-pole': (_w, h = 10.4) => { const c = '#3a2b27'; return [box(0.4, 0.05, 0.4, c, T(0, 0.03, 0)), cyl(0.075, 0.115, h - 1.7, 14, c, T(0, (h - 1.7) / 2, 0)), cyl(0.012, 0.045, 1.7, 10, c, T(0, h - 0.85, 0)), box(0.17, 0.42, 0.17, '#7d776c', T(0, h - 1.75, 0))]; },
  'grey-hall': greyHall, 'deck-house': deckHouse, 'bank-hall': bankHall, 'cap-lamp': capLamp, thatch, 'wave-hall': waveHall, flag, 'water-steps': waterSteps, barge, 'cruise-dock': cruiseDock, 'walk-sign': walkSign, 'glass-lift': glassLift, 'notice-kiosk': noticeKiosk, tent, 'end-pylon': endPylon, barrier, 'timber-box': timberBox, pergola, 'clock-tower': clockTower, 'lamp-clock': lampClock, 'split-sign': splitSign, 'blue-pylon': bluePylon, 'slope-stair': slopeStair, 'tube-stand': tubeStand, 'tiger-post': tigerPost, weir, 'rose-arch': roseArch, 'stilt-hall': stiltHall, 'dome-tent': domeTent, stalls, 'sun-lamp': sunLamp, 'bank-steps': bankSteps, 'ring-lamp': ringLamp, 'white-box': whiteBox, 'vinyl-house': vinylHouse, sign20: signPole, 'sign-noped': (w, h = 2.3) => signPole(w, h), 'back-bench': backBench, 'green-board': greenBoard, 'utility-pole': utilityPole, 'warn-sign': warnSign, 'round-sign': roundBack, 'net-bench': netBench, 'gap-band': gapBand,
  'park-store': parkStore, 'jam-store': jamStore, 'jam-toilet': jamToilet, 'jam-rest': jamRest, 'view-tower': viewTower, 'intake-tower': intakeTower, 'terrace-hall': terraceHall, 'terrace-annex': terraceAnnex, 'white-pier': (_w, h = 9) => [cyl(2.5, 2.5, h + 1, 32, '#e7e6e1', T(0, h / 2 - 0.5, 0))], 'pad-shelter': padShelter, bollard, 'wheel-stop': wheelStop, 'wood-post': () => [box(0.2, 2.05, 0.16, '#6b6255', T(0, 1.0, 0))],
  'globe-lamp': (_w, h = 6.3) => [box(0.5, 0.2, 0.5, '#8f8b7f', T(0, 0.06, 0)), cyl(0.1, 0.15, 0.5, 14, '#26282a', T(0, 0.4, 0)), cyl(0.055, 0.085, h - 0.9, 14, '#2d2f31', T(0, 0.4 + (h - 0.9) / 2, 0)), cyl(0.1, 0.06, 0.12, 14, '#26282a', T(0, h - 0.5, 0)), cyl(0.2, 0.13, 0.36, 16, '#dcdedb', T(0, h - 0.26, 0)), cyl(0.05, 0.22, 0.1, 16, '#2d2f31', T(0, h - 0.03, 0))],
  hydrant: () => [cyl(0.13, 0.13, 0.05, 14, '#3f6f4a', T(0, 0.18, 0)), cyl(0.085, 0.095, 0.5, 14, '#4f8a5b', T(0, 0.42, 0)), cyl(0.12, 0.12, 0.05, 14, '#c9a83a', T(0, 0.66, 0)), cyl(0.03, 0.09, 0.13, 14, '#4f8a5b', T(0, 0.74, 0)), cyl(0.05, 0.05, 0.34, 10, '#c9a83a', T(0, 0.52, 0, 0, 0, Math.PI / 2)), cyl(0.06, 0.06, 0.16, 10, '#c9a83a', T(0, 0.5, 0.1, 0, Math.PI / 2))],
  planter: () => [cyl(1.5, 1.45, 0.42, 28, '#8c7a63', T(0, 0.21, 0)), cyl(1.52, 1.52, 0.07, 28, '#a08a6c', T(0, 0.44, 0)), cyl(1.12, 1.12, 0.08, 24, '#5b4c36', T(0, 0.46, 0))],
  // 철교를 받치는 굵은 둥근 기둥과 위의 벌어진 머리
  // 당산철교 뭍 쪽 기둥: 세로 홈이 진 회색 콘크리트. 머리는 길에서 9.7m 위부터 조금 벌어져 트러스 밑에 닿는다
  'round-pier': (_w, h = 16.4) => { const g = [box(2.1, 11.7, 2.1, '#74787c', T(0, 4.85, 0))], c = new THREE.CylinderGeometry(1.8, 1.485, 1.5, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); c.computeVertexNormals(); g.push(tint(c, '#6f7377', T(0, 11.4, 0)), box(2.54, h - 12.1, 2.54, '#6d7175', T(0, (h + 12.1) / 2, 0)));
    for (const x of [-0.7, -0.23, 0.23, 0.7]) for (const z of [-1.055, 1.055]) g.push(box(0.13, 10.7, 0.02, '#666a6e', T(x, 5.3, z)));
    for (const z of [-0.7, -0.23, 0.23, 0.7]) for (const x of [-1.055, 1.055]) g.push(box(0.02, 10.7, 0.13, '#666a6e', T(x, 5.3, z))); return g; },
  // 당산역 쪽 큰 문 모양 교각과 그 곁의 비상 계단 탑
  'rail-pier': (_w, h = 15) => { const g = [box(4.6, h, 1.4, '#84888b', T(0, h / 2, 1.3)), box(1.3, h - 2.4, 0.12, '#3b4549', T(-0.7, h / 2 - 0.6, 2.0)), box(3.2, h + 1, 2.6, '#85898c', T(10.4, h / 2, 0.6)), box(9, 2.4, 2, '#7c8083', T(6, 10.1, 0.6)), box(14.6, 1.2, 1.6, '#7b7f82', T(4.8, h + 0.5, 1.25))];
    for (const x of [-2.05, 1.6]) g.push(box(0.4, h - 0.4, 0.1, '#7a7e81', T(x, h / 2, 2.03))); for (let i = 0; i < 8; i++) g.push(box(1.3, 0.07, 0.06, '#70797c', T(-0.7, 1.6 + i * 1.6, 2.07)));
    // 비상 계단: 되돌아 오르는 다섯 층의 판과 층마다 옆을 막은 난간벽
    g.push(box(0.5, 9.6, 0.5, '#8f9293', T(-7.0, 4.8, 0.1)), box(0.5, 9.6, 0.5, '#8f9293', T(-3.0, 4.8, -1.4)));
    for (let i = 0; i < 6; i++) { const y = i * 1.62, e = i % 2 ? 1 : -1; g.push(box(4.6, 0.2, 1.7, '#a2a4a3', T(-4.9, y + 0.8, 1.0, 0, 0, e * 0.3)), box(4.6, 0.95, 0.12, '#b0b2b0', T(-4.9, y + 1.35, 1.85, 0, 0, e * 0.3)), box(1.4, 0.95, 3.2, '#abadab', T(-4.9 + e * 2.6, y + 1.62 + 0.4, 0.4)), box(1.2, 0.9, 3.0, '#53585a', T(-4.9 + e * 2.55, y + 1.2, 0.35))); } for (const q of g.slice(-26)) q.translate(-2.3, 0, 0).scale(0.8, 1.06, 1).translate(1.8, 0, 0); return g; },
  'stage-shell': () => { const g: THREE.BufferGeometry[] = [box(22, 0.8, 16, '#a8a296', T(0, 0.4, 0))]; for (let i = 0; i < 7; i++) g.push(box(3.3, 0.18, 17 - Math.abs(i - 3) * 1.8, '#e9e7df', T(-10 + i * 3.3, 5.6 + Math.sin(i * 0.5) * 3, 0, 0, 0, 0.32 - i * 0.08))); for (const x of [-7, 7]) for (const z of [-5, 5]) g.push(cyl(0.16, 0.2, 7, 8, '#c9ccca', T(x, 3.5, z))); return g; },
  'container-shop': () => [box(12, 2.9, 3.4, '#4a5157', T(0, 1.6, 0)), box(3.4, 2.95, 3.5, '#d8ac1c', T(4.4, 1.6, 0)), box(7, 1.7, 0.1, '#8aa0a8', T(-1.6, 1.6, 1.72)), box(12.3, 0.16, 5, '#33383c', T(0, 3.15, 0.6)), box(12, 0.12, 3, '#8b7356', T(0, 0.08, 3))],
  clock: () => [cyl(0.06, 0.08, 4.4, 10, '#8b9092', T(0, 2.2, 0)), cyl(0.5, 0.5, 0.16, 24, '#efefe9', T(0, 4.3, 0.02, 0, Math.PI / 2)), cyl(0.55, 0.55, 0.12, 24, '#3f4548', T(0, 4.3, 0, 0, Math.PI / 2)), box(0.05, 0.36, 0.02, '#222', T(0, 4.42, 0.12)), box(0.26, 0.05, 0.02, '#222', T(0.1, 4.3, 0.12))],
  // 자전거길 가로등에 단 삼각 경고 표지와 세모 양보 표지. 글자는 만들지 않는다
  'warn-lamp': () => { const tri = (r: number, y: number, z: number, c: string, down = false) => tint(new THREE.CylinderGeometry(r, r, 0.03, 3), c, T(0, y, z, 0, Math.PI / 2, down ? 0 : Math.PI)); return [tri(0.4, 2.02, 0.11, '#b8372c'), tri(0.31, 2.02, 0.13, '#e2b43a'), box(0.05, 0.2, 0.03, '#2b2620', T(0, 2.0, 0.15)), tri(0.38, 1.5, 0.11, '#b8372c', true), tri(0.27, 1.5, 0.13, '#eceae2', true), box(0.3, 0.32, 0.03, '#e4e2da', T(0, 1.0, 0.11))]; },
  // 나들목 승강기 탑과 찻길 위로 건너가는 보행 다리
  'lift-tower': () => { const g: THREE.BufferGeometry[] = [box(3.4, 14.4, 3.4, '#8fb5a8', T(0, 7.2, 0)), cyl(2.5, 2.5, 0.7, 20, '#b9c4be', T(0, 14.7, 0)), box(16, 0.7, 3, '#8b9490', T(7, 10, 0)), box(5, 0.7, 3.4, '#7d8783', T(-3.6, 10, 0))]; for (let y = 1.6; y < 14; y += 1.6) g.push(box(3.5, 0.14, 3.5, '#dbe5e0', T(0, y, 0))); for (const x of [-5, 5, 9]) g.push(cyl(0.35, 0.35, 10, 10, '#6f7976', T(x, 5, 0))); for (const e of [-1.5, 1.5]) g.push(box(21, 0.08, 0.06, '#c6ccc9', T(4.5, 11.4, e))); return g; },
  // 태양광 가로등: 네모 기둥 위의 비스듬한 판(1번)
  'solar-lamp': (_w, h = 6.4, c = '#8f9496') => [box(0.5, 0.12, 0.5, '#9b988c', T(0, 0.06, 0)), cyl(0.075, 0.1, h, 14, c, T(0, h / 2, 0)), box(0.5, 0.42, 0.34, '#a4a8a8', T(0, h * 0.62, 0.16)), box(1.25, 0.06, 0.8, '#3d4650', T(0.1, h + 0.12, 0, 0, 0, 0.42)), box(1.3, 0.05, 0.85, '#a9adac', T(0.1, h + 0.08, 0, 0, 0, 0.42)), box(0.62, 0.09, 0.2, '#8f9496', T(-0.42, h - 0.35, 0))],
  // 파란 방향 표지 팔이 둘 달린 회색 기둥(1번). 글자는 읽을 수 없어 흰 띠로만 둔다
  'arm-sign': () => [cyl(0.09, 0.1, 3.9, 14, '#8d9294', T(0, 1.95, 0)), cyl(0.2, 0.2, 0.1, 14, '#7d8285', T(0, 0.08, 0)), box(1.15, 0.27, 0.05, '#2f62b0', T(-0.66, 3.3, 0)), box(0.8, 0.07, 0.07, '#dfe5ea', T(-0.6, 3.32, 0)), box(0.75, 0.2, 0.05, '#2f62b0', T(0.46, 3.62, 0)), box(0.75, 0.2, 0.05, '#2f62b0', T(0.46, 3.38, 0)), box(0.5, 0.05, 0.07, '#dfe5ea', T(0.46, 3.62, 0)), box(0.5, 0.05, 0.07, '#dfe5ea', T(0.46, 3.38, 0))],
  // 옹벽에 붙은 계단(67번): 앞으로 5m 가며 1.2m 오르고, 길 쪽에 관 난간이 선다
  'wall-stair': () => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 8; i++) { const h = (i + 1) * 0.15; g.push(box(0.72, h, 0.62, i % 2 ? '#8f8b81' : '#868278', T(0, h / 2, 2.2 - i * 0.62))); } const a = Math.atan2(1.2, 5); for (const v of [0.5, 0.95]) g.push(box(0.045, 0.045, 5.1, '#b3b6b7', T(-0.32, 0.65 + v, 0, 0, a))); for (let i = 0; i < 4; i++) g.push(box(0.05, 0.98, 0.05, '#9a9d9e', T(-0.32, 0.2 + i * 0.36 + 0.42, 2.2 - i * 1.5))); return g; },
  // 붉은 안내판(94번). 글씨는 옮기지 않았다
  'red-post': () => [cyl(0.05, 0.05, 1.5, 8, '#6d4f3a', T(0, 0.7, 0)), box(0.68, 1.42, 0.05, '#8f2f2c', T(0, 1.75, 0)), box(0.1, 1.0, 0.055, '#d9cfc6', T(-0.14, 1.78, 0.002)), box(0.1, 1.0, 0.055, '#d9cfc6', T(0.14, 1.78, 0.002))],
  'dark-board': (_w, h = 1.5) => [box(0.62, h, 0.16, '#2a2d30', T(0, h / 2, 0)), box(0.74, 0.1, 0.3, '#1f2224', T(0, h + 0.03, 0)), box(0.4, 0.05, 0.18, '#a9acab', T(0, h * 0.8, 0)), box(0.32, 0.03, 0.18, '#8d908f', T(0, h * 0.62, 0)), box(0.32, 0.03, 0.18, '#8d908f', T(0, h * 0.54, 0))],
  marina: marinaHall,
  // 두꺼운 관을 하트로 굽힌 조형물: 분홍빛 붉은 큰 것 앞에 노란 작은 것
  hearts: () => { const h = (k: number, c: string, x: number, z: number, r: number) => { const at = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return V3(Math.sin(a) ** 3 * 16, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 17, 0).multiplyScalar(k / 32); }); return tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at, true), 96, r, 10, true), c, T(x, 0.3, z)); }; return [h(3.6, '#c8325a', 0, 0, 0.17), h(2.3, '#d9a92b', 1.5, 0.7, 0.13), box(5.4, 0.3, 1.8, '#8f8b82', T(0.4, 0.12, 0.3))]; },
  'info-box': () => scaled(0.74, [box(0.42, 0.98, 0.34, '#c9cbc6', T(0, 0.49, 0)), box(0.44, 0.05, 0.36, '#aeb1ad', T(0, 0.99, 0)), box(0.34, 0.62, 0.35, '#d8dad5', T(0, 0.55, 0)), box(0.22, 0.05, 0.36, '#98a3ab', T(0, 0.78, 0)), box(0.2, 0.16, 0.36, '#b4bdc2', T(0, 0.55, 0))]),
  // 굽은 회색 관을 줄지어 세운 자전거 거치대
  'u-racks': (_w, h = 4) => Array.from({ length: Math.max(1, Math.round(h / 0.95)) }, (_, i) => i * 0.95 - h / 2 + 0.4).flatMap((x) => [box(0.05, 0.62, 0.05, '#8a8d8d', T(x, 0.3, -0.1, 0, -0.3)), box(0.05, 0.46, 0.05, '#8a8d8d', T(x, 0.36, 0.2, 0, -0.55)), box(0.05, 0.05, 0.42, '#8a8d8d', T(x, 0.6, 0.0)), box(0.05, 0.05, 0.62, '#7d8080', T(x, 0.07, 0.05))]),
  'tri-sign': () => [cyl(0.03, 0.03, 2.1, 10, '#a3a7a8', T(0, 1.05, 0)), tint(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 3), '#b8372c', T(0, 2.05, 0.04, 0, Math.PI / 2, Math.PI)), tint(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 3), '#e0b13a', T(0, 2.05, 0.052, 0, Math.PI / 2, Math.PI)), box(0.05, 0.2, 0.02, '#2b2620', T(0, 2.05, 0.066))],
  // 노란 바탕에 검은 갈매기(2번): 붉은 띠를 두른 기둥 위의 세로로 긴 판
  chevron: (_w, h = 1.1, c) => { const f = c === 'left' ? -1 : 1; const g = [cyl(0.032, 0.032, h, 12, '#a9adad', T(0, h / 2, -0.03)), box(0.45, 0.6, 0.025, '#d9a51f', T(0, h - 0.1, 0)), box(0.47, 0.62, 0.015, '#a8791a', T(0, h - 0.1, -0.012))]; for (const e of [-1, 1]) g.push(box(0.13, 0.36, 0.02, '#1f1d1a', T(-0.01, h - 0.1 + e * 0.13, 0.012, 0, 0, e * f * 0.66))); return g; },
  'brown-guide': (_w, h = 3.4) => [box(0.5, 0.06, 0.5, '#8f8b7f', T(0, 0.03, 0)), box(0.09, h, 0.09, '#4f3a30', T(0, h / 2, 0)), box(0.12, 0.03, 0.12, '#3a2c25', T(0, h, 0)), box(0.26, 0.49, 0.035, '#c2c6c4', T(0.16, h - 0.36, 0.03, 0.5)), box(0.2, 0.1, 0.045, '#8ea3b1', T(0.16, h - 0.24, 0.03, 0.5)), box(0.18, 0.025, 0.045, '#8d9292', T(0.16, h - 0.4, 0.03, 0.5)), box(0.18, 0.025, 0.045, '#8d9292', T(0.16, h - 0.47, 0.03, 0.5))],
  'bike-post': () => [cyl(0.03, 0.03, 2.5, 10, '#a3a7a8', T(0, 1.25, 0)), box(0.36, 0.72, 0.03, '#dfe4e6', T(0.16, 2.2, 0.045)), box(0.3, 0.3, 0.035, '#3b6da8', T(0.16, 2.37, 0.047)), box(0.24, 0.04, 0.036, '#7f8b93', T(0.16, 2.1, 0.047)), box(0.24, 0.04, 0.036, '#7f8b93', T(0.16, 2.0, 0.047))],
  // 갑문 전경 사진을 담은 넓은 안내판(1번 왼쪽). 사진은 색 조각으로만 둔다
  'photo-board': () => [box(3.0, 1.35, 0.1, '#7fa9c6', T(0, 1.45, 0)), box(2.8, 0.8, 0.12, '#9aa89a', T(0, 1.42, 0)), box(0.62, 0.75, 0.13, '#c0b39c', T(-0.9, 1.42, 0)), box(0.62, 0.75, 0.13, '#7d8d80', T(0, 1.42, 0)), box(0.62, 0.75, 0.13, '#8fa3b0', T(0.9, 1.42, 0)), box(1.6, 0.1, 0.13, '#e7edf0', T(0, 2.0, 0)), box(0.3, 0.8, 0.2, '#26282a', T(-1.25, 0.4, 0)), box(0.3, 0.8, 0.2, '#26282a', T(1.25, 0.4, 0))],
  'grey-post': (_w, h = 6) => [cyl(0.2, 0.2, 0.05, 16, '#7f8483', T(0, 0.08, 0)), cyl(0.09, 0.12, h, 16, '#8b908f', T(0, h / 2, 0)), box(1.5, 0.08, 0.1, '#8b908f', T(0.7, h - 0.05, 0)), box(0.6, 0.09, 0.26, '#6d7170', T(1.4, h - 0.02, 0))],
  'river-sign': () => [cyl(0.05, 0.05, 3, 8, '#8d9294', T(-0.7, 1.5, 0)), cyl(0.05, 0.05, 3, 8, '#8d9294', T(0.7, 1.5, 0)), box(1.9, 1.1, 0.07, '#1f7a55', T(0, 2.7, 0)), box(1.6, 0.12, 0.09, '#e9ece6', T(0, 2.85, 0)), box(1.1, 0.1, 0.09, '#e9ece6', T(0, 2.55, 0))],
};
