"""시작 화면 지도의 한반도 윤곽을 만든다: python3 -I scripts/routes/korea_outline.py <ne_10m_admin_0_countries.geojson> > src/ui/korea-outline.ts
자료: Natural Earth 1:10m Admin 0 - Countries (공공 영역, https://www.naturalearthdata.com). 남과 북의 땅을 한 덩어리로 합치고 점을 줄인다. 손으로 고친 점은 없다"""
import json, math, sys
KX, KY, TOL, SMALL = 111.32 * math.cos(math.radians(37)), 110.99, 0.45, 9  # routes.ts 의 노선도 선과 같은 좌표(위도 37도, 경도 126.6도에서 잰 km)
rings = []
for f in json.load(open(sys.argv[1]))['features']:
    if f['properties']['ADMIN'] not in ('South Korea', 'North Korea'): continue
    g = f['geometry']; rings += [p[0][:-1] for p in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']])]
rings.sort(key=len, reverse=True)
# 뭍 둘이 함께 쓰는 변을 지우면 바깥 둘레만 남는다
key = lambda p: (round(p[0], 6), round(p[1], 6)); edge = {}
for r in rings[:2]:
    q = [key(p) for p in r]
    for a, b in zip(q, q[1:] + q[:1]):
        if edge.get(b) == a: del edge[b]
        else: edge[a] = b
at = start = max(edge, key=lambda p: p[1]); main = []
while True:
    main.append(at); at = edge.pop(at)
    if at == start: break
print('남은 변', len(edge), '둘레', len(main), file=sys.stderr); assert len(edge) < 40 and len(main) > 1500
def thin(p, tol):
    """더글러스-포이커. 닫힌 둘레를 가장 먼 두 점에서 나눈다"""
    def run(a, b):
        keep, todo = {a, b}, [(a, b)]
        while todo:
            i, j = todo.pop(); (x0, y0), (x1, y1) = p[i], p[j]; L = math.hypot(x1 - x0, y1 - y0); far, k = 0, 0
            for n in range(i + 1, j):
                d = abs((x1 - x0) * (p[n][1] - y0) - (y1 - y0) * (p[n][0] - x0)) / L if L else math.hypot(p[n][0] - x0, p[n][1] - y0)
                if d > far: far, k = d, n
            if far > tol: keep.add(k); todo += [(i, k), (k, j)]
        return keep
    m = max(range(len(p)), key=lambda i: math.dist(p[i], p[0])); p.append(p[0]); return [p[i] for i in sorted(run(0, m) | run(m, len(p) - 1))][:-1]
area = lambda p: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2
out = []
for r in [main] + rings[2:]:
    p = [((x - 126.6) * KX, (y - 37) * KY) for x, y in r]; east = p[0][0] > 350  # 울릉도와 독도는 작아도 남긴다
    if area(p) < SMALL and not east: continue
    out.append([c for q in (p if east else thin(p, TOL)) for c in (round(q[0], 1), round(q[1], 1))])
print('섬 포함', len(out), '점', sum(map(len, out)) // 2, file=sys.stderr)
print('/** 한반도 윤곽 [x, y] km 의 둘레들. 첫 줄은 뭍, 나머지는 섬이다. 좌표는 routes/routes.ts 의 노선도 선과 같다.\n *  Natural Earth 1:10m(공공 영역)을 scripts/routes/korea_outline.py 로 줄였다. 손으로 고치지 않는다 */\nexport const KOREA: number[][] = [')
for r in out: print(' ', json.dumps(r).replace(' ', '') + ',')
print('];')
