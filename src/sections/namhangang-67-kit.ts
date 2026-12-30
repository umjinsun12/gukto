import type { EastDef } from '../world/namhangang-east';
import type { WorkDef } from '../world/namhangang-works';
import line from './namhangang-67-line.json';
import type { PathDef, PaveKind, WaysideDef } from './types';

/** 남한강 50~67.9km 의 정의를 적는 짧은 말. 거리는 지점 표(참고 자료)의 거리, 옆 거리는 받은 노선에서 잰 값(L)이다.
 *  66.5km 뒤는 노선을 새로 그렸으므로(scripts/routes/gangcheon_turn.py) 지금 거리에서 882.79 를 뺀 거리와 새 노선에서 잰 옆 거리를 적는다 */
const M = line.center as [number, number][];
/** 참고 자료에서 잰 옆 거리는 받은 노선에서 잰 값이다. 노선을 길 가운데로 옮긴 만큼(line.nudge) 되돌린다 */
export const mid = (s: number) => { if (s <= M[0][0] || s >= M[M.length - 1][0]) return 0; const i = M.findIndex((q) => q[0] >= s), [a, u] = M[i - 1], [b, v] = M[i]; return u + ((v - u) * (s - a)) / (b - a); };
export const L = (s: number, l: number) => +(l - mid(s)).toFixed(2);

export const road = (from: number, to: number, l: number, r: number, tone: PathDef['tone'], seen?: number[], more: Partial<PathDef> = {}): PathDef => ({ from, to, look: 'lone', tone, l, r, lane: l + 0.2, laneR: r - 0.2, seen, ...more });
/** 붉은 길: 가운데 노란 줄. wide 는 오른쪽에 흰 줄과 보행로가 더 있는 곳(191·194~197번) */
export const red = (from: number, to: number, w: number, seen?: number[], more: Partial<PathDef> = {}) => road(from, to, -w / 2, w / 2, 'brick', seen, { lane: -w / 2, laneR: w / 2 + 1, ...more });
export const wide = (from: number, to: number, l: number, r: number, white: number, seen?: number[], more: Partial<PathDef> = {}) => road(from, to, l, r, 'brick', seen, { lane: l, laneR: white, ...more });
/** 콘크리트 길: 가운데 노란 줄, 양쪽 하늘색 줄 */
export const pale = (from: number, to: number, seen?: number[]) => road(from, to, -2.1, 2.1, 'sky', seen, { lane: -1.82, laneR: 1.82 });
export const seen = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const E = (look: EastDef['look'], from: number, to: number, lat: number, more: Partial<EastDef> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
export const one = (look: EastDef['look'], s: number, lat: number, more: Partial<EastDef> = {}) => E(look, s, s, L(s, lat), more);
export const stripe = (from: number, to: number, lat: number, w: number, color: string, round?: boolean): WorkDef => ({ type: 'stripe', from, to, lat, w, color, round });
export const P = (mat: PaveKind, w: number, ...pts: [number, number][]): WaysideDef => ({ kind: 'path', mat, w, pts: pts.map(([s, l]) => [s, L(s, l)]) });
export const plot = (from: number, to: number, a: number, b: number, mat: PaveKind): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat });

/** 새로 심은 줄기 가는 어린나무. h 는 키(m) */
export const young = (s: number, lat: number, h: number, stake = true): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.5, lat: L(s, lat), gap: 1, size: h, species: 'sapling-cherry', stake: stake && 'thin' });

/** 같은 간격으로 */
export const every = (from: number, to: number, gap: number) => Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, i) => from + i * gap);
/** 한 구간(북쪽, 강천보 쪽)의 정의 */
export interface Stretch { paths: PathDef[]; cut: Record<number, string>; wayside: WaysideDef[]; works: WorkDef[] }
