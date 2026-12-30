import { plants } from './namhangang-chungju-kit';
import grove from './namhangang-e30-grove.json';
import lanes from './namhangang-e30-lanes.json';
import yards from './namhangang-e30-yards.json';
import yeojuGrove from './namhangang-yeoju-grove.json';
import town from './namhangang-yeoju-town.json';
import { fix30 } from './namhangang-e30-fix';
import type { PaveKind, SectionDef, WaysideDef } from './types';

/** 남한강 30~83km 의 물가와 집 둘레, 비탈의 나무: 참고 자료(2026)의 나무갓 가운데 게임에 나무가 없던 자리. 키는 참고 자료(지점 107~282)에서 읽은 좌우 나무 키를 넘지 않는다.
 *  [거리, 옆 거리, 키, 종]. 거리는 지금 거리(노선 128,400m)다. 길에서 먼 나무(willow, green, zelkova)는 멀면 그림으로 바뀌는 숲 나무라 키 대신 배율을 적는다. 45.8km 오른쪽 야영장의 나무는 눈으로 찍었다 */
const KINDS = ['spread-tree', 'broad-tree', 'river-wide', 'river-tree', 'willow', 'green', 'zelkova'] as const;
const GROVE = [...(grove as number[][]), .../* 여주 시내 60.4~64km 의 가로수와 집 사이 나무 */ (yeojuGrove as number[][])].map(([s, l, h, k]) => plants(s, l, h, KINDS[k]));
/** 마을 골목과 마당, 주차장: 참고 자료에서 읽은 여러모(세계 좌표). 집과 이미 있는 바닥, 달리는 길은 빼고 남은 조각이다 */
const LANES = ([...lanes, .../* 양평읍과 마을 집 둘레의 마당 */ yards, .../* 여주 시내의 골목, 주차장, 마당과 텃밭 */ town] as { mat: PaveKind; from: number; to: number; xz: number[][]; up: number }[]).map((q): WaysideDef => ({ kind: 'patch', ...q }));
/** 45.8km 야영장을 도는 흙길: 끊겨 있던 서쪽 70m */
const CAMP: WaysideDef = { kind: 'path', mat: 'barren', w: 4, pts: [[45812.8, 95], [45829, 102], [45848, 104], [45866, 102], [45882.8, 95]] };

/** 44.09km 왼쪽: 이포보 앞에서 자전거길과 큰길이 만나는 아스팔트 어귀 */
const MOUTH: WaysideDef = { kind: 'patch', mat: 'asphalt', from: 44070, to: 44112, up: 0.03, xz: [[20461.6, 14446, 20464.6, 14440.6, 20467.6, 14447.4, 20473.3, 14457.9, 20478.1, 14465.5, 20480.9, 14469.6, 20475.6, 14475.4, 20466.4, 14465.6, 20461.8, 14458.6]] };

/** 30.25km 왼쪽 학교: 운동장 옆 붉은 달리기 길과 차를 대는 바닥 */
const SCHOOL: WaysideDef[] = ([
  ['asphalt', 0.03, [15460.6, 4894.1, 15479, 4882.2, 15497.4, 4869.3, 15512.1, 4855.5, 15523.1, 4862.5, 15497.4, 4880.3, 15467, 4901.1]],
  ['asphalt', 0.03, [15473.5, 4906.1, 15486.3, 4896.3, 15502.9, 4917.1, 15490, 4925.7]],
  ['brick', 0.05, [15467, 4901.5, 15521.3, 4863.8, 15527.7, 4867.5, 15492.8, 4893.2, 15509.3, 4914.3, 15502.9, 4917.1, 15486.3, 4896, 15473.5, 4906.1]],
  /* 30.6km 군청 주차장의 동쪽 */ ['asphalt', 0.03, [15700, 5140, 15716, 5140, 15733, 5162, 15716, 5184, 15690, 5170]],
] as [PaveKind, number, number[]][]).map(([mat, up, p]) => ({ kind: 'patch', mat, from: p[1] > 5000 ? 30560 : 30180, to: p[1] > 5000 ? 30640 : 30330, up, xz: [p] }));

/** 여주 시내 강둑 찻길의 가로수: 옛 참고 자료(2015)에는 어린 나무지만 지금 참고 자료의 나무갓은 폭이 4~6m 다. 키 6.2~7.6m 로 키운다 */
const grown = (w: WaysideDef): WaysideDef => (w.kind === 'trees' && w.species === 'young-zelkova' && w.from > 60960 && w.from < 62780 && typeof w.lat === 'number' && w.lat > 11 && w.lat < 31 ? { ...plants(w.from, w.lat, +((6.2 + ((Math.round(w.from) * 7) % 5) * 0.35) / 12.6).toFixed(2), 'zelkova') } : w);

/** 잎이 길 가장자리를 덮던 나무들을 길에서 조금 물린다: [처음, 끝, 새 옆 거리] */
const APART: [number, number, number][] = [[45494, 45603, 6.8], [46197, 46248, 6.9], [46312, 46337, 7], [47118, 47131, 6.3], [53946, 53954, -4.9], [57232, 57261, 3.9], [64502, 64503, -5], [64506, 64507, -6], [68789.9, 68790.5, -3.8]];
const apart = (w: WaysideDef): WaysideDef => { const q = w.kind === 'trees' && typeof w.lat === 'number' && w.species !== 'spread-tree' ? APART.find(([a, b, l]) => w.from >= a && w.from <= b && (w.lat as number) * l > 0 && Math.abs(w.lat as number) < Math.abs(l)) : undefined; return q ? { ...w, lat: q[2] } as WaysideDef : w; };

/** 43.96~44.2km 이포보 앞 큰길(여양로)의 높이: [z, 해발]. 고도 자료(30m 간격)는 산비탈을 섞어 자전거길보다 6m 높게 적었지만, 참고 자료(153번)에서는 두 길이 같은 높이로 만난다 */
const ROAD153 = [[14337, 48.6], [14372, 45.2], [14410, 39.3], [14445, 34.5], [14462, 34.05], [14480, 33.95], [14505, 34.2], [14532, 34.9], [14560, 35.4]];
const leveled = (c: number[]) => c.map((y, i) => { const z = c[i - 1]; if (i % 3 !== 2 || z > 14556) return y; let k = 1; while (k < ROAD153.length - 1 && ROAD153[k][0] < z) k++; const [a, b] = [ROAD153[k - 1], ROAD153[k]]; return Math.min(y, +(a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0])).toFixed(2)); });

export const reach30 = (d: SectionDef): SectionDef => fix30({ ...d, tilts: d.tilts?.map((q) => ('c' in q && Math.abs(q.c[0] - 20430.5) < 0.1 ? { ...q, c: leveled(q.c) } : q)), wayside: [...(d.wayside ?? []).map((w) => apart(grown(w))), ...LANES, CAMP, MOUTH, ...SCHOOL, ...GROVE] });
