"""새재 길가에서 네모 상자로 보이던 건물을 참고 자료대로 다시 만든 것. 표(saejae-village.txt, saejae-hills.txt)의 X 줄이 벽 칸의 함수 이름으로 부른다.
바닥꼴과 지붕은 2026-12 에 본 참고 자료, 벽과 창과 층은 2024-09 참고 자료에서 쟀다. 높이는 참고 자료의 각도로 셈한 어림이고, 길에서 보이지 않는 뒷벽도 어림이다. 상호, 글자, 전화번호, 현수막, 차는 넣지 않는다.
모든 함수는 (s, 폭, 길이, 층, 바닥, 묻힌 밑). z(+)가 길을 보는 앞면이고 x 는 앞을 볼 때 오른쪽이다."""
import math, random
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, block, out, sun
from buildings_namhangang import brick
from buildings_namhangang_lots import lid, seams, porthole
from buildings_bukhangang_gapyeong import prism
from buildings_saejae_mid import post, under
from buildings_saejae_river import tri, corr, boards, pitch, door, rail, tuple_dark as dark
from buildings_saejae_village import base, sash
import roofs as R
J = lambda w, l: (('s', w), ('n', w), ('e', l), ('w', l))
G0, G1 = '#3f4d52', '#56676c'
def win(F, a, b, y0, y1, n=2, fr='#dfe0dc', gl=G0, sill=False, deep=.07): F.glaze(a, b, y0, y1, n, [1], fr, gl, bar=.05, deep=deep); sill and F.slab(a - .1, b + .1, y0 - .13, y0 - .03, 0, .1, S, M('#b9b6ad'))
def tiles(F, a, b, y0, y1, c, dx=.6, dy=.3, k=.012, d=.8):
    """네모 판을 붙인 벽: 가는 이음 줄"""
    F.rect(a, b, y0, y1, S, P_(c), k, step=4)
    if F.s.lod < 2 and F.s.fine: [F.rect(a, b, v, v + .02, S, P_(c, d), k + .008, flat=True) for v in [y0 + dy * i for i in range(1, int((y1 - y0 - .05) / dy) + 1)]]; [F.rect(u, u + .02, y0, y1, S, P_(c, d), k + .008, flat=True) for u in [a + dx * i for i in range(1, int((b - a - .05) / dx) + 1)]]
def stone(F, a, b, y0, y1, c, tones, seed=1, per=3.4, top=None, k=.012, rw=(.18, .5), rh=.09):
    """가는 돌을 가로로 쌓은 벽: 바탕에 짙고 옅은 돌이 드문드문. top(a) 는 그 자리의 벽 꼭대기"""
    top or F.rect(a, b, y0, y1, S, P_(c), k, step=4); r = random.Random(seed)
    if F.s.fine and F.s.lod < 2:
        for _ in range(int((b - a) * (y1 - y0) * per)):
            w = r.uniform(*rw); u = r.uniform(a, max(a, b - w)); v = y0 + rh * r.randint(0, max(0, int((y1 - y0) / rh) - 1)); w = min(w, b - u)
            if not top or v + rh < min(top(u), top(u + w)): F.rect(u, u + w, v, v + rh * .86, S, P_(r.choice(tones)), k + .008, flat=True)
def tent(s, x0, xm, x1, d0, d1, y, ym, c, ax='d', o=.35, seed=0, **q):
    """기와 맞배지붕. 처마 밑 판과 박공널까지"""
    R.gable(s, x0 - o, xm, x1 + o, d0 - o, d1 + o, y - .12, ym, c, 'giwa', ax=ax, cc=dark(c, .85), r=.1, end=True, **q); p = (lambda x, h, d: (x, h, d)) if ax == 'd' else (lambda x, h, d: (d, h, x))
    for d in (d0 - o, d1 + o): [s.bar(p(a, y - .22, d), p(xm, ym - .14, d), .07, .22, S, M('#d6d3cb')) for a in (x0 - o, x1 + o)]
def shade(s, x0, x1, z0, z1, y0, y1, c, fr='#8f9698', n=4, foot=0., t=.06, gap=1.2):
    """벽(z0, 높이 y0)에서 앞(z1, 높이 y1)으로 내려온 얇은 차양과 앞 기둥"""
    lid(s, (x0, y1, z1), (x1, y1, z1), (x1, y0, z0), (x0, y0, z0), t, c, fr, dark(c, .75)); [post(s, x0 + .1 + (x1 - x0 - .2) * j / n, z1 - .12, foot, y1 - t, .08, fr) for j in range(n + 1)]; m = max(2, round((x1 - x0) / (gap if s.fine else gap * 4))); [s.bar((x0 + (x1 - x0) * j / m, y1 + .02, z1), (x0 + (x1 - x0) * j / m, y0 + .02, z0), .04, .04, S, M(fr)) for j in range(m + 1)]
def fence(s, P, y, h, c, gap=.13):
    """짙은 나무 난간: 위아래 가로대와 촘촘한 살, 굵은 기둥"""
    for (a, b), (d, e) in zip(P, P[1:]):
        L = math.dist((a, b), (d, e)); q = lambda t, v: (a + (d - a) * t, v, b + (e - b) * t); [s.bar(q(0, v), q(1, v), .07, .09, S, M(c)) for v in (y + h, y + h * .72, y + .12)]; m = max(1, round(L / 1.8)); [s.bar(q(j / m, y), q(j / m, y + h + .06), .1, .1, S, M(dark(c, .9))) for j in range(m + 1)]
        n = max(1, round(L / (gap if s.fine and s.lod < 1 else .5))); [s.bar(q(j / n, y + .14), q(j / n, y + h * .72), .035, .035, S, M(c)) for j in range(n + 1)]
def rack(s, x0, x1, z0, z1, y0, y1, legs=3, foot=None):
    """받침 위 태양광 판"""
    sun(s, x0, x1, z0, z1, y0, y1); C = '#a4aaac'; [s.bar((x0, y0 + (y1 - y0) * t - .1, z0 + (z1 - z0) * t), (x1, y0 + (y1 - y0) * t - .1, z0 + (z1 - z0) * t), .08, .1, S, M(C)) for t in (.08, .92)]
    if foot is not None: [post(s, x0 + .15 + (x1 - x0 - .3) * j / legs, z0 + (z1 - z0) * t, foot, y0 + (y1 - y0) * t - .12, .09, C) for j in range(legs + 1) for t in (.08, .92)]
def rest64(s, w, l, F, y, b):
    """64.16km 왼쪽 휴게소. 짙은 판벽 이층, 이층을 두른 노대와 흰 돌난간, 옅은 서까래가 보이는 넓은 처마, 검은 기와 팔작지붕, 아래층의 굵은 기둥과 유리 앞면"""
    X0, X1, Z0, Z1 = -22.4, 21.6, -11.6, 9.2; D = '#454a4d'; K = '#2f3436'; W = '#c9cbc7'; e = y + 7.6; f = block(s, X0, X1, Z0, Z1, b, e, S, P_(D)); L = {'n': X1 - X0, 's': X1 - X0, 'e': Z1 - Z0, 'w': Z1 - Z0}; base(s, f, X1 - X0, Z1 - Z0, y, y - b, '#8f8d87', .12)
    # 노대: 앞과 오른쪽(길에서 먼저 보이는 옆), 왼쪽은 낮은 평지붕 채
    A0, A1, B1 = -22.4, 25.4, 12.9
    for p, q in (((A0, y + 3.25, Z1), (A1, y + 3.95, B1)), ((X1, y + 3.25, Z0), (A1, y + 3.95, Z1))): s.box(p, q, S, P_('#787d7f'), step=4)
    s.box((A0, y + 3.7, B1), (A1 + .06, y + 3.97, B1 + .06), S, M(W), step=5); s.box((A1, y + 3.7, Z0), (A1 + .06, y + 3.97, B1), S, M(W), step=5)
    for P, Q in (((A0, B1 - .1), (A1 - .1, B1 - .1)), ((A1 - .1, B1 - .1), (A1 - .1, Z0))):
        T = math.dist(P, Q); q = lambda t: (P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t); m = round(T / 2.6); [s.bar((*q(0)[:1], y + v, q(0)[1]), (q(1)[0], y + v, q(1)[1]), .2, h, S, M(W)) for v, h in ((4.92, .14), (4.08, .16))]
        for j in range(m + 1): a, c = q(j / m); s.box((a - .13, y + 3.95, c - .13), (a + .13, y + 5.12, c + .13), S, M('#d6d7d3'), skip='b', step=4)
        n = round(T / (.26 if s.fine else 1.3)); [s.bar((q(j / n)[0], y + 4.14, q(j / n)[1]), (q(j / n)[0], y + 4.86, q(j / n)[1]), .09, .09, S, M(W)) for j in range(n + 1)]
    # 아래층: 기둥 사이 유리 앞면
    for q, c0, c1, n in (('n', 0., X1 - X0, 11), ('e', 0., Z1 - Z0, 5)):
        G = out(f[q], .02); T = c1 / n; G.rect(0, c1, y, y + 3.25, S, M('#35393b'), 0, step=6)
        for j in range(n): a = T * j + .35; G.glaze(a, a + T - .7, y + (.1 if j % 4 == 2 else .55), y + 2.75, 4 if j % 4 == 2 else 3, [2., .5], '#8b9295', '#4a565a', '#5e6d72', deep=.06)
    [s.box((c - .28, y - .2, B1 - .75), (c + .28, y + 3.25, B1 - .2), S, M(K), skip='tb', step=4) for c in [A0 + .4 + (A1 - A0 - .8) * j / 11 for j in range(12)]]; [s.box((A1 - .75, y - .2, c - .28), (A1 - .2, y + 3.25, c + .28), S, M(K), skip='tb', step=4) for c in (Z0 + .5, -6.4, -1.4, 3.6, 8.3)]
    s.box((X0, b, Z1), (A1 - .1, y + .08, B1 - .1), 'concrete', P_('#a3a09a'), step=4); s.box((X1, b, Z0), (A1 - .1, y + .08, Z1), 'concrete', P_('#a3a09a'), step=4)
    # 이층: 짙은 유리 띠와 검은 기둥, 밝은 풀빛 틀의 창
    for q, c1, n in (('n', X1 - X0, 11), ('e', Z1 - Z0, 5), ('w', Z1 - Z0, 5), ('s', X1 - X0, 11)):
        G = out(f[q], .02); T = c1 / n; [G.slab(T * j - .16 if j else 0, T * j + .16 if j < n else c1, y + 3.95, e, 0, .1, S, M(K)) for j in range(n + 1)]
        for j in range(n): G.rect(T * j + .16, T * (j + 1) - .16, y + 4.1, e - .5, S, M('#2b3235'), 0, flat=True); j % 5 != 4 and win(G, T * j + .55, T * (j + 1) - .55, y + 4.75, y + 6.35, 2, '#7f9a94', '#4c5c60')
        G.slab(0, c1, e - .5, e - .1, 0, .14, S, M('#5c4b40'))
    # 넓은 처마의 서까래
    o = 2.2; E = [(X0 - o, X1 + o + 1., Z1, Z1 + o, 'z'), (X0 - o, X1 + o + 1., Z0, Z0 - o, 'z')]; C = '#cfc7b4'; hi, lo = e + .28, e - .02
    if s.fine and s.lod < 2:
        for a, c, z0, z1, _ in E[:1 if s.lod else 2]: [s.bar((a + .3 + (c - a - .6) * j / 120, hi, z0), (a + .3 + (c - a - .6) * j / 120, lo, z1 - .1 * (1 if z1 > z0 else -1)), .13, .13, S, M(C)) for j in range(121)]
        for x0, x1 in ((X1, X1 + o + .9), (X0, X0 - o)): [s.bar((x0, hi, Z0 - 1.8 + (Z1 - Z0 + 3.6) * j / 60), (x1, lo, Z0 - 1.8 + (Z1 - Z0 + 3.6) * j / 60), .13, .13, S, M(C)) for j in range(61)]
    under(s, X0 - o, X1 + o + 1., Z0 - o, Z1 + o, e + .3, '#a89f8c')
    R.paljak(s, X0, X1 + 1., Z0, Z1, e + .1, e + 2.1, e + 4.1, -20.6, 17.2, 7.4, '#3b4045', wood='#a9a69c', o=o, cc='#2d3135', lift=.75, disc='#6b7074', near='ne', low='#b9b09c', r=.17)
    for x, k in ((17.2, 1), (-20.6, -1)):  # 합각의 둥근 바람 구멍
        G = H.Face(s, (x + k * .03, 0, -1.2 - .9), (0, 1), (k, 0)); porthole(G, .9, e + 2.85, .42, '#d9d8d2')
    # 왼쪽(동남) 끝의 낮은 평지붕 채
    g = block(s, -26., X0, -12.4, 12.6, b, y + 4.3, S, P_('#8d8a83'), '#8a8379'); [out(g[q], .02).glaze(a, a + 2.2, y + .9, y + 2.5, 2, [1], '#c9cbc7', G0) for q, a in (('n', .7), ('w', 3.), ('w', 9.), ('w', 16.))]; s.box((-26.1, y + 4.1, 12.5), (X0, y + 4.55, 12.75), S, M(W)); s.box((-26.15, y + 4.1, -12.5), (-25.9, y + 4.55, 12.7), S, M(W), step=4)
    # 앞과 옆의 글자 없는 간판 띠(붉은 판, 주황 테)
    for a, c in ((8., 17.),): s.box((a, y + 4., B1 + .02), (c, y + 5.05, B1 + .2), S, M('#c9622f'), step=4); s.box((a + .12, y + 4.12, B1 + .2), (c - .12, y + 4.93, B1 + .23), S, M('#98302a'), step=4)
    s.box((A1 + .02, y + 4., -5.), (A1 + .2, y + 5.05, 4.), S, M('#c9622f'), step=4); s.box((A1 + .2, y + 4.12, -4.88), (A1 + .23, y + 4.93, 3.88), S, M('#98302a'), step=4)
