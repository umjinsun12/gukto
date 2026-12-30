"""아라 견본 구간의 재질 그림: python3 -I scripts/assets/ara_tex.py <Poly Haven 1k 그림 폴더> <public/tex>
잎 카드 묶기: python3 -I scripts/assets/ara_tex.py <작업 폴더/leaves.png> <public/tex> (ara_parts.py 다음에)
원본은 모두 Poly Haven(CC0): rough_wood, gravel_concrete_03, brushed_concrete, japanese_zelkova_bark. <이름>_{c,n,r}.jpg 로 둔다.
색은 참고 자료 23~25 에서 읽은 값에 맞춘 어림이고, 참고 자료 그림은 쓰지 않는다.
kit_*  : 난간·표지가 함께 쓰는 한 장(칸 배치는 ara_parts.py 의 ROW 와 같다)
*_n    : R,G 노멀(접선 공간), B 거칠기"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]
if src.endswith('.png'):
    # ara_parts.py 가 그린 잎 카드(투명 배경)의 색을 빈 곳으로 번지게 하고, 맨 아래 칸에 나무껍질을 붙인다
    a = np.asarray(Image.open(src).convert('RGBA'), np.float32) / 255; al = a[..., 3:]; rgb, w = a[..., :3] * al, al.copy()
    for s in (2, 5, 12, 30, 80):
        K = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(a.shape[0])[:, None] ** 2 + np.fft.rfftfreq(a.shape[1])[None] ** 2))
        f = lambda x: np.dstack([np.fft.irfft2(np.fft.rfft2(x[..., i]) * K, a.shape[:2]) for i in range(x.shape[2])]).astype(np.float32); r2, w2 = f(rgb), f(w); m = np.clip(1 - w, 0, 1); rgb, w = rgb + r2 * m, w + w2 * m
    o = np.dstack([np.clip(rgb / np.maximum(w, 1e-4), 0, 1), al[..., 0]]); W = o.shape[1]
    bark = np.asarray(Image.open(os.path.join(os.path.dirname(src), 'youngbark.png')).convert('RGB').transpose(Image.ROTATE_90).resize((W // 4, 256), Image.LANCZOS), np.float32) / 255; bark = np.tile(bark, (1, 4, 1)); o = np.vstack([o, np.dstack([bark, np.ones(bark.shape[:2])])])
    p = f'{out}/ara_leaves.webp'; Image.fromarray((o * 255 + .5).astype(np.uint8), 'RGBA').save(p, quality=84, alpha_quality=88, method=6, exact=True); print(p, o.shape, os.path.getsize(p)); sys.exit()
rnd = np.random.default_rng(23)
A = lambda im: np.asarray(im, np.float32) / 255
def load(n, k, size, rot=False):
    im = Image.open(f'{src}/{n}_{k}.jpg').convert('L' if k == 'r' else 'RGB')
    if rot: im = im.transpose(Image.ROTATE_90)
    return A(im.resize(size, Image.LANCZOS))
def save(a, n, q):
    p = f'{out}/{n}.webp'; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6); print(n, a.shape, os.path.getsize(p))
def grade(a, rgb, contrast=1., sat=.5):
    """평균을 rgb(sRGB 0~255)로 옮기고, 색 차이는 sat 만큼만 남긴다"""
    l = a.mean(2, keepdims=True); m = l.mean(); d = (l - m) * contrast + (a - l - (a - l).mean((0, 1))) * sat
    return np.clip(np.array(rgb, np.float32) / 255 * (1 + d / m), 0, 1)
def normal(h, k):
    """높이(이어 붙음) → 노멀. v 는 위로 갈수록 커진다(그림의 윗줄이 v=1)"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; z = 1 / np.sqrt(gx * gx + gy * gy + 1)
    return np.dstack([-gx * z * .5 + .5, -gy * z * .5 + .5])
