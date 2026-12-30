"""하굿둑 양 끝: 동쪽 어귀(나루쉼터, 돌사자), 서쪽 을숙도(갑문, 굴다리, 낙동남로1233번길, 청기와 건물, 낙동강문화관, 광장, 종점 아치와 표지석).
자리와 크기는 참고 자료를 둑의 축에 맞춰 펴서 쟀고, 높이는 2025-11-05 참고 자료의 촬영점에서 되짚었다. 아치와 표지석의 모양은 koreabybike.com 의 현장 사진(2021-12)으로만 확인했다.
노선은 옮기지 않는다. OSM 노선이 둑 위에서 실제 자전거길보다 약 4.7m 북쪽을 지나므로 둑을 그만큼 북쪽으로 당기고, 서쪽 뭍에서 차츰 제자리로 돌아온다(shift)."""
import json
from hagudduk_kit import *
from hagudduk_dam import *
import hagudduk_dam as D
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
KNOT = [(-600, 0.), (-556, -.6), (-514, -2.1), (-464, -2.6), (-414, -3.6), (-364, -4.7)]
def shift(u):
    if u <= KNOT[0][0]: return 0.
    for (a, p), (b, q) in zip(KNOT, KNOT[1:]):
        if u <= b: t = (u - a) / (b - a); return p + (q - p) * t
    return -4.7
def warp(s, f):
    """만든 점을 (u, w, y) → (u, w, y) 함수로 옮긴다. 노멀은 가로 방향만 바뀌므로 그대로 둔다"""
    for i, p in enumerate(s.p): u, w, y = f(p.x, p.z, p.y); s.p[i] = V((u, y, w))
    return s
def west(s): return warp(s, lambda u, w, y: (u, w + shift(u), y))
def inst(s, o, at, turn=0., k=1.):
    """다른 모형의 사본을 옮겨 넣는다. turn 은 라디안(위에서 보아 시계 방향)"""
    c, q = math.cos(turn), math.sin(turn); b = len(s.p); s.p += [V(((p.x * c - p.z * q) * k + at[0], p.y * k + at[2], (p.x * q + p.z * c) * k + at[1])) for p in o.p]; s.n += [V((n.x * c - n.z * q, n.y, n.x * q + n.z * c)) for n in o.n]
    s.t += o.t; s.c += o.c; s.l += [list(l) for l in o.l]; s.f += [tuple(i + b for i in f) for f in o.f]
def ribbon(s, P, l, r, mat, c, close=False, seg=None):
    """(u, w, y) 를 이은 선의 왼쪽 l, 오른쪽 r 사이를 덮는다"""
    n = len(P); N = []
    for i in range(n): a, b = P[max(0, i - 1)], P[min(n - 1, i + 1)]; d = unit((b[0] - a[0], b[1] - a[1], 0)); N.append((-d[1], d[0]))
    A, Bv = [[(p[0] + m[0] * k, p[1] + m[1] * k, p[2]) for p, m in zip(P, N)] for k in (l, r)]; tw, th = B.TILE[mat]; t = 0
    for i in range(n - 1): e = math.dist(P[i], P[i + 1]); s.face([A[i], Bv[i], Bv[i + 1], A[i + 1]], mat, c, uv=[(l / tw, t / th), (r / tw, t / th), (r / tw, (t + e) / th), (l / tw, (t + e) / th)]); t += e
def smooth(P, k=6):
    """꺾은선을 부드럽게 잇는다(캣멀롬)"""
    O = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(k): t = j / k; O.append(tuple(.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - z) * t * t + (-p + 3 * q - 3 * r + z) * t ** 3) for p, q, r, z in zip(a, b, c, d)))
    return O + [P[-1]]
def edging(s, P, w, y0, y1, mat, c):
    """선을 따라 이어지는 낮은 턱"""
    for a, b in zip(P, P[1:]):
        d = unit((b[0] - a[0], b[1] - a[1], 0)); n = (-d[1] * w / 2, d[0] * w / 2); q = lambda p, k, y: (p[0] + n[0] * k, p[1] + n[1] * k, p[2] + y); ch = .02 if s.lod == 0 else 0
        s.face([q(a, 1 - ch / w * 2, y1), q(b, 1 - ch / w * 2, y1), q(b, -1 + ch / w * 2, y1), q(a, -1 + ch / w * 2, y1)], mat, c)
        for k in (-1, 1):
            s.face([q(a, k, y0), q(b, k, y0), q(b, k, y1 - ch), q(a, k, y1 - ch)], mat, c, out=(n[0] * k, n[1] * k, 0))
            if ch: s.face([q(a, k, y1 - ch), q(b, k, y1 - ch), q(b, k * (1 - ch / w * 2), y1), q(a, k * (1 - ch / w * 2), y1)], mat, mul(c, 1.05), out=(n[0] * k, n[1] * k, w))
def picket(s, P, h, gap, c, r=.022, rail=(.1, 1.), post=2., pw=.05):
    """세로살 난간. P 는 (u, w, y) 점들"""
    for a, b in zip(P, P[1:]):
        L = math.dist(a, b); n = max(1, round(L / (gap if s.lod == 0 else gap * 3))); m = max(1, round(L / post))
        for q in rail: s.beam(add(a, (0, 0, h * q)), add(b, (0, 0, h * q)), .045, .045, 'steel', c)
        if s.lod < 2: [s.beam(add(lerp(a, b, i / n), (0, 0, h * rail[0])), add(lerp(a, b, i / n), (0, 0, h * rail[-1])), r * (1 if s.lod == 0 else 2), r, 'steel', c) for i in range(n)]
        [s.beam(add(lerp(a, b, i / m), (0, 0, -.03)), add(lerp(a, b, i / m), (0, 0, h * 1.02)), pw, pw, 'steel', c) for i in range(m + 1)]
def arrow(s, u, w, d, k=1., c=LINE):
    s.face([(u, w - .09, .012), (u + d * 2.6 * k, w - .09, .012), (u + d * 2.6 * k, w + .09, .012), (u, w + .09, .012)], 'steel', c); s.face([(u + d * 2.6 * k, w - .4, .012), (u + d * 4.2 * k, w, .012), (u + d * 2.6 * k, w + .4, .012)], 'steel', c)


# ---------------------------------------------------------------- 서쪽 찻길(뭍)
DIP = [(-545, 0.), (-530, -.12), (-520, -.27), (-515, -.27), (-509, -.17), (-497, -.01), (-490, .06), (-476, 0.)]     # 광장으로 내려서는 어귀는 노선의 높이를 따라 조금 낮다
def dip(u): return next((p + (q - p) * (u - a) / (b - a) for (a, p), (b, q) in zip(DIP, DIP[1:]) if a <= u <= b), 0.)
def westway(lod):
    """서쪽 뭍의 자전거길 바닥. 11번 전망대 앞부터는 가드레일까지 모두 붉은 포장이다"""
    s = Kit(lod); U = [max(-588, min(-312.6, -588 + i * 3)) for i in range(93)]; U = U[:-1] + [-312.6] if U[-1] < -312.6 else U; P = [(u, 0, dip(u)) for u in U[::-1]]
    ribbon(s, P, -12.05, -9.0, 'redpave', RED); ribbon(s, P, -9.0, -8.75, 'concrete', CONC); return west(s)
def westroad(lod, part):
    """서쪽 찻길을 세 토막(part)으로 나눈다. 가까운 토막만 난간을 촘촘히 그린다"""
    s = Kit(lod); e0, e1 = -700, -312.6; N = 33; S_ = (e1 - e0) / N; lo, hi = e0 + part * 11 * S_, e0 + (part + 1) * 11 * S_; mine = lambda u: lo <= u < hi
    for i in range(part * 11, part * 11 + 11):
        a, b = e0 + i * S_, e0 + (i + 1) * S_; lawn = a > -650
        flat(s, a, b, 12.62, 25.55, 0, 'asphalt', ASPH); flat(s, a, b, 27.75, 39.05, 0, 'asphalt', ASPH); near = -654 < a < -571; near or flat(s, a, b, 12.62, 12.95, .006, 'concrete', C('#a49d8f'))
        for w, c, k in ((13.05, YEL, 0 if near else .14), (16.2, GUIDE, .35), (25.26, YEL, .13), (28.06, YEL, .13), (37., C('#6fc3cd'), .3), (38.76, YEL, .13)): k and flat(s, a, b, w - k / 2, w + k / 2, .012, 'steel', c)
        s.cbox(a, b, 25.55, 25.8, -.2, .17, 'granite', C('#d9d4c8'), .03); s.cbox(a, b, 27.5, 27.75, -.2, .17, 'granite', C('#d9d4c8'), .03); flat(s, a, b, 25.8, 27.5, .14, 'leaf', C('#a89a64'))
        if i == 11: s.cbox(a - 5, a, 12.05, 12.62, -.5, .16, 'concrete', CONC, .04); guard(s, a - 5, a, 12.3, 1, .16)      # 문화관 앞은 가드레일이 없다
        if a > -580: s.cbox(a, b, 12.05, 12.62, -.5, .16, 'concrete', CONC, .04); guard(s, a, b, 12.3, 1, .16)
        s.cbox(a, b, 39.05, 39.6, -.2, .16, 'concrete', CONC, .04); guard(s, a, b, 39.3, -1, .16); flat(s, a, b, 39.6, 42.6, 0, 'redpave', RED)
        if -588 < a < -350 and not -430 < a < -420 and not -530 < a < -508:       # 자전거길 안쪽의 붉은 줄 난간
            for q in range(4): u = a + S_ * (q + .5) / 4; s.beam((u, 8.85, -.05), (u, 8.85, .62), .09, .09, 'steel', C('#a9a294'))
            s.beam((a, 8.85, .58), (b, 8.85, .58), .05, .05, 'steel', C('#b8604e'))
    for w, o in ((18.95, 1.6), (22.3, 4.3), (31.6, 2.4), (34.4, 0)):
        u = e0 + o
        while u < e1 - 3.2: mine(u) and flat(s, u, u + 3.1, w - .065, w + .065, .012, 'steel', LINE); u += 6.3
    # 정류장 앞(문화관 쪽)은 찻길이 물 쪽으로 1.7m 넓어지고 흰 끊긴 줄이 하나 더 있다
    if part == 0:
        E = lambda u: 12.62 - 1.72 * min(1, max(0, (u + 652) / 9), max(0, (-583.5 - u) / 9)); V_ = [-653.05 + (653.05 - 570.86) * i / 41 for i in range(42)]; Y_ = lambda k, y=0.: [(u, E(u) + k, y) for u in V_]
        for a, b in zip(V_, V_[1:]): s.face([(a, E(a), 0), (b, E(b), 0), (b, 12.63, 0), (a, 12.63, 0)], 'asphalt', ASPH) if min(E(a), E(b)) < 12.6 else None
        ribbon(s, Y_(.17, .006), -.17, .17, 'concrete', C('#a49d8f')); ribbon(s, Y_(.43, .012), -.07, .07, 'steel', YEL); edging(s, [p for p in Y_(-.12) if p[0] < -582], .24, -.3, .15, 'granite', C('#cdc8bc'))
        for i in range(9): flat(s, -640 + i * 6.3, -636.9 + i * 6.3, 12.23, 12.37, .012, 'steel', LINE)
    # 분홍 유도선: 을숙도로 들어가는 차로에서 문화관 앞을 지나 1233번길 어귀 앞까지(참고 자료 2025-11 과 참고 자료). 하늘색 줄은 그 안쪽 차로에 따로 있다
    PK = smooth([(-669, 8., .013), (-662, 10.5, .013), (-652, 13.2, .013), (-640, 14., .013), (-605, 14.2, .013), (-570, 14.45, .013), (-534, 14.7, .013)], 3); PK = [p for p in PK if p[0] <= hi + 9 and p[0] >= lo - 9 and part < 2]; ribbon(s, PK, -.175, .175, 'steel', C('#e0a3b8')) if part == 0 else None; part == 1 and ribbon(s, PK, -.176, .176, 'steel', C('#e0a3b8'))
    if part == 2: [arrow(s, -318, w, -1) for w in (14.6, 17.6, 20.8)]; joint(s, -312.0, 12.62, 25.55) if lod == 0 else None
    if lod == 0:
        q = random.Random(9)
        for i in range(260): u = q.uniform(-600, -314); r = q.uniform(.22, .5); v = (q.uniform(26.1, 27.2), q.uniform(.12, .38), q.choice(('#c2b37c', '#a8a468', '#b98f6c')), q.uniform(.8, 1.1)); mine(u) and s.blob((u, v[0], .12), (r, .3, v[1]), 'leaf', mul(C(v[2]), v[3]), i, .35, 6, 3)
    # 북쪽 비탈 위의 낮은 자연석 줄(문화관 앞), 진입로 어귀는 비운다
    if lod < 2 and part == 1:
        q = random.Random(4); u = -569.
        while u < -520: r = q.uniform(.35, .7); s.blob((u, 7.6 + q.uniform(-.1, .1), -.05), (r, .32, .34), 'rock', mul(WHITE, q.uniform(.85, 1.1)), int(u * 7), .2, 9 if lod == 0 else 6, 5 if lod == 0 else 3, .75); u += r * 1.9
    return west(s)
