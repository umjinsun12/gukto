import * as THREE from 'three';
import { buildLeanWalls } from './lean-wall';
import { rng } from '../core/math';
import type { Pace } from '../core/pace';
import type { GroundTextures } from './terrain';
import type { TerrainField } from '../core/terrain-field';
import { hanLook } from '../sections/hangang-parts';
import type { SectionDef } from '../sections/types';
import { everyMetre, fineSlope, roundAt, BeamBatch, deckSection, merge, resample, sweep, sweepBy, T, tint, type Station } from './geo';
import { canvasTexture } from './textures';
import { HALF, WALK, type Section } from '../core/route';
import { westPaving } from './canal-west';
import { EAST_LOOK, EAST_ROAD, EAST_WALK, eastPaving } from './canal-east';
import { NAM_LOOK, NAM_ROAD } from './namhangang-tunnel';
import { SAE_LOOK, SAE_MELT, SAE_ROAD, saeMelt } from './saejae-road';
import { AGES, aged, asphaltGlsl, cementGlsl, sideLook, wearAt } from './asphalt';
import { weathered } from './weather';

/** 자전거 3.0m(차로 1.5m 둘) + 오른쪽 보행로 1.5m + 바깥 여유. 근거: 행정안전부 2011-02-24 보도자료 5쪽(2011년 설계 기준), OSM width=3·segregated=yes */
const L0 = -HALF, R0 = HALF + WALK, WIDE = R0 - L0, MID = (L0 + R0) / 2;
/** 붉은 포장을 뜻하는 반폭 값 */
const RED = 1.7;
/** 길 단면(PathDef) 노면 그림의 번호. 0 은 남한강의 아스팔트 */
const LOOK = { joint: 1, solid: 2, faded: 3, pale: 4, split: 5, lone: 6, road: 7, old: 8, tile: 9, wave: 10, ...EAST_LOOK, rose: 0, long: 0, sand: 0, ash: 0, cream: 0, tawny: 0, slate: 0, rail: 0, ...NAM_LOOK, ...SAE_LOOK } as const;

/** 아스팔트 사진 재질 위에 차선을 칠한다. uv = (가운데에서 옆으로 m, 길이 m), hw = 반폭 */
export function pavingMaterial(ground: GroundTextures, noise: THREE.Texture, cool = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  /* 푸른 기가 도는 회색(SectionDef.air) */ if (cool) m.defines = { ...m.defines, COOL: 1 };
  if (ground.asphalt) m.defines = { ...m.defines, ASPHALT: AGES[ground.asphalt.age], ...(ground.asphalt.noPatch && { NOPATCH: 1 }) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGa: { value: ground.albedo }, uGn: { value: ground.normal }, uNoise: { value: noise }, ...(ground.asphalt && { uGrain: { value: ground.asphalt.map } }) });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float hw, lk; attribute vec3 wr; attribute vec4 tn; varying vec3 vP; varying float vL; varying vec3 vWr; varying vec4 vTn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = vec3(uv, hw); vL = lk; vWr = wr; vTn = tn;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying float vL; varying vec3 vWr; varying vec4 vTn; uniform mediump sampler2DArray uGa, uGn; uniform sampler2D uNoise${ground.asphalt ? ', uGrain' : ''}; float paint = 0.0; vec2 pb = vec2(0.0);
      float band(float x, float w){ float f = max(fwidth(x), 0.0001); return clamp((w - abs(x)) / f + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / f + 0.15); }`)
      .replace('#include <map_fragment>', `
      vec2 p = vP.xy; float plain = step(50.0, vP.z), hwid = vP.z - plain * 100.0, bike = step(hwid, 1.8), red = step(hwid, 1.71) * step(abs(p.x), 1.5), away = length(vViewPosition);
      vec3 a = texture(uGa, vec3(p * 0.62, 0.0)).rgb, a2 = ${ground.asphalt ? 'a' : 'texture(uGa, vec3(p.yx * 0.17 + 0.3, 0.0)).rgb'}; ${ground.asphalt?.lite ? '' : 'pb = (texture(uGn, vec3(p * 0.62, 0.0)).xy * 2.0 - 1.0) * (1.0 - smoothstep(12.0, 60.0, away));'}
      vec3 nz = texture2D(uNoise, p * vec2(0.11, 0.031)).rgb, nf = texture2D(uNoise, p * 0.55).rgb, seam = texture2D(uNoise, vec2(0.13, floor(p.y / 37.0) * 0.173)).rgb;
