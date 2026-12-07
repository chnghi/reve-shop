// Quản lý giỏ hàng (guest localStorage) và tích hợp REST API Backend (/api/v1)
const STORAGE_KEYS = {
    CART: 'reve_cart_items',
    USERS: 'reve_users',
    CURRENT_USER: 'reve_user',
    CUSTOMER_TOKEN: 'reve_customer_jwt',
    ORDERS: 'reve_orders',
    VOUCHERS: 'reve_applied_voucher',
    ADDRESSES: 'reve_addresses',
    SELECTED_BRANCH: 'reve_selected_branch_v1'
};

function getCustomerToken() {
    return window.ReveSession.getToken('CUSTOMER');
}

let customerApiClient;
async function reveApiFetch(path, options = {}) {
    // Authentication endpoints establish a new revision; other requests use the current one.
    if (path === '/api/v1/auth/login' && options.method === 'POST') {
        const body = options.json || JSON.parse(options.body);
        return window.ReveAuth.loginCustomer(body.identifier, body.password);
    }
    return window.ReveAuth.request('CUSTOMER', path, options);
}

async function apiLoginCustomer(identifier, password) {
    return window.ReveAuth.loginCustomer(identifier, password);
}

async function apiRegisterCustomer(payload) {
    return window.ReveAuth.registerCustomer(payload);
}

async function apiGetCustomerProfile() {
    return reveApiFetch('/api/v1/account/profile');
}

async function apiGetCustomerOrders(page = 0, size = 20) {
    return reveApiFetch('/api/v1/account/orders', { query: { page, size } });
}

async function apiGetCustomerOrderDetail(idOrCode) {
    return reveApiFetch(`/api/v1/account/orders/${encodeURIComponent(idOrCode)}`);
}

async function apiGetCustomerAddresses() {
    return reveApiFetch('/api/v1/account/addresses');
}

async function apiCreateCustomerAddress(payload) {
    return reveApiFetch('/api/v1/account/addresses', {
        method: 'POST',
        json: payload
    });
}

async function apiGetBranches() {
    return reveApiFetch('/api/v1/branches');
}

async function apiGetCategories() {
    return reveApiFetch('/api/v1/categories');
}

function _cacheLiveProduct(p) {
    if (!p || !p.id) return p;
    if (typeof window !== 'undefined') {
        if (!window.__REVE_LIVE_PRODUCTS_MAP) window.__REVE_LIVE_PRODUCTS_MAP = new Map();
        const key = String(p.id);
        const existing = window.__REVE_LIVE_PRODUCTS_MAP.get(key) || {};
        const merged = { ...existing, ...p };
        if (Array.isArray(merged.skus) && merged.skus.length > 0 && (!Array.isArray(merged.sizes) || !merged.sizes.length)) {
            merged.sizes = merged.skus.map(s => ({
                id: s.size_code || s.display_label || s.variant_label || String(s.id),
                skuId: s.id,
                skuCode: s.sku_code,
                name: s.display_label || s.variant_label || s.size_code || 'Tiêu chuẩn',
                price: Number(s.price ?? s.effective_price ?? s.selling_price ?? merged.price ?? merged.basePrice ?? 0)
            }));
        }
        window.__REVE_LIVE_PRODUCTS_MAP.set(key, merged);
        if (merged.slug) window.__REVE_LIVE_PRODUCTS_MAP.set('slug:' + String(merged.slug), merged);
        return merged;
    }
    return p;
}

async function apiGetProducts(params = {}) {
    const res = await reveApiFetch('/api/v1/products', { query: params });
    const items = Array.isArray(res?.items) ? res.items : (Array.isArray(res) ? res : []);
    items.forEach(_cacheLiveProduct);
    return res;
}

async function apiGetProductDetail(id, branchId) {
    const res = await reveApiFetch(`/api/v1/products/${encodeURIComponent(id)}`, {
        query: branchId ? { branchId } : {}
    });
    return _cacheLiveProduct(res);
}

async function apiGetToppings(branchId) {
    return reveApiFetch('/api/v1/toppings', {
        query: branchId ? { branchId } : {}
    });
}

