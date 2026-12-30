"""북한강 0~28km 길가에서 모습이 뚜렷한 건물의 앞면. 표 bukhangang-y05/y10/y20.txt 의 X 줄이 이름으로 부른다. buildings_namhangang_yangpyeong.py 가 읽는다.
벽, 창, 기둥, 처마의 모양과 색은 2025년 11월 참고 자료(22.19km 만 2015년 7월)에서, 바닥꼴과 지붕 색은 2026-12 에 본 참고 자료에서 보았다.
높이는 참고 자료에서 문과 층 간격으로 어림했고, 길에서 보이지 않는 옆과 뒤는 앞면에 맞춘 어림이다. 상호, 글자, 전화번호, 현수막은 넣지 않는다.
벽 면의 가로 자리는 밖에서 그 벽을 볼 때의 왼쪽 끝이 0 이다."""
import math
from buildings_namhangang_homes import B, M, P_, S, out, tone, block, hip, ridge, rails, sun, peak
lin = B.lin; BR = lambda h, k=1.: tuple(c * k / b for c, b in zip(lin(h), lin('#be9882')))   # 벽돌 그림의 밝기로 나눈다
GL, FR, CN = '#4b626c', '#4a4f52', '#8b8984'
def bricks(F, a, b, y0, y1, c, k=.0): F.rect(a, b, y0, y1, 'buff', BR(c), k, uv=[(p, q / 1.072) for p, q in ((a, y0), (b, y0), (b, y1), (a, y1))], step=99)
def faces(f, w, l): return ((q, f[q], w if q in 'sn' else l) for q in 'snew')
def base(s, w, l, y0, y): s.box((-w / 2 - .06, y0, -l / 2 - .06), (w / 2 + .06, y + .25, l / 2 + .06), 'concrete', P_('#85827b'), skip='tb', step=4)
def rim(s, w, l, t, c, h=.45, k=.1):
    x, d = w / 2, l / 2; [s.box(a, b, S, P_(c), step=5) for a, b in (((-x - k, t - .1, -d - k), (x + k, t + h, -d + .2)), ((-x - k, t - .1, d - .2), (x + k, t + h, d + k)), ((-x - k, t - .1, -d), (-x + .2, t + h, d)), ((x - .2, t - .1, -d), (x + k, t + h, d)))]
def win(F, a, b, y0, y1, n=2, fr='#c9cccb', g=GL, sill=None):
    F.glaze(a, b, y0, y1, n, [1], fr, g, bar=.06); sill and F.slab(a - .1, b + .1, y0 - .14, y0 - .02, 0, .14, S, M(sill))
def hall(s, w, l, F_, y, y0):
    """5.98km 왼쪽: 콘크리트 기둥 위로 떠 있는 긴 유리 상자와 가운데의 빨간 칸, 오른쪽 아래의 낮은 베이지색 채"""
    x, d = w / 2, l / 2; U, T = y + 5.6, y + 10.5; f = block(s, -x, x, -d, d, U, T, S, M('#9fb9bd'), '#8f7c62'); s.quad([(-x, U, -d), (x, U, -d), (x, U, d), (-x, U, d)], (0, -1, 0), S, M('#5d5a58'), step=3); rim(s, w, l, T, '#e3e6e4', .4, .12)
    F = f['w']; G = out(F, .03); q = lambda t: l * t; A, O, R = '#a9d0d4', '#8b8143', '#c01230'
    def bay(H, a, b, olive):
        n = max(1, round((b - a) / 1.35)); c = O if olive else A
        H.glaze(a, b, U + .05, U + 1.35, n, [1], '#c5d2d2' if not olive else '#77703c', c, bar=.05, deep=.05, vary=.05); H.glaze(a, b, U + 1.35, T - 1.75, n, [1], '#dfe5e4', '#6f97a6', bar=.06, deep=.07, vary=.2); H.glaze(a, b, T - 1.75, T, n, [1], '#c5d2d2' if not olive else '#77703c', c, bar=.05, deep=.05, vary=.05)
    bay(G, 0, q(.43), 0); bay(G, q(.43), q(.63), 1); bay(G, q(.75), q(.84), 1); bay(G, q(.84), l, 0)
    # 빨간 칸: 틀이 앞으로 나오고 안은 들어가 보인다
    a, b = q(.63), q(.75); G.rect(a, b, U, T - 1.6, S, M('#8d1026'), .02); G.slab(a, b, U - .3, U + 1.05, 0, .3, S, M(R)); G.slab(a, b, T - 1.85, T - 1.6, 0, .3, S, M(R)); [G.slab(p, p + .22, U + 1.05, T - 1.85, 0, .3, S, M(R)) for p in (a, b - .22)]; G.slab(a + 1.1, a + 2., U + 1.05, T - 2.1, .02, .06, S, M('#e4e4e2')); G.rect(a, b, T - 1.6, T, S, M(O), .03); s.fine and [G.slab(a + .3 + j * .25, a + .33 + j * .25, U + 1.05, U + 2., .22, .26, S, M(R)) for j in range(int((b - a - .5) / .25))]
    for k in 'esn': L = l if k == 'e' else w; bay(out(f[k], .03), 0, L * (.55 if k == 'e' else 1), 0); k == 'e' and bay(out(f[k], .03), L * .55, L, 1)
    # 아래 채와 그 지붕의 유리 난간, 빨간 받침
    z1, z0 = d - q(.43), d - q(.9); h = y + 4.2; g = block(s, -x - .6, x - 1.5, z0, z1, y0, h, S, P_('#b7a98f'), '#8f8a80')['w']; L = z1 - z0; G = out(g, .03); e = L * .46
    G.rect(0, e, y, h, S, P_('#aeb1b0'), .02); G.slab(0, e + .2, y + 3., y + 3.25, 0, .5, S, M(R)); G.glaze(.35, e * .76, y + .15, y + 2.7, 6, [1], '#3c4042', '#42525a', bar=.07); G.glaze(e * .8, e * .96, y + .05, y + 2.6, 1, [1], '#dfe2e1', '#55656c', bar=.1); [win(G, L * p, L * p + 1.7, y + 1.35, y + 2., 2, '#55585a') for p in (.58, .76)]; G.slab(-.05, L + .05, h - .12, h + .1, 0, .1, S, M('#c9c4b8'))
    g.glaze(0, L, h + .1, h + 1.1, round(L / 1.5), [1], '#b9c3c4', '#8fb0b4', bar=.05, deep=.05); [s.box((-x + 1., h, z), (x - 2.5, U, z + 1.1), S, M(c), skip='tb') for z, c in ((z1 - 1.4, R), (z0 + L * .47, '#b5b0a3'), (z0 + .5, R))]
    for t in (.17, .3):
        for p in (-x + 1.4, x - 1.4): s.box((p - .45, y0, d - q(t) - .45), (p + .45, U, d - q(t) + .45), 'concrete', P_('#a59c90'), skip='tb', step=2)
    s.box((-1.2, T, -2.6), (1.4, T + 1.5, .8), S, P_('#d7dad8'))
