import * as THREE from 'three';
import { sharedNoise } from './weather';

/** 참고 자료의 밭 모양대로 나눈 바닥. 무늬가 타일처럼 되풀이되지 않게 그림을 쓰지 않고 크기가 다른 얼룩 셋을 겹쳐 칠한다.
 *  [어두운 색, 밝은 색, 이랑 간격(m, 0 이면 이랑 없음), 이랑의 세기] */
const LOOK = {
  paddy: ['#35481c', '#56712d', 0.42, 0.16], till: ['#574733', '#7f6a4c', 0.9, 0.26], rows: ['#3f4d22', '#66743a', 1.1, 0.34], crop: ['#4b5f27', '#768a43', 0.7, 0.2], barren: ['#63533c', '#8f7d5f', 0, 0], /** 붉은 칠이 벗겨져 베이지 바닥이 드러난 콘크리트(아라 15.5km 주차장) */ worn: ['#8d5a48', '#b19c7c', 0, 0], /** 공사장의 밝은 모래흙 */ sandy: ['#a58a62', '#cdb48a', 0, 0], /** 검은 비닐을 씌운 두둑 */ mulch: ['#2b2e2a', '#4c4a3e', 1.3, 0.42], /** 벼를 베어 낸 마른 논 */ straw: ['#8d7f58', '#b5a679', 0.6, 0.12], /** 갈아엎은 짙은 흙 */ tilth: ['#38342b', '#55503f', 0.8, 0.2], /** 봄에 갈아 둔 잿빛 도는 밭 */ fallow: ['#625a44', '#8a8163', 0.9, 0.2], /** 다져진 누런 흙 */ tan: ['#94855f', '#b8a87e', 0, 0], /** 흰 비닐을 씌운 두둑 */ vinyl: ['#a9aaa2', '#cfd0c9', 1.8, 0.45], reeds: ['#5c5a34', '#8d8455', 0, 0], turf: ['#27492f', '#2f5638', 0, 0], court: ['#3f5f86', '#486b94', 0, 0], /** 무엇을 심는지 모르는 밭: 낮은 풀이 섞인 풀색 */ sward: ['#53642c', '#7a8b49', 0, 0],
} as const;
export type PlotKind = keyof typeof LOOK;
/** 풀을 비우는 정도(0~1) */
export const PLOT_BARE: Record<PlotKind, number> = { paddy: 0.9, till: 0.94, rows: 0.55, crop: 0.9, barren: 0.86, worn: 1, mulch: 0.95, straw: 0.95, tilth: 0.95, fallow: 0.94, tan: 1, vinyl: 0.97, sandy: 1, reeds: 0, turf: 1, court: 1, sward: 0.5 };

export function plotMaterial(kind: PlotKind) {
  const [a, b, gap, deep] = LOOK[kind], rgb = (c: string) => new THREE.Color(c).toArray().map((v) => v.toFixed(4)).join(','), flat = kind === 'turf' || kind === 'court';
  const m = new THREE.MeshStandardMaterial({ roughness: 0.97, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.customProgramCacheKey = () => `plot-${kind}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNz = { value: sharedNoise() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl; varying vec2 vRow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = (modelMatrix * vec4(position, 1.0)).xyz; vRow = uv * 3.44;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl; varying vec2 vRow; uniform sampler2D uNz;').replace('#include <map_fragment>', `
      { vec2 q = vPl.xz; float big = texture2D(uNz, q * 0.0071 + 0.17).r, mid = texture2D(uNz, q.yx * 0.031 + 0.4).g, fine = texture2D(uNz, vec2(q.x * 0.83 + q.y * 0.21, q.y * 0.79 - q.x * 0.19)).r, near = 1.0 - smoothstep(25.0, 90.0, length(vViewPosition));
        float k = clamp(${flat ? '0.5 + (mid - 0.5) * 0.5' : '0.5 + (big - 0.5) * 1.5 + (mid - 0.5) * 0.9'} + (fine - 0.5) * 0.9 * near, 0.0, 1.0);
        ${kind === 'worn' ? 'k = 0.12 + 0.88 * smoothstep(0.22, 0.62, k + (mid - 0.5) * 0.5) - (fine - 0.5) * 0.2;' : ''}
        diffuseColor.rgb = mix(vec3(${rgb(a)}), vec3(${rgb(b)}), k);
        ${gap ? `float w_ = vRow.x / ${gap.toFixed(2)} + (mid - 0.5) * 0.5; diffuseColor.rgb *= 1.0 - ${deep.toFixed(2)} * smoothstep(0.3, 0.95, abs(fract(w_) * 2.0 - 1.0)) * (1.0 - smoothstep(0.3, 0.9, fwidth(w_)));` : ''} }`);
  };
  return m;
}
