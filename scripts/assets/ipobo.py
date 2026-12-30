"""이포보(남한강 43.5km)의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 2 -P scripts/assets/ipobo.py -- <public/models/ipobo-buildings.glb> <OFL 고딕 글꼴.ttf>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
좌표는 실제 방위 그대로다: 기준점(37.407475, 127.542012)에서 잰 동쪽 E 와 북쪽 N(m), 높이 y 는 보 아래 물(해발 25m)에서 위. 놓는 일은 src/world/namhangang-weirs.ts 가 한다.
평면은 참고 자료(1px 12.5cm)에서 재어 1m 안팎, 높이는 참고 자료(다리 위와 양쪽 둑 2015-07-03, 동쪽 둔치 2026-09-03)를 여러 자리에서 겹쳐 재어 1m 안팎의 어림이다. 물속과 상판 밑의 안쪽은 보이지 않아 어림했다. 사진은 재는 데만 썼고 회사 상표는 넣지 않았다.
이름 끝의 0·1·2 는 가까운, 중간, 먼 모습. f- 는 밟는 바닥이고, f- 와 k-plaza 의 높이는 그 자리의 길에서, g- 의 높이는 그 자리의 땅에서 잰다."""
import bpy, os, sys, math, random
from mathutils import Vector as V, noise
from mathutils.geometry import delaunay_2d_cdt
V2 = lambda p: V((p[0], p[1]))
args = sys.argv[sys.argv.index('--') + 1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings import Shell, LAYERS, TILE, lin, write
UP = V((0, 1, 0))
def at(e, n, y=0.): return V((e * .99854, y, -n * .99989))          # 앱의 지도 배율에 맞춘다
def mul(c, k): return tuple(min(4., q * k) for q in c)

class G(Shell):
    """q: 0 가까운, 1 중간, 2 먼 모습"""
    def __init__(s, q): super().__init__(q == 0); s.q, s.r = q, random.Random(7)
    def lay(s, m): return LAYERS.index(m)
    def size(s, m): return TILE[m]
    def poly(s, P, n, mat, tint, uv=None):
        """볼록한 면. 점마다 노멀이 같다"""
        P = [V(p) for p in P]; n = V(n).normalized(); tw, th = s.size(mat)
        if uv is None: a = (P[1] - P[0]); a = (a - n * a.dot(n)).normalized(); b = n.cross(a); uv = [((p - P[0]).dot(a) / tw, (p - P[0]).dot(b) / th) for p in P]
        k = len(s.p); L = s.lay(mat)
        for p, t in zip(P, uv): s.p.append(p); s.n.append(n); s.t.append(t); s.c.append(tint); s.l.append([L, 1.])
        c = sum(((P[i] - P[0]).cross(P[i + 1] - P[0]) for i in range(1, len(P) - 1)), V()); idx = list(range(len(P)))
        if c.dot(n) < 0: idx.reverse()
        for i in range(1, len(P) - 1, 2): s.f.append((k + idx[0], k + idx[i], k + idx[i + 1], k + idx[min(i + 2, len(P) - 1)]))
    def grid(s, rows, mat, tint, uvs, wrap=False, flip=False, sharp=False):
        """매끈한 면: rows[i][j] 점, uvs[i][j]. tint 는 색이나 (i, j) 를 받는 함수"""
        H, W = len(rows), len(rows[0]); k = len(s.p); L = s.lay(mat); f = tint if callable(tint) else (lambda i, j: tint)
        for i in range(H):
            for j in range(W):
                a = rows[min(H - 1, i + 1)][j] - rows[max(0, i - 1)][j]; b = rows[i][(j + 1) % W if wrap else min(W - 1, j + 1)] - rows[i][(j - 1) % W if wrap else max(0, j - 1)]
                if wrap and j == W - 1: b = rows[i][1] - rows[i][j - 1]
                if wrap and j == 0: b = rows[i][1] - rows[i][W - 2]
                n = b.cross(a); n = n.normalized() if n.length > 1e-9 else UP
                s.p.append(rows[i][j]); s.n.append(-n if flip else n); s.t.append(uvs(i, j)); s.c.append(f(i, j)); s.l.append([L, 1.])
        for i in range(H - 1):
            for j in range(W - 1): a = k + i * W + j; q = (a, a + 1, a + W + 1, a + W); s.f.append(tuple(reversed(q)) if flip else q)
    def slab(s, P, y0, y1, mat, tint, top=None, sides=True, bottom=False, step=0):
        """평면 다각형(E, N)을 세운 덩어리. 볼록하거나 네모여야 한다"""
        c = sum((at(*p) for p in P), V()) / len(P)
        s.poly([at(*p, y1) for p in P], UP, mat, top or tint)
        if bottom: s.poly([at(*p, y0) for p in P], -UP, mat, tint)
        if sides:
            for a, b in zip(P, P[1:] + P[:1]):
                A, B = at(*a), at(*b); n = (B - A).cross(UP); n = n if n.dot((A + B) / 2 - c) > 0 else -n; s.poly([at(*a, y0), at(*b, y0), at(*b, y1), at(*a, y1)], n, mat, tint)
    def beam(s, a, b, w, h, mat, tint, caps=True, round_=.0, up=UP):
        """각재. a, b 는 가운데 선(세계 점). round_ 이 있으면 모서리를 깎는다"""
        a, b = V(a), V(b); t = (b - a).normalized(); x = t.cross(up); x = (x if x.length > .01 else t.cross(V((1, 0, 0)))).normalized(); y = x.cross(t).normalized(); r = min(round_, w / 2.2, h / 2.2) if s.q == 0 else 0; L = (b - a).length; tw, th = s.size(mat)
        W, H = w / 2, h / 2; C = [(-W + r, -H), (W - r, -H), (W, -H + r), (W, H - r), (W - r, H), (-W + r, H), (-W, H - r), (-W, -H + r)] if r else [(-W, -H), (W, -H), (W, H), (-W, H)]
        for i, (p, q) in enumerate(zip(C, C[1:] + C[:1])):
            n = x * (q[1] - p[1]) - y * (q[0] - p[0]); u0 = s.r.random() if i == 0 else u0; d = math.hypot(q[0] - p[0], q[1] - p[1])
            s.poly([a + x * p[0] + y * p[1], a + x * q[0] + y * q[1], b + x * q[0] + y * q[1], b + x * p[0] + y * p[1]], n, mat, tint, [(u0, i * .13), (u0, i * .13 + d / th), (u0 + L / tw, i * .13 + d / th), (u0 + L / tw, i * .13)])
        if caps: s.poly([a + x * p[0] + y * p[1] for p in C], -t, mat, tint); s.poly([b + x * p[0] + y * p[1] for p in C], t, mat, tint)
    def pipe(s, pts, r, mat, tint, sides=None, caps=False, r1=None):
        """둥근 관이나 줄기"""
        pts = [V(p) for p in pts]; m = sides or (10 if s.q == 0 else 6 if s.q == 1 else 4); rows = []; X = None; run = 0; runs = []
        for i, p in enumerate(pts):
            t = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
            X = (X - t * X.dot(t)).normalized() if X else (t.cross(UP) if abs(t.y) < .9 else t.cross(V((1, 0, 0)))).normalized(); Y = t.cross(X); q = r + ((r1 if r1 is not None else r) - r) * i / max(1, len(pts) - 1)
            rows.append([p + X * math.cos(j * math.tau / m) * q + Y * math.sin(j * math.tau / m) * q for j in range(m + 1)]); run += (p - pts[i - 1]).length if i else 0; runs.append(run)
        tw, th = s.size(mat); s.grid(rows, mat, tint, lambda i, j: (runs[i] / tw, j / m * r * 6.28 / th), wrap=True, flip=(rows[0][1] - rows[0][-2]).cross(rows[1][0] - rows[0][0]).dot(rows[0][0] - pts[0]) < 0)
        if caps:
            for e, k in ((0, 1), (-1, -1)): s.poly(rows[e][:m], (pts[0] - pts[1]) if e == 0 else (pts[-1] - pts[-2]), mat, tint)
    def text(s, word, font, h, place, tint, mat, gap=1., col=False, cap=0., bold=0.):
        """글자 면. place(u, v) 는 글자 판의 자리(m)를 세계 점으로 바꾼다. 가운데가 (0, 0)"""
        if s.q == 2: return
        for i, ch in enumerate(word):
            c = bpy.data.curves.new('t', 'FONT'); c.body = ch; c.font = font; c.size = h; c.resolution_u = 2 if s.q == 0 else 1; c.align_x = 'CENTER'; c.offset = bold; o = bpy.data.objects.new('t', c); m = o.to_mesh(); m.calc_loop_triangles()
            ys = [v.co.y for v in m.vertices] or [0]; my = (min(ys) + max(ys)) / 2; k = (i - (len(word) - 1) / 2) * gap
            f = lambda v: place(v.co.x, v.co.y - my - k) if col else place(v.co.x + k, v.co.y - my)
            n = (place(1, 0) - place(0, 0)).cross(place(0, 1) - place(0, 0)).normalized()
            for t in m.loop_triangles: s.poly([f(m.vertices[j]) for j in t.vertices], n, mat, tint)
            o.to_mesh_clear(); bpy.data.objects.remove(o)
    def done(s, dist=3., rays=None, low=.3): s.ao(dist, rays or (20, 14, 10)[s.q], low, .02); return s

# ================================================================ 자리
def pw(T, x):
    if x <= T[0][0]: return T[0][1]
    for (a, p), (b, q) in zip(T, T[1:]):
        if x <= b: return p + (q - p) * (x - a) / (b - a)
    return T[-1][1]
# 상판 가운데 선(서→동)
AXIS = [(-433, -382.5), (-420, -373.8), (-400, -360.6), (-386, -353), (-370, -344.3), (-350, -334.6), (-330, -326), (-310, -318.4), (-290, -311.5), (-270, -305.8), (-250, -301), (-225, -296.4), (-200, -293), (-175, -290.6), (-150, -289.4), (-125, -289.8), (-100, -291.3), (-75, -292.4), (-50, -292.7), (-25, -291.8), (0, -289.9), (20, -287.4), (50, -281.8), (88, -271.2), (110, -264.1), (130, -256.2), (150, -247.1), (170, -237.3), (190.9, -226.7)]
def spline(P, step):
    """캣멀롬으로 부드럽게 잇고 같은 간격으로 나눈다. 돌려주는 값은 [(E, N, 접선 E, 접선 N)]"""
    o = []; Q = [tuple(2 * a - b for a, b in zip(P[0], P[1]))] + list(P) + [tuple(2 * a - b for a, b in zip(P[-1], P[-2]))]
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(12): t = k / 12; o.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    o.append(tuple(P[-1])); L = [0]
    for p, q in zip(o, o[1:]): L.append(L[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    m = max(1, round(L[-1] / step)); R = []
    for i in range(m + 1):
        u = L[-1] * i / m; R.append((pw(list(zip(L, [p[0] for p in o])), u), pw(list(zip(L, [p[1] for p in o])), u)))
    return [(p[0], p[1], *(lambda x, y: (x / math.hypot(x, y), y / math.hypot(x, y)))(R[min(m, i + 1)][0] - R[max(0, i - 1)][0], R[min(m, i + 1)][1] - R[max(0, i - 1)][1])) for i, p in enumerate(R)]
LINE = spline(AXIS, 1.)                                             # 1m 마다
def deck(e): return pw([(-433, 18.7), (-100, 19.0), (191, 19.3)], e)     # 상판 윗면
HALF = 3.4                                                         # 상판 반폭(난간 턱 바깥까지)
BULB = [(-50, 7.6), (20, 7.8), (88, 7.6)]                          # 둥근 쉼터: E, 반폭 길이
def half(e, side):
    """가장자리까지의 반폭. 둥근 쉼터에서 활처럼 나온다. side 는 +1 북쪽"""
    h = HALF
    for c, r in BULB:
        d = abs(e - c)
        if d < r: h = max(h, HALF + 2.45 * (math.sqrt(1 - (d / r) ** 2)) ** .8)
    if side < 0 and 148 < e < 166: h = max(h, HALF + 2.8 * math.sin((e - 148) / 18 * math.pi) ** .7)      # 전망대 맞은편 남쪽의 둥근 자리
    return h
EGGS = [(-386, -361), (-341, -339.5), (-296, -322), (-248, -309.2), (-199.5, -301.2), (-150.5, -297.2), (-100.8, -299.4)]
CON, DARK, SILVER, RAIL = lin('#b3b1a9'), lin('#85837b'), lin('#c3c5c3'), lin('#a9adb0')
def cross(i, u, y): e, n, tx, tn = LINE[i]; return at(e - tn * u, n + tx * u, y)          # u 는 북쪽이 +

def span(s, i0, i1):
    """상판 한 토막: 바닥, 줄, 턱, 난간, 보. i 는 LINE 의 번호"""
    st = (2, 5, 12)[s.q]; ii = sorted({i0, i1, *range(i0, i1, st)}); r = s.r
    if s.q < 2: ii = sorted(set(ii) | {i for i in range(i0, i1, 1) if any(abs(LINE[i][0] - c) < rr + 1.2 for c, rr in BULB)})
    E = [LINE[i][0] for i in ii]
    def strip(f, mat, tint, uw, flip=False):
        """f(i, j) 가 점, j 는 0..n"""
        rows = [[f(i, j) for j in range(uw[0])] for i in ii]; th = s.size(mat)
        s.grid(rows, mat, tint, lambda a, b: (ii[a] / th[0], uw[1][b] / th[1]), flip=flip)
    # 바닥: 가운데 노란 줄, 양쪽 흰 줄. 얼룩은 꼭짓점 색으로
    fl = lin('#aaa497'); f0 = lambda a, b: mul(fl, .93 + .14 * noise.noise(V((ii[a] * .13, b * 1.7, 3.))))
    U = [-1, -.5, 0, .5, 1]; strip(lambda i, j: cross(i, (half(LINE[i][0], 1) if U[j] > 0 else half(LINE[i][0], -1)) * U[j] * .92, deck(LINE[i][0])), 'concrete', f0, (5, [-3, -1.5, 0, 1.5, 3]), True)
    if s.q < 2:
        for u, w, c in ((-.05, .06, lin('#c99a2b')), (2.35, .06, lin('#cfccc2')), (-2.45, .06, lin('#cfccc2'))): strip(lambda i, j: cross(i, u + w * (j * 2 - 1), deck(LINE[i][0]) + .012), 'plaster', c, (2, [0, .12]), True)
    # 턱과 옆면, 밑의 상자형 보. 동쪽 세 경간은 교각 위가 두껍고, 수문 위는 고르다
    dep = lambda e: (1.55 + 2.3 * max(0, 1 - min(abs(e - c) for c in (-50, 20, 88, 150)) / 27) ** 1.7) if -62 < e < 178 else 1.9
    for sd in (1, -1):
        h = lambda i: half(LINE[i][0], sd); D = lambda i: deck(LINE[i][0]); P = [(-.42, 0), (-.42, .24), (0, .24), (0, -.42), (-1.05, -.6)]
        for a, b, m, c in ((0, 1, 'concrete', CON), (1, 2, 'concrete', mul(CON, 1.05)), (2, 3, 'concrete', CON), (3, 4, 'concrete', DARK)):
            strip(lambda i, j: cross(i, sd * (h(i) + P[(a, b)[j]][0]), D(i) + P[(a, b)[j]][1]), m, c, (2, [0, .45]), sd > 0)
        strip(lambda i, j: cross(i, sd * ((h(i) - 1.05) if j == 0 else 2.05), D(i) - (.6 if j == 0 else dep(LINE[i][0]))), 'concrete', mul(CON, .92), (2, [0, 2.2]), sd > 0)
    strip(lambda i, j: cross(i, 2.05 * (j * 2 - 1), deck(LINE[i][0]) - dep(LINE[i][0])), 'concrete', DARK, (2, [0, 4.1]), False)
    # 난간: 둥근 손잡이 관 하나와 가는 가로대 넷, 안으로 휜 납작한 기둥
    for sd in (1, -1):
        edge = lambda i: half(LINE[i][0], sd) - .2
        gate = lambda e: sd > 0 and 146.5 < e < 159          # 전망대로 드나드는 틈
        runs, cur = [], []
        for i in ii:
            if gate(LINE[i][0]): runs.append(cur); cur = []
            else: cur.append(i)
        runs.append(cur)
        for R in runs:
            if len(R) < 2: continue
            for y, u, w in ([(1.18, -.17, .048)] + [(.42 + .165 * k, .0 - .035 * k, .02) for k in range(4)] if s.q == 0 else [(1.18, -.17, .055), (.55, -.03, .035), (.86, -.08, .035)] if s.q == 1 else [(1.15, -.15, .09), (.7, -.05, .09)]):
                s.pipe([cross(i, sd * (edge(i) + u), deck(LINE[i][0]) + y) for i in R], w, 'steel', SILVER, sides=(7 if w > .04 else 4) if s.q == 0 else 3)
            if s.q < 2:
                for i in range(R[0], R[-1] + 1, 2 if s.q == 0 else 4):
                    e, n, tx, tn = LINE[i]; t = V((tx, 0, -tn)); q = [cross(i, sd * (edge(i) + u), deck(e) + y) for u, y in ((.06, .22), (.1, .55), (.02, .9), (-.17, 1.2))]
                    for a, b in zip(q, q[1:]) if s.q == 0 else [(q[0], q[3])]: s.beam(a, b, .035, .15 if s.q == 0 else .13, 'steel', RAIL, caps=False, up=t)
    # 가로등: 남쪽에 서고 기운 둥근 판이 달린다
    for i in range(12, len(LINE) - 12, 27):
        if not i0 <= i < i1: continue
        e = LINE[i][0]; y = deck(e); b = cross(i, -half(e, -1) - .12, y); s.pipe([b, b + UP * 4.3], .075, 'steel', lin('#cdd0ce'), sides=(8, 5, 3)[s.q], r1=.06)
        if s.q < 2: c = b + UP * 4.62; n = (UP + (cross(i, 0, 0) - cross(i, -1, 0)) * .55).normalized(); s.pipe([c - n * .04, c + n * .04], .36, 'steel', lin('#c9cbc7'), sides=(16, 8)[s.q], caps=True); s.beam(b + UP * 4.25, c, .05, .05, 'steel', lin('#9ea3a3'), caps=False)

def lobed(s, c, hx, hz, y0, y1, turn, mat, tint, rows, sides=None, cap=False, bottom=False):
    """둥근 기둥이나 나팔꼴 머리: rows 는 [(높이 몫, 배율)]"""
    m = sides or (20, 12, 6)[s.q]; ca, sa = math.cos(turn), math.sin(turn); tw, th = s.size(mat); R = []
    for k, f in rows:
        o = []
        for j in range(m + 1):
            t = j * math.tau / m; x, z = [math.copysign(abs(v) ** .75, v) for v in (math.cos(t), math.sin(t))]; o.append(at(c[0] + (x * hx * ca - z * hz * sa) * f, c[1] + (x * hx * sa + z * hz * ca) * f, y0 + (y1 - y0) * k))
        R.append(o)
    s.grid(R, mat, tint, lambda i, j: (j / m * 3 * (hx + hz) / tw, (y0 + (y1 - y0) * rows[i][0]) / th), wrap=True, flip=False)
    if cap: s.poly(R[-1][:m], UP, mat, tint)

def girderpiers(s):
    """동쪽 세 경간의 교각: 밑은 둥근 기둥, 위 3m 가 나팔처럼 벌어진다"""
    for e, foot in ((-50, -3), (20, -2), (88, 1.5), (150.5, 4.)):
        i = min(range(len(LINE)), key=lambda k: abs(LINE[k][0] - e)); p = LINE[i]; top = deck(e) - 3.7; lobed(s, (p[0], p[1]), 1.95, 2.25, foot, top, math.atan2(p[3], p[2]), 'concrete', CON, [(0, 1), (1 - 4 / (top - foot), 1), (1 - 2.6 / (top - foot), 1.08), (1 - 1.2 / (top - foot), 1.38), (1, 1.75)])

def egg(s):
    """수문 교각 하나와 그 위의 알. 원점은 알의 가운데, x 는 보를 따라 동쪽, z 는 아래쪽 물(북쪽 −)"""
    D = 19.0; K = lambda x, y, z: V((x, y, z)); flat = 'concrete'; r = s.r
    # 알: 길이 18m, 폭 12.4m, 높이 9.4m. 비늘처럼 겹친 마름모 판과 짙은 이음 띠
    cy, A, B, H = D + 2.05 + 4.35, 9., 6.2, 4.7
    def on(u, t, k=1.):
        """u −1..1 긴 축, t 둘레각"""
        w = math.sqrt(max(0, 1 - abs(u) ** 2.15)); y = math.sin(t) * w * H; y = max(y, -4.35) if y < 0 else y; return K(u * A * k, cy + y * k, math.cos(t) * w * B * k)
    met = lin('#9aa0a4'); bands = (-.62, -.3, .02, .34, .66)
    if s.q == 0:
        s.grid([[on(math.sin((i / 16 - 1) * math.pi / 2), j * math.tau / 24, .955) for j in range(25)] for i in range(33)], 'steel', mul(met, .45), lambda i, j: (i * .5, j * .5), wrap=True, flip=True)
        # 비늘은 위아래를 극으로 두고 둘러 붙인다. 양 끝이 뾰족하게 모이지 않는다
        def scale(v, a):
            d = K(math.cos(v) * math.cos(a), math.sin(v), math.cos(v) * math.sin(a)); lo, hi = 0., 12.
            for _ in range(22): k = (lo + hi) / 2; lo, hi = (k, hi) if abs(d.x * k / A) ** 2.15 + (d.y * k / H) ** 2 + (d.z * k / B) ** 2 < 1 else (lo, k)
            return K(d.x * lo, cy + max(-4.35, d.y * lo), d.z * lo)
        nv, na = 30, 46
        for i in range(1, nv):
            for j in range(na):
                b = j + (.5 if i % 2 else 0); f = lambda q: (q / nv - .5) * math.pi; Q = [scale(f(p), q * math.tau / na) for p, q in ((i - 1, b), (i, b - .5), (i + 1, b), (i, b + .5))]; c = sum(Q, V()) / 4
                if c.y < cy - 4.3 or (Q[1] - Q[3]).length < .05: continue
                n = V(((c.x / A) / A, (c.y - cy) / H / H, c.z / B / B)).normalized(); n = (n + V((r.gauss(0, .035), r.gauss(0, .035), r.gauss(0, .035)))).normalized(); s.poly([c + (q - c) * .97 for q in Q], n, 'steel', mul(met, r.uniform(.86, 1.14)))
    else:
        m, w = ((18, 20), (9, 10))[s.q - 1]
        s.grid([[on(math.sin((i / m * 2 - 1) * math.pi / 2), j * math.tau / w) for j in range(w + 1)] for i in range(m + 1)], 'steel', lambda i, j: mul(met, .94 + .1 * ((i + j) % 2)), lambda i, j: (i * .8, j * .8), wrap=True, flip=True)
    for u in bands if s.q < 2 else bands[::2]:
        m = (40, 20, 10)[s.q]; rows = [[on(u + d, j * math.tau / m, 1.012) for j in range(m + 1)] for d in (-.012, .012)]; s.grid(rows, 'steel', lin('#4b5053'), lambda i, j: (i * .2, j * .5), wrap=True, flip=True)
    # 받침판과 물가로 휘어 내려오는 받침
    s.poly([K(x, D + 2.05, z) for x, z in ((-8, -4.6), (8, -4.6), (8, 5.2), (-8, 5.2))], UP, flat, mul(CON, 1.05))
    m = (10, 6, 3)[s.q]; C = [(8 - 5.6 * math.sin(k / m * math.pi / 2) ** .9, D + 1.75 - 5.2 * (1 - math.cos(k / m * math.pi / 2))) for k in range(m + 1)]
    for sd in (1, -1):
        s.poly([K(sd * 8, D + 1.75, -4.6), K(sd * 8, D + 2.05, -4.6), K(sd * 8, D + 2.05, 5.2), K(sd * 8, D + 1.75, 5.2)], V((sd, 0, 0)), flat, CON)
        s.grid([[K(sd * x, y, -4.0), K(sd * x, y, 4.9)] for x, y in C], flat, mul(CON, .85), lambda i, j: (i * .3, j * 3.7), flip=sd > 0)
    for z, d in ((-4.0, -1), (4.9, 1)):
        for a, b in zip(C, C[1:]): s.poly([K(a[0], a[1], z), K(b[0], b[1], z), K(-b[0], b[1], z), K(-a[0], a[1], z)], V((0, 0, d)), flat, CON)
        s.poly([K(-8, D + 1.75, z), K(8, D + 1.75, z), K(8, D + 2.05, z - d * .3), K(-8, D + 2.05, z - d * .3)], V((0, 0, d)), flat, CON)
    # 곧은 다리(물 위쪽)와 뱃머리 꼴 코
    y1 = D - 3.4; w = 2.35; N0, S0 = -4.4, 4.6
    for x in (-w, w): s.poly([K(x, -4, N0), K(x, y1, N0), K(x, y1, S0), K(x, -4, S0)], V((x, 0, 0)), flat, CON)
    s.poly([K(-w, -4, N0), K(w, -4, N0), K(w, y1, N0), K(-w, y1, N0)], V((0, 0, -1)), flat, CON)
    m = (10, 6, 3)[s.q]; arc = [(w * math.cos(math.pi * k / m), w * .95 * math.sin(math.pi * k / m)) for k in range(m + 1)]; NO = 8.6
    for top, z0 in ((y1, S0), (6.2, NO)): s.grid([[K(-x, y, z0 + z) for x, z in arc] for y in (-4, top)], flat, CON, lambda i, j: (j * .6, i * 4), flip=False)
    for x in (-w, w): s.poly([K(x, -4, S0), K(x, 6.2, S0), K(x, 6.2, NO), K(x, -4, NO)], V((x, 0, 0)), flat, CON)
    s.poly([K(-w, 6.2, S0)] + [K(-x, 6.2, NO + z) for x, z in arc] + [K(w, 6.2, S0)], UP, flat, mul(CON, 1.06))
    # 다리 상판 북쪽 끝에서 밑동으로 비스듬히 내려오는 버팀
    N1 = -14.6
    for x in (-1.9, 1.9): s.poly([K(x, D - 2.0, N1), K(x, D - 2.0, N1 + 3.4), K(x, 2.2, N0), K(x, -4, N0), K(x, -4, N0 - 2.6), K(x, 1.6, N0 - 3.1)], V((x, 0, 0)), flat, CON)
    s.poly([K(-1.9, D - 2., N1), K(1.9, D - 2., N1), K(1.9, 1.6, N0 - 3.1), K(-1.9, 1.6, N0 - 3.1)], V((0, .5, -1)), flat, mul(CON, 1.02)); s.poly([K(-1.9, 1.6, N0 - 3.1), K(1.9, 1.6, N0 - 3.1), K(1.9, -4, N0 - 2.6), K(-1.9, -4, N0 - 2.6)], V((0, 0, -1)), flat, CON)
    s.poly([K(-1.9, D - 2., N1 + 3.4), K(1.9, D - 2., N1 + 3.4), K(1.9, 2.2, N0), K(-1.9, 2.2, N0)], V((0, -.5, 1)), flat, DARK); s.poly([K(-1.9, y1, N0), K(1.9, y1, N0), K(1.9, D - 2., N0), K(-1.9, D - 2., N0)], V((0, 0, -1)), flat, CON)
    if s.q < 2:
        # 상판에서 알로 오르는 쇠 계단과 문
        z = -5.6; s.poly([K(-.9, D + 2.1, -6.02), K(.9, D + 2.1, -6.02), K(.9, D + 4.6, -6.02), K(-.9, D + 4.6, -6.02)], V((0, 0, -1)), 'steel', lin('#34383a')); st = lin('#a3a9ad')
        for k in range(9): s.beam(K(-3.4 + k * .3, D + .3 + k * .22, z), K(-3.4 + k * .3, D + .3 + k * .22, z - .9), .28, .04, 'steel', st)
        for dz in (0, -.9): s.beam(K(-3.6, D + .15, z + dz), K(-.8, D + 2.15, z + dz), .06, .2, 'steel', st); s.pipe([K(-3.6, D + 1.2, z + dz), K(-.8, D + 3.2, z + dz), K(1., D + 3.2, z + dz)], .025, 'steel', st, sides=5); s.pipe([K(1., D + 2.1, z + dz), K(1., D + 3.2, z + dz)], .025, 'steel', st, sides=5)
        s.beam(K(-.9, D + 2.1, z - .45), K(1.1, D + 2.1, z - .45), .95, .06, 'steel', st)

FIN = -252.5
def wing(s, i0, i1):
    """상판 북쪽을 따라가는 은빛 날개. 안쪽은 둥근 관처럼 말리고 바깥은 비스듬히 내려온다. 가운데 하나가 꼬리처럼 솟아 물까지 닿는다"""
    st = (1, 3, 8)[s.q]; ii = sorted({i0, i1, *range(i0, i1, st), *(i for i in range(i0, i1) if s.q < 2 and abs(LINE[i][0] - FIN) < 16), *(i for i in range(i0, i1, 2) if abs(LINE[i][0] - FIN) < 14)})
    def sec(e):
        d = (e - FIN); g, t = math.exp(-(d / 4.6) ** 2), math.exp(-(d / 3.4) ** 2); top = 1.15 + 5.6 * g; tx, ty = 4.7 + 9.6 * t ** 1.3, -2.9 - 15.6 * t ** 1.3; b = 3.6 + 8.9 * t ** 1.3
        return [(.75, -.7), (.75, .35 + g * 2.4), (1.0, top - .35), (1.45, top), (2.1 + g * .5, top - .15 - g * .5), (2.9 + 1.1 * t, top * .55 - .35), (3.8 + 3.2 * t, -1.35 - 1.8 * t), (tx, ty), (b, ty - .45), (2.2, -2.0 - 2 * t), (.75, -.7)]
    S = [sec(LINE[i][0]) for i in ii]; w = lin('#d3d6d7')
    s.grid([[cross(i, HALF + u, deck(LINE[i][0]) + v) for u, v in q] for i, q in zip(ii, S)], 'steel', lambda a, b: mul(w, (.72 if b in (0, 8, 9, 10) else 1.) * (.95 + .08 * noise.noise(V((ii[a] * .11, b * .6, 0))))), lambda a, b: (ii[a] * .5, b * .7), flip=True)
    for k in (0, -1):
        i, q = ii[k], S[k]; c = [cross(i, HALF + u, deck(LINE[i][0]) + v) for u, v in q[:-1]]; n = V((LINE[i][2], 0, -LINE[i][3])) * (-1 if k == 0 else 1)
        if (k == 0 and i0 == WING[0]) or (k == -1 and i1 == WING[1]): s.poly(c, n, 'steel', w)
    if s.q == 2: return
    # 판 이음과 바깥 조명 받침, 안쪽 받침살
    for i in range(i0, i1, 3 if s.q == 0 else 6):
        e = LINE[i][0]
        if abs(e - FIN) < 11: continue
        q = sec(e); P = [cross(i, HALF + u + .02, deck(e) + v + .02) for u, v in q[1:8]]; t = V((LINE[i][2], 0, -LINE[i][3])); s.pipe(P, .035, 'steel', lin('#7d8285'), sides=4 if s.q == 0 else 3)
        if s.q == 0: s.beam(cross(i, HALF + .05, deck(e) - .3), cross(i, HALF + .8, deck(e) - .3), .1, .12, 'steel', lin('#8c9194'), caps=False)
        if i % 6 == 0: a = cross(i, HALF + 4.3, deck(e) - 2.2); s.beam(a, a + (cross(i, 1, 0) - cross(i, 0, 0)) * 1. + UP * .25, .07, .07, 'steel', lin('#9a9fa1')); s.beam(a + (cross(i, 1, 0) - cross(i, 0, 0)) * .95 + UP * .05, a + (cross(i, 1, 0) - cross(i, 0, 0)) * .95 + UP * .45, .4, .22, 'steel', lin('#83888b'))

def masts(s):
    """꼬리 둘레의 조명탑 다섯: 관 기둥 위에 등이 여러 줄"""
    for e in (-262.5, -258.8, -255.2, -245.8, -241.2):
        i = min(range(len(LINE)), key=lambda k: abs(LINE[k][0] - e)); b = cross(i, HALF - .75, deck(e)); s.pipe([b, b + UP * 11.4], .17, 'steel', lin('#b9bcbb'), sides=(10, 6, 4)[s.q], r1=.12); t = V((LINE[i][2], 0, -LINE[i][3]))
        for k in range(3): c = b + UP * (9.7 + k * .75); s.beam(c - t * .85, c + t * .85, .08, .08, 'steel', lin('#6e7375')); [s.beam(c + t * x - UP * .02, c + t * x + UP * .42, .34, .3, 'steel', lin('#5d6264')) for x in (-.6, 0, .6)] if s.q < 2 else s.beam(c + UP * .2 - t * .8, c + UP * .2 + t * .8, .3, .42, 'steel', lin('#5d6264'))
    # 꼬리 밑의 낮은 콘크리트 받침
    lobed(s, (-255.6, -283.4), 3.7, 5.6, -3, 1.1, .1, 'concrete', mul(CON, .95), [(0, 1), (1, 1)], cap=True)

# 물 위쪽과 아래쪽을 가르는 선(수문, 그 끝에서 층층이 낮아지는 고정보)
CREST = [(-431, -389), (-410, -378), (-386, -367), (-363, -354.5), (-341, -345), (-318, -335.5), (-296, -327.3), (-272, -320), (-248, -314.2), (-224, -309.6), (-199.5, -306), (-175, -303.4), (-150.5, -301.9), (-125, -302.2), (-100.8, -303.8), (-78, -304.6)]
UPPER = [(-78, -304.6), (-69, -308), (-50, -308), (-30, -307.4), (-18, -304.2), (-8, -297.5), (0, -288.6), (8, -279), (18, -270.8), (30, -265.4), (45.5, -263.4)]
LOWER = [(-79, -298), (-69, -296), (-52, -295.6), (-40, -293.6), (-30, -290.4), (-20, -284.6), (-10, -275), (0, -266.4), (12, -258.8), (28, -253.6), (45.5, -252)]
def gates(s):
    P = spline(CREST, (3, 8, 24)[s.q]); th = s.size('concrete'); side = lambda p, u, y: at(p[0] - p[3] * u, p[1] + p[2] * u, y); f = lin('#6e6a60')
    for u0, y0, u1, y1, c in ((-.5, -4, -.5, 2.7, f), (-.5, 2.7, .5, 2.7, f), (.5, 2.7, .7, -4, f)): s.grid([[side(p, u0, y0), side(p, u1, y1)] for p in P], 'concrete', c, lambda i, j: (i * 1.2, j * 1.4), flip=True)
def cascade(s):
    """고정보: 여섯 층의 낮은 콘크리트 턱. 물은 src/world/namhangang-weirs.ts 가 얹는다"""
    m = (48, 24, 10)[s.q]; A, B = spline(UPPER, .5), spline(LOWER, .5); pt = lambda i, k, y: (lambda a, b: at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, y))(A[round((len(A) - 1) * i / m)], B[round((len(B) - 1) * i / m)])
    prof = [(-.05, -4), (-.05, 2.75)] + [q for k in range(6) for q in ((k / 6 + .04, 2.75 - k * .5), (k / 6 + .05, 2.25 - k * .5))] + [(1.05, -.25), (1.06, -4)]
    s.grid([[pt(i, k, y) for k, y in prof] for i in range(m + 1)], 'concrete', lin('#7a766b'), lambda i, j: (i * 1.2, j * .6), flip=True)
    a, b = LOWER[-1], UPPER[-1]; s.beam(at(45.9, a[1] + 2.4, 1.6), at(45.9, b[1] - 2., 1.6), .8, 4.6, 'concrete', CON)
def ring(s):
    """물놀이 못을 두른 둥근 콘크리트 턱: 가운데 (−40, −263), 반지름 53.5m"""
    m = (96, 48, 24)[s.q]; a0, a1 = math.radians(208), math.radians(-34); P = [(math.cos(a0 + (a1 - a0) * i / m), math.sin(a0 + (a1 - a0) * i / m), .75 if i / m < .9 else .75 - 8 * (i / m - .9)) for i in range(m + 1)]
    for r0, y0, r1, y1 in ((52.6, -3, 52.6, 0), (52.6, 0, 54.4, 0), (54.4, 0, 54.4, -3)): s.grid([[at(-40 + c * r0, -263 + n * r0, h + y0), at(-40 + c * r1, -263 + n * r1, h + y1)] for c, n, h in P], 'concrete', lin('#a8a28f'), lambda i, j: (i * 1.4, j * .8), flip=True)

# ================================================================ 전망대
TC, TA = (147.2, -227.6), math.radians(-70)                          # 가운데와 긴 축(남남동) 방향
def tw(a, b, y): """a 긴 축(남쪽 +), b 옆(동쪽 +)"""; return at(TC[0] + math.cos(TA) * a - math.sin(TA) * b, TC[1] + math.sin(TA) * a + math.cos(TA) * b, y)
def hull(t, L, W, sq=.62): c, n = math.cos(t), math.sin(t); return math.copysign(abs(c) ** sq, c) * L, math.copysign(abs(n) ** sq, n) * W
def tower(s, font):
    D = deck(150); m = (48, 24, 14)[s.q]; W_, GL = lin('#dcdcd6'), lin('#4d7486'); base = 4.
    ringf = lambda y, L, W: [tw(*hull(j * math.tau / m, L, W), y) for j in range(m + 1)]
    grow = lambda k: (9.4 + 3.2 * k ** .85, 5.6 + 2.4 * k ** .85); rim = lambda j: pw([(-14, 0.), (-1.5, 0.), (3.5, 1.5), (14, 1.5)], hull(j * math.tau / m, 12.6, 8)[0])   # 남쪽 절반의 난간벽이 1.5m 높다
    # 흰 콘크리트 목
    NK = [(0, 1.), (1, 1.)]; s.grid([ringf(y, 7.2, 4.6) for y in (base, D + .1)], 'plaster', W_, lambda i, j: (j * .9, i * 7), wrap=True, flip=True)
    if s.q < 2:
        for j in range(3, m, m // 8):
            for y in (base + 4, base + 8.2, base + 12.2): a, b = [tw(*[v * 1.004 for v in hull(t * math.tau / m, 7.2, 4.6)], y) for t in (j, j + (1.2 if s.q == 0 else .7))]; s.poly([a, b, b + UP * 1.1, a + UP * 1.1], (a + b) / 2 - tw(0, 0, y), 'glass', GL)
    s.poly(ringf(D - .1, 9.4, 5.6)[:m], -UP, 'plaster', mul(W_, .8))
    # 유리 몸통: 위로 벌어지는 여섯 층과 흰 가로띠
    H = 8.2; rows = 7
    for k in range(rows if s.q < 2 else 1):
        n = rows if s.q < 2 else 1; k0, k1 = k / n, (k + 1) / n; R = [[tw(*hull(j * math.tau / m, *grow(q)), D + .1 + (H + rim(j) - .1) * q) for j in range(m + 1)] for q in (k0, k1)]
        for j in range(m):
            P = [R[0][j], R[0][j + 1], R[1][j + 1], R[1][j]]; nn = (P[1] - P[0]).cross(P[3] - P[0]); nn = nn if nn.dot(P[0] - tw(0, 0, P[0].y)) > 0 else -nn; s.poly(P, nn, 'glass', mul(GL, s.r.uniform(.75, 1.3)), [(0, 0), (1, 0), (1, 1), (0, 1)])
    for k in range(rows + 1) if s.q == 0 else range(0, rows + 1, 2) if s.q == 1 else (3, 5):
        q = k / rows; s.pipe([tw(*[v * 1.006 for v in hull(j * math.tau / m, *grow(q))], D + .1 + (H + rim(j) - .1) * q) for j in range(m + 1)], .075 if s.q < 2 else .14, 'plaster', W_, sides=4 if s.q == 0 else 3)
    # 흰 난간벽과 이름, 옥상 바닥, 가는 옥상 난간
    lo, hi = [[tw(*[v * f for v in hull(j * math.tau / m, *grow(1))], D + H + rim(j) + y) for j in range(m + 1)] for f, y in ((1.01, 0), (1.045, 1.15))]; inn = [tw(*[v * .985 for v in hull(j * math.tau / m, *grow(1))], D + H + rim(j) + 1.15) for j in range(m + 1)]; fl = [p - UP * 1.0 for p in inn]
    for a, b, fp in ((lo, hi, True), (hi, inn, True), (inn, fl, True)): s.grid([a, b], 'plaster', W_, lambda i, j: (j * .7, i * .6), wrap=False, flip=fp)
    s.poly([tw(*hull(j * math.tau / m, 12.3, 7.8), D + H + .15) for j in range(m)], UP, 'concrete', lin('#4f7359'))
    if s.q < 2:
        for h in (.45, 1.): s.pipe([p + UP * h for p in hi], .02 if s.q == 0 else .03, 'steel', SILVER, sides=4 if s.q == 0 else 3)
        for j in range(0, m, 1 if s.q == 0 else 2): s.pipe([hi[j], hi[j] + UP * 1.], .018 if s.q == 0 else .03, 'steel', SILVER, sides=3)
        B = lin('#27418f')
        for t0, wd in ((math.radians(19), 1.), (math.radians(-45), 1.)):       # 상판 쪽 서남 면과 동남 면
            for sg, word in ((1, '이포보전망대'),):
                wall = lambda q: tw(*[v * 1.055 for v in hull(q, *grow(1))], D + H + rim(round((q % math.tau) / math.tau * m) % m) + .55); W2 = [(q, wall(q)) for q in [t0 + (k - 300) * .004 for k in range(601)]]; run = [0.]
                for (_, p), (_, q) in zip(W2, W2[1:]): run.append(run[-1] + math.hypot(q.x - p.x, q.z - p.z))
                for i, ch in enumerate(word):
                    sgn = 1 if (W2[301][1] - W2[299][1]).cross(UP).dot(W2[300][1] - tw(0, 0, 0)) > 0 else -1; best = min(range(len(run)), key=lambda k: abs(run[k] - run[300] - sgn * ((i - 2.5) * 1.18 + (3.4 if t0 > 0 else 0)))); g = W2[best][1]; xx = (W2[min(600, best + 8)][1] - W2[max(0, best - 8)][1]) * sgn; xx.y = 0; xx.normalize(); n = xx.cross(UP)
                    s.text(ch, font, 1.12, lambda p, q, g=g, xx=xx, n=n: g + n * .06 + xx * p + UP * q, B, 'plaster', bold=.02)
    # 옥상 기계실(둥근 창 셋)과 돛
    y = D + H + .15; s.grid([[tw(-2.2 + a * f, b * f, y + h) for a, b in (hull(j * math.tau / m, 5.7, 2.9) for j in range(m + 1))] for h, f in ((0, 1), (3.6, .97))], 'plaster', W_, lambda i, j: (j * .7, i * 1.6), wrap=True, flip=True); s.poly([tw(-2.2 + a * .97, b * .97, y + 3.6) for a, b in (hull(j * math.tau / m, 5.7, 2.9) for j in range(m))], UP, 'plaster', mul(W_, .9))
    if s.q < 2:
        for sd in (1, -1):
            for k in range(3): c = tw(-5.4 + k * 1.7, sd * 2.87, y + 2.1); o = (tw(0, sd, 0) - tw(0, 0, 0)); s.pipe([c, c + o * .1], .5, 'glass', GL, sides=(16, 8)[s.q], caps=True); s.pipe([c, c + o * .12], .56, 'plaster', mul(W_, .75), sides=(16, 8)[s.q])
    mast = tw(1.6, 0, y); s.pipe([mast, mast + UP * 19.2], .2, 'plaster', W_, r1=.1, sides=(10, 6, 4)[s.q]); v0, v1, v2 = tw(1.4, 0, y + 4.8), tw(1.4, 0, y + 16.4), tw(-6.6, 0, y + 4.8); o = tw(0, 1, 0) - tw(0, 0, 0)
    sail = lin('#c6c9c6')
    # 돛: 구멍 뚫린 흰 판. 구멍은 짙고 옅은 줄무늬로 어림한다
    n = (14, 6, 2)[s.q]
    for k in range(n):
        a, b = k / n, (k + 1) / n; P = [v0.lerp(v1, a), v2.lerp(v1, a), v2.lerp(v1, b), v0.lerp(v1, b)]; c = mul(sail, 1 if k % 2 else .9)
        for d in (1, -1): s.poly([p + o * d * .3 for p in P], o * d, 'plaster', c)
    for a, b in ((v0, v1), (v2, v1), (v0, v2)): s.beam(a, b, .16, .75, 'plaster', W_, up=o.cross((b - a).normalized()) if s.q < 2 else UP)
    s.beam(tw(1.9, 0, y + 4.6), tw(1.9, 0, y + 17.2), .1, 1.6, 'plaster', W_, up=tw(1, 0, 0) - tw(0, 0, 0)); s.pipe([v2 + UP * .3, tw(-6.9, 0, y + 2.6)], .16, 'plaster', W_, sides=6)
    for k in (-1, 1): s.pipe([tw(-2 + k * 1.4, k * .8, y + 3.5), tw(-2 + k * .4, 0, y + 4.8)], .1, 'plaster', W_, sides=5)
    # 상판과 잇는 붉은 갈색 널마루, 문과 흰 문틀
    W = [(147.4, -246.2), (160.2, -241.2), (159.4, -239.2), (153.8, -238.6), (148.2, -239.4)]; c = sum((at(*p, D) for p in W), V()) / 5; s.poly([at(*p, D + .02) for p in W], UP, 'wood', lin('#7d4a38')); s.poly([at(*p, D - .5) for p in W], -UP, 'concrete', DARK)
    for a, b in zip(W, W[1:] + W[:1]): A, B_ = at(*a), at(*b); nn = (B_ - A).cross(UP); nn = nn if nn.dot((A + B_) / 2 - V((c.x, 0, c.z))) > 0 else -nn; s.poly([at(*a, D - .5), at(*b, D - .5), at(*b, D + .02), at(*a, D + .02)], nn, 'concrete', CON)
    g = tw(9.75, -.4, D); x = (tw(0, 1, 0) - tw(0, 0, 0)); f = tw(1, 0, 0) - tw(0, 0, 0)
    if s.q < 2:
        s.beam(g + UP * 1.2 - x * 1.4, g + UP * 1.2 + x * 1.4, .3, 2.4, 'glass', lin('#1d2a30')); s.beam(g + UP * 2.5 - x * 1.8 + f * .5, g + UP * 2.5 + x * 1.8 + f * .5, 1.5, .2, 'plaster', W_); [s.beam(g + x * k * 1.7 + f * .2, g + x * k * 1.7 + f * .2 + UP * 2.4, .2, .5, 'plaster', W_) for k in (1, -1)]
        for a, b in (((146.9, -245.9), (147.6, -240.2)), ((160.3, -241.), (159.2, -238.9))):
            for h in (.35, .62, .9, 1.18): s.pipe([at(*a, D + h), at(*b, D + h)], .03, 'steel', SILVER, sides=5)

def mouth(s, font):
    """길에서 보로 들어서는 어귀의 표지석 둘과 양쪽 끝 난간. 바닥은 entry 가 만든다"""
    D = deck(191)
    for R in ([(189.35, -216.1), (189.2, -223.9)], [(192.7, -229.6), (194.6, -230.4), (201., -233.4)]):
        for y, w in ((1.18, .048), (.42, .02), (.585, .02), (.75, .02), (.915, .02)) if s.q == 0 else ((1.18, .055), (.6, .035)): s.pipe([at(*p, D + y) for p in R], w, 'steel', SILVER, sides=6 if s.q == 0 else 3)
        for a, b in zip(R, R[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / 2)); s.beam(at(*a, D + .1), at(*b, D + .1), .36, .3, 'concrete', CON)
            for k in range(n + 1): p = at(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, D + .2); s.beam(p, p + UP * 1., .05, .16, 'steel', RAIL)
    ST = lin('#878c8e')
    for e, n, sg in ((190.5, -221.7, 1), (194.6, -229.3, -1)):
        c = at(e, n, D); a = V((.44, 0, .9)); b = V((.9, 0, -.44)); lobed(s, (e, n), .62, .62, D, D + 1.25, 0, 'concrete', lin('#777c7f'), [(0, 1), (.93, 1), (1, .93)], sides=(24, 12, 6)[s.q], cap=True)
        k = (.4, 1.35, 1.95, 2.35); prof = [(-1.1, 0), (1.15, 0), (1.2, 1.5), (1.05, 2.5), (.2, 2.32), (-.75, 1.95), (-1.05, 1.5)]; o = a * sg
        for d in (1, -1): s.poly([c + o * (.55 + x * .8) + b * d * .22 + UP * y for x, y in prof], b * d, 'concrete', ST)
        for p, q in zip(prof, prof[1:] + prof[:1]): p0, q0 = [c + o * (.55 + v[0] * .8) + UP * v[1] for v in (p, q)]; nn = (q0 - p0).cross(b); nn = nn if nn.dot((p0 + q0) / 2 - c - o * .55 - UP * 1.2) > 0 else -nn; s.poly([p0 - b * .22, q0 - b * .22, q0 + b * .22, p0 + b * .22], nn, 'concrete', mul(ST, .85))
        x = (UP.cross(b)).normalized(); s.text('이포보', font, .3, lambda p, q, c=c, b=b, x=x: c + b * .64 + x * p + UP * (.68 + q), lin('#d9d6c9'), 'plaster', gap=.36, col=True)
        if s.q < 2: s.poly([c + b * .632 + x * p + UP * q for p, q in ((-.2, .1), (.2, .1), (.2, 1.2), (-.2, 1.2))], b, 'concrete', lin('#33373a'))

def booth(s):
    """붉은 공중전화 부스 꼴의 인증센터. 원점은 바닥 가운데, 문은 +z"""
    R = lin('#7e1f22'); G_ = lin('#46545a'); K = lambda x, y, z: V((x, y, z)); h = .52
    s.beam(K(0, .06, -h), K(0, .06, h), 2 * h, .12, 'steel', mul(R, .8)); s.beam(K(0, 2.33, -h - .05), K(0, 2.33, h + .05), 2 * h + .1, .26, 'steel', R, round_=.03); s.beam(K(0, 2.5, -h + .06), K(0, 2.5, h - .06), 2 * h - .12, .08, 'steel', mul(R, .85))
    for x in (-1, 1):
        for z in (-1, 1): s.beam(K(x * (h - .04), .1, z * (h - .04)), K(x * (h - .04), 2.22, z * (h - .04)), .09, .09, 'steel', R)
    for ax in range(3):
        o, t = ((V((1, 0, 0)), V((0, 0, 1))), (V((-1, 0, 0)), V((0, 0, 1))), (V((0, 0, 1)), V((1, 0, 0))))[ax]; c = o * (h - .03); s.poly([c + t * a + UP * y for a, y in ((-.44, .14), (.44, .14), (.44, 2.2), (-.44, 2.2))], o, 'glass', G_)
        if s.q < 2:
            for y in (.5, .85, 1.2, 1.55, 1.9): s.beam(c - t * .45 + UP * y + o * .01, c + t * .45 + UP * y + o * .01, .03, .03, 'steel', R, caps=False)
            for a in (-.28, .28): s.beam(c + t * a + UP * .12 + o * .01, c + t * a + UP * 2.2 + o * .01, .03, .03, 'steel', R, caps=False)
    s.poly([K(-.45, .12, -h), K(.45, .12, -h), K(.45, 2.2, -h), K(-.45, 2.2, -h)], V((0, 0, -1)), 'steel', R); s.poly([K(-.42, .13, -h + .03), K(.42, .13, -h + .03), K(.42, 2.2, -h + .03), K(-.42, 2.2, -h + .03)], V((0, 0, 1)), 'steel', mul(R, .7))
    s.beam(K(-.3, .95, -.2), K(.3, .95, -.2), .36, .05, 'steel', lin('#b9bbb8')); s.beam(K(-.05, .98, -.18), K(-.05, 1.07, -.18), .14, .1, 'steel', lin('#2f5fa5'))

# ================================================================ 길과 만나는 바닥과 인증센터 광장. 높이 0 은 그 자리의 길 높이이고, 놓을 때 길을 따라 올린다
def sheet(s, P, mat, tint, y=0., step=2.5, skirt=0., scale=1.):
    """아무 모양의 평면 다각형을 격자로 잘게 나눈 바닥. y 는 높이이거나 자리마다의 높이를 주는 함수"""
    Y = y if callable(y) else (lambda e, n: y); E, N = [p[0] for p in P], [p[1] for p in P]; ins = lambda x, z: sum((a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(P, P[1:] + P[:1])) % 2
    B = []
    for a, b in zip(P, P[1:] + P[:1]): n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / step)); B += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    near = lambda x, z: min(math.hypot(x - p[0], z - p[1]) for p in B)
    I = [(x, z) for i in range(int((max(E) - min(E)) / step) + 1) for j in range(int((max(N) - min(N)) / step) + 1) for x, z in ((min(E) + (i + .5) * step, min(N) + (j + .5) * step),) if ins(x, z) and near(x, z) > step * .45]
    m = len(B); vs, _, fs, *_ = delaunay_2d_cdt([V2(p) for p in B + I], [(i, (i + 1) % m) for i in range(m)], [list(range(m))], 1, 1e-5)
    k = len(s.p); L = s.lay(mat); tw_, th = s.size(mat); f = tint if callable(tint) else (lambda e, n: tint)
    for v in vs: s.p.append(at(v.x, v.y, Y(v.x, v.y))); s.n.append(UP); s.t.append((v.x / tw_ * scale, v.y / th * scale)); s.c.append(f(v.x, v.y)); s.l.append([L, 1.])
    for q in fs:
        a, b, c = [vs[i] for i in q[:3]]
        if abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) > 1e-5: s.f.append(tuple(k + i for i in (*q[:3], q[2])))
    if skirt:
        for a, b in zip(B, B[1:] + B[:1]): A, B_ = at(*a), at(*b); n = (B_ - A).cross(UP); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); o = n.normalized() * .05; n = -n if ins(mid[0] + o.x, mid[1] - o.z) else n; s.poly([at(*a, Y(*a) - skirt), at(*b, Y(*b) - skirt), at(*b, Y(*b)), at(*a, Y(*a))], n, mat, mul(f(*a), .85))
