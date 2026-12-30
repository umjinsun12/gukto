import type { WorkDef } from '../world/namhangang-works';
import type { SectionDef, WaysideDef } from './types';

/** 48~97km 를 0.5km 마다 최근 참고 자료에 견주어 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  2015년 참고 자료만 있는 곳은 난간과 턱만 따르고, 참고 자료가 더 새로운 곳(64.5km 초록 보행로, 88.5km 와 89.5km 붉은 포장)은 참고 자료를 따라 그대로 둔다.
 *  67.7~83.5km 바닥과 82.06~84.84km 자전거길은 다른 파일이 맡는다 */
type E = Extract<WorkDef, { type: 'east' }>;
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
/** 63.38~63.59km 왼쪽 가게 앞마당: [처음, 끝, 바깥 옆, 안쪽 옆] */
const LOTS = [[63384, 63432, -15, -3.7], [63486, 63514, -13, -3.7], [63572, 63592, -13, -3.7]] as const;

const wayside: WaysideDef[] = [
  ...LOTS.map(([from, to, a, b]): WaysideDef => ({ kind: 'pave', from, to, lat: [a, b], mat: 'asphalt' })),
];
const works: WorkDef[] = [
  { type: 'place', look: 'runway50', from: 50500, to: 50500 }, { type: 'place', look: 'wire94', from: 94480, to: 94480 }, { type: 'place', look: 'thuja96', from: 96500, to: 96500 },
  // 52.5km 왼쪽의 하늘빛 철판 가림막(2026-09). 양 끝은 앞뒤 참고 자료 사이의 어림이다
  E('hoarding', 52470, 52620, -12.4, { h: 2.4, color: '#a9b9c4' }),
  // 63.5km 앞마당 어귀의 막돌
  E('rocks', 63487, 63493, -13.4, { h: 0.6 }),
  // 66.47~66.66km 왼쪽 난간: 앞 구간의 난간이 이어진다(2015-08)
  E('bend', 66473, 66660, -3.7),
  // 67.48~67.57km 양쪽의 낮은 나무 울타리(2015-08). 인증센터 앞의 포장 마당과 쉼터 앞에는 없다
  E('stub', 67484, 67574, -4.2), /* 67.53km 부터는 문화관 남쪽 벽돌 마당이 길에 바로 닿는다(참고 자료 2015-08) */ E('stub', 67511, 67528, 2),
  // 70.5km 물길을 건너는 다리 앞뒤의 난간(2019-11)
  ...[[70470, 70522], [70556, 70610]].flatMap(([a, b]) => [E('drab', a, b, -1.95), E('drab', a, b, 4.05)]),
  // 74.5km 흙길 양쪽의 통나무 난간(2015-08)
  E('log', 74430, 74560, -2.1), E('log', 74430, 74560, 2.1),
  // 81.47~81.56km 오른쪽 콘크리트 턱(2015-08), 그 뒤 왼쪽의 초록 철망(2022-11)
  { type: 'low-wall', from: 81472, to: 81561, lat: 2.05, h: 0.2, color: '#aaa598' }, E('net', 81585, 81650, -4.6),
];

const inLot = (s: number, l: number) => LOTS.some(([a, b, p, q]) => s > a - 1 && s < b + 1 && l > p - 1 && l < q + 0.5);
function plant(w: WaysideDef): WaysideDef[] {
  // 앞마당의 포장 위에 선 나무와 덤불
  if ((w.kind === 'trees' && inLot(w.from, w.lat)) || (w.kind === 'green' && w.to - w.from < 6 && inLot((w.from + w.to) / 2, (w.lat[0] + w.lat[1]) / 2))) return [];
  // 95.41~95.65km, 96.4~96.53km 오른쪽 덩굴은 사람 키를 넘는다
  if (w.kind === 'green' && w.leaf === 'kudzu' && near(w.from, 95412) && w.lat[0] > 0) return [{ ...w, lat: [5.4, 9.5], h: 3 }];
  if (w.kind === 'green' && w.leaf === 'kudzu' && near(w.from, 96396) && w.lat[0] > 0) return [{ ...w, lat: [5.2, 8.5], h: 2.6, leaf: 'thicket' }];
  return [w];
}
function build(w: WorkDef): WorkDef[] {
  if (w.type !== 'east' || w.look !== 'paint' || w.from < 50300 || w.from > 50940) return [w];
  // 활주로에 칠한 네모는 참고 자료의 바리케이드였다. 왼쪽의 이어진 줄은 바랜 노란색이다
  if (w.color === '#a39a78') return []; return [w.lat === -7 ? { ...w, color: '#b99f5c' } : w];
}
export const look97 = (d: SectionDef): SectionDef => ({ ...d, wayside: [...(d.wayside ?? []).flatMap(plant), ...wayside], works: [...(d.works ?? []).flatMap(build), ...works] });
