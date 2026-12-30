import * as THREE from 'three';
import { rng } from '../core/math';
import type { PropKind, WaysideDef } from '../sections/types';
import type { PropTools } from './canal';
import { box, cyl, merge, T } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

const UP = new THREE.Vector3(0, 1, 0);
type Prop = Extract<WaysideDef, { kind: 'prop' }>;
/** 아라 자전거길 서쪽 절반(정서진~아라폭포)에만 있는 시설과 바닥. 자리와 크기는 참고 자료(22~27번)의 화소를 재어 구한 어림값이다 */
export type WestKind = 'rubble-wall' | 'seats' | 'sky-deck' | 'long-bench' | 'stone-bench' | 'road-mark' | 'watch-tower' | 'low-board' | 'kerb-wall' | 'rail-walk' | 'sign-back' | 'floor-paint' | 'terrace' | 'quay-wall' | 'over-deck' | 'solar-shelter' | 'shade-sail' | 'play-ship' | 'roof';
export type WestPave = 'moss' | 'redtile' | 'sand' | 'ash' | 'ivory' | 'cream' | 'tawny' | 'mauve' | 'slate' | 'rosy' | /** 매끈하게 다진 연갈색 흙 포장(지점 30) */ 'loess' | 'rubber' | 'play' | 'teal' | 'aqua' | 'plain' | /** 놀이터의 굵은 모래 */ 'grit';
export const WEST_BARE: Record<WestPave, number> = { moss: 1, redtile: 1, sand: 1, ash: 1, ivory: 1, cream: 1, tawny: 1, mauve: 1, slate: 1, rosy: 1, loess: 1, rubber: 1, play: 1, teal: 1, aqua: 1, plain: 1, grit: 1 };
/** 잔 알갱이를 굳힌 고무 바닥과 파란 물놀이 타일의 바탕색 */
const PLAIN: Partial<Record<WestPave, [number, number, number]>> = { rubber: [199, 42, 40], play: [38, 22, 48], teal: [164, 30, 44], aqua: [201, 32, 66], plain: [75, 3, 50], grit: [40, 30, 60] };

/** moss 회록색 벽돌 보도, redtile 그 사이의 바랜 붉은 칸, sand 누런 회색 작은 네모 블록(지점 27, 한 장 약 0.25m) */
/** 시천나루 앞뒤 광장의 잔 블록(지점 13, 15, 28). [색상, 채도, 밝기, 밝기 흔들림, 한 장의 가로 칸 수, 세로 칸 수(3.44m 안)]
 *  ash 회색 길쭉한 블록, ivory 그 옆의 밝은 보도, cream 분홍 기운이 도는 밝은 블록, tawny 누런 회색 네모 블록, mauve 바랜 분홍 블록 */
const SMALL: Partial<Record<WestPave, [number, number, number, number, number, number]>> = { ash: [70, 4, 46, 3, 30, 15], ivory: [58, 7, 59, 3, 30, 15], cream: [56, 6, 53, 4, 26, 13], tawny: [43, 13, 52, 3, 12, 12], mauve: [14, 9, 54, 4, 24, 16], slate: [225, 3, 49, 3, 11, 11], rosy: [27, 44, 66, 4, 11, 11] };
const texture = (kind: WestPave) => canvasTexture(512, 512, (g) => {
  const r = rng(kind.length * 31 + 7), small = SMALL[kind], plain = PLAIN[kind];
  if (plain) {
    const [h, c, l] = plain; g.fillStyle = `hsl(${h} ${c}% ${l}%)`; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6000; i++) { g.fillStyle = `hsl(${h + r() * 8 - 4} ${c}% ${l + (r() - 0.5) * 9}%)`; g.fillRect(r() * 512, r() * 512, 2.4, 2.4); }
    if (kind === 'aqua') { g.fillStyle = `hsl(${h} ${c * 0.7}% ${l - 9}%)`; for (let i = 0; i < 8; i++) { g.fillRect(i * 64, 0, 1.6, 512); g.fillRect(0, i * 64, 512, 1.6); } }
    return;
  }
  if (small) {
    const [h, c, l, d, nx, ny] = small, w = 512 / nx, t = 512 / ny; g.fillStyle = `hsl(${h} ${c}% ${l - 11}%)`; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < nx; i++) for (let j = -1; j < ny; j++) { g.fillStyle = `hsl(${h + r() * 10 - 5} ${c * (0.7 + r() * 0.6)}% ${l + (r() - 0.5) * 2 * d}%)`; g.fillRect(i * w + 0.6, (j + (nx === ny ? 0 : (i % 2) / 2)) * t + 0.6, w - 1.2, t - 1.2); }
    return;
  }
  if (kind === 'loess') {
    g.fillStyle = '#a69079'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, q = 30 + r() * 70, v = r() < 0.5; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const o = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); o.addColorStop(0, v ? 'rgba(184,164,142,0.16)' : 'rgba(150,132,106,0.12)'); o.addColorStop(1, 'rgba(170,152,126,0)'); g.fillStyle = o; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
    for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(196,178,156,0.3)' : 'rgba(128,111,88,0.26)'; const q = 0.7 + r() * 1.1; g.fillRect(r() * 512, r() * 512, q, q); }
    return;
  }
  if (kind === 'sand') {
    const n = 14, k = 512 / n; g.fillStyle = '#6d675a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = 53 + r() * 8 - (r() < 0.14 ? 7 : 0); g.fillStyle = `hsl(${40 + r() * 10} ${8 + r() * 6}% ${l}%)`; g.fillRect(i * k + 1.1, j * k + 1.1, k - 2.2, k - 2.2); }
    return;
  }
  g.fillStyle = kind === 'moss' ? '#63685c' : '#6f4a40'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { const v = r(); g.fillStyle = kind === 'moss' ? `hsl(${70 + v * 22} ${7 + v * 4}% ${46 + r() * 7}%)` : `hsl(${8 + v * 8} ${26 + v * 6}% ${46 + r() * 7}%)`; g.fillRect(i * 32 + (j % 2) * 16 + 0.8, j * 16 + 0.8, 30.8, 14.8); }
}, true);
export const westPaving = (kind: WestPave, offset = true) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: texture(kind), ...(offset ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } : {}) }), 0.7);

