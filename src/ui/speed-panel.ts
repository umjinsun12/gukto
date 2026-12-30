import { TIME_SCALES } from '../core/time-scale';
import { SPEED_RANGE } from '../core/controller';
import { el, put } from './format';
import { trueColor } from './true-color';

export interface SpeedEvents { flatSpeed(kmh: number): void; timeScale(x: number): void; toggleAuto(): void }
const KEY = 'gukto-ride-kmh';
const saved = () => { try { const n = Number(localStorage.getItem(KEY)); if (n >= SPEED_RANGE.min && n <= SPEED_RANGE.max) return Math.round(n); } catch { /* 저장소를 못 쓰면 기본값 */ } return SPEED_RANGE.initial; };

/** 달리면서 바로 누르는 조작: 평지 속도, 자동 주행, 빨리 감기(시간). 값은 노선을 바꿔도 그대로다 */
export class SpeedPanel {
  readonly root = el('div');
  /** 평지 속도(km/h). 다음에 와도 남아 있다 */
  flat = saved();
  scale: number = TIME_SCALES[0];
  private auto = false;
  private readonly flatOut: HTMLOutputElement; private readonly scaleOut: HTMLOutputElement; private readonly scaleBox: HTMLElement; private readonly autoBtn = el('button');
  /** 휴대전화에서 평지 속도와 빨리 감기를 접어 두는 단추. 누르면 펼치고, 손대지 않으면 저절로 접힌다. 컴퓨터에서는 보이지 않는다(phone.css) */
  readonly fold = el('button'); private folding = 0;

  constructor(private readonly ev: SpeedEvents) {
    this.root.id = 'drive';
    const [pace, flatOut] = this.stepper('pace', '평지 속도', '느리게', '빠르게', (d, held) => this.bumpFlat(d, held));
    const [scale, scaleOut] = this.stepper('scale', '빨리 감기', '천천히 감기', '더 빨리 감기', (d) => this.bumpScale(d));
    this.flatOut = flatOut; this.scaleOut = scaleOut; this.scaleBox = scale;
    this.autoBtn.type = 'button'; this.autoBtn.id = 'btn-auto'; this.autoBtn.addEventListener('click', () => { ev.toggleAuto(); this.autoBtn.blur(); });
    this.fold.type = 'button'; this.fold.id = 'btn-speed'; this.fold.append('속도', el('b')); this.fold.addEventListener('click', () => { this.open(!this.isOpen); this.fold.blur(); });
    for (const t of ['pointerdown', 'pointerup', 'focusin', 'keydown']) this.root.addEventListener(t, () => { if (this.isOpen) this.open(true); });
    this.root.append(pace, this.autoBtn, scale, this.fold); this.open(false);
    this.draw(); trueColor(this.autoBtn); trueColor(this.fold);
  }

  get isOpen() { return this.root.classList.contains('open'); }
  open(on: boolean) { clearTimeout(this.folding); this.root.classList.toggle('open', on); this.fold.setAttribute('aria-expanded', String(on)); if (on) this.folding = window.setTimeout(() => this.open(false), 5000); }

  /** 누르면 한 칸, 누르고 있으면 큰 칸으로 이어서 바뀐다 */
  private stepper(id: string, name: string, less: string, more: string, bump: (d: 1 | -1, held: boolean) => void): [HTMLElement, HTMLOutputElement] {
    const box = el('div', 'step'), out = el('output'); box.id = id; box.setAttribute('role', 'group'); box.setAttribute('aria-label', name);
    const mk = (d: 1 | -1, label: string) => {
      const b = el('button', '', d > 0 ? '+' : '−'); b.type = 'button'; b.setAttribute('aria-label', `${name} ${label}`);
      let timer = 0, held = false;
      const stop = () => { clearTimeout(timer); timer = 0; };
      b.addEventListener('pointerdown', () => { held = false; stop(); const again = () => { held = true; bump(d, true); timer = window.setTimeout(again, 320); }; timer = window.setTimeout(again, 480); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('click', (e) => { if (!held) bump(d, false); held = false; if (e.detail) b.blur(); }); // 자판으로 누른 때는 초점을 남긴다
      return b;
    };
    box.append(el('span', '', name), mk(-1, less), out, mk(1, more));
    return [box, out];
  }

  /** 큰 칸은 5의 배수에 맞춘다: 22 → 25 → 30 */
  bumpFlat(d: 1 | -1, big: boolean) {
    const n = big ? 5 : 1, to = d > 0 ? Math.floor(this.flat / n + 1) * n : Math.ceil(this.flat / n - 1) * n;
    this.flat = Math.min(SPEED_RANGE.max, Math.max(SPEED_RANGE.min, to));
    try { localStorage.setItem(KEY, String(this.flat)); } catch { /* 이번에만 쓴다 */ }
    this.ev.flatSpeed(this.flat); this.draw();
  }
  bumpScale(d: number) {
    const i = TIME_SCALES.indexOf(this.scale as (typeof TIME_SCALES)[number]);
    this.scale = TIME_SCALES[Math.min(TIME_SCALES.length - 1, Math.max(0, i + Math.sign(d)))];
    this.ev.timeScale(this.scale); this.draw();
  }
  /** 노선을 새로 열면 고른 값을 그대로 넘긴다 */
  apply() { this.ev.flatSpeed(this.flat); this.ev.timeScale(this.scale); }
  /** 자동 주행과, 화면 밖(점검용)에서 바꾼 배속을 따라간다 */
  sync(auto: boolean, scale: number) { if (auto === this.auto && scale === this.scale) return; this.auto = auto; this.scale = scale; this.draw(); }

  private draw() {
    this.flatOut.textContent = `${this.flat}km/h`; this.scaleOut.textContent = `${this.scale}배`; const fast = this.auto && this.scale > 1; put(this.fold.querySelector('b')!, fast ? `${this.scale}배` : String(this.flat)); this.fold.setAttribute('aria-label', `속도 조작, 평지 속도 ${this.flat}km/h${fast ? `, 빨리 감기 ${this.scale}배` : ''}`);
    put(this.autoBtn, '자동 주행'); this.autoBtn.setAttribute('aria-pressed', String(this.auto));
    this.scaleBox.hidden = !this.auto;
    const ends = (box: Element, lo: boolean, hi: boolean) => { const [a, b] = box.querySelectorAll('button'); a.setAttribute('aria-disabled', String(lo)); b.setAttribute('aria-disabled', String(hi)); };
    ends(this.root.querySelector('#pace')!, this.flat <= SPEED_RANGE.min, this.flat >= SPEED_RANGE.max);
    ends(this.scaleBox, this.scale === TIME_SCALES[0], this.scale === TIME_SCALES[TIME_SCALES.length - 1]);
  }
}
