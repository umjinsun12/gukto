"""남한강 83.4~120.3km 길가 건물 모형. public/models/namhangang-mid{1,2,3,4,5}-buildings.glb 와 src/sections/namhangang-houses-mid.json(바닥꼴과 터)을 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_mid.py -- public/models/namhangang-mid-buildings.glb 그다음 파일마다 node scripts/assets/pack_glb.mjs <파일>
자리와 꼴은 namhangang_mid_data.py, 채마다의 땅 높이는 namhangang_mid_heights.json(게임의 땅에서 잰 값). 상호, 전화번호, 글자는 넣지 않는다."""
import os, sys, math, random, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from buildings_hangang import B
from buildings_bukhangang import Shell, M, P_, block, peak, hip, ribs, rails, ridge, drum, disc
from buildings_bukhangang_mid import poly
import roofs as R
from buildings_saejae_mid import S, post, under, tunnel
from buildings_saejae_south import shed_roof
from mathutils import Vector as V, noise
from stones import _mesh, boulder, masonry, rock
import namhangang_mid_data as D
W = 'plank_old'; BASE = -1.6                                                    # 비탈에 앉은 채의 벽은 땅속까지 잇는다
WINC = ('#e4e4df', '#46545a')
def wins(f, sides_, w, l, y0, y1, gap=3.4, ww=1.6, fr=WINC[0], low=WINC[1], skip=()):
    for k in sides_:
        L = w if k in 'sn' else l; n = max(1, int((L - 1.2) / gap))
        for i in range(n):
            c = L * (i + .5) / n
            if (k, i) in skip: continue
            f[k].glaze(c - ww / 2, c + ww / 2, y0, y1, 2, [1], fr, low, deep=.05)
def panels(s, x0, x1, d0, d1, y0, y1):
    """지붕 위의 태양광판: 아래 끝 y0 위 끝 y1 로 기운 판"""
    s.quad([(x0, y0, d0), (x1, y0, d0), (x1, y1, d1), (x0, y1, d1)], (0, 1, -.3), S, M('#1f2a3c'), step=4)
    if s.fine: [s.bar((x0, y0 + (y1 - y0) * t + .02, d0 + (d1 - d0) * t), (x1, y0 + (y1 - y0) * t + .02, d0 + (d1 - d0) * t), .04, .03, S, M('#8f9aa6')) for t in (0, .5, 1)]; [s.bar((x0 + (x1 - x0) * i / 5, y0 + .02, d0), (x0 + (x1 - x0) * i / 5, y1 + .02, d1), .04, .03, S, M('#8f9aa6')) for i in range(6)]
def doors(F, a, b, h, c='#8b9399'): F.rect(a, b, 0, h, S, M(c), .03); F.s.fine and [F.slab(a, b, y, y + .03, .03, .05, S, M('#737b81')) for y in (h * .25, h * .5, h * .75)]
def walls(s, w, l, h, c, o):
    m = S if o.get('rib') else 'plaster'; f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, m, M(c) if m == S else P_(c))
    if o.get('rib'): [ribs(f[k], 0, q, .05, h, c) for k, q in (('s', w), ('n', w), ('w', l), ('e', l))]
    return f
def gable(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, o); rh = o.get('rh', min(2.4, w * .17)); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + rh, h, M(wall) if o.get('rib') else P_(wall), roof, roof, .35)
    if o.get('hole'):                                                           # 긴 축사: 끝벽의 뚫린 창, 옆벽의 긴 창 줄
        for k in 'sn': f[k].rect(w * .3, w * .3 + 1.1, 1.3, 2.1, S, M('#2b2d2c'), .03); f[k].rect(w * .62, w * .62 + 1.6, 0, 2.1, S, M('#c9ced0'), .03)
        wins(f, 'we', w, l, 1.2, 2., 5., 2.2, '#cfd2cf', '#39403f')
    elif o.get('shed'):                                                        # 앞이 트인 헛간: 어두운 안쪽, 나무 기둥, 앞으로 나온 낮은 차양
        F = f['e']; F.rect(.5, l - .5, 0, h - .3, S, M('#231f1b'), .03); n = round(l / 2.6); [post(s, w / 2 + .1, -l / 2 + .5 + (l - 1) * i / n, BASE, h - .1, .14, '#5a4a3a') for i in range(n + 1)]; shed_roof(s, w / 2 - .1, w / 2 + 1.7, -l / 2, l / 2 - 2., h - .15, h - .6, roof); [post(s, w / 2 + 1.5, -l / 2 + .3 + (l - 2.6) * i / 3, BASE, h - .55, .1, '#6a5a48') for i in range(4)]
    elif o.get('rib'):
        if o.get('win', 1): wins(f, 'we', w, l, h * .45, h * .45 + .9, 5.2, 1.5)
        n = o.get('door', 1); [doors(f[k], w * (i + .5) / n - min(2., w * .3), w * (i + .5) / n + min(2., w * .3), min(h - .3, 3.6)) for k in 'sn' for i in range(n)]
        if o.get('open'): f['e'].rect(l * .12, l * .88, 0, h * .78, S, M('#23282b'), .03)
    elif o.get('win', 1):
        y = .9; wins(f, 'wesn', w, l, y, min(h - .35, y + (1.5 if not o.get('school') else 1.7)), 3.2 if not o.get('school') else 2.6, 1.7, '#3f8a66' if o.get('school') else WINC[0]); f['e'].rect(l * .5 - .5, l * .5 + .5, 0, 2.1, S, M('#6d6158'), .06)
    if o.get('solar'): g = rh / (w / 2); x0, x1 = .35, w / 2 - .5; s.quad([(x, h + rh - g * x + .12, d) for x, d in ((x0, -l * .3), (x1, -l * .3), (x1, l * .25), (x0, l * .25))], (g, 1, 0), S, M('#1f2a3c'), step=4); s.fine and [s.bar((x0, h + rh - g * x0 + .15, d), (x1, h + rh - g * x1 + .15, d), .05, .03, S, M('#8f9aa6')) for d in [-l * .3 + l * .55 * i / 6 for i in range(7)]]
def hipped(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, o); rh = o.get('rh', min(w, l) * .2); hip(s, -w / 2, w / 2, -l / 2, l / 2, h, rh, roof, .6, .9)
    if o.get('trim'):                                                           # 귀마루의 주황 기와
        k = min(w, l) / 2 + .6; X, Z = w / 2 + .6, l / 2 + .6; [s.bar((sx * X, h + .05, sz * Z), (sx * (X - k * .9), h + rh + .05, sz * (Z - k * .9)), .28, .2, S, M(o['trim'])) for sx in (-1, 1) for sz in (-1, 1)]; s.bar((0, h + rh + .08, -Z + k * .9), (0, h + rh + .08, Z - k * .9), .3, .22, S, M(o['trim']))
    [wins(f, 'wesn', w, l, y, y + 1.4, 3.4, 1.8) for y in ((.9,) if h < 4 else (.8, h - 2.1))]; f['s'].rect(w * .5 - .5, w * .5 + .5, 0, 2.1, S, M('#5f564e'), .06)
    if o.get('solar'): panels(s, -w * .26, w * .26, -l * .2, l * .16, h + rh * .8, h + rh + .75); [post(s, x, d, h + rh * .5, y, .08, '#777d80') for x in (-w * .24, w * .24) for d, y in ((-l * .18, h + rh * .8), (l * .14, h + rh + .6))]
    if o.get('rail'): s.box((-w / 2 - 2.6, BASE, -l / 2 + 1), (-w / 2, 3., l / 2 - 2), 'plaster', P_('#d5cdba'), step=4); rails(s, [(-w / 2, -l / 2 + 1), (-w / 2 - 2.6, -l / 2 + 1), (-w / 2 - 2.6, l / 2 - 2), (-w / 2, l / 2 - 2)], 3., .95, '#e8e6df', gap=.3, k=.05)
