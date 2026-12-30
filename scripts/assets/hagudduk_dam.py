"""하굿둑의 수문탑, 수문, 다리 한 칸. 근거: 참고 자료 2025-11-05(낙동남로 양쪽 차로에서 5번 탑을 다섯 방향, 나머지 탑을 한두 방향), 참고 자료.
수문탑 1~10번은 모양과 크기가 같고 번호만 다르다. 11번은 전망대를 겸한 긴 탑으로 따로 만든다."""
import os
from hagudduk_kit import *
STEP = 52.09                                               # 탑 사이 거리(참고 자료에서 잰 값)
CREAM, WHITE_P, BLUE, MULL, SOFF, NUM, CABLE = C('#dcd8c0'), C('#eeeeea'), C('#1268b2'), C('#1a3f66'), C('#dcdcd8'), C('#26282b'), C('#23272b')

def lattice(s, A, Bp, Cp, n, c, lift=.02, w=.034):
    """세모 면에 세 방향 이음줄. 겉판이 세모꼴로 나뉘어 있다"""
    m = unit(cross(sub(Bp, A), sub(Cp, A))); q = lambda i, j: add(add(A, sc(sub(Bp, A), i / n)), sc(sub(Cp, A), j / n)); return [(q(i, 0), q(i, n - i)) for i in range(1, n)] + [(q(0, i), q(n - i, i)) for i in range(1, n)] + [(q(i, 0), q(0, i)) for i in range(1, n)], m
def strip(s, a, b, m, o, w, lift, mat, c):
    """면에서 lift 만큼 뜬 가는 띠"""
    if sum(p * q for p, q in zip(m, o)) < 0: m = sc(m, -1)
    d = unit(sub(b, a)); x = sc(cross(d, m), w / 2); k = sc(m, lift); s.face([add(sub(a, x), k), add(add(a, x), k), add(add(b, x), k), add(sub(b, x), k)], mat, c, out=m)
def slope(s, P0, E1, E2, cols, rows, out, tint, mull, wins=()):
    """비스듬한 유리 세모: P0 에서 E1(가로) E2(오르는 모서리). 창틀은 두 모서리와 나란하다"""
    m = unit(cross(sub(E1, P0), sub(E2, P0))); m = m if sum(p * q for p, q in zip(m, out)) > 0 else sc(m, -1); at = lambda a, b, k=0.: add(add(add(P0, sc(sub(E1, P0), a)), sc(sub(E2, P0), b)), sc(m, k))
    if s.lod == 2: s.face([P0, E1, E2], 'glass', tint, out=out, uv=[(0, 0), (1, 0), (0, 1), (0, 1)]); return
    for i in range(cols):
        for j in range(rows):
            a0, a1, b0, b1 = i / cols, (i + 1) / cols, j / rows, (j + 1) / rows; R = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
            if a0 + b0 >= 1 - 1e-6: continue
            if a1 + b1 > 1: R = [p for p in ((a0, b0), (min(a1, 1 - b0), b0), (a1, 1 - a1) if a1 + b0 < 1 else None, (1 - b1, b1) if a0 + b1 < 1 else None, (a0, min(b1, 1 - a0))) if p]
            k = 1 + .13 * math.sin(i * 2.7 + j * 4.1); T = [(p, q) for p, q in ((a * cols - i, b * rows - j) for a, b in R)]
            for q in range(1, len(R) - 1): s.face([at(*R[0]), at(*R[q]), at(*R[q + 1])], 'glass', mul(tint, k), out=out, uv=[T[0], T[q], T[q + 1], T[q + 1]])
    w, h = (.06, .05) if s.lod == 0 else (.08, .02)
    L = [(at(i / cols, 0, h / 2), at(i / cols, 1 - i / cols, h / 2)) for i in range(1, cols)] + [(at(0, j / rows, h / 2), at(1 - j / rows, j / rows, h / 2)) for j in range(1, rows)]
    for a, b in L:
        if s.lod == 0: s.beam(a, b, w, h, 'steel', mull)
        else: strip(s, a, b, m, out, w, 0, 'steel', mull)
    if s.lod == 0:
        for i, j in wins:                                   # 여는 창: 두 짝, 짙은 테
            a0, a1, b0, b1 = (i + .08) / cols, (i + .92) / cols, (j + .12) / rows, (j + .8) / rows; c = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
            for p, q in zip(c, c[1:] + c[:1]): s.beam(at(*p, .05), at(*q, .05), .09, .07, 'steel', C('#12273c'))
            s.beam(at((a0 + a1) / 2, b0, .05), at((a0 + a1) / 2, b1, .05), .07, .07, 'steel', C('#12273c'))

