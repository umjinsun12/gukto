import type { Pace } from '../core/pace';
import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { everyMetre, fineSlope, roundAt, BeamBatch, box, cyl, merge, sweep, T, tint, type Station } from './geo';
import { eastBuilder, type EastDef } from './namhangang-east';
import { reach85Builder, type Reach85Def } from './namhangang-85';
import { gravel } from './namhangang-decks';
import { buildPlaces, type PadDef, type PlaceDef } from './namhangang-places';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 남한강 길가의 구조물. 자리와 크기는 참고 자료에서 카메라 높이(약 1.85m)를 자로 삼아 잰 어림값이다. lat 은 진행 방향 오른쪽이 +
 *  - block-wall 돌무늬 콘크리트 옹벽(73번), place 이름난 곳(namhangang-places.ts), low-wall 낮은 콘크리트 턱과 측구 벽(81·84번), lamp 짙은 회색 가로등(arm 은 길 쪽으로 뻗은 팔 길이), rice 논의 벼,
 *  drape 옹벽 위에서 늘어진 가지(잎은 namhangang-leaves.ts), gutter 길가 물길과 그 뒤의 흙·돌 비탈(땅 그물을 lat 폭만큼 도려내고 덮는다) */
export type GutterDef = { type: 'gutter'; from: number; to: number; lat: [number, number] };
/** 마른 잎과 흙이 쌓인 띠(10번 배수로 옆, 73번 옹벽 밑) */
type LitterDef = { type: 'litter'; from: number; to: number; lat: [number, number]; /** 바탕 색. 마른 흙길은 더 밝게 */ color?: string; /** 모래나 다진 흙으로 고르게 덮은 자리 */ solid?: boolean; /** 낙엽과 마른 풀이 섞인 흙 */ leafy?: boolean };
/** 노면 위에 그은 긴 줄 */
type StripeDef = { type: 'stripe'; from: number; to: number; lat: number; w: number; color: string; /** 급히 꺾이는 자리: 포장과 같은 곡선으로 긋는다(PathDef.round) */ round?: boolean; /** 비스듬한 빗금(과속 방지턱): 빗금의 색, 폭, 사이, 처음에서 끝까지 옆으로 밀리는 거리(m) */ hatch?: { color: string; w: number; gap: number; skew: number }; /** 물결 무늬의 밝은 색(288번 하늘빛 자전거 차로) */ wave?: string };
/** 뿜어 붙인 콘크리트나 돌로 덮은 가파른 비탈면(56·84번 터널 입구 왼쪽). lat 은 아랫단, lean 은 꼭대기가 뒤로 물러난 거리 */
type ScarpDef = { type: 'scarp'; from: number; to: number; lat: number; h: number; lean: number; color: string };
/** 자갈 바닥(79번 주차장과 난간 밑) */
type GravelDef = { type: 'gravel'; from: number; to: number; lat: [number, number] };
/** 낮은 콘크리트 벽 위의 낙석 방지 울타리: 위가 꺾인 철주, 철줄 아홉, 초록 그물(11번) */
type RockfallDef = { type: 'rockfall'; from: number; to: number; lat: number; h: number; /** 밑의 벽을 따로 세울 때 */ bare?: boolean };
/** 덩굴이 감아 오른 기둥. h 는 덩굴 꼭대기, drop 은 덩굴이 시작하는 높이, r 은 덩굴 반지름 */
/** 하늘빛 바닥의 물결 무늬. 세로 2.4m 마다 되풀이한다 */
const ripple = (base: string, light: string) => { const t = canvasTexture(192, 256, (g) => {
  const r = rng(288); g.fillStyle = base; g.fillRect(0, 0, 192, 256); g.strokeStyle = light; g.lineCap = 'round';
  // 나란히 흐르는 물결 줄: 모두 같은 굽이를 타고, 길이와 굵기만 다르다
  for (let c = 0; c < 11; c++) for (let q = 0; q < 3; q++) { const x = (c + 0.5) * 17.5 + (r() - 0.5) * 6, y = (q + r() * 0.5) * 85, L = 58 + r() * 40, b = 5 + r() * 4; for (const oy of [-256, 0, 256]) { g.beginPath(); for (let k = 0; k <= 14; k++) { const v = y + (L * k) / 14, px = x + Math.sin((v / 256) * Math.PI * 4 + c * 0.35) * 9; if (k) g.lineTo(px, v + oy); else g.moveTo(px, v + oy); } g.lineWidth = b; g.stroke(); } }
}, true); t.repeat.set(1, 1 / 2.4); return t; };

export type IvyDef = { type: 'ivy'; from: number; to: number; lat: number; h: number; drop: number; r: number; /** 네모난 기둥 모양으로 덮은 덩굴(72번) */ square?: boolean };
export type WorkDef = EastDef | Reach85Def | StripeDef | IvyDef | RockfallDef | GravelDef | PlaceDef | ScarpDef | PadDef | { type: 'block-wall' | 'low-wall'; from: number; to: number; lat: number; h: number; color?: string; /** 때가 거의 끼지 않은 밝은 돌 */ clean?: boolean; /** 벽 위의 가드레일 */ rail?: boolean } | { type: 'pylon'; from: number; to: number; lat: number; h: number; /** 붉은 띠 없는 회색 철탑 */ plain?: boolean } | { type: 'lamp'; from: number; to: number; lat: number; h: number; arm: number; /** 기둥 가운데의 현수막 걸이 */ flag?: number } | GutterDef | LitterDef | { type: 'drape'; from: number; to: number; lat: number; h: number; drop: number; leaf: number; /** 늘어진 사이로 벽이 드러나지 않게 벽 전체를 덮는다(담쟁이 벽) */ full?: boolean } | { type: 'rice'; from: number; to: number; lat: [number, number]; h: number; /** 노선과 나란하지 않은 논: 둑을 따라 잘게 나눈 [시작, 끝, 시작의 옆 둘, 끝의 옆 둘](거리는 from 에서 잰다). 적으면 이 칸들만 그린다 */ cells?: [number, number, number, number, number, number][] };
export const cutWorks = (list: WorkDef[] | undefined, a: number, b: number) => list?.filter((w) => w.to >= a && w.from <= b).map((w) => ({ ...w, from: Math.max(a, w.from) - a, to: Math.min(b, w.to) - a }));

