import { rng, smoothstep } from '../core/math';
import type { TerrainField } from '../core/terrain-field';
import type { SectionDef, TunnelDef } from '../sections/types';
import { ART } from './leaf-art';
import { GLOBES, JOAN, JOAN_IVY } from '../sections/namhangang-gaps';
import { FACE, HOLE, CROWN, NamhangangField, OFF, TubeRoute } from './namhangang-field';

/** 새로 만든 구간의 풀·덤불·나무를 참고 자료처럼 짙게 하는 정도. 0 이면 그대로.
 *  이미 확인받은 능내역~양수역의 노선(soft 점들)에서 120m 까지는 0, 600m 부터 1 이라 두 구간이 만나는 곳에서 색이 튀지 않는다 */
export function shadeOf(def: SectionDef): ((x: number, z: number) => number) | null {
  const at = def.soft; if (!at) return null;
  return (x, z) => { let d = 1e12; for (let i = 0; i < at.length; i += 2) d = Math.min(d, (at[i] - x) ** 2 + (at[i + 1] - z) ** 2); return smoothstep(120, 600, Math.sqrt(d)); };
}
/** 짙게 한 색의 배율(빨강, 초록, 파랑). 73·70·81번 자료의 잎 색에 맞춘 어림 */
export const DEEP = { greens: [0.52, 0.68, 0.62], grass: [0.62, 0.76, 0.7], forest: [0.84, 0.92, 0.86] } as const;
export const deepen = (k: number, to: readonly [number, number, number]): [number, number, number] => [1 + (to[0] - 1) * k, 1 + (to[1] - 1) * k, 1 + (to[2] - 1) * k];