async function apiQuoteOrder(quotePayload) {
    return reveApiFetch('/api/v1/orders/quote', {
        method: 'POST',
        json: quotePayload
    });
}

async function apiCreateOrder(orderPayload, idempotencyKey = null) {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
    return reveApiFetch('/api/v1/orders', {
        method: 'POST',
        headers,
        json: orderPayload
    });
}

function getSelectedBranch() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.SELECTED_BRANCH) || 'null');
    } catch (_) {
        return null;
    }
}

function setSelectedBranch(branch) {
    try {
        if (!branch) localStorage.removeItem(STORAGE_KEYS.SELECTED_BRANCH);
        else localStorage.setItem(STORAGE_KEYS.SELECTED_BRANCH, JSON.stringify({
            id: branch.id,
            code: branch.code || '',
            name: branch.name || ''
        }));
    } catch (_) {}
}

// Đọc giỏ hàng từ localStorage (tự lọc bỏ món không còn trong thực đơn)
function getCart() {
    try {
        let stored = localStorage.getItem(STORAGE_KEYS.CART);
        if (!stored) {
            stored = localStorage.getItem('cart');
        }
        if (!stored) return [];
        let items = JSON.parse(stored);
        if (!Array.isArray(items)) return [];
        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length > 0) {
            items = items.filter(item => item.isCombo || PRODUCTS.some(p => p.id === item.productId || String(p.id) === String(item.productId)));
        }
        return items;
    } catch (e) {
        console.error("Lỗi khi đọc giỏ hàng từ localStorage:", e);
        return [];
    }
}

// Lưu giỏ hàng và cập nhật lại giao diện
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

// Tổng số lượng ly/món trong giỏ
function getCartCount() {
    const cart = getCart();
    return cart.reduce((total, item) => total + (Number(item.quantity) || 1), 0);
}

// Tổng tiền hàng trong giỏ (chưa gồm phí ship và voucher)
function getCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => total + ((Number(item.unitPrice) || Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
}

// Cập nhật số lượng và tạm tính trên icon giỏ hàng ở header
function updateCartBadge() {
    const count = getCartCount();
    const total = getCartTotal();

    const badges = document.querySelectorAll(".cart-count-badge, .cart-badge, #headerCartCount");
    badges.forEach(badge => {
        if (badge) {
            badge.textContent = count !== undefined ? count : 0;
            badge.style.display = "inline-flex";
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

// Tự động khởi tạo và cập nhật badge giỏ hàng ngay khi tải trang
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            updateCartBadge();
        });
    } else {
        updateCartBadge();
    }

    // Lắng nghe thay đổi giỏ hàng từ các tab/cửa sổ khác
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEYS.CART || e.key === 'reve_cart_items' || e.key === 'cart') {
            updateCartBadge();
            if (typeof renderMiniCart === 'function') {
                renderMiniCart();
            }
        }
    });
}

// Số lượng mua tối đa dựa theo tồn kho (mặc định tối đa 20)
function getItemMaxQuantity(productId, variantId = null) {
    if (typeof productId === 'string' && (productId.startsWith('combo-') || productId.includes('combo'))) {
        return 10;
    }
    const stockInfo = (typeof getProductStockInfo === 'function') 
        ? getProductStockInfo(productId) 
        : { isAvailable: true, stock: 20 };

    if (!stockInfo.isAvailable || stockInfo.stock <= 0) {
        return 0;
    }

    if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
        const prod = PRODUCTS.find(p => p.id === productId || String(p.id) === String(productId));
        if (prod) {
            if (prod.variants && Array.isArray(prod.variants) && variantId) {
                const variant = prod.variants.find(v => v.id === variantId || v.capacity === variantId);
                if (variant && typeof variant.stock === 'number') {
                    return Math.max(0, Math.min(20, variant.stock));
                }
            }
            if (typeof prod.stock === 'number') {
                return Math.max(0, Math.min(20, prod.stock));
            }
        }
    }
    return Math.max(0, Math.min(20, stockInfo.stock));
}

