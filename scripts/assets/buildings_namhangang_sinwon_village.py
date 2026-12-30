"""남한강 16.55~16.75km 신원역 남서쪽 마을. public/models/namhangang-sinwon-buildings.glb 와 src/sections/namhangang-houses-sinwon.json(바닥꼴)을 낸다.
  blender -b --factory-startup -t 4 -P scripts/assets/buildings_namhangang_sinwon_village.py -- public/models/namhangang-sinwon-buildings.glb 그다음 node scripts/assets/pack_glb.mjs <파일>
자리, 폭, 길이, 지붕 색은 참고 자료(2026-12), 벽과 창은 골목을 지난 2026년 9월 참고 자료. 높이와 골목에서 보이지 않는 면은 어림이다. 간판은 만들지 않는다.
좌표는 AT 에서 잰 (동, 북) m. 채: (꼴, 동, 북, 폭, 길이, 길이 방향의 방위, 처마 높이, 벽, 지붕, {더}). 방위가 az 인 채의 면: n 은 az, s 는 그 반대, e 는 az+90, w 는 az-90 을 본다."""
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import buildings_namhangang_mid as K
from buildings_namhangang_mid import B, Shell, M, P_, S, W, BASE, R, block, peak, hip, rails, post, shed_roof, wins, gable, flat, lean, lay, giwa
AT = (5520, 1385); RED = (.62, .5, .5); DK = '#3b4143'; GL = '#4c6a68'
def ring(w, l, o=0.): return ((-w / 2 - o, w / 2 + o, -l / 2 - o, -l / 2 - o + .16), (-w / 2 - o, w / 2 + o, l / 2 + o - .16, l / 2 + o), (-w / 2 - o, -w / 2 - o + .16, -l / 2 - o, l / 2 + o), (w / 2 + o - .16, w / 2 + o, -l / 2 - o, l / 2 + o))
def balus(s, w, l, y, c='#e6e5df', o=.35, h=.75):
    """구멍 뚫린 시멘트 난간을 두른 평지붕의 가장자리: 처마 띠, 위아래 띠, 사이의 둥근 살"""
    s.box((-w / 2 - o, y - .22, -l / 2 - o), (w / 2 + o, y, l / 2 + o), 'plaster', P_(c), step=4)
    for a, b, d, e in ring(w, l, o):
        s.box((a, y, d), (b, y + .16, e), 'plaster', P_(c), step=5); s.box((a, y + h - .16, d), (b, y + h, e), 'plaster', P_(c), step=5); n = max(2, round(max(b - a, e - d) / (.42 if s.fine else 1.6))); q = .09 if s.fine else .3
        for i in range(n + 1): x, z = (a + (b - a) * i / n, (d + e) / 2) if b - a > e - d else ((a + b) / 2, d + (e - d) * i / n); s.box((x - q, y + .16, z - q if b - a < e - d else z - .05), (x + q, y + h - .16, z + q if b - a < e - d else z + .05), S, M(c))
def parapet(s, w, l, y, c, h=.4, m='plaster'): [s.box((a, y - .1, d), (b, y + h, e), m, P_(c) if m == 'plaster' else c, step=5) for a, b, d, e in ring(w, l, .04)]
def solar(s, x0, x1, d0, d1, y, legs=0.):
    """평평하게 누인 태양광판. legs 가 있으면 그 높이의 쇠다리 위"""
    s.box((x0, y + legs, d0), (x1, y + legs + .08, d1), S, M('#22304a'), step=4)
    if s.fine: n, m = round((x1 - x0) / 1.1), round((d1 - d0) / 2.); [s.box((x0 + (x1 - x0) * i / n - .02, y + legs + .08, d0), (x0 + (x1 - x0) * i / n + .02, y + legs + .1, d1), S, M('#aab4bd')) for i in range(n + 1)]; [s.box((x0, y + legs + .08, d0 + (d1 - d0) * i / m - .02), (x1, y + legs + .1, d0 + (d1 - d0) * i / m + .02), S, M('#aab4bd')) for i in range(m + 1)]
    if legs: [post(s, x, d, y, y + legs, .1, '#8a9194') for x in (x0 + .3, (x0 + x1) / 2, x1 - .3) for d in (d0 + .3, (d0 + d1) / 2, d1 - .3)]
def joints(f, w, l, h, c, gap=1.2):
    for k, q in (('w', l), ('e', l), ('s', w), ('n', w)):
        if f['w'].s.fine: [f[k].slab(0, q, y, y + .02, 0, .012, S, M(c)) for y in [gap * i for i in range(1, int(h / gap) + 1)]]; [f[k].slab(x, x + .02, 0, h - .05, 0, .012, S, M(c)) for x in [2.4 * i for i in range(1, int(q / 2.4) + 1)]]
