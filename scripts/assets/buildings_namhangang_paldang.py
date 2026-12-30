"""남한강 1.8~2.0km 팔당 네거리 둘레 건물. public/models/namhangang-paldang-buildings.glb 와 src/sections/namhangang-houses-paldang.json(바닥꼴)을 낸다.
  blender -b --factory-startup -t 4 -P scripts/assets/buildings_namhangang_paldang.py -- public/models/namhangang-paldang-buildings.glb 그다음 node scripts/assets/pack_glb.mjs <파일>
자리, 폭, 길이, 지붕 색은 참고 자료(2026-12), 벽과 창, 높이는 2025년 11월 참고 자료. 뒤쪽 벽과 강가 채의 높이는 어림이다. 간판 판은 빈 채로 두고 글자와 상표는 넣지 않는다.
좌표는 AT 에서 잰 (동, 북) m. 채: (꼴, 동, 북, 폭, 길이, 길이 방향의 방위, 처마 높이, 벽, 지붕, {더}). 방위가 130 쯤인 강 쪽 채는 'w', 길 건너 채는 'e' 가 길을 보는 앞면이다."""
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import buildings_namhangang_mid as K
from buildings_namhangang_mid import B, Shell, M, P_, S, W, BASE, R, block, peak, hip, ribs, rails, post, shed_roof, wins, walls, gable, flat, lean, lay
AT = (-4870, -305); WHITE = '#e9eae6'
def awning(F, a, b, y, out, drop, c, low=.18):
    """벽에서 비스듬히 나온 천 차양과 앞 드림"""
    s = F.s; q = lambda e: [F.at(a, y - e, 0), F.at(b, y - e, 0), F.at(b, y - drop - e, out), F.at(a, y - drop - e, out)]; n = F.n
    s.quad(q(0), (n[0] * drop, out, n[1] * drop), S, M(c), step=3); s.quad(q(.03), (-n[0] * drop, -out, -n[1] * drop), S, tuple(v * .7 for v in M(c)), step=3); F.slab(a, b, y - drop - low, y - drop, out - .03, out, S, M(c))
    for x in (a + .05, b - .05): s.bar(F.at(x, y - drop - .06, out - .04), F.at(x, y - drop - .5, .02), .05, .05, S, M('#8f9294'))
def seams(F, a, b, y0, y1, c, gap=.5, z=.012):
    if F.s.fine:
        for i in range(1, int((b - a) / gap)): F.slab(a + gap * i - .012, a + gap * i + .012, y0, y1, z, z + .012, S, M(c))