def mass(s, w, l, F_, y, y0):
    """8.55km 오른쪽: 흰 판을 두른 상자들을 어긋나게 쌓은 덩어리. 창은 앞면의 높은 유리 하나와 좁은 창 몇뿐"""
    x, d = w / 2, l / 2; C = '#d3d3d1'; T = y + 14.6; f = block(s, -x + .7, x - .5, -d + .7, d - .7, y0, y + 13., S, P_(C), '#cfcec8'); rim(s, w - 1.2, l - 1.4, y + 13., '#dcdcda', .6, .0); K = '#6f716f'
    def box(z0, z1, h0, h1, o, side=1.):   # 앞(서쪽)으로 o 만큼 나온 상자. z 는 왼쪽(북쪽) 끝에서 잰 거리
        a, b = d - z1, d - z0; s.box((-x + .7 - o, h0, a), (-x + side, h1, b), S, P_(C), step=3)
        if s.fine: [s.box((-x + .69 - o, h, a + .02), (-x + .72 - o, h + .035, b - .02), S, M('#a5a6a4'), skip='tb', flat=True) for h in [h0 + 1.15 * j for j in range(1, int((h1 - h0) / 1.15) + 1) if h0 + 1.15 * j < h1 - .3]]
    # 북쪽 모서리를 감싸는 위 상자(왼쪽이 높고 오른쪽으로 낮아진다), 가운데 띠, 먼 끝의 상자
    for z0, z1, h1 in ((0., 6.2, T), (6.3, 14.8, T - .5), (14.9, 20.4, T - 1.2)): box(z0, z1, y + 9.4 if z0 < 10 else y + 8.6, h1, .75, 6. if z0 < 1 else 1.)
    box(0, 4.6, y + 3.1, y + 5.6, .55); box(4.7, 12.2, y + 3.1, y + 5.4, .7); box(17.2, 20.6, y + 3., y + 8.4, .5); box(20.7, l, y + 5.6, y + 12.6, .6, 4.); box(16.6, 21., y + .2, y + 3., .35)
    s.box((-x + .3, y + 9.4, d - .75), (x - .3, T, d), S, P_(C), step=3); s.box((-x + .3, y + 3.1, d - .75), (x - 4., y + 5.6, d + .1), S, P_(C), step=3); s.box((-x + 1., y + 9.4, -d + .2), (x - .3, T - 1.4, -d + .9), S, P_(C), step=3)
    F = f['w']; G = out(F, .03); G.glaze(11.6, 16.2, y + .4, y + 9.3, 4, [1.] * 7, '#c3cbcc', '#7fb0be', bar=.06, vary=.15); G.glaze(17., 19.4, y + 8.5, y + 10.4, 3, [1], K, '#6f9aa8', bar=.06); [G.slab(p, p + .12, a, b, 0, .06, S, M(K)) for p, a, b in ((4., y + 5.6, y + 9.4), (10.8, y + 5.4, y + 9.4), (16.7, y + 3., y + 8.6))]; G.rect(20.9, 22.4, y + .2, y + 2.6, S, M('#3c4042'), .03); G.rect(1.2, 2.1, y + .2, y + 2.3, S, M('#c4c5c3'), .03)
    H = out(f['n'], .03); L = w - 1.2; H.glaze(L * .56, L * .56 + .8, y + 5.7, y + 9.3, 1, [1.] * 3, '#b9c2c3', '#6d8d98', bar=.06); H.slab(L * .3, L * .3 + .12, y + 5.6, y + 9.4, 0, .06, S, M(K))
    E_ = out(f['e'], .03); [E_.glaze(p, p + 3.4, y + 3.6 * v + 1., y + 3.6 * v + 3., 3, [1], '#b9c2c3', '#6d8d98', bar=.06) for v in range(3) for p in (3., 10., 17.)]; base(s, w - 1.3, l - 1.3, y0, y); s.fine and [F.rect(0, l - 1.4, y + h, y + h + .03, S, M('#a5a6a4'), .012, flat=True) for h in (1.6, 6.6, 7.7, 8.7)]
def museum(s, w, l, F_, y, y0):
    """10.51km 오른쪽: 붉은 벽돌 2층. 앞면 두 끝이 앞으로 나와 작은 박공을 이고, 위층은 밝은 돌, 기와빛 지붕. 용마루는 길이를 따른다"""
    x, d = w / 2, l / 2; X = -x + 2.4; T = y + 6.8; RF = '#9c4f36'; f = block(s, X, x, -d, d, y0, T, S, P_('#8a6154')); BK, ST = '#85675a', '#b5a596'
    for q, F, L in (('w', f['w'], l), ('e', f['e'], l), ('n', f['n'], x - X), ('s', f['s'], x - X)):
        bricks(F, 0, L, y0, y + 4.4, BK, .02); bricks(F, 0, L, y + 4.4, T, ST, .02); F.slab(0, L, y + 4.35, y + 4.5, 0, .07, S, M('#a58f80')); G = out(F, .04); n = max(2, round((L - (11.4 if q == 'w' else 1)) / 2.7)); a0 = 5.7 if q == 'w' else .5; W = (L - 2 * a0) / n
        for j in range(n): a = a0 + W * (j + .5); win(G, a - .5, a + .5, y + 5., y + 6.1, 2, '#e2e2de', GL, '#d6d2c8'); G.slab(a - .62, a + .62, y + 1.1, y + 2.4, 0, .05, S, M('#d9d8d3')); G.slab(a - .7, a + .7, y + 2.4, y + 2.75, 0, .3, S, M('#6b5348'))
    peak(s, X, (X + x) / 2, x, -d, d, T, T + 2.6, T, M(ST), RF, '#7a4030', .45)
    for z0 in (-d, d - 5.2):
        g = block(s, -x, X + .2, z0, z0 + 5.2, y0, T, S, P_('#8a6154'))
        for q, L in (('w', 5.2), ('n', X + .2 + x), ('s', X + .2 + x)): bricks(g[q], 0, L, y0, y + 4.1, BK, .02); bricks(g[q], 0, L, y + 4.1, T, ST, .02)
        ridge(s, -x, X + 3.6, z0, z0 + 5.2, T, 1.5, RF, M(ST), '#8d7f74', .3); G = out(g['w'], .04); G.glaze(1.4, 3.8, y + .1, y + 3.3, 4, [1.] * 5, '#dcd9cd', '#8b9289', bar=.06); win(G, 1.9, 3.3, y + 4.9, y + 6.4, 2, '#e2e2de', GL); G.slab(1.75, 3.45, y + 6.4, y + 6.75, 0, .4, S, M('#2f4a3c'))
        s.box((-x - 1.1, y + 4., z0 - .5), (X + .3, y + 4.35, z0 + 5.7), S, P_('#b9aa9a')); rails(s, [(X, z0 - .4), (-x - 1., z0 - .4), (-x - 1., z0 + 5.6), (X, z0 + 5.6)], y + 4.35, .95, '#3a3533', gap=.3, k=.03)
    s.box((x - 5., T + .6, d - 9.), (x - 4., T + 2.9, d - 8.), 'concrete', P_('#8a5a4a'))
