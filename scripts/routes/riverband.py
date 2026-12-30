#!/usr/bin/env python3
"""OSM 에 물 윤곽 없이 가운데 선만 있는 강에, 위성 영상으로 잰 폭을 붙여 물 윤곽을 만든다.

사용: python3 -I scripts/routes/riverband.py <설정 json> <raw> <강 이름:A-B> [...]
  A-B 는 노선 거리(m). 노선의 그 범위에서 1.5km 안에 있는 강만 만든다
  <raw>/line.json, <raw>/a*.json 과 설정의 sentinel(가을 영상 B03, B08)을 읽고 <raw>/a_river.json 을 쓴다. 이어서 prepare_namhangang.py 를 돌린다
폭: 선을 따라 20m 마다 옆으로 물 지수(초록-근적외)/(초록+근적외)가 큰 칸을 잇는다. 여울처럼 물이 뚜렷하지 않은 곳은 앞뒤를 이어 어림하고, 14m 보다 좁게 두지 않는다.
영상은 10m 칸 하나, 하루의 물이라 폭은 어림이다. 이미 물 윤곽이 있는 강에는 쓰지 않는다."""
import glob, json, math, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import prepare_imagery as imagery

cfg, raw, want = json.load(open(sys.argv[1])), Path(sys.argv[2]), [a.rsplit(':', 1) for a in sys.argv[3:]]
LA, LO = cfg['origin']; KX, KY = 111320 * math.cos(math.radians(LA)), 110988
xy = lambda la, lo: ((lo - LO) * KX, (la - LA) * KY); ll = lambda x, y: {'lat': round(y / KY + LA, 7), 'lon': round(x / KX + LO, 7)}
L = np.array([xy(*p) for p in json.load(open(raw / 'line.json'))['q']]); c = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; S = np.arange(0, c[-1], 20.); near = cKDTree(np.c_[np.interp(S, c, L[:, 0]), np.interp(S, c, L[:, 1])])
s, out, seen = cfg['sentinel'], [], set()
for f in sorted(glob.glob(str(raw / 'a[0-9]*.json'))):
    for e in json.load(open(f))['elements']:
        t = e.get('tags', {})
        if e['type'] != 'way' or e['id'] in seen or t.get('waterway') != 'river' or not e.get('geometry'): continue
        seen.add(e['id']); G = np.array([xy(p['lat'], p['lon']) for p in e['geometry']]); q = np.r_[0, np.cumsum(np.hypot(*np.diff(G, axis=0).T))]
        for name, rng in want:
            if t.get('name') != name: continue
            a, b = map(float, rng.split('-')); u = np.arange(0, q[-1], 20.); R = np.c_[np.interp(u, q, G[:, 0]), np.interp(u, q, G[:, 1])]; d, i = near.query(R); ok = (d < 1500) & (S[i] >= a) & (S[i] <= b)
            if ok.sum() < 3: continue
            k = np.flatnonzero(ok); R = R[k[0]:k[-1] + 1]; T = np.gradient(nd.gaussian_filter1d(R, 1.5, axis=0, mode='nearest'), axis=0); T /= np.hypot(*T.T)[:, None] + 1e-9; N = np.c_[-T[:, 1], T[:, 0]]
            x0, y1 = R[:, 0].min() - 200, R[:, 1].max() + 200; grid = {'x0': x0, 'z0': -y1, 'cell': 10, 'w': int((R[:, 0].max() + 200 - x0) / 10) + 2, 'h': int((y1 - R[:, 1].min() + 200) / 10) + 2}; tgt = imagery.target(grid, (LA, LO), 10)
            def band(n):
                url = f"{s['base']}/{s['autumn']}/{n}.tif"; o = imagery.warp(url, tgt)[0]
                for p, r in s.get('also', []): url = url.replace(p, r)
                return o if not s.get('also') else np.where(o > 0, o, imagery.warp(url, tgt)[0])
            g3, n8 = band('B03'), band('B08'); wet = (g3 - n8) / (g3 + n8 + 1); O = np.arange(-70, 71, 5.)
            px = R[:, 0, None] + N[:, 0, None] * O; py = R[:, 1, None] + N[:, 1, None] * O; W = nd.map_coordinates(wet, [(y1 - py) / 10 - .5, (px - x0) / 10 - .5], order=1, mode='nearest')
            lo, hi = np.full(len(R), np.nan), np.full(len(R), np.nan)
            for j, w in enumerate(W):
                m = np.where(np.abs(O) <= 40, w, -9).argmax()
                if w[m] < -.02: continue
                p = r = m
                while p > 0 and w[p - 1] > max(-.12, w[m] - .45): p -= 1
                while r < len(O) - 1 and w[r + 1] > max(-.12, w[m] - .45): r += 1
                if O[r] - O[p] <= 110: lo[j], hi[j] = O[p] - 2.5, O[r] + 2.5
            v = np.flatnonzero(~np.isnan(lo)); print(name, e['id'], f'{len(R) * 20}m, 물이 뚜렷한 곳 {len(v) / len(R):.0%}', '폭 가운데값', np.median((hi - lo)[v]) if len(v) else '-')
            if not len(v): lo[:], hi[:] = -10, 10
            else: lo, hi = (nd.gaussian_filter1d(nd.median_filter(np.interp(np.arange(len(R)), v, z[v]), 5), 1.2) for z in (lo, hi))
            mid = (lo + hi) / 2; half = np.maximum(7, (hi - lo) / 2); A, B = R + N * (mid - half)[:, None], R + N * (mid + half)[:, None]
            for j in range(len(R) - 1): out.append({'type': 'way', 'id': -10 ** 9 - len(out), 'tags': {'natural': 'water', 'water': 'river', 'name': name, 'source': 'sentinel-2 width'}, 'geometry': [ll(*z) for z in (A[j], A[j + 1], B[j + 1], B[j], A[j])]})
json.dump({'osm3s': {'timestamp_osm_base': json.load(open(raw / 'a1.json'))['osm3s']['timestamp_osm_base']}, 'elements': out}, open(raw / 'a_river.json', 'w')); print(len(out), '토막')
