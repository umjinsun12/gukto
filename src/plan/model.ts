/**
 * 주행 시간 계산. 화면을 모르는 순수 함수만 둔다. 가정은 README '계산식과 가정'과 같아야 한다.
 *
 * 평지에서 v0로 달릴 때 필요한 힘을 구하고, 같은 사람이 경사에서 낼 수 있는 속도를 거꾸로 푼다.
 *   P = v · (m·g·(Crr + 경사) + ½·ρ·CdA·v²)
 */
export const MODEL = {
  /** 사람 + 자전거 + 짐(kg) */
  mass: 90,
  crr: 0.008,
  cda: 0.45,
  rho: 1.2,
  g: 9.81,
  /** 오르막에서 더 쓰는 힘. 경사 3%부터 평지의 1.4배 */
  climbEffort: 1.4,
  climbEffortFrom: 0.03,
  /** 이보다 느려지면 내려서 끄는 것으로 본다(km/h) */
  walkKmh: 4,
  /** 내리막은 평지 속도의 1.4배와 35km/h 가운데 작은 값까지만 */
  downhillRatio: 1.4,
  downhillKmh: 35,
} as const;

/** 경사(0.05 = 5%)에서의 속도(km/h). flatKmh는 바람 없는 평지 속도. */
export function speedOnGrade(flatKmh: number, grade: number): number {
  const m = MODEL, v0 = flatKmh / 3.6, w = m.mass * m.g, air = 0.5 * m.rho * m.cda;
  const effort = 1 + (m.climbEffort - 1) * Math.min(1, Math.max(0, grade / m.climbEffortFrom));
  const power = v0 * (w * m.crr + air * v0 * v0) * effort, a = w * (m.crr + grade);
  let lo = 0, hi = 40;
  for (let i = 0; i < 40; i++) {
    const v = (lo + hi) / 2;
    if (v * (a + air * v * v) < power) lo = v; else hi = v;
  }
  const kmh = lo * 3.6;
  if (grade < 0) return Math.min(kmh, Math.max(flatKmh, Math.min(flatKmh * m.downhillRatio, m.downhillKmh)));
  return Math.min(flatKmh, Math.max(kmh, Math.min(m.walkKmh, flatKmh)));
}

/** 고도 목록(간격 일정)에서 만든 시간표. 거리 ↔ 시간을 정확히 오간다. */
export class Timetable {
  /** 번호 i까지 걸린 시간(초). 항상 노선 시작점 기준으로 쌓는다. */
  private readonly t: Float64Array;
  readonly length: number;

  /** dir -1이면 거꾸로 달릴 때의 경사를 쓴다. */
  constructor(readonly ele: ArrayLike<number>, readonly step: number, readonly flatKmh: number, readonly dir: 1 | -1 = 1, length?: number) {
    this.length = length ?? (ele.length - 1) * step;
    this.t = new Float64Array(ele.length);
    for (let i = 1; i < ele.length; i++) {
      const grade = ((ele[i] - ele[i - 1]) / step) * dir;
      this.t[i] = this.t[i - 1] + step / (speedOnGrade(flatKmh, grade) / 3.6);
    }
  }

  private clampS(s: number) { return Math.min(this.length, Math.max(0, s)); }
  /** 노선 시작점에서 s까지의 시간(초) */
  timeAt(s: number) {
    const x = this.clampS(s) / this.step, i = Math.min(this.t.length - 2, Math.floor(x));
    return this.t[i] + (this.t[i + 1] - this.t[i]) * (x - i);
  }
  /** timeAt의 역함수 */
  sAt(time: number) {
    let lo = 0, hi = this.t.length - 1;
    if (time <= 0) return 0;
    if (time >= this.t[hi]) return this.length;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.t[m] <= time) lo = m; else hi = m; }
    return this.clampS((lo + (time - this.t[lo]) / (this.t[hi] - this.t[lo])) * this.step);
  }
  /** 두 지점 사이 주행 시간(초) */
  between(a: number, b: number) { return Math.abs(this.timeAt(b) - this.timeAt(a)); }
  /** a에서 진행 방향으로 sec초 달린 뒤의 위치 */
  advance(a: number, sec: number) { return this.sAt(this.timeAt(a) + sec * this.dir); }
  kmhAt(s: number) {
    const i = Math.min(this.t.length - 2, Math.floor(this.clampS(s) / this.step));
    return (this.step / (this.t[i + 1] - this.t[i])) * 3.6;
  }
  eleAt(s: number) {
    const x = this.clampS(s) / this.step, i = Math.min(this.ele.length - 2, Math.floor(x));
    return this.ele[i] + (this.ele[i + 1] - this.ele[i]) * (x - i);
  }
}

