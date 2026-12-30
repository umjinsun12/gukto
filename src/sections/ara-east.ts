import type { CanalBridgeDef, FenceDef, PathDef, ReliefDef, SectionDef, WaysideDef } from './types';

/** 아라 자전거길 동쪽 절반: 아라폭포를 지난 10.4km 부터 아라한강갑문(20.5km)까지의 배치.
 *
 *  근거: 참고 자료 36~72번(2015년 6·7월, 65~69번은 2025년 12월)과 구간 표, 72번 참고 자료.
 *  42번은 앞 참고 자료가 없어 41번과 43번을 이었다. 찻길에서 찍힌 65~69번은 화면 왼쪽에 보이는
 *  자전거길의 자리와 색을 재서 옮겼다. 다리 위에서 찍힌 52번은 앞뒤 지점으로 이은 어림이다. 옆 거리와 높이는 모두 참고 자료에서 잰 어림값이다. */
type W = WaysideDef;
type Pt = [number, number];
/** 처음 비교할 때 쓴 좌표 계산이 앱과 달라, 참고 자료만 보고 놓은 물건은 지점마다 아래 거리(m)만큼 노선을 따라 밀려 있었다.
 *  이 파일의 거리는 처음 잰 값 그대로 두고, 내보낼 때 real() 로 바로잡는다. 다리·OSM 길·노선 모양에 맞춰 놓은 구역
 *  (44 다남교, 47 계양대교, 52 귤현대교, 53 굴포천1교 앞, 59 벌말교, 62 백운교, 65 앞 굽이, 71 전호대교, 72 노선 끝)은 0 이라 움직이지 않는다. */
const GAP: Pt[] = [[10400, 0.7], [10620, 0.7], [10740, 1], [10910, 1], [11030, 1.3], [11200, 1.3], [11310, 1.6], [11490, 1.6], [11600, 1.9], [11780, 1.9], [11890, 2.3], [12060, 2.3], [12180, 2.6], [12340, 2.6], [12480, 0], [12680, 0], [12760, 3.2], [12920, 3.2], [13040, 3.5], [13220, 3.5], [13290, 0], [13560, 0], [13610, 4.2], [13760, 4.2], [13860, 4.5], [14040, 4.5], [14140, 4.8], [14300, 4.8], [14400, 5.1], [14600, 5.1], [14720, 0], [15080, 0], [15240, 5.3], [15420, 5.3], [15520, 5.1], [15740, 5.1], [15800, 4.3], [16000, 4.3], [16090, 4.1], [16280, 4.1], [16380, 4], [16560, 4], [16650, 0], [16860, 0], [16960, 3.9], [17140, 3.9], [17240, 3.7], [17440, 3.7], [17550, 0], [17710, 0], [17800, 3.6], [18000, 3.6], [18100, 3.5], [18380, 3.5], [18430, 0], [18474, 0], [18476, 8.9], [18640, 8.9], [18690, 9.1], [18850, 9.1], [18950, 6.5], [19160, 6.5], [19250, 6.7], [19420, 6.7], [19520, 6.8], [19682, 6.8], [19690, 0], [19760, 0], [19840, -7.3], [20010, -7.3], [20120, 0]];
const real = (s: number) => { const i = GAP.findIndex(([a]) => a >= s); if (i <= 0) return s + (i ? 0 : GAP[0][1]); const [a, u] = GAP[i - 1], [b, v] = GAP[i]; return Math.round((s + u + ((v - u) * (s - a)) / (b - a)) * 100) / 100; };
/** 좌표나 노선에서 얻은 자리라 옮기지 않는 물건 */
const FIXED = new Set(['pavilion', 'gate-tower', 'lock', 'revet-wall', 'plank-fence', 'mesh-line', 'edge-line', 'far-bank', 'cut-bank', 'lift-tower']);
const span = <X extends { from: number; to: number }>(q: X): X => ({ ...q, from: real(q.from), to: real(q.to) });
/** 나무 줄은 버팀목과 짝이 맞도록 한 그루씩 옮긴다 */
const settle = (w: W): W | W[] => w.kind === 'trees' ? Array.from({ length: Math.ceil((w.to - w.from) / w.gap) }, (_, i) => { const s = real(w.from + i * w.gap); return { ...w, from: s, to: s + 0.1 }; }) : w.kind === 'prop' ? (FIXED.has(w.type) ? w : { ...w, s: real(w.s), to: w.to === undefined ? undefined : real(w.to) }) : w.kind === 'path' ? { ...w, pts: w.pts.map(([s, l]) => [real(s), l]) } : w.kind === 'mown' ? w : span(w);
/** 서쪽(ara.ts)과 맞닿는 자리 */
export const EAST = 10400;
const END = 20484;
const every = (from: number, to: number, gap: number, f: (s: number, i: number) => W): W[] => Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, i) => f(from + i * gap, i));
const pave = (from: number, to: number, a: number, b: number, mat: Extract<W, { kind: 'pave' }>['mat']): W => ({ kind: 'pave', from, to, lat: [a, b], mat });
const prop = (type: Extract<W, { kind: 'prop' }>['type'], s: number, lat: number, to?: number, text?: string): W => ({ kind: 'prop', type, s, lat, to, text });
const green = (from: number, to: number, a: number, b: number, h: number, leaf: Extract<W, { kind: 'green' }>['leaf']): W => ({ kind: 'green', from, to, lat: [a, b], h, leaf });
const mown = (from: number, to: number, a: number, b: number): W => ({ kind: 'mown', from, to, lat: [a, b] });
const lamps = (from: number, to: number, lat: number, gap: number) => every(from, to, gap, (s) => prop('arm-lamp', s, lat));
/** trees 의 size 는 모형에 곱하는 배율이다. 이 파일에서는 m 단위 키(tall)로 받아 모형 높이로 나눈다 */
const TALL = { zelkova: 11.3, cherry: 7.9, green: 11, redpine: 13.2, nutpineA: 14.4, willow: 9.3 } as const;
/** 받침대: 지점 48~51 은 위아래 두 층, 그 동쪽(지점 54, 57~64)은 한 층 */
const stakes = (s: number, lat: number) => prop('stakes', s, lat, undefined, s > 14860 ? 'mid' : undefined);
/** 54~64번의 둥근 나무는 잎이 촘촘하다(단풍나무나 느티나무 모양) */
const thick = (s: number, species: string) => (species === 'slim' && s > 15300 && s < 18440 ? true : undefined);
const trees = (from: number, to: number, lat: number, gap: number, tall: number, species: keyof typeof TALL | 'slim' | 'spire', stake = false, girth?: number, dense = thick(from, species)): W[] => [{ kind: 'trees', from, to, lat, gap, size: species === 'slim' || species === 'spire' ? tall : tall / TALL[species], species, girth, dense }, ...(stake ? every(from, to - 0.5, gap, (s) => stakes(s, lat)) : [])];
/** 버팀목을 댄 외줄기 가로수. size 는 m */
const young = (from: number, to: number, lat: number, gap: number, tall = 4.2, species: 'spire' | 'slim' = 'spire', girth?: number, dense = thick(from, species)): W[] => [{ kind: 'trees', from, to, lat, gap, size: tall, species, girth, dense }, ...every(from, to - 0.5, gap, (s) => stakes(s, lat))];
/** 17.0~17.6km 오른쪽 소나무. 자리는 최근 참고 자료의 갓, 키는 참고 자료(2015-07, 2026-08)에서 잰 7~9m(숲)와 4.5~5.5m(새로 심은 것)의 낮은 쪽이다 */
const pine = (s: number, lat: number, size: number, species: 'redpine' | 'spread-pine', behind?: 'far', stake?: boolean): W => ({ kind: 'trees', from: s, to: s + 0.5, lat, gap: 50, size: species === 'redpine' ? size / TALL.redpine : size, species, ...(behind && { behind }), ...(stake && { stake: 'thin' }) }) as W;
const grove = (from: number, gap: number, edge: string, more = ''): W => prop('pine-grove', from, 0, from + 1, `${gap}|${edge}|${more}`);
const PINES: W[] = [
  // 16.97~17.04km 와 17.59~17.63km 의 빽빽한 솔숲. 가장자리는 참고 자료의 갓을 이은 여러모꼴이고, 그 안을 3m 남짓 사이로 채운다
  grove(16966, 3.1, '1,13 31,11.5 46,12 59,20 68,27 53,26 36,25.6 11,25 0,23'),
  grove(17038, 3.4, '1,18 14,17 17,21 5,25 0,22'),
  grove(17592, 3.3, '0,27.5 21,19.6 34,19 39,26 28,34 3,36'),
  // 큰 찻길 옆에 버팀목을 대어 새로 심은 무리(참고 자료 2026-08, 참고 자료보다 나중)
  grove(17040, 0, '1,42 5,45 8,41.5 11,44.6 14,42.4 17,45 20,41.4 23,44 27,42.6 32,44.6 38,42.8', 'stake'),
  // 17.45~17.58km 잔디밭에 흩어진 가지 넓은 어린 소나무
  ...'109,37.9 115,38.1 121,39.8 128,41.2 142,36.4 146,35.2 149,34.0 153,36.7 155,32.7 159,30.3 162,34.9 177,33.8 181,31.1 184,31.2'.split(' ').map((q, i) => { const [d, l] = q.split(',').map(Number); return pine(17400 + d, l, 4.4 + (i % 4) * 0.3, 'spread-pine', undefined, true); }),
];
/** 잎을 짙은 녹색으로(57, 61번), 볕에 바랜 초록으로(54번) */
const hue = (c: [number, number, number]) => (w: W): W => (w.kind === 'trees' ? { ...w, hue: c } : w), DEEP = hue([0.56, 0.72, 0.62]), LEAF = hue([0.78, 0.8, 0.8]);
const curb = (from: number, to: number, lat = 1.9, text?: string) => prop('curb', from, lat, to, text);
/** 풀에 반쯤 묻힌 낮고 어두운 턱(57~63) */
const SUNK = '#8a8778,0.1';
const line = (from: number, to: number, lat: number, color = '#d6d4cb') => prop('yellow-line', from, lat, to, color), dashes = (from: number, to: number, lat: number) => prop('lane-dash', from, lat, to);

