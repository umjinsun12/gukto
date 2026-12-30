"""여주보(남한강 56.3km, 지점 197)의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 2 -P scripts/assets/yeojubo.py -- <public/models/yeojubo-buildings.glb> <OFL 고딕 글꼴.ttf>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
아직 게임에 놓지 않은 모형이다. 좌표는 실제 방위 그대로이고 기준점은 인증센터(37.326437, 127.605239), E 동쪽, N 북쪽(m). 높이 0 은 보 위 자전거길의 윗면이다.
평면은 참고 자료(1px 12.5cm)에서 재어 1m 안팎. 낮은 곳은 사진이 기운 만큼(높이 1m 에 0.33m) 북쪽으로 되돌렸다. 높이는 참고 자료(보 위 2015-08-17, 주차장 2026-09-28)에서 잰 어림이다:
둥근 광장 -8.1, 위쪽 물 -8.8, 아래쪽 물 -10.8, 기둥 머리 +4.6, 유리 기둥 끝 +13.2, 돛 모양 승강기탑 +22.5, 문화관 지붕 +9 와 둥근 방 +12~+17, 전망탑 +36(1~3m 어긋날 수 있다).
상판 밑, 수문, 물속, 유리 안쪽은 길에서 거의 보이지 않아 어림했다. 사진은 재는 데만 썼고 회사 상표는 넣지 않았다.
놓을 때 쓸 물 넘침 줄: 기둥 사이 열두 칸, 가운데 선에서 북쪽(하류)으로 9.4m, 높이 -8.9 에서 -10.8 로 떨어진다(GATE).
이름 끝의 0·1·2 는 가까운, 중간, 먼 모습. f- 는 밟는 바닥이다."""
import bpy, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ipobo as I
from ipobo import V, UP, at, mul, lin, noise, spline, pw, sheet, lane, offset, bench, board, lobed, booth, write, args
class G(I.G):
    def done(s, dist=3., **k):
        up = V((0, 40, 0)); s.p = [p + up for p in s.p]; bad = [i for i, n in enumerate(s.n) if n.length < .5]      # 그늘을 잴 때 땅은 y=-0.12 라서 물 밑까지 들어 올렸다가 되돌린다
        for i in bad: s.n[i] = UP
        super().done(dist, **k); s.p = [p - up for p in s.p]; s.bad = len(bad); return s
AXIS = [(3.5, 3.5), (13.3, 10.49), (24, 17.99), (45, 32.81), (70, 50.92), (95, 69.22), (120, 87.57), (200, 146.41), (300, 219.8), (400, 293.42), (460, 337.64), (475, 348.85), (490, 359.9), (500, 367.1), (520, 378.2), (540, 387), (560, 393.8), (580, 398.6), (600, 401.7), (620, 402.8), (640, 402.3), (660, 400.4), (680, 397.7), (700, 395)]
I.LINE = LINE = spline(AXIS, 1.)
def cross(i, u, y): e, n, tx, tn = LINE[i]; return at(e - tn * u, n + tx * u, y)          # u 는 북쪽이 +
HALF, RING, WU, WD, HEAD = 3.75, -8.1, -8.8, -10.8, 4.6
RED, CON, DARK, SILVER, POST = lin('#a0604f'), lin('#aeaca4'), lin('#7b7a74'), lin('#c9c9cb'), lin('#55585c')
ix = lambda e: min(range(len(LINE)), key=lambda k: abs(LINE[k][0] - e))
P0, DP = (83.9, 61.8), (32.41, 23.8)                                  # 첫 기둥(P2)이 만나는 가운데 선의 점과 기둥 사이
PIERS = [ix(P0[0] + DP[0] * k - 1.2) for k in range(-1, 13)][1:]        # P2..P14
GATE = [(a + 2, b - 2) for a, b in zip(PIERS, PIERS[1:])]             # 수문 열두 칸: LINE 번호
def fr(i): e, n, tx, tn = LINE[i]; return at(e, n), V((tx, 0, -tn)), V((-tn, 0, -tx))      # 가운데 점, 길 방향, 북쪽 옆
def rail(s, i0, i1, sd, edge=HALF - .22, y0=.0):
    ii = sorted({i0, i1, *range(i0, i1, (2, 5, 12)[s.q])}); B = [(1.3, .055)] + [(.5 + .19 * k, .03) for k in range(4)] if s.q == 0 else [(1.3, .06), (.55, .04), (.92, .04)] if s.q == 1 else [(1.27, .09), (.72, .09)]
    lean = lambda y: -.2 * max(0, (y - .45) / .85) ** 1.6
    for y, w in B: s.pipe([cross(i, sd * (edge + lean(y)), y0 + y) for i in ii], w, 'steel', SILVER, sides=(8 if w > .05 else 5) if s.q == 0 else 3)
    if s.q < 2:
        for i in range(i0, i1 + 1, 2 if s.q == 0 else 4):
            t = fr(i)[1]; q = [cross(i, sd * (edge + u), y0 + y) for u, y in ((.1, .28), (.13, .6), (.06, .95), (-.12, 1.26))]
            for a, b in zip(q, q[1:]) if s.q == 0 else [(q[0], q[3])]: s.beam(a, b, .045, .17, 'steel', POST, caps=False, up=t)
def span(s, i0, i1):
    """붉은 바닥, 줄, 콘크리트 턱, 은빛 가로대 다섯 줄 난간, 밑의 강재 트러스"""
    ii = sorted({i0, i1, *range(i0, i1, (2, 6, 14)[s.q])})
    def strip(us, y, mat, tint, flip=True):
        th = s.size(mat); L = [0]; [L.append(L[-1] + abs(b - a)) for a, b in zip(us, us[1:])]
        s.grid([[cross(i, u, y[k] if isinstance(y, (list, tuple)) else y) for k, u in enumerate(us)] for i in ii], mat, tint, lambda a, b: (ii[a] / th[0], L[b] / th[1]), flip=flip)
    W = HALF - .65; strip([-W, -W / 2, 0, W / 2, W], 0, 'concrete', lambda a, b: mul(RED, .93 + .16 * noise.noise(V((ii[a] * .11, b * 1.9, 5.)))))
    if s.q < 2:
        for u, w, c in ((-1.05, .07, '#c79a35'), (.95, .07, '#d6d2c8')): strip([u - w, u + w], .012, 'plaster', lin(c))
    for sd in (1, -1):
        for (u0, y0), (u1, y1), c in (((W, 0), (W, .26), CON), ((W, .26), (HALF, .26), mul(CON, 1.06)), ((HALF, .26), (HALF, -.5), CON), ((HALF, -.5), (2.2, -.62), DARK)): strip([sd * u0, sd * u1], [y0, y1], 'concrete', c, sd > 0)
        # 바닥판 받침 보와 W 꼴 버팀대, 아래 현
        a, b = [(sd * 2.7, -.75), (sd * 2.2, -2.6)]
        for (u, y), w in ((a, .34), (b, .42)): [s.beam(cross(p, u, y), cross(q, u, y), w, w, 'steel', lin('#a7a59c'), caps=False) for p, q in zip(ii, ii[1:])]
        if s.q < 2:
            for i in range(i0, i1 - 1, 3): p, m, q = [cross(i, *a), cross(min(i1, i + 1), *b), cross(min(i1, i + 3), *a)]; s.beam(p, m, .2, .2, 'steel', lin('#8f8e87'), caps=False); s.beam(m, q, .2, .2, 'steel', lin('#8f8e87'), caps=False)
        else: strip([a[0], b[0]], [a[1], b[1]], 'steel', lin('#5c5c58'), sd > 0)
        rail(s, i0, i1, sd)
    strip([-2.2, 2.2], -.62, 'concrete', DARK, False)
    if s.q < 2: [s.beam(cross(i, -2.2, -2.6), cross(i, 2.2, -2.6), .2, .25, 'steel', lin('#8f8e87'), caps=False) for i in range(i0, i1, 6)]
