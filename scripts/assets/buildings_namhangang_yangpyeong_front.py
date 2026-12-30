"""남한강 30.0~31.3km 양평읍 강변길 앞줄 건물의 앞면. buildings_namhangang_yangpyeong.py 가 표의 X 줄(벽 칸이 아래 이름)과 '@이름' 벽을 쓴 P 줄에서 부른다.
층수, 벽 색, 창의 줄과 꼴, 발코니, 기둥 위에 뜬 1층은 2026년 9월 참고 자료(걷는 길 옆 강변길)에서 보고 적었다. 바닥꼴과 지붕 색은 참고 자료. 높이는 층수로 셈한 어림이고 길에서 안 보이는 뒷면도 어림이다. 간판, 상호, 전화번호는 넣지 않는다.
면은 길에서 보아 왼쪽에서 오른쪽으로 적는다. 층은 아래부터. 창 줄: (개수, 폭, 턱 높이, 창 높이[, 꼴]). 꼴: b 발코니, f 문짝 크기의 유리, g 이어진 유리 띠, o 둥근 창, a 아치 창, '' 보통 창"""
import math
from buildings_namhangang_homes import S, M, P_ as P0, Face, sun, out
from buildings_namhangang_homes import peak, hip, ridge
from buildings_saejae_mid import post
from buildings_bukhangang_gapyeong import prism

def P_(c, k=1.): return P0(c, .6 * k)   # 이 파일의 색은 참고 자료에서 읽은 색이라, 회벽 그림을 입히면서 밝아지는 만큼 낮춘다
MEAN = {'redbrick': (.376, .209, .133), 'buff': (.497, .319, .235)}   # 벽돌 그림의 평균 밝기
BRICK = {k: 'redbrick' for k in ('#7d4a3c', '#8a4c40', '#8b4c3b', '#7a5038', '#6b4a3c', '#6f5347')} | {'#ad8042': 'buff'}
def W_(c):
    """벽의 재질과 색. 붉고 누런 갈색은 벽돌, 나머지는 회벽. 칠한 철 재질은 넓은 벽에서 얼룩이 진다"""
    if c not in BRICK: return 'plaster', P_(c)
    m = BRICK[c]; return m, tuple(.92 * v / k for v, k in zip(P0(c, .58), MEAN[m]))
def dim(c, k=.62): return tuple(v * k for v in M(c))
def pane(F, a, b, y0, y1, fr, gl, n=2, sill=True):
    """창 하나. 가까우면 틀을 도드라지게, 멀면 판만"""
    s = F.s; near = s.lod == 0 and s.fine
    F.rect(a, b, y0, y1, 'glass' if near else S, dim(gl), .03, flat=True, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] if near else None)
    if s.lod > 1: return
    k = .09 if near else .05
    for x in [a, b] + ([a + (b - a) * j / n for j in range(1, n)] if s.fine else []): F.slab(x - .035, x + .035, y0, y1, .02, k, S, M(fr), skip='tb')
    [F.slab(a - .04, b + .04, h - .035, h + .035, .02, k, S, M(fr)) for h in (y0, y1)]
    if sill and near: F.slab(a - .1, b + .1, y0 - .14, y0 - .04, 0, .14, S, M('#a9a7a1'))
def disc(F, a, y, r, fr, gl, y0=None):
    """둥근 창. y0 이 있으면 그 아래는 곧게 내려온 아치 창"""
    n = 12 if F.s.fine else 8; t0, t1 = (0, math.pi) if y0 is not None else (0, math.tau)
    for R, c, k in ((r + .1, fr, .03), (r, gl, .05)):
        for j in range(n):
            p, q = t0 + (t1 - t0) * j / n, t0 + (t1 - t0) * (j + 1) / n; F.s.quad([F.at(a, y, k), F.at(a + R * math.cos(p), y + R * math.sin(p), k), F.at(a + R * math.cos(q), y + R * math.sin(q), k), F.at(a, y, k)], (F.n[0], 0, F.n[1]), S, M(c), flat=True)
        if y0 is not None: F.rect(a - R, a + R, y0 - (R - r), y, S, M(c), k, flat=True)
def balcony(F, a, b, y, c, bars):
    F.slab(a, b, y - .12, y, 0, .75, *W_(c)); s = F.s
    if s.lod > 1: F.slab(a, b, y, y + .95, .7, .75, S, M(bars)); return
    [F.slab(a, b, y + h, y + h + .05, .7, .75, S, M(bars)) for h in (.12, .5, .95)]; n = max(2, round((b - a) / (.16 if s.fine and s.lod == 0 else .5)))
    [F.slab(a + (b - a) * j / n - .015, a + (b - a) * j / n + .015, y, y + .95, .7, .74, S, M(bars), skip='tb') for j in range(n + 1)]; [F.slab(x - .02, x + .02, y, y + .98, 0, .75, S, M(bars), skip='t') for x in (a, b)]
def row(F, L, y, r, q, h):
    """한 층의 창 줄"""
    if not r: return
    n, w, sill, wh, k = (*r, '')[:5]; fr, gl = q.get('fr', '#c9cbc8'), q.get('gl', '#3f5a58')
    if k == 'g': pane(F, L * (1 - w) / 2, L * (1 + w) / 2, y + sill, y + sill + wh, fr, gl, n, False); return
    for j in range(n):
        c = L * (j + .5) / n
        if k == 'o': disc(F, c, y + sill + wh / 2, w / 2, fr, gl)
        elif k == 'a': disc(F, c, y + sill + wh - w / 2, w / 2, fr, gl, y + sill)
        elif k == 'b' and j != n // 2: pane(F, c - .7, c + .7, y + .95, y + 2.25, fr, gl, 2)
        else: pane(F, c - w / 2, c + w / 2, y + sill, y + sill + wh, fr, gl, 3 if w > 2.3 else 2 if w > .9 else 1, k == '')
        if k == 'B' or k == 'b' and j == n // 2: balcony(F, c - w / 2 - .25, c + w / 2 + .25, y + .05, q.get('bal', '#b9bbb8'), q.get('bars', '#8f9594'))
