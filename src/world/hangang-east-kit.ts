import * as THREE from 'three';
import { rng } from '../core/math';
import { box, cyl, T, tint } from './geo';

/** 잠실~팔당(104번부터)에만 나오는 시설. x 오른쪽, z 되돌아보는 쪽이고, w 는 그 자리 땅에서 본 물 높이다. 크기는 참고 자료의 화소로 잰 값, 가려진 뒷면은 어림이다 */
type G = THREE.BufferGeometry;

/** 갓 두 개를 앞뒤로 어긋나게 단 높은 회색 가로등(107·108번) */
export const capLamp = (_w: number, h = 11): G[] => {
  const c = '#6f7678', head = (x: number, y: number, k: number): G[] => [cyl(0.03, 0.03, 0.55, 8, c, T(x * 0.55, y + 0.22, 0, 0, 0, x > 0 ? -0.9 : 0.9)), cyl(0.07, 0.34 * k, 0.2, 20, '#8b8f8c', T(x, y, 0)), cyl(0.35 * k, 0.35 * k, 0.03, 20, '#7a7e7c', T(x, y - 0.11, 0)), tint(new THREE.SphereGeometry(0.2 * k, 14, 8), '#d6d2c2', T(x, y - 0.13, 0, 0, 0, 0, 1, 0.7, 1)), cyl(0.012, 0.03, 0.3, 8, c, T(x, y + 0.22, 0))];
  return [box(0.42, 0.06, 0.42, '#8f8b7f', T(0, 0.03, 0)), cyl(0.13, 0.15, 0.9, 14, c, T(0, 0.45, 0)), cyl(0.07, 0.115, h - 0.9, 14, c, T(0, 0.9 + (h - 0.9) / 2, 0)), ...[0.93, 3.6].map((y) => cyl(0.14, 0.14, 0.08, 14, '#5d6466', T(0, y, 0))), ...head(0.3, h - 0.25, 1), ...head(-0.34, h - 1.5, 0.8)];
};

/** 초가를 얹은 네모 정자(107·108번) */
export const thatch = (): G[] => {
  const g: G[] = [box(4.4, 0.16, 4.4, '#8f887a', T(0, 0.08, 0)), box(3.4, 0.1, 1.1, '#6f5a43', T(0, 0.5, 0.9)), box(3.4, 0.1, 1.1, '#6f5a43', T(0, 0.5, -0.9))], roof = (r: number, h: number, y: number, c: string) => { const k = new THREE.ConeGeometry(r, h, 4, 1).toNonIndexed(); k.rotateY(Math.PI / 4); k.computeVertexNormals(); g.push(tint(k, c, T(0, y, 0))); };
  for (const x of [-1.9, 0, 1.9]) for (const z of [-1.9, 1.9]) g.push(cyl(0.1, 0.11, 2.6, 10, '#4a3626', T(x, 1.38, z)));
  for (const z of [-1.9, 1.9]) g.push(box(4.1, 0.18, 0.14, '#54402e', T(0, 2.62, z))); for (const x of [-1.9, 1.9]) g.push(box(0.14, 0.18, 4.1, '#54402e', T(x, 2.6, 0)), box(0.1, 0.5, 1.2, '#5d4833', T(x, 0.75, 0)));
  // 이엉을 네 겹으로 포갠다. 겹마다 처마가 조금씩 들어가 층이 보인다
  for (const [r, h, y, c] of [[4.35, 1.75, 3.45, '#8d6f35'], [3.7, 1.55, 3.66, '#a07f3f'], [2.8, 1.25, 3.93, '#ab8a48'], [1.7, 0.85, 4.25, '#b59552']] as const) roof(r, h, y, c);
  const r = rng(5); for (let i = 0; i < 150; i++) { const e = i % 4, u = (r() - 0.5) * 6, d = 3.05, y = 2.62; g.push(box(0.05, 0.22 + r() * 0.18, 0.03, ['#8a6c33', '#a4833f', '#75592a'][i % 3], T(e < 2 ? u : (e === 2 ? d : -d), y - 0.04, e < 2 ? (e ? d : -d) : u))); }
  g.push(cyl(0.12, 0.28, 0.4, 10, '#7d6230', T(0, 4.8, 0)));
  return g;
};

