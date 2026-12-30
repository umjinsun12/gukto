import { getFile } from '../core/at';
import * as THREE from 'three';
import { foliageLighting } from '../render/atmosphere';
import { LEAF_SUMMER_GLSL } from './season';

export const SPECIES = ['oakA', 'oakB', 'oakC', 'zelkova', 'cherry', 'green', 'redpine', 'nutpineA', 'nutpineB', 'larch', 'willow', 'shrub', 'shrubRed'] as const;
export type Species = (typeof SPECIES)[number];
interface Part { n: number; i: number; wide: boolean; pos: number; nor: number; uv: number; idx: number }
export interface TreeModel { name: Species; bark: 0 | 1; h: number; w: number; lods: { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry }[] }

/** scripts/assets/trees.mjs 가 만든 나무 뼈대와 잎 카드 */
export async function loadTreeModels(base: string): Promise<TreeModel[]> {
  const buf = await getFile(`${base}models/trees.bin`).catch(() => { throw new Error('나무 자료를 받지 못했습니다'); }).then((r) => { if (!r.ok) throw new Error('나무 자료를 받지 못했습니다'); return r.arrayBuffer(); });
  const n = new DataView(buf).getUint32(0, true), at = 4 + n;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { name: Species; bark: 0 | 1; h: number; w: number; lod: Record<'wood' | 'leaf', Part>[] }[];
  const geo = (p: Part, uvScale: number) => {
    const g = new THREE.BufferGeometry(), src = new Int16Array(buf, at + p.pos, p.n * 3), pos = new Float32Array(p.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = src[i] / 200;
    const su = new Uint16Array(buf, at + p.uv, p.n * 2), uv = new Float32Array(p.n * 2);
    for (let i = 0; i < uv.length; i++) uv[i] = su[i] / uvScale;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    // w 에는 수관 안쪽일수록 어두운 값이 들어 있다
    const na = new THREE.BufferAttribute(new Int8Array(buf, at + p.nor, p.n * 4), 4, true);
    g.setAttribute('normal', na);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(p.wide ? new Uint32Array(buf, at + p.idx, p.i) : new Uint16Array(buf, at + p.idx, p.i), 1));
    return g;
  };
  return head.map((h) => ({ name: h.name, bark: h.bark, h: h.h, w: h.w, lods: h.lod.map((l) => ({ wood: geo(l.wood, 1024), leaf: geo(l.leaf, 65536) })) }));
}

/** 달리는 사람의 가슴 자리. 카메라가 매 프레임 적는다 */
export const treeGuard = { uRider: { value: new THREE.Vector3(0, -1e4, 0) } };
/** 카메라 코앞의 잎과 가지, 그리고 카메라와 달리는 사람 사이를 가리는 것만 비운다. 나무 재질에만 붙인다. 비탈의 풀, 떨기, 덩굴에는 붙이지 않는다 */
export function clearNear(sh: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) {
  Object.assign(sh.uniforms, treeGuard);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRider;').replace('#include <alphahash_fragment>', `
    { vec3 v_ = -vViewPosition, r_ = (viewMatrix * vec4(uRider, 1.0)).xyz; float keep_ = smoothstep(2.6, 3.2, length(v_));
      if (r_.z < -1.0 && v_.z > r_.z + 0.3) keep_ = min(keep_, smoothstep(0.9, 1.25, length((v_.xy / v_.z - r_.xy / r_.z) * r_.z / vec2(0.75, 1.15))));
      if (keep_ < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= keep_) discard; }
    #include <alphahash_fragment>`);
}
export const treeFade = { uFade: { value: new THREE.Vector2(100, 112) } };
/** 바람과 거리별 사라짐을 붙인 나무 재질 */
export function treeMaterial(map: THREE.Texture, leafy: boolean, wind: { value: number }, summer = false, tree = true) {
  const m = new THREE.MeshLambertMaterial({ map, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  m.alphaTest = leafy ? 0.38 : 0.01; m.alphaToCoverage = true;
  m.customProgramCacheKey = () => `tree${leafy}${summer}${tree}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, treeFade, { uWind: wind });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float aoIn; varying float vAo; varying float vFade; uniform vec2 uFade; uniform float uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 at_ = instanceMatrix[3].xyz; float ph = at_.x * 0.13 + at_.z * 0.17;
        float sway = smoothstep(1.5, 14.0, position.y);
        transformed.xz += vec2(sin(uWind * 1.1 + ph), cos(uWind * 0.9 + ph * 1.3)) * sway * 0.09;
        ${leafy ? 'transformed += normal * sin(uWind * 2.7 + position.x * 2.1 + position.y * 1.7 + ph) * 0.022;' : ''}
        vFade = 1.0 - smoothstep(uFade.x, uFade.y, distance(cameraPosition.xz, at_.xz));
        #else
        vFade = 1.0;
        #endif
        vAo = aoIn;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vAo; varying float vFade;${LEAF_SUMMER_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${leafy && summer ? 'diffuseColor.rgb = leafSummer(diffuseColor.rgb, vMapUv);' : ''}`)
      .replace('#include <alphatest_fragment>', `
        ${leafy ? 'diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.06) + 0.5, 0.0, 1.0);' : 'diffuseColor.a = 1.0;'}
        diffuseColor.a *= vFade;
        if (diffuseColor.a < 0.02) discard;`);
    if (tree) clearNear(sh);
    foliageLighting(sh, { ao: 'vAo', through: leafy ? '0.62' : '0.0' });
  };
  return m;
}
/** 정점 법선 w 를 따로 읽을 수 있게 같은 버퍼를 겹쳐 본다 */
export function shareAo(g: THREE.BufferGeometry) {
  const a = g.attributes.normal as THREE.BufferAttribute, ib = new THREE.InterleavedBuffer(a.array as Int8Array, 4);
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true));
  g.setAttribute('aoIn', new THREE.InterleavedBufferAttribute(ib, 1, 3, true));
  return g;
}

