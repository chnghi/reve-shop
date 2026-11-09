/**
 * Rêve Café & Tea - Local Storage & Cart Service Layer (storage.js)
 * Manages cart, users, orders, and addresses in localStorage / sessionStorage.
 */

const STORAGE_KEYS = {
    CART: 'reve_cart_items',
    USERS: 'reve_users',
    CURRENT_USER: 'reve_user',
    ORDERS: 'reve_orders',
    VOUCHERS: 'reve_applied_voucher',
    ADDRESSES: 'reve_addresses'
};

/**
 * Lấy danh sách sản phẩm trong giỏ hàng từ localStorage
 */
function getCart() {
    try {
        let stored = localStorage.getItem(STORAGE_KEYS.CART);
        if (!stored) {
            // Kiểm tra key phụ 'cart' để tương thích ngược
            stored = localStorage.getItem('cart');
        }
        if (!stored) return [];
        let items = JSON.parse(stored);
        if (!Array.isArray(items)) return [];
        // Lọc bỏ sản phẩm lỗi nếu PRODUCTS đã được load
        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length > 0) {
            items = items.filter(item => PRODUCTS.some(p => p.id === item.productId || String(p.id) === String(item.productId)));
        }
        return items;
    } catch (e) {
        console.error("Lỗi khi đọc giỏ hàng từ localStorage:", e);
        return [];
    }
}

/**
 * Lưu giỏ hàng vào localStorage và đồng bộ UI (badge, mini cart, full cart nếu có)
 */
function saveCart(cart) {
    try {
        localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
        updateCartBadge();
        if (typeof renderMiniCart === 'function') {
            renderMiniCart();
        }
        if (typeof renderCartPage === 'function') {
            renderCartPage();
        }
    } catch (e) {
        console.error("Lỗi khi lưu giỏ hàng vào localStorage:", e);
    }
}

/**
 * Tổng số lượng sản phẩm trong giỏ
 */
function getCartCount() {
    const cart = getCart();
    return cart.reduce((total, item) => total + (item.quantity || 1), 0);
}

/**
 * Tổng số tiền trong giỏ hàng (chưa bao gồm phí giao hàng / voucher)
 */
function getCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => total + ((item.unitPrice || item.price || 0) * (item.quantity || 1)), 0);
}

/**
 * Cập nhật số lượng hiển thị trên icon giỏ hàng ở header và subtotal
 */
function updateCartBadge() {
    const count = getCartCount();
    const total = getCartTotal();

    const badges = document.querySelectorAll(".cart-count-badge, .cart-badge, #headerCartCount");
    badges.forEach(badge => {
        if (badge) {
            badge.textContent = count;
            if (count > 0) {
                badge.classList.add("has-items");
            } else {
                badge.classList.remove("has-items");
            }
        }
    });

    const headerSubtotals = document.querySelectorAll(".header-cart-subtotal, #headerCartSubtotal");
    headerSubtotals.forEach(el => {
        if (el) {
            el.textContent = typeof formatCurrency === 'function' ? formatCurrency(total) : total + ' đ';
        }
    });
}

/**
 * Xác định số lượng tồn kho tối đa có thể mua cho sản phẩm / biến thể
 */
function getItemMaxQuantity(productId, variantId = null) {
    if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
        const prod = PRODUCTS.find(p => p.id === productId || String(p.id) === String(productId));
        if (prod) {
            if (prod.variants && Array.isArray(prod.variants) && variantId) {
                const variant = prod.variants.find(v => v.id === variantId || v.capacity === variantId);
                if (variant && typeof variant.stock === 'number' && variant.stock > 0) {
                    return Math.max(1, variant.stock);
                }
            }
            if (typeof prod.stock === 'number' && prod.stock > 0) {
                return prod.stock;
            }
        }
    }
    return 20;
}

/**
 * Thêm sản phẩm vào giỏ hàng
 */