/** 잠실 문웨이브(106번): 하늘색과 회색 납작한 비늘판을 어긋나게 두른 이층 건물. 큰 화면 아래에 트인 앞마당이 있고, 둘레에 검은 난간과 잔디 마당이 있다. 앞면이 x=0, 길 쪽(+x)을 본다 */
export const waveHall = (w: number): G[] => {
  const g: G[] = [], f = w + 2.3, W = 45, H = 8.2, D = 20, r = rng(41), tones = ['#66868f', '#557883', '#7793a0', '#7f9296', '#4c6c78', '#5f818f', '#566165', '#655253', '#7b8587'];
  g.push(box(D + 14, 1.7, W + 16, '#20282a', T(-D / 2 + 4, w + 0.75, 0)), box(D + 14.2, 0.6, W + 16.2, '#2b302f', T(-D / 2 + 4, f - 0.36, 0)), box(D, H - 0.2, W, '#7d9499', T(-D / 2, f + H / 2, 0)));
  // 큰 화면, 그 아래 트인 앞마당
  const screen = (z: number, y: number) => z > -10.6 && z < -6.2 && y > 3.1 && y < 5.9, porch = (z: number, y: number) => z > -11 && z < 9 && y < 2.7;
  for (let j = 0; j < 41; j++) for (let i = 0; i < 37; i++) { const z = -W / 2 + (i + ((j * 0.37) % 1)) * 1.24, y = 0.1 + j * 0.2; if (z > W / 2 || screen(z, y) || porch(z, y)) continue; const k = r(); g.push(box(0.09, 0.205, 1.27, tones[k < 0.9 ? Math.floor(k * 7) : 6 + Math.floor(r() * 3)], T(0.05 + r() * 0.05, f + y, z, 0, 0, 0.12))); }
  for (let j = 0; j < 27; j++) for (let i = 0; i < 16; i++) for (const e of [-1, 1]) { const x = -(i + (j % 2) * 0.5) * 1.24 - 0.4; if (x < -D) continue; g.push(box(1.27, 0.31, 0.09, tones[Math.floor(r() * 9)], T(x, f + 0.15 + j * 0.305, e * (W / 2 + 0.05)))); }
  g.push(box(0.3, 2.9, 4.6, '#1c1a19', T(0.2, f + 4.5, -8.4)), box(0.1, 2.5, 4.2, '#2e2925', T(0.36, f + 4.5, -8.4)), box(0.25, 2.8, 20, '#23211f', T(-0.05, f + 1.4, -1)), box(2.4, 0.16, 20.4, '#a9a99f', T(1.1, f + 2.8, -1)), box(1.6, 0.3, 11, '#8f4a42', T(1.6, f + 0.1, -4)));
  for (const z of [-10.8, -6, -1, 4, 8.8]) g.push(box(0.22, 2.8, 0.22, '#c9c9c0', T(2.3, f + 1.45, z))); for (const [z, c] of [[-9.4, '#5a3a2c'], [-8, '#c9c7be'], [-5, '#7a4a3a'], [-2, '#bdbbb2']] as const) g.push(box(0.5, 1.7, 0.7, c, T(1.0, f + 0.95, z)));
  g.push(box(D + 0.5, 0.25, W + 0.5, '#b9c6c6', T(-D / 2, f + H + 0.02, 0)), cyl(0.62, 0.62, 0.12, 24, '#c98a96', T(0.18, f + 7.5, -18.4, 0, 0, Math.PI / 2)), cyl(0.48, 0.48, 0.13, 24, '#dcb9bf', T(0.19, f + 7.5, -18.4, 0, 0, Math.PI / 2)));
  // 길 쪽 마당: 잔디와 붉은 바닥, 검은 난간
  g.push(box(10.5, 0.1, 22, '#5f7d2e', T(6.2, f - 0.02, -16)), box(6, 0.12, 13, '#8a6257', T(5.4, f - 0.02, -10)), box(9, 0.12, 24, '#57524b', T(5.8, f - 0.03, 12)));
  const rail = (x0: number, z0: number, x1: number, z1: number) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.8), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= n; i++) g.push(box(0.16, 1.15, 0.16, '#22252a', T(x0 + ((x1 - x0) * i) / n, f + 0.55, z0 + ((z1 - z0) * i) / n))); for (const y of [0.25, 0.62, 1.0]) g.push(box(0.05, y === 1.0 ? 0.08 : 0.05, l, '#2b2f34', T((x0 + x1) / 2, f + y, (z0 + z1) / 2, a))); };
  rail(10.4, -28, 10.4, 28); rail(-2, -28.5, 10.4, -28.5); rail(-2, 28.5, 10.4, 28.5);
  return g;
};

/** 난간에 세운 노란 세로 깃발(106번). 글씨는 넣지 않는다 */
export const flag = (): G[] => [cyl(0.02, 0.025, 2.15, 8, '#b9bcb9', T(0, 1.05, 0)), box(0.52, 1.36, 0.025, '#d6b52c', T(0.17, 1.35, 0.23, 0.95)), box(0.3, 0.9, 0.03, '#b98f22', T(0.17, 1.35, 0.23, 0.95)), cyl(0.14, 0.2, 0.12, 12, '#77736b', T(0, 0.05, 0))];

/** 난간 너머 물가로 내려서는 나무 계단과 초록 난간(107번). 앞쪽이 높고 되돌아보는 쪽(+z)으로 내려온다. 길보다 얼마나 낮아지는지는 어림이다 */
export const waterSteps = (): G[] => {
  const g: G[] = [], n = 22, drop = 0.045, run = 0.52, c = '#6d7350', a = Math.atan(drop / run), L = n * run;
  for (let i = 0; i < n; i++) g.push(box(2.6, 0.08, 0.36, i % 2 ? '#8b7a5e' : '#7b6b52', T(0, 0.34 - i * drop, i * run)), box(2.6, 0.12, 0.05, '#4d4233', T(0, 0.25 - i * drop, i * run + 0.18)));
  for (let i = 0; i <= n; i += 2) g.push(box(0.05, 0.92, 0.05, c, T(-1.35, 0.72 - i * drop, i * run - 0.2)));
  for (const h of [0.45, 0.82, 1.16]) g.push(box(0.045, 0.045, L, c, T(-1.35, h - (n / 2) * drop, L / 2 - 0.2, 0, a)));
  return g;
};

/** 난간 너머 떠 있는 흰 부선 선착장(107번): 차양을 친 낮은 갑판 */
export const barge = (w: number): G[] => {
  const g: G[] = [box(9, 1.5, 24, '#b9bcb8', T(0, w + 0.75, 0)), box(9.3, 0.4, 24.3, '#23272a', T(0, w + 0.3, 0)), ...Array.from({ length: 12 }, (_, i) => box(0.2, 0.9, 0.5, '#1d2022', T(-4.6, w + 0.8, -11 + i * 2))), ...Array.from({ length: 5 }, (_, i) => box(0.5, 0.9, 0.2, '#1d2022', T(-4 + i * 2, w + 0.8, 12.1))), box(9.2, 0.16, 24.2, '#8d9390', T(0, w + 1.55, 0)), box(8, 0.2, 14, '#aeb2ae', T(0, w + 4.3, -1))];
  for (let i = 0; i <= 8; i++) for (const x of [-4, 4]) { g.push(box(0.12, 2.95, 0.12, '#9da19e', T(x, w + 2.85, -11 + i * 2.5))); if (i < 8) for (const y of [1.9, 2.4]) g.push(box(0.07, 0.07, 2.5, '#9a9e9b', T(x, w + y, -9.75 + i * 2.5))); }
  return g;
};

