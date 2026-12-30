import * as THREE from 'three';
import type { TerrainField } from '../core/terrain-field';
import { AIR_GLSL, SKY_GLSL, SUN_DIR, type Sky } from '../render/atmosphere';
import type { WallRun } from './walls';
import { RIVER_GEAR } from '../sections/saejae.river';
import { SOUTH_GEAR, type SouthDef, type SouthRail } from '../sections/saejae.south';
import { PAIRS_GEAR } from '../sections/saejae.pairs';
import { MOTOR_GEAR } from '../sections/saejae.motorway';
import { SEAM_GEAR } from '../sections/saejae.seams';
import { TAIL_GEAR } from '../sections/saejae.tail';
import { YEONG_GEAR } from '../sections/saejae.yeong';
import { saejae } from '../sections/saejae';
import { openGear } from '../sections/saejae.mouths';
import { box, cyl, merge, resample, sweep, T, type Station } from './geo';
import { LOOKS } from './water';
import { board, signTexture } from './landmarks';
import { FONT } from './textures';
import { weathered } from './weather';
import { rapids } from './saejae-side';
import { deckLines, type LineDeck } from './deck-lines';

/** 새재 55km 뒤쪽에만 있는 시설: 다리마다 다른 난간, 담, 고가, 길보다 낮은 개울. 자리는 sections/saejae.south.ts, 모양과 치수는 참고 자료를 보고 어림했다.
 *  칸 모형의 x 는 길 바깥쪽, z 는 길이 방향이다. 상표와 글자는 두지 않는다 */
/** 옆길 어귀에서는 난간과 담을 끊는다 */
const GEAR: SouthDef[] = openGear([/* 23.14km 국도 밑 굴다리의 어귀(참고 자료 2026년 10월). 자리는 참고 자료, 크기는 어림 */ { kind: 'culvert', from: 23130.5, to: 23141.5, lat: 4, gap: 0, box: [2.3, 5.4, 1.85, 1.3] }, ...SOUTH_GEAR, ...RIVER_GEAR, ...YEONG_GEAR, ...TAIL_GEAR, ...MOTOR_GEAR, ...SEAM_GEAR, ...PAIRS_GEAR], saejae.paths!);
type G3 = THREE.BufferGeometry; type P2 = [number, number];
const WHITE = '#d3d7d6', SILVER = '#a9b0b1', DARK = '#2a2220', CURB = '#8f897b';
const rod = (x: number, y: number, z0: number, z1: number, r: number, color: string, seg = 7) => cyl(r, r, z1 - z0, seg, color, T(x, y, (z0 + z1) / 2, 0, Math.PI / 2));
const flat = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => box(w, h, d, color, T(x, y, z));
/** (z, y) 점을 잇는 가는 막대들 */
const bent = (pts: [number, number][], r: number, color: string, x = 0) => pts.slice(1).map(([z, y], i) => { const [z0, y0] = pts[i], d = Math.hypot(z - z0, y - y0); return box(r * 2, r * 2, d + r, color, T(x, (y + y0) / 2, (z + z0) / 2, 0, -Math.atan2(y - y0, z - z0))); });

const shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
/** 같은 자리에서 늘 같은 값이 나오는 0~1 */
const chance = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
const LEN: Record<SouthRail, number> = { bars: 2, flower: 1.9, twin: 2, green: 2, brown: 2, blue: 2, arch: 3, rope: 1.8, picket: 2, garden: 3.6, panel: 4, arcade: 3.4 };
/** 한 칸의 모형. u 는 콘크리트 턱의 높이 */
function bay(kind: SouthRail, u: number, tone: string, h: number): G3[] {
  const L = LEN[kind], curb = u ? [flat(kind === 'green' ? 0.2 : 0.32, u + 0.4, L, 0.04, (u - 0.4) / 2, L / 2, kind === 'green' ? shade(tone, 0.62) : CURB), ...(kind === 'green' ? [flat(0.2, 0.03, L, 0.04, u, L / 2, tone)] : [])] : [];
  switch (kind) {
    // 190번: 네모 기둥 사이에 소용돌이 꽃살. 가운데 고리에서 휜 살이 퍼진다
    case 'flower': { const g = [flat(0.13, 1.12, 0.13, 0, u + 0.5, 0, SILVER), flat(0.24, 0.06, 0.26, 0, u + 0.04, 0, SILVER), flat(0.09, 0.07, L, 0, u + 1.02, L / 2, SILVER), flat(0.05, 0.05, L, 0, u + 0.86, L / 2, SILVER), flat(0.05, 0.05, L, 0, u + 0.16, L / 2, SILVER)], cz = L / 2, cy = u + 0.51;
      for (let k = 0; k < 14; k++) { const t = (k * Math.PI * 2) / 14, P = (r: number, w: number): [number, number] => [cz + Math.cos(t + w) * r * (r > 0.33 ? 2.1 : 1.1), cy + Math.max(-0.33, Math.min(0.33, Math.sin(t + w) * r))]; g.push(...bent([P(0.12, 0), P(0.24, 0.22), P(0.38, 0.62)], 0.009, '#c4c9c8')); }
      return [...curb, ...g, ...bent(Array.from({ length: 11 }, (_, k): [number, number] => [cz + Math.cos(k * 0.628) * 0.13, cy + Math.sin(k * 0.628) * 0.12]), 0.01, '#c4c9c8')]; }
    // 194·215번: 콘크리트 턱 위 굵은 흰빛 강관 둘
    case 'twin': return [...curb, flat(0.16, 0.7, 0.1, 0.06, u + 0.33, 0, WHITE), flat(0.24, 0.05, 0.24, 0.04, u + 0.03, 0, SILVER), rod(-0.04, u + 0.28, 0, L, 0.062, WHITE, 8), rod(-0.04, u + 0.66, 0, L, 0.07, WHITE, 8)];
    // 197·199·208번: 초록 강관과 은색 강관
    case 'green': return [...curb, flat(0.07, 0.75, 0.09, 0.05, u + 0.36, 0, '#8d9493'), rod(-0.02, u + 0.36, 0, L, 0.05, '#b4babb', 8), rod(-0.02, u + 0.68, 0, L, 0.052, '#1c7a4a', 8)];
    // 205·206번: 흰 네모 기둥에 흰 가로대 셋, 맨 위는 갈색
    case 'brown': return [...curb, flat(0.09, 1.1, 0.09, 0, u + 0.5, 0, WHITE), ...[0.26, 0.5, 0.74].map((y) => rod(-0.05, u + y, 0, L, 0.026, WHITE)), rod(-0.02, u + 1.04, 0, L, 0.042, '#7a5138', 8)];
    // 201번: 흰 세로살, 파란 손잡이, 길 쪽의 굵은 흰 강관 둘
    case 'blue': return [flat(0.2, 0.16, L, 0.02, 0.02, L / 2, CURB), flat(0.12, 1.0, 0.24, 0.02, 0.6, 0, WHITE), flat(0.15, 0.09, L, 0, 1.15, L / 2, '#1d5cae'), flat(0.05, 0.05, L, 0, 0.98, L / 2, WHITE), flat(0.05, 0.05, L, 0, 0.2, L / 2, WHITE), rod(-0.13, 0.32, 0, L, 0.06, WHITE, 8), rod(-0.13, 0.68, 0, L, 0.06, WHITE, 8), ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => flat(0.03, 0.78, 0.045, 0.02, 0.58, 0.02 + (k * L) / 9, WHITE))];
    // 209번: 검은 갈색 기둥 둘 사이에 무지개처럼 휜 은색 강관 넷과 둥근 판
    case 'arch': { const arc = (y: number, r: number, c: string) => bent(Array.from({ length: 9 }, (_, i): [number, number] => { const t = i / 8; return [0.2 + (L - 0.22) * t, u + y + 0.2 * Math.sin(Math.PI * t)]; }), r, c); return [...curb, ...[0, 0.18].flatMap((z) => [flat(0.12, 1.15, 0.11, 0, u + 0.47, z, DARK), flat(0.13, 0.05, 0.12, 0, u + 1.05, z, '#c9a23a')]), ...arc(0.2, 0.02, '#c6cbcb'), ...arc(0.42, 0.02, '#c6cbcb'), ...arc(0.62, 0.02, '#c6cbcb'), ...arc(0.82, 0.026, '#d5d9d9'), cyl(0.17, 0.17, 0.05, 14, '#cfd4d0', T(-0.03, u + 0.78, L / 2 + 0.1, 0, 0, Math.PI / 2))]; }
    // 232번: 검붉은 네모 기둥에 은색 둥근 줄 셋, 아래 줄에 고리
    case 'rope': return [flat(0.13, 1.1, 0.13, 0, 0.45, 0, '#33211c'), ...[0.32, 0.6, 0.86].map((y) => rod(0, y, 0, L, 0.021, '#b6b3a8')), ...bent(Array.from({ length: 9 }, (_, k): [number, number] => [L / 2 + Math.cos(k * 0.785) * 0.09, 0.46 + Math.sin(k * 0.785) * 0.13]), 0.012, '#a08a5c')];
    // 233·234번: 세로살 나무(쇠) 울타리
    // 233번: 흰 쇠기둥과 가는 세로살
    case 'bars': return [flat(0.07, 1.15, 0.07, 0, 0.5, 0, WHITE), ...[0.16, 0.92].map((y) => flat(0.035, 0.045, L, 0, y, L / 2, WHITE)), ...Array.from({ length: 13 }, (_, k) => flat(0.02, 0.76, 0.022, 0, 0.54, ((k + 1) * L) / 14, WHITE))];
    case 'picket': return [flat(0.1, h + 0.35, 0.1, 0.03, h / 2 - 0.1, 0, tone), ...[0.25, h - 0.22].map((y) => flat(0.035, 0.06, L, 0.03, y, L / 2, tone)), ...Array.from({ length: 12 }, (_, k) => flat(0.022, h - 0.08, 0.085, -0.005, h / 2 + 0.02 + 0.015 * Math.sin(k * 5), 0.09 + (k * L) / 12, tone))];
    // 252번: 세로 골 철판 담. 다른 담과 벽은 world/walls.ts 가 그린다
    default: return [flat(0.03, h, L, 0.08, h / 2, L / 2, shade(tone, 0.8)), ...Array.from({ length: 20 }, (_, k) => flat(0.05, h, 0.1, 0.05, h / 2, 0.05 + k * 0.2, shade(tone, 0.94 + 0.12 * chance(k, 5)))), flat(0.09, 0.07, L, 0.06, h, L / 2, shade(tone, 1.1))];
  }
}