def bakery(s, w, l, az, h, wall, roof, o):
    """긴 단층 가게: 크림색 골판 처마벽, 서쪽 끝의 살구빛 빈 간판과 짙은 차양, 강 쪽 지붕의 태양광판. 앞면의 a 는 동쪽 끝에서 잰다"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, 'plaster', P_('#e6e1d4'), roof); F = f['w']; C = '#e3dfd2'
    for k, q in (('w', l), ('s', w), ('n', w)): f[k].slab(-.12, q + .12, 3.7, h + .25, 0, .22, S, M(C)); seams(f[k], 0, q, 3.75, h + .2, '#c3bfb2', .42, .22)
    F.slab(l - 10.6, l - 1.1, 3.9, h + .15, .22, .3, S, M('#d8bda9')); F.glaze(l - 9.6, l - 3.4, .1, 3.0, 5, [2.2, .8], '#55504a', '#33393a'); awning(F, l - 10.2, l - 4.6, 3.55, 1.7, .7, '#37363a'); F.rect(l - 2.4, l - 1.4, 0, 2.2, S, M('#b9b1a2'), .04)
    F.glaze(l - 16.6, l - 13.4, .7, 2.9, 2, [1], '#4b4744', '#3b4343'); F.rect(l - 12.6, l - 11.5, 0, 2.2, S, M('#8a6f58'), .05); F.glaze(6.4, 9.4, .8, 2.7, 2, [1], '#4b4744', '#3b4343'); F.glaze(1.6, 4.6, .8, 2.7, 2, [1], '#4b4744', '#3b4343'); F.slab(-.02, l, -.2, .25, 0, .04, 'plaster', P_('#b3aca0'))
    wins(f, 'e', w, l, .9, 2.6, 4., 2.6); X = w / 2
    for i in range(9): d = -l / 2 + 2.4 + 2.55 * i; s.quad([(X - 3., h + .12, d), (X - .3, h + .5, d), (X - .3, h + .5, d + 2.4), (X - 3., h + .12, d + 2.4)], (-.2, 1, 0), S, M('#26303c'), step=4); s.fine and [s.bar((X - 3., h + .15, d + e), (X - .3, h + .53, d + e), .04, .03, S, M('#7f8a94')) for e in (0, 1.2, 2.4)]
    for i in range(6): d = -l / 2 + 1. + (l - 2) * i / 5; post(s, -X + .1, d, h, h + 1.7, .06, '#4d5254'); s.box((-X - .25, h + 1.65, d - .12), (-X + .2, h + 1.78, d + .12), S, M('#5b6062'))      # 처마 위의 등
    s.box((-1.2, h, -2.6), (.4, h + .9, -.6), S, M('#c7c9c5')); s.box((-3., h, -l / 2 + 2.), (-.6, h + 1.1, -l / 2 + 4.6), S, M('#d9dad6'))
def longshop(s, w, l, az, h, wall, roof, o):
    """낮고 긴 회백색 판벽 가게: 이어진 유리 앞면, 갈색 아랫벽, 난간을 두른 푸른 인조 잔디 옥상과 흰 옥탑"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, S, M('#bfc0be'), '#566f58'); F = f['w']; X, Z = w / 2, l / 2
    s.box((-X + 5.6, h - .02, -Z + .3), (X - .2, h + .04, Z - .3), S, M('#4f545a'), step=4)                       # 강 쪽의 짙은 지붕 띠
    for k, q in (('w', l), ('s', w), ('n', w), ('e', l)): f[k].slab(-.1, q + .1, 3.25, h + .1, 0, .14, S, M('#b9bbbc')); seams(f[k], 0, q, 3.3, h + .05, '#8d8f90', .9, .14); f[k].slab(0, q, BASE, .85, 0, .05, S, M('#75665c')); f[k].slab(-.1, q + .1, h + .06, h + .14, 0, .18, S, M('#8f9290'))
    F.glaze(8.2, l - 1.1, .95, 3.1, 9, [1.5, .6], '#c9cbc8', '#4a5a58', '#8fa19a'); F.rect(6.4, 7.6, 0, 2.5, S, M('#dfe1de'), .06); F.glaze(6.5, 7.5, .3, 2.3, 1, [1], '#dfe1de', '#4a5a58'); F.glaze(.9, 2.9, 1.1, 2.7, 2, [1], '#8e8f8c', '#39403f'); F.rect(3.5, 5.7, 1.2, 2.5, S, M('#c9c9c5'), .06); F.rect(3.7, 5.5, 1.35, 2.35, S, M('#4a3c3a'), .08)
    wins(f, 'ens', w, l, 1., 2.7, 4.2, 2.4); f['n'].glaze(.8, 4.6, .95, 3.1, 3, [1], '#c9cbc8', '#4a5a58')
    Q = [(-X + .3, -Z + 5.6), (-X + .3, Z - .4), (-X + 5.4, Z - .4), (-X + 5.4, -Z + 5.6)]; n = lambda a, b: max(1, round(math.dist(a, b) / 2.2))
    for a, b in zip(Q, Q[1:]):
        [s.bar((a[0], h + y, a[1]), (b[0], h + y, b[1]), .05, .05, S, M('#5e6468')) for y in (.55, 1.15)]; [post(s, a[0] + (b[0] - a[0]) * i / n(a, b), a[1] + (b[1] - a[1]) * i / n(a, b), h, h + 1.15, .05, '#5e6468') for i in range(n(a, b) + 1)]
    g = block(s, -X + .6, -X + 5.4, -Z + .4, -Z + 4.6, h, h + 2.3, 'plaster', P_('#e7e6e1'), '#dcdcd7'); wins(g, 'wn', 4.8, 4.2, h + .8, h + 1.8, 3., 1.3)
    for d in (-1., 2.6, 6.2):                                                    # 가게 앞의 나무 탁자
        s.box((-X - 2.5, .68, d - .8), (-X - 1.8, .74, d + .8), W, (.8, .58, .42)); [s.box((-X - 2.15 + e - .14, .4, d - .8), (-X - 2.15 + e + .14, .45, d + .8), W, (.8, .58, .42)) for e in (-.75, .75)]; [s.bar((-X - 2.95, -.1, d + e), (-X - 1.95, .68, d + e), .07, .07, W, (.6, .42, .3)) or s.bar((-X - 1.35, -.1, d + e), (-X - 2.35, .68, d + e), .07, .07, W, (.6, .42, .3)) for e in (-.55, .55)]
