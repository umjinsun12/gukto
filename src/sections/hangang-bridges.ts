import { HAN_REBASE } from './hangang-rebase';
import { rebased } from './rebase';
/** 한강 다리들의 모양. x 는 노선이 다리 밑을 지나는 거리(m, scripts/prepare_hangang.py 의 span.x), near 는 같은 다리로 볼 어긋남.
 *  상판의 길과 폭은 OSM, 높이는 어림이고, 여기 적은 경간·아치 높이·주탑 높이는 널리 알려진 제원과 참고 자료를 보고 어림했다.
 *  at 은 물 위 구간에서의 자리(0 노선 쪽 물가, 1 건너편 물가) */
export type BridgeShape =
  /** 상판 위로 솟은 아치. rise 높이, truss 면 두 줄 트러스 아치 */
  | { kind: 'arch'; at: [number, number]; /** 노선을 넘는 자리에서 잰 처음과 끝(m). 있으면 at 대신 쓴다 */ zero?: [number, number]; n?: number; rise: number; color: string; truss?: boolean; under?: number }
  /** 상판 아래 트러스. 깊이는 교각에서 deep, 가운데에서 shallow */
  | { kind: 'under'; /** 아래 현재 사이를 가새로 엮은 철도 트러스 */ lace?: boolean; /** 굵은 W 자 트러스: [활처럼 깊어지기 시작하는 교각 번호, 그 깊이(m)] */ warren?: [number, number]; at: [number, number]; span: number; deep: number; shallow: number; color: string; solid?: boolean; /** 적으면 at 대신 노선을 넘는 자리에서 잰 첫 교각 */ zero?: number }
  /** 교각에서 깊고 가운데에서 상판 위로 솟는 겉판과 트러스(성산대교). zero 는 노선을 넘는 자리에서 첫 교각까지 */
  | { kind: 'haunch'; zero: number; span: number; deep: number; color: string }
  /** 상판 양옆 위로 선 트러스 */
  | { kind: 'truss'; at: [number, number]; h: number; panel: number; color: string }
  /** 사장교. towers 는 주탑 자리, reach 는 케이블이 닿는 거리 */
  | { kind: 'cable'; towers: number[]; h: number; reach: number; look: 'A' | 'lean' | 'torch' | 'diamond'; color: string };
export interface HanBridge { /** 상판 밑 거더를 얇은 판으로 하고 이 간격(m)으로 가로 보와 X 자 가새를 단다 */ brace?: number; /** 자료의 폭 대신 쓸 상판 폭(m). 자료의 폭이 over(기본 9) 를 넘는 상판에만 쓴다 */ wide?: number; over?: number; x: number; near?: number; name: string; girder: string; /** 다리에 붙은 진입로의 거더 색 */ ramp?: string; /** 진입로의 거더가 상판 끝까지 넓은 강재 상자 */ rampFull?: boolean; /** 기둥 색. 안 적으면 회색 */ tone?: string; gap?: number; /** 거더 높이(m). 기본 2.5 */ depth?: number; /** 두 방향을 함께 받치는 외기둥: 첫 교각까지의 거리, 기둥 폭과 두께(m) */ hammer?: { /** 위쪽 이만큼(m)에서 부드럽게 벌어지는 둥근 기둥 */ smooth?: number;  first: number; width: number; thick: number; /** 노선을 넘는 자리에서 첫 교각까지. 적으면 first 대신 */ zero?: number; head?: number; deep?: number; color?: string }; /** 상자 거더 수 */ ribs?: number; /** 노선 가까운 교각 자리(강 쪽이 +)와 둥근 기둥 반지름 */ bents?: number[]; /** 받침마다 상판 하나를 받는 기둥 수. 안 적으면 2 */ posts?: 1 | 2; round?: number; /** 물속 교각을 모양(shape)이 그린다 */ own?: boolean; /** 가운데가 아치로 뚫린 돌 교각: 노선에서 첫 교각까지, 간격, 상판에서 교각 머리까지(m). own 과 함께 쓴다 */ stone?: { first: number; gap: number; deep: number }; shape?: BridgeShape[] }