// Thêm món vào giỏ (trùng toàn bộ tùy chọn thì cộng dồn số lượng)
function addToCart(newItem) {
    // Kiểm tra tồn kho trước khi thêm vào giỏ
    const stockInfo = (typeof getProductStockInfo === 'function')
        ? getProductStockInfo(newItem.productId)
        : { isAvailable: true, stock: 20 };

    if (!stockInfo.isAvailable || stockInfo.stock <= 0) {
        if (typeof showToast === 'function') {
            showToast(stockInfo.status === 'INACTIVE' ? "Sản phẩm đã ngừng kinh doanh." : "Sản phẩm hiện đang tạm hết hàng.", "error");
        }
        return;
    }

    const cart = getCart();

    const isAccessory = Boolean(newItem.isAccessory || newItem.category === 'phu-kien-reve');
    const isPackaged = Boolean(newItem.isPackaged || newItem.category === 'ca-phe-dong-goi' || newItem.category === 'bot-matcha');
    const isSpecialItem = isAccessory || isPackaged;

    const existingIndex = cart.findIndex(item => {
        const sameProduct = item.productId === newItem.productId;
        if (!sameProduct) return false;

        // So sánh theo quy cách, màu sắc đối với hàng đóng gói và phụ kiện
        if (isSpecialItem || item.isAccessory || item.isPackaged) {
            const sameCapacity = (item.capacity || null) === (newItem.capacity || null);
            const sameColor = (item.color || null) === (newItem.color || null);
            const sameVariant = (item.variantId || null) === (newItem.variantId || null);
            const sameNote = (item.note || "").trim() === (newItem.note || "").trim();
            return sameCapacity && sameColor && sameVariant && sameNote;
        }

        // So sánh theo nhiệt độ, size, đường, đá và topping đối với đồ uống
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
        // Đã có món giống hệt trong giỏ -> kiểm tra giới hạn số lượng
        const currentQty = cart[existingIndex].quantity || 1;
        const addQty = newItem.quantity || 1;

        if (currentQty >= maxQty) {
            // Đã đạt giới hạn tối đa: từ chối tăng và thông báo cảnh báo, KHÔNG báo thành công
            if (typeof showToast === 'function') {
                showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
            }
            if (typeof openMiniCart === 'function') {
                openMiniCart();
            }
            return;
        }

        const targetQty = Math.min(maxQty, currentQty + addQty);
        cart[existingIndex].quantity = targetQty;
        cart[existingIndex].totalPrice = cart[existingIndex].unitPrice * targetQty;
        saveCart(cart);

        const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
        const displayName = (typeof tProductName === 'function' && newItem.slug)
            ? tProductName(newItem.slug, newItem.name)
            : newItem.name;

        if (currentQty + addQty > maxQty) {
            if (typeof showToast === 'function') {
                showToast(isEn ? `Max limit of ${maxQty} reached. Quantity set to max.` : `Mỗi sản phẩm được chọn tối đa ${maxQty} phần. Đã cập nhật số lượng tối đa.`, "info");
            }
        } else {
            if (typeof showToast === 'function') {
                showToast(isEn ? `Added ${displayName} to cart.` : `Đã thêm ${displayName} vào giỏ hàng.`, "success");
            }
        }
        if (typeof openMiniCart === 'function') {
            openMiniCart();
        }
        return;
    } else {
        // Chưa có -> tạo dòng sản phẩm mới
        const addQty = Math.min(maxQty, newItem.quantity || 1);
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
            quantity: addQty,
            totalPrice: newItem.unitPrice * addQty
        };
        cart.push(cartItem);
        saveCart(cart);
        const isEn = typeof getLanguage === 'function' && getLanguage() === 'en';
        const displayName = (typeof tProductName === 'function' && newItem.slug)
            ? tProductName(newItem.slug, newItem.name)
            : newItem.name;
        if (typeof showToast === 'function') {
            showToast(isEn ? `Added ${displayName} to cart.` : `Đã thêm ${displayName} vào giỏ hàng.`, "success");
        }
        if (typeof openMiniCart === 'function') {
            openMiniCart();
        }
    }
}

