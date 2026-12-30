"""남한강 양평 길가에서 따로 만든 집터. 표로 만드는 집(buildings_namhangang_yangpyeong.py)과 같은 파일에 들어간다.
좌표는 (x, 높이, d). 높이 0 은 가장 가까운 노선의 높이다. 자리와 크기는 2026-12 에 본 참고 자료의 방향으로 쟀다."""
import math, random
import buildings_namhangang_homes as H
from buildings_namhangang_homes import Shell as Full, M, P_, S, block, out
from buildings_namhangang import BR, brick, lin
from buildings_saejae_mid import post
class Shell(Full): lod = 0
def lid(s, a, b, c, d, t, top, side, under=None):
    """두께가 있는 지붕 한 장. a, b 는 처마, c, d 는 용마루 쪽(b 와 c 가 이웃)"""
    dn = lambda p: (p[0], p[1] - t, p[2]); s.quad([a, b, c, d], (0, 1, 0), S, M(top), step=3); s.quad([dn(a), dn(b), dn(c), dn(d)], (0, -1, 0), S, M(under or side), step=3); mx, mz = sum(p[0] for p in (a, b, c, d)) / 4, sum(p[2] for p in (a, b, c, d)) / 4
    for p, q in ((a, b), (b, c), (c, d), (d, a)):
        if p == q: continue  # 모임지붕 끝의 세모
        n = (q[2] - p[2], 0, -(q[0] - p[0])); k = 1 if n[0] * ((p[0] + q[0]) / 2 - mx) + n[2] * ((p[2] + q[2]) / 2 - mz) > 0 else -1; s.quad([dn(p), dn(q), q, p], (n[0] * k, 0, n[2] * k), S, M(side), step=4)
def seams(s, a, b, c, d, gap, col):
    """지붕의 물 흐르는 쪽 이음 줄"""
    n = max(2, round(math.dist(a, b) / (gap if s.fine else gap * 4))); L = lambda p, q, t: tuple(p[i] + (q[i] - p[i]) * t + (.03 if i == 1 else 0) for i in range(3)); [s.bar(L(a, b, j / n), L(d, c, j / n), .05, .05, S, M(col)) for j in range(n + 1)]
def porthole(F, x, y, r, fr='#d9d5cb'):
    n = 14 if F.s.fine else 8
    for q, c, k in ((r + .1, fr, .03), (r, '#46555c', .05)): [F.rect(x - q * math.cos(a), x + q * math.cos(a), y + q * math.sin(a) - q * 1.6 / n, y + q * math.sin(a) + q * 1.6 / n, S, M(c), k, flat=True) for a in [math.asin((j + .5) * 2 / n - 1) for j in range(n)]]
def slider(F, a, b, y0, y1, fr='#eceae3', n=2, low='#55656c'): H.opening(F, a, b, y0, y1, fr, True, n, False)
def rockwall(s, r, x0, x1, line, tiers, gap=None, back=1.05, tones=None):
    """모난 큰 돌을 단마다 물려 쌓은 축대. line(x) 는 맨 아랫단의 앞면 d, back 은 단마다 뒤로 물리는 길이"""
    TONE = tones or ('#8d908e', '#7a7d7d', '#9b9b97', '#6a6e6f', '#8a867d', '#958b7b')
    for t in range(tiers):
        x = x0 - r.uniform(0, 1.)
        while x < x1:
            w = r.uniform(.9, 2.1) * (1.15 - .12 * t) * (1 if s.fine else 1.6); h = r.uniform(.85, 1.2) if t < tiers - 1 else r.uniform(.6, 1.); c = x + w / 2; d = line(c) + t * back + r.uniform(-.14, .14); y = t * .88 - .15 + r.uniform(-.08, .08); e = r.uniform(.9, 1.4)
            if not (gap and gap[0] - .2 < c < gap[1] + .2):
                j = lambda k=.14: r.uniform(-k, k); q = .84 + r.uniform(-.1, .1); P = [(x + j(), y, d + j()), (x + w + j(), y, d + j()), (x + w + j(), y, d + e), (x + j(), y, d + e)]; m = y + h * .62; W = [(p[0] + j(.1), m + j(.1), p[2] + (j(.1) - .03 if i < 2 else 0)) for i, p in enumerate(P)]; Q = [(c + (p[0] - c) * q, y + h + j(.12), d + e / 2 + (p[2] - d - e / 2) * q) for p in P]; k = P_(r.choice(TONE)); u = r.uniform(.8, 1.); lo = tuple(v * .78 * u for v in k)
                for A, C, tint in ((P, W, lo), (W, Q, k)):
                    for i in range(4):
                        a, b = A[i], A[(i + 1) % 4]; f, g = C[(i + 1) % 4], C[i]; z = (((b[2] - a[2])), .12, -(b[0] - a[0])); o = 1 if z[0] * ((a[0] + b[0]) / 2 - c) + z[2] * ((a[2] + b[2]) / 2 - d - e / 2) > 0 else -1; i == 2 and not s.fine or s.quad([a, b, f, g], (z[0] * o, .35 if C is Q else .1, z[2] * o), 'concrete', tint, flat=True)
                s.quad(Q, (0, 1, 0), 'concrete', tuple(min(1., v * 1.06) for v in k), flat=True)
            x += w * .96
