import { ROUTES, type RouteInfo } from './routes';

/** 이어 달리는 차례(노선 id). 여기 없는 노선(북한강, 능내~양수, 하굿둑 3km)은 끝에서 멈춘다.
 *  낙동강은 자리만 있다. routes.ts 에 같은 id 로 3D 구간(section)이 생기면 새재 뒤에 저절로 이어진다 */
export const ORDER = ['ara', 'hangang', 'namhangang', 'saejae', 'nakdonggang'];

export const routeOf = (section: string, list = ROUTES) => list.find((r) => r.section === section);
/** 알림에 쓰는 짧은 이름: "한강 자전거길(서울)" → "한강 자전거길" */
export const shortName = (r: RouteInfo) => r.name.replace(/\s*\(.*\)$/, '');

/** 이 구간의 끝(dir 1)이나 시작(dir -1)에 닿은 뒤 이어 달릴 노선 */
export function nextRoute(section: string, dir: 1 | -1, list = ROUTES): (RouteInfo & { section: string }) | null {
  const at = ORDER.indexOf(routeOf(section, list)?.id ?? '');
  const r = at < 0 ? undefined : list.find((q) => q.id === ORDER[at + dir]);
  return r?.section ? (r as RouteInfo & { section: string }) : null;
}