def port64(s, w, l, F, y, b):
    """64.13km 휴게소 주차장 산 쪽의 긴 태양광 주차 지붕: 활처럼 휜 강철 팔, 뒤쪽 콘크리트 옹벽"""
    x, z = w / 2, l / 2; C = '#9ba2a4'; lid(s, (-x, y + 2.75, z), (x, y + 2.75, z), (x, y + 3.35, -z), (-x, y + 3.35, -z), .16, '#3a4552', C, '#6d7579'); n = round(w / 6)
    if s.fine: [s.bar((-x + w * j / (n * 5), y + 2.78, z), (-x + w * j / (n * 5), y + 3.38, -z), .04, .03, S, M('#9aa5ad')) for j in range(n * 5 + 1)]
    for j in range(n + 1):
        a = -x + .3 + (w - .6) * j / n; post(s, a, -z + 1., b, y + 2.4, .22, C); Q = [(a, y + 1.5 + 1.3 * math.sin(t), -z + 1. + 2.6 * (1 - math.cos(t))) for t in [math.pi / 2 * i / 4 for i in range(5)]]; [s.bar(p, q, .14, .18, S, M(C)) for p, q in zip(Q, Q[1:])]; s.bar(Q[-1], (a, y + 2.62, z - .2), .12, .16, S, M(C))
    s.box((-x, b, -z - .3), (x, y + 2.2, -z), 'concrete', P_('#8f8b82'), step=4)
def dark64(s, w, l, F, y, b):
    """64.73km 오른쪽 식당. 검은 테와 회색 판의 이층, 오른쪽(남쪽) 끝의 세 층 탑, 뾰족한 유리 박공, 검은 기와 처마, 앞마당 나무 난간과 차양, 옥상 태양광 판"""
    K = '#2c2e30'; P = '#8d8f90'; X = (-8.8, 1.4, 4.6, 7.9, 11.); Z0, Z1 = -6.3, 3.6; GL = '#3f6a5f'; f = block(s, X[0], X[1], Z0, Z1, b, y + 7.6, S, P_(K)); n = f['n']
    # 처마가 길로 난 기와지붕(북쪽 덩이)
    for v in (X[0], X[1]): tri(s, [(v, y + 7.6, Z0), (v, y + 7.6, Z1), (v, y + 9.7, -1.3)], (1 if v > 0 else -1, 0, 0), P_(K))
    tent(s, Z0, -1.3, Z1, X[0], X[1], y + 7.6, y + 9.75, '#565c61', ax='x', o=.55)
    G = out(n, .02); L = X[1] - X[0]; G.rect(0, L, y + 3.55, y + 4.75, S, P_(P), 0, step=4); G.slab(0, L, y + 4.7, y + 4.85, 0, .08, S, M(K)); win(G, L - 4.7, L - .7, y + 5.1, y + 7., 2, '#1f2123', GL, deep=.1); win(G, .9, L - 5.4, y + 5.1, y + 6.9, 2, '#1f2123', GL, deep=.1); G.slab(-.02, L, y + 6.95, y + 7.5, 0, .1, S, M('#34373a'))
    E = out(f['s'], .02); [win(E, a, a + 1.3, y + 4.9, y + 6.2, 2, '#1f2123', G0) for a in (1.5, 6.)]
    # 뾰족한 유리 박공
    a, c = X[1], X[2]; m = (a + c) / 2; g = block(s, a, c, Z0, Z1 + .3, b, y + 7.9, S, P_(K)); [tri(s, [(a, y + 7.9, v), (c, y + 7.9, v), (m, y + 10., v)], (0, 0, q), P_(K)) for v, q in ((Z1 + .3, 1), (Z0, -1))]; tent(s, a, m, c, Z0, Z1 + .3, y + 7.9, y + 10.05, '#565c61', o=.4)
    G = out(g['n'], .02); T = c - a; G.rect(.35, T - .35, y + 3.55, y + 4.4, S, P_(P), 0, step=4); win(G, .5, T - .5, y + 4.6, y + 6.6, 2, '#1f2123', GL, deep=.1); win(G, .5, T - .5, y + 6.75, y + 7.8, 2, '#1f2123', '#4a6c66', deep=.08); tri(s, [(a + .5, y + 7.95, Z1 + .34), (c - .5, y + 7.95, Z1 + .34), (m, y + 9.25, Z1 + .34)], (0, 0, 1), M('#4a6c66')); [s.bar(p, q, .08, .08, S, M('#1f2123')) for p, q in (((m, y + 7.9, Z1 + .37), (m, y + 9.3, Z1 + .37)), ((a + .5, y + 7.95, Z1 + .37), (m, y + 9.25, Z1 + .37)), ((c - .5, y + 7.95, Z1 + .37), (m, y + 9.25, Z1 + .37)))]
    rail(s, [(a + .35, Z1 + .75), (c - .35, Z1 + .75)], y + 4.45, .85, '#7d8486', .12); s.box((a + .3, y + 4.35, Z1 + .3), (c - .3, y + 4.47, Z1 + .8), S, M(K))
    # 회색 판 채와 세 층 탑
    a, c = X[2], X[3]; g = block(s, a, c, Z0, Z1, b, y + 9., S, P_(P), '#77797a'); G = out(g['n'], .0); T = c - a; tiles(G, 0, T, y + 3.55, y + 8.4, P, 1.65, .8, .015, .72); G.slab(0, T, y + 8.4, y + 9.05, 0, .1, S, M(K)); win(G, .5, T - .5, y + 4.6, y + 6.6, 3, '#1f2123', GL, deep=.1); rail(s, [(a + .35, Z1 + .45), (c - .35, Z1 + .45)], y + 4.45, .85, '#7d8486', .12); s.box((a + .3, y + 4.35, Z1), (c - .3, y + 4.47, Z1 + .5), S, M(K)); out(g['s'], .02).slab(0, T, y + 8.4, y + 9.05, 0, .1, S, M(K))
    a, c = X[3], X[4]; q = block(s, a, c, Z0 + .8, Z1 + .2, b, y + 10.9, S, P_(K), '#6d7072'); G = out(q['n'], .0); T = c - a; tiles(G, .45, T - .3, y + 3.55, y + 10.2, P, 1.2, .8, .02, .72)
    for v0, v1 in ((4.9, 6.3), (7.3, 9.2)): win(G, .55, T - .4, y + v0, y + v1, 2, '#1f2123', '#46545a', deep=.1)
    lt = Z1 + .2 - Z0 - .8; stone(out(q['e'], .0), .3, lt - .3, y + .3, y + 10.3, '#d2d0c9', ('#a8a59d', '#e2e0da', '#b9b2a6', '#8e8b84'), 5); W = out(q['e'], .02); win(W, 2.4, 3.3, y + 5., y + 6.2, 1, '#1f2123', G0); win(W, 5.2, 6.1, y + 7.6, y + 8.8, 1, '#1f2123', G0)
    [f_.slab(-.05, t + .05, y + 10.3, y + 10.95, 0, .12, S, M(K)) for f_, t in ((q['e'], lt), (q['n'], T), (q['s'], T), (q['w'], lt))]
    rack(s, 4.9, 10.8, -7.6, -1.2, y + 11.6, y + 13., 2, y + 8.9)
    # 뒷벽과 옆벽의 창, 물받이
    B = out(f['s'], .02); [F_.pipe(p, y + .1, y + 7.4, '#4b4e50', .05) for F_, p in ((f['n'], .3), (g['n'], .12))]; W = out(f['w'], .02); [win(W, a, a + 1.5, y + 4.8, y + 6.1, 2, '#1f2123', G0) for a in (1.6, 6.2)]; door(W, 4., y + 3.55, '#54585a')
    # 아래층: 유리문과 짙은 벽, 난간 두른 마루, 얇은 차양과 늘어뜨린 비침막
    n_ = H.Face(s, (X[4], 0, Z1 + .32), (-1, 0), (0, 1)); T = X[4] - X[0]; n_.rect(0, T, y, y + 3.55, S, M('#383b3d'), 0, step=6); [n_.glaze(a, a + t, y + .5, y + 2.9, k, [2, .5], '#25282a', '#46535a', deep=.06) for a, t, k in ((1., 3., 3), (5., 2.2, 2), (8.6, 3.2, 3), (12.6, 3.2, 3), (16.4, 2.6, 2))]
    D = '#6a3a2c'; z = 7.5; s.box((X[0], b, Z1 + .3), (9., y + .42, z), S, P_('#6f5344'), step=3); fence(s, [(X[0], Z1 + .5), (X[0], z), (2.4, z)], y + .42, .95, D); fence(s, [(4., z), (9., z), (9., Z1 + .5)], y + .42, .95, D); [s.box((2.5, y - .1 + .14 * i, z + .3 * (2 - i)), (3.9, y + .04 + .14 * i, z + .3 * (3 - i)), S, M('#7b5b49')) for i in range(3)]
    shade(s, X[0] - .3, 9.4, Z1 + .3, 8., y + 3.55, y + 3.05, '#86a797', '#8e9597', 6, y + .1); s.box((X[0] - .3, y + 2.75, 7.95), (9.4, y + 3.06, 8.02), S, M('#33373a'), step=4)
    [s.quad([(p, y + 1.45, z - .02), (r, y + 1.45, z - .02), (r, y + 2.95, z - .02), (p, y + 2.95, z - .02)], (0, 0, 1), S, M('#a7a79f'), flat=True) for p, r in ((-8.5, -5.3), (-5.1, -1.7), (-1.5, 2.2), (4.2, 8.8))]
    # 북쪽 옆의 나무 계단
    [s.box((X[0] - 1.9, y + .3 * i, 2.6 - .42 * i), (X[0] - .1, y + .3 * i + .1, 3.05 - .42 * i), S, M('#6f5344')) for i in range(12)]; [s.bar((X[0] - v, y + .0, 3.), (X[0] - v, y + 3.5, -1.95), .1, .3, S, M(D)) for v in (.1, 1.95)]; [s.bar((X[0] - 1.95, y + .9 + .0, 3.), (X[0] - 1.95, y + 4.4, -1.95), .06, .06, S, M(D))]
