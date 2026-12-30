"""남한강 112~120km 길가 건물에만 있는 꼴. buildings_namhangang_mid.py 의 cluster 가 이름으로 찾는다. 상호, 전화번호, 글자는 넣지 않는다."""
import math, random
from buildings_namhangang_mid import S, W, M, P_, BASE, R, V, block, peak, hip, ribs, rails, post, shed_roof, poly, drum, disc, tunnel, walls, wins, pane, doors, lean, tube, cone, ribbon
SEAM = '#3c4348'
def seams(s, w, l, h, rh, c='#4b5358', o=.35):
    """거멀접기 지붕의 세로 이음 줄"""
    g = rh / (w / 2)
    if s.fine: [s.bar((k * (w / 2 + o), h - g * o + .05, d), (0, h + rh + .06, d), .05, .05, S, M(c)) for k in (-1, 1) for d in [-l / 2 - .2 + (l + .4) * i / max(1, round(l / 1.5)) for i in range(round(l / 1.5) + 1)]]
def planks(f, k, a, b, y0, y1, tone=(.66, .56, .46)):
    """세로로 댄 널벽"""
    f[k].rect(a, b, y0, y1, W, tone, .02, uv=[(y0 / 1.2, a / 1.2), (y0 / 1.2, b / 1.2), (y1 / 1.2, b / 1.2), (y1 / 1.2, a / 1.2)], step=3)
def vrib(f, w, l, y0, y1, c):
    """골을 세로로 댄 얇은 쇠판 벽"""
    for k, q in (('s', w), ('n', w), ('w', l), ('e', l)): f[k].rect(0, q, y0, y1, 'rib', P_(c), .012, uv=[(0, 0), (q * 1.1, 0), (q * 1.1, 1), (0, 1)], step=4)
def woodhall(s, w, l, az, h, wall, roof, o):
    """112.57km 새 건물: 세로 널벽, 짙은 거멀접기 박공지붕, 길 쪽의 낮은 띠창과 유리문. porch 는 길 쪽 끝이 깊이 들어간 벽돌빛 벽"""
    rh = o.get('rh', 3.6); P = o.get('porch', 0); f = block(s, -w / 2, w / 2, -l / 2, l / 2 - P, BASE, h, S, M('#6f5a47')); sides = (('s', w), ('n', w), ('w', l - P), ('e', l - P))
    for k, q in sides: planks(f, k, 0, q, BASE, h)
    peak(s, -w / 2, 0, w / 2, -l / 2, l / 2 - P, h, h + rh, h, M('#6f5a47'), roof, '#4a3a2e', .3); seams(s, w, l - P, h, rh)
    for d, n in ((-l / 2 - .03, -1), (l / 2 - P + .03, 1)): poly(s, [(-w / 2, h, d), (w / 2, h, d), (0, h + rh, d)], (0, 0, n), W, (.66, .56, .46))
    if P:                                                                      # 앞으로 내민 지붕과 두 옆벽
        d0, d1 = l / 2 - P, l / 2
        for k in (-1, 1): s.box((k * w / 2 - .16, BASE, d0), (k * w / 2 + .16, h, d1), W, (.66, .56, .46), step=3)
        peak(s, -w / 2, 0, w / 2, d0, d1, h, h + rh, h, M('#7a6152'), roof, '#6b4a33', .3); f['n'].rect(.2, w - .2, 0, h, 'plaster', P_('#86685a'), .04); poly(s, [(-w / 2 + .1, h, d0 + .06), (w / 2 - .1, h, d0 + .06), (0, h + rh - .1, d0 + .06)], (0, 0, 1), 'plaster', P_('#86685a')); s.box((-w / 2 + .2, 0, d1 - .6), (w / 2 - .2, .85, d1 - .3), 'plaster', P_('#b9b3a8')); s.box((-w / 2, -.4, d0), (w / 2, .06, d1), 'plaster', P_('#a9a59b'))
    q = l - P; E = f['e']
    if o.get('main'):
        for a, b in ((1.4, 6.2), (7.2, 10.2), (17.2, 20.6), (21.6, 26.4)): E.rect(a, b, 1.35, 2.05, 'glass', M('#2b3439'), .05); s.fine and [E.slab(a + (b - a) * i / 3 - .03, a + (b - a) * i / 3 + .03, 1.3, 2.1, .03, .09, S, M('#2a2d2f')) for i in range(4)]
        E.glaze(11.4, 16.2, 0, 2.7, 5, [3, 1], '#24282a', '#3f4d52', deep=.12); s.box((w / 2, 2.8, -q / 2 + 11.2), (w / 2 + 1.1, 2.92, -q / 2 + 16.4), S, M('#2f3336')); [f['w'].rect(a, a + 3., .4, 2.3, 'glass', M('#39464b'), .05) for a in (3, 9, 15, 21)]
    else: [E.rect(a, a + .8, .9, 2.3, 'glass', M('#2b3439'), .05) for a in [q * (i + .5) / 4 - .4 for i in range(4)]]
    [f[k].slab(0, z, 0, .3, 0, .05, 'plaster', P_('#8f8d86')) for k, z in sides]
