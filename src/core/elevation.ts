import type { Route } from './route';

/** 노선 고도 그림의 계산. 화면 코드(ui/course-bar.ts)와 떼어 두어 노선 자료와 견줄 수 있다.
 *  값은 모두 달릴 때 쓰는 노선 높이(route.at(s).y)에서 읽는다. */
export interface Span { a: number; b: number }
export interface ElevationView extends Span {
  /** 이 범위의 가장 낮은 곳과 높은 곳 */ lo: { s: number; v: number }; hi: { s: number; v: number };
  /** 그릴 점 [거리, 고도] */ pts: [number, number][];
  /** 고도를 그림 안의 높이(0 바닥 ~ 1 꼭대기)로 옮긴다 */ y(v: number): number;
}

/** 세로로 적어도 이만큼의 높이 차를 담는다(m). 길의 높이 차는 아라 5m, 능내역~양수역 12m, 한강 45m, 남한강 약 100m 이다.
 *  50m 로 두면 아라는 1할만 오르내려 평평해 보이고, 한강부터는 언덕이 칸을 거의 채운다 */
export const MIN_RELIEF = 50;
/** 가장 낮은 곳 아래에 남기는 자리(그림 높이의 몫). 인증센터 표시와 최저 고도 글이 들어간다 */
const FLOOR = 0.32;
/** 크게 볼 때 담는 거리(m)와, 그보다 이만큼 넘게 긴 노선에서만 크게 보기를 준다 */
export const NEAR = 8000, NEAR_FROM = 12000;

export const elevationAt = (route: Route, s: number) => route.at(Math.min(route.length, Math.max(0, s))).y;

/** a~b 의 그림. 칸마다 가장 낮은 점과 높은 점을 모두 남겨 긴 노선에서도 좁은 언덕이 사라지지 않는다 */
export function elevationView(route: Route, { a, b }: Span, cols: number): ElevationView {
  const step = 4, n = Math.max(1, Math.round((b - a) / step)), per = Math.max(1, n / cols), pts: [number, number][] = [];
  const at = (i: number): [number, number] => { const s = Math.min(b, a + i * step); return [s, elevationAt(route, s)]; };
  let lo = at(0), hi = lo; pts.push(lo);
  for (let c = 0; c < Math.ceil(n / per); c++) {
    let p = at(Math.floor(c * per) + 1), q = p;
    for (let i = Math.floor(c * per) + 1; i <= Math.min(n, Math.floor((c + 1) * per)); i++) { const k = at(i); if (k[1] < p[1]) p = k; if (k[1] > q[1]) q = k; }
    if (p[1] < lo[1]) lo = p; if (q[1] > hi[1]) hi = q;
    if (p[0] === q[0]) pts.push(p); else pts.push(...(p[0] < q[0] ? [p, q] : [q, p]));
  }
  if (pts.at(-1)![0] < b) pts.push([b, elevationAt(route, b)]);
  const spare = Math.max(0, MIN_RELIEF - (hi[1] - lo[1])), base = lo[1] - spare * 0.3, tall = hi[1] - lo[1] + spare;
  return { a, b, pts, lo: { s: lo[0], v: lo[1] }, hi: { s: hi[0], v: hi[1] }, y: (v) => FLOOR + (1 - FLOOR) * ((v - base) / tall) };
}

/** 크게 볼 범위. 내 뒤 1할, 앞 9할에서 시작해 6할까지 달리면 다음 장으로 넘긴다. 그 사이에는 그림을 다시 그리지 않는다 */
export function nearSpan(s: number, dir: 1 | -1, length: number, now: Span | null, turned: boolean): Span {
  if (now && !turned && s >= now.a && s <= now.b) {
    const gone = (dir > 0 ? s - now.a : now.b - s) / (now.b - now.a), end = dir > 0 ? now.b >= length : now.a <= 0;
    if (end || gone <= 0.6) return now;
  }
  const a = Math.min(length - NEAR, Math.max(0, s - NEAR * (dir > 0 ? 0.1 : 0.9)));
  return { a, b: a + NEAR };
}
