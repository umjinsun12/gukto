import type { CertCenterDef } from '../sections/cert-centers';
import { toLocal } from './math';
import type { Route } from './route';

/** 구간 위에 놓인 인증센터. s 는 노선 거리, x·z·ry 는 부스의 자리와 방향(+z 가 정면) */
export interface CertPoint { def: CertCenterDef; name: string; s: number; x: number; z: number; ry: number; /** 노선에서 부스까지(m, 오른쪽이 +) */ lateral: number }

const ON_ROUTE = 60;
/** 도착으로 보는 거리와, 다시 알릴 수 있게 되는 거리(m) */
export const ARRIVE = 40, REARM = 150;

/** 목록에서 이 노선이 지나는 센터만 골라 노선 거리 순으로 놓는다 */
export function placeCerts(route: Route, origin: [number, number], list: CertCenterDef[]): CertPoint[] {
  const out: CertPoint[] = [];
  for (const def of list) {
    const hit = route.nearest(...toLocal(origin, ...def.route), ON_ROUTE);
    if (!hit || hit.d > ON_ROUTE) continue;
    const name = `${def.name} 인증센터`, b = (hit.s < 12 && def.atStart) || ((hit.s > route.length - 1 || hit.s < 12) && def.atEnd) || def.booth;
    if ('right' in b) {
      const p = route.offset(hit.s, b.right), side = Math.sign(b.right) || 1;
      out.push({ def, name, s: hit.s, x: p.x, z: p.z, ry: Math.atan2(p.tz * side, -p.tx * side), lateral: b.right });
    } else {
      const [x, z] = toLocal(origin, b.lat, b.lon), a = (b.facing * Math.PI) / 180;
      out.push({ def, name, s: hit.s, x, z, ry: Math.atan2(Math.sin(a), -Math.cos(a)), lateral: route.nearest(x, z, 600)?.lateral ?? farSide(route, hit.s, x, z) });
    }
  }
  return out.sort((a, b) => a.s - b.s);
}

/** 본선에서 600m 넘게 떨어진 부스(강 건너 등): 갈라지는 지점에서 잰 거리에 좌우를 붙인다 */
function farSide(route: Route, s: number, x: number, z: number) { const p = route.at(s), dx = x - p.x, dz = z - p.z; return Math.hypot(dx, dz) * (dz * p.tx - dx * p.tz < 0 ? -1 : 1); }

/** 진행 방향으로 다음 센터. 지나친 뒤에도 도착 범위 안이면 그 센터를 돌려준다 */
export function nextCert(certs: CertPoint[], s: number, dir: 1 | -1) {
  let best: CertPoint | null = null;
  for (const c of certs) if ((c.s - s) * dir > -ARRIVE && (!best || (c.s - best.s) * dir < 0)) best = c;
  return best;
}

/** 도착을 한 번씩만 알린다. 빨리 감기로 한 번에 지나가도 놓치지 않고, 바로가기로 건너뛴 것은 세지 않는다 */
export class CertWatch {
  private last: number | null = null;
  private readonly told = new Set<CertPoint>();
  constructor(private readonly certs: CertPoint[]) {}
  /** 앞 노선의 끝에서 이미 알린 센터는 다시 알리지 않는다 */
  skip(ids: string[]) { for (const c of this.certs) if (ids.includes(c.def.id)) this.told.add(c); }
  update(s: number): CertPoint | null {
    const from = this.last === null || Math.abs(s - this.last) > 120 ? s : this.last; this.last = s;
    let hit: CertPoint | null = null;
    for (const c of this.certs) {
      const d = Math.max(0, Math.min(from, s) - c.s, c.s - Math.max(from, s));
      if (d > REARM) this.told.delete(c);
      else if (d <= ARRIVE && !this.told.has(c)) { this.told.add(c); hit = c; }
    }
    return hit;
  }
}

/** 인증센터에 닿았다는 신호. window 의 CustomEvent 'cert-arrive' 로 나간다. route 는 routes.ts 의 노선 id, at 은 도착 시각(ms) */
export const CERT_ARRIVE = 'cert-arrive';
export interface CertArrive { id: string; route: string; name: string; s: number; at: number }
export const tellArrive = (c: CertPoint, route: string) => dispatchEvent(new CustomEvent<CertArrive>(CERT_ARRIVE, { detail: { id: c.def.id, route, name: c.def.name, s: c.s, at: Date.now() } }));

/** 부스가 길가가 아니라 갈래 길에 있는가 */
export const offRoute = (c: CertPoint) => Math.abs(c.lateral) > 15;
/** 부스의 자리. 진행 방향에서 본 쪽으로 말한다 */
export const certWhere = (c: CertPoint, dir: 1 | -1) => `${c.lateral * dir > 0 ? '오른쪽' : '왼쪽'} ${offRoute(c) ? away(c) : '길가'}`;
const away = (c: CertPoint) => { const d = Math.abs(c.lateral); return d < 995 ? `${Math.round(d / 10) * 10}m` : `${(d / 1000).toFixed(1)}km`; };
/** 갈래 길 부스의 표시. 본선 길가에 있으면 빈 글 */
export const certAside = (c: CertPoint) => (offRoute(c) ? `본선 밖 ${away(c)}` : '');
/** 알림 글. 부스가 떨어져 있으면 도착이라고 하지 않는다 */
export const certNotice = (c: CertPoint, dir: 1 | -1) => `${c.name} ${offRoute(c) ? '앞' : '도착'}, 부스는 ${certWhere(c, dir)}`;
