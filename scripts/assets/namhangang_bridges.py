"""남한강에서 자전거길이 지나는 다리 둘과 나무 경사로의 모형 만들기 (Blender 5.3):
blender -b --factory-startup -t 4 -P scripts/assets/namhangang_bridges.py -- <public/models/namhangang-bridges-buildings.glb>
그다음 node scripts/assets/pack_glb.mjs <만든 .glb>
남한강대교 84.46~84.96km, 목행교 123.75~124.17km, 목행교 남쪽의 나무 경사로 124.31~124.42km. 원포교 116.16~116.21km(397번): 얕은 아치 셋이 받치는 콘크리트 다리. 거리는 지금 게임 거리이고, 노선 자료(public/data/namhangang/route.json)를 읽어 길을 따라 만든다. 노선이 바뀌면 다시 돌린다.
상판의 폭, 이음매와 가로등의 자리, 경사로의 모양은 참고 자료에서, 난간과 턱과 목행교의 교각은 참고 자료(288·289·422~424번, 2026-10)에서 재거나 어림했다. 남한강대교의 보와 교각은 보이는 자료가 없어 어림이다. 사진은 재는 데만 썼다.
b- 는 토막 하나씩이며 높이는 해발 그대로다. 토막의 기준점은 src/sections/namhangang-bridges.json 에 적고, 놓는 일은 src/world/namhangang-bridges.ts 가 한다. f- 는 밟는 바닥이고 높이는 그 자리의 땅에서 잰다."""
import bpy, os, sys, math, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ipobo import G, V, UP, lin, mul, sheet, write, args
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
R = np.array(json.load(open(os.path.join(ROOT, 'public/data/namhangang/route.json')))['p'], float).reshape(-1, 3); D = np.r_[0, np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 2])))]
def rp(s): return np.array([np.interp(s, D, R[:, k]) for k in range(3)])
class Way:
    """거리 s, 옆 거리 l(오른쪽 +), 길에서 잰 높이 y 를 토막 기준점에서 잰 점으로"""
    def __init__(w, mid): p = rp(mid); w.o = (round(float(p[0]), 1), round(float(p[2]), 1))
    def dir(w, s): a, b = rp(s - 2.5), rp(s + 2.5); d = math.hypot(b[0] - a[0], b[2] - a[2]); return (b[0] - a[0]) / d, (b[2] - a[2]) / d
    def p(w, s, l=0., y=0., flat=None): q, (tx, tz) = rp(s), w.dir(s); return V((q[0] - tz * l - w.o[0], (q[1] + y) if flat is None else flat, q[2] + tx * l - w.o[1]))
    def t(w, s): tx, tz = w.dir(s); return V((tx, 0, tz))
def cuts(a, b, d): n = max(1, round((b - a) / d)); return [a + (b - a) * i / n for i in range(n + 1)]
def run(g, w, S, sec, mat, tint, low=None):
    """단면 (옆 거리, 길에서 잰 높이)를 길을 따라 민다. 꺾인 자리는 모서리로 남긴다. sec 이 함수면 자리마다 단면을 준다"""
    f = sec if callable(sec) else (lambda s: sec); K = [f(s) for s in S]; tw, th = g.size(mat); at = 0
    for j in range(len(K[0]) - 1):
        d = math.hypot(K[0][j + 1][0] - K[0][j][0], K[0][j + 1][1] - K[0][j][1]); g.grid([[w.p(s, *k[j]), w.p(s, *k[j + 1])] for s, k in zip(S, K)], mat, tint, lambda i, c: ((S[i] - S[0]) / tw, (at + c * d) / th)); at += d
def across(g, w, s, a, b, ds, y0, y1, mat, tint, l=0.):
    """길을 가로지르는 덩어리: 옆 a~b, 길을 따라 ds 두께"""
    g.beam(w.p(s, a, (y0 + y1) / 2), w.p(s, b, (y0 + y1) / 2), ds, y1 - y0, mat, tint)
def wall(g, w, s, l, wide, thick, top, foot, mat, tint, grow=0.):
    """벽 모양 교각: 길에서 top 만큼 아래에서 해발 foot 까지"""
    c = w.p(s, l, -top); t = w.t(s); n = V((-t.z, 0, t.x)); H = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; b = V((c.x, foot, c.z))
    A = [c + n * (x * wide / 2) + t * (z * thick / 2) for x, z in H]; B = [b + n * (x * (wide / 2 + grow)) + t * (z * (thick / 2 + grow)) for x, z in H]
    for i in range(4): j = (i + 1) % 4; m = (A[i] + A[j]) / 2 - c; g.poly([B[i], B[j], A[j], A[i]], m, mat, tint)
