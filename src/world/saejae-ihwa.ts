import * as THREE from 'three';
import { BORE, COVER_OUT, IHWA, WALLS, type IhwaGround } from '../core/ihwa-ground';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { aged, wearAt } from './asphalt';
import { loadBuildingKit } from './buildings-kit';
import { lawnTint } from './lawn';
import type { GroundTextures } from './terrain';
import { canvasTexture } from './textures';
import { pavingMaterial } from './trail';
import { sharedNoise, weathered } from './weather';

/** 이화령 고갯마루(새재 45.28~45.48km): 생태터널, 날개벽, 축대, 표지석, 쉼터와 인증센터 부스, 휴게소, 마루.
 *  모형은 scripts/assets/ihwaryeong.py 가 만들고, 여기서는 돌과 잎의 재질, 거리마다의 모습, 바닥과 바닥 칠, 벽 뒤를 메운 흙을 맡는다.
 *  좌표와 근거는 core/ihwa-ground.ts. 칠의 자리는 참고 자료에서 0.3m 안팎으로 잰 것이다. 글과 상호는 만들지 않았다 */
type P2 = readonly [number, number];

/** 돌: 꼭짓점 색에 알갱이, 얼룩, 물자국을 곱한다. 칸은 0 거칠게 쪼갠 돌, 1 다듬은 돌, 2 안쪽 콘크리트, 3 흰 타일, 4 자연석. uv 는 m */
function stoneMaterial(rock: THREE.Texture[], gain: number) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }); m.customProgramCacheKey = () => 'ihwa-stone';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRc: { value: rock[0] }, uRn: { value: rock[1] }, uNz: { value: sharedNoise() }, uGain: { value: gain } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _lay; varying vec4 vQ; varying vec3 vBp; varying vec2 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = vec4(uv, _lay.x, _lay.y / 255.0); vBp = position; vWp = vec2(dot(position.xz, normalize(vec2(-normal.z, normal.x) + 0.0001)), abs(normal.y));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vQ; varying vec3 vBp; varying vec2 vWp; uniform sampler2D uRc, uRn, uNz; uniform float uGain; float tile_ = 0.0, gap_ = 0.0, lin_ = 0.0;')
      .replace('#include <color_fragment>', `{ float k = floor(vQ.z + 0.5), away = length(vViewPosition), side = 1.0 - smoothstep(0.55, 0.85, vWp.y); tile_ = 1.0 - step(0.5, abs(k - 3.0));
        float lining = 1.0 - step(0.5, abs(k - 2.0)), rough = max(1.0 - step(0.5, k), step(3.5, k)); vec3 rc = texture2D(uRc, vQ.xy * 0.62).rgb; float g = dot(rc, vec3(0.333)), fine = texture2D(uNz, vQ.xy * 2.3).g, blot = texture2D(uNz, vBp.xz * 0.05 + vBp.y * 0.031).r;
        float run = texture2D(uNz, vec2(vWp.x * 0.21, vBp.y * 0.021)).g * 0.6 + texture2D(uNz, vec2(vWp.x * 0.73, vBp.y * 0.047)).g * 0.4;
        vec3 c = vColor.rgb * vColor.rgb * uGain; float grain = mix(0.86 + 0.28 * fine, (0.62 + 1.25 * g) * (0.82 + 0.36 * fine), rough);
        c *= mix(grain, 1.0, tile_) * (1.0 + (blot - 0.5) * 0.28);
        c = mix(c, c * vec3(0.5, 0.485, 0.46), side * smoothstep(0.52, 0.76, run) * mix(0.42, 0.16, lining) * (1.0 - tile_ * 0.6));
        /* 굴 안쪽의 옅은 회색 회벽과 흰 타일(참고 자료 2024-09) */ c = mix(c, vec3(dot(c, vec3(0.333))) * vec3(0.93, 1.0, 1.08), 0.92 * max(lining, tile_)) * (1.0 + 0.6 * lining + 0.75 * tile_); lin_ = max(lining, tile_);
        if (tile_ > 0.5) { vec2 q = vQ.xy / vec2(0.235, 0.065); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 e = min(fract(q), 1.0 - fract(q)) * vec2(0.235, 0.065), f = fwidth(vQ.xy); gap_ = (1.0 - smoothstep(0.004, 0.004 + max(f.x, 0.003), e.x) * smoothstep(0.004, 0.004 + max(f.y, 0.003), e.y)) * (1.0 - smoothstep(12.0, 45.0, away)); c *= (0.93 + 0.12 * fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 437.5)) * (1.0 - 0.38 * gap_); }
        diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.28 + 0.6 * gap_, tile_);')
      .replace('#include <normal_fragment_maps>', `if (tile_ < 0.5) { vec3 e0 = dFdx(vBp), e1 = dFdy(vBp); vec2 s0 = dFdx(vQ.xy), s1 = dFdy(vQ.xy); vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz), p1 = cross(e1, wn), p0 = cross(wn, e0), t_ = p1 * s0.x + p0 * s1.x, b_ = p1 * s0.y + p0 * s1.y; float d_ = max(dot(t_, t_), dot(b_, b_));
        vec2 nm = (texture2D(uRn, vQ.xy * 0.62).xy * 2.0 - 1.0) * (vQ.z < 0.5 || vQ.z > 3.5 ? 0.8 : 0.22) * (1.0 - smoothstep(25.0, 70.0, length(vViewPosition))); if (d_ > 0.0) normal = normalize((viewMatrix * vec4(wn + (t_ * nm.x + b_ * nm.y) * faceDirection * inversesqrt(d_), 0.0)).xyz); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(vQ.w, 1.0, 0.55 * lin_); reflectedLight.indirectSpecular *= vQ.w; reflectedLight.directDiffuse *= mix(0.6, 1.0, vQ.w);');
  };
  return m;
}
/** 잔잎과 풀잎: 앞뒤가 다 보이는 단색 */
function leafMaterial(gain: number) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'ihwa-leaf';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGain = { value: gain }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _lay; varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = _lay.y / 255.0;');
    // 뒤집힌 잎도 앞면과 같은 쪽으로 밝힌다
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo; uniform float uGain;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * vColor.rgb * uGain;').replace('#include <normal_fragment_maps>', 'normal *= faceDirection;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= vAo * 0.5;');
  };
  return m;
}