def pylon(s, w, l, az, h, wall, roof, o):
    """세모꼴 흰 안내 기둥. 글자 없이"""
    r = w / 2; A = [(r * math.cos(math.tau * i / 3), r * math.sin(math.tau * i / 3)) for i in range(3)]
    for y0, y1, c, k in ((-.4, .9, '#26282a', 1.02), (.9, h, wall, 1.), (h, h + .06, '#26282a', 1.02)):
        for i in range(3): a, b = A[i], A[(i + 1) % 3]; s.quad([(a[0] * k, y0, a[1] * k), (b[0] * k, y0, b[1] * k), (b[0] * k, y1, b[1] * k), (a[0] * k, y1, a[1] * k)], (a[0] + b[0], 0, a[1] + b[1]), S, M(c), flat=True)
    poly(s, [(a[0], h + .06, a[1]) for a in A], (0, 1, 0), S, M(wall)); [s.bar((a[0], .9, a[1]), (a[0], h, a[1]), .07, .07, S, M('#2b2d2f')) for a in A]
def lamp(s, w, l, az, h, wall, roof, o):
    post(s, 0, 0, -.5, h, .13, wall); s.bar((0, h - .5, 0), (0, h - .3, 1.), .06, .06, S, M(wall)); disc(s, 0, .95, .32, h - .42, M(wall), 10); s.box((-.28, h - .5, .67), (.28, h - .42, 1.23), S, M('#d9d6c8'), step=5)
def atent(s, w, l, az, h, wall, roof, o):
    """흰 세모 천막: 낮은 옆벽, 앞은 말뚝 둘로 받친 처마"""
    a, y = w / 2, h * .3; D = l / 2; C = M(wall); d1 = D - 1.6
    for k in (-1, 1): s.quad([(k * a, y, -D), (0, h, -D), (0, h, D), (k * a, y, D)], (k * (h - y), a, 0), S, M(roof), step=3); s.quad([(k * a, -.5, -D), (k * a, y, -D), (k * a, y, d1), (k * a, -.5, d1)], (k, 0, 0), S, C)
    for d, n in ((-D, -1), (d1, 1)): s.quad([(-a, -.5, d), (a, -.5, d), (a, y, d), (-a, y, d)], (0, 0, n), S, C, flat=True); poly(s, [(-a, y, d), (a, y, d), (0, h - .02, d)], (0, 0, n), S, C)
    s.quad([(-.5, 0, d1 + .03), (.5, 0, d1 + .03), (.32, h * .66, d1 + .03), (-.32, h * .66, d1 + .03)], (0, 0, 1), S, M('#c9c4b4'), flat=True); [post(s, x, D - .1, -.5, y, .07, '#c7c3b8') for x in (-a + .05, a - .05)]
def shade(s, w, l, az, h, wall, roof, o):
    """말뚝 위에 덮은 검거나 초록인 그물. side 면 옆도 가린다"""
    n, m = max(1, round(l / 6)), max(1, round(w / 6)); y = lambda i, j: h - (.16 if (i + j) % 2 else 0); X = lambda i: -w / 2 + w * i / m; D = lambda j: -l / 2 + l * j / n; C = M(wall)
    for i in range(m):
        for j in range(n): Q = [(X(i), y(i, j), D(j)), (X(i + 1), y(i + 1, j), D(j)), (X(i + 1), y(i + 1, j + 1), D(j + 1)), (X(i), y(i, j + 1), D(j + 1))]; s.quad(Q, (0, 1, 0), S, C, step=5); s.quad([(a, b - .02, c) for a, b, c in Q], (0, -1, 0), S, M('#1a1d1d'), step=5)
    if o.get('side', 1): [s.quad([(a, -.4, b), (c, -.4, d), (c, h, d), (a, h, b)], nn, S, C, step=5) for a, b, c, d, nn in ((-w / 2, -l / 2, w / 2, -l / 2, (0, 0, -1)), (-w / 2, l / 2, w / 2, l / 2, (0, 0, 1)), (-w / 2, -l / 2, -w / 2, l / 2, (-1, 0, 0)), (w / 2, -l / 2, w / 2, l / 2, (1, 0, 0)))]
    else: [post(s, X(i), D(j), -.6, h, .08, '#8d9290') for i in range(m + 1) for j in range(n + 1) if i in (0, m) or j in (0, n)]