${ground.asphalt ? asphaltGlsl(ground.asphalt.han ? [] : [LOOK.beton, LOOK.cement, LOOK.clay, LOOK.ochre, LOOK.namCement, LOOK.sky, LOOK.umber, LOOK.peach], ground.asphalt.han ? [] : [{ from: 1200, tint: 'vec3(0.73, 0.783, 0.862)' }], ground.asphalt.lite, ground.asphalt.han) : ''}
      vec3 col = mix(a, a2, 0.35) * vec3(0.99, 0.965, 0.93) * mix(0.72, 0.92, bike) * (0.8 + 0.34 * nz.r + 0.14 * (seam.r - 0.5));
      #ifdef COOL
      col *= vec3(0.86, 0.94, 1.06);
      #endif
      col *= 1.0 - 0.1 * bike * smoothstep(0.5, 0.0, abs(abs(p.x) - 0.75)); // 바퀴가 지나는 자리
      col = mix(col, vec3(0.34, 0.085, 0.06) * (0.62 + 1.1 * a.g + 0.22 * nz.r), red * (0.8 + 0.2 * smoothstep(0.15, 0.4, nf.g)));
      float joint = band(mod(p.y, 37.0) - 18.5 + (nf.r - 0.5) * 0.05, 0.012); col *= 1.0 - 0.45 * joint;
      // 가늘고 구불구불한 금
      float cr = abs(texture2D(uNoise, p * vec2(0.07, 0.043) + 0.21).g - 0.5 + (nf.g - 0.5) * 0.16); col *= 1.0 - 0.38 * smoothstep(0.012, 0.0, cr) * smoothstep(0.5, 0.62, nz.r) * (1.0 - smoothstep(14.0, 40.0, away));
      float worn = smoothstep(0.2, 0.46, nf.g * 0.65 + nz.g * 0.35 + 0.07);
      float ye = band(p.x, 0.05), wh = band(abs(p.x) - (bike > 0.5 ? 1.5 + (p.x < 0.0 ? vWr.x : vWr.z) : hwid - 0.35), 0.05) * step(2.6 - bike * 1.2, hwid) * (1.0 - plain); ye *= step(2.6 - bike * 1.2, hwid) * (1.0 - plain);
      if (hwid > 7.5 && hwid < 9.5) { ye = max(band(p.x - 0.14, 0.05), band(p.x + 0.14, 0.05)) * (1.0 - plain); wh = max(wh, band(abs(p.x) - hwid * 0.49, 0.05) * step(mod(p.y, 8.0), 3.0) * (1.0 - plain)); } // 한 면으로 이은 4차로: 노란 두 줄과 흰 점선
      float trim_ = step(vWr.y, -0.5); if (trim_ > 0.5) { ye = max(max(band(p.x - 0.15, 0.06), band(p.x + 0.15, 0.06)), band(abs(p.x) - hwid + 0.62, 0.06)) * (1.0 - plain); wh = 0.0; } // 옆 찻길(SectionDef.roadTrim): 노란 두 줄과 노란 끝줄
      col = mix(col, vec3(0.62, 0.40, 0.055) * (0.75 + 0.4 * a.r * 2.0), ye * worn * 0.9); col = mix(col, vec3(0.6, 0.59, 0.55) * (0.7 + 0.5 * a.g * 2.0), wh * worn * 0.88);
      float rim = smoothstep(hwid - 0.34, hwid, abs(p.x - bike * 0.75) - bike * 0.75 + (nf.r - 0.5) * 0.3); col = mix(col, vec3(0.115, 0.09, 0.06) * (0.6 + nf.g), rim * 0.75);
      col = mix(col, vec3(0.47, 0.40, 0.30) * (0.62 + 0.7 * a.g + 0.2 * nf.r), trim_ * smoothstep(hwid - 0.47, hwid - 0.43, abs(p.x)) * (1.0 - 0.5 * rim)); // 줄 바깥의 베이지 콘크리트 길섶
      int look = int(vL + 0.5);
      ${ground.asphalt?.han ? `if (look >= 2000) {
        // 한강의 한 방향 찻길: 2000 + 차로 수 + 100×(왼쪽 끝줄 없음) + 200×(오른쪽 끝줄 없음). 양 끝은 흰 줄, 사이는 10m 긋고 10m 띄운 흰 점선
        int o_ = (look - 2000) / 100; float n_ = float((look - 2000) % 100), w_ = 2.0 * hwid - 1.0, k_ = floor((p.x + hwid - 0.5) / w_ * n_ + 0.5), on_ = k_ < 0.5 ? (o_ % 2 == 0 ? 1.0 : 0.0) : k_ > n_ - 0.5 ? (o_ < 2 ? 1.0 : 0.0) : step(mod(p.y, 20.0), 10.0);
        k_ = clamp(k_, 0.0, n_); col = mix(col, vec3(0.6, 0.59, 0.55) * (0.7 + a.g), band(p.x - (k_ / n_ * w_ - hwid + 0.5), 0.075) * on_ * worn * 0.9); look = 0;
      } else ` : ''}if (look >= 1100) { // 남한강과 북한강의 회색·콘크리트 길은 아래 NAM_ROAD 가 칠한다. 한강 번호(20~1043)와 겹치지 않게 1100 부터 쓴다
      } else if (look >= 20) {
        // 한강 자전거길: 20 + 차로 색 + 8×가장자리 줄 + 32×보행로 색 + 256×(가운데 줄 없음) + 512×(어두운 아스팔트). 색은 참고 자료를 보고 맞췄다
        int k_ = look - 20, hue_ = p.x < -hwid ? (k_ / 32) % 8 : k_ % 8, edge_ = (k_ / 8) % 4;
        vec3 sp_ = texture2D(uNoise, p * 2.7).rgb; float fine_ = texture2D(uNoise, p * 9.3).g; vec3 md_ = texture2D(uNoise, p * vec2(0.31, 0.19) + 0.37).rgb; float near_ = 1.0 - smoothstep(10.0, 45.0, away), grit = (0.60 + 1.0 * a.g + 0.2 * nz.r) * (1.0 + 0.7 * (fine_ - 0.5) * (1.0 - smoothstep(4.0, 16.0, away))) * (1.0 + near_ * (0.34 * (sp_.g - 0.5) + 0.2 * (nf.r - 0.5))) * (1.0 + 0.32 * (md_.r - 0.5)), keep = worn * 0.94;
        vec3 c_ = hue_ == 0 ? vec3(0.270, 0.240, 0.200) : hue_ == 1 ? vec3(0.40, 0.385, 0.35) : hue_ == 2 ? vec3(0.225, 0.190, 0.175) : hue_ == 3 ? vec3(0.225, 0.088, 0.070) : hue_ == 4 ? vec3(0.47, 0.252, 0.142) : hue_ == 5 ? vec3(0.225, 0.315, 0.345) : hue_ == 6 ? vec3(0.50, 0.42, 0.325) : vec3(0.27, 0.055, 0.075); if (k_ >= 512) c_ = hue_ == 0 ? vec3(0.150, 0.147, 0.142) : hue_ == 1 ? vec3(0.350, 0.238, 0.157) : hue_ == 7 ? vec3(0.150, 0.066, 0.058) : hue_ == 6 ? vec3(0.62, 0.425, 0.25) : c_;
        col = c_ * grit * (0.94 + 0.16 * (seam.g - 0.5)); col *= 1.0 - 0.09 * step(-hwid, p.x) * smoothstep(0.5, 0.0, abs(abs(p.x) - 0.75));
        col = mix(col, vec3(0.20, 0.185, 0.165) * (0.7 + 0.6 * a.g), 0.16 * smoothstep(0.42, 0.75, nz.g)); col *= 1.0 - 0.3 * joint;
        // 때 탄 자리와 구불구불한 금
        col *= 1.0 - 0.10 * smoothstep(0.5, 0.8, md_.g);
        { float c1 = abs(texture2D(uNoise, p * vec2(0.083, 0.061) + 0.4).r - 0.5 + (nf.r - 0.5) * 0.06), c2 = abs(texture2D(uNoise, p * vec2(0.047, 0.137) + 0.13).r - 0.46 + (nf.g - 0.5) * 0.06); col *= 1.0 - (p.x < -hwid ? 0.08 : 0.34) * max(smoothstep(0.0026, 0.0, c1) * smoothstep(0.42, 0.56, md_.g), smoothstep(0.0028, 0.0, c2) * smoothstep(0.46, 0.60, md_.b)) * (0.4 + 1.1 * sp_.r) * (1.0 - smoothstep(12.0, 36.0, away)); }
${ground.asphalt ? '        if (hue_ == 0) col = tar_;\n' : ''}        col = mix(col, vec3(0.17, 0.135, 0.085) * (0.6 + a.g), 0.7 * smoothstep(hwid - 0.10, hwid + 0.02, p.x + (nf.r - 0.5) * 0.12) * step(p.x, hwid + 0.2));
        vec3 y_ = vec3(0.60, 0.44, 0.12) * (0.75 + 0.8 * a.r), e_ = edge_ == 1 ? vec3(0.215, 0.42, 0.60) * (0.75 + 0.8 * a.g) : edge_ == 2 ? vec3(0.6, 0.59, 0.55) * (0.7 + a.g) : y_;
        if ((k_ / 256) % 2 == 0) col = mix(col, y_, band(p.x, 0.055) * keep);
        if (edge_ > 0) col = mix(col, e_, band(abs(p.x) - hwid + 0.16, edge_ == 1 ? 0.075 : 0.055) * keep);
      } else if (look > 0) {
        // 아라 자전거길: 붉은 자전거 차로, 왼쪽의 초록 보행로. 색과 줄은 참고 자료를 보고 맞췄다
        float shared_ = float(look <= 4 || look >= 8), fade = look == 3 || look == 8 || look == 9 || look == 16 ? 1.0 : 0.0, grit = 0.62 + 1.1 * a.g + 0.22 * nz.r, solid = float(look == 2 || look == 8);
        vec3 lane = look == 7 ? col * 1.05 : look == 6 ? vec3(0.150, 0.066, 0.052) * grit : mix(vec3(0.335, 0.082, 0.058), vec3(0.255, 0.115, 0.088), fade) * grit;
        vec3 walk = (look == 4 ? vec3(0.27, 0.36, 0.25) : mix(vec3(0.052, 0.215, 0.165), vec3(0.150, 0.215, 0.180), fade)) * grit;
        // 바랜 길(PathDef.aged): 색은 참고 자료의 화소를 재서 맞췄다
        float aged = step(0.5, vWr.y), lineL = 1.5 + vWr.x; if (aged > 0.5 && look != 6 && look != 7) { if (fade < 0.5) { lane = vec3(0.318, 0.116, 0.092) * grit; walk = (look == 4 ? vec3(0.36, 0.37, 0.20) : vec3(0.091, 0.243, 0.190)) * grit; } else lane = vec3(0.195, 0.112, 0.093) * grit; }
        if (aged > 0.5 && vWr.y < 1.5 && look == 6) lane = vec3(0.122, 0.078, 0.066) * grit; // 때 탄 갈색(아라 9번)
        if (look == 16) { lane = vec3(0.180, 0.134, 0.124) * grit; walk = vec3(0.138, 0.154, 0.148) * grit; }
        // 회록색 블록을 붙인 보행로(look 9), 흰 줄 물결무늬 보행로(look 10)
        if (look == 9) { vec2 b_ = p / vec2(0.42, 0.21); b_.x += 0.5 * mod(floor(b_.y), 2.0); vec2 e_ = fract(b_); float gap = max(step(0.92, e_.x), step(0.86, e_.y)); walk = mix(vec3(0.27, 0.32, 0.235), vec3(0.47, 0.46, 0.41), step(0.72, fract(sin(dot(floor(b_), vec2(12.9, 78.2))) * 437.5))) * (0.75 + 0.55 * a.g); walk *= 1.0 - 0.4 * gap * (1.0 - smoothstep(12.0, 36.0, away)); }
        if (look == 10) { vec2 c_ = vec2(mod(p.x + 0.35 * floor(mod(p.y, 1.4) / 0.7), 0.7) - 0.35, mod(p.y, 0.7)); float arc_ = min(abs(length(c_) - 0.36), abs(length(c_) - 0.18)); walk = mix(walk, vec3(0.42, 0.50, 0.45), smoothstep(0.045, 0.02, arc_) * 0.6 * (1.0 - smoothstep(14.0, 40.0, away))); }
${EAST_WALK}
        if (vWr.y > 2.5) { lane = mix(a, a2, 0.35) * vec3(0.98, 0.98, 0.95) * 0.76 * (0.8 + 0.34 * nz.r); walk = lane * 1.06; } // 회색으로 다시 깐 길
        lane *= 1.0 - 0.09 * smoothstep(0.5, 0.0, abs(abs(p.x) - 0.75)); col = mix(lane, walk, shared_ * step(p.x, -lineL));
        if (aged > 0.5) { float c1 = abs(texture2D(uNoise, p * vec2(0.23, 0.17) + 0.4).g - 0.5 + (nf.r - 0.5) * 0.1), c2 = abs(texture2D(uNoise, p.yx * vec2(0.05, 0.31)).r - 0.5 + (nf.g - 0.5) * 0.12); col *= 1.0 - 0.34 * max(smoothstep(0.012, 0.0, c1), smoothstep(0.010, 0.0, c2)) * smoothstep(0.44, 0.6, nz.g) * (1.0 - smoothstep(12.0, 34.0, away)); }
        // 바래고 때 탄 자리, 줄눈
        col = mix(col, vec3(0.20, 0.185, 0.165) * (0.7 + 0.6 * a.g), (0.10 + 0.22 * fade) * smoothstep(0.42, 0.75, nz.g)); col *= 1.0 - 0.3 * joint;
        float dash = step(mod(p.y, 5.0), 2.6), mid = band(p.x, 0.05) * mix(dash, 1.0, solid), side = p.x < 0.0 ? band(p.x + lineL, 0.05) : band(p.x - 1.5 - vWr.z, 0.05), keep = worn * (0.92 - 0.35 * fade);
        vec3 y_ = vec3(0.66, 0.42, 0.055) * (0.75 + 0.8 * a.r), w_ = vec3(0.6, 0.59, 0.55) * (0.7 + a.g);
        col = mix(col, look == 6 && vWr.y < 2.5 ? w_ : y_, mid * keep); col = mix(col, (shared_ > 0.5 || (vWr.y > 1.5 && vWr.y < 2.5)) && p.x < 0.0 && look != 9 ? y_ : w_, side * keep);
${EAST_ROAD}
      }${NAM_ROAD}${SAE_ROAD}