# 길 오른쪽 끝(옆 거리 2.55m)의 점. sections 의 노선에서 뽑았다
EDGE = [(184.52, -197.12), (187.29, -203.21), (190.3, -208.75), (192.78, -213.33), (195.65, -218.6), (198.53, -223.87), (201.35, -229.13), (204.17, -234.43), (206.81, -239.67), (209.34, -245.11)]
def entry(s):
    """보 어귀: 넓은 아스팔트, 밝은 콘크리트 턱, 쇠 배수 덮개, 삼각형 콘크리트 바닥"""
    AS = lin('#777774'); C1, C2 = (191.2, -215.3), (201.5, -233.6)
    sheet(s, EDGE + [(208.2, -245.6), (205.6, -242.8), C2, C1, (189.7, -214.9), (186.5, -206.), (184.3, -197.2)], 'concrete', AS, .0, 3.)
    line = lambda u: [(C1[0] + (C2[0] - C1[0]) * t - .87 * u, C1[1] + (C2[1] - C1[1]) * t - .49 * u) for t in (0, 1)]
    band = lambda u0, u1: line(u0) + line(u1)[::-1]
    sheet(s, band(-.02, .62), 'concrete', lin('#b7b3a8'), .012, 3.); sheet(s, band(1.6, 1.8), 'concrete', lin('#b7b3a8'), .012, 3.); sheet(s, band(.62, 1.6), 'steel', lin('#3c4043'), -.03, 3.)
    fl = lin('#aaa497'); a, b = line(1.8); sheet(s, [a, b, (192.9, -229.75), (189.1, -223.2), (189.2, -216.)], 'concrete', fl, .012, 2.5, 4.5)
    n = 74                                                          # 빗살 덮개
    for k in range(n):
        t = (k + .5) / n; e, m = C1[0] + (C2[0] - C1[0]) * t, C1[1] + (C2[1] - C1[1]) * t; s.poly([at(e - .87 * u + .49 * d, m - .49 * u - .87 * d, .008) for u, d in ((.66, -.05), (1.56, -.05), (1.56, .05), (.66, .05))], UP, 'steel', lin('#8d9294'))
