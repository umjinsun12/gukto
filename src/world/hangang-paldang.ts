import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { SpanData } from '../sections/types';
import { box, cyl, sweep, T, tint, type BeamBatch, type Station } from './geo';
import { canvasTexture } from './textures';

/** 팔당대교(177·178번 자료). 지도에는 두 방향이 따로 그려져 있지만 실제로는 상판 하나라 가운데 선 하나로 만든다.
 *  s 는 하남 쪽 끝에서 잰 거리, u 는 남양주를 볼 때 오른쪽이 + 인 옆 거리(m). 폭과 높이는 참고 자료의 화소로 잰 어림이다 */
type P3 = Station & { s: number };
const HALF = 12, WALK = 8.95, LIFT = 0.22, LAND = 322;
/** 노선이 상판에 올라서는 자리. 그 앞의 오른쪽 보도는 노선의 비탈이 대신한다 */
const JOIN = 425;
/** 177번 자료의 교각 방향과 맞는 자리. 뭍 쪽(264 앞)은 같은 간격으로 이은 어림 */
const PIERS = [22, 62, 102, 142, 182, 222, 264, 304, 345, 383, 425, 470, 520, 575, 632, 690];
/** 콘크리트 상자가 끝나고 파란 강철 거더가 시작되는 교각 */
const BLUE = 383;
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shut = (p: Station, u: number, y: number) => V3(p.x - p.tz * u, p.y + y, p.z + p.tx * u);

export const isPaldang = (s: SpanData) => s.n === '팔당대교' && s.wet > 300;

