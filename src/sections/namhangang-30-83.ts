import type { WorkDef } from '../world/namhangang-works';
import type { SectionDef, WaysideDef } from './types';

/** 30~83km 를 약 1km 마다 최근 참고 자료(2026-08·09, 없으면 2025·2022·2021)에 견주어 고친 것(2026-12-27). 거리는 모두 지금 거리다.
 *  폭과 높이, 고치는 자리의 처음과 끝은 사진과 사진 사이를 나눈 어림이다 */
type Tree = Extract<WaysideDef, { kind: 'trees' }>;
const green = (from: number, to: number, lat: [number, number], h: number, leaf: Extract<WaysideDef, { kind: 'green' }>['leaf']): WaysideDef => ({ kind: 'green', from, to, lat, h, leaf, over: false });
const tree = (s: number, lat: number, size: number, species: Tree['species']): WaysideDef => ({ kind: 'trees', from: s, to: s + 0.4, lat, gap: 1, size, species, beside: true, stake: false });
const every = (a: number, b: number, d: number) => Array.from({ length: Math.floor((b - a) / d) + 1 }, (_, i) => a + i * d);
const ivy = (from: number, to: number, lat: number, h: number): WorkDef[] => [{ type: 'block-wall', from, to, lat, h, clean: true }, { type: 'drape', from, to, lat: lat - Math.sign(lat) * 0.05, h, drop: h * 0.8, leaf: 0.26, full: true }];

