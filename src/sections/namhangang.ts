import { HALF, WALK, type Edge } from '../core/route';
import { summerFloors } from './namhangang-summer';
import { NAM_BANKS, NAM_FENCES, NAM_RELIEF, NAM_WAYSIDE, NAM_WORKS } from './namhangang.wayside';
import { EAST_BANKS, eastward } from './namhangang-east';
import { leports, LEPORTS_BANKS } from './namhangang-leports';
import { BANKS_67, southward } from './namhangang-50-67';
import { westward } from './namhangang-0-25';
import { midward } from './namhangang-25-50';
import { chungjuward } from './namhangang-chungju';
import { look128 } from './namhangang-0-128';
import { look31 } from './namhangang-e30-r31';
import { look32 } from './namhangang-r32';
import { look97 } from './namhangang-48-97';
import { look110 } from './namhangang-97-128';
import { look107 } from './namhangang-107-128-look';
import { look48 } from './namhangang-0-48';
import { look24 } from './namhangang-24-43';
import { line30 } from './namhangang-30-line';
import { mendGaps } from './namhangang-gaps';
import { yangpyeong } from './namhangang-yangpyeong';
import { look83 } from './namhangang-30-83';
import { paldang } from './namhangang-paldang';
import { sinwon } from './namhangang-sinwon';
import { museum } from './namhangang-museum';
import { sinwonVillage } from './namhangang-sinwon-village';
import { railEnds } from './namhangang-rail-ends';
import { yards } from './namhangang-yards';
import { seomgang } from './namhangang-seomgang';
import { reach30 } from './namhangang-e30';
import { LANE_BANKS, now, nowRange, renumber, SPLIT_BANKS } from './namhangang-distance';
import { breathe } from '../core/pace';
import { KEPT } from './namhangang-kept';
export { KEPT };
import { pathEdges } from './path-edges';
import { neungnaeYangsu } from './neungnae-yangsu';
import type { PathDef, SectionDef } from './types';

/** 도곡터널 서쪽 입구: 지도에는 19.02km 로 적혔으나 2015-07 참고 자료의 입구 벽은 19.052km 다 */
const DOGOK = { look: 'bulb' as const, from: 19051.6 };

// 아래의 거리는 모두 옮기기 전 거리다. 끝에서 renumber 가 한 번에 새 거리로 바꾼다(namhangang-distance.ts)

