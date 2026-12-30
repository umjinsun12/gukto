import west from './namhangang-0-25-land.json';
import mid from './namhangang-25-50-land.json';
import near from './namhangang-50-67-land.json';
import yeoju from './namhangang-yeoju-land.json';
import plaza from './namhangang-plaza.json';
import areas from './namhangang-67-areas.json';
import houses from './namhangang-67-houses.json';
import data from './namhangang-67-ways.json';
import { summerAreas } from './namhangang-summer';

/** 50~67.6km 둘레의 노선과 나란하지 않은 길과 개울(월드 좌표). 길의 줄기는 OSM(ODbL) 이고, 참고 자료에서 가운데 줄·폭·바닥 빛을 재어 고쳤다.
 *  line 은 가운데 노란 줄, edge 는 양쪽의 흰 콘크리트 턱이다. 지도의 길(RoadData)은 땅 고르기와 심지 않을 자리에만 쓴다(dropRoads 의 own) */
export type Tone = 'red' | 'concrete' | 'asphalt' | 'earth' | 'block' | 'sand';
export interface LandWay { t: Tone; w: number; p: number[]; line?: number; edge?: number; /** 흙·블록 길의 빛 */ c?: string }
/** 상동사거리 안의 건널목 길은 namhangang-67-city.ts 가 찻길 위에 줄로 그린다 */
export const WAYS = [...(plaza.ways as LandWay[]), ...(data.ways as LandWay[])].filter(({ p }) => !p.every((v, i) => (i % 2 ? v > 27034 && v < 27085 : v > 29655 && v < 29726)))
  // 여주보 어귀(197번)의 원형 교차로와 그 찻길은 참고 자료 모양대로 namhangang-yeoju-land.json 에 있다
  .filter(({ p }) => p[0] !== 26037.1 && p[0] !== 26013.3)
  // 53.7km 갈림길은 붉은 포장이라 namhangang-r33.ts 가 그린다(참고 자료)
  .filter(({ p }) => p[0] !== 25669.9)
  // 여주 시내: 놀이터와 아파트 사이는 아스팔트 골목, 학교 동쪽은 붉은 블록 길이다
  .map((w) => (w.p[0] === 28167.5 ? { ...w, t: 'asphalt' as const, w: 5 } : w.p[0] === 28811.9 ? { ...w, t: 'red' as const, w: 5 } : w));
