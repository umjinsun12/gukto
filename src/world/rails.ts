import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { Tier } from '../render/tier';
import type { FenceDef, SectionData, SectionDef, WaysideDef } from '../sections/types';
import { Scatter } from './scatter';
import { loadPicture } from './textures';

/** 블렌더로 만든 나무 난간(scripts/assets/ara_parts.py)을 한 칸씩 세운다. 자리와 범위는 sections 자료를 그대로 따른다.
 *  RANGES 에 적은 전체 노선 거리 안에서만 듣고, 나머지는 trail.ts 가 그린다(서해갑문 광장은 본 모습 그대로 둔다). */
const RANGES: Record<string, [number, number][]> = { ara: [[1000, 20600]] };
/** 난간 한 칸의 길이(m) */
const BAY = { timber: 1.5, wood: 1.45 };
export interface RailKit { geo: Map<string, THREE.BufferGeometry>; hard: THREE.Material; all: { dispose(): void }[] }
interface Share { fences: FenceDef[]; gates: number[]; from: number }

/** 정점 색 kc: R 그늘, G 색 차이, B 흔들림 */
export const KC = 'attribute vec3 kc; varying vec3 vKc;';
/** 노멀 그림의 B 칸에 거칠기를 담았다. z 는 되살린다 */
export const NORMAL_RG = THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt(max(0.0, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale;');
export const ROUGH_B = '#include <roughnessmap_fragment>\nroughnessFactor = clamp(texture2D(normalMap, vNormalMapUv).b * roughness, 0.05, 1.0);';
/** 가려진 자리는 하늘빛을 줄이고 해도 조금 줄인다 */
export const SHADE = (ao: string) => `#include <aomap_fragment>\n{ float ao_ = ${ao}; reflectedLight.indirectDiffuse *= ao_; reflectedLight.indirectSpecular *= ao_; reflectedLight.directDiffuse *= mix(0.55, 1.0, ao_); reflectedLight.directSpecular *= ao_; }`;

function hardMaterial(map: THREE.Texture, normalMap: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0 }); m.customProgramCacheKey = () => 'kit-hard';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${KC}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvKc = kc;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKc;').replace('#include <roughnessmap_fragment>', ROUGH_B).replace('#include <normal_fragment_maps>', NORMAL_RG).replace('#include <aomap_fragment>', SHADE('vKc.r'))
      // 낱개마다 다른 색은 나무 부분에만 곱한다. 콘크리트 턱과 쇠붙이는 그대로
      .replace('#include <color_fragment>', '#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n{ float row_ = vMapUv.y * 1536.0; diffuseColor.rgb *= row_ < 576.0 || (row_ > 1024.0 && row_ < 1088.0) ? vColor.rgb : vec3(1.0); }\n#endif');
  };
  return m;
}

export async function loadRails(base: string): Promise<RailKit> {
  const all: RailKit['all'] = [], tex = async (f: string, color: boolean) => { const t = await loadPicture(`${base}tex/${f}.webp`, false); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; all.push(t); return t; };
  const [gltf, kc, kn] = await Promise.all([new GLTFLoader().loadAsync(`${base}models/ara-fence.glb`), tex('kit_c', true), tex('kit_n', false)]), geo = kitParts(gltf.scene, all), hard = hardMaterial(kc, kn); all.push(hard);
  return { geo, hard, all };
}
/** 모형 파일에서 이름마다 도형을 꺼낸다. 정점 색은 색이 아니라 그늘·색 차이·흔들림이라 kc 로 옮긴다 */
export function kitParts(scene: THREE.Object3D, all: RailKit['all']) {
  const geo = new Map<string, THREE.BufferGeometry>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry, c = g.attributes.color, a = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) a.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
    g.deleteAttribute('color'); g.setAttribute('kc', new THREE.BufferAttribute(a, 3)); geo.set(o.name, g); all.push(g); for (const x of [m.material].flat()) x.dispose();
  });
  return geo;
}

