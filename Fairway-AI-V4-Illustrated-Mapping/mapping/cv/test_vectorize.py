"""Mechanics test on a SYNTHETIC image drawn in code. It proves that colour rules -> masks -> georeferenced polygons works.
It says NOTHING about accuracy on real aerial imagery."""
import math, numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import shape, Polygon
from vectorize_masks import classify_colour, to_features

W = H = 400; bbox = (30.800, -29.804, 30.804, -29.800)   # ~ 388 m x 443 m
img = Image.new("RGB", (W, H), (60, 90, 40)); d = ImageDraw.Draw(img)           # dark rough
d.rectangle([60, 40, 160, 360], fill=(105, 135, 60))                              # fairway
d.ellipse([200, 40, 260, 100], fill=(125, 180, 85))                               # green
d.ellipse([280, 200, 330, 240], fill=(225, 210, 160))                             # bunker
d.ellipse([230, 280, 330, 360], fill=(50, 90, 150))                               # water
arr = np.array(img)
feats = {k: [] for k in ("fairway", "green", "bunker", "water")}
for f in to_features(classify_colour(arr), bbox, "synthetic")["features"]:
    feats[f["properties"]["kind"]].append(shape(f["geometry"]))
def px_poly(box_or_ellipse, ellipse=False):
    x0, y0, x1, y1 = box_or_ellipse
    if ellipse:
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        pts = [(cx + rx * math.cos(t / 20 * math.pi), cy + ry * math.sin(t / 20 * math.pi)) for t in range(40)]
    else: pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    w, s, e, n = bbox
    return Polygon([(w + (x / W) * (e - w), n - (y / H) * (n - s)) for x, y in pts])
truth = {"fairway": px_poly([60, 40, 160, 360]), "green": px_poly([200, 40, 260, 100], True), "bunker": px_poly([280, 200, 330, 240], True), "water": px_poly([230, 280, 330, 360], True)}
ok = True
for k, t in truth.items():
    best = max(feats[k], key=lambda g: g.intersection(t).area / g.union(t).area, default=None)
    iou = best.intersection(t).area / best.union(t).area if best else 0
    print(f"{k}: {len(feats[k])} polygon(s), best IoU {iou:.2f}")
    ok &= iou > 0.85 and len(feats[k]) == 1
print("PASS" if ok else "FAIL"); raise SystemExit(0 if ok else 1)
