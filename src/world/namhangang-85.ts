import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, sweep, T, tint } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 남한강 85~106km 길가에만 있는 것. 자리는 참고 자료, 모양과 크기는 참고 자료에서 어림했다
 *  - russet 붉은 갈색 나무꼴 난간: 네모 기둥에 가로대 셋(294~300)
 *  - bend 노란 바탕의 굽은 길 표지. e 는 화살이 가리키는 쪽(+1 오른쪽)(305·306·309)
 *  - nets 인삼밭의 검은 가림막 줄: lat 에서 w 까지(295·296)
 *  - shelter 짙은 기둥에 납작한 지붕을 얹은 쉼터와 긴 의자(300)
 *  - carved 큰 돌 무늬를 얕게 새긴 회색 콘크리트 옹벽. w 는 높이(305~309). c 가 small 이면 네모 줄눈 안에 둥근 금이 난 짙은 벽이다(99.0km)
 *  - terrace 산비탈에 층층이 쌓은 돌 축대. lat 에서 w 까지 한 층 1.7m(309 의 참고 자료)
 *  - trim 노면 줄. 폭이 바뀌는 길에서 포장 끝이나 가운데를 따라간다. w 는 폭
 *  - rosy 연분홍 갈색 둥근 가로대 셋(앙성 전용길, 366), aqua 하늘색 둘에 붉은 윗대(353~355), navy 짙은 파랑 둘에 베이지 윗대(354 오른쪽, 357~361)
 *    steel 은빛 셋(362)
 *  - azure 흰 기둥과 흰 윗대에 파란 가로대 둘(356 갈림길), gabion 얇고 밝은 회색 돌을 쌓은 담. w 는 높이(340), boulders 밝은 회색 작은 바위를 세 층으로 쌓은 화단(362). c 는 돌 색
 *    curb 화단의 콘크리트 경계석(337·362), grille 초록 철망 울타리. w 는 높이(92km)
 *  - turfrows 흙 비탈에 떼를 층층이 줄지어 심은 화단. 맨 아래에 낮은 콘크리트 턱이 있다(98.78km, 2026-10 참고 자료)
 *  - yield 흰 바탕에 붉은 테의 역삼각 표지(300), flex 붉은 막대 줄(300) */
export type Reach85Def = { type: 'reach85'; /** turfrows: 비탈 윗선 [x, z]. 오른손 쪽(바깥)으로 내려가며 줄을 놓는다 */ top?: [number, number][]; /** turfrows 의 줄 수 */ rows?: number; look: /** 짙은 갈색 기둥 셋이 길 쪽으로 기울어 휜 지붕을 받친 작은 쉼터(83.3, 84.0km). w 는 너비 */ 'perch' | 'russet' | 'turfrows' | 'bend' | 'nets' | 'shelter' | 'yield' | 'flex' | 'carved' | 'terrace' | 'trim' | 'rosy' | 'aqua' | 'navy' | 'steel' | 'azure' | 'gabion' | 'boulders' | 'curb' | 'grille' | 'ribs' | 'blocks' | /** 개울: pts 를 따라 낮춘 땅 위에 얹는 물 */ 'brook' | /** 낮은 콘크리트 판 다리: xz 는 두 끝의 [x, z, 윗면 높이], w 는 폭 */ 'slab'; from: number; to: number; lat: number; w?: number; /** 난간을 옹벽 위로 올리는 높이(m) */ up?: number; e?: number; c?: string; /** brook 의 [from 에서 잰 거리, 옆, 폭]. azure·curb·grille 은 굽은 자리를 따라가는 [from 에서 잰 거리, 옆, 0] */ pts?: [number, number, number][]; /** brook 의 줄기를 세계 좌표로 적는다 [x, z, 폭]. pts 대신 쓴다 */ xz?: [number, number, number][]; /** brook: 해를 마주 보는 다리 밑 물. 햇빛이 하얗게 번지지 않게 한다 */ dull?: boolean; /** brook 의 물 깊이(m, 기본 0.55) */ deep?: number; /** 적으면 lat 를 포장의 왼쪽(-1)·오른쪽(1) 끝에서 바깥으로 잰다. 0 은 포장 가운데에서 잰다 */ edge?: -1 | 0 | 1 };
/** 둥근 가로대 난간: [기둥 색, 기둥 굵기, 꼭대기 색, 기둥 키, 간격, 가로대[색, 굵기, 높이들]…] */
const TUBES = {
  rosy: ['#8d6a5c', 0.12, '#232323', 1.12, 2.2, ['#a07f70', 0.07, [0.36, 0.68, 1.0]]],
  aqua: ['#dcdedd', 0.1, '#eceeee', 1.02, 2.4, ['#c4603f', 0.075, [0.98]], ['#2fa6ad', 0.07, [0.4, 0.68]]],
  steel: ['#a4a9aa', 0.09, '#b4b9ba', 1.06, 2, ['#b9bebf', 0.06, [0.34, 0.66, 0.98]]],
  azure: ['#d9dcdc', 0.12, '#e6e9e9', 1.04, 2.2, ['#dfe3e4', 0.075, [0.96]], ['#2a5fa8', 0.07, [0.4, 0.68]]],
  navy: ['#d5d9da', 0.12, '#e6e9e9', 1.02, 2.4, ['#bfa184', 0.075, [0.94]], ['#2a5fa8', 0.07, [0.4, 0.66]]],
} as const;

