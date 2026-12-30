import * as THREE from 'three';
import type { PathDef, SectionDef } from '../sections/types';
/** 찻길과 회색 자전거길의 아스팔트(SectionDef.asphalt 를 적은 구간만). 색은 참고 자료의 햇볕 받는 자리를 재서 맞췄다.
 *  - smooth 는 used 와 같은 밝기에 네모난 땜질 자국이 없는 것(여의도의 새 포장)
 *  - fresh 새로 깐 짙은 회색(새재 231번 왼쪽, 남한강 300번), used 몇 해 지난 회색(북한강 110번, 남한강 180·240·280번), old 닳아 자갈이 드러난 밝은 회색(새재 219번, 남한강 260번) */
export const AGES = { fresh: 1, used: 2, old: 3, smooth: 4 } as const;
/** 낡은 정도마다의 밝기. 한강의 낡은 길은 따로 맞췄다(asphaltGlsl 의 han) */
export const TONES = { fresh: 0.095, used: 0.138, old: 0.31, smooth: 0.138 } as const, HAN_OLD = 0.215;
/** 아스팔트가 아니거나 제 색을 쓰는 노면. 밝기를 잇지 않는다 */
export const OWN = new Set(['beton', 'cement', 'namCement', 'clay', 'ochre', 'redpath', 'greenR', 'greenN', 'umber', 'peach', 'slab', 'blush', 'halves']);
export type AsphaltAge = keyof typeof AGES;
/** lite 는 낮은 등급: 그물 금과 가로지르는 금을 빼서 무늬 읽는 횟수를 예전 노면과 같게 한다 */
export interface Asphalt { map: THREE.Texture; age: AsphaltAge; lite: boolean; /** 때운 자국을 두지 않는다(SectionDef.noPatch) */ noPatch?: boolean; /** 한강의 노면 번호를 쓴다(SectionDef.hangang) */ han?: boolean }

let loading: Promise<THREE.Texture> | null = null;
export async function loadAsphalt(base: string, age: AsphaltAge, lite: boolean): Promise<Asphalt> {
  loading ??= new THREE.TextureLoader().loadAsync(`${base}tex/asphalt.webp`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }).catch((e) => { loading = null; throw e; });
  return { map: await loading, age, lite };
}

/** 노면 그림의 번호에 낡은 정도를 소수로 얹는다(lk = 번호 + 0.1 × 정도). 길게 간 금이 있는 토막은 0.05 를 더 얹는다 */
export const aged = (look: number, age?: AsphaltAge, crack = false) => look + (age ? AGES[age] * 0.1 + (crack ? 0.05 : 0) : 0);

/** 옆에 따로 놓인 찻길과 주차장의 낡은 정도. SectionDef.asphaltSides 에 적은 자리는 그 값, 아니면 같은 자리 자전거길의 값을 따라 두 바닥의 색과 결이 이어진다 */
export const sideAge = (def: SectionDef, s: number): AsphaltAge | undefined => def.asphalt && (def.asphaltSides?.find((q) => s >= q[0] && s < q[1])?.[2] ?? def.paths?.find((q) => s >= q.from && s < q.to)?.asphalt ?? def.asphalt);
/** 노면 도형에 붙이는 값 넷: 밝기에 곱하는 값, 가운데 노란 줄이 닳은 정도, 누런 기, 왼쪽 갓길의 붉은 칠.
 *  앞의 셋은 이음매에서 35m(ease 를 70 넘게 적은 이음매는 그 절반) 안에서 앞뒤 토막의 가운데 값으로 옮겨 가, 길 색이 칼로 자른 듯 바뀌지 않는다. cut 을 적은 이음매는 그대로 끊는다 */