def terrace(lod):
    """11번 전망대 앞마당: 붉은 갈색 블록과 은빛 난간, 물 쪽 옹벽, 아래 콘크리트 주차장과 내려가는 찻길. 주차장의 높이(찻길보다 2.6m 아래)는 어림이다"""
    s = Kit(lod); 
    for u in range(-345, -314, 5): flat(s, u, min(u + 5, -313.6), -6, 8.75, .0, 'paver', C('#8d5a4c'))
    s.walls([(-345, -6), (-313.6, -6), (-313.6, 8.7), (-345, 8.7)], -3, 0, 'concrete', CONC, skip=(2,), flat=False); s.cbox(-345.2, -313.4, -6.25, -5.95, -.2, .12, 'granite', C('#cfcabd'))
    SV = C('#cfd3d5'); picket(s, [(-345, 7.4, 0), (-323.5, 7.4, 0)], 1.15, .24, SV); picket(s, [(-318, 7.4, 0), (-309, 7.4, 0)], 1.15, .24, SV); picket(s, [(-345, 7.4, 0), (-345, -5.9, 0), (-313.8, -5.9, 0)], 1.15, .24, SV)
    for u in range(-349, -314, 7):
        for a, b in ((-24, -15.6), (-15.5, -7.2)): flat(s, u, min(u + 6.9, -314.3), a, b, -2.55, 'concrete', C('#d8d5cc'), 4)
    P = smooth([(-365, 12.4, 0), (-363.5, 7, -.15), (-358, 0, -.9), (-352, -6, -1.8), (-349, -13, -2.5), (-349, -19, -2.55)]); ribbon(s, P, -3, 3, 'asphalt', C('#cfccc4'))
    if lod < 2: [s.blob((p[0] + 3.6, p[1] - 1.2, p[2]), (.35, .35, .32), 'rock', WHITE, i, .15, 8, 4) for i, p in enumerate(P[8:26:2])]
    # 물가 옹벽과 난간
    Q = smooth([(-309.6, -6, -2.4), (-309.6, -24, -2.4), (-311, -36, -2.4), (-316, -45, -2.4), (-320, -52, -2.4)]); s2 = [(p[0], p[1]) for p in Q]
    for a, b in zip(Q, Q[1:]): s.face([(a[0], a[1], -13), (b[0], b[1], -13), (b[0], b[1], -2.3), (a[0], a[1], -2.3)], 'concrete', C('#b3b0a6'), out=(1, 0, 0), flat=False)
    edging(s, Q, .5, -.3, .15, 'concrete', CONC); picket(s, [(p[0] - .1, p[1], -2.3) for p in Q[::3]], 1.1, .3, C('#e4e6e6'), rail=(.12, .55, 1.))
    # 자재 창고 세 채와 흰 이동 화장실, 마당
    flat(s, -404, -366, -13.8, -11, -2.58, 'concrete', C('#aaa491'), 4)
    for a, b, c in ((-390.4, -384.6, '#c3cbd2'), (-383.4, -374.1, '#b7c1ca'), (-373, -364.2, '#a9bccb')):
        s.cbox(a, b, -17.8, -14.7, -2.6, -.1, 'steel', C(c), .04)
        if lod == 0: [s.face([(a + (b - a) * (i + .25) / 20, -14.69, -2.4), (a + (b - a) * (i + .75) / 20, -14.69, -2.4), (a + (b - a) * (i + .75) / 20, -14.69, -.3), (a + (b - a) * (i + .25) / 20, -14.69, -.3)], 'steel', mul(C(c), .8), out=(0, 1, 0)) for i in range(20)]
    s.cbox(-364.8, -358.6, -10.1, -7.2, -2.3, .3, 'steel', C('#e0e2df'), .05); return west(s)


