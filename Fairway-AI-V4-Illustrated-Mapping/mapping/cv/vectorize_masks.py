"""Turn a class-mask raster into georeferenced polygons (GeoJSON, WGS84). Runs locally; needs numpy, scikit-image, shapely (all free).

IMAGERY LICENCE WARNING: only run this on imagery you are allowed to process automatically (see docs/IMAGERY_AND_LICENCES.md).
Esri World Imagery is licensed for TRACING by a person; NGI imagery has no written licence yet. Output is always status "ai_proposed".
"""
import json, math
import numpy as np
from skimage import measure
from shapely.geometry import Polygon

CLASSES = {1: "fairway", 2: "green", 3: "bunker", 4: "water"}

def classify_colour(rgb):
    """BASELINE colour rules for typical RGB aerial imagery. Uncalibrated and unreliable on real imagery (shadows, season, irrigation,
    sand-coloured soil, dark water). Exists to exercise the pipeline; replace with a calibrated or learned classifier / SAM 2 prompts."""
    a = rgb.astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    cls = np.zeros(r.shape, dtype=np.uint8)
    cls[(b > r + 25) & (b > g + 5)] = 4                      # water: blue dominant
    cls[(r > 190) & (g > 175) & (b > 120) & (r - b > 30) & (b < 200)] = 3   # bunker: bright sand
    cls[(g > 150) & (g > r + 30) & (g > b + 50)] = 2          # green: bright saturated grass
    cls[(g > 120) & (g <= 150) & (g > r + 25) & (g > b + 40)] = 1  # fairway: mid grass
    return cls

def mask_to_polygons(mask, bbox, min_area_m2=15.0, simplify_m=1.0):
    """mask: 2D bool array. bbox: (west, south, east, north) of the image edges in degrees. Returns list of GeoJSON polygon geometries."""
    h, w = mask.shape; west, south, east, north = bbox
    lat0 = (south + north) / 2; m_per_lon = 111320 * math.cos(math.radians(lat0)); m_per_lat = 110574
    px_w = (east - west) * m_per_lon / w; px_h = (north - south) * m_per_lat / h
    padded = np.pad(mask.astype(float), 1)
    out = []
    for c in measure.find_contours(padded, 0.5):
        if len(c) < 4: continue
        pts = [((x - 1 + 0.5) * px_w, (h - (y - 1 + 0.5)) * px_h) for y, x in c]   # metres from the SW corner
        poly = Polygon(pts)
        if not poly.is_valid: poly = poly.buffer(0)
        if poly.is_empty or poly.geom_type != "Polygon" or poly.area < min_area_m2: continue
        poly = poly.simplify(simplify_m)
        ring = [[west + x / m_per_lon, south + y / m_per_lat] for x, y in poly.exterior.coords]
        out.append({"type": "Polygon", "coordinates": [ring], "area_m2": round(poly.area, 1)})
    return out

def to_features(cls, bbox, course_id):
    feats = []
    for k, name in CLASSES.items():
        for g in mask_to_polygons(cls == k, bbox):
            kind = {"fairway": "fairway", "green": "green", "bunker": "bunker", "water": "water"}[name]
            area = g.pop("area_m2")
            feats.append({"type": "Feature", "geometry": g, "properties": {"course": course_id, "kind": kind, "hole": None, "status": "ai_proposed",
                          "source": "colour_baseline", "evidence": ["colour-rule segmentation of aerial imagery (baseline)", f"area {area} m2"]}})
    return {"type": "FeatureCollection", "features": feats}

if __name__ == "__main__":
    import sys
    from PIL import Image
    img = np.array(Image.open(sys.argv[1]).convert("RGB")); bbox = tuple(float(v) for v in sys.argv[2].split(","))
    print(json.dumps(to_features(classify_colour(img), bbox, sys.argv[3] if len(sys.argv) > 3 else "course")))
