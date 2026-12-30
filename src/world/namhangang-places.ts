import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { buildRamps } from './namhangang-ramps';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, resample, sweep, T, tint, type Station } from './geo';
import { buildLeports } from './namhangang-leports';
import { buildPark } from './namhangang-park';
import { buildOver, isOver, plankFace, type OverLook } from './namhangang-over';
import { build2245, is2245, type Look2245 } from './namhangang-2245';
import { paldangPoles } from './namhangang-paldang-poles';
import { museumYard } from './namhangang-museum';
import { sinwon16 } from './namhangang-sinwon16';
import { farm121 } from './namhangang-121';
import { oil444, pump388, pump436 } from './namhangang-43';
import { bridge30, brook64, gates47 } from './namhangang-30-70';
import { boulders29, road25, steps64, wave46 } from './namhangang-25-64';
import { runway50, thuja96, wire94 } from './namhangang-48-97';
import { ditch100, stop123, vine120 } from './namhangang-97-128';
import { bank985, yard115, gab190, kudzu210, lane20, deck170, lane60, pier14, rest90, road14, rock40, wall240, yangsu119, rest63, yard200 } from './namhangang-0-24';
import { hill26, cliff45, dasan, farm245, lane15, rocks415, guksu205, shed165, under185, lane58, yard445 } from './namhangang-0-48';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 남한강 길가의 이름난 곳. 자리는 OSM, 모양과 크기는 참고 자료에서 카메라 높이를 자로 삼아 잰 어림값이다.
 *  - paldang 팔당대교(1번, 2026-06) - dam 팔당댐(17번 2015-06 에 흐리게 보이는 문형 기중기까지만 확인, 수문 수와 몸체는 어림)
 *  - sinwon 신원역 앞(60번, 2026-09) - guksu 국수역 앞(74번, 2026-09) - asin 아신역 서쪽 굴다리 앞(89번, 2026-09) - park46·park53 옛 철길 쉼터(namhangang-park.ts) */
export type PlaceDef = { type: 'place'; look: /** 고읍교, 자연석 축대, 물결 난간, 돌계단(namhangang-25-64.ts) */ 'road25' | 'boulders29' | 'wave46' | 'steps64' | /** 양근교, 163번 수문, 222번 냇물(namhangang-30-70.ts) */ 'bridge30' | 'gates47' | 'brook64' | 'paldang' | 'dam' | 'sinwon' | 'guksu' | 'asin' | 'yudo' | 'bokpo' | 'band58' | 'cafe16' | /** 신원역 앞의 전봇대와 표지, 옹벽(namhangang-sinwon16.ts) */ 'sinwon16' | /** 태양광 지붕 집과 옥수수(namhangang-121.ts) */ 'farm121' | /** 배수장과 주유소의 마당, 옹벽, 철문(namhangang-43.ts) */ 'pump388' | 'pump436' | 'oil444' | /** 옆길의 돌벽과 난간, 자전거 보관대(namhangang-0-48.ts) */ 'lane15' | 'cliff45' | /** 자전거길 밑으로 마을에 오르는 비탈길과 비탈의 집 */ 'hill26' | /** 0~24km 의 1km 자리(namhangang-0-24.ts) */ 'rock40' | 'lane60' | 'rest90' | 'road14' | /** 용담대교 교각 하나 */ 'pier14' | 'kudzu210' | 'wall240' | 'bank985' | 'yard115' | 'gab190' | 'yard200' | 'yangsu119' | 'rest63' | 'deck170' | 'lane20' | /** 다산로의 옹벽과 강 쪽 돌담 */ 'dasan' | 'rocks415' | /** 국수역 앞 택시 타는 곳의 둥근 지붕과 천막 */ 'guksu205' | 'lane58' | /** 고가 끝의 받침 */ 'seat145' | /** 다리 밑길의 받침벽 */ 'under185' | 'farm245' | 'shed165' | 'yard445' | /** 활주로의 바리케이드, 낙석 막이 줄(namhangang-48-97.ts) */ 'runway50' | 'wire94' | 'thuja96' | /** 멈춤 턱, 논길 옆 물길(namhangang-97-128.ts) */ 'stop123' | 'ditch100' | 'vine120' | /** 팔당 네거리의 전봇대와 전깃줄(namhangang-paldang-poles.ts) */ 'poles18' | /** 양평 미술관 앞의 전봇대와 표지(namhangang-museum.ts) */ 'museum' | 'way72' | 'way76' | 'way21' | 'way84' | 'way87' | 'way88' | 'way3' | /** 제2팔당대교(namhangang-ramps.ts) */ 'ramps' | OverLook | Look2245 | 'park46' | 'park53' | 'leports'; from: number; to: number };
/** 땅을 길 높이로 고르는 둥근 자리 */
export type PadDef = { type: 'pad'; from: number; to: number; lat: number; h: number; /** 높이만 고르고 풀과 관목은 그대로 둔다 */ soft?: boolean };
export { ownDeck } from './namhangang-decks';

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
const FONT = "'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
/** 글씨판 */
const board = (w: number, h: number, bg: string, draw: (g: CanvasRenderingContext2D) => void) => std('#ffffff', { map: canvasTexture(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; draw(g); }) });
const words = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, color: string, weight = 700) => { g.fillStyle = color; g.font = `${weight} ${px}px ${FONT}`; g.fillText(t, x, y); };

export async function buildPlaces(pace: Pace, field: TerrainField, land: (x: number, z: number) => number | undefined = () => undefined) {
  const group = new THREE.Group();
  for (const w of field.data.def.works ?? []) if (w.type === 'place') { if (pace.due) await pace.rest(); if (w.look === 'park46' || w.look === 'park53') buildPark(field, group, w.look, w.from, w.to); else if (w.look === 'leports') buildLeports(field, group, land); else if (is2245(w.look)) build2245(field, group, w.look, w.from, w.to); else if (isOver(w.look)) buildOver(field, group, w.look, w.from); else ({ paldang: paldangBridge, dam, sinwon, sinwon16, farm121, lane15, hill26, rock40, lane60, rest90, road14, pier14, kudzu210, wall240, bank985, yard115, gab190, yard200, yangsu119, rest63, deck170, lane20, cliff45, dasan, rocks415, guksu205, lane58, seat145: (f: TerrainField, g: THREE.Group, s: number) => under185(f, g, s, true), under185: (f: TerrainField, g: THREE.Group, s: number) => under185(f, g, s, false), farm245, shed165, yard445, bridge30, brook64, road25, boulders29, wave46, steps64, gates47, runway50, wire94, thuja96, stop123, ditch100, vine120, pump388, pump436, oil444, poles18: paldangPoles, museum: museumYard, guksu, asin, yudo, bokpo, band58, cafe16, way72, way76, way21, way84, way87, way88, way3, ramps: buildRamps })[w.look](field, group, w.from, w.to); }
  return group;
}
const mesh = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, floor = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; if (floor) o.userData.floor = true; g.add(o); return o; };