def lamp(g, w, s, l, h, arm, col, band=False):
    c = w.p(s, l); k = -math.copysign(1, l); t = w.t(s); n = V((-t.z, 0, t.x)) * k; m = (8, 5, 3)[g.q]
    g.pipe([c, c + UP * h], .085, 'steel', col, sides=m, r1=.055); g.pipe([c + UP * (h - .05), c + UP * (h + .28) + n * .35, c + UP * (h + .34) + n * arm], .04, 'steel', col, sides=max(3, m - 3)); a = c + UP * (h + .32) + n * arm; g.beam(a, a + n * .6 + UP * .03, .24, .09, 'steel', mul(col, .8))
    if band and g.q < 2: [g.pipe([c + UP * (.75 + i * .16), c + UP * (.91 + i * .16)], .094, 'plaster', lin('#d8a51c' if i % 2 else '#202224'), sides=m) for i in range(5)]
def joint(g, w, s, a, b, tooth=False, wide=.42, gap=.16, tint='#918e86'):
    """이음매: 밝은 콘크리트 띠 둘 사이의 쇠. 포장 위에 얹는 바닥(f-)으로 만든다"""
    def strip(s0, s1, mat, tint):   # 포장처럼 가장자리가 조금 낮다
        E = [(a - .1, -.012), (a + .7, .006), (b - .7, .006), (b + .1, -.012)]
        for p, q in zip(E, E[1:]): g.poly([w.p(s0, *p), w.p(s0, *q), w.p(s1, *q), w.p(s1, *p)], UP, mat, tint)
    for e in (-1, 1): strip(*sorted((s + e * gap, s + e * (gap + wide))), 'concrete', lin(tint))
    strip(s - gap, s + gap, 'steel', lin('#8b9193' if tooth else '#55595a'))
    if tooth:
        for i in range(int((b - a) / .22)): l = a + .11 + i * .22; e = .05 if i % 2 else -.05; g.poly([w.p(s + e - .06, l - .035, .008), w.p(s + e - .06, l + .035, .008), w.p(s + e + .06, l + .035, .008), w.p(s + e + .06, l - .035, .008)], UP, 'steel', lin('#4a4f50'))
def rusty(r):
    """칠이 벗겨져 군데군데 녹이 밴 관의 색"""
    A, B = lin('#b9b7b4'), lin('#6e4434'); K = {}
    def f(i, j):
        if i not in K: K[i] = min(1., max(0., r.gauss(.1, .12) + (r.random() < .16) * .6))
        k = K[i] * (1. if j % 7 in (1, 2, 3, 4) else .55); return tuple(x + (y - x) * k for x, y in zip(A, B))
    return f

