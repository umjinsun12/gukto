"""남한강 자전거길을 넘거나 곁에 보이는 다리와 강가 구조물의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 4 -P scripts/assets/namhangang_spans.py -- <public/models/namhangang-spans-buildings.glb>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
b-arch: 목행교 서쪽의 중부내륙선 철교. 흰 아치가 하나씩 이어진 다리로, 교각의 자리와 폭과 위 버팀대는 참고 자료에서, 아치와 매단 재의 모양은 참고 자료(423·424번, 2026-10)에서 재었다. 높이는 423·424번의 수평선과 421번의 머리 위 여유에 맞춘 어림이다.
b-gauge: 목행교 북쪽 끝 서쪽의 물 높이 재는 탑과 그리로 건너가는 좁은 다리(423번).
b-wu 우륵대교(405·406번), b-mg 목계대교와 b-nh 국도 남한강대교(371번), b-gn·b-gs 강천2교(272번), b-sb 서부순환대로 고가(415번), b-tg 탄금대교(405·407번에 멀리 보이는 모습). 상판의 폭과 자리, 주탑과 이음매의 간격은 참고 자료에서, 색과 보와 교각의 모양은 참고 자료에서 재었다. 상판 높이는 양쪽 땅과 참고 자료의 수평선에 맞춘 어림이고, 보이지 않는 교각의 자리는 어림이다.
높이는 해발 그대로다. 기준점은 src/sections/namhangang-spans.json 에 적고, 놓는 일은 src/world/namhangang-bridges.ts 가 한다. 사진은 재는 데만 썼다."""
import bpy, os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ipobo import G, V, UP, lin, mul, write, args
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
class Line:
    """곧은 다리: 시작점에서 잰 거리 s, 옆 l(오른쪽 +), 높이는 다리의 기준 높이에서"""
    def __init__(w, a, b, y0, y1, mid): w.a, w.L = a, math.dist(a, b); w.t = V(((b[0] - a[0]) / w.L, 0, (b[1] - a[1]) / w.L)); w.n = V((-w.t.z, 0, w.t.x)); w.y0, w.y1 = y0, y1; c = V((a[0], 0, a[1])) + w.t * mid; w.o = (round(c.x, 1), round(c.z, 1))
    def y(w, s): return w.y0 + (w.y1 - w.y0) * s / w.L
    def p(w, s, l=0., y=0., flat=None): q = V((w.a[0] - w.o[0], 0, w.a[1] - w.o[1])) + w.t * s + w.n * l; q.y = w.y(s) + y if flat is None else flat; return q
def sweep(g, w, S, sec, mat, tint):
    """단면 (옆, 높이) 을 밀고 꺾인 자리는 모서리로 남긴다"""
    tw, th = g.size(mat); at = 0
    for p, q in zip(sec, sec[1:]): d = math.dist(p, q); g.grid([[w.p(s, *p), w.p(s, *q)] for s in S], mat, tint, lambda i, c: ((S[i] - S[0]) / tw, (at + c * d) / th)); at += d
def box_sec(l, w, y0, y1): return [(l - w / 2, y0), (l - w / 2, y1), (l + w / 2, y1), (l + w / 2, y0), (l - w / 2, y0)]

