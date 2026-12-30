import type * as THREE from 'three';

/** 조각 하나를 만들며 생긴 그림을 모아 두었다가, 지나간 뒤 한꺼번에 그래픽 메모리에서 지운다. */
type Junk = { dispose(): void };
let open: Set<Junk> | null = null;
export const collect = (bag: Set<Junk> | null) => { open = bag; };
export function own<T extends Junk>(t: T): T { open?.add(t); return t; }

/** slow 면 달리는 동안 화면이 멈추지 않게 한 화면에 2ms 씩 나누어 지운다 */
export function disposeTree(root: THREE.Object3D, keep: Set<unknown>, bag: Set<Junk>, slow = false) {
  if (slow) {
    const all: THREE.Object3D[] = [], junk = [...bag]; root.traverse((o) => { all.push(o); }); bag.clear(); let i = 0, j = 0;
    const next = () => requestAnimationFrame(() => setTimeout(() => { const t0 = performance.now(); while (performance.now() - t0 < 2) { if (i < all.length) drop(all[i++], keep); else if (j < junk.length) { const t = junk[j++]; if (!keep.has(t)) t.dispose(); } else return; } next(); }, 0)); next(); return;
  }
  root.traverse((o) => drop(o, keep));
  for (const t of bag) if (!keep.has(t)) t.dispose();
  bag.clear();
}
function drop(o: THREE.Object3D, keep: Set<unknown>) {
  const m = o as THREE.Mesh & { isInstancedMesh?: boolean };
  if (m.geometry && !keep.has(m.geometry)) m.geometry.dispose();
  for (const k of m.material ? [m.material].flat() : []) if (!keep.has(k)) k.dispose();
  if (m.isInstancedMesh) (o as THREE.InstancedMesh).dispose();
}
