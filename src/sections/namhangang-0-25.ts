import type { WorkDef } from '../world/namhangang-works';
import { f, green, mown } from './namhangang.wayside';
import land from './namhangang-0-25-land.json';
import type { SectionDef, WaysideDef } from './types';

/** 0~25km 를 최근 참고 자료로 다시 훑어 더한 것. 거리는 모두 지금 거리라 renumber 를 거치지 않는다.
 *  자리와 갓 폭은 노선을 따라 곧게 편 참고 자료에서 쟀고, 키는 갓 폭에서 어림했다 */
const row = (from: number, to: number, lat: number, gap: number, crown: number): WaysideDef => ({ kind: 'trees', from, to, lat, gap, size: +(crown * 0.95 + 0.4).toFixed(1), species: 'cherry-tree' });
const one = (s: number, lat: number, h: number, species: 'broad-tree' | 'weeping' | 'cherry-tree' = 'broad-tree'): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.4, lat, gap: 1, size: h, species });
const both = (from: number, to: number, gap: number, crown: number) => [row(from, to, -2.9, gap, crown), row(from + gap / 2, to, 3.3, gap, crown)];
/** 팔당역 앞 강가 숲(1.0~1.75km)과 팔당댐 아래 자갈밭(2.4~4.45km)의 나무와 떨기. g 나무, b 떨기 */
export const grove = (list: [number, number, number, string][]) => list.map(([s, l, h, k]): WaysideDef => (k === 'b' ? green(s - h * 0.8, s + h * 0.8, l - h * 0.8, l + h * 0.8, h, 'bush') : one(s, l, h)));
const added: WaysideDef[] = [
  ...grove(land.trees as [number, number, number, string][]),
  // 16.4~17.0km(15.97~16.44km 는 namhangang-sinwon.ts): 마을 앞 주차 자리의 큰 나무와 버드나무, 큰길 건너 가로수
  one(16488, -11.4, 11), ...[16751, 16764, 16780, 16794].map((s) => one(s, -4.6, 8.2)), one(16770, -17.5, 8.2), one(16852, -24, 11, 'weeping'), one(16857, -10.6, 6),
  ...[[16692, 32.6], [16703, 32], [16715, 32], [16722, 32], [16745, 31.4], [16753, 29.4], [16769, 26.6], [16774, 26.4], [16780, 26.4], [16793, 26.6], [16798, 26.6], [16804, 26.8], [16810, 26.8], [16815, 26.8], [16825, 27.2], [16852, 23.4], [16858, 23.4], [16864, 23], [16871, 23], [16877, 23], [16883, 23], [16890, 23], [16901, 23], [16907, 23], [16913, 23], [16926, 23], [16932, 23], [16943, 23.4], [16948, 24], [16954, 25.4]].map(([s, l]) => one(s, l, 5.2, 'cherry-tree')),
  { kind: 'path', mat: 'cream', w: 3, pts: [[16652, 34], [16661, 37], [16700, 37.2], [16741, 35.6], [16753, 33.6], [16772, 32.8], [16829, 32.6], [16838, 28.8], [16885, 28.8], [16940, 28.8], [16962, 31.4], [16985, 37], [17002, 41]] }, mown(16640, 17010, 1, 36),
  // 17.0~24.1km 옛 철길 위의 벚나무 줄
  ...both(17063, 17168, 7, 4), row(17541, 17820, -3.5, 7.4, 4.2), row(17544.7, 17820, 3.3, 7.4, 4.2), row(17850, 17925, 5, 7.4, 4.2), row(18055, 18185, -3.8, 7.4, 4.2), row(18059, 18185, 5, 7.4, 4.2), row(18505, 18830, -3.6, 8, 4.2), row(18640, 18830, 5.1, 8, 4.2), row(19268, 19340, 5.2, 7.6, 5), row(19320, 19380, -2.9, 7.6, 5),
  row(21550, 21590, -2.9, 8, 4), row(21643, 21800, -3.5, 8, 4), row(21643, 21710, 3.3, 8, 4), row(21730, 21765, 3.3, 8, 4), row(22252, 22450, 3.3, 9, 3.6), row(22420, 22560, -2.9, 9, 3.6), ...both(22596, 22716, 8, 3), row(23930, 24040, 3.3, 8, 4),
];
const works = [{ type: 'east', from: 16645, to: 17003, lat: 0, look: 'marks', ...(land.marks as unknown as { mid: [number, number]; lines: [string, number, number, [number, number][]][] }) } as WorkDef];
const pairs = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i): [number, number] => [p[i * 2], p[i * 2 + 1]]);
/** 지형표에 없는 연못과 개울: 물판보다 0.8m 낮게 땅을 판다. 물 높이는 둘레 땅에서 어림했다. 양수역을 지난 개울(12.29km)은 강물이 드는 곳이라 강 높이로 판다 */
const meres = (land.areas as { t: string; y?: number; p: number[] }[]).filter((a) => a.t === 'mere');
export const WEST_STREAMS: NonNullable<SectionDef['streams']> = [...meres.map((a) => ({ level: a.y! - 0.8, cut: true, p: pairs(a.p) })), ...land.streams.map((p) => ({ level: 25, p: pairs(p) }))];
export const WEST_CLEAR = meres.map((a) => pairs(a.p));
export const westward = (d: SectionDef): SectionDef => ({
  ...d, streams: [...(d.streams ?? []), ...WEST_STREAMS], clear: [...(d.clear ?? []), ...WEST_CLEAR], wayside: [...(d.wayside ?? []), ...added], works: [...(d.works ?? []), ...works],
  fences: d.fences && { ...d.fences, known: [...d.fences.known, f(16655, 16732, 1, 'guard', { lat: 30.9 }), f(16764, 16828, 1, 'guard', { lat: 25 }), f(16840, 16946, 1, 'guard', { lat: 21.9 })] },
  // 신원리 앞 큰길(네 차로)은 참고 자료에서 잰 모양으로 따로 그린다
  dropRoads: [...(d.dropRoads ?? []), { from: 16648, to: 17000, lat: [1, 34], names: ['경강로', ''], own: true }],
});
