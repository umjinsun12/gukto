import { getFile } from '../core/at';
import * as THREE from 'three';
import { discard, use } from '../core/shelf';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Pace } from '../core/pace';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sharedNoise } from './weather';

/** 블렌더로 만든 길가 건물(scripts/assets/buildings.py)의 모형과 재질. 재질 하나가 여러 칸의 그림을 골라 쓰므로 건물 하나가 그리기 한 번이다 */
export interface BuildingKit { /** 이름 → [가까운 모습, 먼 모습] */ geo: Map<string, THREE.BufferGeometry[]>; mat: THREE.Material; /** 꼭짓점 색에 곱하는 값 */ gain: number; all: { dispose(): void }[] }
const loading = new Map<string, Promise<BuildingKit>>();
/** 건물이 있는 조각을 처음 만들 때 그 조각에 쓰는 모형 파일을 한 번만 받는다. id 는 파일 이름의 앞부분(대개 노선 id). 실패하면 다음 조각에서 다시 받는다. 달리는 중에 받으면 pace 만큼씩 나눠 푼다 */
export function loadBuildingKit(base: string, id: string, pace = new Pace()) { let p = loading.get(id); if (!p) loading.set(id, p = load(base, id, pace).catch((e) => { loading.delete(id); throw e; })); return p; }

/** 시작 화면에서 다른 노선을 고르면 앞 노선의 건물 모형을 놓는다. 재질 그림 두 장(all 의 앞 둘)은 노선이 함께 쓰므로 남긴다.
 *  keep 은 세상을 버릴 때 지우지 않는 것의 목록이라, 여기서도 빼야 메모리가 돌아온다. all 을 비워 두면 뒤늦게 멈춘 세상이 다시 넣지도 못한다 */
export function forgetBuildingKits(keep?: Set<unknown>) { for (const p of loading.values()) p.then((kit) => { for (const x of kit.all.splice(2)) { keep?.delete(x); x.dispose(); } }, () => {}); loading.clear(); }

/** 세로로 쌓은 그림을 칸마다 한 장인 배열 텍스처로 */
async function layers(url: string, srgb: boolean, pace: Pace) {
  const r = await getFile(url); if (!r.ok) throw new Error(`건물 그림을 받지 못했습니다 (${url})`); const img = await createImageBitmap(await r.blob()); /* 다른 줄에서 푼다 */ const n = img.width, count = Math.round(img.height / n), c = document.createElement('canvas'); c.width = n; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!, data = new Uint8Array(n * n * 4 * count); g.drawImage(img, 0, 0); img.close();
  // 그림은 위에서부터, 텍스처는 아래에서부터 센다
  for (let k = 0; k < count; k++) { await pace.rest(); const d = g.getImageData(0, k * n, n, n).data; for (let y = 0; y < n; y++) data.set(d.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), (k * n + y) * n * 4); }
  const t = new THREE.DataArrayTexture(data, n, n, count); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

