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
    renderCombos();

    initCatalogFilterBar();
    syncCatalogStateFromUrl();
    selectCategory(catalogFilterState.category, false);

    initSearch();
    initAnimatedSearchPlaceholder();

    if (typeof initQuickViewModal === 'function') initQuickViewModal();
    initMobileMenu();
    initCouponCopy();
    checkAuthHeader();
    if (typeof updateCartBadge === 'function') {
        updateCartBadge();
    }
    initRouter();
    updateNavActive(window.location.pathname);
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
    if (window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiGetProducts === 'function') {
        initIntegratedCatalog();
    }
});

async function initIntegratedCatalog() {
    const grid = document.getElementById("mainProductGrid") || document.getElementById("bestsellerGrid");
    try {
        const branchesRes = await window.apiGetBranches();
        const branches = Array.isArray(branchesRes) ? branchesRes : [];
        let selected = typeof window.getSelectedBranch === 'function' ? window.getSelectedBranch() : null;
        if (!selected || !branches.some(b => String(b.id) === String(selected.id))) {
            selected = branches[0] || null;
            if (selected && typeof window.setSelectedBranch === 'function') window.setSelectedBranch(selected);
        }
        renderIntegratedBranchBar(branches, selected);

        const branchId = selected ? selected.id : undefined;
        const [catsRes, prodsRes, toppingsRes] = await Promise.all([
            window.apiGetCategories(),
            window.apiGetProducts({ branchId, size: 100 }),
            typeof window.apiGetToppings === 'function' ? window.apiGetToppings(branchId).catch(() => []) : Promise.resolve([])
        ]);

        const rawCats = Array.isArray(catsRes) ? catsRes : [];
        const rawProds = Array.isArray(prodsRes?.items) ? prodsRes.items : (Array.isArray(prodsRes) ? prodsRes : []);

        if (typeof CATEGORIES !== 'undefined' && Array.isArray(CATEGORIES)) {
            CATEGORIES.splice(0, CATEGORIES.length, ...rawCats.map(c => ({
                id: c.id,
                slug: c.slug || c.id,
                name: c.name,
                icon: c.icon || 'coffee',
                count: rawProds.filter(p => String(p.category_id) === String(c.id)).length
            })));
        }

        const mappedProducts = rawProds.map(p => {
            const minPrice = Number(p.min_price || p.effective_price || p.base_price || 0);
            return {
                id: p.id,
                slug: p.slug || String(p.id),
                name: p.name,
                category: p.category_id || p.category_slug || '',
                categoryId: p.category_id,
                basePrice: minPrice,
                price: minPrice,
                image: p.image_url || 'assets/Reve_logo.png',
                description: p.short_description || p.description || '',
                isAvailable: p.status === 'ACTIVE',
                available: p.status === 'ACTIVE',
                skus: Array.isArray(p.skus) ? p.skus : null
            };
        });

        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
            PRODUCTS.splice(0, PRODUCTS.length, ...mappedProducts);
        }
        if (Array.isArray(toppingsRes) && typeof TOPPINGS !== 'undefined' && Array.isArray(TOPPINGS)) {
            TOPPINGS.splice(0, TOPPINGS.length, ...toppingsRes.map(t => ({
                id: t.id,
                name: t.name,
                price: Number(t.effective_price || t.selling_price || 0)
            })));
        }

        renderSidebarCategories();
        renderBestsellers();
        renderNewArrivals();
        renderMainProducts(catalogFilterState.category || 'all');
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    } catch (err) {
        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
            PRODUCTS.splice(0, PRODUCTS.length);
        }
        if (grid) {
            grid.innerHTML = `<div class="no-products-found" style="grid-column:1/-1;padding:24px;text-align:center;">
                <p class="no-products-title">Không thể tải thực đơn từ máy chủ</p>
                <p class="no-products-desc">${escapeHTML(err?.message || 'Dịch vụ tạm thời không khả dụng.')}</p>
            </div>`;
        }
    }
}

