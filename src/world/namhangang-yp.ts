import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { box, merge, T, tint } from './geo';
import { weathered } from './weather';

/** 양평 인증센터(29.49km) 쉼터: 흰 널벽에 분홍 밑띠를 두른 낮은 박공집, 뒤 창고의 흰 앞벽과 북쪽 평지붕, 자전거 고리, 비석, 길 오른쪽 검은 철 울타리.
 *  자리와 지붕 색은 참고 자료(2026-12), 벽과 창, 높이는 2015-07 참고 자료에서 어림했다. 안내판의 그림과 글, 상표는 옮기지 않는다. 좌표는 세계 좌표(m) */
const WHITE = '#e6e6e1', GAP = '#b9bab6', PINK = '#dcb7a6', EDGE = '#d9d6cf';
export function shelterYard(field: TerrainField, g: THREE.Group) {
  const near = field.route.nearest(15479, 4437.5, 12); if (!near) return;
  const y0 = near.y + 0.02, bits: THREE.BufferGeometry[] = [], add = (...l: THREE.BufferGeometry[]) => { bits.push(...l); };
  const X0 = 15482.6, X1 = 15489.7, Z0 = 4433.2, Z1 = 4436.8, H = 2.55, RISE = 0.7, zm = (Z0 + Z1) / 2;
  const B = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => box(w, h, d, c, T(x, y0 + y, z));
  // 몸체와 널벽의 가로 줄
  add(B(X1 - X0, H - 0.1, Z1 - Z0, WHITE, (X0 + X1) / 2, 0.1 + (H - 0.1) / 2, zm), B(X1 - X0 - 0.1, 0.12, Z1 - Z0 - 0.1, '#2b2b2a', (X0 + X1) / 2, 0.05, zm), B(X1 - X0 + 0.03, 0.46, Z1 - Z0 + 0.03, PINK, (X0 + X1) / 2, 0.35, zm));
  for (let y = 0.27; y < H; y += 0.155) add(B(X1 - X0 + 0.05, 0.014, Z1 - Z0 + 0.05, y < 0.6 ? '#bd998a' : GAP, (X0 + X1) / 2, y, zm));
  for (const z of [Z0, Z1]) add(B(0.13, H - 0.1, 0.13, PINK, X0 + 0.02, H / 2 + 0.05, z + (z < zm ? 0.03 : -0.03)));
  // 박공: 앞면의 세모 벽과 가로 줄, 1m 가까이 내민 두 비탈 지붕
  const tri = (x: number) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([x, y0 + H, Z0, x, y0 + H, Z1, x, y0 + H + RISE, zm], 3)); q.computeVertexNormals(); return tint(q, WHITE); };
  add(tri(X0)); for (let k = 0; k < 4; k++) add(B(0.03, 0.014, (Z1 - Z0) * (1 - (0.09 + k * 0.155) / RISE), GAP, X0, H + 0.09 + k * 0.155, zm));
  const half = (Z1 - Z0) / 2 + 0.45, a = Math.atan2(RISE, (Z1 - Z0) / 2), L = half / Math.cos(a), len = X1 - X0 + 0.85, xm = (X0 - 0.85 + X1) / 2;
  for (const d of [-1, 1]) {
    const m = (up: number, w: number, h: number, l: number, c: string, dx = 0) => box(w, h, l, c, T(xm + dx, y0 + H + RISE - (Math.sin(a) * L) / 2 + up, zm + (d * half) / 2, 0, d * a));
    add(m(0.05, len, 0.06, L, '#53302c'), m(0.0, len, 0.05, L, EDGE), m(0.02, 0.07, 0.18, L + 0.02, EDGE, -len / 2));
    add(B(len, 0.12, 0.1, EDGE, xm, H + RISE - Math.sin(a) * L + 0.0, zm + d * half)); // 처마 물받이
  }
  // 앞면의 큰 안내판(파란 테두리, 내용 없음)과 남쪽 창, 문, 문 앞의 작은 박공
  add(B(0.06, 1.42, 1.86, '#3c6ea4', X0 - 0.03, 1.75, zm + 0.05), B(0.03, 1.24, 1.72, '#b9d3e4', X0 - 0.07, 1.7, zm + 0.05), B(0.03, 0.16, 1.72, '#d9dfea', X0 - 0.075, 2.36, zm + 0.05), B(0.02, 0.55, 0.75, '#9cc2da', X0 - 0.09, 1.66, zm + 0.15), B(0.02, 0.05, 1.5, '#c0606c', X0 - 0.09, 2.14, zm + 0.05));
  add(B(1.1, 1.05, 0.06, '#c9ccca', X0 + 2.1, 1.65, Z1 + 0.04), B(0.95, 0.9, 0.05, '#46525a', X0 + 2.1, 1.65, Z1 + 0.06)); for (let k = 0; k < 6; k++) add(B(0.03, 0.9, 0.03, '#d5d6d3', X0 + 1.7 + k * 0.16, 1.65, Z1 + 0.11));
  add(B(1.0, 2.1, 0.07, '#d3d4d0', X0 + 4.4, 1.15, Z1 + 0.04), B(0.86, 1.96, 0.05, '#efefeb', X0 + 4.4, 1.12, Z1 + 0.07), B(0.05, 0.16, 0.06, '#55585a', X0 + 4.08, 1.1, Z1 + 0.12), B(1.9, 0.09, 0.9, '#53302c', X0 + 4.4, 2.6, Z1 + 0.5), B(1.96, 0.13, 0.06, EDGE, X0 + 4.4, 2.56, Z1 + 0.95));
  // 뒤 창고: 흰 널벽 앞면(큰 문)과 북쪽의 짙은 평지붕 칸. 박공 몸체는 y29440 모형이다
  for (let y = 0.2; y < 2.7; y += 0.17) add(B(0.03, 0.014, 3.5, GAP, X1 + 0.0, y, 4438.6));
  add(B(0.05, 2.0, 2.5, '#eeeeea', X1 - 0.01, 1.05, 4438.75), B(0.03, 0.04, 2.6, '#a9aaa6', X1 - 0.03, 2.08, 4438.75), B(8.4, 2.7, 4.3, '#c2c4c1', 15494, 1.35, 4432.3), B(8.7, 0.14, 4.6, '#4d5254', 15494, 2.76, 4432.3), ...Array.from({ length: 11 }, (_, i) => B(0.06, 0.05, 4.5, '#6d7375', 15490 + i * 0.8, 2.86, 4432.3)));
  // 마당 북쪽 가장자리의 자전거 고리, 남쪽 풀밭의 회색 비석(글 없음)
  for (let k = 0; k < 3; k++) for (const o of [0, 0.16]) { add(tint(new THREE.TorusGeometry(0.3, 0.022, 6, 20), '#b9bdbd', T(15475.6 + k * 1.25 + o, y0 + 0.32, 4432.75, Math.PI / 2 - 0.35))); }
  add(B(3.9, 0.07, 0.24, '#a5a6a2', 15477, 0.03, 4432.75), B(0.75, 0.32, 0.95, '#a3a5a5', 15486.2, 0.16, 4440.4), B(0.34, 1.0, 0.72, '#b4b7b7', 15486.2, 0.82, 4440.4));
  // 길 오른쪽의 검은 철 울타리: 2m 칸, 가로대 넷, 기둥마다 주황 반사지(참고 자료)
  const s0 = near.s - 2, R = field.route, rail = '#34312f';
  for (let i = 0; i < 14; i++) {
    const p = R.offset(s0 + i * 2.05, 2.25), q = R.offset(s0 + i * 2.05 + 1.95, 2.25), ang = Math.atan2(-(q.z - p.z), q.x - p.x), l = Math.hypot(q.x - p.x, q.z - p.z), mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, by = R.at(s0 + i * 2.05 + 1).y - 0.05;
    for (const h of [0.35, 0.6, 0.85, 1.12]) add(box(l, h > 1 ? 0.07 : 0.045, 0.045, rail, T(mx, by + h, mz, ang)));
    for (const e of [p, q]) add(box(0.075, 1.35, 0.075, rail, T(e.x, by + 0.47, e.z, ang)), box(0.08, 0.17, 0.08, '#cf8a1d', T(e.x, by + 0.72, e.z, ang)));
  }
  const o = new THREE.Mesh(merge(bits), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }), 0.45)); o.castShadow = o.receiveShadow = true; g.add(o);
}
