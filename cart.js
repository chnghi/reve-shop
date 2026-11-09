/**
 * Shopping Cart Module for Reve Milk Tea
 * Stores cart state in localStorage and updates UI badges, drawer and toasts.
 */

const CART_STORAGE_KEY = "reve_cart_items";

function getCart() {
    try {
        const stored = localStorage.getItem(CART_STORAGE_KEY);
        if (!stored) return [];
        let items = JSON.parse(stored);
        if (!Array.isArray(items)) return [];
        // Compatibility: filter out stale items whose productId does not exist in PRODUCTS
        if (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) && PRODUCTS.length > 0) {
            items = items.filter(item => PRODUCTS.some(p => p.id === item.productId));
        }
        return items;
    } catch (e) {
        console.error("Error reading cart from localStorage", e);
        return [];
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        updateCartBadge();
        renderMiniCart();
        if (typeof renderCartPage === 'function') {
            renderCartPage();
        }
    } catch (e) {
        console.error("Error saving cart to localStorage", e);
    }
}

function getCartCount() {
    const cart = getCart();
    return cart.reduce((total, item) => total + (item.quantity || 1), 0);
}

function getCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => total + ((item.unitPrice || 0) * (item.quantity || 1)), 0);
}

function updateCartBadge() {
    const badges = document.querySelectorAll(".cart-count-badge");
    const count = getCartCount();
    badges.forEach(badge => {
        badge.textContent = count;
        if (count > 0) {
            badge.classList.add("has-items");
        } else {
            badge.classList.remove("has-items");
        }
    });

    const headerSubtotals = document.querySelectorAll(".header-cart-subtotal");
    const total = getCartTotal();
    headerSubtotals.forEach(el => {
        el.textContent = formatCurrency(total);
    });
}

function addToCart(newItem) {
    const cart = getCart();

    const isAccessory = Boolean(newItem.isAccessory || newItem.category === 'phu-kien-reve');
    const isPackaged = Boolean(newItem.isPackaged || newItem.category === 'ca-phe-dong-goi' || newItem.category === 'bot-matcha');
    const isSpecialItem = isAccessory || isPackaged;

    // Check if an identical item exists (same product, same size/capacity, same toppings, sugar, ice, note)
    const existingIndex = cart.findIndex(item => {
        const sameProduct = item.productId === newItem.productId;
        if (!sameProduct) return false;

        if (isAccessory || item.isAccessory || isPackaged || item.isPackaged) {
            const sameCapacity = (item.capacity || null) === (newItem.capacity || null);
            const sameColor = (item.color || null) === (newItem.color || null);
            const sameVariant = (item.variantId || null) === (newItem.variantId || null);
            const sameNote = (item.note || "").trim() === (newItem.note || "").trim();
            return sameCapacity && sameColor && sameVariant && sameNote;
        }

        const sameTemp = (item.temp || null) === (newItem.temp || null);
        const sameSize = (item.size || null) === (newItem.size || null);
        const sameSugar = (item.sugar || null) === (newItem.sugar || null);
        const sameIce = (item.ice || null) === (newItem.ice || null);
        const toppingA = (item.toppings || []).map(t => `${t.id}:${t.portions || 1}`).sort().join(",");
        const toppingB = (newItem.toppings || []).map(t => `${t.id}:${t.portions || 1}`).sort().join(",");
        const sameNote = (item.note || "").trim() === (newItem.note || "").trim();
        return sameTemp && sameSize && sameSugar && sameIce && toppingA === toppingB && sameNote;
    });

    const maxQty = getItemMaxQuantity(newItem.productId, newItem.variantId);

    if (existingIndex > -1) {
        const targetQty = Math.min(maxQty, cart[existingIndex].quantity + (newItem.quantity || 1));
        cart[existingIndex].quantity = targetQty;
        cart[existingIndex].totalPrice = cart[existingIndex].unitPrice * targetQty;
    } else {
        const cartItem = {
            id: "cart_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
            productId: newItem.productId,
            name: newItem.name,
            image: newItem.image,
            temp: newItem.temp || null,
            category: newItem.category || null,
            isAccessory: isAccessory,
            isPackaged: isPackaged,
            variantId: newItem.variantId || null,
            sku: newItem.sku || null,
            capacity: newItem.capacity || null,
            color: newItem.color || null,
            size: isSpecialItem ? null : (newItem.size !== undefined ? newItem.size : "M"),
            sizeName: isSpecialItem ? null : (newItem.sizeName !== undefined ? newItem.sizeName : (newItem.size ? `Size ${newItem.size}` : null)),
            sugar: isSpecialItem ? null : (newItem.sugar !== undefined ? newItem.sugar : "100%"),
            ice: isSpecialItem ? null : (newItem.ice !== undefined ? newItem.ice : "100%"),
            toppings: isSpecialItem ? [] : (newItem.toppings || []),
            note: newItem.note || "",
            unitPrice: newItem.unitPrice,
            quantity: Math.min(maxQty, newItem.quantity || 1),
            totalPrice: newItem.unitPrice * Math.min(maxQty, newItem.quantity || 1)
        };
        cart.push(cartItem);
    }

    saveCart(cart);
    showToast(`Đã thêm "${newItem.name}" vào giỏ hàng!`, "success");
    openMiniCart();
}