def farm(s, w, l, az, h, wall, roof, o):
    """송어 양식장: 콘크리트 물길, 칸막이, 그 위의 쇠파이프 틀. cover 는 위를 덮은 그물 빛, 없으면 물이 보인다"""
    u = o.get('up', 0); Y = u + (.3 if u else o.get('y', .9)); h = h and h + u * .5; C = P_(wall); t = .22   # up 은 그 자리에서 가장 높은 땅
    for a, b, c, d in ((-w / 2, w / 2, -l / 2, -l / 2 + t), (-w / 2, w / 2, l / 2 - t, l / 2), (-w / 2, -w / 2 + t, -l / 2, l / 2), (w / 2 - t, w / 2, -l / 2, l / 2)): s.box((a, -2.2, c), (b, Y, d), 'concrete', C, step=4)
    s.quad([(-w / 2, Y - (.18 if u else .5), -l / 2), (w / 2, Y - (.18 if u else .5), -l / 2), (w / 2, Y - (.18 if u else .5), l / 2), (-w / 2, Y - (.18 if u else .5), l / 2)], (0, 1, 0), S, M(roof), flat=True)
    n = o.get('lanes', round(w / 4)); [s.box((-w / 2 + w * i / n - .09, 0, -l / 2 + 1.5), (-w / 2 + w * i / n + .09, Y, l / 2 - 1.5), 'concrete', C, step=5, skip='b') for i in range(1, n)]
    [s.box((-w / 2, 0, -l / 2 + l * i / k - .12), (w / 2, Y + .02, -l / 2 + l * i / k + .12), 'concrete', C, step=5, skip='b') for k in [max(1, round(l / 30))] for i in range(1, k)]
    if h:
        m, k = max(1, round(w / 6.5)), max(1, round(l / 6)); X = [-w / 2 + .1 + (w - .2) * i / m for i in range(m + 1)]; D = [-l / 2 + .1 + (l - .2) * i / k for i in range(k + 1)]; G = '#a9aeac'
        [post(s, x, d, Y - .1, h, .07, G) for i, x in enumerate(X) for j, d in enumerate(D) if s.fine or i in (0, m) or j in (0, k)]; [s.bar((x, h, D[0]), (x, h, D[-1]), .06, .06, S, M(G)) for x in X]; [s.bar((X[0], h, d), (X[-1], h, d), .06, .06, S, M(G)) for d in D]
        if o.get('cover'):
            c = M(o['cover']); e = o.get('hang', 1.1); s.quad([(X[0], h - .06, D[0]), (X[-1], h - .06, D[0]), (X[-1], h - .06, D[-1]), (X[0], h - .06, D[-1])], (0, 1, 0), S, c, step=3); s.quad([(X[0], h - .09, D[0]), (X[-1], h - .09, D[0]), (X[-1], h - .09, D[-1]), (X[0], h - .09, D[-1])], (0, -1, 0), S, M('#1c2020'), step=3)
            for a, b, p, q, nn in ((X[0], D[0], X[-1], D[0], (0, 0, -1)), (X[0], D[-1], X[-1], D[-1], (0, 0, 1)), (X[0], D[0], X[0], D[-1], (-1, 0, 0)), (X[-1], D[0], X[-1], D[-1], (1, 0, 0))): s.quad([(a, h - e, b), (p, h - e, q), (p, h - .05, q), (a, h - .05, b)], nn, S, c, flat=True); s.quad([(a, h - e, b), (p, h - e, q), (p, h - .05, q), (a, h - .05, b)], tuple(-v for v in nn), S, c, flat=True)
