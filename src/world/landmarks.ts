import * as THREE from 'three';
import type { CertPoint } from '../core/certs';
import { toLocal } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { CertCenterDef } from '../sections/cert-centers';
import type { LandmarkDef, PoiDef } from '../sections/types';
import { box, cyl, gable, merge, T, tint } from './geo';
import { canvasTexture, FONT } from './textures';
import { weathered } from './weather';
import type { RailLine } from './viaducts';
import { trackLat } from './wayside';

const vertexMat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true }), 0.55);

export function signTexture(w: number, h: number, bg: string, draw: (g: CanvasRenderingContext2D) => void) {
  return canvasTexture(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); });
}
export function board(tex: THREE.Texture, w: number, h: number, both = true) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 });
  for (const s of both ? [1, -1] : [1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.z = 0.05 * s; m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); }
  return g;
}
const solid = (geo: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(merge(geo), vertexMat); m.castShadow = m.receiveShadow = true; return m; };

/** 역 정면의 자리와 방향(사진 비교용) */
export const fronts: Record<string, { x: number; z: number; nx: number; nz: number; rx: number; rz: number }> = {};

interface Placed { def: LandmarkDef; x: number; z: number; ry: number }

/** 지형을 만들기 전에 불러 시설물 터를 고른다 */
export function placeLandmarks(field: TerrainField, defs: LandmarkDef[]): Placed[] {
  return defs.map((def) => {
    let x = 0, z = 0, ry = 0;
    if (def.s !== undefined) {
      const p = field.route.offset(def.s, def.lateral ?? 0);
      x = p.x; z = p.z;
      // +z(정면)가 길을 보게 한다
      const side = Math.sign(def.lateral ?? 1);
      ry = Math.atan2(p.tz * side, -p.tx * side);
      if (def.kind === 'old-station') field.pads.push({ x, z, r: 17, y: p.y, hard: true }, ...[-15, 0, 15].map((d) => ({ ...pt(field, def.s! + d, -11), r: 9, y: p.y, hard: true })), ...[-166, -156, -146, -136, -126].map((d) => ({ ...pt(field, def.s! + d, -8), r: 7, y: field.route.at(def.s! + d).y - 0.1 })), ...[-159, -152, -139, -131, -16, -6, 4, 14, 24].map((d) => ({ ...pt(field, def.s! + d, d < -99 ? 9 : 11.5), r: d < -99 ? 6 : 7.5, y: field.route.at(def.s! + d).y - 0.1, hard: true })));
    } else {
      [x, z] = toLocal(field.data.vector.origin, def.lat!, def.lon!);
      const h = field.route.nearest(x, z, 600);
      if (h) { const q = field.route.at(h.s); ry = Math.atan2(q.x - x, q.z - z); }
      if (def.kind === 'rail-station') {
        // 역 앞마당: 고도 자료에 섞인 둔덕을 걷어 낸다
        const at = (d: number) => field.natural(x + Math.sin(ry) * d, z + Math.cos(ry) * d);
        // 자전거길 바로 옆 역은 앞마당과 주차장을 길 높이에 맞춘다
        const y = h && h.d < 70 ? field.route.at(h.s).y - 0.05 : Math.max(field.water + 2, Math.min(at(8), at(22), at(36)));
        field.pads.push({ x: x + Math.sin(ry) * 22, z: z + Math.cos(ry) * 22, r: 20, y });
        if (h && h.d < 70) for (let s = h.s - 134; s <= h.s + 30; s += 12) field.pads.push({ ...pt(field, s, Math.sign(h.lateral) * 17), r: 13, y: field.route.at(s).y - 0.05 });
      }
      if (def.kind === 'plaza') field.pads.push({ x, z, r: 24, y: field.natural(x, z) });
      if (def.kind === 'great-tree') field.pads.push({ x, z, r: 9, y: Math.max(field.natural(x, z), field.water + 1.6) });
    }
    return { def, x, z, ry };
  });
}
const pt = (f: TerrainField, s: number, lat: number) => { const p = f.route.offset(s, lat); return { x: p.x, z: p.z }; };

export function buildLandmarks(field: TerrainField, placed: Placed[], certs: CertPoint[], pois: PoiDef[], line: RailLine | null) {
  const group = new THREE.Group();
  for (const p of placed) {
    let o: THREE.Object3D;
    if (p.def.kind === 'old-station') { o = oldStation(p.def.name); group.add(oldTrack(field, p.def.s!)); }
    else if (p.def.kind === 'plaza') o = plaza(p.def.name);
    else if (p.def.kind === 'great-tree') o = greatTree();
    else {
      if (!line) continue;
      const n = line.nearest(p.x, p.z);
      const ry = Math.atan2(n.p.tx, n.p.tz), d = 22;
      const fr = p.def.front, q = fr && field.route.offset(fr.s, fr.lateral);
      o = railStation(p.def.name, Math.min(-6, field.height(n.p.x - Math.cos(ry) * d, n.p.z + Math.sin(ry) * d) - n.p.y), q ? n.p : undefined, q ? { x: q.x, y: q.y - 0.06, z: q.z, ry: Math.atan2(-q.tz, q.tx) } : undefined);
      o.position.set(n.p.x, n.p.y, n.p.z); o.rotation.y = Math.atan2(n.p.tx, n.p.tz);
      const W = new THREE.Vector3(-1, 0, 0).applyQuaternion(o.quaternion);
      fronts[p.def.name] = { x: n.p.x + W.x * 11, z: n.p.z + W.z * 11, nx: W.x, nz: W.z, rx: -W.z, rz: W.x };
      if (q) fronts[p.def.name] = { x: q.x + q.tz * 9, z: q.z - q.tx * 9, nx: -q.tz, nz: q.tx, rx: q.tx, rz: q.tz };
      group.add(o); continue;
    }
    o.position.set(p.x, field.height(p.x, p.z), p.z); o.rotation.y = p.ry;
    group.add(o);
  }
  for (const c of certs) { if (c.def.look === 'model') continue; const o = certBooth(c.def); o.position.set(c.x, field.height(c.x, c.z), c.z); o.rotation.y = c.ry; group.add(o); }
  for (const poi of pois) if (!poi.noSign) group.add(poiSign(field, poi));
  return group;
}

