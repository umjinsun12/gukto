"""북한강 11.0, 12.0, 13.4~14.0km 길가의 건물과 마당. 표 bukhangang-y10.txt 의 X 줄이 이름으로 부른다(buildings_bukhangang_fronts.py 의 ONLY 에 더한다).
모습은 2025년 11월 참고 자료, 바닥꼴과 지붕은 2026-12 에 본 참고 자료. 높이는 문과 층 간격으로 어림했고 길에서 보이지 않는 옆과 뒤도 어림이다.
상호, 글자, 전화번호, 현수막, 벽화는 넣지 않는다. w 면은 길 오른쪽 건물의 길 쪽, e 면은 길 왼쪽 건물의 길 쪽이고, 가로 0 은 밖에서 볼 때의 왼쪽 끝이다."""
import math, random
from buildings_namhangang_homes import B, Face, M, P_, S, out, tone, block, hip, ridge, rails, peak
import roofs as R
lin = B.lin; BR = lambda h, k=1.: tuple(c * k / b for c, b in zip(lin(h), lin('#be9882'))); C_ = 'concrete'
def bricks(F, a, b, y0, y1, c, k=.0): F.rect(a, b, y0, y1, 'buff', BR(c), k, uv=[(p, q / 1.072) for p, q in ((a, y0), (b, y0), (b, y1), (a, y1))], step=99)
def rim(s, x0, x1, d0, d1, t, c, h=.45, k=.1):
    [s.box(a, b, S, P_(c), step=5) for a, b in (((x0 - k, t - .1, d0 - k), (x1 + k, t + h, d0 + .2)), ((x0 - k, t - .1, d1 - .2), (x1 + k, t + h, d1 + k)), ((x0 - k, t - .1, d0), (x0 + .2, t + h, d1)), ((x1 - .2, t - .1, d0), (x1 + k, t + h, d1)))]
def seams(F, a, b, y0, y1, c, dx=1.8, dy=.9, k=.012):
    """금속판의 이음 줄"""
    if not F.s.fine: return
    n = round((y1 - y0) / dy); [F.rect(a, b, y0 + (y1 - y0) * j / n - .012, y0 + (y1 - y0) * j / n + .012, S, M(c), k, flat=True) for j in range(1, n)]
    m = round((b - a) / dx); [F.rect(a + (b - a) * j / m - .01, a + (b - a) * j / m + .01, y0, y1, S, M(c), k, flat=True) for j in range(1, m)]

def louver(s, w, l, F_, y, y0):
    """12.02km 오른쪽: 유리벽 두 채 앞을 휘어 지나는 긴 살 처마와 가는 흰 기둥 줄. 두 채 사이는 트여 있다"""
    K, G, W = '#26282a', '#50636a', '#d5d8d9'; H = 5.7; q = lambda d: -w / 2 + .3 + 3.4 * max(0., 1 - (d / 19.5) ** 2)   # 처마 앞선
    for x0, x1, d0, d1, top, n in ((-.6, 6.9, -13.6, 4., '#6f8b86', 11), (.2, 7., 8.6, 17., '#dfe8e6', 6)):
        f = block(s, x0, x1, d0, d1, y0, y + H + .5, S, M('#3a3d3f'), top)
        for k, L in (('w', d1 - d0), ('s', x1 - x0), ('n', x1 - x0)):
            F = out(f[k], .03); m = n if k == 'w' else max(2, round(L / 1.6)); F.glaze(.1, L - .1, y + .1, y + 2.5, m, [1], K, G, bar=.08, vary=.12); F.slab(0, L, y + 2.5, y + 2.95, 0, .1, S, M(K)); F.glaze(.1, L - .1, y + 2.95, y + H, m, [1], K, G, '#6d868f', bar=.07, vary=.2)
        F = out(f['e'], .03); [F.glaze(a, a + 1.6, y + 1., y + 2.4, 2, [1], '#6f777b', '#39434a', bar=.06) for a in (1.2, d1 - d0 - 3.)]
        s.box((x0 + 1.6, y + H + .5, d0 - .9), (x1 + .4, y + H + .85, d1 + .9), S, M('#3f4346'), step=4); s.box((x0 - .1, y0, d0 - .1), (x1 + .1, y + .18, d1 + .1), C_, P_('#85827b'), step=4)
    # 살 처마: 앞선이 안으로 휜다
    N = 12 if s.fine else 5; m = 11 if s.fine else 3; E = -l / 2; D = [E + l * j / N for j in range(N + 1)]
    for a, b in zip(D, D[1:]):
        for j in range(m + 1): t = j / m; p, r = (q(d) + (.4 - q(d)) * t for d in (a, b)); s.bar((p, y + H + .1 + .25 * (1 - t), a), (r, y + H + .1 + .25 * (1 - t), b), .1 if s.fine else .5, .16, S, M('#8f9598' if j else '#a9afb1'), caps=False)
    for d in D: s.bar((q(d) + .1, y + H + .22, d), (.6, y + H, d), .12, .2, S, M('#9ba1a4'))
    n = 12
    for j in range(n + 1): d = E + .7 + (l - 1.4) * j / n; x = q(d) + .7; s.box((x - .08, y0, d - .08), (x + .08, y + H + .15, d + .08), S, M(W), skip='tb', flat=True)
