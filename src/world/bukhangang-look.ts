import type { SpotKit } from './bukhangang-spots';
import * as THREE from 'three';
import { BLOCK_WALL } from '../sections/bukhangang-28-57-look';
import { buildNear } from './bukhangang-near';
import { box, cyl, gable, T } from './geo';

/** 북한강 28~57km 의 낱낱 시설(자리와 근거는 sections/bukhangang-28-57-look.ts). 그림판의 글과 그림은 넣지 않고 색 네모로만 둔다 */
export function buildLook(kit: SpotKit) {
  buildNear(kit); const { has, V, put, bar } = kit;
  // 54.24~54.29km 찻길 왼쪽 가의 낮은 흰 그림판
  const TONES = ['#5d7f9c', '#8c6a72', '#3f5f8a', '#9c8f7a', '#7a8f6a', '#a8b6bd'];
  for (let s = 54244, i = 0; s < 54284; s += 2, i++) if (has(s)) {
    const p = V(s, -9.15, 0.42), q = V(s + 2, -9.15, 0.42); bar(s, 'white', 'bar', p, q, 0.12, 0.72);
    put(s + 1, -9.08, [box(0.02, 0.46, i % 3 ? 0.8 : 1.1, TONES[(i * 5) % 6], T(0, 0, 0))], 0, V(s + 1, 0, 0).y + 0.44);
  }
  // 42.75km 야영장의 블록 옹벽: 0.42m 일곱 단을 엇갈려 쌓고 위에 검은 난간
  for (let i = 1; i < BLOCK_WALL.length; i++) {
    const [s0, l0] = BLOCK_WALL[i - 1], [s1, l1] = BLOCK_WALL[i]; if (!has((s0 + s1) / 2)) continue; const p = V(s0, l0, 0), q = V(s1, l1, 0), D = Math.hypot(q.x - p.x, q.z - p.z), turn = Math.atan2(-(l1 - l0), s1 - s0), y = (p.y + q.y) / 2, g: THREE.BufferGeometry[] = [box(0.5, 1.6, D, '#8f8c84', T(0, -0.72, 0))], n = Math.max(1, Math.round(D / 1.25));
    for (let r = 0; r < 7; r++) for (let k = 0; k < n + (r % 2); k++) { const a = Math.max(0, (k - (r % 2) / 2) / n), b = Math.min(1, (k + 1 - (r % 2) / 2) / n); g.push(box(0.5, 0.365, (b - a) * D - 0.06, ['#a5a198', '#9b978e', '#aca89f'][(r * 5 + k * 7 + i) % 3], T(0, 0.27 + r * 0.42, ((a + b) / 2 - 0.5) * D))); }
    g.push(box(0.36, 3, D, '#55524c', T(-0.02, 1.5, 0)), box(0.56, 0.1, D + 0.1, '#a7a399', T(0, 3.05, 0)), ...[3.55, 4].map((h) => box(0.05, 0.05, D, '#3a3634', T(0, h, 0)))); for (let k = 0; k <= Math.round(D / 2.2); k++) g.push(box(0.09, 1.05, 0.09, '#3a3634', T(0, 3.55, -D / 2 + (k * D) / Math.max(1, Math.round(D / 2.2))))); put((s0 + s1) / 2, (l0 + l1) / 2, g, turn, y);
  }
  // 30.12km 오른쪽 쉼터: 짙은 틀에 밤색 기둥, 살을 댄 등받이와 나무 평상(2022-07 참고 자료. 크기는 어림)
  if (has(30121)) put(30121, 5.1, [...[-1.5, 1.5].flatMap((x) => [-2.4, 2.4].map((z) => box(0.2, 2.35, 0.2, '#6b3a26', T(x, 1.17, z)))), ...[-1.5, 1.5].map((x) => box(0.16, 0.2, 5.2, '#4a4642', T(x, 2.42, 0))), ...[-2.4, 0, 2.4].map((z) => box(3.2, 0.2, 0.16, '#4a4642', T(0, 2.42, z))),
    box(1.5, 0.1, 2.2, '#6a4a38', T(0.5, 0.42, 0)), ...[-0.9, 0.9].map((z) => box(1.3, 0.38, 0.12, '#4a3a30', T(0.5, 0.19, z))), ...Array.from({ length: 9 }, (_, i) => box(0.06, 1.7, 0.1, '#5a3a2c', T(1.3, 1.3, -1 + i * 0.25)))], 0, V(30121, 5.1, 0, true).y);
  // 39.745km 왼쪽 밭을 건너는 콘크리트 널다리
  for (let l = -2.7; l > -26; l -= 1.05) if (has(39745)) put(39745, l, [box(0.72, 0.16, 2.1, '#aaa598', T(0, 0.04, 0))]);
  // 30.6km 텃밭 철망 위에 덧댄 노란 관(2026-08 참고 자료)
  for (let s = 30598; s < 30637; s += 3) if (has(s)) bar(s, 'yellow', 'tube', V(s, 1.55, 0.92), V(Math.min(30637, s + 3), 1.55, 0.92), 0.045);
  // 35.1km 바위 절벽 위의 나무 낙석 막이: 갈색 기둥과 가로대, 그 뒤는 짙은 그늘(2015-08 참고 자료)
  for (let s = 35098; s < 35180; s += 4) if (has(s)) {
    const g: THREE.BufferGeometry[] = [box(0.05, 3.5, 4.02, '#1d211c', T(-0.55, 1.75, 0)), ...[0.35, 1.05, 1.75, 2.45, 3.15].map((h, i) => box(0.09, 0.14, 4.02, i % 2 ? '#7a5a34' : '#86653b', T(-0.2, h, 0))), ...[-1.5, -0.5, 0.5, 1.5].map((z) => box(0.17, 3.8, 0.17, '#8d6c40', T(0, 1.8, z)))];
    put(s + 2, 8, g, 0, V(s + 2, 0, 0).y + 4.1);
  }
  // 39.9km 철길 다리 밑의 노란 판벽 집: 짙은 박공지붕, 흰 창(2026-08 참고 자료. 글자는 넣지 않는다)
  if (has(39902)) { const W = 8.4, D = 4.6, H = 2.6, up = 1.2, q = Math.atan2(up, D / 2), k = Math.hypot(up, D / 2) + 0.42, wall = '#d9c892', trim = '#4a3430';
    put(39902, 7.6, [box(W, H + 0.8, D, wall, T(0, H / 2 - 0.4, 0)), gable(D, W - 0.1, up, wall, T(0, H - 0.02, 0, Math.PI / 2)), ...[-1, 1].map((e) => box(W + 0.8, 0.12, k, '#3b3f42', T(0, H + up / 2 - 0.12, (e * (D / 2 + 0.3)) / 2, 0, e * q))), box(W + 0.04, 0.35, D + 0.04, '#7a3436', T(0, 0.15, 0)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.2, H, 0.2, trim, T((a * W) / 2, H / 2, (b * D) / 2)))),
      ...[2.2, -2.2].flatMap((x) => [box(1.9, 1.45, 0.08, trim, T(x, 1.55, -D / 2 - 0.02)), box(1.65, 1.2, 0.1, '#e6e8e6', T(x, 1.55, -D / 2 - 0.04)), box(0.7, 1.05, 0.12, '#6f8f8e', T(x - 0.4, 1.55, -D / 2 - 0.05)), box(0.7, 1.05, 0.12, '#6f8f8e', T(x + 0.4, 1.55, -D / 2 - 0.05))]), box(0.06, 1, 1.6, '#e2e0d8', T(W / 2 + 0.03, 1.2, 0)), cyl(0.28, 0.28, 0.08, 14, '#c9ccc8', T(W / 2 + 0.03, 3, 0, 0, 0, Math.PI / 2))], 0, V(39902, 7.6, 0, true).y); }
  // 51.14km 다리: 콘크리트 받침과 붉은 갈색 바닥 가장자리, 오른쪽 찻길 밑 암거, 다리 앞의 글 없는 안내판, 왼쪽 산책로 다리
  const beds: [number, number, number, number][] = [[51139.5, 0, 4.1, 11.4], [51139.5, -11.25, 2.9, 11.6]];
  for (const [s, l, w, len] of beds) if (has(s)) { const y = V(s, l, 0, l !== 0).y; put(s, l, [box(w, 0.32, len, '#8a837a', T(0, l ? 0.02 : -0.2, 0)), ...(l ? [box(w - 0.3, 0.06, len, '#7f6b5c', T(0, 0.2, 0))] : []), ...[-1, 1].map((e) => box(w, 1.7, 0.7, '#9a958a', T(0, -0.95, (e * (len - 1)) / 2)))], 0, y); }
  const mouth = (s: number, l: number, w: number, h: number) => { if (!has(s)) return; const y = V(s, 0, 0).y; put(s, l, [box(0.5, 0.45, w + 2.2, '#a5a197', T(0, 0.05, 0)), box(0.5, h, 0.7, '#9a968c', T(0, -h / 2, -w / 2 - 0.35)), box(0.5, h, 0.7, '#9a968c', T(0, -h / 2, w / 2 + 0.35)), box(0.2, h, w, '#15181a', T(-0.2, -h / 2, 0)), ...[-1, 1].map((e) => box(2.6, 1.1, 0.25, '#a5a197', T(1.3, -0.6, e * (w / 2 + 0.75), e * 0.25)))], 0, y); };
  mouth(51139.5, 7.9, 4.6, 1.5); mouth(51882.2, 8, 3, 1.4);
  if (has(51131)) put(51131, -2.7, [box(0.06, 1.05, 0.75, '#3b4046', T(0, 1.15, 0, 0, 0, 0)), box(0.08, 0.28, 0.77, '#c99a2c', T(0, 1.75, 0)), ...[-0.3, 0.3].map((z) => box(0.07, 0.8, 0.07, '#33373b', T(0, 0.35, z)))].map((g) => g), 1.25, V(51131, -2.7, 0, true).y);
  // 51.88km: 오른쪽 도랑의 돌 비탈과 콘크리트 턱, 왼쪽 널마당 둘과 그 사이 널길
  if (has(51882)) put(51882, 2.9, [...[-1, 1].map((e) => box(5.4, 0.22, 0.22, '#aaa59a', T(-2.7, 0.03, e * 3.1))), box(0.22, 0.22, 6.2, '#aaa59a', T(0, 0.03, 0))], 0, V(51882, 0, 0).y);
  for (const [s, l] of [[51870.5, -9.5], [51899.5, -15.3]]) if (has(s)) { const y = V(s, l, 0, true).y + 0.32; put(s, l, [...Array.from({ length: 17 }, (_, i) => box(5, 0.05, 0.27, i % 3 ? '#8f6f66' : '#86665d', T(0, 0, -2.4 + i * 0.3))), ...[-2, 0, 2].map((x) => box(0.14, 0.5, 5, '#5f4c45', T(x, -0.28, 0)))], 0, y); }
  for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12, s = 51873 + t * 24, l = -10.2 - t * 4.6; if (has(s)) put(s, l, [box(1.1, 0.05, 2.06, i % 2 ? '#8f6f66' : '#86665d', T(0, 0, 0)), box(0.9, 0.4, 0.12, '#5f4c45', T(0, -0.22, 0))], Math.atan2(4.6, 24), V(s, l, 0, true).y + 0.32); }
  // 54.13~54.16km 오른쪽: 붉은 기와를 얹은 긴 집. 남쪽 끝은 흰 벽에 검은 나무 살을 댄 박공, 옆벽은 위가 붉고 아래가 크림색(2015-08 참고 자료, 바닥꼴은 참고 자료)
  if (has(54145)) { const L = 25.5, W = 4.8, H = 3.6, up = 1.9, q = Math.atan2(up, W / 2), k = Math.hypot(up, W / 2) + 0.5, g: THREE.BufferGeometry[] = [box(W, 2.4, L, '#d6cfbd', T(0, 0.6, 0)), box(W, H - 1.8, L, '#8e3f33', T(0, 1.8 + (H - 1.8) / 2, 0)), gable(W, L - 0.1, up, '#dcd8ca', T(0, H - 0.02, 0))];
    for (const e of [-1, 1]) { g.push(box(k, 0.16, L + 0.9, '#a2543c', T((e * (W / 2 + 0.36)) / 2, H + up / 2 - 0.12, 0, 0, 0, -e * q)), box(0.1, 0.14, L + 0.9, '#6d2f28', T(e * (W / 2 + 0.36), H - 0.28, 0))); for (let i = 0; i < 6; i++) g.push(box(0.1, 1.15, 1.7, '#e0ddd2', T(e * (W / 2 + 0.01), 2.55, -10.4 + i * 4.1)), box(0.12, 0.95, 1.5, '#3f4a50', T(e * (W / 2 + 0.02), 2.55, -10.4 + i * 4.1)));
      const z = e * (L / 2 + 0.03); g.push(box(W, H - 1.8, 0.08, '#dcd8ca', T(0, 2.7, z)), ...[-2, -1, 0, 1, 2].map((i) => box(0.13, 1.7 + up * (1 - Math.abs(i) * 0.42), 0.1, '#33302c', T(i * 0.95, 1.85 + (1.7 + up * (1 - Math.abs(i) * 0.42)) / 2, z + e * 0.05))), ...[1.85, 3.55].map((h) => box(W, 0.16, 0.12, '#33302c', T(0, h, z + e * 0.05)))); }
    put(54144.8, 11.4, g, 0, V(54144.8, 9, 0, true).y); }
  // 54.13~54.16km 보도 안쪽의 흰 꾸밈 울타리: 살 사이에 둥근 고리
  for (let s = 54124; s < 54158; s += 2) if (has(s)) { const o = 5.15; for (const h of [0.18, 0.72]) bar(s, 'white', 'bar', V(s, o, h, true), V(s + 2, o, h, true), 0.05); bar(s, 'white', 'bar', V(s, o, 0, true), V(s, o, 1.05, true), 0.09); for (let i = 0; i < 4; i++) { const c = s + 0.25 + i * 0.5; let p = V(c - 0.2, o, 0.72, true); for (const a of [0.25, 0.5, 0.75, 1]) { const n = V(c - 0.2 * Math.cos(a * Math.PI), o, 0.72 + 0.24 * Math.sin(a * Math.PI), true); bar(s, 'white', 'bar', p, n, 0.035); p = n; } bar(s, 'white', 'bar', V(c, o, 0.18, true), V(c, o, 0.72, true), 0.03); } }
  // 44.61~44.65km 비탈 위의 갈색 철선 울타리(2025-04 참고 자료, 자리는 참고 자료)
  for (let s = 44614; s < 44646; s += 4) if (has(s)) { put(s, 14.8, [box(0.12, 1.5, 0.12, '#4c4038', T(0, 0.55, 0))], 0, V(s, 14.8, 0, true).y); for (const h of [0.5, 0.85, 1.2]) bar(s, 'cap', 'tube', V(s, 14.8, h, true), V(s + 4, 14.8, h, true), 0.025); }
  // 39.756km 전봇대 밑동의 노랗고 검은 띠
  if (has(39756)) for (const k of [0, 1, 2, 3, 4, 5]) bar(39756, k % 2 ? 'cap' : 'yellow', 'tube', V(39756, 2.4, 0.5 + k * 0.2, true), V(39756, 2.4, 0.7 + k * 0.2, true), 0.36);
}
