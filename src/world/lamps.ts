import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** 블렌더로 만든 가로등과 나무 받침대(scripts/assets/ara_lamps.py). 등은 모두 +x 를 본다. 색은 정점에 들어 있어 길가 시설과 한 덩어리로 합친다 */
export type LampPart = 'brown' | 'road' | 'solar' | 'stakes_wide' | 'stakes_mid' | 'stakes_tall';
const parts = new Map<string, THREE.BufferGeometry>();

export async function loadLamps(base: string) {
  if (parts.size) return;
  const { scene } = await new GLTFLoader().loadAsync(`${base}models/ara-lamps.glb`);
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const src = (o.geometry as THREE.BufferGeometry).toNonIndexed(), g = new THREE.BufferGeometry(), c = src.getAttribute('color'), n = src.getAttribute('position').count, rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
    // 받침대: 참고 자료(24번)처럼 옅은 회갈색으로 바래고 조금 가늘게(반지름 약 9mm 줄임)
    if (o.name.startsWith('stakes')) { const p = (src.getAttribute('position') as THREE.BufferAttribute).clone(), q = src.getAttribute('normal'), t = new THREE.Color('#8d806b'); let m = 0; for (let i = 0; i < n * 3; i++) m += rgb[i] / (n * 3); for (let i = 0; i < n; i++) { const k = 0.55 + 0.45 * ((rgb[i * 3] + rgb[i * 3 + 1] + rgb[i * 3 + 2]) / 3 / (m || 1)); rgb.set([t.r * k, t.g * k, t.b * k], i * 3); p.setXYZ(i, p.getX(i) - q.getX(i) * 0.009, p.getY(i) - q.getY(i) * 0.009, p.getZ(i) - q.getZ(i) * 0.009); } src.setAttribute('position', p); }
    // 길가 시설의 다른 도형과 합칠 수 있게 속성을 셋으로 맞춘다
    g.setAttribute('position', src.getAttribute('position')).setAttribute('normal', src.getAttribute('normal')).setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    parts.set(o.name, g);
  });
}

/** 모형 한 벌. e 가 -1 이면 등이 왼쪽을 본다 */
export function lamp(name: LampPart, e = 1, scale = 1, turn = 0) {
  const g = parts.get(name)!.clone();
  return g.applyMatrix4(new THREE.Matrix4().makeRotationY((e < 0 ? Math.PI : 0) + turn).scale(new THREE.Vector3(scale, scale, scale)));
}