PAVE = [(-19.3, 19.9), (-15.2, 15.45), (-12.2, 12.9), (-9.5, 10.3), (-10.4, 8.2), (-10.7, 5.3), (-9.6, 2.2), (-7.4, -1.), (-4.6, -5.), (-.6, -9.4), (3.4, -14.6), (6.6, -18.2), (10.4, -23.), (13.5, -22.6), (15.6, -25.1), (15.2, -28.8), (19., -33.6), (21.8, -35.2), (24.4, -34.7), (27., -37.3), (29.9, -40.1), (31.6, -42.), (31.4, -46.6), (36.2, -49.5), (40.6, -49.4), (42.2, -50.7), (45.8, -53.7), (45.6, -56.4), (42.6, -59.3), (36.3, -55.2), (26., -46.1), (14., -34.3), (4.2, -20.6), (-2.6, -11.8), (-9.4, -2.4), (-14.2, 4.4), (-15.7, 6.3), (-20.5, 16.2), (-22.6, 19.2)]
WOOD = [(-29, 10), (-24.7, 15.3), (-20.5, 16.2), (-15.7, 6.3), (-19.2, 5.1), (-26.7, 5.1)]
def pave(s):
    """붉은 벽돌 바닥과 정자가 선 널마루"""
    c0 = lin('#c9a08a'); sheet(s, PAVE, 'redbrick', lambda e, n: mul(c0, .92 + .2 * noise.noise(V((e * .3, n * .3, 1.)))), .035, 2., .3); sheet(s, WOOD, 'wood', lin('#5d5650'), .06, 3., .45)
