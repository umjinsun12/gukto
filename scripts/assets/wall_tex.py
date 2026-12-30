"""담과 벽 무늬: python3 -I scripts/assets/wall_tex.py <Poly Haven 1k 그림 폴더> <public/tex>
한 칸은 가로 4m, 세로 2m 이고 네 변이 이어 붙는다. 위에서부터 LOOKS 차례로 쌓는다(world/walls.ts 의 칸 번호와 같다).
줄눈과 돌 모양은 여기서 그리고, 콘크리트와 돌의 잔결만 Poly Haven(CC0) concrete_floor_worn_001 과 rock_face_03(저장소의 rock_c.webp)에서 가져온다. 참고 자료 그림은 쓰지 않는다.
wall_c: 색. 칸마다 평균이 같아서 재질에서 tone 을 곱하면 담의 평균색이 tone 이 된다
wall_n: R,G 노멀, B 칠이 남은 정도(paint 칸만 쓴다)"""
import sys, os
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
W, H, PX = 1024, 512, 256; rnd = np.random.default_rng(7)
LOOKS = ('block', 'brick', 'rubble', 'ashlar', 'paint', 'lattice', 'daub')
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X = (X + .5) / PX; Y = (H - Y - .5) / PX      # m. Y 는 위로
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def blur(a, s):
    k = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(a.shape[0])[:, None] ** 2 + np.fft.rfftfreq(a.shape[1])[None] ** 2)); return np.fft.irfft2(np.fft.rfft2(a) * k, a.shape).astype(np.float32)
def noise(sx, sy=None):
    """이어 붙는 흐린 얼룩. 평균 0, 표준편차 1. sx, sy 는 얼룩의 크기(m)"""
    sy = sy or sx; k = np.exp(-2 * np.pi ** 2 * ((np.fft.fftfreq(H) * sy * PX) ** 2)[:, None] - 2 * np.pi ** 2 * ((np.fft.rfftfreq(W) * sx * PX) ** 2)[None]); a = np.fft.irfft2(np.fft.rfft2(rnd.standard_normal((H, W))) * k, (H, W)); return ((a - a.mean()) / a.std()).astype(np.float32)
def grain(p, size, rep):
    """그림의 잔결만: 큰 밝기 흐름을 빼고 평균 0, 표준편차 1"""
    a = np.asarray(Image.open(p).convert('L').resize((size, size), Image.LANCZOS), np.float32); a = np.tile(a, rep)[:H, :W]; a = a - blur(a, 40); return a / a.std()
con = grain(f'{src}/concrete_floor_worn_001_c.jpg', 512, (1, 2)); rock = grain('public/tex/rock_c.webp', 512, (1, 2))
def course(w, h, off=.5):
    """줄쌓기: (줄, 칸, 칸 안의 가로 자리 m, 세로 자리 m, 줄마다의 어긋남)"""
    j = np.floor(Y / h).astype(int); x = X + (j % 2) * w * off; i = np.floor(x / w).astype(int) % round(4 / w); return j, i, x % w, Y % h
def pick(j, i, k=0): t = np.random.default_rng(91 + k).random((64, 64)); return t[j % 64, i % 64].astype(np.float32)
def edge(x, y, w, h): return np.minimum(np.minimum(x, w - x), np.minimum(y, h - y))
col, hgt, msk = {}, {}, {}
gray = lambda l, r=1., g=1., b=1.: np.dstack([l * r, l * g, l * b])

# 시멘트 블록 40×20cm: 블록마다 밝기가 다르고, 줄눈은 얕게 들어가며, 허연 물자국과 검은 때가 있다
j, i, x, y = course(.4, .2); e = edge(x, y, .4, .2) + noise(.012) * .0012; m = st(.003, .010, e); t = pick(j, i); run = noise(.018, .16)
l = .78 + .24 * (t - .5) + con * .055 + noise(.35) * .06 + noise(.010) * .05; l = l * (.55 + .45 * m) * (1 - .16 * st(.7, 2, noise(.05, .3))); w = st(.9, 2.2, run) * m * (.25 + .75 * (pick(j, i, 1) > .45)); l = l + w * .30
col['block'] = gray(l, 1.02, 1., .955 + .03 * w); hgt['block'] = m * .008 + con * .0005 + (t - .5) * .002

