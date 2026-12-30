import { E, plants } from './namhangang-chungju-kit';
import mounds from './namhangang-e83-mounds.json';
import { R } from './namhangang-85-106-kit';
import { green } from './namhangang.wayside';
import type { WorkDef } from '../world/namhangang-works';
import type { WaysideDef } from './types';

/** 참고 자료와 길가가 달랐던 세 곳(지점 328, 331, 346). 숫자는 구간 파일의 거리(게임 거리보다 392 작다) */

/** 328번 오른쪽: 덩굴이 덮은 돌 축대와 그 위의 굽은 소나무. 고도 자료에는 4m 남짓한 비탈이 뭉개져 있어 mounds.json 이 모자란 땅을 더한다 */
const PINES_328: WaysideDef[] = [[96148, 11.4, 6.4], [96152, 13.6, 6], [96159.5, 10.2, 6.8], [96165, 12.6, 5.6], [96170, 10.4, 5.4], [96176, 12, 5], [96181, 10.6, 4.6], [96188, 12.4, 5]].map(([s, l, h]) => plants(s, l, h, 'spread-pine'));
const SIDE_328: WaysideDef[] = [...PINES_328, ...[[96183, 6.4, 4.4], [96189, 5.8, 3.8], [96195, 7, 4.2]].map(([s, l, h]) => plants(s, l, h, 'spread-tree')), green(96146, 96198, 3.9, 5.6, 0.9, 'thicket'), green(96148, 96196, 5.6, 9.8, 1, 'thicket'), green(96178, 96200, 3.8, 6.6, 1.9, 'thicket')];
const WALL_328: WorkDef[] = [R('boulders', 96147, 96194, 6.1, { w: 0.4, c: '#5d584d' }), R('boulders', 96149, 96192, 8, { w: 0.4, c: '#665f52' })];

/** 331번 왼쪽 정원: 철망 담, 그 앞의 떨기(10월 참고 자료에는 단풍), 안쪽의 다듬은 산울타리와 흙바닥. 벽돌 문기둥과 흰 정자는 이미 있는 모형이다 */
const YARD_331: WaysideDef[] = [{ kind: 'pave', mat: 'soil', from: 97017, to: 97043.5, lat: [-16.5, -6] }, green(97019, 97043, -10.4, -9, 1.15, 'clipped'), green(97024, 97042, -14.4, -12.6, 1.3, 'clipped'), green(97026, 97041.5, -7.8, -6.7, 0.8, 'fresh')];
const FENCE_331: WorkDef[] = [R('grille', 97018, 97044, -8.2, { w: 1.15, c: '#9db3a7', pts: [[0, -8.2, 0], [26, -8.2, 0]] })];

/** 346번 왼쪽: 큰 돌토막 담으로 돋운 흙 마당, 담 끝의 비닐 벗긴 온실 뼈대, 길 옆의 맨흙 */
const YARD_346: WaysideDef[] = [{ kind: 'pave', mat: 'barren', from: 101226.4, to: 101253, lat: [-22, -5] }, { kind: 'pave', mat: 'soil', from: 101206, to: 101254, lat: [-4.4, -2.3] }];
const WALL_346: WorkDef[] = [R('blocks', 101226, 101254, -4.8, { w: 0.85, pts: [[0, -14.5, 0], [0, -4.8, 0], [28, -4.8, 0]] }), R('ribs', 101227.2, 101236.5, -6.9, { w: 3.6 })];

export const sides83 = {
  drop: (w: WaysideDef) => (w.kind === 'pave' && ((w.from === 101231 && w.mat === 'cream') || (w.from === 96148 && w.mat === 'barren'))) || (w.kind === 'trees' && w.from > 96140 && w.from < 96205 && w.lat > 3 && w.lat < 10),
  dropWork: (w: WorkDef) => w.type === 'east' && ((w.look === 'stone-wall' && w.from === 101232) || (w.look === 'pole' && w.from === 101215)),
  wayside: [{ kind: 'pave', mat: 'barren', from: 96148, to: 96190, lat: [13, 44] } as WaysideDef, ...SIDE_328, ...YARD_331, ...YARD_346],
  works: [...WALL_328, ...FENCE_331, ...WALL_346, E('stone-wall', 101255, 101272, -4.2, { h: 0.8 }), E('pole', 101231, 101231, -5.6)],
  /** 328번 축대와 346번 돋운 마당: 고도 자료에 모자란 만큼 더한 땅 */
  mounds: [mounds.BANK_328, mounds.YARD_346],
};
