import type { Pace } from '../core/pace';
import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { hanLook, yardWorld, type HanYardDef } from '../sections/hangang-parts';
import { merge, resample, sweep, type Station } from './geo';
import { aged, sideAge } from './asphalt';
import { drape, metric } from './trail';
import { tuft, type HanSkin } from './hangang-kit';
import { rng } from '../core/math';

/** 노선과 나란하지 않은 바닥(갈림목 마당, 회전교차로의 고리와 섬). 자리 틀은 지도 위의 점과 방위라 노선이 굽어도 모양이 지켜진다 */
export async function buildYards(pace: Pace, yards: HanYardDef[], field: TerrainField, paving: THREE.Material, skinOf: (k: HanSkin, shade?: number, tone?: string) => THREE.Material, paint: Record<string, THREE.Material>, group: THREE.Group) {
  const route = field.route;
  /** 포장 윗면의 높이. 노선 둘레의 평평한 곳에서는 자전거길보다 2cm 낮다 */
  const top = (x: number, z: number) => { const h = route.nearest(x, z, 16), y = field.height(x, z) + 0.165; return h && Math.abs(h.lateral) < route.flat(h.s, h.lateral) ? (Math.abs(h.lateral) < 2.3 ? h.y - 0.02 : Math.max(y, h.y - 0.02)) : y; };
  const kerbMat = (c: string) => { let m = kerbs.get(c); if (!m) kerbs.set(c, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 }))); return m; }, kerbs = new Map<string, THREE.Material>();
  /** 노면에 칠한 면(횡단 띠, 화살표). 포장 재질이 앞으로 당겨 그려지니 그보다 더 당긴다 */
  const markMat = (c: string, more: number) => { let m = inks.get(c + more); if (!m) inks.set(c + more, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4 - more, polygonOffsetUnits: -8 - more * 3 }))); return m; }, inks = new Map<string, THREE.Material>();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, floor = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.dry = true; if (floor) o.userData.floor = true; group.add(o); };
  /** 줄은 색마다 한 덩이로 묶는다 */
  const ink = new Map<THREE.Material, THREE.BufferGeometry[]>(), draw = (g: THREE.BufferGeometry, m: THREE.Material) => { const l = ink.get(m); if (l) l.push(g); else ink.set(m, [g]); }, flush = () => { for (const [m, l] of ink) add(merge(l), m); ink.clear(); };
  for (const y of yards) {
    const W = yardWorld(y);
    for (const f of y.faces ?? []) {
      if (pace.due) await pace.rest();
      const pts = f.poly.map(([d, l]) => new THREE.Vector2(l, d)), hole = f.hole?.map(([d, l]) => new THREE.Vector2(l, d)), all = [...pts, ...(hole ?? [])];
      const pos: number[] = [], uv: number[] = [], put = (v: THREE.Vector2) => { const [x, z] = W(v.y, v.x); pos.push(x, top(x, z) + (f.up ?? 0), z); if (f.skin) uv.push(v.x / 4, v.y / 4); else uv.push(v.x, v.y); };
      // 큰 삼각형은 땅의 굽이를 따르도록 1.6m 아래로 쪼갠다
      const cut = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2, n = 0) => {
        const e = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], k = e.indexOf(Math.max(...e));
        if (e[k] > ((f.up ?? 0) > 0 ? 3 : 1.6) && n < 14) { const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], m = p.clone().add(q).multiplyScalar(0.5); cut(p, m, r, n + 1); cut(m, q, r, n + 1); return; }
        const up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; put(a); put(up ? b : c); put(up ? c : b);
      };
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, hole ? [hole] : [])) cut(all[i], all[j], all[k]);
      const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      if (f.tufts) {
        const box = new THREE.Box2().setFromPoints(pts), size = box.getSize(new THREE.Vector2()), r = rng(Math.round(y.at[0]) + pts.length), o = new THREE.Object3D(), list: THREE.Matrix4[] = [], q: number[] = [], t: number[] = [], up: number[] = [];
        const inside = (u: number, v: number) => { let c = false; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (a.y > v !== b.y > v && u < ((b.x - a.x) * (v - a.y)) / (b.y - a.y) + a.x) c = !c; }); return c; };
        for (let i = size.x * size.y * f.tufts; i > 0; i--) { const u = box.min.x + r() * size.x, v = box.min.y + r() * size.y, k = 0.06 + 0.13 * r() * r(); if (!inside(u, v)) continue; const [x, z] = W(v, u); o.position.set(x, top(x, z) - 0.02, z); o.rotation.y = r() * 6.3; o.scale.set(k * 1.7, k, k * 1.7); o.updateMatrix(); list.push(o.matrix.clone()); }
        for (const [c, s] of [[0.5, 0], [0, 0.5]]) { q.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 0, -s, c, 1, s, -c, 1, -s); t.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let e = 0; e < 6; e++) up.push(0, 1, 0); }
        const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); blade.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
        const blades = new THREE.MeshStandardMaterial({ map: tuft(false), alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1, metalness: 0 }); // 뒤집힌 면도 위에서 빛을 받는다
        blades.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
        const m = new THREE.InstancedMesh(blade, blades, list.length), c = new THREE.Color(); list.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.set(['#d6c894', '#bfae7c', '#a3a45c', '#dccf9e'][i % 4])); }); m.computeBoundingSphere(); m.receiveShadow = true; m.userData.dry = true; group.add(m);
      }
      if (f.skin) add(g, skinOf(f.skin, 1, f.tint), true); else if (f.color) add(g, (f.up ?? 0) > 0.03 ? markMat(f.color, (f.up ?? 0) > 0.04 ? 2 : 0) : kerbMat(f.color), true); else { g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(n).fill(1000), 1)); g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(n).fill(aged(hanLook({ base: f.hue ?? 'asphalt', edge: 'none', plain: true, dark: f.dark }), f.fresh ? 'fresh' : undefined)), 1)); if (f.fresh) { const t = new Float32Array(n * 4); for (let i = 0; i < n; i++) t[i * 4] = f.fresh; g.setAttribute('tn', new THREE.BufferAttribute(t, 4)); } add(g, paving, true); }
    }
    /** 땜질 자국이 없는 새 포장 옆의 길은 같은 노면으로 */
    const age = sideAge(field.data.def, route.nearest(y.at[0], y.at[1], 60)?.s ?? -1) === 'smooth' ? 'smooth' as const : undefined;
    for (const q of y.sills ?? []) { const h = q.w / 2, up = field.water + q.up; add(sweep(resample(q.pts, 4).map((p) => ({ ...p, y: up })), [[-h - 0.5, -2.5], [-h, 0], [h, 0], [h + 0.5, -2.5]]), kerbMat(q.color)); }
    for (const w of y.ways ?? []) {
      if (pace.due) await pace.rest();
      const st = resample(w.pts, 2);
      for (const q of w.bands) { const mid = (q.lat[0] + q.lat[1]) / 2, h = (q.lat[1] - q.lat[0]) / 2, u = [-h - 0.15, -h, -h / 2, 0, h / 2, h, h + 0.15], path = st.map((p) => ({ ...p, x: p.x - p.tz * mid, z: p.z + p.tx * mid })), g = drape(path, u, field, 0.165), e = g.attributes.position, v = g.attributes.uv; for (let i = 0; i < e.count; i++) { const k = i % 7; e.setY(i, k && k < 6 ? top(e.getX(i), e.getZ(i)) + (q.up ?? 0) : top(e.getX(i), e.getZ(i)) - 0.3); if (q.skin) v.setXY(i, u[k] / 4, v.getY(i) / 4); }
        /* 넘침 점검(scripts/check-overgrow.mjs)이 옆길도 재도록 가운데 선과 반폭을 남긴다 */ if (!q.dark) (group.userData.ways ??= []).push({ h, p: path.map((c) => [c.x, top(c.x, c.z), c.z]) }); g.computeVertexNormals(); if (q.skin) add(g, skinOf(q.skin, 1, q.tint), true); else add(metric(g, u, h, aged(hanLook({ base: q.hue, edge: q.edge ?? 'none', plain: !q.line, dark: q.dark }), age)), paving, true); }
      for (const q of w.lines ?? []) { const h = (q.w ?? 0.12) / 2; add(sweep(st.map((p) => { const x = p.x - p.tz * q.lat, z = p.z + p.tx * q.lat; return { ...p, x, z, y: top(x, z) + 0.028 + (q.up ?? 0) }; }), [[-h, 0], [h, 0]]), paint[q.color]); }
    }
    /** 꺾은선을 1m 마디의 띠로 잇는다 */
    const run = (pts: [number, number][], dy: number): Station[] => {
      const o: Station[] = []; pts.forEach(([d, l], i) => { if (!i) { const [x, z] = W(d, l); o.push({ x, y: top(x, z) + dy, z, tx: 0, tz: 1 }); return; } const [d0, l0] = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(d - d0, l - l0))); for (let k = 1; k <= n; k++) { const [x, z] = W(d0 + ((d - d0) * k) / n, l0 + ((l - l0) * k) / n); o.push({ x, y: top(x, z) + dy, z, tx: 0, tz: 1 }); } });
      const loop = Math.hypot(o[0].x - o[o.length - 1].x, o[0].z - o[o.length - 1].z) < 0.01, n = o.length; o.forEach((q, i) => { const a = o[i ? i - 1 : loop ? n - 2 : 0], b = o[i < n - 1 ? i + 1 : loop ? 1 : n - 1], h = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / h; q.tz = (b.z - a.z) / h; }); return o;
    };
    for (const q of y.lines ?? []) {
      if (pace.due) await pace.rest();
      const h = (q.w ?? 0.12) / 2, seg: [number, number][][] = [];
      if (!q.dash) seg.push(q.pts); else { const [on, off] = q.dash; let at = 0; for (let i = 1; i < q.pts.length; i++) { const [a, b] = [q.pts[i - 1], q.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (t: number): [number, number] => [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]; for (; at < L; at += on + off) seg.push([P(at), P(Math.min(L, at + on))]); at -= L; } }
      for (const s of seg) {
        const st = run(s, 0.016); if (q.wide) for (const c of st) for (const l of [-h - 0.1, h + 0.1]) c.y = Math.max(c.y, top(c.x - c.tz * l, c.z + c.tx * l) + 0.028);
        draw(sweep(st, [[-h, 0], [h, 0]]), paint[q.color]);
      }
    }
    flush();
    for (const q of y.kerbs ?? []) add(sweep(run(q.pts, 0), [[-q.w / 2, -0.2], [-q.w / 2, q.h - 0.02], [-q.w / 2 + 0.02, q.h], [q.w / 2 - 0.02, q.h], [q.w / 2, q.h - 0.02], [q.w / 2, -0.2]]), kerbMat(q.color ?? '#a9a69b'));
  }
}
