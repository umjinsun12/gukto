import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import { later } from '../sections/namhangang-distance';
import { GATE, IPOBO, STEP_FOOT, STEP_TOP, weirAt } from '../sections/namhangang-weirs';
import { loadBuildingKit } from './buildings-kit';
import { canvasTexture } from './textures';
import { rng } from '../core/math';
import { sharedNoise, weathered } from './weather';

/** 남한강의 보. 모형은 scripts/assets/ipobo.py 가 만들고, 여기서는 거리마다의 모습, 보를 넘는 흰 물, 길과 만나는 바닥을 맡는다. 자리와 근거는 sections/namhangang-weirs.ts */
type P2 = [number, number];
/** 부분마다 [가까운 모습의 끝, 중간 모습의 끝](m). 부분의 가운데에서 잰다. 보는 멀리서도 보여 사라지지 않는다 */
const REACH: [RegExp, number, number][] = [[/deck/, 90, 330], [/wing/, 110, 480], [/egg/, 130, 480], [/tower/, 90, 420], [/mouth/, 40, 160], [/plaza/, 45, 150], [/west/, 160, 700], [/./, 150, 600]];
/** 알 일곱: 가운데 자리와 보가 놓인 방향(동쪽에서 북쪽으로 잰 각) */
const EGGS: [number, number, number][] = [[-386, -361, 0.51], [-341, -339.5, 0.44], [-296, -322, 0.33], [-248, -309.2, 0.215], [-199.5, -301.2, 0.12], [-150.5, -297.2, 0.02], [-100.8, -299.4, -0.045]];

