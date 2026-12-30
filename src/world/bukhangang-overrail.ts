import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';
import type { SpotKit } from './bukhangang-spots';
import { weathered } from './weather';

/** 19.55km 왼쪽 약 100m: 철길 골을 비스듬히 넘는 네 차로 찻길(원대교). 두 방향 상판이 맞붙어 한 장으로 보인다.
 *  줄, 폭, 콘크리트 상판이 드러난 범위는 2026년 12월에 본 참고 자료에서 쟀고, 상판 두께와 난간벽·옹벽의 높이는 어림이다 */
const AT = 19550;
/** 두 방향 찻길의 가운데(x, z). 앞의 것이 남쪽 */
const SOUTH: [number, number][] = [[6707.7, -18019.1], [6752.8, -18046.5], [6775.5, -18060.8], [6807.7, -18083.8]], NORTH: [number, number][] = [[6702.7, -18025], [6738.2, -18048.5], [6755.8, -18058.8], [6777.6, -18072.5], [6789.5, -18079.7], [6811.5, -18099.3]];
/** 깎인 골 양쪽의 온전한 찻길까지 덮는 범위와, 콘크리트 상판이 드러난 범위(x). 상판의 양 끝은 남북으로 곧게 잘려 있다 */
const FROM = 6731, TO = 6800, OPEN = [6752.5, 6776.5] as const, HALF = 4.4, EDGE = 9.1, THICK = 1.2;

const on = (l: [number, number][], x: number) => { const i = clamp(l.findIndex((p) => p[0] >= x), 1, l.length - 1), [a, b] = [l[i - 1], l[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
/** 상판과 그 가장자리 1.5m: 나무와 덤불을 두지 않는다 */
export const onOverRail = (x: number, z: number) => x > FROM - 2 && x < TO + 2 && Math.abs(z - (on(SOUTH, x) + on(NORTH, x)) / 2) < (EDGE + 1.5) * 1.2;

export function buildOverRail({ has, mesh }: Pick<SpotKit, 'has' | 'mesh'>, ground: (x: number, z: number) => number, paved: { m: THREE.Material; dress: (g: THREE.BufferGeometry) => THREE.BufferGeometry } | null) {
  if (!has(AT)) return;
  const ends = [SOUTH, NORTH].map((l) => [FROM, TO].map((x) => ground(x, on(l, x)) + 0.1));
  /** 땅이 상판 위로 비치지 않게 양 끝 5m 안에서 25cm 들어 올린다. x 와 가운데에서의 옆 거리 v(남쪽 +, 찻길에 직각으로 잰 m)로 적은 자리 */
  const P = (x: number, v: number, dy = 0): [number, number, number] => { const a = on(SOUTH, x), b = on(NORTH, x), t = (x - FROM) / (TO - FROM), k = clamp(v / HALF, -1, 1) / 2 + 0.5; return [x, lerp(lerp(ends[1][0], ends[1][1], t), lerp(ends[0][0], ends[0][1], t), k) + 0.25 * smoothstep(0, 5, Math.min(x - FROM, TO - x)) + dy, (a + b) / 2 + ((v / HALF) * (a - b)) / 2]; };
  const pos: Record<'tar' | 'stone' | 'white' | 'yellow', number[]> = { tar: [], stone: [], white: [], yellow: [] };
  type Q = [number, number, number]; const quad = (o: number[], a: Q, b: Q, c: Q, d: Q) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
  /** 단면 꼭짓점 둘(옆 거리, 상판에서의 높이)을 x0~x1 로 민 띠 */
  const strip = (o: number[], x0: number, x1: number, a: [number, number], b: [number, number]) => { const n = Math.max(1, Math.round((x1 - x0) / 3)); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / n), y = lerp(x0, x1, (i + 1) / n); quad(o, P(x, ...a), P(y, ...a), P(y, ...b), P(x, ...b)); } };
  const [p, q] = OPEN, deck = (o: number[], x0: number, x1: number) => { for (const [a, b] of [[-EDGE, -HALF], [-HALF, HALF], [HALF, EDGE]]) strip(o, x0, x1, [b, 0], [a, 0]); };
  deck(pos.tar, FROM, p); deck(pos.stone, p, q); deck(pos.tar, q, TO); strip(pos.stone, p, q, [-EDGE, -THICK], [EDGE, -THICK]);
  for (const e of [-1, 1]) {
    // 난간벽
    const [a, b] = e > 0 ? [EDGE - 0.3, EDGE] : [-EDGE + 0.3, -EDGE], wall = (u: [number, number], v: [number, number]) => (e > 0 ? strip(pos.stone, FROM, TO, v, u) : strip(pos.stone, FROM, TO, u, v)); wall([a, 0], [a, 0.9]); wall([a, 0.9], [b, 0.9]); wall([b, 0.9], [b, -THICK]);
    for (const x of [FROM, TO]) { const s = [P(x, a), P(x, b), P(x, b, 0.9), P(x, a, 0.9)] as const; quad(pos.stone, ...(e * (x === FROM ? -1 : 1) > 0 ? ([s[0], s[3], s[2], s[1]] as const) : s)); }
    // 상판이 끝난 뒤로 골의 비탈을 막은 옹벽
    for (const [x0, x1] of [[FROM, p], [q, TO]]) for (let x = x0; x < x1 - 0.01; x += (x1 - x0) / 8) { const y = x + (x1 - x0) / 8, foot = (u: number): Q => { const s = P(u, e * EDGE); return [s[0], Math.min(s[1] - THICK, ground(s[0], s[2]) - 1), s[2]]; }, s = [foot(x), foot(y), P(y, e * EDGE, -THICK), P(x, e * EDGE, -THICK)] as const; quad(pos.stone, ...(e > 0 ? s : ([s[1], s[0], s[3], s[2]] as const))); }
    strip(pos.white, FROM, TO, [e * 8.35 + 0.07, 0.03], [e * 8.35 - 0.07, 0.03]); strip(pos.yellow, FROM, TO, [e * 0.2 + 0.07, 0.03], [e * 0.2 - 0.07, 0.03]);
    for (let x = FROM + 2; x < TO - 4; x += 7) strip(pos.white, x, x + 3.2, [e * 4.5 + 0.07, 0.03], [e * 4.5 - 0.07, 0.03]);
  }
  // 상판 밑의 두 앞벽
  for (const [x, e] of [[p, 1], [q, -1]] as const) for (let v = -EDGE; v < EDGE - 0.01; v += EDGE / 3) { const w = v + EDGE / 3, foot = (u: number): Q => { const s = P(x, u); return [s[0], ground(s[0], s[2]) - 1, s[2]]; }, s = [foot(w), foot(v), P(x, v, -0.2), P(x, w, -0.2)] as const; quad(pos.stone, ...(e > 0 ? s : ([s[1], s[0], s[3], s[2]] as const))); }
  const geo = (o: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: (o.length / 3) * 2 }, (_, i) => o[Math.floor(i / 2) * 3 + (i % 2) * 2] / 4), 2)); g.computeVertexNormals(); return g; };
  const flat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const tar = geo(pos.tar); mesh(paved ? paved.dress(tar) : tar, paved?.m ?? weathered(flat('#5d5f60'))); mesh(geo(pos.stone), weathered(flat('#96938a'), 0.6), true); /* 상판의 아스팔트는 앞으로 당겨 그리는 재질이라 줄은 그보다 더 당긴다. 그냥 두면 아스팔트 토막에서 줄이 묻힌다 */ const over = (color: string) => Object.assign(flat(color), { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); mesh(geo(pos.white), over('#dcdcd6')); mesh(geo(pos.yellow), over('#c99a34'));
}
