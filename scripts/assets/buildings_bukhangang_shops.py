"""북한강 13.5, 25.5, 60.5km 길가 건물. 바닥꼴과 지붕은 2026-12 참고 자료, 벽과 창은 참고 자료(13.5km 2025년 11월, 25.5km 2024년 1월, 60.5km 2025년 4월)를 따랐다. 높이와 길에서 보이지 않는 벽은 어림이다. 상호, 간판 글자, 현수막은 넣지 않고 빈 판만 둔다.
  blender -b --factory-startup -t 4 -P scripts/assets/buildings_bukhangang_shops.py -- public/models/bukhangang-shops-buildings.glb && node scripts/assets/pack_glb.mjs public/models/bukhangang-shops-buildings.glb
원점은 앞에서 볼 때 왼쪽 앞 모서리, x 는 오른쪽, d 는 뒤, y 는 길에서 잰 높이. 자리는 src/core/bukhangang-at.ts"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_namhangang import B
from buildings_namhangang_homes import Shell, M, P_, S, block, hip, out
from buildings_saejae_mid import post
from buildings_bukhangang import rails
def win(F, a, b, y0, y1, n=2, fr='#dfe1df', g='#3a464d', m=(1,)): F.glaze(a, b, y0, y1, n, list(m), fr, g, bar=.07, deep=.06)
def awning(s, x0, x1, y, d, h=.55, c=('#c23b36', '#ecebe6'), z=0.):
    """앞벽에 붙은 줄무늬 차양"""
    n = max(4, round((x1 - x0) / (.22 if s.fine else .7))); w = (x1 - x0) / n
    for i in range(n):
        a, b, q = x0 + w * i, x0 + w * (i + 1), M(c[i % 2]); s.quad([(a, y - h, z - d), (b, y - h, z - d), (b, y, z), (a, y, z)], (0, 1, -.6), S, q, flat=True); s.quad([(a, y - h, z - d), (b, y - h, z - d), (b, y - h - .22, z - d), (a, y - h - .22, z - d)], (0, 0, -1), S, q, flat=True); s.quad([(a, y - h - .02, z - d), (b, y - h - .02, z - d), (b, y - .02, z), (a, y - .02, z)], (0, -1, .5), S, M('#8f7a76'), flat=True)
def parapet(s, x0, x1, d0, d1, y, h, c, k=.18):
    for a, b in (((x0, y, d0), (x1, y + h, d0 + k)), ((x0, y, d1 - k), (x1, y + h, d1)), ((x0, y, d0 + k), (x0 + k, y + h, d1 - k)), ((x1 - k, y, d0 + k), (x1, y + h, d1 - k))): s.box(a, b, S, P_(c), step=4)
def steps(s, x0, x1, y0, y1, d0, d1, c, rail=None, along='x'):
    """x0(낮은 쪽)에서 x1(높은 쪽)으로 오르는 철계단"""
    n = max(3, round((y1 - y0) / .19)); X = lambda i: x0 + (x1 - x0) * i / n
    for i in range(n): a, b = sorted((X(i), X(i + 1))); y = y0 + (y1 - y0) * (i + 1) / n; s.box((a, y - .05, d0), (b, y, d1), S, M(c), flat=True)
    for d in (d0, d1): s.bar((x0, y0, d), (x1, y1, d), .06, .22, S, M(c))
    if rail:
        for d in (d0, d1): s.bar((x0, y0 + .95, d), (x1, y1 + .95, d), .05, .05, S, M(rail)); s.bar((x0, y0 + .5, d), (x1, y1 + .5, d), .03, .03, S, M(rail)); [s.bar((x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * i / 4, d), (x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * i / 4 + .95, d), .05, .05, S, M(rail)) for i in range(5)]

def yellow135(fine):
    """13.50km 왼쪽 밝은 노란 상자꼴 2층 가게: 앞의 붉고 흰 줄 차양 셋과 유리문, 오른쪽 벽의 작은 창, 왼쪽 벽 위의 빈 밤색 판, 왼쪽 앞의 붉은 전화 부스"""
    s = Shell(fine); W, D, H = 11.5, 15.5, 6.7; Y = '#e3c21a'; f = block(s, 0, W, 0, D, -1., H, S, P_(Y), '#41565d'); a, e, w, n = f['s'], f['e'], f['w'], f['n']
    parapet(s, -.04, W + .04, -.04, D + .04, H, .45, Y); s.box((-.06, H + .4, -.08), (W + .06, H + .75, .2), S, P_(Y), step=4); s.quad([(W * .45, H + .02, .3), (W * .52, H + .02, .3), (W * .52, H + .02, D - .3), (W * .45, H + .02, D - .3)], (0, 1, 0), S, M('#5f757c'), flat=True)
    if fine: [F.slab(x, x + .04, .3, H, 0, .02, S, M('#c9a912')) for F, L in ((a, W), (e, D), (w, D)) for x in [1.2 * i for i in range(1, int(L / 1.2) + 1)] if x < L - .1]
    for x0, x1, k in ((.5, 2.7, 2), (3., 7.4, 4), (7.8, 11., 3)): win(a, x0, x1, .35, 2.45, k, '#eceeec', '#46535a', (3, 1))
    a.slab(4.4, 6., .05, 2.3, .05, .1, S, M('#2f373b')); a.rect(4.5, 5.15, .1, 2.2, S, M('#5b6a70'), .12, flat=True); a.rect(5.25, 5.9, .1, 2.2, S, M('#5b6a70'), .12, flat=True)
    for x0, x1 in ((.3, 2.85), (2.95, 7.6), (7.75, 11.2)): awning(s, x0, x1, 3.35, 1.1)
    for F, q in ((e, 1), (w, 0)):
        L = D; X = (lambda x: x) if q else (lambda x: L - x)   # 앞에서 잰 거리
        def g(x0, x1, y0, y1, k=2): p, r = sorted((X(x0), X(x1))); win(F, p, r, y0, y1, k)
        g(.7, 3., .4, 2.4, 2); [g(x, x + 1., y, y + .9, 1) for x in (6.2, 9., 12.) for y in (1.4, 4.3)]
    for z0, x, m in ((.4, W, 1), (.4, 0., -1)):
        for i in range(10): p, r = z0 + .3 * i, z0 + .3 * (i + 1); s.quad([(x, 3.3, p), (x, 3.3, r), (x + m * .9, 2.75, r), (x + m * .9, 2.75, p)], (m * .6, 1, 0), S, M(('#c23b36', '#ecebe6')[i % 2]), flat=True); s.quad([(x + m * .9, 2.75, p), (x + m * .9, 2.75, r), (x + m * .9, 2.55, r), (x + m * .9, 2.55, p)], (m, 0, 0), S, M(('#c23b36', '#ecebe6')[i % 2]), flat=True)
    w.slab(D - 7.6, D - .3, 5.35, 6.75, 0, .14, S, M('#6d3a2c')); a.slab(0, W, -1., .12, 0, .06, 'concrete', P_('#8f8b82'))
    s.box((-1.5, 0, -.5), (-.5, 2.35, .5), S, M('#b52a24')); [s.box((-1.5 + .12, .7, d), (-.62, 2.05, d + .02), S, M('#59666b'), flat=True) for d in (-.53, .51)]; s.box((-1.53, .7, -.38), (-1.51, 2.05, .38), S, M('#59666b'), flat=True)
    for d in (4., 9.): s.box((W + .15, .1, d), (W + .5, .8, d + .85), S, M('#d3d6d4'))
    return s
def tile135(fine):
    """13.53km 왼쪽 주황 기와 이층집: 아래층은 흰 벽에 청록 커튼을 친 큰 창 셋, 위층은 뒤로 물러난 창과 흰 난간, 모임지붕 앞의 작은 흰 박공 둘. 뒤에 흰 평지붕 단층이 붙어 있다"""
    s = Shell(fine); W, D = 13.7, 9.2; w_ = '#d9d9d2'; f = block(s, 0, W, 0, D, -1., 3.25, S, P_(w_)); a, e, w = f['s'], f['e'], f['w']
    s.box((-.35, 3.2, -.9), (W + .35, 3.45, D + .2), S, P_('#e4e4de'), step=3); g = block(s, .5, W - .5, 1.1, D - .1, 3.4, 6., S, P_('#cfcfc6'))
    for i, x0 in enumerate((.7, 5., 9.3)):
        win(a, x0, x0 + 3.6, .3, 2.75, 3, '#e6e8e5', '#2f8f86' if i != 1 else '#7d8a88'); fine and i != 1 and [a.rect(x0 + .12 + .3 * k, x0 + .26 + .3 * k, .4, 2.65, S, M('#25776f'), .015, flat=True) for k in range(11)]
    [a.slab(x, x + .3, -.2, 3.2, 0, .12, S, P_('#e9e9e4'), skip='tb') for x in (.1, 4.5, 8.8, 13.2)]
    [win(g['s'], x, x + 3.2, 3.75, 5.6, 3, '#e0e2df', '#4d6a70') for x in (.6, 4.7, 8.9)]; rails(s, [(-.25, 1.1), (-.25, -.8), (W + .25, -.8), (W + .25, 1.1)], 3.45, .8, '#e3e4e0', gap=.3 if fine else 1.4, k=.07)
    for F, L in ((e, D), (w, D)): win(F, 1.2, 3.4, .9, 2.3); win(F, 5.4, 7.2, .9, 2.3)
    for F in (g['e'], g['w']): win(F, 1.4, 3., 4.2, 5.4); win(F, 4.6, 6.2, 4.2, 5.4)
    hip(s, 0, W, .2, D + .3, 6., 2.1, '#bf5a30', .55, 1.); s.box((-.55, 5.82, -.35), (W + .55, 6., D + .85), S, P_('#e0ded6'), step=4)
    for x in (4.4, 9.3):
        s.quad([(x - .85, 6.75, .7), (x + .85, 6.75, .7), (x, 7.7, .7)] + [(x, 7.7, .7)], (0, 0, -1), S, M('#eceae4'), flat=True)
        for m in (-1, 1): s.quad([(x + m * 1., 6.65, .6), (x, 7.8, .6), (x, 7.8, 3.2), (x + m * 1., 6.65, 1.7)], (m, 1, 0), S, M('#bf5a30'), flat=True)
    h = block(s, .2, W - .2, D, D + 6.6, -1., 3.3, S, P_('#c9cac4'), '#d5d9db'); parapet(s, .2, W - .2, D, D + 6.6, 3.3, .35, '#d3d4cf'); [win(h[k], 1.5 + 2.6 * i, 2.9 + 2.6 * i, 1., 2.3) for k in 'ew' for i in range(2)]; [s.box((x, 3.3, d), (x + .9, 4.2, d + .5), S, M('#b9bdbc')) for x, d in ((3., D + 2.), (5.2, D + 2.2), (8.4, D + 3.4))]
    # 앞마당의 다듬은 관목과 돌
    for x, d, r in ((-1.2, -2.6, .5), (.8, -3., .55), (3.6, -3.4, .45)): s.box((x - .12, -.2, d - .12), (x + .12, .4, d + .12), 'plank', P_('#5d4a38')); [s.box((x - r * k, .35 + .16 * j, d - r * k), (x + r * k, .55 + .16 * j, d + r * k), S, M(('#46622f', '#527138')[j % 2]), flat=True) for j, k in enumerate((.9, 1., .6))]
    for i, x in enumerate((5.4, 6.7, 8., 9.4, 10.6)): s.box((x, -.2, -3.6), (x + .32, .32 + .07 * (i % 3), -3.28), 'concrete', P_('#8d8778'))
    return s
def white134(fine):
    """13.44km 오른쪽의 긴 흰 이층 건물: 검은 틀 창과 아래층의 넓은 유리, 들머리 위의 검은 상자"""
    s = Shell(fine); W, D, H = 23., 10.2, 7.; f = block(s, 0, W, 0, D, -1., H, S, P_('#dcdddb'), '#e6e8e8'); a = f['s']; parapet(s, 0, W, 0, D, H, .4, '#dfe0de'); K = '#1f2224'
    [F.slab(0, L, y, y + .03, 0, .015, S, M('#c3c5c3')) for F, L in ((a, W), (f['e'], D), (f['w'], D)) for y in (1.4, 2.8, 4.2, 5.6) if fine]
    [win(a, x0, x1, 4.4, 5.9, n, K, '#3f5a66') for x0, x1, n in ((.8, 2.5, 2), (4., 5.6, 2), (7.6, 10.8, 3), (13.2, 16., 3), (18.4, 21.8, 4))]
    [win(a, x0, x1, .55, 2.5, n, K, '#3a4238') for x0, x1, n in ((1., 5.8, 4), (7.2, 9.8, 2), (14.6, 21.8, 6))]; a.slab(10.9, 12.9, 0, 2.7, 0, .08, S, M('#b9a58d')); a.rect(11.1, 11.95, .1, 2.5, S, M('#4a5357'), .1, flat=True); a.rect(12., 12.7, .1, 2.5, S, M('#4a5357'), .1, flat=True)
    s.box((10.4, 2.9, -1.1), (14.2, 4.3, 0), S, M('#26292b')); s.box((14.6, 2.75, -1.2), (22., 2.9, 0), S, M(K)); a.slab(0, W, -1., .3, 0, .05, 'concrete', P_('#9a9890')); fine and a.pipe(.25, .2, H, '#c9cbca', .06)
    for k in 'ew': [win(f[k], x, x + 1.8, y, y + 1.4, 2, K, '#3f5a66') for x in (1.4, 6.2) for y in (1.1, 4.4)]
    return s
def dark134(fine):
    """13.47km 오른쪽 샛길 안의 삼층 건물: 아래는 검은 벽, 위는 흰 벽과 넓은 창"""
    s = Shell(fine); W, D = 12.4, 10.; f = block(s, 0, W, 0, D, -1., 5.6, S, P_('#2c3034')); g = block(s, 0, W, 0, D, 5.6, 9.4, S, P_('#d5d8d8'), '#c3c7c8'); parapet(s, 0, W, 0, D, 9.4, .35, '#d5d8d8')
    for F, L in ((f['s'], W), (f['w'], D), (f['e'], D)): win(F, .8, L * .55, .3, 2.7, 4, '#16181a', '#4f4a40'); win(F, L * .6, L - .7, 3.4, 4.9, 3, '#16181a', '#3f4d55'); F.slab(0, L, 3., 3.2, 0, .5, S, M('#1d2022')); fine and [F.slab(0, L, y, y + .04, 0, .02, S, M('#40464b')) for y in (.9, 1.9, 4., 5.)]
    for F, L in ((g['s'], W), (g['w'], D), (g['e'], D)): win(F, .9, L * .5, 6.5, 8.3, 4, '#25292c', '#4a6a7a'); win(F, L * .6, L * .85, 6.7, 8.1, 2, '#25292c', '#4a6a7a')
    return s

TARP = ('#8d3f49', '#2f5f9e', '#1f7d6c', '#c2a878', '#3a63a0', '#23806e', '#b59a5a', '#7d3a44')
def store255(fine):
    """25.48km 왼쪽의 이층 가게(2024년 1월): 초록 철계단과 기둥, 돌무늬 판을 댄 위층과 색색의 천막 가림, 아래층의 흰 차양과 글자 없는 긴 흰 판, 초록 다리의 나무 평상. 뒤채는 옅은 민트색 벽과 파란 지붕"""
    s = Shell(fine); W = 14.2; GN = '#1f7a5e'; f = block(s, 0, W, .25, 5., -.6, 6., S, P_('#b9b3a2')); a = f['s']; h = block(s, -1.2, 12., 5., 13.2, -.6, 6.2, S, P_('#aeb9b0'))
    q = [(-1.7, 6.35, 4.5), (12.5, 6.35, 4.5), (12.5, 7.1, 13.7), (-1.7, 7.1, 13.7)]; s.quad(q, (0, 1, -.1), S, M('#3a78ab'), step=3); s.quad([(x, y - .15, d) for x, y, d in q], (0, -1, 0), S, M('#8d9290')); [s.bar(q[i], q[(i + 1) % 4], .12, .25, S, M('#c9cdcb')) for i in range(4)]
    s.quad([(-1.2, 6.2, 13.2), (12., 6.2, 13.2), (12., 7., 13.2), (-1.2, 7., 13.2)], (0, 0, 1), S, P_('#aeb9b0')); [s.quad([(x, 6.15, 5.), (x, 6.35, 5.), (x, 7.05, 13.2), (x, 6.15, 13.2)], (m, 0, 0), S, P_('#aeb9b0'), flat=True) for x, m in ((-1.2, -1), (12., 1))]
    [win(h['w'], x, x + 1.4, 4.1, 5.4, 2, '#e4e6e3') for x in (1.6, 5.)]; h['s'].glaze(.2, 1.1, 4.1, 5.2, 1, [1], '#e4e6e3', '#3a464d', bar=.07, deep=.05); [win(h['e'], x, x + 1.5, y, y + 1.2, 2, '#e4e6e3') for x in (1.6, 5.) for y in (1.2, 4.1)]
    # 앞채 지붕: 흰 판과 앞으로 숙인 얼룩 천막 띠
    s.box((-.2, 6., -.5), (W + .3, 6.14, 5.4), S, M('#d9dcda'), step=4); n = 12
    for i in range(n): x0, x1 = -.2 + (W + .5) * i / n, -.2 + (W + .5) * (i + 1) / n; s.quad([(x0, 5.72, -.62), (x1, 5.72, -.62), (x1, 6.14, -.5), (x0, 6.14, -.5)], (0, .2, -1), S, M(('#1f7a68', '#a88f4a', '#6d5a34')[i % 3]), flat=True)
    # 위층: 열린 계단칸, 천막, 돌무늬 판
    a.rect(.15, 2.5, 3.05, 5.7, S, M('#2b2a27'), .02, flat=True); a.rect(2.6, 8.1, 4.45, 5.75, S, M('#3b3d3a'), .02, flat=True)
    for i in range(8): x = 2.65 + .68 * i; a.rect(x, x + .68, 4.4 + .06 * (i % 3), 5.72, S, M(TARP[i]), .05 + .03 * (i % 2), flat=True)
    for x0, x1, y0, y1 in ((2.6, 8.1, 3.15, 4.42), (8.1, W, 3.15, 5.75)):
        a.rect(x0, x1, y0, y1, S, P_('#a3896f'), .06, step=2)
        if fine:
            for r in range(int((y1 - y0) / .24)):
                for c in range(int((x1 - x0) / .7)):
                    if (r * 5 + c * 3) % 4 < 2: p = x0 + .7 * c + (.3 if r % 2 else 0); a.rect(p, min(x1, p + .62), y0 + .24 * r + .02, y0 + .24 * (r + 1), S, M(('#8f775f', '#b39a80', '#9b7f63')[(r + c) % 3]), .07, flat=True)
    a.slab(2.4, W, 2.98, 3.15, 0, .5, S, M('#a9aaa4')); [s.box((x - .06, -.3, -.12), (x + .06, 5.8, 0.), S, M(GN), skip='tb') for x in (.1, 2.5, 8.1, W - .1)]; a.rect(2.8, 6.8, 2.1, 2.95, S, M('#5f3f33'), .03, flat=True)
    # 계단
    s.box((-.1, 2.85, -1.05), (2.4, 3., .25), S, M(GN)); [post(s, x, -1., -.3, 2.9, .09, GN) for x in (0., 2.3)]; rails(s, [(-.05, .2), (-.05, -1.), (2.3, -1.)], 3., .95, GN, gap=.35 if fine else 1.2, k=.04); steps(s, 6.4, 2.4, 0, 3., -1., -.2, GN, GN)
    # 아래층: 흰 문, 차양, 긴 흰 판, 평상
    a.slab(7.3, 8.3, .05, 2.2, 0, .06, S, M('#e3e4e1')); a.rect(7.45, 8.15, .9, 2.05, S, M('#4a555a'), .08, flat=True); s.box((7., 2.95, -.75), (W + .5, 4., -.5), S, M('#e6e7e4'), step=4); s.box((7., 2.95, -.77), (W + .5, 3.05, -.76), S, M('#b9bcba'), flat=True)
    s.quad([(6.8, 2.75, .1), (W + .6, 2.75, .1), (W + .6, 2.4, -1.35), (6.8, 2.4, -1.35)], (0, 1, -.2), S, M('#dfe1df'), step=3); s.quad([(6.8, 2.7, .1), (W + .6, 2.7, .1), (W + .6, 2.35, -1.35), (6.8, 2.35, -1.35)], (0, -1, 0), S, M('#a8aaa6'), step=3); [post(s, x, -1.25, -.3, 2.4, .07, GN) for x in (8.9, W + .4)]
    s.box((9., .6, -1.3), (13.6, .72, .1), 'plank', P_('#b5813f'), step=2); [s.box((x, -.3, d), (x + .08, .6, d + .08), S, M(GN), skip='tb') for x in (9.05, 11.2, 13.45) for d in (-1.25, 0)]; s.box((9., .45, -1.32), (13.6, .6, -1.26), S, M(GN)); a.slab(0, W, -.6, .35, 0, .04, 'concrete', P_('#8e8a80')); return s
def black255(fine):
    """25.49km 왼쪽의 검은 철골 이층(2024년 1월): 검은 기둥과 두꺼운 보, 위층의 검은 살 난간과 흰 비닐 가림, 아래층 안쪽의 붉은 벽돌 벽과 대나무 발, 콘크리트 계단 둘, 왼쪽의 철계단. 지붕은 참고 자료의 붉은 밤색 골판"""
    s = Shell(fine); W, D = 15.2, 16.8; K = '#25282c'; c = M(K); f = block(s, 0, W, 2.9, D, -.6, 5.9, S, P_('#8a8a84')); a = f['s']
    a.rect(0, W, .45, 3.1, S, P_('#8b5138'), .02, step=2); a.rect(0, W, 3.6, 5.9, S, P_('#3a3b3c'), .02, step=3)
    if fine: [a.slab(0, W, y, y + .025, .01, .03, S, M('#a5745c')) for y in [.55 + .16 * i for i in range(16)]]
    [win(a, x0, x1, .5, 2.6, n, '#2f2a26', '#37322c') for x0, x1, n in ((4.4, 6.4, 2), (8.4, 10.6, 2), (12., 14.4, 3))]; a.slab(2.7, 3.7, .45, 2.55, .02, .07, S, M('#d5d3ca')); a.slab(7., 7.9, .45, 2.55, .02, .07, S, M('#5a3a2a'))
    for x0, x1, t in ((1., 4., '#aeb3b3'), (4.4, 7.6, '#c3c6c5'), (8., 11.4, '#b4b8b8'), (11.8, 14.8, '#c9cccb')): a.rect(x0, x1, 4.2, 5.7, S, M(t), .06, flat=True); fine and [a.slab(x0 + (x1 - x0) * k / 3 - .03, x0 + (x1 - x0) * k / 3 + .03, 4.1, 5.8, .06, .1, S, c, skip='tb') for k in range(4)]
    s.box((-.1, 3.1, -.1), (W + .1, 3.55, 3.), S, c, step=3); s.box((0, -.6, .5), (W, .45, 2.9), 'concrete', P_('#a9a79f'), step=3)
    for x in (0, 3.9, 7.8, 11.6, W): s.box((x - .11, -.4, -.02), (x + .11, 6., .2), S, c, skip='tb')
    s.box((-.1, 5.85, -.1), (W + .1, 6.05, .25), S, c); rails(s, [(0, 2.9), (0, 0), (W, 0), (W, 2.9)], 3.55, .95, K, gap=.2 if fine else .9, k=.09)
    q = [(-.5, 6.05, -.8), (W + .5, 6.05, -.8), (W + .5, 7.7, D + .4), (-.5, 7.7, D + .4)]; s.quad(q, (0, 1, -.1), 'rib', M('#6e4038'), step=3); s.quad([(x, y - .14, d) for x, y, d in q], (0, -1, 0), S, M('#3d3835'), step=4); [s.bar(q[i], q[(i + 1) % 4], .1, .2, S, M('#54423d')) for i in range(4)]
    for x, m in ((0, -1), (W, 1)): s.quad([(x, 5.85, 2.9), (x, 6.3, 2.9), (x, 7.6, D), (x, 5.85, D)], (m, 0, 0), S, P_('#8a8a84'), flat=True)
    s.quad([(0, 5.8, D), (W, 5.8, D), (W, 7.6, D), (0, 7.6, D)], (0, 0, 1), S, P_('#8a8a84'))
    for x0, x1, y in ((4.1, 7.6, 2.05), (8., 11.4, 1.95), (12.6, 15., 1.2)):
        s.box((x0, y, .28), (x1, 3.1, .31), S, M('#77736a'), flat=True); fine and [s.box((x0, y + .11 * k, .265), (x1, y + .11 * k + .045, .28), S, M(('#8f8b80', '#5f5c55')[k % 2]), flat=True) for k in range(int((3.1 - y) / .11))]
    s.box((11.7, -.1, .2), (W, 1.2, .24), S, M('#8f9596')); rails(s, [(4.1, .55), (7.7, .55)], .45, .9, K, gap=.6, k=.05)
    for x0, x1 in ((2.1, 3.7), (8.2, 9.6)): [s.box((x0, -.4, -.75 + .32 * i), (x1, .0 + .15 * (i + 1), -.4 + .32 * i + .35), 'concrete', P_('#b1aea5')) for i in range(3)]
    steps(s, 3.6, .3, .45, 3.3, .7, 1.6, K, K); return s
def white255(fine):
    """25.51km 왼쪽의 흰 이층(2024년 1월): 흰 기둥과 난간의 베란다 두 층, 붉은 밤색 바닥 테, 아래층의 나무 식탁, 오른쪽의 흰 바깥 계단. 지붕은 참고 자료의 옅은 회색 골판과 뒤쪽의 파란 판"""
    s = Shell(fine); W, D = 11., 14.6; WH = '#dfe1de'; f = block(s, 0, W, 2.9, D, -.6, 6.1, S, P_('#d3d5d0')); a = f['s']
    for y in (.6, 3.7): win(a, 1.2, 2.7, y + .8, y + 2., 2, '#eceeeb'); a.slab(4., 4.95, y, y + 2.1, 0, .06, S, M('#a08a63')); win(a, 6., 8.8, y + .7, y + 2., 3, '#eceeeb')
    s.box((0, -.6, .3), (W, .6, 2.9), 'concrete', P_('#c9cac5'), step=3); s.box((-.1, 3.35, 0), (W + .1, 3.7, 2.95), S, M('#7a3f33'), step=3); s.box((-.1, 3.3, 0), (W + .1, 3.35, 2.95), S, M('#cfd1cc'), step=3)
    [s.box((x - .06, -.4, .05), (x + .06, 6.2, .17), S, M(WH), skip='tb') for x in (0, 3.6, 7.3, W)]
    for y, p in ((.6, [(0, 2.9), (0, .1), (7.3, .1)]), (3.7, [(0, 2.9), (0, .1), (W, .1), (W, 2.9)])): [s.bar((u[0], y + h, u[1]), (v[0], y + h, v[1]), .05, .05, S, M(WH)) for u, v in zip(p, p[1:]) for h in (.35, .65, .95)]
    q = [(-.5, 6.2, -.7), (W + .5, 6.2, -.7), (W + .5, 7.3, D + .3), (-.5, 7.3, D + .3)]; s.quad(q, (0, 1, -.08), 'rib', M('#97a19f'), step=3); s.quad([(x, y - .12, d) for x, y, d in q], (0, -1, 0), S, M('#b1b5b2'), step=4); [s.bar(q[i], q[(i + 1) % 4], .1, .22, S, M('#8a4a3a' if i != 2 else '#97a19f')) for i in range(4)]
    s.quad([(-.4, 7.12, D - 2.4), (W + .4, 7.12, D - 2.4), (W + .4, 7.34, D + .2), (-.4, 7.34, D + .2)], (0, 1, -.08), S, M('#3f7fb0'), flat=True)
    for x, m in ((0, -1), (W, 1)): s.quad([(x, 6.05, 2.9), (x, 6.42, 2.9), (x, 7.25, D), (x, 6.05, D)], (m, 0, 0), S, P_('#d3d5d0'), flat=True); s.quad([(0, 6., D), (W, 6., D), (W, 7.25, D), (0, 7.25, D)], (0, 0, 1), S, P_('#d3d5d0'))
    for x in (1., 4.4): s.box((x, 1.3, 1.), (x + 2., 1.38, 1.8), 'plank', P_('#7d4a35')); [s.box((x, .95, d), (x + 2., 1.02, d + .28), 'plank', P_('#7d4a35')) for d in (.55, 1.97)]; [s.box((x + k, .6, .7), (x + k + .08, 1.3, 2.1), 'plank', P_('#6d402e')) for k in (.3, 1.6)]
    steps(s, 15.4, W, 0, 3.7, .1, 1.1, WH, WH); [win(f[k], x, x + 1.6, y, y + 1.2, 2, '#eceeeb') for k in 'ew' for x in (2., 6.4) for y in (1.4, 4.4)]
    fine and [s.bar((-.1, 6., .12), (-.1, 3.6, .12), .08, .08, S, M('#c9ccca'))]; return s

def rabbit605(fine):
    """60.50km 왼쪽 솔숲 앞의 짙은 회색 이층 건물(2025년 4월): 골이 진 회색 벽과 위층의 긴 띠창, 흰 지붕 세 덩이. 원점은 길 쪽 짧은 벽의 왼쪽"""
    s = Shell(fine); W, Y = 11.2, 2.9; K = '#4d5053'
    for d0, d1, h in ((0, 8.4, 6.6), (8.4, 9.9, 5.4), (9.9, 13.8, 6.9), (13.8, 15.3, 5.6), (15.3, 25., 7.3)):
        f = block(s, .0, W, d0, d1, Y - 1.5, Y + h, S, P_(K), '#c9cccd' if h > 6 else '#3b3e41')
        if h > 6: parapet(s, -.1, W + .1, d0 - .1, d1 + .1, Y + h - .1, .4, '#b9bcbc')
        for k, L in (('s', W), ('e', d1 - d0), ('w', d1 - d0)):
            if L < 2 or (k == 's' and d0): continue
            F = f[k]; n = max(2, round(L / 1.15)); win(F, .5, L - .5, Y + 3.9, Y + 5.3, n, '#26292b', '#6d7c84'); win(F, .8, L * .5, Y + .5, Y + 2.5, max(2, n // 2), '#26292b', '#3b4347'); fine and [F.slab(x, x + .05, Y, Y + h, 0, .03, S, M('#3f4245'), skip='tb') for x in [.6 * i for i in range(1, int(L / .6) + 1)] if x < L]; F.slab(0, L, Y + 3.1, Y + 3.3, 0, .12, S, M('#2f3235'))
    return s
def cafe605(fine):
    """60.53km 왼쪽의 넓고 낮은 건물(2025년 4월): 짙은 회색의 두꺼운 처마가 왼쪽으로 길게 나오고, 아래층은 검은 틀 유리, 위층은 흰 띠와 세로 살 유리, 옥상에 유리 난간과 베이지 상자. 흰 지붕과 ㄱ 자 바닥은 참고 자료. 원점은 길 쪽 벽의 왼쪽(남쪽)"""
    s = Shell(fine); W, D, Y = 23., 8.4, 2.6; K = '#2c2f32'; f = block(s, 0, W, 0, D, Y - 1.6, Y + 3.2, S, P_('#6a6b69')); a = f['s']; n = 18
    win(a, 4.6, W - .4, Y + .1, Y + 2.75, n, '#1d2022', '#c3c4bd', (4, 1)); fine and [a.rect(4.7 + 1.0 * i, 5.25 + 1.0 * i, Y + .2, Y + 2.1, S, M('#30373b'), .015, flat=True) for i in range(18)]; a.slab(.6, 2., Y, Y + 2.3, 0, .06, S, M('#d9dad5')); win(a, 2.5, 4.1, Y + .9, Y + 2.2, 2, '#e4e6e3')
    s.box((-3.2, Y + 3.1, -2.1), (W + 1.2, Y + 4., D + .2), S, P_('#474a4e'), step=3); s.box((-3.2, Y + 3.06, -2.1), (W + 1.2, Y + 3.1, D), S, M('#77756f'), step=5); [post(s, x, d, Y - 1.6, Y + 3.1, .16, K) for x in (-2.8,) for d in (-1.7, 4.)]; s.box((-3., Y - 1.6, 4.4), (0, Y + 3.1, 4.8), S, P_('#bdb193'), step=3)
    g = block(s, 1.2, W - .6, .9, D, Y + 4., Y + 6.6, S, P_('#c9c7bd')); b = g['s']; win(b, .3, W - 2.1, Y + 4.15, Y + 6.3, 20, '#e8e9e6', '#4a5a60'); s.box((.3, Y + 6.5, -.5), (W + .3, Y + 7.15, D + .2), S, P_('#e2e3e0'), step=3); [win(g[k], .8, 6.4, Y + 4.4, Y + 6.2, 4, '#e8e9e6', '#4a5a60') for k in 'ew']
    # 옥상의 유리 난간과 상자
    for p, q in (((.5, -.3), (W + .1, -.3)), ((W + .1, -.3), (W + .1, D)), ((.5, -.3), (.5, D))): s.bar((p[0], Y + 8.15, p[1]), (q[0], Y + 8.15, q[1]), .05, .05, S, M('#2f3a3d')); s.quad([(p[0], Y + 7.2, p[1]), (q[0], Y + 7.2, q[1]), (q[0], Y + 8.1, q[1]), (p[0], Y + 8.1, p[1])], (0, 0, -1) if p[1] == q[1] else (1 if p[0] > 5 else -1, 0, 0), S, M('#6f9a98'), flat=True); m = 12 if p[1] == q[1] else 4; [s.bar((p[0] + (q[0] - p[0]) * i / m, Y + 7.1, p[1] + (q[1] - p[1]) * i / m), (p[0] + (q[0] - p[0]) * i / m, Y + 8.2, p[1] + (q[1] - p[1]) * i / m), .06, .06, S, M('#2f3a3d')) for i in range(m + 1)]
    h = block(s, 7.6, 18.6, 3., D, Y + 7.1, Y + 9.6, S, P_('#c6bda3')); s.box((7., Y + 9.5, 2.3), (19.2, Y + 9.85, D + .3), S, P_('#cfc7b0'), step=4); win(h['s'], .6, 10.4, Y + 7.3, Y + 9.3, 8, '#3a3d3f', '#4f6a70')
    k = block(s, 12., 18.6, D, D + 13., Y - 1., Y + 6.4, S, P_('#c9c7bd'), '#dfe2e3'); parapet(s, 12., 18.6, D, D + 13., Y + 6.4, .4, '#dfe0dd'); [win(k[j], x, x + 2., y, y + 1.5, 2, '#e8e9e6') for j in 'ew' for x in (1.4, 6., 9.8) for y in (Y + 1., Y + 4.2)]
    return s
def wall605(fine):
    """60.48~60.50km 왼쪽 샛길 안쪽의 베이지색 블록 축대와 검은 난간. 원점은 남쪽 끝, x 는 북쪽"""
    s = Shell(fine); L, H = 15.5, 2.7; s.box((0, -.6, 0), (L, H, .6), 'concrete', P_('#b3a98d'), step=2); f = [('#bfb598', '#a89d80', '#b4a88a')[i % 3] for i in range(7)]
    if fine:
        for r in range(9):
            for c in range(int(L / .62)): x = .62 * c + (.31 if r % 2 else 0); x + .56 < L and s.quad([(x, .3 * r + .03, -.02), (x + .56, .3 * r + .03, -.02), (x + .56, .3 * r + .27, -.02), (x, .3 * r + .27, -.02)], (0, 0, -1), 'concrete', P_(f[(r * 3 + c * 5) % 7]), flat=True)
    s.box((-.1, H, -.5), (L + .1, H + .12, .7), S, M('#3f4437'), step=4); rails(s, [(0, -.35), (L, -.35), (L, .5)], H + .1, .95, '#1f2122', gap=1.2, k=.06); [s.bar((x, H + .05, -.45), (x, H - .5, 0), .06, .06, S, M('#1f2122')) for x in [.6 + 1.2 * i for i in range(12)]]
    return s
def terrace605(fine):
    """60.51km 왼쪽 넓은 건물 옆의 베이지색 돌 축대(2025년 4월): 위에 갈색 나무 바닥이 처마처럼 나오고 주황빛 가는 기둥이 받친다. 자리는 참고 자료, 높이는 참고 자료에서 어림. 원점은 남쪽 끝, x 는 북쪽"""
    s = Shell(fine); L, B, H = 10.4, 1., 4.6; s.box((0, B, 0), (L, H, .6), 'concrete', P_('#a89d84'), step=2); s.box((0, B, .6), (.6, H, 7.6), 'concrete', P_('#a89d84'), step=2); f = [('#c4b99c', '#a3977a', '#b8ab8c', '#998d74')[i % 4] for i in range(9)]
    if fine:
        for r in range(9):
            for c in range(int(L / .72)): x = .72 * c + (.36 if r % 2 else 0); x + .66 < L and s.quad([(x, B + .4 * r + .03, -.03), (x + .66, B + .4 * r + .03, -.03), (x + .66, B + .4 * r + .37, -.03), (x, B + .4 * r + .37, -.03)], (0, 0, -1), 'concrete', P_(f[(r * 4 + c * 5) % 9]), flat=True)
            for c in range(9): x = .72 * c + (.36 if r % 2 else 0) + .3; s.quad([(-.03, B + .4 * r + .03, x), (-.03, B + .4 * r + .37, x), (-.03, B + .4 * r + .37, x + .66), (-.03, B + .4 * r + .03, x + .66)], (-1, 0, 0), 'concrete', P_(f[(r * 5 + c * 4) % 9]), flat=True)
    s.box((-.4, H, -1.), (L + .1, H + .16, 7.8), S, M('#5a4438'), step=3); s.box((-.4, H - .12, -1.), (L + .1, H, -.88), S, M('#4a3a31'), step=3); [post(s, x, -.8, B, H, .06, '#a4603c') for x in (.3, 3.6, 6.9, 10.)]; rails(s, [(-.3, 7.6), (-.3, -.85), (L, -.85)], H + .16, .95, '#2c3a33', gap=1.7, k=.05)
    return s
def shed605(fine):
    """60.505km 왼쪽 마당 북쪽 끝의 검은 쇠 지붕(2025년 4월). 자리와 크기는 참고 자료, 높이는 어림. 원점은 동쪽 끝, x 는 서쪽"""
    s = Shell(fine); L, D, Y = 10.5, 3.8, 2.7; s.box((-.2, Y + 2.7, -.2), (L + .2, Y + 2.95, D + .2), S, P_('#26282a'), step=3); [post(s, x, d, Y - 1.4, Y + 2.7, .13, '#222426') for x in (.2, 3.6, 7., L - .2) for d in (.1, D - .1)]; [s.bar((x, Y + 1., .1), (x + 3.2, Y + 1., .1), .06, .06, S, M('#222426')) for x in (.2, 3.6, 7.)]
    return s
def house605(fine):
    """60.52km 왼쪽 넓은 건물 뒤 비탈 위의 이층집(2025년 4월): 옅은 베이지 벽과 작은 창, 회색 지붕 두 덩이. 원점은 길 쪽 벽의 남쪽 끝"""
    s = Shell(fine); W, D, Y = 14.6, 9.4, 5.5
    for x0, x1, h in ((0, 9.2, 5.6), (9.2, W, 5.2)):
        f = block(s, x0, x1, 0, D, Y - 2.5, Y + h, S, P_('#cdbfa6'), '#8b9092'); parapet(s, x0 - .1, x1 + .1, -.1, D + .1, Y + h - .1, .3, '#a4a8a9')
        for k in 'swen': L = D if k in 'ew' else x1 - x0; [win(f[k], x, x + 1.4, Y + y, Y + y + 1.2) for x in ((1., 3.6, 6.4) if L > 7 else (1., 3.2)) for y in (.9, 3.5)]
    return s
SET = tuple((f.__name__, f, d, k) for f, d, k in ((yellow135, 4, .06), (tile135, 4, .06), (white134, 4, .1), (dark134, 4, .1), (store255, 3, .05), (black255, 4, .05), (white255, 4, .05), (rabbit605, 4, .1), (cafe605, 4, .06), (wall605, 3, .06), (terrace605, 3, .06), (shed605, 3, .06), (house605, 3, .1)))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