const AS_GIVEN: HanBridge[] = [
  /* 폭은 참고 자료에서 14.3m */ { x: 1135, name: '행주대교', girder: '#a9a69c', wide: 14.5 }, { x: 1158, near: 6, name: '옛 행주대교', girder: '#45413a', depth: 2, gap: 30 },
  { x: 2965, name: '방화대교', girder: '#8a4636', ramp: '#a04a3c', gap: 60, ribs: 3, bents: [-88, -48, -8.7, 30.5, 70], posts: 1, round: 1.25, shape: [{ kind: 'arch', at: [0.42, 0.62], rise: 34, color: '#c4552f', truss: true }, { kind: 'truss', at: [0.28, 0.42], h: 9, panel: 10, color: '#c4552f' }, { kind: 'truss', at: [0.62, 0.76], h: 9, panel: 10, color: '#c4552f' }] },
  { x: 4535, name: '마곡대교', girder: '#7b98b6', gap: 73, bents: [-12], round: 1.7, hammer: { first: 33, zero: 33, width: 4.6, thick: 3.4, head: 10.4, deep: 5.4, smooth: 5.4, color: '#9a9b96' }, shape: [{ kind: 'under', at: [0.02, 0.98], zero: 33, span: 73, deep: 5.2, shallow: 5.2, warren: [4, 10], color: '#6f8fb0' }] },
  { x: 6855, near: 20, name: '가양대교', girder: '#7f8382', ramp: '#94796e', gap: 50, depth: 4.2, hammer: { first: 42, width: 7.5, thick: 4 }, shape: [{ kind: 'under', at: [0.42, 0.86], span: 120, deep: 8.5, shallow: 4.2, color: '#7f8382', solid: true }] },
  { x: 9570, name: '월드컵대교', girder: '#c9ccca', gap: 60, shape: [{ kind: 'cable', towers: [0.4], h: 100, reach: 215, look: 'lean', color: '#e8e9e6' }] },
  { x: 10220, name: '성산대교', girder: '#8a3b32', /* 폭은 참고 자료, 밑면의 가로 보와 X 자 가새는 참고 자료(2015-06) */ wide: 28, over: 11, ribs: 7, brace: 5, gap: 122, own: true, bents: [-14, 32], round: 1.3, shape: [{ kind: 'haunch', zero: 75, span: 124, deep: 13.5, color: '#8d3a33' }] },
  { x: 11150, name: '선유교', girder: '#8b6a4c', gap: 60, shape: [{ kind: 'under', at: [0.1, 0.9], span: 120, deep: 10, shallow: 1.2, color: '#8d7a63', solid: true }] },
  { x: 11685, near: 20, name: '양화대교', girder: '#a7a79f', gap: 45 },
  { x: 12120, name: '당산철교', girder: '#4f5960', depth: 1.6, gap: 60, bents: [], shape: [{ kind: 'under', at: [0, 1], zero: -138, span: 60, deep: 5.6, shallow: 5.6, lace: true, color: '#4f5960' }] },
  { x: 13970, name: '서강대교', girder: '#b9b6ac', gap: 60, /* 46·47번 자료의 방향(IFC 건물로 맞춤)이 만나는 자리. 밤섬 너머 마포 쪽 경간 150m */ shape: [{ kind: 'arch', at: [0, 0], zero: [1000, 1150], rise: 29, color: '#c23a2b' }] },
  { x: 14835, near: 20, name: '마포대교', girder: '#8b9aa0', gap: 70 },
  { x: 15865, name: '원효대교', girder: '#b8b2a4', gap: 100, shape: [{ kind: 'under', at: [0.02, 0.98], span: 100, deep: 7.5, shallow: 2.4, color: '#b8b2a4', solid: true }] },
  // 60번 자료: 앞은 판 밑의 초록 트러스, 가운데는 판 위로 선 밝은 회색 트러스, 뒤는 초록 트러스. 물속의 돌 교각은 가운데가 아치로 뚫려 있다
  { x: 17215, near: 8, name: '한강철교', girder: '#2c4236', depth: 1.4, own: true, stone: { first: 56, gap: 60, deep: 4.9 }, shape: [{ kind: 'under', at: [0, 1], zero: -4, span: 60, deep: 4.6, shallow: 4.6, lace: true, color: '#28523c' }] },
  { x: 17245, near: 8, name: '한강철교', girder: '#3c4643', depth: 1.8, own: true, stone: { first: 50, gap: 60, deep: 1.8 }, shape: [{ kind: 'truss', at: [-0.03, 0.98], h: 8.5, panel: 6, color: '#b4bcbd' }] },
  { x: 17285, near: 20, name: '한강철교', girder: '#3f7a5e', depth: 1.8, own: true, stone: { first: 50, gap: 60, deep: 1.8 }, shape: [{ kind: 'truss', at: [-0.02, 0.98], h: 7, panel: 7, color: '#6fa28b' }] },
  { x: 17980, name: '한강대교', /* 18.1km 참고 자료: 상판 밑은 붉은 강거더 */ girder: '#5e2417', ribs: 7, brace: 3.4, gap: 64, shape: [{ kind: 'arch', at: [0.2, 0.96], n: 6, rise: 11, color: '#8fa39a' }] },
  { x: 20410, near: 6, name: '동작대교(4호선)', girder: '#5f86a5', gap: 80, shape: [{ kind: 'arch', at: [0.3, 0.75], n: 5, rise: 12, color: '#6f97b5' }] },
  { x: 22225, name: '반포대교', girder: '#97a0a0', gap: 45 },
  { x: 24435, near: 20, name: '한남대교', girder: '#6f9440', ramp: '#6f9440', gap: 50, round: 1.15 },
  { x: 25565, near: 8, name: '동호대교', girder: '#2c4f70', ramp: '#24486a', tone: '#4b4842', gap: 65, shape: [{ kind: 'truss', at: [0.02, 0.98], h: 7.5, panel: 8, color: '#c8703a' }] },
  { x: 26605, near: 8, name: '성수대교', girder: '#8f3c30', /* 참고 자료(2015-03, 2026-07)의 26.68~27.1km: 옆면과 밑이 모두 붉은 강재이고 위의 난간벽만 콘크리트다. 색은 최근 것의 진홍색을 따른다 */ ramp: '#700f19', rampFull: true, gap: 120, shape: [{ kind: 'under', at: [0.04, 0.96], span: 120, deep: 10, shallow: 6.5, color: '#b0452f' }] },
  /* 거더와 진입로는 98번 자료의 짙은 파랑 */ { x: 28610, name: '영동대교', girder: '#2b4d70', ramp: '#2b4d70', gap: 50 },
  { x: 29405, near: 12, name: '청담대교', girder: '#4a6c86', gap: 85, shape: [{ kind: 'truss', at: [0, 1], h: 7.2, panel: 8, color: '#4f7490' }] },
  /* 111번 자료: 어두운 초록빛 상판, 상판 폭 거의 전체를 받치는 두꺼운 벽 교각과 위에서 벌어진 어깨 */ { x: 32630, near: 15, name: '잠실대교', girder: '#2e3a34', gap: 45, depth: 2.6, hammer: { first: 34, width: 19, thick: 4, color: '#45433d' } },
  { x: 33395, name: '잠실철교', girder: '#1f4f94', gap: 45 },
  { x: 34280, name: '올림픽대교', girder: '#b5b2a8', gap: 60, shape: [{ kind: 'cable', towers: [0.5], h: 88, reach: 145, look: 'torch', color: '#cfcbbf' }] },
  { x: 35780, near: 15, name: '천호대교', girder: '#a9a69c', gap: 50 },
  { x: 36100, name: '광진교', girder: '#9aa3a2', gap: 50 },
  { x: 39115, name: '구리암사대교', girder: '#c3c9ca', gap: 60, shape: [{ kind: 'arch', at: [0.4, 0.62], rise: 27, color: '#d8dddd', truss: true }] },
  { x: 40845, near: 25, name: '고덕토평대교', girder: '#cfd1cc', gap: 70, shape: [{ kind: 'cable', towers: [0.24, 0.76], h: 145, reach: 265, look: 'diamond', color: '#dfdfd8' }] },
  { x: 42080, near: 25, name: '강동대교', girder: '#b0ada2', gap: 60 },
  { x: 45045, name: '미사대교', girder: '#bdbab0', gap: 80 },
  { x: 51965, near: 20, name: '팔당대교', girder: '#b2aea3', gap: 45 },
];
/** x 는 받은 노선에서 잰 거리라 옮긴 노선의 거리로 바꿔 쓴다 */
export const HAN_BRIDGES = AS_GIVEN.map((b): HanBridge => ({ ...b, x: rebased(HAN_REBASE, b.x) }));
/** 이름만으로 색을 정하는 고가 */
export const GIRDER: [RegExp, string][] = [[/노량대교/, '#3d3a34'], [/염창교/, '#75716a'], [/청담|탄천/, '#7f8890']];

