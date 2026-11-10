import sys, json, re

sys.stdout.reconfigure(encoding='utf-8')

with open('frontend/js/data/products.js', 'r', encoding='utf-8') as f:
    text = f.read()

# Extract PRODUCTS array using regex or node
# Let's inspect products matching keywords
keywords = ['phin', 'americano', 'chuoi', 'matcha', 'croissant']

# Load products using a simple parser or inspect blocks
matches = re.findall(r'{\s*id:\s*(\d+),\s*name:\s*"([^"]+)",\s*slug:\s*"([^"]+)",\s*price:\s*(\d+)', text)
for pid, name, slug, price in matches:
    name_lower = name.lower()
    for kw in ['phin đen', 'americano', 'chuối', 'nishio', 'croissant']:
        if kw in name_lower:
            print(f"ID {pid.rjust(2)}: {name.ljust(35)} (slug: {slug}) - Base Price: {price}")
            # Also search for sizes if any
            # Find the block for this product
            idx = text.find(f'id: {pid},')
            if idx != -1:
                block = text[idx:idx+800]
                sizes_match = re.search(r'sizes:\s*\[(.*?)\]', block, re.DOTALL)
                if sizes_match:
                    print("   Sizes:", sizes_match.group(1).replace('\n', ' ').strip()[:120])
            break