def dress(F, L, y, y0, q, face, i=0):
    """벽 한 면: 층마다 색과 창"""
    H = q['H']; C = q['wall'] if isinstance(q['wall'], (list, tuple)) else [q['wall']] * len(H); rows = q.get(face, q.get('*')); t = y; pil = q.get('open') and face in q['open']
    for v, h in enumerate(H):
        if not (v == 0 and pil):
            F.rect(-.02, L + .02, t if v else y0, t + h, *W_(C[min(v, len(C) - 1)]), .02, step=3); rows and row(out(F, .02), L, t, rows[min(v, len(rows) - 1)], q, h)
        if v and q.get('line') and F.s.lod < 2: F.slab(-.04, L + .04, t - .12, t + .12, 0, .08, S, M(q['line']))
        t += h
    if L > 3 and not pil: F.slab(-.05, L + .05, y0, y + .2, 0, .07, *W_('#8d8b85'))
def flatroof(s, a, b, t, q):
    c = q.get('cop', C0(q)); p = q.get('par', .7)
    for x0, z0, x1, z1 in ((-a - .1, -b - .1, a + .1, -b + .18), (-a - .1, b - .18, a + .1, b + .1), (-a - .1, -b, -a + .18, b), (a - .18, -b, a + .1, b)): s.box((x0, t - .15, z0), (x1, t + p, z1), *W_(c), skip='b', step=4)
    s.quad([(-a, t, -b), (a, t, -b), (a, t, b), (-a, t, b)], (0, 1, 0), S, M(q.get('roof', '#8f8d86')), step=3)
    for x, z, w, l, h, k in q.get('top', ()): s.box((a * x - w / 2, t, b * z - l / 2), (a * x + w / 2, t + h, b * z + l / 2), *W_(k), step=3)
def C0(q): return q['wall'][-1] if isinstance(q['wall'], (list, tuple)) else q['wall']
def pilotis(s, a, b, y, y0, q):
    """1층이 트인 건물: 기둥, 안쪽 벽, 위층 바닥 밑면"""
    h = q['H'][0]; c = q.get('col', '#a5a49f'); m = q.get('core', .45); r = q.get('colw', .5)
    s.quad([(-a, y + h, -b), (a, y + h, -b), (a, y + h, b), (-a, y + h, b)], (0, -1, 0), S, M('#6b6a66'), step=3); s.quad([(-a, y + .03, -b), (a, y + .03, -b), (a, y + .03, b), (-a, y + .03, b)], (0, 1, 0), 'concrete', P_('#77756f'), step=3)
    n = max(2, round(2 * b / q.get('bay', 5.))); [s.box((x - r / 2, y0, z - r / 2), (x + r / 2, y + h, z + r / 2), S, M(c), skip='tb', step=3) for z in (-b + r / 2 + (2 * b - r) * j / n for j in range(n + 1)) for x in ((-a + r / 2, 0., a - r / 2) if a > 7 else (-a + r / 2,))]
    s.box((a - 2 * a * m, y0, -b + .3), (a - .02, y + h, b - .3), *W_(q.get('inner', '#5d5b57')), skip='tb', step=3); s.box((-a, y0, -b), (a, y + .02, b), 'concrete', P_('#7d7972'), skip='tb', step=4)
def sides(s, a, b): return {'s': Face(s, (-a, 0, -b), (1, 0), (0, -1)), 'n': Face(s, (a, 0, b), (-1, 0), (0, 1)), 'e': Face(s, (a, 0, -b), (0, 1), (1, 0)), 'w': Face(s, (-a, 0, b), (0, -1), (-1, 0))}
def build(name):
    def f(s, w, l, F, y, y0):
        q = Q[name]; a, b = w / 2, l / 2; f_ = sides(s, a, b); H = q['H']; t = y + sum(H)
        for k, L in (('s', w), ('n', w), ('e', l), ('w', l)): dress(f_[k], L, y, y0, q, k)
        q.get('open') and pilotis(s, a, b, y, y0, q); k, rh = q.get('kind', 'flat'), q.get('rh', 1.6); R, W = q.get('roof', '#8f8d86'), M(C0(q)); o = q.get('eave', .5)
        if k == 'gable': peak(s, -a, 0, a, -b, b, t, t + rh, t, W, R, R, o)
        elif k == 'ridge': ridge(s, -a, a, -b, b, t, rh, R, W, R, o)
        elif k == 'hip': hip(s, -a, a, -b, b, t, rh, R, o, 1., rib=False)
        elif k == 'skirt': skirt(s, a, b, t, rh, q.get('skirt', '#7f8588'), R, q.get('inset', 1.1)); [s.box((a * x - w_ / 2, t + rh, b * z - l_ / 2), (a * x + w_ / 2, t + rh + h_, b * z + l_ / 2), *W_(c_), step=3) for x, z, w_, l_, h_, c_ in q.get('top', ())]
        else: flatroof(s, a, b, t, q)
        if 'sun' in q: x0, x1, z0, z1 = q['sun']; sun(s, a * x0, a * x1, b * z0, b * z1, t + .5, t + .8)
        'more' in q and q['more'](s, f_, a, b, y, y0, t, q)
    return f
def skirt(s, a, b, t, h, c, roof, d):
    """평지붕 둘레를 비스듬히 두른 지붕 치마"""
    e = .25; A = [(-a - e, -b - e), (a + e, -b - e), (a + e, b + e), (-a - e, b + e)]; B = [(-a + d, -b + d), (a - d, -b + d), (a - d, b - d), (-a + d, b - d)]
    for i in range(4): p, q, r, u = A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]; s.quad([(p[0], t, p[1]), (q[0], t, q[1]), (r[0], t + h, r[1]), (u[0], t + h, u[1])], (p[0] + q[0], d * 2, p[1] + q[1]), S, M(c), step=2)
    s.quad([(x, t + .02, z) for x, z in A], (0, -1, 0), S, M('#77797a'), step=4); s.quad([(x, t + h - .05, z) for x, z in B], (0, 1, 0), S, M(roof), step=3)

# --- 한 건물에만 있는 것 ---
def flats(s, f, a, b, y, y0, t, q):
    """30.10km 네 동: 위 두 층 모서리의 짙은 판, 가운데 분홍빛 띠"""
    for k, L in (('e', 2 * b), ('w', 2 * b)):
        F = f[k]; [F.rect(p, r, y + 5.4, t - .02, *W_('#4b4b50'), .025, step=3) for p, r in ((-.02, L * .22),)]; F.rect(L * .79, L + .02, y + 5.4, y + 8.1, *W_('#4b4b50'), .025, step=3); F.rect(L * .28, L * .47, y + 2.7, t - .02, *W_('#a0908b'), .025, step=3)
    for k in 'sn': F = f[k]; F.rect(-.02, 2.2, y + 5.4, t - .02, *W_('#4b4b50'), .025, step=3)
