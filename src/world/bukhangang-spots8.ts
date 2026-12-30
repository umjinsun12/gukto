import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, cyl, gable, T, tint } from './geo';
import { canvasTexture } from './textures';

type Part = THREE.BufferGeometry;
/** 벽면: r 길 쪽, a 오는 쪽, b 가는 쪽 */
type Face = 'r' | 'a' | 'b';

/** 41~54km 길 오른쪽 건물과 둘레 시설. 146~154번은 2025년 4월 참고 자료의 벽과 층수에 최근 참고 자료의 바닥꼴을 맞췄다.
 *  173·176·177번은 참고 자료가 2015년이라 지금 참고 자료에 남은 건물만 세웠다(173번 앞의 긴 숙소는 풀밭이 되어 없다). 높이와 안 보이는 벽은 어림이고 간판의 글은 넣지 않는다 */
export function buildSpots8({ has, V, put, bar, mesh }: SpotKit) {
  /** 길 오른쪽 집: 처음·끝 거리, 길 쪽·안쪽 옆 거리. 지역 좌표는 x 가 길 쪽(+), z 가 가는 쪽(+) */
  const house = (s0: number, s1: number, near: number, far: number, draw: (g: Part[], W: number, L: number) => void, turn = 0) => {
    const s = (s0 + s1) / 2, l = (near + far) / 2; if (!has(s)) return; const g: Part[] = []; draw(g, far - near, s1 - s0); put(s, l, g, turn, V(s, near, 0, true).y);
  };
  const on = (g: Part[], W: number, L: number, f: Face, u: number, y: number, w: number, h: number, c: string, out = 0.05) => { g.push(f === 'r' ? box(out * 2, h, w, c, T(W / 2, y, u)) : box(w, h, out * 2, c, T(u, y, f === 'a' ? -L / 2 : L / 2))); };
  const win = (g: Part[], W: number, L: number, f: Face, u: number, y: number, w: number, h: number, frame = '#d9dad6', glass = '#39444a') => { on(g, W, L, f, u, y, w + 0.18, h + 0.18, frame, 0.04); on(g, W, L, f, u, y, w, h, glass, 0.055); on(g, W, L, f, u, y, 0.06, h, frame, 0.07); };
  const walls = (W: number, L: number, h: number, c: string) => box(W, h + 1.4, L, c, T(0, h / 2 - 0.7, 0));
  const flat = (g: Part[], W: number, L: number, h: number, c: string, eave = 0.2, tilt = 0) => g.push(box(W + eave * 2, 0.2, L + eave * 2, c, T(0, h + 0.1 + Math.abs(tilt) * W * 0.5, 0, 0, 0, tilt)));
  /** 용마루가 길과 나란한(along) 박공지붕 집 */
  const plain = (s0: number, s1: number, near: number, far: number, h: number, c: string, top: string, n: number, along = true) => house(s0, s1, near, far, (g, W, L) => {
    const A = along ? W : L, B = along ? L : W, up = Math.min(1.6, A * 0.14), r = along ? 0 : Math.PI / 2, a = Math.atan2(up, A / 2), k = Math.hypot(up, A / 2) + 0.4, m = T(0, h, 0, r); g.push(walls(W, L, h, c), gable(A, B - 0.1, up, c, T(0, h - 0.02, 0, r)));
    for (const e of [-1, 1]) g.push(box(k, 0.14, B + 0.7, top, T((e * (A / 2 + 0.35 * Math.cos(a))) / 2, up / 2 - 0.17 * Math.sin(a) + 0.08, 0, 0, 0, -e * a)).applyMatrix4(m));
    for (let y = 1.5; y < h - 0.6; y += 2.8) { for (let i = 0; i < n; i++) win(g, W, L, 'r', -L / 2 + ((i + 0.5) * L) / n, y, Math.min(1.7, (L / n) * 0.6), 1.15); for (const u of [-W / 4, W / 4]) win(g, W, L, 'a', u, y, 1.2, 1.1); }
  });

  // ---- 146번: 비탈 위의 검은 단층 셋. 얕게 기운 지붕, 흰 홈통, 벽 밑의 실외기 ----
  for (const [a, b] of [[42611, 42623.5], [42629, 42643], [42650, 42663.5]]) house(a, b, 12.4, 24.4, (g, W, L) => {
    const c = '#35363a'; g.push(walls(W, L, 3, c)); flat(g, W, L, 3, '#4a4b4c', 0.7, -0.04); g.push(box(0.12, 0.24, L + 1.4, '#2c2d30', T(W / 2 + 0.72, 3.06, 0)));
    for (const u of [-L / 2 + 1.6, -L / 2 + 4, 0.6, L / 2 - 1.8]) win(g, W, L, 'r', u, 1.75, u > 0 ? 1.7 : 1, 1.15, '#1d1e20', '#7f938f'); on(g, W, L, 'r', L / 2 - 4, 1.2, 1, 2.2, '#2d2e32', 0.06);
    g.push(cyl(0.06, 0.06, 2.8, 8, '#dcdcd8', T(W / 2 + 0.12, 1.4, -1.2)), box(0.7, 0.08, 0.08, '#dcdcd8', T(W / 2 + 0.4, 2.85, -1.2))); for (const u of [-3.4, -2.2, 4.4]) g.push(box(0.36, 0.62, 0.86, '#c9cac5', T(W / 2 + 0.35, 0.34, u)), cyl(0.24, 0.24, 0.02, 16, '#8f9290', T(W / 2 + 0.54, 0.34, u, 0, 0, Math.PI / 2)));
    for (const u of [-W / 4, W / 4]) win(g, W, L, 'a', u, 1.7, 1.2, 1.1, '#1d1e20', '#7f938f');
  });

  // ---- 150번: 비탈 위의 검은 쇠 울타리와 흔들 의자, 뒤의 흰 이동식 숙소 ----
  for (let s = 43784; s < 43858; s += 2) {
    if (!has(s)) continue; const p = (t: number, h: number) => { const v = V(s, 13.8, 0, true).lerp(V(s + 2, 13.8, 0, true), t); v.y += h; return v; };
    bar(s, 'cap', 'bar', p(0, -0.3), p(0, 1.45), 0.09); for (const h of [0.14, 1.12, 1.3]) bar(s, 'cap', 'bar', p(0, h), p(1, h), 0.045); for (let k = 1; k < 12; k++) bar(s, 'cap', 'bar', p(k / 12, 0.14), p(k / 12, 1.12), 0.018);
  }
  if (has(43830)) { const w = '#7a4a32'; put(43830, 15.2, [...[-1.1, 1.1].flatMap((z) => [box(0.09, 2.1, 0.09, w, T(-0.35, 1, z, 0, 0, 0.3)), box(0.09, 2.1, 0.09, w, T(0.35, 1, z, 0, 0, -0.3))]), box(1.5, 0.08, 2.7, '#6a3e2a', T(0, 2.05, 0)), box(0.5, 0.06, 1.5, w, T(0, 0.5, 0)), box(0.06, 0.5, 1.5, w, T(-0.24, 0.8, 0))], 0, V(43830, 15.2, 0, true).y); }
  for (const [s, l, t] of [[43799, 19, 0], [43818, 32.5, 0.5], [43829, 33, 0.5], [43838, 33, 0], [43847, 33.4, 0], [43854, 33.4, 0]]) if (has(s)) put(s, l, [box(t === 0 && l < 20 ? 3 : 6.6, 2.5, t === 0 && l < 20 ? 11 : 2.6, '#e3e4e0', T(0, 1.6, 0)), box(t === 0 && l < 20 ? 3.06 : 4, 0.8, t === 0 && l < 20 ? 6 : 2.66, '#4a565c', T(0, 1.9, 0)), box(3, 0.4, 2, '#5b5d5c', T(0, 0.2, 0))], t, V(s, l, 0, true).y);

  // ---- 151번: 벽돌 숙소 셋(지붕이 서로 엇갈려 기운 2층), 앞의 흰 담과 천막 둘, 큰 돌을 쌓은 축대 ----
  [44123.8, 44130.4, 44137].forEach((s, i) => house(s - 3.1, s + 3.1, 34, 45, (g, W, L) => {
    const c = '#6b544a', h = 6.6, up = 1.3; g.push(walls(W, L, h, c), box(W, 0.1, L, c, T(0, h, 0)), box(W * 0.45, 2.2, L * 0.62, c, T(-W * 0.24, h + 1, L * 0.12)));
    const side = [new THREE.Vector2(-L / 2, 0), new THREE.Vector2(L / 2, 0), new THREE.Vector2(-L / 2, up)], e = new THREE.ExtrudeGeometry(new THREE.Shape(side), { depth: W, bevelEnabled: false }); e.translate(0, 0, -W / 2); g.push(tint(e, c, T(0, h, 0, Math.PI / 2)));
    g.push(box(W + 0.5, 0.16, Math.hypot(L, up) + 0.3, '#2c2f31', T(0, h + up / 2 + 0.1, 0, 0, Math.atan2(up, L))));
    win(g, W, L, 'r', 0.2, 5.3, 3.4, 0.9, '#26282a', '#2f3b40'); win(g, W, L, 'r', 0, 1.35, 4.2, 2.3, '#26282a', '#3a4a4c'); on(g, W, L, 'r', 0, 2.75, L, 0.14, '#33363a', 0.12); for (const u of [-2, 2]) win(g, W, L, 'a', u, 4.8, 1.4, 1, '#26282a', '#2f3b40'); if (i === 0) win(g, W, L, 'a', 0, 1.6, 2, 1.4, '#26282a', '#2f3b40');
  }));
  if (has(44130)) {
    const g: Part[] = [box(0.25, 1.1, 22, '#dfe0dc', T(3.4, 0.35, 0))]; for (const z of [-5.5, 3.4]) { for (const x of [-1.6, 1.6]) for (const e of [-1.7, 1.7]) g.push(cyl(0.04, 0.04, 2.3, 6, '#c9cac6', T(x, 1.15, z + e))); g.push(cyl(0.08, 2.55, 1.1, 4, '#dcdbd6', T(0, 2.85, z, Math.PI / 4)), box(3.4, 0.3, 3.6, '#dcdbd6', T(0, 2.2, z)), box(3.3, 1.9, 0.04, '#cfcec9', T(0, 1.15, z + 1.72))); }
    put(44130, 29.6, g, 0, V(44130, 27.4, 0, true).y + 0.5);
    const rocks: Part[] = []; let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (const [y, k] of [[0, 1], [0.62, 0.8]]) for (let z = -12; z < 12; z += 1.15 * k + r() * 0.5) { const w = (0.5 + r() * 0.6) * k, m = new THREE.Vector3(0.7, 0.52, 0.85).multiplyScalar(w); rocks.push(cyl(m.x * 0.62, m.x, m.y * 1.9, 6, ['#7a7a73', '#6a6b65', '#85847b'][Math.floor(r() * 3)], T(-y * 0.8 + r() * 0.2, y + 0.18, z, r() * 3, 0.4 * (r() - 0.5), 0.4 * (r() - 0.5), 1, 1, m.z / m.x))); }
    put(44130, 25.6, rocks, 0, V(44130, 24.6, 0, true).y);
  }
  // 그 뒤의 흰 단층(참고 자료의 꺾인 흰 지붕)
  house(44171, 44176.5, 18.5, 27, (g, W, L) => { g.push(walls(W, L, 3.2, '#d8d9d4')); flat(g, W, L, 3.2, '#e8e9e5', 0.5); for (const u of [-1.4, 1.4]) win(g, W, L, 'r', u, 1.5, 1.9, 1.9, '#5d6062'); });
  house(44177, 44183, 22, 35, (g, W, L) => { g.push(walls(W, L, 3.2, '#d8d9d4')); flat(g, W, L, 3.2, '#e8e9e5', 0.5); for (const u of [-4, 0, 4]) win(g, W, L, 'a', u, 1.5, 2.4, 1.9, '#5d6062'); }, -0.35);
  plain(44117.5, 44139, 47.5, 52, 3, '#c9cac5', '#3b4650', 5);

  // ---- 152번: 노출 콘크리트 세 채. 안쪽이 높고 길 쪽은 낮은 테라스 ----
  for (const [a, b] of [[44438.4, 44446.6], [44449, 44457], [44461, 44468]]) house(a, b, 18, 40, (g, W, L) => {
    const c = '#a19d92', x0 = W / 2; g.push(walls(W, L, 6.2, c), box(W * 0.58, 3.6, L, c, T(-W * 0.21, 7.9, 0)), box(W * 0.6, 0.16, L + 0.1, '#d9dad6', T(-W * 0.21, 9.75, 0)), box(W * 0.4, 0.05, L - 0.6, '#5f8580', T(W * 0.29, 6.24, 0)), box(W * 0.42, 0.9, 0.2, c, T(W * 0.29, 6.6, -L / 2 + 0.1)), box(W * 0.42, 0.9, 0.2, c, T(W * 0.29, 6.6, L / 2 - 0.1)));
    for (let z = -L / 2 + 0.3; z < L / 2; z += 0.9) g.push(box(0.05, 1, 0.05, '#4c5052', T(x0 - 0.1, 6.7, z))); g.push(box(0.06, 0.06, L, '#4c5052', T(x0 - 0.1, 7.2, 0)));
    on(g, W, L, 'r', 0, 4.4, L * 0.7, 2.2, '#5c7a80', 0.06); on(g, W, L, 'r', 0, 1.5, L * 0.7, 2.2, '#48585c', 0.06); for (const y of [1.5, 4.4]) for (const u of [-0.23, 0, 0.23]) on(g, W, L, 'r', L * u, y, 0.07, 2.2, '#2f3436', 0.08); on(g, W, L, 'a', 4, 4.4, 3.2, 1.6, '#5c7a80', 0.05);
  });
  if (has(44453)) put(44453, 16.6, Array.from({ length: 16 }, (_, i) => box(0.06, 1.5, 1.9, '#8d8a80', T(0, 0.7, -15 + i * 2))), 0, V(44453, 16.6, 0, true).y); // 앞의 가는 나무 울타리

  // ---- 154번: 붉은 갈색 숙소와 흰 숙소 둘, 길가의 네 층짜리 집 ----
  house(45016, 45039, 36.5, 50, (g, W, L) => {
    const c = '#7c4a39', deep = '#623a2d'; g.push(walls(W, L, 8.7, c), box(W * 0.8, 2.6, L * 0.9, '#7c6a5c', T(-W * 0.1, 10, 0)), box(W * 0.8 + 0.9, 0.2, L * 0.9 + 0.9, '#4c3a35', T(-W * 0.1, 11.4, 0)));
    for (let i = 0; i < 6; i++) { const u = -L / 2 + ((i + 0.5) * L) / 6; for (const y of [1.5, 4.4, 7.3]) { on(g, W, L, 'r', u, y, L / 6 - 0.6, 2.1, '#3b302b', 0.04); on(g, W, L, 'r', u, y - 0.05, L / 6 - 1.6, 1.9, '#73807f', 0.06); g.push(box(0.06, 0.06, L / 6 - 0.5, '#2e2a28', T(W / 2 + 0.75, y - 0.2, u)), box(0.05, 0.6, L / 6 - 0.6, '#4a3b34', T(W / 2 + 0.75, y - 0.62, u))); } win(g, W * 0.6, L, 'r', u, 10, L / 6 - 0.7, 1.7, '#c9c8c2', '#6b787c'); }
    for (const y of [0, 2.95, 5.85, 8.75]) g.push(box(0.95, 0.28, L + 0.2, c, T(W / 2 + 0.45, y, 0))); for (let i = 0; i <= 6; i++) g.push(box(0.9, 8.8, 0.32, i % 6 ? c : deep, T(W / 2 + 0.45, 4.4, -L / 2 + (i * L) / 6))); for (const y of [1.6, 4.5, 7.4]) for (const u of [-3.5, 3.5]) win(g, W, L, 'a', u, y, 1.6, 1.3, '#c9c8c2');
  }, 0.35);
  plain(45060, 45079.5, 72, 89, 8.4, '#d6d7d2', '#383b3f', 5); plain(45072.5, 45079, 61, 70, 5.8, '#a8624a', '#8d4a3c', 2, false);
  house(45082, 45112, 71, 82, (g, W, L) => { g.push(walls(W, L, 8.6, '#d9dad5')); flat(g, W, L, 8.6, '#3c4044', 0.5, -0.06); for (const y of [1.5, 4.3, 7.1]) for (let i = 0; i < 8; i++) win(g, W, L, 'r', -L / 2 + ((i + 0.5) * L) / 8, y, 2.2, 1.4, '#4a4d50', '#48555a'); });
  plain(45104, 45111, 54, 69, 3.4, '#b9bab4', '#4b86b4', 2, false);
  // 45.11km 의 베이지 건물은 축대와 함께 bukhangang-terraces.ts 에서 세운다

  // ---- 173번: 지금 참고 자료에 있는 길 건너 집들 ----
  plain(50476, 50479, 21, 27, 2.6, '#b8b5aa', '#a7a59c', 1); plain(50484, 50490, 31, 34.5, 2.6, '#c4c1b6', '#b0aea6', 2); // 50.5km 뒤의 상자 집 여덟은 같은 자리에 구운 건물(y250)과 겹쳐 서서 뺐다

  // ---- 176·177번: 파란 지붕 두 동을 붙인 집과 앞의 흰 창고, 산 밑의 집들 ----
  plain(51364.5, 51373, 36, 55, 4, '#bcc4c6', '#86c0d6', 2, false); plain(51373.5, 51383, 37, 54, 4, '#bcc4c6', '#7fbcd6', 2, false); plain(51355, 51365.5, 30, 34, 2.8, '#d5d6d1', '#dedfd9', 3);
  if (has(51360)) put(51360, 46, [-5.5, -3.2, -0.9, 1.4, 3.7].map((x) => box(1, 0.05, 5, '#cdb548', T(-x, 2.9, 0))), 0, V(51360, 46, 0, true).y);
  plain(51246, 51252.5, 37, 46, 5.6, '#d9dad5', '#c9cac5', 2); plain(51297, 51308, 64, 80, 3.8, '#a9aaa4', '#7f868c', 3, false); plain(51546, 51555, 62, 71, 4.6, '#d8d9d4', '#7fb4cf', 2, false); plain(51592, 51600, 69, 73, 2.8, '#bfc5c0', '#58a08b', 2);

  // 176번 앞의 찻길 거울: 주황 기둥, 이쪽에서는 회색 뒷면이 보인다
  if (has(51259)) put(51259, 5.9, [cyl(0.05, 0.05, 3.2, 10, '#c4562c', T(0, 1.4, 0)), cyl(0.42, 0.42, 0.05, 28, '#8f9496', T(0, 2.9, -0.06, 0, Math.PI / 2)), cyl(0.44, 0.44, 0.03, 28, '#c4562c', T(0, 2.9, -0.02, 0, Math.PI / 2))]);
  // ---- 177번 뒤 쉼터 마당(51.64~51.76km): 참고 자료의 붉은 바닥, 하늘색 산책로, 해 무늬 반원과 흙 반원, 둥근 꽃 무늬 둘을 한 장에 그린다 ----
  if (has(51696)) {
    const A = 51637, B = 51757, L0 = -36.5, L1 = -1.68, K = 24, W = Math.round((B - A) * K), H = Math.round((L1 - L0) * K), X = (s: number) => (s - A) * K, Y = (l: number) => (l - L0) * K;
    const tex = canvasTexture(W, H, (g) => {
      const path = (pts: [number, number][], close = true) => { g.beginPath(); pts.forEach(([s, l], i) => (i ? g.lineTo(X(s), Y(l)) : g.moveTo(X(s), Y(l)))); if (close) g.closePath(); }, disc = (s: number, l: number, r: number, c: string, a0 = 0, a1 = Math.PI * 2) => { g.fillStyle = c; g.beginPath(); g.moveTo(X(s), Y(l)); g.arc(X(s), Y(l), r * K, a0, a1); g.fill(); };
      const sky = '#a3bfcb', red = '#a5584a', sand = '#8d7f6c'; g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.lineCap = 'round';
      path([[51642.6, -1.6], [51642.8, -8], [51646, -13], [51652, -14.6], [51658, -18.4], [51664, -18.9], [51670, -17.6], [51686, -20], [51697, -17.6], [51709, -17.6], [51714, -10], [51722, -10], [51728, -14], [51736, -16.2], [51742, -15.6], [51748, -12.4], [51752.8, -10], [51752.8, -1.6]]); g.fillStyle = red; g.fill();
      const walk = (w: number, pts: [number, number][]) => { path(pts, false); g.strokeStyle = sky; g.lineWidth = w * K; g.stroke(); };
      walk(3, [[51641.3, -1], [51641.3, -8.4], [51644, -13], [51647, -17]]); walk(3, [[51656, -20.2], [51674, -20]]); walk(2.8, [[51695, -18.8], [51712, -18.8]]); walk(3, [[51722, -17], [51739, -17]]); walk(2.2, [[51739, -17], [51746, -13.6], [51753.6, -10]]); walk(2.2, [[51753.6, -10], [51753.6, -1]]);
      disc(51650.1, -20, 9.4, sky); disc(51650.1, -20, 5.6, sand); disc(51650.1, -20, 1.2, '#a9b6b8'); g.strokeStyle = '#75614f'; g.lineWidth = 0.6 * K; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(X(51650.1), Y(-20), 4.6 * K, i * 1.047, i * 1.047 + 0.5); g.stroke(); }
      disc(51684, -21.2, 14, sky, Math.PI, 0); disc(51684, -21.2, 12.2, '#c89a3c', Math.PI, 0);
      // 해 무늬: 가운데 노란 해와 초록·하늘 햇살
      for (let i = 0; i < 6; i++) { const a = Math.PI + ((i + 0.5) * Math.PI) / 6; g.beginPath(); g.moveTo(X(51684), Y(-21.2)); g.lineTo(X(51684) + Math.cos(a - 0.05) * 12 * K, Y(-21.2) + Math.sin(a - 0.05) * 12 * K); g.lineTo(X(51684) + Math.cos(a + 0.05) * 12 * K, Y(-21.2) + Math.sin(a + 0.05) * 12 * K); g.fillStyle = i % 2 ? '#6b8068' : '#8fb0bd'; g.fill(); } disc(51684, -21.2, 3, '#d3ab4c', Math.PI, 0);
      disc(51684, -21.2, 13.6, '#847767', 0, Math.PI); disc(51684, -21.2, 10.2, sand, 0, Math.PI); g.strokeStyle = '#6d6257'; g.lineWidth = 0.12 * K; for (const r of [10.8, 11.6, 12.4, 13.2]) { g.beginPath(); g.arc(X(51684), Y(-21.2), r * K, 0.25, Math.PI - 0.25); g.stroke(); } g.fillStyle = '#8ba0b6'; g.fillRect(X(51671.6), Y(-21.5), 24.8 * K, 0.5 * K);
      disc(51717.8, -16.4, 8, sky); disc(51717.8, -16.4, 5.4, '#9c9a90'); disc(51717.8, -16.4, 4.4, '#b1c3c8'); g.fillStyle = '#7d95a0'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.ellipse(X(51717.8) + Math.cos(a) * 2.5 * K, Y(-16.4) + Math.sin(a) * 2.5 * K, 1.3 * K, 0.5 * K, a, 0, 7); g.fill(); } disc(51717.8, -16.4, 0.8, '#a0859a');
      // 낡은 얼룩: 있는 자리에만
      g.globalCompositeOperation = 'source-atop'; let q = 11; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 42596; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,34,28,.1)' : 'rgba(255,250,240,.1)'; const w = 1 + r() * 2.4; g.fillRect(r() * W, r() * H, w, w); } for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, R = (0.6 + r() * 2.4) * K, f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, r() < 0.6 ? 'rgba(60,50,42,.12)' : 'rgba(240,232,220,.1)'); f.addColorStop(1, 'rgba(60,50,42,0)'); g.fillStyle = f; g.fillRect(x - R, y - R, 2 * R, 2 * R); } g.globalCompositeOperation = 'source-over';
    }, false);
    const n = 60, m = 24, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = A + ((B - A) * i) / n, l = L0 + ((L1 - L0) * j) / m, p = V(s, l, l > -8 ? 0.006 : 0.05, l <= -8); pos.push(p.x, p.y, p.z); uv.push(i / n, 1 - j / m); if (i < n && j < m) { const c = i * (m + 1) + j; idx.push(c, c + 1, c + m + 1, c + 1, c + m + 2, c + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mesh(g, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })).userData.floor = true;
    // 흙 반원 둘레의 낮은 돌계단과 파란 지붕의 쉼터(참고 자료: 9.5×8m, 높이 2.7m 는 어림)
    const O = V(51684, -21.2, 0, true); if (has(51684)) { const p: Part[] = []; for (const [R, h] of [[11.2, 0.18], [12.4, 0.36], [13.6, 0.54]]) for (let i = 0; i < 16; i++) { const a = 0.3 + ((i + 0.5) * (Math.PI - 0.6)) / 16; p.push(box((R * (Math.PI - 0.6)) / 16 + 0.06, h, 0.45, '#857d70', T(-Math.sin(a) * R, h / 2, Math.cos(a) * R, -a))); } put(51684, -21.2, p, 0, O.y + 0.03); }
    if (has(51705.4)) put(51705.4, -12.5, [box(8, 0.12, 9.6, '#3f67a8', T(0, 2.75, 0)), ...[-3.7, 3.7].flatMap((x) => [-4.4, 0, 4.4].map((z) => box(0.14, 2.7, 0.14, '#8d9294', T(x, 1.35, z)))), ...[-3.7, 0, 3.7].map((x) => box(0.1, 0.14, 9.4, '#8d9294', T(x, 2.6, 0)))], 0, V(51705.4, -12.5, 0, true).y);
  }

}
