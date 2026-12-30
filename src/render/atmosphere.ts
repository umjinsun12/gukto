import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import type { Tier } from './tier';

/** 늦가을 오후. 해는 남서쪽 높이 29° (하늘 사진의 해 높이와 같다) */
export const SUN_DIR = new THREE.Vector3(-0.62, 0.48, 0.6).normalize();
export const SUN_COLOR = new THREE.Color(1, 0.88, 0.72), SUN_POWER = 5.1;
/** 하늘 사진의 해 방위를 SUN_DIR 에 맞추는 회전(바퀴 수). scripts/assets/prepare_sky_ground.py 가 계산 */
const TURN = 0.2767787856131544;
/** 하늘 산란광을 사진기의 그늘 색온도로 맞춘다(맑은 날 그늘이 지나치게 파랗게 보이지 않게) */
const SHADE = [1.8, 1.5, 1.12];
const SH: number[][] = [[0.8463, 1.0141, 1.2741], [-0.1156, 0.1517, 0.5538], [0.1506, 0.1608, 0.1366], [-0.1835, -0.1895, -0.1578], [-0.1326, -0.1586, -0.1644], [0.11, 0.1344, 0.1403], [0.1028, 0.1527, 0.1881], [-0.1782, -0.1942, -0.1683], [0.2312, 0.3097, 0.3568]];

const f = (n: number) => n.toFixed(5), v3 = (a: number[]) => `vec3(${a.map(f).join(', ')})`;
/** 하늘 사진에서 뽑은 산란광. 잎·풀처럼 가벼운 재질이 함께 쓴다 */
export const AMBIENT_GLSL = /* glsl */ `
  vec3 skyIrradiance(vec3 n) {
    return max(vec3(0.0), ${v3(SH[0])} * 0.886227 + ${v3(SH[1])} * 1.023328 * n.y + ${v3(SH[2])} * 1.023328 * n.z + ${v3(SH[3])} * 1.023328 * n.x
      + ${v3(SH[4])} * 0.858086 * n.x * n.y + ${v3(SH[5])} * 0.858086 * n.y * n.z + ${v3(SH[6])} * (0.743125 * n.z * n.z - 0.247708) + ${v3(SH[7])} * 0.858086 * n.x * n.z + ${v3(SH[8])} * 0.429043 * (n.x * n.x - n.y * n.y)) * ${v3(SHADE)};
  }`;
/** 거리와 방향에 따른 대기 원근: 먼 산은 푸르게, 해 쪽은 희게 */
const air = (clear: string) => /* glsl */ `
  #define AIR_CLEAR ${clear}
  vec3 airTone(vec3 d, float k) {
    float a = max(dot(normalize(vec3(d.x, 0.0001, d.z)), ${v3(new THREE.Vector3(SUN_DIR.x, 0, SUN_DIR.z).normalize().toArray())}), 0.0);
    return mix(mix(vec3(0.47, 0.645, 0.82), vec3(0.30, 0.55, 0.82), k), mix(vec3(1.0), vec3(0.66, 0.80, 0.98), k), pow(a, 5.0) * 0.85) * 0.92;
  }
  vec3 aerialAt(vec3 c, vec3 ray, float k) {
    float dist = length(ray); vec3 d = ray / max(dist, 0.001);
    float low = exp(-max(cameraPosition.y + ray.y * 0.5 - 25.0, 0.0) / 260.0);
    vec3 t = exp(-dist * vec3(0.000066, 0.000088, 0.000122) * (0.55 + 0.75 * low) * mix(1.0, 0.55, k));
    return c * t + airTone(d, k) * (1.0 - t);
  }
  vec3 airColor(vec3 d) { return airTone(d, AIR_CLEAR); }
  vec3 aerial(vec3 c, vec3 ray) { return aerialAt(c, ray, AIR_CLEAR); }`;
/** 하늘과 공기의 맑기: 0 가을 사진, 1 뿌연 여름, 2 맑음. 1과 2 사이는 섞는다. 하늘, 물, 먼 숲이 이 값 하나를 함께 읽는다 */
export const AIR_HAZE: THREE.IUniform<number> = { value: 0 };
/** 직접 쓴 셰이더(물, 먼 숲)의 공기. 앞에 uHaze(AIR_HAZE)를 적어 둔 곳에 붙인다. 기본 재질은 안개 짙기 자리(fogDensity)에 적은 값으로 가른다 */
export const AIR_GLSL = air('clamp(uHaze - 1.0, 0.0, 1.0)');
const HAZY_FOG = 0.0001, CLEAR_FOG = 0.0002;
/** 맑기 k(0 뿌연 여름, 1 맑음)를 기본 재질의 안개 짙기 자리에 적는 값으로 */
export const airFog = (k: number) => HAZY_FOG + (CLEAR_FOG - HAZY_FOG) * k;
/** 맑은 구간(SectionDef.air 가 'clear')인지 정한다. 세계를 만들기 전에 부른다 */
export function setAir(sky: Sky, clear: boolean, summer = true) { sky.uniforms.uHaze.value = clear ? 2 : summer ? 1 : 0; }

// 모든 기본 재질의 안개를 위 식으로 바꾼다
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vFogRay;\n${air('0.0')}\n#endif`;
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = aerialAt(gl_FragColor.rgb, vFogRay, clamp(fogDensity * 10000.0 - 1.0, 0.0, 1.0));\n#endif';