/** 참고 자료에서 자리를 잰 교각(14.2~30.18km). 거리와 옆 거리는 새 노선의 값(m)이고, 위에 있는 상판을 찾아 받친다.
 *  r 은 반지름이나 반폭, head 는 [기둥머리 폭, 높이], gap 이 있으면 그 상판을 따라 같은 간격으로 이어 세운다(HAN_BARE 안에서만) */
export interface HanPierDef { s: number; lat: number; r: number; look: 'round' | 'octagon' | 'block' | /** 아래가 넓은 네모 기둥과 넓은 받침 */ 'taper'; head?: [number, number]; gap?: number; /** gap 으로 이어 세우는 앞뒤 개수. 기본 [-10, 10] */ span?: [number, number]; color?: string }
export const HAN_PIERS: HanPierDef[] = [
  // 88: 왼쪽 물가의 아래가 넓은 네모 기둥, 산책로 옆의 굵고 둥근 기둥
  { s: 25689, lat: -10, r: 1.3, look: 'taper', head: [4.4, 1.2], color: '#6d695f' }, { s: 25698, lat: -9.8, r: 1.15, look: 'taper', head: [4.4, 1.2], color: '#5a574f' }, { s: 25695.5, lat: 7.4, r: 1.35, look: 'round', head: [4, 0.9], color: '#59564f' },
  // 99: 청담대교 진입로를 받치는 둥근 외기둥
  { s: 29026, lat: 11, r: 1.4, look: 'round', head: [5, 1.1], color: '#8a8a84' },
  // 101: 탄천2고가교 두 상판을 함께 받치는 둥근 외기둥
  { s: 29613, lat: -7, r: 1.9, look: 'round', head: [18, 3.2], gap: 46, span: [-10, 0], color: '#75736c' }, /* 참고 자료(2015년 3월): 길 오른쪽에 바로 붙은 기둥 */ { s: 29660, lat: 5.9, r: 1.75, look: 'round', head: [18, 3.2], color: '#75736c' },
  // 39.15km: 구리암사대교 진입로를 받치는 굵은 둥근 기둥. 참고 자료(2015년 4월) 네 장의 방향을 엇걸어 자리를 잡았다
  { s: 39154, lat: -27.4, r: 1.15, look: 'round', head: [5, 1.8], color: '#8f8c84' }, { s: 39161, lat: -23.9, r: 1.15, look: 'round', head: [5, 1.8], color: '#8f8c84' }, { s: 39133, lat: 6.6, r: 1.15, look: 'round', head: [5, 1.8], color: '#8f8c84' }, { s: 39188.7, lat: -6.3, r: 1.1, look: 'round', head: [5, 1.8], color: '#8f8c84' },
];
/** 지도에 적힌 폭보다 넓은 상판을 길 쪽으로 이어 붙인 곳. line 은 [거리, 상판 끝의 옆 거리].
 *  노량대교: 지도(OSM)의 가까운 상판은 가운데가 길에서 16.6m(64번), 7.4m(67번) 떨어지고 폭이 10m 라 끝이 11.6m, 2.4m 물러난다.
 *  67번 자료에서는 상판 끝이 화면 위까지 곧게 서서 카메라 바로 위(옆 거리 0)에 있다. */
