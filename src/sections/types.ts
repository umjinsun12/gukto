import type { Route } from '../core/route';
import type { HangangDef, HanPaint } from './hangang-parts';
import type { SaeTone } from '../world/saejae-road';

/** 구간(코스) 한 개를 설명하는 데이터. 새 구간은 이 형식으로 파일을 추가하고 registry에 등록한다. */
export interface PoiDef {
  /** 길가에 파란 안내판을 세우지 않는다(참고 자료에 없는 자리) */
  noSign?: boolean;
  id: string;
  name: string;
  /** 노선도에 쓰는 짧은 이름 */
  short: string;
  /** 노선 시작점에서의 거리(m) */
  s: number;
  /** 노선 끝까지 남은 거리(m). 조각으로 옮길 때 채운다 */
  left?: number;
  /** 안내판만 다른 거리에 세울 때 */
  signS?: number;
  /** 안내판을 세울 쪽 (+1 진행 방향 오른쪽) */
  side: 1 | -1;
  text: string;
  /** 3D 모형이 근사치일 때 화면에 함께 보여 줄 설명 */
  approx?: string;
  photos?: PhotoDef[];
}

/** 실제 사진. 저작자, 이용 조건, 원본 주소를 반드시 함께 보여 준다. */
export interface PhotoDef {
  file: string;
  w: number;
  h: number;
  title: string;
  author: string;
  /** 촬영일(자료에 적힌 값) */
  date: string;
  license: string;
  licenseUrl: string;
  page: string;
  /** 지금과 다를 수 있는 점 등 */
  note?: string;
}

export interface FarLabelDef { name: string; lat: number; lon: number; lift: number }

/** 구간마다 다른 손으로 만든 모형의 위치 */
export interface LandmarkDef {
  kind: 'old-station' | 'plaza' | 'rail-station' | 'great-tree';
  name: string;
  /** 노선 기준 배치 */
  s?: number;
  lateral?: number;
  /** 좌표 기준 배치 */
  lat?: number;
  lon?: number;
  /** 역 건물 정면이 선로에서 떨어져 길 가까이 있을 때 그 자리 */
  front?: { s: number; lateral: number };
}

export interface BridgeStyleDef {
  from: number; to: number; style: 'steel' | 'girder' | /** 상판과 난간을 블렌더 모형이 맡는 보(world/namhangang-weirs-2.ts). 포장만 깐다 */ 'weir';
  /** 상판이 자전거길보다 넓을 때의 양 끝 옆 거리와 교각 간격(m) */
  span?: [number, number]; gap?: number;
  /** 나무 바닥에 차선을 긋고 세로살 난간을 세운 다리 */
  deck?: 'wood';
  /** 난간을 구간 정의에서 따로 두는 다리 */
  bare?: boolean;
  /** 끝에서 이만큼(m)은 다른 다리의 상판 위라 상판과 난간, 교각을 그리지 않는다 */
  tail?: number;
  /** 하로 트러스가 놓인 범위(노선 거리 m)와 칸 수. 나머지는 판형교 */
  truss?: { from: number; to: number; spans: number };
  /** 판형교 한 칸의 길이(m) */
  girderSpan?: number;
  /** 기본 회색 난간을 세우지 않는다(다른 곳에서 그린다) */
  rail?: 'none' | /** 난간을 따로 그린다(world/saejae-side.ts) */ 'own';
  /** 교각 머리의 폭(m). 적지 않으면 5.4 */
  cap?: number;
  /** 상판·교각·난간을 모두 다른 곳에서 그린다 */
  own?: true;
  /** 포장 끝에서 콘크리트 상판 끝까지(m). 적지 않으면 0.74 */
  lip?: number;
}

/** 자전거길 옆을 나란히 건너는 큰 철도교. s, lateral 은 첫 교각의 위치 */
export interface RailBridgeDef { s: number; lateral: number; spans: number; span: number; /** 철도가 자전거길과 거의 같은 높이로 붙어 가는 범위와 높이 차(m) */ level?: { from: number; to: number; dy: number }; /** 상판 가장자리의 반투명 방음벽 */ barrier?: { from: number; to: number }; /** 역을 지나 다시 길 높이로 내려온 범위(앞뒤 90m 에 걸쳐 잇는다) */ low?: { from: number; to: number; dy: number }[]; /** 역 구내처럼 땅에 놓인 범위의 레일 높이 [노선 거리, 해발 m]. 양 끝 70m 에 걸쳐 잇는다. bare 범위에는 상판, 레일, 전차선을 그리지 않는다(따로 그린 구내가 대신한다) */ grade?: { line: [number, number][]; bare: [number, number][] }; /** 상판 가장자리 난간: 흰 장식 난간(42번), 회색 철제 난간(45번) */ parapet?: { from: number; to: number; look: 'white' | 'grey' }[]; /** 전차선 기둥 하나가 서는 노선 거리 */ mast?: number }

