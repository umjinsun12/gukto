"""남한강 지점 71, 77 옆 마을의 단독주택과 창고 모형. 남한강의 다른 건물과 따로 묶어 public/models/namhangang-homes-buildings.glb 로 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_homes.py -- public/models/namhangang-homes-buildings.glb && node scripts/assets/pack_glb.mjs public/models/namhangang-homes-buildings.glb
원점은 지도 좌표 한 점이고 x 는 동, d 는 북, y 는 길에서 잰 높이다. 자리는 core/house-sites.ts 의 HOUSES.namhangang 에 있다.
바닥꼴과 방향, 지붕 색, 태양광 판의 자리는 2026-12 에 본 참고 자료에서 쟀다. 참고 자료(2015-07)는 이 집들이 서기 전이거나 흐려서 벽과 창, 층수와 높이는 무늬 없는 수수한 모습으로 어림했다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_hangang import B
from buildings_bukhangang import Shell, M, P_, Face, block, peak, hip, ridge, rails
from buildings_saejae_mid import S, post
from mathutils import Vector as V
WALL = ('#bdb8ad', '#a8a298', '#a19f9b', '#c4c0b6')
def at(s, e, n, ang, fn):
    """fn 이 원점에 만든 것을 (동 e, 북 n) 으로 옮기고 d 축이 나침반 ang 도를 보게 돌린다"""
    k = len(s.p); fn(); a = math.radians(ang); c, q = math.cos(a), math.sin(a); r = lambda v: V((v.x * c - v.z * q, v.y, v.x * q + v.z * c))
    for i in range(k, len(s.p)): p = r(s.p[i]); s.p[i] = V((p.x + e, p.y, p.z - n)); s.n[i] = r(s.n[i])
def plain(s, f, w, l, y, tall, k=0):
    """무늬 없는 창: 층마다 벽 하나에 둘이나 셋"""
    for F, L in ((f['s'], w), (f['n'], w), (f['e'], l), (f['w'], l)):
        m = 2 if L < 10.5 else 3
        for h in range(tall): [F.glaze(L * (i + .5) / m - .8, L * (i + .5) / m + .8, y + 1. + 2.9 * h, y + 2.2 + 2.9 * h, 2, [1], '#8d9092', '#3d464b') for i in range(m) if (i + h + k) % 3 or m == 2]
def sun(s, x0, x1, d0, d1, y0, y1):
    """지붕에 붙은 태양광 판. d0 쪽이 y0, d1 쪽이 y1"""
    q = lambda k: [(x0, y0 + k, d0), (x1, y0 + k, d0), (x1, y1 + k, d1), (x0, y1 + k, d1)]; g = (y1 - y0) / (d1 - d0); s.quad(q(.1), (0, 1, -g), S, M('#2c3a52'), step=4); s.quad(q(.0), (0, -1, g), S, M('#7d8285'), step=4)
    if s.fine:
        n, m = max(2, round((x1 - x0) / 1.1)), max(2, round((d1 - d0) / 1.8)); Y = lambda d: y0 + g * (d - d0) + .12
        for i in range(n + 1): x = x0 + (x1 - x0) * i / n; s.bar((x, Y(d0), d0), (x, Y(d1), d1), .05, .03, S, M('#aeb6bd'))
        for i in range(m + 1): d = d0 + (d1 - d0) * i / m; s.bar((x0, Y(d), d), (x1, Y(d), d), .05, .03, S, M('#aeb6bd'))
def villa(s, w, l, y, h, wall, roof, kind='gable', rh=1.4, tall=1, sol=None, k=0, o=.45, sink=1.6, win=True):
    """집 한 채. w 는 x 폭, l 은 d 길이. kind: gable(용마루가 d), ridge(용마루가 x), hip, flat, mono(한쪽으로 기움)"""
    x, d = w / 2, l / 2; f = block(s, -x, x, -d, d, y - sink, y + h, S, P_(wall), roof if kind == 'flat' else None); s.box((-x - .05, y - sink, -d - .05), (x + .05, y + .25, d + .05), 'concrete', P_('#a9a7a1'), skip='tb', step=5); win and min(w, l) > 5.5 and plain(s, f, w, l, y, tall, k); t = y + h
    if kind == 'gable': peak(s, -x, 0, x, -d, d, t, t + rh, t, M(wall), roof, roof, o)
    elif kind == 'ridge': ridge(s, -x, x, -d, d, t, rh, roof, M(wall), roof, o)
    elif kind == 'hip': hip(s, -x, x, -d, d, t, rh, roof, o, 1., rib=False)
    elif kind == 'flat': [s.box(a, b, S, P_(wall), step=5) for a, b in (((-x - .1, t - .1, -d - .1), (x + .1, t + .45, -d + .15)), ((-x - .1, t - .1, d - .15), (x + .1, t + .45, d + .1)), ((-x - .1, t - .1, -d), (-x + .15, t + .45, d)), ((x - .15, t - .1, -d), (x + .1, t + .45, d)))]
    else:
        q = lambda j: [(-x - o, t + j, -d - o), (x + o, t + j, -d - o), (x + o, t + rh + j, d + o), (-x - o, t + rh + j, d + o)]; s.quad(q(.12), (0, 1, -rh / l), S, M(roof), step=3); s.quad(q(0), (0, -1, rh / l), S, M('#8d8f8e'), step=4)
        s.quad([(-x, t, d), (x, t, d), (x, t + rh, d), (-x, t + rh, d)], (0, 0, 1), S, P_(wall), step=4); [s.quad([(a, t, -d), (a, t, d), (a, t + rh, d), (a, t, -d)], (n, 0, 0), S, P_(wall), flat=True) for a, n in ((-x, -1), (x, 1))]; [s.bar(q(.05)[i], q(.05)[(i + 1) % 4], .08, .2, S, M('#c5c8c8')) for i in range(4)]
    if sol: sun(s, *sol)
    return f
SKIN = {'w': '#c3beb4', 'p': '#b0988f', 'b': '#b8a37d', 'g': '#8d9193', 'r': '#8a5443', 'd': '#7c6249', 's': '#979086', 'k': '#54575a', 'y': '#c4b48f'}
def tone(c, k=.8): return P_(SKIN.get(c, c), k)
def out(F, k):
    """벽 F 에서 k 만큼 나온 면"""
    return Face(F.s, tuple(F.at(0, 0, k)), F.u, F.n)
def opening(F, a, b, y0, y1, fr, dark=True, n=2, sill=True):
    """창 한 짝: 틀, 유리, 아래 턱"""
    F.glaze(a, b, y0, y1, n, [1], fr, '#39434a' if dark else '#5a686e', bar=.06); sill and F.slab(a - .12, b + .12, y0 - .13, y0 - .03, 0, .13, S, M('#a9a7a1'))
def dress(s, f, w, l, y, tall, k, face, fr, porch=True, bal=False, dr='#4d392d', sk=1.):
    """가까운 집의 문과 창. face 는 현관과 큰 창이 있는 앞면. k 마다 창의 크기와 자리가 다르다"""
    opp = {'s': 'n', 'n': 's', 'e': 'w', 'w': 'e'}
    for q in 'sewn':
        L = w if q in 'sn' else l; F = out(f[q], .04)
        if q == face:
            a = .1 * L + .3 if k % 2 else .9 * L - 1.4; mid = L * (.64 if k % 2 else .3); bw = min(2.8, L * .3)
            F.slab(a - .1, a + 1.15, y + .05, y + 2.35, 0, .05, S, M('#8b8983')); F.slab(a, a + 1.05, y + .05, y + 2.25, .05, .08, S, M(dr)); F.rect(a + .68, a + .9, y + .9, y + 2., S, M('#39434a'), .09, flat=True); opening(F, mid - bw / 2, mid + bw / 2, y + (.35 if k % 3 else .8), y + 2.3, fr, n=3 if bw > 2.2 else 2)
            if porch: F.slab(a - .6, a + 1.7, y + 2.55, y + 2.72, 0, 1.35, S, M('#6d6a66')); [F.slab(b, b + .12, y, y + 2.55, 1.15, 1.27, S, M('#8f8c86'), skip='tb') for b in (a - .5, a + 1.5)]; F.slab(a - .6, a + 1.7, y - sk, y + .02, 0, 1.4, 'concrete', P_('#9b9992'))
            if tall > 1:
                u = y + 2.95
                if bal: F.slab(mid - 2., mid + 2., u - .18, u, 0, 1.25, S, M('#a5a29b')); opening(F, mid - 1.2, mid + 1.2, u + .08, u + 2.15, fr, n=3, sill=False); [F.slab(b, b + .05, u, u + 1., 1.17, 1.22, S, M('#5c5f61'), skip='tb') for b in [mid - 1.98 + 3.92 * i / (12 if s.fine else 4) for i in range(13 if s.fine else 5)]]; F.slab(mid - 2., mid + 2., u + .98, u + 1.05, 1.15, 1.24, S, M('#5c5f61'))
                else: opening(F, mid - 1., mid + 1., u + .85, u + 2.1, fr)
                opening(F, a - .1, a + 1.2, u + .95, u + 2.05, fr)
        else:
            m = 2 if L < 9 else 3
            for h in range(tall):
                for i in range(m):
                    j = (i * 2 + h + k + ord(q)) % 5; c = L * (i + .5 + (.12 if j % 2 else -.08)) / m; b = (.45, .9, .75, 1.1, .35)[j]; z = y + 2.95 * h
                    if j == 4 and q != opp[face]: continue
                    opening(F, c - b, c + b, z + (1.55 if b < .5 else .95), z + 2.15, fr, n=1 if b < .5 else 2)
        s.fine and k % 2 == 0 and q == opp[face] and F.pipe(.25, y, y + 2.95 * tall - .2, '#b9b9b5', .05)
def home(s, w, l, y, h, skin, roof, kind='gable', rh=1.4, tall=1, sol=None, k=0, o=.55, sink=1.6, face='s', porch=True, bal=False, fr='#d0d1ce', trim='#6b665f'):
    """길에서 가까이 보이는 집. skin 은 벽 색 한 글자(두 글자면 위층, 아래층). 밑단, 층 띠, 두꺼운 처마, 현관, 크기가 다른 창이 있다"""
    f = villa(s, w, l, y, h, SKIN[skin[0]], roof, kind, rh, tall, sol, k, o, sink, False); x, d = w / 2, l / 2; cut = y + 2.8 if tall > 1 else y + 1.05
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        F = f[q]; F.rect(-.02, L + .02, y + .42, y + h, S, tone(skin[0]), .02, step=3); len(skin) > 1 and F.rect(-.03, L + .03, y + .42, cut, S, tone(skin[1]), .03, step=3); F.slab(-.05, L + .05, y - sink, y + .42, 0, .07, 'concrete', P_('#7d7972')); (tall > 1 or len(skin) > 1) and F.slab(-.05, L + .05, cut - .07, cut + .07, 0, .06, S, M('#a29d94'))
    dress(s, f, w, l, y, tall, k, face, fr, porch, bal, sk=sink); t = y + h
    if kind in ('hip', 'ridge', 'gable'):
        g = rh / (min(w, l) / 2 + o if kind == 'hip' else (l / 2 if kind == 'ridge' else w / 2)); e = t if kind == 'hip' else t - g * o
        ring = {'hip': 'xd', 'ridge': 'd', 'gable': 'x'}[kind]
        if 'd' in ring: [s.box((-x - o, e - .2, m * (d + o) - .06), (x + o, e + .06, m * (d + o) + .06), S, M(trim), step=5) for m in (-1, 1)]
        if 'x' in ring: [s.box((m * (x + o) - .06, e - .2, -d - o), (m * (x + o) + .06, e + .06, d + o), S, M(trim), step=5) for m in (-1, 1)]
    elif kind == 'flat': [s.box(a, b, S, M(trim), step=5) for a, b in (((-x - .16, t + .36, -d - .16), (x + .16, t + .48, -d + .2)), ((-x - .16, t + .36, d - .2), (x + .16, t + .48, d + .16)), ((-x - .16, t + .36, -d), (-x + .2, t + .48, d)), ((x - .2, t + .36, -d), (x + .16, t + .48, d)))]
    return f
def canopy(s, w, l, y, h, roof, r=.12):
    """기둥 넷에 얇은 지붕"""
    x, d = w / 2, l / 2; s.box((-x, y + h, -d), (x, y + h + r, d), S, M(roof), step=4); [post(s, a, b, y - 1., y + h, .12, '#6d7276') for a in (-x + .2, x - .2) for b in (-d + .2, d - .2)]
def arch(s, w, l, y, h, c):
    """둥근 지붕의 흰 창고"""
    n = 10 if s.fine else 5; P = [(-w / 2, y - 1.5)] + [(-w / 2 * math.cos(math.pi * i / n), y + h * .45 + h * .55 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(w / 2, y - 1.5)]; d = l / 2
    for (a, p), (b, q) in zip(P, P[1:]): s.quad([(a, p, -d), (b, q, -d), (b, q, d), (a, p, d)], (-(q - p), b - a, 0), S, M(c), step=4); [s.quad([(a, p, z), (b, q, z), (b, y - 1.5, z), (a, y - 1.5, z)], (0, 0, m), S, M('#c9ced2'), flat=True) for z, m in ((-d, -1), (d, 1))]
    s.box((-w * .22, y - 1.5, -d - .06), (w * .22, y + h * .6, -d + .02), S, M('#aab1b6'), skip='b', step=4)

def homes71(fine):
    """지점 71 왼쪽 마을에서 길에 가까운 집들과 흰 창고. 바닥꼴과 지붕, 태양광 판은 참고 자료. 어림: 벽, 창, 높이"""
    s = Shell(fine); W = '#dbe0e6'; G = '#4a515a'
    # 맨 아래 흰 지붕의 긴 집: 낮은 두 날개와 가운데 이층
    def a(): f = home(s, 10., 8., -.4, 3.3, 'wr', W, 'mono', .8, face='e'); 
    at(s, -48.5, -59.5, 32, a); at(s, -40.6, -63.5, 32, lambda: home(s, 9.5, 9.6, -.4, 6., 'wr', W, 'mono', 1., 2, (-3.2, 1.6, -.5, 3.8, 6.05, 6.55), 1, face='e')); at(s, -33.2, -69.8, 32, lambda: villa(s, 7., 8., -.4, 3.2, WALL[3], '#e4e6e6', 'ridge', 1.1, 1, None, 2)); at(s, -51.5, -64.2, 32, lambda: sun(s, -3., 3., -1.4, 1.4, 2.7, 3.5))
    at(s, -38.1, -49.1, 26, lambda: home(s, 9.2, 10.6, .4, 5.8, 'b', '#aab0b6', 'mono', 1.2, 2, (-3.4, 1.2, .8, 4.2, 6.75, 7.15), face='e')); at(s, -46.3, -49.8, 26, lambda: villa(s, 5., 4., .4, 2.7, WALL[2], '#6d747a', 'flat'))
    at(s, -26., -39.4, 29, lambda: home(s, 12., 11.5, -.5, 5.9, 'pw', G, 'gable', 1.8, 2, None, 1, face='e')); at(s, -28.4, -39., 29, lambda: s.box((-2.5, 6.6, -5.8), (2., 7.4, 5.8), S, M(W), step=4)); at(s, -29.4, -35., 29, lambda: sun(s, -2.4, 2.6, -1.6, 1.6, 7.4, 8.)); at(s, -35.4, -39.1, 29, lambda: villa(s, 5.6, 5.2, -.5, 2.8, WALL[2], G, 'mono', .7))
    at(s, -15.6, -23.6, 30, lambda: home(s, 9.4, 13., -.8, 6., 'wr', '#7d858d', 'mono', 1.2, 2, (-3.6, 2.4, -1.6, 4., 5.75, 6.25), 2, face='e')); at(s, -9.8, -25.4, 30, lambda: villa(s, 4.4, 9., -.8, 3.1, WALL[0], '#c5aea6', 'flat', .4))
    at(s, 1., 1., 15, lambda: home(s, 12., 12.4, -.8, 3.6, 'gk', '#3f464e', 'ridge', 2., 1, None, 1, face='e')); at(s, -.4, -2.4, 15, lambda: s.box((-3.2, 3.6, -2.2), (3., 4.6, 1.), S, M('#c3c9cf'), step=4)); at(s, 3.9, 11.3, 20, lambda: canopy(s, 5.2, 5.4, -.6, 2.6, G, .25))
    at(s, 10.2, 24.4, 40, lambda: home(s, 8.4, 7., .4, 5.9, 'wr', W, 'mono', 1.2, 2, (-2.4, 2.4, -1.8, 1.8, 6.65, 7.2), face='e')); at(s, 5.6, 19.8, 40, lambda: home(s, 9.2, 6.4, .4, 3.4, 'b', G, 'ridge', 1.5, 1, None, 1, face='e'))
    def sail(): s.quad([(-3., 3.1, -2.6), (3., 2.6, -2.6), (3., 3.2, 2.6), (-3., 2.7, 2.6)], (0, 1, 0), S, M('#eef0f0'), flat=True); s.quad([(-3., 3.07, -2.6), (3., 2.57, -2.6), (3., 3.17, 2.6), (-3., 2.67, 2.6)], (0, -1, 0), S, M('#d5d9da'), flat=True); [post(s, x, d, -.6, 3., .09, '#8d9296') for x in (-3., 3.) for d in (-2.6, 2.6)]
    at(s, 13.1, 16.4, 40, sail)
    at(s, 21.8, 44.6, 31, lambda: arch(s, 7.4, 10., -.2, 4., '#e3e8ec')); at(s, 43.2, 82., 35, lambda: arch(s, 7.2, 21., 4., 4.4, '#e3e8ec')); at(s, 36.2, 87., 35, lambda: arch(s, 7.2, 19., 4.8, 4.4, '#e3e8ec')); return s
def homes71b(fine):
    """지점 71 마을의 뒤쪽 집들. 언덕을 따라 높아진다"""
    s = Shell(fine); G = '#4a515a'; W = '#dbe0e6'
    at(s, -27.4, 20.6, 54, lambda: villa(s, 4.6, 11.6, 5.8, 5.6, WALL[3], W, 'mono', 1.1, 2, (-1.9, 1.9, -3., 2.4, 11.65, 12.15))); at(s, -23.4, 17., 54, lambda: villa(s, 4.8, 11.2, 5.4, 4., WALL[0], G, 'mono', .9, 1, None, 1)); at(s, -49.4, 21.6, 25, lambda: home(s, 9.2, 11.8, 10.4, 5.6, 'pw', '#5a6066', 'gable', 1.8, 2, face='e')); at(s, -53.8, 15., 25, lambda: villa(s, 6., 4.6, 9.6, 2.7, WALL[2], '#a9bccb', 'mono', .6))
    at(s, -46.3, -7.5, 30, lambda: home(s, 10.2, 10.2, 6.2, 5.7, 'b', '#6b7270', 'gable', 1.5, 2, None, 2, face='e')); at(s, -33.5, -13.9, 32, lambda: (canopy(s, 5., 4., 3., 2.5, '#3a434f', .2), sun(s, -2.4, 2.4, -1.9, 1.9, 5.75, 5.8))); at(s, -37., 9.4, 125, lambda: canopy(s, 5., 7., 5.6, 2.4, '#2f3a48', .15))
    at(s, -29.6, 50.8, 58, lambda: home(s, 9.4, 14., 10.8, 5.6, 'gk', '#41484f', 'gable', 1.9, 2, None, 1, face='e')); at(s, -33.2, 47.2, 58, lambda: sun(s, 1.2, 4.4, -2.4, 2.4, 17.6, 17.7)); at(s, -17.8, 47.9, 40, lambda: canopy(s, 5., 7., 7.4, 2.6, G, .2)); at(s, -36.2, 72.5, 49, lambda: villa(s, 7.6, 19., 14.6, 3.6, WALL[1], '#3f8f78', 'flat')); at(s, -55.8, 76.7, 30, lambda: home(s, 9.6, 15., 19.6, 5.6, 'b', '#555b61', 'gable', 1.7, 2, None, 1, face='e')); at(s, -64.6, 37.1, 5, lambda: villa(s, 7., 12., 16.6, 3.6, WALL[3], '#4a5560', 'gable', 1.5)); at(s, -8.3, 74.2, 30, lambda: villa(s, 7., 6., 9.2, 2.8, WALL[2], '#6fa0c0', 'gable', 1.1)); return s
def homes77(fine):
    """지점 77 북쪽 찻길 건너의 집들: 비탈 위의 짙은 기와 이층집, 붉은 기와집, 짙은 판지붕 집, 창고들"""
    s = Shell(fine); at(s, 14.1, 47.5, 68, lambda: home(s, 13., 14.5, 4.6, 6., 'w', '#57504c', 'hip', 2.6, 2, None, 0, .9, bal=True, fr='#4a4d50')); at(s, 14.1, 47.5, 68, lambda: [s.box((-7.8, 7.4, -7.8), (-6.5, 7.6, 7.2), S, M('#d9d6cf'), step=5)] + [post(s, -7.6, d, 3.4, 7.4, .16, '#d9d6cf') for d in (-7.4, -2.6, 2.4, 7.)])
    at(s, -10.05, 30., 100, lambda: home(s, 10.6, 15., 1.5, 3.3, 'yr', '#a5694f', 'hip', 2.2, 1, None, 1, .8, face='e')); at(s, -13.2, 36.9, 100, lambda: villa(s, 2.8, 4., 1.8, 2.4, WALL[3], '#cdd1d2', 'flat')); at(s, -20.1, 29.6, 100, lambda: villa(s, 4.8, 3.6, 1.2, 2.4, WALL[3], '#cdd1d2', 'flat'))
    at(s, -72.6, 26.7, 113, lambda: arch(s, 4.6, 13.2, -.9, 3., '#e3e8ec')); at(s, -52.5, 33., 20, lambda: villa(s, 3.8, 7., .1, 2.6, '#d5d8d8', '#cdd1d2', 'mono', .4))
    at(s, 37.3, 27.5, 97, lambda: home(s, 9.4, 9.8, 1.4, 5.9, 'gk', '#4b5866', 'mono', 1.4, 2, None, 2, face='e', fr='#3b3e41'))
    for e, n, a, w, l, y, c in ((26.2, 53.5, 5, 2.8, 6.4, 4.6, '#b9c4ac'), (2.9, 25.7, 3, 3., 6.2, .3, '#a9b89c'), (5.1, 19.9, 3, 5., 4.6, .2, '#3f7f7a')): at(s, e, n, a, lambda: block(s, -w / 2, w / 2, -l / 2, l / 2, y - .8, y + 2.5, S, M(c), c))
    return s
def homes77b(fine):
    """지점 77 북동쪽 단지의 이층집 열 채"""
    s = Shell(fine); GR, DK, WH = '#5f9a82', '#554f4c', '#cfd3d5'
    for k, (e, n, w, l, y, roof, kind, sol) in enumerate(((55.25, 48.9, 9.4, 9.8, 5.2, WH, 'flat', (-3.4, 3., 1.6, 3.8)), (70.25, 47.6, 10.4, 10.6, 5.2, WH, 'flat', None), (92.6, 49., 9.6, 11., 12.2, DK, 'hip', (-3.6, 0., -5., -1.4)), (53.75, 30.6, 9.2, 10.6, 5.2, GR, 'flat', (-3.4, 3., 2., 4.2)), (67.95, 29., 10.4, 11.4, 5.2, DK, 'hip', None), (92.05, 32., 9.6, 11., 12.2, DK, 'hip', None), (42.75, 68., 10., 9., 8.8, WH, 'flat', (-3.8, .4, -.8, 3.6)), (56.25, 70.2, 12., 10.4, 14.2, '#b8433f', 'gable', None), (73.45, 68.8, 9.4, 9.6, 15.2, GR, 'flat', (-3.6, 2.8, 1.6, 3.8)), (93.75, 66.3, 9., 10.4, 16.2, GR, 'flat', (0., 3.8, -2., 3.2)))):
        def one(): t = y + 6.2; f = home(s, w, l, y, 6.1, ('w', 'pw', 'bw', 'wr', 'p', 'wb', 'w', 'br', 'wp', 'b')[k], roof, kind, 2.1, 2, (*sol, t + (.3 if kind == 'flat' else .9), t + (1.1 if kind == 'flat' else 1.8)) if sol else None, k, .6, 2.4, bal=k % 3 == 1, fr='#d0d1ce' if k % 2 else '#55585a'); kind == 'flat' and s.box((.6, t - .1, -l / 2 + .8), (3.6, t + 2., -l / 2 + 3.4), S, tone('r' if k % 2 else 'g'), step=4)
        at(s, e, n, 5, one)
    return s
def sheds77(fine):
    """지점 77 오른쪽(남쪽) 논가의 파란 지붕 창고와 큰 콘크리트 건물, 작은 창고들, 21.37km 의 긴 회색 창고, 왼쪽 길가의 회색 헛간. 바닥꼴과 지붕 색은 참고 자료(2026-12), 콘크리트 건물의 이층 높이는 그림자 길이로 어림. 벽과 창도 어림. 참고 자료(2015-07)에는 비닐집만 보인다"""
    s = Shell(fine); BL = '#3d7fc4'
    def blue():
        f = home(s, 5.8, 15.4, .3, 3., 'g', BL, 'mono', .5, 1, None, 1, .2, 1.2, 'n', False, fr='#b9bcbb'); s.fine and [F.slab(a, a + .06, .8, 3.2, .02, .05, S, M('#767b7d')) for F, L in ((f['w'], 15.4), (f['e'], 15.4)) for a in [.5 * i for i in range(1, 30)] ]; q = lambda a, b: [(-3.05, 3.44 + .5 * (a + 7.9) / 15.8, a), (3.05, 3.44 + .5 * (a + 7.9) / 15.8, a), (3.05, 3.44 + .5 * (b + 7.9) / 15.8, b), (-3.05, 3.44 + .5 * (b + 7.9) / 15.8, b)]; s.quad(q(-5.6, 2.8), (0, 1, 0), S, M('#96a096'), step=4)
    at(s, 49.6, -28.6, 21, blue)
    def grey():
        f = block(s, -7.2, 7.2, -5.8, 5.8, -1.2, 6.6, S, P_('#77736c', .7), '#a5a39b'); CN = P_('#66625c', .7); [s.box(a, b, S, CN, step=5) for a, b in (((-7.35, 6.5, -5.95), (7.35, 7.3, -5.6)), ((-7.35, 6.5, 5.6), (7.35, 7.3, 5.95)), ((-7.35, 6.5, -5.95), (-7., 7.3, 5.95)), ((7., 6.5, -5.95), (7.35, 7.3, 5.95)))]
        for q, L in (('n', 14.4), ('e', 11.6), ('w', 11.6), ('s', 14.4)):
            F = f[q]; F.slab(-.05, L + .05, -1.2, .35, 0, .08, 'concrete', P_('#6f6c66')); F.slab(-.05, L + .05, 3.2, 3.5, 0, .1, S, CN); m = round(L / 3.6); [F.slab(L * i / m - .17, L * i / m + .17, .35, 6.5, 0, .06, S, CN) for i in range(m + 1)]; G = out(F, .02)
            for i in range(m):
                c = L * (i + .5) / m; opening(G, c - 1.05, c + 1.05, 4.2, 5.6, '#a9acad'); q == 'n' and i == 1 and (G.slab(c - 1.3, c + 1.3, .1, 2.9, 0, .06, S, M('#6f7a80')), [G.slab(c - 1.3, c + 1.3, .1 + .28 * j, .14 + .28 * j, .06, .09, S, M('#596368')) for j in range(10)]); (q != 'n' or i != 1) and opening(G, c - (.5 if i % 2 else 1.05), c + (.5 if i % 2 else 1.05), 1.3 if i % 2 else 1., 2.4, '#a9acad', n=1 if i % 2 else 2)
            F.pipe(.5, .3, 6.5, '#8f9394', .06)
        s.box((-7.2, 3.3, -7.3), (7.2, 3.5, -5.8), S, CN, step=4); s.box((-7.2, 3.5, -7.3), (7.2, 4.4, -7.15), S, P_('#8f8b84', .8), step=4); [post(s, x, -7.2, -1., 3.3, .2, '#7f7b74') for x in (-7., -2.3, 2.3, 7.)]
    at(s, 60.8, -34.9, 22.5, grey); at(s, 70., -31.2, 22, lambda: home(s, 4.2, 5., .5, 2.7, 'g', '#a3aaa8', 'flat', 0, 1, None, 0, .2, 1.6, 'n', False)); at(s, 71.8, -37.4, 32, lambda: canopy(s, 5.2, 7.2, .5, 2.7, '#23282e', .1)); at(s, 79.4, -33.5, 38, lambda: villa(s, 3.8, 6.4, .6, 2.6, '#9aa6ac', BL, 'gable', .6, 1, None, 0, .2, 1.)); at(s, 11.9, -17., 10, lambda: villa(s, 3., 5.2, .1, 2.3, '#a5a3a0', '#9a8f9b', 'mono', .4, 1, None, 0, .2, 1.))
    def wh():
        for x0, x1, d0 in ((-12.2, -2.4, -5.), (-2.4, 12.2, -3.)):
            f = block(s, x0, x1, d0, 4.2, -.6, 5., S, P_('#a9adae')); w = x1 - x0; [f['s'].glaze(a, a + 3., .9, 3.9, 1, [], '#6d7276', '#7b8287') for a in ((3.2,) if w < 10 else (2., 9.))]
            f['n'].slab(0, w, -.6, .5, 0, .06, 'concrete', P_('#7d7972')); f['s'].slab(0, w, -.6, .5, 0, .06, 'concrete', P_('#7d7972')); s.fine and [f[q].slab(a, a + .06, .5, 4.95, 0, .04, S, M('#878c8f')) for q in 'ns' for a in [.6 * i for i in range(1, int(w / .6))]]; [opening(out(f['n'], .04), a, a + 1.6, 2.4, 3.5, '#c5c8c8') for a in [w * (i + .5) / (2 if w < 10 else 3) - .8 for i in range(2 if w < 10 else 3)]]
            s.quad([(x0 - .2, 5., d0 - .2), (x1 + .2, 5., d0 - .2), (x1 + .2, 6.2, .1), (x0 - .2, 6.2, .1)], (0, 1, -.3), S, M('#929a9f'), step=3); s.quad([(x0 - .2, 6.2, .1), (x1 + .2, 6.2, .1), (x1 + .2, 5., 4.4), (x0 - .2, 5., 4.4)], (0, 1, .3), S, M('#5d666c'), step=3)
            for x, m in ((x0, -1), (x1, 1)): s.quad([(x, 5., d0), (x, 5., 4.2), (x, 6.18, .1), (x, 6.18, .1)], (m, 0, 0), S, P_('#a9adae'), flat=True)
    at(s, 122.4, -50.2, 0, wh); at(s, 117.8, -42.2, 0, lambda: villa(s, 3.4, 3.2, .8, 2.4, WALL[3], '#b5babb', 'flat')); at(s, 79.4, 8.3, 100, lambda: home(s, 5.2, 5.4, 1.4, 2.6, 'd', '#5a636b', 'mono', .5, 1, None, 1, .3, 1.6, 'e', False, fr='#3b3e41')); at(s, 70., 6.2, 97, lambda: block(s, -1.2, 1.2, -2.1, 2.1, .4, 3., S, M('#d9dcdc'), '#e3e6e6')); return s
def mint77(fine):
    """지점 77 동쪽 비탈의 민트색 지붕 이층집 열한 채와 짙은 지붕 집 두 채, 풀빛 옥상 집 두 채, 태양광 지붕 셋. 바닥꼴과 지붕, 태양광 판은 참고 자료(2026-12). 벽과 창, 높이는 어림"""
    s = Shell(fine); MT = '#6fc4bb'
    for k, (e, n, y, a) in enumerate(((118.2, 3., 7.6, 3), (123.3, 13., 10.6, 3), (120., 24., 13.6, 3), (125.8, 33.4, 15.6, 3), (122.3, 44.4, 17.6, 3), (128., 53.6, 19., 3), (124.6, 64., 20.5, 3), (151.5, 32., 14., 30), (152.5, 45., 16., 30), (157.8, 54., 17.5, 30), (158.1, 64.4, 19., 30))):
        def one():
            home(s, 11.6, 6., y, 5.6, ('w', 'wd', 'yw')[k % 3], MT, 'ridge', 1.5, 2, None, k, .4, 3., porch=k % 2 == 0, bal=k % 2 == 1, trim='#4f978f', fr='#e0e1de' if k % 2 else '#5d6163'); s.box((-7.4, y + 2.6, -3.4), (-5.2, y + 2.75, 1.2), S, P_('#6e6259'), step=4); [post(s, -7.2, d, y - 3., y + 2.6, .1, '#6e6259') for d in (-3.2, 1.)]
        at(s, e, n, a, one)
    at(s, 102.6, 10., 3, lambda: home(s, 12.4, 12., 7., 3.4, 'gd', '#4d565e', 'mono', 1.2, 1, (-2.6, 1.8, -5.6, -1.6, 10.7, 11.15), 1, .4, 3., fr='#3b3e41')); at(s, 107., 30.2, 3, lambda: home(s, 9., 9.6, 14., 5.8, 'wr', '#5f9a82', 'flat', 0, 2, (-4., -.2, -4.4, -.2, 20.2, 20.9), 1, .4, 3.)); at(s, 107.6, 47.2, 3, lambda: home(s, 9.6, 10.6, 17., 5.8, 'pw', '#5f9a82', 'flat', 0, 2, (-1., 4.4, -3.6, 1.6, 23.2, 24.), 2, .4, 3.))
    at(s, 109.6, 64.4, 3, lambda: home(s, 9.4, 9.6, 19.6, 5.8, 'b', '#57504c', 'hip', 2.1, 2, (-4., -.4, -4.6, -1.4, 26.1, 27.2), 0, .5, 3.))
    for e, n, y in ((137.8, -3., 6.), (145.8, -5., 5.6), (139.8, 66.7, 20.)): at(s, e, n, 3, lambda: (canopy(s, 4.4, 4.6, y, 2.5, '#5d666c', .15), sun(s, -2.1, 2.1, -2.2, 2.2, y + 2.65, y + 2.7)))
    return s
SET = tuple((f.__name__, f, 4, .1) for f in (homes71, homes71b, homes77, homes77b, sheds77, mint77))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
