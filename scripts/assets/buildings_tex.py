"""길가 건물 재질: python3 -I scripts/assets/buildings_tex.py <public/tex>
그림은 모두 이 파일의 계산으로 만든다(사진과 참고 자료 그림을 쓰지 않는다). 색은 참고 자료의 바랜 화면을 보고 맞춘 어림이다.
새재는 14칸을 모두 담은 bldx_c, bldx_n 을 쓰고, 다른 노선은 앞 11칸만 담은 bld_c, bld_n 을 쓴다(src/world/buildings-kit.ts 의 WIDE). 이 스크립트로 다시 구우면 bldx 로 이름을 바꿔 둔다.
bld_c: 색, bld_n: R,G 노멀(접선 공간) B 거칠기. 512px 칸을 LAYERS 순서로 세로로 쌓는다. 칸마다 상하좌우가 이어진다.
칸 하나의 실제 크기(m)는 buildings.py 의 TILE 과 같다."""
import sys, os
import numpy as np
from PIL import Image
out = sys.argv[1]; N = 512; rnd = np.random.default_rng(26); Y, X = np.mgrid[0:N, 0:N] / N   # Y 는 위에서 아래
FX, FY = np.fft.rfftfreq(N)[None] * N, np.fft.fftfreq(N)[:, None] * N
def blur(a, sx, sy=None): sy = sx if sy is None else sy; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi / N) ** 2 * ((FX * sx) ** 2 + (FY * sy) ** 2)), (N, N))
def noise(sx, sy=None):
    """이어지는 잡음, 평균 0 표준편차 1"""
    a = blur(rnd.standard_normal((N, N)), sx, sy); return (a - a.mean()) / a.std()
S = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
rgb = lambda *c: np.array(c, float) / 255
def pack(col, h, rough, k):
    """h 는 높이(px)"""
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k; l = np.sqrt(dx * dx + dy * dy + 1)
    return np.clip(col, 0, 1), np.dstack([.5 - dx / l / 2, .5 + dy / l / 2, np.clip(rough, 0, 1)])
def courses(rows, cols, joint, base, vary, mortar, hue, rough=.9, face=1.4, soft=1.2, stagger=.5, groove=5):
    """줄눈이 있는 벽: rows 켜, 켜마다 cols 장. joint 는 줄눈 폭(px)"""
    r = np.floor(Y * rows).astype(int); u = X * cols + stagger * (r % 2); c = np.floor(u).astype(int) % cols
    dy, dx = (Y * rows - r) * N / rows, (u - np.floor(u)) * N / cols; wob = noise(5) * .5
    e = np.minimum(np.minimum(dy, N / rows - dy), np.minimum(dx, N / cols - dx)) + wob; m = S(joint / 2 - .7, joint / 2 + soft, e)
    a, b = rnd.random((rows, cols))[r, c], rnd.random((rows, cols))[r, c]; g = noise(1.0); w = noise(26); f = noise(3.5)
    col = base * (1 + vary * (a[..., None] - .5) * 2) * (1 + (b[..., None] - .5) * hue) * (1 + .05 * g + .05 * f + .025 * w)[..., None]
    col = col * m[..., None] + mortar * (1 + .07 * g + .06 * w)[..., None] * (1 - m[..., None])
    return pack(col, m * groove + face * (.35 * g + .7 * f) + (a - .5) * 1.6, rough + .05 * f, .55)
def planks(base, gap, vary, fade):
    """가로로 댄 긴 판자 여덟 줄(한 장 0.15m)에 줄을 맞춘 세로 이음 두 곳. fade 는 바랜 정도"""
    r = np.floor(Y * 8).astype(int); e = np.minimum(Y * 8 - r, 1 - (Y * 8 - r)) * N / 8; half = np.floor(X * 2).astype(int); j = np.minimum(X * 2 - half, 1 - (X * 2 - half)) * N / 2
    m = S(2.2, 6.0, e + .5 * noise(30, 2)); k = S(.4, 1.7, j); t = rnd.random((8, 2))[r, half]; g, f, l, d = noise(26, .9), noise(9, 2.2), noise(60, 9), noise(14, 40)
    col = base * (1 + vary * (t - .5) * 2 + .05 * g + .045 * f + .05 * l)[..., None]; w = (fade * S(-.4, 1.8, l + .6 * f + .7 * d))[..., None]; col = col * (1 - w) + col.mean(2, keepdims=True) * np.array([1.12, 1.08, 1.0]) * w
    nail = sum(np.exp(-((j - 9) ** 2 + ((Y * 8 - r - q) * N / 8) ** 2) / 1.6) for q in (.27, .73)); mk = (m * k)[..., None]
    return pack((col * mk + gap * (1 - mk)) * (1 - .35 * nail)[..., None], 7 * m * k + .45 * g + .4 * f + (t - .5) * 1.4, .84 + .05 * f, .5)
