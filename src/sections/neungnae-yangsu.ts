import { WORKS_22 } from './namhangang-22-45';
import { WEST_CLEAR, WEST_STREAMS, grove } from './namhangang-0-25';
import { TILTS } from './namhangang-67-land';
import { now } from './namhangang-distance';
import plaza from './namhangang-plaza.json';
import { PHOTOS } from './photos';
import ramp from './neungnae-ramp.json';
import { lookKept } from './neungnae-look';
import { fences, oldTrack, relief, wayside } from './neungnae-yangsu.wayside';
import type { SectionDef, WaysideDef } from './types';

/** 능내역 둘레 150m(namhangang-plaza.json). 그 파일의 거리는 팔당대교에서 잰 값이라 이 구간의 시작(namhangang.ts 의 KEPT.from)을 뺀다 */
const yard: WaysideDef[] = [{ kind: 'pave', from: 6194 - Math.round(now(5924)), to: 6254 - Math.round(now(5924)), lat: [-4.1, -1.9], mat: 'asphalt' }, ...grove((plaza.trees as [number, number, number, string][]).filter(([s, l]) => s < 7000 && /* 참고 자료의 수관 가운데가 길 위에 걸린 여섯은 길가에 이미 선 나무다 */ !(l > -2.6 && l < 4.2)).map(([s, l, h, k]) => [s - Math.round(now(5924)), l, h, k]))];