def slatbox(s, w, l, az, h, wall, roof, o):
    """검은 나무 살 상자 가게: 위쪽 빈 흰 간판, 넓은 흰 차양, 유리 앞면과 골판 아랫벽"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h - .4, S, M('#35373a')); F = f['w']; r = M('#2f3134')
    for k, q in (('w', l), ('s', w), ('n', w), ('e', l)):
        y = 2.7
        while s.fine and y < h - .5: f[k].slab(0, q, y, y + .11, 0, .035, S, M('#43464a')); y += .16
    s.quad([(-X - .35, h, -Z - .3), (X + .3, h - .5, -Z - .3), (X + .3, h - .5, Z + .3), (-X - .35, h, Z + .3)], (.1, 1, 0), S, M(roof), step=3); s.box((-X - .38, h - .28, -Z - .32), (-X - .28, h + .04, Z + .32), S, r)
    for z in (-Z - .3, Z + .3): s.bar((-X - .35, h - .12, z), (X + .3, h - .62, z), .1, .3, S, r)
    s.quad([(-X, h - .4, -Z), (-X, h - .4, Z), (-X, h - .06, Z), (-X, h - .06, -Z)], (-1, 0, 0), S, r); s.quad([(-X, h - .4, Z), (X, h - .42, Z), (X, h - .4, Z), (-X, h - .06, Z)], (0, 0, 1), S, r); s.quad([(-X, h - .4, -Z), (X, h - .42, -Z), (X, h - .4, -Z), (-X, h - .06, -Z)], (0, 0, -1), S, r)
    F.slab(l * .16, l * .84, 3.25, 4.15, .035, .1, S, M('#e4e4e1')); awning(F, .1, l - .1, 2.95, 1.7, .55, '#dedcd4'); F.rect(0, l, 0, 2.6, S, M('#4a4340'), .03); F.glaze(.4, l - 1.6, 1., 2.3, 5, [1], '#7a6a5a', '#4a453c', '#9a7e55'); F.rect(l - 1.3, l - .4, 0, 2.2, S, M('#5b4a3e'), .05); ribs(F, 0, l - 1.5, .05, .95, '#b5a893', .04)
    f['n'].glaze(.8, w - 1.2, 1., 2.3, 3, [1], '#7a6a5a', '#4a453c'); s.box((-X - 1.9, -.4, -Z - .2), (-X, .16, Z + .2), 'concrete', P_('#a39f97'), step=3)
def lowgable(s, w, l, az, h, wall, roof, o):
    """용마루가 낮은 흰 판지붕 가게: 길 쪽의 이어진 창과 옅은 벽돌 아랫벽, 흰 차양, 지붕 위의 녹슨 간판틀"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'plaster', P_('#d6d0c2')); F = f['w']; peak(s, -X, 0, X, -Z, Z, h, h + 1.25, h, P_('#ddd8ca'), roof, '#a9a79e', .55)
    F.rect(0, l, 0, 1.05, 'plaster', P_('#b9ab98'), .03); s.fine and [F.slab(0, l, y, y + .015, .03, .036, S, M('#96897a')) for y in (.2, .4, .6, .8)]; F.rect(0, l, 1.05, h - .1, S, M('#5b4a42'), .02); F.glaze(.5, l - 5., 1.15, h - .35, 9, [1], '#6b5a4e', '#4b5250', '#8c9490'); F.glaze(l - 4.4, l - .6, .9, h - .35, 3, [1], '#c9c4b8', '#4b4a44', '#a08c66'); awning(F, l - 7.2, l - .4, h - .1, 1.6, .5, '#e2e0d8')
    for i in range(10): post(s, -X - .45, -Z + .3 + (l - .6) * i / 9, BASE, h - .1, .07, '#8b8478')
    f['n'].glaze(1., w - 1., 1., h - .3, 5, [1], '#c9c4b8', '#4b5250'); f['n'].slab(.6, w - 2.2, h - .15, h + .55, .02, .08, S, M('#dcdad3')); f['s'].glaze(1., 4., 1., h - .3, 2, [1], '#8b8478', '#4b5250'); wins(f, 'e', w, l, 1., 2.1, 3.6, 1.6)
    s.box((-2.6, h + .7, Z - 7.2), (-2.35, h + 1.75, Z - 1.2), S, M('#6a3d2f'), step=3); s.fine and [s.box((-2.64, h + .7, Z - 7.2 + 1.5 * i), (-2.6, h + 1.75, Z - 7.14 + 1.5 * i), S, M('#4d2d24')) for i in range(5)]; s.box((-1.4, h + .5, -Z + 4.2), (-.8, h + 2.5, -Z + 4.8), S, M('#b9bbb8')); s.box((-1.5, h + 2.5, -Z + 4.1), (-.7, h + 2.62, -Z + 4.9), S, M('#8d8f8c'))
