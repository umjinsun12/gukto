import type { WorkDef } from '../world/namhangang-works';
import type { SectionDef, WaysideDef } from './types';

/** 107~128.4km 를 0.25km 마다 참고 자료에 견주어 가장 다른 곳을 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  참고 자료는 108.25~111.75km 가 2023-03, 112~116.75km·119.75~124km 가 2026-10, 나머지는 2015-09 이다. 옆 거리는 참고 자료에서 쟀고, 높이와 길이의 끝은 사진 사이의 어림이다.
 *  논밭 바닥, 121.42~121.54km 벽, 123.44~123.78km 봉은 다른 파일이 맡는다 */
type E = Extract<WorkDef, { type: 'east' }>;
type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Leaf): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const paint = (from: number, to: number, lat: number, w: number, color: string): WorkDef => ({ type: 'stripe', from, to, lat, w, color });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const every = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const CONCRETE = '#b9b6aa', BLACK = '#26292a', RED = '#c8301f';
/** 110km 어름부터 난간의 파랑이 짙어진다(109.25km 는 밝고 109.75km 는 짙다) */
const NAVY = 109500;
/** 124km: 찻길과 자전거길 사이의 분리대. 하나마다 색이 바뀐다 */
const RAINBOW = ['#c9552f', '#b3203a', '#5d5191', '#3f6488', '#6b9cba', '#4d9385', '#cfae35'];

const wayside: WaysideDef[] = [
  // 109.7~110.26km 파란 난간 밑의 콘크리트 턱
  { kind: 'pave', from: 109700, to: 110262, lat: [-2.3, -1.65], mat: 'concrete' },
  // 113.0km 오른쪽 도랑가로 휘어 가는 보행로(노선 거리 112996~113033)
  { kind: 'patch', mat: 'cement', from: 112996, to: 113033, xz: [[49204.2, 55296.27, 49204.13, 55298.62, 49204.1, 55301.6, 49204.14, 55304.11, 49204.42, 55306.7, 49205.21, 55309.48, 49206.16, 55312.14, 49207.01, 55314.52, 49207.89, 55316.72, 49208.89, 55318.61, 49209.68, 55320.19, 49210.07, 55321.32, 49210.04, 55322.32, 49209.26, 55323.92, 49207.9, 55325.9, 49205.79, 55328.5, 49203.94, 55330.65, 49205.46, 55331.95, 49207.32, 55329.78, 49209.5, 55327.1, 49210.99, 55324.93, 49211.96, 55322.88, 49212.05, 55321.03, 49211.52, 55319.41, 49210.67, 55317.7, 49209.71, 55315.88, 49208.88, 55313.81, 49208.04, 55311.46, 49207.11, 55308.87, 49206.38, 55306.3, 49206.14, 55303.99, 49206.1, 55301.6, 49206.13, 55298.66, 49206.2, 55296.33]] },
  // 115.7~116.1km 양쪽의 콘크리트 물길
  { kind: 'pave', from: 115692, to: 116100, lat: [2, 2.9], mat: 'concrete' }, { kind: 'pave', from: 115692, to: 116100, lat: [-6.1, -5.3], mat: 'concrete' },
  // 122.19~122.32km 자전거 차로의 바닥
  { kind: 'pave', from: 122186, to: 122272, lat: [3.7, 4.9], mat: 'asphalt' },
  // 128.25~128.36km 보도와의 사이에 심은 낮은 산울타리
  green(128248, 128360, [-2.85, -1.95], 1.3, 'thicket'),
  // 128.35km 뒤로 왼쪽으로 휘어 연못을 돌아가는 보행로. 지도의 길은 줄 그은 찻길로 그려져 빼고 여기서 그린다
  { kind: 'patch', mat: 'namCream', from: 128350, to: 128400, xz: [[52405.66, 60833.02, 52404.65, 60834.37, 52403.15, 60836.86, 52401.27, 60840.99, 52399.47, 60845.34, 52398.25, 60848.52, 52397.41, 60851.45, 52396.93, 60854.43, 52396.85, 60857.39, 52397.16, 60860.17, 52397.75, 60863.15, 52398.56, 60867.12, 52399.5, 60871.47, 52400.4, 60875.86, 52401.37, 60880.16, 52402.35, 60883.68, 52403.65, 60887.4, 52405.53, 60892.2, 52408.14, 60897.92, 52411.92, 60905.06, 52416.15, 60912.32, 52420.26, 60918.43, 52424.19, 60923.72, 52427.7, 60927.96, 52430.72, 60931.45, 52433.32, 60934.86, 52435.14, 60937.36, 52438.86, 60934.64, 52437.0, 60932.1, 52434.28, 60928.55, 52431.22, 60924.99, 52427.81, 60920.88, 52424.02, 60915.78, 52420.05, 60909.88, 52415.94, 60902.83, 52412.26, 60895.88, 52409.76, 60890.4, 52407.95, 60885.8, 52406.73, 60882.3, 52405.83, 60879.04, 52404.9, 60874.9, 52404.0, 60870.53, 52403.06, 60866.18, 52402.25, 60862.25, 52401.71, 60859.46, 52401.45, 60857.21, 52401.52, 60854.86, 52401.89, 60852.45, 52402.61, 60850.0, 52403.73, 60847.06, 52405.49, 60842.82, 52407.25, 60838.94, 52408.5, 60836.89, 52409.34, 60835.78]] },
  // 128.37km 정자의 돌마당과 연못 자리에는 풀을 심지 않는다. 모형의 자리는 core/namhangang-tangeumdae-at.ts
  { kind: 'pave', from: 128364, to: 128382, lat: [-21, -9.6], mat: 'concrete', hidden: true }, { kind: 'pave', from: 128349, to: 128400, lat: [-68, -25], mat: 'concrete', hidden: true },
];