/** 개울 물. 거울 카메라 없이 하늘빛과 건너편 숲의 짙은 빛을 기울기로 섞는다 */
const creekMat = (sky: Sky, noise: THREE.Texture) => new THREE.ShaderMaterial({
  fog: false, side: THREE.DoubleSide, uniforms: { ...sky.uniforms, uNoise: { value: noise }, uTime: { value: 0 }, uSun: { value: SUN_DIR }, uDeep: { value: new THREE.Vector3(...LOOKS.green[0]) }, uShallow: { value: new THREE.Vector3(...LOOKS.green[1]) }, uTint: { value: new THREE.Vector3(...LOOKS.green[2]) } },
  vertexShader: 'varying vec3 vWp; void main(){ vWp = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.0); }',
  fragmentShader: /* glsl */ `
    ${SKY_GLSL} ${AIR_GLSL} varying vec3 vWp; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSun, uDeep, uShallow, uTint;
    float h(vec2 p){ return texture2D(uNoise, p * 0.11 + uTime * vec2(0.006, 0.009)).r + 0.6 * texture2D(uNoise, p.yx * 0.31 - uTime * vec2(0.011, 0.007)).g; }
    void main(){
      vec3 V = cameraPosition - vWp; float dist = length(V); V /= dist; vec2 p = vWp.xz; float e = 0.35, c0 = h(p);
      float amp = 0.05 / (1.0 + dist * 0.012);
      vec3 N = normalize(vec3((c0 - h(p + vec2(e, 0.0))) * amp / e, 1.0, (c0 - h(p + vec2(0.0, e))) * amp / e));
      // 강물(world/water.ts 의 green)과 같은 물빛: 얼룩과 여울 거품 없이 하늘과 건너편 숲을 고르게 비춘다
      float F = min(0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0), 0.6) * 0.85; vec3 R = reflect(-V, N); R.y = abs(R.y);
      vec3 r = mix(vec3(0.05, 0.073, 0.032), skyRadiance(normalize(R + vec3(0.0, 0.05, 0.0))) * uTint, smoothstep(0.0, 0.22, R.y));
      vec3 c = mix(mix(uDeep, uShallow, 0.35), r, F);
      c += vec3(1.0, 0.92, 0.80) * min(pow(max(dot(reflect(-V, N), uSun), 0.0), 500.0) * 0.4, 0.12);
      gl_FragColor = vec4(aerial(c, vWp - cameraPosition), 1.0);
    }`,
});

const CH = 120;
/** 담과 벽은 world/walls.ts 가 그린다. 자리와 높이와 색은 자료 그대로 쓰고 무늬 종류만 고른다 */
const OLD_BLOCK = [57284, 57321], BRICK = [57369, 67127.5, 67177.5];
const walled = (q: SouthDef) => q.kind === 'garden' || q.kind === 'arcade' || q.kind === 'culvert' || (q.kind === 'panel' && q.look !== 'sheet');
/** 양어장의 둥근 수조: 낮은 벽, 그 위를 가운데가 조금 들린 그물로 덮고 가는 살과 기둥이 받친다 */
const tank = (r: number, h: number, net: string): G3[] => [cyl(r, r, h, 28, '#6f7d78', T(0, h / 2 - 0.1, 0)), cyl(0.15, r * 1.01, 0.5, 28, net, T(0, h + 0.12, 0)), cyl(r * 1.03, r * 1.03, 0.09, 28, '#a9c4bb', T(0, h - 0.12, 0)), ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 8; return box(r * 2, 0.035, 0.035, '#a9c4bb', T(0, h + 0.16, 0, a)); }), ...Array.from({ length: 10 }, (_, i) => cyl(0.04, 0.04, h + 0.4, 6, '#9aa5a0', T(Math.cos((i * Math.PI) / 5) * r * 1.05, h / 2, Math.sin((i * Math.PI) / 5) * r * 1.05)))];