${ground.asphalt ? cementGlsl([LOOK.beton, LOOK.cement, LOOK.namCement, LOOK.sky]) : ''}${SAE_MELT}
      diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(pb.x * 0.55, 0.0, -pb.y * 0.55, 0.0)).xyz);');
  };
  return m;
}
/** 길 단면 하나의 꼴: 포장 끝, 왼쪽 줄 자리의 얕은 솟음, 가운데, 바깥 치마 */
export const paveSection = (c: Section, dy = 0): [number, number][] => { const L = Math.max(c.l, Math.min(-0.8, c.L)); return [[c.l - 0.16, dy - 0.24], [c.l, dy], [L, dy + laneRise(c.l, L)], [-0.8, dy + 0.018], [0.8, dy + 0.018], [c.r, dy], [c.r + 0.16, dy - 0.24]]; };
/** 왼쪽 차선 자리의 높이. 왼쪽이 2m 보다 넓은 길은 차선부터 1.4cm 도톰하고, 좁은 길은 끝에서 가운데로 곧게 오른다. 길가의 칠과 마당이 이 높이에 맞춰 얹혀 있다. 폭이 이어지며 바뀌는 자리에서 뛰지 않게 그 사이를 잇는다 */
function laneRise(l: number, L: number) { const line = l < -0.8 ? (0.018 * (L - l)) / (-0.8 - l) : 0, wide = Math.max(0, Math.min(1, (-2 - l) / 0.1)); return line + (0.014 * Math.min(1, (L - l) / 0.15) - line) * wide; }
/** 띠의 uv 를 미터 단위로 고치고 반폭을 붙인다 */
export function metric(g: THREE.BufferGeometry, lat: number[], hw: number, look = 0) {
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, lat[i % lat.length]);
  g.setAttribute('hw', new THREE.BufferAttribute(new Float32Array(uv.count).fill(hw), 1)); if (look) g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(uv.count).fill(look), 1)); return g;
}
/** 길 가까이의 일반 도로를 지형 위에 띠로 얹는다. 폭은 도로 등급에 따른 어림값 */
async function roads(pace: Pace, field: TerrainField, def: SectionDef, mat: THREE.Material, group: THREE.Group) {
  const cells = new Map<string, THREE.BufferGeometry[]>(), trim = def.roadTrim;
  for (const [id, r] of field.roads.ways.entries()) {
    if (r.own) continue; if (pace.due) await pace.rest();
    const h = r.half, u = [-h - 0.5, -h, -h / 2, 0, h / 2, h, h + 0.5]; let run: Station[] = [], side: number[] = [], bare = false, under = false, neat = false, open = 0, start = 0, pen = 0;
    const flush = () => { if (run.length > 1) { const m = run[run.length >> 1], k = `${Math.floor(m.x / 500)}|${Math.floor(m.z / 500)}`, v = r.lanes ? u.map((q, j) => (j === 0 && open & 1 ? 0.3 - h : j === 6 && open & 2 ? h - 0.3 : j === 1 && open & 1 ? 0.35 - h : j === 5 && open & 2 ? h - 0.35 : q)) : u, g = sideLook(metric(drape(run, v, field, under ? 0.055 : r.lanes ? 0.17 + Math.min(r.lanes, 5) * 0.006 : 0.1), v, bare || r.lanes ? h + 100 : h), def, (i) => side[Math.min(side.length - 1, Math.floor(i / u.length))]); if (r.lanes) oneWay(g, r.lanes, open, start); if (trim) g.setAttribute('wr', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => (i % 3 === 1 && neat ? -1 : 0)), 3)); cells.set(k, [...(cells.get(k) ?? []), g]); } run = []; side = []; };
    const pts: [number, number][] = r.x.map((x, i) => [x, r.z[i]]);
    for (const q of resample(pts, 3)) {
      pen += 3; if (pace.due) await pace.rest(); const n = field.route.nearest(q.x, q.z, 320); if (!n || n.d > 300 || (r.k === 'cycleway' && n.d < 3.6) || (def.paths && r.half < 2.5 && n.d < 9 && field.route.beside(n) < 7)) { flush(); continue; }
      // 자전거길과 나란히 겹치면 비우고, 가로지르면 이어서 깐다
      const t = field.route.at(n.s), across = Math.abs(t.tx * q.tz - t.tz * q.tx); if (field.route.beside(n) < 2.2 + r.bed && !n.bridge && across < 0.5) { flush(); continue; }
      const w = field.roads.nearestWay(q.x, q.z, 14, id), junction = (!!w && w.d < field.roads.ways[w.id].half + 1.5) || (n.d < 6 && !n.bridge);
      const low = junction && !!w && !r.k.startsWith('dual') && field.roads.ways[w.id].k.startsWith('dual'); // 4차로 밑에 살짝 깔아 겹친 면이 비치지 않게 한다
      if (r.lanes) { // 옆 찻길이 붙는 쪽의 끝줄은 비운다. 이어지는 앞뒤 찻길은 가운데가 같아 걸리지 않는다
        const cut = (e: number) => { const v = field.roads.nearestWay(q.x - q.tz * e, q.z + q.tx * e, 14, id); return !!v && v.d < field.roads.ways[v.id].half - 0.8; }, o = (cut(0.5 - h) ? 1 : 0) + (cut(h - 0.5) ? 2 : 0);
        if (o !== open) { const last = run[run.length - 1]; flush(); if (last) { run.push(last); side.push(n.s); start = pen - 3; } open = o; }
      } else if (junction !== bare || low !== under) { const last = run[run.length - 1]; flush(); if (last) { run.push(last); side.push(n.s); } bare = junction; under = low; }
      const own = !!trim && r.name === trim.name && trim.spans.some(([a, b]) => n.s >= a && n.s < b); if (own !== neat) { const last = run[run.length - 1]; flush(); if (last) { run.push(last); side.push(n.s); } neat = own; }
      if (!run.length) start = pen; run.push(q); side.push(n.s);
    }
    flush();
  }
  for (const list of cells.values()) { const m = new THREE.Mesh(merge(list), mat); m.receiveShadow = true; m.userData.floor = true; group.add(m); }
}
/** 한 방향 찻길의 노면 번호(pavingMaterial 의 2000)를 얹고, 밝기는 옆 자전거길을 따르지 않고 하나로 둔다(상판과 땅 위 찻길의 색이 이어진다). 점선이 토막마다 다시 시작하지 않게 길이를 잇는다 */
export function oneWay(g: THREE.BufferGeometry, lanes: number, open = 0, start = 0) {
  const lk = g.attributes.lk, uv = g.attributes.uv; if (!lk) return g; for (let i = 0; i < lk.count; i++) { lk.setX(i, aged(2000 + lanes + 100 * open, 'used')); uv.setY(i, uv.getY(i) + start); } const tn = g.attributes.tn; if (tn) for (let i = 0; i < tn.count; i++) tn.setX(i, 1); return g;
}
export function drape(path: Station[], u: number[], field: TerrainField, lift = 0.1, /** 그려진 땅의 높이. 성긴 땅 그물이 밭을 뚫고 나오지 않게 높은 쪽에 맞춘다 */ land?: (x: number, z: number) => number | undefined) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = u.length; let s = 0;
  path.forEach((p, i) => { if (i) s += Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z); u.forEach((q, j) => { const x = p.x - p.tz * q, z = p.z + p.tx * q, rim = j === 0 || j === n - 1; const h = field.height(x, z); pos.push(x, Math.max(h, land?.(x, z) ?? h) + (rim ? -0.25 : lift), z); uv.push(0, s); }); });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 길가 안전 난간. 모양과 색은 참고 자료를 따랐다: 능내에서 진중까지는 짙은 회색 네모 기둥과 둥근 가로대 6줄,
 *  밝은광장부터 양수리까지는 기둥이 둘씩 붙은 판 난간. 참고 자료로 확인한 범위(known) 밖은 물가와 비탈에만 두었다(추정). */
