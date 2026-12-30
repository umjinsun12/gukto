import type { AreaData, SectionData } from '../sections/types';
import { rng } from '../core/math';
import type { Route } from '../core/route';
import { roadWidth, wayWidth } from '../core/road-width';

export interface Rect { x: number; z: number; w: number; h: number }

/** 지표 분류별 색(위성 영상이 없을 때와 작은 지도에 쓴다) */
const COVER_RGB: [number, number, number][] = [
  [158, 160, 98], [78, 101, 55], [196, 170, 84], [174, 166, 146], [122, 138, 82], [130, 154, 80], [112, 108, 78], [62, 84, 48],
];
const AREA_FILL: Record<AreaData['k'], string> = {
  wood: '#4e6537', farm: '#c4aa54', urban: '#aea692', park: '#829a50', pitch: '#a8885c', wet: '#7a8a52',
};
export { roadWidth };
const SOFT = new Set(['track', 'footway', 'path', 'steps', 'pedestrian']);

const trace = (g: CanvasRenderingContext2D, p: number[]) => {
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
};

/** 한 구역의 땅을 위에서 본 그림으로 그린다. 지형 텍스처와 미니맵이 함께 쓴다. */
export function paintGround(data: SectionData, route: Route, rect: Rect, px: number, detail: boolean, waterRgb = COVER_RGB[6]) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round((px * rect.h) / rect.w);
  const g = c.getContext('2d')!;
  const { grid, areas, roads, buildings, streams } = data.vector;

  const base = document.createElement('canvas');
  base.width = grid.w; base.height = grid.h;
  const bg = base.getContext('2d')!, img = bg.createImageData(grid.w, grid.h);
  for (let i = 0; i < grid.w * grid.h; i++) {
    const [r, gg, b] = data.cover[i] === 6 ? waterRgb : COVER_RGB[data.cover[i]] ?? COVER_RGB[0];
    img.data.set([r, gg, b, 255], i * 4);
  }
  bg.putImageData(img, 0, 0);
  g.scale(px / rect.w, px / rect.w);
  g.translate(-rect.x, -rect.z);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, grid.x0 - grid.cell / 2, grid.z0 - grid.cell / 2, grid.w * grid.cell, grid.h * grid.cell);

  const photo = data.ground?.image;
  if (photo) {
    // 위성 영상. 수면은 물 셰이더가 따로 그리므로 지도용 그림에서만 물색을 남긴다
    const W = (grid.w - 1) * grid.cell, H = (grid.h - 1) * grid.cell;
    if (waterRgb === COVER_RGB[6]) g.drawImage(photo, grid.x0, grid.z0, W, H);
    else { g.globalAlpha = 0.86; g.drawImage(photo, grid.x0, grid.z0, W, H); g.globalAlpha = 1; }
  }
  if (detail && !photo) {
    // OSM에 용도가 없는 평평한 빈 땅에는 논밭 무늬를 넣는다(장식)
    const r = rng(77), a = 0.42, cs = Math.cos(a), sn = Math.sin(a), PW = 26, PH = 62;
    const coverAt = (x: number, z: number) => data.cover[Math.round((z - grid.z0) / grid.cell) * grid.w + Math.round((x - grid.x0) / grid.cell)];
    const hAt = (x: number, z: number) => data.height[Math.round((z - grid.z0) / grid.cell) * grid.w + Math.round((x - grid.x0) / grid.cell)];
    const cols = ['#c8ab4e', '#d0b458', '#b9a94f', '#a3a551', '#8c9c4c', '#bfa049'], cx = rect.x + rect.w / 2, cz = rect.z + rect.h / 2, N = Math.ceil(Math.hypot(rect.w, rect.h) / 2 / PW);
    for (let i = -N; i < N; i++) for (let j = -N / 2; j < N / 2; j++) {
      const u = i * PW, v = j * PH + (i % 2) * 14, x = cx + u * cs - v * sn, z = cz + u * sn + v * cs, col = cols[Math.floor(r() * cols.length)], keep = r();
      if (x < rect.x + 60 || z < rect.z + 60 || x > rect.x + rect.w - 60 || z > rect.z + rect.h - 60 || keep < 0.12) continue;
      const ex = -sn * PH * 0.5, ez = cs * PH * 0.5;
      if ([[0, 0], [ex, ez], [-ex, -ez]].some(([p, q]) => coverAt(x + p, z + q) !== 0) || Math.abs(hAt(x + ex, z + ez) - hAt(x - ex, z - ez)) > 40) continue;
      g.save(); g.translate(x, z); g.rotate(a);
      g.fillStyle = '#7f8c48'; g.fillRect(-PW / 2, -PH / 2, PW, PH);
      g.fillStyle = col; g.fillRect(-PW / 2 + 0.9, -PH / 2 + 0.9, PW - 1.8, PH - 1.8);
      g.globalAlpha = 0.16; g.fillStyle = '#5d5a20';
      for (let k = -PW / 2 + 2; k < PW / 2 - 1; k += 2.4) g.fillRect(k, -PH / 2 + 1, 0.9, PH - 2);
      g.restore();
    }
  }
  for (const k of ['urban', 'park', 'wood', 'farm', 'wet', 'pitch'] as const) {
    for (const a of areas) if (a.k === k && (!photo || k === 'pitch' || k === 'farm')) {
      g.beginPath();
      for (const r of a.r) { trace(g, r); g.closePath(); }
      g.fillStyle = AREA_FILL[k];
      g.globalAlpha = photo ? 0.3 : k === 'wood' ? 0.55 : 0.9;
      if (!photo || k === 'pitch') g.fill('evenodd');
      if (k === 'farm' && detail) {
        // 논밭 이랑
        g.save(); g.clip('evenodd'); g.globalAlpha = photo ? 0.16 : 0.35; g.strokeStyle = '#8f7a35'; g.lineWidth = 1.2;
        const xs = a.r[0].filter((_, i) => i % 2 === 0), zs = a.r[0].filter((_, i) => i % 2 === 1);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        g.beginPath();
        for (let z = z0; z < z1 + 200; z += 5) { g.moveTo(x0, z); g.lineTo(x1, z - (x1 - x0) * 0.35); }
        g.stroke(); g.restore();
      }
    }
  }
  g.globalAlpha = 1;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#6f8a86'; g.lineWidth = 3;
  for (const s of streams) { g.beginPath(); trace(g, s); g.stroke(); }

  const order = [...roads].filter((r) => !(r.b && detail && roadWidth(r.k) >= 6) && !(r.own && detail)).sort((a, b) => roadWidth(a.k) - roadWidth(b.k));
  for (const pass of [0, 1, 2]) for (const r of order) {
    const w = wayWidth(r), soft = SOFT.has(r.k);
    if (pass === 2 && (soft || w < 6 || !detail || r.o)) continue;
    if (pass === 0 && soft) continue;
    g.beginPath(); trace(g, r.p);
    g.setLineDash(pass === 2 ? [4, 5] : []);
    g.strokeStyle = pass === 0 ? '#a49c86' : pass === 2 ? '#d9c56a' : soft ? '#b9a681' : r.k === 'cycleway' ? '#7d6f66' : data.def.air === 'clear' ? '#6c7177' : '#74726e';
    g.lineWidth = pass === 0 ? w + 2.2 : pass === 2 ? 0.45 : w;
    g.stroke();
  }
  g.setLineDash([]);

  g.fillStyle = '#9d9583';
  for (const b of buildings) {
    g.beginPath(); trace(g, b.p); g.closePath();
    g.lineWidth = 3; g.strokeStyle = '#a89f8b'; g.stroke(); g.fill();
  }
  if (detail) {
    // 자전거길 갓길
    g.lineCap = 'butt';
    for (const [w, col] of [[7, '#7d7350'], [4.2, '#77694c']] as const) {
      g.beginPath(); g.lineWidth = w; g.strokeStyle = col;
      let pen = false;
      for (let s = 0; s <= route.length; s += 4) {
        const p = route.at(s);
        if (p.bridge) { pen = false; continue; }
        if (pen) g.lineTo(p.x, p.z); else g.moveTo(p.x, p.z);
        pen = true;
      }
      g.stroke();
    }
  }
  return c;
}

