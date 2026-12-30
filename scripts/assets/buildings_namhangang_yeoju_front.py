"""남한강 60.4~64km 여주 시내 길가 집의 앞면. 표(namhangang-yeojusi.txt)의 X 줄에서 벽 칸이 아래 이름인 줄이 부른다.
n 은 2026년 9월 참고 자료에 찍힌 앞면(표의 방위 쪽)이고, w 는 그 앞에 선 사람의 오른쪽, e 는 왼쪽이다. 앞면이 e 인 집은 이름 뒤에 적었다.
층수, 벽 색, 창, 지붕 꼴은 참고 자료, 바닥꼴과 지붕 색은 참고 자료. 높이는 층수로 셈한 어림이고 참고 자료에 안 찍힌 면의 창도 어림이다. 간판, 상호, 현수막은 넣지 않는다."""
import math
import buildings_namhangang_yangpyeong_front as F1
from buildings_namhangang_yangpyeong_front import P_, W_, dim, pane, out, S, M, post, sides
from buildings_namhangang_yangpyeong_front2 import build, both, patch, hole, win, ribs, awnings, railing, columns, corners, NO

F1.BRICK.update({'#c08a5e': 'buff', '#c9a58a': 'buff', '#4a3a34': 'redbrick', '#8a5a44': 'redbrick', '#c07a48': 'buff', '#403a38': 'redbrick', '#b98f5c': 'buff', '#a4583c': 'redbrick', '#ad8c5a': 'buff'})
def cap823(s, G, a, b, y, z, t):
    """82.30km 집: 크림색 옆벽이 박공 끝까지 올라간다. 회벽 그림을 입히면 그늘에서 갈색으로 보여 민무늬로 칠한다"""
    F = G['n']; P = [F.at(a * u, h, .05) for u, h in ((0, y + 5.85), (1, y + 5.85), (.5, y + 7.75))]; n = [q - r for q, r in zip(F.at(0, 0, 1), F.at(0, 0, 0))]; s.quad([P[0], P[1], P[2], P[0]], tuple(n), S, M('#e2d6b4'), flat=True); F.slab(0, a, y + .1, y + 5.86, 0, .05, S, M('#e2d6b4'))
def pil(h, c='#d8d7d2', bay=5., core=(-.6, .6, -.9, .2), inner='#55534f', r=.5):
    """1층을 비운 건물: 천장, 바닥, 둘레 기둥, 안쪽 벽"""
    def f(s, G, a, b, y, z, t):
        x, d = a / 2, b / 2; P = lambda u, v: G['n'].at(a * (1 - u) / 2, 0, -b * (1 - v) / 2); C = lambda p, q, k: [(P(u, v)[0], q, P(u, v)[2]) for u, v in p]; R = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        s.quad(C(R, y + h, 0), (0, -1, 0), S, M('#8a8883'), step=3); s.quad(C(R, y + .03, 0), (0, 1, 0), 'concrete', P_('#77756f'), step=3)
        n, m = max(1, round(a / bay)), max(1, round(b / bay))
        for i in range(n + 1):
            for j in range(m + 1):
                if i in (0, n) or j in (0, m): u, v = (-1 + 2 * i / n) * (1 - r / a), (-1 + 2 * j / m) * (1 - r / b); q = P(u, v); s.box((q[0] - r / 2, z, q[2] - r / 2), (q[0] + r / 2, y + h, q[2] + r / 2), S, M(c), skip='tb', step=3)
        p, q = P(core[0], core[2]), P(core[1], core[3]); s.box((p[0], z, p[2]), (q[0], y + h, q[2]), *W_(inner), skip='tb', step=3)
    return f
def wins(k, hs, U, fr='#d9dad6', gl='#4a6068', n=2): return both(*(win(k, a, b, h + p, h + q, fr, gl, n) for h in hs for a, b, p, q in U))
def bars(k, d, h, c, gap=.16, z0=0., w=.02):
    """면에서 d 만큼 앞에 선 난간이나 울타리"""
    def f(s, G, a, b, y, z, t):
        F, L = G[k], a if k in 'sn' else b; g = gap if s.fine and s.lod == 0 else 1.2; [F.slab(0, L, y + z0 + q, y + z0 + q + .06, d - .04, d, S, M(c)) for q in (.1, h - .06)]
        if s.lod < 2: n = round(L / g); [F.slab(L * j / n - w, L * j / n + w, y + z0, y + z0 + h, d - .04, d - .01, S, M(c), skip='tb') for j in range(n + 1)]
    return f
def strips(k, U, h0, h1, c, d=.12): return both(*(patch(k, a, b, h0, h1, c, d) for a, b in U))
def blockglass(k, u0, u1, h0, h1):
    """시청 탑의 유리 벽돌 줄: 짙은 청록 칸과 흰 줄눈"""
    def f(s, G, a, b, y, z, t):
        F, L = G[k], a if k in 'sn' else b; F.rect(L * u0, L * u1, y + h0, y + h1, S, dim('#4f7f8c'), .05, flat=True)
        if s.lod < 2: n, m = 4, round((h1 - h0) / .8); [F.slab(L * (u0 + (u1 - u0) * j / n) - .03, L * (u0 + (u1 - u0) * j / n) + .03, y + h0, y + h1, .04, .08, S, M('#c9d3d4'), skip='tb') for j in range(n + 1)]; [F.slab(L * u0, L * u1, y + h0 + .8 * j - .03, y + h0 + .8 * j + .03, .04, .08, S, M('#c9d3d4')) for j in range(m + 1)]
    return f
def terrace(k, u0, u1, h, c, bars): return lambda s, G, a, b, y, z, t: F1.balcony(G[k], (a if k in 'sn' else b) * u0, (a if k in 'sn' else b) * u1, y + h, c, bars)
def bays(k, spans, h, H0, wall, D=9., left=True, right=True, room=True, drop=0.):
    """1층의 뚫린 주차 자리. spans 는 왼쪽부터의 비율이고 그 사이가 기둥이다. room 이 거짓이면 옆면에서 들여다보이는 구멍만 낸다. drop 은 길에서 안으로 오르는 바닥의 높이 차"""
    def f(s, G, a, b, y, z, t):
        F, L = G[k], a if k in 'sn' else b; u0, u1 = L * spans[0][0], L * spans[-1][1]; W = W_(wall)
        for p, q in ((-.02, u0), (u1, L + .02)): q - p > .05 and F.rect(p, q, z, y + H0, *W, .02, step=3)
        F.rect(u0, u1, y + h, y + H0, *W, .02, step=3); F.rect(u0, u1, z, y - drop + .04, 'concrete', P_('#7d7972'), .02, step=3)
        for (_, p), (q, _) in zip(spans, spans[1:]):
            for d in ((-.5, -D * .55) if room else (-.5,)): F.slab(L * p, L * q, z, y + h, d, d + .52, *W, skip='tb')
        for p, q in ((u0 - .3, u0), (u1, u1 + .3)): F.slab(p, q, y - drop, y + h, -.6, .01, *W, skip='tb')
        if room:
            F.slab(u0, u1, y + h, y + h + .1, -D, 0, S, M('#8a8883')); s.quad([F.at(u0, y - drop + .04, 0), F.at(u1, y - drop + .04, 0), F.at(u1, y + .04, -D), F.at(u0, y + .04, -D)], (0, 1, 0), 'concrete', P_('#77756f'), step=3); F.slab(u0, u1, y, y + h, -D - .1, -D, S, M('#8f8b84'))
            left and F.slab(u0 - .1, u0, y - drop, y + h, -D, 0, S, M('#8f8b84')); right and F.slab(u1, u1 + .1, y - drop, y + h, -D, 0, S, M('#8f8b84'))
    return f
def stack769(s, w, l, F, y, y0):
    """76.87km 벽돌 공장 모서리의 회색 굴뚝. 참고 자료에서 화면 위로 벗어나 높이 18m 는 어림"""
    import math
    n = 12 if s.lod == 0 else 6
    for r, a, b, c in ((.42, y0, y + 18, '#a3abb0'), (.58, y + 6, y + 6.2, '#7f878b'), (.58, y + 12, y + 12.2, '#7f878b')):
        for i in range(n): (p, q), (u, v) = ((math.sin(math.tau * k / n), math.cos(math.tau * k / n)) for k in (i, i + 1)); s.quad([(r * p, a, r * q), (r * u, a, r * v), (r * u, b, r * v), (r * p, b, r * q)], (p + u, 0, q + v), S, M(c), step=6); s.quad([(r * p, b, r * q), (r * u, b, r * v), (0, b, 0), (0, b, 0)], (0, 1, 0), S, M('#6d7478'), step=4)
    if s.lod == 0:
        for x in (-.2, .2): s.box((x - .02, y + 1.5, .55), (x + .02, y + 17.5, .59), S, M('#c5cacc'))
        for i in range(32): s.box((-.2, y + 1.7 + i * .5, .56), (.2, y + 1.74 + i * .5, .59), S, M('#c5cacc'))
def tower814(s, w, l, F, y, y0):
    """81.4km 벽돌 건물 남쪽의 둥근 탑. 자리와 지름은 참고 자료, 높이는 2025년 참고 자료의 비례로 잰 어림"""
    import math
    n, (cx, cz), r, h = 24 if s.lod == 0 else 12, (3.7, 13.6), 3.2, 5.4; P = [(cx + r * math.sin(math.tau * i / n), cz + r * math.cos(math.tau * i / n)) for i in range(n)]
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]):
        N = (a + c - 2 * cx, 0, b + d - 2 * cz); s.quad([(a, y0, b), (c, y0, d), (c, y + h, d), (a, y + h, b)], N, *W_('#c08a5e'), step=4); s.quad([(a, y + h, b), (c, y + h, d), (cx, y + h, cz), (cx, y + h, cz)], (0, 1, 0), S, M('#cfcfc8'), step=4)
def boardfence(s, G, a, b, y, z, t):
    """60.51km 앞마당의 갈색 널 울타리: 폭 18cm 널을 조금씩 띄워 세우고 2m 마다 기둥"""
    F = G['n']; c = '#5f3a2c'
    if s.lod == 2: F.slab(0, a, z, y + 1.05, -.03, .03, S, M(c)); return
    [F.slab(0, a, y + q, y + q + .09, -.06, -.02, S, M('#5d3226')) for q in (.25, .8)]
    n = round(a / .21); [F.slab(a * j / n + .015, a * (j + 1) / n - .015, z if s.lod else y + .06, y + 1.05, -.02, .02, S, M(c), skip='' if s.lod == 0 else 'tb') for j in range(n)]
    m = max(1, round(a / 2.1)); [F.slab(a * j / m - .05, a * j / m + .05, z, y + 1.14, -.07, .05, S, M('#694232')) for j in range(m + 1)]
def tilewall(s, G, a, b, y, z, t):
    """61.58km 사당 주차장의 돌담: 흰 회반죽에 박은 둥근 막돌과 검은 기와 갓"""
    import random
    r = random.Random(7)
    for k in 'ns':
        F = G[k]
        if s.lod < 2:
            for j in range(int(a / .3)):
                for v in range(3 if s.lod == 0 else 2):
                    u, h, w, q = j * .3 + r.uniform(0, .08) + (v % 2) * .13, .12 + v * .42 + r.uniform(0, .08), r.uniform(.13, .24), r.uniform(.13, .22)
                    if u + w < a: F.rect(u, u + w, y + h, y + h + q, S, M(('#7d736a', '#8f8478', '#6a635d', '#9a8c7d')[(j * 7 + v * 3) % 4]), .1, flat=True)
    for m, e, c in ((.34, 0., '#4a4f51'), (.2, .12, '#3f4446'), (.09, .24, '#33383a')): p, q = G['n'].at(-.1, 0, m - .2), G['n'].at(a + .1, 0, -b - m + .2); s.box((min(p[0], q[0]), t + e, min(p[2], q[2])), (max(p[0], q[0]), t + e + .12, max(p[2], q[2])), S, M(c), step=4)
    if s.lod == 0: [G[k].slab(u * .32, u * .32 + .13, t + .02, t + .14, .1, .17, S, M('#2f3436')) for k in 'ns' for u in range(int(a / .32))]
