import os
import sys
from PIL import Image, ImageFilter, ImageEnhance
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')

bg_path = r"C:\Users\Legion\.gemini\antigravity\brain\87cfc0c7-f18d-4184-ab4a-923a2f49b95a\winter_studio_bg_1794298335696.jpg"
bg_master = Image.open(bg_path).convert("RGBA")

# Ensure target folder exists
os.makedirs("frontend/assets/images/products/phu-kien-reve", exist_ok=True)
os.makedirs("frontend/assets/images/banners", exist_ok=True)

# Save copy of background
bg_master.convert("RGB").save("frontend/assets/images/banners/winter-showcase-bg.jpg", "JPEG", quality=95)

items = [
    {
        "name": "Bình Rêve Winter 2026 – Kem Ngà",
        "src": "frontend/assets/images/banners/banner-winter-kem-nga.png",
        "dst": "frontend/assets/images/products/phu-kien-reve/showcase-winter-kem-nga.png",
        "target_h": 720,
        "y_offset": 230
    },
    {
        "name": "Bình Rêve Winter 2026 – Đỏ Đô",
        "src": "frontend/assets/images/banners/banner-winter-do-do.png",
        "dst": "frontend/assets/images/products/phu-kien-reve/showcase-winter-do-do.png",
        "target_h": 720,
        "y_offset": 230
    },
    {
        "name": "Ly Rêve Winter 2026",
        "src": "frontend/assets/images/banners/banner-winter-ly.png",
        "dst": "frontend/assets/images/products/phu-kien-reve/showcase-winter-ly.png",
        "target_h": 640,
        "y_offset": 290
    },
    {
        "name": "Túi Tote Rêve Winter 2026",
        "src": "frontend/assets/images/banners/banner-winter-tote.png",
        "dst": "frontend/assets/images/products/phu-kien-reve/showcase-winter-tote.png",
        "target_h": 680,
        "y_offset": 250
    }
]

for item in items:
    bg = bg_master.copy()
    prod = Image.open(item["src"]).convert("RGBA")

    # Scale product preserving aspect ratio
    ratio = item["target_h"] / prod.height
    new_w = int(prod.width * ratio)
    new_h = item["target_h"]
    prod_scaled = prod.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # Center horizontally
    x_pos = (bg.width - new_w) // 2
    y_pos = item["y_offset"]

    # Create soft contact shadow
    # Create an oval shadow under the bottom of the product
    shadow = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    shadow_w = int(new_w * 0.95)
    shadow_h = 36
    shadow_oval = Image.new("RGBA", (shadow_w, shadow_h), (0, 0, 0, 0))
    s_arr = np.zeros((shadow_h, shadow_w, 4), dtype=np.uint8)

    y_idx, x_idx = np.ogrid[:shadow_h, :shadow_w]
    cx, cy = shadow_w / 2.0, shadow_h / 2.0
    dist = ((x_idx - cx)/(shadow_w/2.0))**2 + ((y_idx - cy)/(shadow_h/2.0))**2
    mask = dist <= 1.0
    alpha = np.clip((1.0 - dist) * 110, 0, 110).astype(np.uint8)
    s_arr[mask, 0] = 30
    s_arr[mask, 1] = 20
    s_arr[mask, 2] = 20
    s_arr[mask, 3] = alpha[mask]

    shadow_oval = Image.fromarray(s_arr, mode="RGBA").filter(ImageFilter.GaussianBlur(12))
    shadow_x = (bg.width - shadow_w) // 2
    shadow_y = y_pos + new_h - 18
    shadow.paste(shadow_oval, (shadow_x, shadow_y), shadow_oval)

    # Composite: Background -> Shadow -> Product
    bg = Image.alpha_composite(bg, shadow)
    bg.paste(prod_scaled, (x_pos, y_pos), prod_scaled)

    # Convert and save
    result = bg.convert("RGB")
    result.save(item["dst"], "JPEG", quality=92)
    print(f"Generated {item['dst']} ({result.size}) for {item['name']}")

print("All 4 showcase images created successfully!")
