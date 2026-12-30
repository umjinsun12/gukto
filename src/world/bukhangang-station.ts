import * as THREE from 'three';
import type { SpotKit } from './bukhangang-spots';
import { box, T } from './geo';

/** 169번 오른쪽 백양리역(49.25~49.44km). 기둥 위 승강장, 흰 띠 난간과 물결 모양 노란 띠, 휘어 오르는 지붕틀은 2015년 8월 참고 자료,
 *  승강장 두 줄과 20m 마다 바뀌는 지붕, 가운데의 황토색 역사는 2026년 12월에 본 참고 자료를 따랐다. 높이는 169번 화소로 잰 어림이고 강 반대쪽은 어림이다. 역 이름은 넣지 않는다 */
const FROM = 49244, TO = 49434, NEAR = 29.4, FAR = 59, LOW = 49410;
const ARCS: [number, number][] = [[49244, 49284], [49284, 49325], [49349, 49386], [49386, 49434]];
export function buildStation({ has, V, put: lay, bar }: SpotKit) {
  if (!has(FROM) || !has(TO)) return;
  const white = '#d3d6d5', joint = '#a9aeae', conc = '#8f8d85', yellow = '#c9a645', dark = '#2c3031', base = V(49336, 0, 0).y;
  const lat = (s: number) => NEAR + ((s - FROM) / (TO - FROM)) * 1.6;
  // 승강장은 곧고 자전거길은 굽으므로, 앞면의 두 끝을 곧게 이은 선을 따라 자리를 잡는다
  const A = V(FROM, NEAR, 0), B = V(TO, lat(TO), 0), span = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / span, uz = (B.z - A.z) / span;
  const at = (s: number, l: number, h: number) => { const u = ((s - FROM) / (TO - FROM)) * span, w = l - lat(s); return new THREE.Vector3(A.x + ux * u - uz * w, base + h, A.z + uz * u + ux * w); };
  const put = (s: number, l: number, g: THREE.BufferGeometry[], _turn: number, y: number) => {
    const p = at(s, l, 0); let q = s, tx = 0, tz = 1; for (let i = 0; i < 8; i++) { const o = V(q, 0, 0), a = V(q - 0.5, 0, 0), b = V(q + 0.5, 0, 0), d = Math.hypot(b.x - a.x, b.z - a.z); tx = (b.x - a.x) / d; tz = (b.z - a.z) / d; q += ((p.x - o.x) * tx + (p.z - o.z) * tz) * 0.7; }
    const o = V(q, 0, 0); lay(q, -(p.x - o.x) * tz + (p.z - o.z) * tx, g, Math.atan2(ux, uz) - Math.atan2(tx, tz), y);
  };
  // 10m 씩 끊어 노선을 따라 놓는다. 지역 좌표 x 는 왼쪽(강 쪽)이 +
  for (let s0 = FROM; s0 < TO; s0 += 10) {
    const s = s0 + 5; if (!has(s)) continue; const g: THREE.BufferGeometry[] = [], n = lat(s), X = (l: number) => n - l, mid = (NEAR + FAR) / 2;
    // 승강장 바닥과 흰 난간 띠, 그 밑의 노란 물결
    g.push(box(FAR - NEAR, 1.3, 10.02, conc, T(X(mid), 20.1, 0)), box(0.25, 2.9, 10.02, white, T(0, 20.7, 0)), box(0.25, 2.9, 10.02, white, T(X(FAR), 20.7, 0)));
    for (const z of [-5, 0]) g.push(box(0.27, 2.9, 0.05, joint, T(0, 20.7, z)));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI, b = ((k + 1) / 8) * Math.PI, ya = 18.7 + Math.sin(a) * 0.75, yb = 18.7 + Math.sin(b) * 0.75, z = -5 + (k + 0.5) * 1.25; g.push(box(0.5, 0.32, Math.hypot(1.25, yb - ya) + 0.04, yellow, T(0.1, (ya + yb) / 2, z, 0, -Math.atan2(yb - ya, 1.25))), box(0.22, 19.6 - (ya + yb) / 2, 1.26, white, T(0, (19.6 + (ya + yb) / 2) / 2, z))); }
    // 승강장 위의 옅은 유리 난간
    g.push(box(0.06, 1.1, 9.9, '#9fb9b6', T(-0.2, 22.75, 0)), box(0.1, 0.08, 10, '#c9cecd', T(-0.2, 23.35, 0)));
    if (s < LOW) {
      // 아래층 통로: 흰 띠 벽, 쇠 난간, 안쪽의 어두운 벽과 기둥
      g.push(box(FAR - NEAR - 4, 0.7, 10.02, conc, T(X(mid), 12.7, 0)), box(0.3, 2.5, 10.02, white, T(0.6, 13.5, 0)), box(FAR - NEAR - 9, 5.4, 10.02, dark, T(X(mid) - 1.5, 16.2, 0)), box(0.9, 5.6, 0.9, conc, T(-2.4, 16.1, 0)));
      for (const z of [-5, 0]) g.push(box(0.32, 2.5, 0.05, joint, T(0.6, 13.5, z)), box(0.09, 5.4, 0.09, '#c4c9c8', T(0.55, 17, z)));
      for (const h of [15.05, 15.35, 15.75]) g.push(box(0.05, 0.05, 10, '#b9bebd', T(0.6, h, 0))); for (let z = -5; z < 5; z += 1.25) g.push(box(0.05, 1.05, 0.05, '#b9bebd', T(0.6, 15.25, z)));
    }
    put(s, n, g, 0, base);
  }
  // 아래층의 끝막이: 비스듬히 잘린 흰 판
  if (has(LOW)) put(LOW, lat(LOW), [box(26, 6.4, 0.3, dark, T(-13.6, 16, 0)), box(1.2, 7.4, 1.6, white, T(0.1, 15.9, 0.4))], 0, base);
  // V 꼴 기둥: 20m 마다 두 줄
  for (let s = FROM + 10; s < TO + 10; s += 20) { if (!has(s)) continue; for (const l of [36, 52]) { const y = V(s, l, 0, true).y - base, top = s < LOW ? 12.4 : 19.5, k = Math.max(y + 2, top - 6.5), g = [box(2.2, k - y + 2, 2.4, conc, T(0, (k + y - 2) / 2 + 0.5, 0)), box(9, 1.1, 2.2, conc, T(0, top - 0.55, 0))]; for (const e of [-1, 1]) { const dx = 3.4, dy = top - 0.8 - k; g.push(box(1.7, Math.hypot(dx, dy) + 0.5, 2, conc, T((e * dx) / 2, k + dy / 2, 0, 0, 0, -e * Math.atan2(dx, dy)))); } put(s, l, g, 0, base); } }
  // 지붕틀: 40m 를 한 번에 휘어 넘는 두 줄 트러스와 그 위의 지붕막(흰색과 옅은 회색이 20m 마다 바뀐다)
  const rise = (s: number) => { const a = ARCS.find((q) => s >= q[0] && s <= q[1]); if (!a) return 0; const t = (s - a[0]) / (a[1] - a[0]); return 4 * t * (1 - t); };
  for (const [a, b] of ARCS) {
    const n = 12, d = (b - a) / n, H = (s: number) => 25.4 + rise(s) * 3.1;
    for (const [l0, l1] of [[0.4, 12.6], [16.2, 29.2]] as const) {
      for (let i = 0; i < n; i++) {
        const s = a + i * d, e = s + d, m = s + d / 2; if (!has(m)) continue; const L = lat(m), ang = -Math.atan2(H(e) - H(s), d);
        put(m, L + (l0 + l1) / 2, [box(l1 - l0, 0.12, Math.hypot(d, H(e) - H(s)) + 0.05, m - a < (b - a) / 2 ? '#e4e8e9' : '#b9c2c5', T(0, 0.2, 0, 0, ang))], 0, base + (H(s) + H(e)) / 2);
        for (const l of [l0, l1]) {
          const lo = (q: number) => H(q) - 1.25 + (q === a || q === b ? 0.6 : 0); bar(m, 'pale', 'tube', at(s, lat(s) + l, H(s)), at(e, lat(e) + l, H(e)), 0.24); bar(m, 'pale', 'tube', at(s, lat(s) + l, lo(s)), at(e, lat(e) + l, lo(e)), 0.18);
          bar(m, 'pale', 'tube', at(s, lat(s) + l, lo(s)), at(m, lat(m) + l, H(m)), 0.11); bar(m, 'pale', 'tube', at(m, lat(m) + l, H(m)), at(e, lat(e) + l, lo(e)), 0.11);
        }
        if (i % 2 === 0) bar(m, 'pale', 'tube', at(s, lat(s) + l0, H(s) - 0.1), at(s, lat(s) + l1, H(s) - 0.1), 0.16);
      }
      // 기둥과 비스듬한 버팀대
      for (const s of [a + 0.4, (a + b) / 2, b - 0.4]) if (has(s)) for (const l of [l0, l1]) { bar(s, 'pale', 'tube', at(s, lat(s) + l, 20.6), at(s, lat(s) + l, H(s) - 0.4), 0.3); for (const e of [-1, 1]) if (s + e * 4 > a && s + e * 4 < b) bar(s, 'pale', 'tube', at(s, lat(s) + l, 22.6), at(s + e * 4, lat(s) + l, H(s + e * 4) - 1), 0.16); }
    }
  }
  // 가운데 역사: 황토색 지붕 띠 둘과 유리벽, 그 사이로 오르는 흰 테
  if (has(49337)) {
    const g: THREE.BufferGeometry[] = [box(33, 7.6, 21, '#7f979b', T(-15.4, 26.4, 0)), box(33.4, 0.5, 21.4, '#c3c9ca', T(-15.4, 30.3, 0))];
    for (const z of [-6.4, 6.4]) g.push(box(35.6, 0.6, 7.4, '#c49a5c', T(-14.6, 30.8, z)), box(0.7, 11.5, 7.4, '#b98f55', T(2.9, 25.4, z))); for (let z = -10; z <= 10; z += 2.5) g.push(box(0.12, 7.6, 0.12, '#dfe2e1', T(1.15, 26.4, z))); for (const h of [24.4, 27]) g.push(box(0.12, 0.12, 21, '#dfe2e1', T(1.15, h, 0)));
    put(49337, lat(49337), g, 0, base);
  }
}
