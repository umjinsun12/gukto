import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, beamMatrix, box, merge, T } from './geo';
import { inkNow, canvasTexture } from './textures';
import { weathered } from './weather';

/** 38.79km 배수장 철문, 43.64km 배수장 마당의 옹벽과 철망, 44.45km 옹벽 밑 찻길과 주유소 담(2026-08·2015-07 참고 자료).
 *  자리는 참고 자료, 높이는 카메라 높이 2.4m 와 돌 켜를 자로 삼은 어림이다. 글자와 상호는 넣지 않는다 */
type P2 = readonly [number, number];
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color, ...o });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
const beams = (g: THREE.Group, b: BeamBatch, color: string) => { g.add(b.build(std(color, { roughness: 0.6, metalness: 0.2 }))); };
/** 위아래 두 줄 사이의 벽면. 앞은 줄이 가는 쪽의 왼쪽이다. u 는 줄을 따라 잰 m, v 는 높이 m */
function face(top: THREE.Vector3[], foot: THREE.Vector3[], du: number, dv: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let u = 0;
  top.forEach((p, i) => { if (i) u += Math.hypot(p.x - top[i - 1].x, p.z - top[i - 1].z); const q = foot[i]; pos.push(p.x, p.y, p.z, q.x, q.y, q.z); uv.push(u / du, 0, u / du, -p.distanceTo(q) / dv); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 평평한 바닥판 */
function slab(p: P2[], y: number, scale: number) {
  const c = p.map(([x, z]) => new THREE.Vector2(x - p[0][0], -(z - p[0][1]))), g = new THREE.ShapeGeometry(new THREE.Shape(c)); g.rotateX(-Math.PI / 2); g.translate(p[0][0], y, p[0][1]); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / scale, uv.getY(i) / scale); return g;
}
const tiled = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const t = canvasTexture(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** 찰쌓기 돌벽: 마름모로 쌓은 모난 돌과 굵은 줄눈 */
const rubble = () => { const r = rng(436); return tiled(1024, 1024, (c) => { c.fillStyle = '#8b8373'; c.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = i * 64 + (j % 2) * 32 + r() * 8, y = j * 64 + r() * 8, a = 27 + r() * 7; c.fillStyle = `hsl(${32 + r() * 14},${10 + r() * 9}%,${46 + r() * 22}%)`; for (const ox of [0, -1024]) { c.beginPath(); c.moveTo(x + ox + a, y - r() * 5); c.lineTo(x + ox + 2 * a, y + a * 0.9); c.lineTo(x + ox + a + r() * 6, y + 2 * a - 4); c.lineTo(x + ox + r() * 5, y + a); c.closePath(); c.fill(); } } for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(40,36,26,${r() * 0.07})`; c.fillRect(r() * 1024, 0, 6 + r() * 30, 1024); } }); };
/** 겉이 거친 블록을 한 칸씩 어긋나게 쌓은 옹벽(2026-09 참고 자료): 한 켜 0.2m, 블록 사이가 깊게 비어 바둑판처럼 보인다. 틈에 풀이 조금 난다 */
const blocks = () => { const r = rng(444); return tiled(2048, 1024, (c) => { c.fillStyle = '#4f493c'; c.fillRect(0, 0, 2048, 1024); for (let j = 0; j < 20; j++) for (let i = -1; i < 20; i++) { const x = i * 102.4 + (j % 2) * 51.2, y = j * 51.2, l = 58 + r() * 13, t = 35 + r() * 8, sat = 12 + r() * 9;
  for (const o of i < 0 ? [0, 2048] : [0]) { c.fillStyle = `hsl(${t},${sat}%,${l - 24}%)`; c.fillRect(x + o + 1, y + 3, 100, 47); c.fillStyle = `hsl(${t},${sat}%,${l}%)`; c.beginPath(); c.moveTo(x + o + 14, y + 5); c.lineTo(x + o + 86, y + 3); c.lineTo(x + o + 90, y + 40); c.lineTo(x + o + 11, y + 41); c.closePath(); c.fill(); c.fillStyle = 'rgba(28,24,16,0.5)'; c.fillRect(x + o + 8, y + 41, 86, 8); c.fillRect(x + o + 90, y + 4, 12, 45); }
  for (let n = 0; n < 24; n++) { c.fillStyle = `rgba(${r() < 0.5 ? '46,40,28' : '242,234,214'},${0.05 + r() * 0.13})`; c.beginPath(); c.ellipse(x + 16 + r() * 68, y + 8 + r() * 28, 3 + r() * 11, 2 + r() * 6, r() * 3, 0, 7); c.fill(); } }
  for (let n = 0; n < 50; n++) { c.fillStyle = `rgba(34,34,24,${0.04 + r() * 0.07})`; c.fillRect(r() * 2048, 0, 8 + r() * 40, 300 + r() * 724); } }); };
/** 옹벽 위 콘크리트 판의 바깥 면(2026-09): 위아래 띠 사이에 고리와 두 줄 살을 새겼다. 가로 4m, 세로 1.7m */
const panel = () => { const r = rng(446); return tiled(1024, 435, (c) => { c.fillStyle = '#b9ae98'; c.fillRect(0, 0, 1024, 435); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '70,62,46' : '246,238,220'},${0.03 + r() * 0.08})`; c.fillRect(r() * 1024, r() * 435, 3 + r() * 12, 2 + r() * 6); }
  const cut = (d: () => void) => { c.lineWidth = 9; c.strokeStyle = 'rgba(74,66,50,0.62)'; d(); c.stroke(); c.save(); c.translate(3, 5); c.lineWidth = 4; c.strokeStyle = 'rgba(255,250,234,0.6)'; d(); c.stroke(); c.restore(); };
  for (const y of [92, 300]) cut(() => { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); }); for (const y of [165, 192]) cut(() => { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); });
  for (let k = 0; k < 4; k++) { const x = 128 + k * 256; for (const y of [136, 226]) cut(() => { c.beginPath(); c.ellipse(x, y, 52, 24, 0, 0, 6.3); }); cut(() => { c.beginPath(); c.moveTo(x - 118, 118); c.quadraticCurveTo(x - 74, 178, x - 118, 244); }); cut(() => { c.beginPath(); c.moveTo(x + 118, 118); c.quadraticCurveTo(x + 74, 178, x + 118, 244); }); }
  c.fillStyle = 'rgba(70,60,44,0.28)'; c.fillRect(0, 392, 1024, 43); for (let n = 0; n < 46; n++) { c.fillStyle = `rgba(44,40,30,${0.05 + r() * 0.1})`; c.fillRect(r() * 1024, 0, 4 + r() * 16, 80 + r() * 300); } c.fillStyle = '#55503f'; c.fillRect(1019, 0, 5, 435); }); };