def giwa(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, o); R.giwa(s, -w / 2, w / 2, -l / 2, l / 2, h, min(w, l) * .3, roof, o=.8, lift=.12, near='sw' if s.fine else ''); wins(f, 'wesn', w, l, .7, 2., 3., 1.7, '#8a6a4f', '#4a4f4c'); [post(s, x, -l / 2 - .02, 0, h, .16, '#6d4d38') for x in (-w / 2 + .1, w / 2 - .1)]
def flat(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, o); t = o.get('trim', wall); block(s, -w / 2, w / 2, -l / 2, l / 2, h - .3, h - .28, S, M(wall), roof)
    for a, b, c, d in ((-w / 2 - .06, w / 2 + .06, -l / 2 - .06, -l / 2 + .16), (-w / 2 - .06, w / 2 + .06, l / 2 - .16, l / 2 + .06), (-w / 2 - .06, -w / 2 + .16, -l / 2, l / 2), (w / 2 - .16, w / 2 + .06, -l / 2, l / 2)): s.box((a, h - .35, c), (b, h + .12, d), 'plaster', P_(t), step=5)
    if o.get('strip'): [wins(f, 'wesn', w, l, y, y + 1.3, 3.5, 2.4, '#cfd3d2', '#3f4a4d') for y in ([1.2] if o['strip'] == 1 else [1., h / 2 + .8])]
    elif o.get('win', 1): wins(f, 'wesn', w, l, .9, min(h - .5, 2.4), 3.6, 1.8)
    if o.get('rail'): rails(s, [(-w / 2 + .1, -l / 2 + .1), (w / 2 - .1, -l / 2 + .1), (w / 2 - .1, l / 2 - .1), (-w / 2 + .1, l / 2 - .1)], h, .9, '#d9dbd8', gap=.3, k=.04)
def lean(s, w, l, az, h, wall, roof, o):
    if o.get('canopy'): [post(s, x, d, BASE, h, .12, '#cfd2d0') for x in (-w / 2 + .15, w / 2 - .15) for d in [-l / 2 + .2 + (l - .4) * i / max(1, round(l / 3.5)) for i in range(max(1, round(l / 3.5)) + 1)]]
    else: f = walls(s, w, l, h, wall, o); o.get('clap') and s.fine and [f[k].slab(0, q, y, y + .02, 0, .012, S, M('#cfcec7')) for k, q in (('s', w), ('w', l), ('e', l)) for y in [.22 * i for i in range(1, 13)]]; o.get('win', 1) and wins(f, 'we', w, l, 1., 2., 3.4, 1.4)
    shed_roof(s, -w / 2 - .3, w / 2 + .3, -l / 2 - .3, l / 2 + .3, h, h + min(.9, w * .12), roof)
def tun(s, w, l, az, h, wall, roof, o): tunnel(s, -w / 2, w / 2, -l / 2, l / 2, 0, h * .35, h, roof, wall); s.box((-w * .2, 0, -l / 2 - .03), (w * .2, 2.1, -l / 2), S, M('#8d9494'))
def box(s, w, l, az, h, wall, roof, o):
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE + .8, h, S, M(wall)); [ribs(f[k], 0, q, 0, h, wall) for k, q in (('s', w), ('n', w), ('w', l), ('e', l))]; s.box((-w / 2 - .05, h, -l / 2 - .05), (w / 2 + .05, h + .12, l / 2 + .05), S, M(roof), step=4); o.get('win', 1) and wins(f, 'we', w, l, 1., 1.9, 3., 1.3)

# ---- 한 채뿐인 꼴 --------------------------------------------------------
def cote988(s, w, l, az, h, wall, roof, o):
    """99.0km 길 쪽(서쪽)이 트인 헛간(2026-10 참고 자료): 콘크리트 옆벽과 뒷벽, 앞 처마의 하늘색과 흰 골판 띠, 뒤로 낮아지는 하늘색 지붕"""
    x, d, c = w / 2, l / 2, P_(wall)
    for a, b, p, q in ((-x, x, -d, -d + .18), (-x, x, d - .18, d), (x - .18, x, -d + .18, d - .18)): s.box((a, BASE, p), (b, h - .5, q), 'concrete', c, step=3)
    s.box((-x, BASE, -d), (x, .06, d), 'concrete', P_('#8a867c'), step=3); s.box((-x + .3, h - .62, -d + .1), (x - .1, h - .5, d - .1), S, M('#34383a'))
    for i, k in enumerate(('#e3e8e8', '#6fa3bd', '#e3e8e8', '#6fa3bd', '#e3e8e8', '#6fa3bd')): s.box((-x - .12, h - 1. + i * .17, -d - .1), (-x - .06, h - .83 + i * .17, d + .1), S, M(k))
    for q in (-d - .1, d + .06): s.box((-x - .06, h - .55, q), (x, h - .3, q + .04), S, M('#c9d3d5'))
    post(s, -x + .1, 0, 0, h - .5, .12, '#7d8a88'); shed_roof(s, -x - .15, x + .25, -d - .15, d + .15, h + .08, h - .42, roof)
def silver(s, w, l, az, h, wall, roof, o):
    """83.45km 은회색 골판 이층 창고. 서쪽(강 쪽) 끝벽에 위층 창 셋, 아래층 창과 큰 문, 문 위의 차양"""
    f = walls(s, w, l, h, wall, dict(rib=1)); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + 1.9, h, M(wall), roof, '#c4ccca', .3); n = f['n']
    for F in (f['n'], f['s']): [F.glaze(a, a + 1.6, 4.2, 5.2, 2, [1], '#e4e6e4', '#3f4a4e') for a in (2.2, 5.3, 8.6)]; F.rect(2.4, 6.6, 0, 3., S, M('#8f9699'), .04); F.glaze(8.6, 10.2, 1., 2., 2, [1], '#e4e6e4', '#3f4a4e'); F.slab(1.8, 7.2, 3.1, 3.25, 0, 1.3, S, M('#c3cbca'))
    for k in 'we': wins(f, k, w, l, 1.1, 2., 5., 1.8); wins(f, k, w, l, 4.2, 5.1, 5., 1.8)
def block3(s, w, l, az, h, wall, roof, o):
    """세 층 벽돌빛 다세대. 층마다 띠와 난간, 옥상의 계단실"""
    f = walls(s, w, l, h, wall, {}); block(s, -w / 2, w / 2, -l / 2, l / 2, h - .3, h - .28, S, M(wall), roof)
    for i in range(3): y = i * 3.1; wins(f, 'wesn', w, l, y + .9, y + 2.4, 3.8, 2.2, '#dcdcd8', '#46525a'); [f[k].slab(0, q, y + 2.9, y + 3.12, 0, .12, 'plaster', P_('#8f8b82')) for k, q in (('s', w), ('n', w), ('w', l), ('e', l))]
    for a, b, c, d in ((-w / 2, w / 2, -l / 2, -l / 2 + .18), (-w / 2, w / 2, l / 2 - .18, l / 2), (-w / 2, -w / 2 + .18, -l / 2, l / 2), (w / 2 - .18, w / 2, -l / 2, l / 2)): s.box((a, h - .3, c), (b, h + .9, d), 'plaster', P_(wall), step=5)
    s.box((-2.4, h - .3, -.5), (2., h + 2.7, 4.2), 'plaster', P_('#a8a499'), step=4); s.box((-2.7, h + 2.7, -.8), (2.3, h + 2.9, 4.5), 'plaster', P_('#8f8f8a'), step=4)
