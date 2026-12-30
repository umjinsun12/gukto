"""아라 견본 구간의 길가 부품 만들기 (Blender 5.3):
blender -b --factory-startup -t 4 -P scripts/assets/ara_parts.py -- <public/models/ara-parts.glb> <작업 폴더> [fence]
순서: ara_tex.py(재질) → 이 파일(모델과 잎 그림) → ara_tex.py <작업 폴더>/leaves.png(잎 그림 묶기) → node scripts/assets/pack_glb.mjs <public/models/ara-parts.glb>(값은 그대로 두고 묶기)

치수는 참고 자료 23~25(2015-07)에서 쟀다. 초점거리 465px, 눈높이 1.85m, 차로 3m 를 기준으로 한 값이라 1할쯤 틀릴 수 있다.
  난간: 기둥 간격 1.8m, 기둥 0.11m 각, 턱 위 1.13m, 가로대 4줄(폭 0.09m)이 길 쪽 면에 붙음. 턱 폭 0.30m 는 어림
  가로등: 전체 5.3m, 팔 1.2m. 기둥 굵기 0.16m, 버팀목: 묶은 높이 1.4m, 굵기 0.06m, 벌어진 반지름 0.75m(잔디밭 1.25m, 참고 자료 48·49 는 1.8m 에 묶은 높이 1.95m)
  둥근 표지 지름 0.6m 가운데 높이 2.2m, 네모 판 0.5×0.85m 가운데 높이 2.44m
좌표는 게임과 같이 x 오른쪽, y 위, z 앞으로 적고 내보낼 때 Blender 축으로 바꾼다. 정점 색: R 그늘(AO), G 색 차이, B 흔들림"""
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
out, work, *ONLY = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
os.makedirs(work, exist_ok=True); TAU = math.tau
B = lambda p: (p[0], -p[2], p[1])
UP = V((0, 1, 0))


class Geo:
    def __init__(s): s.p, s.n, s.t, s.c, s.f = [], [], [], [], []
    def v(s, p, n, uv, c=(1, .5, 0)): s.p.append(V(p)); s.n.append(V(n).normalized()); s.t.append(uv); s.c.append(c); return len(s.p) - 1
    def quad(s, P, n, UV, c=(1, .5, 0)):
        i = [s.v(p, n, t, c) for p, t in zip(P, UV)]; a = (P[1] - P[0]).cross(P[2] - P[0])
        s.f.append(tuple(i) if a.dot(V(n)) >= 0 else tuple(reversed(i)))
    def add(s, o): b = len(s.p); s.p += o.p; s.n += o.n; s.t += o.t; s.c += o.c; s.f += [tuple(b + i for i in f) for f in o.f]
    def ao(s, dist=.35, ground=True, low=.28):
        """정점마다 반구로 광선을 쏘아 가려진 만큼 어둡게 한다"""
        P = [tuple(p) for p in s.p]; F = list(s.f)
        if ground: b = len(P); P += [(-9, 0, -9), (9, 0, -9), (9, 0, 9), (-9, 0, 9)]; F.append((b, b + 1, b + 2, b + 3))
        T = BVHTree.FromPolygons(P, F); r = random.Random(5); D = [V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(72)]
        for i, (p, n) in enumerate(zip(s.p, s.n)):
            hit = w = 0
            for d in D:
                k = d.dot(n)
                if k < 0: d, k = -d, -k
                h = T.ray_cast(p + n * .004, d, dist); w += k
                if h[0] is not None: hit += k * (1 - h[3] / dist) ** .5
            s.c[i] = (max(low, 1 - hit / w), *s.c[i][1:])
        return s
    def save(s, name):
        m = bpy.data.meshes.new(name); m.from_pydata([B(p) for p in s.p], [], s.f); m.update(); u = m.uv_layers.new(name='uv')
        for l in m.loops: u.data[l.index].uv = s.t[l.vertex_index]
        a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c in s.c for x in (*c, 1)]); m.color_attributes.active_color = a
        for q in m.polygons: q.use_smooth = True
        m.normals_split_custom_set_from_vertices([B(n) for n in s.n]); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
        print('PART', name, 'tris', sum(len(f) - 2 for f in s.f), 'verts', len(s.p)); return o


# ---------------------------------------------------------------- 난간·가로등·버팀목·표지
KH = 1536
ROW = {'rail0': (0, 96), 'rail1': (96, 96), 'rail2': (192, 96), 'rail3': (288, 96), 'post0': (384, 96), 'post1': (480, 96), 'kerb': (576, 224), 'brown': (800, 96), 'zinc': (896, 64), 'black': (960, 64), 'pole': (1024, 64), 'rope': (1088, 64)}
def uv(row, u, v): y, h = ROW[row]; return (u, 1 - (y + 3 + (h - 6) * (1 - v)) / KH)

def bar(g, path, w, h, row, bevel=.006, caps=True, u0=0., side=None, long=1.8, vspan=.5):
    """path 를 따라 네모 단면(모를 깎음)을 민다. w 는 side 쪽 폭, h 는 나머지 폭. 앞면마다 그림 줄을 vspan 만큼 쓴다"""
    P = [V(p) for p in path]; b = min(bevel, w * .45, h * .45); a, c = w / 2, h / 2
    S = [(-a + b, -c), (a - b, -c), (a, -c + b), (a, c - b), (a - b, c), (-a + b, c), (-a, c - b), (-a, -c + b)]; L = [0]
    for i in range(1, len(P)): L.append(L[-1] + (P[i] - P[i - 1]).length)
    R = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); x = V(side or ((1, 0, 0) if abs(t.x) < .9 else (0, 0, 1))); x = (x - t * x.dot(t)).normalized(); y = t.cross(x); R.append([p + x * q + y * r for q, r in S]); 
        if i == 0: X0, Y0, T0 = x, y, t
    for i in range(len(P) - 1):
        t = (P[i + 1] - P[i]).normalized()
        for k in range(8):
            j = (k + 1) % 8; A = [R[i][k], R[i][j], R[i + 1][j], R[i + 1][k]]; n = (A[1] - A[0]).cross(t); mid = sum(A, V()) / 4 - (P[i] + P[i + 1]) / 2
            if n.dot(mid) < 0: n = -n
            e = k % 2 == 0; v0, v1 = ((0, vspan) if k % 4 == 0 else (vspan, min(1, 2 * vspan))) if e else (vspan - .02, vspan + .02); u = [((u0 + L[i + d]) / long) % 1.0001 if (u0 + L[-1]) <= long else min(1, (u0 + L[i + d]) / max(long, L[-1])) for d in (0, 1)]
            g.quad(A, n, [uv(row, u[0], v0), uv(row, u[0], v1), uv(row, u[1], v1), uv(row, u[1], v0)])
    if caps:
        for q, sg, x in ((R[0], -1, 0), (R[-1], 1, 1)):
            t = (P[1] - P[0]).normalized() * -1 if sg < 0 else (P[-1] - P[-2]).normalized(); c0 = sum(q, V()) / 8
            i = [g.v(p, t, uv(row, .5 + (p - c0).dot(X0) / long, .5 + (p - c0).dot(Y0) * 3), (.8, .5, 0)) for p in q]; a = (q[1] - q[0]).cross(q[2] - q[0]); g.f.append(tuple(i) if a.dot(t) > 0 else tuple(reversed(i)))

def tube(g, path, r, row, sides=8, r1=None, v=(0, 1), long=1.8, cap=True):
    P = [V(p) for p in path]; ring = []; L = 0; x = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); x = ((x if x else V((1, 0, 0)) if abs(t.x) < .9 else V((0, 0, 1)))); x = (x - t * x.dot(t)).normalized(); y = t.cross(x)
        if i: L += (p - P[i - 1]).length
        q = r + ((r1 if r1 is not None else r) - r) * i / (len(P) - 1); ring.append([g.v(p + (x * math.cos(a) + y * math.sin(a)) * q, x * math.cos(a) + y * math.sin(a), uv(row, min(1, L / long), v[0] + (v[1] - v[0]) * k / sides)) for k in range(sides + 1) for a in [k / sides * TAU]])
    for a, b in zip(ring, ring[1:]):
        for k in range(sides): g.f.append((a[k], a[k + 1], b[k + 1], b[k]))
    if cap:
        t = (P[-1] - P[-2]).normalized(); g.f.append(tuple(g.v(g.p[i], t, uv(row, .5 + .02 * math.cos(k), .5 + .3 * math.sin(k)), (.9, .5, 0)) for k, i in enumerate(ring[-1][:-1])))

def fence(lod, BAY=1.45, KERB=.10, POST=.09, RAIL=(.235, .47, .69, .96), TOP=1.03, KW=.15, RH=.09, RT=.04, GATE=False):
    """난간 한 칸. 치수는 참고 자료의 소실점을 찾아 쟀다. 기본은 아라 서쪽(지점 25: 네 줄, 기둥 1.04m), timber 는 동쪽(지점 48~50: 다섯 줄, 기둥 1.28m, 붉은 받침쇠)"""
    g = Geo(); r = random.Random(3); x = POST / 2 + RT / 2          # +x 가 길 쪽
    if GATE:
        # 지점 48 의 두 짝 여닫이: 짝마다 세로살 넷과 위아래 가로대, 가운데 걸쇠. 가로줄 대신 이 칸을 채운다
        RAIL, e, m = (), .0001 if lod else .005, BAY / 2; leaf = m - POST / 2 - .02
        for z0 in (POST / 2 + .014, m + .006):
            for i in range(4): z = z0 + .04 + (leaf - .08) * i / 3; bar(g, [(.02, .23, z), (.02, 1.29, z)], .08, .03, 'post0', e, side=(0, 0, 1), vspan=.5)
            for h in (.34, 1.21): bar(g, [(-.012, h, z0), (-.012, h, z0 + leaf)], .034, .08, 'post1', e, side=(1, 0, 0), vspan=.3)
        if lod == 0: bar(g, [(.045, .8, m - .13), (.045, .8, m + .13)], .02, .03, 'zinc', .002, side=(1, 0, 0))
    if lod == 0:
        bar(g, [(0, KERB - .01, 0), (0, .3, 0), (0, .7, 0), (0, KERB + TOP, 0)], POST, POST, 'post0', .009, caps=False, side=(1, 0, 0), vspan=.5)
        # 위를 얕게 깎은 짙은 머리
        t, a, b = KERB + TOP, POST / 2, POST / 2 - .018
        for q in range(4):
            k = Matrix.Rotation(q * TAU / 4, 3, 'Y'); A = [k @ V(p) for p in ((-a + .004, t, a - .001), (a - .004, t, a - .001), (b, t + .018, b), (-b, t + .018, b))]; g.quad(A, k @ V((0, .7, .7)), [uv('post1', .1 * q + u, v) for u, v in ((0, .1), (.06, .1), (.05, .3), (.01, .3))])
        g.quad([V((-b, t + .018, -b)), V((b, t + .018, -b)), V((b, t + .018, b)), V((-b, t + .018, b))], UP, [uv('post1', u, v) for u, v in ((.6, .1), (.65, .1), (.65, .6), (.6, .6))])
        bar(g, [(0, KERB, 0), (0, KERB + .012, 0)], .17, .17, 'zinc' if TOP > 1.1 else 'black', .004, side=(1, 0, 0))
        if TOP > 1.1: bar(g, [(0, KERB, 0), (0, KERB + .12, 0)], POST + .014, POST + .014, 'brown', .003, side=(1, 0, 0))
        for sx in (-.07, .07):
            for sz in (-.07, .07): tube(g, [(sx, KERB + .01, sz), (sx, KERB + .034, sz)], .011, 'zinc', 6)
        for i, h in enumerate(RAIL):
            j = r.uniform(-.006, .006); bar(g, [(x, h + j, .004), (x, h + j, .12), (x, h, BAY / 2), (x, h - j, BAY - .12), (x, h - j, BAY - .004)], RT, RH, f'rail{i % 4}', .006, side=(1, 0, 0), vspan=.5)
            for z in (.03, BAY - .03): tube(g, [(x + .015, h, z), (x + RT / 2 + .003, h, z)], .006, 'black', 6)
        kerb = [(-KW, -.3), (-KW, KERB - .015), (-KW + .015, KERB), (KW - .015, KERB), (KW, KERB - .015), (KW, -.3)]; zs = [0, .12, .5, BAY / 2, BAY - .5, BAY - .12, BAY]
    else:
        bar(g, [(0, 0, 0), (0, KERB + TOP + .015, 0)], POST, POST, 'post0', .0001, caps=False, side=(1, 0, 0)); a = POST / 2; t = KERB + TOP + .015; g.quad([V((-a, t, -a)), V((a, t, -a)), V((a, t, a)), V((-a, t, a))], UP, [uv('post1', u, v) for u, v in ((.6, .1), (.65, .1), (.65, .6), (.6, .6))])
        for i, h in enumerate(RAIL):
            for q, n in (((x + RT / 2, h - RH / 2, x + RT / 2, h + RH / 2), (1, 0, 0)), ((x - RT / 2, h - RH / 2, x - RT / 2, h + RH / 2), (-1, 0, 0)), ((x - RT / 2, h + RH / 2, x + RT / 2, h + RH / 2), (0, 1, 0)), ((x - RT / 2, h - RH / 2, x + RT / 2, h - RH / 2), (0, -1, 0))):
                g.quad([V((q[0], q[1], 0)), V((q[2], q[3], 0)), V((q[2], q[3], BAY)), V((q[0], q[1], BAY))], n, [uv(f'rail{i % 4}', a, b) for a, b in ((0, 0), (0, .5), (1, .5), (1, 0))])
        kerb = [(-KW, -.3), (-KW, KERB), (KW, KERB), (KW, -.3)]; zs = [0, BAY]
    S = [0]
    for a, b in zip(kerb, kerb[1:]): S.append(S[-1] + math.dist(a, b))
    for (a, b, s0, s1) in zip(kerb, kerb[1:], S, S[1:]):
        n = V((-(b[1] - a[1]), b[0] - a[0], 0)); n = n if n.x * a[0] + n.y > 0 or abs(n.y) > .01 else -n
        for z0, z1 in zip(zs, zs[1:]): g.quad([V((*a, z0)), V((*b, z0)), V((*b, z1)), V((*a, z1))], n, [uv('kerb', z0 / BAY, s0 / S[-1]), uv('kerb', z0 / BAY, s1 / S[-1]), uv('kerb', z1 / BAY, s1 / S[-1]), uv('kerb', z1 / BAY, s0 / S[-1])])
    # 이웃 칸이 가리는 것까지 셈하려고 앞뒤로 한 칸씩 더 놓고 AO 를 낸다
    big = Geo(); big.add(g); n = len(g.p)
    for dz in (-BAY, BAY): k = Geo(); k.add(g); k.p = [p + V((0, 0, dz)) for p in g.p]; big.add(k)
    if lod == 0: 
        P = [tuple(p) for p in big.p]; keep = big.f; big.ao(.4, False)
        g.c = big.c[:n]
    else: g.c = [(.45 if p.y < .05 else .8, .5, 0) for p in g.p]
    return g

def sign(kind):
    g = Geo(); top = 2.5 if kind == 'round' else 2.88; tube(g, [(0, -.1, 0), (0, .3, 0), (0, top, 0)], .03, 'zinc', 10); y, z = (2.2, .045) if kind == 'round' else (2.44, .045); S0 = 1152 / KH; S1 = 368 / KH
    if kind == 'round':
        R = .3; N = 28
        for sgn, zz in ((1, z), (-1, z - .012)):
            i = [g.v((R * math.cos(k / N * TAU), y + R * math.sin(k / N * TAU), zz), (0, 0, sgn), ((184 + 180 * math.cos(k / N * TAU)) / 1024, 1 - S0 - S1 / 2 + 180 / KH * math.sin(k / N * TAU)) if sgn > 0 else uv('zinc', .5, .5)) for k in range(N)]; g.f.append(tuple(i) if sgn > 0 else tuple(reversed(i)))
        for k in range(N): a, b = k / N * TAU, (k + 1) / N * TAU; g.quad([V((R * math.cos(a), y + R * math.sin(a), z)), V((R * math.cos(b), y + R * math.sin(b), z)), V((R * math.cos(b), y + R * math.sin(b), z - .012)), V((R * math.cos(a), y + R * math.sin(a), z - .012))], (math.cos(a), math.sin(a), 0), [uv('zinc', .2, .2)] * 4)
    else:
        w, h = .25, .425; X0, X1 = (368 + 20) / 1024, (368 + 20 + 234) / 1024
        g.quad([V((-w, y - h, z)), V((w, y - h, z)), V((w, y + h, z)), V((-w, y + h, z))], (0, 0, 1), [(X0, 1 - S0 - S1 + 2 / KH), (X1, 1 - S0 - S1 + 2 / KH), (X1, 1 - S0 - 2 / KH), (X0, 1 - S0 - 2 / KH)]); g.quad([V((-w, y - h, z - .01)), V((w, y - h, z - .01)), V((w, y + h, z - .01)), V((-w, y + h, z - .01))], (0, 0, -1), [uv('zinc', *q) for q in ((.1, .1), (.4, .1), (.4, .9), (.1, .9))])
    for dy in (-.14, .14): bar(g, [(-.07, y + dy, .02), (.07, y + dy, .02)], .03, .03, 'zinc', .004)
    return g.ao(.2)

