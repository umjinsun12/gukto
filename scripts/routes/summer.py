#!/usr/bin/env python3
"""땅에 입히는 위성 영상(ground.webp)만 다른 날짜의 장면으로 바꾼다. 지표 분류(terrain.bin)는 두 계절로 가른 그대로 둔다.

  summer.py <설정.json> <조각 폴더> <받은 화소를 둘 임시 폴더>

설정의 sentinel.ground: scenes(먼저 쓰는 차례의 장면 경로), date, to(이 거리까지만), blend(끝에서 앞 영상으로 이어지는 거리)
밝기는 모든 조각에 같은 값으로 맞춘다. 그래야 조각이 바뀌는 자리에서 색이 뛰지 않는다. 같은 조각을 다시 돌려도 임시 폴더의 앞 영상에서 이어진다."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import prepare_imagery as im

cfg, out, tmp = json.load(open(sys.argv[1])), Path(sys.argv[2]), Path(sys.argv[3]); tmp.mkdir(parents=True, exist_ok=True)
G = cfg['sentinel']['ground']; route = json.load(open(out / 'route.json')); P = np.array(route['p']).reshape(-1, 3)
S = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 2])))]; parts = [p for p in route['parts'] if p['span'][0] < G['to']]
root = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'


def raw(d):
    f = tmp / f'{d}.npy'
    if f.exists(): return np.load(f)
    _, g, o = im.grid_of(out / d); t = im.target(g, o, 5); a = None
    for s in G['scenes']:
        with ThreadPoolExecutor(3) as ex: x = np.stack([r[0] for r in ex.map(lambda b: im.warp(f'{root}{s}/{b}.tif', t), ('B04', 'B03', 'B02'))])
        a = x if a is None else np.where(a.min(0) > 0, a, x)
        if (a.min(0) > 0).mean() > 0.9999: break
    print(d, a.shape, '빈 곳', (a.min(0) <= 0).mean().round(4), flush=True); np.save(f, a.astype(np.float32)); return a


def dry(a, d):
    """물 화소(세 띠가 모두 어둡다)와 그 물이 번진 둘레 10m 를 가까운 땅 색으로 바꾼다. 강과 못은 물판이 덮으므로, 물가와 메운 자리에 짙은 얼룩이 남지 않는다"""
    g = json.loads((out / d / 'vector.json').read_text())['grid']; n = g['w'] * g['h']; c = np.frombuffer((out / d / 'terrain.bin').read_bytes(), 'u1')[3 * n:4 * n].reshape(g['h'], g['w'])
    # 산그늘의 숲도 물만큼 어둡다. 지표 분류의 물에서 45m 안만 본다
    near = np.asarray(Image.fromarray(((c == 6) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).resize((a.shape[2], a.shape[1]), 0)) > 0
    wet = near & (a[1] < 520) & (a[0] < 400) & (a.min(0) > 0); wet = np.asarray(Image.fromarray((wet * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    b, left, w0 = a.copy(), wet.copy(), (~wet).astype(np.float32)
    for r in (4, 10, 30, 90):
        blur = lambda x: box(box(x, r), r)
        w = blur(w0); k = left & (w > 0.04)
        for c in range(3): b[c][k] = (blur(a[c] * w0) / np.maximum(w, 1e-6))[k]
        left &= ~k
    return b


def box(x, r):
    p = np.pad(x, r + 1, mode='edge').astype(np.float64).cumsum(0).cumsum(1); n = 2 * r + 1; h, w = x.shape
    return ((p[n:n + h, n:n + w] - p[:h, n:n + w] - p[n:n + h, :w] + p[:h, :w]) / n / n).astype(np.float32)


with ThreadPoolExecutor(3) as ex: A = dict(zip([p['dir'] for p in parts], ex.map(raw, [p['dir'] for p in parts])))
pool = np.concatenate([a[:, ::9, ::9].reshape(3, -1) for a in A.values()], 1); pool = pool[:, pool.min(0) > 0]
lo = np.percentile(pool, 0.5, axis=1)[:, None, None]; hi = np.percentile(pool, 99.4); print('어두운 끝', lo.ravel(), '밝은 끝', hi)
for p in parts:
    d = p['dir']; A[d] = dry(A[d], d); x = np.clip((A[d] - lo) / (hi - lo.mean()), 0, 1) ** G.get('gamma', 0.58); m = x.mean(0, keepdims=True); x = np.clip(m + (x - m) * 1.12, 0, 1)
    # 온실, 지붕, 마당은 10m 화소로 번져 허옇게 보인다. 밝은 쪽을 눌러 마른 흙빛에 두고, 지나친 초록은 풀빛으로 되돌린다
    m = x.mean(0, keepdims=True); k = G.get('knee', 0.30); x = x * np.where(m > k, (k + (m - k) * 0.3) / np.maximum(m, 1e-4), 1); g = np.maximum(x[1] - x[0] - 0.07, 0); x[0] += g * 0.55; x[2] -= g * 0.15; b = np.maximum(m[0] - k, 0) * 0.16; x[0] += b; x[2] -= b; m = x.mean(0, keepdims=True); w = np.clip(1 - (x[1] - np.maximum(x[0], x[2])) / 0.05, 0, 1); x = np.clip(m + np.array([-.006, .018, -.018])[:, None, None] * w + (x - m) * (1 - 0.6 * w), 0, 1)  # 지붕과 마당의 붉고 푸른 얼룩
    keep = tmp / f'{d}-before.webp'
    if not keep.exists(): keep.write_bytes((out / d / 'ground.webp').read_bytes())
    if p['span'][1] > G['to'] - G['blend']:
        g = json.loads((out / d / 'vector.json').read_text())['grid']; h, w = x.shape[1:]; X, Z = np.meshgrid(g['x0'] + (np.arange(w) + .5) * 5, g['z0'] + (np.arange(h) + .5) * 5); a, b = p['span']; k = (S >= a) & (S <= b); Q = P[k][::5]; q = S[k][::5]
        near = np.concatenate([np.argmin((X[i:i + 40, :, None] - Q[:, 0]) ** 2 + (Z[i:i + 40, :, None] - Q[:, 2]) ** 2, -1) for i in range(0, h, 40)]); t = np.clip((G['to'] - q[near]) / G['blend'], 0, 1); t = t * t * (3 - 2 * t)
        old = np.moveaxis(np.asarray(Image.open(keep).convert('RGB').resize((w, h))).astype(np.float32) / 255, 2, 0); x = old + (x - old) * t
    im.save(x, out / d / 'ground.webp', 86)
    (out / d / 'ground.json').write_text(json.dumps(dict(source='Copernicus Sentinel-2 L2A', scene=G['scenes'][0].split('/')[-1], date=G['date'], resolution=10, credit=f"Contains modified Copernicus Sentinel data {G['date'][:4]}"), ensure_ascii=False, indent=1))