def brick3(s, w, l, az, h, wall, roof, o):
    """붉은 벽돌 음식점: 층마다 벽돌 띠를 두른 베란다, 북동쪽과 주차장 쪽의 나무 마루, 옥상의 태양광 시렁"""
    f = block(s, -w / 2, w / 2, -l / 2, l / 2, BASE, h, 'redbrick', RED, '#8b7a70'); X, Z = w / 2, l / 2; y1 = 3.5
    for k, q in (('n', w), ('w', l), ('e', l)):
        F = f[k]; F.slab(-.1, q + (1.3 if k != 'n' else .1), y1 - .3, y1, 0, 1.3, 'plaster', P_('#8b8881')); F.slab(-.1, q + .1, y1, y1 + .4, 1.12, 1.3, 'redbrick', RED); [F.slab(-.1, q + .1, y1 + v, y1 + v + .05, 1.18, 1.23, S, M(DK)) for v in (.7, .95, 1.2)]; [F.slab(q * i / 5 - .03, q * i / 5 + .03, y1 + .4, y1 + 1.2, 1.18, 1.23, S, M(DK)) for i in range(6)]
        n = 3 if k == 'n' else 4
        for i in range(n): c = q * (i + .5) / n; r = q / n * .36; F.glaze(c - r, c + r, .5, 2.7, 3, [1.6, .5], '#2f3335', '#39443f', '#55625c'); F.glaze(c - r, c + r, y1 + .3, y1 + 2.5, 3, [1.6, .5], '#2f3335', '#39443f', '#55625c')
    wins(f, 's', w, l, 1., 2.5, 3.6, 1.7, '#2f3335'); wins(f, 's', w, l, y1 + .9, y1 + 2.4, 3.6, 1.7, '#2f3335')
    [s.box((a, h - .3, d), (b, h + .75, e), 'redbrick', RED, step=5) for a, b, d, e in ring(w, l, .25)]; solar(s, -X + .4, X - .4, .6, Z - .4, h, 2.4)
    shed_roof(s, -X + .4, X - .4, -Z + .4, .3, h + 1.9, h + 2.4, '#6a5245'); [post(s, x, d, h, h + 1.95, .1, '#5a5552') for x in (-X + .8, X - .8) for d in (-Z + .8, -Z / 2, 0)]
    D = (.42, .27, .2)
    for a, b in (((-X - 3.2, Z - .1), (X, Z + 3.4)), ((-X - 3.2, -Z + 1.), (-X, Z))): s.box((a[0], BASE, a[1]), (b[0], .42, b[1]), W, D, step=3)
    rails(s, [(-X - 3.1, -Z + 1.1), (-X - 3.1, Z + 3.3), (X - .1, Z + 3.3)], .42, .95, '#4e3128', gap=.24, k=.05); [s.box((X - .1 + .34 * i, BASE, Z + .4), (X + .3 + .34 * i, .3 - .16 * i, Z + 3.), 'redbrick', RED, step=3) for i in range(4)]
