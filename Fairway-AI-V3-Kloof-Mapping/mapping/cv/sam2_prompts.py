"""SCAFFOLD, NOT TESTED HERE. Prompts SAM 2 (Apache-2.0 code and weights) with points taken from existing proposals, then vectorizes the masks.

Why prompts: SAM 2 cuts out objects but does not know what they are. We supply a point (for example the proposed green centre) and keep the mask
that fits the expected size and shape; the class comes from our prompt, not from SAM 2.
Setup (on your own computer, free): pip install torch torchvision sam2 ; download a checkpoint such as sam2.1_hiera_tiny.pt (38.9 M parameters) from Meta's release page.
Run on imagery you are licensed to process automatically (see docs/IMAGERY_AND_LICENCES.md). Output is "ai_proposed" only.
"""
import json, sys

def main(image_path, bbox, proposals_geojson, checkpoint, config="configs/sam2.1/sam2.1_hiera_t.yaml"):
    try:
        import torch, numpy as np
        from PIL import Image
        from sam2.build_sam import build_sam2
        from sam2.sam2_image_predictor import SAM2ImagePredictor
    except ImportError as e:
        sys.exit(f"SAM 2 is not installed ({e}). See the docstring for setup.")
    img = np.array(Image.open(image_path).convert("RGB")); h, w = img.shape[:2]; west, south, east, north = bbox
    predictor = SAM2ImagePredictor(build_sam2(config, checkpoint, device="cpu")); predictor.set_image(img)
    fc = json.load(open(proposals_geojson)); out = []
    for f in fc["features"]:
        p = f["properties"]
        if f["geometry"] and f["geometry"]["type"] == "Point" and p.get("kind") in ("tee", "green"):
            lon, lat = f["geometry"]["coordinates"]; x = (lon - west) / (east - west) * w; y = (north - lat) / (north - south) * h
            masks, scores, _ = predictor.predict(point_coords=np.array([[x, y]]), point_labels=np.array([1]), multimask_output=True)
            best = int(scores.argmax()); out.append({"hole": p.get("hole"), "kind": p["kind"], "score": float(scores[best]), "mask_pixels": int(masks[best].sum())})
    print(json.dumps(out))   # next step: vectorize_masks.mask_to_polygons(masks[best], bbox) and check size/shape before proposing

if __name__ == "__main__":
    main(sys.argv[1], tuple(float(v) for v in sys.argv[2].split(",")), sys.argv[3], sys.argv[4])
