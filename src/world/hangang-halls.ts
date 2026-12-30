import * as THREE from 'three';
import { lerp, toLocal } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { box, cyl, merge, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 여의도 물 위 건물 두 채와 물놀이장 앞. 47·48번 참고 자료의 화소로 모서리 방향과 높이를 재고, 자리와 크기는 46번 참고 자료로 맞췄다.
 *  건물 좌표: x 긴 쪽(하류 → 상류), y 물에서 잰 높이, z 강둑 쪽 */
type G = THREE.BufferGeometry;
class Parts {
  solid: G[] = []; glass: G[] = []; ribs: G[] = [];
  add(...g: G[]) { this.solid.push(...g); return this; }
  pane(w: number, h: number, x: number, y: number, z: number, ry = 0, c = '#4a5c62') { this.glass.push(box(w, h, 0.05, c, T(x, y, z, ry))); }
  /** 두 점을 잇는 각재 */
  bar(a: [number, number, number], b: [number, number, number], w: number, c: string, h = w) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), m = new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(Math.abs(d.y) > l * 0.99 ? 1 : 0, Math.abs(d.y) > l * 0.99 ? 0 : 1, 0)).setPosition(A.add(B).multiplyScalar(0.5)); this.solid.push(tint(new THREE.BoxGeometry(w, h, l), c, m)); }
  /** 난간: 기둥과 가로대 셋 */
  rail(a: [number, number, number], b: [number, number, number], c: string, h = 1.05, gap = 1.5) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap)), at = (t: number, y: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t)]; for (let i = 0; i <= n; i++) this.bar(at(i / n, 0), at(i / n, h), 0.045, c); for (const y of [h, h * 0.66, h * 0.33]) this.bar(at(0, y), at(1, y), y === h ? 0.055 : 0.03, c); }
  /** 벽 옆모습을 두께만큼 밀어낸다. pts 는 [x, y] */
  slab(pts: [number, number][], z0: number, z1: number, c: string, rib = false) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); (rib ? this.ribs : this.solid).push(tint(g, c)); }
}
const flat = (g: G[]) => merge(g.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }));

