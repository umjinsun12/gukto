"""새재 39~55km(연풍 행촌교차로, 이화령 고갯길, 문경새재 들머리와 문경읍)의 길가 건물에 쓰는 모형. 표 saejae-town.txt 가 자리와 크기를 정하고 buildings_namhangang_yangpyeong.py 가 읽어 public/models/saejae-town-buildings.glb 로 낸다.
바닥꼴과 지붕 색은 2026-12 에 본 참고 자료, 벽과 창, 층수는 참고 자료를 따랐다. 높이와 길에서 보이지 않는 벽은 어림이다. 상호, 글자, 상표, 현수막은 넣지 않는다.
모든 함수는 (s, 폭, 길이, 층, 바닥, 묻힌 밑). x 는 앞을 볼 때 오른쪽, z(+)가 앞이다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, at, block, out
from buildings_namhangang_lots import lid
from buildings_namhangang import brick
from buildings_bukhangang_gapyeong import prism
from buildings_saejae_mid import post
from buildings_saejae_river import corr, pitch, flank
from buildings_saejae_village import base, sash
import roofs as R
J = lambda w, l: (('s', w), ('n', w), ('e', l), ('w', l))
G0, G1 = '#46545c', '#39434a'
def spire(s, x, z, r, y0, y1, c, n=4, e=6, turn=math.pi / 4, sag=.35):
    """안으로 휜 뾰족 천막 지붕"""
    Q = [(r * (1 - t) ** (1 + sag * 1.6) + .05, y0 + (y1 - y0) * t) for t in [j / e for j in range(e + 1)]]; A = [(math.cos(turn + math.tau * j / n), math.sin(turn + math.tau * j / n)) for j in range(n + 1)]
    for (p, h), (q, k) in zip(Q, Q[1:]):
        for a, b in zip(A, A[1:]): s.quad([(x + a[0] * p, h, z + a[1] * p), (x + b[0] * p, h, z + b[1] * p), (x + b[0] * q, k, z + b[1] * q), (x + a[0] * q, k, z + a[1] * q)], (a[0] + b[0], 1.2, a[1] + b[1]), S, M(c), flat=True)
def flats(s, w, l, n, y, b, wall, low=None, nl=0, fr='#e3e4e0', roof='#a5a29a', gap=3.6, H_=3., top=.9, side='nsew', wide=1.8):
    """여러 층 네모 건물: 층마다 고른 창, 아래층 다른 벽, 옥상 난간벽"""
    x, z = w / 2, l / 2; h = y + H_ * n + .4; f = block(s, -x, x, -z, z, b, h + top, S, P_(wall), roof); base(s, f, w, l, y, y - b)
    for q, L in J(w, l):
        G = out(f[q], .03); low and G.rect(0, L, y + .35, y + H_ * nl + .3, S, P_(low), .0, step=3); s.lod < 2 and [G.slab(0, L, y + H_ * v + .22, y + H_ * v + .36, 0, .06, S, P_(wall, .82)) for v in range(1, n)]; G.slab(-.05, L + .05, h + top - .12, h + top + .06, 0, .14, S, P_(wall, .8))
        if q in side: m = max(1, round(L / gap)); [sash(G, L * (j + .5) / m - wide / 2, L * (j + .5) / m + wide / 2, y + H_ * v + 1.05, y + H_ * v + 2.35, fr, sill=s.lod < 1) for v in range(n) for j in range(m)]
    return f, h
def hood(s, x0, x1, z0, z1, y, c, t=.35, edge=None): s.box((x0, y, z0), (x1, y + t, z1), S, M(c), step=4); edge and s.box((x0 - .04, y + .04, z0 - .04), (x1 + .04, y + t - .06, z1 + .04), S, M(edge), step=4)
def tire40(s, w, l, F, y, b):
    """40.18km 오른쪽 긴 정비소. 앞이 트인 칸 여섯, 그 위의 흰 이마벽, 하늘색 비침 지붕, 앞으로 내민 얇은 차양"""
    x, z = w / 2, l / 2; h = y + F; W = P_('#c9ccca'); f = block(s, -x, x, -z, -z + .3, b, h, S, W); [s.box(p, q, S, W, step=3) for p, q in (((-x, b, -z), (-x + .3, h, z)), ((x - .3, b, -z), (x, h, z)))]; s.box((-x, b, -z), (x, y + .06, z), 'concrete', P_('#8d8a83'), step=5); corr(f['s'], w, y + .3, h, '#b9bdbc', .5)
    n = 6; [s.box((-x + w * j / n - .15, y, z - .35), (-x + w * j / n + .15, h, z), S, W, step=4) for j in range(n + 1)]; s.box((-x + .3, y + .06, -z + .32), (x - .3, h - .4, -z + .5), S, M('#3a3d3e'), step=4)
    [s.box((-x + w * j / n + .15, y, z - .3), (-x + w * (j + 1) / n - .15, y + 3.4, z - .1), S, M('#a9b0b2'), step=4) for j in (1, 4)]
    for j in range(n): a, c = -x + w * j / n, -x + w * (j + 1) / n; R.plane(s, (a, h + .1, z), (c, h + .1, z), (c, h + 1.1, -z - .3), (a, h + 1.1, -z - .3), R.tone('#6fa6c4' if j % 2 else '#7fb2cc', 'wave'), 'wave', low='#77736a')
    s.box((-x - .3, h - 1.5, z), (x + .3, h + .5, z + .25), S, M('#d3d6d3'), step=3); s.box((-x - .3, h - 1.75, z), (x + .3, h - 1.5, z + .3), S, M('#8b9294'), step=4)
    lid(s, (-x, h - 1.9, z + 4.2), (x, h - 1.9, z + 4.2), (x, h - 1.6, z + .2), (-x, h - 1.6, z + .2), .08, '#cfd6d8', '#9aa1a4'); [post(s, -x + .2 + (w - .4) * j / 5, z + 4., y, h - 1.9, .12, '#8b9294') for j in range(6)]
def rest48(s, w, l, F, y, b):
    """48.48km 전망 데크의 그늘 쉼터: 네 기둥과 얇은 판 지붕, 두 옆면의 나무 살 가림벽"""
    x, z = w / 2, l / 2; K = '#6f7d70'; D = '#8a6448'; [post(s, a, c, y - .1, y + 2.6, .14, K) for a in (-x + .1, x - .1) for c in (-z + .1, z - .1)]; hood(s, -x, x, -z, z, y + 2.55, K, .16); s.box((-x + .25, y + 2.71, -z + .25), (x - .25, y + 2.75, z - .25), S, M('#454d50'), step=4)
    for a in (-x + .1, x - 1.9): [s.box((a, y + .15 + .2 * j, -z + .06), (a + 1.8, y + .27 + .2 * j, -z + .12), S, M(D), step=4) for j in range(12)]
    [s.box((-x + .06, y + .15 + .2 * j, -z + .2), (-x + .12, y + .27 + .2 * j, z - .2), S, M(D), step=4) for j in range(12)]; s.box((-1.1, y, -.3), (1.1, y + .42, .3), S, M('#94694a'), step=4)
def drum51(s, w, l, F, y, b):
    """51.66km 오른쪽 둥근 전시관. 옅은 회색 벽돌 원통, 붉은 가는 띠 두 줄, 둘씩 짝지은 좁은 창, 짙은 낮은 고깔지붕"""
    r = w / 2; n = 40 if s.lod < 2 else 20; A = [(math.cos(math.tau * j / n), math.sin(math.tau * j / n)) for j in range(n)]; h = y + F; prism(s, [(a * r, c * r) for a, c in A], b, h, '#989aa4', '#8f8e90')
    for v, c, k in ((.0, '#8b8c94', .06), (F * .36, '#a0766a', .05), (F * .72, '#a0766a', .05), (F - .35, '#c1c2c6', .1)): [s.bar((a * (r + k * .5), y + v + .12, c_ * (r + k * .5)), (d * (r + k * .5), y + v + .12, e * (r + k * .5)), k * 2, .24, S, M(c)) for (a, c_), (d, e) in zip(A, A[1:] + A[:1])]
    [s.quad([(a * (r + .5), h, c * (r + .5)), (d * (r + .5), h, e * (r + .5)), (0, h + 1.7, 0), (0, h + 1.7, 0)], (a, 5, c), S, M('#4a4540'), flat=True) for (a, c), (d, e) in zip(A, A[1:] + A[:1])]
    for j in range(16):
        t = math.tau * j / 16; q = H.Face(s, (math.cos(t) * r, 0, math.sin(t) * r), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t))); [q.glaze(a, a + .42, y + v, y + v + 1.15, 1, [1], '#7d6a5c', G1, deep=.04) for v in (F * .17, F * .47, F * .8) if (j + int(v)) % 3 for a in (-.6, .2)]
def annex51(s, w, l, F, y, b):
    """51.66km 둥근 전시관 뒤의 네모 채들: 흰 이층, 짙은 유리 지붕, 옥상 유리 채광"""
    x, z = w / 2, l / 2; f, h = flats(s, w, l, 2, y, b, '#c3c4c2', gap=4.2, fr='#5c6164'); block(s, x - 11, x - .5, -z + .6, -z + 11.6, h, h + 3.1, S, P_('#8d9296'), '#454b4f'); s.box((-x + 1.5, h + .3, -z + 2), (-x + 8, h + 1.5, -z + 9), S, M('#7f9296'), step=4)
def stall51(s, w, l, F, y, b):
    """51.62km 광장 가의 먹거리 천막: 흰 뾰족 지붕, 붉은 물결 드림, 붉은 가림벽과 판매대"""
    x, z = w / 2, l / 2; [post(s, a, c, y - .1, y + 2.4, .09, '#c9ccc9') for a in (-x + .1, x - .1) for c in (-z + .1, z - .1)]; spire(s, 0, 0, w * .72, y + 2.45, y + 4.5, '#dcdedb'); V = [((-x, z), (x, z), (0, 1)), ((x, z), (x, -z), (1, 0)), ((x, -z), (-x, -z), (0, -1)), ((-x, -z), (-x, z), (-1, 0))]
    for (a, c, N) in V: s.quad([(a[0], y + 2., a[1]), (c[0], y + 2., c[1]), (c[0], y + 2.5, c[1]), (a[0], y + 2.5, a[1])], (N[0], 0, N[1]), S, M('#b8423f'), flat=True); s.quad([(a[0], y + 2., a[1]), (c[0], y + 2., c[1]), (c[0], y + 2.5, c[1]), (a[0], y + 2.5, a[1])], (-N[0], 0, -N[1]), S, M('#b8423f'), flat=True)
    s.box((-x + .2, y, -z + .2), (x - .2, y + 2.3, -z + .3), S, M('#a9423f'), step=4); s.box((-x + .3, y, z - 1.), (x - .3, y + .95, z - .4), S, M('#9a4340'), step=4)
def gate52(s, w, l, F, y, b):
    """52.03km 길을 가로지른 전통 문루(2024-09 참고 자료의 앞뒤 두 자리). 층층 돌 받침 위 굵은 붉은 기둥 셋과 앞뒤로 버틴 버팀 기둥, 옥빛 바탕에 무늬 칸을 그린 두 단 도리, 처마 밑의 짙은 공포, 귀가 크게 들린 긴 기와지붕과 용머리"""
    X = w / 2 - 4.1; e = y + F; RED = '#82332b'; TEAL = '#4a8a7c'; DK = '#2c463d'; K = '#42433f'; st = P_('#a9a79f'); o = 1.6
    for a in (-X, 0, X):
        h = 1.25 if a else .8; s.box((a - h, b, -3.2), (a + h, y + .28, 3.2), 'concrete', st, step=3); s.box((a - h + .3, y + .28, -2.6), (a + h - .3, y + .56, 2.6), 'concrete', st, step=3)
        s.box((a - .48, y + .56, -.48), (a + .48, e - 1.9, .48), S, M(RED), step=3); s.box((a - .62, e - 2.25, -.95), (a + .62, e - 1.9, .95), S, M(DK), step=4)
        for k in (-1, 1): s.bar((a, y + .5, k * 2.15), (a, y + 3., k * .7), .36, .36, S, M(RED)); s.box((a - .2, y + 2.75, min(k * .45, k * .95)), (a + .2, y + 3.7, max(k * .45, k * .95)), S, M(RED), step=4)
    B_ = X + 1.7
    s.box((-B_, e - 1.9, -.85), (B_, e - 1.3, .85), S, M(TEAL), step=3); s.box((-B_ - .1, e - 1.3, -.95), (B_ + .1, e - .68, .95), S, M(TEAL), step=3); s.box((-B_ - .15, e - 1.33, -.98), (B_ + .15, e - 1.26, .98), S, M('#243a34'), step=4)
    if s.lod < 2:                                                   # 도리의 무늬 칸: 옥빛 그림 칸과 희고 붉은 머리초가 번갈아 온다
        x, i = -B_ + .15, 0
        while x < B_ - .9:
            q = min(x + (2.1 if i % 2 else 1.35), B_ - .1)
            for k in (-1, 1):
                f = lambda u, v, h0, h1, c, d=.02: s.box((u, h0, min(k * .84, k * (.95 + d))), (v, h1, max(k * .84, k * (.95 + d))), S, M(c), step=5)
                if i % 2: f(x + .05, q - .05, e - 1.22, e - .76, '#39766a'); f(x + .05, q - .05, e - 1.84, e - 1.38, '#5b9788', -.08)
                else:
                    for h0, d in ((e - 1.23, .02), (e - 1.85, -.08)):
                        f(x + .05, q - .05, h0, h0 + .48, '#a7b3a4', d); f((x + q) / 2 - .34, (x + q) / 2 - .06, h0 + .08, h0 + .4, '#9a5548', d + .012); f((x + q) / 2 + .06, (x + q) / 2 + .34, h0 + .08, h0 + .4, '#3f7568', d + .012)
            x, i = q, i + 1
    for a in (-X, 0, X): s.box((a - .5, e - 1.95, -1.12), (a + .5, e - .62, 1.12), S, M('#6fa392' if a else '#5f9585'), step=4); s.box((a - .52, e - 1.7, -1.15), (a + .52, e - 1.5, 1.15), S, M('#9a5548'), step=5)
    for t, (z, h) in enumerate(((1.25, .3), (1.75, .62), (2.25, .95))): s.box((-B_ - .3 - .45 * t, e - .68 + h - .3, -z), (B_ + .3 + .45 * t, e - .68 + h, z), S, M(DK), step=3)   # 공포: 뒤의 짙은 층
    if s.lod < 2:
        n = 26 if s.fine else 13
        for j in range(n + 1):
            x = -B_ + 2 * B_ * j / n
            for k in (-1, 1):
                for z, h, c in ((1.5, -.66, '#6fa392'), (2., -.36, '#4b7e70'), (2.5, -.05, '#6b4a3c')): s.box((x - .16, e + h, min(k * .9, k * z)), (x + .16, e + h + .2, max(k * .9, k * z)), S, M(c), step=5)
    xo, zo = w / 2 - o, l / 2 - o; R.paljak(s, -xo, xo, -zo, zo, e, e + 2., e + 3.7, -X + .6, X - .6, 2., K, wood='#38564b', o=o, cc='#3a3b39', disc='#8f8f88', near='ns' if s.fine else '', low='#2f4a40', r=.17, lift=1.15, sag=.12)
    for k in (-1, 1):                                               # 용마루 끝의 용머리, 추녀 끝
        q = k * (X - .3); s.box((q - .3, e + 3.75, -.24), (q + .3, e + 4.5, .24), S, M('#3c3d3a'), step=4); s.box((min(q, q - k * .62), e + 4.3, -.17), (max(q, q - k * .62), e + 4.62, .17), S, M('#3c3d3a'), step=4); [s.bar((q, e + 4.4, d * .1), (q + k * .3, e + 5.05, d * .3), .08, .08, S, M('#3c3d3a')) for d in (-1, 1)]
        [s.box((k * (w / 2) - .14, e + 1.08, d * (l / 2) - .14), (k * (w / 2) + .14, e + 1.42, d * (l / 2) + .14), S, M('#8f8f88'), step=5) for d in (-1, 1)]
    for k in (-1, 1): s.box((-1.7, e - .62, min(k * 2.2, k * 2.62)), (1.7, e + .22, max(k * 2.2, k * 2.62)), S, M('#1f1f1d'), step=5)   # 현판(글자는 넣지 않는다)
def mall52(s, w, l, F, y, b):
    """52.09km 왼쪽 이층 벽돌 상가: 붉은 벽돌, 위층을 가로지른 흰 난간과 긴 복도, 짙은 기와지붕, 아래층 가게 유리문"""
    x, z = w / 2, l / 2; B = '#94695a'; e = y + 6.4; f = block(s, -x, x, -z, z - 1.6, b, e, S, P_(B)); [brick(f[q], 0, L, y + .2, e, B, .01, .9) for q, L in J(w, l - 1.6)]; s.box((-x, y + 3.05, z - 1.7), (x, y + 3.35, z), S, M('#c9c5ba'), step=3); G = out(f['n'], .03); m = 7
    for j in range(m): a = w * (j + .5) / m; G.glaze(a - 1.5, a + 1.5, y + .1, y + 2.6, 3, [2, .6], '#7d5a48', G1); G.glaze(a - 1.2, a + 1.2, y + 4.1, y + 5.6, 2, [1], '#d9dcda', G0); s.box((-x + w * j / m - .15, y, z - .3), (-x + w * j / m + .15, e, z), S, P_(B), step=3)
    s.box((x - .15, y, z - .3), (x + .15, e, z), S, P_(B), step=3); [s.bar((-x, y + 3.35 + v, z - .1), (x, y + 3.35 + v, z - .1), .06, .06, S, M('#dfe0dc')) for v in (.35, .7, 1.)]; s.lod < 2 and [s.bar((-x + w * j / 40, y + 3.35, z - .1), (-x + w * j / 40, y + 4.35, z - .1), .04, .04, S, M('#dfe0dc')) for j in range(41)]
    R.giwa(s, -x, x, -z, z, e, 2.1, '#474d52', .8, near='n' if s.fine else '', low='#6a5a4a', r=.12)
def inn52(s, w, l, F, y, b):
    """52.09km 왼쪽 벽돌 삼층 숙박동. 분홍빛 벽돌, 옥상 둘레의 하늘색 띠, 태양광 판"""
    f, h = flats(s, w, l, 3, y, b, '#a97a68', gap=3.6, fr='#d9dcda'); x, z = w / 2, l / 2; [f[q].slab(-.1, L + .1, h + .1, h + 1.05, 0, .2, S, M('#4f8fa8')) for q, L in J(w, l)]
    for j in range(4): c = -z + 2.6 + (l - 4.) * j / 4; s.quad([(-x + 1, h + 1., c), (x - 1, h + 1., c), (x - 1, h + 2.1, c + 1.9), (-x + 1, h + 2.1, c + 1.9)], (0, 1, -.5), S, M('#33475c'), flat=True)
def black52(s, w, l, F, y, b):
    """52.12km 오른쪽 검은 골판 단층 가게와 앞 데크"""
    x, z = w / 2, l / 2; K = '#33363a'; f = block(s, -x, x, -z, z, b, y + 4.2, S, P_(K), '#595e62'); [corr(f[q], L, y + .3, y + 4.2, K, .45) for q, L in J(w, l)]; G = out(f['n'], .06); G.glaze(1., w * .55, y + .1, y + 2.8, 4, [1], '#26282b', '#55666b'); s.box((-x, b, z), (x, y + .3, z + 3.), S, M('#7b5f48'), step=4)
def craft52(s, w, l, F, y, b):
    """52.81km 오른쪽 기와지붕 전수관. 흰 이층 벽에 붉은 기둥, 검푸른 큰 팔작지붕과 앞으로 나온 채"""
    K = '#3f6673'; x, z = w / 2, l / 2
    def hall(W_, L_, e, near):
        o = 1.6; a, c = W_ / 2 - o, L_ / 2 - o; f = block(s, -a, a, -c, c, b, e, S, P_('#cfcdc6'))
        for q, L in J(2 * a, 2 * c):
            m = max(2, round(L / 4.)); G = out(f[q], .03); [G.slab(L * j / m - .2, L * j / m + .2, y, e, 0, .16, S, M('#8f7a6e')) for j in range(m + 1)]; [G.glaze(L * (j + .5) / m - 1.1, L * (j + .5) / m + 1.1, y + v, y + v + 1.7, 2, [1], '#6f5a48', G0) for j in range(m) for v in (.8, 4.3)]; G.slab(0, L, e - .8, e - .1, 0, .3, S, M('#5b7f74')); G.slab(0, L, y + 3.2, y + 3.6, 0, .2, S, M('#a9a59b'))
        R.paljak(s, -a, a, -c, c, e, e + L_ * .22, e + L_ * .4, -a + L_ * .25, a - L_ * .25, L_ * .24, K, wood='#5b7f74', o=o, cc='#34545f', disc='#a9b4b5', near=near if s.fine else '', low='#4f6f62', r=.14)
    at(s, 0, z - 9.25, 0, lambda: hall(w, 18.5, y + 7.4, 'n')); at(s, -x + 8.2, 0, 270, lambda: hall(l, 16.4, y + 6.7, 'n'))
def conc52(s, w, l, F, y, b):
    """52.8km 오른쪽 삼층 콘크리트 건물: 층마다 길게 이어진 가로창과 회색 띠, 한쪽 끝의 창 없는 계단실"""
    x, z = w / 2, l / 2; h = y + 10.2; C = '#969a9c'; f = block(s, -x, x, -z, z, b, h, S, P_(C), '#8f8c85'); base(s, f, w, l, y, y - b)
    for q, L in J(w, l):
        G = out(f[q], .03)
        for v in range(3): (G.glaze(1.2, L - (7 if q in 'ns' else 1.2), y + 3.3 * v + 1.1, y + 3.3 * v + 2.4, max(2, round(L / 1.7)), [1], '#5c6164', '#4f5d64'), G.slab(0, L, y + 3.3 * v + 2.7, y + 3.3 * v + 3.3, 0, .35, S, P_('#a9acab')))
    s.box((-x - .6, b, -z - .4), (-x + 5., h + 2.6, z + .4), S, P_('#85898c'), step=3); s.box((-x + 7, h, -2.4), (-x + 13, h + 2.2, 2.4), S, P_(C), step=4)
def still52(s, w, l, F, y, b):
    """52.64km 오른쪽 들머리의 구리 증류기 조형물: 배가 부른 솥, 길을 건너는 긴 관, 반대편의 구리 원통"""
    C = '#9a5f49'; n = 16; k_ = .72; x = w / 2; ring = lambda r, h, cx: [(cx + r * math.cos(math.tau * j / n), h, r * math.sin(math.tau * j / n)) for j in range(n)]
    def turn(cx, P):
        for (r, h), (q, k) in zip(P, P[1:]):
            A, B = ring(r, h, cx), ring(q, k, cx); [s.quad([A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]], (A[j][0] + A[(j + 1) % n][0] - 2 * cx, (r - q) * 3, A[j][2] + A[(j + 1) % n][2]), S, M(C), flat=True) for j in range(n)]
    def up(P): return [(r * .84, y + (h - y) * k_ if h > y else h) for r, h in P]
    turn(-x, up( [(1.35, b), (1.35, y + .5), (1.55, y + .9), (1.5, y + 1.8), (1.05, y + 2.3), (.55, y + 2.6), (.5, y + 2.9), (.72, y + 3.3), (.6, y + 3.8), (.3, y + 4.6), (.26, y + 6.), (.05, y + 6.2)])); turn(x, up([(.56, b), (.56, y + 1.6), (.34, y + 1.7), (.34, y + 3.3), (.48, y + 3.4), (.48, y + 6.6), (.05, y + 6.8)]))
    s.bar((-x, y + 4.15, 0), (x, y + 4.5, 0), .24, .24, S, M(C)); [s.bar((x + a * .5, y + 1.1, c * .5), (x + a * .5, y + 2.45, c * .5), .08, .08, S, M('#8a8f90')) for a in (-.62, .62) for c in (-.4, .4)]
def booth52(s, w, l, F, y, b):
    """52.7km 오른쪽 길가의 크림색 뾰족 천막"""
    x = w / 2; [post(s, a, c, y - .1, y + 2.4, .1, '#c3c6c3') for a in (-x + .1, x - .1) for c in (-x + .1, x - .1)]; spire(s, 0, 0, w * .72, y + 2.4, y + 4.9, '#cfc9b6'); s.box((-x + .1, y, -x + .1), (x - .1, y + 2.4, x - .1), S, M('#b9b5a6'), step=4); s.box((-x + .5, y + .9, x - .1), (x - .5, y + 2., x - .05), S, M('#6d6f6a'), step=4)
def stone52(s, w, l, F, y, b):
    """52.56km 왼쪽 축대 위 단층 전시관. 옅은 막돌 벽 토막 사이로 나무 판과 짙은 유리, 납작한 짙은 지붕"""
    P = [(-20, 4.5), (-15.5, -3), (0, -17), (15, -2), (18.5, 8), (-9, 17)]; prism(s, P, b, y - .02, '#5f6350', '#5f6350'); prism(s, P, y - .02, y + 3.3, '#8a6a4c', '#5b6366')
    for a, c in zip(P, P[1:] + P[:1]):
        L = math.dist(a, c); u = ((c[0] - a[0]) / L, (c[1] - a[1]) / L); q = H.Face(s, (a[0] + u[1] * .05, 0, a[1] - u[0] * .05), u, (u[1], -u[0])); m = max(2, round(L / 7))
        for j in range(m): t = L * j / m; q.slab(t, t + L / m * .42, y - .3, y + 3.3, 0, .35, 'concrete', P_('#b7ae9c')); q.glaze(t + L / m * .5, t + L / m * .94, y + .3, y + 2.7, 3, [1], '#3b3f42', G0)
    prism(s, [(a * 1.05, c * 1.05) for a, c in P], y + 3.3, y + 3.9, '#4c5356', '#5b6366')
def panel53(s, w, l, F, y, b):
    """53.70km 오른쪽 삼층. 은회색 금속판 틀 안에 위 두 층의 초록 유리, 아래층 유리문, 한쪽의 높은 계단실"""
    x, z = w / 2, l / 2; h = y + 10.6; C = '#8f9498'; f = block(s, -x, x, -z, z, b, h, S, P_(C), '#4f8a72'); G = out(f['n'], .05); base(s, f, w, l, y, y - b, h=.2)
    for q, L in J(w, l): s.lod < 2 and [f[q].rect(0, L, y + v, y + v + .05, S, P_(C, .7), .02, flat=True) for v in (1.8, 3.6, 5.4, 7.2, 9.)]; q in 'esw' and [sash(out(f[q], .03), L * a, L * a + 1.5, y + v, y + v + 1.3, '#5c6164') for a in (.2, .6) for v in (1.2, 4.6, 7.8)]
    G.glaze(1.4, w - 1.4, y + 4.1, y + 9.3, 7, [1, 1, 1], '#7d8386', '#3f6a62'); G.glaze(1.2, w * .46, y + .4, y + 3.1, 3, [1], '#7d8386', '#47606a'); G.glaze(w * .56, w - 1.2, y + .1, y + 3.1, 3, [1], '#7d8386', G1); [f['n'].slab(a, c, y, h, 0, .5, S, P_('#b5b9bb')) for a, c in ((0, .9), (w - .9, w))]; f['n'].slab(0, w, h - 1., h, 0, .5, S, P_('#b5b9bb')); s.box((-x, h, -z), (-x + 3.2, h + 2., -z + 5), S, P_(C), step=4)
def inn53(s, w, l, F, y, b):
    """53.68km 오른쪽 벽돌 사층 숙박동과 짙은 갈색 옥탑"""
    f, h = flats(s, w, l, 4, y, b, '#b28a77', gap=3.4, fr='#dfe0dc', roof='#5f8a72'); x, z = w / 2, l / 2; s.lod < 1 and [brick(f[q], 0, L, y + .3, h, '#b28a77', .01, .9) for q, L in (('n', w), ('e', l))]
    s.box((-x + .5, h, -z + .5), (-x + 4.8, h + 5.2, -z + 4.8), S, P_('#c0a08e'), step=3); s.box((-x + .3, h + 3.4, -z + .3), (-x + 5., h + 5.4, -z + 5.), S, P_('#5c4038'), step=3); s.box((x - 5, y + 3., z), (x, y + 3.3, z + 1.8), S, M('#8b8f8e'), step=4)
def shop53(s, w, l, F, y, b):
    """53.74km 왼쪽 이층 흰 비늘판 건물. 분홍 지붕, 앞에 나란한 뾰족 박공 둘, 둥근 머리 창"""
    x, z = w / 2, l / 2; e = y + 6.6; W = '#d3d1ca'; K = '#b98a83'; f = block(s, -x, x, -z, z, b, e, S, P_(W)); base(s, f, w, l, y, y - b); r = l * .24; flank(s, -x, x, -z, z, e, r, P_(W), 'x'); T = R.tone(K, 'wave')
    for k in (-1, 1): R.plane(s, *((-x - .5, e - .15, z + .5), (x + .5, e - .15, z + .5), (x + .5, e + r, 0), (-x - .5, e + r, 0)) if k > 0 else ((x + .5, e - .15, -z - .5), (-x - .5, e - .15, -z - .5), (-x - .5, e + r, 0), (x + .5, e + r, 0)), T, 'wave', low='#6a5a54')
    for q, L in J(w, l): s.lod < 2 and [f[q].rect(0, L, y + .4 + .3 * v, y + .43 + .3 * v, S, P_(W, .78), .012, flat=True) for v in range(20)]
    def eye(q, a, h, r_=.75, t=1.9):
        G = out(f[q], .035); G.rect(a - r_, a + r_, h, h + t - r_, S, M('#3f5a50'), .0, flat=True); G.rect(a - r_ * .8, a + r_ * .8, h + t - r_, h + t - r_ * .45, S, M('#3f5a50'), .0, flat=True); G.rect(a - r_ * .45, a + r_ * .45, h + t - r_ * .45, h + t - r_ * .15, S, M('#3f5a50'), .0, flat=True); G.slab(a - .04, a + .04, h, h + t - r_ * .2, 0, .05, S, M('#dfe0dc')); G.slab(a - r_, a + r_, h + .8, h + .86, 0, .05, S, M('#dfe0dc'))
    for c in (-w * .2, w * .14):
        g = 3.6; t = 3.; s.box((c - g, b, z), (c + g, e, z + .7), S, P_(W), step=3); s.quad([(c - g, e, z + .7), (c + g, e, z + .7), (c, e + t, z + .7), (c, e + t, z + .7)], (0, 0, 1), S, P_(W), flat=True); v = z - z * t / r * 1. if r > t else 0
        for k in (-1, 1): R.plane(s, *((c + g + .4, e - .4, z + 1.1), (c + g + .4, e - .4, v), (c, e + t + .1, v), (c, e + t + .1, z + 1.1)) if k > 0 else ((c - g - .4, e - .4, v), (c - g - .4, e - .4, z + 1.1), (c, e + t + .1, z + 1.1), (c, e + t + .1, v)), T, 'wave', low='#6a5a54')
        q = H.Face(s, (c + g, 0, z + .73), (-1, 0), (0, 1)); [(q.rect(a - .7, a + .7, y + v_, y + v_ + 1.3, S, M('#3f5a50'), .0, flat=True), q.rect(a - .45, a + .45, y + v_ + 1.3, y + v_ + 1.7, S, M('#3f5a50'), .0, flat=True), q.slab(a - .04, a + .04, y + v_, y + v_ + 1.6, 0, .05, S, M('#dfe0dc'))) for a in (g,) for v_ in (.9, 4.2)]
    [eye('n', a, y + v) for a in (w * .05, w * .5, w * .86, w * .95) for v in (.8, 4.1)]; [eye(q, l * a, y + v) for q in 'ew' for a in (.2, .5, .8) for v in (.8, 4.1)]; G = out(f['n'], .05); G.glaze(w * .52, w * .62, y + .1, y + 2.4, 3, [1], '#3f5a50', G1)
def apt53(s, w, l, F, y, b):
    """53.80km 왼쪽 열 층 아파트 한 동. 앞에 청록 유리 발코니 두 줄, 가운데 계단실 창, 아래 두 층의 붉은 돌, 창 없는 회색 옆벽"""
    x, z = w / 2, l / 2; n = 10; h = y + 2.85 * n + .5; f = block(s, -x, x, -z, z, b, h + 1.1, S, P_('#bdb3a6'), '#7d8183'); base(s, f, w, l, y, y - b); [out(f[q], .02).rect(0, l, y + .3, h + 1.1, S, P_('#83898f'), .0, step=3) for q in 'ew']; G = out(f['n'], .03); G.rect(0, w, y + .35, y + 5.9, S, P_('#a57f73'), .0, step=3)
    for v in range(n):
        t = y + 2.85 * v + .3
        for a in (.6, w - 9.6): (G.glaze(a, a + 9., t + .95, t + 2.5, 6, [1], '#9fb0ae', '#3f7a78'), s.lod < 2 and [f['n'].slab(a, a + 9., t + c, t + c + .05, .1, .3, S, M('#8b9294')) for c in (.35, .65, .95)], f['n'].slab(a - .1, a + 9.1, t - .12, t + .12, 0, .3, S, P_('#a39a8d')))
        G.glaze(w / 2 - .8, w / 2 + .8, t + 1.3, t + 2.3, 2, [1], '#d9dcda', G0); [sash(out(f['s'], .03), a, a + 1.9, t + 1., t + 2.2) for a in (2., 7., 11.5, 16., 21.)]
    s.box((-2.6, h + 1.1, -z + 1), (2.6, h + 4., z - 3), S, P_('#a9a196'), step=3); s.box((-1.8, y + 2.6, z), (1.8, y + 2.85, z + 1.8), S, M('#7d5a50'), step=4); G.glaze(w / 2 - 1., w / 2 + 1., y + .1, y + 2.4, 2, [1], '#5c4038', G1)
def flat54(s, w, l, F, y, b):
    """54.01km 왼쪽 오 층 아파트. 잿빛 벽, 아래 한 층 반의 붉은 벽돌, 층마다 발코니 창과 난간, 옥상 앞의 밤색 살 처마"""
    x, z = w / 2, l / 2; f, h = flats(s, w, l, 5, y, b, '#a3a4a0', '#a0644f', 1, gap=3.9, H_=2.85); G = out(f['n'], .05); m = round(w / 5.8)
    for v in range(1, 5):
        for j in range(m): a = w * (j + .5) / m; t = y + 2.85 * v; G.glaze(a - 1.6, a + 1.6, t + .8, t + 2.4, 3, [1], '#e3e4e0', G0); s.lod < 2 and [f['n'].slab(a - 1.7, a + 1.7, t + c, t + c + .05, .08, .35, S, M('#c3c6c4')) for c in (.5, .85, 1.2)]
    [s.box((-x + w * j / 9 - .12, h + 1., z - 1.4), (-x + w * j / 9 + .12, h + 1.25, z + .9), S, M('#6a4a3c'), step=5) for j in range(10)]; [s.box((-x - .2, h + 1.25, z + c), (x + .2, h + 1.4, z + c + .16), S, M('#7a5444'), step=4) for c in (-1.2, -.5, .2, .8)]
def long53(s, w, l, F, y, b): f, h = flats(s, w, l, 5, y, b, '#bfc0bb', '#a9a79f', 1, gap=3.4, H_=2.85); s.box((-w * .2, h, -l * .2), (w * .1, h + 2.6, l * .2), S, P_('#b0b1ac'), step=4)
def hall54(s, w, l, F, y, b):
    """54.05km 오른쪽 영화관이 든 문화시설. 회색 이층, 한쪽 끝에서 비스듬히 치켜 올라간 지붕과 그 아래 큰 유리벽, 앞의 둥근 창이 난 주황 상자, 바둑판 무늬 옥탑"""
    C = '#8f969b'; h = y + 7.; f = block(s, -24, 12, -6, 14, b, h, S, P_(C), '#8f9a85'); base(s, f, 36, 20, y, y - b); G = out(f['n'], .03); G.glaze(2., 9., y + .6, y + 2.6, 4, [1], '#4c5356', G0); G.glaze(3., 20., y + 4., y + 5.4, 8, [1], '#4c5356', G0); [f['n'].slab(L, L + .1, y, h, 0, .05, S, M('#6d7479')) for L in range(4, 34, 5)]; sash(out(f['w'], .03), 4, 8, y + 4, y + 5.4)
    block(s, -22, -4, -20, -6, b, y + 4.4, S, P_('#a3a59f'), '#8f9a85')
    q = block(s, 1, 14, 14, 19, y + 2., y + 8.2, S, P_('#b9803f'), '#a06f38'); K = out(q['n'], .04)
    def eye(a, v, r):
        n = 16; P = [K.at(a + r * math.cos(math.tau * j / n), y + v + r * math.sin(math.tau * j / n), .02) for j in range(n)]; c = K.at(a, y + v, .02); [s.quad([tuple(c), tuple(P[j]), tuple(P[(j + 1) % n]), tuple(P[(j + 1) % n])], (0, 0, 1), S, M('#5f9a98'), flat=True) for j in range(n)]
    eye(3.4, 6., 1.15); eye(3., 3.6, .7); K.glaze(7.4, 9.6, y + 2.8, y + 6.6, 2, [1, 1], '#4c5356', G0); K.glaze(10., 12.4, y + 5.6, y + 6.8, 2, [1], '#4c5356', G0); [post(s, a, 18.4, b, y + 2., .5, '#a9adb0') for a in (2, 13)]
    X0, X1, Z0, Z1 = 12., 27., 0., 17.; a, c = y + 7.2, y + 12.; [post(s, p, v, b, y + 7., .5, '#b5b9bb') for p in (X1 - .4,) for v in (Z0 + .4, Z1 - .4)]
    for v, k in ((Z1 - .5, 1), (Z0 + .5, -1)):
        q = H.Face(s, (X1, 0, v) if k > 0 else (X0, 0, v), (-k, 0), (0, k)); q.glaze(.4, 14.6, y + .4, y + 7., 8, [1, 1, 1], '#9aa1a4', '#4a666c'); s.quad([(X0, y + 7., v), (X1, y + 7., v), (X1, c - .1, v), (X0, a, v)], (0, 0, k), S, M('#54747a'), flat=True)
    q = H.Face(s, (X1, 0, Z0 + .5), (0, 1), (1, 0)); q.glaze(0, 16., y + .4, y + 11.8, 8, [1, 1, 1, 1], '#9aa1a4', '#4a666c'); s.quad([(X0 - .5, a, Z1 + .8), (X1 + 2.2, c + .5, Z1 + .8), (X1 + 2.2, c + .5, Z0 - .8), (X0 - .5, a, Z0 - .8)], (-.3, 1, 0), S, M('#8f969b'), flat=True); s.quad([(X0 - .5, a - .5, Z1 + .8), (X1 + 2.2, c, Z1 + .8), (X1 + 2.2, c, Z0 - .8), (X0 - .5, a - .5, Z0 - .8)], (.3, -1, 0), S, M('#a9adb0'), flat=True)
    [s.quad([(X0 - .5, a - .5, v), (X1 + 2.2, c, v), (X1 + 2.2, c + .5, v), (X0 - .5, a, v)], (0, 0, k), S, M('#b5b9bb'), flat=True) for v, k in ((Z1 + .8, 1), (Z0 - .8, -1))]; s.quad([(X1 + 2.2, c, Z0 - .8), (X1 + 2.2, c, Z1 + .8), (X1 + 2.2, c + .5, Z1 + .8), (X1 + 2.2, c + .5, Z0 - .8)], (1, 0, 0), S, M('#b5b9bb'), flat=True)
    t = block(s, -5, 0, -4, 1, h, y + 15., S, P_('#8b9195'), '#7d8386'); [out(t[q], .02).rect(1.25 * i, 1.25 * (i + 1), h + 1. * j, h + 1. * (j + 1), S, P_('#5c646a'), .0, flat=True) for q in 'nsew' for i in range(4) for j in range(8) if (i + j) % 2]
def term54(s, w, l, F, y, b):
    """54.18km 왼쪽 버스 터미널. 밤색 벽돌 이층, 위층 가로창, 마당 쪽으로 길게 내민 얇은 승차 지붕과 기둥 줄"""
    x, z = w / 2, l / 2; B = '#6b4033'; h = y + 7.; f = block(s, -x, x, -z, z, b, h, S, P_(B), '#7a5a52'); [s.lod < 1 and brick(f[q], 0, L, y + .3, h, B, .01, .9) for q, L in J(w, l)]; base(s, f, w, l, y, y - b, h=.2); G = out(f['n'], .03)
    m = 6; [(G.glaze(w * (j + .5) / m - 2., w * (j + .5) / m + 2., y + .2, y + 2.8, 4, [2, .6], '#4c3c36', G1), G.glaze(w * (j + .5) / m - 1.3, w * (j + .5) / m + 1.3, y + 4.4, y + 5.7, 2, [1], '#dfe0dc', G0)) for j in range(m)]; [sash(out(f[q], .03), L * a, L * a + 2., y + v, y + v + 1.3) for q, L in (('s', w), ('e', l), ('w', l)) for a in (.2, .6) for v in (1.1, 4.4)]
    lid(s, (-x - 1, y + 3.9, z + 7.), (x + 2, y + 3.9, z + 7.), (x + 2, y + 3.7, z), (-x - 1, y + 3.7, z), .3, '#c9ccca', '#5c3c34', '#8b8f8e'); [post(s, -x + (w + 1) * j / 7, z + 6., b, y + 3.8, .28, '#5c3c34') for j in range(8)]
def brick54(s, w, l, F, y, b):
    """54.24km 왼쪽 짙은 벽돌 삼층. 층마다 흰 수평 띠, 좁고 긴 창, 옥상 위로 솟은 앞쪽 채"""
    x, z = w / 2, l / 2; B = '#4a302b'; h = y + 9.6; f = block(s, -x, x, -z, z, b, h, S, P_(B), '#a5a29a'); base(s, f, w, l, y, y - b); W = M('#c9c7c0')
    for q, L in J(w, l):
        s.lod < 1 and brick(f[q], 0, L, y + .4, h, B, .01, .9); G = out(f[q], .03); m = max(3, round(L / 2.6)); [f[q].slab(-.25, L + .25, v, v + .22, 0, .3, S, W) for v in (y + 6.3, h - .1)]
        for j in range(m): a = L * (j + .5) / m; [(G.glaze(a - .4, a + .4, y + v, y + v + t, 1, [1], '#c9c7c0', G1), G.slab(a - .55, a + .55, y + v + t, y + v + t + .16, 0, .2, S, W)) for v, t in ((.9, 1.6), (3.7, 1.9), (7., 1.5))]
    g = block(s, -x - .3, -x + 7.5, -z - .3, z + .3, h, h + 2.3, S, P_(B), '#a5a29a'); [g[q].slab(-.2, L + .2, h + 2.2, h + 2.45, 0, .3, S, W) for q, L in J(7.8, l + .6)]
def gas54(s, w, l, F, y, b):
    """54.28km 왼쪽 주유소의 지붕: 청록 띠를 두른 납작한 지붕, 기둥 둘, 주유기"""
    x, z = w / 2, l / 2; hood(s, -x, x, -z, z, y + 4.9, '#2f8f96', 1.05); s.box((-x + .3, y + 5.96, -z + .3), (x - .3, y + 6., z - .3), S, M('#3d7fae'), step=4); s.box((-x + .2, y + 4.86, -z + .2), (x - .2, y + 4.9, z - .2), S, M('#d3d6d4'), step=4)
    for c in (-z * .5, z * .5): post(s, 0, c, y - .1, y + 4.9, .4, '#c9ccca'); s.box((-1.6, y - .1, c - .6), (1.6, y + .16, c + .6), 'concrete', P_('#b0ada4'), step=4); s.box((.6, y + .16, c - .3), (1.3, y + 1.9, c + .3), S, M('#c3c9ca'), step=4); s.box((.58, y + 1.2, c - .32), (1.32, y + 1.7, c + .32), S, M('#2f8f96'), step=4)
def office54(s, w, l, F, y, b):
    x, z = w / 2, l / 2; f = block(s, -x, x, -z, z, b, y + 3.2, S, P_('#d0d2cf'), '#5d6366'); G = out(f['n'], .03); G.glaze(1., w - 1., y + .5, y + 2.4, 6, [1], '#8b9294', G0); [f[q].slab(-.1, L + .1, y + 2.7, y + 3.7, 0, .25, S, M('#2f8f96')) for q, L in J(w, l)]
def shop54(s, w, l, F, y, b):
    """54.35km 오른쪽 이층 흰 비늘판 가게. 길 쪽 박공, 치켜 올라간 짙은 기와 끝, 위층의 둥근 머리 초록 창, 아래층 유리와 초록 차양"""
    x, z = w / 2, l / 2; e = y + 5.9; r = w * .23; W = '#d3d3cd'; f = block(s, -x, x, -z, z, b, e, S, P_(W)); flank(s, -x, x, -z, z, e, r, P_(W)); base(s, f, w, l, y, y - b, h=.2); pitch(s, -x, x, -z, z, e, r, '#4a4f52', '#3b3f42', .6, gap=.5 if s.lod < 2 else 0)
    for q, L in J(w, l): s.lod < 2 and [f[q].rect(0, L, y + .3 + .3 * v, y + .33 + .3 * v, S, P_(W, .78), .012, flat=True) for v in range(18)]
    [s.box((-.18, e + r + .05, v * (z + .6) - .3), (.18, e + r + .75, v * (z + .6) + .3), S, M('#4a4f52'), step=5) for v in (-1, 1)]; [s.box((k * (x + .5) - .2, e - .3, z + .2), (k * (x + .5) + .2, e + .25, z + .8), S, M('#4a4f52'), step=5) for k in (-1, 1)]
    def eye(q, a, h): G = out(f[q], .04); G.rect(a - .8, a + .8, h, h + 1.2, S, M('#3f6f64'), .0, flat=True); G.rect(a - .6, a + .6, h + 1.2, h + 1.5, S, M('#3f6f64'), .0, flat=True); G.rect(a - .3, a + .3, h + 1.5, h + 1.66, S, M('#3f6f64'), .0, flat=True); G.slab(a - .04, a + .04, h, h + 1.6, 0, .04, S, M('#dfe0dc'))
    [eye('n', w * a, y + 3.5) for a in (.18, .5, .82)]; [eye(q, l * a, y + 3.5) for q in 'ew' for a in (.15, .4, .85)]; G = out(f['n'], .04); G.glaze(1., w - 1., y + .1, y + 2.2, 6, [1], '#8b9294', G1); lid(s, (-x + .4, y + 2.4, z + 1.5), (x - .4, y + 2.4, z + 1.5), (x - .4, y + 3., z + .05), (-x + .4, y + 3., z + .05), .06, '#5f8f7c', '#4a7262'); [sash(out(f[q], .03), l * a, l * a + 1.2, y + 1., y + 2.1) for q in 'ew' for a in (.2, .6)]
def coop54(s, w, l, F, y, b):
    """54.40km 왼쪽 농협 건물. 앞은 삼층 높이의 짙은 유리와 그 위를 감아 덮은 금속 틀, 한쪽 붉은 벽돌 채와 승강기 탑, 다른 쪽 크림색 벽, 뒤로 이층 매장과 창고"""
    x, z = w / 2, l / 2; h = y + 10.6; f = block(s, -x, x, z - 27, z, b, h, S, P_('#c0b190'), '#4f9a72'); base(s, f, w, 27, y, y - b, h=.2); G = out(f['n'], .04)
    G.glaze(5., 17.4, y + 4.4, y + 9.6, 8, [1, 1, 1], '#3b4043', '#3f565e'); G.glaze(6., 16.4, y + .1, y + 3.3, 7, [1], '#5c6164', G1); G.slab(5., 17.4, y + 3.5, y + 4.2, 0, 1.3, S, M('#6d8a78')); f['n'].slab(17.4, w, y + .3, y + 9.4, 0, .4, S, P_('#8f5a4a')); [sash(out(f['n'], .45), a, a + 1.4, y + v, y + v + 1.4) for a in (18.2, 20.) for v in (1.2, 4.6, 7.2)]
    s.box((-x - .4, h, z - 1.6), (x - 4.4, h + .6, z + .9), S, M('#7d8488'), step=4); s.box((x - 5., y + 4., z), (x - 4.4, h + .6, z + .9), S, M('#7d8488'), step=4); s.box((-x - .4, y + 4., z), (-x + .2, h + .6, z + .9), S, M('#7d8488'), step=4); s.box((-x - 3.4, b, z - 5), (-x - .1, h + 4.6, z - .6), S, P_('#8f969b'), step=3)
    [sash(out(f[q], .03), a, a + 1.8, y + v, y + v + 1.4, '#5c6164') for q in 'ew' for a in (4., 10., 16., 22.) for v in (1.2, 4.6, 7.9)]; s.box((-x + 2, h, z - 24), (-x + 8, h + 2.6, z - 17), S, P_('#b5b2a8'), step=4)
    c = block(s, -x, x, -z + 14, z - 27.02, b, y + 7.4, S, P_('#c3bda9'), '#b5b2a8'); d = block(s, -x, x, -z, -z + 13.98, b, y + 5.4, S, P_('#8f979a'), '#6d7378'); s.box((-x, y + 7.42, -z + 14), (x, y + 7.8, -z + 19), S, M('#5f97b5'), step=4)
    for q in 'ew': corr(d[q], 13.98, y + .3, y + 5.4, '#8f979a', .5); [sash(out(c[q], .03), a, a + 1.8, y + v, y + v + 1.3) for a in (3., 9., 15.) for v in (1.2, 4.6)]
def wood54(s, w, l, F, y, b):
    """54.83km 오른쪽 나무 쉼터. 굵은 통나무 기둥과 짙은 너와 맞배지붕, 드러난 서까래, 낮은 돌 받침"""
    x, z = w / 2 - 1., l / 2 - 1.; T = '#6a5040'; e = y + 2.7; [(s.box((a - .3, b, c - .3), (a + .3, y + .45, c + .3), 'concrete', P_('#aaa79f'), step=4), post(s, a, c, y + .4, e, .28, T)) for a in (-x, x) for c in (-z, 0, z)]; [s.bar((a, e - .1, -z - .8), (a, e - .1, z + .8), .22, .28, S, M(T)) for a in (-x, x)]; [(s.bar((-x, e - .1, c), (x, e - .1, c), .2, .26, S, M(T)), s.bar((0, e - .1, c), (0, e + 1.5, c), .16, .16, S, M(T))) for c in (-z, 0, z)]
    pitch(s, -x, x, -z, z, e, w * .24, '#4c4f50', '#6a5040', 1., gap=.4 if s.lod < 2 else 0); [s.box((-.6, y, c - 1.2), (.6, y + .45, c + 1.2), S, M('#7a5d48'), step=4) for c in (-z / 2, z / 2)]; s.box((-x - .6, b, -z - .6), (x + .6, y + .06, z + .6), 'concrete', P_('#a39d92'), step=4)
def hotel54(s, w, l, F, y, b):
    """54.97km 왼쪽 여섯 층 숙박동. 흰 벽, 층마다 이어진 가로창과 푸른 회색 띠, 한쪽의 높은 계단실과 옥상 물탱크"""
    f, h = flats(s, w, l, 6, y, b, '#d0d3d3', '#a9adad', 1, gap=3.8, fr='#6d7a82', roof='#5f9a80', wide=2.4); x, z = w / 2, l / 2; [out(f[q], .02).rect(0, L, y + 3. * v + .4, y + 3. * v + .95, S, P_('#8f9fa9'), .0, step=4) for q, L in J(w, l) for v in range(1, 6)]; s.box((-x - 1.2, b, z - 6), (-x + 3.6, h + 4.6, z + .8), S, P_('#c3c8ca'), step=3); s.box((x - 7, h, -z + 2), (x - 2, h + 2.6, -z + 7), S, P_('#b9bdbd'), step=4)
def pent54(s, w, l, F, y, b): f, h = flats(s, w, l, 3, y, b, '#b3b0a7', gap=3.6, fr='#5c6164'); s.box((w * .12, h, -l * .3), (w * .4, h + 2.5, l * .1), S, P_('#a5a29a'), step=4)
def arbor54(s, w, l, F, y, b):
    x, z = w / 2, l / 2; [post(s, a, c, b, y + 2.6, .2, '#8b8f8e') for a in (-x + .8, x - .8) for c in (-z + .8, z - .8)]; P = [(-x, -z), (x, -z), (x, z), (-x, z)]; [s.quad([(*P[j][:1], y + 2.6, P[j][1]), (P[(j + 1) % 4][0], y + 2.6, P[(j + 1) % 4][1]), (0, y + 4.4, 0), (0, y + 4.4, 0)], (P[j][0] + P[(j + 1) % 4][0], 12, P[j][1] + P[(j + 1) % 4][1]), S, M('#aab0b1'), flat=True) for j in range(4)]; s.box((-x, y + 2.45, -z), (x, y + 2.62, z), S, M('#8b9092'), step=4)
def stall52(s, w, l, F, y, b):
    """52.21km 왼쪽 길가에 낮게 이어 붙인 간이 가게 줄. 갈색 이마띠 아래의 붉은 판, 흰 문, 갈색 판, 노란 판과 물건을 내놓는 트인 칸 셋, 앞의 바랜 분홍 골판 차양(2024-09 참고 자료). 뒤로 넓은 회색 지붕 하나. 글자는 넣지 않는다"""
    x, z = w / 2, l / 2; h = y + 2.7; W = P_('#b9b2a4'); K = M('#5b4338'); f = block(s, -x, x, -z, z - 2.2, b, h, S, W); base(s, f, w, l - 2.2, y, y - b, h=.1)
    s.box((-x, b, z - 2.2), (x, y + .08, z), 'concrete', P_('#9a958a'), step=4)
    # 앞줄: 칸마다 폭과 앞판이 다르다
    B_ = (('o', 2.5), ('o', 2.5), ('o', 2.6), ('#c79a2a', 2.6), ('#6d5142', 1.8), ('g', 1.9), ('#a53a32', 2.1)); k = w / sum(q for _, q in B_); a = -x  # 길에서 보아 오른쪽 끝부터
    for i, (c, q) in enumerate(B_):
        e = a + q * k; s.box((a - .05, y, z - 2.2), (a + .05, h, z - .25), S, W, step=4)
        if c == 'o':
            s.box((a + .06, y + .1, z - 2.18), (e - .06, h - .1, z - 2.1), S, M('#4a443d'), step=4); s.box((a + .12, y, z - 1.5), (e - .12, y + .55, z - .5), S, M('#8a6a48'), step=4)
            n = 4 if s.fine else 2; [s.box((a + .2 + (q * k - .4) * j / n, y + .55, z - 1.4 + .45 * v), (a + .1 + (q * k - .4) * (j + 1) / n, y + .74, z - 1.02 + .45 * v), S, M('#d0a21f' if (j + v + i) % 3 else '#b5452f'), step=5) for j in range(n) for v in (0, 1)]
        else:
            s.box((a + .04, y + .08, z - .45), (e - .04, h, z - .3), S, M('#cfd1cb' if c == 'g' else c), step=4)
            if c == 'g': [s.box((a + .2 + .82 * j * k, y + .15, z - .29), (a + .92 * k + .82 * j * k, y + 2.2, z - .27), S, M('#48565b'), flat=True) for j in (0, 1)]
        a = e
    s.box((x - .05, y, z - 2.2), (x + .05, h, z - .25), S, W, step=4)
    s.box((-x - .2, h - .05, z - .5), (x + .2, h + .4, z - .28), S, K, step=3); s.box((-x - .2, h + .4, z - .55), (x + .2, h + .46, z - .2), S, M('#8b7a70'), step=4)
    # 차양: 칸 두셋마다 높이가 조금씩 어긋난다
    for p0, p1, u in ((-x, -x + w * .37, 0.), (-x + w * .37, -x + w * .68, -.08), (-x + w * .68, x + .2, .06)):
        R.plane(s, (p0, h - .42 + u, z + .85), (p1, h - .42 + u, z + .85), (p1, h - .06 + u, z - .28), (p0, h - .06 + u, z - .28), R.tone('#b98d84', 'wave'), 'wave', low='#5a4a44'); s.box((p0, h - .56 + u, z + .82), (p1, h - .4 + u, z + .87), S, M('#a4524a'), step=4); [post(s, q, z + .75, y, h - .5 + u, .07, '#8f9694') for q in (p0 + .1, p1 - .1)]
    # 뒤로 조금 높아지는 넓은 회색 지붕
    R.plane(s, (-x - .3, h + .42, z - .5), (x + .3, h + .42, z - .5), (x + .3, h + 1.15, -z * .1), (-x - .3, h + 1.15, -z * .1), R.tone('#a39d90', 'wave'), 'wave', low='#5a564f'); R.plane(s, (x + .3, h - .05, -z - .3), (-x - .3, h - .05, -z - .3), (-x - .3, h + 1.15, -z * .1), (x + .3, h + 1.15, -z * .1), R.tone('#8f8b80', 'wave'), 'wave', low='#5a564f')
    [s.quad([(v, h, -z), (v, h, z - .5), (v, h + 1.1, -z * .1), (v, h + 1.1, -z * .1)], (q, 0, 0), S, W, flat=True) for v, q in ((-x, -1), (x, 1))]
def tent52(s, w, l, F, y, b):
    """52.22km 가게 줄 남쪽 끝의 푸른 그늘막: 가는 쇠기둥 여섯과 낮은 맞배 천, 밑의 낮은 좌판"""
    x, z = w / 2, l / 2; h = y + 2.35; [post(s, a, c, y - .4, h, .07, '#c9cccb') for a in (-x + .1, x - .1) for c in (-z + .1, 0, z - .1)]
    for q in (-1, 1): lid(s, (-x, h, q * z), (x, h, q * z), (x, h + .85, 0), (-x, h + .85, 0), .05, '#3f6fa8', '#355f92')
    for q in (-1, 1): s.box((-x, h - .28, q * z - .02), (x, h, q * z + .02), S, M('#4677b0'), step=4)
    s.box((-x + .5, b, -z + .4), (x - .5, y + .05, z - .4), 'concrete', P_('#9a958a'), step=4); s.box((-x + .8, y + .05, z - 2.), (x - .8, y + .6, z - 1.), S, M('#8a6a48'), step=4); [s.box((-x + .9 + 1.1 * j, y + .6, z - 1.9), (-x + 1.75 + 1.1 * j, y + .78, z - 1.1), S, M('#d0a21f' if j % 2 else '#b98a2a'), step=5) for j in range(max(1, int((w - 1.8) / 1.1)))]
def vault80(s, w, l, F, y, b):
    """80.3km 남쪽 검은 그물을 씌운 큰 온실. 참고 자료의 폭과 길이, 골의 간격. 높이는 어림"""
    x, z = w / 2, l / 2; n = 9 if s.fine else 5; m = 12 if s.fine else 4; P = [(-x * math.cos(math.pi * i / n), y - .1 + 4.2 * math.sin(math.pi * i / n) ** .8) for i in range(n + 1)]
    for j in range(m):
        d0, d1 = -z + l * j / m, -z + l * (j + 1) / m
        for (a, u), (c, v) in zip(P, P[1:]): s.quad([(a, u, d0), (c, v, d0), (c, v, d1), (a, u, d1)], (-(v - u), c - a, 0), S, M('#2a3134'), flat=True)
    for d, q in ((-z, -1), (z, 1)): [s.quad([(a, b, d), (c, b, d), (c, v, d), (a, u, d)], (0, 0, q), S, M('#343b3d'), flat=True) for (a, u), (c, v) in zip(P, P[1:])]
def shop50(s, w, l, F, y, b):
    """50.44km 왼쪽 길가의 낮고 긴 가건물. 짙은 골판 벽에 창이 줄지어 있고, 은빛 한쪽 지붕 앞에 글자 없는 노란 판과 붉은 판(참고 자료). 앞은 n"""
    x, z = w / 2, l / 2; h = y + 2.5; C = '#3b3f42'; f = block(s, -x, x, -z, z, b, h, S, P_(C)); base(s, f, w, l, y, y - b, h=.12); lid(s, (x + .25, h + .02, z + .45), (-x - .25, h + .02, z + .45), (-x - .25, h + .5, -z - .2), (x + .25, h + .5, -z - .2), .07, '#b4babc', '#8f9698')
    s.quad([(-x, h, -z), (x, h, -z), (x, h + .48, -z), (-x, h + .48, -z)], (0, 0, -1), S, P_(C), flat=True)
    if s.lod < 2: [f[q].rect(L * (j + .5) / n - .02, L * (j + .5) / n + .02, y + .2, h, S, P_(C, .7), .02, flat=True) for q, L in J(w, l) for n in (max(3, round(L / .5)),) for j in range(n)]
    G = out(f['n'], .04); [G.glaze(a, a + 1.5, y + .95, y + 2., 2, [1], '#cfd2d0', G0) for a in (.6, 2.6, 6.4, 8.4, 11.6)]; G.glaze(4.6, 5.8, y + .08, y + 2.1, 2, [1], '#cfd2d0', G1); G.slab(1., 5.4, y + 2.16, y + 2.72, 0, .12, S, M('#d0a52c')); G.slab(6.2, 10.6, y + 2.16, y + 2.72, 0, .12, S, M('#a83a2c'))
def stage78(s, w, l, F, y, b):
    """78.54km 광장의 야외 무대(참고 자료의 자리와 크기). 낮은 단, 뒷벽, 기둥 위의 흰 지붕. 높이와 옆모습은 어림. 앞은 n"""
    x, z = w / 2, l / 2; s.box((-x, b, -z), (x, y + .8, z), S, P_('#a8a49a'), step=3); s.box((-x + .4, y + .8, -z + .3), (x - .4, y + 4.4, -z + .6), S, P_('#b9b6ad'), step=3); [post(s, a, c, y + .8, y + 5., .22, '#d9dbd8') for a in (-x + .5, x - .5) for c in (-z + .5, z - 1.)]
    lid(s, (x + .3, y + 5.6, z), (-x - .3, y + 5.6, z), (-x - .3, y + 4.6, -z), (x + .3, y + 4.6, -z), .2, '#dfe1de', '#aeb3b3')
def canopy60(s, w, l, F, y, b):
    """60.26km 솔밭의 흰 막 지붕(참고 자료의 자리와 크기). 길 쪽(-x)에 선 흰 쌍기둥 셋에서 줄로 당긴 물결 지붕. 높이는 참고 자료의 어림"""
    x, z = w / 2, l / 2; C = '#e6e8e6'; n = 12 if s.fine else 6; hz = lambda t: y + 4. + .4 * math.cos(math.tau * t * 2); T = [j / n for j in range(n + 1)]
    for a, c in zip(T, T[1:]):
        P = [(-x + .8, hz(a), -z + l * a), (x, hz(a) + 1.3, -z + l * a), (x, hz(c) + 1.3, -z + l * c), (-x + .8, hz(c), -z + l * c)]; s.quad(P, (0, 1, 0), S, M('#f1f2ef'), flat=True); s.quad([(p, q - .1, r) for p, q, r in P[::-1]], (0, -1, 0), S, M('#ffffff'), flat=True)
    for t in (.04, .5, .96):
        d = -z + l * t; [post(s, -x - e, d, b, y + 10.4, .16, C) for e in (.1, -.8)]; [post(s, a, d, b, hz(t) - .4, .12, C) for a in (x - .4,)]
        for h in range(1, 9 if s.lod < 1 else 4): k = y + h * (1.2 if s.lod < 1 else 2.6); s.box((-x - .1, k, d - .05), (-x + .8, k + .1, d + .05), S, M(C), step=5)
        s.quad([(-x + .8, hz(t) - .6, d), (x, hz(t) + .7, d), (x, hz(t) + .9, d), (-x + .8, hz(t) - .4, d)], (0, 0, 1), S, M(C)); s.quad([(-x + .8, hz(t) - .4, d), (x, hz(t) + .9, d), (x, hz(t) + .7, d), (-x + .8, hz(t) - .6, d)], (0, 0, -1), S, M(C))
        for v in (x * .1, x * .9): p, q = -x + .8, v; hy = hz(t) + 1.3 * (v + x) / w; s.quad([(p, y + 10.2, d - .05), (q, hy, d - .05), (q, hy + .1, d + .05), (p, y + 10.3, d + .05)], (.6, 1, 0), S, M(C), flat=True)
def grill57(s, w, l, F, y, b):
    """57.26km 식당(참고 자료 2024-09): 넓은 밤색 처마띠, 길 쪽(-x)의 검은 유리벽과 기둥, 초록 평지붕. 높이는 어림"""
    x, z = w / 2, l / 2; s.box((-x + 1.4, b, -z + .3), (x - .2, y + 2.9, z - .3), S, P_('#5a4638'), step=4)
    s.box((-x, y + 2.8, -z), (x, y + 3.7, z), S, P_('#54402f'), step=5); s.quad([(-x + .15, y + 3.72, -z + .15), (-x + .15, y + 3.72, z - .15), (x - .15, y + 3.72, z - .15), (x - .15, y + 3.72, -z + .15)], (0, 1, 0), S, M('#6fae84'), flat=True)
    s.box((-x + .1, b, -z + .1), (x - .2, y + .25, z - .1), S, P_('#8a8278'), step=5); n = 5; d = (l - 1.) / n
    for i in range(n): c = -z + .5 + d * i; s.box((-x + 1.32, y + .4, c + .12), (-x + 1.42, y + 2.6, c + d - .12), S, M('#1d2326'), step=5)
    [post(s, -x + .3, -z + .3 + (l - .6) * i / 3, b, y + 2.85, .16, '#3e3027') for i in range(4)]
ONLY = {k: v for k, v in globals().items() if k[-2:].isdigit() and callable(v)}