/** 보의 재질: 깨끗한 콘크리트, 흰 도장, 은빛 철판, 유리, 나무, 벽돌 바닥. 색은 꼭짓점에 담겨 오고 무늬는 여기서 얇게 얹는다. 칸 번호는 scripts/assets/buildings.py 의 LAYERS */
let coat: THREE.Material | undefined;
export function coating(gain: number) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }); m.customProgramCacheKey = () => 'weir-coat';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNz: { value: sharedNoise() }, uGain: { value: gain } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _lay; varying vec4 vQ; varying vec3 vBp; varying vec2 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = vec4(uv, _lay.x, _lay.y / 255.0); vBp = position; vWp = vec2(dot(position.xz, normalize(vec2(-normal.z, normal.x) + 0.0001)), abs(normal.y));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vQ; varying vec3 vBp; varying vec2 vWp; uniform sampler2D uNz; uniform float uGain; float glass_ = 0.0, steel_ = 0.0, white_ = 0.0;')
      .replace('#include <color_fragment>', `{ float k = floor(vQ.z + 0.5), away = length(vViewPosition), side = 1.0 - smoothstep(0.55, 0.85, vWp.y); vec2 p = mix(vBp.xz, vec2(vWp.x, vBp.y), step(0.5, side));
        glass_ = 1.0 - step(0.5, abs(k - 8.0)); steel_ = 1.0 - step(0.5, abs(k - 7.0)); white_ = 1.0 - step(0.5, abs(k - 6.0)); float wood = 1.0 - step(0.5, abs(k - 4.0)), brick = 1.0 - step(0.5, abs(k - 13.0)), con = 1.0 - step(0.5, abs(k - 5.0));
        float fine = texture2D(uNz, p * 1.7).g, mid = texture2D(uNz, p * 0.23 + 0.4).r, blot = texture2D(uNz, p * 0.037 + 0.2).g, run = texture2D(uNz, vec2(vWp.x * 0.31, vBp.y * 0.023)).g;
        vec3 c = vColor.rgb * vColor.rgb * uGain;
        c *= 1.0 + con * ((fine - 0.5) * 0.22 + (mid - 0.5) * 0.2 + (blot - 0.5) * 0.24 - side * 0.28 * smoothstep(0.52, 0.78, run)) + (white_ + steel_) * (blot - 0.5) * 0.08;
        c *= 1.0 + wood * ((texture2D(uNz, vec2(vQ.x * 0.35, vQ.y * 2.6)).r - 0.5) * 0.7);
        if (brick > 0.5) { vec2 q = vBp.xz * mat2(0.62, 0.785, -0.785, 0.62) / 0.225; vec2 cell = floor(q), f = fract(q); float turn = mod(cell.x + cell.y, 2.0); vec2 h = turn > 0.5 ? vec2(f.x, fract(f.y * 2.0)) : vec2(fract(f.x * 2.0), f.y), one = cell * 2.0 + (turn > 0.5 ? vec2(0.0, floor(f.y * 2.0)) : vec2(floor(f.x * 2.0), 0.0));
          vec2 e = min(h, 1.0 - h) * (turn > 0.5 ? vec2(0.225, 0.1125) : vec2(0.1125, 0.225)), w = vec2(max(fwidth(vBp.x), fwidth(vBp.z))) + 0.003; float gap = (1.0 - smoothstep(0.003, 0.003 + w.x, e.x) * smoothstep(0.003, 0.003 + w.y, e.y)) * (1.0 - smoothstep(9.0, 28.0, away)), n = fract(sin(dot(one, vec2(12.9898, 78.233))) * 43758.5);
          c *= mix(mix(vec3(0.62, 0.56, 0.55), vec3(1.12, 1.08, 1.04), smoothstep(0.08, 0.5, n)), vec3(1.0), smoothstep(18.0, 60.0, away)) * (0.92 + 0.16 * fine) * (0.86 + 0.28 * blot); c = mix(c, vec3(0.075, 0.08, 0.045), gap * 0.75); }
        diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = glass_ > 0.5 ? 0.07 : steel_ > 0.5 ? 0.42 : white_ > 0.5 ? 0.6 : 0.93;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = steel_ * 0.15 + glass_ * 0.55;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * dot(reflectedLight.indirectDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 0.001), 0.75) * vQ.w;   // 땅에서 되비친 붉은 빛을 덜어 낸다\n reflectedLight.indirectSpecular *= mix(vQ.w, 1.0, glass_ * 0.6) * mix(1.0, 1.5, glass_); reflectedLight.directDiffuse *= mix(0.6, 1.0, vQ.w);');
  };
  return m;
}

/** 떨어지는 물: 세로로 흐르는 흰 줄 */
let foam: THREE.Texture | undefined;
export const foamFace = () => (foam ??= canvasTexture(256, 256, (g) => { const r = rng(435); g.fillStyle = 'rgba(198,206,203,0.5)'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, l = 20 + r() * 90, a = 0.12 + r() * 0.4; g.fillStyle = r() < 0.75 ? `rgba(244,247,245,${a})` : `rgba(112,128,124,${a * 0.6})`; const w = 1 + r() * 3; g.fillRect(x, y, w, l); g.fillRect(x, y - 256, w, l); } }, true));

function falls() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  /** 여러 줄의 점을 이은 면. rows[i][j] = [E, N, 높이, 흐른 거리] */
  const sheet = (rows: [number, number, number, number][][]) => { const w = rows[0].length, o = pos.length / 3; let run = 0; rows.forEach((R, i) => { if (i) run += Math.hypot(R[0][0] - rows[i - 1][0][0], R[0][1] - rows[i - 1][0][1]); for (const [e, n, y, v] of R) { const [x, z] = weirAt(e, n); pos.push(x, IPOBO.low + y, z); uv.push(run / 5, -v / 4); } }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = o + i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } };
  const along = (P: P2[], n: number) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: n + 1 }, (_, k): P2 => { const u = (L[L.length - 1] * k) / n; let i = 1; while (i < P.length - 1 && L[i] < u) i++; const t = (u - L[i - 1]) / (L[i] - L[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }); };
  const G = along(GATE, 120), nor = G.map((_, i): P2 => { const a = G[Math.max(0, i - 1)], b = G[Math.min(120, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  sheet(G.map(([e, n], i) => ([[-0.6, 3.02, 0], [0.45, 2.98, 1], [0.95, 2.4, 1.8], [1.35, 1, 3.4], [1.6, 0.05, 4.4], [3.4, 0.06, 6.2]] as const).map(([d, y, v]) => [e + nor[i][0] * d, n + nor[i][1] * d, y, v])));
  // 고정보의 여섯 층
  const A = along(STEP_TOP, 60), B = along(STEP_FOOT, 60), prof: P2[] = [[-0.06, 3.02]]; for (let k = 0; k < 6; k++) prof.push([k / 6 + 0.045, 2.84 - k * 0.5], [k / 6 + 0.075, 2.36 - k * 0.5]); prof.push([1.12, 0.05]);
  sheet(A.map(([e, n], i) => prof.map(([t, y], j) => [e + (B[i][0] - e) * t, n + (B[i][1] - n) * t, y, j * 0.9])));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** 바닥과 산책로가 놓인 자리. 풀이 뚫고 나오지 않게 심기 전에 가린다 */
export async function weirCover(field: TerrainField, base: string) {
  if (!field.data.def.crest || !field.route.nearest(...weirAt(20, -200), 1500)) return () => false;
  const kit = await loadBuildingKit(base, 'ipobo'), C = 0.5, set = new Set<number>(), key = (x: number, z: number) => Math.floor((x + 2000) / C) * 100000 + Math.floor((z + 2000) / C);
  for (const [name, [g]] of kit.geo) { if (name[0] !== 'f' && name[0] !== 'g') continue; const p = g.attributes.position, id = g.index!, at = (i: number) => [p.getX(id.getX(i)), p.getZ(id.getX(i))];
    for (let i = 0; i < id.count; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)], n = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])) / 0.4) || 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) set.add(key(a[0] + ((b[0] - a[0]) * u + (c[0] - a[0]) * v) / n, a[1] + ((b[1] - a[1]) * u + (c[1] - a[1]) * v) / n)); } }
  return (x: number, z: number) => set.has(key(x - IPOBO.x, z - IPOBO.z));
}

export async function buildWeirs(field: TerrainField, base: string, tier: Tier, keep: Set<unknown>) {
  const group = new THREE.Group(); if (!field.data.def.crest) return group;
  const mid = weirAt(20, -200), near = field.route.nearest(...mid, 1500); if (!near) return group;   // 보가 보이지 않는 조각
  const kit = await loadBuildingKit(base, 'ipobo'); coat ??= coating(kit.gain); for (const x of [...kit.all, coat]) keep.add(x);
  const low = tier.name === 'low', k = low ? 0.5 : 1;
  const put = (name: string, x: number, y: number, z: number, turn = 0) => {
    const lods = kit.geo.get(name)!, r = REACH.find(([q]) => q.test(name))!, lod = new THREE.LOD(), o = (lods[0].userData.c ??= (() => { const c = lods[0].boundingBox!.getCenter(new THREE.Vector3()); for (const g of lods) g.translate(-c.x, -c.y, -c.z); return c; })()) as THREE.Vector3;
    lod.position.copy(o).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, y, z)); lod.rotation.y = turn;
    lods.forEach((g, i) => { if (low && !i) return; const m = new THREE.Mesh(g, coat); m.castShadow = m.receiveShadow = true; lod.addLevel(m, i < (low ? 2 : 1) ? 0 : r[i as 1 | 2] * k, 0.05); });
    lod.traverse((m) => m.layers.enable(1)); group.add(lod);
  };
  // 길과 만나는 바닥과 광장: 높이를 그 자리의 길 높이만큼 올린다. 조각이 달라도 값이 같아 한 번만 한다
  const from = field.data.part?.from ?? 0, inside = (s: number) => s - from > 40 && s - from < field.route.length - 40, onRoute = (name: string) => (name === 'f-entry' ? later(43540) : /pave|plaza/.test(name) ? later(43255) : 0);
  for (const [name, lods] of kit.geo) { if (!onRoute(name) || !inside(onRoute(name))) continue; for (const g of lods) { if (g.userData.laid) continue; g.userData.laid = true; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (field.route.nearest(IPOBO.x + p.getX(i), IPOBO.z + p.getZ(i), 60)?.y ?? IPOBO.low) - IPOBO.low); p.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); } }
  // 잔디 광장은 땅을 따라 올린다
  for (const g of kit.geo.get('g-park')!) { if (g.userData.laid) continue; g.userData.laid = true; const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + field.height(IPOBO.x + p.getX(i), IPOBO.z + p.getZ(i)) - IPOBO.low); p.needsUpdate = true; g.deleteAttribute('normal'); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); }
  for (const name of kit.geo.keys()) {
    if (name === 'k-egg' || name === 'k-booth' /* 부스는 cert-centers.ts 가 놓는다 */ || (onRoute(name) && !inside(onRoute(name)))) continue;
    if (name[0] === 'f' || name[0] === 'g') { const m = new THREE.Mesh(kit.geo.get(name)![0], coat); m.position.set(IPOBO.x, IPOBO.low, IPOBO.z); m.receiveShadow = m.userData.floor = true; m.castShadow = name[0] === 'g'; m.layers.enable(1); group.add(m); } else put(name, IPOBO.x, IPOBO.low, IPOBO.z);
  }
  for (const [e, n, a] of EGGS) { const [x, z] = weirAt(e, n); put('k-egg', x, IPOBO.low, z, a); }
  const water = new THREE.Mesh(falls(), weathered(new THREE.MeshStandardMaterial({ map: foamFace(), roughness: 0.55, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0.3)); water.renderOrder = 9; water.receiveShadow = true; water.layers.enable(1); group.add(water);
  return group;
}