// --- 길 단면. 지점마다 참고 자료를 보고 적었다(seen). 폭은 어림이고, 지점 사이의 바뀌는 자리는 OSM 의 길 토막이나 가운데로 어림했다 ---
/** 자전거 3m + 오른쪽 보행로 1.5m 인 회색 길. 기존 구간과 같은 단면 */
const rail = (from: number, to: number, seen?: number[], more: Partial<PathDef> = {}): PathDef => ({ from, to, look: 'lone', tone: 'rail', l: -HALF, r: HALF + WALK, seen, ...more });
/** 폭 w 의 회색(mono)·베이지 콘크리트(beton) 길. 가운데 노란 실선과 양쪽 흰 실선 */
const line = (from: number, to: number, w: number, tone: PathDef['tone'], seen?: number[], more: Partial<PathDef> = {}): PathDef => ({ from, to, look: 'lone', tone, l: -w / 2, r: w / 2, lane: -(w / 2 - 0.2), laneR: w / 2 - 0.2, seen, ...more });
/** rail 과 폭·줄은 같고 바닥만 베이지 콘크리트(45·46번) */
const pale = (from: number, to: number, seen?: number[]) => rail(from, to, seen, { tone: 'beton', lane: -1.5, laneR: 1.5 });
/** 터널 안: 자전거길 3m 와 오른쪽 좁은 보행로 1m. 가운데는 벽 사이에서 왼쪽으로 치우친다 */
const tube = (from: number, to: number, seen?: number[]) => line(from, to, 3.4, 'deep', seen, { l: -1.9, r: 2.66 });
const paths: PathDef[] = [
  line(0, 330, 2, 'red', [1, 2]), line(330, 520, 3, undefined, [3]),
  rail(520, 1790, [4, 5, 6, 7]), line(1790, 2010, 3, 'mono', [8]), line(2010, 2345, 2.5, 'mono', [9]), rail(2345, 4573.9, [10, 11, 12, 13, 14, 15, 16, 17]),
  tube(4573.9, 4843.6), rail(4843.6, 5350, [18, 19]), line(5350, 5924, 3.2, 'mono', [20, 21]),
  // --- 기존 구간 5924~12248 ---
  pale(12248, 12700.9, [45, 46]), tube(12700.9, 13165.8, [47, 48]), line(13165.8, 13609.7, 3.5, 'beton', [49]), tube(13609.7, 13881.1, [50]), line(13881.1, 14107.4, 3.5, 'beton', [51]), tube(14107.4, 14415.7, [52]),
  line(14415.7, 14641.1, 3.5, 'beton', [53]), tube(14641.1, 14843.7), line(14843.7, 15442.5, 3.5, 'beton', [54, 55, 56]), tube(15442.5, 15579.2),
  rail(15579.2, 16435, [57, 58, 59]), line(16435, 16640, 5, 'grey', [60]), line(16640, 16990, 3.5, 'beton', [61]), line(16990, 17320, 3, 'mono', [62]), line(17320, 17810, 3.5, 'mono', [63, 64]), rail(17810, 19059.2, [65, 66, 67, 68]),
  tube(19059.2, 19249.2, [69]), rail(19249.2, 19925, [70, 71]), line(19925, 20080, 4, 'grey', [72]), line(20080, 20440, 6.7, 'lane', [73], { l: -4, r: 3.5, lane: -3, laneR: 3.15 }), line(20440, 20680, 8.7, 'grey', [74], { l: -3.2, r: 5.5, lane: -2.9, laneR: 5.2 }), line(20680, 21056, 4, 'grey', [75, 76]), rail(21056, 21430, [77]), line(21430, 21560, 4, 'beton', [78]),
  line(21560, 21881.1, 3.5, 'mono', [79]), tube(21881.1, 22178.8, [80]), line(22178.8, 23283.4, 3.5, 'mono', [81, 82, 83, 84]), tube(23283.4, 23848, [85, 86]), line(23848, 24230, 3, undefined, [87]), line(24230, 24570, 3, 'mono', [88]), line(24570, 24764, 4, 'bare', [89]),
];

/** 노선의 폭. 터널과 그 앞은 산이 바싹 붙어 평평한 자리가 좁다 */
export function namhangangEdges(def: SectionDef): Edge[] {
  const all = pathEdges(def.paths ?? []), near: Edge[] = [];
  for (const t of def.tunnels ?? []) for (const q of all) { const from = Math.max(q.from, t.from - 14), to = Math.min(q.to, t.to + 14); if (to > from) near.push({ ...q, flatOnly: true, from, to, flatL: 3.1, flatR: Math.max(3.1, q.r + 0.5) });
    // 입구 앞 14m 는 문 벽(반폭 4.6m)만큼 넓힌다. 좁으면 성긴 땅 그물이 포장 끝을 덮는다
    for (const [a, b] of [[t.from - 14, t.from], [t.to, t.to + 14]]) { const from = Math.max(q.from, a), to = Math.min(q.to, b); if (to > from) near.push({ ...q, flatOnly: true, from, to, flatL: 4.6, flatR: 4.6 }); } }
  for (const k of [...SPLIT_BANKS, ...nowRange(NAM_BANKS), ...LANE_BANKS, ...EAST_BANKS, ...LEPORTS_BANKS, ...BANKS_67]) for (const q of all) { const from = Math.max(q.from, k.from), to = Math.min(q.to, k.to); if (to > from) near.unshift({ ...q, flatOnly: true, from, to, flatL: k.flatL, flatR: k.flatR }); }
  // 왼쪽 벽 밑까지 고른 자리(4.0km): 둑 폭보다 이 값을 따른다
  for (const q of all) if (q.from === 3943) near.push({ ...q, flatOnly: true });
  // 폭은 4m 칸마다 한 값이라, 입구가 걸친 칸도 터널 폭을 쓰게 한다
  for (const t of def.tunnels ?? []) for (const q of all) if (q.from < t.to - 1 && q.to > t.from + 1) near.push({ ...q, flatOnly: true, from: Math.max(0, t.from - 3.9), to: t.to + 3.9, flatL: 4.6, flatR: 4.6 }, { ...q, flatOnly: true, from: t.from, to: t.to, flatL: 3.1, flatR: 3.16 });
  return [...all, ...near];
}

