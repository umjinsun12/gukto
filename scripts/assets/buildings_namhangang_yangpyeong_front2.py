"""남한강 31.3~50km 길가 집의 앞면. 표(namhangang-hoehyeon, gaegun, hajapo, ipo .txt)의 X 줄에서 벽 칸이 아래 이름인 줄이 부른다.
층수, 벽 색, 창, 지붕 꼴은 2026년 8~9월 참고 자료에서 본 면을 따르고, 바닥꼴과 지붕 색은 참고 자료. 높이는 층수로 셈한 어림이고 참고 자료에 안 찍힌 면의 창도 어림이다. 간판, 상호는 넣지 않는다.
집 하나는 덩이의 목록이다. 덩이: box 는 폭과 길이를 -1~1 로 본 (x0, x1, d0, d1), 나머지는 앞줄 파일의 dress 와 같다"""
import math, random
import buildings_namhangang_yangpyeong_front as F1
from buildings_namhangang_yangpyeong_front import P_, W_, dim, pane, disc, dress, sides, out, Face, S, M, peak, hip, ridge, sun, post, prism

F1.BRICK.update({'#a06a48': 'redbrick', '#c07a5c': 'redbrick', '#8f6a55': 'redbrick', '#6f5a50': 'redbrick', '#94503c': 'redbrick', '#b58a52': 'buff', '#c9a26a': 'buff', '#b08c62': 'buff'})
class Off:
    """가운데가 (x, d) 로 비켜 있는 덩이의 네 면"""
    def __init__(o, s, x0, x1, d0, d1):
        a, b, x, d = (x1 - x0) / 2, (d1 - d0) / 2, (x0 + x1) / 2, (d0 + d1) / 2; o.a, o.b = a, b; f = sides(s, a, b)
        o.f = {k: Face(s, tuple(p + q for p, q in zip(F.at(0, 0, 0), (x, 0, d))), F.u, F.n) for k, F in f.items()}
def mono(s, x0, x1, d0, d1, t, rh, hi, roof, wall, o):
    """한쪽으로 기운 지붕. hi 는 높은 쪽 면"""
    q = {'n': lambda x, d: (d - d0) / (d1 - d0), 's': lambda x, d: (d1 - d) / (d1 - d0), 'e': lambda x, d: (x - x0) / (x1 - x0), 'w': lambda x, d: (x1 - x) / (x1 - x0)}[hi]
    C = [(x0, d0), (x1, d0), (x1, d1), (x0, d1)]; c = ((x0 + x1) / 2, (d0 + d1) / 2); E = [(x + (o if x > c[0] else -o), d + (o if d > c[1] else -o)) for x, d in C]; h = lambda p, k=0: (p[0], t + rh * q(*p) + k, p[1])
    for i in range(4): p, r = C[i], C[(i + 1) % 4]; s.quad([(p[0], t, p[1]), (r[0], t, r[1]), h(r), h(p)], (p[0] + r[0] - 2 * c[0], 0, p[1] + r[1] - 2 * c[1]), *W_(wall), step=3)
    s.quad([h(p, .18) for p in E], (0, 1, 0), S, M(roof), step=3); s.quad([h(p) for p in E], (0, -1, 0), S, M('#6f716f'), step=4)
    for i in range(4): p, r = E[i], E[(i + 1) % 4]; s.quad([h(p), h(r), h(r, .18), h(p, .18)], (p[0] + r[0] - 2 * c[0], 0, p[1] + r[1] - 2 * c[1]), S, dim(roof, .8), flat=True)
def flat(s, x0, x1, d0, d1, t, v):
    c, p, o = v.get('cop', '#a9a8a2'), v.get('par', .5), v.get('over', .1); k = .2
    s.quad([(x0, t + .06, d0), (x1, t + .06, d0), (x1, t + .06, d1), (x0, t + .06, d1)], (0, 1, 0), S, M(v.get('roof', '#8f8d86')), step=3)
    for a, b in (((x0 - o, d0 - o), (x1 + o, d0 + k)), ((x0 - o, d1 - k), (x1 + o, d1 + o)), ((x0 - o, d0 + k), (x0 + k, d1 - k)), ((x1 - k, d0 + k), (x1 + o, d1 - k))): s.box((a[0], t - .12, a[1]), (b[0], t + p, b[1]), *W_(c), step=4)
    if v.get('rail') and s.lod < 2: C = [(x0, d0), (x1, d0), (x1, d1), (x0, d1)]; [s.bar((p[0], t + p_ + v.get('par', .5), p[1]), (q[0], t + p_ + v.get('par', .5), q[1]), .05, .05, S, M('#9aa09f')) for p, q in zip(C, C[1:] + C[:1]) for p_ in (.35, .7)]
def build(V):
    def f(s, w, l, _, y, y0):
        for v in V:
            x0, x1, d0, d1 = (r * k / 2 for r, k in zip(v.get('box', (-1, 1, -1, 1)), (w, w, l, l))); b = y + v.get('up', 0); H = v['H']; t = b + sum(H); G = Off(s, x0, x1, d0, d1); z = b if v.get('up') else y0; c = v['wall'][-1] if isinstance(v['wall'], (list, tuple)) else v['wall']
            for k, L in (('s', x1 - x0), ('n', x1 - x0), ('e', d1 - d0), ('w', d1 - d0)): dress(G.f[k], L, b, z, v, k)
            kind, rh, R, o = v.get('kind', 'flat'), v.get('rh', 1.4), v.get('roof', '#8f8d86'), v.get('eave', .55); mid = (x0 + x1) / 2
            if kind == 'gable':
                peak(s, x0, mid, x1, d0, d1, t, t + rh, t, P_(c), R, R, o)
                if s.lod < 2: [s.bar((x, t - .1 - (rh * o / (mid - x0)), d), (mid, t + rh - .1, d), .1, .22, S, M(v.get('trim', '#c9cbc7'))) for x in (x0 - o, x1 + o) for d in (d0 - o, d1 + o)]
            elif kind == 'ridge': ridge(s, x0, x1, d0, d1, t, rh, R, P_(c), R, o)
            elif kind == 'hip': hip(s, x0, x1, d0, d1, t, rh, R, o, 1., rib=False)
            elif kind == 'mono': mono(s, x0, x1, d0, d1, t, rh, v['hi'], R, c, o)
            else: flat(s, x0, x1, d0, d1, t, v)
            'sun' in v and sun(s, x0 + .5, x1 - .5, d0 + .5, d1 - .5, t + .45, t + v['sun'])
            'more' in v and v['more'](s, G.f, 2 * G.a, 2 * G.b, b, z, t)
    return f