def piers(s, font):
    """위쪽으로 솟은 콘크리트 기둥, 철문, 청록 유리 기둥 둘, 철 계단. 아래쪽은 낮은 몸통"""
    for k, i in enumerate(PIERS):
        o, t, n = fr(i); Q = lambda a, u, y: o + t * a + n * u + UP * y; C, T = lin('#aeaba2'), lin('#96938a')
        m = (10, 6, 3)[s.q]; R = [(-1.7, -4.75), (1.7, -4.75)] + [(1.7 * math.cos(math.pi * j / m), -9.8 - 2.6 * math.sin(math.pi * j / m)) for j in range(m + 1)]
        lv = [-15, WU - .2, WU + .5, -1, HEAD - .35, HEAD]; per = R + R[:1]; run = [0]; [run.append(run[-1] + math.hypot(b[0] - a[0], b[1] - a[1])) for a, b in zip(per, per[1:])]
        for j, (a, b) in enumerate(zip(per, per[1:])):
            nn = t * (b[1] - a[1]) - n * (b[0] - a[0]); mid = t * (a[0] + b[0]) / 2 + n * ((a[1] + b[1]) / 2 + 8); nn = nn if nn.dot(mid) > 0 else -nn
            for y0, y1 in zip(lv, lv[1:]):
                f = lambda p, y: (p[0] * (1 - (.05 if y == HEAD else 0)), p[1] if y < HEAD else p[1] * .985 + -.1); c = mul(C, .62 if y1 <= WU + .5 else 1); s.poly([Q(*f(a, y0), y0), Q(*f(b, y0), y0), Q(*f(b, y1), y1), Q(*f(a, y1), y1)], nn, 'plaster', c)
        s.poly([Q(p[0] * .95, p[1] * .985 - .1, HEAD) for p in R], UP, 'plaster', mul(C, 1.08))
        for u0, u1, y in ((-4.75, 4.2, -3.1), (4.2, 8.5, -5.4), (8.5, 11.5, -8.3)):                # 상판 밑과 아래쪽 몸통
            s.beam(Q(0, u0, (y - 15) / 2), Q(0, u1, (y - 15) / 2), 3.4, y + 15, 'plaster', mul(C, .92))
        c = Q(0, 11.5, 0); s.pipe([c - UP * 15, c - UP * 8.3], 1.7, 'plaster', mul(C, .9), sides=(16, 8, 5)[s.q], caps=True)
        # 유리 기둥
        for a in (-.95, .95):
            b = Q(a - .2, -6.5, 0); s.beam(b + UP * (HEAD - .1), b + UP * 13.2, .9, .9, 'glass', lin('#9fc4c0'), up=t)
            if s.q < 2:
                for y in (HEAD + .15, 6.75, 8.9, 11.05, 13.15): s.beam(b + UP * (y - .06), b + UP * (y + .06), .97, .97, 'steel', lin('#7f9a98'), up=t)
                if s.q == 0: [s.beam(b + t * p * .45 + n * q * .45 + UP * HEAD, b + t * p * .45 + n * q * .45 + UP * 13.2, .06, .06, 'steel', lin('#8fa9a6'), up=t, caps=False) for p in (-1, 1) for q in (-1, 1)]
        if s.q == 2: continue
        # 철문과 문틀, 발판, 손잡이
        q = lambda a, y, d=.02: Q(a - .35, -4.75 + d, y); s.poly([q(-1., 1.4), q(1., 1.4), q(1., 4.15), q(-1., 4.15)], n, 'plaster', T); s.poly([q(-.88, 1.4, .04), q(.88, 1.4, .04), q(.88, 4.02, .04), q(-.88, 4.02, .04)], n, 'steel', lin('#a9a8ab')); s.poly([q(-.012, 1.4, .05), q(.012, 1.4, .05), q(.012, 4.02, .05), q(-.012, 4.02, .05)], n, 'steel', lin('#3b3d40'))
        for a in (-.45, .45):
            for y in (1.65, 3.25):
                for j in range(5 if s.q == 0 else 1): h = .5 / (5 if s.q == 0 else 1); s.poly([q(a - .18, y + j * h, .05), q(a + .18, y + j * h, .05), q(a + .18, y + j * h + h * .6, .05), q(a - .18, y + j * h + h * .6, .05)], n, 'steel', lin('#4a4c50'))
        s.beam(Q(-1.5, -4.45, 1.3), Q(.8, -4.45, 1.3), .6, .12, 'plaster', C)
        for a in (-1.55, .85): s.pipe([Q(a, -4.7, 2.4), Q(a, -4.2, 2.3), Q(a, -3.95, 1.3)], .03, 'steel', SILVER, sides=5)
        w = 'P%d' % (k + 2); s.text(w, font, .5, lambda x, y, Q=Q: Q(-1.72, -7 - x, 3.5 + y), lin('#2f3f59'), 'plaster', gap=.38); s.text(w, font, .5, lambda x, y, Q=Q: Q(1.72, -7 + x, 3.5 + y), lin('#2f3f59'), 'plaster', gap=.38)
        # 서쪽 옆 점검 계단과 둥근 새장 난간
        S = lambda u, y: Q(-2.35, u, y); s.beam(S(-4.9, .1), S(-10.5, .1), 1.2, .08, 'steel', lin('#8f9396')); 
        for y in (.6, 1.15): s.pipe([Q(-2.9, -4.9, y), Q(-2.9, -10.5, y), Q(-1.8, -10.5, y)], .03, 'steel', lin('#6f7376'), sides=4)
        for u in (-5, -6.4, -7.8, -9.2, -10.5): s.beam(Q(-2.9, u, .1), Q(-2.9, u, 1.15), .05, .05, 'steel', lin('#6f7376'), caps=False)
        s.pipe([Q(-2.3, -9.8, -7), Q(-2.3, -9.8, 1.2)], .55, 'steel', lin('#83888a'), sides=8 if s.q == 0 else 5)
def gates(s):
    """수문 열두 칸: 물막이 판과 하류로 휜 문, 톱니 열. 물 아래 받침과 위쪽 낮은 보"""
    B = lin('#7d8a8f')
    for a, b in GATE:
        m = (28, 14, 4)[s.q]; ii = [a + round((b - a) * j / m) for j in range(m + 1)]; prof = [(-1.5, -15), (1., -11.5), (4., -9.6), (7., -8.95), (9.3, -8.9), (9.4, -9.15), (7.5, -9.9), (5.6, -12.5), (5., -15)]
        s.grid([[cross(i, u, y) for u, y in prof] for i in ii], 'steel', lambda i, j: mul(B, .8 if j < 5 else .55), lambda i, j: (ii[i] / 1., j * 1.2), flip=True)
        i0, i1 = ii[0], ii[-1]; s.beam(cross(i0, -7, -8.75), cross(i1, -7, -8.75), 2.2, .9, 'concrete', lin('#8d8272')); s.beam(cross(i0, 5, -15), cross(i1, 5, -15), 14, 3, 'concrete', DARK)
        if s.q < 2:
            for i in range(a + 1, b, 1 if s.q == 0 else 3): s.beam(cross(i, 7.2, -8.78), cross(i, 9.6, -8.72), .16, .3, 'steel', mul(B, 1.2))
