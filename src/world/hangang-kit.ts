import * as THREE from 'three';
import { lerp, rng } from '../core/math';
import { beamMatrix, box, cyl, T, tint } from './geo';
import { canvasTexture } from './textures';

/** 한강 길가에서 가까이 보이는 것. 모양과 색은 참고 자료를 확대해 따랐다 */
type G = THREE.BufferGeometry;

export type HanSkin = 'slab' | 'faded' | 'paver' | 'brick' | 'rust' | 'dirt' | /** 햇볕에 바랜 흙 포장: 회백색에 붉은 기가 조금 */ 'pale' | 'orange' | 'rose' | 'check' | 'cobble' | /** 물가에 넓적하게 깐 밝은 회색 큰 돌(49.9km) */ 'pitch' | 'tarmac' | 'speck' | 'grass' | /** 짧게 말라붙은 풀밭 */ 'straw' | 'mulch' | 'holes' | /** 둑 비탈에 줄지어 박힌 네모 콘크리트 블록(157·160번) */ 'bankblock';
/** 나란한 길의 겉: 살구빛이 바래 벗겨진 콘크리트(33~35번), 베이지빛 회색 작은 블록(11번), 옅은 붉은 벽돌(10번). 한 장이 4m */
export const skin = (k: HanSkin) => canvasTexture(1024, 1024, (g) => {
  const r = rng(k === 'faded' ? 41 : k === 'paver' ? 43 : k === 'brick' ? 47 : k === 'rust' ? 61 : 67), blot = (n: number, c: string[], s0: number, s1: number) => { for (let i = 0; i < n; i++) { const x = r() * 1024, y = r() * 1024, s = s0 + r() * r() * s1; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { if (x + ox < -s * 3 || x + ox > 1024 + s * 3 || y + oy < -s * 3 || y + oy > 1024 + s * 3) continue; g.fillStyle = c[i % c.length]; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * (1 + (i % 5) * 0.5), 0, 0, 7); g.fill(); } } };
  if (k === 'faded') {
    g.fillStyle = '#c9b193'; g.fillRect(0, 0, 1024, 1024);
    blot(260, ['rgba(204,146,104,.10)', 'rgba(210,190,162,.12)', 'rgba(176,160,140,.10)'], 20, 110); blot(420, ['rgba(203,138,94,.16)', 'rgba(150,140,126,.12)', 'rgba(216,200,174,.14)'], 3, 26);
  } else if (k === 'rust') {
    // 밤빛으로 칠한 콘크리트: 가로 줄눈과 가는 금
    g.fillStyle = '#a07a64'; g.fillRect(0, 0, 1024, 1024); blot(260, ['rgba(120,78,60,.12)', 'rgba(160,122,102,.12)', 'rgba(96,74,64,.10)'], 14, 90);
    g.strokeStyle = 'rgba(58,40,32,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let e = 0; e < 14; e++) g.lineTo((x += (r() - 0.5) * 46), (y += r() * 30)); g.stroke(); }
    g.fillStyle = 'rgba(60,42,34,.55)'; g.fillRect(0, 300, 1024, 4); g.fillRect(0, 812, 1024, 4);
  } else if (k === 'speck') {
    // 옅은 회색 작은 블록에 짙은 블록이 드문드문 박힌 바닥(37번)
    const w = 1024 / 20, h = 1024 / 40; g.fillStyle = '#8f9092'; g.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 40; j++) for (let i = -1; i < 20; i++) { const v = 176 + r() * 20; g.fillStyle = `rgb(${v},${v},${v + 2})`; const x = (i + (j % 2) / 2) * w; for (const o of i < 0 ? [0, 1024] : [0]) g.fillRect(x + o + 1, j * h + 1, w - 2, h - 2); }
    for (let j = 1; j < 40; j += 3) for (let i = 0; i < 20; i++) if (r() < 0.11) { g.fillStyle = ['#5c5d61', '#66676b', '#55565a'][i % 3]; g.fillRect((i + (j % 2) / 2) * w + 1, j * h + 1, w - 2, h * 1.6); }
    blot(160, ['rgba(120,116,108,.06)', 'rgba(230,228,222,.06)'], 16, 90);
  } else if (k === 'holes') {
    // 띠의 한가운데가 그림의 왼쪽 끝이다. 1m 토막마다 길쭉한 구멍이 두 줄로 엇갈린다
    g.fillStyle = '#978d7d'; g.fillRect(0, 0, 1024, 1024); blot(260, ['rgba(92,84,70,.14)', 'rgba(196,186,166,.12)'], 8, 60);
    for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(66,60,50,.8)'; g.fillRect(0, j * 256, 1024, 4); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) for (const o of [0, 1024]) { const x = e * 34 + o, y = j * 256 + 36 + i * 62 + (e > 0 ? 16 : 0); g.fillStyle = '#8b8375'; g.beginPath(); g.roundRect(x - 23, y - 11, 46, 26, 11); g.fill(); g.fillStyle = '#26231e'; g.beginPath(); g.roundRect(x - 20, y - 9, 40, 20, 9); g.fill(); } }
  } else if (k === 'mulch') {
    // 화단에 깐 나무껍질 조각(125번): 짙은 흙 위에 길쭉한 조각이 겹친다
    g.fillStyle = '#4a372c'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) { const v = r(), a = r() * 6.3, l = 5 + r() * 13, w = 3 + r() * 6; g.save(); g.translate(r() * 1024, r() * 1024); g.rotate(a); g.fillStyle = 'rgba(24,16,12,.45)'; g.fillRect(-l + 1.5, -w / 2 + 2, l * 2, w); g.fillStyle = v < 0.45 ? '#6b4c3b' : v < 0.7 ? '#8a6650' : v < 0.88 ? '#543c30' : '#a98a70'; g.fillRect(-l, -w / 2, l * 2, w); g.restore(); }
  } else if (k === 'grass') {
    // 깎은 잔디: 얼룩진 바탕에 짧은 잎(회전교차로의 섬)
    g.fillStyle = '#5f6e36'; g.fillRect(0, 0, 1024, 1024); blot(200, ['rgba(120,124,62,.16)', 'rgba(62,82,36,.18)', 'rgba(142,134,84,.12)'], 30, 120); g.lineWidth = 2.2;
    for (let i = 0; i < 30000; i++) { const x = r() * 1024, y = r() * 1024, a = r() * 6.3, l = 6 + r() * 12, v = r(); g.strokeStyle = v < 0.45 ? 'rgba(64,84,36,.55)' : v < 0.85 ? 'rgba(128,142,66,.5)' : 'rgba(168,160,98,.5)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  } else if (k === 'straw') {
    // 밟혀 짧게 마른 풀밭: 흙이 비치는 누런 바탕에 볏짚빛 잎이 이리저리 눕고 드문드문 풀빛이 남았다
    g.fillStyle = '#978b72'; g.fillRect(0, 0, 1024, 1024); blot(300, ['rgba(116,104,80,.20)', 'rgba(176,164,132,.18)', 'rgba(116,116,72,.14)'], 8, 46); g.lineWidth = 1.7;
    for (let i = 0; i < 52000; i++) { const x = r() * 1024, y = r() * 1024, a = r() * 6.3, l = 4 + r() * 9, v = r(); g.strokeStyle = v < 0.34 ? 'rgba(92,82,60,.55)' : v < 0.8 ? 'rgba(190,176,138,.5)' : v < 0.93 ? 'rgba(214,202,166,.55)' : 'rgba(120,124,66,.55)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  } else if (k === 'bankblock') {
    // 그림의 세로가 노선 방향이다. 0.8 x 0.5m 블록이 줄마다 반 칸씩 엇갈리고, 블록마다 테가 파이고 틈에 흙과 이끼가 찼다
    g.fillStyle = '#4a4638'; g.fillRect(0, 0, 1024, 1024); blot(300, ['rgba(92,104,52,.30)', 'rgba(34,30,22,.25)', 'rgba(120,112,70,.18)'], 8, 46);
    const W = 128, H = 1024 / 5; for (let i = 0; i < 8; i++) for (let j = -1; j < 5; j++) { const v = 104 + r() * 30, x = i * W + 9, y = (j + (i % 2) / 2) * H + 8, w = W - 24, h = H - 18; for (const o of j < 0 ? [0, 1024] : [0]) { g.fillStyle = 'rgba(24,21,15,.65)'; g.fillRect(x + 5, y + o + 6, w + 5, h + 3); g.fillStyle = `rgb(${v * 0.78},${v * 0.75},${v * 0.66})`; g.fillRect(x, y + o, w, h); g.fillStyle = `rgb(${v + 10},${v + 6},${v - 8})`; g.fillRect(x + 13, y + o + 13, w - 26, h - 26); g.fillStyle = `rgba(${v + 60},${v + 56},${v + 38},.5)`; g.fillRect(x + 13, y + o + 13, w - 26, 5); g.fillRect(x + 13, y + o + 13, 5, h - 26); } }
    blot(190, ['rgba(96,110,46,.34)', 'rgba(70,82,38,.30)', 'rgba(60,54,40,.22)'], 6, 30);
  } else if (k === 'cobble' || k === 'pitch') {
    const pale = k === 'pitch';
    // 크기가 고르지 않은 넓적한 돌을 붙인 비탈: 짙은 갈색 돌, 조금 옅은 메움 테, 틈의 흙과 풀
    g.fillStyle = pale ? '#85826f' : '#5b4f3f'; g.fillRect(0, 0, 1024, 1024); blot(260, ['rgba(40,32,24,.16)', pale ? 'rgba(92,112,58,.3)' : 'rgba(128,112,90,.12)'], 8, 50);
    const put: [number, number, number][] = [], near = (x: number, y: number) => Math.min(...put.map(([a, b, q]) => Math.hypot(Math.min(Math.abs(a - x), 1024 - Math.abs(a - x)), Math.min(Math.abs(b - y), 1024 - Math.abs(b - y))) - q), 999);
    for (const [lo, hi, tries] of [[118, 150, 60], [84, 112, 260], [50, 76, 900], [26, 40, 1600]]) for (let i = 0; i < tries; i++) { const x = r() * 1024, y = r() * 1024, q = lo + r() * (hi - lo); if (near(x, y) > q * 0.94) put.push([x, y, q]); }
    for (const [x, y, q] of put) { const n = 9 + Math.floor(r() * 4), a0 = r() * 6.3, flat = 0.82 + r() * 0.2, R = Array.from({ length: n }, () => q * (0.88 + r() * 0.16)), v = pale ? 158 + r() * 46 : 78 + r() * 26, path = (k2: number, ox: number, oy: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI * 2, b = a0 + ((i + 0.5) / n) * Math.PI * 2, w = (R[i % n] + R[(i + 1) % n]) / 2, P = [x + ox + Math.cos(a) * R[i % n] * k2, y + oy + Math.sin(a) * R[i % n] * k2 * flat], M = [x + ox + Math.cos(b) * w * k2, y + oy + Math.sin(b) * w * k2 * flat]; if (i === 0) g.moveTo(M[0], M[1]); else g.quadraticCurveTo(P[0], P[1], M[0], M[1]); } g.closePath(); };
      for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { if (x + ox < -q * 1.2 || x + ox > 1024 + q * 1.2 || y + oy < -q * 1.2 || y + oy > 1024 + q * 1.2) continue; path(1.04, ox, oy); g.lineWidth = 9; g.strokeStyle = pale ? 'rgba(52,50,40,.3)' : 'rgba(34,27,20,.42)'; g.stroke(); path(1, ox, oy); g.lineWidth = 6; g.strokeStyle = pale ? 'rgba(122,120,106,.45)' : 'rgba(128,113,91,.45)'; g.stroke(); g.fillStyle = pale ? `rgb(${v + 2},${v},${v - 8})` : `rgb(${v + 12},${v},${v - 18})`; g.fill(); } }
    blot(420, ['rgba(60,68,32,.14)', 'rgba(38,30,22,.14)', 'rgba(150,134,108,.09)'], 5, 46);
  } else if (k === 'orange' || k === 'rose' || k === 'check' || k === 'tarmac') {
    // 색을 입힌 아스팔트: 잔 알갱이와 옅은 얼룩
    g.fillStyle = k === 'orange' ? '#cd8c48' : k === 'tarmac' ? '#908e8a' : k === 'check' ? '#88503f' : '#a06a5c'; g.fillRect(0, 0, 1024, 1024);
    if (k === 'check') for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { g.fillStyle = '#74716c'; g.fillRect(i * 512 + (j % 2) * 256 + 12, j * 256 + 10, 150, 128); }
    blot(160, k === 'tarmac' ? ['rgba(70,70,70,.06)', 'rgba(200,198,190,.06)'] : ['rgba(110,70,48,.07)', 'rgba(232,190,150,.07)'], 20, 110);
    for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? (k === 'tarmac' ? 'rgba(50,50,50,.2)' : 'rgba(70,44,34,.22)') : k === 'tarmac' ? 'rgba(220,218,210,.18)' : 'rgba(240,206,176,.2)'; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 2.5, 2 + r() * 2.5); }
  } else if (k === 'dirt' || k === 'pale') {
    g.fillStyle = k === 'pale' ? '#c6bbab' : '#c4b193'; g.fillRect(0, 0, 1024, 1024); blot(420, ['rgba(150,128,98,.13)', 'rgba(206,190,160,.13)', 'rgba(128,110,84,.09)'], 10, 100);
    for (let i = 0; i < 2600; i++) { const v = 90 + r() * 110; g.fillStyle = `rgba(${v},${v * 0.9},${v * 0.74},.5)`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 0.8 + r() * 2.4, 0, 7); g.fill(); }
  } else {
    const w = k === 'brick' ? 1024 / 18 : k === 'slab' ? 1024 / 8 : 1024 / 20, h = k === 'brick' ? 1024 / 36 : k === 'slab' ? 1024 / 16 : 1024 / 40;
    g.fillStyle = k === 'brick' ? '#a28d82' : k === 'slab' ? '#5f6163' : '#8d8778'; g.fillRect(0, 0, 1024, 1024);
    const tone = k === 'brick' ? ['#c3a094', '#c9a99c', '#bb978c', '#c8a48f', '#cdb1a3', '#b99385'] : k === 'slab' ? ['#8b8d8f', '#838587', '#939597', '#888a8b', '#7d7f82'] : ['#aaa492', '#a29c8b', '#b0a997', '#a69f8c', '#9d9888'];
    for (let j = 0; j < 1024 / h; j++) for (let i = -1; i < 1024 / w; i++) { g.fillStyle = tone[Math.floor(r() * tone.length)]; const x = (i + (j % 2) / 2) * w; g.fillRect(x + 1, j * h + 1, w - 2, h - 2); if (i < 0) g.fillRect(x + 1025, j * h + 1, w - 2, h - 2); }
    blot(200, ['rgba(90,80,66,.05)', 'rgba(225,215,198,.06)'], 16, 90);
  }
  for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 255 : 40; g.fillStyle = `rgba(${v},${v},${v},${0.02 + r() * 0.05})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3); }
}, true);

/** 이끼 끼고 이가 빠진 낮은 콘크리트 턱. 가로 6m 에 토막 여섯 */
export const oldCurb = () => canvasTexture(1024, 128, (g) => {
  const r = rng(53); g.fillStyle = '#8f8a7a'; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 1500; i++) { const c = ['rgba(92,96,58,', 'rgba(60,54,42,', 'rgba(186,180,164,', 'rgba(108,112,72,'][i % 4], s = 2 + r() * r() * 26; g.fillStyle = `${c}${0.06 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * 1024, r() * 128, s, s * 0.5, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) { const x = i * 170.6 + r() * 8; g.fillStyle = 'rgba(38,34,24,.75)'; g.fillRect(x, 0, 3 + r() * 4, 128); g.fillStyle = 'rgba(52,46,32,.6)'; g.beginPath(); g.ellipse(x, r() < 0.5 ? 30 : 74, 12 + r() * 22, 8 + r() * 10, 0, 0, 7); g.fill(); }
}, true);