def whitetwo(s, w, l, az, h, wall, roof, o):
    """흰 이층집: 앞으로 나온 지붕 띠와 층 사이 띠, 가로 골벽, 두 줄의 푸른 유리창, 위층 난간, 아래층의 검은 차양, 흰 밑벽"""
    X, Z = w / 2, l / 2; C = P_(wall); f = block(s, -X + .9, X - .9, -Z + .9, Z - .9, BASE, h - .4, S, M('#dcdedb')); L, D = l - 1.8, w - 1.8
    for y0, y1, e in ((-1.4, 1., .15), (4.45, 5.15, 0.), (7.6, h, .1)): s.box((-X + e, y0, -Z + e), (X - e, y1, Z - e), 'plaster', C, step=3)
    s.box((-X + .4, h - .02, -Z + .4), (X - .4, h + .04, Z - .4), S, M('#d3d5d2'), step=4)
    for k, q in (('e', L), ('w', L), ('n', D), ('s', D)):
        n = 5 if q == L else 2
        for i in range(n):
            c = q * (i + .5) / n; ww = 1.35 if q == L else 1.05
            if s.fine:                                                           # 창 사이의 가로 골벽
                for a, b in ((q * i / n, c - ww - .06), (c + ww + .06, q * (i + 1) / n)): [f[k].slab(a, b, y, y + .05, 0, .03, S, M('#c0c4c1')) for y in [1.1 + .17 * j for j in range(20)] + [5.25 + .17 * j for j in range(14)]]
            f[k].glaze(c - ww, c + ww, 5.75, 7.15, 2, [1], '#f2f3f0', '#4f8583', '#86b0ad')
            if k in 'en' and i == n - 1: f[k].slab(c - ww, c + ww, 1.5, 3.7, .03, .08, S, M('#f0f1ee'))
            else: f[k].glaze(c - ww, c + ww, 2.05, 3.7, 2, [1], '#f2f3f0', '#456f6e', '#7ea5a3')
        k in 'es' and awning(f[k], .3, q - .3, 4.4, 1.25, .5, '#26272a', .22)
    f['s'].slab(D * .5 - 1.1, D * .5 + 1.1, 1., 3.4, .03, .1, S, M('#3c4a4a'))
    rails(s, [(-X + .12, -Z + .12), (X - .12, -Z + .12), (X - .12, Z - .12), (-X + .12, Z - .12), (-X + .12, -Z + .12)], 5.15, .75, '#eef0ed', gap=1.6, k=.05); Q = [(X - .3, -Z + .3), (X - .3, Z - .3)]
    [post(s, X - .3, d, h, h + .9, .04, '#b9bcba') for d in (-6, -2, 2, 6)]; s.bar((X - .3, h + .9, -Z + .3), (X - .3, h + .9, Z - .3), .03, .03, S, M('#b9bcba'))
    [post(s, x, d, h, h + 1.9, .09, '#8f9496') for x, d in ((-1.4, -4.), (-.9, -4.), (-.4, -4.))]; s.box((-2.4, h, 1.), (-.6, h + 1.2, 3.4), S, M('#c4c7c5')); s.fine and [f['e'].slab(q - .2, q, -.3 + .28 * i, -.29 + .28 * i, 0, .78, 'plaster', P_('#d5d6d2')) for q in () for i in range(4)]
    # 서쪽 끝의 앞뜰: 흰 밑벽과 살 울타리, 푸른 잔디 층계
    s.box((-X + 1., -1.4, -Z - 5.4), (X - .2, .95, -Z + .3), 'plaster', C, step=3); s.box((-X + 1.2, .95, -Z - 5.2), (X - .4, .98, -Z + .3), S, M('#5f8f4f'), step=3)
    P = [(X - .3, -Z), (X - .3, -Z - 5.3), (0., -Z - 5.3)]; rails(s, P, .98, .85, '#f0f1ee', gap=1.2, k=.07); s.fine and [s.bar((a[0] + (b[0] - a[0]) * i / n, .98 + .85 * (i % 2), a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * (i + 1) / n, .98 + .85 * ((i + 1) % 2), a[1] + (b[1] - a[1]) * (i + 1) / n), .05, .05, S, M('#f0f1ee')) for a, b, n in ((P[0], P[1], 6), (P[1], P[2], 5))]
    [s.box((-X + 1., -.6, -Z - 5.4 - .42 * (i + 1)), (0., .95 - .19 * (i + 1), -Z - 5.4 - .42 * i), S, M('#3f7f45'), step=3) for i in range(4)]
def deckcafe(s, w, l, az, h, wall, roof, o):
    """난간을 두른 옥상 마당의 낮은 카페: 콘크리트 슬래브, 이어진 유리, 검은 시렁, 북쪽 끝의 높은 흰 벽"""
    X, Z = w / 2, l / 2; f = block(s, -X + .7, X, -Z + .7, Z - .7, BASE, h, 'plaster', P_('#cfccc3')); F = f['w']; L = l - 1.4; s.box((-X, h - .15, -Z), (X, h + .22, Z), 'concrete', P_('#c6c3ba'), step=3); s.box((-X + .2, h + .22, -Z + .2), (X - .2, h + .25, Z - .2), 'concrete', P_('#b8ac95'), step=3)
    for i in range(4): a = L * (i + .08) / 4; F.glaze(a, a + L * .21, .9, h - .5, 3, [1], '#3c3f3f', '#3a4240', '#6b7570')
    [F.slab(L * i / 4 - .15 * (i > 0), L * i / 4 + .15, 0, h - .1, 0, .12, 'concrete', P_('#bdbab1')) for i in range(5)]; rails(s, [(X - .1, -Z + .1), (-X + .1, -Z + .1), (-X + .1, Z - .1), (X - .1, Z - .1), (X - .1, -Z + .1)], h + .25, .95, '#d5d4cd', gap=.28, k=.05)
    g = block(s, .4, X - .6, -Z * .3, Z * .55, h + .2, h + 2.9, 'plaster', P_('#aaa79e'), '#8f8d86'); wins(g, 'ws', X - 1., Z * .85, h + .7, h + 2.4, 2.6, 1.8, '#3c3f3f'); K_ = '#35383a'
    for a, b in ((-Z + 4.5, -Z + 11.), (Z - 8.5, Z - 2.)):
        [post(s, x, d, h + .25, h + 2.8, .1, K_) for x in (-X + 1., .1) for d in (a, b)]; [s.bar((x, h + 2.8, a), (x, h + 2.8, b), .12, .16, S, M(K_)) for x in (-X + 1., .1)]; [s.bar((-X + .7, h + 2.92, a + (b - a) * i / 8), (.4, h + 2.92, a + (b - a) * i / 8), .06, .1, S, M(K_)) for i in range(9)]
    s.box((-X + .4, 0, -Z + .1), (X - 4., 7., -Z + .6), 'plaster', P_('#e4e2dc'), step=4); s.box((-X + .4, h, -Z + .1), (-X + 1., 7.6, -Z + 1.6), 'concrete', P_('#a7a6a0'))
