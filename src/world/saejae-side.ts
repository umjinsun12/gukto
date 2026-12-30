import * as THREE from 'three';
import type { Pace } from '../core/pace';
import type { TerrainField } from '../core/terrain-field';
import type { CropRun, CropSpec } from './crops';
import type { Tier } from '../render/tier';
import { SAE_SIDE, type SideDef } from '../sections/saejae.side';
import { MID_SIDE } from '../sections/saejae.mid';
import { saejae } from '../sections/saejae';
import { PAIRS_SIDE, pairsSide } from '../sections/saejae.pairs';
import { MARKS_SIDE } from '../sections/saejae.marks';
import { MOUTH_SIDE, openSide } from '../sections/saejae.mouths';
import { LAND_SIDE } from '../sections/saejae.fields';
import { PASS_SIDE } from '../sections/saejae.pass';
import { SEAM_SIDE } from '../sections/saejae.seams';
import { SOUTH_SIDE } from '../sections/saejae.south';
import { YARDS_SIDE } from '../sections/saejae.yards';
import { TAIL_SIDE } from '../sections/saejae.tail';
import { LEVEE_SIDE, YEONG_SIDE } from '../sections/saejae.yeong';
import { SAE_GUARDS } from '../sections/saejae.wayside';
import { box, cyl, merge, sweep, T, type Station } from './geo';
import { PASS_LEN, PASS_OVER, passSolids, thuja, topiary, type PassBay } from './saejae-pass';
import { Scatter } from './scatter';
import { canvasTexture, FONT } from './textures';
import { drape } from './trail';
import { weathered } from './weather';

/** 새재 자전거길의 길가 시설. 자리와 범위는 sections/saejae.side.ts, 모양과 치수는 참고 자료를 보고 어림했다.
 *  한 칸짜리 모형을 만들어 거리마다 바꿔 심는다. 칸의 x 는 길 바깥쪽, z 는 길이 방향이다 */
type Bay = 'chain' | 'logs' | 'punched' | 'fan' | 'black' | 'bent' | 'three' | 'beam' | 'glare' | 'pipes' | 'wave' | PassBay;
/** 정점 색이 흰 모형(색은 심을 때 곱한다) */
const white = (g: THREE.BufferGeometry) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); n.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n.attributes.position.count * 3).fill(1), 3)); return n; };
/** 비닐로 감은 둥근 곤포: 둥근 옆면이 길 쪽을 보고 눕는다. 지름과 폭이 1 */
const bale = (n: number) => merge([cyl(0.47, 0.5, 0.06, n, '#d8d8d2', T(0.47, 0.5, 0, 0, 0, Math.PI / 2)), cyl(0.5, 0.5, 0.88, n, '#ffffff', T(0, 0.5, 0, 0, 0, Math.PI / 2)), cyl(0.5, 0.47, 0.06, n, '#d8d8d2', T(-0.47, 0.5, 0, 0, 0, Math.PI / 2))]);
let foam: THREE.Texture | undefined;
/** 여울: 흐르는 쪽(세로)으로 길게 끌린 흰 줄기와 거품 */
export const rapids = () => (foam ??= canvasTexture(256, 512, (g) => { g.clearRect(0, 0, 256, 512); const r = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.2) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < 620; i++) { const x = r(i, 1) * 256, y = r(i, 2) * 512, w = 1.5 + r(i, 3) * 7, h = 10 + r(i, 4) * 60; g.fillStyle = `rgba(238,243,241,${0.1 + r(i, 5) * 0.42})`; for (const o of [0, -512, 512]) for (const e of [0, -256, 256]) { g.beginPath(); g.ellipse(x + e, y + o, w, h, (r(i, 6) - 0.5) * 0.25, 0, 7); g.fill(); } } }, true));
/** 한 칸의 길이(m) */
const LEN: Record<Bay, number> = { chain: 2.4, logs: 2.1, punched: 2, fan: 2, black: 2.3, bent: 2.5, three: 2, beam: 4, glare: 4, pipes: 2, wave: 3, ...PASS_LEN };
const STEEL = '#8d9293', PIPE = '#8f9492', LOG = '#4c4226', LOG_END = '#6b6038', SILVER = '#9ea5a7', DARK = '#1d1e1f';

type G3 = THREE.BufferGeometry;
const rod = (x: number, y: number, z0: number, z1: number, r: number, color: string, seg = 6) => cyl(r, r, z1 - z0, seg, color, T(x, y, (z0 + z1) / 2, 0, Math.PI / 2));
const post = (x: number, z: number, y0: number, y1: number, r: number, color: string, seg = 6) => cyl(r, r, y1 - y0, seg, color, T(x, (y0 + y1) / 2, z));
const flat = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => box(w, h, d, color, T(x, y, z));

