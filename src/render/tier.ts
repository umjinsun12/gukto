/** 화질 단계. 휴대기기는 낮은 단계로 시작하고, 프레임이 밀리면 detail 을 더 낮춘다. */
export interface Tier {
  name: 'high' | 'low';
  ground: number; shadow: number; shadowFar: number; samples: number; maxRatio: number;
  /** 입체 나무를 쓰는 거리(m). 그 밖은 여러 방향에서 찍어 둔 그림으로 바꾼다 */
  treeNear: number; treeMid: number; forestFar: number; forestStep: number;
  grassR: number; grassDensity: number; reflect: number; bloom: boolean;
}
export const HIGH: Tier = { name: 'high', ground: 4096, shadow: 2048, shadowFar: 95, samples: 4, maxRatio: 1.4, treeNear: 25, treeMid: 84, forestFar: 4200, forestStep: 1, grassR: 78, grassDensity: 1, reflect: 0.5, bloom: true };
export const LOW: Tier = { name: 'low', ground: 2048, shadow: 1024, shadowFar: 70, samples: 2, maxRatio: 1.25, treeNear: 16, treeMid: 55, forestFar: 2600, forestStep: 1.45, grassR: 30, grassDensity: 0.5, reflect: 0.25, bloom: false };