/** 그물 철망 */
const wire = (color: string) => { const t = tiled(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = color; c.lineWidth = 5; for (const e of [0, 64, 128]) { c.beginPath(); c.moveTo(e - 64, 0); c.lineTo(e + 64, 128); c.moveTo(e + 64, 0); c.lineTo(e - 64, 128); c.stroke(); } }); return std('#ffffff', { map: t, transparent: true, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.6 }); };
/** 기둥, 위아래 관, 그물로 된 울타리 */
function fence(g: THREE.Group, line: THREE.Vector3[], h: number, color: string, gap: number, net: THREE.Material) {
  const b = new BeamBatch(), up = (p: THREE.Vector3, e: number) => V(p.x, p.y + e, p.z);
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], n = Math.max(1, Math.round(p.distanceTo(q) / gap)); for (let k = 0; k <= n; k++) { const m = p.clone().lerp(q, k / n); b.add(up(m, -0.2), up(m, h), 0.06); } for (const e of [0.08, h - 0.03]) b.add(up(p, e), up(q, e), 0.045); }
  beams(g, b, color); put(g, face(line.map((p) => up(p, h)), line, 0.16, 0.16), net, false);
}
const concrete = () => { const r = rng(43); return weathered(std('#ffffff', { map: tiled(1024, 1024, (c) => { c.fillStyle = '#a7a294'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 900; i++) { const a = 20 + r() * 130; c.fillStyle = `hsla(${38 + r() * 12},${6 + r() * 8}%,${48 + r() * 30}%,0.07)`; c.beginPath(); c.ellipse(r() * 1024, r() * 1024, a, a * (0.3 + r() * 0.6), r() * 3, 0, 7); c.fill(); } }) }), 0.6); };