def grate():
    """격자 덮개 1m: 가로 살 32줄(3.1cm 간격)과 세로 봉 6줄. 바닥은 어두운 홈"""
    g = Geo(); w = .25
    for i in range(32):
        z = (i + .5) / 32
        for a, b, n in (((-w, 0, z - .0025), (w, 0, z + .0025), UP),): g.quad([V((a[0], 0, a[2])), V((b[0], 0, a[2])), V((b[0], 0, b[2])), V((a[0], 0, b[2]))], n, [uv('zinc', .1, .4), uv('zinc', .4, .4), uv('zinc', .4, .5), uv('zinc', .1, .5)], (.72, .5, 0))
        for s in (-1, 1): q = z + s * .0025; g.quad([V((-w, 0, q)), V((w, 0, q)), V((w, -.03, q)), V((-w, -.03, q))], (0, 0, s), [uv('zinc', .1, .4), uv('zinc', .4, .4), uv('zinc', .4, .8), uv('zinc', .1, .8)], (.34, .5, 0))
    for i in range(6): x = -w + (i + .5) * 2 * w / 6; g.quad([V((x - .004, .002, 0)), V((x + .004, .002, 0)), V((x + .004, .002, 1)), V((x - .004, .002, 1))], UP, [uv('zinc', 0, .2), uv('zinc', 0, .3), uv('zinc', 1, .3), uv('zinc', 1, .2)], (1, .5, 0))
    for x in (-w, w): s = -1 if x > 0 else 1; g.quad([V((x, .004, 0)), V((x + s * .012, .004, 0)), V((x + s * .012, .004, 1)), V((x, .004, 1))], UP, [uv('zinc', 0, .5), uv('zinc', 0, .6), uv('zinc', 1, .6), uv('zinc', 1, .5)], (.9, .5, 0)); g.quad([V((x, 0, 0)), V((x, 0, 1)), V((x, -.12, 1)), V((x, -.12, 0))], (s, 0, 0), [uv('kerb', 0, .1), uv('kerb', .5, .1), uv('kerb', .5, .3), uv('kerb', 0, .3)], (.18, .5, 0))
    g.quad([V((-w, -.12, 0)), V((w, -.12, 0)), V((w, -.12, 1)), V((-w, -.12, 1))], UP, [uv('black', 0, .1), uv('black', .3, .1), uv('black', .3, .9), uv('black', 0, .9)], (.12, .5, 0))
    return g


