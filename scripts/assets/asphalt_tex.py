"""아스팔트 무늬 public/tex/asphalt.webp 를 계산으로 만든다(외부 재료 없음).
실행: python3 scripts/assets/asphalt_tex.py
R 자갈 알(0.8m 를 덮는다. 0.5 가 평균), G 그물처럼 갈라진 금(3.6m 를 덮는다. 1 이 금), B 알 사이의 구멍"""
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(7)

def cells(n, seed, jx=0.0):
    """이어 붙는 보로노이: 가장 가까운 점의 번호, 첫째와 둘째 거리. n 은 한 변의 칸 수"""
    r = np.random.default_rng(seed); P = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing='ij'), -1) + 0.5 + (r.random((n, n, 2)) - 0.5) * 0.95)
    y, x = np.meshgrid((np.arange(N) + 0.5) / N * n, (np.arange(N) + 0.5) / N * n, indexing='ij'); d1 = np.full((N, N), 9.0); d2 = d1.copy(); who = np.zeros((N, N), int)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            i, j = np.floor(y).astype(int) + dy, np.floor(x).astype(int) + dx; p = P[i % n, j % n] + np.stack([i - i % n, j - j % n], -1)
            d = np.hypot(p[..., 0] - y, p[..., 1] - x); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); who = np.where(near, (i % n) * n + j % n, who); d1 = np.where(near, d, d1)
    return who, d1, d2

# 굵은 알(약 9mm)과 잔 알(약 4mm)
grain = np.zeros((N, N)); hole = np.zeros((N, N))
for n, seed, k in ((88, 1, 0.62), (190, 2, 0.38)):
    who, d1, d2 = cells(n, seed); tone = np.random.default_rng(seed + 50).beta(1.6, 2.4, n * n)[who]; edge = np.clip((d2 - d1) / 0.32, 0, 1)
    grain += k * (0.25 + 0.95 * tone) * (0.35 + 0.65 * edge); hole += k * (1 - edge)
grain = np.clip((grain - grain.mean()) / grain.std() * 0.17 + 0.5, 0, 1)
# 그물 금: 큰 칸(약 40cm)과 그 안의 작은 칸
crack = np.zeros((N, N))
for n, seed, w, k in ((9, 5, 0.035, 1.0), (19, 6, 0.045, 0.6)):
    _, d1, d2 = cells(n, seed); crack = np.maximum(crack, k * np.clip(1 - (d2 - d1) / w, 0, 1))
Image.fromarray((np.stack([grain, crack, np.clip(hole, 0, 1)], -1) * 255).astype(np.uint8)).save('public/tex/asphalt.webp', quality=88, method=6)
