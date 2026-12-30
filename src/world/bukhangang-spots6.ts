import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, gable, T, tint } from './geo';

type Part = THREE.BufferGeometry;
/** 벽면: r 길 쪽, a 오는 쪽(남), b 가는 쪽(북), l 뒤쪽 */
type Face = 'r' | 'a' | 'b' | 'l';

/** 88번 앞 물가 마을의 식당과 숙소. 바닥꼴과 지붕 색은 최근 참고 자료, 벽과 층수는 2024년 1월 참고 자료를 따랐다.
 *  높이와 뒤쪽 벽은 어림이고, 간판의 글은 넣지 않는다 */
export function buildSpots6({ has, V, put }: SpotKit) {
  /** 처음·끝 거리와 안쪽·길 쪽 옆 거리로 자리를 잡는다. 지역 좌표는 x 왼쪽(+), z 가는 쪽(+) */
  const house = (s0: number, s1: number, far: number, near: number, draw: (g: Part[], W: number, L: number) => void) => {
    const s = (s0 + s1) / 2, l = (far + near) / 2; if (!has(s)) return; const g: Part[] = [];
    draw(g, near - far, s1 - s0); put(s, l, g, 0, V(s, near, 0, true).y);
  };
  const on = (g: Part[], W: number, L: number, f: Face, u: number, y: number, w: number, h: number, c: string, out = 0.05) => {
    const x = f === 'r' ? -W / 2 : f === 'l' ? W / 2 : u, z = f === 'a' ? -L / 2 : f === 'b' ? L / 2 : u; g.push(f === 'r' || f === 'l' ? box(out * 2, h, w, c, T(x, y, z)) : box(w, h, out * 2, c, T(x, y, z)));
  };
  /** 창: 흰 틀, 짙은 유리, 가운데 살 */
  const win = (g: Part[], W: number, L: number, f: Face, u: number, y: number, w: number, h: number, frame = '#d9dad6', glass = '#39444a') => { on(g, W, L, f, u, y, w + 0.16, h + 0.16, frame, 0.04); on(g, W, L, f, u, y, w, h, glass, 0.055); on(g, W, L, f, u, y, 0.06, h, frame, 0.07); };
  const walls = (W: number, L: number, h: number, c: string, y = 0, x = 0, z = 0) => box(W, h + 1, L, c, T(x, y + (h - 1) / 2, z));
  /** 처마가 나온 박공지붕. along 이면 용마루가 길과 나란하다 */
  const roof = (g: Part[], W: number, L: number, y: number, h: number, c: string, along: boolean, eave = 0.5) => { const w = (along ? W : L) + eave * 2, l = (along ? L : W) + eave * 2, a = Math.atan2(h, w / 2), k = Math.hypot(h, w / 2), r = along ? 0 : Math.PI / 2, turn = T(0, y, 0, r); for (const e of [-1, 1]) g.push(box(k + 0.06, 0.14, l, c, new THREE.Matrix4().multiplyMatrices(turn, T((e * w) / 4, h / 2 + 0.06, 0, 0, 0, -e * a)))); };

  const tube = (rad: number, h: number, c: string, m: THREE.Matrix4) => tint(new THREE.CylinderGeometry(rad, rad, h, 20), c, m);
  // 길에 붙은 짙은 나무색 식당: 아래는 기둥만 선 차고, 위 두 층은 비닐 창과 격자 난간, 파란 지붕
  house(25606, 25631, -5.4, -1.5, (g, W, L) => {
    const wood = '#33241d', deep = '#261c18', lat = '#3d2b22'; g.push(box(0.3, 8.2, L, '#6a6258', T(W / 2 - 0.15, 3.1, 0)), box(W, 0.28, L, deep, T(0, 2.25, 0)), box(W, 0.24, L, deep, T(0, 4.95, 0)), box(W - 0.3, 2.4, L - 0.3, '#56605f', T(0.15, 3.6, 0)), box(W - 0.3, 2.2, L - 0.3, '#5d5650', T(0.15, 6.15, 0)));
    const n = 7; for (let i = 0; i <= n; i++) { const z = -L / 2 + 0.15 + ((L - 0.3) * i) / n; g.push(box(0.24, 8, 0.24, wood, T(-W / 2 + 0.12, 3.2, z))); if (i === n) continue; const d = (L - 0.3) / n, c = z + d / 2; for (const y of [2.45, 3.2, 5.12, 5.85]) g.push(box(0.12, 0.1, d, lat, T(-W / 2 + 0.05, y, c))); for (const y of [2.82, 5.48]) for (let k = 0; k < 7; k++) for (const e of [-1, 1]) g.push(box(0.03, 0.82, 0.05, lat, T(-W / 2 + 0.05 + e * 0.02, y, c + ((k - 3) * d) / 7.5, 0, e * 0.72))); g.push(box(0.05, 1.45, d - 0.35, '#8b9694', T(-W / 2 + 0.13, 4.05, c)), box(0.05, 1.05, d - 0.35, '#c4cac8', T(-W / 2 + 0.13, 6.45, c)), box(0.07, 1.05, 0.07, '#e4e5e1', T(-W / 2 + 0.11, 6.45, c))); }
    for (const e of [-1, 1]) for (const [y, h] of [[3.6, 1.6], [6.3, 1.1]]) { on(g, W, L, e < 0 ? 'a' : 'b', 0, y, W * 0.86, h, '#6d7675', 0.03); for (const u of [-1.7, 0, 1.7]) on(g, W, L, e < 0 ? 'a' : 'b', u, y, 0.14, h + 0.5, wood, 0.08); }
    g.push(box(W + 1, 0.16, L * 0.62, '#4c86ad', T(0, 7.5, -L * 0.19, 0, 0, -0.13)), box(W + 0.9, 0.16, L * 0.38, '#5f9fc9', T(0, 7.4, L * 0.31, 0, 0, -0.13)), box(0.14, 0.3, L, wood, T(-W / 2 - 0.35, 7.12, 0)));
  });
  house(25606, 25610, -20.5, -5.4, (g, W, L) => { g.push(walls(W, L, 5.6, '#8a8378')); g.push(box(W, 0.16, L + 0.6, '#4c86ad', T(0, 5.75, 0, 0, 0.1))); for (const u of [-5, -1.5, 2, 5.5]) for (const y of [1.7, 4.3]) win(g, W, L, 'a', u, y, 1.4, 1.1); });
  // ---- 87·88번 사이(25.32~25.61km). 2024년 1월 참고 자료의 벽과 층수, 참고 자료의 바닥꼴. 뒤쪽 벽은 어림이다 ----
  /** 낮은 집: 벽, 지붕 색, 길 쪽 창 수 */
  const plain = (a: number, b: number, far: number, near: number, h: number, wall: string, top: string, n: number, along = true, frame = '#d9dad6') => house(a, b, far, near, (g, W, L) => { const e = (along ? W : L) * 0.11, floors = Math.max(1, Math.round(h / 2.9)); g.push(walls(W, L, h, wall), gable(along ? W : L, (along ? L : W) - 0.1, e, wall, T(0, h - 0.02, 0, along ? 0 : Math.PI / 2))); roof(g, W, L, h, e, top, along, 0.45); for (let k = 0; k < floors; k++) { const y = 1.55 + k * 2.8; for (let i = 0; i < n; i++) win(g, W, L, 'r', (i - (n - 1) / 2) * (L / n), y, Math.min(1.8, (L / n) * 0.6), 1.25, frame); for (const f of ['a', 'b'] as const) for (const u of [-W / 4, W / 4]) win(g, W, L, f, u, y, 1.3, 1.1, frame); } });
  plain(25323, 25330.5, -20, -10.5, 3, '#a58a6a', '#7d4a40', 2);
  // 노란 단층 위에 초록 난간을 두른 옥상, 앞의 초록 차양
  house(25332, 25349, -20, -6.5, (g, W, L) => { g.push(walls(W, L, 3.4, '#c9a636'), box(W + 0.2, 0.3, L + 0.2, '#3c7a58', T(0, 3.45, 0))); for (const y of [3.9, 4.25, 4.6]) { for (const e of [-1, 1]) g.push(box(0.06, 0.06, L, '#3c7a58', T((e * W) / 2, y, 0)), box(W, 0.06, 0.06, '#3c7a58', T(0, y, (e * L) / 2))); } for (let z = -L / 2; z <= L / 2 + 0.1; z += L / 6) for (const e of [-1, 1]) g.push(box(0.08, 1.2, 0.08, '#3c7a58', T((e * W) / 2, 4.1, z))); for (const u of [-6, -2, 2, 6]) win(g, W, L, 'r', u, 1.4, 2.4, 1.9, '#3c7a58'); win(g, W, L, 'b', -3.6, 1.7, 1, 1); g.push(box(1.7, 0.06, L * 0.8, '#3f7f66', T(-W / 2 - 0.8, 2.75, 0, 0, 0, 0.3))); });
  // 연한 옥색 2층: 노란 기둥 위에 비닐 창을 두른 테라스
  house(25392.5, 25406.5, -15.5, -4.9, (g, W, L) => { const mint = '#b9cfc4', post = '#c9b84a'; g.push(box(W, 0.4, L, mint, T(0, 2.5, 0)), box(W, 0.7, L, mint, T(0, 5.6, 0)), box(W - 0.3, 3, L - 0.3, '#b9beba', T(0, 4, 0)), box(W * 0.6, 3.3, L, '#8f8a80', T(W * 0.2, 0.7, 0)), box(W + 0.5, 0.14, L + 0.5, '#5d625f', T(0, 6.05, 0))); for (let i = 0; i < 4; i++) { const z = -L / 2 + 0.3 + ((L - 0.6) * i) / 3; g.push(box(0.36, 3.2, 0.36, post, T(-W / 2 + 0.5, 0.75, z)), box(0.16, 3, 0.16, mint, T(-W / 2, 4, z))); } for (const y of [2.95, 3.25, 3.55]) g.push(box(0.05, 0.05, L, '#8e9a94', T(-W / 2 - 0.02, y, 0))); });
  // 벽돌 2층과 기둥 위의 처마, 주황 지붕 가게
  house(25408, 25424, -15, -5.4, (g, W, L) => { g.push(walls(W, L, 5.6, '#7b4b3a')); roof(g, W, L, 5.6, 1, '#3c4743', true, 0.4); g.push(gable(W, L - 0.1, 1, '#7b4b3a', T(0, 5.58, 0))); for (const u of [-6, -2, 2, 6]) { win(g, W, L, 'r', u, 1.5, 2.3, 1.7); win(g, W, L, 'r', u, 4.3, 1.8, 1.2); } on(g, W, L, 'r', 0, 1.4, L, 2.9, '#c2a23f', 0.02); g.push(box(1.6, 0.12, L, '#4d7f69', T(-W / 2 - 0.7, 2.95, 0))); for (let i = 0; i < 6; i++) g.push(cyl(0.05, 0.05, 3.8, 8, '#c3c7c4', T(-W / 2 - 1.35, 1, -L / 2 + 0.3 + (i * (L - 0.6)) / 5))); });
  plain(25428, 25444.5, -13, -6.6, 2.8, '#cfc9bc', '#d2763f', 4);
  // 흰 2층집과 검은 난간, 여럿이 붙은 낮은 가게, 붉은 난간의 짙은 나무집
  plain(25531.5, 25540.5, -17, -8, 5.6, '#d6d6d0', '#e0e0da', 2, false); plain(25542, 25557, -16.5, -10, 2.8, '#a79a88', '#8d918c', 4);
  house(25559.5, 25575.5, -17, -5, (g, W, L) => { const wood = '#3a2a23'; g.push(walls(W, L, 2.9, '#a98242'), box(W * 0.45, 2.7, L * 0.5, '#4a3a33', T(W * 0.22, 4.2, -L * 0.2))); roof(g, W, L, 2.9, 0.9, '#3f3b37', true, 0.6); for (let i = 0; i <= 6; i++) g.push(box(0.2, 3.9, 0.2, wood, T(-W / 2 - 0.05, 0.95, -L / 2 + (i * L) / 6))); for (const u of [-6.5, -4, 0, 4, 6.5]) win(g, W, L, 'r', u, 1.6, 1.7, 1.2, wood); for (const u of [-3, 2]) win(g, W, L, 'a', u, 1.6, 1.6, 1.2, wood); });
  // 흰 회벽 3층: 둥근 창, 오는 쪽의 바깥 나무 계단과 발코니, 길 쪽으로 비스듬히 뻗은 쇠 지붕틀
  house(25588, 25605, -23, -6.5, (g, W, L) => {
    const c = '#d9d8d2', wood = '#43342b', green = '#5f8a7c'; g.push(walls(W, L, 8.6, c), gable(W, L - 0.1, 2, c, T(0, 8.58, 0))); roof(g, W, L, 8.6, 2, '#454745', true, 0.7);
    for (const u of [-5.5, -1.8, 1.8, 5.5]) for (const y of [1.6, 4.5, 7.4]) { win(g, W, L, 'r', u, y, 1.2, 1.45, green); if (y < 7) g.push(tube(0.68, 0.1, green, T(-W / 2 - 0.02, y + 0.72, u, 0, 0, Math.PI / 2)), tube(0.56, 0.16, '#39444a', T(-W / 2 - 0.02, y + 0.72, u, 0, 0, Math.PI / 2))); }
    for (const u of [-4.6, 0, 4.6]) for (const y of [1.6, 4.5]) win(g, W, L, 'a', u, y, 1.1, 1.4, green);
    g.push(box(W * 0.5, 0.16, 1.6, wood, T(W * 0.2, 5.8, -L / 2 - 0.8)), box(1.3, 0.16, 7, wood, T(W * 0.4, 2.9, -L / 2 - 3.9, 0, -0.96))); for (const y of [6.3, 6.8]) g.push(box(W * 0.5, 0.08, 0.08, wood, T(W * 0.2, y, -L / 2 - 1.56))); for (const x of [-0.05, 0.2, 0.45]) g.push(box(0.12, 7.6, 0.12, wood, T(W * x, 3, -L / 2 - 1.5)));
    for (let i = 0; i <= 5; i++) { const z = -L / 2 + (i * L) / 5; g.push(box(3.4, 0.1, 0.1, '#6a6d6b', T(-W / 2 - 1.5, 8.2, z, 0, 0, 0.24)), box(0.08, 2.1, 0.08, '#6a6d6b', T(-W / 2 - 3, 8.8, z)), box(3.6, 0.08, 0.08, '#6a6d6b', T(-W / 2 - 1.5, 9.4, z, 0, 0, -0.24))); } for (const y of [7.8, 9.85]) g.push(box(0.1, 0.1, L, '#6a6d6b', T(-W / 2 - 3, y, 0)));
  });
  // 붉은 벽돌과 통나무 기둥의 3층. 마당 쪽(북)이 앞면이다
  house(25621, 25644, -18, -6.4, (g, W, L) => {
    const brick = '#6f4034', white = '#bdb8ad', log = '#33271f'; g.push(walls(W, L, 9.2, white), box(W + 0.5, 0.18, L + 0.9, '#77736a', T(0, 9.3, 0)));
    for (const f of ['b', 'r'] as const) { const M = f === 'b' ? W : L; for (const [y, h] of [[8.45, 1.3], [5.75, 0.95], [3.15, 0.6]]) on(g, W, L, f, 0, y, M, h, brick, 0.03); for (const y of [3.55, 6.35]) on(g, W, L, f, 0, y, M, 0.24, log, 0.1); const n = f === 'b' ? 3 : 5; for (let i = 0; i <= n; i++) { const u = -M / 2 + 0.2 + ((M - 0.4) * i) / n; g.push(f === 'b' ? cyl(0.2, 0.24, 9.2, 10, log, T(u, 4.6, L / 2 + 0.12)) : cyl(0.2, 0.24, 9.2, 10, log, T(-W / 2 - 0.12, 4.6, u))); if (i < n) { const c = u + (M - 0.4) / n / 2; for (const y of [7.15, 4.7]) win(g, W, L, f, c, y, 1.3, 1.05); } } }
    for (const u of [-3.6, 0, 3.6]) { on(g, W, L, 'b', u, 1.55, 3, 2.1, '#e6e5df', 0.06); on(g, W, L, 'b', u, 1.65, 2.7, 1.7, '#31403c', 0.09); on(g, W, L, 'b', u, 1.65, 0.08, 1.7, '#e6e5df', 0.11); }
  });
  // 그 앞의 둥근 초록 차양
  house(25636, 25642, -6, -2.4, (g, W, L) => { const n = 9, R = W / 2, at = (i: number) => { const a = (Math.PI * i) / n; return [Math.cos(a) * R, 2.1 + Math.sin(a) * 0.75]; }; for (let i = 0; i < n; i++) { const [x0, y0] = at(i), [x1, y1] = at(i + 1); g.push(box(Math.hypot(x1 - x0, y1 - y0) + 0.03, 0.04, L, i % 3 ? '#4d7a66' : '#41695a', T((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(y1 - y0, x1 - x0)))); } for (const x of [-R, R]) for (const z of [-L / 2, 0, L / 2]) g.push(cyl(0.035, 0.035, 2.6, 8, '#9aa09d', T(x, 0.8, z))); });
  // 마당의 초록·흰 천막
  house(25657.5, 25662.5, -11, -6, (g, W, L) => { const R = W / 2; for (const x of [-R, R]) for (const z of [-L / 2, L / 2]) g.push(cyl(0.04, 0.04, 2.8, 8, '#8f9490', T(x, 0.9, z))); const cone = (r0: number, r1: number, h: number, c: string, y: number) => g.push(cyl(r0 * Math.SQRT2, r1 * Math.SQRT2, h, 4, c, T(0, y, 0, Math.PI / 4))); cone(R * 0.62, R * 1.06, 0.75, '#d9d6c9', 2.6); cone(0.12, R * 0.62, 1.25, '#2f7d5f', 3.6); g.push(box(W * 1.06, 0.24, 0.03, '#2f7d5f', T(0, 2.15, -L / 2 - 0.12)), box(W * 1.06, 0.24, 0.03, '#2f7d5f', T(0, 2.15, L / 2 + 0.12)), box(0.03, 0.24, L * 1.06, '#2f7d5f', T(-R - 0.12, 2.15, 0)), box(0.03, 0.24, L * 1.06, '#2f7d5f', T(R + 0.12, 2.15, 0))); });
  // 낮은 통나무집, 파란 지붕
  house(25665.5, 25677.5, -18.2, -6.4, (g, W, L) => { g.push(walls(W, L, 2.7, '#4a352b')); for (let y = 0.15; y < 2.6; y += 0.29) for (const f of ['r', 'a'] as const) on(g, W, L, f, 0, y, f === 'r' ? L + 0.1 : W + 0.1, 0.2, y % 0.58 < 0.3 ? '#533c30' : '#46322a', 0.09); for (const u of [-3.6, 0, 3.6]) win(g, W, L, 'r', u, 1.55, 1.5, 1, '#e8e8e4'); for (const u of [-3, 1.5]) win(g, W, L, 'a', u, 1.55, 1.4, 1, '#e8e8e4'); g.push(gable(W, L - 0.1, 1.45, '#4a352b', T(0, 2.68, 0))); roof(g, W, L, 2.7, 1.45, '#4f8fbd', true, 0.55); });
  // 흰 2층집과 그 앞의 낮은 흰 지붕 가게, 짙은 지붕 가게
  house(25679, 25694.5, -22.5, -8, (g, W, L) => { g.push(walls(W, L, 5.9, '#dcdcd7')); roof(g, W, L, 5.9, 1.2, '#3b4a48', true, 0.4); g.push(gable(W, L - 0.1, 1.2, '#dcdcd7', T(0, 5.88, 0))); for (const u of [-5, -1.7, 1.7, 5]) for (const y of [1.6, 4.4]) win(g, W, L, 'r', u, y, 1.7, 1.2); for (const u of [-4.5, 0, 4.5]) for (const y of [1.6, 4.4]) { win(g, W, L, 'a', u, y, 1.5, 1.15); win(g, W, L, 'b', u, y, 1.5, 1.15); } });
  house(25678.5, 25686.5, -7.2, -3.4, (g, W, L) => { g.push(walls(W, L, 2.6, '#c9cac5')); g.push(box(W + 0.7, 0.14, L + 0.5, '#e4e5e1', T(0, 2.75, 0, 0, 0, -0.06))); for (const u of [-2.4, 0.2, 2.6]) win(g, W, L, 'r', u, 1.35, 1.9, 1.7, '#8d8f8b'); win(g, W, L, 'a', 0, 1.5, 1.8, 1.2); });
  house(25688, 25697, -7.2, -2.6, (g, W, L) => { g.push(walls(W, L, 2.8, '#b9b1a2')); roof(g, W, L, 2.8, 0.7, '#35413f', true, 0.35); g.push(gable(W, L - 0.1, 0.7, '#b9b1a2', T(0, 2.78, 0))); for (const u of [-3, 0, 3]) win(g, W, L, 'r', u, 1.35, 2.2, 1.8, '#6f5b4b'); win(g, W, L, 'b', 0.4, 1.5, 1.8, 1.2, '#6f5b4b'); });
  // 마당의 흰 파라솔 넷
  for (const [s, l] of [[25700.7, -11.6], [25707.8, -12], [25703.3, -20.2], [25712, -20.4]]) if (has(s)) put(s, l, [cyl(0.03, 0.03, 2.5, 8, '#8b8b86', T(0, 1.25, 0)), cyl(0.05, 2.1, 0.55, 4, '#e8e6df', T(0, 2.55, 0, Math.PI / 4)), cyl(0.5, 0.5, 0.05, 14, '#8a7a68', T(0, 0.74, 0))], 0, V(s, l, 0, true).y);
  // 노란 박공벽의 낮은 집
  house(25722, 25730, -26.5, -14.5, (g, W, L) => { g.push(walls(W, L, 2.6, '#c49a45')); g.push(gable(L, W - 0.1, 1.15, '#c49a45', T(0, 2.58, 0, Math.PI / 2))); roof(g, W, L, 2.6, 1.15, '#39403f', false, 0.7); for (const u of [-2, 1.6]) win(g, W, L, 'r', u, 1.45, 1.5, 1.2, '#7a5a34'); for (const u of [-3.5, 0, 3.5]) win(g, W, L, 'a', u, 1.45, 1.6, 1.2, '#7a5a34'); });
  // 연한 회록색 6층 숙소와 옆의 초록 지붕
  house(25747, 25761, -26.5, -13.6, (g, W, L) => {
    const c = '#b4bbab', c2 = '#a3ab9c'; g.push(walls(W, L, 18.6, c), box(W + 0.12, 0.7, L + 0.12, c2, T(0, 18.9, 0)), box(4.6, 2.8, 4.4, c, T(2.4, 20, -3.4)));
    for (let k = 0; k < 6; k++) { const y = 1.7 + k * 3.1; for (const f of ['r', 'l'] as const) for (const u of [-4.8, -1.6, 1.6, 4.8]) win(g, W, L, f, u, y, 1.7, 1.35); for (const f of ['a', 'b'] as const) for (const u of [-3.8, 0.4, 4.2]) win(g, W, L, f, u, y, f === 'a' && u > 4 ? 0.7 : 1.5, 1.2); if (k) for (const f of ['r', 'a', 'b'] as const) on(g, W, L, f, 0, y - 1.35, f === 'r' ? L : W, 0.16, c2, 0.06); }
  });
  house(25744, 25747, -23, -16, (g, W, L) => { g.push(walls(W, L, 3, '#a9aea0')); g.push(box(W + 0.3, 0.14, L + 0.4, '#4f8a69', T(0, 3.1, 0, 0, -0.1))); });
  // 살구색 벽에 붉은 발코니 띠 숙소
  house(25770.5, 25786.5, -27, -12.4, (g, W, L) => {
    const c = '#cfa583', red = '#8e3a36'; g.push(walls(W, L, 15.4, c));
    for (let k = 0; k < 5; k++) { const y = 1.7 + k * 3.05; for (const u of [-5.4, -1.8, 1.8, 5.4]) { win(g, W, L, 'r', u, y, 1.9, 1.7, '#b9bfb4', '#35474a'); if (k) { g.push(box(1, 0.2, 2.9, red, T(-W / 2 - 0.5, y - 1.2, u)), box(0.12, 0.42, 2.9, red, T(-W / 2 - 1, y - 1.05, u))); for (const e of [-1, 1]) g.push(box(1, 0.42, 0.12, red, T(-W / 2 - 0.5, y - 1.05, u + e * 1.4))); g.push(box(0.05, 0.05, 2.9, '#d9dbd8', T(-W / 2 - 1, y - 0.15, u))); for (let j = 0; j < 9; j++) g.push(box(0.03, 0.72, 0.03, '#d9dbd8', T(-W / 2 - 1, y - 0.5, u - 1.36 + j * 0.34))); } } for (const f of ['a', 'b'] as const) for (const u of [-4.6, 0, 4.6]) win(g, W, L, f, u, y, 1.4, 1.2, '#b9bfb4'); if (k) for (const f of ['a', 'b'] as const) on(g, W, L, f, 0, y - 1.3, W, 0.4, red, 0.06); }
    g.push(gable(L, W - 0.1, 2.3, c, T(0, 15.38, 0, Math.PI / 2))); roof(g, W, L, 15.4, 2.3, '#2f423c', false, 0.6);
  });
  // 큰 나무 뒤의 낮은 집: 흰 벽 아래 붉은 벽돌, 파란 지붕
  house(25813, 25829, -27, -19.2, (g, W, L) => { g.push(walls(W, L, 2.9, '#e3e3df')); for (const f of ['r', 'a', 'b'] as const) { const M = f === 'r' ? L : W; on(g, W, L, f, 0, 0.45, M + 0.06, 0.9, '#9b5a46', 0.05); } for (const u of [-6, -3, 0, 3, 6]) win(g, W, L, 'r', u, 1.75, 1.6, 1.1); for (const u of [-1.6, 1.6]) win(g, W, L, 'a', u, 1.75, 1.3, 1.1); g.push(gable(W, L - 0.1, 1.1, '#e3e3df', T(0, 2.88, 0))); roof(g, W, L, 2.9, 1.1, '#5a9dc6', true, 0.6); });
  house(25871, 25879.5, -19, -11.5, (g, W, L) => { g.push(walls(W, L, 2.4, '#7d7b72')); roof(g, W, L, 2.4, 0.7, '#59605b', true, 0.4); g.push(gable(W, L - 0.1, 0.7, '#7d7b72', T(0, 2.38, 0))); win(g, W, L, 'r', 0, 1.4, 1.4, 1); });
  // 25번 앞 물 위의 네모난 전망 자리(참고 자료: 길이 15m, 폭 4.2m). 난간과 기둥은 어림이다
  house(6877.5, 6892.5, 1.75, 5.95, (g, W, L) => { g.push(box(W, 0.24, L, '#b9b5aa', T(0, -0.13, 0))); for (const x of [-W / 2 + 0.3, W / 2 - 0.4]) for (const z of [-L / 2 + 0.6, 0, L / 2 - 0.6]) g.push(cyl(0.2, 0.2, 4, 12, '#a09c92', T(x, -2.2, z))); const post = (x: number, z: number) => g.push(box(0.08, 1.15, 0.08, '#8b8f8e', T(x, 0.55, z))), o = -W / 2 + 0.08; for (let i = 0; i <= 8; i++) post(o, -L / 2 + 0.08 + (i * (L - 0.16)) / 8); for (const z of [-L / 2 + 0.08, L / 2 - 0.08]) for (const x of [-0.6, 0.9]) post(x, z); for (const y of [0.35, 0.6, 0.85, 1.12]) { g.push(box(0.05, 0.05, L - 0.1, '#9a9e9c', T(o, y, 0))); for (const z of [-L / 2 + 0.08, L / 2 - 0.08]) g.push(box(W - 0.4, 0.05, 0.05, '#9a9e9c', T(-0.12, y, z))); } });
  // 63·64번 사이 길가의 컨테이너와 가건물(참고 자료에만 보인다. 높이 2.6m 와 벽은 어림)
  for (const [a, b, far, near, c, top] of [[18515.5, 18526, -6.4, -2.9, '#d9dad7', '#e8e8e4'], [18560, 18568.5, 3.2, 7.6, '#cfd2d0', '#e4e5e2'], [18568.5, 18578.5, 2.6, 7.6, '#8fa3b8', '#3f69a8'], [18578.5, 18587, 3.2, 6.6, '#cfd2d0', '#e4e5e2'], [18592, 18599.6, -5.6, -2.4, '#74867b', '#6d8576'], [18602, 18612.6, -6.2, -2.4, '#6fa0bd', '#3f93c4'], [18602, 18619, 5.6, 8.4, '#7d93ad', '#3a62a0']] as [number, number, number, number, string, string][]) house(a, b, far, near, (g, W, L) => { g.push(walls(W, L, 2.6, c), box(W + 0.12, 0.12, L + 0.12, top, T(0, 2.64, 0))); const f = far > 0 ? 'l' : 'r', n = Math.round(L / 3.4); for (let k = 0; k < n; k++) win(g, W, L, f, (k - (n - 1) / 2) * (L / n), 1.5, 1.4, 1.1); });
}
