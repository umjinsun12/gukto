"""길가 건물 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 2 -P scripts/assets/buildings.py -- <public/models/ara-buildings.glb> [작업용 .blend]
그다음 node scripts/assets/pack_glb.mjs <만든 .glb> 로 값은 그대로 두고 눌러 담는다.
재질 그림은 buildings_tex.py 가 만든다. 재질 하나가 LAYERS 의 칸을 골라 쓰므로 건물 하나가 그리기 한 번이다.

좌표는 게임과 같다: x 길에서 오른쪽(노선에서 잰 옆 거리 m), y 길 높이에서 위, z 는 되돌아보는 쪽. 아래에서는 참고 자료에서 잰 대로 앞쪽 거리 d(지점 26 카메라에서 m)를 쓰고 z = D0 - d 로 바꾼다.
정점마다: 위치, 노멀, uv(칸 단위), 색(곱하는 색, 선형 값의 제곱근), 칸 번호와 그늘. 파일은 KHR_mesh_quantization 으로 줄여 직접 적는다."""
import bpy, os, sys, math, random, json, struct
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
args = sys.argv[sys.argv.index('--') + 1:]
LAYERS = ['plank', 'buff', 'plank_old', 'copper', 'wood', 'concrete', 'plaster', 'steel', 'glass', 'panel', 'rib', 'giwa', 'wave', 'redbrick']
TILE = {'plank': (3.6, 1.2), 'buff': (1.0, 1.072), 'plank_old': (3.6, 1.2), 'copper': (1.68, 2.4), 'wood': (2.9, .58), 'concrete': (2.4, 2.4), 'plaster': (2, 2), 'steel': (1, 1), 'glass': (1, 1), 'panel': (6, 4), 'rib': (1, 1), 'giwa': (1.2, 1.2), 'wave': (1.04, 1.8), 'redbrick': (1.0, 1.072)}
lin = lambda h: tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in (int(h[i:i + 2], 16) for i in (1, 3, 5)))
WHITE = (1, 1, 1)