# 덧붙이는 것. 인자: 면, x 폭, d 길이, 바닥, 밑, 벽 위
def stonewall(green, seed):
    """39.14km 길 옆 돌벽: 위는 가로줄 맞춘 블록, 아래는 돌무늬를 찍은 판, 그 위로 늘어진 담쟁이. green(u, L) 은 그 자리를 잎이 덮은 만큼(0~1)"""
    def f(s, G, a, b, y, z, t):
        F = G['w']; L = b; R = random.Random(seed); m = t - 1.35; J = dim('#6d695f', .8)
        F.rect(0, L, z, m, 'concrete', P_('#a39c88'), .085, step=3); F.rect(0, L, m, t, 'concrete', P_('#aaa596'), .085, step=3); F.slab(0, L, m - .06, m + .06, 0, .12, 'concrete', P_('#a8a394'))
        line = lambda u, v, p, q, w=.022: (lambda dx, dy: F.s.quad([F.at(u - dy, v + dx, .1), F.at(p - dy, q + dx, .1), F.at(p + dy, q - dx, .1), F.at(u + dy, v - dx, .1)], (F.n[0], 0, F.n[1]), S, J, flat=True))(*(w / 2 * k / max(.01, math.hypot(p - u, q - v)) for k in (p - u, q - v)))
        if s.fine and s.lod < 2:
            for i in range(4):
                v = m + .32 * (i + 1); i < 3 and line(0, v, L, v); [line(u, v - .32, u, v) for u in (.62 * j + .31 * (i % 2) for j in range(1, int(L / .62)))]
            n = round(L / 1.5)
            for j in range(n):
                u0, w = L * j / n, L / n; line(u0, z, u0, m); lo = max(z, m - 2.6)
                for v in (lo + (m - lo) * k / 4 for k in range(5)):
                    p = [(u0, v + R.uniform(-.1, .1)), (u0 + w * R.uniform(.3, .45), v + R.uniform(-.22, .22)), (u0 + w * R.uniform(.6, .75), v + R.uniform(-.22, .22)), (u0 + w, v + R.uniform(-.1, .1))]; p = [(x, min(m - .02, q)) for x, q in p]
                    [line(*c, *d) for c, d in zip(p, p[1:])]; c = R.choice(p[1:3]); line(*c, c[0] + R.uniform(-.2, .2), min(m, c[1] + .62))
        C = ['#4a6b34', '#3d5a2c', '#5a7d3c', '#34502a', '#46662f']; d = .25; near = s.fine and s.lod == 0; w = 0.
        for j in range(int(L / d)):
            u = d * (j + .5); g = green(u, L); w = .7 * w + .3 * R.uniform(-.5, .5); h = min(t - z, (t + .1 - z) * g * (1 + w) + R.uniform(0, .12))
            if g > .25: F.rect(u - d * .52, u + d * .52, t - h + .12, t + .05, S, dim('#33502a', .7), .13, flat=True)
            if s.lod > 1: continue
            for _ in range(int((4 + 40 * g) if near else 2 + 5 * g)):
                x, r = u + R.uniform(-.3, .3), R.uniform(.055, .115) * (1 if near else 2.2); v = t + .14 - (R.random() if g > .25 else abs(R.gauss(0, .5))) * max(.25, h + .15); v = max(z + .05, v); k = .15 + R.uniform(0, .1); q, c, e = R.uniform(-.05, .05), *(r * f_(R.uniform(-.7, .7)) for f_ in (math.cos, math.sin))
                s.quad([F.at(x - c, v - e, k + q), F.at(x + e * .8, v - c * 1.25, k - .03), F.at(x + c, v + e, k - q), F.at(x - e * .5, v + c * .8, k + .04)], (F.n[0], 0, F.n[1]), S, M(R.choice(C)), flat=True)
    return f
def railing(k, h, c='#33363a', d=1.1, slab='#c9c8c2'):
    def f(s, G, a, b, y, z, t):
        F = G[k]; L = a if k in 'sn' else b; F.slab(-.2, L + .2, y + h - .22, y + h, 0, d, *W_(slab)); [F.slab(-.15, L + .15, y + h + q, y + h + q + .05, d - .08, d, S, M(c)) for q in (.15, .95)]
        if s.lod < 2: n = round(L / (.16 if s.fine and s.lod == 0 else 1.5)); [F.slab(L * j / n - .012, L * j / n + .012, y + h, y + h + .95, d - .06, d - .03, S, M(c), skip='tb') for j in range(n + 1)]
    return f
def hole(k, a0, a1, h, c='#2d2f30', d=.03, h0=0.):
    """어두운 드나드는 칸. a0, a1 은 왼쪽에서부터의 비율"""
    return lambda s, G, a, b, y, z, t: G[k].rect((a if k in 'sn' else b) * a0, (a if k in 'sn' else b) * a1, y + h0, y + h, S, M(c), d, flat=True)
def patch(k, a0, a1, h0, h1, c, d=.05): return lambda s, G, a, b, y, z, t: G[k].slab((a if k in 'sn' else b) * a0, (a if k in 'sn' else b) * a1, y + h0, y + h1, 0, d, *W_(c))
def win(k, a0, a1, h0, h1, fr='#c9cbc8', gl='#3f5a58', n=2): return lambda s, G, a, b, y, z, t: pane(out(G[k], .06), (a if k in 'sn' else b) * a0, (a if k in 'sn' else b) * a1, y + h0, y + h1, fr, gl, n, False)
def terrace(s, G, a, b, y, z, t):
    """지붕 없이 기둥과 굵은 테두리 보만 두른 3층 테라스. t: 그 바닥"""
    x0, x1, d0, d1 = -a / 2, a / 2, 15 * .287, 15.; m = (d0 + d1) / 2; h = 3.2; c = W_('#ebe2d0'); k = .38
    for x in (x0, x1 - k):
        for d in (d0, m - k / 2, d1 - k): s.box((x, t, d), (x + k, t + h - .9, d + k), *c, step=3)
        s.box((x, t + h - .9, d0), (x + k, t + h + .3, d1), *c, step=2)
    for d in (m - k / 2, d1 - k): s.box((x0 + k, t + h - .9, d), (x1 - k, t + h + .3, d + k), *c, step=2)
    s.box((-k / 2, t + h - .8, d0), (k / 2, t + h, d1 - k), *c, step=3)
    if s.lod < 2:
        for q in (.55, 1.05): [s.bar(p, r, .05, .05, S, M('#33383a')) for p, r in (((x1 - .1, t + q, d0), (x1 - .1, t + q, d1)), ((x0 + .1, t + q, d0), (x0 + .1, t + q, d1)), ((x0, t + q, d1 - .1), (x1, t + q, d1 - .1)))]
def both(*q): return lambda *a: [f(*a) for f in q]
def corners(c): return lambda s, G, a, b, y, z, t: s.lod < 2 and [G[k].slab(x, x + .16, y + .2, t, 0, .06, S, M(c)) for k, L in (('s', a), ('n', a), ('e', b), ('w', b)) for x in (0, L - .16)]
def wood(k):
    """31.88km 관리소: 노란 앞벽 위의 긴 검은 처마와 가로로 긴 창"""
    def f(s, G, a, b, y, z, t): F = G[k]; F.slab(-.3, b + .3, t - .5, t + .15, 0, 1.6, S, M('#4a4542')); [pane(out(F, .03), b * p, b * q, y + 1.1, y + 2.2, '#2f3132', '#2d3a3a', 3, False) for p, q in ((.08, .3), (.4, .62), (.72, .92))]
    return f
def butterfly(s, G, a, b, y, z, t):
    """39.15km 짙은 나무 집: 왼쪽 넷째 자리에서 솟은 박공이 가운데에서 낮아졌다가 오른쪽 끝으로 다시 높아진다. 돌 굴뚝. 길 쪽 면(n)에서 보아 왼쪽부터"""
    A, B = G['n'], G['s']; o = .8; K = [(-1.2, .3), (a * .25, 2.3), (a * .52, 1.2), (a + 1.4, 3.1)]; R = '#3a3432'; W = P_('#4a332a')
    bk = lambda u, h, k: A.at(u, t + h, k)
    for (u, p), (v, q) in zip(K, K[1:]):
        P = [bk(u, p, o), bk(v, q, o), bk(v, q, -b - o), bk(u, p, -b - o)]; s.quad(P, (0, 1, 0), S, M(R), step=2); s.quad([(x, h - .32, d) for x, h, d in P], (0, -1, 0), S, M('#4a3a32'), step=3)
        for k in (o, -b - o): s.quad([bk(u, p, k), bk(v, q, k), bk(v, q - .32, k), bk(u, p - .32, k)], tuple(c * (1 if k > 0 else -1) for c in (A.n[0], 0, A.n[1])), S, M('#33291f'), flat=True)
        u, v = max(0, u), min(a, v); e = lambda x: next(p0 + (q0 - p0) * (x - u0) / (v0 - u0) for (u0, p0), (v0, q0) in zip(K, K[1:]) if u0 <= x <= v0)
        for k in (0, -b): s.quad([bk(u, 0, k), bk(v, 0, k), bk(v, e(v) - .1, k), bk(u, e(u) - .1, k)], tuple(c * (1 if k == 0 else -1) for c in (A.n[0], 0, A.n[1])), 'plaster', W, step=3)
    A.slab(a * .21, a * .31, z, t + 2.1, 0, .35, 'concrete', P_('#a08c7c')); [pane(out(A, .03), p, q, y + h0, y + h1, '#c9c6bd', '#4a5a5a', 2) for p, q, h0, h1 in ((a * .11, a * .17, 1.1, 2.2), (a * .37, a * .47, 1.2, 2.4), (a * .75, a * .83, 1.3, 3.1))]
    x = a + .0; s.quad([bk(a, 0, 0), bk(a, 0, -b), bk(a, 2.6, -b), bk(a, 2.6, 0)], (A.u[0], 0, A.u[1]), 'plaster', W, step=3)
