import list from './namhangang-fields.json';
import type { CropRun } from '../world/crops';

/** 남한강 48~128km 길에서 60m 안의 여름 논밭. 밭둑의 모양은 참고 자료, 무엇을 심었는지는 참고 자료(대부분 2026-09)를 따랐다.
 *  참고 자료에 벼가 보이거나 물길과 논두렁이 이어지는 배미만 논으로 쓰고, 익은 벼도 철을 맞추려고 푸른 벼로 심는다. 논인지 밭인지 모르는 자리는 넣지 않았다.
 *  s 는 가까운 노선 거리(128,400m 때), turn 은 두둑이 뻗은 각(동쪽에서 남쪽으로 돈 도), p 는 밭둑의 세계 좌표 [x, z, …] */
export const NAM_FIELDS = (list as { look: 'rice' | 'soy' | 'cabbage'; s: number; turn: number; p: number[] }[]).map(({ look, s, turn, p }): CropRun & { s: number } => ({ look, s, from: 0, to: 0, lat: [0, 0], /* 103.1km 논은 옆 농로에서 바로 보여 안쪽까지 모형을 심는다 */ ...((s === 103104 || s === 103136) && { near: 42 }), ...(look === 'cabbage' && { tall: s > 119000 ? 1.5 : 1.3 }), plot: { /* 잎채소는 참고 자료에서 잰 어림: 93~95km 는 줄 사이 0.8m, 120km 는 1m 이고 잎이 무릎까지 온다 */ ...(look === 'cabbage' && (s > 119000 ? { row: 1, wide: 1.6 } : { row: 0.8, wide: 1.25 })), /* 길가 바닥(땅에서 12.5cm) 위로 올라오게 한다 */ up: 0.17, turn: (turn * Math.PI) / 180, p: Array.from({ length: p.length / 2 }, (_, i): [number, number] => [p[i * 2], p[i * 2 + 1]]) } }));