# ---------------------------------------------------------------- 나무와 덤불. 잎 카드는 leaves.png 의 칸(4×4)과 껍질 띠를 쓴다
ROWS = 9; LH = 512 * ROWS + 256      # 잎 그림: 한 줄에 네 칸씩 아홉 줄, 맨 아래는 껍질
def CELL(c, u, v):
    if c >= 100: q = (c - 100) % 4; c = 9 if c < 104 else 28; u, v = (q % 2 + .02 + .96 * u) / 2, (q // 2 + .02 + .96 * v) / 2      # 100~103 은 9번, 104~107 은 28번 칸을 넷으로 나눈 작은 그림(왼쪽 아래부터)
    return ((c % 4 + .012 + .976 * u) / 4, 1 - (512 * (c // 4) + 512 * (.012 + .976 * (1 - v))) / LH)
BARK = lambda u, v: (u, 1 - (512 * ROWS + 6 + 244 * (1 - v)) / LH)
class Tree:
    def __init__(s, seed): s.r = random.Random(seed); s.limbs, s.tw = [], []
    def limb(s, P, r0, r1): s.limbs.append((P, r0, r1)); return P
    def arc(s, p, az, ln, el0, el1, n=5, wob=.12):
        """el0 에서 el1 각도로 휘어 오르는 가지"""
        P = [V(p)]; a = az; ph = s.r.uniform(0, 6)
        for i in range(n): t = i / max(1, n - 1); e = el0 + (el1 - el0) * t; a = az + wob * math.sin(ph + i * 1.9); P.append(P[-1] + V((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))) * ln / n)
        return P
    def leaf(s, p, d, size, cell, ao): s.tw.append((V(p), V(d).normalized(), size, cell, ao, s.r.random(), s.r.uniform(0, TAU), s.r.random()))
at = lambda P, t: (lambda f, i: P[i].lerp(P[i + 1], f - i))(t * (len(P) - 1), min(len(P) - 2, int(t * (len(P) - 1))))

def ginkgo(seed, thin):
    """위로 곧고 뾰족한 어린 은행나무: 가는 줄기에 짧은 가지가 비스듬히 오르고 짧은 가지마다 잎이 조금씩 뭉친다.
    thin 은 참고 자료 46 처럼 더 성긴 것, 아니면 참고 자료 25 왼쪽처럼 잎이 조금 더 찬 것"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .9 + ph) * .003 * i / 10, i / 14 * .985, math.cos(i * .7 + ph) * .003 * i / 10)) for i in range(15)], .0060 if thin else .0074, .0009); n = 27 if thin else 36
    for i in range(n):
        u = i / (n - 1); y = .24 + .70 * u ** .95; w = (.55 + .75 * math.sin(min(1, u * 1.7 + .25) * math.pi * .62)) * (1 - u) ** .62; ln = (.115 if thin else .135) * w * r.uniform(.55, 1.3) + .018
        P = T.limb(T.arc(at(trunk, y / .985), i * 2.4 + r.uniform(-.5, .5), ln, r.uniform(.35, .8), r.uniform(.8, 1.25), 5), .0020 * (1 - .5 * u), .0005); m = max(1, round(ln / (.040 if thin else .031)))
        for k in range(m):
            t = .04 + .96 * (k + .55 + r.uniform(-.4, .4)) / m; p = at(P, min(1, t)); d = (at(P, min(1, t + .1)) - at(P, max(0, t - .1))).normalized(); a = r.uniform(0, TAU); d = d + V((math.cos(a), .3, math.sin(a))) * r.uniform(.3, 1.0); T.leaf(p, d, (.044 if thin else .048) * r.uniform(.7, 1.25), k % 2, .66 + .34 * t)
        # 가지 중간에서 갈라지는 짧은 곁가지
        for k in range(1 if thin else 2):
            if ln < .045: break
            Q = T.limb(T.arc(at(P, r.uniform(.25, .75)), i * 2.4 + r.uniform(-1.6, 1.6), ln * r.uniform(.3, .55), r.uniform(-.1, .9), r.uniform(.3, 1.2), 3), .0009, .0004); T.leaf(at(Q, .45), Q[-1] - Q[0] + V((0, r.uniform(-.02, .02), 0)), .044 * r.uniform(.7, 1.2), k % 2, .85); T.leaf(at(Q, .95), Q[-1] - Q[0], .046 * r.uniform(.7, 1.2), 1 - k % 2, .95)
    for i in range(8 if thin else 14): a = r.uniform(0, TAU); y = r.uniform(.34, .97); T.leaf(at(trunk, y / .985), (math.cos(a), .9, math.sin(a)), .046 * r.uniform(.7, 1.1), i % 2, .66)
    T.leaf(trunk[-1], UP, .05, 0, 1); return T
def zelkova(seed, airy):
    """airy 는 참고 자료 48·49 의 길가 나무: 가는 줄기가 끝까지 곧고 짧은 가지가 드문드문, 잎은 가지 끝에만 조금. 아니면 참고 자료 24 잔디밭의 갈라져 퍼지는 것"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); lean = r.uniform(-.02, .02)
    if airy:
        # 참고 자료 48·49: 아래 절반은 맨 줄기, 그 위로 짧고 가는 가지가 한 층에 두셋씩 거의 수평으로 나고 층 사이가 비어 있다. 짝수 씨앗은 가지가 더 짧고 위로 선 것(49 왼쪽)
        up = seed % 2 == 0; trunk = T.limb([V((lean * (i / 12) ** 2 + math.sin(i * .8 + a0) * .003, .985 * i / 12, math.cos(i * .7 + a0) * .003)) for i in range(13)], .0074, .0009); y, k = .47 + r.uniform(-.03, .05), 0
        while y < .95:
            u = (y - .4) / .56; m = r.choice((2, 3, 3)); a1 = r.uniform(0, TAU)
            for q in range(m):
                a = a1 + q * TAU / m + r.uniform(-.5, .5); ln = (.155 if not up else .10) * (1 - .62 * u) * r.uniform(.65, 1.2); e = r.uniform(-.02, .16) if not up else r.uniform(.3, .6); P = T.limb(T.arc(at(trunk, min(1, (y + r.uniform(-.006, .006)) / .985)), a, ln, e, e + r.uniform(-.12, .2), 5, .3), .0015 * (1 - .45 * u), .0005)
                for t in (.3, .45, .6, .74, .88):
                    if r.random() < .25: continue
                    Q = T.limb(T.arc(at(P, t), a + r.choice((-1, 1)) * r.uniform(.5, 1.2), ln * r.uniform(.22, .42), r.uniform(-.15, .35), r.uniform(-.2, .35), 3), .0008, .0003)
                    if r.random() < .8: T.leaf(at(Q, .35), Q[-1] - Q[0], .033 * r.uniform(.7, 1.3), 2 + k % 2, .85); k += 1
                T.leaf(at(P, .86), P[-1] - P[-2], .040 * r.uniform(.8, 1.2), 2 + k % 2, .95); k += 1
            y += r.uniform(.125, .185) * (1 - .4 * u)
        T.leaf(trunk[-1], UP, .038, 2, 1); return T
    fork = .34; trunk = T.limb([V((lean * (i / 5) ** 2 + math.sin(i * 1.3 + a0) * .005, fork * i / 5, math.cos(i * 1.1 + a0) * .005)) for i in range(6)], .0105, .0075); mid = V((0, .66, 0))
    for i in range(11):
        f = i % 4 / 3; a = a0 + i * 2.39996 + r.uniform(-.25, .25); e = .62 + .84 * f + r.uniform(-.06, .06); ln = (.40 + .27 * f) * r.uniform(.86, 1.06); P = T.limb(T.arc(at(trunk, r.uniform(.72, 1)), a, ln, e, e - .1, 7, .2), .0050, .0009)
        for k in range(8):
            t = .22 + (k + r.uniform(0, .8)) / 8 * .8; Q = T.limb(T.arc(at(P, min(.98, t)), a + (1 if k % 2 else -1) * r.uniform(.5, 1.6), .135 * r.uniform(.65, 1.25), r.uniform(-.3, 1.2), r.uniform(-.3, .8), 4), .0016, .0005)
            for q in range(5): p = at(Q, min(1, (q + .8 + r.uniform(-.4, .2)) / 5)); b = r.uniform(0, TAU); c = p - mid; T.leaf(p, (Q[-1] - Q[0]).normalized() + V((math.cos(b), r.uniform(-.9, .9), math.sin(b))) * .9, .100 * r.uniform(.75, 1.2), 2 + q % 2, min(1, .34 + min(.42, c.length) * 1.05 + max(-.12, c.y) * .75))
        T.leaf(P[-1], P[-1] - P[-2], .08, 2, 1)
    return T

def cards(g, T, lod, bend=.35, origin=V((0, .55, 0)), upn=.7, spin=.5, low=False):
    keep, grow = (((1, 1), (.70, 1.12), (.5, 1.2)) if low else ((1, 1), (.72, 1.14), (.26, 1.75)) if getattr(T, 'fine', 0) else ((1, 1), (.52, 1.36), (.22, 1.95)) if getattr(T, 'big', 0) else ((1, 1), (.55, 1.32), (.30, 1.8)))[lod]; r = random.Random(lod + 9)
    for p, d, z, cell, ao, k, roll, tone in T.tw:
        if k > keep: continue
        z = z * grow; ref = (p - origin * .5).normalized() if spin > .9 else UP if abs(d.y) < .95 else V((1, 0, 0)); x = d.cross(ref).normalized(); x = Quaternion(d, (roll - math.pi) * (.16 if spin > .9 else spin)) @ x; f = x.cross(d).normalized(); o = p - d * z * .06; n = ((p - origin) * 1.6 + UP * upn + f * (.25 if f.y > 0 else -.25)).normalized(); c = lambda e: (min(1, ao * (.8 + .2 * e)), tone, .3 + e * .7)
        if lod == 0:
            # 잎 달린 잔가지 한 장을 가운데에서 접는다
            i = [g.v(o + x * z * a + d * z * b + f * z * abs(a) * bend, n + x * a * .5, CELL(cell, a + .5, b), c(b)) for b in (0, 1) for a in (-.5, 0, .5)]; g.f += [(i[0], i[1], i[4], i[3]), (i[1], i[2], i[5], i[4])]
        else: i = [g.v(o + x * z * a + d * z * b, n, CELL(cell, a + .5, b), c(b)) for b in (0, 1) for a in (-.5, .5)]; g.f.append((i[0], i[1], i[3], i[2]))
def wood(g, T, lod, unit, first=1):
    """줄기. unit 은 껍질 그림 한 바퀴에 해당하는 길이(높이 1 기준)"""
    for q, (P, r0, r1) in enumerate(T.limbs):
        main = q < first
        if (lod == 2 and not main) or (lod == 1 and not main and r0 < .0028): continue
        sides = (9, 6, 4)[lod] if main else (4, 3, 3)[lod]; Q = P if lod == 0 or main and lod == 1 else P[::2] + ([P[-1]] if len(P) % 2 == 0 else []); x = V((1, 0, 0)); ring = []; flip = 0; u = 0
        for i, p in enumerate(Q):
            t = (Q[min(i + 1, len(Q) - 1)] - Q[max(0, i - 1)]).normalized(); x = (x - t * x.dot(t)).normalized(); y = t.cross(x); k = i / (len(Q) - 1); rad = r0 + (r1 - r0) * k; rad *= 1.25 if main and i == 0 else 1
            if i: u = min(.98, (p - Q[i - 1]).length / unit) - u if i % 2 == 0 else min(.98, (p - Q[i - 1]).length / unit)
            u = 0 if i % 2 == 0 else u
            if lod == 1 and getattr(T, 'flat', 0):      # 1픽셀 안팎으로 보이는 마른 줄기: 대롱 대신 띠. 폭은 대롱의 가장 넓은 폭, 방향은 가지마다 돌린다
                f, n = math.cos(q * 2.4) * x + math.sin(q * 2.4) * y, math.cos(q * 2.4) * y - math.sin(q * 2.4) * x; ring.append([g.v(p + f * w * rad * .9, (f * w + n * .3).normalized(), BARK(u, .5 + w * .2), (.8, .5 * getattr(T, 'dk', 1), .1 + .6 * k)) for w in (-1, 1)]); continue
            ring.append([g.v(p + (x * math.cos(a) + y * math.sin(a)) * rad - (UP * .02 if main and i == 0 else V()), x * math.cos(a) + y * math.sin(a), BARK(u, j / sides), ((.45 + .4 * min(1, p.y * 8) if main else .8), (1 if main else .34) if getattr(T, 'white', 0) else .5 * getattr(T, 'dk', 1), .1 + .6 * k if not main else .15 * p.y)) for j in range(sides + 1) for a in [j / sides * TAU]])
        for a, b in zip(ring, ring[1:]): g.f += [(a[j], a[j + 1], b[j + 1], b[j]) for j in range(len(a) - 1)]

def dome(seed, n, inner, cell, size, wide=.52, tall=.88, lean=(-.05, .45), dark=.24):
    """겉에는 잎 뭉치 카드가 눕고 안에는 어두운 잔가지가 찬 둥근 덤불. 폭과 높이 1"""
    T = Tree(seed); r = T.r
    for i in range(n + inner):
        core = i >= n; a = i * 2.39996 + r.uniform(-.3, .3); c = min(1, max(0, ((i % n) + .5) / n * 1.02)) if not core else r.random(); h = (1 - c ** 2.6) ** (1 / 2.6); lump = (.93 + .09 * math.sin(a * 3 + seed) * h + .07 * math.sin(a * 5 + c * 7)) * (r.uniform(.60, .74) if core else r.uniform(.90, 1.05)); n_ = V((math.cos(a) * h, c * .9 + .05, math.sin(a) * h))
        p = V((n_.x * wide, n_.y * tall, n_.z * wide)) * lump; p.y = max(.05, p.y); o = V((n_.x, n_.y * .8 + .1, n_.z)).normalized(); t = V((r.gauss(0, 1), r.gauss(0, 1) + .4, r.gauss(0, 1))); t = (t - o * t.dot(o)).normalized(); z = size * r.uniform(.8, 1.2)
        if not core and i % 5 > 1: t = (o + V((r.gauss(0, .5), .45 + r.gauss(0, .3), r.gauss(0, .5)))).normalized(); p = p - o * z * .25      # 셋 중 둘은 밖으로 뻗은 잔가지
        T.leaf(p - t * z * .45, t + o * r.uniform(*lean), z, 15 if core else cell[i % len(cell)], (.13 if core else min(1, dark + (1 - dark) * c ** .75)) * r.uniform(.42, 1.05))
    for i in range(12): a = i * 2.4; q = r.uniform(.8, 1.1); T.limb([V((math.cos(a) * .05, -.05, math.sin(a) * .05)), V((math.cos(a + .2) * .22 * q, .3, math.sin(a + .2) * .22 * q)), V((math.cos(a) * .42 * q, .68, math.sin(a) * .42 * q))], .009, .004)
    return T
def bare(T): T.limbs = []; return T      # 줄기를 그리지 않는다
def leggy():
    """화단의 성긴 떨기나무: 가는 줄기 끝에만 잎이 모이고 마른 꽃대가 섞인다(참고 자료 24 오른쪽 앞)"""
    T = Tree(88); r = T.r
    for i in range(15):
        a = i * 2.4 + r.uniform(-.4, .4); P = T.limb(T.arc((math.cos(a) * .05, -.03, math.sin(a) * .05), a, r.uniform(.65, 1.05), r.uniform(1.0, 1.45), r.uniform(.8, 1.4), 5, .3), .0075, .003); dry = r.random() < .25
        for k in range(2 if dry else 5): t = 1 - k * .13; p = at(P, t); b = r.uniform(0, TAU); T.leaf(p, at(P, 1) - at(P, .7) + V((math.cos(b), .3, math.sin(b))) * .14 * (k > 0), (.3 if dry else .26) * r.uniform(.8, 1.2), 5 if dry or r.random() < .2 else 4, .5 + .5 * t)
    return T
def tuft(cell, n, w):
    T = Tree(cell * 7); r = T.r
    for i in range(n): a = i * TAU / n * .5 + r.uniform(-.3, .3); o = V((r.uniform(-.2, .2), -.03, r.uniform(-.2, .2))) if i else V((0, -.03, 0)); T.tw.append((o, V((r.uniform(-.2, .2), 1, r.uniform(-.2, .2))).normalized(), w * r.uniform(.8, 1.15), cell, .8, i / n * .999, a * 2 + 1.6, r.random()))
    return T


# ---------------------------------------------------------------- 잎 카드 그림: 잎을 하나하나 만들어 위에서 찍는다
def leaves():
    P, F, C = [], [], []; r = random.Random(41); X = Y = 0
    def face(pts, col, z):
        b = len(P); P.extend((min(X + .985, max(X + .015, x)), min(Y + .985, max(Y + .004, y)), z) for x, y in pts); F.append(tuple(range(b, b + len(pts)))); C.append(col)
    lin = lambda c, m=1: tuple(((min(255, v * m) / 255) ** 2.2) for v in c)
    zc = [0.]
    def blade(x, y, a, l, w, col, m, fold=.8, shape='oval'):
        """잎 한 장: 가운데 잎맥 양쪽 밝기가 다르다"""
        zc[0] += .0004; ca, sa = math.cos(a), math.sin(a); R = lambda u, v: (x + ca * u - sa * v, y + sa * u + ca * v)
        if shape == 'fan':       # 은행잎: 자루 끝에서 부채꼴로 펴지고 가운데가 갈라진다
            face([R(0, -.004 * l), R(0, .004 * l), R(.42 * l, .012 * l), R(.42 * l, -.012 * l)], lin(col, m * 1.1), zc[0]); n = 7
            for s in (-1, 1):
                for k in range(n):
                    t0, t1 = .06 + 1.0 * k / n, .06 + 1.0 * (k + 1) / n; q = lambda t, e: R(.40 * l + math.cos(t * w) * l * .62 * e, s * math.sin(t * w) * l * .62 * e); e0 = .86 + .14 * math.sin(k * 2.1 + s) - .1 * (k == 0); face([R(.40 * l, 0), q(t0, e0), q(t1, .86 + .14 * math.sin((k + 1) * 2.1 + s))], lin(col, m * (1.06 if s > 0 else .92) * (1.05 - .1 * (k % 2))), zc[0])
            return
        # 칡잎: 밑이 심장꼴로 둥글고 끝만 살짝 뾰족하다. 마디를 잘게 나눠 모서리가 보이지 않게 한다
        if shape == 'round': prof = [(0, 0)] + [(.5 - .5 * math.cos(math.pi * k / 14) * (1 if k < 9 else .96 + .008 * (k - 9)), .5 * math.sin(math.pi * k / 14) ** (.62 if k < 7 else .9)) for k in range(1, 14)] + [(1.04, 0)]
        else: prof = [(0, .03), (.2, .09), (.38, .3), (.58, .5), (.76, .38), (.9, .16), (1, 0)] if shape == 'lance' else [(0, 0), (.12, .3), (.3, .47), (.5, .5), (.7, .4), (.86, .2), (1, 0)]
        for s in (-1, 1):
            for (u0, v0), (u1, v1) in zip(prof, prof[1:]): face([R(u0 * l, 0), R(u0 * l, s * v0 * w * l), R(u1 * l, s * v1 * w * l), R(u1 * l, 0)], lin(col, m * (1.08 if s > 0 else fold) * ((.9 + .15 * u0) if shape != 'round' else 1)), zc[0])
        zc[0] += .0001; face([R(0, -.012 * l), R(0, .012 * l), R(.9 * l, .003 * l), R(.9 * l, -.003 * l)], lin([v * 1.12 + 10 for v in col], m), zc[0])
    def stem(pts, w0, w1, col, m=1):
        zc[0] += .0002; n = len(pts) - 1
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / L, (x1 - x0) / L; a, b = w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n; face([(x0 + nx * a, y0 + ny * a), (x1 + nx * b, y1 + ny * b), (x1 - nx * b, y1 - ny * b), (x0 - nx * a, y0 - ny * a)], lin(col, m), zc[0])
    curve = lambda x0, y0, a, l, b, n=8: [(x0, y0)] + (lambda out: out)([(lambda s: s)((x0 + sum(math.cos(a + b * j / n) * l / n for j in range(i + 1)), y0 + sum(math.sin(a + b * j / n) * l / n for j in range(i + 1)))) for i in range(n)])
    def rosette(x, y, l, m, col, n=7, w=.4):
        a0 = r.uniform(0, 6.3)
        for q in range(n): v = r.random(); blade(x, y, a0 + q * TAU / n + r.uniform(-.25, .25), l * r.uniform(.75, 1.15), w * r.uniform(.85, 1.15), [c + d * v for c, d in col], m * r.uniform(.84, 1.12))
    def pinnate(s, k0, l, w, col, m, dk=1):
        for k in range(k0, len(s), dk):
            d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0])
            for sd in (-1, 1): v = r.random(); blade(*s[k], d + sd * r.uniform(.95, 1.3), l * r.uniform(.85, 1.1), w, [c + e * v for c, e in col], m * r.uniform(.85, 1.12))
    for cell in range(4 * ROWS):
        X, Y = cell % 4, ROWS - 1 - cell // 4; o = (X + .5, Y + .03)
        if cell < 2:
            S = [curve(*o, 1.57, .86, r.uniform(-.25, .25))] + [curve(o[0], o[1] + h, 1.57 + s * .75, .34, -s * .4) for h, s in ((.2, 1), (.34, -1), (.5, 1))[: 2 + cell]]; [stem(s, .007 if i == 0 else .004, .003, (112, 100, 78)) for i, s in enumerate(S)]
            for i, s in enumerate(S):
                for k in range(7 if i == 0 else 3):
                    p = s[min(8, 1 + k if i == 0 else 3 + 2 * k)]; b0 = r.uniform(0, 6.3)
                    for q in range(4): y = r.random(); blade(*p, b0 + q * TAU / 5 + r.uniform(-.3, .3), r.uniform(.085, .125), r.uniform(.75, 1.0), (124 + y * 34, 142 + y * 26, 62 + y * 14), .62 + .45 * q / 5 + r.uniform(-.06, .1), shape='fan')
        elif cell < 4:
            S = [curve(*o, 1.57, .9, r.uniform(-.3, .3), 12)] + [curve(o[0], o[1] + .14 + .15 * h, 1.57 + (1 if h % 2 else -1) * .8, .46 - .05 * h, -(1 if h % 2 else -1) * .35, 9) for h in range(4)]; [stem(s, .006 if i == 0 else .0035, .002, (104, 90, 70)) for i, s in enumerate(S)]
            for i, s in enumerate(S):
                for k in range(1, len(s)):
                    for sd in (-1, 1):
                        if r.random() < .3: continue
                        d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0]); y = r.random(); blade(*s[k], d + sd * r.uniform(.6, 1.15), r.uniform(.07, .115), r.uniform(.42, .56), (122 + y * 44, 140 + y * 28, 52 + y * 14), .62 + .5 * r.random())
        elif cell in (4, 13):
            # 갈색 잔가지가 부채처럼 갈라지고 끝마다 작은 잎이 뭉친다. 사이는 비어 어두운 안쪽이 보인다. 4 는 철쭉 울타리(참고 자료 24), 13 은 짙은 둥근 관목
            col = ((118, 44), (122, 38), (44, 22)) if cell == 4 else ((74, 34), (92, 34), (42, 16)); tips = []
            for i in range(17):
                a = 1.57 + (i - 8) * .115 + r.uniform(-.08, .08); s = curve(o[0] + (i - 8) * .012, o[1], a, r.uniform(.42, .9), r.uniform(-.35, .35), 8); stem(s, .005, .0028, (134, 112, 84), r.uniform(.6, .95)); tips += [(s[-1], 1)]
                for k in range(3, 8):
                    if r.random() < .8: q = curve(*s[k], a + r.choice([-1, 1]) * r.uniform(.5, 1.1), r.uniform(.08, .17), 0, 3); stem(q, .003, .002, (134, 112, 84), .7); tips.append((q[-1], .55 + .05 * k))
            tips.sort(key=lambda q: q[1] + r.uniform(-.2, .2))
            for (x, y), m in tips:
                n = r.randint(6, 9); a0 = r.uniform(0, 6.3); odd = cell == 4
                for q in range(n): v = r.random(); a = a0 + q * TAU / n; f = .55 + .45 * max(0, math.sin(a)); blade(x, y, a, r.uniform(.042, .066) * (.75 + .35 * abs(math.cos(a))), r.uniform(.36, .5), (140, 104, 52) if odd and r.random() < .02 else [c + d * v for c, d in col], m * r.uniform(.72, 1.0) * (.72 + .5 * f))
        elif cell == 5:
            for i in range(5):
                a = 1.57 + (i - 2) * .22; s = curve(*o, a, r.uniform(.6, .9), r.uniform(-.25, .25)); stem(s, .006, .003, (120, 98, 70))
                for q in range(5): b = a + (q - 2) * .5; e = (s[-1][0] + math.cos(b) * .06, s[-1][1] + math.sin(b) * .06); stem([s[-1], e], .003, .002, (120, 98, 70)); [blade(*e, b + w * .9, .035, .7, (104, 72, 46), r.uniform(.7, 1.1)) for w in (-1, 0, 1)]
                for k in range(3, 8): blade(*s[k], a + r.choice([-1, 1]) * r.uniform(.6, 1.2), r.uniform(.07, .12), .4, (136, 132, 58), r.uniform(.7, 1.05))
        elif cell == 6:
            for i in range(95):
                f = i / 95; x = o[0] + r.gauss(0, .1); s = curve(x, Y + .01, 1.57 + r.gauss(0, .28), r.uniform(.4, .95) * (1.0 - .25 * f), r.gauss(0, .9), 9); y = r.random(); dry = r.random() < .2; stem(s, .0085, .0012, (168, 150, 98) if dry else (112 + y * 38, 128 + y * 28, 54 + y * 14), .55 + .5 * f)
        elif cell == 7:
            for i in range(9):
                a = 1.57 + r.uniform(-.38, .38); x = o[0] + r.uniform(-.12, .12); s = curve(x, Y + .01, a, r.uniform(.45, .9), r.uniform(-.3, .3), 10); stem(s, .006, .003, (118, 122, 62), .8)
                for k in range(1, 10):
                    for sd in (-1, 1): y = r.random(); blade(*s[k], a + sd * r.uniform(.5, 1.0), r.uniform(.09, .17) * (1.15 - k * .06), .26, (116 + y * 30, 130 + y * 26, 58), .55 + .05 * k + r.uniform(-.08, .1))
                if i % 2:
                    for q in range(8): zc[0] += .0003; b = q * TAU / 8; blade(s[-1][0], s[-1][1], b, .015, .6, (222, 184, 50), 1)
        elif cell == 8:
            # 노란 잔꽃(참고 자료 45·46·48): 짙은 잔잎 위에 지름 2cm 안팎의 꽃이 점점이 뜬다
            for i in range(60):
                f = i / 60; s = curve(o[0] + r.gauss(0, .16), Y + .01, 1.57 + r.gauss(0, .3), r.uniform(.4, .8) * (1.05 - .25 * f), r.uniform(-.5, .5), 8); stem(s, .0032, .0016, (92, 108, 50), .5 + .3 * f)
                for k in range(1, 9):
                    for sd in (-1, 1): v = r.random(); blade(*s[k], 1.57 + sd * r.uniform(.3, 1.4), r.uniform(.045, .085), .34, (76 + v * 44, 100 + v * 40, 36 + v * 14), .34 + .05 * k + .25 * f)
            for x, y in sorted([(o[0] + r.gauss(0, .2), Y + .30 + .62 * r.random() ** .6) for _ in range(105)], key=lambda q: -q[1]):
                x = min(X + .95, max(X + .05, x)); stem([(x + r.uniform(-.02, .02), y - .09), (x, y)], .0018, .0014, (104, 116, 54), .8); q = r.uniform(.011, .017); sq = r.uniform(.5, .95); a0 = r.random(); m = r.uniform(.8, 1.08); zc[0] += .0004
                for j in range(6): a, b = a0 + j * TAU / 6, a0 + (j + .85) * TAU / 6; zc[0] += .00002; face([(x, y), (x + math.cos(a) * q, y + math.sin(a) * q * sq), (x + math.cos((a + b) / 2) * q * 1.15, y + math.sin((a + b) / 2) * q * 1.15 * sq), (x + math.cos(b) * q, y + math.sin(b) * q * sq)], lin((228, 190, 18), m * (1 if j % 2 else .88)), zc[0])
                zc[0] += .0001; c = q * .3; face([(x + math.cos(j) * c, y + math.sin(j) * c * sq) for j in range(6)], lin((196, 134, 10), m), zc[0])
        elif cell == 11:
            # 흰 개망초(참고 자료 48 비탈): 가지 끝마다 잔 흰 꽃이 흩어진다
            for i in range(26):
                x = min(X + .9, max(X + .1, o[0] + r.gauss(0, .13))); s = curve(x, Y + .01, 1.57 + r.uniform(-.22, .22), r.uniform(.45, .8), r.uniform(-.4, .4), 8); stem(s, .0036, .0018, (110, 116, 60), .7)
                for k in range(1, 7):
                    for sd in (-1, 1): v = r.random(); blade(*s[k], 1.57 + sd * r.uniform(.3, 1.2), r.uniform(.07, .13), .2, (96 + v * 40, 112 + v * 34, 46 + v * 12), .46 + .07 * k)
                for q in range(6):
                    e = (min(X + .97, max(X + .03, s[-1][0] + r.gauss(0, .055))), min(Y + .96, s[-1][1] + r.uniform(-.03, .1))); stem([s[-2], e], .0016, .0012, (120, 126, 66), .8); a0 = r.random(); w = r.uniform(.008, .013); sq = r.uniform(.5, .95); m = r.uniform(.82, 1.05); zc[0] += .0002
                    face([(e[0] + math.cos(a0 + j * TAU / 9) * w, e[1] + math.sin(a0 + j * TAU / 9) * w * sq) for j in range(9)], lin((230, 230, 216), m), zc[0]); zc[0] += .0001; face([(e[0] + math.cos(j) * w * .38, e[1] + math.sin(j) * w * .38 * sq) for j in range(6)], lin((206, 176, 74), m), zc[0])
        elif cell == 9:
            # 작은 그림 넷(한강): 왼쪽 아래 개망초 꽃차례, 오른쪽 아래 황화코스모스 꽃, 왼쪽 위 베어 누운 마른 풀, 오른쪽 위 짧게 깎인 풀
            [r.random() for _ in range(120)]; S0 = r.getstate()      # 뒤 칸의 그림이 바뀌지 않게 예전 그림이 쓰던 난수만큼 넘기고, 다 그린 뒤 되돌린다
            def bloom(x, y, w, sq, n, col, eye, m, tooth=0):
                a0 = r.uniform(0, 6.3); zc[0] += .0004
                for j in range(n):
                    a, b = a0 + j * TAU / n, a0 + (j + .94) * TAU / n; zc[0] += .00002; k = m * r.uniform(.86, 1.06) * (.93 + .1 * math.sin(a)); c = (a + b) / 2; face([(x, y), (x + math.cos(a) * w * .86, y + math.sin(a) * w * .86 * sq), (x + math.cos(c) * w * (1 - tooth), y + math.sin(c) * w * (1 - tooth) * sq), (x + math.cos(b) * w * .86, y + math.sin(b) * w * .86 * sq)], lin(col, k), zc[0])
                zc[0] += .0001; face([(x + math.cos(j) * w * eye[3], y + math.sin(j) * w * eye[3] * sq) for j in range(6)], lin(eye[:3], m), zc[0])
            ox, oy = X + .25, Y + .012
            for i in range(11):
                s = curve(ox, oy, 1.57 + (i - 5) * .15 + r.uniform(-.05, .05), r.uniform(.27, .40), (5 - i) * .05, 6); stem(s, .0028, .0016, (112, 126, 62), .75)
                for k in (2, 3, 4): v = r.random(); blade(*s[k], 1.57 + r.choice([-1, 1]) * r.uniform(.4, 1), r.uniform(.04, .07), .24, (98 + v * 36, 118 + v * 30, 50), .7)
                for q in range(6): e = (min(X + .475, max(X + .025, s[-1][0] + r.gauss(0, .032))), min(Y + .475, s[-1][1] + r.uniform(-.03, .055))); stem([s[-2], e], .0013, .001, (124, 134, 72), .8); bloom(*e, r.uniform(.0095, .0145), r.uniform(.5, .95), 9, (236, 236, 224), (214, 182, 70, .40), r.uniform(.86, 1.05))
            ox = X + .75
            for i, (dx, h, w) in enumerate(((-.13, .27, .048), (.02, .37, .052), (.14, .30, .046), (-.05, .19, .040), (.10, .15, .036), (-.16, .41, .034))):
                s = curve(ox + dx * .3, oy, 1.57 - dx * 1.9, h, dx * 1.2, 7); stem(s, .0030, .0020, (104, 124, 58), .8); x, y = min(X + .95 - w * .4, max(X + .55 + w * .4, s[-1][0])), s[-1][1]
                for k in (2, 4): v = r.random(); [blade(*s[k], 1.57 + q, .05, .16, (80 + v * 30, 112 + v * 30, 44), .7, shape='lance') for q in (-1, -.5, .5, 1)]
                bloom(x, y, w, (.62, .85, .5, .9, .7, .45)[i], 8, ((250, 142, 22), (246, 124, 16), (252, 160, 34))[i % 3], (150, 84, 14, .24), 1.0, .06); bloom(x, y + .001, w * .56, (.62, .85, .5, .9, .7, .45)[i], 8, (236, 112, 12), (138, 80, 16, .4), .96)
            for i in range(210):
                f = i / 210; a = r.choice([-1, 1]) * 1.57 + r.gauss(0, .55); l = r.uniform(.12, .30); x = X + .25 + r.uniform(-.17, .17) * (1 - .3 * abs(math.sin(a))) - math.cos(a) * l / 2; y = Y + .75 + r.uniform(-.15, .15) - math.sin(a) * l / 2; s = [(min(X + .488, max(X + .012, px)), min(Y + .988, max(Y + .512, py))) for px, py in curve(x, y, a, l, r.gauss(0, .5), 6)]; v = r.random(); g_ = r.random() < .10
                stem(s, r.uniform(.0016, .0036), .0009, (150 + v * 20, 150 + v * 20, 88) if g_ else (168 + v * 50, 144 + v * 48, 98 + v * 42), .40 + .62 * f)
            for i in range(170):
                f = i / 170; x = X + .75 + r.gauss(0, .10); s = [(min(X + .988, max(X + .512, px)), min(Y + .985, max(Y + .505, py))) for px, py in curve(min(X + .93, max(X + .57, x)), Y + .508, 1.57 + r.gauss(0, .42), r.uniform(.16, .44) * (1.05 - .35 * f), r.gauss(0, 1.1), 7)]; v = r.random(); dry = r.random() < .16
                stem(s, r.uniform(.0030, .0052), .0008, (172 + v * 20, 158 + v * 20, 100) if dry else (120 + v * 46, 140 + v * 32, 46 + v * 18), .40 + .62 * f)
            r.setstate(S0)
        elif cell == 10:
            # 담을 타고 늘어진 담쟁이: 위는 촘촘하고 아래로 갈수록 가닥이 갈라진다(한강 지점 23)
            for i in range(9):
                x = X + .12 + .76 * i / 8 + r.uniform(-.04, .04); l = r.uniform(.5, .97); s = curve(x, Y + .99, -1.57 + r.uniform(-.16, .16), l, r.uniform(-.3, .3), 26); stem(s, .004, .0015, (104, 88, 62), .8)
                for k in range(27):
                    for q in range(3 if k < 12 else 2): v = r.random(); f = r.random(); blade(s[k][0] + r.uniform(-.035, .035), s[k][1] + r.uniform(-.02, .02), -1.57 + r.uniform(-.9, .9), r.uniform(.05, .082), r.uniform(.72, .95), (78 + v * 44, 102 + v * 42, 40 + v * 16), .45 + .6 * f, fold=.82)
        elif cell == 12:
            # 칡(남한강 10·70): 덩굴을 따라 크고 둥근 잎이 세 장씩 달린다. 앞쪽 잎일수록 밝다
            for i in range(11):
                f = i / 10; s = curve(X + r.uniform(.2, .8), Y + r.uniform(.03, .4), 1.57 + r.uniform(-.8, .8), r.uniform(.4, .62), r.uniform(-.8, .8), 9); stem(s, .0045, .002, (104, 112, 58), .5 + .3 * f)
                for k in (1, 3, 5, 7, 9):
                    d = 1.57 + r.uniform(-1.1, 1.1); v = r.random(); l = r.uniform(.095, .14); c = [min(X + .97 - l, max(X + .03 + l, s[k][0])), min(Y + .97 - l, max(Y + .03 + l * .3, s[k][1]))]
                    for q in (-1, 1, 0): blade(c[0], c[1], d + q * 1.15, l * (1 if q == 0 else .86), r.uniform(.80, .95), (92 + v * 42, 128 + v * 34, 46 + v * 18), (.42 + .56 * f) * r.uniform(.86, 1.1), fold=.90, shape='round')
        elif cell == 14:
            # 비탈의 아까시·싸리 덤불: 깃꼴잎 가지(참고 자료 46·49 오른쪽)
            M_ = curve(*o, 1.57, .9, r.uniform(-.3, .3), 10); stem(M_, .008, .003, (112, 96, 66), .8)
            for i in range(13): s = curve(*M_[min(10, 1 + i * 9 // 12)], 1.57 + (1 if i % 2 else -1) * r.uniform(.45, 1.25), r.uniform(.30, .42) * (1.1 - i * .03), -(1 if i % 2 else -1) * r.uniform(.2, .8), 9); stem(s, .003, .0015, (120, 122, 62), .8); pinnate(s, 1, .058, .5, ((102, 40), (120, 38), (40, 16)), .5 + .55 * i / 13)
        elif cell == 16:
            # 비탈 아래를 덮은 마른 풀: 가는 줄기가 위에서 휘어 늘어진다(참고 자료 40)
            for i in range(230):
                f = i / 230; sd = r.choice([-1, 1]); a = 1.57 - sd * r.uniform(.05, .75); s = curve(o[0] + r.gauss(0, .16), Y + r.uniform(.01, .14), a, r.uniform(.45, .95), -sd * r.uniform(.6, 2.6), 11); g_ = r.random(); v = r.random()
                stem(s, r.uniform(.0022, .0042), .001, (128 + v * 24, 134 + v * 20, 66) if g_ < .12 else (150 + v * 46, 130 + v * 44, 96 + v * 38), .42 + .58 * f * r.uniform(.75, 1.1))
        elif cell == 17:
            # 비탈의 가는 풀과 쑥: 가는 풀잎 사이에 잔잎 달린 줄기와 마른 줄기가 섞인다(참고 자료 40)
            for i in range(190):
                f = i / 190; dry = r.random() < .22; y = r.random(); s = curve(o[0] + r.gauss(0, .19), Y + .01, 1.57 + r.gauss(0, .34), r.uniform(.35, .92) * (1.05 - .3 * f), r.gauss(0, 1.1), 9)
                stem(s, r.uniform(.003, .0056), .001, (178 + y * 20, 160 + y * 18, 112) if dry else (108 + y * 46, 126 + y * 34, 48 + y * 20), .42 + .6 * f)
                if i % 7 == 0:
                    for k in range(3, 10):
                        for sd in (-1, 1):
                            for q in range(2): v = r.random(); blade(*s[k], 1.57 + sd * r.uniform(.4, 1.4), r.uniform(.035, .065), .36, (104 + v * 44, 126 + v * 34, 46 + v * 16), .5 + .5 * f + r.uniform(-.08, .1))
        elif cell == 18:
            # 비탈의 작은 관목: 휘어진 가는 가지에 잔잎이 성기게 달린다. 사이로 뒤가 보인다(참고 자료 40)
            for i in range(17):
                a = 1.57 + (i - 8) * .13 + r.uniform(-.1, .1); s = curve(o[0] + (i - 8) * .014, Y + .01, a, r.uniform(.5, .95), r.uniform(-.7, .7), 12); stem(s, .0045, .0018, (126, 108, 78), r.uniform(.6, .95)); f = r.random()
                for k in [k for k in range(3, 13) for _ in range(2)]:
                    q = curve(*s[k], a + r.choice([-1, 1]) * r.uniform(.4, 1.3), r.uniform(.05, .14), 0, 4); stem(q, .002, .0012, (126, 112, 76), .75)
                    for p in q[1:]:
                        for _ in range(2): v = r.random(); blade(*p, r.uniform(0, 6.3), r.uniform(.018, .032), r.uniform(.5, .7), (118 + v * 50, 134 + v * 36, 44 + v * 16), .46 + .4 * f + .02 * k + r.uniform(-.08, .1))
        elif cell == 19:
            # 비탈의 키 큰 풀: 가는 줄기 끝에 흰 잔꽃과 마른 이삭(참고 자료 40 의 흰 점)
            for i in range(60): y = r.random(); s = curve(o[0] + r.gauss(0, .16), Y + .01, 1.57 + r.gauss(0, .25), r.uniform(.3, .6), r.gauss(0, 1), 7); stem(s, .0045, .001, (112 + y * 40, 128 + y * 30, 52), .45 + .4 * i / 60)
            for i in range(26):
                s = curve(o[0] + r.gauss(0, .12), Y + .01, 1.57 + r.uniform(-.3, .3), r.uniform(.62, .94), r.uniform(-.5, .5), 10); white = i % 2; stem(s, .003, .0014, (128, 132, 72) if white else (176, 156, 108), .8)
                for k in range(2, 8): y = r.random(); blade(*s[k], 1.57 + r.choice([-1, 1]) * r.uniform(.5, 1.1), r.uniform(.06, .1), .16, (112 + y * 36, 130 + y * 26, 54), .6)
                for q in range(16 if white else 9):
                    e = (s[-1][0] + r.gauss(0, .032), s[-1][1] + r.gauss(0, .02)) if white else (s[-1][0] + r.gauss(0, .009), s[-1][1] - q * .013); blade(*e, r.uniform(0, 6.3) if white else 1.57 + r.uniform(-.5, .5), .013 if white else .022, .9 if white else .3, (226, 226, 208) if white else (186, 164, 116), r.uniform(.8, 1.05))
        elif cell == 20:
            # 길섶의 토끼풀과 짧은 풀, 흰 꽃(참고 자료 49)
            for i in range(120): y = r.random(); s = curve(o[0] + r.gauss(0, .24), Y + .01, 1.57 + r.gauss(0, .4), r.uniform(.25, .72), r.gauss(0, .9), 7); stem(s, .0055, .0014, (104 + y * 44, 126 + y * 34, 46 + y * 18), .42 + .5 * i / 120)
            for i in range(120):
                f = i / 120; x, y = o[0] + r.gauss(0, .24), Y + .08 + .5 * r.random() * (1 - .3 * f); a0 = r.uniform(0, 6.3); v = r.random(); stem([(x + r.uniform(-.02, .02), y - .08), (x, y)], .002, .0016, (110, 124, 56), .55)
                for q in range(3): blade(x, y, a0 + q * TAU / 3, r.uniform(.036, .055), .85, (82 + v * 46, 112 + v * 42, 44 + v * 18), .45 + .55 * f)
            for i in range(13):
                x, y = o[0] + r.gauss(0, .2), Y + r.uniform(.46, .8); stem([(x + r.uniform(-.03, .03), y - .3), (x, y)], .0028, .0022, (124, 136, 70), .85); m = r.uniform(.82, 1.05)
                for w, c in ((.021, (186, 184, 150)), (.016, (222, 218, 196)), (.009, (238, 236, 222))): zc[0] += .0002; face([(x + math.cos(j * TAU / 11) * w * (1 + .16 * (j % 2)), y + .003 + math.sin(j * TAU / 11) * w * .85 * (1 + .16 * (j % 2))) for j in range(11)], lin(c, m), zc[0])
        elif cell == 21:
            # 부들(참고 자료 50): 곧은 긴 잎이 빽빽하다. 갈색 이삭은 참고 자료에서 두셋만 보여 넣지 않았다
            for i in range(120):
                f = i / 120; y = r.random(); dry = r.random() < .10; s = curve(o[0] + r.gauss(0, .17), Y + .01, 1.57 + r.gauss(0, .11), r.uniform(.6, .95) * (1.02 - .22 * f), r.gauss(0, .28) + (r.choice((-1, 1)) * 1.1 if r.random() < .16 else 0), 10)
                stem(s, r.uniform(.0050, .0085), .0014, (176, 158, 96) if dry else (96 + y * 50, 122 + y * 36, 50 + y * 22), .36 + .62 * f)
        elif cell == 22:
            # 갈대잎(참고 자료 51): 밝은 줄기에서 긴 잎이 한쪽으로 휘어 눕는다
            for i in range(38):
                f = i / 38; M_ = curve(o[0] + r.gauss(0, .2), Y + .01, 1.57 + r.gauss(0, .16), r.uniform(.5, .82) * (1.04 - .2 * f), r.gauss(0, .3), 10); stem(M_, .0042, .002, (126, 138, 66), .5 + .4 * f)
                for k in range(1, 11): y = r.random(); sd = 1 if (k + i) % 2 else -1; sd = sd if r.random() < .7 else 1; stem(curve(*M_[k], 1.57 - sd * r.uniform(.25, .7), r.uniform(.2, .36), -sd * r.uniform(.4, 1.5), 7), r.uniform(.0034, .0054), .001, (112 + y * 50, 138 + y * 34, 48 + y * 22), .4 + .035 * k + .28 * f)
        elif cell == 23:
            # 대나무 잔가지(참고 자료 42): 노란 연두의 가는 잎이 마디마다 부채로 모여 늘어진다
            M_ = curve(*o, 1.57, .88, r.uniform(-.3, .3), 11); stem(M_, .005, .002, (168, 154, 82), .85)
            for i in range(17):
                k = 1 + i * 10 // 16; sd = 1 if i % 2 else -1; s = curve(*M_[k], 1.57 - sd * r.uniform(.5, 1.1), r.uniform(.16, .3) * (1.2 - .05 * k), -sd * r.uniform(.1, .7), 6); stem(s, .0024, .0014, (160, 150, 78), .8)
                for j in (2, 3, 4, 5, 6):
                    d = math.atan2(s[j][1] - s[j - 1][1], s[j][0] - s[j - 1][0])
                    for q in range(3): v = r.random(); blade(*s[j], d + (q - 1) * r.uniform(.4, .8) - sd * .15, r.uniform(.085, .14), r.uniform(.15, .2), (142 + v * 46, 146 + v * 32, 44 + v * 18), .5 + .5 * i / 17 + r.uniform(-.08, .1), shape='lance')
        elif cell == 24:
            # 곰솔 잔가지(참고 자료 5·6): 가지 끝마다 바늘잎이 병솔처럼 빽빽하게 모인다
            M_ = curve(*o, 1.57, .74, r.uniform(-.2, .2), 10); S = [M_] + [curve(*M_[1 + i], 1.57 - (1 if i % 2 else -1) * r.uniform(.6, 1.0), r.uniform(.30, .42) * (1.1 - .08 * i), (1 if i % 2 else -1) * r.uniform(.2, .6), 7) for i in (0, 1, 3, 4, 6)]
            for i, s in enumerate(S): stem(s, .010 if i == 0 else .006, .004, (112, 88, 66), .7)
            for i, s in sorted(enumerate(S), key=lambda q: -q[0]):
                n = len(s) - 1; k0 = 6 if i == 0 else 3
                for j in range(170 if i == 0 else 95):
                    t = r.random() ** .8 * (n - k0) + k0; k = min(n - 1, int(t)); x, y = s[k][0] + (s[k + 1][0] - s[k][0]) * (t - k), s[k][1] + (s[k + 1][1] - s[k][1]) * (t - k); d = math.atan2(s[k + 1][1] - s[k][1], s[k + 1][0] - s[k][0]); a = d + r.choice([-1, 1]) * r.uniform(.05, 1.15); v = r.random()
                    stem(curve(x, y, a, r.uniform(.10, .17), r.uniform(-.2, .2), 3), .0030, .0010, (74 + v * 44, 90 + v * 40, 52 + v * 26), .36 + .66 * j / 170 * (1 if i == 0 else 1.7))
        elif cell == 25:
            # 가까이 서는 성긴 나무의 잔가지(참고 자료 26): 깃꼴로 달린 잔잎이 끝에서 늘어지고 가지가 드러난다
            M_ = curve(*o, 1.57, .92, r.uniform(-.35, .35), 12); stem(M_, .005, .002, (112, 98, 76)); S = [M_] + [curve(*M_[2 + i], 1.57 - (1 if i % 2 else -1) * r.uniform(.6, 1.0), r.uniform(.26, .42) * (1.1 - .05 * i), -(1 if i % 2 else -1) * r.uniform(.1, .8), 10) for i in range(9)]
            for i, s in enumerate(S):
                if i: stem(s, .003, .0014, (120, 108, 78), .9)
                for k in range(4 if i == 0 else 2, len(s)):
                    for sd in (-1, 1):
                        if r.random() < .16: continue
                        d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0]); v = r.random(); blade(*s[k], d + sd * r.uniform(.7, 1.2), r.uniform(.045, .07), r.uniform(.38, .5), (118 + v * 46, 136 + v * 32, 48 + v * 16), .62 + .46 * r.random())
        elif cell == 26:
            # 여러 잎이 섞인 덤불(남한강 10·70·81): 어두운 안쪽 위에 잔잎 가지, 둥근 잎, 세 갈래 잎이 겹친다
            for i in range(34):
                f = i / 34; kind = i % 4; a = 1.57 + r.uniform(-.85, .85) * (1 - .3 * f); s = curve(o[0] + r.uniform(-.18, .18), Y + r.uniform(.01, .28), a, r.uniform(.35, .68), r.uniform(-.7, .7), 10); stem(s, .0034, .0015, (108, 92, 62), .4 + .4 * f); m = .30 + .72 * f
                for k in range(2, 11):
                    for sd in (-1, 1):
                        if r.random() < .12: continue
                        d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0]); v = r.random(); mm = m * r.uniform(.8, 1.16)
                        if kind == 0: blade(*s[k], d + sd * r.uniform(.6, 1.2), r.uniform(.05, .075), r.uniform(.4, .52), (72 + v * 44, 104 + v * 38, 40 + v * 18), mm)
                        elif kind == 1: blade(*s[k], d + sd * r.uniform(.5, 1.3), r.uniform(.055, .085), r.uniform(.66, .85), (88 + v * 42, 112 + v * 34, 42 + v * 16), mm)
                        elif kind == 2: [blade(*s[k], d + sd * .9 + q * .75, r.uniform(.045, .065), .5, (64 + v * 40, 98 + v * 36, 42 + v * 18), mm * r.uniform(.9, 1.1)) for q in (-1, 0, 1)]
                        else: blade(*s[k], d + sd * r.uniform(.5, 1.1), r.uniform(.08, .12), .24, (92 + v * 44, 114 + v * 34, 50 + v * 18), mm, shape='lance')
        elif cell == 27:
            # 벚나무 잔가지(남한강): 작고 갸름한 잎이 끝이 뾰족하게 늘어진다. 가지는 어둡다
            M_ = curve(*o, 1.57, .88, r.uniform(-.3, .3), 11); S = [M_] + [curve(*M_[1 + i], 1.57 - (1 if i % 2 else -1) * r.uniform(.5, .95), r.uniform(.28, .44) * (1.1 - .05 * i), -(1 if i % 2 else -1) * r.uniform(.1, .7), 9) for i in range(9)]
            for i, s in enumerate(S):
                stem(s, .007 if i == 0 else .0036, .002, (70, 58, 50), .9)
                for k in range(3 if i == 0 else 2, len(s)):
                    for q in range(3):
                        if r.random() < .14: continue
                        d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0]); v = r.random(); blade(*s[k], d + r.choice([-1, 1]) * r.uniform(.3, 1.3), r.uniform(.075, .115), r.uniform(.36, .46), (70 + v * 48, 100 + v * 40, 38 + v * 18), .46 + .56 * r.random(), shape='lance')
        elif cell == 28:
            # 작은 그림 넷(104~107): 칡잎 한 벌(큰 잎 세 장) 둘, 엉킨 덩굴 줄기, 칡 아래 그늘진 잎
            r.seed(928)
            def leaflet(x, y, a, l, col, m):
                blade(x, y, a, l, .92, col, m, fold=.88, shape='round'); ca, sa = math.cos(a), math.sin(a)
                for k in range(1, 5):
                    for sd in (-1, 1): u, v = l * (.12 + .17 * k), l * (.30 - .045 * k); stem([(x + ca * u * .72, y + sa * u * .72), (x + ca * (u + v * .5) - sa * sd * v, y + sa * (u + v * .5) + ca * sd * v)], .0011, .0006, [min(255, v_ * 1.14 + 8) for v_ in col], m)
            for q in (0, 1):
                x, y = X + .25 + .5 * q, Y + .17; stem([(x + .02 - .05 * q, Y + .012), (x, y)], .0035, .0025, (122, 132, 66), .8)
                for sd in (-1, 1): v = r.random(); leaflet(x + sd * .008, y - .01, 1.57 - sd * (1.22 - .12 * q), .225, (92 + v * 22, 124 + v * 20, 46 + v * 10), .86 + .1 * r.random())
                v = r.random(); leaflet(x, y, 1.57 + (.12 - .24 * q), .285, (98 + v * 20, 130 + v * 18, 48 + v * 10), 1)
            for i in range(120):
                f = i / 120; a = r.choice((0, 3.14)) + r.gauss(0, .75); l = r.uniform(.18, .46); s = curve(X + .25 + r.gauss(0, .10) - math.cos(a) * l / 2, Y + .75 + r.gauss(0, .10) - math.sin(a) * l / 2, a - .5, l, r.gauss(0, 1.5), 9); s = [(px, py) for px, py in s if X + .016 < px < X + .484 and Y + .516 < py < Y + .984]; v = r.random(); w = r.uniform(.0014, .0050); len(s) > 2 and stem(s, w, w * .6, (112 + v * 44, 102 + v * 42, 90 + v * 40), .34 + .66 * f)
            for i in range(46):
                f = i / 46; v = r.random(); l = r.uniform(.12, .17); a = r.uniform(0, 6.3); x = min(X + .97 - l, max(X + .53 + l, X + .75 + r.gauss(0, .11))); y = min(Y + .97 - l, max(Y + .53 + l, Y + .75 + r.gauss(0, .11))); leaflet(x, y, a, l, (74 + v * 30, 104 + v * 26, 42 + v * 12), .4 + .4 * f)
        elif cell in (29, 30):
            # 큰 나무의 잔가지. 29 느티나무: 잔잎이 층층이 겹친 짙은 가지. 30 포플러: 세모꼴 잎이 위로 선 가지에 빽빽하다
            r.seed(900 + cell); pop = cell == 30; M_ = curve(*o, 1.57, .92, r.uniform(-.2, .2), 14); stem(M_, .006, .002, (96, 84, 66), .8); S = [M_]
            for i in range(15): k = 1 + i * 11 // 14; sd = 1 if i % 2 else -1; S.append(curve(*M_[k], 1.57 - sd * (r.uniform(.35, .7) if pop else r.uniform(.6, 1.15)), r.uniform(.30, .44) * (1.12 - .05 * k), sd * r.uniform(-.1, .5) * (-1 if pop else 1), 9)); stem(S[-1], .003, .0012, (100, 90, 66), .7)
            Q = [(s[k], math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0])) for i, s in enumerate(S) for k in range(3 if i == 0 else 1, len(s)) for _ in range(3)]; r.shuffle(Q)
            for i, (p, d) in enumerate(Q):
                b = d + r.choice((-1, 1)) * r.uniform(.4, 1.3); q = r.uniform(0, .05); v = r.random(); f = i / len(Q); blade(p[0] + math.cos(b) * q, p[1] + math.sin(b) * q, b + r.uniform(-.4, .4), r.uniform(.050, .070) if pop else r.uniform(.048, .078), r.uniform(.8, 1.0) if pop else r.uniform(.42, .54), (70 + v * 42, 96 + v * 38, 40 + v * 18) if not pop else (76 + v * 42, 100 + v * 36, 46 + v * 20), .42 + .62 * f)
        elif cell == 31:
            # 버드나무 가지(한강 7): 가는 가지가 위에서 아래로 늘어지고 좁은 잎이 가지를 따라 붙는다. 카드의 아래쪽(v=0)이 매달린 곳
            r.seed(931)
            for i in range(17):
                f = i / 17; s = curve(X + .10 + .80 * ((i * .618) % 1), Y + .012, 1.57 + r.uniform(-.10, .10), r.uniform(.62, .95), r.uniform(-.22, .22), 22); stem(s, .0028, .0010, (128, 122, 66), .7)
                for k in range(1, len(s)):
                    for sd in (-1, 1): v = r.random(); d = math.atan2(s[k][1] - s[k - 1][1], s[k][0] - s[k - 1][0]); blade(*s[k], d + sd * r.uniform(.25, .75), r.uniform(.062, .095), r.uniform(.17, .23), (96 + v * 42, 120 + v * 34, 52 + v * 20), .5 + .5 * f + r.uniform(-.1, .1), shape='lance')
        elif cell in (32, 33):
            # 가까이서 보는 큰 나무의 잔가지. 29(느티나무)와 27(벚나무)보다 잎을 절반 크기로 세 배 넘게 그리고, 잎의 방향을 가지와 상관없이 섞는다
            r.seed(900 + cell); ch = cell == 33; tw, lf = ((70, 58, 50), (70, 100, 38)) if ch else ((96, 84, 66), (70, 96, 40)); M_ = curve(*o, 1.57, .90, r.uniform(-.25, .25), 14); stem(M_, .0055, .002, tw, .8); S = [M_]
            for i in range(16): k = 1 + i * 11 // 15; sd = 1 if i % 2 else -1; S.append(curve(*M_[k], 1.57 - sd * r.uniform(.55, 1.2), r.uniform(.34, .47) * (1.12 - .05 * k), sd * r.uniform(-.3, .7), 10)); stem(S[-1], .0026, .0010, tw, .75)
            Q = [s[k] for i, s in enumerate(S) for k in range(3 if i == 0 else 1, len(s)) for _ in range(5 if ch else 9)]; r.shuffle(Q)
            for i, p in enumerate(Q):
                b, q = r.uniform(0, TAU), .044 * r.random() ** .7; a = r.uniform(0, TAU); v = r.random(); f = i / len(Q); blade(p[0] + math.cos(b) * q, p[1] + math.sin(b) * q, a, r.uniform(.038, .058) if ch else r.uniform(.026, .042), r.uniform(.42, .52) if ch else r.uniform(.46, .58), (lf[0] + v * 46, lf[1] + v * 39, lf[2] + v * 18), .42 + .62 * f)
        elif cell > 33: continue
        else:
            # 덤불 안쪽: 갈색 잔가지와 그늘진 잎
            for i in range(26): s = curve(X + r.uniform(.2, .8), Y + r.uniform(.05, .5), 1.57 + r.uniform(-.9, .9), r.uniform(.3, .55), r.uniform(-.6, .6), 6); stem(s, .008, .003, (112, 90, 64), r.uniform(.5, .95)); [blade(*s[k], r.uniform(0, 6.3), .085, .42, (86, 88, 38), r.uniform(.5, .9)) for k in range(2, 7) for _ in range(2)]
    m = bpy.data.meshes.new('atlas'); m.from_pydata(P, [], F); a = m.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); i = 0
    for f, c in zip(m.polygons, C):
        for l in f.loop_indices: a.data[l].color = (*c, 1)
    o = bpy.data.objects.new('atlas', m); S = bpy.data.scenes.new('atlas'); S.collection.objects.link(o); mt = bpy.data.materials.new('atlas'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); e, q, z = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeVertexColor'); z.layer_name = 'c'; nt.links.new(z.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], q.inputs[0]); m.materials.append(mt)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = ROWS; cam.location = (2, ROWS / 2, zc[0] + 1); cam.data.clip_end = zc[0] + 9; S.collection.objects.link(cam); S.camera = cam
    S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 24; S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 2048, 512 * ROWS, 100; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = f'{work}/leaves.png'
    bpy.ops.render.render(write_still=True, scene='atlas'); bpy.data.scenes.remove(S); bpy.data.objects.remove(o); bpy.data.objects.remove(cam)