/** 거푸집 돌무늬(73번): 0.73m 짜리 긴 돌 줄과, 그 반 토막 둘을 놓은 줄이 번갈아 쌓인다(참고 자료를 벽면에 펴서 잰 크기). 깨진 돌처럼 거친 면, 가늘고 어두운 줄눈, 위쪽에 얼룩진 검은 때, 물 빠짐 구멍.
 *  가로 5.11m(일곱 칸), 세로는 벽 높이 한 장 */
const WALL_W = 5.11;
/** clean: 때가 거의 끼지 않은 밝은 돌(132번) */
const blockFace = (clean = false) => canvasTexture(1536, 1024, (g) => {
  const W = 1536, H = 1024, N = 256, r = rng(73), n = Float32Array.from({ length: N * N }, r), img = g.createImageData(W, H), px = img.data, rows = 11, rh = H / rows, pan = W / 7, tone = Array.from({ length: rows * 14 }, r);
  // 가로로 이어지는 값 잡음. fx 는 가로 칸 수
  const v = (x: number, y: number, fx: number, fy: number, o: number) => { const a = (x / W) * fx, b = (y / H) * fy, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, s = u * u * (3 - 2 * u), q = w * w * (3 - 2 * w), c = (p: number, k: number) => n[(((k + o) & 255) << 8) | ((p % fx) & 255)]; return (c(i, j) * (1 - s) + c(i + 1, j) * s) * (1 - q) + (c(i, j + 1) * (1 - s) + c(i + 1, j + 1) * s) * q; };
  const relief = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = v(x, y, 22, 26, 9); relief[y * W + x] = Math.abs(v(x + k * 40, y, 34, 40, 0) - 0.5) * 1.5 + v(x, y, 74, 80, 40) * 0.5 + v(x, y, 200, 210, 90) * 0.24; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = Math.min(rows - 1, Math.floor(y / rh)), p = Math.floor(x / pan), lx = x - p * pan, c = pan / 2, half = j % 2 > 0, second = half && lx > c, ex = Math.min(lx, pan - lx, half ? Math.abs(lx - c) : 1e9), ey = Math.min(y - j * rh, (j + 1) * rh - y), wob = (v(x, y, 90, 90, 130) - 0.5) * 3.4, e = Math.min(ex, ey) + wob;
    const slope = relief[y * W + x] - relief[Math.min(H - 1, y + 3) * W + ((x + 2) % W)], hi = 1 - y / H, blot = v(x, y, 9, 12, 60) * 0.55 + v(x, y, 26, 30, 170) * 0.3 + v(x, y, 60, 20, 200) * 0.15;
    // 때는 돌의 아래쪽 우묵한 곳에 더 짙게 낀다
    const grime = Math.min(1, Math.max(0, (blot - 0.72 + hi * 0.56 + (relief[y * W + x] - 0.6) * 0.3) * 4.4)) * Math.min(1, hi * 2.2) * (clean ? 0.16 : 1), joint = e < 2.4 ? 0.3 : e < 5 ? 0.72 : e < 17 && e > 12 + wob ? 0.84 : 1;
    const m = (0.86 + tone[j * 14 + p * 2 + +second] * 0.2) * Math.min(1.28, Math.max(clean ? 0.66 : 0.36, 1 + slope * (clean ? 1.0 : 1.9))) * joint, d = 1 - grime * 0.72, i = (y * W + x) * 4;
    const lift = clean ? 1.1 : 1; px[i] = 206 * lift * m * d; px[i + 1] = 187 * lift * m * (d + grime * 0.03); px[i + 2] = 148 * lift * m * (d + grime * 0.05); px[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (const p of [1, 4, 6]) for (const j of [6, 9]) { const x = p * pan + pan * 0.5, y = (j + 0.86) * rh, q = g.createLinearGradient(0, y, 0, y + 90); q.addColorStop(0, 'rgba(46,38,26,0.5)'); q.addColorStop(1, 'rgba(46,38,26,0)'); g.fillStyle = q; g.fillRect(x - 7, y, 14, 90); g.fillStyle = '#17140e'; g.beginPath(); g.ellipse(x, y, 7, 7, 0, 0, 7); g.fill(); }
}, true);
/** 도랑 바닥의 흙과 돌, 마른 잎(81번). 길이 3m 한 장 */
const dirtFace = () => canvasTexture(512, 512, (g) => {
  const r = rng(29); g.fillStyle = '#4c4233'; g.fillRect(0, 0, 512, 512);
  const spot = (x: number, y: number, s: number, k: number, a: number, c: string) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -40 && x + ox < 552 && y + oy > -40 && y + oy < 552) { g.fillStyle = c; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * k, a, 0, 7); g.fill(); } };
  for (let i = 0; i < 1500; i++) { const v = 50 + r() * 62; spot(r() * 512, r() * 512, 2 + r() * 14, 0.6, r() * 3, `rgba(${v + 14},${v},${v - 18},0.35)`); }
  for (let i = 0; i < 620; i++) { const v = 48 + r() * 76; spot(r() * 512, r() * 512, 2 + r() * 5, 0.34, r() * 6.3, `rgba(${v + 22},${v},${v - 34},0.8)`); }
  for (let i = 0; i < 150; i++) { const x = r() * 512, y = r() * 512, s = 2 + r() ** 3 * 9, a = r() * 3, v = 84 + r() * 54; spot(x, y + s * 0.3, s * 1.06, 0.74, a, 'rgba(24,18,10,0.6)'); spot(x, y, s, 0.7, a, `rgb(${v},${v - 6},${v - 18})`); spot(x - s * 0.2, y - s * 0.22, s * 0.55, 0.6, a, `rgba(${v + 18},${v + 15},${v + 4},0.5)`); }
}, true);
/** 세로로 물때가 흐른 거친 비탈면. 가로 8m, 세로 한 장 */
const scarpFace = () => canvasTexture(1024, 512, (g) => {
  const r = rng(56); g.fillStyle = '#c4bda8'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 5200; i++) { const v = r(), s = 2 + r() * 13; g.fillStyle = v < 0.55 ? `rgba(60,54,40,${0.03 + r() * 0.09})` : `rgba(240,234,214,${0.03 + r() * 0.09})`; g.beginPath(); g.ellipse(r() * 1024, r() * 512, s * 0.7, s, r() - 0.5, 0, 7); g.fill(); }
  for (let i = 0; i < 150; i++) { let x = r() * 1024, y = r() * 200 - 60; const w = 2 + r() * 12, e = y + 90 + r() * 420, a = 0.05 + r() * 0.13; g.fillStyle = r() < 0.72 ? `rgba(38,36,26,${a})` : `rgba(236,230,208,${a})`; while (y < e) { g.beginPath(); g.ellipse(x, y, w * (0.6 + r() * 0.5), 12, 0, 0, 7); g.fill(); y += 9; x += (r() - 0.5) * 3 + 0.5; } }
  for (let i = 0; i < 26; i++) { let x = r() * 1024, y = r() * 380; g.strokeStyle = 'rgba(26,22,14,0.55)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.4) * 20; y += r() * 24; g.lineTo(x, y); } g.stroke(); }
}, true);
/** 길섶에 흩어진 마른 잎과 흙. 가로가 띠의 폭, 세로 5m 한 장. 가장자리로 갈수록 성기어 풀이 드러난다 */
const strewnFace = () => canvasTexture(256, 1024, (g) => {
  const r = rng(64), W = 256, H = 1024; g.clearRect(0, 0, W, H); const blob = (x: number, y: number, s: number, k: number, a: number, c: string) => { g.fillStyle = c; for (const o of [-H, 0, H]) if (y + o > -60 && y + o < H + 60) { g.beginPath(); g.ellipse(x, y + o, s, s * k, a, 0, 7); g.fill(); } };
  // 가운데가 구불거리는 흙 얼룩
  for (let i = 0; i < 520; i++) { const y = r() * H, m = W * (0.5 + 0.13 * Math.sin((y / H) * 12.566) + 0.07 * Math.sin((y / H) * 37.7 + 1)), x = m + (r() + r() + r() - 1.5) * W * 0.42, v = r() * 34; blob(x, y, 5 + r() * 16, 0.55 + r() * 0.4, r() * 3, `rgba(${132 + v},${114 + v},${86 + v * 0.8},0.3)`); }
  for (let i = 0; i < 2300; i++) { const y = r() * H, m = W * (0.5 + 0.13 * Math.sin((y / H) * 12.566)), x = m + (r() + r() - 1) * W * 0.52, v = r() * 70; blob(x, y, 1.6 + r() * 4, 0.4, r() * 6.3, r() < 0.2 ? `rgba(${92 + v * 0.6},${112 + v * 0.6},58,0.9)` : `rgba(${122 + v},${98 + v},${62 + v * 0.7},0.9)`); }
}, true);
/** 길섶의 마른 흙(57·59·62·72번). 가로 한 장이 띠의 폭, 세로 6m. 길에서 먼 쪽(u=1) 가장자리는 풀 사이로 흩어진다. leafy 는 낙엽과 마른 풀이 섞인 흙 */
const soilFace = (color: string, leafy: boolean, seed: number) => canvasTexture(512, 1024, (g) => {
  const r = rng(seed), W = 512, H = 1024, c = new THREE.Color(color), rgb = (k: number) => `${[c.r, c.g, c.b].map((v) => Math.round(Math.min(1, v ** (1 / 2.2) * k * 0.74) * 255))}`;
  const blob = (x: number, y: number, s: number, k: number, a: number, f: string) => { g.fillStyle = f; for (const o of [-H, 0, H]) if (y + o > -70 && y + o < H + 70) { g.beginPath(); g.ellipse(x, y + o, s, s * k, a, 0, 7); g.fill(); } };
  g.fillStyle = `rgb(${rgb(1)})`; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) blob(r() * W, r() * H, 6 + r() * 38, 0.5 + r() * 0.4, r() * 3, `rgba(${rgb(0.8 + r() * 0.36)},0.16)`);
  for (let i = 0; i < 16000; i++) blob(r() * W, r() * H, 0.6 + r() * 1.2, 0.8, 0, `rgba(${rgb(0.66 + r() * 0.6)},0.42)`);
  for (let i = 0; i < 70; i++) blob(r() * W, r() * H, 1.4 + r() ** 3 * 3, 0.7, r() * 3, `rgba(${rgb(1.05 + r() * 0.2)},0.8)`);
  for (let i = 0, n = leafy ? 1500 : 160; i < n; i++) { const x = r() ** 0.75 * W, y = r() * H, v = r() * 60; blob(x, y, 1.8 + r() * 4, 0.3 + r() * 0.25, r() * 6.3, r() < 0.25 ? `rgba(${104 + v * 0.5},${112 + v * 0.5},62,0.75)` : `rgba(${128 + v},${104 + v},${68 + v * 0.8},0.8)`); }
  // 가장자리: 먼 쪽은 크게, 길 쪽은 조금 뜯긴다
  g.globalCompositeOperation = 'destination-out'; const wave = (y: number) => 0.8 + 0.07 * Math.sin((y / H) * 12.566) + 0.06 * Math.sin((y / H) * 31.416 + 2);
  for (let y = 0; y < H; y += 2) { const m = wave(y) * W, q = g.createLinearGradient(m, 0, m + W * 0.17, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = q; g.fillRect(m, y, W - m, 2); }
  for (let i = 0; i < 1500; i++) { const y = r() * H, x = (wave(y) + (r() - 0.62) * 0.4) * W; blob(x, y, 2 + r() * 8, 0.3 + r() * 0.4, (r() - 0.5) * 1.4, 'rgba(0,0,0,0.55)'); }
  for (let i = 0; i < 260; i++) blob(r() * 12, r() * H, 3 + r() * 7, 1.4, 0, 'rgba(0,0,0,0.6)');
}, true);
/** 거푸집 콘크리트 옹벽(6·7번): 세로 줄눈, 가로 이음매, 빗물 얼룩, 물 빠짐 구멍. 가로 12m, 세로는 벽 높이 한 장 */
const retainFace = () => canvasTexture(1536, 512, (g) => {
  const r = rng(67), W = 1536, H = 512; g.fillStyle = '#bcb5a2'; g.fillRect(0, 0, W, H); const wrap = (x: number, w: number, f: (x: number) => void) => { for (const o of [-W, 0, W]) if (x + o > -w && x + o < W + w) f(x + o); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.fillStyle = `rgba(${r() < 0.5 ? '96,88,68' : '236,230,212'},${0.05 + r() * 0.1})`; g.fillRect((i * W) / 4, (j * H) / 3, W / 4, H / 3); }
  for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, s = 2 + r() * 18, c = r() < 0.55 ? `rgba(88,80,60,${0.02 + r() * 0.06})` : `rgba(240,235,220,${0.02 + r() * 0.07})`; wrap(x, 30, (u) => { g.fillStyle = c; g.beginPath(); g.ellipse(u, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); }); }
  for (let i = 0; i < 110; i++) { const x = r() * W, w = 3 + r() * 20, e = H * (0.15 + r() ** 1.6 * 0.85), a = 0.1 + r() * 0.24, brown = r() < 0.35; wrap(x, 40, (u) => { const q = g.createLinearGradient(0, 0, 0, e), c = brown ? '120,88,48' : '58,55,46'; q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.6, `rgba(${c},${a * 0.5})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(u - w / 2, 0); g.lineTo(u + w / 2, 0); g.lineTo(u + w * 0.22, e); g.lineTo(u - w * 0.22, e); g.fill(); }); }
  const top = g.createLinearGradient(0, 0, 0, 70); top.addColorStop(0, 'rgba(54,50,40,0.45)'); top.addColorStop(1, 'rgba(54,50,40,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 70);
  for (const y of [H * 0.34, H * 0.67]) { g.fillStyle = 'rgba(48,43,33,0.65)'; g.fillRect(0, y, W, 2.5); g.fillStyle = 'rgba(246,241,226,0.35)'; g.fillRect(0, y + 2.5, W, 2); }
  for (let i = 0; i < 4; i++) { const x = (i * W) / 4 + 2; g.fillStyle = 'rgba(40,36,28,0.75)'; g.fillRect(x, 0, 4, H); g.fillStyle = 'rgba(244,238,222,0.3)'; g.fillRect(x + 4, 0, 2, H); }
  for (let i = 0; i < 16; i++) for (const y of [H * 0.2, H * 0.52, H * 0.84]) { const x = (i + 0.5) * (W / 16); g.fillStyle = 'rgba(38,34,27,0.8)'; g.beginPath(); g.ellipse(x, y, 3, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(70,58,40,0.2)'; g.fillRect(x - 2, y, 4, 40 + r() * 50); }
  g.fillStyle = '#6f6c63'; g.fillRect(W * 0.61, 0, 5, H);
}, true);
const riceFace = () => canvasTexture(256, 256, (g) => {
  const r = rng(8); g.fillStyle = '#42651c'; g.fillRect(0, 0, 256, 256); // 새재 여름 논(world/crops.ts 의 rice)과 같은 초록
  for (let i = 0; i < 5200; i++) { const v = r(); g.strokeStyle = `rgba(${54 + v * 44},${84 + v * 44},${20 + v * 22},0.75)`; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 5 - r() * 11); g.stroke(); }
}, true);

/** 옹벽 위의 가드레일 두 줄 */
function wallRail(route: TerrainField['route'], w: { from: number; to: number; lat: number; h: number }, g: THREE.Group) {
  // 1.0~1.75km 벽 위: 은빛 둥근 기둥에 초록 관 두 줄, 밑에 낮은 콘크리트 턱(2026-06 참고 자료)
  const post = new BeamBatch(), pipe = new BeamBatch(), curb = new BeamBatch(), n = Math.round((w.to - w.from) / 2.5), V = (i: number, h: number) => { const p = route.offset(w.from + ((w.to - w.from) * i) / n, w.lat); return new THREE.Vector3(p.x, p.y + w.h + h, p.z); };
  for (let i = 0; i < n; i++) { post.add(V(i, -0.1), V(i, 0.86), 0.13); for (const h of [0.5, 0.72]) pipe.add(V(i, h), V(i + 1, h), 0.13); curb.add(V(i, 0.04), V(i + 1, 0.04), 0.2); }
  g.add(post.build(new THREE.MeshStandardMaterial({ color: '#a9b3b0', metalness: 0.3, roughness: 0.55 })), pipe.build(new THREE.MeshStandardMaterial({ color: '#5f9276', metalness: 0.2, roughness: 0.5 })), curb.build(new THREE.MeshStandardMaterial({ color: '#a7a69d', roughness: 0.9 })));
}
/** 빨강과 흰색을 번갈아 칠한 송전탑(2·3번). 키와 자리는 두 참고 자료의 각도로 어림했다 */
function pylon(field: TerrainField, w: { from: number; lat: number; h: number; plain?: boolean }, g: THREE.Group) {
  const p = field.route.offset(w.from, w.lat), y = field.height(p.x, p.z), H = w.h, red = new BeamBatch(), white = new BeamBatch(), half = (t: number) => (t < 0.72 ? 5.2 + (1.1 - 5.2) * (t / 0.72) : 1.1 - (t - 0.72) * 2.4), N = 22, at = (i: number, k: number) => { const t = i / N, a = half(t), [x, z] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return new THREE.Vector3(p.x + (x * p.tx - z * p.tz) * a, y + t * H, p.z + (x * p.tz + z * p.tx) * a); };
  for (let i = 0; i < N; i++) { const b = Math.floor(i / 3) % 2 ? white : red; for (let k = 0; k < 4; k++) { b.add(at(i, k), at(i + 1, k), 0.26); b.add(at(i, k), at(i + 1, k + 1), 0.12); b.add(at(i, k + 1), at(i + 1, k), 0.12); b.add(at(i + 1, k), at(i + 1, k + 1), 0.12); } }
  for (const [t, a] of [[0.74, 9], [0.84, 7.5], [0.94, 6]]) for (const e of [-1, 1]) { const tip = new THREE.Vector3(p.x - p.tz * a * e, y + t * H + 0.4, p.z + p.tx * a * e), i = Math.round(t * N); for (let k = 0; k < 4; k++) red.add(at(i, k), tip, 0.13); }
  g.add(red.build(new THREE.MeshStandardMaterial({ color: w.plain ? '#9aa1a3' : '#c2452f', roughness: 0.7 })), white.build(new THREE.MeshStandardMaterial({ color: w.plain ? '#9aa1a3' : '#dcdcd6', roughness: 0.7 })));
}
function rockfall(route: TerrainField['route'], w: RockfallDef, g: THREE.Group) {
  const e = -Math.sign(w.lat), n = Math.round((w.to - w.from) / 3), V = (i: number, l: number, h: number) => { const p = route.offset(w.from + ((w.to - w.from) * i) / n, w.lat + l * e); return new THREE.Vector3(p.x, p.y + h, p.z); }, post = new BeamBatch(), wire = new BeamBatch(), H = w.h, pos: number[] = [], uv: number[] = [], idx: number[] = [], top = 0.42;
  const line = Array.from({ length: n + 1 }, (_, i) => { const s = w.from + ((w.to - w.from) * i) / n, p = route.at(s), q = route.offset(s, w.lat); return { ...p, x: q.x, z: q.z }; }), sec: [number, number][] = [[-0.34, -0.7], [-0.34, 0.92], [0.14, 0.92], [0.14, 0.78], [0.1, 0.76], [0.1, 0.03], [0.5, 0.012]];
  const wall = new THREE.Mesh(sweep(line, e > 0 ? sec : sec.map(([a, b]) => [-a, b] as [number, number]).reverse(), 1, true), weathered(new THREE.MeshStandardMaterial({ color: '#bdb9ad', roughness: 0.95 }), 1.2)); wall.castShadow = wall.receiveShadow = true; if (!w.bare) g.add(wall);
  for (let i = 0; i <= n; i++) {
    post.add(V(i, -0.12, 0.9), V(i, -0.12, 0.9 + H), 0.11); post.add(V(i, -0.12, 0.9 + H), V(i, -0.12 + top, 0.9 + H + 0.42), 0.11);
    for (const [l, h] of [[-0.12, 0.9], [-0.12, 0.9 + H], [-0.12 + top, 0.9 + H + 0.42]]) { const p = V(i, l + 0.02, h); pos.push(p.x, p.y, p.z); uv.push(i * 22, h / 0.14); }
    if (i < n) { for (let k = 0; k < 8; k++) wire.add(V(i, -0.06, 1 + ((H - 0.1) * k) / 7), V(i + 1, -0.06, 1 + ((H - 0.1) * k) / 7), 0.018); wire.add(V(i, -0.12 + top, 1.3 + H), V(i + 1, -0.12 + top, 1.3 + H), 0.018); const a = i * 3; for (const b of [a, a + 1]) idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4); }
  }
  g.add(post.build(new THREE.MeshStandardMaterial({ color: '#b3b8ba', metalness: 0.35, roughness: 0.5 }))); g.add(wire.build(new THREE.MeshStandardMaterial({ color: '#c3c7c6', roughness: 0.6 })));
  const net = new THREE.BufferGeometry(); net.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); net.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); net.setIndex(idx); net.computeVertexNormals();
  g.add(new THREE.Mesh(net, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, map: canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(46,120,92,0.95)'; c.lineWidth = 7; for (const k of [-128, 0, 128]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 128, 128); c.moveTo(k + 128, 0); c.lineTo(k, 128); c.stroke(); } }, true) })));
}

/** land 는 그린 땅의 높이(core/floor). 흙 띠를 땅의 삼각형에 그대로 붙인다 */
export async function buildWorks(pace: Pace, field: TerrainField, land: (x: number, z: number) => number | undefined = () => undefined) {
  const group = new THREE.Group(), route = field.route, list = field.data.def.works ?? []; if (!list.length) return group; group.add(await buildPlaces(pace, field, land));
  if (pace.due) await pace.rest(); const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  if (pace.due) await pace.rest(); const steps = (from: number, to: number) => { const n = Math.max(1, Math.round((to - from) / 4)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); }, along = (way: number[], lat: number): Station[] => way.map((s) => { const p = route.at(s), q = route.offset(s, lat); return { ...p, x: q.x, z: q.z }; }), line = (from: number, to: number, lat: number) => along(steps(from, to), lat);
  if (pace.due) await pace.rest(); const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, ...o });
  if (pace.due) await pace.rest(); let scarp: THREE.Texture | null = null, face: THREE.Material | null = null, bright: THREE.Material | null = null, rice: THREE.Material | null = null, dirt: THREE.Material | null = null, strewn: THREE.Material | null = null, retain: THREE.Material | null = null, pebble: THREE.Material | null = null; const grey = weathered(std({ color: '#5a5a50' }), 1.8), pale = weathered(std({ color: '#74766f' }), 1.8), cap = weathered(std({ color: '#a39781' }), 1.3), lamps: THREE.BufferGeometry[] = [];
  if (pace.due) await pace.rest(); let east: ReturnType<typeof eastBuilder> | null = null; let reach85: ReturnType<typeof reach85Builder> | undefined;
  if (pace.due) await pace.rest(); for (const w of list) { if (pace.due) await pace.rest(); 
    if (w.type === 'reach85') (reach85 ??= reach85Builder(field, group, land)).build(w);
    else if (w.type === 'east') (east ??= eastBuilder(field, group, land)).build(w);
    else if (w.type === 'block-wall') for (let a = w.from; a < w.to - 0.1; a += 120) {
      const p = line(a, Math.min(w.to, a + 120), w.lat), e = -Math.sign(w.lat), g = sweep(p, e > 0 ? [[0, w.h], [0, -0.3]] : [[0, -0.3], [0, w.h]], 1), u = g.attributes.uv, y = g.attributes.position;
      for (let i = 0; i < u.count; i++) { const st = p[Math.floor(i / 2)]; u.setXY(i, (a + (Math.floor(i / 2) * (Math.min(w.to, a + 120) - a)) / (p.length - 1)) / WALL_W, 1 + Math.max(-0.998, (y.getY(i) - st.y - w.h) / w.h)); }
      add(g, w.type === 'block-wall' && w.clean ? (bright ??= std({ map: blockFace(true), side: THREE.DoubleSide })) : (face ??= std({ map: blockFace(), side: THREE.DoubleSide }))); add(sweep(p, [[-e * 0.35, w.h - 0.05], [-e * 0.35, w.h + 0.1], [e * 0.05, w.h + 0.1], [e * 0.05, w.h - 0.05]].map(([l, h]) => [l, h] as [number, number]), 1, true), cap);
    }
    else if (w.type === 'scarp') {
      // 앞에서 보이는 면이 앞면이 되게 바깥에서 안으로 적고, 면을 조금씩 울퉁불퉁하게 한다
      const e = Math.sign(w.lat), n = Math.max(2, Math.round(w.to - w.from)), p = Array.from({ length: n + 1 }, (_, i) => { const s = w.from + ((w.to - w.from) * i) / n, c = route.at(s), q = route.offset(s, 0); return { ...c, x: q.x, z: q.z }; }), M = 7, sec = Array.from({ length: M + 1 }, (_, i) => [w.lat + (e * w.lean * i) / M, -0.4 + ((w.h + 0.4) * i) / M] as [number, number]); if (e < 0) sec.reverse();
      const g = sweep(p, sec, 1), u = g.attributes.uv, y = g.attributes.position;
      for (let i = 0; i < y.count; i++) { const k = Math.floor(i / (M + 1)), j = e < 0 ? M - (i % (M + 1)) : i % (M + 1), c = p[k], b = (Math.sin(k * 0.9 + j * 0.8) * 0.13 + Math.sin(k * 2.3 + j * 1.7) * 0.08) * (j ? 1 : 0.3) * e, end = Math.min(k, n - k); u.setXY(i, k / 8, j / M); y.setX(i, y.getX(i) - c.tz * b); y.setZ(i, y.getZ(i) + c.tx * b); if (j === M) y.setY(i, y.getY(i) - 0.5 * Math.sin(k * 1.1) ** 2 - (end < 3 ? (3 - end) * w.h * 0.17 : 0)); }
      g.computeVertexNormals(); add(g, weathered(std({ map: scarp ??= scarpFace(), color: w.color, side: THREE.DoubleSide }), 1));
    }
    else if (w.type === 'pylon') pylon(field, w, group);
    else if (w.type === 'low-wall' && w.rail) {
      // 얼룩진 옹벽 면과 덮개돌, 벽 아래쪽을 따라가는 가는 관
      wallRail(route, w, group); const p = line(w.from, w.to, w.lat), e = -Math.sign(w.lat), g = sweep(p, e > 0 ? [[0.12, w.h], [0.12, -0.7]] : [[-0.12, -0.7], [-0.12, w.h]], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (w.from + (Math.floor(i / 2) * (w.to - w.from)) / (p.length - 1)) / 12, (i % 2 === 0) === (e > 0) ? 0.998 : 0.002);
      retain ??= std({ map: retainFace(), side: THREE.DoubleSide }); add(g, retain); add(sweep(p, [[-0.2, w.h - 0.02], [-0.2, w.h + 0.14], [0.2, w.h + 0.14], [0.2, w.h - 0.02]], 1, true), cap); add(sweep(p, [[e * 0.12 - 0.03, 1.02], [e * 0.12 - 0.03, 1.08], [e * 0.12 + 0.03, 1.08], [e * 0.12 + 0.03, 1.02]], 1, true), pale);
    }
    else if (w.type === 'stripe') { const o = new THREE.Mesh(sweep(w.round ? everyMetre(steps(w.from, w.to)).map((s) => roundAt(route, s)) : along(fineSlope(route, steps(w.from, w.to)), 0), [[w.lat - w.w / 2, 0.004], [w.lat + w.w / 2, 0.004]], 1), std({ ...(w.wave ? { map: ripple(w.color, w.wave) } : { color: w.color }), polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 })); o.receiveShadow = true; group.add(o);
      if (w.hatch) { const { color, w: b, gap, skew } = w.hatch, L = w.lat - w.w / 2, R = w.lat + w.w / 2, v: number[] = [], ix: number[] = [], clip = (l: number) => Math.min(R, Math.max(L, l));
        for (let l = L - Math.abs(skew); l < R + Math.abs(skew); l += gap) { const k = v.length / 3, q = [[w.from, l], [w.from, l + b], [w.to, l + b + skew], [w.to, l + skew]].map(([s, x]) => { const c = route.offset(s, clip(x)); return [c.x, c.y + 0.006, c.z]; }); v.push(...q.flat()); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
        const m = new THREE.Mesh(g, std({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 })); m.receiveShadow = true; group.add(m); } }
    else if (w.type === 'low-wall') { add(sweep(line(w.from, w.to, w.lat), [[-0.12, -0.7], [-0.12, w.h], [0.12, w.h], [0.12, -0.7]], 1, true), w.color ? weathered(std({ color: w.color }), 1.8) : grey); }
    else if (w.type === 'rockfall') rockfall(route, w, group);
    else if (w.type === 'lamp') {
      const p = route.offset(w.from, w.lat), e = -Math.sign(w.lat), y = Math.abs(w.lat) < 3 ? p.y : field.height(p.x, p.z), m = T(p.x, y - 0.05, p.z, Math.atan2(-p.tx, -p.tz)), c = '#3c4144';
      for (const g of !w.arm ? [cyl(0.09, 0.11, w.h, 12, '#5e5a57', T(0, w.h / 2, 0))] : [cyl(0.055, 0.085, w.h, 10, c, T(0, w.h / 2, 0)), cyl(0.12, 0.14, 0.5, 10, c, T(0, 0.25, 0)), box(w.arm, 0.055, 0.055, c, T((e * w.arm) / 2, w.h + 0.04, 0, 0, 0, e * 0.07)), tint(new THREE.SphereGeometry(1, 18, 10), c, T(e * (w.arm + 0.22), w.h + 0.12, 0, 0, 0, e * 0.07, 0.36, 0.075, 0.15)), tint(new THREE.SphereGeometry(1, 14, 8), '#d9d6c4', T(e * (w.arm + 0.27), w.h + 0.08, 0, 0, 0, e * 0.07, 0.22, 0.05, 0.11)), ...(w.flag ? [cyl(0.018, 0.018, 0.75, 6, c, T(-e * 0.4, w.flag, 0, 0, 0, Math.PI / 2)), cyl(0.018, 0.018, 0.75, 6, c, T(-e * 0.4, w.flag - 1.5, 0, 0, 0, Math.PI / 2))] : [])]) lamps.push(g.applyMatrix4(m));
    } else if (w.type === 'gutter') {
      // 길 쪽부터: 풀 둔덕 끝, 좁은 물길, 얇은 콘크리트 벽, 뒤로 조금씩 높아지는 흙과 돌
      const [a, b] = w.lat, n = Math.ceil((w.to - w.from) / 1), p = Array.from({ length: n + 1 }, (_, i) => { const s = w.from + ((w.to - w.from) * i) / n, c = route.at(s), q = route.offset(s, 0); return { ...c, x: q.x, z: q.z }; }), back = b - 0.62;
      const g = sweep(p, [[a - 0.35, 0.36], [a + 0.05, 0.3], [a + (back - a) * 0.4, 0.12], [back - (back - a) * 0.35, -0.02], [back, -0.12], [back + 0.01, -0.46], [b - 0.1, -0.46], [b - 0.02, -0.16], [b + 0.25, -0.13]].reverse() as [number, number][], 3), y = g.attributes.position, u = g.attributes.uv, lat = [b + 0.25, b - 0.02, b - 0.1, back + 0.01, back, back - (back - a) * 0.35, a + (back - a) * 0.4, a + 0.05, a - 0.35];
      for (let i = 0; i < y.count; i++) { const j = i % 9, k = Math.floor(i / 9); u.setX(i, lat[j] / 3 + (j < 2 ? 0.2 : 0)); if (j > 4 && j < 8) y.setY(i, y.getY(i) + 0.07 * Math.sin(k * 0.9 + j) + 0.05 * Math.sin(k * 2.3 + j * 2)); }
      g.computeVertexNormals(); dirt ??= std({ map: dirtFace(), color: '#a39c8c', side: THREE.DoubleSide }); add(g, dirt); add(sweep(p, [[back, -0.62], [back, 0.04], [back + 0.14, 0.04], [back + 0.14, -0.62]], 1, true), pale);
    } else if (w.type === 'gravel') {
      const [a, b] = w.lat, g = sweep(line(w.from, w.to, 0), [[a, 0.014 + Math.max(0, -a - 2) * 0.03], [b, 0.014 + Math.max(0, b - 2) * 0.012]], 2.2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) * (b - a)) / 2.2); pebble ??= std({ map: gravel(79, [158, 150, 136]), side: THREE.DoubleSide }); add(g, pebble);
    } else if (w.type === 'litter' && !w.solid) {
      // 길에 가까운 쪽 끝을 지키고 폭은 1.1m 까지만
      const e = Math.sign(w.lat[0] + w.lat[1]), near = Math.min(...w.lat.map(Math.abs)), wide = Math.min(1.1, Math.abs(w.lat[1] - w.lat[0])), a = e < 0 ? -near - wide : near, b = a + wide, g = sweep(line(w.from, w.to, 0), [[b, 0.02], [a, 0.03]].map(([l, h]) => [l, h + 0.02] as [number, number]), 5), u = g.attributes.uv, v = g.attributes.position; for (let i = 0; i < u.count; i++) { u.setX(i, i % 2); v.setY(i, field.height(v.getX(i), v.getZ(i)) + 0.022); } // 땅에 붙인다. 길 높이로 두면 땅에서 한 뼘 뜬다
      strewn ??= std({ map: strewnFace(), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const o = new THREE.Mesh(g, strewn); o.receiveShadow = true; group.add(o);
    } else if (w.type === 'litter') {
      // 길에 가까운 쪽이 u=0. 땅에 붙인다
      const [near, wide] = Math.abs(w.lat[0]) < Math.abs(w.lat[1]) ? w.lat : [w.lat[1], w.lat[0]], nl = Math.ceil(Math.abs(wide - near) / 0.3), ns = Math.ceil((w.to - w.from) / 0.5), pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= ns; i++) for (let j = 0; j <= nl; j++) { const s = w.from + ((w.to - w.from) * i) / ns, p = route.offset(s, near + ((wide - near) * j) / nl); pos.push(p.x, (land(p.x, p.z) ?? field.height(p.x, p.z)) + 0.008, p.z); uv.push(j / nl, (s - w.from) / 6); if (i < ns && j < nl) { const a = i * (nl + 1) + j, b = a + nl + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
      if (near > wide) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const o = new THREE.Mesh(g, std({ map: soilFace(w.color ?? '#c9b48e', !!w.leafy, 90 + Math.round(w.from) % 97), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); o.receiveShadow = true; group.add(o);
    } else if (w.type === 'rice') {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [], at = (s: number, l: number, h: number) => { const q = route.offset(s, l); pos.push(q.x, field.height(q.x, q.z) + h, q.z); uv.push(s / 2.2, h ? l / 2.2 : l / 2.2 + 0.3); };
      for (const [from, to, a0, b0, a1, b1] of w.cells?.map(([p, q, ...l]) => [w.from + p, w.from + q, ...l]) ?? [[w.from, w.to, ...(w.lat as [number, number]), ...(w.lat as [number, number])]]) {
        const ns = Math.ceil((to - from) / 4), nl = Math.ceil(Math.max(b0 - a0, b1 - a1) / 4), base = pos.length / 3;
        for (let i = 0; i <= ns; i++) { const s = from + ((to - from) * i) / ns, a = a0 + ((a1 - a0) * i) / ns, b = b0 + ((b1 - b0) * i) / ns; for (let j = -1; j <= nl + 1; j++) at(s, a + ((b - a) * Math.min(nl, Math.max(0, j))) / nl, j < 0 || j > nl || (!w.cells && (!i || i === ns)) ? 0 : w.h); }
        const k = nl + 3; for (let i = 0; i < ns; i++) for (let j = 0; j < k - 1; j++) { const q = base + i * k + j; idx.push(q, q + 1, q + k, q + 1, q + k + 1, q + k); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); rice ??= std({ map: riceFace(), side: THREE.DoubleSide }); add(g, rice);
    }
  }
  if (pace.due) await pace.rest(); east?.flush(); reach85?.flush();
  if (pace.due) await pace.rest(); if (lamps.length) add(merge(lamps), std({ vertexColors: true, roughness: 0.7 }));
  return group;
}