/** 조각 자료에서 새 난간이 맡을 것(mine)을 떼어 내고, 예전 코드가 그릴 것(rest)을 돌려준다 */
export function splitRails(field: TerrainField): { rest: TerrainField; mine: Share | null } {
  const data = field.data, def = data.def, off = data.part?.from ?? 0, spans = (RANGES[def.id] ?? []).map(([a, b]) => [Math.max(0, a - off), Math.min(field.route.length, b - off)] as const).filter(([a, b]) => b - a > 1);
  if (!spans.length || !def.fences?.known) return { rest: field, mine: null };
  const mine: Share = { fences: [], gates: [], from: off };
  const known = def.fences.known.flatMap((f) => {
    if (f.style !== 'wood' && f.style !== 'timber') return [f];
    let out = [f]; for (const [a, b] of spans) out = out.flatMap((q) => { if (q.to <= a || q.from >= b) return [q]; mine.fences.push({ ...q, from: Math.max(q.from, a), to: Math.min(q.to, b) }); return [...(q.from < a ? [{ ...q, to: a }] : []), ...(q.to > b ? [{ ...q, from: b }] : [])]; }); return out;
  });
  const on = (s: number, lat: number) => mine.fences.find((q) => q.style === 'timber' && Math.sign(lat) === q.side && s >= q.from && s <= q.to);
  const wayside = def.wayside?.flatMap((w): WaysideDef[] => {
    if (w.kind !== 'prop' || (w.type !== 'slat-gate' && w.type !== 'life-ring')) return [w]; const mid = w.type === 'slat-gate' ? (w.s + (w.to ?? w.s + BAY.timber)) / 2 : w.s, f = on(mid, w.lat); if (!f) return [w];
    // 문은 난간 한 칸을 대신하고, 구명환은 가장 가까운 기둥에 건다
    if (w.type === 'slat-gate') { mine.gates.push(mid); return []; }
    const d = (f.to - f.from) / Math.max(1, Math.round((f.to - f.from) / BAY.timber)), s = f.from + Math.round((w.s - f.from) / d) * d; return [{ ...w, s, lat: f.lat ?? field.route.edge(s)[f.side < 0 ? 0 : 1] + f.side * 0.42 }];
  });
  const restDef: SectionDef = { ...def, ...(wayside ? { wayside } : {}), fences: { ...def.fences, known } }, restData: SectionData = { ...data, def: restDef };
  return { rest: Object.create(field, { data: { value: restData } }) as TerrainField, mine };
}

export function buildRails(field: TerrainField, mine: Share | null, kit: RailKit, t: Tier) {
  const group = new THREE.Group(); if (!mine?.fences.length) return { group, detail(_: number) {}, update(_x: number, _z: number, _yaw: number, _fov: number) {} };
  const route = field.route, D = t.name === 'high' ? 1 : 0.55, G = (n: string) => { const g = kit.geo.get(n); if (!g) throw new Error(`모형 없음: ${n}`); return g; }, O = route.at((mine.fences[0].from + mine.fences[0].to) / 2), r = rng(7311 + Math.round(mine.from)); group.position.set(O.x, O.y, O.z);
  const H = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < Math.min(7.4, field.flat(s, l) - 0.1) || route.isBridge(s) ? p.y - 0.02 : Math.max(field.height(p.x, p.z), field.water - 0.3); };
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // --- 난간: 한 칸씩(서쪽 1.45m, 동쪽 1.5m). 비탈에서는 기둥을 세운 채 칸만 기울인다 ---
  const rails = new Scatter([[G('fence_0'), G('fence_1')], [G('timber_0'), G('timber_1')], [G('gate_0'), G('gate_1')]], kit.hard, [26 * D, 1400 * D], { cast: 2, wide: 24 }), A = new THREE.Vector3(), B = new THREE.Vector3(), g = (s: number) => s + mine.from;
  for (const f of mine.fences) {
    const east = f.style === 'timber', bay = east ? BAY.timber : BAY.wood, n = Math.max(1, Math.round((f.to - f.from) / bay)), d = (f.to - f.from) / n, lat = (s: number) => f.lat ?? (f.side < 0 ? route.edge(s)[0] : route.edge(s)[1]) + f.side * 0.42, V = (s: number, o: THREE.Vector3) => { const l = lat(s), p = route.offset(s, l); return o.set(p.x - O.x, H(s, l) - O.y, p.z - O.z); };
    // 색은 참고 자료에서: 백석대교 앞은 짙은 갈색(23), 그 뒤는 바랜 갈색(24·25), 동쪽은 갈색(48·49)과 잿빛으로 바랜 것(46)
    const c = east ? (f.faded ? [0.56, 0.54, 0.52] : [0.5, 0.54, 0.47]) : [0.88, 0.84, 0.81];
    for (let i = 0; i < n; i++) { const s = f.from + i * d; if (route.isBridge(s) || route.isBridge(s + d)) continue; V(f.side < 0 ? s + d : s, A); V(f.side < 0 ? s : s + d, B); Z.subVectors(B, A).divideScalar(bay); X.set(Z.x, 0, Z.z).normalize().set(X.z, 0, -X.x); const k = (0.88 + r() * 0.24) * (!east && g(s) < 6700 ? 0.46 : 1); rails.add(!east ? 0 : mine.gates.some((q) => q >= s && q < s + d) ? 2 : 1, M.makeBasis(X, UP, Z).setPosition(A.x, A.y, A.z), k * c[0], k * c[1] * (0.98 + r() * 0.03), k * c[2] * (0.95 + r() * 0.07)); }
  }
  rails.build(group); let px = 1e9, pz = 1e9, py = 9, k = 1; group.updateMatrixWorld(true);
  return {
    group,
    detail(v: number) { k = 0.7 + 0.3 * v; px = 1e9; },
    /** 3m 넘게 움직였거나 고개를 돌렸을 때만 다시 고른다. fov 는 가로 시야의 절반(라디안) */
    update(x: number, z: number, yaw: number, fov: number) {
      if (Math.hypot(x - px, z - pz) < 3 && Math.abs(Math.atan2(Math.sin(yaw - py), Math.cos(yaw - py))) < 0.12) return; px = x; pz = z; py = yaw;
      rails.update(x - O.x, z - O.z, Math.sin(yaw), Math.cos(yaw), Math.cos(Math.min(Math.PI, fov + 0.2)), k);
    },
  };
}