// --- 팔당대교 -------------------------------------------------------------
/** 옆 거리(자전거길 가운데가 0): 난간 1.22, 붉은 길 ±1, 연두 파이프 -1.15, 가드레일 -1.42, 찻길 -1.6~-8.2, 중앙분리대 -8.2~-10.2, 맞은편 찻길 -16.8, 맞은편 난간 -19.4 */
function paldangBridge(field: TerrainField, g: THREE.Group, _from: number, END: number) {
  const route = field.route, BACK = -420, FAR = Math.min(END, route.length), o = route.at(0);
  const st = (s: number): Station => (s < 0 ? { x: o.x + o.tx * s, y: o.y, z: o.z + o.tz * s, tx: o.tx, tz: o.tz } : { ...route.at(s) });
  const V = (s: number, l: number, h: number) => { const p = st(s); return new THREE.Vector3(p.x - p.tz * l, p.y + h, p.z + p.tx * l); };
  const line = (a: number, b: number) => { const n = Math.max(1, Math.ceil((b - a) / 6)); return Array.from({ length: n + 1 }, (_, i) => st(a + ((b - a) * i) / n)); };
  const concrete = weathered(std('#a39a89'), 1.2), road = weathered(std('#b3a591'), 1), white = weathered(std('#dfe4e6', { roughness: 0.6 }), 0.5), steel = weathered(std('#9ba3a3', { roughness: 0.55, metalness: 0.2 }), 0.8), green = std('#a8bd86', { roughness: 0.6 }), yellow = weathered(std('#c99a1c'), 1), paint = weathered(std('#cfccc2'), 1), red = weathered(std('#a8412f'), 0.7);
  const stripes = std('#ffffff', { map: canvasTexture(256, 512, (c) => { c.fillStyle = '#e2b512'; c.fillRect(0, 0, 256, 512); c.fillStyle = '#26272b'; for (const y of [-256, 256]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + 90); c.lineTo(256, y + 346); c.lineTo(0, y + 256); c.fill(); } const r = rng(3); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,250,230' : '30,28,24'},0.08)`; c.fillRect(r() * 256, r() * 512, 2 + r() * 8, 2 + r() * 5); } }, true) });
  const S = (a: number, b: number, sec: [number, number][], m: THREE.Material, closed = false, len = 1, floor = false) => { for (let s = a; s < b - 0.1; s += 160) mesh(g, sweep(line(s, Math.min(b, s + 160)), sec, len, closed), m, floor); };
  // 상판과 상자 거더
  S(BACK, FAR, [[1.45, 0.02], [1.45, -0.5], [-1, -0.75], [-1.8, -2.6], [-7.6, -2.6], [-8.6, -0.75], [-9, -0.5], [-9, -0.13], [1, -0.13], [1, 0.02]], concrete, true);
  S(BACK, FAR, [[-9, -0.13], [-9, -0.5], [-9.8, -0.75], [-10.8, -2.6], [-16.6, -2.6], [-17.4, -0.75], [-19.8, -0.5], [-19.8, 0.02], [-17.5, 0.02], [-17.5, -0.13]], concrete, true);
  S(BACK, FAR, [[-8.2, -0.11], [-1.5, -0.11]], road, false, 1, true); S(BACK, FAR, [[-17.1, -0.11], [-10.2, -0.11]], road);
  S(BACK, 0, [[-1.1, 0.012], [1.05, 0.012]], red); S(BACK, FAR, [[1.02, 0], [1.02, 0.12], [1.45, 0.12], [1.45, 0]], concrete, true); S(BACK, FAR, [[-19.8, 0], [-19.8, 0.12], [-19.3, 0.12], [-19.3, 0]], concrete, true);
  for (const l of [-7.95, -10.45]) S(BACK, FAR, [[l - 0.07, -0.1], [l + 0.07, -0.1]], yellow); for (const l of [-1.9, -16.75]) S(BACK, FAR, [[l - 0.06, -0.1], [l + 0.06, -0.1]], paint);
  // 맞은편 차로는 다리 끝에서 OSM 의 연결로 선을 따라 왼쪽으로 굽는다. 실제로는 경강로를 넘어 돌아 내려가지만 높이 자료가 없어, 경강로에 닿는 자리까지만 땅으로 내려 잇는다(어림)
  if (FAR > 300) {
    const c = st(350), at = (f: number, l: number, y: number) => new THREE.Vector3(c.x + c.tx * f - c.tz * l, y, c.z + c.tz * f + c.tx * l), end = at(36, -40, 0), foot = field.height(end.x, end.z) + 0.3, top = V(FAR, -14.4, 0).y;
    const curve = new THREE.CatmullRomCurve3([V(FAR - 14, -14.4, 0), V(FAR, -14.4, 0), at(-14, -20.5, 0), at(2, -26, 0), at(19, -33, 0), end], false, 'centripetal'), run: Station[] = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60, p = curve.getPoint(0.2 + u * 0.8), q = curve.getTangent(0.2 + u * 0.8), e = Math.hypot(q.x, q.z), v = u * u * (3 - 2 * u); run.push({ x: p.x, y: top + (foot - top) * (u * 0.5 + v * 0.5), z: p.z, tx: q.x / e, tz: q.z / e }); }
    const lay = (sec: [number, number][], m: THREE.Material, closed: boolean, floor = false) => mesh(g, sweep(run, sec, 1, closed), m, floor);
    lay([[5.4, -0.13], [5.4, -0.5], [3.6, -2.6], [-3.6, -2.6], [-5.4, -0.5], [-5.4, 0.02], [-3.1, 0.02], [-3.1, -0.13]], concrete, true); lay([[-2.7, -0.11], [4.2, -0.11]], road, false); lay([[-5.4, 0], [-5.4, 0.62], [-5.1, 0.62], [-5.1, 0]], concrete, true); lay([[5.1, -0.13], [5.1, 0.55], [5.4, 0.55], [5.4, -0.13]], concrete, true); lay([[-2.41, -0.1], [-2.29, -0.1]], paint, false);
  }
  const dash = new BeamBatch(); for (let s = -200; s < FAR - 3; s += 8) for (const l of [-4.95, -13.6]) dash.add(V(s, l, -0.105), V(s + 3, l, -0.105), 0.12, 0.012); g.add(dash.build(paint, false));
  // 노랑·검정 중앙분리대
  S(BACK, FAR, [[-10.2, -0.12], [-10.15, 0.17], [-9.25, 0.2], [-9.15, 0.2], [-8.25, 0.17], [-8.2, -0.12]], stripes, false, 3.8);
  // 가드레일과 연두 파이프
  const rail = new BeamBatch(), pipe = new BeamBatch(), post = new BeamBatch(), block = new BeamBatch();
  for (let s = -160; s < FAR - 1.85; s += 1.85) { const e = s + 1.85; post.add(V(s, -1.15, 0), V(s, -1.15, 0.84), 0.17); pipe.add(V(s, -1.15, 0.9), V(e, -1.15, 0.9), 0.1); for (const h of [0.36, 0.5, 0.64, 0.72]) rail.add(V(s, -1.44, h - 0.12), V(e, -1.44, h - 0.12), h > 0.7 ? 0.1 : 0.05, h > 0.7 ? 0.03 : 0.085); post.add(V(s, -1.42, -0.1), V(s, -1.42, 0.6), 0.1);
    for (const h of [0.42, 0.6, 0.76]) rail.add(V(s, -17.35, h), V(e, -17.35, h), 0.06, 0.1); if (Math.round(s / 1.85) % 2) block.add(V(s, -17.35, -0.02), V(s + 1, -17.35, -0.02), 0.45, 0.22), post.add(V(s + 0.5, -17.4, 0), V(s + 0.5, -17.4, 0.78), 0.12); }
  g.add(rail.build(steel), pipe.build(green), post.build(steel), block.build(weathered(std('#77756e'), 1)));
  // 안쪽으로 굽은 흰 세로살 난간. 먼 곳은 살을 성기게
  for (const [l, e] of [[1.24, -1], [-19.5, 1]] as const) for (let c = -200; c < FAR; c += 60) {
    const b = new BeamBatch(), far = c < -60 || l < 0, gap = far ? 0.26 : 0.132, end = Math.min(c + 60, FAR);
    for (let s = c; s < end; s += 1.85) { b.add(V(s, l, 0), V(s, l, 1.45), 0.13, 0.2); b.add(V(s, l, 1.42), V(s, l + e * 0.36, 2.2), 0.13, 0.2); const q = Math.min(end, s + 1.85); for (const [h, k] of [[0.17, 0], [2.17, 0.35]]) b.add(V(s, l + e * k, h), V(q, l + e * k, h), 0.07, 0.05); b.add(V(s, l + e * 0.03, 1.12), V(q, l + e * 0.03, 1.12), 0.02); }
    for (let s = c + gap; s < end; s += gap) { b.add(V(s, l, 0.17), V(s, l, 1.45), far ? 0.05 : 0.035); b.add(V(s, l, 1.45), V(s, l + e * 0.35, 2.17), far ? 0.05 : 0.035); }
    g.add(b.build(white));
  }
  // 분리대의 두 팔 가로등과 교각
  const lamps: THREE.BufferGeometry[] = [], piers: THREE.BufferGeometry[] = [];
  for (let s = -141; s < FAR; s += 43) { const p = V(s, -9.2, 0.1), q = st(s), m = T(p.x, p.y, p.z, Math.atan2(-q.tx, -q.tz)); for (const k of [cyl(0.07, 0.12, 9.6, 8, '#cfd3d2', T(0, 4.8, 0)), box(3.4, 0.07, 0.07, '#cfd3d2', T(0, 9.6, 0)), ...[-1, 1].map((e) => box(0.75, 0.09, 0.24, '#c3c7c6', T(e * 1.9, 9.62, 0)))]) lamps.push(k.applyMatrix4(m)); }
  for (let s = BACK + 20; s < FAR; s += 47) for (const l of [-4.7, -13.7]) { const p = V(s, l, 0), top = p.y - 2.6, bot = Math.min(field.natural(p.x, p.z), field.water) - 4, q = st(s), ry = Math.atan2(q.tx, q.tz); if (top - bot > 2) piers.push(box(6.6, 1.5, 2.4, '#a29d90', T(p.x, top - 0.75, p.z, ry)), box(4.2, top - bot, 1.9, '#9a9588', T(p.x, (top + bot) / 2, p.z, ry))); }
  mesh(g, merge(lamps), std('#ffffff', { vertexColors: true })); if (piers.length) mesh(g, merge(piers), weathered(std('#ffffff', { vertexColors: true }), 1.2));
}

// --- 팔당댐 ---------------------------------------------------------------
/** 양 끝은 OSM 의 팔당댐 공도교. 물 높이는 위 25m, 아래 8.5m */
function dam(field: TerrainField, g: THREE.Group, s: number) {
  // 터널 앞 주황 세모 표지: 난간 밖, 카메라 앞 7m
  const q = field.route.offset(s + 7, 4.9), qy = field.route.at(s + 7).y, sg = frameAt(g, q.x, qy, q.z, Math.atan2(-q.tx, -q.tz), 0.4); sg.block(0.07, 5, 0.07, '#8f979a', 0, 0.4, -0.05); sg.panel(1, 0.95, 0, 2.68, 0.02, std('#ffffff', { transparent: true, alphaTest: 0.4, map: canvasTexture(256, 240, (c) => { c.clearRect(0, 0, 256, 240); c.fillStyle = '#c22a1c'; c.beginPath(); c.moveTo(128, 6); c.lineTo(250, 232); c.lineTo(6, 232); c.fill(); c.fillStyle = '#e9992b'; c.beginPath(); c.moveTo(128, 58); c.lineTo(208, 206); c.lineTo(48, 206); c.fill(); c.fillStyle = '#26221c'; c.beginPath(); c.arc(128, 166, 28, 3.14, 0); c.lineTo(156, 200); c.lineTo(100, 200); c.fill(); }) })); sg.panel(0.95, 0.3, 0, 2.02, 0.02, board(190, 60, '#d9dcd9', (c) => words(c, '터널', 62, 32, 34, '#333'))); sg.block(0.9, 0.75, 0.2, '#3e8a6c', 0, 1.1, 0); sg.done();
}

// --- 역 앞 공통 ------------------------------------------------------------
/** 앞면을 보는 틀: +z 가 바깥, +x 가 앞에서 보아 오른쪽 */
type Frame = { m: THREE.Matrix4; add(geo: THREE.BufferGeometry, mat: THREE.Material): void; block(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rx?: number): void; panel(w: number, h: number, x: number, y: number, z: number, mat: THREE.Material, rx?: number): void; done(): void };
function frameAt(g: THREE.Group, x: number, y: number, z: number, ry: number, amount = 0.7): Frame {
  const m = T(x, y, z, ry), solid: THREE.BufferGeometry[] = [];
  return { m, add: (geo, mat) => { mesh(g, geo.applyMatrix4(m), mat); }, block: (w, h, d, c, px, py, pz, rx = 0) => { solid.push(box(w, h, d, c, T(px, py, pz, 0, rx)).applyMatrix4(m)); }, panel: (w, h, px, py, pz, mat, rx = 0) => { mesh(g, new THREE.PlaneGeometry(w, h).applyMatrix4(T(px, py, pz, 0, rx)).applyMatrix4(m), mat); }, done: () => { if (solid.length) mesh(g, merge(solid), weathered(std('#ffffff', { vertexColors: true }), amount)); } };
}
/** 방위각(북에서 시계 방향)을 바라보는 앞면의 회전 */
const facing = (az: number) => Math.PI - (az * Math.PI) / 180;
/** 흰 판 벽과 청록 유리 띠. bands: [왼쪽, 오른쪽, 아래, 위] m */
const tiled = (w: number, h: number, bands: [number, number, number, number][], tile = '#d8dadb', glass = '#5f9a92') => board(Math.min(2048, Math.round(w * 40)), Math.round(h * 40), tile, (c) => {
  const kx = c.canvas.width / w, ky = 40, r = rng(Math.round(w * 7)); for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,126,132'},0.06)`; c.fillRect(Math.floor(r() * (w / 1.2)) * 1.2 * kx, Math.floor(r() * (h / 0.6)) * 0.6 * ky, 1.2 * kx, 0.6 * ky); }
  c.fillStyle = 'rgba(120,126,130,0.42)'; for (let x = 0; x < w; x += 1.2) c.fillRect(x * kx, 0, 1.6, h * ky); for (let y = h; y > 0; y -= 0.6) c.fillRect(0, y * ky, c.canvas.width, 1.4);
  for (const [a, b, lo, hi] of bands) { const q = c.createLinearGradient(0, (h - hi) * ky, 0, (h - lo) * ky); q.addColorStop(0, '#8fb9b3'); q.addColorStop(0.5, glass); q.addColorStop(1, '#2d4a4a'); c.fillStyle = q; c.fillRect(a * kx, (h - hi) * ky, (b - a) * kx, (hi - lo) * ky); c.fillStyle = '#e3e6e6'; const n = Math.max(1, Math.round((b - a) / 1.5)); for (let i = 0; i <= n; i++) c.fillRect((a + ((b - a) * i) / n) * kx - 2, (h - hi) * ky, 4, (hi - lo) * ky); const rows = Math.max(1, Math.round((hi - lo) / 1.1)); for (let i = 0; i <= rows; i++) c.fillRect(a * kx, (h - lo - ((hi - lo) * i) / rows) * ky - 2, (b - a) * kx, 4); }
});
/** 유리문 */
const doors = (w: number, h: number, n: number) => board(Math.round(w * 80), Math.round(h * 80), '#1d2629', (c) => { const W = c.canvas.width, H = c.canvas.height; for (let i = 0; i < n; i++) { const q = c.createLinearGradient((i * W) / n, 0, ((i + 1) * W) / n, H); q.addColorStop(0, i % 2 ? '#1b3a3a' : '#0f1518'); q.addColorStop(1, i % 2 ? '#38605c' : '#28343a'); c.fillStyle = q; c.fillRect((i * W) / n + 4, 4, W / n - 8, H - 8); } c.fillStyle = '#a9b0b2'; for (let i = 0; i <= n; i++) c.fillRect((i * W) / n - 4, 0, 8, H); c.fillRect(0, 0, W, 8); });
/** 평평한 바닥 그림: 꼭짓점은 기준점에서 [오른쪽(동), 위(북)] m */
const ground = (g: THREE.Group, pts: [number, number][], x: number, y: number, z: number, mat: THREE.Material, floor = false, bend?: (x: number, z: number) => number) => {
  let s: THREE.BufferGeometry = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))); s.rotateX(-Math.PI / 2); s.translate(x, y, z);
  if (bend) { // 기울기를 따르게 세모를 4m 안쪽으로 나눈다
    const a = s.toNonIndexed().attributes.position, out: number[] = [], cut = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3): void => { const d = [p.distanceTo(q), q.distanceTo(r), r.distanceTo(p)], k = d.indexOf(Math.max(...d)); if (d[k] < 4) { for (const v of [p, q, r]) out.push(v.x, v.y + bend(v.x, v.z), v.z); return; } const [u, v, w] = k === 0 ? [p, q, r] : k === 1 ? [q, r, p] : [r, p, q], m = u.clone().lerp(v, 0.5); cut(u, m, w); cut(m, v, w); }, V = (i: number) => new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i));
    for (let i = 0; i < a.count; i += 3) cut(V(i), V(i + 1), V(i + 2)); s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((out.length / 3) * 2), 2)); s.computeVertexNormals();
  }
  mesh(g, s, mat, floor).castShadow = false;
};
const flatMat = (color: string, k: number) => weathered(std(color, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 }), 1);
const poleLamp = (x: number, y: number, z: number, ry: number, h: number, arm: number, c = '#9aa2a4') => [cyl(0.06, 0.1, h, 8, c, T(x, y + h / 2, z)), ...[box(arm, 0.07, 0.07, c, T(arm / 2, h + arm * 0.13, 0, 0, 0, 0.26)), box(0.8, 0.12, 0.26, c, T(arm + 0.25, h + arm * 0.27, 0, 0, 0, 0.16))].map((q) => q.applyMatrix4(T(x, y, z, ry)))];
const zebra = (g: THREE.Group, x: number, y: number, z: number, ry: number, width: number, depth: number, /** 달리는 쪽으로 오르는 기울기 */ rise = 0) => { const m = flatMat('#d5d5cf', 9), out: THREE.BufferGeometry[] = []; for (let u = -width / 2; u < width / 2; u += 0.95) out.push(new THREE.PlaneGeometry(0.48, depth).rotateX(-Math.PI / 2).applyMatrix4(T(u + 0.24, 0, 0))); mesh(g, merge(out).rotateX(Math.atan(rise)).applyMatrix4(T(x, y, z, ry)), m).castShadow = false; };