def brick146(fine):
    """41.24km 왼쪽 돌 축대 위의 벽돌집. 원점은 길 쪽 박공벽의 북쪽 모서리, x 는 길을 따라 남쪽, d 는 길에서 멀어지는 쪽.
    잰 것(2015-07 참고 자료 세 자리): 바닥꼴, 길보다 3.2m 높은 마당, 길을 보는 큰 박공, 북쪽을 보는 작은 박공 덩이, 둥근 창, 흰 난간의 발코니, 굴뚝, 돌 축대와 갈색 문. 어림: 뒤쪽 벽의 창, 뒤채의 높이"""
    s = Shell(fine); r = random.Random(146); Y, E = 3.2, 9.2; BK, CR, RF, SM = '#a8866a', '#dcd6c6', '#525c61', '#434c51'
    def walls(x0, x1, d0, d1, y1):
        f = block(s, x0, x1, d0, d1, Y - .9, y1, S, P_(BK))
        for k, L in (('s', x1 - x0), ('n', x1 - x0), ('w', d1 - d0), ('e', d1 - d0)): brick(f[k], 0, L, Y - .9, y1, BK, .012); f[k].slab(-.03, L + .03, Y - 1., Y + .35, 0, .05, 'concrete', P_('#8d8982'))
        return f
    a = walls(0, 6.6, 0, 11., E); b = walls(6.6, 10.8, 1.5, 11., E); c = walls(-3.3, 0, 2.5, 6.9, 8.55); e = walls(0, 6., 11., 18.5, 8.)
    T = 11.5; R = 11.1
    for d, n in ((0., -1), (11., 1)): brickgable(s, [(0, E, d), (6.6, E, d), (3.3, T, d)], (0, 0, n), BK)
    brickgable(s, [(10.8, E, 1.5), (10.8, E, 11.), (10.8, R, 6.2)], (1, 0, 0), BK); brickgable(s, [(0, 8., 18.5), (6., 8., 18.5), (3., 9.6, 18.5)], (0, 0, 1), BK)
    o = .75; k = (T - E) / 3.3; u = .16
    for x, z in ((-.6, 1), (7.2, -1)):
        y = E - .6 * k + u; A = [(x, y, -o), (x, y, 11.5), (3.3, T + u, 11.5), (3.3, T + u, -o)]; lid(s, *A, .2, RF, CR); seams(s, *A, .6, SM)
    k = (R - E) / 4.7
    for d in (.8, 11.6):
        y = E - (.7 if d < 6 else .6) * k + u; A = [(4.2, y, d), (11.6, y, d), (11.6, R + u, 6.2), (4.2, R + u, 6.2)]; lid(s, *A, .2, RF, CR); seams(s, *A, .6, SM)
    # 북쪽 덩이: 박공이 북쪽(오는 길)을 보고 용마루는 길과 나란하다
    brickgable(s, [(-3.3, 8.55, 2.5), (-3.3, 8.55, 6.9), (-3.3, 9.5, 4.7)], (-1, 0, 0), BK)
    for d in (1.95, 7.45): A = [(-3.5, 8.42, d), (.1, 8.42, d), (.1, 9.62, 4.7), (-3.5, 9.62, 4.7)]; lid(s, *A, .18, RF, '#3f4447', '#4a4743'); seams(s, *A, .6, SM)
    for x, z in ((-.5, 1), (6.5, -1)): A = [(x, 7.9, 10.9), (x, 7.9, 19.1), (3., 9.75, 19.1), (3., 9.75, 10.9)]; lid(s, *A, .2, RF, CR)
    # 창
    g = out(a['s'], .03); porthole(a['s'], 3.3, 10.15, .36); slider(g, 2.1, 4.5, 6.9, 8.6); slider(g, 1.6, 4.7, Y + .5, Y + 2.4, n=3); a['s'].slab(0, 6.6, 6.05, 6.2, 0, .05, S, M('#a9a294'))
    g = out(b['s'], .03); slider(g, .9, 3.1, 5.8, 8.2); slider(g, .5, 3.6, Y + .1, Y + 2.4, n=3); g = out(b['e'], .03); porthole(b['e'], 4.7, 9.9, .34); slider(g, 1.2, 3.4, 6.9, 8.5); slider(g, 5.6, 7.8, 6.9, 8.5); slider(g, 1., 3.6, Y + .3, Y + 2.4); slider(g, 5.6, 7.8, Y + .9, Y + 2.3)
    g = out(c['w'], .03); slider(g, 1.9, 2.9, 7., 8.); slider(g, 1.6, 2.8, Y + .9, Y + 2.); g = out(a['w'], .03); slider(g, 11 - 1.55, 11 - 1.05, 6.7, 8.1, n=1); g = out(e['e'], .03); slider(g, 2., 4., Y + .9, Y + 2.3); slider(g, 2.2, 3.8, 6.3, 7.5); g = out(e['w'], .03); slider(g, 2., 3.4, Y + .9, Y + 2.2)
    [s.bar((x, E - .1, d), (x, Y, d), .09, .09, S, M('#5a4b41')) for x, d in ((6.66, 1.4), (10.7, 1.42))]
    # 발코니: 흰 엑스 살 난간
    X0, X1, D = -.6, 11.3, -1.; W = M('#e9e7e0'); s.box((X0, 5.55, D), (X1, 5.72, 1.5), S, W, step=3); s.box((X0, 5.55, 0), (0, 5.72, 1.), S, W); [post(s, x, D + .1, Y - .1, 5.6, .13, '#e0ddd4') for x in (X0 + .1, 3.3, 6.9, X1 - .1)]
    for p, q in (((X0, D), (X1, D)), ((X1, D), (X1, 1.5)), ((X0, D), (X0, 1.))):
        [s.bar((p[0], h, p[1]), (q[0], h, q[1]), .07, .07, S, W) for h in (5.9, 6.65)]; n = max(1, round(math.dist(p, q) / 1.05)); L = lambda t, h: (p[0] + (q[0] - p[0]) * t, h, p[1] + (q[1] - p[1]) * t)
        for j in range(n): s.bar(L(j / n, 5.7), L(j / n, 6.7), .08, .08, S, W); fine and [s.bar(L((j + v) / n, 5.9), L((j + 1 - v) / n, 6.65), .04, .04, S, W) for v in (0, 1)]
        s.bar(L(1, 5.7), L(1, 6.7), .08, .08, S, W)
    f = block(s, 6.7, 7.7, 3.1, 4.1, 9.2, 12.2, S, P_(BK)); [brick(f[k], 0, 1., 9.2, 12.2, BK, .012) for k in 'snew']; s.box((6.6, 12.2, 3.), (7.8, 12.32, 4.2), 'concrete', P_('#7c7872')); [s.bar((x, 12.3, d), (x, 12.65, d), .06, .06, S, M('#2d2f31')) for x in (6.8, 7.6) for d in (3.2, 4.)]; s.box((6.65, 12.62, 3.05), (7.75, 12.7, 4.15), S, M('#2d2f31'))
    # 축대, 턱, 문
    line = lambda x: -7.5 - .05 * x; rockwall(s, r, -7., 25., line, 3, (8.1, 10.3)); s.bar((-8., -.06, line(-8.) - .25), (25.5, -.06, line(25.5) - .25), .16, .34, 'concrete', P_('#8f8c85'), True)
    for j in range(4): s.box((8.2, -.3, line(9.) + .1 + j * .42), (10.2, .24 + j * .24, line(9.) + .6 + j * .42), 'concrete', P_('#a19c92'), step=4)
    d = line(9.) + 1.9; s.box((8.1, -.2, d - .1), (10.3, .98, d + 2.), 'concrete', P_('#938e85'), step=4)
    for x in (8.22, 9.24): s.box((x, .98, d), (x + .98, 2.85, d + .06), S, M('#5e322a'), step=3); fine and [s.box((x + .07, y, d - .02), (x + .91, y + .02, d), S, M('#472520')) for y in (1.5, 2.1, 2.7)]
    [post(s, x, d + .03, .9, 2.95, .12, '#4a2822') for x in (8.16, 10.28)]
    return s
