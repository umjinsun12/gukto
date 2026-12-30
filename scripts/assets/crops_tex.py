"""작물 그림 묶기: python3 -I scripts/assets/crops_tex.py <crops.py 의 작업 폴더> <public/tex>
crops_c.webp: 잎 그림 2048×1024(투명). crops_t.webp: 위에서 본 바닥 512×2048, 위에서부터 배추·콩·푸른 벼·익은 벼, 빈 곳은 흙색으로 채운다"""
import sys, os
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
def bleed(i):
    """투명한 곳의 색을 둘레의 잎 색으로 채운다. 멀리서 그림을 줄여도 테두리가 검게 보이지 않는다"""
    a = np.asarray(i.convert('RGBA'), np.float32); k = a[..., 3:] / 255; c, w = a[..., :3] * k, k.copy(); o = np.where(k > .5, a[..., :3], 0); done = k > .5; n = 1
    while n <= 512:
        h, W = c.shape[0] // 2, c.shape[1] // 2; c = c[:h * 2, :W * 2].reshape(h, 2, W, 2, 3).sum((1, 3)); w = w[:h * 2, :W * 2].reshape(h, 2, W, 2, 1).sum((1, 3)); n *= 2; up = lambda x: x.repeat(n, 0).repeat(n, 1); ok = up(w) > .02; f = up(c / np.maximum(w, 1e-4)); o = np.where(done, o, np.where(ok, f, o)); done |= ok
        if h < 2 or done.all(): break
    return Image.fromarray(np.concatenate([o, a[..., 3:]], -1).clip(0, 255).astype(np.uint8), 'RGBA')
def save(i, name, q): i.save(f'{out}/{name}.webp', quality=q, method=6, exact=True, alpha_quality=80); print(name, i.size, os.path.getsize(f'{out}/{name}.webp'))
save(bleed(Image.open(f'{src}/crops.png')), 'crops_c', 84)
t = Image.new('RGB', (512, 2048))
for k, n in enumerate(('cabbage', 'soy', 'rice', 'ripe')): i = Image.open(f'{src}/top_{n}.png').convert('RGBA'); g = Image.new('RGBA', i.size, ((104, 80, 56), (34, 44, 22), (30, 48, 14), (76, 68, 16))[k] + (255,)); g.alpha_composite(i); t.paste(g.convert('RGB'), (0, k * 512))
save(t, 'crops_t', 78)