/** 땅이나 길을 따라가는 띠: [거리, 옆] 점을 잇는다 */
function strokes(field: TerrainField, g: THREE.Group) {
  const route = field.route, P = (q: number, l: number, h = 0) => { const p = route.offset(q, l), y = Math.abs(l) < 1.5 ? p.y : Math.max(p.y - 0.015, field.height(p.x, p.z) + 0.125); return new THREE.Vector3(p.x, y + h, p.z); };
  const tri = (list: [number, number][], m: THREE.Material) => { const q = new THREE.BufferGeometry(), v = list.map(([a, b]) => P(a, b, 0.02)); q.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((p) => [p.x, p.y, p.z]), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((p) => [p.x, p.z]), 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap(() => [0, 1, 0]), 3)); mesh(g, q, m).castShadow = false; };
  const line = (pts: [number, number][], w: number, m: THREE.Material) => {
    const out: [number, number][] = [], fine: [number, number][] = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 0; k < n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } fine.push(pts[pts.length - 1]);
    const side = (i: number, e: number): [number, number] => { const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [fine[i][0] - ((b[1] - a[1]) / L) * e, fine[i][1] + ((b[0] - a[0]) / L) * e]; };
    for (let i = 0; i < fine.length - 1; i++) { const a = side(i, -w / 2), b = side(i, w / 2), c = side(i + 1, -w / 2), d = side(i + 1, w / 2); out.push(a, b, c, b, d, c); } tri(out, m);
  };
  /** 앞(dir 1)이나 뒤(-1)를 가리키는 화살표 */
  const arrow = (q: number, l: number, dir: number, size: number, m: THREE.Material) => { line([[q - dir * size * 0.5, l], [q + dir * size * 0.1, l]], size * 0.13, m); const t: [number, number][] = [[q + dir * size * 0.5, l], [q + dir * size * 0.05, l - size * 0.19], [q + dir * size * 0.05, l + size * 0.19]]; tri(dir > 0 ? t : [t[0], t[2], t[1]], m); };
  return { P, line, arrow };
}
const both = (color: string, k: number) => { const m = flatMat(color, k); m.side = THREE.DoubleSide; return m; };
// --- 8번 팔당유원지 앞(2015-06) -------------------------------------------
/** 넓은 포장 한가운데로 지나는 자전거길. 노란 줄에서 잰 자리는 참고 자료의 카메라 높이로 어림했다 */
function yudo(field: TerrainField, g: THREE.Group, s: number) {
  const { P, line, arrow } = strokes(field, g), white = both('#d6d5cd', 8), yellow = both('#d3a52c', 8), bits: THREE.BufferGeometry[] = [];
  // 자전거길과 찻길 사이의 낮은 턱, 오른쪽 배수로 덮개
  const at = (l: number, q: number) => { const p = P(q, l); return { ...field.route.at(q), x: p.x, y: p.y, z: p.z }; }, run = (a: number, b: number, l: number) => Array.from({ length: Math.ceil((b - a) / 2) + 1 }, (_, i) => at(l, Math.min(b, a + i * 2)));
  mesh(g, sweep(run(s - 45, s + 31, -1.78), [[-0.14, -0.1], [-0.14, 0.06], [0.14, 0.06], [0.14, -0.1]], 1, true), weathered(std('#9d998c'), 1.6));
  mesh(g, sweep(run(s - 45, s + 31, 3), [[-0.15, 0.012], [0.15, 0.012]], 1), both('#55575a', 5)).castShadow = false; for (const l of [2.8, 3.2]) line([[s - 45, l], [s + 31, l]], 0.08, both('#a8a79f', 6));
  // 찻길의 흰 줄과 노란 줄, 화살표, 정지선
  line([[s - 40, -6.2], [s + 5, -5.3], [s + 19, -4], [s + 40, -3.4]], 0.14, white); line([[s + 13, -19], [s + 10.5, -14], [s + 8.4, -9.4], [s + 6.6, -6.6], [s + 5, -5.4]], 0.22, yellow); line([[s + 2, -30], [s + 5.5, -18], [s + 9.5, -12.6]], 0.14, white);
  arrow(s + 6.4, -9.4, -1, 3, white); arrow(s + 5, -15, -1, 3, white);
  for (const [a, b] of [[[4, 6.5], [6.5, 14.4]], [[9, 6.2], [11.5, 13.6]], [[14, 6], [16.5, 12.8]]] as [[number, number], [number, number]][]) line([[s + a[0], a[1]], [s + b[0], b[1]]], 0.12, white);
  // 찻길과 자전거길 사이의 난간은 2025년 참고 자료에서 은색 고리로 바뀌었다(namhangang-paldang.ts 의 hoops)
  // 가로 신호등 둘을 단 기둥
  const p = P(s + 17, -6.4), ahead = field.route.at(s + 17), ry = Math.atan2(-ahead.tz, ahead.tx) - Math.PI / 2, M = T(p.x, p.y, p.z, ry), grey = '#a6acad', put = (q: THREE.BufferGeometry) => bits.push(q.applyMatrix4(M));
  put(cyl(0.09, 0.14, 8.1, 12, grey, T(0, 4.05, 0))); put(box(8, 0.09, 0.09, grey, T(4, 6.2, 0, 0, 0, 0.02))); put(box(3.6, 0.06, 0.06, grey, T(1.7, 7.1, 0, 0, 0, -0.42)));
  for (const u of [3.9, 7.4]) { put(box(1.25, 0.42, 0.22, '#34383a', T(u, 5.95, 0))); [['#5b1f1c', -0.4], ['#f0b323', 0], ['#1d4a34', 0.4]].forEach(([c, d]) => put(cyl(0.14, 0.14, 0.26, 14, c as string, T(u + (d as number), 5.95, 0.01, 0, Math.PI / 2)))); }
  // 다산문화의거리 들머리: 검은 선돌 둘과 둥근 돌다리 모양 담, 네모 화분
  const stone = (q: number, l: number, w: number, h: number) => { const c = P(q, l); bits.push(box(w, h, 0.42, '#23262a', T(c.x, c.y + h / 2, c.z, ry + 0.12)), box(w + 0.5, 0.35, 0.9, '#8d8a80', T(c.x, c.y + 0.12, c.z, ry + 0.12))); }; stone(s + 10, -7.3, 0.92, 3.35); stone(s + 13.2, -7.6, 0.85, 3.45);
  const arc = Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = P(s + 9.4 + t * 1.6, -11.6 + t * 3.7); return { x: q.x, z: q.z, y: q.y, h: 0.55 + Math.sin(t * Math.PI) * 0.75 }; });
  for (let i = 0; i < 12; i++) { const a = arc[i], b = arc[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); bits.push(box(0.35, a.h, L + 0.03, '#a5a196', T((a.x + b.x) / 2, a.y + a.h / 2, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z)))); }
  for (const [q, l] of [[8.4, -12.4], [11.6, -5.9], [15, -6], [18.4, -5.6], [22, -5.3]]) { const c = P(s + q, l); bits.push(box(1.1, 0.62, 0.8, '#b7b3a8', T(c.x, c.y + 0.31, c.z, ry)), box(0.9, 0.05, 0.6, '#5b5142', T(c.x, c.y + 0.63, c.z, ry))); }
  // 횡단도 건너(1.89km): 흰 팔각 화단과 풀, 그 앞의 신호등 기둥과 파란 표지 둘, 길 왼쪽의 신호등 기둥(2025년 11월 참고 자료)
  const spot = (x: number, z: number) => new THREE.Vector3(x, field.height(x, z) + 0.1, z), bed = spot(-4884, -301), tuft = new BeamBatch(), rnd = (i: number) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  bits.push(cyl(1.45, 1.5, 0.55, 8, '#d9d7cf', T(bed.x, bed.y + 0.2, bed.z, 0.4)), cyl(1.28, 1.28, 0.04, 8, '#5a4d39', T(bed.x, bed.y + 0.49, bed.z, 0.4)));
  for (let i = 0; i < 420; i++) { const a = rnd(i) * 6.283, d = Math.sqrt(rnd(i + 500)) * 1.2, x = bed.x + Math.cos(a) * d, z = bed.z + Math.sin(a) * d, h = 0.4 + rnd(i + 900) * 0.35; tuft.add(new THREE.Vector3(x, bed.y + 0.45, z), new THREE.Vector3(x + (rnd(i + 1300) - 0.5) * 0.3, bed.y + 0.45 + h, z + (rnd(i + 1700) - 0.5) * 0.3), 0.022); }
  g.add(tuft.build(std('#7f8c45', { roughness: 0.95 })));
  const face = Math.atan2(-1, 0), signal = (x: number, z: number, walk: boolean) => {
    const c = spot(x, z); bits.push(cyl(0.075, 0.09, 5.4, 12, '#a6acad', T(c.x, c.y + 2.7, c.z)), box(0.3, 0.95, 0.26, '#34383a', T(c.x - 0.22, c.y + 4.9, c.z, face)));
    for (const [n, col] of [[0.3, '#5b1f1c'], [0, '#6b5416'], [-0.3, '#1d4a34']] as const) bits.push(cyl(0.1, 0.1, 0.05, 14, col, T(c.x - 0.36, c.y + 4.9 + n, c.z, 0, 0, Math.PI / 2)));
    if (walk) { bits.push(box(0.34, 0.72, 0.26, '#2b2e30', T(c.x - 0.2, c.y + 2.6, c.z, face))); for (const [n, col] of [[0.17, '#c23127'], [-0.17, '#16382a']] as const) bits.push(box(0.03, 0.26, 0.24, col, T(c.x - 0.34, c.y + 2.6 + n, c.z))); }
  };
  signal(-4885.7, -301.4, true); signal(-4887, -309.6, true);
  { const c = spot(-4885.3, -299.9), tri = cyl(0.42, 0.42, 0.03, 3, '#2a62b8', T(0, 0, 0, 0, 0, Math.PI / 2)); bits.push(cyl(0.035, 0.035, 3.1, 10, '#a6acad', T(c.x, c.y + 1.55, c.z)), tri.applyMatrix4(T(c.x - 0.05, c.y + 2.9, c.z, 0, -Math.PI / 2)), cyl(0.33, 0.33, 0.03, 24, '#2a62b8', T(c.x - 0.05, c.y + 2.2, c.z, 0, 0, Math.PI / 2))); }
  // 고가 밑의 주황 시선유도봉
  for (let i = 0; i < 12; i++) { const c = P(s + 20 + i * 2.6, -9.6 + i * 0.32); bits.push(cyl(0.045, 0.05, 0.75, 8, '#d2532b', T(c.x, c.y + 0.37, c.z)), cyl(0.12, 0.14, 0.05, 8, '#3a3a38', T(c.x, c.y + 0.03, c.z))); }
  mesh(g, merge(bits), weathered(std('#ffffff', { vertexColors: true, roughness: 0.8 }), 0.8));
}
// --- 58번 신원리 마을 어귀(2026-09) ----------------------------------------
/** 마을 찻길이 붉은 자전거길을 비스듬히 건너는 자리. 양쪽 비탈 턱에 노랗고 흰 띠가 있다. from 은 자전거길의 흰 턱 */
function band58(field: TerrainField, g: THREE.Group, from: number) {
  const { line } = strokes(field, g), white = both('#d3d1c8', 8), yellow = both('#d8a63c', 8), red = both('#7c3632', 7), dash = both('#d3a52c', 9);
  line([[from - 1.4, 0], [from + 1.4, 0]], 2.7, white); line([[from + 7, 0], [from + 29, 0]], 2.7, red);
  for (let q = from + 8; q < from + 28; q += 5) line([[q, 0], [q + 2.4, 0]], 0.13, dash);
  const ramp = (a: number, b: number, l0: number, l1: number) => { for (let q = a, i = 0; q < b; q += 1.1, i++) line([[q + 0.55, l0], [q + 0.55, l1]], 1.1, i % 2 ? yellow : white); };
  ramp(from + 8, from + 21.2, -5.9, -3.45); ramp(from + 24, from + 33, 4.75, 7.2);
}
/** 16.34km 길가 찻집: 골판을 두른 짙은 회색 상자에 접이식 유리문과 흰 차양(참고 자료). 크기는 참고 자료의 지붕에서 쟀고 높이는 어림이다 */
function cafe16(field: TerrainField, g: THREE.Group, s: number) {
  const c = field.route.offset(s, 5.1), f = frameAt(g, c.x, c.y, c.z, facing(44), 0.4), dark = '#454b4e'; f.block(8, 3.1, 3, dark, 0, 1.55, 0); f.block(8.1, 0.12, 3.1, '#dfe3e4', 0, 3.16, 0); f.block(8, 0.08, 0.7, '#dfe3e2', 0, 2.5, 1.8); f.block(7.4, 2.1, 0.04, '#1d2427', 0, 1.2, 1.5);
  for (let i = 0; i <= 9; i++) f.block(0.07, 2.1, 0.08, '#101314', -3.7 + i * 0.822, 1.2, 1.53); for (let i = 0; i < 26; i++) f.block(0.05, 0.6, 0.03, '#596064', -3.9 + i * 0.312, 2.82, 1.51); f.done();
}
// --- 72·76번 길가 기둥과 안내판(2026-09) ------------------------------------
/** 콘크리트 전봇대. arm 이 있으면 꼭대기 가까이에 가로대와 애자를 단다 */
function utility(field: TerrainField, s: number, lat: number, h: number, arm: boolean) {
  const p = field.route.offset(s, lat), y = field.height(p.x, p.z) - 0.1, m = T(p.x, y, p.z, Math.atan2(-p.tz, p.tx) + Math.PI / 2), c = '#a29d90';
  return [cyl(0.095, 0.17, h, 10, c, T(0, h / 2, 0)), ...(arm ? [box(1.9, 0.08, 0.08, '#6d706d', T(0, h - 1.1, 0)), ...[-0.85, -0.45, 0.45, 0.85].map((u) => cyl(0.05, 0.06, 0.2, 6, '#5c5450', T(u, h - 1.24, 0)))] : [])].map((q) => q.applyMatrix4(m));
}
function way72(field: TerrainField, g: THREE.Group, s: number) {
  const bits = [...utility(field, s + 15.3, 2.7, 11.6, true)];
  for (const [d, l, h] of [[5.6, -2.95, 5], [14.3, -4.4, 2.6]]) { const p = field.route.offset(s + d, l); bits.push(cyl(0.06, 0.075, h, 8, '#8a8578', T(p.x, field.height(p.x, p.z) + h / 2, p.z))); }
  // 파란 안내판: 글씨는 읽을 수 없어 위쪽 파란 바탕과 아래 흰 칸만 옮긴다
  const p = field.route.offset(s + 10, -3.75), y = field.height(p.x, p.z), ry = Math.atan2(-p.tx, -p.tz), o = mesh(g, new THREE.BoxGeometry(1.05, 1.3, 0.05), board(210, 260, '#2f86bd', (c) => { c.fillStyle = '#e4e6e2'; c.fillRect(8, 180, 194, 72); c.fillStyle = '#6d7072'; c.fillRect(16, 200, 78, 40); c.fillRect(120, 192, 60, 48); }));
  o.applyMatrix4(T(p.x, y + 1.2, p.z, ry)); bits.push(cyl(0.05, 0.05, 0.7, 8, '#3d86b4', T(p.x, y + 0.3, p.z)));
  mesh(g, merge(bits), std('#ffffff', { vertexColors: true }));
}
/** 창고 앞마당 어귀의 전봇대와 가로등 */
function way76(field: TerrainField, g: THREE.Group, s: number) {
  const p = field.route.offset(s, 4.9), y = field.height(p.x, p.z), m = T(p.x, y, p.z, Math.atan2(-p.tz, p.tx) + Math.PI / 2);
  const far = (e: number) => new THREE.Vector3(e, 0, 0).applyMatrix4(T(0, 0, 0, Math.atan2(-p.tz, p.tx) + Math.PI / 2)).dot(new THREE.Vector3(-p.tz, 0, p.tx)), e = far(1) > 0 ? -1 : 1; // 길 쪽으로 뻗는다
  mesh(g, merge([...utility(field, s, 4.9, 10, false), ...[box(1.5, 0.05, 0.05, '#8f9698', T(e * 0.75, 6.8, 0)), box(0.55, 0.1, 0.2, '#c9ccca', T(e * 1.6, 6.8, 0))].map((q) => q.applyMatrix4(m))]), std('#ffffff', { vertexColors: true }));
}
/** 전봇대만 있는 곳: [앞, 옆, 키, 가로대] */
const poles = (field: TerrainField, g: THREE.Group, s: number, list: [number, number, number, boolean][], more: THREE.BufferGeometry[] = []) => { mesh(g, merge([...list.flatMap(([d, l, h, arm]) => utility(field, s + d, l, h, arm)), ...more]), std('#ffffff', { vertexColors: true })); };
const way84 = (field: TerrainField, g: THREE.Group, s: number) => poles(field, g, s, [[7.5, 3.7, 8.5, false], [13, -12, 11, true]]);
/** 88번: 왼쪽 전봇대의 가로대 셋, 오른쪽 비탈 밑의 콘크리트 상자 */
function way88(field: TerrainField, g: THREE.Group, s: number) {
  const p = field.route.offset(s + 6.2, -10.5), y = field.height(p.x, p.z), ry = Math.atan2(-p.tz, p.tx) + Math.PI / 2, arms: THREE.BufferGeometry[] = [];
  for (const [h, w] of [[8, 2.3], [7.2, 2.3], [6.3, 1.8]]) { const m = T(p.x, y + h, p.z, ry); arms.push(box(w, 0.1, 0.1, '#5f625f').applyMatrix4(m)); for (const u of [-0.45, -0.25, 0.25, 0.45]) arms.push(cyl(0.05, 0.07, 0.24, 6, '#6a5f58', T(u * w, 0.16, 0)).applyMatrix4(m)); }
  const q = field.route.offset(s + 9, 3.4), b = box(1, 0.9, 1.5, '#a9a598', T(q.x, q.y + 0.4, q.z, Math.atan2(q.tx, q.tz))); poles(field, g, s, [[6.2, -10.5, 9.8, false]], [...arms, b]);
}
/** 87번: 화단의 빨간 반사경과 오른쪽 찻길을 건너는 노랑·흰 줄 */
function way87(field: TerrainField, g: THREE.Group, s: number) {
  const { line } = strokes(field, g), white = both('#d6d5cd', 8), yellow = both('#d3a52c', 8), p = field.route.offset(s + 4.3, -1.95), ry = Math.atan2(-p.tx, -p.tz), m = T(p.x, p.y, p.z, ry), red = std('#c5301f', { roughness: 0.5 });
  mesh(g, new THREE.CylinderGeometry(0.045, 0.045, 2.5, 10).applyMatrix4(T(0, 1.25, 0)).applyMatrix4(m), red);
  for (const [h, r] of [[2.3, 0.32], [1.6, 0.32]]) { mesh(g, new THREE.TorusGeometry(r, 0.055, 10, 28).applyMatrix4(T(0, h, 0.08)).applyMatrix4(m), red); mesh(g, new THREE.CircleGeometry(r, 24).applyMatrix4(T(0, h, 0.08)).applyMatrix4(m), std('#8fa3a8', { roughness: 0.15, metalness: 0.6 })); }
  for (let i = 0; i < 9; i++) line([[s + 5 + (i % 2) * 0.05, 2.2 + i * 0.7], [s + 7.6, 2.2 + i * 0.7]], 0.36, i % 2 ? white : yellow);
}
/** 판자가 세로로 서게 무늬를 돌린다 */
const planks = (q: THREE.BufferGeometry) => { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, Math.floor(i / 2) * 0.64, i % 2); return q; };
/** 3번 왼쪽 경강로: 차로 줄은 0.4~0.87km 를 한 번에 그린다(namhangang-ramps.ts). 차는 세우지 않는다 */
function way3(_field: TerrainField, _g: THREE.Group, _s: number) {}
/** 21번 음식점 앞: 횡단보도와 정지선, 주황 봉, 오른쪽 판자 담, 음식점은 건물이라 여기서 만들지 않는다 */
function way21(field: TerrainField, g: THREE.Group, s: number) {
  const route = field.route, { line, P } = strokes(field, g), white = both('#dad9d1', 8), bits: THREE.BufferGeometry[] = [];
  for (let l = -1.15; l < 4.4; l += 0.92) line([[s + 1.4, l], [s + 3.6, l]], 0.46, white); line([[s + 5, 0.1], [s + 5, 1.2]], 0.32, white);
  for (let d = 2.4; d < 21; d += 1.5) { const p = P(s + d, 1.42); bits.push(cyl(0.045, 0.05, 0.74, 10, '#e2561f', T(p.x, p.y + 0.36, p.z)), cyl(0.05, 0.05, 0.07, 10, '#efe9df', T(p.x, p.y + 0.48, p.z)), cyl(0.05, 0.05, 0.07, 10, '#efe9df', T(p.x, p.y + 0.62, p.z)), cyl(0.13, 0.15, 0.05, 10, '#c94b1c', T(p.x, p.y + 0.02, p.z))); }
  const wall = Array.from({ length: 11 }, (_, i) => { const q = s - 6 + i * 2, p = route.at(q), o = route.offset(q, 5.1); return { ...p, x: o.x, z: o.z }; }); mesh(g, planks(sweep(wall, [[0, -0.3], [0, 1.55]], 1)), std('#ffffff', { map: plankFace(), side: THREE.DoubleSide }));
  mesh(g, merge(bits), std('#ffffff', { vertexColors: true, roughness: 0.7 }));
}
// --- 78번 복포천 다리(2026-09) ---------------------------------------------
/** 양쪽 콘크리트 턱 위의 흰 파이프 난간, 왼쪽 벽돌 보행교와 주황 손잡이의 검은 난간 */
function bokpo(field: TerrainField, g: THREE.Group, from: number, to: number) {
  const route = field.route, n = Math.round((to - from) / 2), V = (i: number, l: number, h: number) => { const p = route.offset(from + ((to - from) * i) / n, l); return new THREE.Vector3(p.x, p.y + h, p.z); }, line = Array.from({ length: n + 1 }, (_, i) => route.at(from + ((to - from) * i) / n));
  const white = new BeamBatch(), leg = new BeamBatch(), black = new BeamBatch(), wood = new BeamBatch(), kerb = weathered(std('#827d70'), 2);
  for (const e of [-1, 1]) mesh(g, sweep(line, [[e * 1.95 - 0.2, -0.7], [e * 1.95 - 0.2, 0.3], [e * 1.95 + 0.2, 0.3], [e * 1.95 + 0.2, -0.7]], 1, true), kerb);
  mesh(g, sweep(line, [[-2.15, -0.72], [2.15, -0.72], [2.15, -0.06], [-2.15, -0.06]].reverse() as [number, number][], 1, true), kerb);
  for (let i = 0; i <= n; i++) {
    for (const e of [-1, 1]) { leg.add(V(i, e * 1.95, 0.25), V(i, e * 2.02, 0.95), 0.12, 0.2); if (i < n) for (const [l, h, w] of [[1.86, 0.52, 0.075], [1.9, 0.74, 0.075], [2.02, 0.98, 0.1]]) white.add(V(i, e * l, h), V(i + 1, e * l, h), w); }
    // 바깥으로 휘었다가 안으로 굽은 기둥
    black.add(V(i, -3.86, -0.65), V(i, -3.94, 0), 0.1, 0.07); black.add(V(i, -3.94, 0), V(i, -3.8, 0.5), 0.09, 0.06);
    if (i < n) { wood.add(V(i, -3.78, 0.53), V(i + 1, -3.78, 0.53), 0.075); for (let k = 0; k < 7; k++) black.add(V(i, -3.88 + Math.abs(k - 3) * 0.012, -0.5 + k * 0.135), V(i + 1, -3.88 + Math.abs(k - 3) * 0.012, -0.5 + k * 0.135), 0.022); }
  }
  g.add(white.build(std('#cfd1cd', { roughness: 0.55 })), leg.build(std('#a3a6a5')), black.build(std('#26292b')), wood.build(std('#b06a4c')));
  const brick = canvasTexture(256, 256, (c) => { const r = rng(78); c.fillStyle = '#5d4c44'; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const v = r() * 22; c.fillStyle = `rgb(${128 + v},${98 + v},${86 + v})`; c.fillRect(i * 64 + (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29); } }, true);
  mesh(g, sweep(line, [[-3.95, -0.62], [-2.12, -0.62]], 1.6), weathered(std('#ffffff', { map: brick, side: THREE.DoubleSide }), 0.8)); mesh(g, sweep(line, [[-4.02, -0.95], [-4.02, -0.56], [-3.82, -0.56], [-3.82, -0.95]], 1, true), std('#a9adac')); mesh(g, sweep(line, [[-4, -0.95], [-2.1, -0.95], [-2.1, -0.65], [-4, -0.65]].reverse() as [number, number][], 1, true), kerb);
}

