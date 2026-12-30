import type { Route } from '../core/route';
import { TubeRoute } from '../world/namhangang-field';
import { cutWorks } from '../world/namhangang-works';
import { KEPT } from './namhangang-kept';
import { shiftDef } from './shift';
import type { PartInfo, SectionData, SectionDef, TunnelDef } from './types';

/** 이미 만들어 둔 짧은 구간(own)을 긴 노선 안에 그대로 끼운다.
 *  - 끼운 조각은 자기 자료·정의·노선을 그대로 쓴다(나무 한 그루까지 같다). 앞뒤 끝에 이어지는 길만 tails 로 덧그린다.
 *  - 이웃 조각은 경계까지만 자기 길로 그리고, 그 너머는 끼운 구간의 정의를 tails 로 덧그린다. */
export interface Own { info: PartInfo; def: SectionDef; route: Route }

const within = (list: TunnelDef[], a: number, b: number) => list.filter((t) => t.to > a && t.from < b).map((t) => ({ ...t, from: t.from - a, to: t.to - a }));
/** 전체 노선의 a~b 토막: 터널을 아는 노선과, 거리를 옮긴 정의 */
export const cutPart = (def: SectionDef, course: Route, a: number, b: number) => ({ route: new TubeRoute(course, a, b, within(def.tunnels ?? [], a, b)), def: { ...shiftDef(def, a, b, course.length), works: cutWorks(def.works, a, b), ...(def.id === 'namhangang' ? { soft: keptLine(course) } : {}) } });
/** 색을 그대로 둘 기존 구간의 노선 점들 */
const lines = new WeakMap<Route, number[]>();
const keptLine = (course: Route) => { let l = lines.get(course); if (!l) { l = []; for (let s = KEPT.from; s <= KEPT.to; s += 80) { const p = course.at(s); l.push(p.x, p.z); } lines.set(course, l); } return l; };

/** 조각 하나가 맡을 본 길과 덧그릴 길 */
export function joinPart(def: SectionDef, course: Route, info: PartInfo, own: Own | null): { def: SectionDef; route: Route; from: number; tails: NonNullable<SectionData['part']>['tails'] } {
  const [a, b] = info.span, k = own?.info;
  if (!own || !k || b <= k.from || a >= k.to) return { ...cutPart(def, course, a, b), from: a, tails: [] };
  const L = own.route.length, old = (f: number, t: number) => ({ route: own.route.cut(f, t) as Route, def: { ...shiftDef(own.def, f, t, L), pois: [], landmarks: [], works: cutWorks(own.def.works, f, t) } });
  if (info === k) {
    const tails = [...(a < k.from ? [cutPart(def, course, a, k.from)] : []), ...(b > k.to ? [cutPart(def, course, k.to, b)] : [])];
    // 안내판의 남은 거리는 긴 노선의 끝까지로 센다
    return { def: { ...own.def, pois: own.def.pois.map((p) => ({ ...p, left: course.length - k.from - p.s })) }, route: own.route, from: k.from, tails };
  }
  return info.from < k.from ? { ...cutPart(def, course, a, k.from), from: a, tails: [old(0, b - k.from)] } : { ...cutPart(def, course, k.to, b), from: k.to, tails: [old(L - (k.to - a), L)] };
}