def brickgable(s, P, n, c):
    """박공 세모. 처마 그늘이 전체에 번지지 않게 층으로 나눈다"""
    i = 0 if n[2] else 2; L = lambda p, q, k: tuple(a + (b - a) * k for a, b in zip(p, q)); m = 5 if s.fine else 2
    for j in range(m): Q = [L(P[0], P[2], j / m), L(P[1], P[2], j / m), L(P[1], P[2], (j + 1) / m), L(P[0], P[2], (j + 1) / m)]; s.quad(Q, n, 'buff', BR(c), uv=[(p[i], p[1] / 1.072) for p in Q], step=.8)
def fence137(s, x0, x1, d):
    """회색 블록 기둥과 갈색 가로 널 담"""
    n = max(1, round((x1 - x0) / 2.35)); G, W = P_('#74787b'), ('#5c4639', '#513d32', '#644c3e')
    for j in range(n + 1):
        x = x0 + (x1 - x0) * j / n; s.box((x - .25, -.4, d - .22), (x + .25, 1.45, d + .22), 'concrete', G, step=2); s.box((x - .29, 1.45, d - .26), (x + .29, 1.52, d + .26), 'concrete', P_('#8b8f91'))
        if j < n:
            b = x + (x1 - x0) / n; s.box((x + .25, -.4, d - .1), (b - .25, .55, d + .1), 'concrete', G, step=2); [s.box((x + .25, .66 + i * .27, d - .04), (b - .25, .87 + i * .27, d + .04), S, M(W[(i + j) % 3]), step=3) for i in range(3)]; fine_ = s.fine and s.box((x + .25, .57, d - .08), (b - .25, 1.45, d - .06), S, M('#2c2e30'), step=3)