# ---- 중부내륙선 철교. 경도·위도 자료의 선로(53205,57661)→(53431,59140)를 따라 잰 교각 자리(m) -----------------------------
RAIL = ((53204.9, 57660.9), (53430.8, 59139.6)); PIERS = [-5.5, 64.] + [64 + 75.5 * k for k in range(1, 8)] + [592.5 + 70.4 * k for k in range(1, 12)]
RY0, RY1 = 78.9, 74.   # 선로 바닥의 높이. src/world/namhangang-rail.ts 의 ARCH 와 같아야 한다
def arch(k):
    a, b = PIERS[k], PIERS[k + 1]; w = Line(*RAIL, RY0, RY1, (a + b) / 2); W = lin('#d3dfe3'); D = lin('#5d676c'); C = lin('#bfc2be'); HW = 3.9; L = b - a; H = 11.6 * L / 70.4
    def f(g):
        A, B = a + .15, b - .15; S = [A, B] if g.q else [A, (A + B) / 2, B]
        for l in (-HW, HW): sweep(g, w, S, box_sec(l, 1.05, -1.35, .55), 'plaster', W); [g.poly([w.p(s, l + x * .525, y) for x, y in ((-1, -1.35), (1, -1.35), (1, .55), (-1, .55))], w.t * e, 'plaster', W) for s, e in ((A, -1), (B, 1)) if g.q < 2]
        sweep(g, w, S, [(-HW + .5, -.12), (HW - .5, -.12)], 'concrete', lin('#8f897e')); sweep(g, w, S, [(HW - .5, -.5), (-HW + .5, -.5)], 'plaster', lin('#41494d'))
        n = 11; at = lambda t, l: w.p(A + 1 + (B - A - 2) * t, l, .3 + H * 4 * t * (1 - t)); m = (22, 12, 8)[g.q]
        for l in (-HW, HW):
            P = [at(i / m, l) for i in range(m + 1)]
            for i in range(m): g.beam(P[i], P[i + 1], .95, 1.15, 'plaster', W, caps=False)
            for i in range(1, n):
                t = i / n; s = A + 1 + (B - A - 2) * t; g.beam(w.p(s, l, .5), at(t, l) - UP * .4, .34, .3, 'plaster', mul(W, .93), up=w.t, caps=False)
        if g.q < 2:
            for i in range(1, n): s = A + 1 + (B - A - 2) * i / n; g.beam(w.p(s, -HW, -.95), w.p(s, HW, -.95), .4, .75, 'steel', D, caps=False)
        X = [.5 + (i - 2) * 6.35 / (B - A - 2) for i in range(5)]   # 가운데 위의 가로 버팀대 다섯과 그 사이의 엇갈린 재 네 칸
        for t in X: g.beam(at(t, -HW), at(t, HW), .5, .55, 'plaster', W, caps=False)
        for t, u in zip(X, X[1:]): [g.beam(at(t, l), at(u, -l), .3, .3, 'plaster', W, caps=False) for l in (-HW, HW)]
        for s in ([a, b] if k == len(PIERS) - 2 else [a]):   # 교각: 넓적한 기둥과 양옆으로 내민 머리
            # 네모 기둥과 아래 모서리를 깎은 머리(126.10·126.25km 참고 자료, 2026-10). 밑으로 자전거길이 지나 머리를 얇게 한다
            foot = 74. if s < 0 else 54.; Q = [(-4.2, -1.75), (-4.2, -2.1), (-2.4, -2.9), (2.4, -2.9), (4.2, -2.1), (4.2, -1.75)]; g.beam(w.p(s, flat=foot), w.p(s, 0, -2.85), 2.6, 2.2, 'concrete', C, up=w.t, caps=False)
            for z in (-1, 1): g.poly([w.p(s + z * 1.25, x, q) for x, q in Q], w.t * z, 'concrete', C)
            for (x, p), (u, q) in zip(Q, Q[1:] + Q[:1]): g.poly([w.p(s - 1.25, x, p), w.p(s - 1.25, u, q), w.p(s + 1.25, u, q), w.p(s + 1.25, x, p)], w.p(s, (x + u) / 2, (p + q) / 2) - w.p(s, 0, -2.2), 'concrete', C)
            for l in (-HW, HW): g.beam(w.p(s, l, -1.75), w.p(s, l, -1.35), 1.2, .9, 'steel', lin('#565d60'), up=w.t)
    return f, w