def office(s, f, a, b, y, y0, t, q):
    """30.20km 교육지원청: 강 쪽 끝의 짙은 승강기 탑, 분홍 난간벽의 꺾인 바깥 계단, 꼭대기 층의 이어진 창과 분홍 띠"""
    P = P_('#a57f7a'); F = f['s']; [f[k].slab(-.1, L + .1, t - .5, t + .75, 0, .28, S, P) for k, L in (('s', 2 * a), ('w', 2 * b), ('e', 2 * b))]; [f[k].slab(-.05, L + .05, y + 7., y + 7.35, 0, .12, S, P) for k, L in (('s', 2 * a), ('w', 2 * b), ('e', 2 * b))]
    s.box((-a + .8, y0, -b - 3.4), (-a + 3.6, t + 2.6, -b), S, M('#3b4244'), step=3); pane(Face(s, (-a + .8, 0, -b - 3.4), (1, 0), (0, -1)), .3, 1.6, y + 3.8, t + .6, '#5d676a', '#6d8788', 1, False)
    pane(out(F, .02), 4.4, 2 * a - .8, y + 7.7, y + 9.8, '#6b7173', '#556067', 6, False)
    z0, z1 = -b - 1.7, -b - .05; x0, x1 = -a + 4.6, a - 4.2
    for (u, p), (v, r) in (((x1, y + .1), (x0, y + 3.6)), ((x0, y + 3.6), (x1, y + 3.7)), ((x1, y + 3.7), (x0, y + 7.2))):
        if abs(p - r) < .5: s.box((x1 - .1, y + 3.45, z0), (x1 + 1.2, y + 3.65, z1), S, P, step=3); continue
        d = 0 if p < y + 1 else -1.65; Z0, Z1 = z0 + d * 0, z1; s.quad([(u, p, Z0), (v, r, Z0), (v, r, Z1), (u, p, Z1)], (0, 1, 0), S, M('#8d8a86'), step=3); s.quad([(u, p - .25, Z0), (v, r - .25, Z0), (v, r - .25, Z1), (u, p - .25, Z1)], (0, -1, 0), S, M('#8d8a86'), step=3); s.quad([(u, p - .25, Z0), (v, r - .25, Z0), (v, r + 1.05, Z0), (u, p + 1.05, Z0)], (0, 0, -1), S, P, step=3); s.quad([(u, p - .25, Z0 + .12), (v, r - .25, Z0 + .12), (v, r + 1.05, Z0 + .12), (u, p + 1.05, Z0 + .12)], (0, 0, 1), S, P, step=3)
    for h in (3.55, 7.15): s.box((x0 - 1.3, y + h - .2, z0), (x0 + .2, y + h, z1), S, P, step=4); s.box((x0 - 1.3, y + h, z0), (x0 + .2, y + h + 1.05, z0 + .12), S, P, step=4); post(s, x0 - .6, z0 + .2, y0, y + h, .3, '#a57f7a')
def gym(s, f, a, b, y, y0, t, q):
    """30.29km 흰 건물: 왼쪽 끝의 계단벽, 가운데 앞에 붙은 낮은 붉은 벽돌 동, 오른쪽 위의 파란 유리 칸"""
    F = f['w']; L = 2 * b; s.box((-a - 2.6, y0, b - 17.), (-a, y + 6.6, b - 6.), *W_('#8a4c40'), step=2); G = Face(s, (-a - 2.6, 0, b - 6.), (0, -1), (-1, 0)); [pane(G, x, x + 1.3, y + h, y + h + 1.2, '#d9dad6', '#4a5c60', 1) for x in (1.2, 5., 8.4) for h in (1.1, 4.4)]
    [F.slab(x, x + .18, y + .4, t, 0, .2, S, M('#c9ccca')) for x in (4.8, 17.6)]; pane(out(F, .02), 18.4, 21., y + 1.2, t - .8, '#cfd4d3', '#6f93a4', 2, False); pane(out(F, .02), 27.4, 29.8, y + 1.2, t - .8, '#cfd4d3', '#6f93a4', 2, False); [pane(out(F, .02), 21.8, 26.6, y + h, y + h + 1.7, '#55595b', '#52636b', 4, False) for h in (1.2, 4.9, 8.6)]
    for v in range(3): h = y + 1.2 + 3.6 * v; F.s.quad([F.at(.6, h, .05), F.at(4.2, h + 2.4, .05), F.at(4.2, h + 3.1, .05), F.at(.6, h + .7, .05)], (F.n[0], 0, F.n[1]), S, M('#4d565a'), flat=True)
def school(s, f, a, b, y, y0, t, q):
    """30.34km 학교 건물: 주차장 위에 뜬 노란 벽돌 세 층, 위 두 층의 붉은 벽돌 띠, 짙은 회색 골판 테두리 둘"""
    F = f['w']; L = 2 * b; Z = M('#4f575c')
    for v in (1, 2, 3): h = y + 3.1 + 3.5 * v - .75; F.rect(0, L, h, h + 1.15, *W_('#8b4c3b'), .03, step=3)
    for p, r, u0, u1 in ((.0, 10.5, 3.1, 13.6), (17., 43., 6.7, 13.6), (50., L, 3.1, 13.6)):
        [F.slab(x, x + 1.1, y + u0, y + u1 + .6, 0, .7, S, Z) for x in (p, r - 1.1)]; F.slab(p, r, y + u0, y + u0 + 1.05, 0, .7, S, Z); F.slab(p, r, y + u1 - .3, y + u1 + .6, 0, .7, S, Z)
        if s.fine and s.lod < 2: [F.slab(x, x + .04, y + u0, y + u0 + 1.05, .7, .73, S, M('#3e464a')) for x in [p + .5 * j for j in range(1, int((r - p) / .5))]]
    for v in (1, 2, 3):
        for j in range(16): x = L * (j + .5) / 16; pane(out(F, .05), x - 1.15, x + 1.15, y + 3.1 + 3.5 * (v - 1) + .85, y + 3.1 + 3.5 * (v - 1) + 2.55, '#4a5054', '#4d7fa6', 3, True)
    [F.slab(x - .07, x + .07, y + .2, t, .05, .2, S, M('#b9b3a6')) for x in (13.8, 30., 46.6)]