/** 참고 자료의 모양대로 나눈 밭과 빈터, 마당. row 는 이랑이 뻗은 각(도, 동쪽에서 남쪽으로) */
export interface LandArea { t: 'till' | 'rows' | 'barren' | 'reeds' | /** 낮은 풀이 섞인 바닥 */ 'sward' | 'gravel' | 'paver' | 'asphalt' | 'concrete' | 'red' | /** 자전거길과 같은 빛의 붉은 보도 */ 'walk' | /** 인조 잔디 축구장, 푸른 농구장 바닥 */ 'turf' | 'court' | 'sand' | /** 물놀이터의 물, 흙빛 웅덩이 */ 'pond' | 'ditch' | /** 연못과 개울: y 높이(해발 m)의 물판. 바닥에 적으면 그 높이의 평평한 판. 땅은 namhangang-0-25.ts 의 streams 가 그 밑으로 판다 */ 'mere'; row?: number; /** 다른 바닥 위에 겹쳐 그릴 때 더 띄우는 높이(m) */ lift?: number; y?: number; /** 참고 자료에서 고른 바닥 빛 */ c?: string; /** yeoju 는 여주보 어귀(보도가 찻길보다 6cm 높다), fine 은 1m 칸으로 잘게 붙이는 바닥 */ on?: string; p: number[] }
const oval = (k: number) => Array.from({ length: 40 }, (_, i) => { const a = (i * Math.PI) / 20, u = Math.cos(a) * 18.2 * k, v = Math.sin(a) * 12.4 * k; return [+(31542.2 + u * 0.966 - v * 0.259).toFixed(1), +(27088.8 + u * 0.259 + v * 0.966).toFixed(1)]; }).flat();
/** 0~25km 의 집·밭·마당은 namhangang-0-25-land.json, 25~50km 는 namhangang-25-50-land.json. 같은 방법으로 참고 자료에서 쟀다 */
/** 여주 시내 60.4~64km 의 옛 마당과 주차장. 참고 자료 모양대로 다시 깐 namhangang-yeoju-town.json 이 대신한다 */
const TOWN_AREA = ({ t, p }: LandArea) => p[0] > 27640 && p[0] < 30240 && p[1] > 26230 && p[1] < 27300 && (t === 'asphalt' || t === 'barren' || p[0] === 29002.9);
export const AREAS: LandArea[] = summerAreas([...(west.areas as LandArea[]), ...(mid.areas as LandArea[]), ...(near.areas as LandArea[]), ...(yeoju.areas as LandArea[]), ...(plaza.areas as LandArea[]), ...(areas as LandArea[]).filter((a) => !TOWN_AREA(a) && a.p[0] !== 30183.2 && a.p[0] !== 32635.8 /* 강천보 주차장: plaza 가 새로 그린다 */ && a.p[0] !== 30999.9 && !(a.t === 'pond' && Math.hypot(a.p[0] - 31546, a.p[1] - 27088) < 30)),
  // 222번 오른쪽 물놀이 시설. 224번의 물놀이장과 다른 곳이다
  { t: 'pond', p: [31029.0, 27135.0, 31039.0, 27127.0, 31057.0, 27129.6, 31075.0, 27134.4, 31083.0, 27143.0, 31083.0, 27157.0, 31077.0, 27162.4, 31052.0, 27162.4, 31052.0, 27158.0, 31075.0, 27158.0, 31079.0, 27155.0, 31079.0, 27144.0, 31074.0, 27139.0, 31057.0, 27133.6, 31040.0, 27131.2, 31031.0, 27137.0] },
  { t: 'pond', p: [31058.0, 27135.0, 31073.0, 27140.0, 31078.4, 27146.0, 31078.0, 27154.4, 31059.0, 27156.4, 31056.0, 27146.0] },
  { t: 'pond', p: [31033.0, 27143.0, 31043.0, 27144.0, 31044.0, 27151.0, 31038.0, 27159.0, 31025.0, 27155.0, 31026.0, 27150.0] },
  // 224번의 물놀이장(지금 거리 65.05~65.10km): 타원 물과 모래빛 테두리
  { t: 'sand', p: oval(1.13) }, { t: 'pond', p: oval(1) },
  // 여주보 어귀 남쪽 길가의 둥근 베이지 마당(반지름 5.4m)
  { t: 'concrete', p: Array.from({ length: 36 }, (_, i) => [26081.3 + Math.cos((i * Math.PI) / 18) * 5.4, 23512.6 + Math.sin((i * Math.PI) / 18) * 5.4]).flat() },
]);
/** 노란 지붕 건물: 바닥꼴, 탑과 그 뒤 채의 네모(x0, z0, x1, z1), 창이 있는 벽과 창 자리(벽 길이에 대한 비율). y 는 63.62km 길의 높이 */
export const INN_67 = {
  at: [30198, 27231] as P2, y: 45.32,
  foot: [[30185.5, 27230.5], [30195.6, 27225.3], [30200, 27225.5], [30210.8, 27230], [30208.5, 27235.7], [30205.5, 27235], [30202.5, 27239.3], [30199.5, 27237.5], [30199, 27234], [30197.2, 27237], [30193.5, 27239.6], [30191, 27235.5], [30187.8, 27235.9]] as P2[],
  tower: [30196, 27222.8, 30200, 27224.9], block: [30196.2, 27224.9, 30199.7, 27234],
  rows: [{ from: [30185.5, 27230.5], to: [30195.6, 27225.3], u: [0.175, 0.44, 0.7], hood: true }, { from: [30210.8, 27230], to: [30200, 27225.5], u: [0.175, 0.44, 0.7], hood: true }, { from: [30193.5, 27239.6], to: [30197.2, 27237], u: [0.5], hood: false }, { from: [30199.5, 27237.5], to: [30202.5, 27239.3], u: [0.5], hood: false }],
};
/** 집: [가운데 x, z, 긴 변, 짧은 변, 긴 변의 각(도), 처마 높이, 지붕 모양, 지붕빛] */
export const HOUSES: [number, number, number, number, number, number, number, string, string?][] = [...(west.houses as [number, number, number, number, number, number, number, string, string?][]), ...(mid.houses as [number, number, number, number, number, number, number, string, string?][]), ...(plaza.houses as [number, number, number, number, number, number, number, string, string?][]), ...(near.houses as [number, number, number, number, number, number, number, string, string?][]), ...(houses as [number, number, number, number, number, number, number, string][]),
  // 219번 오른쪽의 노란 지붕 건물(INN_67)이 선 자리. 집은 world/namhangang-67-inn.ts 가 짓고 여기서는 풀과 나무만 비운다
  [30191.6, 27232.2, 12.5, 9.5, 153, 12, 9, ''], [30204, 27231.8, 12.5, 9.5, 23, 12, 9, ''], [30198, 27229, 5, 12.4, 0, 16, 9, ''],
  // 225번의 초록 차양은 지금 참고 자료에서 파란 지붕이다. 224번 물놀이장의 흰 그늘막 둘
  [31832.7, 27180.5, 20.5, 11, 25, 4.5, 8, '#3c69ad'], [31556.4, 27080.6, 11, 2.6, 48, 2.7, 8, '#e6e6e1'], [31526.5, 27093.5, 11, 2.6, 48, 2.7, 8, '#e6e6e1'],
];
/* 강 건너 아파트(namhangang-67-town.json 의 far)의 자리와 바닥꼴은 참고 자료에서 쟀다. 층수는 211~215번 자료의 크기와 참고 자료의 그림자로 어림했다(가장 높은 세 동은 45층쯤).
   hide 는 길가 집과 겹치는 지도 건물의 가운데다 */
