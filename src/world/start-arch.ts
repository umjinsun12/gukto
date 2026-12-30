import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { FONT, canvasTexture } from './textures';

/** 서해갑문 자전거길 어귀의 아치(scripts/assets/ara_start_arch.py). 색은 정점에 들어 있어 길가 시설과 한 덩어리로 합친다 */
let shape: THREE.BufferGeometry | undefined;
export async function loadStartArch(base: string) {
  if (shape) return;
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}models/ara-start-arch.glb`);
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const src = (o.geometry as THREE.BufferGeometry).toNonIndexed(), c = src.getAttribute('color'), n = c.count, rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3);
    shape = new THREE.BufferGeometry().setAttribute('position', src.getAttribute('position')).setAttribute('normal', src.getAttribute('normal')).setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  });
}
export const archShape = () => shape?.clone();

/** 둥근 표지 넷(앞: 서울·부산까지의 거리, 뒤: 닿은 곳)과 틀에 적힌 작은 글자. 그림 한 장에 모아 한 번에 그린다 */
export function archSigns() {
  const map = canvasTexture(1280, 384, (g) => {
    g.clearRect(0, 0, 1280, 384); g.textAlign = 'center'; g.textBaseline = 'middle';
    const disc = (i: number, back: string, ink: string, rows: [string, number, number][]) => { g.fillStyle = back; g.beginPath(); g.arc(128 + i * 256, 128, 126, 0, 7); g.fill(); g.fillStyle = ink; for (const [t, y, size] of rows) { g.font = `600 ${size}px ${FONT}`; g.fillText(t, 128 + i * 256, y, 216); } };
    disc(0, '#e9c9d9', '#a78f9c', [['서울', 92, 62], ['21km', 168, 62]]); disc(1, '#2c5490', '#eef3f8', [['부산', 92, 66], ['633km', 168, 62]]);
    disc(2, '#efd3df', '#97868f', [['0km', 132, 78]]); disc(3, '#2c5490', '#eef3f8', [['아라', 92, 56], ['서해갑문', 160, 50]]);
    // 파란 자전거 표지: 흰 테, 흰 자전거와 그 밑의 작은 글자
    g.fillStyle = '#e9edf1'; g.beginPath(); g.arc(1152, 128, 126, 0, 7); g.fill(); g.fillStyle = '#1d56b5'; g.beginPath(); g.arc(1152, 128, 118, 0, 7); g.fill();
    g.strokeStyle = g.fillStyle = '#eef2f6'; g.lineWidth = 11; for (const x of [1100, 1204]) { g.beginPath(); g.arc(x, 128, 34, 0, 7); g.stroke(); }
    g.beginPath(); for (const [i, [x, y]] of [[1100, 128], [1130, 80], [1184, 80], [1152, 128], [1100, 128]].entries()) g[i ? 'lineTo' : 'moveTo'](x, y); g.moveTo(1152, 128); g.lineTo(1126, 66); g.moveTo(1112, 64); g.lineTo(1140, 64); g.moveTo(1204, 128); g.lineTo(1180, 58); g.lineTo(1202, 54); g.stroke(); g.font = `600 30px ${FONT}`; g.fillText('자전거전용', 1152, 196);
    g.fillStyle = '#6f7a82'; g.font = `600 84px ${FONT}`; [...'국토종주자전거길'].forEach((c, i) => g.fillText(c, 64 + i * 128, 322));
  });
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], quad = (x: number, y: number, r: number, z: number, turn: number, u: number, v: number, w: number, h: number, e = Math.sign(z)) => {
    const c = Math.cos(turn), s = Math.sin(turn), P = ([a, b]: number[]) => [x + (a * c - b * s) * r, y + (a * s + b * c) * r, z], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const i of e > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...P(q[i])); nor.push(0, 0, e); uv.push((u + (((q[i][0] * e + 1) / 2) * w)) / 1280, 1 - (v + ((1 - q[i][1]) / 2) * h) / 384); }
  };
  // 자리는 ara_start_arch.py 와 같다
  for (const [i, x, y, z] of [[0, 0.21, 3.52, 0.12], [1, 1.47, 3.14, 0.12], [2, 0.21, 3.52, -0.12], [3, 1.47, 3.14, -0.12]]) quad(x, y, 0.255, z, 0, i * 256, 0, 256, 256);
  quad(2.25, 2.12, 0.3, -6.93, 0, 1024, 0, 256, 256, 1);
  const arc = (x: number) => 3.05 * (1 - (Math.abs(x) / 2.47) ** 2.6) ** (1 / 2.6);
  for (const e of [1, -1]) for (let i = 0; i < 8; i++) { const x = 0.42 + e * (i - 3.5) * 0.23, k = (arc(x + 0.01) - arc(x - 0.01)) / 0.02, n = Math.hypot(1, k); quad(x - (k / n) * 0.065, arc(x) + 0.065 / n, 0.042, e * 0.214, Math.atan(k), i * 128, 258, 128, 128); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map, alphaTest: 0.5 }));
}