/** 여의도 한강안전센터(47번): 유리로 두른 위층이 물 위로 나와 가는 기둥에 얹히고, 지붕은 상류 쪽으로 휘어 내려온다 */
function safety(): Parts {
  const p = new Parts(), W = '#c9cdcc', roof = (x: number) => 15.9 - (x > -6 ? 4.4 * Math.pow((x + 6) / 27, 1.8) : 0), Z = 11.5;
  // 부선과 아래 두 층
  p.add(box(42, 2.5, 25, '#8d9493', T(0, 0.55, 0)), box(42.3, 0.3, 25.3, '#dfe2df', T(0, 1.75, 0)));
  p.add(box(27, 8.8, 17, W, T(5.5, 5.3, -1.5)), box(9.5, 8.8, 8, '#737b7c', T(-12.4, 5.3, 3.2)));
  p.add(box(27.6, 0.24, 3.4, '#e6e8e5', T(5.5, 5.15, 9.3)));
  p.rail([-8, 5.27, 10.9], [19, 5.27, 10.9], '#eceeeb'); p.rail([-20.6, 1.9, 12.2], [20.6, 1.9, 12.2], '#e4e6e3'); p.rail([-20.6, 1.9, -12], [-20.6, 1.9, 12.2], '#e4e6e3');
  for (const [y, xs] of [[3.35, [-5.5, -1.6, 2.2, 6.4, 10.2, 14, 17]], [7, [-6, -2.4, 0.4, 4.2, 8, 11.6, 15.6]]] as [number, number[]][]) xs.forEach((x, i) => { if (i % 3 === 1) { p.add(box(1.05, 2.15, 0.08, '#59666b', T(x, y - 0.45, 7.03)), box(1.25, 2.3, 0.05, '#c3c8c6', T(x, y - 0.4, 7.01))); } else { p.pane(1.7, 1.15, x, y + 0.1, 7.05); p.add(box(1.9, 1.35, 0.05, '#c9cdca', T(x, y + 0.1, 7.02)), box(0.06, 1.15, 0.04, '#e6e8e5', T(x, y + 0.1, 7.09))); } });
  for (const [x, z] of [[-9.6, 10.8], [-14.6, 10.8], [-19.4, 10.8]]) p.add(cyl(0.42, 0.42, 9, 18, '#e4e6e4', T(x, 5.3, z)));
  for (const x of [-4.4, 1.2, 6.8, 12.4, 18.2]) p.add(cyl(0.16, 0.16, 8.8, 10, '#e4e6e4', T(x, 5.3, 10.9)));
  for (const z of [5.4, 0, -5.4, -10.8]) p.add(cyl(0.2, 0.2, 9, 10, '#7f8786', T(-19.6, 5.3, z)));
  p.bar([-17, 0.9, 4.5], [-9.5, 5.2, 4.5], 0.9, '#aab0ae', 0.16); p.rail([-17, 0.9, 5], [-9.5, 5.2, 5], '#d5d8d5');
  // 위층 바닥 띠: 강둑 쪽은 희고 하류 쪽은 푸른 회색
  p.slab([[-22.4, 9.9], [17.5, 9.9], [17.5, 12.1], [-22.9, 12.1]], -12.2, 12.2, W); p.add(box(0.3, 2.1, 24.36, '#6f7f87', T(-22.8, 11.0, 0, 0, 0, 0.21)), box(40.4, 0.14, 0.12, '#b6bcba', T(-2.6, 11.95, 12.26)), box(40, 0.1, 0.1, '#b6bcba', T(-2.6, 10.05, 12.24)));
  p.bar([-19.9, 9.95, 12.27], [-20.9, 12.05, 12.27], 0.3, '#c43a33', 0.05); p.bar([-19.3, 9.95, 12.27], [-20.3, 12.05, 12.27], 0.16, '#2b4f9b', 0.05); p.add(cyl(0.62, 0.62, 0.08, 24, '#d8b23a', T(-14.6, 11, 12.24, 0, Math.PI / 2)), cyl(0.44, 0.44, 0.1, 24, '#e9ebe8', T(-14.6, 11, 12.25, 0, Math.PI / 2)));
  // 유리 벽: 앞은 굵은 흰 세로대, 옆은 가는 창살
  const top = (x: number) => roof(x) - 0.3, N = 29;
  for (let i = 0; i < N; i++) { const x0 = -20 + (i * 38) / N, x1 = -20 + ((i + 1) * 38) / N, y = Math.min(top(x0), top(x1)); if (y - 12.1 < 0.5) continue; for (const s of [-1, 1]) { p.pane(x1 - x0, y - 12.1, (x0 + x1) / 2, (y + 12.1) / 2, s * (Z - 0.12), 0, i % 4 === 1 ? '#33454f' : '#24343e'); if (i) p.add(box(0.34, top(x0) - 12.0, 0.42, '#e9ebe8', T(x0, (top(x0) + 12.0) / 2, s * Z))); } if (y > 13.3) p.add(box(x1 - x0, 0.09, 0.12, '#dfe2df', T((x0 + x1) / 2, 13.0, Z))); }
  for (let i = 0; i < 16; i++) { const z = -Z + (i * 2 * Z) / 16; p.pane(2 * Z / 16, 3.4, -20, 13.8, z + Z / 16, Math.PI / 2, i % 3 ? '#4f6a6c' : '#64807f'); p.add(box(0.14, 3.5, 0.08, '#aeb8b6', T(-20.04, 13.8, z))); } for (const y of [13.1, 14.5]) p.add(box(0.1, 0.07, 2 * Z, '#aeb8b6', T(-20.05, y, 0)));
  for (const z of [-Z, Z]) p.add(box(0.7, 3.6, 0.7, '#e3e5e2', T(-20, 13.8, z)));
  p.slab([[17.4, 5.2], [18.4, 5.2], [20.6, roof(20.6) - 0.2], [16.4, roof(16.4) - 0.2], [16.4, 9.9], [17.4, 9.9]], -Z, Z, '#e7e9e6'); p.add(box(1.1, 0.7, 0.06, '#4f5d63', T(18.1, 9.2, Z + 0.03)), box(0.7, 0.45, 0.06, '#c43a33', T(18.5, 8.2, Z + 0.03)));
  // 지붕: 하류로 길게 내민 얇은 판이 활처럼 내려온다
  const up: [number, number][] = [], lo: [number, number][] = []; for (let i = 0; i <= 26; i++) { const x = lerp(-25.5, 21.6, i / 26); up.push([x, roof(x) + 0.32]); lo.unshift([x, roof(x) - (x < -24 ? 0.05 : 0.3)]); }
  p.slab([...up, ...lo], -13.2, 13.2, '#b7bcbb'); p.slab([...up.map(([x, y]): [number, number] => [x, y + 0.04]), ...lo.map(([x, y]): [number, number] => [x, y - 0.04])], 13.2, 13.34, '#e4e6e4');
  for (const z of [-Z, Z]) { p.bar([-20.2, 13.4, z], [-24, 15.6, z], 0.28, '#dfe2df'); p.bar([-9, 12.4, z + Math.sign(z) * 0.4], [-11.5, 15.5, z + Math.sign(z) * 1.2], 0.26, '#e6e8e5'); }
  // 뭍으로 건너는 다리와 작은 순찰정
  p.bar([13, 5.2, 11.6], [33, 3.0, 19], 1.5, '#a3a8a6', 0.18); for (const d of [-0.75, 0.75]) p.rail([13 + d * 0.35, 5.25, 11.6 - d], [33 + d * 0.35, 3.05, 19 - d], '#c9cecc'); p.add(box(9, 0.8, 5, '#7e7b72', T(35, 0.5, 19)));
  const hull = new THREE.Shape(); hull.moveTo(-5.2, 0); hull.lineTo(4, 0); hull.lineTo(6.2, 1.5); hull.lineTo(-5.4, 1.25); hull.lineTo(-5.2, 0); const h = new THREE.ExtrudeGeometry(hull, { depth: 2.9, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.25, bevelSegments: 3 }); h.translate(0, 0, -1.45); const m = T(-27, 0.1, 8, 0.25);
  p.add(tint(h, '#eceeed', m)); for (const [w, a, b, x, y, c] of [[5.4, 1.4, 2.5, -0.6, 2.0, '#c3c8c8'], [3.0, 0.7, 2.0, -1.5, 2.8, '#d3d6d5']] as [number, number, number, number, number, string][]) p.add(box(w, a, b, c, m.clone().multiply(T(x, y, 0)))); p.add(box(4.6, 0.55, 2.62, '#2f3a40', m.clone().multiply(T(-0.4, 2.25, 0))), box(0.06, 0.5, 1.9, '#2f3a40', m.clone().multiply(T(2.12, 2.05, 0))), cyl(0.04, 0.04, 2.4, 6, '#d5d8d6', m.clone().multiply(T(-1.6, 4.9, 0))));
  return p;
}