fence(0).save('fence_0'); fence(1).save('fence_1'); TIMBER = dict(BAY=1.5, KERB=.15, POST=.09, RAIL=(.275, .54, .796, 1.028, 1.26), TOP=1.26, KW=.17, RH=.088, RT=.036); fence(0, **TIMBER).save('timber_0'); fence(1, **TIMBER).save('timber_1'); fence(0, GATE=True, **TIMBER).save('gate_0'); fence(1, GATE=True, **TIMBER).save('gate_1')
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animations=False, export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_skins=False, export_morph=False); print('SIZE', path, os.path.getsize(path))
def pack(path):
    """노멀 i8, uv u16, 정점 색 u8 로 줄여 다시 담는다(KHR_mesh_quantization). 위치와 순서는 그대로"""
    import json, struct
    f = open(path, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + n]); b = f[28 + n:]; out, V_ = bytearray(), []
    kind = {}
    for m in j['meshes']:
        for p in m['primitives']:
            for k, i in p['attributes'].items(): kind[i] = k
    for i, a in enumerate(j['accessors']):
        v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]; x = np.frombuffer(b, dt, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c); k = kind.get(i, ''); stride = None
        if k == 'NORMAL': x = np.hstack([np.round(x * 127), np.zeros((len(x), 1))]).astype(np.int8); a.update(componentType=5120, normalized=True); stride = 4
        elif k == 'TEXCOORD_0' and x.min() >= 0 and x.max() <= 1: x = np.round(x * 65535).astype(np.uint16); a.update(componentType=5123, normalized=True); stride = 4
        elif k == 'COLOR_0' and dt == np.uint16: x = np.round(x / 257.).astype(np.uint8); a.update(componentType=5121, normalized=True); stride = 4
        out += b'\0' * (-len(out) % 4); w = {'buffer': 0, 'byteOffset': len(out), 'byteLength': x.nbytes, 'target': 34963 if not k else 34962}; w.update({'byteStride': stride} if stride else {}); a['bufferView'] = len(V_); a.pop('byteOffset', 0); V_.append(w); out += x.tobytes()
    out += b'\0' * (-len(out) % 4); j['bufferViews'] = V_; j['buffers'] = [{'byteLength': len(out)}]; j['extensionsUsed'] = j['extensionsRequired'] = ['KHR_mesh_quantization']; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out); print('SIZE', path, os.path.getsize(path))