export const neungnaeYangsu: SectionDef = lookKept({
  id: 'neungnae-yangsu',
  thrifty: true,
  title: '남한강 자전거길',
  subtitle: '능내역에서 양수역까지',
  season: 'summer',
  wayside: [...wayside, ...yard], tilts: TILTS, dropRoads: (plaza.drops as unknown as NonNullable<SectionDef['dropRoads']>).filter((k) => k.box![0] < 0), oldTrack, works: WORKS_22,
  marks: [2564],
  dataPath: 'data/neungnae-yangsu',
  startLabel: '팔당 방면',
  endLabel: '양평 방면',
  // 능내역 인증센터(406m)를 지나 역 앞으로 들어온다
  startS: 330,
  guide: 'namhangang.json',
  peaks: ['예봉산', '운길산', '정암산', '하계산'],
  pois: [
    {
      id: 'neungnae', name: '능내역', short: '능내역', s: 565, signS: 604, side: -1,
      text: '1956년 중앙선 간이역으로 문을 열었고, 2008년 복선전철이 개통하면서 폐역이 됐습니다. 기차가 다니던 철길 자리가 지금의 자전거길입니다.',
      approx: '2026년 10월 경기도 기사 사진을 따랐습니다. 객차와 소품의 자리는 추정입니다.',
      photos: [PHOTOS.neungnae2005],
    },
    {
      id: 'paldang-lake', name: '팔당호 물가', short: '팔당호', s: 2560, signS: 2524, side: 1,
      text: '남한강과 북한강이 만나는 팔당호를 오른쪽에 두고 달립니다. 물 건너로 보이는 땅이 양수리입니다.',
      photos: [PHOTOS.sujongsa2026],
    },
    {
      id: 'balgeun', name: '밝은광장', short: '밝은광장', s: 4385, signS: 4302, side: -1,
      text: '한강 자전거길과 북한강 자전거길이 갈라지는 곳입니다. 왼쪽으로 내려가면 인증센터와 운길산역이 있습니다.',
      approx: '인증센터 부스는 2025년 사진을 보고 만들었고, 둥근 바닥과 쉼터는 추정입니다.',
      photos: [PHOTOS.ungilsan2009],
    },
    {
      id: 'bukhangang-bridge', name: '북한강철교', short: '북한강철교', s: 4740, signS: 4404, side: 1,
      text: '옛 중앙선 철교를 자전거와 보행자가 건너도록 고친 길이 약 560m의 다리입니다. 강판 거더 다리의 양수리 쪽에 트러스 세 칸이 섞여 있고, 옆으로 지금의 중앙선 열차가 지나갑니다.',
      approx: '폭, 트러스 길이, 난간은 2011년 설계 기준이라 지금과 다를 수 있습니다.',
      photos: [PHOTOS.bridges2016, PHOTOS.sujongsa2026],
    },
    {
      id: 'yangsuri', name: '양수리', short: '양수리', s: 5150, signS: 5062, side: 1,
      text: '두 강 사이에 놓인 마을입니다. 남쪽으로 내려가면 두 물이 만나는 두물머리가 나옵니다.',
      photos: [PHOTOS.dumulmeori2022, PHOTOS.frame2019],
    },
    {
      id: 'yangsu', name: '양수역', short: '양수역', s: 6010, signS: 5976, side: -1,
      text: '경의중앙선 양수역 앞입니다. 이 시제품의 구간은 여기까지이고, 실제 자전거길은 양평과 충주로 이어집니다.',
      approx: '역사 모형은 2009년 사진을 따랐고 치수는 어림했습니다.',
      photos: [PHOTOS.yangsu2009],
    },
  ],
  farLabels: [{ name: '두물머리', lat: 37.532773, lon: 127.3159344, lift: 26 }],
  landmarks: [
    { kind: 'old-station', name: '능내역', s: 565, lateral: -23 },
    { kind: 'plaza', name: '밝은광장', lat: 37.5533189, lon: 127.312547 },
    { kind: 'great-tree', name: '두물머리', lat: 37.532773, lon: 127.3159344 },
    { kind: 'rail-station', name: '운길산역', lat: 37.5547878, lon: 127.3098747 },
    { kind: 'rail-station', name: '양수역', lat: 37.5460245, lon: 127.329015, front: { s: 6018.5, lateral: -8.4 } },
  ],
  bridgeStyles: [{ from: 4400, to: 5080, style: 'steel', truss: { from: 4674, to: 4856, spans: 3 }, girderSpan: 31.5 }, { from: 5400, to: 5550, style: 'girder', deck: 'wood' }],
  // OSM: surface=paving_stones / wood, crossing=marked·traffic_signals (2026-12-25 확인)
  // 5030~5278 시멘트, 5417~5535 나무, 역 앞 붉은 벽돌은 참고 자료(2015년 7월)
  surfaces: [{ from: 4436.6, to: 4441, kind: 'concrete' }, { from: 5030, to: 5278, kind: 'concrete' }, { from: 5417, to: 5535, kind: 'wood' }, { from: 6007, to: 6062, kind: 'brick' }, { from: 6062, to: 6107, kind: 'block' }, { from: 6107, to: 6148, kind: 'wood' }, { from: 6262, to: 6322, kind: 'concrete' }],
  crossings: [{ from: 122, to: 131 }, { from: 2143, to: 2157 }, { from: 3128, to: 3146 }, { from: 3841, to: 3849 }, { from: 5932, to: 5942 }, { from: 5999, to: 6007 }],
  // 붉은 자전거 차로, 파란 가장자리 줄, 횡단보도, 세로살 난간: 경기도 기사 사진(2026-10-06). 횡단보도는 OSM의 인증센터·건널목 점에 맞췄고 앞뒤 끝은 추정이다
  // 1757~1820·2400~2672 붉은 길은 참고 자료, 3126~3240 붉은 횡단 구간과 파란 줄은 2025년 11월 참고 자료
  blueEdge: [{ from: 385, to: 690, zebra: [395, 577] }, { from: 3126, to: 3240, zebra: [] }, { from: 5690, to: 5832, zebra: [] }],
  redPave: [{ from: 392, to: 448 }, { from: 575, to: 640 }, { from: 0, to: 30 }, { from: 123, to: 134 }, { from: 1757, to: 1820 }, { from: 2141, to: 2166 }, { from: 2440, to: 2650 }, { from: 3126, to: 3163 }, { from: 3834, to: 3852 }],
  fences: { border: 4290, known: fences },
  railBridge: { s: 4441, lateral: -89, spans: 8, span: 70, level: { from: 4300, to: 5550, dy: 1.5 }, barrier: { from: 5040, to: 5330 }, grade: { line: [[5550, 39.7], [5606, 39.55], [5676, 39.8], [5806, 40.1], [5895, 40.3], [6016, 40.3], [6088, 40], [6120, 39.4]], bare: [[5549, 5930], [6089, 6120]] }, low: [{ from: 6235, to: 6330, dy: 0.6 }], parapet: [{ from: 5385, to: 5560, look: 'white' }, { from: 6235, to: 6330, look: 'grey' }], mast: 5511 },
  woodland: { near: 0.65, tint: [0.78, 0.97, 1.05] },
  relief, hideBuildings: [[4397, 11]],
  // 1.5km(긴 노선 7.46km)에서 길을 넘는 경강로와 나들목 다리의 양 끝 둑. 지형표에는 낮게 뭉개져 있어, 다리가 길 위에서 끊겨 보였다
  mounds: [ramp], streams: WEST_STREAMS, clear: WEST_CLEAR,
});
