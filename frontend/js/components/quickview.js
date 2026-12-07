/**
 * Modal Quick View - Xem nhanh và tùy biến món
 */

var currentModalProduct = null;
var editingCartItemId = null;
var editOriginWasDrawer = false;

function getSelectedModalVariant() {
    if (!currentModalProduct || !currentModalProduct.variants || !currentModalProduct.variants.length) {
        return null;
    }
    const variants = currentModalProduct.variants;

    if (currentModalProduct.hasColor) {
        const checkedColor = document.querySelector('input[name="modal_color"]:checked');
        if (checkedColor) {
            const found = variants.find(v => v.color === checkedColor.value || v.id === checkedColor.dataset.variantId || v.id === checkedColor.value);
            if (found) return found;
        }
    }

    if (currentModalProduct.hasCapacity) {
        const checkedCap = document.querySelector('input[name="modal_capacity"]:checked');
        if (checkedCap) {
            const found = variants.find(v => v.capacity === checkedCap.value || v.id === checkedCap.dataset.variantId || v.id === checkedCap.value);
            if (found) return found;
        }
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
    if (decBtn) {
        decBtn.classList.toggle("disabled", qty <= 1);
        decBtn.setAttribute("aria-disabled", qty <= 1 ? "true" : "false");
    }
    if (incBtn) {
        incBtn.classList.toggle("disabled", qty >= maxQty);
        incBtn.setAttribute("aria-disabled", qty >= maxQty ? "true" : "false");
    }
}

function changeModalProductQty(delta) {
    const qtyInput = document.getElementById("modalQtyInput");
    if (!qtyInput) return;
    const maxQty = getModalMaxQty();
    let current = parseInt(qtyInput.value) || 1;

    if (delta > 0 && current >= maxQty) {
        if (typeof showToast === 'function') {
            showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
        }
        updateModalQtyControls(current);
        return;
    }
    if (delta < 0 && current <= 1) {
        if (typeof showToast === 'function') {
            showToast("Số lượng sản phẩm tối thiểu là 1.", "info");
        }
        updateModalQtyControls(current);
        return;
    }

    let next = current + delta;
    if (next < 1) next = 1;
    if (next > maxQty) next = maxQty;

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
            if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1.", "info");
        }
        val = 1;
    } else if (val > maxQty) {
        if (typeof showToast === 'function') showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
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
            const m = document.getElementById("quickViewModal");
            if (m && m.classList.contains("active")) {
                closeQuickView(true);
            }
        }
    });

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

    const submitBtn = document.getElementById("modalAddToCartBtn");
    if (submitBtn) {
        submitBtn.onclick = handleModalAddToCart;
    }
}

function openEditCartItem(cartItemId) {
    const cart = typeof getCart === 'function' ? getCart() : [];
    const item = cart.find(i => i.id === cartItemId);
    if (!item) return;

    const drawer = document.getElementById("miniCartDrawer");
    editOriginWasDrawer = Boolean(drawer && drawer.classList.contains("active"));
    if (editOriginWasDrawer && typeof closeMiniCart === 'function') {
        closeMiniCart();
    }

    // Nếu là combo, mở popup tùy chỉnh combo để chỉnh sửa
    if (item.isCombo) {
        if (typeof openComboCustomizerModal === 'function') {
            openComboCustomizerModal(item.comboId, item);
        }
        return;
    }

    const product = typeof getProductById === 'function' ? getProductById(item.productId) : null;
    if (!product) return;

    openQuickView(product.id, false, item);
}

/* ==========================================================================
   Hàm phụ trợ Quick View: Định dạng mô tả, mô tả ngắn và ghi chú
   ========================================================================== */