/** 여의도 수난구조대(48번): 골이 진 회색 금속 벽, 완만한 활 모양 지붕, 한쪽 끝이 기운 긴 창, 강둑 쪽의 파란 배다리 */
function rescue(): Parts {
  const p = new Parts(), M = '#868986', roof = (x: number) => 13.85 - 1.5 * Math.pow((x + 1) / 21, 2), Z = 11;
  p.add(box(40, 1.5, 25, '#858a88', T(0, 0.15, 0)), box(40.2, 0.2, 25.2, '#b5b8b4', T(0, 0.86, 0)));
  const up: [number, number][] = []; for (let i = 0; i <= 24; i++) up.push([lerp(-19, 19, i / 24), roof(lerp(-19, 19, i / 24))]);
  p.slab([[-19, 5.5], [19, 5.5], ...[...up].reverse()], -Z, Z, M, true);
  const cap = up.map(([x, y]): [number, number] => [x * 1.012, y]); p.slab([...cap.map(([x, y]): [number, number] => [x, y + 0.28]), ...[...cap].reverse().map(([x, y]): [number, number] => [x, y - 0.02])], -Z - 0.25, Z + 0.25, '#8f928f');
  // 창: 왼쪽 끝이 기운 긴 띠. 위는 노란 기둥 사이의 유리, 아래는 검은 가로 미늘
  p.slab([[-12.6, 11.45], [17.6, 11.45], [17.6, 6.1], [-11, 6.1]], Z - 0.1, Z + 0.03, '#2b3133'); p.slab([[-12.4, 11.35], [17.5, 11.35], [17.5, 10.0], [-11.7, 10.0]], Z, Z + 0.05, '#3f5257');
  for (let i = 0; i < 13; i++) { const x = -11.2 + i * 2.25; p.pane(2.05, 1.25, x + 1.1, 10.68, Z + 0.09, 0, i % 3 ? '#48606a' : '#5d747a'); if (i > 1 && i < 12) p.add(box(0.26, 1.7, 0.34, '#c2a04a', T(x, 10.7, Z + 0.2))); }
  for (let i = 0; i < 10; i++) { const y = 9.65 - i * 0.36; p.add(box(28.9 - i * 0.06, i % 3 ? 0.04 : 0.08, 0.2, i % 3 ? '#363c3e' : '#80878a', T(3.05 + i * 0.03, y, Z + 0.14, 0, 0.5))); }
  p.bar([-12.9, 11.6, Z + 0.12], [-11.1, 6.0, Z + 0.12], 0.2, '#c3c5c0'); p.bar([-12.9, 11.6, Z + 0.12], [17.9, 11.6, Z + 0.12], 0.2, '#b9bcb7'); p.bar([-11.1, 6.0, Z + 0.12], [17.9, 6.0, Z + 0.12], 0.24, '#b9bcb7');
  // 아래층은 뒤로 물러난 어두운 벽, 기둥, 중간 발코니, 계단
  p.add(box(34, 5.7, 14, '#8f918c', T(0.5, 3.7, -1.2)), box(38, 0.95, 0.14, '#b0b2ad', T(0, 3.6, 10.85)), box(38, 0.5, 21.6, '#a9aca7', T(0, 3.15, 0)), box(38, 0.3, 21.8, '#8b8f8b', T(0, 5.4, 0)));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) p.add(box(0.55, 5.7, 0.55, '#b9bbb6', T(-17.6 + i * 5.85, 3.7, s * 10.2)));
  for (const [x, y] of [[-14, 4.45], [-8, 4.45], [-2.4, 4.45], [3.4, 4.45], [9.4, 4.45], [15, 4.45], [-13, 2.2], [-5, 2.2], [2, 2.2], [12.6, 2.2]]) { p.pane(2.3, 1.3, x, y, 5.86); p.add(box(2.5, 1.5, 0.04, '#b9bbb6', T(x, y, 5.83))); }
  p.bar([-15.5, 0.95, 8], [-9, 4.0, 8], 1.1, '#8c908d', 0.16); p.rail([-15.5, 0.95, 8.6], [-9, 4.0, 8.6], '#c6cac6'); p.rail([-18.6, 3.4, 10.8], [18.6, 3.4, 10.8], '#c6cac6'); p.rail([-19.6, 0.95, 12.2], [19.6, 0.95, 12.2], '#c6cac6');
  p.bar([-24, 5.3, 12.6], [-8.5, 5.3, 12.6], 0.5, '#d29b10', 0.75);
  for (const [i, c] of ['#e8eae8', '#e2e5e6', '#d9782a'].entries()) { const x = 3.4 + i * 2.1, y = roof(x); p.add(cyl(0.05, 0.06, 4, 8, '#cdd1cf', T(x, y + 2, 2)), tint(new THREE.PlaneGeometry(1.7, 1.05, 5, 1).translate(0.87, 0, 0), c, T(x, y + 3.4, 2, 0, 0, -0.1)), tint(new THREE.PlaneGeometry(1.7, 1.05, 5, 1).translate(-0.87, 0, 0), c, T(x, y + 3.4, 2, Math.PI, 0, 0.1))); }
  // 파란 배다리와 옥색 난간의 건널다리
  p.bar([-30, 1.7, 19], [25, 1.9, 14.8], 2.0, '#8d9698', 0.4); for (const d of [-1.05, 1.05]) p.bar([-30, 2.0, 19 + d], [25, 2.2, 14.8 + d], 0.16, '#4f93c9', 0.62); for (let i = 0; i < 9; i++) p.add(box(3, 0.9, 2.6, '#5b6a70', T(-28 + i * 6.2, 0.9, 18.8 - i * 0.48, 0.08)));
  p.bar([3, 4.1, 11.2], [27, 3.2, 21], 1.4, '#9aa3a1', 0.16); for (const d of [-0.7, 0.7]) p.rail([3 + d * 0.4, 4.15, 11.2 - d], [27 + d * 0.4, 3.25, 21 - d], '#86b3ab', 1.1);
  return p;
}
/** 119 마크와 이름. 참고 자료에서 읽히는 정식 이름만 적는다 */
const sign = () => canvasTexture(1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); g.textBaseline = 'middle'; g.fillStyle = '#c93a2c'; g.font = 'italic 900 92px "Helvetica Neue", Arial, sans-serif'; g.fillText('119', 6, 70); g.beginPath(); g.ellipse(226, 58, 48, 34, -0.35, 0, 7); g.fill(); g.fillStyle = '#e8e4dc'; g.beginPath(); g.ellipse(232, 56, 20, 13, -0.35, 0, 7); g.fill(); g.fillStyle = '#2f4fa3'; g.font = '800 88px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; const s = '여의도수난구조대', w = g.measureText(s).width; g.save(); g.translate(300, 70); g.scale(712 / w, 1); g.fillText(s, 0, 0); g.restore(); });