def pump(s, G, a, b, y, z, t):
    """38.8km 펌프장: 밤색 골판과 청록 골판이 번갈아 서고, 층마다 작은 창, 오른쪽 끝에 문과 처마"""
    for k, L in (('n', a), ('e', b), ('w', b), ('s', a)):
        F = G[k]; n = max(3, round(L / 2.)); [F.rect(L * j / n, L * (j + 1) / n, y, t - .1, S, M('#4a9a8c' if j % 2 else '#5d3f3a'), .03, step=3) for j in range(n)]
        if s.fine and s.lod < 2: m = round(L / .4); [F.slab(L * j / m - .02, L * j / m + .02, y, t - .1, .03, .06, S, M('#4a4a48')) for j in range(1, m)]
        for j in range(1, n, 2):
            c = L * (j + .5) / n
            if k == 'n' and j >= n - 2: continue
            [pane(out(F, .05), c - .85, c + .85, y + h, y + h + .95, '#2f3334', '#26302f', 2, False) for h in (.9, 3.9)]
    F = G['n']; F.slab(a * .74, a * .98, y + 3.0, y + 3.3, 0, 1.6, S, M('#6d7273')); F.rect(a * .8, a * .92, y, y + 2.4, S, M('#5c6365'), .07, flat=True)
def drum(k, u, r, h, c, roof):
    """둥근 탑과 고깔 지붕"""
    def f(s, G, a, b, y, z, t):
        L = a if k in 'sn' else b; q = G[k].at(L * u, 0, r * .35); n = 18 if s.fine else 9; A = [(q[0] + r * math.cos(math.tau * j / n), q[2] + r * math.sin(math.tau * j / n)) for j in range(n)]; prism(s, A, z, y + h, c, roof); T = (q[0], y + h + 1.7, q[2])
        for p, e in zip(A, A[1:] + A[:1]): g = lambda v: (q[0] + (v[0] - q[0]) * 1.2, y + h - .05, q[2] + (v[1] - q[2]) * 1.2); s.quad([g(p), g(e), T, T], (p[0] + e[0] - 2 * q[0], 2, p[1] + e[1] - 2 * q[2]), S, M(roof), step=2)
    return f
def atrium(s, G, a, b, y, z, t):
    """37.07km 붉은 벽돌 집의 남쪽 끝에 기대선 유리방"""
    F = G['s']; L = a * .5; o = a * .4; f = lambda u, h, k: F.at(o + u, y + h, k); W = M('#3a3f42'); g = dim('#6d8f95', .8)
    for u in (0, L): s.quad([f(u, 0, 0), f(u, 0, 3.4), f(u, 1.6, 3.4), f(u, 5.4, 0)], (F.u[0] * (1 if u else -1), 0, F.u[1] * (1 if u else -1)), S, g, flat=True)
    s.quad([f(0, 0, 3.4), f(L, 0, 3.4), f(L, 1.6, 3.4), f(0, 1.6, 3.4)], (F.n[0], 0, F.n[1]), S, g, flat=True); s.quad([f(0, 1.6, 3.4), f(L, 1.6, 3.4), f(L, 5.4, 0), f(0, 5.4, 0)], (F.n[0], 1, F.n[1]), S, g, flat=True)
    [s.bar(f(L * j / 5, 1.6, 3.43), f(L * j / 5, 5.45, 0), .08, .08, S, W) for j in range(6)]; [s.bar(f(L * j / 5, 0, 3.43), f(L * j / 5, 1.6, 3.43), .08, .08, S, W) for j in range(6)]; [s.bar(f(0, h, k), f(L, h, k), .08, .08, S, W) for h, k in ((1.6, 3.43), (3.5, 1.7), (5.45, .03))]
def greenroom(s, G, a, b, y, z, t):
    """37.88km 위층의 유리방: 풀빛 틀, 바깥 계단"""
    for k, L in (('s', a), ('w', b)): F = out(G[k], .04); F.rect(0, L, y + 3.1, t - .15, S, dim('#4a7a74'), .0, flat=True); n = round(L / 1.3); [F.slab(L * j / n - .05, L * j / n + .05, y + 3.0, t, 0, .06, S, M('#7d8a86')) for j in range(n + 1)]; F.slab(0, L, y + 4.0, y + 4.08, 0, .06, S, M('#7d8a86')); F.slab(-.1, L + .1, t - .12, t + .25, 0, .2, S, M('#2f8f78')); F.slab(-.2, L + .2, y + 2.6, y + 2.95, 0, .25, *W_('#c5c4be'))
    F = G['s']; m = 9; [F.slab(-1.6 + .0, -.1, y + 2.8 * (j + 1) / m - .3, y + 2.8 * (j + 1) / m, .1 + (m - j) * .32, .42 + (m - j) * .32, 'concrete', P_('#a39f95')) for j in range(m)]
def lattice(s, G, a, b, y, z, t):
    """38.11km 흰 건물의 남쪽 박공: 위쪽 절반을 채운 격자 유리"""
    F = G['s']; rh = 3.4; P = lambda u, h: F.at(u, h, .06); e = .7; lo = t - 1.6; g = lambda u: t + rh * (1 - abs(u - a / 2) / (a / 2)) - .55
    q = [P(e, lo), P(a - e, lo), P(a - e, g(a - e)), P(a / 2, g(a / 2)), P(e, g(e))]; N = (F.n[0], 0, F.n[1]); s.quad([q[0], q[1], q[2], q[4]], N, S, dim('#8a7f78', .6), flat=True); s.quad([q[4], q[2], q[3], q[3]], N, S, dim('#8a7f78', .6), flat=True)
    if s.lod < 2: [F.slab(u - .05, u + .05, lo, g(u), .05, .1, S, M('#d5d6d2'), skip='tb') for u in [e + (a - 2 * e) * j / 6 for j in range(7)]]; [F.slab(max(e, a / 2 - (t + rh - .55 - h) * a / 2 / rh), min(a - e, a / 2 + (t + rh - .55 - h) * a / 2 / rh), h - .05, h + .05, .05, .1, S, M('#d5d6d2')) for h in (lo, lo + 1.1, lo + 2.2, lo + 3.2)]