const wayside: WaysideDef[] = [
  // 33.05km 갈림길 왼쪽 잔디 가의 나무(2026-09)
  ...([[33046, -9.6, 7.2], [33056, -11.5, 8], [33067, -9, 6.4], [33079, -9.4, 6.8]] as const).map(([s, l, h]) => tree(s, l, h, 'broad-tree')),
  // 38.0km 왼쪽: 덩굴이 나무를 덮어 벽처럼 섰다(2026-08)
  green(37962, 38026, [-14, -8.4], 4, 'bluff'),
  // 39.0km 강가 들: 칡이 고르게 덮었다. 39.6km 왼쪽: 옹벽 위의 짙은 나무(2026-08)
  green(38840, 39190, [10.1, 42], 0.5, 'kudzu-even'), green(39545, 39630, [7.2, 10.6], 0.6, 'creeper'), green(39482, 39656, [-10.5, -6.3], 3, 'bluff'), ...every(39486, 39650, 11).map((s, i) => tree(s, -10.5 - (i % 3), 8.5 + (i % 4) * 0.7, 'broad-tree')),
  // 39.95km: 철망이 끝난 뒤의 주차장 앞 나무. 40.06km: 오른쪽 벚나무(2026-08)
  ...[39932, 39946, 39961, 39975].map((s, i) => tree(s, -6.8 - (i % 2) * 0.6, 5.6 + (i % 3) * 0.5, 'cherry-row')), ...[40064, 40071, 40078].map((s, i) => tree(s, 6.4 + (i % 2) * 0.4, 7.2 + (i % 3) * 0.4, 'cherry-row')),
  // 39.97~40.0km 왼쪽: 나무 아래의 흙 주차장(2026-08, 자리는 참고 자료)
  { kind: 'patch', mat: 'barren', from: 39930, to: 40015, xz: [[19663.8, 11622, 19704, 11627, 19712, 11632, 19690, 11656, 19658.8, 11656]], up: 0.03 }, { kind: 'mown', from: 39925, to: 39998, lat: [-12, -3] },
  // 48.93~48.99km 네거리: 자전거길 자리도 둘레와 같은 콘크리트 한 바닥이다(2026-09)
  { kind: 'path', mat: 'namCream', w: 4, up: 0.17, pts: [[48926, -0.1], [48945, -0.1], [48965, -0.1], [48985, -0.1], [48994, -0.1]] },
  // 50.0km 오른쪽: 자전거길 옆에 바싹 선 덤불(2026-09)
  green(49962, 50112, [4.8, 9.5], 2.5, 'thicket'),
  // 51~53.2km: 찻길과 자전거길 사이의 짙은 풀띠(2026-09)
  ...every(50960, 53060, 100).map((s) => green(s, Math.min(s + 100, 53178), [-3, -2.15], 0.22, 'turf')),
  // 56.0km: 콘크리트 농로 왼쪽의 아까시 덤불과 농로 사이의 낮은 떨기(2026-09)
  green(55870, 55985, [-17, -11.4], 1.5, 'thicket'), green(55985, 56052, [-16, -11.2], 4.6, 'bluff'), green(56052, 56108, [-18, -13], 4.6, 'bluff'), green(55880, 56100, [-6, -3.6], 0.8, 'thicket'),
  // 59.6~60.0km 오른쪽: 풀이 우거진 비탈(2015-08)
  green(59500, 60030, [3.4, 13], 1.3, 'bank'),
  // 39.55~39.63km 오른쪽: 난간 너머로 따로 난 붉은 자전거길(2026-08, 자리는 참고 자료)
  { kind: 'path', mat: 'redway', w: 1.9, pts: [[39545, 5.2], [39560, 5.6], [39580, 5.7], [39600, 5.4], [39616, 4.4], [39629, 3.2]] },
  // 63.0km 자전거길과 큰길 사이의 흙 띠. 소나무가 선다(2026-09)
  { kind: 'path', mat: 'barren', w: 1.5, up: 0.2, pts: [[62984, 1.9], [63030, 1.9], [63075, 1.9], [63122, 1.9]] },
  // 77.0km 세거리: 북쪽으로 이어지는 찻길과 넓어지는 모서리, 모퉁이의 붉은 자전거길 밑 포장, 화단, 왼쪽 논(2026-09, 자리는 참고 자료)
  { kind: 'path', mat: 'asphalt', w: 8, pts: [[76986, -5.5], [76996, -11], [77000, -23], [77000, -41], [77004, -57.6]] }, { kind: 'path', mat: 'asphalt', w: 9, pts: [[77002, -19], [77005, -8]] }, { kind: 'path', mat: 'asphalt', w: 9, pts: [[77000, -15], [77003, -6]] },
  { kind: 'pave', from: 76962, to: 76986, lat: [1.4, 3], mat: 'asphalt' }, green(76968, 76984, [3.6, 6], 0.7, 'thicket'),
  { kind: 'crop', from: 76955, to: 76985, lat: [-36, -10], look: 'rice', quad: [[35806, 32268], [35780, 32271], [35806, 32243], [35796, 32242]] },
  // 77.3km 양쪽의 푸른 밭(2026-09)
  { kind: 'prop', type: 'signal-arm', s: 76991, lat: -14, text: '-6,#2a2c2d,45' },
  { kind: 'crop', from: 77295, to: 77360, lat: [-26, -8.2], look: 'soy' }, { kind: 'crop', from: 77290, to: 77374, lat: [8.2, 36], look: 'soy' },
  // 79.0km 왼쪽은 옆길로 트이고, 오른쪽은 흙과 낙엽이 드러난 비탈이다(2026-09)
  green(77640, 78925, [-12, -7.4], 2.2, 'thicket'), green(79012, 79185, [-12, -7.4], 2.2, 'thicket'), green(78870, 78925, [5.2, 12], 3.2, 'bluff'), green(79130, 79860, [5.2, 12], 3.2, 'bluff'),
  { kind: 'cliff', from: 78925, to: 79130, lat: 5, h: [1.6, 3.4, 4.2, 4.4, 4, 3.2, 1.6], look: 'soil', lean: 0.9, green: 0.22, tone: [0.62, 0.62, 0.64] },
  // 81.0km 왼쪽의 큰 나무 숲(2015-08, 참고 자료의 수관 자리)
  ...([[81016, -8.5], [81024, -11.5], [81031, -8], [81039, -13], [81047, -10.5]] as const).map(([s, l], i) => tree(s, l, 10 + (i % 3) * 0.5, i % 2 ? 'river-wide' : 'broad-tree')), green(81012, 81052, [-14, -4.5], 1.4, 'thicket'),
];
const works: WorkDef[] = [
  // 35.0km 왼쪽의 덩굴 덮인 담(2015-07)
  { type: 'low-wall', from: 34972, to: 35014, lat: -5.4, h: 1.9, color: '#4a4a3c' }, { type: 'drape', from: 34972, to: 35014, lat: -5.35, h: 1.95, drop: 1.95, leaf: 0.28, full: true },
  // 37.9km 오른쪽의 덩굴 덮인 옹벽, 왼쪽의 낮은 돌담(2026-08)
  ...ivy(37868, 37938, 4.9, 3.2), { type: 'east', look: 'stone-wall', from: 37868, to: 38185, lat: -7.5, h: 0.55 },
  // 39.5~39.65km 왼쪽: 낮은 콘크리트 옹벽(2026-08)
  { type: 'low-wall', from: 39480, to: 39652, lat: -5.75, h: 1, color: '#7c786f' },
  // 63.0km 큰길 가운데: 노란 바탕 위의 검은 기둥 난간(2026-09, 자리는 참고 자료)
  { type: 'stripe', from: 62975, to: 63086, lat: 11.2, w: 0.95, color: '#b8995a' }, { type: 'east', look: 'blackpost', from: 62975, to: 63085, lat: 11.2 },
  // 77.0km 세거리: 모퉁이의 붉은 자전거길과 경계석, 노란 빗금, 건널목, 이름돌, 신호등, 카메라 기둥(2026-09)
  { type: 'stripe', from: 76964, to: 77000, lat: 2.15, w: 1.25, color: '#8f4b43', round: true }, ...[1.45, 2.85].map((lat): WorkDef => ({ type: 'stripe', from: 76964, to: 77000, lat, w: 0.12, color: '#cfcdc4', round: true })), { type: 'low-wall', from: 76964, to: 76999, lat: 3.1, h: 0.16, color: '#a7a294' },
  { type: 'stripe', from: 76971, to: 76985, lat: -2.8, w: 2.1, color: '#5e5d5a', hatch: { color: '#d0a02e', w: 0.28, gap: 1.6, skew: 1.4 } },
  { type: 'east', look: 'marks', from: 76990, to: 77008, lat: 0, mid: [35813.5, 32251], lines: [...every(0, 7, 1).map((i): [string, number, number, [number, number][]] => ['#cfcdc4', 0.5, 0, [[-4.4 + i * 1.1, 2], [-4.4 + i * 1.1, -2]]]), ['#c9a13a', 0.14, 0, [[0.2, -5], [1, -18], [2.4, -38], [5, -52]]]] },
  { type: 'east', look: 'wall', from: 76983, to: 76986.4, lat: 6.9, h: 0.4, w: 1.6, color: '#b3aea2' }, { type: 'east', look: 'stele', from: 76984, to: 76984, lat: 6.6 }, { type: 'east', look: 'stele', from: 76985.6, to: 76985.6, lat: 7.1 },
  { type: 'low-wall', from: 62984, to: 63122, lat: 2.95, h: 0.2, color: '#a7a294' },
  { type: 'lamp', from: 76984.5, to: 76984.5, lat: 3.9, h: 5.6, arm: 2.2 },
  // 59.0km 오른쪽 산기슭: 위가 꺾인 철조망과 낮은 턱(2015-08)
  { type: 'rockfall', from: 58952, to: 59102, lat: 3.3, h: 2.1, bare: true }, { type: 'low-wall', from: 58952, to: 59500, lat: 2.55, h: 0.16, color: '#a7a294' },
];