def modern(s, w, l, az, h, wall, roof, o):
    """새 삼층집: 검은 골판 아래층, 베이지 벽, 남동쪽 반은 위로 올라온 자줏빛 상자와 흰 옥상, 북서쪽 반은 난간을 두른 마당 옥상"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, 6., 'plaster', P_('#cfc6b6'), '#a3aab0')
    for k, q in (('w', l), ('e', l), ('s', w), ('n', w)): f[k].slab(-.02, q + .02, BASE, 2.75, 0, .06, S, M('#33373b')); s.fine and [f[k].slab(x, x + .03, 0, 2.72, .06, .09, S, M('#4a4f54')) for x in [.45 * i for i in range(1, int(q / .45))]]
    parapet(s, w, l, 6., '#d9d3c7', .35); g = block(s, -X, X, -Z, -Z + l * .52, 6., h, 'plaster', P_('#8c7577'), '#eceeee'); g2 = l * .52; solar(s, -X + 1.2, X - 3., -Z + g2 + 1.6, Z - 2., 6.3)
    g['w'].glaze(g2 * .3, g2 * .62, 6.6, 8.6, 2, [1], '#e9ebea', '#4f7f8a', '#86aab0'); g['w'].slab(g2 * .26, g2 * .66, 6.3, 6.45, 0, .55, S, M('#dfe1df')); g['w'].slab(g2 * .26, g2 * .66, 7.2, 7.26, .5, .55, S, M('#dfe1df')); wins(g, 'sen', w, g2, 7., 8.4, 4., 1.6, '#e9ebea', '#4f7f8a')
    wins(f, 'wens', w, l, 3.7, 5.2, 4.2, 1.6, '#4a4f54', '#4f7f8a'); f['n'].slab(w * .5, w * .72, 1., 2.1, .06, .12, S, M('#dfe3e0')); f['n'].slab(w * .52, w * .7, 1.08, 2.02, .12, .13, S, M('#7f9a94')); f['n'].slab(w * .1, w * .2, 0, 2.15, .06, .1, S, M('#8b7f76'))
    rails(s, [(X - .15, -Z + g2 + .2), (X - .15, Z - .15), (-X + .15, Z - .15), (-X + .15, -Z + g2 + .2)], 6.35, .8, '#5b8a90', gap=.5, k=.04)
def piloti(s, w, l, az, h, wall, roof, o):
    """기둥 위에 앉은 흰 옥상의 집: 골목 쪽 아래층은 차 대는 자리, 남쪽 끝은 짙은 나무벽과 큰 창"""
    X, Z = w / 2, l / 2; y = 3.; f = block(s, -X, X, -Z, Z, y, h, 'plaster', P_('#cfd1cf'), '#eef0f0'); s.quad([(-X, y, -Z), (X, y, -Z), (X, y, Z), (-X, y, Z)], (0, -1, 0), 'plaster', P_('#a5a49e'), step=3); parapet(s, w, l, h, '#d9dbd9', .3)
    [[f[k].slab(0, q, y + v, y + v + .02, 0, .012, S, M('#aeb1af')) for v in (1.2, 2.4)] for k, q in (('w', l), ('e', l), ('s', w), ('n', w)) if s.fine]
    [post(s, x, d, BASE, y, .6, '#a9a7a0') for x in (-X + .4, 0, X - .4) for d in (Z - .4, Z - 4.6)]; T_ = '#4b3d3a'; g = block(s, -X + .15, X - .15, -Z + .15, -Z + 6.2, BASE, y, S, M(T_)); F = g['w']; s.fine and [[g[k].slab(0, q, v, v + .02, 0, .015, S, M('#2f2725')) for v in [.18 * i for i in range(1, 16)]] for k, q in (('w', 6.), ('s', w - .3), ('e', 6.))]
    F.glaze(.9, 5.2, 1., 2.8, 3, [1], '#2b2d2e', '#4f6d66', '#7f9d95'); g2 = block(s, -X + 3., X - .15, -Z + 6.2, Z - 5.6, BASE, y, 'plaster', P_('#8f8c86')); [s.box((-X + .8 + .3 * i, .17 * i - .2, -Z + 6.4), (-X + 1.1 + .3 * i, .17 * i, -Z + 7.8), 'concrete', P_('#a39f97')) for i in range(12)] if s.fine else None
    wins(f, 'ens', w, l, y + 1., y + 2.4, 3.8, 1.8, DK); wins(f, 'w', w, l, y + 1., y + 2.3, 7.5, 1.6, DK); s.box((X - 3., h, 1.), (X - .6, h + .1, 5.), S, M('#2c3950'))
def teal(s, w, l, az, h, wall, roof, o):
    """청록 지붕의 이층집: 흰 난간을 두른 이층 마루, 작은 박공 둘, 골목 쪽의 검은 골판 차고 위 마당"""
    X, Z = w / 2, l / 2; f = block(s, -X + 2.4, X, -Z, Z, BASE, h, 'plaster', P_('#ddd6c6'), '#ecece8'); y = 3.1
    s.box((-X + .6, y - .2, -Z - .5), (X + .3, y, Z + .3), 'plaster', P_('#e9e8e3'), step=3); s.box((-X + .6, y, -Z - .5), (-X + .8, y + .15, Z), 'plaster', P_('#e9e8e3')); rails(s, [(X, -Z - .4), (-X + .7, -Z - .4), (-X + .7, Z - .1)], y, .8, '#ecebe6', gap=.3, k=.09)
    peak(s, -X + 1.6, (X + 1.) / 2, X, -Z + .4, Z - .4, h, h + 2., h, P_('#ddd6c6'), roof, '#3f6f63', .7)
    for d in (-Z * .55, Z * .45):                                                # 골목을 보는 작은 박공
        for e in (-1, 1): s.quad([(-X + .7, h + .02, d + 2.7 * e), (-X + .7, h + 1.75, d), (2.4, h + 1.77, d), (-X + 1.8, h + .06, d + 2.7 * e)], (0, 1, .65 * e), 'rib', R.tone(roof, 'giwa')); s.bar((-X + .75, h - .06, d + 2.75 * e), (-X + .75, h + 1.68, d), .16, .2, S, M('#3f6f63')); s.bar((-X + .95, h - .22, d + 2.6 * e), (-X + .95, h + 1.46, d), .3, .12, S, M('#b98a55'))
        s.quad([(-X + 1.2, h - .1, d - 2.4), (-X + 1.2, h - .1, d + 2.4), (-X + 1.2, h + 1.6, d + .02), (-X + 1.2, h + 1.6, d - .02)], (-1, 0, 0), 'plaster', P_('#e8e6df')); s.box((-X + 1.12, h + .25, d - .35), (-X + 1.2, h + .95, d + .35), S, M('#5b6160'))
    wins(f, 'wens', w - 2.4, l, .5, 2.4, 3.6, 2.2, '#5b6160', GL); wins(f, 'wens', w - 2.4, l, y + .5, y + 1.9, 4., 1.9, '#5b6160', GL)
    s.box((-X - 3.4, BASE, -Z + .4), (-X + 2.4, .62, Z - 3.4), S, M('#2f3234'), step=3); s.box((-X - 3.5, .5, -Z + .3), (-X + 2.4, .72, Z - 3.3), S, M('#a9adad'), step=3); rails(s, [(-X + 2.4, -Z + .4), (-X - 3.4, -Z + .4), (-X - 3.4, Z - 3.4), (-X + 2.4, Z - 3.4)], .72, .95, '#a4a9ab', gap=1.4, k=.06)
def brown(s, w, l, az, h, wall, roof, o):
    """짙은 벽돌집: 짙은 기와, 앞쪽의 높은 흰 난간 마루와 큰 창"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'redbrick', (.4, .34, .34)); [f[k].slab(-.05, q + .05, BASE, .9, 0, .08, 'plaster', P_('#e4e3dd')) for k, q in (('w', l), ('e', l), ('s', w), ('n', w))]; wins(f, 'wens', w, l, 1.6, 3.1, 3.6, 2.2, '#2d3133', GL)
    hip(s, -X, X, -Z, Z, h, 1.9, roof, .7, .9); s.box((-X - 2.2, BASE, -Z + 1.), (-X, .9, Z - 3.), 'plaster', P_('#e4e3dd'), step=3); rails(s, [(-X, -Z + 1.1), (-X - 2.1, -Z + 1.1), (-X - 2.1, Z - 3.1), (-X, Z - 3.1)], .9, .75, '#ecebe6', gap=.3, k=.09)
    s.box((-X - 1.4, h - .2, -Z + 1.), (-X, h, 1.5), 'plaster', P_('#e4e3dd'), step=3); rails(s, [(-X, -Z + 1.1), (-X - 1.3, -Z + 1.1), (-X - 1.3, 1.4)], h, .7, '#ecebe6', gap=.3, k=.09); q = lambda x: h + 2.02 - 1.9 * x / (X + .7)
    if o.get('solar'): s.quad([(.8, q(.8), -2.), (.8, q(.8), 2.6), (3.6, q(3.6), 2.6), (3.6, q(3.6), -2.)], (.36, 1, 0), S, M('#22304a')); [s.bar((.8, q(.8) + .02, -2. + 1.15 * i), (3.6, q(3.6) + .02, -2. + 1.15 * i), .04, .03, S, M('#aab4bd')) for i in range(5)]
