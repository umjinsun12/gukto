"""나무 높이 지도에서 필요한 구간만 읽어 5m 칸 표로 줄인다.
자료: Meta·WRI Canopy Height Maps v2 (CC BY 4.0) https://registry.opendata.aws/dataforgood-fb-forestsv2/
사용: python3 scripts/prepare_canopy.py <타일 주소나 파일> public/data/neungnae-yangsu
바꾼 점: 노선 주변만 잘라 5m 칸에서 90번째 백분위 높이와 3m 이상인 넓이 비율을 구하고 두 값을 한 PNG에 담는다."""
import json, math, sys
import numpy as np, rasterio
from PIL import Image
from rasterio.warp import transform
from rasterio.windows import Window, from_bounds
src, out = sys.argv[1:3]
v = json.load(open(f'{out}/vector.json')); la, lo = v['origin']; k = 111320 * math.cos(math.radians(la)); P = v['route']['p']; M, C = 520, 5
x0, x1, z0, z1 = min(P[0::3]) - M, max(P[0::3]) + M, min(P[2::3]) - M, max(P[2::3]) + M
w, h = int((x1 - x0) / C), int((z1 - z0) / C); N = 5
with rasterio.open(src) as d:
    print(d.crs, d.res, d.shape, d.bounds, d.nodata, d.dtypes)
    X, Z = np.meshgrid(x0 + (np.arange(w * N) + .5) * C / N, z0 + (np.arange(h * N) + .5) * C / N)
    E, S = transform('EPSG:4326', d.crs, (lo + X.ravel() / k).tolist(), (la - Z.ravel() / 110988).tolist())
    E, S = np.array(E), np.array(S); win = from_bounds(E.min(), S.min(), E.max(), S.max(), d.transform).round_offsets().round_lengths(); win = Window(win.col_off - 2, win.row_off - 2, win.width + 4, win.height + 4)
    A = d.read(1, window=win, boundless=True, fill_value=0).astype(np.float32); T = d.window_transform(win)
    if d.nodata is not None: A[A == d.nodata] = 0
    c = np.clip(((E - T.c) / T.a).astype(int), 0, A.shape[1] - 1); r = np.clip(((S - T.f) / T.e).astype(int), 0, A.shape[0] - 1)
B = A[r, c].reshape(h, N, w, N).transpose(0, 2, 1, 3).reshape(h, w, N * N)
H, F = np.percentile(B, 90, axis=2), (B >= 3).mean(axis=2)
im = np.dstack([np.clip(H * 8, 0, 255), F * 255, np.zeros_like(H)]).astype(np.uint8); Image.fromarray(im).save(f'{out}/canopy.png', optimize=True)
v['canopy'] = {'x0': round(x0, 1), 'z0': round(z0, 1), 'cell': C, 'w': w, 'h': h}; json.dump(v, open(f'{out}/vector.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(w, h, '높이 최대', H.max(), '평균', H[H > 3].mean(), '나무 칸 비율', (F > .3).mean())