# ---- 남한강대교 -------------------------------------------------------------------------------------------------
NA, NB, NL, NR = 84475., 84955.5, -6., 4.4
def namhan(a, b, i, n):
    def f(g, w):
        C, U, S = lin('#aaa69b'), lin('#918d83'), sorted(set(cuts(a, b, (10, 20, 40)[g.q]) + ([] if g.q > 1 else [round(q, 1) for e in (NA + 1, NB - 13) for q in cuts(e, e + 12, 4) if a < q < b]))); ST = lin('#e6eaeb')
        for L, R_, k in ((NL, NL + .4, 1), (NR, NR - .4, -1)): run(g, w, S, [(L, -.55), (L, .3), (R_, .3), (R_, -.03), (R_ + k * .4, -.03)][::k], 'concrete', C)
        run(g, w, S, [(NL, -.55), (NL + 2.4, -.8), (NL + 2.9, -2.9), (NR - 2.9, -2.9), (NR - 2.4, -.8), (NR, -.55)][::-1], 'concrete', U)
        # 난간: 턱 위의 짧은 기둥에 납작한 가로대 둘
        for l, k in ((NL + .2, 1), (NR - .2, -1)):
            for y in (.56, 1.0): run(g, w, S, [(l + k * .03, y - .085), (l + k * .13, y - .085), (l + k * .13, y + .085), (l + k * .03, y + .085), (l + k * .03, y - .085)][::-k], 'steel', ST)
            for s in cuts(a + 1, b - 1, (2, 2, 5)[g.q]):
                g.beam(w.p(s, l - k * .02, .3), w.p(s, l - k * .02, 1.13), .09, .11, 'steel', mul(ST, .9), up=w.t(s), caps=g.q == 0)
                if g.q == 0: g.beam(w.p(s, l, .3), w.p(s, l, .33), .3, .22, 'steel', ST, up=w.t(s)); g.beam(w.p(s, l - k * .02, 1.13), w.p(s, l - k * .02, 1.17), .13, .15, 'steel', lin('#6f7679'), up=w.t(s))
        for s in (NA + 60 * q for q in range(1, 8)):
            if a <= s < b: wall(g, w, s, -.8, 5.6, 1.9, 4.1, 34., 'concrete', U); across(g, w, s, -5.6, 4., 2.1, -4.1, -2.9, 'concrete', U)
        for s, l in ((84487.7, 4.15), (84587.5, 4.15), (84688, 4.15), (84786, 4.15), (84888, 4.15), (84537, -5.75), (84638, -5.75), (84736, -5.75), (84838, -5.75)):
            if a <= s < b: lamp(g, w, s, l, 9., 2., lin('#c2c8ca'))
        for s, e, on in ((NA, -1, i == 0), (NB, 1, i == n - 1)):
            if not on: continue
            wall(g, w, s + e * .9, -.8, 10.2, 1.5, .1, 40., 'concrete', U)
            for l in (NL + .25, NR - .25):   # 다리 끝의 비스듬한 콘크리트 기둥
                t, nn = w.t(s) * e, V((-w.t(s).z, 0, w.t(s).x)); c = w.p(s + e * .35, l); Q = [(0, -.6), (0, 1.38), (.42, 1.38), (.62, 1.2), (.86, .35), (.86, -.6)]; WH = lin('#cbc9c1')
                for z in (-.24, .24): g.poly([c + t * x + UP * y + nn * z for x, y in Q], nn * z, 'concrete', WH)
                for p, q in zip(Q, Q[1:]): d = V((q[1] - p[1], -(q[0] - p[0]), 0)); g.poly([c + t * x + UP * y + nn * z for (x, y), z in ((p, -.24), (q, -.24), (q, .24), (p, .24))], t * (p[1] - q[1]) + UP * (q[0] - p[0]) if p[0] or q[0] else -t, 'concrete', WH)
    return f

NU, NX, NZ = (.771, -.637), 38611.6, 36842.   # 이음매에서 북동쪽 큰길로 뻗는 축. 줄의 자리는 참고 자료(±0.1m)
def north(g, w):
    """남한강대교 북쪽 어귀의 줄: 다리의 줄을 큰길까지 잇고 건널목과 정지선을 긋는다"""
    y0 = rp(84466)[1]; WH, YE = lin('#d9d9d2'), lin('#c9971f')
    def q(u, v): return V((NX + NU[0] * u - NU[1] * v - w.o[0], float(np.interp(u, (-2, 5, 6), (rp(84476)[1] + .02, rp(84469)[1] + .02, y0 + .075))), NZ + NU[1] * u + NU[0] * v - w.o[1]))
    def line(P, wide, c):
        for (a, b), (d, e) in zip(P, P[1:]):
            n = max(1, round(abs(d - a) / 2)); T = [(a + (d - a) * i / n, b + (e - b) * i / n) for i in range(n + 1)]
            for (a_, b_), (d_, e_) in zip(T, T[1:]): g.poly([q(a_, b_ - wide / 2), q(a_, b_ + wide / 2), q(d_, e_ + wide / 2), q(d_, e_ - wide / 2)], UP, 'plaster', c)
    line([(.1, .5), (6, 1.25), (15.8, 1.85)], .14, YE); line([(20.3, 1.9), (33, 2.)], .14, YE)
    line([(.1, -2.45), (7.4, -1.35)], .12, WH); line([(.1, 3.7), (9, 4.8)], .12, WH); line([(20.4, -1.2), (33, -1.15)], .14, WH); line([(23, 4.95), (33, 5.1)], .14, WH)
    for u in (10.4, 13.2): line([(u, -1.2), (u + 2, -1.2)], .14, WH)
    for u in (8.8, 11.5, 14.2, 17, 19.8): line([(u, 4.85), (u + 1.8, 4.85)], .14, WH)
    for v in (-.75, .27, 1.2, 2.2, 3.2, 4.2): line([(16.1, v), (20.1, v)], .45, WH)
    line([(13.9, 3.4), (14.2, 3.4)], 2.8, WH); line([(21.8, .3), (22.1, .3)], 2.8, WH)

