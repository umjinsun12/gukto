"""남한강 24.7km 뒤 양평 구간의 길가 건물. 묶음마다 표(scripts/assets/<묶음>.txt) 하나를 읽어 public/models/<묶음>-buildings.glb 로 낸다.
  blender -b --factory-startup -P scripts/assets/buildings_namhangang_yangpyeong.py -- public/models/namhangang-okcheon-buildings.glb && node scripts/assets/pack_glb.mjs public/models/namhangang-okcheon-buildings.glb
새재의 saejae-*.txt 도 같은 표이고, 거기서 따로 만든 건물은 buildings_saejae_river.py, buildings_saejae_village.py, buildings_saejae_north.py, buildings_saejae_town.py 에 있다.
표의 줄: 종류 동 북 방위 폭 길이 층(또는 높이) 벽 지붕 꼴 바닥높이 묻는깊이 앞면 길까지거리. T 줄의 노선 거리(m)가 원점이다.
종류: H 집, S 창고, B 상가와 시설, C 차양, A 둥근 비닐·철판 지붕, V 큰 막 지붕, O 둥근 지붕, W 물에 뜬 집, D 물에 뜬 데크, P 여러모 건물, G 유리 원통, Q 수문, J 정자, Y 흰 뾰족 천막, X 한 곳에만 쓰는 모형(벽 칸이 함수 이름)
바닥꼴과 방향, 지붕 색은 2026-12 에 본 참고 자료에서 쟀다. 참고 자료에 보이지 않는 벽 색, 창, 층수, 높이는 어림이다. 간판과 상호는 넣지 않는다."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import buildings_namhangang_homes as H
from buildings_namhangang_homes import B, Shell as Full, M, P_, S, SKIN, at, villa, home, tone, out, opening as deep, canopy, sun, block
from buildings_bukhangang_sangcheon import rows
import buildings_bukhangang_gapyeong as GAP
from buildings_bukhangang_gapyeong import prism
from buildings_saejae_mid import post
from buildings_namhangang_lots import LOTS, rockwall
from buildings_namhangang_park import PARK
from buildings_saejae_river import RIVER
import buildings_saejae_village as VIL
import buildings_saejae_hills as HIL
import buildings_saejae_north as NOR
import buildings_saejae_town as TOWN
import buildings_namhangang_yangpyeong_front as FRONT
import buildings_namhangang_yangpyeong_front2 as FRONT2
import buildings_namhangang_yeoju_front as FRONT3
import buildings_bukhangang_yards as BUK
import buildings_bukhangang_fronts as FRO
import buildings_saejae_fronts as SFR
class Shell(Full):
    """건물마다 lod 를 바꾸는 껍데기. 0 은 길에서 30m 안, 1 은 60m 안, 2 는 그 밖. 멀수록 면을 덜 나누고 창을 깊이 없이 붙인다"""
    lod = 0
    def cuts(s, L, step=1.5): return super().cuts(L, max(step, 2.5)) if s.lod == 0 else [0, .6 / L, 1 - .6 / L, 1] if s.lod == 1 and L > 2.4 else [0, 1]
def opening(F, a, b, y0, y1, fr, dark=True, n=2, sill=True):
    if F.s.lod == 0 and F.s.fine: return deep(F, a, b, y0, y1, fr, dark, n, sill)
    F.rect(a - .07, b + .07, y0 - (.14 if sill else .07), y1 + .07, S, M(fr), .02, flat=True); F.rect(a, b, y0, y1, S, M('#39434a' if dark else '#5a686e'), .045, flat=True); n > 1 and F.s.lod < 2 and F.rect((a + b) / 2 - .03, (a + b) / 2 + .03, y0, y1, S, M(fr), .06, flat=True)
H.opening = opening
HERE = os.path.dirname(os.path.abspath(__file__))
ROOF = {'g': '#7d858d', 'k': '#434a51', 'b': '#3d7fc4', 's': '#86b3d3', 'r': '#a34a3c', 't': '#6f4a3c', 'n': '#37795e', 'w': '#dbe0e6', 'c': '#97948c', 'y': '#a9a083', 'p': '#c9ced2', 'v': '#c3cbca', 'f': '#5d666c', 'z': '#e2e6ea'}
SKIN.update(c='#85817a', v='#aeb8b8')
PANEL = {'g': '#8f9799', 'w': '#b4b7b6', 'd': '#6e5a48', 'c': '#85817a', 's': '#8a847a', 'v': '#a9b4b5', 'y': '#b0a27f', 'b': '#a5977c', 'r': '#7d4a3c', 'k': '#4d5357', 'p': '#a08d85'}
KIND = lambda k, w, l: {'g': 'gable' if l >= w else 'ridge', 'r': 'gable' if l >= w else 'ridge', 'h': 'hip', 'm': 'mono'}.get(k, 'flat')
def roofof(k): return ROOF.get(k, k)
def solar(s, w, l, t, kind, rh):
    """지붕 위 태양광 판. 평지붕이면 받침 위에, 기운 지붕이면 비탈을 따라"""
    a, d = w / 2 - .7, l / 2 - .7; sun(s, -a, a, -d, d, t + (.55 if kind == 'flat' else .2 + rh * .1), t + (.95 if kind == 'flat' else .2 + rh * .9))
def house(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    kind = KIND(k, w, l); n = int(F); h = 3.2 if n == 1 else 2.95 * n; m = min(w, l); rh = {'flat': 0, 'mono': min(1.3, .1 * l)}.get(kind, .2 * m + .2); fr = ('#d0d1ce', '#55585a', '#d6d7d3', '#7b5d47')[i % 4]
    if len(wall) == 1 and n > 1 and i % 3: wall += {'w': 'r', 'b': 'g', 'p': 'w', 'g': 'k', 'y': 'd', 'r': 'b', 'd': 'w'}.get(wall, 'g') if i % 3 == 1 else ''
    if d < 75: front(s, home(s, w, l, y, h, wall, roofof(roof), kind, rh, n, None, i, .5, sink, face, True, n > 1 and i % 2 == 1, fr)[face], w if face in 'sn' else l, i, y, h, n, wall, fr)
    else: villa(s, w, l, y, h, SKIN[wall[0]], roofof(roof), kind, rh, n, None, i, .45, sink)
    if roof == 'p': solar(s, w, l, y + h, kind, rh)
    if kind == 'flat' and n > 1 and m > 6: a = w / 2 - .8; s.box((a - 2.6, y + h, -1.6), (a, y + h + 2.1, 1.4), S, tone(wall[-1]), step=4); s.box((a - 2.75, y + h + 2.1, -1.75), (a + .15, y + h + 2.25, 1.55), S, M('#a5a29b'), step=5)
def house_(s, i, w, l, F, wall, *q):
    if wall[0] == '#': c = chr(0xe000 + int(wall[1:], 16) % 6000); SKIN[c] = wall; wall = c * max(1, int(F))
    house(s, i, w, l, F, wall, *q)
def front(s, F, L, i, y, h, n, wall, fr):
    """앞면이 넓은 집: 빈 벽에 창을 더하고, 셋에 하나는 다른 색 판을 세로로 덧댄다"""
    G = out(F, .045); mid = L * (.64 if i % 2 else .3)
    if L > 9 and i % 3 == 0 and s.lod < 2: c = {'w': 'd', 'b': 'r', 'g': 'w', 'r': 'b', 'p': 'g', 'd': 'k'}.get(wall[0], 'g'); a, b = max(.1, mid - 1.75), min(L - .1, mid + 1.75); [G.rect(p, q, y + .44, y + h - .04, S, tone(c), .0, step=3) for p, q in ((a, mid - 1.25), (mid + 1.25, b))]
    for x, b in (((.4, .8), (.88, .55)) if i % 2 else ((.56, .8), (.1, .5))):
        if L > (10.5 if b > .6 else 13): [opening(G, L * x - b, L * x + b, y + 2.95 * v + .95, y + 2.95 * v + 2.15, fr, n=2 if b > .6 else 1) for v in range(n)]
def shed(s, i, w, l, h, wall, roof, k, y, sink, face, d):
    """창고와 가건물: 골판 벽, 콘크리트 밑단, 여닫는 큰 문과 작은 창, 처마 물받이"""
    roof, _, two = roof.partition('/')  # 색1/색2: 용마루 오른쪽(동쪽) 비탈만 색2
    kind = KIND(k, w, l); m = min(w, l); rh = {'flat': 0, 'mono': min(1.2, .1 * l)}.get(kind, .15 * m + .15); c = ('#8f9799', '#a29f94', '#7d8a92', '#99a1a0')[i % 4] if wall == 'g' else PANEL.get(wall, wall); f = villa(s, w, l, y, h, c, roofof(roof), kind, rh, 1, None, i, .2 if m < 6 else .35, sink, False); near = d < 75
    if roof == 'p': solar(s, w, l, y + h, kind, rh)
    if two: e_ = w / 2 + .3; s.quad([(0, y + h + rh + .2, -l / 2 - .3), (e_, y + h + .2 - .6 * rh / w, -l / 2 - .3), (e_, y + h + .2 - .6 * rh / w, l / 2 + .3), (0, y + h + rh + .2, l / 2 + .3)], (rh, w / 2, 0), S, M(two), step=4)
    if two == '#2f3c58' and s.fine:  # 태양광 판의 칸
        Y = lambda x: y + h + rh + .23 - (rh + .6 * rh / w) * x / e_
        for j in range(n_ := max(2, round(l / 2.2)), -1, -1): t = l * (j / n_ - .5); s.bar((0, Y(0), t), (e_, Y(e_), t), .07, .04, S, M('#aeb6bd'))
        for j in range(5): x = e_ * j / 4; s.bar((x, Y(x), -l / 2), (x, Y(x), l / 2), .07, .04, S, M('#aeb6bd'))
    if roof == 'z':  # 흰 바탕에 짙은 줄이 되풀이되는 큰 지붕
        for j in range(n_ := round(max(w, l) / 2.9)):
            t = max(w, l) * ((j + .5) / n_ - .5)
            for k_ in (-1, 1): e_ = min(w, l) / 2 * k_; a, b = ((t, y + h, e_), (t, y + h + rh, 0)) if w > l else ((e_, y + h, t), (0, y + h + rh, t)); s.bar((a[0], a[1] + .12, a[2]), (b[0], b[1] + .12, b[2]), 1.1, .16, S, M('#6d767d'))
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        F = f[q]; F.rect(-.01, L + .01, y + .3, y + h, S, P_(c, .8), .02, step=3); near and F.slab(-.04, L + .04, y - sink, y + .3, 0, .06, 'concrete', P_('#7d7972'))
        if d < 45 and s.fine and wall not in 'cs': n = max(2, round(L / (.55 if d < 35 else 1.2))); [F.rect(a, a + .05, y + .3, y + h - .05, S, P_(c, .55), .035, flat=True) for a in [L * j / n for j in range(1, n)]]
        G = out(F, .04)
        if q == face:
            if m > 5.5:
                n = max(1, round(L / 13))
                for j in range(n):
                    a = L * (j + .5) / n; b = min(1.9, L / n * .32); H = min(h - .5, 3.7); G.slab(a - b, a + b, y + .02, y + H, 0, .05, S, M('#747c81')); near and [G.slab(a - b, a + b, y + .4 * v, y + .4 * v + .04, .05, .07, S, M('#5d656a')) for v in range(1, int(H / .4)) if s.fine]
                    if near and L / n > 9: G.slab(a + b + .6, a + b + 1.55, y + .05, y + 2.1, 0, .05, S, M('#5c5f61')); opening(G, a - b - 2.2, a - b - .8, y + 1.2, y + 2.2, '#b9bcbb')
            else: a = L * (.3 if i % 2 else .7); G.slab(a - .45, a + .45, y + .05, y + min(2.05, h - .25), 0, .05, S, M(('#5c5f61', '#6a4a38', '#7d8a8c')[i % 3])); near and L > 3.6 and opening(G, L * (.7 if i % 2 else .3) - .5, L * (.7 if i % 2 else .3) + .5, y + 1.1, y + 1.9, '#b9bcbb')
        elif near and L > 5: n = max(1, round(L / 6.5)); z = max(1.2, h - 1.7); [opening(G, L * (j + .5) / n - .7, L * (j + .5) / n + .7, y + z, y + z + .8, '#a9acad') for j in range(n) if (i + j + ord(q)) % 3]
def shop(s, i, w, l, F, wall, roof, k, y, sink, face, d):
    """상가와 시설: 앞면 1층은 큰 유리, 얇은 차양, 나머지 면은 층마다 창"""
    kind = KIND(k, w, l); n = int(F); h = 4. if n == 1 else 3.5 * n; m = min(w, l); rh = 0 if kind == 'flat' else .14 * m + .2; f = villa(s, w, l, y, h, SKIN.get(wall, wall), roofof(roof), kind, rh, 1, None, i, .4, sink, False); near = d < 90; c2 = {'w': '#8d9193', 'r': '#b8a98f', 'g': '#5d6368', 'c': '#9c978d', 'd': '#4d463f', 'b': '#7b5d47', 'y': '#8a7a5a'}.get(wall, '#8d9193')
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        F_ = f[q]; F_.rect(-.02, L + .02, y + .3, y + h, S, tone(wall), .02, step=3)
        if not near: rows(F_, L, y, n, 4., 1.8); continue
        F_.slab(-.05, L + .05, y - sink, y + .45, 0, .07, 'concrete', P_('#7d7972')); G = out(F_, .04); n > 1 and [F_.slab(-.05, L + .05, y + 3.5 * v - .1, y + 3.5 * v + .1, 0, .07, S, M('#a29d94')) for v in range(1, n)]
        if q == face:
            m_ = max(2, round(L / 4.2)); F_.rect(0, L, y + .45, y + 3.2, S, P_(c2, .8), .03, step=3); G.slab(-.1, L + .1, y + 3.15, y + 3.32, 0, 1., S, M('#6d6a66'))
            for j in range(m_):
                a = L * (j + .5) / m_; b = L / m_ * .4
                if (j + i) % 4 == 3: G.slab(a - .55, a + .55, y + .05, y + 2.4, 0, .05, S, M('#4a4d50')); G.rect(a - .4, a + .4, y + .9, y + 2.2, S, M('#39434a'), .06, flat=True)
                else: opening(G, a - b, a + b, y + .55, y + 2.9, '#6a6e71' if i % 2 else '#c5c7c5', n=3, sill=False)
        else: m_ = max(1, round(L / 4.6)); [opening(G, L * (j + .5) / m_ - (.8 if j % 2 else .5), L * (j + .5) / m_ + (.8 if j % 2 else .5), y + 1.2, y + 2.4, '#b5b7b5') for j in range(m_) if (i + j + ord(q)) % 4]
        if n > 1: m_ = max(2, round(L / 3.6)); [opening(G, L * (j + .5) / m_ - .95, L * (j + .5) / m_ + .95, y + 3.5 * v + .95, y + 3.5 * v + 2.4, '#b5b7b5') for v in range(1, n) for j in range(m_)]
        if s.fine: F_.pipe(.3, y, y + h - .2, '#a5a8a7', .05)
    if roof == 'p': solar(s, w, l, y + h, kind, rh)
    if kind == 'flat' and m > 7: a = w * .22; [s.box((x - .7, y + h, z - .5), (x + .7, y + h + 1.1, z + .5), S, P_('#a9adac'), step=4) for x, z in ((a, -l * .2), (a + 1.9 if w > 9 else -a, -l * .2))]
HOOPS = any('bukhangang-y00' in q for q in sys.argv)   # 북한강 0~5km 의 긴 온실은 멀어도 활대를 그린다
def tunnel(s, w, l, y, h, sink, c, end='#b7bcba', n=10):
    """둥근 지붕: 비닐 온실, 철판 창고, 막 구조물. 용마루는 길이 방향"""
    n = n if s.fine else 6; low = .4; P = [(-w / 2, y - sink)] + [(-w / 2 * math.cos(math.pi * i / n), y + h * low + h * (1 - low) * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(w / 2, y - sink)]; d = l / 2
    for (a, p), (b, q) in zip(P, P[1:]): s.quad([(a, p, -d), (b, q, -d), (b, q, d), (a, p, d)], (-(q - p), b - a, 0), S, M(c), step=4); [s.quad([(a, p, z), (b, q, z), (b, y - sink, z), (a, y - sink, z)], (0, 0, m), S, M(end), flat=True) for z, m in ((-d, -1), (d, 1))]
    if s.fine and (l < 31 or s.lod == 0 or HOOPS and not s.bare): m = max(2, round(l / 2)); [s.bar((a * 1.004, p + .05, -d + l * j / m), (b * 1.004, q + .05, -d + l * j / m), .07, .07, S, M('#9aa19f')) for j in range(m + 1) for (a, p), (b, q) in zip(P[1:-1], P[2:-1])]
    s.box((-w * .16, y - sink, -d - .05), (w * .16, y + h * .62, -d + .02), S, M('#8a9190'), skip='b', step=4)
def dome(s, r, y, h, sink, wall, roof):
    """둥근 건물: 유리 벽과 부챗살 지붕"""
    n = 28 if s.fine else 14; A = [(math.cos(2 * math.pi * j / n), math.sin(2 * math.pi * j / n)) for j in range(n)]; prism(s, [(a * r * .94, b * r * .94) for a, b in A], y - sink, y + h - 1.6, SKIN.get(wall, wall), roof)
    for (a, b), (c, e) in zip(A, A[1:] + A[:1]):
        s.quad([(a * r, y + h - 1.7, b * r), (c * r, y + h - 1.7, e * r), (0, y + h, 0), (0, y + h, 0)], (a, 3, b), S, M(roof), step=4); s.quad([(a * r, y + h - 1.75, b * r), (c * r, y + h - 1.75, e * r), (0, y + h - 1.75, 0), (0, y + h - 1.75, 0)], (0, -1, 0), S, M('#8d9296'), step=4); s.fine and s.bar((a * r, y + h - 1.66, b * r), (0, y + h + .05, 0), .1, .08, S, M('#c5d3dc'))
        k = r * .945; s.quad([(a * k, y + .9, b * k), (c * k, y + .9, e * k), (c * k, y + h - 2.4, e * k), (a * k, y + h - 2.4, b * k)], (a + c, 0, b + e), S, M('#46545c'), flat=True)
def glass_drum(s, r, y, h, sink):
    """29.57km 왼쪽 미술관의 둥근 유리 벽. 지점 106 자료: 붉은 벽돌 밑동 위로 풀빛 유리가 네 층쯤, 흰 가는 살, 평지붕. 참고 자료: 지름 24m, 지붕 가운데 유리 천창. 높이는 참고 자료의 각도로 셈한 어림"""
    n = 40 if s.fine else 20; A = [(r * math.cos(math.tau * j / n), r * math.sin(math.tau * j / n)) for j in range(n)]; b = y + h - 17.4; prism(s, A, y - sink, b, '#7e4436', '#7e4436'); prism(s, [(a * .985, c * .985) for a, c in A], b, y + h, '#56808a', '#a7a396')
    for j, ((a, c), (d, e)) in enumerate(zip(A, A[1:] + A[:1])):
        for v in range(6):
            q0, q1 = b + 2.9 * v + .12, b + 2.9 * v + 2.82; s.quad([(a, q0, c), (d, q0, e), (d, q1, e), (a, q1, c)], (a + d, 0, c + e), S, M(('#5d8a93', '#4d7681', '#6d9aa1')[(j * 5 + v * 3) % 7 % 3]), flat=True)
        s.bar((a * 1.004, b, c * 1.004), (a * 1.004, y + h + .5, c * 1.004), .12, .12, S, M('#c3cbc9')); s.bar((a * 1.004, y + h + .3, c * 1.004), (d * 1.004, y + h + .3, e * 1.004), .3, .5, S, M('#cfd3d0'))
        s.fine and [s.bar((a * 1.003, b + 2.9 * v, c * 1.003), (d * 1.003, b + 2.9 * v, e * 1.003), .1, .14, S, M('#b9c3c2')) for v in range(6)]
    prism(s, [(a * .24, c * .5) for a, c in A[::2]], y + h, y + h + .9, '#7f8f90', '#4f8a86')
def gate(s, w, l, y, h, sink):
    """물가의 작은 수문: 트인 콘크리트 기둥 위에 넓은 바닥, 권양기와 짙은 기둥. 자리와 크기는 참고 자료, 바닥이 눈높이보다 1m 쯤 낮은 것과 풀빛 바닥, 짙은 기둥은 지점 115 자료, 나머지는 어림"""
    n = max(2, round(l / 3.4)); C = P_('#a19d93'); [s.box((x - .3, y - sink - 5, z - .45), (x + .3, y + h - .4, z + .45), 'concrete', C, step=2) for x in (-w / 2 + .3, w / 2 - .3) for z in (-l / 2 + .45 + (l - .9) * j / n for j in range(n + 1))]
    s.box((-w / 2, y + h - 1., -l / 2), (w / 2, y + h - .4, l / 2), 'concrete', C, step=3); s.box((-w / 2 - .2, y + h - .4, -l / 2 - .2), (w / 2 + .2, y + h, l / 2 + .2), 'concrete', P_('#8fa399'), step=3)
    for j in range(n): z = -l / 2 + l * (j + .5) / n; s.box((-.08, y - sink - 5, z - l / n * .4), (.08, y + h - 2.2, z + l / n * .4), S, M('#56666b'), step=4); s.box((-.4, y + h, z - .4), (.4, y + h + .8, z + .4), S, M('#5f7f86'), step=4); [s.bar((0, y + h, z + d), (0, y + h + 2.2, z + d), .14, .14, S, M('#33383b')) for d in (-.9, .9)]
    for x in (-w / 2, w / 2): s.bar((x, y + h + .9, -l / 2), (x, y + h + .9, l / 2), .05, .05, S, M('#8b9294')); [post(s, x, -l / 2 + l * j / 6, y + h, y + h + .9, .05, '#8b9294') for j in range(7)]
def pavilion(s, w, l, y, h, sink, roof):
    """정자: 낮은 마루, 네 기둥, 모임지붕"""
    a, b = w / 2, l / 2; s.box((-a * .8, y - sink, -b * .8), (a * .8, y + .4, b * .8), S, M('#7b5f48'), step=3); [post(s, x, z, y + .4, y + h, .18, '#6b4a36') for x in (-a * .72, a * .72) for z in (-b * .72, b * .72)]; t = (0, y + h + a * .62, 0)
    for p, q in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))): s.quad([(p[0], y + h, p[1]), (q[0], y + h, q[1]), t, t], (p[0] + q[0], a, p[1] + q[1]), S, M(roof), step=2); s.quad([(p[0], y + h - .05, p[1]), (q[0], y + h - .05, q[1]), (0, y + h - .05, 0), (0, y + h - .05, 0)], (0, -1, 0), S, M('#6b4a36'))
def raft(s, w, l, y): s.box((-w / 2, y - .5, -l / 2), (w / 2, y + .35, l / 2), S, M('#7a6a56'), step=3)
def awning(s, w, l, y, h):
    """흰 뾰족 천막: 네 기둥, 살짝 휜 네 비탈, 처진 자락. 크기와 자리는 참고 자료, 높이는 어림"""
    a, b = w / 2, l / 2; W = M('#e9ebea'); [post(s, x, z, y - .4, y + h * .84, .09, '#d5d8d7') for x in (-a * .9, a * .9) for z in (-b * .9, b * .9)]; C = [(-a, -b), (a, -b), (a, b), (-a, b)]; e, m, t = y + h * .84, y + h + .15, y + h * 1.55
    for p, q in zip(C, C[1:] + C[:1]):
        n = (p[0] + q[0], a, p[1] + q[1]); k = .42; i, j = (p[0] * k, m, p[1] * k), (q[0] * k, m, q[1] * k)
        s.quad([(p[0], e, p[1]), (q[0], e, q[1]), j, i], n, S, W, step=2); s.quad([i, j, (0, t, 0), (0, t, 0)], n, S, W, flat=True); s.quad([(p[0], e - .02, p[1]), (q[0], e - .02, q[1]), (q[0] * k, m - .02, q[1] * k), (p[0] * k, m - .02, p[1] * k)], (-n[0], -n[1], -n[2]), S, M('#cfd3d2'), step=2); s.quad([(p[0], e - .28, p[1]), (q[0], e - .28, q[1]), (q[0], e, q[1]), (p[0], e, p[1])], (p[0] + q[0], 0, p[1] + q[1]), S, W, flat=True)
def walk(s, C, w, t, floor, side, rail=1.15, gap=2.2, kerb=0.):
    """꺾인 선 C=[(동, 북, 높이)…] 을 따라가는 다리 바닥과 양옆 난간"""
    N = []
    for i in range(len(C)): a, b = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]); N.append(((b[1] - a[1]) / l, -(b[0] - a[0]) / l))
    P = lambda i, k, h=0.: (C[i][0] + N[i][0] * k, C[i][2] + h, C[i][1] + N[i][1] * k); r = w / 2
    for i in range(len(C) - 1):
        s.quad([P(i, -r), P(i, r), P(i + 1, r), P(i + 1, -r)], (0, 1, 0), S, M(floor), step=3); s.quad([P(i, -r, -t), P(i, r, -t), P(i + 1, r, -t), P(i + 1, -r, -t)], (0, -1, 0), S, M('#8b8d8a'), step=4)
        for k in (-r, r):
            q = k / r; s.quad([P(i, k, -t), P(i + 1, k, -t), P(i + 1, k, kerb), P(i, k, kerb)], (N[i][0] * q, 0, N[i][1] * q), S, M(side), step=3)
            if kerb: s.bar(P(i, k, kerb / 2), P(i + 1, k, kerb / 2), .3, kerb, S, M(side))
            if not rail: continue
            a, b = P(i, k * .985), P(i + 1, k * .985); L = math.dist(a, b); m = max(1, round(L / gap)); up = lambda v, h: (v[0], v[1] + h, v[2]); [s.bar(up(a, h), up(b, h), .06 if h > rail - .1 else .035, .06 if h > rail - .1 else .035, S, M('#b9bfc0')) for h in ((rail, rail * .75, rail * .5, rail * .3) if s.fine else (rail, rail * .5))]
            [s.bar(up([a[u] + (b[u] - a[u]) * j / m for u in range(3)], 0), up([a[u] + (b[u] - a[u]) * j / m for u in range(3)], rail), .09, .09, S, M('#a9b0b2')) for j in range(m + 1)]
def overpass(s, w, l, h, y, water):
    """43.38km 여양로 위의 보행 육교. 참고 자료: 폭 3.2m 의 짙은 바닥과 밝은 난간 턱, 양 끝의 풀빛 승강기 탑과 꺾인 계단, 산 쪽으로 이어지는 비탈. 높이와 난간, 기둥, 벽은 어림"""
    u, v = .668, .744; T = 1.9; D = '#6d625a'; E = '#c9ccc9'; walk(s, [(-58.8, 82.8, T), (-39., 104.9, T + .1), (-26.7, 118.3, T + .1)], 3.2, .9, D, E); walk(s, [(-26.7, 118.3, T + .1), (-18., 127.6, T + 1.8), (-9.4, 136.6, T + 3.6)], 3.2, .5, D, E)
    for e, n in ((-59.6, 82.6), (-40.4, 103.4), (-26.7, 118.3)): s.bar((e, -9., n), (e, T - .8, n), 1.1, 1.1, 'concrete', P_('#aaa8a2'))
    for e, n, x, z, q, G in ((-63.6, 83.4, -57.6, 78.6, 1, -7.), (-44.2, 110.7, -39.6, 114.6, -1, -2.7)):   # G: 그 자리의 땅
        def tower():
            s.box((-2.2, G - 1.5, -2.2), (2.2, T + 3.2, 2.2), S, M('#4c6a68'), step=3); s.box((-2.35, T + 3.2, -2.35), (2.35, T + 3.5, 2.35), S, M('#7fa8a0'), step=4); [s.bar((a, G - 1.5, b), (a, T + 3.3, b), .2, .2, S, M('#d3d6d4')) for a in (-2.2, 2.2) for b in (-2.2, 2.2)]; [s.box((-2.24, j, -2.24), (2.24, j + .1, 2.24), S, M('#c3c8c6'), step=5) for j in (0., 1.5, 3., 4.5, T, T + 1.6)]; [s.bar((x, -3., z), (x, T + 3.2, z), .08, .08, S, M('#c3c8c6')) for q in (-.7, .7) for x, z in ((q, -2.24), (q, 2.24), (-2.24, q), (2.24, q))]
        at(s, e, n, 42, tower); top = lambda a, b: (x + u * a - v * b, z + v * a + u * b)
        for (a0, a1), h0, h1, b in (((-3.4, 3.), G - .2, (G + T) / 2, -1.5 * q), ((3., -3.4), (G + T) / 2, T, 1.5 * q)): p, r = top(a0, b), top(a1, b); walk(s, [(*p, h0), (*r, h1)], 2., .35, '#7b726a', E, 1.05, 1.6)
        a, b, c, d = (top(*p) for p in ((2.6, -2.6), (5., -2.6), (5., 2.6), (2.6, 2.6))); [s.quad([(p[0], (G + T) / 2 + k, p[1]) for p in (a, b, c, d)], (0, m, 0), S, M('#7b726a'), step=3) for k, m in ((.02, 1), (-.4, -1))]; g = top(4., 0); s.bar((g[0], G - 1.5, g[1]), (g[0], (G + T) / 2 - .4, g[1]), .7, .7, 'concrete', P_('#aaa8a2'))
def circle(s, w, l, h, y, water):
    """44.30km 왼쪽 회전교차로 가운데의 조형물. 참고 자료: 지름 12m 의 낮은 흰 둘레 턱(북쪽은 트임), 비스듬한 회색 들보, 누운 흰 판 둘, 서 있는 짙은 판 둘의 그림자. 높이는 그림자로 어림"""
    n = 24 if s.fine else 12; W = M('#cfccc2'); pt = lambda r, t: (r * math.sin(t), r * math.cos(t)); y0 = y - .5
    for j in range(n):
        t0, t1 = (math.radians(75 + 215 * k / n) for k in (j, j + 1)); a, b, c, d = pt(6., t0), pt(6., t1), pt(5.1, t1), pt(5.1, t0); q = y + .55
        s.quad([(a[0], q, a[1]), (b[0], q, b[1]), (c[0], q, c[1]), (d[0], q, d[1])], (0, 1, 0), S, W, step=2); [s.quad([(p[0], y0, p[1]), (r[0], y0, r[1]), (r[0], q, r[1]), (p[0], q, p[1])], (k * p[0], 0, k * p[1]), S, W, step=2) for p, r, k in ((a, b, 1), (d, c, -1))]
    s.bar((-2.4, y + 1.6, 1.7), (4.2, y + 1.6, -2.2), .7, .5, S, M('#8f999b'), caps=True); s.bar((-2.2, y0, 1.6), (-2.2, y + h, 1.6), 1.1, .5, S, M('#5b656a'), caps=True); s.bar((2.4, y0, -1.1), (2.4, y + h * .8, -1.1), 1.4, .5, S, M('#5b656a'), caps=True); s.bar((-.4, y + 1.2, 3.), (.3, y + 1.8, 2.), 1.3, .3, S, M('#dcded9'), caps=True); s.bar((.6, y + 1.7, -1.6), (2.2, y + .4, -4.6), 1.1, .3, S, M('#dcded9'), caps=True)
def openroof(s, w, l, h, y, water):
    """하자포 들머리의 상아색 3층 건물. 지점 142 자료: 아래층은 분홍빛, 위 두 층은 상아색, 꼭대기는 가운데가 트인 박공 틀, 가로로 이은 창. 바닥꼴은 참고 자료, 뒤쪽은 어림"""
    a, b = w / 2, l / 2; I, K = '#ddd0a6', '#d3a293'; f = sides_(s, a, b); T = y + 9.9
    for q, L in (('s', w), ('n', w), ('e', l), ('w', l)):
        F = f[q]; F.rect(0, L, y - 1., y + 3.3, S, P_(K), step=3); F.rect(0, L, y + 3.3, T, S, P_(I), step=3); F.slab(-.03, L + .03, y + 3.2, y + 3.45, 0, .08, S, M('#e6dcbb')); G = out(F, .03)
        for v in (1, 2):
            for j in range(m := max(2, round(L / 3.1))): x = L * (j + .5) / m; r = .5 if j == 0 else 1.15; opening(G, x - r, x + r, y + 3.3 * v + 1.1, y + 3.3 * v + 2.6, '#54585a', n=2)
        opening(G, L * .3, L * .7, y + .3, y + 2.5, '#6d7276', n=3)
    s.quad([(-a, T, -b), (a, T, -b), (a, T, b), (-a, T, b)], (0, 1, 0), S, M('#8d8a80'), step=3); R = T + w * .42
    for z in (-b, b): s.box((-a, T, z - .15), (-a + .5, T + 1.5, z + .15), S, M(I)); s.box((a - .5, T, z - .15), (a, T + 1.5, z + .15), S, M(I)); [s.bar((x, T + 1.4, z), (0, R, z), .3, .55, S, M(I)) for x in (-a + .2, a - .2)]; s.box((-a, T, z - .15), (a, T + .5, z + .15), S, M(I))
    for x, q in ((-a + .2, T + 1.4), (a - .2, T + 1.4), (0, R), (-a * .5, (T + 1.4 + R) / 2), (a * .5, (T + 1.4 + R) / 2)): s.bar((x, q, -b), (x, q, b), .3, .35, S, M(I))
    for j in range(1, 6): z = -b + l * j / 6; [s.bar((x, T + 1.4, z), (0, R, z), .22, .3, S, M(I)) for x in (-a + .2, a - .2)]
def sides_(s, a, b):
    F = H.Face; return {'s': F(s, (-a, 0, -b), (1, 0), (0, -1)), 'n': F(s, (a, 0, b), (-1, 0), (0, 1)), 'e': F(s, (a, 0, -b), (0, 1), (1, 0)), 'w': F(s, (-a, 0, b), (0, -1), (-1, 0))}
def rampart(s, w, l, h, y, water):
    """98.0km 오른쪽의 큰 돌 축대와 그 위의 가는 철망 울타리(지점 333 자료). 앞면이 남쪽(-z)을 보고 w 가 길이, h 가 높이"""
    import random
    class Up:
        fine = s.fine
        def quad(_, P, *a, **k): s.quad([(p[0], p[1] + y, p[2]) for p in P], *a, **k)
    n = round(h / .88); rockwall(Up(), random.Random(round(w * 7)), -w / 2, w / 2, lambda x: 0, n, back=.34, tones=('#6f7372', '#5f6464', '#7b7e7b', '#555a5b', '#6c695f', '#747063')); d = n * .34 + .5; m = max(1, round(w / 2.2)); W = M('#aab0ac')
    [s.bar((x, y + h - .3, d), (x, y + h + 1.25, d), .06, .06, S, W) for x in (-w / 2 + w * j / m for j in range(m + 1))]; [s.bar((-w / 2, y + h + q, d), (w / 2, y + h + q, d), .035, .035, S, W) for q in ((.2, .45, .7, .95, 1.2) if s.fine else (.45, 1.2))]
SPECIAL = {'rampart': rampart, 'bridge': overpass, 'circle': circle, 'frame': openroof, **FRONT.SPECIAL, **FRONT2.SPECIAL, **FRONT3.SPECIAL}
def one(s, i, a):
    a = VIL.turned(a); K, e, n, g, w, l, F, wall, roof, k, y, sink, face, d = a[0], *map(float, a[1:7]), *a[7:10], float(a[10]), float(a[11]), a[12], float(a[13])
    s.bare = d > 90; s.lod = 2 if not s.fine else 0 if d < 30 else 1 if d < 60 else 2
    def go():
        if K == 'H': house_(s, i, w, l, F, wall, roof, k, y, sink, face, d)
        elif K == 'S': shed(s, i, w, l, F, wall, roof, k, y, sink, face, d)
        elif K == 'B': shop(s, i, w, l, F, wall, roof, k, y, sink, face, d)
        elif K == 'C':
            canopy(s, w, l, y, F, roofof('f' if roof == 'p' else roof), .25); roof == 'p' and sun(s, -w / 2 + .1, w / 2 - .1, -l / 2 + .1, l / 2 - .1, y + F + .3, y + F + .34)
            l > 14 and [post(s, x, -l / 2 + l * j / 6, y - sink, y + F, .16, '#6d7276') for x in (-w * .3, w * .3) for j in range(1, 6)]
        elif K == 'A': tunnel(s, w, l, y, F, sink, roofof(roof), *([roof] if roof[0] == '#' else []))
        elif K == 'V': tunnel(s, w, l, y, F, sink, '#e4e7e8', '#c9ced2', 16)
        elif K == 'O': dome(s, w / 2, y, F, sink, wall, roofof(roof))
        elif K == 'G': glass_drum(s, w / 2, y, F, sink)
        elif K == 'Q': gate(s, w, l, y, F, sink)
        elif K == 'J': pavilion(s, w, l, y, F, sink, roofof(roof))
        elif K == 'Y': awning(s, w, l, y, F)
        elif K in VIL.KIND: VIL.KIND[K](s, i, w, l, F, wall, roofof(roof), k, y, sink, face, d)
        elif K in NOR.KIND: NOR.KIND[K](s, i, w, l, F, wall, roofof(roof), k, y, sink, face, d)
        elif K == 'X': (SPECIAL | VIL.ONLY | NOR.ONLY | HIL.ONLY | TOWN.ONLY | BUK.ONLY | FRO.ONLY | SFR.ONLY)[wall](s, w, l, F, y, y - sink)
        elif K == 'D': raft(s, w, l, y); s.box((-w / 2 - .02, y + .35, -l / 2 - .02), (w / 2 + .02, y + .42, l / 2 + .02), S, M(roofof(roof) if roof != 't' else '#7b5f48'), step=3)
        elif K == 'W':
            raft(s, w + 2.4, l + 2.4, y); villa(s, w, l, y + .35, 2.7 if F < 2 else 5.4, PANEL.get(wall, '#a9acab'), roofof(roof), KIND(k, w, l), .16 * min(w, l), 1, None, i, .4, .2, True)
    at(s, e, n, g, go)
def table(name):
    T = {}
    for q in open(f'{HERE}/{name}.txt'):
        a = q.split()
        if a[0] == 'T': T[a[1]] = cur = []
        else: cur.append(a)
    return T
def earcap(s, R, y, c, up=1):
    """오목한 바닥꼴도 맞게 덮는 지붕. 볼록한 귀부터 잘라 낸다. R 은 시계 반대 방향"""
    P = list(R); X = lambda a, b, q: (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])
    while len(P) > 2:
        for i in range(len(P)):
            a, b, q = P[i - 1], P[i], P[(i + 1) % len(P)]
            if X(a, b, q) > 1e-6 and not any(X(a, b, r) > 0 and X(b, q, r) > 0 and X(q, a, r) > 0 for r in P if r not in (a, b, q)): break
        else: i = 0
        a, b, q = P[i - 1], P[i], P[(i + 1) % len(P)]; s.quad([(a[0], y, a[1]), (b[0], y, b[1]), (q[0], y, q[1]), (a[0], y, a[1])], (0, up, 0), S, c, flat=True); P.pop(i)
GAP.cap = lambda s, R, y, c, up=1: earcap(s, R, y, c, up)
def poly(s, i, a):
    """여러모 건물: 높이와 벽, 지붕, 꼭짓점(동,북)"""
    y, sink, d, h = map(float, a[1:5]); s.lod = 0 if s.fine and d < 12 else 1 if s.fine and d < 60 else 2; R = [tuple(map(float, p.split(','))) for p in a[7:]]
    if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(R, R[1:] + R[:1])) < 0: R.reverse()
    if a[5][0] == '@': FRONT.ring(s, R, a[5][1:], y, y - sink); return
    n = max(1, round(h / 3.8)); k = len(s.f); W = prism(s, R, y - sink, y + h, SKIN.get(a[5], a[5]), '#46515c' if a[6] == 'p' else roofof(a[6]))
    for F, L in W:
        F.slab(-.05, L + .05, y - sink, y + .4, 0, .08, 'concrete', P_('#7d7972')); F.slab(-.05, L + .05, y + h - .7, y + h + .35, 0, .1, S, tone(a[5], .9)); m = max(1, round(L / 4.4))
        G = out(F, .03); b_ = L / m * .41
        for v in range(n if L > 3 else 0):
            for j in range(m):
                x_ = L * (j + .5) / m; q0, q1 = (y + .35, y + 3.1) if v == 0 else (y + 3.8 * v + 1.05, y + 3.8 * v + 2.75)
                if (j + v + i) % 5 == 4 and L > 12: G.rect(x_ - b_, x_ + b_, q0, q1, S, tone(a[5], .82), .02, flat=True)
                else: opening(G, x_ - b_, x_ + b_, q0, q1, '#6f777b', n=3 if s.fine else 1, sill=False)
            v and s.lod < 2 and F.slab(0, L, y + 3.8 * v - .06, y + 3.8 * v + .06, 0, .05, S, M('#a9adad'))
def footbridge(s):
    """26.74km 큰길 위의 보행 육교. 참고 자료: 풀빛 바닥의 선, 폭 3m, 양쪽으로 벌어진 강철 아치와 두 개의 가로대, 남쪽의 굽은 내리막. 지점 96 자료: 바닥과 아치 꼭대기의 높이. 어림: 북쪽 오르막의 기울기, 기둥, 난간 살"""
    s.lod = 1; C = [(-5.8, -4.3, .15), (-2.9, -17., 2.4), (.3, -33.4, 3.1), (3.6, -48.5, 2.9), (5.1, -55.3, 2.6), (5.9, -58.9, 2.2), (9.5, -63.5, 1.2), (13.5, -69., .1), (17.5, -78., -1.3)]; ST = M('#9aa1a4'); N = []
    for i, (e, n, y) in enumerate(C): a, b = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]); N.append(((b[1] - a[1]) / l, -(b[0] - a[0]) / l))
    P = lambda i, k: (C[i][0] + N[i][0] * k, C[i][2], C[i][1] + N[i][1] * k)
    for i in range(len(C) - 1):
        a, b, c, d = P(i, -1.5), P(i, 1.5), P(i + 1, 1.5), P(i + 1, -1.5); dn = lambda p, h: (p[0], p[1] - h, p[2]); s.quad([a, b, c, d], (0, 1, 0), S, M('#3a6f62'), step=2); s.quad([dn(p, .5) for p in (a, b, c, d)], (0, -1, 0), S, M('#6d7477'), step=3)
        for p, q, k in ((a, d, -1), (b, c, 1)):
            s.quad([dn(p, .5), dn(q, .5), q, p], (N[i][0] * k, 0, N[i][1] * k), S, ST, step=3); m = max(1, round(math.dist(p, q) / (.18 if s.fine else 2.))); up = lambda v, h: (v[0], v[1] + h, v[2])
            [s.bar(up(p, h), up(q, h), .05, .05, S, ST) for h in (.12, 1.2)]; [s.bar(up([p[u] + (q[u] - p[u]) * j / m for u in range(3)], .1), up([p[u] + (q[u] - p[u]) * j / m for u in range(3)], 1.2), .025 if j % 10 else .06, .025 if j % 10 else .06, S, ST) for j in range(m + 1)]
    A, Z = (-3.2, -17., 1.9), (4.4, -52.5, 2.3); L = math.hypot(Z[0] - A[0], Z[1] - A[1]); nx, nz = (Z[1] - A[1]) / L, -(Z[0] - A[0]) / L; m = 16 if s.fine else 8; top = {}
    for k in (-1, 1):
        q = [(A[0] + (Z[0] - A[0]) * j / m + nx * k * (1.6 + 2.7 * math.sin(math.pi * j / m)), 2.1 + 7. * math.sin(math.pi * j / m), A[1] + (Z[1] - A[1]) * j / m + nz * k * (1.6 + 2.7 * math.sin(math.pi * j / m))) for j in range(m + 1)]; top[k] = q
        [s.bar(a, b, .32, .32, S, M('#a5abad')) for a, b in zip(q, q[1:])]
        for j in range(2, m - 1, 1 if s.fine else 2): c = q[j]; s.bar(c, (A[0] + (Z[0] - A[0]) * j / m + nx * k * 1.5, 2.6, A[1] + (Z[1] - A[1]) * j / m + nz * k * 1.5), .06, .06, S, ST)
    [s.bar(top[-1][j], top[1][j], .16, .16, S, ST) for j in (m // 3, m * 2 // 3)]
    for e, n, y in ((-3., -16.5, 1.9), (4.2, -52., 2.3)): [s.bar((e + nx * k, y, n + nz * k), (e + nx * k, -5., n + nz * k), .6, .6, 'concrete', P_('#a9a7a1')) for k in (-1., 1.)]
def tile(name, t):
    def f(fine):
        s = Shell(fine)
        for i, a in enumerate(TABLES[name][t]): (poly if a[0] == 'P' else one)(s, i, a)
        if t == '26740': footbridge(s)
        return VIL.even(s) if name in ('saejae-village', 'saejae-hills', 'saejae-north', 'saejae-town', 'saejae-youngsin') or name.startswith('bukhangang') else s
    return f
NAME = os.environ.get('KIT') or os.path.basename(B.args[0]).replace('-buildings.glb', '') if B.args else 'namhangang-okcheon'
TABLES = {NAME: table(NAME)}
SET = tuple((f'y{t}', tile(NAME, t), 4, .1) for t in TABLES[NAME]) + LOTS.get(NAME, ()) + BUK.LOTS.get(NAME, ()) + RIVER.get(NAME, ()) + VIL.LOTS.get(NAME, ()) + HIL.LOTS.get(NAME, ()) + (PARK if NAME == 'namhangang-hajapo' else ())
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(dist, 32 if fine else 24, skin=skin)), False) for k, f, dist, skin in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
