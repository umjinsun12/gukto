import * as THREE from 'three';
import { rng } from '../core/math';
import type { StakeSet } from '../core/stakes';
import type { PropKind, WaysideDef } from '../sections/types';
import { BeamBatch, box, cyl, gable, T, tint } from './geo';
import { board, signTexture } from './landmarks';
import { reed, REEDS } from './canal-west';
import { lamp } from './lamps';
import { canvasTexture, FONT } from './textures';
import { weathered } from './weather';

type Prop = Extract<WaysideDef, { kind: 'prop' }>;
/** 아라 자전거길에만 있는 시설. 자리는 OSM 과 참고 자료, 모양은 참고 자료와 공개 사진을 보고 어림해 만들었다 */
export type CanalKind = 'arm-lamp' | 'net-tunnel' | 'turbine' | 'falls' | 'cell-mast' | 'skywalk' | 'ara-tower' | 'bell' | 'pier' | 'quay-deck' | 'info-post' | 'sails' | 'box-art' | 'u-shelter' | 'tents' | 'glass-hall' | 'pavilion' | 'umbrellas' | 'photo-board' | 'vending' | 'wood-bench' | 'privy' | 'log-booth' | 'round-sign' | 'warn-sign' | 'lock-gate' | 'steps' | 'purple-sign' | 'speed-arm' | 'isle' | 'low-wall' | 'dark-rail' | 'revet' | 'road-lamp';
export interface PropTools { /** 이음매에서 포장 끝을 따라가는 옆 거리(Route.hug) */ hug: (s: number, lat: number, from: number, to: number) => number;
  group: THREE.Group; r: () => number; water: number;
  /** 노선 거리·옆 거리의 땅 높이 */
  Y(s: number, l: number): number;
  /** 지도 좌표의 땅 높이 */
  ground(x: number, z: number): number;
  V(s: number, l: number, dy: number): THREE.Vector3; /** 그린 포장의 윗면 높이 */ floor(s: number, l: number): number;
  place(s: number, l: number, parts: THREE.BufferGeometry[], turn?: number, /** 바닥에 그린 줄처럼 포장보다 앞에 */ line?: boolean): void;
  hang(s: number, l: number, o: THREE.Object3D, x: number, y: number, z: number, turn?: number): void;
  green: BeamBatch;
  /** +z 가 길을 보게 돌리는 각 */
  alongside(l: number): number;
  /** 나무 버팀목을 포장 밖에 맞춰 세운다 */
  stake(q: StakeSet): void;
}
const DARK = '#26282a', ZINC = '#a7adae';

