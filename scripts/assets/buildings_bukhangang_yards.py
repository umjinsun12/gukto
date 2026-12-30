"""북한강 0~70.8km 길가에서 다시 만든 건물 가운데 한 곳에만 쓰는 모형. 표 bukhangang-yards.txt 와 함께 buildings_namhangang_yangpyeong.py 가 읽어 public/models/bukhangang-yards-buildings.glb 로 낸다.
바닥꼴과 지붕 색은 2026-12 에 본 참고 자료, 벽과 창, 층수는 2025년 참고 자료를 따랐다. 높이와 길에서 보이지 않는 벽은 어림이다. 상호, 글자, 상표, 현수막은 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import Shell, M, P_, S, block, out
from buildings_saejae_mid import post
from buildings_bukhangang import rails
def wob(x, z): return math.sin(x * 1.7 + z * 2.3) * .5 + math.sin(x * 3.1 - z * 1.3 + 1.) * .3 + math.sin(x * .6 + z * 4.7 + 2.) * .2
def lin(P, x):
    """꺾은선 [(x, y)…] 의 값"""
    for (a, p), (b, q) in zip(P, P[1:]):
        if x <= b: return p + (q - p) * max(0, x - a) / (b - a)
    return P[-1][1]
ROAD = [(-32, -.9), (-16, -.5), (0, -.2), (8, 0.), (24, .5), (48, .6)]   # 찻길 가장자리의 높이(게임의 땅에서 쟀다)
EDGE = [(-31, -4.2), (-19, -3.5), (-5, -5.2), (7, -3.6), (18, -4.4), (24, -5.6), (30, -8.), (36, -8.5), (58, -8.5)]   # 찻길 가장자리
def arch185(fine):
    """53.03km 강촌교 앞 오른쪽의 비어 있는 흰 건물과 옛 역 승강장을 받치는 아치 기둥. 2025년 4월 참고 자료: 흰 벽의 위층 창 줄, 짙은 이마띠, 트인 아래층, 회색 아치 여섯 칸(셋째 칸은 흰 반달 벽), 흰 난간, 끝의 큰 바위, 앞의 돌 축대.
    원점은 흰 건물의 아치 쪽 앞 모서리, x 는 북서(앞에서 볼 때 오른쪽), d 는 뒤. 바닥꼴은 참고 자료, 높이는 참고 자료의 각도로 푼 어림(1할쯤 틀릴 수 있다). 이마띠의 글자는 빼고 빈 판만 두었다"""
    s = Shell(fine); T = 14.; C, D_, W = '#9b9a92', '#4a463f', '#d3d2cb'; m = 6.3; X = [1.6 + m * i for i in range(7)]; e = 14 if fine else 7
    # 승강장 바닥
    s.box((.2, T - .55, -.6), (41.4, T, 8.), 'concrete', P_('#a5a298'), step=3); s.box((.2, T - 1.3, -.45), (41.4, T - .5, -.1), 'concrete', P_('#85837b'), step=2.5); fine and [s.box((x, T - .95, .2), (x + .3, T - .5, 7.8), S, M('#77756e'), skip='t', step=4) for x in [1.6 + 2.1 * j for j in range(19)]]
    rails(s, [(.3, 7.8), (.3, -.45), (41.2, -.45), (41.2, 7.8)], T, 1.15, '#d6d8d5', gap=1.6 if fine else 4, k=.06)
    for i, x in enumerate(X):
        b = lin(ROAD, x) + (1.2 if i < 4 else 3.4); [s.box((x - .6, b, d), (x + .6, T - .6, d + .9), 'concrete', P_(c), skip='tb', step=2) for d, c in ((-.45, '#a9a9a1'), (6.4, '#7e7c74'))]; s.box((x - .22, 6.1, .4), (x + .22, 6.6, 6.5), S, M('#6f6d66'), step=4)
        if i == 6: continue
        a, z = x + .6, x + m - .6; r = (z - a) / 2; cx = (a + z) / 2; y0 = T - 1.1 - r; A = [(cx - r * math.cos(math.pi * j / e), y0 + r * math.sin(math.pi * j / e)) for j in range(e + 1)]
        for (p, h), (q, k) in zip(A, A[1:]):
            s.quad([(p, h, -.42), (q, k, -.42), (q, T - .6, -.42), (p, T - .6, -.42)], (0, 0, -1), 'concrete', P_(C), flat=True); s.quad([(p, h, -.42), (q, k, -.42), (q, k, .45), (p, h, .45)], (cx - (p + q) / 2, y0 - (h + k) / 2, 0), S, M('#8a8880'), flat=True)
            i == 2 and s.quad([(p, y0 - .4, .1), (q, y0 - .4, .1), (q, k, .1), (p, h, .1)], (0, 0, -1), S, P_('#d0d0ca'), flat=True)
        [s.box((a - .1, y, d), (z + .1, y + .5, d + .4), 'concrete', P_(c), step=2) for y, d, c in ((6.4, -.2, '#8f8d84'), (4.3, 6.6, '#6c6a63'))]
        if i == 2:
            s.box((cx - .5, y0 + .5, .04), (cx + .5, y0 + 1.5, .08), S, M('#2c2d2c')); s.box((a, y0 - .6, -1.5), (z, y0 - .4, .1), S, M('#3b3633')); fine and [s.box((a + j * .8, y0 - .72, -1.5), (a + j * .8 + .1, y0 - .6, .1), S, M('#4c4440')) for j in range(7)]
    s.quad([(.3, 0, 7.9), (41.3, 0, 7.9), (41.3, T - .5, 7.9), (.3, T - .5, 7.9)], (0, 0, -1), S, M(D_), step=4)
    # 흰 건물: 위 두 층은 흰 벽, 아래층은 트인 칸
    f = block(s, -23.6, 0, .4, 10., 6.3, T - .1, S, P_(W), '#c6c2b4')['s']; G = out(f, .03); w = lambda a, b, y0, y1, n, g='#3b474f': G.glaze(23.6 + a, 23.6 + b, y0, y1, n, [1], '#26282a', g, bar=.08)
    for a, b, n in ((-23., -19.2, 2), (-18.1, -15.8, 2), (-13.9, -9.4, 3), (-8.7, -5.9, 2), (-5.1, -.9, 3)): w(a, b, 10.2, 11.9, n)
    for a, b in ((-13.8, -9.8), (-9.2, -6.2), (-5.4, -3.5), (-2.9, -.5)): f.rect(23.6 + a, 23.6 + b, 6.9, 9.3, S, M('#2b2a28'), .03, flat=True); f.slab(23.6 + a, 23.6 + b, 9.25, 9.4, 0, .1, S, M('#b9b8b0')); f.rect(23.6 + a + .3, 23.6 + a + (b - a) * .45, 6.9, 8.7, S, M('#a7a69f'), .04, flat=True)
    [f.rect(23.6 + a, 23.6 + b, y0, y1, S, M(c), .03, flat=True) for a, b, y0, y1, c in ((-21.6, -18.8, 7., 8.7, '#c3c2bb'), (-17.2, -15., 7.1, 8.6, '#bdbcb4'), (-23.4, -14.6, 9.3, 9.75, '#a9a98f'), (-12.5, -10.6, 9.4, 9.9, '#b4b39d'))]
    f.slab(0, 15.4, 12.2, T - .1, 0, .3, S, M('#3b3c40')); f.slab(8.2, 14.2, 12.3, T + .2, .3, .38, S, M('#642638')); f.slab(15.4, 23.6, 12.5, T - .1, 0, .15, S, P_('#b9b8ae'))
    s.box((-23.8, 5.95, -.7), (.1, 6.35, 10.), 'concrete', P_('#6a6055'), step=2.5); [s.box((x, .6, -.5), (x + .5, 6., .1), 'concrete', P_('#8d8a80'), skip='tb', step=2) for x in (-23.6, -18., -12.6, -8.3, -3.6, -.5)]; s.quad([(-23.6, .5, 4.6), (0, .5, 4.6), (0, 6., 4.6), (-23.6, 6., 4.6)], (0, 0, -1), S, M('#3a3632'), step=3); s.box((-8., 1.8, -.75), (-3.4, 5.9, -.6), S, M('#37332e'), step=2)
    [s.quad([(x, .5, -.4), (x, .5, 10.), (x, 6., 10.), (x, 6., -.4)], (k, 0, 0), S, P_('#8d8a80'), step=3) for x, k in ((0, 1), (-23.6, -1))]; rails(s, [(-23.4, 9.8), (-23.4, .1), (-.2, .1)], T - .1, 1.1, '#d6d8d5', gap=1.6 if fine else 4, k=.06)
    # 검은 골판 덧채
    f = block(s, -30.8, -23.8, .6, 8.5, 1., 11.4, S, M('#2b2c2f'), '#3a3b3e'); fine and [f['s'].slab(.35 * j, .35 * j + .06, 1.2, 11.2, 0, .04, S, M('#202124')) for j in range(20)]; f['s'].slab(-.2, 7.1, 11.1, 11.7, 0, .5, S, M('#45474a'))
    # 돌 축대와 마른 덤불 비탈, 끝의 바위
    st = .55 if fine else 1.6; n = round(58 / st); XS = [-31 + 58 * j / n for j in range(n + 1)]; top = lambda x: lin([(-31, 1.7), (-8, 1.5), (6, 1.1), (16, .45), (27, .1)], x)
    for j, (a, b) in enumerate(zip(XS, XS[1:])):
        x = (a + b) / 2; k = max(1, round(top(x) / .42)) if fine else 1; y = lin(ROAD, x) - .7; q = (top(x) + .7) / (k + 1)
        for v in range(k + 1): o = .16 * wob(j * 1.3, v * 2.1); z = lin(EDGE, x) + .5 + v * .1; s.box((a + .03 * (v % 2), y + q * v, z + o), (b + .1, y + q * (v + 1) - .04, z + .8), S, M(('#6a655b', '#59554d', '#777064', '#4f4c45')[(j * 5 + v * 3) % 4]), skip='nb', flat=True)
    bank = lambda x, d: lin([(0, lin(ROAD, x) + top(x) - .05), (1, lin(ROAD, x) + lin([(-31, 2.6), (0, 2.5), (20, 3.4), (30, 5.)], x))], (d - lin(EDGE, x) - .6) / (.6 - lin(EDGE, x) - .6)) + .16 * wob(x, d) if d < .6 else lin(ROAD, x) + lin([(-31, 2.6), (0, 2.5), (20, 3.4), (30, 5.)], x) + (d - .6) * .35
    k = 1. if fine else 3.
    for a in range(round(58 / k)):
        x0, x1 = -31 + a * k, -31 + (a + 1) * k; e0, e1 = lin(EDGE, x0) + .6, lin(EDGE, x1) + .6; Q = [0, .25, .5, .75, 1.] if fine else [0, .5, 1.]
        for u, v in zip(Q, Q[1:]):
            p = [(x0, e0 + (.6 - e0) * u), (x1, e1 + (.6 - e1) * u), (x1, e1 + (.6 - e1) * v), (x0, e0 + (.6 - e0) * v)]; s.quad([(x, bank(x, d), d) for x, d in p], (0, 1, -.5), S, M(('#6f6450', '#615844', '#7a6d56', '#5c5b3f')[(a * 3 + int(u * 8)) % 4]), flat=True)
        s.quad([(x0, bank(x0, .6), .6), (x1, bank(x1, .6), .6), (x1, bank(x1, 7.8), 7.8), (x0, bank(x0, 7.8), 7.8)], (0, 1, -.3), S, M('#4b453a'), flat=True)
    return s   # 끝의 큰 바위는 src/world/bukhangang-nooks.ts 가 바위 재질로 세운다

# 표의 X 줄이 이름으로 부르는 모형. 지금은 없지만 buildings_namhangang_yangpyeong.py 가 읽으므로 둔다
ONLY = {}
LOTS = {'bukhangang-yards': (('arch185', arch185, 4, .1),)}
