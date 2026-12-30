"""북한강 11.7~11.9km, 39.1km, 44.2km, 44.7km 에서 길에서 보이는 건물(2026-12-28). buildings_bukhangang_fronts.py 의 ONLY 에 이어 붙는다.
벽과 창은 참고 자료(11.7~11.9km 는 2025-11, 39.1km 는 2026-08, 44.2km 와 44.7km 는 2025-04)에서, 바닥꼴은 참고 자료에서 보았다. 높이와 길에서 보이지 않는 면은 어림이고 상호와 글자는 넣지 않는다.
-z 쪽 끝벽(s)이 길을 본다. e 는 되짚어 오는 쪽(남쪽), w 는 앞으로 가는 쪽의 벽이다"""
import math
from buildings_namhangang_homes import M, P_, S, out, block, hip, rails, peak
def flats(s, w, l, F_, y, y0):
    """11.74km 오른쪽: 벽돌 3층 공동 주택. 길 쪽은 창 한 줄과 가는 흰 띠 둘이 있는 박공벽. 참고 자료는 이 터를 나무 그림으로 덮어 놓아 자리는 참고 자료로 풀었다(어림)"""
    from buildings_bukhangang_fronts import bricks, faces, base, win
    x, d = w / 2, l / 2; T = y + 9.; C = '#b98a74'; f = block(s, -x, x, -d, d, y0, T, S, P_(C)); base(s, w, l, y0, y); peak(s, -x, 0, x, -d, d, T, T + 2.7, T, M(C), '#4a4b4c', '#dcdad4', .7)
    for q, F, L in faces(f, w, l):
        bricks(F, 0, L, y0, T, C, .02); G = out(F, .04); [F.slab(-.03, L + .03, y + h, y + h + .13, 0, .06, S, M('#dedbd3')) for h in (3.05, 3.65)]
        if q == 's': [win(G, L * .57, L * .57 + 1.15, y + h, y + h + 1.2, 2, '#e8e8e4', '#4f6068') for h in (1.2, 4.2, 7.1)]
        elif q != 'n':
            n = 8; u = (L - 3.2) / n; o = 3.2 if q == 'w' else 0.; a = L - 2.4 if q == 'e' else .5; G.glaze(a, a + 1.9, y + .2, y + 8.4, 2, [1.] * 5, '#2f3335', '#3f5259', bar=.07)
            for j in range(n):
                for h in (.7, 3.9, 6.8): c = o + u * (j + .5) - (0 if q == 'w' else 0); win(G, c - 1.05, c + 1.05, y + h, y + h + 1.75, 3, '#e8e8e4', '#5d7178'); F.slab(c - 1.25, c + 1.25, y + h - .18, y + h - .02, 0, .1, S, M('#dedbd3')); j % 2 and h > 1 and F.slab(c + 1.3, c + 2., y + h - .1, y + h + .5, 0, .4, S, M('#c9c9c4'))
    for j in range(8): z = -d + 2.4 + j * (l - 4.8) / 7; s.box((-2.2, T + 1.2, z - .5), (-1.2, T + 3.3, z + .5), S, P_('#d5d2cb')); s.box((-2.35, T + 3.3, z - .65), (-1.05, T + 3.45, z + .65), S, M('#8f8f8c'))
