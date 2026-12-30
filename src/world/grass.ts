import * as THREE from 'three';
import { lawnTint, plantedBeds } from './lawn';
import type { RouteHit } from '../core/route';
import { COVER, type TerrainField } from '../core/terrain-field';
import { rng, smoothstep } from '../core/math';
import { foliageLighting } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { DEEP, deepen, shadeOf } from './namhangang-leaves';
import { keepOff } from './keep-off';
import { GRASS_SUMMER_GLSL } from './season';
import { besideFields } from '../core/bukhangang-fields';

const CH = 12, ONE: [number, number, number] = [1, 1, 1];
/** 풀 카드 그림 칸 번호(scripts/assets/pack_cards.py 순서) */
const KIND = { dry: 0, green: 1, mid: 2, midGreen: 3, silver: 4, reed: 5, fall0: 6, fall1: 7 } as const;

function tuftGeometry() {
  const p: number[] = [], u: number[] = [], idx: number[] = [], r = rng(77);
  // 좁은 카드 다섯 장을 흩어 꽂아 위에서 봐도 십자 무늬가 드러나지 않게 한다
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI + (r() - 0.5) * 0.5, c = Math.cos(a), s = Math.sin(a), o = k ? 0.12 + r() * 0.2 : 0, t = k * 2.4 + r(), ox = Math.cos(t) * o, oz = Math.sin(t) * o, w = 0.29, u0 = [0.21, 0, 0.42, 0.1, 0.32][k], lean = 0.12 + o * 1.1, b = p.length / 3;
    for (const y of [0, 1]) for (const x of [-1, 1]) { p.push(ox + c * x * w * (y ? 1.12 : 1) + Math.cos(t) * lean * y, y, oz + s * x * w * (y ? 1.12 : 1) + Math.sin(t) * lean * y); u.push(u0 + (x + 1) * w, y); }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
  return g;
}