def rustblock(s, w, l, az, h, wall, roof, o):
    """벽돌 가운데 몸과 녹슨 철판 두 날개의 이층 건물. 옥상은 하늘빛"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, S, M('#6e4a3c'), '#5fb9d0'); F = f['w']; T_ = ('#5f3d33', '#6d4a3d', '#53433d', '#5a3a32', '#74594a', '#4c4744', '#66483b'); a, b = l * .34, l * .68; rd = K.random.Random(7)
    for u0, u1 in ((0, a), (b, l)):                                                # 크기와 녹 빛이 제각각인 세로 철판
        x = u0
        while x < u1 - .1:
            y = -.1; q = min(u1, x + rd.choice((.62, .8, 1.05)))
            while y < h - .1: v = min(h, y + rd.uniform(1.1, 3.4)); F.slab(x, q, y, v, 0, .04, S, M(rd.choice(T_))); y = v
            x = q
    F.slab(a, b, BASE, h + .35, 0, .7, 'redbrick', (.6, .6, .64)); G = '#3d4342'
    for y in (h * .24, h * .64): F.slab(a + 1.2, b - 1.2, y + 1.9, y + 2.1, .7, .82, S, M('#4a4443')); F.slab(a + 1.2, b - 1.2, y - .15, y + .02, .7, .82, S, M('#4a4443'))
    for u, v in ((a - 2.8, a - .4), (b + .4, b + 2.8)): F.glaze(u, v, .2, 2.7, 2, [1], G, '#46504e'); F.glaze(u, v, h * .55, h * .72, 2, [1], G, '#46504e')
    for k_, q in (('s', w), ('n', w), ('e', l)): ribs(f[k_], 0, q, .05, h, '#8d8a85'); wins(f, k_, w, l, 1., 2.6, 4.6, 2.4, G); wins(f, k_, w, l, h * .56, h * .72, 4.6, 2.4, G)
    for x0, x1, d0, d1 in ((-X, X, -Z, -Z + .2), (-X, X, Z - .2, Z), (X - .2, X, -Z, Z), (-X, -X + .2, -Z, Z)): s.box((x0, h - .2, d0), (x1, h + .3, d1), S, M('#7f7c78'), step=4)
    s.box((-1.5, h, Z - 5.4), (2.6, h + 1.7, Z - 1.4), S, M('#cfe0e4'), step=3)
def noodle(s, w, l, az, h, wall, roof, o):
    """흰 옥상의 넓은 식당: 앞쪽에 갈색 판기와를 얹은 넓은 처마, 마루와 난간, 그 안의 유리 앞면"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'plaster', P_('#e2e0d9'), '#e6e6e2'); F = f['e']
    for x0, x1, d0, d1 in ((-X, X, -Z, -Z + .2), (-X, X, Z - .2, Z), (X - .2, X, -Z, Z), (-X, -X + .2, -Z, Z)): s.box((x0, h - .1, d0), (x1, h + .4, d1), 'plaster', P_('#e2e0d9'), step=4)
    q = 4.8; s.quad([(X, h + .25, -Z - .4), (X + q, 2.9, -Z - .4), (X + q, 2.9, Z + .4), (X, h + .25, Z + .4)], ((h - 2.65) / q, 1, 0), 'rib', K.R.tone(roof, 'giwa'), step=2); s.quad([(X, h + .16, -Z - .4), (X + q, 2.8, -Z - .4), (X + q, 2.8, Z + .4), (X, h + .16, Z + .4)], (-.3, -1, 0), S, M('#3a2f29'), step=3); s.box((X + q - .06, 2.6, -Z - .4), (X + q + .06, 2.95, Z + .4), W, (.36, .27, .22), step=3)
    s.box((X, -.8, -Z), (X + q - .3, .55, Z), W, (.5, .38, .3), step=3); n = 8; [post(s, X + q - .5, -Z + .3 + (l - .6) * i / n, -.6, 2.85, .17, '#4a3a30') for i in range(n + 1)]; rails(s, [(X + q - .5, -Z + .3), (X + q - .5, Z - .3)], .55, .85, '#4a3a30', gap=.3, k=.05)
    F.rect(0, l, .5, h - .5, S, M('#3a3431'), .02); F.glaze(.6, l - .6, .75, 2.7, 13, [1], '#4a3a30', '#3f4644', '#8b7a5a'); [s.box((X + q + .3 + .32 * i, -.6, -Z + 3.), (X + q + .62 + .32 * i, .4 - .16 * i, -Z + 5.4), 'concrete', P_('#a39e95')) for i in range(3)]
    wins(f, 'wns', w, l, 1., 2.6, 4.4, 2.2); [s.box((x, h, d), (x + 1.4, h + 1., d + 1.6), S, M('#c6c9c8')) for x, d in ((-4, -6), (-1, 3), (-5, 8))]; s.box((-X - 2.6, BASE, 2.), (-X, 2.7, 9.), 'plaster', P_('#cbc8c0'), step=4)
