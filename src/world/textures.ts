import * as THREE from 'three';
import { own } from '../core/disposer';
import { rng } from '../core/math';

/** 그림은 처음 읽을 때(그래픽 메모리에 올리기 바로 앞) 그린다. 만드는 자리에서 여러 장을 몰아 그리면 그동안 화면이 멈춘다.
 *  그래서 draw 는 나중에 바뀌는 바깥 값을 읽으면 안 된다. 오래 걸리는 그림은 draw 를 생성 함수로 써 yield 한 자리에서 쉴 수 있다(inkStep) */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void | Generator<void>, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = own(new THREE.CanvasTexture(c)), set = (value: unknown) => { steps.delete(t.source); Object.defineProperty(t.source, 'data', { value, writable: true, configurable: true, enumerable: true }); };
  Object.defineProperty(t.source, 'data', { configurable: true, enumerable: true, get() { while (!step()); return c; }, set });
  let run: void | Generator<void>, begun = false; const step = () => { if (!begun) { begun = true; run = draw(c.getContext('2d')!); if (run) return false; } if (run && !run.next().done) return false; set(c); return true; }; steps.set(t.source, step);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const steps = new WeakMap<object, () => boolean>();
/** 미룬 그림을 한 걸음 그린다. 다 그렸으면(또는 미룬 그림이 아니면) true */
export const inkStep = (t: THREE.Texture) => steps.get(t.source)?.() ?? true;

/** 사파리 17 앞은 createImageBitmap 의 뒤집기 설정을 모른다(three 의 GLTFLoader 와 같은 기준) */
const oldSafari = () => { const u = navigator.userAgent, v = /^((?!chrome|android).)*safari/i.test(u) && /Version\/(\d+)/.exec(u); return !!v && +v[1] < 17; };
/** 그림을 받아 다른 줄에서 풀어 둔다. HTMLImageElement 는 그래픽 메모리에 올리는 순간에 풀려 큰 그림에서 0.1초 멈춘다.
 *  올리고 나면 풀어 둔 화소를 놓아준다(그림은 다시 올리지 않는 것만 쓴다) */
export async function loadPicture(url: string, flipY = true): Promise<THREE.Texture> {
  if (typeof createImageBitmap === 'undefined' || oldSafari()) { const t = await new THREE.TextureLoader().loadAsync(url); t.flipY = flipY; return t; }
  const loader = new THREE.ImageBitmapLoader(); loader.setOptions({ imageOrientation: flipY ? 'flipY' : 'none', premultiplyAlpha: 'none' });
  const t = new THREE.Texture(await loader.loadAsync(url)); t.flipY = false; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; (t.image as ImageBitmap).close(); }; return t;
}

/** 바로 그린다. draw 가 바깥 난수를 쓰고 그 난수를 뒤에서도 이어 쓸 때 */
export const inkNow = <T extends THREE.Texture>(t: T): T => { void t.image; return t; };

/** 이어 붙는 값 노이즈. R=큰 무늬, G=잔무늬, B=나무 수관처럼 둥근 무늬 */
export function noiseTexture(size = 256) {
  const layer = (cells: number, seed: number) => {
    const r = rng(seed), g = Float32Array.from({ length: cells * cells }, () => r());
    return (x: number, y: number) => {
      const fx = (x / size) * cells, fy = (y / size) * cells;
      const i = Math.floor(fx), j = Math.floor(fy);
      let u = fx - i, v = fy - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const at = (a: number, b: number) => g[(b % cells) * cells + (a % cells)];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
  };
  const a = [layer(4, 1), layer(8, 2), layer(16, 3)], b = [layer(32, 4), layer(64, 5), layer(128, 6)];
  const cells = 24, r = rng(9), pts = Array.from({ length: cells * cells }, () => [r(), r(), 0.65 + r() * 0.35]);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = (y * size + x) * 4;
    data[k] = 255 * (a[0](x, y) * 0.5 + a[1](x, y) * 0.3 + a[2](x, y) * 0.2);
    data[k + 1] = 255 * (b[0](x, y) * 0.4 + b[1](x, y) * 0.35 + b[2](x, y) * 0.25);
    const fx = (x / size) * cells, fy = (y / size) * cells, ci = Math.floor(fx), cj = Math.floor(fy);
    let best = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const p = pts[((cj + j + cells) % cells) * cells + ((ci + i + cells) % cells)];
      const d = Math.hypot(ci + i + p[0] - fx, cj + j + p[1] - fy);
      best = Math.max(best, p[2] * Math.sqrt(Math.max(0, 1 - d * d * 0.95)));
    }
    data[k + 2] = 255 * best;
    data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export const FONT = '"IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
