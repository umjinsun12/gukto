import * as THREE from 'three';
import { HOUSES } from '../core/house-sites';
import type { PropTools } from './canal';
import { canvasTexture } from './textures';
import { weathered } from './weather';

/** 아라 2.0km 물류창고 둘과 19.0km 물류센터의 최근 벽. 블렌더 모형(ara-buildings.glb)은 옛 참고 자료로 만든 것이라, 그 앞에 새 판을 덧대어 지금 모습으로 바꾼다.
 *  색과 칸의 차례, 높이의 비는 참고 자료(2.0km 2026-08, 19.0km 2025-12)에서 읽었고, 트럭과 나무에 가린 아래층과 옆으로 되풀이되는 칸의 자리는 어림이다. 상호와 상표는 넣지 않는다.
 *  좌표는 모형과 같다: x 오른쪽, d 앞, h 는 모형의 s 에서 잰 높이 */
type Put = (c: string, x0: number, x1: number, d0: number, d1: number, h0: number, h1: number) => void;
const WALLS: Record<string, (put: Put) => void> = {
  // 회색 가로 판 위에 창 셋이 난 청록 칸, 낮은 주황 칸, 높은 주황 칸이 되풀이된다
  stripes: (put) => {
    const face = (x: number, a: number, b: number) => {
      put('#a9b0b5', x, x + 0.13, a, b, 7.6, 22.05); put('#8f979c', x, x + 0.2, a, b, 21.8, 22.2);
      for (let d = 99.6; d > a; d -= 11.1) {
        const cell = (c: string, u: number, w: number, h0: number, h1: number, o: number) => { const e1 = Math.min(b, d - u), e0 = Math.max(a, d - u - w); if (e1 - e0 > 0.4) put(c, x, x + o, e0, e1, h0, h1); };
        cell('#1f7688', 0, 3.4, 7.62, 18.8, 0.2); for (const h of [8.7, 12.1, 16.7]) { cell('#d9dedd', 0.75, 1.9, h - 0.62, h + 0.62, 0.25); for (const u of [0.87, 1.76]) cell('#2b3438', u, 0.77, h - 0.5, h + 0.5, 0.28); }
        cell('#ad4a2c', 3.4, 4, 9.8, 17.3, 0.17); cell('#ad4a2c', 7.4, 3.7, 7.62, 13.5, 0.17); cell('#c3c8ca', 7.3, 0.2, 7.62, 18.2, 0.36);
      }
    };
    face(14, 47.5, 100); face(8, 0, 47.5); put('#a9b0b5', 8, 14.13, 47.32, 47.5, 7.6, 22.05);
  },
  // 베이지 가로 판, 붉은 갈색 처마, 파란 띠와 그 밑의 흰 테두리 창
  blue8: (put) => {
    const X = 1.05, a = -0.4, b = 29.8, W = -40.3; put('#c7a785', W, X, a, b, -3, 12.9); put('#2f70a6', W + 0.3, X - 0.3, a + 0.3, b - 0.3, 12.9, 13.0);
    put('#8b4430', W - 0.12, X + 0.14, a - 0.14, b + 0.14, 12.75, 13.15); put('#2c6f9e', W - 0.06, X + 0.07, a - 0.07, b + 0.07, 9, 10.4); put('#8d8c86', W - 0.05, X + 0.06, a - 0.06, b + 0.06, -3, 0.5);
    for (let d = 2.4; d < 28; d += 5) { put('#dfe2df', X, X + 0.1, d - 0.85, d + 0.85, 5.2, 7.9); put('#2c363b', X, X + 0.13, d - 0.72, d - 0.05, 5.33, 7.77); put('#2c363b', X, X + 0.13, d + 0.05, d + 0.72, 5.33, 7.77); }
  },
  // 2.5km 긴 창고 위쪽의 띠창. 나무에 가린 앞쪽 끝의 자리는 어림
  row: (put) => { put('#cfd3d3', 1.1, 1.2, 124, 137.6, 8.8, 11); for (let d = 124.15; d < 137; d += 1.92) put('#333f45', 1.1, 1.24, d, d + 1.75, 8.95, 10.85); },
  // 짙은 회색과 옅은 회색의 가로 띠, 가운데는 붉은 갈색 난간벽을 두른 트인 주차 층, 앞쪽은 흰 판 벽
  dark: (put) => {
    const D = '#45474b', L = '#a9acae', R = '#6f403c', o = 0.35;
    put(D, -o, 0.1, 0, 75.7, -3, 29.7); for (const [h0, h1] of [[6.7, 10.3], [14.3, 17.4], [21.7, 24.4]]) put(L, -o - 0.06, 0, 0, 75.7, h0, h1); put('#7c7876', -o + 0.1, 0.1, 0, 62, 29.7, 33.75); put(D, -o + 0.1, 0.1, 62, 106, 29.7, 33.75);
    for (let d = 6; d < 75; d += 9) for (const h of [12.3, 19.6, 27]) put('#232528', -o - 0.04, 0, d, d + 0.4, h, h + 0.5);
    put('#1d1f21', -o, 0.1, 75.7, 90.4, -3, 26.5); put(D, -o - 0.1, 0.1, 75.7, 90.4, 26.5, 29.7);
    for (const [h0, h1] of [[5.5, 8.8], [12.4, 16], [19.5, 23]]) { put(R, -1.95, 0, 75.7, 90.4, h0, h1); put('#5f5e5b', -1.8, 0, 75.7, 90.4, h0 - 0.35, h0); put('#825552', -1.99, -1.9, 75.7, 90.4, (h0 + h1) / 2 - 0.05, (h0 + h1) / 2 + 0.05); }
    for (const d of [79.4, 83.1, 86.8]) put('#3a3b3c', -1.5, 0, d - 0.3, d + 0.3, -3, 26.5);
    put('#c9cccb', -o - 0.2, 0.1, 90.4, 106, 10, 33.8); put('#5d3a34', -1.85, 0, 90.4, 106, 8, 10); put('#3a3b3e', -o, 0.1, 90.4, 106, -3, 8);
  },
};