export const HAN_EAVES: { name: RegExp; line: [number, number][] }[] = [
  /* 18.6~18.93km: 참고 자료에서 상판 끝이 자전거길 가운데쯤에 걸린다 */ { name: /노량대교/, line: [[18590, -1.6], [18610, -0.9], [18700, -0.4], [18750, -0.8], [18810, -0.2], [18860, 1], [18910, 1.4], [18925, 0]] },
  { name: /노량대교/, line: [[19205, -4], [19245, -0.6], [19270, 0], [19470, 0], [19510, -5]] },
];
/** 나란히 붙은 고가 상판. 지도의 길은 상판 가운데가 아니라 차로를 따라 그려져 상판 사이가 벌어지고 높이도 저마다 튄다.
 *  lead 는 길 쪽 상판(자료의 다리 거리), rows 는 [자료의 다리 거리, lead 가운데에서 잰 옆 거리(m, 왼쪽이 -)]. 끝 ease 미터는 지도의 자리로 되돌려 찻길에 잇는다.
 *  노량대교: 참고 자료에서 길 쪽 두 상판은 맞붙고 강 쪽 상판과의 사이에는 1.8m 쯤의 흰 중앙분리대만 있다. top 은 상판의 가장 높은 해발(어림) */
export const HAN_ABREAST: { name: string; lead: number; rows: [number, number][]; top: number; ease: number; /** 자리와 높이는 두고 폭만 이 값으로 넓혀 사이를 메운다 */ wide?: number; /** 메운 자리의 색 */ tone?: string }[] = [
  { name: '노량대교', lead: 18276, rows: [[18056, -10.2], [19836, -26.1]], top: 17, ease: 60 },
  /* 참고 자료에서 두 상판을 더한 폭은 27m 이고 틈이 없다 */ { name: '탄천2고가교', lead: 29610, rows: [[30120, 0]], top: 999, ease: 60, wide: 13.4, tone: '#8b8a85' }];
