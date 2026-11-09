/**
 * Main script for Reve Website
 * Handles slider, categories, uniform cards, clean popup with 1-row toppings, and Starbucks-style friendly URL routing
 */

let currentSlide = 0;
let slideInterval = null;
let currentModalProduct = null;
let activeCategory = null; // Trang chủ mặc định KHÔNG chọn trước danh mục nào
let editingCartItemId = null; // Quản lý trạng thái chỉnh sửa sản phẩm trong giỏ
let editOriginWasDrawer = false; // Theo dõi nguồn mở chỉnh sửa để mở lại drawer nếu cần
let modalToppingPortions = {};

// Catalog filter state: unified across all categories with Sort dropdown
const catalogFilterState = {
    category: null,      // null or 'ca-phe', 'tra', 'banh-ngot', 'phu-kien-reve', etc.
    sortBy: "default",   // 'default' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'newest'
    keyword: ""          // text keyword (only when searching)
};

document.addEventListener("DOMContentLoaded", () => {
    initBannerSlider();
    renderSidebarCategories();
    renderBestsellers();
    renderNewArrivals();

    initCatalogFilterBar();
    syncCatalogStateFromUrl();
    renderMainProducts(catalogFilterState.category);

    initSearch();
    initAnimatedSearchPlaceholder();

    initQuickViewModal();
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
        dots.forEach(dot => dot.classList.remove("active"));

        currentSlide = (index + slides.length) % slides.length;
        slides[currentSlide].classList.add("active");
        if (dots[currentSlide]) dots[currentSlide].classList.add("active");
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
    });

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

    sidebarList.innerHTML = CATEGORIES.map(cat => {
        const isActive = activeCategory === cat.id;
        const iconSVG = LUCIDE_ICONS[cat.icon] || `<i data-lucide="${cat.icon || 'coffee'}"></i>`;

        return `
            <li class="category-item ${isActive ? 'active' : ''}" data-category="${cat.id}">
                <button type="button" class="category-btn" onclick="navigateToCategory('${cat.id}')">
                    <span class="category-icon">${iconSVG}</span>
                    <span class="category-title">${cat.name}</span>
                    <span class="category-count">${cat.count}</span>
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

    // Reset search keyword on category switch so no products are hidden
    catalogFilterState.keyword = "";

    const headerSearchInput = document.getElementById("headerSearchInput");
    if (headerSearchInput) {
        headerSearchInput.value = "";
    }
    const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
    if (mobileSearchInput) {
        mobileSearchInput.value = "";
    }

    renderSidebarCategories();
    renderMainProducts(catId);

    if (scroll && catId !== null) {
        const targetSection = document.getElementById("mainMenuSection");
        if (targetSection) {
            const headerEl = document.querySelector(".main-header");
            const headerHeight = headerEl ? headerEl.offsetHeight : 80;
            const offset = headerHeight + 28;
            const bodyRect = document.body.getBoundingClientRect().top;
            const elementRect = targetSection.getBoundingClientRect().top;
            const elementPosition = elementRect - bodyRect;
            const offsetPosition = elementPosition - offset;

            window.scrollTo({
                top: offsetPosition,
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
    return `
        <article class="product-card" data-id="${product.id}" data-category="${product.category}">
            <div class="card-image-box" onclick="navigateToProduct('${product.slug}')" style="cursor: pointer;">
                <img src="${product.image}" alt="${product.name}" class="card-img" loading="lazy">
            </div>

            <div class="card-body">
                <span class="card-category-tag">${PRODUCT_CARD_LABEL}</span>
                <h3 class="card-title" title="${product.name}" onclick="navigateToProduct('${product.slug}')">${product.name}</h3>

                <div class="card-footer">
                    <span class="card-price">${formatCurrency(product.price)}</span>

                    <button type="button" class="card-add-circle-btn" onclick="navigateToProduct('${product.slug}', event)" title="Tùy chỉnh và thêm vào giỏ" aria-label="Tùy chỉnh ${product.name}">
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

function renderMainProducts(category) {
    if (category !== undefined) {
        catalogFilterState.category = category;
        activeCategory = category;
    }

    const container = document.getElementById("mainProductGrid");
    if (!container) return;

    // Filter and sort products using data layer filterAndSortProducts
    const filteredProducts = typeof filterAndSortProducts === 'function'
        ? filterAndSortProducts({
            category: catalogFilterState.category,
            keyword: catalogFilterState.keyword,
            sortBy: catalogFilterState.sortBy
        })
        : (catalogFilterState.category ? getProductsByCategory(catalogFilterState.category) : PRODUCTS);

    // Update section title & count badge
    updateCatalogTitleAndBadge(filteredProducts.length);

    // Sync Sort Select value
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
                <button type="button" class="btn-clear-empty-filter" onclick="resetCatalogFilters()">Xem lại danh mục</button>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredProducts.map(p => createProductCardHTML(p)).join("");
}

function updateCatalogTitleAndBadge(count) {
    const sectionTitle = document.getElementById("mainSectionTitle");
    if (!sectionTitle) return;

    const sectionSubhead = document.getElementById("mainSectionSubhead") || document.querySelector("#mainMenuSection .section-subhead");
    if (sectionSubhead) {
        const noSubheadCategories = ["phu-kien-reve", "ca-phe-dong-goi", "bot-matcha"];
        if (noSubheadCategories.includes(catalogFilterState.category)) {
            sectionSubhead.style.display = "none";
        } else {
            sectionSubhead.style.display = "";
            sectionSubhead.textContent = "Thực Đơn Đầy Đủ";
        }
    }

    const foundMain = CATEGORIES.find(c => c.id === catalogFilterState.category);
    let titleText = foundMain ? foundMain.name : "Thực Đơn Đầy Đủ";

    if (catalogFilterState.keyword && catalogFilterState.keyword.trim()) {
        titleText = `Kết quả tìm kiếm cho "${catalogFilterState.keyword.trim()}"`;
    }

    sectionTitle.innerHTML = `${titleText} <span class="catalog-product-count" id="productCountBadge">(${count} sản phẩm)</span>`;
}

/* ==========================================================================
   Quick View Modal with 1-Row Topping Steppers & Simple M/L Sizes
   ========================================================================== */
function getSelectedModalVariant() {
    if (!currentModalProduct || !currentModalProduct.variants || !currentModalProduct.variants.length) {
        return null;
    }
    const variants = currentModalProduct.variants;

    // Check color selection
    if (currentModalProduct.hasColor) {
        const checkedColor = document.querySelector('input[name="modal_color"]:checked');
        if (checkedColor) {
            const found = variants.find(v => v.color === checkedColor.value || v.id === checkedColor.dataset.variantId || v.id === checkedColor.value);
            if (found) return found;
        }
    }

    // Check capacity selection
    const checkedCap = document.querySelector('input[name="modal_capacity"]:checked');
    if (checkedCap) {
        const found = variants.find(v => v.capacity === checkedCap.value || v.id === checkedCap.dataset.variantId || v.id === checkedCap.value);
        if (found) return found;
    }

    return variants[0];
}

function getModalMaxQty() {
    if (currentModalProduct && currentModalProduct.variants && currentModalProduct.variants.length > 0) {
        const v = getSelectedModalVariant();
        if (v && typeof v.stock === 'number' && v.stock > 0) {
            return v.stock;
        }
    }
    if (currentModalProduct && typeof currentModalProduct.stock === 'number' && currentModalProduct.stock > 0) {
        return Math.min(20, currentModalProduct.stock);
    }
    return 20;
}

function updateModalQtyControls(qty) {
    const maxQty = getModalMaxQty();
    const decBtn = document.getElementById("modalQtyDecrease");
    const incBtn = document.getElementById("modalQtyIncrease");
    if (decBtn) decBtn.disabled = (qty <= 1);
    if (incBtn) incBtn.disabled = (qty >= maxQty);
}

function changeModalProductQty(delta) {
    const qtyInput = document.getElementById("modalQtyInput");
    if (!qtyInput) return;
    const maxQty = getModalMaxQty();
    let current = parseInt(qtyInput.value) || 1;
    let next = current + delta;
    if (next < 1) {
        showToast("Số lượng sản phẩm tối thiểu là 1", "info");
        next = 1;
    } else if (next > maxQty) {
        showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
        next = maxQty;
    }
    qtyInput.value = next;
    updateModalQtyControls(next);
    recalculateModalPrice();
}

function handleModalQtyInput(input) {
    if (!input) return;
    input.value = input.value.replace(/[^0-9]/g, '');
    const maxQty = getModalMaxQty();
    const raw = parseInt(input.value);
    if (!isNaN(raw) && raw >= 1) {
        const clamped = Math.min(maxQty, Math.max(1, raw));
        updateModalQtyControls(clamped);
        recalculateModalPrice();
    }
}

function handleModalQtyBlur(input) {
    if (!input) return;
    const maxQty = getModalMaxQty();
    let val = parseInt(input.value);
    if (isNaN(val) || val < 1) {
        if (input.value !== "" && val < 1) {
            showToast("Số lượng sản phẩm tối thiểu là 1", "info");
        }
        val = 1;
    } else if (val > maxQty) {
        showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
        val = maxQty;
    }
    input.value = val;
    updateModalQtyControls(val);
    recalculateModalPrice();
}

function initQuickViewModal() {
    const modal = document.getElementById("quickViewModal");
    const overlay = document.getElementById("quickViewOverlay");
    const closeBtn = document.getElementById("closeQuickViewBtn");

    if (closeBtn) closeBtn.addEventListener("click", () => closeQuickView(true));
    if (overlay) overlay.addEventListener("click", () => closeQuickView(true));

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const modal = document.getElementById("quickViewModal");
            if (modal && modal.classList.contains("active")) {
                closeQuickView(true);
            }
        }
    });

    // Quantity buttons inside modal
    const decBtn = document.getElementById("modalQtyDecrease");
    const incBtn = document.getElementById("modalQtyIncrease");
    const qtyInput = document.getElementById("modalQtyInput");

    if (decBtn) {
        decBtn.onclick = () => changeModalProductQty(-1);
    }
    if (incBtn) {
        incBtn.onclick = () => changeModalProductQty(1);
    }
    if (qtyInput) {
        qtyInput.oninput = () => handleModalQtyInput(qtyInput);
        qtyInput.onblur = () => handleModalQtyBlur(qtyInput);
        qtyInput.onkeydown = (e) => {
            if (e.key === "Enter") qtyInput.blur();
        };
    }

    // Modal submit Add to Cart button
    const submitBtn = document.getElementById("modalAddToCartBtn");
    if (submitBtn) {
        submitBtn.addEventListener("click", handleModalAddToCart);
    }
}