export function westProps({ group, V, place, hang, floor }: PropTools): Record<WestKind & PropKind, (w: Prop, to: number) => void> {
  const mat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true }), 0.8);
  const show = (g: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(merge(g), mat); m.castShadow = m.receiveShadow = true; group.add(m); };
  const both = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 0.8), flat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const quads = () => { const pos: number[] = [], col: number[] = [], c = new THREE.Color(); return { pos, add(a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, tone: THREE.ColorRepresentation, k = 1) { c.set(tone).multiplyScalar(k); for (const p of [a, b, d, a, d, e]) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } }, mesh(m: THREE.Material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.floor = true; group.add(o); return o; } }; };
  const spots = (t: string) => t.trim().split(' ').map((q) => q.split(',').map(Number));
  /** 찻길 너머의 회색 방음벽: 콘크리트 받침 위에 세로 골이 진 판, 4m 마다 기둥. 끊기지 않게 꺾은선을 따라 잇는다. list: 시작점에서 잰 거리,옆 거리 … 높이는 지점 15 자료에서 어림 */
  const soundWall = (w: Prop, list: string, H = 3.86) => {
      const p = spots(list).map(([s, l]) => V(w.s + s, l, 0)), P: THREE.Vector3[] = [p[0]]; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.round(p[i].distanceTo(p[i - 1]) / 4)); for (let k = 1; k <= n; k++) P.push(p[i - 1].clone().lerp(p[i], k / n)); }
      const low = P.map((q) => q.y), Y = low.map((_, i) => { let a = 0, n = 0; for (let k = -3; k <= 3; k++) if (low[i + k] !== undefined) { a += low[i + k]; n++; } return a / n; }), out = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z); return new THREE.Vector3((b.z - a.z) / L, 0, -(b.x - a.x) / L); });
      let q = quads(), g: THREE.BufferGeometry[] = [];
      const done = () => { const m = q.mesh(both); m.castShadow = true; m.userData.floor = false; show(g); q = quads(); g = []; };
      const at = (i: number, t: number, o: number, y: number) => P[i].clone().lerp(P[i + 1], t).setY(Y[i] + (Y[i + 1] - Y[i]) * t + y).addScaledVector(out[i].clone().lerp(out[i + 1], t), o);
      for (let i = 0; i < P.length - 1; i++) {
        const F = (o: number, a: number, b: number, tone: string, k = 1) => q.add(at(i, 0, o, a), at(i, 1, o, a), at(i, 1, o, b), at(i, 0, o, b), tone, k), cap = (o: number, y: number, tone: string) => q.add(at(i, 0, -o, y), at(i, 1, -o, y), at(i, 1, o, y), at(i, 0, o, y), tone);
        F(0.17, -0.9, 0.85, '#b3b2a9'); F(-0.17, -0.9, 0.85, '#b3b2a9'); cap(0.17, 0.85, '#bdbcb3'); cap(0.08, H, '#a4abab');
        for (let k = 0; k < 12; k++) for (const e of [1, -1]) { const a = k / 12, m = a + 0.62 / 12, z = (k + 1) / 12; for (const [u, v, x, y, c] of [[a, m, 0.07, 0.07, 1], [m, (m + z) / 2, 0.07, 0.02, 0.8], [(m + z) / 2, z, 0.02, 0.07, 0.86]]) q.add(at(i, u, e * x, 0.85), at(i, v, e * y, 0.85), at(i, v, e * y, H), at(i, u, e * x, H), '#a3abab', c); }
        const m = (H + 0.84) / 2, c = at(i, 0, 0, m), b = at(i, 1, 0, m); g.push(box(0.2, H - 0.76, 0.14, '#8b9294', T(c.x, c.y, c.z, Math.atan2(b.x - c.x, b.z - c.z)))); if (i % 30 === 29) done();
      }
      if (g.length) done();
  };
  return {
    /** 바닥에 칠한 칸과 줄. text: 색:다각형/색:다각형 …, 다각형은 [시작점에서 잰 노선 거리, 옆 거리] */
    'floor-paint': (w) => {
      const q = quads(), at = (s: number, l: number) => V(s, l, 0).setY(floor(s, l) + 0.02); if (!w.text) return;
      for (const one of w.text.split('/')) { const [tone, list] = one.split(':'), p = spots(list), tri = THREE.ShapeUtils.triangulateShape(p.map(([s, l]) => new THREE.Vector2(s, l)), []); for (const [a, b, c] of tri) { const [x, y, z] = [a, c, b].map((i) => at(w.s + p[i][0], p[i][1])), up = (y.z - x.z) * (z.x - x.x) - (y.x - x.x) * (z.z - x.z) > 0; if (up) q.add(x, y, z, z, tone); else q.add(x, z, y, y, tone); } }
      q.mesh(flat);
    },
    /** 두 꺾은선 사이를 메우는 넓은 계단. text: 높이차|색|단의 시작 자리(0~1)|앞선;뒷선. 높이차가 음수면 내려간다 */
    terrace: (w) => {
      const [rise, tone, cuts, lines] = w.text!.split('|'), R = Number(rise), f = cuts.split(',').map(Number), n = f.length, [a, b] = lines.split(';').map(spots), q = quads(), M = a.length;
      const at = (i: number, k: number, y: number) => { const s = w.s + a[i][0] + (b[i][0] - a[i][0]) * k, l = a[i][1] + (b[i][1] - a[i][1]) * k; return V(s, l, 0).setY(floor(s, 0) + y); };
      for (let k = 0; k < n; k++) { const y0 = (R * k) / n, y1 = (R * (k + 1)) / n, u = f[k], v = f[k + 1] ?? 1; for (let i = 1; i < M; i++) { q.add(at(i - 1, u, y0), at(i, u, y0), at(i, u, y1), at(i - 1, u, y1), tone, 0.82); q.add(at(i - 1, u, y1 + 0.004), at(i, u, y1 + 0.004), at(i, v, y1 + 0.004), at(i - 1, v, y1 + 0.004), tone, 0.94 + ((i * 7 + k * 3) % 5) * 0.03); } for (const i of [0, M - 1]) q.add(at(i, u, y1), at(i, v, y1), at(i, v, Math.min(0, R) - 0.5), at(i, u, Math.min(0, R) - 0.5), tone, 0.8); }
      const m = q.mesh(both); m.castShadow = m.userData.stairs = true;
    },
    /** 광장 끝을 따라가는 콘크리트 턱과 벽. text: 폭,높이,색[,rail]|시작점에서 잰 거리,옆 거리,길에서 잰 윗면 높이 … rail 이면 밝은 회색 가로 난간을 얹는다. sound|거리,옆 거리 … 이면 찻길가의 방음벽(sound,높이|… 로 높이를 적는다) */
    'quay-wall': (w) => {
      if (w.text!.startsWith('sound')) { const [kind, line] = w.text!.split('|'), tall = kind.split(',')[1]; return soundWall(w, line, tall ? +tall : undefined); }
      const [look, list] = w.text!.split('|'), [wide, tall, tone, rail] = look.split(','), W = Number(wide), H = Number(tall), p = spots(list).map(([s, l, y]) => V(w.s + s, l, 0).setY(floor(w.s + s, 0) + y)), g: THREE.BufferGeometry[] = [];
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.05) continue; const ry = Math.atan2(b.x - a.x, b.z - a.z), rx = -Math.atan2(b.y - a.y, L), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2;
        g.push(box(W, H, L + 0.12, tone, T(mx, my - H / 2, mz, ry, rx))); if (H > 1) g.push(box(W + 0.12, 0.12, L + 0.12, '#c9c9c1', T(mx, my + 0.02, mz, ry, rx)));
        if (rail) { const n = Math.max(1, Math.round(L / 2)); for (let k = 0; k < n; k++) { const t = k / n; g.push(box(0.05, 1.05, 0.05, '#b9bdbd', T(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 0.52, a.z + (b.z - a.z) * t, ry))); } for (const y of [0.35, 0.7, 1.05]) g.push(box(0.045, 0.045, L + 0.04, '#c3c7c7', T(mx, my + y, mz, ry, rx))); }
      }
      if (g.length) show(g);
    },
    /** 물 위로 나간 전망 바닥. text: 색|바깥 윤곽;구멍|난간을 두지 않을 변의 번호(바깥, 0부터). 기둥과 두께는 어림 */
    'over-deck': (w) => {
      const [tone, rings, open] = w.text!.split('|'), R = rings.split(';').map(spots), skip = open.split(',').map(Number), q = quads(), top = floor(w.s, 0) + 0.01, at = (p: number[], y = 0) => V(w.s + p[0], p[1], 0).setY(top + y), g: THREE.BufferGeometry[] = [];
      const flatP = R.flat(), tri = THREE.ShapeUtils.triangulateShape(R[0].map(([s, l]) => new THREE.Vector2(s, l)), R.slice(1).map((h) => h.map(([s, l]) => new THREE.Vector2(s, l))));
      for (const [a, b, c] of tri) { const [x, y, z] = [a, b, c].map((i) => at(flatP[i])), up = (y.z - x.z) * (z.x - x.x) - (y.x - x.x) * (z.z - x.z) > 0; if (up) q.add(x, y, z, z, tone); else q.add(x, z, y, y, tone); }
      R.forEach((ring, k) => ring.forEach((p, i) => { const n = ring[(i + 1) % ring.length], a = at(p), b = at(n), L = a.distanceTo(b), ry = Math.atan2(b.x - a.x, b.z - a.z); if (k === 0 && skip.includes(i)) return; q.add(at(p), at(n), at(n, -0.45), at(p, -0.45), '#8d9292');
        const m = Math.max(1, Math.round(L / 1.8)); for (let j = 0; j < m; j++) { const c = a.clone().lerp(b, j / m); g.push(box(0.06, 1.15, 0.06, '#aeb4b5', T(c.x, c.y + 0.57, c.z, ry))); if (k === 0 && j % 4 === 2) g.push(box(0.45, 5, 0.45, '#8f8d86', T(c.x, c.y - 2.9, c.z, ry))); }
        for (const y of [0.18, 0.42, 0.66, 0.9, 1.15]) g.push(box(y > 1 ? 0.08 : 0.035, y > 1 ? 0.06 : 0.035, L, '#c0c5c5', T((a.x + b.x) / 2, a.y + y, (a.z + b.z) / 2, ry))); }));
      q.mesh(both).castShadow = true; show(g);
    },
    /** 기둥으로 받친 작은 지붕. text: 길을 가로지르는 폭,길을 따라가는 길이,처마 높이,색,모양(flat 납작한 지붕, hip 네모 뿔, octa 여덟모 정자, cone 기둥 하나에 얹은 양산),도는 각(도). 지붕의 꼴과 색은 참고 자료, 높이와 기둥은 어림 */
    roof: (w) => {
      const [a, b, c, tone, look, deg] = w.text!.split(','), A = Number(a), B = Number(b), H = Number(c), g: THREE.BufferGeometry[] = [], post = '#6f7070';
      if (look === 'cone') g.push(cyl(0.05, 0.05, H, 8, post, T(0, H / 2, 0)), cyl(0.12, A / Math.SQRT2, 0.55, A > 3 ? 4 : 10, tone, T(0, H + 0.2, 0, A > 3 ? Math.PI / 4 : 0)), cyl(0.32, 0.36, 0.1, 12, '#8b8c88', T(0, 0.05, 0)));
      else if (look === 'octa') { g.push(cyl(0.3, A / 1.9, 1.5, 8, tone, T(0, H + 0.75, 0, Math.PI / 8)), cyl(A / 1.9, A / 1.9, 0.14, 8, '#5b4a3e', T(0, H, 0, Math.PI / 8)), cyl(A / 2, A / 2, 0.16, 8, '#a19d92', T(0, 0.08, 0, Math.PI / 8))); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + Math.PI / 8; g.push(cyl(0.11, 0.11, H, 8, '#6a4d3c', T(Math.sin(t) * A * 0.43, H / 2, Math.cos(t) * A * 0.43))); } }
      else { const m = Math.max(1, Math.round(B / 3.6)); for (let i = 0; i <= m; i++) for (const e of [-1, 1]) g.push(box(0.12, H, 0.12, post, T(e * (A / 2 - 0.25), H / 2, -B / 2 + 0.25 + ((B - 0.5) * i) / m))); g.push(box(A, 0.16, B, tone, T(0, H + 0.08, 0))); if (look === 'hip') { const k = cyl(0.1, Math.SQRT1_2, 0.9, 4, tone, T(0, 0, 0, Math.PI / 4)); k.scale(A, 1, B); k.translate(0, H + 0.6, 0); g.push(k); } }
      place(w.s, w.lat, g, (Number(deg) * Math.PI) / 180);
    },
    /** 태양광 지붕 넉 장을 이어 얹은 길가 쉼터(지점 13). 높이는 어림 */
    'solar-shelter': (w, to) => { const L = to - w.s, D = 3.2, n = Math.round(L / 2.4), g = [...Array.from({ length: n + 1 }, (_, i) => -L / 2 + (L * i) / n).flatMap((z) => [box(0.1, 2.5, 0.1, '#6d6f70', T(-D / 2 + 0.2, 1.25, z)), box(0.1, 2.9, 0.1, '#6d6f70', T(D / 2 - 0.2, 1.45, z))]), ...Array.from({ length: n }, (_, i) => box(D, 0.07, L / n - 0.14, '#2c3440', T(0, 2.72, -L / 2 + (L * (i + 0.5)) / n, 0, 0, 0.13))), box(0.45, 0.06, L - 1, '#7a5a42', T(D / 2 - 0.7, 0.45, 0)), ...[-L / 2 + 0.9, 0, L / 2 - 0.9].map((z) => box(0.4, 0.42, 0.08, '#6d6f70', T(D / 2 - 0.7, 0.21, z)))]; place((w.s + to) / 2, w.lat, g); },
    /** 기둥에 맨 흰 그늘막. text: 거리,옆 거리,높이 의 모서리 셋을 띄어 적고, 여러 장은 / 로 나눈다. 가운데가 살짝 처진다. 높이는 어림 */
    'shade-sail': (w) => { const q = quads(), g: THREE.BufferGeometry[] = []; for (const one of w.text!.split('/')) { const p = spots(one).map(([s, l, h]) => V(w.s + s, l, h)), at = (a: number, b: number) => { const c = 1 - a - b, v = p[0].clone().multiplyScalar(a).addScaledVector(p[1], b).addScaledVector(p[2], c), k = (e: number) => 4 * e * (1 - e); v.y -= 0.28 * k(a) * k(b) + 0.2 * a * b + 0.2 * b * c + 0.2 * a * c; const m = p[0].clone().add(p[1]).add(p[2]).divideScalar(3), n = Math.min(a, b, c); if (n < 0.01) v.lerp(m, 0.16 * (4 * (a * b + b * c + c * a)) * 0.9); return v; }, N = 6; for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { const A = at(i / N, j / N), B = at((i + 1) / N, j / N), C = at(i / N, (j + 1) / N); q.add(A, B, C, C, '#e9ebe8'); if (i + j < N - 1) q.add(B, at((i + 1) / N, (j + 1) / N), C, C, '#e9ebe8'); } for (const v of p) { const y = floor(w.s, w.lat); g.push(cyl(0.06, 0.08, v.y - y + 0.6, 10, '#b9bdbd', T(v.x, (v.y + y) / 2, v.z))); } } q.mesh(both).castShadow = true; show(g); },
    /** 모래 놀이터의 나무 배(8.43~8.47km). lat 은 배의 가운데. text: 길이,폭,뱃머리 방향(도),돛대 수. 자리와 바닥꼴은 참고 자료, 높이와 짜임새는 어림 */
    'play-ship': (w) => {
      const [L, W, deg, masts] = w.text!.split(',').map(Number), g: THREE.BufferGeometry[] = [], wood = ['#8f8a7e', '#99948a', '#857f73'], pale = '#c9c8c0', dark = '#4c4a45', H = masts ? 1.5 : 1.1, N = Math.round(L / 0.8);
      // 옆모습: 뱃머리(-z)는 뾰족하고 높고, 배꼬리는 뭉툭하다
      const half = (t: number) => (W / 2) * Math.min(1, Math.sqrt(t / 0.34)) * (t > 0.86 ? 1 - (t - 0.86) * 0.9 : 1), rise = (t: number) => H * (1 + 0.75 * Math.max(0, 1 - t / 0.36) ** 2 + (masts ? 0.55 : 0.16) * Math.min(1, Math.max(0, (t - 0.72) / 0.1))), z = (t: number) => (t - 0.5) * L;
      const bar = (a: THREE.Vector3, b: THREE.Vector3, e: number, c: string, f = e) => { const d = b.clone().sub(a), n = d.length(), m = a.clone().add(b).multiplyScalar(0.5); g.push(box(e, f, n + 0.02, c, T(m.x, m.y, m.z, Math.atan2(d.x, d.z), -Math.asin(d.y / n)))); }, V3 = (x: number, y: number, q: number) => new THREE.Vector3(x, y, q);
      for (let i = 0; i < N; i++) for (const e of [-1, 1]) {
        const a = i / N, b = (i + 1) / N, A = half(a) * e, B = half(b) * e;
        // 작은 배는 뒤쪽만 바닥이 있고, 앞쪽은 갈비뼈 같은 기둥과 난간뿐이다
        for (let k = 0; k < (masts ? 5 : a > 0.55 ? 3 : 1); k++) { const y = (r: number) => (r * (k + 0.5)) / (masts ? 6 : 4) + (masts ? 0 : 0.1), u = 0.72 + 0.28 * Math.sqrt((k + 1) / 5); bar(V3(A * u, y(rise(a)), z(a)), V3(B * u, y(rise(b)), z(b)), 0.07, wood[(i + k) % 3], masts ? H / 6 - 0.03 : 0.16); }
        bar(V3(A, rise(a), z(a)), V3(B, rise(b), z(b)), 0.14, pale, 0.09); if (!masts || i % 3 === 0) bar(V3(A, 0, z(a)), V3(A, rise(a) + 0.04, z(a)), 0.09, masts ? wood[2] : dark);
        if (i % 2 === 0 && a > 0.1) { bar(V3(A, rise(a), z(a)), V3(A, rise(a) + 0.75, z(a)), 0.07, wood[0]); } if (a >= 0.1) bar(V3(A, rise(a) + 0.75, z(a)), V3(B, rise(b) + 0.75, z(b)), 0.06, pale);
      }
      if (masts) for (let i = 2; i < N; i++) g.push(box(half((i + 0.5) / N) * 2 - 0.1, 0.06, L / N - 0.02, wood[i % 3], T(0, H * 0.72, z((i + 0.5) / N)))); else g.push(box(W - 0.5, 0.08, L * 0.3, '#7d6a5c', T(0, 0.75, z(0.74))), ...Array.from({ length: 6 }, (_, i) => box(0.5, 0.3 + (i % 2) * 0.12, 0.5, wood[i % 3], T((i % 2 ? 1 : -1) * half(0.12 + i * 0.075) * 0.5, 0.15, z(0.12 + i * 0.075)))));
      g.push(box(W * 0.86, rise(1) + 0.5, 0.1, wood[1], T(0, (rise(1) + 0.5) / 2, z(1)))); bar(V3(0, rise(0) * 0.9, z(0) + 0.4), V3(0, rise(0) + (masts ? 1.1 : 0.7), z(0) - (masts ? 3.8 : 1.4)), 0.13, wood[2]);
      for (let k = 0; k < masts; k++) {
        const q = z(0.25 + k * (0.42 / Math.max(1, masts - 1))), top = 6.4 - Math.abs(k - 1) * 0.6; g.push(cyl(0.1, 0.15, top, 10, '#6f675b', T(0, top / 2, q)), cyl(0.5, 0.36, 0.42, 12, wood[0], T(0, top - 1.35, q)));
        for (const [y, l] of [[top - 0.5, W * 0.7], [top - 2.3, W * 1.15]]) g.push(box(l, 0.14, 0.14, '#7a7266', T(0, y, q)));
        // 돛대에서 뱃전까지 늘인 밧줄 그물
        for (const e of [-1, 1]) { const f = [-0.7, 0, 0.7].map((d) => [V3(e * half(0.5), rise(0.5), q + d), V3(0, top - 0.8, q)] as const); for (const [a, b] of f) bar(a, b, 0.05, dark); for (const t of [0.2, 0.4, 0.6]) bar(f[0][0].clone().lerp(f[0][1], t), f[2][0].clone().lerp(f[2][1], t), 0.04, dark); }
      }
      if (masts) g.push(box(W * 0.8, 1.5, 1.9, wood[1], T(0, H * 0.72 + 0.75, z(0.9))), box(W * 0.92, 0.1, 2.2, pale, T(0, H * 0.72 + 1.55, z(0.9))), box(0.7, 0.06, 2.6, '#a9adae', T(0, 0.75, z(1) + 1.2, 0, 0.62)));
      place(w.s, w.lat, g, (deg * Math.PI) / 180);
    },
    /** 돌을 쌓은 낮은 담. text 는 시작점에서 끝까지의 노선 거리 차,옆 거리,높이[,light]. light 는 밝은 화강석, 아니면 짙은 막돌에 붉은 테를 두른 덮개 */
    'rubble-wall': (w) => {
      const [ds, l1, h, look] = w.text!.split(','), s1 = w.s + Number(ds), H = Number(h), light = look === 'light', a = V(w.s, w.lat, 0), b = V(s1, Number(l1), 0), L = a.distanceTo(b), r = rng(Math.round(w.s)), tone = light ? ['#a59d8e', '#b5ad9d', '#968e80', '#beb6a6', '#8d877b'] : ['#6b6c69', '#7b7c78', '#8b8983', '#5b5d5d', '#85827a', '#73706a', '#6f7272'], g: THREE.BufferGeometry[] = [], ry = Math.atan2(b.x - a.x, b.z - a.z), rows = Math.max(2, Math.round(H / 0.27)), rh = H / rows;
      const at = (t: number, y: number) => { const p = a.clone().lerp(b, t); return [p.x, p.y + y, p.z] as const; };
      for (let k = 0; k < rows; k++) for (let d = -r() * 0.3; d < L; ) { const n = 0.3 + r() * 0.42, e = Math.min(L, d + n), s = Math.max(0, d); if (e - s > 0.08) { const [x, y, z] = at((s + e) / 2 / L, rh * (k + 0.5) - 0.05); g.push(box(0.4 + r() * 0.07, rh - 0.015, e - s - 0.018, tone[Math.floor(r() * tone.length)], T(x, y, z, ry, (r() - 0.5) * 0.05))); } d += n; }
      const n = Math.max(1, Math.ceil(L / 4)); for (let i = 0; i < n; i++) { const p = V(w.s + ((s1 - w.s) * (i + 0.5)) / n, w.lat + ((Number(l1) - w.lat) * (i + 0.5)) / n, 0); g.push(box(0.34, H + 0.3, L / n + 0.05, light ? '#a29a8b' : '#57544e', T(p.x, p.y + H / 2 - 0.22, p.z, ry))); if (!light) g.push(box(0.5, 0.05, L / n + 0.05, '#86594a', T(p.x, p.y + H - 0.03, p.z, ry)), box(0.52, 0.07, L / n + 0.05, '#c2bbad', T(p.x, p.y + H + 0.03, p.z, ry))); }
      show(g);
    },
    /** 물가 쪽에 떠 있는 콘크리트 데크와 난간(지점 11). 윗면은 길에서 1.5m, 두께 0.35m, 폭 3.7m, 난간 기둥은 2.6m 마다, 가로대 여섯 줄 */
    'sky-deck': (w, to) => {
      const n = Math.round((to - w.s) / 2.6), d = (to - w.s) / n, g: THREE.BufferGeometry[] = [], top = (s: number) => V(s, 0, 0).y + 1.5, wide = 3.7;
      const bar = (s0: number, s1: number, l: number, h: number, a: number, b: number, c: string) => { const p = V(s0, l, 0), q = V(s1, l, 0), L = Math.hypot(q.x - p.x, q.z - p.z); g.push(box(a, b, L + 0.03, c, T((p.x + q.x) / 2, (top(s0) + top(s1)) / 2 + h, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z)))); };
      for (let i = 0; i <= n; i++) {
        const s = w.s + i * d; if (i < n) bar(s, s + d, w.lat - wide / 2, -0.175, wide, 0.35, '#b4b0a5');
        for (const l of [w.lat - 0.2, w.lat - wide + 0.2]) { const p = V(s, l, 0), q = V(s + 0.5, l, 0), ry = Math.atan2(q.x - p.x, q.z - p.z); g.push(...[[0, 0.42, 0.88, 0], [0.05, 1, 0.34, 0.35], [0.17, 1.2, 0.2, 0.95]].map(([o, h, len, lean]) => { const e = l > w.lat - wide / 2 ? 1 : -1, v = new THREE.Vector3(-e * o, 0, 0).applyAxisAngle(UP, ry); return box(0.13, len, 0.07, '#2c2d2e', T(p.x + v.x, top(s) + h, p.z + v.z, ry, 0, e * lean)); })); if (i < n) { for (let k = 0; k < 5; k++) bar(s, s + d, l, 0.2 + k * 0.19, 0.03, 0.03, '#8f9192'); bar(s, s + d, l, 1.1, 0.07, 0.07, '#5a4c44'); bar(s, s + d, l, 1.27, 0.03, 0.03, '#8f9192'); } }
        if (i % 2 === 1) for (const l of [w.lat - 0.25, w.lat - wide + 0.25]) { const p = V(s, l, 0), q = V(s + 0.5, l, 0); g.push(box(0.36, 6, 0.36, '#a29d92', T(p.x, top(s) - 3.35, p.z, Math.atan2(q.x - p.x, q.z - p.z)))); }
      }
      show(g);
    },
    /** 길가의 도드라진 콘크리트 턱(지점 12, 14). text: 높이,폭 */
    'kerb-wall': (w, to) => { const [h = 0.2, b = 0.24] = (w.text ?? '').split(',').map(Number), n = Math.max(1, Math.round((to - w.s) / 4)), d = (to - w.s) / n, g: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const p = V(w.s + i * d, w.lat, 0), q = V(w.s + (i + 1) * d, w.lat, 0); g.push(box(b, h + 0.3, Math.hypot(q.x - p.x, q.z - p.z) - 0.015, i % 3 ? '#a9a69b' : '#b1aea3', T((p.x + q.x) / 2, (p.y + q.y) / 2 + (h - 0.3) / 2, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z)))); } show(g); },
    /** 찻길 표지판의 뒷면: 회색 기둥 둘과 골이 진 판(지점 17) */
    'sign-back': (w) => place(w.s, w.lat, [...[-1.7, 1.7].map((x) => box(0.26, 8, 0.26, '#8d9492', T(x, 4, 0))), box(4.8, 2.7, 0.08, '#7f8583', T(0, 6.9, 0)), ...[0, 1, 2, 3, 4, 5].map((k) => box(4.8, 0.06, 0.16, '#a4aaa7', T(0, 5.75 + k * 0.46, -0.06))), ...[-1.7, 1.7].map((x) => box(0.12, 2.7, 0.2, '#999f9c', T(x, 6.9, -0.08)))]),
    /** 물가를 따라 꺾이는 붉은 갈색 난간과 그 밑의 데크(지점 14). text: 난간 높이|데크 폭|바닥 높이|시작점에서 잰 거리,옆 거리;… 폭이 0 이면 난간만 한 줄 */
    'rail-walk': (w) => {
      const [h0, w0, y0, list, wood] = (w.text ?? '').split('|'), h = Number(h0), wide = Number(w0), up = Number(y0), pts = list.split(';').map((q) => q.split(',').map(Number)), g: THREE.BufferGeometry[] = [];
      const bar = (p: THREE.Vector3, q: THREE.Vector3, y: number, a: number, b: number, c: string) => { const L = Math.hypot(q.x - p.x, q.z - p.z); g.push(box(a, b, L + 0.04, c, T((p.x + q.x) / 2, (p.y + q.y) / 2 + y, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z)))); };
      const line = (o: number) => pts.map(([s, l], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const u = w.s + s - ((b[1] - a[1]) / k) * o, v = V(u, l + ((b[0] - a[0]) / k) * o, up); if (wide) v.y = V(u, 0, 0).y + up; return v; });
      const mid = line(0); if (wide) for (let i = 1; i < mid.length; i++) { bar(mid[i - 1], mid[i], -0.06, wide, 0.12, '#6e5546'); bar(mid[i - 1], mid[i], -0.32, wide - 0.3, 0.4, '#4a3a31'); }
      for (const o of wide ? [-wide / 2 + 0.06, wide / 2 - 0.06] : [0]) { const p = line(o); for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], L = a.distanceTo(b); if (wood) { /* 갈색 나무 난간: 굵은 기둥과 가로대 넷 */ const m = Math.max(1, Math.round(L / 2.2)), ty = Math.atan2(b.x - a.x, b.z - a.z); for (let k = 0; k < m; k++) { const c = a.clone().lerp(b, k / m); g.push(box(0.17, h + 0.1, 0.17, '#6b4a37', T(c.x, c.y + h / 2, c.z, ty))); } for (const y of [0.3, 0.55, 0.8, h - 0.08]) bar(a, b, y, 0.07, 0.1, '#7a5641'); continue; }
        const n = Math.max(1, Math.round(L / 2)), ry = Math.atan2(b.x - a.x, b.z - a.z);
        for (let k = 0; k <= n; k++) { const c = a.clone().lerp(b, k / n); g.push(box(0.12, h + 0.1, 0.12, '#3d1c17', T(c.x, c.y + h / 2, c.z, ry))); if (wide && k % 2 === 0) g.push(box(0.22, 4, 0.22, '#6b6257', T(c.x, c.y - 2.3, c.z, ry))); }
        if (h > 0.8) { for (const y of [0.14, h - 0.08]) bar(a, b, y, 0.06, 0.09, '#4c231d'); for (let k = 0, m = Math.round(L / 0.2); k < m; k++) { const c = a.clone().lerp(b, (k + 0.5) / m); g.push(box(0.035, h - 0.2, 0.07, '#4c231d', T(c.x, c.y + h / 2, c.z, ry))); } } else for (const y of [h * 0.45, h - 0.04]) bar(a, b, y, 0.07, 0.12, '#5e3a2e');
      } }
      show(g);
    },
    /** 회색 철제 다리에 갈색 나무 등받이가 있는 긴 의자(지점 28, 길이 3m). text 는 앉는 쪽: 1 길 쪽, -1 물가 쪽 */
    'long-bench': (w, to) => { const L = to - w.s, e = Number(w.text ?? 1) * Math.sign(-w.lat || 1); place((w.s + to) / 2, w.lat, [...[-L / 2 + 0.1, 0, L / 2 - 0.1].flatMap((z) => [box(0.5, 0.05, 0.07, '#8f9596', T(0, 0.4, z)), box(0.05, 0.42, 0.07, '#8f9596', T(e * 0.22, 0.2, z)), box(0.05, 0.86, 0.07, '#8f9596', T(-e * 0.24, 0.43, z))]), ...[-0.14, 0.02, 0.18].map((x) => box(0.13, 0.04, L, '#6f4230', T(e * x, 0.45, 0))), ...[0.6, 0.74, 0.88].map((y) => box(0.04, 0.11, L, '#6f4230', T(-e * 0.24, y, 0)))]); },
    /** 등받이 없는 낮은 돌 의자(지점 13) */
    'stone-bench': (w, to) => place((w.s + to) / 2, w.lat, [box(0.45, 0.42, to - w.s, '#a8a59b', T(0, 0.21, 0))]),
    /** 블록 바닥의 흰 자전거 그림과 꺾인 화살표(지점 13) */
    'road-mark': (w) => { const m = '#dcdad2', y = 0.03; if (w.text === 'cross') { /* 길을 건너는 흰 막대 넷과 양쪽 정지선 */ place(w.s, w.lat, [...[-1.2, -0.4, 0.4, 1.2].map((x) => box(0.42, 0.012, 1.7, m, T(x, y, 0))), box(1.3, 0.012, 0.35, m, T(0.72, y, 3.2)), box(1.3, 0.012, 0.35, m, T(-0.72, y, -3.2))], 0, true); return; } if (w.text !== 'bike') place(w.s, w.lat, [box(0.13, 0.012, 1.5, m, T(-0.75, y, 0)), box(0.5, 0.012, 0.13, m, T(-1, y, -0.72)), box(0.4, 0.012, 0.13, m, T(-1.2, y, -0.55, 0.8)), box(0.4, 0.012, 0.13, m, T(-1.2, y, -0.9, -0.8))], 0, true);
      /* 달리는 사람이 바로 보는 자전거 옆모습: 이어진 바퀴 둘, 뼈대, 안장, 손잡이. 옆 1.4m, 길 쪽으로 1.8m 늘여 그린다 */
      const seg = (a: number, b: number, c: number, d: number, k = 0.075) => { const [x0, z0, x1, z1] = [a * 0.0062, b * 0.0125, c * 0.0062, d * 0.0125]; return box(Math.hypot(x1 - x0, z1 - z0) + k * 0.8, 0.012, k, m, T((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0))); };
      place(w.s + (w.text === 'bike' ? 0 : 1.9), w.lat + (w.text === 'bike' ? 0 : 0.1), [...[-70, 70].flatMap((e) => Array.from({ length: 16 }, (_, i) => { const p = (i * Math.PI) / 8, q = p + Math.PI / 8; return seg(e + Math.cos(p) * 42, 34 + Math.sin(p) * 42, e + Math.cos(q) * 42, 34 + Math.sin(q) * 42); })), ...[[-70, 34, -32, -34], [-32, -34, 44, -34], [44, -34, 0, 34], [0, 34, -70, 34], [-38, -50, 0, 34], [70, 34, 38, -62], [38, -62, 72, -72], [-60, -52, -18, -52]].map(([a, b, c, d]) => seg(a, b, c, d))], 0, true); },
    /** 찻길 너머의 회색 기둥과 철골 작업대(지점 24): 기둥 높이 약 20m, 작업대는 8m 옆까지. 쓰임새는 사진으로 알 수 없다 */
    'watch-tower': (w) => { const c = '#8d9396', g = [box(1, 20, 1, '#b3b7b8', T(0, 10, 0)), box(1.4, 0.5, 1.2, '#7f8688', T(-0.3, 17.6, 0))], cage = (x: number, y: number, B: number, H: number) => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(box(0.12, H, 0.12, c, T(x + (a * B) / 2, y + H / 2, b * 0.8))); for (const h of [0, 0.5, 1]) for (const b of [-1, 1]) g.push(box(B, 0.12, 0.12, c, T(x, y + h * H, b * 0.8))); for (const h of [0, 1]) for (const a of [-1, 1]) g.push(box(0.12, 0.12, 1.6, c, T(x + (a * B) / 2, y + h * H, 0))); };
      cage(3.4, 19.4, 2.9, 1.9); for (const x of [2.6, 4.2]) g.push(box(0.3, 19.4, 0.3, c, T(x, 9.7, 0))); for (let y = 2; y < 19; y += 2) g.push(box(1.6, 0.12, 0.12, c, T(3.4, y, 0))); cage(6.4, 14.8, 3.2, 1.6); g.push(box(4.2, 0.14, 2, '#6f7577', T(6.7, 16.5, 0)), box(0.3, 14.8, 0.3, c, T(5, 7.4, 0)), box(0.3, 14.8, 0.3, c, T(7.8, 7.4, 0))); place(w.s, w.lat, g); },
    /** 풀밭에 낮게 누운 파란 안내판과 가는 금속 틀(지점 11). 글자는 읽히지 않아 흐린 줄만 둔다 */
    'low-board': (w) => { const m = '#9aa1a3', lean = 0.32, S = 0.72, g = [...[-0.86, 0.86].map((x) => box(0.05, 0.05, 1.25, m, T(x, 0.42, 0, 0, lean))), ...[-0.6, 0.6].map((z) => box(1.76, 0.05, 0.05, m, T(0, 0.42 - z * Math.sin(lean), z * Math.cos(lean)))), ...[-0.8, 0.8].flatMap((x) => [box(0.05, 0.62, 0.05, m, T(x, 0.3, -0.5)), box(0.05, 0.28, 0.05, m, T(x, 0.13, 0.5))])]; place(w.s, w.lat, g.map((q) => q.translate(0, -0.1, 0).scale(S, 0.92, S)));
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.62 * S, 1.1 * S), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map: canvasTexture(512, 348, (c) => { const q = rng(311); c.fillStyle = '#4f9bd6'; c.fillRect(0, 0, 512, 348); c.fillStyle = '#d9e3e6'; c.fillRect(0, 250, 512, 98); c.filter = 'blur(2px)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { c.fillStyle = `rgba(226,240,248,${0.4 + q() * 0.3})`; c.fillRect(34 + i * 118, 24 + j * 43, 60 + q() * 40, 15); } c.filter = 'none'; }, true) })); p.rotation.x = -Math.PI / 2 + lean; hang(w.s, w.lat, p, 0, 0.33, 0); },
    /** 길가의 철제 등받이 의자(지점 27) */
    seats: (w, to) => { for (let s = w.s; s <= to; s += 6) place(s, w.lat, [box(0.5, 0.05, 1.5, '#8b8f8f', T(0, 0.45, 0)), box(0.05, 0.5, 1.5, '#8b8f8f', T(0.27, 0.72, 0, 0, 0, -0.2)), box(0.45, 0.45, 0.06, '#6e7272', T(0, 0.22, -0.6)), box(0.45, 0.45, 0.06, '#6e7272', T(0, 0.22, 0.6))]); },
  };
}
/** 바람 조형물(지점 22): 풀밭에 선 가는 회갈색 기둥 끝마다 검은 새. [지점에서 본 옆 비율, 위로 본 비율] 을 참고 자료에서 재고, 거리는 약 15~20m 로 어림했다 */
export const REEDS: [number, number, number][] = ([[0.81, 0.3], [0.84, 0.3], [0.87, 0.26], [0.91, 0.335], [0.925, 0.25], [0.96, 0.255], [0.99, 0.335], [1, 0.25], [1.05, 0.335], [1.055, 0.25], [1.07, 0.45], [1.09, 0.4], [1.1, 0.26], [1.15, 0.24], [1.2, 0.41], [1.21, 0.35], [1.215, 0.26]] as const).map(([a, e], i) => { const d = 15 + ((i * 7) % 6); return [d, a * d, 1.85 + e * d]; });
export const reed = (h: number, i: number) => { const a = ((i * 37) % 11) / 11 - 0.5; return [cyl(0.045, 0.075, h + 0.2, 7, i % 3 ? '#77716a' : '#8a8277', T(a * 0.05 * h, h / 2 - 0.1, 0, 0, 0, -a * 0.1)), box(0.62, 0.12, 0.2, '#2b2927', T(a * 0.1 * h + 0.12, h, 0, i, 0, 0.12)), box(0.34, 0.2, 0.05, '#2b2927', T(a * 0.1 * h - 0.06, h + 0.16, 0, i, 0, 0.7)), box(0.5, 0.1, 0.18, '#2b2927', T(a * 0.09 * h, h - 0.75, 0, i * 2, 0, -0.1))]; };