def glassrow(s, w, l, az, h, wall, roof, o):
    """긴 유리 앞면의 낮은 식당: 앞쪽 반은 초록 옥상, 뒤쪽 반은 짙은 판지붕"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'plaster', P_('#d9d6cd'), '#4f9f78'); F = f['e']; F.slab(-.2, l + .2, h - .75, h + .3, 0, .5, S, M('#4a4d50')); F.rect(0, l, 0, h - .75, S, M('#3b3f40'), .02); F.glaze(.5, l - .5, .3, h - .85, 13, [1], '#e6e6e2', '#4c5a58', '#94a29c')
    peak(s, -X - .2, -X * .5, 0, -Z, Z, h - .2, h + 1.5, h - .2, S and M('#54585b'), roof, '#3f4447', .3); wins(f, 'wsn', w, l, 1., 2.4, 3.8, 2.); s.box((X, -.8, -Z), (X + 2.2, .12, Z), 'concrete', P_('#bcb8ae'), step=3)
    [s.box((X * .3, h, d), (X * .3 + 1.2, h + .9, d + 1.4), S, M('#c6c9c8')) for d in (-6, 0, 6)]
def darkhouse(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, dict(rib=1)); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + 1.4, h, M(wall), roof, '#26282a', .3); [wins(f, 'wesn', w, l, y, y + 1.2, 3.6, 1.6, '#e4e6e4') for y in (1., 3.7)]; g = w / 2; s.quad([(x, h + 1.4 * (1 - x / g) + .1, d) for x, d in ((.6, -l * .32), (g - .6, -l * .32), (g - .6, l * .1), (.6, l * .1))], (1.4 / g, 1, 0), S, M('#3f8fd0'), step=3)
    lean_ = l * .5; s.box((-w / 2 - 3.2, 2.5, -l / 2), (-w / 2, 2.68, -l / 2 + lean_), S, M('#2b2d2f'), step=3); [post(s, -w / 2 - 3., d, BASE, 2.5, .12, '#6b4a38') for d in (-l / 2 + .3, -l / 2 + lean_ - .3)]
def balcony(s, w, l, az, h, wall, roof, o):
    """크림색 사층집: 기둥 사이로 차를 대는 아래층, 층마다 초록 창과 마름모 무늬 난간, 박공 짙은 녹회색 지붕"""
    X, Z = w / 2, l / 2; C = P_(wall); k = 2.7; f = block(s, -X, X, -Z, Z, k, h, 'plaster', C); s.quad([(-X, k, -Z), (X, k, -Z), (X, k, Z), (-X, k, Z)], (0, -1, 0), 'plaster', P_('#8f8a7c'), step=3); g = block(s, -X + .4, X - .4, -Z + 6., Z, BASE, k, 'plaster', P_('#c9c0a4'))
    [post(s, x, d, BASE, k, .55, wall) for x in (-X + .3, 0, X - .3) for d in (-Z + .3, -Z + 5.)]
    peak(s, -X, 0, X, -Z, Z, h, h + 2.3, h, C, roof, '#ddd6bc', .9); n = 3; q = (h - k) / n
    for i in range(n):
        y = k + q * i; wins(f, 'wesn', w, l, y + .95, y + 2.35, 4.2, 2.2, '#e9e6d8', '#2f6b60')
        for F, u, v in ((f['s'], .5, w - .5), (f['e'], .6, l * .52), (f['w'], l * .48, l - .6)): F.slab(u, v, y + .02, y + .16, 0, 1.25, 'plaster', C); F.slab(u, v, y + .16, y + .9, 1.15, 1.25, 'plaster', C); s.fine and [F.slab(u + (v - u) * (j + .5) / 6 - .28, u + (v - u) * (j + .5) / 6 + .28, y + .33, y + .73, 1.25, 1.27, S, M('#cfc49f')) for j in range(6)]
    f['s'].slab(w * .5 - .9, w * .5 + .9, k + 1., h - .4, 0, .05, S, M('#7fa58f')); c, d = -Z * .18, Z * .2; s.box((-X * .5, h, c), (X * .7, h + 2.9, d), 'plaster', C, step=4); s.box((-X * .5 - .3, h + 2.9, c - .3), (X * .7 + .3, h + 3.05, d + .3), S, M('#4f8f86'), step=4)
def thatch(s, w, l, az, h, wall, roof, o):
    """돌 축대 위의 둥근 갈색 지붕 식당: 파란 차양, 흰 박공 현관"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, -1.8, h, S, M('#5c5348')); s.box((-X - 1.6, -2.4, -Z - 1.6), (X + 1.6, 0., Z + 1.6), 'concrete', P_('#a49d90'), step=3)
    hip(s, -X, X, -Z, Z, h, .75, roof, 1.1, .24); hip(s, -X * .72, X * .72, -Z * .72, Z * .72, h + .72, 1.15, roof, .15, .92); [f[k].glaze(.8, q - .8, .8, h - .5, round(q / 1.6), [1], '#6b5a48', '#454b48', '#a08c60') for k, q in (('s', w), ('e', l), ('w', l), ('n', w))]; [ribs(f[k], 0, q, 0, .8, '#b98f4f', .03) for k, q in (('s', w), ('e', l))]
    awning(f['e'], .4, l * .7, h - .15, 1.5, .5, '#2f62b0'); awning(f['s'], .4, w * .45, h - .15, 1.5, .5, '#2f62b0'); a = Z - 1.8
    [post(s, X + e, a + d, -1.6, 3.1, .2, '#e6e6e2') for e in (.4, 3.4) for d in (-1.6, 1.6)]; R_ = '#dfe0dc'
    s.quad([(X, 3.05, a - 1.9), (X + 3.8, 3.05, a - 1.9), (X + 3.8, 4.9, a), (X, 4.9, a)], (0, 1, -1), S, M(R_), step=3); s.quad([(X, 3.05, a + 1.9), (X + 3.8, 3.05, a + 1.9), (X + 3.8, 4.9, a), (X, 4.9, a)], (0, 1, 1), S, M(R_), step=3); s.quad([(X + 3.7, 3.05, a - 1.8), (X + 3.7, 3.05, a + 1.8), (X + 3.7, 4.85, a + .01), (X + 3.7, 4.85, a - .01)], (1, 0, 0), S, M('#eceded')); [s.box((X + 3.6 + .34 * i, -2.2, a - 1.3), (X + 3.96 + .34 * i, -.02 - .2 * i, a + 1.3), 'concrete', P_('#b0aa9e')) for i in range(6)]
