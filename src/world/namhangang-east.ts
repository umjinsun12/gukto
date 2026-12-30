import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, merge, sweep, T, tint, type Station } from './geo';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 아신역 뒤(24.8km~)의 난간과 길가 구조물. 모양은 참고 자료, 자리는 지금 참고 자료, 크기는 카메라 높이(약 1.85m)를 자로 삼은 어림값이다.
 *  난간: rope 갈색 말뚝에 흰 줄 셋(90·91), tube 회색 기둥에 갈색 관 셋(124·127~130·151), log 굵은 나무 기둥에 통나무 둘(144~149), dark 짙은 갈색 가로대 넷(114~123), cable 갈색 말뚝에 가는 줄(139·140),
 *  white 검은 기둥에 흰 관 셋(157~161), pipe 하늘색 관 난간(92), guard2 흰 관 두 줄(142), net 초록 그물(105·141), plank 갈색 나무 가로대 넷(150), deckrail 회색 다리 난간(현덕교·154) */
const RAILS = {
  rope: { gap: 2, post: ['#5c4338', 0.13, 0.13, 1.05], bars: [['#e4e3dd', 0.03, 0.03, [0.32, 0.62, 0.92]]] },
  tube: { gap: 3, post: ['#8f9698', 0.12, 0.12, 0.98], bars: [['#46332a', 0.075, 0.075, [0.3, 0.6, 0.92]]], tape: true },
  /** 바랜 널을 촘촘히 세운 낮은 울타리(146번) */
  pales: { gap: 0.15, post: ['#6e665a', 0.1, 0.03, 0.78], bars: [['#6e665a', 0.03, 0.06, [0.25, 0.6]]] },
  log: { gap: 2.4, post: ['#544b41', 0.17, 0.17, 1.02], bars: [['#746b5c', 0.11, 0.11, [0.42, 0.8]]] },
  /** 두 골이 진 은빛 가드레일(410~423번) */
  beam: { gap: 4, post: ['#83898b', 0.13, 0.13, 0.76], bars: [['#a2a9ab', 0.07, 0.09, [0.5, 0.7]], ['#8b9294', 0.035, 0.3, [0.6]]] },
  /** 파랗게 칠한 가드레일(116.2~116.35km 물가) */
  bluebeam: { gap: 4, post: ['#5f82a6', 0.13, 0.13, 0.76], bars: [['#5c88b8', 0.07, 0.09, [0.5, 0.7]], ['#44709f', 0.035, 0.3, [0.6]]] },
  /** 붉은 통나무 기둥에 둥근 가로대 둘(430~437번 탄금대 가는 둑길) */
  cedar: { gap: 2.6, post: ['#74382a', 0.17, 0.17, 1.12], bars: [['#8a5240', 0.11, 0.11, [0.42, 0.84]]] },
  dark: { gap: 2.6, post: ['#3f3733', 0.09, 0.12, 1.18], bars: [['#4a403a', 0.045, 0.06, [0.24, 0.48, 0.72, 0.96]]] },
  cable: { gap: 2.4, post: ['#4b3c31', 0.14, 0.14, 1.08], bars: [['#9a978f', 0.022, 0.022, [0.35, 0.62, 0.9]]] },
  white: { gap: 2.6, post: ['#26282a', 0.11, 0.11, 1.0], bars: [['#dfe2e1', 0.05, 0.05, [0.3, 0.58, 0.86]]] },
  pipe: { gap: 2, post: ['#c3ccd2', 0.08, 0.1, 1.05], bars: [['#7fb2cf', 0.08, 0.08, [1.05]], ['#b9c8d1', 0.045, 0.045, [0.35, 0.7]]] },
  guard2: { gap: 3, post: ['#7b8285', 0.1, 0.14, 0.86], bars: [['#939b9e', 0.085, 0.085, [0.42, 0.8]]] },
  net: { gap: 2.4, post: ['#2f7d62', 0.07, 0.07, 1.9], bars: [['#2f7d62', 0.035, 0.035, [0.1, 1, 1.85]]], mesh: 1.85 },
  low: { gap: 2, post: ['#8f9a8d', 0.05, 0.05, 1.15], bars: [['#4d8f78', 0.02, 0.02, [0.1, 1.1]]], mesh: 1.1 },
  // 강변 찻길 벽 위의 흰 관 난간(108~111), 방음벽 담 위의 기둥과 철망(101), 축구장 그물(114), 회색 살 울타리(125)
  mesh: { gap: 3, post: ['#8b8a83', 0.08, 0.08, 1.75], bars: [['#8f9290', 0.012, 0.012, [0.95, 1.1, 1.25, 1.4, 1.55, 1.7]]] },
  crest: { gap: 2.2, post: ['#c9cecd', 0.07, 0.07, 1.0], bars: [['#d6dad8', 0.055, 0.055, [0.35, 0.68, 0.98]]] },
  noise: { gap: 3.6, post: ['#6f7a78', 0.12, 0.12, 2.5], bars: [['#8a918e', 0.02, 0.02, [0.5, 0.95, 1.4, 1.85, 2.3]]] },
  /** 숲 앞의 철망 울타리: 길 쪽으로 꺾인 기둥 끝, 줄 일곱과 촘촘한 철망(59.7km) */
  elbow: { gap: 2.4, post: ['#8b979b', 0.09, 0.11, 2.05], bars: [['#8f999b', 0.011, 0.011, [0.2, 0.5, 0.8, 1.1, 1.4, 1.7, 2.02]]], mesh: 2.02, link: true, arm: 0.36 },
  ball: { gap: 4, post: ['#98a09f', 0.1, 0.1, 6], bars: [['#98a09f', 0.05, 0.05, [0.1, 6]]], mesh: 6, fine: true },
  picket: { gap: 0.24, post: ['#6d7575', 0.035, 0.035, 1.35], bars: [['#6d7575', 0.04, 0.05, [0.25, 1.15]]] },
  plank: { gap: 1.9, post: ['#382920', 0.13, 0.13, 1.14], bars: [['#4b382d', 0.05, 0.11, [0.3, 0.56, 0.82, 1.08]]] },
  /** 바깥으로 휜 회색 기둥에 관 넷, 맨 위는 갈색(222~228번) / 다리의 휜 쇠 기둥에 가는 살과 주황 손잡이(220번) */
  bend: { gap: 2.4, post: ['#2d3032', 0.09, 0.15, 1.0], lean: 0.2, bars: [['#868d90', 0.05, 0.05, [0.28, 0.48, 0.68]], ['#7a675c', 0.075, 0.075, [1.0]]] },
  /** 갈색 곧은 기둥에 잿빛 관 넷(221번) / 검은 곧은 기둥에 검은 관 셋(222번) */
  brownpost: { gap: 2.4, post: ['#4a3c33', 0.1, 0.1, 1.1], bars: [['#878d8c', 0.05, 0.05, [0.3, 0.52, 0.74, 0.96]]] },
  blackpost: { gap: 2, post: ['#2a2622', 0.12, 0.12, 1.12], bars: [['#2e2b27', 0.05, 0.05, [0.3, 0.62, 0.92]]] },
  /** 봉황교: 굵은 잿빛 기둥에 굵은 관 둘과 윗대(104.5km, 2026-10) / 그 옆 보행 데크의 검은 기둥, 가는 흰 관 넷, 갈색 손잡이 */
  bong: { gap: 2, post: ['#7f8684', 0.2, 0.24, 0.86], bars: [['#b9bdba', 0.1, 0.1, [0.34, 0.6]], ['#b9bdba', 0.12, 0.1, [0.86]]] },
  cycle: { gap: 2, post: ['#33312f', 0.11, 0.11, 1.18], bars: [['#d5d8d4', 0.028, 0.028, [0.22, 0.44, 0.66, 0.88]], ['#a97450', 0.09, 0.06, [1.18]]] },
  /** 무릎 높이의 갈색 나무 울타리(67.5km 한강문화관 앞) */
  stub: { gap: 0.32, post: ['#6b4d38', 0.05, 0.13, 0.46], bars: [['#5f4431', 0.035, 0.07, [0.16, 0.34]]] },
  bow: { gap: 3, post: ['#8b98a3', 0.12, 0.2, 1.12], lean: 0.16, bars: [['#a9b3b8', 0.03, 0.03, [0.22, 0.38, 0.54, 0.7, 0.86]], ['#b9783f', 0.08, 0.08, [1.12]]] },
  /** 파란 쇠 난간: 굵은 관 둘(235번) */
  tan: { gap: 2.2, post: ['#674537', 0.15, 0.15, 1.16], bars: [['#82594a', 0.085, 0.085, [0.36, 0.66, 0.96]], ['#22201f', 0.12, 0.12, [1.16]]] },
  /** 섬강교: 굵은 네모 기둥에 흰 관 넷(273번) */
  seom: { gap: 2, post: ['#656d6f', 0.2, 0.18, 0.95], bars: [['#d3d7d8', 0.06, 0.06, [0.2, 0.42, 0.64, 0.88]]] },
  /** 선유길: 바랜 풀빛 관 셋과 갈색 윗대(80.5km 참고 자료) */
  moss: { gap: 2, post: ['#62806c', 0.11, 0.11, 1.0], bars: [['#6c8f78', 0.06, 0.06, [0.3, 0.5, 0.7]], ['#8d6a50', 0.075, 0.075, [1.0]]] },
  /** 바랜 쇠 기둥에 가는 관 넷, 갈색 손잡이(260~262번) */
  drab: { gap: 2, post: ['#4b4f50', 0.08, 0.13, 1.08], bars: [['#5d6262', 0.035, 0.035, [0.22, 0.42, 0.62, 0.82]], ['#6f665c', 0.08, 0.07, [1.08]]] },
  /** 붉은 갈색 나무꼴: 네모 기둥에 가로대 셋(290~293번) */
  umber: { gap: 2.4, post: ['#4e3029', 0.15, 0.15, 1.16], bars: [['#5a382e', 0.06, 0.11, [0.34, 0.66, 0.98]]] },
  /** 강천로 둑길의 찻길 쪽: 은빛 기둥, 파란 가로대 셋, 주황 손잡이(280~287번) */
  ember: { gap: 2, post: ['#b4babd', 0.1, 0.12, 1.2], bars: [['#2f5fae', 0.05, 0.1, [0.42, 0.64, 0.86]], ['#dc5a2c', 0.055, 0.055, [1.17]]] },
  /** 나무 데크의 갈색 난간: 네모 기둥과 가로대 셋(382번) */
  walnut: { gap: 2.4, post: ['#6a5443', 0.15, 0.15, 1.16], bars: [['#776150', 0.06, 0.11, [0.34, 0.66, 0.98]]] },
  azure: { gap: 3, post: ['#c9cdce', 0.11, 0.14, 0.9], bars: [['#2f69b3', 0.09, 0.09, [0.4, 0.82]]] },
  /** azure 에 바랜 주황 손잡이를 얹은 것(81.7~82.4km, 2025-04 참고 자료) */
  azuretop: { gap: 3, post: ['#8f9798', 0.11, 0.14, 1.04], bars: [['#2a5fa6', 0.08, 0.08, [0.36, 0.68]], ['#b0744c', 0.055, 0.055, [1.0]]] },
  /** 둑길의 파란 난간: 은회색 기둥과 가는 윗대, 파란 가로대 넷(371~376번) */
  /** 108.7~110.4km 둑길: 굵은 은빛 기둥에 굵은 파란 관 둘과 가는 갈색 손잡이. 110km 어름부터 파랑이 짙다(2023-03 참고 자료) */
  river: { gap: 3, post: ['#a9b6be', 0.15, 0.15, 1.02], bars: [['#1c6fb0', 0.09, 0.11, [0.4, 0.7]], ['#a08468', 0.05, 0.05, [0.95]]] },
  rivernavy: { gap: 3, post: ['#a9b6be', 0.15, 0.15, 1.02], bars: [['#1f4695', 0.09, 0.11, [0.4, 0.7]], ['#8d7058', 0.05, 0.05, [0.95]]] },
  /** 학교 울타리: 흰 쇠살(106.0km) */
  palings: { gap: 2.4, post: ['#dfe2e0', 0.07, 0.07, 1.3], bars: [['#dfe2e0', 0.03, 0.04, [0.18, 1.1]]], pales: 0.16, pale: '#e4e6e4' },
  /** 잿빛 철망 울타리(100.95km) / 과수원의 키 큰 파란 그물과 낮은 초록 그물(101.7km) */
  cyclone: { gap: 2.4, post: ['#a9b0b1', 0.07, 0.07, 1.6], bars: [['#a9b0b1', 0.045, 0.045, [0.12, 1.56]]], mesh: 1.55, link: true },
  bluenet: { gap: 5, post: ['#8d9698', 0.06, 0.06, 3.7], bars: [['#7f8b93', 0.012, 0.012, [1.8, 3.62]]], mesh: 3.6, blue: true },
  lownet: { gap: 4, post: ['#8d9698', 0.04, 0.04, 0.95], bars: [['#7f8b93', 0.012, 0.012, [0.88]]], mesh: 0.88 },
  /** 113km 도랑가 보행로: 짙은 쇠살 난간(2026-10 참고 자료) */
  railing113: { gap: 2, post: ['#454b48', 0.1, 0.1, 1.15], bars: [['#4d5451', 0.05, 0.06, [0.16, 0.9, 1.1]]], pales: 0.2 },
  levee: { gap: 2.4, post: ['#a7b2b8', 0.07, 0.08, 1.04], bars: [['#2f69b3', 0.036, 0.036, [0.28, 0.44, 0.6, 0.76]], ['#b3b6b3', 0.045, 0.045, [1.0]]] },
  /** 검은 기둥에 가는 줄 셋(377·381번) */
  wire3: { gap: 2.4, post: ['#2b2e30', 0.07, 0.07, 1.02], bars: [['#8b9193', 0.03, 0.03, [0.35, 0.65, 0.95]]] },
  /** 검은 쇠 난간: 굵은 윗대와 가는 가로대(208·218번) */
  iron: { gap: 2, post: ['#23272b', 0.07, 0.09, 1.12], bars: [['#23272b', 0.09, 0.06, [1.1]], ['#2b3035', 0.03, 0.03, [0.18, 0.4, 0.62, 0.84]]] },
  deckrail: { gap: 2, post: ['#c9ccca', 0.09, 0.1, 1.1], bars: [['#d5d8d6', 0.08, 0.08, [1.1]], ['#c9ccca', 0.035, 0.035, [0.2, 0.42, 0.64, 0.86]]] },
} as const;
export type RailLook = keyof typeof RAILS;
export type EastDef = { type: 'east'; from: number; to: number; lat: number; /** canopy 의 끝(to)에서의 옆 거리. 길과 나란하지 않은 지붕 */ lat2?: number; /** lane: 다 지은 바닥의 서는 높이에 붙인다(124.67km 노란 줄) */ snug?: boolean; /** marks 의 점을 세계 좌표가 아니라 [노선 거리, 옆 거리]로 적는다 */ along?: boolean; /** 세계 좌표로 적은 줄, 봉, 가로등(425번 큰길) */ xz?: number[][]; /** 끊어진 줄: 칠한 길이와 빈 길이 */ dash?: [number, number]; look: RailLook | /** 굽은 길 표지(w 1 오른쪽, -1 왼쪽) / 글 없는 둥근 속도 표지(381번) */ 'chevron' | /** 둥근 고리를 끼운 인도 난간(425번) */ 'rings' | /** 노면의 줄 / 주황 봉 / 가로등 */ 'lane' | 'flex' | 'street-lamps' | /** 앞이 트인 긴 지붕 쉼터(w 는 깊이, 426번) / 네 기둥에 흰 천을 씌운 그늘막 */ 'long-roof' | 'canopy' | /** 돌을 붙인 세 단 관람석. lat 는 앞줄, w 는 전체 깊이, h 는 전체 높이(428번) */ 'stand' | 'limit' | 'solar-roof' | 'culvert' | 'lattice' | 'mile' | 'board' | 'warn' | 'booth' | 'stone-wall' | 'relief-wall' | 'rocks' | 'bench' | 'hoarding' | 'bollards' | 'pole' | 'wall' | 'paint' | 'stairs' | 'stone-slope' | 'block' | /** 여섯 면이 다 막힌 짧은 턱(w 너비, h 높이) / 한 줄로 놓은 큰 자연석 */ 'kerbstone' | 'crags' | /** 가는 외기둥 통신탑. h 는 안테나 꼭대기까지(109.22km) */ 'monopole' | /** 포개 세운 장독 줄 / 모난 큰 돌을 쌓은 비탈 */ 'jars' | 'riprap' | /** 좁은 띠창이 두 줄인 회색 벽 건물(25.75km). lat 는 앞면, w 는 깊이, h 는 높이 */ 'annex' | 'gauge' | 'blue-sign' | 'jetty' | 'stele' | 'mirror' | 'road-sign' | 'shade' | 'abutment' | 'road-text' | 'picnic' | 'arch-rail' | /** 콘크리트 턱 위의 은빛 둥근 문 모양 난간(234번) */ 'hoops' | /** 굵은 나무 기둥 사이에 X 자로 댄 난간(211~216번 석축 위) */ 'crossrail' | 'highway' | 'creek' | /** 밭도랑: 땅에 붙은 좁은 물줄기 */ 'ditch' | /** 남한강대교 앞 원주 쪽 환영 기둥(288번) */ 'welcome' | /** 갈림길의 파란 화살 표지(243번) */ 'fingerpost' | /** 찻길에 칠한 줄: 차선, 정지선, 횡단보도 */ 'marks'; /** marks: 가운데 점(x, z)과 [색, 폭, 토막 길이(0 이면 이어진 줄), 점들(가운데 점에서 잰 동쪽, 남쪽 m)] */ mid?: [number, number]; lines?: [string, number, number, [number, number][]][]; /** highway, creek, 난간: [from 에서 잰 거리, 옆] */ pts?: [number, number][]; h?: number; /** 폭(paint, wall), 비탈의 바깥 옆 거리(stone-slope, stairs) */ w?: number; color?: string; /** 땅에서 띄운 높이: 벽 위의 난간 */ lift?: number; text?: string };

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });
let mats: Map<string, THREE.Material> | null = null;
const mat = (c: string) => { mats ??= new Map(); let m = mats.get(c); if (!m) mats.set(c, (m = weathered(std(c), 0.7))); return m; };
const FONT = "'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