/** 누적 상승(m). h보다 작은 오르내림은 고도 자료의 잡음으로 보고 세지 않는다. */
export function climbGain(ele: ArrayLike<number>, h = 10): number {
  if (!ele.length) return 0;
  let gain = 0, lo = ele[0], hi = ele[0], up = false;
  for (let i = 1; i < ele.length; i++) {
    const v = ele[i];
    if (up) {
      if (v > hi) hi = v;
      else if (hi - v >= h) { gain += hi - lo; up = false; lo = v; }
    } else if (v < lo) lo = v;
    else if (v - lo >= h) { up = true; hi = v; }
  }
  return up ? gain + hi - lo : gain;
}

export interface PlanInput {
  /** 노선 위 위치(m). from > to 이면 부산에서 인천 방향 */
  from: number;
  to: number;
  flatKmh: number;
  /** 쉬는 시간을 뺀 하루 주행 시간(시간) */
  hoursPerDay: number;
  /** 한 시간 달릴 때마다 쉬는 시간(분) */
  restPerHour: number;
  /** 낮 12시를 넘겨 달리는 날 한 번 쉬는 시간(분) */
  lunch: number;
  /** 출발 시각(자정부터 분) */
  depart: number;
  /** 거리 여유(0.05 = 5% 더 멀다고 본다) */
  margin: number;
}

export interface PlanDay {
  index: number;
  from: number;
  to: number;
  /** 여유를 더한 거리(m) */
  distance: number;
  rideSec: number;
  restMin: number;
  /** 도착 시각(그날 자정부터 분). 24시간을 넘을 수 있다 */
  arrive: number;
  gain: number;
}

export interface Plan {
  days: PlanDay[];
  distance: number;
  rideSec: number;
  /** 거리 ÷ 평지 속도 */
  simpleSec: number;
  gain: number;
  /** 그 지점을 지나는 날과 시각 */
  passAt(s: number): { day: number; clock: number } | null;
}

/** 하루 안에서 rideMin분을 달렸을 때 쉬는 시간의 합(분) */
export function restAfter(rideMin: number, i: Pick<PlanInput, 'restPerHour' | 'lunch' | 'depart'>): number {
  const breaks = Math.max(0, Math.ceil(rideMin / 60 - 1e-6) - 1) * i.restPerHour;
  const clock = i.depart + rideMin + breaks;
  return breaks + (i.depart < 720 && clock > 720 + 1e-6 ? i.lunch : 0);
}

export function makePlan(ele: ArrayLike<number>, step: number, length: number, input: PlanInput): Plan {
  const dir = input.to >= input.from ? 1 : -1, k = 1 + input.margin;
  const table = new Timetable(ele, step, input.flatKmh, dir, length);
  const t0 = table.timeAt(input.from), total = table.between(input.from, input.to) * k, budget = Math.max(0.25, input.hoursPerDay) * 3600;
  const place = (sec: number) => table.sAt(t0 + (sec / k) * dir);
  const slice = (a: number, b: number) => {
    const out = [table.eleAt(a)];
    for (let s = a; (b - s) * dir > step; ) { s += step * dir; out.push(table.eleAt(s)); }
    out.push(table.eleAt(b));
    return out;
  };
  const days: PlanDay[] = [];
  for (let done = 0; done < total - 0.5; ) {
    const ride = Math.min(budget, total - done), from = days.length ? days[days.length - 1].to : input.from;
    const to = done + ride >= total - 0.5 ? input.to : place(done + ride), restMin = restAfter(ride / 60, input);
    days.push({ index: days.length, from, to, distance: Math.abs(to - from) * k, rideSec: ride, restMin, arrive: input.depart + ride / 60 + restMin, gain: climbGain(slice(from, to)) });
    done += ride;
  }
  const distance = Math.abs(input.to - input.from) * k;
  return {
    days, distance, rideSec: total, simpleSec: distance / (input.flatKmh / 3.6), gain: climbGain(slice(input.from, input.to)),
    passAt(s) {
      if ((s - input.from) * dir < -0.5 || (input.to - s) * dir < -0.5 || !days.length) return null;
      const sec = table.between(input.from, s) * k, day = Math.min(days.length - 1, Math.max(0, Math.ceil(sec / budget - 1e-9) - 1));
      const min = (sec - day * budget) / 60;
      return { day, clock: input.depart + min + restAfter(min, input) };
    },
  };
}

/** 해 뜨고 지는 시각(한국 표준시, 자정부터 분). 간이식이라 몇 분 차이가 날 수 있다. */
export function sunTimes(date: Date, lat = 36.6, lon = 127.8): { rise: number; set: number } {
  const start = Date.UTC(date.getFullYear(), 0, 0), day = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 864e5;
  const g = ((2 * Math.PI) / 365) * (day - 1), rad = Math.PI / 180;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const h = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
  const noon = 720 - 4 * lon - eq + 540;
  return { rise: noon - 4 * h, set: noon + 4 * h };
}

export const hm = (min: number) => {
  const m = Math.round(min), d = Math.floor(m / 1440), r = ((m % 1440) + 1440) % 1440;
  return `${d > 0 ? '다음 날 ' : ''}${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
};
export const dur = (sec: number) => {
  const m = Math.round(sec / 60), h = Math.floor(m / 60);
  return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`;
};
