"""노선도 선(src/routes/routes.ts 의 line)을 달리는 노선 자료에서 다시 만들어 찍는다: python3 -I scripts/routes/menu_line.py <노선 id> …"""
import json, math, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); KX = 111.32 * math.cos(math.radians(37)); sys.setrecursionlimit(9000)
def thin(p, tol):
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; L = math.hypot(x1 - x0, y1 - y0) or 1e-9; d = [abs((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / L for x, y in p[1:-1]]; i = max(range(len(d)), key=d.__getitem__) + 1
    return [p[0], p[-1]] if d[i - 1] <= tol else thin(p[:i + 1], tol)[:-1] + thin(p[i:], tol)
for r in sys.argv[1:]:
    d = json.load(open(f'{ROOT}/public/data/{r}/route.json')); (la, lo), p = d['origin'], d['p']; k = 111320 * math.cos(math.radians(la))
    print(r, ', '.join(f'{c:g}' for q in thin([((lo + p[i] / k - 126.6) * KX, (la - p[i + 2] / 110988 - 37) * 110.99) for i in range(0, len(p), 3)], .35) for c in (round(q[0], 1), round(q[1], 1))))
