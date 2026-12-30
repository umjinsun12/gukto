import type { WorkDef } from '../world/namhangang-works';
import type { PathDef, SectionDef, WaysideDef } from './types';

/** 97~128km 를 0.5km 마다 최근 참고 자료(대부분 2026-10, 103.5·108.5·110.5km 는 2023-03)에 견주어 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  101.5~101.75km 와 106.05~106.35km 노면, 107km 뒤의 나무와 골목은 다른 사람이 맡는다. 길이는 앞뒤 사진 사이의 어림이다 */
type E = Extract<WorkDef, { type: 'east' }>;
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

const wayside: WaysideDef[] = [
  // 97.45~97.69km 오른쪽 숲이 길섶까지 내려온다
  green(97454, 97686, [5.4, 11], 6.5, 'grove'), green(98464, 98484, [5.6, 12], 6.5, 'grove'), green(98486, 98542, [8.5, 14], 6.5, 'grove'),
  // 98.486~98.54km 오른쪽 비탈 위의 나무. 곧게 선 바위 비탈은 world/namhangang-0-24.ts 의 bank985
  { kind: 'trees', from: 98488, to: 98526, lat: 7.4, gap: 7, size: 7, species: 'spread-tree' }, { kind: 'trees', from: 97460, to: 97682, lat: 7.8, gap: 8, size: 7.5, species: 'spread-tree' },
  // 99.5km 오른쪽 콘크리트 갓길과 떨기나무
  { kind: 'pave', from: 99440, to: 99640, lat: [1.4, 2.5], mat: 'concrete' }, green(99476, 99532, [3.5, 5.2], 2.3, 'thicket'),
  // 100.5km 논길 어귀의 콘크리트 바닥
  { kind: 'pave', from: 100494, to: 100503, lat: [0.8, 5.5], mat: 'concrete' },
  // 102.5km 오른쪽 복숭아밭의 가장자리
  green(102493, 102538, [4.6, 7.8], 2.4, 'thicket'),
  // 103.45~103.59km 오른쪽 비탈 밑의 밭
  { kind: 'pave', from: 103452, to: 103590, lat: [10, 32], mat: 'till' },
];
const works: WorkDef[] = [
  { type: 'place', look: 'bank985', from: 98500, to: 98500 },
  { type: 'place', look: 'stop123', from: 123600, to: 123600 }, { type: 'place', look: 'ditch100', from: 100520, to: 100520 }, { type: 'place', look: 'vine120', from: 120520, to: 120520 },
  // 99.46~99.53km 왼쪽의 흰 가림판과 돌 밑단
  E('hoarding', 99462, 99530, -7.05, { h: 2.6, color: '#dde2e6' }), { type: 'low-wall', from: 99462, to: 99530, lat: -6.85, h: 0.38, color: '#75736a' },
  // 102.48~102.51km 왼쪽 가드레일과 오른쪽 콘크리트 턱
  E('beam', 102476, 102508, -2.0), { type: 'low-wall', from: 102493, to: 102538, lat: 2.95, h: 0.14, color: '#a7a396' },
  // 104.43~104.55km 봉황교: 굵은 잿빛 기둥의 난간 두 줄과 왼쪽 보행 데크의 검은 난간
  E('bong', 104426, 104552, -3.3), E('bong', 104426, 104552, 5.7), E('cycle', 104426, 104552, -6.4),
  // 110.46km 뒤에도 이어지는 하늘색 가장자리 줄(2023-03). 111km 사진에는 없다
  ...[-1.38, 1.38].map((lat): WorkDef => ({ type: 'stripe', from: 110460, to: 110760, lat, w: 0.1, color: '#93b4c6' })),
  // 114.47~114.56km 왼쪽 가드레일은 끊기지 않는다
  E('beam', 114470, 114560, -5.9),
  // 120.5km 오른쪽 차로 전체의 붉은 바닥, 가드레일, 골진 잿빛 철판 담
  { type: 'stripe', from: 120500.5, to: 120585, lat: 0.05, w: 3.4, color: '#a55a4e' }, E('beam', 120488, 120584, 2.75), E('hoarding', 120488, 120536, 4.2, { h: 2.1, color: '#7c8386' }),
  // 123.48~123.76km 노란 턱과 검은 턱(stop123)마다 붉은 봉이 하나씩 선다. 참고 자료에서 잰 사이는 약 2m
  ...Array.from({ length: 138 }, (_, i) => +(123481.3 + i * 2.05).toFixed(2)).map((s) => E('bollards', s, s, -0.62, { h: 0.78, color: '#c8301f' })),
];