/** 볼록하지 않은 다각형을 격자 칸마다 잘라 세모로 나눈 면. 칸이 작아 바닥의 높낮이를 따른다 */
function clipped(poly: readonly P2[], step: number, y: (e: number, n: number) => number, site: IhwaGround) {
  const pos: number[] = [], uv: number[] = [], E = poly.map((p) => p[0]), N = poly.map((p) => p[1]), tris = THREE.ShapeUtils.triangulateShape(poly.map(([e, n]) => new THREE.Vector2(e, n)), []);
  const half = (Q: P2[], a: number, b: number, c: number) => { const o: P2[] = []; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c; if (d <= 0) o.push(p); if ((d < 0 && e > 0) || (d > 0 && e < 0)) { const k = d / (d - e); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } return o; };
  const e0 = Math.min(...E), n0 = Math.min(...N);
  for (const t of tris) {
    const T = t.map((i) => poly[i]) as P2[], a = Math.floor((Math.min(...T.map((p) => p[0])) - e0) / step), b = Math.ceil((Math.max(...T.map((p) => p[0])) - e0) / step), c = Math.floor((Math.min(...T.map((p) => p[1])) - n0) / step), d = Math.ceil((Math.max(...T.map((p) => p[1])) - n0) / step);
    for (let i = a; i < b; i++) { const strip = half(half(T, -1, 0, -(e0 + i * step)), 1, 0, e0 + (i + 1) * step); if (strip.length < 3) continue;
      for (let j = c; j < d; j++) { const Q = half(half(strip, 0, -1, -(n0 + j * step)), 0, 1, n0 + (j + 1) * step); for (let k = 1; k < Q.length - 1; k++) { const w = [Q[0], Q[k], Q[k + 1]], ar = (w[1][0] - w[0][0]) * (w[2][1] - w[0][1]) - (w[2][0] - w[0][0]) * (w[1][1] - w[0][1]); if (Math.abs(ar) < 1e-6) continue; if (ar < 0) w.reverse(); for (const [e, n] of w) { const [x, z] = site.world(e, n); pos.push(x, IHWA.y + y(e, n), z); uv.push(e, n); } } } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}

/** 아스팔트를 깐 자리(길, 주차 마당, 터널 안, 문경 쪽 어귀) */
const PAVED: P2[] = [[-33.05, 56.5], [-29.3, 53.5], [-24, 46.5], [-21.5, 40], [-19.6, 33], [-18.3, 30], [-17.6, 26], [-19.3, 20], [-22, 12], [-23.4, 10.8], [-24.8, 1.6], [-25.9, -3.5], [-28.2, -13.7], [-30.6, -23.2], [-33.5, -30], [-35.2, -38], [-37.5, -41], [-41, -45], [-52, -45.6], [-61, -57], [-43, -72], [-38, -72.8], [-25.4, -62], [-28.4, -55], [-23.4, -46.5], [-22.6, -44.6], [-13.6, -32.6], [-6.1, -22.2], [-5.9, -20.6], [-4.8, -18.8], [-2.4, -17.6], [1.6, -17.3], [6.6, -17.9], [8, -20.4], [11.5, -21], [12.2, -19.2], [56.3, -38], [55.6, -39.9], [59.4, -43.4], [63.5, -48.4], [66.8, -53.4], [69, -57.4], [70.5, -63], [72, -70], [74.5, -80], [76.9, -87], [85.71, -98.2], [91.71, -94.37], [84.5, -82], [82, -70], [81, -60], [79.5, -52], [77, -44], [73, -37], [68, -31], [62, -26], [61.7, -25.6], [17.6, -6.6], [18.4, -4.9], [12.6, 0.6], [8.2, 4.8], [3.6, 9], [1.3, 14.8], [0, 18], [-1.5, 24], [-3, 31], [-5, 40], [-9.8, 46], [-16.5, 55.4], [-28.5, 63.95]];
const FLAGS: P2[] = [[62.3, -25], [63.4, -22.6], [66.6, -20.4], [72, -18.6], [76.5, -16.4], [81.1, -16.4], [81.4, -22.2], [85.4, -34.6], [86.4, -47], [86.2, -49.6], [80.2, -50.4], [79.5, -48], [77, -43.7], [73, -36.8], [68, -30.8]];
/** 칠한 줄: [색, 폭, 꺾은선, 토막 길이, 빈 길이]. 색은 참고 자료에서 읽은 바랜 빛 */
type Line = readonly [keyof typeof INK, number, readonly P2[], number?, number?];
const INK = { white: '#cfcdc4', yellow: '#c4962f', blue: '#3b78b8', red: '#ad4a38', green: '#4d8f66' };
const LINES: Line[] = [
  ['yellow', 0.13, [[-30.75, 59.96], [-24.9, 56.1], [-19.6, 50.4], [-14, 40], [-10.7, 30], [-7.8, 22]]], ['yellow', 0.13, [[2.5, -1.7], [7, -6], [11, -9.8], [16, -12.8], [22, -14.7], [30, -17.9], [40, -21.6], [50, -26], [56, -29.4], [62, -33.8], [67, -39], [71, -45], [74, -52], [76, -60], [77.4, -68], [79.6, -76], [83, -84], [89.6, -95.72]]],
  ['blue', 0.18, [[-32.45, 57.23], [-27.2, 53], [-22.6, 46], [-20.5, 40], [-17.2, 32.8], [-16.3, 28.9], [-16.7, 23.9], [-18.9, 17.8], [-21.1, 12.2]]], /* 포장 가장자리 바로 안쪽. 밖으로 나가면 풀밭 위에 떠 보인다 */ ['white', 0.13, [[-19.3, 32.7], [-18, 29.85], [-17.33, 26], [-19, 20], [-21.65, 12.1], [-22.9, 10.9]]], ['white', 0.13, [[-15.9, 29.4], [-15.1, 23.9], [-14.5, 13.3], [-14.6, 9]], 2, 2],
  ['white', 0.45, [[-11.7, 18.6], [-7.4, 20]]], ['white', 0.13, [[-11.7, 18.6], [-12.6, 22]]], ['white', 0.13, [[-29.09, 62.61], [-18, 56], [-11.6, 47.6], [-6.4, 40], [-2.8, 30], [-1.7, 23.3], [0.3, 15.5], [1.9, 10.5], [4.7, 5.5], [7.2, 1.1], [10.3, -2.8], [13.9, -6.7], [16.9, -9.4]]],
  ['blue', 0.18, [[1.7, 12.2], [2.2, 10.7], [5, 5.7], [7.5, 1.3], [10.6, -2.6], [14.1, -6.4], [16.6, -9]]], ['white', 0.13, [[2.2, 11.1], [5, 6.7], [8.3, 2.2], [12.2, -1.7], [16.1, -6.1]]], ['white', 0.35, [[2.5, -1.7], [6.2, 1.7]]], ['white', 0.3, [[6.4, -14.2], [10, -8.6]]],
  ['white', 0.13, [[1.1, -15.5], [3.3, -14.4], [6.7, -14.3], [10.3, -14.7], [12.7, -16.2]]], ['white', 0.13, [[0, -17.8], [3.3, -16.1], [7.8, -15.7], [12.8, -17.2]]], ['yellow', 0.4, [[-23.6, -24.7], [-16.1, -29.7]]], ['white', 0.13, [[-30, -34.4], [-22.2, -38.6]]],
  ['white', 0.12, [[-9.2, -19.7], [-16.1, -30], [-26.1, -43.3]]], ['white', 0.12, [[-14.6, 8.9], [-17.2, -3.3], [-20, -12.8], [-23.3, -24.4], [-26.1, -33.6]]],
  ...[0, 0.35].map((o): Line => ['white', 0.12, ([[61.3, -27.8], [66.9, -31.7], [71.9, -36.1], [75.2, -41.1], [77.4, -46.1], [79.1, -53.3], [80.2, -60], [81.6, -67.2], [82.4, -74.4], [85, -84], [91.33, -94.61]] as P2[]).map(([e, n]): P2 => [e + o * 0.9, n + o * 0.4])]),
  ['white', 0.12, [[56.1, -35.8], [59.7, -38.9], [63.6, -42.8], [66.9, -47.2], [69.1, -52.2], [70.8, -58.3], [72.4, -66.1], [73.8, -74.4], [76.5, -84], [85.93, -98.05]]], ['white', 0.12, [[55.2, -33.3], [60.2, -37.2], [64.7, -41.1], [68.3, -46.1], [70.8, -51.1], [72.4, -57.2], [74.1, -65], [75.8, -74.4], [78.5, -84], [87.12, -97.29]]],
];
/** 칠한 면: 앞뒤 두 가장자리 사이 */
const BANDS: readonly [keyof typeof INK, readonly P2[], readonly P2[]][] = [
  ['red', [[56.1, -35.8], [59.7, -38.9], [63.6, -42.8], [66.9, -47.2], [69.1, -52.2], [70.8, -58.3], [72.4, -66.1], [73.8, -74.4], [76.5, -84], [85.93, -98.05]], [[55.2, -33.3], [60.2, -37.2], [64.7, -41.1], [68.3, -46.1], [70.8, -51.1], [72.4, -57.2], [74.1, -65], [75.8, -74.4], [78.5, -84], [87.12, -97.29]]], ['green', [[69.7, -47.3], [71.3, -49.3]], [[71.5, -46.1], [73, -48.2]]],
];
const at = (P: readonly P2[], u: number): P2 => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (u <= l || i === P.length - 1) { const k = u / l; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; } u -= l; } return P[0]; };
const long = (P: readonly P2[]) => P.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
/** 꺾인 점을 둥글게(캣멀롬) */
const smooth = (P: readonly P2[]) => (P.length < 3 ? [...P] : new THREE.CatmullRomCurve3(P.map(([e, n]) => new THREE.Vector3(e, 0, n)), false, 'centripetal').getSpacedPoints(Math.ceil(long(P) / 1.2)).map((p): P2 => [p.x, p.z]));