export function wearAt(def: SectionDef, s: number): [number, number, number, number] {
  const P = def.paths, i = P && def.asphalt ? P.findIndex((q) => s >= q.from && s < q.to) : -1; if (i < 0) return [1, 0, 0, 0];
  const level = (q: PathDef) => { const a = q.asphalt ?? def.asphalt!; return a === 'old' && def.hangang ? HAN_OLD : TONES[a]; };
  const of = (q: PathDef) => [Math.log(level(q) * (q.shade ?? 1)), q.faint ? 1 : 0, q.pale ? 1 : 0], flat = (q: PathDef) => (q.han ? q.han.base === 'asphalt' : !OWN.has(q.tone ?? '')) && q.look !== 'plaza', me = P![i], mine = of(me), v = [...mine];
  if (flat(me)) for (const [q, d, cut] of [[P![i - 1], s - me.from, me.cut], [P![i + 1], me.to - s, P![i + 1]?.cut]] as const) {
    const R = Math.min(Math.max(35, ((q === P![i - 1] ? me : q)?.ease ?? 0) / 2), (me.to - me.from) / 2); if (!q || cut || !flat(q) || d >= R || Math.abs(q === P![i - 1] ? me.from - q.to : q.from - me.to) > 1) continue;
    const u = d / R, w = 0.5 * (1 - u * u * (3 - 2 * u)); of(q).forEach((x, k) => { v[k] += (x - mine[k]) * w; });
  }
  return [Math.exp(v[0]) / level(me), v[1], v[2], me.redL ? 1 : 0];
}
/** 옆 바닥 도형에 낡은 정도를 붙인다. 켜지 않은 구간은 그대로 둔다 */
export function sideLook(g: THREE.BufferGeometry, def: SectionDef, s: number | ((i: number) => number)) {
  if (!def.asphalt) return g; const n = g.attributes.position.count, at = typeof s === 'number' ? () => s : s;
  g.setAttribute('lk', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => aged(0, sideAge(def, at(i)))), 1)); return sideTone(g, def, at);
}
/** 옆 바닥의 밝기도 같은 자리 자전거길을 따라 이음매에서 옮겨 간다. 낡은 정도를 따로 적은 자리는 잇지 않는다 */
export function sideTone(g: THREE.BufferGeometry, def: SectionDef, at: (i: number) => number) {
  if (!def.asphalt) return g; const n = g.attributes.position.count, tn = new Float32Array(n * 4); let last = NaN, v = 1;
  for (let i = 0; i < n; i++) { const q = at(i); if (q !== last) { last = q; v = def.asphaltSides?.some((x) => q >= x[0] && q < x[1]) ? 1 : wearAt(def, q)[0]; } tn[i * 4] = v; }
  g.setAttribute('tn', new THREE.BufferAttribute(tn, 4)); return g;
}

/** pavingMaterial 의 바탕을 바꾼다. 여러 노면 그림이 mix(a, a2, 0.35) 를 바탕으로 쓰므로 a2 를 되짚어 정한다. 붉은 길과 초록 길은 a 만 써서 그대로다.
 *  han 은 한강의 노면 번호(20 이상, trail.ts)에서 회색 자리만 바꾼다는 뜻이고 색은 tar_ 로 넘긴다. 낡은 길은 노출이 넘친 참고 자료라 옆 콘크리트 보행로에 견준 밝기(약 0.7배)로 맞추고, 참고 자료에 없는 네모난 땜질은 뺀다.
 *  cement 는 콘크리트와 흙빛 노면의 번호, tints 는 그 뒤에 곱해지는 색(번호가 from 이상일 때)을 되돌리는 값 */
