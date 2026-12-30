import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import type { FenceDef } from '../sections/types';
import { rng } from '../core/math';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 길가의 뒤로 기운 낮은 콘크리트 옹벽(지점 32~35). 이음매의 기울기에서 잰 기울기는 높이의 0.3배다 */
const LEAN = 0.3, TOP = 0.15, SPAN = 12;
type Look = NonNullable<FenceDef['lean']>;
/** 매끄러운 잡음 한 장. 가로로 이어진다 */
function noise(seed: number, nx: number, ny: number) {
  const r = rng(seed), g = Array.from({ length: nx * (ny + 1) }, () => r()), e = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => { const x = u * nx, y = Math.min(ny - 0.001, v * ny), i = Math.floor(x), j = Math.floor(y), a = e(x - i), b = e(y - j), q = (p: number, k: number) => g[k * nx + (p % nx)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
}
/** 12m 길이의 벽면. raw 는 맨 콘크리트, paint 는 팥죽색으로 칠한 면, peel 은 칠이 벗겨져 콘크리트가 드러난 면(지점 34) */
const face = (look: Look) => canvasTexture(1536, 144, (g) => {
  const W = 1536, H = 144, img = g.createImageData(W, H), n1 = noise(5, 14, 3), n2 = noise(6, 60, 8), n3 = noise(7, 420, 40), n4 = noise(8, 240, 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, cap = v < 0.12, k = 0.86 + 0.16 * n2(u, v) + 0.12 * n3(u, v) - 0.1 * n4(u, 0) * (1 - v), off = look === 'raw' || cap || (look === 'peel' && n1(u, v) * 0.62 + n2(u, v) * 0.38 > 0.4 + v * 0.22);
    const c = cap && look === 'raw' ? [190, 184, 170] : cap ? [142, 133, 124] : off ? [168, 160, 146] : [139, 121, 117], q = (y * W + x) * 4, d = v > 0.92 ? 0.82 : 1; for (let i = 0; i < 3; i++) img.data[q + i] = c[i] * k * d; img.data[q + 3] = 255;
  }
  g.putImageData(img, 0, 0); const r = rng(9);
  // 신축 이음 둘, 물구멍과 그 밑의 얼룩, 가는 금
  for (const x of [4, W / 2 + 90]) { g.fillStyle = 'rgba(52,47,42,.85)'; g.fillRect(x, 14, 3, H); g.fillStyle = 'rgba(210,203,188,.4)'; g.fillRect(x + 3, 14, 2, H); }
  for (let i = 0; i < 6; i++) { const x = 130 + i * 256 + r() * 20, y = 84; g.fillStyle = 'rgba(70,64,56,.28)'; g.fillRect(x - 3, y, 6, H - y); g.fillStyle = '#2c2925'; g.beginPath(); g.ellipse(x, y, 4, 5, 0, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(70,63,56,.45)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { let x = r() * W, y = 18; g.beginPath(); g.moveTo(x, y); while (y < H * (0.5 + r() * 0.5)) { x += (r() - 0.5) * 16; y += 6 + r() * 12; g.lineTo(x, y); } g.stroke(); }
}, true);

export function buildLeanWalls(field: TerrainField, fences: FenceDef[]) {
  const group = new THREE.Group(), { route } = field, looks = new Map<Look, number[][]>();
  const next = (s: number) => s <= 0 || s >= route.length || fences.filter((q) => q.lean && s >= q.from - 0.1 && s <= q.to + 0.1).length > 1;
  for (const f of fences) {
    if (!f.lean) continue; const a = Math.max(0, f.from), b = Math.min(route.length, f.to), n = Math.max(1, Math.ceil((b - a) / 3)), lat = f.lat ?? 2.3, H = f.h ?? 0.8, [pos, uv] = looks.get(f.lean) ?? looks.set(f.lean, [[], []]).get(f.lean)!;
    // [옆으로, 높이, 그림의 세로]: 앞면, 윗면, 뒷면
    const P = [[0, -0.12, 0], [LEAN * H, H, 0.88], [LEAN * H + TOP, H, 1], [LEAN * H + TOP + 0.05, H - 0.5, 0.9]], at = (i: number) => { const s = a + ((b - a) * i) / n, end = Math.min(1, Math.min(next(a) ? 9 : s - a, next(b) ? 9 : b - s) / 2 + 0.12); return { s, q: P.map(([l, y]) => { const w = route.offset(s, lat + f.side * l * 1); return [w.x, w.y + (y > 0 ? y * end : y), w.z]; }) }; };
    for (let i = 0; i < n; i++) { const p = at(i), e = at(i + 1); for (let k = 0; k < 3; k++) for (const [w, j] of (f.side > 0 ? [[p, k], [p, k + 1], [e, k], [e, k], [p, k + 1], [e, k + 1]] : [[p, k], [e, k], [p, k + 1], [e, k], [e, k + 1], [p, k + 1]]) as [typeof p, number][]) { pos.push(...w.q[j]); uv.push(w.s / SPAN, P[j][2]); } }
  }
  for (const [look, [pos, uv]] of looks) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const map = face(look); map.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, map, side: THREE.DoubleSide }), 0.6)); m.receiveShadow = m.castShadow = true; group.add(m);
  }
  return group;
}
