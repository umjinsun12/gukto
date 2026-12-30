/** scripts/prepare_route.py 가 만드는 public/data/gukto/route.json. 위치는 모두 인천에서 잰 거리(m)다. */
export interface Climb { name: string; from: number; to: number; gain: number; top: number; steep: number; osmEle: string | null }
export interface Center { name: string; s: number; lat: number; lon: number; section: number; off: number; staffed: boolean; hours: string; address: string; note?: string }
export interface RouteData {
  total: number;
  step: number;
  view3d: [number, number];
  ele: number[];
  line: { step: number; lat: number[]; lon: number[] };
  sections: { name: string; from: number; to: number; officialKm: number | null; gain: number }[];
  centers: Center[];
  /** 부산 방향 오르막과 인천 방향 오르막 */
  climbs: Climb[];
  climbsBack: Climb[];
  /** [이름, 위치, 길에서 떨어진 거리(m), OSM place 값] */
  places: [string, number, number, string][];
  check: { rawGain: number; smoothGain: number; gain: number; within80m: number; apart: [number, number, number][]; officialCuts: string[] };
  dates: { mois: string; kwater: string; osm: string; bikego: string };
}