def panel2(s, w, l, az, h, wall, roof, o):
    """크림색 돌판 이층집: 남서쪽 이층 베란다와 차양, 옥상 태양광판, 앞뜰 돌 축대"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'plaster', P_('#ddd5c4'), '#dcdcd8'); joints(f, w, l, h, '#c3bba9'); solar(s, -X + .8, X - .8, -Z + 1.4, Z - 1.2, h + .3); parapet(s, w, l, h, '#d6cebd', .25)
    F = f['w']; F.glaze(1., 4., .4, 2.4, 3, [1], DK, '#36585c'); F.glaze(6.2, 9.8, .4, 2.4, 3, [1], DK, '#36585c'); F.glaze(1., 4.4, 4., 6., 3, [1], DK, '#2f4f86'); F.glaze(6.4, 10.4, 4., 6., 3, [1], DK, '#2f4f86'); F.slab(0, l, 3.2, 3.4, 0, 1.3, 'plaster', P_('#d6cebd')); rails(s, [(-X, -Z + .1), (-X - 1.2, -Z + .1), (-X - 1.2, Z - .1), (-X, Z - .1)], 3.4, .95, '#33383a', gap=.3, k=.04)
    shed_roof(s, -X - 3.8, -X - 1.2, -Z + 2., Z - 2., 2.5, 3.1, '#4b4542'); [post(s, -X - 3.6, d, BASE, 2.55, .12, '#3a3d3f') for d in (-Z + 2.2, 0, Z - 2.2)]; wins(f, 'ens', w, l, 4.2, 5.4, 5., 1.1, DK, '#35618a'); wins(f, 'e', w, l, 1., 2.2, 5., 1.4, DK, GL); shed_roof(s, X, X + 2., -Z + 1., 2., 2.4, 2.9, '#4b4542')
def tiled(s, w, l, az, h, wall, roof, o):
    """네모 돌타일을 붙인 이층 가게: 위층이 조금 나오고 창이 적다"""
    X, Z = w / 2, l / 2; y = 2.7; f = block(s, -X + .35, X - .35, -Z + .35, Z - .35, BASE, y, 'redbrick' if o.get('red') else 'plaster', RED if o.get('red') else P_('#79756f')); g = block(s, -X, X, -Z, Z, y, h, 'redbrick' if o.get('red') else 'plaster', (.72, .55, .45) if o.get('red') else P_('#8d8a84'), roof); rd = K.random.Random(5)
    s.quad([(-X, y, -Z), (X, y, -Z), (X, y, Z), (-X, y, Z)], (0, -1, 0), 'plaster', P_('#56534e'))
    if s.fine and not o.get('red'):
        for F, q, a, b in [(g[k], q, y, h) for k, q in (('w', l), ('e', l), ('s', w), ('n', w))]:
            v = a + .02
            while v < b - .2:
                u = 0.
                while u < q - .1: F.slab(u + .02, min(q, u + .4), v, v + .36, 0, .02, S, M(rd.choice(('#8f8c86', '#a19d95', '#77746f', '#85807a', '#b0aba1')))); u += .42 if rd.random() < .8 else .84
                v += .4
    wins(f, 'wens', w - .7, l - .7, .9, 2., 4.4, 2., '#26292a', '#39443f'); wins(g, 'wens', w, l, y + 1., y + 2.1, 5.6, 1.4, '#26292a', '#3c5550'); parapet(s, w, l, h, '#e2e3e1' if o.get('red') else '#85827c', .3)
    if o.get('box'): b = block(s, -X * .4, X * .5, -Z * .5, Z * .2, h, h + 2.1, 'plaster', P_('#d5d5d1'), '#f0f1f0'); wins(b, 'we', X * .9, Z * .7, h + .7, h + 1.6, 3., 1.2)
def redgable(s, w, l, az, h, wall, roof, o):
    """아래는 붉은 벽돌, 위는 흰 회벽인 박공집"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'redbrick', (.58, .4, .38)); [f[k].slab(0, q, h - .35, h, 0, .04, 'plaster', P_('#dcdcd8')) for k, q in (('s', w), ('n', w))]; peak(s, -X, 0, X, -Z, Z, h, h + o.get('rh', 2.2), h, P_('#dcdcd8'), roof, '#8c8a84', .55); wins(f, 'wens', w, l, 1., 2.3, 3.4, 1.6, '#b9c0c0', '#56706f')
    for k in 'sn': f[k].slab(w / 2 - .6, w / 2 + .6, h + .3, h + 1.2, .03, .08, S, M('#cfd4d3')); f[k].slab(w / 2 - .5, w / 2 + .5, h + .38, h + 1.12, .08, .09, S, M('#56706f'))