def redrim(s, w, l, az, h, wall, roof, o): flat(s, w, l, az, h, wall, roof, dict(trim='#a34a42', strip=1))
def junk(s, w, l, az, h, wall, roof, o):
    r = random.Random(o.get('seed', 1)); n = o['n'] if s.fine else o['n'] // 2; C = ('#c9ccca', '#a3a6a4', '#8d908e') if o.get('grey') else ('#3f6fa8', '#4b80b8', '#dfe3e4') if o.get('blue') else ('#8f867a', '#6e6a63', '#b5b2aa', '#5f7f98', '#9a7a58', '#d5d7d4', '#77706a')
    for i in range(n):
        x, d = r.uniform(-w / 2, w / 2), r.uniform(-l / 2, l / 2); k = i % 4; a, b, q = (r.uniform(.3, .8), r.uniform(1., 2.2), r.uniform(.2, .6)) if k == 0 else (r.uniform(.4, .9), r.uniform(.5, 1.1), r.uniform(.4, 1.) * h) if k < 3 else (.12, r.uniform(1.6, 2.8), .24); c = M(r.choice(C)) if k else (.55, .42, .34)
        if o.get('blue'): drum(s, x, d, .32, -.1, .9, S, c, 8); disc(s, x, d, .32, .9, c, 8); continue
        s.box((x - a, -.3, d - b), (x + a, q, d + b), W if not k and not o.get('grey') else S, c, step=5)
        if k == 0: [s.box((x - a, q + .12 * j, d - b + .1 * j), (x + a * .8, q + .12 * j + .1, d + b), W if not o.get('grey') else S, c, step=5) for j in range(1, 3)]
def glasshouse(s, w, l, az, h, wall, roof, o):
    """85.02km 오른쪽 길가의 이층 유리 건물: 주황 쇠틀, 초록 옥상과 난간, 아래층의 콘크리트 기둥"""
    O = '#d07a35'; f = block(s, -w / 2 + .5, w / 2 - .5, -l / 2 + .5, l / 2 - .5, BASE, 3., S, M('#4b5254')); [f[k].glaze(.4, q - .4, .2, 2.7, round(q / 1.8), [1], '#6d7072', '#33403f') for k, q in (('s', w - 1), ('n', w - 1), ('w', l - 1), ('e', l - 1))]
    [post(s, x, d, BASE, 3., .4, '#c4c1b6') for x in (-w / 2 + .3, w / 2 - .3) for d in (-l / 2 + .3, -l / 6, l / 6, l / 2 - .3)]; s.box((-w / 2, 3., -l / 2), (w / 2, 3.35, l / 2), 'plaster', P_('#cdc9bd'), step=4)
    f = block(s, -w / 2 + .1, w / 2 - .1, -l / 2 + .1, l / 2 - .1, 3.35, h, S, M('#7d8f92'))
    for k, q in (('s', w - .2), ('n', w - .2), ('w', l - .2), ('e', l - .2)): n = round(q / 1.9); f[k].glaze(0, q, 3.4, h - .15, n, [2, 1], O, '#6f8c90', '#8fb0b2', deep=.05); [f[k].slab(q * i / n - .07, q * i / n + .07, 3.35, h, .02, .12, S, M(O)) for i in range(n + 1)]; f[k].slab(0, q, 4.4, 4.5, .02, .1, S, M(O))
    s.box((-w / 2 - .3, h, -l / 2 - .3), (w / 2 + .3, h + .25, l / 2 + .3), S, M(O), step=4); s.quad([(-w / 2, h + .27, -l / 2), (w / 2, h + .27, -l / 2), (w / 2, h + .27, l / 2), (-w / 2, h + .27, l / 2)], (0, 1, 0), S, M('#3fae8c'), step=4); rails(s, [(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2), (-w / 2, -l / 2)], h + .27, 1., '#e3e1da', gap=.4, k=.05)
    s.box((-w / 2 - 2.6, BASE, l / 2 - 3.2), (-w / 2, 3.3, l / 2 - .4), W, (.62, .42, .32), step=3); rails(s, [(-w / 2, l / 2 - 3.2), (-w / 2 - 2.6, l / 2 - 3.2), (-w / 2 - 2.6, l / 2 - .4)], 3.3, .95, '#7a5238', gap=.25, k=.05)
def pavilion(s, w, l, az, h, wall, roof, o):
    s.box((-w / 2, -.8, -l / 2), (w / 2, .45, l / 2), W, (.7, .5, .38), step=3); [post(s, x, d, .3, h, .18, wall) for x in (-w / 2 + .2, w / 2 - .2) for d in (-l / 2 + .2, l / 2 - .2)]; rails(s, [(-w / 2 + .2, -l / 2 + .2), (w / 2 - .2, -l / 2 + .2), (w / 2 - .2, l / 2 - .2), (-w / 2 + .2, l / 2 - .2)], .45, .5, wall, gap=.3, k=.05); hip(s, -w / 2, w / 2, -l / 2, l / 2, h, 1.5, roof, .7, 1.)
def octagon(s, w, l, az, h, wall, roof, o):
    r = w / 2; P = lambda k, i: (k * math.cos(math.tau * (i + .5) / 8), k * math.sin(math.tau * (i + .5) / 8)); y = .75
    for i in range(8):
        a, b = P(r, i), P(r, i + 1); n = ((a[0] + b[0]), .0, (a[1] + b[1])); s.quad([(a[0], -1., a[1]), (b[0], -1., b[1]), (b[0], y, b[1]), (a[0], y, a[1])], n, W, (.6, .42, .33), step=3); s.quad([(0, y, 0), (a[0], y, a[1]), (b[0], y, b[1]), (0, y, 0)], (0, 1, 0), W, (.7, .5, .38), flat=True); p = P(r - .15, i); post(s, p[0], p[1], y, y + h, .18, wall)
        c, d = P(r + .8, i), P(r + .8, i + 1); s.quad([(c[0], y + h - .1, c[1]), (d[0], y + h - .1, d[1]), (0, y + h + 1.7, 0), (0, y + h + 1.7, 0)], (n[0], 4, n[2]), 'rib', R.tone(roof, 'giwa'), step=3); s.quad([(c[0], y + h - .14, c[1]), (d[0], y + h - .14, d[1]), (0, y + h + .3, 0), (0, y + h + .3, 0)], (0, -1, 0), S, M('#4a382c'), flat=True); s.bar((c[0], y + h - .1, c[1]), (0, y + h + 1.72, 0), .16, .14, S, M('#5f605d'))
        if i != 6: q, e = P(r - .15, i), P(r - .15, i + 1); [s.bar((q[0], y + t, q[1]), (e[0], y + t, e[1]), .07, .07, W, (.5, .34, .26)) for t in (.3, .8)]
    s.box((-.7, -.6, -r - 1.2), (.7, y * .5, -r + .4), W, (.6, .42, .33))