/** 길가 모습 한 가지. from·to 는 노선 거리(m), lat 은 진행 방향 오른쪽이 + 인 옆 거리(m) */
export type WaysideDef =
  /** 길 옆 바닥: 배수구 덮개, 콘크리트 마당, 흙길 등 */
  | { kind: 'pave'; from: number; to: number; lat: [number, number]; mat: PaveKind; /** 풀만 비우고 바닥은 그리지 않는다 */ hidden?: boolean; /** 지도의 주차장 바닥(roadside.ts)도 여기서는 그리지 않는다 */ noLot?: boolean; /** to 에서의 옆 거리. 적으면 lat 에서 여기까지 곧게 바뀐다 */ taper?: [number, number]; /** mat 이 asphalt 일 때의 낡은 정도. 적지 않으면 구간의 값 */ asphalt?: import('../world/asphalt').AsphaltAge }
  /** 덩굴·덤불 띠. h 는 가장 높은 곳의 높이 */
  | { kind: 'green'; from: number; to: number; lat: [number, number]; h: number; leaf: /** 길섶의 좁고 빽빽한 흰 개망초 띠(북한강 1.0km) */ 'daisyrow' | 'vine' | 'hedge' | 'dark' | 'daisy' | 'tall' | 'flower' | 'box' | 'gold' | /** 잎이 자잘한 화단 관목, 붉은 꽃이 덮은 같은 관목(아라 28번 언덕의 영산홍) */ 'bush' | 'azalea' | 'dry' | /** 노란 연두로 다듬은 관목 띠, 밑이 넓고 끝이 뾰족한 대나무 다발(적은 네모 하나가 한 다발), 대나무 줄기에 드문드문 붙은 잎 */ 'trim' | 'cane' | 'spray' | /** 길섶의 가는 풀, 토끼풀과 흰 꽃이 섞인 짧은 풀 */ 'turf' | 'clover' | /** 짧게 깎은 잔디 비탈, 짙은 초록 잡풀 비탈 */ 'lawn' | 'weedy' | /** 노란 잔꽃이 드문드문한 짙은 떨기 */ 'briar' | /** 난간 너머 물가 비탈의 잡풀과 떨기 */ 'bank' | /** 가파른 비탈: 마른 갈색 풀에 짙은 발치, 누런 올리브빛 마른 풀 */ 'scrub' | /** 마른 덤불 비탈: 볕에 마른 갈색 풀과 덩굴이 대부분이고, 초록은 발치의 좁은 띠와 군데군데뿐(아라 33·35) */ 'parched' | 'heath' | /** 어느 노선에서나 쓰는 짙은 길가 덤불, 덩굴이 덮은 비탈(models.ts) */ 'thicket' | 'creeper' | /** 햇빛 받은 밝은 연둣빛 떨기(thicket 과 같은 모양) */ 'fresh' | /** 크고 둥근 칡잎이 섞인 덤불, 흙이 드러나는 듬성한 덩굴 비탈, 윗면이 고른 떨기 밭, 다른 풀 위에 겹쳐 심는 엉킨 마른 가지 */ 'kudzu' | 'creeper-thin' | 'mass' | 'snarl' | /** 칡이 고르게 덮은 비탈(짙은 것, 밝고 부푼 것), 엉킨 굵은 덩굴 줄기 */ 'kudzu-even' | 'kudzu-light' | 'tangle' | /** 비탈 위의 짙은 숲 띠. h 는 나무 키(m) */ 'grove' | /** 길 바로 옆의 어둡고 빽빽한 산비탈 숲. h 는 나무 높이(m). 아래는 덤불이고 바위가 드러난다 */ 'wildwood' | /** 길가에 벽처럼 선 짙은 덤불 비탈. h 는 벽의 높이(m). 잔잎 떨기를 층층이 쌓는다 */ 'bluff' | /** 한강: 짧게 깎인 풀 비탈(땅 얼룩에 성긴 포기), 비탈 위쪽의 울퉁불퉁한 짙은 덤불 띠, 베어 누운 마른 풀, 흰 개망초 들판, 사람 키의 잡풀 둑, 황화코스모스 꽃밭, 다듬은 산울타리, 다듬지 않은 짙은 산울타리 */ 'sward' | /** sward 의 여름 모습(새재): 마른 풀이 없다 */ 'saeVerge' | 'brow' | 'hay' | 'fleabane' | 'rank' | 'cosmos' | 'clipped' | 'dense' | /** 길 바로 옆에 고르게 이어진 낮은 풀(남한강 163~176) */ 'verge' | /** 비탈: 마른 풀과 가는 풀에 작은 관목(위쪽에만 나무), 갈색 잔가지 떨기, 노란 잔꽃, 흰 꽃 섞인 가는 풀, 층진 깃꼴잎 덤불 */ 'slope' | 'twig' | 'bloom' | 'meadow' | 'layer' | /** 물기 있는 들: 부들, 갈대 */ 'cattail' | 'reed' | 'sedge'; /** 다리나 담을 넘어 길 높이에서부터 곧게 덮는다 */ over?: boolean; /** box 만: 땅이 아니라 길 높이에서부터 키를 고르게 심는다(찻길 사이의 화단) */ level?: boolean; /** 포장·건물 판정을 건너뛰고 적은 자리에 그대로 심는다(자리를 참고 자료에서 잰 관목) */ sure?: boolean; /** 잎이 붉은 산울타리(clipped 에만) */ red?: boolean }
  /** 줄지어 심은 나무. stake 는 버팀목, sapling 은 줄기가 갈라진 성긴 어린나무,
   *  seapine·slim·spire 는 size 를 m 로 적는 줄기 가는 나무(world/slim-trees.ts) */
  | { kind: 'trees'; /** 둑 옆이나 연못가처럼 자료로는 다리나 물이지만 뭍으로 확인한 자리 */ sure?: boolean; from: number; to: number; lat: number; gap: number; size: number; /** 앞나무 뒤에 가려 서는 나무. 가까이에서도 한 단계 가벼운 모형을 쓴다(river-tree, river-wide, river-tall 만) */ back?: boolean; /** 물가의 이어진 나무 띠. 수가 많아 멀수록 솎고 남은 갓을 키워 그린다 */ belt?: true; species: 'zelkova' | 'cherry' | 'green' | 'redpine' | 'nutpineA' | 'willow' | 'sapling' | 'seapine' | 'slim' | 'spire' | /** 오래된 벚나무: 어두운 줄기, 작고 갸름한 잎. size 는 높이(m) */ 'cherry-tree' | /** 새로 심은 느티나무: 셋째 마디까지 맨 줄기, 위로 촘촘한 잔잎. size 는 높이(m) */ 'young-zelkova' | /** 큰 넓은잎나무: 둥근 느티나무, 옆으로 퍼진 나무, 곧고 좁은 포플러, 늘어진 버드나무. size 는 높이(m) */ 'broad-tree' | 'spread-tree' | 'poplar' | 'weeping' | /** 새로 심은 벚나무: 가는 줄기가 1m 안팎에서 둘셋으로 갈라지고 성기다. size 는 높이(4~6m) */ 'sapling-cherry' | /** 자작나무: 희고 가는 외줄기, 작고 성긴 잎. size 는 높이(8~10m) */ 'birch' | /** 강변의 큰 나무(여름 잎): 부챗살로 올라 둥근 것, 폭이 키와 비슷하게 넓은 것, 휜 줄기가 끝까지 오르는 키 큰 것. size 는 높이(m) */ 'river-tree' | 'river-wide' | 'river-tall' | /** 길가의 벚나무 줄: 곧은 줄기가 키의 3할(5.5m 이면 1.8m 쯤) 드러나고 가지가 그 위에서 옆으로 퍼진다. 폭은 키와 비슷하다(한강 171~175) */ 'cherry-row' | /** 플라타너스: 곧은 줄기, 좁고 높은 수관(한강 150~152) */ 'plane' | /** 키 큰 버드나무: 곧고 굵은 어두운 줄기, 늘어진 가지(한강 149·170) */ 'tall-willow' | /** 소나무: 옆으로 뻗은 가지의 층이 보이는 것(남한강 13) */ 'spread-pine' | /** 소나무: 층이 촘촘하고 위로 좁아지는 것(남한강 75) */ 'layer-pine'; /** slim 의 모형을 다 자란 벚나무로 바꾼다 */ form?: 'sakura'; /** 어린나무 줄기를 이 배만큼 굵고 짙게 */ stout?: number; /** 다리 구간이라도 다리에서 떨어진 땅(옆 거리 8m 밖)에는 심는다 */ /** 노선 끝을 지나 앞으로 더 간 거리(m): 도착하는 광장의 나무 */ ahead?: number; beside?: boolean; /** 큰 나무 모형의 폭과 잎 밝기에 곱하는 값 */ wide?: number; lit?: number; /** 버팀목. thin 은 줄기 가는 나무에 가는 막대 셋 */ stake?: boolean | 'thin'; /** 가지가 드러나고 잎이 끝에만 드문드문한 나무. slim, spire 에만 */ bare?: boolean; /** 줄기 가는 나무(slim·spire)와 큰 넓은잎나무의 폭 배율. dense 는 slim 만: 잎이 촘촘한 나무(true)나 층진 성긴 나무(false), 적지 않으면 키로 고른다 */ girth?: number; dense?: boolean; /** 줄기 가는 나무와 큰 넓은잎나무의 잎과 줄기 색에 마저 곱하는 [빨강, 초록, 파랑]. 적지 않으면 그대로 */ hue?: [number, number, number]; /** slim: 크기와 상관없이 잎이 성긴 모형을 쓴다 */ airy?: true; /** 잎 색에 곱하는 [빨강, 초록, 파랑]. 줄기 가는 나무에만 */ tint?: [number, number, number]; /** sapling 잔가지마다 달린 잎 장수 */ leafy?: number; /** 앞줄에 가려진 줄. 성긴 모형으로, 그림자를 드리우지 않게 그린다. far 는 멀 때만, always 는 가까이에서도. forest.ts 가 그리는 종에만 */ behind?: 'far' | 'always'; /** 과수원처럼 빽빽한 줄: 24m 밖은 가벼운 모형, 60m 밖은 떨기 모형으로 그린다(broad-tree 만) */ packed?: boolean }
  /** 밭과 논(world/crops.ts). lat 은 밭의 양 끝 옆 거리. 길에서 25m 안은 줄지어 심은 모형이고 그 밖은 같은 색의 바닥이다 */
  | ({ kind: 'crop'; from: number; to: number; lat: [number, number] } & import('../world/crops').CropSpec)
  /** 비닐하우스(world/vinyl.ts). lat 은 길에서 가장 가까운 동의 가운데. n 동을 바깥쪽으로 나란히 세운다 */
  | ({ kind: 'vinyl'; from: number; to: number; lat: number; lat2?: number } & import('../world/vinyl').VinylSpec)
  /** 담과 벽(world/walls.ts). lat 은 길 쪽 면의 옆 거리. 무늬는 m 단위라 길이를 늘려도 늘어나지 않는다 */
  | ({ kind: 'masonry'; from: number; to: number; lat: number; /** 끝에서의 옆 거리. 길과 비스듬한 벽 */ lat2?: number } & import('../world/walls').WallSpec)
  | { kind: 'prop'; type: PropKind; s: number; lat: number; to?: number; text?: string }
  /** 노선과 나란하지 않은 산책로와 찻길. pts 는 [노선 거리, 옆 거리] */
  /** 노선과 나란하지 않은 여러모꼴 바닥(마당, 밭, 운동장). pts 는 세계 좌표 [x, z], from 과 to 는 이 바닥이 걸친 노선 거리. up 은 다른 바닥 위에 겹칠 때 더 띄우는 높이(m) */
  | { kind: 'lot'; mat: PaveKind; from: number; to: number; pts: [number, number][]; up?: number }
  | { kind: 'path'; mat: PaveKind; w: number; pts: [number, number][]; /** 끝에서 이만큼(m) 앞부터 좁아져 풀에 스며들며 끝난다. [처음, 끝] */ tip?: [number, number]; /** 비탈에서 성긴 땅 그물이 길 위로 나오지 않게 둘레의 높이까지 본다(폭 5m 넘는 길은 늘 그렇게 한다) */ snug?: true; /** 점마다의 폭. 둥근 마당, 모래톱, 물길처럼 폭이 달라지는 곳에 적는다 */ ws?: number[]; /** 땅에서 띄우는 높이(m, 기본 0.14). 겹치는 띠의 위아래를 정한다 */ up?: number; /** pave 와 같다 */ asphalt?: import('../world/asphalt').AsphaltAge }
  /** 참고 자료에서 잰 모양 그대로의 바닥(마당, 주차장, 네거리, 밭). xz 는 지도 좌표(x, z)를 번갈아 적은 바깥 둘레와 구멍들, up 은 겹치는 바닥보다 더 올리는 높이(m), from·to 는 가까운 노선 거리 */
  | { kind: 'patch'; mat: PaveKind; from: number; to: number; xz: number[][]; up?: number; /** 무늬(이랑)의 방향(도, 동쪽에서 남쪽으로). 없으면 가장 긴 변 */ turn?: number }
  /** 밭과 논(world/crops.ts). lat 은 밭의 양 끝 옆 거리. 길에서 25m 안은 줄지어 심은 모형이고 그 밖은 같은 색의 바닥이다 */
  | ({ kind: 'crop'; from: number; to: number; lat: [number, number] } & import('../world/crops').CropSpec)
  /** 비닐하우스(world/vinyl.ts). lat 은 길에서 가장 가까운 동의 가운데. n 동을 바깥쪽으로 나란히 세운다 */
  | ({ kind: 'vinyl'; from: number; to: number; lat: number } & import('../world/vinyl').VinylSpec)
  /** 담과 벽(world/walls.ts). lat 은 길 쪽 면의 옆 거리. 무늬는 m 단위라 길이를 늘려도 늘어나지 않는다 */
  | ({ kind: 'masonry'; from: number; to: number; lat: number; /** 끝에서의 옆 거리. 길과 비스듬한 벽 */ lat2?: number } & import('../world/walls').WallSpec)
  /** 키 큰 억새와 숲 나무를 두지 않는 자리 */
  | { kind: 'mown'; from: number; to: number; lat: [number, number] }
  /** 길가에 솟은 바위(rock)나 깎은 흙벽(soil)(world/cliffs.ts). lat 은 밑동의 옆 거리, h 는 처음부터 끝까지 고르게 나눈 자리의 높이(m),
   *  lean 은 1m 오를 때 물러나는 거리, green 은 틈에 난 풀·떨기나무·소나무의 양(0~1), wall 은 밑의 콘크리트 막이벽 */
  | { kind: 'cliff'; from: number; to: number; lat: number; h: number[]; look: 'rock' | 'soil'; lean?: number; green?: number; /** 비탈 위 소나무를 한 단계 가벼운 모형으로 */ light?: boolean; /** 바위와 흙의 색에 곱하는 값(응달진 검은 암벽 등) */ tone?: [number, number, number]; wall?: { lat: number; h: number }; /** 윗머리를 따라 세운 낙석 막이 철망의 높이(m) */ net?: number; /** 바위 면 전체에 붙인 가는 녹색 낙석 그물과 쇠줄(look 이 rock 일 때) */ drape?: true; /** 바위 빛에 곱하는 값 */ tint?: [number, number, number] }
  /** 참고 자료나 참고 자료에 보이는데 OSM 윤곽이 없는 건물. h 는 지붕까지의 높이 */
  | { kind: 'house'; from: number; to: number; lat: [number, number]; h: number; wall: string; roof: string; look: 'flats' | 'brick' | 'gable' | 'shed' | 'store' | 'plain' };
