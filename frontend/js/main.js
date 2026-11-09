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
    initBannerSlider();
    renderSidebarCategories();
    renderBestsellers();
    renderNewArrivals();

    initCatalogFilterBar();
    syncCatalogStateFromUrl();
    renderMainProducts(catalogFilterState.category);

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

    // Chuyển danh mục thì xóa từ khóa tìm kiếm để không sót món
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

    // Lấy danh mục từ query param (?cat=...)
    const catParam = params.get("cat");
    if (catParam) {
        const canonicalCat = catParam === "binh-giu-nhiet" ? "phu-kien-reve" : catParam;
        if (CATEGORIES.some(c => c.id === canonicalCat)) {
            catalogFilterState.category = canonicalCat;
            activeCategory = canonicalCat;
        }
    }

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
    // Bắt sự kiện click để điều hướng client-side router
    document.addEventListener("click", (e) => {
        const link = e.target.closest("a");
        if (!link) return;

        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("http")) return;

        // Các route trang riêng biệt: chuyển trang bình thường
        if (href.startsWith("/gio-hang") || href.startsWith("/thanh-toan") || href.startsWith("/dang-nhap") || href.startsWith("/dang-ky") || href.startsWith("/tai-khoan")) {
            return; // Let standard navigation handle full page transitions
        }

        // Các route SPA trên trang chủ: cập nhật URL không tải lại trang
        if (href === "/" || href.startsWith("/thuc-don") || href.startsWith("/san-pham") || href.startsWith("/phu-kien-reve")) {
            e.preventDefault();
            navigateTo(href);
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

    // Chi tiết món: /san-pham/:slug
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

    // Chi tiết phụ kiện: /phu-kien-reve/:slug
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

    // Đóng modal nếu route không phải xem chi tiết
    const modal = document.getElementById("quickViewModal");
    if (modal && modal.classList.contains("active")) {
        closeQuickView(false);
    }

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

    // Toàn bộ thực đơn: /thuc-don
    if (cleanPath === '/thuc-don') {
        selectCategory(catalogFilterState.category, false);
        updateNavActive('/thuc-don/');
        return;
    }

    // Trang chủ: / (mặc định hiện tất cả)
    if (cleanPath === '/' || cleanPath === '') {
        selectCategory(catalogFilterState.category, false);
        updateNavActive('/');
    }
}