def noise(h, w, cells, oct=4):
    a = np.zeros((h, w), np.float32); s = 0
    for o in range(oct):
        c = cells * 2 ** o; ch = max(1, round(c * h / w)); g = rnd.random((ch, c)).astype(np.float32); g = np.pad(g, 2, mode='wrap')
        im = Image.fromarray(g).resize((round(w * (c + 4) / c), round(h * (ch + 4) / ch)), Image.BICUBIC); m = np.asarray(im); y, x = round(2 * h / ch), round(2 * w / c)
        a += m[y:y + h, x:x + w] / 2 ** o; s += 1 / 2 ** o
    return a / s

# ---------- 한 장 묶음 1024×1536: 가로 1024 = 1.8m ----------
W, H = 1024, 1536; C = np.zeros((H, W, 3), np.float32); N = np.full((H, W, 3), .5, np.float32); N[..., 2] = .85
def put(y, h, c, n, r): C[y:y + h] = c; N[y:y + h, :, :2] = n; N[y:y + h, :, 2] = r
wc, wn, wr = load('rough_wood', 'c', (W, W), True), load('rough_wood', 'n', (W, W), True), load('rough_wood', 'r', (W, W), True)
# 그림을 90도 돌렸으므로 노멀의 두 축도 함께 돌린다
rn = np.dstack([1 - wn[..., 1], wn[..., 0]])
soft = lambda n, k: (n - .5) * k + .5
for i in range(4):
    a = 40 + i * 230; put(i * 96, 96, grade(wc[a:a + 96], (148, 116, 87), .6, .4), soft(rn[a:a + 96], .8), .72 + .2 * wr[a:a + 96])       # 가로대: 햇볕에 바랜 갈색
for i in range(2):
    a = 120 + i * 420; put(384 + i * 96, 96, grade(wc[a:a + 96], (107, 78, 56), .7, .4), soft(rn[a:a + 96], .8), .72 + .2 * wr[a:a + 96])  # 기둥: 더 짙다
cc, cn, cr = load('gravel_concrete_03', 'c', (W, W)), load('gravel_concrete_03', 'n', (W, W)), load('gravel_concrete_03', 'r', (W, W))
st = noise(224, W, 6)[..., None]; put(576, 224, grade(cc[100:324], (176, 170, 152), .9, .2) * (.8 + .4 * st), cn[100:324, :, :2], .85 + .12 * cr[100:324])   # 난간 턱
g = noise(96, W, 48, 3)[..., None]; put(800, 96, np.array([122, 60, 48]) / 255 * (.9 + .2 * g), .5, .7)                                # 동쪽 난간 기둥 밑동의 붉은 받침쇠
put(896, 64, np.array([176, 178, 172]) / 255 * (.93 + .14 * g[:64]), .5, .45)                                                            # 회색 금속
put(960, 64, np.array([52, 50, 47]) / 255 * (.8 + .4 * g[:64]), .5, .7)                                                                  # 검은 받침과 볼트
a = 700; put(1024, 64, grade(wc[a:a + 64], (150, 138, 116), .8, .3), soft(rn[a:a + 64], .8), .92)                                         # 버팀목: 껍질 벗긴 통나무
x = np.arange(W); y = np.arange(64)[:, None]; tw = .5 + .5 * np.sin(y * .9 + 1.2 * np.sin(x * .05)); put(1088, 64, np.array([172, 138, 92]) / 255 * (.62 + .5 * tw + .2 * (rnd.random((64, W)) - .5))[..., None], .5, .95)   # 새끼줄
# 표지 두 장. 글씨와 그림은 표지 규격을 보고 새로 그렸다
S = 368; im = Image.new('RGB', (W * 2, S * 2), '#dfe1dc'); d = ImageDraw.Draw(im); B, WH = '#2f62c0', '#f4f5f2'
def bike(x, y, k, w):
    for e in (-34, 34): d.ellipse([x + e * k - 22 * k, y - 22 * k, x + e * k + 22 * k, y + 22 * k], outline=WH, width=w)
    P = lambda *q: d.line([(x + a * k, y + b * k) for a, b in q], fill=WH, width=w, joint='curve')
    P((-34, 0), (-12, -34), (22, -34), (0, 0), (-34, 0)); P((34, 0), (18, -48), (32, -52)); P((0, 0), (-16, -46)); P((-26, -47), (-6, -47))