def power(s, font):
    """소수력발전소: 줄무늬 띠를 두른 옥상, 난간, 글을 새긴 벽"""
    P = [(31, 58.), (48, 70.6), (59.3, 55.), (40.8, 42.2)]; T = 3.7; GR = lin('#b9bdc1'); s.slab(P, -15, T, 'plaster', GR, top=lin('#b5b1a6'))
    c = sum((at(*p) for p in P), V()) / 4; ins = lambda p, k, y: (lambda q: q + (c - q) * k + UP * y)(at(*p))
    for a, b in zip(P, P[1:] + P[:1]):
        A, B = at(*a, T), at(*b, T); s.beam(A.lerp(c + UP * T, .01), B.lerp(c + UP * T, .01), .35, .5, 'plaster', mul(GR, 1.05)); L = (B - A).length; x = (B - A) / L
        for y in ((.55, .8, 1.05, 1.35) if s.q == 0 else (.7, 1.35)): s.pipe([ins(a, .02, T + y), ins(b, .02, T + y)], .03 if s.q < 2 else .08, 'steel', SILVER, sides=4)
        if s.q < 2: [s.beam(ins(a, .02, T).lerp(ins(b, .02, T), k / round(L / 2)), ins(a, .02, T + 1.35).lerp(ins(b, .02, T + 1.35), k / round(L / 2)), .06, .06, 'steel', SILVER, caps=False) for k in range(round(L / 2) + 1)]
        if s.q < 2:                                                     # 노랑·검정 줄 띠
            m = round(L / .9); A, B = ins(a, .13, T + .012), ins(b, .13, T + .012); z = (c - (A + B) / 2); z.y = 0; z = z.normalized() * .7
            for k in range(m): s.poly([A.lerp(B, k / m), A.lerp(B, (k + 1) / m), A.lerp(B, (k + 1) / m) + z, A.lerp(B, k / m) + z], UP, 'plaster', lin('#9a7a55' if k % 2 else '#d5d1c4'))
    s.slab([(37, 52.5), (41, 55.5), (43.5, 52.2), (39.5, 49.2)], T, T + 2.3, 'plaster', lin('#dcdedd'))
    # 길 쪽 벽: 벽돌처럼 나뉜 판에 새긴 훈민정음 머리글. 글자는 사진에서 읽히는 줄만 옛글 그대로가 아닌 가까운 글자로 적었다
    A, B = at(*P[3]), at(*P[2]); x = (B - A).normalized(); L = (B - A).length; n = V((-x.z, 0, x.x)); n = n if n.z > 0 else -n; W = lambda u, y, d=.03: A + x * u + n * d + UP * y
    s.poly([W(2.2, -5.5), W(18.2, -5.5), W(18.2, 2.9), W(2.2, 2.9)], n, 'concrete', lin('#a2a4a4')); s.poly([W(.5, -1.2), W(1.6, -1.2), W(1.6, 2.4), W(.5, 2.4)], n, 'steel', lin('#4c4f52'))
    def verse(place):
        for i, w in enumerate(('나랏말싸미', '듕귁에달아', '문짱와로서', '르사맛디아', '니할쌔이런', '젼차로어린', '백셩이니르', '고져홇배이')): s.text(w, font, .72, lambda p, q: place(4.6 - i * 1.3 + p, .3 + q), lin('#3b3d3e'), 'plaster', gap=1.15, col=True)
        for i, w in enumerate(('셰종어졩', '훈민졍음')): s.text(w, font, .72, lambda p, q: place(7.2 - i * 1.25 + p, -1.4 + q), lin('#3b3d3e'), 'plaster', gap=1.15, col=True)
    verse(lambda p, q: W(9.6 + p, q, .05))
    A, B = at(*P[0]), at(*P[3]); x = (B - A).normalized(); n = V((-x.z, 0, x.x)); n = n if n.x < 0 else -n; M = (A + B) / 2
    if s.q < 2:
        s.beam(M - x * 5.2 + UP * (T + .5) + n * .2, M + x * 5.2 + UP * (T + .5) + n * .2, .1, .12, 'steel', lin('#3f474f')); s.text('여주보 수력발전소', font, 1.15, lambda p, q: M + n * .3 + x * p + UP * (T + 1.2 + q), lin('#23408c'), 'plaster', gap=1.12)
        s.poly([M + n * .03 + x * p + UP * q for p, q in ((-6., -5.5), (8., -5.5), (8., 2.9), (-6., 2.9))], n, 'concrete', lin('#9b9c9a'))
        verse(lambda p, q: M + n * .05 + x * (p - .6) + UP * (q - .2))
def sail(s):
    """돛처럼 휜 회색 껍질 둘과 그 사이의 유리 승강기탑"""
    c, tip = V((512.4, 384.9, 0)), V((514.4, 382.6, 0)); C = lin('#8b8f93'); k, m = (26, 12, 6)[s.q], (18, 9, 5)[s.q]
    for a0, a1, top, w in ((-44, -200, 22.5, 1.), (-40, 92, 18.6, 1.03)):                     # 나침반 방위. 앞 껍질은 서쪽, 뒤 껍질은 북동쪽
        H = top - RING
        def sh(u, v, d):
            y = RING + H * v; r = 4.5 * w * (1 - v ** 2.05) + d * (1 - v); r = max(r, .02); q = (v ** 1.2); th = math.radians(a0 + (a1 - a0) * u); x, z = c.x + (tip.x - c.x) * q, c.y + (tip.y - c.y) * q
            return at(x + math.sin(th) * r * .92, z + math.cos(th) * r * 1.05, y)
        for d in (0, -.28): s.grid([[sh(j / m, i / k, d) for j in range(m + 1)] for i in range(k + 1)], 'steel', (lambda i, j: mul(C, .92 + .1 * ((i * 7 + j * 3) % 5) / 5)) if d == 0 else mul(C, .75), lambda i, j: (i * 1.2, j * .8), flip=(a1 > a0) == (d == 0))
        for u in (0, 1): s.grid([[sh(u, i / k, 0), sh(u, i / k, -.28)] for i in range(k + 1)], 'steel', mul(C, 1.15), lambda i, j: (i, j * .3), flip=(u == 0) == (a1 > a0))
    # 유리 승강기탑
    o, t, n = fr(ix(515)); Q = lambda a, u, y: o + t * a + n * u + UP * y; u0, u1, T, F = 4.7, 7.6, 9.6, lin('#c4cfcb')
    s.beam(Q(0, (u0 + u1) / 2, RING), Q(0, (u0 + u1) / 2, T), 2.6, u1 - u0, 'glass', lin('#87a7a2'), up=n); s.beam(Q(-1.7, (u0 + u1) / 2, T + .15), Q(1.7, (u0 + u1) / 2, T + .15), 3.6, .3, 'steel', lin('#4a4037'))
    if s.q < 2:
        lv = [RING, -4.6, -1.1, 2.6, 6.1, T]
        for a in (-1.33, 1.33):
            for u in (u0 - .03, u1): s.beam(Q(a, u, RING), Q(a, u, T), .14, .14, 'steel', F, caps=False)
            for i, (p, q) in enumerate(zip(lv, lv[1:])): v = (u0, u1) if i % 2 else (u1, u0); s.beam(Q(a * 1.02, v[0], p), Q(a * 1.02, v[1], q), .1, .1, 'steel', F, caps=False); s.beam(Q(a * 1.02, u0, q), Q(a * 1.02, u1, q), .1, .1, 'steel', F, caps=False)
        for i, (p, q) in enumerate(zip(lv, lv[1:])): v = (-1.3, 1.3) if i % 2 else (1.3, -1.3); s.beam(Q(v[0], u0 - .04, p), Q(v[1], u0 - .04, q), .1, .1, 'steel', F, caps=False); s.beam(Q(-1.3, u0 - .04, q), Q(1.3, u0 - .04, q), .1, .1, 'steel', F, caps=False)
        s.poly([Q(-.7, u0 - .06, .02), Q(.7, u0 - .06, .02), Q(.7, u0 - .06, 2.3), Q(-.7, u0 - .06, 2.3)], -n, 'glass', lin('#2b3a3f'))
        s.beam(Q(0, u0 + .1, 2.75), Q(0, 2.6, 2.95), 2.6, .06, 'glass', lin('#b7cfcb')); [s.pipe([Q(a, u0, 3.6), Q(a, 2.7, 3.)], .03, 'steel', F, sides=4) for a in (-1.1, 1.1)]
        for v in (.35, .55, .72): s.pipe([at(513.4 - 1.6 * (1 - v), 384.3, RING + 30 * v), at(514.6 + 1.6 * (1 - v), 383., RING + 29 * v)], .06, 'steel', lin('#b9bdbd'), sides=5)
    s.beam(Q(0, 3.9, -.15), Q(0, u0, -.15), 2.6, .3, 'concrete', CON)