/** 잠실선착장(107번 앞 물 위): 회색 이층 건물과 붉은 지붕 방, 물가로 이은 두 잔교. 멀리서만 보여 층과 창은 어림이고, 잔교 자리는 OSM 이다. 앞면이 +x(길 쪽) */
export const cruiseDock = (w: number): G[] => {
  const g: G[] = [box(17, 1.6, 38, '#8d9290', T(0, w + 0.6, 0)), box(17.2, 0.3, 38.2, '#2b3033', T(0, w + 0.35, 0)), box(11, 2.7, 30, '#7f8788', T(-1, w + 2.75, 0)), box(11.1, 1.5, 28, '#39464d', T(-1, w + 2.9, 0)), box(14, 0.3, 34, '#c3c7c4', T(0, w + 4.25, 0)), box(9, 2.5, 21, '#8a9192', T(-2, w + 5.6, 2)), box(9.1, 1.3, 19.6, '#39464d', T(-2, w + 5.8, 2)), box(11, 0.25, 24, '#bfc3c0', T(-2, w + 6.95, 2)), box(4, 1.5, 6, '#b9bbb6', T(-2, w + 7.8, 1)), box(5.2, 0.45, 7.4, '#97443a', T(-2, w + 8.7, 1))];
  for (let i = 0; i <= 10; i++) { const z = -16 + i * 3.2; g.push(box(0.16, 2.7, 0.16, '#d3d6d2', T(6.6, w + 2.8, z)), box(0.12, 1.5, 0.2, '#a9afad', T(4.56, w + 2.9, z * 0.85))); if (i < 10) for (const y of [4.8, 5.3]) g.push(box(0.06, 0.06, 3.2, '#c7cbc7', T(6.8, w + y, z + 1.6))); }
  for (const z of [-14, 14]) { const a = 0.075, L = 56; g.push(box(L, 0.22, 2.4, '#b9bdb9', T(8.4 + L / 2, w + 1.6 + (L / 2) * a, z, 0, 0, a))); for (const e of [-1.15, 1.15]) for (const y of [0.6, 1.1]) g.push(box(L, 0.06, 0.06, '#d2d5d1', T(8.4 + L / 2, w + 1.6 + (L / 2) * a + y, z + e, 0, 0, a))); for (let i = 0; i <= 14; i++) for (const e of [-1.15, 1.15]) g.push(box(0.06, 1.1, 0.06, '#c5c9c5', T(8.4 + i * 4, w + 2.2 + i * 4 * a, z + e))); }
  return g;
};