# ---- 목행교: 가운데가 얕고 교각 위가 깊은 보, 넓은 벽 교각, 이음매 사이 10m 는 얹은 보 --------------------------------
MA, MB, ML, MR = 123750., 124174.7, -6., 2.
HINGE = [q for k in range(7) for q in (123798.6 + 60.27 * k, 123809. + 60.27 * k) if q < 124165]; PIER = [123758.6 + 30.14 * k for k in range(14) if 123758.6 + 30.14 * k < 124160]
def depth(s): d = min(abs(s - p) for p in PIER); return 1.25 + 1.25 * max(0, 1 - d / 9.5) ** 1.7
def mokhaeng(a, b, i, n):
    def f(g, w):
        C, U = lin('#a2aab2'), lin('#b3a690'); S = sorted({round(q, 2) for q in cuts(a, b, (5, 10, 20)[g.q])} | {round(p + e, 2) for p in PIER for e in ((-9.5, -6, -3, -1, 1, 3, 6, 9.5) if g.q < 2 else (-9.5, 0, 9.5)) if a < p + e < b})
        for L, R_, k in ((ML, ML + .5, 1), (MR, MR - .5, -1)): run(g, w, S, [(L, -.42), (L, .28), (R_, .28), (R_, -.03), (R_ + k * .4, -.03)][::k], 'concrete', C)
        run(g, w, S, [(ML, -.42), (ML + .9, -.5), (MR - .9, -.5), (MR, -.42)][::-1], 'concrete', U)
        for l in (ML + 1.15, -2., MR - 1.15): run(g, w, S, lambda s: [(l - .25, -.45), (l - .25, -depth(s)), (l + .25, -depth(s)), (l + .25, -.45)][::-1], 'concrete', U)
        PO = lin('#b7bbbd'); N = cuts(a, b, (.55, 5, 10)[g.q])
        for l, k in ((ML + .25, 1), (MR - .25, -1)):
            for y in (.66, 1.0): g.pipe([w.p(s, l, y) for s in N], .05, 'plaster', rusty(g.r) if g.q == 0 else lin('#ab9d97'), sides=(7, 4, 3)[g.q])
            for q, s in enumerate(cuts(a + .95, b - .95, (1.9, 1.9, 5.7)[g.q])):
                big = g.q < 2 and any(abs(s - h) < .96 for h in HINGE); c = w.p(s, l, .26); g.beam(c, c + UP * .84, .42 if big else .16, .26, 'concrete', mul(PO, 1 + .1 * math.sin(q * 5.1)), up=w.p(s, l + 1) - w.p(s, l), caps=g.q == 0)
                if g.q == 0 and not big: g.beam(c + UP * .06, c + UP * .76, .175, .17, 'concrete', lin('#4d4a44'), up=w.p(s, l + 1) - w.p(s, l), caps=False)   # 기둥 옆면의 짙게 파인 홈
        for s in PIER:
            if a <= s < b: wall(g, w, s, -2., 6.4, 1.7, depth(s) - .1, 56., 'concrete', U); wall(g, w, s, -2., 7.2, 2.6, rp(s)[1] - 63.2, 56., 'concrete', mul(U, .85))
        for s, on in ((MA - .6, i == 0), (MB + .8, i == n - 1)):
            if on: wall(g, w, s, -2., 8., 1.3, .1, 62., 'concrete', U); s > MB and [wall(g, w, s + 1.9 + 3.2 * k, -2., 7.9, 3.3, .12, 62., 'concrete', U) for k in range(5)]   # 다리 뒤 어귀의 옹벽
        for k in range(9):
            s = 123766 + 50 * k
            if a <= s < b: lamp(g, w, s, ML + .75, 8., 1.5, lin('#9aa3a8'), True)
        # 가운데 노란 줄 위의 분리봉(423): 고무 턱에 꽂은 붉은 봉과 바닥에 바로 박은 검은 봉이 2m 마다 번갈아 선다
        if g.q < 2:
            for k in range(int((MB - MA - 8) / 2.05)):
                s = MA + 4 + 2.05 * k; c = w.p(s, -.7)
                if not a <= s < b: continue
                if k % 2 == 0: g.beam(w.p(s - .5, -.7, .07), w.p(s + .5, -.7, .07), .16, .14, 'plaster', lin('#232424' if k % 6 else '#d9ac1c'))
                A = lin('#c8301f' if k % 2 == 0 else '#33393b'); m = (6, 4)[g.q]; g.pipe([c + UP * .05, c + UP * .82], .04, 'plaster', A, sides=m)
                if g.q == 0: [g.pipe([c + UP * y, c + UP * (y + .07)], .043, 'plaster', lin('#e6e7e3'), sides=m) for y in (.4, .54, .68)]
    return f

