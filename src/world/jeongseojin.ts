import { archShape, archSigns } from './start-arch';
import * as THREE from 'three';
import type { WaysideDef } from '../sections/types';
import type { PropTools } from './canal';
import { box, cyl, merge, T, tint } from './geo';
import { board, signTexture } from './landmarks';
import { canvasTexture, FONT } from './textures';
import { blush } from './trail';

type Prop = Extract<WaysideDef, { kind: 'prop' }>;
/** 정서진(아라서해갑문 출발점)에만 있는 시설. 모양은 참고 자료 다섯 장을 보고 만들었고 치수는 화면에서 잰 어림이다 */
export type SunsetKind = 'egg' | 'sprout' | 'start-arch' | 'name-stone' | 'wood-planter' | 'bowl-planter' | 'globe-lamp' | 'bow-rail' | 'sky-wall' | 'ellipse-stone' | 'tilt-slab' | 'info-fin' | 'info-desk' | 'hoop-racks' | 'way-post' | 'picket' | 'twin-lamp' | 'sea-bridge' | 'islet' | 'delineators' | 'fan-paving' | 'apron';
const WHITE = '#eef0ee', GREY = '#8d9395', BRONZE = '#b07a2c';

/** 회색 판석과 베이지 띠가 번갈아 도는 광장 바닥. 가장자리 밖은 투명하다 */
const ringPaving = (R: number) => canvasTexture(2048, 2048, (g) => {
  const k = 1024 / R, C = 1024, ring = (a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(C, C, b * k, 0, 7); g.arc(C, C, a * k, 0, 7, true); g.fill(); };
  g.clearRect(0, 0, 2048, 2048); ring(0, R, '#8f9698');
  for (const [a, b, c] of [[R - 1.5, R, '#b9b1a2'], [R - 7.4, R - 6, '#bdb4a4'], [R - 12.6, R - 11.4, '#bdb4a4'], [R - 15.6, R - 13.6, '#ab8d7e'], [R - 17.4, R - 16.4, '#bdb4a4']] as [number, number, string][]) ring(a, b, c);
  let seed = 7; const q = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 1; r < R; r += 0.9) { const n = Math.max(6, Math.round((r * 6.283) / 1.25)), o = q(); for (let i = 0; i < n; i++) { const a = ((i + o) / n) * 6.283, b = ((i + 1 + o) / n) * 6.283, v = q(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.17})` : `rgba(20,26,30,${(0.5 - v) * 0.2})`; g.beginPath(); g.arc(C, C, (r + 0.9) * k, a, b); g.arc(C, C, r * k, b, a, true); g.fill(); g.strokeStyle = 'rgba(62,66,66,0.42)'; g.lineWidth = 1.2; g.stroke(); } }
}), fanPaving = () => canvasTexture(512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); for (let i = 7; i > 0; i--) { g.fillStyle = i % 2 ? '#c9c2b4' : '#8f8079'; g.beginPath(); g.arc(256, 256, i * 36, 0, 7); g.fill(); } g.strokeStyle = 'rgba(60,54,50,0.45)'; g.lineWidth = 2; for (let r = 18; r < 254; r += 18) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); const n = Math.round(r / 5); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (r % 36 ? 0.1 : 0); g.beginPath(); g.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.lineTo(256 + Math.cos(a) * (r + 18), 256 + Math.sin(a) * (r + 18)); g.stroke(); } }
});

export function sunsetProps({ group, water, V, place, hang, alongside, ground }: PropTools): Record<SunsetKind, (w: Prop, to: number) => void> {
  /** 노선 자리 격자에 그림을 편다. 땅을 따라 놓고 한쪽(lat 이 max 를 넘는 곳)은 자른다 */
  const carpet = (s: number, l: number, R: number, map: THREE.Texture, max = Infinity) => {
    const n = Math.ceil(R / 1.2) * 2, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, v = j / n, a = s + (u * 2 - 1) * R, b = Math.min(max, l + (v * 2 - 1) * R), p = V(a, b, 0.14); pos.push(p.x, p.y, p.z); uv.push(u, 1 - (b - l + R) / (2 * R)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map, alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -7 })); m.receiveShadow = m.userData.floor = true; group.add(m);
  };
  /** 이 자리에서 노선 방향으로 f, 오른쪽으로 l 만큼 떨어진 먼 곳 */
  const away = (w: Prop, f: number, l: number) => { const o = V(w.s, w.lat, 0), q = V(w.s + 1, w.lat, 0), d = q.sub(o).setY(0).normalize(); return new THREE.Vector3(o.x + d.x * f - d.z * l, water, o.z + d.z * f + d.x * l); };
  const lampArm = (x: number, y: number, len: number) => [cyl(0.035, 0.045, Math.abs(len), 8, GREY, T(x + len / 2, y + 0.12, 0, 0, 0, Math.PI / 2 - Math.sign(len) * 0.12)), box(0.62, 0.12, 0.26, '#6f7678', T(x + len, y + 0.18, 0))];
  return {
    // 조약돌처럼 둥근 흰 조형물. 앞쪽은 물결 모양으로 크게 파였고 안쪽은 회색 판이다
    egg: (w) => {
      const [A, B, C, y0] = [8.8, 7.2, 9.6, 5], north = Math.atan2(V(w.s + 1, w.lat, 0).x - V(w.s, w.lat, 0).x, V(w.s + 1, w.lat, 0).z - V(w.s, w.lat, 0).z) + Math.PI;
      const shell = (k: number, inner: boolean) => {
        const g = new THREE.SphereGeometry(1, 96, 64); g.scale(A * k, B * k, C * k);
        const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, color: inner ? '#a3a8a8' : '#f1f3f1', side: THREE.DoubleSide });
        m.customProgramCacheKey = () => `egg${inner}`;
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <map_fragment>', `
            float h_ = vE.y + ${y0.toFixed(1)}, t_ = (atan(vE.x, vE.z) + 0.9) / 0.45;
            float top_ = 8.3 * pow(max(0.0, 1.0 - pow(abs(t_), 5.0)), 0.45) - 0.75 * smoothstep(0.0, 0.35, t_) + 0.35 * sin(t_ * 5.0);
            if (h_ < -0.4 || (abs(t_) < 1.0 && h_ < top_)) discard;
            ${inner ? 'vec2 j_ = abs(fract(vec2(atan(vE.x, vE.z) * 5.0, vE.y / 1.9)) - 0.5); diffuseColor.rgb *= 1.0 - 0.4 * smoothstep(0.485, 0.495, max(j_.x, j_.y));' : ''}`);
        };
        const o = new THREE.Mesh(g, m); o.castShadow = !inner; o.receiveShadow = true; o.position.y = y0; return o;
      };
      const o = new THREE.Group(); o.add(shell(1, false), shell(0.955, true));
      const f = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color: '#85898a' })); f.scale.set(A * 0.76, C * 0.76, 1); f.rotation.x = -Math.PI / 2; f.position.y = 0.2; o.add(f);
      hang(w.s, w.lat, o, 0, 0, 0, -north); carpet(w.s, w.lat, 21.4, ringPaving(27), -12.1);
    },
    // 산울타리 가운데 계단과 그 위의 금빛 새싹
    sprout: (w) => {
      const e = Math.sign(w.lat), g: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 6; k++) g.push(box(0.4, 0.15 * (k + 1), 1.35, k % 2 ? '#a39c8c' : '#ada694', T(e * k * 0.36, 0.075 * (k + 1), 0)));
      g.push(box(1.5, 0.9, 1.7, '#6c7a45', T(e * 2.9, 0.45, 0)));
      const leaf = (d: number, h: number) => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.26, d * 0.1], [0, h, d * 0.42], [0, h * 1.02, d * 0.75], [0, h * 0.82, d * 1.02]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), t = new THREE.TubeGeometry(c, 26, 1, 10), p = t.attributes.position, m = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 11) / 26, q = c.getPointAt(u), r = 0.05 + 0.115 * Math.sin(Math.min(1, u * 1.08) * Math.PI) ** 0.8; m.fromBufferAttribute(p, i).sub(q).multiplyScalar(r).add(q); p.setXYZ(i, m.x, m.y, m.z); } t.computeVertexNormals(); return tint(t, BRONZE, T(e * 2.6, 0.9, 0)); };
      g.push(cyl(0.14, 0.2, 0.34, 14, BRONZE, T(e * 2.6, 1.02, 0)), leaf(1.25, 0.88), leaf(-1.0, 0.5)); place(w.s, w.lat, g);
    },
    // 자전거길 어귀의 START·FINISH 아치(scripts/assets/ara_start_arch.py). 2026-08 참고 자료 세 자리로 쟀다
    'start-arch': (w) => { const g = archShape(); if (g) { place(w.s, w.lat, [g, /* 문 너머 풀밭 가장자리의 자전거 표지 기둥 */ cyl(0.035, 0.035, 2.5, 10, GREY, T(2.25, 1.15, -7)), cyl(0.31, 0.31, 0.02, 28, GREY, T(2.25, 2.12, -6.95, 0, Math.PI / 2))]); hang(w.s, w.lat, archSigns(), 0, 0, 0); } },
    // 正西津 을 새긴 표석(2026-08 참고 자료 세 자리에서 겨눠 쟀다. 오차는 약 0.1m): 거친 회색 돌에 갈아 낸 검은 앞면, 둥그스름한 화강석 받침, 뒤에 얹은 은색 공. 받침의 작은 글자는 넣지 않는다
    'name-stone': (w) => {
      const YAW = 0.75;
      const pt = (L: number[][]) => L.map(([x, y]) => new THREE.Vector2((x - 420) * 0.0033, (785 - y) * 0.0033)), slab = (L: number[][], d: number, bv: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pt(L)), { depth: d, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -d / 2); return g; };
      const rough = slab([[250, 785], [262, 640], [280, 515], [310, 492], [330, 290], [352, 192], [430, 214], [542, 272], [562, 400], [576, 500], [586, 600], [570, 762]], 0.3, 0.035), P = rough.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (z < 0.1) { P.setX(i, x * (1 + 0.05 * Math.sin(y * 9 + z * 7))); P.setZ(i, z * (1 + 0.16 * Math.sin(y * 5.3 + x * 6))); } } rough.computeVertexNormals();
      // 받침: 네모에 가까운 둥근 바위. 위로 갈수록 좁고 윗면은 평평하다
      const b = new THREE.SphereGeometry(1, 40, 22), Q = b.attributes.position, sq = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), r = Math.hypot(x, z) || 1, h = Math.max(0, Math.min(1, 0.5 + sq(y, 0.45) * 0.56)), k = (1 - 0.23 * h * h) * Math.min(1, Math.abs(y) > 0.999 ? 0 : (1 - Math.abs(y) ** 9) ** 0.5), a = Math.atan2(z, x), n = 1 + 0.018 * Math.sin(a * 5 + h * 4); Q.setXYZ(i, sq(x / r, 0.5) * k * 0.93 * n, h * 0.84, sq(z / r, 0.5) * k * 0.52 * n); } b.computeVertexNormals();
      const frame = [[0, 0.72, 2.5, 0.12], [0, -0.72, 2.5, 0.12], [1.19, 0, 0.12, 1.32], [-1.19, 0, 0.12, 1.32]].map(([x, z, lx, lz]) => box(lx, 0.09, lz, '#b3b2ab', T(x, 0.045, z)));
      place(w.s, w.lat, [tint(b, '#8e8e89'), ...frame, box(2.3, 0.05, 1.34, '#a9a79c', T(0, 0.022, 0)), tint(rough, '#77706c', T(0, 0.82, 0))], YAW);
      const face = new THREE.Mesh(slab([[272, 768], [292, 520], [320, 500], [338, 292], [358, 230], [440, 254], [530, 296], [566, 500], [579, 606], [566, 738]], 0.02, 0.004), new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.05, color: '#15181b' })); face.receiveShadow = true; hang(w.s, w.lat, face, 0.12, 0.82, 0.186, YAW);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.38, 36, 28), new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.9, color: '#e2e6e8' })); ball.castShadow = true; hang(w.s, w.lat, ball, 0.12 - 0.36, 0.82 + 2.0, -0.42, YAW);
      place(w.s, w.lat, [cyl(0.05, 0.05, 1.9, 10, '#8d9293', T(-0.36, 1.7, -0.42))], YAW);
      const tex = canvasTexture(256, 768, (g) => { g.clearRect(0, 0, 256, 768); g.fillStyle = '#eceae2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 190px "Nanum Myeongjo","AppleMyungjo","Songti SC",serif`; ['正', '西', '津'].forEach((c, i) => { g.fillText(c, 128, 130 + i * 250); g.strokeStyle = '#eceae2'; g.lineWidth = 7; g.strokeText(c, 128, 130 + i * 250); }); });
      hang(w.s, w.lat, new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.08), new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, map: tex, transparent: true, alphaTest: 0.3 })), 0.18, 0.82 + 1.02, 0.206, YAW);
    },
    // 위로 벌어진 나무 상자 화분(2026-08 참고 자료): 두꺼운 윗테, 그 밑의 한 단, 가로 널 이음
    'wood-planter': (w, to) => {
      const flare = (w0: number, l0: number, w1: number, l1: number, y0: number, y1: number, c: string) => { const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (up ? w1 : w0), up ? y1 : y0, p.getZ(i) * (up ? l1 : l0)); } g.computeVertexNormals(); return tint(g, c); };
      for (let s = w.s; s <= to; s += 2.1) place(s, w.lat, [flare(0.62, 1.36, 0.74, 1.5, 0, 0.36, '#a9632f'), ...[0.12, 0.24].map((y) => flare(0.63 + y / 3, 1.37 + y * 0.39, 0.632 + y / 3, 1.373 + y * 0.39, y - 0.006, y + 0.006, '#7a4420')), flare(0.77, 1.53, 0.8, 1.56, 0.35, 0.43, '#b36c36'), flare(0.84, 1.6, 0.87, 1.63, 0.43, 0.52, '#bd7640'), box(0.72, 0.05, 1.48, '#4c4030', T(0, 0.505, 0))]);
    },
    'bowl-planter': (w, to) => { for (let s = w.s; s <= to; s += parseFloat(w.text ?? '14')) { const g = [cyl(0.55, 0.34, 0.5, 20, '#7f7c75', T(0, 0.25, 0)), cyl(0.58, 0.55, 0.08, 20, '#918e86', T(0, 0.5, 0))]; for (let i = 0; i < 9; i++) g.push(tint(new THREE.IcosahedronGeometry(0.16, 0), i % 3 ? '#7d8a4c' : '#b3a86a', T(Math.sin(i * 2.4) * 0.32, 0.6, Math.cos(i * 2.4) * 0.32))); place(s, w.lat, g); } },
    // 둥근 노란 등 두 개가 매달린 회색 가로등
    'globe-lamp': (w) => { const g = [box(0.13, 4.1, 0.13, '#747b7e', T(0, 2.05, 0)), box(0.24, 0.12, 0.24, '#747b7e', T(0, 0.06, 0)), box(0.07, 0.07, 1.36, '#5f6669', T(0, 3.95, 0)), cyl(0.12, 0.12, 0.34, 12, '#dfe2e2', T(0, 4.28, 0))]; for (const z of [-0.55, 0.55]) g.push(tint(new THREE.SphereGeometry(0.17, 16, 12), '#e6c668', T(0, 3.7, z)), tint(new THREE.SphereGeometry(0.13, 12, 10), '#33383b', T(0, 4.12, z)), cyl(0.02, 0.02, 0.14, 6, '#5f6669', T(0, 3.88, z))); place(w.s, w.lat, g); },
    // 흰 테두리에 가는 가로살이 든 낮은 난간. text 는 길이(m)|도는 각도
    'bow-rail': (w) => {
      const [L = 8, a = 0] = (w.text ?? '').split('|').map(Number), g: THREE.BufferGeometry[] = [], n = 8; for (let i = 0; i < n; i++) { const z = (i / n - 0.5) * L + L / n / 2, h = 0.98 + 0.14 * Math.cos((z / L) * Math.PI); g.push(box(0.2, 0.15, L / n + 0.02, WHITE, T(0, h, z)), box(0.2, 0.1, L / n + 0.02, WHITE, T(0, 0.06, z))); }
      for (const z of [-L / 2, L / 2]) g.push(box(0.2, 1, 0.12, WHITE, T(0, 0.5, z))); for (let i = 1; i < 5; i++) g.push(box(0.06, 0.95, 0.05, '#8e9597', T(0, 0.52, (i / 5 - 0.5) * L))); for (let k = 0; k < 6; k++) g.push(cyl(0.014, 0.014, L, 6, '#a7adaf', T(0, 0.2 + k * 0.125, 0, 0, Math.PI / 2)));
      g.push(box(0.16, 0.72, 0.9, '#4b5053', T(0, 0.52, -L / 2 + 0.55)), box(0.18, 0.56, 0.72, '#8d9294', T(0, 0.52, -L / 2 + 0.55))); place(w.s, w.lat, g, (a * Math.PI) / 180);
    },
    // 위가 둥근 하늘색 벽
    'sky-wall': (w) => { const [L = 5, a = 0] = (w.text ?? '').split('|').map(Number), g: THREE.BufferGeometry[] = []; for (let i = 0; i < 12; i++) { const z = ((i + 0.5) / 12 - 0.5) * L, h = 0.62 + 0.42 * Math.cos((z / L) * Math.PI); g.push(box(0.28, h, L / 12 + 0.01, '#8cc3e4', T(0.1 * Math.cos((z / L) * Math.PI), h / 2, z))); if (i > 0 && i < 11) for (const y of [0.32, 0.52]) g.push(box(0.3, 0.06, 0.1, '#5d9cc4', T(0.1 * Math.cos((z / L) * Math.PI), y, z))); } place(w.s, w.lat, g, (a * Math.PI) / 180); },
    // 흰 테를 두른 타원 돌
    'ellipse-stone': (w) => { const e = (r0: number, r1: number, h: number, c: string, y: number, z: number) => { const g = new THREE.CylinderGeometry(r0, r1, h, 40); g.scale(z, 1, 1); return tint(g, c, T(0, y, 0, 0.5)); }; place(w.s, w.lat, [e(1.5, 1.5, 0.04, '#d8d5cc', 0.02, 1.75), e(0.92, 0.95, 0.42, '#6f7678', 0.23, 1.85), e(0.9, 0.9, 0.02, '#8b9396', 0.45, 1.85)]); },
    // 바다 쪽 가장자리를 따라 휜, 광장으로 기운 어두운 석판
    'tilt-slab': (w, to) => { const n = 14, mid = (w.s + to) / 2, H = (to - w.s) / 2; for (let i = 0; i < n; i++) { const s = w.s + ((i + 0.5) * (to - w.s)) / n, u = (s - mid) / H, b = 1.3 + 1.9 * Math.sqrt(1 - u * u * 0.94); place(s, w.lat + 0.9 * u * u * -1, [box(b, 0.1, (to - w.s) / n + 0.03, i % 2 ? '#59656d' : '#5f6b73', T(b / 2, 0.38, 0, 0, 0, 0.24)), box(0.1, 0.2, (to - w.s) / n + 0.03, '#8a8f90', T(0, 0.1, 0))]); } },
    // 흰 돛 모양 틀의 사진 안내판과 파란 기둥(내용은 옮기지 않음)
    'info-fin': (w) => {
      const f = (p: [number, number][], c: string, z: number, d: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }); return tint(g, c, T(0, 0, z)); }, t = alongside(w.lat) + 0.5;
      place(w.s, w.lat, [f([[-1.15, 0.55], [1.2, 0.5], [1.42, 2.6], [0.4, 2.42], [-1.2, 2.5]], WHITE, -0.05, 0.12), f([[-1.62, 0], [-1.2, 0], [-1.1, 2.72], [-1.5, 2.55], [-1.62, 1.4]], '#4b9ad0', -0.12, 0.2), box(0.12, 0.6, 0.12, WHITE, T(1.05, 0.3, 0)), cyl(0.22, 0.22, 0.08, 20, WHITE, T(-1.28, 2.6, 0.12, 0, Math.PI / 2))], t);
      hang(w.s, w.lat, board(signTexture(512, 340, '#f4f6f5', (c) => { c.fillStyle = '#3d5a78'; c.font = `700 34px ${FONT}`; c.fillText('정서진', 256, 34); c.fillStyle = '#e6dca2'; c.fillRect(60, 120, 390, 130); for (let i = 0; i < 5; i++) for (const y of [64, 270]) { c.fillStyle = ['#8a9aa0', '#7b8d78', '#a0927f', '#8397ab', '#93887c'][(i + y) % 5]; c.fillRect(24 + i * 96, y, 84, 50); } }), 1.9, 1.32, false), 0.02, 1.52, 0.05, t);
    },
    // 비스듬한 검은 안내판(내용은 옮기지 않음)
    'info-desk': (w) => { const [turn = 0.5, back = 0] = (w.text ?? '0.5').split('|').map(Number), t = alongside(w.lat) + turn, bx = -Math.sin(t) * back, bz = Math.cos(t) * back; place(w.s, w.lat, [box(0.24, 0.9, 0.2, '#25282a', T(bx, 0.45, bz)), box(1.05, 0.05, 0.62, '#2b2e30', T(bx, 1.05, bz + 0.04, 0, 0.75))], t); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.56), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, map: signTexture(512, 292, '#303437', (c) => { c.fillStyle = '#d8d8d2'; c.font = `600 40px ${FONT}`; c.fillText('국토종주 자전거길', 300, 60); c.fillStyle = '#9da09d'; for (let i = 0; i < 6; i++) c.fillRect(60, 110 + i * 26, 390 - (i % 3) * 40, 7); }) })); p.rotation.x = -0.82; hang(w.s, w.lat, p, bx, 1.08, bz + 0.06, t); },
    // 둥근 쇠파이프 자전거 거치대. 길 시작점 뒤쪽에도 놓을 수 있게 text 로 되돌아간 거리(m)를 준다
    'hoop-racks': (w) => { const z0 = parseFloat(w.text ?? '0'), g: THREE.BufferGeometry[] = [box(0.5, 0.05, 2.5, '#4a4f51', T(0, 0.05, z0))]; for (let i = 0; i < 4; i++) for (const e of [-0.13, 0.13]) g.push(tint(new THREE.TorusGeometry(0.2, 0.022, 6, 14, Math.PI), '#575d60', T(0.05, 0.42, z0 - 0.95 + i * 0.62 + e, 0)), box(0.04, 0.4, 0.04, '#575d60', T(-0.15, 0.22, z0 - 0.95 + i * 0.62 + e)), box(0.04, 0.4, 0.04, '#575d60', T(0.25, 0.22, z0 - 0.95 + i * 0.62 + e))); place(w.s, w.lat, g); },
    // 나무 이정표
    'way-post': (w) => { const g = [box(0.2, 2.5, 0.2, '#5a4334', T(0, 1.25, 0))]; for (let i = 0; i < 5; i++) g.push(box(0.72, 0.13, 0.05, i % 2 ? '#6b5040' : '#4c382c', T(0.38, 2.3 - i * 0.18, 0.05))); place(w.s, w.lat, g, 0.4); },
    // 바다 쪽 흰 말뚝 울타리
    picket: (w, to) => { for (let s = w.s; s < to; s += 2) { const g = [box(0.07, 1.12, 0.07, WHITE, T(0, 0.56, 1))]; for (const y of [0.22, 0.78]) g.push(box(0.03, 0.045, 2, WHITE, T(0, y, 0))); for (let i = 0; i < 12; i++) g.push(box(0.022, 0.82, 0.03, WHITE, T(0, 0.55, 0.92 - i * 0.165))); place(s + 1, w.lat, g); } },
    // 찻길 쪽은 높고 자전거길 쪽은 낮은 두 팔 가로등
    'twin-lamp': (w) => place(w.s, w.lat, [cyl(0.07, 0.13, 7.6, 12, '#8a7d72', T(0, 3.8, 0)), cyl(0.12, 0.15, 1.2, 12, '#5f6f7d', T(0, 0.6, 0)), ...lampArm(0, 7, -1.5), ...lampArm(0, 4.6, 0.95)]),
    // 영종대교와 뭍 쪽 고가. 자리는 지도의 고속도로 선(세계 좌표), 높이는 1, 2번 자료에서 읽은 어림. text 는 'x,z,물에서 잰 상판 높이;…' 이고 처음 두 토막은 뭍의 상자형 고가, 나머지는 두 층 트러스다
    'sea-bridge': (w) => {
      const P = (w.text ?? '').split(';').map((q) => q.split(',').map(Number)), g: THREE.BufferGeometry[] = [];
      for (let k = 0; k + 1 < P.length; k++) {
        const [ax, az, ah] = P[k], [bx, bz, bh] = P[k + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), low = k < 2, M = T((ax + bx) / 2, water + (ah + bh) / 2, (az + bz) / 2, ry).multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(bh - ah, L))), n = Math.round(L / (low ? 45 : 65)), len = L + 0.5, put = (x: THREE.BufferGeometry) => { g.push(x.applyMatrix4(M)); };
        if (low) { put(box(30, 2.6, len, '#a9b7c0', T(0, -2.6, 0))); put(box(31, 1.5, len, '#66757e', T(0, -0.5, 0))); }
        else { put(box(26, 3.2, len, '#a9b3b8', T(0, -9.7, 0))); put(box(24, 1.4, len, '#8f9ba2', T(0, -0.7, 0))); for (let i = 0; i < n * 3; i++) put(box(24, 11, 1.4, '#9aa6ad', T(0, -5.2, ((i + 0.5) / (n * 3) - 0.5) * L, 0, i % 2 ? 0.7 : -0.7))); }
        for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, head = ah + (bh - ah) * t - (low ? 3.9 : 11), foot = low ? Math.min(ground(x, z), water + 6) - water - 1 : -2; if (head > foot + 1) for (const e of low ? [-1, 1] : [0]) g.push(box(low ? 3 : 20, head - foot, low ? 3 : 7, '#c3c5bf', T(x + Math.cos(ry) * 9 * e, water + (head + foot) / 2, z - Math.sin(ry) * 9 * e, ry))); }
      }
      group.add(new THREE.Mesh(merge(g), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, vertexColors: true })));
    },
    // 물 위의 작은 섬. text 는 앞쪽·바다 쪽 거리, 너비, 높이
    islet: (w) => { const [f, l, W, H] = (w.text ?? '').split(',').map(Number), s = new THREE.SphereGeometry(1, 40, 14, 0, 6.2832, 0, 1.5708), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); p.setY(i, y * (0.86 + 0.14 * Math.sin(x * 9 + z * 5) + 0.03 * Math.sin(x * 31))); } s.scale(W * 0.3, H, W * 0.5); s.computeVertexNormals(); const c = away(w, f, l), q = V(w.s + 1, w.lat, 0), o = V(w.s, w.lat, 0); group.add(new THREE.Mesh(tint(s, '#33422b', T(c.x, water - 1, c.z, Math.atan2(q.x - o.x, q.z - o.z))), new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }))); },
    // 찻길 가의 흰 시선 유도봉
    delineators: (w, to) => { for (let s = w.s; s <= to; s += 5) place(s, w.lat, [box(0.1, 0.78, 0.13, '#e9ebe8', T(0, 0.39, 0)), box(0.11, 0.12, 0.14, '#d9a13a', T(0, 0.62, 0))]); },
    // 노선이 시작하는 자리 뒤로 이어지는 바닥. text 는 뒤로 뻗는 길이|너비
    apron: (w) => { const [L, B] = (w.text ?? '12|11').split('|').map(Number), n = 12, pos: number[] = [], uv: number[] = [], idx: number[] = [], o = V(w.s, w.lat, 0), q = V(w.s + 1, w.lat, 0).sub(o), k = Math.hypot(q.x, q.z), tx = q.x / k, tz = q.z / k; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = -(L * i) / n, b = (j / n - 0.5) * B; pos.push(o.x + tx * a - tz * b, ground(o.x + tx * a - tz * b, o.z + tz * a + tx * b) + 0.13, o.z + tz * a + tx * b); uv.push((w.lat + b) / 3.44, a / 3.44); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1; idx.push(a, c, b, b, c, c + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: blush(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = m.userData.floor = true; group.add(m); },
    'fan-paving': (w) => carpet(w.s, w.lat, 2.6, fanPaving()),
  };
}