RW, RN = 7.6, 5.5                                           # 아래 고리의 반폭(둑 방향, 물 흐름 방향)
Y0, Y1 = 8.75, 9.55                                         # 흰 띠의 아래와 위
ROOF = {'SW': (-9.9, 6.9, 16.6), 'SE': (9.9, 7.6, 18.8), 'NE': (9.4, -8.1, 17.2), 'NW': (-10.4, -8.5, 18.8)}
def shaft(lod, num, s=None, u=0., f=1.):
    """흰 기둥: 남쪽 면 왼쪽에 번호, 오른쪽 움푹한 줄에 창 둘과 문. 동서 면은 아래로 갈수록 벌어진다"""
    s = s or Kit(lod); T0, B0 = 2.75, 3.35; TN, TS = -3.1, 3.3; YT, YB = 7.3, -9.8
    at = lambda e, y: e * (T0 + (B0 - T0) * (YT - y) / (YT + 2) if y > -2 else B0); ys = [YT, 3.7, .1, -2.] if lod == 0 else [YT, -2.]
    s.poly([(u - 3.9, TN - 1.2), (u + 3.9, TN - 1.2), (u + 3.9, TS + .7), (u - 3.9, TS + .7)], -2., 'concrete', C('#a9a69c')); s.walls([(u - 3.9, TN - 1.2), (u + 3.9, TN - 1.2), (u + 3.9, TS + .7), (u - 3.9, TS + .7)], -12.5, -2., 'concrete', C('#8d8b84'), step=4)
    r0, r1 = -.9, .55                                       # 창이 든 우묵한 줄
    for a, b in zip(ys, ys[1:]):
        for e in (-1, 1): s.face([(u + at(e, a), TN, a), (u + at(e, a), TS, a), (u + at(e, b), TS, b), (u + at(e, b), TN, b)], 'paint', WHITE_P, out=(e, 0, 0), flat=lod > 0)
        s.face([(u + at(-1, a), TN, a), (u + at(1, a), TN, a), (u + at(1, b), TN, b), (u + at(-1, b), TN, b)], 'paint', WHITE_P, out=(0, -1, 0), flat=lod > 0)
        if lod: s.face([(u + at(-1, a), TS, a), (u + at(1, a), TS, a), (u + at(1, b), TS, b), (u + at(-1, b), TS, b)], 'paint', WHITE_P, out=(0, 1, 0)); continue
        s.face([(u + at(-1, a), TS, a), (u + r0, TS, a), (u + r0, TS, b), (u + at(-1, b), TS, b)], 'paint', WHITE_P, out=(0, 1, 0), flat=False); s.face([(u + r1, TS, a), (u + at(1, a), TS, a), (u + at(1, b), TS, b), (u + r1, TS, b)], 'paint', WHITE_P, out=(0, 1, 0), flat=False)
        s.face([(u + r0, TS - .22, a), (u + r1, TS - .22, a), (u + r1, TS - .22, b), (u + r0, TS - .22, b)], 'paint', mul(WHITE_P, .96), out=(0, 1, 0), flat=False)
        for x, e in ((r0, 1), (r1, -1)): s.face([(u + x, TS - .22, a), (u + x, TS, a), (u + x, TS, b), (u + x, TS - .22, b)], 'paint', WHITE_P, out=(e, 0, 0))
    W = ((5.75, 7.2), (3.1, 4.85)); dk = C('#23282d')
    if lod < 2:
        z = TS - (.21 if lod == 0 else -.01)
        for a, b in W:
            s.face([(u + r0 + .1, z, a), (u + r1 - .1, z, a), (u + r1 - .1, z, b), (u + r0 + .1, z, b)], 'glass', dk, out=(0, 1, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
            if lod == 0:
                for p, q in (((r0 + .1, a), (r1 - .1, a)), ((r1 - .1, a), (r1 - .1, b)), ((r0 + .1, b), (r1 - .1, b)), ((r0 + .1, a), (r0 + .1, b))): s.beam((u + p[0], z, p[1]), (u + q[0], z, q[1]), .07, .07, 'steel', C('#4a4f54'))
        s.face([(u + r0 + .12, z, -.1), (u + r1 - .2, z, -.1), (u + r1 - .2, z, 2.3), (u + r0 + .12, z, 2.3)], 'steel', C('#dfe3e4'), out=(0, 1, 0))
        if lod == 0:
            for y in (3.7, .1, -1.6): [s.face([(u + at(e, y) + e * .008, TN, y - .02), (u + at(e, y) + e * .008, TS, y - .02), (u + at(e, y) + e * .008, TS, y + .02), (u + at(e, y) + e * .008, TN, y + .02)], 'paint', C('#8f908c'), out=(e, 0, 0)) for e in (-1, 1)]; s.face([(u + at(-1, y), TS + .008, y - .02), (u + r0, TS + .008, y - .02), (u + r0, TS + .008, y + .02), (u + at(-1, y), TS + .008, y + .02)], 'paint', C('#8f908c'), out=(0, 1, 0))
            s.tube((u + r1 - .35, z + .06, 1.), (u + r1 - .35, z + .06, 1.3), .02, 6, tint=C('#555b60'))
    if num:
        wd = .5 if len(num) == 1 else .85
        s.text(num, (u - 1.72 - wd / 2, TS + .012, 4.9), (1, 0, 0), (0, 0, 1), 1.02, tint=NUM)
        if lod < 2: s.text(num, (u + at(-1, 5.4) - .03, .2 - wd / 2, 4.9), (0, 1, 0), (0, 0, 1), 1.02, tint=NUM); s.text(num, (u + at(1, 5.4) + .03, .2 + wd / 2, 4.9), (0, -1, 0), (0, 0, 1), 1.02, tint=NUM)
    return s
def cables(s, u, w0, w1, y):
    """문을 달아 올리는 검은 쇠줄 넉 줄과 천장의 어두운 틈"""
    s.face([(u - .32, w0 - .4, y - .02), (u + .32, w0 - .4, y - .02), (u + .32, w1 + .4, y - .02), (u - .32, w1 + .4, y - .02)], 'steel', C('#2c2f31'), out=(0, 0, -1))
    if s.lod == 2: return
    for i in range(4): w = w0 + (w1 - w0) * i / 3; (s.tube((u, w, y), (u, w, -6.6), .035, 5, 'steel', CABLE) if s.lod == 0 else s.beam((u, w, y), (u, w, -6.6), .06, .06, 'steel', CABLE))
def tower(lod):
    """번호를 뺀 수문탑. 모서리의 자리는 참고 자료 네 장(남서, 남동, 남쪽 둘)으로 풀었고 남은 오차는 몇 px 다. 북쪽 면은 참고 자료에 없어 남쪽과 같은 짜임으로 본 어림이다"""
    s = Kit(lod); Rb = {'SW': (-RW, RN), 'SE': (RW, RN), 'NE': (RW, -RN), 'NW': (-RW, -RN)}; ring = lambda k: [(-RW - k, RN + k), (RW + k, RN + k), (RW + k, -RN - k), (-RW - k, -RN - k)]
    b = {k: (*v, Y1 + .02) for k, v in Rb.items()}; r = ROOF; G = (0, 0, 0)
    # 네 면: (유리의 직각 모서리, 유리의 먼 끝, 지붕 낮은 모서리, 지붕 높은 모서리, 바깥)
    for a, e, hi, o, cols, rows, wins in (('SW', 'SE', 'SE', (0, 1, 0), 13, 5, ((1, 2), (4, 2))), ('SW', 'NW', 'NW', (-1, 0, 0), 9, 5, ((1, 2), (3, 2))), ('NE', 'NW', 'NW', (0, -1, 0), 13, 5, ((1, 2), (4, 2))), ('NE', 'SE', 'SE', (1, 0, 0), 9, 5, ((1, 2), (3, 2)))):
        slope(s, b[a], b[e], r[a], cols if lod == 0 else cols // 2 + 1, rows if lod == 0 else 3, o, BLUE, MULL, wins)
        s.face([r[a], b[e], r[hi]], 'clad', CREAM, out=o, flat=True)
        if lod < 2:
            L, m = lattice(s, r[a], b[e], r[hi], 11 if lod == 0 else 6, None)
            for p, q in L: strip(s, p, q, m, o, .03 if lod == 0 else .045, .008 if lod == 0 else .02, 'clad', C('#a8a592') if lod == 0 else C('#bab7a3'))
            for p, q in ((r[a], b[e]), (b[e], r[hi])): s.beam(p, q, .16, .1, 'steel', C('#e8e6da'))
    cen = (0, .1, 18.0); K = ['SW', 'SE', 'NE', 'NW']; pc = C('#c9cac6')
    for i in range(4): s.face([r[K[i]], r[K[(i + 1) % 4]], cen], 'concrete', pc, flat=lod > 0)
    if lod < 2:                                             # 지붕 둘레 턱과 가운데 채광창
        for i in range(4): s.beam(r[K[i]], r[K[(i + 1) % 4]], .22, .24, 'steel', C('#e4e3da'))
        for e in ((-1.9, -1.9), (1.9, -1.9), (1.9, 1.9), (-1.9, 1.9)): f = {(-1.9, -1.9): (1.9, -1.9), (1.9, -1.9): (1.9, 1.9), (1.9, 1.9): (-1.9, 1.9), (-1.9, 1.9): (-1.9, -1.9)}[e]; s.face([(*e, 18.1), (*f, 18.1), (0, 0, 19.3)], 'glass', C('#2b3946'), out=(e[0] + f[0], e[1] + f[1], 2), uv=[(0, 0), (1, 0), (.5, 1), (.5, 1)])
    # 흰 띠와 배처럼 좁아지는 바닥
    B0, B1 = ring(.12), ring(.18); s.hull(B0, Y0, B1, Y1, 'paint', WHITE_P, flat=lod > 0); s.poly(B1, Y1, 'paint', WHITE_P)
    low = [(-4.9, 3.9), (4.9, 3.9), (4.9, -3.9), (-4.9, -3.9)]; s.hull(low, 7.3, B0, Y0, 'clad', SOFF, flat=lod > 0); s.poly(low, 7.3, 'clad', SOFF, -1)
    for e in (-1, 1): cables(s, e * 3.9, -1.9, 1.7, 7.3)
    shaft(lod, '', s)
    if lod < 2:                                             # 길에서 탑으로 건너가는 콘크리트 발판과 난간
        s.cbox(-3.2, 1.6, 3.3, 8.75, -.55, -.12, 'concrete', C('#b7b5ac'), .04, bottom=True)
        for u in (-3.1, 1.5):
            s.beam((u, 3.4, .95), (u, 8.7, .95), .05, .05, 'steel', WHITE_P); s.beam((u, 3.4, .02), (u, 8.7, .02), .04, .04, 'steel', WHITE_P)
            for i in range(28 if lod == 0 else 7): w = 3.5 + 5.1 * i / (27 if lod == 0 else 6); s.beam((u, w, 0), (u, w, .95), .03, .03, 'steel', C('#3d7fb4') if .8 < w % 2.4 else WHITE_P)
    return s
FONT = next((f for f in (os.path.expanduser('~/Library/Fonts/IBMPlexSansKR-SemiBold.ttf'), '/System/Library/Fonts/AppleSDGothicNeo.ttc') if os.path.exists(f)), None)
def number(k):
    s = Kit(1); wd = .5 if k < 10 else .9
    s.text(str(k), (-1.85 - wd / 2, 3.33, 4.9), (1, 0, 0), (0, 0, 1), 1.15, tint=NUM, font=FONT); e = 2.75 + .6 * 1.9 / 9.3
    s.text(str(k), (-e - .06, 2.45 - wd / 2, 4.9), (0, 1, 0), (0, 0, 1), 1.15, tint=NUM, font=FONT); s.text(str(k), (e + .06, 2.45 + wd / 2, 4.9), (0, -1, 0), (0, 0, 1), 1.15, tint=NUM, font=FONT); return s


# ---------------------------------------------------------------- 11번 전망대
def clipped(poly, a, b):
    """선 a-b 를 볼록한 다각형 안쪽만 남긴다(2차원)"""
    t0, t1 = 0., 1.; d = (b[0] - a[0], b[1] - a[1]); ar = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]; n = (p[1] - q[1], q[0] - p[0]); n = n if ar > 0 else (-n[0], -n[1]); f = n[0] * (a[0] - p[0]) + n[1] * (a[1] - p[1]); g = n[0] * d[0] + n[1] * d[1]
        if abs(g) < 1e-9:
            if f < 0: return None
        elif g > 0: t0 = max(t0, -f / g)
        else: t1 = min(t1, -f / g)
    return ((a[0] + d[0] * t0, a[1] + d[1] * t0), (a[0] + d[0] * t1, a[1] + d[1] * t1)) if t1 - t0 > .01 else None
def hall(lod):
    """11번 전망대. 자리는 참고 자료(지붕 34×13.6m), 높이와 갈라지는 선은 참고 자료 두 장에서 잰 값. 북쪽 면은 남쪽과 같다고 본 어림이다. 회사 이름과 표식은 만들지 않는다"""
    s = Kit(lod); GL = C('#1470b8'); X = -312.6; W_ = lambda y, e: (6.3 - (18.5 - y) * .16) if e > 0 else -(7.2 - (18.5 - y) * .16); top, up, kn, lo = 19.4, 15.9, 12.9, 8.1
    U = lambda u: u - X
    A, Z, E1, E2, B_, Wl, K = (-339.4, 19.6), (-304.6, 17.6), (-301.8, 10.2), (-302.8, lo), (-329.4, lo), (-337.2, 15.9), (-308., 12.9)
    for e in (1, -1):
        P = lambda q, k=0.: (U(q[0]), W_(q[1], e) + e * k, q[1]); o = (0, e, 0)
        for R in ((A, Z, K, Wl), (Z, E1, K), (E1, E2, K)):
            s.face([P(q) for q in R], 'clad', C('#efe9cc'), out=o, flat=lod > 0, step=3)
        G_ = [Wl, K, E2, B_]; u0, y0 = -338., lo; uvq = lambda q: ((q[0] - u0) / 1.5, (q[1] - y0) / 1.5)
        for R in ((Wl, K, B_), (K, E2, B_)): s.face([P(q) for q in R], 'glass', GL, out=o, uv=[uvq(q) for q in (*R, R[-1])])
        if lod < 2:
            for q in range(-6, 46, 1 if lod == 0 else 3):   # 비스듬히 놓인 유리판의 이음
                a = (u0 + q * 1.35, y0 - 2); 
                for d in ((9., 11.), (-13., 11.)):
                    c = clipped(G_, (a[0], a[1]), (a[0] + d[0], a[1] + d[1]))
                    if c: strip(s, P(c[0], .02), P(c[1], .02), o, o, .05 if lod == 0 else .08, .02, 'steel', MULL)
            for a, b in ((Wl, K), (K, E2), (B_, E2), (B_, Wl)): s.beam(P(a, .02), P(b, .02), .18, .1, 'steel', C('#f0efe6'))
            L = [((A[0] + (Z[0] - A[0]) * i / 12, A[1] + (Z[1] - A[1]) * i / 12), (Wl[0] + (K[0] - Wl[0]) * i / 12, Wl[1] + (K[1] - Wl[1]) * i / 12)) for i in range(1, 12)]
            if lod == 0: [strip(s, P(a), P(b), o, o, .03, .01, 'clad', C('#b5af94')) for a, b in L]
            for u in (-331.9, -330.2, -328.5, -325.):       # 둥근 창 넷
                c = (U(u), W_(18.1, e) + e * .02, 18.1); n = 20 if lod == 0 else 8; R = [add(c, (.52 * math.cos(i * math.tau / n), 0, .52 * math.sin(i * math.tau / n))) for i in range(n)]
                [s.face([R[0], R[i], R[i + 1]], 'glass', C('#4b7ea0'), out=o) for i in range(1, n - 1)]; s.pipe([add(q, (0, e * .02, 0)) for q in R + R[:1]], .07, 5 if lod == 0 else 3, tint=C('#e9e6d8'))
    P = lambda q, e: (U(q[0]), W_(q[1], e), q[1])
    s.face([P(A, 1), P(Z, 1), P(Z, -1), P(A, -1)], 'concrete', C('#8d8a84'), flat=lod > 0, step=4); s.face([P(B_, 1), P(E2, 1), P(E2, -1), P(B_, -1)], 'paint', SOFF, out=(0, 0, -1), flat=lod > 0, step=3)
    # 서쪽 끝: 유리. 동쪽 끝: 크림색 테두리 안의 유리 띠
    for a, b, o, m in ((A, Wl, (-1, 0, .2), 'clad'), (Wl, B_, (-1, 0, -.6), 'glass'), (Z, E1, (1, 0, .2), 'glass'), (E1, E2, (1, 0, -.3), 'glass')):
        n = 12 if lod == 0 else 4
        if m == 'clad': s.face([P(a, 1), P(b, 1), P(b, -1), P(a, -1)], 'clad', C('#efe9cc'), out=o); continue
        for i in range(n):
            q = lambda t, r: lerp(lerp(P(a, 1), P(a, -1), t), lerp(P(b, 1), P(b, -1), t), r)
            for j in range(3): s.face([q(i / n, j / 3), q((i + 1) / n, j / 3), q((i + 1) / n, (j + 1) / 3), q(i / n, (j + 1) / 3)], 'glass', mul(GL, .8 + .1 * ((i * 3 + j) % 3)), out=o, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
            if lod < 2 and i: s.beam(q(i / n, 0), q(i / n, 1), .07, .07, 'steel', MULL)
        if lod < 2: [s.beam(q(0, j / 3), q(1, j / 3), .07, .07, 'steel', MULL) for j in range(4)]
    if lod < 2:                                             # 지붕: 둘레 턱, 난간, 유리 칸, 관
        R = [P(A, 1), P(Z, 1), P(Z, -1), P(A, -1)]; [s.beam(a, b, .3, .4, 'clad', C('#f1ecd4')) for a, b in zip(R, R[1:] + R[:1])]
        r = [(U(-324), 5.4), (U(-305.4), 5.4), (U(-305.4), -6.4), (U(-324), -6.4)]; yy = lambda u: 19.6 - 2. * (u + X + 339.4) / 34.8
        for (a, b) in zip(r, r[1:]):
            for h in (.5, 1.05): s.beam((*a, yy(a[0]) + h), (*b, yy(b[0]) + h), .05, .05, 'steel', C('#d8dadb'))
            n = max(2, int(math.dist(a, b) / 1.6)); [s.beam((*lerp(a, b, i / n), yy(lerp(a, b, i / n)[0])), (*lerp(a, b, i / n), yy(lerp(a, b, i / n)[0]) + 1.05), .05, .05, 'steel', C('#d8dadb')) for i in range(n + 1)]
        s.cbox(U(-326), U(-318.5), -5.4, 5., 17.6, 21.2, 'glass', C('#3f77a4'), 0, top='clad'); [s.cbox(U(u), U(u + .9), w, w + 2.6, 17.4, 19.2, 'clad', WHITE_P) for u, w in ((-315.8, -4.4), (-315.8, 1.2))]
    # 유리 계단탑과 그 뒤의 회색 몸체, 흰 기둥
    s.cbox(U(-325.6), U(-316.9), -4.6, 2.7, -.6, lo, 'clad', C('#b4b4b1'), 0); a, b, w = U(-322.5), U(-317.6), 3.9
    GC = C('#2f7fae')
    for f, (p, q), o in (((5, 6), ((a, w), (b, w)), (0, 1, 0)), ((3, 6), ((a, 2.7), (a, w)), (-1, 0, 0)), ((3, 6), ((b, 2.7), (b, w)), (1, 0, 0))):
        n, m = f if lod == 0 else (2, 2)
        for i in range(n):
            for j in range(m): c = [(*lerp(p, q, k / n), -.1 + (lo + .1) * h / m) for k, h in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; s.face(c, 'glass', mul(GC, .85 + .1 * ((i + 2 * j) % 3)), out=o, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        if lod < 2:
            [s.beam((*lerp(p, q, i / n), -.1), (*lerp(p, q, i / n), lo), .08, .08, 'steel', C('#55788f')) for i in range(n + 1)]; [s.beam((*p, -.1 + (lo + .1) * j / m), (*q, -.1 + (lo + .1) * j / m), .06, .06, 'steel', C('#55788f')) for j in range(m + 1)]
    if lod < 2: s.cbox(U(-321.4), U(-318.7), 3.9, 5.2, 2.35, 2.5, 'clad', WHITE_P, .02, bottom=True); s.face([(U(-321.), 3.96, -.1), (U(-319.2), 3.96, -.1), (U(-319.2), 3.96, 2.3), (U(-321.), 3.96, 2.3)], 'glass', C('#1d3140'), out=(0, 1, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    shaft(lod, '11', s, U(-311.5)); cables(s, U(-306.6), -1.9, 1.7, lo)
    return s


# ---------------------------------------------------------------- 다리 한 칸(탑 한가운데에서 동쪽 탑 한가운데까지)
ASPH, YEL, GUIDE, LINE, RED, GREEN, CONC, PIPE = C('#e6e6e4'), C('#d9a32c'), C('#4fa6da'), C('#ecebe6'), WHITE, C('#8f998a'), C('#c2bfb4'), C('#dcdad2')
def flat(s, u0, u1, w0, w1, y, mat, c, step=6): s.face([(u0, w0, y), (u1, w0, y), (u1, w1, y), (u0, w1, y)], mat, c, flat=s.lod > 0, step=step)
def scallop(u, h):
    """난간 무늬: 아래에서 솟은 짙은 파랑 반원과 위에서 내려온 반원이 엇갈리고 그 사이로 흰 물결이 지난다"""
    p = STEP / 10; u -= .6; a = (u + p / 2) % p - p / 2; b = u % p - p / 2
    return 0 if (a / 1.62) ** 2 + ((h - .1) / .66) ** 2 < 1 else 1 if (b / 1.62) ** 2 + ((h - 1.14) / .58) ** 2 < 1 else 2
TONE = [C('#4a87bd'), C('#5b98cb'), C('#eef0f0')]
def barrail(s, u0, u1, w, wave, h=1.18, gap=.135, side=1):
    """세로살 난간. 살마다 칠한 높이가 달라 멀리서 물결무늬로 보인다. 겉(찻길 쪽)에만 칠했다"""
    n = max(1, round((u1 - u0) / (gap * (1 if s.lod == 0 else 2 if s.lod == 1 else 6)))); t = (.05, .034) if s.lod == 0 else (.1, .03) if s.lod == 1 else (.42, 0); y0, y1 = .12, h - .04
    for i in range(n):
        u = u0 + (u1 - u0) * (i + .5) / n; m = 24; cut, last = [(y0, scallop(u, .001 + y0) if wave else 2)], None
        for k in range(1, m):
            y = y0 + (y1 - y0) * k / m; c = scallop(u, y) if wave else 2
            if c != cut[-1][1]: cut.append((y, c))
        cut.append((y1, 2))
        for (a, c), (b, _) in zip(cut, cut[1:]):
            x0, x1 = u - t[0] / 2, u + t[0] / 2; s.face([(x0, w + t[1] / 2, a), (x1, w + t[1] / 2, a), (x1, w + t[1] / 2, b), (x0, w + t[1] / 2, b)], 'steel', TONE[c], out=(0, 1, 0)); s.face([(x0, w - t[1] / 2, a), (x1, w - t[1] / 2, a), (x1, w - t[1] / 2, b), (x0, w - t[1] / 2, b)], 'steel', TONE[c], out=(0, -1, 0))
            if s.lod == 0: [s.face([(x, w - t[1] / 2, a), (x, w + t[1] / 2, a), (x, w + t[1] / 2, b), (x, w - t[1] / 2, b)], 'steel', TONE[c], out=(x - u, 0, 0)) for x in (x0, x1)]
    c = C('#e9ebea')
    if s.lod == 0: s.tube((u0, w, h), (u1, w, h), .038, 8, tint=c); s.beam((u0, w, .1), (u1, w, .1), .05, .05, 'steel', c)
    else: s.beam((u0, w, h), (u1, w, h), .08, .07, 'steel', c)
    if s.lod < 2:
        for i in range(round((u1 - u0) / 2.17) + 1):
            u = u0 + (u1 - u0) * i / round((u1 - u0) / 2.17); s.beam((u, w - side * .05, -.02), (u, w - side * .05, h), .07, .07, 'steel', c)
            if s.lod == 0: s.cbox(u - .08, u + .08, w - side * .05 - .08, w - side * .05 + .08, -.02, .02, 'steel', c, .005)
def guard(s, u0, u1, w, side, base=0., two=((.40, .062), (.72, .075)), c=PIPE):
    """관 두 줄 가드레일. side 는 관이 붙은 쪽(찻길)"""
    for y, r in two:
        if s.lod == 0: s.tube((u0, w + side * .12, base + y), (u1, w + side * .12, base + y), r, 9, tint=c)
        else: s.beam((u0, w + side * .12, base + y), (u1, w + side * .12, base + y), r * 1.9, r * 1.9, 'steel', c)
    n = round((u1 - u0) / 2.6)
    if s.lod < 2:
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n
            if s.lod: s.beam((u, w, base), (u, w, base + .74), .1, .14, 'steel', c); continue
            for x in (-.055, .055): s.beam((u + x, w - .06 * side, base), (u + x, w - .02 * side, base + .8), .014, .15, 'steel', mul(c, .92))
            s.beam((u, w - .05 * side, base), (u, w - .02 * side, base + .8), .1, .02, 'steel', mul(c, .85)); s.cbox(u - .13, u + .13, w - .14, w + .1, base, base + .025, 'steel', mul(c, .8), .008); [s.tube((u + x, w + y, base + .02), (u + x, w + y, base + .055), .016, 6, tint=C('#8a8078'), caps=True) for x in (-.09, .09) for y in (-.1, .06)]
def dashes(s, w, y=.012, gap=6.3, on=3.1, c=LINE, k=.13, off=0.):
    u = off
    while u + on < STEP - 1.9: flat(s, u, u + on, w - k / 2, w + k / 2, y, 'steel', c); u += gap
def joint(s, u, w0, w1, wide=.62):
    flat(s, u - wide, u + wide, w0, w1, .008, 'concrete', C('#dcd2bb'), 3); flat(s, u - .13, u + .13, w0, w1, .012, 'steel', C('#3b302b'))
    if s.lod == 0:                                          # 톱니처럼 맞물린 쇠판
        n = round((w1 - w0) / .16)
        for i in range(n): w = w0 + (w1 - w0) * (i + .5) / n; e = 1 if i % 2 else -1; s.face([(u + e * .12, w - .05, .018), (u + e * .12, w + .05, .018), (u - e * .05, w + .012, .018), (u - e * .05, w - .012, .018)], 'steel', C('#7a5d4c'))
E0, N0, N1 = STEP - 1.1, 8.95, 12.05                         # 이음 자리, 북쪽 난간, 가드레일
def way(lod):
    """바퀴가 닿는 자전거길 바닥: 붉은 자전거길, 흰 줄, 푸른 기 도는 회색 보행로"""
    s = Kit(lod); a, b = 0., STEP; flat(s, a, b, 8.8, 9.15, 0, 'concrete', CONC); flat(s, a, b, 9.15, 10.6, 0, 'redpave', RED, 3); flat(s, a, b, 10.6, 10.74, .004, 'steel', C('#e6dfc4')); flat(s, a, b, 10.74, 11.75, 0, 'asphalt', C('#c3cdbd'), 3); flat(s, a, b, 11.75, 12.3, 0, 'concrete', CONC)
    if lod < 2: joint(s, E0, 8.95, 12.2, .18)
    return s
def bay(lod):
    s = Kit(lod); a, b = 0., STEP; F = lod < 2
    barrail(s, a, b, N0, True); 
    s.cbox(a, b, 8.62, 9.1, -.5, .085, 'concrete', CONC, .03, step=6)
    # 가드레일이 선 낮은 턱과 찻길
    s.cbox(a, b, 12.05, 12.62, -.2, .16, 'concrete', CONC, .04, step=6); guard(s, a, b, 12.3, 1, .16)
    flat(s, a, b, 12.62, 25.55, 0, 'asphalt', ASPH, 4); flat(s, a, b, 27.75, 39.05, 0, 'asphalt', ASPH, 4)
    if F:
        flat(s, a, b, 12.62, 12.95, .006, 'concrete', C('#a49d8f'))
    flat(s, a, b, 12.98, 13.12, .012, 'steel', YEL); flat(s, a, b, 16.03, 16.38, .013, 'steel', GUIDE)
    for w, o in ((18.95, 1.6), (22.3, 4.3)): dashes(s, w, off=o)
    flat(s, a, b, 25.2, 25.33, .012, 'steel', YEL); flat(s, a, b, 28., 28.13, .012, 'steel', YEL); dashes(s, 31.6, off=2.4); flat(s, a, b, 33.5, 33.64, .012, 'steel', LINE); flat(s, a, b, 36.85, 37.15, .013, 'steel', C('#6fc3cd')); flat(s, a, b, 38.7, 38.83, .012, 'steel', YEL)
    joint(s, E0, 12.62, 25.55); joint(s, E0, 27.75, 39.05, .3)
    # 가운데: 두 다리 사이의 붉은 갈색 벽과 난간
    BR = C('#8a5648')
    for w0, w1, e in ((25.55, 25.95, -1), (27.35, 27.75, 1)): s.cbox(a, b, w0, w1, -.5, .62, 'concrete', BR, .05, step=6); guard(s, a, b, (w0 + w1) / 2, e, .62, ((.18, .05), (.42, .06)))
    flat(s, a, b, 25.95, 27.35, .1, 'concrete', C('#5c5a4c')); 
    if lod == 0:
        q = random.Random(3)
        for i in range(30): u = q.uniform(1, b - 1); s.blob((u, q.uniform(26.2, 27.1), .1), (q.uniform(.2, .5), .25, q.uniform(.1, .32)), 'leaf', mul(C('#c9c892'), q.uniform(.8, 1.1)), i, .3, 7, 4)
        for i in range(16): u = q.uniform(2, b - 3); s.blob((u, q.choice((12.0, 12.66)), .0), (q.uniform(.12, .4), .1, q.uniform(.06, .2)), 'leaf', mul(C('#b9bd84'), q.uniform(.8, 1.1)), 90 + i, .35, 6, 3)
    # 남쪽: 가드레일, 붉은 자전거길, 보행로, 난간
    s.cbox(a, b, 39.05, 39.6, -.2, .16, 'concrete', CONC, .04, step=6); guard(s, a, b, 39.3, -1, .16); flat(s, a, b, 39.6, 41.35, 0, 'redpave', RED, 4); flat(s, a, b, 41.35, 41.48, .005, 'steel', C('#e6dfc4')); flat(s, a, b, 41.48, 42.95, 0, 'asphalt', C('#c3cdbd'), 4); s.cbox(a, b, 42.95, 43.42, -.5, .085, 'concrete', CONC, .03, step=6); barrail(s, a, b, 43.2, False, side=-1)
    # 밑: 바닥판과 들보
    G = C('#b0ada2'); s.face([(a, 8.62, -.5), (b, 8.62, -.5), (b, 43.42, -.5), (a, 43.42, -.5)], 'concrete', G, out=(0, 0, -1), flat=True)
    for w in (9.6, 13., 16.6, 20.2, 23.8, 29., 32.6, 36.2, 39.8, 42.4) if F else (9.6, 23.8, 42.4): s.walls([(a, w - .35), (b, w - .35), (b, w + .35), (a, w + .35)], -2.7, -.5, 'concrete', G, step=8, flat=lod > 0); s.face([(a, w - .35, -2.7), (b, w - .35, -2.7), (b, w + .35, -2.7), (a, w + .35, -2.7)], 'concrete', G, out=(0, 0, -1))
    # 교각: 물 흐름을 따라 길고 앞이 둥글다. 반쪽씩 두 칸이 이어진다
    n = 6 if lod == 0 else 3; R = [(-2.7, 45.), (2.7, 45.)] + [(2.7 * math.cos(t), -7. - 2.7 * math.sin(t)) for t in (math.pi * i / n for i in range(n + 1))]
    s.walls(R, -12.5, -3.4, 'concrete', C('#8f8c84'), step=5, flat=lod > 0); s.poly(R, -3.4, 'concrete', C('#a5a298')); 
    if F: s.cbox(-2.2, 2.2, 9., 43., -3.4, -2.7, 'concrete', C('#9b988f'), .06)
    # 수문: 가로 살이 촘촘한 짙은 강철 문과 받침 팔. 어두운 물가라 자세한 짜임은 어림이다
    D = C('#4a5557'); g0, g1 = 2.9, STEP - 2.9; s.cbox(g0, g1, -3.4, -2.2, -12., -5.3, 'steel', D, .05, step=8)
    for i in range(7 if lod == 0 else 3 if F else 0): y = -5.6 - i * (.62 if lod == 0 else 1.4); s.cbox(g0, g1, -3.75, -3.4, y - .12, y, 'steel', mul(D, 1.15), .02, bottom=True, step=8); s.cbox(g0, g1, -2.2, -1.8, y - .12, y, 'steel', mul(D, 1.15), .02, bottom=True, step=8)
    if F:
        for u in (17.4, 34.7):
            for e in (-1.6, 1.6): s.beam((u + e, -2.2, -5.9), (u + e * .6, 7.4, -10.8), .55, .6, 'steel', mul(D, .9)); s.beam((u + e, -2.2, -8.4), (u + e * .6, 7.4, -10.9), .45, .5, 'steel', mul(D, .9))
            s.cbox(u - 1.9, u + 1.9, 6.6, 8.4, -12.4, -10.2, 'concrete', C('#8f8c84'), .06)
        s.cbox(g0, g1, 6.2, 7.3, -4.75, -4.6, 'steel', C('#858f91'), .02, bottom=True, step=8)
        for h in (.5, 1.): [s.beam((g0, w, -4.6 + h), (g1, w, -4.6 + h), .04, .04, 'steel', C('#aab2b3')) for w in (6.2, 7.3)]
        for i in range(24 if lod == 0 else 9): [s.beam((g0 + (g1 - g0) * i / (23 if lod == 0 else 8), w, -4.6), (g0 + (g1 - g0) * i / (23 if lod == 0 else 8), w, -3.6), .04, .04, 'steel', C('#aab2b3')) for w in (6.2, 7.3)]
    return s
def lamp(lod):
    """가로등: 가늘어지는 은빛 기둥과 찻길로 뻗은 팔 하나. 높이는 참고 자료에서 약 11m"""
    s = Kit(lod); c = C('#d3d6d6'); n = 10 if lod == 0 else 5
    s.tube((0, 0, 0), (0, 0, 9.6), .11, n, tint=c, r1=.065); s.pipe([(0, 0, 9.6), (0, .22, 10.25), (0, .85, 10.75), (0, 2.5, 11.1)], .045, n - 2, tint=c)
    s.cbox(-.13, .13, 2.45, 3.2, 11.03, 11.15, 'steel', C('#5b6064'), .03, bottom=True)
    if lod == 0: s.cbox(-.2, .2, -.2, .2, -.02, .05, 'steel', c, .02); s.cbox(-.09, .09, -.135, -.1, .55, 1.0, 'steel', mul(c, .9), .01); [s.tube((x, y, .04), (x, y, .12), .02, 6, tint=C('#8a8078'), caps=True) for x in (-.15, .15) for y in (-.15, .15)]
    return s
def grit(lod):
    """노란 모래함"""
    s = Kit(lod); c = C('#e3b21e'); R0 = [(-.52, -.33), (.52, -.33), (.52, .33), (-.52, .33)]; R1 = [(-.6, -.4), (.6, -.4), (.6, .4), (-.6, .4)]
    s.hull(R0, .04, R1, .72, 'steel', c); s.cbox(-.63, .63, -.43, .43, .72, .8, 'steel', c, .02, bottom=True); s.hull([(-.6, -.4), (.6, -.4), (.6, .4), (-.6, .4)], .8, [(-.5, -.28), (.5, -.28), (.5, .1), (-.5, .1)], .97, 'steel', c); s.poly([(-.5, -.28), (.5, -.28), (.5, .1), (-.5, .1)], .97, 'steel', c)
    if lod == 0: [s.tube((x, .43, .76), (x, .47, .76), .05, 7, tint=C('#4a4a45'), caps=True) for x in (-.3, .3)]; s.face([(-.36, .392, .3), (.36, .392, .3), (.36, .418, .52), (-.36, .418, .52)], 'steel', C('#f1efe2'), out=(0, 1, 0))
    return s