# ---- 수위를 재는 탑과 좁은 트러스 다리 ----------------------------------------------------------------------------
def gauge():
    w = Line((53604.3, 57457.6), (53611.7, 57492.8), 70.1, 69.9, 20); L = w.L; ST, C = lin('#9ba19e'), lin('#8f8f86')
    def f(g):
        for l in (-.65, .65):
            for y in (-.1, 1.15): g.beam(w.p(0, l, y), w.p(L - 1.6, l, y), .1, .12, 'steel', ST)
            n = 14 if g.q < 2 else 6; d = (L - 1.6) / n
            for i in range(n): g.beam(w.p(i * d, l, -.1 if i % 2 else 1.15), w.p((i + 1) * d, l, 1.15 if i % 2 else -.1), .06, .06, 'steel', ST, caps=False); g.q < 2 and g.beam(w.p(i * d, l, -.1), w.p(i * d, l, 1.15), .06, .06, 'steel', ST, caps=False)
        g.poly([w.p(s, l, .0) for s, l in ((0, -.6), (0, .6), (L - 1.6, .6), (L - 1.6, -.6))], UP, 'steel', mul(ST, .8)); g.poly([w.p(s, l, -.08) for s, l in ((0, -.6), (0, .6), (L - 1.6, .6), (L - 1.6, -.6))], -UP, 'steel', mul(ST, .6))
        for s in (11., 23.):   # 문틀 모양 콘크리트 교각
            for l in (-.75, .75): g.beam(w.p(s, l, flat=56.), w.p(s, l, -.7), .45, .45, 'concrete', C, up=w.t)
            for y in (-.45, -3.6): g.beam(w.p(s, -1.1, y), w.p(s, 1.1, y), .5, .5, 'concrete', C)
        c = w.p(L, 0, 0); o = lambda y: V((c.x, y, c.z)); m = 8; y = w.y(L)
        g.pipe([o(55.), o(y - .9)], 1.05, 'concrete', C, sides=m); g.pipe([o(y - .9), o(y - .1)], 1.15, 'plaster', lin('#84513f'), sides=m)
        ring = lambda r, h: [o(y + h) + V((math.cos((j + .5) * math.tau / m) * r, 0, math.sin((j + .5) * math.tau / m) * r)) for j in range(m)]; g.poly(ring(2.1, 0), UP, 'concrete', C); g.poly(ring(2.1, -.16), -UP, 'concrete', C)
        P, Q, T, B = ring(2.05, 1.1), ring(2.05, .55), ring(2.05, 0), ring(2.1, -.16)
        for i in range(m): j = (i + 1) % m; g.beam(B[i], B[j], .06, .3, 'concrete', C); g.beam(P[i], P[j], .06, .06, 'steel', ST); g.beam(Q[i], Q[j], .05, .05, 'steel', ST); g.beam(T[i], P[i], .07, .07, 'steel', ST, up=w.t)
        g.beam(o(y), o(y + 1.9), .9, .8, 'steel', lin('#6b7376'), up=w.t); g.pipe([o(y + 1.9), o(y + 3.6)], .05, 'steel', ST); g.beam(o(y + 2.9) - w.n * .5, o(y + 2.9) + w.n * .5, .07, .07, 'steel', ST)
    return f, w

# ---- 길 위로 지나는 찻길 다리들 ----------------------------------------------------------------------------------
class Path:
    """꺾은 선을 따라가는 다리. 거리 s, 옆 l(오른쪽 +), 높이는 상판 윗면에서. up 은 [거리, 해발] 의 이은 선"""
    def __init__(w, P, up, mid): w.P = [V((x, 0, z)) for x, z in P]; w.D = [0.]; [w.D.append(w.D[-1] + (b - a).length) for a, b in zip(w.P, w.P[1:])]; w.L = w.D[-1]; w.up = up; c = w.on(mid); w.o = (round(c.x, 1), round(c.z, 1))
    def on(w, s): i = max(0, min(len(w.P) - 2, sum(d <= s for d in w.D) - 1)); a, b = w.P[i], w.P[i + 1]; return a + (b - a) * ((s - w.D[i]) / (w.D[i + 1] - w.D[i]))
    def tan(w, s): return (w.on(s + 7) - w.on(s - 7)).normalized()
    def y(w, s): return lerp(w.up, s)
    def p(w, s, l=0., y=0., flat=None): t = w.tan(s); q = w.on(s) + V((-t.z, 0, t.x)) * l - V((w.o[0], 0, w.o[1])); q.y = w.y(s) + y if flat is None else flat; return q
def lerp(T, s):
    for (a, p), (b, q) in zip(T, T[1:]):
        if s <= b: return p + (q - p) * max(0, s - a) / (b - a)
    return T[-1][1]
def cuts(a, b, d): n = max(1, round((b - a) / d)); return [a + (b - a) * i / n for i in range(n + 1)]
def vary(g, w, S, f, mat, tint):
    K = [f(s) for s in S]; tw, th = g.size(mat); at = 0
    for j in range(len(K[0]) - 1): d = math.dist(K[0][j], K[0][j + 1]); g.grid([[w.p(s, *k[j]), w.p(s, *k[j + 1])] for s, k in zip(S, K)], mat, tint, lambda i, c: ((S[i] - S[0]) / tw, (at + c * d) / th)); at += d