def white64(s, w, l, F, y, b):
    """64.69km 오른쪽 숙소. 희끗한 돌을 쌓은 벽, 길로 난 회색 판 박공과 그 남쪽의 이층 박공, 앞으로 나온 낮은 박공, 은회색 기와, 길가 나무 난간 위 태양광 차양, 뒤쪽 노대 위 태양광 판"""
    W = '#d8d6d0'; T = ('#a19f9b', '#8a8885', '#eceae5', '#c3bfb6', '#77757a'); C = '#8d9398'; e = y + 6.6; X0, X1, Z0, Z1 = -7.6, 7.4, -4.4, 4.2; f = block(s, X0, X1, Z0, Z1, b, e, S, P_(W)); r = e + 1.95
    for q, L in (('s', X1 - X0), ('n', X1 - X0), ('e', Z1 - Z0), ('w', Z1 - Z0)): stone(out(f[q], .0), 0, L, y + .3, e, W, T, ord(q), 3.4 if q in 'ne' else 1.2)
    base(s, f, X1 - X0, Z1 - Z0, y, y - b, '#7d7a75', .3)
    for v, q in ((X0, -1), (X1, 1)): tri(s, [(v, e, Z0), (v, e, Z1), (v, r, -.1)], (q, 0, 0), P_(W))
    stone(H.Face(s, (X1 + .01, 0, Z0), (0, 1), (1, 0)), 0, Z1 - Z0, e, r, W, T, 9, 3., lambda a: e + (r - e) * (1 - abs(a - 4.3) / 4.3)); tent(s, Z0, -.1, Z1, X0, X1, e, r + .08, C, ax='x', o=.6)
    E = out(f['e'], .02); porthole(E, 4.3, e + .75, .3); win(E, 4.6, 6.4, y + 4.3, y + 5.7, 2, '#e3e4e0', G0, True); win(E, 1., 2.2, y + 4.4, y + 5.6, 2, '#e3e4e0', G0, True)
    N = out(f['n'], .02); win(N, 1.1, 2.2, y + 4.4, y + 5.6, 2, '#3b3f42', G0); win(N, 3.2, 4.1, y + 4.4, y + 5.6, 1, '#3b3f42', G0)
    # 길을 보는 회색 판 박공
    a, c, z = -7.6, .4, 6.1; m = (a + c) / 2; P = '#a2a6a8'; g = block(s, a, c, 0, z, b, e, S, P_(W)); k = e + 1.75; tri(s, [(a, e, z), (c, e, z), (m, k, z)], (0, 0, 1), P_(P)); tent(s, a, m, c, .2, z, e, k + .08, C, o=.6); G = out(g['n'], .0); L = c - a; tiles(G, 0, L, y + 3.3, e, P, 1.5, .8, .02, .78); stone(G, 0, L, y + .3, y + 3.3, W, T, 21)
    if s.fine: [s.box((a + 1.5 * j, e, z), (a + 1.5 * j + .02, e + (k - e) * (1 - abs(a + 1.5 * j - m) / (m - a)) - .02, z + .025), S, P_(P, .78), flat=True) for j in range(1, 5)]
    G = out(g['n'], .03)
    for u, t in ((1., 2.9), (4.5, 1.9)): win(G, u, u + t, y + 3.95, y + 5.9, 2, '#2f3335', '#4b5d60', deep=.09); rail(s, [(c - u + .1, z + .4), (c - u - t - .1, z + .4)], y + 3.95, .7, '#6d7577', .12); s.box((c - u - t - .1, y + 3.85, z), (c - u + .1, y + 3.96, z + .42), S, M('#6d7577'))
    for q in 'ew': stone(out(g[q], .0), 0, z, y + .3, e, W, T, 31, 1.8)
    # 앞으로 나온 낮은 박공
    a, c, z0, z1 = .4, 7.8, 3.6, 7.; h = block(s, a, c, z0, z1, b, y + 3.7, S, P_(W)); m = (z0 + z1) / 2 + .2; t = y + 5.1; o = c + .01
    for q, L in (('n', c - a), ('e', z1 - z0)): stone(out(h[q], .0), 0, L, y + .3, y + 3.7, '#b9b6b0', T, ord(q) + 3, 5.)
    tri(s, [(c, y + 3.7, z0), (c, y + 3.7, z1), (c, t, m)], (1, 0, 0), P_('#b9b6b0')); stone(H.Face(s, (o, 0, z0), (0, 1), (1, 0)), 0, z1 - z0, y + 3.7, t, W, T, 11, 4., lambda a: y + 3.7 + 1.4 * (1 - abs(a - 1.9) / 1.9)); tent(s, z0, m, z1, a, c, y + 3.7, t + .06, C, ax='x', o=.5)
    E = out(h['e'], .02); porthole(E, 1.9, y + 4.1, .24); win(E, .5, 1.2, y + 1.2, y + 2.7, 1, '#e3e4e0', G0); E.slab(1.7, 2.9, y + .1, y + 2.6, 0, .06, S, M('#9aa3aa')); E = out(f['e'], .02); win(E, 1., 1.6, y + 1.3, y + 2.6, 1, '#e3e4e0', G0); win(E, 3., 5., y + .9, y + 2.7, 2, '#5c6164', G0)
    G = out(h['n'], .02); win(G, .8, 3., y + 1., y + 2.7, 2, '#e3e4e0', G0); door(G, 4.2, y + .4, '#4e4540', 1.2, 2.2); G = out(g['n'], .02); door(G, .8, y + .4, '#4e4540', 1., 2.2); win(G, 2.6, 6.6, y + .9, y + 2.7, 3, '#e3e4e0', G0)
    # 길가 마루와 난간, 태양광 차양
    D = '#6a3a2c'; s.box((-10.4, b, 6.1), (8.2, y + .38, 9.), S, P_('#6f5344'), step=3); fence(s, [(8.2, 7.), (8.2, 9.), (-2.6, 9.)], y + .38, .95, D); fence(s, [(-4.4, 9.), (-10.4, 9.), (-10.4, 6.2)], y + .38, .95, D); rack(s, -10.8, 7.9, 6.5, 9.2, y + 3.55, y + 3.05, 6, y + .1); [s.box((-4.3, y - .1 + .13 * i, 9. + .3 * (2 - i)), (-2.7, y + .03 + .13 * i, 9. + .3 * (3 - i)), S, M('#7b5b49')) for i in range(3)]
    # 뒤쪽 아래층과 노대, 그 위 태양광 판
    g = block(s, -4.6, 8.2, -11.4, Z0, b, y + 3.5, S, P_('#c9c6bf'), '#a29e96'); rails_ = [(8.1, Z0), (8.1, -11.3), (-4.5, -11.3)]; rail(s, rails_, y + 3.5, 1., '#a9adab', .14); E = out(g['e'], .02); [win(E, a, a + 1.6, y + 1., y + 2.5, 2, '#e3e4e0', G0) for a in (1., 4.2)]; W_ = out(g['s'], .02); [win(W_, a, a + 1.4, y + 1.1, y + 2.4, 2, '#e3e4e0', G0) for a in (2., 6., 10.)]
    rack(s, -4.4, 7.4, -11.6, -6.3, y + 7.6, y + 6.4, 3, y + 3.5); s.disc and None
    for i in range(6):  # 옥상의 둥근 풀빛 물통
        t0, t1 = -math.pi / 2 + math.pi * i / 6, -math.pi / 2 + math.pi * (i + 1) / 6
        for j in range(12): q = lambda t, u: (-3. + .95 * math.cos(t) * math.cos(u), e + 1.9 + .95 * math.sin(t), -5.2 + .95 * math.cos(t) * math.sin(u)); u0, u1 = math.tau * j / 12, math.tau * (j + 1) / 12; s.quad([q(t0, u0), q(t0, u1), q(t1, u1), q(t1, u0)], (math.cos((t0 + t1) / 2) * math.cos((u0 + u1) / 2), math.sin((t0 + t1) / 2), math.cos((t0 + t1) / 2) * math.sin((u0 + u1) / 2)), S, M('#3f9a76'), flat=True)
    s.box((-3.5, y + 3.5, -5.7), (-2.5, e + 1., -4.7), S, M('#8b9192'), step=4)
def shop64(s, w, l, F, y, b):
    """64.96km 왼쪽 긴 이층 가게채. 위층 흰 가로 널벽과 갈색 테 창, 아래층 북쪽은 열린 가게, 남쪽은 갈색 벽돌, 앞면 전체의 풀빛 비침 차양, 회색 맞배지붕"""
    x, z = w / 2, l / 2; e = y + 5.9; W = '#d9dad7'; f = block(s, -x, x, -z, z, b, e, S, P_(W)); base(s, f, w, l, y, y - b, '#8b8780', .2); r = 1.5
    for v, q in ((-x, -1), (x, 1)): tri(s, [(v, e, -z), (v, e, z), (v, e + r, 0)], (q, 0, 0), P_(W))
    pitch(s, -x, x, -z, z, e, r, '#7b7d7b', '#6b5a48', o=.45, ax='x', gap=1.1, seam='#6a6c6b'); G = out(f['n'], .0); boards(G, w, y + 3.05, e, W, .2, .84); [boards(out(f[q], .0), l, y + .2, e, W, .2, .84) for q in 'ew']; boards(out(f['s'], .0), w, y + .2, e, W, .4, .84)
    G = out(f['n'], .03); [G.slab(a - .1, a + 1.9, y + 3.95, y + 5.35, 0, .05, S, M('#5d4a3d')) or win(G, a, a + 1.8, y + 4.05, y + 5.25, 2, '#e3e4e0', G1) for a in (2.4, 7.2, 12.6, 18.6, 24.4, 30.4, 36.6, 42.)]; [f['n'].pipe(a, y + .1, e - .1, '#e1e2df', .06) for a in (.3, 9.9, 21.8, 33.6, w - .3)]
    # 아래층: Face 'n' 은 오른쪽(북)에서 왼쪽(남)으로 간다
    n = f['n']; m = 23.; B = out(n, .015); B.rect(m, w, y + .2, y + 3.05, S, P_('#8a7862'), 0, step=4); stone(B, m, w, y + .2, y + 3.05, '#8a7862', ('#a08c70', '#75644f', '#9a8264', '#6b5c4b', '#ab9a80'), 3, 7., rw=(.2, .24), rh=.075)
    B = out(n, .05); [win(B, a, a + t, y + v, y + v + h, 2, '#a7b7a8', G0) for a, t, v, h in ((24.6, 1.1, 1.2, 1.1), (31.6, .8, 1.7, .6), (34.8, .8, 1.7, .6), (41.4, 1.1, 1.2, 1.1))]; [door(B, a, y + .15, '#7f9c88', 1.1, 2.2) for a in (28.6, 38.4)]
    B.rect(.3, m - .2, y + .15, y + 2.9, S, M('#33383a'), 0, step=6); [B.slab(a - .12, a + .12, y + .1, y + 2.9, 0, .1, S, M('#8b3a34' if j % 3 == 1 else '#8f9698')) for j, a in enumerate([.3 + 3.75 * i for i in range(7)])]
    for j in range(6): a = .55 + 3.75 * j; j % 3 == 0 and [B.slab(a + .3, a + 2.9, y + .15 + .5 * i, y + .2 + .5 * i, .02, .4, S, M('#9b8f7d')) for i in range(4)]; j % 3 and win(B, a, a + 3.2, y + .2, y + 2.7, 4, '#aeb4b3', '#4c5a5f')
    s.box((x - 23., y - .1, z), (x, y + .12, z + 2.3), 'concrete', P_('#7d4f40'), step=3)
    lid(s, (-x, y + 2.7, z + 2.3), (x, y + 2.7, z + 2.3), (x, y + 3.1, z), (-x, y + 3.1, z), .05, '#7fa593', '#57806c', '#7fa593'); s.box((x - 23., y + 2.42, z + 2.28), (x, y + 2.72, z + 2.34), S, M('#5d8a72'), step=4); k = 21; [s.bar((-x + w * j / k, y + 2.72, z + 2.3), (-x + w * j / k, y + 3.12, z), .05, .05, S, M('#57806c')) for j in range(k + 1)]; [post(s, -x + .1 + (w - .2) * j / 14, z + 2.2, y - .3, y + 2.68, .08, '#5e7f6e') for j in range(15)]
    for q in 'ew': E = out(f[q], .03); [E.slab(a - .1, a + 1.5, y + v - .1, y + v + 1.3, 0, .04, S, M('#5d4a3d')) or win(E, a, a + 1.4, y + v, y + v + 1.2, 2, '#e3e4e0', G1) for a, v in ((3.6, 4.05), (5.6, 1.2))]
    S_ = out(f['s'], .03); [win(S_, a, a + 1.6, y + v, y + v + 1.2, 2, '#e3e4e0', G1) for a in (4., 11., 18., 25., 32., 40.) for v in (1.1, 4.05)]