def turret(s, w, l, F_, y, y0):
    """11.98km 오른쪽: 흰 3층. 모서리의 둥근 머리 계단탑, 셋째 층은 짙은 비늘 지붕이 벽처럼 내려온 꼴, 마른 덩굴 자국은 빼고 북쪽에 유리 내민창 둘"""
    x, d = w / 2, l / 2; C, K = '#aaa59b', '#4a403c'; T = y + 6.3; f = block(s, -x, x, -d, d, y0, T, S, P_(C)); s.box((-x - .25, T - .1, -d - .25), (x + .25, T + .12, d + .25), S, P_('#bdbab3'), step=4)
    # 비탈진 셋째 층
    A = [(-x - .1, -d - .1), (x + .1, -d - .1), (x + .1, d + .1), (-x - .1, d + .1)]; I = [(a * .9, b * .88) for a, b in A]; U = T + 3.
    for j, n in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))): k = (j + 1) % 4; s.quad([(A[j][0], T + .1, A[j][1]), (A[k][0], T + .1, A[k][1]), (I[k][0], U, I[k][1]), (I[j][0], U, I[j][1])], (n[0], .3, n[1]), 'rib', M(K), step=3)
    s.quad([(a, U, b) for a, b in I], (0, 1, 0), S, P_('#b9b8b2'), step=3)
    for k, L in (('w', l), ('s', w), ('n', w), ('e', l)):
        F = out(f[k], .04); n = 3 if L > 9.5 else 2
        for j in range(n): c = L * (j + .5) / n + (.5 if k == 'w' else 0); F.glaze(c - .7, c + .7, y + 4., y + 5.4, 2, [1], '#e3e4e1', '#4b626c', bar=.07); k != 'w' and F.glaze(c - .6, c + .6, y + 1.1, y + 2.4, 2, [1], '#e3e4e1', '#4b626c', bar=.07); o = out(f[k], .02); o.slab(c - .75, c + .75, T + .8, T + 2.2, -.5, .02, S, M('#e3e4e1')); o.rect(c - .62, c + .62, T + .92, T + 2.08, S, M('#4b626c'), .03)
        if k == 'w': F.glaze(.6, L - 3.4, y + .1, y + 2.6, 5, [1], '#dfe0dd', '#46525a', bar=.08); F.slab(0, L, y + 2.8, y + 2.95, 0, .5, S, M('#a5a39c'))
    F = f['n']; [(F.slab(a, a + 2.6, y + h, y + h + 2.3, 0, .8, S, P_('#c6cdd0')), out(F, .83).glaze(a + .1, a + 2.5, y + h + .75, y + h + 2.2, 3, [1], '#e3e4e1', '#6f8d98', bar=.07)) for a, h in ((1.2, 2.9), (5.6, 2.9))]
    # 계단탑
    a, b, e, g = -x - .35, -x + 2.7, -d - .35, -d + 2.9; V = y + 10.4; s.box((a, y0, e), (b, V, g), S, P_('#aca79d'), skip='b', step=3); s.box((a - .001, y + 1.2, g - .95), (a - .04, V - 2.2, g - .35), S, M('#35506e')); n = 10 if s.fine else 5; m, r = (e + g) / 2, (g - e) / 2 + .25
    pt = [(-r * math.cos(math.pi * j / n), 1.15 * math.sin(math.pi * j / n)) for j in range(n + 1)]
    for (u, h), (v, k) in zip(pt, pt[1:]): s.quad([(a - .2, V + h, m + u), (b + .2, V + h, m + u), (b + .2, V + k, m + v), (a - .2, V + k, m + v)], (0, h + k + .1, u + v), S, P_('#9f9a91'), flat=True); [s.quad([(c, V, m + u), (c, V, m + v), (c, V + k, m + v), (c, V + h, m + u)], (z, 0, 0), S, P_('#aca79d'), flat=True) for c, z in ((a - .2, -1), (b + .2, 1))]
    s.quad([(a - .2, V, m - r), (b + .2, V, m - r), (b + .2, V, m + r), (a - .2, V, m + r)], (0, -1, 0), S, P_('#b5b2aa'), flat=True); rails(s, [(-x - .15, -d + 3.2), (-x - .15, d + .15), (x, d + .15)], T + .1, .8, '#4a4d50', gap=.5, k=.03)
def port(s, w, l, F_, y, y0):
    """11.99km 오른쪽 안: 두 창고 사이를 덮은 높은 지붕. 앞은 흰 처마 띠이고 밑은 트여 있다"""
    x, d = w / 2, l / 2; h = y + 4.9; s.box((-x, h, -d), (x, h + .25, d), S, M('#6f7b7c'), step=4); s.box((-x - .1, h - .15, -d), (-x + .25, h + .75, d), S, P_('#d5d8d7'), step=4); [s.box((a - .15, y0, b - .15), (a + .15, h, b + .15), S, M('#8d9496'), skip='tb') for a in (-x + .3, 0, x - .3) for b in (-d + .3, d - .3)]; [s.box((a - .1, h - .4, -d), (a + .1, h, d), S, M('#7d8486')) for a in (-x * .6, 0, x * .6)]
    s.box((x - .2, y0, -d), (x, h, d), S, M('#4b5052'), step=4)
def showroom(s, w, l, F_, y, y0, gap=0.):
    """12.0km 왼쪽: 밝은 회갈색 벽돌 상자. 길 쪽 아래 삼분의 이는 짙은 틀의 유리, 위는 창 없는 벽돌 띠"""
    x, d = w / 2, l / 2; T = y + 7.8; C = '#b9ab98'; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#4b8f70'); rim(s, -x, x, -d, d, T, '#8f887c', .35, .06)
    for k, L in (('e', l), ('w', l), ('s', w), ('n', w)): bricks(f[k], 0, L, y0, T, C, .02)
    F = out(f['e'], .04); a, b = (.4, l - .5) if not gap else (l * .12, l * .84); n = round((b - a) / 2.1); F.glaze(a, b, y + .25, y + 5.1, n, [1., 1.], '#2a2c2e', '#4a5a5e', '#5f7a84', bar=.1, deep=.08, vary=.22); F.slab(a - .1, b + .1, y + 5.1, y + 5.35, 0, .55, S, M('#2f3133')); F.slab(a - .1, b + .1, y0, y + .25, 0, .1, C_, P_('#8b8780'))
    F.glaze(b - 5.4, b - 3.4, y + .1, y + 2.7, 2, [1], '#c5c8c8', '#39464b', bar=.09, deep=.12)
    for k in 'sn': G = out(f[k], .04); G.glaze(w - 6.2 if k == 's' else .5, w - .5 if k == 's' else 6.2, y + .3, y + 5.1, 3, [1., 1.], '#2a2c2e', '#4a5a5e', bar=.09); [G.glaze(p, p + 1.6, y + 4.6, y + 5.8, 2, [1], '#6f7476', '#46555b', bar=.06) for p in ((2., 6.) if k == 's' else (w - 7.5, w - 3.5))]