def post(g, w, s, l, ww, dd, y0, foot, mat, tint, y1=None):
    """네모 기둥"""
    g.beam(w.p(s, l, flat=foot), w.p(s, l, y0), ww, dd, mat, tint, up=w.tan(s), caps=False)
def deck(g, w, S, HW, wall, col, road, side='concrete'):
    """상판과 양쪽 콘크리트 난간벽"""
    sweep(g, w, S, [(-HW + .4, 0), (HW - .4, 0)], 'plaster' if road == 'asphalt' else 'concrete', lin('#6c6e70' if road == 'asphalt' else '#a3a49e')); sweep(g, w, S, [(-HW + .9, -.42), (HW - .9, -.42)][::-1], 'concrete', mul(col, .8))
    if road == 'asphalt':   # 네 차로와 가운데 콘크리트 분리대, 가의 흰 줄, 가운데 쪽 줄
        for l, h in ((-HW + 1.5, '#d5d6d1'), (HW - 1.5, '#d5d6d1'), (-1.3, '#d5d6d1'), (1.3, '#d5d6d1')): sweep(g, w, S, [(l - .08, .012), (l + .08, .012)], 'plaster', lin(h))
        sweep(g, w, S, [(-.3, 0), (-.12, .8), (.12, .8), (.3, 0)], 'concrete', col)
        for s in cuts(S[0], S[-1], 12)[:-1]:
            if g.q < 2: [sweep(g, w, [s, s + 5], [(k * 5.1 - .07, .012), (k * 5.1 + .07, .012)], 'plaster', lin('#d5d6d1')) for k in (-1, 1)]
    for k in (-1, 1): sweep(g, w, S, [(k * (HW - .9), -.42), (k * HW, -.3), (k * HW, wall), (k * (HW - .28), wall), (k * (HW - .42), 0)][::-k], side, col)
