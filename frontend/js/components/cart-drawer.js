/**
 * Mini Cart Drawer (ngăn kéo giỏ hàng bên phải)
 * Quản lý mở/đóng drawer và render danh sách món nhanh
 */

function renderMiniCart() {
    const listEl = document.getElementById("miniCartList");
    const totalEl = document.getElementById("miniCartTotal");
    const countEl = document.getElementById("miniCartItemsCount");
    const checkoutBtn = document.getElementById("miniCartCheckoutBtn");

    if (!listEl) return;

    const cart = typeof getCart === 'function' ? getCart() : [];
    const total = typeof getCartTotal === 'function' ? getCartTotal() : 0;
    const count = typeof getCartCount === 'function' ? getCartCount() : 0;

    if (totalEl) totalEl.textContent = typeof formatCurrency === 'function' ? formatCurrency(total) : total + ' đ';
    if (countEl) countEl.textContent = `(${count})`;

    // Đồng bộ số lượng trên badge Header giỏ hàng
    if (typeof updateCartBadge === 'function') {
        updateCartBadge();
    }

    if (cart.length === 0) {
        listEl.innerHTML = `
            <div class="mini-cart-empty">
                <div class="empty-icon">🧋</div>
                <p class="empty-title">Giỏ hàng của bạn đang trống</p>
                <p class="empty-desc">Hãy chọn cho mình một ly trà sữa hoặc cà phê thơm ngon từ thực đơn Rêve nhé!</p>
            </div>
        `;
        if (checkoutBtn) checkoutBtn.classList.add("disabled");
        return;
    }

    if (checkoutBtn) checkoutBtn.classList.remove("disabled");

    listEl.innerHTML = cart.map(item => {
        const maxQty = typeof getItemMaxQuantity === 'function' ? getItemMaxQuantity(item.productId, item.variantId) : 20;
        const optionParts = [];
        if (item.isCombo) {
            const cDesc = item.comboDesc || (item.note && item.note.startsWith('Gồm:') ? item.note : 'Combo 2 món tiết kiệm');
            optionParts.push(cDesc);
        }
        if (item.temp) optionParts.push(item.temp);
        if (item.capacity) {
            const isPkg = item.isPackaged || item.category === 'ca-phe-dong-goi' || item.category === 'bot-matcha';
            if (isPkg) {
                const isBoxOrUnits = item.capacity.toLowerCase().includes('hộp') || item.capacity.toLowerCase().includes('gói');
                optionParts.push(isBoxOrUnits ? `Quy cách: ${item.capacity}` : `Khối lượng: ${item.capacity}`);
            } else if (item.category === 'phu-kien-reve' && item.capacity.toLowerCase().includes('freesize')) {
                optionParts.push(`Kích thước: ${item.capacity}`);
            } else {
                optionParts.push(`Dung tích: ${item.capacity}`);
            }
        }
        if (item.color) optionParts.push(`Màu: ${item.color}`);
        if (item.sizeName) optionParts.push(item.sizeName);
        if (item.sugar) {
            const sugarText = typeof formatSugar === 'function' ? formatSugar(item.sugar) : (item.sugar === '0%' ? 'Không đường' : item.sugar);
            optionParts.push(`Đường: ${sugarText}`);
        }
        if (item.ice && item.temp !== 'Nóng') optionParts.push(`Đá: ${item.ice}`);
        const optionsHTML = optionParts.length > 0
            ? `<p class="mini-cart-options">${optionParts.join(" • ")}</p>`
            : "";

        const toppingsHTML = item.toppings && item.toppings.length > 0
            ? `<p class="mini-cart-toppings">+ ${item.toppings.map(t => `${t.name} x${t.portions || 1}`).join(", ")}</p>`
            : "";

        const displayNote = (item.isCombo && item.note && item.note.startsWith('Gồm:')) ? '' : (item.note || item.customerNote || '');
        const noteHTML = displayNote && displayNote.trim()
            ? `<p class="mini-cart-note" style="font-size:11px; color:var(--color-text-muted); font-style:italic; margin:2px 0;">"${typeof escapeHTML === 'function' ? escapeHTML(displayNote.trim()) : displayNote.trim()}"</p>`
            : "";

        const escName = typeof escapeHTML === 'function' ? escapeHTML(item.name) : item.name;

        return `
            <div class="mini-cart-item" data-id="${item.id}">
                <img src="${item.image}" alt="${escName}" class="mini-cart-img" onerror="this.src='/assets/Reve_logo.png'">
                <div class="mini-cart-info">
                    <h4 class="mini-cart-name">${escName}</h4>
                    ${optionsHTML}
                    ${toppingsHTML}
                    ${noteHTML}
                    <button type="button" class="mini-cart-edit-btn" onclick="openEditCartItem('${item.id}')" style="background:none; border:none; padding:0; color:var(--color-primary); font-size:12px; font-weight:700; cursor:pointer; margin:4px 0 6px 0; display:inline-flex; align-items:center; gap:4px;" title="Chỉnh sửa món này" aria-label="Chỉnh sửa">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                        <span>Chỉnh sửa</span>
                    </button>
                    <div class="mini-cart-price-qty">
                        <span class="mini-cart-price">${typeof formatCurrency === 'function' ? formatCurrency(item.totalPrice) : item.totalPrice + ' đ'}</span>
                        <div class="qty-control qty-stepper-compact">
                            <button type="button" class="btn-step btn-decrease ${item.quantity <= 1 ? 'disabled' : ''}" onclick="handleCartItemQtyChange('${item.id}', -1)" aria-label="Giảm số lượng">−</button>
                            <input type="text" inputmode="numeric" class="qty-input mini-cart-qty-input" value="${item.quantity}" data-item-id="${item.id}" onfocus="this.select()" oninput="handleCartQtyInput(this, '${item.id}')" onblur="handleCartQtyBlur(this, '${item.id}')" onkeydown="if(event.key==='Enter')this.blur()" aria-label="Số lượng sản phẩm">
                            <button type="button" class="btn-step btn-increase ${item.quantity >= maxQty ? 'disabled' : ''}" onclick="handleCartItemQtyChange('${item.id}', 1)" aria-label="Tăng số lượng">+</button>
                        </div>
                    </div>
                </div>
                <button type="button" class="mini-cart-remove" onclick="removeItemFromCart('${item.id}')" title="Xóa món" aria-label="Xóa món">✕</button>
            </div>
        `;
    }).join("");
}

