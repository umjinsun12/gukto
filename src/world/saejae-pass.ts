import { BufferAttribute, BufferGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three';
import type * as THREE from 'three';
import { box, cyl, merge, T } from './geo';

/** 새재 30~55km 에만 있는 길가 시설 한 칸의 모형. saejae-side.ts 가 다른 난간과 같은 방식으로 심는다.
 *  칸의 x 는 길 바깥쪽, z 는 길이 방향이다. 치수는 참고 자료를 보고 어림했다 */
export type PassBay = 'hoop' | 'onebar' | 'arbor' | 'planters' | 'crank' | 'xrail' | 'drape' | 'edging' | 'stop' | 'sheet' | 'slat' | 'picket';
export const PASS_LEN: Record<PassBay, number> = { hoop: 4.2, onebar: 4, arbor: 2, planters: 2, crank: 2, xrail: 2, drape: 6, edging: 2, stop: 4, sheet: 4, slat: 4, picket: 2 };
/** 다리 위에도 서는 것 */
export const PASS_OVER: readonly string[] = ['planters', 'crank'];

type G3 = THREE.BufferGeometry;
const flat = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => box(w, h, d, c, T(x, y, z));
const rod = (x: number, y: number, z0: number, z1: number, r: number, c: string, seg = 6) => cyl(r, r, z1 - z0, seg, c, T(x, y, (z0 + z1) / 2, 0, Math.PI / 2));
const post = (x: number, z: number, y0: number, y1: number, r: number, c: string, seg = 8) => cyl(r, r, y1 - y0, seg, c, T(x, (y0 + y1) / 2, z));

/** 둥글게 다듬은 나무(91번): 높이 1, 폭 0.92, 밑이 넓은 달걀꼴. 잔잎은 면마다 다른 밝기로 나타낸다 */
export function topiary(far = false): THREE.BufferGeometry {
  const g = new IcosahedronGeometry(1, far ? 3 : 20), a = g.attributes.position, c = new Float32Array(a.count * 3), n = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), q = (v: number) => Math.round(v * 90), k = 0.965 + n(q(x), q(y), q(z)) * 0.06, w = 0.46 * (1 - 0.16 * y) * k; a.setXYZ(i, x * w, 0.48 + y * 0.52 * k, z * w); }
  for (let i = 0; i < a.count; i += 3) { const y = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3, t = (0.55 + 0.6 * n(i, 3, 7)) * (0.55 + 0.45 * Math.min(1, y * 2.2)); for (let j = 0; j < 3; j++) c.set([0.075 * t, 0.115 * t, 0.02 * t], (i + j) * 3); }
  g.setAttribute('color', new BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

/** 측백과 어린 침엽수: 키 1m 짜리 촘촘한 원뿔. 겉에 비늘잎 뭉치를 세워 붙인다. far 는 먼 것 */
export function thuja(far = false): THREE.BufferGeometry {
  const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); }, wide = (y: number) => 0.235 * Math.pow(Math.max(0, 1 - y), 0.72) * Math.min(1, 0.55 + y * 4), n = far ? 34 : 190, pos: number[] = [], col: number[] = [], nor: number[] = [];
  const body: G3[] = [cyl(0.012, 0.21, 0.9, far ? 6 : 9, '#17270f', T(0, 0.49, 0)), cyl(0.02, 0.025, 0.1, 5, '#4a3a2a', T(0, 0.03, 0))];
  for (let i = 0; i < n; i++) {
    const y = 0.04 + 0.92 * Math.pow((i + 0.5) / n, 1.25), a = i * 2.39996 + rnd(i) * 0.7, r = wide(y) * (0.86 + rnd(i + 7) * 0.28), h = (far ? 0.2 : 0.1) * (0.8 + rnd(i + 3) * 0.6), w = (far ? 0.11 : 0.05) * (0.8 + rnd(i + 5) * 0.5), c = Math.cos(a), s = Math.sin(a), v = 0.7 + rnd(i + 11) * 0.65;
    pos.push(c * r - s * w, y, s * r + c * w, c * r + s * w, y, s * r - c * w, c * r * 0.93, y + h, s * r * 0.93);
    for (let k = 0; k < 3; k++) { nor.push(c * 0.85, 0.52, s * 0.85); const g = v * (k === 2 ? 1.35 : 0.8); col.push(0.03 * g, 0.075 * g, 0.018 * g); }
  }
  const whole = merge(body), b = whole.index ? whole.toNonIndexed() : whole, p = b.attributes.position, m = b.attributes.normal, q = b.attributes.color, out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute([...Array.from(p.array), ...pos], 3)); out.setAttribute('normal', new Float32BufferAttribute([...Array.from(m.array), ...nor], 3)); out.setAttribute('color', new Float32BufferAttribute([...Array.from(q.array), ...col], 3));
  return out;
}