def brickflat(s, w, l, az, h, wall, roof, o):
    """벽돌 벽에 난간을 두른 평지붕 집. top 이 있으면 그 위에 얹은 지붕"""
    X, Z = w / 2, l / 2; f = block(s, -X, X, -Z, Z, BASE, h, 'redbrick' if wall == '' else 'plaster', (.5, .38, .37) if wall == '' else P_(wall), '#b9b7ae'); [f[k].slab(-.04, q + .04, BASE, .55, 0, .06, 'plaster', P_('#dddcd6')) for k, q in (('w', l), ('e', l), ('s', w), ('n', w))]; wins(f, 'wens', w, l, 1., 2.4, 3.6, 1.9, '#e9ebe8', GL); balus(s, w, l, h, o.get('rail', '#dddcd6'))
    t = o.get('top'); t == 'hip' and hip(s, -X + .5, X - .5, -Z + .5, Z - .5, h + .25, 1.7, roof, .3, .9); t == 'gable' and peak(s, -X + .3, 0, X - .3, -Z + .3, Z - .3, h + .3, h + 1.6, h + .3, P_('#e4e4df'), roof, roof, .3); o.get('solar') and solar(s, -X + .8, X * .4, -Z + 1., Z * .3, h + (.2 if not t else 1.5))
