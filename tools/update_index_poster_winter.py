new_poster_winter = '''            <!-- POSTER 4: WINTER 2026 (Banner hình nền chính thức Winter 2026) -->
            <article class="brand-poster-item poster-winter" id="posterWinter">
                <!-- Hiển thị trọn vẹn banner trên mobile khi màn hình hẹp -->
                <div class="poster-winter-mobile-banner" aria-hidden="true">
                    <img src="/assets/images/banners/winter-2026-banner.png" alt="Bộ sưu tập Winter 2026" class="poster-winter-banner-img" loading="lazy">
                </div>
                <div class="container poster-container poster-winter-container">
                    <div class="poster-winter-grid">
                        <!-- Khoảng trống bên trái dành cho 4 sản phẩm trong ảnh nền -->
                        <div class="poster-winter-left-space" aria-hidden="true"></div>
                        <!-- Khối nội dung HTML bên phải -->
                        <div class="poster-content poster-content-winter">
                            <h2 class="poster-title poster-title-winter" data-i18n="poster_winter_title">BỘ SƯU TẬP WINTER 2026</h2>
                            <p class="poster-desc poster-desc-winter" data-i18n="poster_winter_desc">
                                Bình giữ nhiệt, ly và túi tote mang sắc màu mùa đông của Rêve. Một chút ấm áp dành cho những ngày se lạnh.
                            </p>
                            <div class="poster-actions">
                                <a href="/thuc-don/#winterCollectionSection" class="btn-poster-cta btn-poster-winter-cta">
                                    <span data-i18n="poster_winter_cta">Khám phá bộ sưu tập</span>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </article>'''

with open('frontend/pages/index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Find posterWinter block
import re
pattern = r'<!-- POSTER 4: WINTER 2026.*?<\/article>'
match = re.search(pattern, content, re.DOTALL)
if match:
    content = content[:match.start()] + new_poster_winter + content[match.end():]
    with open('frontend/pages/index.html', 'w', encoding='utf-8') as f:
        f.write(content)
    print("Successfully replaced posterWinter in frontend/pages/index.html")
else:
    print("Could not find posterWinter in frontend/pages/index.html")