def showroom2(*a): showroom(*a, gap=1.)
def tower(s, w, l, F_, y, y0):
    """13.4km 오른쪽 5층: 주황 기둥과 띠로 트인 1층, 짙은 판에 초록 창의 2층, 밝은 벽돌에 좁고 긴 창의 3~5층, 북쪽은 짙은 금속판 덩어리"""
    x, d = w / 2, l / 2; OR, DK, BKR = '#c5623a', '#4b515c', '#a7a4a0'; e, g = 2.6, 5.; A, U, T = y + 3.9, y + 8.7, y + 19.8
    m = block(s, -x, x, -d, e, y + 4.6, T, S, P_(BKR)); c = block(s, -x + .5, x - .3, e, g, y0, T + 2.4, S, P_(BKR), '#c9ccca'); n = block(s, -x, x, g, d, y0, T - 1., S, M(DK), '#5a5f64')
    s.quad([(-x, y + 4.6, -d), (x, y + 4.6, -d), (x, y + 4.6, e), (-x, y + 4.6, e)], (0, -1, 0), S, M('#8d8f8e'), step=3)
    # 1층: 띠, 기둥, 안쪽 벽
    s.box((-x - .7, A, -d - .5), (x + .1, y + 4.7, d + .1), S, M(OR), step=3); s.box((-x - .75, y + 4.62, -d - .55), (x + .15, y + 4.8, d + .15), S, M('#d87a4c'), step=3)
    for a, b in ((-x - .2, -d + .1), (-x - .2, -d + 5.2), (-x - .2, e - 3.4), (x - 1., -d + .1), (x - 1., -d + 5.2)): s.box((a, y0, b), (a + .9, A, b + .9), S, M(OR), skip='tb', step=3)
    s.box((-x + 1.2, y0, e - 4.2), (x, A, e), S, P_('#8d8f90'), step=3); q = Face(s, (-x + 1.2, 0, e), (0, -1), (-1, 0)); q.glaze(.4, 3.2, y + .1, y + 2.8, 3, [1], '#2f3133', '#46555b', bar=.08)
    # 벽돌과 창
    for k, L in (('w', e + d), ('s', w), ('e', e + d)):
        F = m[k]; bricks(F, 0, L, U, T, BKR, .02); G = out(F, .04); F.rect(0, L, y + 4.7, U, S, M(DK), .03); seams(F, 0, L, y + 4.7, U, '#383d46', 1.7, .8, .04); F.slab(-.1, L + .1, U - .12, U + .1, 0, .1, S, M('#5d636e'))
        p = 5 if k == 'w' else 4; W = (L - (1.4 if k == 'w' else 3.)) / p; o = out(F, .05); o.rect(.5, .5 + W * p + .3, y + 5.4, y + 7.9, S, M('#23272c')); [o.slab(.7 + W * j, .7 + W * (j + 1) - .5, y + 5.45, y + 7.85, 0, .14, S, M('#4b8569')) for j in range(p)]
        r = 4 if k == 'w' else 3
        for v in range(3):
            for j in range(r):
                u = L * (j + .5) / r - .1; h = U + 3.65 * v + .75; G.rect(u - .38, u + .38, h, h + 2.35, S, M('#2f3941')); G.slab(u - .44, u - .34, h - .05, h + 2.4, 0, .06, S, M('#5a5f63')); G.rect(u + .5, u + .82, h - .4, h + 2.75, S, P_('#d3d1cc'), .0, flat=True)
        for v in (1, 2): F.slab(0, L, U + 3.65 * v - .06, U + 3.65 * v + .04, 0, .06, S, M('#8f8c88'))
    rim(s, -x, x, -d, e, T, '#d9dad6', .5, .05); s.quad([(-x + .2, T + .06, -d + .2), (x - .2, T + .06, -d + .2), (x - .2, T + .06, e), (-x + .2, T + .06, e)], (0, 1, 0), S, M('#4d6b34'), step=3); s.box((1., T, -d + 4.), (2.4, T + .9, -d + 7.4), S, P_('#e2e4e1'))
    [bricks(c[k], 0, L, y0, T + 2.4, BKR, .02) for k, L in (('w', g - e), ('e', g - e))]; s.box((-x + .4, T + 2.4, e - .1), (x - .2, T + 2.75, g + .1), S, P_('#7fa394'))
    for k, L in (('w', d - g), ('n', w), ('e', d - g)): seams(n[k], 0, L, y + 4.8, T - 1.1, '#383d46', 1.6, .85, .02)
    G = out(n['w'], .05); G.rect(.3, d - g - .3, y + .1, y + 3.6, S, M('#4a433b')); G.glaze(.7, d - g - .7, y + .1, y + 2.7, 4, [1], '#26282a', '#3d484c', bar=.09); [G.slab(p, p + .7, y0, A, 0, .5, S, M(OR), skip='tb') for p in (0, d - g - .7)]; G = out(n['n'], .05); G.glaze(3., 5., y + 1., y + 2.4, 2, [1], '#6f777b', '#39434a', bar=.06); s.box((-x, y0, g), (x, y + .15, d), C_, P_('#85827b'), step=4)