function buildFences(field: TerrainField, def: SectionDef, group: THREE.Group) {
  const route = field.route, border = def.fences?.border ?? 0, known = def.fences?.known ?? [];
  const mats: Record<string, THREE.Material> = {}, std = (color: string) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, color }), 0.6);
  for (const [k, c] of [['rail', '#3f4245'], ['panel', '#46484b'], ['yellow', '#e0a81a'], ['dark', '#4a4d50'], ['wood', '#8a5a3c']]) mats[k] = std(c);
  const cells = new Map<string, BeamBatch>(), put = (s: number, m: string) => { const k = `${Math.floor(s / 400)}|${m}`; let b = cells.get(k); if (!b) cells.set(k, (b = new BeamBatch())); return b; };
  const V = (s: number, lat: number, dy: number) => { const p = route.offset(s, lat); return new THREE.Vector3(p.x, p.y + dy, p.z); };
  const steep = (s: number, side: number) => {
    if (route.isBridge(s) || route.isBridge(s + 2) || s < 4 || s > route.length - 6) return false;
    const edge = side < 0 ? 0 : WALK, a = route.offset(s + 1, side * (12 + edge)), e = route.offset(s + 1, side * (2.6 + edge)), w = field.roads.nearestWay(e.x, e.z, 8);
    if (w && w.d < field.roads.ways[w.id].half + 0.8) return false;
    return route.at(s).y - field.height(a.x, a.z) > 1.5 || field.shore(a.x, a.z) < 3;
  };
  for (const side of [-1, 1]) {
    const lat = side < 0 ? L0 - 0.42 : R0 + 0.42, on: boolean[] = [], N = Math.floor(route.length / 2);
    for (let i = 0; i < N; i++) on.push(steep(i * 2, side));
    // 짧게 끊긴 곳은 잇고, 외톨이 칸은 뺀다
    const run = (v: boolean, min: number) => { for (let i = 0; i < N;) { let j = i; while (j < N && on[j] === on[i]) j++; if (on[i] === v && j - i < min && i && j < N && !(v === false && [...Array(j - i)].some((_, q) => route.isBridge((i + q) * 2)))) on.fill(!v, i, j); i = j; } };
    run(false, 4); run(true, 8);
    for (let i = 0; i < N; i++) {
      const s = i * 2, own = known.find((q) => q.side === side && s >= q.from && s < q.to), style = own?.style ?? (on[i] ? (s < border ? 'rail' : 'panel') : 'none'), last = own ? s + 2 >= own.to : !on[i + 1];
      if (style === 'none' || route.isBridge(s) || route.isBridge(s + 2)) continue;
      if (style === 'bars') {
        put(s, 'dark').add(V(s, lat, -0.2), V(s, lat, 1.12), 0.09, 0.06); put(s, 'wood').add(V(s, lat, 1.14), V(s + 2, lat, 1.14), 0.1, 0.06); put(s, 'dark').add(V(s, lat, 0.16), V(s + 2, lat, 0.16), 0.05);
        for (let q = 0.2; q < 2; q += 0.2) put(s, 'dark').add(V(s + q, lat, 0.16), V(s + q, lat, 1.12), 0.024);
      } else if (style === 'rail') {
        for (const e of last ? [s, s + 2] : [s]) put(s, 'rail').add(V(e, lat, -0.3), V(e, lat, 1.36), 0.1, 0.1);
        for (let k = 0; k < 6; k++) put(s, 'rail').add(V(s, lat, 0.24 + k * 0.2), V(s + 2, lat, 0.24 + k * 0.2), 0.036);
      } else {
        const p = put(s, 'panel'), a = s + 0.1, b = s + 1.9;
        for (const e of [a, b]) { p.add(V(e, lat, -0.3), V(e, lat, 1.2), 0.12, 0.1); put(s, 'yellow').add(V(e, lat, 0.86), V(e, lat, 0.95), 0.135, 0.115); }
        p.add(V(a, lat, 1.2), V(b, lat, 1.2), 0.1, 0.05); for (const h of [0.26, 0.54, 0.82]) p.add(V(a, lat, h), V(b, lat, h), 0.05, 0.05);
      }
    }
  }
  for (const [k, b] of cells) { const m = b.build(mats[k.split('|')[1]], !k.endsWith('yellow')); m.computeBoundingSphere(); group.add(m); }
}
/** 단면이 따로 적힌 노선의 난간. 적힌 자리에만 세운다.
 *  wood 는 갈색 네모 기둥과 가로대 4줄(낮은 콘크리트 턱 위), timber 는 같은 난간의 바랜 나무색에 가는 기둥, mesh 는 초록 철망, guard 는 찻길 가드레일, hoard 는 공사장 가림판 */
