# Ищет мигание: блок кадра отличается от обоих соседей, а соседи между собой похожи. python tools/flicker.py film/planeta_1080.mp4
import subprocess, sys
import numpy as np
W, H, B = 108, 192, 12
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '2', '-i', sys.argv[1], '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
fr = np.frombuffer(p.stdout.read(), np.uint8).reshape(-1, H, W).astype(np.float32)
bl = fr.reshape(len(fr), H // B, B, W // B, B).mean((2, 4))
a, b, c = bl[:-2], bl[1:-1], bl[2:]
s = np.minimum(np.abs(b - a), np.abs(b - c)) - np.abs(c - a) * 1.5
s[(np.sign(b - a) != np.sign(b - c))] = 0
f = (s > 14).astype(int); K = 24  # быстрые предметы у камеры тоже дают сигнал, такие места смотреть глазами; мигание = тот же блок вспыхивает 4 и более раз за 0,4 с
c = np.cumsum(np.concatenate([np.zeros((1,) + f.shape[1:], int), f]), 0); n = (c[K:] - c[:-K]).max((1, 2))
bad = np.where(n >= 4)[0] + 1; runs = []
for i in bad:
    if runs and i - runs[-1][1] <= K: runs[-1][1] = int(i)
    else: runs.append([int(i), int(i)])
print(len(fr), 'кадров, мигание:', 'нет' if not runs else ', '.join(f'{x / 60:.2f}–{(y + K) / 60:.2f} с' for x, y in runs)); sys.exit(1 if runs else 0)