def panelhall(s, w, l, az, h, wall, roof, o):
    """115.0~115.1km 짙은 회색 가로 판 창고. plinth 흰 밑동, trim 처마 띠, win 길 쪽 창의 자리"""
    rh = o.get('rh', w * .16); f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, S, M(wall)); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + rh, h, M(wall), roof, o.get('trim', '#4a4f53'), .3); N = (('s', w), ('n', w), ('w', l), ('e', l))
    if s.fine: [f[k].slab(0, q, y, y + .03, 0, .015, S, M('#43484c')) for k, q in N for y in [.9 * i for i in range(1, int(h / .9) + 1)]]
    if o.get('plinth'): [f[k].slab(0, q, BASE, .45, 0, .06, 'plaster', P_('#e6e7e4')) for k, q in N]; [f['e'].slab(a - .06, a + .06, 0, h, .02, .14, S, M('#e3e5e4')) for a in (.3, l * .5, l - .3)]
    for a, y, ww in o.get('win', ()): pane(f['e'], a, a + ww, y, y + 1.)
    for a, ww, hh in o.get('door', ()): f['e'].rect(a, a + ww, 0, hh, S, M('#33383b'), .04); [f['e'].slab(x - .05, x + .05, 0, hh, .03, .08, S, M('#8f9598')) for x in (a, a + ww / 2, a + ww)]
    f['s'].rect(w * .3, w * .3 + 1.1, 0, 2.1, S, M('#c9cdce'), .04); pane(f['s'], w * .62, w * .62 + 1.5, 1.1, 2.1)
