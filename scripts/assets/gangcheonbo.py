"""강천보(남한강 66.7km, 지점 232)의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 2 -P scripts/assets/gangcheonbo.py -- <public/models/gangcheonbo-buildings.glb> <OFL 고딕 글꼴.ttf>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
게임에 놓을 때 기준점을 축으로 0.01rad(동쪽 끝이 북쪽으로) 돌린다(world/namhangang-weirs-3.ts). 좌표는 실제 방위 그대로이고 기준점은 인증센터(37.27718, 127.681021), E 동쪽, N 북쪽(m). 높이 0 은 인증센터 앞 자전거길이다.
평면은 참고 자료(1px 12.5cm)에서 재어 1m 안팎. 참고 자료 세 자리의 방위와 견주면 이 사진에는 높은 지붕의 기울기가 거의 없다. 높이는 참고 자료(2015-08-19~20)에서 잰 어림이다:
보 위 자전거길 +5.6(평평하다고 봄), 돛대 끝 +31, 문화관 지붕 +20, 둥근 전망대 +38.4(지붕 상자 끝 +40), 위쪽 물 -9, 아래쪽 물 -13.6, 동쪽 비탈길 아래 -8.4(2~3m 어긋날 수 있다).
상판 밑 안쪽, 수문의 뒤, 물속, 문화관 지붕 사이의 안쪽 벽은 보이지 않아 어림했다. 사진은 재는 데만 썼고 회사 상표는 넣지 않았다.
놓을 때 쓸 물 넘침 줄: 기둥 사이 일곱 칸(GATE), 가운데 선에서 북쪽(하류)으로 6.8m, 높이 -9 에서 -13.6 으로 떨어진다.
이름 끝의 0·1·2 는 가까운, 중간, 먼 모습. f- 는 밟는 바닥이다."""
import bpy, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ipobo as I
from ipobo import V, UP, at, mul, lin, noise, pw, spline, sheet, lane, offset, bench, board, booth, write, args
from yeojubo import G
AXIS = [(16.1, -45.4), (100.6, -16.2), (200.6, 18.4), (300.6, 53.), (400.6, 87.6), (472.6, 112.5)]   # 2026-12-26 참고 자료에 겹쳐 남쪽으로 1.95m 옮김
I.LINE = LINE = spline(AXIS, 1.)
def cross(i, u, y): e, n, tx, tn = LINE[i]; return at(e - tn * u, n + tx * u, y)          # u 는 북쪽이 +
HALF, DK, WU, WD, GH = 4.9, 5.6, -9., -13.6, 2.2
CON, DARK, GREEN, POST, BAR, TOP = lin('#b9b8b1'), lin('#85847d'), lin('#cbd59c'), lin('#7d8286'), lin('#c4c7c8'), lin('#8c4c38'); AS, MAUVE, WH = lin('#6f6b69'), lin('#776569'), lin('#dcdedd')
ix = lambda e: min(range(len(LINE)), key=lambda k: abs(LINE[k][0] - e))
PIERS = [ix(e) for e in (54.5, 101.6, 148.6, 195.5, 242.5, 289.5, 336.5, 383.4, 430.4)]; BIG = (2, 4, 6)
GATE = [(a + 3, b - 3) for a, b in zip(PIERS[1:], PIERS[2:])]
def fr(i): e, n, tx, tn = LINE[i]; return at(e, n), V((tx, 0, -tn)), V((-tn, 0, -tx))
def rims(k):                                                           # 기둥마다 북쪽으로 내민 말굽 모양 쉼터: 반폭, 내민 길이
    return (3.3, 7.) if k in BIG else (2.9, 5.2)
def railrun(s, P, step, lean=None):
    """주황빛 손잡이, 휜 회색 기둥, 촘촘한 세로살. P 는 난간 밑 점들, lean 은 점마다 안쪽 방향"""
    o = lean or [V()] * len(P); f = lambda i, y: P[i] + o[i] * (.26 * max(0, (y - .4) / .85) ** 1.5) + UP * y; R = range(len(P))
    s.pipe([f(i, 1.27) for i in R], .062 if s.q < 2 else .1, 'plaster', TOP, sides=(8, 5, 3)[s.q])
    for y in (1.02, .36): s.pipe([f(i, y) for i in R], .034 if s.q < 2 else .07, 'steel', BAR, sides=(5, 3, 3)[s.q])
    if s.q == 2: return
    L = [0]; [L.append(L[-1] + (b - a).length) for a, b in zip(P, P[1:])]
    def pt(u, y):
        i = min(len(P) - 2, max(k for k in range(len(P)) if L[k] <= u + 1e-6)); t = (u - L[i]) / max(1e-6, L[i + 1] - L[i]); return f(i, y).lerp(f(i + 1, y), t)
    n = max(1, round(L[-1] / step)); d = lambda u: (pt(min(L[-1], u + .05), 0) - pt(max(0, u - .05), 0)).normalized()
    for k in range(0, n + 1, 1 if s.q == 0 else 2):
        u = L[-1] * k / n; q = [pt(u, y) for y in (.0, .45, .85, 1.3)]
        for a, b in zip(q, q[1:]) if s.q == 0 else [(q[0], q[3])]: s.beam(a, b, .07, .2, 'steel', POST, caps=False, up=d(u))
    if s.q == 0:
        m = round(L[-1] / .25)
        for k in range(m): u = L[-1] * (k + .5) / m; a, b = pt(u, .36), pt(u, 1.02); w = d(u) * .014; nn = w.cross(UP); s.poly([a - w, a + w, b + w, b - w], nn, 'steel', BAR); s.poly([a - w, a + w, b + w, b - w], -nn, 'steel', BAR)
