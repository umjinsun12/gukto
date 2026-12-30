// 시작 화면의 지도에서 글, 노선, 단추가 서로 겹치지 않는지 잰다: URL=http://localhost:4173 node scripts/check-map-fit.mjs <출력 폴더> [크기 ...]
// 한반도 전체와 여섯 노선을 휴대전화 세로와 가로에서 본다. 이름은 제 점이 가장 가까워야 하고, 이름을 숨긴 점도 눌러 고를 수 있어야 한다
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [out = '/tmp/check-map-fit', ...only] = process.argv.slice(2), url = process.env.URL ?? 'http://localhost:4173'; mkdirSync(out, { recursive: true });
const SIZES = ['360x640', '360x780', '412x915', '640x360', '780x360', '915x412'].filter((s) => !only.length || only.includes(s)), ROUTES = ['', 'ara', 'hangang', 'namhangang', 'saejae', 'nakdong-hagudduk', 'bukhangang'];
const b = await chromium.launch({ channel: 'chrome' }); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', m); };
const measure = () => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, on = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; };
  const range = (e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), z = parseFloat(getComputedStyle(e).fontSize), n = Math.max(1, Math.round(r.height / (z * 1.5))), cut = Math.max(0, r.height / n - z) / 2; return { x: r.x, y: r.y + cut, w: r.width, h: r.height - cut * 2 }; }; // 글꼴의 줄 칸은 글자보다 크다. 글자 크기만큼만 본다
  const pane = box(document.querySelector('.m-map svg')), words = [...document.querySelectorAll('.m-stage h1, .m-hint, .m-by, .m-now small, .m-now b, .m-now span, .m-detail h2, .m-back, .m-detail .m-ends, .m-list h2, .m-routes b, .m-routes em, .m-routes .m-km, .m-routes .m-ends, .m-routes .m-sub')].filter(on).map((e) => ({ t: e.textContent, ...range(e) }));
  const names = [...document.querySelectorAll('.m-map .name')].map((g) => ({ t: g.querySelector('text').textContent, ...box(g.querySelector('.soon rect') ? g.querySelector('text') : g.querySelector('rect')) })), spots = [...document.querySelectorAll('.m-map text[data-of]')].map((e) => ({ t: e.textContent, of: +e.dataset.of, cls: e.getAttribute('class'), ...range(e) }));
  const buttons = [...document.querySelectorAll('.m-whole, .m-zoom button, #start')].filter(on).map((e) => ({ t: e.textContent, ...box(e) })), hit = (a, c, m = 0) => a.x + m < c.x + c.w && c.x + m < a.x + a.w && a.y + m < c.y + c.h && c.y + m < a.y + a.h;
  const all = [...words, ...names, ...spots], out = []; const inside = (q) => q.x >= -0.5 && q.y >= -0.5 && q.x + q.w <= innerWidth + 0.5;
  for (const [i, a] of all.entries()) { if (!inside(a)) out.push(`화면 밖: ${a.t}`); for (const c of all.slice(i + 1)) if (hit(a, c, 1)) out.push(`글끼리: ${a.t} / ${c.t}`); for (const c of buttons) if (hit(a, c, 1)) out.push(`글과 단추: ${a.t} / ${c.t}`); }
  const pts = []; for (const l of document.querySelectorAll('.m-map .line')) { const m = l.getScreenCTM(), L = l.getTotalLength(), n = Math.ceil((L * m.a) / 2), half = parseFloat(getComputedStyle(l).strokeWidth) / 2; if (n > 60000) continue; for (let i = 0; i <= n; i++) { const p = l.getPointAtLength((L * i) / n), x = p.x * m.a + m.e, y = p.y * m.d + m.f; if (x > pane.x && y > pane.y && x < pane.x + pane.w && y < pane.y + pane.h) pts.push([x, y, half]); } }
  // 글자 칸은 위아래 여백이 있어 2px 안쪽만 본다. 흰 바탕이 있는 전체 지도의 이름표는 바탕 전체를 본다
  for (const a of [...words, ...names, ...spots]) if (pts.some(([x, y, r]) => x > a.x - r + 2 && x < a.x + a.w + r - 2 && y > a.y - r + 3 && y < a.y + a.h + r - 3)) out.push(`글과 노선: ${a.t}`);
  for (const c of buttons) if (pts.some(([x, y]) => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h)) out.push(`단추와 노선: ${c.t}`);
  const dots = [...document.querySelectorAll('.m-map .spot')].map((e) => { const r = box(e); return { s: +e.dataset.s, x: r.x + r.w / 2, y: r.y + r.h / 2 }; }), far = (a, d) => Math.hypot(Math.max(a.x - d.x, 0, d.x - a.x - a.w), Math.max(a.y - d.y, 0, d.y - a.y - a.h));
  for (const a of spots.filter((q) => q.cls !== 'pick')) { const own = dots.find((d) => d.s === a.of), best = dots.reduce((p, d) => (far(a, d) < far(a, p) ? d : p)); if (own && best !== own && far(a, best) < far(a, own) - 0.5) out.push(`이름이 남의 점에 더 가까움: ${a.t}`); }
  for (const d of dots) for (const c of buttons) if (d.x > c.x && d.x < c.x + c.w && d.y > c.y && d.y < c.y + c.h) out.push(`단추에 가린 점: ${d.s}`);
  const st = document.querySelector('#start')?.getBoundingClientRect(); if (st && st.bottom > innerHeight + 0.5) out.push(`달리기 시작이 첫 화면 밖(${st.bottom.toFixed(0)} > ${innerHeight})`);
  return { out, names: spots.length, dots, pick: spots.find((q) => q.cls === 'pick')?.t, pane };
};
await Promise.all(SIZES.map(async (size) => {
  const [w, h] = size.split('x').map(Number), ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  for (const r of ROUTES) {
    await p.goto(`${url}/${r ? `?route=${r}` : ''}`); await p.waitForSelector(r ? '.m-map .spot' : '.m-map .name'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); const what = `[${size}] ${r || '한반도 전체'}`;
    const m = await p.evaluate(measure); await p.screenshot({ path: `${out}/${size}-${r || 'korea'}.png` }); ok(!m.out.length, `${what}: 겹침 ${m.out.length}${m.out.length ? ` ${m.out.join(' | ')}` : ''}${r ? `, 점 ${m.dots.length} 이름 ${m.names}, 고른 곳 ${m.pick ?? '없음'}` : ''}`);
    if (!r) continue;
    // 점을 하나씩 눌러 본다. 이름을 숨긴 점도 골라져야 한다
    const miss = []; let last = { x: -99, y: -99 }; for (const d of m.dots.filter((q) => q.x > 0 && q.x < w)) { if (Math.hypot(d.x - last.x, d.y - last.y) < 60) await p.waitForTimeout(400); /* 곧바로 곁을 누르면 두 번 누르기로 읽힌다 */ last = d; await p.touchscreen.tap(d.x, d.y); await p.waitForFunction((t) => document.querySelector('.m-now span').textContent === t, `${(d.s / 1000).toFixed(1)}km`, { timeout: 1500 }).catch(() => {}); const km = await p.evaluate(() => document.querySelector('.m-now span').textContent); if (km !== `${(d.s / 1000).toFixed(1)}km`) miss.push(`${d.s}→${km}`); const q = await p.evaluate(measure); if (!q.pick) miss.push(`${d.s} 고른 이름 없음`); if (q.out.length) miss.push(`${d.s} 고른 뒤 ${q.out.join(' | ')}`); }
    ok(!miss.length, `${what}: 점 ${m.dots.length}개를 눌러 고름${miss.length ? ` 실패: ${miss.join(' // ')}` : ''}`);
    // 확대하면 이름이 다 나온다
    const seen = new Set(); await p.evaluate(() => document.querySelector('.m-starts').setAttribute('open', '')); for (let i = 0; i < 6; i++) await p.evaluate(() => document.querySelector('.m-zoom button:not(:disabled)')?.click());
    for (const d of m.dots) { await p.evaluate((s) => document.querySelector(`.m-starts input[value="${s}"]`).click(), d.s); await p.waitForFunction((s) => document.querySelector('.m-map text.pick')?.dataset.of === String(s), d.s, { timeout: 3000 }).catch(() => {}); for (const s of await p.evaluate(() => [...document.querySelectorAll('.m-map text[data-of]')].map((e) => +e.dataset.of))) seen.add(s); }
    ok(m.dots.every((d) => seen.has(d.s)), `${what}: 확대하면 이름 ${seen.size}개가 모두 나옴`);
  }
  ok(!errs.length, `[${size}] 콘솔 오류 ${errs.length} ${errs.slice(0, 2)}`); await ctx.close();
}));
await b.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
