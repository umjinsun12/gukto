import * as THREE from 'three';
import { clearNear } from './tree-models';
import { own } from '../core/disposer';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import { foliageLighting } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import type { WaysideDef } from '../sections/types';
import { reach } from './canal-east';
import { shadeOf } from './namhangang-leaves';

/** 줄기가 가는 나무. 숲 나무 모형은 줄기가 굵고 잎이 한 덩어리라 물가의 어린 가로수와 바닷가 솔숲에 맞지 않는다.
 *  - seapine 해송: 휘고 기운 가는 줄기, 층을 이룬 납작한 진녹색 수관(지점 2, 정서진 사진)
 *  - slim 느티·벚 가로수: 곧은 줄기에서 비스듬히 벌어진 성긴 수관(지점 2, 12, 19, 23)
 *  - spire 은행·튤립나무: 위로 뾰족하고 성긴 수관(지점 14, 21, 25)
 *  - sakura 다 자란 벚나무: 낮게 갈라진 굵고 짙은 줄기, 옆으로 넓은 수관(남한강 73번) */
export type SlimSpecies = 'seapine' | 'slim' | 'spire' | 'sakura';
export const isSlim = (s: string): s is SlimSpecies => s === 'seapine' || s === 'slim' || s === 'spire';
type V3 = THREE.Vector3;
const VARIANTS = 4, CHUNK = 90;
/** 그림 한 장: 왼쪽 두 칸 솔잎 뭉치, 셋째 칸 잔가지 잎, 넷째 칸 껍질(위 절반 소나무, 아래 절반 활엽수) */
function atlas(cell: number, anisotropy: number) {
  const c = document.createElement('canvas'); c.width = cell * 4; c.height = cell; const g = c.getContext('2d')!, r = rng(9127), k = cell / 256;
  g.lineCap = 'round';
  for (let q = 0; q < 2; q++) for (let i = 0; i < 46; i++) {
    const a0 = r() * 6.283, d = Math.sqrt(r()) * 82 * k, x = cell * (q + 0.5) + Math.cos(a0) * d * 1.12, y = cell * 0.52 + Math.sin(a0) * d * 0.82, up = 1 - (y / cell) * 0.5, l = (20 + r() * 13) * k, lit = 0.62 + (i / 46) * 0.5;
    for (let n = 0; n < 30; n++) { const a = -Math.PI / 2 + (r() - 0.5) * 4.6, m = lit * (0.75 + r() * 0.5) * (0.7 + up * 0.4); g.strokeStyle = `rgb(${50 * m | 0},${66 * m | 0},${38 * m | 0})`; g.lineWidth = (1.5 + r()) * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l + 3 * k); g.stroke(); }
  }
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 104 * k, x = cell * 2.5 + Math.cos(a) * d, y = cell * 0.5 + Math.sin(a) * d * 0.92, m = 0.56 + (i / 150) * 0.4 + r() * 0.14, l = (8 + r() * 7.5) * k;
    g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `rgb(${98 * m | 0},${120 * m | 0},${48 * m | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.72, l, 0); g.quadraticCurveTo(0, l * 0.72, -l, 0); g.fill(); g.strokeStyle = `rgba(214,224,150,0.35)`; g.lineWidth = k; g.beginPath(); g.moveTo(-l * 0.9, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore();
  }
  for (const [y, base] of [[0, [86, 72, 62]], [cell / 2, [122, 112, 98]]] as const) { g.fillStyle = `rgb(${base})`; g.fillRect(cell * 3, y, cell, cell / 2); for (let i = 0; i < 700; i++) { const m = 0.55 + r() * 0.75; g.fillStyle = `rgba(${base.map((v) => v * m | 0)},0.55)`; g.fillRect(cell * 3 + r() * cell, y + r() * cell * 0.47, (2 + r() * 5) * k, (4 + r() * 12) * k); } }
  const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t;
}

interface Shape { limbs: V3[][]; radii: number[]; pads: { p: V3; r: number; h: number }[]; pine: boolean; /** 짙은 껍질 */ dark: boolean }
/** 높이 1 짜리 나무의 뼈대와 잎 덩이. 실제 크기는 심을 때 곱한다 */
function shape(species: SlimSpecies, seed: number): Shape {
  const r = rng(seed * 97 + species.length * 1013 + 5), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), limbs: V3[][] = [], radii: number[] = [], pads: Shape['pads'] = [], pine = species === 'seapine';
  const lean = pine ? 0.05 + r() * 0.13 : 0.015, bend = pine ? 0.035 + r() * 0.03 : 0.008, a0 = r() * 6.283, ph = r() * 6;
  const trunk = (t: number) => v(Math.cos(a0) * lean * t ** 1.4 + Math.sin(t * 5.5 + ph) * bend * t, t, Math.sin(a0) * lean * t ** 1.4 + Math.cos(t * 4.6 + ph) * bend * t);
  const top = pine ? 0.93 : species === 'spire' ? 0.94 : species === 'sakura' ? 0.66 : 0.62; limbs.push(Array.from({ length: 9 }, (_, i) => trunk((i / 8) * top))); radii.push(pine ? 0.015 : species === 'spire' ? 0.0085 : species === 'sakura' ? 0.026 : 0.0095);
  const limb = (from: V3, a: number, len: number, rise: number, tip: number, rad: number) => { const p = Array.from({ length: 5 }, (_, i) => { const u = i / 4, w = Math.sin(u * 4 + a * 3) * len * 0.06; return v(from.x + Math.cos(a) * len * u - Math.sin(a) * w, from.y + rise * len * u + tip * len * u * u, from.z + Math.sin(a) * len * u + Math.cos(a) * w); }); limbs.push(p); radii.push(rad); return p; };
  if (pine) {
    // 가지가 한 층씩 돌려나고, 가지 끝마다 납작한 솔잎 덩이가 얹힌다
    const y0 = 0.36 + r() * 0.1, n = 6;
    for (let i = 0; i < n; i++) { const t = y0 + (0.9 - y0) * (i / (n - 1)), m = i === n - 1 ? 3 : 3 + Math.floor(r() * 2), a1 = r() * 6.283; for (let k = 0; k < m; k++) { if (i === 0 && r() < 0.35) continue; const u = i / (n - 1), a = a1 + (k * 6.283) / m + (r() - 0.5) * 0.7, len = (0.27 - 0.16 * u ** 1.3) * (0.72 + r() * 0.5), p = limb(trunk(t), a, len, 0.02 + u * 0.3, 0.16, 0.0062 - u * 0.002); pads.push({ p: p[4], r: 0.082 + r() * 0.03 - u * 0.014, h: 0.026 }); pads.push({ p: p[2].clone().add(v((r() - 0.5) * 0.09, 0.016, (r() - 0.5) * 0.09)), r: 0.072 + r() * 0.02, h: 0.024 }); } }
    pads.push({ p: trunk(0.94), r: 0.078, h: 0.045 }, { p: trunk(0.86), r: 0.085, h: 0.03 });
  } else if (species === 'sakura') {
    const n = 7; for (let k = 0; k < n; k++) { const a = a0 + (k * 6.283) / n + (r() - 0.5) * 0.6, u = k / (n - 1), len = 0.44 - 0.2 * u + r() * 0.08, p = limb(trunk(0.2 + 0.3 * u + r() * 0.04), a, len, 0.72 + u * 0.55, -0.35, 0.0105 - 0.003 * u);
      for (const [i, q] of [[4, 0.085], [3, 0.09], [2, 0.075]] as const) pads.push({ p: p[i].clone().add(v((r() - 0.5) * 0.08, 0.04, (r() - 0.5) * 0.08)), r: q + r() * 0.03, h: 0.085 });
      for (const e of [-1, 1]) { const b = limb(p[2], a + e * (0.6 + r() * 0.4), len * (0.5 + r() * 0.2), 0.75, -0.2, 0.0055); pads.push({ p: b[4], r: 0.085 + r() * 0.03, h: 0.08 }, { p: b[2], r: 0.07, h: 0.07 }); } }
    for (let k = 0; k < 4; k++) { const p = limb(trunk(0.62), k * 1.57 + r(), 0.14, 1.7 + r() * 0.5, 0, 0.0065); pads.push({ p: p[4], r: 0.1, h: 0.06 }, { p: p[2], r: 0.09, h: 0.05 }); }
  } else if (species === 'slim') {
    const n = 5; for (let k = 0; k < n; k++) { const a = r() * 0.6 + (k * 6.283) / n, len = 0.13 + r() * 0.12, p = limb(trunk(0.32 + k * 0.055 + r() * 0.05), a, len, 1.5 + r() * 0.7, -0.1, 0.0055); for (const [i, q] of [[4, 0.085], [3, 0.075], [2, 0.055]] as const) pads.push({ p: p[i].clone().add(v((r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.07)), r: q + r() * 0.03, h: 0.045 }); const b = limb(p[2], a + (r() - 0.5) * 2.4, len * 0.62, 0.6, 0, 0.0036); pads.push({ p: b[4], r: 0.075 + r() * 0.03, h: 0.04 }); }
    for (let k = 0; k < 3; k++) { const p = limb(trunk(0.6), r() * 6.283, 0.075, 3.6 + r() * 1.2, 0, 0.0045); pads.push({ p: p[4], r: 0.085, h: 0.05 }, { p: p[2], r: 0.07, h: 0.045 }); }
  } else {
    const n = 15; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = i * 2.4 + r() * 0.6, len = (0.13 - 0.1 * u) * (0.75 + r() * 0.5), p = limb(trunk(0.3 + 0.62 * u), a, len, 0.75, 0.1, 0.0036); pads.push({ p: p[4], r: 0.044 + r() * 0.018 - u * 0.016, h: 0.034 }, { p: p[2], r: 0.045 - u * 0.012, h: 0.034 }); }
    pads.push({ p: trunk(0.95), r: 0.03, h: 0.05 });
  }
  return { limbs, radii, pads, pine, dark: species === 'sakura' };
}
/** lod 0 가까이, 1 중간, 2 멀리. 멀수록 잎 장수를 줄이고 크게 */
export function slimTree(species: SlimSpecies, seed: number, lod: number) {
  const s = shape(species, seed), r = rng(seed * 31 + 7), pos: number[] = [], nor: number[] = [], uv: number[] = [], ao: number[] = [], idx: number[] = [], sides = [6, 4, 3][lod], T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3();
  s.limbs.forEach((p, q) => {
    if (lod === 2 && q) return;
    const step = lod && q ? 2 : 1, ring: number[] = []; let len = 0;
    for (let i = 0; i < p.length; i += step) {
      T.subVectors(p[Math.min(p.length - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); A.set(0.31, 0.1, 0.94).cross(T).normalize(); B.crossVectors(T, A); if (i) len += p[i].distanceTo(p[i - step]);
      const u = i / (p.length - 1), rad = s.radii[q] * (1 - u * (q ? 0.7 : 0.62)) * (!q && !i ? 1.35 : 1); ring.push(pos.length / 3);
      for (let k = 0; k <= sides; k++) { const a = (k / sides) * 6.283; N.set(0, 0, 0).addScaledVector(A, Math.cos(a)).addScaledVector(B, Math.sin(a)); P.copy(p[i]).addScaledVector(N, rad); pos.push(P.x, !q && !i ? P.y - 0.03 : P.y, P.z); nor.push(N.x, N.y, N.z); uv.push(0.76 + 0.23 * (k / sides), (s.pine || s.dark ? 0.52 : 0.02) + 0.46 * (Math.abs(((len * 5) % 2) - 1))); ao.push(s.dark ? 0.3 : 0.75); }
    }
    for (let i = 1; i < ring.length; i++) for (let k = 0; k < sides; k++) { const a = ring[i - 1] + k, b = ring[i] + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  });
  const per = s.pine ? [13, 6, 3][lod] : (s.dark ? [22, 10, 5] : [9, 5.5, 3])[lod], grow = [1, 1.35, 2][lod] * (s.pine ? 0.115 : s.dark ? 0.072 : 0.1), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (const d of s.pads) for (let i = 0, n = Math.floor(per * (d.r / 0.08)) + (r() < 0.4 ? 1 : 0); i < n; i++) {
    const a = r() * 6.283, e = Math.sqrt(r()), y = (r() - 0.35) * 2 * (1 - e * e * 0.6), c = P.set(d.p.x + Math.cos(a) * d.r * e, d.p.y + y * d.h - (s.pine ? e * e * d.h * 0.7 : 0), d.p.z + Math.sin(a) * d.r * e), z = grow * (0.75 + r() * 0.5) * (0.6 + 0.4 * (d.r / 0.08)), col = s.pine ? (r() < 0.5 ? 0 : 1) : 2, b = pos.length / 3;
    // 솔잎 덩이는 눕힌 잎과 세운 잎을 섞어 옆에서 보면 납작하다
    Q.setFromEuler(s.pine ? E.set(i % 3 ? -1.05 - r() * 0.7 : -0.25 + r() * 0.5, r() * 6.283, (r() - 0.5) * 0.5, 'YXZ') : E.set((r() - 0.5) * 2.6, r() * 6.283, (r() - 0.5) * 2.6, 'YXZ'));
    N.set(Math.cos(a) * e * 0.75, 0.55 + y * 0.5, Math.sin(a) * e * 0.75).normalize();
    for (const v of [-0.5, 0.5]) for (const u of [-0.5, 0.5]) { A.set(u * z, v * z * (s.pine ? 0.8 : 1), 0).applyQuaternion(Q).add(c); pos.push(A.x, A.y, A.z); nor.push(N.x, N.y, N.z); uv.push((col + 0.5 + u * 0.96) / 4, 0.5 + v * 0.98); ao.push(Math.max(0.25, 0.62 + y * 0.32 + e * 0.1)); }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aoIn', new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(idx);
  // 잎이 줄기 위로 넘어간 만큼 줄여 높이를 꼭 1 로 맞춘다. 심을 때의 size 가 그대로 키가 된다
  let top = 0; for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i]); g.scale(1 / top, 1 / top, 1 / top); return g;
}

export function buildSlimTrees(field: TerrainField, wind: { value: number }, t: Tier) {
  const group = new THREE.Group(), route = reach(field.route), rows = (field.data.def.wayside ?? []).filter((w): w is Extract<WaysideDef, { kind: 'trees' }> => w.kind === 'trees' && isSlim(w.species)); if (!rows.length) return group;
  const mat = new THREE.MeshLambertMaterial({ map: atlas(t.name === 'high' ? 512 : 256, 6), side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aoIn; varying float vAo; uniform float uWind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 at_ = instanceMatrix[3].xyz; vAo = aoIn; transformed.xz += vec2(sin(uWind * 1.2 + at_.x * 0.4), cos(uWind * 0.95 + at_.z * 0.5)) * position.y * position.y * 0.007;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb /= max(diffuseColor.a, 0.12);')
      .replace('#include <color_fragment>', '#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)\ndiffuseColor.rgb *= mix(vec3(clamp(vColor.g, 0.0, 1.1)), vColor.rgb, smoothstep(0.98, 1.04, diffuseColor.g / max(diffuseColor.r, 0.001)));\n#endif') // 잎 빛깔은 잎에만 묻힌다
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.4) / max(fwidth(diffuseColor.a), 0.08) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.03) discard;');
    clearNear(sh);
    foliageLighting(sh, { ao: 'vAo', through: '0.45' });
  };
  const deep = shadeOf(field.data.def) !== null;
  const cells = new Map<string, { x: number; y: number; z: number; k: number; yaw: number; tint?: [number, number, number] }[]>(), r = rng(6143);
  for (const w of rows) for (let s = w.from; s < w.to; s += w.gap) {
    const q = route.offset(s, w.lat), k = w.size * (0.84 + r() * 0.32), v = Math.floor(r() * VARIANTS), yaw = r() * 6.283; if (route.isBridge(s) || field.shore(q.x, q.z) < 0.5) continue;
    const key = `${w.form ?? w.species}|${v}|${Math.floor(q.x / CHUNK)}|${Math.floor(q.z / CHUNK)}`, e = cells.get(key) ?? []; if (!e.length) cells.set(key, e); e.push({ x: q.x, y: field.height(q.x, q.z) - 0.05, z: q.z, k, yaw, tint: w.tint });
  }
  const geos = new Map<string, THREE.BufferGeometry[]>(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), D = deep ? [0, 60, 150] : t.name === 'high' ? [0, 95, 230] : [0, 60, 150];
  for (const [key, e] of cells) {
    const [sp, v] = key.split('|'), gk = `${sp}|${v}`; let g = geos.get(gk); if (!g) geos.set(gk, g = [0, 1, 2].map((l) => slimTree(sp as SlimSpecies, +v + 1, l)));
    const lod = new THREE.LOD(), cx = e.reduce((a, o) => a + o.x, 0) / e.length, cz = e.reduce((a, o) => a + o.z, 0) / e.length, cy = e[0].y; lod.position.set(cx, cy, cz);
    g.forEach((q, l) => {
      const m = new THREE.InstancedMesh(q, mat, e.length), c = rng(e.length * 13 + 1);
      e.forEach((o, i) => { m.setMatrixAt(i, M.compose(P.set(o.x - cx, o.y - cy, o.z - cz), Q.setFromAxisAngle(UP, o.yaw), S.setScalar(o.k))); const h = 0.86 + c() * 0.28; m.setColorAt(i, C.setRGB(h * (0.95 + c() * 0.12) * (o.tint?.[0] ?? 1), h * (o.tint?.[1] ?? 1), h * 0.96 * (o.tint?.[2] ?? 1)).multiplyScalar(deep ? 0.5 : 1)); });
      m.castShadow = l < (deep ? 1 : 2); m.receiveShadow = true; m.computeBoundingSphere(); lod.addLevel(m, D[l], 0.06);
    });
    lod.addLevel(new THREE.Object3D(), 1500); lod.updateMatrixWorld(true); group.add(lod);
  }
  return group;
}
