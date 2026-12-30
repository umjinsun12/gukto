import * as THREE from 'three';
import { LEPORTS_O as O, FIELD, onField, PARK, STAND, TENNIS, LOOSE, TURF, YARDS, type P2 } from '../sections/namhangang-leports';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 양평 개군레포츠공원의 바닥과 울타리. 자리는 sections/namhangang-leports.ts 의 설명대로 참고 자료에서 쟀다. 울타리와 조명탑의 높이는 2015-07 참고 자료를 보고 어림했다.
 *  지붕이 있는 것(관람석 천막, 산책로 천막, 더그아웃, 실내 경기장)은 건물 모형에 맡긴다 */
const WHITE = '#c9cac2';
function paintGround(g: CanvasRenderingContext2D) {
  const poly = (p: P2[], fill?: string) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
  const line = (p: P2[], w: number, c: string, close = false) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const rr = (x0: number, y0: number, x1: number, y1: number, r: number) => { g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); };
  /** 보도블록 길: 가로 줄무늬가 gap 마다 */
  const walk = (p: P2[], w: number, c: string, band?: string, gap = 3.4) => { g.lineJoin = 'round'; line(p, w + 0.5, '#8f8b80'); line(p, w, c); if (!band) return; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = gap; s < L; s += gap) line([[a[0] + t[0] * s - t[1] * w / 2, a[1] + t[1] * s + t[0] * w / 2], [a[0] + t[0] * s + t[1] * w / 2, a[1] + t[1] * s - t[0] * w / 2]], 0.5, band); } };
  g.lineCap = 'butt';
  // 빈터와 산책로
  poly(LOOSE, '#8b826c'); g.save(); g.clip(); g.lineCap = 'round'; const q = rng(19); for (let i = 0; i < 90; i++) { const x = -56 + q() * 100, y = -50 + q() * 62, l = 3 + q() * 9; line([[x, y], [x + l * 0.93, y - l * 0.36]], 0.3 + q() * 0.7, q() < 0.6 ? 'rgba(178,168,142,0.28)' : 'rgba(104,98,80,0.25)'); } g.restore(); g.lineCap = 'butt';
  g.beginPath(); g.ellipse(30, -31, 9.5, 9.5, 0, 0, 7); g.fillStyle = '#56633a'; g.fill();
  // 잔디 구장 옆 콘크리트 보도와 붉은 블록 바닥, 체육관 뒤 길, 매점 앞 바닥
  line([[3, 10], [12, 33]], 3.2, '#86857a'); line([[28, 38], [36, 47], [45, 66]], 3, '#807d6c'); const brick = (p: P2[], step: number) => { g.save(); poly(p, '#8d5847'); g.clip(); for (let k = -40; k < 40; k++) { const [x, y] = p[0]; line([[x - 40, y + k * step - 15], [x + 40, y + k * step + 15]], 0.12, '#a89383'); line([[x + k * step - 15, y + 40], [x + k * step + 15, y - 40]], 0.12, '#a89383'); } g.restore(); };
  brick([[11, 33], [16, 33], [30, 39], [16, 44.5]], 1.5); brick([[7, -151], [15, -155], [22, -136], [14, -133]], 1.5); line([[-39, 30], [1, 16]], 1.4, '#675c4c'); line([[-25, 63], [16, 47]], 1, '#66362d');
  line([[123, 8.5], [146, 10.5]], 3, '#75775f'); g.beginPath(); g.arc(107.5, 6, 14.5, 0, 7); g.lineWidth = 0.6; g.strokeStyle = '#4f5a38'; g.stroke();
  walk([[-3, -179], [22, -118], [58, -20]], 6.4, '#a3957a', '#7f8074'); walk([[47, -6], [0, 9], [-50, 26]], 5.2, '#a08456'); walk([[64, 2], [80, 44]], 9, '#a3957a', '#7f8074'); walk([[74, -8], [112, -31], [150, -48]], 2.2, '#8f8467'); walk([[122, -4], [150, -46]], 1.6, '#75775f'); walk([[80, 47], [100, 46], [120, 41], [147, 30]], 4.4, '#aaa595');
  g.beginPath(); g.arc(60, -8.5, 14.5, 0, 7); g.fillStyle = '#9c927b'; g.fill(); for (const r of [4, 7.5, 11]) { g.beginPath(); g.arc(60, -8.5, r, 0, 7); g.lineWidth = 0.5; g.strokeStyle = '#7d7a6b'; g.stroke(); }
  // 축구장과 달리기 길
  g.save(); g.translate(FIELD.u, FIELD.v); g.rotate(FIELD.a);
  rr(-90.5, -49.8, 86.8, 47.6, 43); g.fillStyle = '#5f5442'; g.fill(); for (let k = 0; k < 4; k++) { const o = 0.6 + k * 1.05; rr(-90.5 + o, -49.8 + o, 86.8 - o, 47.6 - o, 43 - o); g.lineWidth = 0.3; g.strokeStyle = k % 2 ? '#8b7f68' : '#443c30'; g.stroke(); }
  rr(-86, -45.2, 82.2, 46, 40); g.fillStyle = '#7f8273'; g.fill(); poly([[-66, 42.5], [62, 42.5], [62, 53.5], [-66, 53.5]], '#928d7d'); poly([[-40, -51.5], [34, -51.5], [34, -43.5], [-40, -43.5]], '#928d7d');
  g.fillStyle = '#8c4538'; g.fillRect(-72.5, 31, 140, 11.6); rr(-85, -43.6, 80.2, 42.6, 43.1); g.fill();
  for (let k = 0; k <= 4; k++) { const o = 0.1 + k * 1.22; rr(-85 + o, -43.6 + o, 80.2 - o, 42.6 - o, 43.1 - o); g.lineWidth = 0.1; g.strokeStyle = '#c2aaa0'; g.stroke(); } for (let k = 0; k <= 4; k++) line([[-72.5, 42.5 - k * 1.22], [67.5, 42.5 - k * 1.22]], 0.1, '#c2aaa0');
  rr(-80, -38.6, 75.2, 37.6, 38.1); g.fillStyle = '#6f95a5'; g.fill(); g.save(); g.clip(); g.fillStyle = '#2f5844'; g.fillRect(-58, -39, 110.5, 77); for (let x = -55; x < 50; x += 10) { g.fillStyle = '#38644b'; g.fillRect(x, -34, 5, 67.6); }
  g.strokeStyle = WHITE; g.lineWidth = 0.14; g.strokeRect(-55, -34, 105, 67.6); line([[-2.5, -34], [-2.5, 33.6]], 0.14, WHITE); const M = -0.2; g.beginPath(); g.arc(-2.5, M, 9.15, 0, 7); g.stroke();
  for (const [x, d] of [[-55, 1], [50, -1]]) { g.strokeRect(Math.min(x, x + 16.5 * d), M - 20.15, 16.5, 40.3); g.strokeRect(Math.min(x, x + 5.5 * d), M - 9.15, 5.5, 18.3); g.beginPath(); const q = Math.acos(5.5 / 9.15); if (d > 0) g.arc(x + 11, M, 9.15, -q, q); else g.arc(x - 11, M, 9.15, Math.PI - q, Math.PI + q); g.stroke(); }
  g.fillStyle = '#4f8468'; g.fillRect(54.6, -14.4, 14.4, 28); g.strokeRect(55, -14, 13.6, 27.2); line([[55, -0.4], [68.6, -0.4]], 0.12, WHITE); for (const y of [-12.4, 11.6]) { g.beginPath(); g.arc(61.8, y, 6.2, y < 0 ? 0 : Math.PI, y < 0 ? Math.PI : 0); g.stroke(); } g.beginPath(); g.arc(61.8, -0.4, 1.8, 0, 7); g.stroke();
  g.restore(); g.restore();
  // 야구장
  g.save(); poly(PARK, '#2b5441'); g.clip(); line(PARK.slice(0, 17), 20, '#85412f'); line([[29, -120], [66, -33]], 1.7, '#85412f'); line([[152, -67], [66, -33]], 1.7, '#85412f');
  g.save(); poly([[66, -33], [152, -67], [152, -145], [29, -120]]); g.clip(); g.beginPath(); g.arc(76, -52, 25.5, 0, 7); g.fillStyle = '#85412f'; g.fill(); poly([[58.5, -57.5], [80, -66], [88.5, -46.5], [67, -36]], '#2f5a45'); g.restore();
  line([[30, -118], [66, -33]], 0.14, WHITE); line([[151, -66.7], [66, -33]], 0.14, WHITE); for (const [x, y, r] of [[73, -49, 2.7], [66, -33, 4.4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#978060'; g.fill(); } g.restore();
  // 놀이터
  g.beginPath(); g.ellipse(97, 28, 11.5, 9, -0.1, 0, 7); g.ellipse(108, 27, 8, 7.5, 0, 0, 7); g.fillStyle = '#87a3a3'; g.fill(); g.beginPath(); g.ellipse(117, 27, 9, 7.4, -0.1, 0, 7); g.fillStyle = '#2f7583'; g.fill(); [['#b9703a', 7], ['#c3a254', 5.6], ['#5e9a70', 4.2], ['#a9c0bd', 2.8]].forEach(([c, r]) => { g.beginPath(); g.arc(112, 33, r as number, Math.PI, Math.PI * 1.95); g.lineTo(112, 33); g.fillStyle = c as string; g.fill(); });
  // 광장과 주차장
  poly([[80, 49], [100, 48], [121, 44], [128, 58], [122, 60], [110, 69], [105, 92], [95, 92], [82, 60]], '#a3957a'); g.save(); g.clip(); for (let k = 0; k < 14; k++) line([[70 + k * 1.3, 48 + k * 4], [140 + k * 1.3, 24 + k * 4]], 0.5, '#7f8074'); g.restore();
  const lot = '#5f6263'; poly([[112, 69], [122, 60.5], [127, 60], [138, 84], [134, 122], [130.5, 152], [139, 163], [139, 171], [120, 172], [96, 168], [82, 158], [72, 141], [64, 113], [72, 112], [77, 120], [101, 113], [107, 92]], lot);
  poly([[84, 150], [97, 146], [102, 152], [112, 160], [98, 161]], '#4c5e34'); poly([[114, 152], [119.5, 152], [124.5, 84], [120, 78.5], [115.5, 82]], '#4c5e34'); g.lineJoin = 'round'; line([[114, 152], [119.5, 152], [124.5, 84], [120, 78.5], [115.5, 82]], 0.25, '#a9a698', true);
  for (let i = 0; i <= 24; i++) { const t = i / 24, x0 = 115.4 - 1.6 * t, y = 86 + 64 * t, x1 = 124.2 - 4.7 * t; line([[x0, y], [x0 - 5, y - 0.6]], 0.12, WHITE); line([[x1, y], [x1 + 5, y + 0.4]], 0.12, WHITE); }
  for (let i = 0; i <= 8; i++) { const t = i / 8; line([[127.5 + 10 * t, 62 + 22 * t], [123 + 10 * t, 64.4 + 22 * t]], 0.12, WHITE); } for (const y of [122, 134]) for (let i = 0; i <= 9; i++) line([[78 + i * 2.5, y - i * 0.9], [79.8 + i * 2.5, y + 5 - i * 0.9]], 0.12, WHITE);
  // 온실과 카페 둘레
  poly(YARDS.grey, '#6a6e6d'); poly(YARDS.lawn, '#6d6f47'); poly(YARDS.soil, '#84745a'); poly(YARDS.cream, '#9a896b'); poly(YARDS.garden, '#7b7159'); poly(YARDS.sand, '#908e80'); poly(YARDS.lane, '#44494b'); poly(YARDS.lot, '#44494b');
  const Q = (x: number, y: number): P2 => [x + 25, y + 205]; line([Q(18.5, -20), Q(29, -24), Q(54, -34.5)], 1.7, '#7a4039'); line(YARDS.soil, 0.2, '#a9a698', true); line([Q(30, -24), Q(47, -31)], 0.2, '#a9a698');
  const bays = (a: P2, b: P2, d: P2, n: number, blue = -1) => { const at = (i: number, k: number): P2 => Q(a[0] + ((b[0] - a[0]) * i) / n + d[0] * k, a[1] + ((b[1] - a[1]) * i) / n + d[1] * k); if (blue >= 0) poly([at(blue, 0), at(blue + 1, 0), at(blue + 1, 1), at(blue, 1)], '#4d80ad'); for (let i = 0; i <= n; i++) line([at(i, 0), at(i, 1)], 0.12, WHITE); line([at(0, 0), at(n, 0)], 0.12, WHITE); line([at(0, 1), at(n, 1)], 0.12, WHITE); };
  bays([7, -21.5], [21, -28], [-2.4, -5.2], 6, 2); bays([32.5, -21], [45.5, 2.6], [4.8, -2.6], 9, 0); bays([42.4, -26.5], [53.2, -12], [4.6, -3.2], 7);
  // 테니스장과 인조 잔디 운동장
  poly(TURF, '#5d6d54'); line(TURF, 0.15, '#a9ae9c', true); poly(TENNIS, '#a37256');
  g.save(); g.translate(8, 72); g.rotate(Math.atan2(-21, 59)); for (const x of [-20, 0, 20]) { g.fillStyle = '#76876b'; g.fillRect(x - 6.2, -13, 12.4, 26); g.strokeStyle = WHITE; g.lineWidth = 0.1; g.strokeRect(x - 5.5, -11.9, 11, 23.8); g.strokeRect(x - 4.1, -11.9, 8.2, 23.8); line([[x - 4.1, -6.4], [x + 4.1, -6.4]], 0.1, WHITE); line([[x - 4.1, 6.4], [x + 4.1, 6.4]], 0.1, WHITE); line([[x, -6.4], [x, 6.4]], 0.1, WHITE); line([[x - 6.4, 0], [x + 6.4, 0]], 0.12, '#3c443c'); } g.restore();
}
/** 참고 자료의 바닥을 넉 장으로 나눠 땅에 깐다. 그리지 않은 자리는 비어 풀밭이 보인다 */
const TILES = [[-130, -215, 150, 195], [20, -215, 150, 195], [-130, -20, 150, 195], [20, -20, 150, 195], [0, 175, 105, 70]], PX = 8.4;

export function buildLeports(field: TerrainField, group: THREE.Group, land: (x: number, z: number) => number | undefined) {
  const at = (u: number, v: number, h = 0) => { const x = O[0] + u, z = O[1] + v; const y = field.height(x, z); return new THREE.Vector3(x, (land(x, z) ?? y) + h, z); };
  for (const [u0, v0, W, H] of TILES) {
    let ink = new Uint8ClampedArray(), iw = 0;
    const map = canvasTexture(Math.round(W * PX), Math.round(H * PX), (g) => {
      g.save(); g.scale(PX, PX); g.translate(-u0, -v0); paintGround(g); g.restore();
      iw = g.canvas.width; ink = g.getImageData(0, 0, iw, g.canvas.height).data;
    });
    // 칠한 데가 있는 칸만 만든다. 땅이 꺾이는 길 가까이는 칸을 0.5m 로 나눈다
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], drawn = (x0: number, y0: number, d: number) => { const e = Math.min(H, y0 + d) * PX, f = Math.min(W, x0 + d) * PX; for (let y = Math.floor(y0 * PX); y < e; y += 2) for (let x = Math.floor(x0 * PX); x < f; x += 2) if (ink[(y * iw + x) * 4 + 3] > 100) return true; return false; };
    const cell = (x: number, y: number, d: number) => { if (!drawn(x, y, d)) return; const k = pos.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = at(u0 + x + a * d, v0 + y + b * d, d < 1 ? 0.01 : 0.022); pos.push(p.x, p.y, p.z); uv.push((x + a * d) / W, 1 - (y + b * d) / H); } idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); };
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { if (!field.route.nearest(O[0] + u0 + x + 1.5, O[1] + v0 + y + 1.5, 12)) cell(x, y, 3); else for (let b = 0; b < 3; b += 0.5) for (let a = 0; a < 3; a += 0.5) cell(x + a, y + b, 0.5); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, weathered(new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0.35)); o.receiveShadow = true; group.add(o);
  }
  const steel = new BeamBatch(), green = new BeamBatch(), white = new BeamBatch(), lamp = new BeamBatch(), cloth: number[] = [];
  /** 점을 잇는 울타리: gap 마다 기둥, 위와 아래 가로대, 땅에서 pad 까지의 초록 천 */
  const fence = (pts: P2[], b: BeamBatch, h: number, gap: number, bars: number[], pad = 0, w = 0.07) => { for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / gap)), q = (k: number, y: number) => at(a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n, y); for (let k = 0; k < n; k++) { b.add(q(k, -0.2), q(k, h), w); for (const y of bars) b.add(q(k, y), q(k + 1, y), w * 0.6); if (pad) { const [A, B, C, D] = [q(k, 0.05), q(k + 1, 0.05), q(k + 1, pad), q(k, pad)]; for (const p of [A, B, C, A, C, D]) cloth.push(p.x, p.y, p.z); } } } };
  const F = (p: P2[]) => p.map(([x, y]) => onField(x, y));
  // 참고 자료(2015-07): 야구장은 연두 기둥에 짙은 초록 천을 두른 2.4m 울타리, 테니스장은 회색 기둥 4.2m 에 아래쪽만 초록 천
  fence([...PARK, PARK[0]], green, 2.4, 3, [1.3, 2.35], 1.3); fence([[-32, 63], [-15, 105], [46, 83], [33, 39], [-32, 63]], steel, 4.2, 3.2, [0.1, 2.1, 4.15], 2.1, 0.1); fence([[-43, 32], [-32, 62]], steel, 4.2, 3.2, [0.1, 4.15], 2.1, 0.1);
  // 관람석 바깥 난간
  fence([...STAND, STAND[0]], steel, 1.0, 2.2, [0.35, 0.65, 1.0], 0, 0.06);
  // 골대와 조명탑. 조명탑 자리는 참고 자료, 높이 17m 는 어림
  for (const [x, d] of [[-55, -1], [50, 1]]) { const q = (y: number, h: number, o = 0) => { const [u, v] = onField(x + o * d, y - 0.2); return at(u, v, h); }; for (const y of [-3.66, 3.66]) { white.add(q(y, 0), q(y, 2.44), 0.12); white.add(q(y, 2.44), q(y, 0, 1.9), 0.05); } white.add(q(-3.66, 2.44), q(3.66, 2.44), 0.12); white.add(q(-3.66, 0.05, 1.9), q(3.66, 0.05, 1.9), 0.05); }
  const masts: P2[] = [...F([[-45, -53.5], [36, -53.5]]), [-101.5, -130.5], [-70.5, -55], [57, -147], [145.9, -105], [44, -40], [97, -31]];
  for (const [u, v] of masts) { steel.add(at(u, v, -0.3), at(u, v, 17), 0.32); for (const y of [15.6, 16.6]) { steel.add(at(u - 1.5, v, y), at(u + 1.5, v, y), 0.1); for (const x of [-1.2, -0.4, 0.4, 1.2]) lamp.add(at(u + x, v - 0.1, y + 0.35), at(u + x, v + 0.3, y + 0.35), 0.55, 0.5); } }
  const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => weathered(new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o }), 0.5);
  for (const [b, c] of [[steel, '#8f9797'], [green, '#4f8a55'], [white, '#d8d9d5'], [lamp, '#6f7678']] as const) { const o = b.build(std(c)); o.castShadow = o.receiveShadow = true; group.add(o); }
  const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(cloth, 3)); c.computeVertexNormals(); const o = new THREE.Mesh(c, std('#23573f', { side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; group.add(o);
}