function addToCart(newItem) {
    const cart = getCart();

    const isAccessory = Boolean(newItem.isAccessory || newItem.category === 'phu-kien-reve');
    const isPackaged = Boolean(newItem.isPackaged || newItem.category === 'ca-phe-dong-goi' || newItem.category === 'bot-matcha');
    const isSpecialItem = isAccessory || isPackaged;

    const existingIndex = cart.findIndex(item => {
        const sameProduct = item.productId === newItem.productId;
        if (!sameProduct) return false;

        if (isSpecialItem || item.isAccessory || item.isPackaged) {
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
            note: (newItem.note || "").trim(),
            unitPrice: newItem.unitPrice,
            quantity: Math.min(maxQty, newItem.quantity || 1),
            totalPrice: newItem.unitPrice * Math.min(maxQty, newItem.quantity || 1)
        };
        cart.push(cartItem);
    }

    saveCart(cart);
    if (typeof showToast === 'function') {
        showToast(`Đã thêm "${newItem.name}" vào giỏ hàng!`, "success");
    }
    if (typeof openMiniCart === 'function') {
        openMiniCart();
    }
}

/**
 * Đặt số lượng cụ thể cho món hàng trong giỏ
 */
function setItemQuantity(itemId, newQty) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    let qty = parseInt(newQty);

    if (isNaN(qty) || qty < 1) {
        qty = 1;
        if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1", "info");
    } else if (qty > maxQty) {
        qty = maxQty;
        if (typeof showToast === 'function') showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
    }

    item.quantity = qty;
    item.totalPrice = (Number(item.unitPrice) || 0) * qty;
    saveCart(cart);
}

/**
 * Tăng / Giảm số lượng món hàng theo delta (+1 / -1)
 */
function handleCartItemQtyChange(itemId, delta) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    const nextQty = (item.quantity || 1) + delta;

    if (nextQty < 1) {
        if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1", "info");
        return;
    }
    if (nextQty > maxQty) {
        if (typeof showToast === 'function') showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
        return;
    }

    item.quantity = nextQty;
    item.totalPrice = (Number(item.unitPrice) || 0) * nextQty;
    saveCart(cart);
}

/**
 * Xử lý khi gõ số vào ô input số lượng
 */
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
                if (totalEl) totalEl.textContent = typeof formatCurrency === 'function' ? formatCurrency(calculatedTotal) : calculatedTotal + ' đ';
            }
            const miniItem = document.querySelector(`.mini-cart-item[data-id="${itemId}"]`);
            if (miniItem) {
                const priceEl = miniItem.querySelector(".mini-cart-price");
                if (priceEl) priceEl.textContent = typeof formatCurrency === 'function' ? formatCurrency(calculatedTotal) : calculatedTotal + ' đ';
            }
        }
    }
}

/**
 * Xử lý khi blur ra khỏi ô input số lượng
 */
function handleCartQtyBlur(input, itemId) {
    if (!input) return;
    const cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    let val = parseInt(input.value);
    if (isNaN(val) || val < 1) {
        if (input.value !== "" && val < 1) {
            if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1", "info");
        }
        val = 1;
    } else if (val > maxQty) {
        if (typeof showToast === 'function') showToast(`Số lượng sản phẩm tối đa là ${maxQty}`, "info");
        val = maxQty;
    }

    input.value = val;
    setItemQuantity(itemId, val);
}

/**
 * Xóa một món ra khỏi giỏ
 */
function removeItemFromCart(itemId) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    cart = cart.filter(i => i.id !== itemId);
    saveCart(cart);
    if (item && typeof showToast === 'function') {
        showToast(`Đã bỏ "${item.name}" ra khỏi giỏ hàng.`, "info");
    }
}

/**
 * Dọn sạch toàn bộ giỏ hàng
 */
function clearCart() {
    localStorage.removeItem(STORAGE_KEYS.CART);
    saveCart([]);
    if (typeof showToast === 'function') {
        showToast("Đã dọn sạch giỏ hàng.", "info");
    }
}

/**
 * Helper: Đơn hàng & Người dùng
 */
function getStoredOrders() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
    } catch(e) {
        return [];
    }
}

function saveOrder(order) {
    try {
        const orders = getStoredOrders();
        orders.unshift(order);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
        return true;
    } catch(e) {
        console.error("Lỗi lưu đơn hàng:", e);
        return false;
    }
}

// Global Window Exports
if (typeof window !== 'undefined') {
    window.STORAGE_KEYS = STORAGE_KEYS;
    window.getCart = getCart;
    window.saveCart = saveCart;
    window.getCartCount = getCartCount;
    window.getCartTotal = getCartTotal;
    window.updateCartBadge = updateCartBadge;
    window.getItemMaxQuantity = getItemMaxQuantity;
    window.addToCart = addToCart;
    window.setItemQuantity = setItemQuantity;
    window.handleCartItemQtyChange = handleCartItemQtyChange;
    window.handleCartQtyInput = handleCartQtyInput;
    window.handleCartQtyBlur = handleCartQtyBlur;
    window.removeItemFromCart = removeItemFromCart;
    window.clearCart = clearCart;
    window.getStoredOrders = getStoredOrders;
    window.saveOrder = saveOrder;
}