/** 때와 물 자국이 밴 낮은 벽. 가로 9m 에 이음매 셋 */
export const lowWall = () => canvasTexture(1024, 128, (g) => {
  const r = rng(59); g.fillStyle = '#8a8a81'; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 1800; i++) { const c = ['rgba(60,60,52,', 'rgba(176,174,162,', 'rgba(98,94,78,'][i % 3], s = 1.5 + r() * r() * 18; g.fillStyle = `${c}${0.05 + r() * 0.13})`; g.beginPath(); g.ellipse(r() * 1024, r() * 128, s, s * 0.7, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = r() * 1024, l = 14 + r() * 70, q = g.createLinearGradient(0, 14, 0, 14 + l); q.addColorStop(0, 'rgba(44,44,36,.3)'); q.addColorStop(1, 'rgba(44,44,36,0)'); g.fillStyle = q; g.fillRect(x, 14, 3 + r() * 14, l); }
  for (const x of [170, 511, 852]) { g.fillStyle = 'rgba(34,33,27,.7)'; g.fillRect(x, 0, 3, 128); }
}, true);

/** 자전거길 가로등: 콘크리트 받침, 볼트 넷, 위로 가늘어지는 짙은 기둥, 꼭대기에서 바로 뻗은 납작한 등. k 는 길 쪽(-1 왼쪽, 1 오른쪽) */
export function pathLamp(H: number, k: number, bands: boolean): G[] {
  const c = '#5d5c59', g: G[] = [box(0.44, 0.34, 0.44, '#8f8b7f', T(0, 0.03, 0)), cyl(0.17, 0.17, 0.03, 14, c, T(0, 0.215, 0)), cyl(0.088, 0.16, 0.12, 12, c, T(0, 0.28, 0)), cyl(0.05, 0.088, H - 0.2, 14, c, T(0, 0.2 + (H - 0.2) / 2, 0)), cyl(0.056, 0.056, 0.05, 12, '#4c4b49', T(0, H + 0.02, 0)), cyl(0.063, 0.063, 0.32, 12, '#4c4b49', T(0, H - 0.22, 0)), box(0.012, 0.3, 0.09, '#4c4b49', T(k * 0.082, 0.75, 0))];
  for (const x of [-0.11, 0.11]) for (const z of [-0.11, 0.11]) g.push(cyl(0.022, 0.026, 0.07, 8, '#cfcdc2', T(x, 0.26, z)));
  const head = new THREE.BoxGeometry(1.05, 0.075, 0.3, 1, 1, 1).toNonIndexed(), p = head.attributes.position;
  // 기둥 쪽은 좁고 두껍고, 끝으로 갈수록 넓고 얇다
  for (let i = 0; i < p.count; i++) { const e = p.getX(i) * k > 0; p.setZ(i, p.getZ(i) * (e ? 1 : 0.42)); if (!e && p.getY(i) > 0) p.setY(i, 0.075); } head.computeVertexNormals();
  g.push(tint(head, '#53524f', T(k * 0.56, H - 0.1, 0, 0, 0, k * 0.05)), box(0.56, 0.012, 0.2, '#d8d6c8', T(k * 0.74, H - 0.128, 0, 0, 0, k * 0.05)));
  if (bands) g.push(cyl(0.089, 0.09, 0.05, 14, '#cf9a26', T(0, 1.12, 0)), cyl(0.085, 0.086, 0.05, 14, '#cf9a26', T(0, 1.72, 0)), box(0.17, 0.26, 0.02, '#c9ccca', T(0, 2.72, 0.09)));
  return g;
}

