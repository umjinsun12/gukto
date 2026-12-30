import * as THREE from 'three';
import { rng } from '../core/math';
import type { SpotKit } from './bukhangang-spots';
import { boulders, rockMaterial } from './cliffs';
import { weathered } from './weather';
import { BROOKS } from '../sections/bukhangang.mid';
import { brookAt } from './bukhangang-field';
import { beamMatrix, box, cyl, merge, T, tint } from './geo';

/** 북한강 54~104번 지점의 낱낱 시설. 자리와 크기는 참고 자료 화소에서 재거나 어림했다. 간판의 글은 옮기지 않는다 */
export function buildSpots3({ has, V, put, mesh, group }: SpotKit) {
  // 55번 오른쪽: 이층으로 쌓은 주황 컨테이너와 흰 아래층, 노란 천 두 장
  if (has(15911)) {
    const rib = (x: number, y: number, c: string) => Array.from({ length: 34 }, (_, i) => box(0.05, 2.3, 0.14, c, T(x, y, -5.6 + i * 0.34)));
    put(15909.8, 7.7, [box(2.7, 2.5, 12.2, '#c3c0b4', T(0, 1.25, 0)), box(0.06, 0.8, 9, '#4a4f50', T(1.37, 1.5, 0.6)), box(2.5, 2.6, 12, '#a5633c', T(0, 3.8, 0)), ...rib(1.27, 3.8, '#935634'), ...[-3.4, 0.6].map((z) => box(0.08, 0.95, 1, '#3c4244', T(1.3, 4.1, z))), box(2.2, 1.5, 0.05, '#d8c23a', T(0, 4.1, -6.05)), box(0.05, 1.1, 6, '#d8c23a', T(1.42, 4.6, 5)), box(0.14, 1, 4.4, '#c9443a', T(-0.4, 6, -3)), ...[-4.8, -1.2].map((z) => cyl(0.05, 0.05, 1, 8, '#7d8183', T(-0.4, 5.5, z)))], 0, V(15911, 8.6, -0.6).y);
  }
  // 84~93번: 조종천 물. 물가 밖으로 6m 넓게 깔고 땅이 가린다
  for (const q of BROOKS) {
    const pos: number[] = [], idx: number[] = [], s0 = q[0][0], s1 = q[q.length - 1][0]; let last = -1;
    for (let s = s0; s <= s1; s += 6) {
      if (!has(s)) { last = -1; continue; } const w = brookAt(q, s)!, n = 10, at = pos.length / 3;
      for (let i = 0; i <= n; i++) { const l = w[0] - 6 + ((w[1] - w[0] + 12) * i) / n, p = V(s, l, 0); pos.push(p.x, w[2], p.z); }
      if (last >= 0) for (let i = 0; i < n; i++) { const a = last + i, b = at + i; idx.push(a, a + 1, b, b, a + 1, b + 1); } last = at;
    }
    if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, q[0][0] > 24600 && q[0][0] < 26856 ? brookSkin('#26342f', false, true) : brookSkin(q[0][3] < 30 ? '#2c3327' : '#46585a', q[0][3] < 30)); m.receiveShadow = true; group.add(m);
  }
  // 57번 왼쪽 앞: 철도 다리를 받치는 네모 콘크리트 교각과 머리보
  if (has(16709)) { const c = '#83847f', f = '#55595a', y = V(16711, -4.6, 0).y, bar = (x: number, h: number, z: number, w: number, d: number) => box(w, 0.05, d, f, T(x, h, z)); put(16711, -5.4, [box(1.9, 8.1, 1.9, c, T(0, 1.65, 0)), box(3.4, 1.1, 2.3, c, T(1.1, 5.7, 0)), cyl(0.09, 0.09, 6.4, 10, '#a5a7a4', T(1.03, 1.8, -0.5)), ...[4.8, 5.4, 6].flatMap((h) => [bar(2.2, h, -1.7, 2.6, 0.05), bar(3.5, h, 0, 0.05, 3.4)]), ...[0.95, 1.8, 2.65, 3.5].map((x) => box(0.05, 1.25, 0.05, f, T(x, 5.4, -1.7))), ...[-1.9, 0, 1.9].map((z) => box(0.05, 1.25, 0.05, f, T(3.5, 5.4, z))), box(0.75, 0.06, 3.8, f, T(3.15, 4.78, 0)), box(2.6, 0.06, 0.6, f, T(2.2, 4.78, -1.45))], 0, y); }
  // 84번 왼쪽: 청평교의 반대 차로와 그 바깥 난간, 가운데 초록 턱의 꽃 화분과 가로등, 파란 화살 표지
  if (has(24652)) {
    for (let s = 24592; s < 24714; s += 4) put(s, -5.6, [box(6, 0.9, 4.06, '#8f8d86', T(0, -0.5, 0)), box(5.2, 0.05, 4.06, '#666662', T(-0.1, -0.03, 0)), ...(s < 24709 ? [box(0.45, 0.2, 4.06, '#4a9a2c', T(2.75, 0.08, 0))] : []), box(0.1, 0.03, 4.06, '#d9d8d0', T(2.2, 0.01, 0))], 0, V(s, -5.6, 0).y);
    for (let s = 24592; s < 24709; s += 4) put(s, -2.35, [box(1.2, 0.42, 4.06, '#4a9a2c', T(0, -0.04, 0))], 0, V(s, -2.35, 0).y);
    const r = rng(84);
    for (let s = 24598; s < 24709; s += 5.6) put(s, -2.35, [cyl(0.42, 0.28, 0.5, 18, '#cdbf9f', T(0, 0.42, 0)), ...Array.from({ length: 26 }, () => { const a = r() * 6.3, q = r() * 0.4; return tint(new THREE.IcosahedronGeometry(0.07 + r() * 0.05, 0), r() < 0.45 ? '#d98a2a' : '#4f7a35', T(Math.cos(a) * q, 0.72 + r() * 0.16, Math.sin(a) * q)); })], 0, V(s, -2.35, 0).y);
    put(24596, -2.45, [cyl(0.07, 0.11, 9, 16, '#7f8486', T(0, 4.6, 0)), cyl(0.2, 0.2, 0.5, 16, '#7f8486', T(0, 0.4, 0))], 0, V(24596, -2.45, 0).y);
    put(24594, -2.5, [cyl(0.03, 0.03, 1.9, 10, '#b9bdbd', T(0, 1.1, 0)), tint(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 28), '#173f96', T(0, 1.35, -0.05, 0, Math.PI / 2, 0)), box(0.08, 0.4, 0.02, '#dfe4e6', T(0, 1.35, -0.08, 0, 0, -0.78))], 0, V(24594, -2.5, 0).y);
  }
  // 84번 앞 강 건너: 폭이 좁고 높은 새 아파트 한 동. 그 앞의 5층 건물은 참고 자료 자리대로 core/bukhangang-y20-at.ts 에 있다. 방향과 폭, 높이의 비는 참고 자료 화소에서 재고 거리는 어림(430m)
  if (has(24953)) {
    const H = 58, y = V(24972.8, -211.75, 0, true).y, face = (z: number, w: number, x: number) => Array.from({ length: 19 }, (_, i) => box(0.3, 1.5, w, '#5c6b78', T(x, 3.4 + i * 2.95, z)));
    put(24972.8, -211.75, [box(17, H, 12, '#d6d8d8', T(0, H / 2, -10)), box(18, H + 1.6, 12, '#7f8b95', T(0, H / 2, 0.6)), box(17, H, 12, '#dfe0de', T(0, H / 2, 11)), box(12, 3, 26, '#4d545c', T(0, H + 1.8, 0)), ...[-1, 1].flatMap((e) => [...face(-12.6, 3.4, e * 8.5), ...face(-7.4, 3.4, e * 8.5), ...face(0.6, 8, e * 9), ...face(8.6, 3.4, e * 8.5), ...face(13.6, 3.4, e * 8.5)])], 0.35, y - 1);
  }
  // 84번 바깥 난간에 건 꽃 상자
  if (has(24652)) { const r = rng(841); for (let s = 24597; s < 24711; s += 4) put(s, 3.78, [box(0.24, 0.2, 0.95, '#b9b6ab', T(0, 1.06, 0)), ...Array.from({ length: 16 }, () => tint(new THREE.IcosahedronGeometry(0.06 + r() * 0.04, 0), r() < 0.7 ? '#c22a5c' : '#4b7434', T((r() - 0.5) * 0.24, 1.2 + r() * 0.12, (r() - 0.5) * 0.95)))], 0, V(s, 3.78, 0).y); }
  // 86번 왼쪽: 돌담에 얹은 흰 울타리. 85~88번의 건물은 따로 만든 모형이다
  if (has(25178)) {
    put(25181.5, -14.6, [...Array.from({ length: 87 }, (_, i) => cyl(0.02, 0.02, 0.85, 6, '#dfe6ea', T(0, 1.2, -13 + i * 0.3))), box(0.05, 0.05, 26, '#dfe6ea', T(0, 0.9, 0)), box(0.05, 0.05, 26, '#dfe6ea', T(0, 1.55, 0))]);
  }
  // 59번: 길을 막는 노란 말뚝 셋과 검은 기둥
  if (has(17263)) { for (const l of [-1.65, 0, 1.65]) put(17263, l, [cyl(0.09, 0.09, 0.75, 14, '#c9a83c', T(0, 0.37, 0)), cyl(0.13, 0.13, 0.12, 14, '#e2c24a', T(0, 0.72, 0))]); put(17265, 5.2, [cyl(0.09, 0.09, 1.5, 12, '#232526', T(0, 0.75, 0))]); }
  // 79번 왼쪽 멀리, 80번 바로 앞: 조종천을 건너는 경춘선 철교의 연두 아치. 상판을 뚫고 오른 아치가 물가 양쪽 발에서 만난다. 각도는 79번 자료 화소에서, 거리는 선로 자리에서 구했다(발 사이 약 100m, 상판 위 13.6m)
  if (has(23399.5)) {
    const S = 23399.5, Y = 21, C = -54, list: THREE.BufferGeometry[] = [], at = (o: number, l: number, h: number) => V(S + o, C + l, Y + h), seg = (o: number, l0: number, h0: number, l1: number, h1: number, w: number, d: number) => list.push(new THREE.BoxGeometry(1, 1, 1).applyMatrix4(beamMatrix(at(o, l0, h0), at(o, l1, h1), w, d)));
    const arch = (l: number) => (Math.abs(l) > 36 ? -0.75 * (Math.abs(l) - 36) * 1.17 : 13.6 * (1 - (l / 36) ** 2)), leg = (d: number) => -13 + 11.2 * (1 - (1 - Math.min(1, d / 42)) ** 2); // 가운데 아치, 바깥으로 올라가는 다리
    for (const o of [-5.2, 5.2]) {
      for (let l = -50; l < 50; l += 4) seg(o, l, arch(l), l + 4.05, arch(l + 4.05), 1, 1.5);
      for (const e of [-1, 1]) { for (let d = 0; d < 42; d += 3) seg(o, e * (50 + d), leg(d), e * (50 + d + 3.05), leg(d + 3.05), 1, 1.5 - d * 0.01); for (const d of [0, 11, 22]) seg(o, e * (50 + d), leg(d), e * (50 + d) + 0.01, -1, 0.6, 0.6); seg(o, e * 50, -13, e * 50 + 0.01, -1, 0.9, 1.1); }
      seg(o, -98, -1.4, 98, -1.4, 0.5, 2.2); for (let l = -30; l <= 30; l += 10) seg(o, l, 0, l + 0.01, arch(l), 0.35, 0.35);
    }
    for (let l = -22; l <= 22; l += 11) list.push(new THREE.BoxGeometry(1, 1, 1).applyMatrix4(beamMatrix(at(-5.2, l, arch(l)), at(5.2, l, arch(l)), 0.6, 0.8))); // 두 아치를 잇는 가로보
    mesh(merge(list), weathered(new THREE.MeshStandardMaterial({ color: '#79c9ab', roughness: 0.65, metalness: 0, emissive: '#79c9ab', emissiveIntensity: 0.12 }), 0.5), true);
    const foot: THREE.BufferGeometry[] = []; for (const l of [-50, 50]) for (const o of [-5.2, 5.2]) { const a = at(o, l, -13.4), g = V(S + o, C + l, 0, true).y - 2; foot.push(tint(new THREE.CylinderGeometry(1.5, 1.5, a.y - g, 24), '#9a978c', T(a.x, (a.y + g) / 2, a.z))); }
    group.add(Object.assign(new THREE.Mesh(merge(foot), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), 1)), { receiveShadow: true }));
  }
  // 80번 왼쪽 앞: 찻길 다리를 받치는 굵은 둥근 교각(빛바랜 회색 콘크리트)
  // 참고 자료는 다리 그늘 속이라 기둥 그림자가 없다. 그림자를 드리우면 오른쪽 옹벽에 검은 둥근 얼룩으로 보인다
  if (has(23415)) { const p = V(23415.6, -4.6, 0, true); mesh(cyl(1.15, 1.15, 11, 32, '#77736a', T(p.x, p.y + 5, p.z)), weathered(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true }), 1.6, 0, true)); }
  // 82번 오른쪽 비탈 밑에 반쯤 묻힌 회색 돌, 89번 왼쪽 흙마당의 큰 돌 셋
  const stones = (list: [number, number, number, number, number][], c: [number, number, number]) => { const kit = boulders(); mesh(merge(list.map(([s, l, k, flat, a], i) => { const g = kit[i % 3].clone(), q = g.attributes.color, p = V(s, l, 0, true), n = V(s + 0.5, l, 0, true); for (let j = 0; j < q.count; j++) q.setXYZ(j, q.getX(j) * c[0], q.getY(j) * c[1], q.getZ(j) * c[2]); return (g.index ? g.toNonIndexed() : g).applyMatrix4(T(p.x, p.y + k * flat * 0.25, p.z, Math.atan2(n.x - p.x, n.z - p.z) + a, 0, 0, k * 0.75, k * flat, k * 1.25)); })), rockMaterial(), true); };
  if (has(24002)) { const r = rng(82), list: [number, number, number, number, number][] = []; for (let s = 23994; s < 24022;) { const k = 0.34 + r() * 0.42; list.push([s, 2.1 + r() * 0.5, k, 0.7 + r() * 0.3, (r() - 0.5) * 0.7]); s += k * 1.9 + r() * 0.5; } stones(list, [0.4, 0.46, 0.62]); }
  // 189번 왼쪽: 깬 돌이 흘러내린 급한 비탈. 크기와 자리는 2015년 8월 참고 자료에서 어림
  if (has(55210)) { const r = rng(189), list: [number, number, number, number, number][] = []; for (let i = 0; i < 120; i++) { const e = Math.pow(r(), 0.8), k = 0.36 + r() * r() * 0.85; list.push([55181 + r() * 58, -3.7 - e * 6.2, k, 0.55 + r() * 0.35, r() * 6.28]); } stones(list, [0.78, 0.82, 0.9]); }
  if (has(26039)) stones([[26039.7, -11.2, 0.95, 0.72, 0.4], [26040.3, -9.6, 0.72, 0.6, -0.5], [26042, -9.3, 0.36, 0.7, 0.2]], [0.95, 1, 1.15]);
  // 97번 왼쪽: 확성기를 단 쇠기둥. 오른쪽: 검노랑 띠를 두른 봉
  if (has(28316)) {
    put(28320.6, -3.6, [...[-0.35, 0.35].flatMap((x) => [cyl(0.04, 0.05, 6.2, 8, '#8d9291', T(x, 3.1, 0)), ...[1.4, 2.8, 4.2, 5.4].map((y) => box(0.72, 0.05, 0.05, '#8d9291', T(0, y, 0)))]), ...[[-0.45, 6.1, 0.4], [0.4, 6.3, -0.5], [0.5, 5.5, -0.3]].map(([x, y, a]) => tint(new THREE.CylinderGeometry(0.08, 0.3, 0.5, 14), '#4a4d50', T(x, y, -0.25, a, 1.35, 0)))]);
    for (const s of [28319, 28344]) put(s, 3.05, [0, 1, 2, 3, 4].map((i) => cyl(0.06, 0.06, 0.2, 12, i % 2 ? '#1f2020' : '#d0a526', T(0, 0.1 + i * 0.2, 0))));
  }
  // 101번 오른쪽: 쌓아 둔 네모 콘크리트 관
  if (has(29461)) { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = -0.45 + i * 0.62, y = 0.3 + j * 0.58; g.push(...[-0.24, 0.24].flatMap((d) => [box(0.58, 0.09, 2.6, '#85837b', T(x, y + d, 0)), box(0.09, 0.44, 2.6, '#7b7971', T(x + d, y, 0))]), box(0.38, 0.38, 0.05, '#2c2b28', T(x, y, -0.9))); } put(29458, 4.1, g, 0.12); }
}

