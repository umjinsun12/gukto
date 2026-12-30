import * as THREE from 'three';
import { lerp, rng } from '../core/math';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { lowWall, oldCurb, sprig, tuft } from './hangang-kit';
import { pick, type HanCover, type HanWallDef } from '../sections/hangang-parts';
import { BeamBatch, merge } from './geo';
import { canvasTexture } from './textures';

const across = (t: THREE.Texture) => { t.wrapS = THREE.RepeatWrapping; return t; };

/** 올림픽대로 쪽 비탈: 땅을 덮은 잔디와 관목, 돌벽과 담쟁이. 잎은 낱장이 아니라 작은 잎을 그린 무늬를 몇 겹 띄워 빽빽하게 보이게 한다. 색은 참고 자료의 화소를 재서 맞췄다 */
type Leafy = { tile: number; /** 겹 수 */ layers: number; base: string; tones: string[]; draw: 'blade' | 'leaf' | 'long' | 'round'; n: number; size: [number, number] };
const LOOK: Record<HanCover, Leafy> = {
  lawn: { tile: 3, layers: 2, base: '#80933a', tones: ['#8da02c', '#7b9226', '#9ea83e', '#657d1e', '#b0a852'], draw: 'blade', n: 6500, size: [0.035, 0.075] },
  ground: { tile: 2.4, layers: 4, base: '#4a5a14', tones: ['#7e9816', '#6d8a10', '#96aa24', '#58720e', '#aab03c'], draw: 'long', n: 2300, size: [0.07, 0.125] },
  shrub: { tile: 2, layers: 6, base: '#34480c', tones: ['#87a41a', '#a0b926', '#6c8816', '#b6c838', '#546e12'], draw: 'leaf', n: 2600, size: [0.045, 0.08] },
  dark: { tile: 2.4, layers: 6, base: '#2b3a10', tones: ['#63801a', '#76941e', '#546f16', '#90a82a', '#465c12'], draw: 'leaf', n: 1300, size: [0.05, 0.1] },
  soil: { tile: 2.6, layers: 1, base: '#6f5c44', tones: ['#7d684d', '#5f4d38', '#8a7558', '#54452f', '#78694c', '#66703a'], draw: 'blade', n: 1500, size: [0.05, 0.16] },
  cut: { tile: 5.2, layers: 1, base: '#a08a6c', tones: ['#b09a7c', '#8d785c', '#bfac90', '#7c684e', '#a8a094', '#9a8264', '#6e6048', '#c4b6a0'], draw: 'round', n: 2400, size: [0.02, 0.16] },
  dry: { tile: 2.6, layers: 5, base: '#4f5e20', tones: ['#7f9636', '#708a2e', '#8fa444', '#66802a', '#a0a84c', '#5c7424', '#7d8c30', '#8c9a34'], draw: 'blade', n: 5200, size: [0.1, 0.24] },
  hedge: { tile: 1.3, layers: 6, base: '#2c3213', tones: ['#4c5f22', '#5c7028', '#3c4c1a', '#6c6a34', '#33411a', '#6f8234'], draw: 'round', n: 3400, size: [0.026, 0.052] },
  cosmos: { tile: 2.4, layers: 7, base: '#25340c', tones: ['#46641a', '#3a5614', '#557422', '#304a10', '#62802a'], draw: 'blade', n: 2600, size: [0.1, 0.22] },
  bush: { tile: 2.6, layers: 7, base: '#2f3a10', tones: ['#6f8a1a', '#859f26', '#5b7516', '#a0b23a', '#48600f'], draw: 'leaf', n: 1500, size: [0.05, 0.1] },
};
const PX = 512;
function leaf(g: CanvasRenderingContext2D, x: number, y: number, a: number, L: number, w: number, c: string) {
  for (const ox of [-PX, 0, PX]) for (const oy of [-PX, 0, PX]) {
    if (x + ox < -L || x + ox > PX + L || y + oy < -L || y + oy > PX + L) continue;
    g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -w, L / 2, 0); g.quadraticCurveTo(0, w, -L / 2, 0); g.fill(); g.restore();
  }
}
function leaves(q: Leafy, part: number, back: boolean) {
  return canvasTexture(PX, PX, (g) => {
    const r = rng(91 + Math.round(part * 100)); if (back) { g.fillStyle = q.base; g.fillRect(0, 0, PX, PX); }
    const m = PX / q.tile, k = q.draw === 'blade' ? (q.size[1] > 0.2 ? 0.07 : 0.16) : q.draw === 'long' ? 0.15 : q.draw === 'round' ? 0.62 : 0.34;
    for (let i = 0; i < q.n * part; i++) { const L = lerp(q.size[0], q.size[1], r()) * m, c = q.tones[Math.floor(r() * q.tones.length)], x = r() * PX, y = r() * PX, a = r() * 6.283; if (!back && q.draw !== 'blade') leaf(g, x + L * 0.06, y + L * 0.08, a, L, L * k, 'rgba(44,58,12,.8)'); leaf(g, x, y, a, L, L * k, c); }
  }, true);
}
/** 둥근 모서리의 큰 돌을 줄 맞춰 쌓은 벽. 0.9×0.45m */
const stones = () => canvasTexture(1024, 512, (g) => {
  const r = rng(5); g.fillStyle = '#6f6b60'; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) { const w = 1024 / 4.5, h = 128, x = (i + (j % 2) * 0.5) * 256 + 2 + r() * 2, v = 150 + r() * 26; void w; g.fillStyle = `rgb(${v},${v - 5},${v - 18})`; g.fillRect(x, j * h + 3, 251, h - 5); for (let k = 0; k < 90; k++) { const s = r() < 0.5 ? 255 : 40; g.fillStyle = `rgba(${s},${s},${s - 10},${0.03 + r() * 0.05})`; g.fillRect(x + r() * 244, j * h + 4 + r() * (h - 10), 2 + r() * 26, 1 + r() * 7); } }
  for (let k = 0; k < 26; k++) { const x = r() * 1024, l = 60 + r() * 300, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(58,54,44,.32)'); q.addColorStop(1, 'rgba(58,54,44,0)'); g.fillStyle = q; g.fillRect(x, 0, 5 + r() * 26, l); }
}, true);
/** 짙은 회색 자연석을 짜 맞춘 무늬: 크기와 모양이 제각각인 돌과 검은 줄눈. 가로 3.6m, 세로 1.8m */
const rubble = () => canvasTexture(768, 384, (g) => {
  const r = rng(43), W = 768, H = 384, seeds: [number, number, number, number][] = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) seeds.push([(i + 0.5 + (r() - 0.5) * 1.05 + (j % 2) * 0.4) * (W / 10), (j + 0.5 + (r() - 0.5) * 0.9) * (H / 6), 62 + r() * 34, r()]);
  const im = g.createImageData(W, H), wob = (x: number, y: number) => Math.sin(x * 0.05 + y * 0.021) * 2.4 + Math.sin(y * 0.083 - x * 0.017) * 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 1e9, b = 1e9, k = 0; const px = x + wob(x, y), py = y + wob(y, x); for (let i = 0; i < seeds.length; i++) { let dx = Math.abs(px - seeds[i][0]); dx = Math.min(dx, Math.abs(W - dx)); let dy = Math.abs(py - seeds[i][1]); dy = Math.min(dy, Math.abs(H - dy)); const d = Math.hypot(dx * 0.8, dy * 1.1); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; } const e = Math.min(1, Math.max(0, (b - a - 2) / 7)), v = (seeds[k][2] + (r() - 0.5) * 20 + Math.sin(x * 0.11 + seeds[k][3] * 9) * 4) * (0.34 + 0.66 * e), o = (y * W + x) * 4; im.data[o] = v; im.data[o + 1] = v * 0.98; im.data[o + 2] = v * 0.92; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
}, true);
/** 43번: 젖은 때가 낀 어두운 콘크리트 네모 블록을 줄 맞춰 쌓은 벽. 가로 3.12m 에 6칸, 세로 1.72m 에 4줄(참고 자료의 화소로 잰 어림) */
const ashlar = () => canvasTexture(1024, 564, (g) => {
  const r = rng(43), w = 1024 / 6, h = 141; g.fillStyle = '#211f1b'; g.fillRect(0, 0, 1024, 564);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const v = 70 + r() * 30, x = i * w + 4, y = j * h + 4, W = w - 8, H = h - 8; g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.9})`; g.fillRect(x, y, W, H);
    for (let k = 0; k < 150; k++) { const s = r() < 0.4 ? 190 : 20; g.fillStyle = `rgba(${s},${s},${s - 12},${0.04 + r() * 0.08})`; g.fillRect(x + r() * (W - 14), y + r() * (H - 8), 2 + r() * 13, 1 + r() * 6); }
    g.fillStyle = 'rgba(225,220,205,.14)'; g.fillRect(x, y, W, 4); g.fillRect(x, y, 4, H); g.fillStyle = 'rgba(12,11,9,.4)'; g.fillRect(x, y + H - 6, W, 6); g.fillRect(x + W - 5, y, 5, H);
  }
  for (let k = 0; k < 34; k++) { const x = r() * 1024, l = 120 + r() * 440, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(16,15,12,.5)'); q.addColorStop(1, 'rgba(16,15,12,0)'); g.fillStyle = q; g.fillRect(x, 0, 8 + r() * 40, l); }
}, true);
/** 때 묻은 콘크리트 벽. panel 은 방음벽 판의 세로 골 */
const slabs = (panel: boolean) => canvasTexture(1024, 512, (g) => {
  const r = rng(17); g.fillStyle = panel ? '#a39c8e' : '#8e8c86'; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 5200; k++) { const v = r() < 0.5 ? 255 : 30; g.fillStyle = `rgba(${v},${v},${v - 10},${0.02 + r() * 0.05})`; g.fillRect(r() * 1024, r() * 512, 2 + r() * 26, 2 + r() * 10); }
  for (let x = 0; x < 1024; x += panel ? 171 : 128) { g.fillStyle = 'rgba(40,36,30,.5)'; g.fillRect(x, 0, 4, 512); }
  if (!panel) for (let y = 128; y < 512; y += 128) { g.fillStyle = 'rgba(40,36,30,.28)'; g.fillRect(0, y, 1024, 3); }
  for (let k = 0; k < 44; k++) { const x = r() * 1024, l = 80 + r() * 380, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(38,34,28,.17)'); q.addColorStop(1, 'rgba(38,34,28,0)'); g.fillStyle = q; g.fillRect(x, 0, 6 + r() * 40, l); }
}, true);
/** 흰 칠이 벗겨진 옹벽(29.7km). 가로 14m, 세로는 벽 높이 */
const flaked = (worn: number) => canvasTexture(2048, 512, (g) => {
  const r = rng(29), W = 2048; g.fillStyle = '#c3ccd4'; g.fillRect(0, 0, W, 512);
  // 여러 크기의 얼룩을 겹친 값으로 칠이 남은 자리와 벗겨진 자리를 가른다. 위아래 가장자리에서 더 벗겨진다
  const H = 512, seed = Array.from({ length: 4096 }, () => r()), cell = (i: number, j: number, n: number) => seed[(((i % n) + n) % n) * 61 + j * 197 & 4095]!;
  const soft = (x: number, y: number, n: number, m: number) => { const u = (x / W) * n, v = (y / H) * m, i = Math.floor(u), j = Math.floor(v), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (v - j) ** 2 * (3 - 2 * (v - j)); return (cell(i, j, n) * (1 - a) + cell(i + 1, j, n) * a) * (1 - b) + (cell(i, j + 1, n) * (1 - a) + cell(i + 1, j + 1, n) * a) * b; };
  const im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = soft(x, y, 14, 5), b = soft(x, y, 60, 24), c = soft(x, y, 240, 90), f = soft(x, y, 700, 260), edge = Math.max(0, 1 - y / 90) * 0.16 + Math.max(0, 1 - (H - y) / 130) * 0.2, k = a * 0.5 + b * 0.27 + c * 0.15 + f * 0.08 + edge, cut = 0.76 - 0.24 * worn, d = Math.min(1, Math.max(0, (k - cut) / 0.012)), o = (y * W + x) * 4;
    const paint = 196 + 22 * (b - 0.5) + 26 * (c - 0.5) + 14 * (f - 0.5) - 34 * Math.max(0, (k - cut + 0.08) / 0.08), bare = 108 + 46 * (c - 0.5) + 40 * (f - 0.5) + 24 * (b - 0.5);
    im.data[o] = paint * (1 - d) * 0.96 + bare * d; im.data[o + 1] = paint * (1 - d) * 1.0 + bare * d * 0.98; im.data[o + 2] = paint * (1 - d) * 1.03 + bare * d * 0.92; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // 거푸집 가로 줄과 드문 세로 이음
  for (const y of [100, 196, 300, 398]) { g.fillStyle = `rgba(34,32,28,${0.3 + 0.4 * worn})`; g.fillRect(0, y, W, 3 + 3 * worn); g.fillStyle = 'rgba(240,244,247,.35)'; g.fillRect(0, y + 6, W, 2); }
  for (const x of [0, 1024]) { g.fillStyle = 'rgba(34,32,28,.6)'; g.fillRect(x, 0, 6, 512); }
  // 위에서 흘러내린 때와 발치의 짙은 때
  for (let k = 0; k < 70 + 90 * worn; k++) { const x = r() * W, l = 50 + r() * r() * 400, q = g.createLinearGradient(0, 0, 0, l), d = 0.25 + 0.3 * worn; q.addColorStop(0, `rgba(30,28,24,${d})`); q.addColorStop(1, 'rgba(30,28,24,0)'); g.fillStyle = q; g.fillRect(x, 0, 5 + r() * 44, l); }
  const low = g.createLinearGradient(0, 512, 0, 380); low.addColorStop(0, 'rgba(36,34,28,.75)'); low.addColorStop(1, 'rgba(36,34,28,0)'); g.fillStyle = low; g.fillRect(0, 380, W, 132);
}, true);
/** 위에서 늘어진 담쟁이. 가로 14m, 세로는 벽 높이. thick 은 덮은 정도(0~1) */
const ivy = (thick: number, bloom: boolean, seed: number, hang = 1, wiry = false) => canvasTexture(1024, 512, function* (g) {
  const r = rng(seed), tone = wiry ? ['#5f7a2c', '#6c8434', '#4e6c26', '#7c8c3e', '#567028'] : ['#5f8020', '#73942a', '#4d6c18', '#88a636', '#405c14'], drops: [number, number, number][] = [];
  for (let i = 0; i < 5 + 26 * thick * thick; i++) drops.push([r() * 1024, (0.2 + r() * 0.8) * Math.min(1, 0.6 + thick) * 512, 24 + r() * r() * 110]);
  const put = (x: number, y: number, s: number, c: string) => { for (const o of [-1024, 0, 1024]) if (x + o > -20 && x + o < 1044) { g.fillStyle = c; g.beginPath(); g.ellipse(x + o, y, s, s * 0.8, r() * 3, 0, 7); g.fill(); } };
  // 마른 줄기가 엉켜 늘어지고 잎은 성기다
  if (wiry) {
    const low = (x: number) => 512 * hang * (0.8 + 0.12 * Math.sin(x * 0.0123) + 0.08 * Math.sin(x * 0.0429 + 2)), twig = (n: number, wide: number, tones: string[]) => { for (let i = 0; i < n; i++) { const x = r() * 1024, y = Math.pow(r(), 1.25) * low(x), a = 1.57 + (r() - 0.5) * 2.6; g.strokeStyle = tones[Math.floor(r() * tones.length)]; g.lineWidth = wide * (0.6 + r() * 0.8); for (const o of [-1024, 0, 1024]) { let u = x + o, v = y, b = a; g.beginPath(); g.moveTo(u, v); for (let k = 0; k < 6; k++) { b += Math.sin(i * 7.3 + k * 2.1) * 0.5; u += Math.cos(b) * 9; v += Math.sin(b) * 8; g.lineTo(u, v); } g.stroke(); } } };
    twig(2600, 2.6, ['#2c2a1c', '#353020', '#28301a']); yield; twig(3000, 1.5, ['#55602c', '#64703a', '#4a5428', '#5d7034', '#4c6428']);
    for (let i = 0; i < 11000; i++) { if (!(i % 300)) yield; const x = r() * 1024, y = Math.pow(r(), 1.2) * low(x), s = 1.6 + r() * 2; put(x + 1, y + 1.5, s, 'rgba(26,28,16,.9)'); put(x, y, s, tone[Math.floor(r() * 5)]); }
    return;
  }
  for (const [x, len, w] of drops) for (let i = 0; i < len * w * 0.085; i++) { if (!(i % 300)) yield; const t = r(), a = x + (r() - 0.5) * w * (1.5 - t) * 1.6 + Math.sin(t * 7 + x) * 14, y = t * len * hang, s = 2.4 + r() * 3.2; put(a + 1.5, y + 2, s, 'rgba(26,36,14,.9)'); put(a, y, s, tone[Math.floor(r() * 5)]); }
  for (let i = 0; i < 9000 * thick * thick; i++) { if (!(i % 300)) yield; const x = r() * 1024, y = Math.pow(r(), 1 + (1 - thick) * 2) * 512 * (hang < 1 ? hang * (0.74 + 0.16 * Math.sin(x * 0.012) + 0.1 * Math.sin(x * 0.043 + 2)) : 1), s = 2.4 + r() * 3; put(x + 1.5, y + 2, s, 'rgba(26,36,14,.9)'); put(x, y, s, tone[Math.floor(r() * 5)]); }
  // 벽 발치에서 기어오른 것
  if (hang === 1) for (let i = 0; i < 9; i++) { const x = r() * 1024, h = 40 + r() * 130, w = 20 + r() * 50; for (let k = 0; k < h * w * 0.05; k++) { const t = r(); put(x + (r() - 0.5) * w * (1.4 - t), 512 - t * h, 2.4 + r() * 3, tone[Math.floor(r() * 5)]); } }
  if (bloom) for (let i = 0; i < 44; i++) { const x = r() * 1024, y = 6 + r() * 90; for (let k = 0; k < 9; k++) put(x + (r() - 0.5) * 26, y + (r() - 0.5) * 18, 2 + r() * 2.4, r() < 0.5 ? '#cc6a34' : '#dd8c4c'); }
});

export async function buildBanks(pace: Pace, field: TerrainField, group: THREE.Group) {
  const d = field.data.def.hangang!, route = field.route, L = route.length;
  if (pace.due) await pace.rest(); const made = new Map<string, THREE.MeshStandardMaterial>(), mat = (k: string, f: () => THREE.MeshStandardMaterial) => { let m = made.get(k); if (!m) made.set(k, (m = f())); return m; };
  if (pace.due) await pace.rest(); const cover = (kind: HanCover, i: number) => mat(`${kind}${i}`, () => { const q = LOOK[kind]; return new THREE.MeshStandardMaterial({ vertexColors: true, map: leaves(q, i ? Math.max(0.16, 0.62 - i * 0.08) : 1, !i), roughness: 1, metalness: 0, side: THREE.DoubleSide, ...(i ? { alphaTest: 0.42, color: new THREE.Color().setScalar((0.98 + (0.45 * i) / q.layers) * (kind === 'hedge' ? 0.45 : 1)) } : { color: new THREE.Color().setScalar(kind === 'lawn' ? 0.94 : kind === 'dry' ? 0.82 : kind === 'soil' ? 1 : kind === 'bush' ? 0.6 : 1.05) }) }); });
  /** 땅 격자(2.3m)가 길 위로 삐져나오지 않게 땅은 길에서 물러나 오른다. 그 사이는 길가 턱에서 7.5m 자리 땅까지 곧게 잇는다 */
  if (pace.due) await pace.rest(); const foot = (s: number, l: number, p: { x: number; y: number; z: number }) => {
    const h = field.height(p.x, p.z), u = Math.abs(l); if (u >= 7.5 || u < 2) return h;
    const f = route.offset(s, Math.sign(l) * 7.5); return Math.max(h, lerp(p.y - 0.06, field.height(f.x, f.z), Math.max(0, u - 2.5) / 5));
  };
  /** 옆 거리마다의 땅 높이로 띠를 만든다. lift 는 땅에서 띄운 높이 */
  if (pace.due) await pace.rest(); const ribbon = (from: number, to: number, a: number, b: number, tile: number, lift: number, look: HanCover, tall: number, edge?: [number, number][]) => {
    // 키 큰 덤불은 포기마다 솟고 사이가 그늘지게 촘촘히 나눈다
    const wild = look === 'dry', lumpy = look !== 'cosmos' && tall > (wild ? 99 : 0.9), ds = lumpy ? 1 : 3, width = edge ? (b - a) * Math.max(...edge.filter((_, i) => (edge[i + 1]?.[0] ?? 1e9) > from && (edge[i - 1]?.[0] ?? -1e9) < to).map(([, l]) => l - 2.6)) : Math.abs(b - a);
    const n = Math.max(1, Math.ceil((to - from) / ds)), m = Math.max(2, Math.ceil(width / (lumpy ? 0.75 : 1.7))), pos: number[] = [], uv: number[] = [], idx: number[] = [], col: number[] = [];
    for (let i = 0; i <= n; i++) { const s = lerp(from, to, i / n); for (let j = 0; j <= m; j++) {
      const l = edge ? 2.6 + (pick(edge, s) - 2.6) * lerp(a, b, j / m) : lerp(a, b, j / m), p = route.offset(s, l), dry = 0.5 + 0.5 * Math.sin(s * 0.41 + l * 0.9 + 2 * Math.sin(l * 0.37 - s * 0.13)), dim = 0.8 + 0.28 * (0.5 + 0.5 * Math.sin(s * 1.13 - l * 1.9 + 1.7 * Math.sin(s * 0.29))), k = dry * dry;
      const lump = lumpy ? Math.pow(Math.abs(Math.sin(s * 0.92 + 1.4 * Math.sin(l * 0.61 + s * 0.11)) * Math.sin(l * 1.17 + 1.2 * Math.sin(s * 0.47))), 0.55) : 0, end = Math.min(1, Math.min(j, m - j) / 1.2 + (lumpy ? 0.12 : 0.5));
      const hump = lumpy ? 0.3 + 0.75 * lump : tall > 0.3 ? 0.72 + 0.28 * Math.sin(s * 0.9 + l * 1.7) * Math.sin(l * 1.3 - s * 0.37) : 1, shade = lumpy ? 0.5 + 0.7 * lump * Math.min(1, lift / tall + 0.2) : 1;
      if (wild) col.push((0.74 + 0.24 * k) * dim, (0.82 + 0.18 * k) * dim, (0.66 + 0.2 * k) * dim); else col.push(dim * shade * (1 + 0.16 * k), dim * shade * (1 - 0.02 * k), dim * shade * (1 - 0.12 * k));
      pos.push(p.x, foot(s, l, p) + 0.05 + lift * end * hump, p.z); uv.push(l / tile + lift * 0.31, s / tile + lift * 0.47); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = i * (m + 1) + j; idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  if (pace.due) await pace.rest(); const add = (g: THREE.BufferGeometry, m: THREE.Material, k = 0) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.dry = true; shell(o, k); group.add(o); };
  /** 뒤집힌 면도 위에서 빛을 받게 해 얇은 잎의 뒷면이 검어지지 않게 한다 */
  if (pace.due) await pace.rest(); const thin = <M extends THREE.Material>(m: M) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); if (normal.y < 0.0 && !gl_FrontFacing) normal = -normal; vec3 nonPerturbedNormal = normal;')
    // 멀어질수록 잎 그림이 흐려져 비쳐 보이던 것을 막는다: 줄어든 그림의 단계만큼 불투명도를 되살린다
    .replace('#include <alphatest_fragment>', '#ifdef USE_MAP\n{ vec2 tx_ = vMapUv * vec2(textureSize(map, 0)); diffuseColor.a *= 1.0 + 0.32 * max(0.0, 0.5 * log2(max(dot(dFdx(tx_), dFdx(tx_)), dot(dFdy(tx_), dFdy(tx_))))); }\n#endif\n#include <alphatest_fragment>')
    // 위를 보는 법선에 비스듬한 하늘빛이 비쳐 잎이 뿌예지지 않게 반사를 없앤다
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.0); material.specularF90 = 0.0;'); }; m.customProgramCacheKey = () => 'thin'; return m; };
  /** 꽃잎과 잎가지는 멀어질수록 솎는다. 놓은 차례가 무작위라 앞에서부터 줄여도 고르게 성겨진다. 뒤에는 색을 입힌 덮개가 남는다 */
  if (pace.due) await pace.rest(); const thinOut = (m: THREE.InstancedMesh, near: number, far: number, fall = 1.5) => {
    const n = m.count, c = m.boundingSphere!; m.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements, d = Math.hypot(e[12] - c.center.x, e[13] - c.center.y, e[14] - c.center.z) - c.radius; m.count = d > far ? 0 : d <= near ? n : Math.ceil(n * Math.max(0.02, (near / d) ** fall)); };
  };
  /** 덮개의 위쪽 겹은 멀리서 보이지 않는다. 위로 갈수록 가까이에서만 그린다 */
  if (pace.due) await pace.rest(); const shell = (o: THREE.Mesh, k: number) => { if (k <= 0) return; const g = o.geometry; g.computeBoundingSphere(); const c = g.boundingSphere!, far = lerp(120, 40, k); o.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements; g.setDrawRange(0, Math.hypot(e[12] - c.center.x, e[13] - c.center.y, e[14] - c.center.z) - c.radius > far ? 0 : Infinity); }; };
  // 곧게 선 풀포기: 마른 비탈에는 볏짚빛과 풀빛이 섞인 들쭉날쭉한 포기, 꽃밭에는 초록 줄기
  if (pace.due) await pace.rest(); const crossed = (sheets: number) => { const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []; for (let k = 0; k < sheets; k++) { const a = (k * Math.PI) / sheets, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = k * 4; pos.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); uv.push(0, 0, 1, 0, 0, 1, 1, 1); for (let e = 0; e < 4; e++) nor.push(0, 1, 0); idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }, card = crossed(3), leafy = crossed(2);
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.look === 'cosmos' || (c.look === 'dry' && c.h >= 0.5 && !c.edge))) for (let a = q.from; a < Math.min(q.to, L); a += 60) {
    if (pace.due) await pace.rest();
    const dry = q.look === 'dry', b = Math.min(q.to, L, a + 60), r = rng(Math.round(a * 7 + q.lat[0] * 13) + 3), n = Math.round((b - a) * (q.lat[1] - q.lat[0]) * (dry ? 6 : 8)), o = new THREE.Object3D(), c = new THREE.Color(), list: THREE.Matrix4[] = [], tone: THREE.Color[] = [];
    for (let i = 0; i < n; i++) { const s = lerp(a, b, r()), l = lerp(q.lat[0], q.lat[1], r()), clump = 0.5 + 0.5 * Math.sin(s * 0.63 + 1.7 * Math.sin(l * 0.8)) * Math.sin(l * 1.05 + 1.3 * Math.sin(s * 0.37)); if (dry && r() > 0.25 + clump) continue; const p = route.offset(s, l), k = dry ? Math.min(0.78, q.h * (0.4 + 0.7 * clump * r() + 0.25 * r())) * Math.min(1, 0.5 + (l - q.lat[0]) * 0.3) : q.h * (0.55 + 0.3 * r()); o.position.set(p.x, foot(s, l, p) - 0.03, p.z); o.rotation.set((r() - 0.5) * 0.35, r() * 6.283, (r() - 0.5) * 0.35); o.scale.set(k * 1.25, k, k * 1.25); o.updateMatrix(); list.push(o.matrix.clone()); tone.push(c.set(dry ? (r() < 0.12 + 0.3 * clump + 0.45 * Math.min(1, (l - q.lat[0]) / 5) ? ['#93a32e', '#7f9426', '#a5ae3c'][i % 3] : ['#9aa848', '#87993c', '#a8b252'][i % 3]) : ['#4a6d1a', '#3c5c14', '#5f8026'][i % 3]).clone()); }
    if (!list.length) continue; const m = new THREE.InstancedMesh(card, mat(`tuft${dry}`, () => thin(new THREE.MeshStandardMaterial({ map: tuft(dry), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1, metalness: 0 }))), list.length); list.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, tone[i]); }); m.computeBoundingSphere(); thinOut(m, 14, 260); m.receiveShadow = true; m.userData.dry = true; group.add(m);
  }
  // 주황 코스모스: 잎 덤불 위로 저마다 다른 키로 솟은 여섯 장 꽃잎
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.look === 'cosmos')) for (let a = q.from; a < Math.min(q.to, L); a += 15) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 15), r = rng(Math.round(a) + 5), n = Math.round((b - a) * (q.lat[1] - q.lat[0]) * 140), g = new THREE.CircleGeometry(1, 10), P = g.attributes.position, tone = new Float32Array(P.count * 3).fill(1); tone.set([0.55, 0.32, 0.2]); for (let i = 1; i < P.count; i++) { const k = i % 2 ? 1 : 0.84; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, 0.26); } g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    const m = new THREE.InstancedMesh(g, mat('petal', () => thin(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }))), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const s = lerp(a, b, r()), l = lerp(q.lat[0], q.lat[1], r()), p = route.offset(s, l), edge = Math.min(1, 0.55 + Math.min(l - q.lat[0], q.lat[1] - l) * 1.3), k = 0.018 + r() * 0.01; o.position.set(p.x, foot(s, l, p) + q.h * edge * (0.66 + r() * 0.5), p.z); o.rotation.set(-Math.PI / 2 + (r() - 0.5) * 2.2, 0, 0); o.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), r() * 6.283); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#e06c00', '#ea8200', '#d25a00', '#f09400', '#e07400', '#f2a000'][i % 6])); }
    m.computeBoundingSphere(); thinOut(m, 3, 200, 1.1); m.userData.dry = true; group.add(m);
  }
  // 덤불 위에 무더기로 핀 붉은 꽃(27번). 무더기 사이는 비운다
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.bloom && c.edge)) for (let a = q.from; a < Math.min(q.to, L); a += 12) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 12), r = rng(Math.round(a) + 27), n = Math.round((b - a) * (pick(q.edge!, a) - 2.6) * (q.lat[1] - q.lat[0]) * 70), list: THREE.Matrix4[] = [], tone: THREE.Color[] = [], o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const s = lerp(a, b, r()), t = r() ** 1.35, l = 2.6 + (pick(q.edge!, s) - 2.6) * lerp(q.lat[0], q.lat[1], t), clump = 0.5 + 0.5 * Math.sin(s * 0.9 + 1.6 * Math.sin(l * 0.7)) * Math.sin(l * 0.7 + 2.3 * Math.sin(s * 0.41)), lump = Math.pow(Math.abs(Math.sin(s * 0.92 + 1.4 * Math.sin(l * 0.61 + s * 0.11)) * Math.sin(l * 1.17 + 1.2 * Math.sin(s * 0.47))), 0.55); if (r() > 0.42 + 0.3 * clump || t > 0.97) continue; const front = r() < 0.22; /* 길 쪽으로 선 앞면 */
      const e = front ? 2.6 + (pick(q.edge!, s) - 2.6) * q.lat[0] + 0.15 + r() * 0.9 : l, p = route.offset(s, e); o.position.set(p.x, foot(s, e, p) + (front ? 0.2 + q.h * (e - 2.6 - (pick(q.edge!, s) - 2.6) * q.lat[0]) * (0.6 + 0.5 * r()) : 0.08 + q.h * (0.3 + 0.75 * lump) + r() * 0.12), p.z); o.rotation.set((r() - 0.5) * 1.6, r() * 6.283, (r() - 0.5) * 1.6); o.scale.setScalar(0.045 + r() * 0.035); o.updateMatrix(); list.push(o.matrix.clone()); tone.push(new THREE.Color(['#ad5f63', '#9c4a50', '#bd8280', '#8a3d43'][i % 4])); }
    if (!list.length) continue; const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(1, 0.55, 1), mat('bloom', () => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 })), list.length); list.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, tone[i]); }); m.computeBoundingSphere(); thinOut(m, 12, 260, 0.8); m.userData.dry = true; group.add(m);
  }
  /** 다듬은 산울타리: 양옆과 윗면을 작은 잎으로 몇 겹 두른 둥근 네모 */
  if (pace.due) await pace.rest(); const hedge = (from: number, to: number, a: number, b: number, H: number, out: number, tile: number) => {
    const n = Math.max(1, Math.ceil((to - from) / 1.1)), w = b - a, c = Math.min(0.3, w * 0.2, H * 0.3), sec: [number, number][] = [[0, 0], [0, H * 0.5], [0, H - c], [c * 0.3, H - c * 0.3], [c, H], [w / 2, H], [w - c, H], [w - c * 0.3, H - c * 0.3], [w, H - c], [w, H * 0.5], [w, 0]], pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], m = sec.length;
    const rough = Math.min(0.24, 0.05 + 0.09 * H), wave = (s: number, k: number) => Math.sin(s * 1.31 + k * 1.7) * Math.sin(s * 0.47 + k * 0.6) + 0.5 * Math.sin(s * 3.1 + k * 2.3);
    for (let i = 0; i <= n; i++) { const s = lerp(from, to, i / n), end = Math.min(1, 0.55 + Math.min(i, n - i) * 0.35); let v = 0; sec.forEach(([u, y], k) => {
      if (k) v += Math.hypot(u - sec[k - 1][0], y - sec[k - 1][1]); const e = u < w * 0.2 ? -1 : u > w * 0.8 ? 1 : 0, l = a + u + e * (out + wave(s, k) * rough), p = route.offset(s, l), up = y / H; pos.push(p.x, foot(s, l, p) + 0.02 + y * end * (1 + (up > 0.6 ? wave(s, k + 5) * rough * 0.7 : 0)) + (up > 0.6 ? out : 0), p.z); uv.push(v / tile + out * 2.3, s / tile + out * 3.1); const t = (0.42 + 0.58 * Math.pow(up, 0.7)) * (0.9 + 0.14 * wave(s * 0.7, k)); col.push(t * 1.03, t, t * 0.94); });
      if (i) for (let k = 0; k < m - 1; k++) { const q = (i - 1) * m + k; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  /** 산울타리의 앞뒤 끝면 */
  if (pace.due) await pace.rest(); const cap = (from: number, to: number, a: number, b: number, H: number, out: number, tile: number) => {
    const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], N = 5;
    for (const [e, sg] of [[from, -1], [to, 1]]) { const z = pos.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const l = lerp(a, b, i / N), round = 1 - Math.abs(i / N - 0.5) * 2, s = e + sg * (out + 0.1 * Math.sqrt(round) * (1 - (j / N) ** 3) + 0.05 * Math.sin(i * 2.3 + j * 1.9)), p = route.offset(s, l), y = (j / N) * H * 0.93; pos.push(p.x, foot(e, l, p) + 0.02 + y, p.z); uv.push(l / tile + out * 2.3, y / tile + out * 3.1); const t = 0.42 + 0.58 * (j / N) ** 0.7; col.push(t * 1.03, t, t * 0.94); if (i && j) { const q = z + i * (N + 1) + j; idx.push(q - N - 2, q - N - 1, q - 1, q - N - 1, q, q - 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.look === 'hedge')) for (let a = q.from; a < Math.min(q.to, L); a += 120) { const b = Math.min(q.to, L, a + 120), k = LOOK.hedge; if (b - a < 1) continue; for (let i = 0; i <= (q.loose ? -1 : 2); i++) { if (pace.due) await pace.rest(); if (!i) add(cap(a, b, q.lat[0] + 0.14, q.lat[1] - 0.14, q.h - 0.12, 0, k.tile), cover('hedge', 0)); add(hedge(a, b, q.lat[0] + 0.14, q.lat[1] - 0.14, q.h - 0.12, i * 0.03, k.tile), cover('hedge', i), i / 2); } }
  // 산울타리 겉에 꽂은 잎가지: 가까이에서 잎이 겹치고 가장자리가 들쭉날쭉해 보인다
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.look === 'hedge')) for (let a = q.from; a < Math.min(q.to, L); a += 20) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 20), w = q.lat[1] - q.lat[0], H = q.h, around = 2 * H + w, r = rng(Math.round(a * 3 + q.lat[0] * 17) + 9), n = Math.round((b - a) * around * (q.loose ? 60 : 56)), m = new THREE.InstancedMesh(leafy, mat('sprig', () => thin(new THREE.MeshStandardMaterial({ map: sprig(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }))), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const s = lerp(a, b, r()), v = r() * around, side = v < H ? -1 : v > H + w ? 1 : 0, up = side < 0 ? v : side > 0 ? around - v : H, l = side < 0 ? q.lat[0] + (q.loose ? r() * w * 0.4 : 0) : side > 0 ? q.lat[1] - (q.loose ? r() * w * 0.4 : 0) : q.lat[0] + v - H, p = route.offset(s, l), deep = q.loose ? r() * 0.3 : 0.1 * r(), k = (q.loose ? 0.2 : 0.17) + r() * 0.15, lean = side ? side * (0.35 + r() * 0.8) : (r() - 0.5) * 0.9, bushy = q.loose ? 0.62 + 0.38 * Math.sin(s * 3.9 + Math.sin(s * 1.7)) : 1;
      if (q.loose && r() > 0.35 + bushy * 0.65 - (up < H * 0.35 ? 0.45 : 0)) continue;
      // 옆면은 바깥으로 기울이고 윗면은 곧게 세운다. 높이는 껍질의 물결과 비슷하게 흔든다
      o.position.set(p.x, foot(s, l, p) + Math.max(0.02, up - (side ? 0.12 : 0.08) - k * 0.35 - deep) * (q.loose ? 0.72 + 0.4 * bushy : 0.96 + 0.06 * Math.sin(s * 1.31)), p.z); o.rotation.set(0, r() * 6.283, 0); o.rotateOnWorldAxis(new THREE.Vector3(p.tx, 0, p.tz), lean); o.scale.set(k * 1.1, k, k * 1.1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const t = 0.3 + 0.7 * Math.pow(up / H, 0.8); m.setColorAt(i, c.set((q.loose ? ['#74872a', '#4f6a22', '#9c9626', '#46601c', '#5c7628', '#b0a42c'] : ['#6b8428', '#587022', '#768a32', '#4a601c', '#7c8034'])[i % (q.loose ? 6 : 5)]).multiplyScalar(t * (q.loose ? 1 : 0.8) * (0.75 + r() * 0.4)));
    }
    m.computeBoundingSphere(); thinOut(m, 5, 180); m.receiveShadow = true; m.userData.dry = true; group.add(m);
    // 끊긴 끝면에도 잎가지를 꽂는다
    if (!q.loose) for (const [e, sg] of [[q.from, -1], [q.to, 1]]) { if (e < a || e > b) continue; const N = Math.round(w * H * 110), t = new THREE.InstancedMesh(leafy, mat('sprig', () => new THREE.MeshStandardMaterial()), N); for (let i = 0; i < N; i++) { const l = q.lat[0] + r() * w, up = r() * H, p = route.offset(e + sg * 0.05, l), k = 0.17 + r() * 0.15, tn = 0.3 + 0.7 * Math.pow(up / H, 0.8); o.position.set(p.x, foot(e, l, p) + Math.max(0.02, up - 0.12 - k * 0.35), p.z); o.rotation.set(0, r() * 6.283, 0); o.rotateOnWorldAxis(new THREE.Vector3(p.tz, 0, -p.tx), sg * (0.35 + r() * 0.8)); o.scale.set(k * 1.1, k, k * 1.1); o.updateMatrix(); t.setMatrixAt(i, o.matrix); t.setColorAt(i, c.set(['#6b8428', '#587022', '#768a32', '#4a601c', '#7c8034'][i % 5]).multiplyScalar(tn * 0.8 * (0.75 + r() * 0.4))); } t.computeBoundingSphere(); t.receiveShadow = true; t.userData.dry = true; group.add(t); }
    if (!q.loose) continue;
    const stems = Math.round((b - a) * 16), t = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.011, 1, 5).translate(0, 0.5, 0), mat('stem', () => new THREE.MeshStandardMaterial({ color: '#5a4c3a', roughness: 1, metalness: 0 })), stems);
    for (let i = 0; i < stems; i++) { const s = lerp(a, b, r()), l = lerp(q.lat[0] + 0.15, q.lat[1] - 0.15, r()), p = route.offset(s, l); o.position.set(p.x, foot(s, l, p) - 0.03, p.z); o.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); o.scale.set(1, H * (0.6 + r() * 0.35), 1); o.updateMatrix(); t.setMatrixAt(i, o.matrix); }
    t.computeBoundingSphere(); t.receiveShadow = true; t.userData.dry = true; group.add(t);
  }
  if (pace.due) await pace.rest(); for (const q of (d.covers ?? []).filter((c) => c.look !== 'hedge')) for (let a = q.from; a < Math.min(q.to, L); a += 120) {
    const b = Math.min(q.to, L, a + 120), k = LOOK[q.look]; if (b - a < 2) continue;
    for (let i = 0; i <= k.layers; i++) { if (pace.due) await pace.rest(); const h = q.look === 'bush' ? q.h * 0.5 : q.look === 'dry' && q.h >= 0.5 && !q.edge ? q.h * 0.3 : q.h; add(ribbon(a, b, q.lat[0], q.lat[1], k.tile, Math.min(0.32, 0.13 + h * 0.4) + (h * i) / k.layers, q.look, h, q.edge), cover(q.look, i), i / k.layers); }
  }
  if (pace.due) await pace.rest(); const s0 = field.data.part?.from ?? 0;
  /** 낮은 턱: 길을 따라 끊기지 않는 한 줄. 윗면은 길과 그 자리 땅 가운데 높은 쪽을 따르고 바깥은 풀에 묻는다 */
  if (pace.due) await pace.rest(); for (const q of d.rails.filter((r) => r.style === 'curb')) for (let a = Math.max(0, q.from); a < Math.min(q.to, L); a += 120) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 120), n = Math.max(1, Math.ceil(b - a)), sd = Math.sign(q.lat), pos: number[] = [], uv: number[] = [], idx: number[] = [], sec: [number, boolean][] = [[-0.07, false], [-0.06, true], [0.07, true], [0.16, false]];
    const top: number[] = []; for (let i = -3; i <= n + 3; i++) { const s = lerp(a, b, i / n), p = route.offset(s, q.lat), e = route.offset(s, q.lat + sd * 0.12); top.push(Math.min(p.y + 0.3, Math.max(p.y + 0.05, field.height(p.x, p.z) + 0.05, field.height(e.x, e.z) + 0.03))); }
    for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n); let y = 0; for (let k = 0; k < 7; k++) y += top[i + k]! / 7; y += Math.sin(s * 1.7) * 0.006; for (const [u, up] of sec) { const p = route.offset(s, q.lat + sd * u); pos.push(p.x, up ? y : y - 0.5, p.z); uv.push((s + s0) / 6, up ? (u < 0 ? 0.45 : 0.62) : 0); } if (i) for (let j = 0; j < 3; j++) { const k = (i - 1) * 4 + j; idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, mat('curb', () => new THREE.MeshStandardMaterial({ map: oldCurb(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
  }
  /** 길가의 낮은 콘크리트 벽(35번): 때 묻은 앞면과 윗면 */
  if (pace.due) await pace.rest(); for (const q of d.rails.filter((r) => r.style === 'lowwall')) for (let a = Math.max(0, q.from); a < Math.min(q.to, L); a += 120) {
    const b = Math.min(q.to, L, a + 120), n = Math.max(1, Math.ceil((b - a) / 2)), sd = Math.sign(q.lat), pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n), H = q.tall ? pick(q.tall.map(([k, h]): [number, number, number] => [k, h, 0]), s) : q.h ?? 0.72; for (const [u, y, v] of [[-0.135, -0.3, 1], [-0.135, H - 0.02, 0.12], [-0.1, H + 0.005, 0.06], [0.14, H + 0.005, 0]]) { const p = route.offset(s, q.lat + sd * u); pos.push(p.x, p.y + y, p.z); uv.push((s + s0) / 9, 1 - v); } if (i) for (let j = 0; j < 3; j++) { const k = (i - 1) * 4 + j; idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, mat(`lowwall${q.shade ?? 1}`, () => new THREE.MeshStandardMaterial({ map: lowWall(), color: new THREE.Color().setScalar(q.shade ?? 1), roughness: 0.96, metalness: 0, side: THREE.DoubleSide })));
  }
  /** 줄눈 없는 매끈한 회색 콘크리트 */
  if (pace.due) await pace.rest(); const smooth = () => mat('plain', () => new THREE.MeshStandardMaterial({ color: '#97989a', roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
  /** 덤불로 덮인 벽의 울퉁불퉁한 윗선 */
  if (pace.due) await pace.rest(); const wavy = (q: HanWallDef, s: number) => (q.rough ? 0.42 * Math.sin(s * 0.37) * Math.sin(s * 0.13 + 2) + 0.26 * Math.sin(s * 0.9 + 1) + 0.16 * Math.sin(s * 2.1) : 0);
  /** 벽: 발은 그 자리 땅, 꼭대기는 길에서 h 만큼 위 */
  if (pace.due) await pace.rest(); const wall = (q: HanWallDef, from: number, to: number, out: number, up: number, tileU: number, tileV: number | null) => {
    const n = Math.max(1, Math.ceil((to - from) / (q.rough ? 0.8 : 3))), pos: number[] = [], uv: number[] = [], idx: number[] = [], sd = Math.sign(q.lat);
    for (let i = 0; i <= n; i++) { const s = lerp(from, to, i / n), at = q.line ? pick(q.line, s) : q.lat, f = route.offset(s, at - sd * out), y0 = field.height(f.x, f.z) - 0.4, y1 = f.y + (q.line ? pick(q.line, s, 2) : q.h) + wavy(q, s) + up, lean = route.offset(s, at - sd * out + sd * 0.35); pos.push(f.x, y0, f.z, lean.x, y1, lean.z); uv.push(s / tileU, tileV ? (y0 - f.y) / tileV : 0, s / tileU, tileV ? (y1 - f.y) / tileV : 1); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  if (pace.due) await pace.rest(); for (const q of d.walls ?? []) for (let a = q.from; a < Math.min(q.to, L); a += 120) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 120); if (b - a < 2) continue; const sd = Math.sign(q.lat);
    const lat = (s: number) => (q.line ? pick(q.line, s) : q.lat), high = (s: number) => (q.line ? pick(q.line, s, 2) : q.h) + wavy(q, s);
    if (!q.hedge && (q.face ?? 'stone') === 'stone') add(wall(q, a, b, 0, 0, 3.6, 1.8), mat(`stone${q.shade ?? 1}`, () => new THREE.MeshStandardMaterial({ map: stones(), color: new THREE.Color().setScalar(q.shade ?? 1).multiply(new THREE.Color((q.shade ?? 1) > 1.3 ? '#eef2fb' : '#ffffff')), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
    else if (!q.hedge && q.face === 'rubble') add(q.tone ? wall(q, a, b, 0, 0, 2.6, 1.3) : wall(q, a, b, 0, 0, 3.12, 1.72), mat(`rubble${q.tone ?? 1}`, () => new THREE.MeshStandardMaterial({ map: q.tone ? rubble() : ashlar(), color: new THREE.Color().setScalar(q.tone ?? 1), roughness: 0.97, metalness: 0, side: THREE.DoubleSide })));
    else if (!q.hedge && q.face === 'paint') add(wall(q, a, b, 0, 0, 14, null), mat(`paint${q.worn ?? 0.4}${q.tone ?? 1}`, () => new THREE.MeshStandardMaterial({ map: across(flaked(q.worn ?? 0.4)), color: new THREE.Color().setScalar(q.tone ?? 1), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
    else if (!q.hedge && q.face === 'plain') add(wall(q, a, b, 0, 0, 6, null), smooth());
    else if (!q.hedge) add(wall(q, a, b, 0, 0, q.face === 'panel' ? 12 : 6, null), mat(`${q.face}${q.tone ?? 1}${q.tint ?? ''}`, () => new THREE.MeshStandardMaterial({ map: across(slabs(q.face === 'panel')), color: new THREE.Color(q.tint ?? '#ffffff').multiplyScalar(q.tone ?? 1), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
    // 벽 위의 흰 살 난간: 두 가닥씩 짝지은 세로 살과 위아래 가로대
    if (q.bars) { const out: THREE.BufferGeometry[] = [], A = a, B = b, P = (s: number, y: number) => { const p = route.offset(s, lat(s) + sd * 0.42); return new THREE.Vector3(p.x, p.y + high(s) + y, p.z); };
      const bar = (u: THREE.Vector3, v: THREE.Vector3, w: number, t: number) => { const g = new THREE.BoxGeometry(w, t, u.distanceTo(v)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.clone().sub(u).normalize())); g.translate((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2); out.push(g); };
      for (let s = A; s < B; s += 2) for (const [y, t] of (q.bars === 'pipe' ? [[0.6, 0.09], [1.05, 0.12]] : [[0.18, 0.05], [1.1, 0.07]]) as [number, number][]) bar(P(s, y), P(Math.min(B, s + 2), y), 0.07, t);
      if (q.bars === 'pipe') for (let s = A; s < B; s += 2) bar(P(s, 0), P(s, 1.08), 0.14, 0.1); else for (let s = A; s < B; s += 0.32) for (const o of [0, 0.1]) bar(P(s + o, 0), P(s + o, 1.08), 0.05, 0.05);
      add(merge(out), mat('whitebars', () => new THREE.MeshStandardMaterial({ color: '#c9cfd4', roughness: 0.7, metalness: 0 }))); }
    // 방음벽 앞의 굵은 기둥
    const pil: THREE.BufferGeometry[] = []; if (q.face === 'panel') {
      for (let s = Math.ceil(a / 6.6) * 6.6; s < b; s += 6.6) {
        // 앞으로 2m 튀어나온 기둥, 기둥 머리를 잇는 보, 칸 안쪽 반을 채운 밝은 판(27번, 2025년 사진)
        const block = (at: number, out: number, w: number, d: number, top: number, foot: number | null) => { const f = route.offset(at, lat(at) - sd * out), y1 = f.y + high(at) + top, y0 = foot === null ? field.height(f.x, f.z) - 0.8 : y1 - foot, g = new THREE.BoxGeometry(d, y1 - y0, w); g.rotateY(Math.atan2(f.tx, f.tz)); g.translate(f.x, (y0 + y1) / 2, f.z); pil.push(g); };
        block(s, 1, 0.95, 2, 0, null); if (s + 6.6 < b + 0.5) { block(s + 3.3, 0.95, 6.7, 1.9, 0.02, 0.75); block(s + 3.3, 0.6, 6.7, 1.2, -0.72, 0.5); block(s + 4.55, 0.35, 3.1, 0.7, -1.2, null); }
      }
    }
    if (pil.length) add(merge(pil), mat('post', () => new THREE.MeshStandardMaterial({ color: '#9b968a', roughness: 0.95, metalness: 0 })));
    const t = q.ivy ?? 0; if (t > 0) for (let i = 0; i < 3; i++) add(wall(q, a, b, 0.08 + i * 0.1, 0.1, q.h < 5 ? 5.5 : 14, null), mat(`ivy${t}${q.bloom}${q.shade ?? 1}${i}${q.hang}${q.wiry}`, () => new THREE.MeshStandardMaterial({ map: across(ivy(t * (1 - i * 0.12), !!q.bloom, 11 + i * 7, q.hang, q.wiry)), alphaTest: 0.4, roughness: 1, metalness: 0, side: THREE.DoubleSide, color: new THREE.Color().setScalar((0.72 + i * 0.16) * (q.shade ?? 1)) })));
    // 벽 위 난간벽과 거기 얹힌 덩굴
    const n = Math.ceil((b - a) / 3), pos: number[] = [], idx: number[] = [], sec: [number, number][] = q.face === 'rubble' && q.tone ? /* 낮은 돌턱: 얇은 갓돌과 그 뒤의 흙 */ [[-0.37, -0.07], [-0.37, 0.02], [-0.12, 0.02], [0.7, -0.3]] : [[-0.15, -0.3], [-0.15, 0.05], [Math.min(0.4, (q.cap ?? 3.4) / 2), 0.05], [q.cap ?? 3.4, q.cap ? -0.3 : -0.6]];
    for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n); for (const [u, v] of sec) { /* 벽의 양 끝에서는 뒤로 뻗은 갓 판을 접어 밑면이 드러나지 않게 한다(93번) */ const shut = u > 1 && ((i === 0 && a === q.from) || (i === n && b === q.to)), p = route.offset(s, lat(s) + sd * ((shut ? 0.42 : u) + 0.35)); pos.push(p.x, p.y + high(s) + (shut ? -0.3 : v), p.z); } if (i) for (let j = 0; j < 3; j++) { const k = (i - 1) * 4 + j; idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, q.face === 'rubble' && q.tone ? mat('capsoil', () => new THREE.MeshStandardMaterial({ color: '#7d705a', roughness: 1, metalness: 0, side: THREE.DoubleSide })) : q.wiry ? mat('capdark', () => new THREE.MeshStandardMaterial({ color: '#2b2a22', roughness: 1, metalness: 0, side: THREE.DoubleSide })) : q.face === 'paint' ? mat(`capworn${q.tone ?? 1}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#6d6b66').multiplyScalar(q.tone ?? 1), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })) : mat(`cap${q.ivy || !q.shade ? 1 : q.shade}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color('#8d897d').multiplyScalar(q.ivy || !q.shade ? 1 : q.shade), roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
    if (q.top) for (let i = 0; i <= 5; i++) { const pos: number[] = [], uv: number[] = [], idx: number[] = [], m = 6, n = Math.ceil((b - a) / 1.5), k = i / 5; for (let e = 0; e <= n; e++) { const s = lerp(a, b, e / n), w = q.top * (q.rough ? 0.62 + 0.24 * Math.sin(s * 0.8) * Math.sin(s * 0.31 + 1) + 0.2 * Math.sin(s * 1.9 + 2) + 0.18 * Math.sin(s * 0.23) : 0.75 + 0.25 * Math.sin(s * 0.8) * Math.sin(s * 0.31 + 1)); for (let j = 0; j <= m; j++) { const c = (j / m) * Math.PI, p = route.offset(s, lat(s) + sd * (0.3 - Math.cos(c) * w * (0.35 + 0.45 * k))); pos.push(p.x, p.y + high(s) - 0.5 + Math.sin(c) * w * (0.5 + 0.5 * k), p.z); uv.push((j * w * 0.35) / 2.4 + k, s / 2.4 + k * 0.4); if (e && j) { const z = (e - 1) * (m + 1) + j - 1; idx.push(z, z + 1, z + m + 1, z + 1, z + m + 2, z + m + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, q.wiry ? mat(`wiry${i}`, () => { const m = cover('dark', i).clone(); m.color.multiply(new THREE.Color('#a8926a').multiplyScalar(0.62)); return m; }) : cover('dark', i), i / 5); }
  }
  // 길 쪽으로 내민 찻길 상판: 콘크리트 판과 난간벽, 그 밑의 기둥이나 벽
  if (pace.due) await pace.rest(); const face = mat('shelf', () => new THREE.MeshStandardMaterial({ map: across(slabs(false)), roughness: 0.95, metalness: 0, side: THREE.DoubleSide, color: '#c9cbc6' })), shade = (k: string, color: string, glow: string) => mat(k, () => new THREE.MeshStandardMaterial({ color, emissive: glow, roughness: 1, metalness: 0, side: THREE.DoubleSide })), dim = shade('dim', '#34383a', '#5f6058'),
    // 밑면은 그늘이다: 길 쪽 한 뼘만 어스름하고 안쪽은 어둠이라 앞줄 기둥만 드러난다
    soffit = shade('soffit', '#3a372e', '#2c2a22'), under = shade('under', '#4e4838', '#3f3a2c'), deep = shade('deep', '#0e0e0c', '#0d0d0b'), pale = mat('pale', () => new THREE.MeshStandardMaterial({ color: '#a9adad', roughness: 0.7, metalness: 0 }));
  if (pace.due) await pace.rest(); for (const q of d.shelves ?? []) for (let a = q.from; a < Math.min(q.to, L); a += 90) {
    if (pace.due) await pace.rest();
    const b = Math.min(q.to, L, a + 90); if (b - a < 2) continue; const n = Math.ceil((b - a) / 3), W = q.wide ?? 17;
    const strip = (sec: [number, number][], m: THREE.Material) => { const pos: number[] = [], uv: number[] = [], idx: number[] = [], w = sec.length; for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n), l = pick(q.line, s), h = pick(q.line, s, 2); sec.forEach(([u, v], j) => { const p = route.offset(s, l + u); pos.push(p.x, v < -90 ? field.height(p.x, p.z) - 0.4 : p.y + h + v, p.z); uv.push(s / 9, j / (w - 1)); }); if (i) for (let j = 0; j < w - 1; j++) { const k = (i - 1) * w + j; idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, m); };
    const lip = q.lip ?? 0.75; strip([[0, q.steel ? 0.05 : lip], [0, -q.thick]], q.steel ? mat(`steel${q.steel}`, () => new THREE.MeshStandardMaterial({ color: q.steel, roughness: 0.75, metalness: 0, side: THREE.DoubleSide })) : face); strip(q.steel ? [[W, -q.thick], [W, 0], [0, 0]] : [[W, 0], [0.35, 0], [0.35, lip], [0, lip]], dim); if (q.top) strip([[W, 0.03], [0.36, 0.03]], mat(`top${q.top}`, () => new THREE.MeshStandardMaterial({ color: q.top, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })));
    if (q.under || q.pier) strip([[0, -q.thick], [0.5, -q.thick], [q.back + 0.6, -q.thick - 0.5], [W, -q.thick - 0.5]], q.under ? mat(`under${q.under}`, () => new THREE.MeshStandardMaterial({ color: q.under, emissive: q.under, emissiveIntensity: 0.12, roughness: 1, metalness: 0, side: THREE.DoubleSide })) : dim);
    else { strip([[0, -q.thick], [0.5, -q.thick], [q.back + 0.6, -q.thick - 0.5]], q.post ? soffit : under); strip([[q.back + 0.6, -q.thick - 0.5], [W, -q.thick - 0.5]], q.post ? deep : under); if (q.post) strip([[q.back + 7, -q.thick - 0.4], [q.back + 7, -99]], deep); }
    if (!q.post) strip([[q.back, -q.thick - 0.4], [q.back, -99]], q.under ? smooth() : face);
    const cols: THREE.BufferGeometry[] = [];
    if (q.post) for (const row of q.steel ? [q.back, W - 1.2] : [q.back]) for (let s = Math.ceil(a / q.post) * q.post; s < b; s += q.post) { const p = route.offset(s, pick(q.line, s) + row), y0 = field.height(p.x, p.z) - 0.6, y1 = p.y + pick(q.line, s, 2) - q.thick - 0.4; if (y1 - y0 < 0.6) continue; const R = q.steel ? 0.18 : 0.46, g = q.pier ? new THREE.BoxGeometry(q.pier, y1 - y0, q.pier) : new THREE.CylinderGeometry(R, R, y1 - y0, 14); if (q.steel && row === q.back) { const c = route.offset(s, pick(q.line, s) + W / 2), t = new THREE.BoxGeometry(W - 0.4, 0.34, 0.24); t.rotateY(-Math.atan2(p.tz, p.tx) - Math.PI / 2); t.translate(c.x, y1 + 0.05, c.z); cols.push(t); } if (q.pier) g.rotateY(Math.atan2(p.tx, p.tz)); g.translate(p.x, (y0 + y1) / 2, p.z); cols.push(g); }
    if (cols.length) add(merge(cols), mat(`column${q.steel ? 2 : q.under || q.pier ? 1 : 0}`, () => new THREE.MeshStandardMaterial({ color: q.steel ? '#7f8385' : q.under || q.pier ? '#8b877d' : '#6f6b61', roughness: 0.95, metalness: 0 })));
    // 난간벽 위의 쇠 난간
    const rail = new BeamBatch(); for (let s = a; s < b - 0.1; s += 3) { const e = Math.min(b, s + 3), P = (t: number, v: number) => { const p = route.offset(t, pick(q.line, t) + 0.2); return new THREE.Vector3(p.x, p.y + pick(q.line, t, 2) + v, p.z); }; rail.add(P(s, q.steel ? 0 : (q.lip ?? 0.75) - 0.05), P(s, (q.lip ?? 0.75) + 0.6), 0.16, 0.12); for (const v of [(q.lip ?? 0.75) + 0.33, (q.lip ?? 0.75) + 0.57]) rail.add(P(s, v), P(e, v), 0.07); } const o = rail.build(pale); o.computeBoundingSphere(); o.userData.dry = true; group.add(o);
  }
}
