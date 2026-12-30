"""저지·타이츠·장갑 그림: rider_tex.py <Rocketbox 폴더> <public/tex>. RGB=색, A=저지 색을 곱할 자리"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]; S = 1024
T = np.load(f'{src}/bodytri.npy'); P = np.zeros((S, S, 3), np.float32); C = np.zeros((S, S), bool)
for t in T:
    a = t[:, :2] * [S, -S] + [0, S]; x0, y0 = np.floor(a.min(0)).astype(int) - 1; x1, y1 = np.ceil(a.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S), min(y1, S); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
    d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
    if abs(d) < 1e-9: continue
    u = ((a[1, 1] - a[2, 1]) * (X - a[2, 0]) + (a[2, 0] - a[1, 0]) * (Y - a[2, 1])) / d; v = ((a[2, 1] - a[0, 1]) * (X - a[2, 0]) + (a[0, 0] - a[2, 0]) * (Y - a[2, 1])) / d; w = 1 - u - v
    m = (u > -.02) & (v > -.02) & (w > -.02); P[y0:y1, x0:x1][m] = (u[..., None] * t[0, 2:] + v[..., None] * t[1, 2:] + w[..., None] * t[2, 2:])[m]; C[y0:y1, x0:x1] |= m
idx = nd.distance_transform_edt(~C, return_distances=False, return_indices=True); P = P[idx[0], idx[1]]
x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); ss = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
rng = np.random.default_rng(3); noise = lambda s: (lambda n: (n - n.mean()) / n.std())(nd.gaussian_filter(rng.standard_normal((S, S)), s, mode='wrap'))
arm = ax > .19 + .0 * z; armlen = np.hypot(ax - .21, z - 1.43)          # 어깨에서 손끝까지
arm = (ax > .2) & (z > .8); hand = arm & (armlen > .53); jersey = (z > .915) & ~hand; leg = ~jersey & ~hand
col = np.zeros((S, S, 3), np.float32); mask = np.zeros((S, S), np.float32); black = np.array([.028, .03, .034])
weave = noise(.7) * .03 + noise(9) * .05
col[...] = black * (1 + weave[..., None] * 1.6)
def line(d, w): return 1 - ss(w * .6, w, np.abs(d))
# 저지: 몸판은 바탕색, 옆구리와 소매 안쪽은 짙은 회색
side = ss(.118, .13, ax + (y > 0) * .0 - .02 * np.sin((z - .9) * 5)) * (~arm) * (z < 1.36)
band = ss(.3, .306, armlen) * (1 - ss(.36, .366, armlen)) * arm
main = jersey * (1 - side) * (1 - band * .0); mask[:] = main * 1.0
g = .86 * (1 + weave)
col = np.where((main > 0)[..., None], col * (1 - main[..., None]) + g[..., None] * main[..., None], col)
chest = jersey * (~arm) * (line(z - 1.285, .017) + line(z - 1.245, .006)); chest = np.clip(chest, 0, 1); mask *= 1 - chest; col = col * (1 - chest[..., None]) + np.array([.78, .78, .74]) * chest[..., None]
stripe = arm * (line(armlen - .2, .012) + line(armlen - .235, .005)); stripe = np.clip(stripe, 0, 1); mask *= 1 - stripe; col = col * (1 - stripe[..., None]) + np.array([.78, .78, .74]) * stripe[..., None]
cuff = arm * jersey * ss(.505, .51, armlen); mask *= 1 - cuff; col = col * (1 - cuff[..., None]) + black * cuff[..., None]
collar = jersey * ~arm * ss(1.452, 1.458, z); mask *= 1 - collar; col = col * (1 - collar[..., None]) + black * 1.3 * collar[..., None]
hem = jersey * ~arm * (1 - ss(.93, .934, z)); mask *= 1 - hem; col = col * (1 - hem[..., None]) + black * 1.5 * hem[..., None]
# 등주머니 세 칸과 지퍼
back = (y > .02) & ~arm & jersey; pocket = back * (line(z - 1.09, .0035) * (ax < .125) + ((z > .94) & (z < 1.09)) * line(ax - .043, .003)); col *= (1 - .55 * np.clip(pocket, 0, 1))[..., None]
refl = back * (np.abs(z - 1.072) < .006) * (ax < .03); mask *= 1 - refl; col = np.where(refl[..., None], .72, col)
zipl = (y < -.02) & ~arm & jersey & (ax < .004); mask = np.where(zipl, 0, mask); col = np.where(zipl[..., None], .06, col)
# 타이츠 옆선, 장갑 손등
seam = leg * line(y - .015, .0022) * (ax > .12); col = col * (1 - .4 * seam[..., None]); tab = leg * (np.abs(z - .22) < .028) * line(y - .02, .009) * (ax > .13); col = col * (1 - tab[..., None]) + .6 * tab[..., None]
glove = hand * ss(.0, .6, noise(3)) * .02; col += glove[..., None]
Image.fromarray((np.dstack([np.clip(col, 0, 1) ** (1 / 2.2), mask]) * 255).astype(np.uint8), 'RGBA').save(f'{out}/rider_body.webp', quality=88, alpha_quality=95, method=6, exact=True)
# 주름: 허리·겨드랑이·팔꿈치·무릎 뒤에 몰린다
h = nd.gaussian_filter1d(rng.standard_normal((S, S)), 26, axis=1, mode='wrap'); h = nd.gaussian_filter1d(h, 4.5, axis=0, mode='wrap'); h /= h.std(); h2 = nd.gaussian_filter1d(nd.gaussian_filter1d(rng.standard_normal((S, S)), 11, axis=1, mode='wrap'), 2.4, axis=0, mode='wrap'); h2 /= h2.std()
amp = .25 + .9 * np.exp(-((z - 1.02) / .09) ** 2) * ~arm + .7 * np.exp(-((ax - .19) / .05) ** 2) * (z > 1.2) + .9 * np.exp(-((armlen - .285) / .05) ** 2) * arm + .55 * np.exp(-((z - .5) / .06) ** 2) * leg + .5 * np.exp(-((z - .87) / .05) ** 2) * leg + .5 * np.exp(-((z - .17) / .04) ** 2) * leg
amp *= np.where(leg, .55, 1) * np.where(hand, .4, 1); hh = nd.gaussian_filter((h + .5 * h2) * amp, 1) * 2.1 + noise(.6) * .05
gy, gx = np.gradient(hh); n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(f'{out}/rider_body_n.webp', quality=86, method=6)
for a, k, o in (('01', 'head_color', 'rider_head'), ('04', 'body_color', 'rider_shoe')):
    Image.open(f'{src}/Sports_Male_{a}/{k}.tga').convert('RGB').resize((1024, 1024) if o == 'rider_head' else (512, 512), Image.LANCZOS).save(f'{out}/{o}.webp', quality=84, method=6)