def brown2(s, w, l, az, h, wall, roof, o):
    """115.19km 골판을 세로로 댄 갈색 이층집: 길 쪽 발코니, 남쪽 끝의 바깥 계단. 위층 끝은 밝은 널빛"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, S, M(wall)); vrib(f, w, l, .05, h, wall); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + 1.2, h, M(wall), roof, '#54423a', .35); f['s'].slab(0, w, 2.95, h, 0, .05, S, M('#b98f5a')); [f['s'].slab(a, a + .05, 2.95, h, .04, .08, S, M('#94703f')) for a in [w * i / 14 for i in range(1, 14)]] if s.fine else 0
    s.box((w / 2, 2.72, -l / 2), (w / 2 + 1.3, 2.95, l / 2 - .6), S, M('#6a4034'), step=4); s.box((-w / 2, 2.72, -l / 2 - 1.3), (w / 2 + 1.3, 2.95, -l / 2), S, M('#6a4034'), step=4); rails(s, [(-w / 2 + 1.2, -l / 2 - 1.25), (w / 2 + 1.25, -l / 2 - 1.25), (w / 2 + 1.25, l / 2 - .65), (w / 2, l / 2 - .65)], 2.95, 1., '#8f8579', gap=.3, k=.04)
    [pane(f['e'], a, a + b, 3.3 if b > 1.2 else 3.5, 5.2) for a, b in ((1.2, 1.8), (4.4, .9), (6.6, .9), (8.6, 1.6))]; f['e'].glaze(1.2, 3.8, 0, 2.2, 2, [1], '#ddddd8', '#33393b'); f['e'].glaze(6., 8.2, .8, 2.1, 2, [1], '#ddddd8', '#33393b'); pane(f['n'], w * .55, w * .55 + 1.2, 3.8, 4.8); f['n'].rect(w * .4, w * .4 + .9, 0, 2.05, S, M('#8b7f74'), .04); f['s'].glaze(1.6, 4.2, 0, 2.3, 2, [1], '#d9d9d4', '#33393b'); pane(f['s'], 2.2, 3.8, 3.4, 5.1, z=.12)
    n = 14; [s.box((-w / 2 + 1.2 - .3 * (i + 1), 2.95 - 2.95 * (i + 1) / n, -l / 2 - 1.25), (-w / 2 + 1.2 - .3 * i, 3. - 2.95 * (i + 1) / n + .02, -l / 2 - .15), S, M('#7a7d7e'), step=5) for i in range(n - 1)]; [s.bar((-w / 2 + 1.2, 3.9, d), (-w / 2 + 1.2 - .3 * n, .95, d), .05, .05, S, M('#8f9294')) for d in (-l / 2 - 1.25, -l / 2 - .15)]; [post(s, -w / 2 + 1.2 - .3 * i, d, 0, 3.9 - 2.95 * i / n, .04, '#8f9294') for i in range(0, n, 3) for d in (-l / 2 - 1.25, -l / 2 - .15)]
def greenrim(s, w, l, az, h, wall, roof, o):
    """길 쪽이 트인 낮은 헛간: 초록 처마, 어두운 안쪽에 쌓은 틀"""
    [post(s, x, d, BASE, h, .12, '#7c8483') for x in (-w / 2 + .1, w / 2 - .1) for d in [-l / 2 + .1 + (l - .2) * i / 3 for i in range(4)]]; s.box((-w / 2, -.4, -l / 2), (-w / 2 + .1, h, l / 2), S, M('#2a2e2e')); [s.box((-w / 2, -.4, d), (w / 2, h, d + .06), S, M('#59605e')) for d in (-l / 2, l / 2 - .06)]; shed_roof(s, -w / 2 - .4, w / 2 + .6, -l / 2 - .3, l / 2 + .3, h + .4, h, roof); s.box((w / 2 + .55, h - .16, -l / 2 - .35), (w / 2 + .66, h + .1, l / 2 + .35), S, M('#3f9a80'))
    [s.box((-w * .3 + .9 * (i % 3), 0, -l / 2 + .8 + 1.5 * (i // 3)), (-w * .3 + .9 * (i % 3) + .8, .5 + .35 * ((i * 5) % 3), -l / 2 + 2. + 1.5 * (i // 3)), S, M(('#d9dbd8', '#aeb4b2', '#c9c2b0')[i % 3]), step=5) for i in range(3 * int((l - 1.6) / 1.5))]
def wtower(s, w, l, az, h, wall, roof, o):
    """다리 위의 노란 물통"""
    [post(s, x, d, -.6, h, .14, '#8d9290') for x in (-1.1, 1.1) for d in (-1.1, 1.1)]; [s.bar((a, y, b), (c, y, d), .08, .08, S, M('#8d9290')) for y in (h * .35, h * .7) for a, b, c, d in ((-1.1, -1.1, 1.1, -1.1), (1.1, -1.1, 1.1, 1.1), (1.1, 1.1, -1.1, 1.1), (-1.1, 1.1, -1.1, -1.1))]; s.box((-1.5, h, -1.5), (1.5, h + .12, 1.5), S, M('#a4a8a6')); drum(s, 0, 0, w / 2, h + .12, h + 2.3, S, M(wall), 18 if s.fine else 9); cone(s, 0, 0, w / 2, .35, h + 2.3, h + 2.75, roof, 18)
def pergola406(s, w, l, az, h, wall, roof, o):
    """118.77km 길가의 파란 쇠 쉼터: 기둥 둘, 두 쪽으로 살짝 들린 어두운 비침판 지붕, 파란 다리의 긴 의자 둘"""
    B = M(wall); D = (-l / 2 + .45, l / 2 - .45)
    for d in D: post(s, 0, d, -.5, h, .17, wall); [s.bar((0, h - .5, d), (k * .75, h + .02, d), .1, .1, S, B) for k in (-1, 1)]; [s.bar((k * a, h + .03 + .05 * a * a, d), (k * b, h + .03 + .05 * b * b, d), .09, .1, S, B) for k in (-1, 1) for a, b in ((0, w * .25), (w * .25, w / 2))]
    for k in (-1, 1):
        for a, b in ((0, w * .25), (w * .25, w / 2)):
            Y = lambda x: h + .1 + .05 * x * x; Q = [(k * a, Y(a), -l / 2), (k * b, Y(b), -l / 2), (k * b, Y(b), l / 2), (k * a, Y(a), l / 2)]; s.quad(Q, (-k * .1, 1, 0), S, M(roof), flat=True); s.quad([(x, y - .02, d) for x, y, d in Q], (k * .1, -1, 0), S, M('#31425f'), flat=True)
        for a in (w * .25, w / 2): y = h + .1 + .05 * a * a; s.bar((k * a, y, -l / 2), (k * a, y, l / 2), .06, .08, S, B)
    [s.bar((k * a, h + .13 + .05 * a * a, d), (k * b, h + .13 + .05 * b * b, d), .05, .04, S, B) for k in (-1, 1) for a, b in ((0, w * .25), (w * .25, w / 2)) for d in [-l / 2 + l * i / 4 for i in range(5)]]; s.bar((0, h + .1, -l / 2), (0, h + .1, l / 2), .1, .1, S, B)
    for a, b in ((-l / 2 + .75, -.06), (.06, l / 2 - .75)): s.box((-.62, .38, a), (-.22, .45, b), S, B); [s.box((-.62, -.2, d), (-.22, .4, d + .1), S, B) for d in (a, b - .1)]
def store1198(s, w, l, az, h, wall, roof, o):
    """119.85km 왼쪽의 크림빛 판 창고: 파란 처마 띠, 용마루의 환기통 셋, 길 쪽의 큰 미닫이와 창"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, S, M(wall)); vrib(f, w, l, .05, h, wall); BL = '#6d93b8'; peak(s, -w / 2, -.6, w / 2, -l / 2, l / 2, h, h + 1.5, h, M(wall), roof, BL, .3); [s.box((k * (w / 2 + .3) - .05, h - .28, -l / 2 - .3), (k * (w / 2 + .3) + .05, h + .02, l / 2 + .3), S, M(BL)) for k in (-1, 1)]
    for d in (-l * .28, 0, l * .28): cone(s, -.6, d, .32, .32, h + 1.4, h + 1.9, '#8fa6b8', 12); cone(s, -.6, d, .46, .1, h + 1.9, h + 2.15, '#7f98ab', 12)
    E = f['e']; pane(E, 4.6, 6.6, 1.1, 2.3); E.rect(9., 13.4, 0, 3.3, S, M('#e9e6d8'), .06); [E.slab(a, a + .06, 0, 3.3, .06, .1, S, M('#a9a99f')) for a in (9., 11.2, 13.4)]; s.box((w / 2, 3.4, -l / 2 + 8.6), (w / 2 + 1., 3.52, -l / 2 + 13.8), S, M('#d9d8cc')); [pane(f['s'], a, a + 1.6, 1.2, 2.2) for a in (3., 9.)]