GREY, PALE = lin('#aaa79e'), lin('#c3bfb4')
def steel(w, a, b, HW, col, n, dep, piers, kind, road='concrete', wall=1.05, pc=GREY, foot=lambda s: 52., truss=False, ends=(), under=None):
    """강판 보나 트러스를 얹은 다리. under 를 적으면 맨 바깥 보의 바깥 면만 col 이고 안쪽 보와 밑면은 under 색이다"""
    top = -.42; dk = under or col
    def f(g):
        S = cuts(a, b, (12, 25, 50)[g.q]); deck(g, w, S, HW, wall, GREY, road); X = [(-HW + 1.5) + (2 * HW - 3) * i / (n - 1) for i in range(n)]
        if truss:
            for l in X:
                for y, h in ((top - .2, .4), (-dep, .35)): sweep(g, w, S, [(l - .2, y - h / 2), (l - .2, y + h / 2), (l + .2, y + h / 2), (l + .2, y - h / 2), (l - .2, y - h / 2)], 'plaster', col)
                if g.q == 2 and l not in (X[0], X[-1]): continue
                Z = cuts(a, b, 2. if g.q < 2 else 4.); [g.beam(w.p(p, l, (top - .3, -dep + .1)[i % 2]), w.p(q, l, (-dep + .1, top - .3)[i % 2]), .24, .24, 'plaster', col, caps=False) for i, (p, q) in enumerate(zip(Z, Z[1:]))]
            if g.q < 2: Z = cuts(a, b, 8.); [g.beam(w.p(z, X[0], -dep), w.p(z, X[-1], -dep), .3, .3, 'plaster', col, caps=False) for z in Z]
        else:
            if under: sweep(g, w, S, [(HW - .9, -.44), (-HW + .9, -.44)], 'plaster', dk)
            for l in X:
                web = [(l - .06, top), (l - .06, -dep), (l + .06, -dep), (l + .06, top)][::-1]
                if under: [sweep(g, w, S, web[i:i + 2], 'plaster', col if (i, l) in ((0, X[-1]), (2, X[0])) else dk) for i in range(3)]
                else: sweep(g, w, S, web, 'plaster', col)
                sweep(g, w, S, [(l - .35, -dep + .04), (l + .35, -dep + .04)], 'plaster', col if l in (X[0], X[-1]) else dk); sweep(g, w, S, [(l + .35, -dep), (l - .35, -dep)], 'plaster', mul(dk, .85))
            if g.q < 2:
                for z in cuts(a, b, 6.):
                    if z < b - .1: g.beam(w.p(z, X[0], (top - dep) / 2 - .1), w.p(z, X[-1], (top - dep) / 2 - .1), .25, dep * .45, 'plaster', mul(dk, .92), caps=False)
            if g.q == 0:
                for l, k in ((X[0], -1), (X[-1], 1)): [g.beam(w.p(z, l + k * .12, top), w.p(z, l + k * .12, -dep), .22, .05, 'plaster', col, up=w.tan(z), caps=False) for z in cuts(a, b, 6.)]
        for s, on in ends:
            if a <= s <= b: g.beam(w.p(s + on * .9, -HW, -3.6), w.p(s + on * .9, HW, -3.6), 1.8, 7.2, 'concrete', GREY)
        for s in piers:
            if not a <= s < b: continue
            t, y = w.tan(s), -dep - .35
            if kind == 'both':   # 두 번에 나누어 놓은 다리: 왼쪽은 네모 기둥 둘, 오른쪽은 둥근 기둥에 양팔 머리
                for l in (-HW + 2., -3.2): post(g, w, s, l, 1.5, 1.4, y - 1.2, foot(s), 'concrete', GREY)
                g.beam(w.p(s, -HW + .8, y - .6), w.p(s, -1.4, y - .6), 1.6, 1.2, 'concrete', GREY); c = HW / 2 + .2; m = (18, 10, 6)[g.q]
                g.pipe([w.p(s, c, flat=foot(s)), w.p(s, c, y - 1.4)], 1.45, 'concrete', PALE, sides=m)
                for z in (-1, 1): g.poly([w.p(s + z * 1.15, x, q) for x, q in ((.2, y), (HW - .4, y), (HW - .4, y - 1.), (c + 1.9, y - 2.4), (c - 1.9, y - 2.4), (.2, y - 1.))], t * z, 'concrete', PALE)
                Q = [(.2, y), (.2, y - 1.), (c - 1.9, y - 2.4), (c + 1.9, y - 2.4), (HW - .4, y - 1.), (HW - .4, y)]
                for (x, p), (u, q) in zip(Q, Q[1:]): g.poly([w.p(s - 1.15, x, p), w.p(s - 1.15, u, q), w.p(s + 1.15, u, q), w.p(s + 1.15, x, p)], (w.p(s, (x + u) / 2, (p + q) / 2) - w.p(s, c, y)), 'concrete', PALE)
            elif kind == 'tee':    # 둥근 외기둥에 끝으로 갈수록 얇아지는 양팔 머리
                m, e = (18, 10, 6)[g.q], HW - .5; g.pipe([w.p(s, 0, flat=foot(s)), w.p(s, 0, y - 2.)], 1.5, 'concrete', pc, sides=m); Q = [(-e, y), (-e, y - .95), (-1.9, y - 2.5), (1.9, y - 2.5), (e, y - .95), (e, y)]
                for z in (-1, 1): g.poly([w.p(s + z * 1.2, x, q) for x, q in Q], t * z, 'concrete', pc)
                for (x, p), (u, q) in zip(Q, Q[1:]): g.poly([w.p(s - 1.2, x, p), w.p(s - 1.2, u, q), w.p(s + 1.2, u, q), w.p(s + 1.2, x, p)], w.p(s, (x + u) / 2, (p + q) / 2) - w.p(s, 0, y), 'concrete', pc)
            elif kind == 'twin':
                for l in (-HW * .55, HW * .55): post(g, w, s, l, 2.4, 1.8, y - 1.3, foot(s), 'concrete', pc)
                g.beam(w.p(s, -HW + .7, y - .65), w.p(s, HW - .7, y - .65), 2., 1.3, 'concrete', pc)
            else: post(g, w, s, 0, HW * .72, 2.2, y - 1.3, foot(s), 'concrete', pc); g.beam(w.p(s, -HW + 1., y - .65), w.p(s, HW - 1., y - .65), 2.5, 1.3, 'concrete', pc)
            if g.q < 2: [g.beam(w.p(s, l, y), w.p(s, l, y + .37), .6, .6, 'steel', lin('#4f5557')) for l in X]
    return f