export const VIEWS = 8;
export interface Impostors { albedo: THREE.Texture; normal: THREE.Texture; rows: number; size: { w: number; h: number }[] }
/** 나무를 여덟 방향에서 찍어 먼 숲에 쓸 그림을 만든다(실행할 때 한 번) */
export async function bakeImpostors(renderer: THREE.WebGLRenderer, models: TreeModel[], leaves: THREE.Texture, barks: THREE.Texture[], px: number, summer = false): Promise<Impostors> {
  const rows = models.length, make = () => new THREE.WebGLRenderTarget(px * VIEWS, px * rows, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, colorSpace: THREE.NoColorSpace });
  const targets = [make(), make()], scene = new THREE.Scene(), old = renderer.getRenderTarget(), auto = renderer.autoClear;
  const mat = (map: THREE.Texture, mode: number, leaf: boolean) => new THREE.ShaderMaterial({
    side: leaf ? THREE.DoubleSide : THREE.FrontSide, uniforms: { map: { value: map } },
    vertexShader: 'attribute float aoIn; varying vec2 vU; varying vec3 vN; varying float vA; void main(){ vU = uv; vN = normal; vA = aoIn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${LEAF_SUMMER_GLSL} uniform sampler2D map; varying vec2 vU; varying vec3 vN; varying float vA; void main(){ vec4 c = texture2D(map, vU); ${leaf ? `if (c.a < 0.35) discard; ${summer ? 'c.rgb = leafSummer(c.rgb, vU);' : ''}` : ''} gl_FragColor = ${mode ? 'vec4(normalize(vN) * 0.5 + 0.5, vA)' : 'vec4(sqrt(c.rgb), 1.0)'}; }`,
  });
  const size = models.map((m) => ({ w: m.w * 1.03, h: m.h * 1.02 }));
  // 그림 올리기, 셰이더 엮기, 나무 한 그루씩 그리기를 나눠 시작 화면이 멈추지 않게 한다. 쉬기 전에는 늘 화면 쪽 설정을 되돌린다
  const rest = () => new Promise<void>((r) => setTimeout(r, 0)), mats = [0, 1].map((mode) => ({ wood: barks.map((b) => mat(b, mode, false)), leaf: mat(leaves, mode, true) })), all = mats.flatMap((m) => [...m.wood, m.leaf]);
  for (const t of [leaves, ...barks]) { renderer.initTexture(t); await rest(); }
  const trial = new THREE.Scene(); for (const m of all) trial.add(new THREE.Mesh(models[0].lods[0].leaf, m)); renderer.setRenderTarget(targets[0]); const ready = renderer.compileAsync(trial, new THREE.OrthographicCamera()); renderer.setRenderTarget(old); /* 셰이더는 그릴 곳에 따라 달라 구울 그림을 걸고 엮는다 */ await ready;
  for (const [mode, rt] of targets.entries()) for (const [row, m] of models.entries()) {
    renderer.autoClear = false; renderer.setRenderTarget(rt);
    if (!row) { renderer.setClearColor(mode ? 0x808080 : 0x000000, 0); rt.scissorTest = false; rt.viewport.set(0, 0, px * VIEWS, px * rows); renderer.setRenderTarget(rt); renderer.clear(); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(m.lods[0].wood, mats[mode].wood[m.bark]), new THREE.Mesh(m.lods[0].leaf, mats[mode].leaf)); scene.add(g);
    for (let v = 0; v < VIEWS; v++) {
      const a = (v / VIEWS) * Math.PI * 2, s = size[row], cam = new THREE.OrthographicCamera(-s.w, s.w, s.h, 0, 1, 80);
      cam.position.set(Math.sin(a) * 40, 0, Math.cos(a) * 40); cam.lookAt(0, 0, 0);
      rt.viewport.set(v * px + 2, row * px, px - 4, px);
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
    }
    scene.remove(g); renderer.setRenderTarget(old); renderer.autoClear = auto; await rest();
  }
  all.forEach((m) => m.dispose());
  return { albedo: targets[0].texture, normal: targets[1].texture, rows, size };
}