def slats(s, w, l, F_, y, y0):
    """11.14km 왼쪽: 밝은 벽돌 4층(2025-11 참고 자료에서 센 창 네 줄). 앞채의 두 끝과 지붕 위를 짙은 세로 살이 두르고, 맨 위층은 좁고 긴 창이 둘씩. 북쪽 9.6m 는 물러나 있고 그 앞에 드나드는 문이 선다"""
    x, d = w / 2, l / 2; T = y + 12.6; C, K, N = '#cdb698', '#34363a', 9.6; e = d - N; L = l - N
    f = block(s, -x, x - 1., -d, e, y0, T, S, P_(C), '#d9dbdb'); g = block(s, -x, x - 6., e, d, y0, T, S, P_(C), '#d9dbdb'); base(s, w - .9, l, y0, y)
    for x1, z0, z1 in ((x - 1., -d, e), (x - 6., e, d)): [s.box(a, b, S, P_('#4a4c4f'), step=5) for a, b in (((-x, T - .1, z0), (-x + .2, T + .3, z1)), ((x1 - .2, T - .1, z0), (x1, T + .3, z1)))]
    [s.box((-x, T - .1, z), (x - 1. if z < e else x - 6., T + .3, z + .2), S, P_('#4a4c4f'), step=5) for z in (-d, d - .2)]
    for F, W in ((f['w'], L), (f['s'], w - 1.), (g['w'], N), (g['n'], w - 6.), (g['e'], N)):
        bricks(F, 0, W, y0, T, C, .02); G = out(F, .04); n = max(1, round(W / 4.6)); [win(G, W * (j + .5) / n - .65, W * (j + .5) / n + .65, y + 3. * v + 1.1, y + 3. * v + 2.5, 2, '#5a5e60') for v in range(4) for j in range(n) if s.fine or F is not f['w']]
    F = f['e']; a, b = 5.8, L - 2.7; bricks(F, 0, L, y0, T, C, .02); G = out(F, .04); n = 6; W = (b - a) / n
    for j in range(n):
        c = a + W * (j + .5)
        for v in range(3): win(G, c - .62, c + .62, y + 2.95 * v + 1.1, y + 2.95 * v + 2.5, 2, '#4d5255', '#4f6e82')
    for j in range(5):   # 맨 위층은 좁고 긴 창 다섯 쌍
        c = a + W * (j * 1.17 + .66); [(G.rect(p, p + .72, y + 9.6, y + 11.9, S, M('#5b4b38'), .0), G.glaze(p + .08, p + .64, y + 9.6, y + 10.7, 1, [1], '#4d5255', '#5f7f92', bar=.05)) for p in (c - 1.05, c + .35)]
    # 짙은 살: 왼쪽(남쪽) 끝, 오른쪽 끝, 지붕 위의 띠
    for z0, z1, o in ((-d - .2, -d + 5.2, .5), (e - 2.4, e + .3, .2)):
        s.box((x - 1., y0, z0), (x - 1. + o, T + 1.4, z1), S, M('#26282b'), step=4); n = round((z1 - z0) / (.38 if s.fine else 1.2)); [s.box((x - 1. + o, y + .2, z0 + (z1 - z0) * j / n), (x - .88 + o, T + 1.4, z0 + (z1 - z0) * j / n + (.13 if s.fine else .5)), S, M(K), skip='tb', flat=True) for j in range(n)]
    B = L - 7.6; n = round(B / (.5 if s.fine else 2.)); [s.bar((x - 1., T + .25, -d + 5.2 + B * j / n), (x - 1., T + 1.4, -d + 5.2 + B * j / n), .09, .09, S, M(K)) for j in range(n + 1)]; [s.bar((x - 1., T + h, -d), (x - 1., T + h, e), .14, .14, S, M(K)) for h in (.3, 1.4)]
    # 드나드는 문 건물 둘(짙은 회색 타일 틀, 안이 트여 있다). 자리는 참고 자료, 높이와 깊이는 어림
    def gate(x0, x1, z0, z1, h, k0, k1):
        q = '#66696b'; H = y + h; t = y + h * .64; [s.box((x0, y0, a), (x1, H, b), S, P_(q), step=3) for a, b in ((z0, z0 + k0), (z1 - k1, z1))]; s.box((x0, t, z0 + k0), (x1, H, z1 - k1), S, P_(q), step=3); s.box((x0, y0, z0 + k0), (x0 + .25, t, z1 - k1), S, M('#232527')); s.box((x1 - 2.2, y + 2.5, z0 + k0), (x1 - 1.6, y + 2.95, z1 - k1), S, M('#3a3d40'))
    gate(x - 5.9, x - .4, e + .4, d + .3, 6.4, 1.8, .8); gate(-5.4, x - 5.4, -d - 14., -d - 8.6, 5.4, .6, .8)


def eaves(s, w, l, F_, y, y0):
    """11.71km 왼쪽: 베이지색 벽돌 4층. 넓게 나온 붉은 갈색 처마 밑, 짙은 기와 지붕과 작은 박공창 셋, 둥근 발코니 턱, 1층은 짙은 유리"""
    x, d = w / 2, l / 2; T = y + 13.2; C = '#bfa47c'; f = block(s, -x, x, -d, d, y0, T, S, P_(C)); base(s, w, l, y0, y); hip(s, -x, x, -d, d, T + .5, 2.4, '#4b5250', 1.7, 1., rib=False, sof='#6d3527'); s.box((-x - 1.5, T + .2, -d - 1.5), (x + 1.5, T + .5, d + 1.5), S, M('#7b4031'), step=4)
    for q, F, L in faces(f, w, l):
        bricks(F, 0, L, y0, T, C, .02); G = out(F, .04); n = max(2, round(L / 3.9))
        if q == 'e': G.rect(.6, L - .6, y + .2, y + 3.3, S, M('#3f3a34'), .0); G.glaze(1., L - 1., y + .4, y + 2.9, round(L / 1.5), [1], '#2f3331', '#3f6a62', bar=.07); G.slab(.2, L - .2, y + 3.3, y + 3.75, 0, 1.1, S, M('#5c5048'))
        for v in range(1, 4):
            for j in range(n):
                a = L * (j + .5) / n; win(G, a - .8, a + .8, y + 3.2 * v + 1.3, y + 3.2 * v + 2.75, 2, '#d8d5cb'); q in 'ew' and G.slab(a - 1.35, a + 1.35, y + 3.2 * v + .75, y + 3.2 * v + 1.15, 0, .55, S, P_('#8d8478'))
    for z in (-l * .24, 0, l * .24):
        for k in (-1, 1): ridge(s, *sorted((k * (x + .6), k * (x - 3.4))), z - 1.1, z + 1.1, T + 1.2, .9, '#4b5250', M('#d2c8b4'), '#5a4238', .25); s.box((min(k * (x + .5), k * (x - 3.)), T + .5, z - 1.), (max(k * (x + .5), k * (x - 3.)), T + 1.2, z + 1.), S, M('#d2c8b4'), skip='tb')
    # 북동쪽 모서리의 둥근 벽돌 탑과 그 위의 글자 없는 검은 상자(2025-11 참고 자료, 높이는 어림)
    from buildings_bukhangang_gapyeong import prism
    n = 14; prism(s, [(x - 1.6 + 2.9 * math.cos(math.tau * j / n), d - .6 + 2.9 * math.sin(math.tau * j / n)) for j in range(n)], y0, T + 3.4, C, '#6b6257'); prism(s, [(x - 1.6 + 3.1 * math.cos(math.tau * j / n), d - .6 + 3.1 * math.sin(math.tau * j / n)) for j in range(n)], T + 2.9, T + 3.5, '#6d5a48', '#6b6257'); s.box((x - 3.9, T + 3.9, d - 3.), (x + 1.1, T + 6.1, d + 2.1), S, M('#26282a')); [s.box((x + a - .15, T + 3.4, d + b - .15), (x + a + .15, T + 3.9, d + b + .15), S, M('#26282a')) for a in (-3.4, .5) for b in (-2.5, 1.6)]
def corner(s, w, l, F_, y, y0):
    """12.19km 오른쪽 네거리 가게: 벽돌 2층. 1층은 밝은 돌기둥 사이 유리와 파란 차양, 위는 줄눈이 다른 세로 띠와 세 창, 오른쪽 끝은 조금 물러난 3층 계단실"""
    x, d = w / 2, l / 2; T = y + 8.9; z = -d + 1.8; C, K = '#a88a72', '#746a62'; f = block(s, -x, x, z, d, y0, T, S, P_(C), '#4f9a72'); g = block(s, -x + 1.4, x, -d, z + .1, y0, T + .1, S, P_(C), '#4f9a72'); L = d - z; F = f['w']
    for H, W in ((F, L), (f['n'], w), (f['e'], L)): bricks(H, 0, W, y0, T, C, .02)
    for q, W in (('w', z + d), ('e', z + d), ('s', w - 1.4)): bricks(g[q], 0, W, y0, T + .1, C, .02); g[q].slab(-.1, W + .1, T - .35, T + .3, 0, .22, S, M('#d3d3cf')); n = max(1, round(W / 3.2)); [win(out(g[q], .04), W * (j + .5) / n - .75, W * (j + .5) / n + .75, y + 2.95 * v + .8, y + 2.95 * v + 2.3, 2, '#d9dbd8', '#4f8078') for v in range(3) for j in range(n)]
    G = out(F, .04); F.slab(-.1, L + .1, T - .05, T + .3, 0, .1, S, M('#a9a39a')); G.rect(0, L, y0, y + 3.95, S, P_('#aaa69e'), .0); G.slab(-.1, L + .1, y + 3.7, y + 4., 0, .35, S, M('#b5b1a8'))
    for a, b in ((.1, .24), (.385, .605), (.75, .89)): bricks(G, L * a, L * b, y + 4.2, T - .3, K, .01); F.pipe(.25, y + .3, T, '#a5a8a7', .05)
    for a, b, n, h0, h1 in ((.13, .24, 2, 5.4, 7.), (.4, .6, 2, 4.9, 7.2), (.76, .87, 2, 5.4, 7.)): win(out(G, .02), L * a, L * b, y + h0, y + h1, n, '#e0e2df', '#4f9aa6')
    for a, b in ((.08, .31), (.36, .65), (.7, .94)): G.glaze(L * a, L * b, y + .2, y + 2.75, 4, [1], '#b9bcba', '#5b6f76', bar=.07)
    [G.slab(L * p - .28, L * p + .28, y0, y + 3.7, 0, .12, S, P_('#b9b5ac')) for p in (.025, .335, .675, .975)]; G.slab(L * .04, L * .31, y + 3.05, y + 3.6, .05, .12, S, M('#4f8f9d')); G.slab(L * .7, L * .96, y + 3.05, y + 3.6, .05, .12, S, M('#4f8f9d')); G.slab(L * .33, L * .67, y + 2.95, y + 4.05, .1, .55, S, M('#8f8b84'))
    for a, b, o in ((.02, .33, 1.5), (.7, .93, .5)): p = [G.at(L * a, y + 3.05, .1), G.at(L * b, y + 3.05, .1), G.at(L * b, y + 2.45, o), G.at(L * a, y + 2.45, o)]; s.quad(p, (G.n[0], 1.5, G.n[1]), S, M('#1f3a78'), flat=True); s.quad([(u, v - .03, t) for u, v, t in p], (-G.n[0], -1.5, -G.n[1]), S, M('#172b58'), flat=True)
    X = -x; s.box((X - .9, y + 4., d - L * .63), (X, y + 4.15, d - L * .37), S, M('#8f8b84')); rails(s, [(X, d - L * .37), (X - .85, d - L * .37), (X - .85, d - L * .63), (X, d - L * .63)], y + 4.15, 1., '#3a3b3d', gap=.25, k=.03)
    for q, W in (('n', w), ('e', L)): n = round(W / 4.2); [win(out(f[q], .04), W * (j + .5) / n - .8, W * (j + .5) / n + .8, y + h, y + h + 1.5, 2, '#d9dbd8', '#4f8078') for h in (1.2, 5.3) for j in range(n)]
    [s.box(a, b, S, M('#cfd4cd')) for a, b in (((-x, T, z), (-x + .2, T + .5, d)), ((-x, T, d - .2), (x, T + .5, d)), ((x - .2, T, z), (x, T + .5, d)))]