def cliff(s, w, l, F_, y, y0):
    """13.82km 왼쪽 4층: 회색 금속판. 남쪽 면은 맨 위 상자와 뒤쪽 상자가 앞으로 나오고 그 밑이 짙은 유리, 길 쪽 면은 푸른 유리벽. 북쪽에 이어진 채는 한 층 낮고 옥상에 유리 난간이 있다"""
    x, d = w / 2, l / 2; C, K = '#6f7479', '#565b60'; T = y + 14.6; f = block(s, -x, x, -d, d, y0, T, S, P_(C), '#4f6a62'); rim(s, -x, x, -d, d, T, '#8b9194', .4, .05); F = f['s']; G = out(F, .04)
    for k, L in (('s', w), ('w', l), ('n', w)): seams(f[k], 0, L, y, T, '#54585c', 2.8, .72, .015)
    F.rect(w * .3, w * .47, y, T, S, P_(K), .01); G.glaze(w * .325, w * .4, y + .1, y + 11.2, 2, [1.] * 8, '#26282b', '#3f5568', bar=.06, vary=.25); G.glaze(w * .2, w * .235, y + 5., y + 8.2, 1, [1.] * 3, '#26282b', '#3f5568', bar=.05); [G.rect(w * .2, w * .235, y + h, y + h + .55, S, M('#2f3a42')) for h in (1.2, 2.5)]
    # 뒤쪽 위 상자
    s.box((-x - .3, y + 8., -d - 1.5), (-x + w * .2, y + 12.6, -d + .1), S, P_('#80857f'), step=3); H = Face(s, (-x - .3, 0, -d - 1.52), (1, 0), (0, -1)); H.glaze(1.7, 3., y + 9.4, y + 10.6, 2, [1, 1], '#e9ebe8', '#5f7f98', bar=.08)
    # 맨 위 상자
    a = w * .5; s.box((-x + a, y + 10.9, -d - 1.3), (x + .05, T + .5, -d + .1), S, P_('#777c80'), step=3); s.box((-x + a - .02, y + 10.7, -d - 1.35), (x + .08, y + 10.95, -d + .1), S, M('#c2c6cc'), step=3); H = out(F, 1.34); [H.glaze(a + p, a + p + 1.9, y + 11.9, y + 13.2, 2, [1, 1], '#e9ebe8', '#4f6f8c', bar=.09) for p in (1.1, 3.9, 6.6)]; seams(H, a, w, y + 10.95, T + .5, '#5c6064', 2.9, .8, .0)
    # 큰 유리와 아래 문
    G.glaze(w * .52, w * .66, y + 5., y + 10.7, 3, [1.] * 4, '#1f2124', '#3b5063', '#55718a', bar=.07, vary=.25); G.glaze(w * .66, w * .93, y + 4.4, y + 10.7, 5, [1.] * 4, '#1f2124', '#3b5063', '#55718a', bar=.07, vary=.25); G.rect(w * .69, w * .93, y + .2, y + 4.3, S, P_('#686d72'), .01); [G.slab(w * p, w * p + .07, y + .2, y + 4.3, 0, .05, S, M('#6d7175')) for p in (.69, .81, .925)]; G.glaze(w * .53, w * .64, y + .05, y + 2.4, 2, [1], '#1f2124', '#5a4032', bar=.1); s.quad([G.at(w * .515, y + 3., .02), G.at(w * .655, y + 3., .02), G.at(w * .655, y + 2.45, .9), G.at(w * .515, y + 2.45, .9)], (0, 1, -.6), S, M('#2b2d30'), flat=True)
    F = f['e']; E = out(F, .05); E.glaze(1.6, l, y + .3, y + 10.4, round(l / 1.15), [1.] * 11, '#2a3340', '#2f5d8c', '#4a7fae', bar=.05, vary=.22); E.glaze(.5, 1.1, y + 6., y + 9.6, 1, [1.] * 3, '#2a3340', '#3f6a94', bar=.06); [E.glaze(p, p + 1.7, y + 11.9, y + 13.2, 2, [1, 1], '#e9ebe8', '#5f7f98', bar=.09) for p in (1., 4.4)]; seams(F, 0, l, y + 10.4, T, '#54585c', 2.8, .8, .02); F.pipe(.35, y, T, '#5a4f48', .08)
    # 북쪽 채: 표의 382번 줄 자리(동 7.3, 북 12.2 를 이 틀로 돌린 값)
    t = math.radians(27); a = 7.3 * math.cos(t) - 12.2 * math.sin(t); b = 7.3 * math.sin(t) + 12.2 * math.cos(t); X0, X1, D0, D1 = a - 7.9, a + 7.9, d - .02, b + 6.95; V = y + 10.6; g = block(s, X0, X1, D0, D1, y0, V, S, P_(C), '#d8cfb4'); L = D1 - D0
    E = out(g['e'], .05); E.glaze(0, L - .5, y + .3, V - .2, round(L / 1.15), [1.] * 11, '#2a3340', '#2f5d8c', '#4a7fae', bar=.05, vary=.22); N = out(g['n'], .05); N.glaze(.5, 8.5, y + .3, V - .2, 7, [1.] * 6, '#2a3340', '#35597c', bar=.06, vary=.2); seams(g['n'], 9., X1 - X0, y, V, '#54585c', 2.8, .72); [s.box(p, q, S, P_('#8f9498'), step=5) for p, q in (((X0, V - .1, D1 - .2), (X1, V + .25, D1)), ((X1 - .2, V - .1, D0), (X1, V + .25, D1)), ((X0, V - .1, D0), (X0 + .2, V + .25, D1)))]
    E.glaze(0, L, V + .25, V + 1.2, round(L / 1.6), [1], '#8f999d', '#8fb0b4', bar=.04, deep=.04); N.glaze(0, X1 - X0, V + .25, V + 1.2, 9, [1], '#8f999d', '#8fb0b4', bar=.04, deep=.04)
def lodge(s, w, l, F_, y, y0):
    """13.72km 왼쪽 안: 기와를 얹은 낮고 긴 단층. 벽은 돌과 나무가 섞이고 흰 창이 띄엄띄엄"""
    x, d = w / 2, l / 2; T = y + 3.; f = block(s, -x, x, -d, d, y0, T, S, P_('#a3937c')); r = random.Random(1372)
    for k, L in (('e', l), ('s', w), ('n', w)):
        F = out(f[k], .03); u = 0.
        while s.fine and k != 'n' and u < L - .3:
            h = y0
            while h < y + 1.3: b = r.uniform(.4, .75); F.rect(u + .02, min(L, u + b) - .02, h + .02, h + .33, C_, P_(r.choice(('#b3aa98', '#8f8778', '#a39a88', '#c0b6a2'))), r.uniform(.0, .05), flat=True); h += .35
            u += .72
        n = max(2, round(L / 3.4)); [(F.glaze(L * (j + .5) / n - .85, L * (j + .5) / n + .85, y + 1.35, y + 2.5, 3, [1], '#ddd9cc', '#4b5a58', bar=.07) if j % 3 != 1 else F.glaze(L * (j + .5) / n - .6, L * (j + .5) / n + .6, y + .05, y + 2.4, 2, [1], '#6b4a35', '#4b5a58', bar=.1)) for j in range(n)]; [F.slab(L * j / n - .1, L * j / n + .12, y, T, 0, .12, S, M('#6b4a35')) for j in range(n + 1)]
    peak(s, -x, 0, x, -d, d, T, T + 1.7, T, M('#a3937c'), '#58606a', '#3f454c', .8)
