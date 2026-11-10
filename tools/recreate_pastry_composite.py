import sys
from PIL import Image, ImageFilter
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')

cr = Image.open('frontend/assets/images/banners/banner-croissant-bo.png')
dk = Image.open('frontend/assets/images/banners/banner-reve-dau-kem-sua.png')

canvas_w, canvas_h = 1200, 780
canvas = Image.new('RGBA', (canvas_w, canvas_h), (0, 0, 0, 0))

# 1. Scale Dau Kem (Strawberry Cake)
dk_h = 430
dk_w = int(dk.width * (dk_h / dk.height))
dk_resized = dk.resize((dk_w, dk_h), Image.Resampling.LANCZOS)
dk_x, dk_y = 60, 130

# 2. Scale Croissant
cr_h = 395
cr_w = int(cr.width * (cr_h / cr.height))
cr_resized = cr.resize((cr_w, cr_h), Image.Resampling.LANCZOS)
cr_x, cr_y = 465, 290

# 3. Add soft contact shadow under Dau Kem
dk_alpha = np.array(dk_resized.split()[-1])
dk_shadow_mask = Image.fromarray((dk_alpha > 20).astype(np.uint8) * 60)
dk_shadow = Image.new('RGBA', (dk_w, dk_h), (30, 15, 10, 0))
dk_shadow.putalpha(dk_shadow_mask)
# Flatten and blur shadow
dk_shadow_flat = dk_shadow.resize((dk_w, int(dk_h * 0.25)), Image.Resampling.BILINEAR)
dk_shadow_flat = dk_shadow_flat.filter(ImageFilter.GaussianBlur(14))
canvas.paste(dk_shadow_flat, (dk_x, dk_y + dk_h - 45), dk_shadow_flat)

# Paste Dau Kem
canvas.paste(dk_resized, (dk_x, dk_y), dk_resized)

# 4. Add soft contact shadow under Croissant
cr_alpha = np.array(cr_resized.split()[-1])
cr_shadow_mask = Image.fromarray((cr_alpha > 20).astype(np.uint8) * 75)
cr_shadow = Image.new('RGBA', (cr_w, cr_h), (30, 15, 10, 0))
cr_shadow.putalpha(cr_shadow_mask)
cr_shadow_flat = cr_shadow.resize((cr_w, int(cr_h * 0.28)), Image.Resampling.BILINEAR)
cr_shadow_flat = cr_shadow_flat.filter(ImageFilter.GaussianBlur(16))
canvas.paste(cr_shadow_flat, (cr_x, cr_y + cr_h - 45), cr_shadow_flat)

# Paste Croissant
canvas.paste(cr_resized, (cr_x, cr_y), cr_resized)

# Save composite
output_path = 'frontend/assets/images/banners/banner-pastries-duo.png'
canvas.save(output_path, 'PNG')
print(f"Saved {output_path} ({canvas.size})")

bbox = canvas.getbbox()
print("Non-transparent bbox:", bbox)
print("Margins: Left=", bbox[0], "Right=", canvas_w - bbox[2], "Top=", bbox[1], "Bottom=", canvas_h - bbox[3])
