"""낙동강하굿둑 재질: python3 -I scripts/assets/hagudduk_tex.py <public/tex>
그림은 모두 이 파일의 계산으로 만든다(사진과 참고 자료 그림을 쓰지 않는다). 짜임은 buildings_tex.py 와 같다.
hgd_c: 색, hgd_n: R,G 노멀(접선 공간) B 거칠기. 512px 칸을 LAYERS 순서로 세로로 쌓는다. 칸 하나의 실제 크기는 hagudduk.py 의 TILE.
유리는 셰이더가 따로 다루므로 buildings.py 와 같은 8번 칸에 둔다."""
import sys, os
import numpy as np
from PIL import Image
out = sys.argv[1]; N = 512; rnd = np.random.default_rng(366); Y, X = np.mgrid[0:N, 0:N] / N
FX, FY = np.fft.rfftfreq(N)[None] * N, np.fft.fftfreq(N)[:, None] * N
def blur(a, sx, sy=None): sy = sx if sy is None else sy; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi / N) ** 2 * ((FX * sx) ** 2 + (FY * sy) ** 2)), (N, N))
def noise(sx, sy=None): a = blur(rnd.standard_normal((N, N)), sx, sy); return (a - a.mean()) / a.std()
S = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
rgb = lambda *c: np.array(c, float) / 255
G = lambda v: v[..., None]
def pack(col, h, rough, k):
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k; l = np.sqrt(dx * dx + dy * dy + 1)
    return np.clip(col, 0, 1), np.dstack([.5 - dx / l / 2, .5 + dy / l / 2, np.clip(np.broadcast_to(rough, (N, N)), 0, 1)])
def cells(rows, cols, stagger=.5):
    """벽돌쌓기: 줄눈까지의 거리(px)와 장마다의 난수 둘"""
    r = np.floor(Y * rows).astype(int); u = X * cols + stagger * (r % 2); c = np.floor(u).astype(int) % cols
    dy, dx = (Y * rows - r) * N / rows, (u - np.floor(u)) * N / cols; e = np.minimum(np.minimum(dy, N / rows - dy), np.minimum(dx, N / cols - dx))
    return e, rnd.random((rows, cols))[r, c], rnd.random((rows, cols))[r, c]
def cracks(width=1.4, n=7):
    """가는 금: 물결 잡음의 0 선"""
    a = noise(34) + .35 * noise(9); g = np.hypot(np.roll(a, -1, 1) - a, np.roll(a, -1, 0) - a) + 1e-3; return np.exp(-((a / g) / width) ** 2) * S(.4, 1.3, noise(50))
def concrete():
    """물 위에서 바랜 콘크리트: 거푸집 이음, 흘러내린 검은 물때, 잔구멍"""
    g, f, b, s = noise(.9), noise(4), noise(38), noise(5, 110); pores = np.clip(noise(1.6) - 2.5, 0, 1); k = S(.3, 2.2, s + .4 * b)
    ln = np.exp(-(np.minimum(Y, 1 - Y) * N / 1.6) ** 2) + .7 * np.exp(-(np.minimum(X, 1 - X) * N / 1.6) ** 2)
    col = rgb(190, 187, 176) * G(1 + .035 * g + .03 * f + .07 * b) * G(1 - .22 * k); return pack(col * G(1 - .4 * pores - .25 * ln - .3 * cracks()), .5 * f + .3 * g - 5 * pores - 2.5 * ln, .9 + .03 * f, .5)
def paint():
    """흰 칠을 한 콘크리트: 옅은 세로 물자국과 갈라진 금"""
    g, f, b, s = noise(1.), noise(5), noise(50), noise(3, 130); c = cracks(1.1)
    col = rgb(236, 235, 230) * G(1 + .01 * g + .012 * f + .018 * b); k = G(S(.7, 2.4, s + .3 * b)); return pack(col * (1 - .075 * k) * G(1 - .16 * c), .4 * f + .2 * g - 1.2 * c, .72 + .04 * f, .4)