function openEditCartItem(cartItemId) {
    const cart = getCart();
    const item = cart.find(i => i.id === cartItemId);
    if (!item) return;

    const product = getProductById(item.productId);
    if (!product) return;

    const drawer = document.getElementById("miniCartDrawer");
    editOriginWasDrawer = Boolean(drawer && drawer.classList.contains("active"));
    if (editOriginWasDrawer) {
        closeMiniCart();
    }

    openQuickView(product.id, false, item);
}

/* ==========================================================================
   Quick View Helpers: Description Formatting, Short Teaser & Context Notes
   ========================================================================== */
function getProductShortDescription(desc) {
    if (!desc) return '';
    const lines = desc.split('\n').map(l => l.trim()).filter(Boolean);
    for (let line of lines) {
        if (line.includes(' – ') || line.includes(' - ') || line === 'Thông Tin Bao Bì' || line === 'Dấu Ấn Sản Phẩm' || line.includes(':')) {
            continue;
        }
        return line;
    }
    return lines[0] || '';
}

function formatProductDescriptionHTML(desc) {
    if (!desc) return '';
    const lines = desc.split('\n').map(l => l.trim());
    let html = '';
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) {
            if (inList) { html += '</ul>'; inList = false; }
            continue;
        }

        const isMainTitle = (i === 0 && (line.includes(' – ') || line.includes(' - ')));
        const isSectionHead = line === 'Thông Tin Bao Bì' || line === 'Dấu Ấn Sản Phẩm' || line === 'Thông Tin Bao Bì:' || line === 'Dấu Ấn Sản Phẩm:' || line === 'Hướng Dẫn Sử Dụng:' || line === 'Thông Tin Sản Phẩm:';
        const isBullet = line.startsWith('- ') || line.startsWith('• ');
        const isSpecRow = line.includes(':') && !isSectionHead && line.length < 85 && !line.startsWith('Có những') && !line.startsWith('Sự hòa quyện') && !line.startsWith('Được phát triển') && !line.startsWith('Nổi bật với');

        if (isBullet) {
            if (!inList) { html += '<ul class="desc-bullet-list">'; inList = true; }
            html += '<li>' + escapeHTML(line.replace(/^[-•]\s*/, '')) + '</li>';
        } else {
            if (inList) { html += '</ul>'; inList = false; }
            if (isMainTitle) {
                html += '<h5 class="desc-title-line">' + escapeHTML(line) + '</h5>';
            } else if (isSectionHead) {
                html += '<h6 class="desc-section-head">' + escapeHTML(line.replace(':', '')) + '</h6>';
            } else if (isSpecRow) {
                const parts = line.split(':');
                const k = parts[0].trim();
                const v = parts.slice(1).join(':').trim();
                html += '<div class="desc-spec-item"><span class="desc-spec-label">' + escapeHTML(k) + ':</span> <span class="desc-spec-value">' + escapeHTML(v) + '</span></div>';
            } else {
                html += '<p class="desc-paragraph">' + escapeHTML(line) + '</p>';
            }
        }
    }
    if (inList) { html += '</ul>'; }
    return html;
}

