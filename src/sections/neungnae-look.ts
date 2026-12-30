import { joan } from './namhangang-gaps';
import type { WorkDef } from '../world/namhangang-works';
import { now } from './namhangang-distance';
import shift from './namhangang-shift.json';
import { railEnds } from './namhangang-rail-ends';
import { yangsuYard } from './namhangang-yards';
import type { SectionDef, WaysideDef } from './types';

/** 끼운 능내~양수 구간에서 참고 자료와 견주어 고친 자리. 거리는 모두 팔당대교에서 잰 값으로 적고, 이 구간의 거리로 옮길 때 시작(namhangang.ts 의 KEPT.from)을 뺀다.
 *  노선 옮김은 긴 노선과 같은 자료(namhangang-shift.json)를 쓴다. 두 노선이 경계(12.24km)에서 같은 만큼 옮겨져야 길이 이어진다 */
const K = Math.round(now(5924)), END = 6400;
const nudge = (shift as unknown as [number, number][][]).filter((q) => q[q.length - 1][0] > K && q[0][0] < K + END).map((q) => q.map(([s, l]): [number, number] => [s - K, l]));
type Tree = Extract<WaysideDef, { kind: 'trees' }>['species'];
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from: from - K, to: to - K, lat, h, leaf });
const one = (s: number, lat: number, size: number, species: Tree): WaysideDef => ({ kind: 'trees', from: s - K, to: s - K + 0.5, lat, gap: 4, size, species });
const prop = (type: Extract<WaysideDef, { kind: 'prop' }>['type'], s: number, lat: number, to?: number, text?: string): WaysideDef => ({ kind: 'prop', type, s: s - K, lat, to: to === undefined ? undefined : to - K, text });
const extra: WaysideDef[] = [
  // 5.915~6.045km 오른쪽 아래 옆길(다산로526번길)과 둑의 칡(2025-11 참고 자료)
  { kind: 'path', mat: 'asphalt', w: 3.2, pts: ([[5917, 26], [5921, 20], [5927, 16.6], [5938, 14.4], [5952, 14.3], [5966, 14.8], [5980, 14], [5995, 12.2], [6010, 10.5], [6025, 9], [6036, 9], [6046, 10.6]] as [number, number][]).map(([s, l]): [number, number] => [s - K, l]), snug: true },
  green(5920, 5992, [4.6, 9.8], 0.8, 'kudzu'), green(5992, 6006, [6.8, 8.8], 0.7, 'kudzu'), green(5944, 5996, [17, 20], 1.5, 'thicket'),
  // 8.964~9.012km 물가 쉼터의 돌 깐 마당과 나무(2015-07 참고 자료)
  { kind: 'pave', from: 8966 - K, to: 9012.4 - K, lat: [-7.8, -1.74], mat: 'block' },
  ...([[9009, -5.2, 5.6], [8995, -11.4, 6.6], [9003, -14, 7], [8987, -10.6, 6], [9005, 7.6, 7.4], [8998, 10.4, 8], [9010, 9.6, 7.6], [9011, 5.8, 4.6], [8986, 9.2, 6.6]] as const).map(([s, l, h]) => one(s, l, h, 'spread-tree')),
  // 11.985~12.02km 양수역 앞 잣나무 숲: 길 양옆의 다듬은 잔디에 굵은 나무가 성기게 선다(2015-07 참고 자료에도 있다)
  ...([[11985.5, -3.7], [11990, -7.6], [11992, -3.5], [11996.5, -6.9], [11998.5, -3.6], [12003, -8], [12005, -3.6], [12009.5, -6.8], [12012, -3.8], [12016.5, -7.4], [11986.5, 3.9], [11990.5, 7.4], [11993, 3.7], [11997, 7.8], [11999.5, 3.6], [12003.5, 7], [12006, 3.9], [12010.5, 7.6], [12013, 3.7], [12017, 6.8], [11988, 11.6], [11994.5, 12.4], [12001, 11.4], [12008, 12.2], [12014.5, 11.4]] as const).map(([s, l], i) => one(s, l, [9.6, 8.7, 10.2, 9.1][i % 4], 'spread-pine')),
  { kind: 'mown', from: 11982 - K, to: 12020 - K, lat: [-14, 18] },
  green(11986, 12018, [2.9, 5.4], 0.9, 'thicket'), green(11988, 12016, [-12, -8.6], 1.2, 'thicket'), green(11990, 12016, [8.6, 13], 1.2, 'thicket'),
  // 6.19~6.5km 능내역 앞뒤(2015-07, 2025-11 참고 자료): 길에 바로 붙은 빗금 자리, 오른쪽 둑의 칡, 왼쪽의 큰 나무, 건물 앞 자갈 마당, 느티나무 그늘
  { kind: 'pave', from: 6190 - K, to: 6254 - K, lat: [-4.3, -1.5], mat: 'asphalt' }, { kind: 'pave', from: 6308 - K, to: 6339 - K, lat: [-10.4, -4.1], mat: 'gravel' }, { kind: 'mown', from: 6256 - K, to: 6306 - K, lat: [-17, -2] },
  green(6186, 6300, [3.7, 8.4], 0.9, 'kudzu'), ...([[6203, -7.4, 9], [6210, -9.6, 10.5], [6217, -7.2, 9.4], [6225, -9.4, 10.8], [6233, -7.6, 9.8], [6241, -9, 10.2], [6248, -8.4, 8.6]] as const).map(([s, l, h]) => one(s, l, h, 'broad-tree')),
  // 능내역 광장: 큰 나무는 양옆(가게 앞과 숲 쪽)에 서고 가운데 앞은 트여 있다. 자리는 최근 참고 자료의 나무 갓에서 읽었다
  ...([[6455, 7.4, 7.6], [6461, 6.8, 7.2], [6468, 9.4, 6.4], [6475.6, 7.6, 7.8], [6484, 13.2, 7.4], [6500, 7.8, 7.6]] as const).map(([s, l, h]) => one(s, l, h, 'spread-tree')),
  // 6.51km 뒤 오른쪽은 마당이 아니라 길 위로 가지를 뻗은 숲이다
  green(6511, 6558, [4.4, 11], 5.4, 'bluff'), ...([[6513, 6.6, 9], [6521, 7.8, 11], [6529, 6.4, 10], [6537, 7.8, 10.8], [6545, 6.6, 10], [6553, 7.6, 11]] as const).map(([s, l, h]) => one(s, l, h, 'broad-tree')),
  prop('stripes', 6280, 0, 6283, '#cbbd84,3.1,0.42,0.75'), prop('stripes', 6514, 0, 6517, '#cbbd84,3.1,0.42,0.75'),
  // 11.75~11.92km 양수역 앞 찻길과 보도, 노란 줄, 넓은 과속 방지턱, 가로수, 보도 너머의 밭과 풀(2026-09 참고 자료, 자리는 참고 자료). 2015년에는 풀밭이었다
  { kind: 'pave', from: 11748 - K, to: 11916 - K, lat: [2.2, 8.3], mat: 'asphalt' }, { kind: 'pave', from: 11761 - K, to: 11912 - K, lat: [8.5, 12.2], mat: 'block' }, prop('curb', 11761, 8.4, 11912),
  // 횡단보도와 턱 높은 보도는 world/namhangang-0-24.ts 의 yangsu119 가 그린다
  ...[11785.5, 11796, 11806, 11816.5, 11827, 11837, 11847, 11856, 11866, 11876].map((s, i) => one(s, 9.4, [4.8, 5.4, 5][i % 3], 'spread-tree')), green(11768, 11886, [12.6, 19], 0.75, 'rank'), green(11777, 11884, [19, 27], 1.1, 'thicket'),
  { kind: 'pave', from: 11793 - K, to: 11893 - K, lat: [-25, -4.6], mat: 'asphalt' },
  { kind: 'pave', from: 11911 - K, to: 11917 - K, lat: [8.5, 16], mat: 'block' }, { kind: 'pave', from: 11915.6 - K, to: 11924 - K, lat: [1.75, 21.4], mat: 'asphalt' },
  // 역 앞의 큰 느티나무 셋과 둥근 네거리를 도는 찻길
  one(11915.5, -6.2, 9.4, 'spread-tree'), one(11924.5, -5.6, 10, 'spread-tree'), one(11929.5, -9.4, 8.8, 'spread-tree'),
  { kind: 'pave', from: 11908 - K, to: 11972 - K, lat: [21.3, 44], mat: 'asphalt' },
  // 10.968~11.058km 길을 덮은 양쪽의 큰 나무(최근 참고 자료의 갓, 2015-07 참고 자료)
  ...([[10971, -8.4, 9], [10979, -9.6, 10], [10988, -9, 9.4], [11021, -6.4, 9.6], [11029, -7.6, 10.6], [11037, -6.6, 9.8], [11046, -7.8, 10.4], [11054, -6.8, 9], [10972, 6.4, 8.4], [10981, 7.4, 9.4], [10990, 6.6, 8.8], [10999, 7.6, 9.6], [11008, 6.8, 9], [11018, 7.8, 9.4], [11034, 7.2, 8.6], [11043, 7.8, 9]] as const).map(([s, l, h]) => one(s, l, h, 'broad-tree')),
  // 11.73~11.77km 오른쪽 골목: 모퉁이의 분홍 벽 가게, 그 뒤 주황 벽돌 집, 골목 건너 좁고 높은 집(2026-09 참고 자료, 자리는 참고 자료. 높이는 어림)
  { kind: 'house', from: 11729.4 - K, to: 11747 - K, lat: [8.9, 19.6], h: 9, wall: '#c08078', roof: '#6b6d6c', look: 'store' }, { kind: 'house', from: 11736.5 - K, to: 11749 - K, lat: [24.4, 33], h: 9, wall: '#a5623b', roof: '#4d5152', look: 'brick' }, { kind: 'house', from: 11755.6 - K, to: 11765 - K, lat: [19.4, 29.5], h: 15, wall: '#c9ccca', roof: '#3b3f43', look: 'plain' },
  { kind: 'pave', from: 11748 - K, to: 11759.5 - K, lat: [8.3, 19.2], mat: 'asphalt' }, { kind: 'pave', from: 11716 - K, to: 11755 - K, lat: [20, 24], mat: 'asphalt' }, { kind: 'pave', from: 11717 - K, to: 11729 - K, lat: [13.8, 20], mat: 'concrete' },
  // 11.48~11.75km 양수역 구내 앞: 길가의 어린나무와 방음벽 뒤의 나무(2026-09 참고 자료)
  ...([[11492, 4.6, 5], [11512, 4.8, 5.4], [11534, 4.9, 5], [11556, 5, 5.6]] as const).map(([s, l, h]) => one(s, l, h, 'sapling-cherry')), one(11716, -6.6, 6.4, 'broad-tree'), one(11737, -7, 5.6, 'broad-tree'), /* 철망과 선로 사이의 풀과 떨기(2026-09 참고 자료) */ green(11476, 11532, [-6.4, -3.6], 0.6, 'rank'), green(11532, 11550, [-5.4, -3.6], 0.6, 'rank'), green(11550, 11584, [-4.7, -3.5], 0.6, 'rank'), green(11584, 11640, [-9, -3.6], 0.6, 'rank'), ...[[11488, 11497, -5.2], [11507, 11519, -5.4], [11526, 11537, -5], [11566, 11574, -4.2], [11586, 11599, -5.6], [11606, 11622, -7]].map(([a, b, l]) => green(a, b, [l - 0.7, l + 0.7], 1.1, 'thicket')), green(11480, 11570, [-46, -34], 1.1, 'kudzu'), green(11570, 11650, [-62, -46], 1.1, 'kudzu'),
  // 11.245~11.31km 오른쪽 둑의 나무
  ...([[11248, 7.4, 6.6], [11262, 8, 7.6], [11270, 8.6, 7], [11308, 4.6, 6.4]] as const).map(([s, l, h]) => one(s, l, h, 'broad-tree')),
  // 다리 옆 오른쪽의 나무
  one(12045, 9.6, 7, 'broad-tree'), one(12049, 12.4, 7.6, 'broad-tree'), one(12071, 8.6, 6.6, 'spread-tree'), one(12083, 8.8, 7.4, 'broad-tree'),
];
/** 옛 자리 가운데 사진과 다른 것. 느티나무 어린 그루(11.99~12.02km)는 잣나무 숲이다 */
const old = (w: WaysideDef) => (w.kind === 'prop' && w.type === 'stones' && w.s === 5988) || (w.kind === 'house' && w.from === 5946) || (w.kind === 'trees' && w.species === 'broad-tree' && w.gap === 1 && w.lat > 6 && w.lat < 6.3 && w.from > 6466 - K && w.from < 6486 - K) || (w.kind === 'trees' && w.species === 'zelkova' && ((w.from === 6070 && w.to === 6100) || w.from === 6004.5)) || (w.kind === 'prop' && ((w.type === 'noise-wall' && w.s === 5828) || (w.type === 'posts' && w.s > 6017 && w.s < 6022) || (w.type === 'stones' && w.s === 6015.9) || (w.type === 'yellow-line' && w.s === 5690 && w.to === 5832)))
  || (w.kind === 'pave' && ((w.mat === 'brick' && w.from === 5986 && w.lat[0] > 0) || (w.from === 6194 - K && w.lat[0] === -4.1)));