/** 나무를 심으면 안 되는 곳(도로, 건물, 운동장) 조회표 */
export function buildMask(data: SectionData, rect: Rect, mpp = 2, room = 5) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(rect.w / mpp); c.height = Math.ceil(rect.h / mpp);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.scale(1 / mpp, 1 / mpp); g.translate(-rect.x, -rect.z);
  g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round';
  for (const r of data.vector.roads) { g.lineWidth = wayWidth(r) + room; g.beginPath(); trace(g, r.p); g.stroke(); }
  for (const r of data.vector.rails) { if (r.t) continue; g.lineWidth = 7 + room; g.beginPath(); trace(g, r.p); g.stroke(); }
  g.lineWidth = 7;
  for (const b of data.vector.buildings) { g.beginPath(); trace(g, b.p); g.closePath(); g.stroke(); g.fill(); }
  for (const a of data.vector.areas) if (a.k === 'pitch') { g.beginPath(); trace(g, a.r[0]); g.closePath(); g.fill(); }
  for (const p of data.vector.parking ?? []) { g.beginPath(); trace(g, p); g.closePath(); g.lineWidth = 1; g.stroke(); g.fill(); }
  const px = g.getImageData(0, 0, c.width, c.height).data;
  return (x: number, z: number) => {
    const i = Math.floor((x - rect.x) / mpp), j = Math.floor((z - rect.z) / mpp);
    return i >= 0 && j >= 0 && i < c.width && j < c.height && px[(j * c.width + i) * 4 + 3] > 60;
  };
}