/** 파란 자전거길 안내판 */
function poiSign(field: TerrainField, poi: PoiDef) {
  const r = field.route, br = r.bridges.find((b) => poi.s > b.from && poi.s < b.to);
  const s = br && !(poi.signS! < br.from - 12) ? br.from - 12 : poi.signS ?? poi.s, p = r.offset(s, poi.side * (poi.side < 0 ? 4 : 5.2)), g = new THREE.Group();
  const km = (poi.left ?? r.length - poi.s) / 1000;
  const tex = signTexture(512, 288, '#1d5fa8', (c) => {
    c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(13, 13, 486, 262);
    c.fillStyle = '#fff'; c.font = `700 ${poi.name.length > 5 ? 78 : 92}px ${FONT}`; c.fillText(poi.name, 256, 116);
    c.font = `500 38px ${FONT}`; c.fillText(km > 0.4 ? `종점까지 ${km.toFixed(1)}km` : '구간 종점', 256, 214);
  });
  const b = board(tex, 1.9, 1.07); b.position.y = 2.65; g.add(b);
  g.add(solid([box(1.98, 1.15, 0.06, '#dfe5ea', T(0, 2.65, 0)), cyl(0.05, 0.05, 3.2, 8, '#9aa3a8', T(-0.75, 1.55, 0)), cyl(0.05, 0.05, 3.2, 8, '#9aa3a8', T(0.75, 1.55, 0))]));
  g.position.set(p.x, p.y, p.z);
  g.rotation.y = Math.atan2(-p.tx, -p.tz) + poi.side * 0.22;
  return g;
}

/** 능내역 옛 역사. 자리와 바깥 크기는 OSM 건물 윤곽, 모양과 색은 경기도 기사 사진(2026-10-06, 공공누리 1유형)을 따랐다.
 *  벽의 글귀와 그림은 옮기지 않았고 치수와 소품 자리는 어림이다. */
function oldStation(name: string) {
  const g = new THREE.Group(), L = 19, D = 6.2, H = 2.85, F = 1.15, wall = '#eceae3', roofC = '#5c6063', wood = '#b06a2c', pane = '#3b474b', edge = '#e9e7df', plaza = '#7f7b70';
  const wx = L / 2 - 2.8, WW = 5.6, WD = D + 1.4, front = 7.1, y0 = F, top = y0 + H;
  // 마을 쪽보다 높은 옛 승강장과 콘크리트 옹벽, 앞마당, 오른쪽 돌계단
  const parts: THREE.BufferGeometry[] = [box(33, F + 0.5, front + 5, '#77746b', T(-1.5, F / 2 - 0.25, (front - 5) / 2)), box(33.1, 0.14, 0.5, '#b3afa4', T(-1.5, F - 0.02, front - 0.22)), box(35, 0.3, 10.4, plaza, T(-0.5, -0.07, front + 5.2))];
  for (let i = 0; i < 6; i++) parts.push(box(4.4, F - i * 0.19, 0.42, '#9f9b90', T(17.3, (F - i * 0.19) / 2 - 0.02, 3.6 + i * 0.42)));
  parts.push(box(4.4, F, 8, '#8d8a81', T(17.3, F / 2 - 0.02, -0.6)), box(0.3, F + 0.5, 6.4, '#a5a196', T(19.6, F / 2, 2.6)));
  // 승강장 왼쪽 끝 난간
  for (let x = -17.6; x <= -11; x += 2.2) parts.push(box(0.09, 1.15, 0.09, '#3e4245', T(x, y0 + 0.57, front - 0.3)));
  for (const h of [0.35, 0.72, 1.12]) parts.push(box(6.7, 0.06, 0.06, '#3e4245', T(-14.3, y0 + h, front - 0.3)));
  parts.push(box(L, H, D, wall, T(0, y0 + H / 2, 0)), box(WW, H, WD, wall, T(wx, y0 + H / 2, 0)), box(L + 0.05, 0.3, D + 0.05, '#a8a59c', T(0, y0 + 0.15, 0)));
  const roof = (w: number, l: number, h: number, m: THREE.Matrix4) => parts.push(gable(w, l, h, roofC, m));
  roof(D + 1.4, L + 1, 1.4, T(0, top, 0, Math.PI / 2)); roof(WW + 1.3, WD + 1, 1.6, T(wx, top + 0.15, 0));
  for (let x = -L / 2 - 0.3; x < wx - WW / 2 - 0.7; x += 0.4) for (const s of [-1, 1]) { const run = (D + 1.4) / 2, a = Math.atan2(1.4, run); parts.push(box(0.1, 0.07, Math.hypot(1.4, run), '#6b7073', T(x, top + 0.73, (s * run) / 2, 0, s * a))); }
  parts.push(box(L + 1, 0.14, D + 1.4, edge, T(0, top - 0.02, 0)), box(L + 1.1, 0.2, 0.34, '#4c5053', T(0, top + 1.42, 0)), box(0.34, 0.2, WD + 1.1, '#4c5053', T(wx, top + 1.76, 0)));
  for (const s of [-1, 1]) {
    const z = s * (WD / 2 + 0.5), run = (WW + 1.3) / 2, a = Math.atan2(1.6, run), len = Math.hypot(1.6, run), f = s * (WD / 2 + 0.01), w = s * (D / 2 + 0.01);
    parts.push(gable(WW - 0.1, 0.06, 1.35, wall, T(wx, top + 0.15, z)));
    for (const e of [-1, 1]) parts.push(box(len, 0.26, 0.1, edge, T(wx + (e * run) / 2, top + 0.92, z + s * 0.03, 0, 0, -e * a)));
    const win = (x: number, z: number, w = 1.15, h = 1.3) => { parts.push(box(w, h, 0.1, wood, T(x, y0 + 2.3 - h / 2, z))); for (const e of [-w / 4, w / 4]) for (const k of [-h / 4, h / 4]) parts.push(box(w / 2 - 0.12, h / 2 - 0.12, 0.13, pane, T(x + e, y0 + 2.3 - h / 2 + k, z))); };
    // 가운데 두 짝 나무문과 양옆 좁은 창
    parts.push(box(1.7, 2.15, 0.1, wood, T(wx + 0.3, y0 + 1.08, f)), box(0.03, 2.1, 0.13, '#6d3f18', T(wx + 0.3, y0 + 1.06, f)), box(1.5, 0.4, 0.13, pane, T(wx + 0.3, y0 + 1.86, f)));
    win(wx - 1.5, f, 0.55, 1.7); win(wx + 2.1, f, 0.55, 1.7);
    win(-0.9, w, 1.4, 1.75); win(-3.5, w); win(-8.4, w); parts.push(box(0.95, 2.05, 0.1, wood, T(-5.9, y0 + 1.02, w)), box(0.7, 0.45, 0.13, pane, T(-5.9, y0 + 1.7, w)));
  }
  // 출입구 앞 차양과 흰 기둥
  parts.push(box(10.2, 0.1, 2.5, roofC, T(wx - 1.9, top - 0.22, WD / 2 + 1.15, 0, 0.14)), box(10.2, 0.16, 0.1, edge, T(wx - 1.9, top - 0.42, WD / 2 + 2.32)));
  for (const x of [-7, -3.4, 0.4, 3]) parts.push(box(0.12, H - 0.5, 0.12, '#f0eee8', T(wx + x, y0 + (H - 0.5) / 2, WD / 2 + 2.2)));
  for (const x of [-0.9, 1.4]) parts.push(box(1.8, 0.08, 0.42, '#6d513a', T(x, y0 + 0.45, D / 2 + 0.4)), box(1.5, 0.42, 0.3, '#565047', T(x, y0 + 0.21, D / 2 + 0.4)));
  // 빨간 우체통
  parts.push(box(0.5, 0.85, 0.42, '#bf2f2a', T(wx + 2.55, y0 + 0.98, WD / 2 + 0.5)), box(0.5, 0.55, 0.42, '#2b7f86', T(wx + 2.55, y0 + 0.28, WD / 2 + 0.5)));
  // 마당: 주황 나무 의자, 낮은 기둥등, 흰 역명판
  const py = 0.1, pz = front + 2.7;
  parts.push(...bench(3.4, py, pz, 0, '#d8862f'), box(1.7, 0.92, 0.07, '#f1f0eb', T(0.6, py + 1.5, pz)));
  for (const e of [-0.86, 0.86]) parts.push(box(0.08, 2, 0.08, '#f1f0eb', T(0.6 + e, py + 1, pz)));
  for (const x of [-9, -4.5, 5.6, 10, 14.4]) parts.push(cyl(0.09, 0.09, 1, 12, '#5c5650', T(x, py + 0.5, pz + 0.2)), cyl(0.092, 0.092, 0.14, 12, '#ebe7da', T(x, py + 0.84, pz + 0.2)));
  const b = board(signTexture(512, 280, '#f3f2ee', (c) => { c.fillStyle = '#20242a'; c.font = `700 96px ${FONT}`; c.fillText([...name].join(' '), 256, 76); c.font = `600 40px ${FONT}`; c.fillText('Nungnae Station', 256, 146); c.fillRect(40, 178, 432, 3); c.font = `600 50px ${FONT}`; c.fillText('팔당', 150, 230); c.fillText('양수', 362, 230); }), 1.66, 0.88);
  b.position.set(0.6, py + 1.5, pz); g.add(b);
  const n = board(signTexture(512, 230, wall, (c) => { c.fillStyle = '#8f8b80'; c.font = `700 96px ${FONT}`; c.fillText('능 내', 256, 70); c.font = `600 48px ${FONT}`; c.fillText('陵 內', 256, 138); c.fillText('Nungnae', 256, 194); }), 1.9, 0.85, false);
  n.position.set(wx, top + 0.68, WD / 2 + 0.5); g.add(n);
  g.add(solid(parts));
  return g;
}
const bench = (x: number, y: number, z: number, ry = 0, wood = '#9b7650') => {
  const m = T(x, y, z, ry), q = (g: THREE.BufferGeometry) => g.applyMatrix4(m);
  return [q(box(1.7, 0.08, 0.45, wood, T(0, 0.45, 0))), q(box(1.7, 0.4, 0.07, wood, T(0, 0.8, -0.22))), q(box(0.08, 0.45, 0.42, '#4d5356', T(-0.7, 0.22, 0))), q(box(0.08, 0.45, 0.42, '#4d5356', T(0.7, 0.22, 0)))];
};

