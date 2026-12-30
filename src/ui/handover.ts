import './handover.css';
import type { Handover } from '../core/handover';
import { el, put } from './format';

/** "다음: 한강 자전거길" 과 남은 초, 멈추기와 바로 가기 */
export class HandoverPanel {
  private readonly root = el('section');
  private readonly name = el('h2'); private readonly wait = el('p'); private readonly fill = el('i');
  private readonly go = el('button', 'go', '바로 가기');
  constructor(host: HTMLElement, ev: { stop(): void; go(): void }) {
    const bar = el('div', 'left'), row = el('div'), stop = el('button', '', '여기서 멈추기');
    this.root.id = 'next'; this.root.hidden = true; this.root.setAttribute('aria-label', '다음 노선'); this.name.setAttribute('role', 'status');
    stop.type = this.go.type = 'button'; stop.addEventListener('click', () => ev.stop()); this.go.addEventListener('click', () => ev.go());
    bar.append(this.fill); row.append(stop, this.go); this.root.append(this.name, this.wait, bar, row); host.append(this.root);
  }
  show(name: string) { this.root.hidden = false; put(this.name, `다음: ${name}`); this.go.focus({ preventScroll: true }); }
  draw(h: Handover) { put(this.wait, `${h.left}초 뒤에 이어 달립니다`); this.fill.style.transform = `scaleX(${h.share.toFixed(3)})`; }
  hide() { if (this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); this.root.hidden = true; }
}
