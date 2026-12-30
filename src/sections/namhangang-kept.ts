import { now } from './namhangang-distance';

/** 이미 만들어 둔 능내역~양수역 구간이 긴 노선에서 놓인 자리(m). public/data/namhangang/route.json 의 own 조각과 같다.
 *  북한강도 쓰는 namhangang-join.ts 가 이것 하나 때문에 남한강 자료를 통째로 읽지 않게 따로 둔다 */
export const KEPT = { from: Math.round(now(5924)), to: Math.round(now(12248)) };