/** 잎 카드 한 장: 자리, 세 축 회전, 크기, 그림 칸, 그늘, 색. greens.ts 의 덤불과 같은 그물로 그린다 */
export type Leaf = [number, number, number, number, number, number, number, number, number, number, number, number, number];
/** 덤불로 만들 수 없는 잎: 터널 입구 벽을 덮은 덩굴과, 옹벽 위에서 늘어진 가지. s 는 묶음을 나눌 노선 거리 */
export function extraLeaves(field: TerrainField): { s: number; o: Leaf }[] {
  const out: { s: number; o: Leaf }[] = [], route = field.route, r = rng(6021), arts = [ART.kudzu2, ART.shrub, ART.shrub];
  const push = (s: number, x: number, y: number, z: number, size: number, ao: number, dim = 1) => { const a = arts[Math.floor(r() * 3)], v = (0.72 + r() * 0.4) * dim; out.push({ s, o: [x, y, z, (r() - 0.5) * 1.3, r() * 40, (r() - 0.5) * 2.2, size, a[0], a[1], ao, v * (0.86 + r() * 0.24), v, v * 0.82] }); };
  if (field instanceof NamhangangField && route instanceof TubeRoute) for (const t of route.tunnels) for (const [s, dir] of [[t.from, -1], [t.to, 1]] as const) {
    if (s < 1 || s > route.length - 1) continue;
    const slab = mouthOf(t, dir).kind === 'slab';
    for (let i = 0; i < 1500; i++) {
      const u = (r() - 0.5) * 2 * (FACE + 4.2), v = r() ** 0.8 * faceTop(u, s), arch = Math.abs(u) < HOLE ? 2.05 + (CROWN - 2.05) * Math.sqrt(1 - (u / HOLE) ** 2) : 0, size = 0.55 + r() * 0.5, rim = slab ? 0 : 0.3 + size * 0.3 - (r() < 0.06 ? 0.3 : 0);
      if (Math.abs(u) < HOLE + rim && v < (arch || 2.05) + rim) continue;
      // 봉안터널 쪽 벽: 네모난 콘크리트 벽이 곧은 윗선까지 드러나 있다(17번). 잎이 벽 끝을 물지 않게 잎 크기만큼 물린다
      if (slab && u > -HOLE - 0.9 - size * 0.42 && u < HOLE + 1.25 + size * 0.42 && v < 5.3 + size * 0.42) continue;
      const p = route.offset(s + dir * (0.16 + r() * 0.35 + Math.max(0, Math.abs(u) - HOLE - 0.8) * 0.12), u + OFF); push(s, p.x, route.at(s).y + v, p.z, size, 0.45 + 0.5 * (v / 6));
    }
    // 벽 위에서 산비탈로 이어지는 자리
    for (let i = 0; i < 1300; i++) { const a = -0.3 + r() ** 1.3 * 15, u = (r() - 0.5) * (HOLE * 2 + 5 + a * 0.8), q = route.offset(s - dir * a, u + OFF), y = route.at(s).y, h = a < 3 ? y + faceTop(u, s) - 0.1 : Math.max(y + faceTop(u, s) - 0.1, field.height(q.x, q.z)); push(s, q.x, h + r() * 0.3, q.z, 0.6 + r() * 0.5 + a * 0.03, 0.75 + r() * 0.2); }
  }
  for (const w of field.data.def.works ?? []) if (w.type === 'drape') for (let s = w.from; s < w.to; s += w.full ? 0.009 : 0.022) {
    // 뭉치마다 늘어진 길이가 다르다. 사이사이 벽이 드러난다
    const n = Math.sin(s * 0.83) * 0.5 + Math.sin(s * 0.31 + 2) * 0.6 + Math.sin(s * 1.9) * 0.22, drop = w.full ? w.drop * Math.min(1, 0.95 + n * 0.12) : w.drop * Math.max(0.06, 0.45 + n * 0.62), e = -Math.sign(w.lat), v = r();
    const p = route.offset(s, w.lat + e * (0.12 + r() * (w.full ? 0.22 : 0.5) * (1 - v * 0.5))), size = w.leaf * (0.7 + r() * 0.6); push(s, p.x, p.y + w.h + 0.35 - v * (drop + 0.35), p.z, size, w.full ? 0.28 + 0.34 * (1 - v) + 0.14 * n : 0.35 + 0.5 * (1 - v), 0.72);
  }
  for (const w of field.data.def.works ?? []) if (w.type === 'ivy') for (let i = 0, n = Math.round((w.h - w.drop) * w.r * (w.square ? 330 : 190)); i < n; i++) {
    const p = route.offset(w.from, w.lat), y = field.height(p.x, p.z), v = r(), a = r() * 6.283, k = w.square ? (w.r * (0.35 + 0.65 * Math.sqrt(r())) * (0.96 + 0.05 * Math.sin(v * 11 + a * 3))) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * 0.9 : w.r * (0.55 + 0.45 * Math.sqrt(r())) * (0.72 + 0.28 * Math.sin(v * 9 + a * 2) + 0.12 * v);
    push(w.from, p.x + Math.cos(a) * k, y + w.drop + v * (w.h - w.drop), p.z + Math.sin(a) * k, 0.3 + r() * 0.16, 0.5 + 0.45 * Math.min(1, k / w.r), w.square ? 0.74 : 0.95);
  }
  // 7.48km 6번 국도 다리의 날개벽: 벽 뒤에서 자라 윗선을 덮고 앞면으로 늘어진 떨기와 덩굴
  const base = field.data.part?.from ?? 0;
  // 31.37~31.41km 바위 사이의 둥글게 깎은 떨기: 공 겉에 잔잎을 붙인다
  if (field.data.def.id === 'namhangang' && GLOBES[0][0] > base && route.length > GLOBES[0][0] - base) for (const [s, lat, R] of GLOBES) {
    const p = route.offset(s - base, lat), y = field.height(p.x, p.z) + 0.3 + R * 0.55;
    for (let i = 0; i < 150; i++) { const v = -0.45 + 1.45 * r(), a = r() * 6.283, c = Math.sqrt(1 - v * v), q = 0.5 + r() * 0.3; out.push({ s: s - base, o: [p.x + Math.cos(a) * c * R * 0.95, y + v * R * 0.95, p.z + Math.sin(a) * c * R * 0.95, (r() - 0.5) * 1.6, r() * 40, (r() - 0.5) * 2.4, 0.2 + r() * 0.1, ART.shrub[0], ART.shrub[1], 0.5 + 0.5 * Math.max(0, v), q * 1.02, q, q * 0.55] }); }
  }
  if (field.data.def.id === 'neungnae-yangsu' && route.length > JOAN.walls[0][0][0] - base) for (const { wall, rise, drop, back, slope } of JOAN_IVY) for (let i = 0, w = JOAN.walls[wall]; i + 1 < w.length; i++) {
    const [a, b] = [w[i], w[i + 1]].map(([s, l, y]) => { const p = route.offset(s - base, l); return { s: s - base, x: p.x, z: p.z, y }; }), L = Math.hypot(b.x - a.x, b.z - a.z); let nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
    const off = (d: number) => Math.abs(route.nearest((a.x + b.x) / 2 + nx * d, (a.z + b.z) / 2 + nz * d, 60)!.lateral); if (off(1) < off(-1)) { nx = -nx; nz = -nz; }
    for (let k = 0; k < L * 95; k++) {
      const t = r(), u = t * L + i * 7, n = 0.5 + 0.3 * Math.sin(u * 0.9 + wall) + 0.2 * Math.sin(u * 2.3 + 1), top = a.y + (b.y - a.y) * t, hang = r() < 0.32, v = r(), d = hang ? -0.08 - r() * 0.22 : r() * back, size = 0.42 + r() * 0.36;
      const y = hang ? top + 0.25 - v * (0.25 + drop * (0.35 + 0.9 * n)) : top - 0.1 + slope * (d / back) + v * rise * (0.35 + n) * Math.min(1, 0.45 + d * 0.5);
      push(a.s + (b.s - a.s) * t, a.x + (b.x - a.x) * t + nx * d, y, a.z + (b.z - a.z) * t + nz * d, size, hang ? 0.4 + 0.4 * (1 - v) : 0.45 + 0.5 * v, 0.72);
    }
  }
  return out;
}

/** 입구의 모양. 참고 자료에 보이는 것은 서쪽(양수 방향으로 들어가는 쪽) 여섯 곳뿐이다: 봉안 17, 용담 46, 부용2 53, 부용1 56, 원복 79, 가곡 84.
 *  부용4·부용3·도곡의 서쪽과 모든 동쪽 입구는 참고 자료에 없어 덩굴에 묻힌 아치 테로 어림했다 */
export function mouthOf(t: TunnelDef, dir: number): { kind: 'slab' | 'ring'; color: string } {
  if (dir < 0 && t.name === '봉안터널') return { kind: 'slab', color: '#83867d' };
  return { kind: 'ring', color: t.name === '용담터널' ? '#6b5d4f' : t.name === '가곡터널' ? '#8d9188' : t.name === '부용2터널' ? '#7b7f7d' : '#67665c' };
}
/** 입구 둘레 흙벽의 꼭대기 높이: 가운데가 높고 양옆으로 비탈져 내려가며 울퉁불퉁하다 */
export const faceTop = (u: number, s: number) => { const a = Math.abs(u); return Math.max(0.4, 5.75 - Math.max(0, a - 3.4) * 0.86 + 0.28 * Math.sin(u * 1.3 + s) + 0.16 * Math.sin(u * 3.1 + s * 2)); };
