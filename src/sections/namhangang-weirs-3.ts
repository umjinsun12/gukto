import type { SectionDef } from './types';

/** 강천보(남한강 67.5~68.2km, 지점 232·233)의 자리. 모형은 scripts/assets/gangcheonbo.py, 놓는 일은 world/namhangang-weirs-3.ts.
 *  기준점은 인증센터(37.27718, 127.681021), y 는 모형의 0(인증센터 앞 자전거길)의 해발 높이. turn 은 모형을 축 둘레로 돌린 각(rad): 참고 자료에 겹쳐 맞췄다 */
export const GANGCHEON = { x: 32750.44, z: 28947.89, y: 47, turn: 0.01, /** 보 아래 물 */ low: 33, /** 보 위 물(관리 수위) */ high: 38 };
type P2 = [number, number];
const C = Math.cos(GANGCHEON.turn), S = Math.sin(GANGCHEON.turn);
export const gangAt = (e: number, n: number): P2 => [GANGCHEON.x + (e * C - n * S) * 0.99854, GANGCHEON.z - (e * S + n * C) * 0.99989];
/** 상판의 가운데 선(서→동). gangcheonbo.py 의 AXIS 와 같다 */
const A: P2 = [100.6, -16.2], B: P2 = [400.6, 87.6], L = Math.hypot(B[0] - A[0], B[1] - A[1]), T: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
/** 가운데 선에서 동쪽 거리 e, 북쪽(하류)으로 u 만큼 떨어진 점 */
export const gangCross = (e: number, u: number): P2 => { const t = (e - A[0]) / T[0]; return [A[0] + T[0] * t - T[1] * u, A[1] + T[1] * t + T[0] * u]; };
/** 기둥의 자리. 둘째부터 여덟 기둥 사이 일곱 칸으로 물이 넘는다 */
export const GANG_PIERS = [54.5, 101.6, 148.6, 195.5, 242.5, 289.5, 336.5, 383.4, 430.4];
/** 물 넘는 선(서→동). 이 선의 남쪽이 보 위다 */
export const gangcheonCrest: P2[] = [20, 60, 101, 150, 200, 250, 300, 350, 400, 432, 470, 500].map((e) => gangAt(...gangCross(e, 5.5)));
/** 고도 자료가 뭉갠 둘레 땅은 쓰면서 본 만큼만 적는다 */
export const gangcheonGround: NonNullable<SectionDef['streams']> = [];