def legs(s):
    """둥근 광장 위와 동쪽 기슭의 다리 받침. 나팔처럼 벌어진 콘크리트"""
    for e in (497, 541, 586, 630, 668):
        i = ix(e); o, t, n = fr(i); Q = lambda a, u, y: o + t * a + n * u + UP * y; m = (20, 12, 6)[s.q]; ring = lambda f, y: [Q(1.25 * f * math.copysign(abs(math.cos(j * math.tau / m)) ** .7, math.cos(j * math.tau / m)), 2.7 * f * math.copysign(abs(math.sin(j * math.tau / m)) ** .7, math.sin(j * math.tau / m)), y) for j in range(m + 1)]
        y0 = -9.5 if e < 600 else -11 if e < 650 else -7
        s.grid([ring(f, y) for f, y in ((.8, y0), (.8, -6.4), (.86, -5.2), (1.05, -3.9), (1.25, -3.2), (1.25, -2.8))], 'concrete', mul(CON, .95), lambda i, j: (j * .5, i * .5), wrap=True, flip=False); s.poly(ring(1.25, -2.8)[:m], UP, 'concrete', CON)
    o, t, n = fr(len(LINE) - 1); s.beam(o + t * -1.2 - UP * 3, o + t * 1.6 - UP * 3, 8.4, 4.9, 'concrete', CON)
# ================================================================ 둥근 광장. 낮은 곳이라 참고 자료에서 잰 값에 북쪽 2.6m 를 더했다
RC = (533, 400.4); lo = lambda P, d=2.6: [(e, n + d) for e, n in P]
arc = lambda r, a, b, m: [(RC[0] + r * math.sin(math.radians(a + (b - a) * k / m)), RC[1] + r * math.cos(math.radians(a + (b - a) * k / m))) for k in range(m + 1)]     # 나침반 방위
CURVE = lo([(503, 459), (507.5, 447), (510.2, 436), (509.8, 427), (505.5, 414), (500.5, 403), (494, 392.5), (486, 384), (479.5, 376), (478.6, 368), (482, 361), (488.5, 354.5)])
def island():
    N = arc(74.8, -26, 129, 60); S = lo([(584.5, 344), (560, 330), (540, 316.5), (531, 312.3), (525, 312.3), (508, 316), (492.5, 320.5), (480, 339), (467.5, 353), (459.5, 370)]); W = lo([(455, 385), (454.2, 400), (455.5, 415), (459, 428), (464.5, 440), (474, 452), (492, 460.5)]); return N + S + W
def ringfloor(s):
    """붉은 고리길, 콘크리트 띠, 잔디 속 오솔길, 물빛 놀이터와 반달 무대, 활처럼 굽은 관람석"""
    Y = RING; g = lin('#7f8a52'); sheet(s, island(), 'plaster', lambda e, n: mul(lin('#77824c'), .85 + .35 * noise.noise(V((e * .07, n * .07, 2.)))), Y - .06, 5., .0)
    # 북동쪽과 남쪽의 콘크리트 띠, 고리길
    for a, b in ((-24, 128), (143, 226)): m = round((b - a) / 3); sheet(s, arc(74.4, a, b, m) + arc(65.4, a, b, m)[::-1], 'concrete', lin('#b0b1ac'), Y, 3.)
    m = 64; sheet(s, arc(65.5, -31, 228, m) + arc(57.4, -31, 228, m)[::-1], 'concrete', lambda e, n: mul(RED, .95 + .25 * noise.noise(V((e * .2, n * .2, 9.)))), Y + .015, 3.)
    for r in (59.4, 63.2, 61.3): m = 80; sheet(s, arc(r + .06, -27, 224, m) + arc(r - .06, -27, 224, m)[::-1], 'plaster', lin('#c9a24a' if r == 61.3 else '#d2cbbf'), Y + .03, 9.)
    sheet(s, lo([(470, 384.5), (463, 381), (465.5, 372.5), (470, 371), (478, 366), (485, 357), (490, 352), (494, 357), (488.5, 366)]), 'concrete', mul(RED, 1.02), Y + .012, 3.); sheet(s, lo([(468, 370), (474, 370.5), (485, 356.5), (479, 352)]), 'concrete', lin('#b0b1ac'), Y + .014, 3.)
    lane(s, CURVE, 5.4, 'concrete', RED, Y + .02); lane(s, CURVE, .12, 'plaster', lin('#c9a24a'), Y + .034)
    sheet(s, lo([(493, 461), (498.5, 461.5), (502.5, 452), (506, 441), (507.5, 431), (505, 422), (498, 408), (490, 396), (482, 389.5), (471, 384), (478.5, 390), (488, 399), (491, 411), (497, 420), (502, 426), (500.5, 438), (495, 450)]), 'concrete', lin('#c6c0ae'), Y + .016, 3.)
    TE = lin('#5fb0ac'); sheet(s, lo([(492.5, 459.5), (484, 454.5), (476, 446.5), (470, 437.5), (465.5, 427), (462.5, 415), (461, 400), (461.5, 385), (463, 381), (471, 383), (470, 394), (481, 401), (483, 411), (487, 421), (491, 428), (487, 442), (495, 450)]), 'concrete', lambda e, n: mul(TE, .92 + .3 * noise.noise(V((e * .16, n * .16, 4.)))), Y + .018, 3.)
    cut = lambda P, w=.9: lane(s, lo(P), w, 'plaster', lin('#b7a67e'), Y + .005)
    for P in ([(510, 417), (525, 410), (542, 401), (556, 389), (567, 374), (576, 359.5)], [(500, 399), (511, 395), (530, 393), (548, 394)], [(508, 369.5), (522, 362.5), (540, 358.5), (560, 357.5), (576, 359.5)], [(491, 380.5), (497, 366), (501, 352.5)], [(523, 379), (531, 361), (538, 341.5)], [(513, 438), (530, 437.5), (546, 433.5), (560, 427.5), (577, 416), (590, 408.5)], [(512, 419), (530, 422.5), (548, 430), (570, 443.5)]): cut(P)
    for P in ([(494, 462), (503.5, 464.5), (510, 458), (506, 450), (499, 452)], [(577, 353), (586, 358), (593, 349), (584.5, 341.5), (578, 345)]): sheet(s, lo(P), 'concrete', RED, Y + .01, 3.)
    # 북쪽과 남동쪽으로 나가는 다리 바닥
    for P, w in ((lo([(500, 458.5), (494, 470), (487, 484), (479, 500), (476, 515)]), 7.6), (lo([(582, 352), (592, 344), (610, 328), (630, 311), (655, 289)]), 8.2)): lane(s, P, w, 'concrete', mul(RED, .95), Y + .04); lane(s, P, .12, 'plaster', lin('#c9a24a'), Y + .055)