def white37(s, w, l, F, y, b):
    """37.68km 오른쪽 가게. 희끗한 돌벽의 이층 맞배집과 그 앞에 붙은 다섯모 단층 평지붕, 유리 가게 앞면, 동쪽 옆 바깥 계단과 콘크리트 기둥벽"""
    x, z = 8.1, 3.9; e = y + 6.1; r = 1.75; W = '#b6b2b3'; T = ('#97949a', '#cbc7c6', '#a8a3a2', '#8b888c'); L_ = '#cbc8c0'; K = '#3c3e42'; f = block(s, -x, x, -z, z, b, e, S, P_(L_)); base(s, f, 2 * x, 2 * z, y, y - b, '#9b978f', .15)
    for q, L in J(2 * x, 2 * z): tiles(out(f[q], .0), 0, L, y + .15, y + 3.3, L_, .9, .6, .012, .86); stone(out(f[q], .0), 0, L, y + 3.45, e, W, T, ord(q), 9. if q in 'nw' else 2., rw=(.2, .3)); f[q].slab(-.05, L + .05, y + 3.28, y + 3.45, 0, .07, S, M('#d9d6cf'))
    for v, q in ((-x, -1), (x, 1)): tri(s, [(v, e, -z), (v, e, z), (v, e + r, 0)], (q, 0, 0), P_(W))
    stone(H.Face(s, (-x - .01, 0, z), (0, -1), (-1, 0)), 0, 2 * z, e, e + r, W, T, 6, 9., lambda a: e + r * (1 - abs(a - z) / z), rw=(.2, .3))
    pitch(s, -x, x, -z, z, e, r, K, '#33353a', o=.55, t=.16, ax='x', gap=.32, seam='#2f3135'); [s.bar((-x - .6, e + r + .2, 0), (x + .6, e + r + .2, 0), .28, .16, S, M('#2f3135'))]; [f[q].pipe(a, y + .1, e - .1, '#4a4038', .06) for q, a in (('n', 2 * x - .25), ('w', .3), ('s', .3))]
    N = out(f['n'], .03); [win(N, a, a + 1.8, y + 4.15, y + 5.4, 2, '#e3e4e0', '#4f7a78') for a in (9.3, 13.1)]; V = out(f['w'], .03); win(V, 2.6, 4.6, y + 1.1, y + 2.6, 2, '#e3e4e0', '#33393c'); V.slab(2.45, 2.55, y + 1., y + 2.7, 0, .06, S, M('#e3e4e0'))
    [win(out(f[q], .03), a, a + 1.4, y + v, y + v + 1.1, 2, '#e3e4e0', G0) for q, a, v in (('s', 3., 4.2), ('s', 8., 4.2), ('s', 12.6, 4.2), ('s', 5., 1.2), ('s', 11., 1.2), ('e', 2., 4.2), ('e', 4.8, 1.2))]
    # 가게 앞면: Face 'n' 은 동쪽 끝이 a = 2x
    N = out(f['n'], .05); N.rect(8.6, 15.6, y + .1, y + 3.05, S, M('#55585a'), 0, step=6); [N.glaze(a, c, y + .2, y + 2.35, k, [1], '#a9adad', '#3c474b', deep=.05) for a, c, k in ((8.8, 11.6, 3), (12., 15.4, 4))]; [N.slab(a, c, y + 2.42, y + 3., 0, .05, S, M('#c9ccca')) for a, c in ((8.8, 11.6), (12., 15.4))]; s.box((-x + .4, y - .2, z), (-.6, y + .12, z + 1.1), 'concrete', P_('#b4b0a6'), step=4)
    # 앞의 다섯모 단층(x 는 서쪽이 +)
    A = [(9.86, z - .3), (.35, z - .3), (.25, 10.9), (10.2, 17.3)]; h = y + 4.; G = prism(s, A[::-1], b, h, L_, '#d6d8d6')
    for i, (F_, L) in enumerate(G):
        F_.slab(-.06, L + .06, h - .22, h + .12, 0, .16, S, M('#dcd9d3')); F_.slab(-.04, L + .04, y - .4, y + .12, 0, .05, 'concrete', P_('#a5a199'))
        if L > 3: (stone(F_, 0, L, y + .12, h - .22, W, T, i, 8., rw=(.2, .3)) if abs(F_.n[0]) > .9 and F_.n[0] > 0 else tiles(F_, 0, L, y + .12, h - .22, L_, .8, .6, .012, .88))
        Q = out(F_, .03)
        if abs(F_.n[0]) < .9 and F_.n[1] > .5:  # 길을 비스듬히 보는 앞면: 좁고 긴 창 둘씩, 글자 없는 검은 판
            [win(Q, L * u, L * u + .68, y + 1.45, y + 2.95, 1, '#dfe0dc', '#262b2e') or win(Q, L * u, L * u + .68, y + .95, y + 1.4, 2, '#dfe0dc', '#8f9698') for u in ((.18, .28, .52, .63) if F_.u[0] < 0 else (.31, .42, .66, .76))]; Q.slab(L * .3, L * .72, y + 3.22, y + 3.6, 0, .12, S, M('#33373b'))
        elif F_.n[0] < -.9: win(Q, L * .3, L * .3 + 2.3, y + 1.1, y + 3., 2, '#dfe0dc', '#5f7078'); door(Q, L - 1.6 if F_.u[1] < 0 else .5, y + .15, '#35393b', 1.1, 2.3)
        elif F_.n[0] > .9: [win(Q, a, a + 1.1, y + 1.3, y + 2.5, 2, '#dfe0dc', G0) for a in (L * .3, L * .62)]
    s.box((6.2, h, 7.2), (9.3, h + .5, 10.3), S, M('#d9d3d0'), step=4)
    # 동쪽 옆: 콘크리트 기둥벽, 이층 높이의 판, 두 번 꺾인 계단
    s.box((-11.9, b, -8.2), (-11.6, y + 6.3, -5.2), 'concrete', P_('#c3beb2'), step=4); s.box((-11.9, y + 5.95, -7.9), (-x + .3, y + 6.2, -5.3), 'concrete', P_('#b8b3a7'), step=4); C = P_('#b4afa4'); IR = '#8d8f8c'
    s.box((-10., y + 3.25, -5.6), (-x, y + 3.42, -3.), 'concrete', C, step=4); s.box((-11.6, y + 1.65, -8.2), (-8.4, y + 1.8, -7.), 'concrete', C, step=4); n = 9
    for x0, za, zb, ya, yb in ((-9.9, -7., -5., 1.72, 3.35), (-11.4, -4.2, -7., 0., 1.72)):
        for i in range(n): t = i / n; v = za + (zb - za) * t; k = (zb - za) / n; s.box((x0, y + ya + (yb - ya) * t, min(v, v + k)), (x0 + 1.3, y + ya + (yb - ya) * (i + 1) / n, max(v, v + k)), 'concrete', C, flat=True)
        for q in (x0, x0 + 1.3): s.bar((q, y + ya + .95, za), (q, y + yb + .95, zb), .05, .05, S, M(IR)); [s.bar((q, y + ya + (yb - ya) * j / 8, za + (zb - za) * j / 8), (q, y + ya + (yb - ya) * j / 8 + .95, za + (zb - za) * j / 8), .03, .03, S, M(IR)) for j in range(9)]
    rail(s, [(-10., -3.), (-10., -5.)], y + 3.42, 1., IR); rail(s, [(-10., -3.), (-x, -3.)], y + 3.42, 1., IR)