/** 찻길 가로등: 10m 기둥, 가로 팔과 그것을 당기는 가는 줄, 둥글납작한 등. arms 는 팔이 뻗는 쪽 */
export function roadLamp(y: number, arms: number[]): G[] {
  const c = '#7f8688', g: G[] = [cyl(0.24, 0.24, 0.05, 12, c, T(0, y + 0.03, 0)), cyl(0.065, 0.13, 10, 12, c, T(0, y + 5, 0))];
  for (const e of arms) { const top = new THREE.SphereGeometry(0.36, 14, 8); top.scale(1.15, 0.2, 0.55); g.push(cyl(0.032, 0.045, 2.1, 8, c, T(e * 1.02, y + 9.62, 0, 0, 0, e * (Math.PI / 2 + 0.03))), cyl(0.01, 0.01, 1.5, 5, c, T(e * 0.72, y + 9.8, 0, 0, 0, e * (Math.PI / 2 - 0.2))), tint(top, '#565b5d', T(e * 2.32, y + 9.66, 0))); }
  return g;
}


/** 여의도 서울마리나(45번 왼쪽): OSM 윤곽(47×28m 타원)에 참고 자료의 파란 처마, 유리 띠, 흰 층 줄, 배 옆구리처럼 굽은 옆모습. 높이 21m 와 뒷면은 어림 */
export function marinaHall(): G[] {
  const N = 56, A = 23.8, B = 14.1, out: G[] = [];
  const ring = (rows: [number, number][], c: string) => { const pos: number[] = [], idx: number[] = []; rows.forEach(([y, k], j) => { for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.cos(a) * A * k, y, Math.sin(a) * B * k); if (j && i) { const p = (j - 1) * (N + 1) + i - 1; idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); out.push(tint(g.toNonIndexed(), c)); };
  const wall = (y: number) => 0.9 + 0.1 * Math.sin(Math.min(1, y / 13) * Math.PI * 0.62);
  ring([[-1, 0.9], [0.9, wall(0.9)]], '#a9aaa6');
  for (let f = 0; f < 4; f++) { const y = 0.9 + f * 4.1, e = y + 3.35; ring([[y, wall(y) - 0.004], [(y + e) / 2, wall((y + e) / 2) - 0.004], [e, wall(e) - 0.004]], f === 3 ? '#3c4c59' : f % 2 ? '#4d6679' : '#567085'); ring([[e, wall(e)], [e + 0.75, wall(e + 0.75)]], '#c9ced1'); }
  // 넓게 내민 파란 처마와 낮은 지붕
  ring([[17.3, 0.96], [17.2, 1.05], [18.1, 1.065], [19, 1.03]], '#3d6b9d'); ring([[19, 1.03], [20.2, 0.8], [20.9, 0.42], [21, 0.001]], '#7f97ab');
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; for (let f = 0; f < 4; f++) { const y = 0.9 + f * 4.1 + 1.68, k = wall(y) + 0.001; out.push(box(0.1, 3.4, 0.14, '#aeb8be', T(Math.cos(a) * A * k, y, Math.sin(a) * B * k, -a))); } }
  return out.map((g) => (g.index ? g.toNonIndexed() : g));
}