def dark137(fine):
    """38.60km 오른쪽의 검은 집과 옆 회색 집. x 는 동, d 는 북. 원점은 검은 집 가운데 박공의 길 쪽 벽 언저리.
    잰 것(2026-08 참고 자료 두 자리): 바닥꼴, 층 높이, 박공의 기운 정도, 아치 창 셋, 2층이 앞으로 나온 골강판 덩이, 갈색 단층과 유리 난간, 동쪽 낮은 채, 블록 기둥 담, 회색 2층집의 옥상 난간과 태양광 지붕, 나무 현관. 어림: 뒤쪽 벽"""
    s = Shell(fine); K, BR_ = '#35373b', '#40372f'; DK = '#2a2c2f'
    def ribs(F, L, y0, y1, a=0., c='#26282b', g=.42): [F.rect(x, x + .05, y0, y1, S, M(c), .035, flat=True) for x in [a + (L - a) * j / m for m in [max(2, round((L - a) / (g if s.fine else 1.6)))] for j in range(m + 1)]]
    def tiles(F, L, y0, y1): F.rect(0, L, y0, y1, 'concrete', P_('#453b34'), .01, step=3); s.fine and [F.rect(0, L, y, y + .015, S, M('#2a2420'), .025, flat=True) for y in [y0 + .6 * j for j in range(1, int((y1 - y0) / .6) + 1)]]
    # 가운데 박공. 용마루가 동쪽으로 치우쳤다
    x0, xr, x1, W, T, E = -6.3, -1.8, 1.6, 7.0, 8.7, 7.9; f = block(s, x0, x1, -6., .5, -.3, W, S, P_(K)); a = f['n']; s.quad([(x0, W, .5), (x1, W, .5), (x1, E, .5), (xr, T, .5)], (0, 0, 1), S, P_(K), step=3); s.quad([(x0, W, -6.), (x1, W, -6.), (x1, E, -6.), (xr, T, -6.)], (0, 0, -1), S, P_(K), step=3); s.quad([(x1, W, .5), (x1, W, -6.), (x1, E, -6.), (x1, E, .5)], (1, 0, 0), S, P_(K))
    for A in ([(x0 - .6, W - .1, -6.5), (x0 - .6, W - .1, 1.3), (xr, T + .2, 1.3), (xr, T + .2, -6.5)], [(x1 + .5, E + .08, -6.5), (x1 + .5, E + .08, 1.3), (xr, T + .2, 1.3), (xr, T + .2, -6.5)]): lid(s, *A, .28, '#3b4046', DK, '#3a3632'); seams(s, *A, .5, '#2f3338')
    G = out(a, .02); L = x1 - x0
    for x, b, t in ((-4.6, 1.3, 6.3), (-2.4, .9, 6.7), (-.2, .9, 6.2)):
        u = x1 - x; w = .31; G.rect(u - w - .09, u + w + .09, b - .1, t + .1, S, M('#17191b'), .02, flat=True); G.rect(u - w, u + w, max(b, 3.6), t, S, M('#3a72a8'), .04, flat=True); G.rect(u - w, u + w, b, 3.5, S, M('#27343d'), .04, flat=True); [G.rect(u - q, u + q, t + y, t + y + .1, S, M('#17191b'), .04, flat=True) for q, y in ((.38, .0), (.34, .08), (.27, .16), (.16, .24))]; fine and [G.rect(u - w, u + w, y, y + .05, S, M('#17191b'), .055, flat=True) for y in (2.3, 4.9)]
    fine and [G.rect(x1 - x - .05, x1 - x + .05, y, y + .8, S, M('#7f7a72'), .03, flat=True) for x, y in ((-5.6, 5.), (-3.5, 2.2), (-1.3, 5.6), (-3.5, 5.2), (.8, 3.2))]
    # 동쪽: 2층이 북쪽과 동쪽으로 나온 골강판 덩이. 아래층은 물러난 짙은 갈색 돌벽
    X0, X1, D0, D1 = 1.6, 8.5, -8., 3.; g = block(s, X0, X1, D0, D1 - 1.3, -.3, 3.4, 'concrete', P_(BR_)); [tiles(g[k], (X1 - X0) if k in 'ns' else D1 - 1.3 - D0, -.3, 3.4) for k in 'nes']; q = out(g['n'], .03); H.opening(q, .8, 1.9, 1., 2.4, DK, True, 1, False); H.opening(q, 3.6, 4.5, .5, 2.6, DK, True, 1, False)
    h = block(s, X0, X1, D0, D1, 3.4, 6.9, S, P_(K)); s.quad([(X0, 3.4, D0), (X1, 3.4, D0), (X1, 3.4, D1), (X0, 3.4, D1)], (0, -1, 0), S, P_('#2c2a28'), step=3); [ribs(h[k], X1 - X0 if k in 'ns' else D1 - D0, 3.4, 6.9) for k in 'nws']; h['e'].rect(0, D1 - D0, 3.4, 6.9, S, P_('#c8b79a'), .015, step=3); h['e'].rect(D1 - D0 - 3.4, D1 - D0, 3.4, 6.5, 'concrete', P_('#453b34'), .03, step=3)
    q = out(h['n'], .05); H.opening(q, .35, 3.2, 4.9, 6.2, DK, True, 3, False); H.opening(q, 5.6, 6.3, 5.4, 6.1, DK, True, 1, False); q = out(h['e'], .04); H.opening(q, 5.6, 6.4, 5., 6.1, DK, True, 1, False)
    A = [(X1 + .7, 7., D0 - .5), (X1 + .7, 7., D1 + .5), (X0 - .1, 7.5, D1 + .5), (X0 - .1, 7.5, D0 - .5)]; lid(s, *A, .32, '#3b4046', DK, '#3a3632'); seams(s, *A, .5, '#2f3338'); [s.quad([(X0, 6.9, d), (X1, 6.9, d), (X1, 7., d), (X0, 7.4, d)], (0, 0, k), S, P_(K)) for d, k in ((D1, 1), (D0, -1))]
    # 동쪽 끝 낮은 채
    g = block(s, 8.5, 13., -5.5, -.1, -.3, 3.1, 'concrete', P_(BR_)); [tiles(g[k], 4.5 if k in 'ns' else 5.4, -.3, 3.1) for k in 'nes']; H.opening(out(g['n'], .03), .9, 2.1, 1.1, 2.5, DK, True, 1, False); H.opening(out(g['e'], .03), 1.6, 3.6, .8, 2.5, DK, True, 2, False); s.box((8.5, 3.1, -5.5), (13., 3.35, -.1), S, P_('#c8b79a')); lid(s, (13.6, 3.35, -6.), (13.6, 3.35, .5), (8.4, 4.1, .5), (8.4, 4.1, -6.), .2, '#3b4046', DK, '#c8b79a')
    # 서쪽 갈색 단층과 옥상 마당
    g = block(s, -10., -6.3, -9.5, 1., -.3, 4., 'concrete', P_(BR_)); [tiles(g[k], 3.7 if k in 'ns' else 10.5, -.3, 4.) for k in 'nws']; block(s, -6.3, 1.6, -9.5, -6., -.3, 4., 'concrete', P_(BR_)); s.box((-10.3, 3.85, -9.8), (-6.3, 4.2, 1.3), S, M(DK), step=3); s.box((-6.3, 3.85, -9.8), (1.6, 4.2, -6.), S, M(DK), step=3); s.quad([(-10., 4.23, -9.5), (-6.3, 4.23, -9.5), (-6.3, 4.23, 1.), (-10., 4.23, 1.)], (0, 1, 0), 'concrete', P_('#b8b2a6'), step=3); s.quad([(-6.3, 4.23, -9.5), (1.6, 4.23, -9.5), (1.6, 4.23, -6.), (-6.3, 4.23, -6.)], (0, 1, 0), 'concrete', P_('#b8b2a6'), step=3)
    H.opening(out(g['n'], .03), .7, 2.9, 1.5, 2.7, DK, True, 2, False); fine and [g['n'].rect(x, x + .1, y, y + .75, S, M('#8d8578'), .03, flat=True) for x, y in ((.3, .7), (3.3, 2.4))]
    for p, q in (((-10.1, 1.1), (-6.3, 1.1)), ((-10.1, 1.1), (-10.1, -9.6))): n = round(math.dist(p, q) / 1.3); [s.bar((p[0] + (q[0] - p[0]) * j / n, 4.2, p[1] + (q[1] - p[1]) * j / n), (p[0] + (q[0] - p[0]) * j / n, 5.2, p[1] + (q[1] - p[1]) * j / n), .05, .05, S, M('#c9ced0')) for j in range(n + 1)]; [s.bar((p[0], y, p[1]), (q[0], y, q[1]), .045, .045, S, M('#c9ced0')) for y in (4.35, 5.2)]; fine and s.bar((p[0], 4.78, p[1]), (q[0], 4.78, q[1]), .012, .72, 'glass', lin('#a9c4c0'))
    # 담과 문
    fence137(s, -10.3, 11.6, 5.); fence137(s, 19.8, 24.4, 5.)
    for x, w in ((12.5, .85), (14.6, .85), (19.1, .85)): s.box((x - w / 2, -.4, 4.6), (x + w / 2, 1.95, 5.4), 'concrete', P_('#4b4e51'), step=2); s.box((x - w / 2 - .02, 1.1, 4.58), (x + w / 2 + .02, 1.2, 5.42), S, M('#a5a8aa')); s.box((x - w / 2 - .06, 1.95, 4.54), (x + w / 2 + .06, 2.05, 5.46), S, M('#2c2e30'))
    for x, b in ((12.95, 14.15), (15.05, 18.65)):
        s.box((x, .1, 4.97), (b, 1.75, 5.01), S, M('#26282a')); m = 1 if b - x < 2 else 3; [s.box((x + (b - x) * j / m + .1, .22 + i * .25, 5.01), (x + (b - x) * (j + .86) / m, .43 + i * .25, 5.05), S, M(('#735640', '#674d3a')[i % 2]), step=3) for j in range(m) for i in range(6)]
    # 회색 2층집
    C = '#6f7477'; O = [(-31., -14., -13., -6.), (-26.5, -18.5, -18., -13.), (-18.5, -14., -15.5, -13.)]
    for i, (p, q, u, v) in enumerate(O):
        t = 7.2 if i < 2 else 3.6; g = block(s, p, q, u, v, -.3, t, 'plaster', P_(C)); s.box((p - .25, t, u - .25), (q + .25, t + .28, v + .25), 'concrete', P_('#5b6063'), step=3); s.quad([(p, t + .3, u), (q, t + .3, u), (q, t + .3, v), (p, t + .3, v)], (0, 1, 0), 'concrete', P_('#c4beb2'), step=3); [g[k].rect(0, q - p if k in 'ns' else v - u, 3.55, 3.65, S, M('#54595c'), .02, flat=True) for k in 'nswe' if i < 2]
        if i: continue
        z = out(g['n'], .03); [H.opening(z, a, b, y, y + 1.1, DK, True, n, False) for a, b, y, n in ((1.2, 2.4, 5.1, 1), (4., 5.6, 5.1, 2), (12.4, 14., 5.1, 2), (15.2, 16.2, 5.3, 1), (1.4, 3., 1.3, 2), (12.6, 14.4, 1.3, 2))]; z = out(g['e'], .03); [H.opening(z, a, b, y, y + .75, DK, True, n, False) for a, b, y, n in ((3., 5.6, 5.4, 3), (4.4, 5.6, 1.7, 1), (.8, 1.8, 5.4, 1))]; z = out(g['w'], .03); H.opening(z, 2., 4., 5., 6.2, DK, True, 2, False)
        n = 12
        for P0, P1 in (((p, v), (q, v)), ((q, v), (q, u)), ((p, v), (p, u)), ((p, u), (q, u))):
            n = round(math.dist(P0, P1) / (.16 if fine else 1.2)); L_ = lambda j, y: (P0[0] + (P1[0] - P0[0]) * j / n, y, P0[1] + (P1[1] - P0[1]) * j / n); [s.bar(L_(0, y), L_(n, y), .05, .05, S, M('#3a3d40')) for y in (t + .45, t + 1.35)]; [s.bar(L_(j, t + .3), L_(j, t + 1.35), .025 if j % 8 else .06, .025 if j % 8 else .06, S, M('#3a3d40')) for j in range(n + 1)]
    g = block(s, -25., -20.5, -10., -6.05, 7.2, 9.6, 'plaster', P_(C)); H.opening(out(g['n'], .03), 1.8, 2.6, 7.6, 9., DK, True, 1, False); s.box((-25.3, 9.6, -10.3), (-20.2, 9.8, -5.7), 'concrete', P_('#5b6063')); g = H.Face(s, (-22.2, 0, -5.95), (-1, 0), (0, 1)); H.opening(g, 0, .9, 3.9, 7.4, DK, True, 1, False)
    A = [(-26.6, 10.6, -12.6), (-22.2, 10.6, -12.6), (-22.2, 12., -6.2), (-26.6, 12., -6.2)]; lid(s, *A, .12, '#22303f', '#8f9598', '#5f666a'); [post(s, x, d, 7.4, y, .1, '#8f9598') for x, d, y in ((-26.3, -12.3, 10.55), (-22.5, -12.3, 10.55), (-26.3, -6.6, 11.8), (-22.5, -6.6, 11.8))]; fine and [s.bar((-26.6 + 1.1 * j, 10.62, -12.6), (-26.6 + 1.1 * j, 12.02, -6.2), .04, .03, S, M('#8fa0ae')) for j in range(5)]
    g = block(s, -24.6, -21.8, -6., -4.6, -.3, 2.9, 'wood', P_('#5f4433')); s.box((-24.9, 2.9, -6.), (-21.5, 3.1, -4.2), S, M('#4b3226')); H.opening(out(g['n'], .03), .7, 2.1, .1, 2.4, '#4a3427', True, 2, False); fine and [g[k].rect(x, x + .06, -.2, 2.9, S, M('#4a3427'), .03, flat=True) for k in 'nwe' for x in ((.2, .5, 2.25, 2.55) if k == 'n' else (.4, .9))]
    return s
LOTS = {'namhangang-hajapo': (('brick146', brick146, 5, .1),), 'namhangang-gaegun': (('dark137', dark137, 5, .1),)}