const paths: PathDef[] = [
  { from: EAST, to: 10700, look: 'joint', aged: true, grey: true, tone: 'solid', flatL: 4.8, flatR: 3, seen: [37] },
  { from: 10700, to: 10980, look: 'joint', aged: true, grey: true, tone: 'stone', flatL: 5, flatR: 3.4, seen: [38] },
  // 39~43번에서 잰 폭: 자전거길 약 4m, 보행로 약 2.2m
  { from: 10980, to: 11260, look: 'joint', aged: true, grey: true, tone: 'stone', l: -4.3, lane: -2.05, r: 2.15, laneR: 2, flatL: 5.2, flatR: 3.6, seen: [39] },
  { from: 11260, to: 11944, look: 'joint', aged: true, grey: true, l: -4.3, lane: -2.1, r: 2.15, laneR: 2, flatL: 5.2, flatR: 3.6, seen: [40, 41] },
  { from: 11944, to: 12008, look: 'joint', aged: true, grey: true, l: -4.3, lane: -2.1, r: 2.15, laneR: 2, flatL: 5.2, flatR: 8.4, seen: [42] },
  /* 최근 참고 자료: 10.024~12.3km 와 13.68~14.12km 는 붉은 칠이 없는 회색 */ { from: 12008, to: 12302, look: 'joint', aged: true, grey: true, l: -4.3, lane: -2.1, r: 2.15, laneR: 2, flatL: 5.2, flatR: 3.6, seen: [43] },
  { from: 12302, to: 12420, look: 'joint', aged: true, l: -4.3, lane: -2.1, r: 2.15, laneR: 2, flatL: 5.2, flatR: 3.6, seen: [43] },
  { from: 12420, to: 12700, look: 'joint', aged: true, tone: 'fan', flatL: 5, flatR: 3.3, seen: [44] },
  // 45번에서 잰 폭: 자전거길 약 4.2m, 보행로 약 1.6m
  { from: 12700, to: 12862, look: 'joint', aged: true, tone: 'fan', l: -4.4, lane: -2.8, flatL: 5.2, flatR: 2.65, seen: [45] },
  { from: 12862, to: 13300, look: 'split', aged: true, leftYellow: true, lane: -1.6, flatL: 6, flatR: 3.4, seen: [46] },
  { from: 13300, to: 13540, look: 'plaza', tone: 'long', flatL: 22, flatR: 14, seen: [47] },
  // 48번 바로 앞에서 노란 줄이 꺾여 자전거길이 넓어진다
  { from: 13540, to: 13672.6, look: 'joint', aged: true, l: -4.7, lane: -2.25, flatL: 5.4, flatR: 3.4 }, { from: 13672.6, to: 13676.4, look: 'joint', aged: true, l: -4.7, lane: [-2.25, -3.05], flatL: 5.4, flatR: 3.4, seen: [48] },
  { from: 13676.4, to: 13800, look: 'joint', aged: true, grey: true, l: -4.7, lane: -3.05, flatL: 5.4, flatR: 3.4, seen: [48] },
  { from: 13800, to: 14080, look: 'joint', aged: true, grey: true, tone: 'net', flatL: 5, flatR: 3.4, seen: [49] },
  { from: 14080, to: 14118, look: 'joint', aged: true, grey: true, flatL: 5, flatR: 5 },
  { from: 14118, to: 14912, look: 'joint', aged: true, flatL: 5, flatR: 5, seen: [50, 51, 52] },
  { from: 14912, to: 15300, look: 'joint', aged: true, tone: 'pale', flatL: 12.6, flatR: 5, seen: [53] },
  { from: 15300, to: 15500, look: 'joint', aged: true, tone: 'faded', flatL: 4.6, flatR: 9, seen: [54] },
  { from: 15500, to: 15800, look: 'joint', aged: true, tone: 'tile', l: -4.3, lane: -1.85, r: 2.15, laneR: 2, flatL: 5.2, flatR: 34, seen: [55] },
  // 57, 58번에서 잰 폭: 자전거길 약 4.2m, 보행로 약 2.6m
  { from: 15800, to: 15850, look: 'joint', aged: true, tone: 'faded', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.95, flatL: 5.6, flatR: 5 },
  // 56번: 줄이 없는 베이지색 길. 참고 자료 바닥의 길 이름이 55, 57번과 같은 '아라자전거남길'이고 작은 지도에서도 그 길 위에 있어 본선으로 보았다. 앞뒤 끝은 어림
  { from: 15850, to: 16000, look: 'plaza', tone: 'sand', l: -1.95, r: 1.9, flatL: 9, flatR: 4.6, seen: [56] },
  { from: 16000, to: 16660, look: 'joint', aged: true, tone: 'faded', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.95, flatL: 5.6, flatR: 5, seen: [57, 58] },
  { from: 16660, to: 16810, look: 'plaza', tone: 'rose', flatL: 8.5, flatR: 26, seen: [59] },
  // 60~64번: 57, 58번과 같은 폭. 63번 둘레만 색이 바래지 않았다
  { from: 16810, to: 17660, look: 'joint', aged: true, tone: 'faded', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.95, flatL: 5.6, flatR: 5, seen: [60, 61, 62] },
  // 색은 63번 자료 안에서 촬영 자리 약 21m 앞(17.93km)에서 바뀐다
  { from: 17660, to: 17926.4, look: 'joint', aged: true, l: -4.8, lane: -2.2, r: 2.1, laneR: 1.99, flatL: 5.6, flatR: 6.8, seen: [63] },
  { from: 17926.4, to: 18080, look: 'joint', aged: true, tone: 'worn', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.99, flatL: 5.6, flatR: 6.8, seen: [63] },
  { from: 18080, to: 18322, look: 'joint', aged: true, tone: 'worn', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.99, flatL: 5.6, flatR: 8, seen: [64] }, /* 찻길 옆: 회색 아스팔트 가운데의 붉은 띠(2026-08 참고 자료). 띠는 ara-lots.ts 가 그린다 */ { from: 18322, to: 18384, look: 'lone', grey: true, l: -2.6, r: 1.7, lane: -9, laneR: 9, flatL: 4.2, flatR: 3 }, { from: 18384, to: 18436, look: 'joint', aged: true, tone: 'worn', l: -4.8, lane: -2.2, r: 2.1, laneR: 1.99, flatL: 5.6, flatR: 8 },
  // 65~68번: 찻길 왼쪽 보도 자리의 적갈색 길, 흰 점선. 폭은 65번에서 약 4m
  { from: 18436, to: 18474, look: 'lone', flatL: 6, flatR: 6 }, { from: 18474, to: 18700, look: 'lone', tone: 'seam', lane: 0.15, l: -2.25, r: 2.05, flatL: 20, flatR: 14, seen: [65] }, { from: 18700, to: 18800, look: 'lone', tone: 'seam', aged: true, lane: 1, flatL: 14, flatR: 27, seen: [66] }, { from: 18800, to: 19322, look: 'lone', tone: 'seam', aged: true, lane: 1, flatL: 6, flatR: 28, seen: [67] },
  // 68: 주유소 앞을 건너는 밝은 붉은 띠. 뒤쪽 이음매는 다시 벽돌색(어림)
  { from: 19322, to: 19356, look: 'lone', tone: 'cross', l: -1.3, r: 1.3, flatL: 6, flatR: 28, seen: [68] }, { from: 19356, to: 19400, look: 'lone', tone: 'seam', aged: true, lane: 1, flatL: 6, flatR: 28 },
  // 69번: 짙은 아스팔트에 파란 줄, 노란 줄, 흰 줄이 나란하다. 폭 약 5m
  { from: 19400, to: 19620, look: 'lone', tone: 'tar', l: -2.6, r: 2.4, flatL: 5, flatR: 27, seen: [69] },
  // 70, 71번에서 잰 폭: 흰 줄 사이 약 5.8m
  { from: 19620, to: 19690, look: 'lone', tone: 'tar', l: -2.6, r: 2.4, flatL: 5, flatR: 27 }, { from: 19690, to: 20370, look: 'lone', tone: 'dash', l: -3.2, r: 3.2, laneR: 2.9, flatL: 5, flatR: 5, seen: [70, 71] },
  { from: 20370, to: END - 60, look: 'lone', tone: 'bare', l: -3.2, r: 3.2, flatL: 7, flatR: 16 },
  { from: END - 60, to: END + 40, look: 'lone', tone: 'bare', l: -3.2, r: 3.2, flatL: 30, flatR: 34, seen: [72] },
];
export const eastPaths = paths.map(span);

