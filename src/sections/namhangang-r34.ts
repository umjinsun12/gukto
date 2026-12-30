import { east, grow, spot, type Work } from './namhangang-r33';
import type { SectionDef, WaysideDef } from './types';

/** 남한강 74.7~103.9km 에서 참고 자료와 다르던 자리(네 번째). look33 바깥에서 감싼다. 높이와 폭은 참고 자료에서 어림했다 */
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf, over: false });
const is = (w: { from: number; to: number }, from: number, to: number) => Math.abs(w.from - from) < 0.5 && Math.abs(w.to - to) < 0.5;
/** 고르게 흩은 나무: [처음, 끝, 간격, 옆 처음, 옆 끝, 작은 키, 큰 키]. 자리와 키를 황금비로 흔든다 */
const wood = (a: number, b: number, gap: number, l0: number, l1: number, h0: number, h1: number): [number, number, number][] => Array.from({ length: Math.floor((b - a) / gap) + 1 }, (_, i) => { const u = (i * 0.618) % 1, v = (i * 0.382 + 0.3) % 1; return [a + i * gap + (v - 0.5) * gap * 0.4, l0 + (l1 - l0) * u, h0 + (h1 - h0) * v]; });

const WAYSIDE: WaysideDef[] = [
  // 74.75km: 콘크리트 턱 밖의 키 큰 풀
  green(74752, 74766, 3, 9, 0.6, 'rank'), green(74752, 74768, -10, -3, 0.6, 'rank'),
  // 78.75km: 오른쪽 덩굴 덮인 비탈이 어귀 앞까지 이어지고, 끝에 덩굴이 감은 큰 나무가 선다
  green(78738, 78754, 5.2, 9, 2.6, 'thicket'), green(78748, 78754, 4.8, 6.4, 1.3, 'kudzu'),
  ...grow('broad-tree', [78735, 8.2, 10.4], [78741, 9.4, 11], [78746, 8, 10.6], [78751.5, 7.6, 11], [78750, 11.5, 11]), green(78751, 78752.6, 6.9, 8.3, 4.2, 'vine'), green(78745.4, 78746.8, 7.3, 8.7, 3.8, 'vine'),
  // 81.5km: 왼쪽은 칡이 덮은 비탈
  green(81477, 81560, -5.6, -2.5, 0.45, 'kudzu'), green(81477, 81560, -12, -5.6, 0.9, 'kudzu'),
  // 96.5km: 왼쪽 길가의 소나무 줄
  ...grow('spread-pine', [96505, -8.2, 6.2], [96509.5, -7.7, 6.8], [96514, -8.1, 6.4], [96519, -7.6, 5.8], [96524.5, -7.9, 5.4]),
  // 98.75km: 오른쪽 콘크리트 어귀, 그 앞은 칡 비탈, 뒤는 풀이 난 돌계단
  { kind: 'path', mat: 'namCream', w: 6, pts: [[98760.5, 2.6], [98760.5, 5], [98762, 9], [98764.5, 15]], ws: [10, 7, 4.6, 3.2], up: 0.08, snug: true },
  green(98722, 98750, 3.6, 8.5, 1, 'kudzu'), green(98768, 98785, 7.2, 8.4, 2.3, 'hedge'),
  // 99.25km: 오른쪽 길과 마당 사이의 풀숲, 왼쪽의 큰 떨기
  green(99241, 99288, 3.4, 7, 1.3, 'thicket'), green(99231, 99241, 3.6, 5.4, 0.5, 'weedy'), ...grow('broad-tree', [99249, 5.4, 3.6], [99263, 5.6, 3.4], [99271, 5.2, 4.2], [99280, 5.6, 4.6], [99290, 5.4, 4.2], [99244, -9, 5.4], [99252, -8.6, 6], [99259, -9.2, 6.2], [99268, -9, 5.6], [99277, -9.4, 6]), ...grow('spread-tree', [99256, 4.9, 5.2]),
  // 99.75km: 오른쪽은 벚나무 아래로 트인 낮은 풀, 왼쪽은 담 뒤의 빽빽한 숲
  green(99744, 99842, 3, 6.8, 0.35, 'weedy'), green(99738, 99840, -10, -7.4, 2.6, 'thicket'),
  // 100.55km: 길이 꺾인 뒤 오른쪽, 큰길 둑까지의 숲
  ...grow('broad-tree', ...wood(100541, 100640, 4.2, 4.6, 13, 5.4, 7.6)), green(100544, 100640, 3.2, 9, 1.5, 'thicket'),
  // 102.0km: 오른쪽 둑 아래의 짙은 떨기, 왼쪽의 우거진 떨기
  green(101925, 102080, 4.4, 7.4, 2.2, 'thicket'), green(101936, 101968, -8, -5.6, 1.5, 'thicket'), green(102024, 102058, -6.4, -4.4, 1.7, 'thicket'),
  // 102.75km: 오른쪽 숲
  green(102686, 102800, 3.4, 5, 1.7, 'thicket'), ...grow('broad-tree', ...wood(102688, 102800, 5.6, 7, 11, 6, 8)), green(102700, 102775, -5.6, -3.4, 2.4, 'fresh'), ...grow('broad-tree', [102757, -6, 4.8], [102763, -5.6, 5.2], [102770, -6, 5]),
  // 103.0km: 오른쪽 낮은 칡 비탈에 나무 하나
  green(102968, 103030, 2.5, 6.6, 0.35, 'kudzu'), ...grow('broad-tree', [103012, 3.9, 4.6]),
  // 103.8km: 오른쪽은 떨기가 드문 낮은 풀 비탈
  green(103592, 103868, 3.9, 12, 0.35, 'weedy'), green(103776, 103792, 5.6, 8, 0.8, 'thicket'), green(103836, 103846, 6, 8, 0.8, 'thicket'),
];
const WORKS: Work[] = [
  // 74.75km: 다리 양쪽의 낮은 콘크리트 턱과 끝기둥
  ...[-2.35, 2.35].flatMap((lat) => [east({ look: 'wall', from: 74700, to: 74757.6, lat, h: 0.34, w: 0.5, color: '#b9b4a6' }), east({ look: 'wall', from: 74757.6, to: 74758.3, lat, h: 1.15, w: 0.62, color: '#a5a298' })]),
  // 98.75km: 여섯 단 돌계단과 길 끝의 전봇대, 왼쪽의 낮은 초록 그물
  ...[0.4, 0.8, 1.2, 1.6, 2].map((h, i) => east({ look: 'stone-wall', from: 98767 + i * 0.7, to: 98786, lat: 3.3 + i * 0.85, h, w: 0.95, color: '#b5ae97' })), spot('pole', 98766, 8.4, { h: 9 }), east({ look: 'lownet', from: 98744, to: 98764, lat: -6 }),
  // 99.25km, 99.75km: 가드레일
  east({ look: 'beam', from: 99208, to: 99236, lat: 2.75 }), east({ look: 'beam', from: 99262, to: 99345, lat: 2.75 }), east({ look: 'log', from: 99226, to: 99262, lat: 8 }),
  east({ look: 'beam', from: 99738, to: 99842, lat: 2.5 }), east({ look: 'wall', from: 99735, to: 99840, lat: -6.1, h: 0.55, w: 0.25, color: '#85837b' }),
  spot('pole', 101985, -5.2, { h: 8.5 }), spot('pole', 102046, -3.4, { h: 8.5 }), spot('pole', 102984, 4.4, { h: 9 }),
];