/** 칸 모형: [가까운 것, 먼 것] */
function solids(): Record<Bay, [G3, G3]> {
  const L = LEN, chain = [post(0, 0, -0.3, 1.16, 0.026, PIPE), rod(0, 1.12, 0, L.chain, 0.017, PIPE), rod(0, 0.08, 0, L.chain, 0.006, PIPE, 4)];
  // 통나무 난간: 네모 기둥에 둥근 가로대 셋. 가로대는 기둥 길 쪽에 붙고 칸마다 조금씩 어긋난다
  const logs = [flat(0.13, 1.3, 0.13, 0, 0.36, 0, LOG), flat(0.15, 0.05, 0.15, 0, 1.03, 0, LOG_END), ...[0.32, 0.6, 0.88].map((y, i) => cyl(0.052, 0.058, L.logs + 0.16, 8, i === 2 ? LOG_END : LOG, T(-0.1, y, L.logs / 2, 0.012 * (i - 1), Math.PI / 2 + 0.006 * (1 - i))))];
  // 구멍 철판 울타리: 네모 테두리와 가운데 가로대, 바깥으로 기운 받침에 철선 두 줄
  const w = L.punched, bar = (y: number, h = 0.05) => flat(0.045, h, w - 0.1, 0, y, w / 2, STEEL);
  const punched = [flat(0.07, 1.5, 0.07, 0, 0.4, 0, STEEL), bar(0.1), bar(0.62, 0.04), bar(1.1), flat(0.045, 1.05, 0.045, 0, 0.6, 0.08, STEEL), flat(0.045, 1.05, 0.045, 0, 0.6, w - 0.08, STEEL),
    box(0.05, 0.34, 0.05, PIPE, T(0.1, 1.28, 0, 0, 0, -0.6)), rod(0.12, 1.3, 0, w, 0.005, PIPE, 3), rod(0.19, 1.42, 0, w, 0.005, PIPE, 3)];
  // 싯계교 난간: 네모 기둥, 넓은 윗대, 아랫대, 가운데에서 갈라지는 부챗살 둥근 살과 그 위의 세로살
  const n = L.fan, fan: G3[] = [flat(0.13, 1.12, 0.13, 0, 0.58, 0, SILVER), flat(0.2, 0.06, 0.24, 0, 0.05, 0, SILVER), flat(0.12, 0.07, n, 0, 1.13, n / 2, SILVER), flat(0.05, 0.05, n, 0, 1.0, n / 2, SILVER), flat(0.05, 0.05, n, 0, 0.16, n / 2, SILVER)];
  const R = [0.17, 0.3, 0.43, 0.56, 0.69], arcs = (cz: number, hide?: number) => { for (const r of R) for (let k = 0; k < 14; k++) { const p = (Math.PI * k) / 14, q = (Math.PI * (k + 1)) / 14, z0 = cz + Math.cos(p) * r, y0 = 0.17 + Math.sin(p) * r, z1 = cz + Math.cos(q) * r, y1 = 0.17 + Math.sin(q) * r, len = Math.hypot(z1 - z0, y1 - y0); if (Math.max(z0, z1) > n - 0.05 || Math.min(z0, z1) < 0.05 || (hide !== undefined && Math.hypot((z0 + z1) / 2 - hide, (y0 + y1) / 2 - 0.17) < R[4])) continue; fan.push(box(0.022, 0.02, len + 0.012, SILVER, T(0, (y0 + y1) / 2, (z0 + z1) / 2, 0, -Math.atan2(y1 - y0, z1 - z0)))); } };
  arcs(0.72); arcs(1.66, 0.72);
  /** 부챗살 위로만 세로살이 보인다 */
  const top = (z: number) => Math.max(0.17, ...[0.72, 1.66].map((c) => (Math.abs(z - c) < R[4] ? 0.17 + Math.sqrt(R[4] ** 2 - (z - c) ** 2) : 0.17)));
  for (let z = 0.16; z < n - 0.08; z += 0.105) fan.push(flat(0.018, 0.99 - top(z), 0.018, 0, (0.99 + top(z)) / 2, z, SILVER));
  // 검은 난간: 네모 기둥, 위로 바랜 둥근 손잡이, 가는 가로줄 넷
  const b = L.black, black = [flat(0.07, 1.42, 0.07, 0, 0.36, 0, DARK), flat(0.18, 0.1, 0.22, 0, -0.03, 0, '#6f6a5e'), rod(0, 1.1, 0, b, 0.03, '#6a5a4c', 8), ...[0.22, 0.43, 0.64, 0.85].map((y) => rod(0, y, 0, b, 0.008, DARK, 4))];
  // 낙석 울타리(35번): 네모 은색 기둥이 위에서 길 쪽으로 꺾이고 철선 여섯 줄이 지난다
  const e = L.bent, bent = [flat(0.1, 2.5, 0.1, 0, 0.85, 0, SILVER), box(0.1, 0.55, 0.1, SILVER, T(-0.17, 2.24, 0, 0, 0, 0.75)), ...[0.3, 0.7, 1.1, 1.5, 1.9].map((y) => rod(-0.03, y, 0, e, 0.011, SILVER, 4)), rod(-0.36, 2.42, 0, e, 0.011, SILVER, 4)];
  // 하방교 북쪽(6번): 흰 네모 기둥에 가로대 둘
  const three = [flat(0.12, 0.95, 0.12, 0, 0.44, 0, '#dcdeda'), flat(0.09, 0.1, L.three, 0, 0.84, L.three / 2, '#dcdeda'), flat(0.07, 0.08, L.three, 0, 0.46, L.three / 2, '#dcdeda')];
  // 은색 가드레일: 물결 단면 한 줄을 네모 기둥이 뒤에서 받친다. 분리대(27~28번)는 앞뒤 두 겹 위에 눈부심 막이 철망이 선다
  const ZINC = '#aeb6b9', ZINC2 = '#7f888c', wave3 = (x: number, y: number, z1: number, turn = 1) => [[0.115, 0.075, ZINC], [0.04, 0.055, ZINC2], [-0.04, 0.055, ZINC2], [-0.115, 0.075, ZINC]].map(([dy, h, c]) => flat(c === ZINC ? 0.075 : 0.03, h as number, z1, x - (c === ZINC ? 0.03 * turn : 0), y + (dy as number), z1 / 2, c as string));
  const g4 = L.beam, beamRail = [...[0, 2].map((z) => flat(0.12, 1.05, 0.08, 0.1, 0.2, z, ZINC2)), ...wave3(0, 0.56, g4)];
  const glare = [...[0, 2].map((z) => flat(0.12, 1.3, 0.09, 0, 0.45, z, ZINC2)), ...wave3(-0.16, 0.56, g4), ...wave3(0.16, 0.56, g4, -1), flat(0.04, 0.05, g4, 0, 1.12, g4 / 2, ZINC), flat(0.04, 0.05, g4, 0, 0.74, g4 / 2, ZINC)];
  // 흰빛 도는 강관 난간(55·61·82·102번): 네모 기둥과 둥근 가로대 넷
  const pipes = [flat(0.09, 1.3, 0.09, 0, 0.45, 0, '#c3c8c8'), ...[0.3, 0.55, 0.8].map((y) => rod(-0.02, y, 0, L.pipes, 0.022, '#c3c8c8')), rod(-0.02, 1.08, 0, L.pipes, 0.036, '#d2d6d5')];
  // 99번: 붙은 검은 네모 기둥 둘과 가운데가 처지는 은색 가로대 셋, 기둥 끝은 노랗다
  const v = L.wave, swing = [0, 0.18].flatMap((z) => [flat(0.12, 1.2, 0.1, 0, 0.35, z, DARK), flat(0.125, 0.07, 0.105, 0, 0.9, z, '#d0a51c')]), wavy = [...swing, ...[0.36, 0.56, 0.76].flatMap((y) => Array.from({ length: 6 }, (_, i) => { const z0 = 0.18 + ((v - 0.18) * i) / 6, z1 = 0.18 + ((v - 0.18) * (i + 1)) / 6, dip = (z: number) => -0.13 * Math.sin((Math.PI * (z - 0.18)) / (v - 0.18)); return box(0.035, 0.05, Math.hypot(z1 - z0, dip(z1) - dip(z0)) + 0.01, '#c9cdcd', T(-0.05, y + (dip(z0) + dip(z1)) / 2, (z0 + z1) / 2, 0, -Math.atan2(dip(z1) - dip(z0), z1 - z0))); }))];
  const far = (list: G3[]) => merge(list);
  return {
    ...passSolids(),
    chain: [merge(chain), far([flat(0.05, 1.4, 0.05, 0, 0.45, 0, PIPE), flat(0.03, 0.035, L.chain, 0, 1.12, L.chain / 2, PIPE)])],
    logs: [merge(logs), far([flat(0.13, 1.3, 0.13, 0, 0.36, 0, LOG), ...[0.32, 0.6, 0.88].map((y, i) => flat(0.1, 0.1, L.logs, -0.1, y, L.logs / 2, i === 2 ? LOG_END : LOG))])],
    punched: [merge(punched), far([flat(0.07, 1.4, 0.07, 0, 0.42, 0, STEEL), bar(0.1), bar(0.62, 0.04), bar(1.1)])],
    fan: [merge(fan), far([flat(0.13, 1.12, 0.13, 0, 0.58, 0, SILVER), flat(0.12, 0.09, n, 0, 1.12, n / 2, SILVER), flat(0.05, 0.05, n, 0, 0.16, n / 2, SILVER)])],
    bent: [merge(bent), far([flat(0.1, 2.5, 0.1, 0, 0.85, 0, SILVER), box(0.1, 0.55, 0.1, SILVER, T(-0.17, 2.24, 0, 0, 0, 0.75)), ...[0.7, 1.5].map((y) => flat(0.02, 0.03, e, -0.03, y, e / 2, SILVER))])], three: [merge(three), merge(three)],
    beam: [merge(beamRail), far([flat(0.12, 1.05, 0.08, 0.1, 0.2, 0, ZINC2), flat(0.07, 0.3, g4, 0, 0.56, g4 / 2, ZINC)])], glare: [merge(glare), far([flat(0.4, 0.3, g4, 0, 0.56, g4 / 2, ZINC), flat(0.04, 0.05, g4, 0, 1.12, g4 / 2, ZINC)])],
    wave: [merge(wavy), far([flat(0.12, 1.2, 0.28, 0, 0.35, 0.09, DARK), ...[0.3, 0.68].map((y) => flat(0.035, 0.05, v, -0.05, y, v / 2, '#c9cdcd'))])],
    pipes: [merge(pipes), far([flat(0.09, 1.3, 0.09, 0, 0.45, 0, '#c3c8c8'), ...[0.42, 0.72, 1.08].map((y) => flat(0.04, 0.05, L.pipes, 0, y, L.pipes / 2, '#c3c8c8'))])],
    black: [merge(black), far([flat(0.07, 1.42, 0.07, 0, 0.36, 0, DARK), flat(0.06, 0.06, b, 0, 1.1, b / 2, '#6a5a4c'), ...[0.3, 0.62].map((y) => flat(0.02, 0.025, b, 0, y, b / 2, DARK))])],
  };
}
/** 그물, 구멍 철판, 멀리서 본 부챗살: 그림 한 장짜리 면 */
const mask = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const t = canvasTexture(w, h, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; draw(g); }, true); t.colorSpace = THREE.NoColorSpace; return t; };
const nets = {
  chain: () => mask(256, 128, (g) => { g.lineWidth = 2.6; for (let i = -4; i < 12; i++) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + e * 128, 128); g.stroke(); } }),
  punched: () => mask(256, 256, (g) => { g.fillRect(0, 0, 256, 256); g.fillStyle = '#000'; for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { g.beginPath(); g.ellipse(i * 32 + (j % 2) * 16 + 16, j * 16 + 8, 11, 5.4, 0, 0, 7); g.fill(); } }),
  fan: () => mask(256, 128, (g) => { g.lineWidth = 3; for (const c of [92, 212]) for (const r of [22, 38, 55, 72, 88]) { g.beginPath(); g.arc(c, 126, r, Math.PI, Math.PI * 2); g.stroke(); } for (let x = 8; x < 256; x += 13) g.fillRect(x, 0, 2.4, 40); }),
};
const TONE: Record<keyof typeof nets | 'bent', string> = { bent: '#2c6a55', chain: '#6c7370', punched: '#626a70', fan: '#9ea5a7' };
/** 면: [길이 쪽 u, 높이 쪽 v] 로 한 칸을 덮는다 */
const sheet = (len: number, y0: number, y1: number, u: number, v: number) => { const g = new THREE.PlaneGeometry(len, y1 - y0).rotateY(Math.PI / 2).translate(0, (y0 + y1) / 2, len / 2), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * u, q.getY(i) * v); return g; };

/** 쌓은 자연석 하나: 모서리가 뭉툭한 다면체. 크기는 심을 때 바꾼다 */
const rock = (seed: number, detail: number): G3 => {
  const r = (n: number) => { const v = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); }, g = new THREE.IcosahedronGeometry(0.56, detail), a = g.attributes.position, c: number[] = [];
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 0.86 + 0.3 * r(Math.round(x * 31) + Math.round(y * 57) * 3 + Math.round(z * 91) * 7), q = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) / 0.56, 0.62) * 0.5 * k; a.setXYZ(i, q(x), q(y), q(z)); }
  for (let i = 0; i < a.count; i += 3) { const v = 0.8 + 0.4 * r(i + 5); for (let k = 0; k < 3; k++) c.push(0.125 * v, 0.118 * v, 0.104 * v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
};
/** 연석 토막 하나와 그 위의 붉은 시선유도봉. 길이 0.95m 는 어림 */
const block = (color: string): [G3, G3] => {
  const pole: G3[] = [cyl(0.075, 0.1, 0.05, 8, '#17181a', T(0, 0.2, 0)), post(0, 0, 0.2, 0.86, 0.038, '#b51f14', 8), ...[0.5, 0.64, 0.78].map((y) => post(0, 0, y, y + 0.05, 0.0395, '#d8d8d4', 8))];
  const s = new THREE.Shape([new THREE.Vector2(-0.095, 0), new THREE.Vector2(0.095, 0), new THREE.Vector2(0.06, 0.18), new THREE.Vector2(-0.06, 0.18)]), body = new THREE.ExtrudeGeometry(s, { depth: 0.95, bevelEnabled: false }); body.translate(0, 0, -0.475);
  const c = new THREE.Color(color), g = body.index ? body.toNonIndexed() : body, a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return [merge([g, ...pole]), merge([flat(0.16, 0.17, 0.95, 0, 0.085, 0, color), flat(0.07, 0.66, 0.07, 0, 0.53, 0, '#b8301f')])];
};
/** 은색 외팔 가로등: 위로 가늘어지는 기둥과 길 쪽으로 조금 들린 팔. 높이 8.6m 는 어림. 길은 -x 쪽이다 */
const lampPost = (): [G3, G3] => {
  const arm = box(1.9, 0.07, 0.06, SILVER, T(-0.93, 8.55, 0, 0, 0, -0.1)), head = box(0.62, 0.07, 0.24, '#b9bfc2', T(-2.05, 8.68, 0, 0, 0, -0.06));
  return [merge([cyl(0.065, 0.12, 8.9, 8, SILVER, T(0, 4.15, 0)), flat(0.34, 0.05, 0.34, 0, 0.02, 0, SILVER), arm, head]), merge([cyl(0.06, 0.11, 8.9, 4, SILVER, T(0, 4.15, 0)), arm, head])];
};
/** 싯계교 양 끝의 돌: 난간 쪽이 높고 바깥으로 S 자로 낮아진다. 글자판은 빈 검은 판으로만 둔다 */
const endStone = (): G3 => {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 1.3); s.lineTo(0.62, 1.22); s.bezierCurveTo(1.0, 1.15, 0.85, 0.55, 1.3, 0.42); s.lineTo(1.72, 0.36); s.lineTo(1.72, 0); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false, curveSegments: 6 }), g = e.index ? e.toNonIndexed() : e, a = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color('#b9bab6'); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  // 옆면이 길과 나란하도록 돌린다: 길이 방향이 -z(난간 바깥)
  g.rotateY(Math.PI / 2).translate(-0.21, 0, 0); return merge([g, ...[-0.222, 0.222].map((x) => flat(0.02, 0.36, 0.44, x, 0.86, -0.34, '#202224'))]);
};

