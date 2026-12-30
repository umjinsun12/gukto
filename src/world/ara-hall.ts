import * as THREE from 'three';
import { rng } from '../core/math';
import type { PropTools } from './canal';
import { BeamBatch } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 아라 13.56~13.60km 오른쪽, 기둥 위에 올린 초록 지붕 건물. 아래는 길 옆으로 트인 통로, 위는 유리 앞면과 난간을 두른 바깥 자리다.
 *  바닥꼴과 흰 양산은 최근 참고 자료, 앞쪽 높이는 2015-07 참고 자료, 찻길 쪽 벽돌벽은 2026-08 참고 자료에서 쟀다. 바깥 자리와 맞닿은 앞벽, 동쪽 벽은 어림이다.
 *  실제 노선은 여기서 왼쪽으로 비켜 가므로 기둥이 길에 걸리지 않게 남쪽으로 3m 옮겨 앉혔다. 이름과 간판은 넣지 않는다 */
const SHIFT = 3;
type Rect = [x0: number, x1: number, z0: number, z1: number];

const bricks = () => { const t = canvasTexture(512, 512, (g) => {
  const r = rng(1356); g.fillStyle = '#93857a'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++) for (let i = -1; i < 8; i++) { const l = 27 + r() * 10; g.fillStyle = `hsl(${8 + r() * 10} ${26 + r() * 12}% ${l}%)`; g.fillRect(i * 64 + (k % 2) * 32 + 3, k * 32 + 3, 58, 26); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** 통로 안쪽 가림판: 흰 바탕에 푸른 물결과 가는 줄. 글자와 그림은 뺐다 */
const waves = () => { const t = canvasTexture(1024, 256, (g) => {
  g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#6f93b6'; for (let y = 30; y < 256; y += 34) g.fillRect(0, y, 1024, 4);
  const band = (c: string, a: number, b: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, a); g.bezierCurveTo(300, a - 20, 620, b + 120, 1024, b); g.lineTo(1024, 0); g.lineTo(0, 0); g.fill(); };
  band('#3b5f9c', 158, 24); band('#7ea6cf', 140, 10);
}); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

export function greenHall({ group, floor }: PropTools, s: number) {
  const y0 = floor(s, 0), out = new Map<string, { p: number[]; u: number[] }>();
  const bin = (c: string) => { let b = out.get(c); if (!b) out.set(c, (b = { p: [], u: [] })); return b; };
  /** 아래 네모와 위 네모를 잇는 덩이. 둘이 같으면 상자다. skip 은 그리지 않는 면(t 위, b 아래, n s e w) */
  const block = (c: string, a: Rect, h0: number, b: Rect, h1: number, skip = '', scale = 1) => {
    const o = bin(c), P = (r: Rect, i: number, k: number, h: number) => [r[i], y0 + h, r[2 + k] + SHIFT, h], [A, B, C, D] = [P(a, 0, 0, h0), P(a, 1, 0, h0), P(a, 1, 1, h0), P(a, 0, 1, h0)], [E, F, G, H] = [P(b, 0, 0, h1), P(b, 1, 0, h1), P(b, 1, 1, h1), P(b, 0, 1, h1)];
    const face = (k: string, u: (q: number[]) => [number, number], ...q: number[][]) => { if (skip.includes(k)) return; for (const i of [0, 1, 2, 0, 2, 3]) { o.p.push(q[i][0], q[i][1], q[i][2]); const [x, y] = u(q[i]); o.u.push(x / scale, y / scale); } };
    face('e', (q) => [q[2], q[3]], C, B, F, G); face('w', (q) => [q[2], q[3]], A, D, H, E); face('s', (q) => [q[0], q[3]], D, C, G, H); face('n', (q) => [q[0], q[3]], B, A, E, F); face('t', (q) => [q[0], q[2]], H, G, F, E); face('b', (q) => [q[0], q[2]], A, B, C, D);
  };
  const box = (c: string, x0: number, x1: number, z0: number, z1: number, h0: number, h1: number, skip = '', scale = 1) => { const r: Rect = [x0, x1, z0, z1]; block(c, r, h0, r, h1, skip, scale); };
  const at = (x: number, h: number, z: number) => new THREE.Vector3(x, y0 + h, z + SHIFT), bars = new Map<string, BeamBatch>(), bar = (c: string, x0: number, a0: number, z0: number, x1: number, a1: number, z1: number, w: number, h = w) => { let b = bars.get(c); if (!b) bars.set(c, (b = new BeamBatch())); b.add(at(x0, a0, z0), at(x1, a1, z1), w, h); };
  const W0 = 3582.3, W1 = 3621, T0 = 167, T1 = 172.5, X0 = 3581.2, X1 = 3621.4, S1 = 182, WHITE = '#cfd0ca', WOOD = '#7d5030', STEEL = '#c9ccc8', GREEN = '#2f7055';

  // 통로: 1m 깊이의 흰 기둥 여섯, 들보, 바깥 자리의 판과 갈색 나무 띠
  const cols = Array.from({ length: 6 }, (_, i) => W0 + 0.35 + (i * (W1 - W0 - 0.7)) / 5);
  for (const x of cols) { box(WHITE, x - 0.27, x + 0.27, T0 + 0.1, T0 + 1.1, -0.4, 3.75, 'tb'); box(WHITE, x - 0.16, x + 0.16, T0 + 0.1, T1, 3.7, 4.22, 't'); }
  box(WHITE, W0 + 0.12, W1 - 0.12, T0 + 0.12, T0 + 0.45, 3.72, 4.22, 't'); box('#a9aaa5', W0, W1, T0, T1, 4.2, 4.3, 't'); box('#a08e79', W0, W1, T0, T1, 4.6, 4.7, 'b'); box(WOOD, W0 - 0.06, W1 + 0.06, T0 - 0.06, T1, 4.18, 4.76, 'tbs');
  for (const x of cols.slice(0, 5)) bar('#b8ab86', x, 3.45, T0 + 3.1, x + (W1 - W0 - 0.7) / 5, 3.45, T0 + 3.1, 0.09);
  // 안쪽 가림판과 그 위의 가로살, 드나드는 문. 뒤는 어두운 속
  box('#25282a', X0 + 0.1, X1 - 0.1, T1 + 0.5, T1 + 0.6, -0.3, 4.3, 'tbs');
  for (const [a, b] of [[X0 + 0.1, 3611.3], [3615.5, X1 - 0.1]]) { box('waves', a, b, T1, T1 + 0.06, 0.12, 2.6, 'b', 1); for (let h = 2.8; h < 4.2; h += 0.24) bar(STEEL, a, h, T1 + 0.03, b, h, T1 + 0.03, 0.05); for (let x = a; x <= b; x += 2.4) bar(STEEL, x, 0, T1 + 0.08, x, 4.2, T1 + 0.08, 0.07); }
  for (const x of [3611.3, 3615.5]) bar(STEEL, x, -0.1, T1, x, 3.1, T1, 0.1); for (let h = 2.3; h < 4.2; h += 0.24) bar(STEEL, 3611.3, h, T1 + 0.03, 3615.5, h, T1 + 0.03, 0.05); for (let h = 0.2; h < 2.3; h += 0.2) { bar(STEEL, 3611.3, h, T1, 3612.2, h, T1, 0.045); bar(STEEL, 3614.4, h, T1, 3615.5, h, T1, 0.045); }
  // 서쪽 옹벽은 푸른 판, 나머지 아래층은 콘크리트
  box('#5b83b5', X0 - 0.06, X0 + 0.2, T1, 180.2, -0.3, 3.05, 'be'); box('#e2e6e8', X0 - 0.08, X0 + 0.2, T1, 180.2, 0.02, 0.16, 'be'); for (const h of [3.2, 3.42]) bar(STEEL, X0 - 0.02, h, T1, X0 - 0.02, h, 180.2, 0.05); box('#26292a', X0 + 0.3, X0 + 0.4, T1, S1, 3, 4.3, 'tbse');
  box('#a5a49c', X0 + 0.02, X1 - 0.02, T1 + 0.6, S1 - 0.06, -0.4, 4.3, 'tbn');

  // 위층: 서쪽 유리 앞면(네 칸)과 갈색 기둥, 바깥 자리 쪽 유리와 흰 기둥, 찻길 쪽 벽돌
  box(WOOD, X0 - 0.12, X0 + 0.3, T1 - 0.05, S1 - 1.7, 3.55, 4.4, 'e'); for (const z of [T1 - 0.05, 179.6]) box(WOOD, X0 - 0.12, X0 + 0.5, z, z + 0.72, 4.4, 7.3, 'tb');
  box('glass', X0 + 0.06, X0 + 0.12, T1 + 0.6, 179.7, 4.4, 7.2, 'tbse'); for (let i = 0; i <= 4; i++) { const z = T1 + 0.72 + (i * 6.35) / 4; bar(WHITE, X0 + 0.02, 4.4, z, X0 + 0.02, 7.2, z, 0.09, 0.07); } for (const h of [4.46, 5.3, 6.6]) bar(WHITE, X0 + 0.02, h, T1 + 0.7, X0 + 0.02, h, 179.6, 0.07);
  box('glass', X0 + 0.5, X1 - 0.4, T1 + 0.1, T1 + 0.16, 4.7, 7.2, 'tbs'); for (let x = X0 + 0.6, i = 0; x < X1 - 0.2; x += 2.02, i++) if (i % 4) bar(WHITE, x, 4.7, T1 + 0.06, x, 7.2, T1 + 0.06, 0.08); else box(WHITE, x - 0.2, x + 0.2, T1 - 0.02, T1 + 0.3, 4.7, 7.2, 'tb'); for (const h of [4.8, 6.75]) bar(WHITE, X0 + 0.5, h, T1 + 0.06, X1 - 0.4, h, T1 + 0.06, 0.08);
  box('brick', X0, X0 + 0.3, S1 - 1.7, S1, 0, 7.2, 'tb', 1.15); box('brick', X0, X1, S1 - 0.3, S1, 0, 7.2, 'tb', 1.15); box('brick', X1 - 0.3, X1, T1 + 0.1, S1, 4.3, 7.2, 'tb', 1.15);
  // 찻길 쪽으로 나온 두 채: 벽돌벽과 흰 난간벽, 그 사이는 드나드는 마당
  for (const [a, b, d] of [[3587, 3594.5, 184.8], [3608.5, 3620, 187]]) { box('brick', a, b, S1, d, 0, 6.5, 'tbn', 1.15); box('#8f9698', a - 0.08, b + 0.08, S1, d + 0.08, 6.45, 6.75, 'n'); box(WHITE, a, b, S1, d, 6.75, 7, 'tbn'); for (const x of [a + 1, a + 4.4]) { box('#1f2526', x, x + 2.3, d, d + 0.03, 4.6, 5.25, 'n'); bar('#4b5152', x, 4.6, d + 0.04, x + 2.3, 4.6, d + 0.04, 0.07); bar('#4b5152', x, 5.25, d + 0.04, x + 2.3, 5.25, d + 0.04, 0.07); } }
  for (const [x, w, h0, h1] of [[3582.6, 0.5, 4.6, 5.3], [3596.4, 2.2, 4.6, 5.3], [3600.2, 2, 3, 5.4], [3604.2, 3, 4.6, 5.3]]) box('#1f2526', x, x + w, S1, S1 + 0.03, h0, h1, 'n');

  // 지붕: 처마 밑이 비스듬히 올라가며 바깥으로 내민다. 동서로 난 골
  block('#8d979a', [X0 - 0.05, X1 + 0.05, T1 - 0.05, S1 + 0.05], 7.1, [X0 - 0.15, X1 + 0.15, T1 - 0.15, S1 + 0.12], 7.35, 'tb'); block(GREEN, [X0 - 0.15, X1 + 0.15, T1 - 0.15, S1 + 0.12], 7.35, [X0 - 1.3, X1 + 1.1, T1 - 0.5, S1 + 0.3], 8.6, 'tb');
  { const r: Rect = [X0 - 1.3, X1 + 1.1, T1 - 0.5, S1 + 0.3]; block('#5a937c', r, 8.6, [r[0] + 0.05, r[1] - 0.05, r[2] + 0.05, r[3] - 0.05], 8.68, 'b'); for (let z = r[2] + 0.4; z < r[3]; z += 0.46) bar('#477c67', r[0] + 0.05, 8.69, z, r[1] - 0.05, 8.69, z, 0.045, 0.05); box('#6ba28b', 3593.9, 3594.1, r[2], r[3], 8.6, 8.76, 'b');
    for (let x = X0; x < X1; x += 0.46) { bar('#27614a', x, 7.36, T1 - 0.17, x - 0.02, 8.58, r[2] - 0.01, 0.035); bar('#27614a', x, 7.36, S1 + 0.13, x, 8.58, r[3] + 0.01, 0.035); } for (let i = 0; i <= 20; i++) { const t = i / 20; bar('#27614a', X0 - 0.16, 7.36, T1 - 0.15 + t * (S1 + 0.27 - T1), r[0] - 0.01, 8.58, r[2] + t * (r[3] - r[2]), 0.035); } }

  // 바깥 자리: 흰 난간, 조명 기둥, 양산 열셋과 탁자 여섯(자리는 참고 자료)
  const rail = (xa: number, za: number, xb: number, zb: number) => { const L = Math.hypot(xb - xa, zb - za), n = Math.round(L / 1.55); for (let i = 0; i <= n; i++) { const t = i / n, x = xa + (xb - xa) * t, z = za + (zb - za) * t; bar(STEEL, x, 4.7, z, x, 5.86, z, 0.05); } for (const h of [4.95, 5.17, 5.39, 5.61, 5.86]) bar(STEEL, xa, h, za, xb, h, zb, h > 5.8 ? 0.06 : 0.032); };
  rail(W0 + 0.08, T0 + 0.08, W1 - 0.08, T0 + 0.08); rail(W0 + 0.08, T0 + 0.08, W0 + 0.08, T1 - 0.1); rail(W1 - 0.08, T0 + 0.08, W1 - 0.08, T1 - 0.1);
  bar('#7b6a5c', W0 + 0.3, 4.7, T0 + 0.3, W0 + 0.3, 7.6, T0 + 0.3, 0.09); for (const e of [-1, 1]) { bar('#3a3d3e', W0 + 0.3, 7.5, T0 + 0.3, W0 + 0.3 + e * 0.35, 7.55, T0 + 0.3, 0.05); bar('#3a3d3e', W0 + 0.3 + e * 0.3, 7.55, T0 + 0.3, W0 + 0.3 + e * 0.5, 7.4, T0 + 0.2, 0.2, 0.16); }
  const cone = bin('canvas'); for (const [x, z] of [[3598.5, 168.2], [3601, 168.2], [3603.3, 168.2], [3605.7, 168.2], [3608, 168.2], [3598.8, 170.6], [3601.4, 170.6], [3603.5, 170.6], [3606, 170.6], [3612, 169.9], [3614.3, 169.9], [3616.6, 169.9], [3618.7, 169.9]]) {
    bar('#8a8c89', x, 4.7, z, x, 7.05, z, 0.05); box('#7a6654', x - 0.38, x + 0.38, z - 0.38, z + 0.38, 5.38, 5.43); const n = 10, V = (i: number, r: number, h: number) => [x + Math.cos((i / n) * 6.2832) * r, y0 + h, z + SHIFT + Math.sin((i / n) * 6.2832) * r];
    for (let i = 0; i < n; i++) { cone.p.push(x, y0 + 7.1, z + SHIFT, ...V(i + 1, 1.12, 6.68), ...V(i, 1.12, 6.68), ...V(i, 1.12, 6.68), ...V(i + 1, 1.12, 6.68), ...V(i + 1, 1.12, 6.54), ...V(i, 1.12, 6.68), ...V(i + 1, 1.12, 6.54), ...V(i, 1.12, 6.54)); cone.u.push(...new Array(18).fill(0)); } }
  for (let i = 0; i < 6; i++) { const x = 3584.1 + i * 1.95, z = 168.7; box('#5f4a3b', x - 0.4, x + 0.4, z - 0.4, z + 0.4, 5.36, 5.42); bar('#4a4643', x, 4.7, z, x, 5.38, z, 0.08); box('#4c5a35', x - 0.16, x + 0.16, z - 0.16, z + 0.16, 5.42, 5.72, 'b'); for (const e of [-0.72, 0.72]) { box('#5f4a3b', x + e - 0.2, x + e + 0.2, z - 0.2, z + 0.2, 5.08, 5.14); box('#5f4a3b', x + e * 1.26 - 0.03, x + e * 1.26 + 0.03, z - 0.2, z + 0.2, 5.1, 5.55, 'b'); } }

  const look = (c: string): THREE.Material => {
    if (c === 'glass') return new THREE.MeshStandardMaterial({ color: '#4d6468', roughness: 0.12, metalness: 0.35, envMapIntensity: 1.1 });
    const map = c === 'brick' ? bricks() : c === 'waves' ? waves() : null; if (c === 'waves') map!.repeat.set(1 / 10, 1 / 2.5);
    return weathered(new THREE.MeshStandardMaterial({ map, color: map ? '#ffffff' : c === 'canvas' ? '#dcddd8' : c, roughness: c === GREEN || c === '#5a937c' ? 0.6 : 0.88, metalness: 0, side: c === 'canvas' ? THREE.DoubleSide : THREE.FrontSide }), 0.5);
  };
  for (const [c, { p, u }] of out) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, look(c)); m.receiveShadow = true; m.castShadow = c !== 'glass'; group.add(m); }
  for (const [c, b] of bars) { const m = b.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: c }), 0.5)); m.computeBoundingSphere(); group.add(m); }
}