def clad():
    """금속 겉판: 거의 매끈하고 아주 얕게 물결친다"""
    f, b, s = noise(20), noise(60), noise(4, 150); return pack(rgb(232, 232, 228) * G(1 + .01 * f + .015 * b - .03 * S(1, 2.4, s)), 1.8 * b + .4 * f, .42 + .05 * f, .25)
def asphalt(base=rgb(122, 122, 121), wear=.0):
    """닳은 아스팔트: 드러난 골재, 바퀴에 다져진 얼룩, 메운 금"""
    a, g, f, b = noise(1.25), noise(.8), noise(7), noise(46); st = S(.7, 1.9, a); dk = S(.8, 2., noise(1.5)); c = cracks(1.5)
    col = base * G(1 + .1 * f * .5 + .07 * b + .05 * g) + G(st) * rgb(58, 56, 52) * (1 - wear) - G(dk) * .11; return pack(col * G(1 - .35 * c), 1.1 * a + .4 * g - 3 * c, .93 - .05 * st, .7)
def redpave():
    """붉은 칠 포장: 군데군데 벗겨져 밑의 회색이 보인다"""
    a, f, b = noise(1.3), noise(8), noise(40); base = rgb(171, 84, 68); peel = S(1.3, 2.3, f + .5 * b + .35 * a); st = S(.8, 2, a); c = cracks(1.4)
    col = base * G(1 + .07 * f + .06 * b + .08 * a * .5) + G(st) * rgb(26, 16, 14); col = col * G(1 - peel * .55) + rgb(140, 122, 112) * G(peel * .55); return pack(col * G(1 - .3 * c), 1.0 * a - 1.4 * peel - 2 * c, .92, .6)
def steel():
    g, f, b, s = noise(1.2), noise(16), noise(40, 60), noise(3, 100); return pack(rgb(222, 224, 222) * G(1 + .012 * g + .02 * f + .025 * b - .05 * S(1.2, 2.6, s)), .25 * f, .44 + .05 * f, .3)
def ashlar():
    """거칠게 다듬은 화강석 쌓기: 두 켜, 켜마다 두 장. 줄눈은 우묵하고 돌 가운데는 불룩하다"""
    e, a, b = cells(4, 2); e = e + noise(6) * 1.1; m = S(2.5, 7, e); g, f, w = noise(1.), noise(4), noise(24); swell = S(0, 46, e)
    col = rgb(186, 180, 168) * G(1 + .16 * (a - .5) + .07 * g + .05 * f) * (1 + G(b - .5) * np.array([.1, .02, -.1])); col = col * G(m) + rgb(104, 98, 88) * G(1 - m); return pack(col * G(1 - .1 * S(.6, 2, noise(5, 60))), 9 * m + 8 * swell + 1.5 * f + .8 * g + w, .92, .55)
def giwa():
    """청기와: 0.3m 마다 둥근 수키와, 0.24m 마다 겹친 턱. 유약의 번들거림이 있다"""
    u = X * 4 - np.floor(X * 4); r = np.floor(Y * 5).astype(int); y = Y * 5 - r; c = np.floor(X * 4).astype(int); q = np.abs(u - .5) / .25; m = S(1.02, .94, q); up = np.sqrt(np.clip(1 - q * q, 0, 1)); d = np.minimum(u, 1 - u) / .25; t = rnd.random((5, 4))[r, c]; g, f, b = noise(1.1), noise(5), noise(40)
    lap = np.exp(-(y / .09) ** 2) * .55; h = 26 * up * m + 7 * d * d * (1 - m) + 7 * y; v = 1 + .18 * (t - .5)
    return pack(rgb(214, 216, 216) * G(v * (.55 + .5 * up * m) * (1 - lap) * (1 + .04 * g + .05 * f + .05 * b)), h + .4 * g, .5 + .05 * f, .6)