def span(s, i0, i1):
    """회색 바닥, 노란 줄과 빗금 칸, 턱, 난간, 밑의 연두색 트러스와 아래 판"""
    ii = sorted({i0, i1, *range(i0, i1, (2, 6, 14)[s.q])})
    def strip(us, y, mat, tint, flip=True):
        th = s.size(mat); L = [0]; [L.append(L[-1] + abs(b - a)) for a, b in zip(us, us[1:])]
        s.grid([[cross(i, u, DK + (y[k] if isinstance(y, (list, tuple)) else y)) for k, u in enumerate(us)] for i in ii], mat, tint, lambda a, b: (ii[a] / th[0], L[b] / th[1]), flip=flip)
    W = HALF - .45; strip([-W, -W / 2, 0, W / 2, W], 0, 'concrete', lambda a, b: mul(AS, .93 + .14 * noise.noise(V((ii[a] * .11, b * 1.9, 5.)))))
    if s.q < 2:
        for u, w, c in ((1.7, .07, '#c99b38'), (3.35, .06, '#dcdad3'), (.4, .07, '#dcdad3'), (-1.05, .07, '#dcdad3'), (-4.05, .06, '#dcdad3')): strip([u - w, u + w], .012, 'plaster', lin(c))
        for i in range(i0, i1, 2 if s.q == 0 else 4):                       # 비스듬한 빗금
            if i + 1 < len(LINE): s.poly([cross(i, .4, DK + .013), cross(i + 1, -1.05, DK + .013), (cross(i + 1, -1.05, DK + .013) + fr(i)[1] * .22), (cross(i, .4, DK + .013) + fr(i)[1] * .22)], UP, 'plaster', lin('#dcdad3'))
    strip([-HALF, -W], .27, 'concrete', mul(CON, 1.06)); strip([W, HALF], .27, 'concrete', mul(CON, 1.06))
    for sd in (1, -1):
        for (u0, y0), (u1, y1), c in (((W, 0), (W, .27), CON), ((HALF, .27), (HALF, -.55), CON), ((HALF, -.55), (2.9, -.8), DARK)): strip([sd * u0, sd * u1], [y0, y1], 'concrete', c, sd > 0)
        a, b = (sd * 3.1, -.75), (sd * 2.75, -2.75)
        if s.q < 2:
            for i in range(i0, i1 - 1, 4 if s.q else 3): st = 4 if s.q else 3; p, m, q = [cross(i, a[0], DK + a[1]), cross(min(i1, i + st // 2 + 0), b[0], DK + b[1]), cross(min(i1, i + st), a[0], DK + a[1])]; s.beam(p, m, .26, .26, 'plaster', GREEN, caps=False); s.beam(m, q, .26, .26, 'plaster', GREEN, caps=False)
        else: strip([a[0], b[0]], [a[1], b[1]], 'plaster', mul(GREEN, .5), sd > 0)
        for u0, y0, u1, y1 in ((3.05, -2.7, 3.05, -3.15), (3.05, -2.7, 2., -2.7)): strip([sd * u0, sd * u1], [y0, y1], 'concrete', CON, (sd > 0) == (y0 != y1))
        # 난간: 북쪽은 쉼터에서 끊긴다
        runs, cur = [], []
        for i in sorted(set(ii) | {p + d * round(rims(k)[0]) for k, p in enumerate(PIERS) for d in (-1, 1) if i0 <= p + d * round(rims(k)[0]) <= i1}):
            if sd > 0 and any(abs(i - p) < round(rims(k)[0]) for k, p in enumerate(PIERS)): runs.append(cur); cur = []
            else: cur.append(i)
        for R in runs + [cur]:
            if len(R) > 1: railrun(s, [cross(i, sd * (HALF - .2), DK + .27) for i in R], 2., [fr(i)[2] * -sd for i in R])
    strip([-3.05, 3.05], -3.15, 'concrete', DARK, False)
    if s.q < 2: [s.beam(cross(i, -2.9, DK - 1.0), cross(i, 2.9, DK - 1.0), .25, .4, 'concrete', DARK, caps=False) for i in range(i0, i1, 6)]
def piers(s, font):
    """물에서 하류 쪽으로 벌어지는 큰 기둥, 머리의 연두색 V 받침, 말굽 쉼터, 수문 축의 흰 원판"""
    for k, i in enumerate(PIERS):
        o, t, n = fr(i); Q = lambda a, u, y: o + t * a + n * u + UP * y; m = (12, 7, 4)[s.q]; hw, ext = rims(k); land = k == 0
        def ring(y):
            uN = pw([(-15, 13.), (-12.5, 11.4), (-9.5, 8.6), (-6, 7.1), (-2, 6.6), (2.4, 6.5)], y) if not land else 5.5; w = 2.75 + (.0 if y > -9 else .0); P = []
            for j in range(m + 1): a = math.pi * j / m; P.append(Q(-w * math.cos(a), -3.6 - 2.6 * math.sin(a), y))
            for j in range(m + 1): a = math.pi * j / m; P.append(Q(w * math.cos(a), uN - 2.6 + 2.6 * math.sin(a), y))
            return P + P[:1]
        lv = [-15, -12.5, -11, -9.5, -8, -6, -2, 2.4] if s.q < 2 else [-15, -9.5, -6, 2.4]; lv = [y for y in lv if not land or y > -3 or y == -6]
        R = [ring(y) for y in lv]; s.grid(R, 'plaster', lambda a, b: mul(CON, .95 if lv[a] > -8.5 else .72), lambda a, b: (b * .6, lv[a] / 2), wrap=True, flip=True)
        c = Q(0, .8, 2.4); q = R[-1]; [s.poly([c, a, b], UP, 'plaster', CON) for a, b in zip(q, q[1:]) if (b - a).length > 1e-4]
        if not land: s.grid([[p + (p - Q(0, 1, -15)).normalized() * .5 for p in ring(-15)], [V((p.x, WU - .3, p.z)) + (p - Q(0, 1, p.y)).normalized() * .5 for p in ring(-9.5)]], 'plaster', mul(CON, .7), lambda a, b: (b * .6, a * 2), wrap=True, flip=True)
        s.beam(Q(0, -2.4, 2.4), Q(0, 2.4, 2.4), 4.4, .5, 'concrete', DARK)
        # 말굽 쉼터
        h = [Q(hw, HALF - .3, DK)] + [Q(hw * math.cos(math.pi * j / m), HALF + ext - hw + hw * math.sin(math.pi * j / m), DK) for j in range(m + 1)] + [Q(-hw, HALF - .3, DK)]; c = Q(0, HALF + ext * .4, DK)
        for a, b in zip(h, h[1:]):
            nn = (b - a).cross(UP); nn = nn if nn.dot((a + b) / 2 - c) > 0 else -nn; e = nn.normalized() * .25; s.poly([a - UP * .85, b - UP * .85, b + UP * .27, a + UP * .27], nn, 'plaster', WH); s.poly([a + UP * .27, b + UP * .27, b + UP * .27 - e, a + UP * .27 - e], UP, 'plaster', WH); s.poly([a - e, b - e, b - e + UP * .27, a - e + UP * .27], -nn, 'plaster', mul(WH, .9)); s.poly([c, a, b], UP, 'wood', lin('#75645a')); s.poly([c - UP * .85, a - UP * .85, b - UP * .85], -UP, 'plaster', mul(CON, .7))
        railrun(s, [p + UP * .27 + (c - p).normalized() * .12 for p in h], 1.6, [(c - p).normalized() for p in h])
        if s.q < 2:
            for j in range(1, 6):                                       # V 받침
                a = math.pi * j / 6; b = Q(2.2 * math.cos(a), 4. + 2. * math.sin(a), 2.4)
                for d in (-.3, .3): s.beam(b, Q(hw * .94 * math.cos(a + d), HALF + ext - hw + hw * .94 * math.sin(a + d), DK - .8), .36, .4, 'plaster', GREEN)
            for sd in (-1, 1):
                for u in (-3, 0, 3): [s.beam(Q(sd * 1.8, u, 2.4), Q(sd * (1.8 + d), u, DK - .8), .24, .24, 'plaster', GREEN, caps=False) for d in (.1, 1.4)]
        # 수문 축을 덮는 흰 원판
        if 0 < k:
            for sd in (-1, 1):
                if (k == 1 and sd < 0) or (k == 8 and sd > 0): continue
                p = Q(sd * 2.75, 4.6, -9.6); s.pipe([p - t * sd * .3, p + t * sd * .28], 2.35, 'plaster', WH, sides=(28, 14, 8)[s.q], caps=True); s.pipe([p, p + t * sd * .36], 1.2, 'plaster', mul(WH, .85), sides=(20, 10, 6)[s.q], caps=True)
        if s.q < 2: w = 'P%d' % (k + 1); s.text(w, font, .9, lambda x, y: Q(-2.79, 1 - x, .6 + y), lin('#5d666e'), 'plaster', gap=.7); s.text(w, font, .9, lambda x, y: Q(2.79, 1 + x, .6 + y), lin('#5d666e'), 'plaster', gap=.7)
def gates(s):
    """누운 반원통 수문 일곱: 짙은 회색 등, 윗 턱의 흰 난간"""
    B = lin('#41474a'); m = (12, 8, 4)[s.q]
    for a, b in GATE:
        ii = [a, (a + b) // 2, b]; r = 2.2; P = [(4.6 + r * math.cos(t), -10.9 + 2. * math.sin(t)) for t in [math.pi * (1.02 - 1.14 * j / m) for j in range(m + 1)]]
        s.grid([[cross(i, u, y) for u, y in P] for i in ii], 'steel', lambda i, j: mul(B, .85 + .3 * (j / m < .45)), lambda i, j: (ii[i], j * .5), flip=True); s.beam(cross(a, 3.6, -14), cross(b, 3.6, -14), 15, 3., 'concrete', DARK)
        if s.q < 2:
            for u, y in ((5.6, -8.8), (6.5, -9.6)): s.beam(cross(a, u, y), cross(b, u, y), .18, .16, 'steel', lin('#6a7073'), caps=False)
            for i in range(a + 2, b, 4 if s.q == 0 else 9): s.beam(cross(i, 5.9, -8.95), cross(i, 6.85, -10.6), .18, .16, 'steel', lin('#5a6063'), caps=False)
def masts(s):
    """흰 돛대 셋: 양쪽 둘은 휜 관과 고리가 붙고 가운데는 줄을 늘인다. 밑에는 세모 천막"""
    W = lin('#e4e6e5')
    for k in BIG:
        i = PIERS[k]; o, t, n = fr(i); Q = lambda a, u, y: o + t * a + n * u + UP * (DK + y); mid = k == 4; H = 26.5 if mid else 25.5; N = (14, 7, 3)[s.q]; u0, u1 = (8.6, 6.4) if mid else (9.4, 2.9)
        ax = lambda v: (u0 + (u1 - u0) * (v ** (1.7 if mid else 1.05)), H * v); wid = lambda v: (1.5 if mid else 1.75) * (1 - v) ** .8 + .16
        for v0, v1 in [(j / N, (j + 1) / N) for j in range(N)]:
            (a0, y0), (a1, y1) = ax(v0), ax(v1); w0, w1 = wid(v0) / 2, wid(v1) / 2; d0, d1 = .26 * (1 - v0 * .7), .26 * (1 - v1 * .7)
            for sd in (-1, 1): s.poly([Q(sd * d0, a0 - w0, y0), Q(sd * d0, a0 + w0, y0), Q(sd * d1, a1 + w1, y1), Q(sd * d1, a1 - w1, y1)], t * sd, 'plaster', W); s.poly([Q(-d0, a0 + sd * w0, y0), Q(d0, a0 + sd * w0, y0), Q(d1, a1 + sd * w1, y1), Q(-d1, a1 + sd * w1, y1)], n * sd, 'plaster', mul(W, .92))
        s.beam(Q(0, u0, .0), Q(0, u0, .3), 2.4, 1.4, 'plaster', mul(W, .85), up=t)
        if not mid:                                                     # 북쪽으로 배가 부른 관 둘과 반고리
            tube = lambda v, d: (lambda a: Q(d * math.sin(v * math.pi) ** .6, a[0] + .55 + 2.5 * math.sin(math.pi * min(1, v * 1.02)) ** .75 * (1 - .3 * v), a[1]))(ax(v * .74))
            for d in (-.95, .95): s.pipe([tube(j / 16, d) for j in range(17)] if s.q == 0 else [tube(j / 6, d) for j in range(7)], .16 if s.q < 2 else .2, 'plaster', W, sides=(7, 4, 3)[s.q])
            for v in (.2, .34, .48, .62, .76) if s.q < 2 else (): a = ax(v * .74); p, q = tube(v, -.95), tube(v, .95); r = [Q(-.2, a[0], a[1]), p.lerp(Q(-.2, a[0], a[1]), .3) - t * .25, p, (p + q) / 2 + n * .35, q, q.lerp(Q(.2, a[0], a[1]), .3) + t * .25, Q(.2, a[0], a[1])]; s.pipe(r, .08, 'plaster', W, sides=4)
            s.pipe([Q(0, *ax(.74)), Q(.0, ax(.74)[0] - 1.1, ax(.74)[1] + .75)], .1, 'plaster', W, sides=4)
        else:
            for d, yy in [(13.5 + j * 6.6, .57 + j * .045) for j in range(5)] + [(-13.5 - j * 6.6, .57 + j * .05) for j in range(3)]: a = ax(yy); s.pipe([Q(0, *a), Q(d, HALF - .1, .3)], .022 if s.q == 0 else .05, 'steel', W, sides=4 if s.q == 0 else 3); s.beam(Q(d - .35, HALF - .1, .3), Q(d + .35, HALF - .1, .3), .3, .08, 'steel', BAR) if s.q == 0 else None
        # 세모 천막: 돛대의 두 점과 난간 모서리 두 기둥 사이
        A, B_, C, D = Q(.1, ax(.17)[0] - .5, 4.6), Q(2.9, 6.2, 3.3), Q(-2.9, 6.2, 3.3), Q(0, 3.6, 5.); g = (8, 4, 1)[s.q]
        for p, q in ((A, B_), (A, C), (D, B_), (D, C), (A, D)): s.pipe([p, q], .075, 'plaster', W, sides=(6, 4, 3)[s.q])
        for p in (B_, C): e = V((p.x, DK + .3, p.z)); s.pipe([e, p], .1, 'plaster', W, sides=(8, 5, 3)[s.q])
        for x, y, z in ((A, B_, D), (A, C, D)):
            f = lambda i, j: (x.lerp(y, i / g)).lerp(z.lerp(y, i / g), j / g) - UP * .35 * math.sin(math.pi * i / g) * math.sin(math.pi * j / g)
            for fl in (False, True): s.grid([[f(i, j) - UP * (.02 if fl else 0) for j in range(g + 1)] for i in range(g + 1)], 'plaster', lin('#e9e4d8' if not fl else '#cfc8b8'), lambda i, j: (i, j), flip=fl)
def power(s, font):
    """소수력발전소: 낮은 옥상, 하류 쪽 콘크리트 기둥 틀과 노란 크레인 보, 진입 다리"""
    P = [(62.6, 14.2), (88.2, 24.6), (99.8, -4.4), (74.2, -13.2)]; T = .2; C = lin('#bcbdb8'); s.slab([P[0], (87.2, 24.2), (98.8, -4.8), P[3]], -15, T, 'plaster', C, top=lin('#aab7bd')); o = at(*P[0]); x = (at(*P[1]) - o); L = x.length; x /= L; z = V((-x.z, 0, x.x)); z = z if z.z < 0 else -z; Q = lambda a, b, y: o + x * a + z * b + UP * y      # z 는 하류(북)
    for a in (.6, 7.1, 13.6, 20.1, L - .9): s.beam(Q(a, 5.2, -15), Q(a, 5.2, 3.4), 1.1, 1.3, 'plaster', C, up=z)
    s.beam(Q(0, 5.2, 3.6), Q(L, 5.2, 3.6), 1.5, .8, 'plaster', C); s.beam(Q(0, 3.2, 3.8), Q(L, 3.2, 3.8), 3.6, .35, 'plaster', mul(C, 1.05)); s.beam(Q(L - 1., 0, -5.6), Q(L - 1., 6, -5.6), 1.6, 18.6, 'plaster', C)
    for b in (4.2,): s.beam(Q(.8, b, 2.75), Q(L - 1.6, b, 2.75), .35, .75, 'steel', lin('#c78f22'))
    if s.q < 2:
        c = Q(11, 4.2, 2.1); s.beam(c - x * .9, c + x * .9, 1., .7, 'steel', lin('#2f6a9a')); s.pipe([c, c - UP * 9], .03, 'steel', lin('#b89a3a'), sides=4); s.beam(c - UP * 9 - x * 2.4, c - UP * 9 + x * 2.4, .5, .5, 'steel', lin('#8fa39c'))
        for a in (3.8, 10.3, 16.8, 23.): s.poly([Q(a - 2.4, .04, -15), Q(a + 2.4, .04, -15), Q(a + 2.4, .04, -2), Q(a - 2.4, .04, -2)], z, 'concrete', lin('#8d8b84'))
    s.slab([(82.2, 4.8), (89, 7.2), (91.8, -1.2), (84.8, -3.6)], T, 3.6, 'rib', lin('#c3c1b0'), top=lin('#b9b8a6'))
    # 옥상 난간, 노란 크레인, 상류 쪽 기계
    R = [at(74.2, -13., T), at(63., 14.2, T)]; railb = lambda A, B, h=1.1: ([s.pipe([A + UP * y, B + UP * y], .035 if s.q < 2 else .08, 'steel', BAR, sides=4) for y in ((.4, .75, h) if s.q < 2 else (h,))], [s.beam(A.lerp(B, k / max(1, round((B - A).length / 2))), A.lerp(B, k / max(1, round((B - A).length / 2))) + UP * h, .06, .06, 'steel', BAR, caps=False) for k in range(round((B - A).length / 2) + 1)] if s.q < 2 else None)
    railb(*R); railb(at(99., -4.4, T), at(88, 23.2, T)); c = at(72.2, -8., T)
    s.beam(c + UP * .2, c + UP * 3.4, .9, .9, 'steel', lin('#c78a1f')); s.beam(at(74.2, -11.4, T + 3.2), at(70.2, -1.8, T + 3.9), .7, .8, 'steel', lin('#d0921f'))
    if s.q < 2:
        for e, n in ((77.6, -9.6), (85.6, -6.8), (94., -3.6)): c = at(e, n, T); s.beam(c - x * 2.7 + UP * .5, c + x * 2.7 + UP * .5, 2.2, 1., 'steel', lin('#cfd4d4')); [s.pipe([c + x * a - z * .8 + UP * 1.1, c + x * a + z * .8 + UP * 1.5], .28, 'steel', lin('#9ba6a8'), sides=8, caps=True) for a in (-1.8, 0, 1.8)]
    A, B = at(27.5, -9.6), at(65.8, 3.4); u = (B - A).normalized(); v = u.cross(UP); s.beam(A - UP * .45, B - UP * .45, 5.4, .8, 'concrete', C); s.beam(A - UP * 1.2, B - UP * 1.2, 3., .9, 'concrete', DARK)
    for d in (-2.6, 2.6): railb(A + v * d, B + v * d, 1.2); s.beam(A + v * d + UP * .1, B + v * d + UP * .1, .25, .25, 'concrete', C)
    for f in (.3, .68): p = A.lerp(B, f); s.pipe([p - UP * 15, p - UP * 1.5], .9, 'concrete', C, sides=(14, 8, 5)[s.q])
# ================================================================ 문화관
def leaf(P0, P1, H, tail=None):
    """잎 모양 지붕: 바깥 선과 안쪽 선(참고 자료의 점 그대로). tail 은 땅에 닿지 않고 들린 남쪽 끝의 가장자리 높이: [(바깥 선의 E, 높이)]"""
    f = lambda P: [(p[0], p[1]) for p in spline(P, 1.)]; A, B = f(P0), f(P1); g = lambda L, t: (lambda x: (L[int(x)][0] + (L[min(len(L) - 1, int(x) + 1)][0] - L[int(x)][0]) * (x % 1), L[int(x)][1] + (L[min(len(L) - 1, int(x) + 1)][1] - L[int(x)][1]) * (x % 1)))(t * (len(L) - 1))
    def pt(t, w, d=0.):
        a, b = g(A, t), g(B, t); q = max(0, math.sin(math.pi * min(1, max(0, t)))) ** .62; y = GH - .3 + (H - GH) * q * (.9 + .13 * math.sin(math.pi * min(1, w * 1.02)) + .0 * w) - .9 * max(0, (t - .94) / .06)
        if tail and t > .5 and a[0] > tail[0][0]: v = min(1, (a[0] - tail[0][0]) / 4); y += (pw(tail, a[0]) * (1 + .144 * math.sin(math.pi * min(1, max(0, w)))) - y) * v
        return at(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, y - d)
    return pt
WEST_ = leaf([(-105.2, 85.8), (-108.2, 76), (-109.8, 65), (-109, 54), (-106, 44), (-100.4, 31.5), (-93, 23.5), (-84, 18.2), (-75, 15), (-65, 13.2)], [(-103.8, 85.5), (-102.3, 77), (-99.6, 66), (-95, 55.5), (-90, 47), (-85, 38.5), (-79.5, 31), (-73, 24), (-68, 19.2), (-63.3, 14.8)], 20., [(-90, 15), (-86.8, 14), (-80.6, 10.8), (-71.6, 7.), (-65, 4.5)])   # 남쪽 끝은 참고 자료(2015-08)의 처마 선 다섯 자리에서 쟀다
EAST_ = leaf([(-94.8, 96.6), (-86, 90), (-76.5, 80), (-69.5, 69), (-64.8, 58), (-63.2, 49), (-63.8, 40), (-66, 32), (-70, 25)], [(-96.4, 95.4), (-92.5, 88), (-88, 77.5), (-84, 67), (-80.6, 56.5), (-77.4, 46), (-74.6, 36), (-73, 29), (-71.8, 25)], 19.6)
def hall(s):
    W, R = lin('#eef0f0'), lin('#cfd5d8'); N, M = (40, 20, 8)[s.q], (8, 4, 2)[s.q]
    for sg, pt in ((1, WEST_), (-1, EAST_)):
        P = lambda i, j, d=0.: pt(i / N, j / M, d)
        for d in (0, .7): s.grid([[P(i, j, d) for j in range(M + 1)] for i in range(N + 1)], 'rib' if d == 0 else 'steel', R if d == 0 else lin('#4c5256'), lambda i, j: (i * 1.8, j * 1.4), flip=(sg > 0) == (d == 0))
        if sg > 0: s.poly([P(N, j) for j in range(M + 1)] + [P(N, j, .7) for j in range(M, -1, -1)], at(.75, -.66), 'plaster', W)   # 들린 남쪽 끝의 마구리
        for j, w in ((0, 1), (M, -1)): s.grid([[P(i, j, 0), P(i, j, .7)] for i in range(N + 1)], 'plaster', W, lambda i, k: (i, k * .3), flip=(sg > 0) != (w > 0))
    # 두 겹 유리띠를 두른 몸체: 지붕의 바깥 선 안쪽을 따라간다
    m = (22, 12, 6)[s.q]; pl = lambda pt, t, w: (lambda p: (p.x / .99854, -p.z / .99989))(pt(t, w)); END = [(-83., 24.), (-76.6, 27.4), (-81.5, 35.2), (-75.5, 37.8), (-73.4, 35.2)]; B = [pl(WEST_, .22 + .5 * i / m, .2 + .25 * min(1, max(0, i / m - .3) / .5)) for i in range(m + 1)] + END + [pl(EAST_, .86 - .64 * i / m, .25 - .05 * i / m) for i in range(m + 1)]; FIX = range(m + 1, m + 6);   # END: 서쪽 몸체의 남쪽 벽, 두 지붕 사이로 물러난 유리 벽, 동쪽 몸체의 남쪽 벽(참고 자료의 방위)
    c = (sum(p[0] for p in B) / len(B), sum(p[1] for p in B) / len(B)); fl = lambda p, k: (c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k)
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(B, B[1:] + B[:1])); SIDE = 1 if area > 0 else -1   # 오목한 자리가 있어 바깥쪽은 도는 방향으로 정한다
    lv = [(GH - 1.8, .94, None), (GH + 2.8, .965, ('glass', lin('#1b2429'))), (GH + 4., .985, ('plaster', W)), (GH + 7., .99, ('glass', lin('#23435c'))), (GH + 9., 1.01, ('plaster', W))]
    for (y0, k0, _), (y1, k1, (mat, tint)) in zip(lv, lv[1:]):
        for i, (a, b) in enumerate(zip(B, B[1:] + B[:1])):
            ka, kb = [((1, 1) if j % len(B) in FIX else (k0, k1)) for j in (i, i + 1)]; p, q = at(*fl(a, ka[0]), y0), at(*fl(b, kb[0]), y0); r, u = at(*fl(b, kb[1]), y1), at(*fl(a, ka[1]), y1); nn = (q - p).cross(UP); nn = nn * SIDE; end = i == len(B) - 1; so = i in (m + 1, m + 5); s.poly([p, q, r, u], nn, 'plaster' if so else 'glass' if end else mat, lin('#a9adaf') if so else lin('#22343c') if end else tint)   # 남쪽 벽은 창 없는 잿빛 판(참고 자료)
            if s.q == 0:
                L = (q - p).length; g = max(1, round(L / 1.6)); e = nn.normalized() * .03
                for j in range(0 if so else g + (1 if i in (m, len(B) - 1) else 0)): a_, b_ = p.lerp(q, j / g) + e, u.lerp(r, j / g) + e; s.beam(a_, b_, .05, .05, 'steel', lin('#3d4a52') if mat == 'glass' else lin('#b3b8ba'), caps=False)
    T = [at(*fl(p, 1. if j in FIX else 1.01), GH + 8.8) for j, p in enumerate(B)]
    if s.q == 0:   # 남쪽 벽의 판 이음매: 가로 여섯, 세로 둘
        a, b = B[m + 1], B[m + 2]; o = at(b[1] - a[1], a[0] - b[0]).normalized() * .02 * SIDE
        for h in range(1, 7): s.beam(at(*a, GH - 1.2 + h * 1.55) + o, at(*b, GH - 1.2 + h * 1.55) + o, .04, .04, 'steel', lin('#7f8587'), caps=False)
        for k in (1 / 3, 2 / 3): e = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); s.beam(at(*e, GH - 1.5) + o, at(*e, GH + 9) + o, .04, .04, 'steel', lin('#7f8587'), caps=False)
    s.poly(T, UP, 'concrete', lin('#9fa09b'))
    # 지붕을 받치는 흰 V 기둥
    if s.q < 2:
        for pt, k in ((WEST_, 7), (EAST_, 7)):
            for i in range(k):
                t = .2 + .6 * i / (k - 1); b = pl(pt, t, .3); b = at(*fl(b, .97), GH + 8.9); [s.pipe([b, pt(t + d, w, .6)], .2, 'plaster', W, sides=(8, 5)[s.q]) for d, w in ((-.045, .22), (.045, .22))]
        for pt, t, w in ((EAST_, .92, .45), (WEST_, .08, .5), (EAST_, .07, .5)):   # 남쪽과 북쪽 어귀의 가지 기둥
            b = pt(t, w); b = V((b.x, GH if t < .5 else rise(b.x / .99854, -b.z / .99989), b.z)); [s.pipe([b, pt(t + d, w + e, .6)], .17, 'plaster', W, sides=(8, 5)[s.q]) for d, e in ((-.03, -.25), (.02, -.2), (-.03, .25), (.02, .2))]
        # 남쪽 지붕 끝을 받치는 굵은 Y 기둥(참고 자료 2015-08): 한 줄기가 3m 위에서 넷으로 벌어진다. 굵기는 어림
        # 자리는 참고 자료의 방위 18도와 지붕 밑의 가운데가 만나는 곳이다
        under = lambda e, n: min((WEST_(.75 + .25 * i / 50, j / 10, .6) for i in range(51) for j in range(11)), key=lambda p: math.hypot(p.x - e, -p.z - n))
        E0, N0 = -69.1, 17.; b = at(E0, N0, rise(E0, N0)); ST = lin('#d3d6d4'); s.pipe([b - UP * .3, b + UP * .4], .62, 'concrete', lin('#b0afa8'), sides=(16, 8)[s.q]); s.pipe([b + UP * .3, b + UP * 2.2], .33, 'plaster', ST, sides=(16, 8)[s.q])
        for e, n in ((-71.2, 16.1), (-70.6, 18.9), (-67.2, 15.3), (-67., 17.)): s.pipe([b + UP * 2.05, under(e, n)], .24, 'plaster', ST, sides=(12, 6)[s.q])
    # 전망대: 흰 몸통, 노랑·하양·파랑 띠, 벌어지는 유리 방, 흰 테
    # 자리는 참고 자료의 둥근 지붕 가운데, 높이는 참고 자료 세 자리(문화관에서 84, 96, 104m)에서 재어 서로 1.5m 안
    X = (-87., 62.2); n = (40, 20, 10)[s.q]; rg = lambda r, y: [at(X[0] + r * math.cos(j * math.tau / n), X[1] + r * math.sin(j * math.tau / n), y) for j in range(n + 1)]; GL = lin('#6d978d'); PG = lin('#dfeae2')
    S = [((3.3, GH), (3.3, 27.0), 'plaster', W), ((4.0, 27.0), (4.0, 27.9), 'plaster', lin('#c98d2b')), ((3.7, 27.9), (3.7, 28.1), 'plaster', W), ((4.05, 28.1), (4.05, 28.7), 'plaster', lin('#9fc3d8')), ((3.9, 28.7), (3.9, 29.4), 'plaster', lin('#3f5f90')), ((4.6, 29.4), (5.7, 30.6), 'plaster', W), ((5.7, 30.6), (6.3, 31.), 'plaster', PG), ((6.5, 31.), (6.75, 33.3), 'plaster', PG), ((6.55, 33.3), (7.05, 36.9), 'glass', GL), ((7.15, 36.9), (6.75, 38.4), 'plaster', PG)]
    for (r0, y0), (r1, y1), mat, c_ in S: s.grid([rg(r0, y0), rg(r1, y1)], mat, c_, lambda i, j: (j * .6, i * 2), wrap=True, flip=False)
    for r, y in ((3.85, 27.), (3.9, 28.1), (4.5, 29.4), (6.4, 31.), (7., 36.9)): s.poly(rg(r + .1, y - .02)[:n], -UP, 'plaster', mul(W, .75)); s.poly(rg(r + .1, y)[:n], UP, 'plaster', W)
    s.poly(rg(6.75, 38.4)[:n], UP, 'concrete', lin('#a7a69c')); s.beam(at(X[0] - 1.4, X[1] + 2.8, 39.3), at(X[0] + .9, X[1] - 3.4, 39.3), 3., 1.9, 'plaster', W)
    if s.q < 2:
        for j in range(0, n, 1 if s.q == 0 else 2): a = j * math.tau / n; s.beam(at(X[0] + 6.58 * math.cos(a), X[1] + 6.58 * math.sin(a), 33.3), at(X[0] + 7.08 * math.cos(a), X[1] + 7.08 * math.sin(a), 36.9), .07, .07, 'plaster', lin('#4f6a68'), caps=False)
def grounds(s):
    """잔디밭 가의 자연석 축대, 벽돌 계단, 연못, 둥근 화단"""
    # 잔디밭 가의 자연석 축대(참고 자료 2015-08): 짙고 옅은 잿빛의 모난 돌(폭 0.6~1.5m)을 두세 켜로 세워 쌓고 켜마다 조금 물린다. 돌 하나하나는 어림
    r = s.r; ROCK = [lin(c) for c in ('#7c7f81', '#929494', '#66696b', '#8b8880', '#727577', '#a3a29d')]; rows = ((-.12, .3, .37), (.5, .27, .33), (1.02, .24, .24)) if s.q < 2 else ((.3, .8, 1.),)
    def stone(c, d, L, D, H):
        """모난 돌: 네 귀를 조금씩 깎은 덩어리의 꼭짓점을 흔들어 면마다 기울기가 다르다"""
        u = d.cross(UP); K = ((-1, .86), (-.35, 1.02), (.35, .92), (1, .58)) if s.q == 0 else ((-1, .95), (1, .8)); C = [(-1, -.62), (-.7, -1), (.72, -1), (1, -.55), (1, .66), (.62, 1), (-.66, 1), (-1, .6)] if s.q < 2 else [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        T = r.choice(ROCK); shade = r.uniform(.8, 1.12); jit = [(r.uniform(.74, 1.12), r.uniform(.8, 1.12)) for _ in C]; tilt = r.uniform(-.24, .24)
        Q = [[c + d * x * w * L * j[0] * r.uniform(.95, 1.05) + u * z * w * D * j[1] * r.uniform(.94, 1.06) + UP * (H * k + x * L * tilt + r.uniform(-.03, .03)) for (x, z), j in zip(C, jit)] for k, w in K]; m = len(C)
        for a, b in zip(Q, Q[1:]):
            for i in range(m): q = [a[i], a[(i + 1) % m], b[(i + 1) % m], b[i]]; n = (q[1] - q[0]).cross(q[3] - q[0]); n = n if n.dot(sum(q, V()) / 4 - c) > 0 else -n; s.poly(q, n, 'concrete', mul(T, shade * r.uniform(.8, 1.12)))
        s.poly(Q[-1], UP, 'concrete', mul(T, shade * 1.1))
    P = spline([(-24.7, 116.7), (-17.2, 94), (-10.1, 71.1), (-4.4, 53)], .1)
    for y0, hw, hh in rows:
        x = r.uniform(0, .4)
        while x < len(P) * .1 - 1.:
            L = r.choice((.3, .42, .5, .58, .72)) * r.uniform(.9, 1.1) * (2. if s.q == 2 else 1); p = P[min(len(P) - 1, int((x + L) * 10))]; H = hh * r.uniform(.68, 1.2)
            d = V((p[2], 0, -p[3])); w = d.cross(UP); w = w if w.x < 0 else -w
            if y0 < 1 or r.random() < .62: stone(at(p[0], p[1], y0 + H * .85) + w * (y0 * .5 + r.uniform(-.09, .09)), (d + w * r.uniform(-.28, .28)).normalized(), L * 1.06, hw * r.uniform(.8, 1.15), H)   # 맨 위 켜는 군데군데 빠져 풀이 보인다
            x += L * 1.98
    # 벽돌 마당과 길 사이의 둥근 돌기둥(참고 자료): 높이 0.7m, 위로 갈수록 가늘다
    for q in spline([(-71.4, 7.3), (-74, 7.1), (-77.4, 9.1), (-80.8, 11.), (-84.8, 13.3)], 1.9): c = at(q[0], q[1], 0); ST = lin('#b9b8b2'); s.pipe([c - UP * .1, c + UP * .56], .19, 'concrete', ST, sides=(12, 6, 4)[s.q], r1=.13); s.pipe([c + UP * .56, c + UP * .7], .14, 'concrete', mul(ST, 1.06), sides=(12, 6, 4)[s.q], r1=.09)
    # 벽돌 계단(참고 자료): 낮은 다섯 단을 오르면 넓은 참, 다시 다섯 단. 단 끝은 짙은 벽돌이고 가운데 두 줄에 쇠 난간이 있다
    A, B = at(-45.6, 145.4), at(-31.2, 119.4); x = (B - A).normalized(); z = V((-x.z, 0, x.x)); z = z if z.x > 0 else -z; RI, TR, LAND = .1735, .36, 1.5; BK, ED = lin('#d08a6c'), lin('#bf7a62'); off = 0.; prof = []
    for k in range(10):
        w = TR + (LAND if k == 5 else 0); y = 1.735 - RI * (k + 1); prof.append((off, w, y)); off += w
    for o, w, y in prof[:-1]:
        s.poly([A + z * o + UP * y, B + z * o + UP * y, B + z * (o + w) + UP * y, A + z * (o + w) + UP * y], UP, 'redbrick', BK)
        s.poly([A + z * (o + w - .07) + UP * (y + .004), B + z * (o + w - .07) + UP * (y + .004), B + z * (o + w) + UP * (y + .004), A + z * (o + w) + UP * (y + .004)], UP, 'concrete', ED)
        s.poly([A + z * (o + w) + UP * (y - RI), B + z * (o + w) + UP * (y - RI), B + z * (o + w) + UP * y, A + z * (o + w) + UP * y], z, 'redbrick', ED)
    s.poly([A + UP * (1.735 - RI), B + UP * (1.735 - RI), B + UP * 1.76, A + UP * 1.76], z, 'redbrick', ED)
    for e in (A, B):                                                                          # 옆 막음
        for o, w, y in prof[:-1]: s.poly([e + z * o - UP * .5, e + z * (o + w) - UP * .5, e + z * (o + w) + UP * y, e + z * o + UP * y], x * (1 if e is B else -1), 'redbrick', BK)
    if s.q < 2:
        ST = lin('#b9b2a4'); W = (B - A).length
        for t in (.3, .68):
            c = A + x * (W * t); h = [(0., 1.735), (prof[4][0] + TR, prof[4][2]), (prof[5][0] + LAND, prof[5][2]), (off - TR, 0.)]
            for (o0, y0), (o1, y1) in ((h[0], h[1]), (h[2], h[3])):
                for o, y in ((o0, y0), (o1, y1)): s.beam(c + z * o + UP * (y - .1), c + z * o + UP * (y + .92), .09, .09, 'steel', ST)
                for g in (.25, .42, .59, .76, .9): s.pipe([c + z * o0 + UP * (y0 + g), c + z * o1 + UP * (y1 + g)], .022 if g < .9 else .035, 'steel', ST, sides=6)
        for c in (A + x * 1.2 - z * .9, A + x * (W * .49) - z * .9, B - x * 1.2 - z * .9): s.pipe([c + UP * 1.75, c + UP * 1.85, c + UP * 2.4, c + UP * 2.46], .24, 'plaster', lin('#a9714f'), sides=14, r1=.42)   # 큰 화분
    s.slab([(-56.2, 35.4), (-11.4, 37.8), (-46.2, 18.6)], GH - .5, GH + .45, 'concrete', lin('#55585a'), top=lin('#5b5e60')); s.poly([at(-54.6, 34.6, GH + .47), at(-15.6, 36.8, GH + .47), at(-45.6, 20.4, GH + .47)], UP, 'glass', lin('#33474f'))
    for k in range(1, 8): f = k / 8; a, b = at(-54.6 + 39 * f, 34.6 + 2.2 * f, GH + .5), at(-45.6 + 30 * f, 20.4 + 16.4 * f, GH + .5); s.beam(a, b, .22, .06, 'plaster', lin('#c9cfcf'), caps=False)
    n = (32, 18, 10)[s.q]
    for c, ro in (((-120, 146.2), 6.), ((-88.6, 107.6), 6.4)): p = [(c[0] + ro * math.cos(j * math.tau / n), c[1] + ro * math.sin(j * math.tau / n)) for j in range(n)]; [s.beam(at(*a, 1.95), at(*b, 1.95), .35, .5, 'concrete', lin('#a5a49d'), caps=False) for a, b in zip(p, p[1:] + p[:1])]; s.poly([at(*q, 2.02) for q in p], UP, 'plaster', lin('#66733f'))
    # 잔디밭의 새 조형물: 휜 쇠막대 다섯과 그 끝의 새 일곱(참고 자료 2015-08). 자리와 키는 사진 한 장에서 잰 어림이고, 최근 참고 자료에서는 또렷하지 않다
    IR = lin('#4d443c'); z0 = 1.2; vx, vy = -.59, .81                                          # 사진에서 오른쪽
    def bird(p, a, L=.62):
        f = V((math.cos(a), 0, -math.sin(a))); s.pipe([p - f * L * .62, p - f * L * .2 + UP * .03, p + f * L * .2 + UP * .05], .012, 'steel', IR, sides=(6, 4, 3)[s.q], r1=.1); s.pipe([p + f * L * .2 + UP * .05, p + f * L * .3 + UP * .02], .1, 'steel', IR, sides=(6, 4, 3)[s.q], r1=.03)
        if s.q < 2: s.pipe([p + f * L * .22 + UP * .05, p + f * L * .36 + UP * .16, p + f * L * .34 + UP * .27, p + f * L * .52 + UP * .25], .02, 'steel', IR, sides=4)
    for (e, n), Q, B in (((-11.4, 50.6), [(0, 0), (-.18, 1.2), (-.2, 2.6), (-.16, 3.5), (-.02, 4.2), (.04, 4.55)], [((.0, 4.6), 2.2), ((.06, 3.95), -1.)]), ((-12.2, 51.4), [(0, 0), (.16, 1.2), (.1, 2.3), (.12, 3.45)], [((.12, 3.5), .6)]),
                         ((-12.5, 51.8), [(0, 0), (.14, 1.6), (.02, 3.2), (-.2, 4.6), (-.34, 5.5), (-.28, 5.9)], [((-.26, 5.95), 2.2), ((-.02, 4.15), 2.2)]), ((-13.5, 53.1), [(0, 0), (.4, 1.1), (1.2, 2.4), (2., 3.3), (2.9, 3.9), (3.5, 4.2)], [((3.6, 4.25), 2.2), ((2.9, 4.75), 2.)]), ((-14, 53.9), [(0, 0), (.25, 1.2), (.75, 2.8), (1.3, 3.7), (2.3, 4.4), (3.6, 4.4)], [((4.1, 4.5), 1.4)])):
        w = lambda q: at(e + vx * q[0], n + vy * q[0], z0 + q[1]); s.pipe([w((0, -.8))] + [w(q) for q in Q], .055, 'steel', IR, sides=(7, 5, 3)[s.q], r1=.025); [bird(w(q), a) for q, a in B]
# 문화관 남쪽 벽돌 마당이 자전거길에 닿는 선. 참고 자료에서는 길과 같은 높이로 이어지고 둥근 돌기둥이 늘어서 있다
APRON = [(-65, 12.8), (-68, 8.2), (-70.6, 6.9), (-74, 6.6), (-77.6, 8.7), (-81, 10.6), (-85, 12.9), (-89, 15), (-92, 15.8)]
def rise(e, n):
    """마당 높이: 길 가에서 0, 20m 안쪽에서 문화관 바닥(GH). 사이의 비탈은 어림"""
    d = 99.
    for (a, b), (c, f) in zip(APRON[2:], APRON[3:]): q = ((e - a) * (c - a) + (n - b) * (f - b)) / ((c - a) ** 2 + (f - b) ** 2); q = min(1, max(0, q)); d = min(d, math.hypot(e - a - (c - a) * q, n - b - (f - b) * q))
    q = min(1, d / 20); return .03 + (GH - .03) * q * q * (3 - 2 * q)
def yard(s):
    """문화관 둘레의 붉은 벽돌 길, 바둑판 광장, 둥근 광장. 높이는 인증센터 길에서 위로 1.75~2.2m"""
    BR = lin('#bf6a4a'); T = lin('#dc9f76'); y = 1.75
    E = [(-104, 101), (-92, 101.4), (-80, 95), (-70, 84), (-62.5, 70), (-58.6, 56), (-58, 44), (-60, 30), (-62, 16), *APRON, (-101, 23), (-111, 37), (-118, 51), (-119, 66), (-116, 84), (-112, 96)]; sheet(s, E, 'redbrick', lambda e, n: mul(BR, .9 + .3 * noise.noise(V((e * .1, n * .1, 3.)))), rise, 2.4, .6)
    sheet(s, [(-108.5, 104.4), (-45.8, 145.6), (-31.4, 119.2), (-73.5, 90.2), (-80, 96.6), (-92, 102.4), (-104, 102.4)], 'redbrick', T, y + .012, 3., .3); sheet(s, [(-44.6, 146.4), (-32.6, 151.6), (-21.6, 119.4), (-29.4, 118.8)], 'redbrick', BR, .02, 3.)
    # 바둑판 줄
    A, B, C = V((-108.5, 104.4, 0)), V((-45.8, 145.6, 0)), V((-31.4, 119.2, 0)); u = B - A; v = C - B
    for j in range(1, 24): p = A + u * j / 24; w0, w1 = (0, 1) if j > 12 else (0, .35 + j * .054); q = p + v * w1; sheet(s, offset([(p.x, p.y), (q.x, q.y)], .14) + offset([(p.x, p.y), (q.x, q.y)], -.14)[::-1], 'concrete', lin('#86604e'), y + .025, 9.)
    for j in range(1, 9): p = A + v * j / 9 + u * (.0 if j < 3 else (j - 2) * .056); q = B + v * j / 9; sheet(s, offset([(p.x, p.y), (q.x, q.y)], .14) + offset([(p.x, p.y), (q.x, q.y)], -.14)[::-1], 'concrete', lin('#86604e'), y + .025, 12.)
    for c, r0, col in (((-120, 146.2), 13.5, '#bf6a4a'), ((-88.6, 107.6), 10., '#a7aca8')): sheet(s, [(c[0] + r0 * math.cos(j * math.tau / 40), c[1] + r0 * math.sin(j * math.tau / 40)) for j in range(40)], 'redbrick' if r0 > 12 else 'concrete', lin(col), y + .035, 3., .3)
    sheet(s, [(-58.6, 42), (-2.6, 46.6), (0.4, 40), (-6, 33), (-22, 21.6), (-36, 15), (-50, 12.4), (-64, 14), (-60, 30)], 'redbrick', BR, lambda e, n: (lambda t: -.06 + (GH + .04) * t * t * (3 - 2 * t))(min(1, max(0, (((2.2 - e) * .953 + (41.6 - n) * .304) - 1) / 22))), 1.6, .3)
# ================================================================ 인증센터와 자전거길
def floor(s):
    """동쪽 끝 마당"""
    # 자전거길과 갈림 자리의 바닥은 게임이 노선과 참고 자료대로 깐다. 길 서쪽의 쇠 배수 덮개도 노선을 따라 namhangang-67-south.ts 가 놓는다
    # 동쪽 끝 마당과 급한 비탈길(널을 박은 콘크리트)
    sheet(s, [(470.9, 117.0), (474.1, 107.9), (485.4, 113.6), (483.5, 121.1), (480.7, 125.2), (476.7, 124.6), (471.7, 122.4)], 'concrete', AS, DK, 3., .5)
RAMP = [(478.7, 124.1, 5.58), (478.5, 125.8, 5.56), (475.9, 131.7, 5.17), (470.2, 136.1, 4.27), (464.8, 137.3, 3.64), (461.3, 134.7, 2.65), (460.0, 129.7, 2.04), (459.9, 120.3, 0.97), (460.2, 108.3, -0.37), (460.8, 100.3, -1.25), (461.2, 90.3, -2.23), (461.2, 76.3, -3.61), (461.9, 66.3, -4.61), (464.3, 56.3, -5.65), (466.8, 46.2, -6.67), (469.4, 36.2, -7.52)]
def ramp(s):
    P = spline([p[:2] for p in RAMP], 1.); L = [0]; [L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1])) for a, b in zip(P, P[1:])]; K = [(L[min(range(len(P)), key=lambda i: math.hypot(P[i][0] - e, P[i][1] - n))], y) for e, n, y in RAMP]; st = (1, 3, 8)[s.q]; I_ = list(range(0, len(P), st)); I_ = I_ if I_[-1] == len(P) - 1 else I_ + [len(P) - 1]
    Q = lambda i, u, y=0.: at(P[i][0] - P[i][3] * u, P[i][1] + P[i][2] * u, pw(K, L[i]) + y); C = lin('#aeaca4')
    s.grid([[Q(i, u) for u in (-1.75, 0, 1.75)] for i in I_], 'concrete', C, lambda a, b: (L[I_[a]] / 2.4, b * .8), flip=True)
    for sd in (-1, 1):
        for (u0, y0), (u1, y1), fl in (((1.75, 0), (1.75, .45), sd > 0), ((1.75, .45), (2.15, .45), sd > 0), ((2.15, .45), (2.15, -1.6), sd > 0)): s.grid([[Q(i, sd * u0, y0), Q(i, sd * u1, y1)] for i in I_], 'concrete', C, lambda a, b: (L[I_[a]] / 2.4, b * .5), flip=fl)
    if s.q < 2:
        for i in range(2, len(P) - 1, 1 if s.q == 0 else 3): s.beam(Q(i, -1.6, .02), Q(i, 1.6, .02), .1, .05, 'wood', lin('#4f3d33'), caps=False)
        for i in range(1, len(P) - 3, 3):                                                                         # 강 쪽의 반짝이는 문 모양 난간
            a, b = Q(i, -1.95, .45), Q(min(len(P) - 1, i + 2), -1.95, .45); s.pipe([a, a + UP * .62, a.lerp(b, .12) + UP * .8, a.lerp(b, .88) + UP * .8, b + UP * .62, b], .06, 'steel', lin('#d2d5d6'), sides=(8, 4)[s.q])
    # 동쪽 어도와 다리 끝 옹벽
    WR, WL = [(444.7, 97.5), (446.6, 85.4), (447.7, 66.4), (450.8, 51.4), (455.6, 34.3), (460.4, 19.3), (465.3, 5.2)], [(455.9, 100.3), (458.2, 91.3), (459.0, 71.3), (461.8, 56.3), (466.6, 36.2), (472.5, 20.2), (477.7, 3.7)]
    for W_, y in ((WR, -11.), (WL, -11.2)):
        for a, b in zip(W_, W_[1:]): s.beam(at(*a, y), at(*b, y), .6, 7., 'concrete', C)
    s.beam(at(*WR[-1], -11), at(*WL[-1], -11.2), .6, 7., 'concrete', C)
    fl = lambda W_, t: (lambda x: (W_[int(x)][0] + (W_[int(x) + 1][0] - W_[int(x)][0]) * (x % 1), W_[int(x)][1] + (W_[int(x) + 1][1] - W_[int(x)][1]) * (x % 1)))(min(5.999, t * 6))
    for i in range(6): a, b = [at((fl(WR, t)[0] + fl(WL, t)[0]) / 2, (fl(WR, t)[1] + fl(WL, t)[1]) / 2, -13) for t in (i / 6, (i + 1) / 6)]; s.beam(a, b, 11, 2.6, 'concrete', lin('#5d605a'))
    if s.q < 2:
        n = 38 if s.q == 0 else 19
        for k in range(n): t = (k + .5) / n; a, b = at(*fl(WR, t), -10.6), at(*fl(WL, t), -10.6); [s.beam(a.lerp(b, u), a.lerp(b, u + .13), .5, 2.2, 'concrete', lin('#9a978d')) for u in ((.05, .32, .58, .83) if k % 2 else (.18, .45, .71))]
    s.slab([(471.5, 118.2), (474.4, 110.0), (485.0, 113.1), (483.1, 121.1), (478.0, 125.5)], -9, DK - .1, 'concrete', C)