# ---------------------------------------------------------------- 갑문
def lock(lod):
    """갑문: 폭 11m 뱃길, 강 쪽과 바다 쪽의 마주 닫는 문, 문을 움직이는 기계실, 배가 닿는 말뚝 줄. 문의 높이와 기계실의 앞모습은 참고 자료에 없어 어림이다"""
    s = Kit(lod); G = C('#b9b5a9'); top = -2.5
    for e, x in ((-1, -424.4), (1, -413.2)):
        P = [(x + e * 1.6, -24.5), (x + e * .3, -11), (x, -9), (x, 9)]
        for a, b in zip(P, P[1:]): s.face([(*a, -14), (*b, -14), (*b, top), (*a, top)], 'concrete', G, out=(-e, 0, 0), flat=False, step=3)
        s.face([(x, 9, -14), (x, 62, -14), (x, 62, top), (x, 62, top)], 'concrete', G, out=(-e, 0, 0)); s.face([(x, 9, -14), (x, 62, top), (x, 9, top)], 'concrete', G, out=(-e, 0, 0))
        far = -441 if e < 0 else -378; s.face([(x + e * 1.6, -24.5, -14), (far, -24.5, -14), (far, -24.5, top), (x + e * 1.6, -24.5, top)], 'concrete', G, out=(0, -1, 0), flat=False, step=5)
        if lod < 2:
            Q = [(*p, top) for p in P] + [(x, 62, top)]; edging(s, [(p[0] + e * .25, p[1], p[2]) for p in Q], .5, -.2, .12, 'concrete', CONC)
            for i, w in enumerate(range(-22, 8, 3)): s.tube((x + e * (.9 if w > -11 else 1.5), w, top + .1), (x + e * (.9 if w > -11 else 1.5), w, top + 1.1), .035, 6, tint=C('#d8b23a'))
            picket(s, [(x + e * .9, -10.6, top + .1), (x + e * .9, 8, top + .1)], 1.1, 9, C('#d8b23a'), rail=(.5, 1.), post=2.6)
        # 기계실과 옥상
        for w0, w1 in ((-12.4, -.4), (50, 61)):
            a, b = sorted((x + e * 1.3, x + e * 6.4)); s.cbox(a, b, w0, w1, top - .4, top + .12, 'concrete', C('#c9c5b8'), .05); a, b = sorted((x + e * 1.8, x + e * 4.6)); s.cbox(a, b, w0 + .5, w1 - 4, top, top + 3.3, 'paint', C('#e3e2da'), .05); s.cbox(a - .25, b + .25, w0 + .25, w1 - 3.75, top + 3.3, top + 3.65, 'clad', C('#8fa5b5'), .05, bottom=True)
            if lod < 2:
                for y0, y1, q in ((top + 1.2, top + 2.4, 0), (top + 1.2, top + 2.4, 1)): w = w0 + 1.6 + q * 2.6; z = x + e * 1.79; s.face([(z, w, y0), (z, w + 1.4, y0), (z, w + 1.4, y1), (z, w, y1)], 'glass', C('#31444f'), out=(-e, 0, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); [s.beam((z - e * .02, w, y), (z - e * .02, w + 1.4, y), .06, .06, 'steel', C('#7e858a')) for y in (y0, y1)]
        # 문짝: 가운데서 강 쪽으로 꺾여 만난다
        for w, k in ((-4.6, -1.7), (56., -1.7)):
            m = (-418.8 - e * .05, w + k); h = (x, w); d = unit((m[0] - h[0], m[1] - h[1], 0)); n = (-d[1] * .35, d[0] * .35); DK = C('#5a6d70')
            R = [(h[0] - n[0], h[1] - n[1]), (m[0] - n[0], m[1] - n[1]), (m[0] + n[0], m[1] + n[1]), (h[0] + n[0], h[1] + n[1])]; s.walls(R, -14, top - .5, 'steel', DK); s.poly(R, top - .5, 'steel', C('#8d9a9b'))
            if lod == 0:
                for i in range(9): y = top - .9 - i * .75; [s.beam(add((*p, y), (n[0] * q * 1.3, n[1] * q * 1.3, 0)), add((*r, y), (n[0] * q * 1.3, n[1] * q * 1.3, 0)), .18, .16, 'steel', mul(DK, 1.2)) for p, r, q in ((h, m, 1), (h, m, -1))]
                for q in (-1, 1): [s.beam((h[0] + (m[0] - h[0]) * i / 5 + n[0] * q, h[1] + (m[1] - h[1]) * i / 5 + n[1] * q, top - .5), (h[0] + (m[0] - h[0]) * i / 5 + n[0] * q, h[1] + (m[1] - h[1]) * i / 5 + n[1] * q, top + .5), .04, .04, 'steel', C('#d8b23a')) for i in range(6)]; s.beam((h[0] + n[0] * q, h[1] + n[1] * q, top + .5), (m[0] + n[0] * q, m[1] + n[1] * q, top + .5), .045, .045, 'steel', C('#d8b23a'))
        # 말뚝 줄과 그 위의 통로
        a, b = ((-426.6, -25), (-433, -60)) if e < 0 else ((-411., -25), (-404.6, -60)); n = 26
        for i in range(n): p = lerp(a, b, i / (n - 1)); s.tube((*p, -14), (*p, -6.6), .28, 8 if lod == 0 else 5, 'concrete', C('#cfcbbe')); s.poly([(p[0] + .28 * math.cos(t), p[1] + .28 * math.sin(t)) for t in (j * math.tau / 6 for j in range(6))], -6.6, 'concrete', C('#dedacd'))
        s.beam((*a, -7.1), (*b, -7.1), .35, .3, 'concrete', C('#a9a598'))
    # 찻길이 뱃길을 건너는 다리의 옆면
    for w in (8.6, 42.9): s.cbox(-426, -411.6, w, w + .5, -1.5, .1, 'concrete', CONC, .04, bottom=True)
    s.face([(-426, 8.7, -1.4), (-411.6, 8.7, -1.4), (-411.6, 43.2, -1.4), (-426, 43.2, -1.4)], 'concrete', C('#9b988f'), out=(0, 0, -1)); picket(s, [(-426, 8.85, .08), (-411.6, 8.85, .08)], 1.15, .15, C('#e4e6e6'))
    return west(s)


# ---------------------------------------------------------------- 굴다리와 1233번길
RY = -5.8                                                  # 1233번길 높이(찻길에서). 참고 자료에서 광장 울타리와 견주어 잰 값
def underpass(lod):
    """굴다리: 화강석 무늬 벽판, 북쪽과 남쪽의 비스듬한 날개벽(푸른 물결 그림), 보행로의 검고 노란 난간"""
    s = Kit(lod); a, b, c = -511.6, -498.2, -1.3; ST = C('#c6c6c4'); W0, W1 = 8.4, 43.6
    for x, e in ((a, 1), (b, -1)):
        n = 9 if lod == 0 else 3
        for i in range(n):
            p, q = W0 + (W1 - W0) * i / n, W0 + (W1 - W0) * (i + 1) / n; s.face([(x, p, RY - .3), (x, q, RY - .3), (x, q, c), (x, p, c)], 'granite', mul(ST, 1.25 + .06 * math.sin(i * 5)), out=(e, 0, 0), flat=False)
            if lod == 0:
                for t in (.5, 1.): s.beam((x + e * .006, p + (q - p) * t, RY), (x + e * .006, p + (q - p) * t, c), .012, .025, 'steel', C('#5d5d5b'))
                s.beam((x + e * .006, p, RY + 2.2), (x + e * .006, q, RY + 2.2), .012, .025, 'steel', C('#5d5d5b'))
        for w0, w1, k in ((W0, -9., -1), (W1, 62., 1)):      # 날개벽: 길을 따라 낮아진다
            o = (e, 0, 0); s.face([(x, w0, RY - .3), (x - e * 3.2, w1, RY - .3), (x - e * 3.2, w1, RY + 1.), (x, w0, .15)], 'paint', C('#d9d8d2'), out=o, flat=False); s.face([(x, w0, .15), (x - e * 3.2, w1, RY + 1.), (x - e * 3.7, w1, RY + 1.), (x - e * .5, w0, .15)], 'concrete', CONC, out=(0, 0, 1))
            if lod < 2:
                for g, cl in ((0, '#3e7fb6'), (.35, '#78b2d6')):
                    L = [lerp((x + e * .02, w0 + k * 1.5, RY + 2.6), (x - e * 2.4 + e * .02, w0 + (w1 - w0) * .72, RY + 1.2), t / 12) for t in range(13)]; L = [add(p, (0, 0, .28 * math.sin(i * 1.05) - g)) for i, p in enumerate(L)]; [s.beam(p, q, .02, .13, 'steel', C(cl)) for p, q in zip(L, L[1:])]
    s.face([(a, W0, c), (b, W0, c), (b, W1, c), (a, W1, c)], 'concrete', mul(C('#dcd8cc'), 1.9), out=(0, 0, -1), flat=False)
    for w, e in ((W0, -1), (W1, 1)): s.cbox(a - .6, b + .6, w - .35, w + .35, c, .25, 'concrete', C('#c4c0b4'), .05, bottom=True); picket(s, [(a - .6, w, .25), (b + .6, w, .25)], 1., .3, C('#8a4a3f'), rail=(.1, .5, 1.), post=2.4)
    if lod < 2:
        for w in range(12, 42, 6): [s.cbox(x - .25, x + .25, w, w + .5, c - .35, c - .05, 'steel', C('#4a4d50'), .03, bottom=True) for x in (a + .45, b - .45)]
    return west(s)
def lane(lod):
    """낙동남로1233번길: 두 차로 아스팔트, 노란 줄, 서쪽의 좁고 흙이 덮인 낡은 보도와 은빛 ㄷ자 난간, 동쪽 블록 보도, 노란 건널목"""
    s = Kit(lod); y = RY; e0, e1 = -150, 66; n = 36; YE = C('#f0c420')
    for i in range(n):
        a, b = e0 + (e1 - e0) * i / n, e0 + (e1 - e0) * (i + 1) / n
        for u0, u1, m, c, h in ((-508.7, -502.4, 'asphalt', mul(ASPH, .92), 0), (-510.72, -508.95, 'paver', mul(C('#cbb096'), .95 + .1 * ((i * 7) % 5) / 5), .11), (-511.65, -510.72, 'soil' if 'soil' in B.TILE else 'rock', mul(C('#a08a66'), .94 + .12 * ((i * 3) % 4) / 4), .09), (-502.15, -498.18, 'paver', C('#c9bfae'), .13)): s.face([(u0, a, y + h), (u1, a, y + h), (u1, b, y + h), (u0, b, y + h)], m, c, flat=lod > 0, step=6)
        for u in (-508.95, -502.4): s.cbox(u, u + .25, a, b, y - .1, y + .15, 'granite', C('#cfcabf'), .03)
        for u in (-508.35, -502.75): s.face([(u, a, y + .012), (u + .16, a, y + .012), (u + .16, b, y + .012), (u, b, y + .012)], 'steel', YE)
        if not -73 < a < -66: s.face([(-505.62, a, y + .012), (-505.48, a, y + .012), (-505.48, b, y + .012), (-505.62, b, y + .012)], 'steel', YE)
    if lod < 2:
        for i in range(7): u = -508.1 + i * .82; [s.face([(u, w, y + .014), (u + .45, w, y + .014), (u + .45, w + 3.2, y + .014), (u, w + 3.2, y + .014)], 'steel', LINE) for w in (-71.5,)]
        q = random.Random(31)                              # 보도에 쌓인 흙과 마른 잎
        for i in range(90 if lod == 0 else 30): w = q.uniform(-148, 40); u = -510.75 + abs(q.gauss(0, .45)); a, b = q.uniform(.15, .5), q.uniform(.3, 1.3); s.face([(max(-511.6, u - a * .5), w - b * .3, y + .118), (min(-509., u + a * .4), w - b * .5, y + .118), (min(-509., u + a * .5), w + b * .4, y + .118), (max(-511.6, u - a * .4), w + b * .5, y + .118)], 'concrete', mul(C(q.choice(('#b09a78', '#a58e6c', '#bb9f7a'))), q.uniform(.85, 1.1)))
        flat_y = y + .135; s.face([(-510.7, -71.6, flat_y), (-509, -71.6, flat_y), (-509, -68.2, flat_y), (-510.7, -68.2, flat_y)], 'paver', C('#dcae3a'))
        for w in range(-140, 60, 4):                        # 보도 가의 ㄷ자 난간
            if -73 < w < -66: continue
            SV = C('#d3d6d7'); P = [(-509.2, w, y + .1), (-509.2, w, y + .52), (-509.2, w + .1, y + .62), (-509.2, w + 1.9, y + .62), (-509.2, w + 2., y + .52), (-509.2, w + 2., y + .1)]; s.pipe(P, .035, 8 if lod == 0 else 4, tint=SV); [s.tube((-509.2, q, y + .1), (-509.2, q, y + .32), .042, 8 if lod == 0 else 4, tint=C('#d9b02c')) for q in (w, w + 2.)]
        for i, w in enumerate(range(-7, 62, 2)):            # 굴다리 앞뒤 보행로의 검은 난간과 노란 띠
            K = C('#25282b'); s.beam((-502.3, w, y + .1), (-502.3, w, y + 1.15), .08, .08, 'steel', C('#e0b42a') if i % 3 == 0 else K); [s.beam((-502.3, w, y + h), (-502.3, w + 2, y + h), .05, .05, 'steel', K) for h in (.45, .78, 1.1)]
    return warp(s, lambda u, w, y: (u, w + shift(u) * max(0, min(1, (w + 40) / 40)), y - 1.75 * max(0, min(1, (w + shift(u) - 46) / 20))))        # 굴다리 남쪽은 고도 자료의 길 높이로 내려간다


# ---------------------------------------------------------------- 비탈의 돌과 관목
def slope_(lod):
    """1233번길 서쪽 비탈: 자연석 두 줄과 낮은 관목, 돌계단. 관목 자리는 참고 자료 1236-왼쪽·앞과 2025-11 사진에서 본 만큼만 흩었다"""
    s = Kit(lod); q = random.Random(12); BU = ('#cfd98a', '#b9ca7c', '#c2d18a', '#cf9c7c', '#d8b67a')
    N = (13, 8) if lod == 0 else (7, 4)
    def put(u, w, h, r, c, k): s.blob((u, w, h), r, 'leaf', mul(C(c), q.uniform(.85, 1.1)), k, .13, *N, .85, -.5)
    up = lambda u: RY + .1 + max(0, min(1, (-511.6 - u) / 5.2)) * 4.7
    for i in range(64):                                    # 다듬은 관목은 아랫줄에 몇만, 나머지 덤불과 언덕 위 떨기나무는 잎 모형으로 심는다(sections/nakdong-hagudduk.ts)
        w = q.uniform(-112, 4)
        if -69.4 < w < -65: continue
        u = q.uniform(-513.8, -512.2); r = q.uniform(.38, .68)
        if i % 5 < 2: put(u, w, up(u) + r * .3, (r, r * q.uniform(.9, 1.3), r * q.uniform(.75, 1.)), q.choice(BU), i)
        else: s.blob((q.uniform(-513., -512.), w, up(-512.3) - .08), (q.uniform(.3, .65), q.uniform(.35, .85), q.uniform(.22, .42)), 'rock', mul(WHITE, q.uniform(.62, .85)), i, .2, *N, .7)
    for i in range(18): w = -67.3; u0 = -511.6 - i * .32; y = RY + .13 + i * .262; s.cbox(u0 - .36, u0, w - .95, w + .95, y - .4, y + .14, 'granite', C('#cdc7ba'), .025)  # 계단
    # 광장 끝의 흰 무늬 울타리
    if lod < 2:
        W_ = C('#eff1f0')
        for i in range(8): a = (-516.9, -76 + i * 1.95 - .2, PY + .02); b = add(a, (0, 1.75, 0)); wavy(s, a, b, 1.05, W_, None)
    return s
PY = -1.1                                                  # 광장 높이(찻길에서, 고도 자료와 참고 자료로 어림)
def wavy(s, a, b, h, c, dot):
    """흰 주물 울타리 한 칸: 기둥, 위아래 가로대, 물결 줄. dot 은 노란 반원 장식의 색"""
    for p in (a, b): s.beam(p, add(p, (0, 0, h * 1.08)), .08, .08, 'steel', c)
    for q in (.12, .92): s.beam(add(a, (0, 0, h * q)), add(b, (0, 0, h * q)), .05, .05, 'steel', c)
    n = 10 if s.lod == 0 else 4
    for ph, m, amp in ((0, .68, .12), (1.3, .48, .13), (2.6, .28, .1)):
        P = [add(lerp(a, b, i / n), (0, 0, h * (m + amp * math.sin(ph + i / n * math.tau)))) for i in range(n + 1)]; [s.beam(p, q, .03, .035, 'steel', c) for p, q in zip(P, P[1:])]
    if dot:
        m = lerp(a, b, .5); d = unit(sub(b, a)); R = [add(add(m, sc(d, .24 * math.cos(t))), (0, 0, h * .52 + .24 * math.sin(t))) for t in (math.pi * i / 8 for i in range(9))]
        for k in (1, -1): [s.face([R[0], R[i], R[i + 1]], 'steel', dot, out=(-d[1] * k, d[0] * k, 0)) for i in range(1, 8)]


# ---------------------------------------------------------------- 광장
def plaza(lod):
    """바닥: 둥근 그림 마당(하굿둑과 을숙도를 그린 바닥 그림), 붉은 벽돌 길, 노란 맞물림 블록, 줄무늬 광장. 참고 자료의 색과 자리를 따랐다"""
    s = Kit(lod); y = PY + .03; c0 = (-539.2, -22.2); N = 48 if lod == 0 else 24
    ring = lambda r, h: [(c0[0] + r * math.cos(i * math.tau / N), c0[1] + r * math.sin(i * math.tau / N), h) for i in range(N + 1)]
    A, Bv = ring(11.4, y + .02), ring(17.2, y + .02)
    for i in range(N): t = (.88, .97, 1.04)[i % 3]; s.face([A[i], Bv[i], Bv[i + 1], A[i + 1]], 'paver', mul(C('#dba27c'), t)); s.face([(*c0, y + .03), A[i], A[i + 1]], 'granite', C('#dfe8ea'))
    # 바깥 턱은 동쪽 화단 앞에만 높고 나머지는 바닥과 나란하다. 노선은 남동쪽에서 들어와 그림을 가로질러 북서쪽 벽돌 길로 나간다
    if lod < 2: edging(s, ring(11.4, y), .3, 0, .03, 'granite', C('#8d8a82')); r = lambda a, b: [(c0[0] + 17.35 * math.cos(math.radians(q)), c0[1] + 17.35 * math.sin(math.radians(q)), y) for q in range(a, b + 1, 5)]; edging(s, r(-25, 40), .5, -.2, .5, 'granite', C('#b0866f')); edging(s, r(60, 220), .3, -.2, .03, 'granite', C('#cdc7ba')); edging(s, r(250, 330), .3, -.2, .03, 'granite', C('#cdc7ba'))
    # 연못 남쪽의 작은 둥근 마당과 그리로 이어지는 벽돌 길
    n = 24; Q = [(-564.8 + 4.9 * math.cos(i * math.tau / n), -9.6 + 4.9 * math.sin(i * math.tau / n)) for i in range(n)]; s.poly(Q, y + .02, 'granite', C('#bfc2bb')); flat(s, -575, -569, -11, -6.5, y, 'paver', C('#b0745c')); flat(s, -564.2, -559.8, -5.5, 4.5, y, 'paver', C('#b0745c')); edging(s, [(*q, y) for q in Q + Q[:1]], .35, -.1, .12, 'granite', C('#cdc7ba')) if lod < 2 else None
    def blob2(P, col, k): cu, cw = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P); [s.face([(cu, cw, y + k), (*P[i], y + k), (*P[(i + 1) % len(P)], y + k)], 'granite', C(col)) for i in range(len(P))]
    circ = lambda u, w, r, q=1., n=20: [(u + r * math.cos(i * math.tau / n), w + r * q * math.sin(i * math.tau / n)) for i in range(n)]
    blob2(circ(c0[0] + 1.6, c0[1] + 2.4, 8.3), '#4d86ad', .035); blob2([(-536, -28), (-528.6, -25), (-528.4, -18), (-531, -15), (-535, -18), (-538, -23)], '#8fbcc8', .038); blob2(circ(-537.4, -15.8, 2.6, .75), '#e7bd8e', .042); blob2(circ(-537.4, -15.8, 1.6, .7), '#cfa06c', .045)
    blob2([(-544.8, -27.5), (-540, -31.5), (-536.5, -27.5), (-540, -24.4), (-545, -23.6)], '#9fc4b4', .04); [blob2([(-543.6 + i * 1.05, -25.6 - i * .55), (-542.9 + i * 1.05, -26 - i * .55), (-541.9 + i * 1.05, -24 - i * .55), (-542.6 + i * 1.05, -23.6 - i * .55)], '#3f9c78', .046) for i in range(6)]; blob2([(-549.4, -20), (-546.4, -19), (-544.8, -13.4), (-547.2, -13.8)], '#5fa384', .04)
    # 아치를 지나는 벽돌 길, 그 양쪽 화강석 턱
    P = [(-549.6, -35.4, y), (-553., -40.2, y), (-556.6, -44.8, y), (-560.2, -49.2, y)]; ribbon(s, P, -2.3, 2.3, 'paver', C('#a8705c')); d = lambda k: [(p[0] + k * .8, p[1] - k * .6, y) for p in P[:3]]; edging(s, d(2.45), .22, -.1, .1, 'granite', C('#cdc7ba')); edging(s, d(-2.45), .22, -.1, .1, 'granite', C('#cdc7ba'))
    # 노란 맞물림 블록: 부스 앞을 지나 북동쪽으로 뻗는다
    YB = C('#d8b471'); ribbon(s, [(-571.2, -45.6, y + .01), (-564, -48.4, y + .01), (-557.5, -53.2, y + .01), (-552, -60, y + .01), (-549.5, -69, y + .01), (-548.4, -75, y + .01)], -2.7, 2.7, 'paver', YB); edging(s, [(-570.5, -42.9, y), (-566.4, -43.7, y), (-562.2, -45.1, y)], .24, -.1, .14, 'granite', C('#cdc7ba'))
    # 붉은 줄무늬 광장
    RB, GB, PB = C('#a9786a'), C('#c9c6bd'), C('#cf9d86')
    for w0, w1, u0, u1 in ((-80, -76, -605, -548), (-75, -70, -601, -548), (-69, -64.4, -595, -551), (-63.4, -58.5, -590, -556), (-57.5, -52, -585, -562), (-51, -46, -578, -566)):
        for a in range(0, 9): p, q = u0 + (u1 - u0) * a / 9, u0 + (u1 - u0) * (a + 1) / 9; flat(s, p, q, w0, w1, y, 'paver', RB if not -571 < (p + q) / 2 < -563 else PB)
        flat(s, u0, u1, w1, w1 + 1, y, 'granite', GB)
    for i in range(26): u = -619 + i * 1.62; w1 = max(-79, min(-31, -80 + max(0, (u + 604)) * 1.35)); flat(s, u, u + .8, -80 if u < -604 else w1 - 1, -31 if u > -597 else -61, y + .002, 'paver', mul(RB, .8)); flat(s, u + .8, u + 1.62, -80 if u < -604 else w1 - 1, -31 if u > -597 else -61, y, 'paver', C('#b98a77'))
    # 버스가 서는 노랑·초록 포장과 청기와 건물 앞마당
    for u0, u1, w0, w1, c in ((-548, -533, -74.6, -61, '#d9b79b'), (-533, -524, -74.6, -69.4, '#cbb27c'), (-524, -517.2, -74.6, -69.4, '#7fa58f'), (-533, -523, -69.4, -61, '#7fa58f'), (-523, -517.2, -69.4, -61, '#cbb27c')): flat(s, u0, u1, w0, w1, y, 'paver', C(c), 3)
    for w in range(-61, -39, 4): flat(s, -540, -533, w, w + 4, y, 'granite', C('#bdbcb7'))
    flat(s, -538, -533.4, -57, -51.2, y + .01, 'granite', C('#77787a')); [s.cbox(-541.4, -540, w, w + 3.9, y - .1, y + .42, 'granite', C('#c5c2b9'), .04) for w in range(-61, -41, 4)]
    # 나침반 무늬와 다듬은 나무, 연못
    n = 24; R = lambda r, h: [(-564.8 + r * math.cos(i * math.tau / n), -57.8 + r * math.sin(i * math.tau / n), h) for i in range(n + 1)]; [s.face([(-564.8, -57.8, y + .05), a, b], 'granite', C('#d5d2c8')) for a, b in zip(R(3.4, y + .05), R(3.4, y + .05)[1:])]
    for i in range(8): t = i * math.pi / 4; r = 3. if i % 2 == 0 else 1.9; [s.face([(-564.8, -57.8, y + .06), (-564.8 + r * math.cos(t), -57.8 + r * math.sin(t), y + .06), (-564.8 + .5 * math.cos(t + k * .4), -57.8 + .5 * math.sin(t + k * .4), y + .06)], 'granite', C('#5f6262') if k > 0 else C('#9a9c99')) for k in (1, -1)]
    if lod < 2:
        for i, t in enumerate((.3, 1.1, 2.1, 4.2, 5.1, 5.9)): s.blob((-564.8 + 5. * math.cos(t), -57.8 + 5. * math.sin(t), PY + .8), (1.05, 1.05, 1.0), 'leaf', C('#93a468'), i, .05, 26 if lod == 0 else 10, 16 if lod == 0 else 6, 1., -.8)
        PO = smooth([(-583, -63.5, y), (-577, -64.8, y), (-571.4, -61, y), (-569.4, -54.5, y), (-571.4, -48.5, y), (-574.5, -47.6, y), (-578, -52, y), (-577.6, -57.5, y), (-583, -63.5, y)], 5); edging(s, PO, .6, -.3, .25, 'granite', C('#b9b6ac')); [s.face([(-575, -57, y - .02), (*a[:2], y - .02), (*b[:2], y - .02)], 'glass', C('#1c2c2a'), uv=[(.5, .5)] * 4) for a, b in zip(PO, PO[1:])]
    return s