def man(x, y, k):
    d.ellipse([x - 9 * k, y - 62 * k, x + 9 * k, y - 44 * k], fill=WH); d.rounded_rectangle([x - 13 * k, y - 41 * k, x + 13 * k, y - 4 * k], 6 * k, fill=WH)
    for e in (-11, 2): d.rectangle([x + e * k, y - 6 * k, x + (e + 9) * k, y + 36 * k], fill=WH)
q = S * 2; d.ellipse([4, 4, q - 4, q - 4], fill=WH); d.ellipse([20, 20, q - 20, q - 20], fill=B); bike(q * .3, q * .56, 2.55, 15); d.rectangle([q * .535, q * .16, q * .55, q * .84], fill=WH); man(q * .67, q * .53, 2.5); man(q * .83, q * .59, 1.7)
x0 = q + 40; w = 468; d.rounded_rectangle([x0, 4, x0 + w, q - 4], 14, fill='#e9ebe7', outline='#b9bcb8', width=4); d.ellipse([x0 + 74, 40, x0 + 394, 360], fill=B); bike(x0 + 234, 226, 2.5, 14)
# 참고 자료 25 의 네모 판 아래쪽 글씨는 읽지 못했다. 지어내지 않고 흐린 줄로만 둔다
for i, (a, b) in enumerate([(120, 348), (96, 372)]): d.rounded_rectangle([x0 + a, 455 + i * 105, x0 + b, 500 + i * 100], 8, fill='#8f9495')
sg = A(im.resize((W, S), Image.LANCZOS)); C[1152:1152 + S] = sg; N[1152:1152 + S, :, 2] = .5
save(C, 'kit_c', 88); save(N, 'kit_n', 90)

# ---------- 붉은 아스콘의 금: 3.44m × 12m. R 실금, G 굵은 금, B 풀·흙 낀 자리 ----------
w, h, q = 1024, 2048, 2; L = [Image.new('L', (w * q, h * q)) for _ in range(3)]; D = [ImageDraw.Draw(i) for i in L]; sx, sy = w * q / 3.44, h * q / 12
def poly(k, p, wd, v):
    for o in (-12, 0, 12): D[k].line([((a + 1.72) * sx, (b + o) * sy) for a, b in p], fill=v, width=wd, joint='curve')
def walk(k, a, b, ang, n, step, turn, wd, v, home=None, branch=0.):
    p = [(a, b)]
    for i in range(n):
        ang += rnd.normal(0, turn)
        if home is not None: ang += (home - ang) * .25
        a += np.cos(ang) * step; b += np.sin(ang) * step; p.append((a, b))
        if branch and rnd.random() < branch: walk(0, a, b, ang + rnd.choice([-1, 1]) * rnd.uniform(.7, 1.5), rnd.integers(8, 34), .03, .35, 2, int(rnd.uniform(110, 210)), None, branch * .35)
    poly(k, p, wd, v); return p
def seam(at, amp):   # 세로로 이어지는 금: 12m 마다 처음 자리로 돌아온다
    t = np.linspace(0, 12, 420); o = sum(rnd.normal(0, amp / k) * np.sin(2 * np.pi * k * t / 12 + rnd.uniform(0, 6.3)) for k in (1, 2, 5, 11, 23, 47)); return list(zip(at + o, t))