# ---- 원포교 ---------------------------------------------------------------------------------------------------
WA, WB, WL, WR = 116162., 116212., -6.95, 3.8
def wonpo(g, w):
    C, U, RA_ = lin('#a59f90'), lin('#8b8679'), lin('#cdc9bd'); S = cuts(WA, WB, (1., 2., 5.)[g.q]); SP = (WB - WA - 5) / 3
    def low(s):   # 아치 밑면. 교각 1m 를 남기고 양끝은 벽이다
        k = (s - WA - 2.5) / SP; f = (k % 1 - .5) * SP / (SP / 2 - .5); return -5. if not 0 < k < 3 or abs(f) >= 1 else -.95 - 2.9 * (1 - math.sqrt(1 - abs(f) ** 2.4))
    for l, k in ((WL, 1), (WR, -1)):
        run(g, w, S, [(l, -.35), (l, .22), (l + k * .3, .22), (l + k * .3, -.03)][::k], 'concrete', C); run(g, w, S, [(l + k * .3, -.02), (l + k * 1.1, -.02)][::k], 'plaster', lin('#77787a'))   # 턱 안쪽은 포장색으로 잇는다
        run(g, w, S, lambda s: [(l + k * .12, low(s)), (l + k * .12, -.35), (l, -.35)][::k], 'concrete', C)
        for y in (.5, .8, 1.1): run(g, w, cuts(WA, WB, (2, 4, 10)[g.q]), [(l + k * .06, y - .06), (l + k * .14, y - .06), (l + k * .14, y + .06), (l + k * .06, y + .06), (l + k * .06, y - .06)][::-k], 'plaster', RA_)
        for s in cuts(WA + .5, WB - .5, 2 if g.q < 2 else 4): g.beam(w.p(s, l + k * .16, .2), w.p(s, l + k * .16, 1.18), .16, .16, 'plaster', mul(RA_, .93), up=w.t(s), caps=g.q == 0)
        # 어귀에서 길가로 벌어지는 난간
        P = [(WA, l + k * .1), (116154., 3.9), (116147., 2.5)] if k < 0 else [(WB, l + k * .1), (116218.5, -6.3)]
        for (a, x), (b, z) in zip(P, P[1:]):
            for y in (.5, .8, 1.1): g.beam(w.p(a, x, y), w.p(b, z, y), .08, .12, 'plaster', RA_)
            for i in range(1, 5): t = i / 4; q = w.p(a + (b - a) * t, x + (z - x) * t); g.beam(q - UP * .4, q + UP * 1.18, .15, .15, 'plaster', mul(RA_, .93), up=V((1, 0, 0)))
    run(g, w, S, lambda s: [(WL + .12, low(s)), (WR - .12, low(s))][::-1], 'concrete', U)
    for s, k in ((WA + .1, -1), (WB - .1, 1)): g.poly([w.p(s, WL + .1, -5.5), w.p(s, WR - .1, -5.5), w.p(s, WR - .1, -.2), w.p(s, WL + .1, -.2)], w.t(s) * k, 'concrete', C)
    for i in range(4): s = WA + 2.5 + SP * i; wall(g, w, s, (WL + WR) / 2, WR - WL - .1, 1.1 if 0 < i < 3 else 2., 3.6, 55., 'concrete', U, .25)

