"""낙동강하굿둑 모형의 부품. buildings.py 의 Shell 을 그대로 쓰고 재질 칸만 hagudduk_tex.py 의 것으로 바꾼다.
좌표는 둑의 축을 따른다: (u, w, y). u 는 5번 수문탑 한가운데에서 둑을 따라 동쪽, w 는 바다(남쪽), y 는 둑 찻길에서 위(m)."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import buildings as B
from buildings import Shell, lin, WHITE
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
B.LAYERS[:] = ['concrete', 'paint', 'clad', 'asphalt', 'redpave', 'steel', 'ashlar', 'giwa', 'glass', 'brick', 'paver', 'rock', 'leaf', 'granite']
B.TILE.clear(); B.TILE.update(concrete=(3, 3), paint=(3.4, 3.4), clad=(3, 3), asphalt=(2.6, 2.6), redpave=(2.6, 2.6), steel=(1.2, 1.2), ashlar=(1.9, 1.5), giwa=(1.2, 1.2), glass=(1, 1), brick=(1.0, 1.072), paver=(1, 1), rock=(1.7, 1.7), leaf=(.55, .55), granite=(.8, .8))
C = lin
def mul(c, k): return tuple(q * k for q in c)
def mixc(a, b, t): return tuple(p * (1 - t) + q * t for p, q in zip(a, b))
sub = lambda a, b: tuple(p - q for p, q in zip(a, b)); add = lambda a, b: tuple(p + q for p, q in zip(a, b)); sc = lambda a, k: tuple(p * k for p in a)
lerp = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b))
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def unit(a): l = math.sqrt(sum(q * q for q in a)) or 1; return tuple(q / l for q in a)


class Kit(Shell):
    """점은 모두 (u, w, y) 로 적는다"""
    def __init__(s, lod=0): super().__init__(lod == 0); s.lod = lod
    def face(s, P, mat, tint=WHITE, out=None, uv=None, flat=True, step=2., turn=None):
        """네모나 세모 면. 재질은 면을 따라 실제 크기로 깐다(가로는 수평). out: 바깥을 가리키는 방향"""
        if len(P) == 3: P = [P[0], P[1], P[2], P[2]]
        Q = [(p[0], p[2], p[1]) for p in P]; n = cross(sub(Q[1], Q[0]), sub(Q[2], Q[0])); n = unit(n) if max(map(abs, n)) > 1e-9 else unit(cross(sub(Q[2], Q[0]), sub(Q[3], Q[0])))
        o = (0, 1, 0) if out is None else (out[0], out[2], out[1])
        if sum(a * b for a, b in zip(n, o)) < 0: n = sc(n, -1)
        if uv is None:
            tw, th = B.TILE[mat]
            if abs(n[1]) > .8: uv = [(q[0] / tw, q[2] / th) for q in Q] if not turn else [(q[2] / tw, q[0] / th) for q in Q]
            else: h = unit((-n[2], 0, n[0])); v = unit(cross(h, n)); v = v if v[1] > 0 else sc(v, -1); uv = [(sum(a * b for a, b in zip(q, h)) / tw, sum(a * b for a, b in zip(q, v)) / th) for q in Q]
        # Shell 은 (x, y, d), z = -d
        s.quad([(q[0], q[1], -q[2]) for q in Q], (n[0], n[1], -n[2]), mat, tint, uv=uv, flat=flat, step=step)
    def poly(s, R, y, mat, tint=WHITE, up=1, step=None):
        """볼록한 바닥 하나. R: (u, w) 둘레"""
        for i in range(1, len(R) - 1): s.face([(*R[0], y), (*R[i], y), (*R[i + 1], y)], mat, tint, out=(0, 0, up))
    def walls(s, R, y0, y1, mat, tint=WHITE, flat=True, step=2., skip=()):
        cu, cw = sum(p[0] for p in R) / len(R), sum(p[1] for p in R) / len(R)
        for i in range(len(R)):
            if i in skip: continue
            a, b = R[i], R[(i + 1) % len(R)]; n = (b[1] - a[1], a[0] - b[0], 0); m = ((a[0] + b[0]) / 2 - cu, (a[1] + b[1]) / 2 - cw); n = n if n[0] * m[0] + n[1] * m[1] > 0 else sc(n, -1)
            s.face([(*a, y0), (*b, y0), (*b, y1), (*a, y1)], mat, tint, out=n, flat=flat, step=step)
    def hull(s, R0, y0, R1, y1, mat, tint=WHITE, flat=True, step=2.):
        """위아래 둘레를 잇는 비스듬한 벽"""
        c = [sum(p[k] for p in R0 + R1) / (2 * len(R0)) for k in (0, 1)]
        for i in range(len(R0)): j = (i + 1) % len(R0); m = sc(add(add(R0[i], R0[j]), add(R1[i], R1[j])), .25); s.face([(*R0[i], y0), (*R0[j], y0), (*R1[j], y1), (*R1[i], y1)], mat, tint, out=(m[0] - c[0], m[1] - c[1], 0), flat=flat, step=step)
    def cbox(s, u0, u1, w0, w1, y0, y1, mat, tint=WHITE, ch=.03, bottom=False, flat=True, step=2., top=None):
        """모서리를 깎은 상자. 먼 모습에서는 깎지 않는다"""
        c = min(ch, (u1 - u0) / 3, (w1 - w0) / 3, (y1 - y0) / 3) if s.lod == 0 else 0
        if c <= 0:
            R = [(u0, w0), (u1, w0), (u1, w1), (u0, w1)]; s.walls(R, y0, y1, mat, tint, flat, step); s.poly(R, y1, top or mat, tint)
            if bottom: s.poly(R, y0, mat, tint, -1)
            return
        R = [(u0 + c, w0), (u1 - c, w0), (u1, w0 + c), (u1, w1 - c), (u1 - c, w1), (u0 + c, w1), (u0, w1 - c), (u0, w0 + c)]; r = [(u0 + c, w0 + c), (u1 - c, w0 + c), (u1 - c, w1 - c), (u0 + c, w1 - c)]
        s.walls(R, y0, y1 - c, mat, tint, flat, step); s.face([(*p, y1) for p in r], top or mat, tint, flat=flat, step=step)
        for (a, b), (p, q), n in (((0, 1), (0, 1), (0, -1, 1)), ((2, 3), (1, 2), (1, 0, 1)), ((4, 5), (2, 3), (0, 1, 1)), ((6, 7), (3, 0), (-1, 0, 1))): s.face([(*R[a], y1 - c), (*R[b], y1 - c), (*r[q], y1), (*r[p], y1)], top or mat, mul(tint, 1.06), out=n)
        for a, b, p in ((1, 2, 1), (3, 4, 2), (5, 6, 3), (7, 0, 0)): s.face([(*R[a], y1 - c), (*R[b], y1 - c), (*r[p], y1)], top or mat, tint, out=(r[p][0] - (u0 + u1) / 2, r[p][1] - (w0 + w1) / 2, 1))
        if bottom: s.poly([(u0, w0), (u1, w0), (u1, w1), (u0, w1)], y0, mat, tint, -1)
    def tube(s, a, b, r, n=8, mat='steel', tint=WHITE, r1=None, caps=False):
        """둥근 관. 노멀을 둥글게 준다"""
        r1 = r if r1 is None else r1; A, Bv = V((a[0], a[2], a[1])), V((b[0], b[2], b[1])); t = (Bv - A); L = t.length; t.normalize(); x = t.cross(V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).normalized(); y = x.cross(t); k = len(s.p); li = B.LAYERS.index(mat); tw, th = B.TILE[mat]
        for i in range(n + 1):
            g = i * math.tau / n; q = x * math.cos(g) + y * math.sin(g)
            for c, rr, v in ((A, r, 0), (Bv, r1, L)): s.p.append(c + q * rr); s.n.append(q); s.t.append((v / tw, i / n * .35)); s.c.append(tint); s.l.append([li, 1.])
        for i in range(n): f = (k + 2 * i, k + 2 * i + 2, k + 2 * i + 3, k + 2 * i + 1); P = [s.p[j] for j in f]; s.f.append(f if (P[1] - P[0]).cross(P[3] - P[0]).dot(s.n[f[0]]) > 0 else f[::-1])
        if caps:
            for c, rr, m in ((A, r, -t), (Bv, r1, t)):
                R = [c + (x * math.cos(i * math.tau / n) + y * math.sin(i * math.tau / n)) * rr for i in range(n)]
                for i in range(1, n - 1): s.face([(p.x, p.z, p.y) for p in (R[0], R[i], R[i + 1])], mat, tint, out=(m.x, m.z, m.y))
    def pipe(s, P, r, n=8, mat='steel', tint=WHITE): [s.tube(a, b, r, n, mat, tint) for a, b in zip(P, P[1:])]
    def beam(s, a, b, w, h, mat='steel', tint=WHITE, caps=False): s.bar((a[0], a[2], -a[1]), (b[0], b[2], -b[1]), w, h, mat, tint, caps)
    def blob(s, c, r, mat, tint, seed=0, rough=.14, nu=12, nv=7, squash=1., cut=-.35):
        """둥근 덩이(바위, 다듬은 관목). r: (ru, rw, ry). 면을 매끈하게 잇는다"""
        q = random.Random(seed); F = [(q.uniform(1.5, 4), q.uniform(1.5, 4), q.uniform(1.5, 4), q.uniform(0, 6.3)) for _ in range(5)]; k = len(s.p); li = B.LAYERS.index(mat); tw, th = B.TILE[mat]; G = []
        for j in range(nv + 1):
            e = math.pi / 2 + (math.asin(cut) - math.pi / 2) * j / nv
            for i in range(nu + 1):
                a = i / nu * math.tau; d = (math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)); b = 1 + rough * sum(math.sin(f[0] * d[0] * 1.6 + f[1] * d[1] * 1.6 + f[2] * d[2] * 1.6 + f[3]) for f in F) / 2.6
                x = lambda v, p: math.copysign(abs(v) ** p, v); G.append((c[0] + x(d[0], squash) * r[0] * b, c[1] + x(d[1], squash) * r[1] * b, c[2] + x(d[2], squash) * r[2] * b))
        g = lambda i, j: G[max(0, min(nv, j)) * (nu + 1) + i % nu if 0 < j < nv else max(0, min(nv, j)) * (nu + 1) + i % nu]
        for j in range(nv + 1):
            for i in range(nu + 1):
                p = G[j * (nu + 1) + i]; t1, t2 = sub(g(i + 1, j), g(i - 1, j)), sub(g(i, j + 1), g(i, j - 1)); m = cross(t1, t2); o = sub(p, c); m = unit(m) if max(map(abs, m)) > 1e-7 else (0, 0, 1); m = m if sum(a * b for a, b in zip(m, o)) > 0 else sc(m, -1); w = min(1, abs(m[2]) * 1.4)
                s.p.append(V((p[0], p[2], p[1]))); s.n.append(V((m[0], m[2], m[1]))); s.t.append((i / nu * math.tau * (r[0] + r[1]) / 2 * .8 / tw, j / nv * (r[2] + r[0]) * 1.1 / th)); s.c.append(tint); s.l.append([li, 1.])
        for j in range(nv):
            for i in range(nu): a = k + j * (nu + 1) + i; f = (a, a + 1, a + nu + 2, a + nu + 1); P = [s.p[z] for z in f]; n = (P[2] - P[0]).cross(P[3] - P[1]); s.f.append(f if n.dot(s.n[f[0]] + s.n[f[2]]) > 0 else f[::-1])
    def text(s, t, at, right, up, size, mat='steel', tint=(0, 0, 0), font=None, depth=0):
        """글자를 면으로 새긴다. at 은 글줄의 왼쪽 아래, right·up 은 글자의 가로와 세로 방향"""
        import bpy
        c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = 1; c.resolution_u = 3 if s.lod == 0 else 1
        if font: c.font = bpy.data.fonts.load(font, check_existing=True)
        o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); xs = [v.co.x for v in m.vertices]; ys = [v.co.y for v in m.vertices]; k = size / (max(ys) - min(ys)); x0, y0 = min(xs), min(ys); n = cross((right[0], right[2], right[1]), (up[0], up[2], up[1])); n = (n[0], n[2], n[1])
        P = [add(at, add(sc(right, (v.co.x - x0) * k), sc(up, (v.co.y - y0) * k))) for v in m.vertices]
        for f in m.polygons:
            v = list(f.vertices)
            for i in range(1, len(v) - 1, 2): s.face([P[j] for j in ([v[0], v[i], v[i + 1], v[i + 2]] if i + 2 < len(v) else [v[0], v[i], v[i + 1]])], mat, tint, out=n)
        w = (max(xs) - x0) * k; bpy.data.objects.remove(o); return w
    def shade(s, dist=6., rays=28, low=.16, skin=.02, floor=None):
        """buildings.py 의 ao 와 같은 계산. 땅 평면의 높이를 고를 수 있다(물 위에 뜬 것은 없음)"""
        P = [tuple(p) for p in s.p]; F = list(s.f); n = len(P)
        if floor is not None: g = 900.; P += [(-g, floor, -g), (g, floor, -g), (g, floor, g), (-g, floor, g)]; F.append((n, n + 1, n + 2, n + 3))
        T = BVHTree.FromPolygons(P, F); r = random.Random(5); D = [V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(rays)]; memo = {}; at = [None] * n
        for f in s.f:
            c = sum((s.p[k] for k in f), V()) / len(f)
            for k in f: at[k] = s.p[k].lerp(c, .06 if s.fine else .5)
        for i, (p, m) in enumerate(zip(at, s.n)):
            if p is None: continue
            key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(m.x, 1), round(m.y, 1), round(m.z, 1)); v = memo.get(key)
            if v is None:
                hit = w = 0; o = p + m * skin
                for d in D:
                    k = d.dot(m)
                    if k < 0: d, k = -d, -k
                    h = T.ray_cast(o, d, dist); w += k
                    if h[0] is not None: hit += k * (1 - h[3] / dist) ** .6
                v = memo[key] = max(low, 1 - hit / w)
            s.l[i][1] = v
        return s