def deck(s, f, a, b, y, y0, t, q):
    """30.48km 주차 건물: 구멍 뚫린 흰 판을 두른 앞면, 가운데 드나드는 트인 칸, 옆면은 트인 층과 풀빛 막"""
    F = f['w']; L = 2 * b; W = M('#cfd2d0'); D = M('#6d7476'); K = M('#34393b')
    F.rect(0, L, y, t, S, K, .03, step=3)
    for p, r, u in ((0., 15.2, y0 - y), (15.2, 20.6, 4.2), (20.6, L, y0 - y)):
        F.slab(p, r, y + u, t, .1, .3, S, W); n = int((r - p) / 1.2)
        if s.fine and s.lod < 2: [F.rect(p + 1.2 * j + .1, p + 1.2 * j + .22, y + max(u, 0) + .3, t - .2, S, M('#a9adac'), .31, flat=True) for j in range(n)]; [F.slab(p, r, y + h - .02, y + h + .02, .3, .32, S, M('#aeb2b1')) for h in (2.4, 4.8, 7.2) if h > u]
    for k, M_ in (('s', 2 * a), ('n', 2 * a)):
        G = f[k]
        for v in range(3): h = y + 3.1 * v; G.rect(0, M_, h + 1.1, h + 2.8, S, K, .04, step=4); G.slab(0, M_, h - .1 if v else y0, h + 1.05, 0, .12, S, M('#7fa58f' if v else '#a7a6a0')); [G.slab(x, x + .25, h, h + 3.1, 0, .14, S, D) for x in [M_ * j / 9 for j in range(10)]]
def ramp(s, w, l, F, y, y0):
    """30.50km 주차 건물 옆 오르막: 하늘색 강관 기둥과 연두 들보"""
    a, b = w / 2, l / 2; B, G = M('#87a9c0'), M('#9dbb9b'); n = 4
    for j in range(n + 1): x = -a + w * j / n; h = y + 1.2 + 4.8 * j / n; [post(s, x, z, y0, y + 7.4, .42, '#87a9c0') for z in (-b, b)]; s.box((x - .12, h - .5, -b), (x + .12, h - .15, b), S, G, step=4)
    for h0, h1 in ((1.2, 6.), (6.9, 7.2)):
        for z in (-b, b): s.bar((-a, y + h0 - .3, z), (a, y + h1 - .3, z), .22, .4, S, G)
    s.quad([(-a, y + 1.2, -b), (a, y + 6., -b), (a, y + 6., b), (-a, y + 1.2, b)], (0, 1, 0), S, M('#7c7e7b'), step=3); s.quad([(-a, y + 1., -b), (a, y + 5.8, -b), (a, y + 5.8, b), (-a, y + 1., b)], (0, -1, 0), S, M('#8d908c'), step=3); [s.bar((-a, y + 2.1, z), (a, y + 6.9, z), .08, .5, S, M('#c5cac6')) for z in (-b, b)]
def county(s, f, a, b, y, y0, t, q):
    """30.54km 군청 앞동: 흰 돌 벽에 층마다 이어진 파란 유리 띠"""
    F = out(f['w'], .02); L = 2 * b
    for h, u, n in ((.4, 2.6, 14), (4.3, 1.9, 18), (6.7, 1.1, 22)): pane(F, .6, L - .6, y + h, y + h + u, '#7f969e', '#3f7089', n, False)
    [pane(F, x, x + 3., y + 10.4, y + 12.6, '#8a8f90', '#5b666b', 3) for x in [1.2 + 4.1 * j for j in range(10)]]; f['w'].slab(-.1, L + .1, t + .4, t + .75, 0, .5, S, M('#a3a5a1')); f['w'].slab(-.05, L + .05, y + 3.6, y + 4., 0, 1.3, S, M('#b7b8b2'))
def annex(s, f, a, b, y, y0, t, q):
    """30.57km 군청 큰 동: 작은 네모 창이 고르게 난 돌 벽, 앞동과 만나는 자리의 짙은 파란 유리 계단탑"""
    s.box((-a - .6, y0, b - 4.6), (-a + 4., t + 3.4, b + .6), S, M('#2f4256'), step=3); G = Face(s, (-a - .6, 0, b + .6), (0, -1), (-1, 0)); [pane(G, .3, 4.9, y + .6 + 3.6 * v, y + 3.8 + 3.6 * v, '#4d6076', '#3b5878', 4, False) for v in range(5)]
def carport(s, w, l, F, y, y0):
    """30.56km 군청 길가의 태양광 차고: 뒤가 높고 앞으로 휘어 내린 판, 짙은 회색 강관 기둥"""
    a, b = w / 2, l / 2; n = 6 if s.fine else 3; P = [(-a + w * j / n, y + 2.6 + 1.5 * math.sin(math.pi / 2 * j / n)) for j in range(n + 1)]; G = '#5d6467'
    for (p, u), (r, v) in zip(P, P[1:]):
        for m, c, e in ((1, '#33455c', .12), (-1, '#8b9194', 0.)): s.quad([(p, u + e, -b), (r, v + e, -b), (r, v + e, b), (p, u + e, b)], (-(v - u) * m, (r - p) * m, 0), S, M(c), step=3)
        if s.fine: s.bar((r, v + .14, -b), (r, v + .14, b), .05, .03, S, M('#a9b2b8'))
    m = round(l / (1.7 if s.fine else 5.)); [s.bar((p, u + .14, z), (r, v + .14, z), .05, .03, S, M('#a9b2b8')) for z in [-b + l * j / m for j in range(m + 1)] for (p, u), (r, v) in zip(P, P[1:])]
    k = round(l / 6.); [(post(s, x, z, y0, y + h, .24, G), s.bar((-a + .3, y + 2.6, z), (a - .3, y + 3.9, z), .16, .22, S, M(G))) for z in [-b + .4 + (l - .8) * j / k for j in range(k + 1)] for x, h in ((-a * .55, 3.3), (a * .7, 3.9))]
def eaves(c, y1, d=1., col='#4b4541'):
    """앞면 1층 위에 두른 기와 처마"""
    def f_(s, f, a, b, y, y0, t, q):
        F = f['w']; L = 2 * b; s.quad([F.at(-.2, y + y1, d), F.at(L + .2, y + y1, d), F.at(L + .2, y + y1 + .7, 0), F.at(-.2, y + y1 + .7, 0)], (F.n[0], 1.4, F.n[1]), S, M(c), step=2); F.slab(-.2, L + .2, y + y1 - .14, y + y1, 0, d, S, M(col))
    return f_