def box_(w, a, b, HW, piers, foot, ends=()):
    """콘크리트 상자 보와 네모 기둥(강천2교)"""
    def f(g):
        S = cuts(a, b, (12, 25, 50)[g.q]); deck(g, w, S, HW, .95, lin('#b9b8b1'), 'asphalt'); C = lin('#b3b1a9')
        sweep(g, w, S, [(-HW + .9, -.42), (-HW + 3.1, -.75), (-HW + 3.7, -2.7), (HW - 3.7, -2.7), (HW - 3.1, -.75), (HW - .9, -.42)][::-1], 'concrete', C)
        if g.q < 2: [g.pipe([w.p(s, k * (HW - .15), 1.2) for s in S], .04, 'steel', lin('#aeb4b6'), sides=4) for k in (-1, 1)]
        for s, on in ends:
            if a <= s <= b: g.beam(w.p(s + on * .9, -HW, -3.6), w.p(s + on * .9, HW, -3.6), 1.8, 7.2, 'concrete', C)
        for s in piers:
            if a <= s < b: post(g, w, s, 0, 4.6, 2.6, -2.95, foot(s), 'concrete', lin('#c0beb7')); g.q < 2 and [g.beam(w.p(s, l, -3.), w.p(s, l, -2.65), .8, .8, 'steel', lin('#4f5557')) for l in (-1.6, 1.6)]
    return f
WU = [95., 216., 341.5, 464., 589.5, 712.]   # 참고 자료 자리에서 높이 때문에 밀려 보이는 만큼(7m) 옮겼다
def wureuk(w, a, b, ends):
    """우륵대교: 상판 양옆에 낮은 주탑이 서고 짧은 케이블이 상판을 드는 다리. 교각은 위로 벌어지는 다리 둘"""
    HW, C = 11., lin('#b7bab6'); d = lambda s: 3.4 + 2.1 * max(0, 1 - min(abs(s - p) for p in WU) / 34) ** 1.6
    def f(g):
        S = sorted({round(q, 2) for q in cuts(a, b, (10, 20, 40)[g.q])} | {p + e for p in WU for e in ((-34, -20, -10, 0, 10, 20, 34) if g.q < 2 else (-34, 0, 34)) if a < p + e < b})
        deck(g, w, S, HW, .45, C, 'concrete'); vary(g, w, S, lambda s: [(-HW + .9, -.42), (-HW + 1.3, -1.), (-HW + 2.4, -d(s)), (HW - 2.4, -d(s)), (HW - 1.3, -1.), (HW - .9, -.42)][::-1], 'concrete', C)
        sweep(g, w, S, [(-.7, 0), (-.7, .85), (.7, .85), (.7, 0)], 'concrete', mul(C, .9))
        for k in (-1, 1):
            for y in (.8, 1.15): g.q < 2 and g.pipe([w.p(s, k * (HW - .2), y) for s in S], .05, 'steel', lin('#aeb4b6'), sides=4)
            if g.q == 0: [g.beam(w.p(s, k * (HW - .2), .4), w.p(s, k * (HW - .2), 1.2), .1, .1, 'steel', lin('#a3a9ab'), caps=False) for s in cuts(a, b, 2.5)]
        for s in cuts(a, b, 30) if g.q < 2 else []: g.pipe([w.p(s, 0, .8), w.p(s, 0, 9.5)], .09, 'steel', lin('#b4b9ba'), sides=5, r1=.06); [g.beam(w.p(s, 0, 9.5), w.p(s, k * 2.4, 9.9), .08, .08, 'steel', lin('#b4b9ba')) for k in (-1, 1)]
        for s in WU:
            if not a <= s < b: continue
            y = -d(s); foot = 50. if s > 300 else 58.
            for k in (-1, 1):
                Q = [(11.15, 9.6), (13.15, 9.6), (13.15, y + .5), (8.2, foot - w.y(s)), (4.6, foot - w.y(s)), (8.6, y - .2), (11.15, y + 1.2)]
                for z in (-2.7, 2.7):
                    for R in ([0, 1, 2, 6], [6, 2, 5], [2, 3, 4, 5]): g.poly([w.p(s + z, k * Q[i][0], Q[i][1]) for i in R], w.tan(s) * z, 'concrete', C)
                c = w.p(s, k * 10.4, y)
                for (x, p), (u, q) in zip(Q, Q[1:] + Q[:1]): n = w.p(s, k * (x - (q - p)), p + (u - x)) - w.p(s, k * x, p); n = n if (w.p(s, k * (x + u) / 2, (p + q) / 2) + n * .01 - w.p(s, k * (12.1 if p + q > 2 * y else 8.2), (p + q) / 2)).dot(n) > 0 else -n; g.poly([w.p(s - 2.7, k * x, p), w.p(s - 2.7, k * u, q), w.p(s + 2.7, k * u, q), w.p(s + 2.7, k * x, p)], n, 'concrete', C)
                for e in (-1, 1):
                    for i in range(0, 7, 1 if g.q < 2 else 3): g.pipe([w.p(s + e * 2.6, k * 12., 9. - i * .75), w.p(s + e * (36 - i * 3.7), k * (HW - .1), .3)], .11 if g.q < 2 else .16, 'plaster', lin('#c9cdcc'), sides=(6, 4, 3)[g.q])
            g.beam(w.p(s, -9.5, y - 1.2), w.p(s, 9.5, y - 1.2), 4.6, 2.4, 'concrete', C, up=UP)
        for s, on in ends:
            if a <= s <= b: g.beam(w.p(s + on * .9, -HW, -4), w.p(s + on * .9, HW, -4), 1.8, 8, 'concrete', C)
    return f
