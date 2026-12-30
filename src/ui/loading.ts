export interface Progress { /** 0~1 */ k: number; /** 지금 하는 일 */ text: string }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };

/** 기다리는 막대. 출발, 다음 노선으로 이어 달리기, 먼 지점으로 옮기기가 함께 쓴다.
 *  값은 read 가 돌려주는 실제 진행이다. 시간으로 채우지 않으며 뒤로 가지도 않는다 */
export class LoadBar {
  private readonly root = el('div');
  private readonly title = el('h2');
  private readonly bar = el('div', 'l-bar');
  private readonly fill = el('i');
  private readonly note = el('p');
  private readonly pct = el('b');
  private readonly acts = el('div', 'l-acts');
  private raf = 0;
  private k = 0;
  private back: Element | null = null;

  constructor(host: HTMLElement) {
    const { root, bar } = this, box = el('div', 'l-box'), row = el('div', 'l-row'); root.id = 'load'; root.hidden = true;
    for (const [k, v] of [['role', 'progressbar'], ['aria-valuemin', '0'], ['aria-valuemax', '100'], ['aria-label', '달리기 준비']]) bar.setAttribute(k, v);
    this.title.id = 'load-title'; this.note.setAttribute('role', 'status'); root.tabIndex = -1; bar.append(this.fill); row.append(this.note, this.pct); box.append(this.title, bar, row, this.acts); root.append(box); host.append(root);
  }
  get open() { return !this.root.hidden; }

  show(title: string, read: () => Progress) {
    cancelAnimationFrame(this.raf); if (!this.open) this.back = document.activeElement;
    this.title.textContent = title; this.bar.setAttribute('aria-label', title); this.acts.replaceChildren(); this.root.classList.remove('failed'); this.k = 0; this.fill.style.transition = 'none'; this.draw({ k: 0, text: '준비하는 중' }); void this.fill.offsetWidth; this.fill.style.transition = '';
    this.root.hidden = false; this.root.focus({ preventScroll: true });
    const step = () => { this.draw(read()); this.raf = requestAnimationFrame(step); }; step();
  }
  private draw({ k, text }: Progress) {
    if (k < this.k) return; // 다 지은 조각을 막 건네받은 순간에는 진행이 비어 있다
    this.k = Math.min(1, k); const n = Math.floor(this.k * 100);
    this.fill.style.transform = `scaleX(${this.k.toFixed(4)})`; if (this.note.textContent !== text) this.note.textContent = text;
    if (this.pct.textContent !== `${n}%`) { this.pct.textContent = `${n}%`; this.bar.setAttribute('aria-valuenow', String(n)); this.bar.setAttribute('aria-valuetext', `${n}%, ${text}`); }
  }
  /** 받지 못했다. 무엇이 안 됐는지와 누를 것 */
  fail(why: string, acts: { text: string; run: () => void }[]) {
    cancelAnimationFrame(this.raf); this.root.classList.add('failed'); this.root.hidden = false; this.note.textContent = why;
    this.acts.replaceChildren(...acts.map(({ text, run }) => { const b = el('button', '', text); b.type = 'button'; b.addEventListener('click', () => { this.hide(); run(); }); return b; })); this.acts.querySelector('button')?.focus();
  }
  hide() { cancelAnimationFrame(this.raf); if (!this.open) return; this.root.hidden = true; if (this.back instanceof HTMLElement && this.back.isConnected) this.back.focus({ preventScroll: true }); this.back = null; }
}
