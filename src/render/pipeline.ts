import * as THREE from 'three';
import type { Tier } from './tier';

/** 장면을 넓은 밝기 범위로 그린 뒤 번짐·색조·노출을 한 번에 입힌다. */
export class Pipeline {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly size = new THREE.Vector2();
  constructor(private readonly renderer: THREE.WebGLRenderer, tier: Tier) {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.samples, generateMipmaps: tier.bloom, minFilter: tier.bloom ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(g, new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, defines: tier.bloom ? { BLOOM: 1 } : {},
      uniforms: { tScene: { value: this.target.texture }, uPx: { value: new THREE.Vector2() }, uExposure: { value: 1.62 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene; uniform vec2 uPx; uniform float uExposure; varying vec2 vU;
        // ACES 근사(Stephen Hill)
        vec3 aces(vec3 c){ const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
          c = A * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(B * c, 0.0, 1.0); }
        void main(){
          vec3 c = texture2D(tScene, vU).rgb;
          // 사진처럼 아주 약하게 또렷하게
          vec3 b = (texture2D(tScene, vU + vec2(uPx.x, 0.0)).rgb + texture2D(tScene, vU - vec2(uPx.x, 0.0)).rgb + texture2D(tScene, vU + vec2(0.0, uPx.y)).rgb + texture2D(tScene, vU - vec2(0.0, uPx.y)).rgb) * 0.25;
          vec3 s = c + clamp((c - b) * 0.28, -0.06, 0.06); c = max(s, 0.0);
          #ifdef BLOOM
            vec3 g = min(textureLod(tScene, vU, 3.5).rgb, 4.0) * 0.4 + min(textureLod(tScene, vU, 5.0).rgb, 4.0) * 0.35 + min(textureLod(tScene, vU, 6.5).rgb, 4.0) * 0.25;
            c = mix(c, g, 0.045);
          #endif
          c = aces(c * uExposure);
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 0.9);
          vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * 0.28;
          c = mix(c * 12.92, 1.055 * pow(c, vec3(0.41667)) - 0.055, step(0.0031308, c));
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.quad.frustumCulled = false;
  }
  resize() { const s = this.renderer.getDrawingBufferSize(this.size); this.target.setSize(s.x, s.y); this.quad.material.uniforms.uPx.value.set(1 / s.x, 1 / s.y); }
  render(scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer.setRenderTarget(this.target); this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null); this.renderer.render(this.quad, this.cam);
  }
}
