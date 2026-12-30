import * as THREE from 'three';
import { own } from '../core/disposer';
import { rng } from '../core/math';

/** 길섶 식물 그림 한 장(4×2칸). 칡, 관목, 쑥, 개망초, 주황 꽃, 성긴 잔가지, 억새를 직접 그린다.
 *  모양과 색은 참고 자료(2015년 7월)를 보고 어림했고, 참고 자료 그림은 쓰지 않았다. */
export const ART = { kudzu: [0, 0], kudzu2: [1, 0], shrub: [2, 0], weed: [3, 0], daisy: [0, 1], bloom: [1, 1], sprig: [2, 1], reed: [3, 1] } as const;

export function greensAtlas(cell: number, anisotropy = 4) {
  const c = document.createElement('canvas'); c.width = cell * 4; c.height = cell * 2; const g = c.getContext('2d')!, r = rng(4711), k = cell / 512;
  type RGB = [number, number, number];
  const css = ([a, b, d]: RGB, m = 1) => `rgb(${Math.min(255, a * m) | 0},${Math.min(255, b * m) | 0},${Math.min(255, d * m) | 0})`;
  /** 잎 한 장: 밑동 (x,y) 에서 a 방향으로 길이 l, 폭 비율 w */
  const leaf = (x: number, y: number, a: number, l: number, w: number, col: RGB, m: number, vein = true) => {
    g.save(); g.translate(x, y); g.rotate(a); const h = l * w * 0.5;
    const shape = (e: number) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.12, -h * 1.25 * e, l * 0.62, -h * 1.15 * e, l, 0); g.bezierCurveTo(l * 0.62, h * 1.15, l * 0.12, h * 1.25, 0, 0); };
    shape(1); const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, css(col, m * 1.12)); q.addColorStop(0.49, css(col, m)); q.addColorStop(0.51, css(col, m * 0.78)); q.addColorStop(1, css(col, m * 0.9)); g.fillStyle = q; g.fill();
    if (vein) { g.strokeStyle = css([col[0] * 1.25 + 14, col[1] * 1.15 + 12, col[2] * 1.2 + 8], m); g.lineWidth = Math.max(0.8, l * 0.014); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.95, 0); for (let i = 1; i < 4; i++) for (const e of [-1, 1]) { g.moveTo(l * 0.2 * i, 0); g.lineTo(l * (0.2 * i + 0.2), e * h * 0.72); } g.stroke(); }
    g.restore();
  };
  const at = ([i, j]: readonly [number, number], draw: () => void) => { g.save(); g.beginPath(); g.rect(i * cell + 2, j * cell + 2, cell - 4, cell - 4); g.clip(); g.translate(i * cell, j * cell); g.scale(k, k); draw(); g.restore(); };
  const stem = (x0: number, y0: number, x1: number, y1: number, w: number, col: string, bend = 0) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); g.stroke(); };
  // 칡: 넓은 잎 세 장씩. 뒤쪽은 어둡고 앞쪽은 밝다
  for (const [cellAt, n, size] of [[ART.kudzu, 24, 104], [ART.kudzu2, 40, 78]] as const) at(cellAt, () => {
    for (let i = 0; i < n; i++) {
      const t = i / n, a = r() * 6.283, d = Math.sqrt(r()) * 172, x = 256 + Math.cos(a) * d, y = 262 + Math.sin(a) * d * 0.95, l = size * (0.75 + r() * 0.5), yel = r(), col: RGB = [92 + yel * 52, 132 + yel * 26, 44 + yel * 8], m = 0.5 + t * 0.58, t0 = r() * 6.283;
      for (const o of [-1.35, 1.35, 0]) leaf(x, y, t0 + o, l * (o ? 0.78 : 0.9), o ? 0.86 : 0.8, col, m * (0.92 + r() * 0.16));
    }
  });
  // 작은 잎이 촘촘한 관목
  at(ART.shrub, () => {
    for (let i = 0; i < 9; i++) { const x = 256 + (r() - 0.5) * 300; stem(256 + (x - 256) * 0.35, 500, x, 90 + r() * 160, 4, '#5a5238', (r() - 0.5) * 60); }
    for (let i = 0; i < 250; i++) { const t = i / 250, a = r() * 6.283, d = Math.sqrt(r()), x = 256 + Math.cos(a) * d * 215, y = 250 + Math.sin(a) * d * 205, y2 = r(); leaf(x, y, r() * 6.283, 36 + r() * 24, 0.5 + r() * 0.12, [80 + y2 * 46, 112 + y2 * 30, 42 + y2 * 10], 0.5 + t * 0.6, false); }
  });
  // 곧게 선 쑥과 망초
  const weed = (n: number, head: (x: number, y: number) => void) => { for (let i = 0; i < n; i++) { const x0 = 90 + r() * 332, x1 = x0 + (r() - 0.5) * 120, y1 = 40 + r() * 170, m = 0.62 + (i / n) * 0.45, b = (r() - 0.5) * 40, yel = r(); stem(x0, 510, x1, y1, 4, css([96, 116, 52], m), b); for (let q = 0; q < 17; q++) { const t = 0.08 + (q / 17) * 0.92, u = 1 - t, x = u * u * x0 + 2 * u * t * ((x0 + x1) / 2 + b) + t * t * x1, y = u * u * 510 + 2 * u * t * ((510 + y1) / 2) + t * t * y1; leaf(x, y, (q % 2 ? 0 : Math.PI) + (q % 2 ? -1 : 1) * (0.35 + r() * 0.5), (74 - t * 42) * (0.8 + r() * 0.4), 0.24, [86 + yel * 44, 122 + yel * 26, 46], m * (0.85 + r() * 0.3), false); } head(x1, y1); } };
  at(ART.weed, () => weed(9, () => {}));
  at(ART.daisy, () => weed(8, (x, y) => { for (let i = 0; i < 9; i++) { const a = x + (r() - 0.5) * 92, b = y + (r() - 0.6) * 66, s = 8 + r() * 5; stem(x, y + 34, a, b, 2, '#74864a'); g.fillStyle = '#eeeee6'; for (let q = 0; q < 10; q++) { g.beginPath(); g.ellipse(a + Math.cos(q * 0.628) * s * 0.62, b + Math.sin(q * 0.628) * s * 0.5, s * 0.5, s * 0.2, q * 0.628, 0, 7); g.fill(); } g.fillStyle = '#d9b431'; g.beginPath(); g.arc(a, b, s * 0.36, 0, 7); g.fill(); } }));
  at(ART.bloom, () => weed(9, (x, y) => { for (let i = 0; i < 4; i++) { const a = x + (r() - 0.5) * 100, b = y + (r() - 0.3) * 90, s = 15 + r() * 8, c1 = r() < 0.6 ? '#d98a20' : '#dcae2e'; stem(x, y + 60, a, b, 2.4, '#74864a'); g.fillStyle = c1; for (let q = 0; q < 8; q++) { g.beginPath(); g.ellipse(a + Math.cos(q * 0.785) * s * 0.58, b + Math.sin(q * 0.785) * s * 0.44, s * 0.5, s * 0.27, q * 0.785, 0, 7); g.fill(); } g.fillStyle = '#8a5a16'; g.beginPath(); g.arc(a, b, s * 0.26, 0, 7); g.fill(); } }));
  // 잔가지에 잎 여덟 장
  at(ART.sprig, () => { stem(256, 505, 262, 60, 6, '#7a7058', 34); for (let i = 0; i < 6; i++) { const t = 0.3 + i * 0.13, y = 505 - t * 445, x = 256 + Math.sin(t * 3.1) * 17, e = i % 2 ? 1 : -1, l = 158 + r() * 40, y2 = r(); leaf(x, y, -Math.PI / 2 + e * (0.75 + r() * 0.5), l, 0.58, [84 + y2 * 34, 118 + y2 * 24, 48], 0.72 + r() * 0.42); } });
  at(ART.reed, () => { for (let i = 0; i < 46; i++) { const x0 = 140 + r() * 232, x1 = x0 + (r() - 0.5) * 300, y1 = 30 + r() * 210, w = 7 + r() * 8, m = 0.55 + (i / 46) * 0.55, y2 = r(), b = (x1 - x0) * -0.28; g.fillStyle = css([104 + y2 * 50, 138 + y2 * 22, 54 + y2 * 8], m); g.beginPath(); g.moveTo(x0 - w / 2, 512); g.quadraticCurveTo((x0 + x1) / 2 + b - w / 2, (512 + y1) / 2, x1, y1); g.quadraticCurveTo((x0 + x1) / 2 + b + w / 2, (512 + y1) / 2, x0 + w / 2, 512); g.fill(); } });
  const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t;
}