/** 새김 옹벽의 면: 가로 6m, 세로 2m. 콘크리트 바탕에 모서리가 둥근 큰 돌의 윤곽 */
const carvedFace = () => canvasTexture(768, 256, (g) => {
  let q = 59; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#595a59'; g.fillRect(0, 0, 768, 256);
  // 크기가 제각각인 여러 모 돌: 칸의 모서리를 흩뜨려 이웃과 나눠 가진다. 가로는 이어진다
  const W = 9, K = Array.from({ length: 6 }, (_, j) => Array.from({ length: W }, (_, i) => [(i + (r() - 0.5) * 0.55 + (j % 2) * 0.3) * (768 / W), (j + (j && j < 5 ? (r() - 0.5) * 0.5 : 0)) * 51.2])), at = (j: number, i: number) => [K[j][((i % W) + W) % W][0] + Math.floor(i / W) * 768, K[j][((i % W) + W) % W][1]];
  for (let j = 0; j < 5; j++) for (let i = 0; i < W; i++) { const v = 104 + r() * 20; for (const o of [-768, 0, 768]) { const q = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)], cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, k = (p: number[], f: number) => [cx + (p[0] - cx) * f + o, cy + (p[1] - cy) * f]; g.beginPath(); q.forEach((p, n) => { const e = q[(n + 1) % 4], a = k([p[0] * 0.86 + e[0] * 0.14, p[1] * 0.86 + e[1] * 0.14], 0.93), b = k([p[0] * 0.14 + e[0] * 0.86, p[1] * 0.14 + e[1] * 0.86], 0.93); if (n) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }); g.closePath(); g.fillStyle = `rgb(${v},${v + 2},${v + 4})`; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(52,54,56,0.55)'; g.stroke(); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '235,230,220' : '60,56,50'},0.08)`; g.fillRect(r() * 768, r() * 256, 3 + r() * 10, 2 + r() * 6); }
  for (let i = 0; i < 26; i++) { const x = r() * 768; g.fillStyle = 'rgba(58,56,50,0.13)'; g.fillRect(x, 0, 3 + r() * 9, 90 + r() * 166); }
}, true);