def frame2(s, w, l, F_, y, y0):
    """13.96km 왼쪽 2층: 회색 콘크리트 틀에 위아래로 긴 유리 띠, 왼쪽의 바깥 계단, 가운데의 검은 문틀"""
    x, d = w / 2, l / 2; T = y + 7.; C = '#66696b'; f = block(s, -x + .5, x - .5, -d, d, y0, T - .4, S, P_(C), '#8f938c'); s.box((-x, T - .55, -d - .3), (x + .5, T, d + .3), S, P_('#6e7173'), step=4); s.box((-x, y + 3.35, -d - .1), (x - .1, y + 3.65, d + .1), S, P_('#6e7173'), step=4); F = out(f['e'], .04); L = l
    for a, b in ((.4, L * .32), (L * .345, L * .655), (L * .68, L - .4)): F.glaze(a, b, y + 4., y + 6.35, 4, [1], '#3a3f42', '#6fa09c', '#a3cfc9', bar=.09, vary=.15)
    for a, b, n in ((.5, L * .24, 3), (L * .29, L * .5, 4)): F.glaze(a, b, y + .9, y + 2.5, n, [1], '#3a3f42', '#4b6066', bar=.09); F.slab(a - .1, b + .1, y + .72, y + .86, 0, .14, S, M('#a9aba9'))
    a, b = L * .6, L * .92; F.rect(a, b, y, y + 3.2, S, M('#2b2d2f'), .0); F.glaze(a + .4, b - .4, y + .1, y + 2.7, 4, [1], '#17181a', '#46585e', bar=.09); [F.slab(p, p + .3, y0, y + 3.3, 0, 1.1, S, M('#2f3133'), skip='b') for p in (a, b - .3)]; F.slab(a, b, y + 2.95, y + 3.35, 0, 1.1, S, M('#2f3133')); [F.slab(p - .2, p + .2, y0, T - .5, 0, .16, S, P_('#74777a')) for p in (.2, L * .333, L * .667, L - .2)]
    n = 12 if s.fine else 4; [s.box((x - 1.9, y + 3.5 * (j + .5) / n - .06, -d - 4.6 + 4.6 * j / n), (x - .7, y + 3.5 * (j + 1) / n, -d - 4.6 + 4.6 * (j + 1) / n), S, M('#4b4f52')) for j in range(n)]; [s.bar((q, y + k, -d - 4.6), (q, y + 3.5 + k, -d), .06, .06, S, M('#3a3d40')) for q in (x - 1.9, x - .7) for k in (1., .5)]; [s.box((q, y0, -d - .2), (q + .12, y + 3.5, -d - .08), S, M('#3a3d40'), skip='tb') for q in (x - 1.9, x - .8)]
    for k, m in (('s', w - 1), ('n', w - 1), ('w', l)): G = out(f[k], .04); r = max(2, round(m / 4.5)); [G.glaze(m * (j + .5) / r - .9, m * (j + .5) / r + .9, y + h, y + h + 1.4, 2, [1], '#5a5f62', '#4b6066', bar=.07) for h in (1.1, 4.6) for j in range(r)]
def giwa(s, w, l, F_, y, y0):
    """13.96km 오른쪽: 층마다 기와 처마를 두른 2층 한옥풍. 붉은 갈색 기둥과 들보, 상아색 벽, 짙은 창. 가운데 채와 조금 물러난 남쪽 채, 옥상은 초록 바닥"""
    PO, W, TL = '#4b2f28', '#d3cab6', '#4d545e'; t = R.tone(TL)
    def skirt(x0, x1, d0, d1, h, o, rise, skip=''):
        P = [(x0 - o, d0 - o), (x1 + o, d0 - o), (x1 + o, d1 + o), (x0 - o, d1 + o)]; I = [(x0 + .1, d0 + .1), (x1 - .1, d0 + .1), (x1 - .1, d1 - .1), (x0 + .1, d1 - .1)]
        for j, k in enumerate('senw'):
            if k in skip: continue
            a, b, c, e = P[j], P[(j + 1) % 4], I[(j + 1) % 4], I[j]; R.plane(s, (a[0], h, a[1]), (b[0], h, b[1]), (c[0], h + rise, c[1]), (e[0], h + rise, e[1]), t, 'giwa', (.22, .22), 0.); s.bar((a[0], h + .02, a[1]), (b[0], h + .02, b[1]), .12, .16, S, M('#343a42')); s.bar((a[0], h + .3, a[1]), (e[0], h + rise + .05, e[1]), .26, .24, S, M('#3a4048')); s.bar((e[0], h + rise + .05, e[1]), (c[0], h + rise + .05, c[1]), .3, .3, S, M('#3a4048'))
    for x0, x1, d0, d1, H, n in ((-6.4, 4.6, -.3, 10.6, 6.7, 3), (-1.4, 6.6, -10.8, -.2, 6.1, 3)):
        f = block(s, x0, x1, d0, d1, y0, y + H + .8, S, P_(W), '#4f9a7f')
        for k, L in (('w', d1 - d0), ('s', x1 - x0), ('n', x1 - x0), ('e', d1 - d0)):
            F = out(f[k], .02); m = n if k in 'we' else max(2, round(L / 3.6)); q = L / m
            for h in (.35, 3.1, 4.25, H - .25): F.slab(0, L, y + h, y + h + .17, 0, .08, S, M(PO))
            for j in range(m + 1): p = min(max(q * j - .17, 0), L - .34); F.slab(p, p + .34, y0, y + H, 0, .13, S, M(PO), skip='b')
            for j in range(m):
                a, b = q * j + .75, q * (j + 1) - .75; F.glaze(a, b, y + 4.45, y + H - .45, 3, [1], '#2b211d', '#4a6a62', bar=.09)
                if k == 'w' and j == (1 if d0 > -5 else 0): F.rect(q * j + .2, q * (j + 1) - .2, y, y + 3.05, S, M('#2a2320'), .01); F.glaze(a - .2, b + .2, y + .05, y + 2.4, 3, [1], '#4a342c', '#3f4a48', bar=.1); R.plane(s, F.at(q * j, y + 2.75, 1.5), F.at(q * (j + 1), y + 2.75, 1.5), F.at(q * (j + 1), y + 3.2, .05), F.at(q * j, y + 3.2, .05), t, 'giwa', (.1, .1), 0.)
                else: F.glaze(a, b, y + 1.1, y + 2.6, 3, [1], '#2b211d', '#4a5f5c', bar=.09)
        sk = 's' if d0 > -5 else 'n'; skirt(x0, x1, d0, d1, y + 3.35, 1.15, .7, sk); skirt(x0, x1, d0, d1, y + H - .05, 1.3, .95, ''); s.box((x0 - .06, y0, d0 - .06), (x1 + .06, y + .3, d1 + .06), C_, P_('#8d8a84'), skip='tb', step=4)
    # 처마 뒤로 솟은 갈색 골판 벽과 비탈 지붕(2025-11 참고 자료, 높이는 어림)
    x0, x1, c, e, h, u, m = -5.2, 4., .3, 10., y + 7.2, y + 10., -.6; q = 2.6
    for P, n in ((((x0, c), (x0, e), (m, e - q), (m, c + q)), (-.7, .7, 0)), (((x1, e), (x1, c), (m, c + q), (m, e - q)), (.7, .7, 0)), (((x0, e), (x1, e), (m, e - q), (m, e - q)), (0, .7, .7)), (((x1, c), (x0, c), (m, c + q), (m, c + q)), (0, .7, -.7))): s.quad([(P[0][0], h, P[0][1]), (P[1][0], h, P[1][1]), (P[2][0], u, P[2][1]), (P[3][0], u, P[3][1])], n, 'rib', M('#6b4a38'), step=3)