// Cập nhật số lượng của một món trong giỏ
function setItemQuantity(itemId, newQty) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    let qty = parseInt(newQty);

    if (isNaN(qty) || qty < 1) {
        qty = 1;
        if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1.", "info");
    } else if (qty > maxQty) {
        qty = maxQty;
        if (typeof showToast === 'function') showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
    }

    item.quantity = qty;
    item.totalPrice = (Number(item.unitPrice) || 0) * qty;
    saveCart(cart);
}

// Tăng / giảm số lượng (+1 hoặc -1)
function handleCartItemQtyChange(itemId, delta) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
    const currentQty = item.quantity || 1;

    if (delta > 0 && currentQty >= maxQty) {
        if (typeof showToast === 'function') {
            showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
        }
        return;
    }
    if (delta < 0 && currentQty <= 1) {
        if (typeof showToast === 'function') {
            showToast("Số lượng sản phẩm tối thiểu là 1.", "info");
        }
        return;
    }

    const nextQty = currentQty + delta;
    if (nextQty < 1) {
        if (typeof showToast === 'function') showToast("Số lượng sản phẩm tối thiểu là 1.", "info");
        return;
    }
    if (nextQty > maxQty) {
        if (typeof showToast === 'function') showToast(`Mỗi sản phẩm được chọn tối đa ${maxQty} phần.`, "info");
        return;
    }

    item.quantity = nextQty;
    item.totalPrice = (Number(item.unitPrice) || 0) * nextQty;
    saveCart(cart);
}

// Tính lại tạm tính trực tiếp khi người dùng đang nhập số lượng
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

// Chuẩn hóa và lưu số lượng khi người dùng click ra ngoài ô nhập
function handleCartQtyBlur(input, itemId) {
    if (!input) return;
    const cart = getCart();
    const item = cart.find(i => i.id === itemId);
    if (!item) return;

    const maxQty = getItemMaxQuantity(item.productId, item.variantId);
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
    setItemQuantity(itemId, val);
}

// Xóa một món ra khỏi giỏ
function removeItemFromCart(itemId) {
    let cart = getCart();
    const item = cart.find(i => i.id === itemId);
    cart = cart.filter(i => i.id !== itemId);
    saveCart(cart);
    if (item && typeof showToast === 'function') {
        showToast(`Đã bỏ ${item.name} ra khỏi giỏ hàng.`, "info");
    }
}

// Xóa toàn bộ giỏ hàng
function clearCart() {
    localStorage.removeItem(STORAGE_KEYS.CART);
    saveCart([]);
    if (typeof showToast === 'function') {
        showToast("Đã dọn sạch giỏ hàng.", "info");
    }
}

// Lấy danh sách đơn hàng đã lưu
function getStoredOrders() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
    } catch(e) {
        return [];
    }
}

// Lưu đơn hàng mới vào đầu danh sách lịch sử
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

// Export các hàm dùng chung vào window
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
    window.reveApiFetch = reveApiFetch;
    window.apiLoginCustomer = apiLoginCustomer;
    window.apiRegisterCustomer = apiRegisterCustomer;
    window.apiGetCustomerProfile = apiGetCustomerProfile;
    window.apiGetCustomerOrders = apiGetCustomerOrders;
    window.apiGetCustomerOrderDetail = apiGetCustomerOrderDetail;
    window.apiGetCustomerAddresses = apiGetCustomerAddresses;
    window.apiCreateCustomerAddress = apiCreateCustomerAddress;
    window.apiGetBranches = apiGetBranches;
    window.apiGetCategories = apiGetCategories;
    window.apiGetProducts = apiGetProducts;
    window.apiGetProductDetail = apiGetProductDetail;
    window.apiGetToppings = apiGetToppings;
    window.apiQuoteOrder = apiQuoteOrder;
    window.apiCreateOrder = apiCreateOrder;
    window.getSelectedBranch = getSelectedBranch;
    window.setSelectedBranch = setSelectedBranch;
}