/** 파란 세모 횡단보도 표지(112번). 걷는 사람은 단순한 꼴이고 글씨는 흰 줄로 대신한다 */
export const walkSign = (): G[] => {
  const tri = (r: number, z: number, c: string) => tint(new THREE.CylinderGeometry(r, r, 0.02, 3).rotateY(Math.PI), c, T(0, 2.42, z, 0, Math.PI / 2)), g: G[] = [cyl(0.03, 0.03, 2.5, 12, '#a9adad', T(0, 1.25, 0)), tri(0.46, 0.045, '#dfe4e8'), tri(0.43, 0.058, '#1f4f9e'), cyl(0.032, 0.032, 0.02, 12, '#e8ecee', T(0, 2.6, 0.075, 0, Math.PI / 2))];
  for (const [x, y, w, h, a] of [[0, 2.5, 0.06, 0.15, 0.1], [-0.04, 2.38, 0.035, 0.14, 0.4], [0.045, 2.38, 0.035, 0.14, -0.4], [0.05, 2.5, 0.025, 0.11, -0.7], [-0.06, 2.5, 0.025, 0.11, 0.6]] as const) g.push(box(w, h, 0.012, '#e8ecee', T(x, y, 0.075, 0, 0, -a)));
  for (const x of [-0.17, -0.06, 0.06, 0.17]) g.push(box(0.07, 0.035, 0.012, '#e8ecee', T(x, 2.29, 0.075)));
  g.push(box(0.42, 0.04, 0.012, '#dfe4e8', T(0, 2.23, 0.072)));
  return g;
};
/** 잠실철교 옆 유리 승강기 탑(114번): 돌무늬 아랫단, 창틀이 드러난 둥근 유리 몸, 흰 갓. 물 높이에서 세운다 */
export const glassLift = (w: number): G[] => {
  const y = w + 8.9, r = 2.7, g: G[] = [cyl(r + 0.08, r + 0.08, 22, 28, '#a7a294', T(0, y - 3.6, 0)), cyl(r, r, 15.6, 28, '#7fa39c', T(0, y + 15.2, 0)), cyl(r + 0.7, r + 0.4, 0.7, 28, '#d8dad4', T(0, y + 23.3, 0)), cyl(r + 0.2, r + 0.2, 0.5, 28, '#c3c6c0', T(0, y + 7.5, 0))];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.push(box(0.16, 15.6, 0.16, '#cfd6d2', T(Math.cos(a) * (r + 0.04), y + 15.2, Math.sin(a) * (r + 0.04), -a))); }
  for (let j = 1; j < 9; j++) g.push(cyl(r + 0.06, r + 0.06, 0.14, 28, '#cfd6d2', T(0, y + 7.5 + j * 1.75, 0)));
  for (let j = 0; j < 10; j++) g.push(cyl(r + 0.11, r + 0.11, 0.08, 28, '#8f8a7d', T(0, y - 6 + j * 1.3, 0)));
  return g;
};
/** 기와 얹은 나무 안내판(110번). 사진이 번져 판의 그림은 옅은 종이 넉 장으로만 두었다 */
export const noticeKiosk = (): G[] => {
  const g: G[] = [box(3.8, 0.24, 1.6, '#2d2a28', T(0, 0.12, 0)), box(3.2, 1.9, 0.1, '#5d3428', T(0, 1.7, 0)), box(4.1, 0.12, 0.9, '#434a4c', T(0, 3.18, 0.34, 0, 0.42)), box(4.1, 0.12, 0.9, '#434a4c', T(0, 3.18, -0.34, 0, -0.42)), box(4.1, 0.14, 0.16, '#33393b', T(0, 3.38, 0)), box(3.9, 0.18, 0.12, '#7a4128', T(0, 2.86, 0.3))];
  for (const x of [-1.68, 0, 1.68]) g.push(box(0.16, 2.9, 0.16, '#6a382a', T(x, 1.6, 0)));
  for (const [x, y, c] of [[-0.84, 2.15, '#b9bdc4'], [0.84, 2.15, '#c3bfb6'], [-0.84, 1.3, '#aebecb'], [0.84, 1.3, '#bfc4c6']] as const) for (const z of [-0.06, 0.06]) g.push(box(1.34, 0.72, 0.02, c, T(x, y, z)));
  return g;
};
/** 뾰족한 흰 천막(109·110번) */
export const tent = (_w: number, h = 5): G[] => {
  const g: G[] = [], cone = (r: number, y0: number, y1: number, r1: number) => { const c = new THREE.CylinderGeometry(r1, r, y1 - y0, 4, 1, true).toNonIndexed(); c.rotateY(Math.PI / 4); c.computeVertexNormals(); g.push(tint(c, '#d9dad6', T(0, (y0 + y1) / 2, 0))); };
  cone(3.6, h * 0.52, h * 0.66, 1.9); cone(1.9, h * 0.66, h * 0.84, 0.75); cone(0.75, h * 0.84, h, 0.08);
  for (const x of [-2.5, 2.5]) { g.push(box(0.05, 0.28, 5, '#d4d5d1', T(x, h * 0.5, 0)), box(5, 0.28, 0.05, '#d4d5d1', T(0, h * 0.5, x))); for (const z of [-2.5, 2.5]) g.push(cyl(0.05, 0.05, h * 0.52, 10, '#c5c8c8', T(x, h * 0.26, z))); }
  return g;
};
/** 다리 난간이 시작하는 흰 콘크리트 기둥과 초록 이름판(114번) */
export const endPylon = (): G[] => [box(0.42, 1.2, 0.62, '#cfcdc4', T(0, 0.55, 0)), box(0.46, 0.12, 0.7, '#b9b7ae', T(0, 0.12, 0)), box(0.36, 0.08, 0.56, '#dcdad2', T(0, 1.18, 0)), box(0.24, 0.52, 0.02, '#4f7a62', T(0, 0.72, 0.32)), box(0.24, 0.52, 0.02, '#4f7a62', T(0, 0.72, -0.32))];
/** 찻길 어귀의 노랑·검정 가로막이(112번) */
export const barrier = (): G[] => [...[-0.55, 0.55].map((x) => box(0.09, 0.62, 0.09, '#2a2b2b', T(x, 0.31, 0))), box(0.5, 0.04, 0.4, '#2a2b2b', T(0, 0.02, 0)), ...Array.from({ length: 8 }, (_, i) => cyl(0.075, 0.075, 0.225, 14, i % 2 ? '#26241f' : '#d3a51c', T(-0.79 + i * 0.225, 0.62, 0, 0, 0, Math.PI / 2)))];
/** 짙은 나무판을 두른 긴 상자(110번) */
export const timberBox = (): G[] => [box(2.7, 0.72, 0.9, '#3c2821', T(0, 0.36, 0)), ...Array.from({ length: 13 }, (_, i) => box(0.17, 0.74, 0.03, i % 3 ? '#4a3128' : '#54382d', T(-1.26 + i * 0.21, 0.37, 0.46))), box(2.8, 0.07, 1.0, '#5a4034', T(0, 0.74, 0))];
/** 평평한 나무 살 지붕 쉼터(112번) */
export const pergola = (): G[] => [...[-2.5, 2.5].flatMap((x) => [-1.4, 1.4].map((z) => box(0.18, 2.5, 0.18, '#6f5540', T(x, 1.25, z)))), ...[-1.4, 1.4].map((z) => box(6.2, 0.2, 0.14, '#7a5e46', T(0, 2.5, z))), ...Array.from({ length: 16 }, (_, i) => box(0.09, 0.16, 3.6, '#86694f', T(-2.95 + i * 0.393, 2.66, 0))), ...[-0.9, 0.9].map((z) => box(3.6, 0.08, 0.4, '#7d6048', T(0, 0.45, z)))];

/** 붉은 지붕을 얹은 네모 시계탑(116번): 흰 기둥, 네 면의 둥근 시계 */
export const clockTower = (): G[] => {
  const w = '#e9ebe8', g: G[] = [cyl(0.42, 0.42, 5, 20, w, T(0, 2.5, 0)), cyl(1.15, 0.45, 0.45, 20, w, T(0, 5.1, 0)), box(2.3, 0.16, 2.3, '#d6d9d6', T(0, 5.35, 0)), box(1.9, 1.5, 1.9, w, T(0, 6.15, 0)), box(2.1, 0.1, 2.1, '#d6d9d6', T(0, 6.92, 0))];
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, x = Math.sin(a), z = Math.cos(a), put = (d: number, k: G) => { k.rotateX(Math.PI / 2).rotateY(a).translate(x * d, 6.15, z * d); return k; }; g.push(put(0.97, cyl(0.62, 0.62, 0.05, 28, '#3b4145')), put(0.99, cyl(0.52, 0.52, 0.05, 28, '#e3e7e6'))); g.push(box(0.05, 0.36, 0.02, '#2a2d30', T(x * 1.02, 6.3, z * 1.02, a)), box(0.26, 0.05, 0.02, '#2a2d30', T(x * 1.02 + z * 0.1, 6.15, z * 1.02 - x * 0.1, a))); const r = new THREE.ConeGeometry(0.62, 0.62, 4, 1).toNonIndexed(); r.computeVertexNormals(); g.push(tint(r, '#b8503f', T(x * 0.62, 7.25, z * 0.62, Math.PI / 4))); }
  for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) g.push(cyl(0.02, 0.17, 0.75, 8, '#d9b64a', T(x, 7.3, z)), cyl(0.15, 0.15, 0.5, 8, w, T(x, 6.95, z)));
  return g;
};

