"""새재 27~55km 길가 건물에 쓰는 모형. 표 saejae-hills.txt 가 자리와 크기를 정하고 buildings_namhangang_yangpyeong.py 가 읽어 public/models/saejae-hills-buildings.glb 로 낸다.
바닥꼴과 지붕은 2026-12 에 본 참고 자료, 벽과 창, 높이는 2024-09 참고 자료의 방향으로 쟀다. 길에서 보이지 않는 벽은 어림이다. 상호와 글자는 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, at, block, out
from buildings_namhangang_lots import lid
from buildings_namhangang import brick, stones
from buildings_bukhangang_gapyeong import prism
from buildings_saejae_mid import post
from buildings_saejae_river import even, door
from buildings_saejae_village import Shell, base, sash
import roofs as R
G0 = '#46545c'
def slope(s, P, c):
    """골진 강판 지붕 한 면. P 는 처마 둘, 위 둘(셋이면 세모). 비스듬히 보아도 하얗게 번들거리지 않게 골판 재질을 쓴다"""
    P = [*P, P[2]] if len(P) == 3 else P; R.plane(s, *P, R.tone(c, 'wave'), 'wave', low='#5a564f')
def skirt(s, P, near=True, c='#23262a', up=2.4, run=2.4, e=4.4):
    """지붕 둘레의 가파른 기와 띠. P 는 처마 꺾은선 [(x, d), 안쪽 (x, d)] 의 이음"""
    T = R.tone(c); K = R.tone('#1c1f22')
    for (a, A), (b, B_) in zip(P, P[1:]): R.plane(s, (*a[:1], e, a[1]), (*b[:1], e, b[1]), (B_[0], e + up, B_[1]), (A[0], e + up, A[1]), T, 'giwa', (.06, .06), .05, c if s.fine and near else None, '#4c463e')
    for a, A in P: R.cap(s, [(a[0], e + .06, a[1]), (A[0], e + up + .06, A[1])], .11, .13, K)
    R.cap(s, [(A[0], e + up + .05, A[1]) for _, A in P], .11, .16, K)
def pot(s, x, d, r, h, bush):
    """넓은 화분과 둥글게 다듬은 나무"""
    n = 10 if s.fine else 5; ring = lambda q, y: [(x + q * math.cos(i * math.tau / n), y, d + q * math.sin(i * math.tau / n)) for i in range(n + 1)]
    def turn(P, mat, c, up=0.):
        for (q0, y0), (q1, y1) in zip(P, P[1:]):
            A, B_ = ring(q0, y0), ring(q1, y1); [s.quad([A[i], A[i + 1], B_[i + 1], B_[i]], ((A[i][0] + A[i + 1][0]) / 2 - x, up + (.6 if y1 > y0 and q1 < q0 else 0.), (A[i][2] + A[i + 1][2]) / 2 - d), mat, c, flat=True) for i in range(n)]
    turn([(r * .5, -.5), (r * .55, .1), (r, h), (r * .86, h + .02)], 'concrete', P_('#393632')); turn([(r * .7, h - .02), (r * 1.05, h + bush * .4), (r * .8, h + bush * .8), (.02, h + bush)], 'plaster', P_('#2b3a20'), .3)
def rest156(fine):
    """45.33km 이화령휴게소. 앞(+d)이 북동쪽 주차장, +x 가 남동쪽. 참고 자료: 둘레의 가파른 기와 띠와 그 뒤로 낮게 올라간 골판 지붕, 북서 채, 콘크리트 옥상, 뒤 푸른 지붕, 앞 차양의 자리와 크기. 참고 자료: 지붕 높이, 차양의 기둥과 줄 전구, 간판 자리. 뒤쪽 벽과 옥상 높이는 어림"""
    s = Shell(fine); W, DK, PN = '#474039', '#33302d', '#565857'; b = -1.4
    B_ = lambda x0, x1, d0, d1, h, c=W: block(s, x0, x1, d0, d1, b, h, S, P_(c))
    f = B_(-8.6, 6.9, -18.2, -3., 4.5); g = B_(-20.4, -8.8, -16.2, -2.4, 4.3); base(s, f, 15.5, 15.2, 0, -b); base(s, g, 11.6, 13.8, 0, -b)
    # 본채: 앞과 동쪽을 두른 기와 띠(앞 동쪽이 조금 나와 있다)와 뒤의 골판 모임지붕
    y, h = 6.8, 9.1; r = -11.2; skirt(s, [((7.8, -18.6), (5.4, -18.6)), ((7.8, -1.9), (5.4, -4.3)), ((-3.4, -1.9), (-1., -4.3))]); skirt(s, [((-2., -2.6), (-2., -4.5)), ((-9., -2.6), (-7.2, -4.5)), ((-9., -5.6), (-7.2, -5.6))])
    slope(s, [(-9., y, -4.3), (5.4, y, -4.3), (-1.6, h, r), (-9., h, r)], PN); slope(s, [(5.4, y, -4.3), (5.4, y, -18.6), (-1.6, h, r)], PN); slope(s, [(5.4, y, -18.6), (-9., y, -18.6), (-9., h, r), (-1.6, h, r)], '#47494a')
    [s.bar(p, q, .22, .12, S, M('#4a4d4f')) for p, q in (((-9., h + .05, r), (-1.6, h + .05, r)), ((-1.6, h + .05, r), (5.4, y + .05, -4.3)), ((-1.6, h + .05, r), (5.4, y + .05, -18.6)))]
    s.quad([(-8.9, 4.3, -18.6), (-8.9, 4.3, -4.3), (-8.9, y, -4.3), (-8.9, y, -18.6)], (-1, 0, 0), S, P_(W), step=4); s.quad([(-8.95, y, -4.3), (-8.95, y, -18.6), (-8.95, h, r), (-8.95, h, r)], (-1, 0, 0), S, P_(W), flat=True); s.quad([(-9., 4.3, -18.6), (7.8, 4.3, -18.6), (5.4, y, -18.6), (-9., y, -18.6)], (0, 0, -1), S, P_(W), step=4)
    # 북서 채: 앞과 북서쪽의 기와 띠, 뒤로 올라간 골판 지붕
    z = 5.9; k = 7.6; skirt(s, [((-9.1, -1.4), (-9.1, -3.2)), ((-22., -1.4), (-20.4, -3.2)), ((-22., -17.), (-20.4, -17.))], up=1.6, e=4.3)
    slope(s, [(-20.4, z, -3.2), (-9., z, -3.2), (-9., k, -10.), (-14., k, -10.)], PN); slope(s, [(-20.4, z, -17.), (-20.4, z, -3.2), (-14., k, -10.), (-14., k, -10.)], '#47494a'); slope(s, [(-9., z, -17.), (-20.4, z, -17.), (-14., k, -10.), (-9., k, -10.)], '#47494a'); s.quad([(-21.9, 4.3, -17.), (-9., 4.3, -17.), (-9., z, -17.), (-20.4, z, -17.)], (0, 0, -1), S, P_(W), step=4)
    B_(-18.6, -8.7, -18.6, -11.4, 7.7, '#8a8272'); s.box((-18.8, 7.7, -18.8), (-8.5, 7.95, -11.2), S, M('#7b7465'), step=4)                    # 콘크리트 옥상
    B_(-9.3, 2.6, -24., -18.6, 2.9); s.box((-9.6, 2.9, -24.4), (2.9, 3.1, -20.6), S, M('#5f9ab8'), step=4); s.box((-8.4, 3.1, -20.5), (.2, 3.5, -19.2), S, M('#b9b8b2'), step=4)
    # 앞면: 나무빛 벽 앞의 유리문 줄과 어두운 안쪽
    for F, a, b_, m_ in ((out(f['n'], .04), .3, 15.2, 9), (out(g['n'], .04), .4, 7.4, 5)):
        F.rect(a, b_, .05, 2.7, 'plaster', P_('#1c1b1a'), 0, step=3); [F.slab(a + (b_ - a) * k / m_ - .04, a + (b_ - a) * k / m_ + .04, .05, 2.7, 0, .06, S, M('#3d3934')) for k in range(m_ + 1)]; [F.slab(a, b_, y_ - .03, y_ + .03, 0, .05, S, M('#3d3934')) for y_ in (1.0, 2.68)]
    s.box((-8.6, 2.7, -3.), (6.9, 4.35, -2.85), S, P_('#2b2824'), step=4); door(out(g['n'], .04), 8.6, .1, '#2b2a28', 1.7, 2.2); s.box((-8.2, -.2, -2.9), (9.8, .02, 3.4), 'concrete', P_('#4b4a48'), step=3)
    s.box((9.75, -.4, -2.6), (9.85, 2.9, 1.4), S, P_('#2f2c28'), step=3)                                          # 동쪽 끝을 가린 판
    [pot(s, x, d, r, .42, q) for x, d, r, q in ((9.8, 11.6, .42, .45), (8.6, 11.5, .4, .35), (7.4, 11.3, .4, .35), (6.1, 11., .42, .85))]
    for q in 'ew': F = out((f if q == 'e' else g)[q], .03); [sash(F, a, a + 1.6, 1.1, 2.3, '#8f8b82') for a in (1.6, 5.2, 9.)]
    # 앞 차양: 쇠기둥과 서까래, 어두운 반투명 판 사이의 흰 살, 앞 끝의 줄 전구
    X0, X1, D0, D1, Y0, Y1 = -8.2, 10., -3., 4.2, 3.85, 2.85; Y = lambda d: Y0 + (Y1 - Y0) * (d - D0) / (D1 - D0); m = 11; w = (X1 - X0) / m
    for i in range(m):
        p, q = X0 + w * i, X0 + w * (i + 1); R.plane(s, (p, Y1, D1), (q, Y1, D1), (q, Y0, D0), (p, Y0, D0), R.tone('#5a5852', 'wave'), 'wave'); s.quad([(p, Y0 - .03, D0), (q, Y0 - .03, D0), (q, Y1 - .03, D1), (p, Y1 - .03, D1)], (0, -1, 0), S, M('#35332f'), step=9, flat=True)
    [s.bar((X0 + w * i, Y0 + .03, D0), (X0 + w * i, Y1 + .03, D1), .2, .05, S, M('#7f7b72')) for i in range(m + 1)]; [s.bar((X0, Y(d) + .04, d), (X1, Y(d) + .04, d), .16, .05, S, M('#7f7b72')) for d in (1.4, D1 - .1)]
    for i in range(8):
        x = X0 + .1 + (X1 - X0 - .2) * i / 7; post(s, x, D1 - .3, -.6, Y(D1 - .3), .1, DK); s.bar((x, Y(D0) - .1, D0), (x, Y(D1) - .1, D1), .06, .12, S, M(DK)); x > 7 and post(s, x, -.2, -.6, Y(-.2), .1, DK)
    for d in (D1 - .3, -.2): s.bar((X0, Y(d) - .16, d), (X1, Y(d) - .16, d), .08, .12, S, M(DK))
    s.box((.4, 2.82, D1 + .06), (4.6, 3.4, D1 + .16), S, M('#2d2a28'), step=4); [s.box((.4, y_, D1 + .16), (4.6, y_ + .04, D1 + .18), S, M('#6b655c'), flat=True) for y_ in (2.84, 3.34)]  # 간판 자리. 글자는 만들지 않는다
    if s.fine:
        s.bar((X0, 2.72, D1 + .22), (X1, 2.72, D1 + .22), .015, .015, S, M('#2b2927'))
        for i in range(36): x = X0 + (X1 - X0) * (i + .5) / 36; s.box((x - .04, 2.58, D1 + .18), (x + .04, 2.7, D1 + .26), S, (2.6, 2.3, 1.7), flat=True)
    # 동쪽 끝의 작은 덧차양, 북서 채 앞의 낮은 지붕, 본채 동쪽의 낮은 헛간
    lid(s, (10.2, 2.65, 5.6), (14.4, 2.65, 5.6), (14.4, 3.05, 1.2), (10.2, 3.05, 1.2), .07, '#77746a', '#4f4a42', '#4a4842'); [post(s, x, d, -.6, 2.7 if d > 3 else 2.98, .09, '#5f574c') for x in (10.4, 14.2) for d in (1.4, 5.4)]
    lid(s, (-12.1, 2.7, 4.2), (-8.4, 2.7, 4.2), (-9., 3.3, -1.6), (-15.4, 3.3, -1.), .08, '#66615a', '#4a4540', '#45413c'); [post(s, x, d, -.6, 2.7, .1, '#5f574c') for x, d in ((-11.9, 3.9), (-8.7, 3.9), (-14.6, .2))]
    s.box((7.2, b, -9.6), (9.4, 2.1, -4.6), S, P_('#6f675c'), step=3); lid(s, (9.6, 2., -4.4), (9.6, 2., -9.8), (6.9, 2.5, -9.8), (6.9, 2.5, -4.4), .08, '#4a5a66', '#3c444b')
    return even(s)
# ---- 51.5km. 자리와 바닥꼴은 2026-12 참고 자료, 앞모습은 참고 자료(주유소와 둥근 집 2024-09, 긴 상가 2019). 뒤쪽과 높이는 어림. 상호와 간판은 넣지 않는다 ----
def fuel51(fine):
    """51.47km 오른쪽 주유소. 원점은 지붕 한가운데, d 는 길 쪽, x+ 는 가는 쪽. 흰 지붕틀 둘레의 노란 띠, 회색 골판 사무동과 낮은 옹벽"""
    s = Shell(fine); X, Z = 7.6, 7.; s.box((-X, 4.6, -Z), (X, 5.55, Z), S, M('#e9ebea'), step=3); s.box((-X - .03, 5.1, -Z - .03), (X + .03, 5.45, Z + .03), S, M('#e3c02f'), skip='tb', step=4); s.box((-X - .03, 4.62, -Z - .03), (X + .03, 4.72, Z + .03), S, M('#4f9a6a'), skip='tb', step=4)
    T = (0, 6.5, 0); E = [(-X, -Z), (X, -Z), (X, Z), (-X, Z)]
    for (a, b), (c, d) in zip(E, E[1:] + E[:1]): slope(s, [(a, 5.5, b), (c, 5.5, d), T], '#9ecbe0')
    for x in (-3.9, 3.9):
        for z in (-3.6, 3.6): s.box((x - .22, -.6, z - .22), (x + .22, 4.65, z + .22), S, M('#d9dcdb'), step=4)
        s.box((x - .6, -.6, -4.6), (x + .6, .16, 4.6), 'concrete', P_('#b9b6ad'), step=4)
        for z in (-1.7, 1.7): s.box((x - .36, .16, z - .6), (x + .36, 1.9, z + .6), S, M('#e6e8e7'), step=4); [s.box((x - .38 * k, 1.05, z - .45), (x - .38 * k - .01 * k, 1.6, z + .45), S, M('#3d474c'), flat=True) for k in (-1, 1)]; s.box((x - .4, 1.9, z - .64), (x + .4, 2.12, z + .64), S, M('#e3c02f'), step=5)
    f = block(s, -14.6, -8.2, -7., 7., -1., 3.7, S, M('#a9aeb0'), '#8f938f'); [F.slab(a, a + .06, .4, 3.6, 0, .04, S, M('#8f9597')) for F, l in ((f['w'], 14.), (f['n'], 6.4), (f['s'], 6.4)) for a in [.35 * i for i in range(1, int(l / .35))] if fine]
    s.box((-14.75, 3.6, -7.15), (-8.05, 3.95, 7.15), S, M('#d5d8d6'), skip='b', step=4); s.quad([(-14.6, 3.7, -7.), (-8.2, 3.7, -7.), (-8.2, 3.7, 7.), (-14.6, 3.7, 7.)], (0, 1, 0), S, P_('#8f938f'), step=4)
    e = out(f['e'], .02); e.glaze(1., 5.2, .1, 2.8, 3, [2.1], '#dfe2e0', '#46555c'); e.glaze(6.4, 9.4, .9, 2.6, 2, [1], '#dfe2e0', '#46555c'); door(e, 11.2, .05, '#8b9092', 1., 2.1); f['w'].glaze(4.6, 5.6, 1.9, 2.7, 2, [1], '#d9dcda', '#46555c'); [F.slab(-.05, l + .05, -1., .4, 0, .07, 'concrete', P_('#a5a29a')) for F, l in ((f['w'], 14.), (f['n'], 6.4), (f['s'], 6.4), (f['e'], 14.))]
    return even(s)
def mall51(fine):
    """51.55km 왼쪽의 긴 이층 상가. 원점은 바닥꼴 한가운데, d 는 길 쪽. 위층은 청록 유리 띠, 아래층은 회색 돌판과 유리문, 층 사이와 처마의 분홍빛 갈색 띠, 완만한 둥근 지붕. 서쪽(x+)에 흰 이층 덩이가 붙는다"""
    s = Shell(fine); X, Z, H = 18.4, 7.4, 8.7; f = block(s, -X, X, -Z, Z, -1., H, S, P_('#d3d4d0'), '#dcdedb'); n = out(f['n'], .02); L = 2 * X; K = '#a88a80'
    for y0, y1 in ((7.8, H), (3.75, 4.5)): n.rect(0, L, y0, y1, S, M(K), .0, step=3); n.slab(0, L, y0 - .06, y0 + .06, 0, .06, S, M('#dfe0dc'))
    for i in range(9): a = 1.1 + 3.3 * i; n.glaze(a, a + 3.1, 4.65, 7.65, 3, [1, 2], '#dfe3e0', '#7fa8a0')
    n.glaze(31.5, 34.5, 4.8, 7.4, 2, [1], '#dfe3e0', '#5c7075')
    for i in range(8):
        a = 1.4 + 3.5 * i; n.slab(a - .55, a - .1, 0, 3.75, 0, .14, S, M('#c3c5c2'))
        if i in (2, 5): n.glaze(a + .2, a + 2.8, .1, 2.9, 4, [2.2], '#c9ccca', '#3f4a4e'); n.slab(a - .4, a + 3.4, 3., 4.1, 0, 1.3, S, M('#e4e5e3')); [n.slab(a + v, a + v + .35, 0, 3., 1., 1.3, S, M('#d5d7d4')) for v in (-.3, 2.95)]
        else: n.glaze(a + .2, a + 2.8, .35, 2.9, 3, [1.9], '#dfe3e0', '#6f9a90'); n.slab(a, a + 2.95, 2.95, 3.12, 0, .55, S, M('#a8493f'))
    n.slab(29.3, 34.2, 0, 4.9, 0, .7, S, M('#26282a')); out(f['n'], .72).glaze(30.7, 32.9, .1, 2.6, 2, [2.1], '#55595b', '#30383c'); n.slab(-.4, L + .4, -1., .12, 0, 2.4, 'concrete', P_('#8d8a83'))
    for q, l in (('s', L), ('e', 2 * Z), ('w', 2 * Z)):
        F = out(f[q], .02); F.slab(0, l, 7.8, H, 0, .02, S, M(K)); m = round(l / 3.8); [F.glaze(l * (i + .5) / m - .8, l * (i + .5) / m + .8, y, y + 1.5, 2, [1], '#dfe3e0', '#5c7075') for i in range(m) for y in (1.2, 5.3)]
    m = 8; P = [(-Z - .4 + (2 * Z + .8) * i / m, H + 1.7 * math.sin(math.pi * i / m)) for i in range(m + 1)]
    for (a, p), (b, q) in zip(P, P[1:]): s.quad([(-X, p, a), (X, p, a), (X, q, b), (-X, q, b)], (0, b - a, p - q), S, M('#dfe1de'), step=3); [s.quad([(k * X, H, a), (k * X, H, b), (k * X, q, b), (k * X, p, a)], (k, 0, 0), S, P_('#c9cac6'), flat=True) for k in (-1, 1)]
    if fine: [s.quad([(a, P[4][1] + .06, -1.3), (a + 2.2, P[4][1] + .06, -1.3), (a + 2.2, P[4][1] + .06, 1.3), (a, P[4][1] + .06, 1.3)], (0, 1, 0), S, M('#b9b19a'), flat=True) for a in [-13 + 3.8 * i for i in range(8)]]
    g = block(s, X, X + 11., -5.6, 5.2, -1., 8., S, P_('#d9dad6'), '#cfcdc4'); [out(g[q], .02).glaze(a, a + 1.7, y, y + 1.5, 2, [1], '#c9ccca', '#55646a') for q, A in (('n', (1., 4.6, 8.)), ('e', (1.4, 5., 8.)), ('s', (1.4, 5., 8.))) for a in A for y in (1., 4.9)]; s.box((X + 3, 8., -3.), (X + 8., 9.9, 2.), S, P_('#d3d4d0'), step=4)
    [post(s, x, d, -1., 2.7, .42, '#c39a55') for x in (-4., -.4) for d in (10., 13.2)]; R.giwa(s, -4., -.4, 10., 13.2, 2.75, 1.2, '#3f454b', .8, near='n', low='#6a5038'); s.box((-4.2, -1., 9.8), (-.2, .15, 13.4), 'concrete', P_('#9d988e'), step=4)
    g['n'].slab(0, 11., 3.6, 3.85, 0, .5, S, M('#c86a55')); return even(s)
def tour51(fine):
    """51.59km 왼쪽 이층 건물. d 는 길 쪽. 아래는 흰 판, 위는 주황과 회색과 흰색 판이 어긋나게 섞인 벽, 길 쪽 동편(x-)이 가장 높은 기운 지붕(위는 청록)"""
    s = Shell(fine); X, Z = 8.6, 7.6; top = lambda x, z: 8.5 - .1 * x + .085 * z; f = block(s, -X, X, -Z, Z, -1., 7., S, P_('#dcdcd8')); C = [(-X, -Z), (X, -Z), (X, Z), (-X, Z)]
    for (a, b), (c, d) in zip(C, C[1:] + C[:1]): s.quad([(a, 7., b), (c, 7., d), (c, top(c, d), d), (a, top(a, b), b)], (a + c, 0, b + d), S, P_('#d6502f' if b + d > 0 or a + c < 0 else '#d3d4d0'), step=3)
    pal = ('#d6502f', '#d9dad6', '#d6502f', '#9a9d9e', '#d6502f', '#c6c9c8')
    for q, L, r0, r1 in (('n', 2 * X, top(X, Z), top(-X, Z)), ('w', 2 * Z, top(-X, Z), top(-X, -Z))):   # 'w' 는 x- 쪽(동편)
        F = out(f[q], .02); m = round(L / 1.45); F.rect(0, L, 5.1, 7., S, M('#d6502f'), .0, step=3)
        for i in range(m):
            for j in range(9):
                y0, y1 = 5.1 + .62 * j, 5.1 + .62 * (j + 1); c = pal[(i * 7 + j * 5 + (i * j) % 3) % 6]
                if y1 < min(r0, r1) + abs(r1 - r0) * ((i if (r1 > r0) else m - 1 - i) / m) and c != '#d6502f' : F.rect(L * i / m, L * (i + 1) / m, y0, y1, S, M(c), .01, flat=True)
        G = out(f[q], .05); G.slab(0, L, 3.5, 3.75, 0, .1, S, M('#c9ccca')); [G.glaze(a, a + 2.9, 4.2, 5.9, 3, [1], '#4d5356', '#46545a') for a in ((1.2, 5.2, 11.4) if q == 'n' else (1.4, 8.6))]; [G.glaze(a, a + 2.4, .5, 2.6, 2, [1.3], '#d9dcda', '#4f6066') for a in ((4.4, 8.4, 13.2) if q == 'n' else (1.6, 5.4, 11.))]
    G = out(f['n'], .05); G.rect(1.2, 3., 0, 2.7, S, M('#2c3032'), .02); G.slab(7.6, 2 * X + .3, 2.9, 3.3, 0, .9, S, M('#dfe1de'))
    for q, L in (('s', 2 * X), ('e', 2 * Z)): [out(f[q], .02).glaze(a, a + 1.6, y, y + 1.4, 2, [1], '#c9ccca', '#55646a') for a in (1.6, 6.4, 11.4) for y in (1.1, 4.7)]
    o = 1.3; R4 = [(x + (o if x > 0 else -o), z + (o if z > 0 else -o)) for x, z in C]; U = [(x, top(x, z) + .1, z) for x, z in R4]; D = [(x, y - .4, z) for x, y, z in U]; s.quad(U, (0, 1, 0), S, M('#5fa7a2'), step=2); s.quad(D, (0, -1, 0), S, M('#6b6f71'), step=2)
    for i in range(4): j = (i + 1) % 4; s.quad([D[i], D[j], U[j], U[i]], (R4[i][0] + R4[j][0], 0, R4[i][1] + R4[j][1]), S, M('#7b8083'), step=3)
    if fine: [s.bar((x, top(x, -Z - o) + .13, -Z - o), (x, top(x, Z + o) + .13, Z + o), .05, .06, S, M('#4f918d')) for x in [-9. + 1.2 * i for i in range(16)]]
    [f[q].slab(-.05, l + .05, -1., .3, 0, .07, 'concrete', P_('#a5a29a')) for q, l in (('n', 2 * X), ('s', 2 * X), ('e', 2 * Z), ('w', 2 * Z))]; return even(s)
def round51(fine):
    """51.49km 왼쪽 둥근 집. 주황빛 낮은 고깔지붕(지름 14m), 짙은 벽돌 벽과 창, 앞뒤로 붙은 붉은 지붕 채 둘과 짙은 초록 지붕 채 하나. d 는 북쪽"""
    s = Shell(fine); n = 28 if fine else 14; A = [(math.cos(math.tau * i / n), math.sin(math.tau * i / n)) for i in range(n)]; W = P_('#54443e')
    for i, ((a, b), (c, d)) in enumerate(zip(A, A[1:] + A[:1])):
        N = (a + c, 0, b + d); q = lambda r, y0, y1, m: s.quad([(a * r, y0, b * r), (c * r, y0, d * r), (c * r, y1, d * r), (a * r, y1, b * r)], N, S, m, flat=True); q(6.3, -1., 3.1, W); i % 4 != 3 and q(6.33, .9, 2.4, M('#3d484c')); q(7., 3.0, 3.3, M('#c9713f'))
        s.quad([(a * 7, 3.3, b * 7), (c * 7, 3.3, d * 7), (0, 4.7, 0), (0, 4.7, 0)], (a, 5, b), S, M('#d98a4c'), step=3); s.quad([(a * 7, 3., b * 7), (c * 7, 3., d * 7), (c * 6.2, 3., d * 6.2), (a * 6.2, 3., b * 6.2)], (0, -1, 0), S, M('#6b5a4d'), flat=True)
        if fine and i % 2 == 0: s.bar((a * 7, 3.34, b * 7), (0, 4.75, 0), .07, .06, S, M('#c27640'))
    def wing(x0, x1, z0, z1, h, r, c): f = block(s, x0 + .35, x1 - .35, z0 + .35, z1 - .35, -1., h, S, W); R.gable(s, z0, (z0 + z1) / 2, z1, x0, x1, h - .03, h + r, c, 'wave', ax='x', low='#77736a'); [s.quad([(x, h, z0 + .35), (x, h, z1 - .35), (x, h + r * .85, (z0 + z1) / 2), (x, h + r * .85, (z0 + z1) / 2)], (k, 0, 0), S, W, flat=True) for x, k in ((x0 + .35, -1), (x1 - .35, 1))]; [out(f[q], .02).glaze(1., min(l - .8, 4.), .9, 2.3, 3, [1], '#d9dcda', '#3d484c') for q, l in (('s', x1 - x0 - .7), ('n', x1 - x0 - .7), ('e', z1 - z0 - .7), ('w', z1 - z0 - .7))]
    at(s, 0, 0, 24, lambda: (wing(-7.5, 2., 5., 12.6, 2.6, .8, '#7d4a45'), wing(1.4, 8.4, -14., -7.4, 2.5, .7, '#8a5148'), wing(-7.4, .6, -13., -6.4, 2.4, .7, '#4a5753')))
    return even(s)
# ---- 표의 X 줄이 부르는 모형. (s, 폭, 길이, 높이, 바닥, 묻힌 밑) ----
def ccw(P): return P if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) > 0 else P[::-1]
def brick28b(s, w, l, F, y, b):
    """28.26km 오른쪽 육층 벽돌 숙박동. 원점은 바닥꼴 한가운데, 꼭짓점은 (동, 북). 붉은 갈색 벽돌에 둘씩 짝지은 창, 꼭대기를 두른 푸른 잿빛 판, 뒤로 네 층 채와 회색 승강기 채"""
    px = lambda q: ((q[0] - 375) * .256 + 13, (375 - q[1]) * .256 + .5); K = '#6b382e'; V = '#808a9c'
    for P, n, top in ((((373, 313), (446, 442), (421, 478), (289, 386), (317, 347)), 6, 1), (((295, 296), (312, 344), (222, 383), (202, 327)), 6, 1), (((298, 277), (366, 312), (322, 348), (311, 342)), 6, 1)):
        R_ = ccw([px(q) for q in P]); h = y + 3.2 * n + .6; W = prism(s, R_, b, h, K if top else '#85898b', '#7d4a40' if top else '#77797a')
        for G, L in W:
            top and G.slab(-.25, L + .25, h - 1.7, h + 1.5, 0, .6, S, M(V)); G.slab(-.05, L + .05, b, y + .6, 0, .08, 'concrete', P_('#8b8880')); Q = out(G, .03); m = max(1, round(L / 5.2))
            if L < 7: continue
            for v in range(n):
                for j in range(m):
                    a = L * (j + .5) / m; f0 = y + 3.2 * v + 1.1; [Q.glaze(a + c, a + c + 1.05, f0, f0 + 1.2, 1, [1], '#8f979b', '#46545c') for c in (-1.3, .25)]
    for a in range(6): u, v = px((300 + 19 * a, 392 + 13.3 * a)); s.bar((u - 1., y + 3.4, v - 1.5), (u + 4., y + 3.4, v + 1.3), .9, .12, S, M('#9aa6ad'))
def fan278(s, w, l, F, y, b):
    """27.77km 오른쪽 마당의 부채꼴 흰 막 지붕과 무대. 원점은 부채의 중심, d 는 북쪽. 참고 자료: 북북서에서 동북동까지 펼친 여덟 칸, 안쪽 반지름 12m, 바깥 34m. 참고 자료: 흰 쇠기둥과 물결치는 처마. 높이는 어림"""
    A = [math.radians(-27 + 102 * j / 16) for j in range(17)]; P = lambda r, t, h: (r * math.sin(t), y + h, r * math.cos(t)); Q = [12., 19., 27., 34.]; T = M('#d9dedf')
    H_ = lambda i, j: (4.6, 6.3, 7.2, 5.6)[i] + (.0 if j % 2 else -1.)                                                     # 짝수 줄은 골, 홀수 줄은 마루
    for j in range(16):
        for i in range(3):
            C = [P(Q[i], A[j], H_(i, j)), P(Q[i + 1], A[j], H_(i + 1, j)), P(Q[i + 1], A[j + 1], H_(i + 1, j + 1)), P(Q[i], A[j + 1], H_(i, j + 1))]; s.quad(C, (0, 1, 0), S, M('#e9ecec'), flat=True); s.quad([(p[0], p[1] - .04, p[2]) for p in C], (0, -1, 0), S, M('#c6cccd'), flat=True)
    for j in range(0, 17, 2):
        for i in (0, 2, 3): p = P(Q[i], A[j], H_(i, j)); s.bar((p[0], b, p[2]), p, .22, .22, S, T)
        [s.bar(P(Q[i], A[j], H_(i, j)), P(Q[i + 1], A[j], H_(i + 1, j)), .14, .14, S, T) for i in range(3)]; p = P(27., A[j], 7.2); s.fine and s.bar(p, (p[0], y + 9.4, p[2]), .16, .16, S, T); s.fine and [s.bar((p[0], y + 9.3, p[2]), P(r, A[j], H_(i, j)), .04, .04, S, T) for r, i in ((19., 1), (34., 3))]
    n = 20; C = [(-3 + 11.4 * math.cos(math.tau * j / n), -7 + 11.4 * math.sin(math.tau * j / n)) for j in range(n)]; prism(s, C, b, y + .9, '#a9a59b', '#b9b2a2')
    for (a, c), (d, e) in zip(C, C[1:] + C[:1]): m = ((a + 3) * .8 - 3, (c + 7) * .8 - 7); k = ((d + 3) * .8 - 3, (e + 7) * .8 - 7); s.quad([(a, y + 5., c), (d, y + 5., e), (k[0], y + 6.7, k[1]), (m[0], y + 6.7, m[1])], (a + 3, 6, c + 7), S, M('#e3e7e8'), flat=True); s.quad([(m[0], y + 6.7, m[1]), (k[0], y + 6.7, k[1]), (-3, y + 7.4, -7), (-3, y + 7.4, -7)], (0, 1, 0), S, M('#e9ecec'), flat=True); c < -7 and s.quad([(a, y + .9, c), (d, y + .9, e), (d, y + 5., e), (a, y + 5., c)], (a + 3, 0, c + 7), S, P_('#d3d5d2'), flat=True)
    [s.bar((a, y + .9, c), (a, y + 5., c), .3, .3, S, T) for a, c in C[::2]]
def inn(s, w, l, F, y, b, wall, trim):
    """37.6km 왼쪽 숙박동. 가파른 짙은 갈색 지붕에 지붕창, 계단 꼴로 오른 북쪽과 남쪽 벽, 층마다 작은 차양이 달린 창, 남쪽 문간채의 모임지붕. 층수와 벽 색은 참고 자료"""
    x, z = w / 2, l / 2; n = 5; h = y + 3. * n; r = 5.6; K = '#5f3a33'; f = block(s, -x, x, -z, z, b, h, S, P_(wall)); base(s, f, w, l, y, y - b, '#8f8577', .7)
    for k in (-1, 1): R.plane(s, (k * (x + .35), h - .3, -z + .3), (k * (x + .35), h - .3, z - .3), (0, h + r, z - .3), (0, h + r, -z + .3), R.tone(K), 'giwa', (.1, .1), .05, K, '#4a2f2a')
    for v in (-z, z - .4):
        for j in range(6): a = x + .3 - (x + .3) * j / 6; s.box((-a, h - .2 + r * j / 6, v), (a, h + r * (j + 1) / 6 + .35, v + .4), S, P_(wall), step=4); s.box((-a - .06, h + r * (j + 1) / 6 + .35, v - .06), (a + .06, h + r * (j + 1) / 6 + .47, v + .46), S, M(trim), step=5)
    for q, L in (('n', w), ('s', w), ('e', l), ('w', l)):
        G = out(f[q], .03); m = max(2, round(L / 3.4))
        for v in range(n):
            for j in range(m): a = L * (j + .5) / m; G.glaze(a - .7, a + .7, y + 3. * v + 1., y + 3. * v + 2.4, 2, [1], '#e3e4e0', '#4b565c'); G.slab(a - .85, a + .85, y + 3. * v + 2.5, y + 3. * v + 2.68, 0, .4, S, M('#7a4238')); v and G.slab(a - .85, a + .85, y + 3. * v + .82, y + 3. * v + .94, 0, .25, S, M(trim))
        G.slab(0, L, h - .35, h - .1, 0, .12, S, M(trim))
    for k in (-1, 1):
        for j in range(4): v = -z + l * (j + .5) / 4; a = k * x * .58; s.box((min(a, a - k * 2.), h + .9, v - .75), (max(a, a - k * 2.), h + 2.7, v + .75), S, P_(wall), step=5); H.Face(s, (a + k * .03, 0, v + k * .75), (0, -k), (k, 0)).glaze(.3, 1.2, h + 1.2, h + 2.3, 2, [1], '#e3e4e0', '#4b565c'); lid(s, (a + k * .4, h + 2.6, v - 1.), (a + k * .4, h + 2.6, v + 1.), (a - k * 2., h + 3.2, v + 1.), (a - k * 2., h + 3.2, v - 1.), .1, K, '#4a2f2a')
    g = block(s, -3., 3., -z - 4.4, -z, b, y + 3., S, P_('#a58c78')); [out(g[q], .03).glaze(.8, c - .8, y + .2, y + 2.4, 3, [1.8], '#d9dcda', '#4b565c') for q, c in (('s', 6.), ('e', 4.4), ('w', 4.4))]; E = [(-3.6, -z - 5.), (3.6, -z - 5.), (3.6, -z), (-3.6, -z)]; [s.quad([(a[0], y + 2.95, a[1]), (c[0], y + 2.95, c[1]), (0, y + 4.7, -z - 2.), (0, y + 4.7, -z - 2.)], (a[0] + c[0], 4, (a[1] + c[1]) / 2 + z + 2.), S, M(K), flat=True) for a, c in zip(E, E[1:] + E[:1])]
def inn376(s, w, l, F, y, b): inn(s, w, l, F, y, b, '#cfa27c', '#d9c3a3')
def inn377(s, w, l, F, y, b): inn(s, w, l, F, y, b, '#d6d4cc', '#e4e3dd')
def grow382(s, w, l, F, y, b):
    """38.2km 왼쪽 길가의 두 칸짜리 큰 온실. 흰 막 지붕, 옆벽 위쪽의 노란 막 띠, 아래쪽의 짙은 그물과 기둥"""
    x, z = w / 2, l / 2; h = y + 4.3; n = 10 if s.lod < 2 else 6; Y = M('#c8a72c'); D = M('#3d433c')
    for c in (-x / 2, x / 2):
        A = [(c - x / 2 * math.cos(math.pi * i / n), h + 2.6 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for (a, p), (q, r) in zip(A, A[1:]):
            N = (p - r, q - a, 0); s.quad([(a, p, -z), (q, r, -z), (q, r, z), (a, p, z)], N, S, M('#dfe4e2'), flat=True); [s.quad([(a, p, v), (q, r, v), (q, h, v), (a, h, v)], (0, 0, k), S, M('#cdd5d2'), flat=True) for v, k in ((-z, -1), (z, 1))]
            for j in range(round(l / 4.4) + 1): v = -z + (l - .12) * j / round(l / 4.4); s.quad([(a, p + .03, v), (q, r + .03, v), (q, r + .03, v + .12), (a, p + .03, v + .12)], N, S, M('#8f9a96'), flat=True)
    s.bar((0, h + .1, -z), (0, h + .1, z), .4, .3, S, M('#9aa3a5'))
    for q, L in (('e', l), ('w', l), ('n', w), ('s', w)):
        G = H.Face(s, *{'e': ((x, 0, -z), (0, 1), (1, 0)), 'w': ((-x, 0, z), (0, -1), (-1, 0)), 'n': ((x, 0, z), (-1, 0), (0, 1)), 's': ((-x, 0, -z), (1, 0), (0, -1))}[q]); G.rect(0, L, b, y + 2.3, S, D, .0, step=6); G.rect(0, L, y + 2.3, h, S, Y, .0, step=6); G.slab(-.05, L + .05, y + 2.2, y + 2.36, 0, .1, S, M('#6d7276')); m = round(L / 4.4); [G.slab(L * j / m - .06, L * j / m + .06, b, h, 0, .1, S, M('#8d9592'), skip='tb') for j in range(m + 1)]
    out(H.Face(s, (-x, 0, -z), (1, 0), (0, -1)), .05).slab(w * .3, w * .3 + 3., y, y + 2.8, 0, .06, S, M('#a9b0b2'))
def brick358(s, w, l, F, y, b):
    """35.82km 왼쪽 길가의 단층 벽돌 건물. 밝은 갈색 벽돌(2024-09 참고 자료), 길 쪽(w)의 넓은 유리, 회색 맞배지붕. 길 쪽과 북쪽에 덧댄 초록 지붕과 북서쪽의 흰 지붕 채는 최근 참고 자료에만 보여 높이와 벽이 어림이다"""
    x, z = 4.5, 6.25; C = '#a58c6b'; h0, h1 = y + 3.5, y + 4.8; f = block(s, -x, x, -z, z, b, h0, S, P_(C)); GN = '#2f7a4c'
    [s.quad([(-x, h0, v), (x, h0, v), (0, h1, v), (0, h1, v)], (0, 0, k), S, P_(C), flat=True) for v, k in ((-z, -1), (z, 1))]; [brick(f[q], 0, L, y + .2, h0, C, .01, .9) for q, L in (('n', 2 * x), ('s', 2 * x), ('e', 2 * z), ('w', 2 * z))]; base(s, f, 2 * x, 2 * z, y, y - b)
    [lid(s, (0, h1 + .1, -z - .4), (0, h1 + .1, z + .4), (k * (x + .5), h0 - .05, z + .4), (k * (x + .5), h0 - .05, -z - .4), .18, c, '#33393d') for k, c in ((-1, '#454d53'), (1, '#8d8f8c'))]
    G = out(f['w'], .03); G.glaze(3.4, 11., y + .1, y + 3.05, 6, [2.2], '#2f3336', '#4b5b60'); [G.glaze(a, c, y + e, y + 2.4, 1, [1], '#2f3336', '#4b5b60') for a, c, e in ((.6, 1.9, 1.8), (2.4, 2.8, .8))]; G = out(f['n'], .03); door(G, x * .9, y + .1, '#4a4038')
    s.box((-9.2, b, -z - 1.), (-x, y + .06, z + 4.6), 'concrete', P_('#c9c6bd'), step=3)
    # 길 쪽 초록 지붕. 유리가 보이게 얇고 높게 올린다
    lid(s, (-x, h0 + .02, -5.4), (-x, h0 + .02, 5.8), (-8.6, y + 3.2, 5.8), (-8.6, y + 3.2, -5.4), .06, GN, '#285f3e'); [post(s, -8.45, v, y, y + 3.16, .07, '#8f9694') for v in (-5.2, 5.6)]
    # 길가의 돌 화단에 얹은 굵은 돌
    for i in range(9 if s.fine else 5):
        c = (i * .37) % 1; a, v = -12.1 + .9 * c + .12 * i, -1.9 + 7.6 * i / (8 if s.fine else 4); r = .34 + .22 * ((i * .61) % 1); s.box((a - r, b + 1.4, v - r * .8), (a + r * .8, y + .12 + r * .7, v + r), 'concrete', P_(('#b49a78', '#a08a6e', '#c0ab8c')[i % 3]), step=5)
    block(s, -8.6, -4.8, 6.5, 10.3, b, y + 2.6, S, P_('#d6d6d1'), '#d9dad6'); block(s, -4.2, 4., 6.4, 11., b, y + 2.4, S, P_('#b9bbb6')); lid(s, (-4.3, y + 2.95, 6.3), (4.2, y + 2.95, 6.3), (4.2, y + 2.4, 11.3), (-4.3, y + 2.4, 11.3), .1, GN, '#285f3e')
def shop279(s, w, l, F, y, b):
    """27.96km 왼쪽 길가의 흰 벽돌 단층 가게. 길 쪽에 넓은 창과 붉은 천 차양, 붉은 지붕 테"""
    x, z = w / 2, l / 2; f = block(s, -x, x, -z, z, b, y + 3.4, S, P_('#dcdad4'), '#c9ccca'); s.box((-x - .2, y + 3.3, -z - .2), (x + .2, y + 3.75, z + .2), S, M('#9a4a45'), step=3); s.box((-x, y + 3.76, -z), (x, y + 3.8, z), S, M('#d3d6d4'), step=4)
    for q, L in (('n', w), ('s', w), ('e', l), ('w', l)):
        brick(f[q], 0, L, y + .2, y + 3.3, '#dcdad4', .01, .7); G = out(f[q], .03)
        if q in 'sw': G.glaze(1., L - 1.6, y + .9, y + 2.4, 5, [1], '#2f3336', '#39434a'); lid(s, *[tuple(G.at(a, y + c, d)) for a, c, d in ((.4, 2.45, 1.1), (L - .4, 2.45, 1.1), (L - .4, 3.2, .05), (.4, 3.2, .05))], .06, '#a8303c', '#8a2430')
        else: sash(G, L * .4, L * .4 + 1.2, y + 1.1, y + 2.1)
    base(s, f, w, l, y, y - b)
def motel(s, w, l, F, y, b, up, low):
    """27.9km 오른쪽 숙박동. 검은 아래층, 층 사이의 검은 띠와 세로 띠, 모서리의 짙은 유리 계단탑과 옥상 난간"""
    x, z = w / 2, l / 2; n = int(F); h = y + 3.2 * n + .4; K = M('#2a2c2f'); f = block(s, -x, x, -z, z, b, h, S, P_(up), '#b3b0a7'); base(s, f, w, l, y, y - b)
    for q, L in (('n', w), ('s', w), ('e', l), ('w', l)):
        G = out(f[q], .03); G.rect(0, L, y + .4, y + 3.3, S, P_(low), .0, step=3); m = max(2, round(L / 4.2)); [G.glaze(L * (j + .5) / m - 1.4, L * (j + .5) / m + 1.4, y + .5, y + 2.7, 3, [1.7], '#3b4043', '#39434a') for j in range(m)]
        for v in range(1, n):
            G.slab(0, L, y + 3.2 * v + .15, y + 3.2 * v + .5, 0, .1, S, K)
            for j in range(m): a = L * (j + .5) / m; G.slab(a - 1.05, a + 1.05, y + 3.2 * v + 1.15, y + 3.2 * v + 2.6, 0, .06, S, K); out(f[q], .1).glaze(a - .85, a + .85, y + 3.2 * v + 1.3, y + 3.2 * v + 2.45, 2, [1], '#d9dcda', '#46545c')
        [G.slab(a, a + .3, y + 3.3, h, 0, .12, S, K) for a in (0, L - .3)]
    for a, c in (((-x, -z), (x, -z)), ((x, -z), (x, z)), ((x, z), (-x, z)), ((-x, z), (-x, -z))): [s.bar((a[0], h + v, a[1]), (c[0], h + v, c[1]), .07, .07, S, M('#a9b0b2')) for v in (.5, 1.)]
    g = block(s, x - 4.6, x + .35, z - 5., z + .35, b, h + 3., S, P_(up), '#b3b0a7'); [(out(g[q], .03).rect(.5, L - .5, y + .3, h + 2.2, S, K, .0, step=5), out(g[q], .06).glaze(1., L - 1., y + 3.6, h + 1.9, 2, [c * 3.2 for c in range(1, n)], '#3b4043', '#4b5b60')) for q, L in (('n', 4.95), ('e', 5.35))]
def motel4(s, w, l, F, y, b): motel(s, w, l, F, y, b, '#d9d9d3', '#3a3c3e')
def motel3(s, w, l, F, y, b): motel(s, w, l, F, y, b, '#8f5f4c', '#4a4c4e')
def fuel210(s, w, l, F, y, b):
    """21.01km 오른쪽의 문 닫은 주유소(참고 자료 2026-10). 붉은 띠를 두른 큰 지붕틀과 흰 기둥 넷, 녹슨 골판 지붕, 뒤쪽 사무동, 길 쪽의 회색 철판 가림막. 상표와 글자는 넣지 않는다"""
    x, z = w / 2, l / 2; h = y + F; s.box((-x, h, -z), (x, h + .85, z), S, M('#d3d5d3'), step=3); s.box((-x - .03, h + .3, -z - .03), (x + .03, h + .83, z + .03), S, M('#a8323c'), skip='tb', step=4); slope(s, [(-x, h + .87, z), (x, h + .87, z), (x, h + 1.15, 0), (-x, h + 1.15, 0)], '#8a6a58'); slope(s, [(x, h + .87, -z), (-x, h + .87, -z), (-x, h + 1.15, 0), (x, h + 1.15, 0)], '#7f6252')
    [s.box((p - .24, b, v - .24), (p + .24, h, v + .24), S, M('#cfd1cf'), step=4) for p in (-x + 2., x - 2.) for v in (-1.5, z - 1.8)]; f = block(s, -x + .3, x - .3, -z + .3, -z + 5., b, y + 3.3, S, P_('#b9bab6'), '#8f938f'); f['n'].glaze(1., 4.4, y + .2, y + 2.7, 3, [2.1], '#c9ccca', '#46555c'); f['n'].glaze(5.6, 8.6, y + .9, y + 2.4, 2, [1], '#c9ccca', '#46555c')
    s.box((-x + 1.2, b, z - .5), (x, y + 2.1, z - .4), S, M('#50555a'), step=4); [s.box((-x + 1.2 + .4 * j, y + .05, z - .4), (-x + 1.26 + .4 * j, y + 2.05, z - .37), S, M('#45494d'), step=5) for j in range(int((w - 1.2) / .4)) if s.fine]
def house210(s, w, l, F, y, b):
    """21.02km 오른쪽의 흰 단층집: 갈색 나무 틀을 두른 세모 벽과 짙은 지붕, 파란 틀 창(참고 자료 2026-10)"""
    x, z = w / 2, l / 2; h = y + F; K = '#5a4031'; f = block(s, -x + .4, x - .4, -z + .4, z - .4, b, h, S, P_('#c9c7c0')); r = 1.9; R.gable(s, -z, 0, z, -x, x, h - .08, h + r, '#4a4540', 'wave', ax='x', low='#5a4031')
    for k in (-1, 1):
        a = k * (x - .4); s.quad([(a, h, -z + .4), (a, h, z - .4), (a, h + r * .86, 0), (a, h + r * .86, 0)], (k, 0, 0), S, P_('#c9c7c0'), flat=True); o = a + k * .05
        s.bar((o, h - .05, -z + .3), (o, h - .05, z - .3), .1, .16, S, M(K)); s.bar((o, h, 0), (o, h + r * .84, 0), .1, .16, S, M(K)); [s.bar((o, h + .05, 0), (o, h + r * .45, v * z * .45), .1, .14, S, M(K)) for v in (-1, 1)]; [s.bar((a + k * .42, h - .1, v * z), (a + k * .42, h + r - .05, 0), .08, .2, S, M('#d6d6d1')) for v in (-1, 1)]
    for q, L in (('w', l - .8), ('e', l - .8), ('n', w - .8), ('s', w - .8)): F_ = out(f[q], .02); F_.rect(0, L, b, y + .35, S, P_('#6f675c'), .02); [F_.glaze(L * v - .7, L * v + .7, y + .95, y + 2.15, 2, [1], '#4f7fae', '#3f4a50') for v in (.26, .74)]
def house292(s, w, l, F, y, b):
    """29.29km 오른쪽 집(참고 자료 2026-10): 베이지와 갈색 돌을 섞어 쌓은 벽, 분홍빛 밑단, 짙은 박공지붕, 흰 틀 작은 창. 뒤쪽 벽의 창은 어림"""
    x, z = w / 2, l / 2; h = y + F; C = '#b7a692'; f = block(s, -x + .4, x - .4, -z + .4, z - .4, b, h, S, P_(C)); r = 1.9; R.gable(s, -x, 0, x, -z, z, h - .06, h + r, '#4d4541', 'wave', low='#5a4a40')
    for k in (-1, 1): a = k * (z - .4); s.quad([(-x + .4, h, a), (x - .4, h, a), (0, h + r * .93, a), (0, h + r * .93, a)], (0, 0, k), S, P_(C), flat=True); [s.bar((v * x, h - .06, k * z), (0, h + r, k * z), .1, .18, S, M('#6b5145')) for v in (-1, 1)]
    for i, (q, L) in enumerate((('w', l - .8), ('e', l - .8), ('n', w - .8), ('s', w - .8))):
        G = out(f[q], .02); W = [(L * v - .5, L * v + .5, y + 1.55, y + 2.6) for v in ((.22, .5, .8) if q in 'we' else (.5,))]; G.rect(0, L, b, y + .8, S, P_('#a8746c'), .03)
        s.fine and stones(G, 0, L, y + .85, h - .1, ['#d2c5b0', '#93806c', '#c0a98c', '#7f6f60', '#d9cfbf'], 292 + i, W, rh=.26, lo=.3, hi=.75, on=.62); [G.glaze(p, q_, u, v, 2, [1], '#dcdedb', G0) for p, q_, u, v in W]
def red320(s, w, l, F, y, b):
    """32.0km 왼쪽 식당: 짙은 벽돌 단층, 흰 틀 창, 앞 처마의 붉은 기와 띠, 뒤로 낮게 기운 태양광 지붕(참고 자료 2026-10). 글자는 넣지 않는다"""
    x, z = w / 2, l / 2; h = y + F; f = block(s, -x, x, -z, z, b, h, S, P_('#5c4038')); brick(f['n'], 0, w, y + .1, h, '#5c4038', .01, .9); G = out(f['n'], .03)
    [G.glaze(a, a + v, y + .9, y + 2.35, n, [1], '#dcdedb', G0) for a, v, n in ((1., 1.5, 2), (4.2, 2.6, 2), (11.6, 2.4, 2))]; door(G, 9., y + .05, '#d3d5d2', 1.4, 2.2)
    slope(s, [(-x - .5, h - .1, z + 1.1), (x + .5, h - .1, z + 1.1), (x + .5, h + .75, z - .1), (-x - .5, h + .75, z - .1)], '#b3262b'); s.box((-x - .5, h - .32, z + .2), (x + .5, h - .12, z + 1.1), S, M('#d6d6d1'), step=4); s.fine and [s.bar((-x + w * j / 40, h - .04, z + 1.08), (-x + w * j / 40, h + .8, z - .08), .06, .06, S, M('#96201f')) for j in range(41)]
    slope(s, [(-x, h + .7, z - .1), (x, h + .7, z - .1), (x, h + 1.5, -z - .3), (-x, h + 1.5, -z - .3)], '#3b4249'); [s.quad([(k * x, h, z), (k * x, h, -z), (k * x, h + 1.45, -z), (k * x, h + .65, z)], (k, 0, 0), S, P_('#5c4038'), flat=True) for k in (-1, 1)]
    s.fine and [s.quad([(-x + .8 + 2.3 * i, h + .8 + .055 * (1.6 + 2.2 * j), z - 1.6 - 2.2 * j), (-x + 2.9 + 2.3 * i, h + .8 + .055 * (1.6 + 2.2 * j), z - 1.6 - 2.2 * j), (-x + 2.9 + 2.3 * i, h + .8 + .055 * (3.6 + 2.2 * j), z - 3.6 - 2.2 * j), (-x + .8 + 2.3 * i, h + .8 + .055 * (3.6 + 2.2 * j), z - 3.6 - 2.2 * j)], (0, 1, .05), S, M('#23303c'), flat=True) for i in range(6) for j in range(5)]
ONLY = {'fuel210': fuel210, 'house210': house210, 'house292': house292, 'red320': red320, 'motel4': motel4, 'motel3': motel3, 'brick28b': brick28b, 'fan278': fan278, 'inn376': inn376, 'inn377': inn377, 'grow382': grow382, 'brick358': brick358, 'shop279': shop279}
LOTS = {'saejae-hills': (('rest156', rest156, 4, .1), ('fuel51', fuel51, 4, .1), ('mall51', mall51, 5, .1), ('tour51', tour51, 5, .1), ('round51', round51, 4, .1))}