function buildRails(field: TerrainField, def: SectionDef, group: THREE.Group) {
  const route = field.route, std = (color: string, k = 0.6) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color }), k);
  const slim = !!def.thrifty; // 남한강 참고 자료의 난간은 기둥이 더 가늘고 짙다
  const mats: Record<string, THREE.Material> = { wood: std('#5b3a28'), post: std('#46352a'), plank: std('#66503e'), post2: std('#5d4d40'), plank2: std('#86745f'), kerb: std('#a19d93', 1), mesh: std('#2f6d49'), meshwire: std('#2f6d49'), netwire: std('#454b48'), steel: std('#a3a9aa'), pipe: std('#aeb3b4'), pale: std('#d2d3cf'), rail: std(slim ? '#2f3335' : '#3f4245'), panel: std(slim ? '#303234' : '#46484b'), yellow: std('#e0a81a'), hoard: std('#7d8589'), sheet: std('#5d676c'), net: std('#454b48'), wall: std('#a5a094', 1.2) };
  const cells = new Map<string, BeamBatch>(), put = (s: number, m: string) => { const k = `${Math.floor(s / 400)}|${m}`; let b = cells.get(k); if (!b) cells.set(k, (b = new BeamBatch())); return b; };
  for (const f of def.fences?.known ?? []) {
    if (f.style === 'none' || f.lean) continue;
    const n = Math.max(1, Math.round((f.to - f.from) / 2)), d = (f.to - f.from) / n;
    const lat = (s: number) => f.lat ?? (f.side < 0 ? route.edge(s)[0] : route.edge(s)[1]) + f.side * 0.42;
    const V = (s: number, dy: number) => { const l = lat(s), p = route.offset(s, l); return new THREE.Vector3(p.x, (Math.abs(l) < route.flat(s, l) || route.isBridge(s) ? p.y : field.height(p.x, p.z)) + dy, p.z); };
    for (let i = 0; i < n; i++) {
      const s = f.from + i * d, e = s + d; if (route.isBridge(s) || route.isBridge(e)) continue;
      const post = (m: string, h: number, w: number) => { for (const q of i === n - 1 ? [s, e] : [s]) put(s, m).add(V(q, -0.3), V(q, h), w); };
      if (f.style === 'mesh') { const net = f.dark ? 'net' : 'mesh'; const H = f.h ?? 1.8; post(net, H, 0.07); for (const h of f.h ? [0.15, H * 0.5, H - 0.05] : [0.15, 0.55, 0.95, 1.35, 1.75]) put(s, net).add(V(s, h), V(e, h), 0.03); for (let q = 0.1; q < d; q += 0.2) { const a = V(s, 0.15).lerp(V(e, 0.15), q / d), b = a.clone(); b.y += H - 0.2; put(s, `${net}wire`).add(a, b, 0.014); } }
      else if (f.style === 'guard') { if (!(i % 2)) put(s, 'steel').add(V(s, -0.2), V(s, 0.82), 0.13); put(s, 'steel').add(V(s, 0.64), V(e, 0.64), 0.06, 0.32); }
      else if (f.style === 'hoard') { const h = f.h ?? 2.55, k = f.h ? 'sheet' : 'hoard'; post('steel', h + 0.05, 0.08); put(s, k).add(V(s, h / 2 + 0.03), V(e, h / 2 + 0.03), 0.05, h - 0.05); if (f.h) /* 골 진 철판 */ for (let q = 0.12; q < d; q += 0.24) { const a = V(s, 0.05).lerp(V(e, 0.05), q / d), b = a.clone(); b.y += h - 0.05; put(s, k).add(a, b, 0.09); } }
      else if (f.style === 'wall') { const h = f.h ?? 0.86, y = h / 2 - 0.25; put(s, 'wall').add(V(s, y), V(e, y), 0.32, h + 0.5); }
      else if (f.style === 'pipe') { post('pale', 1.25, 0.11); for (let k = 0; k < 6; k++) put(s, 'pipe').add(V(s, 0.2 + k * 0.19), V(e, 0.2 + k * 0.19), k === 5 ? 0.075 : 0.036); }
      else if (f.style === 'rail' && slim) { const a = s + d * 0.04, b = e - d * 0.04, p = put(s, 'rail'); for (const q of [a, b]) p.add(V(q, -0.3), V(q, 1.28), 0.09, 0.07); p.add(V(a, 1.28), V(b, 1.28), 0.075, 0.05); for (let k = 0; k < 5; k++) p.add(V(a, 0.2 + k * 0.2), V(b, 0.2 + k * 0.2), 0.034); }
      else if (f.style === 'panel' && slim) { const a = s + d * 0.05, b = e - d * 0.05, p = put(s, 'panel'); for (const q of [a, b]) { p.add(V(q, -0.3), V(q, 1.24), 0.068, 0.07); const y0 = V(q, 0.68), y1 = V(q, 0.76), u = route.offset(q, lat(q) - f.side * 0.03), dx = u.x - y0.x, dz = u.z - y0.z; for (const y of [y0, y1]) { y.x += dx; y.z += dz; } put(s, 'yellow').add(y0, y1, 0.062, 0.034); } p.add(V(a, 1.24), V(b, 1.24), 0.08, 0.045); for (const h of [0.26, 0.56, 0.86]) p.add(V(a, h), V(b, h), 0.05, 0.05); }
      else if (f.style === 'rail') { post('rail', 1.36, 0.1); for (let k = 0; k < 6; k++) put(s, 'rail').add(V(s, 0.24 + k * 0.2), V(e, 0.24 + k * 0.2), 0.036); }
      else if (f.style === 'panel') { const a = s + d * 0.05, b = e - d * 0.05, p = put(s, 'panel'); for (const q of [a, b]) { p.add(V(q, -0.3), V(q, 1.2), 0.12, 0.1); put(s, 'yellow').add(V(q, 0.86), V(q, 0.95), 0.135, 0.115); } p.add(V(a, 1.2), V(b, 1.2), 0.1, 0.05); for (const h of [0.26, 0.54, 0.82]) p.add(V(a, h), V(b, h), 0.05, 0.05); }
      else if (f.style === 'timber') { const q = f.faded ? '2' : ''; post('post' + q, 1.2, 0.09); put(s, 'kerb').add(V(s, f.low ? -0.19 : 0), V(e, f.low ? -0.19 : 0), 0.34, 0.26); for (const h of f.pales ? [0.28, 1.12] : [0.38, 0.62, 0.86, 1.1]) put(s, 'plank' + q).add(V(s, h), V(e, h), 0.035, 0.085); if (f.pales) for (let t = 0.12; t < d; t += 0.2) { const a = V(s, 0.28).lerp(V(e, 0.28), t / d), b = a.clone(); b.y += 0.84; put(s, 'plank' + q).add(a, b, 0.035, 0.07); } }
      else { post('wood', 1.22, 0.13); put(s, 'kerb').add(V(s, 0), V(e, 0), 0.34, 0.26); for (const h of [0.34, 0.6, 0.86]) put(s, 'wood').add(V(s, h), V(e, h), 0.05, 0.1); put(s, 'wood').add(V(s, 1.15), V(e, 1.15), 0.1, 0.09); }
    }
  }
  for (const [k, b] of cells) {
    const net = k.endsWith('wire'), m = b.build(mats[k.split('|')[1]], true, net); m.computeBoundingSphere(); if (!net || !def.long) { group.add(m); continue; }
    // 긴 노선: 굵기 14mm 의 철망 세로줄은 250m 넘게 떨어지면 보이지 않으므로 그리지 않는다
    const c = m.boundingSphere!.center, lod = new THREE.LOD(); lod.position.copy(c); m.position.set(-c.x, -c.y, -c.z); lod.addLevel(m, 0); lod.addLevel(new THREE.Object3D(), m.boundingSphere!.radius + 250); lod.updateMatrixWorld(true); group.add(lod);
  }
  group.add(buildLeanWalls(field, def.fences?.known ?? []));
}
/** 길바닥 표시: 자전거 그림과 화살표, 보행로 글자. 2011년 설계 기준이고 간격은 추정 */
function buildMarks(field: TerrainField, def: SectionDef, group: THREE.Group) {
  const tex = canvasTexture(384, 512, (g) => {
    g.clearRect(0, 0, 384, 512); g.strokeStyle = g.fillStyle = '#d9d7cf'; g.lineWidth = 9; g.lineJoin = 'round';
    // 왼쪽 반: 화살표와 자전거
    g.beginPath(); g.moveTo(96, 40); g.lineTo(150, 130); g.lineTo(114, 130); g.lineTo(114, 220); g.lineTo(78, 220); g.lineTo(78, 130); g.lineTo(42, 130); g.fill();
    for (const x of [50, 142]) { g.beginPath(); g.ellipse(x, 410, 36, 60, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(50, 410); g.lineTo(74, 320); g.lineTo(122, 320); g.lineTo(92, 410); g.closePath(); g.moveTo(92, 410); g.lineTo(66, 296); g.moveTo(52, 294); g.lineTo(82, 294); g.moveTo(142, 410); g.lineTo(116, 288); g.lineTo(138, 282); g.stroke();
    g.font = '700 128px "IBM Plex Sans KR", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'보행로'].forEach((c, i) => g.fillText(c, 288, 90 + i * 166));
  });
  tex.anisotropy = 8; const pos: number[] = [], uv: number[] = [], route = field.route;
  const quad = (s: number, lat: number, w: number, l: number, u0: number, u1: number, back: boolean) => { const k = back ? -1 : 1, P = (a: number, b: number) => { const p = route.offset(s + (k * a * l) / 2, lat + (k * b * w) / 2); return [p.x, p.y + 0.03, p.z]; }; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, -1], [-1, 1], [1, 1]]) { pos.push(...P(a, b)); uv.push(b < 0 ? u0 : u1, a < 0 ? 0 : 1); } };
  const bare = (s: number) => route.isBridge(s) || def.surfaces?.some((q) => s > q.from - 4 && s < q.to + 4) || def.crossings?.some((q) => s > q.from - 4 && s < q.to + 4);
  const at = [...(def.marks ?? [])]; if (!def.paths) for (let s = 45; s < route.length - 20; s += 240) if (!at.some((q) => Math.abs(q - s) < 90)) at.push(s);
  for (const s of at) { if (!bare(s)) { quad(s, 0.75, 0.85, 2.6, 0, 0.5, false); quad(s, 2.25, 0.8, 3.4, 0.5, 1, false); } if (!bare(s + 8)) quad(s + 8, -0.75, 0.85, 2.6, 0, 0.5, true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, map: tex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })); m.receiveShadow = true; group.add(m);
}
/** 보도블록: 회색 바탕에 가끔 붉은 줄 */
export const blocks = () => canvasTexture(512, 512, (g) => {
  const r = rng(31); g.fillStyle = '#5e5a52'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { const l = 36 + r() * 11; g.fillStyle = j % 16 < 2 ? `hsl(14 20% ${l - 6}%)` : `hsl(36 9% ${l}%)`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30.5, 14.5); }
}, true);

/** 광장의 회색 블록. 드문드문 분홍빛 줄이 섞인다. motif 는 회록색 보도에 붉은 무늬 */
export const pavers = (motif = false) => canvasTexture(512, 512, (g) => {
  const r = rng(motif ? 77 : 53); g.fillStyle = motif ? '#5d625b' : '#6a6964'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { const l = 47 + r() * 9, red = motif ? (Math.abs((j % 16) - 8) + Math.abs(((i + 16) % 8) - 4) * 2 < 5) : j % 16 < 3; g.fillStyle = red ? `hsl(9 ${motif ? 26 : 16}% ${l - (motif ? 12 : 4)}%)` : motif ? `hsl(96 6% ${l - 5}%)` : `hsl(40 5% ${l}%)`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30.5, 14.5); }
}, true);

/** 회색 큰 판석(한 장 약 0.57m) */
export const slabs = () => canvasTexture(768, 768, (g) => {
  const q = rng(41), n = 6, k = 128; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 132 + q() * 20; g.fillStyle = `rgb(${v - 4},${v + 1},${v + 5})`; g.fillRect(i * k, j * k, k, k); }
  g.strokeStyle = 'rgba(66,70,72,0.7)'; g.lineWidth = 2.5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k, 768); g.moveTo(0, i * k); g.lineTo(768, i * k); g.stroke(); }
}, true);
/** 베이지와 연분홍 네모 블록이 섞인 바닥(한 장 약 0.29m) */
export const blush = () => canvasTexture(768, 768, (g) => {
  const q = rng(67), n = 12, k = 64, tone = ['#a89c8b', '#a09080', '#aea493', '#98847a', '#a99e8e', '#b6b0a3']; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = q(); g.fillStyle = tone[v > 0.95 ? 5 : Math.floor(v * 5.2) % 5]; g.fillRect(i * k, j * k, k, k); }
  g.strokeStyle = 'rgba(92,80,72,0.6)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * k, 0); g.lineTo(i * k, 768); g.moveTo(0, i * k); g.lineTo(768, i * k); g.stroke(); }
}, true);