function paint(site: IhwaGround) {
  const pos: number[] = [], col: number[] = [], uv: number[] = [], keep: number[] = [], c = new THREE.Color();
  const quad = (ink: keyof typeof INK, a: P2, b: P2, d: P2, e: P2) => { c.set(INK[ink]); const ar = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), Q = ar > 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d]; for (const [p, q] of Q) { const [x, z] = site.world(p, q); pos.push(x, IHWA.y + site.bed(p, q) + 0.012, z); col.push(c.r, c.g, c.b); uv.push(p, q); /* 넓게 칠한 붉은 길과 초록 길은 참고 자료에서 고르다. 줄만 바탕이 비치게 닳는다 */ keep.push(ink === 'red' || ink === 'green' ? 0.85 : 0); } };
  const strip = (ink: keyof typeof INK, P: readonly P2[], w: number) => { const N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]; }); for (let i = 1; i < P.length; i++) quad(ink, [P[i - 1][0] - N[i - 1][0], P[i - 1][1] - N[i - 1][1]], [P[i][0] - N[i][0], P[i][1] - N[i][1]], [P[i][0] + N[i][0], P[i][1] + N[i][1]], [P[i - 1][0] + N[i - 1][0], P[i - 1][1] + N[i - 1][1]]); };
  const cut = (P: readonly P2[], u: number, v: number) => { const n = Math.max(1, Math.ceil((v - u) / 1.5)); return Array.from({ length: n + 1 }, (_, i) => at(P, u + ((v - u) * i) / n)); };
  for (const [ink, w, raw, on, off] of LINES) { const P = smooth(raw); if (on && off) for (let u = 0; u < long(P); u += on + off) strip(ink, cut(P, u, Math.min(long(P), u + on)), w); else strip(ink, P, w); }
  for (const [ink, a, b] of BANDS) { const n = Math.max(1, Math.round(long(a) / 1.2)), A = smooth(a), B = smooth(b), la = long(A), lb = long(B); for (let i = 0; i < n; i++) quad(ink, at(A, (la * i) / n), at(A, (la * (i + 1)) / n), at(B, (lb * (i + 1)) / n), at(B, (lb * i) / n)); }
  // 주차 칸: 서쪽 19칸, 동쪽 12칸
  for (const [n, a, b] of [[19, [[-14.6, 8.9], [-17.2, -3.3], [-20, -12.8], [-23.3, -24.4], [-26.1, -33.6]], [[-20, 9.4], [-21.7, -3.9], [-23.9, -13.3], [-27.2, -24.4], [-30, -33.6]]], [12, [[-9.2, -19.7], [-16.1, -30], [-26.1, -43.3]], [[-5.3, -21.9], [-11.7, -31.7], [-20.5, -43.3]]]] as [number, P2[], P2[]][]) { const la = long(a), lb = long(b); for (let i = 0; i <= n; i++) strip('white', cut([at(a, (la * i) / n), at(b, (lb * i) / n)], 0, 5.6), 0.12); }
  // 터널 앞 건널목
  { const a: P2 = [14.5, -7.6], b: P2 = [10.6, -15.5], l = long([a, b]), u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v: P2 = [-u[1], u[0]]; for (let d = 0.2; d < l - 0.4; d += 0.9) { const p: P2 = [a[0] + u[0] * (d + 0.22), a[1] + u[1] * (d + 0.22)]; strip('white', [[p[0] - v[0], p[1] - v[1]], [p[0] + v[0], p[1] + v[1]]], 0.45); } }
  // 터널 안: 차로 줄, 난간 바깥의 붉은 자전거길과 초록 보행로
  const tun = (t: number, l: number): P2 => [BORE.c[0] + BORE.ax[0] * t + BORE.up[0] * l, BORE.c[1] + BORE.ax[1] * t + BORE.up[1] * l], T = Array.from({ length: 25 }, (_, i) => i * 2);
  for (const e of [-1, 1]) { strip('white', T.map((t) => tun(t, e * 3.36)), 0.13); for (const [ink, a, b] of [['red', 3.92, 5.2], ['green', 5.24, 6.56]] as const) for (let i = 0; i < T.length - 1; i++) quad(ink, tun(T[i], e * a), tun(T[i + 1], e * a), tun(T[i + 1], e * b), tun(T[i], e * b)); strip('white', T.map((t) => tun(t, e * 5.22)), 0.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('keep', new THREE.Float32BufferAttribute(keep, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); m.customProgramCacheKey = () => 'ihwa-paint';
  // 닳은 칠: 바퀴와 비에 벗겨져 아스팔트 알갱이가 비친다
  m.onBeforeCompile = (sh) => { sh.uniforms.uNz = { value: sharedNoise() }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float keep; varying float vKeep; varying vec2 vPt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt = uv; vKeep = keep;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKeep; varying vec2 vPt; uniform sampler2D uNz;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float a = texture2D(uNz, vPt * 1.7).g, b = texture2D(uNz, vPt * 0.09).r, f = texture2D(uNz, vPt * 6.1).g; diffuseColor.rgb *= 0.78 + 0.34 * f; diffuseColor.a = 0.94 * mix(vKeep, 1.0, smoothstep(0.34, 0.56, a * 0.5 + b * 0.4 + f * 0.22)); }'); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; return o;
}

/** 넓은 판석을 어긋나게 깐 바닥(한 장 3m) */
const flagstones = () => canvasTexture(512, 512, (g) => { const r = rng(156); g.fillStyle = '#6e6c45'; g.fillRect(0, 0, 512, 512); for (let j = 0, y = 0; j < 8; j++, y += 64) for (let x = -(j % 2) * 40; x < 512; ) { const w = [72, 96, 128][Math.floor(r() * 3)], v = 0.86 + r() * 0.26, k = r() * 10; g.fillStyle = `rgb(${(146 + k) * v},${137 * v},${(114 - k) * v})`; g.fillRect(x + 1.5, y + 1.5, w - 5, 59); x += w; } }, true);

/** 벽 뒤와 터널 위를 메운 흙. 성긴 땅 그물이 벽 앞으로 비어져 나오지 않게 물러난 자리를 덮는다 */
function banks(field: TerrainField, site: IhwaGround, soil: THREE.Material) {
  const pos: number[] = [], idx: number[] = [], crown = (e: number, n: number) => { const [x, z] = site.world(e, n); return IHWA.y + site.crown(e, n, field.height(x, z) - IHWA.y); };
  const sheet = (rows: P2[][], sink?: (i: number) => number) => { const w = rows[0].length, o = pos.length / 3; rows.forEach((R, i) => { for (const [e, n] of R) { const [x, z] = site.world(e, n); pos.push(x, crown(e, n) + (sink?.(i) ?? 0), z); } }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = o + i * w + j; const P = (k: number) => [pos[k * 3], pos[k * 3 + 2]], [A, B, C] = [P(a), P(a + 1), P(a + w)], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0; idx.push(...(up ? [a, a + 1, a + w, a + 1, a + w + 1, a + w] : [a, a + w, a + 1, a + 1, a + w, a + w + 1])); } };
  const runs: (readonly [number, number])[][] = []; for (const [a, b] of WALLS) { const l = runs[runs.length - 1], p: P2 = [a[0], a[1]], q: P2 = [b[0], b[1]]; if (l && l[l.length - 1][0] === p[0] && l[l.length - 1][1] === p[1]) l.push(q); else runs.push([p, q]); }
  const OUT = [0.35, 1, 2.2, 3.6, 5, 6.4, COVER_OUT];
  for (const R of runs) { // 둘레는 시계 반대쪽이라 진행 방향의 오른쪽이 밖이다. 마디마다 밖을 보는 방향을 이웃과 고르게 편다
    const n = Math.ceil(long(R) / 1.5), P = Array.from({ length: n + 1 }, (_, i) => at(R, (long(R) * i) / n)), out = P.map((_, i) => { let a = 0, b = 0; for (let k = -2; k <= 2; k++) { const p = P[Math.max(0, Math.min(n - 1, i + k))], q = P[Math.max(1, Math.min(n, i + k + 1))]; a += q[1] - p[1]; b -= q[0] - p[0]; } const l = Math.hypot(a, b) || 1; return [a / l, b / l] as const; });
    sheet(OUT.map((d) => P.map(([e, q], i): P2 => [e + out[i][0] * d, q + out[i][1] * d])), (i) => (i === OUT.length - 1 ? -0.5 : i ? 0.05 : 0));
  }
  const tun = (t: number, l: number): P2 => [BORE.c[0] + BORE.ax[0] * t + BORE.up[0] * l, BORE.c[1] + BORE.ax[1] * t + BORE.up[1] * l];
  sheet(Array.from({ length: 13 }, (_, i) => Array.from({ length: 33 }, (_, j) => tun(0.4 + (47.2 * j) / 32, -BORE.half - 0.4 + ((BORE.half * 2 + 0.8) * i) / 12))));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // 옆 풀밭과 색이 갈라지지 않게 땅 재질을 그대로 쓴다. lat 은 길에서 떨어진 거리
  g.setAttribute('lat', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => Math.max(4, field.route.nearest(pos[i * 3], pos[i * 3 + 2], 60)?.d ?? 60)), 1));
  const tint = lawnTint(field), rgb = [1, 1, 1]; g.setAttribute('lawn', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => (tint ? [...tint(pos[i * 3], pos[i * 3 + 2], rgb)] : [1, 1, 1])).flat(), 3));
  const m = new THREE.Mesh(g, soil); m.receiveShadow = true; return m;
}