# 난간은 따로 담는다. 마지막 인수로 fence 를 주면 난간만 만든다
export(os.path.join(os.path.dirname(out), 'ara-fence.glb')); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
if ONLY: sys.exit()
leaves()
sign('round').save('sign_round'); sign('plate').save('sign_plate'); grate().save('grate')
for v in range(4):
    for name, T in (('spire', ginkgo(11 + v * 7, v % 2 == 1)), ('slim', zelkova(131 + v * 5, True)), *((('lawn', zelkova(31 + v * 5, False)),) if v < 2 else ())):
        for lod in range(3): g = Geo(); wood(g, T, lod, .2); cards(g, T, lod, spin=.85 if name == 'lawn' else .5); g.save(f'{name}_{v}_{lod}')
def pine(seed):
    """곰솔 숲의 나무(참고 자료 5·6): 아래까지 가지가 달린 갸름한 원뿔. 층층이 난 가지가 끝에서 위로 들리고 끝마다 바늘잎 뭉치가 선다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .55 + ph) * .012 * i / 12, .96 * i / 12, math.cos(i * .5 + ph) * .012 * i / 12)) for i in range(13)], .0135, .002); y, w0 = .11, r.uniform(.25, .31)
    while y < .93:
        u = (y - .15) / .8; m = r.choice((4, 5, 5)); a1 = r.uniform(0, TAU)
        for q in range(m):
            a = a1 + q * TAU / m + r.uniform(-.35, .35); ln = w0 * (1 - u) ** .72 * (.72 + .28 * min(1, u * 5 + .3)) * r.uniform(.7, 1.15) + .035; e = -.12 + .75 * u + r.uniform(-.1, .1); P = T.limb(T.arc(at(trunk, min(1, y / .96)), a, ln, e, e + .55, 6, .15), .0046 * (1 - .6 * u), .0014)
            for k in range(max(2, round(ln / .031))):
                t = .34 + .62 * (k + r.uniform(.1, .9)) / max(2, round(ln / .031)); d = (at(P, min(1, t + .1)) - at(P, t)).normalized(); sd = 1 if k % 2 else -1; b = a + sd * r.uniform(.4, 1.0); T.leaf(at(P, t), d * .5 + V((math.cos(b), r.uniform(.25, .8), math.sin(b))) * .7, .108 * r.uniform(.75, 1.25) * (1 - .25 * u), 24, min(1, .36 + .5 * t + .22 * u))
            T.leaf(at(P, .9), (P[-1] - P[-2]).normalized() + V((0, .4, 0)), .125 * r.uniform(.85, 1.15) * (1 - .25 * u), 24, min(1, .72 + .3 * u))
        y += r.uniform(.055, .085)
    for q in range(3): a = q * 2.1; T.leaf(trunk[-1], (math.cos(a) * .45, 1, math.sin(a) * .45), .10, 24, 1)
    return T
def openly(seed, cell=25, size=.088, n=9, dense=5, thick=1.):
    """가까이 서는 성긴 나무(참고 자료 26-건물1): 낮게 갈라진 가지가 활처럼 뻗어 드러나고 잔잎은 바깥 끝에만 달린다. 벚나무도 같은 뼈대에 잎과 수를 달리한다"""
    T = Tree(seed); r = T.r; T.dk = .24 if cell == 27 else 1; a0 = r.uniform(0, TAU); fork = .27 if cell == 27 else r.uniform(.27, .33); trunk = T.limb([V((math.sin(i * 1.2 + a0) * .008, fork * i / 5, math.cos(i * 1.1 + a0) * .008)) for i in range(6)], .0135 * thick, .0105 * thick); mid = V((0, .62, 0))
    for i in range(n):
        f = i % 3 / 2; a = a0 + i * 2.39996 + r.uniform(-.3, .3); e = .70 + .62 * f + r.uniform(-.08, .08); ln = (.44 + .22 * f) * r.uniform(.86, 1.08)
        if cell == 27: e = .92 + .54 * f + r.uniform(-.06, .06); ln = (.46 + .20 * f) * r.uniform(.94, 1.04)      # 벚나무는 곧은 줄기 위에서 비스듬히 뻗어 오른다
        P = T.limb(T.arc(at(trunk, r.uniform(.7, 1)), a, ln, e + .06, e - (.42 if cell == 27 else .50) + .25 * f, 8, .25), .0066 * thick, .0014)
        for k in range(7):
            t = .30 + .68 * (k + r.uniform(0, .8)) / 7; b = a + (1 if k % 2 else -1) * r.uniform(.45, 1.2); Q = T.limb(T.arc(at(P, min(.98, t)), b, (.145 if cell == 27 else .19) * r.uniform(.65, 1.2) * (1.15 - .4 * t), r.uniform(-.1, .8), r.uniform(-.5, .3), 5), .0022 * thick, .0007)
            for q in range(dense): p = at(Q, min(1, .32 + .68 * (q + r.uniform(.3, .9)) / dense)); c = p - mid; g_ = r.uniform(0, TAU); T.leaf(p, (Q[-1] - Q[0]).normalized() + V((math.cos(g_), r.uniform(-.7, .35), math.sin(g_))) * .75, size * r.uniform(.75, 1.2), cell, min(1, .42 + min(.4, c.length) * .95 + max(-.1, c.y) * .6))
        T.leaf(P[-1], P[-1] - P[-2], size, cell, 1)
    return T
def budded(seed):
    """참고 자료 50 의 길가 나무: 곧은 줄기의 셋째 마디부터 긴 가지가 비스듬히 오르고, 가지를 따라 잎 뭉치가 촘촘하다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .9 + ph) * .003 * i / 10, i / 14 * .985, math.cos(i * .7 + ph) * .003 * i / 10)) for i in range(15)], .0074, .0009); n = 13; k = 0
    for i in range(n):
        u = i / (n - 1); y = .31 + .62 * u ** .9; a = i * 2.39996 + r.uniform(-.5, .5); ln = (.215 * (1 - u) ** .6 + .035) * r.uniform(.6, 1.2); e = r.uniform(.25, .75); P = T.limb(T.arc(at(trunk, y / .985), a, ln, e, e + r.uniform(-.1, .35), 6, .25), .0024 * (1 - .5 * u), .0006); m = max(2, round(ln / .023))
        for q in range(m):
            t = .16 + .84 * (q + .5 + r.uniform(-.3, .3)) / m; d = (at(P, min(1, t + .1)) - at(P, max(0, t - .1))).normalized(); b = r.uniform(0, TAU); T.leaf(at(P, min(1, t)), d * .5 + V((math.cos(b), r.uniform(-.1, .8), math.sin(b))) * .7, .046 * r.uniform(.75, 1.25), k % 2, .62 + .36 * t); k += 1
        for q in range(2 if ln > .09 else 0):
            Q = T.limb(T.arc(at(P, r.uniform(.3, .75)), a + r.choice((-1, 1)) * r.uniform(.5, 1.1), ln * r.uniform(.3, .5), r.uniform(.1, .7), r.uniform(.2, .9), 4), .0010, .0004)
            for t in (.3, .65, 1): T.leaf(at(Q, t), Q[-1] - Q[0] + V((0, r.uniform(-.03, .03), 0)), .044 * r.uniform(.75, 1.2), k % 2, .9); k += 1
    for i in range(12): a = r.uniform(0, TAU); T.leaf(at(trunk, r.uniform(.40, .97)), (math.cos(a), .7, math.sin(a)), .044 * r.uniform(.7, 1.1), i % 2, .7)
    T.leaf(trunk[-1], UP, .05, 0, 1); return T
