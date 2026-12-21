# Build the part of the fireplace room that lies below the photo: sofa front, wall,
# cabinets down to a warm wooden floor lit by the fire. Columns follow the photo above,
# so the seam at the table's far edge is continuous.
import sys
import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
d = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = d.shape
E = int(H * .9)
rng = np.random.default_rng(7)
xs = np.arange(W) / W

def smooth(a, b, x, w=.012):
    return np.clip((x - a) / w, 0, 1) * np.clip((b - x) / w, 0, 1)

# Furniture height below the photo, as a share of the extension.
sofa = smooth(-.1, .286, xs)
cab = smooth(.708, .892, xs)
fh = (.24 * sofa + .34 * cab + .035 * (1 - sofa - cab).clip(0)) * E

# Furniture fronts: the photo's last rows stretched downward (fabric folds, cabinet panels).
band = d[int(H * .94):, :, :]
idx = np.linspace(0, band.shape[0] - 1, int(.34 * E)).astype(int)
front = band[idx]
rows = np.arange(E)[:, None]
out = np.zeros((E, W, 3), np.float32)
fr = np.zeros_like(out)
fr[:front.shape[0]] = front
fr[front.shape[0]:] = front[-1]
# shade the lower part of the sofa and cabinet fronts, as they turn away from the fire
t = np.clip(rows / np.maximum(fh[None, :], 1), 0, 1)
fr *= (1 - .38 * t ** 1.6)[..., None]
# below the blanket the sofa front is plain upholstery, colour taken from the sofa arm
arm = d[int(H * .78):int(H * .9), int(W * .22):int(W * .27)].reshape(-1, 3).mean(0)
mix = np.clip((rows - .07 * E) / (.06 * E), 0, 1)[..., None] * (sofa[None, :, None] > .5)
upholstery = arm * (1 - .42 * t[..., None] ** 1.3)
fr = fr * (1 - mix) + upholstery * mix

# Floor: warm oak, planks across the room, brighter toward the fire.
base = np.array([138, 101, 72], np.float32)
y = rows / E
floor = np.ones((E, W, 3), np.float32) * base
glow = np.exp(-((xs[None, :] - .5) / .42) ** 2 - (y / .9) ** 2)
floor *= (.72 + .45 * glow)[..., None]
# plank seams get further apart toward the viewer
k = np.arange(1, 40)
seam = ((k / 39) ** 1.7 * E).astype(int)
for s in seam:
    floor[max(0, s - 1):s + 1] *= .86
grain = rng.normal(0, 1, (E // 4 + 1, W // 24 + 1)).astype(np.float32)
grain = np.asarray(Image.fromarray(grain).resize((W, E), Image.BICUBIC))
floor *= (1 + .05 * grain)[..., None]

# Wall between furniture is just a baseboard.
wall = d[H - 3:H, :, :].mean(0)[None, :, :] * np.ones((E, 1, 1))
is_front = rows < fh[None, :]
out = np.where(is_front[..., None], np.where((sofa + cab)[None, :, None] > .5, fr, wall * .9), floor)
# contact shadow under furniture and the wall's baseboard
gap = rows - fh[None, :]
shadow = np.where(gap >= 0, 1 - .5 * np.exp(-gap / (.045 * E)), 1 - .25 * np.exp(gap / (.025 * E)))
out *= shadow[..., None]
# soft focus and a gentle falloff toward the viewer
img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))
o = np.asarray(img).astype(np.float32) * (1 - .18 * y)[..., None]
# the first rows repeat the photo's last row exactly
o[:2] = d[-1]
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(dst, quality=84, method=6)
print('saved', dst, o.shape)
