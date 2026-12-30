"""섬강교를 건넌 뒤의 노선을 실제 길로 바꾼다: python3 scripts/routes/seomgang_loop.py  (numpy 가 필요하다)
namhangang-seomgang.json 의 점으로 public/data/namhangang/route.json 의 80,240~80,307m 를 바꿔 끼우고, 뒤 조각의 처음과 끝, 전체 길이를 늘어난 만큼 옮긴다.
늘어난 길이는 4의 배수로 맞춘다. 게임은 노선을 4m 마다 다시 뽑으므로, 그래야 뒤쪽 노선의 점이 옮기기 전과 같은 자리에 남는다.
받은 땅 자료(p20, p21)는 산비탈과 다리 위가 섞여 길보다 5~20m 높다. 새 길 둘레만 길 높이에 맞춰 고치고, 새 길이 대신하는 지도의 길 두 토막을 뺀다. 이미 바꾼 자료에는 다시 돌지 않는다"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '../../public/data/namhangang'); t = json.load(open(os.path.join(HERE, 'namhangang-seomgang.json')))
f = json.load(open(os.path.join(DATA, 'route.json'))); P = np.array(f['p']).reshape(-1, 3); B = list(f['bridge'])
if f.get('loops'): sys.exit('이미 바꾼 노선이다')
run = lambda q: np.r_[0, np.cumsum(np.hypot(*np.diff(np.asarray(q)[:, [0, 2]], axis=0).T))]
C = run(P); find = lambda xz: int(np.argmin(np.hypot(P[:, 0] - xz[0], P[:, 2] - xz[1])))
A, Z = find(t['from']), find(t['to']); assert np.hypot(P[A, 0] - t['from'][0], P[A, 2] - t['from'][1]) < .1 and np.hypot(P[Z, 0] - t['to'][0], P[Z, 2] - t['to'][1]) < .1

def curve(q, step=1.0):
    """점을 지나는 부드러운 곡선(가운데로 몰리지 않는 캣멀롬)을 step 마다"""
    q = np.asarray(q, float); q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]; k = [0.0]
        for u, v in ((a, b), (b, c), (c, d)): k.append(k[-1] + max(1e-6, math.hypot(*(v - u)[[0, 2]])) ** .5)
        for w in np.linspace(k[1], k[2], max(2, int(math.hypot(*(c - b)[[0, 2]]) / step) + 1))[:-1]:
            l = lambda p, r, s, e: p * ((e - w) / (e - s)) + r * ((w - s) / (e - s))
            x, y, z = l(a, b, k[0], k[1]), l(b, c, k[1], k[2]), l(c, d, k[2], k[3]); out.append(l(l(x, y, k[0], k[2]), l(y, z, k[1], k[3]), k[1], k[2]))
    return np.array(out + [q[-2]])
def every(c, gap):
    s = run(c); n = max(1, round(s[-1] / gap)); u = np.linspace(0, s[-1], n + 1); return np.column_stack([np.interp(u, s, c[:, k]) for k in range(3)])
xyz = lambda k: [[x, y, z] for x, z, y in t[k]]
def build(e):
    """되돌이 자리를 찻길 방향으로 e 미터 옮긴 고리"""
    d = np.array([.9535, 0, .3015]) * e; return every(curve(xyz('up') + [list(np.array(q) + d) for q in xyz('turn')] + xyz('down')), 4.0)
def played(mid):
    """게임이 달리는 선: 4m 마다 뽑아 여섯 번 고르게 한 것(core/route.ts)"""
    q = np.vstack([P[A - 12:A], mid, P[Z + 1:Z + 13]]); s = run(q) + C[A - 12]; g = np.arange(math.ceil(s[0] / 4) * 4, s[-1], 4.0); o = np.column_stack([np.interp(g, s, q[:, k]) for k in range(3)])
    for _ in range(6): o[1:-1] = (o[:-2] + o[1:-1] * 2 + o[2:]) / 4
    return g, o
def sharpen(want):
    """고르게 하면서 안쪽으로 깎이는 만큼 미리 바깥으로 민다"""
    q = want.copy()
    for _ in range(8):
        g, o = played(q); s = run(q) + C[A]; now = np.column_stack([np.interp(s, g, o[:, k]) for k in range(3)]); m = (want - now) * .6; m[:, 1] = 0; m[0] = m[-1] = 0; q = q + m
    return q
def extra(e): q = np.round(sharpen(build(e)), 2); return q, run(q)[-1] - (C[Z] - C[A])
es = np.linspace(-1.2, 1.2, 97); got = [(abs(d - round(d / 4) * 4), abs(e), e) for e in es for d in [extra(e)[1]]]
e = min((g for g in got if g[0] < .06), key=lambda g: g[1])[2]; mid, d = extra(e)
# 남은 몇 cm 는 곧은 섬강로의 한 점에서 맞춘다
D = int(round(d / 4) * 4); s = run(mid); print('되돌이 자리를 옮긴 길이', round(float(e), 3), '늘어난 길이', round(float(d), 3), '->', D)
NEW = np.vstack([P[:A], mid, P[Z:Z + 0], P[Z + 1:]]); after = {tuple(q[:2]): q[2] for q in t['after']}
for i in range(A + len(mid), A + len(mid) + 40):
    for (x, z), y in after.items():
        if math.hypot(NEW[i, 0] - x, NEW[i, 2] - z) < .1: NEW[i, 1] = y
k = [i for i in range(A + len(mid) - 1, A + len(mid) + 40) if any(math.hypot(NEW[i, 0] - q[0], NEW[i, 2] - q[1]) < .1 for q in t['after'] + [[*t['to'], 0]])]
for a, b in zip(k, k[1:]):
    for i in range(a + 1, b): NEW[i, 1] = round(NEW[a, 1] + (NEW[b, 1] - NEW[a, 1]) * (i - a) / (b - a), 2)
end = int(np.argmin(np.hypot(mid[:, 0] - t['bridge'][0], mid[:, 2] - t['bridge'][1]))); b0 = max(i for i in range(A) if not B[i]); print('다리', round(C[b0], 1), '~', round(C[A] + s[end], 1))
f['p'] = [round(float(v), 2) for q in NEW for v in q]; f['bridge'] = B[:A] + [int(i <= end) for i in range(len(mid))] + B[Z + 1:]; assert len(f['bridge']) == len(NEW)
CUT = [round(float(C[A]), 2), round(float(C[Z]), 2)]; f['length'] += D; f['loops'] = [[*CUT, D]]
for p in f['parts']:
    if p['from'] > CUT[1] - 10: p['from'] += D
    if p['to'] > CUT[1] - 10: p['to'] += D
    p['span'] = [v + D if v > CUT[1] else v for v in p['span']]
json.dump(f, open(os.path.join(DATA, 'route.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

# --- 둘레 땅 ---
up, down = [every(curve(xyz(k)), 2.0) for k in ('up', 'down')]; low = np.vstack([down, NEW[A + len(mid):A + len(mid) + 12]])
road = next(r['p'] for r in json.load(open(os.path.join(DATA, 'p20/vector.json')))['roads'] if r['n'] == '섬강로' and abs(r['p'][0] - 39051.8) < 1); rd = np.array(road).reshape(-1, 2)[:9]; rs = np.r_[0, np.cumsum(np.hypot(*np.diff(rd, axis=0).T))]
east = every(np.column_stack([rd[:, 0], 61.1 + rs * .0265, rd[:, 1]]), 2.0)                       # 횡단도 동쪽으로 이어지는 섬강로. 참고 자료에서 거의 평평하다
def hit(L, x, z):
    i = int(np.argmin(np.hypot(L[:, 0] - x, L[:, 2] - z))); j = min(i, len(L) - 2); u = L[j + 1] - L[j]; return math.hypot(L[i, 0] - x, L[i, 2] - z), (-(x - L[j, 0]) * u[2] + (z - L[j, 2]) * u[0]) / math.hypot(u[0], u[2]), L[i, 1], i
ease = lambda v, a, b: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, (v - a) / (b - a))))
def ground(x, z, h):
    du, lu, yu, iu = hit(up, x, z); dl, ll, yl, il = hit(low, x, z)
    de, le, ye, ie = hit(east, x, z)
    if de < 40 and x > 39050 and de < du + 4: return ye + (h - ye) * ease(de, 9, 40)
    if min(du, dl) > 60: return h
    if lu < 0 and ll < 0 and x > 38868: return yl + (yu - (.1 if x > 39005 else .4) - yl) * dl / (dl + du)          # 두 길 사이의 비탈
    if ll > 0 and dl < du + 30 and x > 38868:                                                  # 선유길 오른쪽: 난간 밖으로 조금 내려갔다가 숲 비탈로
        far = min(h, 51.0) if x < 38916 else h; side = yl - (.2 if x > 39015 else 1.6); return side + (far - side) * ease(dl, 10, 46)
    if ll > 0 and x <= 38868: return min(h, yl - .5) if dl < 45 else h                          # 다리를 지난 뒤 오른쪽 풀밭
    if lu > 0 and du < 26 and x > 38900: return yu + (h - yu) * ease(du, 6, 40)                 # 섬강로 오른쪽 칡 비탈
    return h
for q in ('p20', 'p21'):
    v = json.load(open(os.path.join(DATA, q, 'vector.json'))); g = v['grid']; n = g['w'] * g['h']; raw = bytearray(open(os.path.join(DATA, q, 'terrain.bin'), 'rb').read()); H = np.frombuffer(bytes(raw[:n * 2]), '<i2').copy().reshape(g['h'], g['w']); cnt = 0
    for j in range(g['h']):
        z = g['z0'] + j * g['cell']
        if not 32760 < z < 33090: continue
        for i in range(g['w']):
            x = g['x0'] + i * g['cell']
            if 38760 < x < 39620:
                w = int(round(ground(x, z, H[j, i] / 10) * 10)); cnt += w != H[j, i]; H[j, i] = w
    raw[:n * 2] = H.astype('<i2').tobytes(); open(os.path.join(DATA, q, 'terrain.bin'), 'wb').write(raw)
    was = len(v['roads']); v['roads'] = [r for r in v['roads'] if not (r['n'] in t['replaces'] and math.hypot(r['p'][-2] - 39051.8, r['p'][-1] - 32980.6) < 1)]; json.dump(v, open(os.path.join(DATA, q, 'vector.json'), 'w'), ensure_ascii=False, separators=(',', ':')); print(q, '고친 땅 칸', cnt, '뺀 길', was - len(v['roads']))