function getNoteConfigByProduct(product) {
    if (!product) {
        return {
            title: 'GHI CHÚ CHO QUÁN',
            placeholder: 'Ví dụ: Ít đường, ít đá, đóng gói mang đi...'
        };
    }
    const cat = product.category;
    if (cat === 'ca-phe' || cat === 'tra') {
        return {
            title: 'GHI CHÚ CHO QUÁN',
            placeholder: 'Ví dụ: Ít đường, ít đá, đóng gói mang đi...'
        };
    } else if (cat === 'banh-ngot') {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
            placeholder: 'Ví dụ: Đóng gói riêng từng phần giúp mình...'
        };
    } else if (cat === 'phu-kien-reve') {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
            placeholder: 'Ví dụ: Đóng gói làm quà, kiểm tra sản phẩm giúp mình...'
        };
    } else if (cat === 'ca-phe-dong-goi') {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
            placeholder: 'Ví dụ: Đóng gói kỹ, tránh làm rách bao bì...'
        };
    } else if (cat === 'bot-matcha') {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
            placeholder: 'Ví dụ: Bọc chống sốc, tránh móp hộp giúp mình...'
        };
    }
    return {
        title: 'GHI CHÚ CHO CỬA HÀNG',
        placeholder: 'Ghi chú thêm cho đơn hàng...'
    };
}

