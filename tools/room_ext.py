# Build the part of the fireplace room that lies below the photo: sofa front, wall and
# cabinets down to a wooden floor lit by the fire. Real texture from the photo is repeated
# (not stretched, not blurred), so the extension stays as sharp as the photo above it.
#   python3 tools/room_ext.py art/dusk.webp art/dusk_floor.webp
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
d = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = d.shape
E = int(H * .9)
rng = np.random.default_rng(7)
xs = np.arange(W) / W
rows = np.arange(E)[:, None]


def ramp(a, b, x, w=.004):
    return np.clip((x - a) / w, 0, 1) * np.clip((b - x) / w, 0, 1)


def tile(patch, height):
    """Repeat a patch downward, mirroring every other copy so no seam shows."""
    out, flip = [], False
    while sum(p.shape[0] for p in out) < height:
        out.append(patch[::-1] if flip else patch)
        flip = not flip
    return np.concatenate(out)[:height]


sofa = ramp(-.1, .286, xs)
cab = ramp(.708, .892, xs)
other = np.clip(1 - sofa - cab, 0, 1)
# The back wall and the cabinets stand on the same floor line. The sofa is nearer, so it reaches lower.
fh = .27 * E * sofa + .15 * E * (cab + other)

out = np.zeros((E, W, 3), np.float32)

# Sofa: under the seat cushion, plain upholstery down to the floor.
fabric_patch = d[int(H * .80):int(H * .86), int(W * .225):int(W * .27)]
fabric = tile(fabric_patch, E)
fabric = np.concatenate([fabric[:, ::-1], fabric] * (W // (2 * fabric.shape[1]) + 1), 1)[:, :W]
# Upholstery: the sofa's own colour with a fine woven texture, no repeated blotches.
weave = rng.normal(0, 1, (E, W)).astype(np.float32)
weave = (weave + np.roll(weave, 1, 1)) * .5
sofa_col = (fabric_patch.reshape(-1, 3).mean(0) * .9)[None, None, :] * (1 + .03 * weave)[..., None]
# a soft shadow under the cushion overhang, then the front panel darkens toward the floor
sofa_col *= (1 - .35 * np.exp(-rows / (.025 * E)))[..., None]
sofa_col *= (1 - .45 * np.clip(rows / np.maximum(fh[None, :], 1), 0, 1) ** 1.4)[..., None]

# Cabinets: the door panels continue, then a dark plinth.
doors = tile(d[int(H * .80):int(H * .96), :], E)
plinth = (rows > fh[None, :] - .022 * E)
cab_col = np.where(plinth[..., None], doors * .38, doors * (1 - .2 * np.clip(rows / np.maximum(fh[None, :], 1), 0, 1))[..., None])

# Wall: the plaster continues to a narrow baseboard.
# Plaster: each column keeps the colour of the wall right above it, with fine grain.
wall_tone = np.median(d[int(H * .955):H, :], axis=0)
wall_tone = np.asarray(Image.fromarray(wall_tone[None].astype(np.uint8)).resize((W // 8, 1), Image.BOX).resize((W, 1), Image.BILINEAR))[0].astype(np.float32)
wall_col = wall_tone[None, :, :] * .92 * (1 + .025 * rng.normal(0, 1, (E, W)).astype(np.float32))[..., None]
wall_col = np.where((rows > fh[None, :] - .018 * E)[..., None], wall_col * .78, wall_col)  # baseboard

front = sofa[None, :, None] * sofa_col + cab[None, :, None] * cab_col + other[None, :, None] * wall_col

# Floor: oak boards running across the room, each its own tone, seams and joints crisp.
floor = np.zeros((E, W, 3), np.float32)
base = np.array([104, 74, 52], np.float32)
seams = np.unique((np.linspace(0, 1, 34) ** 1.65 * E * 1.02).astype(int))
for k in range(len(seams) - 1):
    y0, y1 = seams[k], seams[k + 1]
    if y1 <= y0:
        continue
    span = int(260 + 900 * (y0 / E))  # boards look longer as they come closer
    x = -rng.integers(0, span)
    while x < W:
        tone = base * rng.uniform(.9, 1.07) * np.array([1, rng.uniform(.97, 1.02), rng.uniform(.95, 1.03)])
        a, b = max(x, 0), min(x + span, W)
        floor[y0:y1, a:b] = tone
        if 0 < x < W:
            floor[y0:y1, x:x + 2] *= .8  # butt joint
        x += span
    floor[y0:min(y0 + 2, E)] *= .74  # long seam
grain = rng.normal(0, 1, (E, W // 6 + 1)).astype(np.float32)
grain = np.asarray(Image.fromarray(grain).resize((W, E), Image.BILINEAR))
floor *= (1 + .035 * grain)[..., None]
glow = np.exp(-((xs[None, :] - .5) / .45) ** 2 - (rows / E / .95) ** 2)
floor *= (.7 + .5 * glow)[..., None]

is_front = rows < fh[None, :]
out = np.where(is_front[..., None], front, floor)
gap = rows - fh[None, :]
shadow = np.where(gap >= 0, 1 - .5 * np.exp(-gap / (.04 * E)), 1)
out *= shadow[..., None]
out *= (1 - .12 * rows / E)[..., None]
out[:2] = d[-1]
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst, quality=90, method=6)
print('saved', dst, out.shape)