def cert(s, font):
    """안내 기둥 둘, 정자, 디딤돌, 거치대 지붕, 부스 자리, 안내판 넷, 통나무 울, 가로등, 파란 표지"""
    W = lin('#d3d8dd'); NA = lin('#1c2f63'); z = V((.55, 0, .83)).normalized(); w = UP.cross(z).normalized()
    p = at(-1.4, 12.6); s.beam(p, p + UP * 2.65, 1.0, .42, 'plaster', W, up=z); s.beam(p + w * .75 + UP * 1.0 + z * .3, p + w * .75 + UP * 2.15 + z * .3, 1.6, .08, 'steel', lin('#8a9093'), up=z); F = lambda a, b, e=.345: p + w * (.75 + a) + UP * b + z * e; s.poly([F(-.76, 1.03), F(.76, 1.03), F(.76, 2.12), F(-.76, 2.12)], z, 'plaster', lin('#d5dbd8'))
    if s.q == 0: [s.poly([F(a0, b0, .35), F(a1, b0, .35), F(a1, b1, .35), F(a0, b1, .35)], z, 'plaster', lin(h)) for a0, a1, b0, b1, h in ((-.68, -.2, 1.62, 2.04, '#9fb8c4'), (-.1, .68, 1.5, 2.04, '#c4cbb4'), (-.68, -.2, 1.12, 1.52, '#c9c7bb'), (-.1, .3, 1.1, 1.42, '#aebfc9'), (.36, .68, 1.1, 1.42, '#c7c1a8'))]
    s.beam(p + w * -.42 + UP * 2.3 + z * .22, p + w * -.42 + UP * 2.6 + z * .22, .08, .02, 'plaster', lin('#c9982b'), up=z); p = at(.6, 14.2); s.beam(p, p + UP * 2.95, .86, .34, 'steel', NA, up=z); G_ = lambda a, b: p + z * .178 + w * a + UP * b; s.text('종합안내', font, .17, lambda a, b: G_(a, 2.1 + b), lin('#e6e6e4'), 'plaster', gap=.17)
    if s.q < 2: s.pipe([G_(.18 * math.cos(k * math.tau / 20), 2.52 + .18 * math.sin(k * math.tau / 20)) for k in range(21)], .018, 'plaster', lin('#d9a12b'), sides=4); s.text('i', font, .26, lambda a, b: G_(a, 2.52 + b), lin('#d9a12b'), 'plaster')
    # 팔각 정자와 난간
    C, WD_ = (-4., 18.9), lin('#5a3f33'); o = lambda r, k, y: at(C[0] + r * math.cos((k + .5) * math.pi / 4), C[1] + r * math.sin((k + .5) * math.pi / 4), y)
    for k in range(8):
        a, b = o(2.1, k, 0), o(2.1, k + 1, 0); s.beam(a, a + UP * 2.6, .2, .2, 'wood', WD_); s.beam(a + UP * 2.5, b + UP * 2.5, .14, .26, 'wood', WD_); s.beam(a + UP * 2.2, b + UP * 2.2, .08, .08, 'wood', WD_); s.poly([o(2.75, k, 2.55), o(2.75, k + 1, 2.55), at(*C, 3.75)], (o(1, k, 0) + o(1, k + 1, 0)) / 2 - at(*C) + UP * 2., 'wood', lin('#6a6460')); s.poly([o(2.75, k, 2.53), o(2.75, k + 1, 2.53), at(*C, 2.7)], -UP, 'wood', mul(WD_, .8)); s.poly([o(2.1, k, .28), o(2.1, k + 1, .28), at(*C, .28)], UP, 'wood', lin('#6e5a4e'))
        if k not in (6,):
            s.beam(a + UP * .95, b + UP * .95, .1, .08, 'wood', WD_); s.beam(a + UP * .4, b + UP * .4, .08, .08, 'wood', WD_)
            if s.q < 2: [s.beam(a.lerp(b, j / 10) + UP * .4, a.lerp(b, j / 10) + UP * .95, .04, .04, 'wood', WD_, caps=False) for j in range(1, 10, 1 if s.q == 0 else 2)]
    # 디딤돌: 부스 앞 바닥과 정자로 가는 길
    if s.q < 2:
        SL = lin('#a5a7a4'); [s.beam(at(-3.7 + i * .72 - j * .36, 6.9 + i * .44 + j * .62, .02), at(-3.2 + i * .72 - j * .36, 7.2 + i * .44 + j * .62, .02), .5, .06, 'concrete', mul(SL, s.r.uniform(.88, 1.1))) for i in range(7) for j in range(3)]; [s.beam(at(1.4 - k * .52 + d * .5, 10.6 + k * .86 + d * .3, .02), at(1.4 - k * .52 + d * .5 + .45, 10.6 + k * .86 + d * .3 + .27, .02), .55, .06, 'concrete', mul(SL, s.r.uniform(.88, 1.1))) for k in range(8) for d in (-.6, .6)]
    # 거치대의 휜 지붕
    c = at(-1.9, 9.3); a = V((.65, 0, -.76)); b = V((-.76, 0, -.65)); n = (10, 6, 3)[s.q]; arc = lambda j, d: (lambda t: c + a * d + b * (1.15 - 1.75 * t ** 1.5) + UP * (2.35 * math.sin(min(1, t * 1.25) * math.pi / 2) ** .85 + .12 * t))(j / n)
    for d in (-.85, .85): s.pipe([arc(j, d) for j in range(n + 1)], .05, 'steel', lin('#6d5c50'), sides=(7, 4, 3)[s.q])
    for fl in (False, True): s.grid([[arc(j, d) - UP * (.03 if fl else 0) for d in (-.85, .85)] for j in range(n + 1)], 'glass', lin('#7a5a45'), lambda i, j: (i * .3, j), flip=fl)
    if s.q == 0: [s.beam(arc(j, -.85), arc(j, .85), .05, .05, 'steel', lin('#6d5c50'), caps=False) for j in range(n + 1)]
    for k in range(4 if s.q < 2 else 0): q = c + a * (-.6 + k * .42) - b * .2; s.pipe([q + b * .3 * math.cos(t * math.pi / 6) + UP * (.32 + .32 * math.sin(t * math.pi / 6)) for t in range(-2, 9)], .02, 'steel', lin('#9ea3a4'), sides=4)
    # 남쪽의 안내판 넷과 통나무 울
    for e, n, wd, y0, y1, hd in ((3.8, -7.4, 1.6, 1., 2.2, '#4d3f36'), (-.6, -6.3, 2.7, .85, 2.35, '#2368a8'), (-5.8, -5.6, 1.4, .7, 1.75, '#2368a8'), (-9.4, -4.9, 1.7, .75, 1.95, '#2368a8')): board(s, e, n, math.radians(-10), wd, y0, y1, lin(hd), lin('#cfd8d8' if hd != '#4d3f36' else '#8d8579'), lin('#2a2c2f'), front=-1)
    def fence(P):
        for a, b in zip(P, P[1:]):
            A, B = at(*a), at(*b); k = round((B - A).length / (.34 if s.q == 0 else 1.)); [s.beam(A.lerp(B, j / k), A.lerp(B, j / k) + UP * .62, .22 if s.q == 0 else .6, .07, 'wood', mul(lin('#8a5a3e'), s.r.uniform(.85, 1.15)), up=(B - A)) for j in range(k)]; s.beam(A + UP * .4, B + UP * .4, .05, .08, 'wood', lin('#6f4730'))
    fence([(16.6, -11.8), (11, -9.2), (5.4, -7.4)]); fence([(-10.6, -4.6), (-17, -3.6), (-26, -2.6)])
    # 가로등, 파란 '한강' 표지, 알림판
    for e, n, dx, dn in ((4.2, 17.8, .92, .35), (-28, 5.8, 0, -1.)):
        c = at(e, n); t = V((dx, 0, -dn)); s.pipe([c, c + UP * 7.2], .1, 'steel', lin('#7a8187'), sides=8 if s.q == 0 else 5, r1=.07)
        for sg, l in ((1, 1.3), (-1, .8)): s.pipe([c + UP * 6.7, c + UP * 7.05 + t * sg * l * .5, c + UP * 7.2 + t * sg * l], .045, 'steel', lin('#7a8187'), sides=5)
        s.beam(c + UP * 7.2 + t * 1.1, c + UP * 7.26 + t * 1.8, .32, .13, 'steel', lin('#565c61'))
    c = at(23.6, -.6); q = V((.93, 0, .36)); f = V((.36, 0, -.93)); [s.pipe([c + q * d, c + q * d + UP * 3.7], .06, 'steel', lin('#a7abad'), sides=6) for d in (-1., 1.)]; s.beam(c - q * 1.6 + UP * 3.1, c + q * 1.6 + UP * 3.1, .06, 1.1, 'steel', lin('#1f4fa8'))
    for sg in (1, -1): r = UP.cross(f * sg).normalized(); s.text('한강', font, .55, lambda a, b: c + f * sg * .05 + r * a + UP * (3.16 + b), lin('#eceeed'), 'plaster', gap=.8)
    # 문화관 앞 파라솔과 주황 의자(2015)는 치워졌을 수 있어 만들지 않았다

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); font = bpy.data.fonts.load(args[1]); parts = {}; CUT = [0, PIERS[1] + 23, PIERS[3] + 23, PIERS[5] + 23, PIERS[7] + 23, len(LINE) - 1]
    for q in (0, 1, 2):
        def put(name, fn, dist=2.5, **k): g = G(q); fn(g); parts[f'{name}_{q}'] = g.done(dist, **k)
        for n, (a, b) in enumerate(zip(CUT, CUT[1:])): put(f'k-deck{n}', lambda g: span(g, a, b), 1.5)
        put('k-piers', lambda g: piers(g, font)); put('k-gates', gates); put('k-masts', masts); put('k-power', lambda g: power(g, font)); put('k-hall', hall, 4., low=.72); put('k-grounds', grounds, 1.5); put('k-ramp', ramp); put('k-cert', lambda g: cert(g, font), 1.); put('k-booth', booth, 1.)
    for n, fn in (('f-path', floor), ('f-yard', yard)): g = G(0); fn(g); parts[n + '_0'] = g.done(1.2)
    write(parts, args[0])