def pavilion(s, c, a0, R=2.75):
    """육각 정자: 널마루, 기둥 여섯, 두 겹 너와 지붕"""
    W, RF = lin('#4a3f36'), lin('#6a4a3c'); P = lambda r, k, y: at(c[0] + r * math.cos(a0 + k * math.pi / 3), c[1] + r * math.sin(a0 + k * math.pi / 3), y); s.poly([P(2., k, .52) for k in range(6)], UP, 'wood', lin('#6d6259'))
    for k in range(6):
        s.beam(P(2.05, k, .05), P(2.05, k, 2.75), .2, .2, 'wood', W); a, b = [P(2.05, k + q, 0) for q in (0, 1)]; n = (a + b) / 2 - at(*c); s.poly([a + UP * .28, b + UP * .28, b + UP * .52, a + UP * .52], n, 'wood', mul(W, .8)); s.beam(a + UP * 2.7, b + UP * 2.7, .16, .24, 'wood', W); s.beam(a + UP * 2.32, b + UP * 2.32, .08, .1, 'wood', W)
        if s.q == 0:
            for t in range(1, 9): p = a.lerp(b, t / 9); s.beam(p + UP * 2.34, p + UP * 2.62, .04, .04, 'wood', W, caps=False)
        for r0, y0, r1, y1 in ((R, 2.72, .95, 3.95), (1.15, 4.12, .06, 4.95)):
            m = 5 if s.q == 0 and r0 > 2 else 1
            for j in range(m):
                u, v = j / m, (j + 1) / m; q = [P(r0 + (r1 - r0) * w, k + d, y0 + (y1 - y0) * w + dy) for w, d, dy in ((u, 0, 0), (u, 1, 0), (v, 1, -.05 if m > 1 else 0), (v, 0, -.05 if m > 1 else 0))]; nn = (q[1] - q[0]).cross(q[3] - q[0]); nn = nn if nn.y > 0 else -nn; s.poly(q, nn, 'wood', mul(RF, s.r.uniform(.85, 1.15)))
            s.poly([P(r0, k, y0 - .01), P(r0, k + 1, y0 - .01), at(*c, y0 - .01 + .25)], -UP, 'wood', mul(W, .8)); s.beam(P(r0, k, y0 + .03), P(r1, k, y1 + .03), .1, .08, 'wood', mul(RF, .8), caps=False)
    s.beam(at(*c, 4.9), at(*c, 5.25), .16, .16, 'wood', W)
