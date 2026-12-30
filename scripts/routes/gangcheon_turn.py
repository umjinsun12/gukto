"""강천보 앞뒤의 노선을 바른 길로 바꾼다: python3 scripts/routes/gangcheon_turn.py [받은 route.json]
public/data/namhangang/route.json 에서 namhangang-gangcheon.json 의 첫 점에 가장 가까운 자리부터 끝까지를 그 점들로 갈고 전체 길이와 마지막 조각의 끝을 고친다.
땅과 도로 자료는 바꾸지 않는다. 여러 번 돌려도 결과가 같다"""
import json, math, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); OUT = os.path.join(R, 'public/data/namhangang/route.json')
f = json.load(open(sys.argv[1] if len(sys.argv) > 1 else OUT)); t = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'namhangang-gangcheon.json')))
P = [f['p'][i:i + 3] for i in range(0, len(f['p']), 3)]; B = f['bridge']; Q = t['p']; x, _, z = Q[0]
c = [0.0]
for a, b in zip(P, P[1:]): c.append(c[-1] + math.hypot(b[0] - a[0], b[2] - a[2]))
i = min((k for k in range(len(P)) if c[k] > 66000), key=lambda k: math.hypot(P[k][0] - x, P[k][2] - z))
ax, _, az = P[i - 1]; bx, _, bz = P[i]
while (bx - ax) * (x - bx) + (bz - az) * (z - bz) < 0 or math.hypot(P[i][0] - x, P[i][2] - z) < 4: i -= 1; ax, _, az = P[i - 1]; bx, _, bz = P[i]
u = [0.0]
for a, b in zip(Q, Q[1:]): u.append(u[-1] + math.hypot(b[0] - a[0], b[2] - a[2]))
P = P[:i + 1] + Q; B = B[:i + 1] + [int(t['bridge'][0] < v <= t['bridge'][1]) for v in u]
c = [0.0]
for a, b in zip(P, P[1:]): c.append(c[-1] + math.hypot(b[0] - a[0], b[2] - a[2]))
L = math.floor(c[-1] / 4) * 4.0; f['p'] = [round(v, 2) for q in P for v in q]; f['bridge'] = B; f['length'] = L; f['parts'][-1]['to'] = L; f['parts'][-1]['span'][1] = L
json.dump(f, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':')); print('바꾼 자리', round(c[i], 1), '전체', L)