// --- 신원역 앞 --------------------------------------------------------------
function sinwon(field: TerrainField, g: THREE.Group, s: number) {
  const o = field.route.at(s), y = o.y, P = (e: number, n: number) => [o.x + e, o.z - n] as const, white = '#d9dbdd', blue = '#1c56a8';
  // 역 건물: 앞면은 남서쪽(237.5도), 길이 69m
  const [cx, cz] = P(1.5, 12), W = 69, H = 8.4, D = 13, f = frameAt(g, cx, y, cz, facing(237.5), 0.35), ex = 9.3;
  /* 벽은 땅속 1m 까지 내린다. 밑면이 땅 높이에 있으면 낮은 단으로 잘못 밟는다 */ f.block(W, H + 1, D, white, 0, (H - 1) / 2, -D / 2); f.panel(W, H, 0, H / 2, 0.03, tiled(W, H, [[2, 12, 2.1, 4.3], [16, 27, 2.1, 4.3], [31, 38, 2.1, 4.3], [49.5, 56.5, 2.2, 4.4], [59, 66, 5.4, 6.4]], '#d5d8db'));
  f.block(W + 1.4, 0.35, D + 2.4, '#a7a49c', 0, H + 0.35, -D / 2 + 0.4); f.block(17, 0.35, D + 3, '#b4b1a9', ex + 1, H + 1.7, -D / 2 + 1.2); f.block(15, 1.4, 6, white, ex, H + 0.8, -2.6);
  // 들머리: 처마, 파란 이름판, 문
  f.block(12.5, 0.5, 4, '#c5c8ca', ex, 5.1, 2, 0.14); f.panel(12.6, 1.25, ex, 6.05, 4.05, board(1280, 128, blue, (c) => { c.fillStyle = '#e8edf2'; c.beginPath(); c.arc(330, 64, 34, 0, 7); c.fill(); words(c, '신원', 480, 64, 66, '#ffffff'); words(c, 'Sinwon', 650, 70, 44, '#ffffff', 500); words(c, '新院', 860, 70, 40, '#dfe8f4', 500); words(c, '1', 1120, 64, 56, '#ffffff'); })); f.block(12.6, 1.25, 0.12, blue, ex, 6.05, 3.96);
  f.panel(7.5, 1.9, ex, 7.75, 4.02, std('#ffffff', { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, map: canvasTexture(768, 192, (c) => { c.clearRect(0, 0, 768, 192); c.textBaseline = 'middle'; words(c, '신 원 역', 90, 104, 160, '#28568f', 800); }) }));
  for (const q of [0, 0.35, 0.7, 1.05]) f.block(8, 0.1, 0.1, '#e4e7e9', ex, 7.1 + q, 3.9);
  f.block(7.4, 4.1, 0.3, '#4b5053', ex, 2.05, 0.05); f.panel(6.6, 2.9, ex, 1.5, 0.22, doors(6.6, 2.9, 6)); f.panel(6.9, 0.65, ex, 3.35, 0.24, board(1024, 96, blue, (c) => { words(c, '↑  타는 곳', 60, 48, 46, '#fff'); words(c, '여행안내소', 420, 48, 40, '#fff'); words(c, '승차권자동발매기', 700, 48, 34, '#fff'); }));
  f.done();
  // 60번 앞모습(길에서 왼쪽으로 49도)에서 잰 자리: d 앞으로, l 오른쪽
  const h40 = field.route.offset(s + 40, 0), hl = Math.hypot(h40.x - o.x, h40.z - o.z), wx = (h40.x - o.x) / hl, wz = (h40.z - o.z) / hl, c49 = Math.cos(0.855), s49 = Math.sin(0.855), fx = wx * c49 + wz * s49, fz = wz * c49 - wx * s49, C = (d: number, l: number): [number, number] => [fx * d - fz * l, -(fz * d + fx * l)];
  const off = (q: number, l: number): [number, number] => { const p = field.route.offset(s + q, l); return [p.x - o.x, o.z - p.z]; };
  /** 노선 포장 위에 서지 않게 왼쪽 길섶으로 민다 */
  const clear = (c: [number, number]): [number, number] => { const h = field.route.nearest(o.x + c[0], o.z - c[1], 12); return h && h.lateral > -3 ? off(h.s - s, -3) : c; };
  // 앞마당과 교차로 바닥. 길은 역 앞에서부터 내려가므로 바닥도 길 높이를 따른다
  const bend = (x: number, z: number) => { const h = field.route.nearest(x, z, 60); return h && h.s > s ? (field.route.at(h.s).y - y) * (1 - Math.min(1, Math.max(0, (h.d - 3.7) / 3.5))) : 0; };
  const road = flatMat('#6b6863', 1), curb = flatMat('#9f9886', 3), cream = flatMat('#c7bfa6', 4), wht = flatMat('#d9d8d0', 9), yel = flatMat('#cfa030', 9);
  /** 벽돌집 담의 자리(지도 좌표): 네거리 모퉁이에서 신원역 앞길을 따라 */
  const HOUSE: [number, number][] = [[5477.4, 1327.6], [5470.2, 1317.2], [5464.4, 1308.4], [5459.8, 1298.4]], spot60 = (x: number, z: number): [number, number] => [x - o.x, o.z - z];
  ground(g, [[-24.6, 44], [-12, 21], [5.6, -1.2], [16.5, -18.5], [28, -36], [20, -41], [12.5, -26], [12.2, -15.2], [-2, -13], [-13, -18.5], [-46, -39], [-49, -33], [-17, -9], [-7, -1], ...HOUSE.map((q) => spot60(...q))], o.x, y - 0.06, o.z, road, true, bend);
  // 신원역길과 벽돌집 앞마당: 건물 앞까지 모두 포장이다
  ground(g, ([[1, -4], [3, -8.5], [24, -27], [48, -50], [52, -43], [27, -18], [25, -4], [17, 7], [9, 9], [4, 8]] as [number, number][]).map(([d, l]) => C(d, l)), o.x, y - 0.075, o.z, road, true, bend);
  // 위에서 내려다본 그림에서 잰 빈자리: 노선 s+10 에서 [오른쪽, 앞]
  const h10 = field.route.at(s + 10), Q = (list: [number, number][]) => list.map(([r, f]): [number, number] => [h10.x - o.x + h10.tx * f - h10.tz * r, -(h10.z - o.z + h10.tz * f + h10.tx * r)]);
  /** 찻길 자료가 땅을 조금 돋운 곳에서는 그 위로 올린다 */
  const over = (x: number, z: number) => Math.max(bend(x, z), field.height(x, z) - y + 0.075);
  ground(g, Q([[-33, -9], [-24, 9], [-3, 9], [-2, -4], [5, -9], [2, -16], [-20, -14]]), o.x, y - 0.045, o.z, road, true, over);
  ground(g, Q([[4, -9], [10.3, -8.6], [9.9, -2.5], [12, 2.5], [16.6, 7.4], [9, 10], [3, 0]]), o.x, y - 0.045, o.z, road, true, over);
  ground(g, ([[-1, -2], [1, -14], [14, -26], [24, -34], [24, -26], [4, -7]] as [number, number][]).map(([d, l]) => C(d, l)), o.x, y - 0.07, o.z, curb, false, bend);
  ground(g, [C(2, 1), C(4, 21), spot60(5466, 1341.6), spot60(5470.4, 1340.2), spot60(5475.6, 1338), spot60(5478, 1335), spot60(5478.4, 1331.6), spot60(5477.4, 1327.6), spot60(5470.2, 1317.2), off(-24, 0), off(-10, 0)], o.x, y - 0.065, o.z, road, true, bend);
  { const q = Array.from({ length: 13 }, (_, i) => -44 + i * 3.6); ground(g, [...q.map((v) => off(v, -2.4)), ...q.reverse().map((v) => off(v, -9))], o.x, y - 0.03, o.z, curb, true, bend); }
  ground(g, ([[7, -1.5], [8, -5.5], [14, -9.6], [17, -6], [15, 3], [9.5, 3.4]] as [number, number][]).map(([d, l]) => C(d, l)), o.x, y - 0.03, o.z, cream, false, bend);
  // 역 앞 보도는 자전거길 포장의 왼쪽 가장자리에서 시작한다. 겹치면 두 바닥이 번갈아 비친다
  ground(g, [...Array.from({ length: 17 }, (_, i) => off(-58 + i * 3.1, -2.3)), [5.6, -1.2], [16.5, -18.5], [20.5, -17.5], [-17, 41], [-26, 50]], o.x, y - 0.02, o.z, curb, true, bend);
  const stroke = (a: [number, number], b: [number, number], w: number, m: THREE.Material, up = 0.022) => { const [x0, z0] = P(...a), [x1, z1] = P(...b), L = Math.hypot(x1 - x0, z1 - z0), q = new THREE.PlaneGeometry(w, L).rotateX(-Math.PI / 2).applyMatrix4(T((x0 + x1) / 2, y + up, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0))), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + bend(p.getX(i), p.getZ(i))); mesh(g, q, m).castShadow = false; };
  for (let i = 0; i < 9; i++) { const l = -4.9 + i * 0.6; stroke(C(3.5 + i * 0.13, l + 0.45), C(5.4 + i * 0.06, l), 0.32, wht, -0.017); } stroke(C(1.75, -4.2), C(4.25, 2.5), 0.17, wht);
  // 앞을 가리키는 흰 화살표
  stroke(C(2.25, 1.75), C(3.1, 1.75), 0.11, wht); { const t = [C(3.7, 1.75), C(3.05, 1.5), C(3.05, 2)], q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap(([e, n]) => [o.x + e, y + 0.022, o.z - n]), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const w = std('#d9d8d0', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -18 }); mesh(g, q, w).castShadow = false; }
 stroke([-13.5, -17.8], [-3.5, -11.7], 0.14, yel); stroke([9.6, -13.4], [16.4, -24.4], 0.14, yel); stroke([12.4, -9.6], [18.8, -19.6], 0.14, yel);
  // 왼쪽 앞 난간과 주황 막대, 오른쪽 보도와 텃밭 울타리
  const silver = new BeamBatch(), cone: THREE.BufferGeometry[] = [], V = (e: number, n: number, h: number) => new THREE.Vector3(o.x + e, y + h + bend(o.x + e, o.z - n), o.z - n);
  const fence = (a: [number, number], b: [number, number], h: number, gap: number, bars: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / gap), at = (i: number): [number, number] => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; for (let i = 0; i <= n; i++) { silver.add(V(...at(i), 0), V(...at(i), h), 0.05); if (i < n) for (let k = 0; k < bars; k++) silver.add(V(...at(i), h - (k * h) / (bars + 0.6)), V(...at(i + 1), h - (k * h) / (bars + 0.6)), k ? 0.03 : 0.05); } };
  for (let q = -14; q < -3; q += 3) fence(off(q, -3.3), off(q + 3, -3.3), 1.05, 1.5, 2); fence(off(-2, -3.3), [5.2, 0.2], 1.05, 1.6, 2); fence([5.2, 0.2], [9.5, -5.6], 1.05, 1.6, 2); fence([-8.4, -15.2], [-24, -25.2], 1.1, 0.5, 2);
  for (let i = 0; i < 7; i++) { const [e, n] = off(-13 + i * 2, -2.75); cone.push(cyl(0.05, 0.05, 0.75, 8, '#d9582a', T(o.x + e, y + 0.4, o.z - n)), cyl(0.055, 0.055, 0.12, 8, '#e9e4dc', T(o.x + e, y + 0.55, o.z - n)), cyl(0.13, 0.15, 0.06, 8, '#2c2b2a', T(o.x + e, y + 0.03, o.z - n))); }
  // 큰길로 나가는 찻길 왼쪽: 벽돌 보도, 흰 줄이 있는 자전거길, 낮은 턱 위의 흰 텃밭 울타리
  const line = flatMat('#d9d8d0', 16), band = (q0: number, q1: number, l0: number, l1: number, dy: number, m: THREE.Material, floor = false) => { const n = Math.ceil((q1 - q0) / 3), e = Array.from({ length: n + 1 }, (_, i) => q0 + ((q1 - q0) * i) / n); ground(g, [...e.map((q) => off(q, l0)), ...e.reverse().map((q) => off(q, l1))], o.x, y + dy, o.z, m, floor, bend); };
  const tar = flatMat('#5d5b57', 12); band(9, 40, -2.6, 0.5, 0.012, tar); band(9, 40, -2.45, -2.33, 0.016, line); band(9, 40, 0.38, 0.5, 0.016, line); band(10, 40, 2.95, 3.09, 0.008, yel); band(9, 40, -4.3, -2.6, -0.03, curb, true);
  { const e = Array.from({ length: 12 }, (_, i) => 10 + i * 2.7), pos: number[] = [], uv: number[] = [], idx: number[] = []; for (const q of e) { const lo = P(...off(q, 2.72)), hi = P(...off(q, 0.5)), h = y + 0.03; for (const [p, d, u] of [[hi, 0, 0], [lo, 0, 1.5], [lo, -0.3, 1.7]] as [readonly [number, number], number, number][]) { pos.push(p[0], h + d + bend(p[0], p[1]), p[1]); uv.push(u, q / 1.4); } } for (let i = 0; i < e.length - 1; i++) for (const k of [0, 1]) { const v = i * 3 + k; idx.push(v, v + 1, v + 3, v + 1, v + 4, v + 3); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.setIndex(idx); w.computeVertexNormals(); mesh(g, w, weathered(std('#ffffff', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -24, map: canvasTexture(256, 256, (c) => { const r = rng(60); c.fillStyle = '#5b4a3c'; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = r() * 40; c.fillStyle = `rgb(${128 + v},${100 + v},${80 + v})`; c.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } }, true) }), 0.8), true); }
  const curbs: THREE.BufferGeometry[] = [], wallOf = (a: [number, number], b: [number, number], h: number, w: number, c: string) => { const p = V(...a, 0), q = V(...b, 0), L = p.distanceTo(q); curbs.push(box(w, h + 0.5, L + w * 0.6, c, T((p.x + q.x) / 2, (p.y + q.y) / 2 + (h - 0.5) / 2, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z)))); };
  // 텃밭 울타리와 그 밑의 턱은 건물 모형(house-sites.ts 60번)에 들어 있다
  // 벽돌집 앞 모퉁이(60번 오른쪽 참고 자료에서 잰 자리): 낮은 콘크리트 턱과 회색 난간, 검은 가림막, 그림이 바랜 콘크리트 담
  const corner = [spot60(5466, 1341.4), spot60(5470.4, 1340), spot60(5475.4, 1337.8), spot60(5477.8, 1335), spot60(5478.2, 1331.6), spot60(5477.4, 1327.6)]; for (let i = 0; i < corner.length - 1; i++) { wallOf(corner[i], corner[i + 1], 0.36, 0.22, '#8f8b7e'); fence(corner[i], corner[i + 1], 1.2, 0.26, 2); }
  for (const [a, b] of [[corner[3], corner[4]], [corner[4], corner[5]]]) { const p = [V(...a, 1), V(...b, 1), V(...b, 2.05), V(...a, 1.95)], q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((v) => [v.x, v.y, v.z]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); mesh(g, q, std('#17191a', { side: THREE.DoubleSide })); }
  // 깨진 타일을 붙인 담: 흰 바탕에 검은 빗줄, 파란 칸, 붉은 칸(글씨와 얼굴 그림은 넣지 않는다)
  { const tile = canvasTexture(2048, 128, (c) => { const r = rng(61); c.fillStyle = '#6f6e6a'; c.fillRect(0, 0, 2048, 128); const n = 9, at = (i: number, j: number) => [i * n + ((Math.sin(i * 91.7 + j * 37.3) * 43758.5) % 1) * 3.4, j * n + ((Math.sin(i * 53.1 + j * 71.9) * 24634.6) % 1) * 3.4];
      for (let i = -1; i < 2048 / n + 1; i++) for (let j = -1; j < 128 / n + 1; j++) { const x = i * n, u = (x + j * n * 1.3) / 2048, v = r() * 34, k = u > 0.27 && u < 0.4 && (u * 34) % 1.1 < 0.5 ? [44, 44, 46] : u > 0.5 && u < 0.64 ? (r() < 0.12 ? [38, 44, 110] : [92 + v, 156 + v * 0.6, 188 + v * 0.4]) : u > 0.64 && u < 0.69 ? [40, 40, 42] : u > 0.76 && u < 0.82 ? [172 + v * 0.5, 66 + v * 0.5, 62 + v * 0.5] : [186 + v, 187 + v, 182 + v];
        c.fillStyle = `rgb(${k.map(Math.round)})`; c.beginPath(); for (const [a, b, e, f] of [[i, j, 1, 1], [i + 1, j, -1, 1], [i + 1, j + 1, -1, -1], [i, j + 1, 1, -1]]) { const [p, q] = at(a, b); c.lineTo(p + e * 0.7, q + f * 0.7); } c.fill(); } }), skin = weathered(std('#ffffff', { map: tile }), 0.8), seg = HOUSE.map((q) => spot60(...q)), all = seg.slice(1).reduce((m, q, i) => m + Math.hypot(q[0] - seg[i][0], q[1] - seg[i][1]), 0); let run = 0;
    for (let i = 0; i + 1 < seg.length; i++) { const p = V(...seg[i], 0), q = V(...seg[i + 1], 0), L = Math.hypot(q.x - p.x, q.z - p.z), H = 1.9, b = new THREE.BoxGeometry(0.22, H, L), uv = b.attributes.uv, pos = b.attributes.position; for (let k = 0; k < uv.count; k++) uv.setX(k, (run + pos.getZ(k) + L / 2) / all); run += L; const place = (h: number) => T((p.x + q.x) / 2, (p.y + q.y) / 2 + h, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z)); mesh(g, b.applyMatrix4(place(H / 2 - 0.15)), skin); curbs.push(box(0.36, 0.14, L + 0.1, '#6a655c', place(H - 0.1))); } }
  // 자전거 거치대: 둥근 은색 틀 다섯
  for (let i = 0; i < 5; i++) { const c = off(19 + i * 0.75, -3.75), d = off(19 + i * 0.75, -3), n = 8; for (let k = 0; k < n; k++) { const at = (j: number) => { const t = (j / n) * Math.PI, u = 0.5 - Math.cos(t) / 2; return V(c[0] + (d[0] - c[0]) * u, c[1] + (d[1] - c[1]) * u, Math.sin(t) * 0.75); }; silver.add(at(k), at(k + 1), 0.04); } }
  silver.add(V(...off(18.8, -3.4), 0.05), V(...off(22.2, -3.4), 0.05), 0.04); g.add(silver.build(std('#b9bfc0', { metalness: 0.3, roughness: 0.5 }))); mesh(g, merge(curbs), weathered(std('#ffffff', { vertexColors: true }), 1.4));
  // 안내판 묶음: 파란 자전거 표지와 물소리길 판
  const [sx, sz] = P(...clear(C(7.2, 3.7))), signs = frameAt(g, sx, y + bend(sx, sz), sz, facing(0), 0.3); signs.block(0.07, 2.8, 0.07, '#8f979a', 0, 1.4, -0.05); signs.panel(0.5, 0.5, 0, 2.55, 0.02, board(128, 128, '#1c63b8', (c) => { c.strokeStyle = '#fff'; c.lineWidth = 7; for (const x of [38, 90]) { c.beginPath(); c.arc(x, 84, 17, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(38, 84); c.lineTo(58, 50); c.lineTo(84, 50); c.lineTo(90, 84); c.moveTo(58, 50); c.lineTo(66, 84); c.stroke(); }));
  signs.panel(0.55, 0.42, -0.02, 2, 0.02, board(200, 150, '#1e6cb4', (c) => { words(c, '물소리길', 14, 48, 42, '#fff'); words(c, '→', 74, 108, 50, '#fff'); })); signs.panel(0.5, 0.4, 0.02, 1.52, 0.02, board(200, 150, '#e2d532', (c) => { words(c, '자전거길', 14, 75, 42, '#2b2b20'); })); signs.panel(0.55, 1.2, 0.5, 0.95, 0.02, board(200, 420, '#2f76b5', (c) => { c.fillStyle = '#e9eef0'; c.fillRect(14, 90, 172, 220); words(c, '안내', 60, 46, 44, '#fff'); })); signs.done();
  // 큰 가로등
  const [lx, lz] = P(...clear(C(8.4, 5.2))), lamps = poleLamp(lx, y + bend(lx, lz), lz, facing(180) + 0.35, 9.4, 2.4); mesh(g, merge([...lamps, ...cone]), std('#ffffff', { vertexColors: true, roughness: 0.7 }));
}

// --- 국수역 앞 --------------------------------------------------------------
function guksu(field: TerrainField, g: THREE.Group, s: number) {
  // 앞면을 찻길과 나란히 둔다. 참고 자료에서 잰 자리: 들머리 앞면은 노란 줄에서 왼쪽 12.4m, 오른쪽 끝은 카메라 앞 14.5m
  const o = field.route.at(s + 7), y = o.y, at = field.route.offset(s + 7, -12.4), ry = Math.atan2(-o.tz, -o.tx) - Math.PI / 2 + Math.PI, f0 = Math.atan2(-o.tz, o.tx);
  void ry; const blue = '#2158ad', white = '#d6d9db';
  // +z 가 길 쪽(오른쪽)인 틀: +x 는 진행 방향
  const f = frameAt(g, at.x, y, at.z, f0, 0.4), PW = 14.6, H = 12, WH = 9.3;
  for (const [x0, x1] of [[-31.5, -PW / 2], [PW / 2, 31.5]]) { const w = x1 - x0, c = (x0 + x1) / 2, left = x0 < 0; f.block(w, WH, 13, white, c, WH / 2, -9.1); f.panel(w, WH, c, WH / 2, -2.57, tiled(w, WH, left ? [[4.5, 8.5, 5.2, 7.6], [9.6, w - 0.4, 5.2, 8.7], [5.5, w - 1.5, 2.1, 3]] : [[0.4, 15.5, 5.2, 8.7], [17, 19.5, 5.6, 7.6], [0.8, 20, 2.1, 3]])); f.block(w, 0.25, 13.3, '#c3c6c7', c, WH + 0.1, -9.1); f.block(w, 0.05, 0.05, '#aab0b2', c, WH + 1, -2.8); }
  // 들머리: 흰 기둥, 갈색 판, 위로 치켜든 지붕, 둥근 처마
  for (const e of [-1, 1]) f.block(1.5, H - 0.9, 14, '#c9c8c3', e * (PW / 2 - 0.75), (H - 0.9) / 2, -7); f.block(PW - 3, 5.8, 13, '#6a3826', 0, 8.3, -7);
  f.panel(PW - 3, 4.9, 0, 8.65, -0.46, board(1024, 432, '#7a3f2a', (c) => { const r = rng(6); for (let j = 0; j < 14; j++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,14,6' : '190,110,80'},${0.05 + r() * 0.12})`; c.fillRect(0, j * 31, 1024, 31); c.fillStyle = 'rgba(30,10,4,0.55)'; c.fillRect(0, j * 31, 1024, 3); } c.fillStyle = '#c9c4bb'; for (const x of [0, 338, 676, 1014]) c.fillRect(x, 0, 12, 432); }));
  f.panel(7.2, 2.3, 0.2, 9.7, 0.1, std('#ffffff', { transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, map: canvasTexture(1024, 328, (c) => { c.clearRect(0, 0, 1024, 328); c.textBaseline = 'middle'; words(c, '국 수 역', 150, 110, 205, '#5b6f9c', 800); words(c, 'Guksu Station', 60, 268, 92, '#6a7ca4', 700); words(c, '菊秀驛', 720, 268, 88, '#6a7ca4', 700); }) }));
  f.block(PW + 3.4, 0.9, 17, '#cfd2d2', 0.6, H + 0.05, -5.6, 0.07); f.add(new THREE.CapsuleGeometry(0.42, 17, 6, 12).rotateZ(Math.PI / 2).applyMatrix4(T(1.2, 5.3, 2.1)), weathered(std('#d9dbd9'), 0.6)); f.block(17.6, 0.3, 2.4, '#c4c7c6', 1.2, 5.25, 0.9);
  f.panel(9.6, 0.85, 1.4, 6.6, 2.3, board(1230, 109, blue, (c) => { c.fillStyle = '#e9eef4'; c.beginPath(); c.ellipse(120, 54, 42, 30, 0, 0, 7); c.fill(); words(c, '국수', 700, 54, 74, '#fff'); words(c, 'Guksu', 870, 40, 34, '#fff', 500); words(c, '1', 1160, 58, 62, '#fff'); })); f.block(9.6, 0.85, 0.15, blue, 1.4, 6.6, 2.2);
  f.block(PW - 3, 5.4, 0.4, '#b9b3a6', 0, 2.7, -0.3); for (const x of [-2.9, 2.9]) { f.panel(5, 2.75, x, 1.45, -0.06, doors(5, 2.75, 4)); f.panel(4.6, 0.52, x, 3.15, 0.02, board(736, 84, blue, (c) => { c.fillStyle = '#dfe8f2'; c.beginPath(); c.ellipse(60, 42, 28, 20, 0, 0, 7); c.fill(); words(c, '국수', 330, 42, 50, '#fff'); words(c, 'Guksu', 450, 42, 28, '#fff', 500); words(c, '1', 670, 42, 48, '#fff'); })); }
  f.done();
  // 앞마당 블록과 돌 볼라드, 횡단보도
  const V = (q: number, l: number, h: number) => { const p = field.route.offset(q, l); return new THREE.Vector3(p.x, p.y + h, p.z); }, line = (a: number, b: number) => Array.from({ length: Math.ceil((b - a) / 3) + 1 }, (_, i) => { const p = field.route.at(Math.min(b, a + i * 3)); return { ...p }; });
  const paving = canvasTexture(512, 512, (c) => { const r = rng(18); c.fillStyle = '#867d70'; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 32; j++) for (let i = 0; i < 16; i++) { const v = r() * 34; c.fillStyle = `rgb(${142 + v},${132 + v},${116 + v})`; c.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } }, true), bricks = weathered(std('#ffffff', { map: paving }), 0.8), a = s - 26, b = s + 44, yard = sweep(line(a, b), [[-15, 0.05], [-3.3, 0.05], [-3.3, -0.05]], 3), uv = yard.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 7.8); mesh(g, yard, bricks, true);
  mesh(g, sweep(line(a, b), [[-10.4, 0.06], [-10.05, 0.06]], 1), flatMat('#c79a2b', 6)); mesh(g, sweep(line(a, b), [[-3.55, 0.06], [-3.28, 0.06], [-3.24, -0.06]], 1), weathered(std('#a7a89f'), 1));
  const bol: THREE.BufferGeometry[] = []; for (let q = s - 24; q < s + 42; q += 2.1) if (q < s + 8 || q > s + 15) { const p = V(q, -3.75, 0); bol.push(cyl(0.17, 0.19, 0.62, 14, '#6d6e6c', T(p.x, p.y + 0.32, p.z)), cyl(0.15, 0.17, 0.05, 14, '#85867f', T(p.x, p.y + 0.65, p.z))); }
  const zz = V(s + 12, 1.1, 0.02); zebra(g, zz.x, zz.y, zz.z, Math.atan2(-o.tx, -o.tz), 8.2, 3.6, (V(s + 13.8, 1.1, 0).y - V(s + 10.2, 1.1, 0).y) / 3.6);
  // 노란 줄: 왼쪽 길가는 내내, 가운데는 횡단보도를 지난 뒤부터
  const yel = flatMat('#c79a2b', 6); for (const [p, q, l] of [[s - 42, s + 190, -2.85], [s + 18, s + 190, 1.1], [s - 43, s - 4.6, 6.95], [s + 3.2, s + 41, 6.95]]) mesh(g, sweep(line(p, q), [[l - 0.07, 0.012], [l + 0.07, 0.012]], 1), yel).castShadow = false;
  // 역 앞과 가게 앞의 화분
  const pots: THREE.BufferGeometry[] = [], leafy = (p: THREE.Vector3, r: number, h: number, w: number) => pots.push(cyl(w, w * 0.72, 0.62, 16, '#a85f3f', T(p.x, p.y + 0.31, p.z)), cyl(w * 1.1, w * 1.1, 0.1, 16, '#b56a48', T(p.x, p.y + 0.6, p.z)), ...[0, 1, 2, 3, 4, 5, 6].map((i) => tint(new THREE.SphereGeometry(r * (0.75 - i * 0.05), 7, 5), i % 2 ? '#3f5c2c' : '#547237', T(p.x + Math.sin(i * 2.4) * r * 0.4, p.y + 0.7 + (h * i) / 7, p.z + Math.cos(i * 2.4) * r * 0.4)))); leafy(V(s + 0.5, -6, 0.05), 0.42, 1.7, 0.42); for (const q of [4.6, 5.7]) leafy(V(s + q, 9, 0.05), 0.55, 0.7, 0.36); for (let i = 0; i < 9; i++) leafy(V(s + 10.6 + i * 0.62, 10.6 + (i % 3) * 0.14, 0.05), 0.22 + (i % 2) * 0.06, 0.45 + (i % 4) * 0.14, 0.17); mesh(g, merge(pots), weathered(std('#ffffff', { vertexColors: true }), 1));
  const p3 = V(s + 23, 10.4, 0), ax = Math.atan2(-o.tx, -o.tz); bol.push(cyl(0.11, 0.17, 9.6, 10, '#a19d94', T(p3.x, p3.y + 4.8, p3.z)), box(2, 0.1, 0.1, '#6f7274', T(p3.x, p3.y + 9.1, p3.z, ax)), box(1.7, 0.1, 0.1, '#6f7274', T(p3.x, p3.y + 8.3, p3.z, ax))); mesh(g, merge(bol), weathered(std('#ffffff', { vertexColors: true }), 1));
}

// --- 아신역 서쪽 굴다리 앞 --------------------------------------------------
function asin(field: TerrainField, g: THREE.Group, s: number) {
  const route = field.route, o = route.at(s), P = (e: number, n: number): [number, number] => [o.x + e, o.z - n], cross = route.at(s + 36), top = cross.y + 4.9, conc = weathered(std('#9a968b'), 1.4), road = weathered(std('#68696a'), 1), rail = new BeamBatch();
  // 경강로 두 상판: 굴다리 위에서 가장 높고 양쪽으로 내려간다. 굴다리 말고는 옹벽으로 막는다
  for (const pts of [[[-96, 24], [-33, -10], [5, -31], [29, -44], [47, -51], [68, -60], [100, -72]], [[-103, 18], [-39, -19], [-3, -40], [25, -53], [51, -63], [66, -68], [98, -80]]]) {
    const path = resample(pts.map(([e, n]) => P(e, n)), 4).map((p) => { const d = Math.max(0, Math.hypot(p.x - cross.x, p.z - cross.z) - 22), low = field.height(p.x, p.z) + 0.15; return { ...p, y: Math.max(low, top - d * 0.062) }; }), W = 4.3, open = (p: Station) => route.nearest(p.x, p.z, 7) !== null;
    mesh(g, sweep(path, [[-W, 0], [W, 0], [W, -1.35], [-W, -1.35]], 1, true), conc); mesh(g, sweep(path.map((p) => ({ ...p, y: p.y + 0.03 })), [[-W + 0.4, 0], [W - 0.4, 0]]), road); for (const e of [-1, 1]) mesh(g, sweep(path, [[e * W - 0.14, 0], [e * W - 0.14, 0.5], [e * W + 0.14, 0.5], [e * W + 0.14, 0]], 1, true), conc);
    for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], q = (p: Station, l: number, h: number) => new THREE.Vector3(p.x - p.tz * l, p.y + h, p.z + p.tx * l); for (const e of [-1, 1]) { rail.add(q(a, e * W, 0.5), q(a, e * W, 1.15), 0.1); for (const h of [0.75, 1.1]) rail.add(q(a, e * W, h), q(b, e * W, h), 0.07); } }
    let run: Station[] = []; const wall = () => { if (run.length > 1) for (const e of [-1, 1]) { const g0 = sweep(run, [[e * (W - 0.1), -0.6], [e * (W - 0.1), -9]], 1); mesh(g, g0, conc).material = side; } if (run.length) for (const p of [run[0], run[run.length - 1]]) mesh(g, box(W * 2 - 0.2, 9, 0.5, '#97938a', T(p.x, p.y - 5, p.z, Math.atan2(p.tx, p.tz))), weathered(std('#ffffff', { vertexColors: true }), 1.4)); run = []; }, side = weathered(std('#8f8b80', { side: THREE.DoubleSide }), 1.4);
    for (const p of path) { if (open(p)) wall(); else run.push(p); } wall();
  }
  // 하늘색 거더의 보행 다리(OSM 보행로). 개울을 돌아 큰길 높이로 오른다
  const ramp = resample([[-14, 8], [3, 1], [23, 7], [28, 9], [32, 6], [32, 1], [25, -18], [30, -32]].map(([e, n]) => P(e, n)).slice(1), 2), n = ramp.length, teal = std('#8dbdc2', { roughness: 0.6 }), up = ramp.map((p, i) => ({ ...p, y: o.y + 0.08 + 4.6 * (i / (n - 1)) ** 1.35 }));
  mesh(g, sweep(up, [[-1.3, 0], [1.3, 0], [1.3, -0.45], [-1.3, -0.45]], 1, true), teal); mesh(g, sweep(up.map((p) => ({ ...p, y: p.y + 0.015 })), [[-1.2, 0], [1.2, 0]]), std('#79aeb4'));
  const pale = new BeamBatch(); for (let i = 0; i < n - 1; i++) for (const e of [-1, 1]) { const q = (p: Station, h: number, l = 1.25) => new THREE.Vector3(p.x - p.tz * e * l, p.y + h, p.z + p.tx * e * l); if (!(i % 1)) pale.add(q(up[i], 0), q(up[i], 1.1, 1.36), 0.07, 0.1); for (let k = 0; k < 6; k++) pale.add(q(up[i], 0.2 + k * 0.17, 1.27 + k * 0.016), q(up[i + 1], 0.2 + k * 0.17, 1.27 + k * 0.016), k === 5 ? 0.07 : 0.03); }
  g.add(pale.build(std('#c9d0cd', { roughness: 0.6 })), rail.build(std('#8fa5a3')));
  const legs: THREE.BufferGeometry[] = []; for (let i = 6; i < n - 3; i += 6) legs.push(cyl(0.25, 0.25, up[i].y - o.y + 4, 10, '#8fa9ab', T(up[i].x, (up[i].y + o.y - 4.4) / 2, up[i].z)));
  // 갈색 나무 난간: 개울을 건너는 다리 양쪽
  const wood = new BeamBatch(), V = (q: number, l: number, h: number) => { const p = route.offset(q, l); return new THREE.Vector3(p.x, p.y + h, p.z); };
  for (const l of [-1.75, 1.75]) for (let q = s + 8; q < s + 48; q += 2) { wood.add(V(q, l, -0.2), V(q, l, 1.22), 0.15); for (const h of [1.05, 0.72, 0.24]) wood.add(V(q, l, h), V(q + 2, l, h), 0.07, 0.1); for (const k of [0.5, 1, 1.5]) wood.add(V(q + k, l, 0.24), V(q + k, l, 0.72), 0.06); }
  g.add(wood.build(weathered(std('#5a3324'), 0.8))); mesh(g, sweep(Array.from({ length: 21 }, (_, i) => route.at(s + 8 + i * 2)), [[-1.95, -0.03], [1.95, -0.03], [1.95, -0.5], [-1.95, -0.5]], 1, true), conc);
  // 밧줄 울타리, 볼라드, 노란 표지, 붉은 안내판
  const rope = new BeamBatch(), bits: THREE.BufferGeometry[] = []; for (const e of [-1, 1]) for (const h of [0.5, 0.95]) for (let k = 0; k < 6; k++) { const a = V(s + 8 - k * 0.12, e * (1.75 + k * 0.55), h - 0.1 * Math.sin((k / 6) * 3.14)), b = V(s + 8 - (k + 1) * 0.12, e * (1.75 + (k + 1) * 0.55), h - 0.1 * Math.sin(((k + 1) / 6) * 3.14)); rope.add(a, b, 0.03); } g.add(rope.build(std('#b7ad98')));
  for (const e of [-1, 1]) { const p = V(s + 7.3, e * 5.05, 0); bits.push(cyl(0.07, 0.08, 1.1, 8, '#6a4330', T(p.x, p.y + 0.5, p.z))); }
  const bp = V(s + 6.6, 0, 0); bits.push(cyl(0.055, 0.055, 0.8, 10, '#2f3f63', T(bp.x, bp.y + 0.4, bp.z)), cyl(0.058, 0.058, 0.12, 10, '#d8b22a', T(bp.x, bp.y + 0.66, bp.z)));
  const [px, pz] = P(13.6, -6.6), py = field.height(px, pz), ar = facing(110); bits.push(cyl(0.12, 0.2, 13, 12, '#a29f97', T(px, py + 6.5, pz)), ...[12.4, 11.6, 10.7].map((h, i) => box(i < 2 ? 2.4 : 2, 0.1, 0.1, '#75797a', T(px, py + h, pz, ar))), ...[-0.55, 0.55].map((e) => cyl(0.28, 0.28, 0.85, 14, '#a7adad', T(px + e * Math.cos(ar), py + 8.3, pz - e * Math.sin(ar)))), ...legs); mesh(g, merge(bits), weathered(std('#ffffff', { vertexColors: true }), 1));
  const sign = (e: number, n: number, az: number, w: number, h: number, y0: number, bg: string, t: string[], ink: string) => { const [x, z] = P(e, n), f = frameAt(g, x, field.height(x, z), z, facing(az), 0.4); f.block(0.06, y0 + h, 0.06, '#9aa0a0', 0, (y0 + h) / 2, -0.05); f.panel(w, h, 0, y0 + h / 2, 0.02, board(Math.round(w * 400), Math.round(h * 400), bg, (c) => { const W = c.canvas.width, k = W / (t.length + 0.4); t.forEach((col, i) => [...col].forEach((ch, j) => words(c, ch, W - (i + 1) * k + k * 0.08, (j + 0.7) * k * 1.02, k * 0.82, ink))); })); f.block(w, h, 0.03, bg, 0, y0 + h / 2, 0); f.done(); };
  sign(2.6, -6.3, 338, 0.36, 0.95, 1.55, '#d99a1e', ['자전거길', '안전운행'], '#4a2c10'); sign(2.3, 3.4, 216, 0.5, 1.4, 0.7, '#b3203a', ['이길은자전거길', '자동차보행자'], '#f6e9ea');
  ground(g, [[-6, 6], [3, 3.6], [8, 0], [5, -3.6], [1, -1.6], [-9, 4]], o.x, o.y - 0.05, o.z, flatMat('#8d7a6f', 1), true);
}