/** 자전거길 왼쪽 옛 선로 위의 청록색 객차 라운지, 대여소 천막, 붉은 파라솔, 철도 신호기.
 *  경기도 기사 사진(2026-10-06)의 색과 놓인 차례를 따랐고 객차와 천막은 참고 자료에 보이는 자리에 두었다. 객차의 연꽃은 새로 그렸다. */
function oldTrack(field: TerrainField, s0: number) {
  const g = new THREE.Group(), parts: THREE.BufferGeometry[] = [], r = field.route, track = field.data.def.oldTrack!, C = track.carriage, lat = (s: number) => trackLat(track, s);
  const at = (s: number, l: number) => { const p = r.offset(s, l); return { ...p, y: field.height(p.x, p.z), ry: Math.atan2(p.tx, p.tz) }; };
  const p = at(C, lat(C)), m = T(p.x, p.y + 0.2, p.z, p.ry), q = (x: THREE.BufferGeometry) => parts.push(x.applyMatrix4(m)), teal = '#155f64';
  q(box(2.8, 2.45, 19, teal, T(0, 2.15, 0))); q(box(2.4, 0.4, 18.6, '#124c50', T(0, 3.55, 0))); q(box(2.76, 0.14, 19, '#14595e', T(0, 3.42, 0))); q(box(2.3, 0.4, 15, '#2f3335', T(0, 0.78, 0)));
  for (let i = -3; i <= 3; i++) if (Math.abs(i) !== 2) { q(box(2.84, 0.8, 1.3, '#135f64', T(0, 2.6, i * 2.1))); q(box(2.87, 0.68, 1.16, '#26343a', T(0, 2.6, i * 2.1))); }
  for (const z of [-9.55, 9.55]) q(box(1, 2, 0.06, '#d9ddd8', T(0, 1.95, z)));
  for (const z of [-6.8, -5, 5, 6.8]) q(tint(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 14), '#2a2c2e', T(0, 0.45, z, 0, 0, Math.PI / 2)));
  // 입구 쪽 나무 마루와 계단
  q(box(3.4, 0.9, 2.6, '#6b4634', T(0, 0.4, -11))); for (let i = 0; i < 4; i++) q(box(1.2, 0.8 - i * 0.2, 0.3, '#7a523d', T(2.3 + i * 0.3, (0.8 - i * 0.2) / 2, -11)));
  for (const x of [-1.6, 1.6]) for (const z of [-12.2, -9.9]) q(box(0.06, 1.1, 0.06, '#c9cdca', T(x, 1.4, z)));
  const lotus = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256); const petal = (a: number, l: number, w: number, f: string) => { c.save(); c.translate(128, 176); c.rotate(a); c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-w, -l * 0.55, 0, -l); c.quadraticCurveTo(w, -l * 0.55, 0, 0); c.fill(); c.restore(); };
    for (const s of [-1, 1]) { petal(s * 1.15, 100, 40, '#d9799c'); petal(s * 0.62, 122, 46, '#e592b0'); } petal(0, 136, 50, '#f1b7ca'); c.fillStyle = '#e8c46a'; c.beginPath(); c.arc(128, 172, 12, 0, 7); c.fill();
    c.fillStyle = '#4fae8e'; c.beginPath(); c.ellipse(128, 214, 88, 20, 0, 0, 7); c.fill();
  });
  const lm = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: lotus, transparent: true, alphaTest: 0.3 });
  for (const sx of [-1, 1]) for (const z of [-4.2, 4.2]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), lm); o.applyMatrix4(m.clone().multiply(T(sx * 1.415, 2.1, z, (sx * Math.PI) / 2))); g.add(o); }
  // 대여소 천막과 세워 둔 자전거
  // 인증센터 자판기 바로 옆에 이어진 흰 지붕이다(2025년 사진과 참고 자료의 395~410m)
  for (const [ds, l] of [[-168.2, 7.4], [-163.2, 8.5], [-158.2, 7.4]]) {
    const t = at(s0 + ds, l), M = T(t.x, t.y, t.z, t.ry), u = (x: THREE.BufferGeometry) => parts.push(x.applyMatrix4(M));
    u(cyl(0.06, 3.5, 1.9, 4, '#e4dfd0', T(0, 3.15, 0, Math.PI / 4))); u(box(4.96, 0.28, 4.96, '#ded8c6', T(0, 2.25, 0)));
    for (const a of [-2.4, 2.4]) for (const b of [-2.4, 2.4]) u(box(0.08, 2.2, 0.08, '#d5d6d2', T(a, 1.1, b)));
    u(box(0.05, 1.15, 4.8, '#c9a443', T(2.4, 0.6, 0))); u(box(4.8, 1.15, 0.05, '#c9a443', T(0, 0.6, 2.4)));
  }
  for (let i = 0; i < 11; i++) {
    const t = at(s0 - 167 + i * 0.9, i > 2 && i < 8 ? 6.6 : 5), M = T(t.x, t.y, t.z, t.ry + Math.PI / 2 + 0.35), u = (x: THREE.BufferGeometry) => parts.push(x.applyMatrix4(M)), col = ['#2a63a8', '#30363a', '#d8d9d5', '#3a7f8c'][i % 4];
    for (const z of [-0.52, 0.52]) u(tint(new THREE.TorusGeometry(0.32, 0.022, 5, 16), '#1f2123', T(0, 0.34, z, Math.PI / 2)));
    u(box(0.035, 0.035, 0.62, col, T(0, 0.68, 0.08))); u(box(0.035, 0.5, 0.035, col, T(0, 0.52, -0.2, 0, 0.3))); u(box(0.035, 0.6, 0.035, col, T(0, 0.56, 0.42, 0, -0.35))); u(box(0.035, 0.035, 0.55, col, T(0, 0.42, 0.14, 0, -0.75))); u(box(0.46, 0.03, 0.03, '#202224', T(0, 0.92, 0.34))); u(box(0.13, 0.05, 0.24, '#202224', T(0, 0.84, -0.26)));
  }
  // 음식점 앞 붉은 파라솔(음식점 자리는 OSM)
  for (const [ds, l, col] of [[-12, 12.5, '#b92f33'], [-7.5, 14.5, '#c23a3a'], [-15.5, 15.5, '#b92f33']] as [number, number, string][]) {
    const t = at(s0 + ds, l), M = T(t.x, t.y, t.z, ds), u = (x: THREE.BufferGeometry) => parts.push(x.applyMatrix4(M));
    u(cyl(0.05, 1.45, 0.55, 8, col, T(0, 2.45, 0))); u(cyl(0.025, 0.03, 2.5, 6, '#d9d9d4', T(0, 1.25, 0))); u(cyl(0.5, 0.5, 0.04, 14, '#e8e6df', T(0, 0.72, 0)));
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + ds; u(box(0.42, 0.05, 0.42, '#b33a3c', T(Math.cos(a) * 0.95, 0.43, Math.sin(a) * 0.95, -a))); u(box(0.05, 0.42, 0.42, '#b33a3c', T(Math.cos(a) * 1.16, 0.66, Math.sin(a) * 1.16, -a))); u(cyl(0.16, 0.2, 0.42, 6, '#a53335', T(Math.cos(a) * 0.95, 0.21, Math.sin(a) * 0.95))); }
  }
  // 옛 철도 신호기
  { const t = at(s0 + 30, -7.2), M = T(t.x, t.y, t.z, t.ry), u = (x: THREE.BufferGeometry) => parts.push(x.applyMatrix4(M)); u(cyl(0.07, 0.09, 4.6, 10, '#8b9094', T(0, 2.3, 0))); u(box(0.42, 1.15, 0.12, '#1d1f21', T(0, 4.2, -0.1))); for (const [y, c] of [[4.55, '#4c7d4e'], [4.2, '#a5842f'], [3.85, '#94302a']] as [number, string][]) u(cyl(0.11, 0.11, 0.1, 14, c, T(0, y, -0.18, 0, Math.PI / 2))); u(box(0.55, 0.06, 0.05, '#8b9094', T(0, 3.5, 0))); }
  g.add(solid(parts)); return g;
}