export function canalProps({ group, r, water, Y, V, place, hang, green, alongside }: PropTools): Record<CanalKind & PropKind, (w: Prop, to: number) => void> {
  /** 물 위에 뜨는 것은 물 높이를 0 으로 */
  const afloat = (s: number, l: number) => water - Y(s, l);
  const up = (g: THREE.BufferGeometry[], y: number) => g.map((q) => q.applyMatrix4(T(0, y, 0)));
  const bench = (x: number, z: number, ry = 0) => [box(0.5, 0.07, 1.7, '#8d5b38', T(x, 0.46, z, ry)), box(0.07, 0.42, 1.7, '#8d5b38', T(x + 0.26 * Math.cos(ry), 0.75, z - 0.26 * Math.sin(ry), ry)), box(0.4, 0.44, 0.08, '#4d5254', T(x, 0.22, z, ry))];
  return {
    // 갈색 기둥 끝에서 회색 관이 굽어 납작한 등으로 이어진다. text 가 solar 면 태양광 판을 인 기둥(지점 29)
    'arm-lamp': (w) => place(w.s, w.lat, [w.text === 'solar' ? lamp('solar', 1, 1, -0.3) : lamp('brown', -Math.sign(w.lat))]),
    // 길을 덮는 반원 그물 터널: 초록·검정 골조와 덩굴
    'net-tunnel': (w, to) => {
      const R = 2.35, H = 3.1, dark = new BeamBatch(), P = (s: number, a: number) => V(s, w.lat - Math.cos(a) * R, a <= 0 || a >= Math.PI ? 0 : 1.05 + Math.sin(a) * (H - 1.05));
      for (let s = w.s; s <= to + 0.01; s += 2.4) { for (const e of [-1, 1]) green.add(V(s, w.lat + e * R, 0), V(s, w.lat + e * R, 1.05), 0.075); for (let k = 0; k < 16; k++) dark.add(k ? P(s, (k / 16) * Math.PI) : V(s, w.lat - R, 1.05), k < 15 ? P(s, ((k + 1) / 16) * Math.PI) : V(s, w.lat + R, 1.05), 0.055); }
      for (let k = 1; k < 8; k++) for (let s = w.s; s < to - 0.1; s += 2.4) dark.add(P(s, (k / 8) * Math.PI), P(Math.min(to, s + 2.4), (k / 8) * Math.PI), 0.022);
      group.add(dark.build(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, color: '#34393a' })));
    },
    // 제한속도 표지: 길가 기둥에서 찻길 쪽으로 뻗은 팔 끝의 둥근 판(지점 2). text 는 숫자
    'speed-arm': (w) => { place(w.s, w.lat, [cyl(0.085, 0.1, 6.1, 12, '#9aa1a3', T(0, 3.05, 0)), box(2.3, 0.07, 0.07, '#7c8385', T(-1, 5.25, 0)), box(0.34, 0.12, 0.2, '#7c8385', T(0, 5.25, 0))]); const map = signTexture(256, 256, '#8f1f2b', (c) => { c.fillStyle = '#c9cfcb'; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.fill(); c.fillStyle = '#23262a'; c.font = `700 116px ${FONT}`; c.fillText(w.text ?? '30', 128, 134); }), m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardMaterial({ map, roughness: 0.8, metalness: 0 })); hang(w.s, w.lat, m, -2.35, 5.25, 0.08); /* 뒤에서는 숫자가 비치지 않는 민판 */ place(w.s, w.lat, [cyl(0.42, 0.42, 0.02, 32, '#8f9496', T(-2.35, 5.25, 0.065, 0, Math.PI / 2))]); },
    // 큰길 가로등: 높은 회색 기둥과 찻길로 뻗은 팔. text 는 팔이 뻗는 쪽(1 오른쪽, -1 왼쪽)
    /** text: 팔의 쪽|더 돌리는 각(도) */ 'road-lamp': (w) => { const [e, turn] = (w.text ?? '-1').split('|').map(Number); place(w.s, w.lat, [lamp('road', e)], ((turn || 0) * Math.PI) / 180); },
    // 풍력발전기: 파란 밑동. text 는 날개의 처음 각도
    // 풍력발전기: text 는 날개 각|파란 띠가 보는 노선 거리|옆 거리|그보다 돌린 각. 띠의 글자는 기관 이름이라 그리지 않는다
    turbine: (w) => {
      const [a0, fs, fl, da] = (w.text ?? '0.4').split('|').map(Number), H = 60, g = [cyl(1.15, 2, H, 24, '#e8ebea', T(0, H / 2, 0)), box(3, 3, 8, '#e8ebea', T(0, H + 0.8, -1)), cyl(0.7, 1.3, 2, 16, '#dfe3e2', T(0, H + 0.8, 4, 0, Math.PI / 2))];
      for (let k = 0; k < 3; k++) { const a = a0 + (k * Math.PI * 2) / 3, b = new THREE.CylinderGeometry(0.16, 1.15, 30, 6); b.scale(1, 1, 0.22); g.push(tint(b, '#eef0ef', T(-Math.sin(a) * 15, H + 0.8 + Math.cos(a) * 15, 4.4, 0, 0, a))); }
      place(w.s, w.lat, g, 0.6);
      const map = canvasTexture(256, 2048, (c) => { c.fillStyle = '#2c7fbe'; c.fillRect(0, 0, 256, 2048); });
      const o = V(w.s, w.lat, 27), q = V(fs ?? w.s - 60, fl ?? 0, 0), yaw = Math.atan2(q.x - o.x, q.z - o.z) + (da ?? 0), mat = new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0 });
      for (const e of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.37, 1.99, 38, 16, 1, true, yaw + e - 0.8, 1.6), mat); m.position.copy(o); group.add(m); }
    },
    // 아라폭포(지점 36): 곧게 선 바위 벽 앞으로 물막 넷이 떨어진다. 윗선과 물줄기 자리는 참고 자료에서 읽은 노선 거리와 높이(어림)
    falls: (w) => {
      const q = rng(4), dir = Math.sign(w.lat), base = Math.abs(w.lat), LINE = [[10317, 0], [10328, 3.5], [10340, 7.5], [10355, 15.5], [10370, 24], [10390, 25.5], [10424, 24], [10448, 19], [10465, 14], [10482, 7], [10496, 0]] as const, s0 = LINE[0][0], s1 = LINE[LINE.length - 1][0], off = w.s - 10412;
      const crest = (s: number) => { let k = 0; while (k < LINE.length - 2 && LINE[k + 1][0] < s) k++; const [a, h] = LINE[k], [b, i] = LINE[k + 1]; return Math.max(0, h + ((i - h) * (s - a)) / (b - a)); };
      const N = new Map<number, number>(), hash = (a: number, b: number) => { const k = a * 7919 + b; let v = N.get(k); if (v === undefined) N.set(k, (v = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1)); return v; };
      // 세로 틈으로 갈라진 바위 덩이: 덩이마다 앞으로 나온 정도가 다르다
      const block = (s: number, h: number) => { const a = s / 5.5 + 0.35 * Math.sin(h * 0.4), i = Math.floor(a), b = h / 9 + hash(i, 1) * 3, j = Math.floor(b), c = s / 2.1 + 0.3 * Math.sin(h * 0.8 + s * 0.3), m = Math.floor(c), n = Math.floor(h / 5.2 + hash(m, 5) * 2); return { out: hash(i, j + 20) * 1.5 + hash(m, n + 60) * 0.8, tone: hash(m, n + 90) * 0.6 + hash(i, j + 40) * 0.4, gap: Math.min(1, 0.42 + Math.min(c - m, m + 1 - c) * 2.6) * Math.min(1, 0.4 + Math.min(a - i, i + 1 - a) * 5) }; };
      /** 바위 앞면의 자리. h 는 물가 길에서 잰 높이. 17m 위는 2.6m 뒤로 물러난 윗단이다 */
      const face = (s: number, h: number, out: number) => { const l = base + h * 0.3 + (h > 17 ? 2.6 : 0) - out, p = V(s + off, dir * l, 0), y = Y(s + off, dir * base) + h - 0.5; p.y += y - Y(s + off, dir * l); return p; };
      const pos: number[] = [], col: number[] = [], index: number[] = [], c = new THREE.Color(), shades = ['#45433d', '#545148', '#625e53', '#6f6a5c', '#4d4a42', '#7d7768'].map((x) => new THREE.Color(x)), nu = 300, nv = 30;
      for (let j = 0; j <= nv + 1; j++) for (let i = 0; i <= nu; i++) {
        const s = s0 + ((s1 - s0) * i) / nu, H = crest(s) + (hash(i >> 2, 3) - 0.5) * 1.6 * Math.min(1, crest(s) / 6), h = Math.max(0, H) * Math.min(1, j / nv), b = block(s, h), v = face(s, h, b.out * Math.min(1, H / 4) + hash(i, j + 200) * 0.3);
        // 맨 윗줄은 뒤쪽 비탈에 붙인다. 바위 왼쪽은 비탈이 낮아 멀리까지 끌면 늘어난 면이 보이므로 14m 안에서 땅으로 내린다
        if (j > nv) { let l = base; const far = base + (s < 10376 ? 14 : 90); while (l < far && Y(s + off, dir * l) < v.y) l += 1.5; const e = V(s + off, dir * (l + 1), 0); v.set(e.x, Math.min(v.y, e.y), e.z); }
        c.copy(shades[Math.min(5, Math.floor(b.tone * 6))])
          .multiplyScalar((0.84 + hash(i, j + 400) * 0.2) * b.gap); if (j > nv) c.set('#6f6748'); else if (hash(i >> 3, (j >> 2) + 700) > 0.9) c.lerp(new THREE.Color('#5d6438'), 0.6);
        pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); const k = j * (nu + 1) + i, e = [k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1]; if (i < nu && j <= nv) index.push(...(dir < 0 ? e : e.reverse()));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
      const rock = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.97, metalness: 0, vertexColors: true, flatShading: true, side: THREE.DoubleSide }), 1)); rock.receiveShadow = true; group.add(rock);
      // 물줄기: [왼쪽, 오른쪽, 위 높이, 아래 높이]. 저마다 가늘게 갈라져 곧게 떨어지고, 바위 덩이의 나온 정도를 따라 앞뒤로 굽는다
      const wet: number[] = [], tex: number[] = [], thin: number[] = [], idx: number[] = [];
      for (const [a0, a1, h1, h0] of [[10386, 10395.5, 25, 17.3], [10399, 10404.5, 24.6, 17.6], [10412.5, 10417.5, 23.4, 18], [10374, 10385.5, 16.8, 9.5], [10374.5, 10379, 10.5, 0], [10384.5, 10391.5, 11, 0], [10390, 10406, 16.8, 9], [10396, 10403.5, 10, 0], [10407.5, 10415, 11.5, 0], [10429, 10440, 18.2, 10.5], [10432.5, 10439.5, 11.5, 0], [10444.5, 10451.5, 13, 0]] as const) {
        const m = 2, n = 9, count = Math.round((a1 - a0) / 0.85); for (let e = 0; e < count; e++) {
          const o = wet.length / 3, u0 = q() * 5, half = 0.45 + q() * q() * 0.8, mid = a0 + ((e + 0.15 + q() * 0.7) / count) * (a1 - a0), y1 = h1 - q() * 1.6, y0 = h0 < 1 ? (q() < 0.72 ? 0 : 3 + q() * 4) : h0 - 0.5 + q() * 2.4, veil = 0.7 + q() * 0.3;
          // 바위의 들쭉날쭉한 면을 하나하나 따라가면 비스듬히 볼 때 바둑판처럼 끊겨 보인다. 줄기마다 가장 나온 바위에 맞춰 곧게 떨어뜨린다
          let out = 0; for (let j = 0; j <= n * 2; j++) { const h = Math.max(2.3, y1 + ((y0 - y1) * j) / (n * 2)); out = Math.max(out, block(mid - half, h).out, block(mid, h).out, block(mid + half, h).out); } out += 0.8;
          for (let j = 0; j <= n; j++) { const t = j / n, h = Math.max(2.3, y1 + (y0 - y1) * t), c = mid + 0.08 * Math.sin(h * 0.5 + u0); for (let i = 0; i <= m; i++) { const v = face(c + (i / m - 0.5) * 2 * half * (0.7 + 0.5 * t), h1 > 17.2 ? h : Math.min(h, 17), out); wet.push(v.x, v.y, v.z); thin.push(1, 1, 1, (i === 1 ? 1 : 0.2) * veil * (j === 0 ? 0.3 : j === n ? 0.35 : 1)); tex.push(u0 + (i * half) / 6, h / 22); if (i < m && j < n) { const k = o + j * (m + 1) + i; idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } }
        }
      }
      // 가는 흰 줄이 겹친 반투명한 물막. 줄 사이로 바위가 비친다
      const streak = canvasTexture(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.filter = 'blur(2.5px)'; c.fillStyle = 'rgba(244,248,250,.5)'; c.fillRect(-20, -20, 560, 560); for (let i = 0; i < 90; i++) { const x = (q() + q() * 0.25) * 512, y = q() * 512, l = 200 + q() * 400, a = 0.12 + q() * 0.55; for (const o of [0, -512]) { const f = c.createLinearGradient(0, y + o, 0, y + o + l); f.addColorStop(0, 'rgba(246,249,250,0)'); f.addColorStop(0.2, `rgba(246,249,250,${a})`); f.addColorStop(0.75, `rgba(246,249,250,${a})`); f.addColorStop(1, 'rgba(246,249,250,0)'); c.fillStyle = f; c.fillRect(x % 512, y + o, 3 + q() * 20, l); } } }); void streak.image; /* 난수 q 를 뒤에서도 이어 쓰므로 여기서 그린다 */ streak.wrapS = streak.wrapT = THREE.RepeatWrapping;
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(wet, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); h.setAttribute('color', new THREE.Float32BufferAttribute(thin, 4)); h.setIndex(idx); h.computeVertexNormals(); { const a = V(10412 + off, dir * base, 0), b = V(10412 + off, 0, 0), n = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize().setY(0.8).normalize(), m = h.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, n.x, n.y, n.z); } /* 굽은 물막의 법선이 뒤집혀 멀리서 검은 점으로 보이던 것을 막는다 */ group.add(new THREE.Mesh(h, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, map: streak, emissive: '#ffffff', emissiveMap: streak, emissiveIntensity: 0.42, vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false })));
      // 바위 왼쪽 윗선을 따라 내려오는 붉은 갈색 난간
      const rail = new BeamBatch(); for (let s = s0; s < 10372; s += 4) { const a = face(s, crest(s), 0.6), b = face(s + 4, crest(s + 4), 0.6); a.y += 0.7; b.y += 0.7; rail.add(a, b, 0.35, 0.6); } group.add(rail.build(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color: '#4a3a31' })));
    },
    'low-wall': (w, to) => { for (let s = w.s; s < to; s += 3) { const L = Math.min(3, to - s); place(s + L / 2, w.lat, [box(0.4, 0.62, L, '#3a3532', T(0, 0.31, 0)), box(0.46, 0.05, L, '#4c4643', T(0, 0.64, 0))]); } },
    // 검은 기둥이 물 쪽으로 휘고 가는 줄이 여럿인 난간(지점 18)
    'dark-rail': (w, to) => { const c = new BeamBatch(), e = Math.sign(w.lat), n = Math.round((to - w.s) / 2), d = (to - w.s) / n, P = (s: number, h: number) => V(s, w.lat - e * 0.16 * (h / 1.1) ** 2, h); for (let i = 0; i <= n; i++) { const s = w.s + i * d; for (let k = 0; k < 4; k++) c.add(P(s, k * 0.28), P(s, (k + 1) * 0.28), 0.07, 0.05); if (i < n) for (const h of [0.2, 0.36, 0.52, 0.68, 0.84]) c.add(P(s, h), P(s + d, h), 0.02); if (i < n) c.add(P(s, 1.12), P(s + d, 1.12), 0.075, 0.05); } group.add(c.build(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2, color: '#2f3234' }))); },
    // 모서리가 둥근 턱을 두른 풀섬(지점 2). text 는 맞은편 옆 거리
    isle: (w, to) => { const [e1, lawn = '#7d8a3e'] = w.text!.split('|'), l1 = Number(e1), m = (w.lat + l1) / 2, hw = Math.abs(l1 - w.lat) / 2, hl = (to - w.s) / 2, c = (w.s + to) / 2, R = Math.min(0.7, hw), ring = (o: number) => { const q: [number, number][] = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 5; k++) { const a = ((a0 + k / 5) * Math.PI) / 2; q.push([sx * (hw - R) + Math.cos(a) * (R - o), sz * (hl - R) + Math.sin(a) * (R - o)]); } return q; };
      const slab = (o: number, h: number, col: string) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring(o).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return tint(g, col, T(0, 0, 0)); };
      place(c, m, [slab(0, 0.13, '#b9b7ae'), slab(0.15, 0.15, lawn)]); },
    // 건너편 물가의 밝은 돌 호안(지점 33~36): 물에서 5m 높이까지 비탈에 붙인 띠. lat 은 찾기 시작할 옆 거리
    revet: (w, to) => {
      const e = Math.sign(w.lat), pos: number[] = [], uv: number[] = [], idx: number[] = [], n = Math.ceil((to - w.s) / 6), N = 7;
      for (let i = 0; i <= n; i++) { const s = w.s + ((to - w.s) * i) / n; let l = Math.abs(w.lat); while (l < 170 && Y(s, e * l) < water + 0.1) l += 1; let hi = l; while (hi < l + 16 && Y(s, e * hi) < water + 4.6) hi += 0.5; for (let k = 0; k <= N; k++) { const t = k / N, q = l - 0.6 + (hi - l + 0.6) * t, v = V(s, e * q, 0); pos.push(v.x, Math.max(v.y + (k === N ? 0.05 : 0.45), water - 0.3), v.z); uv.push(s / 24, t); } }
      for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const a = i * (N + 1) + k, b = a + N + 1; idx.push(...(e < 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
      const map = canvasTexture(1024, 256, (c) => { c.fillStyle = '#9f9a8b'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 1500; i++) { const y = r() * 256, x = r() * 1024, k = 122 + r() * 72; c.fillStyle = `rgba(${k},${k - 5},${k - 18},.55)`; c.beginPath(); c.ellipse(x, y, 6 + r() * 16, 4 + r() * 8, 0, 0, 7); c.fill(); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(70,66,54,${0.08 + r() * 0.16})`; c.fillRect(r() * 1024, r() * 256, 3 + r() * 40, 2 + r() * 9); } c.fillStyle = 'rgba(214,210,198,.75)'; c.fillRect(0, 0, 1024, 26); c.fillStyle = 'rgba(66,64,52,.5)'; c.fillRect(0, 236, 1024, 20); }); map.wrapS = THREE.RepeatWrapping;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map, color: '#d8cdb4', side: THREE.DoubleSide }), 0.8)); m.receiveShadow = true; group.add(m);
    },
    // 아라마루 전망대: 비탈 위에 얹힌 타원 유리 바닥 고리
    skywalk: (w) => { const a = 23, b = 13, N = 44, g: THREE.BufferGeometry[] = [], y = 3.2, p = (t: number, k: number) => [Math.cos(t) * b * k + 8, Math.sin(t) * a * k] as const; for (let i = 0; i < N; i++) { const t0 = (i / N) * 6.283, t1 = ((i + 1) / N) * 6.283, tm = (t0 + t1) / 2, [x, z] = p(tm, 1), [xa, za] = p(t0, 1), [xb, zb] = p(t1, 1), L = Math.hypot(xb - xa, zb - za) + 0.1, ry = Math.atan2(xb - xa, zb - za); g.push(box(4.2, 1.1, L, '#2f6ea6', T(x, y - 0.3, z, ry)), box(2, 0.06, L, '#6f979e', T(x, y + 0.28, z, ry))); for (const k of [0.86, 1.14]) { const [u, v] = p(tm, k); g.push(box(0.05, 0.9, L * k, '#5b7fa0', T(u, y + 0.75, v, ry))); } }
      // 참고 자료 35에는 굵은 콘크리트 다리 둘이 보인다. 고리의 물가 쪽 앞뒤에 하나씩 세운다
      for (const t of [1.15, -0.05]) { const [x, z] = p(t, 1); g.push(box(1.4, 26, 1.7, '#a7a69e', T(x, y - 13.6, z))); } place(w.s, w.lat, g, w.lat < 0 ? 0 : Math.PI); },
    // 능선의 통신 기둥(34): 가는 기둥, 가로대 둘, 꼭대기의 안테나 묶음. text 는 높이
    'cell-mast': (w) => { const H = Number(w.text ?? 30), c = '#5f666a', g: THREE.BufferGeometry[] = [cyl(0.2, 0.42, H, 8, c, T(0, H / 2, 0))]; for (const y of [H - 6.8, H - 9.4]) for (const a of [0, Math.PI / 2]) g.push(box(3.4, 0.12, 0.12, c, T(0, y, 0, a))); for (const y of [H - 3.2, H - 0.5]) for (let i = 0; i < 6; i++) g.push(box(2, 0.1, 0.1, c, T(Math.sin(i * 1.047) * 1.72, y, Math.cos(i * 1.047) * 1.72, i * 1.047))); for (let i = 0; i < 9; i++) g.push(box(0.42, 2.6, 0.24, i % 3 ? '#878d90' : '#6e7578', T(Math.sin(i * 0.698) * 1.95, H - 1.8 + (i % 2) * 0.4, Math.cos(i * 0.698) * 1.95, i * 0.698))); place(w.s, w.lat, g, w.lat < 0 ? 0 : Math.PI); },
    // 아라타워(높이 80m: OSM). 위로 조금 좁아지는 유리 기둥, 벌어지는 골조, 두 층 유리 상자(모양은 받은 사진)
    'ara-tower': (w) => {
      const sq = (r0: number, r1: number, h: number, c: string, y: number) => { const q = new THREE.CylinderGeometry(r0 * 1.414, r1 * 1.414, h, 4).toNonIndexed(); q.computeVertexNormals(); q.rotateY(Math.PI / 4); return tint(q, c, T(0, y, 0)); };
      const g = [box(34, 11, 22, '#d3d6d4', T(4, 5.5, 0)), box(34.4, 1.6, 22.4, '#5d7682', T(4, 4, 0)), box(34.4, 1.6, 22.4, '#5d7682', T(4, 8, 0)), box(17, 17, 15, '#a9b8bc', T(0, 8.5, 0)), sq(4.6, 6.2, 46, '#7d9cae', 34), sq(9, 4.7, 5, '#8fa3ab', 59.5), sq(9.6, 9.4, 5.6, '#567583', 64.6), sq(9.9, 9.9, 0.7, '#dde2e1', 61.8), sq(9.9, 9.9, 0.7, '#dde2e1', 67.6), sq(8, 8, 1.2, '#b8c4c6', 68.5), sq(9.4, 8.7, 4.6, '#5f8494', 71.4), sq(9.8, 9.8, 0.6, '#dde2e1', 73.9), sq(5, 5, 2, '#c5ccca', 75)];
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.push(cyl(0.5, 0.6, 47, 8, '#dbe1e0', T(x * 5.35, 34, z * 5.35, 0, -z * 0.035, x * 0.035))); for (const k of [0, 1]) g.push(box(0.4, 7, 0.4, '#dbe1e0', T(k ? x * 6.9 : 0, 59.6, k ? 0 : z * 6.9, 0, k ? 0 : z * 0.7, k ? -x * 0.7 : 0))); }
      for (let y = 14; y < 57; y += 4.2) g.push(sq(5.95 - (y - 11) * 0.034, 5.95 - (y - 11) * 0.034, 0.35, '#c3cfd1', y));
      for (let a = 0; a < 16; a++) g.push(cyl(0.05, 0.05, 1.4, 6, '#cfd5d4', T(Math.cos(a * 0.3927) * 8.6, 74.9, Math.sin(a * 0.3927) * 8.6))); g.push(cyl(0.12, 0.2, 5, 6, '#c8cdcc', T(2, 78, 0)), cyl(0.1, 0.16, 3.6, 6, '#c8cdcc', T(-3, 77.4, 1)));
      place(w.s, w.lat, g, 0.5);
    },
    // 정서진의 노을종 조형물: 안쪽을 둥글게 파낸 조약돌 꼴의 흰 고리와 종
    bell: (w) => { const t = new THREE.TorusGeometry(5.6, 1.9, 18, 48); t.scale(1.55, 1, 0.75); place(w.s, w.lat, [tint(t, '#e4e6e3', T(0, 6.4, 0)), box(17, 0.4, 8, '#9d9a90', T(0, 0.1, 0)), cyl(0.05, 0.05, 2.2, 6, '#7a7d7c', T(0, 9.6, 0)), cyl(0.45, 0.95, 1.7, 16, '#8f7a45', T(0, 7.9, 0))], w.text ? parseFloat(w.text) : 0); },
    // 선착장: 물 위 바닥판, 노랑·흰 말뚝, 빨간 보트
// 부잔교: 나무 상판과 검은 타이어, 물에 박은 말뚝(처음과 끝은 노랑), 안쪽에 붉은 구조 고무보트(지점 26)
    pier: (w, to) => {
      const L = to - w.s, mid = (w.s + to) / 2, y = afloat(mid, w.lat), z = (s: number) => mid - s, g: THREE.BufferGeometry[] = [box(3.3, 0.55, L, '#6f7472', T(0, 0.2, 0)), box(3.36, 0.07, L, '#c9c3b2', T(0, 0.5, 0))];
      for (const [q, c] of [[17.5, 'y'], [21.7, 'r'], [33, ''], [41, ''], [45, ''], [57, ''], [70, ''], [86, ''], [99.5, 'y']] as [number, string][]) { const Z = z(w.s - 16.4 + q), P = (h: number, H: number, col: string) => cyl(0.31, 0.31, H, 14, col, T(-1.98, h + H / 2, Z)); g.push(P(-1.5, 3.1, '#cfdde2'), P(1.6, 3.1, c === 'y' ? '#e0ab1c' : '#dbe3e4'), cyl(0.02, 0.36, 0.55, 14, '#f3f4f1', T(-1.98, 4.97, Z))); if (c === 'r') g.push(cyl(0.314, 0.314, 0.5, 14, '#8a5a3a', T(-1.98, 1.1, Z)), cyl(0.313, 0.313, 0.22, 14, '#a87950', T(-1.98, 2.5, Z))); }
      for (let q = 0.6; q < L - 1; q += q < 4 ? 1.1 : 9) { const t = new THREE.TorusGeometry(0.3, 0.13, 6, 14); t.rotateY(Math.PI / 2); g.push(tint(t, '#17191a', T(1.72, 0.18, z(w.s + q)))); }
      const b = z(w.s + 7), X = 3.2, tube = (x: number, len: number, off: number) => { const t = new THREE.CapsuleGeometry(0.3, len, 4, 10); t.rotateX(Math.PI / 2); return tint(t, '#c8402f', T(x, 0.42, b + off)); };
      const nose = new THREE.ConeGeometry(1.15, 2.3, 10); nose.rotateX(Math.PI / 2); nose.scale(1, 0.32, 1); // 뱃머리는 다가오는 쪽
      g.push(tube(X - 0.95, 5.2, -0.4), tube(X + 0.95, 5.2, -0.4), tint(nose, '#c23a2a', T(X, 0.44, b + 3.4)), box(1.9, 0.5, 5.8, '#a83226', T(X, 0.2, b - 0.4)), box(1.2, 0.8, 1, '#c8402f', T(X, 0.95, b + 0.9)), box(1.15, 0.75, 0.05, '#b9cdd2', T(X, 1.6, b + 1.1)), box(1.3, 0.08, 1.3, '#c8402f', T(X, 2.02, b + 0.6)), box(1.2, 0.07, 1.2, '#c8402f', T(X, 1.95, b - 2.1)));
      for (const [dx, dz] of [[-0.58, 1.15], [0.58, 1.15], [-0.58, 0.05], [0.58, 0.05], [-0.55, -1.55], [0.55, -1.55], [-0.55, -2.65], [0.55, -2.65]]) g.push(cyl(0.03, 0.03, 1.4, 6, '#c8402f', T(X + dx, 1.3, b + dz)));
      for (const dx of [-0.35, 0.35]) g.push(box(0.42, 0.75, 0.55, '#24282b', T(X + dx, 0.95, b - 3.4)));
      for (const dz of [-0.4, -1]) g.push(box(0.6, 0.5, 0.45, '#2b2f32', T(X, 0.8, b + dz)));
      place(mid, w.lat, up(g, y));
    },
    // 물가 나무 데크: 갈색 널과 앞판, 기둥 끝이 안으로 꺾인 검은 난간. text 는 길에서 건너오는 곳의 처음과 끝(데크 시작점에서 잰 거리). 부잔교로 내려가는 다리가 가운데 있다(지점 26)
    'quay-deck': (w, to) => {
      const W = 1.7, [c0, c1] = (w.text ?? '0,0').split(',').map((q) => w.s + +q), rail = new BeamBatch(), H = (s: number, l: number) => Y(s, -1.9) - Y(s, l), P = (s: number, l: number, h: number) => V(s, l, h + H(s, l)), g = (s0: number, s1: number, l: number, wide: number) => place((s0 + s1) / 2, l, up([box(wide, 0.09, s1 - s0, '#94705c', T(0, -0.02, 0)), box(wide + 0.06, 0.32, s1 - s0 + 0.06, '#6d5148', T(0, -0.23, 0)), ...[-1, 1].map((e) => box(0.2, 2.6, 0.2, '#6f6a62', T((e * wide) / 2 - e * 0.2, -1.6, (s1 - s0) / 2 - 0.3)))], H((s0 + s1) / 2, l)));
      for (let s = w.s; s < to - 0.1; s += 6) g(s, Math.min(to, s + 6), w.lat, W); g(c0, c1, (w.lat + W / 2 - 4.2) / 2, -4.2 - w.lat - W / 2);
      const post = (s: number, l: number, dir: number) => { rail.add(P(s, l, -0.05), P(s, l, 1.02), 0.075); rail.add(P(s, l, 1.0), P(s, l + dir * 0.16, 1.16), 0.075); }, run = (s0: number, s1: number, l: number, dir: number) => { const n = Math.max(1, Math.round((s1 - s0) / 2.45)); for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; post(s, l, dir); if (i < n) { const e = s0 + ((s1 - s0) * (i + 1)) / n; for (const h of [0.2, 0.36, 0.52, 0.68, 0.84]) rail.add(P(s, l, h), P(e, l, h), 0.018); rail.add(P(s, l, 0.99), P(e, l, 0.99), 0.05); } } };
      const out = w.lat - W / 2 + 0.08, inn = w.lat + W / 2 - 0.08, m = (c0 + c1) / 2 + 0.6; run(w.s + 0.1, m - 1.3, out, 1); run(m + 1.3, to - 0.1, out, 1); run(w.s + 0.1, w.s + 3.4, inn, -1); for (const h of [0.2, 0.36, 0.52, 0.68, 0.84, 0.99]) rail.add(P(w.s + 0.1, out, h), P(w.s + 0.1, inn, h), h > 0.9 ? 0.05 : 0.018);
      // 부잔교로 내려가는 다리
      const slope = new BeamBatch(), far = -19.9, low = water - Y(m, -1.9) + 0.55; for (const e of [-1.05, 1.05]) { const a = P(m + e, out, 0), b = a.clone().setY(a.y + low), q = P(m + e, far, 0); b.x = q.x; b.z = q.z; slope.add(a, b, 0.16); for (const h of [0.55, 1.05]) slope.add(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.05); for (let i = 0; i <= 6; i++) { const p = a.clone().lerp(b, i / 6); slope.add(p, p.clone().setY(p.y + 1.05), 0.05); } }
      for (let i = 0; i < 40; i++) { const f = (e: number) => { const a = P(m + e, out, 0.03), q = P(m + e, far, 0); return a.clone().lerp(new THREE.Vector3(q.x, a.y + low, q.z), (i + 0.5) / 40); }; slope.add(f(-1), f(1), 0.27); }
      group.add(rail.build(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2, color: '#1f2123' })), slope.build(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.1, color: '#a9adab' })));
    },
    // 흰 바탕에 파란 칸이 있는 안내 기둥(지점 26). 글은 읽히지 않아 넣지 않는다
    'info-post': (w) => place(w.s, w.lat, [box(0.8, 1.9, 0.14, '#e6ebee', T(0, 1.02, 0)), box(0.62, 0.62, 0.16, '#2f62b4', T(0, 1.42, 0)), box(0.62, 0.05, 0.16, '#7f98bb', T(0, 0.9, 0)), box(0.62, 0.05, 0.16, '#7f98bb', T(0, 0.75, 0))]),
    // 바람 조형물: 풀밭에 선 어두운 기둥들과 낮은 돌담
    sails: (w, to) => { if (w.text === 'reeds') { REEDS.forEach(([d, l, h], i) => { const y = Y(w.s + d, l) - Y(w.s, 0); place(w.s + d, l, reed(h - y, i)); }); return; } for (let s = w.s, i = 0; s <= to; s += 1.1, i++) { const h = 5 + ((i * 5) % 4) * 0.8, a = 0.4 + (i % 5) * 0.35; place(s, w.lat + Math.sin(i * 2.3) * 3.4, [cyl(0.05, 0.07, h, 8, '#33302f', T(0, h / 2, 0)), box(1.1, 0.05, 0.3, '#3b3836', T(0.25, h + 0.05, 0, a, 0, 0.45)), box(0.7, 0.05, 0.22, '#3b3836', T(-0.1, h - 0.5, 0, a, 0, 0.45)), box(0.5, 0.1, 0.5, '#8b887f', T(0, 0.05, 0))]); } place(w.s - 5, w.lat - 1, [box(0.6, 0.9, 10, '#97917f', T(0, 0.4, 0))]); },
    // 뱃길조각공원의 검정·갈색 상자 조각
    'box-art': (w, to) => { for (let s = w.s, i = 0; s <= to; s += 9, i++) { const c = i % 2 ? '#6d4a35' : '#1f2022', h = 2.2 + (i % 3) * 0.8; place(s, w.lat + (i % 2) * 5, [box(1.8, 0.18, 1.8, '#a5a298', T(0, 0.09, 0)), box(0.3, h, 1.5, c, T(-0.6, h / 2, 0)), box(0.3, h, 1.5, c, T(0.6, h / 2, 0)), box(1.5, 0.3, 1.5, c, T(0, h - 0.15, 0))], i * 0.6); } },
    // 두리나루의 ㄷ자 회색 쉼터
    'u-shelter': (w) => place(w.s, w.lat, [box(3.6, 0.45, 9, '#8f9596', T(0, 3.3, 0)), box(3.2, 3.2, 0.5, '#8f9596', T(0, 1.6, 4.3, 0, -0.12)), box(3.2, 3.2, 0.5, '#8f9596', T(0, 1.6, -4.3, 0, 0.12)), ...bench(0.2, 0)]),
    // 노점 천막과 빨간 파라솔
    tents: (w, to) => { for (let s = w.s, i = 0; s <= to; s += 6.5, i++) { const g = [cyl(0.05, 2.9, 0.9, 4, ['#2f6fb0', '#e6e8e6', '#2f6fb0'][i % 3], T(0, 2.75, 0, Math.PI / 4)), box(3, 0.7, 1.1, '#cfcac0', T(0, 0.45, 0))]; for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) g.push(cyl(0.03, 0.03, 2.4, 6, '#d5d8d7', T(x, 1.2, z))); place(s, w.lat, g); if (i % 2) place(s + 3.2, w.lat - Math.sign(w.lat) * 1.6, [cyl(0.03, 0.03, 2, 6, '#d5d8d7', T(0, 1, 0)), tint(new THREE.ConeGeometry(1.3, 0.55, 8), '#b8302a', T(0, 2, 0))]); } },
    // 계양대교 밑 귤현나루: 반투명 유리 곡면 승강기동
    'glass-hall': (w) => { const g = [cyl(6.2, 6.2, 15, 40, '#a9bdb8', T(0, 7.5, 0)), cyl(6.7, 6.7, 0.5, 40, '#c7cbca', T(0, 15.2, 0)), cyl(6.35, 6.35, 0.22, 40, '#7f8987', T(0, 5, 0)), cyl(6.35, 6.35, 0.22, 40, '#7f8987', T(0, 10, 0)), cyl(6.6, 6.7, 0.5, 40, '#8c8a83', T(0, 0.2, 0))]; for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283; g.push(box(0.08, 15, 0.14, '#d5dbd9', T(Math.sin(a) * 6.24, 7.5, Math.cos(a) * 6.24, a))); } place(w.s, w.lat, g); },
    // 한옥 정자
    pavilion: (w) => { if (w.text === 'navy') { // 납작한 남색 지붕 쉼터와 나무 탁자 둘
      const g = [box(6.6, 0.16, 5, '#262e3f', T(0, 2.72, 0)), box(6.4, 0.14, 4.8, '#8a7a68', T(0, 2.58, 0))]; for (const x of [-2.9, 0, 2.9]) for (const z of [-2.1, 2.1]) g.push(box(0.2, 2.6, 0.2, '#5d4334', T(x, 1.28, z)));
      for (const x of [-1.5, 1.5]) g.push(box(0.8, 0.06, 1.8, '#7a5c45', T(x, 0.74, 0)), ...[-0.72, 0.72].map((e) => box(0.28, 0.05, 1.8, '#7a5c45', T(x + e, 0.44, 0))), ...[-0.6, 0.6].map((e) => box(1.5, 0.07, 0.09, '#5d4334', T(x, 0.4, e))), ...[-0.6, 0.6].map((e) => box(0.3, 0.7, 0.09, '#5d4334', T(x, 0.36, e)))); place(w.s, w.lat, g); return; }
      if (w.text === 'octagon') { // 청회색 기와를 얹은 팔각 정자(새재 97.8km). 지붕 폭은 참고 자료에서 쟀고 기둥과 난간은 어림이다
        const at = (r: number, i: number) => [Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r, Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r] as const, g = [cyl(3.5, 3.6, 0.45, 8, '#a39c8e', T(0, 0.2, 0, Math.PI / 8)), cyl(3.4, 3.4, 0.06, 8, '#7a5f47', T(0, 0.45, 0, Math.PI / 8)), cyl(0.35, 4.3, 1.5, 8, '#66757d', T(0, 3.95, 0, Math.PI / 8)), cyl(4.3, 4.15, 0.16, 8, '#5b4a3c', T(0, 3.13, 0, Math.PI / 8)), cyl(0.12, 0.42, 0.55, 8, '#5f6d75', T(0, 4.9, 0))];
        for (let i = 0; i < 8; i++) { const [x, z] = at(3.15, i), [x1, z1] = at(3.15, i + 1), L = Math.hypot(x1 - x, z1 - z), ry = Math.atan2(x1 - x, z1 - z); g.push(cyl(0.13, 0.13, 2.7, 10, '#5f3f31', T(x, 1.8, z)), box(0.12, 0.2, L, '#5f3f31', T((x + x1) / 2, 2.95, (z + z1) / 2, ry))); if (i !== 0) for (const y of [0.72, 0.95]) g.push(box(0.07, 0.07, L, '#5f3f31', T((x + x1) / 2, y, (z + z1) / 2, ry))); }
        place(w.s, w.lat, g, alongside(w.lat)); return; }
      if (w.text === 'wood') { const g = [box(5, 0.12, 5, '#9c9688', T(0, 0.04, 0)), cyl(0.5, 4.1, 1.25, 4, '#8d7863', T(0, 3.35, 0, Math.PI / 4)), box(5.9, 0.16, 5.9, '#7a6552', T(0, 2.7, 0)), cyl(0.2, 0.75, 0.4, 4, '#7a6552', T(0, 4.1, 0, Math.PI / 4))]; for (const x of [-2.2, 0, 2.2]) for (const z of [-2.2, 0, 2.2]) if (x || z) g.push(box(0.18, 2.65, 0.18, '#7d5a45', T(x, 1.35, z))); for (const e of [-2.2, 2.2]) g.push(box(0.1, 0.1, 4.4, '#7d5a45', T(e, 0.8, 0)), box(0.42, 0.08, 4, '#8b6a52', T(e * 0.88, 0.45, 0))); place(w.s, w.lat, g); return; } const g = [box(6, 0.7, 6, '#8e8a80', T(0, 0.3, 0)), cyl(0.4, 5.4, 2.2, 4, '#4a4f52', T(0, 5.2, 0, Math.PI / 4)), box(6.2, 0.3, 6.2, '#4f7b66', T(0, 4, 0))]; for (const x of [-2.4, 0, 2.4]) for (const z of [-2.4, 0, 2.4]) if (x || z) g.push(cyl(0.16, 0.18, 3.4, 10, '#7f3b2b', T(x, 2.3, z))); for (const e of [-2.4, 2.4]) g.push(box(4.8, 0.5, 0.08, '#8b4a34', T(0, 1.1, e)), box(0.08, 0.5, 4.8, '#8b4a34', T(e, 1.1, 0))); place(w.s, w.lat, g); },
    // 천막지붕 파라솔 쉼터
    umbrellas: (w, to) => { for (let s = w.s; s <= to; s += 7.5) { const g = [cyl(0.09, 0.09, 3, 10, '#6a4a35', T(0, 1.5, 0))]; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, c = new THREE.CylinderGeometry(0.02, 1.02, 2.1, 3); c.scale(1, 1, 0.1); g.push(tint(c, i % 2 ? '#e8dfc9' : '#dcd1b8', T(Math.sin(a) * 1.05, 3.02 - 0.12, Math.cos(a) * 1.05, a, 1.36))); } g.push(...bench(1.3, 0), ...bench(-1.3, 0, Math.PI)); place(s, w.lat, g); } },
    // 뱃길 사진을 담은 긴 안내판(내용은 옮기지 않음)
    'photo-board': (w) => { const t = alongside(w.lat); place(w.s, w.lat, [box(0.3, 2.1, 0.3, DARK, T(-2.7, 1, 0)), box(0.3, 2.1, 0.3, DARK, T(2.7, 1, 0)), box(6.6, 1.7, 0.12, '#d8dcdb', T(0, 1.9, 0))], t); hang(w.s, w.lat, board(signTexture(1024, 256, '#cfdde4', (c) => { c.fillStyle = '#3f8fb2'; c.fillRect(0, 0, 1024, 50); c.fillStyle = '#fff'; c.font = `700 30px ${FONT}`; c.fillText(w.text ?? '경인아라뱃길', 512, 27); for (let i = 0; i < 4; i++) { const x = 24 + i * 250; c.fillStyle = '#a9c0c4'; c.fillRect(x, 74, 226, 150); c.fillStyle = '#5f8fa0'; c.fillRect(x, 150, 226, 40); c.fillStyle = '#7f8f63'; c.fillRect(x, 190, 226, 34); } }), 6.4, 1.6), 0, 1.9, 0, t); },
    // 둥근 지붕의 초록 자판기 쉼터
    vending: (w) => { const g = [box(5.6, 0.12, 2.6, '#7c5b41', T(0, 2.75, 0, 0, 0.12))]; for (const x of [-2.6, 2.6]) for (const z of [-1.1, 1.1]) g.push(box(0.09, 2.7, 0.09, '#54595a', T(x, 1.35, z))); for (let i = 0; i < 5; i++) g.push(box(0.95, 1.85, 0.8, i % 2 ? '#1f8a58' : '#2a9a66', T(-2 + i, 0.95, -0.5)), box(0.7, 0.9, 0.04, '#dfe9e2', T(-2 + i, 1.2, -0.08))); place(w.s, w.lat, g, alongside(w.lat)); },
    'wood-bench': (w, to) => { for (let s = w.s; s <= to; s += parseFloat(w.text ?? '9')) place(s, w.lat, bench(0, 0, w.lat > 0 ? 0 : Math.PI)); },
    // 갈색 네모 화장실과 통나무 부스
    privy: (w) => { place(w.s, w.lat, [box(4.6, 3.5, 3.4, '#5f4738', T(0, 1.65, 0)), box(4.8, 0.14, 3.6, '#3f3128', T(0, 3.45, 0)), box(1.05, 2.1, 0.08, '#33302e', T(-0.4, 1.05, 1.72)), box(0.95, 0.42, 0.06, '#2358a8', T(0.75, 2.35, 1.73)), ...Array.from({ length: 14 }, (_, i) => box(0.04, 3.4, 3.42, '#6e5443', T(-2.15 + i * 0.33, 1.66, 0.01)))], alongside(w.lat)); },
    'log-booth': (w) => { const g = [box(2.4, 2.1, 2, '#b47a45', T(0, 1.05, 0)), gable(2.6, 3, 0.75, '#a05a35', T(0, 2.1, 0, Math.PI / 2)), box(0.8, 0.75, 0.06, '#55666c', T(0.3, 1.35, 1.02)), box(1, 0.95, 0.04, '#e8e2d2', T(0.3, 1.35, 1.0))]; for (let y = 0.15; y < 2; y += 0.24) g.push(box(2.46, 0.03, 2.06, '#8f5d33', T(0, y, 0))); place(w.s, w.lat, g, alongside(w.lat)); },
    // 자전거전용이 끝나는 자리의 세로로 긴 흰 판: 되돌아오는 쪽에서 그림이 보이고, 달리는 쪽에서는 회색 뒷면이 보인다(새재 335번, 2024-09 참고 자료)
    'round-sign': (w) => {
      place(w.s, w.lat, [cyl(0.03, 0.03, 2.9, 10, ZINC, T(0, 1.45, 0.05)), box(0.6, 0.86, 0.02, '#8f9496', T(0, 2.5, -0.005))]);
      hang(w.s, w.lat, board(signTexture(300, 430, '#efefea', (c) => {
        c.strokeStyle = '#1d1f21'; c.lineWidth = 4; c.strokeRect(6, 6, 288, 418); c.beginPath(); c.moveTo(6, 356); c.lineTo(294, 356); c.stroke();
        c.fillStyle = '#1f78c8'; c.beginPath(); c.arc(150, 182, 126, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 9;
        for (const x of [104, 196]) { c.beginPath(); c.arc(x, 180, 34, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(104, 180); c.lineTo(134, 122); c.lineTo(180, 122); c.lineTo(150, 180); c.closePath(); c.moveTo(196, 180); c.lineTo(176, 100); c.lineTo(156, 100); c.stroke();
        c.font = `700 40px ${FONT}`; c.fillText('자전거전용', 150, 252); c.strokeStyle = '#1d1f21'; c.lineWidth = 7; for (const d of [-30, -10, 10, 30]) { c.beginPath(); c.moveTo(24 + d, 340); c.lineTo(276 + d, 30); c.stroke(); }
        c.fillStyle = '#1d1f21'; c.font = `700 31px ${FONT}`; c.fillText('자전거전용도로 해제', 150, 392);
      }), 0.6, 0.86, false), 0, 2.5, -0.03, Math.PI);
    },
    'warn-sign': (w) => { place(w.s, w.lat, [cyl(0.045, 0.05, 2.9, 10, ZINC, T(0, 1.45, -0.05)), tint(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 3), '#c3272b', T(0, 2.75, 0, 0, -Math.PI / 2)), tint(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 3), '#f0c21d', T(0, 2.75, 0.01, 0, -Math.PI / 2)), box(0.06, 0.24, 0.04, '#1b1c1d', T(0, 2.78, 0.05))]); },
    // 갑문: 콘크리트 두 벽과 문짝, 조작실 탑. text 는 물길 폭
    'lock-gate': (w, to) => { const W = parseFloat(w.text ?? '22'), L = to - w.s, y = afloat((w.s + to) / 2, w.lat), g: THREE.BufferGeometry[] = []; for (const e of [-1, 1]) g.push(box(6, 9, L, '#aba79b', T(e * (W / 2 + 3), 3, 0)), box(0.1, 1.1, L, '#8f979a', T(e * (W / 2 + 0.2), 8, 0))); for (const z of [-L / 2 + 8, L / 2 - 8]) { g.push(box(W, 7.4, 1.6, '#47606b', T(0, 3, z))); for (const e of [-1, 1]) g.push(box(5, 17, 6, '#c3c1b8', T(e * (W / 2 + 3), 13, z)), box(5.4, 3, 6.4, '#5b7480', T(e * (W / 2 + 3), 20, z)), box(6, 0.5, 7, '#8c8f8d', T(e * (W / 2 + 3), 21.8, z))); g.push(box(W + 2, 1.6, 3, '#6f8791', T(0, 18, z))); } place((w.s + to) / 2, w.lat, up(g, y)); },
    // 비탈을 오르는 나무 계단
    steps: (w) => { const e = Math.sign(w.lat), g: THREE.BufferGeometry[] = [], y0 = Y(w.s, w.lat); for (let k = 0; k < 26; k++) { const l = w.lat + e * k * 0.42, y = Math.max(k * 0.18, Y(w.s, l) - y0 + 0.1); g.push(box(0.44, 0.16, 1.7, '#7d5a40', T(e * k * 0.42, y, 0))); if (k % 4 === 0) for (const z of [-0.95, 0.95]) g.push(box(0.1, 1.1, 0.1, '#5b3a28', T(e * k * 0.42, y + 0.5, z))); } place(w.s, w.lat, g); void r; },
    'purple-sign': (w) => place(w.s, w.lat, [box(0.05, 0.6, 0.95, '#6b4a8f', T(0, 0.95, 0)), box(0.06, 0.14, 0.8, '#e8e4ee', T(Math.sign(-w.lat) * 0.01, 1.05, 0))]),
  };
}