/** 시계와 파란 방향판을 단 태양광 가로등(120번). 시계와 등은 길 쪽(-x)으로 나와 있다. 판의 글씨는 흰 줄로 대신한다 */
export const lampClock = (): G[] => {
  const c = '#77787a', g: G[] = [box(0.36, 0.05, 0.36, '#8d8b84', T(0, 0.03, 0)), cyl(0.075, 0.095, 7.9, 14, c, T(0, 3.95, 0)), box(0.3, 0.5, 0.3, '#6a6c6d', T(0, 8.1, 0)), box(0.72, 0.05, 0.6, '#4b5157', T(0, 8.45, 0, 0, 0.12)), box(1.25, 0.09, 0.24, '#5d5b55', T(-0.66, 7.45, 0, 0, 0, 0.06)), box(0.5, 0.03, 0.18, '#d8d4c4', T(-0.98, 7.38, 0))];
  g.push(cyl(0.5, 0.5, 0.16, 32, '#c4c8c8', T(-0.62, 4.95, 0, 0, Math.PI / 2)), cyl(0.45, 0.45, 0.18, 32, '#f1f2ee', T(-0.62, 4.95, 0, 0, Math.PI / 2)));
  const ring = new THREE.TorusGeometry(0.6, 0.03, 8, 28, Math.PI * 1.25); ring.rotateZ(-Math.PI * 0.62); g.push(tint(ring.toNonIndexed(), '#b9bdbd', T(-0.62, 4.95, 0)));
  for (const f of [1, -1]) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.push(box(0.02, 0.06, 0.012, '#33373a', T(-0.62 + Math.sin(a) * 0.38, 4.95 + Math.cos(a) * 0.38, f * 0.095, 0, 0, -a))); } g.push(box(0.026, 0.32, 0.012, '#25282b', T(-0.62 + 0.05 * f, 5.09, f * 0.1, 0, 0, -0.4 * f)), box(0.036, 0.2, 0.012, '#25282b', T(-0.62 - 0.03 * f, 4.86, f * 0.1, 0, 0, -0.5 * f))); }
  g.push(box(0.94, 0.86, 0.04, '#4a50a0', T(0.02, 3.1, 0.13)), box(0.08, 0.36, 0.02, '#eef0f2', T(0.02, 2.95, 0.155)), box(0.2, 0.05, 0.02, '#eef0f2', T(-0.05, 3.1, 0.155, 0, 0, 0.8)), box(0.2, 0.05, 0.02, '#eef0f2', T(0.09, 3.1, 0.155, 0, 0, -0.8)), box(0.6, 0.06, 0.02, '#e4e7ef', T(0.12, 3.34, 0.155)), box(0.46, 0.05, 0.02, '#e4e7ef', T(0.1, 3.43, 0.155)), box(0.14, 0.14, 0.02, '#7fc4a0', T(-0.32, 3.38, 0.155)));
  for (const x of [0.28, 0.42]) { const k = new THREE.TorusGeometry(0.055, 0.012, 6, 14).toNonIndexed(); g.push(tint(k, '#eef0f2', T(x, 2.79, 0.157))); }
  return g;
};

/** 보행자와 자전거를 가르는 표지 기둥(118·120번): 파란 집 모양 보행자 표지, 왼쪽 화살표, 파란 자전거 원, 오른쪽 화살표 */
export const splitSign = (): G[] => {
  const h = 4.4, g: G[] = [cyl(0.035, 0.035, h, 12, '#a3a7a8', T(0, h / 2, 0))], house = new THREE.Shape([[-0.36, 0], [0.36, 0], [0.32, 0.34], [0, 0.84], [-0.32, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)));
  const plate = (s: THREE.Shape, c: string, y: number, z: number, k = 1) => { const e = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }); g.push(tint(e.index ? e.toNonIndexed() : e, c, T(0, y, z, 0, 0, 0, k, k, 1))); };
  plate(house, '#e6eaef', h - 0.85, 0.04); plate(house, '#2c5fd0', h - 0.82, 0.05, 0.94);
  for (const [x, k] of [[-0.09, 1], [0.12, 0.72]] as const) g.push(cyl(0.045 * k, 0.045 * k, 0.012, 12, '#eef1f4', T(x, h - 0.66 + 0.42 * k, 0.07, 0, Math.PI / 2)), box(0.1 * k, 0.2 * k, 0.012, '#eef1f4', T(x, h - 0.66 + 0.26 * k, 0.07)), box(0.035, 0.2 * k, 0.012, '#eef1f4', T(x - 0.035, h - 0.66 + 0.08 * k, 0.07, 0, 0, -0.18)), box(0.035, 0.2 * k, 0.012, '#eef1f4', T(x + 0.035, h - 0.66 + 0.08 * k, 0.07, 0, 0, 0.18)));
  for (const [y, d] of [[h - 1.06, -1], [h - 2.17, 1]] as const) g.push(box(0.64, 0.32, 0.03, '#e9ebe8', T(0.05 * d, y, 0.05)), box(0.36, 0.055, 0.012, '#1e2022', T(0.05 * d - 0.03 * d, y, 0.072)), box(0.15, 0.05, 0.012, '#1e2022', T(0.05 * d + 0.15 * d, y + 0.04, 0.072, 0, 0, -0.75 * d)), box(0.15, 0.05, 0.012, '#1e2022', T(0.05 * d + 0.15 * d, y - 0.04, 0.072, 0, 0, 0.75 * d)));
  g.push(cyl(0.36, 0.36, 0.03, 28, '#e6eaef', T(0, h - 1.61, 0.045, 0, Math.PI / 2)), cyl(0.34, 0.34, 0.03, 28, '#2a78d8', T(0, h - 1.61, 0.055, 0, Math.PI / 2)));
  for (const x of [-0.14, 0.14]) g.push(tint(new THREE.TorusGeometry(0.08, 0.014, 6, 18).toNonIndexed(), '#eef1f4', T(x, h - 1.66, 0.078)));
  for (const [x, y, l, a] of [[-0.07, -1.6, 0.17, 0.6], [0.05, -1.6, 0.17, -0.6], [0, -1.53, 0.2, Math.PI / 2], [0.11, -1.58, 0.18, 0.35]] as const) g.push(box(0.018, l, 0.012, '#eef1f4', T(x, h + y, 0.078, 0, 0, a)));
  return g;
};