/** 38.79km: 콘크리트 마당 어귀의 초록 철문과 옆 울타리 */
export function pump388(field: TerrainField, g: THREE.Group) {
  const A = [18950.6, 11061.3] as const, B = [18957.1, 11066.6] as const, y = Math.max(field.height(...A), field.height(...B)) + 0.12, at = (t: number, h = 0) => V(A[0] + (B[0] - A[0]) * t, y + h, A[1] + (B[1] - A[1]) * t), b = new BeamBatch(), net = wire('#3b9a74');
  for (const t of [0, 1]) b.add(at(t, -0.3), at(t, 3), 0.16); // 양쪽 굵은 기둥
  for (let i = 0; i < 4; i++) { const p = 0.02 + i * 0.24, q = p + 0.232; for (const t of [p, q]) b.add(at(t, 0.1), at(t, 2.15), 0.06); for (const h of [0.12, 0.85, 2.13]) b.add(at(p, h), at(q, h), 0.055); }
  beams(g, b, '#2f8f69'); put(g, face([at(0.02, 2.13), at(0.98, 2.13)], [at(0.02, 0.12), at(0.98, 0.12)], 0.16, 0.16), net, false);
  // 문 남쪽으로 이어지는 낮은 울타리(보도 끝까지)
  const C = V(18959.6, field.height(18959.6, 11068.6) + 0.1, 11068.6); fence(g, [at(1), C], 2, '#5d9f87', 2, net);
}

/** 43.64km: 큰길 높이로 돋운 배수장 마당. 자전거길 쪽은 건물 밑의 콘크리트 벽과 양옆의 돌벽이 받친다 */
export function pump436(field: TerrainField, g: THREE.Group, from: number) {
  const path = field.route.at(from).y, y = 38.52, foot = path - 0.3, pave = concrete(), stone = weathered(std('#ffffff', { map: rubble() }), 0.5);
  // 돌벽의 윗줄: 북쪽은 큰길 어귀에서 건물까지, 남쪽은 건물에서 큰길 어귀까지. 밑은 1:0.3 으로 물러난다
  const N: P2[] = [[20255.2, 14023.6], [20251.2, 14032.6], [20247.2, 14042.6]], W: P2[] = [[20244.4, 14044.4], [20242.6, 14048.6], [20251.8, 14077]], S: P2[] = [[20252.6, 14077.4], [20259.6, 14082.4], [20267, 14087.8]];
  const wall = (p: P2[], lean: number, low: (i: number) => number, m: THREE.Material, dv: number) => { const top = p.map(([x, z]) => V(x, y, z)), bot = p.map(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = y - low(i); return V(x - ((b[1] - a[1]) / l) * h * lean, low(i), z + ((b[0] - a[0]) / l) * h * lean); }); put(g, face(top, bot, dv, dv), m); return bot; };
  // 큰길 쪽 끝으로 갈수록 바깥 땅이 높아져 벽이 낮다
  wall(N, 0.3, (i) => foot + [4.6, 2, 0][i], both(stone), 3.2); wall(S, 0.3, (i) => foot + [0, 1.6, 4.4][i], both(stone), 3.2); wall(W, 0, () => foot - 4.4, both(pave), 6);
  put(g, slab([...N, ...W, ...S, [20270.4, 14086.2], [20271.6, 14084], [20266.8, 14073], [20262.4, 14061.6], [20258.6, 14045.6], [20256.6, 14040], [20256.2, 14028]], y, 6), pave, false);
  // 벽 위의 콘크리트 갓과 철망
  const solid: THREE.BufferGeometry[] = [], cap = (p: P2[]) => p.slice(1).forEach((q, i) => solid.push(box(1, 1, 1, '#b3ad9f', beamMatrix(V(p[i][0], y + 0.06, p[i][1]), V(q[0], y + 0.06, q[1]), 0.42, 0.22)))); cap(N); cap(S);
  fence(g, N.map(([x, z]) => V(x, y + 0.15, z)), 1.5, '#8f9894', 2.4, wire('#8f9894')); fence(g, S.map(([x, z]) => V(x, y + 0.15, z)), 1.5, '#8f9894', 2.4, wire('#8f9894'));
  // 찻길과 마당 사이의 낮은 콘크리트 턱, 그 위의 철망과 화살 표지
  const E: P2[] = [[20257.9, 14046], [20260.3, 14055.6], [20264, 14064.6], [20266.3, 14070.4]]; E.slice(1).forEach((q, i) => solid.push(box(1, 1, 1, '#8d887c', beamMatrix(V(E[i][0], y + 0.3, E[i][1]), V(q[0], y + 0.3, q[1]), 0.3, 1.1)), box(1, 1, 1, '#4c4a35', beamMatrix(V(E[i][0] - 0.75, y + 0.35, E[i][1] + 0.3), V(q[0] - 0.75, y + 0.35, q[1] + 0.3), 1.2, 0.7))));
  put(g, merge(solid), weathered(std('#ffffff', { vertexColors: true }), 0.7)); fence(g, E.map(([x, z]) => V(x - 1.5, y, z + 0.6)), 1.7, '#7f8a86', 2.4, wire('#7f8a86'));
  // 마당 어귀의 초록 철문(남쪽)
  const G: P2[] = [[20262.8, 14074.8], [20266.8, 14072.2]], post = new BeamBatch(); for (const [x, z] of G) post.add(V(x, y - 0.2, z), V(x, y + 2.6, z), 0.14); beams(g, post, '#5fae4c'); fence(g, [V(G[0][0], y, G[0][1]), V(G[0][0] - 1.6, y, G[0][1] - 3)], 1.9, '#5fae4c', 2, wire('#5fae4c'));
  const arrow = std('#ffffff', { map: canvasTexture(128, 160, (c) => { c.fillStyle = '#e0a51c'; c.fillRect(0, 0, 128, 160); c.strokeStyle = '#17160f'; c.lineWidth = 30; c.beginPath(); c.moveTo(38, 22); c.lineTo(88, 80); c.lineTo(38, 138); c.stroke(); }), side: THREE.DoubleSide, roughness: 0.5 }), pole = new BeamBatch();
  for (const t of [0.4, 1.1, 1.8, 2.6]) { const i = Math.floor(t), k = t - i, x = E[i][0] + (E[i + 1][0] - E[i][0]) * k + 0.45, z = E[i][1] + (E[i + 1][1] - E[i][1]) * k - 0.2; pole.add(V(x, y, z), V(x, y + 1.9, z), 0.07); put(g, new THREE.PlaneGeometry(0.45, 0.6).applyMatrix4(T(x + 0.06, y + 1.6, z, Math.PI / 2 + 0.35)), arrow); }
  beams(g, pole, '#8c9290');
}
/** 두 면을 다 그리는 사본 */
const both = (m: THREE.Material) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.side = THREE.DoubleSide; return c; };

