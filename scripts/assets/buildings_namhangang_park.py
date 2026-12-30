"""남한강 40.14~41.20km 개군레포츠공원의 건물과 시설. 바닥과 경기장 줄, 울타리, 조명탑, 나무는 노선 쪽 코드가 만든다.
자리는 남한강 원점 기준 세계 좌표 [x, z](m)로 2026-12 참고 자료에서 쟀다. 관람석 막 지붕의 기둥과 높이는 2015-07 참고 자료, 맨발길 비닐집과 정자, 체육관 벽은 공개된 사진을 눈으로 보고 모양만 따랐다. 글자와 상표는 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, at, block, out
from buildings_namhangang_lots import Shell, lid, seams
from buildings_saejae_mid import post
from roofs import cap, hipline, plane, tone
WT = '#e9ebea'
class Yard:
    """세계 좌표를 모형 좌표로 바꾼다. g 는 공원 땅이 노선보다 얼마나 낮은지"""
    def __init__(y, ox, oz, g): y.ox, y.oz, y.g = ox, oz, g
    def p(y, X, Z): return X - y.ox, y.oz - Z
    def span(y, A, C):
        """두 점 사이: 가운데와 길이, d 축의 방위"""
        (a, b), (c, d) = y.p(*A), y.p(*C); return (a + c) / 2, (b + d) / 2, math.dist((a, b), (c, d)), math.degrees(math.atan2(a - c, b - d))
def quad(s, P, tint, both=None):
    """점의 차례로 노멀을 셈해 위를 보게 놓는 면"""
    p, q = [[P[2][k] - P[0][k] for k in range(3)], [P[3][k] - P[1][k] for k in range(3)]]; n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; n = n if n[1] > 0 else [-c for c in n]
    s.quad(P, n, S, tint, flat=True); both and s.quad([(a, y - .03, d) for a, y, d in P], [-c for c in n], S, both, flat=True)
def stand(s, Y, A, C, w, bays, h, mast, side, big=False):
    """관람석 막 지붕. A→C 가 길이, side 는 경기장이 있는 쪽(+1 이면 x 가 큰 쪽). 뒤쪽 기둥이 지붕을 뚫고 올라가 당김줄로 앞을 든다"""
    e, n, L, g = Y.span(A, C)
    def go():
        G = Y.g; b = L / bays; U, V = (6, 5) if s.fine else (2, 2); W = P_(WT); i0 = len(s.p); rise = 1.1 if big else .9
        def pt(i, t, v): k = 4 * t * (1 - t); return (side * (v - .5) * w * (1 - .13 * k), G + h + rise * v + (.75 if big else .6) * k * (.6 + .4 * v) - .25 * (1 - (2 * v - 1) ** 2), -L / 2 + b * (i + t))
        for i in range(bays):
            for u in range(U):
                for v in range(V): quad(s, [pt(i, a / U, c / V) for a, c in ((u, v), (u + 1, v), (u + 1, v + 1), (u, v + 1))], W, tuple(c * .92 for c in W))
        s.pale = [*getattr(s, 'pale', ()), *range(i0, len(s.p))]
        K, r = '#d9dcdd', .42 if big else .27; x = side * w * -.22
        for i in range(bays + 1):
            d = -L / 2 + b * i; post(s, x, d, G - .5, G + mast, r, K); f, q = pt(i, 0, .97) if i < bays else pt(i - 1, 1, .97), pt(i, 0, .02) if i < bays else pt(i - 1, 1, .02); c = (x, G + h + rise * .28 - .25, d)
            s.bar(c, (f[0], f[1] - .12, d), .16, .22, S, M(K)); s.bar(c, (q[0], q[1] - .1, d), .16, .2, S, M(K)); s.bar((x, G + mast - .25, d), f, .06, .06, S, M(K)); s.bar((x, G + mast - .25, d), q, .06, .06, S, M(K)); s.bar((x, G + h - 1.1, d), ((x + f[0]) / 2, (c[1] + f[1]) / 2 - .15, d), .1, .1, S, M(K))
            s.box((x - .45, G - .3, d - .45), (x + .45, G + .12, d + .45), 'concrete', P_('#a9a8a2'))
        for v in (.02, .97): [s.bar(pt(i, t / U, v), pt(i, (t + 1) / U, v), .05, .05, S, M('#c5c9ca')) for i in range(bays) for t in range(U)]
        # 나무 디딤을 얹은 낮은 계단 좌석
        for j in range(3): a, c = sorted((side * (w * .5 - .4 - j * 1.05), side * (w * .5 - 1.45 - j * 1.05))); s.box((a, G - .3, -L / 2 + .4), (c, G + .28 + .27 * j, L / 2 - .4), 'concrete', P_('#b4b0a6'), step=4); s.box((a + .08, G + .28 + .27 * j, -L / 2 + .5), (c - .5, G + .34 + .27 * j, L / 2 - .5), S, M('#8a6547'), step=4)
        if big:  # 길 쪽 물결 난간
            X = -side * (w * .5 - .5); s.box((X - .12, G - .3, -L / 2 + .2), (X + .12, G + .22, L / 2 - .2), 'concrete', P_('#b4b3ac'), step=4); m = 9; [s.bar((X, G + .2, -L / 2 + .3 + (L - .6) * j / m), (X, G + 1.25, -L / 2 + .3 + (L - .6) * j / m), .06, .06, S, M('#b9bec0')) for j in range(m + 1)]
            N = 54 if s.fine else 9; [s.bar(*[(X, G + y0 + .13 * math.sin(k / N * L * .95 + y0 * 2), -L / 2 + .3 + (L - .6) * k / N) for k in (j, j + 1)], .035, .035, S, M('#b9bec0')) for y0 in (.42, .7, .98) for j in range(N)]; s.bar((X, G + 1.25, -L / 2 + .3), (X, G + 1.25, L / 2 - .3), .06, .06, S, M('#b9bec0'))
    at(s, e, n, g, go)
def vinyl(s, Y, line, w, h, tint, hoop, tall=.9, step=1.5, ends=True):
    """굽은 길을 따라가는 비닐집. line 은 가운데 줄의 세계 좌표"""
    Q = [Y.p(*q) for q in line]; G = Y.g; D = [0]; [D.append(D[-1] + math.dist(a, b)) for a, b in zip(Q, Q[1:])]; m = round(D[-1] / (step if s.fine else 6)); n = 10 if s.fine else 6; R = []
    def on(t):
        i = max(j for j in range(len(D) - 1) if D[j] <= t + 1e-6); k = (t - D[i]) / (D[i + 1] - D[i]); a, b = Q[i], Q[i + 1]; return [a[z] + (b[z] - a[z]) * k for z in (0, 1)]
    prof = [(-w / 2, -.2)] + [(-w / 2 * math.cos(math.pi * j / n), tall + (h - tall) * math.sin(math.pi * j / n)) for j in range(n + 1)] + [(w / 2, -.2)]
    for i in range(m + 1):
        t = D[-1] * i / m; a, b = on(max(0, t - 3)), on(min(D[-1], t + 3)); l = math.dist(a, b); ux, ud = (b[0] - a[0]) / l, (b[1] - a[1]) / l; c = on(t); R.append([(c[0] + ud * x, G + y, c[1] - ux * x) for x, y in prof])
    i0 = len(s.p); T = P_(tint)
    for A, B in zip(R, R[1:]):
        for j in range(len(prof) - 1):
            P = [A[j], A[j + 1], B[j + 1], B[j]]; x = (prof[j][0] + prof[j + 1][0]) / 2; mid = [(A[0][k] + A[-1][k]) / 2 for k in range(3)]; q = [sum(p[k] for p in P) / 4 - mid[k] for k in range(3)]; q[1] = max(0, q[1] - tall) if abs(x) < w / 2 - .01 else 0; s.quad(P, q, S, T if 0 < j < len(prof) - 2 else tuple(c * .93 for c in T), flat=True)
    for E, a, b in ((R[0], R[1], R[0]), (R[-1], R[-2], R[-1])) if ends else ():
        nn = [b[0][k] - a[0][k] for k in range(3)]; nn[1] = 0; c = [(E[0][k] + E[-1][k]) / 2 for k in range(3)]; [s.quad([E[j], E[j + 1], (E[j + 1][0], G - .2, E[j + 1][2]), (E[j][0], G - .2, E[j][2])], nn, S, tuple(c_ * .9 for c_ in T), flat=True) for j in range(len(prof) - 1)]; l = math.hypot(nn[0], nn[2]); o = (nn[0] / l * .04, nn[2] / l * .04); u = [(E[-1][k] - E[0][k]) / w for k in (0, 2)]
        z = lambda x, y, k=1.: (c[0] + u[0] * x + o[0] * k, G + y, c[2] + u[1] * x + o[1] * k); s.quad([z(-.9, 0), z(.9, 0), z(.9, 2.05), z(-.9, 2.05)], nn, S, M('#59646a'), flat=True); [s.bar(z(*p, 2), z(*q, 2), .06, .06, S, M(hoop)) for p, q in (((-.9, 0), (-.9, 2.1)), ((.9, 0), (.9, 2.1)), ((-.9, 2.1), (.9, 2.1)), ((-w / 2 + .1, tall), (w / 2 - .1, tall)), ((0, 2.1), (0, h)))]
    s.pale = [*getattr(s, 'pale', ()), *range(i0, len(s.p))]
    if s.fine:
        for A in R: [s.bar(A[j], A[j + 1], .06, .06, S, M(hoop)) for j in range(len(prof) - 1)]
    for j in (1, len(prof) // 2, len(prof) - 2): [s.bar(A[j], B[j], .05, .05, S, M(hoop)) for A, B in zip(R[::2 if s.fine else 1], R[2::2] if s.fine else R[1:])]
def hexhall(s, Y, X, Z, r):
    """육각 정자: 난간을 두른 높은 마루, 둥근 나무 기둥, 회색 기와 모임지붕"""
    e, n = Y.p(X, Z); G = Y.g
    def go():
        P = lambda k, q, y: (q * math.sin(math.radians(60 * k + 30)), y, q * math.cos(math.radians(60 * k + 30))); W = '#8a5a3a'; F = G + .75; E = F + 2.75
        for k in range(6):
            a, b = P(k, r, 0), P(k + 1, r, 0); mid = (a[0] + b[0], 0, a[2] + b[2]); post(s, a[0], a[2], G - .3, F, .3, '#a7a59e'); post(s, a[0], a[2], F, E, .24, W)
            s.quad([(0, F, 0), (0, F, 0), (b[0], F, b[2]), (a[0], F, a[2])], (0, 1, 0), S, M('#7d5a40'), flat=True); s.quad([(a[0], F - .22, a[2]), (b[0], F - .22, b[2]), (b[0], F, b[2]), (a[0], F, a[2])], mid, S, M('#6f4a32'), flat=True)
            up = lambda p, y: (p[0], y, p[2]); s.bar(up(a, E - .15), up(b, E - .15), .16, .3, S, M('#6f8a72')); s.bar(up(a, E - .5), up(b, E - .5), .1, .12, S, M(W))
            if k != 4: [s.bar(up(a, F + h), up(b, F + h), .08, .08, S, M(W)) for h in (.3, .62)]; s.fine and [s.bar(tuple(u + (v - u) * j / 7 for u, v in zip(up(a, F), up(b, F))), tuple(u + (v - u) * j / 7 for u, v in zip(up(a, F + .62), up(b, F + .62))), .04, .04, S, M(W)) for j in range(1, 7)]
            else: [s.box((min(a[0], b[0]) - .1 - .32 * j, G - .3, (a[2] + b[2]) / 2 - .6), (min(a[0], b[0]) + .25 - .32 * j, F - .18 - .19 * j, (a[2] + b[2]) / 2 + .6), S, M('#8a6547')) for j in range(3)] if abs(a[0] - b[0]) < .1 else None
            c, d = P(k, r + 1.05, E - .02), P(k + 1, r + 1.05, E - .02); t = (0, E + 1.95, 0); plane(s, c, d, t, t, tone('#6c6f6c', 'giwa'), 'giwa', (.18, .18), .1, None, '#6a4b38'); cap(s, hipline(c, t, .18, .1, s.fine), .12, .14, tone('#5f625f'), None)
        s.box((-.22, E + 1.9, -.22), (.22, E + 2.25, .22), 'concrete', P_('#77756f')); s.box((-.12, E + 2.25, -.12), (.12, E + 2.6, .12), 'concrete', P_('#77756f'))
    at(s, e, n, -21, go)
def lodge(s, Y, C, h, wall, roof, kind='mono', open_=None, tall=.6, base='concrete'):
    """네 귀 C(세계 좌표, 차례대로)로 놓는 작은 건물. open_ 은 벽 없이 트인 쪽"""
    Q = [Y.p(*c) for c in C]; e, n = sum(q[0] for q in Q) / 4, sum(q[1] for q in Q) / 4; a, b = Q[0], Q[1]; g = math.degrees(math.atan2(-(b[1] - a[1]), b[0] - a[0])); w, l = math.dist(Q[0], Q[1]), math.dist(Q[1], Q[2]); G = Y.g
    def go():
        x, z = w / 2, l / 2
        if open_ is None:
            f = block(s, -x, x, -z, z, G - .3, G + h, S, P_(wall))
            for k, L in (('s', w), ('n', w), ('e', l), ('w', l)):
                m = max(1, round(L / 3.4)); f[k].slab(-.02, L + .02, G - .3, G + .25, 0, .04, 'concrete', P_('#8b8984')); [H.opening(out(f[k], .03), L * (j + .5) / m - .55, L * (j + .5) / m + .55, G + (1.35 if h > 2.7 else 1.1), G + min(h - .4, 2.1), '#c9cccb', True, 2, False) for j in range(m) if (j + ord(k)) % 3 or m == 1]
            H.opening(out(f['s'], .035), w * .5 - .45, w * .5 + .45, G + .05, G + 2.05, '#6b6f70', True, 1, False)
        else:
            m = max(2, round(max(w, l) / 3.2)); long = l > w; [post(s, *((k * (x - .15), -z + .15 + (l - .3) * j / m) if long else (-x + .15 + (w - .3) * j / m, k * (z - .15))), G - .3, G + h, .11, '#8f9598') for j in range(m + 1) for k in (-1, 1)]; B = {'e': ((-x, -z), (-x + .06, z)), 'w': ((x - .06, -z), (x, z)), 's': ((-x, z - .06), (x, z)), 'n': ((-x, -z), (x, -z + .06))}[open_]; s.box((B[0][0], G - .2, B[0][1]), (B[1][0], G + h, B[1][1]), S, P_(wall), step=4)
            u = .35; s.box((-x + u, G + .4, -z + .5), (-x + u + .4, G + .48, z - .5), S, M('#a98a66'), step=4) if long else s.box((-x + .5, G + .4, z - u - .4), (x - .5, G + .48, z - u), S, M('#a98a66'), step=4)
        o = .4
        if kind == 'gable' and w > l:
            for k in (-1, 1): A = [(-x - o, G + h - .05, k * (z + o)), (x + o, G + h - .05, k * (z + o)), (x + o, G + h + tall, 0), (-x - o, G + h + tall, 0)]; lid(s, *A, .12, roof, '#4d5256')
            [s.quad([(k * x, G + h, -z), (k * x, G + h, z), (k * x, G + h + tall - .1, 0), (k * x, G + h + tall - .1, 0)], (k, 0, 0), S, P_(wall), flat=True) for k in (-1, 1)]
        elif kind == 'gable':
            for k in (-1, 1): A = [(k * (x + o), G + h - .05, -z - o), (k * (x + o), G + h - .05, z + o), (0, G + h + tall, z + o), (0, G + h + tall, -z - o)]; lid(s, *A, .12, roof, '#4d5256')
            [s.quad([(-x, G + h, k * z), (x, G + h, k * z), (0, G + h + tall - .1, k * z), (0, G + h + tall - .1, k * z)], (0, 0, k), S, P_(wall), flat=True) for k in (-1, 1)]
        elif kind == 'flat': s.box((-x - .15, G + h, -z - .15), (x + .15, G + h + .22, z + .15), S, M(roof), step=4)
        elif kind == 'slats': [s.bar((-x + (w) * j / 12, G + h, -z), (-x + w * j / 12, G + h, z), .08, .16, S, M(roof)) for j in range(13)]; [s.bar((-x, G + h - .12, k * (z - .3)), (x, G + h - .12, k * (z - .3)), .1, .14, S, M(roof)) for k in (-1, 1)]
        else:
            k = 1 if open_ in ('e', 'n', None) else -1
            A = [(-x - o, G + h, -z - o), (-x - o, G + h, z + o), (x + o, G + h + tall, z + o), (x + o, G + h + tall, -z - o)] if l > w else [(-x - o, G + h, -z - o), (x + o, G + h, -z - o), (x + o, G + h + tall, z + o), (-x - o, G + h + tall, z + o)]
            if k < 0: A = [(p[0], G + h + (tall if p[1] == G + h else 0), p[2]) for p in A]
            lid(s, *A, .12, roof, '#4d5256', '#9aa0a2'); s.fine and seams(s, *A, .7, '#%02x%02x%02x' % tuple(int(int(roof[i:i + 2], 16) * .82) for i in (1, 3, 5)))
    at(s, e, n, g, go)
def hall(s, Y, C, h, rise, wall, ridge=.5, roofs=(WT, WT), bands=0, vents=0):
    """큰 체육관: 골판 벽, 박공지붕. C 는 네 귀, 첫 변이 박공벽이고 용마루는 둘째 변과 나란하다"""
    Q = [Y.p(*c) for c in C]; e, n = sum(q[0] for q in Q) / 4, sum(q[1] for q in Q) / 4; a, b = Q[0], Q[1]; g = math.degrees(math.atan2(-(b[1] - a[1]), b[0] - a[0])); w, l = (math.dist(Q[0], Q[1]) + math.dist(Q[2], Q[3])) / 2, (math.dist(Q[1], Q[2]) + math.dist(Q[3], Q[0])) / 2; G = Y.g
    def go():
        x, z, r = w / 2, l / 2, -w / 2 + w * ridge; f = block(s, -x, x, -z, z, G - .3, G + h, S, P_(wall)); T = G + h + rise
        for k in (-1, 1): s.quad([(-x, G + h, k * z), (x, G + h, k * z), (r, T, k * z), (r, T, k * z)], (0, 0, k), S, P_(wall), step=3)
        for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
            f[q].slab(-.03, L + .03, G - .3, G + .9, 0, .08, 'concrete', P_('#8f8d87')); m = round(L / (.9 if s.fine else 3.)); [f[q].rect(L * j / m, L * j / m + .05, G + .9, G + h, S, P_(wall, .74), .02, flat=True) for j in range(1, m)]; F = out(f[q], .04); m = round(L / 5.2); [H.opening(F, L * (j + .5) / m - .9, L * (j + .5) / m + .9, G + 1.6, G + 2.9, '#d5d8d7', True, 3, False) for j in range(m) if (j + ord(q)) % 4]
            F.rect(L * .5 - 1.5, L * .5 + 1.5, G, G + 2.7, S, M('#5b646a'), .03, flat=True)
        A = [(-x - .4, G + h - .1, -z - .4), (-x - .4, G + h - .1, z + .4), (r, T + .1, z + .4), (r, T + .1, -z - .4)]; D = [(x + .4, G + h - .1, -z - .4), (x + .4, G + h - .1, z + .4), (r, T + .1, z + .4), (r, T + .1, -z - .4)]
        for q, c in ((A, roofs[0]), (D, roofs[1])): lid(s, *q, .18, c, '#aeb3b4'); s.fine and not bands and seams(s, *q, 1.1, '#cdd1d2' if c == WT else '#848b8f')
        if bands:
            for j in range(1, bands): d = -z + l * j / bands; [s.quad([(q[0][0], q[0][1] + .03, d - .4), (q[0][0], q[0][1] + .03, d + .4), (r, T + .13, d + .4), (r, T + .13, d - .4)], (-1 if q is A else 1, 3, 0), S, M('#9ba1a3'), flat=True) for q in (A, D)]
        for j in range(vents): d = -z + l * (j + .7) / (vents + .4); s.box((r - .45, T - .1, d - .45), (r + .45, T + .75, d + .45), S, M('#8b9194'))
    at(s, e, n, g, go)
def barrel(s, Y, C, h, low):
    """둥근 막 체육관: 흰 막, 마디마다 골"""
    Q = [Y.p(*c) for c in C]; e, n = sum(q[0] for q in Q) / 4, sum(q[1] for q in Q) / 4; a, b = Q[0], Q[1]; g = math.degrees(math.atan2(-(b[1] - a[1]), b[0] - a[0])); w, l = math.dist(Q[0], Q[1]), math.dist(Q[1], Q[2]); G = Y.g
    def go():
        m, k = (14, 24) if s.fine else (8, 6); i0 = len(s.p); W = P_('#e6e6e0')
        pt = lambda i, j: (-w / 2 * math.cos(math.pi * i / m) * (1 + .012 * abs(math.sin(math.pi * 6 * j / k))), G + low + (h - low) * math.sin(math.pi * i / m) ** .85 * (1 + .015 * abs(math.sin(math.pi * 6 * j / k))), -l / 2 + l * j / k)
        for i in range(m):
            for j in range(k): quad(s, [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], W)
            for j, q in ((0, -1), (k, 1)): A, B = pt(i, j), pt(i + 1, j); s.quad([A, B, (B[0], G - .2, B[2]), (A[0], G - .2, A[2])], (0, 0, q), S, W, flat=True)
        for x, q in ((-w / 2, -1), (w / 2, 1)): s.quad([(x, G - .2, -l / 2), (x, G - .2, l / 2), (x, G + low, l / 2), (x, G + low, -l / 2)], (q, 0, 0), S, W, step=3)
        s.pale = [*getattr(s, 'pale', ()), *range(i0, len(s.p))]
    at(s, e, n, g, go)
def westside(fine):
    """길 바로 옆: 맨발길을 덮은 긴 비닐집, 축구장 서쪽 관람석의 막 지붕 셋, 육각 정자"""
    s = Shell(fine); Y = Yard(19365, 11490, -.17)
    vinyl(s, Y, ((19341.6, 11445.2), (19354.4, 11480), (19362, 11500), (19369.6, 11518.6), (19378, 11536)), 4.1, 2.75, '#c6d0d0', '#8f999b')
    stand(s, Y, (19351, 11435), (19368.9, 11481), 6.4, 7, 3.9, 7.4, 1); stand(s, Y, (19368.9, 11482.3), (19376.2, 11501.6), 8.6, 3, 5., 9.2, 1, True); stand(s, Y, (19377.6, 11502), (19394, 11547.5), 6.3, 7, 3.9, 7.4, 1); hexhall(s, Y, 19341, 11412, 1.95); return s
def eastside(fine):
    """축구장 동쪽 관람석 막 지붕과 그 옆 화장실, 매점, 야구장 더그아웃"""
    s = Shell(fine); Y = Yard(19470, 11450, -.35); stand(s, Y, (19449.4, 11422.5), (19475.5, 11486.7), 4.9, 10, 3.6, 6.6, -1)
    lodge(s, Y, ((19476.5, 11459.8), (19482, 11457.6), (19478, 11448.5), (19472, 11450.8)), 3., '#a59c8d', '#4b545b', 'gable', tall=1.1); lodge(s, Y, ((19466.8, 11435.1), (19471, 11433.5), (19468, 11425.8), (19463.7, 11427.5)), 2.7, '#b9b4a8', '#8b9296', 'flat'); lodge(s, Y, ((19468.4, 11443), (19473.3, 11441), (19471, 11436.2), (19466.2, 11438)), 2.6, '#c9cbc8', '#e6e8e8', 'gable', tall=.9)
    lodge(s, Y, ((19496.6, 11522.8), (19499.4, 11521.7), (19495.4, 11511.3), (19492.6, 11512.4)), 2.6, '#8d9598', '#c39a8c', open_='e', tall=.4); lodge(s, Y, ((19503.2, 11539.3), (19506.2, 11538), (19503.1, 11530.6), (19500.4, 11531.8)), 2.6, '#8d9598', '#6d767b', open_='e', tall=.4)
    lodge(s, Y, ((19518.4, 11562.8), (19527.6, 11559.4), (19526.4, 11556.3), (19517.2, 11559.6)), 2.6, '#8d9598', '#737c81', open_='n', tall=.4); lodge(s, Y, ((19537.3, 11555.4), (19545, 11552.4), (19543.9, 11549.4), (19536, 11552.4)), 2.6, '#8d9598', '#737c81', open_='n', tall=.4); lodge(s, Y, ((19555.2, 11551.6), (19565.6, 11547.4), (19564.2, 11543.8), (19553.9, 11548)), 2.6, '#8d9598', '#d9dbd8', 'slats', open_='n'); return s
def middle(fine):
    """체육관 셋, 테니스장 그늘막, 맨발길 유리온실, 놀이터, 배 모양 조형물"""
    s = Shell(fine); Y = Yard(19510, 11620, -.14); G = Y.g
    barrel(s, Y, ((19504.8, 11595.9), (19498.2, 11578.6), (19478, 11586.6), (19484, 11602.9)), 8.2, 2.6); lodge(s, Y, ((19484.5, 11583.4), (19490.8, 11580.9), (19489.7, 11578.2), (19483.4, 11580.7)), 2.7, '#2f57a0', '#d9dcdc', 'flat')
    hall(s, Y, ((19531.8, 11629.6), (19521, 11606), (19492.6, 11618), (19502.3, 11641.4)), 6.4, 3.9, '#a7abad', .62, (WT, '#8d9396'), 0, 6)
    hall(s, Y, ((19527.6, 11696.2), (19555, 11686), (19537.6, 11641.6), (19510.4, 11652.4)), 7., 3.4, '#b3b8ba', .5, (WT, WT), 8, 7); lodge(s, Y, ((19514.4, 11660.4), (19518, 11651), (19512, 11649.5), (19507, 11655.4)), 4., '#c3c6c5', '#dfe2e2', 'flat')
    vinyl(s, Y, ((19411.5, 11594), (19457.6, 11576.2)), 5., 3.5, '#bccbd0', '#8f9da3', 1.7, 1.6)
    # 테니스장 둘레 그늘막
    lodge(s, Y, ((19439, 11671.8), (19443.2, 11670), (19437.6, 11656), (19433.4, 11657.6)), 2.7, '#7d868b', '#4b565e', open_='e', tall=.5); lodge(s, Y, ((19474.3, 11631.2), (19486, 11626.6), (19484, 11621.6), (19472, 11626.2)), 2.7, '#7d868b', '#59646c', open_='s', tall=.5); lodge(s, Y, ((19484, 11671.8), (19499.4, 11665.6), (19498, 11662), (19483, 11668)), 2.7, '#7d868b', '#59646c', open_='n', tall=.5); lodge(s, Y, ((19491, 11648), (19495.4, 11646.2), (19489.4, 11630.6), (19485, 11632.4)), 2.7, '#8a9296', '#2f7fd0', open_='w', tall=.5)
    lodge(s, Y, ((19456.8, 11604.4), (19460.6, 11602.9), (19458.2, 11594.4), (19454.4, 11595.8)), 2.5, '#d6d9d8', '#eceeed', 'flat')
    # 놀이터: 육각 나무 틀 둘과 갈색 원통 미끄럼틀, 주황 그네
    O, B = '#e39a2d', '#7a4e34'; e, n = Y.p(19552, 11607)
    def play():
        for x, top in ((-2.8, 1.5), (2.6, 1.7)):
            for d in (-1.1, 1.1): P = [(x + 1.7 * math.cos(math.pi * k / 3), G + top + .75 + 1.55 * math.sin(math.pi * k / 3), d) for k in range(6)]; [s.bar(a, b, .14, .14, S, M(O)) for a, b in zip(P, P[1:] + P[:1])]
            [s.bar((x + 1.7 * math.cos(math.pi * k / 3), G + top + .75 + 1.55 * math.sin(math.pi * k / 3), -1.1), (x + 1.7 * math.cos(math.pi * k / 3), G + top + .75 + 1.55 * math.sin(math.pi * k / 3), 1.1), .12, .12, S, M(O)) for k in range(6)]; s.box((x - 1.2, G + top - .1, -1.1), (x + 1.2, G + top, 1.1), S, M(B)); [post(s, x + a, d, G - .3, G + top, .14, O) for a in (-1., 1.) for d in (-1., 1.)]; s.box((x - .8, G + top + 2., -1.2), (x + .8, G + top + 2.12, 1.2), S, M(B))
        s.box((-1.4, G + 1.55, -.6), (1.2, G + 1.65, .6), S, M(B)); [s.bar((-1.3, G + 2.4, d), (1.1, G + 2.5, d), .07, .07, S, M(O)) for d in (-.6, .6)]
        R = [(-4.2, 2.1, 0), (-5.2, 1.75, .5), (-5.7, 1.3, 1.5), (-5.3, .85, 2.5), (-4.6, .5, 3.2)]; k = 8
        for a, b in zip(R, R[1:]): D = (b[0] - a[0], b[2] - a[2]); l = math.hypot(*D); N = (-D[1] / l, D[0] / l); [s.quad([(p[0] + N[0] * .45 * math.cos(q), G + p[1] + .45 * math.sin(q), p[2] + N[1] * .45 * math.cos(q)) for p, q in ((a, t), (b, t), (b, t + math.tau / k), (a, t + math.tau / k))], (N[0] * math.cos(t + .4), math.sin(t + .4), N[1] * math.cos(t + .4)), S, M(B), flat=True) for t in [math.tau * j / k for j in range(k)]]
    at(s, e, n, 15, play); e, n = Y.p(19570, 11606)
    def swing():
        [s.bar((x, G - .1, d), (x * .93, G + 2.6, d * .5), .14, .14, S, M(O)) for x in (-3., 3.) for d in (-1.2, 1.2)]; s.bar((-2.9, G + 2.6, 0), (2.9, G + 2.6, 0), .14, .14, S, M(O)); [(s.bar((x, G + 2.6, 0), (x, G + .5, 0), .03, .03, S, M('#3d4042')), s.box((x - .08, G + .45, -.2), (x + .5, G + .5, .2), S, M('#3d4042')), s.bar((x + .42, G + 2.6, 0), (x + .42, G + .5, 0), .03, .03, S, M('#3d4042'))) for x in (-1.6, 1.)]
    at(s, e, n, 60, swing); e, n = Y.p(19562, 11640.6)
    def boat():
        n_ = 12; E = [(3.1 * math.sin(math.pi * j / n_) ** .75, -6.8 + 13.6 * j / n_) for j in range(n_ + 1)]; hh = lambda d: 1.3 + .9 * (abs(d) / 6.8) ** 2
        for k in (-1, 1):
            for (a, d), (b, c) in zip(E, E[1:]): s.quad([(k * a * .7, G - .1, d * .9), (k * b * .7, G - .1, c * .9), (k * b, G + hh(c), c), (k * a, G + hh(d), d)], (k, -.2, 0), S, M('#8d9a9f'), step=2); s.bar((k * a, G + hh(d), d), (k * b, G + hh(c), c), .16, .16, S, M('#c9cdcc')); s.quad([(0, G + .9, d), (0, G + .9, c), (k * b * .93, G + .9, c), (k * a * .93, G + .9, d)], (0, 1, 0), S, M('#343c40'), flat=True)
        s.box((-.7, G + .9, 4.6), (.7, G + 2.4, 5.6), S, P_(WT))
    at(s, e, n, -26, boat); return s
PARK = (('parkwest', westside, 5, .1), ('parkeast', eastside, 5, .1), ('parkmid', middle, 5, .1))