const works: WorkDef[] = [
  // 109.218km 오른쪽 농로 건너의 통신탑. 자리는 참고 자료 셋의 방위가 만나는 점, 높이는 그 거리로 쟀다(꼭대기가 길보다 23m 높다)
  E('monopole', 109217.7, 109217.7, 32.2, { h: 25.5 }),
  // 112km 찻길과 데크 사이의 가드레일(어귀에서 끊긴다), 굵은 쇠기둥, 어귀 왼쪽의 쇠살 울타리
  E('guard2', 111952, 111974, 2.75), E('guard2', 111993, 112083, 2.75), E('pole', 111994, 111994, 2.3, { h: 11 }), E('picket', 111962, 111985, -2.5),
  // 113.0km 보행로 양쪽의 짙은 살 난간
  E('railing113', 112997, 113031, 3, { pts: [[0, 2.7], [4, 4.3], [9, 5.65], [15, 5.55], [20, 4.85], [24, 3.85], [28, 4.6], [34, 9]] }), E('railing113', 112997, 113028, 5, { pts: [[0, 4.9], [4, 6.5], [9, 7.75], [15, 7.65], [20, 6.95], [24, 5.95], [27, 6], [31, 9.4]] }),
  // 114.69~115.03km 왼쪽 산 밑의 가드레일과 114.7~114.82km 오른쪽 밭 가의 콘크리트 턱
  E('beam', 114690, 114752, -7), E('beam', 114752, 114950, -9), E('beam', 114952, 115028, -6.7), E('wall', 114700, 114738, 2.3, { h: 0.2, w: 0.3, color: CONCRETE }), E('wall', 114752, 114822, 2.1, { h: 0.2, w: 0.3, color: CONCRETE }),
  // 114.98~115.04km 오른쪽 축사의 파란 골철판 벽
  // 115.69~116.1km 물길 바깥의 낮은 턱과 116km 의 전봇대
  E('wall', 115692, 116100, 3, { h: 0.18, w: 0.16, color: CONCRETE }), E('wall', 115692, 116100, -6.2, { h: 0.18, w: 0.16, color: CONCRETE }), E('pole', 116003, 116003, -7.3, { h: 9 }), E('pole', 116012, 116012, 3.6, { h: 9 }),
  // 120.17~120.29km 오른쪽, 120.66~120.8km 양쪽 가드레일
  E('beam', 120168, 120291, 2.95), E('beam', 120736, 120804, 2.65), E('beam', 120662, 120720, -6.25), E('beam', 120722, 120746, -6.75),
  // 122km 노랑과 흰 줄이 번갈아 있는 방지턱, 고가 밑 왼쪽의 가드레일
  ...every(-4.3, 1.4, 0.9).map((lat) => paint(122003, 122006.6, lat, 0.45, '#c99a2c')), E('beam', 121962, 122024, -6.7),
  // 122.19~122.37km 자전거 차로를 가르는 봉과 멈춤 턱, 흰 줄, 바깥 가드레일
  paint(122092, 122272, 2.4, 0.12, '#cfcdc4'), paint(122272, 122372, 2.4, 0.12, '#cfcdc4'), E('beam', 122186, 122262, 5.05), E('beam', 122266, 122326, 5.1),
  ...every(122188, 122368, 4.1).flatMap((s, i) => [E('bollards', s, s, 2.9, { h: 0.78, color: RED }), E('kerbstone', s - 0.6, s + 0.6, 2.9, { h: 0.13, w: 0.27, color: i % 2 ? '#2b2b2a' : '#c99a1c' }), E('bollards', s + 2.05, s + 2.05, 2.9, { h: 0.78, color: BLACK })]),
  // 122.73~123.43km 검은 바탕에 흰 띠의 봉이 끊기지 않는다. 123km 가드레일도 이어진다
  ...every(122732, 123432, 5).map((s) => E('bollards', s, s, s < 123250 ? -0.8 : -0.58, { h: 0.78, color: BLACK })), E('beam', 123004, 123022, 3),
  // 123.24~123.26km 왼쪽의 낮은 콘크리트 옹벽과 그 위에 한 줄로 놓은 큰 돌
  E('crags', 123243, 123257, -10.1, { h: 0.4 }),
  E('wall', 123242, 123259, -9.2, { h: 0.75, w: 0.3, color: '#a39e90' }),
  // 123.99~124.12km 색이 하나씩 바뀌는 분리대. 가드레일은 124.02km 까지 이어지고 그 뒤가 갈색 난간이다
  ...every(123992, 124112, 2.6).map((s, i) => E('kerbstone', s, s + 1.7, -0.62, { h: 0.62, w: 0.24, color: RAINBOW[i % RAINBOW.length] })),
];