def ring(s):
    """광장의 옹벽, 관람석 계단, 반달 무대, 물막이 어도, 낮은 난간, 다리 옆면"""
    Y = RING; P = island(); C = lin('#a19e93'); st = (1, 2, 4)[s.q]; Pq = P[::st]
    for a, b in zip(Pq, Pq[1:] + Pq[:1]):
        A, B = at(*a), at(*b); n = (B - A).cross(UP); n = n if n.dot((A + B) / 2 - at(*RC)) > 0 else -n; s.poly([at(*a, -15), at(*b, -15), at(*b, Y + .12), at(*a, Y + .12)], n, 'concrete', C); s.beam(at(*a, Y + .06), at(*b, Y + .06), .4, .2, 'concrete', mul(C, 1.1), caps=False)
    # 관람석 다섯 줄
    base = lo([(471, 384.6), (478, 388.5), (486, 394), (491, 402), (492.8, 411), (498.5, 419), (501.6, 427), (500, 438), (494.5, 449)])
    for k in range(5):
        Q = offset([(p[0], p[1]) for p in spline(base, (1.5, 3, 6)[s.q])], 1. + k * 2.05); h = .42 * (5 - k); a = offset(Q, .98); b = offset(Q, -.98)
        for i in range(len(Q) - 1): s.poly([at(*a[i], Y + h), at(*a[i + 1], Y + h), at(*b[i + 1], Y + h), at(*b[i], Y + h)], UP, 'concrete', lin('#cbc6b6')); A, B = at(*a[i]), at(*a[i + 1]); n = (B - A).cross(UP); n = n if n.dot(A - at(*b[i])) > 0 else -n; s.poly([at(*a[i], Y), at(*a[i + 1], Y), at(*a[i + 1], Y + h), at(*a[i], Y + h)], n, 'concrete', lin('#9b978a'))
        if k == 0: [s.poly([at(*b[i], Y), at(*b[i + 1], Y), at(*b[i + 1], Y + h), at(*b[i], Y + h)], at(*b[i]) - at(*a[i]), 'concrete', lin('#a9a598')) for i in range(len(Q) - 1)]
        for e in (0, -1): s.poly([at(*a[e], Y), at(*b[e], Y), at(*b[e], Y + h), at(*a[e], Y + h)], at(*Q[e]) - at(*Q[1 if e == 0 else -2]), 'concrete', lin('#a9a598'))
    m = (24, 12, 6)[s.q]; D = lo([(471.2, 430)] + [(471.2 + 8.8 * math.sin(t) * .98 + (1 - math.cos(t)) * -.4, 421 + 9.8 * math.cos(t)) for t in [math.pi * k / m * .93 for k in range(1, m)]] + [(470, 411.3), (465, 413)]); c = sum((at(*p) for p in D), V()) / len(D); s.slab(D, Y, Y + .55, 'concrete', lin('#b3afa3'), top=lin('#dcd9cf'))
    # 어도: 물막이 턱 다섯 줄이 북서쪽 강기슭으로 뻗는다
    for W in ([(474.5, 452.5), (475, 463), (473.8, 479)], [(464, 439.5), (461, 455), (454.5, 473)], [(457, 424.5), (453, 440), (444, 455), (429, 470)], [(453, 397), (445, 412), (436, 425), (425, 437)]): Q = [(p[0], p[1] + 3.) for p in spline(W, (2, 4, 10)[s.q])]; k = (474.5 - W[0][0]) * .045; [s.beam(at(*a, -12 - k / 2), at(*b, -12 - k / 2), .45, 6. - k - .3, 'concrete', C, caps=False) for a, b in zip(Q, Q[1:])]
    # 물가 난간
    R = [p for p in arc(74.3, -20, 124, (72, 36, 12)[s.q])], lo([(583, 344.5), (560, 331.5), (540, 318), (527, 314), (493.5, 322), (481.5, 339)])
    for L in R:
        for y in ((.4, .7, 1.05) if s.q < 2 else (.9,)): s.pipe([at(*p, Y + y) for p in L], .03 if s.q < 2 else .07, 'steel', lin('#a9adb0'), sides=4)
        if s.q < 2:
            for a, b in zip(L, L[1:]): k = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2)); [s.beam(at(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, Y), at(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, Y + 1.05), .06, .06, 'steel', lin('#8d9194'), caps=False) for j in range(k)]
    # 나가는 다리 둘의 옆면과 난간
    for P, w in ((lo([(498.5, 461.5), (494, 470), (487, 484), (479, 500)]), 3.8), (lo([(589, 346.6), (610, 328), (630, 311)]), 4.1)):
        for d in (w, -w):
            Q = offset(P, d)
            for a, b in zip(Q, Q[1:]):
                s.beam(at(*a, Y - .3), at(*b, Y - .3), .35, .95, 'concrete', CON)
                for y in ((.6, .85, 1.1, 1.35) if s.q == 0 else (.7, 1.3)): s.pipe([at(*a, Y + y), at(*b, Y + y)], .035 if s.q < 2 else .08, 'steel', SILVER, sides=4)
                if s.q < 2: k = round(math.hypot(b[0] - a[0], b[1] - a[1]) / 2); [s.beam(at(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, Y), at(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, Y + 1.35), .05, .12, 'steel', POST, caps=False) for j in range(k + 1)]
        for a, b in zip(P, P[1:]): s.beam(at(*a, Y - .9), at(*b, Y - .9), w * 1.7, .7, 'concrete', DARK)
        c = at(*P[1], 0); s.pipe([c - UP * 15, c + UP * (Y - 1.2)], 1.1, 'concrete', C, sides=(14, 8, 5)[s.q])
def bank(s):
    """서쪽 물가: 콘크리트 길, 어도 물길, 옹벽. 참고 자료에서 잰 값에 북쪽 2.7m"""
    Y = -8.2; C = lin('#b9b5a8'); Q = lo([(-58, 150), (-30, 111), (-8, 83), (13, 53), (33, 25), (56, -4), (88, -42)], 2.7)
    sheet(s, offset([(p[0], p[1]) for p in spline(Q, 4.)], 5.6) + offset([(p[0], p[1]) for p in spline(Q, 4.)], -5.6)[::-1], 'concrete', C, Y, 5. if s.q == 0 else 9.)
    for a, b in (((3.5, 94.), (23., 60.)), ((45., 27.5), (81., -10.5))):
        A, B = at(a[0], a[1] + 2.7), at(b[0], b[1] + 2.7); x = (B - A).normalized(); z = x.cross(UP); L = (B - A).length
        for d in (-2.6, 2.6): s.beam(A + z * d + UP * (Y - 2.2), B + z * d + UP * (Y - 2.2), .5, 5., 'concrete', lin('#96938a'))
        s.beam(A + UP * (Y - 3.4), B + UP * (Y - 3.4), 5, 2., 'concrete', lin('#4f534c'))
        for k in range(round(L / 2.6) if s.q < 2 else 0): p = A + x * (k + .5) * 2.6; s.beam(p - z * 2.4 * (1 if k % 2 else .2) + UP * (Y - 1.7), p + z * 2.4 * (.2 if k % 2 else 1) + UP * (Y - 1.7), .3, 1.7, 'concrete', lin('#7f7d74'))
