import { grow, spot, type Work } from './namhangang-r33';
import type { SectionDef, WaysideDef } from './types';

/** 남한강 107~128.4km 에서 참고 자료와 다르던 자리(다섯 번째). look34 바깥에서 감싼다. 자리는 참고 자료, 높이는 참고 자료에서 어림했다 */
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat: [a, b], h, leaf, over: false });
const is = (w: { from: number; to: number }, from: number, to: number) => Math.abs(w.from - from) < 0.5 && Math.abs(w.to - to) < 0.5;
const on = (w: { from: number }, a: number, b: number) => w.from > a && w.from < b;

const WAYSIDE: WaysideDef[] = [
  // 112.75km: 오른쪽 밭둑의 짙은 소나무와 떨기
  ...grow('layer-pine', [112752, 6.6, 4.6], [112756, 5.8, 5.2], [112760.5, 6.4, 5.6], [112765, 5.7, 5], [112769, 6.6, 4.4]), green(112748, 112774, 4.4, 7.4, 1.5, 'thicket'),
  // 114.0km: 오른쪽 둑의 떨기
  ...grow('broad-tree', [114005, 6, 4], [114009, 5.2, 4.4], [114013.5, 6, 3.8]), green(113978, 114017, 4, 7, 1.2, 'thicket'),
  // 114.3km: 길가에 갓이 붙은 큰 나무 무리의 앞줄
  ...grow('broad-tree', [114318, 6.4, 10.5], [114325, 7.2, 10], [114333, 7, 10.4], [114318, 13.6, 12.8], [114327, 15, 13.6], [114336, 13.8, 13]),
  // 116.0km: 왼쪽 비탈은 칡이 덮고 숲이 뒤에 있다
  green(116004, 116052, -10.5, -6.6, 1.1, 'kudzu'), green(116006, 116030, -20, -10.5, 7, 'grove'),
  // 118.25km, 118.5km: 물가 쪽 떨기, 118.5km 왼쪽 울타리 옆의 떨기
  green(118262, 118272, 3.6, 7, 2, 'thicket'), green(118281, 118296, 4.4, 8, 1.8, 'thicket'), green(118500, 118516, 3.6, 7, 2, 'thicket'), ...grow('broad-tree', [118508, 5.6, 4.6], [118513, 5.2, 4]), green(118503, 118509, -5, -3.2, 1.4, 'thicket'), ...grow('broad-tree', [118515, -4.2, 3.4]),
  // 119.5km: 왼쪽은 큰 나무와 짙은 떨기, 오른쪽은 짧은 풀밭 너머 물가 숲
  green(119480, 119534, -4.6, -2.5, 1.5, 'thicket'), ...grow('broad-tree', [119509, -4.6, 6.4], [119520, -5, 5.4], [119483, -4.8, 4.4]),
  // 120.25km: 오른쪽 밭둑의 낮은 떨기
  green(120254, 120284, 3.8, 5.6, 0.9, 'thicket'), ...grow('broad-tree', [120284.5, 5.6, 5.4], [120296, 5.8, 6]),
  // 121.25km: 오른쪽 밭둑의 풀, 왼쪽 떨기
  green(121246, 121284, 3.2, 5, 0.7, 'weedy'), green(121246, 121284, -9.4, -7.4, 1.2, 'thicket'),
  // 121.75km: 오른쪽 가드레일 밖의 덩굴 감긴 떨기 줄
  ...grow('broad-tree', [121727, 5.6, 4.6], [121734, 5.4, 5], [121741, 5.8, 5.2], [121748, 6, 5.4], [121755, 5.6, 4.8], [121761, 5.8, 4.2]), green(121722, 121766, 4, 7, 1.7, 'thicket'), green(121747, 121748.6, 5.2, 6.8, 2.4, 'vine'),
  // 125.0km, 125.3km: 왼쪽 길가에 선 둥근 나무
  ...grow('broad-tree', [125305, -4.6, 7], [125280, -7.6, 6.6]),
  // 118.75km, 119.0km: 왼쪽 샛길 너머의 떨기와 나무
  green(118742, 118764, -12, -7, 1.3, 'thicket'), ...grow('broad-tree', [118769, -11, 5], [118775, -12.4, 5.4], [118781, -11.4, 4.6]), green(118994, 119048, -21, -16.5, 2.4, 'thicket'),
  // 120.5km: 왼쪽 갈림길 모퉁이의 나무, 121.0km: 오른쪽 가드레일 밖의 떨기
  ...grow('broad-tree', [120517, -10, 4.8]), green(120513, 120524, -11.4, -8.4, 1.1, 'thicket'), green(120999, 121046, 3.6, 6.4, 1.3, 'thicket'),
  // 122.5km, 123.0km: 오른쪽 가드레일 밖의 나무와 떨기, 123.77km: 왼쪽 비탈 앞의 키 큰 나무
  ...grow('broad-tree', [122487, 8, 7.4], [122512, 7.4, 6.4], [122519, 8.4, 7.6], [122532, 8, 8], [122541, 8.6, 7.6], [123021, 5.8, 4.4], [123027, 6.6, 4.6], [123035, 7.4, 4.8], [123043, 6.8, 4.2], [123784, -10, 10], [123791, -11, 8.8]), green(122502, 122548, 5.9, 8.6, 1.9, 'thicket'), green(123022, 123062, 4.6, 9, 2.3, 'thicket'),
  // 126.37~128.04km: 강 쪽 난간 밖에 드문드문 선 벚나무
  ...grow('cherry-row', [126371, 5.6, 4.6], [126387, 5.7, 4.4], [126403, 5.6, 4.8], [126420, 5.7, 4.5], [126427.5, 5.8, 4.2], [126898, 5.8, 4.4], [126926, 5.7, 4.2], [127229, 5.7, 4.2], [127592, 6, 6], [127972, 5.7, 5], [128003, 5.6, 4.8], [128036, 5.8, 5]),
];
const WORKS: Work[] = [spot('pole', 114546, -7.6, { h: 9 }), spot('pole', 113017, 3.5, { h: 9.5 })];