def bench(s, e, n, turn, L=1.7, back=False):
    c = at(e, n); x = V((math.cos(turn), 0, -math.sin(turn))); z = x.cross(UP); W, M = lin('#6b625a'), lin('#2f3235')
    for d in (-.17, 0, .17): s.beam(c - x * L / 2 + z * d + UP * .43, c + x * L / 2 + z * d + UP * .43, .15, .04, 'wood', W)
    for q in (-1, 1): [s.beam(c + x * q * L * .42 + z * d + UP * .02, c + x * q * L * .42 + z * d + UP * .55, .05, .05, 'steel', M) for d in (-.22, .22)]; s.beam(c + x * q * L * .42 - z * .26 + UP * .55, c + x * q * L * .42 + z * .26 + UP * .55, .06, .04, 'steel', M)
    if back: [s.beam(c - x * L / 2 - z * .27 + UP * y, c + x * L / 2 - z * .27 + UP * y, .04, .12, 'wood', W) for y in (.68, .86)]
def table(s, e, n, turn):
    c = at(e, n); x = V((math.cos(turn), 0, -math.sin(turn))); z = x.cross(UP); W = lin('#77716a')
    for y, d in ((.74, (-.32, -.16, 0, .16, .32)), (.44, (-.82, -.68, .68, .82))): [s.beam(c - x * .95 + z * q + UP * y, c + x * .95 + z * q + UP * y, .14, .045, 'wood', W) for q in d]
    for q in (-.65, .65): s.beam(c + x * q - z * .8 + UP * .39, c + x * q + z * .8 + UP * .39, .06, .09, 'wood', W); [s.beam(c + x * q + z * k * .62, c + x * q + z * k * .25 + UP * .72, .07, .09, 'wood', W) for k in (-1, 1)]
