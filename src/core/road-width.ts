/** 도로 등급별 포장 폭(m). OSM에 폭이 적힌 곳이 적어 등급으로 어림한다 */
const ROAD_W: Record<string, number> = {
  /** 두 갈래를 이어 그린 4차로 한 면(SectionDef.dual) */ dual: 18, dual_s: 15.4, trunk: 9, trunk_link: 6, primary: 9, primary_link: 6, secondary: 8, secondary_link: 6, tertiary: 7, tertiary_link: 5,
  residential: 5, unclassified: 4.5, service: 3.6, pedestrian: 4, track: 3, cycleway: 2.8, footway: 2, path: 1.6, steps: 2,
};
export const roadWidth = (k: string) => ROAD_W[k] ?? 3;
/** 찻길 하나의 포장 폭. 한 방향으로 적힌 찻길(한강)은 차로 수로 잰다: 차로 3.3m 에 양쪽 여유 1.2m */
export const wayWidth = (r: { k: string; l: number; o?: 1 }) => (r.o && r.l > 1 ? Math.max(roadWidth(r.k), r.l * 3.3 + 1.2) : roadWidth(r.k));