/** 고도 자료(약 30m 간격)에 드러나지 않는 둑과 낮은 땅. dy 는 길에서 잰 높이, flat 은 둑 위 평평한 반폭 */
export interface ReliefDef { from: number; to: number; lat: [number, number]; dy: number; flat?: number; ramp?: number; /** 길 아래로 1m 내려가는 데 드는 가장 짧은 거리(m). 기본 1.7. 더 가파른 둑에만 적는다 */ lean?: number; /** 물가에 곧게 선 벽: 이 옆 거리(+오른쪽, -왼쪽) 바깥은 물 밑으로 바로 내려간다. 벽 겉은 난간 줄이나 담이 그린다. 적으면 이 항목의 다른 값은 쓰지 않는다 */ sheer?: number; /** sheer 와 함께: 곧은 벽 대신 물속으로 비스듬히 내려가 물가 선이 톱니지지 않는다. 물가는 sheer 에서 1.4m 바깥이다 */ ease?: boolean; /** 깎은 비탈: [밑동의 옆 거리, 기울기]. dy 까지 이 기울기로 곧게 솟고 그 위는 완만하다. 고도 자료(30m 간격)에는 이런 비탈이 뭉개져 있다. lat 의 먼 쪽에서 원래 땅으로 돌아간다 */ cut?: [number, number]; /** 벽 바깥을 물로 만드는 거리(노선에서 잰 옆 거리, m). 적지 않으면 끝까지 */ reach?: number; /** 이 옆 거리에서 시작해 lat 의 가까운 끝까지 곧게 오르는 비탈 */ slope?: number; /** slope 와 함께: [노선 거리, 비탈 끝의 옆 거리, 그 높이, 그 위 땅 높이] 를 이은 비탈. lip 은 비탈 끝에서 위 땅까지의 거리(기본 4), level 은 비탈 끝 높이 그대로 평평하게 이어지는 거리 */ line?: [number, number, number, number][]; lip?: number; level?: number; /** 물가까지 이 높이를 그대로 쓴다. sheer 로 물을 당긴 자리에 옛 땅이 둔덕으로 남지 않게 한다. sheer 와 함께 적으면 노선의 다리 옆에서도 물로 바꾼다 */ wet?: boolean; /** 길 높이와 상관없이 정한 해발 높이(m). 적으면 dy 대신 쓴다 */ alt?: number; /** 낮추기만 한다. 그보다 낮은 땅과 물 밑은 그대로 둔다 */ dig?: boolean; /** 가까운 쪽에서 그 높이까지 내려가는 거리(m). 기본 8 */ fall?: number; }
export type PaveKind = 'concrete' | /** 붉은 칠이 벗겨진 베이지 콘크리트(아라 15.5km 주차장) */ 'worn' | /** 주황과 흰 블록이 빗겨 엇갈린 보도(여주 시내 강변) */ 'slant' | /** 얕은 냇물 */ 'creek' | /** 모래톱과 넓은 흙 마당 */ 'bar' | /** 인조 잔디(새재) */ 'saeTurf' | /** 파란 경기장 바닥(새재) */ 'saeCourt' | /** 짙은 밤색 나무 데크(새재) */ 'saeDeck' | /** 붉은 흙과 트랙 */ 'clay' | /** 볕에 바랜 붉은 갈색 아스팔트(남한강 53.7km 갈림길) */ 'faded' | /** 짙은 여름 논(남한강 85~106km) */ 'paddy' | /** 화단 흙. 그 위에 관목을 둔다 */ 'soil' | /** 풀이 섞인 어두운 흙(지점 9) */ 'loam' | 'dirt' | 'gravel' | 'brick' | 'block' | 'deck' | 'grate' | 'asphalt' | 'paver' | 'motif' | 'slab' | 'blush' | /** 밝은 회색 작은 블록에 짙은 블록이 드문드문(양평 미술관 앞) */ 'namIvory' | /** 햇빛에 바랜 크림빛 콘크리트(남한강 농로와 둔치 찻길) */ 'namCream' | /** 논밭과 빈터: 간 밭, 푸른 이랑, 맨흙 / 갈대밭 바닥 / 인조 잔디와 파란 경기장 바닥(world/plots.ts) */ 'till' | 'rows' | 'barren' | /** 검은 비닐 두둑, 벼를 벤 마른 논, 갈아엎은 짙은 흙, 잿빛 도는 밭, 다져진 누런 흙, 흰 비닐 두둑 */ 'mulch' | 'straw' | 'tilth' | 'fallow' | 'tan' | 'vinyl' | /** 공사장의 밝은 모래흙 */ 'sandy' | 'reeds' | 'turf' | 'court' | /** 낮은 풀이 섞인 풀색 바닥 */ 'sward' | /** 연둣빛으로 촘촘한 작물 */ 'crop' | /** 주차 칸의 흰 줄, 새로 깐 검은 아스팔트 */ 'chalk' | 'fresh' | /** 마을 마당과 휴게소 앞의 바랜 베이지 바닥 */ 'yard' | /** 새재 노선의 cement 와 같은 밝은 콘크리트 */ 'cement' | /** 짧게 깎은 운동장 잔디, 놀이터의 청록 탄성 바닥(새재), 밭에 덮은 검은 그물 */ 'lawn' | 'saeTeal' | 'shade' | /** 하늘색으로 칠한 자전거 바닥(새재 64.33km) */ 'skyway'
  // 아라 서쪽 보도와 광장 바닥(world/canal-west.ts)
  | 'moss' | 'redtile' | 'sand' | 'ash' | 'ivory' | 'cream' | 'tawny' | 'mauve' | 'slate' | 'rosy' | 'loess' | /** 시천가람터 놀이터와 물놀이터 바닥 */ 'rubber' | 'play' | 'teal' | 'aqua' | 'plain' | 'grit'
  // 아라 동쪽 광장 바닥(world/canal-east.ts)
  | 'rest' | 'rose' | 'slabs' | 'long' | 'redway' | 'small';
export type PropKind = 'pergola' | 'boulders' | 'posts' | 'silver-rail' | 'station-lamp' | 'slab' | 'board' | 'canopy' | 'shop' | 'benches' | 'bike-sign' | 'slip-sign' | 'city-sign' | 'cross-sign'
  | 'greenhouse' | 'hoops' | 'container' | 'telecom' | 'pylon' | 'light-tower' | 'letters' | 'pillar' | 'cafe' | 'mesh-wall' | 'noise-wall' | 'curb' | 'bed-frame' | 'planter' | 'stones' | 'flex-posts' | 'racks' | 'tactile' | 'yellow-line' | 'mart' | 'car' | 'pile' | 'parasols' | 'signal-arm' | 'guide-sign' | 'wires' | 'guardrail' | 'blocks' | 'stripes' | 'nets' | 'kiosk'
  // 아라 자전거길의 시설(world/canal.ts)
  | 'arm-lamp' | 'net-tunnel' | 'turbine' | 'falls' | 'cell-mast' | 'drain-chute' | 'skywalk' | 'ara-tower' | 'bell' | 'pier' | 'quay-deck' | 'info-post' | 'sails' | 'box-art' | 'u-shelter' | 'tents' | 'glass-hall' | 'pavilion' | 'umbrellas' | 'photo-board' | 'vending' | 'wood-bench' | 'privy' | 'log-booth' | 'round-sign' | 'warn-sign' | 'lock-gate' | 'steps' | 'purple-sign' | 'speed-arm' | 'isle' | 'low-wall' | 'dark-rail' | 'revet' | 'road-lamp'
  // 정서진 출발점의 시설(world/jeongseojin.ts)
  | 'egg' | 'sprout' | 'start-arch' | 'name-stone' | 'wood-planter' | 'bowl-planter' | 'globe-lamp' | 'bow-rail' | 'sky-wall' | 'ellipse-stone' | 'tilt-slab' | 'info-fin' | 'info-desk' | 'hoop-racks' | 'way-post' | 'picket' | 'twin-lamp' | 'sea-bridge' | 'islet' | 'delineators' | 'fan-paving' | 'apron'
  // 아라 서쪽 절반의 시설(world/canal-west.ts)
  | /** 놀이터의 배 */ 'play-ship' | 'rubble-wall' | 'sky-deck' | 'long-bench' | 'stone-bench' | 'road-mark' | 'watch-tower' | 'kerb-wall' | 'rail-walk' | 'sign-back' | 'low-board' | 'seats' | /** 바닥에 칠한 칸과 줄 */ 'floor-paint' | /** 두 꺾은선 사이의 넓은 계단 */ 'terrace' | /** 물가와 광장 끝의 턱 */ 'quay-wall' | /** 물 위로 나간 전망 바닥과 난간 */ 'over-deck' | /** 태양광 지붕을 얹은 쉼터 */ 'solar-shelter' | /** 기둥에 맨 흰 그늘막 */ 'shade-sail' | /** 기둥으로 받친 작은 지붕(world/canal-west.ts) */ 'roof'
  // 아라 동쪽 절반의 시설(world/canal-east.ts)
  | 'stakes' | 'block-wall' | 'bamboo' | 'life-ring' | 'way-sign' | 'slow-sign' | 'foot-rail' | 'glass-curve' | 'glass-tower' | 'tiers' | 'arch-shelter' | 'rope-posts' | 'pinwheels' | 'lorry' | 'bus' | 'street-lamp' | 'solar-lamp' | 'wave-parasol' | 'gate-tower' | 'vend-arch' | 'info-stand' | 'panel-wall' | 'pallets' | 'fuel-stop' | 'v-pier' | 'plank-fence' | 'mesh-line' | 'edge-line' | 'box-row' | 'rest-board' | 'median' | 'lock' | 'wood-steps' | 'slat-gate' | 'lattice-tower' | 'pipe-rail' | 'picket-rail' | 'rope-rail' | 'lane-dash' | 'revet-wall' | 'pinwheel-field' | 'beacon' | 'groove-wall' | 'slope-slab' | 'cable-tower' | 'cable-bridge' | 'cut-bank' | 'road-rail' | 'cap-lamp' | 'over-sign' | 'cross-stair' | 'lamp-sign' | 'road-text' | 'far-bank' | 'lift-tower' | 'road-guide' | 'signal' | 'two-legs'
  // 아라 11·18.5·20km 의 시설(world/ara-r38.ts)
  | 'seg-wall' | 'timber-shelter' | 'slat-bench' | 'tree-pit' | 'ramp-fill' | 'yard-stack' | 'hatch' | 'ridges' | 'low-roof' | 'pine-grove' | 'bench-wall' | 'facets' | 'ivy' | 'culvert' | 'mast' | 'green-hall' | 'cladding' | 'guard-rail';
/** 난간을 두거나 비우는 범위. rail 남양주 가로대 6줄, panel 낱장을 이은 판 난간, bars 세로살 */
export interface FenceDef { from: number; to: number; side: 1 | -1; style: 'rail' | 'panel' | 'bars' | 'none' | 'wood' | 'timber' | 'mesh' | 'guard' | 'hoard' | 'wall' | /** 흰 기둥에 밝은 회색 가로 파이프 여섯 */ 'pipe'; /** 옆 거리. 적지 않으면 포장 끝 바로 밖 */ lat?: number; /** wall 과 mesh 의 높이(m). 기본 0.86, 1.8 */ h?: number; /** mesh 를 초록 대신 짙은 회색으로 */ dark?: boolean; /** wall 을 뒤로 기운 옹벽으로: 맨 콘크리트, 팥죽색 칠, 칠이 벗겨진 면(world/lean-wall.ts) */ lean?: 'raw' | 'paint' | 'peel'; /** timber 의 바랜 정도. 적지 않으면 짙은 갈색 */ faded?: boolean; /** timber 의 가로대 대신 세로 살 */ pales?: boolean; /** 난간 밑 턱이 풀밭과 거의 같은 높이 */ low?: boolean }

/** 길 단면 한 토막. look
 *  - joint: 붉은 자전거길 왼쪽에 초록 보행로가 붙고 노란 줄로 나뉜다
 *  - split: 붉은 자전거길만. 보행로는 풀띠 너머에 따로 있다(wayside 의 pave)
 *  - plaza: 광장 바닥(블록) 위로 지난다
 *  - lone: 자전거길만 있다(찻길 옆 등) */