function tend(w: WaysideDef): WaysideDef[] {
  if (w.kind === 'pave' && is(w, 99228, 99286) && w.lat[0] === 5) return [{ ...w, lat: [8.5, 24] }];
  if (w.kind === 'trees') {
    if (w.species === 'cherry-row' && Math.abs(w.from - 96516) < 0.5) return [];
    // 103.0km: 고르게 되풀이되던 작은 나무를 뺀다
    if (w.species === 'spread-tree' && w.from > 102966 && w.from < 103030 && Math.abs(w.lat) < 5) return [];
  }
  if (w.kind === 'green') {
    if (w.leaf === 'hedge' && w.from > 102966 && w.to < 103030) return [];
    if (w.leaf === 'verge' && is(w, 81472, 81942) && w.lat[1] < 0) return [{ ...w, to: 81476 }, { ...w, from: 81561 }];
    if (w.leaf === 'weedy' && is(w, 81477, 82418) && w.lat[1] < 0) return [{ ...w, from: 81561 }];
    if (w.leaf === 'thicket' && (is(w, 99744, 99842) || is(w, 103592, 103868))) return [];
    if (w.leaf === 'thicket' && is(w, 102572, 103402)) return [{ ...w, to: 102966 }, { ...w, from: 102966, to: 103030, lat: [7, 15], h: 0.6 }, { ...w, from: 103030 }];
    if (w.leaf === 'weedy' && is(w, 102572, 103214)) return [{ ...w, to: 102940 }, { ...w, from: 102940, to: 103040, h: 0.45 }, { ...w, from: 103040 }];
  }
  return [w];
}
function build(w: Work): Work[] {
  if (w.type === 'east' && w.look === 'log' && is(w, 74750, 74760)) return [];
  if (w.type === 'east' && w.look === 'deckrail' && is(w, 74612, 74750)) return [{ ...w, to: 74736 }];
  return [w];
}
/** 102.6~103.2km 는 짙은 아스팔트가 아니라 볕에 바랜 밝은 콘크리트다(2026-10 참고 자료) */
const paths = (l: NonNullable<SectionDef['paths']>) => l.map((p) => (p.tone === 'grey' && p.from > 102560 && p.to < 103420 ? { ...p, tone: 'namCement' as const } : p));
export const look34 = (d: SectionDef): SectionDef => ({ ...d, paths: d.paths && paths(d.paths), wayside: [...(d.wayside ?? []).flatMap(tend), ...WAYSIDE], works: [...(d.works ?? []).flatMap(build), ...WORKS] });