TG = [(0, 76.5), (158, 82.6), (300, 84.3), (431, 83.4), (580, 79.4)]
def tangeum(w, a, b, ends):
    """탄금대교: 가운데 세 칸에 안으로 기운 흰 아치 한 쌍씩. 큰 교각 둘은 위로 벌어진다"""
    A, C, W = [158., 231., 354., 431.], lin('#b9bab4'), lin('#d9dedd'); HW = 11.8; B = 15.2
    def f(g):
        S = cuts(a, b, (10, 20, 40)[g.q]); deck(g, w, S, HW, .95, C, 'concrete'); sweep(g, w, S, [(-HW + .9, -.42), (-HW + 3, -.9), (-HW + 4, -3.), (HW - 4, -3.), (HW - 3, -.9), (HW - .9, -.42)][::-1], 'concrete', C)
        for p, q in zip(A, A[1:]):
            if not a <= p < b: continue
            big = q - p > 100; H = 16. if big else 10.; m = (24, 14, 10)[g.q]; at = lambda t, k: w.p(p + 1.5 + (q - p - 3) * t, k * (B - 9. * 4 * t * (1 - t)), H * 4 * t * (1 - t))
            for k in (-1, 1):
                P = [at(i / m, k) for i in range(m + 1)]; [g.beam(u, v, 1.3, 1.5, 'plaster', W, caps=False) for u, v in zip(P, P[1:])]
                T = cuts(p, q, 25 if g.q < 2 else 60); [g.beam(w.p(u, k * B, -.7), w.p(v, k * B, -.7), 1., 1.6, 'plaster', W) for u, v in zip(T, T[1:])]
                n = round((q - p) / 9)
                for i in range(1, n):
                    s = p + (q - p) * i / n; t = (s - p - 1.5) / (q - p - 3); g.pipe([w.p(s, k * B, .1), at(t, k)], .07, 'plaster', W, sides=3)
                    if g.q < 2: g.beam(w.p(s, k * (HW - 1), -.8), w.p(s, k * B, -.8), .5, .7, 'plaster', W, caps=False)
            for t in ([.5] if not big else [.27, .37, .46, .54, .63, .73]): g.beam(at(t, -1), at(t, 1), .9, .8, 'plaster', W, caps=False)
        for s in [55., 106.] + A + [483., 533.]:
            if not a <= s < b: continue
            top = 14.5 if s in A else 8.; bot = 7. if s in A else 5.; T = 2.6 if s in A else 1.3; y = -3.05; t = w.tan(s); Q = [(-top, y), (top, y), (top, y - 1.6), (bot, y - 8), (bot, 50. - w.y(s)), (-bot, 50. - w.y(s)), (-bot, y - 8), (-top, y - 1.6)]
            for z in (-T, T): [g.poly([w.p(s + z, *Q[i]) for i in R], t * z, 'concrete', C) for R in ([0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5])]
            for k in (-1, 1): [g.poly([w.p(s - T, k * x, p), w.p(s - T, k * u, q), w.p(s + T, k * u, q), w.p(s + T, k * x, p)], (w.p(s, k, 0) - w.p(s, 0, 0)) - UP * (.8 if x != u else 0), 'concrete', C) for (x, p), (u, q) in zip(Q[1:5], Q[2:5])]
        for s, on in ends:
            if a <= s <= b: g.beam(w.p(s + on * .9, -HW, -4), w.p(s + on * .9, HW, -4), 1.8, 8, 'concrete', C)
    return f