/** 44.37~44.52km: 자전거길을 받친 블록 옹벽과, 그 밑 찻길 건너 주유소의 담과 화단 */
export function oil444(field: TerrainField, g: THREE.Group, at: number) {
  const base = at - 44440, top: THREE.Vector3[] = [], bot: THREE.Vector3[] = [], lid: THREE.Vector3[] = [], cap = weathered(std('#aaa597'), 0.7);
  for (let s = 44366; s <= 44496; s += 2) { const y = field.route.at(base + s).y - 0.12, p = field.route.offset(base + s, -4.05), q = field.route.offset(base + s, -2.1), f = field.route.offset(base + s, -7.4), low = Math.min(y - 0.3, field.height(f.x, f.z) - 0.4); top.push(V(p.x, y, p.z)); bot.push(V(p.x, low, p.z)); lid.push(V(q.x, y + 0.02, q.z)); }
  // 44.5km 뒤: 옹벽은 자전거길을 떠나 큰길 옆을 따라가고, 그 위의 옆길이 큰길까지 내려가며 벽이 낮아진다(2026-09 참고 자료)
  const more: [number, number, number][] = [[20720.2, 14782, 43.2], [20724.7, 14791.5, 43], [20728.8, 14800, 42.7], [20733.8, 14810, 41.95], [20739.2, 14820, 41.05], [20742.4, 14826, 40.4]], hem: P2[] = [];
  more.forEach(([x, z, y], i) => { const f = field.height(x + 2.6, z - 1.2); top.push(V(x, y, z)); bot.push(V(x, Math.min(y - 0.2, f - 0.4), z)); lid.push(V(x - 0.8, y + 0.02, z + 0.4)); if (i < 3) hem.push([x - 0.15, z]); });
  // 옆길의 벽 쪽 3m: 땅의 턱을 벽 안쪽으로 물렸으므로 포장을 판으로 얹는다
  const edge = lid.length - more.length - 1, rimIn = [lid[edge], V(20718, 43.29, 14782), V(20719.7, 43.08, 14793), ...more.slice(2).map(([x, z, y]) => V(x - 2.9, y + 0.06, z + 1.55))], r = rng(445);
  put(g, face(rimIn, [top[edge], ...more.map(([x, z, y]) => V(x, y + 0.06, z))], 4, 4), both(weathered(std('#ffffff', { map: inkNow(tiled(512, 512, (c) => { c.fillStyle = '#6f706e'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '34,35,35' : '176,176,170'},${0.08 + r() * 0.2})`; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); } })) }), 0.6)), false);
  put(g, merge(hem.slice(1).map((q, i) => box(1, 1, 1, '#a8a08f', beamMatrix(V(hem[i][0], more[i][2] + 0.5, hem[i][1]), V(q[0], more[i + 1][2] + 0.5, q[1]), 0.22, 1.1)))), weathered(std('#ffffff', { vertexColors: true }), 0.6)); fence(g, hem.map(([x, z], i) => V(x, more[i][2] + 1.05, z)), 0.75, '#b9beb9', 2, wire('#b9beb9'));
  put(g, face(top, bot, 9, 4), both(weathered(std('#ffffff', { map: blocks() }), 0.5))); put(g, face(lid, top, 3, 3), both(cap), false);
  // 위 단: 자전거길 담의 바깥쪽 콘크리트 판. 큰길 옆길로 갈라진 뒤 벽이 낮아지면 함께 끝난다. 그 위에는 은빛 그물 철망
  const M = top.length - more.length + 3, out = top.slice(0, M).map((p, i, l) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b.x - a.x, b.z - a.z); return V(p.x + ((b.z - a.z) / n) * 0.16, p.y, p.z - ((b.x - a.x) / n) * 0.16); }), rise = (p: THREE.Vector3, e: number) => V(p.x, p.y + e, p.z);
  put(g, face(out.map((p) => rise(p, 1.14)), out.map((p) => rise(p, -0.56)), 4, 1.7), both(weathered(std('#ffffff', { map: panel() }), 0.55))); for (const e of [1.18, -0.56]) put(g, face(out.map((p) => rise(p, e)), top.slice(0, M).map((p) => rise(p, e)), 3, 3), both(cap)); put(g, face([rise(out[M - 1], 1.14), rise(top[M - 1], 1.14)], [rise(out[M - 1], -0.56), rise(top[M - 1], -0.56)], 3, 3), both(cap));
  fence(g, top.slice(3, M - 2).filter((_, i, l) => i % 2 === 0 || i === l.length - 1).map((p) => rise(p, 1.16)), 0.95, '#b9beb9', 4, wire('#b9beb9'));
  // 주유소 뒤의 흰 블록 담(위아래 청록 띠)
  const back: P2[] = [[20685.8, 14680.3], [20689.2, 14678.2], [20699.5, 14690.8], [20712.3, 14707.5], [20716, 14715.9], [20727.9, 14738.9], [20726.2, 14747.6]], solid: THREE.BufferGeometry[] = [], floor = (x: number, z: number) => field.height(x, z);
  back.slice(1).forEach((q, i) => { const p = back[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4)), P = (k: number, e: number) => { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; return V(x, 39.65 + e, z); }; for (let k = 0; k < n; k++) solid.push(box(1, 1, 1, '#dcdcd6', beamMatrix(P(k, 0.4), P(k + 1, 0.4), 0.2, 1.7)), box(1, 1, 1, '#2f7f8c', beamMatrix(P(k, 1.3), P(k + 1, 1.3), 0.26, 0.14)), box(1, 1, 1, '#34565c', beamMatrix(P(k, 0.1), P(k + 1, 0.1), 0.23, 0.3))); });
  // 찻길과 앞마당 사이의 붉은 벽돌 화단 턱과 가드레일
  const I: P2 = [20700.9, 14721.4], J: P2 = [20714, 14748.2], Y = (e: number, q: P2) => V(q[0], floor(q[0], q[1]) + 0.14 + e, q[1]); solid.push(box(1, 1, 1, '#97705f', beamMatrix(Y(0.04, I), Y(0.04, J), 1.25, 0.2)));
  put(g, merge(solid), weathered(std('#ffffff', { vertexColors: true }), 0.6)); const rail = new BeamBatch(); for (let k = 0; k <= 7; k++) { const q: P2 = [I[0] - 0.35 + ((J[0] - I[0]) * k) / 7, I[1] + 0.2 + ((J[1] - I[1]) * k) / 7]; rail.add(Y(0, q), Y(0.8, q), 0.12); } rail.add(Y(0.68, [I[0] - 0.45, I[1] + 0.2]), Y(0.68, [J[0] - 0.45, J[1] + 0.2]), 0.07, 0.32); beams(g, rail, '#a9aeac');
}