def extn(s, w, l, az, h, wall, roof, o):
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, S, M(wall)); vrib(f, w, l, .05, h, wall); shed_roof(s, -w / 2, w / 2 + .3, -l / 2 - .2, l / 2 + .2, h + .9, h, roof); s.box((w / 2 + .26, h - .24, -l / 2 - .25), (w / 2 + .36, h + .04, l / 2 + .25), S, M('#6d93b8')); pane(f['e'], l * .55, l * .55 + 1.5, 1., 2.2); f['s'].rect(w * .55, w * .55 + 1., 0, 2.1, S, M('#e4e2d4'), .05)
def redhouse(s, w, l, az, h, wall, roof, o):
    """119.83km 붉은 기와집: 흰 벽돌 벽, 두 끝의 노란 합각"""
    f = walls(s, w, l, h, wall, {}); [f[k].slab(0, q, y, y + .03, 0, .015, 'plaster', P_('#c9b8a6')) for k, q in (('s', w), ('n', w), ('w', l), ('e', l)) for y in [.3 * i for i in range(1, int(h / .3))]] if s.fine else 0
    R.giwa(s, -w / 2, w / 2, -l / 2, l / 2, h, 2.6, roof, o=.9, lift=.1, near='es' if s.fine else ''); [s.quad([(-1.9, h + .95, k * (l / 2 - .9)), (1.9, h + .95, k * (l / 2 - .9)), (0, h + 2.45, k * (l / 2 - .9))][:3] + [(0, h + 2.45, k * (l / 2 - .9))], (0, 0, k), S, M('#c99a3c'), flat=True) for k in (-1, 1)]
    [wins(f, 'wesn', w, l, y, y + 1.3, 3.3, 1.9, '#d9dbd8') for y in (.9, 3.3)]; f['e'].slab(0, l, 2.7, 2.9, 0, .5, 'plaster', P_('#d9d2c6'))
def tilegate(s, w, l, az, h, wall, roof, o):
    """흰 벽돌 기둥과 청동빛 두 짝 문, 주황 기와를 얹은 대문"""
    C = P_(wall); [s.box((-.35, -.6, a), (.35, h, b), 'plaster', C) for a, b in ((-l / 2, -l / 2 + .8), (l / 2 - 2.1, l / 2 - 1.5), (l / 2 - .6, l / 2))]; s.box((-.3, h - .3, -l / 2), (.3, h, l / 2), 'plaster', C); [s.box((-.06, .05, a), (.06, h - .3, b), S, M('#8b8172')) for a, b in ((-l / 2 + .85, -l / 2 + 2.3), (-l / 2 + 2.35, l / 2 - 2.15), (l / 2 - 1.45, l / 2 - .65))]
    if s.fine: [s.box((.06, y, a), (.09, y + .05, b), S, M('#6b6256')) for y in (.5, 1.1, 1.7) for a, b in ((-l / 2 + .85, l / 2 - 2.15), (l / 2 - 1.45, l / 2 - .65))]
    hip(s, -.7, .7, -l / 2, l / 2, h, .75, roof, .35, 1.)
def brickwall(s, w, l, az, h, wall, roof, o):
    ribbon(s, o['pts'], h, wall, roof or None, .22); s.fine and o.get('rail') and [rails(s, o['pts'][-3:], h, .8, '#2f3335', gap=.4, k=.04)]