/** 파란 세로 안내판(117·118번). 판의 그림은 흰 종이로만 둔다 */
export const bluePylon = (_w: number, h = 2.2): G[] => [box(0.5, 0.08, 0.3, '#8d8b84', T(0, 0.04, 0)), box(0.42, h, 0.12, '#3f82c4', T(0, h / 2, 0)), box(0.05, h, 0.14, '#2f69a6', T(-0.19, h / 2, 0)), box(0.27, h * 0.4, 0.02, '#e3e8ec', T(0.03, h * 0.55, 0.07)), box(0.14, h * 0.1, 0.02, '#46566a', T(0.03, h * 0.62, 0.082)), box(0.2, 0.06, 0.02, '#dfe8f0', T(0.03, h * 0.87, 0.07))];

/** 비탈을 오르는 넓은 돌계단(119·120·123번). 길 쪽(-x)이 발치이고 +x 로 오른다. h 는 오르는 높이. 디딤 수는 사진에서 센 값(열넷) */
export const slopeStair = (_w: number, h = 2.7): G[] => {
  const n = 14, run = 0.4, W = 6.4, g: G[] = [], up = 0.3;
  for (let i = 0; i < n; i++) { const y = ((i + 1) * h) / n; g.push(box(run + 0.02, y + 0.6, W, i % 2 ? '#8b877b' : '#837f74', T(i * run, up + y / 2 - 0.3, 0)), box(run + 0.05, 0.055, W + 0.02, '#aba697', T(i * run - 0.02, up + y - 0.02, 0))); }
  const L = n * run, a = Math.atan2(h, L); for (const z of [-W / 2 - 0.14, W / 2 + 0.14]) g.push(box(Math.hypot(L, h) + 0.2, 0.42, 0.28, '#b1ac9e', T(L / 2 - 0.2, up + h / 2, z, 0, 0, a)));
  return g;
};

/** 물가 마당의 은빛 구조물(118번): 받침 위에 옆으로 누운 통과 끝의 고리. 사진이 번져 무엇인지 확인하지 못했고 겉모습만 따랐다 */
export const tubeStand = (): G[] => [cyl(0.17, 0.24, 0.42, 16, '#a9adad', T(0, 0.21, 0)), cyl(0.1, 0.13, 1.0, 16, '#c3c7c6', T(-0.08, 0.53, 0, 0, 0, Math.PI / 2 - 0.08)), cyl(0.2, 0.2, 0.1, 18, '#b2b6b6', T(0.46, 0.57, 0, 0, 0, Math.PI / 2 - 0.08)), cyl(0.12, 0.12, 0.11, 18, '#5d6264', T(0.47, 0.57, 0, 0, 0, Math.PI / 2 - 0.08))];

/** 쇠사슬을 거는 노랑·검정 말뚝 하나(115번) */
export const tigerPost = (): G[] => [box(0.3, 0.06, 0.3, '#a29e92', T(0, 0.02, 0)), ...Array.from({ length: 6 }, (_, i) => cyl(0.085, 0.085, 0.135, 14, i % 2 ? '#232322' : '#e0b21c', T(0, i * 0.135 + 0.0675, 0)))];

/** 잠실수중보(111번): 다리 앞에서 강을 가로지르는 낮은 둑과 그 위로 넘치는 흰 물줄기. 왼쪽(-x)으로 뻗는다 */
export const weir = (w: number): G[] => [box(560, 1.2, 3, '#7f8581', T(-280, w - 0.1, 0)), box(560, 0.5, 2.6, '#eef3f3', T(-280, w + 0.36, 1.2, 0, 0.35)), box(560, 0.12, 5, '#e2eaea', T(-280, w + 0.1, 4))];

/** 보행로 위의 장미 굴(125·127번): 흰 관 고리 넷을 짧은 토막으로 이었다. 밑동을 덩굴이 감는다. 폭 3.7, 높이 3.2m */
export const roseArch = (): G[] => {
  const g: G[] = [], R = 1.84, y0 = 1.36, c = '#e4e4dc', r = rng(17);
  for (const z of [-0.75, -0.5, 0.5, 0.75]) { g.push(tint(new THREE.TorusGeometry(z * z > 0.4 ? R : R - 0.12, 0.028, 6, 28, Math.PI).toNonIndexed(), c, T(0, y0, z))); for (const x of [-1, 1]) g.push(cyl(0.028, 0.028, y0 + 0.2, 8, c, T(x * (z * z > 0.4 ? R : R - 0.12), y0 / 2 - 0.1, z))); }
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; for (const z of [-0.62, 0.62]) g.push(box(0.03, 0.03, 0.3, c, T(Math.cos(a) * (R - 0.06), y0 + Math.sin(a) * (R - 0.06), z))); if (i % 2 === 0) g.push(box(0.025, 0.025, 1.5, c, T(Math.cos(a) * R, y0 + Math.sin(a) * R, 0))); }
  /* 밑동의 덩굴: 가운데 줄기에서 접힌 잎을 낱장으로 흩어 붙이고(앞뒤로 그린다) 군데군데 장미를 단다 */
  const leaf = new THREE.BufferGeometry(); { const v = [[0, 0, -0.5], [0.3, 0.1, 0], [0, 0, 0.5], [-0.3, 0.1, 0]], p: number[] = []; for (const q of [[0, 2, 1], [0, 3, 2], [0, 1, 2], [0, 2, 3]]) for (const k of q) p.push(...v[k]); leaf.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); leaf.computeVertexNormals(); }
  for (const x of [-1, 1]) for (let i = 0; i < 34; i++) { const y = r() * r() * 1.9, X = x * (R - (y > y0 ? (y - y0) * 0.18 : 0)) + (r() - 0.5) * 0.26, z = (r() - 0.5) * 1.6;
    for (let n = 0; n < 15; n++) { const k = 0.075 + r() * 0.05; g.push(tint(leaf.clone(), ['#4c6a2e', '#5f8038', '#3f5a28', '#6d8c42'][n % 4], T(X + (r() - 0.5) * 0.3, y + (r() - 0.5) * 0.26, z + (r() - 0.5) * 0.32, r() * 6.3, (r() - 0.5) * 1.6, (r() - 0.5) * 1.2, k, k, k))); }
    if (i % 3 === 0) g.push(tint(roseHead(), i % 2 ? '#b3242c' : '#c2486c', T(X - x * 0.14, y + 0.1, z, 0, 0, x * 0.7, 0.15, 0.15, 0.15))); }
  return g;
};