export function passSolids(): Record<PassBay, [G3, G3]> {
  // 124번: 띄엄띄엄 선 짙은 갈색 말굽 난간. 위 모서리가 둥글고 가운데 가로대가 하나 있다
  const B = '#3b3029', H = 0.86, W = 2.5, r = 0.2, bend = (z: number, s: number): G3[] => Array.from({ length: 4 }, (_, i) => { const a = (Math.PI / 8) * (i + 0.5); return box(0.075, 0.09, 0.075, B, T(0, H - r + Math.sin(a) * r, z + s * (r - Math.cos(a) * r), 0, -s * (Math.PI / 2 - a) + Math.PI / 2)); });
  const hoop = [post(0, 0.3, -0.3, H - r, 0.037, B), post(0, 0.3 + W, -0.3, H - r, 0.037, B), ...bend(0.3, 1), ...bend(0.3 + W, -1), rod(0, H, 0.3 + r, 0.3 + W - r, 0.037, B, 8), rod(0, 0.42, 0.3, 0.3 + W, 0.026, B)];
  // 158번: 흰 기둥에 굵은 흰 가로대 하나
  const onebar = [post(0, 0.1, -0.3, 0.74, 0.05, '#c9ccc8'), rod(-0.06, 0.66, 0, 4, 0.055, '#d3d5d1', 8)];
  // 177번: 덩굴을 올리는 은색 파이프 반원 터널. 폭 2.4m, 높이 2.5m
  const S = '#a7adae', R = 1.2, arch: G3[] = [post(-R, 0, -0.2, 1.3, 0.028, S), post(R, 0, -0.2, 1.3, 0.028, S)], N = 10;
  for (let i = 0; i < N; i++) { const a = (Math.PI * (i + 0.5)) / N; arch.push(box(0.05, (Math.PI * R) / N + 0.02, 0.05, S, T(Math.cos(a) * R, 1.3 + Math.sin(a) * R, 0, 0, 0, a))); }
  const long = [0, 0.18, 0.36, 0.5, 0.64, 0.82, 1].map((k) => { const a = Math.PI * k; return rod(Math.cos(a) * R, 1.3 + Math.sin(a) * R, 0, 2, 0.011, S, 4); }), side = [-R, R].flatMap((x) => [0.3, 0.7, 1.05].map((y) => rod(x, y, 0, 2, 0.009, S, 4))), mid = [0.5, 1, 1.5].flatMap((z) => [-R, R].map((x) => flat(0.012, 1.25, 0.012, x, 0.65, z, S)));
  // 178번 새재교 들머리: 은회색 세로살 난간 위에 반원 화분이 줄짓는다
  const G = '#a9adab', planters: G3[] = [flat(0.09, 0.08, 2, 0, 0.94, 1, G), flat(0.07, 0.06, 2, 0, 0.14, 1, G), flat(0.12, 1.1, 0.12, 0, 0.5, 0, G)];
  for (let z = 0.12; z < 2; z += 0.13) planters.push(flat(0.022, 0.8, 0.04, 0, 0.54, z, G));
  for (const z of [0.55, 1.5]) planters.push(cyl(0.3, 0.14, 0.32, 12, '#bcbfbd', T(0, 1.06, z)), cyl(0.2, 0.29, 0.2, 9, '#3f7426', T(0, 1.3, z)));
  // 186·188번: 노랑·검정 기둥 사이에 검은 줄 셋이 지나는 중앙 분리 난간
  const K = '#24262a', Y = '#d3a017', crank = [post(0, 0, 0, 0.92, 0.075, K, 10), ...[0.3, 0.5, 0.7].map((y) => post(0, 0, y, y + 0.07, 0.078, Y, 10)), cyl(0.12, 0.14, 0.05, 10, K, T(0, 0.025, 0)), ...[0.36, 0.58, 0.8].map((y) => rod(0, y, 0, 2, 0.022, K, 5))];
  // 153번 전망 자리: 나무 기둥 사이의 X 자 난간
  const D = '#5b3c22', L = Math.hypot(1.9, 0.72), ang = Math.atan2(0.72, 1.9), xrail = [flat(0.11, 1.25, 0.11, 0, 0.5, 0, D), flat(0.12, 0.05, 2, 0, 1.06, 1, D), flat(0.05, 0.09, 2, 0, 0.94, 1, D), flat(0.05, 0.09, 2, 0, 0.16, 1, D), box(0.04, 0.09, L, D, T(0.01, 0.55, 1, 0, ang)), box(0.04, 0.09, L, D, T(-0.03, 0.55, 1, 0, -ang))];
  // 152~154번 절개지에 걸친 그물의 쇠줄. 그물 면은 saejae-side.ts 가 덧그린다
  const lean = 0.36, ropes = [0.2, 3.1].map((z) => box(0.03, 9.6, 0.03, '#565c58', T(0.36 * 4.6, 4.6, z, 0, 0, -lean * 0.96))), rows = [1.6, 4.4, 7.2].map((y) => flat(0.03, 0.03, 6, lean * y, y, 3, '#565c58'));
  // 보도 연석: 길 쪽 면이 바랜 콘크리트
  const edging = [flat(0.18, 0.34, 1.97, 0, 0.0, 1, '#8f8c84')];
  // 118·124번 버스 정류장: 은색 틀에 짙은 유리, 앞으로 살짝 든 얇은 지붕, 긴 의자. 폭 4m, 깊이 1.5m
  const P = '#b4b9ba', V = '#54645f', stop = [...[0.06, 3.94].flatMap((z) => [0.05, 1.5].map((x) => flat(0.07, 2.2, 0.07, x, 1.1, z, P))), ...[1.35, 2.65].map((z) => flat(0.05, 2.1, 0.05, 1.5, 1.05, z, P)), flat(0.02, 1.7, 3.8, 1.5, 1.15, 2, V), ...[0.06, 3.94].map((z) => flat(1.35, 1.7, 0.02, 0.78, 1.15, z, V)), ...[0.3, 2.03].map((y) => flat(0.05, 0.05, 3.9, 1.5, y, 2, P)), flat(0.06, 0.28, 3.9, 0.05, 2.12, 2, '#7d5348'), box(1.95, 0.07, 4.4, '#c3c7c7', T(0.7, 2.36, 2, 0, 0, -0.07)), flat(0.38, 0.05, 3, 1.2, 0.45, 2, '#8a6a48'), ...[0.8, 3.2].map((z) => flat(0.3, 0.43, 0.05, 1.2, 0.21, z, P))];
  // 4번: 흰 골철판 가림막. 높이 1 로 만들고 심을 때 늘린다. 넓은 판과 좁은 겹골이 0.5m 마다 되풀이된다
  const pan = Array.from({ length: 8 }, (_, k) => [flat(0.05, 1, 0.37, 0.04, 0.5, 0.2 + k * 0.5, '#d3d8da'), flat(0.05, 1, 0.04, 0.05, 0.5, 0.45 + k * 0.5, '#c3c9cc')]).flat(), sheet = [flat(0.02, 1, 4, 0.08, 0.5, 2, '#7f878b'), ...pan];
  // 골이 가로로 난 가림막: 밝은 골 아홉과 사이의 그늘, 칸마다 뒤의 기둥
  const slat = [flat(0.02, 1, 4, 0.08, 0.5, 2, '#767d81'), flat(0.06, 1.04, 0.06, 0.12, 0.52, 0.03, '#8b9295'), ...Array.from({ length: 9 }, (_, k) => flat(0.05, 0.082, 3.99, 0.04, 0.056 + k * 0.111, 2, k % 2 ? '#cdd3d5' : '#d6dbdd'))];
  // 159번: 갈색 기둥 사이에 살대를 세운 난간. 높이 1m, 살 사이 0.2m
  const K9 = '#55503f', picket = [flat(0.13, 1.1, 0.13, 0, 0.5, 0, K9), flat(0.1, 0.09, 1.9, 0, 0.94, 1, K9), flat(0.08, 0.08, 1.9, 0, 0.16, 1, K9), ...Array.from({ length: 9 }, (_, k) => flat(0.05, 0.72, 0.05, 0, 0.54, 0.2 + k * 0.2, K9))];
  const twice = (g: G3[], far?: G3[]): [G3, G3] => [merge(g), merge(far ?? g)];
  return {
    hoop: twice(hoop, [flat(0.07, H, 0.07, 0, H / 2, 0.3, B), flat(0.07, H, 0.07, 0, H / 2, 0.3 + W, B), flat(0.07, 0.07, W, 0, H, 0.3 + W / 2, B)]), onebar: twice(onebar), arbor: twice([...arch, ...long, ...side, ...mid], [...arch, ...long.slice(1, 6)]),
    planters: twice(planters, planters.slice(0, 3)), crank: twice(crank, [post(0, 0, 0, 0.92, 0.075, K, 5), flat(0.15, 0.2, 0.15, 0, 0.55, 0, Y), ...[0.4, 0.78].map((y) => flat(0.03, 0.05, 2, 0, y, 1, K))]), xrail: twice(xrail), drape: twice([...ropes, ...rows]), edging: twice(edging), stop: twice(stop), sheet: twice(sheet), slat: twice(slat), picket: twice(picket),
  };
}
