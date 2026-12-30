import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, sweep, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 옛 중앙선 철길 자리의 쉼터 둘. 53번(부용3터널과 부용2터널 사이)과 46번(용담터널 앞), 모두 2015-07 참고 자료.
 *  53번은 두 터널을 잇던 옛 철길이 곧게 남고 자전거길이 그 오른쪽으로 비켜 돌아간다. 그래서 자리를 길이 아니라 옛 철길 가운데(u 앞으로, v 오른쪽)로 적는다.
 *  참고 자료에 보이는 것은 앞으로 60m 까지이고, 더 뒤와 카메라 뒤쪽은 어림이다 */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color, ...o });
type At = (u: number, v: number, h?: number) => THREE.Vector3;
type Kit = { wood: BeamBatch; steel: BeamBatch; plank: BeamBatch; rust: BeamBatch; sleeper: BeamBatch; lime: BeamBatch };

/** 주황과 회색 보도블록. 한 칸 1.1m 가 번갈아 놓이고 칸마다 작은 블록 줄눈이 있다. 그림 한 장이 2.2m */
const checker = () => canvasTexture(512, 512, (g) => {
  const r = rng(53); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const orange = (i >> 2) + (j >> 2) & 1, k = 0.9 + r() * 0.16, c = orange ? [226, 176, 112] : [184, 184, 176]; g.fillStyle = `rgb(${c.map((v) => Math.min(255, v * k)).join(',')})`; g.fillRect(i * 64, j * 64, 64, 64); }
  g.fillStyle = 'rgba(70,62,48,0.42)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 64, 0, 2, 512); g.fillRect(0, i * 64, 512, 2); } g.fillStyle = 'rgba(80,96,44,0.35)'; g.fillRect(0, 0, 3, 512); g.fillRect(0, 255, 512, 3);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,248,230' : '60,52,40'},0.09)`; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
}, true);
/** 돌망태: 철망 안에 든 잿빛 돌. 한 장 1m */
const gabion = () => canvasTexture(512, 512, (g) => {
  const r = rng(9); g.fillStyle = '#34322e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 620; i++) { const x = r() * 512, y = r() * 512, s = 13 + r() * 17, v = 104 + r() * 92; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.05 + r() * 0.5, q = s * (0.6 + r() * 0.45); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.72); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(24,22,18,0.75)'; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = 'rgba(206,208,206,0.85)'; for (let i = 0; i < 512; i += 43) { g.fillRect(i, 0, 3, 512); g.fillRect(0, i, 512, 3); }
}, true);
export { gravel } from './namhangang-decks';
import { gravel } from './namhangang-decks';
/** 흙과 바위가 드러난 비탈 */
const rocky = () => canvasTexture(1024, 512, (g) => {
  const r = rng(531); g.fillStyle = '#7a6647'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 2600; i++) { const v = 0.55 + r() * 0.75, s = 4 + r() * 26; g.fillStyle = `rgba(${132 * v},${110 * v},${78 * v},0.4)`; g.beginPath(); g.ellipse(r() * 1024, r() * 512, s, s * (0.3 + r() * 0.4), r() * 0.9 - 0.2, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { let x = r() * 1024, y = r() * 512; g.strokeStyle = 'rgba(34,27,16,0.6)'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += 8 + r() * 26; y += (r() - 0.4) * 16; g.lineTo(x, y); } g.stroke(); }
}, true);

/** 회색 네모 쉼터: 기둥 넷과 지붕 살 */
const pergola = (k: Kit, at: At, u0: number, u1: number, v0: number, v1: number, h: number) => {
  for (const u of [u0, u1]) { for (const v of [v0, v1]) k.steel.add(at(u, v, -0.2), at(u, v, h), 0.15); k.steel.add(at(u, v0, h), at(u, v1, h), 0.14, 0.2); } for (const v of [v0, v1]) k.steel.add(at(u0, v, h), at(u1, v, h), 0.14, 0.2);
  for (let u = u0 + 0.35; u < u1; u += 0.35) k.steel.add(at(u, v0, h + 0.06), at(u, v1, h + 0.06), 0.05, 0.12);
};
/** 판이 앞뒤로 엇갈린 나무 울타리 */
const boards = (k: Kit, pts: THREE.Vector3[], h: number, gap = 0.21) => {
  let i = 0; for (let n = 0; n < pts.length - 1; n++) { const a = pts[n], b = pts[n + 1], len = a.distanceTo(b), t = b.clone().sub(a).divideScalar(len), out = new THREE.Vector3(-t.z, 0, t.x); for (let s = 0; s < len; s += gap, i++) { const p = a.clone().addScaledVector(t, s).addScaledVector(out, i % 2 ? 0.06 : -0.06), top = p.clone(); p.y -= 0.25; top.y += h - (i * 7 % 5) * 0.012; const q = p.clone(); k.wood.add(q, top, Math.abs(t.x) > 0.7 ? 0.205 : 0.045, Math.abs(t.x) > 0.7 ? 0.045 : 0.205); } for (const y of [0.35, h - 0.35]) k.wood.add(a.clone().setY(a.y + y), b.clone().setY(b.y + y), 0.05, 0.1); }
};
/** 철길을 가로지르는 낮은 나무 틀 */
const frame = (k: Kit, at: At, u: number, v0: number, v1: number, h: number) => { k.plank.add(at(u, v0, h), at(u, v1, h), 0.24, 0.1); for (let v = v0 + 0.15; v <= v1; v += 1.6) k.plank.add(at(u, v, -0.1), at(u, v, h), 0.12); };

export function buildPark(field: TerrainField, g: THREE.Group, look: 'park53' | 'park46', from: number, to: number) {
  const route = field.route, k: Kit = { wood: new BeamBatch(), steel: new BeamBatch(), plank: new BeamBatch(), rust: new BeamBatch(), sleeper: new BeamBatch(), lime: new BeamBatch() };
  const put = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const side = (s: number, l: number, h = 0) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, p.y + h, p.z); };
  const rock = () => std('#8d8371', { map: rocky(), side: THREE.DoubleSide });
  if (look === 'park53') {
    // 옛 철길 가운데를 잇는 곧은 축. 카메라(from)에서는 오른쪽 1.35m, 부용2터널 입구에서는 길 가운데
    const a0 = route.at(from), b = side(to, 0), a = side(from, 0), d0 = b.clone().sub(a).setY(0).normalize(); a.x -= d0.z * 1.35; a.z += d0.x * 1.35; const len = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / len, tz = (b.z - a.z) / len;
    const y = (u: number) => route.at(Math.min(to, Math.max(0, from + (u / len) * (to - from)))).y, at: At = (u, v, h = 0) => new THREE.Vector3(a.x + tx * u - tz * v, y(u) + h, a.z + tz * u + tx * v);
    // 길 왼쪽 끝이 축에서 얼마나 떨어졌나
    const edge: [number, number][] = []; for (let s = from - 14; s < to; s += 1) { const p = side(s, -1.75), x = p.x - a.x, z = p.z - a.z; edge.push([x * tx + z * tz, -x * tz + z * tx]); }
    const rim = (u: number) => { for (let i = 1; i < edge.length; i++) if (edge[i][0] >= u) { const [p, q] = [edge[i - 1], edge[i]], t = Math.min(1, Math.max(0, (u - p[0]) / (q[0] - p[0] || 1))); return p[1] + (q[1] - p[1]) * t; } return 0; };
    /** 축을 따라 까는 바닥. 오른쪽 끝은 길을 넘지 않는다 */
    const strip = (u0: number, u1: number, l: (u: number) => number, r: (u: number) => number, h: number, tile: number, m: THREE.Material) => { const n = Math.ceil((u1 - u0) / 0.5), pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n, L = l(u), R = Math.max(L, Math.min(r(u), rim(u) - 0.02)); for (const v of [L, R]) { const p = at(u, v, h); pos.push(p.x, p.y, p.z); uv.push(v / tile, u / tile); } if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); o.computeVertexNormals(); put(o, m).castShadow = false; };
    const run = (u0: number, u1: number): Station[] => { const n = Math.max(1, Math.ceil((u1 - u0) / 2)); return Array.from({ length: n + 1 }, (_, i) => { const p = at(u0 + ((u1 - u0) * i) / n, 0); return { x: p.x, y: p.y, z: p.z, tx, tz }; }); };
    const both = { side: THREE.DoubleSide } as const, soil = std('#ffffff', { map: gravel(31, [128, 106, 74]), ...both }), stones = std('#ffffff', { map: gravel(17, [168, 160, 146]), ...both });
    strip(-14, 52, () => -7.4, () => 9, -0.03, 1.6, soil);
    strip(-12, 10.7, () => -3.8, (u) => (u < 5.9 ? 9 : -0.78), 0.012, 2.2, std('#ffffff', { map: checker(), ...both }));
    strip(5.9, 10.7, () => -0.78, () => 1.55, 0.008, 1.2, stones); strip(10.7, 46, () => -2.4, () => 1.55, 0.008, 1.2, stones);
    // 남은 철길: 왼쪽 레일이 먼저 나타난다. 침목은 자갈에 반쯤 묻혀 있다
    for (const [v, s] of [[-0.75, 5.9], [0.75, 7.7]]) for (let u = s; u < 46; u += 2) if (Math.min(rim(u), rim(u + 2)) > v + 0.12) k.rust.add(at(u, v, 0.08), at(u + 2, v, 0.08), 0.1, 0.16);
    for (let u = 8; u < 46; u += 0.7) if (rim(u) > 1.25) k.sleeper.add(at(u, -1.2, 0.005), at(u, 1.2, 0.005), 0.22, 0.06);
    // 돌망태 위 긴 나무 앉음대와 짧은 앉음대
    const cage = std('#ffffff', { map: gabion(), side: THREE.DoubleSide }), seat = (u0: number, u1: number, v0: number, v1: number, h: number) => { const w = sweep(run(u0, u1), [[v0, -0.2], [v0, h], [v1, h], [v1, -0.2]], 1, true), q = w.attributes.uv; const ps = w.attributes.position; for (let i = 0; i < q.count; i++) { const u = (ps.getX(i) - a.x) * tx + (ps.getZ(i) - a.z) * tz; q.setXY(i, u, ps.getY(i) - y(u)); } put(w, cage); for (let u = u0; u < u1; u += 0.155) k.plank.add(at(u + 0.075, v0 - 0.03, h + 0.03), at(u + 0.075, v1 + 0.03, h + 0.03), 0.14, 0.06); };
    seat(-12, 10.5, -4.45, -3.85, 0.42); seat(12.5, 20, 1.3, 1.95, 0.5);
    // 철길을 가로지른 나무 바닥과 낮은 틀, 회색 쉼터
    for (let u = 16.6; u < 18.2; u += 0.16) k.plank.add(at(u, -3, 0.17), at(u, Math.min(2.6, rim(u) - 0.15), 0.17), 0.145, 0.05); for (const u of [23, 27, 32, 38]) frame(k, at, u, -2.4, Math.min(3.2, rim(u) - 0.15), 0.34); for (const v of [-2.4, 3.2]) k.plank.add(at(23, v, 0.34), at(27, v, 0.34), 0.2, 0.1);
    pergola(k, at, 25, 30, -4.6, -1.3, 3);
    // 앉음대 뒤 흙과 바위 비탈
    const n = 34, M = 6, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= M; j++) { const u = -14 + i * 1.5, f = j / M, fade = Math.min(1, i / 4, (n - i) / 5), p = at(u, -6 - f * 1.7 + 0.28 * Math.sin(u * 0.8 + j * 1.3) + 0.16 * Math.sin(u * 2.1 + j * 2.2), -0.1 + f * (2.5 + 0.5 * Math.sin(u * 0.33)) * fade); pos.push(p.x, p.y, p.z); uv.push(u / 8, f * 0.5); if (i && j) { const q = i * (M + 1) + j; idx.push(q - M - 2, q - M - 1, q - 1, q - M - 1, q, q - 1); } } const bank = new THREE.BufferGeometry(); bank.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bank.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bank.setIndex(idx); bank.computeVertexNormals(); put(bank, rock()).castShadow = false;
    // 오른쪽 나무 판 울타리: 길 가운데에서 3.95m
    const line: THREE.Vector3[] = []; for (let s = from - 13; s <= to - 16; s += 3) line.push(side(s, 3.95)); boards(k, line, 1.72); void a0;
  } else {
    // 46번: 왼쪽 철길 울타리와 나무 판 조각, 쉼터 둘, 남은 침목과 화분. 자리는 길 가운데에서 잰다
    const s = from, at: At = (u, v, h = 0) => side(s + u, v, h), ground: At = (u, v, h = 0) => { const p = side(s + u, v); p.y = field.height(p.x, p.z) + h; return p; };
    for (let u = -40; u < 66; u += 2) { const p = ground(u, -7.4), q = ground(u + 2, -7.4); k.lime.add(p.clone().setY(p.y - 0.2), p.clone().setY(p.y + 1.7), 0.07); for (const h of [0.35, 1.05, 1.62]) k.lime.add(p.clone().setY(p.y + h), q.clone().setY(q.y + h), 0.03, 0.035); for (let i = 1; i < 14; i++) { const m = p.clone().lerp(q, i / 14); k.lime.add(m.clone().setY(m.y + 0.2), m.clone().setY(m.y + 1.66), 0.014); } }
    boards(k, [ground(6.5, -6.6), ground(10, -6.7), ground(14, -6.9)], 1.5);
    pergola(k, at, 26, 30, -8.6, -5.7, 2.7); pergola(k, at, 20.5, 25.5, 3.1, 7.4, 3.1);
    for (const u of [20, 23.5, 27, 31]) frame(k, at, u, -8.4, -3, 0.34); for (const v of [-5.2, -3.7]) for (let u = 19; u < 34; u += 3) k.rust.add(at(u, v, 0.08), at(u + 3, v, 0.08), 0.1, 0.16);
    const stones = std('#ffffff', { map: gravel(17, [168, 160, 146]), side: THREE.DoubleSide }), soil = std('#ffffff', { map: gravel(23, [160, 150, 130]), side: THREE.DoubleSide }), path = (a: number, b: number): Station[] => Array.from({ length: Math.ceil((b - a) / 3) + 1 }, (_, i) => { const u = Math.min(b, a + i * 3), c = route.at(s + u), q = route.offset(s + u, 0); return { ...c, x: q.x, z: q.z }; });
    const flat = (u0: number, u1: number, v0: number, v1: number, m: THREE.Material) => { const w = sweep(path(u0, u1), [[v0, 0.012], [v1, 0.012]], 1.4), q = w.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, (q.getX(i) * (v1 - v0)) / 1.4); put(w, m).castShadow = false; }; flat(18, 35, -8.8, -2.9, stones); flat(17, 30, 1.8, 11.5, soil);
    for (let u = 0; u < 1.2; u += 0.2) k.plank.add(at(30.5 + u, -2.7, 0.24), at(30.5 + u, -2.2, 0.24), 0.18, 0.5);
    // 오른쪽 쉼터 뒤 나무 판 울타리와 긴 의자
    boards(k, [at(27, 4.6), at(26.6, 8), at(24.5, 11)], 1.75); for (const v of [0, 0.17, 0.34]) k.plank.add(at(24, 3.6 + v, 0.45), at(24, 3.6 + v, 0.45).lerp(at(21.4, 3.6 + v, 0.45), 1), 0.15, 0.05); for (const u of [21.6, 23.8]) k.plank.add(at(u, 3.78, -0.1), at(u, 3.78, 0.42), 0.4, 0.1);
  }
  const mats: [keyof Kit, THREE.Material][] = [['wood', weathered(std('#94886c'), 1.6)], ['steel', weathered(std('#6d777d', { roughness: 0.6 }), 0.8)], ['plank', weathered(std('#5b342a'), 1.1)], ['rust', weathered(std('#4a332a'), 1)], ['sleeper', weathered(std('#a99a80'), 1.2)], ['lime', std('#a3d23f', { roughness: 0.6 })]];
  for (const [n, m] of mats) { const o = k[n].build(m); if (o.count) g.add(o); }
}