W2 = (3, 1.4, .95, 1.3)
Q = {
 'park1': [dict(H=[3.], wall='#c08f34', w=[None], e=[(3, 1.2, 1., 1.1)], roof='#5d6063', cop='#4a4542', par=.25, more=wood('w'))],
 'tan2': [dict(H=[3., 2.9], wall='#b59a76', line='#c9c6bc', fr='#d5d6d2', gl='#4b6f6a', w=[(3, 2.4, .4, 2.1), (3, 2.2, .8, 1.5)], s=[(2, 1.4, .9, 1.3)], n=[(2, 1.4, .9, 1.3)], e=[W2], roof='#b9b6ac', cop='#cfcdc6', par=.5, rail=1, more=both(railing('w', 3., '#c9cbc8'), patch('w', .02, .98, 5.4, 5.9, '#b8713a', .12)))],
 'white2': [dict(H=[3.1, 2.9], wall=['#e6e5df', '#ad9075'], fr='#d5d6d2', gl='#4b776f', w=[(3, 1.1, 1., 1.2), (3, 2.4, .7, 1.6)], s=[None, (2, 1.6, .8, 1.4)], n=[W2], e=[W2], kind='hip', rh=1.1, roof='#4a4245', eave=.9, more=both(railing('w', 3.1), hole('w', .5, .72, 2.4), hole('w', .1, .17, 2.1, '#5a5d5c'), railing('s', 3.1)))],
 'siding2': [dict(H=[2.9], wall='#eeefea', fr='#3f3532', gl='#5d6d6c', **{'*': [(3, 1.1, .9, 1.4)]}, kind='hip', rh=1.3, roof='#3f4345', eave=.5), dict(box=(.0, .95, -.6, .75), H=[2.9, 2.8], wall='#eeefea', fr='#3f3532', gl='#5d6d6c', **{'*': [None, (2, 1.1, .9, 1.4)]}, kind='hip', rh=1.4, roof='#3f4345', eave=.6), dict(box=(-1., -.35, -1.25, -.4), H=[2.8], wall='#eeefea', fr='#3f3532', gl='#5d6d6c', s=[(1, 1.1, .8, 1.4)], kind='gable', rh=1.5, roof='#3f4345', trim='#5a4a44')],
 'siding3': [dict(H=[2.9], wall='#f0f1ec', fr='#dcddd8', gl='#4f7a78', **{'*': [(3, 1.8, .9, 1.3)]}, kind='hip', rh=1.4, roof='#4f5356', eave=.6), dict(box=(-.6, .98, -.55, .7), H=[2.9, 2.7], wall='#f0f1ec', fr='#dcddd8', gl='#4f7a78', **{'*': [None, (2, 2.6, .8, 1.5)]}, kind='ridge', rh=1.5, roof='#4f5356', eave=.6)],
 'tile2b': [dict(H=[2.9], wall='#a06a48', fr='#d0d2cd', gl='#44645f', **{'*': [(3, 2.8, .4, 2.)]}, kind='hip', rh=1.3, roof='#2f5a4a', eave=1.), dict(box=(-.75, .75, -.8, .8), H=[2.9, 2.8], wall='#a06a48', fr='#d0d2cd', gl='#5f9088', **{'*': [None, (3, 2.6, .6, 1.7)]}, kind='hip', rh=1.6, roof='#2f5a4a', eave=.8, more=both(railing('s', 2.9, '#c9cbc8', 1.2), railing('e', 2.9, '#c9cbc8', 1.2)))],
 'block3': [dict(H=[3.1, 3.1, 3.], wall='#77787a', fr='#33373a', gl='#3a4a4e', **{'*': [(4, 1., .9, 1.7), (3, .9, .9, 1.7)]}, roof='#8d8f8e', cop='#77787a', par=.6, rail=1)],
 'navy': [dict(box=(.2, 1, -.9, 1), H=[3.], wall='#56689a', fr='#d9dbd8', gl='#4a5a62', n=[(2, 1.8, .8, 1.4)], s=[(2, 1.8, .8, 1.4)], e=[(3, 1.4, .9, 1.4)], kind='gable', rh=2.1, roof='#83888b', trim='#dcdedb', more=corners('#dcdedb')), dict(box=(-1, .2, -.8, .8), H=[3., 2.8], wall='#56689a', fr='#d9dbd8', gl='#4a5a62', n=[(3, 1.8, .7, 1.6)], s=[(3, 1.8, .7, 1.6)], w=[(3, 1.8, .7, 1.6)], kind='gable', rh=2.6, roof='#83888b', trim='#dcdedb', more=corners('#dcdedb'))],
 'pale2': [dict(H=[2.9, 2.9], wall='#a5a097', line='#8f8b84', fr='#c9cbc8', gl='#47565a', **{'*': [(2, 1.6, .9, 1.4)]}, kind='hip', rh=1.6, roof='#6f7478', eave=.8)],
 'granite1': [dict(H=[6.], wall='#4a403e', fr='#6d7172', gl='#2f3a3c', e=[None], w=[(3, 3., .5, 2.4)], n=[None], roof='#a8a8a4', cop='#5d6162', par=.3, more=both(patch('e', 0, .1, 0, 6., '#7f8688', .25), patch('e', .3, .52, .2, 3., '#8d9091', .12), patch('e', .32, .5, .4, 2.8, '#8a7a68', .15), patch('e', .8, .9, 0, 3., '#8a7468', .8)))],
 'salmon': [dict(H=[2.9, 2.2], wall='#cf8a70', fr='#d9dad5', gl='#46565a', **{'*': [(2, .9, 1., 1.2), (3, .8, .5, 1.2)]}, kind='gable', rh=1.9, roof='#74787b', trim='#d5d6d1', more=corners('#d5d6d1')), dict(box=(-.3, 1.02, .1, .95), H=[2.9, 3.], wall='#cf8a70', fr='#d9dad5', gl='#46565a', e=[None, (2, 1., .4, 2.)], n=[None, (2, 1., .7, 1.3)], kind='ridge', rh=1.7, roof='#74787b', more=corners('#d5d6d1'))],
 'charcoal': [dict(box=(-1, 1, -.5, 1), H=[3.1, 3., 3.1], wall='#34383d', fr='#c9cbc8', gl='#4a4a48', e=[None, (3, .9, 1.1, 1.)], w=[(3, 3., .4, 2.2), (3, 2.8, .7, 1.7)], n=[(2, 1.2, .9, 1.3)], roof='#c9c9c4', cop='#34383d', par=.35, more=both(hole('e', .56, .95, 2.8), patch('e', .3, .42, 2.8, 9.4, '#b5aa9c', .1), win('e', .325, .395, 3.1, 9., '#8d857c', '#3a3432', 1), patch('e', .74, .77, 0, 2.8, '#34383d', .06))), dict(box=(-.8, .8, -1, -.5), H=[3.1, 3., 3.1], wall='#b5aa9c', fr='#c9cbc8', gl='#4a5a5a', s=[(2, 1.2, 1., 1.3)], w=[(1, 2.4, .7, 1.7)], roof='#c9c9c4', cop='#b5aa9c', par=.6)],
 'garage1': [dict(H=[2.7], wall='#c08a62', fr='#d5d6d2', gl='#46565a', w=[(2, 1.2, 1., 1.)], kind='mono', hi='n', rh=1.6, roof='#5a5f63', eave=.4, more=both(hole('e', .2, .85, 2.3, '#8d8f8d'), hole('e', .2, .42, 2.2, '#c5cac6', .05), hole('e', .45, .83, 2.2, '#4a4d4c', .05)))],
 'brick2': [dict(H=[2.9, 2.8], wall='#8f6a55', line='#c5c3bb', fr='#d0d2cd', gl='#465a5a', w=[(4, 2., .8, 1.5)], e=[(4, 1.2, .9, 1.2)], s=[(3, 1.6, .9, 1.4)], n=[(3, 1.6, .9, 1.4)], kind='hip', rh=1., roof='#3f4244', eave=.9)],
 'redroof': [dict(H=[2.8, 2.8], wall=['#c5c2b8', '#d0cfc9'], fr='#d5d6d2', gl='#465458', **{'*': [(5, 1.4, .9, 1.4), (5, 1.6, .9, 1.3)]}, kind='gable', rh=1.9, roof='#b03a42', trim='#b03a42', more=both(patch('e', 0, 1, 0, .8, '#94503c', .06), patch('n', 0, 1, 0, .8, '#94503c', .06), patch('e', .1, .9, 2.7, 3.7, '#d5d4ce', .9), drum('e', .28, 1.7, 6.6, '#d0cfc9', '#b03a42')))],
 'cafe2': [dict(H=[3.1, 2.9], wall=['#5f4438', '#a08b74'], fr='#3a3532', gl='#33403f', e=[(4, 2.6, .3, 2.4, 'f'), (4, 1.8, .8, 1.5)], s=[(3, 2.6, .3, 2.4, 'f'), (3, 1.8, .8, 1.5)], n=[(3, 1.4, .9, 1.4)], w=[(3, 1.4, .9, 1.4)], roof='#b3b0a8', cop='#5a463c', over=1., par=.35, more=both(railing('e', 3.1, '#5a5552', 1.4, '#5a463c')))],
 'towers2': [dict(box=(-1, 1, -1, -.1), H=[3.6, 3.7], wall='#94503c', fr='#4a4f52', gl='#4a5c60', w=[(2, 1.6, .8, 1.8)], n=[None], roof='#b5b3ab', cop='#7d4436', par=.35, more=atrium), dict(box=(-1, 1, .28, 1), H=[3.6, 3.7], wall='#94503c', fr='#4a4f52', gl='#4a5c60', w=[(2, 1.6, .8, 1.8)], n=[(3, 1.6, .8, 1.8)], roof='#b5b3ab', cop='#7d4436', par=.35), dict(box=(-.85, .85, -.1, .28), H=[3., 2.9], wall='#3a3d3f', fr='#2f3335', gl='#5f7276', e=[(1, 1.2, .1, 2.3, 'f'), (1, 2.2, .2, 2., 'f')], w=[(1, 1.2, .1, 2.3, 'f'), (1, 2.2, .2, 2., 'f')], roof='#6d7072', cop='#4a4d50', par=.2, rail=1)],
 'knoll': [dict(H=[2.7], wall='#e9e8e0', fr='#d5d6d2', gl='#4a5a5c', w=[(3, 1.4, .9, 1.2)], s=[(2, 1.2, .9, 1.2)], kind='mono', hi='e', rh=.5, roof='#4a4f52', eave=.6), dict(box=(-.2, .95, -.45, .35), H=[2.7, 1.8], wall='#e9e8e0', w=[None], kind='ridge', rh=1.1, roof='#55595b', eave=.4)],
 'white2b': [dict(H=[2.8, 2.8], wall='#eeefea', fr='#4a4f52', gl='#46565a', **{'*': [(3, 1.3, .9, 1.3), (3, 1.3, .9, 1.3)]}, kind='hip', rh=1.2, roof='#5a544f', eave=.4, trim='#d9dad5')],
 'glass2': [dict(H=[2.8, 2.7], wall='#6f5a50', fr='#c5c7c3', gl='#4a5c5a', s=[(3, 1.4, .9, 1.4), None], w=[(3, 1.4, .8, 1.5), None], e=[W2], n=[W2], roof='#8d8f8a', cop='#2f8f78', par=.3, more=greenroom)],
 'stone2': [dict(H=[2.8, 2.8], wall='#8d8a85', fr='#3f4446', gl='#4a5658', **{'*': [(2, 1.3, .9, 1.4)]}, kind='gable', rh=1.6, roof='#5d6163', trim='#6d7173')],
 'ochre3': [dict(H=[2.6, 3., 3.], wall='#c9a26a', fr='#5f5a55', gl='#5d7478', n=[(3, 2., 1.1, .9), (3, 2.2, .8, 1.5), (3, 1.4, .9, 1.4)], e=[(3, 1.6, .9, 1.4)], w=[(3, 1.6, .9, 1.4)], s=[(4, 1.8, .8, 1.5)], kind='hip', rh=1., roof='#3a3f43', eave=.9, more=both(patch('n', .88, 1., 0, 8.6, '#7a4538', .12), patch('n', .12, .4, 5.1, 5.35, '#3a3b3d', .6), patch('n', .45, .72, 5.1, 5.35, '#3a3b3d', .6), patch('n', .12, .7, 2.05, 2.25, '#3a3b3d', .5), win('n', .8, .86, 3.4, 7.8, '#5f5a55', '#8aa0a2', 1))), dict(box=(.55, 1.12, .7, 1.75), H=[2.7, 1.3], wall='#4c5558', fr='#5f6567', gl='#8aa39c', e=[None], n=[None], roof='#5d6365', cop='#3f4547', par=.2, more=both(hole('n', .12, .88, 2.2, '#b09684', .05), patch('n', .02, .98, 3.9, 4.05, '#3f4547', .1))), dict(box=(.57, 1.1, .74, 1.72), up=4., H=[1.4], wall='#4c5558', fr='#5f6567', gl='#8aa39c', e=[(1, .95, .1, 1.2, 'g')], n=[(1, .95, .1, 1.2, 'g')], roof='#5d6365', cop='#3f4547', par=.15)],
 'chapel': [dict(H=[6.], wall='#d5dadb', fr='#33383a', gl='#3a3f41', s=[None], e=[None], n=[None], kind='gable', rh=3.4, roof='#aeb5b8', eave=.12, trim='#c5cac9', more=both(lattice, *(win('e', p, q, h, k, '#33383a', '#30383a', n) for p, q, h, k, n in ((.1, .2, .9, 3.6, 1), (.12, .26, 4.6, 5.6, 2), (.42, .56, 4.6, 5.1, 2), (.7, .84, 4.6, 5.1, 2), (.42, .56, 1.6, 2.1, 2), (.7, .84, 1.6, 2.1, 2)))))],
 'slope2': [dict(box=(-1, .1, -1, 1), H=[2.9], wall='#b9b09c', fr='#4a4f50', gl='#5f908c', **{'*': [(2, 2.4, .5, 1.9)]}, roof='#5d6365', cop='#4a4f50', over=.4, par=.25), dict(box=(.1, 1, -1, .9), H=[2.9, 2.5], wall='#b9b09c', fr='#4a4f50', gl='#5f908c', s=[(1, 1.2, .8, 1.8), (2, 1., .6, 1.4)], e=[(3, .9, .8, 1.7)], kind='mono', hi='w', rh=1.7, roof='#4a5053', eave=.35)],
 'stairbox': [dict(H=[3.4, .9], wall=['#bab6a4', '#6b3a34'], line='#a5a397', w=[None], roof='#8f8d86', cop='#6b3a34', par=.3, more=both(hole('e', .3, .5, 2.1, '#c9c8bd', .05)))],
 'modern1': [dict(H=[3.3], wall='#eeefea', fr='#3a3f42', gl='#33403f', **{'*': [(4, 2., .6, 1.7)]}, roof='#a9aaa6', cop='#cfd0cb', over=1., par=.7)],
 'flat2b': [dict(box=(-1, 1, -1, .2), H=[3.], wall='#a5a49e', fr='#3a3f42', gl='#33403f', **{'*': [(2, 2.6, .3, 2.2, 'f')]}, roof='#8d8f8c', cop='#b5b4ad', over=.5, par=.3), dict(box=(-.4, 1, .2, 1), H=[3., 2.6], wall='#b0afa8', fr='#3a3f42', gl='#3f5a58', **{'*': [(2, 1.6, .8, 1.5)]}, roof='#8d8f8c', cop='#b5b4ad', par=.4, rail=1)],
 'pump': [dict(H=[3., 3.], wall='#5d3f3a', w=[None], roof='#7a8a96', cop='#3f4446', par=.35, more=both(pump, patch('n', 0, 1, -.35, 0, '#a5a69f', 1.)))],
 'deck': [dict(H=[.12], wall='#a5a69f', w=[None], e=[None], s=[None], n=[None], roof='#b1ada2', cop='#a5a69f', par=.1, rail=1)],
 'bank': [dict(H=[.1], wall='#8f8b80', w=[None], e=[None], s=[None], n=[None], roof='#8f8b80', cop='#9a958a', par=.1, more=stonewall(lambda u, L: max(.06, min(1, (u - L * .55) / (L * .25))), 1))],
 'bank2': [dict(H=[.1], wall='#8f8b80', w=[None], e=[None], s=[None], n=[None], roof='#8f8b80', cop='#9a958a', par=.1, more=stonewall(lambda u, L: .5 if u < 2.6 else .14 if u > L * .6 else .05, 2))],
 'lodge': [dict(H=[3.1], wall='#4a332a', w=[(2, 1.6, .9, 1.5)], e=[(2, 1.6, .9, 1.5)], s=[(3, 2., .8, 1.7)], roof='#3a3432', cop='#3a3432', par=-.1, more=butterfly)],
}
def slits(k, U, c='#26302f'):
    """작은 창을 자리마다: (왼쪽에서의 비율, 높이, 폭)"""
    return lambda s, G, a, b, y, z, t: [pane(out(G[k], .04), (a if k in 'sn' else b) * u - w / 2, (a if k in 'sn' else b) * u + w / 2, y + h, y + h + .8, '#c5c8c6', c, 1, False) for u, h, w in U]