def brickhall(s, w, l, az, h, wall, roof, o):
    """120.29km 학교의 벽돌 건물. 층마다 창 줄, 밝은 층띠, 낮은 옥상 벽"""
    C = P_(wall); f = block(s, -w / 2, w / 2, -l / 2, l / 2, -4., h, 'plaster', C, roof); N = (('s', w), ('n', w), ('w', l), ('e', l)); n = o.get('floors', 3); fl = (h - .4) / n
    if s.fine: [f[k].slab(0, q, y, y + .025, 0, .012, 'plaster', P_('#a5634a')) for k, q in N for y in [.36 * i for i in range(1, int(h / .36))]]
    for i in range(n): [f[k].slab(-.02, q + .02, i * fl + fl - .18, i * fl + fl, 0, .06, 'plaster', P_('#cfc3b2')) for k, q in N]; [f[k].glaze(q * (j + .5) / m - 1.25, q * (j + .5) / m + 1.25, i * fl + 1., i * fl + 2.6, 3, [1, 2], '#e3e5e3', '#4b5d66', deep=.1) for k, q in N for m in [max(1, round(q / 4.2))] for j in range(m) if not (k == 'n' and j == 0)]
    for a, b, c, d in ((-w / 2, w / 2, -l / 2, -l / 2 + .25), (-w / 2, w / 2, l / 2 - .25, l / 2), (-w / 2, -w / 2 + .25, -l / 2, l / 2), (w / 2 - .25, w / 2, -l / 2, l / 2)): s.box((a, h - .2, c), (b, h + 1., d), 'plaster', C, step=4); s.box((a - .04, h + 1., c - .04), (b + .04, h + 1.1, d + .04), 'plaster', P_('#cfc9bc'), step=4)
    f['e'].rect(l * .42, l * .42 + 2.4, 0, 2.3, S, M('#3f7a66'), .12)
def striped(s, w, l, az, h, wall, roof, o):
    """줄무늬 둥근 천막 지붕"""
    n = o.get('n', 5); [tunnel(s, -w / 2, w / 2, -l / 2 + l * i / n, -l / 2 + l * (i + 1) / n, 0, h * .45, h, (wall, roof)[i % 2], wall) for i in range(n)]
def xfmr(s, w, l, az, h, wall, roof, o):
    """길가의 흰 변압기함 둘과 노랑 검정 줄 난간 받침"""
    s.box((-.8, -.8, -1.9), (.8, .12, 1.9), 'concrete', P_('#9a988f'))
    for d in (-.95, .95): s.box((-.5, .12, d - .72), (.5, h, d + .72), S, M(wall)); s.box((-.56, h, d - .78), (.56, h + .14, d + .78), S, M(roof)); s.box((.5, .3, d - .02), (.53, h - .15, d + .02), S, M('#8d9290')); [s.box((.5, h * .55, d + k), (.55, h * .55 + .14, d + k + .05), S, M('#3b4043')) for k in (-.18, .12)]
    P = [(-.95, -2.), (.95, -2.), (.95, 2.), (-.95, 2.), (-.95, -2.)]; n = 12
    for a, b in zip(P, P[1:]): [s.bar((a[0] + (b[0] - a[0]) * i / n, .42, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * (i + 1) / n, .42, a[1] + (b[1] - a[1]) * (i + 1) / n), .06, .28, S, M(('#d9b52c', '#26282a')[i % 2])) for i in range(n)]
def insam(s, w, l, az, h, wall, roof, o):
    """인삼밭의 검은 가림막 한 줄: 낮은 앞줄과 높은 뒷줄 말뚝 사이에 늘어진 그물"""
    n = max(1, round(l / 2.4)); D = [-l / 2 + l * i / n for i in range(n + 1)]; C = M(wall); a, b = -w / 2, w / 2 - .25; y0, y1 = h * .62, h
    for p, q in zip(D, D[1:]):
        m = (p + q) / 2
        for d0, d1, u, v in ((p, m, 0, .13), (m, q, .13, 0)): Q = [(a, y0 - u, d0), (b, y1 - u * .4, d0), (b, y1 - v * .4, d1), (a, y0 - v, d1)]; s.quad(Q, (-.5, 1, 0), S, C, flat=True); s.quad([(x, y - .02, d) for x, y, d in Q], (.5, -1, 0), S, M('#17191a'), flat=True)
    for d in D: s.bar((a, y0 + .02, d), (b, y1 + .02, d), .035, .035, S, M('#8f9290')); (s.fine or d in (D[0], D[-1])) and [post(s, x, d, -.6, y, .045, '#9a9d9a') for x, y in ((a, y0), (b, y1))]
def netrow(s, w, l, az, h, wall, roof, o):
    """길에서 먼 인삼밭 가림막 한 줄: 5m 마다 한 장, 말뚝은 드문드문"""
    n = max(1, round(l / 5)); a, b = -w / 2, w / 2 - .3; C = M(wall)
    for i in range(n): p, q = -l / 2 + l * i / n, -l / 2 + l * (i + 1) / n - .06; Q = [(a, h * .6, p), (b, h, p), (b, h, q), (a, h * .6, q)]; s.quad(Q, (-.4, 1, 0), S, C, flat=True); s.quad([(x, y - .03, d) for x, y, d in Q], (.4, -1, 0), S, C, flat=True); post(s, b, p + .05, -.5, h, .06, '#8f9290'); s.fine and post(s, a, p + .05, -.5, h * .6, .06, '#8f9290')