/** 가로 이음매가 1m 마다 난 판 */
const boards = () => { const t = canvasTexture(64, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 64, 4); g.fillStyle = '#ececec'; g.fillRect(0, 62, 64, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

export function cladding({ group, floor }: PropTools, s: number, key: string) {
  const site = HOUSES.ara.find((q) => q.model === key)!, [ox, oz, a] = site.at!, r = (a * Math.PI) / 180, sin = Math.sin(r), cos = Math.cos(r), y0 = floor(s, 0) + 0.015, pos: number[] = [], uv: number[] = [], col: number[] = [], c = new THREE.Color();
  WALLS[key]((tone, x0, x1, d0, d1, h0, h1) => {
    c.set(tone); const P = (x: number, d: number, h: number) => [x, d, h], face = (u: 0 | 1, ...q: number[][]) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, d, h] = q[i]; pos.push(ox + x * cos + d * sin, y0 + h, oz + x * sin - d * cos); uv.push(q[i][u] / 4, h); col.push(c.r, c.g, c.b); } };
    face(1, P(x1, d0, h0), P(x1, d1, h0), P(x1, d1, h1), P(x1, d0, h1)); face(1, P(x0, d1, h0), P(x0, d0, h0), P(x0, d0, h1), P(x0, d1, h1));
    face(0, P(x1, d1, h0), P(x0, d1, h0), P(x0, d1, h1), P(x1, d1, h1)); face(0, P(x0, d0, h0), P(x1, d0, h0), P(x1, d0, h1), P(x0, d0, h1));
    face(0, P(x0, d0, h1), P(x1, d0, h1), P(x1, d1, h1), P(x0, d1, h1)); face(0, P(x0, d1, h0), P(x1, d1, h0), P(x1, d0, h0), P(x0, d0, h0));
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ map: boards(), vertexColors: true, roughness: 0.75, metalness: 0 }), 0.6)); m.castShadow = m.receiveShadow = true; group.add(m);
}