def hanok(s, w, l, az, h, wall, roof, o):
    """축대 위의 큰 기와집"""
    X, Z = w / 2, l / 2; s.box((-X - 1.4, -4., -Z - 1.4), (X + 1.4, .3, Z + 1.4), 'concrete', P_('#aaa69b'), step=4); f = block(s, -X, X, -Z, Z, 0, h, 'plaster', P_('#d9d2c0')); wins(f, 'wesn', w, l, .8, h - 1.1, 3., 2.3, '#5b4030', '#464b48')
    for k, q in (('s', w), ('n', w), ('w', l), ('e', l)): n = round(q / 3.); [f[k].slab(q * i / n - .16, q * i / n + .16, .3, h, 0, .16, S, M('#5a3a2a')) for i in range(n + 1)]; f[k].slab(0, q, h - .75, h - .1, 0, .2, S, M('#4a5a50'))
    R.giwa(s, -X, X, -Z, Z, h, min(w, l) * .3, roof, o=1.5, lift=.4, near='sew' if s.fine else '')
def fence(s, w, l, az, h, wall, roof, o): s.box((-.06, BASE, -l / 2), (.06, h, l / 2), W, (.45, .33, .27), step=3); [s.box((-.1, BASE, -l / 2 + l * i / 10 - .06), (.1, h + .08, -l / 2 + l * i / 10 + .06), W, (.38, .28, .23)) for i in range(11)]
def awnhouse(s, w, l, az, h, wall, roof, o): flat(s, w, l, az, h, wall, roof, dict(win=0)); f = K.block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, .02, 'plaster', P_(wall)); F = f['s']; F.glaze(.8, w - .8, .5, 2.4, 6, [1], '#4a4a48', '#454b48', '#a08c60'); awning(F, 0, w, 3., 2.2, .9, '#2a7a90')
def slabwall(s, w, l, az, h, wall, roof, o): s.box((-w / 2, BASE, -l / 2), (w / 2, h, l / 2), 'plaster', P_(wall), step=3)