const GLASS = '8.0';
/** 동판에 비치는 하늘빛을 늘리는 배율. 참고 자료에서는 그늘진 면도 밝은 청록이다 */
const SHEEN = '2.3';
function material(color: THREE.Texture, normal: THREE.Texture, gain: number, metal = true) {
  const COPPER = metal ? '3.0' : '99.0'; // 하굿둑 수문탑의 유리는 하늘을 덜 비추는 짙은 파랑이다
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }); m.customProgramCacheKey = () => (metal ? 'building-kit' : 'building-kit-plain');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uBc: { value: color }, uBn: { value: normal }, uNz: { value: sharedNoise() }, uGain: { value: gain } });
    // _lay: 칸 번호, 그늘(0~255)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _lay; varying vec2 vBuv; varying vec2 vLay; varying vec3 vBp; varying vec3 vBs;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBuv = uv; vLay = vec2(_lay.x, _lay.y / 255.0); vBp = (modelMatrix * vec4(position, 1.0)).xyz; vBs = vec3(dot(position.xz, normalize(vec2(-normal.z, normal.x) + 0.0001)), position.y, abs(normal.y));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBuv; varying vec2 vLay; varying vec3 vBp; varying vec3 vBs; uniform mediump sampler2DArray uBc, uBn; uniform sampler2D uNz; uniform float uGain; vec3 bNr = vec3(0.5); float glass = 0.0;')
      .replace('#include <color_fragment>', `{ vec3 at_ = vec3(vBuv, floor(vLay.x + 0.5)); glass = 1.0 - step(0.5, abs(vLay.x - ${GLASS})); bNr = texture(uBn, at_).rgb;
        float side = 1.0 - smoothstep(0.55, 0.85, vBs.z);
        // vBs: 벽면을 따라간 거리와 높이(모형 좌표). 노선 좌표는 커서 오차가 보인다. 같은 무늬가 되풀이돼 보이지 않게 큰 얼룩을, 벽에는 옅은 빗물 자국을 곱한다
        vec2 q_ = mix(vBp.xz, vBs.xy, step(0.5, side)); float blot = texture2D(uNz, q_ * 0.043 + 0.3).r, run = texture2D(uNz, vBs.xy * vec2(0.19, 0.017)).g;
        diffuseColor.rgb *= texture(uBc, at_).rgb * vColor.rgb * vColor.rgb * uGain * mix(1.0 + (blot - 0.5) * 0.2 - side * 0.08 * smoothstep(0.5, 0.8, run), 1.0, glass); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(bNr.b, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `{ vec3 e0 = dFdx(vBp), e1 = dFdy(vBp); vec2 s0 = dFdx(vBuv), s1 = dFdy(vBuv); vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz), p1 = cross(e1, wn), p0 = cross(wn, e0), t_ = p1 * s0.x + p0 * s1.x, b_ = p1 * s0.y + p0 * s1.y; float d_ = max(dot(t_, t_), dot(b_, b_));
        vec2 nm = bNr.xy * 2.0 - 1.0; if (d_ > 0.0) normal = normalize((viewMatrix * vec4(wn * sqrt(max(0.05, 1.0 - dot(nm, nm))) + (t_ * nm.x + b_ * nm.y) * faceDirection * inversesqrt(d_), 0.0)).xyz); }`)
      // 아랫면에 비치는 땅빛이 붉지 않게 하고, 가려진 자리는 하늘빛을 줄인다
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float cu_ = 1.0 - step(0.5, abs(vLay.x - ${COPPER})), ao_ = mix(vLay.y, 1.0, cu_ * 0.5), dn = clamp(-(normal * mat3(viewMatrix)).y, 0.0, 1.0); vec3 id = reflectedLight.indirectDiffuse; id = mix(id, vec3(dot(id, vec3(0.333))) * vec3(0.94, 0.9, 0.82), dn * 0.85 * (1.0 - cu_)) * mix(1.0, ${SHEEN}, cu_);
          reflectedLight.indirectDiffuse = id * ao_; reflectedLight.indirectSpecular *= mix(ao_, 1.0, glass * 0.6) * mix(1.0, ${metal ? '1.7' : '0.6'}, glass); reflectedLight.directDiffuse *= mix(0.6, 1.0, ao_); reflectedLight.directSpecular *= ao_; }`);
  };
  return m;
}

/** 기와, 물결 슬레이트, 붉은 벽돌 칸까지 담은 큰 그림(bldx)을 받는 모형 파일. 다른 파일은 그 칸을 쓰지 않으므로 작은 그림(bld)만 받는다 */
const WIDE = new Set(['saejae', 'saejae-pass', 'saejae-end', 'ihwaryeong', 'namhangang-homes', 'namhangang-tangeumdae', 'bukhangang', 'bukhangang-sangcheon', 'bukhangang-gapyeong']);
/** 재질 그림 두 장은 모형 파일이 여럿이어도 한 번만 받아 함께 쓴다 */
const shared = new Map<string, Promise<THREE.Texture[]>>();
const pictures = (tex: string, pace: Pace) => { let p = shared.get(tex); if (!p) shared.set(tex, p = Promise.all([layers(`${tex}_c.webp`, true, pace), layers(`${tex}_n.webp`, false, pace)]).catch((e) => { shared.delete(tex); throw e; })); const own = p; use(tex, (keep) => { shared.delete(tex); discard(own, (q) => q)(keep); }); return p; };

const load = (base: string, id: string, pace: Pace) => loadModelKit(base, `models/${id}-buildings.glb`, WIDE.has(id) ? 'tex/bldx' : 'tex/bld', pace);
/** 같은 틀로 구운 다른 모형 묶음(하굿둑). tex 는 그림 두 장의 앞이름이고, metal 이 거짓이면 셋째 칸을 동판으로 보지 않는다 */
export async function loadModelKit(base: string, model: string, tex: string, pace: Pace, look: { metal?: boolean } = {}): Promise<BuildingKit> {
  const [gltf, [c, n]] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}${model}`), pictures(`${base}${tex}`, pace)]);
  const geo: BuildingKit['geo'] = new Map(), all: BuildingKit['all'] = [c, n]; let gain = 1; gltf.scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = []; gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    await pace.rest(); const o: THREE.Object3D = m, g = m.geometry, k = o.name.lastIndexOf('_'), name = o.name.slice(0, k), l = geo.get(name) ?? [];
    // 줄여 담은 위치를 되돌린다. 노멀은 그대로 써도 된다(크기만 바뀌고 돌지 않는다)
    const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); l[Number(o.name.slice(k + 1))] = g; geo.set(name, l); gain = o.userData.gain ?? gain; all.push(g); for (const x of [m.material].flat()) x.dispose();
  }
  const mat = material(c, n, gain, look.metal ?? true); all.push(mat); return { geo, mat, gain, all };
}