def loghut(s, w, l, az, h, wall, roof, o):
    """105.8km 쉼터의 주황 통나무집. 한쪽으로 기운 검은 지붕"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, -.6, h, S, M('#8a5529'))
    for i in range(12 if s.fine else 6): q = .11 if s.fine else .22; y = q + i * 2 * q; [s.bar(a, b, .2, 2 * q - .015, W, (1.35, .7, .32)) for a, b in (((-w / 2 - .25, y, -l / 2), (w / 2 + .25, y, -l / 2)), ((-w / 2 - .25, y, l / 2), (w / 2 + .25, y, l / 2)), ((-w / 2, y, -l / 2 - .25), (-w / 2, y, l / 2 + .25)), ((w / 2, y, -l / 2 - .25), (w / 2, y, l / 2 + .25)))]
    s.box((-.55, 0, -l / 2 - .16), (.45, 2., -l / 2 - .1), W, (.5, .3, .2)); X = -w / 2 - .13; [s.box((X - .05, y0, a), (X, y1, b), S, M(c)) for a, b, y0, y1, c in ((-1.9, -.4, 1., 2., '#eceeec'), (.5, 1.45, 0, 2.05, '#3a3f42'))]; s.box((X - .06, 1.08, -1.82), (X - .04, 1.92, -1.19), S, M('#4b5a5c')); s.box((X - .06, 1.08, -1.11), (X - .04, 1.92, -.48), S, M('#4b5a5c')); shed_roof(s, -w / 2 - .6, w / 2 + .6, -l / 2 - .7, l / 2 + .6, h + .05, h + .75, roof, rib=False); s.box((-w / 2 - .6, h - .06, -l / 2 - .7), (-w / 2 - .5, h + .1, l / 2 + .6), W, (.5, .33, .24))
def slats(s, w, l, az, h, wall, roof, o):
    """길가 마당의 가는 은빛 쇠 난간: 가로대 셋"""
    n = max(1, round(l / 1.9)); [post(s, 0, -l / 2 + l * i / n, BASE, h, .045, wall) for i in range(n + 1)]; [s.bar((0, h * v, -l / 2), (0, h * v, l / 2), .035, .035, S, M(wall)) for v in (.36, .68, .98)]
def menhir(s, w, l, az, h, wall, roof, o): boulder(s, 0, 0, -.4, 2.1, .8, h + .4, wall, 5, 0., 60, 30)
def stone(s, w, l, az, h, wall, roof, o): boulder(s, 0, 0, -.3, l, w, h + .3, wall, o['seed'], math.pi / 2, *((44, 24) if o.get('big') else (22, 12)))
def net(s, w, l, az, h, wall, roof, o):
    """과수원 둘레의 파란 그물"""
    n = 4; [post(s, 0, -l / 2 + l * i / n, BASE, h + .1, .06, '#8d9290') for i in range(n + 1)]
    for i in range(n): a, b = -l / 2 + l * i / n, -l / 2 + l * (i + 1) / n; s.quad([(0, BASE, a), (0, BASE, b), (0, h - .12 * (i % 2), b), (0, h - .1, a)], (-1, 0, 0), S, M(wall), flat=True); s.quad([(.02, BASE, a), (.02, BASE, b), (.02, h - .12 * (i % 2), b), (.02, h - .1, a)], (1, 0, 0), S, M(wall), flat=True)
def bwall(s, w, l, az, h, wall, roof, o):
    """마당 끝의 자연석 축대. 길 쪽(-x)을 본다"""
    masonry(s, lambda u, v, k: (-9.9 + .3 * v - k, v - 1.15, -22 + u), 27, lambda u: 1.2 + .14 * math.sin(u * .9), ('#8f918e', '#a3a29b', '#7f8280', '#b0ada3'), 9, .8, bulge=.2)
def pane(F, a, b, y0, y1, c='#eef0ee', g='#4a575d', z=.075):
    """벽에 두른 판 앞으로 나온 두 짝 창"""
    F.rect(a, b, y0, y1, 'glass', M(g), z, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], flat=True); [F.slab(x - .04, x + .04, y0, y1, .04, z + .05, S, M(c)) for x in (a, (a + b) / 2, b)]; [F.slab(a, b, y - .04, y + .04, .04, z + .05, S, M(c)) for y in (y0, y1)]
def terrace(s, w, l, az, h, wall, roof, o):
    """92.6km 오른쪽의 이층집: 아래층은 회색 판과 붉은 띠를 번갈아 두르고, 그 위의 옥상 마당에 흰 난간, 안쪽에 초록 판벽의 위층. 글자는 넣지 않는다"""
    RB, WN = '#74302c', '#eef0ee'; f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, 'plaster', P_('#c9cac5'), roof)
    for k, q in (('s', w), ('n', w), ('w', l), ('e', l)):
        F = f[k]; F.slab(0, q, .95, 1.95, 0, .03, S, M(RB)); F.slab(0, q, 1.95, 3., 0, .04, S, M(wall)); F.slab(-.05, .3, 0, 3., 0, .07, S, M(RB)); F.slab(q - .3, q + .05, 0, 3., 0, .07, S, M(RB)); s.fine and [F.slab(0, q, y, y + .025, .04, .05, S, M('#a9acab')) for y in (2.3, 2.65)]
    X, Z = w / 2 + .45, l / 2 + .45; s.box((-X, h - .4, -Z), (X, h, Z), S, M('#5b2723'), step=4); s.quad([(-X + .05, h + .01, -Z + .05), (X - .05, h + .01, -Z + .05), (X - .05, h + .01, Z - .05), (-X + .05, h + .01, Z - .05)], (0, 1, 0), 'concrete', P_('#a9aba6'), step=3)
    for a, b, y0, y1 in ((1.2, 2.3, 1.9, 2.6), (3.2, 4.7, .75, 1.75), (6.7, 8.5, .75, 1.95), (10.4, 12.3, .75, 1.95)): pane(f['w'], a, b, y0, y1)
    for a, b, y0, y1 in ((1.4, 2.9, .75, 1.95), (8.6, 10.2, .8, 1.95)): pane(f['s'], a, b, y0, y1)
    f['s'].rect(5.2, 6.4, 0, 2.15, S, M('#8b9399'), .07); s.box((-1.3, 2.2, -l / 2 - 1.1), (1., 2.28, -l / 2), S, M('#c9d0d2')); [pane(f[k], q * v - .8, q * v + .8, .85, 1.95) for k, q in (('n', w), ('e', l)) for v in (.25, .6)]
    C = '#e2e5e2'; Q = [(-X + .1, -Z + .1), (X - .1, -Z + .1), (X - .1, Z - .1), (-X + .1, Z - .1), (-X + .1, -Z + .1)]; rails(s, Q, h, .95, C, gap=.24, k=.05); s.fine and [s.bar((a, h + .5, b), (c, h + .5, d), .06, .06, S, M(C)) for (a, b), (c, d) in zip(Q, Q[1:])]
    a, b, c, d = -w / 2 + 3.2, w / 2 - .1, -l / 2 + .15, l / 2 - 1.6; GR = '#7fa78c'; g = block(s, a, b, c, d, h, h + 2.35, S, M(GR)); [ribs(g[k], 0, q, .05, 2.3, GR) for k, q in (('s', b - a), ('n', b - a), ('w', d - c), ('e', d - c))]
    for k, q in (('w', d - c), ('s', b - a)):
        for t in (.3, .68): pane(g[k], q * t - .7, q * t + .7, h + .95, h + 1.95)
    g['w'].rect(.7, 1.6, h, h + 2., S, M('#5d7f69'), .05); peak(s, a, (a + b) / 2, b, c, d, h + 2.35, h + 3.4, h + 2.35, M(GR), roof, '#aebfbd', .3)
    n = 14 if s.fine else 5; x0, x1, y0 = 3.2, -2.2, 0.; [s.box((x0 + (x1 - x0) * i / n - .16, h * i / n + .1, l / 2 + .5), (x0 + (x1 - x0) * i / n + .16, h * i / n + .16, l / 2 + 1.4), S, M('#3a3d3e')) for i in range(1, n + 1)]      # 뒤쪽 끝벽의 쇠 층계
    for e in (.5, 1.4): s.bar((x0, 0, l / 2 + e), (x1, h, l / 2 + e), .06, .2, S, M('#33373a')); s.bar((x0, 1., l / 2 + e), (x1, h + 1., l / 2 + e), .05, .05, S, M('#33373a'))
def ribbon(s, P, h, c, cap=None, t=.25, y=lambda e, n: 0.):
    for (a, b), (e, g) in zip(P, P[1:]):
        L = math.dist((a, b), (e, g)); m = max(1, round(L / 4))
        for i in range(m): p, q = i / m, (i + 1) / m; A, C = (a + (e - a) * p, b + (g - b) * p), (a + (e - a) * q, b + (g - b) * q); u, v = y(*A), y(*C); s.bar((A[0], (h + u) / 2 - .5 + u / 2, A[1]), (C[0], (h + v) / 2 - .5 + v / 2, C[1]), t, h + 1., 'plaster', P_(c)); cap and s.bar((A[0], h + u + .06, A[1]), (C[0], h + v + .06, C[1]), t + .3, .14, 'plaster', P_(cap))
def curb(s, w, l, az, h, wall, roof, o): ribbon(s, [(-20.5, 17.8), (-3., 30.6)], h, wall, None, .3)
def white3(s, w, l, az, h, wall, roof, o):
    """96.2km 왼쪽의 삼층 건물: 회색 돌판 아래층, 그 위로 떠 있는 흰 가로 판의 위층과 가는 가로 창. 동쪽 끝은 기둥만 있는 빈 자리"""
    k = 3.2; f = block(s, -w / 2 + .3, w / 2 - .3, -l / 2 + .3, l / 2 - 3.6, BASE, k, 'concrete', P_('#b3b2ad')); [post(s, x, l / 2 - .6, BASE, k, .5, '#7f807d') for x in (-w / 2 + .6, w / 2 - .6)]
    g = block(s, -w / 2, w / 2, -l / 2, l / 2, k, h, 'plaster', P_(wall), roof); s.quad([(-w / 2, k, -l / 2), (w / 2, k, -l / 2), (w / 2, k, l / 2), (-w / 2, k, l / 2)], (0, -1, 0), 'concrete', P_('#8e8d88'), step=4)
    if s.fine: [g[q].slab(0, L, y, y + .02, 0, .012, S, M('#c4c6c4')) for q, L in (('s', w), ('n', w), ('w', l), ('e', l)) for y in [k + .33 * i for i in range(1, 20)]]; [f[q].slab(0, L, y, y + .02, 0, .012, S, M('#91908b')) for q, L in (('s', w - .6), ('w', l - 3.9), ('e', l - 3.9)) for y in (.8, 1.6, 2.4)]
    for y in (4.6, 7.6): pane(g['e'], l - 4.6, l - 1.2, y, y + .35, '#3c4143')
    pane(g['s'], w - 3., w - 1.9, 6.9, 8.1); pane(f['s'], w - 3.4, w - 1.8, .9, 2.2, '#4d5a50', '#4f7f6b'); pane(g['w'], 2.4, 3.6, 7., 8.2); pane(g['w'], 7., 8.2, 4.3, 5.5)
    for i in range(2): s.box((w / 2 - .3, .1 + 1.3 * i, .2), (w / 2 + .15, 1.2 + 1.3 * i, 1.3), S, M('#cfd1cf'))
def tower3(s, w, l, az, h, wall, roof, o):
    f = walls(s, w, l, h, wall, {}); peak(s, -w / 2, 0, w / 2, -l / 2, l / 2, h, h + 1.3, h, P_(wall), roof, '#6b3a2c', .35); [wins(f, 'wesn', w, l, y, y + 1.3, 3.6, 1.5) for y in (3.4, 5.9)]
def gate331(s, w, l, az, h, wall, roof, o):
    for x in (-w / 2, w / 2): s.box((x - .35, -.6, -.35), (x + .35, 1.75, .35), 'redbrick', (.56, .5, .44), step=3); s.box((x - .42, 1.75, -.42), (x + .42, 1.87, .42), 'plaster', P_('#c9c5ba'))
    s.box((-w / 2 + .35, .1, -.05), (w / 2 - .35, 1.6, .05), W, (.62, .42, .32), step=5); [s.box((-w / 2 + .35, y, -.09), (w / 2 - .35, y + .08, .09), S, M('#4b3527'), step=6) for y in (.1, .82, 1.55)]
def mesh(s, w, l, az, h, wall, roof, o):
    for P in ([(-16.5, -5.5), (-7.6, -20.8)], [(-1.2, -26), (3, -28.4), (15, -16.5)]):
        for (a, b), (e, g) in zip(P, P[1:]):
            L = math.dist((a, b), (e, g)); n = round(L / 2); [post(s, a + (e - a) * i / n, b + (g - b) * i / n, BASE, h + .1, .07, wall) for i in range(n + 1)]; [s.bar((a, y, b), (e, y, g), .025, .03, S, M(wall)) for y in ([.15 * i for i in range(1, 11)] if s.fine else (.4, 1., 1.5))]; s.fine and [s.box((a + (e - a) * i / (n * 8) - .01, .1, b + (g - b) * i / (n * 8) - .01), (a + (e - a) * i / (n * 8) + .01, h, b + (g - b) * i / (n * 8) + .01), S, M(wall), skip='tb', flat=True) for i in range(n * 8)]
def pergola(s, w, l, az, h, wall, roof, o): [post(s, x, d, -.6, h, .12, wall) for x in (-w / 2, w / 2) for d in (-l / 2, l / 2)]; [s.box((-w / 2 - .2, h, d - .05), (w / 2 + .2, h + .14, d + .05), S, M(wall)) for d in [-l / 2 + l * i / 6 for i in range(7)]]; [s.box((x - .06, h - .16, -l / 2), (x + .06, h, l / 2), S, M(wall)) for x in (-w / 2, w / 2)]
def temple(s, w, l, az, h, wall, roof, o):
    """98.71km 오른쪽의 절집 같은 이층집: 노란 벽, 붉은 기둥, 단청 처마, 검은 기와와 태양광판, 붉은 난간의 툇마루"""
    Y, RD = P_('#e0b64a'), '#a8322c'; f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, 3., 'plaster', P_('#e4dcc8')); wins(f, 'wesn', w, l, .8, 2.3, 3., 1.7, '#7a5a40', '#4b5450'); hip(s, -w / 2 - .6, w / 2 + .6, -l / 2 - .6, l / 2 + .6, 2.9, 1., '#34383a', .7, .3)
    a, b = w / 2 - .9, l / 2 - .9; g = block(s, -a, a, -b, b, 3., h, 'plaster', Y); s.box((-a - 1., 3.25, -b - 1.), (a + 1., 3.42, b + 1.), W, (.6, .3, .25), step=4); rails(s, [(-a - .9, -b - .9), (a + .9, -b - .9), (a + .9, b + .9), (-a - .9, b + .9), (-a - .9, -b - .9)], 3.42, .75, RD, gap=.3, k=.06)
    for k, q in (('s', 2 * a), ('n', 2 * a), ('w', 2 * b), ('e', 2 * b)):
        n = round(q / 2.6); F = g[k]; [F.slab(q * i / n - .13, q * i / n + .13, 3.4, h - .5, 0, .14, S, M(RD)) for i in range(n + 1)]; F.slab(0, q, 3.4, 3.75, 0, .08, S, M(RD)); F.slab(0, q, h - .95, h - .7, 0, .16, S, M('#2f7f78')); F.slab(0, q, h - .7, h - .45, 0, .2, S, M('#c9892f')); F.slab(0, q, h - .45, h - .2, 0, .24, S, M('#3a5f9c')); s.fine and [F.slab(q * (i + .5) / (n * 6) - .07, q * (i + .5) / (n * 6) + .07, h - .7, h - .45, .2, .23, S, M(('#b23a30', '#2f8a72', '#e6d9b0')[i % 3])) for i in range(n * 6)]
        [F.glaze(q * (i + .5) / n - .6, q * (i + .5) / n + .6, 4.1, 5.0, 2, [1], '#8a4a34', '#3f4a4c') for i in range(n)]
    R.giwa(s, -a, a, -b, b, h - .1, 1.9, '#33373a', o=1.3, lift=.22, near='sew' if s.fine else ''); s.quad([(a * .3, h + 1.55, -b + .8), (a + .7, h + .55, -b + .8), (a + .7, h + .55, b - .8), (a * .3, h + 1.55, b - .8)], (.7, 1, 0), S, M('#1f2a3c'), step=4)
def busstop(s, w, l, az, h, wall, roof, o):
    """회색 틀에 초록 유리, 지붕 테두리에 노란 띠를 두른 정류장"""
    K = '#6f7578'; [post(s, x, d, -.4, h, .1, K) for x in (-w / 2, w / 2) for d in (-l / 2, 0, l / 2)]; [s.quad(P, n, 'glass', tuple(M('#3f8f74')), flat=True) for P, n in (([(-w / 2, .15, -l / 2), (-w / 2, .15, l / 2), (-w / 2, 2.2, l / 2), (-w / 2, 2.2, -l / 2)], (-1, 0, 0)), ([(-w / 2 + .02, .15, -l / 2), (-w / 2 + .02, .15, l / 2), (-w / 2 + .02, 2.2, l / 2), (-w / 2 + .02, 2.2, -l / 2)], (1, 0, 0)))]
    for d, n in ((-l / 2, -1), (l / 2, 1)): [s.quad([(-w / 2, .15, d + e * .01), (w / 2, .15, d + e * .01), (w / 2, 2.2, d + e * .01), (-w / 2, 2.2, d + e * .01)], (0, 0, e), 'glass', tuple(M('#3f8f74')), flat=True) for e in (-1, 1)]
    s.box((-w / 2 - .3, h, -l / 2 - .3), (w / 2 + .4, h + .32, l / 2 + .3), S, M('#dadcd9'), step=4); s.box((-w / 2 - .32, h + .18, -l / 2 - .32), (w / 2 + .42, h + .25, l / 2 + .32), S, M('#e5b62f'), step=4); s.box((-w / 2 + .15, .4, -l / 2 + .4), (-w / 2 + .6, .47, l / 2 - .4), W, (.8, .56, .4)); s.box((-w / 2 - .4, -.2, -l / 2 - .4), (w / 2 + .5, .06, l / 2 + .4), 'concrete', P_('#b5b3ab'), step=3)
def shell(s, w, l, az, h, wall, roof, o):
    """짓다 멈춘 콘크리트 뼈대: 슬래브 셋과 벽, 빈 창 자리"""
    C = P_('#8b8c89'); r = random.Random(o.get('seed', 1)); f = block(s, -w / 2 + .3, w / 2 - .3, -l / 2 + .3, l / 2 - .3, BASE, h - .4, 'concrete', C)
    for y in (2.8, 5.6, h - .4): s.box((-w / 2, y, -l / 2), (w / 2, y + .25, l / 2), 'concrete', P_('#a2a29d'), step=4)
    for k, q in (('s', w - .6), ('n', w - .6), ('w', l - .6), ('e', l - .6)):
        for i in range(3):
            n = max(1, round(q / 3.4))
            for j in range(n): c = q * (j + .5) / n; ww = r.choice((.7, 1., 1.2)); f[k].rect(c - ww, c + ww, i * 2.8 + (.7 if r.random() < .6 else .05), i * 2.8 + 2.3, S, M('#2f302e'), .03)
    for a, b, c, d in ((-w / 2, w / 2, -l / 2, -l / 2 + .2), (-w / 2, w / 2, l / 2 - .2, l / 2), (-w / 2, -w / 2 + .2, -l / 2, l / 2), (w / 2 - .2, w / 2, -l / 2, l / 2)): s.box((a, h - .15, c), (b, h + .7, d), 'concrete', C, step=4)
    # 둘레의 비계: 0.9m 밖의 쇠기둥과 가로대, 군데군데 걸린 초록 그물(참고 자료 2026-10)
    a, d = w / 2 + .9, l / 2 + .9
    for A, E in (((-a, -d), (a, -d)), ((a, -d), (a, d)), ((a, d), (-a, d)), ((-a, d), (-a, -d))):
        n = max(2, round(math.dist(A, E) / (1.9 if s.fine else 3.8))); Q = [(A[0] + (E[0] - A[0]) * i / n, A[1] + (E[1] - A[1]) * i / n) for i in range(n + 1)]; [post(s, *p, -.6, h + r.uniform(.6, 2.2), .06, '#7b7f80') for p in Q[1:]]
        for y in (1.8, 3.6, 5.4, 7.2, h + .7): (s.fine or y > 7) and s.bar((A[0], y, A[1]), (E[0], y, E[1]), .05, .05, S, M('#7b7f80'))
        for p, q in zip(Q, Q[1:]):
            for y in (0, 1.8, 3.6, 5.4):
                if r.random() < (.3 if s.fine else .15): N = (E[1] - A[1], 0, A[0] - E[0]); [s.quad([(p[0], y, p[1]), (q[0], y, q[1]), (q[0], y + 1.8, q[1]), (p[0], y + 1.8, p[1])], tuple(k * v for v in N), S, M('#6f9f8b'), flat=True) for k in (1, -1)]
def hoarding(s, w, l, az, h, wall, roof, o):
    """길가의 흰 가림벽. 글과 그림은 넣지 않는다"""
    for P in ([(38.5, 5.6), (31.6, 6.9)], [(31.6, 6.9), (16, -.5)], [(11.3, -2.7), (.9, -7.6)], [(-1.8, -8.9), (-18, -16.5)]):
        for (a, b), (e, g) in zip(P, P[1:]):
            L = math.dist((a, b), (e, g)); n = max(1, round(L / 2.4)); T = ((-18, 2.24), (.9, .22), (16, -1.31), (24, -2.08), (31.6, -2.75), (38.5, -3.05)); y = lambda x: next(u + (v - u) * (x - p) / (q - p) for (p, u), (q, v) in zip(T, T[1:]) if x <= q + .01)      # 동쪽 자리마다의 땅 높이(길이 1/10 로 오른다)
            for i in range(n): p, q = i / n, (i + 1) / n - .004; A, C = (a + (e - a) * p, b + (g - b) * p), (a + (e - a) * q, b + (g - b) * q); H = h + .05 * (i % 2); m = y((A[0] + C[0]) / 2) + H / 2 - .3; s.bar((A[0], m, A[1]), (C[0], m, C[1]), .06, H + .6, 'plaster', P_(wall), caps=True)
            [post(s, a + (e - a) * i / n, b + (g - b) * i / n, y(a + (e - a) * i / n) - .8, y(a + (e - a) * i / n) + h - .2, .06, '#8d8f8c') for i in range(n + 1)] if s.fine else 0
# 골재와 아스콘 공장
def tube(s, a, b, r, c, n=12):
    n = n if s.fine else 6; A, C = V(a), V(b); t = (C - A).normalized(); u = t.cross(V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).normalized(); v = t.cross(u)
    for i in range(n): p, q = math.tau * i / n, math.tau * (i + 1) / n; e = lambda z: u * math.cos(z) * r + v * math.sin(z) * r; s.quad([tuple(A + e(p)), tuple(A + e(q)), tuple(C + e(q)), tuple(C + e(p))], tuple(e((p + q) / 2)), S, M(c), flat=True)
def pipe(s, P, r, c): [tube(s, a, b, r, c) for a, b in zip(P, P[1:])]
def cone(s, x, d, r0, r1, y0, y1, c, n=16):
    n = n if s.fine else 8
    for i in range(n): p, q = math.tau * i / n, math.tau * (i + 1) / n; m = (p + q) / 2; s.quad([(x + r0 * math.cos(p), y0, d + r0 * math.sin(p)), (x + r0 * math.cos(q), y0, d + r0 * math.sin(q)), (x + r1 * math.cos(q), y1, d + r1 * math.sin(q)), (x + r1 * math.cos(p), y1, d + r1 * math.sin(p))], (math.cos(m), (r0 - r1) / max(.1, y1 - y0), math.sin(m)), S, M(c), flat=True)
def legs(s, x, d, k, y0, y1, c='#2f5f9c', w=.22):
    P = [(x - k, d - k), (x + k, d - k), (x + k, d + k), (x - k, d + k)]; [post(s, a, b, y0, y1, w, c) for a, b in P]; n = max(1, round((y1 - y0) / 3.))
    for i in range(n): u, v = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; [(s.bar((*(P[j][0], v), P[j][1]), (P[(j + 1) % 4][0], v, P[(j + 1) % 4][1]), .12, .14, S, M(c)), s.fine and s.bar((P[j][0], u, P[j][1]), (P[(j + 1) % 4][0], v, P[(j + 1) % 4][1]), .07, .07, S, M(c))) for j in range(4)]
def tank(s, w, l, az, h, wall, roof, o):
    r = w / 2; drum(s, 0, 0, r, 0, h, S, M(wall), 24 if s.fine else 10); disc(s, 0, 0, r, h, M(roof), 24 if s.fine else 10); [cone(s, 0, 0, r + .03, r + .03, y, y + .07, '#8f9598', 24) for y in (2.2, 4.4, 6.6)] if s.fine else 0; s.box((-r - 1.6, -1., -r - 1.6), (r + 1.6, .25, r + 1.6), 'concrete', P_('#a4a39b'), step=4)
    P = [(r * math.cos(t) * .97, r * math.sin(t) * .97) for t in [math.tau * i / 12 for i in range(13)]]; [s.bar((a[0], h + .9, a[1]), (b[0], h + .9, b[1]), .05, .05, S, M('#d9dcdb')) for a, b in zip(P, P[1:])]; [post(s, *p, h, h + .9, .05, '#d9dcdb') for p in P]; [s.box((r + .05, .3 + .35 * i, -.25), (r + .12, .34 + .35 * i, .25), S, M('#cfd2d1')) for i in range(24)] if s.fine else 0
def silo(s, w, l, az, h, wall, roof, o):
    r = w / 2; k = h * .32; legs(s, 0, 0, r * .72, -1., k + 1., '#6d7579', .2); cone(s, 0, 0, .3, r, k - r * .8, k + .5, wall); drum(s, 0, 0, r, k + .5, h, S, M(wall), 18 if s.fine else 8); cone(s, 0, 0, r, .5, h, h + .8, wall); drum(s, 0, 0, .55, h + .7, h + 2., S, M(roof), 10); disc(s, 0, 0, .6, h + 2., M(roof), 10); [cone(s, 0, 0, r + .02, r + .02, y, y + .06, '#8d9497') for y in [k + .5 + 1.8 * i for i in range(1, int((h - k) / 1.8))]] if s.fine else 0
    s.fine and [s.box((-r - .12, k + .4 * i, -.22), (-r - .06, k + .05 + .4 * i, .22), S, M('#d5d8d6')) for i in range(int((h - k) / .4))]
def silotower(s, w, l, az, h, wall, roof, o):
    """파란 쇠다리 위의 큰 회색 통과 그 위의 작은 통, 옆의 파란 승강기"""
    legs(s, 0, 0, 1.9, -1., 8., '#2f5f9c', .3); [s.box((-2.4, y, -2.4), (2.4, y + .14, 2.4), S, M('#3a6aa4'), step=4) for y in (4., 8.)]; rails(s, [(-2.4, -2.4), (2.4, -2.4), (2.4, 2.4), (-2.4, 2.4), (-2.4, -2.4)], 8.1, 1., '#c9d2d8', gap=.5, k=.05); drum(s, 0, 0, 1.5, 5., 8.2, S, M('#a9b0b2'), 14)
    cone(s, 0, 0, 1.4, 2.5, 8.2, 9.8, '#8b9397'); drum(s, 0, 0, 2.5, 9.8, 14.4, S, M('#8f979b'), 20 if s.fine else 9); cone(s, 0, 0, 2.5, 1.7, 14.4, 15.2, '#8f979b'); drum(s, 0, 0, 1.7, 15.2, h - .5, S, M('#9aa2a5'), 16 if s.fine else 8); disc(s, 0, 0, 1.75, h - .5, M('#b9bfc0'), 16); rails(s, [(-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6), (-1.6, -1.6)], h - .5, .9, '#d9dcdb', gap=.6, k=.05)
    s.box((-4.6, -1., -.7), (-3.6, 15.6, .5), S, M('#2f62a8'), step=4); s.box((-5., 15.2, -1.), (-3.2, 16.8, .8), S, M('#2a5796'), step=4); s.bar((-4., 15.6, 0), (-1.6, 14.6, 0), .7, .7, S, M('#2f62a8')); pipe(s, [(1.2, 15.6, 0), (3.6, 16., -.6), (3.8, 9., -3.4), (5.4, 3.6, -8.)], .42, '#aab1b3')
def bagfilter(s, w, l, az, h, wall, roof, o):
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, 2.4, h, S, M('#d0d5d6'), '#c3c9ca'); [ribs(f[k], 0, q, 2.5, h - .2, '#c9cfd0') for k, q in (('s', w), ('n', w), ('w', l), ('e', l))]; legs(s, 0, 0, w / 2 - .4, -1., 2.5, '#7b8386', .2); [cone(s, 0, d, .2, 1.4, .9, 2.4, '#c3c9ca', 8) for d in (-l / 4, l / 4)]; rails(s, [(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2)], h, 1., '#dfe2e1', gap=.6, k=.05)
    pipe(s, [(w / 2 - .4, h - .6, l / 2), (w / 2 + .4, h + 1.4, l / 2 + 1.), (w / 2 + .6, h + 1.6, l / 2 + 3.4), (w / 2 + .6, 1.4, l / 2 + 5.4), (w / 2 + .6, 1.4, l / 2 + 8.)], .75, '#e3e6e6'); tube(s, (-w / 2 - 1.6, -1, -l / 2 + 1.5), (-w / 2 - 1.6, 11.5, -l / 2 + 1.5), .6, '#dfe2e2'); drum(s, -w / 2 - 2., l / 2 + 2.4, 1.3, 2., 6., S, M('#5fae7a'), 12); cone(s, -w / 2 - 2., l / 2 + 2.4, .3, 1.3, .2, 2., '#5fae7a')
def mixer(s, w, l, az, h, wall, roof, o):
    """섞는 탑: 파란 쇠틀에 판벽 방을 얹은 것. white 면 흰 판벽"""
    c, t = ('#dfe3e3', '#3f7fb5') if o.get('white') else ('#4d86b8', '#3a6fa4'); k = h * .36; legs(s, 0, 0, w / 2 - .3, -1., k, '#5a6a74' if o.get('white') else '#2f5f9c', .3); f = block(s, -w / 2, w / 2, -l / 2, l / 2, k, h * .82, S, M(c), t); [ribs(f[q], 0, z, k, h * .82, c) for q, z in (('s', w), ('n', w), ('w', l), ('e', l))]; wins(f, 'wesn', w, l, h * .6, h * .6 + 1., 3., 1.2)
    s.box((-w / 2 - .1, h * .8, -l / 2 - .1), (w / 2 + .1, h * .85, l / 2 + .1), S, M(t), step=4); g = block(s, -w * .28, w * .25, -l * .3, l * .2, h * .84, h, S, M(t), c); rails(s, [(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2)], h * .85, .9, '#dfe2e1', gap=.6, k=.05); s.bar((0, h * .9, -l * .2), (0, .6, -l / 2 - h * .95), 1.1, .9, S, M(t)); [post(s, x, -l / 2 - h * .45, -1., h * .42, .16, '#6d7579') for x in (-.6, .6)]
def ring(s, w, l, az, h, wall, roof, o):
    r = w / 2; n = 20 if s.fine else 9; drum(s, 0, 0, r, -1., h, 'concrete', P_(wall), n); disc(s, 0, 0, r, h - .5, M('#8d8f86'), n); [s.quad([((r - .3) * math.cos(a), h, (r - .3) * math.sin(a)), (r * math.cos(a), h, r * math.sin(a)), (r * math.cos(b), h, r * math.sin(b)), ((r - .3) * math.cos(b), h, (r - .3) * math.sin(b))], (0, 1, 0), 'concrete', P_(wall), flat=True) for a, b in [(math.tau * i / n, math.tau * (i + 1) / n) for i in range(n)]]
def canopy(s, w, l, az, h, wall, roof, o): [post(s, x, d, -1., h, .2, '#7d868a') for x in (-w / 2 + .3, w / 2 - .3) for d in (-l / 2 + .4, -l / 6, l / 6, l / 2 - .4)]; shed_roof(s, -w / 2, w / 2, -l / 2, -l * .12, h, h + .7, wall); shed_roof(s, -w / 2, w / 2, -l * .12, l / 2, h, h + .6, roof, rib=False)
def poles(s, w, l, az, h, wall, roof, o):
    """변압기 둘레의 가는 쇠기둥 줄"""
    [(post(s, 0, d, -1., h - (i % 2) * 1.2, .16, '#3f4649'), s.box((-1.1, h - 2.2, d - .05), (1.1, h - 2.1, d + .05), S, M('#565e61'))) for i, d in enumerate([-l / 2 + l * j / 6 for j in range(7)])]; s.box((-1., -1., -2.), (1., 1.9, 0), S, M('#8d9698')); [s.bar((x, h - 2.1, -l / 2), (x, h - 2.1, l / 2), .02, .02, S, M('#33383a')) for x in (-1., 1.)] if s.fine else 0
def heap(s, w, l, az, h, wall, roof, o):
    n, m = (32, 8) if s.fine else (14, 4); O = V((w, h * 7, l)); r = w / 2; G = []
    for j in range(m + 1): v = j / m; G.append([((r * (1 - v) * (1 + .22 * noise.noise(V((math.cos(t) * 1.4, v, math.sin(t) * 1.4)) + O)) + .02) * math.cos(t), -.6 + (h + .6) * (v ** 1.15) + .25 * noise.noise(V((math.cos(t) * 3, v * 4, math.sin(t) * 3)) + O) * (1 - v), (r * (1 - v) * (1 + .22 * noise.noise(V((math.cos(t) * 1.4, v, math.sin(t) * 1.4)) + O)) + .02) * math.sin(t)) for t in [math.tau * i / n for i in range(n)]])
    K = P_(wall); _mesh(s, G, lambda p, n_, q: tuple(k * (.94 + .16 * noise.noise(p * .5 + O) + .1 * noise.noise(p * 2.3)) for k in K), mid=(0, -h, 0))
# 학교
def school(s, w, l, az, h, wall, roof, o):
    """긴 단층 교사: 초록 창틀의 큰 창이 이어지고 앞에 지붕 있는 복도, 끝에 이층으로 솟은 방"""
    f = walls(s, w, l, h, wall, {}); s.box((-w / 2 - .5, h - .1, -l / 2 - .5), (w / 2 + .5, h + .3, l / 2 + .5), S, M(roof), step=5); [wins(f, k, w, l, 1., 3., 3., 2.5, '#3f8a66', '#4c5d60') for k in 'we']; wins(f, 'sn', w, l, 1., 3., 3.4, 2., '#3f8a66', '#4c5d60'); f['e'].slab(0, l, 3.5, 3.8, 0, .1, S, M('#c9b98f')); f['w'].slab(0, l, 3.5, 3.8, 0, .1, S, M('#c9b98f'))
    g = block(s, -w * .3, w * .3, l / 2 - 8, l / 2 - 1.6, h + .2, h + 3.2, 'plaster', P_('#eceae2'), '#5fae86'); wins(g, 'wesn', w * .6, 6.4, h + 1.1, h + 2.4, 3., 1.8, '#3f8a66')
def goal(s, w, l, az, h, wall, roof, o): C = '#e8eae8'; [post(s, w / 2, d, -.3, h, .1, C) for d in (-l / 2, l / 2)]; s.box((w / 2 - .05, h - .05, -l / 2), (w / 2 + .05, h + .05, l / 2), S, M(C)); [s.bar((w / 2, h, d), (-w / 2, 0, d), .05, .05, S, M(C)) for d in (-l / 2, l / 2)]; s.bar((-w / 2, .05, -l / 2), (-w / 2, .05, l / 2), .05, .05, S, M(C))
def play(s, w, l, az, h, wall, roof, o): [post(s, x, d, -.4, 2.6, .12, '#3f7cc4') for x in (-1, 1) for d in (-1, 1)]; s.box((-1.1, 1.2, -1.1), (1.1, 1.3, 1.1), S, M('#d9a03a')); hip(s, -1.1, 1.1, -1.1, 1.1, 2.6, .9, '#d9693a', .2, 1., False); s.bar((0, 1.3, 1.1), (0, .1, 4.), .9, .1, S, M('#e07a35')); s.bar((0, 1.2, -1.1), (0, 0, -2.6), .9, .08, S, M('#4b9a5f')); rails(s, [(-1.1, -1.), (-1.1, 1.)], 1.3, .7, '#d9a03a', gap=.25, k=.04)
def ringwall(s, w, l, az, h, wall, roof, o):
    n = 28 if s.fine else 12; r = w / 2; C = P_(wall)
    for i in range(n): a, b = math.tau * i / n, math.tau * (i + 1) / n; p = lambda k, t, y: (k * math.cos(t), y, k * math.sin(t)); m = (a + b) / 2; s.quad([p(r, a, -.6), p(r, b, -.6), p(r, b, h), p(r, a, h)], (math.cos(m), 0, math.sin(m)), 'concrete', C, flat=True); s.quad([p(r - .9, a, h), p(r, a, h), p(r, b, h), p(r - .9, b, h)], (0, 1, 0), 'concrete', C, flat=True); s.quad([p(r - .9, a, -.6), p(r - .9, b, -.6), p(r - .9, b, h), p(r - .9, a, h)], (-math.cos(m), 0, -math.sin(m)), 'concrete', C, flat=True)

PARTS = ((0, 9), (9, 19), (19, 23), (23, 30), (30, 99))                           # 가까워질 때 받도록 다섯 파일로 나눈다: 83~86km, 92~99km, 99~106km, 112~115km, 116~120km
KIND = dict(gable=gable, hip=hipped, giwa=giwa, flat=flat, lean=lean, tunnel=tun, box=box)
NOFOOT = {'junk', 'netrow', 'blockwall', 'leafbush', 'insam', 'slats', 'curb', 'mesh', 'pergola', 'gate331', 'hoarding', 'poles', 'heap', 'goal', 'play', 'ringwall', 'canopy', 'octagon', 'busstop', 'menhir', 'stone', 'net', 'bwall', 'pylon', 'lamp', 'brickwall', 'tilegate', 'wtower', 'pergola406', 'xfmr', 'corner987'}
def lay(s, sub, x, d, turn, y):
    """따로 지은 채를 돌려 무리에 놓는다. turn 은 라디안, 위에서 보아 시계 방향"""
    b = len(s.p); c, k = math.cos(turn), math.sin(turn); r = lambda v: V((v.x * c - v.z * k, v.y, v.x * k + v.z * c))      # z = -d
    s.p += [r(p) + V((x, y, -d)) for p in sub.p]; s.n += [r(n) for n in sub.n]; s.t += sub.t; s.c += sub.c; s.l += sub.l; s.f += [tuple(i + b for i in f) for f in sub.f]
def cluster(name, fine):
    import namhangang_mid_kinds as more                                        # 112~120km 에만 있는 꼴
    q = D.C[name]; s = Shell(fine); A = math.radians(q['az']); lots = q['lots']; T = HT.get(name)
    for i, (kind, e, n, w, l, az, h, wall, roof, *o) in enumerate(q['b']):
        sub = Shell(fine); (KIND.get(kind) or globals().get(kind) or getattr(more, kind))(sub, w, l, az, h, wall, roof, o[0] if o else {}); B.lift(B.crisp(sub.ao(4, 16 if fine else 10, skin=.1)), False); lay(s, sub, e * math.cos(A) - n * math.sin(A), e * math.sin(A) + n * math.cos(A), math.radians(az) - A, lots[0][4] if lots else T[i])
    return s
HT = json.load(open(HERE + '/namhangang_mid_heights.json'))
if __name__ == '__main__':
    only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else D.C
    for part, (a, b) in enumerate(PARTS, 1):
        names = [k for k in list(D.C)[a:b] if k in only]
        if names: parts = {f'{k}_{j}': cluster(k, fine) for k in names for j, fine in enumerate((True, False))}; B.write(parts, B.args[0].replace('mid', f'mid{part}')); print({k: len(s.f) for k, s in parts.items()})
    sites = {}
    for i, (k, q) in enumerate(D.C.items()):                                               # 바닥꼴은 모형의 at 이 0 도이든 아니든 [동, 북, 방위, 폭, 길이]
        sites[k] = dict(kit=f'namhangang-mid{next(j for j, (a, b) in enumerate(PARTS, 1) if i < b)}', at=[*q['at'], q['az']], feet=[[e, n, az, w, l] for kind, e, n, w, l, az, *_ in q['b'] if kind not in NOFOOT], **(dict(plots=q['lots']) if q['lots'] else dict(ground=True)))
    json.dump(sites, open(HERE + '/../../src/sections/namhangang-houses-mid.json', 'w'), separators=(',', ':'))