export const SKY_GLSL = /* glsl */ `
  uniform sampler2D uSky; uniform float uSkyRows, uHaze;
  float skyHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float skyNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x), mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + 1.0), f.x), f.y); }
  /** 여름의 뿌연 하늘과 뭉게구름. 하늘 사진은 가을 것 한 장이라 위에 덧입힌다 */
  vec3 summerSky(vec3 c, vec3 d) {
    float y = max(d.y, 0.0); vec2 p = d.xz / (y + 0.16) * 1.15;
    float n = skyNoise(p) * 0.5 + skyNoise(p * 2.1 + 7.3) * 0.27 + skyNoise(p * 4.6 + 3.1) * 0.15 + skyNoise(p * 9.7) * 0.08;
    c = mix(c, vec3(0.4, 0.68, 1.12), 0.5); c = mix(c, vec3(0.98, 1.1, 1.22), exp(-y * 3.6) * 0.78);
    return mix(c, vec3(1.32, 1.34, 1.38) * (0.78 + 0.34 * n), smoothstep(0.5, 0.7, n) * smoothstep(0.015, 0.12, d.y) * 0.8);
  }
  /** 맑은 10월 하늘: 짙은 파랑에서 지평선으로 옅어지고 엷은 구름이 조금 */
  vec3 clearSky(vec3 d) {
    float y = max(d.y, 0.0); vec2 p = d.xz / (y + 0.2) * vec2(0.8, 1.3);
    float n = skyNoise(p) * 0.52 + skyNoise(p * 2.3 + 5.1) * 0.28 + skyNoise(p * 5.2 + 1.7) * 0.2, s = max(dot(normalize(d), ${v3(SUN_DIR.toArray())}), 0.0);
    vec3 c = mix(vec3(0.018, 0.20, 0.66), vec3(0.33, 0.70, 1.02), exp(-y * 3.6)); c += vec3(0.5, 0.48, 0.42) * (pow(s, 9.0) * 0.5 + pow(s, 60.0) * 0.5);
    return mix(c, vec3(1.12, 1.16, 1.22), smoothstep(0.55, 0.82, n) * smoothstep(0.02, 0.16, d.y) * 0.62);
  }
  vec3 skyRadiance(vec3 d) {
    if (uHaze > 1.999) return clearSky(d);
    float u = atan(d.z, d.x) * 0.15915494 + 0.5 - ${f(TURN)};
    float v = acos(clamp(d.y, -1.0, 1.0)) * 0.31830989 * uSkyRows;
    // 경도 이음매에서 밉맵이 튀지 않게 고정 단계로 읽는다
    vec3 c = min(textureLod(uSky, vec2(fract(u), 1.0 - min(v, 0.999)), 0.0).rgb, vec3(1.35));
    return uHaze > 1.001 ? mix(summerSky(c, d), clearSky(d), uHaze - 1.0) : uHaze > 0.5 ? summerSky(c, d) : c;
  }`;

export interface Sky { texture: THREE.Texture; uniforms: { uSky: THREE.IUniform; uSkyRows: THREE.IUniform; uHaze: THREE.IUniform }; env: THREE.Texture; mesh: THREE.Mesh }

export async function loadSky(renderer: THREE.WebGLRenderer, base: string, summer = false): Promise<Sky> {
  const texture = await new HDRLoader().loadAsync(`${base}tex/sky.hdr`);
  texture.wrapS = THREE.RepeatWrapping; texture.minFilter = texture.magFilter = THREE.LinearFilter;
  const img = texture.image as { width: number; height: number };
  const uniforms = { uSky: { value: texture }, uSkyRows: { value: img.width / 2 / img.height }, uHaze: AIR_HAZE }; AIR_HAZE.value = summer ? 1 : 0;
  const make = (env: boolean) => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 0.0)).xyz; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * vD, 1.0); gl_Position = ${env ? 'p' : 'p.xyww'}; }`,
    fragmentShader: `${SKY_GLSL} varying vec3 vD;
      void main(){ vec3 d = normalize(vD); vec3 c = skyRadiance(d);
        ${env ? `c = mix(vec3(0.23, 0.175, 0.11), c, smoothstep(-0.03, 0.01, d.y)) * ${v3(SHADE)};` : `float s = dot(d, ${v3(SUN_DIR.toArray())}); c += vec3(1.0, 0.9, 0.7) * (smoothstep(0.99988, 0.99996, s) * 30.0 + pow(max(s, 0.0), 900.0) * 0.8);`}
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), make(true)));
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(envScene, 0, 0.1, 100).texture;
  pmrem.dispose();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), make(false));
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return { texture, uniforms, env, mesh };
}

export function buildSun(t: Tier) {
  const sun = new SunLight(SUN_COLOR, SUN_POWER);
  sun.position.copy(SUN_DIR).multiplyScalar(100);
  sun.castShadow = true;
  sun.shadow.mapSize.set(t.shadow, t.shadow);
  sun.shadow.camera.far = t.shadowFar;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 1.7;
  return sun;
}

/** 잎·풀·그림 나무 공통: 앞뒤 구분 없는 법선, 하늘 산란광, 해를 등진 잎의 비침 */
export function foliageLighting(sh: { fragmentShader: string }, o: { ao: string; through: string; normal?: string }) {
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\n${AMBIENT_GLSL}`)
    .replace('#include <normal_fragment_begin>', `float faceDirection = 1.0; vec3 normal = normalize(${o.normal ?? 'vNormal'}); vec3 nonPerturbedNormal = normal;`)
    .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { float ao_ = ${o.ao}; irradiance += skyIrradiance(normalize(normal * mat3(viewMatrix))) * ao_;
        reflectedLight.directDiffuse *= mix(0.45, 1.0, ao_);
        float back = max(-dot(normal, directLight.direction), 0.0) * 0.55 + pow(max(dot(-geometryViewDir, directLight.direction), 0.0), 4.0) * 0.8;
        reflectedLight.directDiffuse += directLight.color * back * ${o.through} * ao_ * diffuseColor.rgb * vec3(1.12, 1.0, 0.72) * 0.3183; }`);
}