export interface PathDef { from: number; to: number; /** 새재 노면(saejae-road.ts)에서 앞 토막의 바닥 색에서 이 토막의 색으로 서서히 넘어가는 길이(m). 적지 않으면 색이 그 자리에서 바뀐다 */ fade?: number; /** 포장을 다른 곳에서 따로 그린다(이화령: world/saejae-ihwa.ts) */ own?: true; /** 앞 토막과 폭과 줄을 이어 주지 않고 이 자리에서 뚝 끊는다. 참고 자료에서 실제로 끊기는 곳(다리 어귀, 건널목, 찻길로 나가는 곳)에만 쓰고 까닭을 적는다. 적지 않으면 몇 미터에 걸쳐 저절로 이어진다(core/route.ts 의 Profile) */ cut?: string; /** 급히 꺾이는 길: 4m 마다 꺾이는 노선을 부드러운 곡선으로 이어 포장과 줄을 그린다 */ round?: boolean; /** 아스팔트의 낡은 정도(SectionDef.asphalt 를 적은 구간에서만). 적지 않으면 구간의 값 */ asphalt?: import('../world/asphalt').AsphaltAge; /** 그 밝기에 곱하는 값(asphalt 를 적은 구간에서만). 참고 자료의 길이 더 어둡거나 밝을 때 */ shade?: number; /** 가운데 노란 줄이 닳아 흐리다(새재 노면) */ faint?: boolean; /** 누렇게 바랜 노면과, redW 의 왼쪽 갓길도 붉은 토막(새재 161·162번) */ pale?: boolean; redL?: boolean; /** 앞 토막의 폭과 줄에서 옮겨 오는 길이(m) */ ease?: number; /** 길을 따라 길게 간 금. 참고 자료에 보이는 토막에만 적는다 */ crack?: boolean; /** 관을 묻고 길게 다시 메운 짙은 띠의 [왼쪽, 오른쪽] 옆 거리 */ strips?: [number, number][]; /** 포장 왼쪽 끝(음수). 적지 않으면 look 에 맞춘다 */ l?: number; /** 보행로와 자전거길을 나누는 노란 줄의 옆 거리. 기본 -1.5. 둘을 적으면 토막 안에서 앞에서 뒤로 옮겨 간다 */ lane?: number | [number, number]; /** 오가는 자전거 차로를 가르는 줄의 옆 거리. 달리는 사람은 이 줄의 오른쪽 0.8m 를 지킨다. 기본 0(노선) */ mid?: number; /** 토막 끝에서 그 줄이 다음 토막의 자리로 옮겨 가는 길이(m). 적지 않으면 30 */ midOut?: number; /** 포장 오른쪽 끝과 오른쪽 흰 줄의 옆 거리. 기본 1.72, 1.5 */ r?: number; laneR?: number; /** 붉은 길과 초록 보행로를 햇볕에 바랜 갈색 쪽으로, 금을 많이 */ aged?: boolean; /** 붉은 칠이 없는 회색 아스팔트로 다시 깐 곳. 폭과 줄은 look 그대로 두고 바닥색만 회색으로 */ grey?: boolean; look: 'joint' | 'split' | 'plaza' | 'lone'; /** 노면 그림. 적지 않으면 look 에 맞춘다. solid 가운데 줄이 실선, faded·old 바랜 것(점선·실선), pale 연두 보행로, road 회색 아스팔트 */ tone?: 'slab' | 'blush' | /** 밝은 회색 작은 블록(양평 미술관 앞) */ 'namIvory' | 'solid' | 'faded' | 'pale' | 'road' | 'old' | 'joint' | 'split' | 'tile' | 'wave' | /** 보행로 막돌 무늬(짙은·흰 줄눈), 부채꼴, 줄 없는 회색 길, 노란 점선 회색 길 */ 'stone' | 'net' | 'fan' | 'bare' | 'dash' | /** 찻길 옆 붉은 길: 흰 실선 하나로 보행과 자전거를 나눈 길(aged 는 밝은 벽돌색), 밝은 붉은색 횡단, 짙은 아스팔트 */ 'seam' | 'cross' | 'tar' | /** 보행로와 자전거길이 모두 바랜 회갈색 */ 'worn' | /** 광장 바닥 */ 'rose' | 'long' | 'sand' | /** 시천나루 앞뒤 광장의 잔 블록(지점 13, 15, 28) */ 'ash' | 'cream' | 'tawny' | 'ivory' | /** 줄눈 없이 밝은 회색으로 다시 깐 광장 속 길(시천가람터) */ 'plain' | /** 푸른 기가 도는 회색 네모 블록(지점 29) */ 'slate' | /** 왼쪽 누런 회색, 오른쪽 연분홍 블록. 길 가운데에서 갈린다(지점 27) */ 'halves' | /** 남한강: rail 기존 구간과 같은 길, mono 회색, beton 베이지 콘크리트, deep 터널 안, grey 줄 없는 회색, lane 노란 줄을 그은 마을 찻길(world/namhangang-tunnel.ts) */ 'rail' | 'mono' | 'beton' | 'red' | 'deep' | 'grey' | 'lane' | /** 새재: 찻길과 갓길(world/saejae-road.ts) */ SaeTone | /** 붉은 갈색 아스팔트에 노란 가운데 줄, 강변의 벽돌빛 길에 흰 가운데 줄, 하늘색 가장자리 줄, 가운데 노란 줄만, 줄 없는 콘크리트 */ 'rust' | 'river' | 'namBlue' | 'namPlain' | 'namCement' | 'namWorn' | 'namAsh' | /** 여주보 둘레의 밝은 벽돌빛 길(노란 가운데 줄, 오른쪽만 흰 줄), 베이지 콘크리트에 하늘색 가장자리 줄 */ 'brick' | 'brickPlain' | 'sky' | /** 회색 아스팔트에 하늘색 옆 줄, 바랜 붉은 갈색에 흰 가운데 줄 */ 'ashSky' | 'dusk' | /** 바랜 적갈색 자전거길, 노란 가운데 줄의 붉은 칠 구간(world/namhangang-85.ts) */ 'nhFaded' | 'nhCoral' | /** 366번 나무 데크 */ 'nhDeck' | 'nhLevee' | 'nhPale'; /** 왼쪽 가장자리 줄이 노란색(split) */ leftYellow?: boolean; /** 한강 구간의 노면 색과 줄. 있으면 tone 대신 쓴다 */ han?: HanPaint; /** 길과 같은 높이로 평평한 반폭(m): 비탈이나 물가가 가까울 때 */ flatL?: number; flatR?: number; /** 확인한 지점 번호. 없으면 이웃 지점으로 이은 추정 */ seen?: number[] }

/** 뱃길을 건너는 다리의 모양. n 은 vector.json 의 도로 이름, h 는 물에서 상판까지의 높이(m, 어림)
 *  - cable 사장교(주탑 둘), arch 상판 위 아치, vault 상판을 받치는 아치, towers 네모 주탑 두 쌍, girder 색 있는 강상자, haunch 교각 위가 두꺼운 콘크리트 상자(pier 는 길 옆 교각의 옆 거리, round 는 둥근 교각). deck 은 상판만 다른 색(글)이거나 상판 높이를 [노선에서 옆 거리, 물에서 잰 높이] 로 이은 선 */
export interface CanalBridgeDef { n: string; /** 교각 대신 두 옹벽으로 막힌 굴다리: 벽 안쪽 면의 옆 거리 lat, 옹벽이 이어지는 옆 거리 reach, 길에서 상판 밑까지의 높이 clear */ box?: { lat: [number, number]; reach: number; clear: number; /** 길 양옆의 안쪽 벽에 두르는 가로 콘크리트 판의 색. 적지 않으면 매끈한 옹벽과 같다 */ planks?: string }; /** 노선이 이 범위(전체 노선 거리)에서 지나는 다리에만 쓴다. 같은 이름의 고가가 여럿일 때 */ on?: [number, number]; h: number; look: 'cable' | 'arch' | 'vault' | 'towers' | 'girder' | 'plain' | 'haunch'; color?: string; pier?: number; /** 맞은편 교각. 적지 않으면 뱃길 가운데를 두고 마주 세운다 */ pier2?: number; round?: boolean; deck?: string | [number, number][]; /** 사장교 주탑의 자리(옆 거리)와 상판 위 높이, 꼭대기가 옆으로 기운 거리 */ pylons?: { at: number; up: number; lean: number }[]; /** 상판 가운데 선 낮은 판 주탑: 옆 거리와 높이(시천교). off 는 상판 가운데에서 옆으로 옮긴 거리 */ fins?: { at: number; up: number; off?: number }[]; /** 상판을 옆으로 옮기는 거리(m) */ shift?: number; /** 상판 위에 긋는 흰 줄의 자리(가운데에서 옆 거리). 앞의 것은 이은 줄, 뒤의 것은 끊긴 줄 */ lanes?: [number[], number[]]; /** 주탑이 상판 위로 솟은 높이(m). 적으면 주탑을 물가 바깥에 세운다 */ top?: number; /** 상판 폭(m). 위아래 차로가 따로 적힌 다리를 한 장으로 그릴 때 */ w?: number; /** 저절로 세우는 교각을 두지 않는다 */ bare?: boolean; /** haunch: 교각 위와 가운데의 상자 두께, 교각 반지름(m) */ deep?: [number, number, number?]; /** 상판 가장자리의 가는 난간과 가로등. 가로등 사이(m) */ rail?: number; /** 상판 양옆 대신 가운데에 한 줄로 세우는 굵은 아치. off 는 상판 가운데에서 옆 거리(m), feet 는 두 교각 밑동의 자리(노선에서 옆 거리). 차로가 둘로 나뉘어 적힌 다리는 첫 차로에만 세운다 */ mono?: { off: number; feet: [number, number] }; /** vault: 넓은 콘크리트 아치 하나가 상판을 받친다. 아치 두 밑동의 자리(노선에서 옆 거리). 적지 않으면 가는 갈비 두 줄 */ rib?: [number, number]; /** 상판을 둘로 가른다. 진행 방향 왼쪽 상판의 폭(m) */ split?: number; /** 물 쪽으로 둥글게 벌어진 교각의 반지름(m) */ arch?: number; /** haunch: 교각마다 두꺼워지는 여러 칸 강상자. 교각의 자리(노선에서 옆 거리) */ piers?: number[]; /** 상판 높이를 선으로 적었을 때 상판의 색 */ tint?: string; /** 자전거길과 나란한 다리의 상판 높이: [노선 거리, 자전거길에서 잰 높이(m)] 를 이은 선. 적으면 띄우는 규칙 대신 이 높이로 놓고, 이 범위에 든 다리에만 모양을 적용한다. 적지 않은 다리는 그대로다 */ along?: [number, number][]; /** 옹벽 오르막에 이어지는 다리: 자전거길 60m 안에서 상판이 자전거길보다 높은 정도(m)의 가장 낮은 값 */ land?: number; /** 상판을 노선 오른쪽(+)으로 옮기는 거리(m): 지도의 자리가 참고 자료와 어긋날 때. along 과 함께 쓴다 */ nudge?: number; /** 교각을 하나씩 세운다. at 은 노선 거리, r 은 둥근 기둥 반지름. tee 상판 폭만 한 망치꼴 머리보와 점검 발판, knob 기둥 둘레의 짧은 머리보 */ posts?: { at?: number[]; /** 노선 거리 대신 교각 하나의 세계 좌표를 적으면 상판을 따라 앞뒤로 gap(m) 마다 세운다 */ near?: [number, number]; gap?: number; r: number; head: 'tee' | 'knob' }; /** 상판 밑의 모양: beams 는 나란한 들보 수, hull 은 가운데가 두꺼운 상판 */ soffit?: { beams: number; /** 안쪽 들보까지 이 색으로 칠하고 바닥판은 콘크리트로 둔다 */ all?: string } | 'hull'; /** 상판 양쪽 콘크리트 난간벽의 높이(m). 적지 않으면 0.95, 0 이면 두지 않는다 */ curb?: number; /** along 을 적은 다리의 교각: 하나가 선 노선 거리, 간격, 기둥 폭(m) */ pierAt?: [number, number, number]; /** 상자꼴 콘크리트 상판과 네모 기둥(world/box-viaduct.ts) */ boxDeck?: BoxDeck; /** 이 다리는 따로 그리므로 비운다 */ own?: true; }
/** 상자 상판. pier 는 기둥의 [다리를 가로지른 폭, 다리를 따라 잰 길이], at 은 기둥 가운데의 노선 거리, near 는 참고 자료로 푼 기둥 자리(세계 좌표)이고 그 앞뒤로 gap 마다 이어 세운다. 셋째 수는 그 둘레에서 상판을 다리 오른쪽으로 옮길 거리(지도 선이 기둥에서 벗어난 만큼). ribs 는 날개 밑에 갈비살이 있는 토막, lat 은 상판 가운데의 옆 거리를 이은 선(지도 선이 어긋난 토막), clear 는 자전거길을 넘는 자리의 상판 윗면 높이, lamps 는 가로등 간격 */
export interface BoxDeck { pier: [number, number]; at?: number[]; near?: [number, number, number?][]; gap?: number; ribs?: [number, number][]; lat?: [number, number][]; clear?: number; lamps?: number; pipe?: true; drains?: true }

