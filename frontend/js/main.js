/**
 * Script chính trang chủ và thực đơn Rêve Café & Tea
 * Xử lý slider banner, danh mục, bộ lọc, tìm kiếm và router URL thân thiện
 */

let currentSlide = 0;
let slideInterval = null;
let activeCategory = null; // Trang chủ mặc định KHÔNG chọn trước danh mục nào

// State bộ lọc thực đơn (danh mục, sắp xếp, từ khóa)
const catalogFilterState = {
    category: null,      // null or 'ca-phe', 'tra', 'banh-ngot', 'phu-kien-reve', etc.
    sortBy: "default",   // 'default' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'newest'
    keyword: ""          // text keyword (only when searching)
};

document.addEventListener("DOMContentLoaded", () => {
    // Luôn đảm bảo tiêu đề tab đúng quy chuẩn thương hiệu
    document.title = "Rêve Café & Tea";

    initLanguageSwitcher();
    initBannerSlider();
    renderHomepageSignatures();
    renderSidebarCategories();
    renderBestsellers();
    renderNewArrivals();
    renderWinterCollection();
    initFlashSale();
    if (typeof renderComboGroupTabs === "function") renderComboGroupTabs();
    renderCombos("featured");

    initCatalogFilterBar();
    syncCatalogStateFromUrl();
    selectCategory(catalogFilterState.category, false);

    initSearch();
    initAnimatedSearchPlaceholder();

    if (typeof initQuickViewModal === 'function') initQuickViewModal();
    initMobileMenu();
    initCouponCopy();
    checkAuthHeader();
    initRouter();
    updateNavActive(window.location.pathname);
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
});

/* ==========================================================================
   Banner Slider
   ========================================================================== */
function initBannerSlider() {
    const slides = document.querySelectorAll(".hero-slide");
    const dots = document.querySelectorAll(".slider-dot");
    const prevBtn = document.querySelector(".slider-btn-prev");
    const nextBtn = document.querySelector(".slider-btn-next");
    const sliderContainer = document.querySelector(".hero-slider");

    if (!slides.length) return;

    function goToSlide(index) {
        slides.forEach(slide => slide.classList.remove("active"));
        dots.forEach(dot => {
            dot.classList.remove("active");
            dot.setAttribute("aria-selected", "false");
        });

        currentSlide = (index + slides.length) % slides.length;
        slides[currentSlide].classList.add("active");
        if (dots[currentSlide]) {
            dots[currentSlide].classList.add("active");
            dots[currentSlide].setAttribute("aria-selected", "true");
        }
    }

    function nextSlide() {
        goToSlide(currentSlide + 1);
    }

    function prevSlide() {
        goToSlide(currentSlide - 1);
    }

    if (nextBtn) nextBtn.addEventListener("click", nextSlide);
    if (prevBtn) prevBtn.addEventListener("click", prevSlide);

    dots.forEach((dot, idx) => {
        dot.addEventListener("click", () => goToSlide(idx));
        dot.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                goToSlide(idx);
            }
        });
    });

    // Điều khiển bằng phím mũi tên khi người dùng focus vào slider
    if (sliderContainer) {
        sliderContainer.addEventListener("keydown", (e) => {
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                prevSlide();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                nextSlide();
            }
        });
    }

    function startAutoSlide() {
        stopAutoSlide();
        slideInterval = setInterval(nextSlide, 5000);
    }

    function stopAutoSlide() {
        if (slideInterval) clearInterval(slideInterval);
    }

    if (sliderContainer) {
        sliderContainer.addEventListener("mouseenter", stopAutoSlide);
        sliderContainer.addEventListener("mouseleave", startAutoSlide);
        sliderContainer.addEventListener("focusin", stopAutoSlide);
        sliderContainer.addEventListener("focusout", startAutoSlide);
    }

    startAutoSlide();
}

/* ==========================================================================
   Lucide Icons Dictionary (Clean, official SVG paths for instant offline render)
   ========================================================================== */
const LUCIDE_ICONS = {
    "home": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-home"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
    "coffee": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-coffee"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>`,
    "badge-percent": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-percent"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6"/><path d="M9 9h.01"/><path d="M15 15h.01"/></svg>`,
    "book-open": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-book-open"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>`,
    "phone": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-phone"><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/></svg>`,
    "leaf": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-leaf"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
    "cake-slice": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-cake-slice"><path d="M16 13H3"/><path d="M16 17H3"/><path d="m7.2 7.9-3.388 2.5A2 2 0 0 0 3 12.01V20a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-8.654c0-2-2.44-6.026-6.44-8.026a1 1 0 0 0-1.082.057L10.4 5.6"/><circle cx="9" cy="7" r="2"/></svg>`,
    "cylinder": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-cylinder"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/></svg>`,
    "package": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-package"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/></svg>`,
    "sparkles": `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkles"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>`
};

/* ==========================================================================
   Sidebar Categories (6 Main Categories, No subcategories, No arrows)
   Each with Lucide icon (18-20px), 8px gap, left aligned, vertically centered
   ========================================================================== */