/** 돌 무늬를 찍은 짙은 콘크리트 옹벽(99.0km, 2026-10 참고 자료): 가로 4m, 세로 2m. 50cm 네모 줄눈 안을 둥근 금이 갈라 돌처럼 보인다. 위에서 검은 물때가 흘러내린다 */
const stampFace = () => canvasTexture(1024, 512, (g) => {
  let q = 41; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, S = 128, line = (w: number, a: number, f: () => void) => { for (const [o, c, k] of [[w * 0.55, `rgba(150,152,152,${a * 0.5})`, 0.6], [0, `rgba(30,31,33,${a})`, 1]] as [number, string, number][]) { g.save(); g.translate(o, o); g.beginPath(); f(); g.lineWidth = w * k; g.strokeStyle = c; g.stroke(); g.restore(); } }; g.fillStyle = '#6a6c6d'; g.fillRect(0, 0, 1024, 512); g.lineCap = 'round';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * S, y = j * S, v = 98 + r() * 18; g.fillStyle = `rgba(${v},${v + 2},${v + 3},0.5)`; g.fillRect(x, y, S, S);
    const a = S * (0.3 + r() * 0.4), b = S * (0.3 + r() * 0.4), bow = (r() < 0.5 ? -1 : 1) * S * (0.18 + r() * 0.14), up = r() < 0.5;
    line(5, 0.72, () => { g.moveTo(x + 3, y + b); g.quadraticCurveTo(x + S / 2, y + b + bow, x + S - 3, y + S - b); });
    line(4.4, 0.66, () => { g.moveTo(x + a, up ? y + 3 : y + S - 3); g.quadraticCurveTo(x + a + bow * 0.7, y + (up ? 0.25 : 0.75) * S, x + S / 2, y + S / 2 + bow * 0.3); }); if (r() < 0.45) line(3.6, 0.55, () => { g.moveTo(x + S - a, up ? y + S - 3 : y + 3); g.quadraticCurveTo(x + S - a - bow * 0.6, y + (up ? 0.8 : 0.2) * S, x + S * 0.62, y + S / 2 + bow * 0.3); }); }
  line(5, 0.75, () => { for (let i = 0; i < 8; i++) { g.moveTo(i * S + 2, 0); g.lineTo(i * S + 2, 512); } for (let j = 0; j < 4; j++) { g.moveTo(0, j * S + 2); g.lineTo(1024, j * S + 2); } });
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '190,190,184' : '40,40,38'},0.09)`; g.fillRect(r() * 1024, r() * 512, 2 + r() * 9, 2 + r() * 6); }
  for (let i = 0; i < 46; i++) { g.fillStyle = 'rgba(28,29,31,0.13)'; g.fillRect(r() * 1024, 0, 5 + r() * 20, 120 + r() * 390); }
}, true);

/** 얇은 돌을 쌓은 담의 면: 가로 4m, 세로 2m. 돌 한 켜 6~12cm */
const stackFace = () => canvasTexture(1024, 512, (g) => {
  let q = 83; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#3f3f3b'; g.fillRect(0, 0, 1024, 512);
  for (let y = -12; y < 512; y += 19) for (let x = -r() * 60; x < 1024;) { const w = 26 + r() * r() * 92, h = 17 + r() * 13, v = 118 + r() * 88, Y = y + (r() - 0.5) * 17, a = (r() - 0.5) * 0.16; g.save(); g.translate(x + w / 2, Y + h / 2); g.rotate(a); g.beginPath(); g.ellipse(0, 1.5, w / 2 + 2, h / 2 + 2, 0, 0, 7); g.fillStyle = 'rgba(38,38,35,0.75)'; g.fill(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, [h * 0.5, h * 0.3, h * 0.45, h * 0.35]); g.fillStyle = `rgb(${v},${v},${v - 6})`; g.fill(); g.fillStyle = 'rgba(28,28,26,0.2)'; g.fillRect(-w * 0.42, h * 0.14, w * 0.84, h * 0.24); g.fillStyle = 'rgba(255,255,250,0.13)'; g.fillRect(-w * 0.4, -h * 0.36, w * 0.7, h * 0.18); g.restore(); x += w * 0.92; }
}, true);

/** 노면 1141~1144. NAM_ROAD 뒤에 잇는다(world/namhangang-tunnel.ts). 줄의 자리(PathDef.lane·laneR)는 포장 끝에서 안쪽으로 잰 바랜 테의 경계로 쓴다 */
export const NH85_LOOK = { nhFaded: 1141, nhCoral: 1142, nhDeck: 1143, /** sky 의 베이지 콘크리트에서 줄만 뺀 것. 줄은 trim 으로 좁게 긋는다(364) */ nhPale: 1144, /** 닳은 어두운 붉은 갈색 아스팔트(430~437번) */ nhLevee: 1147 } as const;
export const NH85_ROAD = /* glsl */ `
      if (look == 1141 || look == 1142) {
        float n85 = nz.r * 0.6 + nz.g * 0.4, e85 = p.x < 0.0 ? p.x + 1.5 + vWr.x : 1.5 + vWr.z - p.x, dirt85 = clamp(smoothstep(0.16, -0.2, e85 + (nz.r - 0.5) * 0.5), 0.0, 1.0);
        vec3 red85 = mix(vec3(0.225, 0.098, 0.074), vec3(0.22, 0.137, 0.108), smoothstep(0.36, 0.66, n85)), tan85 = vec3(0.262, 0.218, 0.176);
        if (look == 1142) red85 = mix(vec3(0.33, 0.092, 0.066), vec3(0.3, 0.128, 0.096), smoothstep(0.36, 0.68, n85));
        col = mix(red85, tan85, dirt85 * (look == 1141 ? 0.8 : 0.0)) * (0.62 + 1.0 * dot(mix(a, a2, 0.35), vec3(0.9)) + 0.26 * (nz.r - 0.5)) * (1.0 - 0.2 * joint);
        col *= 1.0 - 0.3 * smoothstep(0.012, 0.0, cr) * smoothstep(0.5, 0.62, nz.r) * (1.0 - smoothstep(14.0, 40.0, away));
        if (look == 1142 && p.x > 1.5 + vWr.z) col = mix(a, a2, 0.35) * (0.8 + 0.34 * nz.r + 0.14 * (seam.r - 0.5)) * vec3(0.99, 0.965, 0.93) * 0.86 * (1.0 - 0.4 * joint);
      }
      if (look == 1144) col = vec3(0.50, 0.445, 0.355) * (0.68 + 0.8 * dot(mix(a, a2, 0.35) * (0.8 + 0.34 * nz.r + 0.14 * (seam.r - 0.5)), vec3(0.7)) + 0.14 * (nz.g - 0.5)) * (1.0 - 0.28 * band(mod(p.y, 6.0) - 3.0, 0.012));
      // 나무 데크(366): 길을 가로지르는 15cm 널과 틈
      if (look == 1143) { float k85 = floor(p.y / 0.15), t85 = fract(sin(k85 * 12.9898) * 43758.5453), g85 = band(0.075 - abs(mod(p.y, 0.15) - 0.075), 0.005) * (1.0 - smoothstep(18.0, 46.0, away));
        col = mix(vec3(0.225, 0.128, 0.098), vec3(0.29, 0.178, 0.138), t85) * (0.72 + 0.4 * nz.r + 0.2 * (nz.g - 0.5) + 0.25 * (a.g - 0.2)) * (1.0 - 0.6 * g85); }
      if (look == 1147) col = vec3(0.110, 0.054, 0.0465) * (0.68 + 0.4 * nz.r + 0.22 * (nz.g - 0.5) + 0.5 * (a.g - 0.2)) * (1.0 - 0.15 * joint);`;

export function reach85Builder(field: TerrainField, group: THREE.Group, land: (x: number, z: number) => number | undefined = () => undefined) {
  const route = field.route, solids: THREE.BufferGeometry[] = [], rust = new BeamBatch(), nets: number[] = [], faces: THREE.BufferGeometry[] = [], stamped: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = [], darkCaps: THREE.BufferGeometry[] = [], terraces: THREE.BufferGeometry[] = [], stacks: THREE.BufferGeometry[] = []; let railed = false;
  const y = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < 3.4 ? p.y : field.height(p.x, p.z); };
  const V = (s: number, l: number, h: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, y(s, l) + h, p.z); };
  const put = (s: number, l: number, parts: THREE.BufferGeometry[]) => { const p = route.offset(s, l), m = T(p.x, y(s, l), p.z, Math.atan2(-p.tx, -p.tz)); for (const q of parts) solids.push(q.applyMatrix4(m)); };
  const trims = new Map<string, { pos: number[]; idx: number[] }>(), pipes = new Map<string, BeamBatch>(), pipe = (c: string) => { let b = pipes.get(c); if (!b) pipes.set(c, (b = new BeamBatch())); return b; };
  const at = (w: Reach85Def, s: number) => { if (w.edge === undefined) return w.lat; const q = route.section(s, s); return w.edge < 0 ? q.l - w.lat : w.edge > 0 ? q.r + w.lat : (q.l + q.r) / 2 + w.lat; };
  /** 굽은 자리를 따라 고르게 나눈 [거리, 옆] */
  const bendy = (w: Reach85Def, gap: number): [number, number][] => {
    const P = w.pts!, d = P.slice(1).map((b, i) => Math.hypot(b[0] - P[i][0], b[1] - P[i][1])), L = d.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(L / gap));
    return Array.from({ length: n + 1 }, (_, i) => { let t = (L * i) / n, k = 0; while (k < d.length - 1 && t > d[k]) t -= d[k++]; const u = Math.min(1, t / d[k]); return [w.from + P[k][0] + (P[k + 1][0] - P[k][0]) * u, P[k][1] + (P[k + 1][1] - P[k][1]) * u]; });
  };
  const tube = (w: Reach85Def, k: keyof typeof TUBES) => {
    const [pc, pw, top, H, gap, ...bars] = TUBES[k], B = w.pts && bendy(w, gap), n = B ? B.length - 1 : Math.max(1, Math.round((w.to - w.from) / gap)), S = (i: number) => (B ? B[i][0] : w.from + ((w.to - w.from) * i) / n);
    const W = (i: number, h: number) => { const s = S(i), l = B ? B[i][1] : at(w, s), p = route.offset(s, l), v = V(s, l, h + (w.up ?? 0)); if (route.isBridge(s)) v.y = p.y + h; return v; };
    for (let i = 0; i <= n; i++) { pipe(pc).add(W(i, -0.2), W(i, H), pw, pw); pipe(top).add(W(i, H), W(i, H + 0.05), pw * 1.2, pw * 1.2); if (i < n) for (const [c, r, hs] of bars) for (const h of hs) pipe(c).add(W(i, h), W(i + 1, h), r, r); }
  };
  const brooks = { pos: [] as number[], col: [] as number[], idx: [] as number[] }, dull = { pos: [] as number[], col: [] as number[], idx: [] as number[] };
  const build: Record<Reach85Def['look'], (w: Reach85Def) => void> = {
    russet(w) {
      railed = true;
      const n = Math.max(1, Math.round((w.to - w.from) / 2.4)), d = (w.to - w.from) / n;
      for (let i = 0; i <= n; i++) rust.add(V(w.from + i * d, w.lat, -0.2), V(w.from + i * d, w.lat, 1.16), 0.15, 0.15);
      for (let i = 0; i < n; i++) for (const h of [0.34, 0.66, 0.98]) rust.add(V(w.from + i * d, w.lat, h), V(w.from + (i + 1) * d, w.lat, h), 0.06, 0.11);
    },
    bend(w) {
      const e = w.e ?? 1, arm = (k: number) => box(0.13, 0.36, 0.02, '#191a1a', T(0.03 * e, 1.62 + k * 0.125, 0.035, 0, 0, k * e * 0.72));
      put(w.from, w.lat, [cyl(0.04, 0.04, 2, 10, '#9aa0a3', T(0, 1, -0.04)), box(0.62, 0.74, 0.04, '#e8b41c', T(0, 1.62, 0)), arm(1), arm(-1)]);
    },
    nets(w) {
      const a = Math.min(w.lat, w.w!), b = Math.max(w.lat, w.w!), rows = Math.floor((b - a) / 1.9), n = Math.ceil((w.to - w.from) / 12);
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
        const l = a + j * 1.9, s0 = w.from + ((w.to - w.from) * i) / n, s1 = w.from + ((w.to - w.from) * (i + 1)) / n - 0.15, q = [V(s0, l, 1.65), V(s1, l, 1.65), V(s1, l + 1.55, 1.05), V(s0, l + 1.55, 1.05)];
        for (const k of [0, 1, 2, 0, 2, 3]) nets.push(q[k].x, q[k].y, q[k].z);
        // 앞줄과 맨 뒷줄에만 말뚝을 보인다
        if (j === 0 || j === rows - 1) for (let s = s0; s < s1; s += 3) put(s, l, [box(0.05, 1.7, 0.05, '#5c564c', T(0, 0.85, 0))]);
      }
    },
    shelter(w) {
      const L = w.to - w.from, D = w.w ?? 4.6, dark = '#4b4440';
      put((w.from + w.to) / 2, w.lat, [box(D + 0.7, 0.16, L + 0.7, '#6d655e', T(0, 2.86, 0)), box(D + 0.3, 0.1, L + 0.3, '#8a8178', T(0, 2.72, 0)), ...[-1, 1].flatMap((x) => [-1, 0, 1].map((z) => box(0.14, 2.75, 0.14, dark, T((x * D) / 2, 1.37, (z * L) / 2)))),
        ...[-1, 1].flatMap((z) => [box(0.42, 0.07, L * 0.36, '#6b4a38', T(-D / 2 + 0.55, 0.45, z * L * 0.24)), box(0.36, 0.42, 0.08, dark, T(-D / 2 + 0.55, 0.21, z * L * 0.1)), box(0.36, 0.42, 0.08, dark, T(-D / 2 + 0.55, 0.21, z * L * 0.38))])]);
    },
    perch(w) {
      const L = w.to - w.from, D = w.w ?? 2.6, dark = '#46332b', wood = '#5b4034', e = Math.sign(w.lat) || 1;
      const tilt = (x: number, y: number, z: number, a: number) => T(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(a)), roof = [[0.95, 2.62, -0.3], [0.33, 2.78, -0.12], [-0.33, 2.8, 0.08], [-0.95, 2.68, 0.26]];
      put((w.from + w.to) / 2, w.lat, [box(D, 0.14, L, '#a7a499', T(0, 0.05, 0)), ...[-1, 0, 1].flatMap((z) => [box(0.17, 2.85, 0.17, dark, tilt(e * 0.42, 1.42, z * L * 0.36, e * 0.14)), box(2.2, 0.1, 0.1, dark, T(e * 0.1, 2.6, z * L * 0.36))]),
        ...roof.map(([x, y, a]) => box(0.68, 0.06, L * 0.96, wood, tilt(e * 0.1 - e * x, y, 0, e * -a))), box(0.42, 0.07, L * 0.72, '#7a4a33', T(e * 0.12, 0.5, 0)), box(0.06, 0.34, L * 0.72, '#7a4a33', T(e * 0.38, 0.86, 0)), ...[-1, 1].map((z) => box(0.36, 0.4, 0.08, dark, T(e * 0.12, 0.28, z * L * 0.3)))]);
    },
    carved(w) {
      const e = Math.sign(w.lat), H = w.w ?? 0.8, n = Math.max(1, Math.round((w.to - w.from) / 4)), p = Array.from({ length: n + 1 }, (_, i) => { const s = w.from + ((w.to - w.from) * i) / n, a = route.at(s), b = route.offset(s, w.lat); return { ...a, x: b.x, z: b.z, y: a.y }; });
      const face = sweep(p, e > 0 ? [[0, H], [0, -0.6]] : [[0, -0.6], [0, H]], 1), u = face.attributes.uv, y0 = face.attributes.position; for (let i = 0; i < u.count; i++) { const k = Math.floor(i / 2); u.setXY(i, ((w.to - w.from) * k) / n / (w.c === 'small' ? 4 : 6), (y0.getY(i) - p[k].y) / 2); } (w.c === 'small' ? stamped : faces).push(face);
      (w.c === 'small' ? darkCaps : caps).push(sweep(p, [[-0.08 * e, H - 0.02], [-0.08 * e, H + 0.1], [0.4 * e, H + 0.1], [0.4 * e, w.c === 'small' ? -0.6 : H - 0.02]], 1, true));
      // small 은 앞뒤 끝을 콘크리트 마구리로 막아 뒤로 1.5m 꺾는다
      if (w.c === 'small') for (const s of [w.from + 0.17, w.to - 0.17]) { const a = route.at(s), b = route.offset(s, w.lat + 0.7 * e); darkCaps.push(new THREE.BoxGeometry(1.56, H + 0.7, 0.36).toNonIndexed().applyMatrix4(T(b.x, a.y + (H - 0.5) / 2, b.z, Math.atan2(-b.tx, -b.tz)))); }
    },
    terrace(w) {
      const e = Math.sign(w.lat), far = Math.abs(w.w!), near = Math.abs(w.lat), rows = Math.round((far - near) / 1.7), n = Math.max(1, Math.round((w.to - w.from) / 2)), S = (i: number) => w.from + ((w.to - w.from) * i) / n, G = (i: number, l: number) => { const p = route.offset(S(i), l * e); return land(p.x, p.z) ?? field.height(p.x, p.z); };
      const top = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => Math.max(G(i, near + j * 1.7), G(i, near + (j + 1) * 1.7)) + 0.25));
      const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u0: number, v0: number, v1: number) => { const g = new THREE.BufferGeometry(), q = e > 0 ? [a, b, c, d] : [b, a, d, c]; g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((k) => k.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u0 + 0.33, v0, u0 + 0.33, v1, u0, v1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); terraces.push(g); };
      const P = (i: number, l: number, y: number) => { const p = route.offset(S(i), l * e); return new THREE.Vector3(p.x, y, p.z); };
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const l = near + j * 1.7, lo = (k: number) => (j ? top[j - 1][k] : G(k, l) - 0.4), v = j * 0.27; quad(P(i, l, lo(i)), P(i + 1, l, lo(i + 1)), P(i + 1, l, top[j][i + 1]), P(i, l, top[j][i]), i / 3, v, v + 0.5); quad(P(i, l, top[j][i]), P(i + 1, l, top[j][i + 1]), P(i + 1, l + 1.7, top[j][i + 1]), P(i, l + 1.7, top[j][i]), i / 3, v + 0.5, v + 0.9); }
    },
    trim(w) {
      const n = Math.max(1, Math.round((w.to - w.from) / 2.5)), pos: number[] = [], idx: number[] = [], k = (w.w ?? 0.12) / 2;
      for (let i = 0; i <= n; i++) { const s = w.from + ((w.to - w.from) * i) / n, l = at(w, s); for (const o of [-k, k]) { const p = route.offset(s, l + o); pos.push(p.x, p.y + 0.004, p.z); } if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const c = w.c ?? '#cfcdc4', t = trims.get(c) ?? { pos: [], idx: [] }, b = t.pos.length / 3; trims.set(c, t); for (const v of pos) t.pos.push(v); for (const v of idx) t.idx.push(v + b);
    },
    slab(w) {
      const [a, b] = w.xz!, W = w.w ?? 4, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), rx = -Math.atan2(b[2] - a[2], L), m = T((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, (a[1] + b[1]) / 2, ry, rx);
      solids.push(box(W, 0.5, L, '#b9b5a8', m.clone().multiply(T(0, -0.25, 0))), ...[-1, 1].map((e) => box(0.28, 0.22, L, '#a5a196', m.clone().multiply(T(e * (W / 2 - 0.14), 0.11, 0)))));
      for (let i = 1, n = Math.max(2, Math.round(L / 9)); i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = a[2] + (b[2] - a[2]) * t - 0.45, h = y - field.height(x, z) + 1; if (h > 1.2) solids.push(box(W - 0.6, h, 0.7, '#9c988c', T(x, y - h / 2, z, ry))); }
    },
    brook(w) {
      const round = (d: number, r: number) => (d >= r ? 1 : Math.sqrt(Math.max(0.004, 1 - (1 - d / r) ** 2)));
      const P = w.xz ?? w.pts!, c = new THREE.CatmullRomCurve3(P.map(([s, l]) => { if (w.xz) return new THREE.Vector3(s, 0, l); const p = route.offset(w.from + s, l); return new THREE.Vector3(p.x, 0, p.z); }), false, 'centripetal'), n = Math.max(4, Math.round(c.getLength() / 4)), t = w.dull ? dull : brooks, b = t.pos.length / 3;
      // 물 높이: 가운데 바닥보다 0.55m 위를 앞뒤 24m 로 고르게 편다
      const at = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, q = c.getPoint(u), d = c.getTangent(u), f = u * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), g = P[k][2] + (P[k + 1][2] - P[k][2]) * (f - k); return { q, d, k: (g / 2) * (1 + 0.07 * Math.sin(i * 0.9) + 0.05 * Math.sin(i * 2.1)) * round(Math.min(i, n - i) * (c.getLength() / n), g / 2), y: field.height(q.x, q.z) }; });
      at.forEach(({ q, d, k }, i) => { const near = at.slice(Math.max(0, i - 6), i + 7).map((v) => v.y).sort((x, y) => x - y), y = near[near.length >> 1] + (w.deep ?? 0.55); [-1, -0.8, 0.8, 1].forEach((e, j) => { t.pos.push(q.x - d.z * e * k, y, q.z + d.x * e * k); t.col.push(...(j % 3 ? [0.018, 0.034, 0.026] : [0.05, 0.062, 0.036])); }); if (i < n) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; t.idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } });
    },
    rosy: (w) => tube(w, 'rosy'), aqua: (w) => tube(w, 'aqua'), navy: (w) => tube(w, 'navy'), steel: (w) => tube(w, 'steel'), azure: (w) => tube(w, 'azure'),
    gabion(w) {
      const e = Math.sign(w.lat), H = w.w ?? 2, n = Math.max(1, Math.round((w.to - w.from) / 3)), p = Array.from({ length: n + 1 }, (_, i) => { const s = w.from + ((w.to - w.from) * i) / n, a = route.at(s), b = route.offset(s, w.lat); return { ...a, x: b.x, z: b.z, y: a.y }; });
      const face = sweep(p, e > 0 ? [[0.06, H], [0, -0.4]] : [[0, -0.4], [-0.06, H]], 1), u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ((w.to - w.from) * Math.floor(i / 2)) / n / 4, ((i % 2 === 0) === e > 0 ? H : -0.4) / 2); stacks.push(face);
      const side = (i: number) => { const g = new THREE.BufferGeometry(), s = w.from + ((w.to - w.from) * i) / n, a = route.offset(s, w.lat), b = route.offset(s, w.lat + e * 1.1), y0 = route.at(s).y; g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, y0 - 0.4, a.z, b.x, y0 - 0.4, b.z, b.x, y0 + H, b.z, a.x, y0 + H, a.z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, -0.2, 0.28, -0.2, 0.28, H / 2, 0, H / 2], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); stacks.push(g); }; side(0); side(n);
      const top = sweep(p, [[0, H], [1.1 * e, H]], 1), v = top.attributes.uv; for (let i = 0; i < v.count; i++) v.setXY(i, ((w.to - w.from) * Math.floor(i / 2)) / n / 4, (i % 2) * 0.5); stacks.push(top);
    },
    boulders(w) {
      const e = Math.sign(w.lat), tones = w.c ? [w.c] : ['#80817c', '#90918b', '#73756f', '#888680'], L = w.to - w.from, deep = w.w ?? 2.2; let q = Math.round(w.from) % 9973; const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
      for (let j = 0; j < 3; j++) for (let s = w.from + j * 0.5; s < w.to - j * 0.5;) {
        const k = 0.24 + r() * r() * 0.28, o = Math.min(s - w.from, w.to - s) / Math.min(3, L / 2), g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position, z = r() * 20, l = w.lat + e * (j * 0.5 + (o < 1 ? (1 - o) * deep * 0.5 : 0) + r() * 0.15);
        for (let i = 0; i < a.count; i++) { const x = a.getX(i), yy = a.getY(i), zz = a.getZ(i), m = 1 + 0.17 * Math.sin(x * 4.1 + z) + 0.14 * Math.sin(yy * 5.3 + z * 1.7) + 0.13 * Math.sin(zz * 4.7 + z * 0.6); a.setXYZ(i, x * m, yy * m * 0.72, zz * m * 0.86); }
        g.computeVertexNormals(); put(s, l, [tint(g, tones[Math.floor(r() * tones.length)], T(0, 0.12 + j * 0.34, 0, 0, r() * 6.28, 0, k, k, k))]); s += k * 1.45;
      }
    },
    curb(w) { const B = bendy(w, 1), b = pipe(w.c ?? '#b7b4a9'); for (let i = 0; i < B.length - 1; i++) b.add(V(B[i][0], B[i][1], 0.06), V(B[i + 1][0], B[i + 1][1], 0.06), 0.16, 0.22); },
    grille(w) {
      const H = w.w ?? 1.8, c = pipe(w.c ?? '#1c8a4f'), B = bendy(w, 2.2), line = (a: [number, number], b: [number, number], h: number, r: number) => c.add(V(a[0], a[1], h), V(b[0], b[1], h), r, r);
      for (const [s, l] of B) c.add(V(s, l, -0.2), V(s, l, H + 0.08), 0.07, 0.07);
      for (let i = 0; i < B.length - 1; i++) { for (const h of [0.12, H * 0.5, H]) line(B[i], B[i + 1], h, 0.045); for (let h = 0.32; h < H; h += 0.2) line(B[i], B[i + 1], h, 0.012); for (let k = 1; k < 16; k++) { const s = B[i][0] + ((B[i + 1][0] - B[i][0]) * k) / 16, l = B[i][1] + ((B[i + 1][1] - B[i][1]) * k) / 16; c.add(V(s, l, 0.12), V(s, l, H), 0.012, 0.012); } }
    },
    /** 비닐을 벗긴 온실의 활 모양 쇠 뼈대(346번): lat 는 가운데, w 는 폭 */
    ribs(w) {
      const W = w.w ?? 3.6, H = 2.7, n = Math.max(2, Math.round((w.to - w.from) / 1.05)), c = pipe(w.c ?? '#aeb7bd'), S = (i: number) => w.from + ((w.to - w.from) * i) / n, base = Math.max(...[0, n].map((i) => V(S(i), w.lat, 0).y));
      const Q = (i: number, k: number) => { const a = (Math.PI * k) / 12, l = -Math.cos(a) * (W / 2), h = Math.pow(Math.sin(a), 0.8) * (H - 1.1) + (k > 0 && k < 12 ? 1.1 : 0), v = V(S(i), w.lat + l, 0); v.y = k === 0 || k === 12 ? v.y - 0.2 : base + h; return v; };
      for (let i = 0; i <= n; i++) { for (let k = 0; k < 12; k++) c.add(Q(i, k), Q(i, k + 1), 0.034, 0.034); if (i < n) for (const k of [1, 3, 6, 9, 11]) c.add(Q(i, k), Q(i + 1, k), 0.028, 0.028); }
      for (const i of [0, n]) for (const f of [-0.28, 0.28]) { const a = V(S(i), w.lat + f * W, 0), b = a.clone(); a.y -= 0.2; b.y = base + 2.5; c.add(a, b, 0.045, 0.045); }
      const door = [V(S(0), w.lat - 0.28 * W, 0), V(S(0), w.lat + 0.28 * W, 0)]; door.forEach((v) => (v.y = base + 2)); c.add(door[0], door[1], 0.045, 0.045);
    },
    /** 큰 돌토막을 두 켜로 쌓은 낮은 담(346번): pts 를 따라, w 는 높이 */
    blocks(w) {
      const H = w.w ?? 0.85, B = bendy(w, 0.5), tones = ['#a79f90', '#b3aa99', '#978f82', '#aca79c'], P = B.map(([s, l]) => V(s, l, 0)), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
      const at = (t: number) => { let i = 1; while (i < P.length - 1 && d[i] < t) i++; return P[i - 1].clone().lerp(P[i], Math.max(0, Math.min(1, (t - d[i - 1]) / (d[i] - d[i - 1] || 1)))); }, L = d[d.length - 1];
      for (let j = 0, q = 0; j < 2; j++) for (let t = j ? -0.6 : 0; t < L - 0.2; q++) { const len = 1.25 + ((q * 7) % 5) * 0.12, a = Math.max(0, t), b = Math.min(L, t + len); if (b - a > 0.3) { const u = at(a), v = at(b), k = Math.hypot(v.x - u.x, v.z - u.z); solids.push(tint(new THREE.BoxGeometry(k - 0.03, H / 2 - 0.02 + (j ? 0 : 0.35), 0.5 + ((q * 3) % 4) * 0.03), tones[(q * 3 + j) % 4], T((u.x + v.x) / 2, Math.min(u.y, v.y) + (j ? H * 0.75 : H / 4 - 0.175), (u.z + v.z) / 2, Math.atan2(-(v.z - u.z), v.x - u.x)))); } t += len; }
    },
    turfrows(w) {
      const P = w.top!, pts: [number, number, number, number][] = []; // x, z, 바깥쪽 법선
      const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / 0.28), N = w.rows ?? 10, D = w.w ?? 0.31;
      for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), d = c.getTangentAt(i / n); pts.push([q.x, q.z, d.z, -d.x]); }
      const pos: number[] = [], col: number[] = [], idx: number[] = [], h1 = (a: number, b: number) => { const v = Math.sin(a * 12.99 + b * 78.23) * 43758.55; return v - Math.floor(v); };
      const Y = pts.map(([x, z, nx, nz]) => [field.height(x - nx * 2.4, z - nz * 2.4), field.height(x + nx * (N * D + 0.25), z + nz * (N * D + 0.25))]), lie = (i: number, e: number, X: number, Z: number) => { const u = Math.min(1, Math.max(0, e / (N * D))), k = Math.min(1, i / 3, (n - i) / 3), y = Y[i][0] + (Y[i][1] - Y[i][0]) * u ** 1.1; return e > N * D ? field.height(X, Z) : k < 1 ? y * k + (field.height(X, Z) - 0.05) * (1 - k) : y; }; // 땅 그물은 성겨서 비탈을 따로 셈한다
      const row = (r: number, prof: [number, number][], tone: (i: number, j: number) => [number, number, number], wave = 0) => {
        const b = pos.length / 3, m = prof.length;
        pts.forEach(([x, z, nx, nz], i) => prof.forEach(([o, h], j) => { const e = r * D + o + wave * (h1(i, r) - 0.5) * 0.09, X = x + nx * e, Z = z + nz * e; pos.push(X, lie(i, e, X, Z) + h * (1 + wave * (h1(i + 3, r + j) - 0.5) * 1.3), Z); col.push(...tone(i, j)); if (i && j) { const a = b + i * m + j; idx.push(a, a - 1, a - m, a - 1, a - m - 1, a - m); } }));
      };
      // 흙 바닥 한 겹, 그 위에 떼 줄, 맨 아래 콘크리트 턱
      row(0, Array.from({ length: (N + 4) * 2 + 2 }, (_, j): [number, number] => [(j - 8.5) * D / 2, 0.02]), (i, j) => { const v = 0.85 + 0.3 * h1(i, j); return [0.17 * v, 0.125 * v, 0.075 * v]; });
      for (let r = -4; r < N; r++) row(r, [[-0.07, 0], [-0.055, 0.075], [0.005, 0.12], [0.055, 0.06], [0.075, 0]], (i, j) => { const v = (0.6 + 0.8 * h1(i, r * 7 + j)) * [0.4, 0.95, 1.35, 0.95, 0.4][j], y = h1(Math.floor(i / 3), r) * 0.05; return [(0.13 + y) * v, 0.2 * v, 0.045 * v]; }, 1);
      row(N, [[0, 0], [0, 0.14], [0.13, 0.14], [0.13, -0.3]], () => [0.3, 0.29, 0.26]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const o = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), 0.8)); o.castShadow = o.receiveShadow = true; group.add(o);
    },
    yield(w) {
      const tri = (r: number, z: number, c: string) => tint(new THREE.CylinderGeometry(r, r, 0.03, 3), c, T(0, 2.35, z, 0, Math.PI / 2));
      put(w.from, w.lat, [cyl(0.04, 0.04, 2.3, 10, '#9aa0a3', T(0, 1.15, -0.04)), tri(0.52, 0, '#c23230'), tri(0.36, 0.012, '#eceeed')]);
    },
    flex(w) { for (let s = w.from; s <= w.to; s += 1.6) put(s, w.lat, [cyl(0.045, 0.05, 0.75, 10, '#c5432c', T(0, 0.37, 0)), cyl(0.05, 0.05, 0.1, 10, '#e9e4d6', T(0, 0.58, 0))]); },
  };
  return {
    build: (w: Reach85Def) => build[w.look](w),
    flush() {
      const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
      const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color, ...o });
      if (railed) group.add(rust.build(weathered(std('#41291f'), 0.7)));
      for (const [c, b] of pipes) group.add(b.build(weathered(std(c, { roughness: 0.6 }), 0.5)));
      for (const [c, t] of trims) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setIndex(t.idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, weathered(std(c, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, side: THREE.DoubleSide }), 0.7)); o.receiveShadow = true; group.add(o); }
      for (const [t, shine] of [[brooks, 1], [dull, 0.04]] as const) if (t.idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3)); g.setIndex(t.idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, shine < 1 ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color(2.7, 1.75, 2), metalness: 0, vertexColors: true, roughness: 0.9, specularIntensity: shine, side: THREE.DoubleSide }) : std('#ffffff', { vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })); o.receiveShadow = true; group.add(o); }
      if (solids.length) add(merge(solids), weathered(std('#ffffff', { vertexColors: true }), 0.6));
      if (stamped.length) add(merge(stamped), std('#ffffff', { map: stampFace(), side: THREE.DoubleSide }));
      if (faces.length) add(merge(faces), std('#ffffff', { map: carvedFace(), side: THREE.DoubleSide }));
      if (darkCaps.length) add(merge(darkCaps), std('#585a5b', { side: THREE.DoubleSide }));
      if (caps.length) { add(merge(caps), std('#7d7f7e', { side: THREE.DoubleSide })); }
      if (stacks.length) add(merge(stacks), std('#ffffff', { map: stackFace(), side: THREE.DoubleSide }));
      if (terraces.length) add(merge(terraces), std('#d6d6cf', { map: carvedFace(), side: THREE.DoubleSide }));
      if (nets.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(nets, 3)); g.computeVertexNormals(); add(g, std('#24272a', { side: THREE.DoubleSide })); }
    },
  };
}