def awn(s, w, l, az, h, wall, roof, o): lean(s, w, l, az, h, wall, roof, dict(canopy=1))
def net(s, w, l, az, h, wall, roof, o):
    """비닐을 걷은 온실의 활대"""
    n = round(l / (1.1 if s.fine else 3.)); m = 7; P = lambda i: (-w / 2 * math.cos(math.pi * i / m), h * .35 + h * .65 * math.sin(math.pi * i / m))
    for j in range(n + 1): d = -l / 2 + l * j / n; [s.bar((*P(i), d), (*P(i + 1), d), .04, .04, S, M('#c3c9ca')) for i in range(m)]; [s.bar((x, -.3, d), (x, h * .35, d), .04, .04, S, M('#c3c9ca')) for x in (-w / 2, w / 2)]
    [s.bar((*P(i), -l / 2), (*P(i), l / 2), .04, .04, S, M('#c3c9ca')) for i in (0, 2, 5, 7)]; [s.quad([(x, -.2, -l / 2), (x, -.2, l / 2), (x, .9, l / 2), (x, .9, -l / 2)], (e, 0, 0), S, M('#c9d2d0')) for x, e in ((-w / 2 - .02, -1), (w / 2 + .02, 1))]

def pale(s, w, l, az, h, wall, roof, o):
    """마당 울타리: 위아래 가로대, 기둥, 살(멀리서는 가로대와 기둥만)"""
    c = M(wall); n = max(1, round(l / 2.4)); [s.bar((0, y, -l / 2), (0, y, l / 2), .05, .05, S, c) for y in (.12, h - .3, h)]
    for i in range(n + 1): d = -l / 2 + l * i / n; s.bar((0, -.4, d), (0, h + .12, d), .09, .09, S, c)
    if s.fine: k = round(l / .3); [s.bar((0, .12, -l / 2 + l * i / k), (0, h, -l / 2 + l * i / k), .025, .025, S, c) for i in range(k)]

def clipped(s, w, l, az, h, wall, roof, o):
    """길 북쪽의 큰 집: 살구빛 벽돌, 두 끝의 꼭대기가 잘린 박공지붕, 남동쪽 박공의 초록 판, 길 쪽의 낮은 덧지붕. h 는 처마"""
    X, Z = w / 2, l / 2; u, rh, a = .55, 2.45, .42; T_ = P_(roof); BR = (.82, .72, .62); f = block(s, -X, X, -Z, Z, BASE, h, 'buff', BR); k = rh / X; y = lambda x: h + rh - k * abs(x); c = X * a; D = Z + u; q = D - 1.9
    for e in (-1, 1):                                                            # 긴 두 면: 끝은 잘린 자리까지, 용마루는 1.9m 들어간다
        E = (X + u) * e; s.quad([(E, y(E), -D), (c * e, y(c), -D), (c * e, y(c), D), (E, y(E), D)], (k * e, 1, 0), 'concrete', T_); s.quad([(c * e, y(c), -D), (0, y(0), -q), (0, y(0), q), (c * e, y(c), D)], (k * e, 1, 0), 'concrete', T_)
        s.quad([(-c, y(c), D * e), (c, y(c), D * e), (.01, y(0), q * e), (-.01, y(0), q * e)], (0, 1, .7 * e), 'concrete', T_)
        s.quad([(-X, h, Z * e), (X, h, Z * e), (c, y(c), Z * e), (-c, y(c), Z * e)], (0, 0, e), 'buff', BR); s.quad([(E, y(E) - .03, -D), (E, y(E) - .03, D), (X * e, h, D), (X * e, h, -D)], (0, -1, 0), 'plaster', P_('#8a8178'))
        for g in (-1, 1): s.bar((E, y(E) - .12, D * g), (c * e, y(c) - .12, D * g), .1, .26, S, M('#e6e4dc'))
        s.bar((-c, y(c) - .12, D * e), (c, y(c) - .12, D * e), .1, .26, S, M('#e6e4dc')); s.bar((E, y(E) - .1, -D), (E, y(E) - .1, D), .12, .16, S, M('#6b625a'))
    F = f['s']; g = (X * .3, X - .15); s.quad([(g[0], .9, -Z - .05), (g[1], .9, -Z - .05), (g[1], y(g[1]) - .15, -Z - .05), (g[0], y(g[0]) - .15, -Z - .05)], (0, 0, -1), S, M('#1f7d55')); F.glaze(w * .36, w * .5, 1.3, 2.4, 1, [1], '#e6e4dc', '#5e6d70')
    wins(f, 'wen', w, l, .9, 2.3, 3.6, 1.8, '#d8d8d2'); s.quad([(X, h - .25, -Z + 2.4), (X + 2.1, h - .75, -Z + 2.4), (X + 2.1, h - .75, Z - 2.4), (X, h - .25, Z - 2.4)], (.25, 1, 0), 'rib', R.tone('#6e5148', 'giwa')); s.box((X + .1, BASE, -Z + 2.6), (X + 1.9, h - .7, Z - 2.6), 'plaster', P_('#8e8a80'), step=3); s.bar((X + 2.1, h - .8, -Z + 2.4), (X + 2.1, h - .8, Z - 2.4), .1, .12, S, M('#b9bdbb'))
