"""새재 56.1~58.5km 마원, 남호 마을과 64.0, 64.4km 의 길가 건물에 쓰는 모형. 표 saejae-village.txt 가 자리와 크기를 정하고 buildings_namhangang_yangpyeong.py 가 읽어 public/models/saejae-village-buildings.glb 로 낸다.
표의 종류: K 기와집(기와무늬 강판 지붕도), L 낮은 슬레이트 헛간, U 앞이 트인 차고와 창고, N 벽돌집, X 한 곳에만 쓰는 모형(벽 칸이 함수 이름). 이 다섯은 폭과 길이가 처마까지의 크기다.
바닥꼴과 지붕은 2026-12 에 본 참고 자료, 벽과 창, 높이는 2024-09 참고 자료의 방향으로 쟀다. 길에서 보이지 않는 벽과 뒷줄 집의 창은 어림이다. 상호와 글자는 넣지 않는다."""
import math
import buildings_namhangang_homes as H
from buildings_namhangang_homes import M, P_, S, block, out, sun
from buildings_namhangang_lots import Shell as Full, lid, seams, slider
from buildings_namhangang import brick
from buildings_saejae_mid import post
from buildings_saejae_river import even, boards, corr, pitch, flank, door, rail, tuple_dark as dark
import roofs as R
WALL = {'w': '#d8d6cf', 'c': '#d9cda9', 'y': '#c9b98a', 'g': '#b4b6b4', 'd': '#aaa398', 'b': '#bcd0d6', 'k': '#6b6f72', 'r': '#85503f', 'n': '#a9b59a'}
class Shell(Full): lod = 0
wallof = lambda c: WALL.get(c, c)
def coarse(s, on, fn):
    """on 이면 지붕을 거칠게(먼 모습처럼) 만든다"""
    k = s.fine; s.fine = k and not on; fn(); s.fine = k
def sash(F, a, b, y0, y1, fr='#e3e4e0', n=2, sill=True):
    slider(F, a, b, y0, y1, fr, n)
    if sill and F.s.lod < 2: F.slab(a - .1, b + .1, y0 - .14, y0 - .04, 0, .1, S, M('#b9b6ad'))
def fit(s, f, w, l, y, F, i, face, fr, dr):
    """벽 넷의 문과 창. 앞면(face)에는 현관과 큰 창, 다른 면에는 작은 창을 크기를 달리해 낸다"""
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        G = out(f[q], .03); lod = s.lod
        for v in range(F):
            h = y + 2.9 * v
            if q == face:
                m = L * (.5 if L < 8 else .42 if i % 2 else .58)
                if v == 0:
                    door(G, m - .5, h + .2, dr, 1., 2.05); lod < 2 and G.slab(m - .8, m + .8, h - .1, h + .16, 0, .95, 'concrete', P_('#b0ada4')); lod < 1 and G.slab(m - .85, m + .85, h + 2.45, h + 2.53, 0, .9, S, M('#8b8f8e'))
                for a, b, lo in ((.2, .95, .6), (.8, .8, .9), (.06 if L > 12 else 2, .4, 1.1), (.94 if L > 12 else 2, .5, 1.1)):
                    if a < 1 and L * a - b > .3 and L * a + b < L - .3 and abs(L * a - m) > b + .75: sash(G, L * a - b, L * a + b, h + lo, h + 2.15, fr, 2 if b > .6 else 1)
            elif lod < 2 or v or L > 7: [sash(G, L * a - b, L * a + b, h + 1., h + 2.1, fr, 2 if b > .6 else 1) for a, b in (((.27, .7), (.74, .45)) if (i + ord(q)) % 2 else ((.3, .4), (.68, .75))) if L > 4.5 or a < .5]
def base(s, f, w, l, y, sink, c='#a7a39a', h=.35):
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)): f[q].slab(-.05, L + .05, y - sink, y + h, 0, .06, 'concrete', P_(c))
def crown(s, w, l, e, k, c, i, face, d, wood='#7a5a40', o=.75, m=.5):
    """처마 e 에서 시작하는 기와지붕. w >= l. k: p 팔작, h 모임, g 맞배"""
    x, z = w / 2 - o, l / 2 - o; near = face if d < 26 and s.fine else ''
    if k == 'p': gh = l * .27; r = l / 2 - gh; gx = w / 2 - r * .9; gy = e + r * m; coarse(s, d > 48, lambda: R.paljak(s, -x, x, -z, z, e, gy, gy + gh * m * 1.3, -gx, gx, gh, c, wood=wood, o=o, cc=dark(c, .88), disc='#b9bab6' if d < 30 else None, near=near, low='#6a5a4a', r=.1))
    elif k == 'h': coarse(s, d > 48, lambda: R.giwa(s, -x, x, -z, z, e, l * .25, c, o, cc=dark(c, .88), near=near, low='#6a5a4a', r=.1))
    else:
        g = .46; coarse(s, d > 48, lambda: R.gable(s, -l / 2, 0, l / 2, -w / 2, w / 2, e, e + l / 2 * g, c, 'giwa', ax='x', near=d < 26, end=d < 30, cc=dark(c, .88), r=.09))
        [s.bar((a, e - .04, b), (a, e + l / 2 * g - .06, 0), .08, .2, S, M('#6a5a4a')) for a in (-w / 2 + .06, w / 2 - .06) for b in (-l / 2, l / 2)]
    return x, z