def copper():
    """푸른 녹이 슨 동판: 한 장 폭 0.42m 네 장. 이음은 돌출 이음(모형)이 맡고 여기서는 그 옆 그늘만"""
    p = np.floor(X * 4).astype(int); d = np.minimum(X * 4 - p, 1 - (X * 4 - p)) * N / 4; t = rnd.random(4)[p]; run = noise(2.2, 90); blot = noise(20, 34); g = noise(1.1); dull = noise(7, 12)
    col = rgb(122, 198, 156) * (1 + .13 * (t - .5) + .035 * run + .045 * blot + .02 * g + .02 * dull)[..., None]
    k = S(.5, 2.1, run + .5 * blot)[..., None]; col = col * (1 - k * .22) + rgb(158, 212, 180) * k * .22; k = S(.9, 2.4, -run + .4 * dull)[..., None]; col = col * (1 - k * .3) + rgb(96, 164, 126) * k * .3
    col *= (1 - .30 * np.exp(-(d / 2.0) ** 2) - .10 * np.exp(-(d / 9) ** 2))[..., None]
    return pack(col, 2.2 * noise(34, 60) + .15 * g + 3 * np.exp(-(d / 1.6) ** 2), .62 + .05 * blot + .03 * g, .3)
def wood():
    """띠 처마의 나무 판자 세 줄. 결은 가로"""
    r = np.floor(Y * 3).astype(int); e = np.minimum(Y * 3 - r, 1 - (Y * 3 - r)) * N / 3; m = S(1.6, 4.5, e); g = noise(60, 1.3); f = noise(24, 3); l = noise(70, 18); t = rnd.random(3)[r]
    j = np.zeros((N, N)); [np.maximum(j, np.where(r == i, np.exp(-((np.abs(X - x)) * N / 1.3) ** 2), 0), out=j) for i, x in enumerate((.31, .74, .12))]
    col = rgb(162, 110, 72) * (1 + .16 * (t - .5) + .075 * g + .07 * f + .05 * l)[..., None] * (.34 + .66 * m)[..., None] * (1 - .55 * j)[..., None]
    return pack(col, 7 * m + .5 * g + .4 * f - 4 * j, .74 + .05 * f, .5)
def concrete():
    """거푸집 자국이 남은 노출 콘크리트. 위에서 흘러내린 물자국"""
    g, f, b, s = noise(.9), noise(4), noise(38), noise(6, 120); pores = np.clip(noise(1.6) - 2.55, 0, 1)
    k = S(.4, 2.2, s + .3 * b); col = rgb(200, 197, 182) * (1 + .03 * g + .03 * f + .06 * b)[..., None]; col = col * (1 - .1 * k)[..., None]
    ln = np.exp(-(np.minimum(Y, 1 - Y) * N / 1.5) ** 2) + np.exp(-(np.minimum(X, 1 - X) * N / 1.5) ** 2) * .7
    return pack(col * (1 - .4 * pores - .2 * ln)[..., None], .5 * f + .3 * g - 5 * pores - 2.5 * ln, .9 + .03 * f, .5)
def plaster():
    g, f, b = noise(.9), noise(3), noise(44); return pack(rgb(200, 201, 197) * (1 + .018 * g + .016 * f + .03 * b)[..., None], .4 * f + .35 * g, .86 + .02 * f, .4)
def steel():
    g, f, b = noise(1.2), noise(16), noise(40, 60); return pack(rgb(214, 216, 212) * (1 + .012 * g + .02 * f + .025 * b)[..., None], .2 * f, .46 + .04 * f, .3)
def glass():
    """유리 한 장(칸 전체가 한 짝). 살짝 물결친다"""
    b = noise(80); return pack(rgb(205, 214, 212) * (1 + .05 * (.5 - Y) + .02 * b)[..., None], 2.6 * noise(90), np.full((N, N), .07), .12)
def panel():
    """가로로 붙인 금속 벽 패널: 높이 1m 네 장, 이음은 가는 홈, 면에는 얕은 가로 골"""
    r = np.floor(Y * 4).astype(int); e = np.minimum(Y * 4 - r, 1 - (Y * 4 - r)) * N / 4; m = S(.6, 2.2, e); t = rnd.random(4)[r]; g, b, l = noise(1.1), noise(46, 30), noise(80, 3); rib = np.cos(Y * 4 * 8 * 2 * np.pi)
    col = rgb(214, 217, 217) * (1 + .035 * (t - .5) + .012 * g + .02 * b + .012 * l + .018 * rib)[..., None] * (.62 + .38 * m)[..., None]
    return pack(col, 2.4 * m + .55 * rib + .3 * noise(50, 9), .5 + .04 * b + .03 * g, .5)