def checks(s, G, a, b, y, z, t):
    """41.7km 학교: 노란 벽, 층 사이의 주황 바둑판 띠, 위층의 살구색"""
    for k, L in (('s', a), ('n', a), ('e', b), ('w', b)):
        F = G[k]; F.rect(0, L, y + 5.2, t, *W_('#d99a78'), .025, step=3); n = max(2, round(L / 1.1))
        for v in (0, 1): [F.rect(L * j / n, L * (j + 1) / n, y + 3. + 1.1 * v, y + 4.1 + 1.1 * v, S, M('#c8643a' if (j + v) % 2 else '#c9a02a'), .035, flat=True) for j in range(n)] if s.lod < 2 else F.rect(0, L, y + 3., y + 5.2, S, M('#c8822f'), .035, flat=True)
def columns(k, n, c='#2a5aa8', r=.42, up=.5):
    """벽 앞의 둥근 파란 기둥"""
    def f(s, G, a, b, y, z, t):
        L = a if k in 'sn' else b; m = 14 if s.fine else 7
        for j in range(n): q = G[k].at(L * (j + .5) / n, 0, .15); prism(s, [(q[0] + r * math.cos(math.tau * i / m), q[2] + r * math.sin(math.tau * i / m)) for i in range(m)], z, t + up, c, '#5f86b8')
    return f
def slant(s, G, a, b, y, z, t):
    """43.64km 남쪽 끝의 비스듬한 파란 벽: 위가 바깥으로 나온다"""
    for k in 'ew':
        F = G[k]; L = b; r = k == 'e'; P = [F.at(.4 if r else L - .4, y - .2, .3), F.at(2. if r else L - 2., y - .2, .3), F.at(-.6 if r else L + .6, t + .3, .3), F.at(-2.4 if r else L + 2.4, t - .8, .3)]; Q_ = [F.at(u, h, 0) for u, h in ((.4 if r else L - .4, y - .2), (2. if r else L - 2., y - .2), (-.6 if r else L + .6, t + .3), (-2.4 if r else L + 2.4, t - .8))]
        s.quad(P, (F.n[0], 0, F.n[1]), S, M('#2a5aa8'), step=2)
        for i in range(4): j = (i + 1) % 4; s.quad([P[i], P[j], Q_[j], Q_[i]], (0, 1 if i == 2 else 0, .1), S, dim('#2a5aa8', .8), flat=True)
