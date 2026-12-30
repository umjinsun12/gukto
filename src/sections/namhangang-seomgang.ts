import { E, lone, paint, plants, type Stretch } from './namhangang-chungju-kit';
import { carry } from './namhangang-distance';
import lines from './namhangang-seomgang-lines.json';
import { green, mown } from './namhangang.wayside';
import type { SectionDef, WaysideDef } from './types';

/** 섬강교를 건넌 뒤 섬강로를 160m 더 가 붉은 횡단도로 건너고, 선유길로 되돌아와 다리 밑을 지나는 고리(80.26~80.69km).
 *  받은 노선은 다리 끝에서 난간을 질러 강가로 내려갔다. 참고 지도의 자전거길, OSM, 참고 자료(2025-04, 2026-09)가 모두 이 고리라 2026-12-27 에 바꿨다(scripts/routes/seomgang_loop.py).
 *  폭과 줄, 붉은 칠, 갈림목의 모양은 최근 참고 자료에서 재고, 난간과 돌망태, 표지는 참고 자료를 보고 만들었다. 높이와 비탈은 참고 자료에서 어림했다 */
export const LOOP = 392;
const CUT = 80256, JOIN = 80290;
/** 고리를 넣기 전 거리를 지금 거리로. 68.75km 뒤를 적은 파일은 모두 넣기 전 거리로 적고, seomgang() 이 한 번에 옮긴다. 그 사이는 없어진 길이다 */
export const onto = (s: number): number => (s <= CUT ? s : s >= JOIN ? s + LOOP : CUT + ((s - CUT) * (JOIN + LOOP - CUT)) / (JOIN - CUT));
/** 지금 거리를 넣기 전 거리로 */
export const before = (s: number): number => (s <= CUT ? s : s >= JOIN + LOOP ? s - LOOP : CUT + ((s - CUT) * (JOIN - CUT)) / (JOIN + LOOP - CUT));