def louvre(s, f, a, b, y, y0, t, q):
    """30.75km 단층 가게: 짙은 갈색 나무 살을 세로로 촘촘히 댄 앞면, 큰 창 셋"""
    for k, L in (('w', 2 * b), ('s', 2 * a), ('n', 2 * a)):
        F = f[k]; n = round(L / (.16 if s.fine and s.lod == 0 else .6)); D = ((2., 6.6), (9.2, 13.2), (14.6, 18.6)) if k == 'w' else ()
        for p, r in D: pane(out(F, .03), p, r, y + .4, y + 2.5, '#3a3430', '#33423f', 3, False)
        for j in range(n + 1):
            x = L * j / n; g = any(p - .05 < x < r + .05 for p, r in D); F.slab(x - .035, x + .035, y + (2.65 if g else -.2), t + (.35 if j % 3 else .55), .03, .13, S, M(('#4a3a30', '#5a483b', '#3f322a')[j % 3]), skip='b')
def awn(c, y1, d=1.1):
    def f_(s, f, a, b, y, y0, t, q): F = f['w']; L = 2 * b; s.quad([F.at(.2, y + y1, d), F.at(L - .2, y + y1, d), F.at(L - .2, y + y1 + .6, .03), F.at(.2, y + y1 + .6, .03)], (F.n[0], 1.2, F.n[1]), S, M(c), step=3); s.quad([F.at(.2, y + y1 - .02, d), F.at(L - .2, y + y1 - .02, d), F.at(L - .2, y + y1 + .58, .03), F.at(.2, y + y1 + .58, .03)], (-F.n[0], -1.2, -F.n[1]), S, M(c), step=3); F.slab(.2, L - .2, y + y1 - .25, y + y1, d - .03, d, S, M(c))
    return f_
def arches(s, f, a, b, y, y0, t, q):
    F = out(f['w'], .02); [disc(F, 1.5 + 1.35 * j, y + 4.6, .48, '#8d8478', '#4c4a45', y + 3.6) for j in range(3)]; pane(F, 6.4, 8.4, y + 3.7, y + 5.3, '#6a5f55', '#4c5a58', 2)
def band(s, f, a, b, y, y0, t, q):
    """30.46km 묵은 2층집: 2층 바닥에 두른 콘크리트 난간"""
    for k, L in (('w', 2 * b), ('s', 2 * a)): F = f[k]; F.slab(-.9, L + .9, y + 2.6, y + 2.8, 0, 1., *W_('#aaa598')); F.slab(-.9, L + .9, y + 2.8, y + 3.5, .9, 1., *W_('#b9b3a4'))
def curtain(s, f, a, b, y, y0, t, q):
    """30.85km 흰 1층 위의 옥빛 유리벽"""
    for k, L in (('w', 2 * b), ('s', 2 * a)):
        F = out(f[k], .03); n = max(3, round(L / 1.8))
        for v in range(int((t - y - 3.6) / 1.75)): h = y + 3.7 + 1.75 * v; [F.rect(L * j / n, L * (j + 1) / n, h, h + 1.75, S, dim(('#3d8078', '#468a81', '#35756e')[(j * 5 + v * 3) % 7 % 3], .75), .0, flat=True) for j in range(n)]; s.lod < 2 and F.slab(0, L, h - .04, h + .04, 0, .07, S, M('#4d6460'))
        s.lod < 2 and [F.slab(L * j / n - .04, L * j / n + .04, y + 3.7, t - .1, 0, .07, S, M('#4d6460')) for j in range(n + 1)]
    F = out(f['w'], .02); F.rect(1.1, 6.6, y + .3, y + 2.7, S, M('#35393a'), .03, flat=True); pane(F, 7.4, 12.6, y + .3, y + 2.7, '#3a3f40', '#3c4a49', 3, False)
def hotel(s, f, a, b, y, y0, t, q):
    """30.92km 흰 여섯 층: 창 줄 사이의 도드라진 세로 기둥과 창 밑의 새김띠, 1층 오른쪽의 트인 차고"""
    F = f['w']; L = 2 * b; W = P_('#cdcbc6')
    if s.lod < 2: [F.slab(L * j / 6 - .22, L * j / 6 + .22, y + 5.6, t, 0, .16, S, W) for j in range(7)]; [F.slab(L * (j + .5) / 6 - 1.0, L * (j + .5) / 6 + 1.0, y + 5.35 + 3. * v, y + 5.8 + 3. * v, 0, .1, *W_('#bdbbb4')) for v in range(1, 5) for j in range(6)]
    F.slab(0, L * .3, y + 2.95, y + 5.1, 0, .25, S, W); F.slab(L * .34, L, y + 2.95, y + 5.1, 0, .5, S, W); [pane(out(F, .02), x, x + .7, y + 1.3, y + 1.9, '#3a3f42', '#2f3a3c', 1) for x in (.9, 2.6)]; [F.rect(p, r, y, y + 2.7, S, M('#33363a'), .04, flat=True) for p, r in ((5., 6.9), (7.6, 10.3), (10.9, 13.6), (14.2, 16.9))]; [F.slab(x, x + .5, y, y + 1., .04, .1, S, M('#c9a227')) for x in (7.1, 10.35, 13.65)]
def towers(s, f, a, b, y, y0, t, q):
    for k in 'sn': [f[k].rect(-.02, 2 * a + .02, y + 2.8 * v - .35, y + 2.8 * v + .35, *W_('#b9b5ab'), .03, step=3) for v in (1, 2)]; [f[k].rect(x - .3, x + .3, y0, t, *W_('#b9b5ab'), .03, step=3) for x in (.28, a * .72, a * 1.28, 2 * a - .28)]
    """30.99km 갈색 벽돌 연립: 둥근 계단탑 둘, 층마다 이어진 흰 띠 발코니와 가는 난간"""
    F = f['w']; L = 2 * b; n = 14 if s.fine else 8
    for v in range(3): F.slab(0, L, y + 2.8 * v - (.2 if v else 0), y + 2.8 * v + .12, 0, .9, *W_('#b9b5ab')); v and [F.slab(0, L, y + 2.8 * v + h, y + 2.8 * v + h + .05, .84, .9, S, M('#5a5450')) for h in (.4, .95)]
    if s.fine and s.lod == 0: [F.slab(L * j / 170 - .015, L * j / 170 + .015, y + 2.8 * v + .1, y + 2.8 * v + .98, .85, .88, S, M('#5a5450'), skip='tb') for v in (1, 2) for j in range(171)]
    for x in (L * .3, L * .68):
        c = F.at(x, 0, .3); r = 1.35; A = [(c[0] + r * math.cos(math.tau * j / n), c[2] + r * math.sin(math.tau * j / n)) for j in range(n)]; prism(s, A, y0, t + 1.5, '#6b4a3c', '#4a3c36'); G = out(F, 1.67); [pane(G, x - .25, x + .25, y + h, y + h + .7, '#8d8a84', '#30383a', 1, False) for h in (3.6, 6.4, 8.6)]; G.rect(x - .55, x + .55, y, y + 2.1, S, M('#2e2a28'), .01, flat=True)
    skirt(s, a, b, t, 1.1, '#3f4143', q['roof'], 1.2)