def blank(s, w, l, F_, y, y0, line=False):
    """12.88km 오른쪽에 나란한 흰 4층 셋: 길 쪽은 작은 창만 한 줄, 지붕 둘레는 붉은 기와 테, 1층은 가게 유리. 첫 채에는 가는 붉은 줄무늬"""
    x, d = w / 2, l / 2; T = y + 12.6; C, R = '#cdcdd0', '#b5322f'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#d5dfdb'); base(s, w, l, y0, y); [s.box((a - .25, y, b - .25), (a + .25, T, b + .25), S, P_('#a9a9ab'), skip='tb') for a in (-x, x) for b in (-d, d)]
    # 붉은 기와 테: 밖으로 기운 네 면
    q = [(-x, -d), (x, -d), (x, d), (-x, d)]
    for (a, b), (c, e) in zip(q, q[1:] + q[:1]):
        k = lambda p, o: p + math.copysign(o, p); P = lambda o, h: ((k(a, o), h, k(b, o)), (k(c, o), h, k(e, o))); n = (a + c, 0, b + e); m = math.hypot(*n[::2]); n = (n[0] / m, .55, n[2] / m); (p0, p1), (r0, r1) = P(1., T - .15), P(-.1, T + 1.); s.quad([p0, p1, r1, r0], n, S, M(R), step=3); (u0, u1) = P(0., T - .75); s.quad([p0, p1, u1, u0], (n[0], -1, n[2]), S, M('#b9b9ba'), step=3); (v0, v1) = P(-.5, T); (w0, w1) = P(-.1, T + 1.); s.quad([w0, w1, v1, v0], (-n[0], .3, -n[2]), S, M('#d8d4cc'), step=3)
    F = f['w']; L = l; G = out(F, .03); [win(G, L * .4, L * .4 + .75, y + 3.1 * v + 1.3, y + 3.1 * v + 2.1, 2, '#e3e5e4') for v in (1, 2, 3)]
    if line:
        for h in (9.3, 6.2): [s.bar(G.at(L * p0, y + h0, .03), G.at(L * p1, y + h1, .03), .36, .08, S, M('#b02f3a')) for p0, h0, p1, h1 in ((.018, h, .565, h), (.56, h, .732, h - 2.2), (.728, h - 2.2, .885, h), (.88, h, .982, h))]
    G.rect(.3, L - .3, y + .1, y + 3.1, S, M('#8d8f90'), .0); [G.glaze(L * a, L * b, y + .25, y + 2.5, 4, [1], '#5d6163', '#566269', bar=.07) for a, b in ((.05, .5), (.55, .93))]; G.slab(.2, L - .2, y + 2.55, y + 2.75, 0, .7, S, M('#6b4a45'))
    for q in 'sn':   # 옆면: 층마다 창(어림)
        H = out(f[q], .03); [win(H, w * p - .9, w * p + .9, y + 3.1 * v + .9, y + 3.1 * v + 2.3, 2, '#dfe1e0') for v in range(4) for p in (.17, .39, .61, .83)]
    H = out(f['e'], .03); [win(H, l * p - .7, l * p + .7, y + 3.1 * v + .9, y + 3.1 * v + 2.2, 2, '#dfe1e0') for v in range(4) for p in (.25, .75)]
def blank1(*a): blank(*a, line=True)
def frame(s, w, l, F_, y, y0):
    """12.99km 왼쪽의 두 채: 밝은 콘크리트 기둥과 들보의 큰 틀, 그 안으로 물러난 유리벽 세 층, 맨 위 칸은 하늘이 보이는 빈 틀"""
    x, d = w / 2, l / 2; H = [0., 4.1, 7.8, 11.5]; T = y + 15.4; C = '#aeaaa3'; r = 1.1; g = block(s, -x + r, x - r, -d + r, d - r, y0, y + H[3], S, M('#3f4549'), '#dfe3e2')
    for h in H[1:]: s.box((-x + .1, y + h - .55, -d + .1), (x - .1, y + h, d - .1), S, P_('#77777a'), step=4)
    s.box((-x + .3, y0, -d + .3), (x - .3, y + .15, d - .3), 'concrete', P_('#85827b'), step=4)
    for q, F, L in faces(g, w - 2 * r, l - 2 * r):
        G = out(F, .03); n = max(2, round(L / 1.1))
        for a, b in zip(H, H[1:]): G.glaze(.1, L - .1, y + a + .2, y + b - .6, n, [.35, 1.], '#33393d', '#5f93a3', '#55808f', bar=.06, vary=.2)
        if q in 'sn' and L > 9 or q in 'ew': o = out(F, r - .2); [o.glaze(0, L, y + h, y + h + 1.05, max(2, round(L / 2.2)), [1], '#a9b6b8', '#86aeb5', bar=.04, deep=.04) for h in H[1:]]
    def posts(L): n = max(2, round(L / (3.4 if L < 20 else 4.6))); return [-L / 2 + .35 + (L - .7) * j / n for j in range(n + 1)]
    for k in (-1, 1):
        [s.box((min(k * x, k * (x - .7)), y0, z - .35), (max(k * x, k * (x - .7)), T, z + .35), S, P_(C), skip='b', step=3) for z in posts(l)]; [s.box((a - .35, y0, min(k * d, k * (d - .7))), (a + .35, T, max(k * d, k * (d - .7))), S, P_(C), skip='b', step=3) for a in posts(w)[1:-1]]
        s.box((-x, T - .7, min(k * d, k * (d - .7))), (x, T, max(k * d, k * (d - .7))), S, P_(C), step=3); s.box((min(k * x, k * (x - .7)), T - .7, -d), (max(k * x, k * (x - .7)), T, d), S, P_(C), step=3)
    s.box((-x * .4, y + H[3], -d * .1), (x * .45, y + H[3] + 2.9, d * .3), S, P_('#c9cccb'))