/** 국토종주 인증센터 빨간 부스. 모양과 색은 2025년에 올라온 두 부스의 현장 사진(koreabybike.com)을 보고 만들었고 치수는 어림이다.
 *  이름판의 글자와 안쪽 안내판은 새로 그렸으며 상징 그림과 상표는 넣지 않았다. */
function certBooth(def: CertCenterDef) {
  if (def.look === 'panel') return panelBooth(def);
  const g = new THREE.Group(), red = def.look === 'old' ? '#a8231f' : '#c4262f', dark = def.look === 'old' ? '#8a1c19' : '#a81f28', W = 0.5, H = 2.12, MID = 1.02;
  const parts = [box(1.06, 0.1, 1.06, dark, T(0, 0.05, 0)), box(0.92, 0.02, 0.92, '#9a978f', T(0, 0.11, 0)),
    // 지붕띠: 위아래로 튀어나온 붉은 테 사이에 남색 이름판이 들어간다
    box(1.1, 0.05, 1.1, red, T(0, H, 0)), box(1.02, 0.24, 1.02, red, T(0, H + 0.13, 0)), box(1.14, 0.06, 1.14, red, T(0, H + 0.27, 0)),
    // 도장대와 도장, 인주
    box(0.9, 0.05, 0.42, '#b9b4a8', T(0, MID, -0.24)), box(0.9, 0.1, 0.03, red, T(0, MID - 0.06, -0.04)), box(0.2, 0.035, 0.14, '#22303f', T(0.16, MID + 0.043, -0.2)), box(0.17, 0.012, 0.11, '#2c55a0', T(0.16, MID + 0.066, -0.2)),
    cyl(0.032, 0.032, 0.03, 12, '#2b2b2b', T(-0.12, MID + 0.04, -0.2)), cyl(0.02, 0.026, 0.09, 12, '#7a4a2a', T(-0.12, MID + 0.1, -0.2)), cyl(0.026, 0.02, 0.03, 12, '#7a4a2a', T(-0.12, MID + 0.16, -0.2)),
    // 문 손잡이
    cyl(0.026, 0.026, 0.05, 10, '#c9ccce', T(0.4, MID + 0.02, W + 0.045, 0, Math.PI / 2))];
  for (const x of [-W + 0.035, W - 0.035]) for (const z of [-W + 0.035, W - 0.035]) parts.push(box(0.075, H, 0.075, red, T(x, H / 2, z)));
  for (const s of [-1, 1]) for (const [y, h] of [[0.15, 0.1], [MID, 0.08], [H - 0.06, 0.1]]) parts.push(box(1, h, 0.05, red, T(0, y, s * (W - 0.03)), ), box(0.05, h, 1, red, T(s * (W - 0.03), y, 0)));
  // 뒤쪽은 가운데 살이 있는 두 칸 유리
  parts.push(box(0.05, H, 0.04, red, T(0, H / 2, -W + 0.03)));
  if (def.beside?.includes('solar')) parts.push(box(0.11, 3.3, 0.11, '#7d8285', T(0.72, 1.65, -0.42)), box(0.42, 0.36, 0.2, '#b8bcbc', T(0.72, 2.75, -0.3)), box(0.62, 0.04, 0.66, '#2a3442', T(0.72, 3.38, -0.42, 0, 0.6)), box(0.66, 0.03, 0.7, '#c3c6c6', T(0.72, 3.35, -0.42, 0, 0.6)));
  if (def.beside?.includes('vending')) {
    const u = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => parts.push(box(w, h, d, c, T(-1.2 + x, y, z)));
    u(0.98, 1.8, 0.72, '#e9ebea', 0, 0.94, -0.05); u(1.04, 0.03, 0.8, '#6b6458', 0, 1.86, -0.05); u(0.8, 0.8, 0.02, '#f7f8f8', 0, 1.38, 0.315); u(0.62, 0.17, 0.02, '#5b6166', 0, 0.36, 0.315); u(0.2, 0.3, 0.02, '#c9cdce', 0.16, 0.78, 0.315); u(0.4, 0.3, 0.02, '#cfdfee', -0.2, 0.78, 0.315);
    for (const [k, y] of [1.6, 1.34, 1.08].entries()) { u(0.78, 0.025, 0.05, '#8d9498', 0, y - 0.1, 0.33); for (let i = 0; i < 9; i++) u(0.055, 0.15, 0.04, ['#3b7fc4', '#dfe6ea', '#4aa25a', '#e0b23c', '#2f5f9e', '#b98a4a'][(i * 2 + k) % 6], -0.34 + i * 0.085, y, 0.33); }
  }
  const old = def.look === 'old', plate = old ? '#2c3533' : '#1b2f7e';
  // 옛 부스: 깎은 지붕 모서리, 굵은 모서리 기둥, 문에 붙은 안내문
  if (old) { for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(cyl(0.07, 0.07, H + 0.24, 14, red, T(x * (W - 0.02), H / 2 + 0.12, z * (W - 0.02)))); { const lid = new THREE.CylinderGeometry(0.56, 0.78, 0.12, 4); lid.rotateY(Math.PI / 4); parts.push(tint(lid, red, T(0, H + 0.35, 0)), box(1.04, 0.05, 1.04, dark, T(0, H + 0.005, 0))); } parts.push( box(0.34, 0.5, 0.012, '#2f4f8f', T(-0.2, 1.66, W - 0.02)), box(0.32, 0.26, 0.012, '#eceae2', T(-0.2, 1.24, W - 0.02))); }
  g.add(solid(parts));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.93, H - 0.24, 0.93), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, color: '#d5e6e8', transparent: true, opacity: 0.16, depthWrite: false }));
  glass.position.y = H / 2 + 0.05; g.add(glass);
  // 한 장의 그림에 이름판, 안쪽 안내판, 이용 안내를 함께 그린다
  const tex = canvasTexture(1024, 512, (c) => {
    c.fillStyle = plate; c.fillRect(0, 0, 1024, 208); c.fillStyle = '#fff'; c.textBaseline = 'middle';
    c.textAlign = 'center';
    if (old) { c.font = `600 62px ${FONT}`; c.fillText('자전거길 종주', 512, 56); c.font = `700 80px ${FONT}`; c.fillText(`${def.name} 인증센터`, 512, 144, 940); } else {
    c.font = `600 46px ${FONT}`; c.fillText('자전거 국토 종주 인증센터', 512, 48);
    c.font = `700 104px ${FONT}`; c.textAlign = 'left'; const t = [...def.name].join(' '); c.fillText(t, 60, 138); const w = c.measureText(t).width;
    c.font = `600 34px ${FONT}`; c.textAlign = 'right'; c.fillText(def.en, 984, 160, 900 - w); }
    c.fillStyle = '#2a5a92'; c.fillRect(0, 216, 500, 296); c.fillStyle = '#e8efe6'; c.fillRect(24, 272, 452, 216); c.fillStyle = '#fff'; c.font = `700 32px ${FONT}`; c.textAlign = 'center'; c.fillText('국토종주 자전거길', 250, 246);
    c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; for (const [col, ...p] of [['#c4262f', 60, 300, 150, 318, 220, 350, 300, 380, 330, 430, 420, 466], ['#2a6fb5', 150, 318, 210, 292, 300, 288], ['#3d8f55', 110, 400, 170, 420, 200, 466]] as [string, ...number[]][]) { c.strokeStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
    c.fillStyle = '#f4f3ee'; c.fillRect(512, 216, 512, 296); c.fillStyle = '#1b2f7e'; c.font = `700 40px ${FONT}`; c.fillText('인증수첩에', 768, 300); c.fillText('도장을 찍어 주세요', 768, 356); c.fillStyle = '#c4262f'; c.beginPath(); c.arc(768, 442, 38, 0, 7); c.fill();
  });
  const plane = (w: number, h: number, m: THREE.Matrix4, [x, y, dx, dy]: number[]) => { const p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * dx) / 1024, 1 - (y + (1 - uv.getY(i)) * dy) / 512); return p.applyMatrix4(m); };
  const faces = [0, 1, 2, 3].map((k) => plane(0.95, 0.193, T(0, H + 0.13, 0, (k * Math.PI) / 2).multiply(T(0, 0, 0.515)), [0, 0, 1024, 208]));
  for (const back of [0, Math.PI]) faces.push(plane(0.44, 0.52, T(-0.235, 1.6, -W + (back ? 0.05 : 0.065), back), [0, 216, 500, 296]), plane(0.4, 0.3, T(0.235, 1.62, -W + (back ? 0.05 : 0.065), back), [512, 216, 512, 296]));
  g.add(new THREE.Mesh(merge(faces), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18 })));
  return g;
}