def glass(): b = noise(80); return pack(rgb(214, 220, 222) * G(1 + .05 * (.5 - Y) + .02 * b), 2.4 * noise(90), np.full((N, N), .07), .12)
def brick():
    e, a, b = cells(16, 5); e = e + noise(5) * .5; m = S(1.8, 3.4, e); g, f, w = noise(1.), noise(3.5), noise(26)
    col = rgb(150, 82, 64) * G(1 + .34 * (a - .5) + .05 * g + .05 * f) * (1 + G(b - .5) * np.array([.05, .2, .26])); return pack(col * G(m) + rgb(196, 184, 168) * G((1 - m) * (1 + .06 * g + .05 * w)), 5 * m + .7 * f + .4 * g, .9, .55)
def paver():
    """맞물림 블록: 0.2×0.1m 를 엇갈려 깐다. 색은 모형이 곱한다"""
    e, a, b = cells(10, 5); e = e + noise(4) * .4; m = S(1.2, 4., e); g, f, w = noise(.9), noise(3), noise(36)
    col = rgb(214, 210, 200) * G(1 + .13 * (a - .5) + .07 * g + .05 * f + .05 * w); return pack(col * G(.42 + .58 * m), 5 * m + .5 * g + (b - .5) * 1.2, .92, .5)
def rock():
    r = lambda s: 1 - np.abs(noise(s)) ; a, b, c, g = r(44), r(18), r(7), noise(1.2); h = 16 * a + 9 * b + 4 * c + .8 * g; moss = G(S(.7, 1.9, noise(24) + .4 * noise(5)))
    col = rgb(158, 151, 138) * G(1 + .09 * a + .08 * b + .07 * c + .05 * g); return pack(col * (1 - .3 * moss) + rgb(104, 106, 72) * .3 * moss, h, .94, .5)
def leaf():
    """다듬은 관목의 잎: 작은 잎 여러 장이 겹치고 사이가 깊이 어둡다"""
    col, h = np.zeros((N, N, 3)) + rgb(30, 38, 22), np.zeros((N, N)); q = np.random.default_rng(7)
    for i in range(2600):
        x, y, a, s, z = q.random() * N, q.random() * N, q.random() * np.pi, 7 + q.random() * 6, (i / 2600) ** 1.5; R = int(s + 2); iy, ix = np.mgrid[-R:R + 1, -R:R + 1]; u, v = ix * np.cos(a) + iy * np.sin(a), -ix * np.sin(a) + iy * np.cos(a)
        k = (u / s) ** 2 + (v / (s * .5)) ** 2 < 1; py, px = (iy[k] + int(y)) % N, (ix[k] + int(x)) % N; t = .42 + .68 * z + .12 * (q.random() - .5); col[py, px] = rgb(112, 132, 62) * t * (1 + .12 * (np.abs(v[k]) < .8))[..., None] * (1 + (q.random() - .5) * np.array([.24, .06, .1])); h[py, px] = 12 * z + .25 * u[k]
    return pack(col, blur(h, .8), .8, .45)
def granite():
    """갈아 낸 화강석: 검고 흰 알갱이"""
    a, b, c, w = noise(1.), noise(1.5), noise(2.4), noise(40); col = rgb(206, 200, 188) * G(1 + .02 * w) - G(S(.9, 1.8, a)) * .22 + G(S(1., 2., b)) * .1 - G(S(1.1, 2., c)) * .06; return pack(col, .5 * a, .7 + .05 * c, .4)
L = {'concrete': concrete(), 'paint': paint(), 'clad': clad(), 'asphalt': asphalt(), 'redpave': redpave(), 'steel': steel(), 'ashlar': ashlar(), 'giwa': giwa(), 'glass': glass(), 'brick': brick(), 'paver': paver(), 'rock': rock(), 'leaf': leaf(), 'granite': granite()}
for i, k in enumerate('cn'):
    a = np.vstack([v[i] for v in L.values()]); f = f'{out}/hgd_{k}.webp'; Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f, quality=(80, 76)[i], method=4); print(f, a.shape, os.path.getsize(f))
print('LAYERS', list(L))