Q |= {   # 40~50km
 'slate2': [dict(H=[4., 4.], wall='#5b5d61', line='#54565a', **{'*': [None]}, roof='#9a9b98', cop='#4d4f53', par=.5, more=both(slits('n', ((.1, 1., .7), (.22, 1., .7), (.45, 1., .7), (.3, 5.6, .7), (.42, 5.6, .7), (.62, 5.6, .7), (.78, 5.8, .7))), slits('w', ((.2, 5.6, .8), (.25, 1.2, .8), (.8, 1.2, .8), (.8, 5.6, .8))), slits('e', ((.2, 1.2, 1.2), (.5, 1.2, 1.2), (.8, 1.2, 1.2), (.2, 5.4, 1.2), (.5, 5.4, 1.2), (.8, 5.4, 1.2))))), dict(box=(-1.1, -.55, -.35, .25), H=[11.6], wall='#a9acad', w=[None], n=[None], s=[None], roof='#a5a7a6', cop='#8f9293', par=.3, more=both(patch('w', .1, .32, .2, 10., '#5b5d61', .06), slits('w', ((.62, 5., .7), (.62, 8.6, .7)))))],
 'aqua': [dict(H=[3.], wall='#4adfe4', fr='#d5d6d2', gl='#3a5a5e', **{'*': [(3, 1.6, .8, 1.5)]}, roof='#8f9492', cop='#4adfe4', par=.9), dict(box=(-.9, .7, -.35, 1), H=[3., 3.1], wall='#4adfe4', fr='#33383a', gl='#4a6668', e=[None, (2, 2.6, .4, 2.2, 'f')], n=[None, (2, 1.2, .9, 1.3)], s=[None, (2, 1.2, .9, 1.3)], w=[None, (3, 1.4, .9, 1.3)], kind='mono', hi='s', rh=1.2, roof='#4d5658', eave=.3, more=both(patch('e', .1, .36, 4.6, 4.9, '#33383a', .7), patch('e', .1, .36, 5.4, 5.7, '#33383a', .7)))],
 'conc3': [dict(H=[3.2], wall='#b9bab5', w=[None], s=[None], n=[None], e=[None], roof='#a5a5a0', cop='#b9bab5', par=.2, rail=1, more=both(hole('w', .1, .42, 2.7, '#c9cbc9'), hole('w', .68, .8, 2.3, '#2b2727'), patch('w', .06, .8, 2.75, 3.25, '#a5a7a4', .5))), dict(box=(-.75, .9, -.55, .55), up=3.2, H=[2.8, 2.8], wall='#c07a5c', fr='#4a4644', gl='#6d7f94', w=[(2, 1.6, .2, 2.1, 'f'), (2, 1.8, .4, 2.)], e=[(2, 1.4, .9, 1.4)], s=[(3, 1., 1., 1.2)], n=[(3, 1., 1., 1.2)], kind='ridge', rh=2., roof='#3f3a3a', eave=.5)],
 'tower1': [dict(H=[3., 2.8], wall='#e6e6e1', fr='#c9cbc8', gl='#4f7a74', **{'*': [(3, 1.8, .8, 1.5)]}, kind='hip', rh=1.3, roof='#4a4240', eave=.9), dict(box=(.62, 1.05, .55, 1.02), H=[9.6], wall='#e6e6e1', **{'*': [None]}, kind='hip', rh=.8, roof='#4a4240', eave=.6, more=both(win('n', .32, .68, 1., 8.6, '#c9cbc8', '#4f8088', 1), win('e', .32, .68, 1., 8.6, '#c9cbc8', '#4f8088', 1)))],
 'school2': [dict(H=[3.5, 3.5], wall='#c9a02a', fr='#d9dbd8', gl='#4a5a5e', e=[None], s=[(3, 2.4, .9, 1.7)], n=[(3, 2.4, .9, 1.7)], w=[(6, 2.4, .9, 1.7)], roof='#a9aaa6', cop='#7f9fd8', par=.8, more=checks), dict(box=(-1.002, 1.002, -1.002, 1.002), up=3.5, H=[3.4], wall='#d99a78', fr='#d9dbd8', gl='#4a5a5e', **{'*': [(5, 2.2, 1.8, 1.4)]}, roof='#a9aaa6', cop='#7f9fd8', par=.8)],
 'white41': [dict(H=[3.6, 3.6], wall='#e4e4df', fr='#d9dbd8', gl='#4a5a5e', **{'*': [(6, 2.2, .9, 1.7)]}, s=[(3, 2.2, .9, 1.7)], n=[(3, 2.2, .9, 1.7)], roof='#b5b2a8', cop='#7f9fd8', par=.8)],
 'cont43': [dict(H=[2.6], wall='#a07a66', fr='#d9dbd8', gl='#5a6a6e', w=[(1, 1.3, 1., .9)], e=[None], s=[None], n=[None], roof='#8a6250', cop='#8a6250', par=.08, more=lambda s, G, a, b, y, z, t: (ribs('w', '#8a6452')(s, G, a, b, y, z, t), s.quad([(-a / 2, t + .1, -b / 2), (a / 2, t + .1, -b / 2), (a / 2, t + .1, b / 2), (-a / 2, t + .1, b / 2)], (0, 1, 0), 'plaster', P_('#8a6250'), step=2)))],
 'stone3': [dict(H=[3.2], wall='#6f7476', fr='#4a4644', gl='#3a4648', **{'*': [(3, 1.2, .9, 1.5)]}, roof='#8d8f8e', cop='#5d6264', over=.4, par=.4, more=both(patch('e', .02, .2, .1, 2.5, '#8a4a3a', .1), patch('e', .82, .98, .1, 2.5, '#8a4a3a', .1), win('e', .44, .56, .2, 2.7, '#33383a', '#5f7a74', 2))), dict(box=(-.75, .75, -.65, .65), H=[3.2, 3.2], wall='#6f7476', fr='#4a4e50', gl='#3a4648', **{'*': [None, (3, 1., 1., 1.3)]}, roof='#8d8f8e', cop='#5d6264', par=.4, rail=1), dict(box=(-.5, .5, -.4, .45), H=[3.2, 3.2, 2.4], wall='#6b4a3e', fr='#4a4e50', gl='#3a4648', **{'*': [None, None, (2, 1.2, .6, 1.3)]}, kind='ridge', rh=1.5, roof='#4d4644', eave=.6)],
 'aquatile': [dict(H=[3.4, 3.2], wall='#79b8cc', line='#d9dcda', fr='#d9dbd8', gl='#4a7078', **{'*': [(5, 1.8, .8, 1.6), (5, 2.2, .7, 1.7)]}, s=[(1, 4.4, .2, 2.6, 'f'), (3, 1.4, .8, 1.5)], roof='#5f8a78', cop='#c5dbe0', par=1.1, more=lambda s, G, a, b, y, z, t: s.lod < 2 and [G[k].slab(0, L, y + h - .03, y + h + .03, 0, .05, S, M('#dfe5e5')) for k, L in (('s', a), ('n', a), ('e', b), ('w', b)) for h in (.8, 1.6, 2.4, 4.2, 5., 5.8)])],
 'mart2': [dict(H=[3.4, 3.], wall=['#3f3d3b', '#e6e5df'], fr='#33383a', gl='#4a6a80', w=[(5, 3.4, .1, 2.6, 'f'), (5, 2.2, .9, 1.4)], e=[(5, 1.4, .9, 1.4)], s=[(2, 1.4, .9, 1.4)], n=[(2, 1.4, .9, 1.4)], kind='gable', rh=1.5, roof='#4d5256', trim='#4d5256', more=patch('w', .02, .8, 3.1, 4.3, '#b0303c', .3))],
 'office4': [   # 44.55km 여양로 옆 크림색 3층(2026년 9월 참고 자료): 남쪽 세 칸, 계단 탑, 3층이 트인 북쪽 두 칸. 길에서 안 보이는 서쪽과 북쪽 창은 어림
  dict(box=(-1, 1, -1, .067), H=[3.4, 3.2, 3.2], wall='#ebe2d0', fr='#2f3436', gl='#46565c', e=[(3, 3.9, .1, 2.6, 'f'), (3, 3.9, .5, 2.1), (3, 3.9, .9, 1.4)], w=[(3, 2.4, .9, 1.5), (3, 3., .7, 1.8), (3, 3., .9, 1.4)], s=[(1, 4., .1, 2.6, 'f'), (1, 4., .5, 2.1), (1, 4., .9, 1.4)], n=[None], roof='#9b9d99', cop='#ebe2d0', par=.3, rail=1),
  dict(box=(-.96, 1.03, .067, .287), H=[3.4, 3.2, 3.2, 1.7], wall='#ebe2d0', fr='#2f3436', gl='#3c474c', e=[(1, 1.1, .1, 2.4, 'f'), (1, .9, .3, 2.5), (1, .9, .3, 2.6), None], w=[None], s=[None], n=[None], roof='#d9d6cc', cop='#ebe2d0', par=.15),
  dict(box=(-1, 1, .287, 1), H=[3.4, 3.2], wall=['#b8743f', '#ebe2d0'], fr='#2f3436', gl='#46565c', e=[None, (2, 4.3, .5, 2.2)], w=[None, (2, 3.4, .7, 1.8)], n=[None, (1, 4., .7, 1.8)], s=[None], roof='#8d7a63', cop='#ebe2d0', par=.1, more=both(hole('e', .36, .45, 2.3), terrace))],
 'shops1': [dict(H=[3.4], wall='#8f887c', fr='#8a8d8c', gl='#4a5658', e=[(11, 3.5, .15, 2.4, 'f')], s=[(3, 3., .2, 2.3, 'f')], w=[(10, 1.2, 1.2, 1.)], n=[None], kind='gable', rh=2.9, roof='#8d8478', eave=.9, trim='#6d5f52', more=both(patch('e', 0, 1, 2.65, 3.3, '#4a3f3a', .15), patch('s', 0, 1, 2.65, 3.3, '#4a3f3a', .15)))],
 'pumpA': [dict(H=[5.8], wall='#a3a7a9', fr='#5d6365', gl='#3a4648', e=[None], w=[(4, 2., 1.2, 1.4)], s=[None], n=[None], roof='#7d9a88', cop='#2a5aa8', par=.3, rail=1, more=both(columns('e', 4), hole('e', .56, .72, 2.9), win('e', .06, .9, 3.6, 4.4, '#5d6365', '#4a5a60', 8), slant))],
 'pumpB': [dict(H=[8.4], wall='#a3a7a9', fr='#5d6365', gl='#3a4648', e=[None], w=[(4, 2., 1.2, 1.4)], s=[None], n=[None], roof='#7d9a88', cop='#2a5aa8', par=.6, more=both(columns('e', 4, r=.55), win('e', .1, .9, 5.6, 7., '#5d6365', '#4a6070', 6), win('e', .1, .9, 1.4, 2.8, '#5d6365', '#3a4a50', 6)))],
}
def ribs(k, c, gap=.45, h0=.1, d=.05):
    """세로 골이 진 철판: 가까이에서만 골을 낸다"""
    def f(s, G, a, b, y, z, t):
        L = a if k in 'sn' else b
        if s.lod < 2 and s.fine: n = round(L / gap); [G[k].slab(L * j / n - .04, L * j / n + .04, y + h0, t - .05, 0, d, S, M(c), skip='tb') for j in range(1, n)]
    return f