# ---- 나무 경사로. 바닥은 게임이 깔고 여기서는 난간과 밑을 만든다 --------------------------------------------------
RA, RB, RL, RR = 124318., 124409.5, -2.75, .75
BROWN = lin('#64483a')
def rail(g, P):
    """갈색 나무 난간: P 는 바닥 위의 점들"""
    for a, b in zip(P, P[1:]):
        for y, h in ((.42, .1), (.74, .1), (1.1, .11)): g.beam(a + UP * y, b + UP * y, .06 if y < 1 else .12, h, 'wood', mul(BROWN, 1.12))
    for p in P[::1 if g.q < 2 else 2]: g.beam(p - UP * .35, p + UP * 1.2, .12, .12, 'wood', BROWN, up=V((1, 0, 0)))
def ramp(a, b, i, n):
    def f(g, w):
        S = cuts(a, b, (2, 4, 8)[g.q]); IR = lin('#6d6a66')
        for l in (RL, RR): rail(g, [w.p(s, l) for s in cuts(a, b, 2 if g.q < 2 else 4)])
        run(g, w, S, [(RL - .08, -.02), (RL - .08, -.3), (RR + .08, -.3), (RR + .08, -.02)][::-1], 'wood', mul(BROWN, .8))
        for l in (RL + .5, RR - .5): run(g, w, S, [(l - .1, -.28), (l - .1, -.62), (l + .1, -.62), (l + .1, -.28)][::-1], 'steel', IR)
        for s in cuts(RA + 3, RB - 3, 6):
            if a <= s < b:
                across(g, w, s, RL + .1, RR - .1, .16, -.8, -.6, 'steel', IR)
                for l in (RL + .4, RR - .4): c = w.p(s, l, -.75); g.pipe([V((c.x, 60., c.z)), c], .09, 'steel', IR, sides=(8, 5, 3)[g.q])
    return f
# 위 어귀(인도에서 들어서는 마당)와 아래 어귀(붉은 자전거길로 넓게 벌어지는 마당)의 난간. 게임 좌표
def edge(s, l): q, (tx, tz) = rp(s), Way.dir(None, s); return (q[0] - tz * l, q[2] + tx * l)
SH = lambda P: [(x + .75, z) for x, z in P]   # 참고 자료 자리에서 경사로를 옮긴 만큼 함께 옮긴다
TOP = [edge(RA, RL), *SH([(53789.9, 57862.8), (53790.4, 57866.2), (53792.4, 57868.3), (53795., 57864.6), (53797.4, 57861.2), (53796., 57859.4)]), edge(RA, RR)]
FAN = [edge(RB, RR), *SH([(53797.2, 57762.), (53796.7, 57752.), (53796.4, 57749.5), (53798., 57744.5), (53801., 57741.2), (53802.5, 57737.6), (53799., 57739.), (53795.5, 57742.3), (53792.3, 57747.5), (53791., 57752.), (53789.5, 57757.), (53788.3, 57763.2), (53790.5, 57764.6), (53793., 57767.)]), edge(RB, RL)]
def yard(P, o, y):
    """바랜 널을 한 장씩 깐 바닥. 널 사이로 밑의 짙은 나무가 보인다"""
    def f(g):
        Z = [z for _, z in P]; dark = lin('#4a3c32')
        for k in range(int((max(Z) - min(Z)) / .15)):
            z = min(Z) + .075 + k * .15; X = sorted(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(P, P[1:] + P[:1]) if (a[1] <= z) != (b[1] <= z)); c = mul(lin('#9c9083'), g.r.uniform(.72, 1.02))
            for a, b in ((a + (b - a) * i / m, a + (b - a) * (i + 1) / m) for a, b in zip(X[::2], X[1::2]) for m in (max(1, round((b - a) / (9 if y is YS['ramp'] else 2))),) for i in range(m)):
                if b - a > .05: [g.poly([V((x - o[0], y(x, q) + h, q - o[1])) for x, q in ((a, z - e), (b, z - e), (b, z + e), (a, z + e))], UP, 'wood', t) for e, h, t in ((.066, .024, c), (.0755, .012, dark))]
    return f