/** 밝은 회색 작은 블록을 엇갈려 깐 바닥. 짙은 블록이 드문드문 섞인다(한 장 약 0.43 x 0.21m) */
export const namIvory = () => canvasTexture(1024, 1024, (g) => {
  const r = rng(83); g.fillStyle = '#84817a'; g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = r() < 0.045 ? 104 + r() * 16 : 158 + r() * 15, x = i * 128 + (j % 2) * 64; g.fillStyle = `rgb(${v + 2},${v},${v - 6})`; for (const o of [0, -1024]) g.fillRect(x + o + 1.5, j * 64 + 1.5, 125, 61); }
}, true);

/** 붉은 벽돌을 엇갈려 깐 역 앞 광장 바닥 */
export const bricks = () => canvasTexture(512, 512, (g) => {
  const r = rng(47); g.fillStyle = '#4c3d35'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 32; j++) for (let i = -1; i < 17; i++) { g.fillStyle = `hsl(${14 + r() * 14} ${17 + r() * 14}% ${39 + r() * 13}%)`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30.5, 14.5); }
}, true);

/** 나무 판. grey 는 햇볕에 바랜 옛 마루 */
export function planks(grey = false) {
  return canvasTexture(256, 512, (g) => {
    const r = rng(12), n = 32;
    for (let i = 0; i < n; i++) {
      g.fillStyle = grey ? `hsl(${24 + r() * 10} ${8 + r() * 8}% ${36 + r() * 11}%)` : `hsl(${15 + r() * 8} ${17 + r() * 7}% ${36 + r() * 8}%)`;
      g.fillRect(0, (i * 512) / n, 256, 512 / n - 1.5);
      g.fillStyle = 'rgba(40,24,12,.8)'; g.fillRect(0, ((i + 1) * 512) / n - 1.5, 256, 1.5);
      g.fillStyle = 'rgba(30,20,12,.12)';
      for (let k = 0; k < 7; k++) g.fillRect(r() * 220, (i * 512) / n + r() * 13, 20 + r() * 80, 1);
    }
  }, true);
}

