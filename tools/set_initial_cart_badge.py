import glob

for p in glob.glob('frontend/pages/*.html'):
    with open(p, 'r', encoding='utf-8') as f:
        content = f.read()
    if 'id="headerCartCount"' in content:
        target1 = '<span class="cart-count-badge" id="headerCartCount">0</span>'
        repl1 = '<span class="cart-count-badge" id="headerCartCount" style="display: none;">0</span>'
        if target1 in content:
            content = content.replace(target1, repl1)
            with open(p, 'w', encoding='utf-8') as f:
                f.write(content)
            print("Updated", p)