/** 부분마다 [가까운 모습의 끝, 중간 모습의 끝, 사라지는 거리](m). 부분의 가운데에서 잰다 */
const REACH: Record<string, [number, number, number]> = { west: [36, 105, 900], east: [36, 105, 900], lining: [50, 120, 420], inside: [34, 70, 260], yard: [32, 95, 300], retain: [30, 70, 420], rest: [40, 95, 700], shelter: [30, 80, 420], green: [34, 80, 260], bank: [26, 75, 260] };
/** 그림자는 두 겹으로 그려 삼각형이 세 배로 든다. 가까운 모습은 그림자를 중간 모습으로 대신 드리우고(shadeOnly 는 화면에는 보이지 않는다),
 *  낮은 막돌 축대의 자잘한 돌과 그 발치의 풀은 70m 안에서 그림자를 드리우지 않는다 */
const FLAT_SHADE = new Set(['retain', 'bank', 'green']), shadeOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const loadRock = (() => { let p: Promise<THREE.Texture[]> | undefined; return (base: string) => (p ??= Promise.all(['rock_c', 'rock_n'].map(async (f) => { const t = await new THREE.TextureLoader().loadAsync(`${base}tex/${f}.webp`); if (f === 'rock_c') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })).catch((e) => { p = undefined; throw e; })); })();
let shared: { stone: THREE.Material; leaf: THREE.Material } | null = null;