export async function buildTrail(pace: Pace, field: TerrainField, def: SectionDef, ground: GroundTextures, noise: THREE.Texture) {
  const group = new THREE.Group(), route = field.route;
  const asphaltMat = pavingMaterial(ground, noise, field.data.def.air === 'clear');
  /** 길게 다시 메운 띠: 길보다 조금 앞에 그린다 */
  let strip: THREE.Material | null = null; const stripMat = () => { if (!strip) { strip = pavingMaterial(ground, noise, field.data.def.air === 'clear'); strip.polygonOffsetFactor = -4; strip.polygonOffsetUnits = -8; } return strip; };
  const own = (g: THREE.BufferGeometry, s: number) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + s); return g; };
  const woodMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, map: planks() }); if (def.soft) woodMat.color.setRGB(0.8, 1.12, 1.16); // 남한강 5번: 바랜 회갈색 나무
  const woodOf = (c?: string) => (c ? Object.assign(woodMat.clone(), { color: new THREE.Color(c) }) : woodMat);
  const blockMat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: blocks() }), 0.8);
  const brickMat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: bricks() }), 0.8), slabMat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, color: '#aaa598' }), 1.1);
  const concrete = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#a7a194' }), 0.7);
  const steel = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#7a4a34' }), 0.7);
  const grey = weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#8b9296' }), 0.7);
  const pathOf = (a: number, b: number, dy: number, step = 4, lat = 0): Station[] => {
    const out: Station[] = [], n = Math.max(1, Math.round((b - a) / step)), at = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n).flatMap((s, i, l) => (i < n && route.bent((s + l[i + 1]) / 2) ? [0, 0.2, 0.4, 0.6, 0.8].map((t) => s + (l[i + 1] - s) * t) : [s]));
    for (const s of at) { const p = route.offset(s, lat); out.push({ ...p, y: p.y + dy }); }
    return out;
  };
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = false) => {
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = cast; group.add(m); return m;
  };
  /** 바퀴가 닿는 포장(core/floor.ts 가 높이를 읽는다) */
  const floor = (geo: THREE.BufferGeometry, mat: THREE.Material) => { mesh(geo, mat).userData.floor = true; };
  /** 다리 위 포장의 양 끝 */
  const deck = (b: { from: number; to: number }) => { const [l, r] = styleOf(b).span ?? route.edge((b.from + b.to) / 2); return { l, r, mid: (l + r) / 2, w: r - l }; };
  const styleOf = (b: { from: number; to: number }) => def.bridgeStyles.find((s) => b.from >= s.from && b.to <= s.to)?? { style: 'girder' as const, truss: undefined, girderSpan: undefined, deck: undefined, bare: undefined, tail: undefined, rail: undefined, lip: undefined, own: undefined, cap: undefined, span: undefined, gap: undefined };
  const fence = canvasTexture(512, 256, (g) => {
    g.clearRect(0, 0, 512, 256); g.fillStyle = '#4b4643'; for (let i = 0; i < 14; i++) g.fillRect(i * (512 / 14) + 14, 0, 8, 256);
  }, true);
  // sweep 의 uv 는 x 가 높이, y 가 길이라 그림을 돌려 쓴다
  fence.center.set(0.5, 0.5); fence.rotation = -Math.PI / 2; fence.anisotropy = 8;
  const meshMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, map: fence, alphaTest: 0.2, alphaToCoverage: true, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0, color: '#3d5a60', transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
  const rails = new BeamBatch(), caps = new BeamBatch(), bars = new BeamBatch();
  const trusses = route.bridges.filter((b) => styleOf(b).style === 'steel');

  /** 나무 바닥과 콘크리트 위의 차선: 가운데 노란 줄, 자전거와 보행로 사이 흰 줄, 양쪽 가장자리 흰 줄 */
  const lineMat = (color: string) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1.2), white = lineMat('#cfcdc6'), yellow = lineMat('#d3a01f');
  function lanes(a: number, b: number, dy: number, edge?: number) { for (const [l, m] of [[0, yellow], [1.5, white], [-1.5, white], ...(edge ? [[edge, white]] : [])] as [number, THREE.Material][]) mesh(sweep(pathOf(a, b, dy + 0.012, 4, l), [[-0.055, 0], [0.055, 0]]), m); }
  /** 다리의 낮은 난간: 짙은 세로살, 밝은 손잡이, 2m 마다 비스듬히 겹친 버팀대, 콘크리트 턱 */
  const barRail = (a: number, b: number, lats: number[], dy: number) => {
    const n = Math.max(1, Math.round((b - a) / 2)), d = (b - a) / n, P = (s: number, lat: number, y: number) => { const p = route.offset(s, lat); return new THREE.Vector3(p.x, p.y + dy + y, p.z); };
    for (const lat of lats) {
      const o = Math.sign(lat - 0.85) * 0.05, g = sweep(pathOf(a, b, dy, 4, lat), [[0, 0.16], [0, 1.12]], 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.98 + 0.01);
      mesh(g, meshMat); mesh(sweep(pathOf(a, b, dy + 0.16, 4, lat), deckSection(0.2, 0.18), 1, true), concrete);
      for (let i = 0; i < n; i++) { const s = a + i * d; caps.add(P(s, lat, 1.15), P(s + d, lat, 1.15), 0.09, 0.05); bars.add(P(s, lat, 0.2), P(s + d, lat, 0.2), 0.04); for (const e of [0, 0.13]) bars.add(P(s + 0.35 + e, lat + o, 0.1), P(s + 0.72 + e, lat + o, 1.13), 0.05, 0.035); }
    }
  };
  // 포장면: 시야에 따라 걸러지도록 400m씩 나눈다
  let cur = 0;
  /** 단면이 따로 적힌 노선: 토막마다 폭과 노면 그림을 바꿔 깐다 */
  const paverMat = weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: pavers() }), 0.8);
  let half: THREE.Material | null = null, rosy: THREE.Material | null = null; const halves = () => (half ??= westPaving('sand', false));
  const plazas = new Map<string, THREE.Material>(), plaza = (t?: string) => { const west = t === 'ash' || t === 'cream' || t === 'tawny' || t === 'slate' || t === 'ivory' || t === 'plain'; if (!west && t !== 'rose' && t !== 'long' && t !== 'sand') return paverMat; let m = plazas.get(t); if (!m) plazas.set(t, (m = west ? westPaving(t, false) : eastPaving(t))); return m; };
  const bigSlab = def.paths?.some((q) => q.tone === 'slab') ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: slabs() }), 0.7) : paverMat;
  const blushMat = def.paths?.some((q) => q.tone === 'blush' || q.tone === 'halves') ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: blush() }), 0.7) : paverMat;
  const ivoryMat = def.paths?.some((q) => q.tone === 'namIvory') ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, map: namIvory() }), 0.6) : paverMat;
  const pavePaths = (a: number, b: number, kind?: string, color?: string) => {
    for (const q of def.paths!) {
      // 다음 토막까지 1m 가 안 되는 틈은 이 토막을 늘여 메운다
      if (q.own) continue;
      const from = Math.max(a, q.from), to = Math.min(b, def.paths!.find((x) => x.from > q.to && x.from < q.to + 1)?.from ?? q.to); if (to - from < 0.02) continue;
      const mid = (from + to) / 2, at = (s: number) => route.section(s, mid), look = q.han ? hanLook(q.han) : LOOK[q.tone === 'beton' && def.id === 'namhangang' ? 'loess' : (q.tone === 'slab' || q.tone === 'namIvory' || q.tone === 'blush' || q.tone === 'halves' || q.tone === 'ivory' || q.tone === 'plain' ? undefined : q.tone) ?? (q.look === 'joint' ? 'joint' : q.look === 'lone' ? 'lone' : 'split')];
      const ahead = q.fade && q.from > 0.5 && !kind ? def.paths!.find((x) => Math.abs(x.to - q.from) < 0.05)?.tone : undefined, melt = ahead && look >= 20 ? saeMelt(ahead, q.from, q.fade!) : 0;
      for (let s = from; s < to - 0.01; s += 400) {
        const e = Math.min(to, s + 400);
        // 폭과 줄이 이어지게, 단면은 자리마다 다시 묻는다
        const plain = fineSlope(route, route.stops(s, e)), way = q.round ? everyMetre(plain) : (def.id === 'bukhangang' || def.id === 'namhangang' || def.id === 'ara') && route.bends.length ? /* 곡선으로 이은 굽이는 0.8m 마다 나눠 포장 끝이 각지지 않게 한다 */ plain.flatMap((u, i) => { const v = plain[i - 1], n = i && route.bent((u + v) / 2) ? Math.max(1, Math.ceil((u - v) / 0.8)) : 1; return Array.from({ length: n }, (_, k) => (k === n - 1 ? u : v + ((u - v) * (k + 1)) / n)); }) : plain, bend = q.round ? way.map((u) => roundAt(route, u)) : null, path = way.map((u, i): Station => { const p = bend ? bend[i] : route.offset(u, 0); return { ...p, y: p.y + 0.002 }; });
        // 곡선이 꺾은선에서 벗어난 만큼 양 끝을 넓혀, 달리는 바닥이 포장 밖으로 나가지 않게 한다
        const cuts = way.map((u, i) => { const c = at(u), g = bend ? bend[i].gap : 0; return g > 0.02 ? { ...c, l: c.l - g, r: c.r + g } : c; });
        const tiles = (x0: (c: Section) => number, x1: (c: Section) => number) => { const g = sweepBy(path, cuts.map((c) => [[x0(c), 0], [x1(c), 0]])), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3.44, way[i >> 1] / 3.44); return g; };
        if (!kind && q.tone === 'halves') { floor(tiles((c) => c.l, () => 0.06), halves()); floor(tiles(() => 0.06, (c) => c.r), (rosy ??= westPaving('mauve', false))); continue; }
        if (kind || q.look === 'plaza') { floor(tiles((c) => c.l, (c) => c.r), kind === 'wood' ? woodOf(color) : kind === 'concrete' ? slabMat : q.tone === 'slab' ? bigSlab : q.tone === 'blush' ? blushMat : q.tone === 'namIvory' ? ivoryMat : plaza(q.tone)); continue; }
        const g = sweepBy(path, cuts.map((c) => paveSection(c, -0.019))), uv = g.attributes.uv, n = uv.count / way.length; for (let i = 0; i < uv.count; i++) uv.setY(i, way[Math.floor(i / n)]);
        const fill = (name: string, v: (c: Section) => number) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(cuts.flatMap((c) => Array(n).fill(v(c)))), 1)); fill('hw', (c) => (q.han ? c.r : HALF)); const lk = () => aged(look, q.asphalt ?? (q.crack ? ground.asphalt?.age : undefined), q.crack); if (lk) fill('lk', lk);
        if (ground.asphalt) g.setAttribute('tn', new THREE.BufferAttribute(new Float32Array(way.flatMap((u) => { const v = wearAt(def, Math.min(q.to - 0.01, Math.max(q.from, u))); return Array.from({ length: n }, () => v).flat(); })), 4));
        g.setAttribute('wr', new THREE.BufferAttribute(new Float32Array(cuts.flatMap((c) => Array.from({ length: n }, () => (q.han ? [0, q.aged ? 1 : 0, 0] : [-c.L - 1.5, q.grey ? 3 : q.leftYellow ? 2 : q.aged ? 1 : melt, c.R - 1.5])).flat())), 3)); floor(g, asphaltMat);
        if (ground.asphalt) for (const x of q.strips ?? []) mesh(metric(own(sweep(pathOf(s, e, 0.003), [[x[0], 0], [x[1], 0]], 1), s), x, 1e6, aged(0, (q.asphalt ?? ground.asphalt.age) === 'old' ? 'used' : 'fresh')), stripMat());
      }
    }
  };
  const pave = (a: number, b: number) => {
    const f = def.surfaces?.find((q) => q.from < b - 1 && q.to > a + 1);
    if (f && (f.from > a + 0.5 || f.to < b - 0.5)) { if (f.from > a + 0.5) pave(a, f.from); pave(Math.max(a, f.from), Math.min(b, f.to)); if (f.to < b - 0.5) pave(f.to, b); return; }
    if (def.paths) { pavePaths(a, b, f?.kind, f?.color); return; }
    if (f) { const g = sweep(pathOf(a, b, 0.002), [[L0, 0], [R0, 0]], f.kind === 'wood' ? 5 : 3.44), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) * WIDE) / 3.44); floor(g, { wood: woodOf(f.color), block: blockMat, brick: brickMat, concrete: slabMat, paver: blockMat }[f.kind]); if (f.kind === 'concrete') lanes(a, b, 0); mesh(sweep(pathOf(a, b, -0.05, 4, MID), deckSection(WIDE + 0.3, 0.3), 1, true), concrete); return; }
    const sec: [number, number][] = [[L0 - 0.16, -0.24], [L0, 0], [-0.8, 0.018], [0.8, 0.018], [1.5, 0.014], [R0, 0], [R0 + 0.16, -0.24]];
    const cuts = [a, b, ...(def.redPave ?? []).flatMap((q) => [q.from, q.to]).filter((q) => q > a && q < b)]; for (let s = a + 400; s < b; s += 400) cuts.push(s); cuts.sort((x, y) => x - y);
    for (let k = 0; k < cuts.length - 1; k++) { const s = cuts[k], e = cuts[k + 1]; if (e - s < 0.01) continue;
      const g = sweep(pathOf(s, e, -0.017), sec, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + s);
      floor(metric(g, sec.map((q) => q[0]), def.redPave?.some((q) => s >= q.from - 0.01 && e <= q.to + 0.01) ? RED : HALF), asphaltMat);
    }
  };
  for (const b of trusses) { pave(cur, b.from); cur = b.to; }
  pave(cur, Math.min(route.length, def.modelled?.from ?? Infinity));
  if (!def.tail) await roads(pace, field, def, asphaltMat, group);

  const rust = new BeamBatch(), plate = new BeamBatch();
  const Vat = (s: number, lat: number, dy: number) => { const p = route.offset(s, lat); return new THREE.Vector3(p.x, p.y + dy, p.z); };
  const railing = (a: number, b: number, latL: number, latR: number, batch: BeamBatch, gap = 2.5) => {
    const n = Math.max(1, Math.round((b - a) / gap));
    for (const lat of [latL, latR]) for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n;
      batch.add(Vat(s, lat, -0.1), Vat(s, lat, 1.15), 0.07);
      if (i < n) for (const h of [1.12, 0.78, 0.44]) batch.add(Vat(s, lat, h), Vat(s + (b - a) / n, lat, h), h > 1 ? 0.08 : 0.04);
    }
  };

  const piers: THREE.BufferGeometry[] = [];
  const pier = (s: number, w: number, top: number, tone = def.hangang ? '#757677' : '#77736a', lat = 0) => {
    const p = route.offset(s, lat), bottom = Math.min(field.natural(p.x, p.z), field.water) - 5, h = p.y - top - bottom;
    if (h < 1) return;
    const ry = Math.atan2(p.tx, p.tz);
    // 모서리가 둥근 네모꼴로, 아래로 갈수록 넓어진다
    const c = new THREE.CylinderGeometry(1, 1.22, h, 20), q = c.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), m = Math.hypot(x, z); if (m > 0.01) { const k = m / Math.max(Math.abs(x) ** 4 + Math.abs(z) ** 4, 1e-9) ** 0.25; q.setX(i, x * Math.min(k, 1.2)); q.setZ(i, z * Math.min(k, 1.2)); } }
    c.computeVertexNormals();
    piers.push(tint(c, tone, T(p.x, bottom + h / 2, p.z, ry, 0, 0, w / 2.4, 1, 1.05)));
    piers.push(tint(new THREE.BoxGeometry(w * 0.86, 0.3, 2.3), def.hangang ? '#7b7c7d' : '#7d796f', T(p.x, p.y - top + 0.1, p.z, ry)));
  };

  // 한강: 상판 옆면과 기둥을 위로 지나는 다리들과 같은 회색으로 맞춘다
  const bridgeGrey = def.hangang ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0, color: '#a3a7a9' }), 0.4, 0, true) : def.id === 'bukhangang' ? /* 나무 바닥 3cm 밑의 상판이 멀리서 비치지 않게 조금 뒤로 그린다 */ Object.assign(weathered(concrete.clone(), 0.7) /* clone 은 얼룩 무늬를 옮기지 않아 다시 입힌다 */, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 24 }) : concrete;
  for (const b of route.bridges) {
    if (def.modelled && b.from >= def.modelled.from) continue;
    const end = b.to + 3 - (styleOf(b).tail ?? 0), len = b.to - b.from - (styleOf(b).tail ?? 0); if (def.works?.some((w) => w.type === 'place' && w.look === 'paldang' && b.from < w.to)) continue; // 팔당대교는 namhangang-places.ts 가 그린다
    if (styleOf(b).style === 'weir') continue;
    if (styleOf(b).own) continue;
    if (styleOf(b).style !== 'steel') {
      mesh(sweep(pathOf(b.from - 3, end, /* 넓은 상판은 따로 깐 바닥이 덮으니 조금 낮춘다 */ styleOf(b).span ? -0.13 : -0.03, 3, deck(b).mid), deckSection(deck(b).w + 2 * (styleOf(b).lip ?? 0.74), 1.1), 1, true), bridgeGrey, true);
      if (styleOf(b).deck === 'wood') { barRail(b.from - 2, b.to + 2, [L0 - 0.12, R0 + 0.3], 0); lanes(b.from, b.to, 0.002, 3.05); } else if (!styleOf(b).bare && !styleOf(b).rail) railing(b.from - 2, end - 1, deck(b).l - 0.15, deck(b).r + 0.35, rails);
      if (len > 30) for (let i = 1, n = Math.round(len / (styleOf(b).gap ?? 24)); i < n; i++) pier(b.from + (len * i) / n, styleOf(b).cap ?? 5.4, 1.1, undefined, deck(b).mid);
      continue;
    }
    // --- 북한강철교: 폭 5.2m, 트러스 구간 181.8m, 유리 바닥 자리는 2011년 설계 기준(행정안전부 보도자료 7쪽).
    //     트러스가 양수리 쪽에 치우친 것과 칸 수(5·3·7), 교각 색은 2022년 사진(한국관광공사 이범수, 공공누리 1유형) ---
    const st = styleOf(b), half = 2.6, C = 0.85, V = (s: number, lat: number, dy: number) => Vat(s, lat + C, dy), gspan = st.girderSpan ?? 22.3;
    const tr = st.truss ?? { from: b.to, to: b.to, spans: 0 };
    floor(sweep(pathOf(b.from, b.to, 0.03, 4, C), [[-half, 0], [half, 0]], 5), woodMat);
    mesh(sweep(pathOf(b.from, b.to, -0.02, 4, C), deckSection(half * 2 + 0.3, 0.3), 1, true), steel, true);
    // 난간과 차선은 참고 자료(2015년 7월)를 따랐다. 설계 기준의 2m 마름모 망 난간은 실제와 달랐다
    barRail(b.from, b.to, [C - half + 0.08, C + half - 0.08], 0.03); lanes(b.from, b.to, 0.032, 3.1);
    // 바닥 유리(2×1m): 트러스 양 끝에서 2.5m, 그 뒤로 50m 간격
    if (tr.spans) for (const [at, dir] of [[tr.from, -1], [tr.to, 1]]) for (const k of [0, 50, 100]) { const s = at + dir * (2.5 + k); if (s < b.from + 2 || s > b.to - 2) continue; mesh(sweep(pathOf(s - 1.06, s + 1.06, 0.034, 2, 2.2), [[-0.56, 0], [0.56, 0]]), steel); mesh(sweep(pathOf(s - 1, s + 1, 0.038, 2, 2.2), [[-0.5, 0], [0.5, 0]]), glassMat); }
    // 판형교: 깊은 강판 거더 두 줄과 촘촘한 세로 보강재
    // 트러스 끝에서부터 같은 간격으로 놓고, 남는 짧은 칸은 물가 쪽에 둔다
    const girders = (from: number, to: number) => {
      const dir = Math.sign(to - from), k = Math.ceil(Math.abs(to - from) / gspan);
      for (let i = 0; i < k; i++) {
        const u0 = from + dir * i * gspan, u1 = i === k - 1 ? to : u0 + dir * gspan;
        const s0 = Math.min(u0, u1) + 0.15, s1 = Math.max(u0, u1) - 0.15;
        for (const lat of [-1.75, 1.75]) {
          for (let q = 0; q < 3; q++) {
            const u = s0 + ((s1 - s0) * q) / 3, w = s0 + ((s1 - s0) * (q + 1)) / 3;
            plate.add(V(u, lat, -1.32), V(w, lat, -1.32), 0.08, 1.95);
            plate.add(V(u, lat, -2.3), V(w, lat, -2.3), 0.5, 0.09);
          }
          for (let s = s0 + 0.1; s < s1; s += 1.4) plate.add(V(s, lat, -2.28), V(s, lat, -0.35), 0.38, 0.09);
        }
        if (i) pier(u0, 5, 2.35, '#8d7f70', C);
      }
    };
    if (tr.from > b.from + 1) girders(tr.from, b.from);
    if (tr.to < b.to - 1) girders(tr.to, b.to);
    // 하로 트러스
    const top = 6.3, low = -2, panels = 8, span = (tr.to - tr.from) / (tr.spans || 1);
    for (let k = 0; k < tr.spans; k++) {
      const s0 = tr.from + k * span + 0.35, d = (span - 0.7) / panels, S = (i: number) => s0 + i * d;
      for (const lat of [-half - 0.2, half + 0.2]) {
        for (let i = 0; i < panels; i++) for (const h of [low, top]) rust.add(V(S(i), lat, h), V(S(i + 1), lat, h), 0.42, 0.42);
        for (let i = 0; i <= panels; i++) rust.add(V(S(i), lat, low), V(S(i), lat, top), i % panels ? 0.24 : 0.46, 0.34);
        for (let i = 0; i < panels; i++) { const down = i < panels / 2; rust.add(V(S(i), lat, down ? top : low), V(S(i + 1), lat, down ? low : top), 0.18, 0.28); }
      }
      for (let i = 0; i <= panels; i++) {
        rust.add(V(S(i), -half - 0.2, top), V(S(i), half + 0.2, top), 0.28, 0.34);
        rust.add(V(S(i), -half - 0.2, low + 0.3), V(S(i), half + 0.2, low + 0.3), 0.3, 0.6);
        for (const e of [-1, 1]) rust.add(V(S(i), e * (half + 0.2), top - 1.3), V(S(i), e * (half - 1.3), top), 0.14);
        if (i < panels) { rust.add(V(S(i), -half, top), V(S(i + 1), half, top), 0.12); rust.add(V(S(i), half, top), V(S(i + 1), -half, top), 0.12); }
      }
    }
    if (tr.spans) for (let k = 0; k <= tr.spans; k++) pier(tr.from + k * span, 5.9, 2.2, '#8d7f70', C);
  }
  if (piers.length) mesh(merge(piers), def.hangang ? weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true, /* 한강 다리와 같은 밝은 회색 */ color: '#e4e8ec' }), 0.4, 0, true) : weathered(new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true })), true);

  // 횡단보도: 자전거 횡단도의 끊긴 흰 줄과 그 옆의 줄무늬
  const paint: THREE.BufferGeometry[] = [];
  const bar = (s0: number, s1: number, a: number, b: number) => { const q = [route.offset(s0, a), route.offset(s0, b), route.offset(s1, a), route.offset(s1, b)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 1, 3, 2].flatMap((k) => [q[k].x, q[k].y + 0.012, q[k].z]), 3)); g.computeVertexNormals(); paint.push(g); };
  for (const c of def.crossings ?? []) for (let s = c.from; s < c.to - 0.4; s += 0.95) { bar(s, s + 0.5, -1.62, -1.17); bar(s, s + 0.5, 1.17, 1.62); }
  const blue = def.blueEdge ?? [], marks = (color: string) => { if (paint.length) mesh(merge(paint.splice(0)), weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1.6)); };
  for (const z of blue.flatMap((q) => q.zebra)) for (let l = -1.3; l < 1.3; l += 0.76) bar(z - 1.5, z + 1.5, l, l + 0.4);
  marks('#c9c7bf');
  for (const be of blue) for (let s = be.from; s < be.to; s += 1.5) for (const e of [-1, 1]) if (!be.zebra.some((z) => Math.abs(s + 0.75 - z) < 4 && Math.floor(s / 1.5) % 2)) bar(s, s + 1.5, e * 1.5 - 0.06, e * 1.5 + 0.06);
  marks('#46617f');

  await pace.rest();
  if (def.paths) buildRails(field, def, group); else buildFences(field, def, group);
  await pace.rest();
  buildMarks(field, def, group);
  group.add(rails.build(grey), caps.build(grey), bars.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, color: '#4b4643' }), 0.5)), rust.build(def.thrifty ? (await import('./namhangang-2245')).peeling() : steel), plate.build(weathered(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, color: '#86583f' }), 0.7)));
  return group;
}