def glass37(s, w, l, F, y, b):
    """37.54km 왼쪽 옛 휴게 건물. 회색 돌판 벽의 이층, 뾰족 아치 유리창 셋, 갈색 널지붕, 붉은 기와 현관 지붕, 서쪽 끝의 반원 유리 탑, 동쪽으로 이어진 낮은 단층"""
    W = '#b9b7bd'; C = '#d2d0ca'; X0, X1, Z0, Z1 = -10.8, 3.6, -3., 5.4; e = y + 6.6; f = block(s, X0, X1, Z0, Z1, b, e, S, P_(W)); RF = '#5b4640'; base(s, f, X1 - X0, Z1 - Z0, y, y - b, '#8f8d88', .3)
    for q, L in (('n', X1 - X0), ('s', X1 - X0), ('e', Z1 - Z0), ('w', Z1 - Z0)): tiles(out(f[q], .0), 0, L, y + .3, e, W, .75, .38, .012, .7); f[q].slab(-.25, L + .25, e - .35, e, 0, .3, S, M(C))
    from buildings_namhangang_homes import hip
    x0, x1, z0, z1 = X0 - .3, X1 + .3, Z0 - .3, Z1 + .3; m = (z0 + z1) / 2; t = e + 2.1; A, B, D, E = (x0, e, z0), (x1, e, z0), (x1, e, z1), (x0, e, z1); P, Q = (x0 + 3.6, t, m), (x1 - 3.6, t, m); [s.quad(q, n_, S, P_(RF), step=2.5) for q, n_ in (([A, B, Q, P], (0, 1, -.5)), ([E, D, Q, P], (0, 1, .5)), ([B, D, Q, Q], (.6, 1, 0)), ([A, E, P, P], (-.6, 1, 0)))]
    if s.fine: [s.bar((x0 + 3.6 * k, e + 2.1 * k + .02, z1 - (z1 - m) * k), (x1 - 3.6 * k, e + 2.1 * k + .02, z1 - (z1 - m) * k), .05, .03, S, M('#4b3934')) for k in [i / 9 for i in range(1, 9)]]
    n = f['n']; L = X1 - X0  # a = 0 이 동쪽 끝
    for a, lo in ((1.1, .9), (5.9, 4.3), (11.4, .9)):  # 뾰족 아치 유리창 셋: 지붕 위로 솟은 흰 테
        c = X1 - a - 1.05; h = e + .55; z = Z1 + .55; s.box((c - 1.5, y + lo - .3, Z1), (c + 1.5, h, z), S, P_(W), step=3); tri(s, [(c - 1.5, h, z), (c + 1.5, h, z), (c, h + .75, z)], (0, 0, 1), P_(W))
        for k in (-1, 1): lid(s, (c + k * 1.75, h - .05, z + .25), (c + k * 1.75, h - .05, Z1 - 1.6), (c, h + .98, Z1 - 1.6), (c, h + .98, z + .25), .26, C, C); s.box((c + k * 1.75 - .14, h - .75, Z1), (c + k * 1.75 + .14, h, z + .25), S, M(C), step=4)
        G = H.Face(s, (c + 1.05, 0, z), (-1, 0), (0, 1)); G.glaze(0, 2.1, y + lo, h - .1, 1, [1.6, 1.5, 2.] if lo < 2 else [1], '#c9cac6', '#3f544f', '#4d6a68', deep=.05, bar=.06); tri(s, [(c - 1.05, h - .1, z + .02), (c + 1.05, h - .1, z + .02), (c, h + .42, z + .02)], (0, 0, 1), M('#5d7f86'))
    N = out(n, .03); [win(N, a, a + 1., y + 4.1, y + 5.9, 1, '#c9cac6', '#3f4f4c') for a in (4.3, 9.4)]; [n.pipe(a, y + .1, e - .3, '#3e3f42', .05) for a in (3.9, 10.6, L - .2)]
    # 현관: 붉은 기와 모임지붕, 유리문
    a, c = X1 - 10.4, X1 - 3.7; z = Z1 + 2.; R.giwa(s, a + .4, c - .4, Z1 - .2, z - .3, y + 3.55, 1.1, '#9a5a45', .5, cc='#87503f', near='n', low='#54423a', r=.08); s.box((a - .1, y + 3.2, Z1), (c + .1, y + 3.55, z + .2), S, M('#54443e'), step=4); [post(s, v, z - .2, y - .1, y + 3.2, .2, '#54443e') for v in (a + .3, c - .3)]
    N = out(n, .04); N.rect(3.9, 10.3, y + .1, y + 3.2, S, M('#3a4646'), 0, step=6); [N.glaze(u, v, y + .15, y + 2.7, k, [2.1, .5], '#7f8b88', '#41605a', '#557a74', deep=.05) for u, v, k in ((4., 5.9, 2), (6.1, 8., 2), (8.2, 10.2, 2))]; s.box((a, b, Z1), (c, y + .14, z + .4), 'concrete', P_('#aaa69c'), step=4)
    # 서쪽 끝의 탑: 뒤는 돌벽, 앞은 반타원 유리, 넓은 흰 처마 띠
    x0, x1, zb, zm, h = -15., -10.6, -3.2, 3.8, y + 11.4; g = block(s, x0, x1, zb, zm, b, h, S, P_(W)); [tiles(out(g[q], .0), 0, T, y + .3, h, W, .75, .38, .012, .7) for q, T in (('w', zm - zb), ('e', zm - zb), ('s', x1 - x0))]; cx = (x0 + x1) / 2; ra, rb = (x1 - x0) / 2, 4.8; k = 16 if s.fine else 8
    arc = lambda o: [(cx + (ra + o) * math.cos(math.pi * i / k), zm + (rb + o) * math.sin(math.pi * i / k)) for i in range(k + 1)]; U = arc(-.06); V = arc(0.)
    for i in range(k):
        (p, q), (u, v) = U[i], U[i + 1]; nn = (math.cos(math.pi * (i + .5) / k), 0, math.sin(math.pi * (i + .5) / k))
        for j in range(3): c_ = ('#3f6f7b', '#467d8b', '#5f9fb4')[j]; s.quad([(p, y + .9 + 3.45 * j, q), (u, y + .9 + 3.45 * j, v), (u, y + 4.35 + 3.45 * j, v), (p, y + 4.35 + 3.45 * j, q)], nn, 'glass', tuple(t_ * (1. + .12 * math.sin(i * 1.9 + j * 2.3)) for t_ in M(c_)), flat=True, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        s.quad([(p, b, q), (u, b, v), (u, y + .9, v), (p, y + .9, q)], nn, S, P_(W), flat=True); [s.bar((p, y + v_, q), (u, y + v_, v), .1, .1, S, M('#a9b6b6')) for v_ in (.95, 4.35, 7.8, 11.2)]; i % 2 == 0 and i and s.bar((p, y + .9, q), (p, y + 11.2, q), .06, .06, S, M('#8fa3a5'))
    for o, y0, y1, c_ in ((.55, h - .1, h + .45, C), (.3, h + .45, h + .8, '#dbd9d3')):
        O = arc(o); R_ = [(x1 + o, zb - o), *O, (x0 - o, zb - o)]; R_ = R_[::-1] if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(R_, R_[1:] + R_[:1])) < 0 else R_; prism(s, R_, y0, y1, c_, '#a9a69f')
    s.quad([(x0 - .5, h - .1, zb - .5), (x1 + .5, h - .1, zb - .5), (x1 + .5, h - .1, zm + rb), (x0 - .5, h - .1, zm + rb)], (0, -1, 0), S, M('#bdbab3'), step=4)
    G = out(g['e'], .03); win(G, 1.4, 2.2, y + 8.6, y + 10., 1, '#c9cac6', G0); G = out(g['w'], .03); [win(G, a, a + 1.2, y + v, y + v + 1.4, 2, '#c9cac6', G0) for a in (1.2, 4.2) for v in (1.2, 4.9, 8.4)]
    # 탑에서 뒤채로 비스듬히 내려오는 흰 난간벽
    [s.bar((x1 + .02 + .0, h + .2, zb + .3), (x1 + 3.6, e + 1.6, zb + .3), .3, .5, S, M(C))]; s.quad([(x1, e, zb + .3), (x1 + 3.6, e, zb + .3), (x1 + 3.6, e + 1.6, zb + .3), (x1, h, zb + .3)], (0, 0, 1), S, P_(W), flat=True)
    # 동쪽의 낮은 단층과 풀빛 비침 차양
    h1 = y + 3.1; g = block(s, X1, 12.8, -2.5, 4.6, b, h1, S, P_('#b5b1a8')); pitch(s, X1 + .4, 12.8, -2.5, 4.6, h1, 1.2, RF, C, o=.5, ax='x', gap=.9, seam='#4b3934'); [tri(s, [(12.8, h1, -2.5), (12.8, h1, 4.6), (12.8, h1 + 1.2, 1.05)], (1, 0, 0), P_('#b5b1a8'))]; G = out(g['n'], .03); [win(G, a, a + 1.9, y + .9, y + 2.3, 2, '#dfe0dc', G0) for a in (.8, 3.4, 6.2)]; G = out(g['s'], .03); [win(G, a, a + 1.6, y + 1., y + 2.2, 2, '#dfe0dc', G0) for a in (1.4, 5.4)]
    shade(s, 13., 18.2, -.6, 4.8, y + 3., y + 2.6, '#4fa98d', '#8f9698', 2, y - .4)
def ac(s, x, z, y, w=1.2, d=1., h=1.5, c='#c9ccc8'):
    """바깥에 놓인 냉각기: 앞의 짙은 살과 위의 둥근 바람 구멍"""
    s.box((x - w / 2, y, z - d / 2), (x + w / 2, y + h, z + d / 2), S, M(c), step=4); s.box((x - w / 2 + .1, y + .45, z + d / 2), (x + w / 2 - .1, y + h - .15, z + d / 2 + .02), S, M('#4c5254'), step=4); [s.box((x + k - .2, y + h, z - .22), (x + k + .2, y + h + .06, z + .22), S, M('#4c5254'), step=4) for k in (-w / 4, w / 4)]
def cold59(s, w, l, F, y, b):
    """59.80km 왼쪽 냉장 창고. 회색 판벽 앞에 드러난 철골 기둥과 가로대, 양끝 칸의 가새, 처마 밑의 골판 띠, 옅은 푸른 맞배지붕, 냉각기 네 대. 사진의 상자와 차는 두지 않는다"""
    x, z = 13.4, 6.4; e = y + 5.5; r = 1.5; W = '#a5a5ab'; C = '#b4b7bd'; f = block(s, -x, x, -z, z, b, e, S, P_(W)); base(s, f, 2 * x, 2 * z, y, y - b, '#a19d95', .12)
    for q, L in J(2 * x, 2 * z):
        G = out(f[q], .0); n = round(L / 1.1); [G.rect(L * j / n, L * j / n + .025, y + .12, e, S, P_(W, .86), .012, flat=True) for j in range(1, n) if s.fine]
    for v, q in ((-x, -1), (x, 1)): tri(s, [(v, e, -z), (v, e, z), (v, e + r, 0)], (q, 0, 0), P_('#b3b5ba'))
    pitch(s, -x, x, -z, z, e, r, '#a9cfc8', '#c3c8cb', o=.45, t=.1, ax='x', gap=.5, seam='#97bdb6')
    for zz, k in ((z, 1), (-z, -1)):  # 긴 벽: 기둥 여섯, 가로대 둘, 처마 밑 골판 띠
        P = [-x + .1 + (2 * x - .2) * j / 5 for j in range(6)]; o = zz + k * .42; [s.box((a - .11, b, min(zz, o)), (a + .11, e - .05, max(zz, o)), S, M(C), skip='tb', step=4) for a in P]; [s.bar((-x, y + v, o), (x, y + v, o), .1, .13, S, M(C)) for v in (1.75, 3.3)]
        G = H.Face(s, (x + .1, 0, o + .06 * k) if k > 0 else (-x - .1, 0, o + .06 * k), (-k, 0), (0, k)); corr(G, 2 * x + .2, y + 4.6, e + .02, C, .25, .84); s.quad([(-x - .1, y + 4.6, zz), (x + .1, y + 4.6, zz), (x + .1, y + 4.6, o + .06 * k), (-x - .1, y + 4.6, o + .06 * k)], (0, -1, 0), S, M('#7f8287'), step=6)
        for i in (0, 4):
            A, B = P[i], P[i + 1]; [s.bar(p, q, .06, .06, S, M('#c3c6cb')) for p, q in (((A, y + 4.5, o), (B, y + 3.3, o)), ((A, y + 3.3, o), (B, y + 4.5, o)), ((A, y + 1.75, o), (B, y + .2, o)), ((A, y + .2, o), (B, y + 1.75, o)))]
        [post(s, a, zz + k * .2, y, y + 4.5, .07, c) for a, c in [((P[i] + P[i + 1]) / 2, '#b09562' if i % 2 else '#c3c6cb') for i in range(5)]]
    for v, q in ((-x, 'w'), (x, 'e')):  # 박공벽의 기둥과 이중 창
        k = 1 if v > 0 else -1; [s.box((min(v, v + k * .2), b, a - .1), (max(v, v + k * .2), e + r * (1 - abs(a) / z) - .1, a + .1), S, M(C), skip='tb', step=4) for a in (-z + .1, -2.2, 2.2, z - .1)]; [s.bar((v + k * .1, y + h, -z), (v + k * .1, y + h, z), .08, .1, S, M(C)) for h in (1.75, 3.3)]
        G = H.Face(s, (v + k * .03, 0, z) if k > 0 else (v + k * .03, 0, -z), (0, -k), (k, 0)); [win(G, a, a + .75, e + .15, e + .95, 1, '#e3e4e0', '#8d999d', deep=.05) for a in ((z - .9), (z + .1))]
    N = out(f['n'], .03); [win(N, a, a + .7, y + 3.65, y + 4.3, 1, '#d5d6d2', '#6f7c80', deep=.05) for a in (11.5, 13.3)]; [ac(s, a, z + 1.3, y) for a in (x - 4.6, x - 7.6, x - 18.4, x - 21.4)]
