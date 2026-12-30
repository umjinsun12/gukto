/** 마지막으로 누르거나 굴린 때. 시작 화면에서 미리 짓는 동안 손이 닿으면 잠깐 물러난다 */
let touched = -1e9;
if (typeof addEventListener === 'function') for (const e of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown', 'scroll']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true });

/** 화면과 손놀림이 먼저 지나가게 하고 바로 잇는다. setTimeout 은 겹쳐 부르면 4ms 씩 논다 */
let port: MessagePort | null = null; const queue: (() => void)[] = [];
function soon(r: () => void) { if (!port) { const c = new MessageChannel(); c.port1.onmessage = () => queue.shift()?.(); port = c.port2; } queue.push(r); port.postMessage(0); }

/** 화면과 손놀림을 먼저 보내고 잇는다. 화면이 없는 시험에서는 쉬지 않는다 */
export const breathe = () => (typeof document === 'undefined' ? Promise.resolve() : new Promise<void>((r) => soon(r)));

/** 다음 화면이 그려진 뒤에 잇는다. 창이 가려지면 화면이 오지 않으므로 기다리던 것을 풀고, 가려진 동안에는 화면을 기다리지 않는다 */
const held = new Set<() => void>();
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) for (const go of [...held]) go(); });
function nextFrame(r: () => void) {
  if (document.hidden) return soon(r);
  const id = requestAnimationFrame(() => { held.delete(go); setTimeout(r, 0); }), go = () => { held.delete(go); cancelAnimationFrame(id); soon(r); }; held.add(go);
}

/** 무거운 일을 잘게 나눈다. budget(ms)만큼 일하면 화면에 한 번 양보한다.
 *  처음 불러올 때는 크게, 달리는 중에 다음 조각을 만들 때는 작게 잡는다. */
export class Pace {
  private t0 = performance.now();
  /** 취소되면 다음 쉬는 자리에서 멈춘다 */
  cancelled = false;
  /** 0~1. 얼마나 지었는가와 지금 하는 일(기다리는 막대에 보인다) */
  done = 0; text = '';
  private from = 0; private to = 0; private within: (() => number) | null = null;
  /** idle: 시작 화면에서 미리 짓는 일. 손이 닿은 뒤 0.3초 동안은 달리는 중처럼 잘게 나눈다 */
  constructor(public budget = 60, private idle = false) {}
  /** 새 단계. from~to 는 전체에서 차지하는 자리, within 은 단계 안에서 스스로 재는 몫(받은 파일 수) */
  stage(from: number, to: number, text: string, within: (() => number) | null = null) { this.done = this.from = from; this.to = to; this.text = text; this.within = within; }
  /** 이 단계의 f(0~1)만큼 마쳤다. 반복문이 여럿이면 a~b 로 나눠 쓴다 */
  part(f: number, a = 0, b = 1) { this.done = Math.max(this.done, this.from + (this.to - this.from) * (a + (b - a) * Math.max(0, Math.min(1, f)))); }
  /** 막대가 읽는 값 */
  read() { if (this.within) this.part(this.within()); return this.done; }
  /** 기다리는 사람이 생겼다. 쉬는 틈을 줄인다 */
  hurry() { this.budget = 40; this.idle = false; }
  /** 한 프레임에 조금씩만 해야 하는가 */
  get fine() { return this.budget < 20 || this.gentle; }
  private get gentle() { return this.idle && performance.now() - touched < 300; }
  /** 양보할 때가 되었는가. 짧은 반복문 안에서 싸게 물어본다 */
  get due() { const t = performance.now() - this.t0; return t > this.budget || (t > 6 && this.gentle); }
  async rest(force = false) {
    if (this.cancelled) throw new Cancelled();
    if (!force && !this.due) return;
    await new Promise<void>((r) => { if (this.fine) nextFrame(r); else soon(r); });
    if (this.cancelled) throw new Cancelled();
    this.t0 = performance.now();
  }
}
export class Cancelled extends Error { constructor() { super('cancelled'); } }