function getProductShortDescription(desc) {
    if (!desc) return '';
    // Loại bỏ thẻ HTML trước khi trích xuất dòng tóm tắt (FE-05B.5)
    const plain = typeof window.stripHtml === 'function'
        ? window.stripHtml(desc)
        : desc.replace(/<[^>]*>/g, '').trim();
    const lines = plain.split('\n').map(l => l.trim()).filter(Boolean);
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

    // Nếu là nội dung HTML từ bộ soạn thảo Rich Text Editor (FE-05B.5)
    if (typeof window.isHtmlString === 'function' && window.isHtmlString(desc)) {
        if (typeof window.sanitizeProductHtml === 'function') {
            return window.sanitizeProductHtml(desc);
        }
        return desc;
    }

    // Tương thích ngược: Phân tích mô tả văn bản thuần cũ theo cấu trúc dòng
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
    const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
    if (isEn) {
        return {
            title: 'ORDER NOTES',
            placeholder: 'E.g., Less sugar, less ice, takeaway packaging...'
        };
    }

    if (!product) {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
            placeholder: 'Ví dụ: Ít đường, ít đá, đóng gói mang đi...'
        };
    }
    const cat = product.category;
    if (cat === 'ca-phe' || cat === 'tra') {
        return {
            title: 'GHI CHÚ CHO CỬA HÀNG',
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

function _resolveQuickViewToppingsList(product) {
    const rawAllowed = Array.isArray(product?.allowedToppings) ? product.allowedToppings : [];
    let sourceToppings = Array.isArray(window.COMMON_TOPPINGS) ? window.COMMON_TOPPINGS : (typeof COMMON_TOPPINGS !== 'undefined' ? COMMON_TOPPINGS : []);
    try {
        if (window.ReveSession?.mode !== 'INTEGRATED' && typeof localStorage !== 'undefined') {
            const stored = localStorage.getItem('reve_admin_toppings');
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed) && parsed.length > 0) sourceToppings = parsed;
            }
        }
    } catch (e) {}
    if (rawAllowed.length > 0 && typeof rawAllowed[0] === 'object' && rawAllowed[0] !== null) {
        return rawAllowed
            .filter(t => t && t.is_active !== false && t.status !== 'INACTIVE')
            .map(t => ({ id: String(t.id), name: t.name, price: Number(t.price || 0), image: t.image || '' }));
    }
    const allowedIds = rawAllowed.map(x => String(x));
    return sourceToppings
        .filter(t => t && allowedIds.includes(String(t.id)) && t.status !== 'INACTIVE')
        .map(t => ({ id: String(t.id), name: t.name, price: Number(t.price || 0), image: t.image || '' }));
}

