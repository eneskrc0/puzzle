# Widen the table photo so its top reaches both sides of the picture.
# Each row between the far edge and the point where the table already fills the width is
# stretched sideways from the table's own span, so only real table surface is used and no
# chairs, walls or floor from the other room remain.
#   python3 tools/table_wide.py art/salon.webp art/salon_wide.webp
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGB')
a = np.asarray(img).astype(np.float32)
H, W, _ = a.shape
ref = a[int(H * .6), W // 2]

# Measure the table's left and right edge on every row by its colour.
spans = []
for y in range(H):
    row = a[y]
    tab = np.abs(row - ref).sum(1) < 60
    c = W // 2
    if not tab[c]:
        spans.append(None)
        continue
    l = c
    while l > 0 and tab[l - 1]:
        l -= 1
    r = c
    while r < W - 1 and tab[r + 1]:
        r += 1
    spans.append((l, r))

# Fit straight edges to the rows where the table is narrower than the photo.
ys = [y for y, s in enumerate(spans) if s and s[0] > 2 and s[1] < W - 3]
# keep the long straight run of the table's sides, not the wall above it
runs, cur = [], [ys[0]]
for y in ys[1:]:
    if y == cur[-1] + 1:
        cur.append(y)
    else:
        runs.append(cur)
        cur = [y]
runs.append(cur)
ys = max(runs, key=len)
ys = ys[len(ys) // 10:]  # skip the rounded far corner
L = np.polyfit(ys, [spans[y][0] for y in ys], 1)
R = np.polyfit(ys, [spans[y][1] for y in ys], 1)
top, bottom = min(ys), max(ys)
print('table narrower than the photo on rows', top, 'to', bottom)

out = a.copy()
x = np.arange(W, dtype=np.float32)
inset = 3  # skip the bevel highlight on the table's side edge
for y in range(max(0, top - 40), H):
    l = max(0.0, np.polyval(L, y) + inset)
    r = min(W - 1.0, np.polyval(R, y) - inset)
    if l <= 0 and r >= W - 1:
        continue
    sx = l + x * (r - l) / (W - 1)
    i0 = np.floor(sx).astype(int)
    f = (sx - i0)[:, None]
    i1 = np.minimum(i0 + 1, W - 1)
    out[y] = a[y, i0] * (1 - f) + a[y, i1] * f
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst, quality=90, method=6)
print('saved', dst)
