"""북한강 지점 105~117(청평에서 상천까지) 길가 건물 모형. 북한강의 다른 건물과 따로 묶어 public/models/bukhangang-sangcheon-buildings.glb 로 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_bukhangang_sangcheon.py -- public/models/bukhangang-sangcheon-buildings.glb && node scripts/assets/pack_glb.mjs public/models/bukhangang-sangcheon-buildings.glb
원점은 지점의 촬영 좌표이고 x 는 동, d 는 북, y 는 길에서 잰 높이다. 자리는 core/house-sites.ts 의 HOUSES.bukhangang 에 있다.
바닥꼴과 방향, 지붕 색은 2026-12 에 본 참고 자료에서 쟀다. 참고 자료에 보이는 면은 함수마다 적은 대로 참고 자료에서 쟀고, 나머지 벽과 창, 층수와 높이는 수수한 모습으로 어림했다. 간판은 글자 없이 색판만 만든다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_hangang import B
from buildings_bukhangang import Shell, M, P_, Face, edge, sides, block, peak, hip, ridge, rails
from buildings_saejae_mid import S, post, slab, under
from buildings_namhangang_homes import WALL, at, sun, villa, canopy, arch
import roofs as R
def lay(F):
    """먼저 붙인 판이 유리창을 가리지 않게, 창 자리에 이미 붙은 판이 있으면 그 두께만큼 창을 앞으로 낸다"""
    rect, slab, glaze = F.rect, F.slab, F.glaze
    def note(f, a0, a1, h0, h1, k):
        if .001 < k <= .13: f.__dict__.setdefault('on', []).append((a0, a1, h0, h1, k))
    def r(f, a0, a1, h0, h1, mat, tint, k=0., **o): note(f, a0, a1, h0, h1, k); rect(f, a0, a1, h0, h1, mat, tint, k, **o)
    def b(f, a0, a1, h0, h1, k0, k1, *q, **o): note(f, a0, a1, h0, h1, k1); slab(f, a0, a1, h0, h1, k0, k1, *q, **o)
    def g(f, a0, a1, h0, h1, *q, **o):
        k = max([t[4] for t in f.__dict__.get('on', ()) if t[0] < a1 and t[1] > a0 and t[2] < h1 and t[3] > h0], default=0); w = F(f.s, tuple(f.at(0, 0, k)), f.u, f.n); w.on = []; glaze(w, a0, a1, h0, h1, *q, **o)
    F.rect, F.slab, F.glaze = r, b, g
lay(Face)
BLUE, PALE, GREY, DARK, WHITE = '#3f78ad', '#9fbdd2', '#8d9296', '#4a4e54', '#d3d6d6'
def shed(s, w, l, y, h, wall, roof, kind='gable', rh=1.2, door='', sink=1.6, line='#8c8f8e'):
    """창고: 골판 벽과 큰 문. door 는 문을 낼 벽(s 앞, e 오른쪽, n 너머, w 왼쪽)"""
    x, d = w / 2, l / 2; f = block(s, -x, x, -d, d, y - sink, y + h, S, P_(wall), roof if kind == 'flat' else None); t = y + h
    if s.fine: [F.slab(a, a + .05, y - sink, y + h - .05, 0, .03, S, M(line)) for F, L in ((f['s'], w), (f['n'], w), (f['e'], l), (f['w'], l)) for a in [L * i / max(2, round(L / 1.6)) for i in range(1, max(2, round(L / 1.6)))]]
    if kind == 'gable': peak(s, -x, 0, x, -d, d, t, t + rh, t, M(wall), roof, roof, .35)
    elif kind == 'ridge': ridge(s, -x, x, -d, d, t, rh, roof, M(wall), roof, .35)
    elif kind == 'mono': q = lambda j: [(-x - .4, t + j, -d - .4), (x + .4, t + j, -d - .4), (x + .4, t + rh + j, d + .4), (-x - .4, t + rh + j, d + .4)]; s.quad(q(.1), (0, 1, -rh / l), S, M(roof), step=3); s.quad(q(0), (0, -1, rh / l), S, M('#7c8080'), step=4); s.quad([(-x, t, d), (x, t, d), (x, t + rh, d), (-x, t + rh, d)], (0, 0, 1), S, P_(wall)); [s.quad([(a, t, -d), (a, t, d), (a, t + rh, d), (a, t, -d)], (n, 0, 0), S, P_(wall), flat=True) for a, n in ((-x, -1), (x, 1))]
    for k in door:
        L = w if k in 'sn' else l; n = max(1, round(L / 14))
        for i in range(n): a = L * (i + .5) / n; f[k].slab(a - 1.9, a + 1.9, y - .1, y + min(h - .4, 3.6), 0, .08, S, M('#7d8488')); [f[k].slab(a - 1.9, a + 1.9, y + j * .6, y + j * .6 + .04, .08, .1, S, M('#686f73')) for j in range(1, 6) if s.fine]
    return f

def house105(fine):
    """지점 105 오른쪽 논 너머의 살구색 이층집과 그 앞 태양광 지붕, 회색 단층. 참고 자료(2026-08)에서 잰 것: 살구색 벽, 주황 기와의 낮은 처마, 왼쪽의 베란다, 층수. 어림: 창의 크기와 뒤쪽"""
    s = Shell(fine); W = '#b98f7c'; O = '#a9603f'
    def a():
        f = villa(s, 9.6, 12.6, .4, 5.9, W, O, 'hip', 1.5, 1, None, 0, .7); w = f['w']; e = f['s']
        for y in (1.2, 4.): w.glaze(1.2, 3., y, y + 1.3, 2, [1], '#dcd6cc', '#3b4448'); w.glaze(8.4, 10.2, y, y + 1.3, 2, [1], '#dcd6cc', '#3b4448'); e.glaze(5.2, 7.6, y, y + 1.4, 3, [1], '#dcd6cc', '#3b4448')
        s.box((-7.4, -1.2, -5.8), (-4.8, 3.2, 3.4), S, P_(W), step=4); s.box((-7.6, 3.2, -6.), (-4.8, 3.45, 3.6), S, M('#c9b9a8')); rails(s, [(-7.5, -5.9), (-7.5, 3.5)], 3.45, 1., '#8d6a5a'); rails(s, [(-4.9, -5.9), (-7.5, -5.9)], 3.45, 1., '#8d6a5a'); [post(s, -7.3, d, 3.4, 6.2, .3, W) for d in (-5.7, -1.2, 3.2)]; s.box((-8., 6.2, -6.5), (-4.4, 6.5, 4.), S, M(O), step=4)
    at(s, 25.5, 34.4, 8, a); at(s, 24.9, 24., 8, lambda: (canopy(s, 11.6, 5., .4, 2.7, '#3a4048', .1), sun(s, -5.6, 5.6, -2.3, 2.3, 3.2, 3.5))); at(s, 24.4, 24.6, 8, lambda: villa(s, 8.6, 3.4, .4, 2.5, WALL[1], '#8f9396', 'flat')); at(s, 34.6, 42.4, 8, lambda: villa(s, 5.6, 7., .6, 2.8, WALL[2], '#8d8a84', 'flat')); return s
def farms105(fine):
    """지점 105 오른쪽 들 건너의 집과 창고들. 벽과 창, 높이는 어림"""
    s = Shell(fine); at(s, 52.8, 15.4, 6, lambda: villa(s, 12.6, 15.4, 2.4, 3.2, WALL[0], '#55565a', 'gable', 1.9, 1, (1.4, 4.6, -2.4, 2.6, 6.5, 6.51), 1)); at(s, 48., 23.6, 6, lambda: villa(s, 5.6, 3.8, 2.4, 2.6, WALL[3], WHITE, 'flat')); at(s, 80., 59., 5, lambda: villa(s, 11., 15.4, 5., 3.2, WALL[1], '#5b504b', 'hip', 2.1)); at(s, 65.2, 44.6, 10, lambda: villa(s, 9., 17., 3.4, 3.2, WALL[3], PALE, 'gable', 1.3, 1, None, 2)); at(s, 55., 81., 3, lambda: villa(s, 14., 9.8, 4.2, 3.2, WALL[2], DARK, 'ridge', 1.8))
    at(s, 84.4, 20.8, 2, lambda: villa(s, 15.4, 9., 4.9, 3.4, WALL[0], '#46505a', 'ridge', 2.2)); at(s, 78.4, 14.2, 2, lambda: villa(s, 4.6, 12., 4.9, 2.8, WALL[2], BLUE, 'mono', .6)); at(s, 90., 14.2, 2, lambda: villa(s, 4.6, 12., 4.9, 2.8, WALL[2], BLUE, 'mono', .6))
    at(s, 35.4, -4.4, 2, lambda: shed(s, 21., 11., 1.2, 3.8, '#8fa0a8', BLUE, 'ridge', 1.7, 'w')); at(s, 35.6, -12.4, 2, lambda: canopy(s, 20.4, 4.4, 1.2, 2.7, '#b7a487')); at(s, 14.6, -44.2, 25, lambda: shed(s, 12.6, 12.6, -.2, 3.6, '#a7a9a6', BLUE, 'ridge', 1.5, 's')); at(s, 61., -30.6, 9, lambda: shed(s, 11.6, 42., 2.5, 4.2, '#9a9f9f', '#a3b4c0', 'gable', 1.8, 'w'))
    at(s, 48.8, -68.4, 5, lambda: shed(s, 9.8, 10.6, 2.3, 3.4, '#a8aaa6', '#c2ccd2', 'gable', 1.2)); at(s, 49.8, -80.6, 5, lambda: shed(s, 6., 11.6, 2.3, 2.8, '#a8aaa6', PALE, 'mono', .8)); at(s, 74.9, -73.6, 14, lambda: shed(s, 11., 18.6, 4., 3.8, '#93a0a8', '#4d8fbb', 'gable', 1.5)); at(s, 61., -91., 12, lambda: shed(s, 14., 17., 2.6, 4., '#93a0a8', BLUE, 'gable', 1.6)); at(s, 85., -6.6, 6, lambda: shed(s, 12.6, 10., 4.9, 3., '#a8aaa6', PALE, 'ridge', 1.2)); at(s, 84., 2., 6, lambda: villa(s, 12., 5., 4.9, 2.8, WALL[2], '#7f9aa9', 'mono', .7))
    at(s, -97., 60.5, 122, lambda: villa(s, 14.6, 23., 3.7, 6.2, '#a5a09a', '#7fa3bd', 'flat', 1.4, 2)); at(s, -86.4, 52.4, 122, lambda: villa(s, 14., 7., 3.7, 4., '#a5a09a', '#5f9a80', 'flat')); return s
def long106(fine):
    """지점 106 오른쪽의 긴 단층집. 참고 자료(2026-08)에서 잰 것: 길 쪽 흰 앞벽과 왼쪽 끝의 살구색 벽돌, 회색 문과 작은 차양, 오른쪽 창, 살구색 옆벽과 낮은 흰 굽, 옆벽 앞부분을 덮은 덩굴, 얇은 지붕의 처마 높이. 뒤의 흰 덧집은 참고 자료. 어림: 뒤쪽"""
    s = Shell(fine); W = '#b6927b'; X, D, Y, H = 4.7, 13.4, .5, 3.1
    def a():
        f = block(s, -X, X, -D, D, Y - 2., Y + H, S, P_(W)); a, w, e = f['s'], f['w'], f['e']; a.slab(1.9, 9.4, Y - .3, Y + H, 0, .04, S, P_('#c1c0ba')); w.slab(0, 26.8, Y - .6, Y + .55, 0, .04, S, P_('#b9b8b2')); e.slab(0, 26.8, Y - .6, Y + H, 0, .03, S, P_('#b9b8b2'))
        s.quad([(-X - .8, Y + H + .12, -D - .9), (X + .7, Y + H + .42, -D - .9), (X + .7, Y + H + .42, D + .5), (-X - .8, Y + H + .12, D + .5)], (0, 1, 0), S, M('#85847c'), step=3); s.quad([(-X - .8, Y + H - .04, -D - .9), (X + .7, Y + H + .26, -D - .9), (X + .7, Y + H + .26, D + .5), (-X - .8, Y + H - .04, D + .5)], (0, -1, 0), S, M('#8d7a68'), step=4); s.box((-X, Y + H - .1, -D), (X, Y + H + .3, D), S, P_('#a9a49a'), skip='tb', step=4)
        [s.bar(p, q, .06, .2, S, M('#c3b59c')) for p, q in (((-X - .8, Y + H + .04, -D - .9), (X + .7, Y + H + .34, -D - .9)), ((-X - .8, Y + H + .04, -D - .9), (-X - .8, Y + H + .04, D + .5)), ((X + .7, Y + H + .34, -D - .9), (X + .7, Y + H + .34, D + .5)))]
        a.slab(.7, 1.75, Y, Y + 2.25, .02, .09, S, M('#a9adb0')); a.slab(2., 2.9, Y + .1, Y + 2.2, .04, .07, S, M('#b3b2ac')); a.glaze(6.9, 8.1, Y + 1.15, Y + 2.35, 2, [1], '#dfe1df', '#47555b'); s.quad([(-X + .5, Y + 2.95, -D), (X - .3, Y + 2.95, -D), (X - .3, Y + 2.62, -D - .95), (-X + .5, Y + 2.62, -D - .95)], (0, 1, -.35), S, M('#c5c8c6'), step=4); s.quad([(-X + .5, Y + 2.9, -D), (X - .3, Y + 2.9, -D), (X - .3, Y + 2.57, -D - .95), (-X + .5, Y + 2.57, -D - .95)], (0, -1, .35), S, M('#9a9d9b'), step=4)
        for x in (19.4, 15., 10.6, 5.4): w.glaze(x, x + 1.3, Y + 1.15, Y + 2.25, 2, [1], '#8a7a6c', '#3a4346')
        [s.box((-X - .12, Y - .6, d), (-X, Y + H - .1, d + .16), S, M('#8c7766'), skip='tb', flat=True) for d in (-8.6, -4., .4, 4.8, 9.2)]
        # 옆벽 앞부분을 덮은 덩굴
        import random; r = random.Random(106); C = [P_(c) for c in ('#26340f', '#33451a', '#40561f', '#546c2a', '#66802f')]; s.box((-X - .3, Y - .5, -D + 1.), (-X - .02, Y + H - .1, -D + 6.2), 'concrete', C[0], step=3)
        for i in range(620 if fine else 90): d = r.uniform(-D + .8, -D + 6.6); y = Y - .5 + (H + .8) * r.random() ** .8; x = -X - .3 - r.uniform(0, .22) - (.55 if y > Y + H - .05 else 0); g = r.uniform(.12, .24) * (1 if fine else 2.2); t = r.uniform(-.6, .6); s.quad([(x - g * .4, y - g, d + t * g), (x, y, d + g * .8), (x + g * .2, y + g, d - t * g), (x, y, d - g * .8)], (-1, .4, 0), 'concrete', r.choice(C[1:]), flat=True)
    at(s, 16.6, 19.6, 13, a); at(s, 24.2, 26.6, 13, lambda: villa(s, 4.6, 12., .3, 3., '#b9b8b2', '#d5d8d8', 'flat')); return s
def near106(fine):
    """지점 106 오른쪽 바로 옆의 낮은 판잣집: 붉은 문과 흰 창틀, 켜로 덧댄 붉은 갈색 처마 판(참고 자료 2026-08). 뒤쪽은 어림. 그리고 북쪽의 초록 둥근 창고, 흰 지붕 집, 큰길 건너의 파란 지붕 건물"""
    s = Shell(fine)
    def hut():
        f = block(s, -4.6, 4.6, -1.5, 1.5, -1.2, 2.3, S, P_('#7d6350'), '#6b6157'); n = f['n']; n.slab(0, 9.2, 1.95, 2.75, 0, .35, S, M('#7b4735')); [n.slab(0, 9.2, y, y + .04, .35, .37, S, M('#5d3326')) for y in (2.1, 2.3, 2.5)]; n.slab(.35, 1.3, -.1, 1.85, 0, .05, S, M('#7e3a34')); n.slab(0, .3, -.3, 1.9, 0, .08, S, M('#c3c0b8')); n.glaze(1.75, 4.9, .55, 1.8, 2, [1], '#d5d3cd', '#6d777b', deep=.08); n.slab(1.65, 9.1, .2, .48, 0, .05, S, M('#b3b1ab')); [n.slab(1.6, 9.2, -.7 + .22 * i, -.53 + .22 * i, 0, .06 + .02 * (i % 2), S, M('#6b5a4a')) for i in range(4)]; n.glaze(5.6, 7.6, .7, 1.8, 2, [1], '#d5d3cd', '#4a5357'); s.box((-4.9, 2.3, -1.8), (4.9, 2.46, 1.9), S, M('#8a7f72'), step=4)
    at(s, 10.2, -5.1, -45, hut)
    def tunnel(): arch(s, 7.4, 12.6, .2, 3.8, '#3d6a5c')
    at(s, 6.9, 35., 6, tunnel); at(s, 32., 67.6, 26, lambda: villa(s, 12.4, 10.4, .8, 3.2, WALL[3], '#cfd6da', 'gable', 1.5, 1, None, 1)); at(s, 26.4, 39.4, 26, lambda: canopy(s, 4., 5., .2, 2.4, '#5b86b0')); at(s, -92., 84., 17, lambda: villa(s, 36., 40., 5.4, 7., '#878f95', BLUE, 'flat', 1., 2)); return s
def row108(fine):
    """지점 108 오른쪽 빈터 안쪽의 창고 세 채와 뒤의 밤색 지붕 집. 참고 자료(2024-01)에서 잰 것: 가까운 창고의 검은 골판 이층 벽, 가운데의 가로 띠, 왼쪽 끝의 회색 기둥과 어둡게 열린 1층. 어림: 다른 두 채의 벽과 뒤쪽"""
    s = Shell(fine); K = '#383438'
    def a():
        f = shed(s, 17.2, 9.6, 0, 6.4, K, '#9aa1a6', 'ridge', 1., '', 1.6, '#2b282b'); n, e = f['n'], f['e']; n.slab(0, 17.2, 2.9, 3.35, 0, .3, S, M('#5a6068')); n.slab(.9, 16.4, -.1, 2.85, 0, .05, S, M('#1b1d20')); [n.slab(x, x + .4, -.2, 2.9, .05, .3, S, M('#8b9196')) for x in (.3, 5.6, 10.9, 16.4)]; n.slab(-.2, 17.4, 6.1, 6.4, 0, .25, S, M('#8d8f94')); n.glaze(4.2, 6.6, 4.1, 5.4, 2, [1], '#2a282c', '#4a5258'); n.glaze(10.6, 13., 4.1, 5.4, 2, [1], '#2a282c', '#4a5258'); e.glaze(3.2, 5.2, 3.9, 5.2, 2, [1], '#2a282c', '#4a5258')
    at(s, 5.4, -28.2, -28, a); at(s, -6.2, -34.2, -28, lambda: shed(s, 9.2, 9., 0, 5., '#a3a9ab', '#b9d0dc', 'ridge', 1., 'n')); at(s, -16.2, -38.4, -28, lambda: shed(s, 11.8, 10., 0, 4.8, '#9fa8ac', '#8fbbd6', 'ridge', 1.2, 'n')); at(s, 18.4, -40.8, -24, lambda: villa(s, 17.6, 13., .3, 5.6, '#8f8379', '#5a3f38', 'ridge', 2.3, 2)); at(s, 2.6, -46.4, -28, lambda: canopy(s, 7., 5., 0, 2.6, '#4a6a5e'))
    at(s, -73.2, -62.2, 72, lambda: shed(s, 14.4, 33., -.7, 6.6, '#d3d6d1', '#4f9a7c', 'gable', 1.6, 'es')); at(s, -39.4, -64.2, -20, lambda: villa(s, 5.4, 6., -.2, 2.8, WALL[3], '#d9dbda', 'flat')); return s
def homes109(fine):
    """지점 109 남쪽 언덕 아래 마을의 집들과 동쪽의 붉은 지붕 집. 참고 자료(2026-08)에는 멀리 붉은 지붕만 보인다. 벽과 창, 높이는 어림"""
    s = Shell(fine); L = ((50., -41.4, 24, 10.6, 11., '#b8472f', 'hip', 1.7, 2, 6.), (-41., -31.6, 20, 13.6, 9.6, '#5fa088', 'ridge', 1.5, 1, 3.3), (-28., -36., 20, 10.6, 9.4, '#4b5055', 'ridge', 1.6, 1, 3.2), (-28.4, -49.4, 6, 11., 12.6, '#3f444a', 'gable', 1.8, 2, 5.8), (-12.4, -45., 4, 14., 6.6, '#c3ccd2', 'ridge', 1.2, 1, 3.2), (-9.8, -54.4, 4, 11., 12., '#4f8a80', 'gable', 1.6, 2, 5.8), (-59.2, -55., 4, 11., 9.8, '#b5432f', 'hip', 1.7, 1, 3.3), (-42., -58.4, 12, 11., 8.6, '#bf5f3a', 'hip', 1.6, 1, 3.2), (-37.6, -43.2, 6, 5.4, 5., '#d3d6d6', 'flat', 0, 1, 2.7))
    for k, (e, n, a, w, l, c, kind, rh, tall, h) in enumerate(L): at(s, e, n, a, lambda: villa(s, w, l, YG[(109, e)], h, WALL[k % 4], c, kind, rh, tall, None, k, .55, 2.4))
    at(s, -14., -79.4, 2, lambda: villa(s, 16., 14., YG[(109, -14.)], 6., '#b5b6b6', '#8c9196', 'flat', 0, 2)); at(s, 77.6, 79.4, 3, lambda: shed(s, 11.4, 15.4, YG[(109, 77.6)], 5., '#97a3aa', '#7ea9cc', 'gable', 1.2)); at(s, 88., 82., 3, lambda: shed(s, 8.6, 9., YG[(109, 77.6)], 4.4, '#97a3aa', PALE, 'mono', .8)); at(s, 87., 73., 3, lambda: shed(s, 11.6, 7.8, YG[(109, 77.6)], 4., '#97a3aa', '#4f5357', 'mono', .8)); return s
YG = {(109, 50.): 2.1, (109, -41.): 0, (109, -28.): .3, (109, -28.4): .6, (109, -12.4): 1., (109, -9.8): 1.3, (109, -59.2): 0, (109, -42.): .5, (109, -37.6): .2, (109, -14.): 2., (109, 77.6): 1.}
def works110(fine):
    """지점 110 왼쪽 개울 건너의 창고와 뒤의 파란 지붕들, 고가 너머 오른쪽의 붉은 지붕과 하늘색 지붕. 참고 자료(2015-08)에서 잰 것: 길 쪽의 창 없는 하늘색 골판 벽과 높이, 아래의 콘크리트 담, 흰 벽에 낮은 붉은 박공. 지붕 색은 지금의 참고 자료. 쌓인 차와 공사 시설은 만들지 않았다"""
    s = Shell(fine); at(s, 8., 43.4, -26, lambda: shed(s, 24.6, 9.4, -.2, 5.6, '#5f8aa6', '#ccdbe3', 'mono', 1., 'n', 3., '#5d87a2')); at(s, 7.4, 38.4, -26, lambda: s.box((-12.6, -3., -.15), (12.6, .9, .15), 'concrete', P_('#8f8b84'), step=4)); at(s, -4.4, 68.8, 20, lambda: shed(s, 12.8, 15., -.4, 5.4, '#8496a2', '#3f7fc0', 'gable', 1.2, 's')); at(s, 20.6, 65.4, 18, lambda: shed(s, 10.4, 11.6, -.3, 5., '#8496a2', '#3f78b4', 'gable', 1.1, 's')); at(s, 33.4, 74.6, 18, lambda: shed(s, 9., 15., -.3, 4.6, '#8496a2', '#86b0d0', 'mono', 1.)); at(s, 36., 90., 18, lambda: villa(s, 9., 8., -.3, 3.2, WALL[1], '#a2a29c', 'flat')); at(s, 37., 53., 60, lambda: canopy(s, 5., 8., -.3, 2.8, '#6b6f70'))
    at(s, 67.2, 11.6, -26, lambda: villa(s, 13.4, 10.6, .2, 3.3, '#c3c1ba', '#a8453a', 'ridge', 1.9, 1, None, 1)); at(s, 83.8, 21., -26, lambda: villa(s, 17.6, 7.6, .4, 3.3, '#c3c1ba', '#7db4d8', 'ridge', 1.3, 1, None, 2)); return s
def fence(s, R, y0, y1, c, step=.32, post_c=None, gap=3.):
    """꺾은선 R((동, 북) 꼭짓점)을 따라 선 얇은 담. 세로 골(step 간격)과 기둥(gap 간격)을 앞뒤로 붙인다"""
    for p, q in zip(R, R[1:]):
        for a, b in ((p, q), (q, p)):
            f, l = edge(s, a, b); f.rect(0, l, y0, y1, S, M(c), .03, step=5); n = max(1, round(l / (step or l))); m = max(1, round(l / gap))
            if s.fine and step: [f.slab(l * i / n, l * i / n + step * .4, y0, y1 - .02, .03, .06, S, M(c)) for i in range(n)]
            if post_c: [f.slab(l * i / m - .05, l * i / m + .05, y0, y1 + .05, .03, .1, S, M(post_c)) for i in range(m + 1)]
        s.bar((p[0], y1, p[1]), (q[0], y1, q[1]), .09, .06, S, M(c))
def works111(fine):
    """지점 111 오른쪽의 붉은 골판 담과 그 안의 공장 건물들. 참고 자료(2022-07)에서 잰 것: 담의 색과 높이(2.9m)와 세로 골, 담 너머로 윗부분만 보이는 회색 판벽과 검은 기둥, 얇은 지붕의 높이(5m), 박공이 낮은 하늘색 지붕 건물. 담 선과 지붕의 자리는 지금의 참고 자료. 담에 가린 아래 벽은 어림. 쌓아 둔 제품과 차, 설비 탑, 담에 붙은 표지는 만들지 않았다"""
    s = Shell(fine); fence(s, [(15., 3.3), (8., .7), (2., -2.2), (-5., -7.2), (-11., -11.8), (-16., -15.4)], -1.2, 2.9, '#7f3b34')
    def a():
        f = block(s, -5.2, 5.2, -2.3, 2.3, -1.6, 4.7, S, P_('#9ea1a3')); [f[k].slab(x, x + .28, -1., 4.7, 0, .06, S, M('#2f3032')) for k, L in (('n', 10.4), ('e', 4.6)) for x in ([.0, 3.4, 6.8, 10.1] if k == 'n' else [.0, 4.3])]
        P = lambda j: [(-5.9, 5.35 + j, -2.9), (5.9, 4.95 + j, -2.9), (5.9, 4.95 + j, 2.9), (-5.9, 5.35 + j, 2.9)]; s.quad(P(0), (0, 1, 0), S, M('#b9c3ca'), step=3); s.quad(P(-.16), (0, -1, 0), S, M('#4b4d50'), step=4); q = P(-.1); [s.bar(q[i], q[(i + 1) % 4], .06, .24, S, M('#a6abb0')) for i in range(4)]; s.box((-5.2, 4.6, -2.3), (5.2, 5., 2.3), S, P_('#8d9093'), skip='tb', step=4)
    at(s, 4.7, -9.4, -35, a); at(s, 3.6, -14.8, -35, lambda: villa(s, 17., 5.6, 0, 3.1, WALL[1], '#cfc7b8', 'flat')); at(s, 24.6, -2.8, -27, lambda: shed(s, 17.2, 11., 0, 4.2, '#a5adb1', '#9dc0d6', 'ridge', 1.3, 'nw'))
    at(s, -27.7, -34., 55, lambda: shed(s, 11., 27., 0, 5., '#8fa1ad', '#5b93bf', 'gable', 1.5, 's')); at(s, -9.6, -24., 55, lambda: shed(s, 15., 13.6, 0, 5.6, '#a5adb1', '#c0c5c8', 'gable', 1.4, 'e')); at(s, -4.4, -34., 55, lambda: shed(s, 6., 12., 0, 4., '#8fa1ad', '#6fa0c4', 'mono', .8)); at(s, 62.8, -1.4, -18, lambda: shed(s, 26., 21., 0, 7., '#8f9294', '#7f8380', 'ridge', 1.8, 'nw')); at(s, 86., 15.4, -18, lambda: shed(s, 12., 16.4, 0, 6., '#9ea1a3', '#a6acb0', 'gable', 1.4, 'n')); at(s, 71.6, -36.4, -18, lambda: shed(s, 23.6, 19., 0, 6.6, '#a9adae', '#d3d7da', 'ridge', 1.8, 'n')); at(s, 95., -6., -18, lambda: shed(s, 17., 26., 0, 7.6, '#9a958c', '#a49f95', 'flat'))
    at(s, -86., -5., 64, lambda: villa(s, 15.6, 24., 1.4, 5.8, WALL[1], '#4f4340', 'gable', 2.4, 2)); return s
def depot112(fine):
    """지점 112 왼쪽 마을 뒤의 큰 창고 두 동. 참고 자료(2026-08)에서 잰 것: 옅은 연보라 벽, 처마와 지붕 끝, 벽 허리의 노란 띠, 벽판의 세로 이음, 박공 다섯이 이어진 옆모습. 지붕의 노랑과 회색 띠, 천창 통풍구는 참고 자료. 어림: 뒤쪽 문"""
    s = Shell(fine); Y = '#c9a52e'; G = '#7e868c'; H = 9.2; Wd, N = 26.4, 5; L = 111.; b = L / N
    def one():
        f = block(s, -Wd, Wd, -L / 2, L / 2, -1.6, H, S, P_('#aaa6ab')); 
        for i in range(N):
            d0 = -L / 2 + b * i; c = Y if i % 2 == 0 else G; m = d0 + b / 2
            for d, o in ((d0, -1), (d0 + b, 1)): s.quad([(-Wd - .3, H, d), (Wd + .3, H, d), (Wd + .3, H + 2.2, m), (-Wd - .3, H + 2.2, m)], (0, 1, .2 * o), S, M(c), step=3)
            for x, o in ((-Wd, -1), (Wd, 1)): s.quad([(x, H - .02, d0), (x, H - .02, d0 + b), (x, H + 2.18, m), (x, H + 2.18, m)], (o, 0, 0), S, P_('#aaa6ab'), flat=True); [s.bar((x + .1 * o, H + .02, d), (x + .1 * o, H + 2.2, m), .12, .34, S, M(Y)) for d in (d0, d0 + b)]
            [s.box((x - .5, H + 2., m - .5), (x + .5, H + 2.7, m + .5), S, M('#b9bcbc'), skip='b', flat=True) for x in (-14., 14.)]
        for F, l in ((f['e'], L), (f['w'], L), (f['s'], Wd * 2), (f['n'], Wd * 2)): F.slab(0, l, 5.6, 6.7, 0, .06, S, M(Y)); [F.slab(a, a + .08, -.5, H, 0, .05, S, M('#7f7b82')) for a in [l * i / round(l / 5.5) for i in range(round(l / 5.5))]]
        for F, l in ((f['s'], Wd * 2), (f['n'], Wd * 2)): F.slab(0, l, H - .3, H + .1, 0, .1, S, M(Y))
        [f['w'].slab(b * (i + .5) - 2.4, b * (i + .5) + 2.4, -.2, 4.6, 0, .08, S, M('#7d8488')) for i in range(N)]
    at(s, 23., 91., 40, one); at(s, -22.2, 128.8, 40, one); return s
def house112(fine):
    """지점 112 왼쪽 잔디밭의 집과 옆 마당의 태양광 차양. 참고 자료(2026-08)에서 잰 것: 길 쪽 흰 벽의 크림색 판과 청록 유리의 큰 창, 앞으로 내민 검은 처마, 남색 컨테이너를 덮은 태양광 차양, 그 옆의 흰 차양과 붉은 기와 박공. 어림: 뒤쪽"""
    s = Shell(fine)
    def a():
        f = villa(s, 9.6, 10., .5, 2.9, '#c1c0ba', '#9c4a42', 'hip', 1.7, 1, None, 0, .5); e = f['s']; e.slab(0, 9.6, .3, 3.4, 0, .05, S, P_('#c4c3bd')); e.slab(.9, 4.3, .7, 2.75, .05, .09, S, M('#b7a896')); e.glaze(4.8, 9.1, .65, 2.75, 2, [.5, .5], '#d9dbd9', '#3f8d84', deep=.05); s.box((-5.4, 3.02, -6.6), (5.4, 3.26, -4.9), S, M('#26282a'), step=4); [post(s, x, -6.4, -.4, 3.05, .12, '#34373a') for x in (-5.1, 5.1)]
    at(s, -5.4, 16., 146, a)
    def b(): canopy(s, 13., 9.4, .8, 3., '#33383c', .12); sun(s, -6.2, 1.2, -4.4, 4.4, 3.45, 3.46); f = block(s, -5.8, .2, -4.2, -1.8, .1, 2.8, S, P_('#3f5470'), '#55688a'); [F.slab(x, x + .1, .2, 2.7, 0, .04, S, M('#33465f')) for F, l in ((f['s'], 6.), (f['n'], 6.)) for x in [.3 * i for i in range(1, int(l / .3))] if fine]; s.quad([(1.6, 3.2, -4.6), (6.6, 3.9, -4.6), (6.6, 3.9, 4.), (1.6, 3.2, 4.)], (0, 1, 0), S, M('#c9ccca')); s.quad([(1.6, 3.15, -4.6), (6.6, 3.85, -4.6), (6.6, 3.85, 4.), (1.6, 3.15, 4.)], (0, -1, 0), S, M('#a5a8a6'))
    at(s, 17.4, 25.4, -45, b); at(s, 30.4, 32., 40, lambda: villa(s, 12.4, 16.4, 1.3, 3.2, '#c1beb6', '#8a4c40', 'gable', 1.9, 1, None, 1)); return s
def town112(fine):
    """지점 112 왼쪽 마을의 붉은 기와와 짙은 지붕 집들. 벽과 창, 높이는 어림"""
    s = Shell(fine); RD, BR = '#8f4d3f', '#7d5146'
    for k, (e, n, a, w, l, c, kind, y) in enumerate(((-15.4, 24.4, 142, 8., 8., '#55575b', 'gable', .5), (-20.8, 32.6, 142, 9., 9.6, '#4c4f54', 'gable', .5), (-28., 42.4, 142, 10.4, 9.6, '#565a5e', 'gable', .5), (-36.4, 53.6, 142, 11.4, 9., BR, 'gable', .5), (-34., 13.6, 145, 10., 11.4, RD, 'hip', .4), (-49.6, 39.6, 150, 9., 10.4, '#96564a', 'gable', .4), (-67.4, 48.8, 150, 8.4, 9.4, BR, 'hip', .4), (-62.8, 38.4, 150, 7., 9.4, '#c3c4c0', 'flat', .4), (-81., 16.4, 90, 9., 12., '#b0503c', 'hip', -1.2), (-94.4, 15.8, 90, 9., 11.6, '#4b535c', 'ridge', -1.2), (-88.6, 73., 150, 9., 11., '#b7a7a4', 'flat', .4), (-91., 35., 0, 9., 9.6, '#544642', 'gable', .4), (-82.6, 30.6, 0, 8., 8., BR, 'hip', .4), (-55.6, 30.4, 150, 5., 6., '#b9bbb8', 'flat', .4),
        (53.6, 36., 40, 11., 14., '#4a4d51', 'gable', 2.), (71., 48.6, 40, 11.6, 13., RD, 'gable', 2.4), (54.4, 70., 40, 10., 11.4, '#97584a', 'gable', 2.), (65.4, 79.4, 40, 11., 12.4, '#55606b', 'gable', 2.4), (86., 57.4, 40, 12., 12., BR, 'gable', 2.6), (94., 69.4, 40, 11., 12.4, '#4d565f', 'gable', 2.8), (119., 102., 40, 10., 13., '#94584b', 'gable', 3.2))):
        at(s, e, n, a, lambda: villa(s, w, l, y, 3.2 if k % 5 else 5.8, WALL[k % 4], c, kind, 1.7, 1 if k % 5 else 2, None, k, .5))
    at(s, -60., -54., 150, lambda: shed(s, 13.4, 40., -1.5, 6., '#9ea1a3', '#c3c6c8', 'gable', 1.8, 's')); return s
def motel115(fine):
    """지점 115 왼쪽 멀리 큰길 옆의 열 층 건물. 참고 자료(2015-08)에서 잰 것: 창 없는 흰 남쪽 끝벽, 흰 층띠 사이의 회보라 벽과 작은 창, 북쪽 끝에 벽보다 나온 주황 세로 띠, 옥상 가장자리의 주황 난간벽과 가운데의 주황 둥근 테, 높이. 휜 바닥꼴은 참고 자료. 어림: 뒤쪽"""
    s = Shell(fine); H = 32.; OR = '#c8602c'
    def part(w, l, k):
        f = block(s, -w / 2, w / 2, -l / 2, l / 2, -4., H, S, P_('#b9b7b2'), '#b5b0ac'); n = round(l / 3.2)
        for F in (f['e'], f['w']): F.rect(0, l, 0, H - .3, S, P_('#9295a0'), .02); [F.slab(0, l, y, y + .5, 0, .12, S, P_('#bdbcb8')) for y in [.2 + 3.15 * i for i in range(11)]]; [F.glaze(l * (i + .5) / n - .8, l * (i + .5) / n + .8, y + 1.35, y + 2.6, 2, [1], '#c9c9c6', '#39434a', deep=.04) for i in range(n) for y in [.2 + 3.15 * j for j in range(10)]]
        s.box((-w / 2 - .15, H - .1, -l / 2 - .15), (w / 2 + .15, H + .7, l / 2 + .15), S, P_('#bdb9b3'), skip='tb', step=4); s.box((w / 2 - 1.6, H + .7, -l / 2 + (4. if k == 0 else 0)), (w / 2 - 1.2, H + 1.9, l / 2), S, M(OR), step=4); k == 2 and s.box((-w / 2 - .3, -2., l / 2 - 3.2), (w / 2 + 2.2, H + 2., l / 2 + .3), S, M(OR), step=4)
    at(s, -135., 160.6, -8, lambda: part(9., 14., 0)); at(s, -138.6, 173.6, -20, lambda: part(9.4, 13., 1)); at(s, -143.6, 185.4, -28, lambda: part(9.4, 11.6, 2))
    from buildings_bukhangang import drum, disc
    n = 18 if fine else 8; drum(s, -138.8, 176., 5., H, H + 3.4, S, M(OR), n); disc(s, -138.8, 176., 5., H + 2.6, M('#8d8583'), n); return s
def barns115(fine):
    """지점 115 왼쪽 길가의 파란 지붕 창고 넉 동과 앞 개울가 마을의 집들. 참고 자료(2015-08)에서 창고의 옅은 벽과 파란 처마를 쟀다. 벽과 창, 높이는 어림"""
    s = Shell(fine); at(s, -104.4, 71., 0, lambda: shed(s, 25.6, 43., -5.2, 6.8, '#a9b3b9', BLUE, 'gable', 2., 'e', 2.6)); at(s, -109., 111., 2, lambda: shed(s, 17.4, 28.6, -5., 6.4, '#a9b3b9', BLUE, 'gable', 1.6, 'e', 2.6)); at(s, -104., 145., 0, lambda: shed(s, 13., 25.6, -4.6, 6.4, '#a9b3b9', BLUE, 'gable', 1.5, 'e', 2.6)); at(s, -114., 151.4, 0, lambda: shed(s, 6., 13., -4.6, 4., '#a9b3b9', '#4d80ad', 'mono', .8)); at(s, -154., 88., 2, lambda: shed(s, 11., 18.6, -4.6, 4.6, '#a9b3b9', '#9fbdd2', 'gable', 1.2)); at(s, -134., 100., 5, lambda: villa(s, 4.4, 19., -4.8, 3., WALL[2], '#5f90a8', 'mono', .6))
    for k, (e, n, a, w, l, c, kind) in enumerate(((-85., 10., 30, 13., 12.6, '#5585b8', 'gable'), (-92., -9., 28, 11.6, 13., '#3f8a74', 'gable'), (-80.4, -19., 30, 11., 11.4, '#a8423a', 'hip'), (-98.6, -26., 30, 9.6, 8.6, '#b4452f', 'hip'), (-93.6, -42., 30, 10., 10.4, '#b2432e', 'gable'), (-86., -44., 30, 5.6, 6., '#5b9ac4', 'mono'), (-97.4, -57., 25, 15., 12.6, '#4a5058', 'gable'), (-100., -48., 25, 14., 4.6, '#4f9a86', 'mono'), (-99., -72.6, 25, 14., 12., '#a65058', 'hip'), (-49.4, -61., 8, 7.6, 14.6, '#c7ccd0', 'gable'), (-53., -73., 8, 9., 7.6, '#b4b8ba', 'ridge'), (-91., -31., 30, 6., 7., '#8a8f92', 'gable'), (-70., -7.6, 28, 7., 9., '#7c8184', 'gable'))): at(s, e, n, a, lambda: villa(s, w, l, YV + (.4 if e < -90 else 0), 3.1 if k % 4 else 5.6, WALL[k % 4], c, kind, 1.5, 1 if k % 4 else 2, None, k, .5, 2.6))
    return s
YV = -8.8
def inns115(fine):
    """지점 115 오른쪽 넓은 포장마당 너머의 붉은 테 건물 셋과 붉은 지붕 집. 참고 자료(2015-08)에서 잰 것: 크림색 앞벽과 짙은 밤색 옆벽, 붉은 옥상 테, 밤색 계단탑의 기운 붉은 지붕, 층마다의 넓은 청록 창. 초록 옥상은 참고 자료. 어림: 뒤쪽과 지붕 집의 벽"""
    s = Shell(fine); RD = '#9c3f36'
    def inn(w, l, h, tw):
        f = block(s, -w / 2, w / 2, -l / 2, l / 2, YB - 2.4, YB + h, S, P_('#b9b0a2'), '#3f8f72'); [f[k].rect(0, l, YB - 2.4, YB + h, S, P_('#51403b'), .02) for k in 'ew']; x, d = w / 2, l / 2; [s.box(a, b, S, M(RD), step=5) for a, b in (((-x - .2, YB + h - .5, -d - .2), (x + .2, YB + h + .8, -d + .15)), ((-x - .2, YB + h - .5, d - .15), (x + .2, YB + h + .8, d + .2)), ((-x - .2, YB + h - .5, -d), (-x + .15, YB + h + .8, d)), ((x - .15, YB + h - .5, -d), (x + .2, YB + h + .8, d)))]
        for F, L in ((f['s'], w), (f['n'], w)): n = round(L / 3.4); [F.glaze(L * (i + .5) / n - 1.3, L * (i + .5) / n + 1.3, YB + y, YB + y + 1.5, 3, [1], '#c9c3b4', '#3a605c', deep=.08) for i in range(n) for y in [1. + 2.9 * j for j in range(round(h / 2.95))]]
        s.box((tw - 2.2, YB + h - .1, -d + .2), (tw + 2.2, YB + h + 3.2, d * .5), S, P_('#51403b'), step=4); s.quad([(tw - 2.6, YB + h + 3.1, -d - .3), (tw + 2.6, YB + h + 3.1, -d - .3), (tw + 2.6, YB + h + 3.9, d * .5 + .4), (tw - 2.6, YB + h + 3.9, d * .5 + .4)], (0, 1, -.1), S, M(RD)); s.quad([(tw - 2.6, YB + h + 3., -d - .3), (tw + 2.6, YB + h + 3., -d - .3), (tw + 2.6, YB + h + 3.8, d * .5 + .4), (tw - 2.6, YB + h + 3.8, d * .5 + .4)], (0, -1, .1), S, M('#5b3a35'))
    at(s, 137.4, 82.4, 0, lambda: inn(21., 13., 8.8, .0)); at(s, 109., 77.6, 28, lambda: inn(21., 12., 5.9, 5.)); at(s, 90.4, 91., 25, lambda: inn(12.6, 21., 5.9, 2.)); at(s, 130.4, 142.6, 55, lambda: villa(s, 13., 13.6, YB + 2.6, 3.4, WALL[0], '#b43a30', 'hip', 2.4, 1, None, 0, .8)); at(s, 136., 156., 55, lambda: villa(s, 8., 9., YB + 2.8, 3., WALL[2], '#a9b4b8', 'gable', 1.2)); at(s, 203., 79., 28, lambda: villa(s, 14., 15.6, YB + 1., 3.4, WALL[1], '#6d5647', 'hip', 2.4))
    at(s, -30.6, 163.6, 8, lambda: villa(s, 11., 10., YB, 3.4, WALL[0], '#a6453c', 'hip', 1.9)); at(s, -30., 153.6, 5, lambda: villa(s, 17.6, 9.4, YB, 3.2, WALL[2], '#6a4a40', 'ridge', 1.8)); at(s, -33., 196., 8, lambda: villa(s, 9.6, 13., YB, 3.2, WALL[1], '#4b535b', 'gable', 1.7)); at(s, -22.4, 94., 5, lambda: shed(s, 15., 25.4, YB, 3., '#a5a9a8', '#8b9192', 'gable', 1.4)); return s
YB = -2.
def hanok117(fine):
    """지점 117 앞쪽 멀리 돌 축대 위의 팔작 기와집과 앞의 문채. 참고 자료(2015-08)에서 잰 것: 흰 벽에 짙은 나무 기둥과 창살, 넓은 검은 기와 처마, 문채의 솟은 가운데 지붕과 낮은 두 날개, 흰 벽과 나무 문. 바닥꼴과 축대, 문채의 자리는 참고 자료. 옆의 새 흰 지붕 긴 건물과 동쪽 산 밑의 짙은 지붕 집들은 참고 자료로 넣었고 벽은 어림"""
    s = Shell(fine); wd = '#5b4434'; Y = YH
    def a():
        s.box((-9.6, Y - 5., -8.6), (9.6, Y, 8.6), 'concrete', P_('#8e8a82'), skip='b', step=4); f = block(s, -6.8, 6.8, -5.4, 5.4, Y, Y + 3.2, S, P_('#b9b5ac'))
        for F, L in ((f['s'], 13.6), (f['e'], 10.8), (f['w'], 10.8), (f['n'], 13.6)):
            n = round(L / 2.7); [F.slab(L * i / n - .13 * (i > 0), L * i / n + .13, Y, Y + 3.2, 0, .07, S, M(wd)) for i in range(n + 1)]; F.slab(0, L, Y + 2.85, Y + 3.2, 0, .09, S, M(wd)); F.slab(0, L, Y + .35, Y + .55, 0, .05, S, M(wd)); [F.glaze(L * (i + .5) / n - .85, L * (i + .5) / n + .85, Y + .6, Y + 2.6, 4, [1, 1, 1], '#6b5038', '#a59f90', deep=.03) for i in range(n)]
        R.paljak(s, -6.8, 6.8, -5.4, 5.4, Y + 3.25, Y + 4.7, Y + 6.5, -4.2, 4.2, 2.6, '#34363a', cc='#3f4145', disc='#a9aba8', wood='#6e5440', low=wd, o=1.3, near='se'); under(s, -8., 8., -6.6, 6.6, Y + 3.1, '#5b4636')
    at(s, -38.4, 82., 5, a)
    def g():
        Z = Y - 3.8; f = block(s, -5., 5., -1.7, 1.7, Z - 3., Z + 2.5, S, P_('#b9b5ac')); F = f['s']; [F.slab(x, x + .22, Z, Z + 2.5, 0, .08, S, M(wd)) for x in (0, 3.2, 6.58, 9.78)]; [F.slab(x, x + 3., Z + 1., Z + 2.3, 0, .05, S, M('#4a3c32')) for x in (.22, 6.8)]; F.slab(3.42, 6.58, Z, Z + 2.5, 0, .05, S, M('#5a3a2a')); under(s, -5.9, 5.9, -2.6, 2.6, Z + 2.45, wd)
        R.giwa(s, -5., -1.8, -1.7, 1.7, Z + 2.5, 1.4, '#3a3c40', o=.8, near='sw'); R.giwa(s, 1.8, 5., -1.7, 1.7, Z + 2.5, 1.4, '#3a3c40', o=.8, near='se'); s.box((-2.2, Z + 2.3, -1.8), (2.2, Z + 3.4, 1.8), S, M(wd), step=4); R.giwa(s, -2.2, 2.2, -1.7, 1.7, Z + 3.4, 1.6, '#3a3c40', o=.8, near='sew')
    at(s, -37.2, 67., 5, g)
    def b():
        Z = 6.; f = shed(s, 14.4, 54., Z, 4.6, '#8f9392', '#c3c7c7', 'flat', 0, 'e', 3.); [s.box((-6., Z + 4.58, d - 2.), (5., Z + 4.64, d + 2.), S, M('#8b8e8a'), skip='b', flat=True) for d in [-22.4 + 7.4 * i for i in range(7)]]; [s.box(a, b, S, P_('#c5c8c8'), step=5) for a, b in (((-7.3, Z + 4.4, -27.1), (7.3, Z + 5., -26.8)), ((-7.3, Z + 4.4, 26.8), (7.3, Z + 5., 27.1)), ((-7.3, Z + 4.4, -27), (-7.05, Z + 5., 27)), ((7.05, Z + 4.4, -27), (7.3, Z + 5., 27)))]
    at(s, 2.2, 114., 22.5, b); at(s, 69., 118., 5, lambda: villa(s, 12.6, 12.4, 16.2, 3.2, WALL[1], '#474a4e', 'gable', 1.8)); at(s, 67., 98., 5, lambda: villa(s, 13., 15., 14.6, 3.2, WALL[0], '#55565a', 'gable', 1.9, 1, None, 1)); at(s, -49., -33., 8, lambda: villa(s, 3.8, 7.8, -4., 2.4, '#8b8c88', '#4b4e50', 'gable', .8)); return s
YH = 9.4
def dark117(fine):
    """지점 117 오른쪽 길가의 새 집: 짙은 지붕 둘과 서쪽 태양광 판(참고 자료 2026-12). 2015 년 참고 자료에는 없다. 벽과 창, 높이는 수수한 모습으로 어림"""
    s = Shell(fine); at(s, 15., -21.4, 4, lambda: villa(s, 12.8, 13., YD, 3.4, WALL[1], '#3f4348', 'gable', 1.7, 1, None, 1)); at(s, 8.6, -21.4, 4, lambda: canopy(s, 2.6, 13., YD, 2.8, '#2f3a48')); at(s, 15.2, -29.6, 4, lambda: canopy(s, 12.4, 3., YD, 2.7, '#7c97b0')); at(s, 9.4, -5., 4, lambda: villa(s, 3., 4.6, YD, 2.3, '#7ba0b8', '#5b93c0', 'flat')); return s
YD = -1.
def farm107(fine):
    """지점 107 오른쪽 뒤의 파란 지붕 창고들과 짙은 지붕 집. 참고 자료 방향에는 보이지 않아 바닥꼴과 지붕은 참고 자료(2026-12), 벽과 창, 높이는 어림"""
    s = Shell(fine); at(s, -32., -60.5, 145, lambda: shed(s, 9.4, 23., 0, 4.4, '#9aa6ac', '#3f78b4', 'gable', 1.4, 'w')); at(s, -48.6, -69., 55, lambda: villa(s, 5., 7.6, 0, 2.6, WALL[3], '#8f9596', 'gable', .9)); at(s, -29., -92.5, 3, lambda: shed(s, 9.6, 18., 0, 3.8, '#9aa6ac', '#86abc8', 'gable', 1.2)); at(s, -25., -80., 3, lambda: shed(s, 5., 5., 0, 3., '#9aa6ac', '#4f8fc4', 'flat'))
    at(s, 15., -17., 62, lambda: villa(s, 7.4, 10., 0, 2.7, '#8f8f88', '#5c83a8', 'gable', 1.)); return s
def yard114(fine):
    """지점 114 왼쪽 석재 마당 가의 낮은 집과 창고. 참고 자료 방향에는 보이지 않아 바닥꼴과 지붕은 참고 자료(2026-12), 벽과 창, 높이는 어림"""
    s = Shell(fine); at(s, 2.6, 84., 5, lambda: shed(s, 3.4, 14., .9, 2.6, '#a5adb0', '#b8ccd6', 'flat')); at(s, -.8, 68.6, 8, lambda: shed(s, 4.6, 9., .6, 2.7, '#8fa3b0', '#5b8db5', 'mono', .4)); at(s, -5., 44., 5, lambda: villa(s, 7.4, 9.4, .1, 2.8, WALL[2], '#c4b9ae', 'flat')); at(s, -17.6, 41., -10, lambda: villa(s, 6.6, 6., -.9, 2.8, WALL[3], '#a5524a', 'gable', .9))
    at(s, -66., 84., 20, lambda: shed(s, 5., 14., -4.7, 3., '#9aa6ac', '#9fbdd2', 'mono', .5)); at(s, -71., 70., 20, lambda: shed(s, 5., 9., -4.7, 3., '#a5a39b', '#a9a49a', 'flat')); at(s, -86., 48., 25, lambda: shed(s, 6., 7.4, -5.2, 3., '#9aa6ac', '#4f86b8', 'gable', .9)); return s
def homes116(fine):
    """지점 116 왼쪽 길 옆의 짙은 지붕 집과 풀빛 옥상 집, 갈색 지붕 두 채, 큰 창고, 오른쪽 언덕 너머의 두 채. 참고 자료 방향에는 보이지 않아 바닥꼴과 지붕은 참고 자료(2026-12), 벽과 창, 높이는 어림"""
    s = Shell(fine); at(s, -6.2, -15.7, -4, lambda: villa(s, 6.8, 13., -.8, 3.1, WALL[1], '#33373b', 'gable', 1.5, 1, None, 1)); at(s, -2.6, -44., -6, lambda: villa(s, 8., 14.4, -1.8, 3.2, WALL[0], '#6f8a60', 'flat')); at(s, -45., 13., 0, lambda: villa(s, 14., 10., -3.8, 3.2, WALL[2], '#574842', 'ridge', 1.7)); at(s, -36., 0, 5, lambda: villa(s, 12.4, 14., -3.8, 3.2, WALL[0], '#54403a', 'gable', 1.8, 1, None, 1))
    at(s, -83., -34., 3, lambda: shed(s, 29., 13., -5.6, 4.4, '#8b8f91', '#3f4246', 'ridge', 1.4)); at(s, -80., -49., 3, lambda: shed(s, 16., 15., -5.6, 4.4, '#a5a7a4', '#c9cbc5', 'ridge', 1.3, 's')); at(s, 97., -7.5, -20, lambda: villa(s, 13., 13., 1., 3.2, WALL[3], '#7b7f83', 'hip', 2.1)); at(s, 100., -35., 30, lambda: villa(s, 13., 16., -3., 3.2, WALL[1], '#4a7fb5', 'gable', 1.6)); return s
def rows(F, L, y0, n, gap, w, c='#a9adac', g='#46545c', h=1.5):
    """층마다 고른 간격의 창. 멀리서만 보이므로 깊이 없이 판으로 붙인다"""
    m = max(1, round(L / gap))
    for i in range(m):
        for k in range(n): x, y = L * (i + .5) / m, y0 + 3.4 * k + 1.; F.rect(x - w / 2 - .08, x + w / 2 + .08, y - .08, y + h + .08, S, M(c), .02, flat=True); [F.rect(x + a, x + b, y, y + h, S, M(g), .04, flat=True) for a, b in ((-w / 2, -.04), (.04, w / 2))]
def school109(fine):
    """지점 109 남쪽 200m 의 학교. 길이 98m 의 풀빛 지붕 한 동과 현관, 앞의 풀빛 차양 줄. 바닥꼴과 지붕 색은 참고 자료(2026-12). 이층은 참고 자료의 그림자 길이를 옆 단층집과 견줘 정했고, 벽과 창은 어림. 참고 자료에는 흐려서 보이지 않는다"""
    s = Shell(fine); Y = -1.; G = '#4a705f'
    def a():
        f = block(s, -49., 49., -6., 6., Y - 4., Y + 7.4, S, P_('#c4bfb2'), G); [rows(f[k], 98., Y, 2, 4.2, 3.) for k in 'ns']; [s.box(p, q, S, P_('#5d8271'), step=5) for p, q in (((-49.4, Y + 7.3, 5.8), (49.4, Y + 8., 6.3)), ((-49.4, Y + 7.3, -6.3), (49.4, Y + 8., -5.8)), ((-49.4, Y + 7.3, -6.), (-48.9, Y + 8., 6.)), ((48.9, Y + 7.3, -6.), (49.4, Y + 8., 6.)))]
        g = block(s, 7., 17., 6., 13., Y - 4., Y + 7.6, S, P_('#b9b4a7'), '#5c6663'); rows(g['n'], 10., Y, 2, 5., 3.4)
        for x in (-31., -13., 28., 42.): s.box((x - 8., Y + 2.8, 17.), (x + 8., Y + 3., 19.6), S, M('#4f8a72'), step=4); [post(s, x + d, 18.3, Y - 3., Y + 2.8, .1, '#8d9296') for d in (-7., 0, 7.)]
    at(s, 54.6, -191.2, -16.6, a); at(s, 45.9, -205., -16.6, lambda: villa(s, 11., 12., Y, 3.4, WALL[3], '#d5d8d8', 'flat')); return s
SET = tuple((f.__name__, f, 4, .1) for f in (house105, farms105, long106, near106, row108, homes109, works110, works111, depot112, house112, town112, motel115, barns115, inns115, hanok117, dark117, farm107, yard114, homes116, school109))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