# ================================================================ 문화관과 전망탑. 지붕은 참고 자료에서 잰 값을 높이만큼 남쪽으로 되돌렸다
def hall(s):
    """흰 지붕판이 길게 뻗고, 남쪽 끝에 위로 벌어진 타원 방이 서고, 주차장 쪽은 기운 푸른 유리벽"""
    d = -3.; T = 9.; WH, GL, FR = lin('#e9ebea'), lin('#2f6a94'), lin('#274a63'); P = lo([(-109, 95), (-96.5, 109), (-80, 92), (-67.5, 77), (-61, 66.5), (-55, 50), (-53, 41), (-66, 45.5), (-79, 62), (-76.5, 67.5), (-85, 80), (-98.5, 82)], d)
    hole = lo([(-99.5, 100.5), (-96.5, 103.5), (-91, 95.5), (-94, 93)], d)
    for y, n in ((T, UP), (T - .7, -UP)):                                                # 오목한 판은 세 토막으로 덮는다
        for K in ((0, 1, 2, 11), (2, 3, 10, 11), (3, 4, 9, 10), (4, 8, 9), (4, 5, 7, 8), (5, 6, 7)): s.poly([at(*P[k], y) for k in K], n, 'rib' if n.y > 0 else 'plaster', WH if n.y > 0 else mul(WH, .8))
    c = at(-82, 72)
    for a, b in zip(P, P[1:] + P[:1]): A, B = at(*a), at(*b); n = (B - A).cross(UP); n = n if (b[0] - a[0]) * 0 + 1 and n.dot(V((n.x, 0, n.z))) else n; s.poly([at(*a, T - .7), at(*b, T - .7), at(*b, T), at(*a, T)], -n, 'plaster', mul(WH, 1.05)); s.poly([at(*a, T - .7), at(*b, T - .7), at(*b, T), at(*a, T)], n, 'plaster', WH)
    s.poly([at(*p, T + .02) for p in hole], UP, 'steel', lin('#2b3134')); [s.beam(at(hole[0][0] + (hole[3][0] - hole[0][0]) * k / 4, hole[0][1] + (hole[3][1] - hole[0][1]) * k / 4, T + .05), at(hole[1][0] + (hole[2][0] - hole[1][0]) * k / 4, hole[1][1] + (hole[2][1] - hole[1][1]) * k / 4, T + .05), .3, .12, 'plaster', WH) for k in range(1, 4)]
    # 몸체와 주차장 쪽 푸른 유리벽(위가 앞으로 기운다)
    B0 = lo([(-104, 93), (-97, 103), (-68, 70), (-74, 63), (-91, 79)], d); s.slab(B0, -.5, T - .7, 'plaster', mul(WH, .95)); a, b = (-104.5, 88), (-77.5, 53.); A, B = at(*a), at(*b); x = (B - A).normalized(); L = (B - A).length; n = V((-x.z, 0, x.x)); n = n if n.x < 0 else -n
    s.slab(lo([(-104, 91.5), (-96, 97), (-70, 63), (-77.3, 56.)], d), -.5, 6.6, 'plaster', mul(WH, .9), top=lin('#9d9486')); W = lambda u, y, o=.0: A + x * u + n * (o + .13 * y) + UP * y
    s.poly([W(0, 0), W(L, 0), W(L, 7.6), W(0, 7.6)], n - UP * .13, 'glass', GL); s.poly([W(0, 0, -.6), W(L, 0, -.6), W(L, 7.6, -.6), W(0, 7.6, -.6)], -n, 'plaster', WH); s.beam(W(0, 7.6, -.3), W(L, 7.6, -.3), .7, .25, 'plaster', WH)
    if s.q < 2:
        for k in range(1, 8 if s.q == 0 else 4): y = 7.6 * k / (8 if s.q == 0 else 4); s.beam(W(0, y, .25), W(L, y, .25), .55, .05, 'steel', FR, caps=False)
        for k in range(0, round(L / 1.6) + 1, 1 if s.q == 0 else 3): u = L * k / round(L / 1.6); s.beam(W(u, .1, .05), W(u, 7.5, .05), .1, .12, 'steel', FR, caps=False, up=x)
        s.poly([W(L * .42, 0, .12), W(L * .56, 0, .12), W(L * .56, 3., .12), W(L * .42, 3., .12)], n, 'glass', lin('#14232c'))
    # 북동쪽 벽의 유리 띠
    a, b = at(-96, 104.2), at(-67.5, 70.9); n2 = (b - a).cross(UP).normalized(); n2 = n2 if n2.x > 0 else -n2; s.poly([a + n2 * .3 + UP * .6, b + n2 * .3 + UP * .6, b + n2 * .3 + UP * 6.8, a + n2 * .3 + UP * 6.8], n2, 'glass', lin('#35617c'))
    if s.q < 2: L2 = (b - a).length; [s.beam(a.lerp(b, k / 18) + n2 * .35 + UP * .5, a.lerp(b, k / 18) + n2 * .35 + UP * 8.2, .25, .3, 'plaster', WH, caps=False) for k in range(19)]; s.beam(a + n2 * .4 + UP * 3.7, b + n2 * .4 + UP * 3.7, .12, .3, 'steel', FR)
    # 위로 벌어진 타원 방. 참고 자료의 테두리는 높이 17m 라 5.6m 남쪽이 제자리다
    m, C = (64, 32, 14)[s.q], (-62, 54.6); T2 = math.radians(-12); el = lambda j, f, y: (lambda t: at(C[0] + 11.8 * f * math.cos(t) * math.cos(T2) - 7.9 * f * math.sin(t) * math.sin(T2), C[1] + 11.8 * f * math.cos(t) * math.sin(T2) + 7.9 * f * math.sin(t) * math.cos(T2), y if y < 6 else 6 + (y - 6) * (.8 + .23 * math.sin(t + .35))))(j * math.tau / m)
    lv = [(-.5, .72), (3, .76), (6, .81), (9, .86), (12, .92), (15, .97), (17, 1.)]
    s.grid([[el(j, f, y) for j in range(m + 1)] for y, f in lv], 'plaster', mul(WH, 1.12), lambda i, j: (j / m * 31, lv[i][0] / 2), wrap=True, flip=False); s.grid([[el(j, f, y) for j in range(m + 1)] for f, y in ((1, 17), (.93, 17), (.9, 16.2))], 'plaster', WH, lambda i, j: (j * .3, i * .4), wrap=True, flip=False); s.poly([el(j, .9, 16.3) for j in range(m)], (el(0, .9, 16.3) - el(m // 4, .9, 16.3)).cross(el(m // 4, .9, 16.3) - el(m // 2, .9, 16.3)) * 1., 'rib', lin('#b9c6ca')); s.grid([[el(j, f, y) for j in range(m + 1)] for f, y in ((.905, 16.1), (.8, 16.7))], 'glass', lin('#33454b'), lambda i, j: (j * .3, i * .4), wrap=True, flip=False)
    if s.q == 0:                                                        # 흰 판의 이음매
        fy = lambda y: pw(lv, y) + .0008
        for y in (1.6, 3.8, 6, 8.2, 10.4, 12.6, 14.8): s.pipe([el(j, fy(y), y) for j in range(m + 1)], .018, 'plaster', mul(WH, .55), sides=3)
        for k in range(0, m, 3): s.pipe([el(k, f + .0008, y) for y, f in lv], .018, 'plaster', mul(WH, .55), sides=3)
    # 강 쪽 아랫배의 활꼴 푸른 유리창
    if s.q < 2:
        for j0, j1, h in ((round(m * .74), round(m * 1.02), 6.),):
            for j in range(j0, j1):
                H = lambda j: h * math.sqrt(max(0, 1 - ((j - (j0 + j1) / 2) / ((j1 - j0) / 2)) ** 2)); f = lambda y: .725 + .0145 * y + .012; p = [el(j, f(0), 0), el(j + 1, f(0), 0), el(j + 1, f(H(j + 1)), H(j + 1)), el(j, f(H(j)), H(j))]; s.poly(p, p[0] - at(*C), 'glass', GL)
                if j % 2 == 0: s.beam(p[0], p[3], .08, .08, 'steel', FR, caps=False)
                for y in (1.5, 3, 4.5):
                    if H(j) > y and H(j + 1) > y: s.beam(el(j, f(y) + .003, y), el(j + 1, f(y) + .003, y), .08, .08, 'steel', FR, caps=False)
    # 뾰족한 지붕 끝을 받치는 V 기둥과 나란한 그늘살
    b = at(-57.5, 43., 0); s.pipe([b, at(-60, 45, T - .7)], .32, 'plaster', WH, sides=(12, 8, 4)[s.q]); s.pipe([b, at(-55, 42.5, T - .7)], .32, 'plaster', WH, sides=(12, 8, 4)[s.q])
    # 서쪽 별채
    s.slab(lo([(-132.5, 75.5), (-120.5, 84), (-116, 78), (-121.5, 74), (-119.5, 70), (-125, 66)], -2.3), 0, 6.8, 'panel', lin('#c9ccca'), top=lin('#cdd4d6')); s.slab(lo([(-124.5, 65.5), (-119.5, 69.5), (-115, 61.5), (-119.5, 58.3)], -1.5), 0, 4.2, 'panel', lin('#c4b98f'), top=lin('#b5b2a6'))
def lookout(s):
    """전망탑: 흰 강관을 비스듬히 엮은 둥근 탑. 위가 벌어지고 꼭대기에 둥근 방"""
    C, H = (-113.3, 109.9), 36.; W = lin('#dfe1e0'); m = (20, 14, 8)[s.q]; R = lambda y: 4.1 + 1.85 * (y / H) ** 1.3; p = lambda a, y, d=0.: at(C[0] + (R(y) + d) * math.cos(a), C[1] + (R(y) + d) * math.sin(a), y); lv = [0, 4.6, 9.2, 13.8, 18.4, 23., 27.6, 30.4]
    for i, (y0, y1) in enumerate(zip(lv, lv[1:])):
        for j in range(m):
            a0, a1 = j * math.tau / m, (j + 1) * math.tau / m
            if s.q < 2 or j % 2 == 0: s.pipe([p(a0 + (i % 2) * .5 * (a1 - a0), y0), p(a0 + ((i + 1) % 2) * .5 * (a1 - a0), y1)], .13, 'plaster', W, sides=(6, 4, 3)[s.q])
            if s.q < 2: s.pipe([p(a1 + (i % 2) * .5 * (a1 - a0), y0), p(a0 + ((i + 1) % 2) * .5 * (a1 - a0), y1)], .13, 'plaster', W, sides=(6, 4)[s.q])
    for y in lv[1:] + [H - .4]: s.pipe([p(j * math.tau / (m * 2), y) for j in range(m * 2 + 1)], .2, 'plaster', W, sides=(6, 4, 3)[s.q])
    s.beam(at(*C, 0), at(*C, 31), 2.2, 2.2, 'glass', lin('#cfdadb'))
    if s.q < 2: [s.beam(at(*C, y), at(*C, y + .25), 2.35, 2.35, 'plaster', W) for y in lv[1:]]; n = 18 if s.q == 0 else 9; ST = [(lambda a: at(C[0] + 2.9 * math.cos(a), C[1] + 2.9 * math.sin(a), 30.4 * k / (n * 4)))(k * math.tau / n) for k in range(n * 4 + 1)]; [s.beam(a, b, 1.1, .16, 'steel', lin('#b8bcbc'), caps=False) for a, b in zip(ST, ST[1:])]
    m2 = m * 2
    for y0, y1, mat, c, d in ((30.4, 31.1, 'plaster', W, .25), (31.1, 34.6, 'glass', lin('#5d7f8a'), 0), (34.6, H, 'plaster', W, .3)): s.grid([[p(j * math.tau / m2, y, d) for j in range(m2 + 1)] for y in (y0, y1)], mat, c, lambda i, j: (j * .5, i * 1.5), wrap=True, flip=False)
    s.poly([p(j * math.tau / m2, 30.4, .25) for j in range(m2)], -UP, 'plaster', mul(W, .7)); s.poly([p(j * math.tau / m2, H, .3) for j in range(m2)], UP, 'plaster', lin('#c3c8c9'))
    if s.q < 2: [s.beam(p(j * math.tau / m, 31, .02), p(j * math.tau / m, 34.7, .02), .1, .1, 'plaster', W, caps=False) for j in range(m)]
    s.slab(lo([(-119, 108), (-116, 108.3), (-116, 115), (-118.8, 115)], -1), 0, 3.2, 'concrete', lin('#b5b4ae'))
# ================================================================ 인증센터와 어귀 광장
CERT = [(.7, -1.2), (4.9, 1.7), (6.5, 2.1), (10.5, -2.6), (5.5, -6.4), (4.2, -5.2)]
def floor(s):
    """보 어귀의 붉은 바닥, 벽돌 광장, 주차장 길목. 높이 0 은 보 위 자전거길"""
    # 붉은 바닥과 줄은 노선 포장과 빛이 같아야 해서 게임이 그린다(sections/namhangang-67-land.ts)
    # 찻길과 보도도 게임이 참고 자료 모양대로 깐다(sections/namhangang-50-67-land.json)
    BR = lin('#b9a384'); sheet(s, CERT, 'redbrick', lambda e, n: mul(BR, .9 + .3 * noise.noise(V((e * .9, n * .9, 1.)))), .15, 1.2, .3)
    z = [(7.2, 9.8), (9.6, 6.4)]; a, b = z; k = 9
    for j in range(k): p, q = [(a[0] + (b[0] - a[0]) * t / k * 1.02 - 1.6, a[1] + (b[1] - a[1]) * t / k * 1.02 - .6) for t in (j, j + 1)]; sheet(s, [p, q, (q[0] + .75, q[1] + .55), (p[0] + .75, p[1] + .55)], 'plaster', lin('#d9d4c8' if j % 2 else '#c79352'), .016, 9.)
def cert(s, font):
    """표지석 둘, 안내 기둥, 긴 의자, 부스, 둥근 경비실, 가로등, 파란 표지"""
    G1 = lin('#a9aaab'); st = lambda e, n: at(e, n)
    for (e, n), f in (((5.5, 1.45), 1), ((-.2, 5.25), 1)):                        # 여주보 표지석: 회색 돌기둥 위 검은 고리 셋
        c = at(e, n, .1); a = math.radians(-36); x = V((math.cos(a), 0, -math.sin(a))); z = V((-x.z, 0, x.x)); z = z if z.x < 0 else -z; s.beam(c, c + UP * .28, .78, .78, 'concrete', lin('#5e6062'), up=x); s.beam(c + UP * .28, c + UP * 1.5, .56, .56, 'concrete', G1, up=x)
        for k in range(3 if s.q < 2 else 1): s.pipe([c + UP * (1.52 + k * .12), c + UP * (1.62 + k * .12 if s.q < 2 else 1.86)], .22, 'steel', lin('#1f2225'), sides=(16, 8, 5)[s.q], caps=True)
        w = z.cross(UP); w = UP.cross(z).normalized(); s.text('여주보', font, .24, lambda p, q, c=c, z=z, w=w: c + z * .29 + w * p + UP * (.95 + q), lin('#33363a'), 'plaster', gap=.3, col=True)
    # 광장 난간
    R = [(6.3, 1.9), (10.3, -2.6), (5.6, -6.2)]
    for a, b in zip(R, R[1:]):
        A, B = at(*a, .15), at(*b, .15); k = round((B - A).length / 1.6)
        for y in ((.25, .5, .75, 1.1) if s.q < 2 else (.6, 1.1)): s.pipe([A + UP * y, B + UP * y], .03 if y < 1 else .045, 'steel', SILVER, sides=5 if s.q == 0 else 3)
        if s.q < 2: [s.beam(A.lerp(B, j / k), A.lerp(B, j / k) + UP * 1.1, .06, .06, 'steel', lin('#9ea2a5'), caps=False) for j in range(k + 1)]
    for e, n in ((6.8, .2), (8.3, -1.5)): bench(s, e, n, math.radians(-47), 1.6, True)
    # 짙은 남색 종합안내 기둥과 회색 안내 기둥
    a = math.radians(-50); x = V((math.cos(a), 0, -math.sin(a))); z = V((-abs(x.z), 0, abs(x.x) * 1.)); z = V((-x.z, 0, x.x)); z = z if z.x < 0 else -z; w = UP.cross(z).normalized(); NA = lin('#1b2440')
    c = at(6.1, -3.6, .15); s.beam(c, c + UP * 2.95, .78, .3, 'steel', NA, up=z); s.text('종합안내', font, .17, lambda p, q: c + z * .16 + w * p + UP * (2.1 + q), lin('#e6e6e4'), 'plaster', gap=.17)
    if s.q < 2: s.pipe([c + z * .157 + w * .16 * math.cos(k * math.tau / 20) + UP * (2.5 + .16 * math.sin(k * math.tau / 20)) for k in range(21)], .015, 'plaster', lin('#d9822b'), sides=4); s.text('i', font, .24, lambda p, q: c + z * .16 + w * p + UP * (2.5 + q), lin('#d9822b'), 'plaster'); s.poly([c + z * .157 + w * p + UP * q for p, q in ((-.16, 1.1), (.16, 1.1), (.16, 1.3), (-.16, 1.3))], z, 'plaster', lin('#b9c8d4'))
    c = at(5.3, -2.4, .15); s.beam(c, c + UP * 2.6, .72, .34, 'plaster', lin('#b4b6b9'), up=z); s.beam(c + UP * 1.05 + z * .25, c + UP * 2.15 + z * .25, 1.2, .08, 'steel', lin('#7f8488'), up=z); s.poly([c + z * .296 + w * p + UP * q for p, q in ((-.55, 1.1), (.55, 1.1), (.55, 2.1), (-.55, 2.1))], z, 'plaster', lin('#d8dbd6'))
    if s.q == 0: [s.poly([c + z * .3 + w * p + UP * q for p, q in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))], z, 'plaster', lin(h)) for a0, a1, b0, b1, h in ((-.48, -.05, 1.6, 2.03, '#a9bfc6'), (.02, .48, 1.72, 2.03, '#c0cbb4'), (-.48, .2, 1.18, 1.5, '#c9c3ae'), (.26, .48, 1.18, 1.62, '#b1bccb'))]
    if s.q < 2: c = at(4.3, -3.4, .15); s.pipe([c, c + UP * .12, c + UP * .36, c + UP * .46], .17, 'steel', lin('#1c1c1e'), sides=12 if s.q == 0 else 6, caps=True)
    # 자전거·보행자 겸용 원판과 뒷면을 보이는 네모 표지
    c = at(6.3, 1.0, .5); s.pipe([c - UP * .4, c + UP * 2.9], .035, 'steel', lin('#9da2a3'), sides=6); zz = V((-.8, 0, .6))
    s.pipe([c + UP * 2.65 + zz * .04, c + UP * 2.65 + zz * .065], .3, 'plaster', lin('#1d48a0'), sides=(24, 12, 6)[s.q], caps=True); s.poly([c + zz * .06 + V((.6, 0, .8)) * p + UP * q for p, q in ((-.24, 1.85), (.24, 1.85), (.24, 2.25), (-.24, 2.25))], zz, 'plaster', lin('#dfe0de'))
    if s.q < 2:   # 원판의 흰 그림: 자전거, 가운데 금, 어른과 아이
        wx = UP.cross(zz).normalized(); D = lambda p, q: c + zz * .07 + wx * p + UP * (2.65 + q); WH = lin('#e9ecec'); L = lambda P, r=.008: s.pipe([D(*q) for q in P], r, 'plaster', WH, sides=4 if s.q == 0 else 3, caps=False); m = 14 if s.q == 0 else 8
        for x in (-.215, -.065): L([(x + .05 * math.cos(k * math.tau / m), -.045 + .05 * math.sin(k * math.tau / m)) for k in range(m + 1)])
        L([(-.215, -.045), (-.175, .035), (-.095, .035), (-.14, -.045), (-.215, -.045)]); L([(-.14, -.045), (-.18, .06), (-.2, .06)]); L([(-.18, .06), (-.16, .06)]); L([(-.065, -.045), (-.1, .07), (-.075, .075)]); L([(.0, -.2), (.0, .2)], .006)
        for x, y, h in ((.095, -.1, .2), (.195, -.1, .13)): s.pipe([D(x, y + h + .012) - zz * .004, D(x, y + h + .012) + zz * .004], h * .13, 'plaster', WH, sides=10, caps=True); s.poly([D(x + u * h, y + v * h) for u, v in ((-.2, .84), (.2, .84), (.2, .4), (.12, .4), (.12, 0), (.03, 0), (.03, .38), (-.03, .38), (-.03, 0), (-.12, 0), (-.12, .4), (-.2, .4))], zz, 'plaster', WH)
    if s.q < 2: ww = UP.cross(zz).normalized(); s.text('20', font, .32, lambda p, q: c + zz * .07 + ww * p + UP * (2.05 + q), lin('#1f2124'), 'plaster', gap=.2)
    c = at(6.83, -6.16, .0); s.pipe([c, c + UP * 2.6], .045, 'steel', lin('#8f9496'), sides=6); s.beam(c + UP * 1.75, c + UP * 2.6, .72, .04, 'steel', lin('#a9adad'), up=z)
    # 길목 오른쪽의 긴 여덟모 관리 부스(참고 자료 4.2 x 2.9m): 스테인리스 벽(2015-08 참고 자료), 흰 처마, 짙은 널지붕. 높이는 197번 오른쪽 참고 자료에서 어림
    C, X, Y = (-10.76, 3.57), (0.219, 0.976), (-0.976, 0.219); y0 = .02; SS, TEAL = lin('#b3b5b4'), lin('#a3a5a3')
    def ring(a, b, k=.62): return [(C[0] + X[0] * u + Y[0] * v, C[1] + X[1] * u + Y[1] * v) for u, v in ((a, b * k), (a * .68, b), (-a * .68, b), (-a, b * k), (-a, -b * k), (-a * .68, -b), (a * .68, -b), (a, -b * k))]
    W0, E0 = ring(1.75, 1.1), ring(2.1, 1.45)
    for k in range(8):
        a, b = [at(*W0[(k + j) % 8]) for j in (0, 1)]; o_ = (a + b) / 2 - at(*C); n = V((-(b - a).z, 0, (b - a).x)).normalized(); n = n if n.dot(o_) > 0 else -n; e = n * .025
        s.poly([a + UP * y0, b + UP * y0, b + UP * 1.12, a + UP * 1.12], n, 'steel', SS); s.poly([a + UP * 1.12, b + UP * 1.12, b + UP * 2.5, a + UP * 2.5], n, 'plaster', TEAL)
        s.poly([a.lerp(b, .1) + e + UP * 1.3, b.lerp(a, .1) + e + UP * 1.3, b.lerp(a, .1) + e + UP * 2.12, a.lerp(b, .1) + e + UP * 2.12], n, 'glass', lin('#2d4248'))
        if s.q == 0:
            for q, r in ((.1, .1), (.5, .5), (.9, .9)): p = a.lerp(b, q) + e * 1.6; s.beam(p + UP * 1.3, p + UP * 2.12, .05, .04, 'plaster', lin('#d9dcda'), caps=False)
            for y in (1.3, 2.12): s.beam(a.lerp(b, .1) + e * 1.6 + UP * y, b.lerp(a, .1) + e * 1.6 + UP * y, .04, .05, 'plaster', lin('#d9dcda'))
        a, b = [at(*E0[(k + j) % 8]) for j in (0, 1)]; ra, rb = [at(C[0] + X[0] * u, C[1] + X[1] * u, 3.42) for u in ((.75 if q in (0, 1, 6, 7) else -.75) for q in (k, (k + 1) % 8))]
        s.poly([a + UP * 2.48, b + UP * 2.48, b + UP * 2.72, a + UP * 2.72], n, 'steel', lin('#cfd1cf')); s.poly([a + UP * 2.72, b + UP * 2.72, rb, ra] if (ra - rb).length > .1 else [a + UP * 2.72, b + UP * 2.72, ra], n + UP * 1.6, 'wood', lin('#4d4744')); s.poly([a + UP * 2.48, b + UP * 2.48, at(*C, 2.48)], -UP, 'steel', mul(SS, .7))
    # 생울타리 너머의 파란 타원 표지(글씨는 참고 자료에서 읽히지 않아 비운다)와 가로등
    if s.q < 2: c = at(-3.33, -16.37); f = V((0.228, 0, -0.974)); r = UP.cross(f).normalized(); s.pipe([c, c + UP * 2.], .05, 'steel', lin('#a7abad'), sides=6); s.poly([c + f * .06 + r * .85 * math.cos(k * math.tau / 20) + UP * (2.2 + .32 * math.sin(k * math.tau / 20)) for k in range(20)], f, 'plaster', lin('#1f3f8a')); s.poly([c - f * .06 + r * .85 * math.cos(-k * math.tau / 20) + UP * (2.2 + .32 * math.sin(-k * math.tau / 20)) for k in range(20)], -f, 'steel', lin('#9a9d9e'))
    for e, n, dx, dn in ((0.02, -7.52, 0.00, 1.00),): c = at(e, n); s.pipe([c, c + UP * 5.6], .085, 'steel', lin('#5f656b'), sides=8 if s.q == 0 else 5, r1=.07); t = V((dx, 0, -dn)); s.beam(c + UP * 5.55, c + UP * 5.75 + t * 1.5, .3, .09, 'steel', lin('#4f555b'))
    if s.q < 2: c = at(-0.66, -7.27); s.pipe([c, c + UP * .75], .24, 'plaster', lin('#2f6ea8'), sides=12 if s.q == 0 else 6, caps=True)

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); font = bpy.data.fonts.load(args[1]); parts = {}; CUT = [0, PIERS[2] , PIERS[5], PIERS[8], PIERS[12] - 2, ix(590), len(LINE) - 1]
    for q in (0, 1, 2):
        def put(name, fn, dist=2.5, **k): g = G(q); fn(g); parts[f'{name}_{q}'] = g.done(dist, **k)
        for n, (a, b) in enumerate(zip(CUT, CUT[1:])): put(f'k-deck{n}', lambda g: span(g, a, b), 1.5)
        put('k-piers', lambda g: piers(g, font)); put('k-gates', gates); put('k-power', lambda g: power(g, font)); put('k-sail', sail, 3.); put('k-legs', legs); put('k-ring', ring); put('k-bank', bank); put('k-hall', hall, 3.); put('k-lookout', lookout); put('k-cert', lambda g: cert(g, font), 1.); put('k-booth', booth, 1.)
    for n, fn in (('f-cert', floor), ('f-ring', ringfloor)): g = G(0); fn(g); parts[n + '_0'] = g.done(1.2)
    write(parts, args[0])
