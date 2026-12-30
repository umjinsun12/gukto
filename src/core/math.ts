export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 프레임 속도와 무관한 감쇠 보간 */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** 매번 같은 풍경이 나오도록 쓰는 시드 난수 */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 다시 심을 수 있는 난수. 긴 노선은 자리마다 씨앗을 새로 주어 이웃한 조각에서도 같은 풍경이 나오게 한다 */
export function seeded(first: number) {
  let r = rng(first);
  const f = () => r();
  return Object.assign(f, { seed(a: number, b = 0, c = 0) { r = rng((Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791)) >>> 0); } });
}

export const LAT_M = 110988;
export const lonM = (lat0: number) => 111320 * Math.cos((lat0 * Math.PI) / 180);
export const toGeo = (origin: [number, number], x: number, z: number) => ({ lat: origin[0] - z / LAT_M, lon: origin[1] + x / lonM(origin[0]) });
export const toLocal = (origin: [number, number], lat: number, lon: number): [number, number] =>
  [(lon - origin[1]) * lonM(origin[0]), -(lat - origin[0]) * LAT_M];