def greenflat(s, w, l, az, h, wall, roof, o):
    """초록 방수칠을 한 평지붕 집: 회색 콘크리트 옥상 담, 한쪽으로 기울여 세운 태양광, 남서쪽의 낮은 짙은 처마"""
    X, Z = w / 2, l / 2; f = block(s, -X + 1.5, X, -Z, Z, BASE, h, 'plaster', P_('#b9b8b0'), roof); [s.box((a - .0, h - .05, d), (b, h + .45, e), 'plaster', P_('#cfd1ce'), step=4) for a, b, d, e in ((-X + 1.5, -X + 1.68, -Z, Z), (X - .18, X, -Z, Z), (-X + 1.5, X, -Z, -Z + .18), (-X + 1.5, X, Z - .18, Z))]
    wins(f, 'en', w - 1.5, l, 1., 2.2, 3.4, 1.6, '#d8d8d2'); f['s'].slab(0, 1.9, BASE, h + .47, 0, .06, 'redbrick', (.95, .7, .6)); s.box((-X, 2.2, -Z), (-X + 1.6, 2.34, Z), S, M('#3f4448'), step=3); [post(s, -X + .15, d, BASE, 2.2, .1, '#7e8488') for d in (-Z + .3, 0, Z - .3)]
    a, b, d0, d1 = -X + 2.4, X - .8, Z - 4., Z - .7; yy = lambda d: h + 1.35 + .28 * (d1 - d); s.quad([(a, yy(d0), d0), (b, yy(d0), d0), (b, yy(d1), d1), (a, yy(d1), d1)], (0, 1, .28), S, M('#22304a')); s.quad([(a, yy(d0) - .05, d0), (b, yy(d0) - .05, d0), (b, yy(d1) - .05, d1), (a, yy(d1) - .05, d1)], (0, -1, -.28), S, M('#7fa08f'))
    [s.bar((a + (b - a) * i / 3, yy(d0) + .02, d0), (a + (b - a) * i / 3, yy(d1) + .02, d1), .04, .03, S, M('#aab4bd')) for i in range(4)]; [s.bar((a, yy(d) + .02, d), (b, yy(d) + .02, d), .04, .03, S, M('#aab4bd')) for d in (d0, (d0 + d1) / 2, d1)]; [post(s, x, d, h, yy(d) - .04, .1, '#a4abad') for x in (a + .2, b - .2) for d in (d0 + .2, d1 - .2)]