const ALL: SideDef[] = [...pairsSide(openSide([...SAE_SIDE, ...MID_SIDE, ...PASS_SIDE, ...SEAM_SIDE, ...LAND_SIDE, ...SAE_GUARDS, ...SOUTH_SIDE, ...YEONG_SIDE, ...TAIL_SIDE, ...LEVEE_SIDE, ...YARDS_SIDE], saejae.paths!)), ...MOUTH_SIDE, ...PAIRS_SIDE, ...MARKS_SIDE];
/** 작물 윗면의 높이(m) */
const FIELD_LIFT: Record<string, number> = { plough: 0.16, stubble: 0.18, /* 인삼밭 차광막의 높이(어림) */ shade: 1.55, shadeB: 1.55, shadeW: 1.55, mulch: 0.2 };
/** 줄지어 심은 밭은 world/crops.ts 가 심는다. 자리와 폭은 자료 그대로 쓰고 작물과 색만 고른다. herb 는 69번 오른쪽의 낮고 가는 풀 같은 작물(무슨 작물인지는 모른다)이라 푸른 벼를 낮춰 쓴다 */
const SOWN: Partial<Record<string, CropSpec>> = { leafy: { look: 'cabbage' }, herb: { look: 'rice', tall: 0.5, tone: [2.5, 2, 1.5] }, /* 성긴 이랑(71·75번) */ sparse: { look: 'cabbage', tall: 0.6, tone: [1.9, 1.15, 0.8] }, beans: { look: 'soy', tone: [1.5, 1.05, 0.9] }, soy: { look: 'soy' }, /* 여름의 푸른 논(55km 뒤). 0~56km 의 green 과 같은 색 */ sept: { look: 'rice', tone: [0.56, 0.66, 0.52] }, rice: { look: 'ripe', tall: 0.85, tone: [0.92, 0.88, 1.5] }, /* 9월의 덜 익은 논(132·133·137번) */ green: { look: 'rice', tone: [1.08, 0.80, 0.70] }, /* 더 누렇게 익은 논(70번) */ ripe: { look: 'ripe', tone: [1.32, 1.04, 2.1] } };
const runs = (base: number, pick: (look: string) => CropSpec | undefined): CropRun[] => ALL.flatMap((q) => { const c = q.kind === 'field' ? pick(q.look ?? 'plough') : undefined; if (!c || q.kind !== 'field') return []; const v = Math.abs(Math.sin(q.from * 12.9898 + q.off * 78.233) * 43758.5453) % 1, u = (v * 7.3) % 1, m = q.tone ?? c.tone ?? [1, 1, 1]; /* 조각마다 밝기와 누런빛을 조금씩 달리한다 */ return [{ ...c, tone: [m[0] * (0.86 + 0.2 * v + 0.12 * u), m[1] * (0.88 + 0.2 * v), m[2] * (0.88 + 0.2 * v)], lean: q.lean, from: q.from - base, to: q.to - base, lat: [q.side * q.off, q.side * (q.off + q.w)] as [number, number], ...(q.quad ? { quad: q.quad } : {}) }]; });
export const cropRuns = (base: number) => runs(base, (look) => SOWN[look]);
/** 갈아 놓은 밭과 벤 논: 심지는 않고, 풀과 떨기가 자라지 않게 자리만 알려 준다 */
export const tilledRuns = (base: number) => runs(base, (look) => (SOWN[look] ? undefined : { look: 'soy' }));
const CH = 160;
export async function buildSaeSide(pace: Pace, field: TerrainField, base: number, t: Tier, land?: (x: number, z: number) => number | undefined) {
  const lie = (x: number, z: number) => { const h = field.height(x, z); return Math.max(h, land?.(x, z) ?? h); }; // 줄과 띠도 바닥(wayside.ts)처럼 그려진 땅 위에 얹는다
  if (pace.due) await pace.rest(); const group = new THREE.Group(), { route } = field, list = ALL.filter((q) => !(q.kind === 'field' && SOWN[q.look ?? ''])).map((q): SideDef => ({ ...q, from: q.from - base, to: q.to - base })).filter((q) => q.to > 1 && q.from < route.length - 1).map((q): SideDef => ({ ...q, from: Math.max(0, q.from), to: Math.min(route.length, q.to) }));
  if (pace.due) await pace.rest(); const idle = { group, detail(_: number) {}, update(_x: number, _z: number, _yaw: number, _fov: number) {} }; if (!list.length) return idle;
  if (pace.due) await pace.rest(); const O = route.at((list[0].from + list[0].to) / 2), D = t.name === 'high' ? 1 : 0.6, all: Scatter[] = []; group.position.set(O.x, O.y, O.z);
  if (pace.due) await pace.rest(); const paint = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }), 0.55), scat = (g: G3[][], m: THREE.Material, far: number[], cast = 1) => { const s = new Scatter(g, m, far.map((d) => d * D), { cast, wide: 20 }); all.push(s); return s; };
  if (pace.due) await pace.rest(); const edge = (s: number, side: number) => (side < 0 ? route.edge(s)[0] : route.edge(s)[1]), latOf = (q: { side?: number; off?: number; lat?: number }, s: number) => q.lat ?? edge(s, q.side!) + q.side! * (q.off ?? 0.42);
  /** 평평한 길섶과 다리 위는 길 높이, 그 밖은 땅 높이 */
  if (pace.due) await pace.rest(); const high = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < field.flat(s, l) - 0.05 || route.isBridge(s) ? p.y - 0.03 : Math.max(field.height(p.x, p.z), field.water - 0.3); };
  if (pace.due) await pace.rest(); const V = (s: number, l: number, up = 0) => { const p = route.offset(s, l); return new THREE.Vector3(p.x - O.x, high(s, l) - O.y + up, p.z - O.z); };
  if (pace.due) await pace.rest(); const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  /** z 는 A 에서 B 로(칸 길이에 맞춰 늘린다), x 는 길 바깥쪽. 비탈에서도 기둥은 곧게 선다 */
  if (pace.due) await pace.rest(); const place = (A: THREE.Vector3, B: THREE.Vector3, len: number) => { Z.subVectors(B, A).divideScalar(len); X.set(Z.x, 0, Z.z).normalize().set(X.z, 0, -X.x); return M.makeBasis(X, Y, Z).setPosition(A); };
  /** line 을 적은 난간과 전봇대: [거리, 옆 거리] 줄 위의 자리(길과 나란하지 않아도 된다) */
  const along = (L: [number, number][]) => { const P = L.map(([s, l]) => { const p = route.offset(s - base, l); return [p.x, p.z]; }), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { len: D[D.length - 1], at: (d: number, up = 0) => { let i = 1; while (i < P.length - 1 && D[i] < d) i++; const u = (d - D[i - 1]) / (D[i] - D[i - 1]), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, s = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * u - base, l = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u; return new THREE.Vector3(x - O.x, high(s, l) - O.y + up, z - O.z); } }; };
  if (pace.due) await pace.rest(); const jitter = (s: number, k = 0) => { const v = Math.sin((s + base) * 12.9898 + k * 78.2) * 43758.5453; return v - Math.floor(v); };

  // --- 울타리와 난간 ---
  if (pace.due) await pace.rest(); const kinds = Object.keys(LEN) as Bay[], S = solids(), K = Object.fromEntries(kinds.map((k, i) => [k, i])) as Record<Bay, number>;
  if (pace.due) await pace.rest(); const bays = scat(kinds.map((k) => S[k]), paint, [30, 420]), net = (k: keyof typeof nets, g: G3[], far: number[], rough = 0.7) => scat([g], new THREE.MeshStandardMaterial({ color: TONE[k], alphaMap: nets[k](), side: THREE.DoubleSide, alphaTest: 0.02, alphaToCoverage: true, roughness: rough, metalness: 0 }), far, 0);
  if (pace.due) await pace.rest(); const none = new THREE.BufferGeometry(); none.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); none.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); none.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  if (pace.due) await pace.rest(); const mesh = net('chain', [sheet(LEN.chain, 0.06, 1.12, 9, 4)], [180]), greenNet = scat([[sheet(LEN.bent, 0.05, 2.1, 9, 7)]], new THREE.MeshStandardMaterial({ color: TONE.bent, alphaMap: nets.chain(), side: THREE.DoubleSide, alphaTest: 0.02, alphaToCoverage: true, roughness: 0.8, metalness: 0 }), [260], 0), plate = net('punched', [sheet(LEN.punched - 0.1, 0.12, 1.08, 6, 3)], [320], 0.55), fanSheet = net('fan', [none, sheet(LEN.fan, 0.17, 1.0, 1, 1)], [30, 320]);
  if (pace.due) await pace.rest(); const hung = scat([[sheet(LEN.drape, 0.2, 9.4, 26, 40).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.36, 0, 0, 0))]], new THREE.MeshStandardMaterial({ color: '#3f8f7c', alphaMap: nets.chain(), side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.9, metalness: 0 }), [260], 0);
  if (pace.due) await pace.rest(); const loose = net('chain', [sheet(LEN.chain, 0.06, 1.12, 2.4, 1.1)], [180]); // 그물눈이 큰 철망(look: 'loose')
  if (pace.due) await pace.rest(); const haze = net('chain', [sheet(LEN.glare, 0.74, 1.12, 24, 2.4)], [160]);
  if (pace.due) await pace.rest(); const wave = scat([[flat(0.05, 0.31, 2, 0, 0.56, 1, STEEL)]], paint, [260]), stake = scat([[post(0, 0, -0.3, 0.74, 0.055, STEEL, 8)]], paint, [120]);
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind in LEN) {
    const kind = q.kind as Bay, run = q.line && along(q.line), span = run ? run.len : q.to - q.from, n = Math.max(1, Math.round(span / LEN[kind])), d = span / n;
    for (let i = 0; i < n; i++) {
      const s = q.from + i * d, e = s + d; if (!run && kind !== 'fan' && !PASS_OVER.includes(kind) && !(q.up && (kind === 'three' || kind === 'black' || kind === 'pipes' || kind === 'beam')) && (route.isBridge(s) || route.isBridge(e))) continue;
      const [a, b] = q.side! < 0 ? [s, e] : [e, s], A = run ? run.at(a - q.from, q.up) : V(a, latOf(q, a), q.up), B = run ? run.at(b - q.from, q.up) : V(b, latOf(q, b), q.up), m = place(A, B, LEN[kind]).scale(X.set(1, kind === 'sheet' || kind === 'slat' ? q.h! : q.h && kind === 'chain' ? q.h / 1.16 : 1, 1)), v = kind === 'logs' ? 0.72 + jitter(s) * 0.5 : 0.92 + jitter(s) * 0.12, c = q.tone ?? [1, 1, 1];
      bays.add(K[kind], m, v * c[0], v * c[1], v * c[2]); if (kind === 'glare') haze.add(0, m, v); if (kind === 'drape') hung.add(0, m, v); if (kind === 'chain') (q.look === 'loose' ? loose : mesh).add(0, m, v * c[0], v * c[1], v * c[2]); if (kind === 'bent') greenNet.add(0, m, v); if (kind === 'punched') plate.add(0, m, v); if (kind === 'fan') fanSheet.add(0, m, v);
      if (q.guard) { const o = q.side! * 0.24, C = V(a, latOf(q, a) + o), E = V(b, latOf(q, b) + o); wave.add(0, place(C, E, 2), 0.95); if (i % 2 === 0) stake.add(0, place(C, E, 2), 0.9); }
    }
  }
  // --- 토막 연석과 시선유도봉, 가로등, 다리 끝의 돌 ---
  if (pace.due) await pace.rest(); const YB = [block('#c79a06'), block('#1f2123')], blocks = scat(YB, paint, [26, 260]), lamps = scat([lampPost()], paint, [90, 900]), stones = scat([[endStone()]], paint, [300]), flexes = scat([[merge([cyl(0.09, 0.1, 0.05, 8, '#17181a', T(0, 0.03, 0)), post(0, 0, 0, 0.75, 0.04, '#d2481c', 8), ...[0.42, 0.58].map((y) => post(0, 0, y, y + 0.07, 0.042, '#dedcd6', 8))])]], paint, [160]), cones = scat([[thuja(), thuja(true)], [topiary(), topiary(true)]], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), [30, 320]), lumps = scat([[flat(1, 1, 1, 0, 0.5, 0.5, '#ffffff')]], paint, [320]), rolls = scat([[bale(20), bale(9)], [new THREE.TorusGeometry(0.56, 0.26, 7, 14).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.56, 0.26, 4, 8).rotateX(Math.PI / 2)].map(white)], paint, [60, 420]), studs = scat([[merge([cyl(0.09, 0.1, 0.05, 8, '#17181a', T(0, 0.03, 0)), post(0, 0, 0, 0.72, 0.042, '#1b1c1e', 8), ...[0.34, 0.5, 0.64].map((y) => post(0, 0, y, y + 0.06, 0.044, '#d8d8d4', 8))])]], paint, [160]);
  if (pace.due) await pace.rest(); for (const q of list) { if (pace.due) await pace.rest(); 
    if (q.kind === 'blocks') for (let s = q.from, i = 0; s < q.to; s += q.gap!, i++) { const l = q.side! < 0 ? -(-edge(s, -1) - q.off!) : edge(s, 1) - q.off!, A = V(s, l), B = V(Math.min(route.length, s + 1), l); blocks.add(i % 2, place(A, B, A.distanceTo(B) || 1), 0.9 + jitter(s) * 0.2); }
    if (q.kind === 'lamps') for (let s = q.from; s < q.to; s += q.gap!) { const l = latOf(q, s), A = V(s, l), B = V(s + q.side! * -1, l); const c = q.tone ?? [1, 1, 1]; lamps.add(0, place(A, B, A.distanceTo(B) || 1), c[0], c[1], c[2]); }
    if (q.kind === 'thuja') for (let s = q.from; s < q.to; s += q.gap!) { const h = q.h! * (0.86 + jitter(s) * 0.26); cones.add(q.look === 'round' ? 1 : 0, M.makeRotationY(jitter(s, 3) * 6.28).scale(X.set(h, h, h)).setPosition(V(s, latOf(q, s))), 0.85 + jitter(s, 5) * 0.3); }
    if (q.kind === 'flex') for (let s = q.from; s < q.to; s += q.gap!) flexes.add(0, M.makeTranslation(V(s, latOf(q, s))), 0.9 + jitter(s) * 0.15);
    // 둥근 곤포(bale)와 물 위의 고리 콘크리트(ring). ring 의 up 은 노선에서 잰 물 높이
    if (q.kind === 'lumps' && q.look) { const c = q.tone!, k = q.look === 'ring' ? 1 : 0, at = (s: number) => latOf(q, s) + (q.lat2 === undefined ? 0 : ((q.lat2 - q.lat!) * (s - q.from)) / (q.to - q.from)); for (let s = q.from; s < q.to; s += q.gap!) { const A = V(s, at(s) + (k ? (jitter(s, 2) - 0.5) * 0.5 : 0)), v = 0.82 + jitter(s) * 0.3; if (k) A.y = route.at(s).y - O.y + q.up! + (jitter(s, 3) - 0.5) * 0.2; const m = place(A, V(Math.min(route.length, s + 1), at(s)).setY(A.y), 1).multiply(new THREE.Matrix4().makeRotationY((jitter(s, 5) - 0.5) * 0.3)).scale(X.set(q.w!, q.h!, q.w!)); rolls.add(k, m, c[0] * v, c[1] * v, c[2] * v); } }
    else if (q.kind === 'lumps') { const c = q.tone!, end = q.to - q.w!, at = (s: number) => latOf(q, s) + (q.lat2 === undefined ? 0 : ((q.lat2 - q.lat!) * (s - q.from)) / (q.to - q.from)); for (let s = q.from; s < end; s += q.gap!) { const v = 0.75 + jitter(s) * 0.4; lumps.add(0, place(V(s, at(s)), V(s + q.w!, at(s + q.w!)), 1).scale(X.set(0.28, q.h!, 1)), c[0] * v, c[1] * v, c[2] * v); } }
    if (q.kind === 'studs') for (let s = q.from; s < q.to; s += q.gap!) { const l = latOf(q, s), A = V(s, l), B = V(Math.min(route.length, s + 1), l); studs.add(0, place(A, B, A.distanceTo(B) || 1), 0.9 + jitter(s) * 0.15); }
    if (q.kind === 'column') { const A = V(q.from, q.side! * q.off!), B = V(q.from + 1, q.side! * q.off!), g = merge(q.look === 'stone' ? /* 40.2km 섬의 표지석: 어두운 바탕돌 위에 세운 밝은 돌기둥, 글자는 비운다 */ [cyl(q.w! * 0.8, q.w!, 0.9, 9, '#5a5750', T(0, 0.35, 0)), cyl(q.w! * 0.42, q.w! * 0.52, q.h! - 0.8, 11, '#aaa79e', T(0, q.h! / 2 + 0.35, 0)), cyl(q.w! * 0.2, q.w! * 0.42, q.w! * 0.35, 11, '#b1aea5', T(0, q.h! + 0.12 * q.w!, 0))] : [cyl(q.w! / 2, q.w! / 2, q.h! + 0.6, 24, '#8b867c', T(0, q.h! / 2 - 0.3, 0)), flat(8.5, 1.1, 2, 0, q.h! + 0.5, 0, '#8b867c')]), m = new THREE.Mesh(g, paint); m.applyMatrix4(place(A, B, 1)); m.castShadow = m.receiveShadow = true; group.add(m); }
    if (q.kind === 'stone') for (const side of [-1, 1]) for (const [s, e] of [[q.from, 1], [q.to, -1]]) { const l = edge(s, side) + side * 0.42, A = V(s, l, 0.12), B = V(s + e, l, 0.12); stones.add(0, place(A, B, A.distanceTo(B) || 1), 1); }
  }
  // --- 하나만 서는 것: x 는 길 오른쪽, z 는 달려오는 쪽 ---
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'mast' || q.kind === 'slow' || q.kind === 'lane' || q.kind === 'bend') {
    const A = V(q.from + 1, q.lat!), m = place(A, V(q.from, q.lat!), 1).clone(), put1 = (g: G3, mat: THREE.Material) => { const o = new THREE.Mesh(g, mat); o.applyMatrix4(m); o.castShadow = o.receiveShadow = true; group.add(o); };
    // 20번: 은색 기둥, 길 위로 뻗은 팔 끝의 둥근 카메라와 총 모양 카메라, 팔에 매단 노란 판, 기둥 가운데의 파란 함. 노란 판의 글자는 읽히지 않아 비운다
    if (q.kind === 'mast') put1(merge([post(0, 0, 0, 7, 0.065, '#b9bfc2', 10), flat(0.2, 2.4, 0.2, 0, 1.2, 0, '#8e9599'), cyl(0.13, 0.24, 0.16, 10, '#b9bfc2', T(0, 0.08, 0)), box(3.9, 0.07, 0.07, '#b9bfc2', T(-1.95, 6.4, 0, 0, 0, -0.02)), box(0.9, 0.05, 0.05, '#b9bfc2', T(-0.4, 6.2, 0, 0, 0, -0.45)), flat(0.5, 0.95, 0.28, 0, 2.9, 0.06, '#1f4a80'), flat(0.2, 0.4, 0.16, 0.2, 2.1, 0.05, '#c9cecf'), flat(0.75, 0.24, 0.03, -2, 6.2, 0.04, '#d8b81e'),
      post(-3.85, 0, 6.45, 7.15, 0.025, '#b9bfc2'), flat(0.36, 0.04, 0.04, -4, 7.13, 0, '#b9bfc2'), cyl(0.11, 0.11, 0.24, 10, '#dfe2e2', T(-4.15, 6.95, 0)), cyl(0.1, 0.05, 0.14, 10, '#1b1d20', T(-4.15, 6.76, 0)), box(0.16, 0.16, 0.42, '#dfe2e2', T(-3.3, 6.6, 0.1, 0.15)), flat(0.1, 0.1, 0.02, -3.3, 6.56, 0.32, '#1b1d20')]), paint);
    // 142번: 파란 네모 안에 자전거와 아래 화살표, 회색 기둥. 153번: 노란 네모의 왼쪽으로 꺾인 화살표. 작은 글자는 읽히지 않아 줄로만 둔다
    else if (q.kind !== 'slow') { const blue = q.kind === 'lane', w = blue ? 0.6 : 0.42, h = blue ? 0.85 : 0.52, y = blue ? 2.1 : 1.35, tex = canvasTexture(256, blue ? 364 : 320, (c) => { const H = blue ? 364 : 320; c.fillStyle = blue ? '#e9ecee' : '#17181a'; c.fillRect(0, 0, 256, H); c.fillStyle = blue ? '#1c4fa3' : '#e2ac14'; c.fillRect(10, 10, 236, H - 20); c.lineJoin = 'miter';
      if (blue) { c.strokeStyle = c.fillStyle = '#eef0f0'; c.lineWidth = 9; for (const x of [84, 172]) { c.beginPath(); c.arc(x, 112, 32, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(84, 112); c.lineTo(112, 62); c.lineTo(158, 62); c.lineTo(126, 112); c.closePath(); c.moveTo(172, 112); c.lineTo(152, 48); c.lineTo(174, 46); c.moveTo(98, 50); c.lineTo(122, 50); c.stroke(); c.fillRect(52, 172, 152, 14); c.fillRect(112, 214, 32, 64); c.beginPath(); c.moveTo(72, 270); c.lineTo(184, 270); c.lineTo(128, 336); c.fill(); }
      else { c.fillStyle = '#17181a'; c.beginPath(); c.moveTo(196, 26); c.lineTo(128, 26); c.lineTo(48, 160); c.lineTo(128, 294); c.lineTo(196, 294); c.lineTo(118, 160); c.fill(); } });
      put1(new THREE.PlaneGeometry(w, h).translate(0, y, 0.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0 })); put1(merge([post(0, 0, -0.8, y + h / 2, 0.035, '#9aa0a2', 8), flat(w, h, 0.02, 0, y, 0.035, '#8d9293')]), paint); }
    // 9번: 뒤에서 받친 노란 입간판
    else { const w = 0.84, h = 1.75, tex = canvasTexture(256, 512, (c) => { c.fillStyle = '#d9d467'; c.fillRect(0, 0, 256, 512); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#b3261e'; c.font = `700 62px ${FONT}`; c.fillText('절대감속', 128, 70, 236); c.beginPath(); c.arc(128, 248, 96, 0, 7); c.fill(); c.fillStyle = '#f1f0ea'; c.beginPath(); c.arc(128, 248, 70, 0, 7); c.fill(); c.fillStyle = '#1c2440'; c.font = `700 88px ${FONT}`; c.fillText('30', 128, 254); c.fillStyle = '#17181a'; c.font = `700 78px ${FONT}`; c.fillText('천천히', 128, 432, 236); });
      put1(new THREE.PlaneGeometry(w, h).translate(0, 0.22 + h / 2, 0.03), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0 }));
      put1(merge([flat(w + 0.04, h + 0.04, 0.03, 0, 0.22 + h / 2, 0, '#8d9293'), ...[-0.38, 0.38].flatMap((x) => [post(x, -0.02, 0, 2, 0.02, STEEL), box(0.03, 1.7, 0.03, STEEL, T(x, 0.78, -0.42, 0.5))])]), paint); }
  }
  // --- 돌담: 큰 자연석을 두세 단으로 어긋나게 쌓는다 ---
  if (pace.due) await pace.rest(); const rocks = scat([0, 1, 2].map((k) => [rock(k, 1), rock(k, 0)]), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }), 1.2), [24, 200]);
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'rocks') for (let y = 0, row = 0, big = q.look === 'stone' ? 1.45 : 1; y < q.h! - 0.1; row++) { const h = q.h! / Math.max(1, Math.round(q.h! / (0.42 * big * big))); for (let s = q.from + (row % 2) * 0.45; s < q.to;) {
    const w = (0.65 + jitter(s, row) * 0.6) * (big > 1 ? 1.12 : 1), l = latOf(q, s) + q.side! * row * 0.16, A = V(s, l), B = V(Math.min(route.length, s + 1), l), m = place(A, B, A.distanceTo(B) || 1).multiply(new THREE.Matrix4().makeRotationY((jitter(s, 4 + row) - 0.5) * 0.5)).scale(X.set(0.75 * big, h * (1.08 + jitter(s, 8) * 0.3), w * 1.05)); m.elements[13] += y + h * 0.4; const v = 0.8 + jitter(s, 9 + row) * 0.55; const c = q.tone ?? [1, 1, 1]; rocks.add(Math.floor(jitter(s, 7) * 2.99), m, v * c[0], v * c[1], v * c[2]); s += w; } y += h; }
  // --- 전봇대와 전깃줄: 콘크리트 기둥, 밑동의 노랑·검정 띠, 가로대 둘 ---
  if (pace.due) await pace.rest(); const bands = Array.from({ length: 6 }, (_, k) => cyl(0.186 - k * 0.002, 0.188 - k * 0.002, 0.24, 8, k % 2 ? '#c9a92e' : '#35362f', T(0, 0.8 + k * 0.24, 0))), tall = [cyl(0.11, 0.19, 10.6, 8, '#a29e94', T(0, 5, 0)), flat(0.09, 0.09, 1.7, 0, 9.9, 0, '#6e706f'), flat(0.08, 0.08, 1.3, 0, 9.1, 0, '#6e706f')];
  if (pace.due) await pace.rest(); const pole = scat([[merge([...tall, ...bands]), merge([cyl(0.11, 0.19, 10.6, 4, '#a29e94', T(0, 5, 0)), flat(0.09, 0.09, 1.7, 0, 9.9, 0, '#6e706f')])], [merge(tall), merge([cyl(0.11, 0.19, 10.6, 4, '#a29e94', T(0, 5, 0)), flat(0.09, 0.09, 1.7, 0, 9.9, 0, '#6e706f')])]], paint, [80, 900]), wire: number[] = [];
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'poles') { let old: THREE.Vector3[] | null = null; const spots = q.line?.map(([s, l]) => [s - base, l]) ?? Array.from({ length: Math.max(1, Math.ceil((q.to - q.from) / q.gap! - 1e-9)) }, (_, i) => { const s = q.from + i * q.gap!; return [s, latOf(q, s)]; }); for (const [i, [s, l]] of spots.entries()) {
    const A = V(s, l), next = q.line && (spots[i + 1] ?? spots[i - 1]), sgn = spots[i + 1] ? 1 : -1, B = next ? A.clone().add(V(next[0], next[1]).sub(A).multiplyScalar(sgn)) : V(Math.min(route.length, s + 1), l), F = B.clone().sub(A).setY(0).normalize(), top = [-0.75, 0, 0.75, 0.2].map((o, i) => new THREE.Vector3(A.x - F.z * o, A.y + (i < 3 ? 10 : 7.4), A.z + F.x * o)), m = new THREE.Matrix4().makeRotationY(Math.atan2(F.x, F.z) + Math.PI / 2).setPosition(A); pole.add(q.look === 'plain' ? 1 : 0, m, 0.95 + jitter(s) * 0.1);
    if (old) for (let k = 0; k < 4; k++) for (let e = 0; e < 8; e++) for (const t of [e / 8, (e + 1) / 8]) { const c = old[k].clone().lerp(top[k], t); wire.push(c.x, c.y - 3 * t * (1 - t), c.z); } old = top; } }
  if (pace.due) await pace.rest(); if (wire.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a3d40', transparent: true, opacity: 0.75 }))); }
  if (pace.due) await pace.rest(); for (const s of all) s.build(group);

  // --- 띠: 콘크리트 턱, 수로, 낙엽, 갈아 놓은 밭 ---
  if (pace.due) await pace.rest(); const strips = new Map<string, G3[]>(), put = (k: string, s: number, g: G3) => { const key = `${k}|${Math.floor(s / CH)}`; strips.set(key, [...(strips.get(key) ?? []), g]); };
  // --- 노면 그림: 색 띠, 빗금, 줄무늬 과속방지턱, 글자. 색은 정점에 적는다 ---
  if (pace.due) await pace.rest(); const ink = (s: number, l: number, up = 0) => V(s, l, (Math.abs(l) < field.flat(s, l) - 0.05 || route.isBridge(s) ? 0.066 : 0.14) + up), WHITE: [number, number, number] = [0.6, 0.59, 0.55], AMBER: [number, number, number] = [0.60, 0.38, 0.05];
  if (pace.due) await pace.rest(); const quads = (list: { p: THREE.Vector3[]; c: [number, number, number]; cs?: [number, number, number][] }[]) => { const pos: number[] = [], col: number[] = []; for (const { p, c, cs } of list) for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(p[i].x, p[i].y, p[i].z); col.push(...(cs?.[i] ?? c)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'band' || q.kind === 'hatch' || q.kind === 'hump') {
    const w = q.w!, L = q.lat!, lay = (s: number, l: number, up = 0) => ink(s, l, up + (q.up ?? 0)), out: { p: THREE.Vector3[]; c: [number, number, number]; cs?: [number, number, number][] }[] = [];
    // worn: 앞뒤 끝이 바퀴에 닳아 들쭉날쭉한 칠. 끝 0.8m 를 폭 0.13m 남짓한 가닥으로 나눠 길이와 밝기를 달리하고, 끝으로 갈수록 노면 색으로 옅어진다
    if (q.kind === 'band' && q.look === 'worn') { const c = q.tone ?? WHITE, D = Math.min(0.8, (q.to - q.from) / 4), n = Math.max(1, Math.round(w / 0.13)), m = Math.max(1, Math.round((q.to - q.from - 2 * D) / 3)), at = (l: number) => L - w / 2 + w * l; for (let i = 0; i < m; i++) { const a = q.from + D + ((q.to - q.from - 2 * D) * i) / m, b = q.from + D + ((q.to - q.from - 2 * D) * (i + 1)) / m; out.push({ p: [lay(a, at(0)), lay(a, at(1)), lay(b, at(0)), lay(b, at(1))], c }); }
      for (const [z, e] of [[q.from + D, -1], [q.to - D, 1]]) for (let i = 0; i < n; i++) { const wheel = Math.abs(Math.abs(at((i + 0.5) / n)) % 3.2 - 1.6) < 0.5 ? 0.45 : 1, r = D * wheel * (0.45 + 0.35 * jitter(z + i, 31) + 0.2 * Math.sin(i * 0.7 + z)), v = 0.22 + 0.12 * jitter(z + i, 32), f = c.map((x) => x * 0.2 + 0.115) as [number, number, number], k = c.map((x) => x * v + 0.11) as [number, number, number], [a, b] = e > 0 ? [z, z + r] : [z - r, z]; out.push({ p: [lay(a, at(i / n)), lay(a, at((i + 1) / n)), lay(b, at(i / n)), lay(b, at((i + 1) / n))], c, cs: e > 0 ? [c, c, f, k] : [k, f, c, c] }); } }
    // soft: 가장자리가 바탕(edge)으로 흐려지는 덧댄 자리. 테두리 0.45m 안에서 색이 옮겨 간다
    else if (q.kind === 'band' && q.look === 'soft') { const c = q.tone ?? WHITE, o = q.edge ?? c, E = 0.45, S = [q.from, q.from + 2 * E, q.to - 2 * E, q.to], R = [L - w / 2, L - w / 2 + E, L + w / 2 - E, L + w / 2], hue = (i: number, j: number) => (i % 3 && j % 3 ? c : o); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push({ p: [lay(S[i], R[j]), lay(S[i], R[j + 1]), lay(S[i + 1], R[j]), lay(S[i + 1], R[j + 1])], c, cs: [hue(i, j), hue(i, j + 1), hue(i + 1, j), hue(i + 1, j + 1)] }); }
    else if (q.kind === 'band') { const c = q.tone ?? WHITE, n = Math.max(1, Math.round((q.to - q.from) / 3)), end = q.lat2 ?? L; for (let i = 0; i < n; i++) { const a = q.from + ((q.to - q.from) * i) / n, b = q.from + ((q.to - q.from) * (i + 1)) / n, la = L + ((end - L) * i) / n, lb = L + ((end - L) * (i + 1)) / n; out.push({ p: [lay(a, la - w / 2), lay(a, la + w / 2), lay(b, lb - w / 2), lay(b, lb + w / 2)], c }); } }
    // 빗금: vee 는 가운데가 앞으로 꺾인 갈매기 꼴(25번)
    if (q.kind === 'hatch') { const c = q.tone ?? AMBER, t = 0.5, d = q.vee ? w * 0.6 : w * 1.1; for (let s = q.from; s + d + t < q.to; s += q.gap!) for (const [l0, l1, s0, s1] of q.vee ? [[L - w / 2, L, s, s + d], [L, L + w / 2, s + d, s]] : [q.side === 1 ? [L - w / 2, L + w / 2, s, s + d] : [L - w / 2, L + w / 2, s + d, s]]) for (let i = 0; i < 4; i++) { /* 넓은 빗금이 노면에 잠기지 않게 넷으로 나눠 얹는다 */ const u = (k: number) => [s0 + ((s1 - s0) * k) / 4, l0 + ((l1 - l0) * k) / 4], [a, la] = u(i), [b, lb] = u(i + 1); out.push({ p: [lay(a, la), lay(b, lb), lay(a + t, la), lay(b + t, lb)], c }); } }
    // 과속방지턱: 길이 방향 노랑·흰 줄무늬. 가운데가 6cm 높다
    if (q.kind === 'hump') { const n = Math.round(w / 0.5), N = 6; for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) { const l0 = L - w / 2 + (k * w) / n, l1 = l0 + w / n, f = (v: number) => q.from + ((q.to - q.from) * v) / N, y = (v: number) => 0.06 * Math.sin((Math.PI * v) / N); out.push({ p: [lay(f(i), l0, y(i)), lay(f(i), l1, y(i)), lay(f(i + 1), l0, y(i + 1)), lay(f(i + 1), l1, y(i + 1))], c: k % 2 ? WHITE : [0.74, 0.44, 0.03] }); } }
    if (out.length) put('paint', q.from, quads(out));
  }
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'trace') {
    const c = route.offset(q.from, q.lat ?? 0), dir = route.at(q.from), th = (q.turn * Math.PI) / 180, fx = dir.tx * Math.cos(th) - dir.tz * Math.sin(th), fz = dir.tz * Math.cos(th) + dir.tx * Math.sin(th), pts = new THREE.CatmullRomCurve3(q.xz ? q.xz.map(([x, z]) => new THREE.Vector3(x, 0, z)) : q.pts.map(([f, o]) => new THREE.Vector3(c.x + fx * f - fz * o, 0, c.z + fz * f + fx * o)), false, 'centripetal'), n = Math.max(1, Math.ceil(pts.getLength() / 0.8));
    const path = Array.from({ length: n + 1 }, (_, i): Station => { const p = pts.getPointAt(i / n), d = pts.getTangentAt(i / n), hit = route.nearest(p.x, p.z, 40), on = hit && Math.abs(hit.lateral) < Math.abs(edge(hit.s, Math.sign(hit.lateral) || 1)) + 0.05; return { x: p.x - O.x, y: (on ? route.at(hit.s).y + 0.036 : lie(p.x, p.z) + 0.16) - O.y + (q.up ?? 0), z: p.z - O.z, tx: d.x, tz: d.z }; });
    const w = q.w / 2, h = q.h ?? 0, g = sweep(path, h ? [[-w, -0.3], [-w, h], [w, h], [w, -0.3]] : [[-w, 0], [w, 0]]), t = q.tone ?? WHITE, k = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: k * 3 }, (_, i) => t[i % 3]), 3)); g.computeVertexNormals(); put('paint', q.from, g.toNonIndexed()); // 다른 노면 그림과 한 묶음으로 합칠 수 있게 푼다
  }
  // 보 아래의 흰 여울: pts 는 물마루 줄, run 은 흘러가는 쪽과 거리 [거리, 옆 거리], up 은 노선에서 잰 물 높이
  for (const q of list) if (q.kind === 'foam') {
    // 물마루 줄을 0.8m 마다 잘게 나누고, 흘러내린 길이는 느린 물결로 늘였다 줄인다. 양 끝은 둥글게 줄어 톱니가 서지 않는다
    const P = q.pts.flatMap(([s, l], i): [number, number][] => { if (!i) return [[s, l]]; const [a, b] = q.pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(s - a, l - b) / 0.8)); return Array.from({ length: n }, (_, k) => [a + ((s - a) * (k + 1)) / n, b + ((l - b) * (k + 1)) / n]); });
    const run = P.map(([s, l], i) => (i ? Math.hypot(s - P[i - 1][0], l - P[i - 1][1]) : 0)); for (let i = 1; i < run.length; i++) run[i] += run[i - 1];
    const N = P.length - 1, W = 5, R = Math.hypot(...q.run), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], y = route.at(q.from).y - O.y + q.up!, ease = Math.min(4, run[N] / 3), ph = jitter(q.from, 6) * 6.28;
    P.forEach(([s, l], i) => { const e = Math.min(1, Math.min(run[i], run[N] - run[i]) / ease), k = (1 + 0.16 * Math.sin(run[i] * 0.42 + ph) + 0.08 * Math.sin(run[i] * 1.13 + ph * 2)) * (0.3 + 0.7 * Math.sqrt(e)); for (let j = 0; j <= W; j++) { const u = j / W, p = route.offset(s - base + q.run[0] * u * k, l + q.run[1] * u * k); pos.push(p.x - O.x, y + 0.05 * (1 - u), p.z - O.z); uv.push(run[i] / 5, (u * k * R) / 7); col.push(1, 1, 1, [0.55, 1, 0.85, 0.6, 0.3, 0][j] * Math.min(1, e * 2)); if (i && j) { const a = (i - 1) * (W + 1) + j - 1, b = a + W + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rapids(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.7, metalness: 0, side: THREE.DoubleSide })); m.renderOrder = 9; m.receiveShadow = true; group.add(m);
  }
  // 1번: 붉은 길 위의 흰 글자와 자전거 그림, 오른쪽 네모 무늬
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'words') { const w = q.w!, /** 자전거 그림은 바퀴가 지나는 붉은 갓길에 있어 바닥에 붙인다 */ up = q.look === 'bike' ? -0.03 : 0.012, a = [ink(q.from, q.lat! - w / 2, up), ink(q.from, q.lat! + w / 2, up), ink(q.to, q.lat! - w / 2, up), ink(q.to, q.lat! + w / 2, up)], g = quads([{ p: a, c: [1, 1, 1] }]); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1], 2));
    const tex = q.look === 'bike' ? canvasTexture(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = 'rgba(224,220,212,.9)'; c.lineWidth = 15; for (const x of [58, 198]) { c.beginPath(); c.arc(x, 176, 44, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(58, 176); c.lineTo(104, 92); c.lineTo(176, 92); c.lineTo(126, 176); c.closePath(); c.moveTo(198, 176); c.lineTo(164, 58); c.lineTo(196, 50); c.moveTo(80, 78); c.lineTo(122, 78); c.stroke(); }, true) : canvasTexture(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.fillStyle = c.strokeStyle = 'rgba(214,206,196,.82)'; c.textAlign = 'center'; c.font = '700 118px sans-serif'; c.fillText('국토종주', 256, 120); c.fillText('새재', 256, 250); c.lineWidth = 13; for (const x of [170, 342]) { c.beginPath(); c.arc(x, 430, 56, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(170, 430); c.lineTo(222, 340); c.lineTo(312, 340); c.lineTo(250, 430); c.closePath(); c.moveTo(342, 430); c.lineTo(304, 316); c.lineTo(340, 312); c.stroke(); }, true);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })); m.receiveShadow = true; group.add(m); }
  // --- 다리 밑 들보(16번): 다리 방향(노선을 가로지르는 쪽)의 강판 들보와 사이 가로보 ---
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'girders') { const g: G3[] = [], span = q.w!, y = q.h!; for (let z = 0; z <= q.to - q.from; z += q.gap!) { g.push(flat(span, 0.8, 0.05, 0, y, z, '#37352f'), flat(span, 0.05, 0.34, 0, y - 0.4, z, '#403e37')); for (let x = -span / 2 + 1; x < span / 2; x += 2.5) g.push(flat(0.05, 0.74, 0.22, x, y, z, '#403e37')); } for (let x = -span / 2 + 2; x < span / 2; x += 5) g.push(flat(0.14, 0.3, q.to - q.from, x, y + 0.08, (q.to - q.from) / 2, '#312f2a')); const A = V(q.from, q.lat ?? 0), B = V(q.from + 1, q.lat ?? 0); A.y = B.y = route.at(q.from).y - O.y; const m = new THREE.Mesh(merge(g), paint); m.applyMatrix4(place(A, B, A.distanceTo(B))); m.castShadow = m.receiveShadow = true; group.add(m); }
  // 인삼밭 해가림: 밭의 테두리로 줄을 자르고, 3m 마다 땅을 따라 막 한 폭과 말뚝 둘을 놓는다. 막의 가장자리는 검은 띠
  if (pace.due) await pace.rest(); for (const q of list) if (q.kind === 'shades') {
    const P = q.poly, L = Math.hypot(...q.row), dx = q.row[0] / L, dz = q.row[1] / L, w = q.gap * 0.34, t = q.tone ?? [0.03, 0.2, 0.165], K: [number, number, number] = [0.018, 0.02, 0.021], off = P.map(([x, z]) => -x * dz + z * dx), cloth: { p: THREE.Vector3[]; c: [number, number, number] }[] = [], posts: G3[] = [];
    const at = (x: number, z: number, h: number) => new THREE.Vector3(x - O.x, lie(x, z) - O.y + h, z - O.z);
    for (let v = Math.min(...off) + q.gap / 2, r = 0; v < Math.max(...off); v += q.gap, r++) {
      const cut = P.flatMap(([x, z], i): number[] => { const j = (i + 1) % P.length, a = off[i] - v, b = off[j] - v; if (a * b >= 0) return []; const k = a / (a - b); return [(x + (P[j][0] - x) * k) * dx + (z + (P[j][1] - z) * k) * dz]; }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) {
        const n = Math.max(1, Math.round((cut[i + 1] - cut[i]) / 3)), pt = (k: number, u: number) => { const s = cut[i] + ((cut[i + 1] - cut[i]) * k) / n, o = v + w * u, x = s * dx - o * dz, z = s * dz + o * dx; return at(x, z, q.h * (0.81 + 0.19 * u) + 0.05 * Math.sin(r * 2.3 + k * 1.7)); };
        for (let k = 0; k <= n; k++) for (const u of [-0.96, 0.96]) { const p = pt(k, u), h = q.h * (0.81 + 0.19 * u); posts.push(flat(0.05, h + 0.2, 0.05, p.x, p.y - h / 2 - 0.1, p.z, '#5b5a50')); }
        for (let k = 0; k < n; k++) for (const [a, b, dark] of [[-1, -0.78, 1], [-0.78, 0.8, 0], [0.8, 1, 1]]) { const m = 0.8 + 0.4 * jitter(r * 7 + k, 5); cloth.push({ p: [pt(k, a), pt(k, b), pt(k + 1, a), pt(k + 1, b)], c: dark ? K : [t[0] * m, t[1] * m, t[2] * m] }); }
      }
    }
    for (let i = 1; i < (q.skirt?.length ?? 0); i++) { const [a, b] = [q.skirt![i - 1], q.skirt![i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), g = (k: number, h: number) => at(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, h); for (let k = 0; k < n; k++) cloth.push({ p: [g(k, 0.05), g(k, q.h * 0.72), g(k + 1, 0.05), g(k + 1, q.h * 0.72)], c: K }); }
    put('cloth', q.from, quads(cloth)); put('fpost', q.from, merge(posts));
  }
  if (pace.due) await pace.rest(); const line = (a: number, b: number, lat: (s: number) => number): Station[] => { const n = Math.max(1, Math.round((b - a) / 3)); return Array.from({ length: n + 1 }, (_, i) => { const s = a + ((b - a) * i) / n, l = lat(s), p = route.offset(s, l); return { ...p, x: p.x - O.x, y: high(s, l) - O.y, z: p.z - O.z }; }); };
  if (pace.due) await pace.rest(); for (const q of list) for (let a = q.from; a < q.to - 0.01;) {
    const b = Math.min(q.to, (Math.floor(a / CH + 1e-6) + 1) * CH), e = q.side ?? 1;
    // 벽: look 은 concrete 민콘크리트, form 네모 거푸집 줄과 세로 물때가 있는 높은 옹벽(231번), stone 돌 무늬를 찍은 콘크리트(43·47번), moss 이끼 낀 옛 벽(44~46번), block 가로로 줄지은 거친 블록(122·183번). tone 은 concrete 와 block 에만 먹는다
    if (q.kind === 'wall') { const h = q.h!, look = q.look ?? 'concrete', path = line(a, b, (s) => (q.lat !== undefined && q.lat2 !== undefined ? q.lat + ((q.lat2 - q.lat) * (s - q.from)) / (q.to - q.from) : latOf(q, s))), g = sweep(path, e > 0 ? [[0, -0.35], [h * 0.08, h], [h * 0.08 + 0.3, h], [h * 0.08 + 0.3, -0.35]] : [[-h * 0.08 - 0.3, -0.35], [-h * 0.08 - 0.3, h], [-h * 0.08, h], [0, -0.35]], 1), u = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < u.count; i++) { const st = path[Math.floor(i / 4)]; u.setXY(i, (u.getY(i) + a) / (look === 'moss' ? 6 : 2.4), (pos.getY(i) - st.y) / (look === 'moss' ? h : 1.2)); } if (look === 'hexa') for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.4, u.getY(i) * 0.4); if (look === 'form') { let far = 0; for (let i = 0; i < u.count; i++) far = Math.max(far, u.getX(i) * 2.4 - a); for (let i = 0; i < u.count; i++) u.setXY(i, (a + ((u.getX(i) * 2.4 - a) / far) * (b - a)) / 8.6, (u.getY(i) * 1.2) / h); } const flat = look === 'concrete' && !q.tone ? g.toNonIndexed() : g; if (q.tone) flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: flat.attributes.position.count }, () => q.tone!).flat(), 3)); put(look === 'block' ? 'cblock' : look === 'concrete' && q.tone ? 'color' : look, a, flat); }
    if (q.kind === 'kerb' && !route.isBridge((a + b) / 2) || q.kind === 'plinth') { const w = q.w!, h = q.h!; put('concrete', a, sweep(line(a, b, (s) => latOf(q, s)), [[-w / 2, -0.35], [-w / 2, h - 0.02], [-w / 2 + 0.02, h], [w / 2 - 0.02, h], [w / 2, h - 0.02], [w / 2, -0.35]], 1, true)); }
    if (q.kind === 'ditch') { const w = q.w!, h = q.h!; put('concrete', a, sweep(line(a, b, () => e * q.off!), ([[-w / 2 - 0.09, -0.3], [-w / 2 - 0.09, h], [-w / 2, h], [-w / 2, h - 0.42], [w / 2, h - 0.42], [w / 2, h], [w / 2 + 0.09, h], [w / 2 + 0.09, -0.3]]), 1, true)); }
    if (q.kind === 'litter') { /* 포장 밖 맨땅은 길보다 14cm 낮다 */ const w = q.w!, low = route.isBridge((a + b) / 2) ? 0.025 : -0.11; const g = sweep(line(a, b, (s) => latOf(q, s)), [[-w / 2, low + 0.02], [0, low + 0.028], [w / 2, low + 0.02]], 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 2 + jitter(a, 3), (u.getY(i) + a) / 2); put('litter', a, g); }
    if (q.kind === 'field') { const lats: number[] = []; /* 길가 비탈에 묻히지 않게 가까운 6m 는 1m 칸으로 눕힌다 */ for (let l = q.off!; l < q.off! + q.w! - 0.3; l += l < q.off! + 6 ? 1 : 3) lats.push(e * l); lats.push(e * (q.off! + q.w!)); if (e < 0) lats.reverse(); const p = line(a, b, () => 0).map((p) => ({ ...p, x: p.x + O.x, z: p.z + O.z })), look = q.look ?? 'plough', g = drape(p, lats, field, FIELD_LIFT[look] ?? 0.16, land), u = g.attributes.uv, n = lats.length; for (let i = 0; i < u.count; i++) u.setXY(i, lats[i % n] / 4.2, (u.getY(i) + a) / 9); if (q.lean) { const v = g.attributes.position, m = p.length; for (let i = 0; i < v.count; i++) { const l = lats[i % n], s = a + ((b - a) * Math.floor(i / n)) / (m - 1) + (q.lean * (Math.abs(l) - q.off!)) / q.w!, c = route.offset(s, l), rim = i % n === 0 || i % n === n - 1; v.setXYZ(i, c.x, field.height(c.x, c.z) + (rim ? -0.25 : FIELD_LIFT[look] ?? 0.16), c.z); } g.computeVertexNormals(); } g.translate(-O.x, -O.y, -O.z); put(`field-${look}`, a, g);
      // 차광막을 받치는 기둥: 바깥 테를 따라 4m 마다
      if (look[0] === 's' && look[1] === 'h') { const l0 = e * q.off!, l1 = e * (q.off! + q.w!), at: [number, number][] = []; for (let s = a; s <= b; s += 4) at.push([s, l0], [s, l1]); for (let l = q.off! + 4; l < q.off! + q.w!; l += 4) { if (a === q.from) at.push([a, e * l]); if (b === q.to) at.push([b, e * l]); } put('fpost', a, merge(at.map(([s, l]) => { const c = V(s, l); return flat(0.07, 1.6, 0.07, c.x, c.y + 0.76, c.z, '#4b4a45'); }))); } }
    a = b;
  }
  if (pace.due) await pace.rest(); if (strips.size) {
    const soft = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 };
    // 자연석 무늬를 찍은 콘크리트(43·47번): 밝은 회색 바탕에 크기가 제각각인 모난 돌과 어두운 골.
    const pressed = () => canvasTexture(768, 384, (g) => {
      const W = 768, H = 384, P: number[][] = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) P.push([(i + (j % 2) * 0.5 + jitter(i + j * 8, 21) * 0.8) * 96, (j + jitter(i + j * 8, 22) * 0.75) * 76.8, jitter(i + j * 8, 23)]);
      const im = g.createImageData(W, H), rows = new Float64Array(P.length), px = im.data; for (let y = 0; y < H; y++) { P.forEach((p, n) => { let dy = Math.abs(y - p[1]) % H; dy = Math.min(dy, H - dy) * 1.25; rows[n] = dy * dy; }); for (let x = 0; x < W; x++) { let a = 1e9, b = 1e9, b2 = 1e18, k = 0; for (let n = 0; n < rows.length; n++) { if (rows[n] > b2) continue; const p = P[n]; let dx = Math.abs(x - p[0]) % W; dx = Math.min(dx, W - dx); const d2 = dx * dx + rows[n]; if (d2 > b2) continue; const d = Math.sqrt(d2); if (d < a) { b = a; a = d; k = p[2]; b2 = b * b * (1 + 1e-9); } else if (d < b) { b = d; b2 = d2 * (1 + 1e-9); } } const e = Math.min(1, Math.max(0, (b - a - 4) / 7)), v = (96 + e * (46 + k * 18)) * (0.95 + jitter(x * 0.37 + y * 7.1, 24) * 0.1), i = (y * W + x) * 4; px[i] = v; px[i + 1] = v * 0.985; px[i + 2] = v * 0.945; px[i + 3] = 255; } }
      g.putImageData(im, 0, 0);
    }, true);
    // 거친 블록 옹벽(122·183번): 높이가 같은 줄마다 길이가 다른 네모 돌과 어두운 골
    const rough = () => canvasTexture(768, 384, (g) => { g.fillStyle = '#6b6a66'; g.fillRect(0, 0, 768, 384); for (let j = 0; j < 5; j++) for (let x = -jitter(j, 48) * 90, i = 0; x < 768; i++) { const w = 60 + jitter(i + j * 20, 49) * 70, v = 176 + jitter(i + j * 20, 50) * 60; g.fillStyle = `rgb(${v},${v * 0.985},${v * 0.95})`; g.fillRect(x + 2, j * 76.8 + 2, w - 4, 72.8); x += w; } for (let i = 0; i < 5200; i++) { g.fillStyle = jitter(i, 51) < 0.6 ? 'rgba(40,38,34,.22)' : 'rgba(255,250,235,.2)'; g.fillRect(jitter(i, 52) * 768, jitter(i, 53) * 384, 2 + jitter(i, 54) * 9, 2 + jitter(i, 55) * 5); } }, true);
    // 때 묻은 민무늬 콘크리트(44~46번): 위에서 흘러내린 검은 자국과 밑동·윗면의 이끼
    const stained = () => canvasTexture(1024, 256, (g) => {
      g.fillStyle = '#77746a'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 420; i++) { const x = jitter(i, 25) * 1024, w = 3 + jitter(i, 26) * 22, h = 40 + jitter(i, 27) * 216, f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, `rgba(30,30,26,${0.1 + jitter(i, 28) * 0.3})`); f.addColorStop(1, 'rgba(30,30,26,0)'); g.fillStyle = f; for (const o of [0, -1024]) g.fillRect(x + o, 0, w, h); }
      for (let i = 0; i < 900; i++) { const low = jitter(i, 29) < 0.6, y = low ? 256 - jitter(i, 30) ** 2 * 120 : jitter(i, 30) ** 2 * 70; g.fillStyle = `rgba(${48 + jitter(i, 31) * 30},${58 + jitter(i, 32) * 26},34,.16)`; for (const o of [0, -1024]) { g.beginPath(); g.ellipse(jitter(i, 33) * 1024 + o, y, 6 + jitter(i, 34) * 26, 4 + jitter(i, 35) * 12, 0, 0, 7); g.fill(); } }
      g.fillStyle = 'rgba(20,20,18,.55)'; g.fillRect(0, 0, 4, 256);
    }, true);
    // 거푸집 자국이 남은 높은 옹벽(231번): 9.6m 폭에 1.2m 판 여덟, 그 사이 60cm 줄, 굵은 이음매 하나, 가운데 굵은 가로줄, 위에서 흘러내린 검은 물때
    const formed = () => canvasTexture(1024, 512, (g) => {
      g.fillStyle = '#6f7271'; g.fillRect(0, 0, 1024, 512); const rows = [0, 92, 220, 262, 394, 512];
      for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) { const v = 96 + jitter(i * 5 + j, 61) * 26; g.fillStyle = `rgba(${v},${v + 3},${v + 2},.55)`; g.fillRect(i * 64, rows[j], 64, rows[j + 1] - rows[j]); }
      for (let i = 0; i < 260; i++) { const x = jitter(i, 62) * 1024, y = jitter(i, 63) < 0.65 ? 0 : 262, w = 3 + jitter(i, 64) * 24, h = 50 + jitter(i, 65) * 230, f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, `rgba(24,27,26,${0.12 + jitter(i, 66) * 0.34})`); f.addColorStop(1, 'rgba(24,27,26,0)'); g.fillStyle = f; for (const o of [0, -1024]) g.fillRect(x + o, y, w, h); }
      for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) if (i % 2 === 0 || jitter(i * 5 + j, 67) < 0.6) { g.fillStyle = `rgba(22,25,25,${i % 2 ? 0.35 : 0.62})`; g.fillRect(i * 64 - 1, rows[j], i % 2 ? 2 : 3, rows[j + 1] - rows[j]); }
      for (const [y, t, a] of [[92, 2, 0.5], [220, 2, 0.5], [262, 5, 0.75], [394, 2, 0.5]]) { g.fillStyle = `rgba(22,25,25,${a})`; g.fillRect(0, y, 1024, t); } g.fillStyle = 'rgba(16,18,18,.85)'; g.fillRect(0, 0, 6, 512);
      for (let i = 0; i < 16; i++) for (const y of [165, 330, 450]) if (jitter(i + y, 68) < 0.5) { g.fillStyle = 'rgba(18,20,20,.8)'; g.beginPath(); g.arc(i * 64 + 32, y, 3.5, 0, 7); g.fill(); }
    }, true);
    // 보강토 옹벽: 옆 판과 반 칸씩 엇물리는 열십자 판. 그림 한 장이 6m × 3m 다
    const crossed = () => canvasTexture(1024, 512, (g) => {
      g.fillStyle = '#4c4f4e'; g.fillRect(0, 0, 1024, 512); const W = 256, H = 256, n = 26;
      for (let i = -1; i < 5; i++) for (let j = -1; j < 3; j++) { const x = i * W, y = j * H + (i & 1 ? H / 2 : 0), k = ((i + 4) % 4) * 2 + ((j + 2) % 2), v = 168 + jitter(k, 71) * 30, e = 2.5;
        g.beginPath(); ([[n, 0], [W - n, 0], [W - n, H / 4], [W + n, H / 4], [W + n, (H * 3) / 4], [W - n, (H * 3) / 4], [W - n, H], [n, H], [n, (H * 3) / 4], [-n, (H * 3) / 4], [-n, H / 4], [n, H / 4]] as const).forEach(([a, b], q) => { const X = x + a + (a > W / 2 ? -e : e), Y = y + b + (b > H / 2 ? -e : e); if (q) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fill();
        if (jitter(k, 72) < 0.38) for (let r = 0; r < 9; r++) { g.fillStyle = 'rgba(60,62,60,.42)'; g.fillRect(x + n + 12 + r * 22, y + 20, 7, H - 40); } }
      for (let i = 0; i < 90; i++) { const x = jitter(i, 73) * 1024, w = 4 + jitter(i, 74) * 26, f = g.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, `rgba(50,48,42,${0.05 + jitter(i, 75) * 0.14})`); f.addColorStop(1, 'rgba(50,48,42,.03)'); g.fillStyle = f; g.fillRect(x, 0, w, 512); }
    }, true);
    // 작물: 이랑을 따라 잎이나 이삭이 겹친 그림. 그루마다 빛깔이 조금씩 다르다
    const crop = (base: string, n: number, hue: [number, number], sat: number, light: [number, number], rows: number, size: number, gap: string) => new THREE.MeshStandardMaterial({ map: canvasTexture(512, 512, (g) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); if (rows) for (let i = 0; i < rows; i++) { g.fillStyle = gap; g.fillRect((i * 512) / rows, 0, 512 / rows / 3.4, 512); } for (let i = 0; i < n; i++) { const r = rows ? Math.floor(jitter(i, 40) * rows) : 0, x = rows ? ((r + 0.65 + (jitter(i, 41) - 0.5) * 0.62) * 512) / rows : jitter(i, 41) * 512, y = jitter(i, 42) * 512; g.fillStyle = `hsl(${hue[0] + jitter(i, 43) * hue[1]} ${sat}% ${light[0] + jitter(i, 44) * light[1]}%)`; for (const o of [0, -512, 512]) { g.beginPath(); g.ellipse(x, y + o, size * (0.4 + jitter(i, 45) * 0.6), size * (0.7 + jitter(i, 46)), jitter(i, 47) * 3, 0, 7); g.fill(); } } }, true), roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
    // 인삼밭 차광막: 이랑마다 한 폭씩 비스듬히 덮은 그물
    const net = (base: string, gap: string) => new THREE.MeshStandardMaterial({ map: canvasTexture(256, 64, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 2; i++) { const f = g.createLinearGradient(i * 128, 0, i * 128 + 128, 0); f.addColorStop(0, gap); f.addColorStop(0.14, gap); f.addColorStop(0.2, 'rgba(255,255,255,.10)'); f.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = f; g.fillRect(i * 128, 0, 128, 64); } }, true), roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const mats: Record<string, THREE.Material> = {
      paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
      stone: weathered(new THREE.MeshStandardMaterial({ map: pressed(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), 1), worn: weathered(new THREE.MeshStandardMaterial({ map: pressed(), color: '#8b857b', roughness: 0.96, metalness: 0, side: THREE.DoubleSide }), 1.4), moss: weathered(new THREE.MeshStandardMaterial({ map: stained(), roughness: 0.98, metalness: 0, side: THREE.DoubleSide }), 1.2),
      hexa: weathered(new THREE.MeshStandardMaterial({ map: crossed(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), 0.8),
      form: weathered(new THREE.MeshStandardMaterial({ map: formed(), color: '#c4c8c8', roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), 0.7),
      concrete: weathered(new THREE.MeshStandardMaterial({ color: '#8f897b', roughness: 0.92, metalness: 0, side: THREE.DoubleSide }), 1.5),
      color: weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }), 1.2), cblock: weathered(new THREE.MeshStandardMaterial({ map: rough(), vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }), 0.8),
      // 갈색과 누런 잎이 띄엄띄엄 겹친 띠. 가장자리로 갈수록 성기다
      litter: new THREE.MeshStandardMaterial({ map: canvasTexture(512, 512, (g) => { g.clearRect(0, 0, 512, 512); for (let i = 0; i < 460; i++) { const y = jitter(i, 5) * 512, x = 256 + (jitter(i, 6) - 0.5) * (jitter(i, 7) * 0.45 + 0.55) * 500, k = jitter(i, 8); g.fillStyle = `hsl(${38 + k * 34} ${20 + jitter(i, 9) * 18}% ${24 + jitter(i, 10) * 20}%)`; for (const o of [0, -512, 512]) { g.save(); g.translate(x, y + o); g.rotate(jitter(i, 11) * 6.3); g.beginPath(); g.ellipse(0, 0, 9 + k * 8, 4 + jitter(i, 12) * 4, 0, 0, 7); g.fill(); g.restore(); } } }, true), alphaTest: 0.35, alphaToCoverage: true, roughness: 0.95, metalness: 0, ...soft }),
      cloth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }), fpost: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), 'field-shade': net('#17191b', '#2b2e31'), 'field-shadeB': net('#1d4a86', '#0f2c55'), 'field-shadeW': net('#c9cdca', '#5d645c'), 'field-mulch': net('#232425', '#6b563c'),
      'field-stubble': crop('#8d7a45', 4200, [40, 12], 42, [36, 20], 14, 2.4, '#7c6b3e'),
      'field-plough': weathered(new THREE.MeshStandardMaterial({ map: canvasTexture(512, 256, (g) => { g.fillStyle = '#6a5a3c'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 7; i++) { const x = (i * 512) / 7, f = g.createLinearGradient(x, 0, x + 73, 0); f.addColorStop(0, 'rgba(48,32,20,.42)'); f.addColorStop(0.35, 'rgba(170,136,88,.22)'); f.addColorStop(0.8, 'rgba(120,92,54,0)'); f.addColorStop(1, 'rgba(48,32,20,.42)'); g.fillStyle = f; g.fillRect(x, 0, 74, 256); } for (let i = 0; i < 2600; i++) { g.fillStyle = jitter(i, 1) < 0.5 ? 'rgba(52,35,22,.3)' : 'rgba(176,140,104,.26)'; g.fillRect(jitter(i, 2) * 512, jitter(i, 3) * 256, 2 + jitter(i, 4) * 5, 2 + jitter(i, 5) * 3); } }, true), roughness: 0.97, metalness: 0 }), 1.1),
    };
    for (const [k, l] of strips) { const g = l.length > 1 ? merge(l) : l[0], m = new THREE.Mesh(g, mats[k.split('|')[0]]); if (k[0] === 'f') g.computeVertexNormals(); m.receiveShadow = true; m.userData.floor = k[0] === 'p' || k[0] === 'l'; /* 노면 그림과 낙엽 띠는 바퀴가 밟는 바닥이다. 작물은 윗면이라 뺀다 */ m.castShadow = k[0] === 'c' || k[0] === 's' || k[0] === 'm'; group.add(m); }
  }

  if (pace.due) await pace.rest(); let px = 1e9, pz = 1e9, py = 9, k = 1; group.updateMatrixWorld(true);
  return {
    group,
    detail(v: number) { k = 0.7 + 0.3 * v; px = 1e9; },
    /** 3m 넘게 움직였거나 고개를 돌렸을 때만 다시 고른다(rails.ts 와 같은 방식) */
    update(x: number, z: number, yaw: number, fov: number) {
      if (Math.hypot(x - px, z - pz) < 3 && Math.abs(Math.atan2(Math.sin(yaw - py), Math.cos(yaw - py))) < 0.12) return; px = x; pz = z; py = yaw;
      for (const s of all) s.update(x - O.x, z - O.z, Math.sin(yaw), Math.cos(yaw), Math.cos(Math.min(Math.PI, fov + 0.2)), k);
    },
  };
}
