import * as THREE from 'three';
import { rng } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { SectionDef } from '../sections/types';
import { canvasTexture } from './textures';

/** 메타세쿼이아 가로수: 곧은 줄기에 층층이 뻗은 가지와 깃꼴 잎. 키 1, 자리의 굵기 1 에서 갓 너비가 키의 0.44. 줄기 밑은 비어 있다 */
const SHAPES = 3, CELL = 60, LODS = [0, 34, 105], LEAVES = [1500, 620, 250], SIZE = [0.092, 0.125, 0.17];
const TONE = ['#668536', '#56762f', '#728f3c', '#4d6e2c'].map((t) => new THREE.Color(t));
/** 깃꼴 잔가지: 줄기 하나에 잔잎이 마주 난다. 왼쪽 아래 귀퉁이는 줄기에 쓰는 꽉 찬 자리 */
const spray = () => canvasTexture(128, 96, (g) => {
  g.clearRect(0, 0, 128, 96); g.fillStyle = '#fff'; g.fillRect(0, 84, 12, 12); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const twig = (x: number, y: number, a: number, L: number, w: number) => { for (let i = 0; i < 15; i++) { const t = i / 14, px = x + Math.cos(a) * L * t, py = y + Math.sin(a) * L * t, l = w * Math.sin(Math.PI * (0.12 + t * 0.84)); g.lineWidth = 3; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + e * 1.05) * l, py + Math.sin(a + e * 1.05) * l); g.stroke(); } } g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); };
  twig(6, 48, 0, 116, 15); twig(20, 48, -0.62, 62, 11); twig(20, 48, 0.62, 62, 11); twig(52, 48, -0.55, 56, 10); twig(52, 48, 0.55, 56, 10);
});
function shape(seed: number, lod: number) {
  const r = rng(seed * 97 + 5), pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], c = new THREE.Color(), deep = new THREE.Color('#1d3316');
  const cone = (r0: number, r1: number, y0: number, y1: number, n: number, tone: THREE.Color) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, x = Math.cos(a), z = Math.sin(a); for (const [q, y] of [[r0, y0], [r1, y1]]) { pos.push(x * q, y, z * q); nor.push(x, 0.25, z); col.push(tone.r, tone.g, tone.b); uv.push(0.04, 0.05); } if (i) { const k = b + i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } } };
  cone(0.017, 0.003, -0.03, 0.9, [7, 5, 3][lod], new THREE.Color('#4a3a2d')); if (lod) cone(0.05, 0.008, 0.24, 0.82, 4, c.copy(deep).multiplyScalar(0.8));
  const lean = r() * 6.283;
  for (let i = 0; i < LEAVES[lod]; i++) {
    // 가지 층마다 뻗는 쪽이 달라 가장자리가 들쭉날쭉하다
    const t = 1 - Math.sqrt(1 - r() * 0.99), tier = Math.floor(t * 17), a = r() * 6.2832, lobe = 0.74 + 0.26 * Math.sin(a * 3 + tier * 2.4 + lean) + 0.1 * Math.sin(a * 5 - tier), rim = 0.22 + 0.78 * Math.sqrt(r()), R = 0.225 * Math.pow(1 - t, 0.78) * Math.min(1, 0.72 + t * 3) * lobe * rim + 0.006, y = 0.13 + 0.86 * t - rim * 0.028 * (1 - t) + (r() - 0.5) * 0.02;
    const ux = Math.cos(a), uz = Math.sin(a), L = SIZE[lod] * (0.75 + r() * 0.5) * (1 - t * 0.45), w = L * 0.72, s = a + (r() - 0.5) * 1.1, dx = Math.cos(s) * L * 0.5, dz = Math.sin(s) * L * 0.5, dy = L * (t > 0.94 ? 0.5 : (r() - 0.62) * 0.5), sx = -Math.sin(s) * w * 0.5, sz = Math.cos(s) * w * 0.5, tw = (r() - 0.5) * w * 0.9, x = ux * R, z = uz * R, b = pos.length / 3;
    c.copy(TONE[(r() * 4) | 0]).lerp(deep, Math.max(0, 0.9 - rim) * 0.9).multiplyScalar(0.4 + r() * 0.27);
    for (const [e, f] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { uv.push((e + 1) / 2, (f + 1) / 2); pos.push(x + dx * e + sx * f, y + dy * e + tw * f, z + dz * e + sz * f); nor.push(ux * 0.7, 0.6, uz * 0.7); col.push(c.r, c.g, c.b); }
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

/** 처음 화면에서 이보다 먼 나무는 화면이 뜬 뒤에 만든다 */
const EARLY = 900;
/** at: 처음 서는 자리(노선 거리). 주면 그 둘레의 나무만 바로 세우고, 나머지는 late 가 돌려준다 */
export function buildRedwoods(field: TerrainField, list: NonNullable<SectionDef['redwoods']>, at?: number) {
  const group = new THREE.Group(), route = field.route, up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), M = new THREE.Matrix4(), shapes = new Map<string, THREE.BufferGeometry>();
  type Tree = { m: THREE.Matrix4; p: THREE.Vector3; h: number }; let mat: THREE.MeshStandardMaterial | null = null;
  const leaf = () => {
    if (mat) return mat; mat = new THREE.MeshStandardMaterial({ map: spray(), alphaTest: 0.35, alphaToCoverage: true, vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    // 잎은 앞뒤를 가리지 않고 같은 빛을 받는다
    mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = vec3(diffuse);'); };
    return mat;
  };
  const model = (v: number, l: number) => { const k = `${v}|${l}`; let g = shapes.get(k); if (!g) shapes.set(k, (g = shape(v + 1, l))); return g; };
  const near = new Map<string, Tree[]>(), far = new Map<string, Tree[]>();
  list.forEach(([s, lat, tall, girth = 1], i) => { const q = route.offset(s, lat), key = `${i % SHAPES}|${Math.floor(q.x / CELL)}|${Math.floor(q.z / CELL)}`, cells = at === undefined || Math.abs(s - at) < EARLY ? near : far, p = new THREE.Vector3(q.x, field.height(q.x, q.z) - 0.05, q.z), e = cells.get(key) ?? []; if (!e.length) cells.set(key, e); e.push({ p, h: tall, m: new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(up, i * 2.4), new THREE.Vector3(tall * girth, tall, tall * girth)) }); });
  const plant = (key: string, e: Tree[], to: THREE.Object3D) => {
    const lod = new THREE.LOD(), mid = e.reduce((a, o) => a.add(o.p), new THREE.Vector3()).divideScalar(e.length); lod.position.copy(mid);
    LODS.forEach((from, l) => { const m = new THREE.InstancedMesh(model(+key[0], l), leaf(), e.length); e.forEach((o, i) => { m.setMatrixAt(i, M.makeTranslation(o.p.x - mid.x, o.p.y - mid.y, o.p.z - mid.z).multiply(o.m)); const k = 0.9 + ((Math.abs(Math.round(o.p.x * 7 + o.p.z * 3)) % 10) / 10) * 0.25; m.setColorAt(i, c.setRGB(k * (k > 1.07 ? 1.12 : 1), k, k * 0.95)); }); m.castShadow = l < 2; m.receiveShadow = l < 2; m.computeBoundingSphere(); lod.addLevel(m, from, 0.06); });
    lod.updateMatrixWorld(true); to.add(lod);
  };
  leaf(); // 잎 그림은 이 세상의 것으로 남아야 함께 치워진다
  for (const [key, e] of near) plant(key, e, group);
  /** 먼 나무를 조금씩 만들어 돌려준다. 장면에 넣는 일은 부른 쪽이 한다 */
  const late = async () => { const more = new THREE.Group(); for (const [key, e] of far) { plant(key, e, more); await new Promise((ok) => setTimeout(ok)); } return more; };
  return { group, late: far.size ? late : null };
}
