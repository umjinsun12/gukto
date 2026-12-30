import { CHEONGPYEONG_LINES, CHEONGPYEONG_LOTS, CHEONGPYEONG_WALLS } from './bukhangang-cheongpyeong.lots';
import { GAPYEONG_LINES, GAPYEONG_LOTS, GAPYEONG_TREES, GAPYEONG_WALLS } from './bukhangang-gapyeong.lots';
import { OVERRAIL_LINES } from './bukhangang-overrail.lines';
import { TERRACE_CLEAR } from './bukhangang.terraces';
import type { WaysideDef } from './types';
import { BUKHANGANG_Y00_LOTS } from './bukhangang-y00.lots';
import { BUKHANGANG_Y05_LOTS } from './bukhangang-y05.lots';
import { BUKHANGANG_Y15_LOTS } from './bukhangang-y15.lots';
import { BUKHANGANG_Y20_LOTS } from './bukhangang-y20.lots';
import { BUKHANGANG_Y25_LOTS } from './bukhangang-y25.lots';
import { BELT_ROCKS, BELTS } from './bukhangang.belts';
import { CERT_CLEAR, CERT_HEDGES, CERT_LINES, CERT_LOTS, CERT_TREES } from './bukhangang-certs.lots';
import { FARM_TRACKS } from './bukhangang.tracks';
import { TOP_HEDGES, TOP_LOTS, TOP_TRACKS, TOP_TREES } from './bukhangang-top.lots';
import { SOUTH_ROCKS, SOUTH_WALLS, Y68_LOTS, Y68_TRACKS } from './bukhangang-y68.lots';
import { STRAND_BUSHES, STRAND_TREES } from './bukhangang.strand';
import { POND_CLEAR, POND_HEDGES, POND_LINES, POND_LOTS, POND_TREES, POND_WALLS } from './bukhangang.ponds';
import { CROSS_LINES, CROSS_LOTS } from './bukhangang.cross';
import { inFields } from '../core/bukhangang-fields';
import { BUKHANGANG_Y10_LOTS } from './bukhangang-y10.lots';
import type { CropLook } from '../world/crops';
import { BUKHANGANG_Y28_FIELDS } from './bukhangang-y28.fields';
import { BUKHANGANG_Y28_LOTS } from './bukhangang-y28.lots';
import { BUKHANGANG_Y35_LOTS } from './bukhangang-y35.lots';
import { BUKHANGANG_Y40_LINES, BUKHANGANG_Y40_LOTS } from './bukhangang-y40.lots';
import { BUKHANGANG_Y45_LOTS } from './bukhangang-y45.lots';
import { BUKHANGANG_Y48_LOTS, BUKHANGANG_Y48_TREES } from './bukhangang-y48.lots';
import { BUKHANGANG_Y55_LOTS, BUKHANGANG_Y55_TREES } from './bukhangang-y55.lots';
import { BUKHANGANG_Y60_LOTS, BUKHANGANG_Y60_TREES } from './bukhangang-y60.lots';
import { BUKHANGANG_Y65_LOTS, BUKHANGANG_Y65_TREES } from './bukhangang-y65.lots';
import { JOJONG_PADS } from './bukhangang.jojong';
import { FORE_HEDGES, FORE_LINES, FORE_LOTS, FORE_ROCKS, FORE_TREES } from './bukhangang.fore';
import { WALKS, WET_CLEAR, WET_HEDGES, WET_LINES, WET_LOTS, WET_TREES } from './bukhangang.wet';
import { GROVES } from './bukhangang-groves';
import { LAKE_GROVES } from './bukhangang-lake-groves';
import { END_BELTS, END_CLEAR, END_HEDGES, END_LOTS, END_TREES } from './bukhangang.end';
import { LINK_FIELDS, LINK_LINES, LINK_LOTS, LINK_TREES } from './bukhangang-links.lots';
export type YardMat = 'tar' | 'cream' | 'shell' | 'bare' | 'earth' | 'soil' | /** 43.0km: 거친 짙은 갈색 맨흙 */ 'clod' | 'loam' | /** 푸른 회색 자갈 */ 'slate' | /** 붉은 흙 */ 'rust' | 'redpave' | 'umber' | 'brick' | 'granite' | 'block' | 'paver' | 'gravel' | 'shingle' | 'grass' | 'mint' | 'plank' | 'coral' | /** 참고 자료의 누런 잡석 주차장 */ 'sand' | /** 모래빛 콘크리트 */ 'ecru';
export type YardTree = Extract<WaysideDef, { kind: 'trees' }>['species']; type Leaf = Extract<WaysideDef, { kind: 'green' }>['leaf'];
/** 산책로의 가운데 줄을 폭을 준 네모들로 */
const strips = (more: number, list = WALKS) => list.flatMap(([mat, w0, ...p]): [YardMat, number, ...number[]][] => {
  const w = w0 + more;
  const n = p.length / 2, side = Array.from({ length: n }, (_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), u = p[b * 2] - p[a * 2], v = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(u, v) || 1; return [(-v / l) * (w / 2), (u / l) * (w / 2)]; });
  return Array.from({ length: n - 1 }, (_, i) => { const [x, z, X, Z] = p.slice(i * 2, i * 2 + 4), [a, b] = side[i], [c, d] = side[i + 1]; return [mat, 0.11, x + a, z + b, x - a, z - b, X - c, Z - d, X + c, Z + d]; });
});
const WALK_LOTS = strips(0), TRACK_LOTS = strips(0, [...FARM_TRACKS, ...TOP_TRACKS, ...Y68_TRACKS]);
/** 북한강 길가의 마당. 세계 좌표 [x, z, x, z …](m, 원점에서 동쪽과 남쪽) */
/** 이랑진 밭(core/bukhangang-fields.ts)과 겹치는 흙 마당과 나무는 뺀다 */
const SOILS = new Set<YardMat>(['loam', 'soil', 'earth']), pairs = (p: number[]) => p.flatMap((x, i): [number, number][] => (i % 2 ? [] : [[x, p[i + 1]]])), tilled = (p: number[]) => { const q = pairs(p), x = q.reduce((a, b) => a + b[0], 0) / q.length, z = q.reduce((a, b) => a + b[1], 0) / q.length; return inFields(x, z) || q.filter(([a, b]) => inFields(a + (x - a) * 0.15, b + (z - b) * 0.15)).length * 2 >= q.length; };
const bareOf = (l: [YardMat, number, ...number[]][]) => l.filter(([k, , ...p]) => !SOILS.has(k) || !tilled(p)), clearOf = (l: [YardTree, number, ...number[]][]) => l.map(([k, h, ...p]): [YardTree, number, ...number[]] => [k, h, ...pairs(p).filter(([x, z]) => !inFields(x, z)).flat()]);
export const YARDS: { lots: [YardMat, number, ...number[]][]; lines: [string, number, number, ...number[]][]; walls: [string, number, number, ...number[]][]; trees: [YardTree, number, ...number[]][]; belts: [YardTree, number, ...number[]][]; hedges: [Leaf, number, number, ...number[]][]; clear: number[][]; /** 화단을 두른 큰 돌: [색, 돌 하나의 반폭, x, z …] */ rocks: [string, number, ...number[]][]; /** 밭과 논의 둘레 */ crops?: [CropLook, ...number[]][] } = { rocks: [...FORE_ROCKS, ...SOUTH_ROCKS, ...BELT_ROCKS], lots: [...bareOf([...JOJONG_PADS, ...BUKHANGANG_Y00_LOTS, ...BUKHANGANG_Y05_LOTS, ...TOP_LOTS, ...BUKHANGANG_Y10_LOTS, ...BUKHANGANG_Y15_LOTS, ...BUKHANGANG_Y20_LOTS, ...BUKHANGANG_Y25_LOTS, ...BUKHANGANG_Y28_LOTS, ...BUKHANGANG_Y35_LOTS, ...BUKHANGANG_Y40_LOTS, ...BUKHANGANG_Y45_LOTS, ...BUKHANGANG_Y48_LOTS, ...BUKHANGANG_Y55_LOTS, ...BUKHANGANG_Y60_LOTS, ...BUKHANGANG_Y65_LOTS, ...WALK_LOTS, ...WET_LOTS, ...FORE_LOTS, ...END_LOTS,
  // 49.83km 오른쪽(173번): 2015년의 건물은 없어지고 어린나무 밭과 골목이 있다(2025년 4월 참고 자료)
  ['grass', 0.02, 25735.5, -32309.4, 25763.1, -32308.3, 25764.4, -32297, 25768.5, -32282.7, 25723.1, -32284.3], ['tar', 0.12, 25715.9, -32314.1, 25735.7, -32311.7, 25730.8, -32303.2, 25721.2, -32288.1, 25716.5, -32273.4, 25712, -32274.2, 25717.1, -32288.8, 25721.4, -32298.2], ...CROSS_LOTS, ...GAPYEONG_LOTS, ...CHEONGPYEONG_LOTS, ...CERT_LOTS, ...POND_LOTS, ...LINK_LOTS, ...Y68_LOTS]), ...TRACK_LOTS], lines: [...CROSS_LINES, ...OVERRAIL_LINES, ...GAPYEONG_LINES, ...CHEONGPYEONG_LINES, ...CERT_LINES, ...BUKHANGANG_Y40_LINES, ...LINK_LINES, ...POND_LINES, ...WET_LINES, ...FORE_LINES], walls: [...POND_WALLS, ...GAPYEONG_WALLS, ...CHEONGPYEONG_WALLS, ...SOUTH_WALLS], trees: clearOf([...TOP_TREES, ...CERT_TREES, ...LINK_TREES, ...GROVES, ...LAKE_GROVES, /* 44.36km 건물 양옆의 소나무 */ ['redpine', 0.5, 20115.6, -33838, 20093, -33825], /* 45.76km 건물 오른쪽 */ ['redpine', 0.75, 21371.5, -33906], ['redpine', 0.55, 21376, -33899.5], ...WET_TREES, ...FORE_TREES, ...END_TREES, ...BUKHANGANG_Y48_TREES, ...BUKHANGANG_Y55_TREES, ...BUKHANGANG_Y60_TREES, ...BUKHANGANG_Y65_TREES, ...GAPYEONG_TREES, ['sapling-cherry', 3.2, 25739.8, -32304.6, 25745.4, -32303.9, 25751.2, -32303.1, 25757.4, -32302.2, 25737.4, -32298.6, 25743.2, -32297.4, 25749.1, -32296.8, 25755.3, -32295.4, 25736.1, -32292.7, 25742.4, -32291.8, 25748.8, -32290.6, 25755, -32289.7, 25761.2, -32288.9]]), belts: [...BELTS, ...END_BELTS, ...POND_TREES, ...STRAND_BUSHES, ...STRAND_TREES], hedges: [...END_HEDGES, ...TOP_HEDGES, ...CERT_HEDGES, /* 45.8km 개울 바닥의 마른 갈대와 풀 */ ['dry', 7, 1.1, 21463.5, -33890, 21463, -33877], ['dry', 8, 1.2, 21466, -33873, 21462, -33860, 21462, -33846], ['dry', 6, 1.1, 21471, -33853, 21471, -33841], ['dry', 4, 1.1, 21503, -33905, 21506, -33892, 21506.5, -33875, 21505, -33862], ['dry', 6, 1, 21512, -33903, 21512, -33893], ['weedy', 7, 0.6, 21455, -33902, 21453, -33850], ['weedy', 6, 0.6, 21475, -33908, 21476, -33876], ['weedy', 8, 0.6, 21502, -33856, 21499, -33832], ['weedy', 7, 0.6, 21519, -33904, 21520, -33880], ...WET_HEDGES, ...FORE_HEDGES, ...POND_HEDGES], /* 산책로 옆 풀잎이 포장으로 눕지 않게 양옆 0.45m 를 더 비운다 */ clear: [...END_CLEAR, /* 의암댐 마당 */ [32161.5, -33063, 32176, -33063, 32176, -33087, 32161.5, -33087], ...CERT_CLEAR, ...TERRACE_CLEAR, ...WET_CLEAR, ...strips(0.9).map(([, , ...p]) => p), ...strips(0.5, [...FARM_TRACKS, ...TOP_TRACKS]).map(([, , ...p]) => p), ...POND_CLEAR, /* 26.37km 콘크리트 길의 어귀 */ [10510, -21882.5, 10516.4, -21896.6, 10511.2, -21899, 10505.6, -21886.6], /* 26.11km 보행 다리 바닥 */ [10451.9, -21638.3, 10452.9, -21643.2, 10543.2, -21625.3, 10542.2, -21620.3], /* 51.17km 산책로 둥근 자리로 드는 두 어귀 */ [26435.4, -32244.2, 26440.2, -32243.8, 26440, -32250.5, 26434.4, -32250.4], [26454.6, -32242.8, 26460.4, -32242.6, 26459.6, -32249.6, 26453.6, -32249], /* 29.35km 깎은 흙비탈로 드나드는 어귀 */ [11552.5, -24661, 11538, -24632, 11545, -24626, 11562, -24652], /* 41.55~41.59km 경강교 어귀 오른쪽의 풀밭 빈터 */ [18670.2, -31823, 18656.5, -31814.8, 18645.2, -31803.5, 18634, -31787.2, 18639.5, -31771, 18653.5, -31764, 18664.5, -31778, 18672.8, -31792.2, 18680.2, -31801, 18674, -31816]], crops: [...BUKHANGANG_Y28_FIELDS, ...LINK_FIELDS] };