/** 18.23~18.384km: 김포아라대교를 지나 찻길 옆으로 붙는 자리(2026-08 참고 자료). 나무 키는 어림이고 낮은 쪽으로 두었다 */
const EAST18: W[] = [
  // 물가 산책로와 그 바깥의 돌 둑, 풀밭의 소나무와 떨기
  { kind: 'path', mat: 'concrete', w: 2, pts: [[18278, -14.5], [18286, -16], [18295, -18.5], [18303, -24], [18310, -29], [18322, -36.5], [18330, -34], [18352, -33.4], [18373, -32.5]] },
  ...([[18312, -9], [18316, -6.4], [18318, -13], [18322, -17], [18318, -21], [18330, -17], [18337, -20], [18343, -21], [18352, -20], [18351, -16]] as [number, number][]).flatMap(([s, l], i) => trees(s, s + 0.3, l, 50, 6 + (i % 3) * 0.4, 'redpine')),
  green(18352, 18380, -11, -4.4, 1.3, 'mass'), green(18266, 18322, -12, -5.6, 0.5, 'tall'), green(18325, 18352, -12, -4.2, 0.5, 'tall'),
  // 찻길과 자전거길 사이: 빨간 짧은 봉, 회색 가로등, 끝의 볼라드
  prop('flex-posts', 18326, 2.25, 18350, 'red'), prop('street-lamp', 18298, 17.4, undefined, '8'), prop('street-lamp', 18330, 2.2, undefined, '8'), prop('street-lamp', 18362, 2, undefined, '8'),
  // 찻길 오른쪽의 초록 철망 뒤 나무 줄
  ...([[18326, 21.5], [18333, 20], [18340, 21], [18346, 20], [18352, 21.5], [18358, 20], [18365, 21]] as [number, number][]).flatMap(([s, l], i) => trees(s, s + 0.3, l, 50, 5.4 + (i % 3) * 0.6, i % 3 ? 'slim' : 'redpine')), green(18332, 18372, 19.4, 24, 0.9, 'dark'),
];
const wood = (from: number, to: number, lat?: number): FenceDef => ({ from, to, side: -1, style: 'timber', lat }), wall = (from: number, to: number, side: 1 | -1, lat: number): FenceDef => ({ from, to, side, style: 'wall', lat });
const fences: FenceDef[] = [
  wood(EAST, 12700), wood(12700, 12862), { ...wood(12862, 13300, -5.4), low: true }, wood(13540, 13643.6), wood(13643.6, 13673, -4.95), wood(13673, 13800), { ...wood(13800, 14912), faded: true }, wood(14912, 15036, -11.6), wood(15300, 15850), wood(16000, 16660), wood(16810, 18232), /* 그 뒤는 초록 철망(2026-08 참고 자료, 자리는 참고 자료) */ { from: 18232, to: 18322, side: -1, style: 'mesh', lat: -5.1 }, { from: 18325, to: 18380, side: -1, style: 'mesh', lat: -3.5 }, { from: 18386, to: 18430, side: -1, style: 'mesh', lat: -5.1 }, { from: 18330, to: 18374, side: 1, style: 'mesh', lat: 18.2 },
  // 낮은 콘크리트 벽(37, 44, 45), 굴포천1교 앞의 찻길 방호벽과 왼쪽 낮은 벽(53)
  { ...wall(EAST, 10700, 1, 2.7), h: 0.6 }, { ...wall(12420, 12700, 1, 2.3), h: 0.5 }, { ...wall(12700, 12862, 1, 2.3), h: 0.36 }, { ...wall(14912, 15036, -1, -11.6), h: 0.35 }, { ...wall(14920, 15040, 1, 3.6), h: 1 },
  { from: 18474, to: 18700, side: -1, style: 'mesh', lat: -2.35 }, { from: 18474, to: 18511, side: 1, style: 'mesh', lat: 7.9, h: 1.2 }, { from: 19030, to: 19142, side: -1, style: 'mesh', lat: -2.5 }, { from: 19637, to: 19690, side: -1, style: 'mesh', lat: -2.9 },
  { from: 19700, to: 20130, side: -1, style: 'guard', lat: -4.4 },
];
export const eastFences = fences.map(span);

export const eastBridges: CanalBridgeDef[] = [
  { n: '목상교', h: 34, look: 'vault', rib: [-90, 19], color: '#88867e', tint: '#908e86', rail: 44 }, { n: '다남교', h: 21, look: 'haunch', pier: 9, pier2: -84, round: true, deep: [7.6, 2.7, 2.6], rail: 44 }, { n: '계양대교', h: 30, look: 'haunch', pier: -11, pier2: -149, deep: [8, 3.2], deck: '#686c6d', rail: 45 }, { n: '귤현대교', h: 25, look: 'haunch', color: '#7db79f', w: 13, bare: true, piers: [-330, -240, -158, -14, 87, 189, 262, 345], deck: [[-560, 8], [-312, 22.5], [-240, 21.5], [-116, 25], [-20, 27.8], [95, 28.6], [200, 28], [267, 26.4], [400, 23], [555, 12]] },
  { n: '벌말교', h: 16, look: 'haunch', pier: -6.6 }, { n: '백운교', h: 16, look: 'plain', bare: true }, { n: '드림로', h: 16, look: 'haunch', pier: -6.9, bare: true }, { n: '김포아라대교', h: 18, top: 11, look: 'arch', color: '#dcdad2', tint: '#7b7e7d', deck: [[-352, 10], [-250, 18], [-165, 20.5], [-80, 22], [0, 21.2], [70, 20.5], [152, 13]], mono: { off: -8.6, feet: [7.5, -162] } }, { n: '하나교', h: 17, look: 'plain', w: 24, split: 7, bare: true, land: 10.05, lanes: [[-8.9, 7.7], [-5.8, 3.3]] }, { n: '전호교', h: 16, look: 'haunch', pier: -9, pier2: 24 }, { n: '전호대교', h: 18, look: 'haunch', pier: -12, pier2: 26, w: 26, arch: 7, bare: true },
];
/** 62번: 교각을 피해 오른쪽으로 2.4m 돌아가는 길. 53번: 굴포천1교 앞에서 왼쪽으로 굽는 길. 옮긴 거리는 참고 자료의 노란 줄과 흰 줄에서 쟀다 */
export const eastNudge: NonNullable<SectionDef['nudge']> = [[[15012, 0], [15032, -1.5], [15046, -1.8], [15080, 0]], [[17636, 0], [17652, 2.4], [17660, 2.4], [17688, 0]]];
/** 참고 자료에서 잰 폭으로 다시 그린 아라육로, 한 장으로 합친 전호대교 */
/** 전호교: 자전거길 다리 구간(19671~19688m)에서 땅이 깎이며 옆 찻길 바닥까지 꺼지던 것을 노선 높이로 받친다. 지도 좌표 [x, z, y] */
export const eastTilts: NonNullable<SectionDef['tilts']> = [{ p: [8585.8, -2085.9, 8607.1, -2096.9, 8624.9, -2106.3, 8635.6, -2112.5, 8645.0, -2121.1, 8648.2, -2127.1, 8669.7, -2121.0, 8663.8, -2108.9, 8649.2, -2094.7, 8635.8, -2086.7, 8617.6, -2077.0, 8596.0, -2065.9], fade: 4, bank: true, c: [8585.8, -2085.9, 9.15, 8607.1, -2096.9, 9.24, 8624.9, -2106.3, 9.27, 8635.6, -2112.5, 9.28, 8645.0, -2121.1, 9.28, 8648.2, -2127.1, 9.28, 8669.7, -2121.0, 9.28, 8663.8, -2108.9, 9.28, 8649.2, -2094.7, 9.28, 8635.8, -2086.7, 9.27, 8617.6, -2077.0, 9.24, 8596.0, -2065.9, 9.15] }];
export const eastDropRoads: NonNullable<SectionDef['dropRoads']> = [{ from: 18462, to: 19700, lat: [1, 46], names: ['아라육로', '아라육로58번길', '굴포천1교'] }, { from: 18186, to: 18384, lat: [1, 48], names: ['정서진로'] }, { from: 20240, to: 20256, lat: [-20, 20], names: ['전호대교'], cross: true }];
/** 난간 바로 너머가 물인 곳(참고 자료조사의 '물까지')의 물가 줄 */
export const eastBank = [[EAST, 13290], [13548, 14905], [15510, 16650], [16820, 18380]].map(([from, to]) => ({ from, to, lat: -8.6 }));
/** 옛 고도 자료에 남은 둔덕을 뱃길 물가 높이로 낮춘다(왼쪽) */
const relief: ReliefDef[] = [
  // 55번 둑 약 4.5m, 60번 조각공원 뒤 약 2.6m, 70번 덩굴 둔덕 약 2m(모두 참고 자료에서 잰 어림)
  { from: 15530, to: 15760, lat: [41, 52], dy: 5.8, ramp: 40 }, { from: 17040, to: 17105, lat: [24, 50], dy: 2.6, ramp: 25 },
  // 46번 오른쪽 비탈: 참고 자료에서 잰 덤불 윗선이 길에서 10m 옆에 약 8m
  { from: 12870, to: 13270, lat: [8.5, 25], dy: 4.4, ramp: 40 }, { from: 11900, to: 13160, lat: [-34, -2], dy: -0.2, ramp: 60 },
  // 오른쪽 비탈: 참고 자료에서 읽은 높이(48번 약 4.6m, 49번 약 1.6m)
  { from: 13632, to: 13770, lat: [13, 30], dy: 4.6, ramp: 30 }, { from: 13840, to: 14060, lat: [8, 26], dy: 1.7, ramp: 40 }, { from: 16060, to: 16370, lat: [15, 34], dy: 2.8, ramp: 40 }, { from: 15850, to: 15990, lat: [10, 34], dy: 3, ramp: 30 },
  // 13.44~13.55km 찻길 밑 풀비탈: 길가에서 바로 올라 윗선이 약 2.5m(참고 자료 2015-07). 13.40~13.44km 는 단 뒤에서 오른다
  { from: 13446, to: 13464, lat: [9.5, 30], dy: 2.5, ramp: 8, slope: 5 }, { from: 13472, to: 13550, lat: [8.5, 30], dy: 2.5, ramp: 8, slope: 3.1 }, { from: 13404, to: 13438, lat: [14, 30], dy: 2.4, ramp: 8, slope: 10.8 },
  // 15.50km 굴다리 위의 둑
  { from: 15486, to: 15508, lat: [34, 48], dy: 3.6, ramp: 12, slope: 29.6 },
  // 52번 오른쪽 찻길 둑 약 6m(눈높이로 잰 어림)
  { from: 14800, to: 14910, lat: [30, 60], dy: 5.6, ramp: 35 },
  // 61번 약 3m, 62·63번 약 4.3m
  { from: 17200, to: 17540, lat: [17, 34], dy: 3, ramp: 40 }, { from: 17590, to: 17730, lat: [16, 34], dy: 4.3, ramp: 40 },
  // 63번 오른쪽 잔디는 위쪽 끝이 약 3.2m, 64번은 거의 평평해 버스가 선 찻길이 약 0.5m
  { from: 17800, to: 18100, lat: [14, 40], dy: 3.2, ramp: 40 }, { from: 18165, to: 18330, lat: [12, 60], dy: 0.45, ramp: 45 }];
export const eastRelief = relief.map(span);
/** 참고 자료에 맞춰 따로 만든 물류 창고와 겹치는 OSM 건물 */
export const eastHide: Pt[] = [[18357, 69], [18331, 32], [18536, -53], [18645, -48], [18783, -27], [18850, -20], [18963, -18], [19218, 76], [19435, 64], [19485, 57], [19478, 62], [19597, 57], [18573, 65], [18645, 69], [18753, 70], [18839, 77], [19338, -61], [19462, -70], [19597, -80], [19313, -82], [18948, -69], [19329, 99], [18756, 70], [18960, 177], [19003, -80]];