/** 얕은 개울: 바닥이 비치는 짙은 회녹색에 하늘빛이 도는 잔물결. 세상 좌표로 무늬를 깐다 */
/** deep: 넓고 깊은 내(조종천, 강촌 다리 밑). 둘레 강처럼 짙고 잔물결에 하늘이 비친다 */
export function brookSkin(color: string, dark = false, deep = false, /** 비스듬히 볼 때 비치는 하늘빛 */ sky = '0.34, 0.37, 0.33') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: deep ? 0.34 : dark ? 0.6 : 0.5, envMapIntensity: deep ? 0.22 : dark ? 0.12 : 0.55, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBk; float bkH(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43748.5); } float bkN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bkH(i), bkH(i + vec2(1.0, 0.0)), f.x), mix(bkH(i + vec2(0.0, 1.0)), bkH(i + 1.0), f.x), f.y); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bk = bkN(vBk.xz * 0.05) * 0.6 + bkN(vBk.xz * 0.22) * 0.4; diffuseColor.rgb *= 0.62 + 0.72 * bk;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nvec2 bq = vBk.xz * 1.3; float far_ = clamp(1.0 - length(cameraPosition - vBk) / 160.0, 0.0, 1.0); normal = normalize(normal + (viewMatrix * vec4(bkN(bq) - 0.5, 0.0, bkN(bq + 17.3) - 0.5, 0.0)).xyz * ${deep ? '0.42' : dark ? '0.34' : '0.16'} * far_);`);
    // 고인 물: 가까이는 어두운 바닥빛, 멀리 비스듬히 보면 하늘빛. 잔물결이 그 경계를 흔든다
    if (dark) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `vec3 bv = normalize(cameraPosition - vBk); vec2 br = vBk.xz * vec2(1.7, 0.9); float rip = bkN(br) * 0.55 + bkN(br * 2.7 + 5.0) * 0.45, sky = pow(1.0 - clamp(bv.y, 0.0, 1.0), 5.0); outgoingLight = mix(outgoingLight * 0.9, vec3(${sky}), clamp(sky * (0.05 + 0.95 * rip) + smoothstep(0.66, 0.86, rip) * 0.14, 0.0, 0.8));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `brook${dark}${sky}`;
  return m;
}
