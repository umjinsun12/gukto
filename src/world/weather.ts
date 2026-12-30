import * as THREE from 'three';
import { noiseTexture } from './textures';

let shared: THREE.Texture | null = null;
export const sharedNoise = () => (shared ??= noiseTexture());

/** 단색 재질에 빗물 자국, 얼룩, 알갱이를 입힌다. 벽은 세로로 흐른 자국, 윗면은 먼지 얼룩.
 *  ribs 는 골판 지붕의 골 간격(m), form 은 콘크리트 거푸집의 옅은 가로 이음(1.8m 마다) */
export function weathered<T extends THREE.MeshStandardMaterial>(m: T, amount = 1, ribs = 0, form = false): T {
  m.customProgramCacheKey = () => `weather${amount}|${ribs}|${form}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNz = { value: sharedNoise() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
          vWq = (modelMatrix * wq).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; uniform sampler2D uNz; float gUnder = 0.0;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 gn = normalize(cross(dFdx(vWq), dFdy(vWq))); float side = 1.0 - smoothstep(0.55, 0.85, abs(gn.y)), away = length(vViewPosition);
          // 벽을 따라 잰 거리는 큰 축 하나로 잡는다. 화면 미분으로 구한 방향을 수천 m 좌표에 곱하면 화소마다 튀어 나무판 같은 세로결이 된다
          float u = abs(gn.x) > abs(gn.z) ? vWq.z : vWq.x;
          vec2 q = mix(vWq.xz, vec2(u, vWq.y), step(0.5, side));
          float grain = texture2D(uNz, q * 0.61).g * 0.6 + texture2D(uNz, q * 1.9).g * 0.4, blot = texture2D(uNz, q * 0.047 + 0.3).r;
          float run = texture2D(uNz, vec2(u * 0.045, vWq.y * 0.009)).g * 0.65 + texture2D(uNz, vec2(u * 0.17, vWq.y * 0.013)).g * 0.35;
          float k = ${amount.toFixed(2)};
          diffuseColor.rgb *= 1.0 + k * ((grain - 0.5) * 0.34 * (1.0 - smoothstep(30.0, 120.0, away)) + (blot - 0.5) * 0.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.52, 0.47), k * side * smoothstep(0.5, 0.78, run) * 0.6);
          ${form ? `float fj = vWq.y / 1.8; diffuseColor.rgb *= 1.0 - 0.09 * side * (1.0 - smoothstep(0.004, 0.004 + fwidth(fj) * 1.5, abs(fract(fj) - 0.5))) * (1.0 - smoothstep(0.02, 0.1, fwidth(fj)));` : ''}
          ${ribs ? `float rb = u / ${ribs.toFixed(2)}, fw = fwidth(rb); diffuseColor.rgb *= 1.0 - 0.42 * smoothstep(0.62, 1.0, abs(fract(rb) * 2.0 - 1.0)) * (1.0 - smoothstep(0.25, 0.7, fw)) * step(0.05, abs(gn.y)) * step(abs(gn.y), 0.995);` : ''}
        }`)
      // 아랫면에 비치는 땅빛이 지나치게 붉지 않게 한다
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float dn = clamp(-(normal * mat3(viewMatrix)).y, 0.0, 1.0); vec3 id = reflectedLight.indirectDiffuse; reflectedLight.indirectDiffuse = mix(id, vec3(dot(id, vec3(0.333))) * vec3(0.92, 0.86, 0.76), dn * 0.85); }`);
  };
  return m;
}
