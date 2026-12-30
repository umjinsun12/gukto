"""남한강 노선의 짧은 토막을 실제 길로 바꾼다: python3 scripts/routes/namhangang_bends.py  (numpy 가 필요하다)
namhangang-bends.json 의 자리마다 public/data/namhangang/route.json 의 두 점 사이를 새 선으로 바꿔 끼운다. 이미 바꾼 자리(route.json 의 bends)는 건너뛴다.
늘어나는 길이(gain)는 4의 배수라야 한다. 게임은 노선을 4m 마다 다시 뽑으므로, 그래야 뒤쪽 점이 바꾸기 전과 같은 자리에 남는다. 남는 몇 cm 는 선의 굽은 정도를 조금 바꿔 맞춘다"""
import json, math, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); FILE = os.path.join(HERE, '../../public/data/namhangang/route.json')
f = json.load(open(FILE)); done = f.setdefault('bends', [])
run = lambda q: np.r_[0, np.cumsum(np.hypot(*np.diff(np.asarray(q)[:, [0, -1]], axis=0).T))]
def every(c, gap):
    s = run(c); u = np.linspace(0, s[-1], max(1, round(s[-1] / gap)) + 1); return np.column_stack([np.interp(u, s, c[:, k]) for k in range(c.shape[1])])
def soft(q, n):
    q = q.copy()
    for _ in range(n): q[1:-1] = (q[:-2] + q[1:-1] * 2 + q[2:]) / 4
    return q
for b in json.load(open(os.path.join(HERE, 'namhangang-bends.json')))['bends']:
    if b['name'] in done: print('이미 바꿈:', b['name']); continue
    P = np.array(f['p']).reshape(-1, 3); find = lambda p: int(np.argmin(np.hypot(P[:, 0] - p[0], P[:, 2] - p[1]))); A, Z = find(b['from']), find(b['to']); C = run(P); assert b['gain'] % 4 == 0 and A < Z
    raw = soft(every(np.array([b['from'], *b['line'], b['to']], float), 1), 8); flat = soft(raw, 60); want = C[Z] - C[A] + b['gain']
    # 한 걸음 1m 의 선을 고르게 편 것과 섞어 길이를 맞춘다
    def cut(k): q = every(flat + (raw - flat) * k, 4); q[1:-1] = np.round(q[1:-1], 2); return q  # 파일에 적는 1cm 자리로 잰다
    off = lambda k: abs(run(cut(k))[-1] - want); k = min(np.linspace(-1, 2, 6001), key=lambda k: (off(k) > .001, abs(k - 1) if off(k) <= .001 else off(k)))
    q = cut(k); s = run(q); print(b['name'], '받은 길이', round(C[Z] - C[A], 2), '새 선', round(run(raw)[-1], 2), '맞춘 뒤', round(s[-1], 2), '섞은 정도', round(float(k), 3), '가장 많이 옮긴 거리', round(float(max(np.min(np.hypot(*(raw - v).T)) for v in q)), 2))
    assert abs(s[-1] - want) < .01, s[-1] - want
    old = C[A] + s / s[-1] * (C[Z] - C[A]); y = np.interp(old, C, P[:, 1]); NEW = [[x, h, z] for (x, z), h in zip(q[1:-1], y[1:-1])]; bridge = f['bridge']; assert not any(bridge[A + 1:Z])
    f['p'] = [round(float(v), 2) for r in [*P[:A + 1], *NEW, *P[Z:]] for v in r]; f['bridge'] = bridge[:A + 1] + [0] * len(NEW) + bridge[Z:]; done.append(b['name'])
    if b['gain']:
        g = b['gain']; f['length'] += g; f['loops'] = sorted([[round(float(C[A]), 2), round(float(C[Z]), 2), g], *([a + g if a > C[A] else a, c + g if a > C[A] else c, d] for a, c, d in f.get('loops', []))])
        for p in f['parts']:
            for key in ('from', 'to'):
                if p[key] >= C[Z] - 10: p[key] += g
            p['span'] = [v + g if v >= C[Z] else v for v in p['span']]
        f['tunnels'] = [[a + g, c + g, *r] if a > C[A] else [a, c, *r] for a, c, *r in f['tunnels']]
json.dump(f, open(FILE, 'w'), ensure_ascii=False, separators=(',', ':'))