def awnings(k, *A):
    """앞으로 내민 차양: (a0, a1, 높이, 내민 길이, 색)"""
    def f(s, G, a, b, y, z, t):
        L = a if k in 'sn' else b
        for a0, a1, h, o, c in A: s.quad([G[k].at(L * a0, y + h, 0), G[k].at(L * a1, y + h, 0), G[k].at(L * a1, y + h - .45, o), G[k].at(L * a0, y + h - .45, o)], (0, 1, 0), S, M(c), step=2); G[k].slab(L * a0, L * a1, y + h - .6, y + h - .42, o - .05, o, S, M(c))
    return f
def gauge(s, G, a, b, y, z, t):
    """51.98km 물 재는 집: 밝은 판 벽의 줄눈, 짙은 낮은 울타리, 지붕의 기운 태양광"""
    for k, L in (('s', a), ('n', a), ('e', b), ('w', b)):
        [G[k].slab(L * j / 4 - .015, L * j / 4 + .015, y, t, 0, .02, S, M('#8f959a')) for j in range(1, 4)] if s.lod < 2 else 0; G[k].slab(-.02, L + .02, y + 1.45, y + 1.48, 0, .02, S, M('#8f959a'))
        n = round((L + 1.6) / (.2 if s.fine and s.lod < 2 else 1.2)); [G[k].slab(-.8, L + .8, y + h, y + h + .05, .78, .83, S, M('#3a3f44')) for h in (.15, 1.05)]; [G[k].slab(-.8 + (L + 1.6) * j / n - .012, -.8 + (L + 1.6) * j / n + .012, y - .3, y + 1.1, .79, .82, S, M('#3a3f44'), skip='tb') for j in range(n + 1)]
    A = G['w']; P = [A.at(u, t + h, -q) for u, h, q in ((.3, .15, .4), (.3, 1.75, b * .0 + 2.9), (b - .3, 1.75, 2.9), (b - .3, .15, .4))]; s.quad(P, (0, 1, 0), S, M('#2c3b52'), step=2); s.quad(P, (0, -1, 0), S, M('#c9ccce'), step=2); [s.bar(A.at(u, t, -2.8), A.at(u, t + 1.7, -2.8), .06, .06, S, M('#b9bdbf')) for u in (.5, b - .5)]
def truss(s, G, a, b, y, z, t):
    """52.28km 들머리의 흰 문: 아래는 골판, 위는 세로 살과 삼각 틀. 폭 6m 쪽은 닫히고 나머지는 트였다"""
    F = G['n']; W = M('#e2e5e6'); L = a if a > b else b; F = G['n'] if a > b else G['e']
    for p, q in ((0, .3), (.36, 1)):
        x0, x1 = L * p, L * q; F.slab(x0, x1, y + .1, y + 1.4, 0, .06, S, W); [F.slab(x0, x1, y + h, y + h + .07, 0, .07, S, W) for h in (2.45, 2.75)]; [F.slab(x - .04, x + .04, y, y + 2.8, 0, .08, S, W) for x in (x0 + .04, x1 - .04)]
        if s.lod < 2: n = round((x1 - x0) / .35); [F.slab(x0 + (x1 - x0) * j / n - .02, x0 + (x1 - x0) * j / n + .02, y + 1.4, y + 2.45, .01, .05, S, W, skip='tb') for j in range(1, n)]
def seam(s, G, a, b, y, z, t):
    """53.48km 짙은 집: 세로 이음 골판과 옥상의 청록 난간"""
    [ribs(k, '#474d53', .4)(s, G, a, b, y, z, t) for k in 'snew']; n = lambda L: max(2, round(L / (.35 if s.fine else 1.6)))
    for k, L in (('s', a), ('n', a), ('e', b), ('w', b)): [G[k].slab(0, L, t + h, t + h + .05, -.1, -.05, S, M('#5f9a94')) for h in (.5, 1.25)]; [G[k].slab(L * j / n(L) - .015, L * j / n(L) + .015, t, t + 1.28, -.09, -.06, S, M('#5f9a94'), skip='tb') for j in range(n(L) + 1)]