// 여기부터는 지금 거리다
const RED = '#81524b', YELLOW = '#c9a13a', WHITE = '#cfcdc4', END = onto(80300);
const patch = (mat: Extract<WaysideDef, { kind: 'patch' }>['mat'], at: number, xz: number[], up?: number): WaysideDef => ({ kind: 'patch', mat, from: at, to: at + 10, xz: [xz], ...(up === undefined ? {} : { up }) });
const rail = (from: number, to: number, pts: [number, number][]) => E('moss', from, to, pts[0][1], { pts: pts.map(([s, l]) => [s - from, l]) });
const PATHS = [
  // 상판 끝의 이음매(80,280m)까지 다리와 같은 단면
  lone(80256, 80280, 'grey', -7.2, 4.3, []), lone(80280, 80372, 'grey', -5.5, 5.4, []), lone(80372, 80400, 'grey', -6.7, 5.1, []), lone(80400, 80430, 'grey', -5.2, 5.1, [], { flatL: 5.4 }),
  // 붉은 횡단도. 둘레의 넓은 바닥은 아래의 patch 가 깐다
  lone(80430, 80470, 'grey', -1.6, 1.6, [], { lane: -9, laneR: 9, flatL: 2.4 }),
  lone(80470, 80500, 'grey', -2.6, 2, [], { lane: -9, laneR: 9, flatL: 3 }), lone(80500, 80606, 'grey', -4.4, 2, [], { lane: -9, laneR: 9 }), lone(80606, 80622, 'grey', -3, 1.8, [], { lane: -9, laneR: 9 }),
  lone(80622, 80654, 'beton', -1.9, 1.4, [], { lane: -9, laneR: 9 }), lone(80654, END, 'beton', -1.5, 1.5, [], { lane: -9, laneR: 9 }),
];
const CUTS: Record<number, string> = { 80280: '섬강교 상판의 이음매', 80430: '찻길에서 붉은 횡단도로 꺾는 자리', 80470: '횡단도에서 선유길로 드는 자리', 80606: '선유길 갈림목' };
const works: Stretch['works'] = [
  // 상판의 남은 20m: 턱과 흰 난간
  ...[-7.1, 4.2].flatMap((l) => [E('wall', 80255, 80278.5, l, { h: 0.3, w: 0.4, color: '#b5b3ab' }), E('seom', 80255, 80278.5, l, { lift: 0.3 })]),
  ...([[-1.5, 0.14, YELLOW], [-5.4, 0.12, WHITE], [2.3, 0.12, WHITE], [2.6, 0.1, WHITE]] as const).map(([l, w, c]) => paint(80254, 80280, l, w, c)),
  paint(80279.2, 80280.2, -1.45, 11, '#a39c86'),
  E('marks', 80280, 80440, 0, { mid: lines.mid as [number, number], lines: lines.lines as [string, number, number, [number, number][]][] }),
  // 노란 과속 방지 칠, 오른쪽 차로의 붉은 띠, 정지선
  { type: 'stripe', from: 80377, to: 80380.6, lat: -1.6, w: 6.8, color: '#cfccc2', hatch: { color: '#d0a02e', w: 0.5, gap: 0.95, skew: -1.3 } },
  ...[80384, 80388, 80392, 80396, 80400, 80404, 80408, 80412, 80416, 80424, 80428].map((s) => paint(s - 0.5, s + 0.5, 0.3, 3, RED)), paint(80420.4, 80420.9, 0.3, 3, WHITE),
  // 선유길: 왼쪽 돌망태, 오른쪽 갈색 윗대와 초록 아랫대의 난간, 붉은 자전거 띠와 그 안의 노란 줄
  E('stone-wall', 80500, 80606, -4.9, { h: 0.75, color: '#b0afa8' }), rail(80455, 80604, [[80455, 2.6], [80460, 4.4], [80466, 4.4], [80474, 2.6], [80480, 2.3], [80604, 2.3]]),
  paint(80563, 80599, 1.05, 1.8, RED), paint(80563, 80599, 0.35, 0.1, YELLOW), paint(80611, 80621, 0.1, 3.3, RED),
  // 갈림목: 노랑 검정 방호벽, 파란 자전거 표지, 그 뒤 난간과 굽은 길 표지
  ...Array.from({ length: 9 }, (_, i) => E('wall', 80614 + i * 1.8, 80615.8 + i * 1.8, 2.5, { h: 0.75, w: 0.3, color: i % 2 ? '#2a2a28' : '#c99f2c' })), E('blue-sign', 80609.5, 80609.5, -4.4, { text: 'plate' }),
  rail(80631, 80651, [[80631, 1.9], [80651, 1.8]]), ...[80634, 80641, 80648].map((s) => E('chevron', s, s, 2.3, { w: -1 })), E('pole', 80645, 80645, -3, { text: 'tape' }), ...[80515, 80562].map((s) => E('pole', s, s, -6.4)), E('pole', 80452, 80452, 6.4),
  // 다리를 지난 어귀의 볼라드와 파란 안내판
  ...[-1.35, 1.35].map((l) => E('bollards', 80676, 80676, l)), E('mile', 80679, 80679, 2.6, { text: '국토종주|남한강' }),
];
const wayside: WaysideDef[] = [
  // 횡단도 둘레: 섬강로와 선유길이 만나는 넓은 바닥(참고 자료에서 잰 좌표)
  patch('asphalt', 80430, [39027.6, 32964.6, 39030.1, 32958.9, 39040.9, 32963.6, 39052.5, 32971.9, 39057, 32975.4, 39070, 32979.3, 39070, 32991.9, 39047.8, 32985.6, 39034, 32981]),
  // 갈림목에서 북쪽으로 갈라지는 선유길 어귀, 다리 앞 콘크리트 어귀
  patch('asphalt', 80606, [38903.5, 32902, 38906, 32897.6, 38908.5, 32894, 38911, 32887, 38915.6, 32887, 38916, 32895.6, 38919.5, 32900.3, 38914, 32904]),
  patch('concrete', 80650, [38879.4, 32902.2, 38872, 32904.3, 38861.5, 32907.4, 38871.6, 32911.2, 38873.2, 32907.6]),
  // 갈림목 서쪽의 갈아 둔 밭
  patch('till', 80620, [38851, 32896.5, 38862, 32898.8, 38884, 32892.5, 38904, 32888.5, 38908, 32880, 38911, 32868, 38918, 32857, 38934, 32842, 38905, 32834.5, 38890, 32832, 38880, 32848, 38866, 32868, 38852, 32884]),
  // 풀과 칡
  mown(80282, 80374, -7.6, 7.4), mown(80374, 80425, -8, 7), mown(80385, 80428, 7, 28), mown(80500, 80606, -5.6, 3.4), mown(80622, END, -3, 3.2),
  green(80284, 80374, 6.4, 20, 1.2, 'kudzu'), green(80284, 80368, -8.6, -6.6, 0.7, 'rank'), green(80368, 80410, -9.4, -7.4, 0.7, 'rank'), green(80505, 80535, -10, -5.4, 0.9, 'kudzu'), green(80535, 80604, -15, -5.4, 0.9, 'kudzu'), green(80490, 80604, 2.8, 8, 0.8, 'rank'),
  green(80612, 80654, -12, -2.8, 1.2, 'kudzu'), green(80632, 80650, 2.6, 7, 0.9, 'kudzu'), green(80655, 80674, -13, -2.6, 1.1, 'kudzu'), green(80674, END, -26, -8, 1.3, 'kudzu'), green(80262, 80283, 7.5, 24, 1.2, 'kudzu'), plants(80683, -14, 9, 'broad-tree'), plants(80688, -21, 10.8, 'broad-tree'), plants(80691, -13, 8, 'broad-tree'), green(80676, END, -8, -2.4, 1.1, 'rank'), green(80680, END, 2.2, 8, 0.8, 'rank'),
];
/** 넣기 전 거리로 적은 정의를 지금 거리로 옮기고 고리의 길가를 더한다. 남한강 정의의 맨 바깥에서 한 번만 부른다 */
export function seomgang(d: SectionDef): SectionDef {
  const m = carry(d, onto);
  return {
    ...m, paths: [...(m.paths ?? []), ...PATHS.map((p) => (CUTS[p.from] ? { ...p, cut: CUTS[p.from] } : p))].sort((a, b) => a.from - b.from), works: [...(m.works ?? []), ...works], wayside: [...(m.wayside ?? []), ...wayside],
    // 다리 위아래로 길이 겹치는 자리: 숲 자료의 나무가 상판을 뚫고 올라오지 않게 한다
    noLone: [...(m.noLone ?? []), [80200, 80290], [80636, END]],
  };
}
