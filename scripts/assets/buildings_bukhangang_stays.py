"""북한강 16.0, 17.0, 44.5, 50.5, 64.0km 길가 건물. 바닥꼴과 지붕은 2026-12 참고 자료, 벽과 창은 참고 자료(16.0km 2025년 11월, 17.0km 2026년 8월, 44.5, 50.5, 64.0km 2025년 4월)를 따랐다. 높이와 길에서 보이지 않는 벽은 어림이다. 상호, 간판 글자, 현수막은 넣지 않는다.
  blender -b --factory-startup -t 4 -P scripts/assets/buildings_bukhangang_stays.py -- public/models/bukhangang-stays-buildings.glb && node scripts/assets/pack_glb.mjs public/models/bukhangang-stays-buildings.glb
원점은 앞에서 볼 때 왼쪽 앞 모서리, x 는 오른쪽, d 는 뒤, y 는 길에서 잰 높이. 자리는 src/core/bukhangang-at.ts"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buildings_namhangang import B
from buildings_bukhangang_shops import Shell, M, P_, S, block, hip, post, rails, win, parapet
from buildings_bukhangang import ridge, peak, sides
def flat(s, x0, x1, d0, d1, y, k, c, sof='#77756f'): s.box((x0, y, d0), (x1, y + k, d1), S, P_(c), step=4); s.box((x0, y - .03, d0), (x1, y, d1), S, M(sof), step=5)
def bal(F, a, b, y, c, k=.9, g='#4a565c', h=2.2, n=3, fr='#dfe1df'):
    """창과 그 앞의 얕은 발코니"""
    win(F, a + .3, b - .3, y + .05, y + h, n, fr, g); F.slab(a, b, y - .15, y, 0, k, S, P_('#d8d9d5')); F.slab(a, b, y + .95, y + 1.02, k - .06, k, S, M(c)); F.slab(a, b, y + .1, y + .15, k - .05, k, S, M(c)); m = max(2, round((b - a) / (.22 if F.s.fine else 1.2)))
    [F.slab(a + (b - a) * i / m, a + (b - a) * i / m + .035, y + .1, y + .95, k - .05, k - .02, S, M(c)) for i in range(m)]
def side(f, L, Y, tall, keys='ew', st=2.8, fr='#dfe1df', g='#4a565c'): [win(f[k], x, x + 1.3, Y + st * h + .95, Y + st * h + 2.1, 2, fr, g) for k in keys for h in range(tall) for x in ((L * .2, L * .65) if L < 13 else (L * .12, L * .45, L * .78))]
def stair(s, x0, x1, d0, d1, y0, y1, c):
    """d0(낮은 쪽)에서 d1 로 오르는 바깥 계단"""
    n = max(4, round((y1 - y0) / .19)); g = (d1 - d0) / n; [s.box((x0, y0 + (y1 - y0) * (i + 1) / n - .05, d0 + g * i), (x1, y0 + (y1 - y0) * (i + 1) / n, d0 + g * (i + 1)), S, M(c), flat=True) for i in range(n)]
    for x in (x0, x1): s.bar((x, y0, d0), (x, y1, d1), .06, .24, S, M(c)); [s.bar((x, y0 + h, d0), (x, y1 + h, d1), .05, .05, S, M(c)) for h in (.5, .95)]; [s.bar((x, y0 + (y1 - y0) * i / 5, d0 + (d1 - d0) * i / 5), (x, y0 + (y1 - y0) * i / 5 + .95, d0 + (d1 - d0) * i / 5), .05, .05, S, M(c)) for i in range(6)]
# ── 17.0km 왼쪽: 덩굴 비탈 위의 흰 4층 건물 두 채
def white170(s, W, D, Y, roof='#9b4a40'):
    w_ = '#dcddd9'; f = block(s, 0, W, 0, D, Y - 2., Y + 10.7, S, P_(w_), roof); a = f['s']; parapet(s, -.1, W + .1, -.1, D + .1, Y + 10.6, .5, w_); s.quad([(.2, Y + 10.74, .2), (W - .2, Y + 10.74, .2), (W - .2, Y + 10.74, 2.4), (.2, Y + 10.74, 2.4)], (0, 1, 0), S, M('#8f9496'), flat=True)
    n = round(W / 1.3); win(a, .5, W - .5, Y + .15, Y + 2.35, n, '#c9ccca', '#3b474e'); m = 4; b = W / m
    for h in range(3):
        y = Y + 2.75 + 2.65 * h
        for i in range(m): a.slab(b * i + .35, b * (i + 1) - .35, y + .12, y + 2.2, 0, .03, S, M('#5a6266')); win(a, b * i + .9, b * (i + 1) - .5, y + .15, y + 2.05, 3, '#e4e6e4', '#41616a'); a.slab(b * i + .35, b * (i + 1) - .35, y + .05, y + .95, .3, .36, S, M(('#7fa5a0', '#8f8c96')[(i + h) % 2])); a.slab(b * i + .3, b * (i + 1) - .3, y + .95, y + 1.02, .27, .39, S, M('#3c4042'))
        a.slab(0, W, y - .3, y + .05, 0, .4, S, P_(w_))
    [a.slab(x, x + .3, Y + 2.4, Y + 10.6, 0, .4, S, P_(w_), skip='tb') for x in [b * i - (.15 if i else 0) - (.15 if i == m else 0) for i in range(m + 1)]]; side(f, D, Y, 4, 'ew', 2.65); return f
def pension170(fine):
    """17.00km 왼쪽 남쪽 채: 유리로 된 아래층, 위 세 층의 들어간 발코니, 앞마당의 얕은 단과 파란 물놀이 못(2026년 8월)"""
    s = Shell(fine); Y = Y17; W = 21.5; white170(s, W, 9.7, Y); s.box((-.4, Y - 2.4, -6.8), (W + 1, Y + .05, 0), 'concrete', P_('#a9a7a1'), step=3); s.box((3, Y, -6), (16, Y + .55, -2.2), S, P_('#4f9fc0'), step=5); s.quad([(3.3, Y + .57, -5.7), (15.7, Y + .57, -5.7), (15.7, Y + .57, -2.5), (3.3, Y + .57, -2.5)], (0, 1, 0), S, M('#5fb4cf'), flat=True)
    rails(s, [(-.3, -.2), (-.3, -6.7), (W + .9, -6.7)], Y + .05, .95, '#5a4a40', gap=.3 if fine else 1.6, k=.05); return s
def pension171(fine):
    """17.04km 왼쪽 북쪽 채와 두 채를 잇는 계단실 탑"""
    s = Shell(fine); Y = Y17; W = 19.8; white170(s, W, 9., Y); f = block(s, -6.6, -2.4, -.6, 3.6, Y - 2., Y + 12.4, S, P_('#dcddd9'), '#8f9496'); win(f['s'], 1.2, 2.8, Y + 1., Y + 11., 1, '#c9ccca', '#4a6a72', (1,) * 7); g = block(s, -2.4, 0, 1.4, 6.4, Y - 2., Y + 9.4, S, P_('#cfd0cc'), '#8f9496'); [win(g['s'], .3, 2.1, Y + 2.7 * h + .5, Y + 2.7 * h + 2.2, 2, '#c9ccca', '#4a565c') for h in range(3)]; return s
# ── 16.0km 오른쪽: 찻길 아래 낮은 터의 마을
def brick160(fine):
    """15.99km 오른쪽 붉은 벽돌 이층과 검은 급한 박공"""
    s = Shell(fine); Y = Y16; W, D = 10., 20.; f = block(s, 0, W, 0, D, Y - 1.5, Y + 5.2, S, P_('#74432f')); peak(s, 0, W / 2, W, 0, D, Y + 5.2, Y + 8.4, Y + 5.2, M('#6c3d2c'), '#34363a', '#2c2e31', .5); a = f['s']
    [win(a, x, x + 2., y, y + 1.4, 2, '#d9d6cf') for x in (1., 6.6) for y in (Y + .9, Y + 3.5)]; win(a, 4., 6., Y + .1, Y + 2.3, 2, '#d9d6cf'); [win(f[k], x, x + 1.8, y, y + 1.4, 2, '#d9d6cf') for k in 'ew' for x in (2., 7., 12., 16.5) for y in (Y + .9, Y + 3.5)]; s.box((1, Y + 2.5, -1.6), (9, Y + 2.65, 0), S, P_('#cfc9bd'), step=4)
    if fine: [F.slab(0, L, Y + .3 * i, Y + .3 * i + .02, 0, .008, S, M('#8a5a48')) for F, L in ((a, W), (f['w'], D), (f['e'], D)) for i in range(1, 17)]
    return s
def shed160(fine):
    """15.97km 오른쪽 검은 테를 두른 긴 회색 단층"""
    s = Shell(fine); Y = Y16; W, D = 23., 9.6; f = block(s, 0, W, 0, D, Y - 1.5, Y + 3., S, P_('#6d6f70')); s.box((-.6, Y + 2.9, -1.2), (W + .6, Y + 3.5, D + .4), S, P_('#3a3c3e'), step=3); s.quad([(-.4, Y + 3.53, -1), (W + .4, Y + 3.53, -1), (W + .4, Y + 3.53, D + .2), (-.4, Y + 3.53, D + .2)], (0, 1, 0), 'rib', M('#8d9294'), step=4); [win(f['s'], .8 + 3.7 * i, 3.6 + 3.7 * i, Y + .2, Y + 2.4, 3, '#2c2e30') for i in range(6)]; side(f, D, Y, 1); return s
def flats160(fine, W=20., D=14.4):
    """16.0km 오른쪽 옅은 분홍빛 4층: 층마다 긴 띠창, 붉은 기와를 두른 처마"""
    s = Shell(fine); Y = Y16; H = 11.6; c = '#c3b0a4'; f = block(s, 0, W, 0, D, Y - 1.5, Y + H, S, P_(c), '#9a9c9b'); q = .9
    for a, b, n in ((((-q, -q), (W + q, -q)), ((.3, .3), (W - .3, .3)), (0, .6, -1)), (((W + q, -q), (W + q, D + q)), ((W - .3, .3), (W - .3, D - .3)), (1, .6, 0)), (((W + q, D + q), (-q, D + q)), ((W - .3, D - .3), (.3, D - .3)), (0, .6, 1)), (((-q, D + q), (-q, -q)), ((.3, D - .3), (.3, .3)), (-1, .6, 0))):
        s.quad([(a[0][0], Y + H - .3, a[0][1]), (a[1][0], Y + H - .3, a[1][1]), (b[1][0], Y + H + 1.1, b[1][1]), (b[0][0], Y + H + 1.1, b[0][1])], n, 'rib', M('#a03a3c'), step=3); s.quad([(b[0][0], Y + H, b[0][1]), (b[1][0], Y + H, b[1][1]), (b[1][0], Y + H + 1.1, b[1][1]), (b[0][0], Y + H + 1.1, b[0][1])], (-n[0], 0, -n[2]), S, M('#8d8f8e'), step=5)
    s.box((-q, Y + H - .36, -q), (W + q, Y + H - .3, D + q), S, M('#d5cfc6'), step=5); s.box((W * .4, Y + H, D * .4), (W * .62, Y + H + 2.6, D * .7), S, P_(c), step=4)
    for k, L in (('s', W), ('n', W), ('e', D), ('w', D)):
        for h in range(4): n = int(L / 3.3); [win(f[k], .6 + (L - .8) / n * i, .6 + (L - .8) / n * (i + 1) - .5, Y + 2.85 * h + .95, Y + 2.85 * h + 2.25, 3, '#e4e2dd', '#4b5358') for i in range(n)]
    return s
def flats161(fine): return flats160(fine, 12.8, 21.4)
def orange160(fine):
    """15.94km 오른쪽 주황 기와 단층집과 어두운 곁채"""
    s = Shell(fine); Y = Y16; f = block(s, 0, 10, 9, 18, Y - 1.5, Y + 3., S, P_('#b9a88f')); hip(s, 0, 10, 9, 18, Y + 3., 2.2, '#c2612f', .7, 1., rib=False); side(f, 9, Y, 1, 'swen'); g = block(s, .4, 9.6, 0, 8.6, Y - 1.5, Y + 2.7, S, P_('#7a4a3c')); peak(s, .4, 5, 9.6, 0, 8.6, Y + 2.7, Y + 4.3, Y + 2.7, M('#7a4a3c'), '#4a3f3a', '#4a3f3a', .5); win(g['s'], 3., 6.4, Y + .9, Y + 2.1, 3, '#dfdcd5'); return s
def red160(fine):
    """15.98km 오른쪽 붉은 지붕 단층집"""
    s = Shell(fine); Y = Y16; f = block(s, 0, 9, 0, 9, Y - 1.5, Y + 2.9, S, P_('#b3a693')); hip(s, 0, 9, 0, 9, Y + 2.9, 2., '#93402f', .6, 1., rib=False); side(f, 9, Y, 1, 'swen'); return s
def box160(fine):
    """16.0km 오른쪽 안쪽의 새 갈색 이층 상자"""
    s = Shell(fine); Y = Y16; W, D = 19., 10.; f = block(s, 0, W, 0, D, Y - 1.5, Y + 6.8, S, P_('#6f4d47'), '#6a6c6d'); parapet(s, -.05, W + .05, -.05, D + .05, Y + 6.7, .4, '#6a4943'); [win(f['s'], x, x + 4.2, y, y + 1.8, 4, '#26282a', '#3b4a54') for x in (1.4, 7.2, 13.) for y in (Y + .7, Y + 4.)]; [win(f[k], x, x + 2.4, y, y + 1.7, 3, '#26282a', '#3b4a54') for k in 'ewn' for x in (1.4, 6.) for y in (Y + .8, Y + 4.)]; return s
# ── 44.5km 오른쪽: 덤불 비탈 위의 집들
def dark445(fine):
    """44.45km 오른쪽 어두운 이층집: 앞으로 얇게 나온 큰 지붕판, 위층의 깊은 발코니, 갈색 벽돌벽과 큰 유리"""
    s = Shell(fine); Y = Y44; W, D = 22.4, 10.5; f = block(s, 0, W, 0, D, Y - 2., Y + 2.9, S, P_('#5b4a40')); a = f['s']; [win(a, x, x + 3.4, Y + .2, Y + 2.4, 3, '#26282a', '#5f7f90') for x in (1., 6., 11., 17.)]; g = block(s, 0, W, 2.6, D, Y + 2.9, Y + 6., S, P_('#6a5344')); b = g['s']; win(b, .6, 5.6, Y + 3.2, Y + 5.6, 4, '#26282a', '#7f9db0'); [win(b, x, x + 3.6, Y + 3.1, Y + 5.5, 3, '#26282a', '#33393c') for x in (7.6, 12.4, 17.6)]
    s.box((-.2, Y + 2.8, -.3), (W + .2, Y + 3.05, 2.6), S, P_('#3b3734'), step=4); rails(s, [(-.1, 2.5), (-.1, -.2), (W + .1, -.2), (W + .1, 2.5)], Y + 3.05, .95, '#1f2122', gap=.25 if fine else 1.6, k=.04)
    q = [(-1.8, Y + 6.9, -1.6), (W + 1.8, Y + 6.1, -1.6), (W + 1.8, Y + 6.1, D + .8), (-1.8, Y + 6.9, D + .8)]; s.quad([(x, y + .25, d) for x, y, d in q], (0, 1, 0), S, P_('#4a4c4e'), step=3); s.quad(q, (0, -1, 0), S, M('#3a332e'), step=4); [s.bar(tuple(p + (0, .12, 0)[i] for i, p in enumerate(q[k])), tuple(p + (0, .12, 0)[i] for i, p in enumerate(q[(k + 1) % 4])), .06, .26, S, M('#2c2a29')) for k in range(4)]
    s.quad([(0, Y + 6., 2.6), (W, Y + 6., 2.6), (W, Y + 6.15, 2.6), (0, Y + 6.85, 2.6)], (0, 0, -1), S, P_('#6a5344'), flat=True); [post(s, x, -.1, Y + 3., Y + 6.3 + .4 * (1 - x / W), .16, '#3b3734') for x in (.2, W * .33, W * .66, W - .2)]; [win(g[k], 2., 4.4, Y + 3.8, Y + 5.2, 2, '#26282a') for k in 'ew']; return s
def white445(fine):
    """44.42km 오른쪽 흰 상자꼴 집"""
    s = Shell(fine); Y = Y44; f = block(s, 0, 21, 0, 12, Y - 2., Y + 3.2, S, P_('#d3d4d0'), '#c3c5c3'); g = block(s, 5, 18, 2, 12, Y + 3.2, Y + 6.4, S, P_('#dcddd9'), '#c9cbc9'); parapet(s, 0, 21, 0, 12, Y + 3.1, .4, '#d3d4d0'); parapet(s, 5, 18, 2, 12, Y + 6.3, .4, '#dcddd9'); [win(f['s'], x, x + 4., Y + .2, Y + 2.5, 4, '#3a3d3f', '#5a6e78') for x in (1., 7., 14.)]; [win(g['s'], x, x + 3.4, Y + 3.7, Y + 5.7, 3, '#3a3d3f', '#5a6e78') for x in (1., 8.)]; side(f, 12, Y, 1); return s
def low(s, W, D, Y):
    f = block(s, 0, W, 0, D, Y - 2., Y + 3.2, S, P_('#56524e')); flat(s, -.9, W + .9, -1.4, D + .6, Y + 3.2, .45, '#3a3b3c', '#54463c'); n = max(2, int(W / 3.6)); [win(f['s'], .6 + (W - .8) / n * i, .6 + (W - .8) / n * (i + 1) - .6, Y + .15, Y + 2.6, 3, '#26282a', '#52656f') for i in range(n)]; side(f, D, Y, 1, 'ewn'); return s
def low445(fine): """44.40km 오른쪽 새로 지은 어두운 납작 지붕 단층(2026-12 참고 자료)"""; return low(Shell(fine), 16.1, 11.9, Y44b)
def low446(fine): """44.39km 오른쪽 작은 납작 지붕 단층"""; return low(Shell(fine), 11.6, 8.1, Y44b)
# ── 50.5km 오른쪽: 길가 숙박 건물들
def black505(fine):
    """50.50km 오른쪽 검은 3층: 층마다 흰 띠와 흰 기둥, 가운데 솟은 검은 박공의 아치 창, 지붕의 흰 작은 박공들"""
    s = Shell(fine); Y = Y50; W, D = 24.5, 13.; K, L = '#25272d', '#dfe0dc'; f = block(s, 0, W, 0, D, Y - 1.5, Y + 8.8, S, P_(K)); a = f['s']; a.slab(0, W, Y - .1, Y + 1.1, 0, .05, S, M('#1d1f23')); a.slab(0, W, Y + 1.1, Y + 2.7, 0, .35, S, P_(L)); win(a, 11.4, 21.6, Y + 1.5, Y + 2.5, 8, '#d9dbd8', '#6a7a80')
    for i in range(7): x = W / 6 * i; a.slab(max(0, x - .16), min(W, x + .16), Y + 2.7, Y + 8.6, 0, 1.0, S, P_(L), skip='tb')
    for h in range(2):
        y = Y + 3. + 2.9 * h; a.slab(0, W, y - .28, y, 0, 1.05, S, P_(L))
        for i in range(6): x = W / 6 * i; win(a, x + .9, x + 3.2, y + .2, y + 2.2, 3, '#e9eae7', '#4f7276'); a.slab(x + .16, x + W / 6 - .16, y + .85, y + .93, .92, .98, S, M('#15171a')); [a.slab(x + .16 + .25 * j, x + .2 + .25 * j, y, y + .85, .93, .96, S, M('#15171a')) for j in range(15) if fine or j % 5 == 0]
    a.slab(0, W, Y + 8.55, Y + 8.85, 0, 1.15, S, P_(L)); ridge(s, 0, W, 0, D, Y + 8.8, 2.3, '#33353b', M(K), L, .5)
    peak(s, 8.6, 12.6, 16.6, -.35, D * .5, Y + 10.6, Y + 12.2, Y + 10.6, M(K), '#33353b', L, .25); s.box((8.6, Y + 8.8, -.35), (16.6, Y + 10.6, D * .5), S, P_(K), skip='tb', step=4)
    q = lambda x0, x1, y0, y1, c=L, d=-.4: s.quad([(x0, y0, d), (x1, y0, d), (x1, y1, d), (x0, y1, d)], (0, 0, -1), S, M(c), flat=True)
    for x0, x1, y0, y1 in ((9.5, 10.9, 9.4, 10.1), (14.3, 15.7, 9.4, 10.1), (9.9, 11.3, 10.5, 11.1), (13.9, 15.3, 10.5, 11.1), (11.7, 13.5, 9.4, 10.6)): q(x0, x1, Y + y0, Y + y1); q(x0 + .12, x1 - .12, Y + y0 + .12, Y + y1 - .12, '#5a6870', -.42)
    for i in range(4 if fine else 2): q(11.7 + .22 * (i + 1), 13.5 - .22 * (i + 1), Y + 10.6 + .13 * i, Y + 10.73 + .13 * i)
    for x in (1.6, 5.2, 18.6, 22.2): peak(s, x - .8, x, x + .8, .4, 3.4, Y + 9.8, Y + 10.7, Y + 9.8, M(L), '#8d9294', L, .15); s.box((x - .8, Y + 8.9, .4), (x + .8, Y + 9.8, 3.4), S, P_(L), skip='tb', step=5); q(x - .45, x + .45, Y + 9.15, Y + 9.9, '#4f5d64', .38)
    side(f, D, Y + 2.8, 2); return s
def stone505(fine):
    """50.52km 오른쪽 길가의 돌무늬 단층과 그 위 유리방, 초록 처마, 흰 덮개를 씌운 바깥 계단. 뒤의 흰 4층 박공 건물까지"""
    s = Shell(fine); Y = Y50; W, D = 8.5, 5.; f = block(s, 0, W, 0, D + 6.5, Y - 1.2, Y + 3.5, S, P_('#aeb4b8')); a = f['s']; g = '#8c9398'
    for x0, x1 in ((0, .7), (2.9, 3.4), (5.3, 5.8), (7.9, W)):
        for i in range(8 if fine else 0): a.slab(x0 + .03, x1 - .03, Y + .3 * i + .02, Y + .3 * i + .27, 0, .04, S, M((g, '#9aa1a5', '#7f868b')[(i + int(x0)) % 3]))
    for x0, c, y0 in ((3.5, '#7d8f92', .7), (5.9, '#3f9f86', 0)):
        a.rect(x0, x0 + 1.7, Y + y0, Y + 1.9, S, M(c), .03, flat=True); m = 6 if fine else 3; [a.rect(x0 + .85 * (1 - (1 - ((i + .5) / m) ** 2) ** .5), x0 + 1.7 - .85 * (1 - (1 - ((i + .5) / m) ** 2) ** .5), Y + 1.9 + .85 * i / m, Y + 1.9 + .85 * (i + 1) / m, S, M('#5a6a6e'), .03, flat=True) for i in range(m)]
    s.box((5.6, Y + 2.2, -.9), (W + .1, Y + 2.3, 0), S, M('#3f8f88'), step=5); s.box((-.05, Y + 3.45, -.1), (W + .1, Y + 3.7, D + .1), S, P_('#8f9498'), step=5); h = block(s, .1, W - .1, 0, D, Y + 3.7, Y + 6.4, S, P_('#5b6267')); win(h['s'], .1, W - .3, Y + 4.7, Y + 6.3, 5, '#d5d8d6', '#a9b2b3'); [win(h[k], .2, D - .2, Y + 4.7, Y + 6.3, 3, '#d5d8d6', '#a9b2b3') for k in 'ew']
    q = [(-.4, Y + 6.5, -.6), (W + .3, Y + 6.5, -.6), (W + .3, Y + 7.1, D + .3), (-.4, Y + 7.1, D + .3)]; s.quad(q, (0, 1, -.1), 'rib', M('#3aa08a'), step=4); s.quad([(x, y - .1, d) for x, y, d in q], (0, -1, 0), S, M('#7fae9f'), step=5)
    stair(s, 10., 12.4, -3.4, 5., Y, Y + 3.7, '#3f6a5a'); s.box((W, Y + 3.5, 5.), (12.4, Y + 3.7, 6.6), S, M('#5b6267'), step=5); s.quad([(9.6, Y + 2., -4.2), (13.2, Y + 2., -4.2), (13.2, Y + 6., 6.), (9.6, Y + 6., 6.)], (0, 1, -.4), S, P_('#d9dddc'), step=4); s.quad([(9.6, Y + 1.94, -4.2), (13.2, Y + 1.94, -4.2), (13.2, Y + 5.94, 6.), (9.6, Y + 5.94, 6.)], (0, -1, .4), S, M('#b9bfbe'), step=5); [post(s, x, d, Y - .3, Y + 3.7 + .39 * d, .1, '#d5d8d6') for x in (9.7, 13.1) for d in (-4., 1., 5.8)]
    k = block(s, 0, 13, 11.5, 21.5, Y - 1.5, Y + 11., S, P_('#d2d0c9')); peak(s, 0, 6.5, 13, 11.5, 21.5, Y + 11., Y + 13.4, Y + 11., M('#d2d0c9'), '#8a8f92', '#dcdcd7', .4)
    for h in range(4): bal(k['s'], 7.4, 12., Y + .2 + 2.7 * h, '#8d9396', .8); win(k['s'], 2., 4.4, Y + 1.1 + 2.7 * h, Y + 2.3 + 2.7 * h, 2); [win(k[j], x, x + 1.4, Y + 1.1 + 2.7 * h, Y + 2.3 + 2.7 * h, 2) for j in 'ew' for x in (1.6, 6.6)]
    return s
def grey505(fine):
    """50.48km 오른쪽 옅은 회청색 4층: 아래층 넓은 창, 층마다 푸른 띠의 발코니, 옥상 난간과 비낀 지붕 조각"""
    s = Shell(fine); Y = Y50; W, D = 8., 13.5; c, b_ = '#c9ced4', '#5f7fa0'; f = block(s, 0, W, 0, D, Y - 1.2, Y + 10.6, S, P_(c), '#9da2a5'); a = f['s']; win(a, 2.4, 6.6, Y + .1, Y + 2.3, 4, '#d9dcda', '#4d6a66')
    for i, y in enumerate((Y + 2.9, Y + 5.5, Y + 8.1)):
        s.box((-.05, y - .3, -1.1), (W + .05, y, 0), S, P_(b_), step=5); rails(s, [(0, 0), (0, -1.05), (W, -1.05), (W, 0)], y, .95, '#d5d9da' if i else '#4b5a6b', gap=.28 if fine else 1.5, k=.04); [win(a, x, x + 2.1, y + .15, y + 2.1, 2, '#eceeec', '#4f7276') for x in ((.8, 4.9) if i < 2 else (2.8,))]
    s.box((-.2, Y + 10.5, -.9), (W + .2, Y + 10.8, D + .1), S, P_(b_), step=4); rails(s, [(0, D), (0, -.8), (W, -.8), (W, D)], Y + 10.8, 1., '#d9dcdc', gap=.4 if fine else 1.8, k=.04); side(f, D, Y, 4, 'ew', 2.65)
    g = block(s, W, W + 3.2, 2.5, D, Y - 1.2, Y + 10.2, S, P_('#b9bfc6')); s.quad([(W, Y + 10.2, 1.8), (W + 3.6, Y + 12., 1.8), (W + 3.6, Y + 12., D), (W, Y + 10.2, D)], (-.45, 1, 0), S, P_('#aeb4ba'), step=5); s.quad([(W, Y + 10.1, 1.8), (W + 3.6, Y + 11.9, 1.8), (W + 3.6, Y + 11.9, D), (W, Y + 10.1, D)], (.45, -1, 0), S, M('#8d9398'), step=5)
    stair(s, W + .5, W + 2.2, -2.6, 2.4, Y, Y + 2.9, '#6b4438'); [rails(s, [(W + .1, 2.4), (W + 3.1, 2.4)], Y + 2.9 + 2.6 * h, .95, '#4b5a6b', gap=.3 if fine else 1.5, k=.04) for h in range(3)]; [win(g['s'], .6, 2.4, Y + 3. + 2.6 * h, Y + 5. + 2.6 * h, 2, '#dfe2e0', '#4a565c') for h in range(3)]; return s
def deck505(fine):
    """50.49km 오른쪽 길가의 검은 돌단 위 유리방과 갈색 난간, 그 서쪽의 천막 두 채가 선 나무 바닥"""
    s = Shell(fine); Y = Y50; T = Y + 1.9; br = '#5b3327'; s.box((0, Y - 1.2, .5), (8.6, T - .2, 4.2), 'concrete', P_('#3b3a38'), step=2); s.box((-.4, T - .2, -.9), (8.8, T, 4.3), 'plank', P_('#6b4438'), step=3); [post(s, x, -.7, Y - .8, T, .16, br) for x in (0, 2.9, 5.8, 8.5)]
    for x0, x1 in ((0, 2.9), (2.9, 5.8), (5.8, 8.6)): n = 9 if fine else 3; [s.box((x0 + .15 + (x1 - x0 - .3) * i / n, T + .12, -.82), (x0 + .15 + (x1 - x0 - .3) * i / n + .2, T + .82, -.78), S, M('#b9b2a6'), flat=True) for i in range(n)]
    [post(s, x, -.8, T, T + 1.15, .2, br) for x in (-.2, 2.9, 5.8, 8.6)]; s.box((-.3, T + .85, -.86), (8.7, T + .95, -.74), S, M(br), step=6); h = block(s, .1, 8.5, 0, 4., T, T + 2.6, S, P_('#c9cdca')); [win(h[k], .1, L - .1, T + .5, T + 2.4, n, '#eceeec', '#8fa5a8') for k, L, n in (('s', 8.4, 6), ('e', 4., 3), ('w', 4., 3))]
    s.box((-.4, T + 2.6, -.5), (8.9, T + 2.75, 4.3), S, P_('#3f9f92'), step=4); s.quad([(-.4, T + 2.77, -.5), (8.9, T + 2.77, -.5), (8.9, T + 3.3, 4.3), (-.4, T + 3.3, 4.3)], (0, 1, -.1), 'rib', M('#48a596'), step=4)
    s.box((10., Y - 1.2, .3), (21.5, T - .9, 5.5), 'concrete', P_('#55514b'), step=2); t = T - .9; s.box((10., t, .1), (21.5, t + .12, 5.6), 'plank', P_('#6b3a2c'), step=3); rails(s, [(10., 5.4), (10., .2), (21.4, .2), (21.4, 5.4)], t + .1, .95, '#6b3a2c', gap=.22 if fine else 1.6, k=.07)
    for x0, x1 in ((10.5, 15.4), (16., 20.9)):
        [post(s, x, d, t, t + 2.3, .08, '#d5d7d4') for x in (x0, x1) for d in (.6, 5.)]; hip(s, x0, x1, .6, 5., t + 2.3, .9, '#c2582c' if x0 < 11 else '#3f8f7e', .25, 1., rib=False); [s.quad([(x0, t + .95, d), (x1, t + .95, d), (x1, t + 2.3, d), (x0, t + 2.3, d)], (0, 0, m), S, M('#cfd6d2'), flat=True) for d, m in ((.62, -1), (4.98, 1))]
    return s
# ── 64.0km 오른쪽: 돌담 울타리 안의 회색 이층집
def grey640(fine):
    """63.99km 오른쪽 회색 돌벽 이층집: 가운데 높은 벽, 왼쪽 위층 베란다의 기둥과 들보, 오른쪽의 세로로 긴 창"""
    s = Shell(fine); Y = Y64; W, D = 19., 8.5; c = '#8f8d87'; f = block(s, 0, 11.4, 0, D, Y - 1.2, Y + 3.2, S, P_(c)); a = f['s']; win(a, 1., 4.4, Y + .3, Y + 2.5, 3, '#2f3234', '#4a5357'); win(a, 5.4, 10.6, Y + .1, Y + 2.6, 4, '#2f3234', '#6b5a48'); s.box((-.3, Y + 3.1, -.9), (11.4, Y + 3.45, D), S, P_('#7d7b76'), step=4)
    g = block(s, 4.6, 11.4, 1.6, D, Y + 3.4, Y + 6.5, S, P_(c), '#7a7c7c'); win(g['s'], .6, 6., Y + 3.6, Y + 5.8, 4, '#2f3234', '#4a5357'); s.box((4.2, Y + 6.4, .6), (11.4, Y + 6.75, D + .1), S, P_('#7d7b76'), step=4); rails(s, [(-.2, D), (-.2, -.8), (11.3, -.8)], Y + 3.45, .95, '#3a3c3d', gap=.8, k=.04); [post(s, x, -.6, Y + 3.4, Y + 5.6, .22, c) for x in (0, 2.2, 4.4)]; s.box((-.2, Y + 5.5, -.75), (4.6, Y + 5.8, -.45), S, P_(c), step=5)
    s.box((11.4, Y - 1.2, -.4), (12.1, Y + 7.9, D), S, P_('#85837d'), step=3); k = block(s, 12.1, W, .4, D, Y - 1.2, Y + 7., S, P_(c), '#7a7c7c'); parapet(s, 12.1, W, .4, D, Y + 6.9, .4, c); [win(k['s'], 1.4 + 1.5 * i, 2. + 1.5 * i, Y + 1. + (i % 2) * .1, Y + 5.9, 1, '#2f3234', '#3f484c', (1, 1, 1)) for i in range(4)]; [win(q, 2., 4.6, y, y + 1.6, 2, '#2f3234', '#4a5357') for q, y in ((f['w'], Y + .8), (f['e'], Y + .8), (k['e'], Y + .9), (k['e'], Y + 4.))]
    if fine: [s.box((x0, Y + .55 * i, d - .012), (x1, Y + .55 * i + .02, d), S, M('#77756f'), flat=True) for x0, x1, d, n in ((12.1, W, .4, 13), (0, 11.4, 0, 6)) for i in range(1, n)]
    return s
def dock425(fine):
    """42.46~42.56km 왼쪽 강 위의 물놀이 부두: 보랏빛 뜬 발판 두 줄과 가로 발판, 그 사이의 흰 놀이 기구, 갈색 바닥과 주황빛 뾰족 천막 넷(2025년 4월 참고 자료, 자리는 참고 자료, 높이는 어림). x 는 동, d 는 북, y 는 물 높이"""
    s = Shell(fine); Y = W42; pu = ('#6a5c9c', '#5a4f8c', '#7567a6')
    def lane(a, b, w=2.):
        L = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5; n = max(1, round(L / (2. if fine else 8.)))
        for i in range(n): p, q = i / n, (i + .96) / n; s.bar((a[0] + (b[0] - a[0]) * p, Y + .18, a[1] + (b[1] - a[1]) * p), (a[0] + (b[0] - a[0]) * q, Y + .18, a[1] + (b[1] - a[1]) * q), w, .42, S, M(pu[i % 3]))
    lane((-15, -48), (-8, 60)); lane((8, -12), (13, 53)); lane((-10.6, 20), (9.4, 14)); lane((-8.6, 50), (12, 46)); lane((-13, -12), (8, -13))
    for x, d, w, l, h in ((-1, -2, 5, 8, 1.1), (2, 11, 7, 4, 1.6), (0, 28, 4, 9, .9), (4, 38, 6, 5, 1.8), (-3, 42, 4, 4, 1.)): s.box((x - w / 2, Y, d - l / 2), (x + w / 2, Y + h, d + l / 2), S, P_('#d5d9da'), step=2); s.box((x - w / 2 + .5, Y + h, d - l / 2 + .5), (x + w / 2 - .5, Y + h + .35, d + l / 2 - .5), S, P_('#c4d0d6'), step=3)
    s.box((-6, Y - .1, -60), (6, Y + .5, -11), 'plank', P_('#6d4434'), step=4); y = Y + .5; f = block(s, -4.6, 4.6, -31, -13, y, y + 1.1, S, P_('#7a4030'))
    for x in (-4.6, 4.6): [post(s, x, -31 + 2.25 * i, y, y + 2.9, .14, '#6b3a2c') for i in range(9)]
    s.box((-5.2, y + 2.9, -31.6), (5.2, y + 3.15, -12.4), S, P_('#c9c4b8'), step=4)
    for i in range(4): hip(s, -4.8, 4.8, -31 + 4.5 * i, -26.6 + 4.5 * i, y + 3.15, 2.2, '#c25a34' if i % 2 else '#d8a58c', .1, 1., rib=False)
    rails(s, [(-5.8, -12), (-5.8, -59), (5.8, -59), (5.8, -12)], y, 1., '#5b3226', gap=.5 if fine else 3., k=.06); s.box((5.6, Y - .1, -52), (16.5, Y + .5, -49.5), 'plank', P_('#6d4434'), step=4); return s
def hall410(fine):
    """40.95km 왼쪽 길가의 야구 연습장(2026년 8월 참고 자료, 바닥꼴은 참고 자료): 기둥 넷이 받친 흰 차양과 나무 탁자 셋, 뒤의 창틀 칸막이와 윗지붕, 오른쪽의 짙은 달개와 회청색 골판 벽, 초록 인조잔디. 그물은 world/bukhangang-spots2.ts. 높이는 어림"""
    s = Shell(fine); BK, GR, WD = M('#2b2d2f'), M('#8e9492'), P_('#9a7a5c')
    bx = lambda a, b, c, m=S, k=6: s.box(a, b, m, c, step=k)
    bx((-19, -1.2, -1.), (13.4, .03, 26), P_('#375a2c'), S, 3); bx((0, .03, 5.3), (12.4, .06, 25), P_('#8f918d'), S, 4); bx((.2, .03, 3.3), (12.4, .4, 5.2), P_('#33413a'), S, 4)
    # 앞 차양
    s.quad([(-.4, 2.62, -.2), (12.6, 2.62, -.2), (12.6, 3., 3.2), (-.4, 3., 3.2)], (0, 1, -.1), 'rib', M('#dcd9cd'), step=3); s.quad([(-.4, 2.57, -.2), (-.4, 2.95, 3.2), (12.6, 2.95, 3.2), (12.6, 2.57, -.2)], (0, -1, .1), S, M('#a8a598'), step=3); bx((-.4, 2.52, -.24), (12.6, 2.66, -.18), M('#cfccc0'))
    for x in (.1, 4.2, 8.4, 12.4): bx((x - .05, 0, 0), (x + .05, 2.6, .1), BK); s.bar((x, 2.55, 0), (x, 2.93, 3.1), .06, .06, S, BK)
    # 윗지붕과 칸막이 창틀
    bx((-.2, 3.45, 2.7), (12.8, 3.52, 5.6), P_('#6e5a49')); bx((-.2, 3.52, 2.7), (12.8, 3.58, 5.6), M('#d3d0c5'))
    for i in range(11): x = .1 + 1.23 * i; bx((x - .03, .4, 5.), (x + .03, 3.45, 5.06), GR); (i % 2 == 0) and bx((x - .03, .03, 3.), (x + .03, 3.45, 3.06), GR)
    for y in (.4, 1.15, 2.55): bx((.1, y, 5.), (12.4, y + .05, 5.05), GR)
    for x in (2.6, 5.1): bx((x, .5, 4.7), (x + .8, 2., 4.76), M('#2f4f46'))
    bx((9.2, .4, 5.4), (12.2, 2.3, 6.4), M('#b9bcb8'))
    for x in (3., 6.4, 9.6):
        bx((x, .7, 1.25), (x + 1.8, .76, 1.95), WD); [bx((x, .42, z), (x + 1.8, .47, z + .25), WD) for z in (.65, 2.3)]
        for e in (x + .3, x + 1.45): s.bar((e, 0, .75), (e, .72, 1.5), .05, .09, S, WD); s.bar((e, 0, 2.45), (e, .72, 1.7), .05, .09, S, WD); bx((e - .03, .36, .7), (e + .03, .42, 2.5), WD)
    # 오른쪽 달개: 왼쪽은 트이고 오른쪽은 골판 벽
    s.quad([(12.5, 2.95, .2), (18.2, 2.5, .2), (18.2, 2.5, 8.6), (12.5, 2.95, 8.6)], (0, 1, 0), 'rib', M('#6b6a66'), step=3); s.quad([(12.5, 2.88, .2), (12.5, 2.88, 8.6), (18.2, 2.43, 8.6), (18.2, 2.43, .2)], (0, -1, 0), S, M('#4a4a48'), step=3); s.quad([(12.5, 2.86, .2), (18.2, 2.41, .2), (18.2, 2.52, .2), (12.5, 2.97, .2)], (0, 0, -1), S, M('#55544f'))
    bx((15.7, -.6, .9), (18., 2.44, 8.4), P_('#8d989e'), 'rib', 3); bx((12.6, -.6, 5.2), (15.7, 2.6, 5.3), P_('#5d6467'), 'rib', 3); bx((13.5, -.6, .4), (15.7, .04, 5.2), P_('#777873'))
    win(sides(s, 15.68, 18, 1.4, 3.6)['w'], .5, 1.7, .9, 2., 2, '#c9ccca', '#3b474e'); bx((14.6, .04, .3), (15.5, 1.9, .95), M('#2f8f86')); bx((14.66, .5, .27), (15.44, 1.8, .31), M('#3d9d94')); bx((16.2, .1, .45), (17., .65, .8), M('#c9cbc8')); bx((12.75, .03, 1.2), (13.35, 1.9, 1.8), M('#26282b'))
    return s
W42 = -2.4
Y17, Y16, Y44, Y44b, Y50, Y64 = 2.8, -4.5, 3.9, 3.9, 1., 0.
SET = tuple((f.__name__, f) for f in (pension170, pension171, brick160, shed160, flats160, flats161, orange160, red160, box160, dark445, white445, low445, low446, black505, stone505, grey505, deck505, grey640, dock425, hall410))
if __name__ == '__main__':
    parts = {f'{k}_{j}': B.lift(B.crisp(f(fine).ao(4, 32 if fine else 24, skin=.1)), False) for k, f in SET for j, fine in enumerate((True, False))}
    B.write(parts, B.args[0]); print({k: len(s.f) for k, s in parts.items()})