def board(s, e, n, turn, w, y0, y1, head, face, back, font=None, word='', legs=True, front=1):
    """안내판. front 쪽 면에 그림 자리, 뒷면은 짙은 색"""
    c = at(e, n); x = V((math.cos(turn), 0, -math.sin(turn))); z = x.cross(UP) * front; B = lin('#1f2123')
    if legs: [s.beam(c + x * q * (w / 2 - .06), c + x * q * (w / 2 - .06) + UP * (y1 - .1), .13, .13, 'steel', B) for q in (-1, 1)]
    s.beam(c - x * w / 2 + UP * (y0 + y1) / 2, c + x * w / 2 + UP * (y0 + y1) / 2, .12, y1 - y0, 'steel', back); s.beam(c - x * w / 2 + UP * (y1 - .1), c + x * w / 2 + UP * (y1 - .1), .15, .24, 'steel', head); q = lambda a, b, y, u, o=.066: [c + x * a + z * o + UP * y, c + x * b + z * o + UP * y, c + x * b + z * o + UP * u, c + x * a + z * o + UP * u]
    s.poly(q(-w / 2 + .04, w / 2 - .04, y0 + .04, y1 - .24), z, 'plaster', face)
    if s.q == 0 and w > 1:
        for i, (a, b, y, u) in enumerate(((-.46, -.24, .5, .9), (-.46, -.24, .1, .42), (-.18, .46, .72, .9), (-.18, .46, .42, .64), (-.18, .46, .1, .34))): s.poly(q(a * w, b * w, y0 + (y1 - y0 - .24) * y, y0 + (y1 - y0 - .24) * u, .07), z, 'plaster', lin(('#b9c3b4', '#a9b8c4', '#c5cdc0', '#bccbd6', '#cfc8b2')[i]))
    if font and word: xx = UP.cross(z).normalized(); s.text(word, font, .16, lambda p, v: c + z * .085 + xx * p + UP * (y1 - .1 + v), lin('#e8e8e4'), 'plaster', gap=.17)