D50 = dict(wall='#666d73', fr='#2f3336', gl='#4b6072', roof='#c9cdcf', cop='#4a5056', par=.15, more=seam)
NO = {k: [None] for k in 'snew'}
Q.update({
 # 50~60km
 'gascan': [dict(box=(-1, 1, -1, 1), up=6.6, H=[.95], wall='#dfe7e8', **NO, roof='#5aa9d4', cop='#4fb0b8', par=.12, more=both(*(patch(k, 0, 1, 0, .28, '#4fb0b8', .06) for k in 'snew'))), *(dict(box=(x - .035, x + .035, d - .016, d + .016), H=[6.6], wall='#4fa9b4', **NO, par=.01) for x in (-.5, .5) for d in (-.55, .55)), *(dict(box=(-.62, .62, d - .06, d + .06), H=[.16], wall='#c9c8c2', **NO, roof='#c9c8c2', par=.01) for d in (-.55, .55))],
 'gauge52': [dict(H=[2.9], wall='#d5d8dc', **NO, roof='#b9bdc0', cop='#cfd2d6', par=.08, more=gauge)],
 'fence': [dict(H=[2.2], wall='#b3b9bd', **NO, roof='#8f959a', cop='#a5abaf', par=.03, more=both(ribs('e', '#8f969b', .5), ribs('w', '#8f969b', .5)))],
 'gate52': [dict(H=[.12], wall='#b9b8b0', **NO, roof='#b9b8b0', par=.01, more=truss)],
 'dark50': [dict(box=(-1, -.42, -.2, .95), H=[3.2, 3.3], n=[(1, 1.4, .9, 1.5)], w=[(2, .9, .9, 1.2), (2, .9, 1.2, 1.1)], s=[(1, 2.4, .3, 2.2), (1, 3.2, .5, 2.2, 'f')], **{k: v for k, v in D50.items() if k != 'more'}, more=both(seam, railing('s', 3.4, '#33383c', .7, '#5a6066'))),
            dict(box=(-.42, .1, 0, .95), H=[3., 2.4], s=[(2, 2., .4, 2.1, 'f')], n=[(2, 1.4, .9, 1.3)], **D50), dict(box=(.1, 1, .1, .95), H=[3., 2.2], s=[(3, 1.8, .4, 2.1, 'f')], n=[(3, 1.4, .9, 1.3)], e=[(2, 1.2, .9, 1.3)], **D50)],
 'bank50': [dict(H=[.15], wall='#a9a8a2', **NO, roof='#a57a68', cop='#a57a68', par=.06)],
 'barn51': [dict(box=(-1, -.52, -.9, .55), H=[2.6], wall='#5c6266', fr='#2f3336', gl='#a9aea8', n=[None], s=[None], e=[None], w=[(3, 1.2, .9, 1.2)], kind='mono', hi='e', rh=1.7, roof='#59636a', eave=.5, more=ribs('n', '#4a5054', .5)),
            dict(box=(-.5, .0, -.72, 1), H=[2.9], wall='#565c60', fr='#2f3336', gl='#a9aea8', n=[None], s=[None], e=[None], w=[None], kind='gable', rh=2.7, roof='#434a50', eave=.55, trim='#b98452', more=both(ribs('n', '#444a4e', .5), win('n', .55, .75, 1., 2., '#2a2d30', '#c9cfc6', 2))),
            dict(box=(.08, 1, -1, .62), H=[2.9, .9], wall=['#5c5a52', '#a8917c'], fr='#3a3a36', gl='#5b706c', n=[(4, 2.4, .25, 2.3, 'f'), None], e=[(3, 2.2, .3, 2.2, 'f'), None], w=[None], s=[None], kind='gable', rh=2.3, roof='#4a5258', eave=.7, trim='#b98452'), dict(box=(.05, 1.03, .66, .9), up=2.75, H=[.16], wall='#cfcbae', **NO, roof='#8b8f90', par=.02),
            *(dict(box=(x, x + .03, .84, .89), H=[2.8], wall='#5c5a52', **NO, par=.01) for x in (.08, .36, .66, .97))],
 'cafe57': [dict(H=[3.2, 2.9], wall=['#f0ede4', '#c4695a'], fr='#e4e4de', gl='#4e5e60', n=[(4, 2.4, .4, 2.1), (4, 1.3, .9, 1.2)], w=[(2, 1.6, .9, 1.4), (1, 1.4, .9, 1.2)], s=[(4, 1.2, 1., 1.2)], e=[(2, 1.2, 1., 1.2)], kind='ridge', rh=1.4, roof='#b9c5ca', eave=.6, trim='#e4e4de')],
 'deck57': [dict(H=[3.2], wall='#efece4', fr='#e8e8e2', gl='#4b5a58', **{k: [(4, 1.75, .15, 2.45, 'f')] for k in 'wns'}, e=[None], roof='#b5a995', cop='#f0eee6', over=.6, par=.15, more=both(*(railing(k, 3.55, '#f2f0ea', .5, '#efece4') for k in 'wns'))),
            dict(box=(-1.08, .7, -1.05, 1.05), up=5.85, H=[.14], wall='#6d4a3a', **NO, roof='#8b7a70', par=.03), *(dict(box=(x, x + .045, d, d + .045), up=3.2, H=[2.7], wall='#e9e7df', **NO, par=.01) for x in (-1, .55) for d in (-1, -.05, .95))],
 'shop57': [dict(H=[2.9, 2.9], wall=['#5a4638', '#e6dfcb'], fr='#3a3532', gl='#46565a', e=[(3, 1.5, .8, 1.4), None], s=[(4, 1.8, .7, 1.7), (4, 1.6, .2, 2.1)], w=[(1, 1.2, .9, 1.2)] * 2, n=[(4, 1.4, .9, 1.3), (5, 1.4, .9, 1.3)], kind='ridge', rh=2.1, roof='#565d62', eave=.8, trim='#3f3a36',
   more=both(awnings('e', (-.05, 1.05, 3.25, 1.4, '#9a7a54')), awnings('s', (0, 1, 3.05, 1.3, '#9a7a54')), railing('s', 2.95, '#33302e', 1.5, '#4f4238'), railing('e', 2.95, '#33302e', 1.3, '#4f4238'), hole('e', .55, .72, 2.4, '#2d2623'), win('e', .55, .63, 4.1, 4.9), win('e', .78, .84, 4.1, 4.9)))],
 'house57': [dict(H=[3., 2.9], wall=['#8f8a80', '#ebe8de'], fr='#d5d6d2', gl='#5d6f78', n=[None], w=[(2, 1.4, .9, 1.4)], e=[(2, 1.4, .9, 1.4)], s=[(5, 1.5, .9, 1.4)], kind='ridge', rh=1.7, roof='#4b5358', eave=.5, trim='#d9d8d0',
   more=both(patch('n', .42, .98, .1, 2.7, '#3a4144', .06), *(win('n', p, p + .13, .2, 2.6, '#2f3336', '#4a585c', 2) for p in (.44, .58, .72, .85)), *(win('n', p, p + .05, 4.2, 5., '#9aa0a2', '#5d6f78', 2) for p in (.06, .17, .25)), win('n', .5, .97, 3.2, 5.6, '#e4e5e2', '#6d828c', 4), railing('n', 3., '#c5cacc', 1.2, '#e4e1d8')))],
 'roast57': [dict(box=(-.35, 1, -1, 1), H=[2.9, 2.8], wall='#5a4a40', fr='#26282a', gl='#3f4a4c', n=[(3, 2.1, .2, 2.4, 'f'), (3, 2.1, .1, 2.4, 'f')], w=[(2, 1.8, .6, 1.8)], e=[(2, 1.4, .9, 1.4)], kind='gable', rh=1.5, roof='#7a5a4c', eave=.6, trim='#2f2c2a', more=both(railing('n', 2.95, '#26282a', 1.8, '#3a3634'), awnings('n', (.05, .95, 5.45, 1.5, '#c8404a'), (0, 1.1, 2.75, 2.4, '#c8404a')))),
             dict(box=(-1, -.35, -.7, .8), H=[2.8], wall='#4a4643', fr='#26282a', gl='#3f4a4c', n=[(2, 1.6, .3, 2.2, 'f')], roof='#5f6a70', cop='#33383a', rail=1, par=.1)],
 'ware59': [dict(H=[6.2], wall='#dde0d6', fr='#6d8a9a', gl='#7d98a8', w=[None], n=[(5, 1.6, 1., 1.2)], s=[(5, 1.6, 1., 1.2)], kind='ridge', rh=1.8, roof='#5aa2d8', eave=.3, trim='#5a8fb8', more=both(hole('w', .37, .64, 3.6, '#a9aeb0'), *(win('w', p, q, 1., 2.2, '#b9c5cc', '#4d6272', 2) for p, q in ((.06, .19), (.2, .33), (.68, .81), (.82, .95))), awnings('w', (.35, .66, 4., .7, '#8a9296'))))],
 'mono59': [dict(H=[2.8, 2.5], wall='#dfe2e2', fr='#5d6468', gl='#5a6a74', w=[None, (2, 1.2, .8, 1.3)], n=[(3, 1.4, .9, 1.3), (3, 1.4, .8, 1.2)], kind='mono', hi='n', rh=1.3, roof='#4a7fc4', eave=.4, more=hole('w', .4, .55, 2.1, '#8a9094'))],
})
SPECIAL = {k: build(v) for k, v in Q.items()}