/** 116.22~116.35km 물가의 은행나무 줄: 갓이 좁고 잎이 밝다(2026-10 참고 자료) */
function tend(w: WaysideDef): WaysideDef[] {
  if (w.kind === 'trees' && typeof w.lat === 'number') {
    if (on(w, 116210, 116340) && Math.abs(w.lat - 3.9) < 0.05) return [{ ...w, species: 'broad-tree', size: w.size * 0.95, wide: 0.55, hue: [1.25, 1.2, 0.75] }];
    if (on(w, 119470, 119560) && w.lat > 0 && w.lat < 9.7) return [];
    if (on(w, 125280, 125310) && w.lat < 0 && w.lat > -9) return [];
  }
  // 120.70km: 왼쪽 어귀의 포장이 땅에 3cm 묻히던 것을 올린다
  if (w.kind === 'patch' && w.mat === 'asphalt' && is(w, 120592, 120752) && w.xz[0][0] === 51792.6) return [{ ...w, up: 0.02 }];
  if (w.kind === 'green') {
    if (w.leaf === 'thicket' && is(w, 119480, 119672)) return [{ ...w, lat: [2.4, 9.6], h: 0.25, leaf: 'verge', to: 119562 }, { ...w, from: 119562 }];
    if (w.leaf === 'rank' && is(w, 119468, 119558)) return [{ ...w, lat: [-13, -4.8] }];
    if (w.leaf === 'rank' && is(w, 118396, 118562)) return [{ ...w, h: 0.5 }];
  }
  return [w];
}
function build(w: Work): Work[] {
  if (w.type === 'east' && w.look === 'pole' && is(w, 114502, 114502)) return [];
  // 116.70~116.83km: 볕에 바랜 밝은 콘크리트이고 가운데 줄이 없다
  if (w.type === 'stripe' && on(w, 116690, 116831) && Math.abs(w.lat + 0.45) < 0.05) return [];
  // 120.50~120.585km 자전거 차로의 칠은 주황이 아니라 분홍 기가 도는 붉은색이다
  if (w.type === 'stripe' && is(w, 120500.5, 120585) && w.color === '#a55a4e') return [{ ...w, color: '#a04a55' }];
  return [w];
}
/** 116.68~116.83km 는 밝은 콘크리트, 124.82~125.75km 는 볕에 바랜 붉은 회색 아스팔트다 */
const paths = (l: NonNullable<SectionDef['paths']>) => l.map((p) => (is(p, 116682, 116832) ? { ...p, tone: 'namCement' as const } : is(p, 124815, 125746) ? { ...p, tone: 'nhFaded' as const } : p));
export const look35 = (d: SectionDef): SectionDef => ({ ...d, paths: d.paths && paths(d.paths), wayside: [...(d.wayside ?? []).flatMap(tend), ...WAYSIDE], works: [...(d.works ?? []).flatMap(build), ...WORKS] });