/** 2015년에 어린나무였던 길가 벚나무와 느티나무가 2026-09 에는 다 자라 잎이 짙다: 44.7~50.9km. 53.4~55.8km 는 2021-04 에 꽃 핀 벚나무다 */
const grown = (w: Tree): Tree => (w.species === 'young-zelkova' && Math.abs(w.lat) < 30 && ((w.from > 44700 && w.from < 50940) || (w.from > 53400 && w.from < 55840)) ? { ...w, species: 'cherry-row', size: +Math.min(9, w.from < 46600 ? Math.max(3.6, w.size * 1.35) : Math.max(2.8, w.size * 1.08)).toFixed(2) } : w);
/** 돌 깐 바닥으로 그려진 찻길. 2026년에는 모두 민무늬 콘크리트나 아스팔트다 */
const plain = <T extends { mat: string }>(w: T, from: number): T => {
  if (w.mat === 'cream' && ((from > 45200 && from < 53300) || (from > 32900 && from < 33000) || (from > 36740 && from < 37035))) return { ...w, mat: from > 40000 ? 'namCream' : 'asphalt' };
  // 48km 오른쪽의 푸른 밭(2026-09)
  if ((w.mat === 'rows' || w.mat === 'till') && from > 47850 && from < 48600) return { ...w, mat: 'crop' };
  return w;
};
/** 새로 적은 것이 대신하는 옛 덤불 띠와 흙밭의 [시작, 끝] */
const gone = new Set(['77640-79185', '78870-79860', '77295-77360', '77290-77345', '77350-77375']);