def deck(s, w, l, F_, y, y0):
    """22.19km 왼쪽: 두 층 모두 베이지색 벽. 위층 앞에 받침대로 받친 긴 발코니와 난간, 흰 틀 창, 평지붕 난간. 지붕 북동쪽 끝의 태양광 판은 참고 자료"""
    x, d = w / 2, l / 2; T = y + 7.4; C = '#cfb084'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#cfd6da'); m = '#8f8a83'
    for q, F, L in faces(f, w, l):
        G = out(F, .03); n = max(2, round(L / 4.6)); [win(G, L * (j + .5) / n - 1.15, L * (j + .5) / n + 1.15, y + h, y + h + 1.6, 3, '#dfe2e0', '#5b7477', '#b59c78') for h in (1., 4.75) for j in range(n)]; F.slab(-.05, L + .05, T - .3, T + .12, 0, .08, S, M('#a9a7a3')); s.fine and [F.pipe(L * p, y, T - .3, '#c5b08e', .05) for p in (.2, .5, .8)]
    s.box((x, y + 3.55, -d - 1.6), (x + 1.7, y + 3.85, d + 1.6), S, P_('#a89a85'), step=3); [s.box((-x, y + 3.55, min(k * d, k * (d + 1.6))), (x, y + 3.85, max(k * d, k * (d + 1.6))), S, P_('#a89a85'), step=3) for k in (-1, 1)]
    n = round(l / 4.6); [s.bar((x, y + 2.7, -d + l * j / n), (x + 1.4, y + 3.5, -d + l * j / n), .3, .3, S, P_(C)) for j in range(n + 1)]
    rails(s, [(-x, d + 1.5), (x + 1.6, d + 1.5), (x + 1.6, -d - 1.5), (-x, -d - 1.5)], y + 3.85, 1.05, m, gap=.3, k=.03); rails(s, [(-x, d - .1), (x - .1, d - .1), (x - .1, -d + .1), (-x, -d + .1)], T + .1, .9, m, gap=.9, k=.03)
    sun(s, -x + 1., x - 1., d - 9., d - 2., T + .5, T + 1.6); base(s, w, l, y0, y)
def awn(s, G, a, b, h1, h0, o, c):
    """벽에서 앞으로 기운 차양 천"""
    p = [G.at(a, h1, .05), G.at(b, h1, .05), G.at(b, h0, o), G.at(a, h0, o)]; s.quad(p, (G.n[0], 1.5, G.n[1]), S, M(c), flat=True); s.quad([(u, v - .03, t) for u, v, t in p[::-1]], (0, -1, 0), S, M(c), flat=True)
    G.slab(a, b, h0 - .22, h0, o - .03, o, S, M(c), skip='')
def duo(s, w, l, F_, y, y0):
    """11.744km 왼쪽: 벽돌 2층 상가. 남쪽 끝에 조금 높은 계단실, 위층은 창 네 칸, 층 사이에 글자 없는 자주색 띠, 1층은 유리. 지붕 턱이 앞으로 나온다(2025-11 참고 자료)"""
    x, d = w / 2, l / 2; T = y + 7.8; C, K = '#9a7a66', '#7d5a49'; z = -d + 2.9; f = block(s, -x, x, z, d, y0, T, S, P_(C), '#6f7370'); g = block(s, -x + .4, x - .3, -d, z, y0, y + 9.5, S, P_(C), '#9a9a92'); base(s, w, l, y0, y)
    for q, F, L in faces(f, w, d - z): bricks(F, 0, L, y0, T, C if q == 'e' else K, .02); F.slab(-.1, L + .1, T - .95, T + .15, 0, .22, S, M('#a3705a'))
    for q, F, L in faces(g, w - .7, z + d): bricks(F, 0, L, y0, y + 9.5, C if q == 'e' else K, .02); F.slab(-.1, L + .1, y + 9.2, y + 9.55, 0, .2, S, M('#a3705a'))
    H = out(g['e'], .04); win(H, .8, 2.2, y + 4.9, y + 6.4, 2, '#d9dcd9', '#4e8c9a'); H.rect(.9, 1.9, y + 7.9, y + 9., S, M('#3b3835'), .0); H.rect(.6, 2.2, y + .3, y + 2.3, S, M('#4c4a46'), .0); H.slab(0, 2.9, y + 3.1, y + 3.5, 0, .25, S, M('#b9b2a6'))
    F = out(f['e'], .04); L = d - z; [win(F, L * p - 1., L * p + 1., y + 4.7, y + 6.2, 3, '#d5d3ca', '#8a8778') for p in (.14, .39, .63, .85)]; F.slab(0, L * .98, y + 3.1, y + 4.3, 0, .3, S, M('#b55f86'))
    for a, b, c, n in ((.04, .24, '#b06a90', 2), (.29, .48, '#23282a', 4), (.53, .74, '#5d686b', 3), (.79, .96, '#b06a90', 2)): F.glaze(L * a, L * b, y + .45 if n != 4 else y + .1, y + 2.75, n, [1], '#c5c6c2' if n != 4 else '#2c3032', c, bar=.07)
    for q, W in (('n', w), ('w', L)): n = round(W / 4.4); G = out(f[q], .04); [win(G, W * (j + .5) / n - .7, W * (j + .5) / n + .7, y + h, y + h + 1.2, 2, '#cfd1cc') for h in (1.4, 4.8) for j in range(n)]
def trio(s, w, l, F_, y, y0):
    """11.764km 왼쪽: 벽돌 3층 상가. 창 띠 사이에 글자 없는 초록 띠와 크림색 띠, 1층은 붉은 기둥 사이 유리와 낡은 차양, 북쪽 끝에 세로 유리 줄의 높은 계단실, 흰 지붕 턱(2025-11 참고 자료)"""
    x, d = w / 2, l / 2; T = y + 11.6; C, K = '#a5846e', '#6d5144'; z = d - 2.8; f = block(s, -x, x, -d, z, y0, T, S, P_(C), '#b5b0a6'); g = block(s, -x + 1.5, x + .15, z, d, y0, y + 14.3, S, P_(C), '#b7b2aa'); base(s, w, l, y0, y)
    for q, F, L in faces(f, w, z + d): bricks(F, 0, L, y0, T, C if q == 'e' else K, .02); F.slab(-.25, L + .25, T - .1, T + .3, 0, .35, S, M('#dcd9d2'))
    for q, F, L in faces(g, w - 1.35, d - z): bricks(F, 0, L, y0, y + 14.3, C if q == 'e' else K, .02); F.slab(-.25, L + .25, y + 14.1, y + 14.5, 0, .35, S, M('#dcd9d2'))
    F = out(f['e'], .04); L = z + d; q = lambda p: L * p
    for p, b in ((.13, 1.45), (.53, 1.85)): win(F, q(p) - b, q(p) + b, y + 9.3, y + 10.8, 3 if b < 1.6 else 4, '#6b5f55', '#4f5a5c')
    win(F, q(.9) - .2, q(.9) + .2, y + 9.3, y + 10.8, 1, '#6b5f55', '#4f5a5c'); rails(s, [F.at(q(.53) - 1.9, 0, .3)[::2], F.at(q(.53) + 1.9, 0, .3)[::2]], y + 9.2, .7, '#3a3b3d', gap=.3, k=.03)
    F.slab(.05, L - .05, y + 7.45, y + 8.85, 0, .22, S, M('#1f7a5e')); [win(F, q(p) - 1.4, q(p) + 1.4, y + 5.6, y + 7.25, 3, '#77695c', '#4a5557') for p in (.14, .39, .63, .87)]
    F.slab(.1, L * .49, y + 3.55, y + 5.3, 0, .28, S, M('#e3dcae')); F.slab(L * .56, L * .96, y + 3.65, y + 5.2, 0, .24, S, M('#ded9c0'))
    for a, b, c in ((.06, .24, '#c9c6b8'), (.3, .48, '#e2e2dc'), (.53, .72, '#5c625c'), (.76, .95, '#5c625c')): F.glaze(q(a), q(b), y + .3, y + 2.95, 3, [1], '#b7b3a6', c, bar=.07)
    [F.slab(q(p), q(p) + .75, y0, y + 3.4, 0, .16, S, P_('#8d3129')) for p in (0, .245, .485)]; awn(s, F, q(.52), L, y + 3.5, y + 3., 1.3, '#8c8574')
    H = out(g['e'], .04); H.glaze(1., 1.9, y + 3.4, y + 13.4, 1, [1.] * 7, '#4a4744', '#46525a', bar=.07); H.glaze(.35, 2.4, y + .1, y + 2.6, 2, [1], '#2f3331', '#2a3a34', bar=.07); H.slab(.2, 2.6, y + 2.65, y + 3.1, 0, .2, S, M('#7b2b2b'))
    s.box((x + .2, y + 7.6, d - .05), (x + 1., y + 11.9, d + .2), S, M('#d3d6d8')); s.box((x + .2, y + 4.2, d - .05), (x + .85, y + 7.2, d + .2), S, M('#d7c72e'))
    n = 3; G = out(f['w'], .04); [win(G, L * (j + .5) / n - .8, L * (j + .5) / n + .8, y + h, y + h + 1.3, 2, '#cfd1cc') for h in (1.4, 5.7, 9.3) for j in range(n)]
    s.box((-x + .6, T + .1, z - 6.), (-x + 3., T + 2., z - 3.6), S, P_('#e0e2e0'))