/** 고가 나들목(world/flyover.ts). name 으로 시작하는 이름의 다리를 본선으로 잇고, 이름 없는 고속도로 연결로를 진출입로로 그린다. 높이는 모두 물에서 잰 값 */
export interface FlyoverDef { name: string; color: string; /** 본선 한쪽과 진출입로의 상판 폭 */ w: number; ramp: number; /** 본선 상판의 높이: [세계 좌표 z, 높이] */ deck: [number, number][]; /** 진출입로가 지나는 자리와 높이: [x, z, 높이] */ ramps: [number, number, number][]; /** z 가 이보다 작은 곳은 흰 세로살 난간 */ fence: number; /** 이 이름의 다리만 그린다. 앞의 것은 길 중심선에서 바깥(노선에서 먼 쪽이 아니라 짝 차로의 반대쪽)으로 out m 옮긴다 */ only?: string[]; out?: number; /** 다리 끝에서 이어지는 흙둑: 길 이름 */ bank?: string; /** 난간 높이(m) */ rail?: number }

/** 노선과 나란하지 않은 찻길과 교차로. 좌표는 세계 좌표 [x, z, x, z …] 이고, bands 만 노선 거리와 옆 거리로 적는다 */
export type StreetMat = 'asphalt' | 'walk' | 'grass' | /** 노선과 같은 붉은갈색 자전거길 */ 'bike' | /** 노선 위에 새로 칠한 밝은 붉은 차로 */ 'red' | /** 잿빛 보도블록을 깐 주차장(아라 7.5km) */ 'block';
type Lat = [number, number][];
export interface StreetPlan {
  areas: { m: StreetMat; p: number[]; /** 가운데를 뚫어 둘레와 같은 풀밭을 그대로 보인다(나무 섬) */ hole?: number[] }[]; /** c: g 물받이, w 흰색, y 노란색, r 붉은 자전거 횡단 */ lines: { c: 'w' | 'y' | 'r' | 'g'; w: number; p: number[]; dash?: number[] }[];
  zebra: { q: number[]; n: number; split: boolean }[]; kerbs: number[][]; /** 검은 쇠울타리 */ fence: number[][]; /** 가로대 넷의 나무 난간 */ rails?: number[][];
  /** 땅을 노선 높이로 고르는 자리: [x0, z0, x1, z1, 반폭] */ level: number[][];
  bands?: { m: StreetMat; from: number; to: number; a: Lat; b: Lat }[]; rows?: { /** g 는 턱 옆 콘크리트 물받이, b 는 베이지색 콘크리트 갓길 */ c: 'w' | 'y' | 'g' | 'b' | 'r' | 'kerb'; w: number; from: number; to: number; at: Lat; dash?: number[] }[]; flat?: { from: number; to: number; at: Lat; half: number }[];
  /** 바닥 글자와 화살표: 노선 거리, 옆 거리. back 은 마주 오는 차로 */ marks?: { k: 'left' | 'straight' | 'right' | 'yield'; s: number; lat: number; back?: boolean }[];
  /** 노선 거리와 옆 거리로 적는 것들: 바닥, 곧은 줄(줄마다 [거리, 옆 거리, 거리, 옆 거리]), 건널목 */ fields?: { m: StreetMat; p: Lat }[]; bars?: { c: 'w' | 'y' | 'r'; w: number; l: [number, number, number, number][] }[]; cross?: { q: [Lat[0], Lat[0], Lat[0], Lat[0]]; n: number; split: boolean }[];
  /** 길 위로 팔을 뻗은 표지와 신호. p 는 기둥 자리, dir 은 보는 사람이 바라보는 쪽, arm 은 팔 길이(음수는 왼쪽) */ gantry?: { k: 'sign7' | 'sign8' | 'signal' | 'signal-back' | /** 갈림길 안내 */ 'turn' | /** 200m 앞 예고 */ 'ahead'; p: number[]; dir: number[]; arm: number; /** 신호 옆의 좌회전 표지를 뺀다 */ bare?: true; /** 안쪽에 하나 더 단 신호의 자리(기둥에서 잰 거리) */ more?: number; /** 팔 밑에 단 파란 길 이름판(이름, 영문) */ plate?: [string, string]; /** 기둥에 단 보행 신호 */ walk?: true; /** 길 이름과 영문, 팔 아래에 단 작은 교차로 이름 */ road?: [string, string, string]; /** 앞면 윗칸 둘. '정서진' 은 갈색, 나머지는 초록 */ top?: [string, string]; /** 뒷면 윗칸 둘(화살표가 오른쪽을 본다) */ back?: [string, string] }[];
  /** 찻길 가로등(10m): 세계 좌표와 팔이 뻗는 방위 */ lamps?: number[][]; /** 따로 선 보행 신호: 세계 좌표와 등이 보는 방위 */ walks?: number[][]; /** 전봇대: 세계 좌표와 높이 */ poles?: [number, number, number][]; /** 전깃줄: 두 끝 [x, z, 높이, x, z, 높이, 처짐, 굵기] */ wires?: number[][];
}

