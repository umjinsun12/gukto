"""이화령 고갯마루(새재 45.3km)의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 2 -P scripts/assets/ihwaryeong.py -- <public/models/ihwaryeong-buildings.glb> <OFL 고딕 글꼴.ttf> <한자가 든 OFL 명조 글꼴.ttf>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
좌표는 실제 방위 그대로다: 앞의 둘은 기준점(36.75205, 128.032112)에서 잰 동쪽 E 와 북쪽 N(m), 높이 y 는 해발 529.2m 에서 위. 놓는 일은 src/world/saejae-ihwa.ts 가 한다.
자리와 치수는 참고 자료(괴산 쪽 2024-09-02, 문경 쪽 2024-09-27)를 여러 자리에서 겹쳐 재고 참고 자료로 맞췄다. 평면은 0.3m, 높이는 0.5m 안팎의 어림이다. 사진은 재는 데만 썼다.
이름: s- 는 돌 재질(칸: 0 거칠게 쪼갠 돌, 1 다듬은 돌, 2 터널 안쪽 콘크리트, 3 흰 타일, 4 자연석), k- 는 건물 재질(buildings.py 의 LAYERS). 끝의 0·1·2 는 가까운, 중간, 먼 모습."""
import bpy, os, sys, math, random
import numpy as np
from mathutils import Vector as V, noise
args = sys.argv[sys.argv.index('--') + 1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings import Shell, LAYERS, TILE, lin, write
STONE = {'rough': 0, 'dress': 1, 'lining': 2, 'tile': 3, 'rock': 4}
UP = V((0, 1, 0)); at = lambda e, n, y=0.: V((e, y, -n))
def mul(c, k): return tuple(min(4., q * k) for q in c)

class G(Shell):
    """q: 0 가까운, 1 중간, 2 먼 모습"""
    def __init__(s, q, stone=False): super().__init__(q == 0); s.q, s.stone, s.r = q, stone, random.Random(7); s.hold = []; s.leaf = s
    def lay(s, m): return STONE[m] if s.stone else LAYERS.index(m)
    def size(s, m): return (1., 1.) if s.stone else TILE[m]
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
            ys = [v.co.y for v in m.vertices]; my = (min(ys) + max(ys)) / 2; k = (i - (len(word) - 1) / 2) * gap
            f = lambda v: place(v.co.x, v.co.y - my - k) if col else place(v.co.x + k, v.co.y - my)
            n = (place(1, 0) - place(0, 0)).cross(place(0, 1) - place(0, 0)).normalized()
            for t in m.loop_triangles: s.poly([f(m.vertices[j]) for j in t.vertices], n, mat, tint)
            o.to_mesh_clear(); bpy.data.objects.remove(o)
    def bush(s, c, rx, ry, rz, tint, turn=0., n=None, leaf=.14, core=True):
        """잔잎이 겹친 떨기. 속은 어두운 덩이, 겉은 작은 잎. 앞뒤가 다 보이는 잎 재질(l-)로 따로 모은다"""
        s = s.leaf; r = s.r; ca, sa = math.cos(turn), math.sin(turn); area = (rx * rz + rx * ry + rz * ry) * 4; m = int(area * (30 if s.q == 0 else 9 if s.q == 1 else 4)) if n is None else n; k = (1, 1.8, 2.8)[s.q] * leaf
        put = lambda d, f: c + V(((d.x * rx * ca - d.z * rz * sa) * f, d.y * ry * f, (d.x * rx * sa + d.z * rz * ca) * f)); lump = lambda d: 1 + .16 * noise.noise(d * 2.3 + c) + .1 * noise.noise(d * 5.1 + c)
        if core:
            w = (9, 6, 5)[s.q]; e_ = (6, 4, 3)[s.q]; rows = [[put(V((math.cos(j * math.tau / w) * math.sin(a), math.cos(a), math.sin(j * math.tau / w) * math.sin(a))), .86) for j in range(w + 1)] for a in [math.pi * (i / e_) * .62 for i in range(e_ + 1)]]
            s.grid(rows, 'plaster', mul(tint, .5 if n else .34), lambda i, j: (i * .1, j * .1), wrap=True)
        for _ in range(m):
            d = V((r.gauss(0, 1), abs(r.gauss(0, 1)) * .9 + .02 if r.random() < .8 else r.uniform(-.25, .1), r.gauss(0, 1))).normalized(); p = put(d, lump(d) * r.uniform(.84, 1.03)); n_ = (put(d, 1) - c).normalized(); n2 = (n_ + V((r.gauss(0, .5), r.gauss(.2, .5), r.gauss(0, .5)))).normalized()
            a = n2.cross(V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized(); b = n2.cross(a); l = k * r.uniform(.7, 1.35); w = l * .5; g = r.uniform(.62, 1.3) * (.62 + .45 * max(0, d.y)); t = (tint[0] * g * r.uniform(.9, 1.2), tint[1] * g, tint[2] * g * r.uniform(.8, 1.1))
            b0 = len(s.p); L = s.lay('plaster')
            for q in (p - a * l, p + b * w, p + a * l, p - b * w): s.p.append(q); s.n.append((n_ * .75 + n2 * .25 + UP * .15).normalized()); s.t.append((.5, .5)); s.c.append(t); s.l.append([L, .55 + .45 * max(0, min(1, d.y + .35))])
            s.f.append((b0, b0 + 1, b0 + 2, b0 + 3)); s.hold.append((b0, b0 + 4))
    def tufts(s, line, step, h, tint, rows=2):
        """벽 위 가장자리에서 늘어지는 풀. line 은 세계 점"""
        s = s.leaf; r = s.r; L = s.lay('plaster'); step *= (1, 3, 9)[s.q]; wide = (1, 2.1, 5)[s.q]
        for a, b in zip(line, line[1:]):
            d = b - a; x = d.normalized(); o = x.cross(UP).normalized()
            for i in range(max(1, int(d.length / step))):
                for j in range(rows):
                    p = a.lerp(b, r.random()) + o * r.uniform(-.08, .5 * j + .1); g = r.uniform(.6, 1.35); t = (tint[0] * g * r.uniform(.85, 1.35), tint[1] * g, tint[2] * g)
                    for _ in range(4 if s.q == 0 else 2):
                        l = h * r.uniform(.5, 1.25); e = V((r.gauss(0, .4), 1, r.gauss(0, .4))).normalized() * l; w = x * .011 * wide * r.uniform(.7, 1.4); m = p + e * .55; tip = p + e + V((r.gauss(0, .2), -.12, r.gauss(0, .2))) * l; b0 = len(s.p)
                        for q in (p - w, p + w, m + w * .8, m - w * .8, tip): s.p.append(q); s.n.append((UP + o * .3).normalized()); s.t.append((.5, .5)); s.c.append(t); s.l.append([L, .9])
                        s.f += [(b0, b0 + 1, b0 + 2, b0 + 3), (b0 + 3, b0 + 2, b0 + 4, b0 + 4)]; s.hold.append((b0, b0 + 5))
    def done(s, dist=3., rays=None, low=.2):
        """그늘. 잎은 심을 때 정한 값을 쓴다"""
        keep = {i: s.l[i][1] for a, b in s.hold for i in range(a, b)}; F = s.f; s.f = [f for f in F if f[0] not in keep]; s.ao(dist, rays or (26, 18, 14)[s.q], low, .02); s.f = F
        for i, v in keep.items(): s.l[i][1] = v
        return s

# ================================================================ 자리
FLOOR = [(0, .68), (8, .72), (22, .94), (44, .88), (56, .74)]                         # 터널 바닥: 앞벽에서 잰 거리와 높이(노선 높이와 같다)
def pw(T, x):
    if x <= T[0][0]: return T[0][1]
    for (a, p), (b, q) in zip(T, T[1:]):
        if x <= b: return p + (q - p) * (x - a) / (b - a)
    return T[-1][1]
AX, FC, C0 = (.919, -.394), (.394, .919), (14.9, -12.9); LEN, HALF, SPRING, OUT, TOP, RISE = 48., 6.75, 2.0, 8.75, 11.1, 5.75        # 터널 축, 앞벽 방향, 서쪽 앞벽 가운데
def tun(t, l, y): """t 앞벽에서 안쪽으로, l 북쪽이 +"""; return at(C0[0] + AX[0] * t + FC[0] * l, C0[1] + AX[1] * t + FC[1] * l, y)
WEST, EAST, SOOT = lin('#bbb09f'), lin('#b3afa8'), lin('#77716a')
R0 = HALF + .02; KY = RISE / R0                          # 아치는 옆으로 퍼진 반타원: 반폭 6.77m, 솟은 높이 5.75m
def clip(P, a, b, c):
    """볼록 다각형에서 a·u + b·v <= c 인 쪽만"""
    out = []
    for p, q in zip(P, P[1:] + P[:1]):
        d, e = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if d <= 0: out.append(p)
        if (d < 0 < e) or (e < 0 < d): k = d / (d - e); out.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
    return out

def block(s, P, S, tint, joint, r, deep=.045, soft=False):
    """거칠게 쪼갠 돌 하나. P 는 (u, v) 볼록 다각형, S(u, v, d) 는 벽면에서 d 만큼 나온 점.
    soft 는 판에 찍어 낸 돌: 이웃과 같은 빛깔의 납작한 테두리 안에서 울퉁불퉁하게 솟아, 돌 사이에 어두운 줄이 생기지 않는다"""
    if len(P) < 3: return
    ar = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, P[1:] + P[:1])) / 2
    if abs(ar) < .004: return
    if ar < 0: P = P[::-1]
    cu, cv = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P); n = (S(cu + .1, cv, 0) - S(cu - .1, cv, 0)).cross(S(cu, cv + .1, 0) - S(cu, cv - .1, 0)).normalized(); wide = max(p[0] for p in P) - min(p[0] for p in P); tall = max(p[1] for p in P) - min(p[1] for p in P)
    ins = lambda d: [(cu + (p[0] - cu) * max(.1, 1 - 2 * d / max(wide, .05)), cv + (p[1] - cv) * max(.1, 1 - 2 * d / max(tall, .05))) for p in P]
    if s.q == 2: s.poly([S(*p, .02) for p in P], n, 'rough', mul(tint, .93), P); return
    A = ins(joint); k = len(s.p); L = 0
    if s.q == 1:
        B = ins(joint + .035); 
        for ring, d, c in ((A, 0 if soft else -.02, .93 if soft else .72), (B, .035 * (r.uniform(.5, 1.5) if soft else 1), 1.)):
            for p in ring: s.p.append(S(*p, d)); s.n.append((n + (S(*p, 0) - S(cu, cv, 0)) * (.9 / max(wide, tall)) * (1 if d < 0 else .5)).normalized()); s.t.append(p); s.c.append(mul(tint, c)); s.l.append([L, 1.])
        m = len(P); [s.f.append((k + i, k + (i + 1) % m, k + m + (i + 1) % m, k + m + i)) for i in range(m)]; idx = [k + m + i for i in range(m)]
        for i in range(1, m - 1, 2): s.f.append((idx[0], idx[i], idx[i + 1], idx[min(i + 2, m - 1)]))
        return
    # 가까운 모습: 이음매 → 깎인 모서리 → 울퉁불퉁한 쪼갠 면
    def dense(R):
        o = []
        for p, q in zip(R, R[1:] + R[:1]):
            m = max(1, min(3 if soft else 2, round(math.hypot(q[0] - p[0], q[1] - p[1]) / (.36 if soft else .5)))); o += [(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m) for i in range(m)]
        return o
    A = dense(A); shift = lambda d: [(cu + (p[0] - cu) * max(.1, 1 - 2 * d / max(wide, .05)), cv + (p[1] - cv) * max(.1, 1 - 2 * d / max(tall, .05))) for p in A]; m = len(A); lean = r.uniform(-.03, .03); tilt = r.uniform(-.05, .05)
    rough = lambda p, d: S(*p, d + tilt * (p[1] - cv) + lean * (p[0] - cu) + .02 * noise.noise(V((p[0] * 6, p[1] * 6, tint[0] * 9))) + r.uniform(-.006, .006))
    if soft:                                               # 정이 지나간 테두리: 폭이 고르지 않고, 솟은 면은 한쪽으로 기울거나 떨어져 나간 데가 있다
        B = [(cu + (p[0] - cu) * max(.1, 1 - 2 * d / wide), cv + (p[1] - cv) * max(.1, 1 - 2 * d / tall)) for p in A for d in (r.uniform(.022, .06),)]; q0, q1 = r.uniform(-.12, .12) * wide, r.uniform(-.14, .14) * tall; C = [(cu + q0 + (p[0] - cu) * r.uniform(.36, .6), cv + q1 + (p[1] - cv) * r.uniform(.3, .56)) for p in A]; tilt *= 2.4
        rings = [[S(*p, 0) for p in A], [S(*p, .004) for p in shift(.014)], [rough(p, deep * r.uniform(.35, 1.)) for p in B], [rough(p, deep * r.uniform(.55, 1.6)) for p in C]]; mid = rough((cu + q0, cv + q1), deep * r.uniform(.8, 1.6)); sh = (.9, .96, 1., 1.03); flat_ = [A, shift(.014), B, C]
    else:
        rings = [[S(*p, -.016) for p in A], [S(*p, .012) for p in shift(.012)], [rough(p, deep * r.uniform(.55, .95)) for p in shift(.05)], [rough((cu + (p[0] - cu) * .45, cv + (p[1] - cv) * .42), deep * r.uniform(.8, 1.45)) for p in A]]; mid = rough((cu, cv), deep * r.uniform(.9, 1.4)); sh = (.7, .95, 1., 1.03); flat_ = [A, shift(.012), shift(.05), [(cu + (p[0] - cu) * .45, cv + (p[1] - cv) * .42) for p in A]]
    pts = [p for R in rings for p in R] + [mid]; F = []
    for a in range(3): F += [(a * m + i, a * m + (i + 1) % m, (a + 1) * m + (i + 1) % m, (a + 1) * m + i) for i in range(m)]
    F += [(3 * m + i, 3 * m + (i + 1) % m, 4 * m, 4 * m) for i in range(m)]
    N = [V() for _ in pts]
    for f in F:
        c = (pts[f[1]] - pts[f[0]]).cross(pts[f[2]] - pts[f[0]]) + ((pts[f[2]] - pts[f[0]]).cross(pts[f[3]] - pts[f[0]]) if f[3] != f[2] else V())
        for i in set(f): N[i] += c
    uv = [p for R in flat_ for p in R] + [(cu, cv)]
    for i, p in enumerate(pts): s.p.append(p); s.n.append((N[i].normalized() if N[i].length > 0 else n) if N[i].dot(n) >= 0 else n); s.t.append(uv[i]); s.c.append(mul(tint, sh[min(3, i // m)])); s.l.append([L, 1.])
    s.f += [tuple(k + i for i in f) for f in F]

def shade(base, r, u, v, wet, foot):
    """돌마다 다른 밝기, 아래쪽과 이음을 따라 흐른 물때"""
    k = r.uniform(.84, 1.08) * (1 - .22 * max(0, 1 - foot / .8)); w = max(0, noise.noise(V((u * .55, v * .09, 3.1))) * 1.7 - .25) * wet + max(0, noise.noise(V((u * .3, v * .35, 9.7))) - .3) * wet * .9; w = min(.75, w)
    c = mul(base, k); return tuple(a * (1 - w) + b * w for a, b in zip(c, mul(SOOT, k * 1.2)))

def panels(s, L, foot, top, S, base, seed, wet=.6, course=.375):
    """맞물린 십자꼴 판벽. 폭 1.5m, 높이 1.5m(돌 넉 줄) 판이 이웃과 반 판씩 어긋나고, 가운데 두 줄은 옆으로 넓어 세로 이음이 0.75m 마다 톱니처럼 꺾인다.
    어두운 줄은 판과 판 사이에만 있고, 판 안의 돌은 크기가 섞인 채 옅은 줄로만 나뉜다"""
    r = random.Random(seed); W, J = 1.5, .013; hi = max(top(u) for u in np.linspace(0, L, 40)); lo = min(foot(u) for u in np.linspace(0, L, 20)) - .5; ncol = int(L / W) + 2; at_ = lambda q: q * W - .55
    def stone(a, b, v0, v1, ga, gb, g0, g1, tone):
        if b - a < .03: return
        t0, t1 = top(a), top(b); m = (a + b) / 2
        if v0 >= max(t0, t1) - .03 or v1 < foot(m) - .15: return
        block(s, clip([(a + ga, v0 + g0), (b - gb, v0 + g0), (b - gb, v1 - g1), (a + ga, v1 - g1)], -(t1 - t0) / (b - a), 1, t0 - (t1 - t0) / (b - a) * a), S, mul(shade(base, r, m, v0, wet, v0 - foot(m)), tone), 0, r, r.uniform(.03, .062), True)
    for k in range(ncol + 1):
        for i in range(-1, int((hi - lo) / course / 4) + 2):
            j0 = i * 4 + (k % 2) * 2; tone = r.uniform(.93, 1.05); skip = set()
            for c in range(4):
                v0, v1 = lo + (j0 + c) * course, lo + (j0 + c + 1) * course; d = .085 if c in (1, 2) else -.085; u0, u1 = at_(k - 1) - d, at_(k) + d
                if u1 < .03 or u0 > L - .03: continue
                how = r.random(); w = u1 - u0                              # 한 줄의 나눔: 반씩, 넷에 하나와 반과 넷에 하나, 셋, 긴 돌과 짧은 돌
                cut = [r.uniform(.42, .58)] if how < .34 else [r.uniform(.2, .32), r.uniform(.66, .8)] if how < .66 else [r.uniform(.28, .38), r.uniform(.6, .7)] if how < .78 else [r.choice((.28, .72)) + r.uniform(-.05, .05)]
                X = [u0] + [u0 + w * x for x in cut] + [u1]
                for n, (a, b) in enumerate(zip(X, X[1:])):
                    a_, b_ = max(0, a), min(L, b); ga, gb = J if n == 0 else 0, J if n == len(X) - 2 else 0; g0, g1 = J if c == 0 else 0, J if c == 3 else 0
                    if r.random() < .17 and b_ - a_ > .3 and s.q == 0: h = v0 + course * r.uniform(.38, .62); stone(a_, b_, v0, h, ga, gb, g0, 0, tone); stone(a_, b_, h, v1, ga, gb, 0, g1, tone)      # 얇은 돌 두 장
                    else: stone(a_, b_, v0, v1, ga, gb, g0, g1, tone)

def line(pts):
    """굽은 벽의 밑선: 거리 → (점, 바깥 노멀)"""
    P = [V((e, n)) for e, n in pts]; D = [0]
    # 부드럽게: 캣멀롬으로 잘게 나눈다
    Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(12): t = k / 12; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(P[-1]); D = [0]
    for a, b in zip(Q, Q[1:]): D.append(D[-1] + (b - a).length)
    def f(u):
        u = max(0, min(D[-1], u)); i = max(0, min(len(Q) - 2, int(np.searchsorted(D, u)) - 1)); t = (u - D[i]) / (D[i + 1] - D[i]); p = Q[i].lerp(Q[i + 1], t)
        d = lambda k: (Q[min(len(Q) - 1, k + 1)] - Q[max(0, k - 1)]).normalized(); g = (d(i).lerp(d(i + 1), t)).normalized(); return p, g
    return f, D[-1]

def wing(s, pts, tops, base, seed, foot, side, wet=.6, cap=.72, course=.375):
    """날개벽. pts 밑선, tops [(거리 비율, 윗높이)], side 는 밖을 보는 쪽(+1 진행 방향 왼쪽)"""
    f, L = line(pts); top = lambda u: pw([(a * L, b) for a, b in tops], u)
    def S(u, v, d): p, g = f(u); return at(p.x - g.y * side * d, p.y + g.x * side * d, v)
    Su = S if side < 0 else (lambda u, v, d: S(L - u, v, d)); fo = (lambda u: foot(u / L)) if side < 0 else (lambda u: foot(1 - u / L)); to = top if side < 0 else (lambda u: top(L - u)); n = max(6, int(L / (.8 if s.q < 2 else 3)))
    us = [L * i / n for i in range(n + 1)]
    s.grid([[Su(u, fo(u) - .6 + (to(u) - fo(u) + .6) * k, -.03) for u in us] for k in (0, .35, .7, 1)], 'dress', mul(base, .4), lambda i, j: (us[j], i))
    panels(s, L, fo, lambda u: to(u) - cap + .02, Su, base, seed, wet, course)
    # 윗단: 앞으로 조금 나온 거친 돌판 두 줄(좁은 벽은 한 줄)과 얇은 덮개
    r = random.Random(seed + 1); m = max(2, round(L / 1.05)); gap = .006 if s.q == 0 else 0
    for i in range(m):
        a, b = L * i / m + gap, L * (i + 1) / m - gap; c = shade(mul(base, .97), r, a, 9, wet, 5); ps = [a + (b - a) * k / 3 for k in range(4)] if s.q < 2 else [a, b]
        prof = [(-cap, .0), (-cap + .006, .05), (-.12, .05), (-.12, .13), (-.015, .13), (0, .115), (0, -.42)] if s.q == 0 else [(-cap, .07), (-.12, .07), (-.12, .13), (0, .13), (0, -.42)]
        for (v0, d0), (v1, d1) in zip(prof, prof[1:]):
            R = [[Su(u, to(u) + v0, d0) for u in ps], [Su(u, to(u) + v1, d1) for u in ps]]; s.grid(R, 'dress', mul(c, .5 if s.q == 0 and v1 <= -.12 else 1), lambda i, j: (ps[j], v0 if i == 0 else v1 + (d0 - d1)))
    if s.q == 0:
        k = max(1, round((cap - .12) / .3)); h = (cap - .12) / k; m = max(2, round(L / .6))
        for i in range(m):
            for j in range(k): block(s, [(L * i / m, -cap + j * h), (L * (i + 1) / m, -cap + j * h), (L * (i + 1) / m, -cap + j * h + h), (L * i / m, -cap + j * h + h)], lambda u, v, d: Su(u, to(u) + v, d + .062), shade(mul(base, .97), r, L * i / m, 9, wet, 5), .004, r, .032)
    s.grid([[Su(u, to(u) + y, -.42) for u in us] for y in (0, -1.2)], 'dress', mul(base, .6), lambda i, j: (us[j], i), flip=True)
    e = lambda u: s.grid([[Su(u, y, d) for d in (-.42, 0)] for y in (fo(u) - .5, to(u) - .01)], 'dress', mul(base, .7), lambda i, j: (i, j), flip=u < 1); e(0); e(L)
    return [Su(u, to(u) + .02, -.25) for u in us]

def portal(s, side, base, seed, wet, font):
    """앞벽. side 0 서쪽(괴산), 1 동쪽(문경)"""
    r = random.Random(seed); t0 = 0 if side == 0 else LEN; k = 1 if side == 0 else -1; fl = pw(FLOOR, t0); cy = fl + SPRING; RO = R0 + .52; KO = (RISE + .52) / RO
    # u 는 벽을 마주 보고 오른쪽. 서쪽 벽을 볼 때 오른쪽은 남쪽(-l)
    S = lambda u, v, d: tun(t0 - k * d, -k * u, v)
    # 뒤판: 구멍을 뺀 어두운 면
    n = 28; arc = [math.pi - math.pi * i / n for i in range(n + 1)]; inn = [(-R0, fl - .6)] + [(R0 * math.cos(a), cy + RISE * math.sin(a)) for a in arc] + [(R0, fl - .6)]; out = [(-OUT, fl - .6)] + [(max(-OUT, min(OUT, 14 * math.cos(a))), min(TOP - .1, cy + 14 * math.sin(a))) for a in arc] + [(OUT, fl - .6)]
    s.grid([[S(*p, -.03) for p in inn], [S(*p, -.03) for p in out]], 'dress', mul(base, .55), lambda i, j: (inn if i == 0 else out)[j])
    # 줄눈을 맞춘 거친 돌: 한 줄 0.3m
    c = .36; sign = (-2.42, 2.42, 8.5 + fl, 9.28 + fl); wr = lambda P, k: [(p[0], cy + (p[1] - cy) * k if p[1] > cy else p[1]) for p in P]      # 타원을 원으로 펴서 자르고 되돌린다
    for j in range(int((TOP - .2 - fl + .6) / c) + 1):
        v0 = fl - .6 + j * c; v1 = min(v0 + c, TOP - .2); u = -OUT + (j % 2) * -.3
        while u < OUT:
            w = r.choice((.6, .72, .84, .95, .5)); a, b = max(-OUT, u), min(OUT, u + w); u += w
            if b - a < .06 or v1 - v0 < .05: continue
            if b > sign[0] and a < sign[1] and v1 > sign[2] and v0 < sign[3]:
                if a < sign[0] - .1: b = sign[0]
                elif b > sign[1] + .1: a = sign[1]
                else: continue
            P = wr([(a, v0), (b, v0), (b, v1), (a, v1)], 1 / KO); far = max(math.hypot(p[0], max(0, p[1] - cy)) for p in P)
            if far < RO: continue
            # 아치 바깥 원에 닿는 돌은 가장 가까운 점의 접선에서 자른다
            qx, qy = max(a, min(b, 0)), max(v0, min(v1, cy)); m = ((a + b) / 2, sum(p[1] for p in P) / 4)
            if v1 <= cy + .01: P = clip(P, 1 if m[0] < 0 else -1, 0, -RO)
            elif min(math.hypot(p[0], p[1] - cy) for p in P + [(qx, m[1])]) < RO: d = math.hypot(m[0], m[1] - cy); P = clip(P, -m[0] / d, -(m[1] - cy) / d, -RO - cy * (m[1] - cy) / d)
            block(s, wr(P, KO), S, shade(base, r, a + seed, v0, wet, v0 - fl), .002, r)
    # 아치를 두른 쐐기돌: 앞벽보다 나온다
    N = 41 if s.q < 2 else 20
    ring = lambda rad, y: S
    for i in range(N):
        a0, a1 = math.pi * i / N + .0012, math.pi * (i + 1) / N - .0012; T = lambda u, v, d: S(-(R0 + v) * math.cos(u), cy + (RISE + v) * math.sin(u), d + .07); tint = shade(mul(base, 1.03), r, i, 2, wet * .5, 3)
        W = lambda u, v, d: T(a0 + (a1 - a0) * u / .52, v, d); block(s, [(0, 0), (.52, 0), (.52, .54), (0, .54)], W, tint, .004, r, .05)
        s.grid([[S(-R0 * math.cos(a), cy + RISE * math.sin(a), d) for a in (a0, (a0 + a1) / 2, a1)] for d in (.1, -.45)], 'dress', mul(tint, .85), lambda i, j: (i * .5, j * .2), flip=True)
    # 양쪽 아래 기둥: 안쪽 타일 벽의 끝을 막으며 앞으로 나온다. 위에 얇은 덮개
    for e in (-1, 1):
        a, b, D = (-R0 - .72, -R0 + .3, .34) if e < 0 else (R0 - .3, R0 + .72, .34); j = 0; v = fl - .4
        while v < cy - .1:
            h = min(.31, cy - .1 - v); q = r.uniform(.4, .6) * (b - a); cuts = [a, a + q, b] if j % 2 else [a, b]
            for p, o in zip(cuts, cuts[1:]): block(s, [(p, v), (o, v), (o, v + h), (p, v + h)], lambda u, w, d: S(u, w, d + D), shade(base, r, p, v, wet, v - fl), .005, r)
            for u, g in ((a, -1), (b, 1)):
                X = (lambda u_, g_: lambda p, w, d: S(u_ + g_ * d, w, p if g_ > 0 else D - p))(u, g)
                span = D + (.5 if g * e < 0 else 0)
                X = (lambda u_, g_: lambda p, w, d: S(u_ + g_ * d, w, (D - p) if g_ > 0 else (D - span + p)))(u, g); block(s, [(0, v), (span, v), (span, v + h), (0, v + h)], X, shade(base, r, p, v, wet, v - fl), .005, r, .03)
            v += h; j += 1
        s.beam(S((a + b) / 2, cy - .05, D + .06), S((a + b) / 2, cy - .05, -.5), b - a + .1, .11, 'dress', mul(base, .96), round_=.015)
    # 덮개돌
    m = 16; prof = [(-.2, 0), (-.2, .1), (-.015, .1), (0, .085), (0, -.45)]
    for i in range(m):
        a, b = -OUT + 2 * OUT * i / m + .004, -OUT + 2 * OUT * (i + 1) / m - .004; t = shade(mul(base, .98), r, a, 11, wet, 4)
        for (v0, d0), (v1, d1) in zip(prof, prof[1:]): s.grid([[S(a, TOP + v0, d0), S(b, TOP + v0, d0)], [S(a, TOP + v1, d1), S(b, TOP + v1, d1)]], 'dress', t, lambda i, j: ((a, b)[j], (v0, v1)[i]))
    # 글자판 일곱 장과 새긴 글자
    s.poly([S(a, b, .01) for a, b in ((sign[0] - .3, sign[2] - .2), (sign[1] + .3, sign[2] - .2), (sign[1] + .3, sign[3] + .2), (sign[0] - .3, sign[3] + .2))], S(0, 0, 1) - S(0, 0, 0), 'dress', mul(base, .8))
    w = (sign[1] - sign[0]) / 7
    for i in range(7):
        a = sign[0] + w * i + .006; b = a + w - .012; P = [(a, sign[2] + .006), (b, sign[2] + .006), (b, sign[3] - .006), (a, sign[3] - .006)]
        s.poly([S(*p, .035) for p in P], S(0, 0, 1) - S(0, 0, 0), 'dress', mul(base, r.uniform(1.06, 1.16)), P)
        for p, q in zip(P, P[1:] + P[:1]): s.poly([S(*p, -.03), S(*q, -.03), S(*q, .035), S(*p, .035)], S(0, 0, .1) - S(0, 0, 0), 'dress', mul(base, .5))
    s.text('백두대간이화령', font, .56, lambda u, v: S(u, (sign[2] + sign[3]) / 2 + v, .04), lin('#3a362f'), 'dress', gap=w)
    for e in (-1, 1): p = (e * 7.75, cy + 6.05); s.poly([S(p[0] + a, p[1] + b, .075) for a, b in ((-.12, -.12), (.12, -.12), (.12, .12), (-.12, .12))], S(0, 0, 1) - S(0, 0, 0), 'dress', lin('#4a4740'))      # 앞벽 양 어깨의 작은 네모 구멍

def lining(s):
    """안쪽: 2m 마다 고리 이음이 있는 매끈한 곡면, 아래는 흰 타일"""
    n = 24 if s.q == 0 else 16 if s.q == 1 else 10; m = 24; A = [math.pi * i / n for i in range(n + 1)]; tint = lin('#a3a4a2')
    for i in range(m):
        a, b = LEN * i / m, LEN * (i + 1) / m; g = .018 if s.q < 2 else 0; k = 1 + .05 * math.sin(i * 7.3)
        s.grid([[tun(t, R0 * math.cos(x), pw(FLOOR, t) + SPRING + RISE * math.sin(x)) for x in A] for t in (a + g, b - g)], 'lining', mul(tint, k), lambda p, q: ((a, b)[p], A[q] * R0), flip=True)
        if g and i:
            s.grid([[tun(t, (R0 + d) * math.cos(x), pw(FLOOR, t) + SPRING + (RISE + d) * math.sin(x)) for x in A] for t, d in ((a - g, 0), (a, .03), (a + g, 0))], 'lining', mul(tint, .4), lambda p, q: (p * .02, A[q] * R0), flip=True)
    if s.q < 2: s.grid([[tun(t, d, pw(FLOOR, t) + SPRING + RISE - .004) for d in (-.014, .014)] for t in (0, 12, 24, 36, LEN)], 'lining', mul(tint, .4), lambda p, q: (p, q))    # 꼭대기를 따라가는 이음
    T = [LEN * i / 12 for i in range(13)]
    for e in (-1, 1):
        L = e * (R0 - .16); s.grid([[tun(t, L, pw(FLOOR, t) + y) for t in T] for y in (-.3, SPRING - .06)], 'tile', lin('#dcd8cd'), lambda i, j: (T[j], (-.3, SPRING - .06)[i]), flip=e < 0)
        s.grid([[tun(t, l, pw(FLOOR, t) + SPRING - .06) for t in T] for l in (L, e * (R0 + .03))], 'dress', lin('#b9b2a4'), lambda i, j: (T[j], i * .2), flip=e < 0)

def inside(s):
    """터널 안의 등과 난간"""
    GREY, DARK = lin('#8d8f8c'), lin('#3a3531')
    for i in range(5):
        for e in (-1, 1):
            t = 4.8 + i * 9.6; a = math.radians(27); p = tun(t, e * (R0 - .16) * math.cos(a), pw(FLOOR, t) + SPRING + (RISE - .16) * math.sin(a)); u = (tun(t + 1, 0, 0) - tun(t, 0, 0)); u.y = 0; u.normalize(); inn = (tun(t, 0, pw(FLOOR, t) + SPRING) - p).normalized()
            s.beam(p - u * .26, p + u * .26, .3, .16, 'steel', GREY, round_=.02, up=inn)
            if s.q < 2: s.beam(p - u * .22 + inn * .085, p + u * .22 + inn * .085, .24, .012, 'glass', lin('#cfd2cb'), up=inn)
    # 난간: 겹기둥 1.9m 마다, 가로대 셋과 굵은 손잡이. 갓길과 찻길 사이 낮은 턱 위에 선다
    for e in (-1, 1):
        l = e * 3.72; n = 25; t0, t1 = -1.2, LEN - .3
        for i in range(n):
            a, b = t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n; y0, y1 = pw(FLOOR, a) + .13, pw(FLOOR, b) + .13
            for t, y in ((a + .05, y0), (b - .05, y1)):
                s.beam(tun(t, l, y - .1), tun(t, l, y + 1.0), .055, .055, 'steel', DARK, round_=.006)
            for h, w in ((.28, .034), (.52, .034), (.76, .034)) if s.q < 2 else ((.5, .05),): s.beam(tun(a + .05, l, y0 + h), tun(b - .05, l, y1 + h), w, w, 'steel', DARK, caps=False)
            s.beam(tun(a, l, y0 + 1.02), tun(b, l, y1 + 1.02), .075, .05, 'steel', DARK, round_=.01)
        T = [-1.4 + (LEN + 1.4) * i / 24 for i in range(25)]
        for l0, l1 in ((l - .16, l + .16),):
            sec = [(l0, -.1), (l0, .11), (l0 + .02, .13), (l1 - .02, .13), (l1, .11), (l1, -.1)]; s.grid([[tun(t, a, pw(FLOOR, t) + y) for t in T] for a, y in sec], 'concrete', lin('#8f897c'), lambda i, j: (T[j] / 2.4, i * .08))
    for t, l in ((LEN + 1.2, -7.1), (LEN + 1.95, -7.55)): p = tun(t, l, .75); s.beam(p, p + UP * 1.15, .5, .42, 'steel', lin('#2c4d74'), round_=.05); s.beam(p + UP * 1.15, p + UP * 1.24, .56, .48, 'steel', lin('#24364a'), round_=.03); f = (tun(t + .3, l + .3, 0) - tun(t, l, 0)).normalized()  # 문경 쪽 어귀의 푸른 통 둘

def boulder(s, c, size, turn, tint, seed, flat=.0, power=1., detail=1.):
    """자연석. size 는 (너비, 높이, 두께). flat 은 앞면을 편평하게 켠 정도"""
    n = (30, 15, 8)[s.q]; m = n * 2; o = V((seed * 3.7, seed * 1.3, seed * 7.1)); ca, sa = math.cos(turn), math.sin(turn); rows = []
    for i in range(n + 1):
        a = math.pi * i / n; row = []
        for j in range(m + 1):
            b = math.tau * (j % m) / m; d = V((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b))); q = V([abs(x) ** power * (1 if x > 0 else -1) for x in d])
            k = 1 + .16 * noise.noise(d * 1.3 + o) + .09 * noise.noise(d * 2.9 + o) + detail * (.035 * noise.noise(d * 7 + o) + .018 * noise.noise(d * 17 + o)); ridge = abs(noise.noise(d * 2.1 + o * 2)); k -= .05 * detail * max(0, .12 - ridge) / .12
            p = V((q.x * size[0] / 2 * k, q.y * size[1] / 2 * k, q.z * size[2] / 2 * k))
            if flat and p.z > size[2] / 2 * (1 - flat): p.z = size[2] / 2 * (1 - flat) + .012 * noise.noise(d * 9 + o) * detail
            row.append(c + V((p.x * ca + p.z * sa, p.y + size[1] / 2, -p.x * sa + p.z * ca)))
        rows.append(row)
    def col(i, j): p = rows[i][j]; k = .86 + .3 * noise.noise(p * 1.1 + o) + .16 * noise.noise(p * 4 + o); w = max(0, noise.noise(V((p.x * 2.6, p.y * .25, p.z * 2.6)) + o) - .1) * .9; return tuple(a * k * (1 - w) + b * w for a, b in zip(tint, lin('#4d4940')))
    s.grid(rows, 'rock', col, lambda i, j: (j / m * size[0] * 2.4, i / n * size[1] * 1.4), wrap=True)
    return lambda u, v, d: c + V((u * ca + (size[2] / 2 * (1 - flat) + d) * sa, v, -u * sa + (size[2] / 2 * (1 - flat) + d) * ca))

# ---------------------------------------------------------------- 마당
LINE_W = [(-19.9, 9.4), (-22.3, -4.3), (-24.6, -14.5), (-27.0, -24), (-29.9, -34)]                       # 서쪽 주차 줄(바퀴 멈춤 턱)
DECK_F = [(-23.6, 10.5), (-25.9, -3.5), (-28.2, -13.7), (-30.6, -23.2)]                                    # 나무 마루 앞 가장자리
DECK_B = [(-28.9, 12), (-31.9, 4), (-34.7, -10.7), (-38.0, -23.2)]
def along(P, k):
    D = [0]
    for a, b in zip(P, P[1:]): D.append(D[-1] + math.dist(a, b))
    u = k * D[-1]
    for i in range(len(P) - 1):
        if u <= D[i + 1] or i == len(P) - 2: t = (u - D[i]) / (D[i + 1] - D[i]); a, b = P[i], P[i + 1]; L = math.dist(a, b); return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / L, (b[1] - a[1]) / L), D[-1]
def rect(c, d, L, W): x, y = d; return [(c[0] + x * a - y * b, c[1] + y * a + x * b) for a, b in ((-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2))]
YARD = .0; WOOD, WARM, GRAN = lin('#8a6a55'), lin('#6e4630'), lin('#a9aaa6'); LEAF = lin('#5d7a34')

def yardstone(s, font, serif):
    """돌로 된 것: 표지석, 忠淸北道 돌, 검은 바위, 돌 걸상, 돌 축대"""
    # 백두대간이화령 표지석: 세로로 선 밝은 자연석, 앞을 편평하게 다듬고 검게 새긴 글
    turn = math.radians(-105); c = at(-2.5, -19.9, .1); boulder(s, c - UP * .3, (1.7, .95, 1.25), turn, lin('#bdb8ab'), 8.3, .12, .5, .8); boulder(s, c - UP * .25, (1.18, 3.85, .8), turn, lin('#c9c4b8'), 5.2, .16, .62, .55)
    ca, sa = math.cos(turn), math.sin(turn); F = lambda u, v, d=.352: c + V((u * ca + d * sa, v, -u * sa + d * ca)); s.text('백두대간이화령', font, .3, lambda u, v: F(-.1 + u, 1.95 + v), lin('#2e2b27'), 'dress', gap=.3, col=True)
    m = V((-.41, .0, -.91)); b = at(-3.6, -22.0, .5); t = V((.26, 0, .97)); s.beam(b - t * .55 + UP * .18, b + t * .55 + UP * .18, .09, .8, 'dress', lin('#26282a'), round_=.012, up=V((.42, .9, -.11)))   # 남쪽 옆의 비스듬한 검은 돌판(글은 비움)
    # 忠淸北道
    turn = math.radians(100); b = at(-25.9, 20.2, .35); s.beam(b + V((-.4, .16, 1.35)), b + V((.4, .16, -1.35)), 1.5, .5, 'dress', lin('#a39d90'), round_=.05); boulder(s, b + UP * .3, (3.0, 2.15, 1.15), turn, lin('#a19f99'), 2.6, .2, .72, 1.1)
    ca, sa = math.cos(turn), math.sin(turn); F = lambda u, v, d=.492: b + UP * .3 + V((u * ca + d * sa, v, -u * sa + d * ca)); s.text('忠淸北道', serif, .42, lambda u, v: F(u, .78 + v), lin('#25231f'), 'dress', gap=.48, bold=.011)
    # 검은 바위(글은 읽히지 않아 비워 둔다)
    boulder(s, at(-28.6, 3.6, .33), (3.7, 2.45, 1.35), math.radians(72), lin('#4e4f4c'), 8.4, .24, .66, .7)
    for i in range(9):                                                                   # 바퀴 멈춤 턱 뒤의 회색 돌 걸상
        p, d, _ = along(LINE_W, .10 + i * .104); q = (p[0] + d[1] * 1.75, p[1] - d[0] * 1.75); s.beam(at(q[0] - d[0] * .7, q[1] - d[1] * .7, .2), at(q[0] + d[0] * .7, q[1] + d[1] * .7, .2), .42, .42, 'dress', lin('#9da19f'), round_=.025)
    for i, (e, n) in enumerate([(64.3, -26.6), (65.9, -28.2), (67.4, -29.8), (68.9, -31.4), (70.3, -33.1), (71.6, -34.8), (72.8, -36.6), (73.9, -38.4), (75., -40.6), (76.2, -43.4), (77.4, -47)]):       # 문경 쪽 길가의 낮은 돌덩이
        d = V((.72, -.69)).normalized() if i < 6 else V((.5, -.87)).normalized(); L = .5 if i < 7 else .72; s.beam(at(e - d.x * L, n - d.y * L, .7), at(e + d.x * L, n + d.y * L, .7), .4, .42, 'dress', lin('#8f8f8a'), round_=.03)
    if s.q < 2:
        for i, (e, n_, w, h) in enumerate(((72.6, -24.6, 1.1, .55), (73.6, -24.2, 1.3, .75), (74.7, -24.3, 1., .5), (73.1, -23.4, .8, .45))): boulder(s, at(e, n_, .45), (w, h, w * .7), i * 1.3, lin('#b9ab95'), 3.1 + i, 0, .8, .6)

def retaining(s):
    """마당 동쪽 솔숲 뒤의 회색 돌 축대와, 왼쪽 날개벽 끝에 이어지는 막돌 축대"""
    return wing(s, [(-4.6, -24.4), (-9.2, -30.6), (-15.8, -38.6), (-22.8, -47), (-27.5, -54.5)], [(0, 4.2), (.35, 3.5), (.7, 2.7), (1, 2.2)], lin('#98948a'), 31, lambda k: 0, -1, .9, .42, .375)

RUB = [(3.8, 8.8), (.2, 12.4), (-2., 17.5), (-3.3, 23.5)]
def rubble(s):
    """날개벽 끝에 이어지는 막돌 축대. 납작한 작은 돌을 줄 없이 쌓았고, 돌마다 크기와 나온 정도가 다르다. 날개벽 쪽이 1.9m 로 높고 북쪽으로 낮아진다(높이는 어림)"""
    r = random.Random(12); f, L = line(RUB); hi = lambda u: pw([(0, 1.85), (3.5, 1.5), (9, 1.25), (L, .8)], u)
    def S(u, v, d): p, g = f(u); return at(p.x - g.y * d + .12 * v, p.y + g.x * d + .06 * v, v)
    n = (24, 12, 6)[s.q]; us = [L * i / n for i in range(n + 1)]; s.grid([[S(u, -.2 + (hi(u) + .16) * k, -.09 if k < 1 else -.3) for u in us] for k in (0, .5, .97, 1)], 'rock', lin('#3f3627') if s.q < 2 else lin('#7d6f58'), lambda i, j: (us[j], i * .5))
    if s.q == 2: return
    big = (1, 1.75)[s.q]; TINT = ('#b19c7c', '#a8917c', '#9c9382', '#b8a883', '#8f7f6a', '#ab8d7a')
    # 줄 높이를 흔들어 가며 깐다. 자리마다 쌓인 윗선(H)을 적어 두고, 다음 돌은 그 위에 얹는다
    m = int(L / .04); H = [r.uniform(-.16, -.02)] * m
    for i in range(1, m): H[i] = max(-.16, min(0, H[i - 1] + r.uniform(-.03, .03)))
    for _ in range(4000):
        i = min(range(m), key=lambda i: H[i] - hi(i * .04) + 1e-6 * i); 
        if H[i] > hi(i * .04) - .05: break
        w = max(2, round(r.choice((.1, .13, .16, .2, .26, .36)) * r.uniform(.8, 1.25) * big / .04)); h = r.uniform(.04, .115) * big * (1.25 if w > 6 * big else .9); j = i
        while j < m and j - i < w and H[j] < H[i] + .045 * big: j += 1
        if j - i < 2: H[i] += .03; continue
        y0 = sum(H[i:j]) / (j - i); a, b = i * .04, j * .04; w = b - a; cu, cv = (a + b) / 2, y0 + h / 2; out = r.uniform(-.04, .05); lean, tilt, turn = r.uniform(-.3, .3), r.uniform(-.6, .6), r.uniform(-.22, .22); k = (8, 6)[s.q]; o = r.random() * math.tau
        for x in range(i, j): H[x] = y0 + h * r.uniform(.94, 1.04) + .008
        ring = []
        for q in range(k):
            x = math.tau * (q + r.uniform(-.34, .34)) / k + .3; c, d = math.cos(x), math.sin(x); e = max(abs(c), abs(d)); p = (c / e * r.uniform(.84, 1.12), d / e * r.uniform(.8, 1.16)); ring.append((p[0] * w / 2 - p[1] * h * turn, p[1] * h / 2 + p[0] * w * turn * .5))
        P = lambda p, z, e: S(cu + p[0] * z, cv + p[1] * z, out + e + (lean * p[0] + tilt * p[1]) * z)
        pts = [P(p, 1., -.09) for p in ring] + [P(p, 1., .0 + r.uniform(-.014, .014)) for p in ring] + [P(p, r.uniform(.7, .9), .016 + r.uniform(-.008, .016)) for p in ring] + [P((r.uniform(-.1, .1) * w, 0), 1, .022 + r.uniform(-.012, .02))]; F = [(q + k * z, (q + 1) % k + k * z, (q + 1) % k + k * z + k, q + k * z + k) for z in (0, 1) for q in range(k)] + [(2 * k + q, 2 * k + (q + 1) % k, 3 * k, 3 * k) for q in range(k)]
        N = [V() for _ in pts]; out_ = (P((0, 0), 1, 1) - P((0, 0), 1, 0)).normalized(); b0 = len(s.p); tint = mul(lin(r.choice(TINT)), r.uniform(.4, .95)); lay = s.lay('rock'); turn_ = r.uniform(0, 9)
        for g in F:
            c = (pts[g[1]] - pts[g[0]]).cross(pts[g[2]] - pts[g[0]]); c = c if c.length else V()
            for q in set(g): N[q] += c
        sg = 1 if sum((x.dot(out_) for x in N), 0) > 0 else -1
        for q, p in enumerate(pts): s.p.append(p); s.n.append((N[q] * sg).normalized() if N[q].length > 0 else out_); s.t.append((p.x * .9 + turn_, p.y * 1.4 + p.z * .9)); s.c.append(mul(tint, (.42, .9, 1.)[min(2, q // k)])); s.l.append([lay, 1.])
        s.f += [tuple(b0 + q for q in (g if sg > 0 else (g[1], g[0], g[3], g[2]) if g[3] != g[2] else (g[1], g[0], g[2], g[2]))) for g in F]
    # 발치의 좁은 흙 턱
    s.grid([[S(u, y, d) for u in us] for y, d in ((.1, -.05), (.07, .16), (-.12, .22))], 'rock', lin('#5d5646'), lambda i, j: (us[j], i * .3), flip=False)

def rail(s, P, y, h=1.1, post=2., rows=3, tint='#b9bbb6'):
    """가는 쇠 난간"""
    c = lin(tint); D = sum(math.dist(a, b) for a, b in zip(P, P[1:])); n = max(1, round(D / post)); Q = [along(P, i / n)[0] for i in range(n + 1)]
    for a in Q: s.beam(at(*a, y), at(*a, y + h), .05, .05, 'steel', c, round_=.006)
    for a, b in zip(Q, Q[1:]):
        s.pipe([at(*a, y + h), at(*b, y + h)], .025, 'steel', c)
        for i in range(rows if s.q < 2 else 1): k = y + h * (i + 1) / (rows + 1); s.pipe([at(*a, k), at(*b, k)], .013 if s.q < 2 else .025, 'steel', c)

def bench(s, c, d, y, L=1.8, back=False):
    x, z = d; P = lambda a, b, h: at(c[0] + x * a - z * b, c[1] + z * a + x * b, y + h)
    for b in (-.15, 0, .15): s.beam(P(-L / 2, b, .44), P(L / 2, b, .44), .12, .045, 'wood', lin('#7d5a42'), round_=.008)
    for a in (-L * .36, L * .36): s.beam(P(a, -.17, .39), P(a, .17, .39), .06, .06, 'steel', lin('#4b4742')); [s.beam(P(a, b, 0), P(a, b, .37), .055, .055, 'steel', lin('#4b4742')) for b in (-.14, .14)]
    if back:
        for h in (.66, .84): s.beam(P(-L / 2, .24, h), P(L / 2, .24, h), .035, .12, 'wood', lin('#7d5a42'), round_=.008)
        for a in (-L * .36, L * .36): s.beam(P(a, .17, .4), P(a, .26, .92), .05, .05, 'steel', lin('#4b4742'))

def deck(s, F, B, y, skirt, tint, n):
    """앞뒤 가장자리 사이의 나무 마루: 판은 길이를 따라간다"""
    m = 26 if s.q == 0 else 10 if s.q == 1 else 3; r = random.Random(3)
    for i in range(n):
        a0, a1, b0, b1 = along(F, i / n)[0], along(F, (i + 1) / n)[0], along(B, i / n)[0], along(B, (i + 1) / n)[0]
        for j in range(m):
            k0, k1 = j / m, (j + 1) / m; g = .05 / m * 26 / 26 if s.q == 0 else 0; mix = lambda p, q, k: (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); P = [mix(a0, b0, k0 + g * .4), mix(a1, b1, k0 + g * .4), mix(a1, b1, k1), mix(a0, b0, k1)]; c = mul(tint, r.uniform(.8, 1.14)); u = r.random() * 3
            L = math.dist(P[0], P[1]); s.poly([at(*p, y) for p in P], UP, 'plank_old', c, [(u, j * .37), (u + L / 3.6, j * .37), (u + L / 3.6, j * .37 + .12), (u, j * .37 + .12)])
        if s.q == 0: s.poly([at(*p, y - .03) for p in (a0, a1, b1, b0)], UP, 'plank_old', lin('#2c241d'))
        A, B_ = at(*a0), at(*a1); s.poly([at(*a0, -.3), at(*a1, -.3), at(*a1, y), at(*a0, y)], (B_ - A).cross(UP) * -1 if (B_ - A).cross(UP).dot(at(*b0) - A) > 0 else (B_ - A).cross(UP), 'plank_old', skirt)
    for k in (0, 1): a, b = along(F, k)[0], along(B, k)[0]; d = at(*along(F, .5)[0]) - at(*a); s.poly([at(*a, -.3), at(*b, -.3), at(*b, y), at(*a, y)], -d, 'plank_old', skirt)

def planter(s, c, d, L, W, tint, r):
    """나무 화분과 철쭉. 옆은 가로 널 세 장, 모서리에 각재"""
    x, z = d; P = lambda a, b, h: at(c[0] + x * a - z * b, c[1] + z * a + x * b, h); H = .56
    for sg in (-1, 1):
        for h in (.13, .29, .45): s.beam(P(-L / 2, sg * W / 2, h), P(L / 2, sg * W / 2, h), .045, .145, 'wood', mul(tint, r.uniform(.85, 1.1)), round_=.008); s.beam(P(sg * L / 2, -W / 2, h), P(sg * L / 2, W / 2, h), .045, .145, 'wood', mul(tint, r.uniform(.85, 1.1)), round_=.008)
        for a in (-L / 2, 0, L / 2): s.beam(P(a, sg * (W / 2 + .03), 0), P(a, sg * (W / 2 + .03), H), .09, .05, 'wood', mul(tint, .85), round_=.008)
    s.poly([P(a, b, .48) for a, b in ((-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2))], UP, 'plaster', lin('#4a3a2a')); k = max(2, round(L / .85))
    for i in range(k): a = -L / 2 + L * (i + .5) / k; h = r.uniform(.42, .6); s.bush(P(a, r.uniform(-.08, .08), .52), L / k * .72, h, W * .56, mul(LEAF, r.uniform(.85, 1.15)), math.atan2(-z, x))

def yard(s):
    """마당 서쪽의 나무와 쇠: 바퀴 턱, 화분, 마루, 난간, 걸상, 안내판, 스피커 기둥, 서쪽 소나무 자리의 떨기"""
    r = random.Random(77); BLACK, YEL = lin('#2b2b2b'), lin('#c9a02c')
    for i in range(17):                                                                   # 바퀴 멈춤 턱: 검은 고무에 노란 띠
        p, d, _ = along(LINE_W, (i + .5) / 17); a, b = at(p[0] - d[0] * .78, p[1] - d[1] * .78, .055), at(p[0] + d[0] * .78, p[1] + d[1] * .78, .055); s.beam(a, b, .15, .11, 'steel', BLACK, round_=.035)
        if s.q < 2:
            for k in (.2, .5, .8): m = a.lerp(b, k); t = (b - a).normalized() * .07; s.beam(m - t, m + t, .154, .113, 'steel', YEL if i % 5 == 1 else mul(YEL, .35), round_=.035, caps=False)
    for i, L in enumerate((2.2, 1.6, 2.1, 1.9, 2.0, 1.7, 2.0, 2.6, 2.4, 1.9, 1.9)):                    # 화분은 돌 걸상과 번갈아 놓인다
        k = .045 + i * .0955; p, d, _ = along(LINE_W, min(1, k)); q = (p[0] + d[1] * 2.1, p[1] - d[0] * 2.1); planter(s, q, d, L, .95, WARM if i in (7, 8) else WOOD, r)
    deck(s, DECK_F, DECK_B, .17, lin('#6b5443'), lin('#a58d7b'), 12 if s.q < 2 else 4)
    # 바위가 놓인 한 단 높은 마루
    deck(s, [(-23.4, 10.8), (-24.8, 1.6)], [(-31., 10.), (-32.2, 1.)], .34, lin('#5b4637'), lin('#9a8270'), 3)
    rail(s, [(-26.6, 30.6), (-29.6, 14), (-31.4, 6.5), (-34.9, -10.7), (-38.2, -23.4)], .15, 1.05, 2., 3, '#c4c8c2')
    for k in (.36, .52, .68, .85): p, d, _ = along(DECK_B, k); bench(s, (p[0] - d[1] * 1.2, p[1] + d[0] * 1.2), d, .17, 1.8, k > .6)
    # 큰길 쪽 검은 돌 안내판
    p = at(-32.6, -8.6, .17); d = V((.2, 0, .98)); s.beam(p + UP * .25 - d * .6, p + UP * .25 + d * .6, .3, .5, 'steel', lin('#4a4d4f'), round_=.02); s.beam(p + UP * .82 - d * .75, p + UP * .82 + d * .75, .09, .8, 'steel', lin('#33383a'), round_=.02)
    # 구름 꼴 종합안내판: 글은 넣지 않는다
    c, u = at(-33.4, -21.2, .17), V((.56, 0, .83)).normalized(); nn = u.cross(UP) * -1; nn = nn if nn.x > 0 else -nn
    for a, y, R in ((-.72, 1.72, .52), (0, 1.86, .62), (.74, 1.7, .5)): s.pipe([c + u * a + UP * y - nn * .09, c + u * a + UP * y + nn * .09], R, 'steel', lin('#c98f86'), sides=20 if s.q == 0 else 10, caps=True)
    s.beam(c - u * 1.25 + UP * .98, c + u * 1.25 + UP * .98, .2, 1.5, 'steel', lin('#c4c1ba'), round_=.05); s.beam(c - u * 1. + UP * 1.12 + nn * .11, c + u * 1. + UP * 1.12 + nn * .11, .02, 1., 'steel', lin('#e6e4df')); s.beam(c - u * 1. + UP * 1.55 + nn * .125, c + u * 1. + UP * 1.55 + nn * .125, .01, .14, 'steel', lin('#a03c38'))
    # 스피커 기둥과 전광판, 노란 함
    b = at(-20.6, 31.2, -.2); s.pipe([b, b + UP * 5.2], .055, 'steel', lin('#b4b8b8')); s.pipe([b + UP * 5.2, b + UP * 6.3], .012, 'steel', lin('#b4b8b8'))
    for i, y in enumerate((5.0, 4.55, 4.1)):
        for a in (0, math.pi) if i < 2 else (.4,): t = V((math.cos(a + 1.1), 0, math.sin(a + 1.1))); s.pipe([b + UP * y + t * .08, b + UP * y + t * .34, b + UP * y + t * .5], .05, 'steel', lin('#c3c6c4'), r1=.2, sides=14 if s.q == 0 else 8)
    t = V((.5, 0, .86)); s.beam(b + UP * 3.25 - t * .75, b + UP * 3.25 + t * .75, .14, .3, 'steel', lin('#2a2c2e'), round_=.02); s.beam(b + UP * 1.7 - t * .42 + V((.1, 0, 0)), b + UP * 1.7 + t * .42 + V((.1, 0, 0)), .22, .8, 'steel', lin('#c7b94e'), round_=.02)
    # 떨기 밭: 표지석 둘레, 서쪽 돌 둘레, 동쪽 솔숲 발치
    beds = [([(5., -19.3), (1.6, -18.6), (-1.2, -18.4), (-3.8, -19.3), (-5., -21.3)], .5, .75, 1.35), ([(-23.6, 13.), (-23., 16.4), (-23.3, 20.), (-22.7, 24.), (-22.6, 28.4)], .95, 1.0, 1.), ([(-25.6, 14.), (-25.8, 17.4)], .7, 1., 1.05), ([(-26.4, 23.4), (-25.4, 28.4)], .8, 1., 1.05), ([(-7.4, -24.4), (-10.6, -28.4), (-14.2, -33.4), (-18.4, -38.6), (-22.8, -44.2)], 1.15, 1.05, 1.5)]
    for P, h, W, step in beds:
        L = along(P, 0)[2]; n = max(2, round(L / step))
        for i in range(n): p, d, _ = along(P, (i + .5) / n); s.bush(at(p[0] + r.uniform(-.2, .2), p[1] + r.uniform(-.2, .2), .0), step * .78, h * r.uniform(.85, 1.3), W * r.uniform(.85, 1.15), mul(LEAF, r.uniform(.62, 1.05)), math.atan2(-d[1], d[0]))
    # 화단 턱
    for P in ([(6.6, -17.9), (1.6, -17.3), (-2.4, -17.6), (-4.8, -18.8), (-5.9, -20.6), (-6.1, -22.2), (-13.6, -32.6), (-22.6, -44.6)], [(-22.2, 12.4), (-21.6, 18), (-21.4, 23), (-21.7, 29.6)]):
        for a, b in zip(P, P[1:]):
            n = max(1, round(math.dist(a, b) / 1.)) if s.q == 0 else 1
            for i in range(n): m = lambda k: at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, .06); s.beam(m(i / n), m((i + 1) / n - (.006 if s.q == 0 else 0)), .16, .22, 'concrete', lin('#a8a49a'), round_=.02)
    # 표지석 옆 파란 둥근 표지와 작은 안내판 둘
    b = at(1.0, -18.7, 0); s.pipe([b, b + UP * 2.2], .028, 'steel', lin('#9da2a4')); f = V((-.93, 0, -.37)); s.pipe([b + UP * 1.98 + f * .03, b + UP * 1.98 + f * .045], .3, 'steel', lin('#1f5fae'), sides=24 if s.q == 0 else 10, caps=True)
    b = at(.5, -18.6, 0); u = V((-.2, 0, .98)); [s.beam(b + u * k, b + u * k + UP * 1.75, .09, .09, 'wood', lin('#4e3a30'), round_=.01) for k in (-.48, .48)]; s.beam(b - u * .44 + UP * 1.3, b + u * .44 + UP * 1.3, .05, .66, 'steel', lin('#2e2723'), round_=.01)

def hip(s, P, y0, y1, over, tint):
    """모임지붕. P 는 네 귀(E, N), 긴 변이 P0-P1. 기와골을 세워 만든다"""
    Q = [at(*p, y0) for p in P]; u = (Q[1] - Q[0]).normalized(); v = (Q[3] - Q[0]).normalized(); L, W = (Q[1] - Q[0]).length, (Q[3] - Q[0]).length; O = Q[0] - u * over - v * over; L += over * 2; W += over * 2; h = y1 - y0; X = lambda a, b, y: O + u * a + v * b + UP * y; inset = W / 2 * .86; A, B = X(inset, W / 2, h), X(L - inset, W / 2, h)
    faces = [((X(0, 0, 0), X(L, 0, 0), B, A), -v), ((X(L, W, 0), X(0, W, 0), A, B), v), ((X(0, W, 0), X(0, 0, 0), A, A), -u), ((X(L, 0, 0), X(L, W, 0), B, B), u)]
    for F, o in faces:
        n = (F[1] - F[0]).cross(F[2] - F[0]); n = n if n.y > 0 else -n; w = (F[1] - F[0]).length; e = (F[1] - F[0]).normalized(); up = (F[2] - F[0]); up = (up - e * up.dot(e)); H = up.length; up.normalize(); T = lambda p: (p - F[0]).dot(e) / 1.2
        s.poly([F[0], F[1], F[2], F[3]] if (F[2] - F[3]).length > .01 else [F[0], F[1], F[2]], n, 'giwa', tint, [((p - F[0]).dot(e) / 1.2, (p - F[0]).dot(up) / 1.2) for p in ([F[0], F[1], F[2], F[3]] if (F[2] - F[3]).length > .01 else [F[0], F[1], F[2]])])
        if s.q == 0:                                       # 기와골: 0.3m 마다 둥근 기와 줄
            m = int(w / .3); nn = n.normalized(); ls, rs = (F[3] - F[0]).dot(e), (F[2] - F[0]).dot(e)
            for i in range(1, m): x = w * i / m; k = min(1, x / ls if x < ls else 1, (w - x) / (w - rs) if x > rs else 1); s.pipe([F[0] + e * x + nn * .015, F[0] + e * x + up * H * k * .985 + nn * .015], .055, 'giwa', mul(tint, .92), sides=5)
        s.poly([F[0], F[1], F[1] - UP * .16, F[0] - UP * .16], o, 'plaster', lin('#3b3a3a'))
    s.poly([X(0, 0, -.16), X(L, 0, -.16), X(L, W, -.16), X(0, W, -.16)], -UP, 'wood', lin('#6b5544'))
    for a, b in ((A, B), (A, X(0, 0, 0)), (A, X(0, W, 0)), (B, X(L, 0, 0)), (B, X(L, W, 0))): s.pipe([a + UP * .06, b + UP * .08], .11, 'giwa', mul(tint, .8), sides=8 if s.q == 0 else 4, caps=True)

def rest(s):
    """휴게소. 앞과 왼쪽은 참고 자료, 지붕은 참고 자료에서 재고, 뒤쪽은 보이지 않아 벽만 두었다(어림)"""
    U, N_ = V((.77, 0, .638)), V((.638, 0, -.77)); O = at(-45.2, -52.4, 0); X = lambda a, b, y: O + U * a + N_ * b + UP * y; en = lambda a, b: (lambda p: (p.x, -p.z))(X(a, b, 0)); TILEC = lin('#4d5054'); WALL, POST = lin('#8f8578'), lin('#33302d')
    # a 는 앞면을 따라 남동쪽, b 는 앞마당 쪽이 +
    def body(a0, a1, b0, b1, h, col):
        for P, n in (((X(a0, b1, -.4), X(a1, b1, -.4), X(a1, b1, h), X(a0, b1, h)), N_), ((X(a1, b0, -.4), X(a0, b0, -.4), X(a0, b0, h), X(a1, b0, h)), -N_), ((X(a0, b0, -.4), X(a0, b1, -.4), X(a0, b1, h), X(a0, b0, h)), -U), ((X(a1, b1, -.4), X(a1, b0, -.4), X(a1, b0, h), X(a1, b1, h)), U)): s.poly(P, n, 'plaster', col)
    body(0, 16, -11.5, 0, 3.6, WALL); body(-8.5, 0, -9.5, -1.5, 3.6, mul(WALL, .95))
    hip(s, [en(0, 0), en(16, 0), en(16, -11.5), en(0, -11.5)], 3.6, 6.5, .9, TILEC); hip(s, [en(-8.5, -1.5), en(1, -1.5), en(1, -9.5), en(-8.5, -9.5)], 3.6, 6.0, .8, mul(TILEC, .95))
    s.poly([X(2, .2, 3.6), X(14.5, .2, 3.6), X(14.5, .2, 4.5), X(2, .2, 4.5)], N_, 'plaster', lin('#bdb9b0')); s.poly([X(2, .2, 4.5), X(14.5, .2, 4.5), X(14.5, -1.4, 4.6), X(2, -1.4, 4.6)], UP, 'giwa', TILEC)
    # 앞면 유리문과 어두운 안쪽
    for i in range(7):
        a = .8 + i * 2.1
        s.poly([X(a, .03, .1), X(a + 1.95, .03, .1), X(a + 1.95, .03, 2.5), X(a, .03, 2.5)], N_, 'glass', lin('#46504e'), [(0, 0), (1, 0), (1, 1), (0, 1)])
        for x in (a, a + .97, a + 1.95): s.beam(X(x, .05, .05), X(x, .05, 2.55), .06, .06, 'steel', lin('#77726a'))
        for y in (.1, .95, 2.5): s.beam(X(a, .05, y), X(a + 1.95, .05, y), .06, .06, 'steel', lin('#77726a'))
    # 앞 차양: 쇠 기둥과 보, 골진 반투명 판, 줄 전구
    A0, A1, BF, H0, H1 = -2.6, 17.2, 6.6, 3.35, 2.85; n = 9
    for i in range(n + 1):
        a = A0 + (A1 - A0) * i / n
        if i % 1 == 0: s.beam(X(a, BF, -.1), X(a, BF, H1), .09, .09, 'steel', POST, round_=.01)
        s.beam(X(a, .1, H0 - .06), X(a, BF + .5, H1 - .1), .06, .12, 'steel', POST)
        if i < n:
            b = A0 + (A1 - A0) * (i + 1) / n; q = 5 if s.q == 0 else 1
            for j in range(q): x0, x1 = a + (b - a) * j / q, a + (b - a) * (j + 1) / q; c = mul(lin('#9d9a8f'), 1 - .12 * (j % 2)); P = [X(x0, .1, H0), X(x1, .1, H0), X(x1, BF + .6, H1), X(x0, BF + .6, H1)]; s.poly(P, UP, 'wave', c); s.poly([p - UP * .02 for p in P], -UP, 'wave', mul(c, .62))
    for y, b in ((H1 - .02, BF), (H1 + .24, BF * .5)): s.beam(X(A0, b, y - .02), X(A1, b, y - .02), .08, .1, 'steel', POST)
    s.beam(X(4.6, BF + .07, 3.15), X(10.4, BF + .07, 3.15), .08, .52, 'steel', lin('#2d2a28'), round_=.02)                                                     # 간판 자리. 상호는 만들지 않는다
    if s.q < 2:
        m = 34
        for i in range(m): p = X(A0 + (A1 - A0) * (i + .5) / m, BF + .3, H1 - .3 - .05 * math.sin(i * 1.9) ** 2); s.pipe([p + UP * .07, p, p - UP * .06], .02, 'steel', (2.6, 2.3, 1.7), sides=6, r1=.035)
    # 왼쪽 마당가 덧지붕
    for a, b in ((16.4, 7.4), (21.8, 7.4), (16.4, 11.6), (21.8, 11.6)): s.beam(X(a, b, -.1), X(a, b, 2.7 if b < 9 else 2.45), .09, .09, 'steel', lin('#6f675c'))
    s.poly([X(16., 7., 2.8), X(22.2, 7., 2.8), X(22.2, 12.2, 2.5), X(16., 12.2, 2.5)], UP, 'wave', lin('#a39f92')); s.poly([X(16., 7., 2.77), X(22.2, 7., 2.77), X(22.2, 12.2, 2.47), X(16., 12.2, 2.47)], -UP, 'wave', lin('#6a675e'))
    # 뒤쪽 참고 자료의 푸른 지붕과 콘크리트 옥상
    s.slab([en(1, -11.5), en(12, -11.5), en(12, -14.5), en(1, -14.5)], -.4, 2.7, 'plaster', WALL, top=lin('#6fa6cf')); s.slab([en(-7, -9.5), en(-1, -9.5), en(-1, -14), en(-7, -14)], -.4, 2.9, 'plaster', WALL, top=lin('#a59c8c'))
    r = random.Random(4)
    for i in range(6): p = X(18.2 - i * .75, 5.2 + i * .9, .0); s.pipe([p, p + UP * .32], .17, 'steel', lin('#4c4640'), r1=.23, sides=12 if s.q == 0 else 6); s.bush(p + UP * .3, .3, .3, .3, mul(LEAF, r.uniform(.7, 1)))       # 마당가 화분

def shelter(s):
    """부스 옆 쉼터: 붉은 갈색 골기와 지붕, 짙은 쇠기둥, 자전거 거치대"""
    P = [(-35.4, -29.8), (-37.0, -38.0), (-40.1, -37.3), (-38.7, -29.2)]; Q = [at(*p) for p in P]; u, v = (Q[1] - Q[0]).normalized(), (Q[3] - Q[0]).normalized(); L, W = (Q[1] - Q[0]).length, 3.2; X = lambda a, b, y: Q[0] + u * a + v * b + UP * y; DK, RF = lin('#3d3733'), lin('#7c4238')
    for a in (.5, L / 2, L - .5):
        for b in (.45, W - .45): s.beam(X(a, b, -.1), X(a, b, 2.5), .13, .13, 'steel', DK, round_=.015)
        s.beam(X(a, .2, 2.5), X(a, W - .2, 2.5), .1, .16, 'steel', DK)
    for b in (.45, W - .45): s.beam(X(.1, b, 2.56), X(L - .1, b, 2.56), .1, .14, 'steel', DK)
    ins = 1.1; A, B = X(ins, W / 2, 3.42), X(L - ins, W / 2, 3.42); E = [X(-.3, -.35, 2.66), X(L + .3, -.35, 2.66), X(L + .3, W + .35, 2.66), X(-.3, W + .35, 2.66)]
    for F, o in (((E[0], E[1], B, A), -v), ((E[2], E[3], A, B), v), ((E[3], E[0], A), -u), ((E[1], E[2], B), u)):
        n = (F[1] - F[0]).cross(F[2] - F[0]); n = n if n.y > 0 else -n; e = (F[1] - F[0]).normalized(); up = n.normalized().cross(e); up = up if up.y > 0 else -up; s.poly(F, n, 'wave', RF, [((p - F[0]).dot(e) / 1.04, (p - F[0]).dot(up) / 1.8) for p in F]); s.poly([F[0], F[1], F[1] - UP * .14, F[0] - UP * .14], o, 'steel', mul(RF, .7))
    s.poly([p - UP * .1 for p in E], -UP, 'wood', lin('#7a6552'))
    for a, b in ((A, B), *((q, w) for q, w in ((A, E[0]), (A, E[3]), (B, E[1]), (B, E[2])))): s.pipe([a + UP * .03, b + UP * .03], .06, 'steel', mul(RF, .8), sides=6, caps=True)
    c = X(L / 2, W / 2, 0); d = (u.x, -u.z)
    for k in (-2.2, 2.2): p = X(L / 2 + k, W - .9, 0); bench(s, (p.x, -p.z), d, 0, 1.8, True)
    n = 9 if s.q < 2 else 4                                              # 쉼터 앞 자전거 거치대
    for i in range(n): p = X(.4 - i * .5 * 9 / n, -.2, 0); s.pipe([p + v * .55 * math.cos(t) + UP * (.42 + .42 * math.sin(t)) for t in [math.pi * (k / 8 * 1.3 - .15) for k in range(9)]], .02, 'steel', lin('#aab0b1'), sides=6 if s.q == 0 else 4)
    b = X(-.6, .2, 0); s.beam(b, b + UP * 2.4, .07, .07, 'steel', DK); s.beam(b + UP * 2.1 - v * .1, b + UP * 2.1 + v * 1.6, .06, .4, 'steel', lin('#77726c'), round_=.01)

def booth(s, font):
    """빨간 인증센터 부스: 둥근 지붕, 붉은 판 두 쪽의 앞면, 유리 옆면(참고 자료 2024-09). 폭과 높이는 옆 쉼터에 견준 어림"""
    c = at(-39.2, -42.2, .0); f = V((math.sin(math.radians(52)), 0, -math.cos(math.radians(52)))); r = V((-f.z, 0, f.x)) * -1; r = f.cross(UP) * -1; X = lambda a, b, y: c + r * a + f * b + UP * y; RED, EDGE = lin('#a8262b'), lin('#b9a49a'); W, D, H = .72, .55, 2.05
    s.beam(X(-W - .05, 0, .04), X(W + .05, 0, .04), D * 2 + .12, .12, 'concrete', lin('#8f8c86'), round_=.02)
    for a in (-W, W):
        for b in (-D, D): s.beam(X(a, b, .08), X(a, b, H), .07, .07, 'steel', EDGE, round_=.012)
    for a0, a1 in ((-W + .04, -.02), (.02, W - .04)):                                 # 앞면의 붉은 판 두 쪽(왼쪽이 문)
        s.beam(X((a0 + a1) / 2, D - .01, .12), X((a0 + a1) / 2, D - .01, H - .02), a1 - a0, .045, 'steel', RED, round_=.01, up=f)
        if s.q == 0:
            for y in (.18, 1.0): s.beam(X((a0 + a1) / 2, D + .018, y + .04), X((a0 + a1) / 2, D + .018, y + .72 if y < .9 else H - .5), a1 - a0 - .12, .01, 'steel', mul(RED, .86), round_=.004, up=f)
    s.beam(X(0, D + .01, .1), X(0, D + .01, H), .035, .05, 'steel', EDGE); s.beam(X(-.09, D + .05, .98), X(-.09, D + .05, 1.2), .025, .03, 'steel', lin('#c9ccce'), round_=.006)
    s.poly([X(-W + .04, -D, .12), X(W - .04, -D, .12), X(W - .04, -D, H), X(-W + .04, -D, H)], -f, 'steel', RED)
    for k in (-1, 1):                                                              # 옆면: 아래는 붉은 판, 위는 유리
        s.poly([X(k * W, -D, .12), X(k * W, D, .12), X(k * W, D, .75), X(k * W, -D, .75)], r * k, 'steel', RED); s.poly([X(k * W, -D, .75), X(k * W, D, .75), X(k * W, D, H), X(k * W, -D, H)], r * k, 'glass', lin('#7f9298'), [(0, 0), (1, 0), (1, 1), (0, 1)])
        for y in (.75, 1.4, H - .02): s.beam(X(k * W, -D, y), X(k * W, D, y), .06, .05, 'steel', EDGE)
    m = 14 if s.q == 0 else 6; arc = [math.pi * i / m for i in range(m + 1)]; roof = lambda b, q: [X(-(W + .12) * math.cos(t) * q, b, H + .30 * math.sin(t) * q) for t in arc]
    s.grid([roof(-D - .1, 1), roof(D + .16, 1)], 'steel', RED, lambda i, j: (i, j * .1), flip=True)
    for b, n in ((-D - .1, -f), (D + .16, f)): s.poly(roof(b, 1), n, 'steel', mul(RED, .8)); s.pipe(roof(b, 1), .022, 'steel', EDGE, sides=6)
    s.pipe([X(0, -D - .1, H + .3), X(0, D + .16, H + .3)], .018, 'steel', EDGE, sides=6)
    s.beam(X(-W + .06, D + .045, 1.76), X(-.06, D + .045, 1.76), .02, .34, 'steel', lin('#e9e7e2'), round_=.004)                             # 흰 이름판(실제 글은 사진에서 읽히지 않는다)
    s.text('이화령', font, .15, lambda u, v: X(-W / 2 + u * 1, D + .062, 1.83 + v), lin('#1f3a6e'), 'steel', gap=.15); s.text('인증센터', font, .115, lambda u, v: X(-W / 2 + u * 1, D + .062, 1.67 + v), lin('#a8262b'), 'steel', gap=.118)
    b = X(1.25, -.2, 0); s.pipe([b, b + UP * 3.0], .045, 'steel', lin('#8b9290')); s.beam(b + UP * 2.98 - r * .4, b + UP * 3.12 + r * .4, .55, .04, 'steel', lin('#252d3a'), round_=.01); s.beam(b + UP * 2.45 - r * .16 + f * .1, b + UP * 2.45 + r * .16 + f * .1, .2, .34, 'steel', lin('#c8ccc9'), round_=.02); s.beam(b + UP * 1.35 - r * .14 + f * .1, b + UP * 1.35 + r * .14 + f * .1, .14, .36, 'steel', lin('#c8ccc9'), round_=.02)

def east(s, font):
    """문경 쪽 길가: 정자, 사진틀, 돌담 꼴 안내판, 흰 울타리, 전봇대와 등, 뒤쪽 나무 마루"""
    Y = .55; DK, WD = lin('#4a3a30'), lin('#7b5c46'); r = random.Random(9)
    # 살을 댄 네모 그늘막: 북쪽 끝 (75.5, -27.6), 남쪽 끝 (76.6, -31.4). 참고 자료 두 자리에서 잰 자리
    O = at(75.5, -27.6, Y); u, v = V((.278, 0, .961)), V((.961, 0, -.278)); X = lambda a, b, y: O + u * a + v * b + UP * y; ST_ = lin('#c3c3bd'); BR = lin('#5d4638'); H_ = 2.35
    for a in (0, 1.15, 2.3, 3.95):
        for b in (0, 1.2): s.beam(X(a, b, -.1), X(a, b, H_), .085, .085, 'steel', ST_, round_=.008)
    def lattice(p, q):                                                                      # 어금니처럼 엇갈린 나무살 판
        s.beam(p + UP * .12, q + UP * .12, .05, .05, 'steel', ST_); s.beam(p + UP * (H_ - .1), q + UP * (H_ - .1), .05, .05, 'steel', ST_); m = (p + q) / 2; s.beam(m + UP * .1, m + UP * (H_ - .1), .04, .05, 'steel', ST_)
        for a, b in ((p, m), (m, q)):
            for i in range(9 if s.q == 0 else 4 if s.q == 1 else 0): y = .2 + i * (.225 if s.q == 0 else .5); s.beam(a + UP * y, b + UP * (y + .26 * (1 if a is p else -1) + (0 if a is p else .26)),   .03, .1 if s.q == 0 else .14, 'wood', BR)
    lattice(X(1.15, 0, 0), X(2.3, 0, 0)); lattice(X(3.95, .0, 0), X(3.95, 1.2, 0)); lattice(X(0, 0, 0), X(0, 1.2, 0)); lattice(X(0, 1.2, 0), X(1.15, 1.2, 0))
    s.beam(X(-.35, .6, H_ + .07), X(4.35, .6, H_ + .07), 2.1, .09, 'wood', lin('#6b5347'), round_=.015); s.beam(X(-.3, .6, H_), X(4.3, .6, H_), 1.9, .05, 'steel', ST_)
    for a in (.55, 3.1): s.beam(X(a - .5, .75, .43), X(a + .5, .75, .43), .4, .05, 'wood', WD, round_=.01); [s.beam(X(a + k, .75, 0), X(a + k, .75, .41), .05, .3, 'steel', lin('#55504a')) for k in (-.4, .4)]
    # 네모 사진틀: 밝은 틀이 뚫리고 남쪽 끝은 검은 글판(글은 비움), 아래는 검은 받침
    c = at(77.5, -35.9, Y); u = V((.103, 0, .995)); n = V((-.995, 0, .103)); X = lambda a, y, d=0: c + u * a + UP * y + n * d; W_ = lin('#cfceca')
    s.beam(X(-.05, .06), X(2.95, .06), .62, .12, 'concrete', lin('#8f8f8a'), round_=.02); s.beam(X(0, .33), X(2.25, .33), .42, .42, 'concrete', lin('#2b2c2e'), round_=.015)
    for y in (.64, 2.1): s.beam(X(0, y), X(2.25, y), .3, .16, 'steel', W_, round_=.01)
    for a in (.08, 2.17): s.beam(X(a, .56), X(a, 2.18), .3, .16, 'steel', W_, round_=.01, up=n)
    s.beam(X(2.26, 1.15), X(2.9, 1.15), .34, 2.06, 'concrete', lin('#3a3a3b'), round_=.015)
    # 옆이 비스듬한 잿빛 비: 서쪽 면이 넓다
    c = at(82.1, -33.4, Y); s.beam(c + V((.1, .1, -.15)), c + V((.35, .1, 2.2)), .85, .24, 'concrete', lin('#a9a9a4'), round_=.02)
    s.beam(c + V((.12, .85, 0)), c + V((.33, .85, 2.02)), .34, 1.3, 'concrete', lin('#7e8182'), round_=.02, up=V((.22, .97, 0)))
    # 파란 경사 안내대, 등받이 없는 걸상, 자연석 몇
    b = at(82.6, -24.2, Y); [s.pipe([b + V((0, 0, k)), b + V((0, .75, k))], .03, 'steel', lin('#4a4c4e')) for k in (-.4, .4)]; s.beam(b + V((0, .85, -.55)), b + V((0, .85, .55)), .04, .55, 'steel', lin('#6e9fc4'), round_=.01, up=V((.5, .86, 0)))
    for e, n_ in ((75.9, -23.4), (76.7, -25.1), (77.6, -26.6)): b = at(e, n_, Y); d = V((.42, 0, .91)); s.beam(b - d * .75 + UP * .4, b + d * .75 + UP * .4, .4, .09, 'concrete', lin('#a5a49e'), round_=.015); [s.beam(b + d * k, b + d * k + UP * .37, .3, .16, 'concrete', lin('#8f8e88')) for k in (-.5, .5)]
    # 돌담 꼴 안내판: 가운데 아치가 뚫리고 위에 작은 기와
    c = at(78.55, -42.6, Y); u = V((.1, 0, .995)); n = V((-.995, 0, .1)); ST = lin('#746a68'); X = lambda a, y, d=0: c + u * a + UP * y * 1.25 + n * d
    for a, b in ((-2.4, -.75), (.75, 2.4)): s.beam(X((a + b) / 2, -.2), X((a + b) / 2, 1.75), b - a, .5, 'concrete', ST, round_=.03, up=n)
    A = [math.pi * i / 10 for i in range(11)]
    for d in (-.25, .25): 
        for i in range(10): p = [(-.75 * math.cos(A[i]), 1. + .62 * math.sin(A[i])), (-.75 * math.cos(A[i + 1]), 1. + .62 * math.sin(A[i + 1]))]; s.poly([X(*p[0], d), X(*p[1], d), X(p[1][0], 1.75, d), X(p[0][0], 1.75, d)], n * (1 if d > 0 else -1), 'concrete', ST)
    s.grid([[X(-.75 * math.cos(t), 1. + .62 * math.sin(t), d) for t in A] for d in (-.25, .25)], 'concrete', mul(ST, .8), lambda i, j: (i * .2, j * .1)); s.beam(X(-2.45, 1.8), X(2.45, 1.8), .58, .1, 'concrete', mul(ST, .85), round_=.02)
    for a, w, col in ((-1.6, 1.15, '#cfcdc6'), (1.6, 1.0, '#6f98b4')): s.beam(X(a - w / 2, 1.05, .27), X(a + w / 2, 1.05, .27), .03, 1.2, 'steel', lin(col), round_=.01)
    for a in (-1.15, 1.15): s.beam(X(a, 1.8), X(a, 2.5), .34, .34, 'wood', lin('#3a302c')); s.beam(X(a, 2.02), X(a, 2.08), .36, .36, 'wood', lin('#8d3a30'))
    for k in (-1, 1): s.poly([X(-1.7, 2.55, k * .62), X(1.7, 2.55, k * .62), X(1.5, 2.95, 0), X(-1.5, 2.95, 0)], UP + n * k, 'giwa', lin('#4d5054')); s.poly([X(-1.7, 2.53, k * .62), X(1.7, 2.53, k * .62), X(1.7, 2.53, 0), X(-1.7, 2.53, 0)], -UP, 'wood', DK)
    s.pipe([X(-1.6, 2.98), X(1.6, 2.98)], .09, 'giwa', lin('#3f4246'), sides=8, caps=True)
    if s.q == 0:
        for k in (-1, 1):
            for i in range(11): a = -1.6 + i * .32; s.pipe([X(a, 2.57, k * .62), X(a * .92, 2.94, k * .03)], .045, 'giwa', lin('#474a4e'), sides=5)
    # 흰 울타리와 나무 마루(참고 자료의 갈색 자리)
    F = [(79.4, -20.), (78.6, -31.), (79.6, -38.), (81.6, -46.4)]; B = [(80.8, -10.6), (81.4, -22.2), (85.4, -34.6), (85.2, -46.6)]; deck(s, F, B, Y + .12, lin('#5b4c42'), lin('#877a70'), 9 if s.q < 2 else 3)
    DROP = [(0, Y), (50, Y), (58, .32), (66, .1), (72, -.2)]; P = [(85.9, -38.5), (86.4, -47), (88., -58), (91.6, -72)]; D = along(P, 0)[2]; m = round(D / .16) if s.q == 0 else round(D / .5) if s.q == 1 else round(D / 2)
    for i in range(m): p = along(P, i / m)[0]; g_ = pw(DROP, -p[1]); s.beam(at(*p, g_ - .15), at(*p, g_ + 1.15), .06 if s.q == 0 else .16 if s.q == 1 else .5, .02, 'steel', lin('#a3aca8'), caps=s.q == 0)
    k = 40 if s.q < 2 else 12
    for i in range(k):
        a, b = along(P, i / k)[0], along(P, (i + 1) / k)[0]
        for y in (.3, .98): s.beam(at(*a, pw(DROP, -a[1]) + y), at(*b, pw(DROP, -b[1]) + y), .035, .05, 'steel', lin('#98a19d'), caps=False)
    for i, (e, n_) in enumerate(((82.6, -43.5), (84.2, -39.5))): bench(s, (e, n_), (.2, -.98), Y + .12, 1.8, True)
    # 전봇대: 밑동에 노랑과 검정, 그 옆 단속 표지 기둥
    b = at(80.4, -51.2, 0); s.pipe([b, b + UP * 5, b + UP * 8.6], .17, 'concrete', lin('#8b8982'), r1=.11, sides=14 if s.q == 0 else 6)
    for i in range(5): s.pipe([b + UP * (.75 + i * .26), b + UP * (1.01 + i * .26)], .176, 'steel', lin('#d6a71e') if i % 2 == 0 else lin('#232323'), sides=14 if s.q == 0 else 6)
    for y, w in ((8.2, .75), (7.6, .45)): s.beam(b + UP * y - V((w, 0, .4 * w)), b + UP * y + V((w, 0, .4 * w)), .08, .08, 'steel', lin('#7d8282')); [s.pipe([b + UP * (y + .04) + V((w * k, 0, .4 * w * k)), b + UP * (y + .22) + V((w * k, 0, .4 * w * k))], .045, 'steel', lin('#c9ccc8'), sides=6) for k in (-.9, .9)]
    b = at(79.4, -47.8, 0); s.pipe([b, b + UP * 5.5], .07, 'steel', lin('#7e8686')); s.beam(b + UP * 5.3, b + UP * 5.3 + V((-1.6, 0, .1)), .06, .06, 'steel', lin('#7e8686')); s.beam(b + V((-1.6, 5.2, .1)), b + V((-.9, 5.2, .06)), .04, .26, 'steel', lin('#d9a92a')); s.beam(b + UP * .02, b + UP * .2, .4, .4, 'concrete', lin('#a6a39a'))
    # 파란 둥근 길 표지 두 장
    b = at(70.6, -32.5, .35); s.pipe([b, b + UP * 2.6], .03, 'steel', lin('#c9ccca')); g = V((0, 0, 1)); BL = lin('#1f67b4')
    s.pipe([b + UP * 2.33 + g * .03, b + UP * 2.33 + g * .05], .27, 'steel', BL, sides=20 if s.q == 0 else 8, caps=True); s.beam(b + UP * 1.98 + V((-.3, 0, .04)), b + UP * 1.98 + V((.3, 0, .04)), .02, .12, 'steel', lin('#dcdcd6')); q = lambda x, y: b + V((x, y, .045)); s.poly([q(-.3, 1.5), q(.3, 1.5), q(.06, 1.9), q(-.06, 1.9)], g, 'steel', BL); s.poly([q(-.3, 1.5), q(-.06, 1.9), q(.06, 1.9), q(.3, 1.5)], -g, 'steel', lin('#8b9092'))
    # 토막 통나무를 박은 오른쪽 화단 턱(남서쪽)
    f, L = line([(69.6, -57.6), (71.4, -63), (72.7, -70), (74.6, -78), (77.6, -87)]); m = int(L / .27) if s.q == 0 else int(L / .6) if s.q == 1 else int(L / 1.8)
    for i in range(m): p, g = f(L * (i + .5) / m); h = r.uniform(.42, .72); b = at(p.x - .55, p.y, .5 - max(0, i / m - .3) * 1.6); s.pipe([b, b + UP * h], .1 if s.q == 0 else .2 if s.q == 1 else .5, 'wood', mul(lin('#6d5a47'), r.uniform(.7, 1.1)), sides=9 if s.q == 0 else 5); s.poly([b + UP * h + V((math.cos(t), 0, math.sin(t))) * .1 for t in [k * math.tau / 7 for k in range(7)]], UP, 'wood', lin('#8a765e'))
    for i in range(16): e, n_ = r.uniform(80.5, 83), r.uniform(-60, -51); s.bush(at(e, n_, .2), .6, .5, .6, mul(LEAF, r.uniform(.6, .95)))

def green(s):
    # 막돌 축대를 덮은 풀: 발치, 허리, 윗선에 무더기로 나서 돌을 절반쯤 가린다. 넓은 잎 덩굴과 가는 풀
    r0 = random.Random(5); f, L = line(RUB); hi = lambda u: pw([(0, 1.85), (3.5, 1.5), (9, 1.25), (L, .8)], u); n = (150, 70, 26)[s.q]
    for i in range(n):
        u = L * (i + r0.random()) / n; p, g = f(u); lev = r0.choice((0, 0, .34, .4, .46, .72, 1, 1, 1)) if noise.noise(V((u * .55, 3.3, 0))) > -.28 else r0.choice((0, 1)); y = .1 + (hi(u) - .1) * max(0, min(1.04, lev + r0.uniform(-.07, .07))); o = .14 if lev == 0 else .09
        s.bush(at(p.x - g.y * o + .12 * y, p.y + g.x * o + .06 * y, y - .12), r0.uniform(.25, .6), r0.uniform(.14, .3) * (1.3 if lev in (0, 1) else 1), r0.uniform(.1, .2), mul(LEAF, r0.uniform(.5, 1.15)), math.atan2(-g.y, g.x), core=False, leaf=r0.choice((.05, .065, .09)), n=(120, 40, 12)[s.q])
    for y in (0, .4, 1): s.tufts([(lambda p, h: at(p[0].x + .12 * h - .06, p[0].y + .06 * h, h))(f(L * i / 10), .08 + (hi(L * i / 10) - .1) * y) for i in range(11)], .1, .26, lin('#6d7c36'), 1)

def brow(s, edges):
    """벽 위로 늘어진 풀. 그 뒤의 나무와 떨기는 core/ihwa-ground.ts 의 woods 가 심는다"""
    for E in edges: s.tufts(E, .22, .42, lin('#6d7c36'), 2)

def deep(s):
    """터널 속은 어귀에서 멀수록 하늘빛이 덜 든다"""
    for i, p in enumerate(s.p): d = V((p.x - C0[0], 0, -p.z - C0[1])); t = d.x * AX[0] + d.z * AX[1]; k = min(max(t, 0), max(LEN - t, 0)); s.l[i][1] *= .2 + .8 * math.exp(-k / 5.5)
    return s

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); font, serif = bpy.data.fonts.load(args[1]), bpy.data.fonts.load(args[2]); parts = {}
    wl = lambda k: .1 + .55 * (1 - k)
    for q in (0, 1, 2):
        E = []; a = G(q, True); portal(a, 0, WEST, 3, .55, font); E.append([tun(0, l, TOP) for l in (-OUT, -4, 0, 4, OUT)][::-1])
        E.append(wing(a, [(18.35, -4.85), (12.6, .6), (8.2, 4.8), (3.6, 9.0)], [(0, 10.9), (.33, 7.9), (.66, 5.0), (1, 2.05)], WEST, 11, wl, -1 * -1, .5))
        E.append(wing(a, [(11.45, -20.95), (7.4, -20.5), (3.6, -20.2), (.2, -20.6), (-2.6, -21.9), (-4.6, -24.4)], [(0, 11.), (.25, 9.0), (.5, 6.9), (.62, 6.5), (1, 6.3)], WEST, 12, lambda k: .1 + .4 * (1 - k), -1, .8)); parts[f's-west_{q}'] = a.done(2.5)
        b = G(q, True); portal(b, 1, EAST, 4, .35, font); E.append([tun(LEN, l, TOP) for l in (-OUT, -4, 0, 4, OUT)])
        E.append(wing(b, [(55.6, -39.85), (59.4, -43.4), (63.5, -48.4), (66.8, -53.4), (69., -57.4)], [(0, 11.), (.25, 8.0), (.5, 5.4), (.75, 3.4), (1, 1.5)], EAST, 13, lambda k: .85 - .35 * k, 1, .45)); E.append(wing(b, [(62.45, -23.75), (63.2, -21.7), (63., -19.6), (61.6, -17.8)], [(0, 11.2), (1, 10.4)], EAST, 14, lambda k: .6, -1, .35)); parts[f's-east_{q}'] = b.done(2.5)
        c = G(q, True); lining(c); parts[f's-lining_{q}'] = deep(c.done(5, 20)); d = G(q, True); yardstone(d, font, serif); parts[f's-yard_{q}'] = d.done(1.5); e = G(q, True); E.append(retaining(e)); rubble(e); parts[f's-retain_{q}'] = e.done(2)
        for name, fn in (('inside', inside), ('yard', yard), ('rest', rest), ('shelter', lambda s: (shelter(s), booth(s, font))), ('east', lambda s: east(s, font)), ('green', lambda s: brow(s, E)), ('bank', green)): 
            g = G(q); g.leaf = G(q); fn(g)
            if g.f: parts[f'k-{name}_{q}'] = deep(g.done(3)) if name == 'inside' else g.done(3)
            if g.leaf.f: parts[f'l-{name}_{q}'] = g.leaf
    write(parts, args[0])
