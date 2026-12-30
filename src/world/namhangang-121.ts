import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { BeamBatch, box, cyl, gable, merge, T, tint } from './geo';
import { inkNow, canvasTexture } from './textures';
import { weathered } from './weather';

/** 121.05km 오른쪽: 가드레일 바로 밖에 한 줄로 선 옥수수, 돌담 위의 흰 살 울타리, 지붕에 태양광 판을 얹은 황토빛 벽돌집(2026년 10월 참고 자료).
 *  집의 자리와 방향은 참고 자료, 높이는 카메라 높이 2.4m 를 자로 삼은 어림이다 */
const HOUSE = { x: [52080, 52087], z: [59556.5, 59573.5] } as const, YARD = { x: 52078.4, z: [59552, 59582] } as const;
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, ...o });

export function farm121(field: TerrainField, g: THREE.Group, from: number) {
  const add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); }, r = rng(121);
  const road = field.route.at(from).y, floor = road + 0.8, paint = weathered(std('#ffffff', { vertexColors: true }), 0.6);
  const [x0, x1] = HOUSE.x, [z0, z1] = HOUSE.z, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, L = z1 - z0, EAVE = 2.9, RISE = 1.9;
  // 마당과 벽, 지붕
  const brick = std('#ffffff', { map: inkNow(canvasTexture(512, 512, (c) => { c.fillStyle = '#b98a55'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 32; y++) for (let x = -1; x < 8; x++) { c.fillStyle = `hsl(${29 + r() * 7},${38 + r() * 12}%,${50 + r() * 10}%)`; c.fillRect(x * 64 + (y % 2) * 32 + 1, y * 16 + 1, 62, 14); } })) });
  const wall = (w: number, m: THREE.Matrix4) => { const p = new THREE.PlaneGeometry(w, EAVE), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.8, uv.getY(i) * EAVE / 2.4); add(p.applyMatrix4(m), brick); };
  brick.map!.wrapS = brick.map!.wrapT = THREE.RepeatWrapping;
  wall(L, T(x0, floor + EAVE / 2, cz, -Math.PI / 2)); wall(L, T(x1, floor + EAVE / 2, cz, Math.PI / 2)); wall(W, T(cx, floor + EAVE / 2, z0, Math.PI)); wall(W, T(cx, floor + EAVE / 2, z1));
  const half = W / 2 + 0.55, tilt = Math.atan2(RISE, W / 2), len = half / Math.cos(tilt), slope = (e: number, up: number, z = cz) => T(cx + (e * half) / 2, floor + EAVE + RISE - (half * Math.tan(tilt)) / 2 + up, z, 0, 0, -e * tilt);
  const solid = [
    gable(W, L, RISE, '#b98d5b', T(cx, floor + EAVE, cz)), ...[-1, 1].map((e) => box(len, 0.14, L + 1, '#7a5140', slope(e, 0.08))), ...[-1, 1].map((e) => box(0.12, 0.2, L + 1, '#d9d4c6', T(cx + e * half, floor + EAVE + RISE - half * Math.tan(tilt), cz))),
    box(13, 1.6, 30, '#a59c8b', T(YARD.x + 6.5, floor - 0.8, (YARD.z[0] + YARD.z[1]) / 2)), box(0.3, 0.6, 30, '#aea692', T(YARD.x, floor - 0.12, (YARD.z[0] + YARD.z[1]) / 2)),
    cyl(0.12, 0.17, 8.5, 12, '#a7a49b', (() => { const p = field.route.offset(from + 13, 7.6); return T(p.x, field.height(p.x, p.z) + 4.1, p.z); })()),
  ];
  // 길 쪽 벽의 흰 창틀과 초록 커튼
  for (const [z, w] of [[60.4, 3.4], [69.6, 2.6]] as const) { const y = floor + 1.65; solid.push(box(0.12, 1.75, w, '#e6e2d6', T(x0 - 0.04, y, 59500 + z)), box(0.04, 1.5, w * 0.5, '#2f8f72', T(x0 - 0.11, y, 59500 + z))); for (const e of [-1, 1]) solid.push(box(0.04, 1.5, w * 0.2, '#5d6a6b', T(x0 - 0.11, y, 59500 + z + e * w * 0.37))); }
  add(merge(solid), paint);
  // 태양광 판 두 벌: 길 쪽(서쪽) 지붕면
  const cells = std('#ffffff', { roughness: 0.35, metalness: 0.1, map: canvasTexture(1024, 768, (c) => { c.fillStyle = '#c9ced1'; c.fillRect(0, 0, 1024, 768); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = i * 256 + 8, y = j * 256 + 8, q = c.createLinearGradient(x, y, x + 240, y + 240); q.addColorStop(0, '#27344d'); q.addColorStop(1, '#3a4b68'); c.fillStyle = q; c.fillRect(x, y, 240, 240); c.fillStyle = 'rgba(170,184,204,0.35)'; for (let k = 1; k < 6; k++) c.fillRect(x + k * 40, y, 2, 240); for (let k = 1; k < 10; k++) c.fillRect(x, y + k * 24, 240, 1); } }) });
  for (const z of [cz - 4.3, cz + 4.3]) add(new THREE.PlaneGeometry(7.2, 3.7).applyMatrix4(T(0, 0, 0, 0, -Math.PI / 2)).applyMatrix4(T(0, 0, 0, -Math.PI / 2)).applyMatrix4(slope(-1, 0.24, z)), cells);
  // 돌담: 마당 앞, 밭에서 2m 남짓
  const stone = std('#ffffff', { map: inkNow(canvasTexture(2048, 256, (c) => { c.fillStyle = '#4d463b'; c.fillRect(0, 0, 2048, 256); for (let row = 0; row < 4; row++) for (let x = -40 + row * 23; x < 2048;) { const w = 60 + r() * 90, h = 62 + r() * 8, y = row * 64 + 2; c.fillStyle = `hsl(${34 + r() * 10},${9 + r() * 8}%,${50 + r() * 17}%)`; c.beginPath(); c.moveTo(x + 8, y + r() * 9); c.lineTo(x + w - 9, y + r() * 9); c.lineTo(x + w - 3, y + h * 0.5); c.lineTo(x + w - 10, y + h - 6 - r() * 6); c.lineTo(x + 10, y + h - 5 - r() * 6); c.lineTo(x + 2, y + h * 0.45); c.fill(); x += w; } })) });
  const foot = floor - 2.6; add(new THREE.PlaneGeometry(30, 2.3).applyMatrix4(T(0, 0, 0, 0, -0.12)).applyMatrix4(T(YARD.x - 0.28, foot + 1.15, (YARD.z[0] + YARD.z[1]) / 2, -Math.PI / 2)), stone);
  // 흰 살 울타리와 그 위로 넘어온 덩굴
  const pale = new BeamBatch(), V = (z: number, h: number) => new THREE.Vector3(YARD.x, floor + 0.18 + h, z); for (let z: number = YARD.z[0]; z <= YARD.z[1]; z += 0.17) pale.add(V(z, 0), V(z, 1.05), 0.035); for (const h of [0.16, 0.86]) pale.add(V(YARD.z[0], h), V(YARD.z[1], h), 0.045); g.add(pale.build(std('#dfe0da'), false));
  // 옥수수: 굵은 대와 활처럼 휜 긴 잎
  const P: number[] = [], C: number[] = [], tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, q: THREE.Color) => { for (const v of [a, b, c]) { P.push(v.x, v.y, v.z); C.push(q.r, q.g, q.b); } };
  const blade = (o: THREE.Vector3, a: number, reach: number, w: number, lift: number, q: THREE.Color) => { const n = 5, at = (t: number, e: number) => { const wide = w * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) * e, d = reach * t; return new THREE.Vector3(o.x + Math.cos(a) * d - Math.sin(a) * wide, o.y + lift * (2.4 * t - 2.9 * t * t), o.z + Math.sin(a) * d + Math.cos(a) * wide); }; for (let i = 0; i < n; i++) { const [a0, a1, b0, b1] = [at(i / n, -1), at(i / n, 1), at((i + 1) / n, -1), at((i + 1) / n, 1)]; tri(a0, a1, b1, q); tri(a0, b1, b0, q); } };
  const stalks: THREE.BufferGeometry[] = [];
  for (let s = from - 22; s < from + 12; s += 0.42 + r() * 0.3) {
    const p = field.route.offset(s, 6.45 + (r() - 0.5) * 0.7), y = field.height(p.x, p.z) - 0.05, h = 1.55 + r() * 0.6, turn = r() * Math.PI; stalks.push(cyl(0.012, 0.022, h, 5, '#5f7336', T(p.x, y + h / 2, p.z)));
    for (let i = 0; i < 9; i++) blade(new THREE.Vector3(p.x, y + h * (0.2 + i * 0.09), p.z), turn + (i % 2) * Math.PI + (r() - 0.5) * 0.7, 0.6 + r() * 0.4, 0.06, 0.42 + r() * 0.2, new THREE.Color().setHSL(0.26 + r() * 0.03, 0.5, 0.13 + r() * 0.07));
    for (let i = 0; i < 5; i++) blade(new THREE.Vector3(p.x, y + h, p.z), r() * 6.28, 0.16, 0.008, 0.5, new THREE.Color('#7a683a'));
  }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); leaf.computeVertexNormals(); add(leaf, std('#a9b58c', { vertexColors: true, side: THREE.DoubleSide })); add(merge(stalks), paint);
  // 울타리 남쪽 반을 덮은 덩굴 잎
  const vine: THREE.BufferGeometry[] = []; for (let i = 0; i < 2200; i++) { const z = 59565 + r() * 17, k = 0.2 + r() * 0.16; vine.push(tint(new THREE.PlaneGeometry(k, k), new THREE.Color().setHSL(0.24 + r() * 0.05, 0.4, 0.17 + r() * 0.14), T(YARD.x - 0.05 - r() * 0.3, floor + 0.05 + r() * 1.3, z, r() * 6.28, r() * 2 - 1))); } add(merge(vine), std('#8a9a74', { vertexColors: true, side: THREE.DoubleSide }));
}
