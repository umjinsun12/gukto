import { at } from '../core/at';
import type { PhotoDef } from '../sections/types';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const link = (href: string, text: string) => { const a = el('a', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
const src = (p: PhotoDef) => at(`${import.meta.env.BASE_URL}photos/${p.file}`);

/** 저작자, 날짜, 이용 조건, 원본. 사진을 크게 볼 때와 출처 목록에서 함께 쓴다. */
function credit(p: PhotoDef) {
  const s = el('span', `${p.author}, ${p.date} 촬영, `);
  s.append(link(p.licenseUrl, p.license), ', ', link(p.page, '원본(위키미디어 공용)'));
  return s;
}

/** 지점의 실제 사진 보기 */
export class PhotoViewer {
  private list: PhotoDef[] = [];
  private i = 0;
  private readonly dlg = document.querySelector<HTMLDialogElement>('#dlg-photo')!;
  private readonly q = <T extends HTMLElement>(s: string) => this.dlg.querySelector<T>(s)!;

  constructor() {
    this.q('.prev').addEventListener('click', () => this.show(this.i - 1));
    this.q('.next').addEventListener('click', () => this.show(this.i + 1));
    this.dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') this.show(this.i - 1); if (e.key === 'ArrowRight') this.show(this.i + 1); });
    this.dlg.addEventListener('click', (e) => { if (e.target === this.dlg) this.dlg.close(); });
  }

  /** 안내 카드에 넣을 작은 사진 단추 */
  button(list: PhotoDef[]) {
    const b = el('button', '', 'photo'), img = el('img');
    b.type = 'button';
    Object.assign(img, { src: src(list[0]), alt: '', width: list[0].w, height: list[0].h, decoding: 'async' });
    b.append(img, el('span', list.length > 1 ? `실제 사진 ${list.length}장 보기` : '실제 사진 보기'));
    b.addEventListener('click', () => { this.list = list; this.show(0); this.dlg.showModal(); });
    return b;
  }

  private show(i: number) {
    const n = this.list.length;
    this.i = (i + n) % n;
    const p = this.list[this.i], img = this.q<HTMLImageElement>('img');
    Object.assign(img, { src: src(p), alt: p.title, width: p.w, height: p.h });
    this.q('h2').textContent = p.title;
    this.q('.note').textContent = p.note ?? '';
    this.q('.by').replaceChildren(credit(p));
    this.q('.nav').hidden = n < 2;
    this.q('.count').textContent = `${this.i + 1} / ${n}`;
  }

  static creditList(photos: PhotoDef[]) {
    return photos.map((p) => { const li = el('li', `${p.title}: `); li.append(credit(p)); return li; });
  }
}