/** 초록 그물. 한 장이 0.5m */
const netFace = () => canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(52,140,108,0.95)'; c.lineWidth = 6; for (let k = 0; k <= 128; k += 32) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 128); c.moveTo(0, k); c.lineTo(128, k); c.stroke(); } }, true);
/** 공사장의 골진 판 울타리. 한 장이 2m(판 셋) */
const sheetFace = (color: string) => canvasTexture(64, 256, (c) => { c.fillStyle = color; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(20,28,32,0.16)'; c.fillRect(0, i * 10.67, 64, 5.3); } c.fillStyle = 'rgba(20,26,30,0.45)'; for (let i = 0; i < 3; i++) c.fillRect(0, i * 85.33, 64, 1.6); }, true);
/** 막돌을 쌓은 벽. 가로 4m */
const rubble = () => canvasTexture(512, 256, (g) => { let q = 41; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#4a4740'; g.fillRect(0, 0, 512, 256); for (let j = 0; j < 5; j++) { let x = -r() * 60; while (x < 512) { const w = 46 + r() * 74, v = 122 + r() * 70; g.fillStyle = `rgb(${v},${v - 4},${v - 14})`; g.beginPath(); g.roundRect(x + 3, j * 51 + 3, w - 6, 45, 12); g.fill(); g.fillStyle = 'rgba(40,38,32,0.18)'; g.fillRect(x + 6, j * 51 + 34, w - 12, 12); x += w; } } }, true);

/** 네모난 깬돌을 줄 맞춰 쌓은 석축(211~216번). 가로 4m, 세로 2m */
const ashlar = () => canvasTexture(1024, 512, (g) => { let q = 97; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#4c4a45'; g.fillRect(0, 0, 1024, 512); for (let j = 0; j < 7; j++) { const y = j * 73.14, cuts = [0]; while (cuts[cuts.length - 1] < 900) cuts.push(cuts[cuts.length - 1] + 84 + r() * 90); cuts[cuts.length - 1] = 1024; for (let i = 0; i < cuts.length - 1; i++) { const x = cuts[i], w = cuts[i + 1] - x, v = 150 + r() * 62, k = () => r() * 5; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.beginPath(); g.moveTo(x + 2 + k(), y + 2 + k()); g.lineTo(x + w - 2 - k(), y + 2 + k()); g.lineTo(x + w - 2 - k(), y + 71 - k()); g.lineTo(x + 2 + k(), y + 71 - k()); g.closePath(); g.fill(); for (let n = 0; n < 9; n++) { g.fillStyle = `rgba(${r() > 0.5 ? '235,235,230' : '70,68,62'},0.12)`; g.fillRect(x + 6 + r() * (w - 30), y + 6 + r() * 52, 6 + r() * 20, 3 + r() * 9); } } } }, true);
/** 납작하고 모양이 제각각인 돌을 붙인 옹벽(218번). 가로 4m, 세로 2m. 4m 마다 세로 이음매가 있다 */
const flags = () => canvasTexture(1024, 512, (g) => {
  // 칸마다 씨앗 하나를 흩어 놓고 가장 가까운 씨앗끼리 묶는다(보로노이). 씨앗까지 거리 차가 작은 곳이 줄눈
  const C = 7, R = 5, W = 1024, H = 512; let q = 53; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const S = Array.from({ length: C * R }, (_, k) => [((k % C) + 0.12 + r() * 0.76 + (Math.floor(k / C) % 2) * 0.3) * (W / C), (Math.floor(k / C) + 0.14 + r() * 0.72) * (H / R), 150 + r() * 34, r() * 9 - 3]), img = g.createImageData(W, H), grain = Array.from({ length: 4096 }, () => r() * 15 - 7);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 1e9, b = 1e9, m = S[0], jx = Math.floor((x * C) / W), jy = Math.floor((y * R) / H), mx = 0, my = 0, nx = 0, ny = 0;
    for (let v = jy - 2; v <= jy + 2; v++) for (let u = jx - 2; u <= jx + 2; u++) { const t = S[((v + R) % R) * C + ((u + C) % C)], sx = t[0] + Math.floor(u / C) * W, sy = t[1] + Math.floor(v / R) * H, d = (x - sx) ** 2 + ((y - sy) * 1.25) ** 2; if (d < a) { b = a; nx = mx; ny = my; a = d; m = t; mx = sx; my = sy; } else if (d < b) { b = d; nx = sx; ny = sy; } }
    const edge = (b - a) / (2 * Math.hypot(nx - mx, (ny - my) * 1.25) || 1), k = Math.min(1, Math.max(0, (edge - 2.5) / 4)), lit = edge < 11 && y < my ? 9 : 0, e = grain[(x >> 1) * 31 + (y >> 1) * 57 & 4095] + grain[(x >> 4) * 13 + (y >> 4) * 71 & 4095], i = (y * W + x) * 4, val = 104 + (m[2] + lit + e - 104) * k;
    img.data[i] = val + 6 + m[3] * k; img.data[i + 1] = val; img.data[i + 2] = val - 14; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, true);

/** 새김판이 있는 담의 면. 가로 8m, 세로는 담 높이. 물결과 산을 얕게 새긴 판 하나와 밋밋한 면 하나 */
const carved = () => canvasTexture(1024, 160, (g) => {
  let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#c6bdab'; g.fillRect(0, 0, 1024, 160); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,250,238' : '96,86,70'},0.07)`; g.fillRect(r() * 1024, r() * 160, 3 + r() * 9, 2 + r() * 5); }
  const cut = (d: () => void) => { g.lineWidth = 3; g.strokeStyle = 'rgba(92,82,66,0.6)'; d(); g.stroke(); g.save(); g.translate(1.5, 2.5); g.strokeStyle = 'rgba(255,250,236,0.55)'; g.lineWidth = 2; d(); g.stroke(); g.restore(); };
  g.fillStyle = 'rgba(120,108,88,0.14)'; g.fillRect(24, 22, 560, 116); cut(() => { g.beginPath(); g.rect(24, 22, 560, 116); });
  for (let k = 0; k < 3; k++) cut(() => { g.beginPath(); for (let x = 30; x <= 578; x += 6) { const y = 62 + k * 8 - Math.abs(Math.sin(x / (52 + k * 17) + k)) * (34 - k * 7); x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } });
  for (let k = 0; k < 6; k++) cut(() => { g.beginPath(); for (let x = 30; x <= 578; x += 5) { const y = 84 + k * 9 + Math.sin(x / 19 + k * 1.3) * 4; x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } });
  for (let k = 0; k < 5; k++) cut(() => { const x = 90 + r() * 440, y = 92 + r() * 30; g.beginPath(); g.ellipse(x, y, 15, 6, -0.2, 0, 6.3); g.moveTo(x + 14, y); g.lineTo(x + 24, y - 6); g.lineTo(x + 24, y + 5); g.closePath(); });
}, true);

export function eastBuilder(field: TerrainField, group: THREE.Group, land: (x: number, z: number) => number | undefined = () => undefined) {
  const route = field.route, batches = new Map<string, BeamBatch>(), solids: THREE.BufferGeometry[] = [], nets: THREE.BufferGeometry[] = [], links: THREE.BufferGeometry[] = [], blues: THREE.BufferGeometry[] = [], balls: THREE.BufferGeometry[] = [];
  const beam = (c: string) => { let b = batches.get(c); if (!b) batches.set(c, (b = new BeamBatch())); return b; };
  const ground = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < 3.4 || route.isBridge(s) ? p.y : field.height(p.x, p.z); };
  const V = (s: number, l: number, h: number) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, ground(s, l) + h, p.z); };
  const frame = (s: number, l: number, turn = 0) => { const p = route.offset(s, l); return T(p.x, ground(s, l), p.z, Math.atan2(-p.tx, -p.tz) + turn); };
  const put = (m: THREE.Matrix4, parts: THREE.BufferGeometry[]) => { for (const q of parts) solids.push(q.applyMatrix4(m)); };
  const line = (from: number, to: number, l: number, step = 4): Station[] => { const n = Math.max(1, Math.round((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n, p = route.at(s), q = route.offset(s, l); return { ...p, x: q.x, z: q.z, y: ground(s, l) }; }); };
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  const sign = (m: THREE.Matrix4, w: number, h: number, W: number, H: number, draw: (c: CanvasRenderingContext2D) => void, more: THREE.MeshStandardMaterialParameters = {}) => add(new THREE.PlaneGeometry(w, h).applyMatrix4(m), std('#ffffff', { map: canvasTexture(W, H, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); }), roughness: 0.6, ...more }));

  const rail = (w: EastDef, k: (typeof RAILS)[RailLook]) => { const up = w.lift ?? 0, bend = w.pts, V = (s: number, l: number, h: number) => { if (bend) { let i = 1; while (i < bend.length - 1 && w.from + bend[i][0] < s) i++; const [a, p] = bend[i - 1], [b, q] = bend[i]; l += p + ((q - p) * (s - w.from - a)) / (b - a) - w.lat; } const p = route.offset(s, l); return new THREE.Vector3(p.x, ground(s, l) + h + up, p.z); };
    const [pc, pw, ph, H] = k.post, n = Math.max(1, Math.round((w.to - w.from) / k.gap)), d = (w.to - w.from) / n, post = beam(pc);
    for (let i = 0; i <= n; i++) {
      const s = w.from + i * d; if ('lean' in k) { const o = w.lat + Math.sign(w.lat) * k.lean; const m = (o * 0.62 + w.lat * 0.38); post.add(V(s, o, -0.25), V(s, o, H * 0.72), pw, ph); post.add(V(s, o, H * 0.7), V(s, m, H * 0.93), pw, ph * 0.8); post.add(V(s, m, H * 0.91), V(s, w.lat, H), pw, ph * 0.7); } else post.add(V(s, w.lat, -0.25), V(s, w.lat, H), pw, ph); if ('tape' in k) beam('#d8b02a').add(V(s, w.lat, 0.72), V(s, w.lat, 0.8), pw + 0.012, ph + 0.012);
      if (i < n) for (const [c, bw, bh, hs] of k.bars) for (const h of hs) { const l = 'lean' in k && h < H * 0.9 ? w.lat + Math.sign(w.lat) * (k.lean - ph / 2) : w.lat; beam(c).add(V(s, l, h), V(s + d, l, h), bw, bh); }
    }
    if ('pales' in k) { const c = Math.round((w.to - w.from) / k.pales), e = (w.to - w.from) / c, thin = beam('pale' in k ? k.pale : '#565d5a'); for (let i = 0; i < c; i++) thin.add(V(w.from + i * e, w.lat, 0.16), V(w.from + i * e, w.lat, 0.9), 0.02, 0.02); }
    if ('mesh' in k) { const top = k.mesh, p = line(w.from, w.to, w.lat, k.gap), g = sweep(p, [[0, 0.05], [0, top]], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (Math.floor(i / 2) * k.gap) / 0.25, (i % 2) * top / 0.25); ('blue' in k ? blues : 'link' in k ? links : 'fine' in k ? balls : nets).push(g); }
    if ('arm' in k) { const l = w.lat - Math.sign(w.lat) * k.arm, o = H + k.arm; for (let i = 0; i <= n; i++) { const s = w.from + i * d; post.add(V(s, w.lat, H - 0.04), V(s, l, o), pw, ph * 0.8); if (i < n) for (const u of [0.55, 0.97]) beam(k.bars[0][0]).add(V(s, w.lat + (l - w.lat) * u, H + k.arm * u), V(s + d, w.lat + (l - w.lat) * u, H + k.arm * u), 0.016, 0.016); } }
  };

  /** 자전거길을 덮은 태양광 지붕(29.4km). 2015년 참고 자료에는 없고 지금 참고 자료에 있다. 기둥과 높이는 어림 */
  const solarRoof = (w: EastDef) => {
    const a = -3.4, b = 9.8, lo = 3.6, hi = 5.2, p = line(w.from, w.to, 0, 4).map((q) => ({ ...q, y: q.y })), n = Math.round((w.to - w.from) / 6);
    const g = sweep(p, [[a - 0.5, hi + 0.06], [b + 0.5, lo - 0.06]], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (i % 2) * 7, Math.floor(i / 2) * 2); g.computeVertexNormals();
    add(g, std('#ffffff', { roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide, map: canvasTexture(256, 256, (c) => { c.fillStyle = '#26344c'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(150,170,196,0.35)'; c.lineWidth = 1; for (let k = 0; k < 256; k += 21) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 256); c.moveTo(0, k); c.lineTo(256, k); c.stroke(); } c.strokeStyle = '#b4bcc3'; c.lineWidth = 7; c.strokeRect(0, 0, 256, 256); }, true) }));
    const st = beam('#8b9296'), y = (l: number) => hi + ((lo - hi) * (l - a)) / (b - a) - 0.16, at = (s: number, l: number, h: number) => { const q = route.offset(s, l), c = route.at(s); return new THREE.Vector3(q.x, c.y + h, q.z); };
    for (let i = 0; i <= n; i++) { const s = w.from + ((w.to - w.from) * i) / n; for (const l of [a, b]) st.add(at(s, l, -0.6), at(s, l, y(l)), 0.2, 0.2); st.add(at(s, a - 0.4, y(a - 0.4)), at(s, b + 0.4, y(b + 0.4)), 0.16, 0.26); if (i < n) for (const l of [a, 1, 5.4, b]) st.add(at(s, l, y(l)), at(s + (w.to - w.from) / n, l, y(l)), 0.1, 0.16); }
  };

  /** 찻길 밑의 네모난 콘크리트 굴(93번). 입구 양옆은 네모 블록 옹벽이고 위에 찻길 난간이 있다 */
  const culvert = (w: EastDef) => {
    const H = 2.75, W = 2.05, top = 3.65, conc = mat('#9c998f'), p = line(w.from, w.to, 0, 2).map((q, i, l) => ({ ...q, y: route.at(w.from + ((w.to - w.from) * i) / (l.length - 1)).y })), R = 13;
    add(sweep(p, [[-W, -0.3], [-W, H - 0.35], [-W + 0.35, H], [W - 0.35, H], [W, H - 0.35], [W, -0.3]].reverse() as [number, number][], 1), std('#8d8a80', { side: THREE.DoubleSide }));
    add(sweep(p, [[-R, H + 0.02], [-R, top], [R, top], [R, H + 0.02]], 1, true), conc); add(sweep(p.slice(1, -1).map((q) => ({ ...q, y: q.y + 0.02 })), [[-R, top], [R, top]], 1), mat('#6a6a68'));
    const block = weathered(std('#ffffff', { side: THREE.DoubleSide, map: canvasTexture(256, 256, (c) => { c.fillStyle = '#6d6b64'; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const v = 142 + ((i * 7 + j * 13) % 5) * 9; c.fillStyle = `rgb(${v},${v - 3},${v - 10})`; c.beginPath(); c.roundRect(i * 32 - (j % 2) * 16 + 2, j * 32 + 2, 28, 28, 5); c.fill(); } }, true) }), 0.9);
    for (const [s, e] of [[w.from, -1], [w.to, 1]] as const) {
      const c = route.at(s), at = (l: number, h: number, d = 0) => new THREE.Vector3(c.x - c.tz * l + c.tx * d * e, c.y + h, c.z + c.tx * l + c.tz * d * e);
      const quad = (a: THREE.Vector3, b: THREE.Vector3, t: THREE.Vector3, u: THREE.Vector3, w_: number, h_: number) => { const g = new THREE.BufferGeometry().setFromPoints([a, b, t, u]); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w_, 0, w_, h_, 0, h_], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); add(g, block); };
      for (const k of [-1, 1]) { quad(at(k * W, -0.4), at(k * R, -0.4), at(k * R, top), at(k * W, top), 5, 1.8); quad(at(k * W, -0.4, 0.02), at(k * (W + 1.6), -0.4, 5), at(k * (W + 1.6), 0.7, 5), at(k * W, top, 0.02), 3, 1.8); }
      quad(at(-W, H, 0.03), at(W, H, 0.03), at(W, top, 0.03), at(-W, top, 0.03), 2, 0.4);
      const g = beam('#a9afb1'); for (let l = -R; l < R; l += 2) { g.add(at(l, top, -0.3), at(l, top + 0.8, -0.3), 0.1); g.add(at(l, top + 0.62, -0.3), at(l + 2, top + 0.62, -0.3), 0.05, 0.28); }
    }
  };
  /** 고가 끝에서 땅으로 이어지는 찻길: 콘크리트 턱과 아스팔트 한 장. 높이는 고가 끝(h)에서 이어질 도로의 땅 높이까지 곧게 내린다 */
  const highway = (w: EastDef) => {
    const c = new THREE.CatmullRomCurve3((w.pts ?? []).map(([a, l]) => { const p = route.offset(w.from + a, l); return new THREE.Vector3(p.x, 0, p.z); }), false, 'centripetal'), n = Math.round(c.getLength() / 4), end = c.getPointAt(1), y0 = route.at(w.from + w.pts![0][0]).y + (w.h ?? 7.5), y1 = field.height(end.x, end.z) + 0.1, k = 10.4 / 2;
    // 눈으로 잰 점의 흔들림이 난간에 물결로 드러나지 않게 가운데 선을 고르게 편다(양 끝은 그대로)
    let q = c.getSpacedPoints(n); for (let k = 0; k < 90; k++) q = q.map((v, i) => (i < 1 || i >= n ? v : v.clone().lerp(q[i - 1].clone().add(q[i + 1]).multiplyScalar(0.5), 0.6)));
    const p: Station[] = q.map((v, i) => { const t = q[Math.min(n, i + 1)].clone().sub(q[Math.max(0, i - 1)]).normalize(); return { x: v.x, y: y0 + (y1 - y0) * (i / n), z: v.z, tx: t.x, tz: t.z }; });
    add(sweep(p, [[-k, -1.5], [-k, 0], [k, 0], [k, -1.5]], 1, true), mat('#aaa79d')); add(sweep(p.map((q) => ({ ...q, y: q.y + 0.05 })), [[-k + 0.6, 0], [k - 0.6, 0]], 1), mat('#5f6062'));
    for (const e of [-1, 1]) { add(sweep(p, [0.5, 0.57, 0.61, 0.68, 0.72, 0.8].map((h, i) => [e * (k - 0.32 + (i === 1 || i === 4 ? 0.07 : i === 2 || i === 3 ? 0.02 : 0)), h] as [number, number]), 1, true), mat('#b4b8b6')); p.forEach((q, i) => { for (const f of i < n ? [0, 0.5] : [0]) { const r = p[Math.min(n, i + 1)], x = q.x + (r.x - q.x) * f - q.tz * e * (k - 0.2), y = q.y + (r.y - q.y) * f, z = q.z + (r.z - q.z) * f + q.tx * e * (k - 0.2); beam('#a3a8a6').add(new THREE.Vector3(x, y - 0.1, z), new THREE.Vector3(x, y + 0.82, z), 0.13); } }); add(sweep(p.map((q) => ({ ...q, y: q.y + 0.07 })), [[e * (k - 1.1) - 0.07, 0], [e * (k - 1.1) + 0.07, 0]], 1), mat('#d8d6cc')); }
  };
  /** 지형표보다 좁은 물길의 물면. 낮춘 바닥(강물 위 0.7m) 위에 얹는다 */
  const creek = (w: EastDef) => {
    const c = new THREE.CatmullRomCurve3((w.pts ?? []).map(([a, l]) => { const p = route.offset(w.from + a, l); return new THREE.Vector3(p.x, 0, p.z); }), false, 'centripetal'), n = Math.round(c.getLength() / 3), k = (w.w ?? 6) / 2;
    const p: Station[] = Array.from({ length: n + 1 }, (_, i) => { const q = c.getPointAt(i / n), t = c.getTangentAt(i / n); return { x: q.x, y: field.water + 0.95 + (w.lift ?? 0), z: q.z, tx: t.x, tz: t.z }; }), out = w.lift ? -1 : p.findIndex((q, i) => i > 1 && field.height(q.x, q.z) < field.water + 0.3);
    add(sweep(out > 0 ? p.slice(0, out + 1) : p, [[-k, 0], [k, 0]], 1), std('#2f4246', { roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -24 }));
  };
  /** 찻길에 칠한 줄. 0.8m 마다 바닥 높이를 다시 재어 붙인다 */
  const marks = (w: EastDef) => {
    const by = new Map<string, { pos: number[]; idx: number[] }>(), [cx, cz] = w.mid ?? [0, 0];
    // 높이는 바닥을 다 지은 뒤 world.ts 가 서는 높이에 붙인다(userData.onFloor)
    const top = (x: number, z: number) => field.height(x, z);
    for (const [color, wide, dash, list] of w.lines!) {
      const pts = w.along ? list.map(([s, l]): [number, number] => { const p = route.offset(s - (field.data.part?.from ?? 0), l); return [p.x, p.z]; }) : list;
      const o = by.get(color) ?? { pos: [], idx: [] }; by.set(color, o); let run = 0;
      for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, n = Math.ceil(L / 0.8);
        for (let i = 0; i < n; i++) {
          const a = (i * L) / n, b = ((i + 1) * L) / n; if (dash && (run + a) % (dash * 2.4) > dash) continue; const at = o.pos.length / 3;
          for (const d of [a, b]) for (const e of [-1, 1]) { const x = cx + ax + tx * d - tz * e * (wide / 2), z = cz + az + tz * d + tx * e * (wide / 2); o.pos.push(x, top(x, z), z); }
          o.idx.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
        }
        run += L;
      }
    }
    for (const [color, { pos, idx }] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } const m = new THREE.Mesh(g, std(color, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })); m.userData.onFloor = 0.012; m.receiveShadow = true; group.add(m); }
  };
  /** 하자포교 오른쪽 보행교: 흰 난간에 바퀴 무늬(142번) */
  const lattice = (w: EastDef) => {
    const y = w.lift ?? 0, U = (s: number, l: number, h: number) => V(s, l, h + y), c = beam(w.color ?? '#a4adae'), gold = beam(w.color ?? '#8d8062'), n = Math.round((w.to - w.from) / 2.2), d = (w.to - w.from) / n;
    for (let i = 0; i <= n; i++) { const s = w.from + i * d; c.add(U(s, w.lat, -0.2), U(s, w.lat, 1.12), 0.1); if (i === n) break; for (const h of [0.14, 1.1]) c.add(U(s, w.lat, h), U(s + d, w.lat, h), 0.07); for (const h of [0.38, 0.86]) c.add(U(s, w.lat, h), U(s + d, w.lat, h), 0.03); for (const u of [0.18, 0.82]) c.add(U(s + d * u, w.lat, 0.14), U(s + d * u, w.lat, 1.1), 0.03); if (i % 3 !== 1) for (const u of [0.38, 0.62]) c.add(U(s + d * u, w.lat, 0.38), U(s + d * u, w.lat, 0.86), 0.03); else for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, b = ((k + 1) / 10) * 6.283, q = (t: number) => U(s + d / 2 + Math.cos(t) * 0.36, w.lat, 0.62 + Math.sin(t) * 0.36); gold.add(q(a), q(b), 0.05); } }
  };
  /** 현덕교: 콘크리트 턱 위의 은빛 난간. 기둥 하나를 가운데 두고 두 칸에 걸친 파란 반달과 가는 흰 호(126번) */
  const archRail = (w: EastDef) => {
    const post = beam('#868d93'), rail = beam('#b9bfc3'), thin = beam('#c3c9cc'), blue = beam('#4a74b4'), y = w.lift ?? 0, n = Math.round((w.to - w.from) / 2), d = (w.to - w.from) / n;
    for (let i = 0; i <= n; i++) {
      const s = w.from + i * d, m = i % 2 ? -1 : 1, P = (u: number, h: number) => V(s + (m > 0 ? u : 1 - u) * d, w.lat, y + 0.14 + h * 0.86); post.add(V(s, w.lat, y - 0.02), V(s, w.lat, y + 1.04), 0.15, 0.17); post.add(V(s, w.lat, y), V(s, w.lat, y + 0.05), 0.3, 0.26); if (i === n) break;
      rail.add(V(s, w.lat, y + 1.07), V(s + d, w.lat, y + 1.07), 0.17, 0.07); rail.add(V(s, w.lat, y + 0.12), V(s + d, w.lat, y + 0.12), 0.07); thin.add(P(0.06, 0.62), P(0.94, 0.5), 0.022); for (const u of [0.07, 0.93]) thin.add(P(u, 0), P(u, 1), 0.03);
      /** 가운데 (cx, 0) 둘레의 호 */
      const arc = (b: ReturnType<typeof beam>, cx: number, rx: number, ry: number, a0: number, a1: number, k: number, th: number, deep?: number) => { const q = (j: number) => { const a = a0 + ((a1 - a0) * j) / k; return P(cx + Math.cos(a) * rx, Math.sin(a) * ry); }; for (let j = 0; j < k; j++) b.add(q(j), q(j + 1), th, deep); };
      arc(blue, 0.98, 0.92, 0.98, Math.PI, Math.PI / 2, 6, 0.05, 0.1); for (const [x, y2] of [[0.62, 0.72], [0.38, 0.42]]) arc(thin, 0.94, x, y2, Math.PI, Math.PI / 2, 4, 0.022); for (const [x, y2] of [[0.6, 0.95], [0.4, 0.62]]) arc(thin, 0.06, x, y2, Math.PI / 2, 0, 4, 0.022);
    }
  };
  const wall = (w: EastDef, m: THREE.Material, wide: number) => { const p = line(w.from, w.to, w.lat), h = w.h ?? 1.2, g = sweep(p, [[-wide / 2, -0.6], [-wide / 2, h], [wide / 2, h], [wide / 2, -0.6]], 4, true); add(g, m); if (wide < 0.6) return;
    for (const [q, r] of [[p[0], Math.PI], [p[p.length - 1], 0]] as const) add(new THREE.PlaneGeometry(wide, h + 0.6).applyMatrix4(T(q.x, q.y + (h - 0.6) / 2, q.z, Math.atan2(q.tx, q.tz) + r)), m); };
  const sheets: Record<string, THREE.Material> = {}; let walls: THREE.Material | null = null, rocky: THREE.Material | null = null, flagSlope: THREE.Material | null = null, slope: THREE.Material | null = null;

  return {
    build(w: EastDef) {
      const e = -Math.sign(w.lat) || 1;
      if (w.look in RAILS) { rail(w, RAILS[w.look as RailLook]); return; }
      switch (w.look) {
        case 'solar-roof': solarRoof(w); break;
        case 'culvert': culvert(w); break;
        case 'lattice': lattice(w); break;
        case 'arch-rail': archRail(w); break;
        case 'lane': { // 노면에 칠한 줄. 찻길 바닥(땅 위 12.5cm)이나 노선 포장 바로 위에 눕힌다
          const c = new THREE.CatmullRomCurve3((w.xz ?? (w.pts ?? []).map(([a, l]) => { const p = route.offset(w.from + a, l); return [p.x, p.z]; })).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = c.getLength(), k = (w.w ?? 0.13) / 2, m = Math.max(1, Math.round(k / (w.pts ? 0.15 : 0.6))), [on, gap] = w.dash ?? [L, 1], pos: number[] = [], idx: number[] = []; c.arcLengthDivisions = Math.max(200, Math.round(L)); c.updateArcLengths();
          const top = (x: number, z: number) => { const h = route.nearest(x, z, 9), e = h && route.edge(h.s); return h && e && !route.isBridge(h.s) && h.lateral > e[0] - 0.1 && h.lateral < e[1] + 0.1 ? route.at(h.s).y + (k > 0.6 && w.pts ? -0.3 : k > 0.15 ? 0.01 : 0.025) - (w.lift ?? 0) : /* 넓은 면은 노선 포장 밑으로 숨긴다 */ Math.max(field.height(x, z), land(x, z) ?? -1e9) + 0.15; };
          // 지도 좌표로 적은 찻길 바닥(wayside 의 patch)은 2m 칸으로 잘려 있다. 노선 포장과 만나는 칸에서는 그 칸의 네 귀 높이를 이어 줄이 바닥에 붙게 한다
          const slab = (x: number, z: number) => { const h = route.nearest(x, z, 9); return h && !h.bridge && Math.abs(h.lateral) < Math.min(7.4, field.flat(h.s, h.lateral) - 0.1) ? route.at(h.s).y - 0.015 : Math.max(field.height(x, z), land(x, z) ?? -1e9) + 0.125; };
          const beside = (x: number, z: number) => { const h = route.nearest(x, z, 12), e = h && route.edge(h.s); return !!h && !!e && !h.bridge && (h.lateral < e[0] - 0.1 || h.lateral > e[1] + 0.1); };
          const onSlab = (x: number, z: number) => { const i = Math.floor(x / 2) * 2, j = Math.floor(z / 2) * 2, u = (x - i) / 2, v = (z - j) / 2; return (slab(i, j) * (1 - u) + slab(i + 2, j) * u) * (1 - v) + (slab(i, j + 2) * (1 - u) + slab(i + 2, j + 2) * u) * v + 0.02; };
          for (let a = 0; a < L; a += on + gap) { const b = Math.min(L, a + on), n = Math.max(1, Math.ceil((b - a) / (w.pts ? 0.35 : 1.4))); for (let i = 0; i <= n; i++) { const t = Math.min(1, (a + ((b - a) * i) / n) / L), p = c.getPointAt(t), d = c.getTangentAt(t); for (let j = 0; j <= m; j++) { const o = -k + (2 * k * j) / m, x = p.x - d.z * o, z = p.z + d.x * o; pos.push(x, (w.xz && beside(x, z) ? Math.max(onSlab(x, z), top(x, z) - 0.03) : top(x, z)) + (w.lift ?? 0), z); if (i < n && j < m) { const q = pos.length / 3 - 1, r = q + m + 1; idx.push(q, q + 1, r, q + 1, r + 1, r); } } } }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, std(w.color ?? '#d9d8d0', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); o.receiveShadow = true; if (k > 0.15) o.userData.floor = true; if (w.snug) o.userData.onFloor = 0.012; group.add(o); break; }
        case 'long-roof': case 'canopy': { // from~to 를 곧게 잇는 축, lat 은 가운데. 길 쪽은 트여 있고 뒤만 벽이다
          const a = route.offset(w.from, w.lat), b = route.offset(w.to, w.lat2 ?? w.lat), L = Math.hypot(b.x - a.x, b.z - a.z), D = w.w ?? 6, H = w.h ?? 2.6, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, m = T(x, field.height(x, z), z, Math.atan2(-(b.z - a.z), b.x - a.x)), side = w.lat < 0 ? 1 : -1, c = w.color ?? '#4b565c', g: THREE.BufferGeometry[] = [];
          if (w.look === 'canopy') { for (const i of [-1, 1]) for (const j of [-1, 1]) g.push(cyl(0.035, 0.035, H + 0.3, 6, '#c9cccc', T(i * (L / 2 - 0.12), H / 2 - 0.15, j * (D / 2 - 0.12)))); g.push(box(L, w.lift ?? 0.28, D, c, T(0, H, 0))); if (D > 3) g.push(cyl(0.06, L * 0.7, 1.15, 4, c, T(0, H + 0.7, 0, Math.PI / 4))); put(m, g); break; }
          const n = Math.max(2, Math.round(L / 4)), tilt = 0.16; for (let i = 0; i <= n; i++) for (const j of [-1, 1]) g.push(box(0.14, H + 0.4, 0.14, '#6d5a48', T(-L / 2 + 0.3 + (L - 0.6) * i / n, H / 2 - 0.2, j * (D / 2 - 0.35))));
          for (const j of [-1, 1]) g.push(box(L + 0.5, 0.1, D / 2 + 0.4, c, T(0, H + 0.32, j * (D / 4 + 0.08), 0, j * tilt)), box(L + 0.5, 0.18, 0.06, '#3f4648', T(0, H + 0.02, j * (D / 2 + 0.24))));
          g.push(box(L - 0.4, H + 0.3, 0.1, '#a39b8b', T(0, H / 2 - 0.15, -side * (D / 2 - 0.3))), box(L - 0.2, 0.7, D - 0.3, '#8b8478', T(0, -0.13, 0)));
          put(m, g); break; }
        case 'flex': { const a = new BeamBatch(), b = new BeamBatch(), U = (x: number, z: number, h: number) => new THREE.Vector3(x, field.height(x, z) + 0.12 + h, z); for (const [x, z] of w.xz ?? []) { a.add(U(x, z, 0), U(x, z, 0.72), 0.085); for (const h of [0.4, 0.58]) b.add(U(x, z, h), U(x, z, h + 0.07), 0.095); } group.add(a.build(mat('#c9502c'), false), b.build(mat('#dcdad2'), false)); break; }
        case 'street-lamps': { // xz 는 [x, z, 길 방향 x, z, 길이 놓인 쪽(+1 왼쪽)]
          const c = new BeamBatch(); for (const [x, z, tx, tz, e] of w.xz ?? []) { const y = field.height(x, z), H = w.h ?? 8, U = (o: number, h: number) => new THREE.Vector3(x + tz * o * e, y + h, z - tx * o * e); c.add(U(0, 0), U(0, 0.5), 0.26); c.add(U(0, 0), U(0, H), 0.13); c.add(U(0, H), U(0.7, H + 0.35), 0.08); c.add(U(0.7, H + 0.35), U(1.9, H + 0.42), 0.08); c.add(U(1.8, H + 0.4), U(2.5, H + 0.4), 0.22, 0.1); } group.add(c.build(mat('#8b9296'))); break; }
        case 'rings': { // pts 는 [from 부터의 거리, 옆 거리]. 한 칸 2.3m, 칸마다 노랑과 하늘색 고리 다섯이 번갈아
          const c = new BeamBatch(), hoop: THREE.BufferGeometry[] = [], P = (w.pts ?? []).map(([a, l]) => V(w.from + a, l, 0)); let k = 0;
          for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.round(P[i - 1].distanceTo(P[i]) / 2.3)); for (let j = 0; j < n; j++, k++) { const A = P[i - 1].clone().lerp(P[i], j / n), B = P[i - 1].clone().lerp(P[i], (j + 1) / n), yaw = Math.atan2(-(B.z - A.z), B.x - A.x); for (const q of [A, B]) q.y = field.height(q.x, q.z); const U = (t: number, h: number) => A.clone().lerp(B, t).setY(A.y + (B.y - A.y) * t + h);
            c.add(U(0, -0.3), U(0, 1.12), 0.12); for (const h of [0.14, 0.56, 1.06]) c.add(U(0, h), U(1, h), h > 1 ? 0.08 : 0.05); for (let e = 1; e < 6; e++) c.add(U(e / 6, 0.56), U(e / 6, 1.06), 0.03);
            for (let e = 0; e < 5; e++) hoop.push(tint(new THREE.TorusGeometry(0.17, 0.03, 3, 8), k % 2 ? '#6fb3c4' : '#d8c235').applyMatrix4(T(U((e + 0.5) / 5, 0.35).x, U((e + 0.5) / 5, 0.35).y, U((e + 0.5) / 5, 0.35).z, yaw))); } }
          // 수가 많아 그림자는 드리우지 않고 따로 묶는다. 안 보이는 쪽에서는 통째로 빠진다
          group.add(c.build(mat('#8d8f80'), false), new THREE.Mesh(merge(hoop), weathered(std('#ffffff', { vertexColors: true }), 0.8))); break; }
        case 'hoops': { const c = beam('#d2d5d6'), y = w.lift ?? 0; for (let s = w.from; s + 2 <= w.to; s += 3) { const q = [[0, 0], [0, 0.62], [0.06, 0.74], [0.24, 0.8], [1.76, 0.8], [1.94, 0.74], [2, 0.62], [2, 0]].map(([d, h]) => V(s + d, w.lat, y + h)); for (let i = 1; i < q.length; i++) c.add(q[i - 1], q[i], 0.1); } break; }
        case 'crossrail': { const c = beam(w.color ?? '#4a3a31'), y = w.lift ?? 0, n = Math.round((w.to - w.from) / 2), d = (w.to - w.from) / n; for (let i = 0; i <= n; i++) { const s = w.from + i * d, U = (u: number, h: number) => V(s + u, w.lat, y + h); c.add(U(0, -0.3), U(0, 1.18), 0.17); if (i === n) break; for (const h of [0.14, 1.06]) c.add(U(0, h), U(d, h), 0.09); c.add(U(0, 0.16), U(d, 1.04), 0.06); c.add(U(0, 1.04), U(d, 0.16), 0.06); } break; }
        case 'highway': highway(w); break;
        case 'creek': creek(w); break;
        case 'ditch': { const p = line(w.from, w.to, w.lat, 3).map((q) => ({ ...q, y: field.height(q.x, q.z) + 0.03 })); add(sweep(p, [[-(w.w ?? 1.4) / 2, 0], [(w.w ?? 1.4) / 2, 0]], 1), std('#37433c', { roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); break; }
        case 'welcome': {
          // from, lat 자리에서 h 만큼 뒤로 물러 선다. 다리를 건너온 쪽에서 글이 보인다
          const m = frame(w.from, w.lat).multiply(T(0, 0, w.h ?? 0, -2.65));
          put(m, [box(1.35, 1.9, 0.95, '#1673b8', T(0, 0.95, 0)), box(1.02, 3.9, 0.62, '#1aa3b8', T(0.02, 3.85, 0)), box(0.12, 4.1, 0.7, '#1d62b0', T(-0.55, 3.75, 0)), box(0.9, 3, 0.04, '#b3372f', T(0, 3.8, -0.33)), cyl(0.5, 0.5, 0.5, 28, '#dfe6e8', T(-0.1, 5.75, 0, 0, Math.PI / 2))]);
          sign(m.clone().multiply(T(0.02, 3.65, 0.33)), 0.95, 3.3, 190, 660, (c) => { c.fillStyle = '#1b86ae'; c.fillRect(0, 0, 190, 660); c.fillStyle = '#eef4f6'; c.font = `700 92px ${FONT}`; [...'어서오십시오'].forEach((x, i) => c.fillText(x, 95, 62 + i * 106)); });
          sign(m.clone().multiply(T(0, 1.55, 0.49)), 1.25, 0.5, 320, 128, (c) => { c.fillStyle = '#1673b8'; c.fillRect(0, 0, 320, 128); c.fillStyle = '#eef4f6'; c.font = `700 42px ${FONT}`; c.fillText('강원특별자치도', 160, 44); c.font = `700 30px ${FONT}`; c.fillText('GANGWON STATE', 160, 96); });
          break; }
        case 'fingerpost': {
          const m = frame(w.from, w.lat); put(m, [cyl(0.09, 0.09, 3.7, 12, '#aeb3b4', T(0, 1.85, 0))]);
          const arm = (y: number, e: number, bg: string, ink: string, a: string, b: string) => { const p = m.clone().multiply(T(e * 0.85, y, 0.1 * e)); sign(p, 1.5, 0.44, 300, 88, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 300, 88); c.fillStyle = ink; c.font = `700 36px ${FONT}`; c.fillText(a, 150, b ? 28 : 46); if (b) { c.font = `600 22px ${FONT}`; c.fillText(b, 150, 66); } }); put(p, [box(1.5, 0.44, 0.03, bg, T(0, 0, -0.02))]); };
          arm(3.45, 1, '#2450a4', '#eef2f6', '충주', 'Chungju'); arm(2.85, -1, '#2450a4', '#eef2f6', '강천보', 'Gangcheonbo'); arm(2.35, 1, '#c3cdd0', '#2c5a9a', '4대강 국토종주', '남한강자전거길'); arm(2.35, -1, '#c3cdd0', '#2c5a9a', '4대강 국토종주', '남한강자전거길');
          break; }
        case 'marks': marks(w); break;
        case 'stone-wall': { rocky ??= weathered(std('#a8a294', { map: rubble(), side: THREE.DoubleSide }), 0.9); const p = line(w.from, w.to, w.lat), h = w.h ?? 1.2, g = sweep(p, e > 0 ? [[0, h], [0, -0.5]] : [[0, -0.5], [0, h]], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 4, ((i % 2 === 0) === e > 0 ? h : -0.5) / 2); add(g, w.text ? weathered(std(w.color ?? '#ffffff', { map: w.text === 'flag' ? flags() : ashlar(), side: THREE.DoubleSide }), 0.12) : w.color ? weathered(std(w.color, { map: rubble(), side: THREE.DoubleSide }), 0.9) : rocky); add(sweep(p, [[-e * 0.4, h - 0.02], [-e * 0.4, h + 0.08], [e * 0.06, h + 0.08], [e * 0.06, h - 0.02]], 1, true), mat('#8f8c82')); break; }
        case 'stand': {
          const e = Math.sign(w.lat), D = w.w ?? 3.3, H = w.h ?? 1.2, p = line(w.from, w.to, w.lat, 3), y0 = Math.min(...[w.from, w.to].map((s) => ground(s, w.lat))), stone = weathered(std('#d8d2c2', { map: ashlar(), side: THREE.DoubleSide }), 0.3), n = 3, q = p.map((c) => ({ ...c, y: Math.max(y0, c.y) })), top = mat('#a9a598'), wood = mat('#8a5a44');
          for (let i = 0; i < n; i++) {
            const l = (e * D * i) / n, b = (H * i) / n, t = (H * (i + 1)) / n, m = (e * D * (i + 1)) / n, g = sweep(q, e > 0 ? [[l, t], [l, i ? b : -0.4]] : [[l, i ? b : -0.4], [l, t]], 1), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) / 4, (k % 2 === 0) === e > 0 ? t / 2 : b / 2); add(g, stone);
            add(sweep(q, e > 0 ? [[l, t], [m, t]] : [[m, t], [l, t]], 1), top); if (i < n - 1) add(sweep(q, [[l - e * 0.03, t - 0.01], [l - e * 0.03, t + 0.06], [l + e * 0.36, t + 0.06], [l + e * 0.36, t - 0.01]], 1, true), wood);
          }
          // 양 끝의 비스듬한 옆벽
          for (const c of [q[0], q[q.length - 1]]) { const k = c === q[0] ? -1 : 1, P = (d: number, h: number, o: number) => new THREE.Vector3(c.x - c.tz * e * d + c.tx * k * o, c.y + h, c.z + c.tx * e * d + c.tz * k * o), v = [[-0.1, -0.4], [-0.1, 0.45], [D, H + 0.18], [D, -0.4]], g = new THREE.BufferGeometry().setFromPoints([0, 0.3].flatMap((o) => v.map(([d, h]) => P(d, h, o)))); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3]); const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, w.color ? mat(w.color) : (walls ??= weathered(std('#b9b3a4', { side: THREE.DoubleSide }), 0.7))); }
          break; }
        case 'wall': wall(w, mat(w.color ?? '#a39f94'), w.w ?? 0.35); break;
        // 바닥에 칠한 붉은 자리. 줄(stripe)보다 낮게 깐다
        case 'paint': { const k = (w.w ?? 3.1) / 2, m = std(w.color ?? '#7e3128', { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), o = new THREE.Mesh(sweep(line(w.from, w.to, 0, 2).map((p, i, l) => ({ ...p, y: route.at(w.from + ((w.to - w.from) * i) / (l.length - 1)).y })), [[w.lat - k, 0.006], [w.lat + k, 0.006]], 1), weathered(m, 2.2)); o.receiveShadow = true; group.add(o); break; }
        // 강변 비탈을 덮은 돌바닥. 땅 그물의 높이를 따라 얹는다
        case 'stone-slope': {
          const b = w.w ?? w.lat * 3, fine = w.lift === undefined, ns = Math.ceil((w.to - w.from) / (fine ? 1 : 2)), nl = Math.ceil(Math.abs(b - w.lat) / (fine ? 0.5 : 0.8)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
          // 격자점 사이에서 땅 그물의 모서리가 솟아 풀 조각이 비치지 않게, 옆 격자점까지의 반 자리에서 땅이 곧은 면보다 솟은 만큼만 든다. lift 로 높이를 따로 적은 자리는 그 값만 쓴다
          const top = (x: number, z: number) => land(x, z) ?? field.height(x, z), over = (x: number, z: number) => { const y = top(x, z); let up = 0; for (let k = 0; k < 8; k++) { const r = k % 2 ? 1.1 : 0.7, a = Math.cos(k * 0.785) * r, c = Math.sin(k * 0.785) * r; up = Math.max(up, top(x + a / 2, z + c / 2) - (y + top(x + a, z + c)) / 2); } return y + Math.min(0.2, up); };
          for (let i = 0; i <= ns; i++) for (let j = 0; j <= nl; j++) { const s = w.from + ((w.to - w.from) * i) / ns, l = w.lat + ((b - w.lat) * j) / nl, p = route.offset(s, l); pos.push(p.x, fine ? over(p.x, p.z) + 0.05 : top(p.x, p.z) + 0.03 + w.lift!, p.z); uv.push(s / 3.4, Math.abs(l) / 1.6); if (i < ns && j < nl) { const a = i * (nl + 1) + j, c = a + nl + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
          slope ??= weathered(std('#a59c86', { map: rubble(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 2); add(g, w.text === 'flag' ? (flagSlope ??= weathered(std(w.color ?? '#ffffff', { map: flags(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 0.12)) : slope); group.children.at(-1)!.userData.floor = true; break; }
        // 강변길에서 위 찻길로 오르는 콘크리트 계단과 양쪽 난간(108·109)
        case 'stairs': {
          const b = w.w ?? -9.4, n = 18, c = beam('#b9bcba'), dl = (b - w.lat) / n, y0 = ground(w.from, w.lat), y1 = ground(w.from, b) + 0.3, half = 1.1;
          for (let i = 0; i < n; i++) { const l = w.lat + dl * (i + 0.5), y = y0 + ((y1 - y0) * (i + 1)) / n, p = route.offset(w.from, l); solids.push(box(half * 2, 1.2, Math.abs(dl) + 0.03, i % 2 ? '#a5a195' : '#9d998d', T(p.x, y - 0.6, p.z, Math.atan2(-p.tz, p.tx)))); }
          for (const k of [-half, half]) { const at = (t: number, h: number) => { const p = route.offset(w.from + k, w.lat + (b - w.lat) * t); return new THREE.Vector3(p.x, y0 + (y1 - y0) * t + h, p.z); }; for (let i = 0; i <= 5; i++) c.add(at(i / 5, 0), at(i / 5, 1), 0.06); for (const h of [0.5, 1]) c.add(at(0, h), at(1, h), 0.06); } break; }
        // 비탈에 박힌 콘크리트 토막(110)
        case 'monopole': { const h = w.h ?? 28, m = frame(w.from, w.lat), z = '#9aa4aa', d = '#7f8b93', g = [cyl(0.24, 0.36, h - 3, 12, z, T(0, (h - 3) / 2, 0)), cyl(0.5, 0.5, 0.3, 12, '#b5b2a8', T(0, 0.1, 0)), cyl(0.02, 0.03, 1.8, 5, d, T(0, h + 0.6, 0)), box(1.5, 0.08, 1.1, d, T(0, 3.1, 0)), box(0.7, 1.3, 0.5, '#c3c7c6', T(0.5, 3.8, 0))];
          for (const x of [-0.17, 0.17]) g.push(box(0.05, h - 6, 0.05, d, T(x, h / 2, 0.55))); for (let y = 3.4; y < h - 3; y += 0.6) g.push(box(0.34, 0.03, 0.03, d, T(0, y, 0.55)));
          for (const [r, y0, y1, n] of [[2, h - 5.4, h - 3, 12], [1.45, h - 2.9, h - 0.3, 9]] as const) { for (const y of [y0 + 0.2, (y0 + y1) / 2, y1 - 0.1]) { const q = new THREE.TorusGeometry(r, 0.035, 4, 24); g.push(tint(q, d, T(0, y, 0, 0, Math.PI / 2))); } for (let i = 0; i < 4; i++) g.push(box(r, 0.07, 0.07, d, T(Math.cos(i * 1.571) * r / 2, y0 + 0.2, -Math.sin(i * 1.571) * r / 2, i * 1.571))); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.push(box(i % 3 ? 0.05 : 0.3, y1 - y0, i % 3 ? 0.05 : 0.14, i % 3 ? d : '#c9ced0', T(Math.sin(a) * r, (y0 + y1) / 2, Math.cos(a) * r, a))); } }
          put(m, g); break; }
        case 'kerbstone': { const h = w.h ?? 0.6; put(frame((w.from + w.to) / 2, w.lat), [box(w.w ?? 0.24, h + 0.1, w.to - w.from, w.color ?? '#a39f94', T(0, h / 2 - 0.05, 0))]); break; }
        // 자연석 앞에 두세 단씩 포개 세운 장독 줄(42.75km)
        case 'jars': { const J = [[0, 0], [0.2, 0], [0.33, 0.24], [0.34, 0.42], [0.25, 0.6], [0.27, 0.64], [0.2, 0.7], [0, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)); for (let s = w.from, i = 0; s < w.to; s += 0.92, i++) for (let j = 0, y = -0.05, n = 1 + ((i * 7) % 5 > 0 ? 1 : 0) + ((i * 11) % 4 > 1 ? 1 : 0); j < n; j++) { const k = 1.12 - j * 0.1 - ((i * 5 + j * 3) % 4) * 0.05; solids.push(tint(new THREE.LatheGeometry(J, 10), ['#33221a', '#40291f', '#2a1c17'][(i + j) % 3], frame(s, w.lat - ((i * 3) % 3) * 0.12, i).multiply(T(0, y, 0, 0, 0, 0, k * 0.92, k * 1.12, k * 0.92)))); y += 0.77 * k; } break; }
        case 'crags': for (let s = w.from, i = 0; s < w.to; i++) { const k = 0.8 + ((i * 37) % 10) / 24, q = new THREE.IcosahedronGeometry(1, 2), a = q.attributes.position; for (let j = 0; j < a.count; j++) { const n = Math.sin(a.getX(j) * 5 + i) * 0.1 + Math.sin(a.getZ(j) * 4 + i * 2) * 0.1; a.setXYZ(j, a.getX(j) * (1 + n), Math.min(0.72, a.getY(j) * (1 + n)), a.getZ(j) * (1 + n)); } q.computeVertexNormals(); solids.push(tint(q, ['#84878a', '#92938f', '#777b7f'][i % 3], frame(s + k, w.lat, 0).multiply(T(0, w.h ?? 0.35, 0, 0, i * 0.1, 0, 0.6, k * 0.85, k * 1.15)))); s += k * 2.25; } break;
        case 'block': put(frame(w.from, w.lat), [box(2.4, (w.h ?? 1.4) + 0.6, 1.7, '#5d594f', T(0, (w.h ?? 1.4) / 2 - 0.3, 0)), box(2.46, 0.12, 1.76, '#8f897b', T(0, w.h ?? 1.4, 0))]); break;
        // 수위를 재는 시설(127): 난간을 두른 발판, 제어함, 검은 기둥 둘
        case 'gauge': { const g_ = '#8f9694', r_: THREE.BufferGeometry[] = [box(4.4, 0.14, 3.2, '#8a8577', T(0, 0.1, 0)), box(1.3, 1, 0.8, '#9a968a', T(0.8, 0.6, 0)), box(0.7, 0.6, 0.4, '#b4b8b4', T(-1.2, 1.5, -0.4)), box(0.08, 1.3, 0.08, g_, T(-1.2, 0.7, -0.4)), box(1.1, 0.7, 0.04, '#dfe3e6', T(0.9, 1.5, 0.45)), ...[0.3, 1.6].map((x) => box(0.16, 4, 0.16, '#1f2122', T(x, 2, -0.6)))]; for (const [x0, z0, x1, z1] of [[-2.1, -1.5, 2.1, -1.5], [-2.1, 1.5, 0.6, 1.5], [-2.1, -1.5, -2.1, 1.5], [2.1, -1.5, 2.1, 1.5]]) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), m = T((x0 + x1) / 2, 0, (z0 + z1) / 2, a); for (const h of [0.25, 1.1]) r_.push(box(L, 0.05, 0.05, g_, m.clone().multiply(T(0, h, 0)))); for (let i = 0; i <= Math.round(L / 0.35); i++) r_.push(box(0.03, 1.05, 0.03, g_, m.clone().multiply(T(-L / 2 + i * 0.35, 0.6, 0)))); } put(frame(w.from, w.lat, e * Math.PI / 2), r_); break; }
        // 둥근 자전거·보행자 표지와 파란 안내판(112)
        case 'blue-sign': { const m = frame(w.from, w.lat); put(m, [cyl(0.05, 0.05, 3, 10, '#9aa0a3', T(0, 1.5, -0.05))]);
          // plate: 기둥 끝의 작은 네모 표지 하나(198번). 글자는 읽히지 않아 흰 줄로만
          if (w.text === 'plate') { sign(m.clone().multiply(T(0, 2.8, 0.01)), 0.8, 0.46, 160, 92, (c) => { c.fillStyle = '#23479c'; c.fillRect(0, 0, 160, 92); c.fillStyle = '#e8edf4'; c.fillRect(26, 26, 108, 12); c.fillRect(40, 54, 80, 10); }); break; }
          sign(m.clone().multiply(T(0, 2.75, 0.01)), 0.7, 0.7, 128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#1f56b0'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(46, 88, 13, 0, 7); c.stroke(); c.beginPath(); c.arc(84, 88, 13, 0, 7); c.stroke(); c.beginPath(); c.moveTo(46, 88); c.lineTo(60, 66); c.lineTo(84, 88); c.moveTo(60, 66); c.lineTo(78, 64); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(46, 32, 7, 0, 7); c.arc(74, 34, 6, 0, 7); c.fill(); c.fillRect(41, 40, 10, 20); c.fillRect(70, 41, 8, 16); }, { alphaTest: 0.5 }); sign(m.clone().multiply(T(0, 1.75, 0.02)), 1.15, 0.8, 256, 178, (c) => { c.fillStyle = '#1f62b8'; c.fillRect(0, 0, 256, 178); c.fillStyle = '#f2c21c'; c.font = `700 44px ${FONT}`; c.fillText('주 의', 128, 60); c.fillStyle = '#fff'; c.fillRect(30, 104, 196, 9); c.fillRect(52, 128, 152, 9); }); break; }
        // 이포보 앞의 밝은 화강암 벽(154번)
        case 'relief-wall': {
          // 무늬를 새긴 낮은 담: 길 쪽 면에 새김판, 위에는 가는 철망과 은색 관 하나(154번)
          const h = w.h ?? 1.2, p = line(w.from, w.to, w.lat), at = (x: number, y: number) => [e * x, y] as [number, number], g = sweep(p, e > 0 ? [at(0.27, h), at(0.27, 0)] : [at(0.27, 0), at(0.27, h)], 1), u = g.attributes.uv;
          wall(w, mat('#8e8778'), 0.5); for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 8, (i % 2 === 0) === e > 0 ? 1 : 0); add(g, weathered(std('#c2beb6', { map: carved(), side: THREE.DoubleSide }), 0.6));
          add(sweep(p.map((q) => ({ ...q, y: q.y + h })), [[-0.3, 0], [-0.3, 0.07], [0.3, 0.07], [0.3, 0]], 1, true), mat('#9d9686'));
          const c = beam('#b4b9ba'), n = Math.round((w.to - w.from) / 2.4), d = (w.to - w.from) / n; for (let i = 0; i <= n; i++) { const s = w.from + i * d; c.add(V(s, w.lat, h), V(s, w.lat, h + 0.62), 0.06); if (i < n) { c.add(V(s, w.lat, h + 0.62), V(s + d, w.lat, h + 0.62), 0.09); for (let k = 1; k < 5; k++) c.add(V(s, w.lat, h + 0.07 + k * 0.1), V(s + d, w.lat, h + 0.07 + k * 0.1), 0.012); } }
          break; }
        // 공사장 가림막(28.9km). w 를 주면 끝에서 옆 거리가 w 가 된다
        case 'hoarding': { const p = w.w === undefined ? line(w.from, w.to, w.lat) : line(w.from, w.to, w.lat).map((q, i, l) => { const s = w.from + ((w.to - w.from) * i) / (l.length - 1), at = w.lat + ((w.w! - w.lat) * i) / (l.length - 1), o = route.offset(s, at); return { ...q, x: o.x, z: o.z, y: ground(s, at) }; }), g = sweep(p, [[0, -0.2], [0, w.h ?? 3]], w.color ? 2 : 1); add(g, w.color ? (sheets[w.color] ??= weathered(std('#ffffff', { side: THREE.DoubleSide, map: sheetFace(w.color) }), 1)) : std('#c9d2d6', { side: THREE.DoubleSide })); if (w.color) { add(sweep(p, [[-0.04, (w.h ?? 3) - 0.04], [-0.04, (w.h ?? 3) + 0.03], [0.04, (w.h ?? 3) + 0.03], [0.04, (w.h ?? 3) - 0.04]], 1, true), mat('#8b9194')); } break; }
        // 비탈에 쌓은 큰 돌(144·125번)
        // 모난 큰 돌을 두 단으로 어긋나게 쌓은 비탈(1.0km). 둥근 덩어리를 아홉 평면으로 깎아 만든다
        case 'annex': {
          const o = Math.sign(w.lat), L = w.to - w.from, D = w.w ?? 5, H = w.h ?? 6.5, m = frame((w.from + w.to) / 2, w.lat), z = (s: number) => (w.from + w.to) / 2 - s, face = -o * 0.02, at = (x: number, y: number, s: number) => m.clone().multiply(T(x, y, z(s)));
          solids.push(box(D, H + 1.2, L, '#b0b1ae', at((o * D) / 2, H / 2 - 0.6, z(0))), box(D + 0.7, 0.24, L + 0.7, '#77797a', at((o * D) / 2, H + 0.1, z(0))), box(D - 0.4, 0.06, L - 0.4, '#3f6f58', at((o * D) / 2, H + 0.24, z(0))));
          for (const [s, len] of [[w.to - 4, 6], [w.to - 14.5, 3.4]]) solids.push(box(0.03, 1.5, len, '#9b9c99', at(face, H * 0.55, s)));
          for (const y of [H * 0.46, H * 0.78]) for (const s of [w.to - 1.9, w.to - 4.6, w.to - 8, w.to - 11.2, w.to - 14.6, w.to - 17.4]) { solids.push(box(0.08, 0.56, 2.05, '#c9c8c2', at(face, y, s))); for (const k of [-0.64, 0, 0.64]) solids.push(box(0.1, 0.4, 0.56, '#3e4a4c', at(face, y, s + k))); }
          // 앞쪽 끝의 세로로 긴 유리창과 작은 창, 빗물 홈통
          const g = w.from + 5.4; solids.push(box(0.08, H * 0.78, 2.3, '#c3c6c2', at(face, H * 0.5, g))); for (let i = 0; i < 7; i++) for (const k of [-0.54, 0.54]) solids.push(box(0.1, H * 0.09, 0.98, i % 3 === 1 ? '#8fb0ac' : '#5f827f', at(face, H * (0.17 + i * 0.11), g + k)));
          solids.push(box(0.08, 0.56, 1.6, '#c9c8c2', at(face, H * 0.46, w.from + 2)), box(0.1, 0.4, 1.4, '#3e4a4c', at(face, H * 0.46, w.from + 2)));
          for (const s of [w.from + 0.5, w.from + 9.4, w.to - 6.3]) solids.push(box(0.1, H, 0.1, '#8b8f8f', at(-o * 0.08, H / 2, s)));
          break; }
        case 'riprap': {
          const kinds = [5, 11, 23, 37, 41].map((seed) => {
            let q = seed * 7919; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, cuts = [[0, 1, 0, 0.5 + r() * 0.14], [0, -1, 0, 0.55], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283 + (r() - 0.5) * 0.7, y = (r() - 0.4) * 0.9, k = Math.hypot(1, y); return [Math.cos(a) / k, y / k, Math.sin(a) / k, 0.56 + r() * 0.24]; })];
            const g = new THREE.IcosahedronGeometry(1, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) { let d = 1; for (const [x, y, z, e] of cuts) { const k = a.getX(i) * x + a.getY(i) * y + a.getZ(i) * z; if (k > 0) d = Math.min(d, e / k); } a.setXYZ(i, a.getX(i) * d, a.getY(i) * d, a.getZ(i) * d); } const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; });
          for (let row = 0; row < 2; row++) for (let s = w.from + row * 0.55, i = 0; s < w.to; i++) { const h = ((i * 53 + row * 29) % 17) / 17, k = (w.h ?? 0.5) * (0.8 + h * 0.8); solids.push(tint(kinds[(i * 7 + row * 3) % 5].clone(), ['#6f6f6c', '#7d7c77', '#5f5f5d', '#75654f', '#6a6a69', '#85837c', '#665a48'][(i * 3 + row * 2) % 7], frame(s + k * 0.75, w.lat - e * row * 0.72, 0).multiply(T(0, row * 0.5 + k * 0.32, 0, (i * 2.4 + row) % 6.28, (h - 0.5) * 0.3, 0, k * 1.15, k, k)))); s += k * 1.42; }
          break; }
        case 'rocks': for (let s = w.from, i = 0; s < w.to; i++) { const k = 0.42 + ((i * 37) % 10) / 24, q = new THREE.IcosahedronGeometry(1, 2), a = q.attributes.position; for (let j = 0; j < a.count; j++) { const n = Math.sin(a.getX(j) * 7 + i) * 0.1 + Math.sin(a.getZ(j) * 5 + i * 2) * 0.12; a.setXYZ(j, a.getX(j) * (1 + n), a.getY(j) * (0.8 + n), a.getZ(j) * (1 + n)); } q.computeVertexNormals(); const row = i % 3; solids.push(tint(q, (w.text === 'pale' ? ['#77746c', '#68665f', '#85827a'] : ['#5f5e58', '#6c6a63', '#52514b'])[i % 3], frame(s, w.lat - e * row * 0.8, i).multiply(T(0, 0.15 + row * (w.h ?? 0.35), 0, 0, 0, 0, k, k * 0.62, k * 0.8)))); s += k * 0.55; } break;
        // 길에서 옆으로 뻗는 다리(보 위로 건너는 길, 물가 시설로 나가는 발판). lat 에서 w 까지, 폭 h
        // 찻길 다리의 끝을 받치는 콘크리트 벽(102). [from, lat] 에서 [to, w] 까지가 앞면, 뒤로 lift 만큼 들어간다
        case 'abutment': {
          const A = route.offset(w.from, w.lat), B = route.offset(w.to, w.w ?? w.lat), L = Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, D = w.lift ?? 8, h = w.h ?? 5, C = route.at((w.from + w.to) / 2), sd = Math.sign((C.x - A.x) * -dz + (C.z - A.z) * dx) || 1;
          const y = Math.min(ground(w.from, w.lat), ground(w.to, w.w ?? w.lat)), m = T((A.x + B.x) / 2, y, (A.z + B.z) / 2, Math.atan2(-dz, dx)), z = (d: number) => -sd * d;
          put(m, [box(L, h + 0.8, D, w.color ?? '#8f8c82', T(0, h / 2 - 0.4, z(D / 2))), box(L + 0.1, 0.5, 1.2, '#a3a097', T(0, h - 0.1, z(0.5)))]);
          for (let x = -L / 2 + 2.4; x < L / 2 - 1; x += 2.4) solids.push(box(0.05, h - 0.4, 0.05, '#6d6a61', m.clone().multiply(T(x, h / 2, z(-0.01))))); break; }
        // 넓은 그늘막: 노선 쪽 w, 옆 쪽 lift, 처마 h
        case 'shade': { const L = w.w ?? 12, D = w.lift ?? 10, H = w.h ?? 4, p = route.offset(w.from, w.lat), y = field.height(p.x, p.z), yaw = Math.atan2(-p.tz, p.tx), at = (a: number, b: number) => [p.x + p.tx * a - p.tz * b, p.z + p.tz * a + p.tx * b] as const;
          const roof = new THREE.CylinderGeometry(D * 0.9, D * 0.9, L, 14, 1, true, Math.PI / 2 - 0.59, 1.18); roof.rotateZ(Math.PI / 2); roof.translate(0, -D * 0.9 * 0.83, 0); roof.rotateY(yaw); roof.translate(p.x, y + H, p.z); add(roof, std(w.color ?? '#59616c', { side: THREE.DoubleSide }));
          for (const a of [-L / 2 + 0.6, 0, L / 2 - 0.6]) for (const b of [-D / 2 + 0.4, D / 2 - 0.4]) { const [x, z] = at(a, b), g = new THREE.CylinderGeometry(0.09, 0.09, H + 0.4, 6); g.translate(x, y + H / 2 - 0.2, z); add(g, mat('#8b8d8c')); } break; }
        case 'jetty': {
          const b = w.w ?? 30, half = (w.h ?? 4) / 2, L = Math.abs(b - w.lat), y0 = route.at(w.from).y + (w.lift ?? 0), a = route.offset(w.from, (w.lat + b) / 2), rot = Math.atan2(-a.tz, a.tx), c = beam('#c9ccca');
          solids.push(box(half * 2, 0.5, L, w.color ?? '#a8a499', T(a.x, y0 - 0.26, a.z, rot)));
          for (let l = 8; l < L; l += 14) { const p = route.offset(w.from, w.lat + Math.sign(b - w.lat) * l), g = field.height(p.x, p.z); if (y0 - g > 1) solids.push(box(half * 1.3, y0 - g + 0.6, 0.9, '#8f8b80', T(p.x, (y0 + g) / 2 - 0.5, p.z, rot))); }
          for (const k of [-half + 0.1, half - 0.1]) { const at = (t: number, h: number) => { const p = route.offset(w.from + k, w.lat + (b - w.lat) * t); return new THREE.Vector3(p.x, y0 + h, p.z); }, n = Math.max(1, Math.round(L / 2)); for (let i = 0; i <= n; i++) c.add(at(i / n, 0), at(i / n, 1.1), 0.07); for (const h of [0.3, 0.57, 0.84, 1.1]) c.add(at(0, h), at(1, h), h > 1 ? 0.07 : 0.035); } break; }
        // 이포보 다리 어귀의 돌 조형물(154번)
        case 'stele': put(frame(w.from, w.lat, 0.5), [box(1.5, 2, 0.34, '#5d5d5b', T(0.15, 1, 0, 0, 0, -0.1)), box(1.1, 1.15, 0.7, '#6f6e6a', T(-0.75, 0.57, 0.25))]); break;
        // 갈림목의 네모난 거울판(165번)
        case 'mirror': put(frame(w.from, w.lat, 0.35), [box(1.7, 1.35, 0.05, '#7f8a80', T(0, 1.25, 0)), ...[-0.9, 0.9].flatMap((x) => [box(0.05, 2, 0.05, '#a9aeb0', T(x, 0.98, 0.1, 0, 0.12)), box(0.05, 2, 0.05, '#a9aeb0', T(x, 0.98, -0.25, 0, -0.25))]), box(1.8, 0.05, 0.05, '#a9aeb0', T(0, 1.95, 0))]); break;
        // 찻길 위로 팔을 뻗은 초록 도로 표지(153번)
        case 'road-sign': { // 이포보 앞 찻길의 초록 안내 표지(153번): 길 쪽에 선 기둥에서 찻길 위로 뻗는다
          const m = frame(w.from, w.lat), green = '#0f6b4a'; put(m, [cyl(0.15, 0.18, 6.6, 12, '#a9adae', T(0, 3.3, 0)), ...[4.75, 5.95].map((h) => box(1.2, 0.11, 0.11, '#8f9495', T(-0.4, h, 0))), box(3.44, 1.8, 0.05, '#b9bdbc', T(-2.7, 5.35, 0)), box(1.68, 0.54, 0.05, '#b9bdbc', T(-3.58, 6.55, 0))]);
          const plate = (x: number, y: number, a: number, b: number, W: number, H: number, draw: (c: CanvasRenderingContext2D) => void) => sign(m.clone().multiply(T(x, y, 0.05)), a, b, W, H, (c) => { c.fillStyle = green; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = '#fff'; draw(c); });
          const say = (c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number) => { c.font = `700 ${px}px ${FONT}`; c.fillText(t, x, y); }, arrow = (c: CanvasRenderingContext2D, x: number, y: number, a: number, k: number) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -k); c.lineTo(k * 0.7, 0); c.lineTo(-k * 0.7, 0); c.fill(); c.restore(); };
          plate(-2.7, 5.35, 3.4, 1.76, 768, 398, (c) => { say(c, '여주', 330, 58, 62); say(c, 'Yeoju', 455, 62, 38); say(c, '대신', 330, 128, 62); say(c, 'Daesin', 462, 132, 38); say(c, '용문', 98, 262, 62); say(c, 'Yongmun', 104, 318, 36); say(c, '이천', 664, 262, 62); say(c, 'Icheon', 664, 318, 36); say(c, '500m', 384, 366, 34);
            c.fillRect(376, 190, 16, 140); c.fillRect(230, 298, 308, 14); arrow(c, 384, 196, 0, 28); arrow(c, 234, 305, -Math.PI / 2, 28); arrow(c, 534, 305, Math.PI / 2, 28);
            c.fillStyle = '#1f3f9c'; c.beginPath(); c.arc(384, 240, 30, 0, 7); c.fill(); c.fillStyle = '#8f5a1c'; c.fillRect(272, 282, 56, 44); c.fillRect(440, 282, 56, 44); c.fillStyle = '#fff'; say(c, '37', 384, 241, 34); say(c, '70', 300, 305, 34); say(c, '70', 468, 305, 34); });
          plate(-3.58, 6.55, 1.64, 0.5, 384, 117, (c) => { say(c, '이포보', 222, 42, 52); say(c, 'Ipobo', 222, 90, 34); c.fillRect(62, 40, 12, 44); arrow(c, 68, 44, 0, 22); }); break; }
        // 길바닥에 칠한 글씨와 그림. text 는 줄마다 '|' 로 나누고 @bike 는 자전거, @up 은 화살표. color 는 바탕, lift 가 -1 이면 마주 오는 쪽에서 읽는다
        case 'road-text': {
          const k = (w.w ?? 1.4) / 2, L = Math.max(1, w.to - w.from), rows = (w.text ?? '').split('|'), px = 192, W = Math.round(k * 2 * px), H = Math.round(L * px), flip = w.lift === -1;
          const tex = canvasTexture(W, H, (c) => {
            if (w.color) { c.fillStyle = w.color; c.fillRect(0, 0, W, H); }
            c.fillStyle = c.strokeStyle = '#dcdcd6'; c.textAlign = 'center'; c.textBaseline = 'middle'; const h = H / rows.length;
            rows.forEach((x, i) => {
              c.save(); c.translate(W / 2, h * (i + 0.5));
              if (x === '@bike') { const q = Math.min(W, h) / 2.3; c.lineWidth = q * 0.13; c.scale(1, Math.min(1.7, h / W)); for (const l of [-0.6, 0.6]) { c.beginPath(); c.arc(l * q, q * 0.22, q * 0.34, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-0.6 * q, 0.22 * q); c.lineTo(-0.3 * q, -0.3 * q); c.lineTo(0.35 * q, -0.3 * q); c.lineTo(0, 0.22 * q); c.closePath(); c.moveTo(0, 0.22 * q); c.lineTo(-0.36 * q, -0.45 * q); c.moveTo(0.6 * q, 0.22 * q); c.lineTo(0.3 * q, -0.5 * q); c.lineTo(0.5 * q, -0.55 * q); c.stroke(); }
              else if (x === '@up') { c.fillRect(-W * 0.09, -h * 0.2, W * 0.18, h * 0.66); c.beginPath(); c.moveTo(0, -h * 0.48); c.lineTo(W * 0.32, -h * 0.16); c.lineTo(-W * 0.32, -h * 0.16); c.fill(); }
              else if (x) { c.font = `800 200px ${FONT}`; const m = c.measureText(x).width; c.scale((W * 0.9) / m, (h * 0.86) / 200); c.fillText(x, 0, 8); }
              c.restore();
            });
          });
          const g = sweep(line(w.from, w.to, 0, 1).map((p, i, l) => ({ ...p, y: route.at(w.from + ((w.to - w.from) * i) / (l.length - 1)).y })), [[w.lat - k, 0.009], [w.lat + k, 0.009]], 1), pos = g.attributes.position, uv = new Float32Array(pos.count * 2), a = route.at((w.from + w.to) / 2);
          for (let i = 0; i < pos.count; i++) { const dx = pos.getX(i) - a.x, dz = pos.getZ(i) - a.z, u = (dx * -a.tz + dz * a.tx - w.lat) / (2 * k) + 0.5, v = (dx * a.tx + dz * a.tz) / L + 0.5; uv[i * 2] = flip ? 1 - u : u; uv[i * 2 + 1] = flip ? 1 - v : v; }
          g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const o = new THREE.Mesh(g, std('#ffffff', { map: tex, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })); o.receiveShadow = true; group.add(o); break; }
        // 나무 탁자와 양쪽 걸상
        case 'picnic': put(frame(w.from, w.lat, Math.PI / 2), [box(2, 0.07, 0.8, '#6b5140', T(0, 0.74, 0)), ...[-0.75, 0.75].flatMap((z) => [box(2, 0.06, 0.3, '#6b5140', T(0, 0.44, z))]), ...[-0.7, 0.7].flatMap((x) => [...[-1, 1].map((k) => box(0.08, 0.84, 0.1, '#4a3a2e', T(x, 0.36, k * 0.42, 0, 0, 0).multiply(T(0, 0, 0, 0, -k * 0.5)))), box(0.08, 0.08, 1.7, '#4a3a2e', T(x, 0.38, 0))])]); break;
        case 'bench': put(frame(w.from, w.lat, Math.PI / 2), [...[-0.17, 0, 0.17].map((z) => box(2.6, 0.06, 0.15, '#54352a', T(0, 0.44, z))), ...[-1.1, 0, 1.1].map((x) => box(0.1, 0.42, 0.46, '#43302a', T(x, 0.21, 0)))]); break;
        // h: 봉 높이, w: 봉 사이(색을 준 플라스틱 봉은 흰 띠)
        case 'bollards': { const h = w.h ?? 0.8, r = w.color ? 0.04 : 0.06; for (let s = w.from; s <= w.to; s += w.w ?? 1.4) put(frame(s, w.lat), [cyl(r, r, h, 10, w.color ?? '#2f3234', T(0, h / 2, 0)), ...(w.color ? [cyl(0.11, 0.13, 0.05, 10, w.color, T(0, 0.025, 0)), ...[0.55, 0.8].map((k) => cyl(r + 0.004, r + 0.004, h * 0.1, 10, '#e8ebec', T(0, h * k, 0)))] : [cyl(0.064, 0.064, 0.09, 10, '#d9b02c', T(0, 0.62, 0))])]); break; }
        case 'pole': put(frame(w.from, w.lat), [cyl(0.12, 0.17, w.h ?? 10, 12, '#a7a49b', T(0, (w.h ?? 10) / 2, 0)), box(1.7, 0.09, 0.09, '#7c8082', T(0, (w.h ?? 10) - 0.7, 0)), box(1.3, 0.08, 0.08, '#7c8082', T(0, (w.h ?? 10) - 1.5, 0)), ...(w.text?.includes('lamp') ? [box(1, 0.05, 0.05, '#9aa0a0', T(e * 0.6, 5.35, 0)), box(1, 0.05, 0.05, '#9aa0a0', T(e * 0.6, 5.1, 0)), cyl(0.035, 0.035, 0.75, 8, '#9aa0a0', T(e * 1.1, 5.4, 0)), box(0.45, 0.05, 0.05, '#9aa0a0', T(e * 1.3, 5.77, 0)), cyl(0.07, 0.25, 0.22, 14, '#7d7a5c', T(e * 1.5, 5.6, 0)), cyl(0.2, 0.1, 0.14, 14, '#ddd8c4', T(e * 1.5, 5.43, 0))] : []), ...(w.text?.startsWith('tape') ? [0.7, 1.05, 1.4, 1.75].map((h, i) => cyl(0.166, 0.17, 0.35, 12, i % 2 ? '#1f2021' : '#d9b02c', T(0, h, 0))) : [])]); break;
        // 파란 국토종주 거리 표지(144번)
        case 'mile': { const [name = '', no = ''] = (w.text ?? '').split('|'); put(frame(w.from, w.lat), [cyl(0.045, 0.045, 1.9, 10, '#9aa0a3', T(0, 0.95, -0.03)), box(0.5, 0.72, 0.03, '#20419a', T(0, 1.75, 0))]); sign(frame(w.from, w.lat).multiply(T(0, 1.75, 0.02)), 0.48, 0.7, 256, 372, (c) => { c.fillStyle = '#24489f'; c.fillRect(0, 0, 256, 372); c.fillStyle = '#fff'; c.font = `700 74px ${FONT}`; c.fillText(name, 128, 150); c.font = `700 50px ${FONT}`; c.fillText(no, 128, 250); c.fillRect(24, 310, 208, 34); }); break; }
        // 파란 머리의 안내판(91·147번). 글은 읽히지 않게 줄만 둔다
        case 'board': put(frame(w.from, w.lat, e * 0.5), [...[-0.55, 0.55].map((x) => box(0.12, 2.1, 0.12, '#2a2d30', T(x, 1.05, 0))), box(1.24, 1.5, 0.08, '#2a2d30', T(0, 1.45, 0))]); sign(frame(w.from, w.lat, e * 0.5).multiply(T(0, 1.45, 0.05)), 1.1, 1.36, 320, 396, (c) => { c.fillStyle = '#e9ebea'; c.fillRect(0, 0, 320, 396); c.fillStyle = '#2f6fb8'; c.fillRect(0, 0, 320, 70); c.fillStyle = '#fff'; c.font = `700 34px ${FONT}`; c.fillText(w.text ?? '남한강 자전거길', 160, 36); c.fillStyle = '#8d9396'; for (let i = 0; i < 7; i++) c.fillRect(24, 92 + i * 17, 272 - ((i * 53) % 90), 6); c.fillStyle = '#7f9a73'; c.fillRect(24, 226, 272, 146); c.fillStyle = '#7fa8c4'; c.fillRect(24, 290, 272, 40); }); break;
        // 세모 추락 주의 표지(126번)
        case 'chevron': put(frame(w.from, w.lat), [box(0.06, 1.5, 0.06, '#8f9698', T(0, 0.75, -0.04))]); sign(frame(w.from, w.lat).multiply(T(0, 1.55, 0)), 0.5, 0.66, 96, 128, (c) => { c.fillStyle = '#e8c21e'; c.fillRect(0, 0, 96, 128); if ((w.w ?? 1) < 0) { c.translate(96, 0); c.scale(-1, 1); } c.strokeStyle = '#1d1d1b'; c.lineWidth = 22; c.beginPath(); c.moveTo(24, 6); c.lineTo(66, 64); c.lineTo(24, 122); c.stroke(); }, { side: THREE.DoubleSide }); break;
        case 'limit': put(frame(w.from, w.lat), [cyl(0.04, 0.04, 2.5, 10, '#9aa0a3', T(0, 1.25, -0.05)), cyl(0.31, 0.31, 0.025, 28, '#c2282c', T(0, 2.3, 0, 0, Math.PI / 2)), cyl(0.23, 0.23, 0.032, 28, '#eceeec', T(0, 2.3, 0.004, 0, Math.PI / 2))]); break;
        case 'warn': put(frame(w.from, w.lat), [cyl(0.045, 0.045, 2.5, 10, '#9aa0a3', T(0, 1.25, -0.05)), tint(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 3), '#c5262b', T(0, 2.4, 0, 0, Math.PI / 2).multiply(T(0, 0, 0, Math.PI))), tint(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 3), '#f2c21c', T(0, 2.4, 0.005, 0, Math.PI / 2).multiply(T(0, 0, 0, Math.PI))), box(0.62, 0.2, 0.03, '#eceeed', T(0, 1.86, 0))]); break;
        // 이포보 인증센터의 붉은 부스와 파란 지붕 게시판(153번)
        case 'booth': put(frame(w.from, w.lat, e * Math.PI / 2), [box(1, 0.12, 1, '#7d1f22', T(0, 0.06, 0)), box(1, 0.36, 1, '#8f2226', T(0, 2.25, 0)), ...[-0.45, 0.45].flatMap((x) => [-0.45, 0.45].map((z) => box(0.1, 2.1, 0.1, '#8f2226', T(x, 1.1, z)))), box(0.8, 0.06, 0.5, '#3a3c3e', T(0, 1.02, -0.18)), ...[-0.44, 0.44].map((x) => box(0.03, 1.9, 0.8, '#9fb0b4', T(x, 1.1, 0))), box(0.8, 1.9, 0.03, '#9fb0b4', T(0, 1.1, -0.44))]); break;
      }
    },
    flush() {
      for (const [c, b] of batches) group.add(b.build(mat(c)));
      if (solids.length) add(merge(solids), weathered(std('#ffffff', { vertexColors: true }), 0.8));
      if (balls.length) add(merge(balls), std('#ffffff', { map: canvasTexture(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(150,168,158,0.9)'; c.lineWidth = 3; for (const [a, b] of [[0, 0], [64, 0], [-64, 0]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a + 64, 64); c.moveTo(a + 64, 0); c.lineTo(a, 64); c.stroke(); } }, true), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
      if (links.length) add(merge(links), std('#ffffff', { map: canvasTexture(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(150,162,162,0.9)'; c.lineWidth = 2.4; for (const a of [0, 32, 64, -32]) { c.beginPath(); c.moveTo(a, 0); c.lineTo(a + 32, 64); c.moveTo(a + 32, 0); c.lineTo(a, 64); c.stroke(); } }, true), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
      if (blues.length) add(merge(blues), std('#ffffff', { map: canvasTexture(64, 64, (c) => { c.fillStyle = 'rgba(58,122,190,0.42)'; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(48,104,172,0.9)'; c.lineWidth = 3; for (let q = 0; q <= 64; q += 16) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, 64); c.moveTo(0, q); c.lineTo(64, q); c.stroke(); } }, true), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      if (nets.length) add(merge(nets), std('#ffffff', { map: netFace(), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }));
    },
  };
}