class Shell:
    """네모 면을 모아 건물 하나를 만든다. fine 이면 그늘이 부드럽게 번지도록 면을 잘게 나눈다"""
    def __init__(s, fine=True, d0=0.): s.p, s.n, s.t, s.c, s.l, s.f, s.fine, s.d0 = [], [], [], [], [], [], fine, d0
    def cuts(s, L, step=1.5):
        if not s.fine or L < .7: return [0, 1]
        e = [.12, .45] if L > 2 else [.18]; a = [0, *e]; b = [L - q for q in reversed(e)] + [L]; m = max(0, round((b[0] - a[-1]) / step) - 1)
        return [q / L for q in a + [a[-1] + (b[0] - a[-1]) * (i + 1) / (m + 1) for i in range(m)] + b]
    def quad(s, P, n, mat, tint=WHITE, uv=None, flat=False, step=1.5):
        """P: 네 점 (x, y, d) 를 둘레 차례로. uv 를 주지 않으면 실제 크기로 재질을 깐다"""
        Q = [V((x, y, s.d0 - d)) for x, y, d in P]; n = V((n[0], n[1], -n[2])).normalized(); tw, th = TILE[mat]
        if uv is None:
            ax = (lambda q: (q.x, q.z)) if abs(n.y) > .7 else (lambda q: (q.z if abs(n.x) > abs(n.z) else q.x, q.y)); uv = [(a / tw, b / th) for a, b in map(ax, Q)]
        A = 0 if flat else 1; U = s.cuts(max((Q[1] - Q[0]).length, (Q[2] - Q[3]).length), step) if A else [0, 1]; W = s.cuts(max((Q[3] - Q[0]).length, (Q[2] - Q[1]).length), step) if A else [0, 1]; b = len(s.p); li = LAYERS.index(mat)
        mix = lambda T, u, w: [(T[0][k] * (1 - u) + T[1][k] * u) * (1 - w) + (T[3][k] * (1 - u) + T[2][k] * u) * w for k in range(len(T[0]))]
        for w in W:
            for u in U: s.p.append(V(mix(Q, u, w))); s.n.append(n); s.t.append(mix(uv, u, w)); s.c.append(tint); s.l.append([li, 1.])
        flip = (Q[1] - Q[0]).cross(Q[3] - Q[0] if (Q[3] - Q[0]).length > 1e-6 else Q[2] - Q[0]).dot(n) < 0; m = len(U)
        for j in range(len(W) - 1):
            for i in range(m - 1): a = b + j * m + i; q = (a, a + 1, a + m + 1, a + m); s.f.append(tuple(reversed(q)) if flip else q)
    def box(s, a, b, mat, tint=WHITE, skip='', step=1.5, flat=None):
        """a, b 는 마주 보는 두 모서리 (x, y, d). skip: 만들지 않을 면 l r b t n(가까운 쪽) f(먼 쪽)"""
        (x0, y0, d0), (x1, y1, d1) = [min(p, q) for p, q in zip(a, b)], [max(p, q) for p, q in zip(a, b)]
        F = {'l': (((x0, y0, d0), (x0, y0, d1), (x0, y1, d1), (x0, y1, d0)), (-1, 0, 0)), 'r': (((x1, y0, d0), (x1, y0, d1), (x1, y1, d1), (x1, y1, d0)), (1, 0, 0)), 'b': (((x0, y0, d0), (x1, y0, d0), (x1, y0, d1), (x0, y0, d1)), (0, -1, 0)), 't': (((x0, y1, d0), (x1, y1, d0), (x1, y1, d1), (x0, y1, d1)), (0, 1, 0)), 'n': (((x0, y0, d0), (x1, y0, d0), (x1, y1, d0), (x0, y1, d0)), (0, 0, -1)), 'f': (((x0, y0, d1), (x1, y0, d1), (x1, y1, d1), (x0, y1, d1)), (0, 0, 1))}
        for k, (P, n) in F.items():
            if k not in skip: s.quad(P, n, mat, tint, flat=flat if flat is not None else max(x1 - x0, y1 - y0, d1 - d0) < 1.2, step=step)
    def bar(s, a, b, w, h, mat, tint=WHITE, caps=False):
        """비스듬한 각재. w 옆 폭, h 위아래 폭"""
        A, B = V(a), V(b); t = (B - A).normalized(); x = t.cross(V((0, 1, 0))); x = (x if x.length > .01 else V((1, 0, 0))).normalized(); y = x.cross(t).normalized(); L = (B - A).length; tw = TILE[mat][0]
        R = [[tuple(p + x * (i * w / 2) + y * (j * h / 2)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (A, B)]
        for k in range(4): j = (k + 1) % 4; n = (V(R[0][k]) + V(R[0][j])) / 2 - A; s.quad([R[0][k], R[0][j], R[1][j], R[1][k]], n, mat, tint, uv=[(0, 0), (0, .1), (L / tw, .1), (L / tw, 0)], flat=True)
        if caps: s.quad(R[0], -t, mat, tint, flat=True); s.quad(R[1], t, mat, tint, flat=True)
    def disc(s, c, r, mat, tint, sides=10, h=.03):
        for k in range(0, sides, 2): a = [c[0] + r * math.cos(q * math.tau / sides) for q in (k, k + 1, k + 2)], [c[2] + r * math.sin(q * math.tau / sides) for q in (k, k + 1, k + 2)]; s.quad([c, *[(a[0][i], c[1], a[1][i]) for i in range(3)]], (0, -1, 0), mat, tint, uv=[(.5, .5)] * 4, flat=True)
    # ---- 되풀이해 쓰는 부품 -------------------------------------------------
    def window(s, o, ax, w, h, cols, rows, frame='#dfe1dc', bar=.055, deep=.09, low='#aebfbd', high='#46605a', blind=None):
        """창틀이 나뉜 유리창. o 는 왼쪽 아래 (x, y, d), ax 는 'x' 면 가까운 쪽을, 'd' 면 길 쪽을 본다. rows 는 아래에서 위로 [높이 비율...]. low 는 아래 줄, high 는 맨 위 줄 유리색"""
        at = (lambda u, v, k: (o[0] + u, o[1] + v, o[2] - k)) if ax == 'x' else (lambda u, v, k: (o[0] - k, o[1] + v, o[2] + u)); n = (0, 0, -1) if ax == 'x' else (-1, 0, 0); f = lin(frame); ys = [0]
        for r in rows: ys.append(ys[-1] + r * h / sum(rows))
        for j in range(len(rows)):
            c = lin(high if j == len(rows) - 1 and len(rows) > 1 else low)
            for i in range(cols): u0, u1 = w * i / cols, w * (i + 1) / cols; k = 1 + .10 * math.sin(i * 2.4 + j * 5 + o[2]); s.quad([at(u0, ys[j], 0), at(u1, ys[j], 0), at(u1, ys[j + 1], 0), at(u0, ys[j + 1], 0)], n, 'glass', tuple(q * k for q in c), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        z = deep if s.fine else .02
        for i in range(cols + 1): u = w * i / cols; q = bar if 0 < i < cols else bar * 1.3; s.box(at(u - q / 2, 0, -.01), at(u + q / 2, h, z), 'steel', f, skip='tb' + ('f' if ax == 'x' else 'r'), flat=True)
        for j, y in enumerate(ys): q = bar if 0 < j < len(rows) else bar * 1.3; s.box(at(0, y - q / 2, -.01), at(w, y + q / 2, z - .005), 'steel', f, skip=('lrf' if ax == 'x' else 'nfr'), flat=True)
    def rail(s, path, h=1.2, post=1.1, rows=6, tint='#e4e5e1', r=.022):
        """가는 가로살 난간. path 는 (x, y, d) 점 차례"""
        c = lin(tint); A = [V(p) for p in path]
        for a, b in zip(A, A[1:]):
            L = (b - a).length; n = max(1, round(L / post)); up = V((0, 1, 0))
            for i in range(rows): q = r if i < rows - 1 else r * 1.7; y = .13 + (h - .13) * i / (rows - 1); s.bar(tuple(a + up * y), tuple(b + up * y), q, q, 'steel', c)
            for i in range(n + 1):
                p = a.lerp(b, i / n); w = .022 if s.fine else .02; s.box((p.x - w, p.y, p.z - w), (p.x + w, p.y + h, p.z + w), 'steel', c, skip='tb', flat=True)
    def ao(s, dist=5., rays=40, low=.12, skin=.015):
        """정점마다 반구로 광선을 쏘아 가려진 만큼 어둡게 한다. 땅은 y=-0.1 평면으로 본다. skin 은 광선이 떠나는 높이. 넓은 벽 앞에 얇게 덧댄 판이 벽을 검게 물들이면 키운다"""
        P = [tuple(p) for p in s.p]; F = list(s.f); b = len(P); G = max(90, *(abs(c) + 30 for p in P for c in (p[0], p[2]))); P += [(-G, -.12, -G), (G, -.12, -G), (G, -.12, G), (-G, -.12, G)]; F.append((b, b + 1, b + 2, b + 3)); T = BVHTree.FromPolygons(P, F); r = random.Random(5); D = [V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() for _ in range(rays)]; memo = {}; at = list(s.p)
        if not s.fine:                                      # 먼 모습은 면을 나누지 않아 점이 모두 구석이다. 구석의 그늘이 면 전체로 번지지 않게 안쪽에서 잰다
            for f in s.f:
                c = sum((s.p[k] for k in f), V()) / 4
                for k in f: at[k] = s.p[k].lerp(c, {'glass': .1, 'copper': .25}.get(LAYERS[s.l[k][0]], .55))
        for i, (p, n) in enumerate(zip(at, s.n)):
            key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1)); v = memo.get(key)
            if v is None:
                hit = w = 0; o = p + n * skin
                for d in D:
                    k = d.dot(n)
                    if k < 0: d, k = -d, -k
                    h = T.ray_cast(o, d, dist); w += k
                    if h[0] is not None: hit += k * (1 - h[3] / dist) ** .6
                v = memo[key] = max(low, 1 - hit / w)
            s.l[i][1] = v
        return s


# ================================================================ 지점 26: 시천나루의 청록 지붕 건물
D0 = 36.
def path(pts):
    """[(거리, 높이)...] 를 잇는 꺾은선"""
    return lambda d: next((y0 + (y1 - y0) * (d - a) / (c - a) for (a, y0), (c, y1) in zip(pts, pts[1:]) if d <= c), pts[-1][1]) if d > pts[0][0] else pts[0][1]

def sicheon(fine=True):
    """참고 자료 26-앞, 26-건물1, 26-건물2(모두 2015-07)에서 잰 치수. 초점거리 465px 로 두고 세 카메라와 건물을 함께 풀었다(남은 오차 1.4~1.7px).
    척도는 서로 맞물린다: 위층 난간 1.25m, 흰 살문 2.2m, 벽등 간격 2.3m, 기둥 간격 5.95m, 붉은 자전거길 폭 3.15m.
    참고 자료에 보이는 것: 서쪽과 동쪽 짧은 면, 길 쪽 긴 면의 기둥·가로살·처마·지붕선(비스듬히), 나무 판자 담과 벽등, 동쪽 계단 아랫부분, 꺾인 지붕선.
    어림: 긴 면 위층 유리의 나눔, 나무에 가린 계단 윗부분, 지붕 윗면과 남쪽(뒤쪽) 면, 안쪽 기둥과 벽.
    동쪽 지붕 끝 위(옆 거리 12.5~19.5m)에 글자 간판이 서 있다. 상호는 바뀌었을 수 있어 만들지 않는다."""
    s = Shell(fine, D0); q = s.quad; b = s.box
    COL, BEAM, DARK, BEIGE, SLAT, SEAL = lin('#c9cbc6'), lin('#b9bbb2'), lin('#6d7072'), lin('#d8cbb4'), lin('#e2e4e2'), lin('#86b39c')
    F0, F1, C, BM, TF = 3.5, 3.56, 7.42, 6.97, 8.0           # 아래층 바닥, 판자 벽 위, 처마 밑, 보 밑, 테라스 바닥
    X0, XE, W0, WE = 7.6, 19.75, 18.85, 57.45                # 아래층 몸체
    # --- 길가 나무 판자 담과 벽등, 동쪽 끝의 빈 안내판 두 장 ---
    b((7.3, -.5, 17.75), (7.6, 3.48, 58.4), 'plank', skip='b'); b((7.27, 3.48, 17.72), (7.63, 3.53, 58.43), 'wood', lin('#f0dccb'), skip='b')
    for i in range(14):
        d = 20.1 + i * 2.3; b((7.12, 1.72, d - .075), (7.3, 2.2, d + .075), 'steel', lin('#eceeea'), skip='r', flat=True)
        if fine: b((7.16, 1.66, d - .05), (7.3, 1.72, d + .05), 'steel', lin('#70757a'), skip='rt', flat=True); b((7.16, 2.2, d - .05), (7.3, 2.24, d + .05), 'steel', lin('#70757a'), skip='rb', flat=True)
    b((7.27, 2.1, 57.35), (7.3, 2.36, 57.85), 'steel', SLAT, skip='r', flat=True); b((7.27, 1.35, 57.45), (7.3, 1.58, 57.8), 'steel', SLAT, skip='r', flat=True)
    # --- 양 끝 아래 벽(바랜 가로 판자) ---
    for d, k, t in ((W0, -1, WHITE), (WE, 1, lin('#eceaf0'))): q([(7.6, -.5, d), (XE, -.5, d), (XE, F1, d), (7.6, F1, d)], (0, 0, k), 'plank_old', t); q([(7.6, F1, d), (XE, F1, d), (XE, F1, d - k * .3), (7.6, F1, d - k * .3)], (0, 1, 0), 'concrete', flat=True)
    q([(XE, -.5, W0), (XE, -.5, WE), (XE, F0, WE), (XE, F0, W0)], (1, 0, 0), 'concrete')
    # --- 트인 아래층: 바닥, 천장, 안벽, 기둥 ---
    q([(X0, F0, W0), (XE, F0, W0), (XE, F0, WE), (X0, F0, WE)], (0, 1, 0), 'concrete', DARK); q([(X0, BM + .25, W0), (XE, BM + .25, W0), (XE, BM + .25, WE), (X0, BM + .25, WE)], (0, -1, 0), 'concrete', DARK)
    q([(XE - .15, F0, W0), (XE - .15, F0, WE), (XE - .15, C, WE), (XE - .15, C, W0)], (-1, 0, 0), 'plaster', lin('#a5a8a6')); q([(XE, F0, W0), (XE, F0, WE), (XE, C, WE), (XE, C, W0)], (1, 0, 0), 'plaster', COL)
    for a, c in (((X0, BM, W0), (XE, C, W0 + .5)), ((X0, BM, W0 + .5), (X0 + .5, C, WE - .5)), ((X0, BM, WE - .5), (XE, C, WE))): b(a, c, 'plaster', BEAM, skip='t')
    rows = [W0, 21.1, 27.05, 33., 38.95, 44.9, 50.85, WE - .73]; Q = dict(skip='tb'); last = len(rows) - 1
    for i, d in enumerate(rows):
        b((X0 + .003, F0, d + .003), (X0 + .73, BM, d + .727), 'plaster', COL, **Q)
        if 0 < i < last: b((13.4, F0, d), (14.1, BM, d + .7), 'plaster', lin('#b5b8b5'), **Q)
        if 0 < i < last and fine: b((X0, BM - .02, d + .1), (XE, C - .2, d + .5), 'concrete', DARK, skip='tlr')
    for d0, d1, dp in ((W0 + .003, W0 + .7, W0 + .02), (WE - .7, WE - .003, WE - .14)):
        b((10.02, F0, d0), (10.8, BM, d1), 'plaster', COL, **Q); b((19.3, F0, d0), (XE, BM, d1), 'plaster', COL, **Q)
        for x in (13.6, 16.68): b((x - .06, F1, dp), (x + .06, BM, dp + .12), 'steel', SLAT, **Q)
    if fine:
        for x in (11.2, 15.2, 17.6):
            for d in (22.5, 25.4, 30, 35.8, 41.6, 47.5, 54): s.disc((x, BM - .03, d), .14, 'steel', (2.2, 2.2, 2.1))
    # --- 가로살: 서쪽 17줄, 길 쪽과 동쪽은 위 11줄만. 서쪽은 비탈을 따라 살이 층지며 짧아진다 ---
    def low(x): return 3.6 if x < 13.8 else 4.05 if x < 15.45 else 4.62 if x < 16.95 else 5.5
    def slat(x0, x1, d0, d1, y, n):
        """n 은 보이는 쪽: n 서, f 동, l 길"""
        if fine: b((x0, y - .036, d0), (x1, y + .036, d1), 'steel', SLAT, skip='lr' if n in 'nf' else 'nf', step=3)
        elif n == 'l': q([(x0, y - .036, d0), (x0, y - .036, d1), (x0, y + .036, d1), (x0, y + .036, d0)], (-1, 0, 0), 'steel', SLAT, flat=True)
        else: d = d0 if n == 'n' else d1; q([(x0, y - .036, d), (x1, y - .036, d), (x1, y + .036, d), (x0, y + .036, d)], (0, 0, -1 if n == 'n' else 1), 'steel', SLAT, flat=True)
    for i in range(17):
        y = 3.68 + i * .155
        for x0, x1 in ((X0 - .14, 13.75), (14.72, 15.45), (15.45, 16.95), (16.95, XE)):
            if y >= low((x0 + x1) / 2): slat(x0, x1, W0 - .14, W0 - .1, y, 'n')
        if y > 4.5: slat(X0 - .14, X0 - .1, W0 - .14, WE + .14, y, 'l'); slat(X0 - .14, XE, WE + .1, WE + .14, y, 'f')
    for x, y in ((X0 - .07, 3.56), (12.4, 3.56), (15.45, 4.05), (16.95, 4.62)): b((x - .03, y, W0 - .1), (x + .03, 4.75 if x == 12.4 else 5.5 if x > 13 else 6.2, W0 - .03), 'steel', SLAT, **Q)
    for a, c in zip(rows, rows[1:]):
        for d in (a, (a + c) / 2) if c - a > 4 else (a,): b((X0 - .1, F0, d - .05), (X0, BM, d + .05), 'steel', SLAT, **Q)
    # 흰 살문
    b((13.75, 3.56, W0 - .16), (13.87, 5.86, W0 - .04), 'steel', SLAT, skip='b', flat=True); b((14.6, 3.56, W0 - .16), (14.72, 5.86, W0 - .04), 'steel', SLAT, skip='b', flat=True)
    for y in (3.6, 4.72, 5.76): b((13.87, y, W0 - .14), (14.6, y + .1, W0 - .06), 'steel', SLAT, skip='lr', flat=True)
    for i in range(4): x = 13.98 + i * .17; b((x, 3.7, W0 - .13), (x + .055, 5.76, W0 - .07), 'steel', SLAT, skip='tb', flat=True)
    # --- 테라스: 나무 띠 처마, 밝은 처마 밑, 바닥, 매입등. 동쪽 끝은 계단 자리만큼 물러난다 ---
    TX, TX2, T0, T1, ST, XR = 6.26, 7.34, 18., 58.4, 43.6, 22.6
    for x, a, c in ((TX, T0, ST), (TX2, ST, T1)): q([(x, C, a), (x, C, c), (x, TF, c), (x, TF, a)], (-1, 0, 0), 'wood')
    q([(TX, C, ST), (TX2, C, ST), (TX2, TF, ST), (TX, TF, ST)], (0, 0, 1), 'wood', flat=True); q([(TX, C, T0), (XR, C, T0), (XR, TF, T0), (TX, TF, T0)], (0, 0, -1), 'wood'); q([(TX2, C, T1), (XR, C, T1), (XR, TF, T1), (TX2, TF, T1)], (0, 0, 1), 'wood'); q([(XR, C, T0), (XR, C, T1), (XR, TF, T1), (XR, TF, T0)], (1, 0, 0), 'wood', flat=True)
    for x0, x1, a, c in ((TX, X0, T0, ST), (TX2, X0, ST, T1), (X0, XR, T0, W0), (X0, XR, WE, T1), (XE, XR, W0, WE)): q([(x0, C, a), (x1, C, a), (x1, C, c), (x0, C, c)], (0, -1, 0), 'plaster', lin('#cfcfc4'))
    for x0, a, c in ((TX, T0, ST), (TX2, ST, T1)): q([(x0, TF, a), (XR, TF, a), (XR, TF, c), (x0, TF, c)], (0, 1, 0), 'concrete', lin('#d9d6cd'))
    if fine:
        for x0, x1, a, c in ((TX - .02, TX + .03, T0 - .02, ST), (TX2 - .02, TX2 + .03, ST, T1), (TX + .03, XR, T0 - .02, T0 + .03), (TX2 + .03, XR, T1 - .03, T1 + .02)): b((x0, TF, a), (x1, TF + .035, c), 'steel', lin('#8d7560'), skip='b')
    for x in (12.7, 17.0): s.disc((x, C - .02, 18.42), .17, 'steel', (2.6, 2.55, 2.4))
    s.rail([(XR - .1, TF, T1 - .1), (TX2 + .1, TF, T1 - .1), (TX2 + .1, TF, ST + .1)], 1.25, rows=7); s.rail([(TX + .1, TF, ST - .1), (TX + .1, TF, T0 + .1), (XR - .1, TF, T0 + .1)], 1.25)
    # --- 위층 서쪽: 왼쪽부터 밝은 미장, 다섯 짝 유리창, 벽돌, 낮은 창, 유리문 ---
    U, S, GX = 20.4, 11.14, 10.95
    s.window((11., TF, U + .06), 'x', 4.15, 3.0, 5, [2.35, .65]); q([(GX, TF + 3., U), (15.15, TF + 3., U), (15.15, S, U), (GX, S, U)], (0, 0, -1), 'plaster', BEIGE, flat=True); q([(9.9, TF, U), (11., TF, U), (11., S, U), (9.9, S, U)], (0, 0, -1), 'plaster', BEIGE)
    for (x0, y0), (x1, y1) in (((15.15, TF), (19.55, TF + .92)), ((15.15, TF + .92), (16.72, TF + 1.58)), ((18.05, TF + .92), (19.55, TF + 1.58)), ((15.15, TF + 1.58), (19.55, S))): q([(x0, y0, U), (x1, y0, U), (x1, y1, U), (x0, y1, U)], (0, 0, -1), 'buff')
    s.window((16.72, TF + .92, U + .07), 'x', 1.33, .66, 2, [1], low='#a9bdbb'); s.window((19.55, TF, U + .5), 'x', 1.95, S - TF, 3, [2.35, .78], low='#8aa39f', high='#3d6a5c')
    q([(19.55, TF, U), (19.55, TF, U + .5), (19.55, S, U + .5), (19.55, S, U)], (1, 0, 0), 'buff'); q([(21.5, TF, U), (21.5, TF, U + .5), (21.5, S, U + .5), (21.5, S, U)], (-1, 0, 0), 'buff'); q([(21.5, TF, U), (22., TF, U), (22., S, U), (21.5, S, U)], (0, 0, -1), 'buff', flat=True)
    # 길 쪽 위층: 유리와 미장 기둥이 되풀이된다(칸 나눔은 어림)
    n = 7; a, e, EG = 21.0, 52.0, 54.2; st = (e - a) / n
    for i in range(n):
        d = a + i * st; s.window((GX + .06, TF, d), 'd', st - .4, 3.0, 3, [2.35, .65], low='#8b9c9a'); q([(GX, TF, d + st - .4), (GX, TF, d + st), (GX, S, d + st), (GX, S, d + st - .4)], (-1, 0, 0), 'plaster', BEIGE); q([(GX, TF + 3, d), (GX, TF + 3, d + st - .4), (GX, S, d + st - .4), (GX, S, d)], (-1, 0, 0), 'plaster', BEIGE, flat=True)
    q([(GX, TF, e), (GX, TF, EG), (GX, S, EG), (GX, S, e)], (-1, 0, 0), 'plaster', BEIGE)
    # 위층 동쪽: 물러난 유리 벽, 벽돌 기둥, 그 뒤로 지붕만 덮인 테라스
    B0, B1, BK = 17., 17.6, 52.
    x = GX; w = (B0 - GX) / 5
    for i in range(5):                                      # 동쪽을 보는 유리: 아래는 어둡고 흰 가로띠 위는 밝은 천장이 비친다
        for y0, y1, t in ((TF, TF + 1.95, '#39413f'), (TF + 2.15, S, '#c4d8ca')): q([(x + i * w, y0, EG), (x + i * w + w, y0, EG), (x + i * w + w, y1, EG), (x + i * w, y1, EG)], (0, 0, 1), 'glass', lin(t), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        b((x + i * w - .03, TF, EG - .02), (x + i * w + .03, S, EG + .06), 'steel', lin('#dfe1dc'), skip='tbn', flat=True)
    b((GX, TF + 1.95, EG - .02), (B0, TF + 2.15, EG + .08), 'steel', lin('#dfe1dc'), skip='lrn')
    b((B0, TF, BK), (B1, S, 55.7), 'buff', lin('#f2cfc0'), skip='tb'); q([(B1, TF, BK), (22., TF, BK), (22., S, BK), (B1, S, BK)], (0, 0, 1), 'buff'); q([(22., TF, U), (22., TF, BK), (22., S, BK), (22., S, U)], (1, 0, 0), 'buff')
    # --- 청록 동판 지붕. 양 끝 면은 위가 바깥으로 나오게 기울고 길 쪽 면은 곧게 선다. 모서리는 바닥까지 내려오는 다리가 된다.
    # 지붕선은 수평이 아니다: 서쪽 끝에서 조금 내려갔다가 동쪽 가까이까지 오르고 다시 꺾여 내려온다(세 사진에서 잰 값) ---
    RX, RX2, K, P = 9.52, 22.3, .3, .42; TW, TE = 12.8, 12.38; Z0, Z1 = 19.15, 56.7; ridge = [(Z0, TW), (24.2, 12.41), (50.3, 13.95), (Z1, TE)]; roof = path(ridge); near = lambda y: Z0 + K * (TW - y); far = lambda y: Z1 - K * (TE - y); rd = random.Random(26)
    def shade(): k = (1 if fine else .8) * (1 + rd.uniform(-.09, .09)); return (k, k * rd.uniform(.98, 1.02), k * rd.uniform(.97, 1.03))
    cu = lambda u, y: (u / 1.68, y / 2.4); seam = SEAL
    for face, T, k in ((near, TW, -1), (far, TE, 1)):
        x = RX; i = 0
        while x < RX2 - .01:
            x1 = min(RX2, x + P); lo = TF if i == 0 else S; u = i * P
            q([(x, lo, face(lo)), (x1, lo, face(lo)), (x1, T, face(T)), (x, T, face(T))], (0, -K, k), 'copper', shade(), uv=[cu(u, lo), cu(u + x1 - x, lo), cu(u + x1 - x, T), cu(u, T)], step=1.1)
            if fine and i: s.bar((x, lo, face(lo) + k * .014), (x, T, face(T) + k * .014), .022, .034, 'copper', seam)
            x = x1; i += 1
        q([(RX + P, TF, face(TF)), (RX + P, S, face(S)), (RX + P, S, face(S) - k * .75), (RX + P, TF, face(TF) - k * .3)], (1, 0, 0), 'copper', shade(), flat=True)
    edge = path([(22.2, 12.25), (35., 11.9), (47., 12.2), (51.9, 11.95)]); LEG0, LEG1 = 20.97, 53.4      # 길 쪽 동판의 아랫선, 양 다리의 안쪽 끝
    lo = lambda d: max(TF, TW - (d - Z0) / K) if d < LEG0 else edge(d) if d < LEG1 else max(TF, TE - (Z1 - d) / K)
    cz = sorted({round(Z0 + P * k, 4) for k in range(int((Z1 - Z0) / P) + 1)} | {24.2, 50.3, LEG0, LEG1, round(near(TF), 4), round(far(TF), 4), Z1})
    for i, (g, h) in enumerate(zip(cz, cz[1:])):
        L0, L1, H0, H1 = lo(g + 1e-6), lo(h - 1e-6), roof(g), roof(h); u = g - Z0
        q([(RX, L0, g), (RX, L1, h), (RX, H1, h), (RX, H0, g)], (-1, 0, 0), 'copper', shade(), uv=[cu(u, L0), cu(u + h - g, L1), cu(u + h - g, H1), cu(u, H0)], step=1.1)
        if fine and i and g not in (24.2, 50.3, LEG0, LEG1): s.bar((RX - .014, lo(g + 1e-6), g), (RX - .014, H0, g), .034, .022, 'copper', seam)
    # 동판 아래 밝은 띠와 유리까지 올라가는 처마 밑, 다리 옆의 밝은 기둥
    for g, h in ((22.2, 35.), (35., 47.), (47., 51.9)): q([(RX + .05, edge(g) - .47, g), (RX + .05, edge(h) - .47, h), (RX + .02, edge(h), h), (RX + .02, edge(g), g)], (-1, -.1, 0), 'plaster', BEIGE, step=3); q([(RX + .05, edge(g) - .47, g), (RX + .05, edge(h) - .47, h), (GX, S, h), (GX, S, g)], (.2, -1, 0), 'plaster', BEIGE)
    for g, g1, g2, k in ((LEG0, 21.5, 22.2, 1), (LEG1, 52.4, 51.9, -1)):
        y = edge(g2); q([(RX - .01, TF, g), (RX - .01, TF, g1), (RX - .01, y, g2), (RX - .01, y, g)], (-1, 0, 0), 'plaster', BEIGE); q([(RX - .01, TF, g1), (RX + .5, TF, g1), (RX + .5, S + .3, g2), (RX - .01, y, g2)], (0, -.2, k), 'plaster', BEIGE); f = near(TF) if k > 0 else far(TF); q([(RX + .5, TF, f), (RX + .5, TF, g1), (RX + .5, S, g2), (RX + .5, S, near(S) if k > 0 else far(S))], (1, 0, 0), 'plaster', BEIGE)
    q([(RX, S, near(S)), (RX2, S, near(S)), (RX2, S, U + .6), (RX, S, U + .6)], (0, -1, 0), 'plaster', lin('#c8bfae')); q([(RX, S, U + .6), (GX, S, U + .6), (GX, S, 22.2), (RX, S, 22.2)], (0, -1, 0), 'plaster', BEIGE, flat=True); q([(RX, S, 51.9), (GX, S, 51.9), (GX, S, EG), (RX, S, EG)], (0, -1, 0), 'plaster', BEIGE, flat=True); q([(RX, S, EG), (RX2, S, EG), (RX2, S, far(S)), (RX, S, far(S))], (0, -1, 0), 'plaster', lin('#dcdccb')); q([(B0, S, BK), (RX2, S, BK), (RX2, S, EG), (B0, S, EG)], (0, -1, 0), 'plaster', lin('#cbbfae'))
    # 뒤쪽 면과 윗면(어림: 앞뒤가 같은 선으로 꺾인다)
    for (g, y0), (h, y1) in zip(ridge, ridge[1:]): g2, h2 = (near(S) if g == Z0 else g), (far(S) if h == Z1 else h); q([(RX2, S, g2), (RX2, S, h2), (RX2, y1, h), (RX2, y0, g)], (1, 0, 0), 'copper'); m = (y1 - y0) / (h - g); q([(RX, y0, g), (RX2, y0, g), (RX2, y1, h), (RX, y1, h)], (0, 1, -m), 'copper', lin('#c6d0c8'), step=4); s.bar((RX, y0, g), (RX, y1, h), .1, .07, 'copper', lin('#93a899')); s.bar((RX2, y0, g), (RX2, y1, h), .1, .07, 'copper', lin('#93a899'))
    for T, d in ((TW, Z0), (TE, Z1)): b((RX - .05, T - .035, d - .05), (RX2 + .05, T + .035, d + .05), 'copper', lin('#93a899'))
    for i in range(6): x = 11.05 + i * 1.15; s.bar((x, TF, far(TF) - .12), (x, S, far(S) - .12), .1, .1, 'steel', SLAT)       # 동쪽 처마를 따라 기운 흰 살기둥
    b((9.38, 11.95, 21.02), (9.52, 12.2, 21.24), 'steel', lin('#2b2e31'), flat=True); b((RX - .09, TF + 3.9, 53.2), (RX, roof(53.2), 53.29), 'steel', lin('#2f5a49'), skip='r', flat=True); b((9.3, 11.75, 56.45), (9.5, 12., 56.7), 'steel', SLAT, flat=True)     # 투광등, 홈통, 흰 등
    # --- 뒤로 이어지는 낮은 벽돌 동과 흰 문 ---
    A, B2, H = 20.92, 34., 11.85; q([(22., -.4, A), (31.3, -.4, A), (31.3, H, A), (22., H, A)], (0, 0, -1), 'buff', lin('#fff4ea')); q([(31.3, -.4, A), (31.3, -.4, B2), (31.3, H, B2), (31.3, H, A)], (1, 0, 0), 'buff'); q([(22., -.4, B2), (31.3, -.4, B2), (31.3, H, B2), (22., H, B2)], (0, 0, 1), 'buff'); q([(22., H, A), (31.3, H, A), (31.3, H, B2), (22., H, B2)], (0, 1, 0), 'concrete')
    q([(XE, -.4, A + .3), (22., -.4, A + .3), (22., C, A + .3), (XE, C, A + .3)], (0, 0, -1), 'concrete', DARK); q([(XE, -.4, 55.), (22., -.4, 55.), (22., C, 55.), (XE, C, 55.)], (0, 0, 1), 'concrete', DARK)   # 본채와 뒤쪽 사이(가려서 안 보임, 어림)
    b((21.9, H, A - .07), (31.4, H + .12, A + .12), 'steel', lin('#a9adab'))
    for x in (22.7, 23.64): b((x, TF, A - .06), (x + .9, TF + 2.02, A), 'steel', lin('#f0f0ec'), skip='fb', flat=True)
    q([(XR, TF, T0), (25.5, TF, T0), (25.5, TF, A), (XR, TF, A)], (0, 1, 0), 'concrete')
    # --- 지붕 모서리 뒤의 검은 구조물: 짧은 기둥에 납작한 판이 층층이 쌓였다(용도는 확인하지 못함) ---
    for x, d, y0, h, e in ((21.95, 20.35, 12.95, 1.3, 1), (22.42, 19.55, 13.1, 1.85, -1)):
        b((x - .035, 10.6 if e < 0 else 12.6, d - .035), (x + .035, y0 + h, d + .035), 'steel', lin('#8b9094'), skip='b', flat=True); n = 6 if e < 0 else 5
        for i in range(n):
            y = y0 + i * h / n; b((x - .15, y + .03, d - .2), (x + .15, y + h / n - .03, d + .2), 'steel', lin('#33343c'), flat=True)
            if fine: b((x + e * .15, y + .03, d - .2), (x + e * .3, y + .07, d + .2), 'steel', lin('#33343c'), flat=True)
    b((22.16, 12.6, 19.95), (22.2, 13.8, 19.99), 'steel', lin('#8b9094'), flat=True)
    # --- 동쪽 바깥 계단: 담 끝에서 서쪽으로 올라 테라스에 닿는다. 아래쪽 2m 만 뚜렷하고 가운데 참은 어림 ---
    X1, X2 = 6.1, 7.26; STEP, UNDER = lin('#7a4a3f'), lin('#77797a')
    for a, y1, e, y0 in ((ST, TF, 50.3, 4.), (51.6, 4., 58.3, 0.)):
        for x, k in ((X1, -1), (X2, 1)): q([(x, y1 - .5, a), (x, y0 - .5, e), (x, y0 + .14, e), (x, y1 + .14, a)], (k, 0, 0), 'wood', lin('#e0b9a6'), step=2.5)
        q([(X1, y1 - .5, a), (X2, y1 - .5, a), (X2, y0 - .5, e), (X1, y0 - .5, e)], (0, -1, -.5), 'concrete', UNDER); N = 24; g, r = (e - a) / N, (y1 - y0) / N
        if fine:
            for i in range(N): d = a + g * i; y = y1 - r * (i + 1); q([(X1, y, d), (X2, y, d), (X2, y, d + g), (X1, y, d + g)], (0, 1, 0), 'steel', STEP, flat=True); q([(X1, y + r, d), (X2, y + r, d), (X2, y, d), (X1, y, d)], (0, 0, 1), 'steel', tuple(c * .6 for c in STEP), flat=True)
        else: q([(X1, y1, a), (X2, y1, a), (X2, y0, e), (X1, y0, e)], (0, 1, .6), 'concrete', tuple(c * .1 for c in STEP), flat=True)
        for x in (X1 + .05, X2 - .05): s.rail([(x, y1 + .05, a), (x, y0 + .05, e)], 1.0, 1.3, 4)
    b((X1, 3.5, 50.3), (X2, 4., 51.6), 'wood', lin('#e0b9a6')); s.rail([(X1 + .05, 4., 50.3), (X1 + .05, 4., 51.6)], 1.05, 1.3, 4); b((X1 + .3, -.4, 50.8), (X2 - .3, 3.5, 51.1), 'concrete', UNDER, skip='tb')
    return s


# ---------------------------------------------------------------- 지점 26 건물 서쪽: 옹벽, 지하 통로, 진입로와 턱, 비탈 배수로
# 땅 모양은 src/core/site-ground.ts 가 만든다. 아래 선 세 개는 그 파일의 EAST, WEST, FACE 와 같은 값이다
EAST = [(5.5, 7.8), (6.2, 7.25), (7.2, 6.8), (8.3, 6.62), (10, 6.65), (12, 6.88), (14.5, 7.4), (16.9, 8.1), (19, 9.05)]; WEST = [(5.5, -.7), (5.8, .3), (6.3, 1.2), (7, 1.9), (8, 2.4), (9.5, 2.75), (13, 3.1), (19, 3.4)]
FACE = [(5.5, 0), (6.4, .12), (8.2, .85), (9.1, 1.15), (11.2, 2.15), (13.2, 3.25), (15.5, 4.4), (17.6, 5), (19, 5.1)]
mix = lambda a, b, t: a + (b - a) * t
def on(l, x):
    for (a, p), (b, r) in zip(l, l[1:]):
        if x <= b or (b, r) == l[-1]: return mix(p, r, min(1, max(0, (x - a) / (b - a))))
app = lambda u, z: u                                        # 옹벽 앞쪽은 사진에서 잰 옆 거리 그대로 두고, 앱의 길에 맞추는 일은 site-ground.ts 의 placed 가 한다
def yard(fine, floor=False):
    """floor 는 바퀴가 닿는 바닥(진입로). 옹벽은 건물과 나란하고 윗면이 6.0m 로 고르다. 통로 안쪽 끝은 참고 자료에서 어두워 보이지 않아 14m 에서 막았다(어림)"""
    s = Shell(fine, D0); q = s.quad; b = s.box; W, T, A, B, H, CH, LO, HI = 19., 6., 3.46, 9.01, 4.98, .38, -6.95, 18.92; END = W + 14; PALE, MID = [tuple(c * 1.3 for c in lin(h)) for h in ('#eeefe6', '#e4e4da')]; us = [5.5 + .5 * i for i in range(28)]
    if floor:
        for u, v in zip(us, us[1:]):
            r = []
            for k in (u, v): w, e = on(WEST, k), on(EAST, k); r.append([(app(k, z), -.03, z) for z in (w + .05, mix(w, e, .35), mix(w, e, .7), e - .05)])
            for i in range(3): q([r[0][i], r[1][i], r[1][i + 1], r[0][i + 1]], (0, 1, 0), 'concrete', MID)
        q([(W, -.03, A), (END, -.03, A), (END, -.03, B), (W, -.03, B)], (0, 1, 0), 'concrete', lin('#8d8a80')); return s
    # 옹벽 앞면(통로 자리를 비운다), 갓, 끝면
    for z0, z1, y0, y1 in ((LO, A, -.6, T - .34), (B, HI, -.6, T - .34), (A, B, H, T - .34)): q([(W, y0, z0), (W, y0, z1), (W, y1, z1), (W, y1, z0)], (-1, 0, 0), 'concrete', PALE, step=2.4)
    b((W - .05, T - .34, LO), (W + .42, T, HI + .03), 'concrete', PALE); q([(W, -.6, HI), (W + .4, -.6, HI), (W + .4, T - .34, HI), (W, T - .34, HI)], (0, 0, 1), 'concrete', PALE); q([(W + .4, 4.5, LO), (W + .4, 4.5, HI), (W + .4, T, HI), (W + .4, T, LO)], (1, 0, 0), 'concrete', MID)
    i0 = len(s.p)
    if fine:
        for z in (-4.2, -.9, A - .42, B + .42, 12.4, 15.6): b((W - .012, -.1, z - .012), (W, T - .34, z + .012), 'concrete', lin('#c6c4b8'), skip='r', flat=True)      # 수축 이음
        for z in range(-6, 19, 2):
            for y in (1.3, 3.1, 4.9):
                if not (A - .2 < z < B + .2 and y < H): b((W - .006, y - .03, z - .03), (W, y + .03, z + .03), 'concrete', lin('#aaa89c'), skip='r', flat=True)   # 거푸집 긴결재 자국(어림)
    s.lit = (i0, len(s.p))                                  # 벽에 붙은 얇은 줄은 그늘 계산이 벽에 막혀 까맣게 되므로 따로 정한다
    # 통로 안: 안으로 갈수록 어둡다
    xs = [W, W + 1, W + 2.4, W + 4.4, W + 7, W + 10, END]; dim = [.80, .56, .34, .19, .10, .05, .03]
    for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
        for j in range(4):
            u, v = mix(x0, x1, j / 4), mix(x0, x1, (j + 1) / 4); k = mix(dim[i], dim[i + 1], (j + .5) / 4); t = tuple(c * k for c in PALE); C = H - CH
            q([(u, -.1, A), (v, -.1, A), (v, C, A), (u, C, A)], (0, 0, 1), 'concrete', t); q([(u, -.1, B), (v, -.1, B), (v, C, B), (u, C, B)], (0, 0, -1), 'concrete', t); q([(u, H, A + CH), (v, H, A + CH), (v, H, B - CH), (u, H, B - CH)], (0, -1, 0), 'concrete', t)
            for z, e in ((A, 1), (B, -1)): q([(u, C, z), (v, C, z), (v, H, z + e * CH), (u, H, z + e * CH)], (0, -1, e), 'concrete', t, flat=True)
            q([(u, .24, B), (v, .24, B), (v, .24, B - .3), (u, .24, B - .3)], (0, 1, 0), 'concrete', t, flat=True); q([(u, -.1, B - .3), (v, -.1, B - .3), (v, .24, B - .3), (u, .24, B - .3)], (0, 0, -1), 'concrete', t, flat=True)
    q([(END, -.1, A), (END, -.1, B), (END, H, B), (END, H, A)], (-1, 0, 0), 'concrete', lin('#1a1a18'))
    for z, e in ((A, 1), (B, -1)): q([(W, H - CH, z), (W, H, z), (W, H, z + e * CH)] + [(W, H, z + e * CH)], (-1, 0, 0), 'concrete', PALE, flat=True)
    # 진입로 양쪽 턱. 길 쪽 끝은 낮아진다
    for line, k in ((EAST, 1), (WEST, -1)):
        P = [(app(u, on(line, u)), on(line, u)) for u in us]; top = lambda i: .02 + .17 * min(1, i / 3)
        for i, ((x0, z0), (x1, z1)) in enumerate(zip(P, P[1:])):
            L = math.hypot(x1 - x0, z1 - z0); n = (-(z1 - z0) / L * k, (x1 - x0) / L * k); O = [(x + n[0] * .2, z + n[1] * .2) for x, z in ((x0, z0), (x1, z1))]; h0, h1 = top(i), top(i + 1)
            q([(x0, h0, z0), (x1, h1, z1), (O[1][0], h1, O[1][1]), (O[0][0], h0, O[0][1])], (0, 1, 0), 'concrete', PALE); q([(x0, -.2, z0), (x1, -.2, z1), (x1, h1, z1), (x0, h0, z0)], (-n[0], 0, -n[1]), 'concrete', MID); q([(O[0][0], -.2, O[0][1]), (O[1][0], -.2, O[1][1]), (O[1][0], h1, O[1][1]), (O[0][0], h0, O[0][1])], (n[0], 0, n[1]), 'concrete', MID)
    # 동쪽 풀비탈 꼭대기의 갈색 난간: 말뚝 2m 간격, 가로대 둘. 자리는 한 장에서 어림했다
    BR = lin('#7d5a44'); FX = 20.9; hy = lambda z: min(7.35, 7.35) - .1
    for i in range(27):
        z = 58.8 + 2 * i; b((FX - .06, hy(z) - .3, z - .06), (FX + .06, hy(z) + 1.12, z + .06), 'wood', BR, skip='b', flat=True)
        if i < 26: [b((FX - .025, hy(z) + y, z), (FX + .025, hy(z) + y + .1, z + 2), 'wood', BR, skip='fb', flat=True) for y in (.45, .88)]
    # 비탈을 오르는 콘크리트 배수로: 짧은 토막을 이어 놓았다
    def ground(u, z): e = on(EAST, u); return on(FACE, u) * min(1, max(0, (z - e) / (18.2 - e)))
    D = [5.7 + .62 * i for i in range(21)]
    for u, v in zip(D, D[1:]):
        z0, z1 = 15.4 + (u - 5.7) * .2, 15.4 + (v - 5.7) * .2; a, c = (app(u, z0), ground(u, z0) - .02, z0), (app(v, z1), ground(v, z1) - .02, z1); g = .012
        for o in (-.2, .2): s.bar((a[0] + g, a[1], a[2] + o), (c[0] - g, c[1], c[2] + o), .075, .2, 'concrete', PALE, caps=True)
        s.bar((a[0], a[1] - .04, a[2]), (c[0], c[1] - .04, c[2]), .36, .06, 'concrete', lin('#d8d6cc'))
    return s


# ================================================================ 지점 6: 노란 띠를 두른 큰 물류창고
def depot(fine=True):
    """참고 자료 5-앞, 6-앞(모두 2026-08)을 함께 풀어 잰 치수(남은 오차 최대 1.7px). 위성 영상(10m 칸)의 지붕 자리와 맞는 해를 골랐다.
    좌표는 길 쪽 벽을 기준으로 한다: x 는 벽에서 길 쪽으로, d 는 벽을 따라 앞으로. 자리는 core/house-sites.ts.
    참고 자료에 보이는 것: 길 쪽 벽의 윗부분 약 2/3, 서쪽 벽의 윗부분, 돌출 기둥 네 개, 동쪽 끝 노란 벽과 색 줄, 지붕 난간, 서쪽 지붕 위 상자.
    어림: 나무에 가린 아랫부분(문이나 하역장은 만들지 않는다), 동쪽과 뒤쪽 벽, 건물 깊이(위성 영상의 약 90m)."""
    s = Shell(fine, 0.); q = s.quad; b = s.box; T = lambda h, k=1.: tuple(c * k / .69 for c in lin(h))       # .69: 패널 그림의 밝기
    GREY, PALE, BAND, YEL = T('#808d9a'), T('#a7b4c0'), T('#8895a1'), T('#dd8c00')
    W, E, DEEP, H, HT, Y, S1, S2, P, WD = -48.3, 92., -90., 30.4, 32.9, 28.3, 20.45, 19.35, 3.8, 5.9; tow = [-43.3 + 38.2 * i for i in range(4)]; K = dict(step=12)
    rows = [(-1., S2, GREY), (S2, S1, PALE), (S1, Y, GREY), (Y, H, YEL)]; inv = [(-1., S2, PALE), (S2, S1, BAND), (S1, Y, PALE), (Y, H, BAND), (H, HT, PALE)]
    # 길 쪽 벽: 기둥 사이 네 칸. 마지막은 노란 벽에 색 줄
    for a, c in zip([W] + [t + WD for t in tow[:-1]], tow):
        for y0, y1, t in rows: q([(0, y0, a), (0, y0, c), (0, y1, c), (0, y1, a)], (1, 0, 0), 'panel', t, **K)
    ys = [(-1., 23.5, '#dd8c00'), (23.5, 23.9, '#b9b94a'), (23.9, 24.8, '#3f9fc6'), (24.8, 25.4, '#a9bd57'), (25.4, 26.7, '#cc7a10'), (26.7, 27.6, '#cc7a78'), (27.6, 28.3, '#8e4a58'), (28.3, H, '#dd8c00')]
    for y0, y1, c in ys: q([(0, y0, tow[-1] + WD), (0, y0, E), (0, y1, E), (0, y1, tow[-1] + WD)], (1, 0, 0), 'panel', T(c), **K)
    # 돌출 기둥: 벽과 밝기가 뒤바뀐 띠
    for t in tow:
        for y0, y1, c in inv:
            for P4, n in ((((0, y0, t), (P, y0, t), (P, y1, t), (0, y1, t)), (0, 0, -1)), (((P, y0, t), (P, y0, t + WD), (P, y1, t + WD), (P, y1, t)), (1, 0, 0)), (((0, y0, t + WD), (P, y0, t + WD), (P, y1, t + WD), (0, y1, t + WD)), (0, 0, 1))): q(P4, n, 'panel', c, **K)
        q([(0, H, t), (0, H, t + WD), (0, HT, t + WD), (0, HT, t)], (-1, 0, 0), 'panel', PALE, flat=True); q([(0, HT, t), (P, HT, t), (P, HT, t + WD), (0, HT, t + WD)], (0, 1, 0), 'steel', BAND, flat=True)
        if fine:
            for x, d in ((P, t), (P, t + WD)): b((x - .1, 0, d - .1), (x + .04, HT, d + .1), 'steel', lin('#e6ebee'), skip='tb', flat=True)
            b((0, HT - .06, t - .06), (P + .06, HT + .06, t + WD + .06), 'steel', lin('#9aa4ab'), skip='b', flat=True)
    # 서쪽, 동쪽, 뒤쪽 벽과 지붕
    for y0, y1, t in rows:
        q([(0, y0, W), (DEEP, y0, W), (DEEP, y1, W), (0, y1, W)], (0, 0, -1), 'panel', t, **K); q([(0, y0, E), (DEEP, y0, E), (DEEP, y1, E), (0, y1, E)], (0, 0, 1), 'panel', t, **K); q([(DEEP, y0, W), (DEEP, y0, E), (DEEP, y1, E), (DEEP, y1, W)], (-1, 0, 0), 'panel', t, step=24)
    q([(0, H - .5, W), (0, H - .5, E), (DEEP, H - .5, E), (DEEP, H - .5, W)], (0, 1, 0), 'steel', lin('#c3c8ca'), step=24)
    for a, c, n in (((-.25, W), (-.25, E), (-1, 0, 0)), ((0, W + .25), (DEEP, W + .25), (0, 0, 1)), ((0, E - .25), (DEEP, E - .25), (0, 0, -1)), ((DEEP + .25, W), (DEEP + .25, E), (1, 0, 0))): q([(a[0], H - .5, a[1]), (c[0], H - .5, c[1]), (c[0], H, c[1]), (a[0], H, a[1])], n, 'panel', YEL, flat=True)
    for lo, hi in (((-.27, H, W - .03), (.03, H + .05, E + .03)), ((DEEP, H, W - .03), (-.27, H + .05, W + .27)), ((DEEP, H, E - .27), (-.27, H + .05, E + .03))): b(lo, hi, 'steel', lin('#d08400'), skip='b', flat=True)
    # 지붕 난간: 2m 마다 기둥, 가로대 둘
    if fine:
        for a, c in (((-.4, W + .4), (-.4, E - .4)), ((-.4, W + .4), (DEEP + 30, W + .4))): s.rail([(a[0], H, a[1]), (c[0], H, c[1])], 1.1, 2.0, 2, '#8d979d', .035)
    else: [s.bar((*a[:1], H + 1.1, a[1]), (*c[:1], H + 1.1, c[1]), .05, .05, 'steel', lin('#8d979d')) for a, c in (((-.4, W + .4), (-.4, E - .4)),)]
    # 홈통: 노란 띠 안의 물받이에서 내려온다. 6-앞에 보이는 셋은 잰 자리, 나머지 하나는 어림
    for d in (-24.5, 29.6, 51., tow[-1] - .35) if fine else (29.6, 51.): b((.02, 0, d - .1), (.24, H - .9, d + .1), 'steel', lin('#f0f3f4'), skip='bl', flat=True); fine and b((.02, H - 1.15, d - .2), (.34, H - .8, d + .2), 'steel', lin('#f0f3f4'), skip='l', flat=True)
    b((-9.8, 0, W - .24), (-10., H - .9, W - .02), 'steel', lin('#f0f3f4'), skip='bf', flat=True)
    if fine:
        for d in (-13., 18.9, 61.6): b((.0, 0, d - .04), (.03, Y, d + .04), 'steel', lin('#a7b2bb'), skip='tbl', flat=True)                          # 벽의 세로 이음
        b((-.02, 0, W - .06), (.06, H, W + .14), 'steel', lin('#e6ebee'), skip='tb', flat=True); b((-.14, 0, E - .06), (.06, H, E + .06), 'steel', lin('#d08400'), skip='tb', flat=True)
        b((-.02, 20.85, 69.1), (.05, 22.5, 70.4), 'steel', lin('#e6ebee'), skip='l', flat=True); q([(.06, 20.95, 69.2), (.06, 20.95, 70.3), (.06, 22.4, 70.3), (.06, 22.4, 69.2)], (1, 0, 0), 'glass', lin('#39434a'), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True)
        b((-23.2, 21.4, W - .05), (-22., 22.9, W), 'steel', lin('#4a545b'), skip='f', flat=True)
    # 서쪽 지붕 위 상자(설비실로 보임)
    b((-6.5, H - .5, W + 6), (-2.2, H + 3.3, W + 12), 'panel', PALE, skip='b'); b((-11.6, H - .5, W + 6), (-6.5, H + 3.5, W + 12), 'panel', T('#6f787d'), skip='b')
    return s


# ---------------------------------------------------------------- 내보내기
def write(parts, path):
    """parts: 이름 → Shell. 위치 int16(축마다 크기와 중심은 노드에), 노멀 int8, uv float32, 색 uint8, 칸·그늘 uint8"""
    B, views, acc, mesh, nodes = bytearray(), [], [], [], []
    def put(a, target, typ, comp, norm=False, **k):
        while len(B) % 4: B.append(0)
        views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes, 'target': target, **({'byteStride': a.dtype.itemsize * a.shape[1]} if target == 34962 else {})}); B.extend(a.tobytes()); acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a) if a.ndim > 1 else a.size, 'type': typ, **({'normalized': True} if norm else {}), **k}); return len(acc) - 1
    top = max(1., max(max(c) for s in parts.values() for c in s.c))
    for name, s in parts.items():
        P = np.array([tuple(p) for p in s.p], np.float32); lo, hi = P.min(0), P.max(0); c, h = (lo + hi) / 2, float((hi - lo).max() / 2); q = np.round((P - c) / h * 32767).astype(np.int16)
        N = np.round(np.array([tuple(n) for n in s.n]) * 127).astype(np.int8); C = np.array(s.c); L = np.array(s.l); tri = np.array([t for f in s.f for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))], np.uint32)
        A, Bv, Cv = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; tri = tri[np.linalg.norm(np.cross(Bv - A, Cv - A), axis=1) > 1e-7]     # 세모꼴로 접힌 면은 뺀다
        pad = lambda a: np.hstack([a, np.zeros((len(a), 1), a.dtype)]); T = np.array(s.t, np.float32); T -= np.floor(T.min(0))
        prim = {'attributes': {'POSITION': put(pad(q), 34962, 'VEC3', 5122, True, min=(q.min(0) / 32767).tolist(), max=(q.max(0) / 32767).tolist()), 'NORMAL': put(pad(N), 34962, 'VEC3', 5120, True), 'TEXCOORD_0': put(T, 34962, 'VEC2', 5126), 'COLOR_0': put(np.round(np.hstack([np.sqrt(C / top), np.ones((len(C), 1))]) * 255).astype(np.uint8), 34962, 'VEC4', 5121, True), '_LAY': put(np.round(np.stack([L[:, 0], L[:, 1] * 255, L[:, 0] * 0, L[:, 0] * 0], 1)).astype(np.uint8), 34962, 'VEC4', 5121)}, 'indices': put(tri.astype(np.uint16 if len(P) < 65536 else np.uint32).reshape(-1), 34963, 'SCALAR', 5123 if len(P) < 65536 else 5125)}
        mesh.append({'name': name, 'primitives': [prim]}); nodes.append({'name': name, 'mesh': len(mesh) - 1, 'translation': c.tolist(), 'scale': [h] * 3, 'extras': {'gain': top}}); print('PART', name, 'tris', len(tri), 'verts', len(P))
    J = {'asset': {'version': '2.0', 'generator': 'scripts/assets/buildings.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': mesh, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(B)}]}
    while len(B) % 4: B.append(0)
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B)); print(path, 28 + len(j) + len(B))