def plaza(s, font):
    """인증센터 광장의 시설. 자리는 지금 참고 자료, 모양은 참고 자료(2015-07-03)"""
    along = math.radians(-52); D = lin('#3b3530')
    pavilion(s, (-25.1, 11.), math.radians(24))
    # 널마루 난간: 길 쪽만 트였다
    R = [(-20.5, 16.2), (-24.7, 15.3), (-29, 10), (-26.7, 5.1), (-19.2, 5.1), (-15.9, 6.1)]
    for a, b in zip(R, R[1:]):
        A, B = at(*a, .06), at(*b, .06); L = (B - A).length; n = max(1, round(L / 1.8)); s.beam(A + UP * 1., B + UP * 1., .09, .07, 'wood', D); s.beam(A + UP * .16, B + UP * .16, .06, .07, 'wood', D)
        for k in range(n + 1): p = A.lerp(B, k / n); s.beam(p, p + UP * 1.2, .13, .13, 'wood', D)
        if s.q < 2:
            for k in range(1, round(L / (.17 if s.q == 0 else .5))): p = A.lerp(B, k / round(L / (.17 if s.q == 0 else .5))); s.beam(p + UP * .16, p + UP * 1., .05 if s.q == 0 else .12, .04, 'wood', D, caps=False)
    # 마루 밑 받침 기둥
    for p in WOOD + [(-24, 9)]: s.beam(at(p[0] * .985 - .3, p[1], -5), at(p[0] * .985 - .3, p[1], 0), .25, .25, 'concrete', DARK)
    # 파란 바탕에 노란 줄을 두른 볼라드 여섯
    for k in range(6):
        c = at(-10.6 - 1.62 * k, 10.5 + 1.62 * k + .06 * k * k, .03); s.pipe([c, c + UP * .16], .062, 'steel', lin('#a8a7a0')); s.pipe([c + UP * .16, c + UP * .98], .075, 'plaster', lin('#1f4f9c'), caps=True); [s.pipe([c + UP * y, c + UP * (y + .035)], .079, 'plaster', lin('#d9a52a')) for y in (.5, .64, .78) if s.q < 2]
    # 노랑과 검정 줄 콘크리트 토막
    for e, n in ((-8.2, 4.6), (-8.9, 6.7), (-9.7, 8.9)):
        x = V((math.cos(along), 0, -math.sin(along))); c = at(e, n)
        for k in range(5 if s.q == 0 else 1): w = .52 / (5 if s.q == 0 else 1); a = c + x * (-.26 + k * w); s.beam(a + UP * .14, a + x * w + UP * .14, .2, .28, 'plaster', lin('#c79a27' if k % 2 == 0 else '#26262a'))
    board(s, -14.4, 2.9, along, 3.3, 1.1, 2.9, lin('#1d4fa5'), lin('#cfd3d0'), lin('#17181b'))                       # 등을 길 쪽으로 돌린 큰 판
    board(s, -11.6, 7.4, along, 1.55, .75, 2.05, lin('#1d4fa5'), lin('#cdd2d2'), lin('#2a2c2f'), front=-1)
    board(s, 49.2, -59.2, math.radians(-42), 2.25, .75, 2.35, lin('#1d4fa5'), lin('#cdd2d2'), lin('#2a2c2f'), font, '4대강 국토종주 자전거길', front=-1)
    # 길 이름 둘을 단 기둥
    c = at(-13.1, 9.2); s.pipe([c, c + UP * 2.75], .04, 'steel', lin('#9da2a3'), sides=6); x = V((math.cos(along), 0, -math.sin(along))); z = x.cross(UP)
    for y, w, h, col in ((2.6, .5, .17, '#1c3f86'), (2.12, .42, .24, '#6b2624')):
        E_ = [c + UP * y + x * w * math.cos(k * math.pi / 8) + UP * h * math.sin(k * math.pi / 8) for k in range(16)]
        for d in (1, -1): s.poly([p + z * d * .03 for p in E_], z * d, 'steel', lin(col))
    # 피크닉 탁자 넷, 긴 의자
    for e, n in ((7.7, -19.6), (9.9, -22.1), (15.4, -29.2), (17.4, -31.6)): table(s, e, n, along + math.pi / 2)
    for e, n, t in ((-21.9, 18.8, 50), (33.2, -47.9, -36), (36., -50.1, -36), (40.4, -51., 50)): bench(s, e, n, math.radians(t))
    # 활 모양 그늘막과 그 밑의 의자 둘
    c, x, z = at(26.4, -39.8), None, None; x = V((math.cos(math.radians(-41)), 0, -math.sin(math.radians(-41)))); z = x.cross(UP); M = lin('#5b6165'); z = z if z.z > 0 else -z       # z 는 물 쪽
    n = (24, 12, 6)[s.q]; arc = lambda k, w: (lambda t: c + x * 2.95 * math.cos(t) * (1 + .06 * math.sin(t)) + UP * 2.75 * math.sin(t) ** .8 + z * w * (1.25 + .25 * math.sin(t)))(math.pi * k / n)
    for w in (-1, 1): s.pipe([arc(k, w) for k in range(n + 1)], .085, 'steel', M, sides=(10, 6, 4)[s.q])
    a, b = round(n * .17), round(n * .83)
    for k in range(a, b): p = [arc(k, -.92), arc(k + 1, -.92), arc(k + 1, .92), arc(k, .92)]; nn = (p[1] - p[0]).cross(p[3] - p[0]); nn = nn if nn.y > 0 else -nn; s.poly([q + nn.normalized() * .03 for q in p], nn, 'steel', lin('#c3c8ca')); s.poly(p, -nn, 'wood', lin('#5a4032'))
    if s.q == 0:
        for k in range(a, b + 1): s.beam(arc(k, -.95) - UP * .05, arc(k, .95) - UP * .05, .07, .05, 'wood', lin('#4a352a'), caps=False)
    for d in (-1.05, 1.05): p = V((c.x, 0, c.z)) + x * d; bench(s, p.x / .99854, -p.z / .99989, math.radians(-41), 1.5)
    # 붉은 지붕 쉼터: 참고 자료에만 보여 기둥과 높이는 어림
    c = at(40.6, -52.1); x = V((math.cos(math.radians(-41)), 0, -math.sin(math.radians(-41)))); z = x.cross(UP); RD = lin('#8a3532'); q = lambda a, b, y: c + x * a + z * b + UP * y
    for a in (-1.7, 1.7): [s.beam(q(a, b, 0), q(a, b, 2.4), .16, .16, 'wood', D) for b in (-1.15, 1.15)]
    for sd in (-1, 1): s.beam(q(-1.9, sd * 1.15, 2.42), q(1.9, sd * 1.15, 2.42), .1, .16, 'wood', D); s.poly([q(-2.3, sd * 1.7, 2.4), q(2.3, sd * 1.7, 2.4), q(.7, 0, 3.35), q(-.7, 0, 3.35)], z * sd + UP * 1.6, 'wood', RD); s.poly([q(sd * 2.3, -1.7, 2.4), q(sd * 2.3, 1.7, 2.4), q(sd * .7, 0, 3.35)], x * sd + UP * 1.6, 'wood', mul(RD, .9))
    s.poly([q(-2.3, -1.7, 2.39), q(2.3, -1.7, 2.39), q(2.3, 1.7, 2.39), q(-2.3, 1.7, 2.39)], -UP, 'wood', D)
    # 강까지 남은 거리를 적은 파란 기둥판
    board(s, 37.6, -48.7, math.radians(-41), .72, .02, 2.45, lin('#a8322c'), lin('#22386f'), lin('#1f4f9c'), font, '한강', legs=False, front=-1)
    if s.q < 2: c = at(37.6, -48.7); x = V((math.cos(math.radians(-41)), 0, -math.sin(math.radians(-41)))); z = -x.cross(UP); s.poly([c + x * a + z * .072 + UP * y for a, y in ((-.24, .85), (.24, .85), (.24, 1.75), (-.24, 1.75))], z, 'plaster', lin('#39424a')); s.poly([c + x * a + z * .072 + UP * y for a, y in ((-.3, .25), (.3, .25), (.3, .72), (-.3, .72))], z, 'plaster', lin('#c9cccb'))
    # 자전거 거치대: 둥근 고리 열
    a, b = at(46.1, -57.3), at(43., -61.); x = (b - a).normalized(); s.beam(a + UP * .04, b + UP * .04, .07, .05, 'steel', lin('#2b2d30'))
    for k in range(10):
        p = a.lerp(b, (k + .5) / 10); o = (x.cross(UP) * .8 + x * .6).normalized(); s.pipe([p + o * .3 * math.cos(t * math.pi / 6) + UP * (.42 + .42 * math.sin(t * math.pi / 6)) for t in range(-2, 9)], .022, 'steel', lin('#2b2d30'), sides=5 if s.q == 0 else 3)

# ================================================================ 전망대 밑 잔디 광장. 높이 0 은 그 자리의 땅이다
def offset(P, d):
    """꺾은선을 왼쪽으로 d 만큼 옮긴다"""
    o = []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; x, y = b[0] - a[0], b[1] - a[1]; l = math.hypot(x, y); o.append((p[0] - y / l * d, p[1] + x / l * d))
    return o
