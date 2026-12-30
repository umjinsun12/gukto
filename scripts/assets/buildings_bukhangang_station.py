"""북한강 39.6km 오른쪽 가평역과 앞마당의 모형. 다른 북한강 묶음을 다시 굽지 않게 파일을 따로 둔다:
blender -b --factory-startup -t 4 -P scripts/assets/buildings_bukhangang_station.py -- public/models/bukhangang-station-buildings.glb
그다음 node scripts/assets/pack_glb.mjs public/models/bukhangang-station-buildings.glb
바닥꼴과 지붕 윤곽은 2026-12 에 본 참고 자료(높은 곳이 기울어 찍힌 만큼 되돌렸다), 벽과 창, 색은 2026년 8월 참고 자료를 따랐고 가려진 데만 2015년 8월 것을 보았다.
높이는 문화로의 참고 자료 두 자리에서 각도로 푼 어림이다(1할쯤 틀릴 수 있다). 선로 쪽 벽은 보이지 않아 어림이다. 역 이름, 상표, 안내 글자는 넣지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_namhangang import B
from buildings_namhangang_yangpyeong import earcap
from buildings_namhangang_homes import Shell, M, P_, S, block, out
from buildings_bukhangang import edge, rails
BLUE, DEEP, WHITE, YEL, GLASS = '#5794b6', '#457f9f', '#e3e5e3', '#efb01f', '#2d4a63'
def ring(s, R, y0, y1, c, top=None, bot=None, mat=S, step=3):
    """둘레 R(시계 반대 방향)의 벽과 위아래 뚜껑"""
    for a, b in zip(R, R[1:] + R[:1]): f, l = edge(s, a, b); f.rect(0, l, y0, y1, mat, P_(c), step=step)
    top and earcap(s, R, y1, M(top)); bot and earcap(s, R, y0, M(bot), -1)
def deck(s, R, y, h=.6, seam=1.5):
    """기둥 위에 얹힌 흰 지붕 판"""
    ring(s, R, y, y + h, WHITE, '#dfe1de', '#c9ccca')
def bars(F, a, b, ys, c=WHITE, h=.13, z=.14): [F.slab(a, b, y, y + h, 0, z, S, M(c)) for y in ys]
def panes(s, F, a, b, xs, ys, fr=WHITE, g=GLASS, k=.09):
    """유리벽: xs 는 세로 살, ys 는 가로 살"""
    F.rect(a, b, ys[0], ys[-1], S, M(g), .02, flat=True)
    if s.fine:
        for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
            for j, (y0, y1) in enumerate(zip(ys, ys[1:])):
                q = (i * 7 + j * 5 + i * j) % 6
                if q < 2: F.rect(x0, x1, y0, y1, S, M(('#4f86a8', '#22384c')[q]), .03, flat=True)
        [F.slab(x - k / 2, x + k / 2, ys[0], ys[-1], .02, .1, S, M(fr), skip='tb') for x in xs]
    [F.slab(a, b, y - k / 2, y + k / 2, .02, .1, S, M(fr)) for y in (ys if s.fine else ys[::2])]
def grid(a, b, n): return [a + (b - a) * i / n for i in range(n + 1)]
def station396(fine):
    """가평역. 원점은 가운데 유리벽의 왼쪽 앞, x 는 북동(광장에서 볼 때 오른쪽), d 는 선로 쪽"""
    s = Shell(fine); T = 10.7
    # 몸체: 양옆 벽은 광장에서 볼 때 뒤로 물러나며, 오른쪽은 둥글게 돈다
    C = [(19.4, .8), (22.4, .5), (26.4, 1.5), (30.4, 2.8), (34.2, 4.3), (37.6, 6.), (41.2, 8.), (44.2, 10.2), (45.6, 12.)]; E = [(43.4, 13.8), (39.2, 11.2), (33.8, 9.2)]
    R = [(-21.9, 4.8), (1.2, .8)] + C + E + [(33.8, 23.7), (-21.9, 23.7)]; ring(s, R, -.6, T, BLUE, '#a19d93')
    for a, b in (((-21.9, 23.6), (33.8, 23.6)), ((-21.8, 4.9), (-21.8, 23.6)), ((33.7, 9.3), (33.7, 23.6))): s.bar((a[0], T + .2, a[1]), (b[0], T + .2, b[1]), .3, .5, S, M('#8dbdd2'))
    if fine:   # 벽판의 줄눈
        for a, b in zip(R, R[1:] + R[:1]): f, l = edge(s, a, b); f = out(f, .015); [f.rect(0, l, y, y + .035, S, M(DEEP), .0, flat=True) for y in (4.9, 6.3, 7.7, 9.1)]
    # 왼쪽 옆채: 세 줄 흰 살, 트인 칸, 가로 띠창
    F, L = edge(s, (-21.9, 4.8), (1.2, .8)); F = out(F, .04)
    bars(F, -.1, 2.9, (7.3, 8., 8.7), h=.16, z=.3); F.rect(3.3, 8.6, 4.9, 8.9, S, M('#51656f'), .0, flat=True); F.rect(3.3, 8.6, 4.9, 5.9, S, M('#4c565b'), .02, flat=True); [F.slab(x, x + .09, 4.9, 8.9, 0, .1, S, M(DEEP), skip='tb') for x in (3.3, 8.5)]
    if fine: [F.slab(3.4, 8.5, y, y + .05, .05, .1, S, M('#d5d9d8')) for y in (5.25, 5.55, 5.85)]
    F.rect(9.7, L - .1, 5., 9.35, S, M(GLASS), .0, flat=True); bars(F, 9.6, L - .05, (4.95, 5.75, 6.55, 7.35, 8.15, 8.75, 9.3)); fine and [F.slab(x, x + .06, 5., 9.3, .0, .05, S, M('#6c8898'), skip='tb') for x in grid(9.7, L - .1, 11)[1:-1]]
    bars(F, 9.7, L - .1, (7.62,), c=BLUE, h=.42, z=.06)
    # 왼쪽 1층: 파란 판과 흰 기둥, 가게 유리
    F.slab(-.2, L, 3.85, 4.6, 0, .7, S, P_(WHITE)); [F.slab(x, x + .7, -.4, 3.9, 0, .55, S, P_('#dcdedc'), skip='tb') for x in (3.6, 9.4, 13.6, 17.8)]; F.rect(6.6, 8.3, .1, 2.5, S, M('#3c6fa6'), .02, flat=True)
    for a, b in ((10.4, 13.3), (14.6, 17.5), (18.8, L - .2)): panes(s, F, a, b, grid(a, b, 3), [.3, 2.5, 3.6], g='#3a474e')
    # 옆과 뒤
    f, l = edge(s, (-21.9, 23.7), (-21.9, 4.8)); f = out(f, .04); bars(f, l - 3., l + .1, (7.3, 8., 8.7), h=.16, z=.3); [panes(s, f, a, a + 3., grid(a, a + 3., 3), [y, y + 1.5]) for a in (3., 8.) for y in (5.6, 1.2)]
    f, l = edge(s, (33.8, 23.7), (-21.9, 23.7)); f = out(f, .04); [f.rect(a, a + 3.2, y, y + 1.3, S, M('#41535f'), 0, flat=True) for a in grid(3, l - 6, 8) for y in (5.8, 1.6)]
    # 오른쪽 둥근 옆채: 띠창, 1층 유리, 흰 처마
    n = len(C) - 1
    for i, (a, b) in enumerate(zip(C, C[1:])):
        f, l = edge(s, a, b); f = out(f, .04); w = 1 <= i <= 4
        if w: f.rect(0, l, 5., 9.35, S, M(GLASS), 0, flat=True); bars(f, 0, l, (4.95, 5.75, 6.55, 7.35, 8.15, 8.75, 9.3)); bars(f, 0, l, (7.62,), c=BLUE, h=.42, z=.06); fine and [f.slab(x, x + .06, 5., 9.3, 0, .05, S, M('#6c8898'), skip='tb') for x in grid(0, l, 2)[:-1]]
        if i == 0: f.rect(.2, l, 5., 9.35, S, M(GLASS), 0, flat=True); bars(f, .2, l, (4.95, 6.05, 7.15, 8.25, 9.3))
        if i >= n - 2: bars(f, 0, l, (7.3, 8., 8.7), h=.16, z=.3)
        if i <= 5: panes(s, f, .1, l - .1, grid(.1, l - .1, 3), [.35, 1.4, 2.5, 3.6]); f.slab(-.05, l + .05, 3.8, 4.5, 0, .2, S, P_(WHITE))
    deck(s, [(14.9, -1.1), (22.6, -1.5), (27., -.2), (31.3, 1.2), (37.4, 3.9), (36.6, 5.4), (30.4, 2.8), (22.4, .5), (14.9, .5)], 4.3, .35)
    # 옥상의 흰 지붕 판과 기둥
    deck(s, [(-23.6, 4.2), (-7., 4.2), (-7., 8.), (-18.9, 8.3), (-19.3, 14.4), (-23.6, 14.5)], 12.3); deck(s, [(20., -.8), (26., .3), (30.4, 1.8), (36.8, 4.), (43.3, 7.6), (46.6, 10.8), (44.1, 13.9), (39.3, 10.8), (33., 7.9), (25.3, 5.2), (20., 4.6)], 12.3)
    for x, d in ((-21.4, 5.6), (-17., 5.), (-12.6, 5.), (-8.6, 5.), (-21.4, 9.8), (-21.4, 13.6), (22.8, 1.4), (27., 2.5), (31., 3.9), (35., 5.6), (38.8, 7.7), (42.2, 9.8), (44.4, 12.2)): s.box((x - .28, T - .1, d - .28), (x + .28, 12.35, d + .28), S, P_('#d9dcda'), skip='tb')
    rails(s, [(-21.6, 14.8), (-21.6, 5.2), (-6., 2.4)], T, 1., '#dfe3e2', gap=2. if fine else 6., k=.05)
    # 북동쪽 뒤의 탑: 광장 쪽은 파란 판, 선로 쪽은 유리
    f = block(s, 32.6, 37.4, 15.6, 24., -.6, 12.7, S, P_(BLUE), '#b8b2a4')['e']; panes(s, out(f, .04), 4.4, 8.2, grid(4.4, 8.2, 3), grid(.4, 12.3, 9))
    # 가운데 몸체와 큰 유리벽
    x0, x1 = 1.2, 19.4; block(s, x0, x1, 0., 17., -.6, 14.7, S, P_(BLUE), None); f, l = edge(s, (0, 0), (20, 0)); f = out(f, .03)
    X = [3., 3.9, 4.8, 5.7] + grid(7.6, 14.2, 4) + [16., 16.9, 17.8]; panes(s, f, 3., 17.8, X, [4.9, 6., 7.1, 8.3, 9.5, 10.7, 11.7, 12.7]); [f.slab(x, x + .2, 4.4, 12.8, 0, .22, S, M(WHITE), skip='tb') for x in (2.85, 17.75)]
    panes(s, f, 1.25, 2.85, [1.3, 2.05, 2.8], [10.9, 11.8, 12.7]); panes(s, f, 17.95, 19.35, [18., 18.7, 19.3], [10.9, 11.8, 12.7]); f.rect(8.4, 13.6, 9.6, 12.2, S, M('#7f93a3'), .11, flat=True)
    bars(f, 3., 17.8, (12.7,), h=.16, z=.24); bars(f, x0, x1, (13.5,), c=DEEP, h=.05, z=.02)
    panes(s, f, x0 + .3, x1 - .3, grid(x0 + .3, x1 - .3, 10), [.1, 2.4, 3.6], g='#28323a'); f.rect(6.4, 12.6, .1, 3.2, S, M('#15191c'), .12, flat=True); f.slab(x0, x1, 3.6, 4.6, 0, .25, S, P_('#cfd3d2')); [s.box((x - .4, -.4, -1.3), (x + .4, 4.7, -.5), S, P_('#dfe0dd'), skip='tb') for x in (1.4, 6., 13., 18.8)]
    # 노란 차양과 흰 기둥
    s.box((.1, 4.75, -5.8), (14.8, 5.7, -.1), S, M(YEL), skip='tb'); earcap(s, [(.1, -5.8), (14.8, -5.8), (14.8, -.1), (.1, -.1)], 5.7, M('#e4e2d8')); earcap(s, [(.1, -5.8), (14.8, -5.8), (14.8, -.1), (.1, -.1)], 4.75, M('#d8d9d6'), -1); [s.box((x - .3, -.4, -5.), (x + .3, 4.8, -4.4), S, P_('#dfe0dd'), skip='tb') for x in (2.4, 12.4)]
    # 날개 지붕 둘: 위는 거의 평평하고, 아랫면이 벽 위 14.7m 로 비스듬히 내려간다. 마주 보는 짧은 끝과 앞 테는 노랗다
    U = 14.7
    def wing(P, H, I, ends):
        """P 는 위판의 꼭짓점(시계 반대 방향), H 는 그 높이, I 는 아랫면이 닿는 안쪽 점, ends 는 테의 색"""
        c = [(sum(p[0] for p in P) / len(P)), (sum(p[1] for p in P) / len(P))]; hc = sum(H) / len(H); k = len(P)
        for i in range(k):
            j = (i + 1) % k; a, b = P[i], P[j]; ex, ed = b[0] - a[0], b[1] - a[1]; n = (ed, 0, -ex); y = ends[i]
            s.quad([(a[0], H[i], a[1]), (b[0], H[j], b[1]), (c[0], hc, c[1]), (a[0], H[i], a[1])], (0, 1, 0), S, M('#e2e3df'), flat=True)
            s.quad([(a[0], H[i] - .28, a[1]), (b[0], H[j] - .28, b[1]), (b[0], H[j], b[1]), (a[0], H[i], a[1])], n, S, M(YEL if y else WHITE), flat=True)
            p, q = I[i], I[j]; s.quad([(a[0], H[i] - .28, a[1]), (b[0], H[j] - .28, b[1]), (q[0], U, q[1]), (p[0], U, p[1])], (n[0] * .4, -math.hypot(ex, ed), n[2] * .4), S, M(YEL if y == 2 else '#f4f7fb'), flat=True)
    wing([(-9.7, -.6), (4.8, -2.8), (5.6, 5.5), (5.9, 17.5), (-4.9, 18.3)], [16.6, 17.3, 17.4, 17.6, 17.4], [(1.2, .4), (4.8, .4), (5.6, 5.5), (5.9, 16.9), (1.2, 16.9)], [1, 2, 0, 0, 0])
    wing([(11.6, -2.8), (25.8, .9), (21.2, 18.6), (10.1, 18.1), (11.1, 5.5)], [17.4, 17.8, 18.3, 18.1, 17.6], [(11.6, .4), (19.4, .4), (19.4, 16.9), (10.1, 16.9), (11.1, 5.5)], [1, 1, 0, 0, 2])
    ring(s, [(5.2, 3.), (11.4, 3.), (10.2, 17.), (5.8, 17.)], U, 16.7, BLUE); s.quad([(4.9, 16., .4), (11.5, 16., .4), (10.1, 17.6, 17.6), (5.9, 17.4, 17.6)], (0, 1, 0), S, M('#dfe0dc')); s.quad([(4.9, 15.9, .4), (11.5, 15.9, .4), (11.4, 16.3, 5.5), (5.4, 16.3, 5.5)], (0, -1, 0), S, M('#eef1f4'))
    fine and [s.bar((4.9, 16.2 + .12 * i, .9 + .8 * i), (11.4, 16.2 + .12 * i, .9 + .8 * i), .16, .22, S, M(WHITE)) for i in range(7)]
    # 광장 왼쪽의 흰 보와 기둥
    a, b = (-30.4, 4.), (-5.8, -2.2); l = math.dist(a, b); P = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); s.bar((*a[:1], 4.25, a[1]), (b[0], 4.25, b[1]), .55, .7, S, P_(WHITE), caps=True)
    for t in (.03, .2, .37, .54, .71, .88): x, d = P(t); s.box((x - .3, -.8, d - .3), (x + .3, 4., d + .3), S, P_('#d9dbd8'), skip='tb')
    for p, q in (((-22.3, 2.), (-22.1, 5.)), ((-14.3, 0.), (-14.2, 3.4)), ((-6.2, -2.), (-6., 2.))): s.bar((p[0], 4.25, p[1]), (q[0], 4.25, q[1]), .4, .5, S, P_(WHITE), caps=True)
    return s
def platform396(fine):
    """승강장의 흰 지붕 두 쪽(사이가 트였다). 길이와 폭은 참고 자료, 높이는 참고 자료의 각도. 기둥과 승강장 바닥은 어림"""
    s = Shell(fine); a, b, H = -78., 75., 13.7
    for d0, d1, y0, y1 in ((36.6, 49.2, H + .9, H), (50.6, 62.2, H, H + .9)):
        Y = lambda k: [(a, y0 + k, d0), (b, y0 + k, d0), (b, y1 + k, d1), (a, y1 + k, d1)]; s.quad(Y(.35), (0, 1, 0), S, M('#e9eae8'), step=12); s.quad(Y(0), (0, -1, 0), S, M('#a9aeae'), step=12)
        for i, n in enumerate(((0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0))): j = (i + 1) % 4; s.quad([Y(0)[i], Y(0)[j], Y(.35)[j], Y(.35)[i]], n, S, M('#d6d9d8'), step=12)
    for x in grid(a + 4, b - 4, 18 if fine else 9): s.box((x - .2, 3., 49.7), (x + .2, H, 50.1), S, P_('#b9bfc0'), skip='tb'); s.bar((x, H - .1, 38.), (x, H - .5, 49.9), .2, .35, S, M('#b4babb')); s.bar((x, H - .5, 49.9), (x, H - .1, 61.), .2, .35, S, M('#b4babb'))
    s.box((a - 6, 1., 44.5), (b + 14, 4.3, 55.2), 'concrete', P_('#a9a7a0'), skip='b', step=6); fine and s.box((-20., 4.2, 48.6), (8., 7.2, 51.4), S, P_('#7f9aa3'), skip='b', step=4)
    return s
def white396(fine):
    """역 서쪽의 평지붕 흰 건물(참고 자료의 바닥꼴). 문화로에서는 나무 뒤로 흰 벽만 보인다. 높이와 창은 어림"""
    s = Shell(fine); w, l = 32.4, 12.2; f = block(s, 0, w, 0, l, -1.2, 6.2, S, P_('#dfe0dc'), '#d3cdbd'); [s.box(p, q, S, P_('#e6e7e4'), skip='b', step=4) for p, q in (((0, 6.1, 0), (w, 6.75, .3)), ((0, 6.1, l - .3), (w, 6.75, l)), ((0, 6.1, .3), (.3, 6.75, l - .3)), ((w - .3, 6.1, .3), (w, 6.75, l - .3)))]
    return s
def hut396(fine):
    """광장 길가의 작은 안내소(2026년 8월). 흰 둥근 모서리 틀, 짙은 붉은 갈색 세로판, 나무 발판. x 는 길 쪽(남동), d 는 북동. 상호와 안내 글자는 없다"""
    s = Shell(fine); L, W, H, k = 9., 3.6, 2.95, .42; n = 5 if fine else 2; WH, RED = '#d6dad9', '#8d3a40'
    s.box((-.3, -.3, -.1), (L + .9, .16, W + 1.9), 'plank', P_('#4a3430'), step=3); O = [(0, .16), (0, H - k)] + [(k - k * math.cos(t), H - k + k * math.sin(t)) for t in grid(0, math.pi / 2, n)][1:] + [(W - k + k * math.sin(t), H - k + k * math.cos(t)) for t in grid(0, math.pi / 2, n)] + [(W, .16)]
    for (p, y), (q, z) in zip(O, O[1:]):   # 길이 방향으로 뽑은 둥근 틀
        flat = abs(y - z) < .01; s.quad([(0, y, p), (L, y, p), (L, z, q), (0, z, q)], (0, q - p if not flat else 1, y - z), S, M('#e2e3e0' if flat else WH), flat=True)
    s.quad([(3., H + .01, .9), (6., H + .01, .9), (6., H + .01, W - .5), (3., H + .01, W - .5)], (0, 1, 0), S, M('#5f9fc6'), flat=True)
    for x, m in ((0, -1), (L, 1)):   # 두 끝의 벽: 틀 안쪽으로 들어간 짙은 판
        e = [(p, y) for p, y in O]; c = (W / 2, 1.4)
        for (p, y), (q, z) in zip(e, e[1:]): s.quad([(x, y, p), (x, z, q), (x, c[1], c[0]), (x, y, p)], (m, 0, 0), S, M(WH), flat=True)
        s.quad([(x, .16, 0), (x, .16, W), (x, 1.4, W / 2), (x, .16, 0)], (m, 0, 0), S, M(WH), flat=True); q = lambda a, b, y, z, o, c: s.quad([(x + m * o, y, a), (x + m * o, y, b), (x + m * o, z, b), (x + m * o, z, a)], (m, 0, 0), S, M(c), flat=True)
        q(.3, W - .3, .2, H - .3, .02, '#43211f'); fine and [q(a, a + .03, .2, H - .3, .03, '#2f1615') for a in grid(.3, W - .3, 16)[1:-1]]
        if m > 0: q(1.35, 2.35, 1.05, 2.15, .04, '#e4e6e4'); q(1.43, 1.83, 1.13, 2.07, .05, '#8ea5b0'); q(1.88, 2.27, 1.13, 2.07, .05, '#7c94a0')
    f, l = edge(s, (0, 0), (L, 0)); f = out(f, .02)   # 서쪽: 붉은 판과 흰 띠가 번갈아
    for a, b in ((.4, 1.4), (1.9, 2.75), (3.35, 4.2), (4.85, 5.75), (6.4, 7.6)):
        f.rect(a, b, .25, H - .45, S, M(RED), 0, flat=True); fine and [f.rect(a, b, y, y + .035, S, M('#6c2a30'), .01, flat=True) for y in grid(.4, H - .55, 11)]
    f, l = edge(s, (L, W), (0, W)); f = out(f, .02); f.rect(.4, l - .4, .2, H - .45, S, M('#4a2422'), 0, flat=True); panes(s, f, 2.6, 6.2, grid(2.6, 6.2, 4), [.2, 2.3], fr='#3a3d3f', g='#5b6d76', k=.07)   # 광장 쪽: 유리문
    s.box((-.9, .1, .3), (-.1, 1.1, 1.3), S, P_('#c9cccb')); return s
def ring396(fine):
    """안내판을 품은 고리 조형물. 2015년에는 회색이었고 2026년 참고 자료에서는 파랗다. 판의 그림과 글자는 비웠다. x 는 남동쪽"""
    s = Shell(fine); n = 28 if fine else 12; c = '#1f62b4'; K = lambda r, t, x, y: (x + r * math.cos(t), y + r * math.sin(t))
    def hoop(x, y, r, w, d, t0=0., t1=math.tau):
        T_ = [t0 + (t1 - t0) * i / n for i in range(n + 1)]
        for a, b in zip(T_, T_[1:]):
            m = (a + b) / 2
            for q, g in ((r, 1), (r - w, -1)): s.quad([(*K(q, a, x, y), -d), (*K(q, b, x, y), -d), (*K(q, b, x, y), d), (*K(q, a, x, y), d)], (g * math.cos(m), g * math.sin(m), 0), S, M(c), flat=True)
            for e in (-d, d): s.quad([(*K(r, a, x, y), e), (*K(r, b, x, y), e), (*K(r - w, b, x, y), e), (*K(r - w, a, x, y), e)], (0, 0, e), S, M(c), flat=True)
    hoop(1.75, 1.85, 1.75, .28, .42); hoop(3.05, 3.55, .42, .13, .3); s.box((.95, .5, -.08), (2.55, 3.1, .08), S, M('#cfdccb')); s.box((1.1, -.1, -.5), (2.4, .25, .5), S, M('#6d7276'))
    s.box((3.75, .1, -.4), (5.75, 3.3, .4), S, M(c)); s.box((4., .4, -.44), (5.5, 3.05, .44), S, M('#c9d6e0')); [hoop(x, 3.5, .24, .1, .2) for x in (4.4, 4.85, 5.3)]; s.box((3.45, 1.5, -.25), (3.8, 2.3, .25), S, M(c))
    return s
def arbor396(fine):
    """역 북동쪽 잔디의 네모 정자. 참고 자료의 짙은 네모 지붕, 기둥과 높이는 어림"""
    s = Shell(fine); w, E, T = 2.2, 2.6, 3.9; [s.box((x - .1, -.4, d - .1), (x + .1, E, d + .1), 'plank', P_('#6b4a35'), skip='tb') for x in (-1.6, 1.6) for d in (-1.6, 1.6)]; s.box((-1.7, .3, -1.7), (1.7, .42, 1.7), 'plank', P_('#7d5a41'))
    for a, b, n in (((-w, -w), (w, -w), (0, 1, -.6)), ((w, -w), (w, w), (.6, 1, 0)), ((w, w), (-w, w), (0, 1, .6)), ((-w, w), (-w, -w), (-.6, 1, 0))): s.quad([(a[0], E, a[1]), (b[0], E, b[1]), (0, T, 0), (a[0], E, a[1])], n, S, M('#3f3b3b'), flat=True)
    s.quad([(-w, E, -w), (w, E, -w), (w, E, w), (-w, E, w)], (0, -1, 0), S, M('#6b4a35')); return s
SET = (('arbor396', arbor396, 3, .05), ('station396', station396, 5, .1), ('platform396', platform396, 5, .1), ('white396', white396, 4, .1), ('hut396', hut396, 3, .05), ('ring396', ring396, 3, .05))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