def ring738(s, w, l, _, y, y0):
    """73.74km 강천섬의 둥근 건물. 바닥꼴, 옥상, 탑과 비탈길의 자리는 참고 자료에서 쟀고, 높이는 그림자 길이로 셈한 어림이다. 가까운 참고 자료가 없어 바깥벽의 기둥과 유리는 어림"""
    import math
    N, T = (72, 28) if s.fine else (36, 14); C = lambda r, g, q: (r * math.sin(math.radians(g)), q, r * math.cos(math.radians(g))); H = y + 5.
    def band(r0, r1, a, b, q0, q1, n, c, mat=S, low=None):
        """방위 a 에서 b 까지의 고리 조각. 높이는 q0 에서 q1 로 이어지고, low 를 주면 안팎 벽도 세운다"""
        for i in range(n):
            g, h = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; u, v = q0 + (q1 - q0) * i / n, q0 + (q1 - q0) * (i + 1) / n; m = math.radians((g + h) / 2)
            s.quad([C(r0, g, u), C(r1, g, u), C(r1, h, v), C(r0, h, v)], (0, 1, 0), mat, M(c), step=4)
            if low is not None: s.quad([C(r1, g, low), C(r1, h, low), C(r1, h, v), C(r1, g, u)], (math.sin(m), 0, math.cos(m)), S, M('#c2beb2'), step=4); r0 > 0 and s.quad([C(r0, g, low), C(r0, h, low), C(r0, h, v), C(r0, g, u)], (-math.sin(m), 0, -math.cos(m)), S, M('#bdb9ad'), step=4)
    band(13.2, 21.8, 122, 339, H, H, N, '#5f6b69', low=y - 1.)
    for r, e in ((21.8, 1), (13.2, -1)): band(r - .25, r + .25, 122, 339, H + .5, H + .5, N, '#c9c5b9', low=H - .45)
    if s.fine:
        for i in range(T):
            g = 124 + 213 * i / T; h = g + 213 / T; m = math.radians((g + h) / 2)
            for r, e, k in ((21.86, 1, .8), (13.14, -1, .6)): s.quad([C(r, g + k, y + .4), C(r, h - k, y + .4), C(r, h - k, H - .7), C(r, g + k, H - .7)], (e * math.sin(m), 0, e * math.cos(m)), S, M('#46565a'), flat=True)
    # 북쪽에서 동쪽으로 내려오는 비탈길과 그 바깥의 계단 마당
    band(13., 15.8, 0, 100, H, y + 1.1, N // 3, '#c4b9a4', low=y - 1.); band(15.8, 20., 0, 95, y + 2.4, y + .5, N // 3, '#8f9891', low=y)
    # 옥상의 어두운 판 셋, 둥근 탑, 북쪽과 동쪽의 계단 벽
    for a, b in ((124, 142), (145, 160)): band(17.6, 21.4, a, b, H + .7, H + .25, 4, '#3a4246')
    for x0, x1, z0, z1, q, c in ((-21., -15., 3., 12., .35, '#4a5558'), (-7., 0., -18.8, -15., 1.2, '#4a5558'), (-12., -6., 20., 28.5, 1., '#c6b69c'), (-6., 0., 15., 24., .1, '#c4b9a4'), (15., 22.4, -5., -1.8, -2.4, '#c6b69c')): s.box((x0, y, z0), (x1, H + q, z1), S, M(c), step=4)
    P = [(3.5 + 3.4 * math.sin(math.tau * i / 20), -5.5 + 3.4 * math.cos(math.tau * i / 20)) for i in range(20)]
    for (a, b), (c, d) in zip(P, P[1:] + P[:1]): s.quad([(a, y, b), (c, y, d), (c, y + 7.2, d), (a, y + 7.2, b)], (a + c - 7, 0, b + d + 11), S, M('#cbc7bb'), step=4); s.quad([(a, y + 7.2, b), (c, y + 7.2, d), (3.5, y + 7.2, -5.5), (3.5, y + 7.2, -5.5)], (0, 1, 0), S, M('#a9ada4'), step=4)
def barn120(s, w, l, F, y, y0):
    """120.02km 비탈 위의 트인 축사(2026-10 참고 자료): 붉은 쇠기둥, 낮은 흰 밑벽, 밑이 어두운 낮은 지붕. 지붕의 흰 줄과 파란 띠는 참고 자료"""
    a, b = w / 2, l / 2; G = sides(s, a, b); t = y + 3.1; n = 5; R = 1.2; o = .7
    for k, u0, u1 in (('s', 0, .62), ('e', 0, 1), ('n', 0, 1), ('w', .2, 1)): L = w if k in 'sn' else l; G[k].slab(L * u0, L * u1, y - .1, y + 1.05, -.18, 0, *W_('#d5d4cd'))
    for k in 'snew': L = w if k in 'sn' else l; G[k].slab(0, L, y0, y + .06, -.02, .04, *W_('#6f6d5c'))
    G['n'].slab(0, w * .45, y + 1, t, -.12, 0, *W_('#b9a988')); s.quad([(-a, y + .05, -b), (a, y + .05, -b), (a, y + .05, b), (-a, y + .05, b)], (0, 1, 0), 'concrete', P_('#6b6558'), step=3)
    for j in range(n + 1):
        d = -b + .1 + (l - .2) * j / n
        for x in (-a + .1, 0, a - .1): s.box((x - .09, y0 if x else y, d - .09), (x + .09, t + (0 if x else R), d + .09), S, M('#8f3f35'), skip='tb', step=4)
        for x in (-a, a): s.bar((x, t - .06, d), (0, t + R - .06, d), .1, .16, S, M('#7a362e'))
    m = 9 if s.fine else 5; Y = lambda x: t + R * (1 - abs(x) / a)
    for e in (-1, 1):
        x = e * (a + o)
        for j in range(m): d0, d1 = -b - o + (l + 2 * o) * j / m, -b - o + (l + 2 * o) * (j + 1) / m; s.quad([(0, Y(0) + .08, d0), (x, Y(x) + .08, d0), (x, Y(x) + .08, d1), (0, Y(0) + .08, d1)], (e * R, a, 0), S, M('#dce2e2' if j % 2 else '#8d989b'), step=4)
        s.quad([(0, Y(0), -b - o), (x, Y(x), -b - o), (x, Y(x), b + o), (0, Y(0), b + o)], (-e * R, -a, 0), S, M('#34363a'), step=3); s.bar((x, Y(x) + .04, -b - o), (x, Y(x) + .04, b + o), .08, .2, S, M('#3c4043'))
    x = -a - o; s.quad([(x, Y(x) + .1, -b - o), (x + 3, Y(x + 3) + .1, -b - o), (x + 3, Y(x + 3) + .1, b + o), (x, Y(x) + .1, b + o)], (-R, a, 0), S, M('#4b8fbd'), step=4)
    for d in (-b - o, b + o): [s.bar((e * (a + o), Y(a + o) + .02, d), (0, Y(0) + .02, d), .08, .2, S, M('#3c4043')) for e in (-1, 1)]
def low115(s, w, l, F, y, y0):
    """115.0km 길가의 낮은 헛간(2026-10 참고 자료): 골이 진 파란 철판을 길 쪽으로 낮게 기울여 덮었다. 긴 것은 세 토막의 빛깔이 다르다. 벽은 땅까지 같은 판으로 내린다"""
    a, b = w / 2, l / 2; long = l > 10; lo, hi = y + (1.2 if long else 1.45), y + (1.7 if long else 1.95); o = .28; k = (hi - lo) / w; G = sides(s, a, b)
    Y = lambda x: lo + (a - x) * k
    n = max(2, round(l / 2.1)); C = ('#7d8788', '#6b8199', '#8a8478', '#5f7f9f', '#77807f', '#6f7468')
    for j in range(n):
        c = C[(j * 5 + 1) % 6]; p, q = l * j / n, l * (j + 1) / n
        G['e'].slab(p, q, y0, lo, -.05, 0, S, M(c)); G['w'].slab(p, q, y0, hi, -.05, 0, S, M(c))
        s.fine and [G['e'].slab(p + (q - p) * i / 7 - .025, p + (q - p) * i / 7 + .025, y0, lo, 0, .025, S, M(c, .82)) for i in range(1, 8)]
    for d, m in ((-b, -1), (b, 1)): s.quad([(-a, y0, d), (a, y0, d), (a, lo, d), (-a, hi, d)], (0, 0, m), S, M('#7d8788'), step=4)
    s.quad([(-a - o, Y(-a - o), -b - o), (a + o, Y(a + o), -b - o), (a + o, Y(a + o), b + o), (-a - o, Y(-a - o), b + o)], (-k, -1, 0), S, M('#555c60'), step=4)
    L = l + 2 * o; N = round(L / (.42 if s.fine else .9)); tint = (lambda t: ('#5f8aa6', '#557f9e', '#a3b4be', '#acbac2', '#688fa6')[min(4, int(t * 5))]) if long else (lambda t: '#4f7aa2')
    for j in range(N):
        d0 = -b - o + L * j / N; d1 = d0 + L / N; c = tint((j + .5) / N); h = .08 if s.fine else 0
        for p, q, u, v in ((d0, d0 + L / N * .72, h, h), (d0 + L / N * .72, d0 + L / N * .82, h, 0), (d0 + L / N * .82, d1, 0, 0)): s.quad([(-a - o, Y(-a - o) + .03 + u, p), (a + o, Y(a + o) + .03 + u, p), (a + o, Y(a + o) + .03 + v, q), (-a - o, Y(-a - o) + .03 + v, q)], (k, 1, 0 if v == u else .6), S, M(c, 1.15 if v == u == h else .38), step=6)
    for x in (-a - o, a + o): s.bar((x, Y(x), -b - o), (x, Y(x), b + o), .05, .09, S, M('#5d676d'))
def eave98(s, w, l, F, y, y0):
    """98.78km 집의 북쪽 끝(2026-10 참고 자료): 지붕이 2m 넘게 나와 짙은 그늘을 만들고, 비스듬한 버팀목이 끝을 받친다"""
    a, b = w / 2, l / 2; t = y + 2.72; X = a + .7; d0, d1 = .1 - b, -b - 2.3
    s.quad([(-a, y + .05, -b - .06), (a, y + .05, -b - .06), (a, t, -b - .06), (-a, t, -b - .06)], (0, 0, -1), S, M('#3a332e'), step=3)
    s.quad([(-X, t + .2, d0), (X, t + .2, d0), (X, t + .06, d1), (-X, t + .06, d1)], (0, 1, -.06), S, M('#565a5f'), step=3); s.quad([(-X, t + .02, d0), (X, t + .02, d0), (X, t - .06, d1), (-X, t - .06, d1)], (0, -1, 0), S, M('#4a4039'), step=3)
    s.bar((-X, t, d1), (X, t, d1), .08, .2, S, M('#6b6f73')); [s.bar((x, t + .08, d0), (x, t, d1), .06, .2, S, M('#6b6f73')) for x in (-X, X)]
    for x in (-a + .1, 0, a - .1): s.bar((x, y + .1, -b - .15), (x, t - .08, d1 + .2), .11, .13, S, M('#9a8069'))
def rack115(s, w, l, F, y, y0):
    """115.0km 길가 헛간 위의 태양광 판(2026-10 참고 자료): 높은 쇠받침에 크게 기울여 올렸고, 북쪽에서 가면 밑면의 틀이 보인다. 자리와 크기는 참고 자료, 높이는 참고 자료의 비례로 잰 어림"""
    from buildings_namhangang_homes import sun
    lo, hi = y + 2.7, y + 2.7 + .5 * l; a, b = w / 2 + .3, l / 2; Y = lambda d: lo + (hi - lo) * (d + b) / l; C = M('#9aa0a0')
    SHED115(s, w, l, F, y, y0); sun(s, -a, a, -b, b, lo, hi)
    for x in (-a * .72, a * .72):
        for d in (-b * .6, b * .62): s.box((x - .09, y0, d - .09), (x + .09, Y(d), d + .09), S, C, skip='tb', step=4)
        s.bar((x, Y(-b) - .12, -b), (x, Y(b) - .12, b), .1, .18, S, C); s.fine and s.bar((x, y + 2.2, b * .62), (x, Y(-b * .2) - .1, -b * .2), .07, .07, S, C)
    s.quad([(-a, Y(-b) - .02, -b), (a, Y(-b) - .02, -b), (a, Y(b) - .02, b), (-a, Y(b) - .02, b)], (0, .15, 1), S, M('#b3aca2'), step=4)
    n = max(3, round(l / 1.5)) if s.fine else 2
    for j in range(n + 1): d = -b + l * j / n; s.bar((-a, Y(d) - .05, d), (a, Y(d) - .05, d), .07, .1, S, M('#5f6264'))
    for x in (-a, -a / 3, a / 3, a): s.bar((x, Y(-b) - .04, -b), (x, Y(b) - .04, b), .06, .08, S, M('#74797b'))
G3 = lambda n, w=.94, a=.5, h=2.2: (n, w, a, h, 'g')
def box(x0, x1, d0, d1, H, wall, up=0, **k): return dict(box=(x0, x1, d0, d1), up=up, H=H if isinstance(H, list) else [H], wall=wall, **{**NO, 'par': .05, 'cop': wall if isinstance(wall, str) else wall[-1], 'roof': wall if isinstance(wall, str) else wall[-1], **k})
def apt(L):
    """15층 아파트: 층마다 넓은 창과 난간, 세로로 나뉜 밝고 짙은 벽, 지붕 위의 뾰족한 승강기 탑"""
    n = round(L / 4.5); E = lambda k: strips(k, [((j + .5) / n - .5 / n, (j + .5) / n - .5 / n + .05 / n * 3) for j in range(n + 1) if (j + .15) / n < 1], .1, 41.5, '#7d838a', .1)
    r = [(n, 3.1, .35, 2.1, 'f')]
    return [dict(H=[2.8] * 15, wall='#dcdfe2', fr='#c5cacc', gl='#4f6672', n=r, s=r, e=[None, (1, 1., 1., 1.2)], w=[None, (1, 1., 1., 1.2)], roof='#5f8f78', cop='#dcdfe2', par=1., more=both(E('n'), E('s'), *(strips(k, [(.38, .47), (.72, .8)], .1, 41.5, '#55616e', .03) for k in 'ns'))),
            *(box(x - .06, x + .06, -.45, .5, [4.2], '#cfd3d7', up=42., kind='mono', hi='e', rh=2.2, eave=.05, roof='#cfd3d7') for x in (-.6, -.05, .55))]
MOD = dict(wall='#d9d8d4', fr='#2f3335', gl='#33464e', roof='#c9c8c4', cop='#dddcd8')
Y = {
 'y53barn': None,
 # 60.4~61.2km
 'y103': [dict(H=[2.8, .7, 2.9, 2.9, 2.9], open='snew', wall=['#c9c8c4', '#4a4a4c', '#c08a5e'], fr='#d9dad6', gl='#5d7a86', n=[None, None, None], s=[None, None, (4, 1.8, .9, 1.4)], w=[None, None, (5, 1.8, .9, 1.4)], e=[None, None, (5, 1.6, .9, 1.4)], roof='#8b8f8c', cop='#4a4a4c', par=.9,
   more=both(pil(2.8, core=(-.5, .5, -.9, .0)), wins('n', (3.5, 6.4, 9.3), [(.24, .4, .9, 2.3), (.52, .57, 1.2, 1.8), (.72, .82, .8, 1.3)]))), box(-.3, .3, -.6, -.2, 2.6, '#c08a5e', up=12.2)],
 'y108': [dict(H=[3.1, 2.7], wall='#2e3236', fr='#8f9698', gl='#7a8a90', n=[(3, 1.2, 1., 1.), (5, 1., 1.1, .8)], s=[None, (5, 1., 1.1, .8)], e=[(1, 2.4, .1, 2.4, 'f'), None], w=[None, (2, 1., 1.1, .8)], roof='#3f4948', cop='#24282b', par=.2, more=both(*(ribs(k, '#24282b', .5) for k in 'snew')))],
 'y106': [dict(box=(-1, 0, -1, 1), H=[3.5], wall='#4a4f54', fr='#2f3336', gl='#5f7078', n=[None], w=[(2, 1.2, 1., 1.2)], s=[(1, 1.2, 1., 1.2)], e=[None], kind='gable', rh=2.1, roof='#8d989c', eave=.15, more=both(ribs('n', '#3f4448', .4), win('n', .15, .42, 1., 2.1, '#d9dad6', '#6d8790', 2), win('n', .55, .68, 1., 1.7), win('n', .4, .62, 3.4, 4.2))),
          dict(box=(0, 1, -.8, .75), H=[2.6], wall='#e4e4e0', fr='#e8e8e4', gl='#5f7078', n=[(3, 1.2, .3, 1.9, 'f')], e=[(1, 1.2, .9, 1.2)], w=[None], s=[None], kind='mono', hi='s', rh=1.2, roof='#a5aeb0', eave=.2)],
 'y104': [dict(H=[3.9], wall='#cbd0d3', fr='#e4e6e4', gl='#5f7480', n=[(2, 2., 1.1, 1.1)], w=[(4, 1.4, 1.1, 1.)], e=[(4, 1.4, 1.1, 1.)], s=[None], kind='gable', rh=1.5, roof='#a8583c', eave=.25, trim='#b5553c', more=both(*(ribs(k, '#b5bbbe', .5) for k in 'new')))],
 'y115': [dict(H=[3.3, 3.2, 3.2], wall=['#3a3a3d', '#b7b2b6'], line='#9c979b', fr='#33383c', gl='#4a6a78', n=[None], s=[None, (3, 1.8, .9, 1.4)], e=[(1, 2., .9, 1.3), (2, 1.6, .9, 1.4)], w=[None], roof='#8a9290', cop='#b7b2b6', par=.8,
   more=both(hole('n', .03, .33, 2.7, '#1d1f21', .09), hole('n', .37, .64, 2.7, '#1d1f21', .09), win('n', .42, .58, .1, 2.4, '#5d6265', '#4a625e', 2), wins('n', (3.3,), [(.12, .31, .8, 2.1), (.4, .6, .8, 2.1)], '#33383c', '#4a6a78'), wins('n', (6.5,), [(.12, .22, .9, 2.1), (.33, .55, .7, 2.3)], '#33383c', '#4a6a78'), bars('n', .25, .5, '#33383c', .14, 7.2) if 0 else patch('n', .66, .72, 3.3, 10.4, '#2f4650', .03))),
          dict(box=(-1.02, -.45, .3, 1.06), H=[3.3, 7.9], wall=['#3a3a3d', '#a9a4a9'], **NO, roof='#8a9290', cop='#a9a4a9', par=.3)],
 'y117': [dict(box=(.2, 1, -1, 1), H=[2.7, 3.5], wall=['#6a4a38', '#7f868a'], fr='#7a3f36', gl='#4f7a80', n=[None], e=[(3, 1.4, 1.6, .5), (2, 1.6, .9, 1.4)], w=[None, (2, 1.2, .9, 1.2)], s=[(2, 1.2, .9, 1.2)], roof='#5f6a6e', cop='#6d7478', par=.3,
   more=both(ribs('n', '#573b2c', .3), win('n', .12, .52, 1.5, 1.85, '#3f2f28', '#b9c4c0', 5), win('n', .62, .86, .1, 2.2, '#8d9294', '#2f3a3c', 2), wins('n', (2.7,), [(.07, .2, 1.1, 2.1), (.72, .92, .9, 2.4)], '#7a3f36', '#4f8a90'), win('n', .27, .62, 3.2, 5.6, '#7a3f36', '#4f8a90', 2), bars('n', .3, .8, '#26282a', .14, 3.2, .012) if 0 else patch('n', -.01, 1.01, 2.62, 2.8, '#5d6468', .14))),
          box(.1, 1.05, 1.0, 1.28, .3, '#7a5038', roof='#8a5a3c'), dict(box=(-.95, .2, -.9, .55), H=[2.5], wall='#d3d6d6', fr='#a9aeb0', gl='#5f7078', n=[(1, 1.2, .9, 1.1)], w=[None], s=[(2, 1.2, .9, 1.1)], e=[None], roof='#dfe2e2', cop='#c5c9c9', par=.15, more=ribs('n', '#bfc4c4', .4))],
 'y116': [dict(H=[3.1], wall='#e2e2de', fr='#26292b', gl='#33393c', e=[None], w=[(5, 1.6, .9, 1.4)], n=[(1, 2., .9, 1.4)], s=[(1, 1.6, .9, 1.4)], kind='gable', rh=1.7, roof='#aab0b2', eave=.45, trim='#6d7478',
   more=both(strips('e', [(0, .2), (.32, .38), (.47, .62)], .1, 3.05, '#34383b', .06), win('e', .2, .32, .1, 2.6, '#5a463a', '#2d2f30', 3), *(win('e', p, p + .035, .7, 2.5, '#26292b', '#7a8488', 1) for p in (.03, .07, .13, .165, .41, .54)), win('e', .8, .94, .1, 2.3, '#33383a', '#3a4448', 3), patch('e', .77, .97, 2.5, 2.85, '#6a463a', .5)))],
 'y119': [dict(H=[3.8, 3.4, 3.4], wall='#b9b2a8', fr='#2c4350', gl='#3f86b4', n=[(12, .97, .1, 3., 'g'), (12, .97, .45, 2.3, 'g')], w=[(4, .94, .1, 3., 'g'), (4, .94, .45, 2.3, 'g')], s=[(5, 1.6, .9, 1.4)], e=[(2, 1.4, .9, 1.4)], roof='#a9c4d0', cop='#3a4650', par=.9, more=both(patch('n', 0, 1, 3.15, 3.95, '#4a4148', .12), patch('w', 0, 1, 3.15, 3.95, '#4a4148', .12)))],
 'y120': [dict(H=[3.9, 3.4, 3.4, 3.4, 3.4], wall='#d6cdc0', fr='#39464a', gl='#3f7c86', n=[None], s=[(6, 1.3, .8, 1.7)], e=[(2, 1.3, .8, 1.7)], w=[(2, 1.3, .8, 1.7)], roof='#8d938e', cop='#5c4a44', par=.9,
   more=both(*(patch('n', p, p + .055, 3.9, 17.4, '#5c4a44', .02) for p in (.06, .2, .3, .66, .79, .9)), *(win('n', p, p + .055, 3.9 + 3.4 * v + .55, 3.9 + 3.4 * v + 2.75, '#39464a', '#3f7c86', 2) for v in range(4) for p in (.06, .2, .3, .66, .79, .9)),
     win('n', .05, .27, .9, 2.8, '#4a5a56', '#3f5a54', 5), win('n', .29, .36, .1, 2.5, '#8d9294', '#33423f', 2), win('n', .68, .95, .9, 2.8, '#6a4038', '#4a4a44', 5), patch('n', .03, .37, 3., 3.75, '#5fa08a', .14), awnings('n', (.66, .97, 3.5, 1., '#d8786a')), win('n', .53, .61, .1, 2.6, '#5d6568', '#2c3638', 2), patch('n', .5, .64, 3.9, 17.4, '#a59d92', .015), *(win('n', .52, .62, 4.4 + 3.4 * v, 6.2 + 3.4 * v, '#39464a', '#2f4a50', 2) for v in range(4)))),
          box(.0, .27, .85, 1.12, 18.6, '#8f9598', fr='#2f3436', gl='#2f4a50', n=[None], more=both(ribs('n', '#7d8386', .9), *(win('n', .3, .72, h, h + .5, '#2f3436', '#2f4a50', 1) for h in (1.2, 5., 8.4, 11.8, 15.2))))],
 'yhosp': [dict(H=[4., 3.4, 3.4, 3.4, 3.4], wall=['#c9c4bb', '#cfcac1', '#5c5450'], fr='#3a4a50', gl='#4a8a8a', **{'*': [(9, 2.2, .9, 1.5), (14, 1.7, .9, 1.4), (14, 1.9, .5, 2.4, 'f')]}, e=[(3, 1.8, .9, 1.4)] * 2 + [(4, 1.9, .5, 2.4, 'f')], w=[(3, 1.8, .9, 1.4)] * 2 + [(4, 1.9, .5, 2.4, 'f')], roof='#d5d3cc', cop='#cfcac1', par=1.),
           box(-.2, .12, -.7, .25, 3.4, '#b9c4c8', up=17.6), box(.55, .75, -.5, .3, 2.2, '#cfcac1', up=17.6)],
 'y145': [dict(H=[3.3], wall='#dccfb2', fr='#c9c8bf', gl='#4a5a60', e=[(6, 1.6, 1., 1.1)], w=[(6, 1.6, 1., 1.1)], n=[None], s=[(3, 1.6, 1., 1.1)], roof='#78a88c', cop='#d3c5a6', par=.7), box(-.35, .35, -.6, .4, 1.8, '#d9cda9', up=3.3, kind='gable', rh=1.1, roof='#6f9a84', eave=.3),
          dict(box=(-1.08, 1.1, 1.24, 1.26), H=[2.7], wall='#e2d2c0', **NO, cop='#cfc0ac', roof='#cfc0ac', par=.05)],
 'y147': [dict(H=[3., 2.9], wall='#e2dac2', fr='#dfe2e0', gl='#5a6f76', n=[None], s=[(2, 1.5, .9, 1.4)], e=[(4, 1.5, .9, 1.4)], w=[(4, 1.5, .9, 1.4)], roof='#9fc0cf', cop='#d6cdb2', par=.6, more=both(win('n', .5, .78, 3.7, 5.1, '#dfe2e0', '#4f7680', 3), win('n', .55, .8, 1.2, 1.9, '#dfe2e0', '#5a8a88', 2), hole('n', .2, .36, 2.1, '#8a7c62', .09), awnings('n', (.16, .4, 2.75, .9, '#8fc4b2')))),],
 'y152': [dict(box=(.0, 1, -1, 1), H=[3., 2.7], wall='#4a3a34', fr='#dfe1de', gl='#4f6a6c', n=[None], w=[None, (1, 2.6, .7, 1.8)], e=[(2, 1.4, .9, 1.4)], s=[(1, 1.6, .9, 1.4)], kind='mono', hi='w', rh=1.6, roof='#4a4644', eave=.45, more=both(win('n', .22, .5, 1.1, 1.5, '#c9cbc7', '#26292a', 2), win('n', .55, .8, 3.4, 5.4, '#e4e5e2', '#6f8a8c', 2), patch('n', .84, .99, 3., 5.6, '#dfe0dc', .05))),
          dict(box=(-1, .0, -1, .4), H=[2.9], wall='#e0dfd8', fr='#dfe1de', gl='#4f6a6c', n=[(1, 1.6, .9, 1.4)], w=[(2, 1.4, .9, 1.4)], s=[(1, 1.4, .9, 1.4)], e=[None], kind='hip', rh=1.2, roof='#5a94c0', eave=.4), dict(box=(-3.4, .0, .94, .98), H=[2.4], wall='#8f6a55', **NO, cop='#c9c8c2', roof='#c9c8c2', par=.05)],
 'villa61': [dict(H=[2.9] * 4, open='ne', wall='#7d4a3c', fr='#e2e4e1', gl='#56808c', n=[None], bars='#5a7a72', e=[None, (2, 2.2, .9, 1.4)], w=[None, (2, 1.8, .9, 1.4)], s=[(6, 1.5, .9, 1.4)], kind='hip', rh=1.5, roof='#2c3236', eave=.6,
   more=both(bays('n', [(.02, .23), (.265, .42), (.44, .57)], 2.5, 2.9, '#7d4a3c', 7.5, left=False, drop=.5), win('n', .6, .74, .15, 2.4, '#8f9698', '#3a464a', 3), win('n', .77, .92, .15, 2.4, '#8f9698', '#3a464a', 3),
     *(win('n', p, q, 2.9 * v + r, 2.9 * v + 2.35, '#e2e4e1', '#56808c', n) for v in (1, 2, 3) for p, q, r, n in ((.055, .195, .95, 3), (.28, .415, .3, 3), (.43, .575, .3, 3), (.61, .72, .3, 3), (.735, .85, .3, 3), (.895, .965, .95, 2))),
     *(terrace('n', p, q, 2.9 * v + .05, '#6b4034', '#5a7a72') for v in (1, 2, 3) for p, q in ((.265, .585), (.6, .865)))))],
 'y154': [dict(H=[.7] + [2.8] * 4, wall=['#cfd0cd', '#e6e8ea'], fr='#cfd3d4', gl='#54727a', n=[None, (8, 1.7, .9, 1.4)], s=[None, (8, 2.4, .4, 2., 'f')], e=[None, (1, 1.2, .9, 1.3)], w=[None, (1, 1.2, .9, 1.3)], roof='#e4e6e6', cop='#dcdee0', par=.8,
   more=both(*(strips(k, [(0, .125), (.5, .625)], .7 + 2.8 * v - .45 if v else .8, .7 + 2.8 * v + .75, '#2f3f6e', .03) for v in range(4) for k in 'ns'))), box(-.75, -.45, -1.15, .3, 2., '#e6e8ea', up=11.9), box(.25, .55, -1.15, .3, 2., '#e6e8ea', up=11.9)],
 'y157': [dict(H=[3.3], wall='#e4e5e3', fr='#e8e8e6', gl='#4f6a68', n=[None], e=[(2, 1.6, 1., 1.3)], w=[(2, 1.6, 1., 1.3)], s=[(2, 1.6, 1., 1.3)], kind='hip', rh=1.9, roof='#565b5e', eave=.8, more=both(win('n', .1, .42, .95, 2.3, '#e8e8e6', '#4f7a72', 3), hole('n', .62, .72, 2.1, '#c5cbcc', .09), patch('n', -.02, 1.02, 3.05, 3.3, '#a86a4a', .8)))],
 'apt158': apt(44.6), 'apt160': apt(44.2),
 # 61.2~62km
 'y371': [dict(H=[3.4, 3.1, 3.1], wall='#c9c5bf', fr='#4a4f52', gl='#4f6a78', n=[(3, 4.2, .25, 2.4, 'f'), (4, 1.4, 1., 1.3), (3, 2.6, .9, 1.5)], w=[None, (2, 1.4, 1., 1.3), (2, 1.4, .9, 1.4)], e=[None], s=[(4, 1.4, 1., 1.3)], kind='hip', rh=1.1, roof='#4c4a46', eave=.9, more=patch('n', 0, 1, 2.85, 3.35, '#e2e2de', .1)),
          dict(box=(1., 1.22, -.1, .8), H=[11.4], wall='#4f7680', **NO, cop='#4a4f52', roof='#5f7a80', par=.1, more=lambda *q: both(*(strips(k, [(j / 5 - .012, j / 5 + .012) for j in range(6)], .1, 11.4, '#2f4650', .05) for k in 'nes'))(*q)), box(1., 1.24, -.12, .82, .5, '#5f4a3e', up=11.4)],
 'y166': [dict(H=[3.4, 3.1, 3.1], wall='#8a4c40', fr='#5d6568', gl='#4f6a78', e=[None], w=[(2, 1.4, .9, 1.4)], s=[(3, 1.4, .9, 1.4)], n=[None], kind='hip', rh=1., roof='#6f9a84', eave=.7), dict(box=(-1, 1, .98, 1.02), H=[3.4, 3.1, 3.1], wall='#b9b6b0', fr='#5d6568', gl='#4f6a78', **{**NO, 'n': [(3, 3.4, .3, 2.3, 'f'), (3, 2.2, .9, 1.5)]}, par=.02)],
 'y172': [dict(open='n', H=[3.4, 3., 3., 3., 3.], wall=['#403a38'], fr='#1f2224', gl='#3f6a94', n=[None], s=[None, (4, 1.6, .9, 1.4)], e=[None, (2, 1.6, .9, 1.4)], w=[None, (2, 1.6, .9, 1.4)], roof='#dfe1e0', cop='#c9a26a', par=1.,
   more=both(strips('n', [(0, .06), (.44, .58), (.94, 1)], 3.4, 15.4, '#d3b27c', .03), strips('n', [(.08, .2)], 3.4, 15.4, '#d3b27c', .03), win('n', .06, .42, .2, 2.6, '#1f2224', '#2f383b', 6), bays('n', [(.6, .8), (.835, .97)], 2.7, 3.4, '#403a38', 8.5), *(both(win('n', .23, .41, h + .5, h + 2.3, '#1f2224', '#3f6a94', 2), win('n', .47, .55, h + 1., h + 2., '#1f2224', '#3f6a94', 1), win('n', .62, .75, h + .3, h + 2.3, '#1f2224', '#3f6a94', 2), win('n', .8, .92, h + .3, h + 2.3, '#1f2224', '#3f6a94', 2), win('n', .02, .13, h + .9, h + 2.2, '#1f2224', '#4a6a80', 2)) for h in (3.4, 6.4, 9.4, 12.4))))]
        + [box(.56, .74, 1., 1.0 + .16, .9, '#1f2224', up=h) if 0 else box(-.9, -.2, 1., 1.16, .8, '#26292b', up=h) for h in (6.4, 9.4, 12.4)],
 'y171': [dict(open='e', H=[3.4, 3., 3., 3., 3.], wall=['#403a38', '#c9a26a'], fr='#26292b', gl='#4a6e8c', n=[(2, 3., .2, 2.4, 'f'), (2, 2.4, .5, 1.9, 'f')], e=[None, (4, 1.8, .7, 1.7)], w=[None, (4, 1.4, .9, 1.4)], s=[None, (2, 1.4, .9, 1.4)], roof='#dfe1e0', cop='#403a38', par=1., more=both(bays('e', [(.08, .27), (.29, .49), (.51, .71), (.73, .92)], 2.7, 3.4, '#403a38', 6.5), strips('n', [(0, .1), (.45, .55), (.9, 1)], 3.4, 15.4, '#403a38', .03)))],
 'y383': [dict(H=[4.2], wall='#4d3330', **NO, kind='mono', hi='w', rh=3., roof='#8a8f90', eave=.05, more=both(ribs('n', '#3f2927', .6), ribs('w', '#3f2927', .6), patch('n', .3, .6, .1, 1.8, '#3a2a28', .06)))],
 'y386': [dict(H=[3.7], wall='#e9e7e0', fr='#4a3a32', gl='#8fa3a2', n=[None], s=[(5, 1.2, 1., 1.3)], e=[(1, 1.4, 1., 1.3)], w=[None], roof='#c5c6c2', cop='#dedcd4', par=.35, more=both(*(both(win('n', p, p + .05, .9, 2.4, '#4a3a32', '#a9b9b6', 3), awnings('n', (p - .012, p + .062, 2.95, .55, '#5a4236'))) for p in (.06, .17, .3, .42)))),
          dict(box=(-.42, -.1, .1, 1.04), H=[7.4], wall='#e9e7e0', fr='#33302c', gl='#3f6a68', **{**NO, 'n': [(1, 1.7, 4.8, 1.7, 'o')]}, kind='hip', rh=.9, roof='#5c4436', eave=.55), dict(box=(-.38, -.14, 1.04, 1.4), H=[2.6], wall='#dedcd4', fr='#4a3a32', gl='#3f4a4a', **{**NO, 'n': [(1, 1.7, .1, 2.3, 'f')]}, kind='gable', rh=1., roof='#5f4a3c', eave=.3, trim='#4a3a30'),
          dict(box=(-1, -.44, -.8, .8), H=[3.4], wall='#c9ccca', **NO, roof='#aeb2b0', par=.1, more=ribs('n', '#b2b6b4', .4))],
 'y179': [dict(box=(-1, 1, -1, .55), H=[2.7, 3.1], fr='#2f3335', gl='#33464e', wall=['#6d6b66', '#d9d8d4'], n=[(3, 2., .2, 2.2, 'f'), (3, 2., .3, 2.4, 'f')], s=[(3, 1.6, .9, 1.4)], e=[(2, 1.4, .9, 1.4)], w=[(2, 1.4, .9, 1.4)], roof='#c9c8c4', cop='#dddcd8', par=.35),
          box(-.05, .75, .3, 1., 3.6, '#dfded9', up=2.7, fr='#2f3335', gl='#3f6a72', n=[(1, 3.2, .5, 2.6, 'f')])],
 'y177': [dict(box=(-1, 1, -1, .6), H=[2.7, 2.7], **MOD, n=[(4, 2., .2, 2.2, 'f'), (4, 2.4, .5, 1.8, 'f')], s=[(4, 1.6, .9, 1.4)], e=[(2, 1.4, .9, 1.4)], w=[(2, 1.4, .9, 1.4)], par=.2), box(-1.06, 1.06, -1.05, 1.0, .5, '#dfded9', up=5.2, roof='#e4e4e0')],
 'y389': [box(-1, 1, -.9, .6, 2.6, '#4a4a48', n=[(1, 3., .2, 2.2, 'f')], gl='#26292b'), dict(box=(-1.06, 1.06, -1, 1), up=2.6, H=[3.1], **{**MOD, **NO}, par=.3, more=both(win('n', .2, .75, 1., 1.6, '#4a4a48', '#2f3a3c', 2), win('e', .3, .7, .8, 2., '#4a4a48', '#2f3a3c', 3)))],
 'wall614': [dict(H=[2.1], wall='#7a4a3e', **NO, roof='#8a5548', cop='#8a5548', par=.12, more=both(patch('n', 0, .42, .75, .85, '#e2e2de', .1), patch('n', .56, 1, .75, .85, '#e2e2de', .1), patch('n', .47, .54, .0, 2.35, '#26282a', .16), hole('n', .478, .505, 2.1, '#3f4446', .18)))],
 'cafe176': [dict(H=[4.3], wall='#e9e7e0', fr='#54443c', gl='#7f9398', n=[None], w=[None], s=[(3, 1.4, 1., 1.3)], e=[None], roof='#7fb8a8', cop='#e9e7e0', par=.35,
   more=both(*(both(win('n', p, p + .075, 1., 2.5, '#54443c', '#9fb0b2', 3), awnings('n', (p - .015, p + .09, 2.7, .5, '#5a4238'))) for p in (.1, .28, .46)), patch('n', .4, .43, 2.4, 4.7, '#dedbd3', .35))),
           dict(box=(-1.0, -.42, .55, 1.06), H=[8.4], wall='#e9e7e0', fr='#33464a', gl='#2f5a62', n=[None], s=[None], e=[None], w=[None], kind='gable', rh=1.3, roof='#4f433f', eave=.35, trim='#4a3c37',
   more=both(hole('n', .2, .8, 2.9, '#3f4a4c', .09), win('n', .5, .74, .1, 2.6, '#54443c', '#5d7072', 1), awnings('n', (.12, .88, 3.3, .7, '#6d6660')), win('n', .4, .6, 5.6, 6.8, '#33464a', '#2f6a74', 2)))],
 'pebwall': [dict(H=[1.], wall='#a79d90', **NO, roof='#b5694a', cop='#b5694a', par=.1)],
 'tilewall': [dict(H=[1.35], wall='#cfc6b8', **NO, roof='#3f4446', cop='#3f4446', par=.02, more=tilewall)],
 'y180': [dict(H=[3.4, 3.3, 3.3, 3.3], wall='#dcdcd8', fr='#8f9698', gl='#4a6a78', n=[(8, .94, .8, 1.7, 'g')], s=[(8, 1.6, .9, 1.4)], w=[(3, 1.6, .9, 1.4)], e=[None], roof='#a9acaa', cop='#e2e2de', par=.9, more=both(*(patch('n', 0, 1, h - .5, h + .35, '#e6e6e2', .35) for h in (3.4, 6.7, 10.)))), box(.62, 1.02, -1.02, 1.02, [13.6], '#8a5a44', fr='#c9c4b2', gl='#7fa3a4', e=[None], kind='mono', hi='n', rh=1.6, roof='#8d7f74', eave=.4, more=both(win('e', .62, .84, 3.4, 11.6, '#cfc9b4', '#86aaa8', 3), *(both(patch('e', .62, .84, h, h + .12, '#cfc9b4', .12), win('e', .2, .4, h - 1.6, h - .3, '#cfd0cc', '#5f7a80', 2)) for h in (5.4, 7.4, 9.4, 11.4)))),
          dict(box=(-.5, .5, -.5, .6), up=13.6, H=[1.], wall='#a9acaa', **NO, roof='#24303f', par=.05)],
 'y182': [dict(H=[3.1], wall='#4d5357', fr='#dfe1de', gl='#5f7a72', n=[None], e=[(1, 1., 1., .8)], w=[(2, 1.2, 1., 1.)], s=[None], kind='gable', rh=1., roof='#5f666a', eave=.15, more=both(ribs('e', '#3f4447', .3), win('n', .26, .66, .95, 2.3, '#e4e5e2', '#7f9488', 4), hole('n', .8, .92, 2.3, '#1f2224', .09), awnings('n', (0, 1, 3.2, 1., '#2d2a2a')), bars('n', 1.9, .95, '#e2b43a', 1.4, .0, .04), bars('w', 1.2, .95, '#e2b43a', 1.4, .0, .04))),
          box(-1.04, 1.04, .97, 1.03, 1.2, '#565d61', up=3.05), box(-.62, .3, .97, 1.04, .8, '#565d61', up=4.2), box(-.4, .1, .97, 1.04, .35, '#565d61', up=5.)],
 'y186': [dict(H=[3.3], wall='#b98f5c', fr='#e2e4e1', gl='#4f6a6c', n=[(8, 2.2, 1., 1.3)], s=[(8, 2.4, .4, 2., 'f')], e=[(2, 1.6, 1., 1.3)], w=[(2, 1.6, 1., 1.3)], roof='#59625f', cop='#e2e2de', par=.25, over=.5, more=hole('n', .9, .94, 2.2, '#8a8f8d', .09))],
 'fence616': [dict(H=[.3], wall='#b9b8b0', **NO, roof='#b9b8b0', par=.01, more=both(bars('n', .06, 1.55, '#eceeec', .16, .25, .018), bars('n', .07, 1.62, '#eceeec', 2.4, .25, .05)))],
 'y191': [dict(H=[3.6, 3.3, 3.3, 3.2], wall='#cbc7c0', line='#a9a59e', fr='#2c3032', gl='#3f4f56', n=[(2, 5.8, .5, 2.5, 'f'), (2, 5.6, .55, 2.3, 'f'), (3, 1.7, .9, 1.4)], e=[(3, 2.2, .8, 1.6)], w=[(1, 4.2, .5, 2.5, 'f'), (3, 1.8, .8, 1.6)], s=[(3, 1.6, .9, 1.4)], roof='#e2e4e4', cop='#bdb9b2', par=1., more=both(patch('n', 0, 1, 3.1, 3.65, '#8fa9b8', .14), patch('n', -.0, .55, .05, .7, '#3f7c86', .5)))],
 'y194': [dict(H=[3.2, 2.9], wall='#d8c48e', fr='#e2e4e1', gl='#5f7f78', n=[None, None], s=[(4, 1.6, .9, 1.4)], e=[(2, 1.5, .9, 1.4)], w=[(2, 1.5, .9, 1.4)], roof='#7fb0c4', cop='#efe6c9', par=.3, over=.35, more=both(win('n', .04, .32, 3.9, 5.3, '#e2e4e1', '#5f8f86', 4), win('n', .84, .97, 3.9, 5.2, '#e2e4e1', '#5f8f86', 2), win('n', .24, .32, 1., 2., '#e2e4e1', '#8fa39a', 2), win('n', .84, .94, .9, 2.1, '#e2e4e1', '#5f8f86', 2))), box(-.36, -.02, 1., 1.2, 2.9, '#ece6d4', n=[(1, 2., .1, 2.3, 'f')], fr='#dfe1de', gl='#7a8f8c', par=.3)],
 'y433': [dict(H=[3., 2.9], wall='#c07a5c', fr='#dfe1de', gl='#5f7a80', **{'*': [(3, 1.5, .9, 1.4)]}, roof='#a5a59c', cop='#e2e2de', par=.7)],
 'y434': [dict(H=[3., 2.9, 2.6], wall='#e2e3e0', fr='#5f7a80', gl='#5f8f94', **{'*': [(3, 1.6, .9, 1.4)]}, roof='#a9aaa4', cop='#d3d4d0', par=.7, more=awnings('n', (.05, .4, 5.7, 1., '#4f9a94')))],
 'y209': [dict(H=[3.4, 3.2, 3.1], wall='#cfc4b4', fr='#c9cbc6', gl='#7f8a7c', n=[None, (3, 3., .7, 1.9)], s=[(4, 2.2, .8, 1.6)], e=[(3, 2., .8, 1.6)], w=[(3, 2., .8, 1.6)], roof='#a59c8e', cop='#c2b6a4', par=.9, more=both(patch('n', 0, 1, 2.75, 4.1, '#d9a87c', .25), *(patch('n', p, p + .27, .1, 2.6, '#aebfc4', .09) for p in (.04, .37, .7)), bars('n', .3, .7, '#d9d5ca', .3, 4.2), bars('n', .3, .7, '#d9d5ca', .3, 7.4)))],
 'y215': [dict(H=[3.7, 3.6, 3.6, 3.6], wall='#e6e8e8', fr='#c5ccd0', gl='#4a7694', n=[(9, 2.9, .8, 1.9)], s=[(10, 2.9, .8, 1.9)], e=[(2, 2.6, .8, 1.9)], w=[(2, 2.6, .8, 1.9)], roof='#3b4749', cop='#eceeec', par=.9, more=both(strips('n', [(j / 9 - .012, j / 9 + .012) for j in range(1, 9)], .1, 14.6, '#f0f1ef', .4), strips('s', [(j / 10 - .012, j / 10 + .012) for j in range(1, 10)], .1, 14.6, '#f0f1ef', .4))),
          box(-.35, .25, -.95, -.1, 3.2, '#dfe2e2', up=14.5, roof='#4a8a6c'), *(box(p, p + .55, -.75, .8, .5, '#3b4749', up=14.5, roof='#26323c') for p in (.32,)),
          box(-.42, -.02, 1.05, 1.62, 1.1, '#6d7275', up=3.6, roof='#4a5052'), *(box(x, x + .03, d, d + .07, 3.6, '#1f2224') for x in (-.4, -.24, -.08) for d in (1.12, 1.5))],
 'y213': [dict(H=[3.7, 3.6, 3.6, 3.6], wall='#e6e8e8', fr='#c5ccd0', gl='#4a7694', n=[(7, 2.4, .8, 1.9)], s=[(7, 2.4, .8, 1.9)], e=[(3, 2.4, .8, 1.9)], w=[(3, 2.4, .8, 1.9)], roof='#37454a', cop='#eceeec', par=.9, more=both(*(strips(k, [(j / 7 - .015, j / 7 + .015) for j in range(1, 7)], .1, 14.6, '#f0f1ef', .35) for k in 'ns')))],
 'y475': [dict(H=[17.5], wall='#bcd0da', **NO, roof='#dfe4e6', cop='#c9d9e0', par=.5, more=both(blockglass('n', .08, .42, 1., 16.5), blockglass('s', .3, .7, 1., 16.5)))],
 'mosaic': [dict(H=[1.15], wall='#8fb0b2', **NO, roof='#55507a', cop='#55507a', par=.12, more=both(patch('n', 0, 1, .0, .35, '#b98f86', .1), bars('n', -.1, .95, '#dfe2e0', 2., 1.2, .04)))],
 # 62~62.6km
 'y216': [dict(H=[3.3, 3., 3.], wall=['#8d8a86', '#4f535b', '#c5c5c3'], fr='#26292c', gl='#3a4a56', n=[(3, 3.4, .2, 2.4, 'f'), (4, 2.4, .8, 1.5), (4, 2.6, .7, 1.6)], w=[(3, 3., .2, 2.4, 'f'), (3, 2.4, .8, 1.5), (3, 2.4, .7, 1.6)], e=[(3, 1.6, .9, 1.4)], s=[(3, 1.6, .9, 1.4)], kind='hip', rh=.8, roof='#6d7072', eave=.35, trim='#8a6a50', more=both(patch('n', 0, 1, 2.75, 3.3, '#dfe2e4', .3), patch('w', 0, 1, 2.75, 3.3, '#dfe2e4', .3), bars('n', 1.8, 2.5, '#aeb3b4', 1.6, 0, .05), awnings('n', (.05, .8, 3., 1.8, '#c9d2d4'))))],
 'y217': [dict(H=[3.2] * 4, wall='#e2e0da', fr='#b9b49c', gl='#6f8a78', n=[None, (3, 2., .8, 1.6)], s=[(3, 1.6, .9, 1.4)], e=[(7, 1.6, .9, 1.4)], w=[None], roof='#7f9a94', cop='#cfcdc6', par=.9, more=lambda s, G, a, b, y, z, t: s.quad([G['n'].at(a * .1, y + .1, .7), G['n'].at(a * .75, y + 3.4, .7), G['n'].at(a * .75, y + 4.4, .7), G['n'].at(a * .1, y + 1.1, .7)], (G['n'].n[0], 0, G['n'].n[1]), 'plaster', P_('#d9d7d0'))),
          box(-1.03, -.98, -1, 1, [3.2] * 4, '#3b434a', fr='#8f979a', gl='#5f7480', w=[(8, 1.8, .8, 1.6)], more=lambda *q: ribs('w', '#2f363c', .5)(*q))],
 'y218': [dict(H=[3.3], wall='#7f8488', fr='#c9ccca', gl='#4a565c', n=[(1, 1.2, 1., 1.)], e=[(4, 1.4, 1., 1.)], w=[(4, 1.4, 1., 1.)], s=[None], roof='#5a6468', cop='#4a5054', par=.25, more=both(*(ribs(k, '#6d7276', .4) for k in 'new')))],
 'y222': [dict(H=[3.5, 3.2, 3.2], wall='#4a3d38', fr='#26211f', gl='#4f6470', n=[(9, .96, .1, 2.5, 'g'), (8, .95, .3, 2.5, 'g')], e=[(5, .9, .1, 2.5, 'g'), (4, 1.6, .8, 1.6)], w=[(2, 1.6, .8, 1.6)], s=[(4, 1.6, .9, 1.4)], roof='#7fa9c0', cop='#33302e', par=.5, more=both(patch('n', 0, 1, 2.75, 3.6, '#a5a7a4', .5), strips('n', [(j / 8 - .006, j / 8 + .006) for j in range(9)], 3.5, 9.9, '#33302e', .12))), dict(box=(-.9, .1, -.8, .5), up=9.9, H=[.6], wall='#8f9698', **NO, kind='mono', hi='s', rh=1.4, roof='#3f7cb8', eave=.2)],
 'y492': [dict(H=[3.2, 3., 2.9, 2.9], wall='#484d54', fr='#eceeec', gl='#6f8794', n=[(1, 6., .2, 2.4, 'f'), (2, 2.6, .6, 1.9, 'f'), (2, 1., 1., 1.2)], w=[(2, 2., .3, 2.2, 'f'), (3, 1., 1., 1.2)], e=[None, (2, 1., 1., 1.2)], s=[(2, 1., 1., 1.2)], roof='#4a5a66', cop='#3a3f45', par=.7, more=both(*(ribs(k, '#3d4248', .5) for k in 'nw'), awnings('n', (0, 1, 3.2, 2.6, '#4a4440')), bars('n', 2.6, 2.6, '#2f2c2a', 2.1, 0, .05)))],
 'y493': [dict(H=[3.4, 3., 3.], wall='#5e4038', fr='#33302e', gl='#4f6a74', n=[None, None, (2, 3., .7, 1.7)], e=[(4, 1.6, .9, 1.4)], w=[None], s=[(3, 1.6, .9, 1.4)], roof='#7d8c74', cop='#4a3833', par=.7, more=both(win('n', .05, .68, .4, 2.5, '#4a4644', '#4a5a5a', 4), patch('n', .02, .7, 2.7, 3.6, '#e2dcd8', .3), hole('n', .74, .97, 2.7, '#1d1c1c', .1), patch('n', .72, 1., 2.8, 4.6, '#2a2426', .3), win('n', .08, .66, 4.1, 5.9, '#33302e', '#4f7a88', 4))), ],
 'y494': [dict(H=[3.2, 2.9], wall=['#5a4a44', '#6f5347'], fr='#d3d4d0', gl='#5a6a70', n=[(3, 2.6, .3, 2.3, 'f'), (3, 2., .8, 1.5)], e=[(3, 1.5, .9, 1.4)], w=[(3, 1.5, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], kind='hip', rh=1.8, roof='#5f554e', eave=.7, more=both(patch('n', .02, .98, 2.7, 3.4, '#5a3236', .25), awnings('n', (.0, 1, 2.85, 1.2, '#4a2f2c'))))],
 'y495': [dict(H=[3.1, 2.9], wall='#cfcabf', fr='#dfe1de', gl='#5a7078', n=[(3, 2.4, .3, 2.2, 'f'), (3, 1.8, .8, 1.5)], e=[(3, 1.5, .9, 1.4)], w=[None, (3, 1.5, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], kind='hip', rh=1.8, roof='#2f373c', eave=.6, more=both(awnings('n', (0, 1, 3., 1.2, '#5f6a6c')), *(patch('w', .06 + .09 * j, .15 + .09 * j, .35 * j, .35 * j + .2, '#c9c4b8', 1.1) for j in range(9))))],
 'y225a': [dict(H=[3.3, 3., 3.], wall=['#4a4240', '#6a5550', '#d5cfc9'], fr='#33302e', gl='#4a5358', n=[(4, 2., .8, 1.6), (4, 2.2, .6, 1.8), (3, 1.8, .9, 1.4)], e=[(3, 1.5, .9, 1.4)], w=[(3, 1.5, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], kind='hip', rh=1.5, roof='#4f8cc4', eave=.4, more=both(patch('n', 0, 1, 2.6, 3.5, '#5a3444', .3), patch('n', 0, 1, 5.6, 6.3, '#5a2f38', .2), patch('n', 0, 1, .1, .7, '#c98aa8', .12), bars('n', .9, .9, '#5a4438', .3)))],
 'y225b': [dict(H=[3.2, 3.1, 3.], wall='#a59c90', fr='#33302e', gl='#4f6470', n=[None], e=[(3, 1.5, .9, 1.4)], w=[(3, 1.5, .9, 1.4)], s=[(2, 1.5, .9, 1.4)], roof='#5f9f84', cop='#8f8578', par=.6, more=both(patch('n', .2, 1, 3.2, 3.9, '#d3dbe2', .2), patch('n', 0, .22, 0, 9.2, '#33302f', .04), win('n', .32, .92, .5, 2.7, '#26282a', '#d9dcd8', 7), win('n', .32, .92, 4.1, 5.6, '#26282a', '#3f5a68', 2), win('n', .35, .85, 7.1, 8.3, '#26282a', '#4f6470', 4)))],
 'y502': [dict(H=[3.4, 3.1, 3.1], wall='#cbc3bc', line='#a9a29b', fr='#33393d', gl='#4a7a96', n=[(3, 3.2, .3, 2.4, 'f'), (4, 2.2, .7, 1.7)], e=[(2, 1.8, .7, 1.7)], w=[(2, 2.6, .3, 2.4, 'f'), (2, 2., .7, 1.7)], s=[(4, 1.6, .9, 1.4)], roof='#6a7270', cop='#bdb5ae', par=.9, more=both(patch('n', .02, .72, 2.75, 3.4, '#e2dccf', .2))),
          dict(box=(-1.05, -.62, .35, 1.1), H=[3.4, 3.1, 3.1], wall='#b9b1aa', fr='#33393d', gl='#6f98a4', **{k: [(4, .95, .1, 3.05, 'g')] for k in 'nw'}, e=[None], s=[None], roof='#8a9290', cop='#cbc3bc', par=1.2)],
 'y503': [dict(H=[3.1, 2.8], wall='#c2bbb0', fr='#5a5f62', gl='#5a6a70', n=[(2, 3.2, .3, 2.2, 'f'), (2, 2., .8, 1.4)], e=[(3, 1.5, .9, 1.4)], w=[(3, 1.5, .9, 1.4)], s=[(2, 1.5, .9, 1.4)], kind='hip', rh=1.3, roof='#3f4a48', eave=.4, more=patch('n', 0, 1, 2.6, 3.3, '#c9a070', .2))],
 'y529': [dict(H=[3.4, 3.1, 3.], wall='#c5bcb0', line='#a69d92', fr='#33393d', gl='#3f6a80', n=[None], e=[None, (2, 1.4, .9, 1.4)], w=[None, (2, 1.4, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], roof='#4f8a70', cop='#b5aca0', par=.7, more=both(win('n', .1, .9, .2, 2.5, '#33393d', '#4a5254', 5), awnings('n', (.1, .95, 3.15, .8, '#2f3a5a')), patch('n', .05, .95, 3.3, 3.75, '#e6e6e2', .2), win('n', .12, .88, 3.95, 5.5, '#33393d', '#3f6a80', 5), patch('n', .14, .95, 5.65, 6.2, '#232528', .2), win('n', .27, .55, 6.6, 8.6, '#6d7478', '#5f7f8a', 2), win('n', .68, .86, 7.3, 8.4, '#6d7478', '#4f6a78', 2), bars('n', .5, .8, '#7fa3a4', .2, 6.55), bars('n', -.05, .9, '#5fa39a', .3, 10.1)))],
 'y238': [dict(H=[3., 3.], wall='#ddd0b4', fr='#33393c', gl='#33444c', n=[None], e=[(2, 1.5, .9, 1.4)], w=[(2, 1.5, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], roof='#a9a89e', cop='#8a5f4a', par=.35, over=.55, more=both(*(win('n', p, p + .16, 3.9, 5., '#33393c', '#33444c', 2) for p in (.1, .62)), awnings('n', (.05, .95, 2.9, 1.3, '#b9bfc0')), win('n', .1, .55, .5, 2.2, '#8f9698', '#4a5a5e', 4), patch('n', 0, 1, 2.9, 3.05, '#8a5f4a', .3)))],
 'y238b': [dict(H=[3., 2.9], wall='#e0dfda', fr='#c9cbc7', gl='#5a7078', **{'*': [(3, 1.6, .9, 1.4)]}, roof='#6aa58c', cop='#d3d2cc', par=.6)],
 'y530': [dict(H=[3.6, 3.3, 3.2], wall='#cfc9c0', fr='#26292b', gl='#3f5f6c', n=[(4, .96, .3, 2.6, 'g'), (5, .96, .7, 2.1, 'g')], e=[(5, .9, .3, 2.6, 'g'), (5, .92, .7, 2.1, 'g')], w=[None, (4, 1.6, .9, 1.4)], s=[(2, 1.5, .9, 1.4)], roof='#5f6a70', cop='#cfc9c0', par=1., more=both(patch('n', 0, 1, 3., 4.2, '#c79a4a', .35), patch('e', .45, 1, 3., 4.2, '#c79a4a', .35), patch('w', 0, .1, 0, 10.1, '#2a2c2e', .1))), ],
 'y531': [dict(H=[3., 2.8, 2.7], wall='#e4e5e5', fr='#8f9ca6', gl='#5a7486', n=[(3, 2.4, .3, 2.2, 'f'), (3, 1.9, .8, 1.5)], w=[(2, 1.6, .9, 1.4)], e=[(2, 1.6, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], kind='hip', rh=1.3, roof='#3f4a52', eave=.4, more=awnings('n', (-.02, 1.02, 3.05, 1.3, '#4a78b0')))],
 'y239': [dict(H=[3., 2.9], wall='#e0e4e6', fr='#8f9ca6', gl='#5a7486', n=[(5, 2.4, .3, 2.2, 'f'), (5, 1.8, .8, 1.5)], w=[(2, 1.6, .9, 1.4)], e=[(2, 1.6, .9, 1.4)], s=[(4, 1.5, .9, 1.4)], kind='hip', rh=1.5, roof='#74453e', eave=.5, more=awnings('n', (0, .6, 2.95, 1.2, '#5f7f9a')))],
 'y240': [dict(H=[3.7, 3.3, 3.2], wall='#b9aca6', line='#9c908a', fr='#2c3032', gl='#3f505a', n=[(5, 3.2, .3, 2.5, 'f'), (8, .92, .8, 1.7, 'g')], w=[None, None], s=[(5, 1.6, .9, 1.4)], e=[(4, 1.8, .9, 1.5)], roof='#dcdfe0', cop='#a99c96', par=1., more=both(patch('n', 0, .85, 2.9, 3.6, '#dfe2e6', .25), win('w', .52, .64, .2, 2.7, '#5a4a40', '#33383a', 2), patch('w', .5, .95, 2.9, 3.35, '#cfc4be', 1.3), win('w', .6, .85, 4.6, 6.1, '#2c3032', '#3f505a', 3), win('w', .6, .85, 7.9, 9.4, '#2c3032', '#3f505a', 3))),
          dict(box=(-1.06, -.8, .28, .98), H=[3.7, 3.3, 3.9], wall='#6f6460', fr='#2c3032', gl='#4a6a7a', **{k: [(5, .96, .1, 3.2, 'g')] for k in 'nws'}, e=[None], roof='#8a8f90', cop='#4a4644', par=.3), box(-1.5, -1.0, -.4, .3, .55, '#d9d6d0'), box(-1.36, -1.0, -.4, .2, 1.05, '#d9d6d0')],
 'y248': [dict(H=[.6, 2.7, 2.7, 2.7, 2.7], wall=['#cfcdc8', '#6b4a3c'], fr='#e4e6e4', gl='#567a84', n=[None, None], s=[None, (16, 2., .5, 1.9, 'f')], e=[None, (1, 1.4, .9, 1.3)], w=[None, (1, 1.4, .9, 1.3)], kind='hip', rh=.7, roof='#857c72', eave=.35,
   more=both(*(both(patch('n', c - .022, c + .022, 0, 12.6, '#e4e5e2', 1.2), *(both(patch('n', c + p, c + p + .052, .6 + 2.7 * v + .1, .6 + 2.7 * v + .6, '#dfe0dc', .5), win('n', c + p, c + p + .052, .6 + 2.7 * v + .65, .6 + 2.7 * v + 2.4, '#e4e6e4', '#567a84', 3), win('n', c + q, c + q + .025, .6 + 2.7 * v + 1., .6 + 2.7 * v + 2., '#e4e6e4', '#567a84', 2)) for v in range(4) for p, q in ((.028, .09), (-.08, -.115)))) for c in (.125, .375, .625, .875)), *(awnings('n', (p, p + .05, 11.2, .6, '#3f7c70')) for p in (.41, .655)))),
          *(box(1 - 2 * c - .044, 1 - 2 * c + .044, 1., 1.25, .9, '#e4e5e2', up=12.6) for c in (.125, .375, .625, .875))],
 'y253': [dict(H=[3.2], wall='#c9ccca', fr='#8f9698', gl='#5a6a70', n=[None], s=[None], e=[None], w=[None], kind='mono', hi='n', rh=.7, roof='#3f7cc8', eave=.35, more=both(win('n', .02, .22, .1, 2.2, '#5a5048', '#33302e', 2), patch('n', 0, .24, 2.35, 3.3, '#b03a4a', .2), patch('n', .24, .7, .0, 2.2, '#dfe0dc', .08), patch('n', .24, .5, .95, 1.05, '#4a78b0', .1), patch('n', .24, .5, .65, .75, '#c98a4a', .1), win('n', .52, .8, .9, 2.1, '#dfe1de', '#7f9088', 4), patch('n', .5, .8, 2.35, 3.2, '#2f4f94', .15), patch('n', .82, 1, .1, 3.2, '#a5423a', .12)))],
 'y559': [dict(H=[2.8], wall='#aaa296', fr='#e6e6e2', gl='#7f9a92', n=[None], e=[(2, 1.5, .9, 1.3)], w=[(2, 1.5, .9, 1.3)], s=[(3, 1.5, .9, 1.3)], kind='hip', rh=1.2, roof='#c08468', eave=.6, more=both(patch('n', .3, .66, .1, 2.7, '#6f4030', .07), patch('n', .4, .62, 2.3, 2.75, '#e0dfd9', .4), hole('n', .47, .56, 2.1, '#4a4f3c', .12), win('n', .06, .27, .9, 2.1, '#e6e6e2', '#8fa99f', 2), win('n', .72, .93, .8, 2.1, '#e6e6e2', '#8fa99f', 3), win('n', .33, .4, 1.1, 1.9, '#e6e6e2', '#5f7a72', 1)))],
 # 62.8~63.2km
 'y267': [dict(H=[8.2], wall='#8a5a44', fr='#3f4a44', gl='#4a5a54', n=[None], s=[None], e=[(8, 2.2, 4.6, 2.4, 'f')], w=[(8, 2.2, 4.6, 2.4, 'f')], kind='gable', rh=2., roof='#3f80c8', eave=.5, trim='#dfe1de', more=both(*(strips(k, [(j / 8 - .008, j / 8 + .008) for j in range(1, 8)], .0, 7.9, '#7a4c38', .45) for k in 'ew'), *(win('n', p, p + .06, 1.2, 5.6, '#5a3f34', '#4a5a54', 2) for p in (.1, .26, .68, .84)), hole('n', .42, .58, 2.6, '#33302e', .1)))],
 'y271': [dict(H=[3.] * 4, wall=['#b5b0aa', '#c9a58a'], fr='#dfe1de', gl='#5f7a84', n=[(3, 2.4, .9, 1.5)], s=[(3, 2.4, .7, 1.7)], e=[(3, 1.6, .9, 1.4)], w=[(3, 1.6, .9, 1.4)], roof='#4a5652', cop='#c9a58a', par=.8), box(-.3, .3, -.4, .2, 2.4, '#c9a58a', up=12., roof='#5f9f84')],
 'white628': [dict(H=[3.4, 3., 3., 3., 3., 3.], open='snew', wall='#dbe0e5', fr='#3f464c', gl='#4f6a80', n=[None, (8, 1.5, .7, 1.7)], s=[None, (8, 1.5, .7, 1.7)], e=[None, (4, 1.4, .8, 1.5)], w=[None], roof='#dfe1e0', cop='#cfd5da', par=1.1, more=pil(3.4, '#c5cad0', 7., (-.7, .7, -.7, .5), '#4a4f54')), box(-.15, .2, -.4, .3, 2.8, '#dbe0e5', up=18.4)],
 'y273': [dict(H=[3.], wall='#c07a48', fr='#dfe1de', gl='#5f7a80', n=[None], e=[(2, 1.5, .9, 1.4)], w=[(2, 1.5, .9, 1.4)], s=[(2, 1.5, .9, 1.4)], kind='hip', rh=1.2, roof='#5a5d5e', eave=.7, more=both(win('n', .38, .62, 1.3, 1.75, '#dfe1de', '#3f5a60', 3), win('n', .0, .13, .5, 2.6, '#4f7a6a', '#6f9088', 1))), dict(box=(-.35, .7, -.9, .1), up=3., H=[2.4], wall='#c07a48', fr='#dfe1de', gl='#5f7a80', **{**NO, 'n': [None]}, kind='gable', rh=1.5, roof='#4d3a34', eave=.5, trim='#4d3a34'),
          dict(box=(-1.3, 1.1, 1.3, 1.33), H=[1.3], wall='#c07a48', **NO, cop='#a86a40', roof='#a86a40', par=.05)],
 'y272': [dict(box=(-1, 1, -1, .75), H=[3., 2.7], wall=['#d9dad6', '#e4e4de'], fr='#8f9698', gl='#3f7480', n=[None], w=[None], e=[(2, 1.5, .9, 1.4)], s=[(3, 1.5, .9, 1.4)], kind='gable', rh=1.6, roof='#3f474c', eave=.6, trim='#4a3f38', more=both(ribs('w', '#cfcfc8', 9.), win('w', .1, .4, 3.7, 5.3, '#8f9698', '#5f9094', 2), win('w', .1, .9, .1, 2.4, '#8f9698', '#3f7480', 4), patch('w', -.02, 1.02, 2.5, 3.6, '#2a3f78', .35), win('n', .1, .5, .1, 2.4, '#8f9698', '#3f7480', 3), patch('n', 0, 1.02, 2.5, 3.6, '#2a3f78', .35), win('n', .2, .4, 3.8, 5.1, '#8f9698', '#5f9094', 2)))],
 'y274': [dict(H=[4.4], wall='#dcddd8', fr='#8f9698', gl='#4a5658', n=[None], s=[None], e=[None], w=[None], kind='gable', rh=2.2, roof='#5f7f8c', eave=.35, trim='#3f6fa8', more=both(ribs('n', '#c5c6c0', .6), patch('n', 0, 1, 2.5, 2.75, '#c9cac4', .12), patch('n', .03, .16, .05, 2.4, '#3a3632', .09), patch('n', .18, .29, .05, 2.4, '#35407c', .09), patch('n', .3, .35, .1, 2.4, '#94604c', .09), hole('n', .36, .44, 2.4, '#1d1e1f', .1), win('n', .47, .54, .1, 2.4, '#6a5044', '#4a5658', 2), patch('n', .55, .6, .1, 2.4, '#94604c', .09), win('n', .62, .95, .3, 2.4, '#8f9698', '#5a6668', 5), awnings('n', (0, .14, 3., 1.6, '#aeb6ba'), (.56, 1, 2.9, 2.6, '#6a5c50'))))],
 # 63.3~63.8km
 'y281': [dict(H=[3.7, 3.3, 3.3], wall=['#303338', '#9c9ea2'], line='#7d7f83', fr='#26282b', gl='#3a464e', s=[(7, 2.6, .2, 2.6, 'f'), (8, 1.8, .8, 1.6)], n=[None, (8, 1.4, .9, 1.4)], e=[None, (3, 1.6, .8, 1.6)], w=[None, (3, 1.6, .8, 1.6)], roof='#4a5256', cop='#303338', par=.8, more=both(win('n', .5, .56, .1, 2.6, '#1d1f21', '#1d1f21', 1), patch('n', .42, .66, 2.7, 3.7, '#3a3d42', 1.2), win('n', .7, .95, .2, 2.7, '#4a5054', '#aeb6b9', 4))), box(-.0, .3, -.5, .3, 1.4, '#dfe2e2', up=10.3), dict(box=(.35, .92, -.8, .8), up=10.5, H=[.7], wall='#4a5256', **NO, roof='#22303f', par=.03)],
 'y308': [dict(H=[3.7, 3.2, 3.2], wall=['#34373a', '#a9a8a6'], line='#8a8987', fr='#26282b', gl='#4a5a62', n=[(9, 3., .2, 2.6, 'f'), (11, 1.8, .8, 1.6)], s=[(9, 2., .8, 1.7), (11, 1.6, .8, 1.6)], w=[None], e=[None, (3, 1.6, .8, 1.6)], roof='#7d898f', cop='#8a8987', par=.6, more=both(win('w', .54, .86, .4, 2.7, '#c9ccca', '#aebcc0', 3), wins('w', (3.7, 6.9), [(.6, .68, 1.2, 1.9)], '#5d6265', '#26292b', 1), patch('w', 0, .4, 3.7, 10., '#77787a', .03)))],
 'y293': [dict(H=[3.3, 3.4], wall='#c3c6c8', fr='#26282a', gl='#2f3a40', n=[None], s=[(5, 3.4, .1, 2.7, 'f'), (5, 3.2, .2, 2.7, 'f')], e=[None, (2, 1.4, .9, 1.4)], w=[(2, 2., .1, 2.4, 'f'), None], roof='#e9ebea', cop='#b2b5b7', par=.7, more=both(win('n', .04, .2, 3.9, 5.5, '#26282a', '#2f3a40', 2), win('n', .25, .4, 3.9, 5.5, '#26282a', '#2f3a40', 2), win('n', .42, .57, 3.9, 5.5, '#26282a', '#2f3a40', 2), *(awnings('n', (p, p + .17, 5.95, .7, '#5fb0a8')) for p in (.03, .24, .41)), win('n', .7, .75, 4.4, 5.3), win('n', .9, .95, 4.4, 5.3), win('n', .6, .7, .1, 2.3, '#33383a', '#3f6a6c', 2), win('n', .8, .84, 1.2, 1.9), box and patch('n', .92, 1.08, 0, 2.6, '#b5b7b7', .5)))],
 'y296': [dict(H=[3.2, 3., 3., 3.], wall='#a5a3a2', line='#8f8d8c', fr='#dfe2e0', gl='#4f7f8c', n=[(7, 1.8, .8, 1.5)], s=[(7, 1.8, .8, 1.5)], e=[(1, 4., .7, 1.7)], w=[(1, 4., .7, 1.7)], kind='hip', rh=2., roof='#51637a', eave=1., trim='#4a4644'), box(.6, .98, -.7, .4, 3.6, '#aeb0b0', up=12.4, roof='#dfe2e2')],
 'y295': [dict(H=[3.2, 3.], wall='#a5a3a2', line='#8f8d8c', fr='#dfe2e0', gl='#3f5560', n=[(3, 1.6, .8, 1.5), (3, 2., .8, 1.4)], s=[(3, 1.8, .8, 1.5)], e=[(3, 1.6, .8, 1.5)], w=[(3, 1.6, .8, 1.5)], kind='hip', rh=2., roof='#51637a', eave=1.)],
 'y299': [dict(H=[3.4, 3.2, 3.2], wall='#a89d8c', fr='#33393d', gl='#3f6470', n=[(5, 1.9, .5, 2.1, 'f'), (5, 1.9, .7, 1.8), None], s=[(5, 1.5, .9, 1.4)], e=[(2, 1.6, .9, 1.4)], w=[(2, 1.8, .7, 1.8)], kind='hip', rh=1.6, roof='#3f474c', eave=.7, more=both(win('n', .08, .15, 7.4, 8.8, '#33393d', '#3f6470', 2), win('n', .22, .29, 7.4, 8.8, '#33393d', '#3f6470', 2), win('n', .66, .73, 7.4, 8.8, '#33393d', '#3f6470', 2), win('n', .82, .9, 7.4, 8.8, '#33393d', '#3f6470', 2))),
          dict(box=(-.22, .32, .55, 1.04), H=[3.4, 3.2, 3.4], wall='#a89d8c', fr='#33393d', gl='#3f6470', **{**NO, 'n': [(2, 1.9, .5, 2.1, 'f'), (2, 1.9, .7, 1.8), (1, 2.2, .7, 2.2, 'a')]}, kind='gable', rh=1.6, roof='#3f474c', eave=.5, trim='#e2e3e0'),
          dict(box=(-1.16, -.9, .2, .95), H=[11.8], wall='#55707c', **NO, cop='#33393d', roof='#55707c', par=.2, more=both(*(strips(k, [(j / 4 - .02, j / 4 + .02) for j in range(5)], .0, 11.8, '#26323a', .05) for k in 'nws'), *(patch(k, 0, 1, h, h + .1, '#26323a', .06) for k in 'nws' for h in (2.9, 5.9, 8.9)))), box(-1.12, -.62, -.6, 1.12, .1, '#cfcac0', up=6.6)],
 'y300': [dict(H=[3.4, 3.2, 3.2], wall='#d5cdb2', fr='#4a4644', gl='#4a5658', n=[(6, .95, .3, 2.3, 'g'), None, (7, .94, .8, 1.7, 'g')], s=[(4, 1.6, .9, 1.4)], e=[(2, 1.6, .9, 1.4)], w=[(2, 1.6, .9, 1.4)], roof='#c9ccca', cop='#5a4a40', par=.8, more=both(*(win('n', .03 + .19 * j, .2 + .19 * j, 3.9, 6., '#5a5450', '#33302e', 1) for j in range(5)), awnings('n', (.1, .95, 3.4, 1.4, '#c9a84a')), patch('n', -.02, 1.02, 9.6, 10.6, '#5a4a44', .2))), box(-.3, 1., -2.1, -1., 3.4, '#c9ccc4', roof='#3f7d5c', par=.3), box(-1., -.3, -1.7, -1., 3.0, '#c9ccc4', roof='#a9aca6', par=.3)],
 'y303': [dict(H=[3.4, 3.2, 3.2], wall=['#94503c', '#8f8a88'], fr='#26282a', gl='#33444e', n=[(4, 2.8, .2, 2.4, 'f'), (8, .94, .4, 2.4, 'g')], w=[(3, 2.4, .2, 2.4, 'f'), (6, .9, .4, 2.4, 'g')], s=[(3, 1.6, .9, 1.4)], e=[(3, 1.6, .9, 1.4)], roof='#a5a29a', cop='#8a7f7a', par=.4, over=.7, more=both(patch('n', 0, 1, 3.5, 4.3, '#e0dcd6', .3), awnings('n', (0, 1, 3.35, 1.3, '#b8424a')), awnings('w', (0, 1, 3.35, 1.3, '#b8424a')))), box(.4, 1.05, -.6, .9, 1.5, '#8f8a88', up=9.8, kind='mono', hi='e', rh=1.2, roof='#5f5a58', eave=.6)],
 'y304': [dict(H=[3.6], wall='#8a3236', fr='#26282a', gl='#3f4a4c', e=[None], w=[(4, 1.4, .9, 1.2)], n=[(1, 2., .9, 1.4)], s=[(1, 2., .9, 1.4)], kind='gable', rh=1.4, roof='#9c4a44', eave=.35, trim='#7a2c30', more=both(ribs('e', '#74282c', .5), ribs('n', '#74282c', .5), win('e', .14, .31, .1, 2.4, '#dfe1de', '#dfe4e4', 2), win('e', .42, .6, .1, 2.4, '#33383a', '#3f4a4c', 4), win('e', .7, .86, .1, 2.4, '#33383a', '#3f4a4c', 3)))],
 # 67.6~83km
 'w678a': [dict(H=[4.4], wall='#dfe2e2', fr='#2f3335', gl='#46545a', n=[(2, 1.2, 1.4, 1.1)], s=[(2, 1.2, 1.4, 1.1)], e=[(6, 1.4, 1.4, 1.1)], w=[(6, 1.4, 1.4, 1.1)], kind='mono', hi='s', rh=.9, roof='#e2e5e5', eave=.12, more=both(*(ribs(k, '#c5caca', 1.2) for k in 'snew'), patch('w', .1, .22, 2.6, 2.75, '#3f7fb4', .9)))],
 'w678b': [dict(H=[4.2], wall='#dfe2e2', fr='#2f3335', gl='#46545a', n=[(1, 1.6, 1.3, 1.2)], s=[(1, 1.6, 1.3, 1.2)], e=[(5, 1.4, 1.4, 1.1)], w=[(3, 1.6, 1.3, 1.2)], kind='mono', hi='w', rh=.7, roof='#e2e5e5', eave=.12, more=both(*(ribs(k, '#c5caca', 1.2) for k in 'snew'), hole('w', .62, .8, 3.3, '#e8e9e6', .1), patch('w', .58, .84, 3.35, 3.5, '#3f7fb4', 1.)))],
 'h710': [dict(H=[3.1, 3.1], wall='#38353a', fr='#d5d7d4', gl='#6f8c98', n=[(1, .8, 1.2, .8), (1, 1.6, 1.1, .8)], s=[(1, 3., .1, 2.3, 'f'), (1, 2., .9, 1.3)], w=[(3, 1.4, .8, 1.4), (3, 1.4, .8, 1.4)], e=[(2, .8, 1.2, .8), (2, .8, 1.2, .8)], kind='mono', hi='n', rh=1.1, roof='#3f4448', eave=.12, more=both(*(ribs(k, '#29272b', .45) for k in 'snew')))],
 # 75.3km 짙은 골판 박공집(2026-09 참고 자료): 길 쪽(w)에 어두운 유리문과 작은 창 줄, 남서쪽 끝벽의 두 모서리는 나무빛
 'h752': [dict(H=[5.1], wall='#322e2d', fr='#2a2726', gl='#3d464a', w=[(1, 6.4, .1, 2.3, 'f')], e=[(3, 1.4, 1.2, 1.2)], s=[None], n=[(2, 1.4, 1.2, 1.2)], kind='gable', rh=2.1, roof='#4a4f53', eave=.18, trim='#3c3735', more=both(*(ribs(k, '#262322', .4) for k in 'snew'), *(patch('s', p, q, -.2, 5., '#7d5439', .05) for p, q in ((0, .022), (.978, 1))), *(win('w', p, p + .05, 1.1, 1.8, '#d5d4cf', '#8d9290', 1) for p in (.06, .14, .8, .88)), patch('w', .2, .8, 2.45, 2.6, '#26221f', .5)))],
 'h753': [dict(H=[2.5], wall='#cbc5ae', fr='#d9dad6', gl='#46504e', n=[(1, .9, 1.1, .8)], s=[(1, .9, 1.1, .8)], w=[(3, 1.1, 1., 1.)], e=[(2, 1.1, 1., 1.)], kind='gable', rh=.55, roof='#6b5048', eave=.2, more=both(*(patch(k, 0, 1, p, p + .32, '#a98a86', .04) for k in 'snew' for p in (.2, 1.75))))],
 'h754a': [dict(H=[2.9, .24], open='snew', wall=['#8f9698', '#2f62b8'], **NO, roof='#2f62b8', cop='#2f62b8', par=.02, more=pil(2.9, '#8f9698', 5., (0, .01, -.6, -.59), r=.14)),
   box(-.55, .45, -.5, .6, 2.65, '#a8554e', fr='#dfe1de', gl='#5f7078', n=[None], more=both(ribs('n', '#96483f', .3), win('n', .62, .82, 1., 2., '#dfe1de', '#5f7078', 2), patch('n', .33, .46, .1, 2.1, '#8f423a', .1))), box(.55, .95, -.1, .5, 2.4, '#8a9aa8', n=[None], fr='#dfe1de', gl='#5f7078', more=both(win('n', .2, .45, .9, 1.9, '#dfe1de', '#5f8098', 2), patch('n', .6, .85, .1, 2., '#7a8a98', .1)))],
 'c764': [dict(H=[5.], wall='#dde1e3', fr='#33383a', gl='#3a4a50', n=[None], s=[(2, 1.4, 1., 1.2)], e=[(2, 1.6, 1., 1.3)], w=[(2, 1.6, 1., 1.3)], roof='#3a3f42', cop='#e6e8e8', par=.4, more=both(win('n', .14, .86, .15, 2.8, '#33383a', '#3a4a50', 8), patch('n', .1, .9, 2.95, 3.15, '#c5cacc', .5)))],
 'h772': [dict(H=[3.2], wall='#8a5a44', fr='#33302e', gl='#3f4a50', n=[None], e=[(3, 1.6, .9, 1.3)], w=[(3, 1.6, .9, 1.3)], s=[(2, 1.6, .9, 1.3)], kind='gable', rh=2.9, roof='#5a4a48', eave=.45, trim='#e2e2de', more=both(win('n', .28, .34, 1.3, 1.9, '#33302e', '#3f4a50', 1), win('n', .47, .53, 2.6, 3.2, '#33302e', '#3f4a50', 1), win('n', .44, .5, 1.3, 1.9, '#33302e', '#3f4a50', 1), lambda s, G, a, b, y, z, t: s.quad([G['n'].at(0, t, .03), G['n'].at(a, t, .03), G['n'].at(a / 2, t + 2.75, .03), G['n'].at(a / 2, t + 2.75, .03)], (0, 0, 1), *W_('#8a5a44'), step=4)))],
 'shed772': [dict(H=[2.5], open='snew', wall='#8a6a4a', **NO, kind='mono', hi='n', rh=.9, roof='#3a80b8', eave=.5, more=pil(2.5, '#5d3a34', 6., (-.85, .5, -.8, .1), '#8a6a4a', r=.16))],
 'h774': [dict(H=[3.1, 2.9], wall='#6f564a', fr='#3a322e', gl='#4a5a5c', n=[(3, 2.6, .2, 2.2, 'f'), (3, 2.6, .2, 2.1, 'B')], e=[(2, 1.8, .9, 1.4)], w=[(2, 1.8, .9, 1.4)], s=[(3, 1.6, .9, 1.4)], bal='#4a3a34', bars='#3a302c', kind='hip', rh=1.9, roof='#c87868', eave=1.1)],
 'x792': [dict(H=[2.7], wall='#b89a3c', fr='#e6e8e6', gl='#5f7078', n=[None], e=[(1, .8, 1.2, 1.)], w=[(1, .8, 1.2, 1.)], s=[(2, 1.4, .9, 1.2)], roof='#2f3133', cop='#2b2c2e', par=.12, over=.2, more=both(corners('#2b2c2e'), ribs('n', '#a88c34', .3), win('n', .5, .68, .8, 2., '#e6e8e6', '#5f7078', 2), win('n', .84, .92, 1.2, 1.9, '#e6e8e6', '#5f7078', 1)))],
 'x820': [dict(H=[2.6], wall='#8fcdb8', fr='#dfe5e2', gl='#4f6a68', n=[None], e=[None], w=[None], s=[None], roof='#a8f0c8', cop='#8fcdb8', par=.05, more=both(ribs('n', '#7dbca6', .35), win('n', .12, .4, .9, 2., '#dfe5e2', '#4f6a68', 2), win('n', .6, .88, .9, 2., '#dfe5e2', '#4f6a68', 2)))],
 'blue820': [dict(H=[2.5], wall='#3f8cc8', **NO, roof='#3f8cc8', cop='#5a5048', par=.03, more=both(ribs('n', '#2f74ac', .55), ribs('s', '#2f74ac', 1.1)))],
 'b814': [dict(H=[4.6], wall='#c08a5e', fr='#d9dbd8', gl='#4a5a62', n=[None], s=[(4, 1.8, 1.2, 1.5)], e=[(3, 1.8, 1.2, 1.5)], w=[(3, 1.8, 1.2, 1.5)], kind='ridge', rh=2., roof='#44525a', eave=.4),
   box(-.85, .9, 1., 1.95, 3.6, '#c08a5e', fr='#d9dbd8', gl='#4a5a62', n=[(3, 2.4, .6, 2.2, 'f')], w=[(1, 2.4, .6, 2.2, 'f')], roof='#dcdcd6', cop='#e4e4de', par=.25)],
 # 82.30km 왼쪽: 1층은 누런 벽돌, 2층은 잿빛 돌벽에 난간 달린 큰 창, 붉은 갈색 박공지붕. e 가 길 쪽 앞면, n 이 세로로 긴 창이 난 크림색 옆면(2025년 4월 참고 자료)
 'h823': [dict(H=[3.1, 2.8], wall=['#ad8c5a', '#9a927e'], fr='#e2e2dc', gl='#33465c', n=[None], s=[None], e=[None], w=[(3, 1.6, .9, 1.2)], kind='gable', rh=1.9, roof='#64372f', eave=.45, trim='#e0dccf', more=both(
   win('e', .07, .25, 3.35, 5.1, '#e2e2dc', '#33465c', 2), win('e', .35, .59, 3.35, 5.1, '#e2e2dc', '#33465c', 3), win('e', .73, .92, 4., 5.1, '#e2e2dc', '#33465c', 2), patch('e', 0, 1, 3.0, 3.16, '#6c675e', .5), bars('e', .46, 1.05, '#8d9296', .14, 3.16),
   patch('e', .17, .29, .75, 1.95, '#b9bdb8', .05), patch('e', .7, .82, .75, 1.95, '#b9bdb8', .05), patch('e', .4, .6, 0., .75, '#d8dbd8', .5),
   cap823, win('n', .42, .54, 1.3, 5.5, '#4a4f50', '#2f3a40', 1), win('n', .2, .3, .9, 1.7, '#e2e2dc', '#33465c', 1), win('n', .22, .32, 3.9, 4.7, '#e2e2dc', '#33465c', 1), win('n', .68, .76, 4., 4.6, '#e2e2dc', '#33465c', 1), win('n', .44, .52, 6.1, 6.7, '#4a4f50', '#2f3a40', 1)))],
 # 98.78km 솔밭 뜰 안의 낮은 벽돌집: 처마가 넓은 짙은 지붕, 흰 창틀(2026-10 참고 자료)
 'h9878': [dict(H=[2.7], wall='#8a5a44', fr='#e2e4e1', gl='#4a5c64', w=[(3, 2.2, .5, 1.8, 'f')], s=[(2, 1.7, .7, 1.5)], n=[None], e=[(2, 1.4, .9, 1.2)], kind='hip', rh=1.15, roof='#4b4e52', eave=.75), box(-1., .3, 1., 1.3, 2.3, '#cbc7bd', kind='mono', hi='s', rh=.35, roof='#54585c', eave=.5)],
 # 113.04km 살구색 두 채: 한쪽으로 기운 지붕의 3층과 셔터가 달린 2층(2026-10 참고 자료)
 'h113a': [dict(H=[3.5, 3.2, 3.2], wall='#d9ae78', fr='#46504c', gl='#3b4a4a', s=[None], n=[None, (2, 1.4, .9, 1.3), (2, 1.4, .9, 1.3)], e=[None, (3, 1.4, .9, 1.3), (3, 1.4, .9, 1.3)], w=[(2, 1.4, 1.2, 1.2), (3, 1.4, .9, 1.3), (3, 1.4, .9, 1.3)], kind='mono', hi='w', rh=.35, roof='#5b5248', eave=.25,
   more=both(win('s', .28, .76, 1.2, 2.4, '#46504c', '#3b4a4a', 4), win('s', .58, .9, 4.3, 5.6, '#46504c', '#5d6a66', 2), win('s', .7, .91, 6.7, 8.9, '#46504c', '#4d6560', 2), win('s', .09, .23, 1.3, 6.5, '#3a3230', '#2c3639', 1), win('s', .09, .23, 7.0, 9.1, '#c7b79c', '#a3a79c', 1)))],
 'h113b': [dict(H=[3.1, 3.], wall='#d9ae78', fr='#46504c', gl='#3b4a4a', s=[None], n=[(1, 1.4, .9, 1.3), (1, 1.4, .9, 1.3)], e=[(2, 1.4, .9, 1.3)], w=[None, (2, 1.4, .9, 1.3)], roof='#9ea0a0', cop='#a58a62', par=.35, more=both(patch('s', .3, .88, .1, 2.6, '#b39363', .04), *(patch('s', .3, .88, .1 + .28 * j, .14 + .28 * j, '#94784e', .07) for j in range(10)), win('s', .42, .92, 3.9, 5., '#46504c', '#b9a24c', 3)))],
 # 124.77km 떨기 비탈 위의 짙은 집: 붉은 갈색 박공지붕(2015 참고 자료)
 'h1247': [dict(H=[2.9], wall='#38433d', fr='#c9ccc8', gl='#5d6c70', e=[(4, 1.3, 1., 1.1)], s=[(2, 1.3, 1., 1.1)], n=[(2, 1.3, 1., 1.1)], w=[(3, 1.3, 1., 1.1)], kind='gable', rh=1.7, roof='#6a3f37', eave=.45, trim='#8c4438', more=both(*(ribs(k, '#2d3631', .4) for k in 'snew'), *(patch(k, 0, 1, -.35, .22, '#c9c8c0', .05) for k in 'snew')))],
 'shed115': [box(-.84, .84, -.88, .86, 1.5, '#6c8cad', kind='mono', hi='w', rh=.35, roof='#7d97ad', eave=.3, more=both(*(ribs(k, '#58789a', .4) for k in 'snew'), hole('e', .55, .72, 1.35, '#39434a', .06)))],
}
Y.pop('y53barn')
def deck823(s, w, l, F, y, y0):
    """82.30km 집 왼쪽에 붙은 철골 이층: 붉은 판지붕, 난간 두른 2층 마루, 파란 천을 두른 아래층, 길 쪽 끝의 파란 지붕 나무 헛간. s 가 길 쪽 끝, e 가 마당 쪽"""
    a, b = w / 2, l / 2; ST = '#7f868a'; t = y + 5.7
    s.box((-a - .3, t, -b - .3), (a + .3, t + .14, b), S, M('#8a4a42'), step=3); [s.box((x - .06, t - .18, -b - .2), (x + .06, t, b), S, M(ST), step=5) for x in (-a + .1, 0, a - .1)]; [s.box((-a, t - .16, d - .05), (a, t, d + .05), S, M(ST), step=5) for d in (-b + .1, -b * .33, b * .33, b - .1)]
    [post(s, x, d, y0, t, .14, ST) for x in (-a + .1, a - .1) for d in (-b + .1, -b * .33, b * .33, b - .1)]
    s.box((-a, y + 2.75, -b * .5), (a, y + 2.95, b), S, M('#8c8a84'), step=3)
    for (p, q) in (((-a + .1, -b * .5), (a - .1, -b * .5)), ((-a + .1, -b * .5), (-a + .1, b)), ((a - .1, -b * .5), (a - .1, b))):
        [s.bar((p[0], y + 2.95 + h, p[1]), (q[0], y + 2.95 + h, q[1]), .05, .05, S, M('#5f666a')) for h in (.45, 1.05)]
        n = round(math.hypot(q[0] - p[0], q[1] - p[1]) / (.3 if s.fine else 1.5)); [s.bar((p[0] + (q[0] - p[0]) * j / n, y + 2.95, p[1] + (q[1] - p[1]) * j / n), (p[0] + (q[0] - p[0]) * j / n, y + 4., p[1] + (q[1] - p[1]) * j / n), .025, .025, S, M('#5f666a')) for j in range(n + 1)]
    s.box((-a - .02, y0, -b * .45), (-a + .06, y + 4.1, b * .7), S, M('#2d4f8c'), step=2); s.box((-a + .1, y0, b * .35), (a - .4, y + 2.75, b), S, M('#4a4c4c'), step=3)
    x0, x1, d0, d1 = -a + .5, a - 3.2, -b + .4, -b * .42; s.box((x0, y0, d0), (x1, y + 1.9, d1), S, M('#a8813f'), step=2)
    s.quad([(x0 - .3, y + 1.95, d0 - .3), (x1 + .3, y + 1.95, d0 - .3), (x1 + .3, y + 2.6, d1 + .2), (x0 - .3, y + 2.6, d1 + .2)], (0, 1, -.2), S, M('#3568a8'), step=2); s.quad([(x0 - .3, y + 1.9, d0 - .3), (x1 + .3, y + 1.9, d0 - .3), (x1 + .3, y + 2.55, d1 + .2), (x0 - .3, y + 2.55, d1 + .2)], (0, -1, .2), S, M('#2c4a70'), step=2)
SHED115 = build(Y.pop('shed115'))
SPECIAL = {'stack769': stack769, 'deck823': deck823, 'barn120': barn120, 'rack115': rack115, 'low115': low115, 'h9878': (lambda *a, q=build(Y.pop('h9878')): (q(*a), eave98(*a))), 'b814': (lambda *a, q=build(Y.pop('b814')): (q(*a), tower814(*a))), 'boardfence': (lambda s, w, l, F, y, y0: boardfence(s, sides(s, w / 2, l / 2), w, l, y, y0, y + 1.1)), 'ring738': ring738, **{k: build(v) for k, v in Y.items()}}
