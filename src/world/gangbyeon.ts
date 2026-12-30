import * as THREE from 'three';
import { BANK, BAY, BEDS, inBed, leftShift, LOWS, midShift, mouth, MOUTHS, ROAD, rightEdge, roadDrop, slopeAt, tower, walk, WALL } from '../core/gangbyeon';
import { lerp, rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { BuildingKit } from './buildings-kit';
import { canvasTexture } from './textures';

/** 하단동 강변대로(1226~1232번): 한쪽 네 차로와 가운데 화단, 턱, 가로등, 신호등, 표지, 보행 육교, 길에서 보이는 아파트.
 *  자리와 폭은 2025-10~11 참고 자료에서 쟀고(core/gangbyeon.ts) 높이는 어림이다. 재질은 하굿둑 모형의 것을 다시 써서 새로 받는 파일이 없다 */
type P3 = [number, number, number]; type Lat = number | ((s: number) => number);
const LAYER = { concrete: 0, paint: 1, clad: 2, asphalt: 3, redpave: 4, steel: 5, ashlar: 6, giwa: 7, glass: 8, brick: 9, paver: 10, rock: 11, leaf: 12, granite: 13 } as const; type Mat = keyof typeof LAYER;
const TILE: Record<Mat, [number, number]> = { concrete: [3, 3], paint: [3.4, 3.4], clad: [3, 3], asphalt: [2.6, 2.6], redpave: [2.6, 2.6], steel: [1.2, 1.2], ashlar: [1.9, 1.5], giwa: [1.2, 1.2], glass: [1, 1], brick: [1, 1.072], paver: [1, 1], rock: [1.7, 1.7], leaf: [0.55, 0.55], granite: [0.8, 0.8] };
const ASPH = '#aaacb0', YEL = '#f2ab1f', LINE = '#f4f3ee', BLUE = '#4fa6da', PINK = '#e58fae', CONC = '#c2bfb4', KERB = '#cfccc2', POLE = '#c9cdcf', DARK = '#23272b';
const at = (l: Lat, s: number) => (typeof l === 'number' ? l : l(s));

/** 하굿둑 재질의 꼭짓점 자료(빛깔은 제곱근, _lay 는 칸 번호와 그늘)를 모으는 틀 */
class Shell {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; l: number[] = []; i: number[] = [];
  private tone = new Map<string, P3>();
  constructor(private readonly gain: number) {}
  quad(q: P3[], mat: Mat, tint: string, up?: P3, uv?: [number, number][], dim = 1) {
    const [a, b, , d] = q, c = q[2], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], g = Math.hypot(e[0], e[1], e[2]) < 1e-6 ? [c[0] - d[0], c[1] - d[1], c[2] - d[2]] : e;
    let n: P3 = [g[1] * f[2] - g[2] * f[1], g[2] * f[0] - g[0] * f[2], g[0] * f[1] - g[1] * f[0]]; const L = Math.hypot(...n) || 1; n = [n[0] / L, n[1] / L, n[2] / L]; const flip = !!up && n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0; if (flip) n = [-n[0], -n[1], -n[2]];
    let t = this.tone.get(tint); if (!t) { const k = new THREE.Color(tint); t = [k.r, k.g, k.b].map((v) => Math.sqrt(v / this.gain)) as P3; this.tone.set(tint, t); }
    const k = this.p.length / 3, [tw, th] = TILE[mat], flat = Math.abs(n[1]) > 0.8, h = Math.hypot(n[0], n[2]) || 1;
    q.forEach((v, j) => { this.p.push(...v); this.n.push(...n); this.c.push(...t!); this.l.push(LAYER[mat], 255 * dim, 0, 0); if (uv) this.u.push(...uv[j]); else if (flat) this.u.push(v[0] / tw, v[2] / th); else this.u.push((-v[0] * n[2] + v[2] * n[0]) / h / tw, v[1] / th); });
    this.i.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('_lay', new THREE.Float32BufferAttribute(this.l, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

const LAMPS = [-90, -54, -18, 17, 54, 92, 128, 163, 198, 233, 268, 305, 370, 405, 440, 476, 510, 545, 580, 616, ...Array.from({ length: 14 }, (_, i) => 652 + 35.5 * i), 1125, 1160, 1323, 1359, 1394, 1429, 1464, 1512, 1547, 1577, 1606, 1642, 1676, 1713, 1748, 1783, 1817, 1852, 1888, 1925, 1960, 1996, 2032];
/** 오른쪽 기둥에 매단 표지 [거리, 그림 칸, 폭, 높이] */
const SIGNS: [number, number, number, number][] = [[614, 0, 4.2, 2.4], [884, 1, 3.8, 2.2], [1013, 2, 5, 2.6], [1291, 3, 3.2, 1.5], [1412, 4, 3, 1.4], [1665, 5, 4.4, 2.8], [2004, 6, 4.6, 2.4]];
const CELL = 7;
const signTexture = () => canvasTexture(2048, 1024, (g) => {
  const cell = (i: number, f: string) => { const x = (i % 4) * 512, y = Math.floor(i / 4) * 512; g.fillStyle = f; g.fillRect(x, y, 512, 512); g.strokeStyle = '#eef2f4'; g.lineWidth = 7; g.strokeRect(x + 12, y + 12, 488, 488); return [x, y]; };
  const text = (t: string, x: number, y: number, px: number, c = '#f4f6f7') => { g.fillStyle = c; g.font = `700 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(x, y); g.scale(0.72, 1.25); g.fillText(t, 0, 0); g.restore(); };
  const arrow = (x: number, y: number, k = 1, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); g.fillStyle = '#f4f6f7'; g.fillRect(-9, -40, 18, 130); g.beginPath(); g.moveTo(-34, -30); g.lineTo(0, -100); g.lineTo(34, -30); g.fill(); g.restore(); };
  const B = '#1c5aa6'; let [x, y] = cell(0, B); text('사하구', x + 256, y + 180, 150); text('Saha-gu', x + 256, y + 360, 92);
  [x, y] = cell(1, B); text('하굿둑', x + 180, y + 150, 100); text('하단', x + 180, y + 350, 100); arrow(x + 390, y + 170, 1.2); arrow(x + 390, y + 380, 1, -Math.PI / 2);
  [x, y] = cell(2, B); for (let i = 0; i < 5; i++) { arrow(x + 70 + i * 93, y + 230, 0.95, i < 2 ? -0.5 : 0); if (i) { g.fillStyle = '#eef2f4'; g.fillRect(x + 22 + i * 93, y + 70, 5, 370); } }
  [x, y] = cell(3, '#6b3a2a'); text('낙동강하굿둑', x + 256, y + 190, 78); text('을숙도', x + 256, y + 350, 78);
  [x, y] = cell(4, '#1d2024'); text('무인카메라', x + 256, y + 180, 98, '#f2b632'); text('작동중', x + 256, y + 350, 98, '#f2b632');
  [x, y] = cell(5, B); text('부산신항', x + 200, y + 130, 84); text('하굿둑', x + 200, y + 270, 84); arrow(x + 410, y + 230, 1.3); text('다대포', x + 200, y + 410, 70);
  [x, y] = cell(6, B); text('하굿둑', x + 256, y + 170, 110); arrow(x + 256, y + 360, 1.1, 0.6);
  [x, y] = cell(7, '#f2f4f4'); g.fillStyle = B; g.beginPath(); g.arc(x + 256, y + 215, 178, 0, 7); g.fill(); g.strokeStyle = '#f4f6f7'; g.lineWidth = 40; g.beginPath(); g.moveTo(x + 318, y + 330); g.lineTo(x + 318, y + 190); g.arc(x + 256, y + 190, 62, 0, Math.PI, true); g.lineTo(x + 194, y + 250); g.stroke(); g.fillStyle = '#f4f6f7'; g.beginPath(); g.moveTo(x + 140, y + 245); g.lineTo(x + 194, y + 335); g.lineTo(x + 248, y + 245); g.fill(); text('적,좌신호시', x + 256, y + 450, 82, '#20262b');
}, false);

/** 흰 판상형 아파트의 긴 벽: 가로 20m(계단실 하나와 양쪽 집), 세로 두 층(5.6m) */
const slabWall = () => canvasTexture(1024, 288, (g) => {
  const r = rng(41); g.fillStyle = '#f2f3f4'; g.fillRect(0, 0, 1024, 288); const m = 51.2;
  for (let j = 0; j < 2; j++) {
    const y = j * 144, win = (x: number, w: number, y0: number, h: number, aqua = false) => { g.fillStyle = '#c4c9cc'; g.fillRect(x * m - 3, y + y0 - 3, w * m + 6, h + 6); const q = g.createLinearGradient(0, y + y0, 0, y + y0 + h); q.addColorStop(0, aqua ? '#a9cdd2' : '#7d8b95'); q.addColorStop(1, aqua ? '#6fa0a8' : '#454f59'); g.fillStyle = q; g.fillRect(x * m, y + y0, w * m, h); g.fillStyle = '#dfe3e4'; g.fillRect((x + w / 2) * m - 2, y + y0, 4, h); if (r() < 0.45) { g.fillStyle = 'rgba(226,226,218,.55)'; g.fillRect(x * m, y + y0, w * m * (0.3 + r() * 0.3), h); } };
    win(1, 1.9, 46, 56); win(4, 1.9, 46, 56, j === 1 && r() < 0.6); win(6.7, 0.7, 50, 30); win(8.5, 0.8, 14, 118); win(10.1, 0.8, 14, 118); win(12.1, 0.7, 50, 30); win(14, 1.9, 46, 56, true); win(17, 1.9, 46, 56);
    g.fillStyle = 'rgba(60,70,80,.12)'; g.fillRect(0, y + 138, 1024, 5); g.fillStyle = 'rgba(70,78,88,.2)'; for (const x of [3.3, 11.6, 16.3]) g.fillRect(x * m, y, 5, 144);
  }
  g.fillStyle = 'rgba(40,48,58,.55)'; g.fillRect(0, 0, 16, 288); g.fillRect(1008, 0, 16, 288);
}, true);
/** 길 쪽 옆벽: 창 없이 옅은 회색. 판 이음 줄과 비스듬한 짙은 줄, 아래쪽 푸른 띠 */
const slabEnd = () => canvasTexture(256, 1024, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 1024); q.addColorStop(0, '#dfe2ea'); q.addColorStop(1, '#e6e8ec'); g.fillStyle = q; g.fillRect(0, 0, 256, 1024); g.fillStyle = 'rgba(70,80,100,.10)'; for (let y = 0; y < 1024; y += 53) g.fillRect(0, y, 256, 3);
  g.fillStyle = 'rgba(66,84,120,.6)'; g.beginPath(); g.moveTo(20, 250); g.lineTo(236, 268); g.lineTo(236, 276); g.lineTo(20, 258); g.fill(); g.fillStyle = 'rgba(120,150,190,.35)'; g.fillRect(20, 296, 216, 74); g.fillStyle = 'rgba(66,84,120,.5)'; g.fillRect(200, 432, 40, 6);
  g.fillStyle = '#7d97b8'; g.fillRect(0, 860, 34, 164); g.fillStyle = '#93a3b5'; g.fillRect(34, 900, 222, 10);
}, true);
/** 탑상형: 흰 벽의 창 줄 사이에 짙은 회색 세로띠. 가로 12m, 세로 두 층 */
const towerWall = () => canvasTexture(768, 360, (g) => {
  const r = rng(43); g.fillStyle = '#dfe3e8'; g.fillRect(0, 0, 768, 360); g.fillStyle = '#4c545f'; g.fillRect(296, 0, 290, 360); g.fillStyle = '#5d6671'; g.fillRect(724, 0, 44, 360);
  for (let j = 0; j < 2; j++) for (const [x, w, h] of [[34, 104, 84], [172, 96, 84], [326, 66, 60], [452, 104, 84], [590, 96, 84]]) { const y = j * 180 + 48, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#8b9aa6'); q.addColorStop(1, '#434d58'); g.fillStyle = '#c9cdd0'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = '#d6dadc'; g.fillRect(x + w / 2 - 2, y, 4, h); if (r() < 0.4) { g.fillStyle = 'rgba(225,225,215,.5)'; g.fillRect(x, y, w * 0.4, h); } g.fillStyle = 'rgba(60,70,80,.18)'; g.fillRect(0, j * 180 + 172, 768, 6); }
}, true);
const towerEnd = () => canvasTexture(256, 1024, (g) => { g.fillStyle = '#e3e5ea'; g.fillRect(0, 0, 256, 1024); g.fillStyle = '#9a9fa8'; g.fillRect(150, 0, 106, 1024); g.fillStyle = '#4b525d'; g.fillRect(118, 26, 138, 200); g.fillStyle = 'rgba(70,80,100,.12)'; for (let y = 0; y < 1024; y += 40) g.fillRect(0, y, 256, 2); }, true);

export function buildGangbyeon(field: TerrainField, kit: BuildingKit, low: boolean) {
  const { route } = field, group = new THREE.Group(); group.name = 'gangbyeon';
  /** 4m 마다의 마디. 바닥, 줄, 턱이 모두 같은 마디를 이어 겹친 면이 서로 비집고 나오지 않는다 */
  const nodes = new Map<number, { x: number; y: number; z: number; nx: number; nz: number }>();
  const node = (k: number) => { let q = nodes.get(k); if (!q) { const s = k * 4, p = route.at(Math.max(0, s)), e = Math.min(0, s); q = { x: p.x + p.tx * e, y: p.y, z: p.z + p.tz * e, nx: -p.tz, nz: p.tx }; nodes.set(k, q); } return q; };
  const G = (s: number, l: number, dy = 0): P3 => { const k = Math.floor(s / 4), t = s / 4 - k, a = node(k), b = node(k + 1); return [lerp(a.x + a.nx * l, b.x + b.nx * l, t), lerp(a.y, b.y, t) + dy, lerp(a.z + a.nz * l, b.z + b.nz * l, t)]; };
  const R = (s: number, l: number, dy = 0) => G(s, l, roadDrop(s) + dy), UP: P3 = [0, 1, 0];
  const cuts = (a: number, b: number) => { const l = [a]; for (let k = Math.floor(a / 4) + 1; k * 4 < b - 0.01; k++) if (k * 4 > a + 0.01) l.push(k * 4); l.push(b); return l; };
  /** 길을 따라 놓은 납작한 띠 */
  const strip = (m: Shell, mat: Mat, tint: string, a: number, b: number, l0: Lat, l1: Lat, dy = 0, at0 = R) => { const c = cuts(a, b), [tw, th] = TILE[mat]; for (let i = 1; i < c.length; i++) { const [s, e] = [c[i - 1], c[i]], q: [number, number][] = [[s, at(l0, s)], [s, at(l1, s)], [e, at(l1, e)], [e, at(l0, e)]]; m.quad(q.map(([u, v]) => at0(u, v, dy)), mat, tint, UP, q.map(([u, v]) => [v / tw, u / th])); } };
  /** 단면 [옆 거리, 높이] 를 길을 따라 민다. 높이는 찻길에서 잰다 */
  const sweep = (m: Shell, mat: Mat, tint: string, a: number, b: number, sec: [Lat, number][], cap = false, at0 = R) => {
    const c = cuts(a, b), [tw, th] = TILE[mat]; let run = 0;
    for (let j = 1; j < sec.length; j++) { const [p, h] = sec[j - 1], [q, k] = sec[j], w = Math.hypot(at(q, a) - at(p, a), k - h), out = Math.sign(at(sec[sec.length - 1][0], a) - at(sec[0][0], a)) || 1; for (let i = 1; i < c.length; i++) { const s = c[i - 1], e = c[i], A = at0(s, at(p, s), h), B = at0(s, at(q, s), k), T = G(s, 1), O = G(s, 0), dir: P3 = [(T[0] - O[0]) * -(k - h) * out, (at(q, s) - at(p, s)) * out, (T[2] - O[2]) * -(k - h) * out]; m.quad([A, B, at0(e, at(q, e), k), at0(e, at(p, e), h)], mat, tint, dir, [[run / tw, s / th], [(run + w) / tw, s / th], [(run + w) / tw, e / th], [run / tw, e / th]]); } run += w; }
    if (cap) for (const [s, d] of [[a, -1], [b, 1]]) { const f = G(s + 0.5, 0), o = G(s - 0.5, 0), L = sec.length; for (let j = 0; j < (L >> 1); j++) m.quad([at0(s, at(sec[j][0], s), sec[j][1]), at0(s, at(sec[j + 1][0], s), sec[j + 1][1]), at0(s, at(sec[L - 2 - j][0], s), sec[L - 2 - j][1]), at0(s, at(sec[L - 1 - j][0], s), sec[L - 1 - j][1])], mat, tint, [(f[0] - o[0]) * d, 0, (f[2] - o[2]) * d]); }
  };
  /** 두 점을 잇는 각재나 둥근 대 */
  const bar = (m: Shell, a: P3, b: P3, w: number, h: number, mat: Mat, tint: string, sides = 4, w1 = w) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return; d.divideScalar(L); const x = new THREE.Vector3().crossVectors(Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), d).normalize(), y = new THREE.Vector3().crossVectors(d, x), [tw, th] = TILE[mat];
    const ring = (o: P3, k: number) => Array.from({ length: sides }, (_, i) => { const t = (i + 0.5) / sides * Math.PI * 2, q = sides === 4 ? Math.SQRT1_2 : 0.5, u = Math.cos(t) * w * k * q, v = Math.sin(t) * h * k * q; return [o[0] + x.x * u + y.x * v, o[1] + x.y * u + y.y * v, o[2] + x.z * u + y.z * v] as P3; }), A = ring(a, 1), B = ring(b, w1 / w);
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, c: P3 = [(A[i][0] + A[j][0]) / 2 - a[0], (A[i][1] + A[j][1]) / 2 - a[1], (A[i][2] + A[j][2]) / 2 - a[2]]; m.quad([A[i], A[j], B[j], B[i]], mat, tint, c, [[(i * w) / tw, 0], [((i + 1) * w) / tw, 0], [((i + 1) * w) / tw, L / th], [(i * w) / tw, L / th]]); }
    if (sides === 4) { m.quad(A, mat, tint, [-d.x, -d.y, -d.z]); m.quad(B, mat, tint, [d.x, d.y, d.z]); }
  };
  /** 노선에 맞춰 놓은 상자: 거리 s0~s1, 옆 l0~l1, 찻길에서 잰 높이 y0~y1 */
  const block = (m: Shell, s0: number, s1: number, l0: number, l1: number, y0: number, y1: number, mat: Mat, tint: string, top = tint) => {
    const q = (y: number) => [R(s0, l0, y), R(s0, l1, y), R(s1, l1, y), R(s1, l0, y)], A = q(y0), B = q(y1), c = [0, 2].map((i) => (A[0][i] + A[2][i]) / 2);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad([A[i], A[j], B[j], B[i]], mat, tint, [(A[i][0] + A[j][0]) / 2 - c[0], 0, (A[i][2] + A[j][2]) / 2 - c[1]]); } m.quad(B, mat, top, UP); if (y0 > 1) m.quad(A, mat, tint, [0, -1, 0]);
  };
  const mid = (l: number): Lat => (s) => l + midShift(s), lft = (l: number): Lat => (s) => l + leftShift(s);
  /** 겹치는 토막만 */
  const span = (a: number, b: number, p: number, q: number, f: (a: number, b: number) => void) => { const x = Math.max(a, p), y = Math.min(b, q); if (y - x > 0.05) f(x, y); };
  const dash = (m: Shell, a: number, b: number, from: number, to: number, l: number, sh: (s: number) => number, w = 0.15, tint = LINE, on = 3, per = 8) => { for (let k = Math.ceil((from - on) / per); k * per < to; k++) { const s = k * per; if (s < a || s >= b) continue; const x = Math.max(s, from), y = Math.min(s + on, to); if (y - x > 0.3) strip(m, 'steel', tint, x, y, (q) => l + sh(q) - w / 2, (q) => l + sh(q) + w / 2, 0.018); } };
  const zero = () => 0;

  /** 바닥과 줄 */
  const floor = (m: Shell, a: number, b: number) => {
    const worn = ['#b2b4b7', '#bcbec0', '#c7c8c9', '#d1d2d2', '#dbdcda'], tone = (s: number) => (s < 1930 ? ASPH : worn[Math.min(4, Math.floor((s - 1930) / 18))]);
    for (const c of cuts(a, b).slice(0, -1)) { const e = Math.min(b, (Math.floor(c / 4 + 1e-6) + 1) * 4); span(c, e, ROAD.from, ROAD.join, (x, y) => strip(m, 'asphalt', tone(x), x, y, lft(ROAD.left - 0.1), rightEdge)); span(c, e, ROAD.join, ROAD.to, (x, y) => strip(m, 'asphalt', tone(x), x, y, lft(ROAD.left - 0.1), ROAD.joinLat + 0.1, -0.004)); }
    // 노선이 시작되기 전의 붉은 길과 길섶, 붉은 길 가운데의 흰 줄
    span(a, b, ROAD.from, 0, (x, y) => { strip(m, 'leaf', '#c3d980', x, y, ROAD.right, 4.6, -roadDrop(0) - 0.03); strip(m, 'redpave', '#f0c8bd', x, y, -1.3, 1.3, -roadDrop(0)); });
    span(a, b, 0, ROAD.join - 8, (x, y) => strip(m, 'steel', LINE, x, y, -0.05, 0.05, 0.026, G));
    for (const [p, q] of MOUTHS) span(a, b, p - 1, q + 1, (x, y) => strip(m, 'asphalt', ASPH, x, y, -47, ROAD.left));
    // 오른쪽 물받이와 턱, 노란 줄
    span(a, b, ROAD.from, ROAD.join, (x, y) => { strip(m, 'concrete', KERB, x, y, (s) => rightEdge(s) - 0.62, (s) => rightEdge(s) - 0.18, 0.012); sweep(m, 'concrete', KERB, x, y, [[(s) => rightEdge(s) - 0.2, 0], [(s) => rightEdge(s) - 0.18, 0.15], [(s) => rightEdge(s) + 0.02, 0.17], [(s) => rightEdge(s) + 0.03, -0.1]]); });
    for (const [p, q, l] of [[ROAD.from, 1190, -4.25], [1238, 1457, -4.25], [1668, 1700, -4.25], [1700, ROAD.join, -4.12], [1700, ROAD.join, -4.38]]) span(a, b, p, q, (x, y) => strip(m, 'steel', YEL, x, y, l - 0.07, l + 0.07, 0.018));
    span(a, b, BAY[0], BAY[1], (x, y) => { strip(m, 'concrete', '#b3aa95', x, y, -4.55, -2.1, 0.01); dash(m, a, b, x, y, -4.6, zero, 0.14, LINE, 3, 5); });
    // 차선. 멈춤 줄 앞에서는 이어진 줄이다
    for (const [p, q] of [[ROAD.from, 312], [342, 1189], [1240, 2010]]) for (const l of [-7.4, -10.6, -13.9]) { const solid = q === 1189 ? 40 : q === 312 ? 26 : 0; dash(m, a, b, p, q - solid, l, l < -8 ? midShift : zero); if (solid) span(a, b, q - solid, q, (x, y) => strip(m, 'steel', LINE, x, y, l - 0.075, l + 0.075, 0.018)); }
    for (const [p, q] of [[ROAD.from, 318], [351, 1190], [1244, ROAD.to]]) for (const l of [-23.4, -26.6, -29.9]) { const solid = p === 351 ? 26 : p === 1244 ? 44 : 0; dash(m, a, b, p + solid, q, l, midShift); if (solid) span(a, b, p, p + solid, (x, y) => strip(m, 'steel', LINE, x, y, l - 0.075, l + 0.075, 0.018)); }
    dash(m, a, b, 2010, ROAD.to, -13.4, midShift); dash(m, a, b, 2010, ROAD.to, -16.6, midShift);
    for (const [p, q] of [[ROAD.from, 312], [342, 1050], [1302, ROAD.to]]) span(a, b, p, q, (x, y) => strip(m, 'steel', YEL, x, y, mid(-16.68), mid(-16.54), 0.018));
    for (const [p, q] of [[ROAD.from, 314], [345, 1189], [1302, ROAD.to]]) span(a, b, p, q, (x, y) => strip(m, 'steel', YEL, x, y, mid(-20.12), mid(-19.98), 0.018));
    for (const [p, q] of [[ROAD.from, 318], [345, 1194], [1240, ROAD.to]]) span(a, b, p, q, (x, y) => strip(m, 'steel', YEL, x, y, lft(-32.72), lft(-32.58), 0.018));
    // 남쪽 끝은 화단 대신 이어진 두 노란 줄 사이의 낮은 턱이다
    // 좌회전 차로와 분홍 유도선(1230번): 멈춤 줄을 지나 왼쪽 길로 굽는다
    span(a, b, 1057, 1189, (x, y) => { dash(m, a, b, x, Math.min(y, 1149), -16.95, zero); span(x, y, 1149, 1189, (c, d) => strip(m, 'steel', LINE, c, d, -17.03, -16.87, 0.018)); });
    span(a, b, 830, 1189, (x, y) => strip(m, 'steel', PINK, x, y, -15.72, -15.28, 0.02)); span(a, b, 1057, 1189, (x, y) => strip(m, 'steel', PINK, x, y, -18.62, -18.18, 0.02));
    span(a, b, 1765, ROAD.join, (x, y) => strip(m, 'steel', BLUE, x, y, -5.85, -5.45, 0.02));
    if (a <= 1189 && b > 1189) for (const Q of [[[1189, -15.5], [1204, -15.8], [1210, -25], [1212, -40]], [[1189, -18.4], [1200, -19], [1206, -27], [1208, -42]]]) {
      const N = 18, pt = (t: number) => [0, 1].map((k) => (1 - t) ** 3 * Q[0][k] + 3 * (1 - t) ** 2 * t * Q[1][k] + 3 * (1 - t) * t * t * Q[2][k] + t ** 3 * Q[3][k]);
      for (let i = 0; i < N; i++) { const [p, q] = [pt(i / N), pt((i + 1) / N)], side = (t: number, e: number) => { const u = pt(Math.max(0, t - 0.01)), v = pt(Math.min(1, t + 0.01)), d = [v[0] - u[0], v[1] - u[1]], L = Math.hypot(...d); return [-d[1] / L * e, d[0] / L * e]; }, o = side(i / N, 0.2), f = side((i + 1) / N, 0.2); m.quad([R(p[0] + o[0], p[1] + o[1], 0.024), R(p[0] - o[0], p[1] - o[1], 0.024), R(q[0] - f[0], q[1] - f[1], 0.024), R(q[0] + f[0], q[1] + f[1], 0.024)], 'steel', PINK, UP); }
    }
    for (const [s, l0, l1] of [[309, -16.6, -4], [1189, -19.8, -4], [351, -32.6, -20.2], [1244, -32.6, -20.2]]) if (s >= a && s < b) strip(m, 'steel', LINE, s, s + 0.5, l0, l1, 0.02);
    if (a <= 1228 && b > 1228) for (const [p, q] of [[1228, 1232.4], [1233.2, 1238]]) for (let l = -33; l < -4; l += 0.95) strip(m, 'steel', LINE, p, q, l, l + 0.48, 0.02);
    // 1240~1300m: 노란 빗금을 친 중앙
    span(a, b, 1240, 1252, (x, y) => { for (let s = x; s < y; s += 2.4) m.quad([R(s, -19.6, 0.02), R(s + 0.35, -19.6, 0.02), R(s + 2.35, -16.9, 0.02), R(s + 2, -16.9, 0.02)], 'steel', YEL, UP); });
    span(a, b, 1240, 1302, (x, y) => { strip(m, 'steel', YEL, x, y, -16.82, -16.68, 0.018); strip(m, 'steel', YEL, x, y, -19.82, -19.68, 0.018); });
    span(a, b, 2012, 2060, (x, y) => { for (let s = x; s < y; s += 4) m.quad([R(s, -8.75, 0.02), R(s + 0.4, -8.75, 0.02), R(s + 1.9, -8.8 - (s - 2004) * 0.045, 0.02), R(s + 1.5, -8.8 - (s - 2004) * 0.045, 0.02)], 'steel', LINE, UP); });
    // 화단의 턱과 흙
    for (const [p, q] of BEDS) span(a, b, p, q, (x, y) => { const [l0, l1] = ROAD.median, ends = x === p || y === q; sweep(m, 'concrete', KERB, x, y, [[mid(l0), 0], [mid(l0 + 0.02), 0.17], [mid(l0 + 0.18), 0.18], [mid(l1 - 0.18), 0.18], [mid(l1 - 0.02), 0.17], [mid(l1), 0]], ends); strip(m, 'leaf', '#5d6a3a', x, y, mid(l0 + 0.18), mid(l1 - 0.18), 0.185); });
    for (const [p, q, l, h] of [[1057, 1165, -19.9, 0.82], [1999, ROAD.to, -18.4, 0.32]]) span(a, b, p, q, (x, y) => sweep(m, 'concrete', '#d6d5cc', x, y, [[mid(l - 0.22), 0], [mid(l - 0.1), h], [mid(l + 0.1), h], [mid(l + 0.22), 0]], x === p || y === q));
    // 왼쪽 턱과 보도
    const gaps = [[ROAD.from, MOUTHS[0][0]], [MOUTHS[0][1], MOUTHS[1][0]], [MOUTHS[1][1], ROAD.to]]; for (const [p, q] of gaps) span(a, b, p, q, (x, y) => { sweep(m, 'concrete', KERB, x, y, [[lft(-33.52), -0.1], [lft(-33.5), 0.17], [lft(-33.3), 0.15], [lft(-33.28), 0]]); span(x, y, p, 1240, (c, d) => { strip(m, c < 1190 ? 'paver' : 'brick', c < 1190 ? '#b9b6ae' : '#c4907f', c, d, (s) => walk(s)[0], lft(-33.5), 0.16); sweep(m, 'concrete', CONC, c, d, [[(s) => walk(s)[0] - 0.12, -0.5], [(s) => walk(s)[0] - 0.12, 0.17], [(s) => walk(s)[0], 0.17]]); }); span(x, y, 1240, ROAD.to, (c, d) => { strip(m, 'brick', '#c4907f', c, d, (s) => walk(s)[0], (s) => walk(s)[1], 0.17); for (const e of [0, 1]) sweep(m, 'concrete', CONC, c, d, [[(s) => walk(s)[e] - 0.1, -0.4], [(s) => walk(s)[e] - 0.1, 0.18], [(s) => walk(s)[e] + 0.04, 0.18], [(s) => walk(s)[e] + 0.04, -0.4]]); }); });
    // 물가 쪽 좁은 길: 612m 부터 청록색 바닥
    span(a, b, 0, 1932, (x, y) => { span(x, y, 0, 612, (c, d) => strip(m, 'paver', '#c39a8b', c, d, 4.7, 6.1, 0.03, G)); span(x, y, 612, 1932, (c, d) => strip(m, 'concrete', '#6fa3a8', c, d, 4.5, 6.1, 0.03, G)); });
  };
  /** 담 너머 물가까지의 잿빛 돌비탈 */
  const rocks = (m: Shell, a: number, b: number) => span(a, b, ROAD.from, 2010, (x, y) => { const c = cuts(x, y), L = [WALL + 0.1, 9.5, 12, BANK.l + 1]; for (let i = 1; i < c.length; i++) for (let j = 1; j < 4; j++) { const P = (s: number, l: number): P3 => { const p = G(s, l); return [p[0], slopeAt(p[1], l), p[2]]; }; m.quad([P(c[i - 1], L[j - 1]), P(c[i - 1], L[j]), P(c[i], L[j]), P(c[i], L[j - 1])], 'rock', '#c4c3bc', UP); } });
  /** 선 것들. lod 0 가까이, 1 중간, 2 멀리 */
  const props = (m: Shell, a: number, b: number, lod: number) => {
    const here = (s: number) => s >= a && s < b, N = lod ? 4 : 8, thin = lod === 2 ? 1.6 : 1;
    // 화단 산울타리의 속. 가까이에서는 떨기(wayside)가 겹쳐 선다
    const r = rng(77 + a), H = (s: number) => (s < 640 ? 0.52 : 0.68) + 0.04 * Math.sin(s * 0.7), leaf = (s: number) => { const t = Math.sin(s * 0.31) + Math.sin(s * 1.27 + 2); return s < 620 ? (t > 0 ? '#9ab85a' : '#86a64c') : s < 1060 ? (t > 0.4 ? '#c7b27a' : t > -0.5 ? '#b3a866' : '#a3a45c') : t > 0 ? '#aab45f' : '#98a852'; }, st = lod === 0 ? 0.42 : lod === 1 ? 2 : 10, amp = lod === 0 ? 0.075 : 0.03;
    const SEC: [number, number, number][] = [[-19.3, 0, 0.6], [-19.42, 0.45, 0.8], [-19.36, 0.8, 0.95], [-19.1, 1, 1], [-18.7, 1.02, 1], [-18.3, 1.05, 1], [-17.9, 1.02, 1], [-17.5, 1, 1], [-17.24, 0.8, 0.95], [-17.18, 0.45, 0.85], [-17.3, 0, 0.6]], J = SEC.length;
    for (const [p, q] of BEDS) span(a, b, p + 0.9, q - 0.9, (x, y) => {
      const n = Math.max(1, Math.round((y - x) / st)), ring = (u: number, hold: boolean) => SEC.map(([l, f]) => { const k = hold ? 0 : amp; return R(u, l + midShift(u) + (r() - 0.5) * 2 * k, 0.18 + f * H(u) + (f > 0.2 ? (r() - 0.5) * 2 * k : 0)); }); let A = ring(x, false); const first = A;
      for (let i = 1; i <= n; i++) { const s = x + ((y - x) * (i - 1)) / n, e = x + ((y - x) * i) / n, B = ring(e, false), o = G(s, 1), c = G(s, 0); for (let j = 1; j < J; j++) { const t = j < 3 ? -1 : j > J - 3 ? 1 : 0; m.quad([A[j - 1], A[j], B[j], B[j - 1]], 'leaf', leaf(s + j * 0.7), [(o[0] - c[0]) * t, t ? 0.3 : 1, (o[2] - c[2]) * t], [[j * 0.4, s / 0.6], [(j + 1) * 0.4, s / 0.6], [(j + 1) * 0.4, e / 0.6], [j * 0.4, e / 0.6]], SEC[t < 0 ? j - 1 : j][2]); } A = B; }
      for (const [C, u, d] of [[first, x, -1], [A, y, 1]] as [P3[], number, number][]) { const f = G(u + 0.5, 0), o = G(u - 0.5, 0); for (let j = 0; j < 5; j++) m.quad([C[j], C[j + 1], C[J - 2 - j], C[J - 1 - j]], 'leaf', leaf(u), [(f[0] - o[0]) * d, 0, (f[2] - o[2]) * d], [[0, j * 0.3], [0, j * 0.3 + 0.3], [3, j * 0.3 + 0.3], [3, j * 0.3]], 0.85); }
    });
    // 노선 앞쪽(s<0) 물가의 덤불
    span(a, b, ROAD.from, 1.5, (x, y) => { const n = Math.max(1, Math.round((y - x) / (st * 1.2))), ring = (u: number) => [[1.9, 0], [1.8, 0.5], [2.2, 0.95], [2.9, 1.12], [3.6, 1], [4.2, 0.6], [4.3, 0]].map(([l, h]) => G(u, l + (r() - 0.5) * 0.2, h * (0.85 + 0.25 * Math.sin(u * 0.9)) + (r() - 0.5) * 0.16)); let A = ring(x); for (let i = 1; i <= n; i++) { const e = x + ((y - x) * i) / n, B = ring(e); for (let j = 1; j < 7; j++) m.quad([A[j - 1], A[j], B[j], B[j - 1]], 'leaf', j % 2 ? '#a3b061' : '#8fa352', [(G(e, 1)[0] - G(e, 0)[0]) * (j - 3.5), 1, (G(e, 1)[2] - G(e, 0)[2]) * (j - 3.5)], [[j * 0.6, e / 0.6], [(j + 1) * 0.6, e / 0.6], [(j + 1) * 0.6, e / 0.6 + 0.8], [j * 0.6, e / 0.6 + 0.8]]); A = B; } });
    // 가로등: 은빛 기둥에 양팔
    for (const s of LAMPS) if (here(s)) { const l = -18.3 + midShift(s), y0 = inBed(s) ? 0.18 : 0; bar(m, R(s, l, y0), R(s, l, 9.9), 0.2 * thin, 0.2 * thin, 'steel', POLE, N, 0.12 * thin); if (lod < 2) bar(m, R(s, l, y0), R(s, l, 0.7), 0.28, 0.28, 'steel', '#b9bdbf', N); for (const d of [-1, 1]) { bar(m, R(s, l, 9.75), R(s, l + d * 1.3, 10.12), 0.08 * thin, 0.08 * thin, 'steel', POLE, lod ? 4 : 6); bar(m, R(s, l + d * 1.3, 10.12), R(s, l + d * 2.1, 10.22), 0.07 * thin, 0.07 * thin, 'steel', POLE, lod ? 4 : 6); bar(m, R(s, l + d * 2.0, 10.2), R(s, l + d * 2.85, 10.24), 0.32, 0.13, 'steel', '#8d9499'); } }
    // 신호등: 기둥 [거리, 옆 거리], 팔 끝, 등의 옆 거리, 보는 쪽(-1 은 남쪽으로 가는 차가 본다)
    const lights = (s: number, l: number, d: number, on: number) => { const y = 6.15, w = 0.86; block(m, s - 0.12, s + 0.12, l - w, l + w, y - 0.24, y + 0.24, 'steel', DARK); if (lod < 2) for (let i = 0; i < 4; i++) { const c = l + (i - 1.5) * 0.42 * -d, f = s + d * 0.13, q = R(f, c, y), e = G(f + d, 0), o = G(f, 0), n: P3 = [e[0] - o[0], 0, e[2] - o[2]], S = lod ? 6 : 10, t = (k: number) => R(f, c + Math.cos(k) * 0.165, y + Math.sin(k) * 0.165); for (let k = 0; k < S; k++) m.quad([q, t((k / S) * 6.2832), t(((k + 1) / S) * 6.2832), t(((k + 1) / S) * 6.2832)], 'steel', i === on ? '#58f0c0' : '#4a4f4c', n); if (!lod) bar(m, R(f, c - 0.18, y + 0.2), R(f, c + 0.18, y + 0.2), 0.02, 0.02, 'steel', DARK); } };
    for (const [s, l, end, heads, d] of [[1192.5, -2.75, -15.2, [-9.3, -14.3], -1], [1223.6, -2.75, -14.4, [-9.2, -13.4], -1], [1220.8, -2.9, -12.4, [-11.6], 1], [342, -2.75, -13.6, [-9, -12.8], -1], [313.4, -2.75, -23, [-21.5, -18.6], 1], [1184, -34.4, -24, [-28, -24.8], 1], [306, -34.6, -25.4, [-26.4], 1], [1241, -34.4, -25, [-29, -25.8], 1]] as [number, number, number, number[], number][]) if (here(s)) {
      const d0 = Math.sign(end - l); bar(m, R(s, l, 0.1), R(s, l, 8.4), 0.32, 0.32, 'steel', '#aeb4b8', N, 0.24); bar(m, R(s, l, 6.5), R(s, end, 6.32), 0.17, 0.17, 'steel', '#aeb4b8', lod ? 4 : 6, 0.11); if (lod < 2) bar(m, R(s, l, 7.9), R(s, l + d0 * 5.5, 6.45), 0.04, 0.04, 'steel', '#8f969a'); for (const h of heads) { lights(s + d * 0.16, h, d, d < 0 ? 3 : 0); }
    }
    // 표지 기둥
    for (const [s, , w, h] of SIGNS) if (here(s)) { const l = s > ROAD.join - 20 ? -2.6 : -2.7; bar(m, R(s, l, 0.1), R(s, l, 7.6), 0.3, 0.3, 'steel', '#b4babd', N, 0.24); for (const y of [7.1 - h * 0.25, 7.1 - h * 0.75]) bar(m, R(s, l, y), R(s, l - 1.4 - w, y), 0.12, 0.12, 'steel', '#b4babd'); }
    // 왼쪽 전봇대와 줄(1226~1228번)
    const poles = Array.from({ length: 37 }, (_, i) => -110 + i * 35).filter((s) => !mouth(s)); poles.forEach((s, i) => {
      if (!here(s)) return; bar(m, R(s, -35.9, 0), R(s, -35.9, 13), 0.34, 0.34, 'concrete', '#a9a79f', N, 0.2); for (const [y, w] of [[12.4, 1.1], [11.5, 1.1], [9.4, 0.6]]) bar(m, R(s, -35.9 - w, y), R(s, -35.9 + w, y), 0.09, 0.09, 'steel', '#7c8184'); const e = poles[i + 1]; if (e === undefined) return;
      const K = lod === 0 ? 6 : lod === 1 ? 3 : 2; for (const [o, y] of lod === 2 ? [[0, 12.4], [0, 11.5]] : [[-1, 12.5], [0, 12.5], [1, 12.5], [-0.8, 11.6], [0.8, 11.6], [0.1, 9.5], [0.3, 9.1]]) { let p = R(s, -35.9 + o, y); for (let k = 1; k <= K; k++) { const t = k / K, u = s + (e - s) * t, q = R(u, -35.9 + o, y - 1.1 * 4 * t * (1 - t)); bar(m, p, q, 0.035 * (1 + lod * 0.6), 0.035 * (1 + lod * 0.6), 'steel', '#30353a', 3); p = q; } }
    });
    // 아파트 앞 울타리: 붉은 벽돌 밑단에 갈색 가로 널
    span(a, b, 1244, 1930, (x, y) => { sweep(m, 'brick', '#7c4b3e', x, y, [[-43.1, -0.8], [-43.1, 0.7], [-42.9, 0.7], [-42.9, -0.8]]); if (lod === 2) sweep(m, 'steel', '#4f3830', x, y, [[-43.05, 0.7], [-43.05, 2.3], [-42.95, 2.3], [-42.95, 0.7]]); else { for (let h = 0.85; h < 2.3; h += lod ? 0.45 : 0.22) sweep(m, 'steel', '#4f3830', x, y, [[-43.06, h], [-43.06, h + (lod ? 0.3 : 0.14)], [-42.94, h + (lod ? 0.3 : 0.14)], [-42.94, h]]); for (let s = Math.ceil(x / 2.4) * 2.4; s < y; s += 2.4) block(m, s - 0.05, s + 0.05, -43.08, -42.92, 0.6, 2.4, 'steel', '#4f3830'); } });
    // 물가의 흰 담. 1690m 부터는 허리 높이
    for (const [p, q, h] of [[0, 1690, 0.42], [1690, 1930, 0.95], [1988, 2012, 0.95]]) span(a, b, p, q, (x, y) => sweep(m, 'concrete', '#dcdad2', x, y, [[WALL - 0.16, 0.1], [WALL - 0.14, h + 0.16], [WALL + 0.14, h + 0.16], [WALL + 0.16, -1.2]], x === p || y === q));
    // 충격 흡수대
    if (here(1300)) { block(m, 1299.2, 1303, -18.9, -17.7, 0.25, 1.05, 'steel', '#c8ccce'); block(m, 1298.7, 1299.2, -18.95, -17.65, 0.1, 1.15, 'steel', DARK); for (let i = 0; i < 4; i++) m.quad([R(1298.66, -18.9 + i * 0.32, 0.15), R(1298.66, -18.74 + i * 0.32, 0.15), R(1298.66, -18.58 + i * 0.32, 1.1), R(1298.66, -18.74 + i * 0.32, 1.1)], 'steel', '#e8b62c', [G(0, 0)[0] - G(1, 0)[0], 0, G(0, 0)[2] - G(1, 0)[2]]); }
    if (here(1240)) lookout(m, lod); if (here(1932)) footbridge(m, lod); if (here(1418)) pavilion(m, lod);
    // 나무를 받친 버팀목(엄궁 쪽 가운데 화단)
    if (lod === 0) for (const [p, q] of [[8, 104], [113, 212], [219, 310], [345, 420], [430, 525], [534, 616]]) for (let s = p; s < q; s += 5.8) if (here(s)) for (let k = 0; k < 3; k++) { const t = k * 2.094 + r(); bar(m, R(s + Math.cos(t) * 0.85, -18.3 + Math.sin(t) * 0.75, 0.2), R(s + Math.cos(t) * 0.08, -18.3 + Math.sin(t) * 0.08, 1.75), 0.05, 0.05, 'steel', '#8a6f52', 3); }
  };
  /** 1230~1256m 물가로 둥글게 내민 전망 자리와 육각 정자 둘 */
  function lookout(m: Shell, lod: number) {
    const edge: [number, number][] = [[1231, 6.6], [1231.5, 9.6], [1235, 11], [1236.5, 14], [1240, 16.4], [1243.6, 17], [1247.5, 16.2], [1250.5, 13.6], [1252, 11], [1255.4, 9.6], [1256, 6.6]], y = 0.24;
    for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]]; m.quad([R(1243.6, 6.6, y), R(a[0], a[1], y), R(b[0], b[1], y), R(b[0], b[1], y)], 'paver', '#c9ab86', UP); m.quad([R(a[0], a[1], y), R(b[0], b[1], y), R(b[0], b[1], -3), R(a[0], a[1], -3)], 'concrete', CONC, sub(R(a[0], a[1]), R(1243.6, 8))); const n = lod ? 2 : 4; for (const h of [0.5, 0.8, 1.15]) bar(m, R(a[0], a[1], y + h), R(b[0], b[1], y + h), 0.06, 0.06, 'steel', '#dfe3e4', lod ? 3 : 6); for (let k = 0; k < n; k++) { const t = k / n; bar(m, R(lerp(a[0], b[0], t), lerp(a[1], b[1], t), y), R(lerp(a[0], b[0], t), lerp(a[1], b[1], t), y + 1.15), 0.07, 0.07, 'steel', '#dfe3e4', 4); } }
    for (const [s, l] of [[1238.6, 11.9], [1246.9, 11.9]]) hut(m, s, l, y, 2.7, 6, '#3f4a57', '#6d5a48');
  }
  const sub = (a: P3, b: P3): P3 => [a[0] - b[0], 0, a[2] - b[2]];
  function hut(m: Shell, s: number, l: number, y: number, r: number, n: number, roof: string, post: string) {
    const p = (k: number, q: number) => [s + Math.cos((k / n) * 6.2832) * q, l + Math.sin((k / n) * 6.2832) * q] as const; for (let k = 0; k < n; k++) { const [a, b] = p(k, r), [c, d] = p(k + 1, r), [e, f] = p(k, r * 0.78), t = R(s, l, y + 3.9); m.quad([R(a, b, y + 2.65), R(c, d, y + 2.65), t, t], 'giwa', roof, [R(a, b)[0] - R(s, l)[0], 2, R(a, b)[2] - R(s, l)[2]]); m.quad([R(a, b, y + 2.65), R(c, d, y + 2.65), R(s, l, y + 2.7), R(s, l, y + 2.7)], 'clad', post, [0, -1, 0]); bar(m, R(e, f, y), R(e, f, y + 2.75), 0.16, 0.16, 'clad', post); }
  }
  const pavilion = (m: Shell, _lod: number) => hut(m, 1422, 3.1, 0.16, 1.5, 4, '#59606a', '#6d5a48');
  /** 1969m 보행 육교: 옅은 하늘색 강철에 붉은 띠. 다리 밑 5m 와 난간 높이는 어림 */
  function footbridge(m: Shell, lod: number) {
    const S = 1969, W = 1.5, D = 5.35, C = '#c3d7de', P = '#e6ecee', L0 = -37.6, L1 = 9; block(m, S - W - 0.1, S + W + 0.1, L0, L1, D - 0.5, D, 'steel', C, '#a9625a');
    for (const e of [-1, 1]) {
      const s = S + e * W; for (const [h, w, t] of [[2.5, 0.2, C], [1.15, 0.1, P], [0.12, 0.14, C]] as [number, number, string][]) bar(m, R(s, L0, D + h), R(s, L1, D + h), w, w, 'steel', t); block(m, s - 0.07, s + 0.07, L0, L1, D + 2.12, D + 2.38, 'steel', '#a8483c');
      const n = 20, q = (L1 - L0) / n; for (let i = 0; i <= n; i++) bar(m, R(s, L0 + q * i, D), R(s, L0 + q * i, D + 2.5), i % 2 ? 0.07 : 0.14, i % 2 ? 0.07 : 0.14, 'steel', C);
      if (lod < 2) for (let i = 0; i < n / 2; i++) { const a = L0 + q * 2 * i, K = lod ? 4 : 8; let p = R(s, a, D + 0.2); for (let k = 1; k <= K; k++) { const t = k / K, u = R(s, a + q * 2 * t, D + 0.2 + 0.85 * Math.sin(Math.PI * t)); bar(m, p, u, 0.07, 0.07, 'steel', P); p = u; } } if (!lod) for (let i = 0; i < 230; i++) { const l = L0 + ((L1 - L0) * (i + 0.5)) / 230; bar(m, R(s, l, D + 0.12), R(s, l, D + 1.15), 0.025, 0.025, 'steel', P, 3); }
    }
    for (const l of [-18.3, -36.4, 3.9]) { bar(m, R(S, l, 0), R(S, l, D - 0.5), 0.9, 0.9, 'steel', C, lod ? 6 : 12); block(m, S - 1.4, S + 1.4, l - 0.45, l + 0.45, D - 0.9, D - 0.45, 'steel', C); }
    // 양 끝의 비탈길(북쪽)과 계단(남쪽)
    for (const l of [3.9, -36.4]) for (const [a, b, stair] of [[1933, S - W, 0], [1985.5, S + W, 1]]) {
      const n = lod === 2 ? 4 : 12, w = 1.05, y = (t: number) => D * t; for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, p = lerp(a, b, t), q = lerp(a, b, u); m.quad([R(p, l - w, y(t)), R(p, l + w, y(t)), R(q, l + w, y(u)), R(q, l - w, y(u))], 'paver', '#b9b5ad', UP); m.quad([R(p, l - w, y(t) - 0.35), R(p, l + w, y(t) - 0.35), R(q, l + w, y(u) - 0.35), R(q, l - w, y(u) - 0.35)], 'steel', C, [0, -1, 0]);
        for (const e of [-1, 1]) { const o = l + e * w, f = R(p, o), c = R(p, l); m.quad([R(p, o, y(t) - 0.35), R(q, o, y(u) - 0.35), R(q, o, y(u) + 0.1), R(p, o, y(t) + 0.1)], 'steel', C, sub(f, c)); m.quad([R(p, o, y(t) - 0.35), R(q, o, y(u) - 0.35), R(q, o, y(u) + 0.1), R(p, o, y(t) + 0.1)], 'steel', C, sub(c, f)); for (const h of [0.45, 0.8, 1.15]) bar(m, R(p, o, y(t) + h), R(q, o, y(u) + h), 0.06, 0.06, 'steel', P, lod ? 3 : 4); if (lod < 2) for (let k = 0; k < 3; k++) { const v = k / 3; bar(m, R(lerp(p, q, v), o, y(lerp(t, u, v))), R(lerp(p, q, v), o, y(lerp(t, u, v)) + 1.15), 0.05, 0.05, 'steel', P, 3); } } }
      for (const t of [0.45, 0.8]) bar(m, R(lerp(a, b, t), l, 0), R(lerp(a, b, t), l, y(t) - 0.3), 0.4, 0.4, 'steel', C, lod ? 5 : 8); void stair;
    }
  }

  const CH = 128, far = low ? 0.6 : 1;
  for (let a = ROAD.from; a < ROAD.to; a += CH) {
    const b = Math.min(ROAD.to + 0.01, a + CH), f = new Shell(kit.gain); floor(f, a, Math.min(b, ROAD.to)); rocks(f, a, Math.min(b, ROAD.to)); const fm = new THREE.Mesh(f.geo(), kit.mat); fm.receiveShadow = true; fm.userData.floor = true; fm.matrixAutoUpdate = false; group.add(fm);
    const lod = new THREE.LOD(), c = G((a + b) / 2, -16); lod.position.set(...c);
    for (const k of [0, 1, 2]) { const m = new Shell(kit.gain); props(m, a, b, k); if (!m.i.length) continue; const g = m.geo().translate(-c[0], -c[1], -c[2]); g.computeBoundingSphere(); const q = new THREE.Mesh(g, kit.mat); q.castShadow = k < 2; q.receiveShadow = true; q.renderOrder = 4; q.layers.enable(1); lod.addLevel(q, [0, CH / 2 + 60 * far, CH / 2 + 260 * far][k], 0.04); } group.add(lod);
  }
  // 표지판 그림
  { const p: number[] = [], u: number[] = [], add = (s: number, l0: number, l1: number, y0: number, y1: number, cell: number) => { const x = (cell % 4) / 4, y = 1 - Math.floor(cell / 4) / 2, q = [R(s, l0, y1), R(s, l0, y0), R(s, l1, y0), R(s, l1, y1)], v = [[x + 0.25, y], [x + 0.25, y - 0.5], [x, y - 0.5], [x, y]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); u.push(...v[i]); } };
    for (const [s, cell, w, h] of SIGNS) add(s - 0.14, -4 , -4 - w, 7.1 - h, 7.1, cell); add(1192.3, -11.95, -13.15, 5.3, 7.2, CELL);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.55, side: THREE.DoubleSide })); m.renderOrder = 3; m.layers.enable(1); group.add(m); }
  group.add(...flats(field), ...lows(G, kit)); return group;
}

/** 길에서 보이는 고층 아파트. 윤곽과 층수는 OSM, 벽 나눔과 옥상은 2025-10~11 참고 자료에서 보았다. 한 층 2.8m 는 어림 */
function flats(field: TerrainField) {
  const { route } = field, sets = ['slab', 'slabEnd', 'tower', 'towerEnd', 'plain'].map(() => ({ p: [] as number[], u: [] as number[], c: [] as number[] }));
  const tri = (k: number, a: P3, b: P3, c: P3, uv: number[][], t: number) => { const q = sets[k]; q.p.push(...a, ...b, ...c); q.u.push(...uv.flat()); for (let i = 0; i < 3; i++) q.c.push(t * 0.76, t * 0.83, t * 0.93); };
  const quad = (k: number, q: P3[], uv: number[][], t = 1) => { tri(k, q[0], q[1], q[2], [uv[0], uv[1], uv[2]], t); tri(k, q[0], q[2], q[3], [uv[0], uv[2], uv[3]], t); }, O = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const b of field.data.vector.buildings) {
    const kind = tower(b, route); if (!kind || b.k !== 'model') continue; let q: [number, number][] = []; for (let i = 0; i < b.p.length; i += 2) q.push([b.p[i], b.p[i + 1]]); if (q.length > 1 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 0.01) q.pop();
    if (THREE.ShapeUtils.area(q.map((v) => new THREE.Vector2(...v))) > 0) q = q.reverse(); // 바깥에서 보아 왼쪽에서 오른쪽으로
    const cx = q.reduce((s, v) => s + v[0], 0) / q.length, cz = q.reduce((s, v) => s + v[1], 0) / q.length, near = route.nearest(cx, cz, 300)!, tr = route.at(near.s), side = [-tr.tz, tr.tx], ys = q.map((v) => field.height(...v)), base = Math.min(...ys) - 0.6, foot = Math.max(...ys), H = b.l * 2.8 + (kind === 'slab' ? 1.4 : 2.2), top = foot + H, S = kind === 'slab' ? 0 : 2;
    let L = 0, ax: [number, number] = [1, 0]; q.forEach((v, i) => { const w = q[(i + 1) % q.length], l = Math.hypot(w[0] - v[0], w[1] - v[1]); if (l > L) { L = l; ax = [(w[0] - v[0]) / l, (w[1] - v[1]) / l]; } });
    q.forEach((v, i) => { const w = q[(i + 1) % q.length], l = Math.hypot(w[0] - v[0], w[1] - v[1]); if (l < 0.3) return; const nx = -(w[1] - v[1]) / l, nz = (w[0] - v[0]) / l, face = -(nx * side[0] + nz * side[1]), end = kind === 'slab' ? l < 20 && L > 25 : Math.abs(face) > 0.8 && l < 20, n = Math.max(1, Math.round(l / (kind === 'slab' ? 20 : 12))), m = (y: number) => (y - top) / 5.6; const Q: P3[] = [[v[0], base, v[1]], [w[0], base, w[1]], [w[0], top, w[1]], [v[0], top, v[1]]]; quad(S + (end ? 1 : 0), Q, end ? [[0, -0.02], [1, -0.02], [1, 1], [0, 1]] : [[0, m(base)], [n, m(base)], [n, 0], [0, 0]]); });
    const cap = q.map((v) => new THREE.Vector2(...v)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(cap, [])) for (const t of [[i, j, k], [i, k, j]]) tri(4, ...(t.map((e) => [q[e][0], top - 0.5, q[e][1]]) as [P3, P3, P3]), [[0, 0], [0, 0], [0, 0]], 0.62);
    // 옥상: 판상형은 계단실마다 동쪽이 높고 길 쪽으로 기운 덩어리, 탑상형은 짙은 기계실
    const pr = [-ax[1], ax[0]], w0 = Math.min(...q.map((v) => (v[0] - cx) * pr[0] + (v[1] - cz) * pr[1])), w1 = Math.max(...q.map((v) => (v[0] - cx) * pr[0] + (v[1] - cz) * pr[1])), a0 = Math.min(...q.map((v) => (v[0] - cx) * ax[0] + (v[1] - cz) * ax[1])), a1 = Math.max(...q.map((v) => (v[0] - cx) * ax[0] + (v[1] - cz) * ax[1])), W = (a: number, d: number, y: number): P3 => [cx + ax[0] * a + pr[0] * d, y, cz + ax[1] * a + pr[1] * d];
    const prism = (P: [number, number][], d0: number, d1: number, t: number) => { const c = P.reduce((s, v) => [s[0] + v[0] / P.length, s[1] + v[1] / P.length], [0, 0]); P.forEach((v, i) => { const w = P[(i + 1) % P.length], Q = [W(v[0], d0, v[1]), W(w[0], d0, w[1]), W(w[0], d1, w[1]), W(v[0], d1, v[1])]; quad(4, out(Q, W(c[0], (d0 + d1) / 2, c[1])), O, t * (w[1] > top + 1 && v[1] > top + 1 ? 1.04 : 0.95)); }); for (const d of [d0, d1]) for (let i = 1; i < P.length - 1; i++) { const Q = [W(...([P[0][0], d, P[0][1]] as P3)), W(P[i][0], d, P[i][1]), W(P[i + 1][0], d, P[i + 1][1])]; quad(4, out([Q[0], Q[1], Q[2], Q[2]], W(c[0], (d0 + d1) / 2, c[1])), O, t * 0.97); } };
    if (kind === 'slab') { const n = Math.max(1, Math.round((a1 - a0) / 20)), k = ax[0] * side[0] + ax[1] * side[1] > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const m = a0 + ((a1 - a0) * (i + 0.5)) / n, h = (x: number) => m + k * x; prism([[h(-7.4), top + 5.2], [h(-3.6), top + 5.4], [h(7.6), top + 0.5], [h(7.6), top - 0.6], [h(-6.2), top - 0.6], [h(-6.2), top + 3.4], [h(-7.4), top + 3.4]], w0 - 0.02, w0 + (w1 - w0) * 0.8, 0.95); } }
    else for (const [a, d, h] of [[a0 + 5, (w0 + w1) / 2, 6.5], [a1 - 6, (w0 + w1) / 2, 5]]) if (a1 - a0 > 20 || a < cx) prism([[a - 4, top - 0.6], [a + 4, top - 0.6], [a + 4, top + h * 0.7], [a - 1, top + h], [a - 4, top + h]], d - 4, d + 4, 0.2);
  }
  const maps = [slabWall(), slabEnd(), towerWall(), towerEnd(), null];
  return sets.flatMap((q, k) => { if (!q.p.length) return []; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: maps[k], vertexColors: true, roughness: 0.85, side: k === 4 ? THREE.DoubleSide : THREE.FrontSide })); m.castShadow = m.receiveShadow = true; m.renderOrder = 3; m.layers.enable(1); return [m]; });
}
/** 상가 벽: 2층(6.8m)마다, 가로 9.6m. 창이 낱낱인 벽과 청록 띠창 */
const shopWall = () => canvasTexture(512, 364, (g) => { const r = rng(47); g.fillStyle = '#f4f4f3'; g.fillRect(0, 0, 512, 364); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = i * 171 + 30, y = j * 182 + 52, w = 108, h = 82, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#93a9b4'); q.addColorStop(1, '#4d5f6a'); g.fillStyle = '#b9bfc2'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = '#d4d9db'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + 24, w, 3); if (r() < 0.5) { g.fillStyle = 'rgba(232,232,226,.5)'; g.fillRect(x, y, w / 2, h); } } g.fillStyle = 'rgba(60,70,80,.14)'; for (const y of [176, 358]) g.fillRect(0, y, 512, 4); }, true);
const ribbonWall = () => canvasTexture(512, 364, (g) => { g.fillStyle = '#f2f4f4'; g.fillRect(0, 0, 512, 364); for (let j = 0; j < 2; j++) { const y = j * 182 + 46, q = g.createLinearGradient(0, y, 0, y + 98); q.addColorStop(0, '#a5d0d4'); q.addColorStop(1, '#4f8d98'); g.fillStyle = q; g.fillRect(0, y, 512, 98); g.fillStyle = '#cfd8da'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, y, 4, 98); g.fillRect(0, y + 34, 512, 3); } }, true);
/** 왼쪽 길가의 창고와 상가. 작은 덩어리라 거리에 따라 줄이지 않는다(모두 1천 삼각형 안팎) */
function lows(G: (s: number, l: number, dy?: number) => P3, kit: BuildingKit) {
  const m = new Shell(kit.gain), sets = [0, 1].map(() => ({ p: [] as number[], u: [] as number[], c: [] as number[] }));
  for (const [a, b, l0, l1, h, look, wall, roof] of LOWS) {
    const P = (s: number, l: number, y: number) => G(s, l, y - 0.2), C = [[a, l0], [a, l1], [b, l1], [b, l0]] as const, mid = P((a + b) / 2, (l0 + l1) / 2, 0), away = (x: P3): P3 => [x[0] - mid[0], 0, x[2] - mid[2]], tone = new THREE.Color(wall);
    if (look === 'canopy') { for (let i = 0; i < 4; i++) { const [p, q] = [C[i], C[(i + 1) % 4]]; m.quad([P(p[0], p[1], h - 0.8), P(q[0], q[1], h - 0.8), P(q[0], q[1], h), P(p[0], p[1], h)], 'steel', wall, away(P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0))); } for (const [y, t, n] of [[h, roof, 1], [h - 0.8, '#d5d7d6', -1]] as const) m.quad(C.map(([s, l]) => P(s, l, y)), 'clad', t, [0, n, 0]); const n = Math.max(2, Math.round((b - a) / 9)); for (let i = 0; i < n; i++) for (const l of [l0 + 1.6, l1 - 1.6]) { const s = a + 1.6 + ((b - a - 3.2) * i) / (n - 1), w = 0.18, R4 = [[s - w, l - w], [s - w, l + w], [s + w, l + w], [s + w, l - w]] as const; R4.forEach((v, k) => { const e = R4[(k + 1) % 4], c = P(s, l, 0), o = P((v[0] + e[0]) / 2, (v[1] + e[1]) / 2, 0); m.quad([P(v[0], v[1], -0.5), P(e[0], e[1], -0.5), P(e[0], e[1], h - 0.8), P(v[0], v[1], h - 0.8)], 'steel', '#d9dcdc', [o[0] - c[0], 0, o[2] - c[2]]); }); } continue; }
    const flat = look === 'shop' || look === 'ribbon', eave = look === 'shed' ? h * 0.8 : h;
    for (let i = 0; i < 4; i++) {
      const [p, q] = [C[i], C[(i + 1) % 4]], L = Math.hypot(p[0] - q[0], p[1] - q[1]), Q = [P(p[0], p[1], -1.5), P(q[0], q[1], -1.5), P(q[0], q[1], eave), P(p[0], p[1], eave)];
      if (!flat) { m.quad(Q, look === 'brick' ? 'brick' : 'clad', wall, away(P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0))); if (look === 'brick') m.quad([P(lerp(p[0], q[0], 0.1), lerp(p[1], q[1], 0.1) + (i === 1 ? 0.05 : 0), 0.6), P(lerp(p[0], q[0], 0.9), lerp(p[1], q[1], 0.9) + (i === 1 ? 0.05 : 0), 0.6), P(lerp(p[0], q[0], 0.9), lerp(p[1], q[1], 0.9) + (i === 1 ? 0.05 : 0), 3), P(lerp(p[0], q[0], 0.1), lerp(p[1], q[1], 0.1) + (i === 1 ? 0.05 : 0), 3)], 'steel', '#39444c', away(P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0))); }
      else { const k = sets[look === 'shop' ? 0 : 1], n = Math.max(1, Math.round(L / 3.2)) / 3, v = (y: number) => (y - h) / 6.8, o = out(Q, mid), uv = o === Q ? [[0, v(-1.5)], [n, v(-1.5)], [n, 0], [0, 0]] : [[0, 0], [n, 0], [n, v(-1.5)], [0, v(-1.5)]]; for (const e of [0, 1, 2, 0, 2, 3]) { k.p.push(...o[e]); k.u.push(...uv[e]); k.c.push(tone.r, tone.g, tone.b); } }
    }
    if (look === 'shed') { const n = Math.max(1, Math.round((b - a) / 20)); for (let i = 0; i < n; i++) { const s0 = a + ((b - a) * i) / n, s1 = a + ((b - a) * (i + 1)) / n, c = (s0 + s1) / 2; m.quad([P(s0, l0, eave), P(s0, l1 + 0.3, eave), P(c, l1 + 0.3, h), P(c, l0, h)], 'clad', roof, [0, 1, 0]); m.quad([P(s1, l0, eave), P(s1, l1 + 0.3, eave), P(c, l1 + 0.3, h), P(c, l0, h)], 'clad', roof, [0, 1, 0]); m.quad([P(s0, l1, eave - 0.02), P(s1, l1, eave - 0.02), P(c, l1, h), P(c, l1, h)], 'clad', wall, away(P(c, l1, 0))); } }
    else { m.quad(C.map(([s, l]) => P(s, l, h - 0.6)), 'concrete', roof, [0, 1, 0]); if (flat) { const s0 = a + (b - a) * 0.3, s1 = s0 + Math.min(6, (b - a) * 0.4), e0 = l0 + (l1 - l0) * 0.35, e1 = e0 + 5, q = [[s0, e0], [s0, e1], [s1, e1], [s1, e0]] as const, c = P((s0 + s1) / 2, (e0 + e1) / 2, 0); q.forEach((v, k) => { const w = q[(k + 1) % 4], o = P((v[0] + w[0]) / 2, (v[1] + w[1]) / 2, 0); m.quad([P(v[0], v[1], h - 0.6), P(w[0], w[1], h - 0.6), P(w[0], w[1], h + 2.6), P(v[0], v[1], h + 2.6)], 'paint', wall, [o[0] - c[0], 0, o[2] - c[2]]); }); m.quad(q.map(([s, l]) => P(s, l, h + 2.6)), 'concrete', roof, [0, 1, 0]); } }
  }
  const one = new THREE.Mesh(m.geo(), kit.mat), list: THREE.Mesh[] = [one];
  sets.forEach((q, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.computeVertexNormals(); list.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: k ? ribbonWall() : shopWall(), vertexColors: true, roughness: 0.8 }))); });
  for (const o of list) { o.castShadow = o.receiveShadow = true; o.renderOrder = 4; o.layers.enable(1); } return list;
}
/** 가운데에서 바깥을 보게 감는 차례를 맞춘다 */
function out(q: P3[], c: P3): P3[] { const a = q[0], b = q[1], d = q[2], n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]; return n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]) < 0 ? [q[3], q[2], q[1], q[0]] : q; }