function renderSidebarCategories() {
    const sidebarList = document.getElementById("categoryList");
    if (!sidebarList) return;

    const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';

    sidebarList.innerHTML = CATEGORIES.map(cat => {
        const isActive = activeCategory === cat.id;
        const iconSVG = LUCIDE_ICONS[cat.icon] || `<i data-lucide="${cat.icon || 'coffee'}"></i>`;
        const catTitle = isEn && typeof t === 'function' ? t('cat_' + cat.id, cat.name) : cat.name;

        return `
            <li class="category-item ${isActive ? 'active' : ''}" data-category="${cat.id}">
                <button type="button" class="category-btn" onclick="navigateToCategory('${cat.id}')">
                    <span class="category-icon">${iconSVG}</span>
                    <span class="category-title">${catTitle}</span>
                </button>
            </li>
        `;
    }).join("");

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

function selectCategory(catId, scroll = true) {
    activeCategory = catId;
    catalogFilterState.category = catId;

    const promoSections = [
        document.getElementById("flashSaleSection"),
        document.getElementById("newArrivals"),
        document.getElementById("winterCollectionSection"),
        document.getElementById("bestsellers"),
        document.getElementById("combosSection")
    ];
    const mainMenuSection = document.getElementById("mainMenuSection");
    const isSearching = !!(catalogFilterState.keyword && catalogFilterState.keyword.trim());
    const isCategorySelected = catId !== null;

    if (isCategorySelected || isSearching) {
        // Chế độ xem danh mục hoặc tìm kiếm:
        // Ẩn 5 khu vực ưu đãi/bộ sưu tập để người dùng tập trung vào danh sách sản phẩm
        promoSections.forEach(sec => {
            if (sec) sec.style.display = "none";
        });
        // Hiển thị khu vực danh mục chính (thanh sắp xếp + lưới sản phẩm)
        if (mainMenuSection) {
            mainMenuSection.style.display = "";
        }
    } else {
        // Chế độ thực đơn mặc định:
        // Hiển thị đầy đủ 5 khu vực ưu đãi/bộ sưu tập theo thứ tự
        promoSections.forEach(sec => {
            if (sec) sec.style.display = "";
        });
        // Ẩn hoàn toàn khu vực danh mục chính (không hiển thị lưới 47 món, thanh sắp xếp)
        if (mainMenuSection) {
            mainMenuSection.style.display = "none";
        }
    }

    if (!isSearching) {
        const headerSearchInput = document.getElementById("headerSearchInput");
        if (headerSearchInput) {
            headerSearchInput.value = "";
        }
        const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
        if (mobileSearchInput) {
            mobileSearchInput.value = "";
        }
    }

    renderSidebarCategories();

    if (isCategorySelected || isSearching) {
        renderMainProducts(catId);
    } else {
        const container = document.getElementById("mainProductGrid");
        if (container) container.innerHTML = "";
    }

    if (scroll) {
        if (isCategorySelected || isSearching) {
            if (mainMenuSection) {
                const headerEl = document.querySelector(".main-header");
                const headerHeight = headerEl ? headerEl.offsetHeight : 80;
                const offset = headerHeight + 28;
                const bodyRect = document.body.getBoundingClientRect().top;
                const elementRect = mainMenuSection.getBoundingClientRect().top;
                const elementPosition = elementRect - bodyRect;
                const offsetPosition = elementPosition - offset;

                window.scrollTo({
                    top: Math.max(0, offsetPosition),
                    behavior: "smooth"
                });
            }
        } else {
            // Khi quay lại thực đơn mặc định, cuộn mượt lên đầu trang
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    }
}

/* ==========================================================================
   Product Card Component Generator
   Card ONLY includes: Image, Brand Tag (RÊVE CAFÉ & TEA), Product Name, Price, and (+) Button
   NO Description, NO "Giá:" prefix, Equal Heights
   ========================================================================== */
const PRODUCT_CARD_LABEL = typeof PRODUCT_BRAND_LABEL !== "undefined" ? PRODUCT_BRAND_LABEL : "RÊVE CAFÉ & TEA";

function createProductCardHTML(product) {
    const fsItem = typeof getFlashSaleItem === 'function' ? getFlashSaleItem(product.id) : null;
    const isFlash = Boolean(fsItem);
    const displayPrice = isFlash ? fsItem.salePrice : (product.price || 0);
    const regularPrice = product.price || 0;
    const displayName = typeof tProductName === 'function' ? tProductName(product.slug, product.name) : product.name;

    return `
        <article class="product-card ${isFlash ? 'product-card-flash' : ''}" data-id="${product.id}" data-category="${product.category}">
            <div class="card-image-box" onclick="navigateToProduct('${product.slug}')" style="cursor: pointer;">
                <img src="${product.image}" alt="${displayName}" class="card-img" loading="lazy">
                ${isFlash ? `<span class="card-flash-ribbon">-${fsItem.discountPercent}%</span>` : ''}
            </div>

            <div class="card-body">
                <span class="card-category-tag">${PRODUCT_CARD_LABEL}</span>
                <h3 class="card-title" title="${displayName}" onclick="navigateToProduct('${product.slug}')">${displayName}</h3>

                <div class="card-footer ${isFlash ? 'card-footer-flash' : ''}">
                    ${isFlash ? `
                        <div class="card-price-stack">
                            <span class="card-price sale-price">${formatCurrency(displayPrice)}</span>
                            <span class="card-original-price">${formatCurrency(regularPrice)}</span>
                        </div>
                    ` : `
                        <span class="card-price">${formatCurrency(displayPrice)}</span>
                    `}

                    <button type="button" class="card-add-circle-btn" onclick="navigateToProduct('${product.slug}', event)" title="Tùy chỉnh và thêm vào giỏ" aria-label="Tùy chỉnh ${displayName}">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    </button>
                </div>
            </div>
        </article>
    `;
}

/* ==========================================================================
   Render Products to Grids
   ========================================================================== */
function renderBestsellers() {
    const container = document.getElementById("bestsellerGrid");
    if (!container) return;

    const items = getBestsellers();
    container.innerHTML = items.map(p => createProductCardHTML(p)).join("");
}

function renderNewArrivals() {
    const container = document.getElementById("newArrivalsGrid");
    if (!container) return;

    const items = getNewArrivals();
    container.innerHTML = items.map(p => createProductCardHTML(p)).join("");
}

const WINTER_SHOWCASE_ASSETS = {
    36: "/assets/images/products/phu-kien-reve/showcase-winter-kem-nga.png",
    37: "/assets/images/products/phu-kien-reve/showcase-winter-do-do.png",
    39: "/assets/images/products/phu-kien-reve/showcase-winter-ly.png",
    40: "/assets/images/products/phu-kien-reve/showcase-winter-tote.png"
};

function createWinterShowcaseCardHTML(product) {
    const showcaseImg = WINTER_SHOWCASE_ASSETS[product.id] || product.image;
    const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
    const displayName = typeof tProductName === 'function' ? tProductName(product.slug, product.name) : product.name;
    const quickViewText = isEn ? "Quick View" : "Xem chi tiết";

    return `
        <article class="winter-visual-card" data-id="${product.id}" onclick="navigateToProduct('${product.slug}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();navigateToProduct('${product.slug}');}" role="button" tabindex="0" aria-label="${displayName}">
            <div class="winter-card-media">
                <img src="${showcaseImg}" alt="${displayName}" class="winter-card-img" loading="lazy">
                <span class="winter-card-tag">WINTER 2026</span>
                <div class="winter-card-overlay">
                    <span class="winter-quickview-hint">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        <span>${quickViewText}</span>
                    </span>
                </div>
            </div>
            <div class="winter-card-info">
                <h3 class="winter-card-title" title="${displayName}">${displayName}</h3>
                <span class="winter-card-price">${formatCurrency(product.price || 0)}</span>
            </div>
        </article>
    `;
}

function renderWinterCollection() {
    const container = document.getElementById("winterCollectionGrid");
    if (!container) return;

    // Thứ tự 4 sản phẩm Winter 2026 chính thức
    const winterOrder = [36, 37, 39, 40];
    const items = winterOrder
        .map(id => PRODUCTS.find(p => p.id === id))
        .filter(Boolean);

    container.innerHTML = items.map(p => createWinterShowcaseCardHTML(p)).join("");
}

function renderHomepageSignatures() {
    const container = document.getElementById("homepageSignatureGrid");
    if (!container) return;

    // Bộ sưu tập signature đặc trưng đại diện các dòng: Cà phê, Trà, Bánh ngọt, Phụ kiện
    const signatureSlugs = [
        "ca-phe-reve",
        "matcha-dau",
        "tra-sen-vang",
        "phin-sua-da",
        "croissant-bo",
        "reve-dau-kem-sua",
        "tiramisu",
        "binh-reve-original"
    ];

    const items = signatureSlugs.map(slug => getProductBySlug(slug)).filter(Boolean);
    container.innerHTML = items.map(p => createProductCardHTML(p)).join("");
}

function renderMainProducts(category) {
    if (category !== undefined) {
        catalogFilterState.category = category;
        activeCategory = category;
    }

    const container = document.getElementById("mainProductGrid");
    if (!container) return;

    const isSearching = !!(catalogFilterState.keyword && catalogFilterState.keyword.trim());
    if (activeCategory === null && !isSearching) {
        container.innerHTML = "";
        const headerWrap = document.getElementById("mainSectionHeaderWrap");
        if (headerWrap) headerWrap.style.display = "none";
        return;
    }

    // Lọc và sắp xếp sản phẩm theo tiêu chí hiện tại
    const filteredProducts = typeof filterAndSortProducts === 'function'
        ? filterAndSortProducts({
            category: catalogFilterState.category,
            keyword: catalogFilterState.keyword,
            sortBy: catalogFilterState.sortBy
        })
        : (catalogFilterState.category ? getProductsByCategory(catalogFilterState.category) : PRODUCTS);

    // Cập nhật tiêu đề khu vực và số lượng món
    updateCatalogTitleAndBadge(filteredProducts.length);

    // Đồng bộ giá trị dropdown sắp xếp
    const sortSelect = document.getElementById("catalogSortSelect");
    if (sortSelect) {
        sortSelect.value = catalogFilterState.sortBy || "default";
    }

    if (filteredProducts.length === 0) {
        container.innerHTML = `
            <div class="no-products-found">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="1.6" style="margin: 0 auto 12px; display: block;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                <p class="no-products-title">Không tìm thấy sản phẩm phù hợp</p>
                <p class="no-products-desc">Không có món nào khớp với tìm kiếm của bạn. Vui lòng thử từ khóa khác hoặc xóa tìm kiếm để xem lại thực đơn.</p>
                <button type="button" class="btn-clear-empty-filter" onclick="resetCatalogFilters()">Xem lại thực đơn</button>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredProducts.map(p => createProductCardHTML(p)).join("");
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

function updateCatalogTitleAndBadge(count) {
    const headerWrap = document.getElementById("mainSectionHeaderWrap");
    const sectionTitle = document.getElementById("mainSectionTitle");
    if (!sectionTitle) return;

    const sectionSubhead = document.getElementById("mainSectionSubhead") || document.querySelector("#mainMenuSection .section-subhead");
    if (sectionSubhead) {
        sectionSubhead.style.display = "none";
    }

    const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
    const foundMain = CATEGORIES.find(c => c.id === catalogFilterState.category);

    if (foundMain) {
        // Bỏ tiêu đề danh mục bị lặp phía trên thanh sắp xếp khi chọn 1 trong 6 danh mục
        if (headerWrap) headerWrap.style.display = "none";
        sectionTitle.textContent = "";
    } else if (catalogFilterState.keyword && catalogFilterState.keyword.trim()) {
        if (headerWrap) headerWrap.style.display = "";
        const prefix = isEn ? "Search results for" : "Kết quả tìm kiếm cho";
        sectionTitle.textContent = `${prefix} "${catalogFilterState.keyword.trim()}"`;
    } else {
        // Mặc định: bỏ hoàn toàn tiêu đề "Danh Mục Sản Phẩm"
        if (headerWrap) headerWrap.style.display = "none";
        sectionTitle.textContent = "";
    }
}

/* ==========================================================================
   Quick View Modal logic is modularized in /js/components/quickview.js
   ========================================================================== */

function initSearch() {
    const searchInput = document.getElementById("headerSearchInput");
    const searchBtn = document.getElementById("headerSearchBtn");

    if (!searchInput || !searchBtn) return;

    function doSearch() {
        const query = searchInput.value.trim();
        const container = document.getElementById("mainProductGrid");

        if (!container) {
            if (query) {
                window.location.href = `/thuc-don/?q=${encodeURIComponent(query)}`;
            } else {
                window.location.href = "/thuc-don/";
            }
            return;
        }

        catalogFilterState.keyword = query;
        if (query) {
            catalogFilterState.category = null;
            activeCategory = null;
        }
        const catalogInput = document.getElementById("catalogFilterKeyword");
        if (catalogInput) catalogInput.value = query;

        updateCatalogUrlParams(false);
        selectCategory(catalogFilterState.category, true);
    }

    searchBtn.addEventListener("click", doSearch);
    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") doSearch();
    });
}

/* ==========================================================================
   Catalog Sort Filter Bar & URL Synchronization
   Single, unified 'Sắp xếp' dropdown across all categories
   ========================================================================== */
function initCatalogFilterBar() {
    const sortSelect = document.getElementById("catalogSortSelect");
    if (sortSelect) {
        sortSelect.addEventListener("change", (e) => {
            catalogFilterState.sortBy = e.target.value;
            updateCatalogUrlParams(false);
            renderMainProducts(catalogFilterState.category);
        });
    }
}

function resetCatalogFilters() {
    catalogFilterState.keyword = "";
    catalogFilterState.sortBy = "default";
    catalogFilterState.category = null;
    activeCategory = null;

    const headerSearchInput = document.getElementById("headerSearchInput");
    if (headerSearchInput) {
        headerSearchInput.value = "";
    }
    const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
    if (mobileSearchInput) {
        mobileSearchInput.value = "";
    }

    if (window.location.pathname !== "/thuc-don/") {
        window.history.pushState({ url: "/thuc-don/" }, "", "/thuc-don/");
    }
    updateCatalogUrlParams(false);
    selectCategory(null, true);
}

function escapeHTML(str) {
    return String(str).replace(/[&<>'"]/g, tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[tag] || tag));
}

function syncCatalogStateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';

    // 1. Kiểm tra danh mục từ đường dẫn URL (/thuc-don/:catSlug hoặc /phu-kien-reve)
    let catFromPath = null;
    if (pathname === '/phu-kien-reve' || pathname === '/thuc-don/phu-kien-reve') {
        catFromPath = 'phu-kien-reve';
    } else if (pathname.startsWith('/thuc-don/')) {
        const catSlug = pathname.replace('/thuc-don/', '').split('/')[0];
        if (catSlug && catSlug !== 'thuc-don') {
            const found = getCategoryBySlug(catSlug);
            if (found) catFromPath = found.id;
        }
    }

    // 2. Lấy danh mục từ query param (?cat=...)
    const catParam = params.get("cat");
    let catFromQuery = null;
    if (catParam) {
        const canonicalCat = catParam === "binh-giu-nhiet" ? "phu-kien-reve" : catParam;
        if (CATEGORIES.some(c => c.id === canonicalCat)) {
            catFromQuery = canonicalCat;
        }
    }

    const resolvedCategory = catFromPath || catFromQuery || null;
    catalogFilterState.category = resolvedCategory;
    activeCategory = resolvedCategory;

    // Lấy kiểu sắp xếp (?sort=...)
    const sortParam = params.get("sort");
    const validSorts = ["default", "name-asc", "name-desc", "price-asc", "price-desc", "newest"];
    if (sortParam && validSorts.includes(sortParam)) {
        catalogFilterState.sortBy = sortParam;
    } else {
        catalogFilterState.sortBy = "default";
    }

    // Lấy từ khóa tìm kiếm (?q=...)
    const qParam = params.get("q") || params.get("search");
    if (qParam) {
        catalogFilterState.keyword = qParam;
        const headerInput = document.getElementById("headerSearchInput");
        if (headerInput) headerInput.value = qParam;
        const mobileInput = document.querySelector(".mobile-search-bar .search-input");
        if (mobileInput) mobileInput.value = qParam;
    } else {
        catalogFilterState.keyword = "";
    }
}

function updateCatalogUrlParams(push = false) {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    const hasCategoryInPath = (pathname.startsWith('/thuc-don/') && pathname !== '/thuc-don/') || pathname.startsWith('/phu-kien-reve');

    // Dọn param cũ không dùng
    params.delete("type");
    params.delete("col");
    params.delete("price");
    params.delete("search");

    // Danh mục
    if (catalogFilterState.category && catalogFilterState.category !== "all") {
        if (!hasCategoryInPath) {
            params.set("cat", catalogFilterState.category);
        } else {
            params.delete("cat");
        }
    } else {
        params.delete("cat");
    }

    // Sắp xếp
    if (catalogFilterState.sortBy && catalogFilterState.sortBy !== "default") {
        params.set("sort", catalogFilterState.sortBy);
    } else {
        params.delete("sort");
    }

    // Từ khóa
    if (catalogFilterState.keyword && catalogFilterState.keyword.trim()) {
        params.set("q", catalogFilterState.keyword.trim());
    } else {
        params.delete("q");
    }

    const queryString = params.toString();
    const newUrl = pathname + (queryString ? `?${queryString}` : "");

    if (push) {
        window.history.pushState({ url: newUrl }, "", newUrl);
    } else {
        window.history.replaceState({ url: newUrl }, "", newUrl);
    }
}

/* ==========================================================================
   Animated Search Placeholder (Luân phiên gợi ý tìm kiếm)
   ========================================================================== */
function initAnimatedSearchPlaceholder() {
    const SUGGESTIONS = [
        "Xin chào, hôm nay bạn muốn uống gì?",
        "Một ly cà phê cho ngày mới?",
        "Thử ngay Matcha Rêve nhé!",
        "Bạn đang tìm món trà yêu thích?",
        "Khám phá bánh ngọt tại Rêve!",
        "Tìm cà phê, trà và nhiều hơn nữa..."
    ];

    const searchGroups = document.querySelectorAll(".search-input-group");
    searchGroups.forEach(group => {
        const input = group.querySelector(".search-input");
        if (!input) return;

        // Lưu placeholder cũ làm fallback nếu cần
        if (input.getAttribute("placeholder")) {
            input.setAttribute("data-original-placeholder", input.getAttribute("placeholder"));
            input.removeAttribute("placeholder");
        }

        let placeholderContainer = group.querySelector(".search-animated-placeholder");
        if (!placeholderContainer) {
            placeholderContainer = document.createElement("div");
            placeholderContainer.className = "search-animated-placeholder";
            placeholderContainer.setAttribute("aria-hidden", "true");

            const initialItem = document.createElement("span");
            initialItem.className = "placeholder-text-item";
            initialItem.textContent = SUGGESTIONS[0];
            placeholderContainer.appendChild(initialItem);

            const btn = group.querySelector(".search-btn");
            if (btn) {
                group.insertBefore(placeholderContainer, btn);
            } else {
                group.appendChild(placeholderContainer);
            }
        }

        let currentIndex = 0;
        let rotationTimer = null;

        function rotate() {
            const nextIndex = (currentIndex + 1) % SUGGESTIONS.length;
            const currentItem = placeholderContainer.querySelector(".placeholder-text-item:not(.slide-out)");
            if (!currentItem) return;

            const nextItem = document.createElement("span");
            nextItem.className = "placeholder-text-item incoming";
            nextItem.textContent = SUGGESTIONS[nextIndex];
            placeholderContainer.appendChild(nextItem);

            // Buộc reflow để trình duyệt áp dụng class incoming trước khi kích hoạt transition
            void nextItem.offsetWidth;

            currentItem.classList.add("slide-out");
            nextItem.classList.remove("incoming");

            currentIndex = nextIndex;

            setTimeout(() => {
                if (currentItem && currentItem.parentNode) {
                    currentItem.remove();
                }
            }, 500);
        }

        function startRotation() {
            stopRotation();
            rotationTimer = setInterval(rotate, 5000);
        }

        function stopRotation() {
            if (rotationTimer) {
                clearInterval(rotationTimer);
                rotationTimer = null;
            }
        }

        function updateState() {
            const isFocused = document.activeElement === input;
            const hasValue = input.value.trim().length > 0;

            if (isFocused || hasValue) {
                placeholderContainer.classList.add("is-hidden");
                stopRotation();
            } else {
                placeholderContainer.classList.remove("is-hidden");
                startRotation();
            }
        }

        input.addEventListener("focus", updateState);
        input.addEventListener("blur", updateState);
        input.addEventListener("input", updateState);

        const btn = group.querySelector(".search-btn");
        group.addEventListener("click", (e) => {
            if (btn && (e.target === btn || btn.contains(e.target))) return;
            input.focus();
        });

        // Khởi động trạng thái
        updateState();
    });
}

/* ==========================================================================
   Mobile Navigation Menu Drawer
   ========================================================================== */
function initMobileMenu() {
    const toggleBtn = document.getElementById("mobileMenuToggle");
    const navList = document.getElementById("mainNavList");
    const overlay = document.getElementById("mobileMenuOverlay");

    if (!toggleBtn || !navList) return;

    function openMenu() {
        navList.classList.add("open");
        if (overlay) overlay.classList.add("active");
        document.body.classList.add("overflow-hidden");
    }

    function closeMenu() {
        navList.classList.remove("open");
        if (overlay) overlay.classList.remove("active");
        document.body.classList.remove("overflow-hidden");
    }

    toggleBtn.addEventListener("click", () => {
        if (navList.classList.contains("open")) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    if (overlay) overlay.addEventListener("click", closeMenu);

    navList.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", closeMenu);
    });
}

/* ==========================================================================
   Coupon Copy Buttons (Ticket / Coupon Sticker "Lưu mã")
   ========================================================================== */
function initCouponCopy() {
    document.querySelectorAll(".coupon-code-btn, .btn-copy-code").forEach(btn => {
        btn.addEventListener("click", () => {
            const code = btn.dataset.code;
            if (code) {
                // Tự động lưu voucher vào sessionStorage nếu có trong PROMO_VOUCHERS
                if (typeof PROMO_VOUCHERS !== 'undefined') {
                    const v = PROMO_VOUCHERS.find(item => item.code === code);
                    if (v) {
                        sessionStorage.setItem('reve_applied_voucher', JSON.stringify(v));
                    }
                }

                const applySuccess = () => {
                    const originalText = btn.textContent;
                    btn.textContent = "Đã lưu ✓";
                    btn.classList.add("saved");

                    if (typeof showToast === "function") {
                        showToast(`Đã lưu mã giảm giá: ${code}`, "success");
                    }

                    setTimeout(() => {
                        btn.textContent = originalText;
                        btn.classList.remove("saved");
                    }, 2200);
                };

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(code).then(applySuccess).catch(applySuccess);
                } else {
                    applySuccess();
                }
            }
        });
    });
}

/* ==========================================================================
   Header Auth Check (Points to /tai-khoan/ when logged in, or /dang-nhap/)
   ========================================================================== */
function checkAuthHeader() {
    if (typeof updateGlobalAuthUI === 'function') {
        updateGlobalAuthUI();
        return;
    }
    const userJson = sessionStorage.getItem("reve_user");
    const accountEl = document.getElementById("headerUserAccount");
    if (!accountEl) return;

    if (userJson) {
        try {
            const user = JSON.parse(userJson);
            accountEl.href = "/tai-khoan/";
            accountEl.onclick = null;
            accountEl.title = `Tài khoản: ${user.name}`;
            accountEl.innerHTML = `
                <div class="action-icon-circle" style="background-color: var(--color-primary-light);">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--color-primary);"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div class="account-text-wrap">
                    <span class="account-label" data-i18n="header_account">Tài khoản</span>
                    <span class="account-val" style="color: var(--color-primary); font-weight: 700;">Đăng xuất</span>
                </div>
            `;
        } catch (e) {
            sessionStorage.removeItem("reve_user");
        }
    } else {
        accountEl.href = "/dang-nhap/";
        accountEl.onclick = null;
    }
}

/* ==========================================================================
   STARBUCKS-STYLE FRIENDLY ROUTING & NAVIGATION
   Routes:
     / -> Home
     /thuc-don/ -> Menu (defaults to ca-phe)
     /thuc-don/:categorySlug/ -> Menu category
     /san-pham/:productSlug/ -> Product detail popup
     /gio-hang/ -> Cart
     /thanh-toan/ -> Checkout
     /dang-nhap/ -> Login
   ========================================================================== */
function initRouter() {
    const isMenuPage = !!document.getElementById("mainProductGrid");
    const isHomePage = !!document.querySelector(".homepage-main") || !!document.querySelector(".brand-posters-showcase") || !!document.querySelector(".hero-slider");

    // Bắt sự kiện click để điều hướng client-side router
    document.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;

        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) return;

        // Các route trang riêng biệt: chuyển trang bình thường
        if (href.startsWith("/gio-hang") || href.startsWith("/thanh-toan") || href.startsWith("/dang-nhap") || href.startsWith("/dang-ky") || href.startsWith("/tai-khoan") || href.startsWith("/gioi-thieu") || href.startsWith("/lien-he")) {
            return; // Trình duyệt tải trang mới
        }

        // Click vào Trang chủ "/"
        if (href === "/" || href === "") {
            if (!isHomePage) {
                return; // Nếu không ở trang chủ, để trình duyệt chuyển trang sang "/"
            }
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
            updateNavActive("/");
            return;
        }

        // Click vào Thực đơn "/thuc-don/" hoặc danh mục
        if (href.startsWith("/thuc-don") || href.startsWith("/phu-kien-reve")) {
            if (!isMenuPage) {
                return; // Nếu đang ở trang khác (trang chủ, giới thiệu...), để trình duyệt tải trang /thuc-don/!
            }
            // Nếu đang ở sẵn trang thực đơn, SPA không cần tải lại
            e.preventDefault();
            const cleanHref = href.split('?')[0].replace(/\/+$/, '') || '/';
            if (cleanHref === '/thuc-don' && !href.includes('?')) {
                // Khách nhấn "THỰC ĐƠN" trên thanh điều hướng: trở về 5 khu vực nổi bật mặc định
                catalogFilterState.category = null;
                activeCategory = null;
                catalogFilterState.keyword = "";
                catalogFilterState.sortBy = "default";
                const headerSearchInput = document.getElementById("headerSearchInput");
                if (headerSearchInput) headerSearchInput.value = "";
                const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
                if (mobileSearchInput) mobileSearchInput.value = "";
                window.history.pushState({ url: "/thuc-don/" }, "", "/thuc-don/");
                selectCategory(null, true);
                updateNavActive("/thuc-don/");
                return;
            }
            navigateTo(href);
            return;
        }

        // Click xem chi tiết món /san-pham/:slug
        if (href.startsWith("/san-pham/")) {
            const slug = href.replace('/san-pham/', '').split('/')[0];
            const modal = document.getElementById("quickViewModal");
            if (modal) {
                e.preventDefault();
                openQuickView(slug, true);
                return;
            }
        }
    });

    // Xử lý nút Back / Forward của trình duyệt
    window.addEventListener("popstate", () => {
        handleRoute(window.location.pathname);
    });

    // Xử lý route khi vừa tải trang
    handleRoute(window.location.pathname);
}

function navigateTo(url, replace = false) {
    if (replace) {
        window.history.replaceState({ url }, '', url);
    } else {
        window.history.pushState({ url }, '', url);
    }
    handleRoute(url);
}

function navigateToCategory(catId) {
    catalogFilterState.category = catId;
    activeCategory = catId;
    catalogFilterState.keyword = "";
    catalogFilterState.sortBy = "default";

    const headerSearchInput = document.getElementById("headerSearchInput");
    if (headerSearchInput) {
        headerSearchInput.value = "";
    }
    const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
    if (mobileSearchInput) {
        mobileSearchInput.value = "";
    }

    const url = catId === "phu-kien-reve" ? "/phu-kien-reve/" : `/thuc-don/${catId}/`;
    if (window.location.pathname !== url) {
        window.history.pushState({ url }, '', url);
    }
    updateCatalogUrlParams(false);
    selectCategory(catId, true);
    updateNavActive(url);
}

function navigateToProduct(slug, event) {
    if (event) event.stopPropagation();
    openQuickView(slug, true);
}

function updateNavActive(targetPath) {
    const navLinks = document.querySelectorAll("#mainNavList .nav-link");
    if (!navLinks.length) return;

    navLinks.forEach(link => link.classList.remove("active"));

    const clean = (targetPath || window.location.pathname).replace(/\/+$/, '') || '/';
    if (clean === '/' || clean === '') {
        const homeLink = document.querySelector('#mainNavList a[href="/"]');
        if (homeLink) homeLink.classList.add("active");
    } else if (clean.startsWith('/thuc-don') || clean.startsWith('/phu-kien-reve') || clean.startsWith('/san-pham')) {
        const menuLink = document.querySelector('#mainNavList a[href="/thuc-don/"]');
        if (menuLink) menuLink.classList.add("active");
    } else if (clean.startsWith('/gioi-thieu')) {
        const aboutLink = document.querySelector('#mainNavList a[href="/gioi-thieu/"]');
        if (aboutLink) aboutLink.classList.add("active");
    } else if (clean.startsWith('/lien-he')) {
        const contactLink = document.querySelector('#mainNavList a[href="/lien-he/"]');
        if (contactLink) contactLink.classList.add("active");
    }
}

function handleRoute(rawPath) {
    let cleanPath = (rawPath || window.location.pathname).replace(/\/+$/, '') || '/';
    const isMenuPage = !!document.getElementById("mainProductGrid");

    // Chi tiết món: /san-pham/:slug
    if (cleanPath.startsWith('/san-pham/')) {
        const slug = cleanPath.replace('/san-pham/', '').split('/')[0];
        const product = getProductBySlug(slug);
        if (product) {
            if (isMenuPage) {
                syncCatalogStateFromUrl();
                selectCategory(product.category, false);
            }
            openQuickView(product.id, false);
            updateNavActive(product.category === 'phu-kien-reve' ? '/phu-kien-reve/' : '/thuc-don/');
            return;
        }
    }

    // Chi tiết phụ kiện: /phu-kien-reve/:slug
    if (cleanPath.startsWith('/phu-kien-reve/') && cleanPath !== '/phu-kien-reve') {
        const slug = cleanPath.replace('/phu-kien-reve/', '').split('/')[0];
        const product = getProductBySlug(slug);
        if (product) {
            if (isMenuPage) {
                syncCatalogStateFromUrl();
                selectCategory('phu-kien-reve', false);
            }
            openQuickView(product.id, false);
            updateNavActive('/phu-kien-reve/');
            return;
        }
    }

    // Đóng modal nếu route không phải xem chi tiết
    const modal = document.getElementById("quickViewModal");
    if (modal && modal.classList.contains("active")) {
        closeQuickView(false);
    }

    if (cleanPath.startsWith('/gioi-thieu')) {
        updateNavActive('/gioi-thieu/');
        return;
    }

    if (cleanPath.startsWith('/lien-he')) {
        updateNavActive('/lien-he/');
        return;
    }

    if (isMenuPage) {
        syncCatalogStateFromUrl();

        // Danh mục phụ kiện: /phu-kien-reve
        if (cleanPath === '/phu-kien-reve' || cleanPath === '/thuc-don/phu-kien-reve') {
            selectCategory('phu-kien-reve', false);
            updateNavActive('/phu-kien-reve/');
            return;
        }

        // Danh mục thực đơn: /thuc-don/:catSlug
        if (cleanPath.startsWith('/thuc-don/')) {
            const catSlug = cleanPath.replace('/thuc-don/', '').split('/')[0];
            if (catSlug === 'phu-kien-reve' || catSlug === 'binh-giu-nhiet') {
                selectCategory('phu-kien-reve', false);
                updateNavActive('/phu-kien-reve/');
                return;
            }
            const category = getCategoryBySlug(catSlug);
            if (category) {
                selectCategory(category.id, false);
                updateNavActive('/thuc-don/');
                return;
            }
        }

        // Toàn bộ thực đơn mặc định: /thuc-don
        if (cleanPath === '/thuc-don') {
            if (catalogFilterState.category) {
                selectCategory(catalogFilterState.category, false);
            } else if (catalogFilterState.keyword) {
                selectCategory(null, false);
            } else {
                // Mặc định: Trở về 5 khu vực nổi bật, không chọn trước danh mục nào
                catalogFilterState.category = null;
                activeCategory = null;
                catalogFilterState.keyword = "";
                const headerSearchInput = document.getElementById("headerSearchInput");
                if (headerSearchInput) headerSearchInput.value = "";
                const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
                if (mobileSearchInput) mobileSearchInput.value = "";
                selectCategory(null, false);
                if (window.location.hash) {
                    const targetHash = window.location.hash;
                    setTimeout(() => {
                        const targetEl = document.querySelector(targetHash);
                        if (targetEl) {
                            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 200);
                }
            }
            updateNavActive('/thuc-don/');
            return;
        }
    }

    // Trang chủ: / (mặc định hiện tất cả)
    if (cleanPath === '/' || cleanPath === '') {
        if (isMenuPage) {
            selectCategory(catalogFilterState.category, false);
        }
        updateNavActive('/');
    }
}


/* ==========================================================================
   Khu vực 1: FLASH SALE & ĐẾM NGƯỢC THỜI GIAN THẬT
   ========================================================================== */
function initFlashSale() {
    const container = document.getElementById("flashSaleGrid");
    if (!container) return;

    if (typeof isFlashSaleActive === 'function' && !isFlashSaleActive()) {
        const sec = document.getElementById("flashSaleSection");
        if (sec) sec.style.display = "none";
        return;
    }

    renderFlashSaleProducts();
    startFlashSaleCountdown();
}

function renderFlashSaleProducts() {
    const container = document.getElementById("flashSaleGrid");
    if (!container || typeof FLASH_SALE_CONFIG === 'undefined' || typeof PRODUCTS === 'undefined') return;

    const flashProducts = [];
    FLASH_SALE_CONFIG.items.forEach(item => {
        const prod = PRODUCTS.find(p => p.id === item.productId || String(p.id) === String(item.productId));
        if (prod) {
            flashProducts.push(prod);
        }
    });

    container.innerHTML = flashProducts.map(p => createProductCardHTML(p)).join("");
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

let flashSaleInterval = null;
function startFlashSaleCountdown() {
    if (flashSaleInterval) clearInterval(flashSaleInterval);

    function update() {
        if (typeof getFlashSaleRemainingSeconds !== 'function') return;
        const remaining = getFlashSaleRemainingSeconds();
        if (remaining <= 0) {
            clearInterval(flashSaleInterval);
            const sec = document.getElementById("flashSaleSection");
            if (sec) sec.style.display = "none";
            renderMainProducts(activeCategory);
            return;
        }

        const hours = Math.floor(remaining / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;

        const hEl = document.getElementById("timerHours");
        const mEl = document.getElementById("timerMinutes");
        const sEl = document.getElementById("timerSeconds");

        if (hEl) hEl.textContent = String(hours).padStart(2, "0");
        if (mEl) mEl.textContent = String(minutes).padStart(2, "0");
        if (sEl) sEl.textContent = String(seconds).padStart(2, "0");
    }

    update();
    flashSaleInterval = setInterval(update, 1000);
}


/* ==========================================================================
   Khu vực 5: COMBO RÊVE TIẾT KIỆM (Phân loại theo nhu cầu khách hàng)
   Không thêm đường, Năng động, Eat Clean, Tiết kiệm, Bữa sáng, Trà chiều...
   ========================================================================== */

let currentActiveComboGroup = 'featured';
let activeModalCombo = null;
let selectedModalSugar = '100%';
let selectedModalIce = '100%';

function renderComboGroupTabs() {
    const tabsContainer = document.getElementById("comboGroupsFilter");
    if (!tabsContainer) return;

    const groups = (typeof getComboGroups === 'function') ? getComboGroups() : (window.COMBO_GROUPS || []);
    const lang = (typeof getLanguage === 'function') ? getLanguage() : 'vi';

    tabsContainer.innerHTML = groups.map(g => {
        const isActive = g.id === currentActiveComboGroup ? 'active' : '';
        const name = lang === 'en' ? (g.nameEn || g.name) : g.name;
        return `
            <button type="button" class="combo-group-pill ${isActive}" data-group="${g.id}" onclick="selectComboGroup('${g.id}')">
                <span>${name}</span>
            </button>
        `;
    }).join("");
}

function selectComboGroup(groupId) {
    currentActiveComboGroup = groupId;

    // Update active class on pills
    const pills = document.querySelectorAll("#comboGroupsFilter .combo-group-pill");
    pills.forEach(p => {
        if (p.getAttribute('data-group') === groupId) {
            p.classList.add('active');
        } else {
            p.classList.remove('active');
        }
    });

    renderCombos(groupId);
}

function renderCombos(groupCode = currentActiveComboGroup) {
    const container = document.getElementById("combosGrid");
    if (!container) return;

    currentActiveComboGroup = groupCode;
    const combos = (typeof getCombosByGroup === 'function') ? getCombosByGroup(groupCode, true) : (window.COMBOS_CONFIG || []);
    const lang = (typeof getLanguage === 'function') ? getLanguage() : 'vi';

    if (!combos || combos.length === 0) {
        container.innerHTML = `
            <div class="combos-empty-state" style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; background: #fff; border-radius: 12px; border: 1px dashed #e0d5c3;">
                <p style="color: #666; font-size: 14px; margin-bottom: 12px;">Chưa có combo nào trong nhóm này.</p>
                <button type="button" class="btn-primary-sm" onclick="selectComboGroup('all')" style="padding: 6px 16px; border-radius: 20px; background: #8C292E; color: #fff; border: none; cursor: pointer;">
                    Xem tất cả combo
                </button>
            </div>
        `;
        return;
    }

    const groupNames = {
        'khong-them-duong': 'Không thêm đường',
        'nang-dong': 'Năng động',
        'eat-clean': 'Eat Clean',
        'tiet-kiem': 'Tiết kiệm',
        'bua-sang': 'Bữa sáng',
        'tra-chieu': 'Trà chiều',
        'matcha-lovers': 'Matcha Lovers',
        'doi-ban': 'Đôi bạn',
        'gia-dinh': 'Gia đình / Nhóm'
    };

    container.innerHTML = combos.map(combo => {
        const title = (lang === 'en' && combo.nameEn) ? combo.nameEn : combo.name;
        const desc = (lang === 'en' && combo.descEn) ? combo.descEn : combo.desc;
        const badgeText = (lang === 'en' && combo.badgeEn) ? combo.badgeEn : combo.badge;

        // Nhãn tag các nhóm khách hàng
        const groupTagsHtml = (combo.groups || []).filter(g => g !== 'all' && g !== 'featured').slice(0, 3).map(g => {
            const gName = groupNames[g] || g;
            return `<span class="combo-group-tag">${gName}</span>`;
        }).join('');

        const itemsHtml = (combo.items || []).map(item => {
            const sizeStr = item.size && item.size !== 'standard' ? ` (${item.size})` : '';
            return `
                <div class="combo-item-chip">
                    <img src="${item.image}" alt="${item.name}" class="combo-item-thumb">
                    <div class="combo-item-info">
                        <span class="combo-item-name">${item.name}${sizeStr}</span>
                        <span class="combo-item-price">${formatCurrency(item.regularPrice)}</span>
                    </div>
                </div>
            `;
        }).join('<div class="combo-plus-symbol">+</div>');

        return `
            <div class="combo-card" data-combo-id="${combo.id}">
                <div class="combo-card-top-row">
                    <span class="combo-badge">${badgeText || 'COMBO RÊVE'}</span>
                    <span class="combo-saving-badge">Tiết kiệm ${formatCurrency(combo.savedAmount)}</span>
                </div>

                <h3 class="combo-title">${title}</h3>
                <div class="combo-groups-tags-row">${groupTagsHtml}</div>
                <p class="combo-desc">${desc}</p>

                <div class="combo-items-row">
                    ${itemsHtml}
                </div>

                <div class="combo-card-footer">
                    <div class="combo-price-group">
                        <span class="combo-main-price">${formatCurrency(combo.comboPrice)}</span>
                        <span class="combo-original-price">${formatCurrency(combo.regularTotal)}</span>
                    </div>
                    <button type="button" class="btn-add-combo" onclick="openComboCustomizerModal('${combo.id}')" aria-label="Tùy chọn và thêm ${title} vào giỏ">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        <span>Chọn combo</span>
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

/* ==========================================================================
   POPUP TÙY CHỌN CẤU HÌNH COMBO TRƯỚC KHI THÊM VÀO GIỎ
   Hỗ trợ chọn mức đường (0% mặc định cho nhóm Không thêm đường) & đá
   ========================================================================== */

function openComboCustomizerModal(comboId) {
    const list = (typeof getStoredCombos === 'function') ? getStoredCombos() : (window.COMBOS_CONFIG || []);
    const combo = list.find(c => c.id === comboId || c.code === comboId);
    if (!combo) return;

    activeModalCombo = combo;

    const modal = document.getElementById("comboCustomizerModal");
    if (!modal) {
        // Fallback: nếu không có modal trên trang, thêm trực tiếp
        if (typeof addComboToCart === 'function') addComboToCart(comboId);
        return;
    }

    const isNoSugar = Array.isArray(combo.groups) && combo.groups.includes('khong-them-duong');

    document.getElementById("comboModalTitle").textContent = combo.name;
    document.getElementById("comboModalDesc").textContent = combo.desc;
    document.getElementById("comboModalBadge").textContent = combo.badge || 'COMBO RÊVE';
    document.getElementById("comboModalImg1").src = combo.image;
    document.getElementById("comboModalImg2").src = combo.subImage || (combo.items[1]?.image || combo.image);

    document.getElementById("comboModalSalePrice").textContent = formatCurrency(combo.comboPrice);
    document.getElementById("comboModalRegularPrice").textContent = formatCurrency(combo.regularTotal);
    document.getElementById("comboModalSavingsBadge").textContent = `Tiết kiệm ${formatCurrency(combo.savedAmount)}`;

    // Món thành phần
    const summaryEl = document.getElementById("comboModalItemsSummary");
    if (summaryEl) {
        summaryEl.innerHTML = combo.items.map(i => {
            const sizeStr = i.size && i.size !== 'standard' ? ` (Size ${i.size})` : '';
            return `
                <div class="combo-modal-item-chip">
                    <img src="${i.image}" alt="${i.name}">
                    <div>
                        <strong>${i.name}${sizeStr}</strong>
                        <span>${formatCurrency(i.regularPrice)}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Thiết lập mặc định đường: 0% nếu nhóm Không thêm đường, ngược lại 100%
    const sugarNote = document.getElementById("comboSugarNote");
    if (isNoSugar) {
        selectedModalSugar = "0%";
        if (sugarNote) sugarNote.textContent = "(Đã chọn 0% đường - Phù hợp lối sống lành mạnh)";
    } else {
        selectedModalSugar = "100%";
        if (sugarNote) sugarNote.textContent = "";
    }

    // Cập nhật active class nút đường
    document.querySelectorAll("#comboSugarOptions .combo-pill-opt").forEach(btn => {
        const sugar = btn.getAttribute("data-sugar");
        if (sugar === selectedModalSugar) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });

    // Mặc định đá 100%
    selectedModalIce = "100%";
    document.querySelectorAll("#comboIceOptions .combo-pill-opt").forEach(btn => {
        const ice = btn.getAttribute("data-ice");
        if (ice === selectedModalIce) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });

    modal.style.display = "flex";
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeComboCustomizerModal() {
    const modal = document.getElementById("comboCustomizerModal");
    if (modal) {
        modal.style.display = "none";
        modal.classList.remove("active");
    }
    document.body.style.overflow = "";
    activeModalCombo = null;
}

function selectComboSugar(btn, sugar) {
    selectedModalSugar = sugar;
    document.querySelectorAll("#comboSugarOptions .combo-pill-opt").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
}

function selectComboIce(btn, ice) {
    selectedModalIce = ice;
    document.querySelectorAll("#comboIceOptions .combo-pill-opt").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
}

function confirmAddComboFromModal() {
    if (!activeModalCombo) return;
    if (typeof addComboToCart === 'function') {
        addComboToCart(activeModalCombo.id, {
            sugar: selectedModalSugar,
            ice: selectedModalIce
        });
    }
    closeComboCustomizerModal();
}

/* ==========================================================================
   Language Switcher Component (Việt - Anh)
   ========================================================================== */
function initLanguageSwitcher() {
    // Website Rêve Café & Tea thống nhất cố định 100% tiếng Việt
    if (typeof ReveI18n !== 'undefined' && typeof ReveI18n.applyTranslations === 'function') {
        ReveI18n.applyTranslations('vi');
    }
}
