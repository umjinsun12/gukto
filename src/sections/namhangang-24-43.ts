import type { WorkDef } from '../world/namhangang-works';
import type { FenceDef, PaveKind, SectionDef, WaysideDef } from './types';

/** 24~43km 를 0.25km 마다 참고 자료에 견주어 가장 다른 곳을 고친 것(2026-12-28). 거리는 모두 지금 거리다.
 *  자리는 참고 자료에서 재고, 벽과 지붕의 높이는 참고 자료의 카메라 높이(2.4m)를 자로 삼은 어림이다 */
type E = Extract<WorkDef, { type: 'east' }>;
const E = (look: E['look'], from: number, to: number, lat: number, more: Partial<E> = {}): WorkDef => ({ type: 'east', look, from, to, lat, ...more });
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const pave = (from: number, to: number, lat: [number, number], mat: PaveKind): WaysideDef => ({ kind: 'pave', from, to, lat, mat });
const near = (a: number, b: number) => Math.abs(a - b) < 2;
/** [a, b] 를 비운 나머지 토막 */
const without = <T extends { from: number; to: number }>(w: T, a: number, b: number): T[] => [...(w.from < a ? [{ ...w, to: Math.min(w.to, a) }] : []), ...(w.to > b ? [{ ...w, from: Math.max(w.from, b) }] : [])];