/** 자전거 그림(파란 표지 속 흰 선). 가운데가 0, 바퀴 사이가 1 */
const bicycle = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  g.save(); g.translate(x, y); g.scale(-k, k); g.strokeStyle = '#eef3f6'; g.fillStyle = '#eef3f6'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 0.055;
  const path = (...p: [number, number][]) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  for (const e of [-0.5, 0.5]) { g.beginPath(); g.arc(e, 0.2, 0.27, 0, 7); g.stroke(); }
  path([-0.5, 0.2], [-0.22, -0.2], [0.3, -0.2], [0.02, 0.2], [-0.5, 0.2]); path([-0.28, -0.32], [0.02, 0.2]); path([0.5, 0.2], [0.25, -0.38]);
  path([-0.38, -0.33], [-0.18, -0.33]); g.beginPath(); g.moveTo(0.25, -0.38); g.lineTo(0.12, -0.44); g.arc(0.14, -0.36, 0.08, -1.6, 1.4, true); g.stroke();
  g.beginPath(); g.arc(0.02, 0.2, 0.085, 0, 7); g.fill(); g.restore();
};
/** 둥근 교통표지의 앞면: 파란 자전거 표지, 붉은 테의 속도 제한 */
/** 공원 주차장 안내판(41번): 짙은 판에 흰 글씨 */
export const lotSign = () => canvasTexture(384, 208, (g) => { g.fillStyle = '#22262a'; g.fillRect(0, 0, 384, 208); g.strokeStyle = '#8d9296'; g.lineWidth = 3; g.strokeRect(5, 5, 374, 198); g.fillStyle = '#eef0ee'; g.textAlign = 'center'; g.font = '700 26px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; g.fillText('양화', 192, 48); g.font = '800 58px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; g.fillText('2 주차장', 192, 112); g.fillStyle = '#c9cdca'; g.fillRect(30, 140, 34, 34); g.fillStyle = '#9ea4a6'; g.fillRect(80, 146, 120, 8); g.fillRect(80, 162, 96, 8); g.fillStyle = '#c79a3a'; g.fillRect(230, 150, 120, 10); });
/** 장식 난간의 글귀판(149~177번): 참고 자료에서 읽히는 글귀 셋 */
export const SLOGANS = ['지구건강', '여유로운세상을', '우리건강', '자전거문화'];
export const slogan = (t: string) => canvasTexture(384, 72, (g) => { g.fillStyle = '#d9dad6'; g.fillRect(0, 0, 384, 72); g.fillStyle = '#34383a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${t.length > 5 ? 44 : 50}px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`; g.fillText(t, 192, 38, 350); });
/** 나들목 안내판: 초록 바탕에 이름 두 줄과 오른쪽 화살표 */
/** 기둥에 붙인 다리 이름 표지(88번 자료의 네 줄) */
export const bridgeSign = () => canvasTexture(512, 352, (g) => { const F = '"Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; g.fillStyle = '#1c2f8a'; g.fillRect(0, 0, 512, 352); g.strokeStyle = '#dfe4ee'; g.lineWidth = 5; g.strokeRect(7, 7, 498, 338); g.fillStyle = '#eef1f6'; g.textAlign = 'center'; for (const [t, y, z, w] of [['동 호 대 교', 104, 76, 310], ['Donghodaegyo(Bridge)', 172, 46, 410], ['东 湖 大 桥', 238, 46, 250], ['ドンホ(東湖) 大橋', 304, 46, 350]] as const) { g.font = `${z > 60 ? 700 : 500} ${z}px ${F}`; g.fillText(t, 256, y, w); } });
export const gateSign = (a: string, b: string) => canvasTexture(320, 256, (g) => { const F = '"Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; g.fillStyle = '#138a6a'; g.fillRect(0, 0, 320, 256); g.strokeStyle = '#e8efe9'; g.lineWidth = 5; g.strokeRect(6, 6, 308, 244); g.fillStyle = '#f2f5f1'; g.textAlign = 'center'; g.font = `700 54px ${F}`; g.fillText(a, 160, 78, 270); g.font = `700 46px ${F}`; g.fillText(b, 160, 136, 270); g.fillRect(70, 182, 130, 22); g.beginPath(); g.moveTo(196, 164); g.lineTo(256, 193); g.lineTo(196, 222); g.fill(); });
export const roundSign = (kind: 'bike' | '20' | 'noped') => canvasTexture(256, 256, (g) => {
  const disc = (r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); };
  if (kind === 'bike') { disc(128, '#dfe7ec'); disc(121, '#2f74c9'); bicycle(g, 128, 124, 122); return; }
  disc(128, '#e4dedb'); disc(124, '#8e1d20'); disc(92, '#f1f0ec');
  if (kind === 'noped') { g.strokeStyle = g.fillStyle = '#1c1c1c'; g.lineCap = 'round'; g.beginPath(); g.arc(130, 72, 14, 0, 7); g.fill(); g.lineWidth = 24; g.beginPath(); g.moveTo(128, 104); g.lineTo(126, 142); g.stroke(); g.lineWidth = 14; for (const q of [[126, 142, 108, 190], [126, 142, 152, 188], [128, 104, 98, 132], [128, 104, 158, 130]]) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); } g.strokeStyle = '#8e1d20'; g.lineWidth = 20; g.beginPath(); g.moveTo(66, 66); g.lineTo(190, 190); g.stroke(); return; } g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(128, 134); g.scale(0.74, 1); g.font = '700 128px "Helvetica Neue", Arial, "Noto Sans KR", sans-serif'; g.fillText('20', 0, 0);
});
/** 노면 글씨: 줄마다 폭을 꽉 채우고 세로로 길게 늘인다. 닳은 자리는 점점이 비운다 */
export const roadMark = (text: string, ratio: number, color: string, wear: number) => canvasTexture(256, Math.min(1024, Math.round(256 * ratio)), (g) => {
  const W = 256, H = g.canvas.height, r = rng(text.length * 31 + 7), rows = text.split('\n'), h = H / rows.length; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  rows.forEach((q, i) => {
    const y = i * h, poly = (...p: [number, number][]) => { g.beginPath(); p.forEach(([a, b], k) => (k ? g.lineTo(a * W, y + b * h) : g.moveTo(a * W, y + b * h))); g.closePath(); g.fill(); };
    if (q === '^') poly([0.5, 0], [0.92, 0.42], [0.6, 0.4], [0.58, 1], [0.42, 1], [0.4, 0.4], [0.08, 0.42]);
    else if (q === '//') { poly([0.29, 1], [0.47, 1], [0.72, 0.47], [0.72, 0.12]); poly([0.26, 0], [0.47, 0], [0.28, 0.45], [0.26, 0.45]); }
    else if (q === '↱') { poly([0.34, 1], [0.44, 1], [0.44, 0.31], [0.34, 0.24]); poly([0.34, 0.24], [0.6, 0.17], [0.6, 0.23], [0.44, 0.31]); poly([0.6, 0], [0.95, 0.2], [0.6, 0.42]); }
    else if (q === 'limit10') { g.lineWidth = 34; g.strokeStyle = color; g.beginPath(); g.ellipse(W / 2, y + h / 2, W / 2 - 18, h / 2 - 18, 0, 0, 7); g.stroke(); }
    else if (q === 'hump') for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? '#c9a13c' : color; const x = -0.12 + k * 0.135; poly([x, 1], [x + 0.115, 1], [x + 0.2, 0], [x + 0.085, 0]); }
    /* 노란 바탕에 흰 줄이 앞으로 갈수록 오른쪽으로 비끼는 방지턱. 길이 3.6m 를 바탕으로 줄 간격 0.72m, 비낌 0.9m */
    else if (q === 'hump-y') { g.fillStyle = '#c9a238'; g.fillRect(0, y, W, h); g.fillStyle = color; const n = Math.max(2, Math.round(3.6 / ratio / 0.72)), p = 1 / n, d = ratio * 0.25; for (let k = -Math.ceil(d / p); k <= n; k++) { const x = (k + 0.25) * p; poly([x, 1], [x + p / 2, 1], [x + p / 2 + d, 0], [x + d, 0]); } }
    else if (q === 'hump-o') for (let k = 0; k < 11; k++) { g.fillStyle = k % 2 ? '#e39a2f' : color; const x = -0.1 + k * 0.11; poly([x, 1], [x + 0.11, 1], [x + 0.16, 0], [x + 0.05, 0]); }
    // 맨홀 철판: 콘크리트 테두리 안에 오톨도톨한 철판 두 장
    else if (q === 'plate') { g.fillStyle = '#8b8a84'; g.fillRect(0, y, W, h); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,58,54' : '190,188,180'},0.14)`; g.fillRect(r() * W, y + r() * h, 2 + r() * 5, 2 + r() * 3); } const [x0, y0, w, d] = [W * 0.12, y + h * 0.1, W * 0.75, h * 0.77]; g.fillStyle = '#2f3b3b'; g.fillRect(x0 - 3, y0 - 3, w + 6, d + 6); g.fillStyle = color; g.fillRect(x0, y0, w, d); g.fillStyle = 'rgba(20,34,36,0.5)'; for (let a = 0; a < w - 2; a += 5) for (let b = 0; b < d - 2; b += 5) if (((a + b) / 5) % 2) g.fillRect(x0 + a, y0 + b, 3, 3); g.fillRect(x0 + w * 0.5 - 1, y0, 2, d); g.fillStyle = 'rgba(16,26,28,0.75)'; for (const [a, b] of [[0.25, 0.22], [0.25, 0.76], [0.75, 0.22], [0.75, 0.76]]) g.fillRect(x0 + w * a - 7, y0 + d * b - 4, 14, 8); g.fillStyle = color; }
    // 자전거 그림
    else if (q === 'bike') { g.save(); g.translate(W / 2, y + h / 2); g.scale(1, h / W); g.strokeStyle = color; g.lineWidth = 17; g.lineCap = 'round'; g.lineJoin = 'round'; for (const e of [-1, 1]) { g.beginPath(); g.arc(e * 70, 34, 40, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-70, 34); g.lineTo(-32, -34); g.lineTo(44, -34); g.lineTo(0, 34); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(70, 34); g.lineTo(38, -62); g.lineTo(72, -70); g.moveTo(-38, -46); g.lineTo(-32, -34); g.moveTo(-58, -50); g.lineTo(-18, -50); g.stroke(); g.restore(); }
    else if (q === '=') poly([0, 0.1], [1, 0.1], [1, 0.9], [0, 0.9]);
    else if (q === '<>') { poly([0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]); g.globalCompositeOperation = 'destination-out'; poly([0.5, 0.17], [0.8, 0.5], [0.5, 0.83], [0.2, 0.5]); g.globalCompositeOperation = 'source-over'; }
    else if (q) { g.font = '700 200px "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", Arial, sans-serif'; const m = g.measureText(q), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent; g.save(); g.translate(W / 2, y + h * 0.94); g.scale((W * 0.96) / m.width, (h * 0.86) / (a + d)); g.fillText(q, 0, -d); g.restore(); }
  });
  /* 바탕을 통째로 칠한 네모는 닳은 자국이 잘다: 폭 2~4m 에 256점이라 큰 점은 얼룩무늬로 보인다 */ const fine = (text === '=' && ratio < 9 && color.startsWith('#')) || text === 'hump-y' ? 0.32 : 1;
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (wear * H * 26) / (fine * fine); i++) { const s = (0.6 + r() * r() * 5) * fine; g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`; g.beginPath(); g.ellipse(r() * W, r() * H, s, s * (0.5 + r()), r() * 3, 0, 7); g.fill(); }
});

/** 한 포기에서 부챗살로 퍼져 끝이 휜 풀잎과 이삭. 색은 심을 때 입힌다 */
export const tuft = (ears: boolean) => canvasTexture(256, 256, (g) => {
  const r = rng(ears ? 71 : 73); g.lineCap = 'round';
  for (let i = 0; i < 110; i++) { const x0 = 128 + (r() - 0.5) * 70, a = (r() - 0.5) * 1.5, l = 90 + r() * 150, x1 = x0 + Math.sin(a) * l * 0.5, y1 = 256 - l * 0.62, x2 = Math.max(6, Math.min(250, x0 + Math.sin(a) * l * 1.15)), y2 = Math.max(6, 256 - Math.cos(a * 0.8) * l), v = 150 + r() * 105; g.strokeStyle = `rgb(${v},${v},${v * 0.94})`; g.lineWidth = 1.2 + r() * 1.5; g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); if (ears && i % 3 === 0) { g.lineWidth = 5; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + (x2 - x1) * 0.18, y2 + (y2 - y1) * 0.16); g.stroke(); } }
});

/** 산울타리에서 삐져나온 잎가지: 잔가지 몇 개와 타원 잎 */
export const sprig = () => canvasTexture(256, 256, (g) => {
  const r = rng(77); g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5 + (r() - 0.5) * 0.3, l = 120 + r() * 95, dx = Math.sin(a) * l * 0.62, dy = -Math.cos(a * 0.8) * l; g.strokeStyle = 'rgb(105,92,70)'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 254); g.lineTo(128 + dx, 254 + dy); g.stroke();
    for (let k = 0; k < 11; k++) { const t = 0.2 + k * 0.08, v = 120 + r() * 135, x = Math.max(20, Math.min(236, 128 + dx * t + (k % 2 ? 11 : -11))), y = Math.max(20, 254 + dy * t); g.save(); g.translate(x, y); g.rotate(a + (k % 2 ? 0.9 : -0.9) + (r() - 0.5) * 0.7); g.fillStyle = `rgb(${v},${v},${v * 0.9})`; g.beginPath(); g.ellipse(0, -7, 7.5, 15, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,225,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -20); g.stroke(); g.restore(); } }
});

const soft = (w: number, h: number, l: number, r: number, c: string, bend = 0) => { // 모서리를 굴린 상자. 바닥 0, 길이 방향 z
  const s = new THREE.Shape(), a = w / 2; s.moveTo(-a + r + bend, 0); s.lineTo(a - r, 0); s.quadraticCurveTo(a, 0, a, r); s.lineTo(a, h - r); s.quadraticCurveTo(a, h, a - r, h); s.lineTo(-a + r, h); s.quadraticCurveTo(-a, h, -a, h - r); s.lineTo(-a + bend, r); s.quadraticCurveTo(-a + bend, 0, -a + r + bend, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -l / 2); g.deleteAttribute('uv'); return tint(g, c);
};
/** 노란 껍데기를 씌운 공중화장실(39번): 짙은 옆판과 붉은 경사로 */
export const toilet = (): G[] => { const g: G[] = [soft(4.6, 3.1, 0.5, 0.42, '#d9b71c', 0.55).translate(0, 0.35, 5), soft(4.5, 3.0, 9.6, 0.4, '#c9a81c', 0.5).translate(0, 0.38, 0), box(0.12, 2.5, 9.2, '#3c4143', T(-2.13, 1.72, -0.1, 0, 0, 0.06)), box(1.5, 0.52, 0.06, '#2a2f31', T(1.0, 2.2, 5.26)), box(1.2, 0.28, 0.08, '#77868d', T(1.0, 2.2, 5.27)), box(0.95, 0.07, 9.5, '#b5483f', T(-2.95, 0.22, 1.2, 0, 0.035)), box(1.3, 0.12, 10.5, '#a39d90', T(-2.9, 0.1, 0.9))]; for (const z of [-3, -0.9, 1.2, 3.3]) g.push(box(0.1, 2.2, 0.9, '#5a6164', T(-2.2, 1.62, z, 0, 0, 0.06))); return g; };
/** 물 위에 뜬 건물(여의도 수난구조대, 유람선 선착장): 아래는 기둥과 난간이 드러난 흰 층, 위는 활처럼 휜 지붕. w 는 물 높이 */
export const floatHall = (w: number, W: number, D: number, H: number, c: string, sign: boolean): G[] => {
  const s = new THREE.Shape(), a = W / 2; s.moveTo(-a, H * 0.46); s.lineTo(a, H * 0.46); s.lineTo(a + 0.6, H * 0.84); s.quadraticCurveTo(0, H * 1.12, -a - 0.6, H * 0.86); s.lineTo(-a, H * 0.46);
  const up = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 14 }); up.translate(0, 0, -D / 2); up.deleteAttribute('uv');
  const g: G[] = [box(W + 7, 1.5, D + 7, '#8f9695', T(0, 0.4, 0)), tint(up, c), box(W - 3, H * 0.4, D - 4, '#9fa8a9', T(0, H * 0.25, 0)), box(W + 0.4, H * 0.035, D + 1.6, '#e1e3df', T(0, H * 0.455, 0)), box(W + 1, H * 0.02, D + 2, '#e1e3df', T(0, H * 0.22, 0)), box(W * 0.94, H * 0.15, D + 0.16, '#38464d', T(0, H * 0.62, 0)), box(W + 0.7, H * 0.1, D * 0.82, '#38464d', T(0, H * 0.63, 0))];
  for (let i = 0; i <= 14; i++) { const x = -a + (i * W) / 14; g.push(box(0.35, H * 0.46, 0.35, '#d9dbd6', T(x, H * 0.23, D / 2 + 0.6)), box(0.16, H * 0.15, 0.1, '#c9cdc9', T(x * 0.94, H * 0.62, D / 2 + 0.1))); }
  if (sign) g.push(box(W * 0.09, H * 0.05, 0.2, '#c8332c', T(-W * 0.14, H * 0.8, D / 2 + 0.1)), box(W * 0.26, H * 0.05, 0.2, '#2c4f9c', T(W * 0.06, H * 0.8, D / 2 + 0.1)));
  return g.map((q) => (q.index ? q.toNonIndexed() : q).translate(0, w, 0));
};

/** 양화한강공원 매점(37번): 앞에 비닐 가림막을 두른 흰 천막, 세 색 띠 간판과 계단, 오른쪽 베이지 차양. x 는 옆 거리, z 는 길 뒤쪽. 상표는 넣지 않는다 */
export function parkStore(): G[] {
  const g: G[] = [], ry = -0.934, at = (x: number, y: number, z: number, m = T(0, 0, 0)) => T(3.75, 0, -2.6, ry).multiply(T(x, y, z)).multiply(m);
  g.push(box(7.6, 0.18, 9, '#a5a39b', T(6.4, 0.0, -5.2)));
  // 가게
  g.push(box(3.1, 3.5, 7.5, '#5b5f61', T(7.35, 1.85, -5)), box(3.3, 0.16, 7.8, '#3e4244', T(7.35, 3.66, -5)), box(2.7, 2.6, 0.06, '#2a2f32', T(7.3, 1.75, -1.22)), box(0.85, 2.1, 0.08, '#6f8790', T(6.95, 1.5, -1.19)), box(0.06, 2.1, 0.1, '#c9cdcc', T(6.5, 1.5, -1.17)), box(0.06, 2.1, 0.1, '#c9cdcc', T(7.4, 1.5, -1.17)), box(0.22, 3.5, 0.3, '#c5c8c8', T(8.82, 1.85, -1.2)), box(0.9, 1.3, 0.1, '#8c6a4e', T(8.05, 1.6, -1.18)));
  for (const [y, c] of [[3.98, '#c8683a'], [3.78, '#4a7a57'], [3.58, '#b0473c']] as const) g.push(box(2.9, 0.17, 0.32, c, T(7.35, y, -1.1)), box(0.6, 0.175, 0.33, '#d9d9d4', T(7.45, y, -1.095)));
  for (let i = 0; i < 4; i++) g.push(box(2.0, 0.13, 0.32, '#4c4a47', T(7.2, 0.06 + i * 0.13, -0.05 - i * 0.29)));
  g.push(cyl(0.12, 0.12, 0.2, 14, '#e8e8e2', T(6.35, 3.05, -1.05)));
  // 천막
  const cone = new THREE.ConeGeometry(1, 1, 4, 1).toNonIndexed(); cone.rotateY(Math.PI / 4); cone.scale(6.1 / Math.SQRT2, 1.4, 3.5 / Math.SQRT2); cone.computeVertexNormals(); g.push(tint(cone, '#dededa', at(0, 3.55, 0)), box(6.1, 0.26, 3.5, '#e4e4e0', at(0, 2.78, 0)));
  g.push(box(5.9, 2.05, 0.04, '#84857c', at(0, 1.62, 1.62)), box(5.9, 0.62, 0.05, '#5e6059', at(0, 0.34, 1.63)), box(0.04, 2.6, 3.2, '#7a7b73', at(-2.95, 1.35, 0)));
  for (let i = 0; i <= 5; i++) g.push(box(0.05, 2.7, 0.05, '#33302d', at(-2.95 + i * 1.18, 1.35, 1.66))); for (const y of [0.12, 0.95, 1.05]) g.push(box(5.9, 0.04, 0.05, '#3a3633', at(0, y, 1.68)));
  // 오른쪽 차양과 진열장
  g.push(box(3.3, 0.04, 3.2, '#b7a27f', T(10.4, 2.62, -2.9, 0, 0, -0.32)), cyl(0.03, 0.03, 2.2, 8, '#4a4844', T(11.9, 1.1, -1.5)), box(1.5, 0.85, 0.7, '#3d6f9a', T(9.9, 0.5, -0.9)), box(1.5, 0.12, 0.74, '#d6dad8', T(9.9, 0.98, -0.9)), box(0.9, 1.6, 0.6, '#77807a', T(11.3, 0.9, -1.2)), cyl(0.3, 0.27, 0.85, 14, '#4f6b86', T(12.6, 0.5, -1.2)));
  return g;
}
/** 가운데가 노란 은빛 볼라드, 주차 칸의 노란 바퀴 막이, 나무 기둥 */
export const bollard = (): G[] => [cyl(0.085, 0.085, 0.8, 16, '#c3c6c5', T(0, 0.4, 0)), cyl(0.088, 0.088, 0.16, 16, '#c2a457', T(0, 0.58, 0)), cyl(0.09, 0.09, 0.05, 16, '#dfe1df', T(0, 0.8, 0))];
export const wheelStop = (): G[] => [box(0.95, 0.2, 0.26, '#d9b21c', T(0, 0.27, 0)), box(0.85, 0.06, 0.16, '#e3bf2c', T(0, 0.39, 0))];
/** 강을 건너는 큰 송전탑. 높이는 37번 자료의 화소와 OSM 의 자리로 잰 어림 */
export function riverTower(H: number): G[] {
  const g: G[] = [], c = '#a3a7a8', half = (y: number) => (y < H * 0.7 ? lerp(H * 0.075, H * 0.018, y / (H * 0.7)) : H * 0.018), bar = (a: [number, number, number], b: [number, number, number], w: number) => g.push(box(1, 1, 1, c, beamMatrix(new THREE.Vector3(...a), new THREE.Vector3(...b), w, w)));
  const ys = [0]; while (ys[ys.length - 1] < H * 0.98) ys.push(Math.min(H, ys[ys.length - 1] + Math.max(H * 0.035, half(ys[ys.length - 1]) * 1.6)));
  for (let i = 1; i < ys.length; i++) { const [y0, y1] = [ys[i - 1], ys[i]], [a, b] = [half(y0), half(y1)]; for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { bar([x * a, y0, z * a], [x * b, y1, z * b], 0.42); const [nx, nz] = [z, -x]; bar([x * a, y0, z * a], [nx * b, y1, nz * b], 0.2); bar([nx * a, y0, nz * a], [x * b, y1, z * b], 0.2); bar([x * b, y1, z * b], [nx * b, y1, nz * b], 0.2); } }
  for (const [k, w] of [[0.72, 0.115], [0.84, 0.13], [0.96, 0.115]]) for (const e of [-1, 1]) { const y = k * H, q = half(y); for (const z of [-q, q]) { bar([e * q, y, z], [e * w * H, y + H * 0.012, 0], 0.3); bar([e * q, y + H * 0.045, z], [e * w * H, y + H * 0.014, 0], 0.24); } bar([e * w * H, y, 0], [e * w * H, y - H * 0.04, 0], 0.25); }
  return g;
}
