import * as THREE from 'three';
import { loadPeer, PEER_LAYER, PeerView, type PeerKit } from '../avatar/peer';
import type { RiderAssets } from '../avatar/rider';
import { clamp, damp, wrapAngle } from '../core/math';
import type { PlayerState } from '../core/player';
import type { Route } from '../core/route';
import type { TerrainField } from '../core/terrain-field';
import { Drift } from './drift';
import type { Near } from './link';

/** 그리는 사람 수와 거리(m), 그림자까지 그리는 수, 별명을 띄우는 거리 */
const DRAW = 5, FAR = 420, SHADOWS = 2, TAG = 160;
/** 길 끝과 몸 사이, 차로 가운데에서 비켜 달리는 폭 */
const ROOM = 0.55, SPREAD = [0.55, 1.35];
const JERSEYS = ['#1f7a4d', '#2b5fb8', '#d18a12', '#7a3f98', '#0f8a94', '#b8336a', '#6b4a2b', '#3b3f47'];
const hash = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const colorOf = (id: string) => JERSEYS[hash(id) % JERSEYS.length];

export interface Scene { me: PlayerState; dir: 1 | -1; route: Route; field: TerrainField; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; assets: RiderAssets; dt: number }
interface Peer { id: string; name: string; drift: Drift; spread: number; lat: number; heading: number; fresh: boolean; view: PeerView | null; tag: HTMLElement }

/** 길 위의 다른 사람들. 가까운 몇 명만 그린다 */
export class Crowd {
  private readonly peers = new Map<string, Peer>();
  private readonly tags = document.createElement('div');
  private kit: PeerKit | null = null; private asked = false; private warm = false;
  private readonly v = new THREE.Vector3();
  constructor(host: HTMLElement) { this.tags.id = 'tg-tags'; this.tags.setAttribute('aria-hidden', 'true'); host.after(this.tags); }

  hear(list: Near[], names: Map<string, string>) {
    const now = performance.now(), seen = new Set<string>();
    for (const [id, s, v, d, age] of list) {
      seen.add(id); const p = this.peers.get(id), name = names.get(id) ?? '';
      if (p) { p.drift.hear(s, v, d, age, now); continue; }
      const tag = document.createElement('div'); tag.style.opacity = '0'; tag.textContent = name; this.tags.append(tag);
      this.peers.set(id, { id, name, drift: new Drift(s, v, d, age, now), spread: SPREAD[0] + (SPREAD[1] - SPREAD[0]) * ((hash(id) >>> 8) % 100) / 100, lat: NaN, heading: 0, fresh: true, view: null, tag });
    }
    for (const [id, p] of this.peers) if (!seen.has(id)) this.drop(p);
  }
  rename(names: Map<string, string>) { for (const p of this.peers.values()) { const n = names.get(p.id); if (n !== undefined && n !== p.name) p.tag.textContent = p.name = n; } }
  private drop(p: Peer) { p.view?.dispose(); p.tag.remove(); this.peers.delete(p.id); }
  clear() { for (const p of [...this.peers.values()]) this.drop(p); }
  /** 지금 화면에서의 자리. 목록의 거리를 2초마다보다 부드럽게 쓴다 */
  at(id: string) { return this.peers.get(id)?.drift.s; }