export function southWalls(field: TerrainField, base: number): WallRun[] {
  const { route } = field;
  return GEAR.filter(walled).flatMap((q): WallRun[] => {
    if (q.kind === 'culvert') { const m = (q.from + q.to) / 2 - base, L = q.to - q.from, y = () => { const p = route.offset(m, q.lat); return Math.abs(q.lat) < field.flat(m, q.lat) - 0.05 || route.isBridge(m) ? p.y - 0.03 : field.height(p.x, p.z); }; return m > 0 && m < route.length ? [{ look: q.box ? 'paint' : 'lattice', ...(q.box ? { tone: '#8f8b80', cap: 'none' as const, worn: 0.1 } : {}), from: q.from - base, to: q.to - base, lat: q.lat, h: q.box ? q.box[0] - 0.3 : 6.1, moss: 0.08, y, gate: { at: L / 2 - (q.gap ?? 0), w: q.box?.[1] ?? 6.8, h: q.box?.[2] ?? 3.1 } }] : []; }
    if (!('side' in q)) return [];
    const at = { from: q.from - base, to: q.to - base, lat: (s: number) => { const [l, r] = route.edge(s); if ('line' in q && q.line) { const p = q.line, i = Math.min(p.length - 1, Math.max(1, p.findIndex(([a]) => a >= s + base))), [a, u] = p[i - 1], [b, v] = p[i]; return u + (v - u) * Math.max(0, Math.min(1, (s + base - a) / (b - a))); } return (q.side < 0 ? l : r) + q.side * q.off; } }, tone = q.tone;
    if (q.kind === 'garden') return [{ ...at, look: 'block', h: 1.54, tone: '#676b65', cap: 'none', grille: true }];
    if (q.kind === 'arcade') return [{ ...at, look: 'ashlar', h: 4.7, tone: '#46433a', moss: 0.45, arch: { every: 3.4, w: 2.3, foot: 0.2, spring: 1.5 }, thick: 1 }];
    const h = q.h ?? 1, k = q.from;
    if (q.look === 'stone') return [{ ...at, look: 'rubble', h, tone: '#3b3d33', moss: 0.95, lean: 0.12 }];
    if (q.look === 'block') return BRICK.includes(k) ? [{ ...at, look: 'brick', h, tone, cap: 'none' }] : OLD_BLOCK.includes(k) ? [{ ...at, look: 'daub', h, tone: '#7d745e', cap: 'slab', capTone: '#4e4a3e', moss: 0.12, worn: 0.5 }] : h > 2 ? [{ ...at, look: 'ashlar', h, tone, moss: 0.05 }] : [{ ...at, look: 'block', h, tone: k === 56990 ? '#666a64' : tone, cores: k === 56990, capTone: k === 56990 ? '#5d564a' : undefined }];
    return [{ ...at, look: 'paint', h, tone: k === 56874 ? '#c48a2c' : tone, moss: 0, worn: k === 56874 ? 0.03 : 0.25 }];
  });
}
export function buildSaeSouth(field: TerrainField, base: number, sky: Sky, noise: THREE.Texture) {
  const group = new THREE.Group(), { route } = field, end = route.length;
  const list = GEAR.filter((q) => { const [f, t] = q.kind === 'creek' ? [q.pts[0][0], q.pts[q.pts.length - 1][0]] : [q.from, q.to]; return t - base > 1 && f - base < end - 1; }); if (!list.length) return group;
  const edge = (s: number, e: number) => (e < 0 ? route.edge(s)[0] : route.edge(s)[1]);
  const high = (s: number, l: number) => { const p = route.offset(s, l); return Math.abs(l) < field.flat(s, l) - 0.05 || route.isBridge(s) ? p.y - 0.03 : field.height(p.x, p.z); };
  const V = (s: number, l: number, up = 0) => { const p = route.offset(s, l); return new THREE.Vector3(p.x, high(s, l) + up, p.z); };
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const place = (A: THREE.Vector3, B: THREE.Vector3, len: number) => { Z.subVectors(B, A).divideScalar(len); X.set(Z.x, 0, Z.z).normalize().set(X.z, 0, -X.x); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(A); };
  const paint = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }), 0.6), chunks = new Map<number, G3[]>(), put = (s: number, g: G3) => { const k = Math.floor(s / CH); chunks.set(k, [...(chunks.get(k) ?? []), g]); };
  const glass: G3[] = [], pane = (s: number, l: number, turn: number, parts: G3[]) => glass.push(merge(parts).applyMatrix4(place(V(s, l), V(Math.min(end, s + 1), l).setY(V(s, l).y), 1).multiply(new THREE.Matrix4().makeRotationY(turn))));
  const one = (s: number, l: number, turn: number, parts: G3[]) => put(s, merge(parts).applyMatrix4(place(V(s, l), V(Math.min(end, s + 1), l).setY(V(s, l).y), 1).multiply(new THREE.Matrix4().makeRotationY(turn))));

  for (const q of list) {
    if (walled(q) && q.kind !== 'culvert') continue;
    if (q.kind === 'creek') { creek(q); continue; }
    if (q.kind === 'weir') { weir(q); continue; }
    const from = Math.max(0, q.from - base), to = Math.min(end, q.to - base);
    if (q.kind === 'viaduct') { if (q.spot) span(q); else viaduct(q, from, to); continue; }
    if (q.kind === 'shelter') { const m = (from + to) / 2, w = 4.6, side = Math.sign(q.lat); const turn = side < 0 ? Math.PI : 0, dark = q.look === 'dark', glass = dark ? '#262b2d' : '#7fb0a6', trim = (c: string) => (dark ? '#2b2d30' : c); const sides = [flat(0.02, 1.9, w - 0.1, 0.75, 1.3, 0, glass), ...[-1, 1].map((e) => flat(1.3, 1.9, 0.02, 0.05, 1.3, e * w / 2, glass))]; pane(m, q.lat, turn, [...sides, ...(dark ? [flat(0.02, 1.9, w - 0.1, 0.71, 1.3, 0, glass), flat(0.02, 1.9, w - 0.1, 0.67, 1.3, 0, glass)] : []), flat(1.9, 0.03, w + 0.2, 0, 2.5, 0, trim('#3f8f7e'))]);
      one(m, q.lat, turn, [flat(1.7, 0.12, w, 0, 0.06, 0, '#a09b8f'), flat(0.08, 0.3, w + 0.2, -0.86, 2.42, 0, trim('#2c7a6b')), flat(0.06, 0.1, w + 0.2, 0.9, 2.46, 0, trim('#2c6b57')), ...[-1, 1].flatMap((e) => [flat(0.3, 3, 0.3, -0.8, 1.5, e * w / 2, q.tone!), flat(0.32, 0.5, 0.32, -0.8, 0.25, e * w / 2, '#3a2b24'), flat(0.05, 2.4, 0.05, 0.75, 1.25, e * w / 2, '#5f6a68'), flat(1.7, 0.06, 0.06, 0, 2.46, e * w / 2, trim('#2c6b57'))]), ...[-1.1, 0, 1.1].map((z) => flat(0.05, 1.95, 0.05, 0.73, 1.3, z, '#8e9895')), flat(0.42, 0.06, 2.6, 0.35, 0.5, 0, '#8a4a30'), ...[-1, 1].map((e) => flat(0.4, 0.4, 0.16, 0.35, 0.3, e * 1.1, '#b4b0a5'))]); continue; }
    if (q.kind === 'uplight') { for (let s = from; s < to; s += q.gap!) one(s, q.lat, 0, [flat(0.1, 0.95, 0.1, 0, 0.42, 0, '#23211f'), box(0.2, 0.09, 0.3, '#2b2a28', T(0, 0.98, 0, 0, -0.35)), box(0.24, 0.02, 0.22, '#8d9084', T(0, 1.05, 0.02, 0, -0.35))]); continue; }
    if (q.kind === 'mirror') { one(from, q.lat, 0, [cyl(0.045, 0.045, 2.8, 8, '#d8752c', T(0, 1.3, 0)), cyl(0.42, 0.42, 0.06, 18, '#d8752c', T(0, 2.6, -0.06, 0, Math.PI / 2)), cyl(0.36, 0.36, 0.07, 18, '#8fa1a8', T(0, 2.6, -0.07, 0, Math.PI / 2))]); continue; }
    // 52.03km 문루 둘레의 돌 화분(붉은 꽃)과 표지 돌, 95.55km 난간의 끝 기둥
    if (q.kind === 'pot' && q.look) { for (let s = from, i = 0; s < to; s += q.gap!, i++) one(s, q.lat, 0, q.look === 'marker' ? [flat(0.95, 0.24, 0.95, 0, 0.1, 0, '#8f8c83'), flat(0.52, 0.8, 0.46, 0, 0.6, 0, '#a5a299'), flat(0.44, 0.12, 0.38, 0, 1.05, 0, '#b0ada4')] : q.look === 'cycle' ? /* 파란 세모 자전거 횡단 표지 */ [cyl(0.035, 0.035, 3.3, 8, '#a9aeb0', T(0, 1.35, 0)), cyl(0.62, 0.62, 0.02, 3, '#eceeee', T(0, 2.55, -0.05, 0, -Math.PI / 2)), cyl(0.54, 0.54, 0.03, 3, '#1d4f9c', T(0, 2.55, -0.06, 0, -Math.PI / 2)), ...[-1, 1].map((e) => { const w = new THREE.TorusGeometry(0.095, 0.018, 5, 14).toNonIndexed(); w.deleteAttribute('uv'); w.setAttribute('color', new THREE.Float32BufferAttribute(new Array(w.attributes.position.count * 3).fill(0.85), 3)); return w.applyMatrix4(T(e * 0.14, 2.42, -0.085)); }), ...([[-0.14, 2.42, -0.05, 2.58], [-0.05, 2.58, 0.1, 2.58], [0.14, 2.42, 0.09, 2.62], [0, 2.42, -0.06, 2.62], [0, 2.42, 0.1, 2.58]] as const).map(([x0, y0, x1, y1]) => box(Math.hypot(x1 - x0, y1 - y0), 0.03, 0.02, '#e4e6e6', T((x0 + x1) / 2, (y0 + y1) / 2, -0.085, 0, 0, Math.atan2(y1 - y0, x1 - x0))))] : q.look === 'guide' ? /* 글자를 비운 파란 안내 표지 */ [cyl(0.045, 0.05, 3.6, 8, '#a9aeb0', T(0, 1.5, 0)), flat(1.25, 0.72, 0.04, 0, 2.9, -0.05, '#e6e8e8'), flat(1.17, 0.64, 0.05, 0, 2.9, -0.055, '#1f5499')] : q.look === 'tank' ? /* 그물을 덮은 둥근 수조 */ tank(q.box![0], q.box![1], q.tone!) : q.look === 'post' ? [flat(0.07, 1.42, 0.07, 0, 0.36, 0, '#1d1e1f')] : [flat(0.42, 0.14, 1.3, 0, 0.07, 0, '#85868a'), flat(0.62, 0.36, 1.7, 0, 0.3, 0, '#9a9b9c'), flat(0.7, 0.05, 1.8, 0, 0.48, 0, '#a9aaaa'), flat(0.6, 0.12, 1.7, 0, 0.53, 0, '#3f5a2a'), ...Array.from({ length: 22 }, (_, k) => cyl(0.045, 0.1, 0.13, 5, k % 4 ? '#a31d25' : '#7f1420', T((chance(k + i * 31, 5) - 0.5) * 0.52, 0.6 + chance(k + i * 31, 6) * 0.13, (((k + 0.5) / 22) - 0.5) * 1.62)))]); continue; }
    if (q.kind === 'pot') { for (let s = from; s < to; s += q.gap!) one(s, q.lat, 0, [flat(0.5, 0.36, 1.7, 0, 0.16, 0, '#4d372c'), flat(0.54, 0.05, 1.74, 0, 0.34, 0, '#5c463a'), flat(0.42, 0.03, 1.62, 0, 0.36, 0, '#2c241b')]); continue; }
    // 215번: 고속도로 흙 둑을 막은 무늬 블록 축대와 그 밑의 어두운 네모 통로. 길에서 축대까지 거리와 높이는 어림
if (q.kind === 'culvert') { const m = (from + to) / 2, L = to - from, y = q.box?.[0] ?? 6.4, half = (q.box?.[1] ?? 6.8) / 2, top = q.box?.[2] ?? 3.1, deep = q.box?.[3] ?? 9, z0 = q.gap ?? 0; // gap: 통로 가운데가 축대 가운데에서 떨어진 거리
      one(m, q.lat, Math.PI, [flat(0.75, 0.75, L + 0.5, -0.15, y, 0, '#8d8877'), flat(0.35, 0.5, half * 2 + 0.9, 0.02, top + 0.15, z0, '#b1aea2'), ...[-1, 1].map((e) => flat(0.35, top, 0.45, 0.02, top / 2, z0 + e * (half + 0.2), '#a5a296')), ...[-1, 1].map((e) => flat(deep, top, 0.2, -deep / 2 - 0.2, top / 2, z0 + e * half, '#55534c')), flat(deep, 0.2, half * 2, -deep / 2 - 0.2, top, z0, '#3b3a35'), flat(0.2, top, half * 2, -deep, top / 2, z0, '#1d1c19')]); continue; }
    // 203번 오른쪽 논가의 어두운 상자 시설, 241번 왼쪽의 쇠기둥과 회색 함, 226·252·289·333번 표지(읽히는 글자만)
    if (q.kind === 'locker') { one((from + to) / 2, q.lat, 0, [flat(1.1, 2.1, to - from, 0, 1.05, 0, '#3a3431'), flat(1.25, 0.12, to - from + 0.15, 0, 2.16, 0, '#2a2523'), flat(0.03, 0.3, to - from, -0.57, 1.9, 0, '#2e5f5a'), ...Array.from({ length: 5 }, (_, k) => flat(0.03, 1.55, 0.05, -0.56, 0.95, -(to - from) / 2 + ((k + 0.5) * (to - from)) / 5, '#211d1b'))]); continue; }
    // 252번 철판 담 안에 쌓은 목재 깔판
    if (q.kind === 'stack') { let i = 0; for (let s = from; s < to; s += 1.35) for (let r = 0; r < 2; r++, i++) { const h = 2.3 + 1.5 * chance(Math.floor(i / 6), 1) + r * 0.7, c = ['#4a3a2e', '#6d4a38', '#3b332c'][Math.floor(chance(Math.floor(i / 8), 2) * 3)]; one(s, q.lat + Math.sign(q.lat) * r * 1.5, 0, [flat(1.15, h, 1.2, 0, h / 2, 0, shade(c, 0.4)), ...Array.from({ length: Math.floor(h / 0.17) }, (_, k) => flat(1.25, 0.075, 1.28, 0, 0.1 + k * 0.17, 0, shade(c, 0.8 + 0.4 * chance(i, k))))]); } continue; }
    // 308번: 인삼밭의 파란 해가림. 길을 가로지르는 비스듬한 천 줄과 가는 기둥. 줄 간격과 높이는 어림
    // 물가 계측 시설: 땅에 선 두 다리 위의 발판, 난간, 흰 함, 팔 끝의 작은 함, 가는 기둥
    /* 길가 운동 기구: 둥근 머리의 풀빛 기둥 판, 흰 관 손잡이와 발판 */ if (q.kind === 'gym') { one(from, q.lat, 0, [flat(0.09, 1.85, 0.09, -0.32, 0.9, 0, '#6d5a44'), flat(0.09, 1.85, 0.09, 0.32, 0.9, 0, '#6d5a44'), flat(0.62, 0.36, 0.06, 0, 1.7, 0, '#2f6a45'), flat(0.4, 0.5, 0.04, 0, 1.15, 0, '#d9ddd8'), cyl(0.03, 0.03, 1.25, 8, '#e6e8e6', T(-0.16, 0.75, 0.32)), cyl(0.03, 0.03, 1.25, 8, '#e6e8e6', T(0.16, 0.75, 0.32)), flat(0.62, 0.04, 0.04, 0, 1.36, 0.32, '#e6e8e6'), flat(0.2, 0.05, 0.34, -0.16, 0.16, 0.42, '#dfe2e0'), flat(0.2, 0.05, 0.34, 0.16, 0.16, 0.42, '#dfe2e0')]); continue; }
    /* 흰 뾰족 천막 줄: gap 은 한 채의 폭 */ if (q.kind === 'tents') { const w = q.gap ?? 5, h = w / 2; one(from, q.lat, 0, [cyl(0.12, h * 1.414, 1.5, 4, q.tone ?? '#e9ebec', T(0, 3.25, 0, Math.PI / 4)), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cyl(0.035, 0.035, 2.8, 6, '#cfd3d4', T(x * (h - 0.1), 1.2, z * (h - 0.1)))), ...[-1, 1].flatMap((e) => [flat(w, 0.3, 0.03, 0, 2.42, e * (h - 0.02), q.tone ?? '#e9ebec'), flat(0.03, 0.3, w, e * (h - 0.02), 2.42, 0, q.tone ?? '#e9ebec')])]); continue; }
    if (q.kind === 'gauge') { const g: G3[] = [flat(1.7, 0.08, 1.9, 0, -0.2, 0, '#b9bdbc'), ...[[-0.7, -0.8], [0.7, -0.8], [-0.7, 0.8], [0.7, 0.8]].flatMap(([x, z]) => [cyl(0.07, 0.07, 6, 8, '#a9aeae', T(x, -3.2, z)), cyl(0.025, 0.025, 1.1, 6, '#c9cdcc', T(x, 0.35, z))]), ...[0.4, 0.88].flatMap((y) => [flat(1.45, 0.045, 0.045, 0, y, -0.8, '#c9cdcc'), flat(1.45, 0.045, 0.045, 0, y, 0.8, '#c9cdcc'), flat(0.045, 0.045, 1.65, 0.7, y, 0, '#c9cdcc')]), flat(0.45, 0.8, 0.65, -0.1, 1.25, -0.2, '#dfe2e0'), cyl(0.045, 0.045, 3.4, 8, '#b4b9b8', T(-0.1, 1.5, 0.3)), flat(0.5, 0.03, 0.4, -0.1, 3.1, 0.3, '#2c3036'), flat(3.4, 0.07, 0.07, 2.2, 0.75, 0.2, '#c9cdcc'), flat(0.75, 0.4, 0.5, 4, 0.72, 0.2, '#dfe2e0')]; one(from, q.lat, 0, g.map((v) => v.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)))); continue; }
    // 무대 지붕: 네 귀를 낮춘 흰 막과 흰 기둥, 낮은 무대 바닥
    if (q.kind === 'stage') { const L = to - from, D = q.gap!, N = 20, M = 12, pos: number[] = [], idx: number[] = [], P = (u: number, v: number): [number, number, number] => { const k = Math.sqrt(1 - 0.72 * v * v * (0.4 + 0.6 * u * u)), a = u * L / 2 * (1 - 0.1 * v * v), b = v * D / 2 * Math.sqrt(1 - 0.55 * u ** 4); return [b, 4.3 + 3.3 * (1 - u * u * 0.85) * k, a]; };
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...P((i / N) * 2 - 1, (j / M) * 2 - 1));
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1; idx.push(a, b, c, b, c + 1, c, a, c, b, b, c, c + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const e = g.toNonIndexed(); e.computeVertexNormals(); const n = e.attributes.position.count, col = new Float32Array(n * 3).fill(0.84); e.setAttribute('color', new THREE.BufferAttribute(col, 3));
      one((from + to) / 2, q.lat, 0, [e, flat(D * 0.62, 0.7, L * 0.72, 0, 0.35, 0, '#a7a39a'), ...[-1, 1].flatMap((u) => [-0.7, 0.7].map((v) => { const [x, y, z] = P(u * 0.93, v); return cyl(0.14, 0.16, y, 12, '#e4e6e4', T(x, y / 2, z)); }))]); continue; }
    if (q.kind === 'archgate') { const W = '#dfe1dc', arc = (r: number): [number, number][] => Array.from({ length: 13 }, (_, k) => [Math.cos((k / 12) * Math.PI) * r, 1.9 + Math.sin((k / 12) * Math.PI) * r * 0.55]); one((from + to) / 2, q.lat, 0, [-0.35, 0.35].flatMap((x) => [...[-1.8, 1.8].map((z) => flat(0.08, 2.3, 0.08, x, 0.8, z, W)), ...bent(arc(1.8), 0.035, W, x), ...bent(arc(1.4), 0.03, W, x)])); continue; }
    if (q.kind === 'pole') { one(from, q.lat, 0, [cyl(0.15, 0.17, 8.6, 14, '#7e8688', T(0, 4.2, 0)), flat(0.5, 0.95, 0.75, -0.05, 1.45, 0.55, '#8d9698'), flat(0.54, 0.05, 0.8, -0.05, 1.95, 0.55, '#a7afb0')]); continue; }
    if (q.kind === 'sign') { const s = q.sign!, W = s.w, H = s.h, y = s.y, P = (v: number) => V(v, q.lat); one(from, q.lat, 0, s.slab ? [flat(W, y + H / 2, 0.34, 0, (y + H / 2) / 2, 0, s.bg)] : (s.legs ?? [0]).map((z) => cyl(0.04, 0.045, y + H / 2, 8, '#8e9698', T(-z, (y + H / 2) / 2, 0.06)))); const K = Math.round(340 / Math.max(W, H)), tex = signTexture(Math.round(W * K), Math.round(H * K), s.bg, (g) => { const w = W * K, h = H * K; g.strokeStyle = s.fg; g.lineWidth = 3; if (!s.slab) g.strokeRect(5, 5, w - 10, h - 10); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, v, size, c] of s.text) { g.fillStyle = c ?? s.fg; if (t === '@') { const a = size * h, X = x * w, Y = v * h; g.lineWidth = a * 0.09; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(X + e * a * 0.5 + a * 0.3, Y + a * 0.15); g.arc(X + e * a * 0.5, Y + a * 0.15, a * 0.3, 0, 7); } g.moveTo(X - a * 0.5, Y + a * 0.15); g.lineTo(X - a * 0.2, Y - a * 0.35); g.lineTo(X + a * 0.35, Y - a * 0.35); g.lineTo(X + a * 0.5, Y + a * 0.15); g.moveTo(X - a * 0.2, Y - a * 0.35); g.lineTo(X, Y + a * 0.15); g.lineTo(X + a * 0.35, Y - a * 0.35); g.stroke(); continue; } g.font = `700 ${size * h}px ${FONT}`; if (t === '->' || t === '^') { g.save(); g.translate(x * w, v * h); if (t === '->') g.rotate(-Math.PI / 2); const a = size * h; g.fillRect(-a * 0.1, -a * 0.2, a * 0.2, a * 0.7); g.beginPath(); g.moveTo(0, -a * 0.5); g.lineTo(a * 0.32, -a * 0.12); g.lineTo(-a * 0.32, -a * 0.12); g.fill(); g.restore(); } else g.fillText(t, x * w, v * h, w * 0.94); } });
      const m = board(tex, W, H), p = P(from), a = P(Math.min(end, from + 1)); m.position.copy(p).setY(p.y + y); m.rotation.y = Math.atan2(p.x - a.x, p.z - a.z); if (s.slab) m.translateZ(0.19); group.add(m); continue; }
    if (!('side' in q)) continue;
    const kind = q.kind, L = LEN[kind], n = Math.max(1, Math.round((to - from) / L)), d = (to - from) / n, geo = merge(bay(kind, q.up ?? 0, q.tone ?? CURB, q.h ?? 1));
    if (q.line) { q.line.slice(1).forEach(([s1, l1], k) => { const [s0, l0] = q.line![k], A = V(s0 - base, l0), B = V(s1 - base, l1), m = Math.max(1, Math.round(A.distanceTo(B) / L)); for (let i = 0; i < m; i++) { const a = A.clone().lerp(B, i / m), b = A.clone().lerp(B, (i + 1) / m); put(s0 - base, geo.clone().applyMatrix4(place(a, b, L))); } }); continue; }
    for (let i = 0; i < n; i++) { const s = from + i * d, e = s + d, [a, b] = q.side < 0 ? [s, e] : [e, s], P = (v: number) => V(v, edge(v, q.side) + q.side * q.off); put(s, geo.clone().applyMatrix4(place(P(a), P(b), L))); }
  }
  for (const g of chunks.values()) { const m = new THREE.Mesh(merge(g), paint); m.castShadow = m.receiveShadow = true; group.add(m); }
  if (glass.length) { const m = new THREE.Mesh(merge(glass), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, roughness: 0.12, metalness: 0, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 2; group.add(m); }
  return group;

  /** 보: 물마루 턱, 기울어 내려가는 젖은 물받이, 그 밑의 고리 콘크리트와 돌, 넘치는 흰 물. 물받이가 없으면 물 가운데의 돌만 놓는다 */
  function weir(q: Extract<SouthDef, { kind: 'weir' }>) {
    const y0 = route.at(Math.max(0, Math.min(end, q.from - base))).y + q.up, path = resample(q.xz, 1.6).map((p) => ({ ...p, y: y0 })), N = path.length - 1, len = q.xz.reduce((v, p, i, L) => (i ? v + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0), { cap, apron, drop } = q;
    const inside = (L: [number, number][] | undefined, t: number) => (L ?? []).some(([a, b]) => t >= a && t <= b), low = (u: number) => (u <= cap ? 0 : apron ? -Math.min(1, (u - cap) / apron) * drop : -drop), at = (t: number, u: number) => { const f = Math.max(0, Math.min(N - 1e-3, t * N)), i = Math.floor(f), k = f - i, a = path[i], b = path[i + 1]; return [a.x + (b.x - a.x) * k - a.tz * u, a.z + (b.z - a.z) * k + a.tx * u] as const; };
    const mat = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }), 1.2), C = new THREE.Color();
    const ribbon = (section: [number, number][], tint: (t: number, j: number, i: number) => string, k: (t: number, j: number, i: number) => number) => { const g = sweep(path, section), n = section.length, col: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j < n; j++) { C.set(tint(i / N, j, i)).multiplyScalar(k(i / N, j, i)); col.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = section.length > 3; group.add(m); };
    // 물마루: 마른 자리는 허연 콘크리트, 물이 넘는 자리는 젖어 어둡다
    if (cap) ribbon([[0, -1.4], [0, 0], [cap, 0], [cap, -1.4]], (t) => (inside(q.dry, t) ? '#9c937e' : '#4d4e42'), (_t, j, i) => (j === 0 || j === 3 ? 0.55 : 0.86 + 0.26 * chance(i, j)));
    if (apron) ribbon([[cap, -0.08], [cap + apron * 0.35, -drop * 0.35 - 0.02], [cap + apron * 0.7, -drop * 0.7 - 0.02], [cap + apron, -drop - 0.02], [cap + apron + 0.05, -drop - 1.2]], () => q.tone ?? '#4c4b39', (_t, j, i) => (0.72 + 0.5 * chance(Math.floor(i / 2), j + 9)) * (j > 2 ? 0.7 : 1));
    for (const pad of q.pads ?? []) { const c = pad.reduce(([a, b], p) => [a + p[0] / pad.length, b + p[1] / pad.length], [0, 0]), g = new THREE.ShapeGeometry(new THREE.Shape(pad.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let u = 9, best = 1e9; for (const p of path) { const d = Math.hypot(P.getX(i) - p.x, P.getZ(i) - p.z); if (d < best) { best = d; u = d; } } P.setY(i, y0 + low(u) + 0.1); } g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: P.count * 3 }, (_, i) => [0.3, 0.262, 0.195][i % 3] * (0.9 + 0.2 * chance(Math.floor(i / 3), Math.round(c[0])))), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); }
    const X = new THREE.Matrix4(), scatter = (geo: G3, put: ([number, number, number, number, number, string])[]) => { if (!put.length) return; const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }), put.length); put.forEach(([x, y, z, r, h, c], i) => { m.setMatrixAt(i, X.makeRotationY(chance(i, r * 97) * 6.28).scale(new THREE.Vector3(r, h, r * (0.75 + 0.25 * chance(i, 4)))).setPosition(x, y, z)); m.setColorAt(i, C.set(c).multiplyScalar(0.78 + 0.4 * chance(i, 7))); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); };
    // 고리 콘크리트: 어긋나게 놓은 줄. 허연 것은 물 위로 드러나 마른 것, 어두운 것은 젖은 것
    scatter(new THREE.TorusGeometry(0.56, 0.25, 6, 11).rotateX(Math.PI / 2), (q.rings ?? []).flatMap(([a, b, u0, rows, look], k) => Array.from({ length: rows }, (_, r) => { const n = Math.floor(((b - a) * len) / 1.68); return Array.from({ length: n }, (_, i): [number, number, number, number, number, string] | null => { const v = chance(i + r * 71, k + 3), dry = look === 'pale' || (look === 'mix' && r % 2 === 1); if (v > 0.94) return null; const [x, z] = at(a + ((b - a) * (i + 0.5 + (r % 2) * 0.5)) / n, u0 + r * 1.55 + (v - 0.5) * 0.25); return [x, y0 - drop + (dry ? 0.12 : 0.02) + (v - 0.5) * 0.16, z, 1, 1, dry ? '#857e6b' : '#45453c']; }).filter((p) => p !== null); }).flat()));
    // 흩어진 돌: 물 위로 반쯤 드러난다
    const stone = new THREE.IcosahedronGeometry(0.5, 1); { const P = stone.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.8 + 0.34 * chance(Math.round(P.getX(i) * 50), Math.round(P.getY(i) * 50 + P.getZ(i) * 91)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } stone.computeVertexNormals(); }
    scatter(stone, (q.rocks ?? []).flatMap(([a, b, u0, u1, n, look], k) => Array.from({ length: n }, (_, i): [number, number, number, number, number, string] => { const r = (apron || cap ? 0.45 : 0.6) + 0.75 * chance(i, k + 21) ** 2, [x, z] = at(a + (b - a) * chance(i, k + 31), u0 + (u1 - u0) * chance(i, k + 41)); return [x, y0 - drop + 0.02 + r * 0.06, z, r, r * 0.62, look === 'pale' ? '#867e6b' : '#4a493f']; })));
    // 자갈밭: 가장자리는 물에 잠기고 가운데가 물 위로 조금 드러난다
    for (const isle of q.isles ?? []) { const pts = isle.flatMap(([x, z], i): P2[] => { const [u, v] = isle[(i + 1) % isle.length], n = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 1.5)); return Array.from({ length: n }, (_, k): P2 => { const f = k / n, w = (0.5 - chance(i * 31 + k, 61)) * 1.1; return [x + (u - x) * f + w, z + (v - z) * f + w * 0.7]; }); }), n = pts.length;
      // 안쪽 점은 물가에서 떨어진 만큼 높다: 1.2m 칸으로 놓고 물가 밖은 뺀다
      const X0 = Math.min(...pts.map((p) => p[0])) - 1.2, Z0 = Math.min(...pts.map((p) => p[1])) - 1.2, W = Math.ceil((Math.max(...pts.map((p) => p[0])) - X0) / 1.2) + 1, H = Math.ceil((Math.max(...pts.map((p) => p[1])) - Z0) / 1.2) + 1, pos: number[] = [], col: number[] = [], idx: number[] = [], deep: number[] = [];
      for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const x = X0 + i * 1.2, z = Z0 + j * 1.2; let inside = false, d = 1e9; for (let a = 0, b = n - 1; a < n; b = a++) { const [ax, az] = pts[a], [bx, bz] = pts[b]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside; const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k)); } const v = inside ? d : -d; deep.push(v); pos.push(x, y0 + (v < 0 ? v * 0.5 : Math.min(0.34, v * 0.2) + 0.09 * chance(i, j)), z); C.set('#8f8166').multiplyScalar((v < 0.7 ? 0.66 : 0.88) + 0.24 * chance(i + 7, j)); col.push(C.r, C.g, C.b); }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i, b = a + W + 1; if (Math.max(deep[a], deep[a + 1], deep[b], deep[b + 1]) > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); }
    // 넘치는 물: 물마루에서 물받이 끝까지 흰 줄기를 얇게 덮는다
    for (const [a, b, k] of q.falls ?? []) { const n = Math.max(2, Math.ceil(((b - a) * len) / 0.8)), run = Math.max(2, Math.min(apron, 3.4)) + cap, W = 6, pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= W; j++) { const t = a + ((b - a) * i) / n, e = Math.min(1, Math.min(i, n - i) / Math.min(3, n / 3)), v = (j / W) * (0.75 + 0.35 * chance(i, 51)), u = cap * 0.4 + v * run, [x, z] = at(t, u); pos.push(x, y0 + low(u) + 0.05, z); uv.push(((b - a) * len * i) / n / 5, (v * run) / 7); col.push(1, 1, 1, k * (0.25 + 0.75 * e) * [0.35, 0.7, 0.75, 0.6, 0.42, 0.2, 0][j]); if (i && j) { const p = (i - 1) * (W + 1) + j - 1, r = p + W + 1; idx.push(p, p + 1, r, r, p + 1, r + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rapids(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.7, metalness: 0, side: THREE.DoubleSide })); m.renderOrder = 9; group.add(m); }
  }

  /** 지도의 고가: 상판, 강판 들보 넷(또는 콘크리트 상자), 두 줄 기둥. 길을 덮는 기둥은 옆으로 비켜 세운다 */
  function viaduct(q: Extract<SouthDef, { kind: 'viaduct' }>, from: number, to: number) {
    const mid = route.at((from + to) / 2).y + q.up, post = q.tone ?? '#a9aaa6', conc = weathered(new THREE.MeshStandardMaterial({ color: q.tone ?? '#a3a4a0', roughness: 0.9, metalness: 0 }), 1.1), steel = q.girder ? weathered(new THREE.MeshStandardMaterial({ color: q.girder, roughness: 0.6, metalness: 0 }), 0.7) : conc;
    const add = (g: G3, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); group.add(o); }, posts: G3[] = [];
    const lines = q.xz ? [q.xz] : q.pts ? [q.pts.map(([s, l]): [number, number] => { const p = route.offset(Math.max(0, Math.min(end, s - base)), l); return [p.x, p.z]; })] : field.data.vector.roads.filter((r) => r.b && r.n === q.n).map((r) => Array.from({ length: r.p.length / 2 }, (_, i): [number, number] => [r.p[i * 2], r.p[i * 2 + 1]]));
    // 나란한 상행·하행 선을 상판 하나로 합친다: 가운데 줄만 남긴다
    const kept: P2[][] = [], close = (o: P2[], [x, z]: P2) => o.reduce((b, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? p : b)); if (q.one) for (const o of lines.map((l) => resample(l, 6).map((p): P2 => [p.x, p.z])).sort((a, b) => b.length - a.length)) { const twin = kept.findIndex((k) => o.filter((p) => { const c = close(k, p); return Math.hypot(c[0] - p[0], c[1] - p[1]) < 26; }).length > o.length / 2); if (twin < 0) kept.push(o); else kept[twin] = kept[twin].map((p) => { const c = close(o, p), d = Math.hypot(c[0] - p[0], c[1] - p[1]); return d > 4 && d < 26 ? [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2] : p; }); }
    const lined: LineDeck[] = [];
    for (const pts of q.one ? kept : lines) {
      const path = resample(pts, 6); if (!path.some((p) => { const h = route.nearest(p.x, p.z, 130); return h && h.s >= from && h.s <= to; })) continue;
      const N = path.length - 1, g0 = field.natural(path[0].x, path[0].z), g1 = field.natural(path[N].x, path[N].z);
      // 양 끝은 땅에 닿는다: 끝 60m 에서 땅 높이로 잇되 땅이 훨씬 낮으면 그대로 뻗는다
      path.forEach((p, i) => { const k = Math.min(1, (Math.min(i, N - i) * 6) / 90), g = i < N / 2 ? g0 : g1; p.y = q.level ? g0 + ((g1 - g0) * i) / N + 0.4 : mid + Math.max(0, g + 0.4 - mid) * (1 - k); });
      if (q.deck) path.forEach((p, i) => (p.y = q.deck![0] + ((q.deck![1] - q.deck![0]) * i) / N));
      lined.push({ path, w: q.w, kind: 'trunk' });
      const w = q.w, D = q.depth, slab: [number, number][] = [[-w / 2, 1], [-w / 2 + 0.28, 1], [-w / 2 + 0.36, 0], [w / 2 - 0.36, 0], [w / 2 - 0.28, 1], [w / 2, 1], [w / 2, -0.32], [w / 2 - 1, -0.5], [-w / 2 + 1, -0.5], [-w / 2, -0.32]];
      add(sweep(path, slab, 1, true), conc); if (q.road) add(sweep(path.map((p) => ({ ...p, y: p.y + 0.03 })), [[-w / 2 + 0.36, 0], [w / 2 - 0.36, 0]]), weathered(new THREE.MeshStandardMaterial({ color: q.road, roughness: 0.95, metalness: 0 }), 0.9));
      if (q.girder) { add(sweep(path, [[-w / 2 + 1, -0.52], [w / 2 - 1, -0.52]]), q.pier === 'single' ? conc : steel); for (const u of q.pier === 'single' ? [-0.34, 0, 0.34] : [-0.36, -0.12, 0.12, 0.36]) add(sweep(path, [[u * w - 0.22, -0.5], [u * w + 0.22, -0.5], [u * w + 0.22, -D], [u * w - 0.22, -D]], 1, true), steel); const ribs: G3[] = []; path.forEach((p) => { ribs.push(box(w * 0.72, 0.3, 0.12, q.girder!, T(p.x, p.y - D * 0.62, p.z, Math.atan2(p.tx, p.tz)))); }); if (ribs.length) add(merge(ribs), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0 }))); }
      else add(sweep(path, [[-w * 0.3, -0.45], [w * 0.3, -0.45], [w * 0.24, -D], [-w * 0.24, -D]], 1, true), conc);
      if (q.frames) { const g: G3[] = []; for (let i = 2; i < N; i += Math.round(q.frames / 6)) { const p = path[i], m = T(p.x, p.y, p.z, Math.atan2(p.tx, p.tz)); g.push(...[-1, 1].map((e) => box(0.14, 2.5, 0.14, '#d6a312', m.clone().multiply(T(e * w * 0.42, 1.25, 0)))), box(w * 0.9, 0.16, 0.16, '#d6a312', m.clone().multiply(T(0, 2.5, 0))), box(w * 0.86, 0.5, 0.05, '#c4940f', m.clone().multiply(T(0, 2.2, 0)))); } add(merge(g), paint); }
      if (q.frames || q.stone) { const g: G3[] = []; for (let i = 0; i < N; i++) { const p = path[i], t = path[i + 1], d = Math.hypot(t.x - p.x, t.z - p.z), m = T((p.x + t.x) / 2, (p.y + t.y) / 2, (p.z + t.z) / 2, Math.atan2(t.x - p.x, t.z - p.z)); for (const e of [-1, 1]) { if (q.stone) for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) g.push(box(0.05, 0.4, d / 6 - 0.05, shade('#8c8672', 0.55 + 0.6 * chance(i * 6 + k, r + e)), m.clone().multiply(T(e * (w / 2 + 0.01), -0.12 + r * 0.44, (k + (r % 2 ? 0.5 : 0.25)) * (d / 6) - d / 2)))); else g.push(...[0.35, 0.7, 1.05].map((y) => box(0.05, 0.05, d, '#1f8f86', m.clone().multiply(T(e * w * 0.46, y, 0)))), ...[0, 1, 2, 3].map((k) => box(0.05, 1.05, 0.05, '#1f8f86', m.clone().multiply(T(e * w * 0.46, 0.55, (k / 4 - 0.5) * d))))); } } add(merge(g), paint); }
      // 큰 고가: 상판 하나에 굵은 기둥 하나씩. 기둥 자리는 첫 기둥에서 every 마다 참고 자료의 이음매에 맞춘다
      if (q.pier === 'single') { const L = path.reduce((v, p, i) => (i ? v + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0), 0);
        for (let u = q.first ?? q.every; u < L - 4; u += q.every) { const p = path[Math.min(N, Math.round((u / L) * N))], ry = Math.atan2(p.tx, p.tz), low = Math.min(field.natural(p.x, p.z), field.height(p.x, p.z)) - 2, top = p.y - D, H = top - low; if (H < 3) continue;
          const m = T(p.x, 0, p.z, ry), at = (x: number, y: number, z: number) => m.clone().multiply(T(x, y, z));
          posts.push(cyl(1, 1, H, 20, post, at(0, low + H / 2, 0).multiply(new THREE.Matrix4().makeScale(1.75, 1, 1.05))), box(w * 0.62, 0.9, 2.3, post, at(0, top - 0.45, 0)), box(w * 0.46, 0.9, 2.2, post, at(0, top - 1.3, 0)), cyl(0.09, 0.12, 9, 8, '#8f9694', at(-w * 0.48, p.y + 4.5, 0)), box(1.8, 0.1, 0.25, '#8f9694', at(-w * 0.48 + 0.8, p.y + 9, 0))); }
        // 산에 닿는 끝: 굴 어귀의 옹벽과 어두운 굴
        if (q.portal) { const p = path[Math.round(q.portal / 6)], m = T(p.x, p.y, p.z, Math.atan2(p.tx, p.tz)); posts.push(box(w + 6, 24, 1.2, '#a39f93', m.clone().multiply(T(0, -3, -0.4))), box(w - 1.4, 6.2, 0.2, '#1b1c1b', m.clone().multiply(T(0, 3.1, 0.25)))); }
        continue; }
      const step = Math.max(2, Math.round(q.every / 6)); for (let i = step; i < N; i += step) {
        let k = i; for (let t = 0; t < 7; t++) { const p = path[Math.min(N, i + t)], h = route.nearest(p.x, p.z, 30); if (!h || Math.abs(h.lateral) > (route.edge(h.s)[1] - route.edge(h.s)[0]) / 2 + w * 0.36) { k = Math.min(N, i + t); break; } }
        const p = path[k], ry = Math.atan2(p.tx, p.tz), low = Math.min(field.natural(p.x, p.z), field.height(p.x, p.z)) - 2, top = p.y - D, H = top - 1.2 - low; if (H < 3.5) continue;
        if (q.pier === 'round') { for (const e of [-1, 1]) posts.push(cyl(q.thin ?? 0.85, q.thin ?? 0.85, H, 18, post, T(p.x - p.tz * e * w * 0.26, low + H / 2, p.z + p.tx * e * w * 0.26))); posts.push(box(w * 0.86, q.thin ? 0.7 : 1.2, q.thin ? 0.8 : 2, post, T(p.x, top - 0.6, p.z, ry))); }
        else posts.push(box(w * 0.3, H, 2.6, '#b2b3af', T(p.x, low + H / 2, p.z, ry)), box(w * 0.5, 1.4, 2.8, '#b2b3af', T(p.x, top - 0.6, p.z, ry)));
      }
    }
    if (q.w >= 9 && !q.frames && lined.length) group.add(...deckLines(lined));
    if (posts.length) add(merge(posts), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), 1.1));
  }

  /** 자리마다 높이를 적은 다리(spot): 부드러운 곡선 상판에 포장, 차로 줄, 보도, 난간을 얹는다. 땅에 가까운 끝은 옹벽으로 막는다 */
  function span(q: Extract<SouthDef, { kind: 'viaduct' }>) {
    const s0 = (v: number) => Math.max(0, Math.min(end, v - base)), raw = q.spot!.map(([x, z, up]) => { const p = { x, z }; return { x: p.x, z: p.z, y: up === null ? field.height(p.x, p.z) + 0.1 : route.at(s0(q.from)).y + up }; });
    const c = new THREE.CatmullRomCurve3(raw.map((p) => new THREE.Vector3(p.x, p.y, p.z)), false, 'centripetal'), n = Math.max(8, Math.round(c.getLength() / 3)), P = c.getSpacedPoints(n), L = c.getLength() / n;
    const path: Station[] = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x, y: p.y, z: p.z, tx: (b.x - a.x) / d, tz: (b.z - a.z) / d }; });
    // 오르내림이 꺾이지 않게 높이만 한 번 더 고른다
    for (let r = 0; r < 24; r++) { const y = path.map((p) => p.y); for (let i = 1; i < n; i++) path[i].y = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; }
    const w = q.w, D = q.depth, k = q.walk ?? 0, conc = weathered(new THREE.MeshStandardMaterial({ color: q.tone ?? '#a3a4a0', roughness: 0.9, metalness: 0 }), 1.1), tint = (color: string, r = 0.9) => weathered(new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0 }), 0.8);
    const add = (g: G3, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); group.add(o); }, parts: G3[] = [], M = (p: Station, x: number, y: number, z = 0) => T(p.x, p.y, p.z, Math.atan2(p.tx, p.tz)).multiply(T(x, y, z));
    const wall = q.pipe ? 0.22 : 0.95, low = (p: Station) => p.y - field.height(p.x, p.z);
    add(sweep(path, [[-w / 2, 0.02], [w / 2, 0.02], [w / 2, -0.4], [w / 2 - 0.7, -0.5], [-w / 2 + 0.7, -0.5], [-w / 2, -0.4]], 1, true), conc);
    // 난간벽(또는 턱): 다른 상판과 붙는 자리(open)에서는 비운다
    const shut = (e: number, i: number) => !(q.open ?? []).some(([s, a, b]) => s === e && i >= a * n && i < b * n);
    for (const e of [-1, 1]) for (let a = 0; a < n;) { if (!shut(e, a)) { a++; continue; } let b = a; while (b < n && shut(e, b)) b++; add(sweep(path.slice(a, b + 1), ([[-0.14, 0], [-0.14, wall], [0.14, wall], [0.14, 0]] as P2[]).map(([x, y]) => [x + e * (w / 2 - 0.14), y] as P2), 1, true), conc); a = b; }
    const strip = (a: number, b: number, up: number, m: THREE.Material) => add(sweep(path.map((p) => ({ ...p, y: p.y + up })), [[a, 0], [b, 0]]), m);
    strip(-w / 2 + 0.3 + k, w / 2 - 0.3 - k, 0.05, tint(q.road ?? '#74767a', 0.95)); if (k) for (const e of [-1, 1]) add(sweep(path, [[e * (w / 2 - 0.3 - k), 0.02], [e * (w / 2 - 0.3 - k), 0.2], [e * (w / 2 - 0.3), 0.2]].sort((a, b) => a[0] - b[0]) as P2[]), tint('#b3a596'));
    const flush = (i: number, x: number, wd: number, color: string) => { const p = path[i], t = path[i + 1], run = Math.hypot(t.x - p.x, t.z - p.z), rise = t.y - p.y; /* 오르내리는 상판에서도 줄이 노면 밑으로 묻히지 않게 기울인다 */ parts.push(box(wd, 0.02, Math.hypot(run, rise) + 0.02, color, M(p, x, 0.07).multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(rise, run))).multiply(T(0, 0, run / 2)))); };
    for (const [x, color, on] of q.lanes ?? []) for (let i = 0; i < n; i++) if (!on || i % 3 === 0) flush(i, x, 0.14, color);
    // 들보: 강판 넷 또는 콘크리트 상자. 땅에 닿는 끝에서는 옹벽이 된다
    if (q.girder) { const steel = tint(q.girder, 0.6); for (const u of w > 7 ? [-0.36, -0.12, 0.12, 0.36] : [-0.3, 0.3]) add(sweep(path, [[u * w - 0.2, -0.45], [u * w + 0.2, -0.45], [u * w + 0.2, -D], [u * w - 0.2, -D]], 1, true), steel); path.forEach((p) => parts.push(box(w * 0.68, 0.25, 0.1, q.girder!, M(p, 0, -D * 0.62)))); } else add(sweep(path, q.solid ? [[-w / 2 + 0.12, -0.38], [w / 2 - 0.12, -0.38], [w / 2 - 0.12, -D], [-w / 2 + 0.12, -D]] : [[-w * 0.32, -0.45], [w * 0.32, -0.45], [w * 0.26, -D], [-w * 0.26, -D]], 1, true), conc);
    for (let a = 0; a <= n;) { if (low(path[a]) > D + 0.7) { a++; continue; } let b = a; while (b < n && low(path[b + 1]) <= D + 0.7) b++; if (b > a) add(sweep(path.slice(a, b + 1), [[-w / 2 + 0.04, -0.3], [w / 2 - 0.04, -0.3], [w / 2 - 0.04, -D - 2.6], [-w / 2 + 0.04, -D - 2.6]], 1, true), conc); a = b + 1; }
    if (q.pipe) for (const e of [-1, 1]) for (let i = 0; i < n; i++) { if (!shut(e, i)) continue; const p = path[i], t = path[i + 1], d = Math.hypot(t.x - p.x, t.z - p.z), pitch = -Math.atan2(t.y - p.y, d), m = M(p, e * (w / 2 - 0.14), 0).multiply(new THREE.Matrix4().makeRotationX(pitch)); parts.push(box(0.08, 0.95, 0.12, q.pipe, m.clone().multiply(T(0, 0.65, 0)))); for (const y of [0.62, 1.08]) parts.push(box(0.09, 0.09, d + 0.05, q.pipe, m.clone().multiply(T(0, y, d / 2)))); }
    if (q.pole && q.pipe) for (const e of [-1, 1]) path.forEach((p, i) => { if (i < n) for (let k = 0; k < 10; k++) { const t = path[i + 1], f = k / 10; parts.push(box(0.03, 0.8, 0.03, q.pipe!, M({ ...p, x: p.x + (t.x - p.x) * f, y: p.y + (t.y - p.y) * f, z: p.z + (t.z - p.z) * f }, e * (w / 2 - 0.14), 0.62))); } }); // 흰 살대 울타리
    // 벽 기둥(64.49km): 길과 나란한 노란 벽, 양 옆의 어두운 네모 판(그림은 옮기지 않는다), 앞뒤의 주황 받침과 검정·흰 띠
    const wallPier = (p: Station, foot: number, H: number) => { const s = route.nearest(p.x, p.z, 30)!.s, a = route.at(Math.max(0, s - 2)), b = route.at(Math.min(end, s + 2)), y = field.height(p.x, p.z), m = T(p.x, 0, p.z, Math.atan2(b.x - a.x, b.z - a.z)), at = (wd: number, h: number, d: number, x: number, cy: number, z: number, c: string) => parts.push(box(wd, h, d, c, m.clone().multiply(T(x, cy, z)))); at(1.2, H, 4.4, 0, foot + H / 2, 0, q.pole!);
      for (const e of [-1, 1]) { at(0.06, 1.9, 3, e * 0.6, y + 2, 0, '#5a4326'); at(0.08, 1.6, 2.7, e * 0.6, y + 2, 0, '#2f4d45'); at(1, 0.85, 0.7, 0, y + 0.4, e * 2.55, '#c9771f'); for (let k = 0; k < 5; k++) at(0.17, 0.5, 0.03, -0.38 + k * 0.19, y + 0.34, e * 2.91, k % 2 ? '#e4e2da' : '#1c1d1e'); } };
    // 교각: 길과 다른 길을 덮으면 앞으로 비켜 세운다
    const post = q.tone ?? '#a9aaa6', clear = (p: Station) => { const h = route.nearest(p.x, p.z, 30); return !h || Math.abs(h.lateral) > (q.wall ? 3.8 : 3 + w * 0.36); };
    for (let u = q.first ?? q.every; u < n * L - 6; u += q.every) { let i = Math.min(n, Math.round(u / L)); for (let t = 0; t < 7 && !clear(path[i]); t++) i = Math.min(n, i + 1); const p = path[i], foot = Math.min(field.natural(p.x, p.z), field.height(p.x, p.z)) - 2, top = p.y - D, H = top - foot; if (H < 3.6 || !clear(p)) continue; const ry = Math.atan2(p.tx, p.tz);
      if (q.wall) { wallPier(p, foot, H); continue; }
      if (q.pier === 'round') { for (const e of w > 7 ? [-1, 1] : [0]) parts.push(cyl(q.thin ?? 0.7, q.thin ?? 0.7, H, 16, post, T(p.x - p.tz * e * w * 0.26, foot + H / 2, p.z + p.tx * e * w * 0.26))); } else { parts.push(box(w * 0.4, H, 1.5, q.pole ?? post, T(p.x, foot + H / 2, p.z, ry)));
        if (q.pole) { const y = field.height(p.x, p.z); parts.push(...Array.from({ length: 24 }, (_, i) => box(0.36, 0.85, 0.24, i % 2 ? '#191a1b' : '#d9a514', T(p.x, y + 0.36, p.z, (i * Math.PI) / 12).multiply(T(0, 0, 1.3)))), cyl(1.36, 1.36, 0.84, 24, '#a9a69c', T(p.x, y + 0.36, p.z))); } } parts.push(box(w * 0.86, 0.9, 1.7, post, T(p.x, top - 0.4, p.z, ry))); }
    if (parts.length) add(merge(parts), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 0.8));
  }

  /** 개울: 줄을 6m 마다 나눠 평평한 띠를 놓는다. 높이는 길을 따라 부드럽게 내려간다 */
  function creek(q: Extract<SouthDef, { kind: 'creek' }>) {
    if (q.area) { const g = new THREE.ShapeGeometry(new THREE.Shape(q.area.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, route.at(Math.max(0, Math.min(end, q.pts[0][0] - base))).y + q.dy, 0), m = new THREE.Mesh(g, creekMat(sky, noise)); if (q.area.some((v) => v[2])) { const at = g.attributes.position, up = new Map(q.area.map(([x, z, y]) => [`${Math.fround(x)},${Math.fround(z)}`, y ?? 0])); for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + (up.get(`${at.getX(i)},${at.getZ(i)}`) ?? 0)); } m.onBeforeRender = () => { (m.material as THREE.ShaderMaterial).uniforms.uTime.value = performance.now() / 1000; }; group.add(m); return; }
    const world = q.flow, pts = world ? [] : q.pts.map(([s, l, st]) => [Math.max(-40, Math.min(end + 40, s - base)), l, st] as const).filter(([s]) => s >= 0 && s <= end); if (!world && pts.length < 2) return;
    const raw: [number, number][] = [], ys: number[] = [], level = route.at(Math.max(0, Math.min(end, q.pts[0][0] - base))).y + q.dy;
    if (world) for (const p of resample(world, 5)) { raw.push([p.x, p.z]); ys.push(level); }
    pts.slice(1).forEach(([s1, l1, st], i) => { const [s0, l0] = pts[i];
      if (st) { const a = route.offset(s0, l0), b = route.offset(s1, l1), n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 5)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; raw.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]); ys.push(a.y + (b.y - a.y) * t + q.dy); } return; }
      const n = Math.max(2, Math.round((s1 - s0) / 5)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, f = t * t * (3 - 2 * t), s = s0 + (s1 - s0) * t, p = route.offset(s, l0 + (l1 - l0) * f); raw.push([p.x, p.z]); ys.push(route.at(s).y + q.dy); } });
    for (let r = 0; r < 60; r++) for (let i = 1; i < ys.length - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4;
    const path: Station[] = raw.map(([x, z], i) => { const a = raw[Math.max(0, i - 3)], b = raw[Math.min(raw.length - 1, i + 3)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, y: ys[i], tx: (b[0] - a[0]) / d, tz: (b[1] - a[1]) / d }; });
    const m = new THREE.Mesh(sweep(path, [[-q.w, 0], [q.w, 0]]), creekMat(sky, noise)); m.onBeforeRender = () => { (m.material as THREE.ShaderMaterial).uniforms.uTime.value = performance.now() / 1000; }; group.add(m);
  }
}
