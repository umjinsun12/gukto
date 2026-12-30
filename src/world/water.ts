import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { own } from '../core/disposer';
import { rng, smoothstep } from '../core/math';
import { AIR_GLSL, SKY_GLSL, SUN_DIR, type Sky } from '../render/atmosphere';
import type { Tier } from '../render/tier';
import { damWater } from './bukhangang-dam';
import { poolSurface } from './namhangang-pool';
import { gridUv, shoreTexture } from './terrain';

/** 이어 붙는 잔물결 기울기 그림. 방향이 조금씩 다른 물결 여러 개를 더한다. */
let ripple: THREE.Texture | null = null;
function rippleTexture(size = 256) {
  if (ripple) return ripple;
  const r = rng(31), waves = Array.from({ length: 46 }, () => { const m = 2 + Math.pow(r(), 1.5) * 26, a = 0.5 + (r() + r() + r() - 1.5) * 1.5; return { x: Math.round(Math.cos(a) * m), y: Math.round(Math.sin(a) * m), p: r() * 6.283, a: 1 / Math.pow(m, 0.85) }; }), d = new Float32Array(size * size * 2); let top = 0;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { let u = 0, v = 0; for (const w of waves) { const c = Math.cos(((w.x * i + w.y * j) / size) * 6.28318 + w.p) * w.a; u += c * w.x * 0.1; v += c * w.y * 0.1; } d.set([u, v], (j * size + i) * 2); top = Math.max(top, Math.abs(u), Math.abs(v)); }
  const b = new Uint8Array(size * size * 4); for (let i = 0; i < size * size; i++) { b[i * 4] = 127.5 + (d[i * 2] / top) * 127; b[i * 4 + 1] = 127.5 + (d[i * 2 + 1] / top) * 127; b[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(b, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return (ripple = t);
}

/** 물빛: 깊은 곳과 얕은 곳의 물 색, 비친 모습에 곱하는 색, 비치는 세기. blue 는 원래 모습이다.
 *  마지막 값은 잔물결의 세기. murky 는 아라 33~36번 자료의 회갈색 잔물결이다
 *  green 은 북한강 204·205번(탁한 짙은 녹색), dark 는 188~194번(산그늘의 검은 회녹색) 참고 자료에서 읽은 색에 맞춘 어림 */
export const LOOKS = {
  blue: [[0.0255, 0.054, 0.051], [0.078, 0.093, 0.054], [1, 1, 1], 1, 0],
  green: [[0.058, 0.090, 0.046], [0.080, 0.104, 0.052], [0.78, 0.86, 0.66], 0.52, 0],
  /** 한강 177번: 얕고 탁한 회녹색 물 */
  murk: [[0.082, 0.092, 0.062], [0.112, 0.112, 0.072], [0.92, 0.97, 0.85], 0.7, 0],
  // 맑은 가을 낮의 파란 물(새재 달천·영강 참고 자료)
  azure: [[0.010, 0.050, 0.098], [0.036, 0.086, 0.104], [0.74, 0.98, 1.2], 0.9],
  dark: [[0.024, 0.032, 0.027], [0.056, 0.062, 0.042], [0.84, 0.9, 0.82], 0.7, 0],
  murky: [[0.150, 0.138, 0.086], [0.156, 0.142, 0.088], [0.72, 0.70, 0.58], 0.55, 1],
} as const;

/** 강물. 산과 숲을 거울 카메라로 한 번 더 그려 비춘다(1번 층의 물체만). */
export function buildWater(field: TerrainField, noise: THREE.Texture, sky: Sky, tier: Tier) {
  const { grid } = field.data.vector, Y = field.water;
  const rt = own(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  const pv = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    transparent: true, fog: false, defines: field.data.vector.gorge ? { GORGE: 1 } : {},
    uniforms: { ...sky.uniforms, uNoise: { value: noise }, uRip: { value: rippleTexture() }, uShore: { value: shoreTexture(field) }, uGridUv: { value: gridUv(field) }, uTime: { value: 0 }, uRefl: { value: rt.texture }, uPv: { value: pv }, uLevel: { value: Y }, uSun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vWp; void main(){ vWp = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.0); }',
    fragmentShader: /* glsl */ `
      ${SKY_GLSL} ${AIR_GLSL} uniform vec3 uDeep, uShallow, uTint; uniform float uMirror, uChop;
      varying vec3 vWp; uniform sampler2D uNoise, uRip, uShore, uRefl; uniform vec4 uGridUv; uniform float uTime; uniform mat4 uPv; uniform float uLevel; uniform vec3 uSun;
      vec2 rip(vec2 p){ return texture2D(uRip, p).xy * 2.0 - 1.0; }
      void main(){
        // 댐 아래처럼 이 수면보다 낮은 땅이 있는 조각: 물에서 먼 곳은 수면을 그리지 않는다
        #ifdef GORGE
        if (texture2D(uShore, vWp.xz * uGridUv.xy + uGridUv.zw).r > 0.92) discard;
        #endif
        vec3 V = cameraPosition - vWp; float dist = length(V); V /= dist; float t = uTime;
        vec2 s = rip(vWp.xz * 0.115 + t * vec2(0.021, 0.013)) * 0.5 + rip(vWp.zx * 0.043 + t * vec2(-0.011, 0.012)) * 0.6 + rip(vWp.xz * 0.013 + t * vec2(0.0042, 0.0031)) * 0.7;
        vec2 cp = uChop > 0.0 ? (rip(vWp.xz * vec2(0.21, 0.34) + t * vec2(0.03, 0.045)) + rip(vWp.zx * vec2(0.5, 0.31) - t * 0.04) * 0.7) * uChop * smoothstep(260.0, 30.0, dist) : vec2(0.0);
        // 바람결: 잔잔한 띠와 물결치는 띠
        float gust = smoothstep(0.36, 0.64, texture2D(uNoise, vWp.xz * vec2(0.0011, 0.0019) + t * 0.0006).r);
        float amp = mix(0.018, 0.075, gust); vec3 N = normalize(vec3(-s.x * amp - cp.x * 0.05, 1.0, -s.y * amp - cp.y * 0.09));
        float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0); F = min(F, 0.86);
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        vec4 q = uPv * vec4(vWp.x, 2.0 * uLevel - vWp.y, vWp.z, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5;
        float rough = mix(0.6, 2.6, gust); uv += N.xz * vec2(0.55, 1.0) * mix(0.5, 1.0, smoothstep(4.0, 60.0, dist));
        vec3 r = textureLod(uRefl, clamp(uv, 0.002, 0.998), rough).rgb;
        // 물결이 하늘 쪽으로 기운 만큼 높은 하늘이 섞인다
        r = mix(r, skyRadiance(normalize(R + vec3(0.0, 0.12, 0.0))), 0.12 + 0.2 * gust);
        float sh = -(texture2D(uShore, vWp.xz * uGridUv.xy + uGridUv.zw).r * 255.0 - 128.0);
        #ifdef BELOW
        sh = 25.0;
        #endif
        vec3 body = mix(uShallow, uDeep, smoothstep(1.0, 40.0, sh));
        vec3 c = mix(body, r * uTint, F * uMirror) * (1.0 + 0.38 * cp.y);
        vec3 Ng = normalize(vec3(-s.x * amp * 1.9, 1.0, -s.y * amp * 1.9)); float g = pow(max(dot(reflect(-V, Ng), uSun), 0.0), 700.0); c += vec3(1.0, 0.92, 0.80) * min(g * 0.5, 0.16); // 햇빛 반짝임: 하얀 원으로 뜨지 않게 물빛보다 조금만 밝다
        float lap = smoothstep(1.6, 0.0, sh + s.x * 0.5 + sin(t * 0.7 + vWp.x * 0.07) * 0.25); c = mix(c, vec3(0.2, 0.19, 0.15), lap * 0.4);
        gl_FragColor = vec4(aerial(c, vWp - cameraPosition), smoothstep(-0.6, 5.0, sh) * 0.45 + 0.54);
      }`,
  });
  Object.assign(mat.uniforms, { uDeep: { value: new THREE.Vector3(...LOOKS.blue[0]) }, uShallow: { value: new THREE.Vector3(...LOOKS.blue[1]) }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uMirror: { value: 1 }, uChop: { value: 0 } });
  const w = (grid.w - 1) * grid.cell, h = (grid.h - 1) * grid.cell, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), mat);
  mesh.position.set(grid.x0 + w / 2, Y, grid.z0 + h / 2); mesh.renderOrder = 8;
  const pool = poolSurface(field); if (pool) { const p = new THREE.Mesh(pool, mat); p.renderOrder = 8; mesh.add(p); }
  const dam = damWater(field, mat); if (dam) mesh.add(dam); // 의암댐 건너편의 다른 물

  const cam = new THREE.PerspectiveCamera(); cam.layers.set(1);
  const size = new THREE.Vector2(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), bias = new THREE.Matrix4();
  // 구간마다 다른 물빛: 달리는 자리에 맞춰 앞뒤 120m 에 걸쳐 천천히 바꾼다
  const spans = field.data.def.water ?? [], from = field.data.part?.from ?? 0, u = mat.uniforms, now = { x: 1e9, z: 1e9 };
  const hue = (x: number, z: number) => {
    if (!spans.length || Math.hypot(x - now.x, z - now.z) < 4) return; const h = field.route.nearest(x, z, 200); if (!h) return; now.x = x; now.z = z; const s = h.s + from, v = [...LOOKS.blue[0], ...LOOKS.blue[1], ...LOOKS.blue[2], LOOKS.blue[3], LOOKS.blue[4]] as number[];
    for (const [a, b, name] of spans) { const k = smoothstep(a - 120, a, s) * (1 - smoothstep(b, b + 120, s)), q = LOOKS[name], t = [...q[0], ...q[1], ...q[2], q[3], q[4]]; for (let i = 0; i < 11; i++) v[i] += (t[i]! - v[i]) * k; }
    u.uDeep.value.set(v[0], v[1], v[2]); u.uShallow.value.set(v[3], v[4], v[5]); u.uTint.value.set(v[6], v[7], v[8]); u.uMirror.value = v[9]; u.uChop.value = v[10];
  };
  return {
    mesh, update: (t: number) => { mat.uniforms.uTime.value = t; },
    reflect(renderer: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.PerspectiveCamera) {
      hue(main.position.x, main.position.z);
      renderer.getDrawingBufferSize(size); const rw = Math.max(64, Math.round(size.x * tier.reflect)), rh = Math.max(64, Math.round(size.y * tier.reflect)); if (rt.width !== rw || rt.height !== rh) rt.setSize(rw, rh);
      main.updateMatrixWorld();
      const p = main.position; cam.position.set(p.x, 2 * Y - p.y, p.z);
      main.getWorldDirection(fwd); up.set(0, 1, 0).applyQuaternion(main.quaternion); fwd.y *= -1; up.y *= -1;
      cam.up.copy(up); cam.lookAt(cam.position.x + fwd.x, cam.position.y + fwd.y, cam.position.z + fwd.z);
      cam.near = main.near; cam.far = main.far; cam.projectionMatrix.copy(main.projectionMatrix); cam.updateMatrixWorld();
      pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      // 수면 아래는 잘라 낸다(비스듬한 가까운 면)
      plane.set(new THREE.Vector3(0, 1, 0), -Y - 0.02).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const m = cam.projectionMatrix, e = m.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(m).invert(); void bias;
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; mesh.visible = false;
      renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
      mesh.visible = true; renderer.shadowMap.autoUpdate = auto;
    },
  };
}
