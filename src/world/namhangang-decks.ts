import type { TerrainField } from '../core/terrain-field';
import { rng } from '../core/math';
import { canvasTexture } from './textures';

/** 어느 노선에서나 받는 고가와 철길 코드(viaducts, namhangang-rail)가 쓰는 조각. 무거운 namhangang-places 를 끌어오지 않게 따로 둔다 */
/** 직접 만든 다리라 OSM 에서 뽑은 상판을 그리지 않을 이름과 자리 */
export const ownDeck = (field: TerrainField, name: string, path: { x: number; z: number }[]) => (field.data.def.works ?? []).some((w) => w.type === 'place' && ((w.look === 'paldang' && name === '팔당대교') || (w.look === 'over5' && name === '팔당교') || (w.look === 'over87' && !name && path.some((p) => { const q = field.route.at(w.from); return Math.hypot(p.x - q.x, p.z - q.z) < 130; })) || ((w.look === 'asin' || w.look === 'over27') && name === '경강로' && path.some((p) => { const q = field.route.at(w.from); return Math.hypot(p.x - q.x, p.z - q.z) < 90; }))));
/** 자갈 그림 */
export const gravel = (seed: number, tones: [number, number, number]) => canvasTexture(512, 512, (g) => {
  const r = rng(seed); g.fillStyle = `rgb(${tones.map((v) => v * 0.62).join(',')})`; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const k = 0.62 + r() * 0.62, s = 2 + r() * 5; g.fillStyle = `rgb(${tones.map((v) => Math.min(255, v * k)).join(',')})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
}, true);