def shop05(s, w, l, F, y, b):
    """0.57km 오른쪽 가게. 길 쪽은 살구색, 옆은 회색인 이층, 푸른 처마 띠, 왼쪽의 낮은 단층과 초록 어닝, 오른쪽의 흰 헛간과 푸른 골판 지붕"""
    x, z0, z1 = 6.8, -8.9, 8.9; e = y + 6.3; r = .9; m = 2.2; K = '#d3bb9a'; W = '#8d8a88'; B = '#2f7fae'; f = block(s, -x, x, z0, z1, b, e, S, P_(W)); D = z1 - z0; base(s, f, 2 * x, D, y, y - b, '#8f8b84', .2)
    n, E_, V = f['n'], f['e'], f['w']; G = out(n, .0); G.rect(0, 2 * x, y + 3.7, e, S, P_(K), .014, step=4); G.rect(0, 2 * x, y + 3.25, y + 3.7, S, P_('#8f7f70'), .014, step=4)
    for v, k in ((z1 + .014, 1), (z0, -1)): tri(s, [(-x, e, v), (x, e, v), (m, e + r, v)], (0, 0, k), P_(K if k > 0 else W))
    for A, a, c in ((out(V, .0), 0, D), (out(E_, .0), 0, 3.2)): A.rect(a, c, y + 3.7, e, S, P_(K if A is not None else W), .014, step=4)
    for a, c in ((-x, m), (x, m)):  # 두 면이 다른 푸른 지붕
        o = .25 * (1 if a > 0 else -1); q = [(a + o, e - .02, z1 + .2), (a + o, e - .02, z0 - .2), (c, e + r + .06, z0 - .2), (c, e + r + .06, z1 + .2)]; q = q if a > 0 else [q[1], q[0], q[3], q[2]]; lid(s, *q, .14, '#3a86ac', B); seams(s, *q, .45, '#2f7597')
    # 이층 창: 길 쪽 둘, 오른쪽 옆 넷, 왼쪽 옆 하나
    N = out(n, .03); [win(N, a, a + 2.1, y + 4.3, y + 5.6, 2, '#d9dcd9', '#4b8a99') for a in (4.3, 8.6)]; V = out(V, .03); L = 'w'
    [win(V, D * u if V.u[1] > 0 else D * u, D * u + 2., y + 4.3, y + 5.5, 2, '#d9dcd9', '#4b8a99') for u in (.08, .3, .55, .78)]; win(out(E_, .03), 1., 2.2, y + 4.5, y + 5.6, 1, '#d9dcd9', '#4b8a99')
    [f[q].pipe(a, y + .1, e - .1, '#8b8d8c', .06) for q, a in (('n', 2 * x - .15), ('w', .2), ('w', D - .2))]
    # 아래층 앞: 어닝, 문, 창
    N.glaze(4.2, 5.4, y + .1, y + 2.3, 1, [1.6, .5], '#6f5a48', '#2f3b3a', deep=.08); win(N, 5.9, 8.1, y + 1., y + 2.4, 3, '#6f5a48', '#33413f', True); win(N, 1.2, 3.4, y + 1., y + 2.4, 3, '#6f5a48', '#33413f', True); N.slab(3.6, 8.3, y + 3., y + 3.35, .02, .12, S, M('#5a4a3f'))
    rail(s, [(x - 3.6, z1 + 1.1), (x - 8.3, z1 + 1.1)], y, .85, '#4a3d33', .16, .06)
    # 왼쪽 낮은 단층: 살구색 이마벽과 푸른 물끊기
    X = 10.6; g = block(s, x, X, -5.5, z1 - .1, b, y + 3.5, S, P_('#9a9691'), B); q = out(g['n'], .0); q.rect(0, X - x, y + 2.9, y + 3.5, S, P_(K), .014); q = out(g['e'], .0); T = z1 - .1 + 5.5; q.rect(0, T, y + 2.9, y + 3.5, S, P_(K), .014)
    s.box((x, y + 3.5, z1 - .3), (X + .12, y + 3.66, z1 + .02), S, M(B), step=4); s.box((X - .1, y + 3.5, -5.5), (X + .12, y + 3.66, z1), S, M(B), step=4); door(out(g['e'], .03), 3., y, '#d4d6d2', 1., 2.1); win(out(g['e'], .03), 6.5, 8.3, y + 1.1, y + 2.2, 2)
    out(g['n'], .03).slab(.5, 2.9, y + .1, y + 2.35, 0, .05, S, M('#3e8c74'))
    for a0, a1 in ((x - 5.2, X + .3),):  # 초록 어닝: 길 쪽으로 기운 천, 옆 막음
        zz = z1 + 1.25; Q = [(a1, y + 2.45, zz), (a0, y + 2.45, zz), (a0, y + 3.05, z1), (a1, y + 3.05, z1)]; lid(s, *Q, .04, '#1f7a62', '#1a6652', '#2c5a4c'); s.box((a0, y + 2.2, zz - .02), (a1, y + 2.46, zz + .02), S, M('#1a6652'), step=4); [s.bar((v, y + 2.4, zz), (v, y + 2.55, z1), .04, .04, S, M('#a9adab')) for v in (a0, (a0 + a1) / 2, a1)]; m_ = round((a1 - a0) / .55); s.fine and [s.bar((a0 + (a1 - a0) * j / m_, y + 2.47, zz), (a0 + (a1 - a0) * j / m_, y + 3.07, z1), .03, .02, S, M('#3f9a80')) for j in range(m_ + 1)]
    # 오른쪽: 흰 판 헛간과 마당 쪽 푸른 지붕(기둥만)
    h = block(s, -15.4, -10.4, 5.3, 10.2, b, y + 2.75, S, P_('#dcdedb')); [boards(out(h[q], .0), 5., y + .1, y + 2.75, '#dfe1de', .5, .93) for q in 'nw']; lid(s, (-10., y + 2.8, 10.5), (-15.8, y + 2.8, 10.5), (-15.8, y + 3., 5.), (-10., y + 3., 5.), .12, '#4f9cc0', B)
    lid(s, (-10.6, y + 2.75, z1 - .6), (-10.6, y + 2.75, z0), (-x, y + 3.15, z0), (-x, y + 3.15, z1 - .6), .1, '#3578a0', B, '#8fa9b4'); [post(s, -10.45, a, b, y + 2.7, .1, '#c9ccca') for a in (z0 + .2, -4.5, 0., 4.6)]
    # 지붕 오른쪽 가의 글자 없는 긴 간판과 받침
    s.box((-x + .1, e + .12, -4.6), (-x + .24, e + 1.05, 6.4), S, M('#c7bfd2'), step=5); [s.bar((-x + .24, e + .9, a), (-x + 1.3, e + .15, a), .05, .05, S, M('#9aa0a2')) for a in (-4.4, -1., 2.6, 6.2)]
def row27(s, w, l, F, y, b):
    """27.87km 오른쪽 가게 줄. 흰 비늘판 이층과 한 단 높은 탑, 앞을 두른 단층의 낮은 박공 둘, 검은 접이 차양과 유리 앞면, 북쪽 끝의 회색 짐칸"""
    W = '#e0e3e3'; K = '#dcdedb'; G2 = '#5c6566'; e = y + 5.6
    U = prism(s, [(14.9, .5), (3., .5), (2.2, -3.4), (10.3, -7.), (14.5, -1.2)], b, e, W, '#3f7f5c')  # 참고 자료의 비뚤어진 네모, 초록 방수 옥상
    for F_, L in U: boards(F_, L, y + 2.9, e, W, .2, .9); F_.slab(-.05, L + .05, e - .05, e + .32, 0, .1, S, M('#e6e8e6'))
    N = H.Face(s, (14.9, 0, .53), (-1, 0), (0, 1)); [win(N, a, a + 1.4, y + 3.9, y + 5., 2, '#c9cdcb', '#46565b') for a in (1.9, 8.6)]
    f = block(s, -3., 3., -4.2, .7, b, y + 7.7, S, P_(W), '#c9cccb'); [boards(out(f[q], .0), L, y + 2.9, y + 7.7, W, .2, .9) for q, L in J(6., 4.9)]; s.box((-3.1, y + 7.6, -4.3), (3.1, y + 7.82, .8), S, M('#d5d8d6'), skip='b', step=4)
    N = out(f['n'], .03); win(N, .5, 1.9, y + 3.9, y + 5., 2, '#c9cdcb', '#46565b'); N.glaze(3.4, 4.2, y + 3.6, y + 6.2, 1, [1, 1, 1], '#aeb5b4', '#39706b', deep=.05)
    g = block(s, -6., -1.4, -8., -1.5, b, y + 2.9, S, P_('#d3d3ce'), '#e4e6e4'); win(out(g['s'], .03), 1., 2.5, y + 1., y + 2.1)
    # 앞 단층: 왼쪽은 기댄 지붕, 오른쪽은 낮은 박공 둘
    zf = 3.1; f = block(s, 3., 14.9, .3, zf, b, y + 2.55, S, P_(K)); lid(s, (15.3, y + 2.5, zf + .5), (2.6, y + 2.5, zf + .5), (2.6, y + 3.35, .5), (15.3, y + 3.35, .5), .16, G2, '#e6e8e5', '#cfd2cf'); seams(s, (15.3, y + 2.5, zf + .5), (2.6, y + 2.5, zf + .5), (2.6, y + 3.35, .5), (15.3, y + 3.35, .5), .5, '#4d5556')
    N = out(f['n'], .03); boards(out(f['n'], .0), 11.9, y + .5, y + 2.5, K, .25, .93); [win(N, a, a + 1.5, y + 1., y + 2.1, 2, '#d3d6d3', '#4a585b') for a in (1.2, 7.4)]; [door(N, a, y + .05, '#8f9896', .95, 2.05) for a in (4.1, 10.2)]; [s.box((14.9 - a - .4, y + 1.35, zf + .05), (14.9 - a + .4, y + 1.95, zf + .4), S, M('#cfd1ce'), step=4) for a in (6.1, 6.95)]
    for a in (4.6,): lid(s, (14.9 - a + .9, y + 2.2, zf + 1.1), (14.9 - a - .9, y + 2.2, zf + 1.1), (14.9 - a - .9, y + 2.5, zf), (14.9 - a + .9, y + 2.5, zf), .05, '#c3cbc9', '#aeb5b3')
    for i, (a, c, zz, zb, ht) in enumerate(((-7.8, 2.9, 4.6, -1.5, 2.6), (-14.6, -7.8, 5.6, -1.5, 2.5))):
        q = block(s, a, c, zb, zz, b, y + ht, S, P_(K)); m = (a + c) / 2; tri(s, [(a, y + ht, zz), (c, y + ht, zz), (m, y + ht + .95, zz)], (0, 0, 1), P_(K)); tri(s, [(a, y + ht, zb), (c, y + ht, zb), (m, y + ht + .95, zb)], (0, 0, -1), P_(K)); pitch(s, a, c, zb, zz, y + ht, .95, G2, '#e6e8e5', o=.4, t=.16, ax='d', gap=.5, seam='#4d5556'); [s.bar((v, y + ht - .12, zz + .42), (m, y + ht + .93, zz + .42), .06, .24, S, M('#e9ebe8')) for v in (a - .4, c + .4)]
        N = out(q['n'], .03); L = c - a; sh = [(.9 + 4.9, L - .4)] if not i else [(.4, 2.2), (2.6, L - .4)]
        if not i: win(N, 3.2, 4.8, y + 1., y + 2.1, 2, '#d3d6d3', '#4a585b'); door(N, 1.4, y + .05, '#3b6a55', 1.1, 2.1)
        for u, v in sh:
            N.rect(u, v, y + .1, y + 2.15, S, M('#6e7370'), 0, step=5); N.glaze(u + .1, v - .1, y + .2, y + 2.05, max(2, round((v - u) / 1.1)), [1], '#b3b8b5', '#3a474a', deep=.05); X0, X1 = c - u, c - v; lid(s, (X0, y + 1.95, zz + .95), (X1, y + 1.95, zz + .95), (X1, y + 2.4, zz), (X0, y + 2.4, zz), .04, '#26282a', '#1e2022')
        if i: N.slab(2.7, 5.9, y + 2.5, y + 3.05, 0, .08, S, M('#8f2f35')); N.slab(2.62, 5.98, y + 2.44, y + 3.11, 0, .05, S, M('#e3e4e0'))
    s.box((-15.05, y + .0, 5.62), (15., y + .1, 6.1), 'concrete', P_('#b0ada4'), step=5) if 0 else None
    q = block(s, -17.4, -15., -.6, 5.2, b, y + 2.5, S, P_('#8f9798')); [corr(out(q[k], .0), L, y + .15, y + 2.4, '#959d9e', .3, .84) for k, L in (('n', 2.4), ('w', 5.8), ('s', 2.4))]
