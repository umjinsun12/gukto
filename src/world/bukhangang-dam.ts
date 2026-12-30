import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { clamp } from '../core/math';
import type { SectionData } from '../sections/types';

/** 의암댐(59.17km)이 가르는 두 물. 조각 하나의 물 높이는 하나뿐이라, 댐이 함께 보이는 조각에서는 다른 쪽 물을 따로 놓는다.
 *  위쪽 71.3m 는 59.2km 뒤 조각의 물 높이이고, 아래쪽은 그 앞 조각의 53m 다 */
const UP = 71.3, DOWN = 53;
/** 댐 몸체의 가운데 선(2026년 12월에 본 참고 자료). 북쪽이 호수다 */
const line = (x: number) => -33078 - 0.05 * (x - 32158);
/** 댐과 두 물이 함께 들어오는 범위(이 밖의 다른 골짜기는 건드리지 않는다) */
const WEST = 31000, EAST = 34100, SOUTH = -30300;

/** 이 자리의 물 높이. 댐 둘레가 아니면 조각의 것 */
export const damLevel = (x: number, z: number, own: number) => (own > 51.5 && own < 72 && x > WEST && x < EAST && z < SOUTH && z > -37000 ? (z < line(x) ? UP : DOWN) : own);

const done = new WeakSet<object>();
/** 댐 아래 물 높이를 쓰는 조각: 땅으로 남은 호수를 물 바닥으로 낮추고 물가 거리를 적는다 */
export function fillLake(data: SectionData) {
  const v = data.vector, { x0, z0, cell, w, h } = v.grid; if (v.waterLevel < 51.5 || v.waterLevel > 60 || done.has(v)) return; done.add(v);
  const far = new Int16Array(w * h).fill(999), list: number[] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = x0 + i * cell, z = z0 + j * cell; if (x < WEST || x > EAST || z > line(x) || data.cover[k] !== 6) { far[k] = 0; continue; } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (far[k] && ((i > 0 && !far[k - 1]) || (i < w - 1 && !far[k + 1]) || (j > 0 && !far[k - w]) || (j < h - 1 && !far[k + w]))) list.push(k); }
  for (const k of list) far[k] = 1;
  for (let n = 0; n < list.length; n++) { const k = list[n], i = k % w; for (const m of [i > 0 ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w]) if (m >= 0 && m < w * h && far[m] === 999) { far[m] = far[k] + 1; list.push(m); } }
  for (const k of list) { const d = (far[k] - 0.5) * cell; data.shore[k] = clamp(Math.round(128 - d), 0, 127); data.height[k] = Math.min(data.height[k], Math.round((UP - Math.min(6, 0.4 + d * 0.16)) * 10));
    // 물에 닿은 땅 칸도 물가 거리를 맞춘다
    if (far[k] === 1) for (const m of [k - 1, k + 1, k - w, k + w]) if (m >= 0 && m < w * h && !far[m]) data.shore[m] = Math.min(data.shore[m], 136); }
}

/** 호수 높이를 쓰는 조각: 댐 아래 칸에서는 호수 높이의 큰 수면을 그리지 않게 한다. 물가 자료를 다 적은 뒤에 부른다 */
export function clearBelow(data: SectionData) {
  const { x0, z0, cell, w, h } = data.vector.grid, own = data.vector.waterLevel; if (own < 60) return;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (damLevel(x0 + i * cell, z0 + j * cell - cell, own) < own) data.shore[j * w + i] = 255;
}

/** 다른 쪽 물판. y 는 큰 물판에서 잰 높이 */
export function damWater(field: TerrainField, mat: THREE.ShaderMaterial): THREE.Mesh | null {
  const { grid } = field.data.vector, own = field.water, x0 = grid.x0, z0 = grid.z0, x1 = x0 + (grid.w - 1) * grid.cell, z1 = z0 + (grid.h - 1) * grid.cell;
  if (field.data.def.id !== 'bukhangang' || own < 51.5 || x1 < 32158 || z0 > -33300 || z1 < -33078) return null;
  const up = own < 60, a = Math.max(WEST, x0), b = Math.min(EAST, x1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, end = up ? z0 : Math.min(z1, SOUTH), g = new THREE.BufferGeometry();
  const p = [[a, line(a)], [b, line(b)], [b, end], [a, end]].flatMap(([x, z]) => [x - cx, (up ? UP : DOWN) - own, z - cz]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex(up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  // 댐 아래 물: 이 조각의 물가 자료에는 땅으로 적혀 있어(GORGE) 물가 거리를 따로 준다
  const m = up ? mat : new THREE.ShaderMaterial({ transparent: true, fog: false, defines: { BELOW: 1 }, uniforms: mat.uniforms, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader });
  const o = new THREE.Mesh(g, m); o.renderOrder = 8; return o;
}