def monument(lod):
    """종점 아치와 국토종주 표지석, 자전거 거치대. 자리: 참고 자료의 아치와 그림자(가운데 -558.6, -47.2), 표지석(-562.1, -44.5). 표지석 글자는 사진에서 읽히는 낱말만 넣었다"""
    s = Kit(lod); y = PY; c = (-558.75, -47.1); ax = unit((4.8, -3.7, 0)); nx = (-ax[1], ax[0], 0); P = lambda a, h, d=0.: (c[0] + ax[0] * a + nx[0] * d, c[1] + ax[1] * a + nx[1] * d, y + h)
    n = 14 if lod == 0 else 7; GR = ('#6c6f72', '#7a7d7e', '#b9b4a4', '#cbc6b4', '#8d8f8e', '#c9c4b2', '#dcd8c8'); H = 4.55
    def leg(e, t, out): r0 = (3.5 if out else 2.65); a = e * r0 * math.cos(t) ** .72; h = (H if out else H - .75) * math.sin(t) ** .86; return a, h
    for e in (-1, 1):
        for i in range(n):
            t0, t1 = (math.pi / 2 * .93 * k / n for k in (i, i + 1)); o0, o1, i0, i1 = leg(e, t0, 1), leg(e, t1, 1), leg(e, t0, 0), leg(e, t1, 0); w0, w1 = (.52 - .16 * k / n for k in (i, i + 1))
            k = i * 7 // n; outc = C(GR[k]) if e > 0 else mixc(C('#2f7bd0'), C('#7fb2e4'), i / n); inc = C(GR[k]) if e > 0 else C('#e6e9ea'); low = i < n * .22
            if e < 0 and low: outc = inc = C('#55595e')
            s.face([P(*o0, -w0), P(*o1, -w1), P(*o1, w1), P(*o0, w0)], 'clad', outc, out=(ax[0] * e, ax[1] * e, .3)); s.face([P(*i0, -w0), P(*i1, -w1), P(*i1, w1), P(*i0, w0)], 'clad', inc, out=(-ax[0] * e, -ax[1] * e, -.3))
            for d in (-1, 1): s.face([P(*o0, d * w0), P(*o1, d * w1), P(*i1, d * w1), P(*i0, d * w0)], 'clad', inc if e < 0 else mul(inc, .93), out=sc(nx, d))
        if e < 0 and lod < 2:                              # 푸른 다리 안쪽을 따라 오르는 사다리 모양 살(아래 파랑, 위 초록)
            m = 24 if lod == 0 else 10; Q = [leg(-1, math.pi / 2 * (.12 + .8 * i / m), 0) for i in range(m + 1)]
            for d in (-1, 1):
                L = [P(a + .12, h - .02, d * .66) for a, h in Q]; s.pipe(L, .05, 6, tint=C('#26438f')); 
                for i, (a, h) in enumerate(Q[1:-1]): s.beam(P(a + .12, h, d * .66), P(a - .42, h + .1, d * .6), .1, .05, 'steel', C('#2d63c4') if i < m * .45 else C('#5aa83c') if i < m * .8 else C('#eef2f2'))
    # 꼭대기의 간판: 짙은 파란 테와 회색 망, 글자
    for d in (-1, 1):
        q = d * .78; T = [P(-1.9, 4.0, q), P(-1.35, 3.72, q), (P(-.5, 3.55, q)), P(.5, 3.62, q), P(1.3, 3.95, q), P(2.05, 4.5, q)]; s.pipe(T, .06, 7 if lod == 0 else 4, tint=C('#2c4a8c')); U_ = [P(-1.35, 5.05, q), P(-.4, 5.35, q), P(.6, 5.35, q), P(1.15, 5.2, q)]; s.pipe(U_, .05, 7 if lod == 0 else 4, tint=C('#2c4a8c')); s.pipe([P(-1.35, 3.72, q), P(-1.35, 5.05, q)], .045, 6, tint=C('#8f9598')); s.pipe([P(1.15, 3.9, q), P(1.15, 5.2, q)], .045, 6, tint=C('#2c4a8c'))
        for k in (1, -1): s.face([P(-1.3, 3.76, q), P(1.1, 3.86, q), P(1.1, 5.2, q), P(-1.3, 5.05, q)], 'clad', C('#8e9496'), out=sc(nx, k))
        r = sc(ax, d * 1.); bl = P(-1.05 if d > 0 else 1.05, 4.12, q + d * .06)
        if lod < 2: s.text("Let's", bl, r, (0, 0, 1), .52, tint=C('#dd7a35')); s.text('Go!', add(bl, sc(r, 1.18)), r, (0, 0, 1), .52, tint=C('#7db52f'))
    for a in (-1.35, 1.15): s.beam(P(a, 5.1, -.78), P(a, 5.1, .78), .08, .08, 'steel', C('#2c4a8c')); s.beam(P(a, 3.85, -.78), P(a, 3.85, .78), .08, .08, 'steel', C('#2c4a8c'))
    # 표지석: 받침 위의 희고 둥근 자연석. 글자 면은 노란 길 쪽(북서)
    t = (-562.1, -44.3); s.blob((*t, y + .16), (1.25, .8, .36), 'granite', C('#e3dfd6'), 3, .07, 18 if lod == 0 else 9, 7 if lod == 0 else 4, .62); s.blob((*t, y + 1.12), (1.02, .42, .84), 'granite', C('#ece9e2'), 11, .055, 26 if lod == 0 else 12, 14 if lod == 0 else 7, .6, -.98)
    if lod < 2 and FONT:
        for i, q in enumerate(('국토종주 낙동강', '자전거길 기념')): s.text(q, (t[0] + .66, t[1] - .468, y + 1.2 - i * .29), (-1, 0, 0), (0, 0, 1), .19, tint=C('#2b2a28'), font=FONT)
    if lod < 2:                                            # 스테인리스 거치대: 이어진 고리
        for i in range(6): u = -560.6 - i * .42; R = [(u + .0, -43.2 - .33 * math.cos(q), y + .3 + .36 * math.sin(q)) for q in (k * math.tau / (12 if lod == 0 else 6) for k in range((12 if lod == 0 else 6) + 1))]; R = [add(p, (0, .0 + 1.1, 0)) for p in R]; s.pipe(R, .02, 6 if lod == 0 else 3, tint=C('#d4d7d8'))
        for w in (-42.4, -41.8): s.tube((-560.4, w, y + .06), (-562.9, w, y + .06), .022, 6, tint=C('#d4d7d8'))
    return s
