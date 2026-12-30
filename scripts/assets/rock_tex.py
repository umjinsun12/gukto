"""바위 재질 그림: python3 -I scripts/assets/rock_tex.py <rock_face_03 1k 그림 폴더> <public/tex>
원본은 Poly Haven(CC0) rock_face_03 의 diff·nor_gl·ao(rf3_*.jpg). 색은 cliffs.ts 가 점마다 곱하므로 여기서는 회색에 가깝게 고르고,
한 장이 되풀이되어도 눈에 띄지 않게 큰 밝기 흐름을 뺀다. 노멀 그림의 B 에는 틈의 그늘(ao)을 담는다"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
load = lambda n, m: np.asarray(Image.open(f'{src}/rf3_{n}.jpg').convert(m), np.float32) / 255
c, n, a = load('diff', 'RGB'), load('nor_gl', 'RGB'), load('ao', 'L'); S = c.shape[0]
c = c / c.mean((0, 1)) * 0.6; l = c.mean(2, keepdims=True); c = l + (c - l) * 0.55
t = Image.fromarray((np.tile(np.clip(c, 0, 1), (3, 3, 1)) * 255).astype(np.uint8)).resize((768, 768)).filter(ImageFilter.GaussianBlur(40)).resize((S * 3, S * 3)).crop((S, S, S * 2, S * 2))
c = np.clip(c - (np.asarray(t, np.float32) / 255 - 0.6) * 0.8, 0, 1)
for name, im, q in (('rock_c', c, 78), ('rock_n', np.dstack([n[..., 0], n[..., 1], a]), 80)):
    p = f'{out}/{name}.webp'; Image.fromarray((im * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6); print(p, os.path.getsize(p), im.mean((0, 1)))
