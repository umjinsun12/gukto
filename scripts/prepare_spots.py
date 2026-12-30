"""길가 시설의 자리를 OSM에서 뽑아 vector.json 의 spots, parking 에 넣는다.
사용: curl --data-urlencode "data@scripts/overpass-roadside.txt" https://overpass-api.de/api/interpreter -o o.json
      python3 scripts/prepare_spots.py o.json public/data/neungnae-yangsu/vector.json
이름과 전화번호 같은 상호 정보는 옮기지 않는다."""
import json, math, sys
src, dst = sys.argv[1:3]
E = json.load(open(src)); v = json.load(open(dst)); la, lo = v['origin']; k = 111320 * math.cos(math.radians(la))
R = v['route']['p']; P = [(R[i], R[i + 2]) for i in range(0, len(R), 3)]
def near(x, z):
    best = 1e9
    for (ax, az), (bx, bz) in zip(P, P[1:]):
        dx, dz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1))); best = min(best, math.hypot(x - ax - dx * t, z - az - dz * t))
    return best
KIND = [('amenity', 'toilets', 'toilet'), ('amenity', 'bicycle_parking', 'rack'), ('amenity', 'shelter', 'gazebo'), ('tourism', 'lean_to', 'gazebo'), ('leisure', 'picnic_table', 'table'), ('man_made', 'surveillance', 'cctv'),
        ('highway', 'bus_stop', 'bus'), ('highway', 'traffic_signals', 'signal'), ('barrier', 'bollard', 'bollard'), ('information', 'guidepost', 'guide'), ('amenity', 'bench', 'bench'), ('highway', 'street_lamp', 'lamp')]
spots, parking = [], []
for e in E['elements']:
    t = e.get('tags', {}); g = [(e['lat'], e['lon'])] if 'lat' in e else [(q['lat'], q['lon']) for q in e.get('geometry', []) if q]
    if not g: continue
    xz = [((b - lo) * k, (la - a) * 110988) for a, b in g]
    if t.get('amenity') == 'parking' and len(xz) > 3 and min(near(*q) for q in xz) < 150: parking.append([round(c, 1) for q in xz[:-1] for c in q]); continue
    for a, b, n in KIND:
        if t.get(a) == b:
            q = xz[:-1] if len(xz) > 3 else xz; x = sum(p[0] for p in q) / len(q); z = sum(p[1] for p in q) / len(q)
            if near(x, z) < 90: spots.append([n, round(x, 1), round(z, 1)])
            break
v['spots'] = spots; v['parking'] = parking; v['spotsTimestamp'] = E['osm3s']['timestamp_osm_base']
json.dump(v, open(dst, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(spots), len(parking), {n: sum(s[0] == n for s in spots) for *_, n in KIND})