def attic(s, w, l, F_, y, y0):
    """12.244km 오른쪽: 붉은 벽돌 2층. 난간벽 위로 띄워 얹은 주황색 모임지붕이 넓게 나오고 그 밑은 트여 있다. 위층은 넓은 창, 층마다 글자 없는 흰 띠, 1층은 벽돌 기둥 사이 유리(2025-11 참고 자료). w, l 은 지붕 크기"""
    o = 1.; x, d = w / 2 - o, l / 2 - o; W, L = 2 * x, 2 * d; T = y + 7.2; C = '#7e3a30'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#6d6a66'); base(s, W, L, y0, y); E = T + 1.5
    hip(s, -x, x, -d, d, E, 1.5, '#e8873c', o, 1., rib=False, sof='#6f6c68'); [s.box(a, b, S, M('#8f9698')) for a, b in (((-x - o, E - .12, -d - o), (-x - o + .12, E + .16, d + o)), ((x + o - .12, E - .12, -d - o), (x + o, E + .16, d + o)), ((-x - o, E - .12, -d - o), (x + o, E + .16, -d - o + .12)), ((-x - o, E - .12, d + o - .12), (x + o, E + .16, d + o)))]
    n = 5; [s.bar((k * (x - .15), T, -d + .15 + (L - .3) * j / n), (k * (x - .15), E, -d + .15 + (L - .3) * j / n), .12, .12, S, M('#5b4540')) for k in (-1, 1) for j in range(n + 1)]; s.box((-x + .02, T, -d + .02), (-x + 3.4, E - .05, -d + 3.6), S, P_(C)); [s.bar((-x, E - .1, -d + L * j / n), (x, E - .1, -d + L * j / n), .1, .18, S, M('#5b4540')) for j in range(n + 1)]
    for q, F, k in faces(f, W, L): bricks(F, 0, k, y0, T, C, .02); F.slab(-.03, k + .03, T - .12, T + .05, 0, .06, S, M('#8f4a3e'))
    F = out(f['w'], .04); q = lambda p: L * p
    for a, b, n in ((.04, .25, 4), (.285, .51, 4), (.54, .77, 4), (.84, .935, 2)): F.rect(q(a) - .1, q(b) + .1, y + 3.95, y + 5.35, S, M('#4a2620'), .0); F.glaze(q(a), q(b), y + 4.05, y + 5.25, n, [1], '#77695e', '#7c8a90', bar=.06)
    F.slab(q(.085), q(.905), y + 5.55, y + 6.75, 0, .22, S, M('#d9dce6'))
    for a, b in ((.025, .235), (.285, .5), (.53, .755)): F.glaze(q(a), q(b), y + .15, y + 2.35, 4, [1], '#b9bdbb', '#7d9dab', bar=.07)
    F.glaze(q(.8), q(.935), y + .1, y + 2.5, 2, [1], '#59483c', '#26221f', bar=.08); F.slab(q(.25), q(.52), y + 2.55, y + 3.05, 0, .5, S, M('#8f948f')); F.slab(q(.31), q(.45), y + 2.58, y + 3.02, .5, .56, S, M('#2f3538')); F.slab(q(.78), q(1.), y + 2.6, y + 3.1, 0, .7, S, M('#b9b4a8'))
    s.box((-x - .95, y + 2.4, d - .15), (-x - .05, y + 5.4, d + .1), S, M('#d9dce6')); G = out(f['n'], .04)
    [win(G, W * a, W * b, y + 4., y + 5.4, 3, '#3a3634', '#9fb2b8') for a, b in ((.05, .28), (.36, .6), (.66, .9))]; G.slab(W * .33, W * .97, y + 5.6, y + 6.75, 0, .22, S, M('#d9dce6')); G.glaze(W * .66, W * .92, y + .8, y + 2.4, 2, [1], '#3a3634', '#262b2c', bar=.07); G.glaze(W * .5, W * .6, y + .1, y + 2.3, 1, [1], '#7d766a', '#8b8450', bar=.08); awn(s, G, W * .05, W * .62, y + 3.3, y + 2.85, 1.6, '#a8736a')
    G = out(f['s'], .04); [win(G, W * p - .6, W * p + .6, y + h, y + h + 1.1, 2, '#c9ccc9', '#55646b') for h in (1.4, 4.4) for p in (.35, .72)]; G = out(f['e'], .04); [win(G, L * p - .8, L * p + .8, y + 4.2, y + 5.4, 2, '#c9ccc9', '#55646b') for p in (.2, .5, .8)]
