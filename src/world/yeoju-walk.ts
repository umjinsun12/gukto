import { canvasTexture } from './textures';

/** 여주 시내 강변(61.24~61.64km) 보도: 주황 띠와 밝은 회색 띠가 빗겨 엇갈린 작은 블록. 그림 한 장이 3.44m, 띠 하나가 약 1.2m 다(2026년 9월 참고 자료) */
export const slant = () => canvasTexture(512, 512, (g) => {
  let q = 61; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#6d655b'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const x = i * 16, y = j * 16, warm = (x + y) % 512 < 240, l = r() * 8; g.fillStyle = warm ? `hsl(${21 + r() * 5} ${58 + r() * 8}% ${43 + l}%)` : `hsl(35 7% ${63 + l}%)`; g.fillRect(x + 0.6, y + 0.6, 14.8, 14.8); }
}, true);