def snarl(seed=77):
    """엉킨 마른 가지(참고 자료 35·36 비탈): 잎 없이 바랜 잿빛 줄기가 아래로 휘어 얽힌다. 폭과 높이 1"""
    T = Tree(seed); r = T.r
    for i in range(15):
        a = i * 2.39996 + r.uniform(-.4, .4); e = r.uniform(.5, 1.25); P = T.limb(T.arc((r.uniform(-.14, .14), -.05, r.uniform(-.14, .14)), a, r.uniform(.8, 1.25), e, e - r.uniform(1.2, 2.2), 8, .5), .0062, .0016)
        for k in range(7): t = r.uniform(.3, .95); Q = T.limb(T.arc(at(P, t), a + r.uniform(-1.4, 1.4), r.uniform(.2, .48), r.uniform(-.5, .9), r.uniform(-1, .5), 5, .5), .0032, .0009)
    T.flat = True; return T
def mown():
    """베어 낸 마른 풀(한강 3·7·9): 볏짚빛 풀이 납작하게 누워 이리저리 쏠린다. 폭 1.2, 높이는 그대로 납작하다"""
    T = Tree(91); r = T.r
    for i in range(9): a = i * 2.39996; d = .34 * (i / 9) ** .5; b = r.uniform(0, TAU); T.tw.append((V((math.cos(a) * d - math.cos(b) * .34, .05 + .05 * r.random(), math.sin(a) * d - math.sin(b) * .34)), V((math.cos(b), r.uniform(.02, .30), math.sin(b))).normalized(), r.uniform(.62, .85), 102, .7 + .3 * r.random(), i / 9, r.uniform(0, TAU), r.random()))
    return T
def posy(seed, leaf, head, n, wide, up, size):
    """꽃밭의 포기: 밑은 잎줄기(leaf), 위는 저마다 다른 키로 기운 꽃차례(head) n 장. 꽃은 윗면에만 흩어진다"""
    T = Tree(seed); r = T.r; m = 5
    for i in range(m): a = i * 2.39996; d = wide * .7 * (i / m) ** .5; T.tw.append((V((math.cos(a) * d, -.04, math.sin(a) * d)), V((r.uniform(-.2, .2), 1, r.uniform(-.2, .2))).normalized(), r.uniform(.72, .9), leaf if leaf < 100 else 17, .66 + .2 * r.random(), .2 * i / m, r.uniform(0, TAU), r.random()))
    for i in range(n): a = i * 2.39996 + r.uniform(-.4, .4); d = wide * ((i + .5) / n) ** .5; b = r.uniform(0, TAU); T.tw.append((V((math.cos(a) * d, (up - size * .45) * r.uniform(.8, 1.12), math.sin(a) * d)), V((math.cos(b) * .5, 1, math.sin(b) * .5)).normalized(), size * r.uniform(.8, 1.15), head, 1, i / n * .999, r.uniform(0, TAU), r.random()))
    return T
def privet(seed=93):
    """짙은 산울타리 떨기(한강 9·39·40): 땅까지 잎이 찬 덤불. 옆으로 누운 잔가지가 층을 이루고 위로 새순이 삐죽 솟는다. 폭과 높이 1"""
    T = Tree(seed); r = T.r; n = 118
    for i in range(n):
        a = i * 2.39996 + r.uniform(-.3, .3); y = .04 + .86 * ((i * .618) % 1); f = r.uniform(.72, 1.05); w = .50 * (1 - max(0, y - .45) ** 2 * 1.6) * f; b = a + r.uniform(-.8, .8); T.leaf((math.cos(a) * w * .62, y, math.sin(a) * w * .62), (math.cos(b), r.uniform(-.05, .6), math.sin(b)), .25 * r.uniform(.8, 1.2), 27 if i % 4 else 3, min(1, (.20 + .84 * y) * (.35 + .65 * f)))
    for i in range(16): a = i * 2.4; w = .4 * r.random() ** .5; T.leaf((math.cos(a) * w, .76 + .1 * r.random(), math.sin(a) * w), (r.uniform(-.35, .35), 1, r.uniform(-.35, .35)), .24 * r.uniform(.8, 1.2), 27, 1)
    for i in range(22): a = i * 2.4; c = r.uniform(.05, .65); b = r.uniform(0, TAU); T.leaf((math.cos(a) * .24, c, math.sin(a) * .24), (math.cos(b), .5, math.sin(b)), .32, 27, .10)
    return T
def young(seed):
    """길가에 새로 심은 느티나무(한강 13·14, 키 5.5m 기준): 줄기는 셋째 마디까지 맨몸으로 곧고, 비스듬히 오른 가지마다 잔잎이 깃처럼 촘촘히 달려 끝이 처진다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .8 + ph) * .006 * i / 12, .90 * i / 12, math.cos(i * .7 + ph) * .006 * i / 12)) for i in range(13)], .0092, .0016); n = 23; mid = V((0, .6, 0))
    for i in range(n):
        u = i / (n - 1); y = .30 + .56 * u ** .95; a = i * 2.39996 + r.uniform(-.4, .4); ln = (.36 * (1 - u) ** .55 * (.50 + .50 * min(1, u * 4)) + .07) * r.uniform(.78, 1.12); e = .42 + .5 * u + r.uniform(-.12, .12); P = T.limb(T.arc(at(trunk, y / .90), a, ln, e + .15, e - .25, 7, .2), .0040 * (1 - .5 * u), .0009)
        for k in range(max(3, round(ln / .036))):
            m = max(3, round(ln / .036)); t = .16 + .8 * (k + r.uniform(.1, .9)) / m; b = a + (1 if k % 2 else -1) * r.uniform(.5, 1.2); Q = T.arc(at(P, t), b, .115 * r.uniform(.6, 1.2), r.uniform(.0, .6), r.uniform(-.9, -.1), 4)
            for q in range(3): p = at(Q, min(1, (q + r.uniform(.4, 1)) / 3)); c = p - mid; g_ = r.uniform(0, TAU); T.leaf(p, (Q[-1] - Q[0]).normalized() + V((math.cos(g_), r.uniform(-.7, .3), math.sin(g_))) * .7, .094 * r.uniform(.75, 1.2), 25, min(1, .34 + min(.4, V((c.x, 0, c.z)).length) * 1.5 + max(-.1, c.y) * .5))
        T.leaf(P[-1], P[-1] - P[-2], .085, 25, 1)
    for i in range(3): a = i * 2.1; T.leaf(trunk[-1], (math.cos(a) * .4, 1, math.sin(a) * .4), .09, 25, 1)
    return T
def sapcherry(seed, m, open_):
    """새로 심은 벚나무(북한강 3·6·8·9, 키 4~6m): 가는 줄기가 1m 안팎에서 둘셋으로 갈라져 V 자로 벌어지고, 드문 가지마다 끝이 처진 잎이 뭉친다.
    m 은 갈라진 줄기 수. open_ 은 옆으로 벌어진 정도(3·8번은 1, 좁게 선 6번은 0)"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); fork = r.uniform(.25, .30); trunk = T.limb([V((math.sin(i * 1.1 + a0) * .007, fork * i / 5, math.cos(i * 1.3 + a0) * .007)) for i in range(6)], .0125, .0100); L = []
    for i in range(m):
        a = a0 + i * TAU / m + r.uniform(-.35, .35); e = (1.14 if open_ else 1.28) + r.uniform(-.08, .08); L.append((T.limb(T.arc(trunk[-1] - UP * .012, a, (.70 if i == 0 else .64) * r.uniform(.96, 1.04), e - .14, e + .22, 7, .14), .0074, .0014), a))
    T.main = 1 + m; mid = V((0, .5, 0)); per = 21 // m
    for P, a in L:
        for k in range(per):
            u = (k + r.uniform(.2, .8)) / per; t = .10 + .86 * u; b = a + (1 if k % 2 else -1) * r.uniform(.5, 2.7); ln = ((.33 if open_ else .20) * (1 - .62 * u)) * r.uniform(.7, 1.15); Q = T.limb(T.arc(at(P, t), b, ln, .75, r.uniform(-.25, .15), 5, .3), .0028 * (1 - .45 * u), .0008); c_ = max(3, round(ln / .035))
            for q in range(c_):
                f = .26 + .74 * (q + r.uniform(.2, .9)) / c_; x = at(Q, min(1, f))
                for _ in range(2): g_ = r.uniform(0, TAU); d = (Q[-1] - Q[0]).normalized() * .8 + V((math.cos(g_), r.uniform(-.65, .25), math.sin(g_))) * .8; T.leaf(x, d, .098 * r.uniform(.75, 1.2), 27, min(1, .40 + .9 * min(.45, (x - mid).length) + .25 * max(-.2, x.y - .5)))
        T.leaf(P[-1], P[-1] - P[-2], .09, 27, 1); T.leaf(P[-2], (math.cos(a), .3, math.sin(a)), .085, 27, .9)
    hi = max(p.y + .05 for p, *_ in T.tw); k = 1 / hi; T.tw = [(p * k, d, z * k, *x) for p, d, z, *x in T.tw]; T.limbs = [([p * k for p in P], a * k, b * k) for P, a, b in T.limbs]; T.dk = .8; return T