// --- 노선 끝 바깥: 참고 자료와 OSM 자전거길을 따라 왼쪽으로 굽어 갑문을 끼고 도는 길 ---
/** 점들을 부드럽게 이어 촘촘히 나눈다 */
const curve = (p: Pt[], n = 8): Pt[] => p.slice(0, -1).flatMap((b, i) => { const a = p[Math.max(0, i - 1)], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; return Array.from({ length: n }, (_, k): Pt => { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); return [f(0), f(1)]; }); }).concat([p[p.length - 1]]);
/** 진행 방향 오른쪽으로 d 만큼 옮긴 줄 */
const aside = (p: Pt[], d: number): Pt[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [q[0] - (y / l) * d, q[1] + (x / l) * d]; });
const list = (p: Pt[]) => p.map(([a, l]) => `${a.toFixed(2)},${l.toFixed(2)}`).join(' ');
const bend = curve([[-8, 0], [0, -0.2], [5, -2.4], [9.2, -7], [11.8, -14], [13.4, -24], [16, -44], [19, -66], [16.5, -77], [6, -82], [-40, -82], [-110, -81], [-195, -80]]), near = bend.filter(([a, l]) => l > -76 || a > 10);
const way = (mat: Extract<W, { kind: 'path' }>['mat'], w: number, p: Pt[]): W => ({ kind: 'path', mat, w, pts: p.map(([a, l]) => [END + a, l]) });

/** 건너편 물가의 옆 거리(m): 땅 높이 자료에서 쟀고, 위성 사진(2026-12 확인)으로 잰 물가와 5m 안에서 맞는다 */
const FAR: Pt[] = [[12110, 106], [12250, 103], [12390, 108], [12530, 106], [12670, 110], [12810, 110], [12950, 108], [13090, 109], [13230, 110], [13370, 121], [13510, 131], [13650, 120], [13790, 120], [13930, 121], [14070, 129], [14210, 124], [14350, 124], [14490, 122], [14630, 113], [14770, 131], [14880, 140], [15560, 146], [15700, 142], [15840, 148], [15980, 152], [16120, 152], [16260, 142], [16400, 142], [16540, 142], [16680, 153], [16820, 140], [16960, 142], [17100, 138], [17240, 140], [17380, 140], [17520, 136], [17660, 138], [17800, 139], [17940, 139], [18080, 136], [18220, 130], [18360, 162], [18380, 162]];
const farLat = (s: number) => { const i = Math.max(1, FAR.findIndex(([a]) => a >= s)), [a, u] = FAR[i - 1], [b, v] = FAR[i]; return u + ((v - u) * (s - a)) / (b - a); };
/** 건너편 둑 위의 나무 줄. 참고 자료 43~47은 둥근 나무, 48~57은 끝이 뾰족한 침엽수 무리, 58~63은 드문 낮은 나무. 한 그루씩의 자리는 어림이다 */
const farRow = (from: number, to: number, gap: number, tall: [number, number], kinds: (keyof typeof TALL)[], miss: number): W[] => { const out: W[] = []; for (let s = from, i = 0; s < to; i++) { const n = (k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233 + from) * 43758.5453; return v - Math.floor(v); }; if (Math.sin(s * 0.021 + from) + 0.6 * Math.sin(s * 0.057) > miss) out.push({ kind: 'trees', from: s, to: s + 0.1, lat: -(farLat(s) + 25 + n(1) * 9), gap: 1, species: kinds[i % kinds.length], size: (tall[0] + n(2) * (tall[1] - tall[0])) / TALL[kinds[i % kinds.length]] }); s += gap * (0.7 + 0.6 * n(3)); } return out; };

/** 능선의 나무 줄: 키와 간격, 옆 자리를 흩뜨린다(40, 41) */
const ridgeRow = (from: number, to: number, lat: number, [a, b]: [number, number]): W[] => { const out: W[] = [], n = (k: number) => { const v = Math.sin(k * 12.9898 + from) * 43758.5453; return v - Math.floor(v); }; for (let s = from, i = 0; s < to; i++) { const kind = (['green', 'zelkova', 'cherry'] as const)[Math.floor(n(i * 4) * 3)]; out.push(...trees(s, s + 0.1, lat + (n(i * 4 + 1) - 0.5) * 9, 1, a + (b - a) * n(i * 4 + 2) ** 1.4, kind)); s += n(i * 4 + 3) < 0.12 ? 13 : 1.6 + n(i * 4 + 3) * 6; } return out; };