function getItemMaxQuantity(productId, variantId = null) {
    if (typeof getProductById === 'function') {
        const product = getProductById(productId);
        if (product) {
            if (product.variants && Array.isArray(product.variants) && variantId) {
                const variant = product.variants.find(v => v.id === variantId);
                if (variant && typeof variant.stock === 'number') {
                    return Math.max(1, variant.stock);
                }
            }
            if (typeof product.stock === 'number' && product.stock > 0) {
                return product.stock;
            }
        }
    }
    return 20;
}

function setItemQuantity(itemId, newQty) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    let qty = parseInt(newQty);

    if (isNaN(qty) || qty < 1) {
        qty = 1;
        showToast("Số lượng sản phẩm tối thiểu là 1", "info");
    } else if (qty > maxQty) {
        qty = maxQty;
        showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
    }

    item.quantity = qty;
    item.totalPrice = (Number(item.unitPrice) || 0) * qty;
    saveCart(cart);
}

function handleCartItemQtyChange(itemId, delta) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    const nextQty = (item.quantity || 1) + delta;

    if (nextQty < 1) {
        showToast("Số lượng sản phẩm tối thiểu là 1", "info");
        return;
    }
    if (nextQty > maxQty) {
        showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
        return;
    }

    item.quantity = nextQty;
    item.totalPrice = (Number(item.unitPrice) || 0) * nextQty;
    saveCart(cart);
}

function handleCartQtyInput(input, itemId) {
    if (!input) return;
    input.value = input.value.replace(/[^0-9]/g, '');
    const raw = parseInt(input.value);
    if (!isNaN(raw) && raw >= 1) {
        const cart = getCart();
        const item = cart.find(i => i.id === itemId);
        if (item) {
            const maxQty = getItemMaxQuantity(item.productId, item.variantId);
            const validQty = Math.min(maxQty, Math.max(1, raw));
            const calculatedTotal = (item.unitPrice || 0) * validQty;
            const row = document.getElementById(`cartRow_${itemId}`);
            if (row) {
                const totalEl = row.querySelector(".cart-line-total");
                if (totalEl) totalEl.textContent = formatCurrency(calculatedTotal);
            }
            const miniItem = document.querySelector(`.mini-cart-item[data-id="${itemId}"]`);
            if (miniItem) {
                const priceEl = miniItem.querySelector(".mini-cart-price");
                if (priceEl) priceEl.textContent = formatCurrency(calculatedTotal);
            }
        }
    }
}

function handleCartQtyBlur(input, itemId) {
    if (!input) return;
    const cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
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
    setItemQuantity(itemId, val);
}

function updateItemQuantity(itemId, delta) {
    handleCartItemQtyChange(itemId, delta);
}

function removeItemFromCart(itemId) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    cart = cart.filter(i => i.id !== itemId);
    saveCart(cart);
    if (item) {
        showToast(`Đã bỏ "${item.name}" ra khỏi giỏ.`, "info");
    }
}

function clearCart() {
    saveCart([]);
    showToast("Đã dọn sạch giỏ hàng.", "info");
}

let toastTimer = null;
function showToast(message, type = "success") {
    let container = document.getElementById("toastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast-item toast-${type}`;
    
    let icon = "✓";
    if (type === "info") icon = "ℹ";
    if (type === "error") icon = "✕";

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-text">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("show");
    }, 10);

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

