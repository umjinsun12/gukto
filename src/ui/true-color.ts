/** 삼성 인터넷의 '웹 콘텐츠에 어두운 화면 모드 강제 적용' 은 CSS 로 칠한 색을 바꾼다. 문서에 적힌 대로 color-scheme 을 알려도 설정에 따라 바꾸고, 바꿨는지 알아낼 방법도 없다.
 *  캔버스에 그린 것은 그대로 두므로(작은 지도), 달리는 화면의 단추와 표시는 바탕과 글자를 함께 캔버스에 옮겨 그린다. 한쪽만 바뀌어 글자가 안 읽히는 일이 없다.
 *  다른 브라우저에서는 아무 일도 하지 않는다 */
export const RECOLORS = /SamsungBrowser/i.test(navigator.userAgent);
if (RECOLORS) document.documentElement.classList.add('recolors');
const PAD = 12, px = (v: string) => parseFloat(v) || 0;

function draw(g: CanvasRenderingContext2D, e: Element, x0: number, y0: number) {
  const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || s.display === 'none' || s.visibility === 'hidden') return;
  const x = r.left - x0, y = r.top - y0, w = r.width, h = r.height;
  if (e instanceof SVGSVGElement) {
    const v = e.viewBox.baseVal; g.save(); g.translate(x, y); g.scale(w / v.width, h / v.height);
    for (const p of e.querySelectorAll('path')) { const c = getComputedStyle(p), d = new Path2D(p.getAttribute('d')!); if (c.fill !== 'none') { g.fillStyle = c.fill; g.fill(d); } if (c.stroke !== 'none') { g.strokeStyle = c.stroke; g.lineWidth = px(c.strokeWidth); g.lineCap = c.strokeLinecap as CanvasLineCap; g.stroke(d); } }
    g.restore(); return;
  }
  const round = (grow: number) => { const q = s.borderTopLeftRadius, k = Math.min(w / 2, h / 2, q.endsWith('%') ? (px(q) / 100) * w : px(q)); g.beginPath(); g.roundRect(x - grow, y - grow, w + grow * 2, h + grow * 2, Math.max(0, k + (k ? grow : 0))); };
  const ring = s.boxShadow.match(/^(rgba?\([^)]*\)) 0px 0px 0px (\d+)px/); if (ring) { round(px(ring[2])); g.fillStyle = ring[1]; g.fill(); }
  round(0); g.fillStyle = s.backgroundColor; g.fill();
  const side = [[px(s.borderTopWidth), s.borderTopColor], [px(s.borderRightWidth), s.borderRightColor], [px(s.borderBottomWidth), s.borderBottomColor], [px(s.borderLeftWidth), s.borderLeftColor]] as const, [t, rt, b, l] = side;
  if (t[0] && side.every((q) => q[0] === t[0] && q[1] === t[1])) { round(-t[0] / 2); g.strokeStyle = t[1]; g.lineWidth = t[0]; g.stroke(); }
  else if (side.some((q) => q[0])) { g.save(); round(0); g.clip(); for (const [q, a] of [[rt, [x + w - rt[0], y, rt[0], h]], [b, [x, y + h - b[0], w, b[0]]], [l, [x, y, l[0], h]], [t, [x, y, w, t[0]]]] as const) { g.fillStyle = q[1]; g.fillRect(a[0], a[1], a[2], a[3]); } g.restore(); }
  for (const n of e.childNodes) {
    if (n instanceof HTMLCanvasElement) continue; if (n instanceof Element) { draw(g, n, x0, y0); continue; } if (!(n instanceof Text) || !n.data.trim()) continue;
    const range = document.createRange(); range.selectNodeContents(n); const q = range.getBoundingClientRect(); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; g.fillStyle = s.color; g.textBaseline = 'alphabetic';
    const m = g.measureText(n.data); g.fillText(n.data, q.left - x0, q.top - y0 + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
  }
}

/** 이 요소를 정한 색 그대로 보이게 한다. 글과 상태가 바뀌면 다시 그린다. 원래의 글은 투명하게 남아 화면 읽기와 누르기는 그대로다 */
export function trueColor(host: HTMLElement) {
  if (!RECOLORS) return; const c = document.createElement('canvas'), g = c.getContext('2d')!; c.className = 'face'; c.setAttribute('aria-hidden', 'true');
  const paint = () => {
    delete host.dataset.face; const r = host.getBoundingClientRect(); if (!r.width) return; const k = Math.max(2, devicePixelRatio), s = getComputedStyle(host), w = Math.ceil(r.width) + PAD * 2, h = Math.ceil(r.height) + PAD * 2;
    c.width = w * k; c.height = h * k; c.style.cssText = `width:${w}px;height:${h}px;left:${-PAD - px(s.borderLeftWidth)}px;top:${-PAD - px(s.borderTopWidth)}px`; g.setTransform(k, 0, 0, k, 0, 0); draw(g, host, r.left - PAD, r.top - PAD); host.dataset.face = '';
  };
  host.append(c); new MutationObserver(paint).observe(host, { attributes: true, attributeFilter: ['class', 'aria-pressed', 'aria-expanded', 'hidden'], childList: true, characterData: true, subtree: true }); new ResizeObserver(paint).observe(host); void document.fonts?.ready.then(paint);
}