export const asphaltGlsl = (cement: number[], tints: { from: number; tint: string }[] = [], lite = false, han = false) => /* glsl */ `
      vec3 tar_ = vec3(0.0);
      #ifdef ASPHALT
      { int l_ = int(vL + 0.5); float age_ = floor(fract(vL + 0.02) * 10.0); if (age_ < 0.5 || age_ > 4.5) age_ = float(ASPHALT); float even_ = step(3.5, age_); if (even_ > 0.5) age_ = 2.0;
        if (!(${cement.map((n) => `l_ == ${n}`).join(' || ') || 'false'})${han ? ' && (l_ < 20 || l_ >= 2000 || (p.x < -hwid ? ((l_ - 20) / 32) % 8 : (l_ - 20) % 8) == 0)' : ''}) {
          float close_ = 1.0 - smoothstep(16.0, 70.0, away), fresh_ = step(age_, 1.5), old_ = step(2.5, age_); vec2 h_;
          vec3 g1 = texture2D(uGrain, p * 1.25).rgb, g3 = ${lite ? 'vec3(0.5, 0.0, 0.0)' : 'texture2D(uGrain, p.yx * 0.277 + 0.2 + (nf.rg - 0.5) * 0.10 + (nz.gb - 0.5) * 0.16).rgb'};
          // 넓은 얼룩과 바퀴가 지나 닳은 줄
          float wear_ = smoothstep(0.55, 0.0, abs(abs(p.x) - (hwid > 1.8 ? hwid * 0.5 : 0.75))), tone_ = (fresh_ > 0.5 ? ${TONES.fresh.toFixed(3)} : old_ > 0.5 ? ${(han ? HAN_OLD : TONES.old).toFixed(3)} : ${TONES.used.toFixed(3)}) * (0.86 + 0.28 * nf.b) * (1.0 + (old_ > 0.5 ? 0.06 : 0.10) * wear_); if (vTn.x > 0.0) tone_ *= vTn.x;
          float rough_ = fresh_ > 0.5 ? 1.3 : old_ > 0.5 ? 1.25 : 1.35;
          // 잘라 내고 다시 메운 네모난 자국
          vec2 c_ = vec2(step(0.0, p.x), floor(p.y / 23.0)); h_ = fract(sin(vec2(dot(c_, vec2(127.1, 311.7)), dot(c_, vec2(269.5, 183.3)))) * 43758.5); vec2 h2_ = fract(h_ * 57.31 + 0.17);
          vec2 q_ = abs(vec2(abs(p.x) - 0.7 - h2_.x * max(hwid - 2.0, 0.3), mod(p.y, 23.0) - 6.0 - h_.y * 11.0)) - vec2(0.35 + 0.5 * h2_.y, 0.8 + 3.8 * h2_.x); float in_ = max(q_.x, q_.y), patch_ = step(h_.x, ${han ? '-1.0' : 'old_ > 0.5 ? 0.4 : 0.2'}) * (1.0 - fresh_) * (1.0 - even_) * step(vP.z, 49.0);
          #ifdef NOPATCH
          patch_ = 0.0;
          #endif
          tone_ = mix(tone_, 0.098, patch_ * smoothstep(0.01, -0.01, in_)); rough_ = mix(rough_, 1.5, patch_ * step(in_, 0.0));
          float dark_ = patch_ * band(in_, 0.012) * 0.55;
          float long_ = ${han ? 'step(0.35, fract(fract(vL + 0.01) * 10.0))' : '1.0'};
          #ifdef NOPATCH
          long_ = step(0.35, fract(fract(vL + 0.01) * 10.0)); // noPatch 를 켠 노선은 PathDef.crack 을 적은 토막만
          #endif
          // 길이로 길게 간 금(PathDef.crack 을 적은 토막만), 가로지르는 금, 그물 금
          vec3 n1_ = texture2D(uNoise, vec2(0.37, p.y * 0.0061)).rgb; float wob_ = (n1_.g - 0.5) * 0.7 + ${lite ? '0.0' : '(texture2D(uNoise, vec2(0.23, p.y * 0.23)).r - 0.5) * 0.2'}, some_ = smoothstep(0.44, 0.50, n1_.r + old_ * 0.06);
          dark_ = max(dark_, band(p.x - 0.45 * (hwid > 1.8 ? 2.0 : 0.6) - wob_, 0.011) * some_ * 0.8 * long_);
${lite ? '' : `          float row_ = floor(p.y / 13.0), at_ = 13.0 * fract(sin(row_ * 91.7) * 437.5); dark_ = max(dark_, band(mod(p.y, 13.0) - at_ - (texture2D(uNoise, vec2(p.x * 0.3, row_ * 0.37)).g - 0.5) * 1.2, 0.009) * step(fract(row_ * 0.618), 0.5 + 0.3 * old_) * 0.75);
          dark_ = max(dark_, g3.g * smoothstep(0.61 - 0.07 * old_, 0.70 - 0.07 * old_, nz.b * 0.7 + nf.g * 0.3) * 0.55 * close_);`}
          dark_ *= 1.0 - 0.85 * fresh_;
          vec3 A_ = tone_ * (1.0 + ((g1.r - 0.5) + 0.3 * (g3.r - 0.5)) * rough_) * (1.0 - dark_) * (fresh_ > 0.5 ? vec3(1.0) : ${han ? 'old_ > 0.5 ? vec3(1.03, 1.0, 0.94) : ' : ''}vec3(1.012, 1.0, 0.965));
          tar_ = A_; pb *= 0.4;
          vec3 t_ = l_ == 0 || l_ == 7${han ? ' || l_ >= 2000' : ''} ? vec3(0.99, 0.965, 0.93) * mix(0.72, 0.92, bike)
            #ifdef COOL
            * vec3(0.86, 0.94, 1.06)
            #endif
            : vec3(0.85, 0.83, 0.80);
          ${tints.map((q) => `if (l_ >= ${q.from}) t_ = ${q.tint};`).join(' ')}
          a2 = (A_ / t_ - 0.65 * a) / 0.35;
        } }
      #endif`;

/** 콘크리트 농로: 알갱이 대신 빗자루로 쓴 가로결, 6m 마다 또렷한 줄눈, 판마다 조금씩 다른 밝기. 색은 남한강 55번의 화소에 맞췄다 */
export const cementGlsl = (cement: number[]) => (cement.length ? /* glsl */ `
      #ifdef ASPHALT
      if (${cement.map((n) => `look == ${n}`).join(' || ')}) {
        float broom_ = texture2D(uNoise, vec2(p.x * 0.07, p.y * 6.3)).g - 0.5, slab_ = fract(sin(floor((p.y + 3.0) / 6.0) * 47.3) * 91.7) - 0.5, seam_ = mod(p.y, 6.0) - 3.0;
        col *= vec3(0.86, 0.80, 0.70) * (1.0 + 0.3 * broom_ * (1.0 - smoothstep(8.0, 30.0, away)) + 0.1 * slab_ + 0.14 * (nf.b - 0.5) - 0.12 * smoothstep(0.3, 0.0, abs(seam_))) * (1.0 - 0.6 * band(seam_, 0.013));
      }
      #endif` : '');