/** 물놀이장 앞(13.84km 오른쪽). 자리는 참고 자료에서 쟀고 높이는 어림이다. x 동쪽, z 남쪽.
 *  유리 난간은 48번 참고 자료(2015년)에 있던 것이다. 같은 참고 자료의 그림 담, 회색 원통 다섯, 흰 네모 건물은 최근 사진에서 확인되지 않아 뺐다 */
export const poolside = (): G[] => {
  const p = new Parts(), W = '#e2e3df', RY = -0.25, at = (x: number, z: number, ry = RY) => T(x, 0, z, ry);
  // 박공 셋이 나란한 흰 건물과 그 남쪽의 낮은 달개, 회색 납작 지붕
  const hall = at(1.4, -12.1);
  p.add(box(13, 2.9, 9.8, W, hall.clone().multiply(T(0, 1.45, 0))));
  for (const x of [-4.4, 0, 4.4]) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(2.2, 0), new THREE.Vector2(0, 1.15)]), { depth: 10, bevelEnabled: false }).translate(0, 0, -5);
    p.add(tint(g, '#eceeee', hall.clone().multiply(T(x, 2.9, 0))), box(3, 2.4, 3.5, '#e8eae8', hall.clone().multiply(T(x, 1.2, 6.7))));
  }
  p.add(box(6.2, 2.5, 2, '#b9bcbb', at(-3.75, -0.8).multiply(T(0, 1.25, 0))));
  // 수영장 가의 유리 난간
  { const A = [-13.75, -1.2], B = [-27.75, 48.5], n = 26, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, o = i / n; p.add(box(L / n - 0.12, 1.1, 0.05, '#b3cfc6', T(lerp(A[0], B[0], k), 0.95, lerp(A[1], B[1], k), ry)), box(0.1, 1.6, 0.1, W, T(lerp(A[0], B[0], o), 0.8, lerp(A[1], B[1], o), ry))); } p.add(box(L, 0.08, 0.1, W, T((A[0] + B[0]) / 2, 1.58, (A[1] + B[1]) / 2, ry))); }
  // 물결 모양 흰 그늘막 두 장: 가운데 기둥 넷이 봉우리를 받치고 가장자리는 기둥 사이로 오목하다
  for (const [cx, cz] of [[-7.9, 19.25], [-15.15, 43.35]]) {
    const m = at(cx, cz), N = 48, K = 8, L = 21.4, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { const u = i / N, v = (j / K) * 2 - 1, wave = 0.5 - 0.5 * Math.cos(u * 8 * Math.PI), half = 2.35 - 0.45 * wave, tip = Math.min(1, Math.min(u, 1 - u) * 14 + 0.45); pos.push(v * half * tip, 2.7 + (0.45 + 0.75 * wave) * (1 - Math.abs(v)) ** 1.3, (u - 0.5) * L); }
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const q = i * (K + 1) + j; idx.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...idx, ...idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)])]); const f = g.toNonIndexed(); f.computeVertexNormals(); p.add(tint(f, '#efede6', m));
    for (let i = 0; i < 4; i++) p.add(cyl(0.07, 0.07, 3.8, 10, '#d5d7d3', m.clone().multiply(T(0, 1.9, ((i + 0.5) / 4 - 0.5) * L))));
    for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) p.add(cyl(0.045, 0.045, 2.7, 8, '#d5d7d3', m.clone().multiply(T(e * (i % 4 ? 2.3 : 1.05), 1.35, (i / 4 - 0.5) * L))));
  }
  return p.solid.map((g) => (g.index ? g.toNonIndexed() : g));
};
/** 돛처럼 당긴 흰 그늘막 두 장(47번 오른쪽). x 옆 거리, z 뒤쪽. 자리는 13.428km 에서 잰 것 */
export const sails = (): G[] => {
  const p = new Parts(), sheet = (A: number[], B: number[], C: number[], D: number[], sag: number) => { const n = 12, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, v = j / n, k = (q: number) => lerp(lerp(A[q], B[q], u), lerp(D[q], C[q], u), v), e = Math.sin(u * Math.PI) * 0.7 * (v < 0.5 ? 1 - v * 2 : v * 2 - 1); pos.push(k(0), k(1) - sag * 4 * v * (1 - v) * 0.5 + e * 0.4, k(2) + (v < 0.5 ? -e : e)); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...idx, ...idx.map((_, i) => idx[i - (i % 3) + 2 - (i % 3)])]); const f = g.toNonIndexed(); f.computeVertexNormals(); return tint(f, '#eceae3'); };
  for (const [mx, mz, dz] of [[6.6, -39.6, -3.4], [8.2, -34.4, 0]]) {
    // 낮은 앞자락 둘은 땅 가까이 묶고, 뒤끝은 높이 치켜든다
    p.solid.push(sheet([mx + 1.2, 2.5, mz - 1.6], [mx + 9.5, 4.9, mz - 5 + dz * 0.2], [mx + 12.4, 5.7, mz + 1.2], [mx + 2.2, 1.6, mz + 1.4], 0.7));
    p.add(cyl(0.12, 0.15, 6.1, 14, '#e6e7e3', T(mx, 3.05, mz)), tint(new THREE.ConeGeometry(0.26, 0.6, 12), '#dfe0dc', T(mx, 6.3, mz)));
    p.bar([mx, 5.7, mz], [mx + 1.2, 2.5, mz - 1.6], 0.03, '#c9cbc7'); p.bar([mx, 5.7, mz], [mx + 2.2, 1.6, mz + 1.4], 0.03, '#c9cbc7');
    p.bar([mx + 2.2, 1.6, mz + 1.4], [mx + 1.2, 0, mz + 2.2], 0.14, '#e2e3df'); p.bar([mx + 1.2, 2.5, mz - 1.6], [mx + 2.3, 0, mz - 1.8], 0.12, '#e2e3df'); p.bar([mx + 11, 5.3, mz + 0.4], [mx + 10.2, 0, mz - 0.6], 0.16, '#e2e3df');
    for (const x of [4.6, 7.4]) p.add(box(1.8, 0.07, 0.5, '#6b5746', T(mx + x, 0.45, mz - 0.6)), box(0.08, 0.45, 0.44, '#4b4d4c', T(mx + x - 0.7, 0.22, mz - 0.6)), box(0.08, 0.45, 0.44, '#4b4d4c', T(mx + x + 0.7, 0.22, mz - 0.6)));
  }
  return p.solid.map((g) => (g.index ? g.toNonIndexed() : g));
};