function plant(w: WaysideDef): WaysideDef[] {
  if (!('from' in w)) return w.kind === 'path' && w.mat === 'blush' && near(w.pts[0][0], 32535) ? [{ ...w, pts: [[32535, 13], [32589, 19], [32621, 24], [32653, 19], [32700, 13.4], [32746, 9]] }, { ...w, pts: [[32808, 6], [32830, 10], [32880, 15]] }] : [w];
  const right = w.kind !== 'house' && 'lat' in w && (Array.isArray(w.lat) ? w.lat[0] : w.lat) > 0;
  // 25.87~26.08km 오른쪽: 키 큰 덤불이 아니라 난간 너머로 트인 낮은 풀이다. 덤불은 고가 가까이에서 시작한다(2015-07 참고 자료, 94번 자료)
  if (right && near(w.from, 25872) && near(w.to, 26118) && w.kind === 'green') return w.h > 1 ? [{ ...w, from: 26084 }, { ...w, to: 26084, h: 0.45, leaf: 'rank' }] : [w];
  if (right && near(w.from, 25880) && near(w.to, 26118) && w.kind === 'trees') return [{ ...w, from: 26086 }];
  // 26.46~26.56km 왼쪽: 난간 너머 낮은 풀 비탈
  if (!right && near(w.from, 26352) && near(w.to, 26560) && w.kind === 'green' && w.h > 1) return [{ ...w, to: 26462 }, { ...w, from: 26462, h: 0.6, leaf: 'rank' }];
  if (w.kind === 'patch' && w.mat === 'asphalt' && w.from === 28454 && w.to === 28514) return [];
  // 30.5~31.17km: 돌을 붙인 비탈을 풀이 거의 덮었다
  if (near(w.from, 30500) && near(w.to, 31166) && w.kind === 'green') return [{ ...w, lat: [-9.4, -2.8], h: 0.3 }, { ...w, from: 30501, lat: [-9.2, -2.9], h: 0.26 }, { ...w, from: 30502, lat: [-9, -3], h: 0.22 }];
  // 31.23~31.26km 왼쪽: 비탈을 덮은 아스팔트 대신 위에서 내려오는 갈래 길과 덩굴 덮인 바위(2015-07 참고 자료)
  if (near(w.from, 31232) && near(w.to, 31262) && w.kind === 'pave') return [];
  // 42.74~42.8km 왼쪽: 키 큰 덤불 자리에 돌턱이 선다
  if (!right && w.kind === 'green' && w.from < 42738 && w.to > 42765 && w.from > 42400 && w.lat[0] <= -8) return without(w, 42736, 42796);
  if (w.kind === 'trees' && w.from > 42736 && w.to < 42796 && w.lat > -8.4 && w.lat < -3) return [{ ...w, lat: -8.6 }];
  // 25.69~25.77km 오른쪽은 덤불이 아니라 다져진 흙 갓길이고, 그 뒤에 회색 건물이 있다(2021-05 참고 자료)
  if (right && near(w.from, 25560) && near(w.to, 25760) && w.kind === 'green') return [{ ...w, to: 25690 }];
  // 37.0km 왼쪽은 칡이 아니라 낮은 돌벽 뒤의 화단과 텃밭이다
  if (!right && near(w.from, 36990) && near(w.to, 37330) && w.kind === 'green') return [{ ...w, from: 37058 }];
  // 32.74~32.81km 오른쪽: 풀 대신 보도블록 마당
  if (right && near(w.from, 32690) && near(w.to, 32890) && w.kind === 'green') return without(w, 32741, 32808);
  return [w];
}
function build(w: WorkDef): WorkDef[] {
  if (!('from' in w)) return [w];
  if (w.type === 'east' && w.look === 'dark' && near(w.from, 31604)) return without(w, 32741, 32808);
  // 36.64~36.85km 오른쪽 난간이 이어진다(2015-07 참고 자료)
  if (w.type === 'east' && w.look === 'tube' && near(w.to, 36636) && w.lat > 0) return [{ ...w, to: 36852 }];
  // 37.1~37.25km 옹벽은 큰길 어귀(37.11km) 뒤에서 시작하는 두 단이다. 아래에 다시 세운다
  if ((w.type === 'block-wall' || w.type === 'drape') && w.lat > 0 && w.from > 37005 && w.to < 37300) return [];
  return [w];
}
const wall = (from: number, to: number, lat: number, h: number): WorkDef => ({ type: 'block-wall', from, to, lat, h, clean: true });
const CHALK = '#d6d5cd';
type Line = [string, number, number, [number, number][]];
/** 주차 칸을 나누는 줄: 노선 거리와 옆 거리의 처음, 끝 */
const STALLS: [number, number, number][] = [36969.7, 36972.6, 36975, 36977.4, 36979.9, 36982.4, 36985, 36987.5, 36989.9, 36992.2, 36994.5, 36996.9, 36999.2, 37001.4, 37003.4].map((s, i) => [s, 4.6 - i * 0.04, 10.5 - i * 0.1]);
const works: WorkDef[] = [
  ...[30454, 30518, 30814].map((s) => E('stairs', s, s, -2.6, { w: -9.5 })),
  // 30.44~31.14km 오른쪽 가드레일은 흰빛이 아니라 은회색이다(2015-07 참고 자료)
  E('beam', 30440, 31140, 2.5),
  // 31.25km 덩굴 덮인 바위
  E('riprap', 31246, 31276, -3.4, { h: 0.5 }),
  // 32.75km 휜 지붕의 긴 그늘막, 작은 창고와 흰 그늘막(지붕 너비와 자리는 참고 자료)
  ...([[32748.6, 9.3, 32756, 11.4], [32756, 11.4, 32765, 12.8], [32765, 12.8, 32777, 12.4], [32777, 12.4, 32788, 12.7]] as const).map(([a, l, b, m]) => E('canopy', a, b, l, { lat2: m, w: 2.8, h: 2.7, lift: 0.09, color: '#b3bbbd' })),
  E('canopy', 32795.4, 32799, 10.4, { w: 4, h: 2.6, color: '#d8d9d5' }), E('canopy', 32744.2, 32747.4, 13.4, { w: 2.6, h: 2.3, color: '#9a9d9b' }),
  // 42.75km 왼쪽: 자연석을 쌓은 턱과 그 앞에 포개 세운 장독 줄(2015-07 참고 자료. 끝은 참고 자료에서 어둡게 가려 어림)
  E('riprap', 42738, 42794, -6.2, { h: 0.62 }), E('jars', 42752, 42788, -5.3),
  // 37.11~37.25km 두 단 옹벽: 앞단 위 턱에서 덩굴이 늘어지고 그 뒤로 뒷단이 솟는다(132번 자료 2026-08)
  wall(37112, 37200, 4.7, 3), wall(37200, 37228, 4.7, 2.4), wall(37228, 37250, 4.7, 1.5), wall(37117, 37200, 7.2, 6), wall(37200, 37228, 7, 4.4), wall(37228, 37246, 6.8, 2.6),
  { type: 'drape', from: 37112, to: 37228, lat: 4.62, h: 2.9, drop: 0.5, leaf: 0.3 },
  // 37.26~37.31km 집터 옹벽: 가까운 쪽이 3m 남짓이고 길이 오르는 만큼 낮아진다. 위에 흰 난간(2026-08)
  ...Array.from({ length: 12 }, (_, i) => wall(37259.5 + i * 4, 37263.5 + i * 4, 5.1, +(3.1 - i * 0.21).toFixed(2))), ...Array.from({ length: 6 }, (_, i) => E('crest', 37259.7 + i * 4, 37263.5 + i * 4, 5.3, { lift: +(3.15 - i * 0.21).toFixed(2) })),
  // 37.0km 왼쪽: 화단을 받친 낮은 돌벽. 37.02km 마당 어귀에서 끊긴다(2026-08 참고 자료)
  E('stone-wall', 36981, 37018, -7.5, { h: 0.78, color: '#857b6a', text: 'ashlar' }), E('stone-wall', 37027.5, 37057, -7.5, { h: 0.7, color: '#857b6a', text: 'ashlar' }),
  // 37.0km 오른쪽: 길가 주차 칸 열둘과 빗금 칸
  E('marks', 36985, 36986, 0, { along: true, lines: [[CHALK, 0.12, 0, [[36968, 4.5], [36985, 4.6], [37005.8, 3.9]]], ...STALLS.map(([s, a, b]): Line => [CHALK, 0.1, 0, [[s, a], [s + 0.2, b]]]), ...[4.5, 5.5, 6.5, 7.5, 8.5].map((l): Line => [CHALK, 0.1, 0, [[37003.4, l + 0.5], [37005.6, l]]]), [CHALK, 0.1, 0, [[37005.7, 3.9], [37005.6, 8.7]]]] }),
  // 25.75km 오른쪽 회색 건물(2021-05 참고 자료, 자리는 참고 자료, 높이는 어림)
  E('annex', 25745.2, 25772, 7.95, { w: 5.95, h: 6.4 }),
];
const wayside: WaysideDef[] = [
  // 28.44~28.5km 오른쪽: 길에 붙은 밝은 가게 마당
  pave(28437, 28476, [2.2, 4.6], 'namCream'), pave(28476, 28504, [2.2, 13], 'namCream'), pave(28440, 28476, [4.6, 10], 'asphalt'),
  { kind: 'path', mat: 'asphalt', w: 3, snug: true, pts: [[31224.5, -11], [31227.5, -7.2], [31231, -4.6], [31236.5, -3.2]] }, pave(31234, 31251, [1.8, 5.4], 'asphalt'),
  green(31248, 31264, [-7.6, -5], 1.7, 'creeper'), green(31247, 31275, [-5.2, -4.1], 0.8, 'creeper'),
  pave(32742, 32806, [2.1, 7.6], 'blush'), pave(32748, 32792, [7.6, 11.4], 'blush'), pave(32756, 32790, [11.4, 14], 'blush'), pave(32792, 32806, [7.6, 11.6], 'blush'),
  // 37.01~37.1km 오른쪽은 옹벽 없이 풀과 마당 어귀다
  green(37031, 37056, [4.8, 9], 0.6, 'rank'), pave(37058, 37066, [4, 16], 'dirt'), green(37068, 37089, [4.8, 9], 0.6, 'rank'), green(37112, 37246, [5, 6.6], 0.5, 'creeper'),
  // 37.24~37.255km 오른쪽: 집 어귀 앞을 가린 큰 떨기와 나무, 그 옆 집으로 드는 길(2026-08)
  green(37246.5, 37254, [5.6, 13], 2.6, 'thicket'), green(37236, 37247, [7.6, 14], 1.4, 'thicket'), pave(37255.4, 37258.8, [3.6, 13.5], 'concrete'), green(37272, 37300, [6.2, 8], 0.8, 'thicket'),
  ...[[37247, 9.6, 5.6], [37250.6, 8.4, 5], [37251.8, 12.4, 6.4], [37243.5, 13.4, 5.8], [37239, 16, 6.2], [37274.5, 8.6, 4.6]].map(([s, lat, size]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.4, lat, gap: 1, size, species: 'broad-tree' })),
  // 37.0km 왼쪽 화단과 텃밭
  pave(36981, 37018, [-13.5, -7.8], 'loam'), ...([[36981, 36993, -10.6, -7.9, 1.5, 'tall'], [36982, 36992, -13.2, -10.8, 1.7, 'bush'], [36994, 37002, -8.7, -7.9, 1.25, 'flower'], [37005, 37011, -8.8, -7.9, 1.25, 'azalea'], [37012, 37018, -8.8, -7.9, 1.25, 'flower'], [36997, 37000, -10.6, -9.2, 0.9, 'bush'], [37002.5, 37005, -9.6, -8.2, 0.9, 'bush'], [37008, 37011.5, -11.4, -9.8, 1.1, 'bush'], [37014, 37017.5, -10.8, -9.2, 0.9, 'bush'], [36996, 37018, -13.4, -12, 1.6, 'bush'], [37027.5, 37057, -9, -7.9, 1.25, 'flower'], [37028, 37057, -12.3, -9.2, 1, 'bush']] as const).map(([f, e, a, b, h, leaf]): WaysideDef => ({ kind: 'green', from: f, to: e, lat: [a, b], h, leaf, over: false, sure: true })),
  // 화단의 다듬은 소나무와 둥근 향나무(2026-08 참고 자료, 자리는 어림)
  ...([[36995, -11, 0.2, 'redpine'], [37001, -11.2, 0.22, 'redpine'], [37006.5, -10.8, 0.19, 'redpine'], [37012.5, -11.8, 0.22, 'redpine'], /* 31.27km 오른쪽 물가 비탈의 큰 잣나무 두 그루(2015-07 참고 자료, 키는 어림) */ [31269, 5.8, 0.68, 'nutpineA'], [31272.5, 6.6, 0.74, 'nutpineA']] as const).map(([s, lat, size, species]): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.4, lat, gap: 1, size, species })),
  // 25.69~25.77km 오른쪽 흙 갓길과 건물 앞 풀
  pave(25690, 25773, [2.4, 6.9], 'dirt'), green(25746, 25772, [6.9, 7.7], 0.5, 'rank'),
];
const fences: FenceDef[] = [{ from: 25872, to: 26084, side: 1, style: 'panel' }, { from: 26462, to: 26500, side: 1, style: 'panel' }, { from: 26462, to: 26560, side: -1, style: 'panel' }, { from: 28438, to: 28520, side: -1, style: 'panel' }, { from: 31262, to: 31345, side: -1, style: 'timber', pales: true }];