def yz(z): S = np.arange(RA, RB + .1, .5); return float(np.interp(-z, [-rp(s)[2] for s in S], [rp(s)[1] for s in S]))   # 경사로는 북쪽(z 가 줄어드는 쪽)으로 내려간다
def fan(x, z):
    """아래 마당: 동쪽은 경사로를 잇고, 서쪽은 자전거길, 북쪽은 오르는 땅(게임의 땅 높이에 5cm)에 맞춘다"""
    a = float(np.interp(z, (57738, 57739, 57742, 57745, 57749, 57757), (72.5, 72.42, 72.08, 71.78, 71.66, 71.68))) if z < 57757 else float(np.interp(z, (57757, 57760.7, 57764.4, rp(RB)[2]), (71.68, 71.72, 71.84, rp(RB)[1]))); t = min(1, max(0, (float(np.interp(z, (57757, 57763.5), (53796.5, 53794.6))) - x) / float(np.interp(z, (57757, 57760), (5, 2.4))))); return a + (71.49 - a) * t if z > 57752 else a + (71.49 - a) * t * max(0, z - 57747) / 5
YS = {'top': lambda x, z: float(np.interp(z, (rp(RA)[2], 57861, 57867), (rp(RA)[1], rp(124314.5)[1] + .01, rp(124308)[1] + .01))) + max(0, x - 53793.8) * .045 * min(1, max(0, (z - 57860) / 3)) + .018 * min(1, max(0, (z - 57858) / 2)), 'fan': fan, 'ramp': lambda x, z: yz(z)}
def ends(which):
    def f(g, w):
        def pts(L, y): return [V((x - w.o[0], y(x, z), z - w.o[1])) for x, z in L]
        def fine(L): return [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for a, b in zip(L, L[1:]) for m in (max(1, round(math.dist(a, b) / 2)),) for k in range(m)] + [L[-1]]
        y = YS[which]
        if which == 'top': rail(g, pts(fine(TOP[:4]), y)); rail(g, pts(fine(TOP[6:]), y))
        else: rail(g, pts(fine(FAN[:7]), y)); rail(g, pts(fine(FAN[12:]), y))
    return f

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); parts, seat = {}, {}
    def put(name, mid, fn):
        w = Way(mid); seat[name] = w.o
        for q in (0, 1, 2): g = G(q); fn(g, w); parts[f'{name}_{q}'] = g.done(2.5, low=.5)
    for key, a, b, n, fn in (('b-namhan', NA, NB, 4, namhan), ('b-mokhaeng', MA, MB, 4, mokhaeng), ('b-ramp', RA, RB, 2, ramp)):
        for i in range(n): p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; put(f'{key}{i}', (p + q) / 2, fn(p, q, i, n))
    put('b-won', 116187, wonpo); put('b-top', 124311, ends('top')); put('b-fan', 124418, ends('fan'))
    w = Way(84466); seat['f-north'] = w.o; g = G(0); north(g, w); parts['f-north_0'] = g.done(1., low=.95)
    def strip(mid):   # 경사로의 바랜 나무 바닥
        w = Way(mid); o = w.o; S = cuts(mid - (RB - RA) / 4, mid + (RB - RA) / 4, 2); L = [w.p(s, RL) for s in S] + [w.p(s, RR) for s in S[::-1]]; return [(p.x + o[0], p.z + o[1]) for p in L]
    for i in range(4):   # 이음매는 포장 위에 얹는 바닥이다
        k, q = f'b-namhan{i}', f'b-mokhaeng{i}'; w = Way(NA + (NB - NA) * (i + .5) / 4)
        if i in (0, 3): g = G(0); joint(g, w, (NA, NB)[i == 3], NL + .4, NR - .4, True); parts[f'f-namhan{i}_0'] = g.done(1., low=.95); seat[f'f-namhan{i}'] = seat[k]
        a, b = (MA + (MB - MA) * (i + e) / 4 for e in (0, 1)); w = Way((a + b) / 2); g = G(0); [joint(g, w, s, ML + .5, MR - .5, wide=.27, gap=.05, tint='#9c978b') for s in HINGE + [MA, MB] if a <= s < b or (s == MB and i == 3)]; parts[f'f-mokhaeng{i}_0'] = g.done(1., low=.95); seat[f'f-mokhaeng{i}'] = seat[q]
    for name, P, k in (('f-top', TOP, 'b-top'), ('f-fan', FAN, 'b-fan'), *((f'f-ramp{i}', strip(RA + (RB - RA) * (i + .5) / 2), f'b-ramp{i}') for i in (0, 1))): g = G(0); yard(P, seat[k], YS[name[2:].strip('01')])(g); parts[name + '_0'] = g.done(1., low=.9); seat[name] = seat[k]
    json.dump(seat, open(os.path.join(ROOT, 'src/sections/namhangang-bridges.json'), 'w')); write(parts, args[0])
