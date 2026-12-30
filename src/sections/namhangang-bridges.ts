import mound from './namhangang-deck-mound.json';
import seats from './namhangang-bridges.json';
import spans from './namhangang-spans.json';
import { lone, rows } from './namhangang-chungju-kit';
import { before, onto } from './namhangang-seomgang';
import { cutBrooks } from './namhangang-gaps';
import { green } from './namhangang.wayside';
import { landRing } from './namhangang-yangpyeong';
import type { PathDef, SectionDef, SectionVector, WaysideDef } from './types';

/** 자전거길이 지나는 남한강의 다리 셋과 나무 경사로. 상판, 난간, 교각, 가로등은 블렌더 모형(scripts/assets/namhangang_bridges.py)이고, 여기서는 포장의 폭과 줄, 모형의 기준점을 적는다. 거리는 지금 게임 거리다 */
export const BRIDGE_SEATS = seats as unknown as Record<string, [number, number]>;
/** 자전거길을 넘거나 곁에 보이는 다리와 강가 구조물(scripts/assets/namhangang_spans.py) */
export const SPAN_SEATS = spans as unknown as Record<string, [number, number]>;
/** 모형이 대신하는 지도 다리: 이름과 그 위의 한 점 */
const OWN_SPANS: [string, number, number][] = [['서부순환대로', 50872, 60340], ['서부순환대로', 52684, 59090], ['목계대교', 50360, 51980], ['남한강대교', 50360, 52030], ['강천2교', 38320, 32715], ['탄금대교', 51050, 60842]];
export const ownSpan = (name: string, path: { x: number; z: number }[]) => OWN_SPANS.some(([n, x, z]) => n === name && path.some((p) => Math.hypot(p.x - x, p.z - z) < 40));
/** 서부순환대로(121.27~121.43km 왼쪽): 고가 모형은 받침벽에서 끝나는데 지도의 다리는 160m 더 가서 땅의 길이 그만큼 비어 있다. 두 찻길을 상판 끝까지 늘린다 [이을 끝, 그 앞으로 늘릴 점들] */
const DECK_END: [[number, number], number[]][] = [[[52547.8, 59226.6], [52582, 59195.6, 52600.8, 59174, 52621.3, 59152, 52643.6, 59129.2]], [[52553.8, 59233.9], [52594, 59196.8, 52608.4, 59181, 52628.9, 59159.1, 52651.3, 59136.2]]];
export const joinDeck = (v: SectionVector) => {
  landRing(v); cutBrooks(v);
  for (const r of v.roads) for (const [[x, z], more] of r.b || r.n !== '서부순환대로' ? [] : DECK_END) {
    const n = r.p.length, near = (i: number) => Math.hypot(r.p[i] - x, r.p[i + 1] - z) < 1;
    if (near(0)) { const back: number[] = []; for (let i = more.length - 2; i >= 0; i -= 2) back.push(more[i], more[i + 1]); r.p = [...back, ...r.p]; } else if (near(n - 2)) r.p = [...r.p, ...more];
  }
};
const YELLOW = '#c9971f', WHITE = '#d9d9d2';
/** 모형이 맡은 범위. 이 안에 구간 파일이 적은 포장, 줄, 턱, 난간, 가로등은 쓰지 않는다 */
const OWN: { from: number; to: number; path: PathDef; lines: Parameters<typeof rows>[2]; /** 바닥을 모형의 널로 덮는다. 게임은 그 밑에 줄 없는 판만 깐다 */ bare?: boolean }[] = [
  // 남한강대교(288·289): 상판 10.4m, 차로 둘과 갓길. 폭은 참고 자료의 평균 단면. 포장은 턱 밑으로 5cm 들어간다. 더 넓히면 자전거가 턱에 올라선다
  { from: 84464, to: 84956, path: { ...lone(84464, 84956, 'grey', -5.65, 4.05, [288, 289]), cut: '남한강대교 어귀' }, lines: [[-0.7, 0.14, YELLOW], [-3.9, 0.12, WHITE], [2.5, 0.12, WHITE]] },
  // 북쪽 어귀에서 자전거길이 큰길에 붙는 자리. 넓은 바닥은 NORTH 가 깐다
  { from: 84452, to: 84464, path: { ...lone(84452, 84464, 'grey', -3.4, 2.2, [288], { mid: -1.55 }), cut: '남한강대교 앞 큰길에 붙는 자리' }, lines: [] },
  // 목행교(423·424): 상판 8m. 분리봉을 꽂은 노란 줄의 오른쪽이 자전거 차로다. 노란 줄은 바퀴에 걸리지 않게 참고 자료보다 0.4m 왼쪽에 둔다
  { from: 123750, to: 124192, path: { ...lone(123750, 124192, 'grey', -5.6, 1.6, [423, 424]), cut: '목행교 어귀' }, lines: [[-0.7, 0.14, YELLOW], [-5.1, 0.12, YELLOW]] },
  // 원포교(397): 폭과 난간의 자리는 참고 자료. 줄은 보이지 않는다
  { from: 116162, to: 116212, path: { ...lone(116162, 116212, 'grey', -6.05, 3.1, [397]), cut: '원포교 어귀' }, lines: [] },
  // 목행교 남쪽에서 강가로 내려가는 나무 경사로. 참고 자료의 바닥은 노선에서 왼쪽 3.5m~0m 인데 노선이 난간에 걸려 0.75m 오른쪽에 둔다
  { from: 124309, to: 124423, path: { ...lone(124309, 124423, 'beton', -2.7, 0.7, []), cut: '인도에서 나무 경사로로 들어서는 자리' }, lines: [], bare: true },
];
/** 모형에 맞춰 돋우거나 낮춘 땅 [x, z, 반지름, 해발]. 415번: 고가의 받침 벽은 난간까지 올라온 칡 비탈에 묻혀 있다 */
export const BANKS: [number, number, number, number][] = [
  [52674, 59129, 3, 79.6], [52663, 59139, 4, 82], [52652, 59150, 6, 84.4], [52640, 59160, 6, 85], [52628, 59168, 6, 85.4],
  // 남한강대교 북쪽 어귀(288번)는 다리와 같은 높이로 평평하다. 높이 자료는 30m 칸이라 1~2m 솟아 있다
  [38650, 36811, 4, 52.5], [38639, 36820, 9, 52.2], [38630, 36847, 9, 52.2], [38627, 36831, 11, 52.2], [38616, 36842, 5, 52.2],
];
/** 지도 자료의 다리가 실제 이음매보다 12m 앞에서 시작해 어귀의 땅이 꺼진다. 다리가 시작하는 자리를 실제 상판 끝으로 옮긴다. 나무 경사로도 인도에서 꺾어 드는 자리까지는 땅이다 */
export const landBridges = (route: { bridges: { from: number; to: number }[] }) => { /* 2.59km: 마을로 오르는 비탈길이 밑을 지난다. 노선 자료에는 없는 작은 다리다 */ if (!route.bridges.some((b) => b.from > 2500 && b.from < 2700)) { route.bridges.push({ from: 2586, to: 2595 }, /* 북포9교: 지도에는 개울도 다리도 없다(2026년 9월 참고 자료) */ { from: 21492, to: 21531 }); route.bridges.sort((a, b) => a.from - b.from); } for (const b of route.bridges) { const was = before(b.from); if (was > 84455 && was < 84470) b.from = onto(84473.5); /* 부용리 다리 밑길: 상판은 참고 자료에서 18480~18497m 다 */ else if (was > 18470 && was < 18478) { b.from = onto(18479.5); b.to = onto(18499.6); /* 받침벽 앞에 땅의 턱이 솟지 않게 벽 뒤까지 비운다 */ } else if (was > 124300 && was < 124312) b.from = onto(124312.5); } };
/** 남한강대교 북쪽 어귀의 아스팔트: 큰길, 남쪽으로 갈라지는 길, 자전거길이 붙는 자리 */
const at = (u: number, v: number) => [38611.6 + 0.771 * u + 0.637 * v, 36842 - 0.637 * u + 0.771 * v];
const NORTH: WaysideDef[] = [[[7.5, -3.6], [44, -3], [44, 6], [1.5, 6.6], [3, 4.4]], [[5, 5.8], [23.5, 5.8], [15, 16], [8, 16], [7, 8.6]], [[6, -3], [6.4, -5], [8.6, -9], [15, -9], [17.5, -3.2]]].map((p) => ({ kind: 'patch', mat: 'asphalt', from: 84460, to: 84470, up: 0.06, xz: [p.flatMap(([u, v]) => at(u, v).map((q) => Math.round(q * 10) / 10))] }));
export const bridged = (d: SectionDef): SectionDef => {
  const cutOut = (p: PathDef): PathDef[] => OWN.reduce<PathDef[]>((l, o) => l.flatMap((q) => (q.to <= o.from || q.from >= o.to ? [q] : [...(q.from < o.from - 0.5 ? [{ ...q, to: o.from }] : []), ...(q.to > o.to + 0.5 ? [{ ...q, from: o.to, cut: '다리 끝' }] : [])])), [p]);
  const ours = (from: number, to: number) => OWN.some((o) => from >= o.from - 12 && to <= o.to + 12);
  return {
    ...d, /* 서부순환대로 고가의 받침벽 뒤 흙둑: 고도 자료는 다리 끝에서 5m 낮다 */ mounds: [...(d.mounds ?? []), mound], /* 목행교 동쪽의 청록색 거더교(423) */ wayside: [...(d.wayside ?? []), ...NORTH, /* 415번: 고가 밑까지 덮은 칡 */ green(121440, 121458, -30, -8.6, 0.5, 'kudzu')], steelDecks: [...(d.steelDecks ?? []), '목행대교'], deckWidths: { ...d.deckWidths, '목행대교|tertiary': 18.4 }, paths: [...(d.paths ?? []).flatMap(cutOut), ...OWN.map((o) => o.path)].sort((a, b) => a.from - b.from),
    works: [...(d.works ?? []).filter((w) => !(ours(w.from, w.to) && (w.type === 'stripe' || w.type === 'lamp' || (w.type === 'east' && (w.look === 'wall' || w.look === 'crest'))))), ...OWN.flatMap((o) => rows(o.from + (o.from === 84464 ? 11 : 6), o.to - 2, o.lines))],
    surfaces: [...(d.surfaces ?? []), ...OWN.filter((o) => o.bare).map((o) => ({ from: o.from, to: o.to, kind: 'wood' as const, color: '#e9e2da' }))],
    bridgeStyles: [...OWN.map((o) => ({ from: o.from - 15, to: o.to + 20, style: 'weir' as const, rail: 'none' as const })), ...d.bridgeStyles],
  };
};