def store(s, w, l, F_, y, y0):
    """11.0km 오른쪽 편의점 자리: 회색 틀의 단층, 앞은 유리, 푸른 차양과 차양 밑의 탁자들. 띠의 상호는 빼고 빛깔만"""
    x, d = w / 2, l / 2; T = y + 3.5; f = block(s, -x, x, -d, d, y0, T, S, P_('#6d7074'), '#3b3f42'); F = out(f['w'], .03); F.glaze(.5, l - .5, y + .1, y + 2.5, 7, [1], '#8b9093', '#46565c', bar=.08, vary=.15); F.slab(-.2, l + .2, y + 2.8, y + 3.9, 0, .3, S, M('#3d4147')); [F.slab(a, b, y + 3.28, y + 3.44, .3, .33, S, M('#5aa0c4')) for a, b in ((.9, l * .36), (l * .64, l - .9))]; F.slab(l * .4, l * .6, y + 3.1, y + 3.62, .3, .33, S, M('#565b62'))
    q = [F.at(-.1, y + 2.8, .3), F.at(l * .82, y + 2.8, .3), F.at(l * .82, y + 2.3, 3.3), F.at(-.1, y + 2.3, 3.3)]; s.quad(q, (F.n[0], 3, F.n[1]), S, M('#2a4f86'), step=3); s.quad([(a, b - .03, c) for a, b, c in q], (0, -1, 0), S, M('#22406c'), step=3); F.slab(-.1, l * .82, y + 2.08, y + 2.32, 3.28, 3.32, S, M('#2a4f86')); [F.slab(p, p + .07, y0, y + 2.3, 3.2, 3.27, S, M('#c3c8ca'), skip='tb') for p in (0, l * .27, l * .54, l * .81)]
    for p in (1.4, 3.9, 6.4): F.slab(p, p + .9, y + .7, y + .75, 1.4, 2.3, S, P_('#d8d8d4')); F.slab(p + .42, p + .48, y, y + .7, 1.82, 1.88, S, M('#8b9093')); [F.slab(p + a, p + a + .42, y + .4, y + .45, 1.6, 2.05, S, M('#d9dad8')) for a in (-.6, 1.08)]; [F.slab(p + a, p + a + .05, y + .45, y + .85, 1.6, 2.05, S, M('#d9dad8')) for a in (-.6, 1.45)]
    [F.slab(p, p + 1.1, y - .1, y + .55, 3.4, 3.9, C_, P_('#a5a29b')) for p in (.3, 4.6, 8.6)]; s.box((-x, T, -d), (x, T + .2, d), S, M('#4a4e52'), step=4); G = f['n']; seams(G, 0, w, y, T, '#565a5e', .6, 9.)
def barn(s, w, l, F_, y, y0):
    """11.03km 오른쪽 안: 조형물 마당 뒤의 낮은 흰 지붕 창고. 길 쪽은 짙은 나무 벽과 밤색 처마 띠"""
    x, d = w / 2, l / 2; T = y + 3.6; f = block(s, -x, x, -d, d, y0, T, S, P_('#c9c8c2')); s.box((-x - .3, T - .05, -d - .3), (x + .3, T + .3, d + .3), S, P_('#e3e5e4'), step=4); F = out(f['w'], .03); F.rect(0, l, y0, T, 'wood', M('#4b3b31'), .0); F.slab(-.3, l + .3, y + 2.75, y + 3.95, 0, 1., S, M('#6d4336')); n = round(l / 4.2)
    if s.fine: [F.slab(-.3, l + .3, y + 2.75 + .24 * j, y + 2.77 + .24 * j, 1., 1.03, S, M('#4f2e25')) for j in range(1, 5)]
    [F.glaze(l * (j + .5) / n - 1.2, l * (j + .5) / n + 1.2, y + .4, y + 2.3, 3, [1], '#5f4a3a', '#4d5a4c', bar=.1) for j in range(n)]; [F.slab(l * j / n - .1, l * j / n + .1, y0, y + 2.8, .8, 1., S, M('#4b3228'), skip='tb') for j in range(n + 1)]