def blue71(s, w, l, F, y, b):
    """71.05km 오른쪽 집들. 하늘색 박공벽과 검은 막돌벽, 큰 어두운 창, 길가의 옅은 풀빛 판과 갈색 창틀 채, 흰 칠 벗겨진 블록 담과 조각조각 덧댄 골판 지붕. 담에 그린 그림은 넣지 않는다"""
    B = '#6bb6e2'; K = '#4b4a48'; T = ('#35353a', '#5e5b57', '#6d6962', '#2c2b2c'); f = block(s, -21.2, -5.3, -6.5, 4.1, b, y + 3.3, S, P_('#c9cbc4')); e = y + 3.3; r = 1.5; zm = -1.2
    for v, k in ((-21.2, -1), (-5.3, 1)): tri(s, [(v, e, -6.5), (v, e, 4.1), (v, e + r, zm)], (k, 0, 0), P_(B if k < 0 else '#c9cbc4'))
    pitch(s, -21.2, -5.3, -6.5, 4.1, e, r, '#a9b3b0', '#5a9cc6', o=.35, t=.12, ax='x', gap=.5, seam='#8f9a98')
    G = H.Face(s, (-21.22, 0, -6.5), (0, 1), (-1, 0)); L = 10.6; G.rect(0, L, y - .3, e, S, P_(B), .01, step=4); s.fine and [G.rect(a, a + .03, y, e, S, P_(B, .9), .016, flat=True) for a in (2.65, 5.3)]
    stone(G, 9., L, y - .6, e + .25, K, T, 3, 14., rw=(.2, .5), rh=.2, k=.09); G.slab(9., L, y - .6, e + .25, 0, .08, S, M(K)); stone(G, 3.6, 9., y - .6, y + .75, K, T, 4, 14., rw=(.2, .5), rh=.2, k=.09); G.slab(3.6, 9., y - .6, y + .75, 0, .08, S, M(K)); G.slab(5.6, 8.9, y + .8, y + 2.15, 0, .06, S, M('#c3c8c6')); G.rect(5.7, 8.8, y + .9, y + 2.05, S, M('#23282b'), .07, flat=True)
    # 길가의 풀빛 판 채: 아래는 파란 판, 가운데 갈색 틀의 긴 창
    C = '#c3c9b0'; q = block(s, -18.2, -9., 4.1, 7.1, b, y + 3.2, S, P_('#b9bcae'), '#aab0a2'); N = out(q['n'], .0); L = 9.2; N.slab(-.12, L + .12, y + 2., y + 3.3, 0, .22, S, M(C)); s.fine and [N.rect(-.12, L + .12, y + v, y + v + .02, S, P_(C, .86), .225, flat=True) for v in (2.32, 2.65, 2.97)]
    N.rect(0, L, y - .4, y + .75, S, P_('#2f69b0'), .02, step=4); N.glaze(.2, 5.4, y + .75, y + 1.85, 3, [1], '#5a3830', '#2c3336', deep=.06); N.glaze(5.8, 9., y + .75, y + 1.85, 2, [1], '#5a3830', '#2c3336', deep=.06); s.box((-18.3, y + 1.86, 7.1), (-8.9, y + 1.95, 7.55), S, M('#5f6668'), step=5)
    V = out(q['w'], .02); stone(V, 0, 3., y - .4, y + 2., K, T, 7, 14., rw=(.2, .45), rh=.2); door(V, 1., y, '#7d8785', .9, 2.); s.box((-18.4, y + 2., 4.), (-18.2, y + 3.3, 7.3), S, M(C), step=4)
    # 흰 블록 담: 두 줄로 난 구멍 벽돌, 작은 창 셋
    P = [(-9., 7.2), (-7.8, 7.5), (6.75, 9.5), (13.5, 9.7), (19., 9.6)]; WH = '#cfcdc6'; rn = random.Random(71)
    for i, (a, c) in enumerate(zip(P, P[1:])):
        d = math.dist(a, c); ux, uz = (c[0] - a[0]) / d, (c[1] - a[1]) / d; Q = H.Face(s, (c[0], 0, c[1]), (-ux, -uz), (-uz, ux)); h = y + 2.15; Q.slab(0, d, b, h, -.2, 0, 'concrete', P_(WH)); R_ = H.Face(s, (a[0] + uz * .2, 0, a[1] - ux * .2), (ux, uz), (uz, -ux)); R_.rect(0, d, y - .2, h, 'concrete', P_('#b9b6ad'), 0, step=5)
        if s.fine and s.lod < 2:
            [Q.rect(0, d, y + .2 * j, y + .2 * j + .015, S, P_(WH, .82), .006, flat=True) for j in range(-1, 11)]; [Q.rect(u + (.2 if j % 2 else 0), u + (.2 if j % 2 else 0) + .015, y + .2 * j, y + .2 * j + .2, S, P_(WH, .84), .006, flat=True) for j in range(-1, 11) for u in [.4 * k for k in range(1, int(d / .4))]]
            for _ in range(int(d * 5)): u, v = rn.uniform(0, d - .5), y + .2 * rn.randint(-1, 9); Q.rect(u, min(d, u + rn.uniform(.15, .5)), v, v + .2, S, P_(rn.choice(('#8f8c86', '#a9a69e', '#dedcd6'))), .008, flat=True)
        if d > 5: O = out(Q, .02); [win(O, u, u + wd, y + .85, y + 1.75, 2, fr, gl, deep=.04) for u, wd, fr, gl in (((1.2, 1., '#d5d8d3', '#5f8f7a'), (9., 1.1, '#7a4a3c', '#5a5450'), (11.8, .7, '#7a4a3c', '#5a5450')) if d > 10 else ((2.6, 1.2, '#d5d8d3', '#5f8f7a'),) if i == 2 else ())]
    # 담 안쪽의 낮은 덧지붕: 폭과 색이 다른 골판
    for a, c, col in ((-8.6, -5.4, '#8f8a80'), (-5.4, -3.1, '#c9b9a0'), (-3.1, .2, '#d08a55'), (.2, 3., '#a9a59c'), (3., 6.2, '#b9bdbb')):
        zf = lambda v: 7.4 + (v + 7.8) * .1375; o = rn.uniform(0, .12); Z = 4.2 if a < -4.5 else 5.4; lid(s, (c, y + 2.2 + o, zf(c)), (a, y + 2.2 + o, zf(a)), (a, y + 2.65 + o, Z), (c, y + 2.65 + o, Z), .05, col, '#8b8880'); seams(s, (c, y + 2.2 + o, zf(c)), (a, y + 2.2 + o, zf(a)), (a, y + 2.65 + o, Z), (c, y + 2.65 + o, Z), .25, dark(col, .85))
    # 푸른 지붕 집, 주황 지붕 채, 검은 옥상 채와 그 앞의 푸른 덧지붕
    def hut(x0, x1, z0, z1, h, rh, wall, roof, edge):
        g = block(s, x0, x1, z0, z1, b, y + h, S, P_(wall)); m = (z0 + z1) / 2; [tri(s, [(v, y + h, z0), (v, y + h, z1), (v, y + h + rh, m)], (k, 0, 0), P_(wall)) for v, k in ((x0, -1), (x1, 1))]; pitch(s, x0, x1, z0, z1, y + h, rh, roof, edge, o=.45, t=.1, ax='x', gap=.35, seam=dark(roof, .85)); return g
    g = hut(-4.5, 6., -1.6, 5.2, 2.8, 1.1, '#d6cfae', '#3f7fb5', '#8a5a3c'); [win(out(g['n'], .03), a, a + 1.5, y + 1.1, y + 2.2) for a in (1.5, 6.5)]
    hut(6.2, 17., -.6, 4.9, 2.5, .7, '#cfc8b4', '#d8895a', '#b06a42'); hut(17.2, 21., -.2, 5.4, 2.4, .7, '#cfd1cc', '#4a87bb', '#8a8d8c'); block(s, 8.6, 14.6, 5., 9.5, b, y + 2.45, S, P_('#c9c6bd'), '#2f3234'); s.box((8.5, y + 2.3, 4.9), (14.7, y + 2.5, 9.6), S, M('#6a6b69'), skip='tb', step=4)
    for a, c, col in ((14.7, 15.9, '#9a7f86'), (15.9, 17.2, '#b9bdbb'), (17.2, 18.9, '#3f86c4')): Q = [(c, y + 2.2, 9.75), (a, y + 2.2, 9.75), (a, y + 2.75, 5.2), (c, y + 2.75, 5.2)]; lid(s, *Q, .05, col, '#8b8880'); seams(s, *Q, .25, dark(col, .85))
def brick65(s, w, l, F, y, b):
    """64.65km 오른쪽 식당. 주황 벽돌 이층, 넓은 처마의 밤색 지붕이 초록 옥상을 두르고, 가운데 들어간 어귀 위로 창 하나 난 뾰족한 다락, 앞 왼쪽의 초록 차양, 오른쪽의 덧지붕"""
    C = '#a5603c'; K = '#4d3c36'; e = y + 6.1; X, Z = 8.6, 5.6; f = block(s, -X, X, -Z, 2.6, b, e, S, P_(C)); p = block(s, -X, -2.4, 2.6, Z, b, e, S, P_(C)); q = block(s, 1.8, X, 2.6, 4.8, b, e, S, P_(C)); base(s, f, 2 * X, Z + 2.6, y, y - b, '#8f8c85', .3)
    for g, L in ((f['s'], 2 * X), (f['e'], Z + 2.6), (f['w'], Z + 2.6), (p['n'], X - 2.4), (p['e'], Z - 2.6), (p['w'], Z - 2.6), (q['n'], X - 1.8), (q['e'], 2.2), (q['w'], 2.2)): brick(g, 0, L, y + .3, e, C, .012, .8); g.slab(0, L, y + 3.0, y + 3.2, 0, .05, S, M('#7d4a32'))
    B = '#7a3430'; G = out(p['n'], .03); win(G, .35, 5.75, y + 3.75, y + 5.65, 3, B, '#4b6f8c'); G.slab(.35, 5.75, y + 3.95, y + 4.03, 0, .07, S, M(B)); win(G, 1.3, 4.9, y + 1., y + 2.55, 3, B, '#41565f')
    G = out(q['n'], .03); [win(G, a, a + 2.5, y + 3.7, y + 5.5, 2, B, '#4b6f8c') for a in (.5, 3.8)]; win(G, .6, 6.2, y + .7, y + 2.6, 5, '#4a3b36'); G = H.Face(s, (1.8, 0, 2.62), (-1, 0), (0, 1)); win(G, .3, 1.5, y + 3.5, y + 5.6, 1, B); win(G, 2., 3.8, y + 3.5, y + 5.6, 2, B); G.rect(.2, 4., y + .2, y + 2.9, S, M('#2c2a29'), .02); door(G, 1.2, y + .25, '#51443d', 1.6, 2.2)
    for k, L, n in (('e', Z + 2.6, 2), ('w', Z + 2.6, 2), ('s', 2 * X, 4)): [win(out(f[k], .03), L * (j + .5) / n - .7, L * (j + .5) / n + .7, y + v, y + v + 1.2, 2, B) for j in range(n) for v in (1., 4.1)]
    # 처마 넓은 지붕이 옥상을 두른다
    E = [(-X - .9, -Z - .9), (X + .9, -Z - .9), (X + .9, Z + .9), (-X - .9, Z + .9)]; I = [(-X + 1.7, -Z + 1.7), (X - 1.7, -Z + 1.7), (X - 1.7, Z - 1.7), (-X + 1.7, Z - 1.7)]
    s.box((E[0][0], e, E[0][1]), (E[2][0], e + .16, E[2][1]), S, M('#6b4f40'), step=4); s.quad([(a, e + .22, c) for a, c in I], (0, 1, 0), S, P_('#5f9c84'), step=3)
    for j in range(4): m = (j + 1) % 4; R.plane(s, (E[j][0], e + .16, E[j][1]), (E[m][0], e + .16, E[m][1]), (I[m][0], e + 1.1, I[m][1]), (I[j][0], e + 1.1, I[j][1]), R.tone(K), 'giwa', ends=None); s.quad([(I[j][0], e + .2, I[j][1]), (I[m][0], e + .2, I[m][1]), (I[m][0], e + 1.1, I[m][1]), (I[j][0], e + 1.1, I[j][1])], (-(I[j][0] + I[m][0]), 0, -(I[j][1] + I[m][1])), S, P_('#7b5a48'), step=4)
    t = block(s, -1.7, 1.1, .6, 4.6, e, e + 2.3, S, P_(C)); brick(t['n'], 0, 2.8, e, e + 2.3, C, .012, .8); win(out(t['n'], .03), .95, 1.85, e + .9, e + 2.2, 1, B); [tri(s, [(-1.7, e + 2.3, v), (1.1, e + 2.3, v), (-.3, e + 3.2, v)], (0, 0, k), P_(C)) for v, k in ((4.6, 1), (.6, -1))]; tent(s, -1.7, -.3, 1.1, .6, 4.6, e + 2.3, e + 3.3, K, o=.5)
    # 앞 차양과 난간, 어귀 계단, 오른쪽 덧지붕
    shade(s, 1.6, X + .8, 4.8, 8.2, y + 3., y + 2.5, '#5fae97', '#b9bebc', 4, y - .1); shade(s, -2.2, 1.6, 2.6, 8.4, y + 2.95, y + 2.75, '#b9bdbb', '#c9ccca', 2, y - .1); rail(s, [(X + .7, 8.1), (1.8, 8.1)], y - .05, .95, '#5b4a42', .2); rail(s, [(-2.3, 7.6), (-X - .4, 7.6)], y - .05, .95, '#8d9294', .2); s.box((-2., b, 2.6), (1.4, y + .2, 7.4), 'concrete', P_('#a09c94'), step=3)
    s.box((-X, b, Z), (-2.4, y + .02, 7.5), 'concrete', P_('#8f8a80'), step=3); s.box((1.8, b, 4.8), (X + .7, y + .02, 8.1), 'concrete', P_('#8f8a80'), step=3); lid(s, (-X, y + 2.9, 4.6), (-X - 2.8, y + 2.6, 4.6), (-X - 2.8, y + 2.6, -3.4), (-X, y + 2.9, -3.4), .08, '#9aa09f', '#8b9092', '#6d7577'); [post(s, -X - 2.65, v, b, y + 2.58, .08, '#8b9092') for v in (-3.2, .6, 4.4)]