def lane(s, P, w, mat, tint, y=.09): Q = [(p[0], p[1]) for p in spline(P, 3.)]; sheet(s, offset(Q, w / 2) + offset(Q, -w / 2)[::-1], mat, tint, y, 2.5)
FOOT = [(87, -137.5), (95, -143.2), (104, -150.5), (112, -160), (118, -168.5), (124.5, -179), (133, -192), (140, -203), (146, -209.5)]     # 비탈 밑 길
def park(s):
    C, ST, BE = lin('#c2beb2'), lin('#a9a598'), lin('#d3c9ae'); c = (103.5, -183.9); ringp = lambda r, n=48: [(c[0] + r * math.cos(k * math.tau / n), c[1] + r * math.sin(k * math.tau / n)) for k in range(n)]
    sheet(s, ringp(18, 64), 'concrete', BE, .1, 3.)
    for r in (17.4, 16.2, 15, 13.9, 12.6): a, b = ringp(r, 64), ringp(r - .24, 64); [s.poly([at(*a[k], .14), at(*a[(k + 1) % 64], .14), at(*b[(k + 1) % 64], .14), at(*b[k], .14)], UP, 'concrete', lin('#867d66')) for k in range(64)]
    sheet(s, [(104.7, -176), (111.6, -185.3), (102, -192.8), (95.2, -182.6)], 'concrete', lin('#a39778'), .15, 4.)
    for B in ([(97.8, -182.5), (99.5, -182.), (104.3, -183.4), (108.8, -185.4), (108.2, -186.), (103.2, -185.2), (99.5, -184.)], [(103.3, -179.8), (103.7, -179.8), (104.2, -183.2), (103.8, -186.6), (103.4, -186.6), (103., -183.4)]): sheet(s, B, 'plaster', lin('#f4f2ea'), .19, 3.)
    lane(s, [(61.5, -165), (70, -177), (82, -189.5), (92, -201), (104, -212.5), (110, -221), (116, -231), (120.5, -242), (122.8, -253)], 3.1, 'concrete', lin('#b3aea2')); lane(s, [(62.5, -163.6), (75, -150), (87, -138)], 1.6, 'concrete', C); lane(s, FOOT, 2.8, 'concrete', C, .1)
    for P, w in (([(65.5, -164), (78, -168), (87.5, -172.3), (91., -173.8)], 2.2), ([(92.3, -142.6), (93.5, -151), (97, -160), (99.3, -166.6), (100., -168.8)], 2.3), ([(117.2, -192.7), (121, -193.6), (129, -194.8), (136.5, -196.3)], 2.4), ([(112.6, -195.6), (114.2, -198.6), (121, -212), (127.5, -224)], 3.6), ([(106.3, -199.4), (106.8, -202), (108.3, -211), (109.5, -219)], 2.)): lane(s, P, w, 'concrete', C, .08)
    sheet(s, [(150, -209), (143, -209.5), (137, -213), (130.5, -219.5), (126.5, -225.5), (139, -254.5), (160, -246), (163, -236), (158, -222)], 'concrete', lin('#b4b0a6'), .11, 3.); lane(s, [(142, -255), (145, -262), (148, -270)], 9, 'concrete', C);
    # 비탈의 돌 관람석 열 줄
    base = [(p[0], p[1]) for p in spline(FOOT, 2.)][3:-1]
    for k in range(10):
        Q = offset(base, 2.6 + k * 1.28)
        for i, (a, b) in enumerate(zip(Q, Q[1:])):
            if abs(i - 21) > 0: s.beam(at(*a, .12), at(*b, .12), .34, .36, 'concrete', mul(ST, s.r.uniform(.85, 1.15)), caps=False)
    # 자전거길에서 내려오는 돌계단 셋과 벽돌 디딤 바닥
    for a, b in (((109.4, -112.6), (88.8, -135.4)), ((141.6, -150.2), (118.6, -165.4)), ((174.2, -189.4), (146.6, -207.4))):
        A, B = at(*a), at(*b); L = (B - A).length; x = (B - A).normalized(); z = x.cross(UP)
        for k in range(round(L / .62)): p = A + x * (k + .5) * .62; s.beam(p - z * .85 + UP * .08, p + z * .85 + UP * .08, .42, .22, 'concrete', mul(ST, s.r.uniform(.88, 1.12)))
        if a[0] < 170: q = lambda u, v: (lambda w: (w.x / .99854, -w.z / .99989))(A + x * u + z * v); sheet(s, [q(-3.9, -1.), q(-3.9, 1.), q(.1, 1.), q(.1, -1.)], 'redbrick', lin('#c9a08a'), .07, 2.5)
    # 흰 천막 그늘 둘
    for e, n in ((113.4, -208.8), (115.4, -213.)):
        a = math.radians(26); P = [(e + 2.9 * (math.cos(a) * u - math.sin(a) * v), n + 2.3 * (math.sin(a) * u + math.cos(a) * v)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; W_ = lin('#e9e9e6'); top = at(e, n, 4.3); m = 4
        for p, q in zip(P, P[1:] + P[:1]):
            s.pipe([at(*p), at(*p, 2.5)], .05, 'steel', W_, sides=6); f = lambda u, v: at(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 2.5 + .35 * math.sin(u * math.pi)).lerp(top, v) - UP * .55 * math.sin(v * math.pi)
            s.grid([[f(j / m, i / m) for j in range(m + 1)] for i in range(m + 1)], 'plaster', W_, lambda i, j: (i, j)); s.grid([[f(j / m, i / m) - UP * .02 for j in range(m + 1)] for i in range(m + 1)], 'plaster', mul(W_, .8), lambda i, j: (i, j), flip=True)

# ================================================================ 서쪽 관리동과 소수력
def west(s):
    D = 18.6; GR, LT = lin('#8f9294'), lin('#aeb2b3'); W_ = lin('#c9cbc9')
    s.slab([(-436, -379.5), (-430.5, -386), (-441, -391.6), (-480, -394.5), (-505, -401.5), (-508, -386), (-477, -385), (-476, -384)], -4, D, 'concrete', GR, top=lin('#8c8a83'))
    s.slab([(-477, -385), (-436, -379.5), (-437.2, -360), (-446, -362), (-479, -366)], -4, D, 'concrete', GR, top=lin('#b3a892')); s.slab([(-479, -366), (-446, -362), (-448.6, -346.4), (-460, -348.5), (-482, -352)], -4, D - 3.2, 'concrete', GR, top=lin('#a7a499'))
    # 북쪽 벽의 크레인 난간과 창 있는 건물
    s.slab([(-476, -363), (-450, -358.5), (-451.5, -350), (-477.5, -354.5)], D - 3.2, D + 2.6, 'plaster', LT, top=lin('#94979a'))
    if s.q < 2:
        a, b = at(-477.5, -354.5), at(-451.5, -350); n = (b - a).cross(UP).normalized(); n = n if n.z < 0 else -n; x = (b - a).normalized(); L = (b - a).length
        for u0, u1 in ((.12, .22), (.4, .72)): s.poly([a + x * L * u + n * .04 + UP * y for u, y in ((u0, D - 1.6), (u1, D - 1.6), (u1, D + .8), (u0, D + .8))], n, 'glass', lin('#33454b'))
    # 조개껍데기 지붕: 네 귀가 땅에 닿고 사이가 아치로 뚫린다. 속이 보이는 얇은 껍질
    C = (-466, -357.5); T = math.radians(12); m, k = (72, 40, 20)[s.q], (14, 8, 4)[s.q]; tip = [math.radians(a) for a in (28, 152, 208, 332)]
    def R(t): d = min(abs((t - q + math.pi) % math.tau - math.pi) for q in tip); return 1 - .46 * min(1, d / .55) ** .8 if d < 1.6 else .5
    def sh(t, r, lift): x, z = math.cos(t) * r * 21, math.sin(t) * r * 14.5; q = min(1, r); return at(C[0] + x * math.cos(T) - z * math.sin(T), C[1] + x * math.sin(T) + z * math.cos(T), D - 2.6 + 10.6 * (1 - q ** 2.6) ** .62 + lift)
    for lift, fp in ((0, False), (-.55, True)): s.grid([[sh(j * math.tau / m, R(j * math.tau / m) * i / k, lift) for j in range(m + 1)] for i in range(k + 1)], 'steel', mul(W_, .85 if lift == 0 else .6), lambda i, j: (i * 1.5, j * .9), wrap=True, flip=fp)
    s.grid([[sh(j * math.tau / m, R(j * math.tau / m), l) for j in range(m + 1)] for l in (0, -.55)], 'steel', W_, lambda i, j: (i * .5, j * .9), wrap=True, flip=False)
    s.slab([(-478, -364), (-456, -361), (-457, -355), (-479, -358)], D - .2, D + 4.2, 'glass', lin('#33504f'), top=lin('#7a8586'))
    # 남쪽 취수구의 둥근 옅은 푸른 기둥 넷과 문 틀
    for e, n, w in ((-473, -396.5, 1.3), (-461.8, -394.6, 1.3), (-450.4, -392.4, 1.3), (-436, -391.5, 4.6)): lobed(s, (e, n), w, 2.2, -4, D - .9, .18, 'plaster', lin('#a9b7c0'), [(0, 1), (1, 1)], cap=True)
    # 길가 태양광 판과 난간
    a, b = at(-478, -383.8, D), at(-497, -387.4, D); u = (b - a).normalized(); n = u.cross(UP).normalized(); n = n if n.z > 0 else -n
    s.beam(a + UP * 1.6, b + UP * 1.6, .5, 3.2, 'plaster', LT); s.poly([a + u * p + n * .28 + UP * y for p, y in ((.6, .5), (18.6, .5), (18.6, 2.9), (.6, 2.9))], n, 'glass', lin('#1d2b4c'))
    for h in (.4, .7, 1.15) if s.q < 2 else (1.,): s.pipe([at(-431, -386.6, D + h), at(-441, -390.4, D + h), at(-480, -393.6, D + h), at(-505, -400.6, D + h)], .05 if s.q < 2 else .1, 'steel', SILVER, sides=4)

ix = lambda e: min(range(len(LINE)), key=lambda k: abs(LINE[k][0] - e))
WING = (ix(-394), ix(-100))
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); font = bpy.data.fonts.load(args[1]); parts = {}
    CUT = [ix(e) for e in (-433, -363, -273, -175, -76, -15, 54, 120, 191)]; WC = [WING[0], ix(-320), ix(-236), ix(-168), WING[1]]
    for q in (0, 1, 2):
        def put(name, fn, dist=2.5, **k): g = G(q); fn(g); parts[f'{name}_{q}'] = g.done(dist, **k)
        for n, (a, b) in enumerate(zip(CUT, CUT[1:])): put(f'k-deck{n}', lambda g: span(g, a, b), 1.5)
        for n, (a, b) in enumerate(zip(WC, WC[1:])): put(f'k-wing{n}', lambda g: wing(g, a, b), 1.5)
        put('k-piers', girderpiers); put('k-egg', egg, 4.); put('k-masts', masts); put('k-gates', gates); put('k-cascade', cascade); put('k-ring', ring)
        put('k-tower', lambda g: tower(g, font), 3.); put('k-mouth', lambda g: mouth(g, font), 1.5); put('k-booth', booth, 1.); put('k-plaza', lambda g: plaza(g, font), 1.); put('k-west', west, 4.)
    for n, fn in (('f-entry', entry), ('f-pave', pave), ('g-park', park)): g = G(0); fn(g); parts[n + '_0'] = g.done(1.2)
    write(parts, args[0])
