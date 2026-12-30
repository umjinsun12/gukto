import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { TowerDef } from '../sections/types';
import { merge, tint } from './geo';
import { canvasTexture } from './textures';

/** 길에서 멀리 보이는 유리 고층 건물. 윤곽은 참고 자료의 지붕, 높이는 참고 자료에서 읽은 어림값이다(지점 4, 5) */
export function buildTowers(field: TerrainField, list: TowerDef[]) {
  const map = canvasTexture(512, 512, (g) => {
    // 가로 네 칸, 세로 네 층: 푸른 유리, 얇은 층 띠, 칸 사이의 흰 세로 띠
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = [0, 14, -10, 6][(i * 3 + j * 5) % 4]; g.fillStyle = `rgb(${128 + v},${158 + v},${180 + v})`; g.fillRect(i * 128, j * 128, 128, 128); g.fillStyle = 'rgba(66,92,112,.4)'; g.fillRect(i * 128 + 14, j * 128 + 24, 100, 66); g.fillStyle = 'rgba(214,222,226,.85)'; g.fillRect(i * 128, j * 128 + 108, 128, 20); }
    g.fillStyle = '#e3e7e8'; g.fillRect(0, 0, 26, 512); g.fillStyle = 'rgba(222,228,230,.7)'; g.fillRect(256, 0, 12, 512);
  }, true);
  const wall: THREE.BufferGeometry[] = [], cap: THREE.BufferGeometry[] = [], base = field.water - 1;
  for (const { p, h, tone = '#ffffff' } of list) {
    const top = field.water + h, n = p.length / 2, pts = Array.from({ length: n }, (_, i) => new THREE.Vector2(p[i * 2], p[i * 2 + 1])), pos: number[] = [], uv: number[] = [];
    if (THREE.ShapeUtils.area(pts) < 0) pts.reverse();
    let run = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = a.distanceTo(b), u0 = run / 14, u1 = (run += L) / 14; for (const [q, y, u] of [[a, base, u0], [b, top, u1], [b, base, u1], [a, base, u0], [a, top, u0], [b, top, u1]] as const) { pos.push(q.x, y, q.y); uv.push(u, (y - base) / 12.4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const k = new THREE.Color(tone); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [k.r, k.g, k.b]).flat(), 3)); wall.push(g);
    // 지붕: 흰 테두리 벽과 뒤로 물러난 기계실
    const roof = new THREE.ShapeGeometry(new THREE.Shape(pts.map((q) => new THREE.Vector2(q.x, -q.y)))).rotateX(-Math.PI / 2).translate(0, top, 0); cap.push(tint(roof.toNonIndexed(), '#c9cdcc'));
    const c = pts.reduce((s, q) => s.add(q), new THREE.Vector2()).divideScalar(n), core = new THREE.CylinderGeometry(1, 1, 7, 4).rotateY(Math.PI / 4).scale(11, 1, 9).rotateY(-0.35).translate(c.x, top + 3.5, c.y).toNonIndexed(); cap.push(tint(core, '#dfe2e1'));
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(merge(wall), new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.34, metalness: 0.15, side: THREE.DoubleSide })), new THREE.Mesh(merge(cap), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })));
  return group;
}