BL = '#5fb4dd'
C = {
 'sinwonA': [(brick3, -18.6, 18.1, 13, 16.5, 57.5, 7., '', ''), (awn, -33.2, 29.8, 2.3, 17, 151.6, 2.3, '', '#e6e9e9'), (giwa, -37.7, 21.5, 7.7, 11.3, 142, 3.2, '#e3e2dc', '#33373b', {}), (lean, -32.4, 22.4, 4., 8., 146, 2.6, '#d5d4cd', '#3c4146', {}), (lean, -44.6, 27.2, 4., 4.4, 142, 2.4, '#d5d4cd', '#3c4146', {}),
   (awn, -55.2, 23.6, 4.6, 4.6, 142, 2.5, '', '#e4e8e8'), (K.tun, -52.4, 18.6, 3.4, 8, 150, 2.4, '#39423f', '#4a5350', {}), (brickflat, -31.4, 8.6, 9.7, 11.4, 146, 3.4, '#eceae4', '#9fd0e4', dict(top='gable', rail='#ecebe6')), (brickflat, -43.3, -.3, 7.2, 13, 141, 3.5, '#e6e5df', '', dict(solar=1, rail='#ecebe6')),
   (awn, -54.5, 2.6, 4., 9, 55, 2.4, '', '#e8e4d4'), (lean, -57., -6.2, 4.4, 6.6, 141, 2.5, '#d8d6ce', '#3f9ddb', {}), (awn, -57.4, -24.6, 2.2, 8, 58, 2.3, '', '#4d5a52')],
 'sinwonB': [(modern, 1.9, 5.7, 10, 17.6, 318, 9.2, '', ''), (K.tun, 15.6, 5.4, 7, 11, 150, 3.7, '#1f5a49', '#2c6a58', {}), (lean, -9.9, -4.6, 6.4, 12.3, 134, 2.5, '#b3a690', BL, {}), (piloti, 3.6, -14.6, 10.2, 15.8, 315, 6.3, '', ''), (teal, 16.6, -25.6, 12.4, 13, 315, 5.7, '', '#5a9a8c'), (brown, 30.7, -39.9, 9, 11.6, 313, 3.9, '', '#4a3f3b', dict(solar=1)),
   (K.tun, 40.3, -34.2, 7.6, 21, 149, 3.4, '#aab8b8', '#c3cdcc', {})],
 'sinwonC': [(tiled, -25., -10.8, 8.4, 10.6, 48, 5.2, '', '#e9ebeb', {}), (tiled, -15.6, -16.4, 8, 8, 135, 5.6, '', '#e9ebeb', dict(red=1, box=1)), (tiled, -13.6, -23.6, 11.6, 12.4, 135, 5.0, '', '#eceeee', dict(red=1)), (awn, -22.8, -28.4, 4, 4.4, 135, 2.4, '', '#e6e9e8'), (awn, -28.4, -20.4, 3., 5., 135, 2.4, '', '#c98f8c'),
   (redgable, .4, -34.8, 9.6, 9.6, 45, 3.2, '', '#9c5c50', {}), (lean, -20.6, -38.6, 4, 6, 130, 2.1, '#8d8e88', '#8b928f', {}), (panel2, 13.9, -50.4, 8.6, 12.6, 328, 6.7, '', ''),
   (pale, -16., -11.3, .1, 14.6, 132.5, 1.3, '#8fc75a', ''), (pale, -6.8, -21.9, .1, 13.6, 146, 1.3, '#8fc75a', ''), (pale, 7., -62.6, .1, 9., 72, 1.3, '#2c2f30', ''), (pale, 15.6, -60., .1, 8.6, 72, 1.3, '#2c2f30', '')],
 'sinwonD': [(brickflat, 33.2, -63.6, 10, 12.6, 53, 3.6, '#d8d6cf', '#8cc6e2', dict(top='gable')), (gable, 40., -70.3, 5.4, 12.6, 57, 3., '#ddd3bf', '#d0492e', {}), (lean, 27.4, -72.2, 3.8, 4.6, 135, 2.4, '#cfd4d3', BL, {}), (redgable, 16.4, -73.8, 8.6, 12.4, 150, 3.3, '', '#d64c2e', dict(rh=2.)), (flat, 23.4, -82.2, 6, 8, 135, 2.8, '#a9a69d', '#7d7b72', {}),
   (brickflat, -7.8, -84.6, 11, 11, 140, 3.7, '', '#6b8876', dict(top='hip')), (lean, .8, -82.4, 5.2, 10.4, 142, 2.9, '#cfcdc4', '#b7aaa6', {}), (gable, 43., -79., 8, 11, 135, 3.3, '#dcdad2', BL, dict(solar=1)), (flat, 57.6, -88., 10.6, 11.6, 135, 3.6, '#c4c2ba', '#a5a49d', {})],
 'sinwonN': [(clipped, -58.4, 65.6, 9.4, 14.6, 309, 2.9, '', '#36343a', {}), (greenflat, -50.2, 54.7, 6.9, 8., 309, 2.75, '', '#6fb49c', {}), (awn, -49., 61.2, 4.2, 4.2, 129, 2.2, '', '#eceeec'), (lean, -59.4, 78.2, 3.5, 3.5, 129, 2.2, '#c9cdca', '#4f9fd8', {}), (awn, -57.4, 75., 1.8, 2.6, 129, 1.9, '', '#e4e2d8'), (lean, -62.8, 61.4, 2., 2.2, 129, 1.9, '#a9aaa5', '#a6a8a4', {})],
 'sinwonE': [(net, -26., -54., 7, 21, 143, 2.8, '', ''), (net, -14.6, -69.7, 6.5, 18, 63, 2.8, '', '')],
}
FAR = dict(sinwonE=(120, 70)); HP = HERE + '/namhangang_sinwon_heights.json'; HT = json.load(open(HP)) if os.path.exists(HP) else {}
def cluster(name, fine):
    s = Shell(fine)
    for i, (kind, e, n, w, l, az, h, wall, roof, *o) in enumerate(C[name]):
        sub = Shell(fine); kind(sub, w, l, az, h, wall, roof, o[0] if o else {}); B.lift(B.crisp(sub.ao(4, 16 if fine else 10, skin=.1)), False); lay(s, sub, e, n, math.radians(az), HT[name][i] if name in HT else 0.)
    return s
def sites():
    J = {k: dict(kit='namhangang-sinwon', s=16600, at=[AT[0], AT[1], 0], feet=[[e, n, az, w, l] for kind, e, n, w, l, az, *_ in q if kind not in (net, awn, pale)], far=FAR.get(k, (240, 150)), ground=True) for k, q in C.items()}
    json.dump(J, open(HERE + '/../../src/sections/namhangang-houses-sinwon.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    if B.args[0] == 'sites': sites()
    else: parts = {f'{k}_{j}': cluster(k, fine) for k in C for j, fine in enumerate((True, False))}; B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()}); sites()