/** 6.508km 뒤의 마당은 숲이고, 버스 쉼터는 11.934km 에 있다 */
const moved = (w: WaysideDef): WaysideDef => (w.kind === 'pave' && w.from === 5966 && w.mat === 'asphalt' ? { ...w, from: 11917 - K } : w.kind === 'prop' && w.type === 'stripes' && w.s === 6000.5 ? { ...w, s: 11915.6 - K, lat: 5.3, to: 11919.6 - K, text: '#dedcd4,8,0.5,1' } : w.kind === 'prop' && w.type === 'curb' && w.s === 5968 ? { ...w, s: 11918 - K } : w.kind === 'pave' && w.mat === 'concrete' && w.from === 545 && w.to === 612 ? { ...w, to: 6508 - K } : w.kind === 'prop' && w.type === 'kiosk' && w.s === 6009.2 ? { ...w, s: 11934.5 - K } : w);
/** 쉼터 마당 둘레(8.96~9.013km)는 사진에 난간이 없다 */
const open = ([-1, 1] as const).map((side) => ({ from: 8958 - K, to: 9013 - K, side, style: 'none' as const }));
export const lookKept = (d: SectionDef): SectionDef => joan(railEnds({ ...d, nudge, tilts: [...(d.tilts ?? []), ...yangsuYard(K).tilts], turf: [...(d.turf ?? []), [11982 - K, 12020 - K, 0]], noThicket: [...(d.noThicket ?? []), [11982 - K, 12020 - K]], fences: d.fences && { ...d.fences, known: [{ from: 11480 - K, to: 11626 - K, side: 1 as const, style: 'panel' as const }, { from: 11470 - K, to: 11640 - K, side: -1 as const, style: 'none' as const }, ...d.fences.known, ...open, { from: 11192 - K, to: 11316 - K, side: 1 as const, style: 'panel' as const }, { from: 6120 - K, to: 6209 - K, side: 1 as const, style: 'rail' as const }, { from: 6209 - K, to: 385, side: 1 as const, style: 'none' as const }] }, noGuard: [...(d.noGuard ?? []), [11744 - K, 11990 - K]], noPoles: [...(d.noPoles ?? []), [11770 - K, 11905 - K]], hideBuildings: [...(d.hideBuildings ?? []), [6314 - K, -21], [11908 - K, 16.5]],
  oldTrack: d.oldTrack && { ...d.oldTrack, gaps: [...(d.oldTrack.gaps ?? []), [6307 - K, 6338 - K]] },
  blueEdge: d.blueEdge?.map((q) => (q.from === 385 ? { ...q, zebra: [...q.zebra, 6430 - K, 6436 - K, 6468 - K] } : q.from === 5690 ? { ...q, to: 11912 - K, zebra: [11853.5 - K] } : q)), redPave: [...(d.redPave ?? []), { from: 11840 - K, to: 11868 - K }], wayside: [...(d.wayside ?? []).filter((w) => !old(w)).map(moved), ...extra, ...yangsuYard(K).wayside],
  works: [...((d.works ?? []) as WorkDef[]), { type: 'east', look: 'net', from: 11474 - K, to: 11640 - K, lat: -3.3 }, { type: 'place', look: 'yard115', from: 11600 - K, to: 11600 - K }, { type: 'place', look: 'lane60', from: 6000 - K, to: 6000 - K }, { type: 'place', look: 'rest90', from: 9000 - K, to: 9000 - K }, ...[11765, 11794, 11823, 11853, 11880].map((s): WorkDef => ({ type: 'lamp', from: s - K, to: s - K, lat: 8.8, h: 7.6, arm: 1.9 })), { type: 'place', look: 'yangsu119', from: 11850 - K, to: 11850 - K }, { type: 'place', look: 'rest63', from: 6314 - K, to: 6314 - K }] }, false));