const HALLS: { make: () => Parts; lat: number; lon: number; /** 긴 쪽이 향한 방위(도) */ az: number; /** 참고 자료의 모서리 화소와 지도 외곽(47: 30.5×20m, 48: 34×20.6m)에 함께 맞춘 배율 */ k: [number, number, number]; sign?: [number, number, number, number] }[] = [
  { make: safety, lat: 37.535107, lon: 126.917759, az: 105, k: [0.68, 1.03, 0.75] },
  { make: rescue, lat: 37.534571, lon: 126.920532, az: 104, k: [0.76, 0.98, 0.88], sign: [12.4, 1.5, -1.6, 12.45] },
];
export function buildHalls(field: TerrainField, group: THREE.Group) {
  const { origin, grid } = field.data.vector;
  for (const q of HALLS) {
    const [x, z] = toLocal(origin, q.lat, q.lon); if (!(x > grid.x0 && z > grid.z0 && x < grid.x0 + (grid.w - 1) * grid.cell && z < grid.z0 + (grid.h - 1) * grid.cell) || !field.route.nearest(x, z, 200)) continue;
    const p = q.make(), o = new THREE.Group(); o.position.set(x, field.water, z); o.rotation.y = Math.PI / 2 - (q.az * Math.PI) / 180; o.scale.set(...q.k);
    const put = (g: G[], m: THREE.Material) => { if (!g.length) return; const k = new THREE.Mesh(flat(g), m); k.castShadow = k.receiveShadow = true; o.add(k); };
    put(p.solid, weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }), 0.35)); put(p.ribs, weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), 0.4));
    put(p.glass, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.2, envMapIntensity: 0.8 }));
    if (p.ribs.length) { const pos: G[] = []; for (let y = 5.8; y < 13.4; y += 0.34) pos.push(box(6.2, 0.035, 0.05, '#7d807d', T(-16, y, 11.03)), ...(y > 11.8 ? [box(26, 0.035, 0.05, '#7d807d', T(3, y, 11.03))] : []), box(0.05, 0.035, 22, '#7d807d', T(19.03, y, 0)), box(0.05, 0.035, 22, '#7d807d', T(-19.03, Math.min(y, 12.4), 0))); put(pos, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })); }
    if (q.sign) { const [w, h, cx, cy] = q.sign, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: sign(), alphaTest: 0.4, roughness: 0.55, metalness: 0 })); m.position.set(cx, cy, 11.1); o.add(m); }
    group.add(o);
  }
}