def birch(seed):
    """자작나무(북한강 9, 키 8~10m): 희고 곧은 외줄기, 셋째 마디부터 가늘고 짧은 가지가 위로 서고 끝이 살짝 처진다. 잎이 작고 성겨 하늘이 비친다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .6 + ph) * .010 * i / 12, .97 * i / 12, math.cos(i * .5 + ph) * .010 * i / 12)) for i in range(13)], .0082, .0012); n = 28
    for i in range(n):
        u = i / (n - 1); y = .26 + .66 * u; a = i * 2.39996 + r.uniform(-.5, .5); ln = (.20 * (1 - u) ** .6 * (.6 + .4 * min(1, u * 4)) + .035) * r.uniform(.7, 1.2); P = T.limb(T.arc(at(trunk, y / .97), a, ln, 1.12 + r.uniform(-.15, .15), r.uniform(.45, .95), 5, .3), .0021 * (1 - .5 * u), .0005); m = max(3, round(ln / .017))
        for k in range(m):
            t = .22 + .78 * (k + r.uniform(.1, .9)) / m; b = r.uniform(0, TAU); p = at(P, min(1, t)); w = r.uniform(.010, .034); q = p + V((math.cos(b) * w, r.uniform(-.02, .012), math.sin(b) * w)); T.leaf(q, V((math.cos(b), r.uniform(-1.0, .35), math.sin(b))), .060 * r.uniform(.7, 1.25), 25, min(1, .55 + 2.2 * V((q.x, 0, q.z)).length + .15 * u))
    for i in range(3): T.leaf(trunk[-1] - UP * .015 * i, (math.cos(i * 2.1) * .4, 1, math.sin(i * 2.1) * .4), .05, 25, 1)
    T.white = True; return T
def drape(seed=95):
    """칡이 고르게 덮은 비탈(아라 43·70): 15cm 안팎의 큰 잎이 세 장씩 겹쳐 땅까지 덮은 낮은 둔덕. 실제 크기(폭 1.35m, 두께 0.75m)로 만들고 내보낼 때 폭과 높이를 1로 맞춘다"""
    T = Tree(seed); r = T.r; n, core = 76, 9; T.fit = (1.35, .75)
    for i in range(n + core):
        in_ = i >= n; a = i * 2.39996 + r.uniform(-.3, .3); c = (((i * .618) % 1) ** .72) if not in_ else r.random(); h = (1 - c ** 2.4) ** (1 / 2.4); o = V((math.cos(a) * h, c * 1.1 + .25, math.sin(a) * h)).normalized(); lift = r.random(); p = V((math.cos(a) * h * .68, .02 + c * .68, math.sin(a) * h * .68)) * (r.uniform(.66, .74) if in_ else .86 + .2 * lift)
        t = V((r.gauss(0, 1), r.gauss(0, .7) - .5, r.gauss(0, 1))); t = (t - o * t.dot(o)).normalized(); z = .62 if in_ else .325 * r.uniform(.82, 1.16); T.leaf(p - t * z * .45, t + o * (0 if in_ else r.uniform(-.25, .75)), z, 107 if in_ else 104 + i % 2, .30 if in_ else (.26 + .66 * lift + r.uniform(-.06, .10)) * (.74 + .26 * c))
    return T
def tangle(seed=97):
    """엉킨 굵은 덩굴 줄기(아라 43): 잎이 거의 없는 회갈색 줄기가 옆으로 눕고 휘어 덩어리를 이룬다. 폭 1.7m, 높이 0.9m 일 때 줄기 굵기 1~4cm"""
    T = Tree(seed); r = T.r
    def hold(P):
        out = []
        for p in P: k = ((abs(p.x) / .56) ** 2.2 + (max(0, p.y) / .98) ** 2.2 + (abs(p.z) / .56) ** 2.2) ** (1 / 2.2); q = p / max(1, k); q.y = max(-.03, q.y); out.append(q)
        return out
    for i in range(66):
        big = i < 26; a = i * 2.39996 + r.uniform(-.4, .4); d = r.uniform(.05, .42); y = r.uniform(.15, .92); ln = r.uniform(.8, 1.3) if big else r.uniform(.4, .8); e = r.uniform(-.3, .8); b = a + r.choice((-1, 1)) * r.uniform(1.2, 2.6)
        r0 = r.uniform(.0062, .0115) if i < 8 else r.uniform(.0036, .0072) if big else r.uniform(.0016, .0030); T.limb(hold(T.arc((math.cos(a) * d, y, math.sin(a) * d), b, ln, e, e - r.uniform(.3, 1.7), 8 if big else 5, .75)), r0, r0 * .5)
    for i in range(26):
        in_ = i > 15; a = i * 2.39996; c = r.uniform(.1, .95); h = (1 - c ** 2.2) ** .45; o = V((math.cos(a) * h, c * .8, math.sin(a) * h)).normalized(); p = V((math.cos(a) * h * .5, c * .92, math.sin(a) * h * .5)) * (.72 if in_ else .9); t = V((r.gauss(0, 1), r.gauss(0, .3), r.gauss(0, 1))); t = (t - o * t.dot(o)).normalized(); T.leaf(p - t * .27, t, .56, 106, .22 if in_ else .62)
    for i in range(5): a = i * 2.4 + r.random(); c = r.uniform(.3, .9); h = (1 - c ** 2.2) ** .45; o = V((math.cos(a) * h * .53, c * .93, math.sin(a) * h * .53)); T.leaf(o, V((r.gauss(0, 1), -.4, r.gauss(0, 1))), .16, 104 + i % 2, 1)
    return T
def cloud(T, c, rx, ry, m, z, cell, shade):
    """가지 끝의 잎 뭉치: 납작한 타원 안에 잔가지 m 장. 위쪽 잎은 밝고 아래는 어둡다"""
    r = T.r
    for i in range(m):
        a = i * 2.39996 + r.uniform(-.5, .5); q = ((i + .5) / m) ** .5; y = r.uniform(-1, 1) * (1 - q * .5); p = c + V((math.cos(a) * rx * q, y * ry, math.sin(a) * rx * q)); d = V((math.cos(a) * .7, .15, math.sin(a) * .7)) + V((r.gauss(0, .5), r.gauss(0, .5), r.gauss(0, .5)))
        T.leaf(p - d.normalized() * z * .4, d, z * r.uniform(.75, 1.25), cell, max(.14, min(1, shade + .20 * y + r.uniform(-.09, .09))))
def broad(seed, spread):
    """큰 넓은잎나무(한강 7·9·39·40). 높이 1. 잎 뭉치를 울퉁불퉁한 수관 위에 놓고 갈라진 가지로 잇는다. 뭉치 사이로 하늘이 조금 비친다.
    둥근 느티나무는 땅 가까이까지 둥글고, spread 는 기운 줄기 위에 납작한 수관이 옆으로 퍼진다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, TAU); fork = r.uniform(.26, .32) if spread else r.uniform(.17, .23); lean = r.uniform(.05, .10) if spread else r.uniform(0, .03); RX, RY, CY = (.56, .23, .70) if spread else (.42, .38, .57); n, m = (70, 13) if spread else (88, 13); l2, l3 = r.uniform(.08, .20), r.uniform(.06, .15); p2, p3 = r.uniform(0, TAU), r.uniform(0, TAU)
    trunk = T.limb([V((math.cos(ph) * lean * (i / 6) ** 1.5 + math.sin(i * 1.4 + ph) * .005, fork * i / 6, math.sin(ph) * lean * (i / 6) ** 1.5 + math.cos(i * 1.2 + ph) * .005)) for i in range(7)], .0165, .0115); top = trunk[-1]; mid = V((top.x * 1.5, CY, top.z * 1.5)); C = []
    for i in range(n):
        y = 1 - 1.86 * (i + .5) / n; a = i * 2.39996 + r.uniform(-.25, .25); h = max(0, 1 - y * y) ** .5; k = (1 if i % 3 else r.uniform(.45, .75)) * r.uniform(.89, 1.02) * (1 + l2 * math.sin(2 * a + p2) + l3 * math.sin(3 * a + p3 + 2 * y)); low = .55 if spread and y < 0 else 1; C.append((mid + V((math.cos(a) * h * RX, y * RY * low, math.sin(a) * h * RX)) * k, k * (.5 + .5 * h), y))
    L, tops = [], []
    for i in range(9 if spread else 10):      # 굵은 가지: 갈라진 자리에서 수관 안쪽까지
        a = ph + i * 2.39996 + r.uniform(-.25, .25); u = (i * .618) % 1; e = (.55 + .85 * u) if spread else (.35 + 1.1 * u); q = V((math.cos(a) * math.cos(e) * RX * .74, 0, math.sin(a) * math.cos(e) * RX * .74)) + V((mid.x, CY - RY * .35 + RY * 1.0 * u, mid.z)); s = at(trunk, r.uniform(.72, 1)); L.append(T.limb([s.lerp(q, k / 7) + V((r.uniform(-.008, .008), .10 * math.sin(math.pi * k / 7) * (1 - u), r.uniform(-.008, .008))) for k in range(8)], .0078 * r.uniform(.7, 1.15), .0020))
    if spread:      # 안쪽 뭉치(셋에 하나)는 굵은 가지의 중간부터 가지를 따라 놓는다. 가지가 드러나고 잎이 끝에만 몰리지 않게 한다
        for j, i in enumerate(range(0, n, 3)):
            t = (.34, .60, .84)[j // 9 % 3] + r.uniform(-.08, .08); w = r.uniform(0, TAU); c = at(L[j % 9], t) + V((math.cos(w) * .055, r.uniform(-.012, .050), math.sin(w) * .055)); C[i] = (c, .35 + .5 * t, max(-.7, min(.9, (c.y - mid.y) / RY)))
    for c, far, y in C:
        s = min((p for P in L for p in P[2:]), key=lambda p: (p - c).length + max(0, p.y - c.y) * 1.5); d = c - s
        if d.length > .05: T.limb([s, s + d * .35 + UP * .02, s + d * .7 + UP * .02 + V((r.uniform(-.012, .012), 0, r.uniform(-.012, .012))), c], .0029, .0009)
        b0 = len(T.tw); cloud(T, c, r.uniform(.080, .118), r.uniform(.034, .054), m, .072, 32, .26 + .30 * min(1, far) + .24 * y * (1 if y > 0 else .7) + .08)
        tops += [q_[0].y for q_ in T.tw[b0:]]
        # 뭉치의 잎이 공중에 떠 보이지 않게, 밑동을 잔가지로 당기고 바깥으로 뻗게 한다. 뭉치의 겉 크기는 그대로다
        Q = T.limbs[-1][0] if d.length > .05 else [s, c]
        for i in range(b0, len(T.tw)):
            p_, d_, z_, *x = T.tw[i]; tip = p_ + d_ * z_; q = min((at(Q, t / 8) for t in range(3, 9)), key=lambda v: (v - p_).length); o = q + (p_ - q) * .16; g_ = tip - o; T.tw[i] = (o, (g_.normalized() + d_ * .25).normalized(), max(z_ * .95, min(z_ * 1.18, g_.length)), *x)
    hi = max(tops) + .04; k = 1 / hi; T.tw = [(p * k, d, z * k, *x) for p, d, z, *x in T.tw]; T.limbs = [([p * k for p in P], a * k, b * k) for P, a, b in T.limbs]; T.dk = .62; T.big = True; return T
def poplar(seed):
    """길가의 곧고 좁은 포플러(한강 7 왼쪽): 줄기가 끝까지 곧고 짧은 가지가 위로 선다. 폭은 높이의 1/3"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .8 + ph) * .006, .95 * i / 12, math.cos(i * .7 + ph) * .006)) for i in range(13)], .0105, .0014); n = 40; mid = V((0, .5, 0))
    for i in range(n):
        u = i / (n - 1); y = .17 + .74 * u; a = i * 2.39996 + r.uniform(-.5, .5); ln = (.23 * math.sin(math.pi * min(1, .22 + .80 * u)) ** .8 + .03) * r.uniform(.72, 1.15); e = r.uniform(.75, 1.05); P = T.limb(T.arc(at(trunk, y / .95), a, ln, e, e + .25, 5, .25), .0026 * (1 - .5 * u), .0008); m = max(3, round(ln / .027))
        for k in range(m):
            t = .22 + .78 * (k + r.uniform(.2, .9)) / m; b = r.uniform(0, TAU); p = at(P, min(1, t)); T.leaf(p, (P[-1] - P[0]).normalized() + V((math.cos(b), r.uniform(-.3, .8), math.sin(b))) * .75, .056 * r.uniform(.7, 1.25), 30, min(1, .30 + 3.4 * V((p.x, 0, p.z)).length + .25 * u + r.uniform(-.06, .06)))
    for i in range(3): T.leaf(trunk[-1] - UP * .02 * i, (math.cos(i * 2.1) * .3, 1, math.sin(i * 2.1) * .3), .07, 30, 1)
    T.dk = .8; return T
def weeping(seed):
    """둥근 버드나무(한강 7 오른쪽): 짧은 줄기에서 굵은 가지가 갈라져 오르고, 휘어 넘어간 가지마다 잔가지가 아래로 늘어져 수관이 둥글고 밑이 너덜너덜하다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, TAU); fork = .24; trunk = T.limb([V((math.sin(i * 1.1 + ph) * .010 + .03 * (i / 6) ** 2, fork * i / 6, math.cos(i * 1.3 + ph) * .010)) for i in range(7)], .022, .016); n = 11
    for i in range(n):
        f = (i * .618) % 1; a = ph + i * 2.39996 + r.uniform(-.3, .3); e = .70 + .75 * f; ln = (.46 + .16 * f) * r.uniform(.85, 1.1); P = T.limb(T.arc(at(trunk, r.uniform(.8, 1)), a, ln, e + .15, e - 1.25, 9, .3), .0095 * r.uniform(.7, 1.1), .0018)
        for k in range(7):
            t = .34 + .66 * (k + r.uniform(.1, .9)) / 7; b = a + (1 if k % 2 else -1) * r.uniform(.5, 1.4); Q = T.limb(T.arc(at(P, min(.98, t)), b, r.uniform(.09, .17), .5, -.7, 4, .3), .0026, .0009)
            for q in range(6):
                p = at(Q, r.uniform(.25, 1)); w = r.uniform(0, TAU); far = V((p.x, 0, p.z)).length / .40; T.leaf(p + UP * .02, (math.cos(w) * .38, -1, math.sin(w) * .38), r.uniform(.11, .20) * (.8 + .4 * min(1, far)), 31, max(.2, min(1, .16 + .44 * min(1, far) + .42 * p.y + r.uniform(-.08, .08))))
            c = Q[1]; T.leaf(c, (math.cos(b), .35, math.sin(b)), .11, 31, min(1, .3 + .7 * c.y))
    top = max(p.y + .03 for p, *_ in T.tw); k = 1 / top; T.tw = [(p * k, d, z * k, *x) for p, d, z, *x in T.tw]; T.limbs = [([p * k for p in P], a * k, b * k) for P, a, b in T.limbs]; T.dk = .75; T.big = True; return T