# 붉은 벽돌 21×7cm
j, i, x, y = course(4 / 19, 2 / 28); e = edge(x, y, 4 / 19, 2 / 28) + noise(.01) * .0008; m = st(.003, .008, e); t = pick(j, i); l = (.72 + .24 * (t - .5) + con * .05 + noise(.2) * .05)
c = gray(l, 1.34, .82, .70); g = gray(.62 + con * .05, 1.05, 1., .94); col['brick'] = g * (1 - m[..., None]) + c * m[..., None]; hgt['brick'] = m * .006 + con * .0004

def voronoi(n, ax, seed, jit=.9, rows=None):
    """이어 붙는 돌 나누기: 첫째·둘째로 가까운 씨앗까지의 거리와 번호. ax 는 가로로 눕힌 정도"""
    q = np.random.default_rng(seed); ny = rows; nx = round(n / ny); P = np.array([((a + .5 * (b % 2) + (q.random() - .5) * jit) * 4 / nx % 4, (b + .5 + (q.random() - .5) * jit * .8) * 2 / ny) for b in range(ny) for a in range(nx)], np.float32); d1 = np.full((H, W), 9., np.float32); d2 = d1.copy(); k1 = np.zeros((H, W), int); u, v = X + noise(.05) * .012, Y + noise(.05) * .012; ox, oy = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    for k, (a, b) in enumerate(P):
        dx = (u - a + 2) % 4 - 2; dy = (v - b + 1) % 2 - 1; d = np.sqrt((dx / ax) ** 2 + dy ** 2); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); k1 = np.where(near, k, k1); ox = np.where(near, dx, ox); oy = np.where(near, dy, oy); d1 = np.where(near, d, d1)
    return d1, d2, k1, ox, oy
# 막돌을 쌓은 담(새재 227): 20~35cm 둥근 돌, 틈은 깊고 어둡다. 위쪽을 보는 면이 밝다
d1, d2, k, ox, oy = voronoi(168, 1.22, 5, rows=12); f = d2 - d1; m = st(.012, .055, f + noise(.02) * .004); tn = np.random.default_rng(3).random((400, 4)).astype(np.float32); t, tx, ty, hu = (tn[k][..., q] for q in range(4)); dome = np.clip(f / .16, 0, 1) ** .5
l = (.62 + .34 * t + rock * .10 + noise(.12) * .05) * (.16 + .84 * m) * (.80 + .20 * dome) * (1 + .7 * oy); col['rubble'] = gray(l, 1.02 + .06 * (hu - .5), 1., .95 - .08 * (hu - .5)); hgt['rubble'] = m * .03 + dome * .035 + (ox * (tx - .5) + oy * (ty - .5)) * .25 * m + rock * .0016

# 네모나게 다듬은 돌(북한강 35, 새재 236): 줄 높이 25cm 안팎, 돌마다 길이가 다르고 겉이 거칠게 튀어나왔다
rows = np.array([.26, .22, .28, .24, .25, .23, .27, .25]); top = np.cumsum(rows); j = np.searchsorted(top, np.clip(Y + noise(.12) * .004, 0, 1.9999)); y0 = np.r_[0, top][j]; q = np.random.default_rng(12); e = np.zeros((H, W), np.float32); k = np.zeros((H, W), int); fx = np.zeros((H, W), np.float32)
for b in range(8):
    n = 11; c = np.sort((np.arange(n) + (q.random(n) - .5) * .62 + .5 * (b % 2)) * 4 / n % 4); xx = (X + noise(.12) * .004) % 4; a = np.searchsorted(c, xx); lo, hi = np.r_[c[-1] - 4, c][a], np.r_[c, c[0] + 4][a]; r = j == b; e = np.where(r, np.minimum(np.minimum(xx - lo, hi - xx), np.minimum(Y - y0, rows[b] - (Y - y0))), e); k = np.where(r, a % n + b * n, k); fx = np.where(r, (xx - lo) / (hi - lo) - .5, fx)
m = st(.004, .016, e + noise(.015) * .002); t = tn[k][..., 0]; tx = tn[k][..., 1]; ty = tn[k][..., 2]; fy = (Y - y0) / rows[np.minimum(j, 7)] - .5; dome = np.clip(e / .09, 0, 1) ** .6
l = (.62 + .42 * t + rock * .10 + noise(.2) * .06) * (.34 + .66 * m) * (1 + .22 * fy); col['ashlar'] = gray(l, 1.03, 1., .93); hgt['ashlar'] = m * .012 + dome * .030 + (fx * (tx - .5) + fy * (ty - .5)) * .05 * m + rock * .0016