def blockwall(s, w, l, az, h, wall, roof, o):
    """120.30km 들어가는 길 왼쪽의 네모 돌 옹벽: 땅을 따라 층층이 쌓고 뚜껑돌을 얹는다. 점은 무리의 (동, 북)"""
    P = o['pts']; e0, n0 = P[1][:2]; r = random.Random(7)
    for A, E in zip(P, P[1:]):
        L = math.dist(A[:2], E[:2]); m = max(1, round(L / (.8 if s.fine else 3)))
        for i in range(m):
            f = lambda t: [A[k] + (E[k] - A[k]) * t for k in range(4)]; a, b = f(i / m), f((i + 1) / m - .012); H = (a[3] + b[3]) / 2; k = max(1, round(H / .38)) if s.fine else 1
            s.bar((a[0] - e0, a[2] - .4, a[1] - n0), (b[0] - e0, b[2] - .4, b[1] - n0), .3, .82, 'concrete', P_('#85847d'))
            for j in range(k): g = lambda p: p[2] + p[3] * (j + .5) / k; c = r.uniform(.9, 1.08); s.bar((a[0] - e0, g(a), a[1] - n0), (b[0] - e0, g(b), b[1] - n0), .34 - .02 * (j % 2), H / k - .02, 'concrete', tuple(v * c for v in P_(wall)), caps=True)
            s.bar((a[0] - e0, a[2] + a[3] + .05, a[1] - n0), (b[0] - e0, b[2] + b[3] + .05, b[1] - n0), .42, .1, 'concrete', P_('#b4b2a9'), caps=True)
def leaves(s, r, n, at, size, c, thin=1.):
    """잎 낱장을 흩는다. at(r) 은 (자리, 바깥 방향, 밝기)를 준다. 밑과 속은 어둡고 위와 겉은 밝다"""
    C = P_(c)
    for _ in range(n):
        q, u, g = at(r); a = u.cross(V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized(); b = (u.cross(a) * r.uniform(.4, 1) + u * r.uniform(-.9, .9)).normalized(); k = size * r.uniform(.7, 1.3); m = g * r.uniform(.6, 1.25); N = tuple((u + V((0, .7, 0))).normalized()); K = tuple(min(1, v * m * r.uniform(.92, 1.08)) for v in C)
        P = [tuple(q - a * k * thin * .5 - b * k * .5), tuple(q + a * k * thin * .5 - b * k * .2), tuple(q + b * k), tuple(q - a * k * thin * .5 + b * k * .1)]; s.quad(P, N, 'plaster', K, flat=True)
def leafbush(s, w, l, az, h, wall, roof, o):
    """둥글게 다듬은 낮은 떨기: 밑은 땅에 묻히고 겉은 온통 잔잎이다. up 은 옹벽 뒤에 서서 위쪽만 보인다"""
    r = random.Random(o['seed']); ph = [r.uniform(0, 6.28) for _ in range(3)]; y0 = h - 1. if o.get('up') else -.12; H = h - y0
    R1 = lambda t, p: 1 + .09 * math.sin(3 * t + ph[0]) + .07 * math.sin(5 * t + ph[1] + 3 * p)
    def at(r):
        t, p = r.uniform(0, math.tau), math.asin(r.random() ** .8); u = V((math.cos(p) * math.cos(t), math.sin(p), math.cos(p) * math.sin(t))); k = R1(t, p) * r.uniform(.84, 1.04); return V((u.x * w / 2 * k, y0 + H * u.y * k, u.z * l / 2 * k)), u, .45 + .75 * u.y
    n, m = (10, 4) if s.fine else (7, 2); D = tuple(v * .5 for v in P_(wall)); g = lambda i, j: (w * .4 * math.cos(math.pi / 2 * i / m) * math.cos(math.tau * j / n), y0 + H * .84 * math.sin(math.pi / 2 * i / m), l * .4 * math.cos(math.pi / 2 * i / m) * math.sin(math.tau * j / n))
    for i in range(m):
        for j in range(n): t = math.tau * (j + .5) / n; s.quad([g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)], (math.cos(t), .4 + i, math.sin(t)), 'plaster', D, flat=True)
    leaves(s, r, int(105 * w * l) if s.fine else 26, at, .1 if s.fine else .3, wall)