function plant(w: WaysideDef): WaysideDef[] {
  if (w.kind !== 'green') return [w];
  if (w.leaf === 'kudzu' && w.lat[0] > 0 && near(w.from, 97454)) return [{ ...w, lat: [5, 7.6], h: 3.4, leaf: 'thicket' }, { ...w, lat: [3.3, 4.6], h: 0.4, leaf: 'rank' }];
  // 98.49km 뒤는 바위가 드러난 비탈이다(cliff). 들머리만 떨기로 둔다
  if (w.leaf === 'kudzu' && w.lat[0] > 0 && near(w.from, 98464)) return [{ ...w, to: 98482, lat: [5.2, 7.6], h: 2.9, leaf: 'thicket' }];
  // 103.5km 오른쪽은 낮은 풀 비탈이다
  if (w.leaf === 'kudzu' && near(w.from, 103452)) return [{ ...w, lat: [3.9, 9.5], h: 0.35, leaf: 'weedy' }];
  // 121.44km 벽을 길 옆으로 옮기니 풀도 벽 바로 뒤에서 시작한다
  if (w.leaf === 'creeper-thin' && near(w.from, 121442)) return [{ ...w, lat: [2.7, 6], h: 0.5, leaf: 'creeper' }, { ...w, from: 121534, to: 121542, lat: [4, 6.4], h: 0.5, leaf: 'creeper' }];
  if (w.leaf === 'kudzu' && near(w.from, 121442)) return [{ ...w, lat: [4.6, 15.4], h: 1.1 }, { ...w, lat: [5, 14], h: 0.55, leaf: 'creeper' }, { ...w, from: 121532, to: 121542, lat: [5.4, 15.4], h: 1.1 }];
  return [w];
}
const FADE: Record<string, string> = { '#e4e2d8': '#b4b3ab', '#d2a02c': '#ad8f4a' };
function build(w: WorkDef): WorkDef[] {
  if (w.type === 'low-wall' && near(w.from, 99462)) return [];
  if (w.type === 'reach85' && w.look === 'rosy' && near(w.from, 104426)) return [];
  if (w.type === 'stripe' && near(w.from, 120500.5) && near(w.to, 120529)) return [];
  if (w.type !== 'east') return [w];
  if (w.look === 'crest' && near(w.from, 104426)) return [];
  // 115.5km 왼쪽의 콘크리트 턱은 2026년 10월 참고 자료에 없고 풀 띠만 있다
  if (w.look === 'wall' && near(w.from, 115382)) return [];
  if (w.look === 'wall' && near(w.from, 121442)) return [{ ...w, lat: 2.22, h: 1.15 }];
  if (w.look === 'marks' && near(w.from, 113503) && w.lines) return [{ ...w, lines: w.lines.map((l) => { const q = [...l] as typeof l; q[0] = FADE[l[0]] ?? l[0]; return q; }) }];
  // 검은 봉 자리에는 낮은 멈춤 턱이 놓여 있다(stop123)
  if (w.look === 'bollards' && w.lat === -0.62 && w.from > 123479 && w.from < 123765) return [];
  return [w];
}
/** 길 옆 평평한 자리를 좁혀 비탈이 길섶에서 바로 오르게 한다 [처음, 끝, 오른쪽 평평한 폭] */
const STEEP: [number, number, number][] = [[98484, 98542, 4], [121416, 121540, 2.7]];
const steep = (q: PathDef): PathDef[] => STEEP.reduce<PathDef[]>((l, [a, b, flatR]) => l.flatMap((p) => { const u = Math.max(p.from, a), v = Math.min(p.to, b); return u >= v ? [p] : [{ ...p, to: u }, { ...p, from: u, to: v, flatR, cut: undefined }, { ...p, from: v, cut: undefined }].filter((k) => k.to - k.from > 0.5); }), [q]);
export const look110 = (d: SectionDef): SectionDef => ({ ...d, paths: d.paths?.flatMap(steep), wayside: [...(d.wayside ?? []).flatMap(plant), ...wayside], works: [...(d.works ?? []).flatMap(build), ...works],
  // 121.45~121.52km 오른쪽 비탈은 벽 바로 뒤에서 가파르게 오른다
  relief: (d.relief ?? []).map((q) => (near(q.from, 121448) && q.dy === 5 ? { from: 121442, to: 121512, lat: [2.45, 30] as [number, number], dy: 5, ramp: 20, cut: [3.1, 0.8] as [number, number] } : q)) });