/** 붉은 판벽 부스(밝은광장, 2015년 7월 참고 자료). 정면(+z)이 길을 보고, 출발점 쪽 옆면(-x)의 위 절반이 붉은 판이다. 문은 길 반대쪽에서 열려 있다. 반대편 옆면은 참고 자료에 없어 같은 모양으로 어림했다 */
function panelBooth(def: CertCenterDef) {
  const g = new THREE.Group(), red = '#a31f27', deep = '#7e161d', W = 0.5, H = 2.06, MID = 1.0, parts = [box(1.08, 0.1, 1.08, deep, T(0, 0.05, 0)), box(0.94, 0.02, 0.94, '#5d5a52', T(0, 0.11, 0)),
    box(1.03, 0.2, 1.03, red, T(0, H + 0.12, 0)), box(1.12, 0.05, 1.12, red, T(0, H + 0.245, 0)), box(1.06, 0.03, 1.06, deep, T(0, H + 0.01, 0)), box(0.42, 0.05, 0.9, '#8d877b', T(0.24, MID, 0))];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(box(0.075, H, 0.075, red, T(x * (W - 0.0375), H / 2, z * (W - 0.0375))));
  for (const x of [-1, 1]) { const X = x * (W - 0.02); parts.push(box(0.035, H - MID - 0.02, 0.87, red, T(X, (H + MID) / 2, 0)), box(0.05, 0.07, 1, deep, T(X, MID - 0.01, 0)), box(0.05, 0.09, 1, red, T(X, 0.14, 0))); for (const z of [-0.21, 0.02, 0.25]) parts.push(box(0.035, 0.82, 0.03, red, T(X, 0.57, z))); }
  // 길 쪽 면: 위의 가로 살 넷, 세로 살 셋, 가운데 가로대
  parts.push(box(1, 0.07, 0.05, red, T(0, MID, W - 0.025)), box(1, 0.09, 0.05, red, T(0, 0.14, W - 0.025))); for (let i = 0; i < 4; i++) parts.push(box(0.86, 0.032, 0.05, red, T(0, H - 0.05 - i * 0.055, W - 0.03, 0.5))); for (const x of [-0.215, 0, 0.215]) parts.push(box(0.028, H - 0.36, 0.03, red, T(x, 0.98, W - 0.025)));
  parts.push(box(0.11, 0.13, 0.012, '#dfe0da', T(0.27, 1.42, W + 0.002)));
  // 열린 문: 먼 쪽 뒤 모서리에서 90도 열려 뒤로 뻗는다
  const X = W - 0.02, Z = -W - 0.42; for (const z of [-0.39, 0.39]) parts.push(box(0.045, H - 0.08, 0.07, red, T(X, H / 2 + 0.03, Z + z))); for (const y of [0.16, MID, H - 0.03]) parts.push(box(0.045, 0.08, 0.85, red, T(X, y, Z)));
  g.add(solid(parts));
  const pane = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0, color: '#3d3d2e', transparent: true, opacity: 0.72, side: THREE.DoubleSide }), panes = [box(0.9, H - 0.2, 0.012, '#ffffff', T(0, H / 2 + 0.06, W - 0.04)), ...[-1, 1].map((x) => box(0.012, MID - 0.14, 0.9, '#ffffff', T(x * (W - 0.035), 0.56, 0))), box(0.012, H - 0.2, 0.78, '#ffffff', T(X, H / 2 + 0.06, Z))];
  g.add(new THREE.Mesh(merge(panes), pane));
  const tex = canvasTexture(1024, 200, (c) => { c.fillStyle = '#25302f'; c.fillRect(0, 0, 1024, 200); c.fillStyle = '#cfe0de'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 54px ${FONT}`; c.fillText('자전거길 종주', 512, 48); c.font = `700 88px ${FONT}`; c.fillText(`${def.name} 인증센터`, 512, 134, 940); });
  g.add(new THREE.Mesh(merge([0, 1, 2, 3].map((k) => new THREE.PlaneGeometry(0.98, 0.165).applyMatrix4(T(0, H + 0.12, 0, (k * Math.PI) / 2).multiply(T(0, 0, 0.518))))), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map: tex })));
  return g;
}

function plaza(name: string) {
  const g = new THREE.Group(), parts = [cyl(21, 21, 0.2, 40, '#b9ab93', T(0, 0, 0)), cyl(12, 12, 0.24, 40, '#a08b72', T(0, 0, 0)), cyl(6, 6, 0.28, 32, '#c4b79f', T(0, 0, 0))];
  // 쉼터 지붕
  for (const [x, z] of [[-3.6, -2.4], [3.6, -2.4], [-3.6, 2.4], [3.6, 2.4]]) parts.push(cyl(0.13, 0.13, 3, 8, '#6d533e', T(x - 12, 1.5, z - 3)));
  parts.push(box(9, 0.2, 6.4, '#6d533e', T(-12, 3.05, -3)), gable(7, 9.6, 1.3, '#556b5a', T(-12, 3.1, -3, Math.PI / 2)));
  for (const [x, z, a] of [[-13.5, -3, 0], [-10.5, -3, 0], [10, 6, -0.9], [13, 1, -1.5], [9, -8, 0.6]]) parts.push(...bench(x, 0.1, z, a));
  // 자전거 거치대
  for (let i = 0; i < 9; i++) parts.push(tint(new THREE.TorusGeometry(0.42, 0.035, 5, 14, Math.PI), '#8f999e', T(5 + i * 0.75, 0.1, 13, Math.PI / 2)));
  g.add(solid(parts));
  const b = board(signTexture(640, 200, '#1d5fa8', (c) => { c.fillStyle = '#fff'; c.font = `700 104px ${FONT}`; c.fillText(name, 320, 104); }), 4.2, 1.3);
  b.position.set(0, 2.6, 17); g.add(b);
  g.add(solid([box(4.3, 1.4, 0.07, '#e6eaec', T(0, 2.6, 17)), box(0.16, 2.6, 0.16, '#8b9296', T(-1.7, 1.3, 17)), box(0.16, 2.6, 0.16, '#8b9296', T(1.7, 1.3, 17))]));
  return g;
}

const LETTER = '#2f55a8';
/** 배경 없는 글자판 */
function letters(text: string, sub: string, w: number, h: number) {
  const tex = canvasTexture(1024, 384, (g) => { g.clearRect(0, 0, 1024, 384); g.textAlign = 'center'; g.fillStyle = LETTER; g.font = `700 210px ${FONT}`; g.fillText([...text].join(' '), 512, 200); g.font = `600 84px ${FONT}`; g.fillText(sub, 512, 330); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, map: tex, transparent: true, alphaTest: 0.3 }));
}
const blueSign = (text: string, w: number, h: number) => board(signTexture(1024, Math.round((1024 * h) / w), '#1f63c4', (c) => { const k = Math.round((1024 * h) / w); c.fillStyle = '#fff'; c.font = `700 ${Math.round(k * 0.62)}px ${FONT}`; c.fillText(text, 512, k * 0.54); }), w, h);

/** 지금의 전철역. 모양과 색은 2009년 현장 사진(Integral, CC BY-SA 2.0 KR)을 따랐고 치수는 사진에서 어림했다.
 *  선로 방향이 z, 자전거길 쪽이 -x. ground 는 선로면에서 땅까지의 높이(음수) */
function railStation(name: string, ground: number, base?: { x: number; y: number; z: number; tx: number; tz: number }, front?: { x: number; y: number; z: number; ry: number }) {
  const g = new THREE.Group(), L = 150, white = '#eef0ee', glass = '#6fa7ad', frame = '#dfe4e3';
  const parts = [box(4, 1, L, '#c9c7bf', T(-8.4, 0.5, 0)), box(4, 1, L, '#c9c7bf', T(8.4, 0.5, 0)), box(21, 1.3, L, '#b5b2a8', T(0, -1.25, 0))];
  for (let z = -66; z <= 66; z += 13.2) for (const x of [-7.5, 7.5]) parts.push(cyl(0.95, 0.95, -ground, 14, '#d9d9d3', T(x, ground / 2 - 1, z)));
  const arched = name === '운길산역';
  for (const s of [-1, 1]) {
    // 승강장 바깥 유리벽과 흰 외장띠
    parts.push(box(0.3, 3.2, L, white, T(s * 10.6, -0.9, 0)));
    for (const y of [-0.1, -0.9, -1.7]) parts.push(box(0.36, 0.09, L, '#5d6469', T(s * 10.6, y, 0)));
    parts.push(box(0.12, 3, L, glass, T(s * 10.6, 2.3, 0)));
    for (let z = -L / 2; z <= L / 2; z += 5) parts.push(box(0.2, 3.3, 0.14, frame, T(s * 10.62, 2.4, z)));
    parts.push(box(0.2, 0.12, L, frame, T(s * 10.62, 2.4, 0)), box(0.2, 0.12, L, frame, T(s * 10.62, 3.85, 0)));
    // 지붕: 운길산역은 길이 방향으로 크게 휜 트러스 지붕, 양수역은 낮은 평지붕
    const R = 50, N = 20, y = (z: number) => (arched ? 5.2 + 4.6 * (1 - (z / R) ** 2) : 5.2);
    for (let i = 0; i < N; i++) {
      const z0 = -R + (2 * R * i) / N, z1 = -R + (2 * R * (i + 1)) / N, zm = (z0 + z1) / 2, dy = y(z1) - y(z0), len = Math.hypot(z1 - z0, dy), rx = -Math.atan2(dy, z1 - z0);
      parts.push(box(8.6, 0.22, len + 0.05, '#7f878a', T(s * 7.6, y(zm) + 0.9, zm, 0, rx)), box(0.35, 0.75, len + 0.05, '#d3d6d4', T(s * 11.9, y(zm) + 0.85, zm, 0, rx)));
      if (arched) {
        parts.push(box(0.16, 0.16, len, '#6f787b', T(s * 9, y(zm) - 0.75, zm, 0, rx)));
        const w = Math.atan2(1.5, len);
        parts.push(box(0.11, 0.11, Math.hypot(len, 1.5), '#6f787b', T(s * 9, y(zm), zm, 0, rx + (i % 2 ? w : -w))));
      }
      if (i % 4 === 2) parts.push(box(0.35, y(zm) - 0.2, 0.35, '#8b9396', T(s * 9, y(zm) / 2 + 0.6, zm)));
    }
  }
  // 정면(자전거길 쪽)
  const f = new THREE.Group(), q: THREE.BufferGeometry[] = [], H = -ground;
  f.position.set(-10.9, ground, 0); f.rotation.y = -Math.PI / 2;
  if (base && front) {
    // 정면을 길 옆 실제 자리(z=9 벽면)로 옮기고, 선로까지 이어지는 몸채를 뒤에 둔다
    const own = new THREE.Matrix4().makeRotationY(Math.atan2(base.tx, base.tz)).setPosition(base.x, base.y, base.z).invert().multiply(T(front.x, front.y, front.z, front.ry).multiply(T(0, 0, -9)));
    own.decompose(f.position, f.quaternion, f.scale); q.push(box(24, 7.8, 16, '#e3e5e3', T(12, 3.9, -7.6)), box(24.6, 0.3, 16.4, '#c4c8c7', T(12, 7.9, -7.6)));
  }
  if (arched) {
    q.push(box(7.4, 0.9, 5, white, T(0, 4.6, 3)), box(9, 3.8, 0.3, '#43525a', T(0, 2, -1)), box(5.5, 3.9, 4, '#e4e8e6', T(-9, 2, -0.5)), box(5.2, 1.6, 0.1, glass, T(-9, 2.4, 1.56)));
    for (const x of [-3, 3]) q.push(cyl(0.5, 0.5, 4.2, 14, white, T(x, 2.1, 4.8)));
    const b = blueSign('운길산  Ungilsan', 7, 0.85); b.position.set(0, 4.62, 5.52); f.add(b);
    const n = letters(name, 'Ungilsan Station', 9, 3.4); n.position.set(9, H - 0.75, 0.2); f.add(n);
  } else {
// 참고 자료 21번(2015년 7월)에서 잰 정면. x 는 노선 거리 - 6018.5, z=9 가 벽면
    const pale = '#cdcec8', gray = '#aeafa9', seam = '#a3a59f', slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: string) => q.push(box(x1 - x0, y1 - y0, z1 - z0, c, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
    // 왼쪽: 계단을 따라 비스듬히 내려가는 벽
    const sh = new THREE.Shape([[-17.7, 0], [0, 0], [0, 13], [-7.2, 13], [-7.2, 10.9], [-13.5, 6.8], [-17.7, 4.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    q.push(tint(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), pale, T(0, 0, 8.5)));
    slab(-7.2, 29, 0, 12.8, -6, 4, pale); slab(0, 29, 5.4, 13, 4, 9, pale); slab(11, 29, 0, 5.4, 4, 9, pale); slab(-7.4, 29.3, 12.95, 13.2, 3.6, 9.3, gray);
    // 뒤의 유리 계단실 두 채
    for (const [x0, x1, h] of [[-20.4, -9, 9.7], [-27, -20.4, 7.4]]) { slab(x0, x1, 0, h, 1.5, 7.4, glass); for (let x = x0; x <= x1 + 0.01; x += 1.6) slab(x - 0.06, x + 0.06, 0, h, 7.4, 7.5, frame); for (let y = 1.7; y < h; y += 1.7) slab(x0, x1, y - 0.05, y + 0.05, 7.4, 7.5, frame); slab(x0 - 0.7, x1 + 0.3, h, h + 0.35, 0.8, 8.3, white); }
    // 긴 창과 두툼한 테
    slab(-13.4, -0.7, 1.3, 4.05, 9, 9.22, gray); slab(-12.7, -1.3, 2, 3.5, 9.1, 9.26, '#3d4a50'); for (let x = -12.7; x <= -1.2; x += 1.9) slab(x - 0.05, x + 0.05, 2, 3.5, 9.2, 9.3, '#d5d8d6'); slab(-12.7, -1.3, 2.95, 3.03, 9.2, 9.3, '#d5d8d6');
    // 외장판 이음매
    for (let x = -15; x < 0; x += 2.1) slab(x - 0.02, x + 0.02, 0, x < -13.5 ? 5.6 : x < -7.2 ? 7 : 12.8, 9, 9.02, seam); for (const y of [1.3, 4.05, 5.4, 6.7]) slab(y > 6 ? -13 : -16, 0, y - 0.02, y + 0.02, 9, 9.02, seam);
    for (let x = 13; x < 29; x += 2.1) slab(x - 0.02, x + 0.02, 0, 5.9, 9, 9.02, seam); slab(11, 29, 1.3, 1.34, 9, 9.02, seam); slab(14, 27, 2.1, 3.3, 9, 9.1, '#3d4a50');
    // 위층의 가로 살
    slab(-5.4, 29, 6.2, 12.6, 9, 9.04, '#9c9f9b'); for (let y = 6.3; y < 12.6; y += 0.42) slab(-5.6, 29.1, y, y + 0.2, 9.04, 9.3, '#e4e5e1');
    // 안으로 들어간 출입구
    slab(0, 11, 0, 5.4, 3.8, 4, '#83867f'); slab(0.9, 4.6, 0, 3, 4, 4.1, '#22292d'); slab(5.6, 11, 0, 5.4, 4, 6.4, '#cfd0cb'); slab(6.8, 9.6, 2.1, 3.7, 6.4, 6.5, '#7e9095'); slab(5.6, 11, 1.25, 1.45, 6.4, 6.46, '#2a66b4'); slab(2.7, 2.78, 0, 3, 4.1, 4.16, '#b9bebd');
    slab(-0.6, 14.2, 5.4, 6.25, 8.9, 11.35, '#dfe0dc'); slab(-0.6, 14.2, 5.36, 5.42, 9, 11.3, '#9a9c97');
    for (const x of [3, 9]) q.push(cyl(0.21, 0.21, 5.4, 18, '#d3d4cf', T(x, 2.7, 10.7)));
    const b = blueSign('←  ① 출입구     양수  Yangsu', 11, 0.92); b.position.set(8, 5.84, 11.4); f.add(b);
    const n = letters(name, 'Yangsu Station', 7, 2.6); n.position.set(20, 14.6, 8.6); f.add(n);
    // 길 건너편 가장자리의 파란 세로 간판
    const v = board(signTexture(192, 800, '#1f63c4', (c) => { c.fillStyle = '#fff'; c.font = `600 40px ${FONT}`; c.fillText('KORAIL', 96, 50); c.font = `700 130px ${FONT}`; [...name].forEach((ch, i) => c.fillText(ch, 96, 170 + i * 160)); c.font = `600 40px ${FONT}`; c.fillText('Yangsu', 96, 640); c.fillText('Station', 96, 690); }), 1.25, 5);
    // 44번 앞·오른쪽 참고 자료 두 장에서 푼 자리: 볼라드 뒤, 자전거 세워 둔 나무 앞
    const vr = -Math.PI / 2 + 0.45; v.position.set(9 + Math.sin(vr) * 0.2, 4.05, 22.2 + Math.cos(vr) * 0.2); v.rotation.y = vr; f.add(v); q.push(box(1.35, 6.6, 0.34, '#1d2530', T(9, 3.3, 22.2, vr)));
  }
  f.add(solid(q)); g.add(f, solid(parts));
  return g;
}

/** 두물머리 느티나무. 2022년 10월 사진(S h y numis, CC BY-SA 4.0)의 물든 색과 퍼진 모양을 따랐다 */
function greatTree() {
  const parts = [cyl(6, 6.4, 0.5, 20, '#a79c88', T(0, 0.1, 0))];
  const tree = (ox: number, oz: number, k: number, cols: string[]) => {
    for (const [a, l] of [[0, 0.1], [2.1, 0.28], [4.2, 0.28]]) parts.push(cyl(0.35 * k, 0.75 * k, 8 * k, 8, '#4a3a2d', T(ox + Math.cos(a) * k, 4 * k, oz + Math.sin(a) * k, a, 0, -l)));
    const at: [number, number, number, number][] = [[0, 13, 0, 4.6], [5, 10.5, 1, 3.8], [-4.8, 9.6, -1, 3.6], [1, 9.4, 5, 3.6], [-1, 10, -5, 3.6], [3, 14.4, -2, 3], [-2.4, 15, 2, 2.8], [7, 7.6, -2, 2.6]];
    at.forEach(([x, y, z, r], i) => parts.push(tint(new THREE.IcosahedronGeometry(r * k, 2), cols[i % cols.length], T(ox + x * k, y * k, oz + z * k, i, 0, 0, 1, 0.78, 1))));
  };
  tree(0, 0, 1, ['#b9802f', '#a87432', '#8d7a36']); tree(-10, 3, 0.62, ['#a8582c', '#b56a30']);
  const g = new THREE.Group(); g.add(solid(parts)); return g;
}
