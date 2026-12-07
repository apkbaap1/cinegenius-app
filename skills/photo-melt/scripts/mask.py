#!/usr/bin/env python3
"""Make a protect mask (white = never moves) for figures that must stay still while the rest melts.

The figures are found from the depth map inside a box you give (fractions of width/height):
pixels nearer than the far background behind them are kept. Below --feet the figures usually
touch the ground at the same depth, so there the mask just continues each kept column down
to the bottom of the box (legs and feet). The edge is softened a little.

Usage:
  python3 mask.py depth.png mask.png --box 0.38,0.45,0.72,0.66 --feet 0.615 [--min 22] [--grow 3]
  --min: depth value (0-255, white = near) a pixel needs to count as figure; default = Otsu inside the box.
Look at the mask before building; tune --box/--feet/--min until only the figures are white.
"""
import argparse
import numpy as np
from PIL import Image, ImageFilter


def otsu(v):
    h, _ = np.histogram(v, bins=256, range=(0, 256))
    w = np.cumsum(h); m = np.cumsum(h * np.arange(256)); t = w[-1]; mt = m[-1]
    best, th = -1, 0
    for i in range(1, 255):
        if w[i] == 0 or w[i] == t: continue
        b = (mt * w[i] / t - m[i]) ** 2 / (w[i] * (t - w[i]))
        if b > best: best, th = b, i
    return th


ap = argparse.ArgumentParser()
ap.add_argument("depth"); ap.add_argument("out")
ap.add_argument("--box", required=True); ap.add_argument("--feet", type=float, required=True)
ap.add_argument("--min", type=int); ap.add_argument("--grow", type=int, default=3)
a = ap.parse_args()

d = np.asarray(Image.open(a.depth).convert("L")).astype(int); H, W = d.shape
x0, y0, x1, y1 = [float(v) for v in a.box.split(",")]
X0, Y0, X1, Y1, F = int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H), int(a.feet * H)
th = a.min if a.min is not None else otsu(d[Y0:F, X0:X1].ravel())
m = np.zeros_like(d, dtype=bool)
m[Y0:F, X0:X1] = d[Y0:F, X0:X1] >= th
band = m[F - max(6, H // 25):F, X0:X1]                       # legs: kept in most rows just above the feet line
cols = band.mean(axis=0) > 0.6
m[F - max(6, H // 25):F, X0:X1] &= cols[None, :]              # drop stray grass/sand beside the legs
m[F:Y1, X0:X1] = cols[None, :]
img = Image.fromarray((m * 255).astype(np.uint8))
if a.grow: img = img.filter(ImageFilter.MaxFilter(a.grow * 2 + 1))
img = img.filter(ImageFilter.GaussianBlur(2))
img.save(a.out)
print(f"threshold {th}, kept {m.mean() * 100:.1f}% of the picture")