/** 새 물길(namhangang-r37.ts 의 53.4, 55.8, 60.4km)이 대신하는 자리 [x0, z0, x1, z1]. 이 네모 안의 개울만 잘라 내고 밖은 남긴다 */
const RENEWED = [[25355, 20900, 25620, 21130], [26706, 22600, 26955, 22960], [27430, 26100, 27490, 26352]];
const clipped = (p: number[]) => {
  const out: number[][] = [[]];
  for (let i = 0; i < p.length; i += 2) { const n = i ? Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 4) || 1 : 1; for (let j = 1; j <= n; j++) {
    const t = i ? j / n : 0, x = i ? p[i - 2] + (p[i] - p[i - 2]) * t : p[0], z = i ? p[i - 1] + (p[i + 1] - p[i - 1]) * t : p[1];
    if (RENEWED.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) { if (out[out.length - 1].length) out.push([]); } else if (j === n || RENEWED.some((b) => x > b[0] - 9 && x < b[2] + 9 && z > b[1] - 9 && z < b[3] + 9)) out[out.length - 1].push(x, z);
  } }
  return out.filter((q) => q.length > 3);
};
export const CREEKS = (data.creeks as { w: number; p: number[] }[]).flatMap(({ w, p }) => clipped(p).map((q) => ({ w, p: q })));

type P2 = [number, number];
/** 여주보 어귀(197번): 갈림목의 붉은 바닥. 바닥, 보도, 둥근 섬, 줄은 참고 자료(2026-12, 1px 12.5cm)에서 쟀다 */
export const JUNCTION = yeoju.junction as P2[];
/** 보에서 내려와 남쪽으로 꺾이는 자리의 노면. [x, z, 왼쪽 끝, 오른쪽 끝, 흰 줄]. 노선의 점이 4m 마다라 줄이 각지므로 여기만 고운 곡선으로 덮는다 */
export const BEND = yeoju.bend as [number, number, number, number, number][];
/** 칠한 줄(건널목, 갈매기 빗금, 갈림목의 점선)과 경계석: [빛, 폭, 점들, 더 띄우는 높이] */
export const MARKS = [...yeoju.marks, ...plaza.marks] as [string, number, number[], number?][];
/** 찻길 어귀의 땅을 고른 판 */
export const TILTS = [yeoju.tilt, ...plaza.tilts] as NonNullable<import('./types').SectionDef['tilts']>;