def bands(s, w, l, F_, y, y0):
    """15.79km 오른쪽 숙박 건물: 검은 벽에 보라, 노랑, 분홍 세로 띠와 창, 남쪽 벽의 노랑과 보라 줄무늬, 빨간 높은 탑, 그 앞의 빨간 낮은 채, 지붕 위 난간과 살로 짠 틀. 바닥꼴은 참고 자료(2026-12), 색과 높이는 2015-07 참고 자료. 글자는 넣지 않는다"""
    x, d = w / 2, l / 2; T = y + 10.8; K, V, Y, R, N = '#1d2023', '#8f7fb8', '#d9b400', '#b8232b', '#c22f68'; f = block(s, -x, x, -d, d, y0, T, S, P_(K), '#2b3130'); base(s, w, l, y0, y)
    def cap(x0, x1, z0, z1, h): s.box((x0 - .55, h, z0 - .55), (x1 + .55, h + .22, z1 + .55), S, M(K))
    F = out(f['w'], .03); L = l
    for p, c in ((.12, V), (.31, Y), (.5, N), (.69, Y), (.88, V)):
        a, b = L * p - .7, L * p + .7; F.rect(a, b, y0, T - .1, S, M(c), .02); [win(F, a, b, y + h, y + h + 1.15, 3, '#e6e8e6', '#59666b') for h in (.95, 3.95, 6.95)]
    F = out(f['s'], .03); n = 5; k = (x - 1.2) / n; [F.rect(k * j, k * (j + 1), y0, T - .1, S, M(Y if j % 2 == 0 else V), .02) for j in range(n)]
    for q in 'en': F = out(f[q], .03); L = l if q == 'e' else w; m = 5; [(F.rect(L * (j + .5) / m - .7, L * (j + .5) / m + .7, y0, T - .1, S, M((V, Y, N, Y, V)[j]), .02), [win(F, L * (j + .5) / m - .7, L * (j + .5) / m + .7, y + h, y + h + 1.15, 3, '#e6e8e6', '#59666b') for h in (.95, 3.95, 6.95)]) for j in range(m)]
    cap(-x, x, -d, d, T); r = [(-x - .3, d + .3), (-x - .3, -d - .3), (x + .3, -d - .3), (x + .3, d + .3), (-x - .3, d + .3)]
    for a, b in zip(r, r[1:]):
        [s.bar((a[0], T + .22 + h, a[1]), (b[0], T + .22 + h, b[1]), .06, .06, S, M(K)) for h in (.3, .55, .8, 1.05)]; m = max(1, round(math.dist(a, b) / 1.6)); [s.bar((a[0] + (b[0] - a[0]) * j / m, T + .2, a[1] + (b[1] - a[1]) * j / m), (a[0] + (b[0] - a[0]) * j / m, T + 1.3, a[1] + (b[1] - a[1]) * j / m), .07, .07, S, M(K)) for j in range(m)]
    # 탑: 남쪽 면만 빨갛고 위에 작은 네모 무늬
    X0, X1, Z0, Z1, H = -1.2, 5.4, -d - .5, -d + 5.6, y + 16.4; g = block(s, X0, X1, Z0, Z1, y0, H, S, P_(K), '#2b3130'); G = out(g['s'], .03); W = X1 - X0; G.rect(0, W, y0, H - .1, S, M(R), .01); c = W / 6
    for i, j, q in ((0, 0, V), (1, 0, N), (4, 0, N), (5, 0, V), (0, 1, N), (1, 1, V), (3, 1, V), (4, 1, V), (5, 1, N), (0, 2, Y), (1, 2, '#cfd3e8'), (3, 2, '#cfd3e8'), (4, 2, '#cfd3e8'), (5, 2, Y), (0, 3, '#cfd3e8'), (1, 3, Y), (3, 3, Y), (4, 3, Y), (2, 4, Y)): G.rect(c * i, c * (i + 1), H - .1 - c * (j + 1), H - .1 - c * j, S, M(q), .02)
    cap(X0, X1, Z0, Z1, H); r = [(X0 + .5, Z0 + .3), (X1 - .4, Z0 + .3), (X1 - .4, Z1 - .5), (X0 + .5, Z1 - .5)]; U = H + 3.6
    for a, b in zip(r, r[1:] + r[:1]): [s.bar((a[0], H + .2 + 3.4 * j / 8, a[1]), (b[0], H + .2 + 3.4 * j / 8, b[1]), .07, .07, S, M(K)) for j in range(0, 9, 1 if s.fine else 2)]; [s.bar((a[0] + (b[0] - a[0]) * j / 4, H, a[1] + (b[1] - a[1]) * j / 4), (a[0] + (b[0] - a[0]) * j / 4, U, a[1] + (b[1] - a[1]) * j / 4), .1, .1, S, M(K)) for j in range(4)]
    # 앞의 낮은 채와 검은 담
    z = -d - 4.7; h = y + 4.7; g = block(s, -2.3, 4.5, z, Z0, y0, h, S, P_(R), '#2b3130'); cap(-2.3, 4.5, z, Z0 - .56, h); win(out(g['s'], .03), 1.6, 5.4, y + 1.7, y + 3.5, 4, '#e6e8e6', '#a9c8cc'); win(out(g['w'], .03), .9, 2.8, y + 2.2, y + 3.2, 3, '#2a2c2e', '#4a5357')
    s.box((-x, y0, z + .3), (-2.3, y + 2.6, z + .55), S, P_('#2c2f31'), step=3); s.box((-x, y0, z + .3), (-x + .25, y + 2.6, -d), S, P_('#2c2f31'), step=3)
    # 동쪽 차고 지붕
    s.box((x + .7, y + 2.7, -4.), (x + 5.7, y + 2.9, d + .6), S, M('#c3c9c8')); [s.bar((x + p, y0, q), (x + p, y + 2.7, q), .12, .12, S, M('#8d9394')) for p in (.9, 5.5) for q in (-3.8, 0, 4.4, d + .4)]
def wedge(s, w, l, F_, y, y0):
    """24.75km 왼쪽 네거리의 회색 돌판 2층: 다섯모 바닥. 1층은 검은 띠와 초록 차양의 가게, 긴 북동쪽 벽에는 빨간 띠와 차양, 남동쪽 벽은 짙은 돌과 세로 유리, 남쪽 끝 벽이 한 단 높다(2026-08 참고 자료). x 는 동, z 는 북"""
    from buildings_bukhangang_gapyeong import prism
    R = WEDGE; T = y + 8.2; C = '#6a6b6c'; D = '#6b7073'; H = lambda F, a, b, h0, h1: F
    W = prism(s, R, y0, T, C, '#d5d8d3'); E = []
    for i, (F, L) in enumerate(W):
        G = out(F, .03); front = i in FACE
        F.slab(-.02, L + .02, T - .1, T + .35, 0, .12, S, M('#c9c9c6'))
        if s.fine: [G.slab(0, L, y + h, y + h + .03, 0, .012, S, M('#8b8a88')) for h in (4.9, 5.6, 6.3, 7., 7.6)]; [G.slab(L * j / max(1, round(L / 1.5)), L * j / max(1, round(L / 1.5)) + .03, y + 4.3, T, 0, .012, S, M('#8b8a88')) for j in range(1, round(L / 1.5))]
        if not front: n = max(1, round(L / 5)); [win(G, L * (j + .5) / n - .9, L * (j + .5) / n + .9, y + 5., y + 6.4, 2, '#2f3437', '#4d6a70') for j in range(n)]; continue
        k = FACE[i]
        if k == 'se':   # 왼쪽(남쪽)에 세로 유리, 가운데 문, 창 하나. 남쪽 3분의 2 의 벽이 더 높다
            G.rect(0, L, y0, y + 3.6, S, P_(D), .01); a = L * .66; F.slab(0, a, T, y + 10.4, -.25, .02, S, P_(C), skip=''); s.bar(F.at(a, T + 1.1, -.15), F.at(a, T + 1.1, -4.), .2, 2.2, S, M(C)); s.bar(F.at(.1, T + 1.1, -.15), F.at(.1, T + 1.1, -4.), .2, 2.2, S, M(C))
            G.glaze(L * .1, L * .32, y + 1.9, y + 7.6, 2, [1.] * 5, '#26292b', '#2f5257', bar=.07); win(G, L * .45, L * .68, y + 4.9, y + 6.4, 2, '#26292b', '#4d6a70'); G.glaze(L * .46, L * .68, y + .1, y + 2.3, 2, [1], '#8d9293', '#3c4446', bar=.07); G.slab(L * .4, L * .72, y + 2.45, y + 2.75, 0, .9, S, M(D))
        elif k == 'e':
            G.rect(0, L, y + 4.85, y + 6.65, S, M(C), .0); win(G, L * .22, L * .82, y + 4.95, y + 6.5, 5, '#26292b', '#4d747a'); G.slab(0, L, y + 3.35, y + 4.4, 0, .35, S, M('#3d3f40')); awn(s, G, 0, L, y + 3.3, y + 2.65, 1.7, '#14564a')
            [G.slab(L * p, L * (p + .13), y + 3.65 + h, y + 3.8 + h, .35, .38, S, M(c)) for p in (.07, .8) for h, c in ((0, '#2f8a5a'), (.17, '#c23a2b'), (.34, '#d98a2e'))]; G.glaze(L * .04, L * .36, y + .3, y + 2.5, 2, [1], '#b7bcbc', '#7f9593', bar=.07); G.glaze(L * .4, L * .62, y + .15, y + 2.5, 2, [1], '#8d9293', '#3c4446', bar=.08); G.glaze(L * .66, L * .97, y + .3, y + 2.5, 2, [1], '#b7bcbc', '#7f9593', bar=.07)
            G.slab(-.2, L + .2, y0, y + .18, 0, 1.5, S, M('#5e4236'))
        else:
            a, b = L * .33, L * .78; [win(G, L * p - .5 * n, L * p + .5 * n, y + 4.95, y + 6.5, n, '#26292b', '#4d747a') for p, n in ((.17, 4), (.5, 4), (.72, 3), (.9, 4))]
            G.slab(0, a, y + 3.35, y + 4.4, 0, .35, S, M('#3d3f40')); awn(s, G, 0, a, y + 3.3, y + 2.65, 1.7, '#14564a'); G.slab(a + .2, b, y + 3.2, y + 4.5, 0, .4, S, M('#c4202f')); awn(s, G, a + .2, b, y + 3.15, y + 2.45, 1.9, '#c4202f'); G.slab(b + .1, L, y + 3.3, y + 4.4, 0, .3, S, M('#dcdedd'))
            for p, q, c in ((.02, .15, '#6f8583'), (.17, .31, '#6f8583'), (.36, .55, '#3c4446'), (.58, .76, '#5a3536'), (.8, .97, '#c9cfcc')): G.glaze(L * p, L * q, y + .3, y + 2.6, 3, [1], '#a9adad', c, bar=.07)