function openQuickView(productIdentifier, pushState = true, cartItemToEdit = null, skipDetailFetch = false) {
    const product = (typeof productIdentifier === 'object' && productIdentifier !== null)
        ? productIdentifier
        : (typeof productIdentifier === "number" || !isNaN(Number(productIdentifier))
            ? getProductById(productIdentifier)
            : getProductBySlug(productIdentifier));

    if (!product) return;

    currentModalProduct = product;
    editingCartItemId = cartItemToEdit ? cartItemToEdit.id : null;

    if (!skipDetailFetch && window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiGetProductDetail === 'function') {
        const selBranch = typeof window.getSelectedBranch === 'function' ? window.getSelectedBranch() : null;
        window.apiGetProductDetail(product.id, selBranch?.id).then(detail => {
            if (!detail || !detail.id) return;
            const enriched = {
                ...product,
                ...detail,
                skus: Array.isArray(detail.skus) ? detail.skus : product.skus,
                allowedToppings: Array.isArray(detail.allowedToppings) ? detail.allowedToppings : product.allowedToppings
            };
            if (Array.isArray(enriched.skus) && enriched.skus.length) {
                enriched.sizes = enriched.skus.map(s => ({
                    id: s.size_code || s.display_label || s.variant_label || String(s.id),
                    skuId: s.id,
                    skuCode: s.sku_code,
                    name: s.display_label || s.variant_label || s.size_code || 'Tiêu chuẩn',
                    price: Number(s.price ?? s.effective_price ?? s.selling_price ?? enriched.basePrice ?? enriched.price ?? 0)
                }));
            }
            if (typeof window !== 'undefined' && window.__REVE_LIVE_PRODUCTS_MAP) {
                window.__REVE_LIVE_PRODUCTS_MAP.set(String(enriched.id), enriched);
            }
            if (currentModalProduct && Number(currentModalProduct.id) === Number(enriched.id)) {
                openQuickView(enriched, false, cartItemToEdit, true);
            }
        }).catch(() => {});
    }

    const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
    const displayName = typeof tProductName === 'function' ? tProductName(product.slug, product.name) : product.name;

    // Cập nhật chữ trên nút thêm/sửa món
    const addBtnText = document.getElementById("modalAddBtnText");
    if (addBtnText) {
        if (cartItemToEdit) {
            addBtnText.textContent = isEn ? "Update Cart" : "Cập nhật giỏ hàng";
        } else {
            addBtnText.textContent = isEn ? "Add to Cart" : "Thêm vào giỏ hàng";
        }
    }

    // Cột trái: Ảnh, tên món, danh mục và mô tả ngắn
    const imgEl = document.getElementById("modalProductImg");
    if (imgEl) {
        const safeImg = (product.image && String(product.image) !== 'null') ? product.image : '';
        if (safeImg) { imgEl.src = safeImg; imgEl.style.display = ''; }
        else { imgEl.removeAttribute('src'); imgEl.style.display = 'none'; }
        imgEl.alt = displayName;
    }
    const nameEl = document.getElementById("modalProductName");
    if (nameEl) {
        nameEl.textContent = displayName;
    }

    // Tiêu đề mô tả sản phẩm cột trái
    const descTitleSpan = document.querySelector("#modalSectionDescription .modal-section-title span");
    if (descTitleSpan) {
        descTitleSpan.textContent = isEn ? "PRODUCT DESCRIPTION" : "MÔ TẢ SẢN PHẨM";
    }

    // Cấu hình tùy chọn theo nhóm món
    const config = typeof getProductOptionsConfig === "function"
        ? getProductOptionsConfig(product)
        : { isDrink: true, hasSize: true, hasSugar: true, hasIce: true, hasTopping: true };

    const metaBadgeEl = document.getElementById("modalProductMetaBadge");

    // Hiển thị toàn bộ MÔ TẢ SẢN PHẨM ở cột bên trái dưới ảnh và tên món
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

    // Chỉ hiện tag danh mục, không hiện nhãn quy cách ở đây
    if (metaBadgeEl) {
        const metaParts = [];

        // Hiển thị trạng thái tồn kho (Còn hàng / Hết hàng)
        const stockInfo = (typeof getProductStockInfo === 'function')
            ? getProductStockInfo(product.id)
            : { isAvailable: true, stock: 20, status: 'ACTIVE' };
        const isOutOfStock = !stockInfo.isAvailable;
        const isInactive = stockInfo.status === 'INACTIVE';

        metaParts.push(`
            <span class="quickview-stock-badge ${isOutOfStock ? 'out-of-stock' : 'in-stock'}">
                <span>${isInactive ? 'Ngừng kinh doanh' : (isOutOfStock ? 'Hết hàng' : 'Còn hàng')}</span>
            </span>
        `);

        const fsItem = typeof getFlashSaleItem === 'function' ? getFlashSaleItem(product.id) : null;
        if (fsItem) {
            metaParts.push(`<span class="flash-sale-modal-badge" style="display:inline-flex; align-items:center; gap:4px; font-size:12px; font-weight:700; color:#fff; background:var(--color-primary); padding:3px 10px; border-radius:var(--radius-full);"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg> Flash Sale -${fsItem.discountPercent}%</span>`);
        }
        if (config.isAccessory && product.collectionName) {
            metaParts.push(`<span class="accessory-collection-tag" style="display:inline-flex; align-items:center; gap:4px; font-size:11.5px; font-weight:700; color:var(--color-primary); background:var(--color-primary-light); padding:2px 8px; border-radius:var(--radius-full);"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ${escapeHTML(product.collectionName)}</span>`);
        }
        metaBadgeEl.innerHTML = metaParts.join(" ");
        metaBadgeEl.style.display = metaParts.length > 0 ? "block" : "none";
    }

    // Reset các trường chọn
    const qtyInput = document.getElementById("modalQtyInput");
    const decBtn = document.getElementById("modalQtyDecrease");
    const incBtn = document.getElementById("modalQtyIncrease");
    const submitBtn = document.getElementById("modalAddToCartBtn");

    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(product.id)
        : { isAvailable: true, stock: 20, status: 'ACTIVE' };
    const isOutOfStock = !stockInfo.isAvailable;
    const isInactive = stockInfo.status === 'INACTIVE';

    if (isOutOfStock) {
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.classList.add("disabled");
        }
        if (addBtnText) {
            addBtnText.textContent = isInactive ? "Ngừng kinh doanh" : "Tạm hết hàng";
        }
        if (qtyInput) {
            qtyInput.value = 0;
            qtyInput.disabled = true;
        }
        if (decBtn) {
            decBtn.classList.add("disabled");
            decBtn.disabled = true;
        }
        if (incBtn) {
            incBtn.classList.add("disabled");
            incBtn.disabled = true;
        }
    } else {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove("disabled");
        }
        if (qtyInput) {
            qtyInput.disabled = false;
        }
        if (decBtn) decBtn.disabled = false;
        if (incBtn) incBtn.disabled = false;
        const initialQty = cartItemToEdit ? (cartItemToEdit.quantity || 1) : 1;
        if (qtyInput) qtyInput.value = initialQty;
        updateModalQtyControls(initialQty);
    }

    // Tiêu đề và placeholder ghi chú theo từng nhóm món
    const noteConfig = getNoteConfigByProduct(product);
    const noteTitleEl = document.getElementById("modalNoteTitle");
    if (noteTitleEl) noteTitleEl.textContent = noteConfig.title;
    const noteInput = document.getElementById("modalNote");
    if (noteInput) {
        noteInput.placeholder = noteConfig.placeholder;
        noteInput.value = cartItemToEdit ? (cartItemToEdit.note || "") : "";
    }

    // Khối các tùy chọn
    const capacitySection = document.getElementById("modalSectionCapacity");
    const colorSection = document.getElementById("modalSectionColor");
    const tempSection = document.getElementById("modalSectionTemp");
    const sizeSection = document.getElementById("modalSectionSize");
    const sugarSection = document.getElementById("modalSectionSugar");
    const iceSection = document.getElementById("modalSectionIce");
    const toppingSection = document.getElementById("modalSectionTopping");

    if (config.isAccessory) {
        // Phụ kiện: không có size, đường, đá, topping
        if (tempSection) tempSection.style.display = "none";
        if (sizeSection) sizeSection.style.display = "none";
        if (sugarSection) sugarSection.style.display = "none";
        if (iceSection) iceSection.style.display = "none";
        if (toppingSection) toppingSection.style.display = "none";

        // Dung tích / Quy cách phụ kiện
        const capacityContainer = document.getElementById("modalCapacityOptions");
        if (capacitySection && capacityContainer) {
            const capTitle = capacitySection.querySelector('.option-group-title span');
            if (capTitle) capTitle.textContent = product.subCategory === 'tui-tote' ? "KÍCH THƯỚC" : "DUNG TÍCH";

            if (product.variants && product.variants.length > 0) {
                const selectedCapacity = cartItemToEdit ? cartItemToEdit.capacity : product.variants[0].capacity;
                capacityContainer.innerHTML = product.variants.map((v, idx) => {
                    const vStock = (typeof v.stock === 'number') ? v.stock : 20;
                    const vOutOfStock = vStock <= 0;
                    const isChecked = !vOutOfStock && (v.capacity === selectedCapacity || (idx === 0 && !selectedCapacity));
                    const disabledAttr = vOutOfStock ? 'disabled="disabled"' : '';
                    const disabledClass = vOutOfStock ? 'is-disabled' : '';
                    const stockLabel = vOutOfStock ? ' (Hết hàng)' : '';
                    return `
                        <label class="modal-spec-pill ${disabledClass}" for="modalCap_${v.id}">
                            <input type="radio" id="modalCap_${v.id}" name="modal_capacity" value="${v.capacity}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${vStock}" ${isChecked ? "checked" : ""} ${disabledAttr}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.capacity)}${stockLabel}</span>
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

        // Màu sắc: chỉ hiện nếu món có tùy chọn màu (như Túi Tote)
        const colorContainer = document.getElementById("modalColorOptions");
        if (colorSection && colorContainer) {
            if (config.hasColor && product.variants && product.variants.length > 0) {
                const selectedColor = cartItemToEdit ? cartItemToEdit.color : product.variants[0].color;
                colorContainer.innerHTML = product.variants.map((v, idx) => {
                    const vStock = (typeof v.stock === 'number') ? v.stock : 20;
                    const vOutOfStock = vStock <= 0;
                    const isChecked = !vOutOfStock && (v.color === selectedColor || (idx === 0 && !selectedColor));
                    const disabledAttr = vOutOfStock ? 'disabled="disabled"' : '';
                    const disabledClass = vOutOfStock ? 'is-disabled' : '';
                    const stockLabel = vOutOfStock ? ' (Hết hàng)' : '';
                    return `
                        <label class="modal-spec-pill ${disabledClass}" for="modalColor_${v.id}">
                            <input type="radio" id="modalColor_${v.id}" name="modal_color" value="${v.color}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${vStock}" ${isChecked ? "checked" : ""} ${disabledAttr}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.color)}${stockLabel}</span>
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
        // Cà phê đóng gói / Bột Matcha: không có size, đường, đá, topping
        if (tempSection) tempSection.style.display = "none";
        if (sizeSection) sizeSection.style.display = "none";
        if (sugarSection) sugarSection.style.display = "none";
        if (iceSection) iceSection.style.display = "none";
        if (toppingSection) toppingSection.style.display = "none";
        if (colorSection) colorSection.style.display = "none";

        // Dung tích / Quy cách phụ kiện
        const capacityContainer = document.getElementById("modalCapacityOptions");
        if (capacitySection && capacityContainer) {
            const capTitle = capacitySection.querySelector('.option-group-title span');
            if (capTitle) capTitle.textContent = "QUY CÁCH";

            if (product.variants && product.variants.length > 0) {
                const selectedCapacity = cartItemToEdit ? cartItemToEdit.capacity : product.variants[0].capacity;
                capacityContainer.innerHTML = product.variants.map((v, idx) => {
                    const vStock = (typeof v.stock === 'number') ? v.stock : 20;
                    const vOutOfStock = vStock <= 0;
                    const isChecked = !vOutOfStock && (v.capacity === selectedCapacity || (idx === 0 && !selectedCapacity));
                    const disabledAttr = vOutOfStock ? 'disabled="disabled"' : '';
                    const disabledClass = vOutOfStock ? 'is-disabled' : '';
                    const stockLabel = vOutOfStock ? ' (Hết hàng)' : '';
                    return `
                        <label class="modal-spec-pill ${disabledClass}" for="modalCap_${v.id}">
                            <input type="radio" id="modalCap_${v.id}" name="modal_capacity" value="${v.capacity}" data-variant-id="${v.id}" data-price="${v.price}" data-stock="${vStock}" ${isChecked ? "checked" : ""} ${disabledAttr}>
                            <span class="pill-spec-body">
                                <span class="spec-name">${escapeHTML(v.capacity)}${stockLabel}</span>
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
        if (sizeSection) {
            sizeSection.style.display = config.hasSize ? "block" : "none";
            const titleSpan = sizeSection.querySelector('.option-group-title span');
            if (titleSpan) titleSpan.textContent = isEn ? "SIZE" : "SIZE";
        }
        if (sugarSection) {
            sugarSection.style.display = config.hasSugar ? "block" : "none";
            const titleSpan = sugarSection.querySelector('.option-group-title span');
            if (titleSpan) titleSpan.textContent = isEn ? "SUGAR" : "ĐƯỜNG";
        }
        if (iceSection) {
            iceSection.style.display = config.hasIce ? "block" : "none";
            const titleSpan = iceSection.querySelector('.option-group-title span');
            if (titleSpan) titleSpan.textContent = isEn ? "ICE" : "ĐÁ";
        }
        if (toppingSection) {
            toppingSection.style.display = config.hasTopping ? "block" : "none";
            const titleSpan = toppingSection.querySelector('.option-group-title span');
            if (titleSpan) titleSpan.textContent = isEn ? "TOPPINGS" : "TOPPING THÊM";
        }

        // Chọn nhiệt độ (Nóng / Đá nếu có)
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
                    const imgCand = selectedTemp === "Nóng" ? (product.imageHot || product.image) : (product.imageIce || product.image);
                    if (imgCand && String(imgCand) !== 'null') { modalImg.src = imgCand; modalImg.style.display = ''; }
                    else { modalImg.removeAttribute('src'); modalImg.style.display = 'none'; }
                }
                if (selectedTemp === "Nóng" && iceSection) {
                    iceSection.style.display = "none";
                }
            } else {
                tempSection.style.display = "none";
            }
        }

        // Chọn size (S/M/L hoặc M/L tùy món)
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

        // Mức đường (mặc định 100%)
        const sugarContainer = document.getElementById("modalSugarOptions");
        if (sugarContainer) {
            if (config.hasSugar) {
                const selectedSugar = cartItemToEdit ? cartItemToEdit.sugar : "100%";
                sugarContainer.innerHTML = SWEETNESS_LEVELS.map((sugar, idx) => {
                    const isChecked = sugar === selectedSugar;
                    const labelText = (sugar === "0%" || sugar === "0") ? "Không đường" : sugar;
                    return `
                        <label class="modal-pill-radio" for="modalSugar_${idx}">
                            <input type="radio" id="modalSugar_${idx}" name="modal_sugar" value="${sugar}" ${isChecked ? "checked" : ""}>
                            <span>${labelText}</span>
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

        // Mức đá (mặc định 100%, ẩn nếu là món Nóng)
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

        // Danh sách topping kèm theo đồ uống
        const toppingContainer = document.getElementById("modalToppingOptions");
        if (toppingContainer) {
            modalToppingPortions = {};
            const toppingsToRender = _resolveQuickViewToppingsList(product);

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

    // Mô tả sản phẩm đã được hiển thị đồng bộ ở cột bên trái

    // Tính lại tổng tiền
    recalculateModalPrice();

    // Mở modal và mở rộng kích thước cho sản phẩm có mô tả dài (Cà phê đóng gói / Bột Matcha)
    const isLongDesc = (product.category === 'ca-phe-dong-goi' || product.category === 'bot-matcha' || (product.description && product.description.length > 250));
    const modal = document.getElementById("quickViewModal");
    const overlay = document.getElementById("quickViewOverlay");
    if (modal && overlay) {
        if (isLongDesc) {
            modal.classList.add("modal-wide");
        } else {
            modal.classList.remove("modal-wide");
        }
        modal.classList.toggle("modal-compact", product.category === "banh-ngot");
        modal.classList.add("active");
        overlay.classList.add("active");
        document.body.classList.add("overflow-hidden");
    }

    // Cập nhật đường dẫn URL nếu cần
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
        modal.classList.remove("modal-wide");
        modal.classList.remove("modal-compact");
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
            _resolveQuickViewToppingsList(currentModalProduct).forEach(t => {
                const portions = Math.max(0, parseInt(modalToppingPortions[t.id]) || 0);
                if (portions > 0) {
                    toppingsTotal += ((Number(t.price) || 0) * portions);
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

    // Cập nhật trạng thái nút thêm theo tồn kho
    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(currentModalProduct.id)
        : { isAvailable: true, stock: 20, status: 'ACTIVE' };
    const selectedVariant = (config.isAccessory || config.isPackaged) ? getSelectedModalVariant() : null;
    const isVariantOut = Boolean(selectedVariant && typeof selectedVariant.stock === 'number' && selectedVariant.stock <= 0);
    const isTotalOut = !stockInfo.isAvailable || stockInfo.stock <= 0 || isVariantOut;

    const submitBtn = document.getElementById("modalAddToCartBtn");
    const addBtnText = document.getElementById("modalAddBtnText");
    if (submitBtn) {
        if (isTotalOut) {
            submitBtn.disabled = true;
            submitBtn.classList.add("disabled");
            if (addBtnText) addBtnText.textContent = stockInfo.status === 'INACTIVE' ? "Ngừng kinh doanh" : "Tạm hết hàng";
        } else {
            submitBtn.disabled = false;
            submitBtn.classList.remove("disabled");
            if (addBtnText) addBtnText.textContent = editingCartItemId ? "Cập nhật giỏ hàng" : "Thêm vào giỏ hàng";
        }
    }
}

function handleModalAddToCart() {
    if (!currentModalProduct) return;

    // Kiểm tra tồn kho trước khi thêm hoặc cập nhật
    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(currentModalProduct.id)
        : { isAvailable: true, stock: 20, status: 'ACTIVE' };
    if (!stockInfo.isAvailable || stockInfo.stock <= 0) {
        if (typeof showToast === 'function') {
            showToast(stockInfo.status === 'INACTIVE' ? "Sản phẩm đã ngừng kinh doanh." : "Sản phẩm hiện đang tạm hết hàng.", "error");
        }
        return;
    }

    const config = typeof getProductOptionsConfig === "function"
        ? getProductOptionsConfig(currentModalProduct)
        : { isDrink: true, hasSize: true, hasSugar: true, hasIce: true, hasTopping: true };

    const maxQty = getModalMaxQty();
    const qtyInput = document.getElementById("modalQtyInput");
    let quantity = parseInt(qtyInput ? qtyInput.value : 1);
    if (isNaN(quantity) || quantity < 1) quantity = 1;
    if (quantity > maxQty) quantity = maxQty;
    const note = (document.getElementById("modalNote")?.value || "").trim();

    // Xử lý thêm vào giỏ cho Phụ kiện & Hàng đóng gói
    if (config.isAccessory || config.isPackaged) {
        const variant = getSelectedModalVariant() || (currentModalProduct.variants ? currentModalProduct.variants[0] : null);
        if (variant && typeof variant.stock === 'number' && variant.stock <= 0) {
            if (typeof showToast === 'function') {
                showToast("Quy cách đã chọn tạm hết hàng.", "error");
            }
            return;
        }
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

                // Kiểm tra món đã có trong giỏ cùng quy cách chưa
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

    // Xử lý thêm vào giỏ cho Đồ uống & Bánh ngọt
    let tempVal = null;
    if (currentModalProduct.isHot) {
        tempVal = "Nóng";
    } else if (currentModalProduct.hasHotAndIce) {
        const checkedTemp = document.querySelector('input[name="modal_temp"]:checked');
        tempVal = checkedTemp ? checkedTemp.value : "Đá";
    }

    let sizeId = null;
    let sizeName = null;
    let fsItem = typeof getFlashSaleItem === 'function' ? getFlashSaleItem(currentModalProduct.id) : null;
    let basePrice = fsItem ? Number(fsItem.salePrice) : (Number(currentModalProduct.price) || 0);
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
        _resolveQuickViewToppingsList(currentModalProduct).forEach(t => {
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
        });
    }

    const unitPrice = Math.max(0, basePrice + toppingsTotal);

    const chosenImage = (tempVal === "Nóng" && currentModalProduct.imageHot)
        ? currentModalProduct.imageHot
        : (currentModalProduct.imageIce || currentModalProduct.image);

    // Đang sửa món: cập nhật tại chỗ hoặc gộp nếu trùng cấu hình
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

            // Kiểm tra nếu sửa xong trùng với món khác đã có trong giỏ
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

    const matchedSku = Array.isArray(currentModalProduct.skus) && currentModalProduct.skus.length
        ? (currentModalProduct.skus.find(s => String(s.size_code || s.variant_label || s.id) === String(sizeId)) || currentModalProduct.skus[0])
        : null;
    const selBranch = typeof window.getSelectedBranch === 'function' ? window.getSelectedBranch() : null;

    addToCart({
        productId: currentModalProduct.id,
        productSkuId: matchedSku ? matchedSku.id : (currentModalProduct.productSkuId || null),
        branchId: selBranch ? selBranch.id : null,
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
   Tìm kiếm trên header
   ========================================================================== */

// Xuất hàm ra global window
if (typeof window !== 'undefined') {
    window.getSelectedModalVariant = getSelectedModalVariant;
    window.getModalMaxQty = getModalMaxQty;
    window.updateModalQtyControls = updateModalQtyControls;
    window.changeModalProductQty = changeModalProductQty;
    window.handleModalQtyInput = handleModalQtyInput;
    window.handleModalQtyBlur = handleModalQtyBlur;
    window.initQuickViewModal = initQuickViewModal;
    window.openEditCartItem = openEditCartItem;
    window.getProductShortDescription = getProductShortDescription;
    window.formatProductDescriptionHTML = formatProductDescriptionHTML;
    window.getNoteConfigByProduct = getNoteConfigByProduct;
    window.openQuickView = openQuickView;
    window.updateToppingPortionUI = updateToppingPortionUI;
    window.changeToppingPortion = changeToppingPortion;
    window.handleToppingPortionInput = handleToppingPortionInput;
    window.handleToppingPortionBlur = handleToppingPortionBlur;
    window.closeQuickView = closeQuickView;
    window.recalculateModalPrice = recalculateModalPrice;
    window.handleModalAddToCart = handleModalAddToCart;
}