def yard(s, w, l, F_, y, y0):
    """11.03km 오른쪽 조형물 마당: 은빛 비늘의 큰 말 머리, 서 있는 은빛 말, 나무를 엮은 짐승 여럿, 돌탑. 원점은 마당 가운데, d 는 길 앞쪽. 만화 인물을 본뜬 것은 넣지 않는다"""
    r = random.Random(1103); SV = ('#c3c8cc', '#aab0b6', '#d6dadd', '#939aa1')
    def loft(P, n, cols, flat=True):
        """(자리, 반폭, 반높이, 축) 의 고리를 이어 만든 덩어리"""
        rg = []
        for (px, py, pd), a, b, (ux, uy, ud) in P:   # u 는 축. 고리는 옆(수평)과 그에 수직인 방향
            h = math.hypot(ux, ud) or 1; sx, sd = -ud / h, ux / h; k = math.hypot(h, uy); vx, vy, vd = -ux * uy / h / k, h / k, -ud * uy / h / k; rg.append([(px + a * math.cos(q) * sx + b * math.sin(q) * vx, py + b * math.sin(q) * vy, pd + a * math.cos(q) * sd + b * math.sin(q) * vd) for q in (math.tau * j / n for j in range(n))])
        for A, Bq, (c, *_), (e, *_) in zip(rg, rg[1:], P, P[1:]):
            for j in range(n):
                q = [A[j], A[(j + 1) % n], Bq[(j + 1) % n], Bq[j]]; m = [sum(v[i] for v in q) / 4 - (c[i] + e[i]) / 2 for i in range(3)]; s.quad(q, m, S, M(cols[(j * 3 + int(c[1] * 7)) % len(cols)]), flat=flat)
    n = 12 if s.fine else 6
    # 말 머리: 목이 땅에서 솟아 앞(길 앞쪽 -d)으로 숙인다
    ox, od = -5., 8.6
    loft([((ox, y - .3, od + 1.), 1.5, 1.7, (0, 1, -.1)), ((ox, y + 1.2, od + .8), 1.25, 1.45, (0, 1, -.2)), ((ox, y + 2.6, od + .3), 1.0, 1.15, (0, 1, -.5)), ((ox, y + 3.6, od - .5), .82, .95, (0, .7, -1)), ((ox, y + 3.75, od - 1.3), .78, .8, (0, -.4, -1)), ((ox, y + 3.1, od - 2.3), .56, .6, (0, -.8, -1)), ((ox, y + 2.4, od - 3.), .42, .42, (0, -.8, -1)), ((ox, y + 2.05, od - 3.3), .22, .2, (0, -.8, -1))], n, SV)
    [s.quad([(ox + k * .35, y + 4.35, od - .75), (ox + k * .75, y + 4.3, od - .5), (ox + k * .6, y + 5.1, od - .7), (ox + k * .6, y + 5.1, od - .7)], (k, 0, -1), S, M('#b5bbc0'), flat=True) for k in (-1, 1)]; [s.box((ox - .1, y + 1.4 + .5 * j, od + 1.75 - .28 * j), (ox + .1, y + 2.1 + .5 * j, od + 2.3 - .3 * j), S, M('#8b9298'), flat=True) for j in range(5)]; [s.box((ox + k * .76, y + 3.55, od - 1.6), (ox + k * .8, y + 3.8, od - 1.35), S, M('#24272a'), flat=True) for k in (-1, 1)]
    def beast(px, pd, a, k, cols, m):
        """네 발 짐승. a 는 보는 쪽(도), k 는 크기"""
        c, z = math.cos(math.radians(a)), math.sin(math.radians(a)); q = lambda u, h, v=0.: (px + (u * z + v * c) * k, y + h * k, pd + (u * c - v * z) * k); ax = lambda u, h: (u * z, h, u * c)
        loft([(q(-.95, 1.35), .12 * k, .14 * k, ax(1, .1)), (q(-.8, 1.42), .34 * k, .38 * k, ax(1, 0)), (q(-.1, 1.38), .33 * k, .36 * k, ax(1, 0)), (q(.6, 1.45), .33 * k, .4 * k, ax(1, .2)), (q(.95, 1.8), .2 * k, .27 * k, ax(.6, 1)), (q(1.25, 2.25), .15 * k, .2 * k, ax(.6, 1)), (q(1.4, 2.42), .15 * k, .17 * k, ax(1, -.3)), (q(1.85, 2.2), .09 * k, .1 * k, ax(1, -.5))], m, cols)
        for u, v in ((-.75, -.2), (-.75, .2), (.55, -.2), (.55, .2)): s.bar(q(u, 1.35, v), q(u + (.12 if u > 0 else -.1), .7, v), .16 * k, .16 * k, S, M(cols[0])); s.bar(q(u + (.12 if u > 0 else -.1), .7, v), q(u, 0, v), .1 * k, .1 * k, S, M(cols[1]))
        s.bar(q(-.95, 1.5), q(-1.2, .8), .09 * k, .09 * k, S, M(cols[-1])); [s.bar(q(1.38, 2.5, v), q(1.36, 2.72, v), .06 * k, .06 * k, S, M(cols[0])) for v in (-.08, .08)]
    beast(-2., -13.6, 200, 1.35, SV, n); WD = ('#8d7a62', '#6f5d49', '#a3917a', '#7d6b55')
    for j, (a, b, c, k) in enumerate(((-4.6, 3.2, 230, .85), (-3.4, 1.4, 160, .8), (-4.9, -.6, 200, .7), (-2.6, 5., 250, .75), (-1.2, -2.4, 140, .8), (-4.6, -7.2, 210, .65), (.4, 3.4, 190, .85))): beast(a, b, c, k, WD if j != 4 else ('#4a3a30', '#5c4a3c', '#3d3029'), 8 if s.fine else 5)
    # 돌탑
    for a, b, h in ((-3.9, -4.2, 5), (-2.9, -6.1, 4)):
        for j in range(h): q = .62 - .09 * j; u = y + .1 + .62 * j; s.box((a - q * .7, u, b - q * .7), (a + q * .7, u + .42, b + q * .7), C_, P_(r.choice(('#8f8c84', '#a19d94', '#7d7a73'))), flat=True); s.box((a - q - .1, u + .42, b - q - .1), (a + q + .1, u + .58, b + q + .1), C_, P_('#827f78'), flat=True)
        s.box((a - .1, y + .1 + .62 * h, b - .1), (a + .1, y + .5 + .62 * h, b + .1), C_, P_('#8f8c84'), flat=True); s.box((a - .9, y - .3, b - .9), (a + .9, y + .1, b + .9), C_, P_('#908d86'), flat=True)
    for j in range(16 if s.fine else 6): a, b, k = r.uniform(-5.6, 3.5), r.uniform(-9, 11), r.uniform(.18, .4); s.box((a - k, y - .2, b - k), (a + k, y + k * 1.3, b + k), C_, P_(r.choice(('#9a978f', '#7f7c75', '#b0aca2'))), flat=True)
    s.bar((-1.2, y0, -3.4), (-1.2, y + 4.4, -3.4), .55, .55, S, P_('#dcdcd8')); s.box((-1.5, y + .02, 1.8), (.4, y + .75, 3.), S, M('#2f6f9f'), flat=True)