def stepped(s, f, a, b, y, y0, t, q):
    """31.02km 갈색 널벽 집: 흰 나무 윗층과 앞을 보는 박공, 오른쪽의 바깥 계단"""
    F = f['w']; L = 2 * b; F.rect(0, L, y + .8, y + 4.3, *W_('#4d382c'), .04, step=2); F.slab(6., L - 1., y + 3.2, y + 4.4, 0, .35, *W_('#5e4032')); [pane(out(F, .05), p, r, y + 1.5, y + 2.9, '#3a302a', '#3c4442', 3) for p, r in ((1., 4.), (6.8, 10.), (11., 14.4))]; F.rect(L - 4.4, L - 2.6, y + .8, y + 3.2, S, M('#26292a'), .06, flat=True)
    if s.lod < 2: n = max(6, round(L / .4)) if s.fine else 8; [F.slab(L * j / n - .02, L * j / n + .02, y + .8, y + 3.2, .04, .07, S, M('#3b2a21')) for j in range(n)]
    for j in range(7): F.slab(L - 4.7, L - 2.3, y - .5, y + .7 - .19 * j, .3 * j, .3 * (j + 1), S, M('#54443a'))
    g = [F.at(3.4, t, .5), F.at(13., t, .5), F.at(8.2, t + 2.7, .5)]; s.quad([g[0], g[1], g[2], g[2]], (F.n[0], 0, F.n[1]), *W_('#c3c0b8'), step=2); G = out(F, .52); disc(G, 8.2, t + 1.2, .35, '#e3e2dc', '#4a5654', t + .6)
    for p in (0, 1): e = g[p]; bk = (-F.n[0] * 7., -F.n[1] * 7.); s.quad([e, g[2], (g[2][0] + bk[0], g[2][1], g[2][2] + bk[1]), (e[0] + bk[0], e[1], e[2] + bk[1])], (F.u[0] * (-1 if p == 0 else 1), 1.6, F.u[1] * (-1 if p == 0 else 1)), S, M('#3f4346'), step=2)
def portholes(s, f, a, b, y, y0, t, q):
    F = out(f['w'], .02); L = 2 * b; [disc(F, L - 1.3, h, .5, '#8f8d86', '#4a5a58') for h in (y + 5., y + 8.)]; f['w'].slab(-.1, L + .1, y + 3., y + 3.2, 0, 1., S, M('#a8675a')); f['w'].slab(0, L, y + 3.2, y + 4., 0, .25, *W_('#c5c4be'))
def police(s, f, a, b, y, y0, t, q):
    """31.07km 새 관공서: 흰 벽에 살구색 세로 판이 창 사이마다 선 위 세 층"""
    for k, L in (('w', 2 * b), ('s', 2 * a), ('n', 2 * a)):
        F = f[k]; n = round(L / 2.6)
        for v in range(3): [F.slab(L * (j + .5) / n - .42 + (.35 if (j + v) % 2 else 0), L * (j + .5) / n + .42 + (.35 if (j + v) % 2 else 0), y + 4.4 + 3.7 * v + .5, y + 4.4 + 3.7 * v + 3., .02, .14, S, M('#c98a72')) for j in range(n)]
def bluewing(s, f, a, b, y, y0, t, q):
    for k, L in (('w', 2 * b), ('s', 2 * a), ('n', 2 * a)):
        F = out(f[k], .03); n = max(3, round(L / 1.6)); pane(F, .3, L - .3, y + 4., t - .5, '#5d7f92', '#2f6f96', n, False); s.lod < 2 and [F.slab(.3, L - .3, y + h - .03, y + h + .03, 0, .08, S, M('#5d7f92')) for h in (5.8, 7.6, 9.4)]
