export const km = (m: number) => (m < 995 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);
export const clock = (sec: number) => { const t = Math.floor(sec), p = (n: number) => String(n).padStart(2, '0'); return `${Math.floor(t / 3600)}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`; };
export const eta = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`; };
/** 글이 달라졌을 때만 바꾼다 */
export const put = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