  private clock = 0;
  /** 달리기의 dt 는 화면이 느리면 0.05초에서 잘린다. 다른 사람은 실제로 흐른 시간만큼 나아가야 뒤처지지 않는다 */
  frame(f: Omit<Scene, 'dt'>) {
    const t = performance.now(), c: Scene = { ...f, dt: clamp((t - this.clock) / 1000, 0, 1) }; this.clock = t;
    c.camera.layers.enable(PEER_LAYER); if (!this.peers.size) return;
    if (!this.kit && !this.asked) { this.asked = true; loadPeer(import.meta.env.BASE_URL).then((k) => { this.kit = k; }, (e) => { console.info('같이 달리는 사람의 모형을 받지 못했습니다', e); setTimeout(() => { this.asked = false; }, 30e3); }); }
    const now = performance.now(), L = c.route.length, moved = new Map<Peer, number>();
    for (const p of this.peers.values()) { moved.set(p, p.drift.step(c.dt, now)); p.drift.s = clamp(p.drift.s, 1, L - 1); }
    const near = [...this.peers.values()].map((p) => ({ p, d: Math.abs(p.drift.s - c.me.s) })).filter((x) => x.d < FAR).sort((a, b) => a.d - b.d).slice(0, DRAW), show = new Set(near.map((x) => x.p));
    for (const p of this.peers.values()) if (!show.has(p)) { if (p.view) { p.view.dispose(); p.view = null; } p.fresh = true; p.tag.style.opacity = '0'; }
    this.put = []; near.forEach(({ p, d }, i) => this.draw(p, d, i, moved.get(p)!, c));
  }
  private draw(p: Peer, d: number, rank: number, ds: number, c: Scene) {
    const { route, me } = c, { s, dir, v } = p.drift, k = c.dt;
    // 오른쪽 차로 안에서 사람마다 조금씩 다른 줄로 달린다. 나와 겹치면 옆으로 비킨다. 부딪히거나 막지는 않는다
    const mid = route.mid(s), [l, r] = route.edge(s), side = dir < 0 ? -1 : 1, most = (dir < 0 ? -l : r) - side * mid - ROOM; let own = clamp(p.spread, Math.min(0.2, most), Math.max(0.2, most));
    if (d < 4) { const q = route.way(me.s, 0, dir), mine = ((me.x - q.x) * -q.tz + (me.z - q.z) * q.tx - mid) * side; if (Math.abs(mine - own) < 0.85) own = mine + 0.95 <= most ? mine + 0.95 : mine - 0.95; }
    const lat = mid + side * own; p.lat = p.fresh || Number.isNaN(p.lat) ? lat : damp(p.lat, lat, 1.2, k);
    const q = route.way(s, p.lat, dir), n = route.way(clamp(s + dir * 2.5, 0, route.length), p.lat, dir), y = c.field.ground(q.x, q.z, s), far = Math.hypot(n.x - q.x, n.z - q.z) > 0.5, aim = far ? Math.atan2(n.x - q.x, n.z - q.z) : Math.atan2(q.tx * dir, q.tz * dir), was = p.heading;
    p.heading = p.fresh ? aim : p.heading + wrapAngle(aim - p.heading) * (1 - Math.exp(-6 * k)); p.fresh = false;
    if (!p.view && this.kit) { p.view = new PeerView(colorOf(p.id), c.assets, this.kit); if (!this.warm) { this.warm = true; p.view.group.visible = false; const { view } = p; c.scene.add(view.group); void c.renderer.compileAsync(view.group, c.camera, c.scene).finally(() => { view.group.visible = true; }); } }
    if (p.view) {
      const { view } = p; if (view.group.parent !== c.scene) c.scene.add(view.group); view.mesh.castShadow = rank < SHADOWS && d < 60;
      const pitch = Math.atan2(route.at(clamp(s + dir * 2, 0, route.length)).y - route.at(clamp(s - dir * 2, 0, route.length)).y, 4); view.update(q.x, y, q.z, p.heading, pitch, k > 0 ? -wrapAngle(p.heading - was) / k * Math.min(v, 14) * 0.09 : 0, v, ds, k);
    }
    this.tag(p, q.x, y + 2.05, q.z, c);
  }
  /** 이번 화면에 놓은 별명의 [가운데, 아래, 반폭]. 가까운 사람부터 놓고, 겹치면 먼 쪽을 위로 올린다 */
  private put: [number, number, number][] = [];
  private tag(p: Peer, x: number, y: number, z: number, c: Scene) {
    const d = c.camera.position.distanceTo(this.v.set(x, y, z)), v = this.v.project(c.camera), X = ((v.x + 1) / 2) * innerWidth, Y0 = ((1 - v.y) / 2) * innerHeight, on = !!p.view && !!p.name && d < TAG && d > 1.2 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    let Y = Y0; if (on) { const w = 9 + p.name.length * 6.5; for (let i = 0; i < this.put.length; i++) { const [x, b, h] = this.put[i]; if (Math.abs(x - X) < w + h && Math.abs(b - Y) < 25) { Y = b - 25; i = -1; } } this.put.push([X, Y, w]); }
    p.tag.style.opacity = on ? String(clamp((TAG - d) / 40, 0, 1)) : '0'; if (on) p.tag.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -100%) scale(${clamp(1.15 - d / 200, 0.75, 1)})`;
  }
}