/** 멀리 보이는 고층 건물(world/towers.ts): 세계 좌표 윤곽, 물에서 잰 높이 */
export interface TowerDef { p: number[]; h: number; tone?: string }
export interface SectionDef {
  towers?: TowerDef[];
  flyover?: FlyoverDef; /** 그 밖에 높이를 재어 그리는 고가 */ overpass?: FlyoverDef;
  /** 한강 구간의 길가 시설과 큰 다리(world/hangang.ts) */
  hangang?: HangangDef;
  /** 메타세쿼이아 한 그루씩 [노선 거리, 옆 거리, 키 m, 굵기](world/redwood.ts) */ redwoods?: [number, number, number, number?][];
  streets?: StreetPlan; /** 다른 조각의 찻길: [처음, 끝, 그림]. 조각 안에 통째로 드는 것만 그린다 */ streetsAt?: [number, number, StreetPlan][]; /** 노선을 곡선으로 이을 범위(4의 배수). 자료의 점이 성겨 꺾여 보이는 모퉁이 */ bends?: [number, number][];
  /** 60m 가 안 되는 이웃 찻길 다리도 그린다(적지 않으면 비워 둔다) */
  shortBridges?: boolean;
  /** 줄을 따로 적지 않은 큰 도로 다리의 상판에 차로 줄을 긋는다 */
  deckLines?: true;
  /** 지도보다 긴 다리: 이름과 양 끝에서 더 뻗는 길이(m) */
  deckReach?: Record<string, number>;
  /** 철도가 땅 위를 달린다(고가는 vector.json 의 다리 표시만 따른다). 적지 않으면 가장 긴 노선을 고가로 만든다 */
  railOnGround?: boolean;
  /** 전차선이 없는 옛 철길 [처음, 끝](북한강의 폐선된 경춘선). 기둥과 줄을 두지 않는다 */
  railPlain?: [number, number][];
  /** 여기까지만 달릴 수 있다(노선 거리 m). 그 뒤의 조각은 받지 않는다 */
  until?: number;
  /** 중앙선을 OSM 의 다리 표시대로 땅 위와 다리로 나눠 그린다(남한강 긴 노선) */
  railway?: boolean;
  /** 화면에 드는 나무와 그림자만 따로 담고, 길에서 먼 땅을 성기게 엮어 삼각형을 아낀다(남한강) */
  thrifty?: boolean;
  /** 멀리 드리우는 나무 그림자만 굽은 잎 판을 평평하게 펴서(삼각형 4→2) 그린다. 화면에 보이는 나무와 가까운 그림자는 그대로다(새재) */
  flatShade?: true;
  /** 길가에 억새와 갈대처럼 키 큰 풀을 심지 않는다(참고 자료의 길가가 칡과 덤불인 노선) */
  noReeds?: boolean;
  /** 이름과 등급('이름|등급')으로 정한 다리의 상판 폭(m). 적으면 좁은 보행 다리도 그린다 */
  deckWidths?: Record<string, number>;
  /** 밑면이 짙은 갈색 철제 보인 고가의 이름 */
  steelDecks?: string[];
  /** 그 철제 보의 색이 다른 다리(노선 거리) */
  /** 강판 거더(steelDecks) 다리의 교각을 팔이 비스듬한 외기둥으로 세우는 노선 범위 */
  slantPiers?: [number, number][];
  deckPaint?: { from: number; to: number; color: string }[];
  /** 지형표에 없는 작은 물길: 물 높이와 테두리(월드 좌표 x, z). fill 이면 물길이 아니라 땅으로 메운다. pool 이면 댐이나 보 위의 높은 물, cut 이면 물 없이 땅만 level 까지 깎는다 */
  streams?: { level: number; fill?: boolean; pool?: boolean; cut?: boolean; p: [number, number][] }[];
  /** 참고 자료와 다르게 적힌 땅의 쓰임(지형표의 15m 칸)을 바로잡는다: 숲이 아닌 칸과 숲인 칸의 [x, z, x, z …] */
  /** 고도 자료가 뭉갠 찻길 어귀의 바닥을 한 판으로 고른다. p 테두리(월드 x, z …), 안쪽 높이는 o 에서 앞(t)의 오른쪽으로 잰 u 의 꺾은선 line 에, 앞으로 rise[0] 을 넘은 만큼 rise[1] 의 비탈을 u 가 -rise[2] 로 갈수록 더한 값. 밖으로 fade m 에 걸쳐 원래 땅에 잇는다 */
  /** c 가 있으면 그 줄기 [x, z, 높이 …] 에서 가장 가까운 점의 높이로 고른다(넓은 찻길과 주차장) */
  /** 찻길 높이를 정하는 선 [x, 높이, z, …]. 이 선에서 8m 안의 찻길은 고도 자료 대신 이 높이를 따른다 */
  roadLevels?: number[][];
  tilts?: ({ p: number[]; fade: number; /** 옹벽으로 받친 마당: 자전거길 비탈이나 다리 밑으로도 깎지 않는다 */ bank?: boolean } & ({ o: [number, number]; t: [number, number]; line: [number, number][]; rise: [number, number, number] } | { c: number[] }))[];
  /** 이 z 보다 남쪽의 숲 바닥은 마른 낙엽 대신 그늘진 풀과 떨기 빛으로 칠한다(여름 참고 자료) */
  undergrowth?: number;
  /** 위성 영상에서 허옇게 뜬 맨흙과 모래밭의 색: 밝기에 곱하는 [빨, 초, 파] */
  loam?: [number, number, number];
  recover?: { open: number[]; wood: number[] };
  /** 참고 자료에서 다시 잰 물가. edge 는 [전체 노선 거리, 물가의 옆 거리(오른쪽 +)], from 에서 물가까지는 갈대밭 */
  banks?: { level: number; from: number; edge: [number, number][] }[];
  /** 남한강 길가의 옹벽·측구·가로등·논 */
  /** 색을 바꾸지 않을 이웃 구간의 노선 점 [x, z, x, z …]. 있으면 여기서 먼 풀과 나무를 짙게 하고, 포장 위 낙엽을 뺀다 */
  soft?: number[];
  /** 입체로 그리는 거리(90m)의 숲 나무를 심는 비율과, 잎 색에 곱하는 값 */
  woodland?: { near: number; tint: [number, number, number] };
  works?: import('../world/namhangang-works').WorkDef[];
  /** 길을 높이 건너는 철길 고가(railway). 이 범위 가까이를 지나는 다리 토막을 up 만큼 들어 올린다. 양 끝 120m 에서 땅 높이로 잇는다 */
  railLift?: { from: number; to: number; up: number; /** 둥근 기둥과 넓은 머리 */ round?: boolean; /** 땅 위 선로도 함께 들어 올려 흙 둑에 얹는다. 길을 건너는 자리에서 40m 까지는 같은 높이, 그 뒤 260m 까지 내려온다 */ bank?: boolean }[];
  /** railway 의 고가가 길을 높이 넘는 자리: at [x, z] 둘레 reach(m) 안에서 선로를 해발 y(m) 까지 올린다. arch 는 상판 위 흰 아치로, at 에서 to 쪽으로 from(m) 떨어진 곳부터 span 만큼 */
  railLevel?: { at: [number, number]; y: number; reach: number; arch?: { to: [number, number]; from: number; span: number; rise: number } };
  /** 회갈색 갯벌로 칠할 낮은 땅: 가운데 [x, z], 반지름, 물에서 잰 높이(m) */
  mudflat?: { at: [number, number]; r: number; top: number };
  /** 전봇대가 없는 것으로 확인한 범위(노선 거리) */
  noPoles?: [number, number][];
  /** 찻길 가드레일이 참고 자료에 없는 범위 */
  noGuard?: [number, number][];
  /** 지도에만 있는 정자를 두지 않을 구간 */
  noGazebo?: [number, number][];
  /** 지도에는 있으나 최근 참고 자료에 없는 길 가운데의 봉을 세우지 않을 범위 */
  noBollard?: [number, number][];
  /** 추정으로 세우는 찻길 가드레일을 두지 않는 범위(노선 거리): 난간을 참고 자료로 낱낱이 적은 곳 */
  noGuards?: [number, number][];
  /** 길섶에 저절로 채우는 덤불을 두지 않는 범위(노선 거리): 짧게 깎은 풀이나 낱낱이 적은 곳 */
  noThicket?: [number, number][];
  /** 길섶과 비탈의 풀잎을 줄이는 범위와 배율: [처음, 끝, 배율]. 억새처럼 긴 잎은 두지 않는다 */
  turf?: [number, number, number][];
  /** 나무 높이 자료에 빠진 나무 자리(5m 칸): [나무 키, 칸의 서쪽 x, 북쪽 z 처음, 끝 …] 세계 좌표 */
  /** 물가 평지의 숲을 숲 면 없이 나무로만 세운다: [물 위 높이(m), 끝 거리(m)] */ lowWoods?: [number, number];
  treeCells?: [number, number, ...number[]][];
  /** 자료 없이 어림으로 세우는 길가 나무를 두지 않는 범위(노선 거리): 참고 자료를 보고 낱낱이 적은 곳 */
  /** 셋째 값은 숲 나무까지 비우는 옆 거리(m, 기본 45): 길가에 심은 줄에 가려 보이지 않는 나무를 덜어 낸다 */
  /** 숲을 세우지 않는 네모 [처음 m, 끝 m, 옆 거리, 옆 거리]. 지도에는 숲이지만 참고 자료에서 밭, 과수원, 온실인 곳 */ noWood?: [number, number, number, number][];
  noLone?: ([number, number] | [number, number, number])[];
  /** 위성 나무 높이 자료가 있어도 숲 나무와 덤불을 두지 않는 자리: [처음, 끝, 옆 거리 안쪽, 바깥쪽](+오른쪽, -왼쪽). 참고 자료에서 강이나 빈 터가 보이는 곳 */
  noForest?: [number, number, number, number][];
  /** 물 건너 둑에 둥근 덤불을 흩뿌리지 않는 범위(노선 거리) */
  noScrub?: [number, number, /** 양쪽 모두. 물가 14m 안만 남긴다 */ true?][];
  /** 숲이 아닌 먼 비탈의 떨기: [시작, 끝, 비탈 아래쪽 옆거리, 나무를 찾아 볼 가장 먼 옆거리, 몫 0~1]. 왼쪽이 음수. 보이는 꼭대기 밑에 이어진 띠를 두고 아래로는 드물게 흩는다. 늘 그림(삼각형 2개)으로만 그리고, 그 능선의 나무를 조금 밝힌다. 여섯째 값이 참이면 띠가 아니라 두 옆거리 사이를 모두 덮고 나무 색은 그대로 둔다 */
  brush?: [number, number, number, number, number, boolean?][];
  /** 나무를 남기는 숲 면의 급비탈에 떨기 그림을 더 촘촘히 얹는다 */
  steepBrush?: true;
  /** 숲 면 속에 묻힌 나무 그림을 면 위로 올리는 범위(노선 거리). 급비탈에서 면이 맨 바위처럼 보이는 곳 */
  liftWoods?: [number, number][];
  /** 다리의 콘크리트를 거푸집 이음만 옅은 회색으로 그린다 */
  greyConcrete?: true;
  /** 이보다 먼(m) 떨기 그림은 그리지 않는다. 적지 않으면 모두 그린다 */
  brushFar?: number;
  /** 이 거리(m)보다 먼 나무 그림은 절반만 그린다. 숲 면(canopy)을 깐 노선이나, 멀리서 나무가 겹쳐 서는 노선에서 쓴다 */
  woodsThin?: number;
  /** 앞줄에 가려 잘 안 보이는 숲: [시작, 끝, 옆거리 작은 쪽, 큰 쪽]. 이 안의 숲 나무는 가까워도 그림(삼각형 2개)으로 그린다. 왼쪽이 음수 */
  flatWoods?: [number, number, number, number][];
  /** 숲 덩어리(world/canopy.ts)와 숲 나무를 두지 않을 네모 [x0, x1, z0, z1](세상 좌표): 지도에 없는 새 건물, 참고 자료에 없는 숲 */
  noWoods?: [number, number, number, number][];
  /** 이 거리의 길에서 130m 안에서는 숲 면을 깔지 않고 나무만 둔다. 7.5m 칸으로 짠 작은 숲 덩어리의 가장자리가 네모로 잘려 보이는 평지에 쓴다 */
  looseWoods?: [number, number][];
  /** 지도와 나무 높이 자료에 빠진 숲 [x0, x1, z0, z1](세상 좌표). 참고 자료에서 확인한 자리만 적는다. 키는 10m 로 어림 */
  moreWoods?: [number, number, number, number][];
  /** 왼쪽 물가 줄의 옆 거리. 지도의 물 윤곽이 참고 자료보다 멀 때 당긴다(world/bank.ts) */
  /** lat 은 둘을 적으면 처음에서 끝으로 옮겨 가고, 음수면 왼쪽 물가, 양수면 오른쪽 물가다 */
  /** 댐 위쪽처럼 한 조각 안에서 더 높은 물 */
  pool?: { level: number };
  /** 노선에서 떨어진 광장의 땅: 다각형([노선 거리, 옆 거리]) 안을 길 높이에서 dy 만큼 옮긴 평지로 한다. dy 는 하나이거나 [노선 거리, 높이] 로 이은 비탈 */ yards?: { from: number; to: number; poly: [number, number][]; dy: number | [number, number][]; /** 땅 그물(2.5m 칸)만 이 안에서 낮춘다. 계단 위로 땅이 비어져 나오지 않게 */ sunk?: [number, number][] }[];
  bank?: { from: number; to: number; lat: number | [number, number]; /** 건너편 물가의 옆 거리(부호 없이). 이보다 먼 물은 낮은 둔치로 메운다 */ far?: number | [number, number]; /** 이 선 안쪽의 지도 물을 땅으로 메운다. 값이 수면 위 둔치의 높이(m)면 그 높이로 편다 */ fill?: number | boolean }[];
  /** 지도 자료에 없거나 강 수면보다 높은 못. pts 는 못 가장자리의 [거리, 옆 거리], y 는 수면 높이(m). 땅을 그 아래로 파고 물판을 따로 깐다(world/bank.ts, world/saejae-ponds.ts) */
  ponds?: { pts: [number, number][]; y: number }[];
  /** 공장과 창고를 골판 벽으로 그린다 */
  sheds?: boolean;
  /** 노선이 끝난 뒤의 거리에 적은 나무와 덤불도 노선을 곧게 늘여 심는다 */ past?: boolean;
  /** 이름 없는 건물의 벽을 갈색 대신 흰빛과 옅은 회색으로 칠한다 */
  paleWalls?: boolean;
  /** 노선을 옆으로 조금 옮기는 자리: [노선 거리, 옮길 거리(오른쪽 +)] 를 이은 곡선. 거리는 그대로 둔다(sections/adjust.ts) */
  nudge?: ([number, number][] | /** 지도에는 다리지만 흙 위에 놓인 범위 */ { land: number; to: number } | /** 다시 딴 선. 고른 간격의 [x, z] */ { from: number; to: number; p: [number, number][]; /** 이 범위 안의 다리를 옮길 자리 */ bridge?: [number, number] } | /** 4m 점을 이 자리(x, z)로 바꾼다. from 은 첫 점의 거리 */ { from: number; p: number[] })[];
  /** 길 높이를 사진에서 잰 값으로 바꾸는 자리: [노선 거리, 해발 m] 를 이은 선. 처음과 끝은 원래 높이에 잇는다(값을 쓰지 않는다)(sections/adjust.ts) */
  grades?: [number, number][][];
  /** 이포보의 물 넘는 선(월드 좌표 x, z, 서→동). 이 선의 남쪽만 높은 물로 채운다 */
  crest?: [number, number][];
  /** 보가 여럿인 노선: 조각을 불러올 때 그 조각 안에 있는 것 하나를 골라 crest 로 쓴다 */
  crests?: [number, number][][];
  /** 노선 전체를 만든 뒤 한 번 부른다(길이 자기 위를 넘는 자리에서 위아래를 가리는 데 쓴다) */
  onRoute?: (route: import('../core/route').Route) => void;
  /** 노선의 높이만 고치는 자리: 다리 밑으로 내려가는 곳처럼 땅 자료가 놓친 데. from~to 는 dy(m)만큼 옮기고 앞뒤 ramp(m)로 잇는다 */
  dips?: { from: number; to: number; dy: number; ramp: number }[];
  /** 노선 자료에 다리로 적히지 않은 작은 다리의 [처음, 끝] */
  spans?: [number, number][];
  /** 밭과 농로를 그려진 땅 위에 얹을 범위. 고도 자료의 턱 때문에 농로가 땅에 묻히는 곳에 적는다 */
  liftPaving?: [number, number][];
  /** 따로 그린 찻길과 겹치는 OSM 도로를 뺄 범위: 이름과 옆 거리 */
  /** 풀과 나무를 두지 않는 바닥. 지도 좌표 [x, z] 를 잇는 도형 */
  clear?: [number, number][][];
  /** 지도에 두 갈래로 나뉜 4차로를 이어 한 면으로 깐다: 이름, 폭(core/road-width 의 dual, dual_s), 가운데 선(x, z 가 번갈아 든 줄) */
  dual?: { n: string; k: string; p: number[]; /** 땅만 고르고 포장은 깔지 않는다. 포장과 줄은 구간의 파일이 따로 그린다 */ own?: boolean }[];
  /** 지도에 다리로 적혀 있으나 실제로는 땅 위인 찻길: 그 줄의 첫 점 [x, z]. 땅에 깐다 */
  groundRoads?: [number, number][];
  /** 노선 자료의 다리 가운데 실제로는 땅인 토막 */
  ashore?: [number, number][];
  dropRoads?: { from: number; to: number; lat: [number, number]; names: string[]; /** 빼지 않고 표시만 한다: 땅 고르기와 심지 않을 자리에는 쓰고, 포장은 구간의 파일이 따로 그린다. 이 범위의 작은 물길은 뺀다 */ own?: boolean; /** 이 범위에서 노선을 건너는 다리를 통째로 뺀다 */ cross?: boolean; /** 빼지 않고 옆으로 옮긴다: [노선 거리, 옮길 거리(오른쪽 +)]. 지도의 찻길 자리가 참고 자료와 다를 때 쓴다 */ move?: [number, number][]; /** 큰길(자동차 전용, 간선과 그 진입로)은 lat 을 다 비우지 않고, 길 가운데가 노선에서 (길의 반폭 + 이 값) 안에 든 토막만 뺀다 */ big?: number; /** 노선에서 찾는 거리(m). 기본 60. 넓은 공원에 적고, names 에 '주차장' 을 넣으면 지도의 주차장 바닥도 뺀다 */ reach?: number; /** 노선 거리 대신 월드 좌표의 네모 [x0, z0, x1, z1] 로 범위를 적는다 */ box?: number[] }[];
  /** 노선 옆 찻길의 꼴: 이 이름의 지도 찻길을 spans(노선 거리)에서 노란 두 줄, 노란 끝줄, 베이지 길섶으로 칠한다. rails 는 난간을 세우는 [부터, 까지, 쪽(노선에서 먼 쪽 1, 가까운 쪽 -1)] 이고, 그 구간의 이 찻길에는 어림 난간을 두지 않는다 */
  roadTrim?: { name: string; spans: [number, number][]; rails: [number, number, 1 | -1][] };
  /** 물가 돌벽 띠: 지도 좌표 x 의 범위와 물에서 잰 높이(m) */
  revet?: { x: [number, number]; h: number };
  /** 물 건너 깎아 낸 비탈의 바위와 마른 풀: 지도 좌표 x 의 범위, 이 선(z = a + b x)보다 북쪽만 칠한다 */
  crag?: { x: [number, number]; z: [number, number] };
  /** 높이를 잰 철도 고가: 지도 좌표 x 의 범위, 물에서 잰 높이(m), 교각의 옆 거리, 교각 쪽으로 두꺼워지는 상자형 */
  railSpan?: { x: [number, number]; h: number; piers: number[] };
  /** 회색 길을 자갈 알과 금, 때운 자국이 있는 아스팔트로 그린다(world/asphalt.ts). 토막마다 다르면 PathDef.asphalt. 적지 않으면 예전 노면 */
  asphalt?: import('../world/asphalt').AsphaltAge;
  /** 'cherry-tree' 를 줄기가 검고 낮게 갈라져 넓게 벌어진 늙은 벚나무로 그린다. 적지 않으면 예전 벚나무 */
  cherry?: 'old';
  /** evenWoods 를 켠 구간에서 40~140m 부터 숲의 밝기를 곱하는 값. 산자락이 길 가까이 선 뿌연 날의 참고 자료에 맞춘다. 적지 않으면 1. 자리마다 다르면 [노선 거리, 값] 을 이어 적는다(모든 값이 1 보다 커야 한다) */
  woodsLift?: number | [number, number][];
  /** 산을 덮은 숲을 이어진 면으로 그린다(world/canopy.ts). 노선 전체이거나 [처음, 끝] 의 묶음.
   *  셋째 값(0~1)을 적으면 면을 나무 키보다 낮추고 그 위에 나무를 이만큼 남긴다: 가까운 산자락(50~600m)이 잎으로 보인다. 0.8 쯤 */
  canopy?: true | [number, number, number?][];
  /** 물빛을 고르는 범위(노선 거리): 탁한 짙은 녹색(green), 산그늘의 검은 회녹색(dark), 회갈색 잔물결(murky). 적지 않은 곳은 원래 푸른색(world/water.ts) */
  water?: [number, number, 'green' | 'dark' | 'murky' | 'murk' | 'azure'][];
  /** 이름으로 모양을 정한 도로교 */
  bridges?: CanalBridgeDef[];
  /** 나뭇잎과 풀의 계절. 적지 않으면 가을 */
  season?: 'summer' | 'autumn';
  /** 잔디와 풀잎 색에 곱하는 값: [처음, 끝, 선형 RGB]. 참고 자료와 견주어 맞춘 구간에만 적는다 */
  /** 넷째 값은 이 색을 입히는 옆 거리(m, 기본 90). 적으면 먼 땅의 위성 영상에도 입힌다 */
  lawn?: [number, number, [number, number, number], (number | undefined)?, /** 처음에 서서히 짙어지는 길이(m) */ number?, /** 옆 거리 범위. 없으면 양쪽 모두 */ [number, number]?][];
  /** 맑은 가을 공기: 안개를 줄이고 하늘과 물을 파랗게, 아스팔트를 푸른 기가 도는 회색으로 둔다. 적지 않으면 뿌연 여름 하늘 */
  air?: 'clear';
  /** 이어지는 노선과 하늘빛이 서서히 바뀌게 하는 자리: [거리(m), 맑기 0 뿌연 여름~1 맑음]. 사이는 고르게 잇고 바깥은 끝 값을 쓴다 */
  airAt?: [number, number][];
  /** 여름빛 숲에 섞는 노란 잎 나무의 비율(0~1). 10월 참고 자료처럼 짙은 초록에 노란 나무가 조금 섞인 때 */
  turning?: number;
  /** turning 을 거리마다 달리한다: [시작, 끝, 몫]. 이어 받는 조각의 가운데가 드는 값을 그 조각 전체에 쓴다 */
  turns?: [number, number, number][];
  /** OSM 의 비닐하우스(greenhouse)를 벽 있는 건물 대신 하얀 비닐 터널로 그린다 */
  vinyl?: boolean;
  /** OSM 건물의 층수를 고쳐 적는 자리 [노선 거리, 옆 거리, 층]. 지도에 층수가 없어 어림이 참고 자료보다 높을 때만 쓴다 */
  levels?: [number, number, number][];
  /** 길가의 낱낱 모습(참고 자료로 확인한 자리와 그 사이의 추정) */
  wayside?: WaysideDef[];
  /** 길 옆에 남은 옛 선로. lat 은 [노선 거리, 옆 거리] 를 이은 선, carriage 는 객차의 가운데 */
  oldTrack?: { from: number; to: number; lat: [number, number][]; carriage: number; /** 선로가 보이지 않는 범위 */ gaps?: [number, number][] };
  relief?: ReliefDef[];
  /** 참고 자료에서 사라진 길가 시설(vector.json 의 spots): 자리 [x, z]. 3m 안의 것을 뺀다 */
  dropSpots?: [number, number][];
  /** 고도 자료(2000년)에 없는 언덕: 더할 높이(0.1m)의 네모 칸. 세계 좌표 */
  mounds?: { x0: number; z0: number; cell: number; w: number; d: number[] }[];
  /** 길 단면: 어느 쪽에 보행로와 난간이 있는지. 적지 않은 곳은 남한강 모양 */
  paths?: PathDef[];
  /** 보도에서 횡단보도로 꺾는 것처럼 직각에 가까운 모퉁이 [처음, 끝]. 손을 놓았을 때 가까이 보고 돈다 */
  corners?: [number, number][];
  /** 회전교차로. 거꾸로 달릴 때 반대편 호로 돌게 한다 */
  rings?: { x: number; z: number; r: number; from: number; to: number }[];
  /** 옆에 따로 놓인 찻길과 주차장의 [시작, 끝, 낡은 정도]. 적지 않은 자리는 옆 자전거길의 값을 따른다. asphalt 를 적은 구간에서만 */
  asphaltSides?: [number, number, import('../world/asphalt').AsphaltAge][];
  /** 자연 숲의 나무를 길에서 이 거리(m)부터 가벼운 그림으로만 그리는 자리 [시작, 끝, 거리]. 손으로 심은 앞줄 뒤에 숲을 바짝 붙일 때 쓴다. 적지 않은 곳은 36m */
  backWoods?: [number, number, number][];
  /** 아스팔트에 네모나게 때운 자국을 저절로 두지 않는다. 참고 자료에 보이는 자국은 따로 적는다 */
  noPatch?: boolean;
  /** 따로 만든 모형과 겹쳐 뺄 OSM 건물 자리 [노선 거리, 옆 거리] */
  hideBuildings?: [number, number][];
  /** 지도에 높이가 없는 건물의 층수와 벽 색. at 은 윤곽 꼭짓점을 평균한 자리(세계 좌표) */
  buildingLooks?: { at: [number, number]; l: number; c: string; roof?: string }[];
  /** 바닥 그림을 더 두는 자리 */
  marks?: number[];
  /** 먼 숲을 고르게(0~1). 멀어질수록 나무 한 그루의 짙은 그늘을 줄이고 산비탈의 밝고 어두움을 보인다 */
  evenWoods?: number;
  /** 터널 이름마다의 모습. 자리는 route.json 에 있고 불러올 때 tunnels 에 합친다 */
  tunnelLook?: Record<string, Omit<TunnelDef, 'from' | 'to' | 'name'>>;
  tunnels?: TunnelDef[];
  /** 이웃 조각의 길을 덧그리는 정의: 길과 길가만 만들고 찻길은 만들지 않는다 */
  tail?: boolean;
  /** 찻길을 함께 쓰는 노선: 어림으로 세우는 전봇대와 가드레일을 넓은 포장 밖에만 둔다 */
  onRoad?: boolean;
  id: string;
  title: string;
  subtitle: string;
  dataPath: string;
  startLabel: string;
  endLabel: string;
  /** 조각으로 나눠 불러오는 긴 노선. dataPath 에 route.json 과 p1, p2 … 가 있다 */
  long?: boolean;
  /** 처음 출발할 지점(노선 거리 m) */
  startS: number;
  /** 달리는 중 짧은 글을 읽어 올 가이드 파일과, 가이드의 어림 자리 대신 쓸 노선 거리(m) */
  guide?: string;
  /** 산 이름표로 띄울 봉우리 */
  peaks?: string[];
  pois: PoiDef[];
  farLabels: FarLabelDef[];
  landmarks: LandmarkDef[];
  bridgeStyles: BridgeStyleDef[];
  /** 포장과 다리를 블렌더 모형이 맡아 띠로 그리지 않는 끝 구간(노선 거리 m): 하굿둑 */
  modelled?: { from: number; to: number };
  /** 아스팔트가 아닌 포장과 횡단보도(노선 거리 m). 근거는 OSM 태그 */
  surfaces?: { from: number; to: number; kind: 'block' | 'wood' | 'brick' | 'concrete' | 'paver'; /** 나무 바닥에 곱하는 색 */ color?: string }[];
  crossings?: { from: number; to: number }[];
  /** 가장자리 줄이 파란 구간과 흰 줄무늬 횡단보도 자리(노선 거리 m) */
  blueEdge?: { from: number; to: number; zebra: number[] }[];
  /** 자전거 차로가 붉은 구간 */
  redPave?: { from: number; to: number }[];
  /** 난간: border 앞은 가로대 6줄, 뒤는 판 난간. known 은 사진으로 확인한 범위이고 나머지는 물가와 비탈에 추정해 둔다 */
  fences?: { border: number; known: FenceDef[] };
  railBridge?: RailBridgeDef;
  /** 높이를 잰 철도 고가(railway 노선): 노선 거리 범위에서 가장 가까운 선로 다리의 높이(해발 m), 상자 두께, 둥근 기둥 한 쌍의 자리 [노선 거리, 옆 거리] 와 간격(m) */
  /** 상판 밑에 색칠한 강철 들보를 단 철도 다리(노선 거리 범위, 색). lift 는 다리 가운데를 더 올리는 높이(m) */
  /** top 은 노선을 넘는 자리에서 자전거길부터 상판까지의 높이(m). 다리 밖은 1m 에 2cm 씩 낮추고 둑을 쌓는다. box 는 선로마다 상자꼴 들보 하나 */
/** 노선을 비스듬히 넘는 곧은 철교 [처음, 끝] 노선 거리: 두 선로를 바깥으로 밀지 않는다. 밀면 상판이 꺾인다 */
  railStraight?: [number, number][];
  railGirders?: { from: number; to: number; color: string; /** 콘크리트 고가: 네모 기둥 대신 머리가 나팔처럼 벌어진 기둥을 gap(m) 마다 두 선로 가운데에 세운다. first 는 첫 기둥의 노선 거리, twin 은 기둥 둘을 나란히 세우는 범위 */ flare?: { gap: number; first: number; twin?: [number, number][]; /** 상판 높이 [노선 거리, 길에서 잰 높이 m]. 처음과 끝 150m 는 본디 높이에서 이어진다 */ top?: [number, number][] }; lift?: number; top?: number; box?: true; /** 구운천 위의 트러스 세 칸(world/bukhangang-truss.ts) */ truss?: true; /** 다리를 노선 앞쪽으로 옮기는 거리(m). 가운데에서 90m 떨어지며 0 이 된다 */ shift?: number; /** 교각을 세우지 않는 아치 자리 [노선 거리, 옆 거리, 반지름 m] */ arch?: [number, number, number]; /** 노선을 넘는 다리: 두 선로를 바깥으로 밀지 않는다 */ cross?: true; /** 상판으로 올라가는 둑 대신 콘크리트 막이벽 */ wall?: true; /** 색칠한 나팔꼴 외기둥 [노선 거리, 옆 거리, 색] */ piers?: [number, number, string, /** 머리가 둥글게 퍼지는 굵은 기둥 */ true?][]; /** 이 거리(m) 안의 선로까지 본다. 적지 않으면 400 */ reach?: number; /** 아치 [가운데 x, z, 길이, 상판에서 오른 높이 m] */ bow?: [number, number, number, number] }[];
  /** 지도의 선로 가운데 따로 그리는 토막: 이 점(세계 좌표)에서 시작하는 선로는 여기서 그리지 않는다 */
  ownRails?: [number, number][];
  railHigh?: { from: number; to: number; y: number; deep: number; pier: [number, number]; gap: number };
}