W4 = (3, 1.6, .95, 1.4)
Q = {
 'flats': dict(H=[2.7] * 4, wall=['#4d4b4c', '#bfae90', '#bfae90', '#bfae90'], gl='#4b6e66', bars='#9ea4a4', w=[(4, 1.6, .9, 1.35), (4, 2.6, .5, 1.9, 'b')], e=[(4, 1.6, .9, 1.35), (4, 2.6, .5, 1.9, 'b')], s=[None, (1, .8, 1., 1.1)], n=[(1, 1.4, .9, 1.3)], kind='skirt', rh=1.1, skirt='#8b9294', roof='#4f9a78', top=[(0, .1, 3., 4.4, 1.3, '#a9a79d')], more=flats),
 'office': dict(H=[3.6, 3.6, 3.9], wall=['#7d4a3c', '#7d4a3c', '#96584a'], fr='#d3d3ce', gl='#55676b', w=[(11, 2.6, 1., 1.7), (11, 2.6, 1., 1.7), (11, 3.2, .9, 1.7)], e=[(11, 2.6, 1., 1.7)], s=[None], n=[(3, 2.4, 1., 1.6)], roof='#4b948c', cop='#a57f7a', more=office),
 'gym': dict(H=[3.7] * 3, wall='#c8c7c2', w=[None], s=[(2, 1.8, 1.1, 1.4)], n=[None], e=[(6, 1.8, 1.1, 1.4)], roof='#c7c5bd', top=[(.2, -.3, 9., 12., 1.6, '#8f9699'), (.1, .7, 9., 7., .5, '#4f6a55')], more=gym),
 'school': dict(H=[3.1, 3.5, 3.5, 3.5], wall='#ad8042', open='w', core=.35, bay=7., col='#a5a49f', colw=.7, w=[None], s=[None], n=[(3, 1.6, 1., 1.6)], e=[(13, 2.2, .9, 1.7)], roof='#c4c7c7', cop='#5a6267', sun=(-.45, .8, -.45, .45), more=school),
 'grey4': dict(H=[3.3, 3.2, 3.2, 3.2], wall=['#33353a', '#9b9995', '#9b9995', '#9b9995'], open='w', core=.4, bay=5.2, col='#2f3134', line='#3a3c40', fr='#2f3236', gl='#4f8f82', w=[None, (2, 3.8, .7, 1.7), (2, 3.8, .7, 1.7), (1, 5.4, .5, 2.2)], s=[(3, 1.2, 1., 1.2)], roof='#c9c8c3', cop='#33353a', top=[(.3, .3, 4., 4., 2.2, '#9b9995')]),
 'arch': dict(H=[3., 3.], wall='#b7b09c', fr='#6a5f55', w=[(2, 2.2, .7, 1.6), None], s=[(2, 1.4, .9, 1.3)], kind='ridge', rh=1.9, roof='#5d5f5e', eave=.8, more=arches),
 'black': dict(H=[2.8, 2.7], wall='#33373a', fr='#d5d7d4', gl='#6e8a86', w=[(2, 4., .4, 1.9), (3, 2.6, .8, 1.4)], s=[(3, 2., .8, 1.5)], kind='ridge', rh=1., roof='#4a4d4f', eave=.25),
 'tile2': dict(H=[3.2, 3.2], wall='#a39c8f', line='#8d877b', fr='#d0d1cd', gl='#4f7d74', w=[(2, 3.8, .4, 2.3, 'f'), (2, 2.4, .8, 1.6)], s=[(2, 1.5, 1., 1.3)], roof='#3a3f45', cop='#5a5c5c', more=awn('#28356b', 2.75)),
 'old2': dict(H=[2.8, 2.7], wall=['#a89c86', '#9a8a7d'], fr='#c9cbc8', w=[(3, 1.2, 1., 1.1), (3, 2.2, .8, 1.4)], s=[(2, 1.2, 1., 1.1)], kind='ridge', rh=1.3, roof='#5b4f46', eave=.6, more=band),
 'annex2': dict(H=[2.6, 2.5], wall=['#2f6b57', '#3f7d9b'], fr='#c9cbc8', w=[(2, 2., .5, 1.7), (4, 1.8, .7, 1.4)], roof='#5b8fb8', kind='ridge', rh=.8, eave=.7),
 'deck': dict(H=[3.1] * 3, wall='#8b8d8a', w=[None], s=[None], n=[None], e=[None], roof='#c9cbc8', cop='#c9cbc8', par=.5, more=deck),
 'county': dict(H=[3.8, 3.4, 3., 3.4], wall='#b7b5ad', w=[None], s=[None, (3, 1.4, 1., 1.6)], n=[None, (3, 1.4, 1., 1.6)], e=[(11, 1.6, 1., 1.6)], roof='#7d868b', cop='#b7b5ad', more=county),
 'annex': dict(H=[3.6] * 5, wall='#aaa598', fr='#6f7476', gl='#38444a', w=[(8, 1.5, 1., 1.5)], s=[(5, 1.5, 1., 1.5)], n=[(5, 1.5, 1., 1.5)], e=[(8, 1.5, 1., 1.5)], roof='#3f5148', cop='#8d897d', sun=(-.85, .85, -.92, .92), more=annex),
 'wing': dict(H=[3.6] * 5, wall='#aaa598', fr='#6f7476', gl='#38444a', **{'*': [(7, 1.5, 1., 1.5)]}, roof='#4b8f7b', cop='#8d897d', sun=(-.9, .1, -.9, .9)),
 'orange': dict(H=[2.9, 3., 1.9], wall=['#6a5a4c', '#c1bbb0', '#c1bbb0'], fr='#d0d1cd', gl='#4b5e5c', w=[(3, 2.6, .4, 2., 'f'), (3, 2.4, .8, 1.6), (4, 1.3, .5, 1.)], s=[(2, 1.6, .7, 1.2)], kind='gable', rh=1.5, roof='#d9824a', eave=.4, more=eaves('#4a423d', 2.5, 1.2)),
 'granite': dict(H=[3.1] * 3, wall='#a99c93', line='#94887f', fr='#c9cbc8', gl='#4b776c', w=[(3, 3., .8, 1.6)], n=[(3, 1.4, 1., 1.3)], s=[(3, 1.4, 1., 1.3)], roof='#6d6e6b', cop='#a99c93', top=[(.4, 0, 4., 4., 2.2, '#a99c93')]),
 'hall': dict(H=[3., 3.], wall='#c9c7c0', line='#bdbbb3', fr='#d5d6d2', gl='#3f7f6e', w=[(3, 1.6, 1., 1.3), (3, 3.2, .7, 1.6)], s=[(2, 1.4, 1., 1.2)], n=[(2, 2.6, .4, 2.1, 'f'), (2, 2.4, .7, 1.6)], roof='#c4c3bd', cop='#bdb9ae', par=1.1),
 'louvre': dict(H=[3.4], wall='#3e322b', w=[None], s=[None], n=[None], e=[(3, 1.4, 1., 1.2)], roof='#c6c6c1', cop='#4a3a30', par=.3, more=louvre),
 'mauve5': dict(H=[2.9] * 5, wall='#9d9291', line='#8b8180', fr='#d3d4d0', gl='#4b7f74', bal='#cbc9c2', bars='#cbc9c2', w=[(4, 1.8, .9, 1.4), (4, 1.8, .5, 1.9, 'B')], n=[None, (6, 1.6, .9, 1.4)], s=[None, (4, 1.4, .9, 1.4)], roof='#5b8f7b', cop='#cbc9c2', par=1.1, top=[(.2, .1, 5., 6., 2.4, '#cbc9c2')]),
 'glass': dict(H=[3.6, 3.5, 3.5], wall=['#c9c8c2', '#8f9794', '#8f9794'], w=[None], s=[None], n=[None, (3, 1.4, 1., 1.3)], e=[(3, 1.4, 1., 1.3)], roof='#5b8f7b', cop='#c9c8c2', more=curtain),
 'diner': dict(H=[3.1, 3., 2.3], wall=['#6f5347', '#b9b4aa', '#5d534c'], fr='#c9cbc8', gl='#4b5f5a', bal='#c3c0b8', bars='#c3c0b8', w=[(3, 2.8, .6, 1.8), (3, 3., .8, 1.6), (3, 2.2, .6, 1.3)], kind='hip', rh=1.4, roof='#3a4046', eave=1., more=eaves('#3a4046', 5.4, 1.1)),
 'hotel': dict(H=[3., 2.2, 3., 3., 3., 3.], wall='#c9c7c2', fr='#3a3f42', gl='#3f6a68', w=[None, None, (6, 1.5, .8, 1.5)], s=[None, None, (3, 1.2, .9, 1.4)], n=[None, None, (3, 1.2, .9, 1.4)], roof='#c4c3bd', cop='#c9c7c2', par=1.2, top=[(.3, .5, 6., 6., 2.8, '#c9c7c2')], more=hotel),
 'villa3': dict(H=[2.8] * 3, wall='#6b4a3c', fr='#c5c6c2', gl='#567c75', w=[(9, 2.6, .25, 2.1, 'f')], n=[(3, 2., .9, 1.4)], s=[(3, 2., .9, 1.4)], e=[(9, 1.6, .9, 1.3)], roof='#3b4046', par=.1, more=towers),
 'wood2': dict(H=[.8, 3.5, 2.7], wall=['#8f9693', '#4d382c', '#bdbab2'], fr='#c9cbc8', gl='#5b7a75', w=[None, None, (4, 2., .8, 1.4)], n=[None, (2, 2., .9, 1.4)], s=[None, (3, 2., .9, 1.4)], kind='hip', rh=2.4, roof='#45494c', eave=.8, more=stepped),
 'port3': dict(H=[3.2, 3., 3.], wall='#aeaca5', line='#9d9b94', fr='#c5c6c2', gl='#4b8f80', w=[(3, 2.4, .3, 2.2, 'f'), (2, 3.2, .8, 1.5)], n=[(2, 1.4, .9, 1.2)], s=[(2, 1.4, .9, 1.2)], roof='#6fb595', cop='#aeaca5', more=portholes),
 'police': dict(H=[4.4, 3.7, 3.7, 3.7], wall=['#b9bab6', '#c6c5c0', '#c6c5c0', '#c6c5c0'], fr='#9aa3a6', gl='#5b7685', **{'*': [(20, 1.9, .8, 2.4), (27, 1.4, .7, 2.1)]}, s=[(5, 1.9, .8, 2.4), (8, 1.4, .7, 2.1)], n=[(5, 1.9, .8, 2.4), (8, 1.4, .7, 2.1)], roof='#aaa89f', cop='#c6c5c0', par=1.2, top=[(.2, .2, 8., 20., 3., '#b1b3b0')], more=police),
 'bluewing': dict(H=[3.8, 3.7, 3.7], wall=['#6d7a80', '#4d7f9b', '#4d7f9b'], fr='#5d7f92', gl='#3b6b85', w=[(5, 2.4, .3, 3., 'f'), None], s=[(6, 2.4, .3, 3., 'f'), None], n=[None], e=[None], roof='#aaa89f', cop='#8fa3ad', more=bluewing),
 'pale4': dict(H=[3.2] * 4, wall='#aca296', line='#978d82', fr='#3d4345', gl='#3f6b64', w=[(2, 3.8, .3, 2.4, 'f'), (3, 2.8, .7, 1.8)], n=[(2, .9, 1.2, .9), (3, 1.2, 1.1, 1.1)], s=[None, (3, 1., 1.2, .9)], roof='#8d8b85', cop='#aca296', top=[(.35, .3, 4.4, 4.4, 2.4, '#aca296')]),
 'panel1': dict(H=[1., 4.4], wall='#a5a7a5', line='#8f918f', fr='#5d6163', gl='#3a4548', w=[None, (3, 2.2, .5, 1.4)], s=[None, (3, 3.6, .5, 1.5)], roof='#c5c6c2', cop='#8d9391', par=.6),
}
SPECIAL = {k: build(k) for k in Q}; SPECIAL.update(ramp=ramp, carport=carport)
# 여러모 바닥: 벽 칸이 @이름. edges 는 길에서 잘 보이는 변의 차례
RING = {
 'motel': dict(H=[3.2, 2.8, 2.8, 2.8], wall='#7a5038', fr='#3a3532', gl='#2f3a3c', open=[0], roof='#5b5a56', rows=[None, (2, 1.1, .9, 1.3)]),
 'stone': dict(H=[3.4, 3.1, 3.1, 3.1], wall='#9f9785', fr='#c9cbc8', gl='#5a6a68', roof='#c9c8c2', rows=[(1, .82, .3, 2.3, 'g'), (1, .8, .9, 1.6, 'g')]),
}
def ring(s, R, name, y, y0):
    q = RING[name]; H = q['H']; t = y + sum(H); op = q.get('open', ()); area = sum(p[0] * r[1] - r[0] * p[1] for p, r in zip(R, R[1:] + R[:1]))
    if area < 0: R = [R[0]] + R[:0:-1]
    from buildings_bukhangang import edge, cap
    n = len(R)
    for i, (p, r) in enumerate(zip(R, R[1:] + R[:1])):
        F, L = edge(s, p, r); face = i if area > 0 else n - 1 - i; o = face in op; h = y
        F.rect(0, L, y + H[0] if o else y0, t + .9, *W_(q['wall']), step=2)
        for v, k in enumerate(H):
            if not (v == 0 and o) and L > 2.4: rw = q['rows'][min(v, len(q['rows']) - 1)]; rw and row(out(F, .02), L, h, (max(1, round(L / 8.)) * (rw[0] if len(rw) < 5 else 1), *rw[1:]) if len(rw) < 5 else (max(2, round(L / 1.5)), *rw[1:]), q, k)
            v and s.lod < 2 and name == 'stone' and F.slab(0, L, h - .15, h + .1, 0, .1, S, M('#b5ad9b')); h += k
        if name == 'stone': F.slab(0, L, y + 2.75, y + 3.5, 0, .25, S, M('#4d9c98' if L > 6 else '#9f9785'))
        if name == 'motel':
            F.slab(-.1, L + .1, t, t + .9, 0, .1, S, M('#33363a')); s.quad([F.at(-.1, t + .9, .1), F.at(L + .1, t + .9, .1), F.at(L - .8, t + 2.8, -.9), F.at(.8, t + 2.8, -.9)], (F.n[0], 1, F.n[1]), S, M('#33363a'), step=2)
            if o: [F.slab(x, x + .7, y0, y + H[0], -.7, 0, S, M('#b5291f')) for x in [(L - .7) * j / 2 for j in range(3)]]; F.rect(0, L, y, y + H[0], S, M('#7d7c78'), -6., step=3); s.quad([F.at(-.3, y + 2.75, .9), F.at(L + .3, y + 2.75, .9), F.at(L + .3, y + 3.7, 0), F.at(-.3, y + 3.7, 0)], (F.n[0], 1, F.n[1]), S, M('#6d342c'), step=2); F.slab(-.3, L + .3, y + 2.55, y + 2.75, -.7, .9, S, M('#7f8688'))
    if op: cap(s, R, y + H[0], M('#5d5c58'), -1)
    cap(s, R, t + (2.7 if name == 'motel' else .1), M(q['roof']))