export const look24 = (d: SectionDef): SectionDef => ({
  ...d,
  // 고도 자료에서는 길 오른쪽이 둔덕이지만 참고 자료에서는 26.0km 는 길보다 낮은 터, 32.75km 는 길과 같은 높이의 마당과 그 밑의 운동장이다(높이는 어림)
  relief: [...(d.relief ?? []), { from: 25874, to: 26080, lat: [6, 40], dy: -1.8, ramp: 12 }, { from: 32742, to: 32806, lat: [2.1, 14.4], dy: 0, ramp: 5 }, { from: 32742, to: 32802, lat: [15.6, 40], dy: -0.7, ramp: 8 }, /* 37.26km 집은 옹벽 위의 터에 있다(높이는 어림) */ ...[[37260, 37272, 2.8], [37272, 37284, 2.2], [37284, 37296, 1.5], [37296, 37307, 0.9]].map(([from, to, dy]) => ({ from, to, lat: [6, 24] as [number, number], dy, ramp: 1.5 }))],
  // 31.248~31.346km 나무 데크: 시작은 2015-07 참고 자료의 가로줄, 끝은 참고 자료에서 바닥이 아스팔트로 바뀌는 곳
  surfaces: [...(d.surfaces ?? []), { from: 31248, to: 31346, kind: 'wood', color: '#f0f6e2' }],
  fences: d.fences && { ...d.fences, known: [...fences, ...d.fences.known.map((f) => (f.style === 'guard' && near(f.from, 30560) ? { ...f, from: 30440, style: 'none' as const } : /* 28.41km 뒤 난간은 오른쪽 가게 마당 쪽이 아니라 왼쪽 비탈에 있다 */ near(f.from, 28300) && f.side === 1 ? { ...f, to: 28412 } : f))] },
  wayside: [...(d.wayside ?? []).flatMap(plant), ...wayside], works: [...(d.works ?? []).flatMap(build), ...works],
});