/** 터널 하나(노선 거리 m). look 은 조명과 벽: glow 낮은 벽 턱 아래 노란 조명, bulb 천장 가운데 조명. ribs 는 입구에서 잰 강판 테두리 자리 */
export interface TunnelDef { from: number; to: number; name?: string; look?: 'glow' | 'bulb' | 'tray'; /** 천장에 붙인 강판 띠: 입구에서의 거리, 노선 방향 너비, 어느 쪽 절반만 있는지 */ ribs?: { at: number; len: number; half?: 1 | -1 }[]; /** 벽의 패인 자리 */ niches?: { at: number; side: 1 | -1; w: number }[]; /** tray: 매끈하게 바른 벽 [터널 입구부터 처음, 끝, 쪽, 아래, 위] */ plaster?: [number, number, -1 | 1, number, number][]; /** tray: 한 겹 안으로 덧댄 밝은 콘크리트 구간 */ lining?: [number, number]; /** tray: 매끈한 벽에 누런 나트륨등(색현터널) */ warm?: true }

export interface RoadData { k: string; b: 0 | 1; n: string; l: number; p: number[]; /** 구간의 파일이 따로 그리는 길(SectionDef.dropRoads 의 own) */ own?: boolean; /** 한 방향 찻길(한강 자료에만 적었다). 포장 폭과 줄을 차로 수 l 에 맞춘다 */ o?: 1; /** 점마다 적은 땅 높이(m). 빈 자리는 고도 자료를 따른다 */ h?: (number | undefined)[] }
/** p 는 [x, 높이, z] 의 나열, wet 은 물 위를 지나는 길이(m) */
export interface SpanData { n: string; w: number; rail: 0 | 1; x: number | null; wet: number; m: 0 | 1; p: number[]; /** 찻길 상판의 차로 수. o 는 한 방향 */ l?: number; o?: 1; /** 땅으로 내려가는 옹벽 비탈인 점의 수 [처음 쪽, 끝 쪽]. 양옆을 벽으로 막고 교각을 두지 않는다 */ f?: [number, number]; /** 이 끝에 이어진 찻길을 상판 높이까지 올린다. 1 처음, 2 끝, 3 둘 다 */ t?: 1 | 2 | 3 }
export interface RailData { b?: 0 | 1; t?: 0 | 1; platform?: 1; p: number[] }
export interface BuildingData { l: number; k: string; n: string; p: number[] }
export interface AreaData { k: 'wood' | 'farm' | 'urban' | 'park' | 'pitch' | 'wet'; r: number[][] }