function plant(w: WaysideDef): WaysideDef[] {
  // 탄금대: 보행로는 128.35km 까지만 노선을 따라가고, 연못 속에 서 있던 두 나무는 섬과 연못가로, 보행로에 걸린 두 나무는 길가로 옮긴다
  if (w.kind === 'path' && w.mat === 'cream' && w.pts[0][0] === 127994) return [{ ...w, pts: w.pts.filter(([s]) => s < 128353) }];
  if (w.kind === 'trees' && w.from === 128372 && w.lat === -36) return [{ ...w, from: 128381.6, to: 128382, lat: -45.2, size: 5.6 }];
  if (w.kind === 'trees' && w.from === 128388 && w.lat === -42) return [{ ...w, from: 128372.4, to: 128372.8, lat: -28.6, size: 4.6 }];
  if (w.kind === 'trees' && w.from === 128399 && w.lat === -25.1) return [{ ...w, lat: -28.2 }];
  if (w.kind === 'trees' && w.from === 128399 && w.lat === -21.2) return [{ ...w, lat: -23.4 }];
  if (w.kind !== 'green') return [w];
  // 112km 데크와 가드레일 사이는 덤불이 아니라 낮은 풀이다. 왼쪽 울타리 자리의 덤불은 울타리 밖으로 물린다
  if (w.leaf === 'kudzu' && near(w.from, 111998.4) && w.lat[0] > 0) return [{ ...w, h: 0.2, leaf: 'verge' }];
  if (w.leaf === 'thicket' && near(w.from, 111956.5)) return [{ ...w, lat: [-14, -3.2] }];
  // 113km 보행로 자리의 덤불은 보행로 바깥에 있다
  if (w.leaf === 'thicket' && near(w.from, 112992) && w.lat[0] === 3) return [{ ...w, to: 113022, lat: [8.4, 11.5] }];
  // 114.75km 오른쪽은 턱 바로 뒤가 밭이다
  if (w.leaf === 'thicket' && near(w.from, 114746)) return [{ ...w, h: 0.5, leaf: 'weedy' }];
  // 116km 오른쪽 풀은 물길 바깥에서 시작한다
  if (w.leaf === 'weedy' && near(w.from, 115892) && w.lat[0] === 2.4) return [{ ...w, lat: [3.2, 4.4] }];
  return [w];
}
function build(w: WorkDef): WorkDef[] {
  if (w.type === 'stripe' && ((near(w.from, 122092) && w.lat > 3.3 && w.lat < 3.4) || (near(w.from, 122272) && w.lat > 4.1 && w.lat < 4.2))) return [];
  if (w.type !== 'east') return [w];
  if (w.look === 'levee' && w.from > 108700 && w.from < 110454) return w.to > NAVY ? [{ ...w, look: 'river', to: NAVY }, { ...w, look: 'rivernavy', from: NAVY }] : [{ ...w, look: 'river' }];
  if (w.look === 'wall' && near(w.from, 115682) && w.lat === -6) return [];
  if (w.look === 'bollards' && !w.color && w.lat === -0.8 && w.from > 122700 && w.from < 123200) return [];
  // 탄금대 잔디밭 가의 검은 말뚝은 더 높고 촘촘하다
  if (w.look === 'bollards' && w.lat === -8.8 && w.from > 127900) return [{ ...w, h: 0.78 }, { ...w, from: w.from + 2.5, to: w.to + 2.5, h: 0.78 }];
  if (w.look === 'wall' && w.lat === -0.62 && w.from > 123990 && w.from < 124120) return [];
  if (w.look === 'beam' && near(w.from, 123768)) return [{ ...w, to: 124022 }];
  if (w.look === 'umber' && near(w.from, 123992)) return [{ ...w, from: 124022 }];
  return [w];
}
/** 114.25km 왼쪽에는 가드레일이 없다(2026-10). 114.47km 뒤의 것은 그대로 둔다 */
const rails = (d: SectionDef): SectionDef['fences'] => d.fences && { ...d.fences, known: d.fences.known.flatMap((f) => (f.side === -1 && near(f.from, 114192) ? [{ ...f, from: 114400 }] : [f])) };
export const look107 = (d: SectionDef): SectionDef => ({ ...d, wayside: [...(d.wayside ?? []).flatMap(plant), ...wayside], works: [...(d.works ?? []).flatMap(build), ...works], fences: rails(d), dropRoads: [...(d.dropRoads ?? []), { from: 0, to: 400000, lat: [0, 0], names: [''], box: [52395, 60860, 52441, 60938] }] });