def hanok(s, i, w, l, F, wall, roof, k, y, sink, face, d, wood=None, fr=None):
    """기와집: 고른 칠벽, 시멘트 밑단, 넓은 처마, 나무 합각"""
    o = .8 if l > 8.5 else .6 if l > 6 else .4; n = int(F); C = wallof(wall); x, z = w / 2 - o, l / 2 - o; h = 2.65 + 2.9 * (n - 1); e = y + h; W, L = 2 * x, 2 * z
    f = block(s, -x, x, -z, z, y - sink, e + .12, S, P_(C)); k == 'g' and flank(s, -x, x, -z, z, e + .1, z * .46, P_(C), 'x'); base(s, f, W, L, y, sink)
    if s.lod < 2 and i % 3 == 1: [f[q].rect(0, a, y + .35, y + 1.05, S, P_(('#8f6a55', '#9c9a92', '#7c5a4a')[i // 3 % 3]), .02, step=3) for q, a in (('s', W), ('n', W), ('e', L), ('w', L))]
    if s.lod < 1: [f[q].slab(-.03, a + .03, e - .2, e - .02, 0, .07, S, M('#6b4f3c')) for q, a in (('s', W), ('n', W), ('e', L), ('w', L))]
    if n > 1: [f[q].slab(-.05, a + .05, y + 2.82, y + 2.98, 0, .12, S, M('#c9c6bd')) for q, a in (('s', W), ('n', W), ('e', L), ('w', L))]
    fit(s, f, W, L, y, n, i, face, fr or ('#e3e4e0', '#6f5a48', '#c9ccca')[i % 3], ('#6b4a38', '#8a8f90', '#4d5458')[i % 3]); crown(s, w, l, e, k, roof, i, face, d, wood or ('#7a5a40', '#94623c', '#c9c4b6')[i % 3], o)
def slate(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """낮은 헛간과 옛 집: 시멘트 벽, 물결 슬레이트, 널문과 작은 창"""
    o = .35; C = wallof(wall); x, z = w / 2 - o, l / 2 - o; e = y + F; W, L = 2 * x, 2 * z; f = block(s, -x, x, -z, z, y - sink, e, S, P_(C)); base(s, f, W, L, y, sink, '#8f8c84', .25)
    if k == 'm':
        r = min(.9, l * .13); t = R.tone(roof, 'wave'); back = face == 's'; a, b = (e + r, e) if back is False and face == 'n' else (e, e + r)
        lo, hi = (-l / 2, l / 2); a, b = (e + r, e) if face == 'n' else (e, e + r); P = [(-w / 2, a, lo), (w / 2, a, lo), (w / 2, b, hi), (-w / 2, b, hi)]; P = P if b > a else [P[3], P[2], P[1], P[0]]; R.plane(s, *P, t, 'wave', low='#77736a')
        T = e + r - .02; u = z if b > a else -z; s.quad([(-x, e, u), (x, e, u), (x, T, u), (-x, T, u)], (0, 0, u), S, P_(C), step=4); [s.quad([(v, e, -u), (v, e, u), (v, T, u), (v, T, u)], (v, 0, 0), S, P_(C), flat=True) for v in (-x, x)]
    elif k == 'h': R.giwa(s, -x, x, -z, z, e, l * .22, roof, o, mat='wave', lift=0, end=False, sag=.02, near='', low='#77736a', r=.09)
    else: r = l * .2; R.gable(s, -l / 2, 0, l / 2, -w / 2, w / 2, e - .04, e + r, roof, 'wave', ax='x', low='#77736a'); flank(s, -x, x, -z, z, e, r * z / (l / 2), P_(C), 'x')
    for q, a in (('s', W), ('n', W), ('e', L), ('w', L)):
        G = out(f[q], .02); t = min(1.85, F - .2)
        if q == face:
            m = a * (.35 if i % 2 else .66); G.slab(m - .5, m + .5, y + .08, y + t, 0, .05, S, M(('#6a4d3a', '#7d6a55', '#5b6a62')[i % 3])); s.lod < 2 and [G.slab(m - .5, m + .5, y + v, y + v + .05, .05, .075, S, M('#4d392c')) for v in (.5, 1.4)]
            if a > 5: [G.glaze(a * v - .45, a * v + .45, y + t - .75, y + t - .1, 2, [1], '#7f7468', '#3b4144') for v in ((.75, .93) if i % 2 else (.1, .28)) if a * v > .8 and a * v < a - .8]
        elif a > 4 and s.lod < 2: G.glaze(a * .5 - .4, a * .5 + .4, y + t - .7, y + t - .15, 2, [1], '#8b8880', '#3b4144')
def garage(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """앞이 트인 차고와 창고: 앞은 쇠기둥 줄, 옆과 뒤는 골판 벽. 앞은 늘 긴 쪽(s 나 n)이다"""
    x, z = w / 2 - .15, l / 2 - .3; C = wallof(wall); fr = 1 if face == 'n' else -1; r = l * (.09 if k == 'm' else .13); e = y + F; hi, lo = e + (r if k == 'm' else 0), e; back = -z * fr
    A, B = ((-w / 2, hi, l / 2 * fr), (w / 2, hi, l / 2 * fr)), ((w / 2, lo, -l / 2 * fr), (-w / 2, lo, -l / 2 * fr))
    if k == 'm': lid(s, *B, *A, .14, roof, '#aeb3b5', '#8b9092'); s.lod < 2 and seams(s, *B, *A, .5, dark(roof, .88)); s.bar(*A, .12, .3, S, M(dark(roof, .8)))
    else: pitch(s, -w / 2, w / 2, -l / 2, l / 2, e, r, roof, '#aeb3b5', 0, ax='x', gap=.5 if s.lod < 2 else 0, seam=dark(roof, .88)); flank(s, -x, x, -z, z, e, r * .94, P_(C), 'x')
    def wall_(a, b, h0, h1):
        n = (a[1] - b[1], b[0] - a[0]); L = math.dist(a, b)
        for v in (-.05, .05): s.quad([(a[0] + n[0] / L * v, y - sink, a[1] + n[1] / L * v), (b[0] + n[0] / L * v, y - sink, b[1] + n[1] / L * v), (b[0] + n[0] / L * v, h1, b[1] + n[1] / L * v), (a[0] + n[0] / L * v, h0, a[1] + n[1] / L * v)], (n[0] * v, 0, n[1] * v), S, P_(C, 1. if v * fr * (1 if a[1] == b[1] else 0) <= 0 else .5), step=3)
        if s.lod < 2: m = max(2, round(L / (.4 if s.fine else 2.4))); [s.bar((a[0] + (b[0] - a[0]) * j / m, y, a[1] + (b[1] - a[1]) * j / m), (a[0] + (b[0] - a[0]) * j / m, h0 + (h1 - h0) * j / m - .1, a[1] + (b[1] - a[1]) * j / m), .03, .13, S, P_(C, .8)) for j in range(1, m)]
    wall_((-x, back), (x, back), lo - .1, lo - .1); [wall_((q, back), (q, -back), lo - .1, hi - .16) for q in (-x, x)]
    n = max(1, round(w / 4.2)); [post(s, -x + 2 * x * j / n, z * fr, y - sink, hi - .1, .15, '#7d8386') for j in range(n + 1)]; s.box((-x, y - sink, -z), (x, y + .06, z), 'concrete', P_('#a19e96'), skip='b', step=3)
def bricks(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """벽돌집: k 는 f 평지붕, e 평지붕 둘레에 기와를 두름, h 모임 기와지붕, p 팔작"""
    o = {'f': .45, 'e': .85, 'q': .2}.get(k, .9); n = int(F); C = wallof(wall); x, z = w / 2 - o, l / 2 - o; h = 3. * n + .1; e = y + h; W, L = 2 * x, 2 * z; f = block(s, -x, x, -z, z, y - sink, e, S, P_(C)); J = (('s', W), ('n', W), ('e', L), ('w', L))
    for q, a in J: brick(f[q], 0, a, y + .5, e, C, .01, .8 if s.lod < 2 else 1.6); f[q].slab(-.05, a + .05, y - sink, y + .5, 0, .06, 'concrete', P_('#c6c3ba')); n > 1 and f[q].slab(-.04, a + .04, y + 2.95, y + 3.15, 0, .06, S, M('#cfcbc1'))
    fit(s, f, W, L, y + .05, n, i, face, '#e6e6e2', '#7a6655')
    if k in 'hp': crown(s, w, l, e, k, roof, i, face, d, '#8a6446', o); return
    X, Z = w / 2, l / 2; s.box((-X, e, -Z), (X, e + .22, Z), S, M('#d9d6cd'), step=3); s.quad([(-X + .3, e + .25, -Z + .3), (X - .3, e + .25, -Z + .3), (X - .3, e + .25, Z - .3), (-X + .3, e + .25, Z - .3)], (0, 1, 0), S, P_(roof if k == 'f' else '#b3ae9e'), step=3)
    if k == 'f': [s.box(a, b, S, P_('#c3beb1'), step=4) for a, b in (((-X, e + .2, -Z), (X, e + .55, -Z + .2)), ((-X, e + .2, Z - .2), (X, e + .55, Z)), ((-X, e + .2, -Z), (-X + .2, e + .55, Z)), ((X - .2, e + .2, -Z), (X, e + .55, Z)))]
    else:   # 둘레 기와: 바깥은 낮고 안은 높은 네 비탈
        E = [(-X - .1, -Z - .1), (X + .1, -Z - .1), (X + .1, Z + .1), (-X - .1, Z + .1)]; v = .55 if k == 'q' else 1.; rise = e + (.62 if k == 'q' else .95); I = [(-X + v, -Z + v), (X - v, -Z + v), (X - v, Z - v), (-X + v, Z - v)]; t = R.tone(roof)
        for j in range(4): m = (j + 1) % 4; R.plane(s, (E[j][0], e + .2, E[j][1]), (E[m][0], e + .2, E[m][1]), (I[m][0], rise, I[m][1]), (I[j][0], rise, I[j][1]), t, 'giwa', ends=None); s.quad([(I[j][0], e + .2, I[j][1]), (I[m][0], e + .2, I[m][1]), (I[m][0], rise, I[m][1]), (I[j][0], rise, I[j][1])], (-(I[j][0] + I[m][0]), 0, -(I[j][1] + I[m][1])), S, P_('#b3ae9e'), step=4); R.cap(s, [(I[j][0], rise - .02, I[j][1]), (I[m][0], rise - .02, I[m][1])], .13, .16, R.tone(dark(roof, .88))); s.bar((E[j][0], e + .19, E[j][1]), (E[m][0], e + .19, E[m][1]), .12, .12, S, M(dark(roof, .8)))
    if s.lod < 2: s.box((X - 3., e + .2, -1.), (X - 1.6, e + 1.5, .4), S, M('#4f7fae'), step=4)
# ---- 한 곳에만 쓰는 모형. (s, 폭, 길이, 높이, 바닥, 묻힌 밑) ----
def port14(s, w, l, F, y, b):
    """56.21km 길 쪽 짧은 면(n)이 트인 긴 차고. 푸른 쇠지붕, 양옆은 세로 널판"""
    x, z, e = w / 2 - .1, l / 2, y + 3.1; lid(s, (-w / 2, e, -z), (w / 2, e, -z), (w / 2, e + .35, z + .3), (-w / 2, e + .35, z + .3), .16, '#5b8fc4', '#4b7fae', '#8b9092'); s.bar((-w / 2, e + .3, z + .3), (w / 2, e + .3, z + .3), .1, .26, S, M('#3f74ad')); m = round(l / (.32 if s.fine else 1.6))
    for q in (-x, x): s.box((q - .03, b, -z + .1), (q + .03, e - .05, z), S, P_('#6d675d'), step=3); [s.box((q - .07, y, a - .11), (q + .07, e - .05, a + .11), S, P_(('#8a8274', '#787064', '#958c7c')[j % 3]), skip='tb', flat=True) for j in range(m) for a in [-z + .3 + (l - .4) * j / m]]; [post(s, q, v, b, e + .1, .16, '#8b9092') for v in (-z + .1, 0, z - .05)]
    s.box((-x, b, -z), (x, e - .05, -z + .1), S, P_('#4d4a45'), step=3); s.box((-x, b, -z), (x, y + .05, z), 'concrete', P_('#a19e96'), step=3)
def twin12(s, w, l, F, y, b):
    """56.244km 벽돌 이층집. 이층은 둘레가 난간 있는 옥상이고 넓은 처마의 기와 팔작지붕이 덮는다. 길 쪽은 w 면(합각)"""
    x, z = w / 2 - 1.2, l / 2 - 1.2; C = '#b07850'; f = block(s, -x, x, -z, z, b, y + 3.6, S, P_(C)); u = block(s, -x + 1.5, x - 1.2, -z + 1.3, z - 1.3, y + 3.6, y + 6.2, S, P_('#c9c0ae'))
    for q, a in (('s', 2 * x), ('n', 2 * x), ('e', 2 * z), ('w', 2 * z)): brick(f[q], 0, a, y + .9, y + 3.4, C, .01, .8); f[q].slab(-.05, a + .05, b, y + .9, 0, .08, 'concrete', P_('#bdbab1')); f[q].slab(-.35, a + .35, y + 3.35, y + 3.65, 0, .4, S, M('#d6d2c7'))
    G = out(f['w'], .03); sash(G, 1., 2.8, y + 1.7, y + 3., '#6b4a38'); door(G, 4.6, y + 1., '#5d4232', 1.2, 2.1); sash(G, 7., 8.8, y + 1.7, y + 3., '#6b4a38'); G.slab(3.6, 6.8, b, y + .95, 0, 1.6, 'concrete', P_('#b9b5ab')); [G.slab(3.6, 6.8, b, y + .95 - .3 * j, 1.6 + .3 * (j - 1), 1.6 + .3 * j, 'concrete', P_('#aeaaa0')) for j in (1, 2)]
    [sash(out(f[q], .03), a, a + 1.6, y + 1.7, y + 3., '#6b4a38') for q in 'nse' for a in (1.5, 6.5)]; [sash(out(u[q], .03), a, a + 1.5, y + 4.4, y + 5.7) for q in 'nswe' for a in (1., 4.5)]
    rail(s, [(-x - .25, -z - .25), (x + .25, -z - .25), (x + .25, z + .25), (-x - .25, z + .25), (-x - .25, -z - .25)], y + 3.65, .95, '#e6e6e2', .16); [post(s, a, c, y + 3.6, y + 6.2, .2, '#d6d2c7') for a in (-x, x) for c in (-z, z)]; crown(s, w, l, y + 6.2, 'p', '#454a50', 0, 'w', 18, '#a5663f', 1.2, .34)
def office32(s, w, l, F, y, b):
    """57.12km 흰 이층 사무동. 앞(n, 동쪽)의 오른쪽은 큰 창 둘씩 난 덩이와 붉은 벽돌 띠, 왼쪽은 기둥이 선 트인 복도. 옥상에 누런 물통"""
    x, z = w / 2, l / 2; W = P_('#dcdcd8'); T = y + 6.9; f = block(s, -x, x, -z, z - 1.7, b, T, S, W, '#a9a59a'); g = block(s, -x, -x + 10.4, z - 1.7, z, b, T, S, W); s.box((-x, T - .02, z - 1.7), (x, T + .02, z), S, P_('#a9a59a'), step=3)
    n = out(g['n'], .02)                                                                         # 왼쪽(a=0)이 x+ 쪽
    for a in (.6, 5.5):
        [brick(n, p, p + .55, y + .2, y + 6.3, '#8a4a3b', .0, .8) for p in (a, a + 3.75)]
        for v in (.9, 4.): n.glaze(a + .75, a + 3.55, y + v, y + v + 1.9, 3, [1, 2], '#2f3336', '#39434a', deep=.08)
    [n.slab(p, p + .28, y, T, 0, .16, S, W) for p in (-.0, 4.95, 10.1)]
    for v in (0, 3.35, 6.6): s.box((-x + 10.4, y + v - (.25 if v else 1.2), z - 1.75), (x, y + v + .05, z), S, W, step=3)
    [s.box((p - .22, y, z - .45), (p + .22, T, z), S, W, step=4) for p in (-x + 10.7, -x + 15.3, -x + 19.9, x - .22)]; rail(s, [(-x + 10.4, z - .12), (x, z - .12)], y + 3.4, 1.0, '#8a4a3b', .18); m = out(f['n'], .02); L = w - 10.4
    [brick(m, 0, L, y + v, y + v + .85, '#8a4a3b', 0., .8) for v in (.05, 3.4)]
    for v in (0, 3.35): [m.glaze(p, p + 2.2, y + v + 1., y + v + 2.4, 2, [1], '#e6e6e2', '#4b575c') for p in (.8, 5.2, 11.2)]; door(m, 8.6, y + v + .05, '#8b9092', 1.6, 2.2)
    for q, a in (('s', w), ('e', l - 1.7), ('w', l - 1.7)): h = out(f[q], .02); [h.glaze(a * (j + .5) / 5 - .9, a * (j + .5) / 5 + .9, y + v + 1., y + v + 2.4, 2, [1], '#c9ccca', '#4b575c') for j in range(5) for v in (0, 3.35)]
    [s.box(p, q, S, W, step=4) for p, q in (((-x, T, -z), (x, T + .6, -z + .2)), ((-x, T, z - .2), (x, T + .6, z)), ((-x, T, -z), (-x + .2, T + .6, z)), ((x - .2, T, -z), (x, T + .6, z)))]; s.box((-x + 4., T, 1.), (-x + 7.2, T + 2.3, 4.2), S, W, step=4); k = 12 if s.fine else 6
    for j in range(k): t0, t1 = [math.tau * q / k for q in (j, j + 1)]; p = lambda t, v: (-x + 9.4 + .85 * math.cos(t), T + v, 2.5 + .85 * math.sin(t)); s.quad([p(t0, .3), p(t1, .3), p(t1, 1.6), p(t0, 1.6)], (math.cos(t0), 0, math.sin(t0)), S, M('#d9a92c'), flat=True); s.quad([p(t0, 1.6), p(t1, 1.6), (-x + 9.4, T + 1.8, 2.5), (-x + 9.4, T + 1.8, 2.5)], (0, 1, 0), S, M('#e0b23a'), flat=True)
def shed28(s, w, l, F, y, b):
    """57.03km 짙은 회색 골판 큰 창고. 북쪽 박공(s 면)의 오른쪽 반이 트였고 그 안이 어둡다"""
    x, z, h = w / 2 - .25, l / 2 - .25, F; C = '#5d636b'; e = y + h; f = block(s, -x, x, -z, z, b, e, S, P_(C)); flank(s, -x, x, -z, z, e, 1.6, P_(C)); L = {'s': 2 * x, 'n': 2 * x, 'e': 2 * z, 'w': 2 * z}
    [corr(f[q], a, y + .3, e, C, .45, .74) for q, a in L.items()]; pitch(s, -w / 2, w / 2, -l / 2, l / 2, e, 1.6, '#8f9597', '#c9cccc', 0, gap=.7); G = out(f['s'], .03); G.rect(.9, x + 1.5, y, y + 4.2, S, M('#2b2f31'), .02, step=3); G.slab(.7, x + 1.7, y + 4.2, y + 4.45, 0, .12, S, M('#7d8386')); [G.slab(p, p + .2, y, y + 4.3, 0, .12, S, M('#7d8386')) for p in (.7, x + 1.5)]; G.slab(x + 3.4, x + 4.4, y + .05, y + 2.15, .02, .08, S, M('#6b7174')); [G.slab(1.3 + 1.9 * j, 2.6 + 1.9 * j, y, y + (1.1, 1.7, .8)[j], .03, .1, S, M(('#7a5f45', '#5a6468', '#8a8578')[j])) for j in range(3)]; [f[q].slab(-.05, a + .05, b, y + .3, 0, .07, 'concrete', P_('#8b8881')) for q, a in L.items()]
def tower68(s, w, l, F, y, b):
    """57.43km 강 쪽 이층집. 갈색 벽돌벽, 아래층과 위층을 두른 파란 기와, 이층을 둘러싼 짙은 철 차양과 기둥, 북쪽 바깥 계단과 회색 조립식 창고. 앞은 길 쪽(n)"""
    x, z = w / 2 - 1., l / 2 - 1.; X, Z = w / 2, l / 2; B = '#54453d'; T = '#2b5f9e'; D = '#3b4043'; WH = M('#e4e6e4'); f = block(s, -x, x, -z, z, b, y + 2.75, S, P_(B))
    def ring(x1, z1, h1, x0, z0, h0, c, tex, n=None):
        E = [(-x1, -z1), (x1, -z1), (x1, z1), (-x1, z1)]; I = [(-x0, -z0), (x0, -z0), (x0, z0), (-x0, z0)]
        for j in range(4):
            m = (j + 1) % 4; R.plane(s, (E[j][0], h1, E[j][1]), (E[m][0], h1, E[m][1]), (I[m][0], h0, I[m][1]), (I[j][0], h0, I[j][1]), R.tone(c), tex, (.2, .2), .05, c, '#d9dbd8' if n else D)
            if n: R.cap(s, R.hipline((E[j][0], h1, E[j][1]), (I[j][0], h0, I[j][1]), .2, .05, s.fine), .14, .18, R.tone(dark(c)), (c, .4))
    for q, a in (('n', 2 * x), ('s', 2 * x), ('e', 2 * z), ('w', 2 * z)): brick(f[q], 0, a, y + .3, y + 2.7, B, .0, .8)
    base(s, f, 2 * x, 2 * z, y, y - b); s.box((-X + .15, y + 2.7, -Z + .15), (X - .15, y + 2.98, Z - .15), S, WH, step=3); ring(X, Z, y + 2.98, x - .5, z - .5, y + 3.95, T, 'giwa', 1)
    G = out(f['n'], .03); G.glaze(5.2, 7.1, y + .1, y + 2.4, 2, [1], '#6a4a38', '#4b5b60'); [sash(G, a, a + 1.9, y + .8, y + 2.3) for a in (1.6, 8.6, 12.)]; G = out(f['s'], .03); sash(G, 5., 8.4, y + 1.1, y + 2.); [sash(out(f['w'], .03), a, a + 1.6, y + 1., y + 2.2) for a in (2., 6.6)]
    u, v = x - 2.6, z - 2.2; g = block(s, -u, u, -v, v, y + 3., y + 6.6, S, P_('#584439'))                                        # 이층은 안쪽으로 물러나 있다
    for q, a in (('n', 2 * u), ('s', 2 * u), ('e', 2 * v), ('w', 2 * v)): H_ = out(g[q], .03); m = max(2, round(a / 3.4)); [H_.glaze(a * (j + .5) / m - .9, a * (j + .5) / m + .9, y + 3.9, y + 5.5, 2, [1], '#cfd2cf', '#39434a') for j in range(m)]
    ring(X - .1, Z - .1, y + 5.2, u, v, y + 5.75, D, 'wave'); s.box((-u - .5, y + 5.8, -v - .5), (u + .5, y + 6.05, v + .5), S, WH, step=4); ring(u + .9, v + .9, y + 6.05, u - .7, v - .7, y + 6.8, T, 'giwa', 1)
    [post(s, p, q, y + 3.3, y + 5.3, .09, '#8b9294') for p in (-x + .2, -x / 3, x / 3, x - .2) for q in (-z + .2, z - .2)]; [post(s, p, 0, y + 3.3, y + 5.3, .09, '#8b9294') for p in (-x + .2, x - .2)]; [post(s, p, q, b, y + 5.25, .07, D) for p in (-X + .1, X - .1) for q in (-Z + .1, Z - .1)]
    block(s, -u + .8, u - .8, -v + .8, v - .8, y + 6.6, y + 7.6, S, P_('#7a4f36')); R.paljak(s, -u + .8, u - .8, -v + .8, v - .8, y + 7.5, y + 8.2, y + 9.2, -u + 2., u - 2., 1.6, '#3d4246', wood='#7a4f36', o=1., cc='#2d3134', disc='#b9bab6', near='n', low='#34383b')
    n, r, k, z0 = 12, .27, x + .02, z - .6                                                                                        # 북쪽 벽을 따라 길 쪽에서 강 쪽으로 오르는 계단, 벽돌 난간에 흰 갓돌
    [s.box((k, b if j < 2 else y + r * (j - 2), z0 - .38 * (j + 1)), (k + 1.2, y + r * (j + 1), z0 - .38 * j), 'concrete', P_('#b9b6ad'), flat=True) for j in range(n)]; z1 = z0 - .38 * n; h = y + r * n; o = k + 1.2
    for a, c in ((-.45, B), (.72, None)):
        if c: s.quad([(o + .1, y + a, z0), (o + .1, h + a, z1), (o + .1, h + .7, z1), (o + .1, y + .7, z0)], (1, 0, 0), S, P_(c), step=3); s.quad([(k + 1.2, y + .2, z0), (k + 1.2, h + .2, z1), (k + 1.2, h + .7, z1), (k + 1.2, y + .7, z0)], (-1, 0, 0), S, P_(c), step=3)
        s.bar((o + .06, y + a, z0), (o + .06, h + a, z1), .16, .16, S, WH)
    s.box((x - .4, h - .3, -z), (o + .1, h, z1), 'concrete', P_('#d9dbd8'), step=3); s.box((o - .05, h, -z), (o + .1, h + .7, z1), S, P_(B), step=3); s.box((o - .1, h + .7, -z), (o + .15, h + .82, z1), S, WH, step=3); s.box((x - .4, h, -z), (o, h + .75, -z + .15), S, P_(B), step=3)
    c = block(s, x + .05, x + 2.9, -z - .3, z1 - .9, b, y + 2.35, S, P_('#b3b7b6')); s.box((x + .02, y + 2.35, -z - .55), (x + 3.1, y + 2.47, z1 - .7), S, M('#3f78b5'), step=4); sash(out(c['e'], .03), 1.6, 2.4, y + 1.1, y + 1.8)
def red75(s, w, l, F, y, b):
    """57.443km 붉은 벽돌 단층. 앞벽 위에 회색 기와 띠, 가운데 검은 대문 위에 초록 둥근 지붕"""
    bricks(s, 1, w, l, 1, '#8f5c4e', '#7b8288', 'q', y, y - b, 's', 9); x, z = w / 2 - .2, l / 2 - .2; m = 7
    s.box((-1.2, y - .1, z - .02), (1.2, y + 2.5, z + .07), S, M('#24272a'), step=4); [s.bar((-1.1 + .2 * j, y + .1, z + .1), (-1.1 + .2 * j, y + 2.3, z + .1), .03, .03, S, M('#5c6266')) for j in range(12)]
    for j in range(m): t0, t1 = [math.pi * q / m for q in (j, j + 1)]; p = lambda t, d: (-1.6 * math.cos(t), y + 3.45 + .9 * math.sin(t), d); [s.quad([p(t0, z - 2.4), p(t1, z - 2.4), p(t1, z + .1), p(t0, z + .1)], (k * -math.cos(t0 + .2), k * math.sin(t0 + .2), 0), S, M(c), flat=True) for k, c in ((1, '#2f8a66'), (-1, '#6fb396'))]
    [post(s, a, v, y + 3.3, y + 3.45, .08, '#e2e4e2') for a in (-1.55, 1.55) for v in (z - 2.3, z)]                      # 둥근 지붕은 대문 안쪽 벽 위에 얹혀 길로 나오지 않는다
def hall113(s, w, l, F, y, b):
    """57.628km 길가 흰 기와집. 남쪽 합각은 주황 널, 그 아래 이층 앞의 붉은 벽돌 난간. 북쪽 벽에 창 넷"""
    hanok(s, 0, w, l, 1, '#dedcd6', '#454a50', 'p', y, y - b, 'e', 6, '#c47a35'); x, z = w / 2 - .8, l / 2 - .8; g = H.Face(s, (x + .95, 0, -z), (0, 1), (1, 0)); s.box((x, y + 2.2, -z), (x + .95, y + 2.32, z * .5), 'concrete', P_('#c9c6bd'), step=3); s.box((x + .8, y + 2.2, -z), (x + .94, y + 2.7, z * .5), S, P_('#9c6250'), step=3); brick(g, 0, z * 1.5, y + 2.2, y + 2.7, '#9c6250', .0, .8); [post(s, x + .85, v, b, y + 2.2, .16, '#d6d4cd') for v in (-z + .1, z * .5 - .1)]
    f = H.Face(s, (x, 0, z), (-1, 0), (0, 1)); [sash(out(f, .05), a, a + 1.2, y + 1., y + 2.2, '#8b9092') for a in (.6, 2.4, 4.6, 6.4)]
def villa57(s, w, l, F, y, b):
    """57.71km 오른쪽 이층집(2024-09 참고 자료의 네 자리). 길게 놓인 주황 기와 맞배지붕에 길 쪽으로 박공 하나가 더 나오고, 그 앞을 돌판 띠를 두른 긴 노대가 지나간다. 노대 난간은 어긋난 검은 살, 아래층은 차고 문과 큰 유리. 높이는 참고 자료로 잰 어림"""
    W = P_('#dcdad4'); G = '#7f8386'; K = '#2b2e31'; T = '#c98a62'; x, z = w / 2 - .5, l / 2 - .5; e = y + 5.75; g = z - .55; f = block(s, -x, x, -z, g - .9, b, e, S, W)
    a0, a1 = -3., 5.2; am = (a0 + a1) / 2; block(s, a0, a1, g - 2.2, g + .35, b, e, S, W)
    R.gable(s, -l / 2, 0, l / 2, -w / 2, w / 2, e - .12, e + 1.75, T, 'giwa', ax='x', near=s.fine, end=s.fine, cc='#a96a48', r=.1)
    R.gable(s, a0 - .55, am, a1 + .55, 0, l / 2 + .25, e - .1, e + 1.7, T, 'giwa', near=s.fine, end=s.fine, cc='#a96a48', r=.1)
    h = lambda q: e - .12 + 1.87 * (1 - abs(q) / (l / 2)) - .1                                                                     # 옆벽의 박공
    for v in (-x, x): s.quad([(v, e - .1, -z), (v, e - .1, g - .9), (v, h(g - .9), g - .9), (v, h(0), 0)], (v, 0, 0), S, W, flat=True); s.quad([(v, e - .1, -z), (v, h(0), 0), (v, h(-z), -z), (v, h(-z), -z)], (v, 0, 0), S, W, flat=True); [s.bar((v * 1.02, h(0) + .02, 0), (v * 1.02, h(k * z) - .0, k * z), .1, .22, S, M(G)) for k in (-1, 1)]
    p = g + .35; s.quad([(a0, e - .05, p), (a1, e - .05, p), (am, e + 1.55, p), (am, e + 1.55, p)], (0, 0, 1), S, W, flat=True); [s.bar((am, e + 1.62, p + .3), (q, e - .08, p + .3), .1, .24, S, M(G)) for q in (a0 - .5, a1 + .5)]
    s.box((am - .8, e + .12, p - .02), (am + .8, e + .62, p + .05), S, M(K), step=5)                                                 # 박공의 가로 창
    [s.box((q - .3, b, p - .5), (q + .1, e, p + .06), S, M(G), step=4) for q in (a0 + .1, a1)]; [s.box((k * x - .2, b, -z - .04), (k * x + .2, e, -z + .5), S, M(G), step=4) for k in (-1, 1)]
    u = y + 3.; X = lambda F_, q0, q1, *a, **k: F_.glaze(q0, q1, *a, **k)
    A = H.Face(s, (a1, 0, p + .03), (-1, 0), (0, 1)); X(A, 1., 1.6, u + .7, u + 2.1, 1, [1], K, '#1f2326'); X(A, 2., 5.2, u + .05, u + 2.35, 3, [1], K, '#1f2326', '#39434a'); X(A, 6., 6.7, u + .5, u + 2.2, 1, [1], K, '#1f2326')
    X(A, .5, 3.6, y + .1, y + 2.2, 3, [1], K, '#171a1c', '#2a3034'); X(A, 4.7, 5.6, y + 1.05, y + 2.1, 1, [1], K, '#1f2326')
    B = H.Face(s, (a0, 0, g - .87), (-1, 0), (0, 1)); L = a0 + x; X(B, .5, 2., u + .05, u + 2.3, 2, [1], K, '#1f2326'); B.slab(.3, 2.2, u + 2.45, u + 2.6, 0, .9, S, M('#4a4e51')); B.slab(L - .5, L, b, e, 0, .04, S, M(G))
    d1 = z + 1.35; c0, c1 = -x + .1, a1 - 2.; s.box((c0, u - .9, g - .95), (c1, u, d1), S, P_('#8f908d'), step=3); s.lod < 2 and [s.box((c0 + (c1 - c0) * j / 8 - .015, u - .88, d1), (c0 + (c1 - c0) * j / 8 + .015, u - .02, d1 + .015), S, M('#74766f'), step=5) for j in range(1, 8)]
    s.box((c0, b, g - .9), (c0 + .3, u - .9, d1 - .1), S, P_('#c9c7c0'), step=3); [s.box((q - .2, b, d1 - .55), (q + .2, u - .9, d1 - .1), S, P_('#cfcdc6'), step=4) for q in (c0 + 2.3, c0 + 5.6)]
    s.box((c0 + 2.5, y + .05, d1 - .75), (c0 + 5.4, y + 2.1, d1 - .68), S, M('#b3ae9c'), step=4); s.fine and [s.box((c0 + 2.5, y + .2 + .14 * j, d1 - .68), (c0 + 5.4, y + .23 + .14 * j, d1 - .665), S, M('#8d8978'), step=5) for j in range(13)]; s.box((c0 + .3, b, d1 - 1.8), (c1, y + .05, d1 + .1), 'concrete', P_('#b0ada4'), step=4)
    r0 = u + 1.02; P = [(c0 + .06, g - .85), (c0 + .06, d1 - .06), (c1 - .06, d1 - .06), (c1 - .06, p + .1)]                         # 노대 난간
    for (q0, v0), (q1, v1) in zip(P, P[1:]):
        n = max(1, round(math.dist((q0, v0), (q1, v1)) / 1.35)); at_ = lambda t, h_: (q0 + (q1 - q0) * t, h_, v0 + (v1 - v0) * t); s.bar(at_(0, r0), at_(1, r0), .05, .05, S, M(K)); s.bar(at_(0, u + .1), at_(1, u + .1), .04, .04, S, M(K)); [s.bar(at_(j / n, u), at_(j / n, r0), .05, .05, S, M(K)) for j in range(n + 1)]
        if s.lod < 2: [s.bar(at_((j + i0) / n, u + .1 + .9 * h0), at_((j + i1) / n, u + .1 + .9 * h1), .03, .03, S, M(K)) for j in range(n) for i0, h0, i1, h1 in ((0, .25, .45, 1.), (.1, 1., .7, 0.), (.4, 0., 1., .85), (.55, .45, 1., .1), (0., .6, .3, .75))]
    V = H.Face(s, (-x, 0, g - .9), (0, -1), (-1, 0)); V.slab(-.02, 3.4, b, u + 1.75, .04, .12, S, P_('#8a8e92')); X(V, 5.1, 6.2, u + .7, u + 2., 1, [1], K, '#1f2326'); X(V, 3.6, 4.2, u + 1.3, u + 1.8, 1, [1], K, '#1f2326'); V.slab(3.4, z + g - .9, u - .25, u, 0, .05, S, M(G))   # 북쪽 옆벽: 회색 가림벽과 창
    C = H.Face(s, (x, 0, -z), (0, 1), (1, 0)); X(C, 1.6, 3.2, u + .7, u + 2., 2, [1], K, '#1f2326'); X(C, 1.6, 3.2, y + .8, y + 2.1, 2, [1], K, '#1f2326')
def shop77(s, w, l, F, y, b):
    """57.472km 흰 타일을 붙인 가게 앞채(글자는 넣지 않음). 네모 기둥 둘 사이로 들어간 초록 테 문, 뒤로 긴 기와 살림채"""
    x, z = w / 2, l / 2; g = z - 6.; W = P_('#c6cac9'); f = block(s, -x + .3, x - .3, -z + .5, g, b, y + 2.9, S, P_('#dad7cc')); R.gable(s, -x - .2, 0, x + .2, -z, g + .1, y + 2.8, y + 4.4, '#474c52', 'giwa', near=False); [s.quad([(-x + .3, y + 2.9, v), (x - .3, y + 2.9, v), (0, y + 4.3, v), (0, y + 4.3, v)], (0, 0, k), S, P_('#dad7cc'), flat=True) for v, k in ((-z + .5, -1), (g, 1))]
    [sash(out(f[q], .03), a, a + 1.5, y + 1., y + 2.1) for q in 'ew' for a in (1.5, 5., 8.6)]; h = block(s, -x, x, g, z - 1.6, b, y + 3.7, S, W, '#a9a59a'); s.box((-x, y + 2.75, z - 1.6), (x, y + 3.9, z), S, W, step=3); s.box((-x, y + 2.6, z - .06), (x, y + 2.75, z + .06), S, M('#b04a44'), step=4); [s.box((p, b, z - .5), (p + .5, y + 2.8, z), S, W, step=4) for p in (-x, x - .5, .3)]; s.box((-x, b, z - 1.6), (x, y + .12, z), 'concrete', P_('#b9b6ad'), step=3)
    if s.fine: [s.box((-x - .005, y + v, z - .5), (x + .005, y + v + .015, z + .006), S, M('#b3b6b5'), skip='tb', flat=True) for v in (2.95, 3.2, 3.45, 3.7)]; [s.box((-x + .25 * j, y + 2.76, z), (-x + .25 * j + .012, y + 3.9, z + .008), S, M('#b3b6b5'), skip='tb', flat=True) for j in range(1, int(w / .25))]
    G = out(h['n'], .02); door(G, 1.2, y + .12, '#2f7a5e', 1., 2.2); G.glaze(3.8, 6.2, y + .9, y + 2.4, 3, [1], '#dfe1de', '#4b575c')
def mill137(s, w, l, F, y, b):
    """58.05km 크림색 가로 판벽의 큰 창고. 길 쪽(e) 처마에 파란 띠, 지붕은 흰 골판에 환기구"""
    x, z = w / 2 - .3, l / 2 - .3; e = y + F; C = '#d3cfbd'; f = block(s, -x, x, -z, z, b, e, S, P_(C)); flank(s, -x, x, -z, z, e, 1.7, P_(C)); [boards(f[q], a, y + .5, e, C, .3, .88) for q, a in (('s', 2 * x), ('n', 2 * x), ('e', 2 * z), ('w', 2 * z))]; pitch(s, -x, x, -z, z, e, 1.7, '#dfe3e2', '#4b7fae', .35, gap=.8, seam='#c6cccc')
    for q in 'ew': f[q].slab(0, 2 * z, e - .55, e - .1, 0, .06, S, M('#4b7fae')); [f[q].slab(a, a + .16, y + .3, e, 0, .05, S, M('#bcb8a6')) for a in [2 * z * j / 6 for j in range(1, 6)]]
    base(s, f, 2 * x, 2 * z, y, y - b, '#8f8c84', .5); G = out(f['n'], .02); G.slab(x - 2.6, x + 2.6, y, y + 4.6, 0, .08, S, M('#8b9496')); G = out(f['w'], .02); [G.slab(a, a + 4.4, y, y + 4.4, 0, .08, S, M('#8b9496')) for a in (8., 28.)]; [s.box((-.35, e + 1.75, -z + 2 * z * (j + .5) / 6 - .35), (.35, e + 2.45, -z + 2 * z * (j + .5) / 6 + .35), S, M('#a7adae'), step=5) for j in range(6)]
def wood141(s, w, l, F, y, b):
    """58.246km 붉은 갈색 지붕의 낮은 건물. 길 쪽(e) 왼쪽(남쪽)에 앞이 트인 높은 칸, 오른쪽은 주황 널벽과 가로로 긴 창"""
    x, z = w / 2 - .3, l / 2 - .2; k = -z + 6.2; C = '#a85a38'; h = y + 3.; f = block(s, -x, x, k, z, b, h, S, P_('#b9a48c')); G = f['e']; L = z - k; boards(G, L, y + .3, h, C, .16, .82); G.slab(-.05, L + .05, h - .25, h, 0, .12, S, M('#6d3a28'))
    lid(s, (x + .7, h + .02, k), (x + .7, h + .02, z + .4), (-x - .4, h + .75, z + .4), (-x - .4, h + .75, k), .16, '#9a5746', '#6d3a28'); seams(s, (x + .7, h + .02, k), (x + .7, h + .02, z + .4), (-x - .4, h + .75, z + .4), (-x - .4, h + .75, k), .5, '#864a3b'); s.quad([(-x, h, k), (-x, h, z), (-x, h + .7, z), (-x, h + .7, k)], (-1, 0, 0), S, P_('#b9a48c'), step=4); s.quad([(-x, h, z), (x, h, z), (-x, h + .7, z), (-x, h + .7, z)], (0, 0, 1), S, P_('#b9a48c'), flat=True)
    N = out(G, .03); N.glaze(.6, 3.2, y + .5, y + 2.2, 2, [1], '#eceeec', '#5f6d72'); [N.glaze(a, a + b_, y + 1.35, y + 2.2, n, [1], '#3a3532', '#39434a') for a, b_, n in ((4.4, 3., 3), (8.6, 3.6, 3))]
    t = y + 4.5; [s.box((-x, b, v - .1), (x, t, v + .1), S, P_('#7b8a80'), step=3) for v in (-z + .1, k - .1)]; s.box((-x, b, -z), (-x + .2, t, k), S, P_('#7b8a80'), step=3); s.box((-x - .3, t, -z - .2), (x + .5, t + .2, k + .2), S, M('#8f5040'), step=3); s.box((x - .1, t - 1.1, -z), (x + .1, t, k), S, P_('#b0713f'), step=3); s.box((-x, b, -z), (x, y + .05, k), 'concrete', P_('#6f8f7c'), step=3); s.bar((-x + .3, y + 1.6, -z + 3.), (-x + .3, y + 2.6, -z + 3.), .9, .06, S, M('#4b575c'))
def white156(s, w, l, F, y, b):
    """58.475km 흰 박공집. 짙은 갈색 지붕, 길 쪽 긴 면(e)의 앞은 유리로 막은 툇마루, 북동 끝에 짙은 현관"""
    x, z = w / 2 - .5, l / 2 - .4; h = y + 2.9; C = P_('#d8d8d4'); f = block(s, -x, x, -z, z, b, h, S, C); flank(s, -x, x, -z, z, h, 1.25, C); pitch(s, -x, x, -z, z, h, 1.25, '#5f4a40', '#d9dad6', .5, ax='d', gap=.35, seam='#523f36'); base(s, f, 2 * x, 2 * z, y, y - b); G = out(f['e'], .03)
    G.glaze(3.8, 9.8, y + .45, y + 2.45, 5, [1, 2], '#dfe1de', '#62757c'); sash(G, 1., 2.6, y + 1., y + 2.1); G.glaze(10.8, 12.6, y + .2, y + 2.4, 2, [1], '#2f3336', '#4b5b60'); n = out(f['n'], .03); n.glaze(.8, 4.6, y + .4, y + 2.4, 3, [1, 2], '#e6e7e4', '#62757c'); door(n, 5.2, y + .1, '#2f3336', 1., 2.2); [sash(out(f['w'], .03), a, a + 1.4, y + 1., y + 2.1) for a in (2., 6., 10.)]
def panel157(s, w, l, F, y, b):
    """58.50km 회백 패널을 붙인 네모 건물. 두 덩이의 모서리마다 짙은 테, 오른쪽 덩이의 문 위에 작은 붉은 차양. 앞은 n"""
    x, z = w / 2, l / 2; k = .4; C = '#c9cbca'; D = M('#2f3336')
    for x0, x1, d1, h in ((-x, k, z, y + 4.6), (k, x, z - .5, y + 4.3)):
        f = block(s, x0, x1, -z, d1, b, h, S, P_(C), '#7d8890'); L = x1 - x0
        for q, a in (('n', L), ('s', L), ('e', d1 + z), ('w', d1 + z)): boards(f[q], a, y + .3, h, C, .5, .9)
        [s.box((p - .09, y, v - .09), (p + .09, h + .1, v + .09), S, D, skip='b', step=5) for p in (x0, x1) for v in (-z, d1)]; [s.box(p, q, S, D, step=5) for p, q in (((x0 - .1, h - .02, d1 - .1), (x1 + .1, h + .16, d1 + .1)), ((x0 - .1, h - .02, -z - .1), (x1 + .1, h + .16, -z + .1)), ((x0 - .1, h - .02, -z), (x0 + .1, h + .16, d1)), ((x1 - .1, h - .02, -z), (x1 + .1, h + .16, d1)))]; base(s, f, L, d1 + z, y, y - b)
        G = out(f['n'], .04)
        if x0 < 0: G.glaze(L * .45, L * .45 + 1.7, y + .15, y + 2.3, 2, [1], '#2f3336', '#39434a'); G.slab(L * .45 - .25, L * .45 + 1.95, y + 2.5, y + 2.75, 0, .8, S, M('#a2392f'))
        else: G.glaze(L - 1.6, L - .8, y + 1.2, y + 2., 1, [1], '#2f3336', '#39434a')
def garage161(s, w, l, F, y, b):
    """64.0km 짙은 기와지붕 정비소. 앞(n)이 트인 칸 둘에 짙은 차양, 보는 쪽 오른쪽(x-)에 붙은 짙은 회색 상자"""
    x, z = w / 2 - .8, l / 2 - .8; h = y + 3.7; W = P_('#c9c6bd'); [s.box((p - .12, b, -z), (p + .12, h, z), S, W, step=3) for p in (-x, x)]; s.box((-x, b, -z), (x, h, -z + .2), S, W, step=3); s.box((-x, b, -z), (x, y + .05, z), 'concrete', P_('#8f8c85'), step=3); s.box((-x, y + 3.1, z - .25), (x, h, z), S, W, step=3); [post(s, p, z - .15, y, h, .22, '#7d8386') for p in (0,)]
    [lid(s, (p, y + 2.6, z + 1.5), (q, y + 2.6, z + 1.5), (q, y + 3.2, z), (p, y + 3.2, z), .06, '#3f4448', '#34383b') for p, q in ((-x, -.1), (.1, x))]; s.box((-x + .4, y, -z + .3), (x - 2., y + 1.1, -z + .9), S, M('#a2392f'), step=4); s.box((x - 1.8, y, -z + .3), (x - .4, y + 1.9, -z + .8), S, M('#4f6f8e'), step=4); crown(s, w, l, h, 'h', '#3f4449', 0, 'n', 12, o=.8)
    f = block(s, -x - 4.4, -x - .12, -z + 1.6, z + .4, b, y + 3.1, S, P_('#5d6266'), '#6d7276'); G = out(f['n'], .03); door(G, .6, y + .05, '#34383b'); G.glaze(2.1, 3.7, y + 1.1, y + 2.1, 2, [1], '#c9ccca', '#39434a'); s.box((-x - 4.55, y + 3., -z + 1.45), (-x, y + 3.2, z + .55), S, M('#44494c'), step=4)
def fuel163(s, w, l, F, y, b):
    """64.07km 주유소의 흰 캐노피. 옆면에 파란 띠(상표와 글자는 없음), 기둥 넷과 주유기 둘. 뒤 사무동은 표에 따로 있다"""
    x, z = w / 2, l / 2; h = y + 4.7; s.box((-x, h, -z), (x, h + 1., z), S, M('#eceeec'), step=3); s.box((-x - .03, h + .12, -z - .03), (x + .03, h + .42, z + .03), S, M('#3f78b5'), skip='tb', step=4); s.box((-x + .4, h - .02, -z + .4), (x - .4, h, z - .4), S, M('#d3d7d6'), skip='t', step=4); [s.box((p - .25, b, v - .25), (p + .25, h, v + .25), S, M('#dfe2e1'), step=4) for p in (-x + 3., x - 3.) for v in (-2.6, 2.6)]
    for p in (-x + 3., x - 3.):
        s.box((p - .55, b, -3.6), (p + .55, y + .2, 3.6), 'concrete', P_('#b9b6ad'), step=3)
        for v in (-1., 1.): s.box((p - .32, y + .2, v - .5), (p + .32, y + 1.75, v + .5), S, M('#3f78b5'), step=5); s.box((p - .34, y + 1.05, v - .4), (p + .34, y + 1.55, v + .4), S, M('#dfe2e1'), skip='tb', flat=True); s.box((p - .36, y + 1.2, v - .25), (p + .36, y + 1.45, v + .25), S, M('#2b2f31'), skip='tb', flat=True)
        for a in (-1.6, 1.6): s.disc((p + a * .5, h - .03, a), .22, S, (2.2, 2.2, 2.1))
def lot161(fine):
    s = Shell(fine); garage161(s, 11., 9., 0, .15, -1.2); return even(s)
def lot163(fine):
    s = Shell(fine); fuel163(s, 12., 13., 0, .1, -1.2); s.lod = 0; H.at(s, 1.5, -10.2, 0, lambda: bricks(s, 1, 9.4, 5.6, 1, '#6a625b', '#474c52', 'h', .1, 1.2, 'n', 14)); return even(s)
def gables53(fine):
    """15.47km 오른쪽 돌 축대 위의 흰 박공집들(참고 자료 2026-10). 원점은 15465m 지점에서 오른쪽 19m, x 는 길을 거슬러 가는 쪽, d 는 길에서 멀어지는 쪽. 바닥꼴은 참고 자료(1m 안팎), 앞줄의 유리 박공과 이층 창, 처마 5.6m 와 용마루 7.5m 는 참고 자료로 잰 어림, 뒷줄의 벽과 창은 어림이다"""
    s = Shell(fine); W = M('#eceae5'); K = '#3a3d41'
    def hut(x0, x1, d0, d1, e, rh, front, ax='d'):
        f = block(s, x0, x1, d0, d1, -.9, e, S, W); flank(s, x0, x1, d0, d1, e, rh, W, ax); pitch(s, x0, x1, d0, d1, e, rh, K, '#2c2f32', o=.16, t=.14, ax=ax, gap=.5 if fine else 0); L = x1 - x0; a = f['s']
        if front == 'glass': a.glaze(.9, L - .9, .1, e - .1, 3, [1.4, 1], '#33373a', '#34444c', '#54707c'); s.quad([(x0 + 1.1, e + .02, d0 - .03), (x1 - 1.1, e + .02, d0 - .03), ((x0 + x1) / 2 + .02, e + rh * .62, d0 - .03), ((x0 + x1) / 2 - .02, e + rh * .62, d0 - .03)], (0, 0, -1), 'glass', M('#54707c'), flat=True)
        elif front == 'two': a.glaze(.9, 1.9, .1, 4.4, 1, [1], '#33373a', '#34444c'); a.glaze(L - 2.6, L - .8, .1, 2.2, 2, [1], '#33373a', '#34444c'); a.glaze(L * .5, L * .5 + 2, 3.3, 4.7, 2, [1], '#33373a', '#34444c')
        else: a.glaze(L * .2, L * .45, .8, 2., 2, [1], '#33373a', '#34444c')
        for q in ('e', 'w'): f[q].glaze((d1 - d0) * .35, (d1 - d0) * .35 + 1.6, .9, 2.1, 2, [1], '#33373a', '#34444c')
    hut(9., 15., .3, 8.2, 5.6, 1.9, 'glass'); hut(-6.8, -.8, 1.8, 10.4, 5.6, 1.9, 'two'); hut(-18.4, -11.6, 2., 11.6, 5.6, 1.9, 'glass'); hut(-26., -18.4, 7., 13., 2.8, 1.3, 'plain', 'x')
    hut(-10.4, -6.8, 4.6, 10., 2.7, .5, 'plain'); hut(-4., 4., 12., 21., 5.2, 1.8, 'plain'); hut(-25., -7., 17., 26., 5.2, 1.9, 'plain', 'x')
    for a, b in ((-7.2, -.4), (9., 15.4)): s.box((a, 0, -1.2), (b, 1., -1.12), S, M('#4b4d50'), step=3)  # 앞마당의 짙은 울타리
    return even(s)
def plank(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """창 없는 긴 창고: 가로 골이 있는 판벽, 8m 마다 세로 이음매, 처마 밑의 지붕색 띠(1.0km 참고 자료 2026-10)"""
    h = float(F); C = wall; f = H.villa(s, w, l, y, h, C, roof, 'ridge' if w > l else 'gable', .15 * min(w, l) + .15, 1, None, i, .35, sink, False)
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        A = f[q]; n = round((h - .5) / (.3 if s.fine else 1.)); [A.rect(0, L, y + .3 + (h - .5) * j / n, y + .3 + (h - .5) * j / n + .05, S, P_(C, .74), .02, flat=True) for j in range(n)]
        A.slab(-.04, L + .04, y - sink, y + .3, 0, .06, 'concrete', P_('#7d7972')); A.slab(-.05, L + .05, y + h - .32, y + h, .02, .08, S, M(roof)); m = max(1, round(L / 8)); [A.rect(L * j / m - .04, L * j / m + .04, y + .3, y + h - .3, S, P_(C, .62), .035, flat=True) for j in range(1, m)]
KIND = {'K': hanok, 'L': slate, 'U': garage, 'N': bricks, 'M': plank}
ONLY = {'port14': port14, 'twin12': twin12, 'office32': office32, 'shed28': shed28, 'tower68': tower68, 'red75': red75, 'hall113': hall113, 'villa57': villa57, 'shop77': shop77, 'mill137': mill137, 'wood141': wood141, 'white156': white156, 'panel157': panel157, }
LOTS = {'saejae-village': (('lot161', lot161, 4, .1), ('lot163', lot163, 4, .1), ('gables53', gables53, 4, .1))}
def turned(a):
    """K, L, U 는 용마루가 x 를 따른다. 길이가 폭보다 길면 90도 돌려 읽는다"""
    K, e, n, g, w, l, F, wall, roof, k, y, sink, face, d = a
    if K in KIND and float(l) > float(w): a = [K, e, n, str(float(g) + 90), l, w, F, wall, roof, k, y, sink, 'nesw'['nesw'.index(face) - 1], d]
    return a