function renderIntegratedBranchBar(branches, selected) {
    if (!branches.length) return;
    const host = document.querySelector(".catalog-toolbar, .menu-content, main");
    if (!host) return;
    let bar = document.getElementById("integratedBranchBar");
    if (!bar) {
        bar = document.createElement("div");
        bar.id = "integratedBranchBar";
        bar.style.cssText = "display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:14px;background:#FAF8F5;border:1px solid #E8DDCF;border-radius:10px;font-size:13px;";
        host.prepend(bar);
    }
    bar.innerHTML = `<label for="integratedBranchSelect" style="font-weight:600;">Chi nhánh:</label>
        <select id="integratedBranchSelect" style="padding:6px 10px;border-radius:6px;border:1px solid #D6C7B8;">
            ${branches.map(b => `<option value="${b.id}" ${selected && String(b.id) === String(selected.id) ? 'selected' : ''}>${escapeHTML(b.name)} (${escapeHTML(b.code)})</option>`).join('')}
        </select>`;
    const sel = document.getElementById("integratedBranchSelect");
    if (sel) {
        sel.addEventListener("change", () => {
            const chosen = branches.find(b => String(b.id) === String(sel.value));
            if (chosen && typeof window.setSelectedBranch === 'function') {
                window.setSelectedBranch(chosen);
                initIntegratedCatalog();
            }
        });
    }
}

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

    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(product.id)
        : { isAvailable: true, stock: 20, status: 'ACTIVE' };
    const isOutOfStock = !stockInfo.isAvailable;
    const isInactive = stockInfo.status === 'INACTIVE';
    const stockStatusText = isInactive ? 'Ngừng bán' : (isOutOfStock ? 'Hết hàng' : 'Còn hàng');

    return `
        <article class="product-card ${isFlash ? 'product-card-flash' : ''} ${isOutOfStock ? 'is-out-of-stock' : ''}" data-id="${product.id}" data-category="${product.category}">
            <div class="card-image-box" onclick="navigateToProduct('${product.slug}')" style="cursor: pointer;">
                <img src="${product.image}" alt="${displayName}" class="card-img" loading="lazy">
                ${isFlash ? `<span class="card-flash-ribbon">-${fsItem.discountPercent}%</span>` : ''}
            </div>

            <div class="card-body">
                <div class="card-meta-row">
                    <span class="card-category-tag">${PRODUCT_CARD_LABEL}</span>
                    <div class="card-stock-status">
                        <span class="stock-text ${isOutOfStock ? 'out-of-stock' : 'in-stock'}">${stockStatusText}</span>
                    </div>
                </div>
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

                    ${isOutOfStock ? `
                        <button type="button" class="card-add-circle-btn disabled" disabled onclick="event.stopPropagation();" title="Sản phẩm tạm hết hàng" aria-label="Tạm hết hàng">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                    ` : `
                        <button type="button" class="card-add-circle-btn" onclick="navigateToProduct('${product.slug}', event)" title="Tùy chỉnh và thêm vào giỏ" aria-label="Tùy chỉnh ${displayName}">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                    `}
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

    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(product.id)
        : { isAvailable: true, stock: 20, status: 'ACTIVE' };
    const isOutOfStock = !stockInfo.isAvailable;
    const isInactive = stockInfo.status === 'INACTIVE';
    const stockStatusText = isInactive ? 'Ngừng bán' : (isOutOfStock ? 'Hết hàng' : 'Còn hàng');

    return `
        <article class="winter-visual-card ${isOutOfStock ? 'is-out-of-stock' : ''}" data-id="${product.id}" onclick="navigateToProduct('${product.slug}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();navigateToProduct('${product.slug}');}" role="button" tabindex="0" aria-label="${displayName}">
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
                <div class="winter-card-price-row" style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <span class="winter-card-price">${formatCurrency(product.price || 0)}</span>
                    <div class="card-stock-status">
                        <span class="stock-text ${isOutOfStock ? 'out-of-stock' : 'in-stock'}">${stockStatusText}</span>
                    </div>
                </div>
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

    const searchWrap = searchInput.closest(".header-search-wrap") || searchInput.parentElement;
    if (!searchWrap) return;

    // Khởi tạo container dropdown gợi ý nếu chưa có
    let dropdown = searchWrap.querySelector(".search-autocomplete-dropdown");
    if (!dropdown) {
        dropdown = document.createElement("div");
        dropdown.className = "search-autocomplete-dropdown";
        dropdown.id = "searchAutocompleteDropdown";
        dropdown.setAttribute("role", "listbox");
        dropdown.setAttribute("aria-label", "Gợi ý tìm kiếm sản phẩm");
        searchWrap.appendChild(dropdown);
    }

    // Tránh việc nhấp chuột vào dropdown làm input mất focus trước khi bắt sự kiện click
    dropdown.addEventListener("mousedown", (e) => {
        e.preventDefault();
    });

    let currentResults = [];
    let activeIndex = -1;
    let currentKeyword = "";

    function removeAccents(str) {
        if (!str) return "";
        if (typeof removeVietnameseTones === "function") {
            return removeVietnameseTones(str);
        }
        return String(str)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d")
            .replace(/Đ/g, "D")
            .toLowerCase()
            .trim();
    }

    function searchProductsForAutocomplete(keyword) {
        if (!keyword || !keyword.trim()) return [];
        const rawQ = keyword.trim();
        const qNorm = removeAccents(rawQ);
        if (!qNorm) return [];

        const list = typeof PRODUCTS !== "undefined" ? PRODUCTS : (window.PRODUCTS || []);
        const matches = [];

        for (const p of list) {
            // Loại trừ sản phẩm đã bị vô hiệu hóa nếu có
            if (p.status === "INACTIVE" || p.status === "DISABLED" || p.isActive === false) continue;

            const nameNorm = removeAccents(p.name);
            const catNameNorm = removeAccents(p.categoryName || "");
            const slugNorm = removeAccents(p.slug || "");
            const descNorm = removeAccents(p.description || "");

            let score = 999;

            // Phân tầng ưu tiên kết quả
            if (nameNorm === qNorm) {
                score = 10; // Khớp chính xác tên
            } else if (nameNorm.startsWith(qNorm)) {
                score = 20; // Tên bắt đầu bằng từ khóa
            } else if (nameNorm.split(/\s+/).some(w => w.startsWith(qNorm))) {
                score = 30; // Từ trong tên bắt đầu bằng từ khóa
            } else if (nameNorm.includes(qNorm)) {
                score = 40; // Tên chứa từ khóa
            } else if (catNameNorm === qNorm) {
                score = 50; // Trùng tên danh mục
            } else if (catNameNorm.startsWith(qNorm)) {
                score = 60; // Danh mục bắt đầu bằng từ khóa
            } else if (catNameNorm.includes(qNorm)) {
                score = 70; // Danh mục chứa từ khóa
            } else if (slugNorm.includes(qNorm)) {
                score = 80; // Slug chứa từ khóa
            } else if (descNorm.includes(qNorm)) {
                score = 90; // Mô tả chứa từ khóa
            }

            if (score < 999) {
                matches.push({ product: p, score });
            }
        }

        matches.sort((a, b) => {
            if (a.score !== b.score) return a.score - b.score;
            return a.product.name.localeCompare(b.product.name, "vi");
        });

        return matches.slice(0, 6).map(m => m.product);
    }

    function closeAutocomplete() {
        dropdown.classList.remove("active");
        dropdown.innerHTML = "";
        currentResults = [];
        activeIndex = -1;
        currentKeyword = "";
    }

    function selectProduct(product) {
        closeAutocomplete();
        const isMenuPage = !!document.getElementById("mainProductGrid");
        if (isMenuPage) {
            if (typeof openQuickView === "function") {
                openQuickView(product.id, true);
            } else {
                window.location.href = `/san-pham/${product.slug}/`;
            }
        } else {
            // Chuyển đến thực đơn và mở Quick View qua URL thân thiện /san-pham/:slug/
            window.location.href = `/san-pham/${product.slug}/`;
        }
    }

    function updateActiveIndex(newIndex) {
        const allOptions = dropdown.querySelectorAll(".search-autocomplete-item, .search-autocomplete-footer");
        allOptions.forEach(opt => opt.classList.remove("is-focused"));

        activeIndex = newIndex;
        if (activeIndex >= 0 && activeIndex < allOptions.length) {
            const target = allOptions[activeIndex];
            target.classList.add("is-focused");
            target.scrollIntoView({ block: "nearest" });
        }
    }

    function renderAutocomplete(results, rawKeyword) {
        currentResults = results;
        currentKeyword = rawKeyword;
        activeIndex = -1;

        if (!rawKeyword || !rawKeyword.trim()) {
            closeAutocomplete();
            return;
        }

        if (!results || results.length === 0) {
            dropdown.innerHTML = `
                <div class="search-autocomplete-empty">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                    <span>Không tìm thấy sản phẩm phù hợp</span>
                </div>
            `;
            dropdown.classList.add("active");
            return;
        }

        const itemsHtml = results.map((prod, idx) => {
            const imgSrc = prod.image ? (prod.image.startsWith("/") ? prod.image : "/" + prod.image) : "/assets/Reve_logo.png";
            const formattedPrice = typeof formatCurrency === "function" ? formatCurrency(prod.price) : `${(prod.price || 0).toLocaleString("vi-VN")} ₫`;
            const catName = prod.categoryName || "";

            return `
                <a href="/san-pham/${escapeHTML(prod.slug)}/" class="search-autocomplete-item" role="option" data-index="${idx}" id="searchOpt_${idx}">
                    <img src="${imgSrc}" alt="${escapeHTML(prod.name)}" class="search-autocomplete-thumb" loading="lazy">
                    <div class="search-autocomplete-info">
                        <span class="search-autocomplete-name">${escapeHTML(prod.name)}</span>
                        <span class="search-autocomplete-cat">${escapeHTML(catName)}</span>
                        <span class="search-autocomplete-price">${formattedPrice}</span>
                    </div>
                </a>
            `;
        }).join("");

        const footerIndex = results.length;
        const footerHtml = `
            <div class="search-autocomplete-footer" role="option" data-index="${footerIndex}" id="searchOpt_${footerIndex}">
                <span>Xem tất cả kết quả cho <strong>"${escapeHTML(rawKeyword)}"</strong></span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </div>
        `;

        dropdown.innerHTML = `
            <div class="search-autocomplete-list" role="group">
                ${itemsHtml}
            </div>
            ${footerHtml}
        `;
        dropdown.classList.add("active");

        const itemEls = dropdown.querySelectorAll(".search-autocomplete-item");
        itemEls.forEach(el => {
            el.addEventListener("click", (e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || (e.button !== undefined && e.button !== 0)) return;
                e.preventDefault();
                const idx = parseInt(el.getAttribute("data-index"), 10);
                if (!isNaN(idx) && results[idx]) {
                    selectProduct(results[idx]);
                }
            });
            el.addEventListener("mouseenter", () => {
                updateActiveIndex(parseInt(el.getAttribute("data-index"), 10));
            });
        });

        const footerEl = dropdown.querySelector(".search-autocomplete-footer");
        if (footerEl) {
            footerEl.addEventListener("click", () => {
                closeAutocomplete();
                doSearch(rawKeyword);
            });
            footerEl.addEventListener("mouseenter", () => {
                updateActiveIndex(footerIndex);
            });
        }
    }

    function doSearch(keywordOverride) {
        const query = (keywordOverride !== undefined ? keywordOverride : searchInput.value).trim();
        closeAutocomplete();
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

    function handleInputNow() {
        const raw = searchInput.value;
        if (!raw || !raw.trim()) {
            closeAutocomplete();
            return;
        }
        const results = searchProductsForAutocomplete(raw);
        renderAutocomplete(results, raw.trim());
    }

    const debouncedInput = typeof debounce === "function"
        ? debounce(handleInputNow, 180)
        : handleInputNow;

    searchInput.addEventListener("input", () => {
        if (!searchInput.value.trim()) {
            closeAutocomplete();
        } else {
            debouncedInput();
        }
    });

    searchInput.addEventListener("focus", () => {
        if (searchInput.value.trim() && !dropdown.classList.contains("active")) {
            handleInputNow();
        }
    });

    searchInput.addEventListener("keydown", (e) => {
        const isDropdownOpen = dropdown.classList.contains("active");

        if (e.key === "Escape") {
            if (isDropdownOpen) {
                e.preventDefault();
                closeAutocomplete();
            }
            return;
        }

        if (e.key === "ArrowDown") {
            if (!isDropdownOpen) {
                if (searchInput.value.trim()) {
                    handleInputNow();
                }
                return;
            }
            e.preventDefault();
            const total = currentResults.length + 1; // các sản phẩm + mục footer
            let nextIndex = activeIndex + 1;
            if (nextIndex >= total) nextIndex = 0;
            updateActiveIndex(nextIndex);
            return;
        }

        if (e.key === "ArrowUp") {
            if (!isDropdownOpen) return;
            e.preventDefault();
            const total = currentResults.length + 1;
            let nextIndex = activeIndex - 1;
            if (nextIndex < 0) nextIndex = total - 1;
            updateActiveIndex(nextIndex);
            return;
        }

        if (e.key === "Enter") {
            if (isDropdownOpen && activeIndex >= 0) {
                e.preventDefault();
                if (activeIndex < currentResults.length) {
                    selectProduct(currentResults[activeIndex]);
                } else if (activeIndex === currentResults.length) {
                    closeAutocomplete();
                    doSearch(currentKeyword);
                }
                return;
            }
            closeAutocomplete();
            doSearch();
        }
    });

    document.addEventListener("click", (e) => {
        if (!searchWrap.contains(e.target)) {
            closeAutocomplete();
        }
    });

    searchBtn.addEventListener("click", () => {
        closeAutocomplete();
        doSearch();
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
        if (href.startsWith("/gio-hang") || href.startsWith("/thanh-toan") || href.startsWith("/dang-nhap") || href.startsWith("/dang-ky") || href.startsWith("/tai-khoan") || href.startsWith("/gioi-thieu") || href.startsWith("/lien-he") || href.startsWith("/chinh-sach-") || href.startsWith("/dieu-khoan-")) {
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
    if (flashSaleInterval) {
        clearInterval(flashSaleInterval);
        flashSaleInterval = null;
    }

    const timerEl = document.getElementById("flashSaleTimer");
    if (!timerEl && !document.getElementById("timerHours")) return;

    function update() {
        if (typeof getFlashSaleRemainingSeconds !== 'function') return;
        const remaining = getFlashSaleRemainingSeconds();
        if (remaining <= 0) {
            if (flashSaleInterval) {
                clearInterval(flashSaleInterval);
                flashSaleInterval = null;
            }
            if (typeof FLASH_SALE_CONFIG !== 'undefined') {
                FLASH_SALE_CONFIG.enabled = false;
            }
            const sec = document.getElementById("flashSaleSection");
            if (sec) sec.style.display = "none";
            // Làm mới lại sản phẩm để xóa giá Flash Sale đã hết hạn
            if (typeof renderMainProducts === 'function' && typeof activeCategory !== 'undefined') {
                renderMainProducts(activeCategory);
            }
            return;
        }

        const days = Math.floor(remaining / 86400);
        const hours = Math.floor((remaining % 86400) / 3600);
        const minutes = Math.floor((remaining % 3600) / 60);
        const seconds = remaining % 60;

        if (timerEl) {
            if (days > 0) {
                timerEl.innerHTML = `
                    <span class="timer-box timer-days" id="timerDays">${days} ngày</span>
                    <span class="timer-colon">:</span>
                    <span class="timer-box" id="timerHours">${String(hours).padStart(2, "0")}</span>
                    <span class="timer-colon">:</span>
                    <span class="timer-box" id="timerMinutes">${String(minutes).padStart(2, "0")}</span>
                    <span class="timer-colon">:</span>
                    <span class="timer-box" id="timerSeconds">${String(seconds).padStart(2, "0")}</span>
                `;
            } else {
                timerEl.innerHTML = `
                    <span class="timer-box" id="timerHours">${String(hours).padStart(2, "0")}</span>
                    <span class="timer-colon">:</span>
                    <span class="timer-box" id="timerMinutes">${String(minutes).padStart(2, "0")}</span>
                    <span class="timer-colon">:</span>
                    <span class="timer-box" id="timerSeconds">${String(seconds).padStart(2, "0")}</span>
                `;
            }
        } else {
            const hEl = document.getElementById("timerHours");
            const mEl = document.getElementById("timerMinutes");
            const sEl = document.getElementById("timerSeconds");
            if (hEl) hEl.textContent = String(hours).padStart(2, "0");
            if (mEl) mEl.textContent = String(minutes).padStart(2, "0");
            if (sEl) sEl.textContent = String(seconds).padStart(2, "0");
        }
    }

    update();
    flashSaleInterval = setInterval(update, 1000);
}


/* ==========================================================================
   Khu vực 5: COMBO RÊVE TIẾT KIỆM (Combo đồ uống + bánh ngọt)
   Tinh giản giao diện: Hiển thị toàn bộ combo active, bỏ badge & tags phân nhóm
   ========================================================================== */

let currentActiveComboGroup = 'all';
let activeModalCombo = null;
let editingComboCartItemId = null;
let selectedModalSugar = '100%';
let selectedModalIce = '100%';

function renderComboGroupTabs() {
    // Tinh giản: không hiển thị bộ lọc nhóm trên storefront theo Yêu cầu 4
    const tabsContainer = document.getElementById("comboGroupsFilter");
    if (tabsContainer) {
        tabsContainer.innerHTML = "";
        const wrap = tabsContainer.closest(".combo-groups-filter-wrap");
        if (wrap) wrap.style.display = "none";
    }
}

function selectComboGroup(groupId) {
    renderCombos();
}

function renderCombos() {
    const container = document.getElementById("combosGrid");
    if (!container) return;

    // Hiển thị toàn bộ combo active theo thứ tự mảng ban đầu
    const allCombos = (typeof getStoredCombos === 'function') 
        ? getStoredCombos() 
        : (window.COMBOS_CONFIG || window.DEFAULT_COMBOS || []);
    const combos = allCombos.filter(c => c.isActive !== false);
    const lang = (typeof getLanguage === 'function') ? getLanguage() : 'vi';

    if (!combos || combos.length === 0) {
        container.innerHTML = `
            <div class="combos-empty-state" style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; background: #fff; border-radius: 12px; border: 1px dashed #e0d5c3;">
                <p style="color: #666; font-size: 14px; margin-bottom: 12px;">Hiện chưa có combo ưu đãi nào đang hoạt động.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = combos.map(combo => {
        const title = (lang === 'en' && combo.nameEn) ? combo.nameEn : combo.name;
        const desc = (lang === 'en' && combo.descEn) ? combo.descEn : combo.desc;

        // Kiểm tra tồn kho của từng món thành phần trong combo
        const isComboOutOfStock = (combo.items || []).some(item => {
            const s = (typeof getProductStockInfo === 'function') 
                ? getProductStockInfo(item.productId) 
                : { isAvailable: true };
            return !s.isAvailable;
        });

        // Tính toán chính xác số tiền tiết kiệm: regularTotal - comboPrice
        const savedAmount = Math.max(0, (combo.regularTotal || 0) - (combo.comboPrice || 0));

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
            <div class="combo-card ${isComboOutOfStock ? 'is-out-of-stock' : ''}" data-combo-id="${combo.id}">
                <div class="combo-card-header">
                    <h3 class="combo-title">${title}</h3>
                    <div class="combo-stock-status">
                        <span class="stock-text ${isComboOutOfStock ? 'out-of-stock' : 'in-stock'}">${isComboOutOfStock ? 'Hết hàng' : 'Còn hàng'}</span>
                    </div>
                </div>

                <p class="combo-desc">${desc}</p>

                <div class="combo-items-row">
                    ${itemsHtml}
                </div>

                <div class="combo-card-footer">
                    <div class="combo-price-group">
                        <div class="combo-prices-row">
                            <span class="combo-main-price">${formatCurrency(combo.comboPrice)}</span>
                            <span class="combo-original-price">${formatCurrency(combo.regularTotal)}</span>
                        </div>
                        ${savedAmount > 0 ? `<span class="combo-saving-badge">Tiết kiệm ${formatCurrency(savedAmount)}</span>` : ''}
                    </div>
                    ${isComboOutOfStock ? `
                        <button type="button" class="btn-add-combo disabled" disabled title="Thành phần trong combo tạm hết hàng" aria-label="Tạm hết hàng">
                            <span>Tạm hết hàng</span>
                        </button>
                    ` : `
                        <button type="button" class="btn-add-combo" onclick="openComboCustomizerModal('${combo.id}')" aria-label="Tùy chọn và thêm ${title} vào giỏ">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            <span>Chọn combo</span>
                        </button>
                    `}
                </div>
            </div>
        `;
    }).join("");
}

/* ==========================================================================
   POPUP TÙY CHỌN CẤU HÌNH COMBO TRƯỚC KHI THÊM / CẬP NHẬT TRONG GIỎ
   Hỗ trợ chọn mức đường & đá khách quan, khôi phục cấu hình khi chỉnh sửa
   ========================================================================== */

function ensureComboModalInDOM() {
    if (document.getElementById("comboCustomizerModal")) return;
    const modalDiv = document.createElement("div");
    modalDiv.id = "comboCustomizerModal";
    modalDiv.className = "combo-modal";
    modalDiv.setAttribute("role", "dialog");
    modalDiv.setAttribute("aria-modal", "true");
    modalDiv.setAttribute("aria-labelledby", "comboModalTitle");
    modalDiv.style.display = "none";
    modalDiv.innerHTML = `
        <div class="modal-backdrop-custom" onclick="closeComboCustomizerModal()"></div>
        <div class="combo-modal-card">
            <button type="button" class="modal-close-btn" onclick="closeComboCustomizerModal()" aria-label="Đóng cửa sổ">✕</button>
            <div class="combo-modal-header">
                <div class="combo-modal-thumbs">
                    <img id="comboModalImg1" src="" alt="Món 1" class="combo-thumb-main">
                    <img id="comboModalImg2" src="" alt="Món 2" class="combo-thumb-sub">
                </div>
                <div class="combo-modal-meta">
                    <h3 id="comboModalTitle" class="combo-modal-title">Tên Combo</h3>
                    <p id="comboModalDesc" class="combo-modal-desc"></p>
                </div>
            </div>

            <div class="combo-modal-body">
                <div class="combo-items-summary" id="comboModalItemsSummary"></div>

                <div class="combo-options-grid">
                    <div class="combo-option-block" id="comboSugarBlock">
                        <label class="combo-option-label">
                            <span>MỨC ĐƯỜNG ĐỒ UỐNG:</span>
                            <span class="combo-sugar-note" id="comboSugarNote"></span>
                        </label>
                        <div class="combo-pill-options" id="comboSugarOptions">
                            <button type="button" class="combo-pill-opt" data-sugar="0%" onclick="selectComboSugar(this, '0%')">0% (Không đường)</button>
                            <button type="button" class="combo-pill-opt" data-sugar="30%" onclick="selectComboSugar(this, '30%')">30%</button>
                            <button type="button" class="combo-pill-opt" data-sugar="50%" onclick="selectComboSugar(this, '50%')">50%</button>
                            <button type="button" class="combo-pill-opt" data-sugar="70%" onclick="selectComboSugar(this, '70%')">70%</button>
                            <button type="button" class="combo-pill-opt active" data-sugar="100%" onclick="selectComboSugar(this, '100%')">100% (Tiêu chuẩn)</button>
                        </div>
                    </div>

                    <div class="combo-option-block" id="comboIceBlock">
                        <label class="combo-option-label">
                            <span>MỨC ĐÁ ĐỒ UỐNG:</span>
                        </label>
                        <div class="combo-pill-options" id="comboIceOptions">
                            <button type="button" class="combo-pill-opt" data-ice="0%" onclick="selectComboIce(this, '0%')">Không đá</button>
                            <button type="button" class="combo-pill-opt" data-ice="50%" onclick="selectComboIce(this, '50%')">50% đá</button>
                            <button type="button" class="combo-pill-opt active" data-ice="100%" onclick="selectComboIce(this, '100%')">100% (Đá chung)</button>
                        </div>
                    </div>

                    <!-- Ghi chú cho cửa hàng -->
                    <div class="combo-option-block combo-note-block" id="comboNoteBlock">
                        <div class="combo-note-header">
                            <label class="combo-option-label" for="comboModalNote" style="margin-bottom: 0;">
                                <span>GHI CHÚ CHO CỬA HÀNG</span>
                            </label>
                            <span class="combo-note-counter" id="comboNoteCounter">0/200</span>
                        </div>
                        <textarea id="comboModalNote" class="modal-note-input combo-modal-note-input" rows="2" maxlength="200" placeholder="Ví dụ: Đóng gói riêng từng ly, không lấy ống hút..." oninput="handleComboNoteInput(this)"></textarea>
                    </div>
                </div>
            </div>

            <div class="combo-modal-footer">
                <div class="combo-modal-pricing">
                    <span class="combo-modal-sale" id="comboModalSalePrice">0 đ</span>
                    <span class="combo-modal-regular" id="comboModalRegularPrice">0 đ</span>
                    <span class="combo-modal-savings" id="comboModalSavingsBadge">Tiết kiệm 0 đ</span>
                </div>
                <button type="button" id="btnConfirmAddCombo" class="btn-confirm-combo" onclick="confirmAddComboFromModal()">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>Thêm Combo Vào Giỏ</span>
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modalDiv);
}

function openComboCustomizerModal(comboId, editCartItem = null) {
    ensureComboModalInDOM();

    const list = (typeof getStoredCombos === 'function') 
        ? getStoredCombos() 
        : (window.COMBOS_CONFIG || window.DEFAULT_COMBOS || []);
    const combo = list.find(c => c.id === comboId || c.code === comboId);
    if (!combo) return;

    activeModalCombo = combo;
    editingComboCartItemId = editCartItem ? editCartItem.id : null;

    const modal = document.getElementById("comboCustomizerModal");
    if (!modal) {
        if (typeof addComboToCart === 'function') addComboToCart(comboId);
        return;
    }

    // Ẩn badge phân nhóm nếu có
    const badgeEl = document.getElementById("comboModalBadge");
    if (badgeEl) badgeEl.style.display = "none";
    const groupsRowEl = document.getElementById("comboModalGroupsRow");
    if (groupsRowEl) groupsRowEl.style.display = "none";

    const titleEl = document.getElementById("comboModalTitle");
    if (titleEl) titleEl.textContent = combo.name;
    const descEl = document.getElementById("comboModalDesc");
    if (descEl) descEl.textContent = combo.desc;

    const img1 = document.getElementById("comboModalImg1");
    if (img1) img1.src = combo.image;
    const img2 = document.getElementById("comboModalImg2");
    if (img2) img2.src = combo.subImage || (combo.items[1]?.image || combo.image);

    const saleEl = document.getElementById("comboModalSalePrice");
    if (saleEl) saleEl.textContent = formatCurrency(combo.comboPrice);
    const regEl = document.getElementById("comboModalRegularPrice");
    if (regEl) regEl.textContent = formatCurrency(combo.regularTotal);

    const savedAmount = Math.max(0, (combo.regularTotal || 0) - (combo.comboPrice || 0));
    const savingsEl = document.getElementById("comboModalSavingsBadge");
    if (savingsEl) {
        savingsEl.textContent = `Tiết kiệm ${formatCurrency(savedAmount)}`;
    }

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

    // Kiểm tra tồn kho của tất cả thành phần
    const isComboOutOfStock = (combo.items || []).some(item => {
        const s = (typeof getProductStockInfo === 'function') 
            ? getProductStockInfo(item.productId) 
            : { isAvailable: true };
        return !s.isAvailable;
    });

    // Cấu hình đường: khôi phục cấu hình nếu đang chỉnh sửa, hoặc lấy defaultSugar của đồ uống
    if (editCartItem && editCartItem.customOptions?.sugar !== undefined) {
        selectedModalSugar = String(editCartItem.customOptions.sugar);
    } else {
        const drinkItem = combo.items.find(i => typeof isComboItemDrink === 'function' ? isComboItemDrink(i) : true);
        selectedModalSugar = drinkItem?.defaultSugar ?? "100%";
    }

    // Cấu hình đá: khôi phục cấu hình nếu đang chỉnh sửa, hoặc mặc định 100%
    if (editCartItem && editCartItem.customOptions?.ice !== undefined) {
        selectedModalIce = String(editCartItem.customOptions.ice);
    } else {
        const drinkItem = combo.items.find(i => typeof isComboItemDrink === 'function' ? isComboItemDrink(i) : true);
        selectedModalIce = drinkItem?.defaultIce ?? "100%";
    }

    // Cập nhật giao diện nút chọn đường
    document.querySelectorAll("#comboSugarOptions .combo-pill-opt").forEach(btn => {
        const sugar = btn.getAttribute("data-sugar");
        btn.classList.toggle("active", sugar === selectedModalSugar);
    });
    const sugarNote = document.getElementById("comboSugarNote");
    if (sugarNote) {
        sugarNote.textContent = `(Đã chọn ${selectedModalSugar} đường)`;
    }

    // Cập nhật giao diện nút chọn đá
    document.querySelectorAll("#comboIceOptions .combo-pill-opt").forEach(btn => {
        const ice = btn.getAttribute("data-ice");
        btn.classList.toggle("active", ice === selectedModalIce);
    });

    // Cấu hình ghi chú: khôi phục cấu hình nếu đang chỉnh sửa, hoặc reset rỗng
    let existingNote = "";
    if (editCartItem) {
        if (editCartItem.customerNote) {
            existingNote = editCartItem.customerNote;
        } else if (editCartItem.customOptions?.note) {
            existingNote = editCartItem.customOptions.note;
        } else if (editCartItem.note && !editCartItem.note.startsWith("Gồm:")) {
            existingNote = editCartItem.note;
        }
    }
    const noteInput = document.getElementById("comboModalNote");
    if (noteInput) {
        noteInput.value = existingNote;
    }
    const noteCounter = document.getElementById("comboNoteCounter");
    if (noteCounter) {
        noteCounter.textContent = `${existingNote.length}/200`;
    }

    // Cập nhật nút submit (Thêm mới hay Cập nhật)
    const confirmBtn = document.getElementById("btnConfirmAddCombo");
    if (confirmBtn) {
        const spanText = confirmBtn.querySelector("span");
        if (isComboOutOfStock) {
            confirmBtn.disabled = true;
            confirmBtn.classList.add("disabled");
            if (spanText) spanText.textContent = "Thành phần tạm hết hàng";
        } else {
            confirmBtn.disabled = false;
            confirmBtn.classList.remove("disabled");
            if (spanText) {
                spanText.textContent = editCartItem ? "Cập nhật Combo" : "Thêm Combo Vào Giỏ";
            }
        }
    }

    modal.style.display = "flex";
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
}

function handleComboNoteInput(el) {
    if (!el) return;
    if (el.value.length > 200) {
        el.value = el.value.slice(0, 200);
    }
    const counter = document.getElementById("comboNoteCounter");
    if (counter) {
        counter.textContent = `${el.value.length}/200`;
    }
}

function closeComboCustomizerModal() {
    const modal = document.getElementById("comboCustomizerModal");
    if (modal) {
        modal.style.display = "none";
        modal.classList.remove("active");
    }
    const noteInput = document.getElementById("comboModalNote");
    if (noteInput) noteInput.value = "";
    const noteCounter = document.getElementById("comboNoteCounter");
    if (noteCounter) noteCounter.textContent = "0/200";
    document.body.style.overflow = "";
    activeModalCombo = null;
    editingComboCartItemId = null;
}

function selectComboSugar(btn, sugar) {
    selectedModalSugar = sugar;
    document.querySelectorAll("#comboSugarOptions .combo-pill-opt").forEach(b => {
        b.classList.toggle("active", b === btn || b.getAttribute("data-sugar") === sugar);
    });
    const sugarNote = document.getElementById("comboSugarNote");
    if (sugarNote) {
        sugarNote.textContent = `(Đã chọn ${sugar} đường)`;
    }
}

function selectComboIce(btn, ice) {
    selectedModalIce = ice;
    document.querySelectorAll("#comboIceOptions .combo-pill-opt").forEach(b => {
        b.classList.toggle("active", b === btn || b.getAttribute("data-ice") === ice);
    });
}

function confirmAddComboFromModal() {
    if (!activeModalCombo) return;

    // Kiểm tra tồn kho thành phần
    if (typeof getProductStockInfo === 'function') {
        for (const it of activeModalCombo.items) {
            const stockInfo = getProductStockInfo(it.productId);
            if (!stockInfo.isAvailable || stockInfo.stock <= 0) {
                if (typeof showToast === 'function') {
                    showToast(`Món "${it.name}" trong combo tạm hết hàng.`, "error");
                }
                return;
            }
        }
    }

    const sugarVal = selectedModalSugar ?? "100%";
    const iceVal = selectedModalIce ?? "100%";
    const noteVal = (document.getElementById("comboModalNote")?.value || "").trim().slice(0, 200);

    if (editingComboCartItemId) {
        let cart = typeof getCart === 'function' ? getCart() : [];
        const editIndex = cart.findIndex(i => i.id === editingComboCartItemId);
        if (editIndex > -1) {
            // Xây dựng mô tả các món và mức đường/đá (chỉ áp dụng đường/đá cho đồ uống)
            const itemsDesc = activeModalCombo.items.map(i => {
                let optStr = [];
                if (i.size && i.size !== 'standard') optStr.push(`Size ${i.size}`);
                if (typeof isComboItemDrink === 'function' ? isComboItemDrink(i) : true) {
                    if (sugarVal) optStr.push(`${sugarVal} đường`);
                    if (iceVal) optStr.push(`${iceVal} đá`);
                }
                return optStr.length ? `${i.name} (${optStr.join(', ')})` : i.name;
            }).join(" + ");

            // Kiểm tra xem trong giỏ đã có combo khác cùng cấu hình đường/đá VÀ cùng ghi chú chưa
            const duplicateIndex = cart.findIndex((c, idx) => {
                if (idx === editIndex) return false;
                if (!c.isCombo || (c.comboId !== activeModalCombo.id && c.productId !== activeModalCombo.id)) return false;
                const cSugar = c.customOptions?.sugar ?? "100%";
                const cIce = c.customOptions?.ice ?? "100%";
                const cNote = (c.customerNote !== undefined ? c.customerNote : (c.note && !c.note.startsWith("Gồm:") ? c.note : (c.customOptions?.note || ""))).trim();
                return cSugar === sugarVal && cIce === iceVal && cNote === noteVal;
            });

            if (duplicateIndex > -1) {
                // Gộp dòng nếu sửa thành cùng cấu hình và cùng ghi chú
                const curQty = cart[duplicateIndex].quantity || 1;
                const editQty = cart[editIndex].quantity || 1;
                const mergedQty = Math.min(10, curQty + editQty);
                cart[duplicateIndex].quantity = mergedQty;
                cart[duplicateIndex].totalPrice = cart[duplicateIndex].unitPrice * mergedQty;
                cart.splice(editIndex, 1);
                if (typeof saveCart === 'function') saveCart(cart);
                if (typeof showToast === 'function') {
                    showToast("Đã gộp combo vào dòng có cùng tùy chọn trong giỏ hàng!", "success");
                }
            } else {
                // Cập nhật cấu hình trên chính dòng đang sửa (hỗ trợ sửa hoặc xóa ghi chú)
                cart[editIndex].customOptions = {
                    sugar: sugarVal,
                    ice: iceVal,
                    note: noteVal
                };
                cart[editIndex].comboDesc = `Gồm: ${itemsDesc}`;
                cart[editIndex].note = noteVal;
                cart[editIndex].customerNote = noteVal;
                cart[editIndex].totalPrice = cart[editIndex].unitPrice * (cart[editIndex].quantity || 1);
                if (typeof saveCart === 'function') saveCart(cart);
                if (typeof showToast === 'function') {
                    showToast(`Đã cập nhật tùy chọn cho "${activeModalCombo.name}"!`, "success");
                }
            }

            closeComboCustomizerModal();
            if (typeof editOriginWasDrawer !== 'undefined' && editOriginWasDrawer && typeof openMiniCart === 'function') {
                openMiniCart();
            }
            if (typeof renderCartPage === 'function') {
                renderCartPage();
            }
            return;
        }
    }

    // Thêm mới combo vào giỏ
    if (typeof addComboToCart === 'function') {
        addComboToCart(activeModalCombo.id, {
            sugar: sugarVal,
            ice: iceVal,
            note: noteVal,
            customerNote: noteVal
        });
    }
    closeComboCustomizerModal();
}

if (typeof window !== 'undefined') {
    window.openComboCustomizerModal = openComboCustomizerModal;
    window.closeComboCustomizerModal = closeComboCustomizerModal;
    window.selectComboSugar = selectComboSugar;
    window.selectComboIce = selectComboIce;
    window.handleComboNoteInput = handleComboNoteInput;
    window.confirmAddComboFromModal = confirmAddComboFromModal;
    window.renderCombos = renderCombos;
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