# 칠한 콘크리트: 칠이 일어나 벗겨진 자리에 회색 콘크리트가 드러난다. 벗겨진 곳은 세로로 길고 몇 군데에 몰린다
peel = st(1.95, 2.15, noise(.018, .032) * .75 + noise(.16, .30) * .80 + noise(.006) * .22); pin = st(3.3, 3.6, noise(.007)); bare = np.clip(peel + pin, 0, 1); rim = np.clip(blur(bare, 2) - bare, 0, 1)
l = .92 + con * .022 + noise(.5) * .028 - st(.8, 2.4, noise(.03, .5)) * .07; col['paint'] = gray(l * (1 - .5 * rim)) * (1 - bare[..., None]) + gray(.60 + con * .06, 1.02, 1., .95) * bare[..., None]; hgt['paint'] = -bare * .0025 + con * .0004; msk['paint'] = 1 - bare

# 구멍 난 블록 벽(새재 215): 40×20cm 블록이 한 칸 걸러 튀어나오고, 사이는 깊이 들어가 어둡다. 튀어나온 것의 윗면과 옆모서리만 밝다
j, i, x, y = course(.4, .2); up = x < .20 + .07 * pick(j, i, 2); t = pick(j, i); a = np.minimum(x, np.minimum(y, .2 - y)); lit = np.maximum(st(.045, .02, .2 - y), st(.05, .025, x)) * up
brow = .150 - .06 * (pick(j, i, 4) > .6) - .15 * (pick(j, i, 5) > .88); arm = (~up) & (y > brow); dark = (~up) & ~arm; pit = st(0, .10, brow - y) * dark; l = np.where(up, .52 + .40 * (t - .5), np.where(arm, .60 + .34 * (pick(j, i, 6) - .5), .24 - .13 * pit)); l = l + lit * .20 + con * .06 * (1 - .6 * dark) + noise(.3) * .05; l = l * (1 - .45 * st(.006, .001, np.abs(a)) * up); hue = pick(j, i, 3)
col['lattice'] = gray(np.clip(l, .04, 2), 1.05 + .10 * (hue > .55), 1. - .03 * (hue > .55), .97 - .03 * (hue > .55)); hgt['lattice'] = blur(np.where(up, .05, np.where(arm, .035, 0.)).astype(np.float32), 1.2) + con * .0006

# 시멘트를 바른 낡은 담(새재 199): 바른 겉이 떨어진 자리에 블록이 드러나고, 실금과 검은 때가 있다
flake = st(.75, .95, noise(.16, .12) + noise(.02) * .22); rim = np.clip(blur(flake, 3) - flake, 0, 1); cr = np.abs(noise(.22, .16) + noise(.03) * .10); crack = st(.016, .004, cr) * st(.6, 1.2, noise(.4)); soot = st(.0, 1.6, noise(.10, .16) + noise(.02) * .35)
l = (.88 + con * .05 + noise(.3) * .07) * (1 - .52 * soot) * (1 - .6 * crack) * (1 - .55 * rim); b = col['block'][..., 1] * .80; l2 = l * (1 - flake) + b * flake; warm = st(-.5, 1.5, noise(.3)); col['daub'] = gray(l2, 1.05 + .04 * warm, 1., .88 - .05 * warm); hgt['daub'] = (1 - flake) * .010 + flake * hgt['block'] * .6 - crack * .004 + con * .0006

CO, NO = [], []
for n in LOOKS:
    c = np.clip(col[n], 0, None); w = msk.get(n, np.ones((H, W), np.float32)); lum = (c * w[..., None]).sum((0, 1)) / w.sum(); c = np.clip(c / lum * .58, 0, 1); c = np.where(c > .8, .8 + (c - .8) * .4, c); CO.append(c)      # 색마다 평균을 sRGB 0.58 로 맞춘다. 그래서 tone 이 곧 담의 평균색이다
    h = hgt[n]; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * PX / 2; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * PX / 2; z = 1 / np.sqrt(gx * gx + gy * gy + 1); NO.append(np.dstack([-gx * z * .5 + .5, -gy * z * .5 + .5, w])); print(n, c.mean((0, 1)).round(3))
for name, a, q, s in (('wall_c', np.vstack(CO), 76, 1), ('wall_n', np.vstack(NO), 78, 2)):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize((im.width // s, im.height // s), Image.BOX) if s > 1 else im; p = f'{out}/{name}.webp'; im.save(p, quality=q, method=6); print(p, im.size, os.path.getsize(p))