def tiled(s, w, l, F_, y, y0):
    """11.83km 오른쪽 긴 식당: 막돌 밑벽과 나무 기둥, 둘레를 두른 검은 기와 처마, 그 위의 짙은 비탈 지붕과 작은 흰 창, 가운데의 붉은 갈색 위층, 초록 옥상과 흰 옥탑"""
    from buildings_bukhangang_fronts import faces, base, win, awn
    x, d = w / 2, l / 2; T = y + 5.3; K, W = '#2c2a2b', '#4a352c'; f = block(s, -x, x, -d, d, y0, T, S, P_('#8d8478'), '#5d9378'); base(s, w, l, y0, y)
    for q, F, L in faces(f, w, l):
        G = out(F, .04); G.rect(0, L, y0, y + 1.2, S, P_('#7d7467'), .0); n = max(2, round(L / 3.6)); u = L / n
        for j in range(n + 1): F.slab(min(L - .2, max(0, u * j - .1)), min(L, max(.2, u * j + .1)), y0, y + 3., 0, .16, S, M(W))
        for j in range(n):
            a = u * j + .3; b = u * (j + 1) - .3
            if j % 3 != 1: win(G, a, b, y + 1.25, y + 2.6, 3, '#5a4336', '#46504d')
            else: G.rect(a, b, y + 1.2, y + 2.6, S, P_('#9a8f80'), .01)
            j % 2 == 0 and F.slab(u * (j + .5) - .5, u * (j + .5) + .5, y + 3.95, y + 4.95, 0, .5, S, M('#d9d9d3'))
        awn(s, F, -1.1, L + 1.1, y + 3.6, y + 2.95, 1.25, K); s.fine and [s.bar(F.at(v * .4, y + 3.63, .06), F.at(v * .4, y + 3., 1.25), .07, .07, S, M('#1f1e1f')) for v in range(-2, int(L / .4) + 3)]
        awn(s, F, -.35, L + .35, T + .35, y + 3.55, .5, '#3a2d2a')
    z0, z1 = -d + 12., -d + 25.; H = y + 7.7; g = block(s, -x + .5, x - .5, z0, z1, T, H, S, P_('#7a4a3c'), '#5d9378')
    for q in 'ew': F = g[q]; L = z1 - z0; awn(s, F, -.2, L + .2, H + .25, H - 1.3, .55, '#7d4436'); F.slab(-.1, L + .1, H - 1.65, H - 1.35, 0, .3, S, M('#d9d9d3')); [win(out(F, .04), L * p - .6, L * p + .6, T + .35, H - 1.75, 2, '#e4e4de') for p in (.2, .5, .8)]
    g = block(s, -x + .9, x - 2.4, -d + 26.5, -d + 33., T, T + 2.7, S, P_('#d8d8d2'), '#8f8f8a'); s.box((-1.6, T + 2.7, -d + 28.2), (1.2, T + 4.4, -d + 31.), S, P_('#dedfda')); s.box((-2.1, T + 4.4, -d + 27.7), (1.7, T + 4.6, -d + 31.5), S, M('#6d6a66')); win(out(g['e'], .04), 1.2, 5., T + .6, T + 2., 4, '#e4e4de')
def arbor(s, w, l, F_, y, y0):
    """39.12km 오른쪽: 넓은 짙은 갈색 모임지붕을 가는 기둥이 받친 정자 같은 집. 한쪽 칸만 벽이 있고 나머지는 트여 있다"""
    x, d = w / 2 - .7, l / 2 - .7; T = y + 2.7; s.box((-x, y0, -d), (x, y + .3, d), S, P_('#77706a')); C = '#3a2e29'
    [s.box((a - .08, y, b - .08), (a + .08, T, b + .08), S, M(C)) for a in (-x + .1, 0, x - .1) for b in (-d + .1, d - .1)]; hip(s, -x, x, -d, d, T, 1.05, '#57483f', .7, .7, rib=False, sof='#3a302b')
    f = block(s, .1, x - .15, -d + .2, d - .2, y + .3, T, S, P_('#3f322c')); win_ = out(f['s'], .04); win_.rect(.3, 1.2, y + .5, y + 2.3, S, M('#a8894a'), .0); s.box((-x, y + .95, -d + .05), (0, y + 1.05, -d + .13), S, M(C))