/** 39.0km 강가: 옛 자료에는 숲이지만 2026-08 참고 자료에는 칡과 풀만 있는 모래톱이다 */
const delta: [number, number][] = [[19086, 11212], [19130, 11222], [19175, 11238], [19222, 11243], [19222, 11264], [19246, 11272], [19252, 11312], [19205, 11375], [19150, 11375], [19080, 11325]];

export const look83 = (d: SectionDef): SectionDef => ({
  ...d, clear: [...(d.clear ?? []), delta], noGuard: [...(d.noGuard ?? []), [62960, 63130]],
  paths: d.paths?.flatMap((q) => q.from === 35589 && q.to === 36905 ? [{ ...q, to: 36858 }, { ...q, from: 36858, tone: 'grey' as const, lane: -6, laneR: 6, cut: '강가 자전거길이 끝나고 앙덕길 아스팔트로 들어서는 자리' }] : [q]).map((q) => {
    // 36.86~36.96km: 앙덕길은 줄 없는 낡은 아스팔트 한 길이다(2026-08)
    if (q.from === 36905 && q.to === 36955) return { ...q, lane: -6, laneR: 6 };
    // 53.9~54.05km: 바랜 붉은 길(2021-04). 참고 자료에서는 잿빛에 가까워 옅은 붉은 갈색으로 둔다
    if (q.from > 53880 && q.from < 53900) return { ...q, tone: 'rust', lane: -6, laneR: 1.9 };
    // 61.0~62.8km: 2015년에는 아스팔트였지만 참고 자료에서는 앞뒤와 같은 밝은 콘크리트다
    if (q.tone === 'ashSky' && q.from > 60900 && q.from < 61000) return { ...q, tone: 'sky' };
    // 81.5~82.4km: 길가 흰 줄이 없다(2022-11, 2025-04)
    return q.from === 81470 ? { ...q, lane: -6, laneR: 6 } : q;
  }),
  wayside: [
    ...(d.wayside ?? []).filter((w) => !((w.kind === 'green' || (w.kind === 'pave' && w.mat === 'till')) && gone.has(`${w.from}-${w.to}`)) && !((w.kind === 'pave' || w.kind === 'patch') && w.mat === 'barren' && w.from > 45880 && w.from < 45900)).map((w) => {
      if (w.kind === 'trees') return w.from >= 62985 && w.from < 63115 && w.lat === 3.3 ? { ...w, species: 'spread-pine' as const, lat: 2.35, size: 1.7 } : grown(w);
      if (w.kind === 'green' && w.from === 38790 && w.to === 39640 && w.leaf === 'creeper') return { ...w, to: 39545 };
      return w.kind === 'patch' ? plain(w, w.from) : w.kind === 'path' ? plain(w, w.pts[0][0]) : w;
    }), ...wayside,
  ],
  works: [
    ...(d.works ?? []).filter((w) => !(w.type === 'east' && w.look === 'white' && w.from > 45000 && w.to < 45200)).map((w): WorkDef => {
      // 39.92km 부터는 철망이 없다(2026-08)
      if (w.type === 'east' && w.look === 'net' && w.from === 39690) return { ...w, to: 39918 };
      // 81.7~82.4km 난간: 파란 관 둘 위에 바랜 주황 손잡이(2025-04). 81.6km 까지는 나무 난간이다(2022-11)
      if (w.type === 'east' && w.look === 'dark' && w.from === 81562) return { ...w, to: 81690 };
      if (w.type === 'east' && w.look === 'azure' && w.from === 81902) return { ...w, from: 81693, look: 'azuretop' };
      if (w.type !== 'stripe') return w;
      // 51~53.2km 찻길 양쪽: 흰 줄이 아니라 때 탄 경계석이다(2026-09). 74km 은행나무 길은 밝은 모랫빛이다
      if (w.from > 50950 && w.from < 50955 && w.to > 53200 && w.lat !== -6.5 && w.lat < -1.9) return { ...w, color: '#8b8579' };
      if (w.from === 76990 && w.lat === 1.7) return { ...w, from: 77001 };
      // 흙빛이 포장 끝을 넘게 넓혀 밝은 콘크리트 가장자리가 흰 줄처럼 드러나지 않게 한다
      return w.from === 73486 && w.w === 4 ? { ...w, w: 4.3, color: '#c4b596' } : w.from === 74262 && w.w === 3 ? { ...w, w: 3.3 } : w;
    }), ...works,
  ],
});