def river(seed, form):
    """강변의 큰 나무(한강 83·85·86·89, 여름 잎). 높이 1. 잎이 가지를 따라 뭉쳐 위로 둥글게 퍼지고 뭉치 사이로 하늘이 비친다.
    vase 는 낮게 갈라진 가지가 부챗살로 올라 둥근 것(83·89), wide 는 폭이 키와 비슷한 것(86), tall 은 휜 줄기가 끝까지 오르고 옆가지가 층층이 난 것(85)"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); L = []
    if form == 'tall':
        trunk = T.limb([V((math.cos(a0) * x, y, math.sin(a0) * x)) for x, y in ((0, 0), (-.008, .10), (-.026, .20), (-.060, .29), (-.072, .38), (-.076, .50), (-.094, .62), (-.112, .74), (-.104, .85), (-.112, .95))], .0185, .0030); n = 13
        for i in range(n):
            u = i / (n - 1); a = a0 + i * 2.39996 + r.uniform(-.4, .4); ln = (.33 - .19 * u) * (.50 + .50 * min(1, u * 3.4)) * r.uniform(.88, 1.10); e = .34 + .58 * u; L.append((T.limb(T.arc(at(trunk, .42 + .56 * u), a, ln, e - .12, e + .30, 7, .3), .0072 * (1 - .55 * u), .0014), a, 5))
        L.append((T.limb(T.arc(trunk[-1], a0, .07, 1.3, 1.2, 4), .0030, .0010), a0, 3))
    else:
        wide = form == 'wide'; fork = r.uniform(.24, .28) if wide else r.uniform(.25, .31); trunk = T.limb([V((math.sin(i * 1.2 + a0) * .007 + .012 * (i / 6) ** 2, fork * i / 6, math.cos(i * 1.4 + a0) * .007)) for i in range(7)], .0175, .0135); n = 18 if wide else 12; RX, RY, CY = (.45, .39, .61) if wide else (.33, .41, .59)
        for i in range(n):
            f = (i + .5) / n; a = a0 + i * 2.39996 + r.uniform(-.2, .2); e = (.40 if wide else .62) + (1.08 if wide else .88) * f; o = at(trunk, r.uniform(.78, 1)); q, w, h = math.cos(e) / RX, math.sin(e) / RY, (o.y - CY) / RY; ln = (-w * h + math.sqrt((w * h) ** 2 - (q * q + w * w) * (h * h - 1))) / (q * q + w * w) * r.uniform(.86, .97); # 가지 끝이 둥근 수관 면에 닿는 길이
            L.append((T.limb(T.arc(o, a, ln, e - .06, e + (.05 if wide else .02), 8, .22), .0088 * r.uniform(.75, 1.1), .0014), a, 7))
    ends = []
    for P, a, m in L:
        ln = sum((q - p_).length for p_, q in zip(P, P[1:]))
        for k in range(m):
            t = .34 + .62 * (k + r.uniform(.15, .85)) / m; b = a + (1 if k % 2 else -1) * r.uniform(.5, 1.5); s_ = ln * r.uniform(.24, .40) * (1.15 - .55 * t) + .03; Q = T.limb(T.arc(at(P, t), b, s_, r.uniform(.25, .75), r.uniform(.0, .7), 4, .35), .0030, .0008); ends.append((Q[-1], .78 + .22 * r.random())); ends.append((at(Q, .5), .62))
        ends.append((P[-1], 1.05))
    top = max(c.y for c, _ in ends); mx = sum(c.x for c, _ in ends) / len(ends); mz = sum(c.z for c, _ in ends) / len(ends); mid = V((mx, .56, mz)); m = max(4, round(1050 / len(ends)))
    for c, q in ends:
        d = c - mid; far = min(1, V((d.x / (.46 if form == 'wide' else .34), d.y / .42, d.z / (.46 if form == 'wide' else .34))).length); w = .62 if form == 'wide' else .85; cloud(T, c, r.uniform(.052, .078) * q * w, r.uniform(.034, .052) * q * w, m, .064, 29, .24 + .34 * far + .30 * max(-.5, d.y / .45))
    hi = max(p.y + .035 for p, *_ in T.tw); k = 1 / hi; T.tw = [(p * k, d, z * k, *x) for p, d, z, *x in T.tw]; T.limbs = [([p * k for p in P], a * k, b * k) for P, a, b in T.limbs]; T.dk = .62; T.fine = True; return T
def patch(seed, cells, n, wide, lean, size):
    """비탈을 덮는 낮은 포기: 카드 n 장을 둥글게 벌려 세운다. 폭 1.3m 안팎, 높이는 size"""
    T = Tree(seed); r = T.r
    for i in range(n): a = i * 2.39996 + r.uniform(-.2, .2); d = wide * (i / n) ** .5; T.tw.append((V((math.cos(a) * d, -.04, math.sin(a) * d)), V((math.cos(a) * lean + r.uniform(-.1, .1), 1, math.sin(a) * lean + r.uniform(-.1, .1))).normalized(), size * r.uniform(.8, 1.15), cells[i % len(cells)], .62 + .3 * r.random(), i / n * .999, r.uniform(0, TAU), r.random()))
    return T
def layer(seed=52):
    """비탈의 층진 덤불(참고 자료 49 오른쪽): 가지가 옆으로 누워 층을 이루고 층 사이는 어둡다. 폭과 높이 1"""
    T = Tree(seed); r = T.r
    for i in range(26):
        a = i * 2.39996 + r.uniform(-.3, .3); y = .16 + .72 * ((i * .618) % 1); far = .56 * (1 - max(0, y - .3) ** 2 * 1.5) * r.uniform(.8, 1.1); O = V((math.cos(a), 0, math.sin(a)))
        P = T.limb([V((0, -.04, 0)) + O * .05, O * far * .3 + UP * y * .62, O * far * .62 + UP * y * .92, O * far + UP * (y + r.uniform(-.03, .03))], .008, .002)
        for k in range(6):
            t = .5 + .5 * (k + .5) / 6; b = a + (k % 3 - 1) * r.uniform(.5, .95); T.leaf(at(P, t) + UP * r.uniform(-.01, .04), (math.cos(b), r.uniform(-.18, .32), math.sin(b)), .27 * r.uniform(.8, 1.2), 14, (.30 + .70 * t ** 1.5) * (.5 + .5 * y))
    for i in range(18): a = i * 2.4; c = r.uniform(.05, .6); b = r.uniform(0, TAU); T.leaf((math.cos(a) * .3 * r.random(), c, math.sin(a) * .3 * r.random()), (math.cos(b), .5, math.sin(b)), .3, 15, .16)
    for i in range(9): a = i * .7 + r.random(); b = r.uniform(0, TAU); T.leaf((math.cos(a) * .18, .80 + r.uniform(-.05, .06), math.sin(a) * .18), (math.cos(b), .35, math.sin(b)), .25, 14, 1)
    return T
def bamboo(seed, tall):
    """tall 은 버팀대에 묶인 큰 대(키 5m 기준 폭 1.2m, 줄기는 시설 쪽이 세운다), 아니면 밑이 넓고 끝이 뾰족한 다발"""
    T = Tree(seed); r = T.r; n = 46 if tall else 84
    if not tall:
        for i in range(7): a = i * .9; T.limb([V((math.cos(a) * .06, -.03, math.sin(a) * .06)), V((math.cos(a) * .14, .45, math.sin(a) * .14)), V((math.cos(a) * .1, .95 - .06 * i, math.sin(a) * .1))], .006, .002)
    for i in range(n):
        a = i * 2.39996 + r.uniform(-.4, .4); y = (.2 + .78 * r.random()) if tall else (i + .5) / n * .93; w = .035 + .05 * r.random() if tall else (.44 * (1 - y) ** .75 + .03) * r.uniform(.45, 1.0); z = .085 * r.uniform(.7, 1.3) if tall else .27 * r.uniform(.8, 1.15) * (1 - .35 * y)
        T.leaf((math.cos(a) * w, y, math.sin(a) * w), (math.cos(a), r.uniform(-.1, .7) if tall else r.uniform(.5, 1.7), math.sin(a)), z, 23, .85 if tall else min(1, .34 + .5 * y + .5 * w))
    return T
for v in range(3):
    for name, T in (('pine', pine(301 + v * 7)), *((('budded', budded(601 + v * 7)), ('open', openly(401 + v * 9)), ('cherry', openly(501 + v * 9, 27, .062, 17, 8, 1.45)), ('young', young(701 + v * 9)), ('poplar', poplar(901 + v * 9)), ('weeping', weeping(951 + v * 9))) if v < 2 else ()), ('broad', broad(801 + v * 9, False)), ('spread', broad(851 + v * 9, True))):
        for lod in range(3): g = Geo(); wood(g, T, lod, .2); cards(g, T, lod, .3 if name == 'pine' else .35, spin=.85, upn=.45 if name in ('broad', 'spread', 'weeping') else .7); g.save(f'{name}_{v}_{lod}')
for name, T in (*((f'sapcherry_{v}', sapcherry(1001 + v * 7, (3, 3, 2)[v], v < 2)) for v in range(3)), *((f'birch_{v}', birch(1101 + v * 7)) for v in range(3)), *((f'river_{v}', river(1201 + v * 7, ('vase', 'vase', 'wide', 'tall')[v])) for v in range(4))):
    for lod in range(3): g = Geo(); wood(g, T, lod, .2, getattr(T, 'main', 1)); cards(g, T, lod, .35, spin=.85, upn=.45 if name[:5] == 'river' else .7); g.save(f'{name}_{lod}')
for name, T, o, un, sp in (('snarl', snarl(), V((0, .1, 0)), .5, 1), ('kudzu', bare(dome(151, 92, 14, (12, 12, 26, 12, 18), .34, .55, .72, (.0, .7), .10)), V((0, -.1, 0)), .8, 1), ('thicket', dome(131, 150, 34, (26, 27, 18, 26, 14), .26, .52, .9, (.1, 1.0), .07), V((0, .1, 0)), .5, 1), ('creeper', bare(dome(137, 84, 18, (26, 27, 26, 10), .36, .58, .62, (.05, .7), .06)), V((0, -.3, 0)), .9, 1), ('layer', layer(), V((0, .1, 0)), .9, .22), ('bamboo', bamboo(81, False), V((0, .2, 0)), .5, .8), ('culm', bamboo(82, True), V((0, .2, 0)), .7, .8), ('clover', patch(66, (20,), 8, .50, .85, .85), V((0, 0, 0)), 2.6, .8), ('cattail', patch(67, (21,), 6, .34, .10, 1.0), V((0, 0, 0)), 2.0, .8), ('reed', patch(68, (22,), 6, .36, .30, .98), V((0, 0, 0)), 2.2, .8), ('gold', patch(65, (8,), 6, .33, .32, .95), V((0, 0, 0)), 2.6, .8), ('thatch', patch(61, (16,), 6, .34, .5, .95), V((0, 0, 0)), 2.2, .8), ('sedge', patch(62, (17,), 6, .36, .3, .9), V((0, 0, 0)), 2.6, .8), ('bramble', patch(63, (18, 18, 17), 9, .40, .45, .9), V((0, 0, 0)), 1.8, .8), ('panicle', patch(64, (19, 17), 5, .30, .2, .98), V((0, 0, 0)), 2.6, .8), ('hedge', dome(71, 104, 34, (4,), .33), V((0, .1, 0)), .35, 1), ('mound', dome(23, 78, 26, (13,), .36, .54, .92, (-.1, .3), .2), V((0, .1, 0)), .35, 1), ('shrub', dome(47, 170, 40, (14, 14, 14, 2, 3), .25, .54, .88, (.1, .9), .34), V((0, .1, 0)), .45, 1), ('leggy', leggy(), V((0, .3, 0)), 1.0, 1),
        ('grass', tuft(6, 6, .9), V((0, 0, 0)), 3, .5), ('weed', tuft(7, 5, .95), V((0, 0, 0)), 3, .5), ('daisy', tuft(11, 4, .98), V((0, 0, 0)), 3, .5),
        ('mown', mown(), V((0, -2, 0)), 1, .06), ('stubble', patch(69, (103,), 7, .46, .55, .8), V((0, 0, 0)), 3, .8), ('fleabane', posy(70, 11, 100, 9, .34, .80, .34), V((0, 0, 0)), 2.6, .5), ('cosmos', posy(71, 104, 101, 5, .42, .74, .46), V((0, 0, 0)), 2.6, .4), ('privet', privet(), V((0, .2, 0)), .8, .3), ('drape', drape(), V((0, -.5, 0)), 1.2, 1), ('tangle', tangle(), V((0, .1, 0)), .5, 1)):
    for lod in range(3): g = Geo(); wood(g, T, lod, 2.2, 8 if name in ('snarl', 'tangle') and lod == 2 else 0); cards(g, T, lod, .3, o, un, sp, name in ('thatch', 'sedge', 'bramble', 'panicle', 'clover', 'cattail', 'reed', 'gold', 'mown', 'stubble', 'fleabane', 'cosmos')); g.p = [V((p.x / q[0], p.y / q[1], p.z / q[0])) for q in [getattr(T, 'fit', (1, 1))] for p in g.p]; g.save(f'{name}_{lod}')
# ---- 가로수와 강가 나무 (한강 끝 구간, 남한강)
def one(T, dk, pad=.03):
    """높이를 1로 맞춘다"""
    hi = max(p.y + pad for p, *_ in T.tw); k = 1 / hi; T.tw = [(p * k, d, z * k, *x) for p, d, z, *x in T.tw]; T.limbs = [([p * k for p in P], a * k, b * k) for P, a, b in T.limbs]; T.dk = dk; T.big = True; return T
def sprig(T, Q, m, z, cell, shade, droop=0., t0=.2, spread=.75):
    """잔가지를 따라 잎 카드 m 장을 붙인다. 밑동이 모두 가지 위에 있어 떠 보이는 잎이 없다"""
    r = T.r
    for k in range(m):
        t = min(1, t0 + (1 - t0) * (k + r.uniform(.2, .8)) / m); d = (at(Q, min(1, t + .15)) - at(Q, max(0, t - .15))).normalized(); s = 1 if k % 2 else -1; w = V((-d.z, 0, d.x)); T.leaf(at(Q, t), d * .8 + w * s * spread * r.uniform(.5, 1.2) + V((r.gauss(0, .15), r.uniform(-.25, .35) - droop, r.gauss(0, .15))), z * r.uniform(.78, 1.18), cell, max(.16, min(1, shade(at(Q, t)) + r.uniform(-.08, .08))))
    T.leaf(Q[-1] - (Q[-1] - Q[-2]) * .3, Q[-1] - Q[-2] + V((0, -droop * .02, 0)), z, cell, max(.16, min(1, shade(Q[-1]) + .05)))
def reach(o, e, RX, RY, CY):
    """o 에서 높낮이각 e 로 뻗은 가지가 둥근 수관 면에 닿는 길이"""
    q, w, h = math.cos(e) / RX, math.sin(e) / RY, (o.y - CY) / RY; return (-w * h + math.sqrt(max(0, (w * h) ** 2 - (q * q + w * w) * (h * h - 1)))) / (q * q + w * w)
def blossom(seed):
    """길가의 벚나무 줄(한강 171~175, 키 5~6m). 곧은 줄기가 키의 3할 남짓(2m쯤) 드러나고, 그 위에서 가지가 비스듬히 올라 옆으로 퍼진다. 수관 밑은 평평하고 폭은 키보다 조금 넓다"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); bare = .33 + r.uniform(-.01, .015); trunk = T.limb([V((math.sin(i * 1.1 + a0) * .006 * (1 + (i > 5) * 2), bare * i / 5 if i < 6 else bare + (i - 5) * .10, math.cos(i * .9 + a0) * .006 * (1 + (i > 5) * 2))) for i in range(10)], .0185, .0050); L = []; n = 11
    for i in range(n):
        f = ((i * .618) % 1); a = a0 + i * 2.39996 + r.uniform(-.2, .2); e = .30 + 1.05 * f; o = at(trunk, .50 + .24 * f + r.uniform(0, .05)); ln = reach(o, e, .50, .32, .62) * r.uniform(.90, 1.04); L.append((T.limb(T.arc(o, a, ln, e + .22, e - .20 * (1 - f), 6, .2), .0085 * r.uniform(.8, 1.1), .0016), a, ln))
    shade = lambda p: .20 + .62 * min(1, V((p.x, 0, p.z)).length / .46) + .42 * max(-.3, p.y - .62)
    for P, a, ln in L:
        for k in range(8):
            t = .24 + .74 * (k + r.uniform(.2, .8)) / 8; b = a + (1 if k % 2 else -1) * r.uniform(.55, 1.25); s = (.23 - .10 * t) * r.uniform(.8, 1.2); o = at(P, t); Q = T.limb(T.arc(o, b, s, r.uniform(-.1, 1.1), r.uniform(-.5, .3), 3, .3), .0024, .0008); sprig(T, Q, 8, .078, 33, shade, .22)
        sprig(T, P[2:], 8, .080, 33, shade, .15, .1)
    return one(T, .62)
def plane(seed):
    """길가의 플라타너스 줄(한강 150~152, 키 8~9m). 줄기가 끝까지 곧고 키의 2할 남짓 드러난다. 가지가 비스듬히 서서 수관이 좁고 높으며, 큰 잎이 뭉치로 달린다"""
    T = Tree(seed); r = T.r; ph = r.uniform(0, 6); trunk = T.limb([V((math.sin(i * .7 + ph) * .004, .95 * i / 10, math.cos(i * .6 + ph) * .004)) for i in range(11)], .0135, .0016); n = 27
    shade = lambda p: .26 + 2.5 * V((p.x, 0, p.z)).length + .22 * (p.y - .4)
    for i in range(n):
        u = i / (n - 1); y = .235 + .68 * u; a = i * 2.39996 + r.uniform(-.35, .35); w = (.62 + .38 * math.sin(math.pi * min(1, .15 + u * 1.1))) if u < .5 else 1 - (u - .5) ** 1.6 * 1.9; ln = max(.07, .30 * w * r.uniform(.88, 1.08)); e = r.uniform(.50, .75) + .25 * u; P = T.limb(T.arc(at(trunk, y / .95), a, ln, e, e + .22, 4, .25), .0034 * (1 - .5 * u), .0009); sprig(T, P, 7, .080, 30, shade, .0, .30, 1.0)
        for k in range(max(1, round(ln / .075))):
            t = .38 + .5 * (k + r.uniform(.1, .9)) / max(1, round(ln / .075)); Q = T.limb(T.arc(at(P, t), a + (1 if k % 2 else -1) * r.uniform(.6, 1.2), ln * r.uniform(.42, .62), r.uniform(-.1, .9), r.uniform(.2, .9), 3), .0016, .0006); sprig(T, Q, 5, .080, 30, shade, .05, .3, .9)
    for i in range(4): T.leaf(trunk[-1] - UP * .018 * i, (math.cos(i * 2.1) * .5, 1, math.sin(i * 2.1) * .5), .075, 30, 1)
    return one(T, .60)
def osier(seed):
    """키 큰 버드나무(한강 149·170, 남한강 7, 키 8~11m). 굵고 어두운 줄기가 곧게 서고 키의 3할 남짓에서 굵은 가지 넷이 가파르게 올라, 휘어 나간 가지마다 가는 가지가 발처럼 길게 늘어진다"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); trunk = T.limb([V((math.sin(i * 1.2 + a0) * .006, .35 * i / 5, math.cos(i + a0) * .006)) for i in range(6)], .0245, .0190); boughs = []
    for i in range(6):
        f = (0, .55, .2, .75, .35, 1)[i]; a = a0 + i * 2.39996 + r.uniform(-.2, .2); e = .86 + .62 * f; o = at(trunk, r.uniform(.84, 1)); P = T.limb(T.arc(o, a, reach(o, e, .29, .33, .62) * r.uniform(.94, 1.04), e + .14, e - .10, 7, .22), .0125 * r.uniform(.7, 1.05), .0028); boughs.append((P, a))
    for P, a in boughs:
        for k in range(5):
            t = .30 + .68 * (k + r.uniform(.2, .8)) / 5; b = a + (k * 2.4 if k > 2 else (-1, 1, .2)[k]) + r.uniform(-.4, .4); ln = (.25 - .10 * t) * r.uniform(.8, 1.2); Q = T.limb(T.arc(at(P, t), b, ln, 1.0, -.75, 5, .3), .0050 * (1 - .4 * t), .0011)
            for m in range(9):
                s = .18 + .82 * (m + r.uniform(.1, .9)) / 10; w = r.uniform(0, TAU); q = at(Q, min(1, s)) + V((math.cos(w), 0, math.sin(w))) * .018 * r.random(); L = min(q.y - r.uniform(.27, .60), r.choice((.08, .14, .22, .36)) * r.uniform(.8, 1.2)); far = min(1, V((q.x, 0, q.z)).length / .30); z = .105 * r.uniform(.8, 1.25); d = V((math.cos(w) * .10, -1, math.sin(w) * .10))
                j0 = r.uniform(-.1, .55)
                for h in range(max(1, round(L / (z * .76)))): T.leaf(q + d.normalized() * z * (.76 * h + (j0 if h else 0)), d + V((r.gauss(0, .05), 0, r.gauss(0, .05))), z * (1 - .08 * h), 31, max(.18, min(1, .20 + .42 * far + .40 * (q.y - .35) - .05 * h + r.uniform(-.07, .10))))
            T.leaf(at(Q, .35), (math.cos(b) * .5, -1, math.sin(b) * .5), .10, 31, .5)
        
        for h in range(9): g_ = a + h * 2.4; T.leaf(P[-1] - UP * .012 * h + V((math.cos(g_) * .02, .02, math.sin(g_) * .02)), (math.cos(g_) * .55, -1.4 if h > 2 else -.5, math.sin(g_) * .55), .095, 31, .95)
    return one(T, .30, .06)
def tier(seed, form):
    """소나무. form 0 은 휜 줄기가 비스듬히 서고 가지가 옆으로 길게 뻗어 납작한 층이 대여섯 보이고 층 사이로 하늘이 비치는 것(남한강 13), 1 은 층이 더 촘촘하고 위로 갈수록 좁은 것(남한강 75)"""
    T = Tree(seed); r = T.r; a0 = r.uniform(0, TAU); w = .035 if form == 0 else .010; lean = .20 if form == 0 else 0; trunk = T.limb([V((math.sin(i * .62 + a0) * w * i / 5 + lean * (i / 10) ** 1.2, .93 * i / 10, math.cos(i * .55 + a0) * w * i / 5)) for i in range(11)], .0190, .0030)
    ys = (.24, .37, .50, .63, .77, .89) if form == 0 else (.20, .31, .42, .53, .63, .73, .82, .90)
    for j, y in enumerate(ys):
        u = (y - ys[0]) / (ys[-1] - ys[0]); m = 3 if form == 0 else 4 if j < 6 else 3; a1 = a0 + j * 1.15
        for q in range(m):
            a = a1 + q * TAU / m + r.uniform(-.35, .35); ln = ((.52 - .27 * u ** 1.4) if form == 0 else (.30 - .20 * u)) * r.uniform(.72, 1.12); e = r.uniform(.02, .20) if form == 0 else .20 + .35 * u; P = T.limb(T.arc(at(trunk, min(1, (y + r.uniform(-.012, .012)) / .93)), a, ln, e + .15, e - .12 if form == 0 else e + .15, 5 if form == 0 else 4, .45 if form == 0 else .2), .0072 * (1 - .5 * u), .0016)
            for k in range(5 if form == 0 else 3):
                n_ = 5 if form == 0 else 3; t = .34 + .62 * (k + r.uniform(.1, .9)) / n_; b = a + (1 if k % 2 else -1) * r.uniform(.5, 1.2); Q = T.limb(T.arc(at(P, t), b, ln * r.uniform(.28, .46) + .02, .15, .35, 2, .4), .0022, .0009)
                for h in range(5):
                    f = .25 + .75 * (h + r.uniform(.3, 1)) / 5; g_ = r.uniform(0, TAU); T.leaf(at(Q, min(1, f)), V((math.cos(b), .0, math.sin(b))) * .45 + V((math.cos(g_) * .6, r.uniform(.25, .75), math.sin(g_) * .6)), (.096 if form == 0 else .092) * r.uniform(.8, 1.2), 24, min(1, .34 + .45 * f * t + .30 * y + r.uniform(-.08, .08)))
            for h in range(3): T.leaf(at(P, .78 + .11 * h), (P[-1] - P[-2]).normalized() + V((r.gauss(0, .3), .45, r.gauss(0, .3))), .088, 24, min(1, .62 + .35 * y))
    for i in range(9): g_ = i * 2.4; T.leaf(trunk[-1] - UP * .010 * i, (math.cos(g_) * .8, .8, math.sin(g_) * .8), .085, 24, 1)
    T.fine = True; return one(T, .55)
for name, T in (*((f'blossom_{v}', blossom(1301 + v * 7)) for v in range(2)), *((f'plane_{v}', plane(1401 + v * 7)) for v in range(1)), *((f'osier_{v}', osier(1501 + v * 7)) for v in range(1)), *((f'tier_{v}', tier(1601 + v * 14, v)) for v in range(2))):
    for lod in range(3): g = Geo(); wood(g, T, lod, .2); cards(g, T, lod, .35, spin=.85, upn=.45); g.save(f'{name}_{lod}')
for o in bpy.data.objects: o.select_set(False)
export(out); pack(out)
