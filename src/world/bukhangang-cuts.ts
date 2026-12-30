import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, T } from './geo';
import { loopOuter } from '../sections/bukhangang.lake';

/** 62.6~63.08km 찻길 왼쪽의 관 난간과 철망. 모양과 자리는 2025년 4월 참고 자료, 칸 간격은 어림 */
export function buildCuts({ has, V, bar, put }: SpotKit) {
  /** 점을 잇는 관 울타리: 2m 마다 기둥, 위아래 가로대, 그 사이 가는 철망. lift 는 길 높이에서 잰 밑(담 위), 적지 않으면 땅 위 */
  const pipe = (pts: [number, number][], h: number, lift?: number) => {
    for (let k = 1; k < pts.length; k++) {
      const [s0, a] = pts[k - 1], [s1, b] = pts[k], n = Math.max(1, Math.round(Math.hypot(s1 - s0, b - a) / 2)), at = (i: number, y: number) => { const s = s0 + ((s1 - s0) * i) / n, l = a + ((b - a) * i) / n; return lift === undefined ? V(s, l, y, true) : V(s, l, lift + y); };
      for (let i = 0; i < n; i++) { const s = s0 + ((s1 - s0) * i) / n; if (!has(s) || !has(s1)) continue;
        bar(s, 'silver', 'tube', at(i, -0.1), at(i, h), 0.07); if (i === n - 1 && k === pts.length - 1) bar(s, 'silver', 'tube', at(n, -0.1), at(n, h), 0.07);
        for (const y of [h, 0.12]) bar(s, 'silver', 'tube', at(i, y), at(i + 1, y), 0.05);
        for (let y = 0.27; y < h - 0.05; y += 0.15) bar(s, 'silver', 'bar', at(i, y), at(i + 1, y), 0.01);
        for (let j = 1; j < 12; j++) bar(s, 'silver', 'bar', at(i + j / 12, 0.12), at(i + j / 12, h), 0.008); }
    }
  };
  // 217번 갓길 바깥 턱 위의 키 큰 철망
  pipe([[62548, -12.4], [62562, -16.2], [62586, -14.4]], 2.1, 0.3); pipe([[62896, -10.07], [63004, -10.07]], 2.4, 0.6);
  // 217번: 빈터 뒤, 빈터 북쪽 길가, 무늬 담 위. 216번: 63.004km 뒤 담 위
  pipe([[62587, -29.4], [62611, -29.4]], 1.1); pipe([[62612, -10.8], [62628, -10.7]], 1.1); pipe([[62628, -10.75], [62736, -10.75]], 1.1, 0.8); pipe([[63004, -10.05], [63076, -10.05]], 1.1, 0.8);
  // ---- 58.75~59.3km 물 쪽 난간(2025년 4월 참고 자료). 바뀌는 자리는 참고 자료 사이 20m 안에서 어림 ----
  /** 기둥 gap m 마다, 가로대는 높이를 적는다 */
  const railing = (from: number, to: number, lat: number, gap: number, mat: string, post: number, tall: number, rails: number[], thick: number, shape: 'bar' | 'tube') => {
    const n = Math.round((to - from) / gap), d = (to - from) / n; for (let i = 0; i <= n; i++) { const s = from + i * d; if (!has(s)) continue; bar(s, mat, 'bar', V(s, lat, -0.2), V(s, lat, tall), post); if (i < n && has(s + d)) for (const y of rails) bar(s, mat, shape, V(s, lat, y), V(s + d, lat, y), thick); }
  };
  railing(58754, 58920, 3.42, 2, 'twig', 0.15, 1.18, [0.3, 0.66, 1.02], 0.09, 'bar'); // 짙은 갈색 기둥에 가로대 셋
  railing(58920, 58962, 3.42, 3, 'knit', 0.09, 1.1, [0.42, 0.76, 1.1], 0.07, 'tube'); for (let s = 58922; s < 58960; s += 8) if (has(s)) bar(s, 'curb', 'bar', V(s, 3.7, 0.1), V(s + 6.5, 3.7, 0.1), 0.2, 0.4); // 회색 관 셋과 뒤의 낮은 콘크리트 턱
  for (const [a, b] of [[58962, 59136], [59205, 59300]]) railing(a, b, 3.42, 2, 'cap', 0.12, 1.16, [0.22, 0.44, 0.66, 0.88, 1.08], 0.045, 'tube'); // 검은 쇠기둥에 가는 가로대 다섯
  // ---- 62.54~62.57km 물 위의 배 모양 건물. 바닥꼴과 지붕 색은 참고 자료, 옆면은 2025년 4월 참고 자료(글자는 뺌). 물 위 높이는 참고 자료에서 잰 어림 ----
  if (has(62556)) {
    const W = 10.5, L = 32.5, red = '#8d2b31', dark = '#24292b', g = [box(W + 0.4, 0.55, L + 0.6, '#3d4346', T(0, 0.12, 0)), box(W - 0.6, 1.15, L - 0.5, red, T(0, 0.95, 0)), box(W, 0.14, 14, '#dadfe0', T(0, 2.42, -L / 2 + 7)), box(W, 0.14, L - 14, '#2f3638', T(0, 2.42, 7)), box(W - 0.4, 0.9, L - 0.3, '#8a8d8b', T(0, 1.92, 0))];
    // 길 쪽: 위에 옅은 현수막 띠, 밑에 어두운 문과 창, 북쪽 끝의 풀빛 천막
    g.push(box(0.08, 0.86, 26, '#cfd0cb', T(W / 2 + 0.02, 1.93, -1.5)), box(0.1, 0.9, 3.4, '#44564f', T(W / 2 - 0.26, 0.9, 14.2))); for (const [z, w] of [[9.6, 3.4], [4.6, 4.2], [-0.6, 3.6], [-5.6, 3]]) g.push(box(0.1, 0.86, w, dark, T(W / 2 - 0.26, 0.98, z)));
    g.push(box(2, 0.12, 3, '#a63a49', T(W / 2 + 0.6, 1.42, 9.6, 0, 0, -0.35)));
    // 지붕 위의 붉은 칸들
    g.push(box(4, 0.75, 8.2, '#a3262d', T(-3, 2.85, 10.6)), box(3.3, 0.7, 3.7, '#b5606a', T(-3, 2.82, 4.2)), box(3.2, 0.6, 4, '#a3343c', T(3.4, 2.78, 11)));
    for (const [a, b, c, d] of [[-W / 2, -L / 2, -W / 2, L / 2], [W / 2, -L / 2, W / 2, L / 2], [-W / 2, L / 2, W / 2, L / 2], [-W / 2, -L / 2, W / 2, -L / 2]]) { const n = Math.round(Math.hypot(c - a, d - b) / 2.6), z = a === c; for (let i = 0; i <= n; i++) g.push(box(0.05, 1, 0.05, '#b9b2aa', T(a + ((c - a) * i) / n, 2.95, b + ((d - b) * i) / n))); for (const y of [2.95, 3.45]) g.push(box(z ? 0.05 : W, 0.05, z ? L : 0.05, '#b9b2aa', T((a + c) / 2, y, (b + d) / 2))); }
    const base = V(62556, 22.6, 0).y - 1.95; put(62556, 22.6, g, 0.056, base);
    // 마당에서 내려가는 건널판과 파란 난간
    const a = V(62551, 7.4, 0), b = V(62553, 17.6, 0).setY(base + 0.6); bar(62551, 'steel', 'bar', a, b, 1.3, 0.1); for (const o of [-0.7, 0.7]) for (const y of [0.55, 1]) bar(62551, 'sky', 'bar', a.clone().add(new THREE.Vector3(0, y, o)), b.clone().add(new THREE.Vector3(0, y, o)), 0.05);
  }
  // 물가 마당 바깥선의 파란 난간. 건널판 자리는 비운다
  const yard: [number, number][] = [[62514, 5], [62520, 7], [62527, 9.6], [62533, 11.3], [62540, 10.4], [62547, 8.4], [62550, 7.8], [62552.2, 7.2], [62556, 6.4]], pts: [number, number][] = [];
  for (let k = 1; k < yard.length; k++) { const [s0, l0] = yard[k - 1], [s1, l1] = yard[k], n = Math.max(1, Math.round((s1 - s0) / 2.4)); for (let i = 0; i < n; i++) pts.push([s0 + ((s1 - s0) * i) / n, l0 + ((l1 - l0) * i) / n - 0.15]); } pts.push([62556, 6.25]);
  pts.forEach(([s, l], i) => { if (!has(s)) return; const a = V(s, l, 0), up = (v: THREE.Vector3, y: number) => v.clone().setY(v.y + y); bar(s, 'post', 'tube', up(a, -0.3), up(a, 1.1), 0.09); const q = pts[i + 1]; if (!q || (s > 62549 && s < 62552)) return; const b = V(q[0], q[1], 0); bar(s, 'hand', 'tube', up(a, 1.1), up(b, 1.1), 0.07); for (const y of [0.38, 0.72]) bar(s, 'sky', 'bar', up(a, y), up(b, y), 0.05, 0.13); });
  // 62.73~62.95km, 63.35~63.6km 물가의 검은 쇠 난간과 그 밑 콘크리트 턱(2025년 4월 참고 자료). 끝 자리는 참고 자료 사이에서 어림
  for (const [a, b] of [[62733, 62947], [63351, 63600]]) { railing(a, b, 1.95, 2, 'cap', 0.12, 1.2, [0.3, 0.52, 0.74, 0.96, 1.14], 0.045, 'tube'); for (let s = a; s < b - 1; s += 4) if (has(s) && has(s + 4)) bar(s, 'curb', 'bar', V(s, 1.95, 0.02), V(Math.min(b, s + 4), 1.95, 0.02), 0.26, 0.26); }
  // 60.87~60.93km 굽이 바깥쪽의 검고 흰 콘크리트 턱(2025년 4월 참고 자료). 높이와 토막 길이는 어림
  for (let s = 60870, i = 0; s < 60930; s += 1.5, i++) if (has(s) && has(s + 1.5)) bar(s, i % 2 ? 'cap' : 'curb', 'bar', V(s, loopOuter(s, 0.4), 0.14), V(s + 1.5, loopOuter(s + 1.5, 0.4), 0.14), 0.28, 0.42);
  // 62.9~63.0km 키 큰 철망의 길 쪽으로 꺾인 머리
  for (let s = 62896; s < 63004; s += 2) if (has(s)) { const p = V(s, -10.07, 3), q = new THREE.Vector3().copy(V(s, -9.75, 3.35)); bar(s, 'silver', 'bar', p, q, 0.06); }
}
