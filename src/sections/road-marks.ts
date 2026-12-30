import type { SectionDef } from './types';

/** 길바닥에 칠한 줄과 그림. 점은 가운데 점(mid)에서 잰 [동, 북] m, 줄은 [색, 폭, 토막 길이(0 이면 이어진 줄), 점들] */
type P2 = [number, number];
type WorkDef = NonNullable<SectionDef['works']>[number];
export type Line = [string, number, number, P2[]];
export const WHITE = '#d6d8d3', PINK = '#d3a3b4', BLUE = '#4a93c8', YELLOW = '#c9a24a';
/** 화살촉: 너비 w 에서 줄어드는 짧은 토막. d 는 가리키는 쪽 */
export const tip = (c: string, [e, n]: P2, [x, y]: P2, w: number, l: number): Line[] => Array.from({ length: 6 }, (_, i) => [c, w * (1 - (i + 0.5) / 6), 0, [[e + (x * l * i) / 6, n + (y * l * i) / 6], [e + (x * l * (i + 1)) / 6, n + (y * l * (i + 1)) / 6]]]);
/** d 쪽으로 가는 사람이 바로 읽는 자전거 그림(길이 약 1.4m) */
export const bike = ([e, n]: P2, [x, y]: P2): Line[] => {
  const at = ([a, b]: P2): P2 => [e + x * a + y * b, n + y * a - x * b], ring = (b: number): P2[] => Array.from({ length: 13 }, (_, i) => [-0.5 + Math.cos((i * Math.PI) / 6) * 0.36, b + Math.sin((i * Math.PI) / 6) * 0.2]);
  return ([ring(-0.27), ring(0.27), [[-0.5, -0.27], [0.1, -0.12], [0.1, 0.17], [-0.5, 0], [-0.5, -0.27]], [[-0.5, 0], [0.3, -0.17]], [[-0.5, 0.27], [0.4, 0.12], [0.45, 0.27]]] as P2[][]).map((l) => [WHITE, 0.07, 0, l.map(at)]);
};
export const drawn = (from: number, to: number, mid: P2, lines: Line[]): WorkDef => ({ type: 'east', look: 'marks', from, to, lat: 0, mid, lines: lines.map(([c, w, k, l]) => [c, w, k, l.map(([e, n]): P2 => [e, -n])]) });