function renderMiniCart() {
    const listEl = document.getElementById("miniCartList");
    const totalEl = document.getElementById("miniCartTotal");
    const countEl = document.getElementById("miniCartItemsCount");
    const checkoutBtn = document.getElementById("miniCartCheckoutBtn");

    if (!listEl) return;

    const cart = getCart();
    const total = getCartTotal();
    const count = getCartCount();

    if (totalEl) totalEl.textContent = formatCurrency(total);
    if (countEl) countEl.textContent = `(${count})`;

    if (cart.length === 0) {
        listEl.innerHTML = `
            <div class="mini-cart-empty">
                <div class="empty-icon">🧋</div>
                <p class="empty-title">Giỏ hàng của bạn đang trống</p>
                <p class="empty-desc">Hãy chọn cho mình một ly trà sữa thơm ngon từ thực đơn Rêve nhé!</p>
            </div>
        `;
        if (checkoutBtn) checkoutBtn.classList.add("disabled");
        return;
    }

    if (checkoutBtn) checkoutBtn.classList.remove("disabled");

    listEl.innerHTML = cart.map(item => {
        const maxQty = getItemMaxQuantity(item.productId, item.variantId);
        const optionParts = [];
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
        if (item.sugar) optionParts.push(`Đường: ${item.sugar}`);
        if (item.ice && item.temp !== 'Nóng') optionParts.push(`Đá: ${item.ice}`);
        const optionsHTML = optionParts.length > 0
            ? `<p class="mini-cart-options">${optionParts.join(" • ")}</p>`
            : "";

        const toppingsHTML = item.toppings && item.toppings.length > 0
            ? `<p class="mini-cart-toppings">+ ${item.toppings.map(t => `${t.name} x${t.portions || 1}`).join(", ")}</p>`
            : "";

        const noteHTML = item.note && item.note.trim()
            ? `<p class="mini-cart-note" style="font-size:11px; color:var(--color-text-muted); font-style:italic; margin:2px 0;">"${item.note.trim()}"</p>`
            : "";

        return `
            <div class="mini-cart-item" data-id="${item.id}">
                <img src="${item.image}" alt="${item.name}" class="mini-cart-img">
                <div class="mini-cart-info">
                    <h4 class="mini-cart-name">${item.name}</h4>
                    ${optionsHTML}
                    ${toppingsHTML}
                    ${noteHTML}
                    <button type="button" class="mini-cart-edit-btn" onclick="openEditCartItem('${item.id}')" style="background:none; border:none; padding:0; color:var(--color-primary); font-size:12px; font-weight:700; cursor:pointer; margin:4px 0 6px 0; display:inline-flex; align-items:center; gap:4px;" title="Chỉnh sửa món này" aria-label="Chỉnh sửa">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                        <span>Chỉnh sửa</span>
                    </button>
                    <div class="mini-cart-price-qty">
                        <span class="mini-cart-price">${formatCurrency(item.totalPrice)}</span>
                        <div class="qty-control qty-stepper-compact">
                            <button type="button" class="btn-step btn-decrease" onclick="handleCartItemQtyChange('${item.id}', -1)" ${item.quantity <= 1 ? 'disabled' : ''} aria-label="Giảm số lượng">−</button>
                            <input type="text" inputmode="numeric" class="qty-input mini-cart-qty-input" value="${item.quantity}" data-item-id="${item.id}" onfocus="this.select()" oninput="handleCartQtyInput(this, '${item.id}')" onblur="handleCartQtyBlur(this, '${item.id}')" onkeydown="if(event.key==='Enter')this.blur()" aria-label="Số lượng sản phẩm">
                            <button type="button" class="btn-step btn-increase" onclick="handleCartItemQtyChange('${item.id}', 1)" ${item.quantity >= maxQty ? 'disabled' : ''} aria-label="Tăng số lượng">+</button>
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

document.addEventListener("DOMContentLoaded", () => {
    updateCartBadge();
    renderMiniCart();

    const openBtns = document.querySelectorAll(".btn-open-cart");
    openBtns.forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            openMiniCart();
        });
    });

    const closeBtn = document.getElementById("closeCartBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeMiniCart);

    const overlay = document.getElementById("cartOverlay");
    if (overlay) overlay.addEventListener("click", closeMiniCart);
});