/** 비탈에 기둥을 세우고 올린 세 층 건물(132번). 원점은 앞줄 첫 기둥의 밑(먼 끝), +z 로 뒤로 이어진다. 높이는 화소로 잰 어림이고,
 *  사진(2015년)의 현수막 글과 구호는 지금도 있는지 알 수 없어 넣지 않았다. w 는 받는 값이 없어 쓰지 않는다 */
export const stiltHall = (): G[] => {
  const g: G[] = [], L = 44, D = 12, steel = '#77808a', dark = '#565c62', cream = '#b9b08a', conc = '#a9a594', white = '#dcdcd6', rail = '#6e7479';
  const F0 = 6.8, F1 = 10.4, F2 = 14.0, TOP = 16.7, X = -1.2;
  for (let k = 0; k < 6; k++) { const z = 1.2 + k * 7.6;
    for (const x of [0, 5.6, 11]) { g.push(box(0.12, F0 + 2, 0.42, steel, T(x - 0.19, F0 / 2 - 1, z)), box(0.12, F0 + 2, 0.42, steel, T(x + 0.19, F0 / 2 - 1, z)), box(0.3, F0 + 2, 0.08, dark, T(x, F0 / 2 - 1, z)), box(0.95, 0.9, 0.95, '#9b978a', T(x, -0.1, z))); }
    g.push(box(12.6, 0.5, 0.26, dark, T(5.2, F0 - 0.25, z)), box(11.4, 0.2, 0.18, steel, T(5.5, 3.4, z)));
    if (k < 5) { for (const x of [0, 5.6]) { g.push(box(0.2, 0.24, 7.6, steel, T(x, 3.4, z + 3.8)), box(0.26, 0.55, 7.6, dark, T(x, F0 - 0.3, z + 3.8))); const a = Math.atan2(3.1, 7.4), H = Math.hypot(3.1, 7.4); for (const e of [-1, 1]) g.push(box(0.09, 0.09, H, '#8d959c', T(x, 5.0, z + 3.8, 0, e * a))); } const b = Math.atan2(3.1, 5.4); for (const e of [-1, 1]) g.push(box(Math.hypot(3.1, 5.4), 0.08, 0.08, '#8d959c', T(2.8, 5.0, z, 0, 0, e * b))); }
  }
  // 바닥판 셋과 난간, 안으로 물러난 벽
  const railing = (x: number, y: number) => { g.push(box(0.05, 0.05, L, rail, T(x, y + 1.05, L / 2 - 1)), box(0.04, 0.04, L, rail, T(x, y + 0.15, L / 2 - 1))); for (let z = -0.9; z < L - 1; z += 0.24) g.push(box(0.025, 0.95, 0.025, rail, T(x, y + 0.57, z))); };
  for (const [y, h, x0] of [[F0, 0.45, X], [F1, 0.4, X]] as const) { g.push(box(D - x0 + 0.3, 0.04, L - 0.1, '#6b675c', T((D + x0) / 2, y - 0.02, L / 2 - 1)), box(D - x0 + 0.4, h, L, conc, T((D + x0) / 2, y + h / 2, L / 2 - 1)), box(0.18, 0.3, L + 0.05, '#c2bfb0', T(x0, y + h - 0.12, L / 2 - 1))); railing(x0 + 0.06, y + h); }
  for (const [y0, y1] of [[F0 + 0.45, F1], [F1 + 0.4, F2]] as const) { g.push(box(D - 0.6, y1 - y0, L - 1.6, cream, T(D / 2 + 0.3, (y0 + y1) / 2, L / 2 - 1)));
    for (let z = 1; z < L - 4; z += 3.8) g.push(box(0.08, 1.5, 2.9, '#39444c', T(0.56, y0 + 1.75, z + 0.9)), box(0.12, 0.07, 3.0, '#d2d0c6', T(0.55, y0 + 0.98, z + 0.9)), box(0.12, 0.07, 3.0, '#d2d0c6', T(0.55, y0 + 2.52, z + 0.9)), box(0.12, 1.5, 0.06, '#d2d0c6', T(0.54, y0 + 1.75, z + 0.9))); g.push(box(5, 1.4, 0.08, '#39444c', T(6, y0 + 1.7, -0.24))); }
  g.push(box(D + 2.4, 0.16, L + 1.2, cream, T(D / 2 - 0.6, F2 + 0.08, L / 2 - 1)), box(D + 2.4, TOP - F2 - 0.16, L + 1.2, white, T(D / 2 - 0.6, (TOP + F2 + 0.16) / 2, L / 2 - 1)), box(D + 2.7, 0.18, L + 1.5, '#b9bab6', T(D / 2 - 0.6, TOP, L / 2 - 1)));
  // 먼 끝의 바깥 계단: 꺾여 오르는 두 토막과 참
  for (const [y0, y1, z0, z1, x] of [[0, 3.4, 1.2, -4.4, 1.2], [3.4, 6.9, -4.4, 0.6, 2.6]] as const) { const dy = y1 - y0, dz = z1 - z0, H = Math.hypot(dy, dz), a = Math.atan2(dy, Math.abs(dz)) * -Math.sign(dz); for (const o of [-0.6, 0.6]) g.push(box(0.08, 0.26, H, dark, T(x + o, (y0 + y1) / 2, (z0 + z1) / 2, 0, -a)), box(0.05, 0.05, H, rail, T(x + o, (y0 + y1) / 2 + 1, (z0 + z1) / 2, 0, -a))); for (let i = 1; i < 16; i++) g.push(box(1.2, 0.05, 0.28, '#8b9095', T(x, y0 + (dy * i) / 16, z0 + (dz * i) / 16))); }
  g.push(box(3.2, 0.14, 1.5, conc, T(1.9, 3.4, -5.1)), box(3.2, 0.05, 0.05, rail, T(1.9, 4.5, -5.8)), box(3.2, 0.05, 0.05, rail, T(1.9, 4.0, -5.8))); for (const x of [0.4, 3.4]) g.push(box(0.14, 4.6, 0.14, steel, T(x, 2.2, -5.75)));
  // 비탈 윗단의 흰 화분
  for (let z = 3; z < L - 2; z += 4.2) g.push(cyl(0.24, 0.18, 0.2, 14, '#cfcec5', T(-0.9, 0.1, z)), cyl(0.12, 0.12, 0.2, 12, '#c4c3ba', T(-0.9, 0.28, z)), cyl(0.33, 0.2, 0.24, 16, '#d6d5cc', T(-0.9, 0.5, z)));
  return g;
};