/** 둘레의 풀·억새·갈대·낙엽. 12m 칸마다 필요할 때 만들어 두고, 멀수록 적게 그린다. */
export function buildGrass(field: TerrainField, blocked: (x: number, z: number) => boolean, t: Tier, wind: { value: number }, map: THREE.Texture, bare: (h: RouteHit) => number = () => 0, mown: (x: number, z: number) => boolean = () => false) {
  /** 포장 끝에서의 거리. 길이 갑자기 넓어지는 모서리에서는 앞뒤 1.7m 의 폭까지 보아 잎이 넓은 쪽 포장을 덮지 않게 한다 */
  const rimOff = (h: RouteHit) => { const d = field.route.beside(h); return d < 1.7 || d > 4.5 ? d : Math.min(d, field.route.beside({ ...h, s: Math.max(0, h.s - 1.7) }), field.route.beside({ ...h, s: Math.min(field.route.length, h.s + 1.7) })); };
  const summer = field.data.def.season === 'summer', tint = lawnTint(field), beds = plantedBeds(field), rgb = [1, 1, 1];
  const group = new THREE.Group(), route = field.route, geo = tuftGeometry(), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), uR = { value: t.grassR };
  const make = (leaf: boolean) => {
    const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.3, alphaToCoverage: true });
    m.customProgramCacheKey = () => `grass${leaf}${summer}`;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uWind: wind, uR });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; uniform float uWind, uR; varying float vH, vFade, vK;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((mod(kind, 4.0) + mix(0.004, 0.996, uv.x)) * 0.25, 1.0 - (floor(kind / 4.0) + 1.0 - mix(0.004, 0.99, uv.y)) * 0.5);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vH = uv.y; vK = kind; vec3 at_ = instanceMatrix[3].xyz; float dd = distance(cameraPosition, at_); vFade = 1.0 - smoothstep(uR * 0.72, uR, dd);
          ${leaf ? '' : 'float ph = at_.x * 0.35 + at_.z * 0.27; float g_ = sin(uWind * 1.7 + ph) * 0.6 + sin(uWind * 3.1 + ph * 2.3) * 0.25; transformed.xz += vec2(0.8, 0.5) * g_ * uv.y * uv.y * 0.07;'}`)
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vH, vFade, vK;${GRASS_SUMMER_GLSL}`)
        .replace('#include <map_fragment>', `#include <map_fragment>\n${summer && !leaf ? 'diffuseColor.rgb = grassSummer(diffuseColor.rgb, vK);' : ''}`)
        .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.34) / max(fwidth(diffuseColor.a), 0.08) + 0.5, 0.0, 1.0) * vFade; if (diffuseColor.a < 0.03) discard;');
      foliageLighting(sh, { ao: leaf ? '0.92' : 'mix(0.38, 1.0, smoothstep(0.0, 0.42, vH))', through: leaf ? '0.0' : '0.75' });
    };
    return m;
  };
  const deep = shadeOf(field.data.def), mat = make(false), leafMat = make(true), turf = field.data.def.turf, low = !!field.data.def.noReeds, reedy = !!field.data.def.banks, /* 북한강 0~28km: 풀잎이 포장 끝을 넘지 않게 한다 */ neat = field.data.def.id === 'bukhangang', off = field.data.part?.from ?? 0;
  /** 북한강 48~71km: 밭둑의 풀이 누런 가을색으로 보이던 것을 여름 풀색으로 낮춘다. 조각마다 가르므로 47.9km 가 든 조각부터다 */
  const verdant = neat && off + route.length > 48000;

  interface Cell { x: number; z: number; blades: THREE.InstancedMesh | null; leaves: THREE.InstancedMesh | null; n: number; m: number }
  const clear = keepOff(field), shape = [geo];
  const cells = new Map<string, Cell>(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const vn = (x: number, z: number, f: number) => Math.sin(x * f + Math.sin(z * f * 1.7) * 1.3) * Math.cos(z * f * 1.1 + Math.sin(x * f * 0.7) * 1.7);
  const build = (ci: number, cj: number): Cell => {
    const r = rng(ci * 73856093 ^ cj * 19349663), x0 = ci * CH, z0 = cj * CH, A: number[] = [], L: number[] = [], brink = new Set<number>() /* 포장 끝에 붙은 포기와 노선 끝 너머의 포기 */;
    const cell: Cell = { x: x0 + CH / 2, z: z0 + CH / 2, blades: null, leaves: null, n: 0, m: 0 };
    const n = Math.round(CH * CH * 12 * t.grassDensity);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * CH, z = z0 + r() * CH, a = r(), b = r(), c = r(), d = r(), h = route.nearest(x, z, 40), lat = h ? rimOff(h) : 99;
      if (h?.bridge && lat < 5) continue; if (lat < 1.86 || (h && beds?.(h.s, h.lateral))) continue;
      /* 긴 노선의 처음과 끝을 지난 곳은 이어지는 포장 위라 가까워도 심지 않는다 */ if (blocked(x, z) && (lat > 3.4 || deep || /* 두 길 사이가 좁아 옆길 바닥이 3.4m 안에 든다 */ !!field.data.def.hangang || field.pass?.covered(x, z) || (field.data.def.long && !!h && (h.s > route.length - 0.3 || (h.s < 0.3 && !field.data.part?.from))) || (!!field.data.part?.keep && !!h && (h.s < 0.3 || h.s > route.length - 0.3)))) continue; if (h && r() < bare(h)) continue;
      const cover = field.cover(x, z); if (cover === COVER.water) continue;
      const shore = field.shore(x, z), y = field.height(x, z); if (y < field.water + 0.05) continue;
      const wood = cover === COVER.forest || cover === COVER.pine, patch = vn(x, z, 0.11) * 0.6 + vn(x, z, 0.37) * 0.4;
      let k: number, s: number, up: number;
      if (lat < 3.1) { if (c > 0.92) continue; k = patch > 0.12 + (a - 0.5) * 0.7 ? (d < 0.5 ? KIND.green : KIND.midGreen) : d < 0.45 ? KIND.mid : KIND.dry; s = 0.24 + b * 0.22; up = 0.62 + smoothstep(2, 3.1, lat) * 0.4; }
      else if ((shore < 9 || (reedy && cover === COVER.wetland)) && !wood) { if (a > 0.75) continue; k = a < 0.3 ? KIND.reed : a < 0.45 ? KIND.silver : KIND.mid; s = k === KIND.mid ? 0.6 + b * 0.5 : 1.1 + b * 0.75; up = 1; }
      else if (wood && lat > 6.5) { if (a > 0.17 + patch * 0.16) continue; k = a < 0.05 ? KIND.midGreen : KIND.mid; s = 0.24 + b * 0.42; up = 0.9; }
      else {
        const tall = smoothstep(3.4, 9, lat) * smoothstep(-0.35, 0.55, patch);
        if (a < tall * 0.055 && lat > 4.6) { k = KIND.silver; s = 1 + b * 0.6; up = 1; }
        else if (a < 0.18 + tall * 0.5) { k = c < 0.22 ? KIND.midGreen : KIND.mid; s = 0.32 + b * 0.36 + tall * 0.25; up = 1; }
        else if (a > 0.86) continue;
        else { k = patch > 0.3 + (c - 0.5) * 0.8 ? (d < 0.35 ? KIND.green : KIND.midGreen) : KIND.dry; s = 0.3 + b * 0.32; up = 0.95; }
      }
      if (neat && h && lat < 4 && h.s + off < 28100) { const [e0, e1] = route.edge(h.s), m = 0.12 + s * 0.5; if (h.lateral > e0 - m && h.lateral < e1 + m) continue; }
      if ((k === KIND.silver || k === KIND.reed) && lat < 130 && mown(x, z)) { k = KIND.midGreen; s = 0.4; }
      if (lat > 3 && lat < 130 && mown(x, z)) { s = Math.min(s, 0.3); up = 0.3; }
      // 갈대가 없는 노선: 키 큰 풀은 무릎 아래의 푸른 잡풀로 바꾼다
      if (low) { if (k === KIND.silver || k === KIND.reed) { k = d < 0.5 ? KIND.green : KIND.midGreen; s = 0.34 + b * 0.1; up = 0.9; } else if (k === KIND.mid && c < 0.7) k = KIND.midGreen; s = Math.min(s, 0.42); }
      const thin = h && turf?.find(([f, e]) => h.s > f && h.s < e); if (thin) { if (k === KIND.silver || k === KIND.reed) { k = KIND.midGreen; s = 0.45; up = 1; } s *= thin[2]; }
      // 여름에는 길섶까지 우거진다
      if (summer) { const g = lat < 2.3 ? 1 : 1.25 + 0.5 * Math.max(0, patch); s *= g; if (k === KIND.dry && d < 0.75) k = c < 0.5 ? KIND.green : KIND.midGreen; }
      let gr = 1, gb = 1; if (verdant && (!h || h.s + off > 47900)) {
        // 밭 둘레 14m 는 참고 자료(2020~2025년)에 키 큰 풀이 없다: 무릎 아래의 푸른 풀로 바꾼다
        if (lat > 3 && besideFields(x, z)) { if (k !== KIND.green) k = d < 0.5 ? KIND.green : KIND.midGreen; s = Math.min(s, 0.34 + b * 0.1); up = Math.min(up, 0.8); }
        else if (k === KIND.dry || (k === KIND.mid && c < 0.7)) k = KIND.midGreen;
        gr = 0.66; gb = 0.8;
      }
      const tn = 0.78 + d * 0.42, w = tint?.(x, z, rgb) ?? rgb, [dr, dg, db] = deep ? deepen(deep(x, z), DEEP.grass) : ONE; if (lat < 2.6 || (h && (h.s < 0.3 || h.s > route.length - 0.3))) brink.add(A.length / 10); A.push(x, y - 0.02, z, c * 6.283, s, s * up, k, tn * (0.98 + (b - 0.5) * 0.16) * Math.sqrt(w[0]) * dr * gr, tn * 0.89 * Math.sqrt(w[1]) * dg, tn * (0.68 - (b - 0.5) * 0.16) * Math.sqrt(w[2]) * db * gb);
    }
    const dam = field.data.def.id === 'nakdong-hagudduk'; // 강변대로와 하굿둑 찻길에는 낙엽이 없다(2025-10~11 참고 자료)
    const nl = Math.round(CH * CH * 1.6 * Math.min(1, t.grassDensity * 1.4));
    for (let i = 0; i < nl; i++) {
      const x = x0 + r() * CH, z = z0 + r() * CH, a = r(), b = r(), c = r(), h = route.nearest(x, z, 20), lat = h ? route.beside(h) : 99; if (h?.bridge || (dam && field.site!.covered(x, z))) continue;
      const cover = field.cover(x, z), wood = cover === COVER.forest || cover === COVER.pine; if (cover === COVER.water || (summer && (c > ((field.data.def.turning ?? 0) > 0.05 ? 0.55 : 0.14) || lat < (field.data.def.hangang ? 14 : 1.9)))) continue; // 여름에는 포장 위에 낙엽이 없다
      // 길 위에는 드물게, 가장자리에 모이고, 숲 바닥에는 많다
      const p = lat < 1.2 ? 0.035 : lat < 1.75 ? 0.3 : lat < 5 ? 0.35 : wood ? 0.9 : 0.12; if (a > p) continue; if (deep && summer && lat < 1.75) continue; // 여름 참고 자료의 포장 위에는 낙엽이 없다
      const y = lat < 1.72 ? h!.y + 0.012 : field.height(x, z) + 0.05; if (y < field.water + 0.1) continue;
      const tn = 0.8 + c * 0.4; L.push(x, y, z, b * 6.283, 0.5 + c * 0.45, 1, lat < 1.75 || b < 0.4 ? KIND.fall0 : KIND.fall1, tn, tn, tn);
    }
    const mk = (a: number[], g: THREE.BufferGeometry, m: THREE.Material, tilt: number) => {
      const c = a.length / 10; if (!c) return null;
      const gg = g.clone(), im = new THREE.InstancedMesh(gg, m, c), kinds = new Float32Array(c), col = new Float32Array(c * 3);
      for (let i = 0; i < c; i++) { const o = i * 10; M.compose(P.set(a[o], a[o + 1], a[o + 2]), Q.setFromEuler(E.set((((i * 7) % 13) / 13 - 0.5) * tilt, a[o + 3], (((i * 5) % 11) / 11 - 0.5) * tilt)), S.set(a[o + 4], a[o + 5], a[o + 4])); if (g === geo && brink.has(i)) clear?.(shape, M.elements); im.setMatrixAt(i, M); kinds[i] = a[o + 6]; col.set([a[o + 7], a[o + 8], a[o + 9]], i * 3); }
      gg.setAttribute('kind', new THREE.InstancedBufferAttribute(kinds, 1)); im.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
      im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); group.add(im); return im;
    };
    cell.blades = mk(A, geo, mat, 0.22); cell.leaves = mk(L, flat, leafMat, 0.1); cell.n = A.length / 10; cell.m = L.length / 10;
    return cell;
  };
  let k = 1;
  return {
    group,
    detail(v: number) { k = v; uR.value = t.grassR * (0.6 + 0.4 * v); },
    update(x: number, z: number, budget = 2) {
      const R = uR.value, ci = Math.floor(x / CH), cj = Math.floor(z / CH), n = Math.ceil(R / CH), want: [number, number, number][] = [];
      for (const c of cells.values()) { if (c.blades) c.blades.visible = false; if (c.leaves) c.leaves.visible = false; }
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const d = Math.max(0, Math.hypot((ci + i + 0.5) * CH - x, (cj + j + 0.5) * CH - z) - CH * 0.6); if (d > R) continue;
        const id = `${ci + i}|${cj + j}`, c = cells.get(id); if (!c) { want.push([d, ci + i, cj + j]); continue; }
        if (c.blades) { c.blades.visible = true; c.blades.count = Math.max(1, Math.round(c.n * k * (1 - 0.84 * smoothstep(8, R * 0.9, d)))); }
        if (c.leaves) { c.leaves.visible = d < 34; }
      }
      want.sort((a, b) => a[0] - b[0]);
      for (const [d, i, j] of want.slice(0, budget)) { void d; cells.set(`${i}|${j}`, build(i, j)); }
      if (cells.size > 420) for (const [id, c] of cells) { if (Math.hypot(c.x - x, c.z - z) < R * 2) continue; for (const m of [c.blades, c.leaves]) if (m) { group.remove(m); m.geometry.dispose(); m.dispose(); } cells.delete(id); }
    },
  };
}
