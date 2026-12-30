"""잎·풀 카드 그림을 줄이고 테두리 색을 번지게 해서 한 장으로 묶는다: pack_cards.py <작업 폴더> <public/tex>"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
work, out = sys.argv[1:3]
S = 2048
def load(n, w):
    a = np.frombuffer(open(f'{work}/out/{n}.rgba', 'rb').read(), np.uint8).reshape(S, S, 4)[::-1].astype(np.float32) / 255
    k = S // w; a = a.reshape(w, k, w, k, 4)
    al = a[..., 3:]; rgb = (a[..., :3] * al).sum((1, 3)); A = al.sum((1, 3))
    rgb = rgb / np.maximum(A, 1e-6); A = A[..., 0] / (k * k)
    idx = nd.distance_transform_edt(A < 0.12, return_distances=False, return_indices=True)
    rgb = rgb[idx[0], idx[1]]
    return np.dstack([rgb, A])
# 11월 중순 빛깔: 채도와 밝기를 실제 사진(두물머리·팔당 현장 사진)에 맞춰 눌러 준다
TONE = {'oak0': (.5, 1.05), 'oak1': (.45, .95), 'oak2': (.42, .95), 'bare': (.6, .9), 'gold0': (.5, .95), 'gold1': (.44, .9), 'olive': (.52, .95), 'willow': (.8, 1.1), 'larch': (.72, 1.1), 'brush': (.7, 1.05), 'pine0': (.8, 1.2), 'pine1': (.8, 1.2), 'fir0': (.7, 1.0), 'turf1': (.7, 1.5), 'turf0': (.72, .95), 'silver': (.95, .92), 'mid1': (.75, 1.0), 'fall0': (.6, .9), 'fall1': (.6, .9)}
HUE = {'oak': (.9, 1.08, .86), 'bar': (.9, 1.06, .9), 'gol': (.95, 1.07, .85), 'fal': (.93, 1.05, .9), 'tur': (1, 1.02, .85)}
def toned(n, w):
    a = load(n, w); s, g = TONE.get(n, (1, 1)); l = (a[..., :3] @ np.array([.3, .59, .11], np.float32))[..., None]; t = np.array(HUE.get(n[:3], (1, 1, 1)), np.float32); a[..., :3] = np.clip((l + (a[..., :3] - l) * s) * g * t, 0, 1); return a
def sheet(names, cols, w, file, q=86):
    rows = -(-len(names) // cols); im = np.zeros((rows * w, cols * w, 4), np.float32)
    for i, n in enumerate(names): im[i // cols * w:i // cols * w + w, i % cols * w:i % cols * w + w] = toned(n, w)
    Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{out}/{file}', quality=q, alpha_quality=90, method=6, exact=True)
    print(file, os.path.getsize(f'{out}/{file}'))
os.makedirs(out, exist_ok=True)
sheet(['oak0', 'oak1', 'oak2', 'gold0', 'gold1', 'olive', 'willow', 'bare', 'pine0', 'pine1', 'fir0', 'larch', 'brush'] , 4, 512, 'leaves.webp')
sheet(['turf0', 'turf1', 'mid0', 'mid1', 'silver', 'reed', 'fall0', 'fall1'], 4, 512, 'grass.webp')