# at 무리의 원점, az 터 네모가 도는 방위, lots 평평하게 고른 터 [x0, x1, d0, d1, 길(1,885m)에서 잰 높이]. 채마다 lots 의 몇째 터에 앉는지는 더의 lot. lots 가 없으면 게임의 땅에 앉힌다
C = {
 'paldang1': dict(at=(-60, -20), az=123, lots=[[-13, 6, -32, -5, -2.9], [-13, 6, -4, 43, -2.6]], b=[
    (longshop, -73.5, -9.6, 8.4, 26, 118, 5., '', ''), (bakery, -45.6, -27.2, 11, 28, 128, 6., '', '#8b827b'), (flat, -31., -40.2, 9, 12, 128, 3.6, '#e4e4df', '#e6e7e3', {}), (flat, -56.8, -17.4, 3.6, 5.6, 128, 2.9, '#e2e1dc', '#cfcfca', dict(win=0))]),
 'paldang2': dict(b=[
    (lean, -55, -33.2, 6.5, 12.5, 128, 2.6, '#d5dad8', '#6cc9d6', {}), (lean, -37, -49, 8, 10, 128, 2.6, '#d5dad8', '#6cc9d6', {}), (lean, -64.5, -29.6, 3, 3.6, 128, 2.3, '#dfe0dc', '#e4e5e2', dict(win=0)), (whitetwo, 10, -19.6, 9, 19.6, 137, 9.3, '#eceeeb', ''),
    (gable, 53, -105, 8, 13, 122, 3.3, '#dcdcd6', '#dfe1de', {}), (awnhouse, 45, -29, 12.5, 11.5, 4, 3.6, '#e6e4dd', '#4b5259', {}), (slabwall, 34.4, -25, .3, 8, 118, 4.2, '#e6e5df', '', {})]),
 'paldang3': dict(at=(-16.6, -27.8), az=135, lots=[[-6.5, 8, -23, 27, -.8]], b=[
    (slatbox, -30., -17.4, 6.2, 8.2, 146, 5.3, '', '#8d4a3f'), (lowgable, -16.6, -27.8, 9.4, 18.6, 135, 2.75, '', '#d9dad5'), (fence, -7., -46.5, .1, 17, 134, 1.7, '', '', {})]),
 'paldang4': dict(at=(13.2, -62), az=134, lots=[[-9, 7, -13, 14, -1.]], b=[(deckcafe, 13.2, -62, 13, 24, 134, 2.9, '', '')]),
 'paldang5': dict(at=(28, -88.4), az=115, lots=[[-8, 6, -14.5, 15, -3.4]], b=[(rustblock, 28, -88.4, 10.5, 26.4, 115, 9.6, '', '')]),
 'paldang6': dict(at=(-7.6, 40.4), az=164, lots=[[-9, 14, -14.5, 14.5, .5]], b=[(noodle, -7.6, 40.4, 16, 27, 164, 4.4, '', '#5b4237')]),
 'paldang7': dict(at=(38, 22.6), az=128, lots=[[-9, 12, -13.5, 13.5, 2.2]], b=[(glassrow, 38, 22.6, 16.5, 25, 128, 3.9, '', '#4a4f55')]),
 'paldang8': dict(b=[
    (darkhouse, 34.6, 42.4, 10, 13, 131, 5.6, '#3c3f42', '#3e444a'), (lean, 18.5, 35.4, 6, 8, 128, 2.6, '#7d5c4d', '#5aa0d8', {}), (balcony, -62, 80.4, 12, 22, 27, 11.6, '#e6dfc2', '#3b4a48'),
    (thatch, -42.6, 64.6, 14, 15, 142, 3.2, '', '#7a5545'), (lean, -39.5, 77, 5, 16, 112, 2.5, '#d9dcda', '#cfe0ea', {}), (lean, -28.6, 70.2, 4, 8, 122, 2.5, '#d9dcda', '#5d9fd6', {}), (K.tun, -73.6, 84.4, 5, 7, 30, 2.8, '#4a7a66', '#3f7a63', {}),
    (hanok, 68, 100, 17, 28, 52, 4.8, '', '#3d4245'), (gable, 80, 58.4, 12.5, 24, 52, 3.8, '#c9c6bd', '#454b50', {}), (lean, 88, 46, 5, 11, 60, 2.5, '#c9ccc9', '#4d97d3', {}), (flat, 112, 79, 17, 19, 52, 8.8, '#e8e8e4', '#e4e5e2', dict(strip=2))]),
}
NOFOOT = (slabwall, fence)
OVER = dict(paldang1=[[-71, -7], [-37, -33]], paldang2=[[11, -20]], paldang3=[[-16, -29], [-28, -18]], paldang5=[[31, -86]], paldang6=[[-6, 40]], paldang7=[[40, 18]], paldang8=[[-60, 79], [-43, 66], [-80.2, 87.5]])
HT = json.load(open(HERE + '/namhangang_paldang_heights.json')) if os.path.exists(HERE + '/namhangang_paldang_heights.json') else {}
def cluster(name, fine):
    q = C[name]; s = Shell(fine); A = math.radians(q.get('az', 0)); x0, n0 = q.get('at', (0, 0)); lots = q.get('lots')
    for i, (kind, e, n, w, l, az, h, wall, roof, *o) in enumerate(q['b']):
        sub = Shell(fine); kind(sub, w, l, az, h, wall, roof, o[0] if o else {}); B.lift(B.crisp(sub.ao(4, 16 if fine else 10, skin=.1)), False); e -= x0; n -= n0; y = (lots[0] if kind is longshop else lots[-1])[4] if lots else HT[name][i]
        lay(s, sub, e * math.cos(A) - n * math.sin(A), e * math.sin(A) + n * math.cos(A), math.radians(az) - A, y)
    return s
def sites():
    J = {}
    for k, q in C.items():
        x0, n0 = q.get('at', (0, 0)); J[k] = dict(kit='namhangang-paldang', s=1885, at=[round(AT[0] + x0, 2), round(AT[1] - n0, 2), q.get('az', 0)], feet=[[round(e - x0, 2), round(n - n0, 2), az, w, l] for kind, e, n, w, l, az, *_ in q['b'] if kind not in NOFOOT], over=[[AT[0] + e, AT[1] - n] for e, n in OVER.get(k, [])], far=(260, 170), **(dict(plots=q['lots']) if q.get('lots') else dict(ground=True)))
    json.dump(J, open(HERE + '/../../src/sections/namhangang-houses-paldang.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    parts = {f'{k}_{j}': cluster(k, fine) for k in C for j, fine in enumerate((True, False))}; B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()}); sites()