const at = (s: number) => KEPT.from + s;
const first: SectionDef = renumber<SectionDef>({
  id: 'namhangang',
  title: '남한강 자전거길',
  subtitle: '팔당대교에서 여주 옛 활주로까지',
  evenWoods: 1, asphalt: 'used', noPatch: true, season: 'summer', thrifty: true,
  long: true,
  railway: true,
  noReeds: true,
  steelDecks: ['팔당육교', '경강로'],
  dataPath: 'data/namhangang',
  // 46 비탈에 떠 보이던 용담2리길 토막(참고 자료에는 보이지 않는다). 거리는 새 거리
  dropRoads: [{ from: 12490, to: 12600, lat: [6, 80], names: ['용담2리길', ''] }],
  canopy: [[14840, 21700, 0.85]],
  // 78 다리 건너 오른쪽 비탈: 2026-09 참고 자료에서 아래까지 덤불과 나무로 덮여 있다
  brush: [[21496, 21541, 34, 230, 0.8, true], [21541, 21561, 34, 230, 1, true], [21561, 21665, 32, 130, 0.8, true]],
  startLabel: '팔당대교 방면',
  endLabel: '충주 방면',
  startS: 0,
  guide: 'namhangang.json',
  peaks: ['예봉산', '운길산', '정암산', '하계산', '검단산', '부용산', '청계산'],
  paths,
  fences: { border: 0, known: NAM_FENCES },
  wayside: NAM_WAYSIDE,
  works: NAM_WORKS,
  relief: NAM_RELIEF,
  // 전봇대는 참고 자료에 보이는 곳에만 따로 세운다
  // 팔당호(댐 위) 물 높이
  pool: { level: 25 },
  // 5 물길을 건너는 작은 다리의 나무 바닥
  surfaces: [{ from: 926, to: 945, kind: 'wood' }],
  noPoles: [[0, 24760]],
  // 6·7번은 옹벽 위의 가드레일을 직접 세웠고, 3·5·87번은 찻길 다리를 따로 만들었다
  noGuard: [[860, 1790], [24040, 24180]],
  noGazebo: [[20700, 20830]],
  // 역 앞의 포장된 자리와, 풀과 덤불을 낱낱이 적은 굴다리 앞
  turf: [[16530, 16625, 0], [20440, 20545, 0]],
  noThicket: [[0, 335], [16530, 16640], [20076, 20440], [20440, 20680], [24640, 24764]],
  tunnelLook: { 봉안터널: { look: 'bulb' }, 용담터널: { look: 'glow', ribs: [{ at: 403.6, len: 0.6, half: -1 }, { at: 404.7, len: 0.6, half: 1 }, { at: 405.9, len: 1.05, half: 1 }, { at: 416, len: 0.5 }, { at: 429, len: 0.5 }], niches: [{ at: 408.4, side: 1, w: 0.7 }] }, 가곡터널: { look: 'glow' }, 도곡터널: DOGOK },
  pois: [
    { id: 'paldang-bridge', name: '팔당대교', short: '팔당대교', s: now(0), side: 1, noSign: true, text: '한강 자전거길과 만나는 남한강 자전거길의 출발점입니다. 다리 북쪽으로 내려가면 팔당역 앞 강변길로 이어집니다.' },
    { id: 'paldang-station', name: '팔당역', short: '팔당역', s: now(595), side: -1, noSign: true, text: '경의중앙선 팔당역 남쪽 강변을 달립니다. 여기서 능내 쪽으로 옛 중앙선 철길 자리가 이어집니다.' },
    { id: 'bongan', name: '봉안터널', short: '봉안터널', s: now(4574), side: 1, noSign: true, text: '팔당댐 바로 뒤에 있는 길이 약 270m의 옛 철도 터널입니다.' },
    ...neungnaeYangsu.pois.map((p) => ({ ...p, s: at(p.s), signS: p.signS === undefined ? undefined : at(p.signS), ...(p.id === 'yangsu' ? { text: '경의중앙선 양수역 앞입니다. 역을 지나면 옛 철길 터널이 이어지는 용담리 쪽으로 달립니다.' } : {}) })),
    { id: 'yongdam', name: '용담터널', short: '용담터널', s: now(12701), side: 1, noSign: true, text: '길이 약 465m의 옛 중앙선 터널입니다. 이 뒤로 부용터널 네 개가 잇달아 나옵니다.' },
    { id: 'sinwon', name: '신원역', short: '신원역', s: now(16595), side: -1, noSign: true, text: '경의중앙선 신원역 앞 교차로입니다. 자전거길은 큰길과 나란히 국수리로 갑니다.' },
    { id: 'guksu', name: '국수역', short: '국수역', s: now(20495), side: -1, noSign: true, text: '국수리 마을 찻길을 지나는 구간입니다. 차와 길을 함께 씁니다.' },
    { id: 'bokpo', name: '복포리고개', short: '복포리고개', s: now(21995), side: 1, noSign: true, text: '고개 밑을 옛 철도 원복터널(약 300m)로 지납니다.' },
    { id: 'asin', name: '아신역', short: '아신역', s: now(24695), side: -1, noSign: true, text: '경의중앙선 아신역 앞입니다. 여기서 옥천 강변을 지나 옛 철길을 따라 양평읍으로 갑니다.' },
  ],
  farLabels: neungnaeYangsu.farLabels,
  landmarks: [],
  bridgeStyles: [],
  // 역 건물은 참고 자료를 보고 따로 만든다(world/namhangang-places.ts)
  hideBuildings: [[16556, -20], [20493, -15]],
});
/** 안쪽부터 차례로 감싼다. 한꺼번에 하면 메뉴가 0.3초 멈추므로 사이마다 화면에 양보한다 */
let whole: SectionDef = first; for (const look of [eastward, leports, southward, westward, midward, chungjuward, seomgang, sinwon, paldang, yards, sinwonVillage, museum, reach30, look83, look128, look48, look97, look110, look31, look32, look107, look24, line30, yangpyeong, mendGaps]) { whole = look(whole); await breathe(); }

