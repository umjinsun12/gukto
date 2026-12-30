"""남한강 67.6~85km 길가 건물 모형. public/models/namhangang-east-buildings.glb 로 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_east.py -- public/models/namhangang-east-buildings.glb && node scripts/assets/pack_glb.mjs public/models/namhangang-east-buildings.glb
자리와 방위는 src/sections/namhangang-houses.ts 에 있다. x 오른쪽, d 앞, y 위(m).
바닥꼴과 지붕은 참고 자료, 벽과 창과 높이는 참고 자료(강천면 2026-09, 부론면 2025-04)에서 쟀다. 상호, 전화번호, 글자는 넣지 않는다."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_hangang import B
from buildings_bukhangang import Shell, M, P_, block, peak, hip, ribs, rails, ridge
from buildings_bukhangang_mid import poly
import roofs as R
from buildings_saejae_mid import S, post, under, slab, home, boulder
from buildings_saejae_south import shed_roof, redbrick
from stones import boulder as split_rock, masonry, rock
W = 'plank_old'
def siding(F, l, y0, y1, c, k=.22):
    """비늘판벽의 가로 줄"""
    if F.s.fine: [F.slab(0, l, y, y + .02, 0, .012, S, M(c)) for y in [y0 + k * i for i in range(1, int((y1 - y0) / k))]]
def win(F, a, b, y0, y1, n=2, fr='#f0efe9', low='#46545a', trim=None):
    if trim: [F.slab(*q, 0, .05, S, M(trim)) for q in ((a - .12, a, y0 - .12, y1 + .12), (b, b + .12, y0 - .12, y1 + .12), (a, b, y0 - .12, y0), (a, b, y1, y1 + .12))]
    F.glaze(a, b, y0, y1, n, [1], fr, low, deep=.05)
def tri(s, x0, xm, x1, d, y, ym, n, c, mat=S): poly(s, [(x0, y, d), (x1, y, d), (xm, ym, d)], (0, 0, n), mat, M(c) if mat == S else P_(c))

def cream244(fine):
    """244번 왼쪽 콘크리트 옹벽 위의 크림색 단층집. 붉은 갈색 지붕널, 남쪽으로 나온 박공, 나무 툇마루와 유리 차양"""
    s = Shell(fine); C, RF = '#e6dfcd', '#8a4b35'; f = block(s, -6., 6., -14., -5., -.5, 2.9, S, M(C)); [siding(f[k], l, 0, 2.9, '#cfc7b4') for k, l in (('w', 9.), ('e', 9.), ('s', 12.))]
    hip(s, -6., 6., -14., -5., 2.9, 2.1, RF, .5, 1., False, '#d8d3c6'); g = block(s, 1.2, 6., -16., -14., -.5, 2.9, S, M(C)); siding(g['s'], 4.8, 0, 2.9, '#cfc7b4')
    peak(s, 1.2, 3.6, 6., -16., -11., 2.9, 4.5, 2.9, M(C), RF, '#6b3a2c', .45); win(g['s'], 1.3, 3.5, .5, 2.4, 3, trim='#f4f2ea'); win(g['e'], .4, 1.6, .9, 2.1, 1)
    e, w = f['e'], f['w']; [win(e, a, a + 1.5, .9, 2.1) for a in (2.4, 6.)]; w.rect(2.2, 5.6, .1, 2.6, S, M('#2f6b56'), .03); [w.slab(a, a + .06, .1, 2.6, .03, .06, S, M('#e9e6dc')) for a in (2.2, 3.3, 4.4, 5.5)]; win(w, 6.4, 8.2, .5, 2.4, 2, trim='#f4f2ea'); win(w, .5, 1.6, .9, 2.1, 1)
    s.box((-5.6, -.4, -17.), (1.1, .28, -14.), W, (.75, .5, .38), step=3); rails(s, [(-5.6, -14.), (-5.6, -17.), (-1.6, -17.)], .28, .9, '#6d3b2c', gap=.2, k=.05); [post(s, x, -16.9, .28, 2.5, .1, '#eeece4') for x in (-5.4, -2.4, .7)]
    s.quad([(-5.8, 2.45, -17.3), (1.2, 2.45, -17.3), (1.2, 2.95, -14.), (-5.8, 2.95, -14.)], (0, 1, -.2), S, M('#a9b7b8'), step=3); under(s, -5.8, 1.2, -17.3, -14., 2.42, '#93a0a1'); f['s'].glaze(1.4, 4.2, .3, 2.4, 3, [1], '#efece4', '#46545a')
    return s
def white244(fine):
    """옆의 흰 비늘판벽 단층집. 갈색 지붕널의 박공이 남쪽 마당을 본다. 뒤쪽은 초록 판지붕 헛간"""
    s = Shell(fine); f = block(s, 0, 9.6, 0, 9., -.5, 2.8, S, P_('#e9e8e2')); [siding(f[k], l, 0, 2.8, '#cdccc5') for k, l in (('s', 9.6), ('w', 9.))]; peak(s, 0, 4.8, 9.6, 0, 9., 2.8, 4.9, 2.8, P_('#e9e8e2'), '#7d4738', '#4d342c', .5)
    a = f['s']; win(a, 4.6, 7.6, .8, 2.3, 3, trim='#3d332d'); block(s, -2.2, .6, .6, 4.6, -.4, 2.5, S, M('#6a3a30')); peak(s, -2.2, -.8, .6, .4, 4.8, 2.5, 3.4, 2.5, P_('#e9e8e2'), '#7d4738', '#4d342c', .3); s.box((-3.2, -.4, -1.8), (2.6, .3, 0), W, (.7, .45, .36), step=3); rails(s, [(-3.2, 0), (-3.2, -1.8), (.6, -1.8)], .3, .8, '#efece4', gap=.2, k=.05)
    block(s, .2, 9.4, 9., 12., -.5, 2.3, S, M('#8b9089')); shed_roof(s, -.2, 9.8, 8.6, 12.4, 2.75, 2.35, '#2f7a63', ax='d'); return s
def metal244(fine):
    """242~244번 언덕 쪽의 새 집. 진회색 금속 지붕과 흰 상자, 유리 차양 달린 넓은 툇마루"""
    s = Shell(fine); f = block(s, 0, 19., 5.4, 14., -.6, 3.3, S, P_('#e4e4e0')); g = block(s, 6., 19.4, 7., 14.4, 3.2, 5.3, S, M('#6d757b')); [ribs(g[k], 0, l, 3.3, 5.3, '#59626a') for k, l in (('s', 13.4), ('e', 7.4))]; shed_roof(s, 5.8, 19.8, 6.6, 14.8, 5.3, 5.9, '#59636c', ax='d')
    [win(g['s'], a, a + w, 4., 4.7, n, '#e8e8e6') for a, w, n in ((1.2, 1.4, 2), (4.6, 1.6, 2), (8., 3.4, 3))]; b = block(s, -4., 4.4, 7., 13., 1.7, 4.7, S, P_('#eeeeea'), '#7c8388'); [win(b['s'], a, a + 1.5, 3.5, 4.1, 2, '#cfd2d2') for a in (1., 3.2)]; [post(s, x, 7.6, -.6, 1.7, .4, '#e4e4e0') for x in (-3.6, 0.)]
    h = block(s, 13.6, 19.2, .4, 5.4, -.6, 3.4, S, P_('#e9e9e5')); shed_roof(s, 13.3, 19.6, 0, 7., 3.4, 4., '#59636c', ax='d'); s.box((0, -.5, .6), (13.6, .18, 5.4), W, (.42, .36, .33), step=4)
    f['s'].rect(.4, 13.2, .2, 3., S, M('#3b3a3a'), .03); [f['s'].glaze(a, a + 3., .25, 2.7, 3, [1], '#2f3436', '#3f4c52') for a in (.8, 4.4, 9.2)]
    s.quad([(.2, 2.9, .6), (13.6, 2.9, .6), (13.6, 3.35, 5.4), (.2, 3.35, 5.4)], (0, 1, -.1), S, M('#8fa2aa'), step=4); under(s, .2, 13.6, .6, 5.4, 2.86, '#6f7e85'); [post(s, x, .8, .18, 2.9, .12, '#33383b') for x in (.4, 3.7, 7., 10.3, 13.4)]; s.box((.2, 2.78, .55), (13.6, 2.95, .67), S, M('#33383b'), step=5)
    return s
def fence244(fine):
    """마을길을 따라 두른 밤색 가로살 울타리와 검은 대문, 큰 돌을 쌓은 축대"""
    s = Shell(fine); r = random.Random(7); BR = M('#5d3a31')
    Y = lambda x: 4.35 + (x - 36.) * .115                                       # 마을길이 동쪽으로 오른다
    for x0, x1, y in ((36., 38.3, Y(37.) - .1), (38.3, 40.6, Y(39.4) - .1), *((45.6 + 2.9 * i, 48.5 + 2.9 * i, Y(47. + 2.9 * i) - .1) for i in range(4))):
        for i in range(8 if fine else 3): v = y + i * (.13 if fine else .36); s.box((x0, v, 0), (x1, v + (.1 if fine else .3), .06), S, BR, step=6)
        [post(s, x, .08, y - .5, y + 1.15, .1, '#35302e') for x in (x0, x1)]
    for x in (40.8, 45.4): post(s, x, .05, Y(43.) - 1., Y(43.) + 1.9, .24, '#2c2d2f')
    y = Y(43.); s.box((40.95, y + .1, .02), (45.25, y + .85, .06), S, M('#2c2d2f'), step=4); s.box((41.1, y + .85, 0), (43.05, y + 1.6, .08), W, (.6, .36, .28)); s.box((43.15, y + .85, 0), (45.1, y + 1.6, .08), W, (.6, .36, .28)); s.box((40.95, y + 1.63, 0), (45.25, y + 1.71, .08), S, M('#2c2d2f'), step=4)
    base = lambda u: 1.1 + max(0, u - .8) * .1; masonry(s, lambda u, v, k: (11.6 + u, base(u) + v, -.05 + .45 * v - k), 24.6, lambda u: 1.45 + .18 * math.sin(u * .9) + .12 * math.sin(u * 2.3), ('#8b8f92', '#9d9e9b', '#777d82', '#a39f95', '#868a88'), 4, .95, bulge=.2)
    for i in range(9): x = 12.6 + i * 2.7; rock(s, x, 1. + r.uniform(-.1, .3), base(x - 11.6) + 1.2, r.uniform(.8, 1.5), r.uniform(.6, .9), r.uniform(.4, .75), r.choice(('#8b8f92', '#9d9e9b', '#a39f95')), i + 3, r.uniform(-.4, .4))
    return s
def home246(fine):
    """246번 왼쪽 언덕의 이층집. 진회색 지붕, 앞쪽 단층은 갈색 지붕, 그 사이의 흰 옥상. 오른쪽으로 청록 지붕 헛간과 창고"""
    s = Shell(fine); C = '#dcd5c6'; f = block(s, -7., 8.6, -1., 7.4, -.6, 5.8, S, P_(C)); hip(s, -7., 8.6, -1., 7.4, 5.8, 2., '#4d5156', .7, 1., False); a = f['s']; [win(a, x, x + 1.8, 3.9, 5.2, 2) for x in (1.4, 5.4, 10.8)]; [win(f['w'], x, x + 1.6, y, y + 1.3) for x in (1.6, 5.) for y in (1., 3.9)]; win(f['e'], 3., 4.8, 3.9, 5.2)
    g = block(s, -9., 6., -7.2, -1., -.6, 3., S, P_('#e2dccf'), '#d9d9d5'); hip(s, -9., -3., -7.2, -1., 3., 1.5, '#6b4c40', .6, 1., False); [win(g['s'], x, x + 2., .9, 2.4, 2) for x in (1.6, 7.4, 11.2)]; rails(s, [(-2.4, -7.), (5.8, -7.), (5.8, -1.2)], 3., .9, '#dedbd2', gap=.3, k=.06)
    h = block(s, 9.4, 13.6, -.4, 4.4, -.6, 2.6, S, M('#a9b0ae')); shed_roof(s, 9., 14., -.8, 4.8, 2.7, 3.3, '#5b7f84', ax='d'); k = block(s, 14.4, 23., 0, 6.6, -.6, 2.8, S, M('#b7b6ac')); ridge(s, 14.4, 23., 0, 6.6, 2.8, 1.3, '#51585c', M('#b7b6ac'), '#3f4548'); win(k['s'], 1.2, 4., 0., 2.3, 2, '#8d9391', '#5c6664'); block(s, 23.4, 27., .6, 4.6, -.6, 2.2, S, M('#8aa79a')); shed_roof(s, 23.2, 27.3, .3, 4.9, 2.2, 2.6, '#6fa592', ax='d'); return s
def white246(fine):
    """길 옆의 흰 비늘판벽 큰 박공집. 짙은 밤색 지붕, 가운데 문과 지붕 달린 계단"""
    s = Shell(fine); f = block(s, -8., 8., -6.4, 6.4, -.6, 3.1, S, P_('#ecebe6')); [siding(f[k], l, 0, 3.1, '#d3d2cc') for k, l in (('s', 16.), ('n', 16.), ('e', 12.8), ('w', 12.8))]; peak(s, -8., 0, 8., -6.4, 6.4, 3.1, 6., 3.1, P_('#ecebe6'), '#4d3b34', '#3a2c28', .75); a = f['s']; T = '#3a2c28'
    if fine: [s.box((-8. + (y - 3.1) * 2.76, y, -6.415), (8. - (y - 3.1) * 2.76, y + .02, -6.4), S, M('#d3d2cc'), step=5) for y in [3.2 + .22 * i for i in range(12)]]
    win(a, 4., 5.6, 1.1, 2.6, 2, trim=T); win(a, 9.2, 10.4, 1.7, 2.7, 2, trim=T); s.box((-1.2, 4., -6.5), (-.1, 5.1, -6.4), S, M(T), step=3); s.box((-1.12, 4.06, -6.53), (-.18, 5.04, -6.5), S, M('#efeee9'), step=3); s.quad([(-1.04, 4.14, -6.54), (-.26, 4.14, -6.54), (-.26, 4.96, -6.54), (-1.04, 4.96, -6.54)], (0, 0, -1), S, M('#5c6b72')); a.rect(6.6, 8.4, .9, 3., S, M('#d9d8d2'), .03); a.rect(7.4, 8.2, .95, 2.8, S, M('#4b443f'), .05)
    peak(s, -1.6, -.5, .6, -7.6, -6.3, 3.05, 3.9, 3.05, P_('#ecebe6'), '#4d3b34', T, .15); [post(s, x, -7.5, -.2, 3.05, .12, T) for x in (-1.5, .5)]; [s.box((-1.6, -.4, -7.4 - .3 * i), (.6, .85 - .2 * i, -7.1 - .3 * i + .02), S, M('#3b3632'), step=3) for i in range(4)]; rails(s, [(-1.6, -7.5), (-1.6, -8.4)], .4, .8, T, gap=.2, k=.05); rails(s, [(.6, -7.5), (.6, -8.4)], .4, .8, T, gap=.2, k=.05); [win(f['e'], x, x + 1.6, 1., 2.4, trim=T) for x in (2., 8.)]; [win(f['n'], x, x + 1.8, 1., 2.4, trim=T) for x in (2., 7., 12.)]; [win(f['w'], x, x + 1.6, 1., 2.4, trim=T) for x in (2., 8.)]; return s
def red246(fine):
    """남쪽의 주황 기와 이층집과 파란 지붕 창고(참고 자료와 246번 자료의 먼 모습)"""
    s = Shell(fine); f = block(s, -5., 5., -6.6, 4., -.6, 5.6, S, P_('#e3dac9')); hip(s, -5., 5., -6.6, 4., 5.6, 1.9, '#9a4b36', .7, 1., False); g = block(s, -7.6, 6., 4., 9.4, -.6, 2.9, S, P_('#e3dac9')); shed_roof(s, -8., 6.4, 3.6, 9.8, 3.7, 2.9, '#9a4b36', ax='d'); [win(f[k], x, x + 1.7, y, y + 1.3) for k in 'wse' for x in (1.4, 6.) for y in (.9, 3.7)]; s.box((-3., 3.75, 5.), (3., 3.85, 8.6), S, M('#46566b'), step=3)
    return s
def blue246(fine): s = Shell(fine); f = block(s, -4.4, 4.4, -3.4, 3.4, -.5, 3., S, M('#c3c9c9')); ridge(s, -4.4, 4.4, -3.4, 3.4, 3., 1., '#3f7fb4', M('#c3c9c9'), '#3a6f9c'); f['w'].rect(1.6, 5.2, 0, 2.6, S, M('#8b9699'), .03); return s
def stones251(fine):
    """251번 오른쪽의 흰 돌판 셋과 파란 머리의 작은 안내판. 돌판은 왼쪽부터 높아지고 겉에 얕은 물결 무늬가 있다. 글자는 넣지 않는다"""
    s = Shell(fine); C = P_('#d9d9d4')
    for x0, x1, d0, h in ((-3., -1.75, .5, 1.75), (-1.6, .5, .15, 2.45), (1.35, 3.6, .6, 3.2)):
        s.box((x0, -.4, d0), (x1, h, d0 + .32), 'plaster', C, step=2)
        if fine and h < 3:
            for i, r in enumerate((.18, .32, .46, .6)):
                for q in range(7): t0, t1 = (math.pi * (q + k) / 7 - math.pi / 2 for k in (0, 1)); X, Y = x1 - .02, h * .72; (lambda p, z: s.bar((p[0], p[1], d0 - .012), (z[0], z[1], d0 - .012), .035, .03, 'plaster', P_('#b9b9b4')))((X - r * math.cos(t0), Y + r * .7 * math.sin(t0)), (X - r * math.cos(t1), Y + r * .7 * math.sin(t1)))
        elif fine: [s.box((x0 + .3, y, d0 - .008), (x1 - .3, y + .05, d0), S, M('#a9aaa7'), step=4) for y in [.9 + .2 * i for i in range(10)]]
    [post(s, x, -2.6, -.3, 1.75, .09, '#2f3336') for x in (-7., -6.1)]; s.box((-7.1, 1., -2.65), (-6., 1.75, -2.55), S, M('#e2e4e1')); s.box((-7.14, 1.72, -2.66), (-5.96, 1.92, -2.54), S, M('#2f6ea6')); return s
def yard262(fine):
    """262번 왼쪽 고물 마당: 하늘빛 도는 흰 골판 울타리, 초록 문기둥, 쌓아 둔 고물"""
    s = Shell(fine); r = random.Random(3); P = [(4., 36.), (12.4, 45.), (20., 37.6), (10.6, 26.6)]
    for (x0, z0), (x1, z1) in zip(P, P[1:]):
        L = math.dist((x0, z0), (x1, z1)); u = ((x1 - x0) / L, (z1 - z0) / L); n = (-u[1], u[0]); N = max(2, round(L / .4)) if fine else 2
        for i in range(N): a, b = L * i / N, L * (i + 1) / N; k = .03 if fine and i % 2 else 0; q = lambda t, y, o=0: (x0 + u[0] * t + n[0] * (k + o), y, z0 + u[1] * t + n[1] * (k + o)); c = M('#c3d0d6' if i % 9 else '#aebdc6'); s.quad([q(a, -.3), q(b, -.3), q(b, 2.4), q(a, 2.4)], (*[n[0]], 0, n[1]), S, c, step=9); s.quad([q(a, -.3, -.05), q(b, -.3, -.05), q(b, 2.4, -.05), q(a, 2.4, -.05)], (-n[0], 0, -n[1]), S, c, step=9)
        s.bar((x0, 2.42, z0), (x1, 2.42, z1), .08, .06, S, M('#93a4ad'))
    G = '#1f8a5b'; T = [(10.4, 27.), (8.2, 30.2), (6.2, 33.2), (4.2, 36.)]; [post(s, x, z, -.3, 1.9, .14, G) for x, z in T]; [s.bar((*T[i][:1], y, T[i][1]), (T[i + 1][0], y, T[i + 1][1]), .05, .05, S, M(G)) for i in (0, 2) for y in (.3, 1., 1.8)]
    for i in range(46 if fine else 16):
        x, z = r.uniform(7.5, 15.8), r.uniform(33., 40.6)
        if abs((x - 4.) * .73 - (z - 36.) * .68) > 7.6 or z > 30 + x * .98 or z < 14.6 + x * 1.18: continue
        a, b, h = r.uniform(.3, 1.), r.uniform(.3, .9), r.uniform(.4, 1.5); s.box((x - a, -.1, z - b), (x + a, h, z + b), S, M(r.choice(('#dfe5e8', '#c6d2d8', '#eef0ef', '#8fa3ad', '#7d8583', '#b5b9b4', '#5f7f98'))), step=5)
    for p in s.p: p.y += .5                                                # 마당은 길보다 0.5m 높다
    return s

def gate264(fine):
    """264번 오른쪽: 붉은 기와를 얹은 대문과 흰 난간 담, 끝의 흰 돌기둥"""
    s = Shell(fine); RT, D = '#80453f', 23.2; WH = P_('#e4e2da')
    for x in (-1.3, 1.9):                                                     # 둥근 흰 기둥
        n = 14 if fine else 6; k = [(x + .42 * math.cos(math.tau * i / n), D + .42 * math.sin(math.tau * i / n)) for i in range(n + 1)]; [s.quad([(a[0], -.4, a[1]), (b[0], -.4, b[1]), (b[0], 2.75, b[1]), (a[0], 2.75, a[1])], ((a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - D), 'plaster', WH) for a, b in zip(k, k[1:])]
    s.box((-2.5, 2.72, D - 1.1), (3.1, 3.0, D + 1.1), 'plaster', WH, step=3); R.giwa(s, -2.5, 3.1, D - 1.1, D + 1.1, 3.02, 1., RT, o=.3, lift=.05, near='senw')
    def rail(x0, z0, x1, z1):
        L = math.hypot(x1 - x0, z1 - z0); m = max(1, round(L / 2.6)); q = lambda t: (x0 + (x1 - x0) * t / L, z0 + (z1 - z0) * t / L)
        s.bar((x0, .1, z0), (x1, .1, z1), .22, .5, 'plaster', WH)
        for i in range(m + 1):
            x, z = q(L * i / m); s.box((x - .21, -.3, z - .21), (x + .21, 1.35, z + .21), 'plaster', WH, step=3); s.box((x - .27, 1.35, z - .27), (x + .27, 1.43, z + .27), 'plaster', WH)
            if fine: boulder(s, random.Random(1), x, z, .17, .17, .32, 1.42, '#e4e2da')
            if i == m: break
            N = 5; arch = lambda t: 1. + .14 * math.sin(math.pi * t); a, b = L * i / m + .2, L * (i + 1) / m - .2
            for j in range(N): (lambda p, r_: s.bar((p[0], arch(j / N), p[1]), (r_[0], arch((j + 1) / N), r_[1]), .12, .12, 'plaster', WH))(q(a + (b - a) * j / N), q(a + (b - a) * (j + 1) / N))
            for j in range(1, 11 if fine else 5): t = j / (11 if fine else 5); x, z = q(a + (b - a) * t); s.box((x - .045, .3, z - .045), (x + .045, arch(t), z + .045), 'plaster', WH, skip='tb', flat=True)
    rail(-23.6, D, -2.1, D); rail(2.7, D, 9.8, D); rail(9.8, D, 8.4, 4.); rail(-23.6, D, -25.2, 13.); s.box((-24.6, -.3, D - .3), (-24.1, 4., D + .1), 'plaster', P_('#d2d0c9'), step=3); return s
def house264(fine):
    """마당 안쪽의 이층집: 갈색 기와 차양이 층마다 두르고 초록 방수 옥상 위에 태양광판을 세웠다. 왼쪽에 기와 정자와 파란 지붕 헛간"""
    s = Shell(fine); C = '#8b8379'; RT = '#6e4238'; f = block(s, -13., .6, -17., -6.6, -.6, 6.4, S, P_(C)); [redbrick(f[k], 0, l, 0, 6.4, .95) for k, l in (('n', 13.6), ('e', 10.4), ('w', 10.4))]
    for y, o in ((3.1, 1.), (6.4, 1.2)):                                       # 층마다 두른 기와 차양
        X0, X1, Z0, Z1 = -13., .6, -17., -6.6; E = [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)]; O = [(X0 - o, Z0 - o), (X1 + o, Z0 - o), (X1 + o, Z1 + o), (X0 - o, Z1 + o)]
        for i in range(4): j = (i + 1) % 4; R.plane(s, (O[i][0], y - .2, O[i][1]), (O[j][0], y - .2, O[j][1]), (E[j][0], y + .5, E[j][1]), (E[i][0], y + .5, E[i][1]), R.tone(RT), 'giwa', (0, 0), 0., None)
    s.box((-13., 6.3, -17.), (.6, 6.75, -6.6), S, M('#2f7d56'), step=5); hip(s, -10.8, -1.4, -15.6, -8., 6.75, 1.9, RT, .3, 1., False); s.quad([(-9.4, 8., -15.4), (-3., 8., -15.4), (-3., 9.3, -9.2), (-9.4, 9.3, -9.2)], (0, 1, -.2), S, M('#26303f'), step=4); s.quad([(-9.4, 7.94, -15.4), (-3., 7.94, -15.4), (-3., 9.24, -9.2), (-9.4, 9.24, -9.2)], (0, -1, .2), S, M('#5c6063'), step=4); [post(s, x, z, 6.7, y, .1, '#5c6063') for x in (-9., -3.4) for z, y in ((-15., 8.), (-9.6, 9.1))]
    [win(f['n'], a, a + 2.2, y, y + 1.6, 3, '#d9d6cf') for a in (1., 5.4, 10.2) for y in (.7, 4.)]; [win(f[k], a, a + 1.8, y, y + 1.5, 2, '#d9d6cf') for k in 'ew' for a in (1.6, 6.6) for y in (.8, 4.)]
    # 정자, 헛간, 나무 창고
    [post(s, x, z, -.5, 2.4, .2, '#6d4a37') for x in (-23.4, -19.4) for z in (4.4, 9.6)]; R.giwa(s, -23.6, -19.2, 4.2, 9.8, 2.4, 1.5, '#9a453c', o=.7, near='sen', end=False); s.box((-23.4, -.3, 4.4), (-19.4, .4, 9.6), W, (.8, .55, .4), step=3); block(s, -25.6, -21.8, -1.8, 3.4, -.5, 2.2, S, M('#9aa09c')); shed_roof(s, -26., -21.4, -2.2, 3.8, 2.2, 2.6, '#2f7fb5', ax='x')
    k = block(s, 6., 9., 16.4, 19.6, -.4, 2.3, W, (.55, .34, .28)); shed_roof(s, 5.7, 9.3, 16., 20., 2.3, 2.7, '#8f9391', ax='x'); return s
def diner264(fine):
    """264번 옆 주차 마당 안쪽의 이층 평지붕 건물. 밝은 회색 벽, 서쪽 끝은 분홍빛 벽돌"""
    s = Shell(fine); C = P_('#d3d1ca'); A = block(s, 14.6, 32., -13.6, -2.6, -.5, 7., S, C, '#8f928d'); b = block(s, 32., 40., -13.6, 2.6, -.5, 7., S, C, '#8f928d'); c = block(s, 14.4, 18.6, -13.8, -2.4, 7., 8.8, S, P_('#c9c3bb'), '#9ea09b'); redbrick(A['w'], 0, 11., -.2, 7., 1.45)
    for x0, x1, z0, z1 in ((14.6, 32., -13.6, -2.6), (32., 40., -13.6, 2.6)): s.box((x0 - .1, 6.9, z1 - .15), (x1 + .1, 7.35, z1 + .1), S, P_('#c3c1b9'), step=5); s.box((x0 - .1, 6.9, z0 - .1), (x1 + .1, 7.35, z0 + .15), S, P_('#c3c1b9'), step=5)
    n = A['n']; [n.glaze(a, a + 2.6, y, y + 1.6, 3, [1], '#dcdcd7', '#4b585d') for a in (.8, 4.6, 8.4) for y in (.9, 4.3)]; n.rect(11.8, 13.6, 0, 2.5, S, M('#5b5f60'), .04); [b['n'].glaze(a, a + 2.4, y, y + 1.6, 3, [1], '#dcdcd7', '#4b585d') for a in (1., 4.6) for y in (.9, 4.3)]; [b['e'].glaze(a, a + 2.2, y, y + 1.5, 2, [1], '#dcdcd7', '#4b585d') for a in (2., 7., 12.) for y in (.9, 4.3)]; s.box((15., 2.95, -2.6), (32., 3.2, -1.6), S, P_('#bdbbb3'), step=5); return s

# 82.04km 흥원창 자리: 길이 가운데를 지나는 나무 돛배. 원점은 노선 위, x 오른쪽(강), d 앞
PL = (.86, .56, .4); DK = (.52, .33, .25)
def en(e, n): return (-.934 * e - .358 * n, .358 * e - .934 * n)             # 참고 자료에서 읽은 동, 북 → 모형 좌표
def hull(s, x0, x1, a0, a1, b0, b1, ya, yb, low=.8, lift=.5):
    """옆 널 두 벽. x0(길 쪽 잘린 끝)에서 너비 a0..a1, x1(이물이나 고물)에서 b0..b1. ya, yb 는 뱃전 높이. 끝으로 갈수록 휘어 오른다"""
    n = 6 if s.fine else 3; e = lambda t: (x0 + (x1 - x0) * t, a0 + (b0 - a0) * t ** 1.8, a1 + (b1 - a1) * t ** 1.8, ya + (yb - ya) * t ** 1.7, lift * t ** 2.4)
    for i in range(n):
        (xa, p0, p1, h0, l0), (xb, q0, q1, h1, l1) = e(i / n), e((i + 1) / n); m = 6 if s.fine else 2
        for j in range(m):
            u, v = j / m, (j + 1) / m; g = lambda d0, d1, k, y, l: (d0 + (d1 - d0) * low / 9 * (1 - y) * k)
            for sg, d_a, d_b in ((-1, p0, q0), (1, p1, q1)):
                in_ = lambda d, y: d - sg * low * (1 - y) ** 1.3; o = .04 * (j % 2)
                P = [(xa, l0 + (h0 - l0) * u, in_(d_a, u) + sg * o), (xb, l1 + (h1 - l1) * u, in_(d_b, u) + sg * o), (xb, l1 + (h1 - l1) * v, in_(d_b, v) + sg * o), (xa, l0 + (h0 - l0) * v, in_(d_a, v) + sg * o)]; tint = tuple(c * (.9 + .16 * ((i * 3 + j * 5) % 4) / 3) for c in PL)
                s.quad(P, (0, -.25, sg), W, tint, uv=[(P[k][0] / 1.6 + j * .37, P[k][1] / 1.2 + j * .19) for k in range(4)], step=9); s.quad([(x, y, d - sg * .14) for x, y, d in P], (0, .2, -sg), W, DK, step=9)
        for d0, d1, sg in ((p0, q0, -1), (p1, q1, 1)): s.bar((xa, h0 + .06, d0 + sg * .04), (xb, h1 + .06, d1 + sg * .04), .3, .2, W, DK)
    return e
def mast(s, x, d, H, y0, a, b, sail0, sail1):
    """돛대와 살 여덟의 네모 돛. 돛은 길과 나란하다"""
    s.box((x - .13, y0, d - .13), (x + .13, H, d + .13), W, DK, step=4); N = 7; X = x + .2 * (1 if x > 0 else -1)
    e = lambda i: ((X, sail0 + (sail1 - sail0) * i / N, d + a), (X, sail0 + (sail1 - sail0) * i / N + .75, d + b * (1 - .1 * i / N)))
    for i in range(N + 1): s.bar(*e(i), .09, .09, W, DK)
    for i in range(N):
        (p, q), (r, t) = e(i), e(i + 1); k = 2 if s.fine else 1
        for j in range(k):                                                     # 살 사이의 천은 가운데가 조금 부푼다
            f0, f1 = j / k, (j + 1) / k; g = lambda f: tuple(z0 + (z1 - z0) * f for z0, z1 in zip(p, r)); h = lambda f: tuple(z0 + (z1 - z0) * f for z0, z1 in zip(q, t)); z = lambda P, f: (P[0] + (.16 if f == .5 else .0), P[1], P[2])
            for sg in (-1, 1): s.quad([(P[0] + sg * .012, P[1], P[2]) for P in (z(g(f0), f0), z(h(f0), f0), z(h(f1), f1), z(g(f1), f1))], (sg, 0, 0), S, M('#dcdad2'), step=9)
def rope(s, a, b):
    if s.fine: s.bar(a, b, .03, .03, S, M('#8d8272'))
def ship82(fine):
    """길 왼쪽은 고물 쪽 반 토막(안은 방이고 지붕은 널), 오른쪽은 이물 쪽 반 토막(위가 트인 쉼터). 돛대는 길 양쪽 끝에 하나씩 섰다"""
    s = Shell(fine); X0, X1 = -2.75, -9.3; e = hull(s, X0, X1, -2.2, 8., -.3, 6.8, 3.0, 4.0)
    for t in ((0, .5), (.5, 1.)): (xa, p0, p1, h0, _), (xb, q0, q1, h1, _) = e(t[0]), e(t[1]); s.quad([(xa, h0 - .15, p0), (xb, h1 - .15, q0), (xb, h1 - .15, q1), (xa, h0 - .15, p1)], (0, 1, 0), W, (.5, .37, .29), step=3)
    F = [(X0, 0, -1.5), (X0, 0, 7.3), (X0, 2.95, 8.), (X0, 2.95, -2.2)]; s.quad(F, (1, 0, 0), W, PL, uv=[(0, 0), (0, 6), (2.4, 6), (2.4, 0)], step=9); [s.box((X0, y, -1.9), (X0 + .03, y + .03, 7.7), S, M('#3a2419'), step=9) for y in (.5, 1., 1.5, 2., 2.5)] if fine else 0
    [s.box((X0 - .02, .1, d), (X0 + .06, 2.2, d + 1.), S, M('#4a3227'), step=4) for d in (.4, 5.4)]; s.box((X0, 2.3, .3), (X0 + .5, 2.42, 6.6), W, DK, step=4)
    s.quad([(X1 + .9, .1, .5), (X1 + .9, .1, 6.), (X1 + .9, 3.7, 6.6), (X1 + .9, 3.7, -.1)], (-1, 0, 0), W, DK, step=9); [s.box((X1 + .3, .5, d), (X1 + .75, 1.15, d + .85), S, M('#c9cbc8'), step=3) for d in (2.4, 3.6)]
    for d, k in ((-.35, -1), (6.85, 1)):                                       # 휘어 솟은 고물 기둥
        q = [(X1 + .5, .1, d - k * .8), (X1 + .1, 1.6, d - k * .3), (X1 - .35, 3.2, d), (X1 - .9, 4.9, d + k * .1)]; [s.bar(a, b, .34, .6, W, PL) for a, b in zip(q, q[1:])]
    [s.box((X1 - .45 - o, y, -2. - o), (X1 - .15 - o, y + .3, 8.4 + o), W, PL, step=5) for y, o in ((2.55, 0), (3.4, .25))]; s.bar((X1 + .4, 4.9, 3.4), (X1 - 1.5, 1.7, 4.4), .26, .26, W, PL); s.box((X1 - 1.75, .9, 3.8), (X1 - 1.6, 2.7, 4.9), W, PL, step=3); [s.box((X1 - 1.8, y, 3.75), (X1 - 1.58, y + .06, 4.95), S, M('#3a2a22')) for y in (1.4, 2.2)] if fine else 0
    Y0, Y1 = 3.15, 9.7; e = hull(s, Y0, Y1, -1.1, 7.5, 1.2, 4.7, 1.7, 2.5, .6, .4); s.quad([(Y1, .4, 1.8), (Y1, .4, 4.1), (Y1, 2.5, 4.7), (Y1, 2.5, 1.2)], (1, 0, 0), W, PL, step=9); s.quad([(Y1 - .14, .4, 1.8), (Y1 - .14, .4, 4.1), (Y1 - .14, 2.5, 4.7), (Y1 - .14, 2.5, 1.2)], (-1, 0, 0), W, DK, step=9)
    s.quad([(Y0, .22, -.6), (Y1, .45, 1.8), (Y1, .45, 4.1), (Y0, .22, 7.)], (0, 1, 0), W, (.6, .43, .33), step=2)
    for a, b in ((-1.05, 1.9), (4.4, 7.45)): s.box((Y0 - .05, 0, a), (Y0 + .12, 1.65, b), W, PL, step=4); s.box((Y0 - .12, 1.6, a), (Y0 + .2, 1.8, b), W, DK, step=4)
    [s.box((Y0 + .6, .2, d), (Y0 + 4.2, .68, d + .5), W, DK, step=4) for d in (.1, 5.9)]; [s.box((x - .15, y, .2), (x + .15, y + .24, 5.7), W, DK, step=5) for x, y in ((Y1 - .4, 2.45), (Y1 - 2.4, 2.1))]
    mast(s, -3.1, 2.2, 11., 2.8, -1.6, 4.2, 3.9, 9.6); mast(s, 3.7, 3., 10.2, .2, -1.6, 4.2, 3.1, 8.8)
    [rope(s, a, b) for a, b in (((-3.1, 10.8, 2.2), (3.7, 10., 3.)), ((-3.1, 9.6, 2.2), (3.7, 8.8, 3.)), ((-3.1, 10.8, 2.2), (X1 - .8, 4.9, -.3)), ((-3.1, 10.8, 2.2), (X1 - .8, 4.9, 6.9)), ((3.7, 10., 3.), (Y1, 2.6, 1.3)), ((3.7, 10., 3.), (Y1, 2.6, 4.6)))]; return s
def yard82(fine):
    """배 둘레의 물결 무늬 바닥(크림, 하늘, 남색, 주황, 초록)"""
    s = Shell(fine); Y = .06; base = M('#b9b4a6')
    for sg, L in ((-1, ((2.6, 13.4), (6.4, 13.5), (9., 12.4), (9.9, 8.3), (10.9, 4.), (11., 0.), (10.6, -5.), (9.5, -9.), (7.8, -12.))), (1, ((-5.2, 7.5), (-9.7, 1.7), (-12.4, -3.8), (-12.4, -7.1), (-10., -10.2), (-5.6, -12.4), (2.9, -15.5)))):
        O = [en(*p) for p in L]; [s.quad([(a[0], .035, a[1]), (b[0], .035, b[1]), (sg * 2.32, .035, b[1]), (sg * 2.32, .035, a[1])], (0, 1, 0), 'concrete', base, step=9, flat=True) for a, b in zip(O, O[1:])]
    C = dict(c='#cfc3a4', l='#7fb2cf', n='#3d4f7d', o='#d5803f', w='#d3dad6', g='#3b7a4c', s='#93805f')
    for k, P in (('c', ((-5.3, 7.), (-7.4, 4.5), (-4.2, .4), (-2.55, .5))), ('l', ((-7.4, 4.5), (-9.4, 1.6), (-9.6, 0), (-5.8, 2.4))), ('l', ((-5.8, 2.4), (-9.6, 0), (-7.2, -1.), (-4.2, .4))), ('n', ((-9.6, 0), (-12., -4.), (-8.8, -4.4), (-7.2, -1.))), ('n', ((-12., -4.), (-12., -7.), (-7.6, -7.4), (-8.8, -4.4))), ('n', ((-12., -7.), (-9.8, -9.8), (-5.4, -9.), (-7.6, -7.4))), ('n', ((-9.8, -9.8), (-5.6, -11.9), (-4.6, -10.8), (-5.4, -9.))), ('l', ((-5.4, -9.), (-5.6, -11.9), (-1.6, -13.3), (-3., -9.))), ('c', ((-3., -9.), (-1.6, -13.3), (3., -15.), (.55, -8.7))), ('c', ((-4.2, .4), (-7.2, -1.), (-5.4, -9.), (.5, -8.7))),
                 ('o', ((-3.1, 1.6), (-2.75, 1.7), (1.05, -9.), (.7, -9.1))), ('n', ((1.4, 4.2), (5., 6.3), (5.3, 4.2), (2., 3.2))), ('o', ((5., 6.3), (6.5, 6.8), (6.6, 4.4), (5.3, 4.2))), ('w', ((6.5, 6.8), (9.8, 7.7), (10.6, 4.), (6.6, 4.4))), ('o', ((8.6, 4.2), (10.6, 4.), (10.7, -3.), (9.6, -3.)),), ('w', ((9.6, -3.), (10.7, -3.), (10.4, -5.), (5., -6.6))), ('g', ((5., -6.6), (10.4, -5.), (9.3, -8.8), (7.6, -11.6))), ('s', ((-1.2, 9.6), (.5, 12.), (3., 13.2), (9., 12.2))), ('s', ((-1.2, 9.6), (9., 12.2), (9.7, 8.4), (1.7, 5.3))), ('g', ((5., -6.6), (7.6, -11.6), (6.1, -11.6), (4.4, -6.9)))):
        s.quad([(x, Y + (.01 if k == 'o' else 0), d) for x, d in (en(*p) for p in P)], (0, 1, 0), S, M(C[k]), flat=True, step=9)
    return s
def wall82(fine):
    """찻길 쪽의 돌무늬 블록 옹벽과 유리 난간, 강 쪽 가장자리의 유리 난간, 이름돌과 받침"""
    s = Shell(fine); E = [en(*p) for p in ((2.6, 13.4), (6.4, 13.5), (9., 12.4), (9.9, 8.3), (10.9, 4.), (11., 0.), (10.6, -5.), (9.5, -9.), (7.8, -12.))]; r = random.Random(5); H = .42
    for (x0, z0), (x1, z1) in zip(E, E[1:]):
        L = math.dist((x0, z0), (x1, z1)); u = ((x1 - x0) / L, (z1 - z0) / L); n = (-u[1], u[0]); n = n if n[0] * (x0 + 5) + n[1] * (z0 - 2) > 0 else (-n[0], -n[1]); q = lambda t, y, o=0.: (x0 + u[0] * t + n[0] * o, y, z0 + u[1] * t + n[1] * o)
        s.quad([q(0, -2.3), q(L, -2.3), q(L, .12), q(0, .12)], (n[0], 0, n[1]), 'concrete', P_('#75797c'), step=4); s.quad([q(0, .12), q(L, .12), q(L, .12, -.4), q(0, .12, -.4)], (0, 1, 0), 'concrete', P_('#a4a6a4'), step=9)
        if fine:
            for j in range(6):
                m = max(1, round(L / 1.05)); o = .5 * (j % 2) / m; y = .1 - H * (j + 1)
                for i in range(m):
                    a, b = L * i / m + .02, L * (i + 1) / m - .02; g = r.uniform(.04, .1); c = P_(r.choice(('#8d9194', '#9a9c9b', '#7f8488', '#a3a39f'))); P = [q(a, y + .02, .01), q(b, y + .02, .01), q(b, y + H - .02, .01), q(a, y + H - .02, .01)]; I = [q(a + .07, y + .07, g), q(b - .07, y + .07, g), q(b - .07, y + H - .07, g), q(a + .07, y + H - .07, g)]
                    s.quad(I, (n[0], 0, n[1]), 'concrete', c, step=9); [s.quad([P[k], P[(k + 1) % 4], I[(k + 1) % 4], I[k]], (n[0] + (0, u[0], 0, -u[0])[k], (-1, 0, 1, 0)[k], n[1] + (0, u[1], 0, -u[1])[k]), 'concrete', c, step=9) for k in range(4)]
    def glass(P, y):
        for (x0, z0), (x1, z1) in zip(P, P[1:]):
            L = math.dist((x0, z0), (x1, z1)); m = max(1, round(L / 1.5)); [post(s, x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m, y, y + 1.15, .06, '#8d9698') for i in range(m + 1)]; s.bar((x0, y + 1.12, z0), (x1, y + 1.12, z1), .05, .04, S, M('#9aa3a5')); s.bar((x0, y + .25, z0), (x1, y + .25, z1), .02, .03, S, M('#9ab5b4')); s.bar((x0, y + .7, z0), (x1, y + .7, z1), .015, .02, S, M('#a9c4c2'))
    glass([(x + .25, z) for x, z in E], .12); glass([en(*p) for p in ((-5.4, 7.3), (-9.6, 1.7), (-12.3, -3.8), (-12.3, -7.1), (-10., -10.1), (-5.6, -12.3), (2.8, -15.4))], .02)
    x, d = en(5., 10.6); s.box((x - 1.5, -.1, d - 1.), (x + 1.5, .55, d + 1.), 'concrete', P_('#a9a8a2'), step=3); split_rock(s, x, d, .3, 3.4, 1.9, 2.9, '#8f877a', 6, 1.35, 60, 34); s.box((en(-6.9, 9.2)[0] - .5, .9, en(-6.9, 9.2)[1] - .05), (en(-6.9, 9.2)[0] + .5, 1.6, en(-6.9, 9.2)[1] + .02), S, M('#2f5b60')); [post(s, en(-6.9, 9.2)[0] + k, en(-6.9, 9.2)[1], -.1, 1.6, .06, '#33393b') for k in (-.4, .4)]; 
    for e, n, a in ((14., 9.6, -1), (13.4, 4.4, 1), (12.9, -.2, 1), (13., -5., 1), (12.6, -9.4, 1)):   # 굽은 길 표지
        x, d = en(e, n); post(s, x, d, -2.2, -.35, .07, '#8b9193'); s.box((x - .06, -1.05, d - .3), (x - .02, -.3, d + .3), S, M('#e3b92c')); [s.bar((x - .075, y, d - .13 * a), (x - .075, -.675, d + .13 * a), .12, .02, S, M('#26272a')) for y in (-1., -.35)]
    return s
SET = tuple((f.__name__, f, d, .1) for f, d in ((cream244, 4), (white244, 4), (metal244, 5), (fence244, 3), (home246, 5), (white246, 5), (red246, 5), (blue246, 4), (stones251, 3), (yard262, 3), (gate264, 3), (house264, 5), (diner264, 5), (ship82, 4), (yard82, 1), (wall82, 3)))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
