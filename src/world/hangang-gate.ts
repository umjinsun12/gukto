import * as THREE from 'three';
import { rng } from '../core/math';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import { GATE_BED, GATE_DRY, GATE_FENCE, GATE_HEDGE, GATE_HUT, GATE_SHADES, GATE_WEST, type GatePt } from '../sections/hangang-gate';
import { BeamBatch, box, cyl, merge, T, tint } from './geo';
import { gateLock, within } from './hangang-lock';
import { weathered } from './weather';

/** 아라한강갑문 쉼터: 흰 막 그늘막 다섯과 마루, 짙은 나무 울타리, 나무, 길 서쪽의 들풀과 초소.
 *  지붕의 자리와 크기는 참고 자료(2026-12), 물결치는 막과 가운데 기둥, 울타리, 들풀은 2015-06 참고 자료에서 본 꼴이고 높이는 어림이다 */
export async function gateRest(pace: Pace, field: TerrainField, group: THREE.Group) {
  const o = field.route.at(0); if (Math.hypot(o.x + 19395.4, o.z + 5416.1) > 30) return;
  const Y = (x: number, z: number) => field.height(x, z) + 0.16, bits: THREE.BufferGeometry[] = [], r = rng(72);
  const cloth: THREE.BufferGeometry[] = [];
  for (const [x, z, L, W, deg] of GATE_SHADES) {
    if (pace.due) await pace.rest();
    const m = T(x, Y(x, z), z, (-deg * Math.PI) / 180), put = (...g: THREE.BufferGeometry[]) => bits.push(...g.map((q) => q.applyMatrix4(m)));
    // 막: 가운데가 솟고 네 귀가 들려 가장자리가 물결친다
    const N = 12, M = 8, P = (i: number, k: number): number[] => { const u = (i / N) * 2 - 1, v = (k / M) * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)); return [(u * L) / 2, 3.15 - 0.5 * Math.pow(e, 1.4) + 0.42 * u * u * v * v, (v * W) / 2]; };
    for (const e of [0, 1]) { const pos: number[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i, k + 1), d = P(i + 1, k + 1); for (const q of e ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) pos.push(q[0], q[1] - e * 0.03, q[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); cloth.push(tint(g, e ? '#d3cbb8' : '#ece9e0', m)); }
    put(cyl(0.11, 0.12, 3.5, 14, '#6a3f33', T(0, 1.75, 0)), cyl(0.03, 0.1, 0.9, 10, '#c9c4b8', T(0, 3.9, 0)));
    for (const [i, k] of [[0, 0], [N, 0], [0, M], [N, M], [N / 2, 0], [N / 2, M]]) { const p = P(i, k), a = new THREE.Vector3(0, 4.25, 0), b = new THREE.Vector3(p[0], p[1], p[2]), d = b.clone().sub(a), g = new THREE.CylinderGeometry(0.014, 0.014, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); put(tint(g, '#b9b6ac')); }
    // 마루와 등받이 없는 긴 의자
    put(box(L * 0.92, 0.2, W * 1.05, '#6f6258', T(0, 0.1, 0))); for (let i = 0; i < 9; i++) put(box(0.012, 0.012, W * 1.05, '#4d443d', T((i / 8 - 0.5) * L * 0.86, 0.204, 0)));
    for (const e of [-1, 1]) put(box(L * 0.62, 0.06, 0.36, '#8a6b52', T(0, 0.6, e * W * 0.34)), ...[-0.25, 0.25].map((q) => box(0.08, 0.4, 0.3, '#4e4a46', T(L * q, 0.38, e * W * 0.34))));
  }
  // 울타리: 짙은 나무 기둥과 가로 널 넷(참고 자료)
  const fence = new BeamBatch(), V = (p: GatePt, h: number) => new THREE.Vector3(p[0], Y(p[0], p[1]) + h, p[1]);
  const line = GATE_FENCE.slice(0, -1).flatMap((a, i) => { const b = GATE_FENCE[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); return Array.from({ length: n }, (_, k): GatePt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }).concat([GATE_FENCE[GATE_FENCE.length - 1]]);
  line.forEach((p, i) => { fence.add(V(p, -0.3), V(p, 1.2), 0.12); const q = line[i + 1]; if (q) for (const h of [0.32, 0.58, 0.84, 1.1]) fence.add(V(p, h), V(q, h), 0.045, 0.13); });
  const f = fence.build(weathered(new THREE.MeshStandardMaterial({ color: '#4c342a', roughness: 0.85, metalness: 0 }), 0.6)); if (f) group.add(f);
  // 길 서쪽 초소: 붉은 갈색 벽돌 벽, 위쪽 짙은 창 띠, 짙은 평지붕(참고 자료)
  { const [x, z, w, d, deg] = GATE_HUT, m = T(x, Y(x, z), z, (-deg * Math.PI) / 180); for (const g of [box(w, 2.1, d, '#7f5341', T(0, 1.05, 0)), box(w - 0.06, 0.55, d - 0.06, '#39454b', T(0, 2.35, 0)), box(w + 0.3, 0.14, d + 0.3, '#33383d', T(0, 2.68, 0)), box(w + 0.02, 0.1, d + 0.02, '#2f3337', T(0, 2.12, 0)), box(0.05, 1.9, 0.9, '#4a4f52', T(w / 2, 0.95, 1.2)), box(0.06, 0.75, 1, '#dfe1de', T(w / 2, 1.45, -0.9)), box(0.07, 0.6, 0.84, '#46545c', T(w / 2, 1.45, -0.9)), box(1, 0.75, 0.06, '#dfe1de', T(0.5, 1.45, d / 2)), box(0.84, 0.6, 0.07, '#46545c', T(0.5, 1.45, d / 2)), box(w + 1.4, 0.1, d + 1.2, '#b3b1a8', T(0, 0.02, 0))]) bits.push(g.applyMatrix4(m)); }
  gateLock(field, group);
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; group.add(q); };
  if (pace.due) await pace.rest(); add(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.02 }), 0.5)); add(merge(cloth), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }));
  // 들풀: 가는 잎 다발과 흰 꽃. 길 왼쪽 가장자리에서 서쪽으로 15m. 화단에는 붉은 기가 도는 낮은 떨기
  const pos: number[] = [], col: number[] = [], nor: number[] = [], c = new THREE.Color(), blade = (x: number, y: number, z: number, h: number, w: number, lean: number, tone: string, k: number) => { const a = r() * 6.283, b = r() * 6.283, u = Math.cos(a) * w, v = Math.sin(a) * w, X = x + Math.cos(b) * lean, Z = z + Math.sin(b) * lean; c.set(tone).multiplyScalar(k); for (const p of [[x - u, y, z - v], [x + u, y, z + v], [X, y + h, Z], [x + u, y, z + v], [x - u, y, z - v], [X, y + h, Z]]) { pos.push(...p); nor.push(0, 1, 0); } for (const e of [0.62, 0.62, 1.05, 0.62, 0.62, 1.05]) col.push(c.r * e, c.g * e, c.b * e); };
  const G = ['#6f8a3a', '#7d9545', '#5e7a34', '#8b9a52', '#a29a62'], len = GATE_WEST.slice(1).map((q, i) => Math.hypot(q[0] - GATE_WEST[i][0], q[1] - GATE_WEST[i][1]));
  for (let i = 0; i < 11; i++) {
    const [a, b] = [GATE_WEST[i], GATE_WEST[i + 1]], ux = (b[0] - a[0]) / len[i], uz = (b[1] - a[1]) / len[i];
    for (let k = 0; k < len[i] * 105; k++) {
      if (!(k % 32) && pace.due) await pace.rest();
      const t = r() * len[i], d = 0.45 + 15 * Math.pow(r(), 1.5), x = a[0] + ux * t + uz * d, z = a[1] + uz * t - ux * d; if (Math.hypot(x - GATE_HUT[0], z - GATE_HUT[1]) < 4) continue;
      const y = Y(x, z) - 0.2, tall = 0.4 + Math.min(0.55, d * 0.22) * (0.5 + r() * 0.7), n = 2 + Math.floor(r() * 2); for (let q = 0; q < n; q++) blade(x + (r() - 0.5) * 0.3, y, z + (r() - 0.5) * 0.3, tall * (0.7 + r() * 0.5) + 0.2, 0.035 + d * 0.004, 0.22, G[Math.floor(r() * 5)], 0.8 + r() * 0.35);
      if (r() < 0.2 && d > 1) { const h = y + tall + 0.24; for (let q = 0; q < 3; q++) blade(x + (r() - 0.5) * 0.25, h + r() * 0.1, z + (r() - 0.5) * 0.25, 0.05, 0.05, 0.05, '#e9e8dc', 1); }
    }
  }
  const inside = (x: number, z: number) => within(GATE_BED, x, z);
  for (let k = 0; k < 5200; k++) { if (!(k % 64) && pace.due) await pace.rest(); const x = -19386.4 + r() * 3.7, z = -5433.4 + r() * 13.2; if (!inside(x, z)) continue; const h = 0.42 + 0.14 * Math.sin(z * 1.7 + x); blade(x, Y(x, z) + r() * h, z, 0.13, 0.075, 0.1, r() < 0.3 ? '#8a5a3a' : r() < 0.6 ? '#6a7f38' : '#54702f', 0.75 + r() * 0.4); }
  // 울타리 동쪽 마른 풀밭과 가운데 떨기 한 줄
  { const X = GATE_DRY.map((q) => q[0]), Z = GATE_DRY.map((q) => q[1]), x0 = Math.min(...X), z0 = Math.min(...Z), W = Math.max(...X) - x0, D = Math.max(...Z) - z0, DRY = ['#a5936a', '#988660', '#8a7d52', '#7d7c48'];
    for (let k = 0; k < W * D * 11; k++) { if (!(k % 64) && pace.due) await pace.rest(); const x = x0 + r() * W, z = z0 + r() * D; if (!within(GATE_DRY, x, z)) continue; const hedge = within(GATE_HEDGE, x, z), y = Y(x, z) - 0.05; if (hedge) for (let q = 0; q < 7; q++) blade(x + (r() - 0.5) * 0.8, y + r() * 1.3, z + (r() - 0.5) * 0.8, 0.3, 0.16, 0.2, ['#4f6a30', '#5c7836', '#44602b'][q % 3], 0.7 + r() * 0.4); else blade(x, y, z, 0.18 + r() * 0.3, 0.05, 0.16, DRY[Math.floor(r() * 4)], 0.75 + r() * 0.35); } }
  if (pace.due) await pace.rest(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const grass = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })); grass.receiveShadow = true; group.add(grass);
}