/** 운동장 가의 흰 막 지붕(127번): 봉긋한 막 하나와 기둥 넷 */
export const domeTent = (_w = 0, shape = 1): G[] => {
  const g: G[] = [], W = 3.8;
  for (const e of [1, -1]) { const m = new THREE.PlaneGeometry(W * 2, W * 2, 14, 14); m.rotateX((-e * Math.PI) / 2); const a = m.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / W, v = a.getZ(i) / W; a.setY(i, 2.25 + (shape > 1 ? 3.6 * Math.pow(Math.max(0, (1 - Math.abs(u)) * (1 - Math.abs(v))), 0.85) : 2.3 * Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.8)) - (e < 0 ? 0.05 : 0)); } m.computeVertexNormals(); g.push(tint(m.toNonIndexed(), e > 0 ? '#a4a9a9' : '#8a8e8d', T(0, 0, 0))); }
  for (const x of [-W, W]) for (const z of [-W, W]) g.push(cyl(0.06, 0.06, 2.4, 10, '#b9bcbb', T(x, 1.2, z)));
  return g;
};
/** 주차 칸의 흰 선과 검은 바퀴막이(125번). 길 쪽 끝이 원점이고 칸은 앞으로 h 개, 칸 너비 2.9m */
export const stalls = (_w = 0, n = 8): G[] => { const g: G[] = [], Y = 0.33, W = '#c9c9c4'; for (let i = 0; i <= n; i++) { g.push(box(2.1, 0.012, 0.11, W, T(3.9, Y, -i * 2.9)), box(0.11, 0.012, 1.1, W, T(4.95, Y, -i * 2.9))); if (i < n) g.push(box(0.17, 0.12, 1.9, '#2b2928', T(0.75, Y + 0.05, -(i + 0.5) * 2.9))); } return g; };
/** 주황 세모 주의 표지와 밑의 초록 판(125번) */
export const warnSign = (): G[] => { const tri = (r: number, c: string, z: number) => { const s = new THREE.Shape([0, 1, 2].map((i) => new THREE.Vector2(Math.sin((i * Math.PI * 2) / 3) * r, Math.cos((i * Math.PI * 2) / 3) * r))), e = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); return tint(e.index ? e.toNonIndexed() : e, c, T(0, 2.52, z)); }; return [cyl(0.032, 0.032, 2.9, 10, '#9da2a3', T(0, 1.45, 0)), tri(0.42, '#c0561c', 0.035), tri(0.33, '#dd8a2a', 0.048), box(0.13, 0.2, 0.012, '#2a2320', T(0, 2.5, 0.066)), box(0.44, 0.24, 0.02, '#2c7a56', T(0, 2.12, 0.045)), box(0.3, 0.05, 0.01, '#dfe6df', T(0, 2.12, 0.06))]; };
/** 뒷면이 보이는 둥근 표지(129번) */
export const roundBack = (): G[] => [cyl(0.032, 0.032, 2.45, 10, '#9da2a3', T(0, 1.2, 0)), cyl(0.31, 0.31, 0.025, 28, '#a9aeb0', T(0, 2.2, -0.05, 0, Math.PI / 2)), box(0.5, 0.035, 0.03, '#8d9294', T(0, 2.28, -0.03)), box(0.5, 0.035, 0.03, '#8d9294', T(0, 2.1, -0.03))];
/** 그물 안쪽의 등받이 없는 긴 의자(127번) */
export const netBench = (): G[] => [box(0.42, 0.06, 1.6, '#4b443c', T(0, 0.43, 0)), box(0.36, 0.42, 0.07, '#6c706e', T(0, 0.2, -0.62)), box(0.36, 0.42, 0.07, '#6c706e', T(0, 0.2, 0.62))];
/** 포장을 가로지르는 콘크리트 이음매(136번) */
export const gapBand = (): G[] => [box(6.3, 0.02, 0.3, '#a9a598', T(0, 0.065, 0))];
/** 장미 한 송이: 겹쳐 벌어진 꽃잎 세 겹. 긴 축(z)이 꽃이 보는 쪽이고 지름은 1 */
export const roseHead = (): THREE.BufferGeometry => { const pos: number[] = []; for (const [n, r0, r1, z1, a0] of [[5, 0.12, 0.5, 0.18, 0], [5, 0.1, 0.36, 0.42, 0.6], [3, 0.04, 0.2, 0.55, 0.2]] as const) for (let i = 0; i < n; i++) { const w = (Math.PI / n) * 1.25, a = a0 + (i / n) * Math.PI * 2, P = (r: number, b: number, z: number) => [Math.cos(b) * r, Math.sin(b) * r, z - 0.3], A = P(r0, a, 0), B = P(r1 * 0.86, a - w, z1), C = P(r1, a, z1 + 0.06), D = P(r1 * 0.86, a + w, z1); pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
