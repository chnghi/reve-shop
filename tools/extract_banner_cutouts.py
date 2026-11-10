import os
import sys
import time
from PIL import Image, ImageFilter
from rembg import remove, new_session
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')

os.makedirs('frontend/assets/images/banners', exist_ok=True)

print("Initializing U2net session...")
session = new_session('u2net')

items = [
    ("frontend/assets/images/products/ca-phe/caphe-reve.png", "frontend/assets/images/banners/banner-caphe-reve.png"),
    ("frontend/assets/images/products/tra/matcha-dau.png", "frontend/assets/images/banners/banner-matcha-dau.png"),
    ("frontend/assets/images/products/banh-ngot/croissant-bo.png", "frontend/assets/images/banners/banner-croissant-bo.png"),
    ("frontend/assets/images/products/banh-ngot/reve-dau-kem-sua.png", "frontend/assets/images/banners/banner-reve-dau-kem-sua.png"),
    ("frontend/assets/images/products/phu-kien-reve/binh-reve-winter-2026-kem-nga.png", "frontend/assets/images/banners/banner-winter-kem-nga.png"),
    ("frontend/assets/images/products/phu-kien-reve/binh-reve-winter-2026-do-do.png", "frontend/assets/images/banners/banner-winter-do-do.png"),
    ("frontend/assets/images/products/phu-kien-reve/ly-reve-winter-2026.png", "frontend/assets/images/banners/banner-winter-ly.png"),
    ("frontend/assets/images/products/phu-kien-reve/tui-tote-reve-winter-2026.png", "frontend/assets/images/banners/banner-winter-tote.png")
]

for src, dst in items:
    if not os.path.exists(src):
        print(f"File not found: {src}")
        continue
    t0 = time.time()
    print(f"Processing: {os.path.basename(src)} -> {os.path.basename(dst)}...")
    img = Image.open(src)
    cutout = remove(img, session=session, alpha_matting=True, alpha_matting_foreground_threshold=240, alpha_matting_background_threshold=10)

    # Trim excess transparent border while keeping a small padding
    bbox = cutout.getbbox()
    if bbox:
        # Add 20px padding around bounding box
        w, h = cutout.size
        x1 = max(0, bbox[0] - 20)
        y1 = max(0, bbox[1] - 20)
        x2 = min(w, bbox[2] + 20)
        y2 = min(h, bbox[3] + 20)
        trimmed = cutout.crop((x1, y1, x2, y2))
    else:
        trimmed = cutout

    trimmed.save(dst, "PNG")
    print(f"  Saved {dst} ({trimmed.size}, RGBA) in {time.time()-t0:.2f}s")

# Create Winter 2026 Group Composite Image
print("\nCreating Winter 2026 composite poster image...")
kem_nga = Image.open("frontend/assets/images/banners/banner-winter-kem-nga.png")
do_do = Image.open("frontend/assets/images/banners/banner-winter-do-do.png")
ly = Image.open("frontend/assets/images/banners/banner-winter-ly.png")
tote = Image.open("frontend/assets/images/banners/banner-winter-tote.png")

# Target canvas size: 1200 x 900 transparent
canvas = Image.new("RGBA", (1200, 900), (0, 0, 0, 0))

# Resize elements harmoniously
# Tote in the background right
tote_h = 580
tote_w = int(tote.width * (tote_h / tote.height))
tote_resized = tote.resize((tote_w, tote_h), Image.Resampling.LANCZOS)

# Binh Kem Nga center-left
binh_kn_h = 620
binh_kn_w = int(kem_nga.width * (binh_kn_h / kem_nga.height))
binh_kn_resized = kem_nga.resize((binh_kn_w, binh_kn_h), Image.Resampling.LANCZOS)

# Binh Do Do center
binh_dd_h = 590
binh_dd_w = int(do_do.width * (binh_dd_h / do_do.height))
binh_dd_resized = do_do.resize((binh_dd_w, binh_dd_h), Image.Resampling.LANCZOS)

# Ly Winter front right
ly_h = 420
ly_w = int(ly.width * (ly_h / ly.height))
ly_resized = ly.resize((ly_w, ly_h), Image.Resampling.LANCZOS)

# Paste on canvas with pleasant staging:
# 1. Tote in back right
canvas.paste(tote_resized, (700, 200), tote_resized)
# 2. Binh Do Do
canvas.paste(binh_dd_resized, (420, 180), binh_dd_resized)
# 3. Binh Kem Nga front left
canvas.paste(binh_kn_resized, (150, 150), binh_kn_resized)
# 4. Ly Winter front
canvas.paste(ly_resized, (640, 380), ly_resized)

# Save composite
group_path = "frontend/assets/images/banners/banner-winter-2026-group.png"
canvas.save(group_path, "PNG")
print(f"Composite saved to {group_path} ({canvas.size})")

# Also create Pastries composite (banner-pastries-duo.png)
print("\nCreating Pastries composite image...")
croissant = Image.open("frontend/assets/images/banners/banner-croissant-bo.png")
dau_kem = Image.open("frontend/assets/images/banners/banner-reve-dau-kem-sua.png")

pastry_canvas = Image.new("RGBA", (1200, 800), (0, 0, 0, 0))
cr_h = 480
cr_w = int(croissant.width * (cr_h / croissant.height))
cr_resized = croissant.resize((cr_w, cr_h), Image.Resampling.LANCZOS)

dk_h = 460
dk_w = int(dau_kem.width * (dk_h / dau_kem.height))
dk_resized = dau_kem.resize((dk_w, dk_h), Image.Resampling.LANCZOS)

# Place dau_kem slightly behind left, croissant front right
pastry_canvas.paste(dk_resized, (80, 160), dk_resized)
pastry_canvas.paste(cr_resized, (460, 240), cr_resized)

pastries_path = "frontend/assets/images/banners/banner-pastries-duo.png"
pastry_canvas.save(pastries_path, "PNG")
print(f"Pastries composite saved to {pastries_path} ({pastry_canvas.size})")

print("\nALL CUTOUTS AND COMPOSITES GENERATED SUCCESSFULLY!")