def roads():
    """이름, 축, 상판 높이, 처음과 끝, 토막 길이, 만드는 함수"""
    out = {}
    def add(key, P, up, a, b, step, fn):
        E = cuts(a, b, step)
        for i, (p, q) in enumerate(zip(E, E[1:])): w = Path(P, up, (p + q) / 2); out[f'b-{key}{i}'] = (fn(w, p, q), w)
    add('wu', [(51087.9, 60017.8), (50666.2, 60672.1)], [(0, 79), (90, 82.8), (209, 87), (334, 89.6), (457, 91), (778, 91.6)], 5, 777, 128, lambda w, a, b: wureuk(w, a, b, ((5, -1), (777, 1))))
    B, T = lin('#2b5a7f'), lin('#2f8a74'); M = [(50209.4, 51968.8), (51494.6, 52076.5)]
    add('mg', M, [(0, 76.6), (150, 71.4), (640, 71.6), (1289, 76.2)], 1, 1288, 100, lambda w, a, b: steel(w, a, b, 10., B, 6, 2.5, [41., 96., 145.] + [192. + 50 * k for k in range(22)], 'both', foot=lambda s: 54., ends=((1, -1), (1288, 1))))
    add('nh', [(50135., 52013.4), (50291., 52024.6), (51551.3, 52140.8)], [(0, 81.4), (215, 76.4), (700, 77.5), (1421, 87.4)], 1, 1420, 100, lambda w, a, b: steel(w, a, b, 12.7, T, 5, 3.2, [68., 134., 199., 265.] + [316. + 51 * k for k in range(21)], 'twin', foot=lambda s: 54., truss=True, pc=lin('#b9b8b2'), ends=((1, -1), (1420, 1))))
    add('gn', [(38498.1, 32734.4), (38435.5, 32724.1), (38344.7, 32708.9), (38146.2, 32677.)], [(0, 79), (357, 84)], -2, 333, 112, lambda w, a, b: box_(w, a, b, 6.3, [29., 71, 122, 171, 222, 271, 306], lambda s: 52., ((-2, -1), (333, 1))))
    add('gs', [(38505.2, 32754.3), (38445.5, 32746.3), (38344.8, 32728.7), (38140.7, 32698.9)], [(0, 79), (369, 83.6)], 10, 356, 115, lambda w, a, b: box_(w, a, b, 6.4, [42., 83, 134, 184, 233, 282, 323], lambda s: 52., ((10, -1), (356, 1))))
    add('sb', [(52797.4, 58912.), (52766., 58975.), (52739.5, 59019.), (52722.8, 59039.3), (52684., 59089.5), (52646.3, 59132.7), (52600.5, 59181.9), (52586.7, 59197.6), (52550.8, 59230.3)], [(0, 80.6), (400, 87)], 6, 268, 66, lambda w, a, b: steel(w, a, b, 10.4, lin('#62dcbf'), 6, 2.6, [62., 118, 167, 217], 'tee', pc=lin('#b7b4ab'), road='asphalt', under=lin('#2c7859'), foot=lambda s: 62., wall=1.15, ends=((6, -1), (268, 1))))
    add('tg', [(51327., 60961.5), (51305.7, 60948.3), (51271.2, 60929.9), (51226.8, 60911.), (51148.4, 60880.8), (51053.7, 60843.3), (50930.3, 60796.2), (50881.4, 60776.3), (50849.2, 60761.7), (50823.4, 60748.1), (50797.7, 60731.3)], TG, 5, 576, 143, lambda w, a, b: tangeum(w, a, b, ((5, -1), (576, 1))))
    return out

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); parts, seat = {}, {}
    for name, (fn, w) in {**{f'b-arch{k}': arch(k) for k in range(len(PIERS) - 1)}, 'b-gauge': gauge(), **roads()}.items():
        seat[name] = w.o
        for q in (0, 1, 2): g = G(q); fn(g); parts[f'{name}_{q}'] = g.done(2.5, low=.55)
    json.dump(seat, open(os.path.join(ROOT, 'src/sections/namhangang-spans.json'), 'w')); write(parts, args[0])