for b in (1.3, 7.1): p = walk(1, -1.7, b, 0, 116, .03, .22, 3, 235, 0, .06); poly(2, p, 11, 110)
for _ in range(26): walk(0, rnd.uniform(-1.6, 1.6), rnd.uniform(0, 12), rnd.uniform(0, 6.3), int(rnd.integers(20, 80)), .03, .34, 2, int(rnd.uniform(90, 200)), None, .09)
R = [A(i.resize((w, h), Image.LANCZOS)) for i in L]; R[2] = A(Image.fromarray((R[2] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) * (noise(h, w, 24, 3) > .5)
save(np.dstack(R), 'ascon_crack', 82)

# ---------- 블록 보행로 1.76×1.76m: 0.22×0.11m 엇갈림 쌓기 ----------
n = 1024; bw, bh = n // 8, n // 16; yy, xx = np.mgrid[0:n, 0:n]; row = yy // bh; u = (xx + (row % 2) * bw // 2) % n; col = u // bw; ex = np.minimum(u % bw, bw - 1 - u % bw) + .5; ey = np.minimum(yy % bh, bh - 1 - yy % bh) + .5
wob = (noise(n, n, 32, 3) - .5) * 5; e = np.minimum(ex, ey) + wob * .5; top = np.clip((e - 1.5) / 5, 0, 1); top = top * top * (3 - 2 * top); tone = rnd.random((16, 8))[row, col]; tilt = (rnd.random((16, 8)) - .5)[row, col] * (u % bw / bw - .5) + (rnd.random((16, 8)) - .5)[row, col] * (yy % bh / bh - .5)
grit = noise(n, n, 128, 3); cc2 = load('gravel_concrete_03', 'c', (n, n)); hgt = top * 1.0 + tilt * .5 + grit * .45; st = noise(n, n, 5, 5)
c = grade(cc2, (160, 158, 140), .7, .15) * (.86 + .17 * tone + .2 * (st - .5) * 2 + .22 * (grit - .5))[..., None]; joint = np.array([126, 122, 100]) / 255 * (.8 + .5 * grit)[..., None]; c = joint * (1 - top[..., None]) + c * top[..., None]
save(c, 'block_c', 84); save(np.dstack([normal(hgt, .9), .82 + .14 * grit]), 'block_n', 86)

# ---------- 콘크리트 턱 1m 토막: 양 끝에 이음매 ----------
n = 512; cc3 = load('gravel_concrete_03', 'c', (n, n)); nn = load('gravel_concrete_03', 'n', (n, n)); bc = load('brushed_concrete', 'c', (n, n)); st = noise(n, n, 4, 5); yy, xx = np.mgrid[0:n, 0:n]; gap = np.clip((np.minimum(yy, n - 1 - yy) - 1 + (noise(n, n, 40, 2) - .5) * 5) / 4, 0, 1)
c = (grade(cc3, (182, 177, 160), .8, .2) * .6 + grade(bc, (182, 177, 160), .9, .2) * .4) * (.74 + .52 * st)[..., None]; c *= (.62 + .38 * gap)[..., None]
save(c, 'curb_c', 86); save(np.dstack([soft(nn[..., :2], 1.1) + (normal(gap, 1.4) - .5), .84 + .14 * st]), 'curb_n', 88)

# ---------- 격자 덮개(먼 거리): 0.5m × 1m ----------
w, h = 256, 512; yy, xx = np.mgrid[0:h, 0:w]; bar = np.clip(1.6 - np.abs((yy % (h / 32)) - h / 64) / 2.2, 0, 1); rod = np.clip(1.4 - np.abs(((xx + 21) % (w / 6)) - w / 12) / 2, 0, 1); rim = np.clip(8 - np.minimum(xx, w - 1 - xx), 0, 1); end = np.clip(5 - np.minimum(yy, h - 1 - yy), 0, 1)
k = np.maximum.reduce([bar * .62, rod * .95, rim * .8, end * .7]); c = np.array([34, 35, 33]) / 255 * (1 - k[..., None]) + np.array([158, 160, 154]) / 255 * k[..., None]; save(c * (.85 + .3 * noise(h, w, 8, 4))[..., None], 'grate_c', 88)
# 나무껍질: 어린 줄기는 회갈색
b, bn, br = load('japanese_zelkova_bark', 'c', (512, 512)), load('japanese_zelkova_bark', 'n', (512, 512)), load('japanese_zelkova_bark', 'r', (512, 512)); os.makedirs(f'{src}/../work', exist_ok=True); Image.fromarray((np.clip(grade(b, (98, 86, 68), .9, .3), 0, 1) * 255).astype(np.uint8)).save(f'{src}/../work/youngbark.png')
