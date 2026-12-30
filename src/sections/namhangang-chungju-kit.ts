import type { EastDef } from '../world/namhangang-east';
import type { WorkDef } from '../world/namhangang-works';
import type { FenceDef, PathDef, PaveKind, ReliefDef, SectionDef, WaysideDef } from './types';

/** 남한강 68.75km 부터 충주 탄금대까지를 적는 짧은 말. 앞 구간과 달리 거리도 옆 거리도 모두 지금 게임 거리 그대로다(onward 를 거치지 않는다) */
export interface Stretch { paths: PathDef[]; cut: Record<number, string>; works: WorkDef[]; wayside: WaysideDef[]; fences?: FenceDef[]; /** 노선 자료의 다리 가운데 실제로는 땅인 토막 */ ashore?: [number, number][]; /** 나무를 낱낱이 적은 범위: 어림 나무와 숲 자료의 나무를 두지 않는다 */ own: [number, number][]; /** 고도 자료에 드러나지 않는 둑과 낮은 땅 */ relief?: ReliefDef[]; /** 이 구간이 따로 그려서 뺄 지도의 길 */ drop?: SectionDef['dropRoads']; /** 밭과 농로를 그린 땅 위에 얹을 범위 */ lift?: [number, number][]; /** 다리 상판과 난간의 모양 */ bridges?: SectionDef['bridgeStyles'] }
export const E = (look: EastDef['look'], from: number, to: number, lat: number, more: Partial<EastDef> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
export const lone = (from: number, to: number, tone: PathDef['tone'], l: number, r: number, seen: number[], more: Partial<PathDef> = {}): PathDef => ({ from, to, look: 'lone', tone, l, r, lane: Math.max(l + 0.2, -1.5), laneR: Math.min(r - 0.2, 1.5), seen, ...more });
export const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** 바닥에 칠한 네모: 폭 w */
export const paint = (from: number, to: number, lat: number, w: number, color: string): WorkDef => ({ type: 'stripe', from, to, lat, w, color });
/** 나란한 줄 여럿: [옆 거리, 폭, 색] */
export const rows = (from: number, to: number, list: [number, number, string][]) => list.map(([lat, w, color]) => paint(from, to, lat, w, color));
/** 끊어진 줄: gap 마다 len */
export const off = (from: number, to: number, gap: number, lat: number, w: number, len: number, color: string) => Array.from({ length: Math.floor((to - from) / gap) }, (_, i) => paint(from + i * gap, from + i * gap + len, lat, w, color));
export const lampRow = (from: number, to: number, gap: number, lat: number, h: number): WorkDef[] => Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, i) => ({ type: 'lamp' as const, from: from + i * gap, to: from + i * gap, lat, h, arm: lat < 0 ? 1.1 : -1.1 }));
/** 갈라지는 길: [거리, 옆 거리] 를 잇는다 */
export const road = (mat: PaveKind, w: number, ...pts: [number, number][]): WaysideDef => ({ kind: 'path', mat, w, pts });
/** 나무 한 그루. h 는 키(m) */
export const plants = (s: number, lat: number, h: number, species: Extract<WaysideDef, { kind: 'trees' }>['species'], stake = false): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.4, lat, gap: 1, size: h, species, stake: stake && 'thin', beside: true });
/** 참고 자료의 모양을 네모로 나눈 밭과 마당: [처음, 끝, 왼쪽, 오른쪽] */
export const fields = (mat: PaveKind, ...list: [number, number, number, number][]): WaysideDef[] => list.map(([from, to, a, b]) => ({ kind: 'pave', from, to, lat: [a, b], mat }));
/** 경계가 굽은 모래밭: [거리, 왼쪽, 오른쪽] 을 잇는 모양을 step 마다 썬 띠 */
export const bank = (mat: PaveKind, step: number, ...p: [number, number, number][]): WaysideDef[] => p.slice(1).flatMap(([s1, a1, b1], i) => { const [s0, a0, b0] = p[i], n = Math.max(1, Math.round((s1 - s0) / step)); return Array.from({ length: n }, (_, k) => { const t = (k + 0.5) / n; return { kind: 'pave' as const, from: s0 + ((s1 - s0) * k) / n, to: s0 + ((s1 - s0) * (k + 1)) / n, lat: [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t] as [number, number], mat }; }); });
/** 비닐하우스: [처음, 끝, 길에서 가장 가까운 동의 옆 거리, 동 수] */
export const vinyls = (...list: [number, number, number, number][]): WaysideDef[] => list.map(([from, to, lat, n]) => ({ kind: 'vinyl', from, to, lat, n }));
/** 나무 높이 자료(약 1m 간격)의 봉우리로 자리와 키를 정한 낱나무 [거리, 옆, 키]. 길 가까이에 드리우는 것은 키를 낮추고 줄기를 포장 밖에 둔다 */
export const grove = (list: number[][], paths: PathDef[]): WaysideDef[] => list.flatMap(([s, l, h]) => {
  const p = paths.find((q) => s >= q.from && s < q.to), a = (p?.l ?? -2) - 2, b = (p?.r ?? 2) + 2, lat = l > a && l < b ? (l < (a + b) / 2 ? a : b) : l;
  return [plants(s, lat, Math.min(h, Math.abs(lat) < 12.5 ? 10.8 : 14.4), 'broad-tree')];
});