def brownwhite(s, w, l, F_, y, y0):
    """44.17km 오른쪽: 흰 판벽 2층집. 밤색 모서리와 처마, 짙은 갈색 모임지붕, 길 쪽의 넓은 창과 흰 온실 칸"""
    from buildings_bukhangang_fronts import faces, base, win
    x, d = w / 2, l / 2; T = y + 5.8; C, B = '#dcdcd7', '#4a3630'; f = block(s, -x, x, -d, d, y0, T, S, P_(C)); base(s, w, l, y0, y); hip(s, -x, x, -d, d, T, 1.9, '#4b413e', .8, 1., rib=False, sof='#5a4a42')
    for q, F, L in faces(f, w, l):
        s.fine and [F.slab(0, L, y + .4 + .3 * j, y + .42 + .3 * j, 0, .012, S, M('#bcbcb6')) for j in range(18)]; F.slab(-.05, .5, y0, T, 0, .07, S, M(B)); F.slab(L - .5, L + .05, y0, T, 0, .07, S, M(B)); F.slab(0, L, T - .3, T, 0, .1, S, M(B)); G = out(F, .05)
        if q == 's': win(G, L * .08, L * .44, y + 3.8, y + 5., 3, '#3b3533', '#55686c'); win(G, L * .08, L * .44, y + .7, y + 2.3, 3, '#e8e8e4', '#4d5c60'); F.slab(L * .5, L * .58, y0, T, 0, .12, S, M(B)); win(G, L * .62, L * .93, y + 3.9, y + 5., 2, '#ecece8', '#4f8f84'); win(G, L * .62, L * .93, y + .3, y + 2.4, 3, '#ecece8', '#4d5c60')
        else: n = max(2, round(L / 4)); [win(G, L * (j + .5) / n - .8, L * (j + .5) / n + .8, y + h, y + h + 1.3, 2, '#ecece8', '#4d5c60') for j in range(n) for h in (.9, 3.8)]
    s.box((x + .1, y0, -d + .3), (x + 2.6, y + .2, -d + 4.4), S, P_('#a9a49a')); s.box((x + .05, y + 2.75, -d + .1), (x + 2.8, y + 2.95, -d + 4.6), S, M('#e6e6e2'))
    [s.box((a, y, b), (a + .12, y + 2.8, b + .12), S, M('#e6e6e2')) for a in (x + 1.2, x + 2.5) for b in (-d + .3, -d + 2.3, -d + 4.3)]; s.box((x + 2.52, y + .2, -d + .4), (x + 2.56, y + 2.7, -d + 4.3), S, M('#5f7478'))
def villa(s, w, l, F_, y, y0):
    """44.66km 언덕 위: 강 쪽이 통유리인 흰 콘크리트 3층 두 채와 그 사이를 잇는 낮은 채. 강 쪽 층마다 발코니가 나온다"""
    from buildings_bukhangang_fronts import win, rim
    C, G_ = '#cfccc4', '#54707a'
    def slab_(x0, x1, z0, z1, H, n, side):
        f = block(s, x0, x1, z0, z1, y0, y + H, S, P_(C), '#b9b5ac'); W = x1 - x0
        [s.box((x0 + a, y + H, z0 + b), (x0 + a2, y + H + .4, z0 + b2), S, P_(C)) for a, b, a2, b2 in ((0, 0, W, .25), (0, z1 - z0 - .25, W, z1 - z0), (0, 0, .25, z1 - z0), (W - .25, 0, W, z1 - z0))]
        F = f['s']; G = out(F, .05)
        for k in range(n):
            h = y + .25 + k * 3.1; G.glaze(.35, W - .35, h, h + 2.55, 4, [1], '#e2e2de', G_, bar=.08)
            if k: s.box((x0, h - .35, z0 - 1.7), (x1, h - .1, z0), S, P_(C)); rails(s, [(x0 + .1, z0 - 1.6), (x1 - .1, z0 - 1.6)], h - .1, .95, '#aeb2b2', gap=.35, k=.03); s.box((x0, h - .1, z0 - 1.7), (x0 + .2, h + 2.75, z0), S, P_(C)) if k == n - 1 else None
        F = f['e']; L = z1 - z0; F.slab(L * .42, L * .46, y0, y + H, 0, .14, S, P_('#bdb9b0')); out(F, .04).glaze(L - 3.4 if side else .3, L - .3 if side else 3.4, y + 3.3, y + 5.6, 3, [1], '#e2e2de', G_, bar=.08)
        F = f['w']; [win(out(F, .04), L * p - .6, L * p + .6, y + h, y + h + 1., 2, '#e2e2de', G_) for p in (.3, .7) for h in (1., 4.1)]
        return f
    slab_(-4.5, 4.5, -7.2, 7.2, 9.6, 3, True); slab_(-16., -7.6, -3.4, 8., 6.8, 2, True)
    f = block(s, -7.6, -4.5, 1., 9., y0, y + 3.4, S, P_(C), '#b0aca3'); block(s, -14., 3.5, 8., 14.2, y0, y + 4.6, S, P_('#c5c2ba'), '#aba79e'); s.box((-7.6, y0, -4.), (-4.5, y + .3, 1.), S, P_('#b5b1a7'))
ONLY = {'bk1174f': flats, 'bk1183': tiled, 'bk3912': arbor, 'bk4417': brownwhite, 'bk4466': villa}