const wayside: W[] = [
  // --- 건너편 물가의 돌 띠와 둑, 나무 줄(43~63) ---
  prop('far-bank', 12116, -100, 12420, 'green'), prop('far-bank', 12420, -100, 14420, 'brown'), prop('far-bank', 14420, -100, 14910, 'green'), prop('far-bank', 15560, -100, 18400, 'green'),
  ...farRow(12120, 12700, 8, [5, 7.5], ['green', 'cherry', 'green'], -0.7), ...farRow(12700, 13500, 8, [5, 7.5], ['green', 'cherry', 'zelkova'], -0.5), ...farRow(13500, 14890, 4.6, [6.8, 9.3], ['nutpineA'], -0.55), ...farRow(15560, 16650, 4.6, [6.5, 9.3], ['nutpineA'], -0.3), ...farRow(16650, 18380, 13, [3.4, 5], ['green', 'cherry'], -0.6),
  // --- 협곡 건너편 물가의 돌 축대, 오른쪽 비탈의 마른 갈색 풀(37~41) ---
  // 건너편 비탈: 37 바위가 드러난 층, 38 풀과 떨기에 능선의 어린나무, 39 층 없는 풀빛에 어린나무 두 줄, 40·41 마른 풀과 떨기에 능선의 숲
  prop('revet-wall', EAST, -90, 11070, '4.2'), prop('revet-wall', 11070, -90, 11340, '2'), prop('revet-wall', 11340, -90, 12110, '4.2'), prop('cut-bank', 10576, -90, 10800, 'rock,-172'), prop('cut-bank', 10800, -90, 11070, 'scrub'), prop('cut-bank', 11070, -90, 11340, 'green'), prop('cut-bank', 11340, -90, 11640, 'dry'), prop('cut-bank', 11640, -90, 12050, 'scrub,-172'),
   ...ridgeRow(11380, 11640, -152, [3, 7.5]), ...ridgeRow(11383, 11640, -146, [3, 6.5]), ...ridgeRow(11391, 11640, -158, [3.5, 8]), ...ridgeRow(11640, 11980, -168, [4, 9]), ...ridgeRow(11980, 12110, -153, [3, 6.5]),
  // --- 협곡(37~45): 난간, 초록 보행로, 붉은 자전거길, 배수로, 오른쪽 가파른 비탈 ---
  mown(EAST, 13300, -42, -4.2), mown(13540, 15036, -42, -4.2), mown(15036, 15300, -60, -5), mown(15300, 18520, -42, -4.2),
  pave(EAST, 10700, 1.74, 2.54, 'concrete'), pave(10700, 10980, 1.76, 2.2, 'grate'), pave(10980, 12420, 2.2, 2.75, 'grate'), pave(12420, 12862, 1.74, 2.2, 'concrete'),
  green(EAST, 10700, 2.7, 15, 0.85, 'slope'), green(EAST, 10700, 14, 24, 1.8, 'layer'),
  green(10700, 10980, 2.6, 5.8, 0.42, 'bloom'), green(10700, 10980, 5, 20, 0.85, 'slope'), green(10980, 11260, 2.8, 5, 0.32, 'bloom'), green(10980, 11260, 4.4, 20, 0.9, 'slope'), mown(11260, 11560, 2.8, 4.6), green(11260, 11560, 2.8, 4.8, 0.3, 'turf'), green(11260, 11560, 4.6, 20, 0.9, 'slope'), green(11560, 11940, 2.95, 5, 0.28, 'clover'), green(11560, 11940, 4.6, 20, 0.85, 'twig'), green(12009, 12100, 2.8, 4.4, 0.28, 'clover'), green(12009, 12100, 3.8, 20, 0.85, 'twig'),
  // --- 야생화테라스 옆(42): 다듬은 관목 띠, 대나무, 블록 옹벽과 그 위 나무 데크. 11.97km 앞쪽은 참고 자료에 안 보여 같은 모습으로 이은 어림 ---
  prop('block-wall', 11942, 8.5, 12009, '4.5,3'), green(11942, 11999, 2.75, 4.05, 0.7, 'trim'), mown(11942, 12011, 3.9, 8.4), prop('bamboo', 11944, 6.7, 11983), green(11944, 11984, 6.3, 7.8, 5, 'spray'), ...([[11985.4, 3.6, 1.1], [11987.2, 2.6, 0.9], [11990.4, 3.5, 1], [11992.2, 2.7, 0.9], [11995, 2, 0.8]] as [number, number, number][]).map(([s, h, w]) => green(s - w, s + w, 6.7 - w, 6.7 + w, h, 'cane')), ...every(11945, 11983, 2.1, (s, i) => green(s - 0.9, s + 0.9, 5.7, 7.5, [1.9, 1.3, 2.3, 1.5][i % 4], 'cane')), green(11944, 11998, 4.05, 8.2, 0.28, 'turf'), green(11944, 12004, 9, 15, 1, 'hedge'), pave(11999, 12008, 2.75, 7.6, 'concrete'), prop('wood-bench', 12002, 6.6, 12005, '2.4'), prop('slow-sign', 12017, 3.1),
  green(12100, 12260, 2.8, 4.4, 0.35, 'bank'), green(12260, 12280, 2.65, 3.7, 0.3, 'creeper'), green(12260, 12280, 3.4, 4.7, 0.45, 'creeper'), green(12260, 12280, 2.6, 3.6, 0.25, 'bank'), green(12280, 12420, 2.8, 4.4, 0.35, 'bank'), green(12100, 12264, 3.7, 11, 0.9, 'creeper'), green(12264, 12276, 3.6, 5, 0.6, 'creeper'), green(12180, 12420, 6.6, 20, 0.8, 'kudzu-light'), green(12276, 12420, 3.7, 11, 0.9, 'creeper'), green(12266, 12274, 4.5, 6.8, 1.1, 'tangle'), green(12273, 12282, 4.2, 7, 1.5, 'thicket'), green(12268.6, 12269.6, 4.6, 5.6, 1, 'thicket'), green(12271, 12271.8, 5.4, 6.6, 1.1, 'thicket'), green(12100, 12180, 9, 20, 1.5, 'thicket'), green(12420, 12640, 2.4, 4, 0.42, 'turf'), green(12420, 12640, 2.9, 11, 2, 'layer'), green(12420, 12640, 11, 21, 1.6, 'vine'), green(12640, 12862, 2.45, 8.5, 0.55, 'bloom'), green(12640, 12862, 6.5, 16, 0.5, 'turf'), green(12640, 12862, 15, 23, 1.6, 'layer'),
  ...lamps(10451, 10700, 3.3, 57), ...lamps(11405.5, 11660, 3.6, 57), ...lamps(11719, 11960, 3.4, 57), ...lamps(12017.6, 12240, 3.4, 57), ...lamps(12330, 12690, 3.3, 57), ...lamps(12787, 12850, 2.8, 57), prop('way-sign', 10543, 3.25), prop('groove-wall', EAST, 2.7, 10700), prop('steps', 10470, 3.6), prop('foot-rail', 12272, 3, 12290), prop('wood-steps', 12856, 3.6), prop('foot-rail', 12853, 2.9, 12861), prop('life-ring', 11300, -3.85), prop('life-ring', 12200, -3.85), green(12283, 12350, 8, 17, 2.6, 'dark'), ...trees(12284, 12312, 13.4, 5.5, 9.2, 'green'), ...trees(12287, 12312, 16.5, 6, 9.2, 'zelkova'), ...trees(12290, 12345, 10.4, 6.5, 7.4, 'zelkova'), ...trees(12318, 12345, 13.5, 7, 8.4, 'green'),
  // --- 계양역 앞(46): 흰 줄 바로 밖이 풀, 회색 블록 보행로 양쪽에 버팀목 댄 외줄기 나무 ---
  pave(12862, 13300, -4.2, -2.7, 'small'), pave(12862, 13300, -1.95, -1.72, 'concrete'), pave(12880, 13300, 1.98, 2.42, 'grate'), curb(12862, 13300, 1.86), ...young(12870.5, 13296, -2.25, 8, 7.2), ...young(12873, 13296, -4.8, 7.5, 6.4), mown(12862, 13300, -9, -1.9),
  green(12862, 13300, 2.44, 3.5, 0.45, 'bank'), green(12862, 13300, 2.5, 15, 0.9, 'briar'), green(12862, 13300, 11, 22, 1.6, 'layer'), ...trees(12900, 13290, 12, 17, 4.6, 'cherry'), ...lamps(12906, 13290, 3.2, 57), prop('slow-sign', 13134, 3.2),
  // 계양대교의 둥근 탑 넷(위성 사진에서 잰 자리. 넷째는 13427 이지만 47번 자료에 맞춰 세운 유리 건물이 이 탑의 아래층이라 그 안에 세운다)
  prop('lift-tower', 13332.5, -147.5, undefined, '50'), prop('lift-tower', 13375.2, -150, undefined, '50'), prop('lift-tower', 13383.3, -10.3, undefined, '50'), prop('lift-tower', 13419, -12.4, undefined, '50'),
  // --- 계양대교 옆 귤현나루(47): 따뜻한 회색 블록 광장, 유리 곡면 건물, 오른쪽 콘크리트 단과 뾰족한 나무 줄. 노점과 사람은 그날만 있던 것이라 줄였다 ---
  pave(13300, 13540, -21, -1.72, 'long'), pave(13300, 13424, 1.72, 6.9, 'long'), pave(13424, 13540, 4.4, 6.9, 'long'), prop('glass-curve', 13416, -11.6, undefined, '8.2'), prop('canopy', 13438, -13, 13446),
  mown(13300, 13540, 2, 34), green(13426, 13536, 2.4, 4.1, 0.3, 'daisy'), curb(13424, 13538, 2.1), curb(13424, 13538, 4.3),
  ...young(13462, 13538, 3.2, 9, 6.6), ...trees(13444, 13532, -7, 15, 4.6, 'zelkova'), prop('board', 13440, -7.5, undefined, '귤현나루'), prop('guide-sign', 13476, 21, undefined, '귤현/계양역'), prop('wood-bench', 13460, -14, 13530, '16'),
  // --- 48: 턱 바로 뒤에 노란 꽃 띠, 그 위는 흰 들꽃 비탈. 배수로 없음 ---
  curb(13540, 14912), green(13562, 13800, 2.15, 5.8, 0.42, 'bloom'), green(13562, 13800, 5.2, 15, 0.6, 'meadow'), green(13540, 13800, 15, 18, 1.5, 'layer'), ...young(13561.6, 13796, 3.2, 9, 7.2), prop('slat-gate', 13677.6, -5.06, 13679.4), prop('life-ring', 13681.3, -5), prop('pavilion', 13800, -152),
  // --- 49: 턱 뒤 짧은 풀에 외줄기 나무, 그 뒤 관목 비탈 ---
  mown(13800, 14090, 1.9, 4.6), mown(14090, 14700, 1.9, 3), mown(14700, 14915, 1.9, 24), ...young(13805.5, 14090, 3, 6, 7.2), ...young(13808, 14090, 9.5, 11, 5), ...young(14093.2, 14380, 3.5, 10, 7.4), ...young(14391.8, 14735, 3, 10, 6.4), ...young(14507, 14735, 7.5, 28, 7), green(13800, 14090, 1.95, 5, 0.26, 'clover'), green(13800, 14090, 4.5, 6.8, 0.5, 'meadow'), green(13800, 14090, 4.6, 13, 1.9, 'layer'),
  // --- 귤현대교까지(50, 51) ---
  green(13800, 14090, -7.4, -4.7, 0.6, 'meadow'), green(14090, 14735, -7.8, -4.7, 0.84, 'bank'),
  green(14090, 14700, 1.95, 4.1, 0.25, 'clover'), green(14090, 14360, 2.4, 16, 1.7, 'cattail'), green(14360, 14700, 2.2, 16, 1.2, 'reed'), ...trees(14510, 14735, 36, 13, 5, 'cherry'),
  // --- 귤현대교를 지나 갈림길까지(52): 짧은 풀밭과 흰 들꽃, 받침대 댄 외줄기 나무, 낮은 울타리 두 줄, 덤불 둑과 찻길 가로수. 다리 바로 밑(14.74~14.78km)은 참고 자료가 없어 어림 ---
  green(14780, 14912, 1.95, 4.4, 0.26, 'clover'), green(14780, 14912, 4, 13.5, 0.42, 'meadow'), green(14700, 14780, 2.6, 13.5, 0.42, 'meadow'), ...young(14773.7, 14912, 3.5, 10, 7.8), prop('rope-rail', 14785, 14.5, 14912), green(14785, 14912, 15, 22, 0.6, 'meadow'), green(14785, 14915, 22, 32, 1.7, 'layer'), green(14843, 14856, 17, 25, 2.8, 'dark'), ...trees(14790, 14915, 38, 11, 5.4, 'cherry'), prop('slow-sign', 14862, 3), prop('pergola', 14913, -8, 14918), prop('pergola', 14923, -8.5, 14927), ...lamps(13600, 14790, 2.95, 62), prop('arm-lamp', 14862.2, 3.2), ...every(13570, 14840, 45, (s) => prop('street-lamp', s, 24)), prop('life-ring', 14480, -3.85),
  // 건너편 둑: 낮은 나무 줄(45, 48, 49)
  ...every(12430, 14860, 5, (s, i) => trees(s, s + 0.5, -166 - ((i * 7) % 5) * 3, 50, [3, 5.6, 2.4, 4.4, 7, 3.4, 5][(i * 11) % 7], (['green', 'cherry', 'zelkova'] as const)[(i * 5) % 3])[0]).filter((_, i) => (i * 13) % 9 > 1),
  // --- 굴포천1교 앞(53): 자갈과 풀띠, 찻길 방호벽 ---
  pave(14915, 15044, 1.9, 3.3, 'dirt'), pave(14920, 15044, -4.7, -3.7, 'dirt'), curb(14914, 15044, -3.6, '#6f5d4c,0.12'), mown(14914, 15036, -12, -3.6), pave(14960, 15044, 3.9, 11.6, 'asphalt'), line(14960, 15044, 7.6, '#c9981f'), line(14960, 15044, 7.85, '#c9981f'), ...trees(14985, 15034, 21.5, 9, 7, 'spire'), prop('road-lamp', 15002, 20.5), green(14960, 15044, 2, 3.3, 0.35, 'tall'), mown(14915, 15040, 1.8, 4.4), green(14990, 15036, -11, -9.6, 0.5, 'tall'), ...trees(14932, 14980, -8.2, 14, 3.8, 'cherry'), ...every(14916, 15060, 36, (s) => prop('street-lamp', s, 4.4, undefined, '8')),
  // --- 굴포천1교 건너(54): 오른쪽 잔디와 어린나무, 왼쪽 아래 물가 공원 ---
  curb(15300, 15500), mown(15300, 15500, 1.9, 40), ...([[15331.3, 5.4, 6.2], [15333.8, 5.1, 6.2], [15334.4, 7.3, 5.8], [15336.2, 6.5, 5.6], [15332, 9.7, 6]] as [number, number, number][]).flatMap(([s, l, h]) => [...young(s, s + 0.6, l, 50, h, 'slim', 0.5, false), ...trees(s + 0.35, s + 0.95, l + 0.25, 50, h * 0.92, 'slim', false, 0.45, false)].map(LEAF)), ...young(15343, 15498, 5.2, 8, 5.2, 'slim', 0.7), ...young(15347, 15498, 8, 9, 5, 'slim', 0.7), ...every(15321, 15390, 36, (s) => prop('street-lamp', s, 12.4, undefined, '11')), /* 나란하던 옛 찻길은 최근 참고 자료에 없다. 찻길은 지도의 정서진로 자리에서 오른쪽으로 멀어진다 */ green(15300, 15440, -5.4, -4.4, 0.7, 'hedge'), ...young(15340, 15490, -12, 13, 3.6, 'slim'), ...young(15346, 15455, -26, 15, 3.6, 'slim'),
  // --- 두리나루(55): 흰 판석 광장과 ㄷ자 쉼터 ---
  pave(15540, 15640, 2.64, 33, 'slabs'), pave(15500, 15800, 2.02, 2.45, 'concrete'), curb(15500, 15800, 2.55, '#b9b4a6,0'), prop('arch-shelter', 15632.6, 22.9, undefined, '0.28'), prop('racks', 15641.5, 10.5, 15645), prop('racks', 15630.6, 20.6, 15632.4), prop('wood-bench', 15625, 31.5, 15629, '4'), prop('wood-bench', 15560, 31.5, 15600, '16'),
  // 오른쪽 둑: 풀 비탈에 콘크리트를 덮은 곳이 띄엄띄엄 있고 위에 나무 줄이 있다
  ...([[15636, 15676], [15685, 15713], [15721, 15760]] as Pt[]).map(([a, b]) => green(a, b, 33.5, 44, 0.4, 'lawn')), ...trees(15534, 15760, 45, 6, 3.6, 'slim'), ...trees(15537, 15760, 47, 7, 4.2, 'slim'), ...every(15555, 15760, 33, (s) => prop('street-lamp', s, 49)), ...young(15640, 15641, 31, 50, 3.6, 'slim'), ...young(15632, 15633, 33.5, 50, 4, 'slim'),
  ...young(15640.6, 15641, 8.8, 50, 8.15, 'spire', 1.7), ...young(15640.8, 15641, 8.8, 50, 7.6, 'spire', 1.6), ...young(15645, 15646, 14.7, 50, 7, 'slim', 0.8), ...young(15651, 15652, 20, 50, 5.6, 'slim', 0.7), ...young(15666, 15800, 7.6, 11, 4.8, 'slim'), ...young(15626, 15627, -5.2, 50, 5.8, 'slim'), ...young(15635, 15800, -5, 9, 4.4, 'slim', 0.8), mown(15500, 15800, 1.9, 40), prop('purple-sign', 15590, -3.75),
  // --- 56: 베이지색 길, 흰 줄 울타리, 주황 봉과 배수 덮개, 바람개비를 꽂은 꽃 비탈 ---
  curb(15800, 15850, 2.25, SUNK), curb(16000, 16660, 2.25, SUNK), prop('rope-rail', 15850, -2.5, 16000), green(15850, 16000, -3.9, -2.72, 0.7, 'box'), green(15850, 16000, -2.75, -2.15, 0.34, 'bank'), green(15850, 15902, -7.8, -3.8, 0.6, 'bank'), green(15902, 16000, -7.8, -3.8, 1.3, 'reed'), green(15904, 16000, -7.6, -3.8, 1.2, 'reed'), prop('beacon', 15904.1, -8.2), prop('picket-rail', 15850, -8.1, 16000),
  prop('flex-posts', 15900.8, 1.75, 15901), prop('flex-posts', 15901.8, 1.75, 15902), prop('flex-posts', 15902.8, 1.75, 15903), prop('flex-posts', 15903.9, 1.75, 15904), prop('flex-posts', 15905, 1.75, 15905.2), pave(15898, 15902.5, 1.95, 4.7, 'grate'),
  green(15850, 15898, 2.2, 3.7, 0.7, 'tall'), green(15903.5, 16000, 2.1, 3.9, 1.1, 'reed'), green(15903.5, 16000, 2.4, 3.9, 0.9, 'reed'), pave(15850, 15898, 3.8, 4.3, 'concrete'), pave(15902.5, 16000, 3.8, 4.3, 'concrete'), green(15850, 16000, 4.6, 14, 0.45, 'flower'), green(15890, 15960, 5, 14, 0.42, 'tall'), green(15890, 15960, 4.6, 14, 0.4, 'gold'), prop('pinwheel-field', 15906, 6, 15945), ...lamps(15841.7, 15980, 3.2, 34), prop('arm-lamp', 15906.5, 14.5), ...young(15914, 15990, 15.5, 19, 3.4, 'slim'), ...trees(15940, 15954, 11, 5, 5, 'redpine'),
  // --- 57, 58: 다듬은 덤불과 노란 꽃 비탈, 버팀목 댄 나무들 ---
  mown(16000, 16660, 1.9, 30), green(16168, 16186, 2.5, 4.6, 1.15, 'dark'), green(16187.6, 16191, 4, 6.2, 1.6, 'thicket'), green(16040, 16370, 9, 18, 0.45, 'gold'), green(16474.5, 16500, 2.6, 4.8, 1, 'dark'), green(16500, 16650, 4, 5.6, 0.7, 'hedge'), ...[16084, 16096, 16117, 16140, 16152, 16229, 16248, 16270, 16290, 16312, 16335, 16520, 16526, 16560, 16600].flatMap((s, i) => trees(s, s + 0.5, -6.3, 50, 4.4 + ((i * 3) % 4) * 0.8, 'slim', false, 0.75)), ...([[16191.9, 6], [16195, 5.8], [16203, 5.8], [16219, 5.5]] as Pt[]).flatMap(([s, h]) => [0, 0.1].flatMap((d) => trees(s + d, s + d + 0.5, -6.3, 50, h + 0.9, 'spire', false, 1.7)).map(DEEP)), prop('street-lamp', 16219, 29.8), prop('arm-lamp', 16210, 30), ...young(16190.8, 16191, 9, 50, 5.5, 'slim', 0.8), ...young(16198.5, 16199, 7.6, 50, 6, 'slim', 0.8), ...young(16211, 16370, 6, 13, 4.4, 'slim'), ...young(16482, 16650, 6.6, 9, 4.4, 'slim'), ...young(16487, 16650, 10.5, 9, 4.2, 'slim'), ...young(16480, 16650, 15, 11, 4.6, 'slim'), ...lamps(16100, 16640, 2.95, 62), prop('life-ring', 16300, -3.85),
  // --- 벌말교 밑(59): 분홍 블록 광장, 짙은 난간 ---
  pave(16660, 16810, -8.2, -1.72, 'rose'), pave(16660, 16810, 1.72, 3, 'rose'), pave(16660, 16810, 5, 16.4, 'rose'), pave(16784, 16810, 3, 5, 'rose'), pave(16660, 16830, 18, 30, 'asphalt'), mown(16660, 16810, 2.3, 34), prop('pipe-rail', 16660, -8.4, 16810), green(16660, 16810, -9.8, -8.6, 0.7, 'gold'), green(16780, 16830, 16.5, 17.9, 0.8, 'dark'), prop('yellow-line', 16660, -1.5, 16810, '#d8d5cb'),
  prop('tents', 16812, 11, 16822), ...trees(16812, 16850, 5, 10, 4.6, 'zelkova'), ...every(16680, 16840, 40, (s) => prop('street-lamp', s, 26)), prop('light-tower', 16850, 40),
  // --- 뱃길조각공원과 백운교(60~62) ---
  curb(16810, 17660, 2.25, SUNK), curb(17660, 18430, 2.62, '#bdb8a9,0.08'), mown(16810, 18520, 2.1, 40), prop('box-row', 17046, 0, undefined, '16.5,12.8,0.68,1.11,0 17.3,14.8,0.78,1.11,1 12.8,11.7,0.76,0.86,0 18.9,19.2,1.01,1.17,0 12.2,12.8,0.75,1.10,1 14.6,16.7,0.84,1.10,1 14.0,16.7,0.72,0.66,0 16.7,21.5,1.12,0.72,0 11.8,14.4,0.60,0.59,2 9.5,12.6,0.89,0.81,1 12.6,17.8,0.91,0.67,0 9.1,14.2,1.17,1.19,0 9.9,17.1,0.97,0.41,0 7.0,9.8,0.82,0.60,1 8.1,16.3,0.54,0.42,0 6.4,13.0,0.38,0.43,0 13.2,10.9,0.64,0.22,0 14.3,9.8,0.46,0.24,0'), ...trees(17046, 17104, 27, 7, 4, 'slim'), ...trees(17049, 17104, 31, 9, 4.6, 'cherry'), ...PINES, prop('box-art', 17130, 9, 17148), prop('purple-sign', 17062, -3.75), ...every(17048, 17108, 7, (s, i) => green(s, s + 3.6 + (i % 3), 2.9, 4.6, 0.85, 'thicket')), green(17040, 17110, 2.5, 4.4, 0.5, 'bank'), green(17320, 17480, 2.5, 4, 0.45, 'bank'), ...every(17336, 17478, 9, (s, i) => green(s, s + 2.4 + (i % 2) * 1.6, 2.7, 3.8, 0.6, 'thicket')), green(16860, 17040, 4, 5.4, 0.5, 'hedge'), ...young(16841, 17030, -5.1, 26, 4.4, 'slim'), ...trees(17054.5, 17055.2, -6.8, 50, 4, 'slim', true, 1.1), ...[17065, 17080, 17084.5, 17088, 17112].flatMap((s) => young(s, s + 1, -6.8, 50, 4.2, 'slim')), ...young(17153, 17620, -5.1, 26, 4.6, 'slim').map(DEEP), ...young(17142, 17560, 5.2, 13, 3.6, 'slim'), ...young(17146, 17560, 15, 15, 3.6, 'slim'),
  pave(17570, 17660, 5, 5.5, 'concrete'), prop('life-ring', 17641, -4.95), prop('life-ring', 17380, -4.95), ...lamps(16900, 17600, 3.3, 66), ...every(17672, 17730, 7, (s, i) => trees(s, s + 1, 19 + (i % 3) * 3, 50, 7.5, 'redpine')[0]), prop('signal-arm', 17690, 27),
  // --- 63, 64: 잔디밭과 도랑, 둥근 받침 가로등, 김포아라대교 ---
  // 흰 줄 바로 밖에 폭 0.4m 콘크리트 물받이와 넓은 턱, 잔디 비탈 안에 턱을 세운 도랑 한 줄
  pave(17660, 18316, 2.0, 2.55, 'concrete'), pave(18386, 18430, 2.0, 2.55, 'concrete'), curb(17660, 18316, 2.79, '#bdb8a9,0.08'), curb(18386, 18430, 2.79, '#bdb8a9,0.08'), pave(17660, 18130, 5.55, 6.35, 'concrete'), curb(17660, 18130, 5.6, '#a39f90,0.08'), curb(17660, 18130, 6.35, '#a39f90,-0.05'), pave(18130, 18306, 5.7, 6.2, 'concrete'), ...lamps(17689.2, 18130, 3.7, 55), ...lamps(18196.5, 18310, 3.7, 55), ...young(17690, 18120, 21, 9, 4, 'slim'), ...young(17694, 18120, 27, 11, 4.4, 'slim'), ...young(18199.5, 18235, 7.5, 9, 3.4, 'slim'), ...young(18204, 18235, 13, 9, 3.6, 'slim'), ...trees(17641.4, 17642, -5.1, 50, 4.6, 'slim'), ...young(17693, 18180, -5.1, 24, 5, 'slim', 0.8), ...young(18221, 18262, -5.1, 24, 5, 'slim'), ...EAST18, ...trees(18195, 18195.2, -5.4, 50, 5.6, 'slim'), prop('two-legs', 18195, -5.4), ...young(18203, 18204, -5.1, 50, 4.4, 'slim'), ...young(18211, 18212, -5.1, 50, 4.4, 'slim'), prop('v-pier', 18246, 8.2, undefined, '16.4'), prop('v-pier', 18264, 8.2, undefined, '16.4'), pave(18196.2, 18196.8, 3.38, 4.02, 'concrete'), 
  // --- 물류 단지(65~69, 2025년 12월 찻길에서 본 모습) ---
  // 65: 한 차로 찻길, 양쪽 초록 철망, 왼쪽은 창고 주차장, 오른쪽은 고가 밑에 쌓은 자재
  curb(18470, 18700, 2.2), pave(18462, 18700, 2.35, 7.7, 'asphalt'), line(18474, 18700, 2.8, '#c4b48a'), line(18474, 18700, 7.1), pave(18474, 18700, -17, -2.5, 'asphalt'), pave(18470, 18700, 8.1, 32, 'asphalt'), ...every(18487, 18690, 30, (s) => prop('street-lamp', s, 2.1)), ...every(18479.6, 18560, 40, (s) => prop('cap-lamp', s, -2.75)), /* 육교 계단(참고 자료 2025-12, 자리는 참고 자료): 다리 끝에서 찻길과 자전거길을 건너 내려오다 왼쪽 기둥 위에서 꺾여 앞으로 내려간다. 다리 건너편도 같은 모양 */ prop('cross-stair', 18517, -4.4, undefined, '13.5:-4.9:0 4.6:-4.9:3.6:0 3.2:-4.9:3.6:0 -4.4:-4.9:7.1 -5.6:-3.6:7.1:0 -3.6:4.4:9.9:0 -2.8:8.4:9.9'), prop('cross-stair', 18517, 41, undefined, '10:41:0 -7:41:7.1 -8.2:39.7:7.1:0 -6.6:32.6:9.9:0 -5.4:26.4:9.9'),
  // 다리 밑은 가운데가 빈 마당이고 자재는 가장자리에 모여 있다(참고 자료 2025-12). 트럭과 공사 시설은 넣지 않는다
  prop('yard-stack', 18474.5, 9.2, 18487, 'panel,3,1.6'), prop('yard-stack', 18494, 9.4, 18498, 'beam,2,0.4'), prop('yard-stack', 18482, 25, 18499, 'beige,2,1.5'), prop('yard-stack', 18476, 20, 18482, 'panel,3,1.3'), prop('yard-stack', 18506.4, 11, 18510, 'beam,8,0.5'), prop('hatch', 18490, 8.6, 18506, '9'),
  // 하나교가 땅으로 내려오는 오르막: 색 블록 옹벽이 18.69km 까지 낮아진다. 높이는 18.55·18.60·18.64·18.68km 참고 자료에서 쟀다
  prop('ramp-fill', 18511.5, 8, 18690, '18,10,0.063,7.5,-2.4,21.4'),
  // 66: 붉은 길과 찻길 사이의 넓은 화단, 세 차로, 회색과 유리 건물
  { kind: 'path', mat: 'asphalt', w: 6, pts: [[18694, 5.4], [18712, 7.4], [18742, 10]] }, { kind: 'path', mat: 'asphalt', w: 8, pts: [[18700, 8], [18742, 13]] }, pave(18738, 18800, 6.9, 17, 'asphalt'), curb(18738, 18796, 6.7), line(18738, 18796, 7.3, '#c9981f'), dashes(18738, 18796, 10.2), dashes(18738, 18796, 13.4), line(18738, 18796, 16.6, '#c9981f'), prop('guardrail', 18738, 17.6, 18796), pave(18700, 18800, 18.2, 27, 'asphalt'),
  green(18706, 18796, 1.9, 5.8, 0.6, 'weedy'), green(18706, 18796, -3.7, -2.35, 0.7, 'dark'), pave(18704, 18800, -13.6, -3.8, 'asphalt'), ...trees(18708, 18796, 5, 9, 5, 'slim'), ...trees(18712, 18790, -3, 13, 4.4, 'nutpineA'), prop('street-lamp', 18757, 6.2),
  // 66과 67 사이의 네거리
  pave(18796, 18836, 2, 27, 'asphalt'), prop('stripes', 18799, 11.5, 18803, '#d9d6cb,16,0.5,1'), prop('signal-arm', 18806, 6, undefined, '9'),
  // 67, 68: 다섯 차로 아라육로. 산울타리가 자전거길과 찻길을 가른다
  curb(18836, 19324, 4), curb(19354, 19400, 4), pave(18836, 19400, 4.15, 22.7, 'asphalt'), line(18836, 19326, 4.7, '#c9981f'), line(19354, 19400, 4.7, '#c9981f'), ...[[18837.6, 19318], [19366, 19400]].flatMap(([a, b]) => [prop('lane-dash', a, 10.3, b, '#b5b3ab'), dashes(a, b, 17), dashes(a, b, 19.8)]), ...[13.6, 14.05].flatMap((l) => [line(18836, 19056, l, '#c9981f'), line(19094, 19320, l, '#c9981f'), line(19366, 19400, l, '#c9981f')]),
  // 네거리에서는 노란 중앙선이 짧은 흰 토막으로 바뀐다. 68번에서는 앞으로 가며 오른쪽으로 휜다
  prop('lane-dash', 19058.4, 13.8, 19092, ',1.1,2.1,0.2'), ...every(0, 32, 2.1, (d) => { const k = Math.max(0, d - 6); return prop('lane-dash', 19328 + d, 12.75 + 0.019 * k * k, 19328.5 + d, ',1.1,2.1,0.2'); }), line(18836, 19400, 22.3), curb(18836, 19400, 22.85), pave(18836, 19400, 23, 25.6, 'redway'),
  green(18836, 19059, 2.3, 3.75, 1.2, 'dark'), green(19061.5, 19322, 2.3, 3.75, 1.2, 'dark'), green(19356, 19400, 2.2, 3.7, 0.7, 'dark'), green(18840, 19400, 25.7, 26.8, 0.7, 'dark'), ...every(18850, 19320, 36, (s) => prop('street-lamp', s, 3.8)), ...every(18862, 19400, 36, (s) => prop('street-lamp', s, 23.2)), ...trees(18850, 19050, 24.8, 14, 5, 'slim'), ...trees(19068, 19390, 24.8, 14, 5, 'slim'),
  pave(18870, 19026, -17, -2.2, 'asphalt'), prop('panel-wall', 19030, -3.4, 19142, '#e6e7e3,4.7'), prop('panel-wall', 19000, 27.4, 19140, '#d5d2cc,1.6'), prop('road-guide', 19063.7, 23.4, undefined, '67'), prop('signal', 19089, 25.8, undefined, '8.5'), 
  // 68: 주유소 앞 넓은 들머리. 붉은 자전거 횡단과 흰 줄무늬
  pave(19324, 19356, -36, 4.2, 'asphalt'), prop('stripes', 19324, 2.55, 19354, '#dcdad2,2.2,0.55,1.15'), prop('fuel-stop', 19352, -37.5, undefined, '#c9b13c'), pave(19356, 19400, -36, -6, 'asphalt'), ...trees(19386, 19400, -9, 4, 5.4, 'redpine'), ...trees(19384, 19400, -15, 5, 5, 'redpine'), ...trees(19385, 19400, -22, 4.5, 5.4, 'redpine'), ...trees(19387, 19400, -30, 4, 5, 'redpine'),
  prop('signal', 19363, 28.6, undefined, '6.4,2.6'), prop('stripes', 19378, 0, 19392, '#d9d6cb,3.6,0.5,1.1'),
  // 69: 파란 줄이 있는 길, 분리대가 있는 찻길, 붉은 보도, 둥근 솔숲
  curb(19400, 19690, 2.55), line(19400, 19690, 0.55, '#4a9fd0'), line(19400, 19690, 0.68, '#4a9fd0'), line(19400, 19690, 0.81, '#4a9fd0'), line(19400, 19690, -0.2, '#c9981f'), line(19400, 19690, -0.95), line(19400, 19690, -1.06), line(19400, 19690, -1.17), pave(19400, 19690, 2.7, 14.8, 'asphalt'), line(19400, 19690, 3, '#c9981f'), dashes(19400, 19690, 5.3), line(19400, 19592, 7.5, '#c9981f'), line(19400, 19592, 8.3, '#c9981f'), prop('median', 19440, 7.9, 19592), dashes(19400, 19592, 11.4), line(19400, 19592, 14.4), curb(19400, 19592, 14.95), pave(19400, 19592, 15.1, 17.8, 'redway'), pave(19400, 19592, 17.8, 20, 'dirt'),
  // 19.6km 부터 찻길이 넓어져 오른쪽이 세 차로다. 옆 거리는 참고 자료에서 쟀다
  { kind: 'path', mat: 'asphalt', w: 4.6, pts: [[19590, 13.6], [19606, 16.8]] }, pave(19604, 19690, 14.7, 19, 'asphalt'), line(19606, 19690, 8.5, '#c9981f'), line(19606, 19690, 9.3, '#c9981f'), prop('median', 19606, 8.9, 19690), dashes(19606, 19690, 12.2), dashes(19606, 19690, 15.3), line(19606, 19690, 18.4, '#c9981f'), curb(19606, 19690, 19.1), { kind: 'path', mat: 'redway', w: 2.8, pts: [[19591, 16.5], [19606, 20.8]] }, pave(19604, 19690, 19.3, 22.4, 'redway'), pave(19604, 19658, 22.4, 24.6, 'dirt'), /* 전호교: 자전거길과 찻길 사이의 가드레일, 오른쪽 보도 양쪽의 흰 난간 */ prop('guardrail', 19662, 2.75, 19688), /* 2026-08 참고 자료의 길바닥 글씨. 옆의 다른 글씨는 화살표에 가려 읽지 못해 넣지 않았다 */ prop('road-text', 3927.8, 13.7, undefined, '승용승합|2.5|2|180'), /* 정서진로 옆 붉은 칠 */ prop('lane-dash', 18323, -0.35, 18368, '#6c4644,1.06,1,0.5,0.036'), prop('lane-dash', 18323, 0.48, 18368, '#6c4644,1.06,1,0.74,0.036'), prop('picket-rail', 19660, 19.4, 19688, 'steel'), prop('picket-rail', 19660, 22.6, 19688, 'steel'),
  ...every(19407, 19680, 26, (s) => prop('street-lamp', s, 2.35)), ...every(19425, 19590, 26, (s) => prop('street-lamp', s, 15.2)), ...every(19620, 19650, 26, (s) => prop('street-lamp', s, 19.35, undefined, '-9')), /* 넓은 주차장과 그 앞의 짙은 세로살 울타리(2025-12 참고 자료) */ prop('picket-rail', 19540, -4.5, 19637), pave(19545, 19637, -30, -8, 'asphalt'), pave(19566, 19637, -52, -30, 'asphalt'), ...[-13, -18, -36, -41].flatMap((l) => every(19570, 19634, 2.5, (s) => ({ kind: 'path', mat: 'concrete', w: 0.12, pts: [[s, l], [s, l + 4.8]] }) as W)), prop('lamp-sign', 19641, 2.35), prop('road-text', 19627.2, 10.7, undefined, '김포|2.3|2.4'), prop('road-text', 19627.2, 13.7, undefined, '대로|2.3|2.4'), prop('road-text', 19630.3, 10.7, undefined, '공항|2.3|2.6'), prop('road-text', 19630.3, 13.7, undefined, '올림픽|2.6|2.6'), green(19400, 19690, -4.2, -3.1, 0.8, 'dark'), green(19642, 19668, -9, -5, 1, 'dark'), /* 소나무는 주차장 뒤 다리 앞에만 있다. 키는 어림 */ ...([[19647.5, -9.5], [19652.5, -8.4], [19657.5, -9.2], [19662.5, -8.6], [19667, -9.6], [19650, -13], [19655, -13.6], [19660, -13], [19665, -14], [19647.5, -17.5], [19653, -18.4], [19658, -17.8], [19663, -18.6], [19668, -18], [19650, -23], [19656, -23.6], [19662, -23], [19667, -24.5], [19652, -29], [19659, -29.6], [19665, -30], [19649, -35], [19656, -36], [19663, -36.5], [19660, -42], [19667, -42]] as [number, number][]).flatMap(([s, l], i) => trees(s, s + 0.3, l, 50, (7.2 + ((i * 5) % 6) * 0.24) * (i % 4 === 1 ? 0.82 : 1), i % 4 === 1 ? 'nutpineA' : 'redpine')), ...trees(19632.6, 19633, 25.6, 50, 8, 'redpine'), ...trees(19610, 19655, 26, 7, 6.4, 'redpine'), ...trees(19613, 19655, 25, 6.5, 5.2, 'slim'),
  prop('road-guide', 19627.4, 20.2, undefined, '69'), prop('signal', 19687, 19.3, undefined, '4.6'), prop('signal', 19687, 3.9, undefined, '0,4.8'), prop('warn-sign', 19700, 3.8),
  mown(18470, 19700, -40, 40),
  prop('road-lamp', 20212.3, -4.4, undefined, '-1'), green(20190, 20310, -13, -4.6, 0.5, 'dry'), green(20190, 20310, 4.6, 16, 0.5, 'dry'),
  // --- 전호교 지나 둑길(70, 71): 칡 둔덕, 들풀, 낮은 소나무 ---
  green(20120, 20360, 4.6, 14, 0.5, 'tall'), green(19700, 20360, -7, -5, 0.4, 'tall'), mown(20120, 20370, 2, 40), ...every(20130, 20350, 19, (s, i) => trees(s, s + 1, 8 + (i % 3) * 4, 50, 2.6, 'nutpineA')[0]), ...every(20010, 20360, 50, (s) => prop('street-lamp', s, -4.4, undefined, '8')),
  // --- 아라한강갑문 쉼터(72): 굽은 길, 물결 천막, 자판기, 안내판, 관제탑, 갑문 ---
  prop('yellow-line', 20372, -2.95, END - 8, '#d6d4cb'), prop('yellow-line', 20372, 2.95, END - 8, '#d6d4cb'), curb(20372, END - 8, -3.35), curb(20372, END - 8, 3.35), pave(END - 44, END - 1, 3.5, 5, 'rest'), mown(20370, END + 60, -100, 34),
  way('asphalt', 7, bend), prop('edge-line', END, 0, undefined, list(aside(near, 2.95))), prop('edge-line', END, 0, undefined, list(aside(near, -2.95))), prop('edge-line', END, 1, undefined, list(aside(near, -3.35))), prop('edge-line', END, 1, undefined, list(aside(near, 3.35).filter(([a]) => a < 0.6))),
  way('rest', 7.4, [[-46, 7], [-24, 7], [0.8, 7]]), way('rest', 3.2, aside(near, 6.3).filter(([a, l]) => a > -0.6 && l > -16)), way('rest', 3, curve([[10, 7], [15, 2.6], [19.5, -5], [21.6, -15]], 4)), way('rest', 7.4, curve([[20, -14.4], [22.4, -32], [25, -54]], 4)),
  // 길과 쉼터 사이의 풀띠: 붉은빛이 도는 관목과 웃자란 풀이 흰 줄 바로 옆까지 온다. 자판기 앞에서 끊긴다
  ...aside(near, 4.3).filter(([a, l]) => a > 1 && l > -12).flatMap(([a, l], i) => i % 5 === 3 ? [green(END + a - 0.8, END + a + 0.8, l - 0.7, l + 0.6, 0.7, 'tall')] : [green(END + a - 0.75, END + a + 0.75, l - 0.5, l + 0.55, 0.62, 'trim')]), ...aside(near, 3.35).filter(([a, l]) => a > 0.6 && l > -12).map(([a, l]) => green(END + a - 0.6, END + a + 0.6, l - 0.35, l + 0.35, 0.22, 'turf')),
  // 왼쪽 들꽃 밭은 연석까지 풀이 찬다
  ...aside(near, -4.5).filter(([a, l]) => a > -8 && l > -40).map(([a, l]) => green(END + a - 1.4, END + a + 0.9, l - 1.6, l + 0.7, 0.5, 'bank')), green(END - 95, END - 2, -26, -3.8, 1.1, 'daisy'), green(END - 95, END - 2, -26, -5, 1.2, 'hedge'), green(END - 2, END + 2.2, -40, -5.5, 1, 'daisy'), green(END + 2.2, END + 4.6, -40, -8.2, 0.9, 'daisy'), green(END + 4.6, END + 6.6, -44, -10.8, 0.8, 'daisy'), green(END + 6.6, END + 8.2, -44, -15.4, 0.8, 'daisy'), green(END - 50, END + 2, -72, -26, 1, 'daisy'), green(END - 60, END + 6, 11.4, 22, 0.9, 'hedge'), green(END + 24, END + 36, -26, 8, 0.9, 'tall'),
  ...([[13.6, 4], [20.4, -1.4], [25.4, -47], [27, -62]] as Pt[]).map(([a, l], i) => prop('wave-parasol', END + a, l, undefined, `${0.4 + i * 0.5}`)), prop('vend-arch', END + 24, -28, undefined, '1.6'), prop('rest-board', END + 6.4, 7.6, undefined, '경인아라뱃길'), prop('info-stand', END + 1, 9.4), prop('info-stand', END + 8.6, 6.4), prop('racks', END - 22, 9.4, END - 14), prop('racks', END - 34, 9.4, END - 27),
  prop('plank-fence', END, 0, undefined, list(curve([[-80, 10.8], [-30, 10.8], [-1, 10.8], [7.4, 9.2], [17.4, 6.6], [23.6, 0], [26, -8], [26.6, -17], [28.4, -34], [30, -56]], 3))), prop('mesh-line', END, 0, undefined, '30,-56 31,-76 28,-94'),
  prop('solar-lamp', END + 8, -20), prop('solar-lamp', END + 6, -40), prop('solar-lamp', END - 38, -4.4), prop('solar-lamp', END - 78, -4.4), ...trees(END + 14, END + 15, -6.7, 50, 6.2, 'slim', true, 1.1, false), ...trees(END + 27, END + 27.2, 4.1, 50, 3.4, 'slim', false, 1, true), ...trees(END + 2.2, END + 2.4, 12.4, 50, 4.2, 'slim', false, 1.1, true), ...trees(END + 1.8, END + 2, 13, 50, 3.9, 'slim', false, 1.2, true), ...trees(END - 0.8, END - 0.6, 12.4, 50, 4.2, 'slim', false, 1.1, true), ...trees(END - 0.4, END - 0.2, 13, 50, 3.9, 'slim', false, 1.2, true), ...trees(END - 6, END - 5.8, 13, 50, 4.8, 'slim', false, 0.85, true), ...trees(END - 4.4, END - 4.2, 13, 50, 4.4, 'spire'), green(END + 5.4, END + 8.6, 6.3, 8.2, 1.6, 'thicket'), green(END + 9, END + 16, 9.6, 12, 1.5, 'thicket'),
  prop('gate-tower', END + 27.5, -144.5, undefined, '0.17,4'),
  // 전호대교의 판 주탑 둘(자리는 OSM 상판 위, 높이는 72번 왼쪽 참고 자료에서 읽은 값)과 멀리 보이는 행주대교
  prop('cable-tower', END - 240, -57, undefined, '16.5,40.6,-122,10'), prop('cable-tower', END - 221, -192, undefined, '21,46,-126,-262'), prop('cable-bridge', END, 0, undefined, '-80,755 1317,341 818,489 706,522'), prop('lock', END - 199, -106, END + 22, '18'),
];
export const eastWayside = wayside.flatMap(settle);