function openQuickView(productIdentifier, pushState = true, cartItemToEdit = null) {
    const product = typeof productIdentifier === "number" || !isNaN(Number(productIdentifier))
        ? getProductById(productIdentifier)
        : getProductBySlug(productIdentifier);

    if (!product) return;

    currentModalProduct = product;
    editingCartItemId = cartItemToEdit ? cartItemToEdit.id : null;

    // Update submit button text
    const addBtnText = document.getElementById("modalAddBtnText");
    if (addBtnText) {
        addBtnText.textContent = cartItemToEdit ? "Cập nhật giỏ hàng" : "Thêm vào giỏ hàng";
    }

    // 1. Left Preview: Image, Name, Description, and Badges
    const imgEl = document.getElementById("modalProductImg");
    if (imgEl) {
        imgEl.src = product.image;
        imgEl.alt = product.name;
    }
    const nameEl = document.getElementById("modalProductName");
    if (nameEl) {
        nameEl.textContent = product.name;
    }

    // Options configuration
    const config = typeof getProductOptionsConfig === "function"
        ? getProductOptionsConfig(product)
        : { isDrink: true, hasSize: true, hasSugar: true, hasIce: true, hasTopping: true };

    const descEl = document.getElementById("modalProductDesc");
    const metaBadgeEl = document.getElementById("modalProductMetaBadge");

    // 1a. Left Preview: Short Teaser only (max 2-3 lines) to prevent any overflow
    if (descEl) {
        const shortText = getProductShortDescription(product.description);
        if (shortText) {
            descEl.textContent = shortText;
            descEl.style.display = "block";
        } else {
            descEl.textContent = "";
            descEl.style.display = "none";
        }
    }

    // 1b. Left Preview: Collection Tag only (no spec badge under product name)
    if (metaBadgeEl) {
        const metaParts = [];
        if (config.isAccessory && product.collectionName) {
            metaParts.push(`<span class="accessory-collection-tag" style="display:inline-flex; align-items:center; gap:4px; font-size:11.5px; font-weight:700; color:var(--color-primary); background:var(--color-primary-light); padding:2px 8px; border-radius:var(--radius-full);"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ${escapeHTML(product.collectionName)}</span>`);
        }
        metaBadgeEl.innerHTML = metaParts.join(" ");
        metaBadgeEl.style.display = metaParts.length > 0 ? "block" : "none";
    }

    // Reset controls
    const qtyInput = document.getElementById("modalQtyInput");
    const initialQty = cartItemToEdit ? (cartItemToEdit.quantity || 1) : 1;
    if (qtyInput) qtyInput.value = initialQty;
    updateModalQtyControls(initialQty);

    // Note title & contextual placeholder setup based on product category
    const noteConfig = getNoteConfigByProduct(product);
    const noteTitleEl = document.getElementById("modalNoteTitle");
    if (noteTitleEl) noteTitleEl.textContent = noteConfig.title;
    const noteInput = document.getElementById("modalNote");
    if (noteInput) {
        noteInput.placeholder = noteConfig.placeholder;
        noteInput.value = cartItemToEdit ? (cartItemToEdit.note || "") : "";
    }

    // Section containers
    const capacitySection = document.getElementById("modalSectionCapacity");
    const colorSection = document.getElementById("modalSectionColor");
    const tempSection = document.getElementById("modalSectionTemp");
    const sizeSection = document.getElementById("modalSectionSize");
    const sugarSection = document.getElementById("modalSectionSugar");
    const iceSection = document.getElementById("modalSectionIce");
    const toppingSection = document.getElementById("modalSectionTopping");

    if (config.isAccessory) {
        // Accessories do NOT have size, sugar, ice, temp, or toppings
        if (tempSection) tempSection.style.display = "none";
        if (sizeSection) sizeSection.style.display = "none";
        if (sugarSection) sugarSection.style.display = "none";
        if (iceSection) iceSection.style.display = "none";
        if (toppingSection) toppingSection.style.display = "none";

        // Capacity: ALWAYS render if product has variants (even with 1 variant)
        const capacityContainer = document.getElementById("modalCapacityOptions");
        if (capacitySection && capacityContainer) {
            const capTitle = capacitySection.querySelector('.option-group-title span');
            if (capTitle) capTitle.textContent = product.subCategory === 'tui-tote' ? "KÍCH THƯỚC" : "DUNG TÍCH";

            if (product.variants && product.variants.length > 0) {
                const selectedCapacity = cartItemToEdit ? cartItemToEdit.capacity : product.variants[0].capacity;
                capacityContainer.innerHTML = product.variants.map((v, idx) => {
                    const isChecked = v.capacity === selectedCapacity || (idx === 0 && !selectedCapacity);
                    return `
                        <label class="modal-spec-pill" for="modalCap_${v.id}">
                            <input type="radio" id="modalCap_${v.id}" name="modal_capacity" value="${v.capacity}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${v.stock}" ${isChecked ? "checked" : ""}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.capacity)}</span>
                                <span class="spec-sep">·</span>
                                <span class="spec-price">${formatCurrency(v.price)}</span>
                            </span>
                        </label>
                    `;
                }).join("");

                capacityContainer.querySelectorAll('input[name="modal_capacity"]').forEach(r => {
                    r.addEventListener("change", () => {
                        updateModalQtyControls(parseInt(document.getElementById("modalQtyInput")?.value) || 1);
                        recalculateModalPrice();
                    });
                });
                capacitySection.style.display = "block";
            } else {
                capacityContainer.innerHTML = "";
                capacitySection.style.display = "none";
            }
        }

        // Color: ONLY render if product.hasColor (e.g. Tote)
        const colorContainer = document.getElementById("modalColorOptions");
        if (colorSection && colorContainer) {
            if (config.hasColor && product.variants && product.variants.length > 0) {
                const selectedColor = cartItemToEdit ? cartItemToEdit.color : product.variants[0].color;
                colorContainer.innerHTML = product.variants.map((v, idx) => {
                    const isChecked = v.color === selectedColor || (idx === 0 && !selectedColor);
                    return `
                        <label class="modal-spec-pill" for="modalColor_${v.id}">
                            <input type="radio" id="modalColor_${v.id}" name="modal_color" value="${v.color}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${v.stock}" ${isChecked ? "checked" : ""}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.color)}</span>
                                <span class="spec-sep">·</span>
                                <span class="spec-price">${formatCurrency(v.price)}</span>
                            </span>
                        </label>
                    `;
                }).join("");

                colorContainer.querySelectorAll('input[name="modal_color"]').forEach(r => {
                    r.addEventListener("change", () => {
                        updateModalQtyControls(parseInt(document.getElementById("modalQtyInput")?.value) || 1);
                        recalculateModalPrice();
                    });
                });
                colorSection.style.display = "block";
            } else {
                colorContainer.innerHTML = "";
                colorSection.style.display = "none";
            }
        }
    } else if (config.isPackaged) {
        // Packaged products do NOT have size, sugar, ice, temp, toppings, or color
        if (tempSection) tempSection.style.display = "none";
        if (sizeSection) sizeSection.style.display = "none";
        if (sugarSection) sugarSection.style.display = "none";
        if (iceSection) iceSection.style.display = "none";
        if (toppingSection) toppingSection.style.display = "none";
        if (colorSection) colorSection.style.display = "none";

        // Capacity: ALWAYS render if product has variants (even with 1 variant)
        const capacityContainer = document.getElementById("modalCapacityOptions");
        if (capacitySection && capacityContainer) {
            const capTitle = capacitySection.querySelector('.option-group-title span');
            if (capTitle) capTitle.textContent = "QUY CÁCH";

            if (product.variants && product.variants.length > 0) {
                const selectedCapacity = cartItemToEdit ? cartItemToEdit.capacity : product.variants[0].capacity;
                capacityContainer.innerHTML = product.variants.map((v, idx) => {
                    const isChecked = v.capacity === selectedCapacity || (idx === 0 && !selectedCapacity);
                    return `
                        <label class="modal-spec-pill" for="modalCap_${v.id}">
                            <input type="radio" id="modalCap_${v.id}" name="modal_capacity" value="${v.capacity}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${v.stock}" ${isChecked ? "checked" : ""}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.capacity)}</span>
                                <span class="spec-sep">·</span>
                                <span class="spec-price">${formatCurrency(v.price)}</span>
                            </span>
                        </label>
                    `;
                }).join("");

                capacityContainer.querySelectorAll('input[name="modal_capacity"]').forEach(r => {
                    r.addEventListener("change", () => {
                        updateModalQtyControls(parseInt(document.getElementById("modalQtyInput")?.value) || 1);
                        recalculateModalPrice();
                    });
                });
                capacitySection.style.display = "block";
            } else {
                capacityContainer.innerHTML = "";
                capacitySection.style.display = "none";
            }
        }
    } else {
        if (capacitySection) capacitySection.style.display = "none";
        if (colorSection) colorSection.style.display = "none";
        if (sizeSection) sizeSection.style.display = config.hasSize ? "block" : "none";
        if (sugarSection) sugarSection.style.display = config.hasSugar ? "block" : "none";
        if (iceSection) iceSection.style.display = config.hasIce ? "block" : "none";
        if (toppingSection) toppingSection.style.display = config.hasTopping ? "block" : "none";

        // 2b. Render Temperature (Nóng / Đá) if product has both
        if (tempSection) {
            if (product.hasHotAndIce) {
                const tempContainer = document.getElementById("modalTempOptions");
                const selectedTemp = cartItemToEdit ? (cartItemToEdit.temp || "Đá") : "Đá";
                if (tempContainer) {
                    tempContainer.innerHTML = `
                        <label class="modal-pill-radio" for="modalTemp_da">
                            <input type="radio" id="modalTemp_da" name="modal_temp" value="Đá" ${selectedTemp === "Đá" ? "checked" : ""}>
                            <span>Đá</span>
                        </label>
                        <label class="modal-pill-radio" for="modalTemp_nong">
                            <input type="radio" id="modalTemp_nong" name="modal_temp" value="Nóng" ${selectedTemp === "Nóng" ? "checked" : ""}>
                            <span>Nóng</span>
                        </label>
                    `;
                    tempContainer.querySelectorAll('input[name="modal_temp"]').forEach(r => {
                        r.addEventListener("change", (e) => {
                            const isHot = e.target.value === "Nóng";
                            const modalImg = document.getElementById("modalProductImg");
                            if (modalImg) {
                                modalImg.src = isHot ? (product.imageHot || product.image) : (product.imageIce || product.image);
                            }
                            if (iceSection) {
                                iceSection.style.display = isHot ? "none" : (config.hasIce ? "block" : "none");
                            }
                            recalculateModalPrice();
                        });
                    });
                }
                tempSection.style.display = "block";
                const modalImg = document.getElementById("modalProductImg");
                if (modalImg) {
                    modalImg.src = selectedTemp === "Nóng" ? (product.imageHot || product.image) : (product.imageIce || product.image);
                }
                if (selectedTemp === "Nóng" && iceSection) {
                    iceSection.style.display = "none";
                }
            } else {
                tempSection.style.display = "none";
            }
        }

        // 3. Render Sizes: S, M, L or M, L based on product.sizes
        const sizeContainer = document.getElementById("modalSizeOptions");
        if (sizeContainer) {
            if (config.hasSize) {
                const availableSizes = (product.sizes && product.sizes.length > 0)
                    ? product.sizes
                    : [{ id: "M", name: "M", price: product.price }];

                let selectedSizeId = availableSizes[0].id;
                if (cartItemToEdit && cartItemToEdit.size) {
                    if (availableSizes.some(s => s.id === cartItemToEdit.size)) {
                        selectedSizeId = cartItemToEdit.size;
                    }
                } else if (availableSizes.some(s => s.id === "M")) {
                    selectedSizeId = "M";
                }

                sizeContainer.innerHTML = availableSizes.map((size) => {
                    const isChecked = size.id === selectedSizeId;
                    return `
                        <label class="modal-radio-card modal-size-btn-card" for="modalSize_${size.id}">
                            <input type="radio" id="modalSize_${size.id}" name="modal_size" value="${size.id}" data-price="${size.price}" ${isChecked ? "checked" : ""}>
                            <span class="radio-card-content size-simple-content">
                                <strong>${size.name || size.id}</strong>
                            </span>
                        </label>
                    `;
                }).join("");

                sizeContainer.querySelectorAll('input[name="modal_size"]').forEach(r => {
                    r.addEventListener("change", recalculateModalPrice);
                });
                sizeSection.style.display = "block";
            } else {
                sizeContainer.innerHTML = "";
                sizeSection.style.display = "none";
            }
        }

        // 4. Render Sugar (Default: 100%)
        const sugarContainer = document.getElementById("modalSugarOptions");
        if (sugarContainer) {
            if (config.hasSugar) {
                const selectedSugar = cartItemToEdit ? cartItemToEdit.sugar : "100%";
                sugarContainer.innerHTML = SWEETNESS_LEVELS.map((sugar, idx) => {
                    const isChecked = sugar === selectedSugar;
                    return `
                        <label class="modal-pill-radio" for="modalSugar_${idx}">
                            <input type="radio" id="modalSugar_${idx}" name="modal_sugar" value="${sugar}" ${isChecked ? "checked" : ""}>
                            <span>${sugar}</span>
                        </label>
                    `;
                }).join("");

                sugarContainer.querySelectorAll('input[name="modal_sugar"]').forEach(r => {
                    r.addEventListener("change", recalculateModalPrice);
                });
                sugarSection.style.display = "block";
            } else {
                sugarContainer.innerHTML = "";
                sugarSection.style.display = "none";
            }
        }

        // 5. Render Ice (Default: 100% - Hidden if product is Hot)
        const iceContainer = document.getElementById("modalIceOptions");
        if (iceContainer) {
            const shouldShowIce = config.hasIce && !product.isHot;
            if (shouldShowIce) {
                const selectedIce = cartItemToEdit ? cartItemToEdit.ice : "100%";
                iceContainer.innerHTML = ICE_LEVELS.map((ice, idx) => {
                    const isChecked = ice === selectedIce;
                    return `
                        <label class="modal-pill-radio" for="modalIce_${idx}">
                            <input type="radio" id="modalIce_${idx}" name="modal_ice" value="${ice}" ${isChecked ? "checked" : ""}>
                            <span>${ice}</span>
                        </label>
                    `;
                }).join("");

                iceContainer.querySelectorAll('input[name="modal_ice"]').forEach(r => {
                    r.addEventListener("change", recalculateModalPrice);
                });
                iceSection.style.display = "block";
            } else {
                iceContainer.innerHTML = "";
                iceSection.style.display = "none";
            }
        }

        // 6. Render Toppings: Only show allowed toppings for this specific drink
        const toppingContainer = document.getElementById("modalToppingOptions");
        if (toppingContainer) {
            modalToppingPortions = {};
            const allowedIds = Array.isArray(product.allowedToppings) ? product.allowedToppings : [];
            const toppingsToRender = COMMON_TOPPINGS.filter(t => allowedIds.includes(t.id));

            if (config.hasTopping && toppingsToRender.length > 0) {
                toppingsToRender.forEach(topping => {
                    let initialPortions = 0;
                    if (cartItemToEdit && cartItemToEdit.toppings) {
                        const foundT = cartItemToEdit.toppings.find(t => t.id === topping.id);
                        if (foundT) initialPortions = foundT.portions || 1;
                    }
                    modalToppingPortions[topping.id] = initialPortions;
                });

                toppingContainer.innerHTML = toppingsToRender.map(topping => {
                    const portions = modalToppingPortions[topping.id] || 0;
                    return `
                        <div class="topping-row-card ${portions > 0 ? 'has-portions' : ''}" id="toppingCard_${topping.id}">
                            <div class="topping-row-info">
                                ${topping.image ? `<img src="${topping.image}" alt="${topping.name}" class="topping-thumb-img" onerror="this.style.display='none'">` : ''}
                                <span class="topping-row-name">${topping.name}</span>
                            </div>
                            <div class="topping-row-right">
                                <span class="topping-row-price">+${formatCurrency(topping.price)}</span>
                                <div class="topping-portion-ctrl qty-stepper-compact">
                                    <button type="button" class="btn-portion-step btn-step" id="toppingDec_${topping.id}" onclick="changeToppingPortion('${topping.id}', -1)" ${portions <= 0 ? 'disabled' : ''} aria-label="Giảm một phần ${topping.name}">−</button>
                                    <input type="text" inputmode="numeric" class="qty-input topping-portion-input" id="portionInput_${topping.id}" value="${portions}" data-topping-id="${topping.id}" onfocus="this.select()" oninput="handleToppingPortionInput(this, '${topping.id}')" onblur="handleToppingPortionBlur(this, '${topping.id}')" onkeydown="if(event.key==='Enter')this.blur()" aria-label="Số phần ${topping.name}">
                                    <button type="button" class="btn-portion-step btn-step" id="toppingInc_${topping.id}" onclick="changeToppingPortion('${topping.id}', 1)" ${portions >= 10 ? 'disabled' : ''} aria-label="Tăng một phần ${topping.name}">+</button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join("");
                toppingSection.style.display = "block";
            } else {
                toppingContainer.innerHTML = "";
                toppingSection.style.display = "none";
            }
        }
    }

    // Render Detailed Product Description in Right Column
    const fullDescSection = document.getElementById("modalSectionDescription");
    const fullDescEl = document.getElementById("modalProductFullDesc");
    if (fullDescSection && fullDescEl) {
        if (product.description && product.description.trim()) {
            fullDescEl.innerHTML = formatProductDescriptionHTML(product.description);
            fullDescSection.style.display = "block";
        } else {
            fullDescEl.innerHTML = "";
            fullDescSection.style.display = "none";
        }
    }

    // Recalculate price
    recalculateModalPrice();

    // Show modal
    const modal = document.getElementById("quickViewModal");
    const overlay = document.getElementById("quickViewOverlay");
    if (modal && overlay) {
        modal.classList.add("active");
        overlay.classList.add("active");
        document.body.classList.add("overflow-hidden");
    }

    // Update URL if requested
    if (pushState && product.slug) {
        const productUrl = `/san-pham/${product.slug}/`;
        if (window.location.pathname !== productUrl) {
            window.history.pushState({ url: productUrl }, '', productUrl);
        }
    }
}

const MAX_TOPPING_PORTIONS = 10;

function updateToppingPortionUI(toppingId, portions) {
    const cardEl = document.getElementById(`toppingCard_${toppingId}`);
    if (cardEl) {
        if (portions > 0) {
            cardEl.classList.add("has-portions");
        } else {
            cardEl.classList.remove("has-portions");
        }
    }
    const decBtn = document.getElementById(`toppingDec_${toppingId}`);
    const incBtn = document.getElementById(`toppingInc_${toppingId}`);
    if (decBtn) decBtn.disabled = (portions <= 0);
    if (incBtn) incBtn.disabled = (portions >= MAX_TOPPING_PORTIONS);
}

function changeToppingPortion(toppingId, delta) {
    const current = modalToppingPortions[toppingId] || 0;
    const next = current + delta;
    if (next < 0) {
        modalToppingPortions[toppingId] = 0;
    } else if (next > MAX_TOPPING_PORTIONS) {
        showToast("Tối đa 10 phần cho mỗi loại topping", "info");
        modalToppingPortions[toppingId] = MAX_TOPPING_PORTIONS;
    } else {
        modalToppingPortions[toppingId] = next;
    }

    const val = modalToppingPortions[toppingId];
    const inputEl = document.getElementById(`portionInput_${toppingId}`);
    if (inputEl) inputEl.value = val;

    updateToppingPortionUI(toppingId, val);
    recalculateModalPrice();
}

function handleToppingPortionInput(input, toppingId) {
    if (!input) return;
    input.value = input.value.replace(/[^0-9]/g, '');
    const raw = parseInt(input.value);
    if (!isNaN(raw)) {
        const val = Math.min(MAX_TOPPING_PORTIONS, Math.max(0, raw));
        modalToppingPortions[toppingId] = val;
        updateToppingPortionUI(toppingId, val);
        recalculateModalPrice();
    }
}

function handleToppingPortionBlur(input, toppingId) {
    if (!input) return;
    let val = parseInt(input.value);
    if (isNaN(val) || val < 0) {
        val = 0;
    } else if (val > MAX_TOPPING_PORTIONS) {
        showToast("Tối đa 10 phần cho mỗi loại topping", "info");
        val = MAX_TOPPING_PORTIONS;
    }
    input.value = val;
    modalToppingPortions[toppingId] = val;
    updateToppingPortionUI(toppingId, val);
    recalculateModalPrice();
}

function closeQuickView(pushState = true) {
    const modal = document.getElementById("quickViewModal");
    const overlay = document.getElementById("quickViewOverlay");
    if (modal && overlay) {
        modal.classList.remove("active");
        overlay.classList.remove("active");
        document.body.classList.remove("overflow-hidden");
    }

    const shouldReopenDrawer = editOriginWasDrawer;
    editOriginWasDrawer = false;
    currentModalProduct = null;
    editingCartItemId = null;

    const addBtnText = document.getElementById("modalAddBtnText");
    if (addBtnText) addBtnText.textContent = "Thêm vào giỏ hàng";

    if (pushState) {
        let targetUrl = '/';
        if (activeCategory === 'phu-kien-reve') {
            targetUrl = '/phu-kien-reve/';
        } else if (activeCategory) {
            targetUrl = `/thuc-don/${activeCategory}/`;
        } else if (window.location.pathname.startsWith('/thuc-don')) {
            targetUrl = '/thuc-don/';
        }
        if (window.location.pathname !== targetUrl && !window.location.pathname.startsWith('/gio-hang')) {
            window.history.pushState({ url: targetUrl }, '', targetUrl);
        }
    }

    if (shouldReopenDrawer) {
        setTimeout(() => {
            openMiniCart();
        }, 120);
    }
}

function recalculateModalPrice() {
    if (!currentModalProduct) return;

    const config = typeof getProductOptionsConfig === "function"
        ? getProductOptionsConfig(currentModalProduct)
        : { isDrink: true, hasSize: true, hasSugar: true, hasIce: true, hasTopping: true };

    let singleUnitPrice = Number(currentModalProduct.price) || 0;

    if (config.isAccessory || config.isPackaged) {
        const variant = getSelectedModalVariant();
        if (variant && variant.price) {
            singleUnitPrice = Number(variant.price);
        }
    } else {
        if (config.hasSize) {
            const checkedSize = document.querySelector('input[name="modal_size"]:checked');
            if (checkedSize && checkedSize.dataset.price) {
                singleUnitPrice = Number(checkedSize.dataset.price);
            } else if (currentModalProduct.sizes && currentModalProduct.sizes.length > 0) {
                const s = currentModalProduct.sizes.find(sz => sz.id === (checkedSize ? checkedSize.value : "M"));
                if (s) singleUnitPrice = Number(s.price);
            }
        }

        let toppingsTotal = 0;
        if (config.hasTopping) {
            const allowedIds = Array.isArray(currentModalProduct.allowedToppings) ? currentModalProduct.allowedToppings : [];
            COMMON_TOPPINGS.forEach(t => {
                if (allowedIds.includes(t.id)) {
                    const portions = Math.max(0, parseInt(modalToppingPortions[t.id]) || 0);
                    if (portions > 0) {
                        toppingsTotal += ((Number(t.price) || 0) * portions);
                    }
                }
            });
        }

        singleUnitPrice = Math.max(0, singleUnitPrice + toppingsTotal);
    }

    const maxQty = getModalMaxQty();
    const qtyInput = document.getElementById("modalQtyInput");
    let qty = 1;
    if (qtyInput) {
        const raw = parseInt(qtyInput.value);
        if (!isNaN(raw) && raw >= 1) {
            qty = Math.min(maxQty, raw);
            if (raw > maxQty) {
                qtyInput.value = maxQty;
            }
        }
    }
    updateModalQtyControls(qty);

    const totalPrice = Math.max(0, singleUnitPrice * qty);

    const modalTotalDisplay = document.getElementById("modalTotalPrice");
    if (modalTotalDisplay) {
        modalTotalDisplay.textContent = formatCurrency(totalPrice);
    }
}

function handleModalAddToCart() {
    if (!currentModalProduct) return;

    const config = typeof getProductOptionsConfig === "function"
        ? getProductOptionsConfig(currentModalProduct)
        : { isDrink: true, hasSize: true, hasSugar: true, hasIce: true, hasTopping: true };

    const maxQty = getModalMaxQty();
    const qtyInput = document.getElementById("modalQtyInput");
    let quantity = parseInt(qtyInput ? qtyInput.value : 1);
    if (isNaN(quantity) || quantity < 1) quantity = 1;
    if (quantity > maxQty) quantity = maxQty;
    const note = (document.getElementById("modalNote")?.value || "").trim();

    // ACCESSORY / PACKAGED HANDLING
    if (config.isAccessory || config.isPackaged) {
        const variant = getSelectedModalVariant() || (currentModalProduct.variants ? currentModalProduct.variants[0] : null);
        const unitPrice = variant ? Number(variant.price) : Number(currentModalProduct.price);
        const capacityVal = variant ? variant.capacity : (currentModalProduct.specification || null);
        const colorVal = variant ? variant.color : null;
        const variantId = variant ? variant.id : null;
        const skuVal = variant ? variant.sku : null;

        if (editingCartItemId) {
            let cart = getCart();
            const editIndex = cart.findIndex(i => i.id === editingCartItemId);
            if (editIndex > -1) {
                const updatedItem = {
                    ...cart[editIndex],
                    variantId: variantId,
                    sku: skuVal,
                    capacity: capacityVal,
                    color: colorVal,
                    note: note,
                    unitPrice: unitPrice,
                    quantity: quantity,
                    totalPrice: unitPrice * quantity
                };

                // Check duplicate with another item in cart
                const duplicateIndex = cart.findIndex((item, idx) => {
                    if (idx === editIndex) return false;
                    const sameProduct = item.productId === updatedItem.productId;
                    const sameVariant = (item.variantId || null) === (updatedItem.variantId || null);
                    const sameCapacity = (item.capacity || null) === (updatedItem.capacity || null);
                    const sameColor = (item.color || null) === (updatedItem.color || null);
                    const sameNote = (item.note || "").trim() === (updatedItem.note || "").trim();
                    return sameProduct && sameVariant && sameCapacity && sameColor && sameNote;
                });

                if (duplicateIndex > -1) {
                    const combinedQty = Math.min(getItemMaxQuantity(cart[duplicateIndex].productId, cart[duplicateIndex].variantId), cart[duplicateIndex].quantity + updatedItem.quantity);
                    cart[duplicateIndex].quantity = combinedQty;
                    cart[duplicateIndex].totalPrice = cart[duplicateIndex].unitPrice * combinedQty;
                    cart.splice(editIndex, 1);
                    showToast("Đã gộp số lượng vào món cùng tùy chọn trong giỏ hàng!", "success");
                } else {
                    cart[editIndex] = updatedItem;
                    showToast(`Đã cập nhật tùy chọn "${updatedItem.name}"!`, "success");
                }

                saveCart(cart);
                closeQuickView(false);
                return;
            }
        }

        addToCart({
            productId: currentModalProduct.id,
            name: currentModalProduct.name,
            image: currentModalProduct.image,
            category: currentModalProduct.category,
            isAccessory: config.isAccessory,
            isPackaged: config.isPackaged,
            variantId: variantId,
            sku: skuVal,
            capacity: capacityVal,
            color: colorVal,
            note: note,
            unitPrice: unitPrice,
            quantity: quantity
        });

        closeQuickView(true);
        return;
    }

    // DRINK / CAKE / OTHER PRODUCTS
    let tempVal = null;
    if (currentModalProduct.isHot) {
        tempVal = "Nóng";
    } else if (currentModalProduct.hasHotAndIce) {
        const checkedTemp = document.querySelector('input[name="modal_temp"]:checked');
        tempVal = checkedTemp ? checkedTemp.value : "Đá";
    }

    let sizeId = null;
    let sizeName = null;
    let basePrice = Number(currentModalProduct.price) || 0;
    if (config.hasSize) {
        const checkedSize = document.querySelector('input[name="modal_size"]:checked');
        sizeId = checkedSize ? checkedSize.value : "M";
        if (checkedSize && checkedSize.dataset.price) {
            basePrice = Number(checkedSize.dataset.price);
        } else if (currentModalProduct.sizes && currentModalProduct.sizes.length > 0) {
            const s = currentModalProduct.sizes.find(sz => sz.id === sizeId);
            if (s) basePrice = Number(s.price);
        }
        sizeName = sizeId;
    }

    let sugarVal = null;
    if (config.hasSugar) {
        const checkedSugar = document.querySelector('input[name="modal_sugar"]:checked');
        sugarVal = checkedSugar ? checkedSugar.value : "100%";
    }

    let iceVal = null;
    if (config.hasIce && !currentModalProduct.isHot) {
        if (tempVal === "Nóng") {
            iceVal = "Không đá";
        } else {
            const checkedIce = document.querySelector('input[name="modal_ice"]:checked');
            iceVal = checkedIce ? checkedIce.value : "100%";
        }
    }

    const toppingsList = [];
    let toppingsTotal = 0;
    if (config.hasTopping) {
        const allowedIds = Array.isArray(currentModalProduct.allowedToppings) ? currentModalProduct.allowedToppings : [];
        COMMON_TOPPINGS.forEach(t => {
            if (allowedIds.includes(t.id)) {
                const portions = Math.max(0, parseInt(modalToppingPortions[t.id]) || 0);
                if (portions > 0) {
                    toppingsList.push({
                        id: t.id,
                        name: t.name,
                        price: t.price,
                        portions: portions,
                        totalPrice: t.price * portions
                    });
                    toppingsTotal += (t.price * portions);
                }
            }
        });
    }

    const unitPrice = Math.max(0, basePrice + toppingsTotal);

    const chosenImage = (tempVal === "Nóng" && currentModalProduct.imageHot)
        ? currentModalProduct.imageHot
        : (currentModalProduct.imageIce || currentModalProduct.image);

    // IF WE ARE IN EDITING MODE: UPDATE IN-PLACE & MERGE DUPLICATES
    if (editingCartItemId) {
        let cart = getCart();
        const editIndex = cart.findIndex(i => i.id === editingCartItemId);
        if (editIndex > -1) {
            const updatedItem = {
                ...cart[editIndex],
                temp: tempVal,
                image: chosenImage,
                size: sizeId,
                sizeName: sizeName ? `Size ${sizeName}` : null,
                sugar: sugarVal,
                ice: iceVal,
                toppings: toppingsList,
                note: note,
                unitPrice: unitPrice,
                quantity: quantity,
                totalPrice: unitPrice * quantity
            };

            // Check if editing created a configuration identical to another item in cart
            const duplicateIndex = cart.findIndex((item, idx) => {
                if (idx === editIndex) return false;
                const sameProduct = item.productId === updatedItem.productId;
                const sameTemp = (item.temp || null) === (updatedItem.temp || null);
                const sameSize = (item.size || null) === (updatedItem.size || null);
                const sameSugar = (item.sugar || null) === (updatedItem.sugar || null);
                const sameIce = (item.ice || null) === (updatedItem.ice || null);
                const toppingA = (item.toppings || []).map(t => `${t.id}:${t.portions || 1}`).sort().join(",");
                const toppingB = (updatedItem.toppings || []).map(t => `${t.id}:${t.portions || 1}`).sort().join(",");
                const sameNote = (item.note || "").trim() === (updatedItem.note || "").trim();
                return sameProduct && sameTemp && sameSize && sameSugar && sameIce && toppingA === toppingB && sameNote;
            });

            if (duplicateIndex > -1) {
                const combinedQty = Math.min(getItemMaxQuantity(cart[duplicateIndex].productId), cart[duplicateIndex].quantity + updatedItem.quantity);
                cart[duplicateIndex].quantity = combinedQty;
                cart[duplicateIndex].totalPrice = cart[duplicateIndex].unitPrice * combinedQty;
                cart.splice(editIndex, 1);
                showToast(`Đã gộp số lượng vào món cùng tùy chọn trong giỏ hàng!`, "success");
            } else {
                cart[editIndex] = updatedItem;
                showToast(`Đã cập nhật tùy chọn món "${updatedItem.name}"!`, "success");
            }

            saveCart(cart);
            closeQuickView(false);
            return;
        }
    }

    addToCart({
        productId: currentModalProduct.id,
        name: currentModalProduct.name,
        image: chosenImage,
        temp: tempVal,
        category: currentModalProduct.category,
        size: sizeId,
        sizeName: sizeName ? `Size ${sizeName}` : null,
        sugar: sugarVal,
        ice: iceVal,
        toppings: toppingsList,
        note: note,
        unitPrice: unitPrice,
        quantity: quantity
    });

    closeQuickView(true);
}

/* ==========================================================================
   Header Search (Supports all 34 products across all categories)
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
                window.location.href = `/?q=${encodeURIComponent(query)}`;
            } else {
                window.location.href = "/";
            }
            return;
        }

        catalogFilterState.keyword = query;
        const catalogInput = document.getElementById("catalogFilterKeyword");
        if (catalogInput) catalogInput.value = query;

        updateCatalogUrlParams(false);
        renderMainProducts(catalogFilterState.category);

        const targetSection = document.getElementById("mainMenuSection");
        if (targetSection) {
            targetSection.scrollIntoView({ behavior: "smooth" });
        }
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

    const headerSearchInput = document.getElementById("headerSearchInput");
    if (headerSearchInput) {
        headerSearchInput.value = "";
    }
    const mobileSearchInput = document.querySelector(".mobile-search-bar .search-input");
    if (mobileSearchInput) {
        mobileSearchInput.value = "";
    }

    updateCatalogUrlParams(false);
    renderMainProducts(catalogFilterState.category);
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

    // 1. Category from query param (?cat=...)
    const catParam = params.get("cat");
    if (catParam) {
        const canonicalCat = catParam === "binh-giu-nhiet" ? "phu-kien-reve" : catParam;
        if (CATEGORIES.some(c => c.id === canonicalCat)) {
            catalogFilterState.category = canonicalCat;
            activeCategory = canonicalCat;
        }
    }

    // 2. Sort (?sort=...)
    const sortParam = params.get("sort");
    const validSorts = ["default", "name-asc", "name-desc", "price-asc", "price-desc", "newest"];
    if (sortParam && validSorts.includes(sortParam)) {
        catalogFilterState.sortBy = sortParam;
    } else {
        catalogFilterState.sortBy = "default";
    }

    // 3. Keyword (?q=... or legacy ?search=...)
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

    // Clean up old / unused parameters
    params.delete("type");
    params.delete("col");
    params.delete("price");
    params.delete("search");

    // Category
    if (catalogFilterState.category && catalogFilterState.category !== "all") {
        if (!hasCategoryInPath) {
            params.set("cat", catalogFilterState.category);
        } else {
            params.delete("cat");
        }
    } else {
        params.delete("cat");
    }

    // Sort
    if (catalogFilterState.sortBy && catalogFilterState.sortBy !== "default") {
        params.set("sort", catalogFilterState.sortBy);
    } else {
        params.delete("sort");
    }

    // Keyword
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
                    <span class="account-label">Xin chào,</span>
                    <span class="account-val" style="color: var(--color-primary); font-weight: 700;">${user.name}</span>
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
    // Intercept client clicks on internal routes
    document.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;

        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("http")) return;

        // If route is external full-page route: /gio-hang/, /thanh-toan/, /dang-nhap/, /dang-ky/, /tai-khoan/
        if (href.startsWith("/gio-hang") || href.startsWith("/thanh-toan") || href.startsWith("/dang-nhap") || href.startsWith("/dang-ky") || href.startsWith("/tai-khoan")) {
            return; // Let standard navigation handle full page transitions
        }

        // SPA routes on index.html: /, /thuc-don, /thuc-don/:slug, /san-pham/:slug, /phu-kien-reve, /phu-kien-reve/:slug
        if (href === "/" || href.startsWith("/thuc-don") || href.startsWith("/san-pham") || href.startsWith("/phu-kien-reve")) {
            e.preventDefault();
            navigateTo(href);
        }
    });

    // Handle Back / Forward browser navigation
    window.addEventListener("popstate", () => {
        handleRoute(window.location.pathname);
    });

    // Handle current route on page load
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
    } else if (clean.startsWith('/thuc-don') || clean.startsWith('/phu-kien-reve')) {
        const menuLink = document.querySelector('#mainNavList a[href="/thuc-don/"]');
        if (menuLink) menuLink.classList.add("active");
    } else if (clean.includes('promotions')) {
        const promoLink = document.querySelector('#mainNavList a[href="#promotions"]');
        if (promoLink) promoLink.classList.add("active");
    }
}

function handleRoute(rawPath) {
    let cleanPath = (rawPath || window.location.pathname).replace(/\/+$/, '') || '/';

    // 1. Product detail route: /san-pham/:slug
    if (cleanPath.startsWith('/san-pham/')) {
        const slug = cleanPath.replace('/san-pham/', '').split('/')[0];
        const product = getProductBySlug(slug);
        if (product) {
            syncCatalogStateFromUrl();
            selectCategory(product.category, false);
            openQuickView(product.id, false);
            updateNavActive(product.category === 'phu-kien-reve' ? '/phu-kien-reve/' : '/thuc-don/');
            return;
        }
    }

    // 1b. Accessory direct product route: /phu-kien-reve/:slug
    if (cleanPath.startsWith('/phu-kien-reve/') && cleanPath !== '/phu-kien-reve') {
        const slug = cleanPath.replace('/phu-kien-reve/', '').split('/')[0];
        const product = getProductBySlug(slug);
        if (product) {
            syncCatalogStateFromUrl();
            selectCategory('phu-kien-reve', false);
            openQuickView(product.id, false);
            updateNavActive('/phu-kien-reve/');
            return;
        }
    }

    // Close modal if route is not product detail
    const modal = document.getElementById("quickViewModal");
    if (modal && modal.classList.contains("active")) {
        closeQuickView(false);
    }

    syncCatalogStateFromUrl();

    // 2a. Accessory catalog route: /phu-kien-reve
    if (cleanPath === '/phu-kien-reve' || cleanPath === '/thuc-don/phu-kien-reve') {
        selectCategory('phu-kien-reve', false);
        updateNavActive('/phu-kien-reve/');
        return;
    }

    // 2. Category route: /thuc-don/:catSlug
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

    // 3. /thuc-don (All menu items, or category from ?cat=...)
    if (cleanPath === '/thuc-don') {
        selectCategory(catalogFilterState.category, false);
        updateNavActive('/thuc-don/');
        return;
    }

    // 4. Root / (Trang chủ: NO category selected by default unless specified by URL)
    if (cleanPath === '/' || cleanPath === '') {
        selectCategory(catalogFilterState.category, false);
        updateNavActive('/');
    }
}