# 24.75km 바닥꼴(동, 북 m. 원점은 표의 자리)과 앞면의 번호
WEDGE, FACE = [(3.38, 39.76), (-2.04, 30.49), (-12.74, 28.67), (-13.0, 27.11), (-6.28, 21.64), (1.93, 20.91), (17.21, 36.51)], {3: 'se', 4: 'e', 5: 'ne'}
def hallred(s, w, l, F_, y, y0):
    """24.79km 왼쪽 마을 회관: 붉은 벽돌 2층, 층 사이의 회색 처마와 흰 띠, 남서쪽을 비우고 얹은 흰 3층과 붉은 박공지붕, 북동쪽 끝의 유리 계단실, 그 옆 붉은 지붕의 낮은 채(2026-08 참고 자료, 바닥꼴은 참고 자료)"""
    x, d = w / 2, l / 2; T = y + 7.6; C = '#8a4a39'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#c9cbc7'); base(s, w, l, y0, y)
    for q, F, L in faces(f, w, l):
        bricks(F, 0, L, y0, T, C, .02); F.slab(-.7, L + .7, T - .35, T + .75, 0, .7, S, P_(C)); F.slab(-.72, L + .72, T - .75, T - .35, 0, .72, S, M('#d9d8d2')); G = out(F, .04)
        if q in 'es': F.slab(-.8, L + (.8 if q == 's' else 0), y + 3.2, y + 3.45, 0, 1.3, S, M('#9aa09f')); awn(s, F, 0, L, y + 3.75, y + 3.45, 1.3, '#6f8482')
        n = round(L / 3.4) if q != 'n' else 0; [win(G, L * (j + .5) / n - .95, L * (j + .5) / n + .95, y + h, y + h + 1.55, 2, '#dfe2df', '#5c737a') for h in (1., 4.5) for j in range(n) if not (q == 'e' and j == 2 and h < 2)]
        if q == 'e': G.glaze(L * .5, L * .64, y + .1, y + 2.5, 2, [1], '#4c5152', '#39423f', bar=.07)
        if q == 'n': G.glaze(0, L * .72, y + 3.6, y + 6.8, 6, [1, 1, 1], '#4b4f50', '#6c7c7d', bar=.07); G.glaze(L * .1, L * .5, y + .1, y + 3.2, 4, [1, 1], '#4b4f50', '#59676a', bar=.07); win(G, L * .8, L * .94, y + 4.6, y + 6., 2, '#dfe2df', '#4f9a7a')
    z = -d + 3.6; g = block(s, -x + .5, x - .5, z, d - .4, T, T + 3., S, P_('#d8dad8')); peak(s, -x + .5, 0, x - .5, z, d - .4, T + 3., T + 4.9, T + 3., M('#d8dad8'), '#8f3f30', '#5a5450', .35)
    for q, F, L in faces(g, w - 1., d - .4 - z):
        G = out(F, .03); s.fine and [G.slab(0, L, T + h, T + h + .03, 0, .012, S, M('#b5b8b6')) for h in (.6, 1., 1.4, 1.8, 2.2, 2.6)]; n = max(1, round(L / 4)); [win(G, L * (j + .5) / n - .75, L * (j + .5) / n + .75, T + 1.2, T + 2.5, 2, '#eef0ee', '#5c737a') for j in range(n)]
    [s.bar((x - .4, T, -d + 1. + 1.1 * j), (x - .4, T + 6.6, -d + 1. + 1.1 * j), .06, .06, S, M('#d5d8d8')) for j in range(4)]
    g = block(s, -x + 1.6, x + .6, d, d + 6.4, y0, y + 2.6, S, P_('#c9c7c2')); s.box((-x + 1.2, y + 2.6, d + .1), (x + 1.1, y + 2.85, d + 6.9), S, M('#8f3f30')); [win(out(g[q], .03), p - .7, p + .7, y + 1., y + 2., 2, '#e2e4e2') for q, p in (('e', 1.7), ('e', 4.6), ('n', 3.), ('n', 7.))]
def camp(s, w, l, F_, y, y0):
    """31.37km 오른쪽: 길에 붙은 흰 판벽 2층 매장. 위층은 초록 창틀의 이어진 창, 아래층은 청록 유리와 짙은 문, 모서리의 글자 없는 주황 간판, 유리문 위의 둥근 청록 차양(2026-08 참고 자료)"""
    x, d = w / 2, l / 2; T = y + 7.4; C = '#d9dcd8'; G_ = '#2f6b5c'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#a59a86'); base(s, w, l, y0, y); rim(s, w, l, T, '#cfd2ce', .3)
    for q, F, L in faces(f, w, l):
        G = out(F, .04); G.slab(0, L, y + 3.4, y + 3.55, 0, .06, S, M('#b9bdb9')); n = max(2, round(L / 2.6)); [s.fine and G.slab(L * j / n - .02, L * j / n + .02, y + .3, T, 0, .02, S, M('#b9bdb9')) for j in range(1, n)]
        win(G, L * .08, L * .72, y + 4.5, y + 6.1, 5 if q in 'we' else 3, G_, '#55524c')
        if q == 'w': G.slab(L * .0, L * .34, y + 6.2, y + 7.6, 0, .18, S, M('#c98a35')); G.glaze(L * .05, L * .42, y + .5, y + 2.9, 4, [1], G_, '#2f6f72', bar=.08); G.glaze(L * .5, L * .64, y + .1, y + 2.6, 2, [1], '#23282a', '#2b3032', bar=.08); awn(s, G, L * .44, L * .72, y + 3.35, y + 2.75, 1.2, '#4f9a90'); G.glaze(L * .76, L * .95, y + .1, y + 2.6, 2, [1], '#8f9694', '#59686a', bar=.07)
        if q == 'n': G.slab(L * .1, L * .6, y + 6.2, y + 7.6, 0, .18, S, M('#c98a35')); win(G, L * .2, L * .7, y + 1., y + 2.6, 3, G_, '#4c5c5c')
def depot(s, w, l, F_, y, y0):
    """31.33km 오른쪽: 초록 박공지붕의 긴 흰 창고. 처마의 초록 띠, 위층의 초록 창틀 창, 아래층의 셔터와 파란 차양(2026-08 참고 자료, 지붕은 참고 자료)"""
    x, d = w / 2, l / 2; T = y + 6.6; C = '#d9dcd8'; G_ = '#2f6b5c'; f = block(s, -x, x, -d, d, y0, T, S, P_(C)); base(s, w, l, y0, y); peak(s, -x, 0, x, -d, d, T, T + 1.9, T, M(C), '#4a9a7c', G_, .4)
    for q, F, L in faces(f, w, l):
        G = out(F, .04); G.slab(0, L, T - .35, T, 0, .12, S, M(G_)) if q in 'we' else None; n = max(2, round(L / 5.2)); [win(G, L * (j + .5) / n - 1.1, L * (j + .5) / n + 1.1, y + 4.3, y + 5.5, 3, G_, '#55605e') for j in range(n)]
        for j in range(n):
            if q in 'we' and j % 2 == 0: G.rect(L * (j + .5) / n - 1.5, L * (j + .5) / n + 1.5, y + .1, y + 3., S, M('#8f9694'), .0); awn(s, G, L * (j + .5) / n - 1.7, L * (j + .5) / n + 1.7, y + 3.6, y + 3.15, 1.1, '#4a7fb0')
ONLY = {'bk598': hall, 'bk855': mass, 'bk1051': museum, 'bk1114': slats, 'bk1171': eaves, 'bk1219': corner, 'bk1288a': blank1, 'bk1288': blank, 'bk1299': frame, 'bk2219': deck,
        'bk1174': duo, 'bk1176': trio, 'bk1224': attic, 'bk1579': bands, 'bk2475': wedge, 'bk2479': hallred, 'bk3137': camp, 'bk3134': depot}
import buildings_bukhangang_r31 as R31   # 11.0, 12.0, 13.4~14.0km
ONLY |= R31.ONLY
import buildings_bukhangang_look as LOOK   # 11.7~11.9, 39.1, 44.2, 44.7km
ONLY |= LOOK.ONLY