def manor63(s, w, l, F, y, b):
    """64.62km 왼쪽 잔디밭 안쪽의 흰 이층집. 짙은 큰 지붕, 앞의 작은 박공들과 검은 나무 띠, 남쪽 끝의 둥근 망루"""
    W = '#d9dcd9'; K = '#45474a'; e = y + 5.9; X, Z = 10.4, 8.2; f = block(s, -X, X, -Z, Z, b, e, S, P_(W)); base(s, f, 2 * X, 2 * Z, y, y - b, '#9c9890', .4); m = -1.; r = e + 4.9
    [tri(s, [(v, e, -Z), (v, e, Z), (v, r, m)], (k, 0, 0), P_(W)) for v, k in ((-X, -1), (X, 1))]; tent(s, -Z, m, Z, -X, X, e, r + .1, K, ax='x', o=.6)
    if s.lod < 2: [F_.rect(0, L, v, v + .025, S, P_(W, .84), .01, flat=True) for F_, L in ((f['n'], 2 * X), (f['e'], 2 * Z), (f['w'], 2 * Z)) for v in [y + .7 + .35 * j for j in range(15 if s.fine else 0)]]
    # 앞의 박공 셋(가운데는 낮은 현관)
    for a, h, d, top in ((6.4, 2.9, 1.5, 2.5), (-4.6, 3.1, 1.9, 2.7)):
        g = block(s, a - h, a + h, Z, Z + d, b, e, S, P_(W)); tri(s, [(a - h, e, Z + d), (a + h, e, Z + d), (a, e + top, Z + d)], (0, 0, 1), P_(W)); tent(s, a - h, a, a + h, Z - 3.6, Z + d, e, e + top + .1, K, o=.5); G = out(g['n'], .03); win(G, h - 1.5, h + 1.5, y + 3.7, y + 5.4, 3); win(G, h - 1.5, h + 1.5, y + .9, y + 2.5, 3)
        [s.bar(p, q, .16, .06, S, M('#3b3d3f')) for p, q in (((a - h, e, Z + d + .04), (a + h, e, Z + d + .04)), ((a, e, Z + d + .04), (a, e + top - .2, Z + d + .04)))]; [s.box((a + k * h - .09, y + .4, Z + d), (a + k * h + .09, e, Z + d + .05), S, M('#3b3d3f'), step=6) for k in (-1, 1)]
    [post(s, a, Z + 2.8, b, y + 2.7, .2, '#e6e6e2') for a in (-.6, 2.4)]; [tri(s, [(-1.1, y + 2.8, Z + 3.), (2.9, y + 2.8, Z + 3.), (.9, y + 4., Z + 3.)], (0, 0, 1), P_(W))]; tent(s, -1.1, .9, 2.9, Z, Z + 3., y + 2.8, y + 4.1, K, o=.3); G = out(f['n'], .03); door(G, X - .9, y + .4, '#6b5140', 1.5, 2.2); [win(G, X - .9 - u, X - .9 + u, y + 4.3, y + 5.5, 2) for u in (.9,)]
    for q, L, n in (('s', 2 * X, 6), ('e', 2 * Z, 4), ('w', 2 * Z, 4)): [win(out(f[q], .03), L * (j + .5) / n - .7, L * (j + .5) / n + .7, y + v, y + v + 1.4, 2) for j in range(n) for v in (1., 3.9)]
    # 둥근 망루
    k = 16 if s.fine else 8; c = lambda t, u, h: (-X - 1.6 + u * math.cos(t), h, .6 + u * math.sin(t)); T = y + 9.4
    for j in range(k):
        t0, t1 = [math.tau * q / k for q in (j, j + 1)]; n = (math.cos((t0 + t1) / 2), 0, math.sin((t0 + t1) / 2)); s.quad([c(t0, 2.6, b), c(t1, 2.6, b), c(t1, 2.6, T), c(t0, 2.6, T)], n, S, P_(W)); s.quad([c(t0, 3., T), c(t1, 3., T), c(t1, 1., T + 1.), c(t0, 1., T + 1.)], (n[0], 1.5, n[2]), S, P_('#8c9090')); s.quad([c(t0, 1., T + 1.), c(t1, 1., T + 1.), c(t1, .05, T + 1.5), c(t0, .05, T + 1.5)], (n[0], 2, n[2]), S, P_('#7d8182')); s.quad([c(t0, 3., T - .5), c(t1, 3., T - .5), c(t1, 3., T), c(t0, 3., T)], n, S, P_('#e3e5e2'))
        if j % 2: s.quad([c(t0 + .06, 2.64, T - 2.3), c(t1 - .06, 2.64, T - 2.3), c(t1 - .06, 2.64, T - .9), c(t0 + .06, 2.64, T - .9)], n, S, M(G0), flat=True)
def cottage66(s, w, l, F, y, b):
    """64.66km 왼쪽 흰 널벽 단층집. 짙은 지붕, 가운데 유리 앞면의 박공, 지붕창 둘, 왼쪽 끝의 검은 정자"""
    W = '#dedfdb'; K = '#4a403c'; e = y + 3.2; X, Z = 8.6, 3.9; f = block(s, -X, X, -Z, Z, b, e, S, P_(W)); base(s, f, 2 * X, 2 * Z, y, y - b, '#a29e96', .25); r = e + 2.1; [tri(s, [(v, e, -Z), (v, e, Z), (v, r, 0)], (k, 0, 0), P_(W)) for v, k in ((-X, -1), (X, 1))]; tent(s, -Z, 0, Z, -X, X, e, r + .08, K, ax='x', o=.5)
    a, h, d = -.9, 2.7, 1.6; g = block(s, a - h, a + h, Z, Z + d, b, e + .3, S, P_(W)); tri(s, [(a - h, e + .3, Z + d), (a + h, e + .3, Z + d), (a, e + 2.1, Z + d)], (0, 0, 1), P_(W)); tent(s, a - h, a, a + h, 0, Z + d, e + .3, e + 2.2, K, o=.45); G = out(g['n'], .03); G.glaze(.15, 2 * h - .15, y + .1, y + 2.9, 4, [2.1], '#8f9698', '#4a6660', '#5d7a74', deep=.06)
    if s.lod < 2: [F_.rect(0, L, v, v + .02, S, P_(W, .84), .012, flat=True) for F_, L in ((f['n'], 2 * X), (f['e'], 2 * Z), (f['w'], 2 * Z)) for v in [y + .5 + .3 * j for j in range(9 if s.fine else 0)]]
    N = out(f['n'], .03); [win(N, u, u + 1., y + 1.1, y + 2.2, 2) for u in (2.2, 4.1)]; [win(N, u, u + .6, y + 1., y + 2.5, 1, '#4d5557') for u in (12.6, 14.1, 15.6)]; [win(out(f[q], .03), 3., 4.6, y + 1., y + 2.2, 2) for q in 'ew']; [win(out(f['s'], .03), u, u + 1.4, y + 1.1, y + 2.2, 2) for u in (1.5, 5., 9., 13.5)]
    for u in (5., -5.6): tri(s, [(u - .8, e + .85, 2.7), (u + .8, e + .85, 2.7), (u, e + 1.75, 2.7)], (0, 0, 1), P_('#e3e4e0')); tent(s, u - .8, u, u + .8, 1., 2.7, e + .85, e + 1.8, K, o=.15)
    [post(s, u, v, b, y + 2.2, .12, '#35393b') for u in (9.6, 12.) for v in (.4, 2.8)]; R.giwa(s, 9.6, 12., .4, 2.8, y + 2.2, .9, '#35383b', .3, near='', low='#4a4038', r=.08); s.box((9.5, b, .3), (12.1, y + .1, 2.9), 'concrete', P_('#a19e96'), step=3)
def log60(s, w, l, F, y, b):
    """64.60km 왼쪽 잔디밭 끝의 통나무집. 주황 벽의 넓은 박공과 그 오른쪽 밤색 작은 박공, 흰 박공널"""
    for x0, x1, z0, z1, h, r, C in ((-1.6, 6.8, -4.4, 4.4, 2.5, 1.5, '#b9713a'), (-6.8, -1.6, -3.6, 3.2, 2.3, 1.2, '#6d3f33')):
        g = block(s, x0, x1, z0, z1, b, y + h, S, P_(C)); m = (x0 + x1) / 2; [tri(s, [(x0, y + h, v), (x1, y + h, v), (m, y + h + r, v)], (0, 0, k), P_(C)) for v, k in ((z0, -1), (z1, 1))]; tent(s, x0, m, x1, z0, z1, y + h, y + h + r + .08, '#5a5c5d', o=.5); L = x1 - x0; base(s, g, L, z1 - z0, y, y - b, '#8f8c85', .25)
        if s.lod < 2: [g[q].slab(0, a, y + .3 + .24 * j, y + .5 + .24 * j, 0, .06, S, P_(C, .9 if j % 2 else 1.04)) for q, a in (('n', L), ('e', z1 - z0), ('w', z1 - z0)) for j in range(9 if s.fine else 0)]
        G = out(g['n'], .08); win(G, L * .22 - .5, L * .22 + .5, y + 1., y + 2., 2, '#e6e6e2'); win(G, L * .78 - .5, L * .78 + .5, y + 1., y + 2., 2, '#e6e6e2'); door(G, L * .5 - .45, y + .1, '#5d4232', .9, 2.); [win(out(g[q], .08), 2., 3.2, y + 1., y + 2., 2, '#e6e6e2') for q in 'ew']
ONLY = {f.__name__: f for f in (brick65, manor63, cottage66, log60, rest64, port64, dark64, white64, shop64, white37, glass37, cold59, shop05, row27, blue71)}
