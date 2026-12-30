import * as THREE from 'three';

const CELL = 120;
/** 난간살처럼 수천 개를 한 번에 그리는 각재를 120m 칸으로 나눈다. 화면 밖과 그림자 밖의 칸은 그리지 않아도 되고, 보이는 모습은 같다 */
export function splitBeams(root: THREE.Object3D) {
  const all: THREE.InstancedMesh[] = [];
  root.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && m.geometry.type === 'BoxGeometry' && m.count > 500 && m.frustumCulled && !m.children.length && !m.morphTexture && m.count === m.instanceMatrix.count && m.instanceMatrix.usage === THREE.StaticDrawUsage) all.push(m); });
  for (const m of all) {
    const cells = new Map<string, number[]>(), a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) { const k = `${Math.floor(a[i * 16 + 12] / CELL)}|${Math.floor(a[i * 16 + 14] / CELL)}`, c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
    if (cells.size < 2) continue;
    const mats = a.slice() as Float32Array, tone = m.instanceColor?.array.slice() as Float32Array | undefined, parent = m.parent!;
    for (const list of cells.values()) {
      const c = new THREE.InstancedMesh(m.geometry, m.material, list.length), color = tone && new Float32Array(list.length * 3);
      list.forEach((i, n) => { (c.instanceMatrix.array as Float32Array).set(mats.subarray(i * 16, i * 16 + 16), n * 16); color?.set(tone!.subarray(i * 3, i * 3 + 3), n * 3); });
      if (color) c.instanceColor = new THREE.InstancedBufferAttribute(color, 3);
      c.name = m.name; c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); c.matrixAutoUpdate = m.matrixAutoUpdate; c.updateMatrix();
      c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.layers.mask = m.layers.mask; c.renderOrder = m.renderOrder; c.visible = m.visible; Object.assign(c.userData, m.userData);
      parent.add(c);
    }
    parent.remove(m); m.dispose();
  }
  root.traverse((o) => skipFar(o as THREE.InstancedMesh));
}
/** 굵기 20cm 까지의 난간살과 기둥은 1km 밖에서 한 점보다 훨씬 가늘어 보이지 않는다. 그런 칸은 멀리 있는 동안 그리지 않는다 */
const THIN = 0.2, FAR = 1000;
function skipFar(m: THREE.InstancedMesh) {
  // 만들 때 거리를 적어 둔 묶음(한강 다리의 강재)은 칸으로 나눈 뒤에도 그 거리를 지킨다
  if (m.isInstancedMesh && m.userData.reach) { if (m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender) reachOnly(m, m.userData.reach, m.userData.mirror); return; }
  if (!m.isInstancedMesh || m.geometry.type !== 'BoxGeometry' || !m.frustumCulled || m.instanceMatrix.usage !== THREE.StaticDrawUsage || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
  const a = m.instanceMatrix.array, all = m.count, size = (i: number) => Math.hypot(a[i], a[i + 1], a[i + 2]);
  for (let i = 0; i < all; i++) if ([size(i * 16), size(i * 16 + 4), size(i * 16 + 8)].sort((x, y) => x - y)[1] > THIN) return;
  m.computeBoundingSphere(); const ball = new THREE.Sphere(), eye = new THREE.Vector3();
  m.onBeforeRender = (_r, _s, camera) => { ball.copy(m.boundingSphere!).applyMatrix4(m.matrixWorld); m.count = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(ball.center) - ball.radius > FAR ? 0 : all; };
}
/** far 보다 멀면 그리지 않는다. 물 비침(층 1만 보는 카메라)에서는 mirror 보다 멀면 그리지 않는다 */
export function reachOnly(m: THREE.Mesh, far: number, mirror = far) {
  const im = m as THREE.InstancedMesh, ball = new THREE.Sphere(), eye = new THREE.Vector3(), n = im.isInstancedMesh ? im.count : 0, { start, count } = m.geometry.drawRange;
  if (im.isInstancedMesh) im.computeBoundingSphere(); else if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  m.onBeforeRender = (_r, _s, cam) => {
    ball.copy(im.isInstancedMesh ? im.boundingSphere! : m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
    const off = eye.setFromMatrixPosition(cam.matrixWorld).distanceTo(ball.center) - ball.radius > (cam.layers.mask === 2 ? mirror : far);
    if (im.isInstancedMesh) im.count = off ? 0 : n; else m.geometry.setDrawRange(start, off ? 0 : count);
  };
  m.onAfterRender = () => { if (im.isInstancedMesh) im.count = n; else m.geometry.setDrawRange(start, count); };
}