def rib():
    """골판: 0.25m 마다 사다리꼴 골 네 줄(가로 1m). 세로 골이며 돌려 깔면 가로 골이 된다"""
    u = X * 4 - np.floor(X * 4); h = S(.08, .2, u) * (1 - S(.62, .74, u)); g, b, l = noise(1.1), noise(40), noise(4, 90)
    col = rgb(212, 215, 215) * (.8 + .2 * h + .012 * g + .025 * b + .03 * l)[..., None]; return pack(col, 9 * h + .2 * g, .5 + .05 * b, .5)
def giwa():
    """기와: 0.3m 마다 둥근 수키와 네 줄, 그 사이는 우묵한 암키와. 0.24m 마다 가로로 겹치고 겹친 턱 아래는 그늘진다"""
    u = X * 4 - np.floor(X * 4); r = np.floor(Y * 5).astype(int); y = Y * 5 - r; c, c1 = np.floor(X * 4).astype(int), np.floor(X * 4 + .5).astype(int) % 4; q = np.abs(u - .5) / .25; m = S(1.02, .94, q); y2 = (y + .12) % 1        # 수키와의 이음은 암키와보다 조금 아래
    up = np.sqrt(np.clip(1 - q * q, 0, 1)); d = np.minimum(u, 1 - u) / .25; low = .28 * d * d; h = 26 * (up * m + low * (1 - m)) + (5 * y2 ** 2) * m + 8 * y * (1 - m); t = rnd.random((5, 4, 2)); g, f, b = noise(1.1), noise(5), noise(40)
    v = (1 + .16 * (t[r, c, 0] - .5)) * m + (1 + .2 * (t[r, c1, 1] - .5)) * (1 - m); drop = np.exp(-(y / .13) ** 2) * (1 - m) * .62 + np.exp(-(y2 / .05) ** 2) * m * .42; side = np.exp(-((q - 1.08) / .16) ** 2) * .62
    col = rgb(212, 213, 214) * (v * (.6 + .5 * up * m) * (1 - drop) * (1 - side) * (1 + .04 * g + .05 * f + .05 * b))[..., None]; return pack(col, h + .5 * g + .6 * f, .9 + .04 * f, .62)
def wave():
    """물결 슬레이트: 골 여덟(간격 0.13m), 0.9m 마다 판이 겹친다. 골에는 검은 때, 등에는 옅은 이끼 얼룩"""
    w = .5 + .5 * np.cos(X * 16 * np.pi); r = np.floor(Y * 2).astype(int); y = Y * 2 - r; g, f, b, l, m = noise(1.), noise(3.5), noise(30), noise(3, 70), noise(9, 16); lap = np.exp(-(y / .022) ** 2); sp = S(1.1, 1.9, f + .6 * g)
    col = rgb(206, 205, 196) * ((.5 + .5 * w ** .8) * (1 + .09 * g + .09 * f + .06 * b + .07 * l) * (1 - .5 * lap))[..., None]; k = (S(.1, 1.7, m + .5 * b) * (.75 - .35 * w))[..., None]; col = col * (1 - k * .42) + rgb(120, 128, 96) * (.5 + .5 * w)[..., None] * k * .42; col = col * (1 - .3 * sp[..., None] * w[..., None]) + rgb(232, 232, 222) * .3 * (sp * w)[..., None]
    return pack(col, 15 * w + 5 * y + .3 * g + .5 * f, .93 + .03 * f, .8)
def redbrick():
    """밝은 줄눈이 또렷한 붉은 벽돌. 장마다 밝기와 붉은 기가 다르다"""
    return courses(16, 5, 6.2, rgb(158, 116, 90), .19, rgb(222, 209, 190), np.array([.06, .22, .3]), face=1., groove=5, soft=.9)
L = {'plank': planks(rgb(172, 125, 100), rgb(84, 54, 42), .05, .16), 'buff': courses(16, 5, 4.5, rgb(190, 152, 130), .05, rgb(170, 160, 146), .05, face=.8, groove=3),
     'plank_old': planks(rgb(146, 131, 110), rgb(62, 54, 46), .11, .5), 'copper': copper(), 'wood': wood(), 'concrete': concrete(), 'plaster': plaster(), 'steel': steel(), 'glass': glass(), 'panel': panel(), 'rib': rib(),
     'giwa': giwa(), 'wave': wave(), 'redbrick': redbrick()}
for i, k in enumerate('cn'):
    a = np.vstack([v[i] for v in L.values()]); f = f'{out}/bld_{k}.webp'; Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f, quality=(84, 82)[i], method=4); print(f, a.shape, os.path.getsize(f))
print('LAYERS', list(L))