/** 위의 교각을 세운 곳. 셈으로 세우는 교각은 두지 않는다: [처음, 끝, 옆 거리의 두 끝] */
export const HAN_BARE: [number, number, number, number][] = [[25676, 25708, -45, 13], [28990, 29060, -10, 45], [29400, 29760, -60, 60], [39118, 39200, -42, 22]];
/** 폭 8m 아래 고가의 교각이 위로 벌어지는 둥근 외기둥인 곳(91번, 26.78~27.08km 참고 자료) */
export const HAN_GOBLET: [number, number, number, number][] = [[26500, 27115, -270, 90]];
/** 자리로 색을 정하는 고가: [노선 거리, 옆 거리, 거더 색] */
export const HAN_PAINT: [number, number, string][] = [[29026, 11, '#2f4a63']];

/** 멀리서도 보이는 건물과 섬. h 는 땅에서 잰 높이(m), base 는 산꼭대기처럼 땅 높이를 따로 줄 때의 해발 */
export interface Skyline { name: string; lat: number; lon: number; h: number; look: 'gold63' | 'assembly' | 'lotte' | 'namsan' | 'sebit' | 'stadium' | 'glass' | 'union' | 'parc'; w?: number; d?: number; turn?: number; base?: number; color?: string }
export const SKYLINE: Skyline[] = [
  { name: '63빌딩', lat: 37.51985, lon: 126.94025, h: 249, look: 'gold63', turn: 0.5 },
  { name: '국회의사당', lat: 37.5319, lon: 126.91417, h: 70, look: 'assembly', turn: 0.663 },
  { name: '국회의원회관', lat: 37.52936, lon: 126.91421, h: 46, look: 'glass', w: 62, d: 140, turn: 0.663, color: '#7fa6ba' },
  { name: '국회도서관', lat: 37.53129, lon: 126.91711, h: 28, look: 'glass', w: 64, d: 85, turn: 0.663, color: '#a9a69c' },
  { name: '롯데월드타워', lat: 37.51255, lon: 127.10255, h: 555, look: 'lotte' },
  { name: '남산서울타워', lat: 37.55117, lon: 126.98823, h: 236, look: 'namsan', base: 243 },
  { name: '세빛섬', lat: 37.51165, lon: 126.99533, h: 27, look: 'sebit' },
  { name: '올림픽주경기장', lat: 37.51583, lon: 127.0728, h: 34, look: 'stadium' },
  { name: '파크원 타워1', lat: 37.52628, lon: 126.92725, h: 318, look: 'parc', w: 48, d: 48 },
  { name: '파크원 타워2', lat: 37.52578, lon: 126.92805, h: 246, look: 'parc', w: 44, d: 44 },
  { name: 'IFC 3', lat: 37.52515, lon: 126.92545, h: 283, look: 'glass', w: 42, d: 42, color: '#8fa9b5' },
  { name: 'LG트윈타워 동', lat: 37.52815, lon: 126.92986, h: 144, look: 'glass', w: 46, d: 30, color: '#6d8390' },
  { name: 'LG트윈타워 서', lat: 37.52767, lon: 126.92873, h: 144, look: 'glass', w: 46, d: 30, color: '#6d8390' },
  { name: '트레이드타워', lat: 37.50865, lon: 127.06085, h: 227, look: 'glass', w: 44, d: 44, color: '#7d8f98' },
  { name: '아크로서울포레스트 1', lat: 37.54415, lon: 127.04345, h: 200, look: 'glass', w: 36, d: 30, color: '#5f6d74' },
  { name: '아크로서울포레스트 2', lat: 37.54365, lon: 127.0444, h: 200, look: 'glass', w: 36, d: 30, color: '#5f6d74' },
  // 높이 105m 는 하남시 안내, 자리는 168번 자료의 방향과 OSM 하남유니온파크를 맞춘 어림
  { name: '하남유니온타워', lat: 37.54713, lon: 127.2203, h: 105, look: 'union' },
  { name: '테크노마트', lat: 37.5357, lon: 127.0958, h: 189, look: 'glass', w: 58, d: 46, color: '#a3a6a3' },
];
/** 지도 자료에 없는 다리: 이름과 x 가 맞는 다리에서 옆으로 off(m) 떨어져 나란하다. cut 은 끊긴 구간(처음부터 잰 m).
 *  옛 행주대교: 자리, 폭 10m, 상판 이음매 30m, 강 가운데 끊긴 곳은 참고 자료(2026-12-26 에 봄)에서 쟀다. 높이는 옆 다리와 같게 둔 어림이고, 5번 자료의 상판 높이와 맞는다 */
export const HAN_BESIDE = [{ of: '행주대교', x: 1151, name: '옛 행주대교', off: 18.1, w: 10, cut: [815, 930] as [number, number], lampless: true, /* 참고 자료의 때 묻은 콘크리트 상판과 얼룩진 난간벽 */ top: '#423d36', wall: '#3f3b34' }];