def to_scene(name, s):
    """블렌더에서 열어 볼 수 있게 장면에 올린다(칸마다 재질 이름, 색은 정점 색)"""
    m = bpy.data.meshes.new(name); m.from_pydata([(p.x, -p.z, p.y) for p in s.p], [], s.f); [m.materials.append(bpy.data.materials.get(k) or bpy.data.materials.new(k)) for k in LAYERS]
    for f, q in zip(s.f, m.polygons): q.material_index = s.l[f[0]][0]
    a = m.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c, l in zip(s.c, s.l) for x in (*[k * l[1] for k in c], 1)]); bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, m))

def crisp(s):
    """벽에 붙은 홈통과 모서리 덮개는 그늘 계산이 벽에 막혀 때 탄 것처럼 보이므로 너무 어두워지지 않게 한다"""
    for l in s.l:
        if l[0] == LAYERS.index('steel'): l[1] = max(l[1], .82)
    return s

def thin(s):
    for i in range(*s.lit): s.l[i][1] = .8
    return s

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_port import make
from buildings_east import make as east
from buildings_ara_west import make as west
def lift(s, small, wall=0):
    """땅속에 묻힌 점과 표지판 뒤에 숨은 점은 아주 어둡게 나온다. 그 어둠이 보이는 면으로 번지지 않게 한다"""
    lo = {LAYERS.index(k): v for k, v in (('rib', .8), ('plaster', .62), ('wood', .6))} if small else {}
    lo[LAYERS.index('glass')] = .85; lo[LAYERS.index('panel')] = wall       # wall: 벽에 붙은 골 줄이 벽을 가려 어두워지는 것을 막는다
    for p, l in zip(s.p, s.l): l[1] = max(l[1], lo.get(l[0], 0), .7 if p.y < 0 else 0)
    for i in getattr(s, 'pale', ()): s.l[i][1] = max(s.l[i][1], .88)        # 빛이 비쳐 드는 막 지붕
    return s
kit, port = make(Shell, lin)
if __name__ == '__main__':                                  # buildings_hangang.py 는 부품만 가져다 쓴다
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {'sicheon_0': sicheon(True).ao(), 'sicheon_1': sicheon(False).ao(rays=24), 'sicheonYard_0': thin(yard(True).ao()), 'sicheonYard_1': yard(False).ao(rays=24), 'sicheonFloor_0': yard(False, True), 'depot_0': crisp(depot(True).ao(8)), 'depot_1': crisp(depot(False).ao(8, 24))}
    for k, f in {**port, **(new := west(Shell, lin, kit)), **(far := east(Shell, lin, kit))}.items(): small = k in ('cabin', 'arbor'); sk = .4 if k in far else .015; wall = .88 if k == 'ribbed' or k in new else 0; parts[f'{k}_0'] = lift(crisp(f(True).ao(4 if small else 7, skin=sk)), small or k in new, wall); parts[f'{k}_1'] = lift(crisp(f(False).ao(4 if small else 7, 24, skin=sk)), small or k in new, wall)
    write(parts, args[0])
    if len(args) > 1: [to_scene(k, s) for k, s in parts.items()]; bpy.ops.wm.save_as_mainfile(filepath=args[1])