export async function buildIhwa(field: TerrainField, base: string, ground: GroundTextures, noise: THREE.Texture, tier: Tier, keep: Set<unknown>, soil: THREE.Material, off = 0) {
  const group = new THREE.Group(), site = field.pass; if (!site) return group;
  const [kit, rock] = await Promise.all([loadBuildingKit(base, 'ihwaryeong'), loadRock(base)]); shared ??= { stone: stoneMaterial(rock, kit.gain), leaf: leafMaterial(kit.gain) };
  for (const x of [...kit.all, ...rock, shared.stone, shared.leaf, shadeOnly]) keep.add(x);
  const low = tier.name === 'low', k = low ? 0.5 : 1, at = new THREE.Vector3();
  for (const [name, lods] of kit.geo) {
    if (name.slice(2) === 'rest') continue; // 휴게소는 건물 자료(core/saejae-hills-at.ts 의 rest156)가 그린다
    const [kind, part] = [name.slice(0, 1), name.slice(2)], mat = kind === 's' ? shared.stone : kind === 'l' ? shared.leaf : kit.mat, r = kind === 'l' ? [REACH[part][0] * 0.7, ...REACH[part].slice(1)] : REACH[part], lod = new THREE.LOD(), c = lods[0].boundingBox!.getCenter(new THREE.Vector3()); c.y = 1.6;
    // 거리는 부분의 가운데에서 재므로, 모형을 그 점을 원점으로 옮겨 둔다(한 번만)
    if (!lods[0].userData.c) for (const g of lods) { g.translate(-c.x, -c.y, -c.z); g.userData.c = c.clone(); } const o = lods[0].userData.c as THREE.Vector3; lod.position.set(IHWA.x + o.x, IHWA.y + o.y, IHWA.z + o.z);
    lods.forEach((g, i) => { if (low && i === 0) return; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = i > (FLAT_SHADE.has(part) ? 1 : 0) && (kind !== 'l' || i < 2); if (i === 0 && !FLAT_SHADE.has(part)) { const q = new THREE.Mesh(lods[1] ?? g, shadeOnly); q.castShadow = true; m.add(q); } lod.addLevel(m, i === 0 || (low && i === 1) ? 0 : r[i - 1] * k, 0.06); });
    lod.addLevel(new THREE.Object3D(), r[2] * (low ? 0.7 : 1), 0.04); group.add(lod);
    // 터널 안에서 입구로 보이지 않는 부분은 가까운 모습을 쓰지 않는다
    const R = lods[0].boundingBox!.getSize(new THREE.Vector3()).length() / 2; lod.update = (cam: THREE.Camera) => { THREE.LOD.prototype.update.call(lod, cam); const p = at.setFromMatrixPosition(cam.matrixWorld), see = part === 'lining' || part === 'inside' ? undefined : site.sight(p.x, p.y, p.z); if (see && !see(lod.position.x, lod.position.z, R + 2)) lod.levels.forEach((v, i) => { v.object.visible = i === Math.min(2, lods.length - 1); }); };
  }
  const bed = (e: number, n: number) => site.bed(e, n), flat = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.receiveShadow = o.userData.floor = true; group.add(o); };
  const g = clipped(PAVED, 1.25, bed, site), n = g.attributes.position.count, fill = (name: string, v: number, w = 1) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * w).fill(v), w)); fill('hw', 1e6); fill('lk', aged(0, 'used')); fill('wr', 0, 3);
  // 밝기는 노선의 shade 를 따른다: 괴산 쪽 마당은 참고 자료의 중간 회색, 터널을 지나며 문경 쪽 밝은 길로 옮겨 간다. 
  { const u = g.attributes.uv, tn = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = Math.min(45489.9, Math.max(45280.1, site.along(u.getX(i), u.getY(i)))); tn[i * 4] = wearAt(field.data.def, s - off)[0]; } g.setAttribute('tn', new THREE.BufferAttribute(tn, 4)); }
  // 마당 아스팔트는 해를 마주 봐도 번들거리지 않는다(참고 자료의 마당은 역광에서도 중간 회색). 이음매로 갈수록 옆 토막과 같은 반사로 돌아온다
  const pave = pavingMaterial(ground, noise, field.data.def.air === 'clear'), base0 = pave.onBeforeCompile;
  pave.onBeforeCompile = (sh, gl) => { base0.call(pave, sh, gl); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ float dull_ = mix(0.12, 1.0, smoothstep(0.82, 0.89, vTn.x)); material.specularColor *= dull_; material.specularColorBlended *= dull_; material.specularF90 *= dull_; }'); };
  flat(g, pave);
  const f = clipped(FLAGS, 2.5, (e, q) => bed(e, q) + 0.012, site), u = f.attributes.uv; for (let i = 0; i < u.count; i++) { const e = u.getX(i), q = u.getY(i); u.setXY(i, (e * 0.45 - q * 0.89) / 3, (e * 0.89 + q * 0.45) / 3); } flat(f, weathered(new THREE.MeshStandardMaterial({ map: flagstones(), roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0.8));
  group.add(paint(site), banks(field, site, soil)); return group;
}