FONT = next((f for f in (os.path.expanduser('~/Library/Fonts/IBMPlexSansKR-SemiBold.ttf'), '/System/Library/Fonts/AppleSDGothicNeo.ttc') if os.path.exists(f)), None)


# ---------------------------------------------------------------- 서쪽 건물
def curtain(s, a, b, y0, y1, y2, seed=1, door=None):
    """낙동강문화관 겉면 한쪽: 넓고 맑은 초록 유리와 좁은 흰 유리를 너비가 다른 세로 띠로 번갈아 세우고 가로 이음을 넣는다. y1·y2 는 양 끝의 윗선"""
    L = math.dist(a, b); q = random.Random(seed); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (-d[1], d[0], 0) if seed > 0 else (d[1], -d[0], 0); at = lambda t, y, k=0.: (a[0] + d[0] * t + n[0] * k, a[1] + d[1] * t + n[1] * k, y); top = lambda t: y1 + (y2 - y1) * t / L; t = 0; i = 0; J = (.2, .42, .62, .82)
    MU = C('#9fb0ae'); s.face([at(0, y0), at(L, y0), at(L, y0 + .75), at(0, y0 + .75)], 'granite', C('#d9d6cd'), out=n); s.face([at(0, y0, .12), at(L, y0, .12), at(L, y0 + .7, .12), at(0, y0 + .7, .12)], 'granite', C('#d9d6cd'), out=n)
    while t < L - .01:
        w = min(q.choice((.45, .55, .8, .8)) if i % 2 == 0 else q.choice((1.1, 1.55, 2.4, 3.1)), L - t); w = L - t if L - t - w < .5 else w; fr = i % 2 == 0; tone = q.uniform(.9, 1.06); h = [y0 + .75] + ([y0 + .75 + (top(t) - y0 - .75) * k for k in J] if s.lod < 2 else []) + [top(t)]; h2 = [y0 + .75] + ([y0 + .75 + (top(t + w) - y0 - .75) * k for k in J] if s.lod < 2 else []) + [top(t + w)]
        for k in range(len(h) - 1):
            low = k == 0 and q.random() < .75; P = [at(t, h[k]), at(t + w, h2[k]), at(t + w, h2[k + 1]), at(t, h[k + 1])]
            if fr: s.face(P, 'glass', mul(C('#b4e4e0'), tone), out=n, uv=[(.1, .1), (.2, .1), (.2, .2), (.1, .2)])
            else: s.face(P, 'glass', C('#41706d') if low else mul(C('#62b3ad'), q.uniform(.84, 1.14)), out=n, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
            if s.lod < 2 and k: s.beam(at(t, h[k], .015), at(t + w, h2[k], .015), .03, .045, 'steel', MU)
        if s.lod < 2 and not fr and w > 1.6: s.beam(at(t + w / 2, y0 + .75, .02), at(t + w / 2, top(t + w / 2), .02), .035, .05, 'steel', MU)
        if s.lod < 2: s.beam(at(t, y0 + .75, .03), at(t, top(t), .03), .05, .07, 'steel', MU)
        t += w; i += 1
    s.beam(at(0, y1 + .05), at(L, y2 + .05), .3, .16, 'steel', C('#cfd8d6'), True)
    if door and s.lod < 2:                                  # 흰 테를 두른 유리문
        for e in (-1.1, 0, 1.1): s.beam(at(door + e, y0 + .05, .3), at(door + e, y0 + 3., .3), .12, .16, 'steel', C('#eef0ef'))
        s.beam(at(door - 1.16, y0 + 3., .3), at(door + 1.16, y0 + 3., .3), .16, .14, 'steel', C('#eef0ef'), True); s.face([at(door - 1.1, y0 + .05, .28), at(door + 1.1, y0 + .05, .28), at(door + 1.1, y0 + 3., .28), at(door - 1.1, y0 + 3., .28)], 'glass', C('#27474a'), out=n, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
def center(lod):
    """낙동강문화관: 참고 자료의 지붕 윤곽과 참고 자료의 겉면. 윗선은 서쪽 9m 에서 동쪽 11m 로 오른다"""
    s = Kit(lod); y = -.1; T = lambda u: 9. + (u + 626.5) / 46.5 * 2.
    P = [(-607.3, 1.), (-607.3, -7.5), (-626.5, -7.5), (-626.5, -41), (-598, -41), (-592.5, -35), (-592, -27), (-585.5, -26.5), (-580, -20.5), (-580, 1)]
    for i in range(len(P)): a, b = P[i], P[(i + 1) % len(P)]; curtain(s, a, b, y, T(a[0]), T(b[0]), -3 - i if False else -(3 + i), door={9: 13.5, 7: 4.}.get(i))
    R = [(*p, T(p[0]) - .35) for p in P]; c = (-603, -18, T(-603) - .35); [s.face([c, R[i], R[(i + 1) % len(R)]], 'concrete', C('#86aaa0')) for i in range(len(R))]
    if lod < 2:                                             # 옅은 청록 지붕의 흰 갈빗대
        for a, b in (((-625, -39.5), (-605, -28)), ((-605, -28), (-601, -20)), ((-624.5, -9.), (-605, -28)), ((-601, -20), (-606.6, -9)), ((-601, -20), (-590.5, -15)), ((-590.5, -15), (-606, .2)), ((-590.5, -15), (-581.5, .2)), ((-590.5, -15), (-581, -19.6)), ((-590.5, -15), (-587, -25)), ((-601, -20), (-593.5, -26)), ((-603, -25), (-593.5, -34)), ((-607, -29.5), (-598.8, -39.8))): s.beam((*a, T(a[0]) - .3), (*b, T(b[0]) - .3), .9, .14, 'steel', C('#e2e8e6'), True)
    s.walls([(p[0], p[1]) for p in P], y - 1.6, y + .02, 'granite', C('#cfcabd'), flat=True)
    # 앞의 붉은 자전거길은 휘어 찻길 가로 붙고, 건물 앞에는 흙빛 보도가 따로 돈다. 정류장 바닥만 벽돌이고 나머지는 잔디다(참고 자료 2025-11). 정류장의 글자는 만들지 않는다
    RP = smooth([(-652, 4.4, -.03), (-630, 3.9, -.03), (-615, 4.2, -.03), (-603, 5.1, -.03), (-594.5, 7.5, -.02), (-588, 9.6, .0), (-583, 10.4, .014), (-578, 10.5, .014)], 5); ribbon(s, RP, -1.2, 1.2, 'redpave', RED); ribbon(s, smooth([(-619, 1.7, -.045), (-606, 2.3, -.045), (-593, 2.5, -.045), (-588, 4.4, -.045), (-585.6, 8.2, -.04)], 5), -.95, .95, 'paver', C('#c4a184'))
    for k in (-1.3, 1.3): ribbon(s, RP[:-8], k - .1, k + .1, 'granite', C('#c8c4ba')) if lod < 2 else None
    mid = lambda u: next((p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]) for p, q in zip(RP, RP[1:]) if p[0] <= u <= q[0]), 5.)
    for i in range(12): a, b = -613.5 + i * 13.5 / 12, -613.5 + (i + 1) * 13.5 / 12; s.face([(a, mid(a) + 1.4, -.045), (b, mid(b) + 1.4, -.045), (b, 10.67, .12), (a, 10.67, .12)], 'paver', C('#b98a72'))
    if lod < 2:
        K = C('#34383a'); u0, u1, wa, wb = -610.3, -605.1, 7.8, 9.4
        for u in (u0, u1): [s.beam((u, w, y + .05), (u, w, y + 2.5), .09, .09, 'steel', K) for w in (wa, wb)]; [s.face([(u, wa, y + .3), (u, wb, y + .3), (u, wb, y + 2.3), (u, wa, y + 2.3)], 'glass', C('#8fb0b0'), out=(o, 0, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]) for o in (-1, 1)]
        s.cbox(u0 - .3, u1 + .3, wa - .2, wb + .5, y + 2.5, y + 2.64, 'steel', K, .02, bottom=True); s.cbox(u0 + 1, u1 - 1, wa + .2, wa + .6, y + .42, y + .5, 'steel', C('#9a7757'), .015, bottom=True); [s.beam((u, wa + .4, y + .05), (u, wa + .4, y + .42), .08, .3, 'steel', K) for u in (u0 + 1.3, u1 - 1.3)]
    s.cbox(-628, -598.5, -59.8, -42, y - .8, 4.2, 'clad', C('#cfd4cf'), .06, top='leaf')          # 옥상에 풀이 덮인 별채(높이 어림)
    if lod < 2:
        for i in range(8): u = -625.5 + i * 3.3; s.face([(u, -59.83, 1.), (u + 2.2, -59.83, 1.), (u + 2.2, -59.83, 3.), (u, -59.83, 3.)], 'glass', C('#4a7c78'), out=(0, -1, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        for i in range(11): s.tube((-588.5 + i * 1.25, 5.8 + .22 * math.sin(i * .5) + shift(-585), -.15), (-588.5 + i * 1.25, 5.8 + .22 * math.sin(i * .5) + shift(-585), .42), .3, 14 if lod == 0 else 7, 'granite', C('#d2ccbc'), r1=.24, caps=True)
        for i in range(16): t = -.2 + i * .13; s.cbox(-580 + 1.2 + i * .02, -579.2 + .6, -20 + i * 1.3, -18.9 + i * 1.3, y - .3, y + .1, 'granite', C('#cdc9bf'), .03) if i % 4 == 0 else None
    return s
def giwa(lod):
    """청기와 지붕의 붉은 벽돌 건물: 팔작지붕, 용마루는 남북. 지붕 크기는 참고 자료에서, 처마와 용마루 높이는 참고 자료 1236-앞에서 되짚은 어림이다"""
    s = Kit(lod); y = PY; u0, u1, w0, w1 = -532., -518., -55., -30.; e, h, um = y + 3.4, y + 8.4, -525.; BR, T = WHITE, C('#1b7a74'); g0, g1 = w0 + 3.4, w1 - 3.4
    a0, a1, b0, b1 = u0 + 1.5, u1 - 1.5, w0 + 1.5, w1 - 1.5; s.cbox(a0 - .3, a1 + .3, b0 - .3, b1 + .3, y - .6, y + .35, 'granite', C('#cfc9bc'), .04); s.walls([(a0, b0), (a1, b0), (a1, b1), (a0, b1)], y + .35, e + .15, 'brick', BR, flat=False)
    # 처마가 살짝 들린 지붕면
    lift = lambda p: .38 * max(0, 1 - min(abs(p[1] - w0), abs(p[1] - w1)) / 5) ** 2; n = 10 if lod == 0 else 5 if lod == 1 else 2; k = 6 if lod == 0 else 3 if lod == 1 else 1
    curve = lambda t: t ** 1.25
    for sgn, ue in ((-1, u0), (1, u1)):
        for i in range(n):
            for j in range(k):
                f = lambda i, j: (lambda v, t: (ue + (um - ue) * t, w0 + (w1 - w0) * v if t < .55 else max(g0, min(g1, w0 + (w1 - w0) * v)), e + (h - e) * curve(t) + (.38 * max(0, 1 - min(v, 1 - v) * 5) ** 2) * (1 - t)))(i / n, j / k)
                p = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; p = [(q[0], w0 + min(3.4, abs(ue - q[0]) * .82) if q[1] - w0 < min(3.4, abs(ue - q[0]) * .82) else w1 - min(3.4, abs(ue - q[0]) * .82) if w1 - q[1] < min(3.4, abs(ue - q[0]) * .82) else q[1], q[2]) for q in p]; s.face(p, 'giwa', T, out=(sgn * .5, 0, 1), flat=True)
    for sgn, we, gw in ((-1, w0, g0), (1, w1, g1)):          # 양 끝의 짧은 지붕면과 세모 박공
        ug = 3.4 / .82; tg = ug / 7; yg = e + (h - e) * curve(tg); m = 6 if lod == 0 else 3 if lod == 1 else 1; hy = lambda t: e + (h - e) * curve(t) + .38 * (1 - t / tg) ** 2; wy = lambda t: we + (gw - we) * t / tg
        for a, b in ((tg * x / m, tg * (x + 1) / m) for x in range(m)):      # 짧은 지붕면과 귀마루가 긴 지붕면의 휜 선을 따른다
            ca, cb = (e + (h - e) * curve(q) for q in (a, b))
            for ue, o in ((u0, 1), (u1, -1)): s.face([(ue + o * a * 7, wy(a), hy(a)), (um, wy(a), ca), (um, wy(b), cb), (ue + o * b * 7, wy(b), hy(b))], 'giwa', T, out=(0, sgn, 1)); s.beam((ue + o * a * 7, wy(a), hy(a) + .08), (ue + o * b * 7, wy(b), hy(b) + .08), .3, .28, 'steel', mul(T, .8), True)
        s.face([(u0 + ug, gw, yg), (u1 - ug, gw, yg), (um, gw, h - .1)], 'paint', C('#e9e4d6'), out=(0, sgn, 0))
        for o, ue in ((1, u0), (-1, u1)): s.beam((ue + o * ug, gw, yg + .1), (um, gw, h + .1), .28, .26, 'steel', mul(T, .8), True)
    s.beam((um, g0 - .3, h + .18), (um, g1 + .3, h + .18), .42, .42, 'steel', mul(T, .78), True); [s.blob((um, w, h + .55), (.28, .34, .42), 'steel', mul(T, .8), 5, .12, 9, 6) for w in (g0 - .2, g1 + .2)] if lod < 2 else None
    s.face([(u0 + .3, w0 + .3, e - .02), (u1 - .3, w0 + .3, e - .02), (u1 - .3, w1 - .3, e - .02), (u0 + .3, w1 - .3, e - .02)], 'paint', C('#dcd7c9'), out=(0, 0, -1)); s.walls([(u0 + .05, w0 + .05), (u1 - .05, w0 + .05), (u1 - .05, w1 - .05), (u0 + .05, w1 - .05)], e - .1, e + .06, 'steel', mul(T, .7))
    if lod < 2:                                             # 흰 창틀
        for x, o in ((a0 - .03, -1), (a1 + .03, 1)):
            for i in range(5):
                w = b0 + 1.6 + i * 4.1; hh = 2.5 if i == 2 and o < 0 else 1.55; yy = y + 1.35 if hh < 2 else y + .4; s.face([(x, w, yy), (x, w + 2.2, yy), (x, w + 2.2, yy + hh), (x, w, yy + hh)], 'glass', C('#33545a'), out=(o, 0, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
                for p, q in (((w, yy), (w + 2.2, yy)), ((w, yy + hh), (w + 2.2, yy + hh)), ((w, yy), (w, yy + hh)), ((w + 2.2, yy), (w + 2.2, yy + hh)), ((w + 1.1, yy), (w + 1.1, yy + hh))): s.beam((x + o * .03, *p), (x + o * .03, *q), .08, .09, 'steel', C('#f0f0ec'))
        for w, o in ((b0 - .03, -1), (b1 + .03, 1)):
            for i in range(2): u = a0 + 1.4 + i * 4.9; s.face([(u, w, y + 1.35), (u + 3., w, y + 1.35), (u + 3., w, y + 2.9), (u, w, y + 2.9)], 'glass', C('#33545a'), out=(0, o, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); [s.beam((u + a, w + o * .03, y + 1.35), (u + a, w + o * .03, y + 2.9), .08, .09, 'steel', C('#f0f0ec')) for a in (0, 1.5, 3.)]; [s.beam((u, w + o * .03, q), (u + 3., w + o * .03, q), .09, .08, 'steel', C('#f0f0ec')) for q in (y + 1.35, y + 2.9)]
    if lod < 2:                                             # 둥근 마당 가의 유리 지붕 쉼터(참고 자료에서 셋)
        for t in (2.2, 2.75, 3.3):
            c = (-539.2 + 14.6 * math.cos(t), -22.2 + 14.6 * math.sin(t)); r = (math.cos(t), math.sin(t)); q = (-r[1], r[0]); at = lambda a, b, h: (c[0] + r[0] * a + q[0] * b, c[1] + r[1] * a + q[1] * b, PY + h); SV = C('#c9d0d1')
            for b in (-2.4, 2.4): s.tube(at(.9, b, 0), at(.9, b, 2.65), .06, 8, tint=SV); s.beam(at(1.2, b, 2.65), at(-1.5, b, 2.95), .07, .1, 'steel', SV, True)
            for o in (1, -1): s.face([at(1.3, -2.8, 2.72), at(1.3, 2.8, 2.72), at(-1.6, 2.8, 3.02), at(-1.6, -2.8, 3.02)], 'glass', C('#a9c9c9'), out=(0, 0, o), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
            P = [at(.35, -2.1, .4), at(.35, 2.1, .4)]; s.beam(*P, .45, .08, 'steel', C('#9a7757'), True); [s.beam(at(.35, b, 0), at(.35, b, .4), .1, .3, 'granite', C('#bbb7ac')) for b in (-1.6, 1.6)]
    return s
def kwater(lod):
    """둥근 유리 건물(부산권지사): 다섯 층 높이의 각진 청록 유리벽, 옥상의 둥근 난간, 북쪽의 흰 판 계단실. 높이는 참고 자료에서 되짚은 어림이다"""
    s = Kit(lod); y0, y1 = PY - .3, 7.8; P = [(-513, -93.5), (-512.2, -101.5), (-515, -108), (-519.5, -113), (-538, -113), (-538, -80), (-521, -80), (-515.5, -85)]; TE, FR = C('#3a9aa2'), C('#22343a')
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; L = math.dist(a, b); n = max(1, round(L / 1.55)) if lod < 2 else 1; m = 6 if lod < 2 else 1; d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); o = (-d[1], d[0], 0); cx = (-525, -97); mid = lerp(a, b, .5); o = o if o[0] * (mid[0] - cx[0]) + o[1] * (mid[1] - cx[1]) > 0 else sc(o, -1); q = random.Random(i)
        for x in range(n):
            for z in range(m): p0, p1 = lerp(a, b, x / n), lerp(a, b, (x + 1) / n); z0, z1 = (y0 + (y1 - y0) * k / m for k in (z, z + 1)); s.face([(*p0, z0), (*p1, z0), (*p1, z1), (*p0, z1)], 'glass', mul(TE, q.uniform(.8, 1.15) * (.8 if z % 2 == 0 else 1.)), out=o, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        if lod < 2:
            for x in range(n + 1): p = lerp(a, b, x / n); s.beam((p[0] + o[0] * .04, p[1] + o[1] * .04, y0), (p[0] + o[0] * .04, p[1] + o[1] * .04, y1), .07, .1, 'steel', FR)
            for z in range(1, m): z0 = y0 + (y1 - y0) * z / m; s.beam((a[0] + o[0] * .04, a[1] + o[1] * .04, z0), (b[0] + o[0] * .04, b[1] + o[1] * .04, z0), .08, .07, 'steel', FR)
        s.beam((*a, y1 + .15), (*b, y1 + .15), .35, .35, 'steel', C('#c9d0d0'), True)
    s.face([(-538, -80, y1), (-521, -80, y1), (-521, -113, y1), (-538, -113, y1)], 'concrete', C('#b5b7b2')); s.poly([(-521, -80), (-515.5, -85), (-513, -93.5), (-512.2, -101.5), (-515, -108), (-519.5, -113), (-521, -113)], y1, 'concrete', C('#b5b7b2'))
    N = 40 if lod == 0 else 20; R = lambda r: [(-526. + r * math.cos(i * math.tau / N), -97. + r * math.sin(i * math.tau / N)) for i in range(N)]; s.walls(R(9.5), y1, y1 + 1.5, 'clad', C('#dfe2e0'), flat=True); s.poly(R(9.5), y1 + 1.5, 'concrete', C('#a99a90'))
    if lod < 2:
        for h in (.5, 1.05): r = [(*p, y1 + 1.5 + h) for p in R(9.3)]; [s.beam(a, b, .05, .05, 'steel', C('#d8dcdc')) for a, b in zip(r, r[1:] + r[:1])]
        [s.beam((*p, y1 + 1.5), (*p, y1 + 2.6), .05, .05, 'steel', C('#d8dcdc')) for p in R(9.3)[::1 if lod == 0 else 2]]; picket(s, [(-538, -80, y1 + .3), (-521, -80, y1 + .3), (-515.5, -85, y1 + .3), (-513, -93.5, y1 + .3)], 1.1, 9, C('#d8dcdc'), rail=(.5, 1.), post=1.6)
    s.cbox(-535, -527, -123, -113, y0, y1 - 1.2, 'clad', C('#dfe2e2'), .05); s.cbox(-536.2, -526, -124, -112.4, y1, y1 + .35, 'clad', C('#d3d8d8'), .05, bottom=True); s.cbox(-534, -528, -121.5, -113.5, y1 - 1.2, y1, 'glass', C('#40585c'), 0)
    if lod < 2: [s.face([(-526.96, w, z), (-526.96, w + 1.6, z), (-526.96, w + 1.6, z + 1.3), (-526.96, w, z + 1.3)], 'glass', C('#2b4a55'), out=(1, 0, 0), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]) for w in (-121, -117) for z in (.6, 3.4, 6.2)]
    return s
def beacon(lod):
    """하구둑탑: 비스듬히 잘린 흰 세모 기둥. 자리는 참고 자료, 높이 약 29m 는 2019-10 참고 자료에서 되짚은 어림"""
    s = Kit(lod); y = PY; c = (-607., -105.); tri = lambda r, t: [(c[0] + r * math.cos(t + i * math.tau / 3), c[1] + r * math.sin(t + i * math.tau / 3)) for i in range(3)]; W_ = C('#e6e4dc'); A, Bv = tri(5., .6), tri(2.4, .6); H = (29., 17., 21.)
    for i in range(3): j = (i + 1) % 3; m = lerp(A[i], A[j], .5); s.face([(*A[i], y), (*A[j], y), (*Bv[j], y + H[j]), (*Bv[i], y + H[i])], 'clad', W_, out=(m[0] - c[0], m[1] - c[1], 0), flat=False, step=2.5)
    s.face([(*Bv[i], y + H[i]) for i in range(3)], 'clad', W_)
    for k, (r, h) in enumerate(((9., .15), (7.8, .3), (6.6, .45))): n = 36 if lod == 0 else 16; R = [(c[0] + r * math.cos(i * math.tau / n), c[1] + r * math.sin(i * math.tau / n)) for i in range(n)]; s.walls(R, y - .3, y + h, 'granite', C('#cdc9be')); s.poly(R, y + h, 'granite', C('#d6d2c7'))
    return s


# ---------------------------------------------------------------- 동쪽 어귀
_p = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hagudduk_line.json')))['p']; _S = [q[0] for q in _p]; _r = [v for q in _p for v in q[1:]]
def along(q):
    """노선 거리 q(m) 의 점을 둑의 축으로"""
    i = max(0, min(len(_S) - 2, next((k for k, v in enumerate(_S) if v > q), len(_S)) - 1)); t = (q - _S[i]) / (_S[i + 1] - _S[i]); x, y, z = (_r[i * 3 + k] * (1 - t) + _r[i * 3 + 3 + k] * t for k in range(3)); dx, dz = x + 97.590, z - 208.604; return (dx * .984508 + dz * .175339, -dx * .175339 + dz * .984508, y - 10.4)
E0_, E1_ = 2019.6, 2182.
PE = [along(E0_ + (E1_ - E0_) * i / 54) for i in range(55)]
def side(P, k, dy=0.):
    O = []
    for i in range(len(P)): a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; d = unit((b[0] - a[0], b[1] - a[1], 0)); O.append((P[i][0] - d[1] * k, P[i][1] + d[0] * k, P[i][2] + dy))
    return O
def eastway(lod):
    """나루쉼터 앞 내리막 자전거길 바닥: 붉은 길, 짙은 초록 띠, 옆의 찻길"""
    s = Kit(lod); ribbon(s, PE, 1.38, .85, 'concrete', CONC); ribbon(s, PE, .85, -1.35, 'redpave', RED); ribbon(s, PE, -1.35, -2.3, 'asphalt', C('#4f9c84')); ribbon(s, [(p[0], p[1], p[2] - .02) for p in PE], -2.62, -8.7, 'asphalt', ASPH); return s
def spur(lod):
    """자전거길에서 광장으로 드는 벽돌 길. 참고 자료에서 어귀의 세모꼴 붉은 바닥(u -521..-513)과 둥근 마당 앞 끝이 보이고, 가운데는 나무에 가려 노선을 따라 이었다"""
    s = Kit(lod); P = [along(q) for q in range(2898, 2925, 3)]; ribbon(s, P, -1.35, 1.35, 'paver', C('#a8705c')); s.face([(-522, 8.2 + shift(-522) + 1.2, -.22), (-511.5, 8.2 + shift(-511.5) + 1.2, -.21), (-516.6, 3.6, -.4), (-518.4, 3.4, -.42)], 'paver', C('#a8705c')); return s
def eastroad(lod):
    s = Kit(lod); P = PE; SS = [p for p in side(P, -8.95) if p[1] < 6.6];
    ribbon(s, side(P, 0, .02), -2.95, -3.09, 'steel', YEL); ribbon(s, side(P[:len(SS)], 0, .02), -8.2, -8.34, 'steel', YEL); ribbon(s, side(P, 0, .022), -5.45, -5.85, 'steel', GUIDE)
    if lod < 2: edging(s, side(P, -2.33), .55, -.4, .16, 'concrete', CONC)
    edging(s, SS, .5, -.6, .2, 'concrete', CONC); edging(s, side(P, 1.35), .45, -.7, .09, 'concrete', CONC)
    for q in ((side(P, -2.3), .16, -1), (SS, .2, 1)):                         # 흰 가드레일
        for h in (.4, .72): [s.beam(add(a, (0, 0, q[1] + h)), add(b, (0, 0, q[1] + h)), .07, .08, 'steel', PIPE) for a, b in zip(q[0], q[0][1:])] if q[2] < 0 or lod < 2 else None
        [s.beam(p, add(p, (0, 0, q[1] + .78)), .11, .11, 'steel', PIPE) for p in q[0][::1 if lod == 0 else 2]]
    # 물결 무늬 흰 난간과 노란 반원(공원 쪽)
    L = side(P, 1.32); i = 0; tot = [0.]
    for a, b in zip(L, L[1:]): tot.append(tot[-1] + math.dist(a, b))
    def on(t): j = max(0, min(len(L) - 2, next((k for k, v in enumerate(tot) if v > t), len(tot)) - 1)); return lerp(L[j], L[j + 1], (t - tot[j]) / (tot[j + 1] - tot[j]))
    t = 0
    while t < tot[-1] - 2.2:
        if on(t)[1] > -58 and not 60 < t < 63.5: wavy(s, on(t), on(t + 2.1), 1.15, C('#eceeec'), C('#d8a62c') if i % 2 == 0 else None)
        t += 2.1; i += 1
    # 찻길을 건너는 붉은 건널목
    k = next(i for i, p in enumerate(PE) if p[0] < 245.); X = PE[k - 2:k + 1]; ribbon(s, side(X, 0, .024), -2.62, -8.6, 'redpave', RED); [ribbon(s, side(X, 0, .03), -2.9 - j * 1.0, -3.4 - j * 1.0, 'steel', LINE) for j in range(6)]
    # 큰 찻길: 둑의 단면을 그대로 곧게 이어 고가까지
    a, b, d = STEP * 4 - .06, 332., -4.7; n = 12
    for i in range(n):
        p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        flat(s, p, q, 12.62 + d, 25.55 + d, 0, 'asphalt', ASPH); flat(s, p, q, 27.75 + d, 39.05 + d, 0, 'asphalt', ASPH)
        for w, c, k in ((25.26, YEL, .13), (28.06, YEL, .13), (33.57, LINE, .13), (37., C('#6fc3cd'), .3), (38.76, YEL, .13)): flat(s, p, q, w - k / 2 + d, w + k / 2 + d, .012, 'steel', c)
        s.cbox(p, q, 25.55 + d, 27.75 + d, -.3, .16, 'concrete', CONC, .04); s.cbox(p, q, 39.05 + d, 39.6 + d, -.6, .16, 'concrete', CONC, .04); guard(s, p, q, 39.3 + d, -1, .16)
        if p > 246: s.cbox(p, q, 12.2 + d, 12.62 + d, -.6, .3, 'concrete', CONC, .04); guard(s, p, q, 12.4 + d, 1, .3)
        flat(s, p, q, 39.6 + d, 42.6 + d, 0, 'redpave', RED) if q < 246 else None
        if lod < 2 and p < 290: [(s.tube((u, 26.65 + d, .16), (u, 26.65 + d, .9), .05, 8 if lod == 0 else 5, tint=C('#d8542c')), s.tube((u, 26.65 + d, .16), (u, 26.65 + d, .22), .14, 8 if lod == 0 else 5, tint=C('#2c2c2c'))) for u in (p + 1.5, p + 4.6, p + 7.6)]
    s.face([(208.4, 12.62 + d, 0), (332, 12.62 + d, 0), (332, 12.62 + d, -1.6), (208.4, 12.62 + d, -1.6)], 'concrete', CONC, out=(0, -1, 0))
    for w, o in ((18.95, 1.6), (22.3, 4.3), (31.6, 2.4)):
        u = a + o
        while u < b - 3.2: flat(s, u, u + 3.1, w - .065 + d, w + .065 + d, .012, 'steel', LINE); u += 6.3
    Z = [(214, 12.9), (231, 13.0), (246, 13.1)]; [s.face([(u, 13. + d, .014), (u + .3, 13. + d, .014), (u + 2.7, 15.2 + d, .014), (u + 2.4, 15.2 + d, .014)], 'steel', LINE) for u in range(248, 300, 4)]; flat(s, 244, 300, 15.2 + d, 15.33 + d, .014, 'steel', LINE); flat(s, 208, 246, 15.9 + d, 16.03 + d, .014, 'steel', LINE)
    # 고가 아래: 강변대로를 건너는 다리의 옆면, 밑면, 타일 붙인 벽기둥
    G = C('#aaa79c'); a, b = 266., 298.; s.face([(a, 12.2 + d, -1.5), (b, 12.2 + d, -1.5), (b, 39.6 + d, -1.5), (a, 39.6 + d, -1.5)], 'concrete', G, out=(0, 0, -1))
    for w in (12.2, 39.3): s.cbox(a, b, w + d, w + .3 + d, -1.5, .1, 'concrete', C('#c1bdb1'), .04, bottom=True); [s.face([(u, w + d - .02 if w < 20 else w + d + .32, -1.45), (u + .5, w + d - .02 if w < 20 else w + d + .32, -1.45), (u + .8, w + d - .02 if w < 20 else w + d + .32, -1.0), (u + .3, w + d - .02 if w < 20 else w + d + .32, -1.0)], 'steel', C('#d8b02e') if i % 2 else C('#2a2a2a'), out=(0, -1 if w < 20 else 1, 0)) for i, u in enumerate(x * .5 + a for x in range(int((b - a) * 2) - 1))] if lod < 2 else None
    for u, e in ((a, 1), (b, -1)): s.face([(u, 11.5 + d, -6.2), (u, 40. + d, -6.2), (u, 40. + d, -1.4), (u, 11.5 + d, -1.4)], 'granite', C('#cfccc0'), out=(e, 0, 0), flat=False)
    for i in range(6): w = 13.5 + i * 5 + d; s.cbox(280.6, 281.8, w, w + 1.4, -6.2, -1.5, 'granite', C('#c8c4b6'), .08)
    # 강변대로 옆 네모 돌 옹벽
    for w in range(-66, 8, 4): s.face([(267.6, w, -6.2), (267.6, w + 4, -6.2), (267.6, w + 4, -3.7), (267.6, w, -3.7)], 'ashlar', C('#e6dcc6'), out=(1, 0, 0), flat=False); s.cbox(267.1, 267.75, w, w + 4, -3.75, -3.55, 'granite', C('#d6cfbf'), .03)
    return s
def lion(lod):
    """화강석 받침 위에 앉은 돌사자. 키는 참고 자료에서 받침까지 약 3m"""
    s = Kit(lod); G = C('#d9d2bf'); s.cbox(-.95, .95, -.75, .75, 0, .28, 'granite', C('#cfc8b7'), .04); s.cbox(-.8, .8, -.6, .6, .28, 1.12, 'granite', C('#d3ccba'), .04); s.cbox(-.9, .9, -.68, .68, 1.12, 1.28, 'granite', C('#d9d2c0'), .04); N = (18, 11) if lod == 0 else (9, 6); b = lambda c, r, k=1, g=.05, q=N: s.blob(c, r, 'granite', G, k, g, *q, .9, -.98); y = 1.28
    b((-.12, 0, y + .62), (.42, .36, .62), 2); b((-.38, 0, y + .33), (.42, .42, .36), 3); [b((-.28, e * .34, y + .28), (.36, .16, .3), 4 + e) for e in (-1, 1)]; [b((.08, e * .36, y + .08), (.26, .12, .1), 7 + e) for e in (-1, 1)]; b((.14, 0, y + .85), (.3, .32, .42), 6)
    for e in (-1, 1): s.tube((.3, e * .2, y + .72), (.4, e * .2, y + .06), .12, 12 if lod == 0 else 6, 'granite', G, r1=.1); b((.47, e * .2, y + .07), (.17, .12, .09), 10 + e)
    b((.2, 0, y + 1.42), (.34, .37, .36), 11); b((.47, 0, y + 1.36), (.2, .2, .17), 12)
    if lod == 0:
        q = random.Random(2)                                 # 갈기의 곱슬
        for i in range(46): t, f = q.uniform(0, math.tau), q.uniform(-.7, 1.2); d = (math.cos(f) * math.cos(t), math.cos(f) * math.sin(t), math.sin(f)); s.blob((.12 + d[0] * .34, d[1] * .39, y + 1.36 + d[2] * .4), (.1, .1, .1), 'granite', G, i, .05, 7, 5, 1., -.95) if d[0] < .55 else None
        for e in (-1, 1): b((.5, e * .12, y + 1.52), (.07, .06, .05), 20 + e, .02, (8, 6)); b((.2, e * .33, y + 1.66), (.09, .05, .1), 22 + e, .04, (8, 6)); s.blob((.545, e * .12, y + 1.52), (.03, .03, .03), 'granite', C('#4a463e'), 1, 0, 7, 5, 1., -.95)
        b((.65, 0, y + 1.42), (.05, .08, .04), 25, .03, (8, 6)); s.beam((.62, -.13, y + 1.285), (.62, .13, y + 1.285), .06, .035, 'granite', C('#6b6557')); [b((-.62 - i * .02, .0, y + .5 + i * .16), (.1, .1, .13), 30 + i, .04, (8, 6)) for i in range(4)]
    return s
def park(lod):
    """나루쉼터: 여덟모 정자와 나무 바닥, 그늘 쉼터, 못을 두른 자연석, 물가의 강널말뚝 벽과 흰 난간. 정자의 높이와 짜임은 나무에 가려 어림이다"""
    s = Kit(lod); y = -1.; c = (224., -41.); O = lambda r, t=.3927: [(c[0] + r * math.cos(t + i * math.pi / 4), c[1] + r * math.sin(t + i * math.pi / 4)) for i in range(8)]; WD, RF = C('#8a6446'), C('#7b4a35')
    s.walls(O(4.4), y - .2, y + .55, 'granite', C('#b9b3a4')); s.poly(O(4.4), y + .55, 'paver', C('#9a7757')); [s.tube((*p, y + .55), (*p, y + 3.4), .14, 10 if lod == 0 else 5, 'steel', WD) for p in O(3.4)]
    a, b, k = O(4.6), O(1.5), [(*c, y + 5.6)] * 8
    for i in range(8): j = (i + 1) % 8; m = lerp(a[i], a[j], .5); o = (m[0] - c[0], m[1] - c[1], 4); s.face([(*a[i], y + 3.3), (*a[j], y + 3.3), (*b[j], y + 4.7), (*b[i], y + 4.7)], 'giwa', RF, out=o); s.face([(*b[i], y + 4.7), (*b[j], y + 4.7), (*c, y + 5.7)], 'giwa', RF, out=o); s.face([(*a[i], y + 3.28), (*a[j], y + 3.28), (*c, y + 3.9)], 'steel', mul(WD, .8), out=(0, 0, -1)); s.beam((*a[i], y + 3.36), (*b[i], y + 4.76), .14, .14, 'steel', mul(RF, .8)); s.beam((*a[i], y + 3.3), (*a[j], y + 3.3), .1, .16, 'steel', WD)
    if lod < 2:
        q = O(3.5); [[s.beam((*q[i], y + h), (*q[(i + 1) % 8], y + h), .06, .07, 'steel', WD) for h in (.95, 1.35)] for i in range(8) if i != 1]; s.blob((*c, y + 5.8), (.22, .22, .35), 'steel', RF, 1, 0, 8, 6)
    ribbon(s, [(226., -37.6, y + .5), (228.4, -32.5, y + .05)], -1, 1, 'paver', C('#9a7757'))
    # 그늘 쉼터
    T = C('#bfd9cf'); u, w = 253.2, -41.8; pts = [(u + math.sin(t) * 2., 0, 2.35 + .45 * math.cos(t)) for t in (-1.1, -.55, 0, .55, 1.1)]; d = (.12, .99)
    for i in range(4): [s.face([(pts[i][0], w - 3, y + pts[i][2]), (pts[i + 1][0], w - 3, y + pts[i + 1][2]), (pts[i + 1][0], w + 3, y + pts[i + 1][2]), (pts[i][0], w + 3, y + pts[i][2])], 'clad', T, out=(pts[i][0] - u, 0, 1 * o)) for o in (1, -1)]
    for a_ in (-1.5, 1.5): [s.tube((u + a_, w + b_, y - .1), (u + a_, w + b_, y + 2.5), .06, 8, tint=C('#d5d9d8')) for b_ in (-2.6, 2.6)]
    for b_ in (-1.2, 1.2): s.cbox(u - .3, u + .3, w + b_ - .8, w + b_ + .8, y + .38, y + .46, 'steel', C('#9a7757'), .02, bottom=True); [s.cbox(u - .25, u + .25, w + b_ + q, w + b_ + q + .1, y - .1, y + .38, 'granite', C('#b9b5aa'), .02) for q in (-.6, .5)]
    # 못
    n = 26; q = random.Random(6)
    for i in range(n): t = i * math.tau / n; r = (3.4 + .7 * math.sin(t * 2 + 1)); s.blob((218. + r * math.cos(t), -32. + r * math.sin(t), y - .05), (q.uniform(.35, .6), q.uniform(.35, .6), q.uniform(.3, .55)), 'rock', mul(WHITE, q.uniform(.85, 1.1)), i, .2, 9 if lod == 0 else 6, 5 if lod == 0 else 3, .72)
    R = [(218. + (3.3 + .7 * math.sin(t * 2 + 1)) * math.cos(t), -32. + (3.3 + .7 * math.sin(t * 2 + 1)) * math.sin(t)) for t in (i * math.tau / 20 for i in range(20))]; [s.face([(218, -32, y - .02), (*R[i], y - .02), (*R[(i + 1) % 20], y - .02)], 'glass', C('#1f2f2b'), uv=[(.5, .5)] * 4) for i in range(20)]
    # 물가 벽
    E = smooth([(202.6, 4., y), (203., -8, y), (203.5, -25, y), (206, -38, y), (212, -47, y), (222, -51.5, y), (234, -53, y), (247, -54.5, y)], 5); K = C('#4a4540')
    for a_, b_ in zip(E, E[1:]):
        L = math.dist(a_, b_); m = max(1, round(L / .55)) if lod < 2 else 1; d = unit(sub(b_, a_)); nn = (d[1], -d[0], 0); nn = nn if nn[0] * (a_[0] - 226) + nn[1] * (a_[1] + 25) > 0 else sc(nn, -1)
        for i in range(m): off = .18 if i % 2 else 0; p, r = add(lerp(a_, b_, i / m), sc(nn, off)), add(lerp(a_, b_, (i + 1) / m), sc(nn, off)); s.face([(p[0], p[1], -13), (r[0], r[1], -13), (r[0], r[1], y - .35), (p[0], p[1], y - .35)], 'steel', mul(K, 1 if i % 2 else .8), out=nn, step=9)
    edging(s, E, .7, -.4, .12, 'concrete', CONC); X = E[::1]; tot = 0
    for a_, b_ in zip(X, X[1:]): m = max(1, round(math.dist(a_, b_) / 2.)); [wavy(s, add(lerp(a_, b_, i / m), (0, 0, .1)), add(lerp(a_, b_, (i + 1) / m), (0, 0, .1)), 1.1, C('#eceeec'), None) for i in range(m)]
    # 남쪽으로 내려가는 붉은 길
    S2 = smooth([(208.2, 36.5, 0), (222, 38.8, -.1), (234, 43.2, -.5), (243, 51.2, -1.2), (250, 61.4, -2.)], 4); ribbon(s, S2, -1.5, 1.5, 'redpave', RED); edging(s, side(S2, 1.6), .3, -.6, .12, 'concrete', CONC); edging(s, side(S2, -1.6), .3, -.6, .12, 'concrete', CONC); picket(s, side(S2, 1.6, .1), 1.15, .15, C('#e4e6e6'))
    # 찻길 난간 안쪽의 관목 줄(참고 자료 2025-11: 물들기 시작한 허리에서 어깨 높이)
    q = random.Random(21); H = side(PE, 3.3)
    for a_, b_ in zip(H[2:], H[3:]):
        if a_[1] < -58:
            for k in (.2, .7):
                p = lerp(a_, b_, k); r = q.uniform(.4, .75); s.blob((p[0] - 1.35 + q.uniform(-.1, .1), p[1], p[2] - .12), (r * .7, r, .24), 'rock', mul(WHITE, q.uniform(.9, 1.15)), int(k * 10 + a_[1] * 7), .2, 9 if lod == 0 else 6, 5 if lod == 0 else 3, .7)
            continue
        m = max(1, round(math.dist(a_, b_) / 1.15))
        for i in range(m): p = lerp(a_, b_, i / m); r = q.uniform(.75, 1.15); s.blob((p[0] + q.uniform(-.3, .3), p[1] + q.uniform(-.3, .3), p[2] - .5 + r * .5), (r, r, r * q.uniform(.95, 1.25)), 'leaf', mul(C(q.choice(('#f2ec8c', '#f4c88c', '#dcec96', '#f0b080'))), q.uniform(.9, 1.1)), i, .15, *((15, 9) if lod == 0 else (8, 5)), .85, -.6)
    return s