export function paldang(field: TerrainField, pair: SpanData[], ramps: SpanData[], put: (x: number, z: number, ...g: THREE.BufferGeometry[]) => void, beam: (c: string) => BeamBatch, open: (x: number, z: number, r: number) => boolean, group: THREE.Group): SpanData[] {
  const pts = (s: SpanData) => { const o: number[][] = []; for (let i = 0; i < s.p.length; i += 3) o.push(s.p.slice(i, i + 3)); return o; };
  const [a, b] = pair.map(pts).map((l) => (l[0][0] < l[l.length - 1][0] ? l : l.reverse())), N = 60;
  const pick = (l: number[][], t: number) => { const q = (l.length - 1) * t, i = Math.min(Math.floor(q), l.length - 2), f = q - i; return l[i].map((v, k) => v + (l[i + 1][k] - v) * f); };
  const mid: P3[] = Array.from({ length: N + 1 }, (_, i) => { const p = pick(a, i / N), q = pick(b, i / N); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, tx: 0, tz: 1, s: 0 }; });
  mid.forEach((p, i) => { if (i) p.s = mid[i - 1].s + Math.hypot(p.x - mid[i - 1].x, p.z - mid[i - 1].z); const e = mid[Math.max(0, i - 1)], f = mid[Math.min(N, i + 1)], l = Math.hypot(f.x - e.x, f.z - e.z) || 1; p.tx = (f.x - e.x) / l; p.tz = (f.z - e.z) / l; });
  const L = mid[N].s;
  // 상판의 높이를 노선의 끝(보도 바닥)에 맞춘다
  const raw = (s: number) => { let i = 1; while (i < N && mid[i].s < s) i++; const p = mid[i - 1], q = mid[i], t = clamp((s - p.s) / (q.s - p.s), 0, 1); return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), z: lerp(p.z, q.z, t), tx: lerp(p.tx, q.tx, t), tz: lerp(p.tz, q.tz, t) }; };
  // 보도 바닥이 노선보다 2.6cm 위에 오게 한다. 상판이 시작되는 JOIN 부터 상판 토막과 같은 2.5m 마다 잰다(1m 만 어긋나도 비탈이라 첫 토막이 6cm 솟는다). 노선이 없는 조각에서는 자료의 끝 높이 두 점을 잇는다
  const need = Array.from({ length: 21 }, (_, i) => JOIN + i * 2.5).map((s) => { const p = raw(s), v = shut(p, 10.5, 0), h = field.route.nearest(v.x, v.z, 3), y = h && h.s < field.route.length - 0.5 ? field.route.at(h.s).y : lerp(33.16, 33.68, (s - 426) / 50); return y + 0.026 - LIFT - p.y; });
  const lift = (s: number) => { if (s < JOIN) return need[0] * smoothstep(340, JOIN, s); const q = clamp((s - JOIN) / 2.5, 0, 19.999), i = Math.floor(q); return s < JOIN + 50 ? lerp(need[i], need[i + 1], q - i) : (need[20] + 0.0115 * (Math.min(s, 488) - JOIN - 50)) * (1 - smoothstep(600, 690, s)); };
  const at = (s: number): P3 => { let i = 1; while (i < N && mid[i].s < s) i++; const p = mid[i - 1], q = mid[i], t = clamp((s - p.s) / (q.s - p.s), 0, 1); return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) + lift(s), z: lerp(p.z, q.z, t), tx: lerp(p.tx, q.tx, t), tz: lerp(p.tz, q.tz, t), s }; };
  const local = (x: number, z: number) => { let o = { s: 0, u: 0, d: 1e9 }; for (let i = 1; i <= N; i++) { const p = mid[i - 1], q = mid[i], l = q.s - p.s, tx = (q.x - p.x) / l, tz = (q.z - p.z) / l, t = clamp((x - p.x) * tx + (z - p.z) * tz, 0, l), d = Math.hypot(x - p.x - tx * t, z - p.z - tz * t); if (d < o.d) o = { s: p.s + t, u: (x - p.x) * -tz + (z - p.z) * tx, d }; } return o; };

  // 하남 쪽에서 갈라지는 진입로 둘: 상판에서 떨어질 때까지는 상판을 넓혀 한 장으로 잇는다
  const gore: Record<string, [number, number][]> = { '-1': [], '1': [] }, rest: SpanData[] = [];
  let fork = { '-1': 0, '1': 0 } as Record<string, number>;
  for (const r of ramps) {
    let l = pts(r); if (local(l[0][0], l[0][2]).d > local(l[l.length - 1][0], l[l.length - 1][2]).d) l = l.reverse();
    const q = l.map((p) => ({ p, ...local(p[0], p[2]) })); if (q[0].s > L / 2 || q[0].d > 9) { rest.push(r); continue; }
    const side = Math.sign(q[Math.min(4, q.length - 1)].u), k = q.findIndex((e) => Math.abs(e.u) - r.w / 2 > HALF + 2.3); if (k < 1) { rest.push(r); continue; }
    for (const e of q.slice(0, k + 1)) gore[side].push([e.s, Math.abs(e.u) + r.w / 2]); fork[side] = q[k].s;
    const up = at(q[k].s).y - q[k].p[1]; let d = 0; const cut = q.slice(k).map((e, i, o) => { if (i) d += Math.hypot(e.p[0] - o[i - 1].p[0], e.p[2] - o[i - 1].p[2]); return [e.p[0], e.p[1] + up * (1 - smoothstep(0, 90, d)), e.p[2]]; }); rest.push({ ...r, p: cut.flat() });
  }
  const edge = (side: 1 | -1, s: number) => { const g = gore[side]; if (!g.length || s < fork[side]) return HALF; let w = 0; for (let i = 1; i < g.length; i++) { const [p, q] = [g[i - 1], g[i]]; if (s <= p[0] && s >= q[0]) w = lerp(q[1], p[1], (s - q[0]) / (p[0] - q[0] || 1)); } return Math.max(HALF, lerp(HALF, w, 1 - smoothstep(fork[side], 262, s))); };

  /** 단면을 이어 붙인 띠. sec 은 그 자리의 [옆, 높이] 고리, hue 는 변마다의 색 */
  const loft = (from: number, to: number, step: number, sec: (s: number) => [number, number][], hue: string[], closed = true) => {
    const n = Math.max(1, Math.round((to - from) / step)), pos: number[] = [], col: number[] = [], C = hue.map((c) => new THREE.Color(c));
    const ring = (i: number) => { const s = from + ((to - from) * i) / n, p = at(s); return sec(s).map(([u, y]) => shut(p, u, y)); };
    let A = ring(0); for (let i = 1; i <= n; i++) { const B = ring(i), m = A.length; for (let j = 0; j < (closed ? m : m - 1); j++) { const k = (j + 1) % m, c = C[j % C.length]; for (const v of [A[j], A[k], B[j], A[k], B[k], B[j]]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } } A = B; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  };
  /** 100m 씩 나눠 담는다 */
  const lay = (from: number, to: number, step: number, sec: (s: number) => [number, number][], hue: string[], closed = true) => { for (let s = from; s < to - 0.01; s += 100) { const e = Math.min(to, s + 100), p = at((s + e) / 2); put(p.x, p.z, loft(s, e, step, sec, hue, closed)); } };

  const deep = (s: number) => { if (s > BLUE) return 2.5; let d = 1e9; for (const q of PIERS) d = Math.min(d, Math.abs(q - s)); return 2.35 + 0.95 * (1 - clamp(d / 20, 0, 1)) ** 2; };
  const ROAD = '#8f8d87', SLAB = '#96948d', SOFFIT = '#7f7d77', STEEL = '#3c5268', right = (s: number) => (s < LAND ? edge(1, s) : WALK - 0.15);
  // 콘크리트 상자: 밑면이 매끈한 넓은 판 하나. 폭이 바뀌는 자리와 노선이 올라서는 자리에서 나눈다
  const whole = (s: number): [number, number][] => { const l = -edge(-1, s), r = right(s), d = deep(s), w = s < LAND ? r - 4.4 : 6.6; return [[l, 0], [r, 0], [r, -0.5], [w, -d], [l + 4.4, -d], [l, -0.5]]; };
  lay(0, LAND, 4, whole, [ROAD, SLAB, SOFFIT, SOFFIT, SOFFIT, SLAB]); lay(LAND + 0.01, BLUE, 3, whole, [ROAD, SLAB, SOFFIT, SOFFIT, SOFFIT, SLAB]);
  const plate = (r: number) => (): [number, number][] => [[-HALF, 0], [r, 0], [r, -0.45], [-HALF, -0.45]], hueP = [ROAD, SLAB, SOFFIT, SLAB];
  lay(BLUE, JOIN, 6, plate(WALK - 0.15), hueP); lay(JOIN, L, 2.5, plate(HALF), hueP);
  // 177번 자료에서 파란 옆판이 상판 끝 가까이까지 나와 그늘 없이 보인다: 거더를 상판 끝에서 2.2m 안에 둔다. 노선이 옆에 붙는 동안의 오른쪽은 노선의 자리를 비켜 8m
  const OUT = 9.8, IN = 8, runs: [number, number, number][] = [[BLUE, JOIN, IN], [JOIN, L, OUT]];
  for (const [from, to, r] of runs) lay(from, to, 12, () => [[-OUT, -0.44], [r, -0.44], [r - 0.2, -2.5], [0.2 - OUT, -2.5]], [SOFFIT, STEEL, STEEL, STEEL]);
  // 강철로 보이는 겉: 옆판은 이음 자리의 볼트 줄과 물때를 그린 그림, 그 위에 세로 보강재(2m)와 이음판(12m), 위아래 플랜지를 붙인다.
  // 177번 자료에서는 파란 거더인 것과 색만 읽힌다. 보강재 간격, 볼트, 플랜지 치수는 흔한 강철 상자 거더를 따른 어림이다
  const BAY = 12, WEB = 2.06, skin = canvasTexture(512, 2048, (g) => {
    const W = 512, H = 2048, my = H / BAY, mx = W / WEB; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#4a6d92'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, q = 40 + r() * 170, c = r() < 0.55 ? '150,166,178' : '22,38,58'; for (const o of [-H, 0, H]) { const e = g.createRadialGradient(x, y + o, 0, x, y + o, q); e.addColorStop(0, `rgba(${c},${0.05 + r() * 0.05})`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(x - q, y + o - q, q * 2, q * 2); } }
    // 위에서 흘러내린 물때와 아래 플랜지에 고인 먼지
    for (let i = 0; i < 150; i++) { const y = r() * H, l = (0.2 + r() * 0.75) * W, w = 1.5 + r() * 7, e = g.createLinearGradient(0, 0, l, 0), c = r() < 0.7 ? '26,34,42' : '122,92,66'; e.addColorStop(0, `rgba(${c},${0.1 + r() * 0.2})`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(0, y, l, w); }
    { const e = g.createLinearGradient(W * 0.82, 0, W, 0); e.addColorStop(0, 'rgba(30,36,40,0)'); e.addColorStop(1, 'rgba(30,36,40,0.45)'); g.fillStyle = e; g.fillRect(0, 0, W, H); }
    // 이음판: 가운데 틈과 양쪽 두 줄 볼트. 그림의 맨 위와 맨 아래가 이음 자리다
    const w = 0.34 * my; for (const o of [0, H]) { g.fillStyle = 'rgba(120,140,160,0.16)'; g.fillRect(0.12 * mx, o - w, W - 0.24 * mx, w * 2); g.fillStyle = 'rgba(12,20,30,0.75)'; g.fillRect(0, o - 2, W, 4);
      for (const d of [-0.27, -0.16, -0.07, 0.07, 0.16, 0.27]) for (let x = 0.2 * mx; x < W - 0.15 * mx; x += 0.1 * mx) { const y = o + d * my; g.fillStyle = 'rgba(10,18,28,0.6)'; g.beginPath(); g.arc(x + 1.6, y + 1, 4.6, 0, 7); g.fill(); g.fillStyle = '#587796'; g.beginPath(); g.arc(x, y, 3.8, 0, 7); g.fill(); g.fillStyle = 'rgba(190,205,216,0.6)'; g.beginPath(); g.arc(x - 1.2, y - 0.8, 1.4, 0, 7); g.fill(); } }
  }, true), web = new THREE.MeshStandardMaterial({ map: skin, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, /* 상판 재질이 앞으로 당겨 그려지니 그보다 더 당긴다 */ polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -24 }), /* 해를 등진 왼쪽은 177번 자료의 파랑으로 읽히게 밝힌다 */ shade = web.clone(); shade.color.setRGB(1.1, 1.25, 1.4);
  for (const [e, from, to, hw] of [[-1, BLUE, L, OUT], ...runs.map(([a, b, r]) => [1, a, b, r])]) {
    for (let s = from; s < to - 1; s += BAY * 8) { const n = Math.min(to, s + BAY * 8), l: P3[] = []; for (let q = s; q < n + 0.01; q += 4) l.push(at(Math.min(q, to))); if (l[l.length - 1].s < n - 0.01) l.push(at(n)); const o = new THREE.Mesh(sweep(l, [[e * (hw + 0.02), -0.44], [e * (hw - 0.18), -2.5]], BAY), e < 0 ? shade : web); o.castShadow = o.receiveShadow = true; group.add(o); }
    const lip = (y: number, u: number, out: number): [number, number][] => { const q: [number, number][] = [[u - 0.1, y + 0.04], [u + out, y + 0.04], [u + out, y], [u - 0.1, y]]; return e > 0 ? q : q.map(([a, b]) => [-a, b] as [number, number]).reverse(); };
    lay(from, to, 6, () => lip(-2.53, hw - 0.18, 0.2), ['#5b7288', '#4d667e', '#384d61', STEEL]); lay(from, to, 6, () => lip(-0.52, hw + 0.01, 0.14), ['#5b7288', '#4d667e', '#384d61', STEEL]);
    for (let s = from + 2, i = 1; s < to - 0.5; s += 2, i++) { if (i % 6 === 0) continue; const p = at(s), v = shut(p, e * (hw - 0.02), -1.51); put(p.x, p.z, box(0.16, 1.96, 0.022, '#556d84', T(v.x, v.y, v.z, Math.atan2(p.tx, p.tz)))); }
  }

  // 보도: 찻길보다 한 턱 높은 붉은 바닥
  const RED = '#76403a', KERB = '#a49e90';
  for (const [side, from] of [[-1, LAND], [1, JOIN]] as const) lay(from, L, 2.5, () => { const q: [number, number][] = [[WALK - 0.2, 0], [WALK - 0.2, LIFT + 0.05], [WALK, LIFT + 0.05], [WALK, LIFT], [HALF - 0.32, LIFT], [HALF - 0.32, LIFT + 0.07], [HALF, LIFT + 0.07], [HALF, 0]]; return side > 0 ? q : q.map(([u, y]) => [-u, y] as [number, number]).reverse(); }, side > 0 ? [KERB, KERB, KERB, RED, KERB, KERB, KERB] : [KERB, KERB, KERB, RED, KERB, KERB, KERB], false);
  // 차선: 가운데 쪽 노란 줄, 길 끝의 흰 줄, 두 차로 사이의 끊긴 흰 줄
  const flat = (u: number, w: number): [number, number][] => [[u - w / 2, 0.012], [u + w / 2, 0.012]];
  for (const e of [-1, 1]) { lay(0, L, 12, () => flat(e * 0.95, 0.13), ['#c79a2e'], false); lay(0, L, 12, () => flat(e * 8.2, 0.13), ['#d9d7cf'], false); for (let s = 2; s < L - 6; s += 13) { const p = at(s + 2.5); put(p.x, p.z, loft(s, s + 5, 5, () => flat(e * 4.6, 0.13), ['#dedcd4'], false)); } }
  // 가운데 분리대: 노랑과 검정이 번갈아 나오는 낮은 턱(178-왼쪽 참고 자료에서 한 칸이 약 1.7m)
  for (let s = LAND - 60, i = 0; s < L - 1.7; s += 1.7, i++) { const p = at(s + 0.85), c = i % 2 ? '#d9a514' : '#2d2f31'; put(p.x, p.z, loft(s, s + 1.7, 1.7, () => [[-0.55, 0], [-0.36, 0.27], [0.36, 0.27], [0.55, 0]], [c, c, c], false)); }
  // 가드레일: 물결 모양 강판 두 줄과 보도 쪽의 연두색 손잡이
  const rail = (side: number, from: number) => {
    const zig: [number, number][] = ([[0, 0.36], [0.07, 0.42], [0.07, 0.48], [0, 0.55], [0.07, 0.62], [0.07, 0.68], [0, 0.74]] as [number, number][]).map(([u, y]) => [side * (WALK - 0.16 - u), y]);
    lay(from, L, 10, () => zig, ['#7f8584', '#969b99', '#6f7574', '#6f7574', '#969b99', '#7f8584'], false);
    const c = side * (WALK + 0.02); lay(from, L, 10, () => [0, 1, 2, 3, 4, 5].map((k) => [c + 0.055 * Math.cos((k * Math.PI) / 3), 0.98 + 0.055 * Math.sin((k * Math.PI) / 3)] as [number, number]), ['#a3bd84']);
    for (let s = from + 1; s < L; s += 2) { const p = at(s), v = shut(p, side * (WALK - 0.05), 0.56); put(p.x, p.z, cyl(0.065, 0.065, 0.84, 8, '#8f9698', T(v.x, v.y, v.z))); }
  };
  rail(1, JOIN - 2); rail(-1, LAND);
  // 노선이 올라서기 전: 상판 오른쪽 끝의 콘크리트 턱
  lay(LAND, JOIN, 6, () => [[WALK - 0.42, 0], [WALK - 0.42, 0.75], [WALK - 0.16, 0.75], [WALK - 0.16, 0]], [SLAB], false);

  // 흰 세로살 난간: 어른 키를 조금 넘고 위쪽 삼분의 일이 안쪽으로 휜다. 노선에서 먼 곳은 살을 그림으로 그린다
  const top = LIFT + 2.28, bend = LIFT + 1.62, foot = LIFT + 0.12, WHITE = '#e6eaec', near: [number, number] = [JOIN, 560];
  const bar = (p: P3, side: number, w: number, d: number) => { const o = side * (HALF - 0.16), i = side * (HALF - 0.5), out: THREE.BufferGeometry[] = [], P = [[o, foot], [o, bend], [i, top]]; for (let k = 0; k < 2; k++) { const f = [-1, 1].flatMap((e) => [[-1, e], [1, e]]), ends = [P[k], P[k + 1]].map(([u, y]) => f.map(([al, ac]) => { const v = shut(p, u + ac * d * 0.5, y); return V3(v.x + p.tx * al * w * 0.5, v.y, v.z + p.tz * al * w * 0.5); })), pos: number[] = []; for (const [m, n] of [[0, 1], [1, 3], [3, 2], [2, 0]]) for (const v of [ends[0][m], ends[0][n], ends[1][m], ends[0][n], ends[1][n], ends[1][m]]) pos.push(v.x, v.y, v.z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const c = new THREE.Color(WHITE), a = new Float32Array(pos.length); for (let q = 0; q < a.length; q += 3) a.set([c.r, c.g, c.b], q); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); out.push(g); } return out; };
  const net: THREE.BufferGeometry[] = [];
  // 난간이 시작되는 자리의 끝기둥: 콘크리트 받침 위의 굵은 네모 기둥. 난간의 꺾인 위쪽까지 덮는다(생김새는 어림)
  for (const [side, from] of [[-1, LAND], [1, JOIN]] as const) { const p = at(from - 0.1), v = shut(p, side * (HALF - 0.3), 0), ry = Math.atan2(p.tx, p.tz); put(p.x, p.z, box(0.6, 0.3, 0.4, KERB, T(v.x, v.y + LIFT + 0.12, v.z, ry)), box(0.42, 2.12, 0.2, WHITE, T(v.x, v.y + LIFT + 1.26, v.z, ry)), box(0.5, 0.06, 0.28, '#c9ced0', T(v.x, v.y + LIFT + 2.34, v.z, ry))); }
  // 노선의 다리와 상판이 만나는 자리의 쇠 이음판. 보도 바닥이 이미 노선보다 2.6cm 높으니 판은 바닥에 묻고 비탈을 따라 눕힌다
  { const p = at(JOIN + 0.05), e = at(JOIN), f = at(JOIN + 2.5), v = shut({ ...p, y: lerp(e.y, f.y, 0.02) }, (WALK + HALF) / 2 - 0.1, LIFT - 0.013); put(p.x, p.z, box(HALF - WALK - 0.4, 0.03, 0.34, '#6d7172', T(v.x, v.y, v.z, Math.atan2(p.tx, p.tz), -Math.atan2(f.y - e.y, 2.5)))); }
  for (const [side, from] of [[-1, LAND], [1, JOIN]] as const) {
    const o = side * (HALF - 0.16), i = side * (HALF - 0.5);
    for (const [u, y, h] of [[o, foot, 0.07], [i, top, 0.09]]) lay(from, L, 10, () => [[u - 0.04, y + h / 2], [u + 0.04, y + h / 2], [u + 0.04, y - h / 2], [u - 0.04, y - h / 2]], [WHITE]);
    for (let s = from; s < L; s += 2.4) { const p = at(s); put(p.x, p.z, ...bar(p, side, 0.15, 0.13)); if (side > 0 && s >= near[0] - 1 && s < near[1]) for (let k = 1; k < 14; k++) { const e = at(s + (2.4 * k) / 14); put(e.x, e.z, ...bar(e, side, 0.045, 0.05)); } }
    for (let s = side > 0 ? from + 2.4 * Math.ceil((near[1] - from) / 2.4) : from; s < L - 1; s += 60) { const n = Math.min(L, s + 60), l: P3[] = []; for (let q = s; q < n + 0.01; q += 10) l.push(at(Math.min(q, n))); net.push(sweep(l, [[o, foot], [o, bend], [i, top]], 2.4)); }
  }
  const map = canvasTexture(8, 512, (g) => { g.clearRect(0, 0, 8, 512); g.fillStyle = WHITE; for (let k = 0; k < 14; k++) g.fillRect(0, (k * 512) / 14, 8, 11); }, true);
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }); for (const g of net) { const o = new THREE.Mesh(g, m); o.frustumCulled = true; group.add(o); }

  // 뭍 쪽 상판의 가는 관 난간(177번 자료). 진입로가 갈라지는 곳에서는 넓어진 끝을 따라간다
  for (const side of [-1, 1] as const) for (const [h, w] of [[0.55, 0.05], [0.85, 0.05], [1.15, 0.08]]) lay(0, LAND, 6, (s) => { const u = side * (edge(side, s) - 0.2); return [[u - w / 2, h + w / 2], [u + w / 2, h + w / 2], [u + w / 2, h - w / 2], [u - w / 2, h - w / 2]]; }, ['#b4b9ba']);
  for (const side of [-1, 1] as const) { lay(0, LAND, 6, (s) => { const u = edge(side, s), q: [number, number][] = [[u - 0.36, 0], [u - 0.36, 0.3], [u, 0.3], [u, 0]]; return side > 0 ? q : q.map(([x, y]) => [-x, y] as [number, number]).reverse(); }, [SLAB], false); for (let s = 1; s < LAND; s += 2.5) { const p = at(s); beam('#b4b9ba').add(shut(p, side * (edge(side, s) - 0.2), 0.3), shut(p, side * (edge(side, s) - 0.2), 1.17), 0.06); } }

  // 가로등: 가운데 분리대에 서서 양쪽으로 팔을 뻗는다
  for (let s = 14; s < L; s += 35) { const p = at(s), g = beam('#b9bfc1'); g.add(shut(p, 0, 0.2), shut(p, 0, 9), 0.17); for (const e of [-1, 1]) { g.add(shut(p, 0, 8.95), shut(p, e * 2.1, 9.2), 0.1); g.add(shut(p, e * 1.6, 9.16), shut(p, e * 2.5, 9.24), 0.26, 0.1); } }

  // 교각: 물가의 첫 교각과 뭍 쪽은 네모 기둥 둘을 가로보로 이었고, 그 앞(264)과 강 가운데는 넓은 기둥 하나다. 거더가 바뀌는 곳부터는 머리가 벌어진다
  for (const s of PIERS) {
    const p = at(s), ry = Math.atan2(p.tx, p.tz), under = p.y - deep(s), c = '#5d5a53', two = s < 264 || s === 304, wide = two ? [-6.6, 6.6] : [0], w = two ? 3 : s === 264 ? 8 : 6, r = two ? 1.7 : w / 2 + 0.2;
    const legs = wide.map((u) => { for (const d of [0, 3, -3, 6, -6, 9, -9]) { const q = at(clamp(s + d, 1, L - 1)), v = shut(q, u, 0); if (s === 264 || open(v.x, v.z, r)) return v; } return null; }).filter((v): v is THREE.Vector3 => !!v);
    if (!legs.length) continue;
    const wet = s > 290 || field.shore(p.x, p.z) < -3;
    for (const v of legs) {
      const g = wet ? field.water - 3 : field.height(v.x, v.z) - 1.5, y = field.water; put(p.x, p.z, box(w, under - g, 2.7, c, T(v.x, (under + g) / 2, v.z, ry)));
      if (wet) put(p.x, p.z, cyl(1, 1, 0.8, 24, '#6b665d', T(v.x, y - 0.1, v.z, ry, 0, 0, w / 2 + 1.6, 1, 3)), box(w + 0.03, 2.4, 2.73, '#4f4c45', T(v.x, y + 1.4, v.z, ry)));
      if (s >= BLUE) { const q = new THREE.CylinderGeometry(7.4 / Math.SQRT2 * 1.42, 3 * 1.42 / Math.SQRT2 * 1.42, 2.2, 4, 1).rotateY(Math.PI / 4), e = q.attributes.position; for (let k = 0; k < e.count; k++) { const h = e.getY(k) > 0; e.setX(k, Math.sign(e.getX(k)) * (Math.abs(e.getX(k)) < 0.01 ? 0 : h ? 8 : 3)); e.setZ(k, Math.sign(e.getZ(k)) * (Math.abs(e.getZ(k)) < 0.01 ? 0 : 1.42)); } q.computeVertexNormals(); put(p.x, p.z, tint(q, c, T(v.x, under - 1.1, v.z, ry))); }
    }
    if (legs.length > 1) put(p.x, p.z, box(16.2, 1.3, 2.72, c, T((legs[0].x + legs[1].x) / 2, under - 0.62, (legs[0].z + legs[1].z) / 2, ry)));
  }
  return rest;
}