/** 강천보 뒤의 안내. 글은 가이드 자료(public/data/guide/namhangang.json)에서 옮기고, 거리는 지금 노선에서 잰 것이다 */
const LATE_POIS: SectionDef['pois'] = [
  { id: 'changnami', name: '창남이고개', short: '창남이고개', s: 78315, side: 1, noSign: true, text: '남한강 길에서 가장 높은 고개입니다. 정상을 지나 섬강 쪽으로 긴 내리막이 이어지니 브레이크를 확인하세요.' },
  { id: 'binaeseom', name: '비내섬', short: '비내섬', s: 97723, side: -1, noSign: true, text: '2021년 11월에 내륙 습지보호지역이 된 섬입니다. 865종의 생물이 사는 것으로 조사되었습니다. 바로 앞에 인증센터가 있습니다.' },
  { id: 'mokgye', name: '목계나루', short: '목계나루', s: 108568, side: -1, noSign: true, text: '충북선 철도가 놓이기 전까지 남한강 뱃길의 큰 나루였습니다. 강가에 목계솔밭이 있습니다.' },
  { id: 'jungangtap', name: '중앙탑', short: '중앙탑', s: 116213, side: 1, noSign: true, text: '충주 탑평리 칠층석탑, 높이 14.5m로 통일신라 석탑 가운데 가장 높은 국보입니다. 자전거길에서 약 660m 떨어진 공원에 있습니다.' },
  { id: 'tangeumdae', name: '탄금대', short: '탄금대', s: 128300, side: 1, noSign: true, text: '우륵이 가야금을 탔다는 이야기에서 이름이 왔고, 임진왜란 때 신립 장군이 왜군과 싸우다 진 곳입니다. 여기서 새재 자전거길이 이어집니다.' },
];
/** 남한강 파일의 cream 은 크림빛 콘크리트(namCream)다. 이름이 같은 아라의 블록 바닥으로 그려지지 않게 한다 */
const creamy = (w: NonNullable<SectionDef['wayside']>[number]) => ('mat' in w && w.mat === 'cream' ? { ...w, mat: 'namCream' as const } : w);
export const namhangang: SectionDef = railEnds({ ...whole, airAt: [[127400, 0], [128400, 0.5]] /* 끝 1km 에서 새재의 맑은 하늘로 절반쯤 다가간다 */, wayside: summerFloors(whole.wayside ?? []).map(creamy), pois: [...whole.pois, ...LATE_POIS] });
