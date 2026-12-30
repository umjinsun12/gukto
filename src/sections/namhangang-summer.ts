import type { LandArea } from './namhangang-67-land';
import list from './namhangang-summer.json';
import type { SectionDef } from './types';

/** 남한강 48~128km 길가의 봄 밭 바닥(갈색 흙, 이랑, 비닐)을 여름 풍경에 맞춘다. 참고 자료(봄)에서 비닐집, 마당, 맨땅으로 보이는 자리는 넣지 않았다.
 *  열쇠는 바닥의 종류와 첫 자리(노선과 나란한 바닥은 종류, 처음 거리, 두 옆 거리). 값 1 은 무엇을 심는지 모르는 밭으로, 낮은 풀이 섞인 풀색 바닥이 된다.
 *  고리 목록은 심은 논밭(namhangang-fields.json) 밑에 깔리던 바닥에서 논밭 밖으로 남는 둘레이고, 비어 있으면 바닥을 뺀다 */
type Fix = 1 | number[][][];
const FLOORS = list.wayside as Record<string, Fix>, AREAS = list.areas as Record<string, Fix>, one = (v: number) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);
export const summerFloors = (all: NonNullable<SectionDef['wayside']>): NonNullable<SectionDef['wayside']> => all.flatMap((w): NonNullable<SectionDef['wayside']> => {
  const fix = w.kind === 'pave' ? FLOORS[[w.mat, one(w.from), one(w.lat[0]), one(w.lat[1])].join('|')] : w.kind === 'patch' ? FLOORS[[w.mat, one(w.xz[0][0]), one(w.xz[0][1])].join('|')] : undefined;
  if (!fix || (w.kind !== 'pave' && w.kind !== 'patch')) return [w];
  return fix === 1 ? [{ ...w, mat: 'sward' as const }] : fix.map((xz) => ({ kind: 'patch' as const, mat: 'sward' as const, from: w.from, to: w.to, xz }));
});
export const summerAreas = (all: LandArea[]): LandArea[] => all.flatMap((a): LandArea[] => { const fix = AREAS[[a.t, one(a.p[0]), one(a.p[1])].join('|')]; return !fix ? [a] : fix === 1 ? [{ ...a, t: 'sward' as const }] : fix.map((r) => ({ t: 'sward' as const, p: r[0] })); });