function openMiniCart() {
    const drawer = document.getElementById("miniCartDrawer");
    const overlay = document.getElementById("cartOverlay");
    if (drawer && overlay) {
        renderMiniCart();
        drawer.classList.add("active");
        overlay.classList.add("active");
        document.body.classList.add("overflow-hidden");
    }
}

function closeMiniCart() {
    const drawer = document.getElementById("miniCartDrawer");
    const overlay = document.getElementById("cartOverlay");
    if (drawer && overlay) {
        drawer.classList.remove("active");
        overlay.classList.remove("active");
        document.body.classList.remove("overflow-hidden");
    }
}

function initCartDrawer() {
    if (typeof updateCartBadge === 'function') {
        updateCartBadge();
    }
    renderMiniCart();

    const openBtns = document.querySelectorAll(".btn-open-cart, .cart-action-btn");
    openBtns.forEach(btn => {
        // Chỉ chặn mở drawer nếu đang không ở trang giỏ hàng đầy đủ
        btn.addEventListener("click", (e) => {
            const currentPath = window.location.pathname;
            if (currentPath === '/gio-hang/' || currentPath.endsWith('cart.html')) {
                return; // Let user stay on full cart page
            }
            e.preventDefault();
            openMiniCart();
        });
    });

    const closeBtn = document.getElementById("closeCartBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeMiniCart);

    const overlay = document.getElementById("cartOverlay");
    if (overlay) overlay.addEventListener("click", closeMiniCart);
}

document.addEventListener("DOMContentLoaded", () => {
    initCartDrawer();
});

// Xuất hàm ra global window
if (typeof window !== 'undefined') {
    window.renderMiniCart = renderMiniCart;
    window.openMiniCart = openMiniCart;
    window.closeMiniCart = closeMiniCart;
    window.initCartDrawer = initCartDrawer;
}