def overpass(s, w, l, F_, y, y0):
    """25.04km 오른쪽 보행 다리(2026년 8월 참고 자료). 길가의 높은 마루에서 앞뒤로 계단이 내려오고 둥근 지붕이 덮는다. 강 쪽은 초록 거더 다리가 약 104m 이어진다. 원점은 노선에서 오른쪽 4m, d 는 길 앞쪽. 높이는 계단 단에서 어림"""
    H = y + 4.7; GY, W, GN = '#7f8a94', '#c5cbcf', '#3f8c7c'
    def rail(a, b, step=.16):
        n = max(1, round(math.dist(a, b) / (step if s.fine else 1.6))); [s.bar((a[0], a[1] + h, a[2]), (b[0], b[1] + h, b[2]), k, k, S, M(W)) for h, k in ((1.15, .08), (.15, .05))]; L = lambda t: [p + (q - p) * t for p, q in zip(a, b)]
        for j in range(n + 1): c = L(j / n); k = .09 if j % 10 == 0 else .03; s.bar((c[0], c[1] + .1, c[2]), (c[0], c[1] + 1.15, c[2]), k, k, S, M(W))
    def cover(a, b, r=1.25):
        """둥근 지붕: a, b 는 바닥 가운데"""
        m = 6 if s.fine else 3; n = max(2, round(math.dist(a, b) / (1.4 if s.fine else 4))); P = lambda t, q: (a[0] + (b[0] - a[0]) * t + r * math.cos(q), a[1] + (b[1] - a[1]) * t + 2.1 + .75 * math.sin(q), a[2] + (b[2] - a[2]) * t)
        for i in range(n):
            for j in range(m): q0, q1 = math.pi * j / m, math.pi * (j + 1) / m; c = (q0 + q1) / 2; v = [P(i / n, q0), P((i + 1) / n, q0), P((i + 1) / n, q1), P(i / n, q1)]; s.quad(v, (math.cos(c), math.sin(c), 0), S, M('#a99184'), flat=True); s.quad([(e, f - .03, g) for e, f, g in v], (-math.cos(c), -math.sin(c), 0), S, M('#8f7566'), flat=True)
        for i in range(n + 1): [s.bar(P(i / n, math.pi * j / m), P(i / n, math.pi * (j + 1) / m), .07, .07, S, M(W)) for j in range(m)]; k = i / n; [s.bar((a[0] + (b[0] - a[0]) * k + e * r, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k), P(k, 0 if e > 0 else math.pi), .06, .06, S, M(W)) for e in (-1, 1)] if i % 2 == 0 else None
    def flight(x, d0, d1, g=0.):
        n = 27 if s.fine else 9; L = lambda t: (y + g + (H - y - g) * t, d0 + (d1 - d0) * t)
        for j in range(n): h, a = L(j / n); h1, b = L((j + 1) / n); s.box((x - .95, h1 - .2, a), (x + .95, h1, b), S, M('#9aa1a6'), flat=True)
        for e in (-1, 1): s.bar((x + e * 1.02, y + g - .1, d0), (x + e * 1.02, H - .25, d1), .14, .5, S, M(GY)); rail((x + e * 1.05, y + g, d0), (x + e * 1.05, H, d1))
        m = (d0 + d1) / 2; cover((x, y + g, d0), (x, (y + g + H) / 2, m)); cover((x, (y + g + H) / 2 + .25, m), (x, H + .25, d1)); [s.box((x - .2, y - 3.5, a - .2), (x + .2, L(k)[0] - .4, a + .2), S, M(GY), skip='tb') for k, a in ((.45, d0 + (d1 - d0) * .45), (.8, d0 + (d1 - d0) * .8))]
    flight(0., -21.5, -4.2); flight(4.4, 17., 3.4)
    s.box((-1.3, H - .9, -4.2), (6., H, 3.4), S, M('#a7afb6'), step=3); [s.box((a - .28, y - 4., b - .28), (a + .28, H - .8, b + .28), S, M(GY), skip='tb') for a in (-.6, 5.) for b in (-3.4, 2.6)]
    for a, b in (((-1.2, H, -4.1), (-1.2, H, 3.3)), ((-1.2, H, 3.3), (3.3, H, 3.3)), ((1.1, H, -4.1), (5.9, H, -4.1)), ((5.9, H, 2.2), (5.9, H, 3.3))): rail(a, b)
    # 강을 건너는 초록 거더 다리
    x0, x1, a, b = 6., 104., -2.6, 1.9; s.box((x0, H - .35, a), (x1, H, b), S, M('#7b6a5d'), step=8); [s.box((x0, H - 1.9, c - .14), (x1, H - .3, c + .14), S, M(GN), step=8) for c in (a + .15, b - .15)]; [s.box((x0 + 2.4 * j, H - 1.9, c - .2), (x0 + 2.4 * j + .1, H - .3, c + .2), S, M('#35776a'), flat=True) for j in range(41) for c in (a + .15, b - .15)] if s.fine else None
    for c in (a, b): rail((x0, H, c), (x1, H, c), .32)
    for x in (15., 35., 55., 75., 95.): s.box((x - .9, y - 12., a - .2), (x + .9, H - 2.4, b + .2), 'concrete', P_('#9d9a92'), skip='b', step=4); s.box((x - 1.3, H - 2.4, a - .7), (x + 1.3, H - 1.9, b + .7), 'concrete', P_('#aaa79f'), step=4)
    s.box((x1 - .4, y - 6., a - .4), (x1 + 3., H, b + .4), 'concrete', P_('#a5a29a'), step=4)
ONLY = {'bk1202': louver, 'bk1198': turret, 'bk1200': port, 'bk1199': showroom, 'bk1201': showroom2, 'bk1340': tower, 'bk1382': cliff, 'bk1372': lodge, 'bk1396': frame2, 'bk1397': giwa, 'bk1100': store, 'bk1103': barn, 'bk1104': yard, 'bk2504': overpass}