/** scripts/prepare_data.py 가 만드는 vector.json */
export interface SectionVector {
  license: string;
  osmTimestamp: string;
  origin: [number, number];
  grid: { x0: number; z0: number; cell: number; w: number; h: number };
  waterLevel: number;
  /** 댐 아래 골짜기처럼 수면보다 낮은 땅이 든 조각. 물에서 먼 곳에는 수면을 그리지 않는다 */
  gorge?: 1;
  /** 이 조각에 함께 보이는 더 높은 물(이포보 위) */
  pool?: number;
  /** 긴 노선의 조각에는 없다(route.json 에 전체가 들어 있다) */
  route?: { p: number[]; bridge: number[] };
  roads: RoadData[];
  rails: RailData[];
  buildings: BuildingData[];
  areas: AreaData[];
  streams: number[][];
  /** 높이까지 풀어 둔 다리와 고가(scripts/prepare_hangang.py). x 는 노선을 넘는 거리(전체 노선), m 은 보행교 */
  spans?: SpanData[];
  /** 길가 시설 [종류, x, z] 과 주차장 윤곽(scripts/prepare_spots.py) */
  spots?: [string, number, number][];
  parking?: number[][];
  /** 나무 높이 표 canopy.png 의 자리(scripts/prepare_canopy.py) */
  canopy?: { x0: number; z0: number; cell: number; w: number; h: number };
  peaks: { n: string; ele: number; p: [number, number] }[];
}

export interface PartInfo { dir: string; /** 따로 만들어 둔 짧은 구간을 그대로 끼운 조각이면 그 구간의 id(sections/namhangang-join.ts) */ own?: string; /** 이 조각이 맡는 범위와, 앞뒤로 더 그려 둔 범위(노선 거리 m) */ from: number; to: number; span: [number, number] }
/** part 는 긴 노선에서 이 자료가 맡은 조각. from 은 조각 노선의 0 이 전체 노선에서 어디인지 */
export interface SectionData { /** 멀리서 나무 사이로 보이는 바닥을 그늘진 수관 빛으로 칠할 칸(255). 산비탈의 빈 칸을 채운 남한강 조각에서 namhangang-woods.ts 가 적는다 */ deep?: Uint8Array; /** 높이를 고친 짧은 구간의 노선. 없으면 vector.route 로 만든다 */ route?: Route; /** 이 자리 가까운 길이 옛 자료보다 내려간 높이(sections/namhangang-heights.ts) */ sunk?: (x: number, z: number) => number; part?: { index: number; from: number; route: Route; /** 짧은 구간을 그대로 끼운 조각 */ keep?: boolean; /** 이웃 조각에서 이어 그리는 길 */ tails?: { route: Route; def: SectionDef }[] }; def: SectionDef; vector: SectionVector; height: Int16Array; shore: Uint8Array; cover: Uint8Array; ground?: GroundImage; canopy?: Uint8ClampedArray }

/** scripts/prepare_imagery.py 가 만드는 위성·항공 영상. 고도 격자와 같은 범위를 덮는다. */
export interface GroundImage { image: ImageBitmap; meta: { source: string; date?: string; resolution: number; credit: string } }
