"""하늘 사진(HDRI)과 바닥 재질을 웹용으로 줄인다: prepare_sky_ground.py <원본 폴더> <public/tex>
하늘은 위쪽 절반의 줄만 그대로 떼어 쓰고, 산란광(구면조화 계수)은 여기서 미리 계산한다."""
import sys, os, re, json
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
raw = open(f'{src}/hdr/autumn_field_puresky.hdr', 'rb').read()
m = re.search(rb'-Y (\d+) \+X (\d+)\n', raw); H, W = int(m[1]), int(m[2]); p = m.end(); KEEP = H // 2 + 24
img = np.zeros((H, W, 4), np.uint8); cut = 0
for y in range(H):
    assert raw[p] == 2 and raw[p + 1] == 2; p += 4
    for c in range(4):
        x = 0
        while x < W:
            n = raw[p]; p += 1
            if n > 128: img[y, x:x + n - 128, c] = raw[p]; p += 1; x += n - 128
            else: img[y, x:x + n, c] = np.frombuffer(raw[p:p + n], np.uint8); p += n; x += n
    if y == KEEP - 1: cut = p
open(f'{out}/sky.hdr', 'wb').write(raw[:m.start()] + b'-Y %d +X %d\n' % (KEEP, W) + raw[m.end():cut])
f = img[..., :3].astype(np.float64) * (2.0 ** (img[..., 3].astype(np.float64) - 136))[..., None]
lum = f @ [.2126, .7152, .0722]; sy, sx = np.unravel_index(lum.argmax(), lum.shape)
el = 90 - (sy + .5) / H * 180; print('sun u', (sx + .5) / W, 'el', el, 'max', lum.max())
up = f[:H // 2].copy(); cap = 6 * np.median(lum[:H // 2]); up = np.minimum(up, cap)
th = (np.arange(H // 2) + .5) / H * np.pi; ph = (np.arange(W) + .5) / W * 2 * np.pi
# three.js 의 equirect: u = atan(z, x)/2pi + .5
az = ph - np.pi; T, A = np.meshgrid(th, az, indexing='ij'); d = np.stack([np.sin(T) * np.cos(A), np.cos(T), np.sin(T) * np.sin(A)], -1); w = np.sin(T) * (np.pi / H) * (2 * np.pi / W)
Eup = (up * (d[..., 1] * w)[..., None]).sum((0, 1)); print('sky irradiance', Eup, 'cap', cap)
hz = up[int(H / 2 * .955):int(H / 2 * .99)].mean(0); k = hz.reshape(16, W // 16, 3).mean(1); sun16 = int(sx / W * 16)
json.dump(dict(sunU=(sx + .5) / W, sunEl=el, irr=Eup.tolist(), horizon=np.roll(k, -sun16, 0).round(4).tolist(), zenith=up[:40].mean((0, 1)).round(4).tolist()), open(os.path.join(sys.argv[1], 'sky.json'), 'w'))
# 구면조화(방위는 해 기준으로 돌린 뒤 저장하지 않고, 실행 때 돌린다)
def Y(d): x, y, z = d[..., 0], d[..., 1], d[..., 2]; return np.stack([0 * x + .282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], -1)
print(open(os.path.join(sys.argv[1], 'sky.json')).read())
for n, o in (('asphalt_04', 'asphalt'), ('withered_grass', 'straw'), ('forest_leaves_04', 'litter'), ('ganges_river_pebbles', 'pebble'), ('grass_path_3', 'dirt'), ('sparse_grass', 'moss')):
    Image.open(f'{src}/{n}/Diffuse.jpg').convert('RGB').save(f'{out}/g_{o}.webp', quality=82, method=6)
    Image.open(f'{src}/{n}/nor_gl.jpg').convert('RGB').save(f'{out}/n_{o}.webp', quality=80, method=6)
for n, o in (('bark_brown_02', 'bark'), ('pine_bark', 'pinebark')): Image.open(f'{src}/{n}/Diffuse.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{out}/{o}.webp', quality=80, method=6)
# --- 장면 기준(해가 남서쪽)으로 돌린 구면조화 계수. src/render/atmosphere.ts 의 SH 에 옮겨 적는다 ---
S = np.array([-.62, .48, .6]); turn = np.arctan2(S[2], S[0]) - (sx + .5 - W / 2) / W * 2 * np.pi
A2 = az + turn; T, A = np.meshgrid(th, A2, indexing='ij'); d = np.stack([np.sin(T) * np.cos(A), np.cos(T), np.sin(T) * np.sin(A)], -1)
sh = np.einsum('hwk,hwc,hw->kc', Y(d), up, w)
g = np.array([.23, .175, .11]); d2 = d.copy(); d2[..., 1] *= -1; sh += np.einsum('hwk,c,hw->kc', Y(d2), g, w)
print('turn', turn / (2 * np.pi)); print('SH', [[round(float(v), 4) for v in r] for r in sh])
