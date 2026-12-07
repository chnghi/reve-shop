/**
 * Xử lý trang thanh toán và đặt hàng (/thanh-toan/)
 * Phí ship cố định 15.000đ, hỗ trợ voucher REVE30, REVE50K
 * Lưu đơn hàng vào localStorage (reve_orders)
 */

// Trạng thái đơn hàng hiện tại
let checkoutState = {
    shippingFee: 15000, // Phí giao hàng cố định 15.000đ cho mỗi đơn
    appliedVoucher: null,
    discountAmount: 0,
    paymentMethod: 'COD',
    branchId: null,
    quoteData: null,
    isSubmitting: false,
    idempotencyKey: null
};

document.addEventListener('DOMContentLoaded', () => {
    initCheckoutPage();
});

function initCheckoutPage() {
    // 1. Kiểm tra giỏ hàng
    const cart = getCart();
    if (!cart || cart.length === 0) {
        window.location.href = '/gio-hang/';
        return;
    }

    // 2. Điền thông tin tự động nếu người dùng đã đăng nhập
    const user = getLoggedInUser();
    if (user) {
        const nameInput = document.getElementById('checkoutName');
        const phoneInput = document.getElementById('checkoutPhone');
        const addressInput = document.getElementById('checkoutAddress');

        if (nameInput && user.name) nameInput.value = user.name;
        if (phoneInput && user.phone) phoneInput.value = user.phone;

        // Kiểm tra địa chỉ mặc định trong sổ địa chỉ (reve_addresses)
        try {
            const savedAddresses = JSON.parse(localStorage.getItem('reve_addresses') || '[]');
            const defaultAddr = savedAddresses.find(a => a.isDefault) || savedAddresses[0];
            if (defaultAddr && addressInput && !addressInput.value) {
                addressInput.value = defaultAddr.address;
                if (defaultAddr.name && nameInput) nameInput.value = defaultAddr.name;
                if (defaultAddr.phone && phoneInput) phoneInput.value = defaultAddr.phone;
            }
        } catch (e) {
            console.error('Lỗi đọc sổ địa chỉ:', e);
        }
    }

    // 3. Render danh sách sản phẩm tóm tắt
    renderCheckoutItemsPreview();

    // 4. Lắng nghe phương thức thanh toán
    initPaymentSelector();

    // 5. Tính toán đơn hàng lần đầu (Phí cố định 15.000đ)
    // Tự động nạp voucher đã chọn từ trang giỏ hàng (nếu có)
    try {
        const savedVoucher = JSON.parse(sessionStorage.getItem('reve_applied_voucher') || 'null');
        if (savedVoucher && savedVoucher.code) {
            applyVoucherCode(savedVoucher.code, false);
        } else if (window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiQuoteOrder === 'function') {
            refreshIntegratedCheckoutQuote(false);
        } else {
            recalculateCheckoutSummary();
        }
    } catch(e) {
        recalculateCheckoutSummary();
    }

    // 6. Lắng nghe submit đặt hàng
    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handlePlaceOrder);
    }
}

/**
 * Hiển thị danh sách sản phẩm trong giỏ hàng ở cột tóm tắt
 */
function renderCheckoutItemsPreview() {
    const listEl = document.getElementById('checkoutItemsList');
    if (!listEl) return;

    const cart = getCart();
    listEl.innerHTML = cart.map(item => {
        const options = [];
        if (item.isCombo) {
            const cDesc = item.comboDesc || (item.note && item.note.startsWith('Gồm:') ? item.note : 'Combo 2 món tiết kiệm');
            options.push(cDesc);
        }
        if (item.temp) options.push(item.temp);
        if (item.capacity) {
            const isPkg = item.isPackaged || item.category === 'ca-phe-dong-goi' || item.category === 'bot-matcha';
            if (isPkg) {
                const isBoxOrUnits = item.capacity.toLowerCase().includes('hộp') || item.capacity.toLowerCase().includes('gói');
                options.push(isBoxOrUnits ? `Quy cách: ${item.capacity}` : `Khối lượng: ${item.capacity}`);
            } else if (item.category === 'phu-kien-reve' && item.capacity.toLowerCase().includes('freesize')) {
                options.push(`Kích thước: ${item.capacity}`);
            } else {
                options.push(`Dung tích: ${item.capacity}`);
            }
        }
        if (item.color) options.push(`Màu: ${item.color}`);
        if (item.sizeName) options.push(item.sizeName);
        if (item.sugar) {
            const sugarText = typeof formatSugar === 'function' ? formatSugar(item.sugar) : (item.sugar === '0%' ? 'Không đường' : item.sugar);
            options.push(`Đường: ${sugarText}`);
        }
        if (item.ice && item.temp !== 'Nóng') options.push(`Đá: ${item.ice}`);
        const optStr = options.join(' • ');

        let toppingsStr = '';
        if (item.toppings && item.toppings.length > 0) {
            toppingsStr = item.toppings.map(t => `${t.name}${t.portions > 1 ? ` × ${t.portions}` : ''}`).join(', ');
        }

        const displayNote = (item.isCombo && item.note && item.note.startsWith('Gồm:')) ? '' : (item.note || item.customerNote || '');

        return `
            <div class="checkout-item-preview">
                <img src="${item.image}" alt="${escapeHtml(item.name)}" class="checkout-item-thumb" onerror="this.src='/assets/Reve_logo.png'">
                <div class="checkout-item-info">
                    <div class="checkout-item-name">${escapeHtml(item.name)} <span style="color: var(--color-text-muted); font-weight: normal;">× ${item.quantity}</span></div>
                    ${optStr ? `<div class="checkout-item-sub">${optStr}</div>` : ''}
                    ${toppingsStr ? `<div class="checkout-item-toppings">+ Topping: ${escapeHtml(toppingsStr)}</div>` : ''}
                    ${displayNote && displayNote.trim() ? `<div class="checkout-item-note" style="font-size:11px; color:var(--color-text-muted); font-style:italic; margin-top:2px;">"${escapeHtml(displayNote.trim())}"</div>` : ''}
                </div>
                <div class="checkout-item-price">${formatCurrency(item.unitPrice * item.quantity)}</div>
            </div>
        `;
    }).join('');
}

/**
 * Khởi tạo lựa chọn phương thức thanh toán
 */
function initPaymentSelector() {
    const radios = document.querySelectorAll('input[name="paymentMethod"]');
    radios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            checkoutState.paymentMethod = e.target.value;
            document.querySelectorAll('.payment-method-card').forEach(card => card.classList.remove('selected'));
            e.target.closest('.payment-method-card').classList.add('selected');
        });
    });
}

/**
 * Áp dụng mã Voucher (REVE30, REVE50K)
 */
async function applyVoucherCode(codeParam = null, showToastMsg = true) {
    const input = document.getElementById('voucherInput');
    const code = (codeParam || (input ? input.value : '')).trim().toUpperCase();

    if (!code) {
        if (showToastMsg) showToast('Vui lòng nhập mã ưu đãi.', 'info');
        return;
    }

    if (window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiQuoteOrder === 'function') {
        const prevVoucher = checkoutState.appliedVoucher;
        checkoutState.appliedVoucher = { code, type: 'fixed', discountAmount: 0, desc: 'Đang xác nhận...' };
        const ok = await refreshIntegratedCheckoutQuote(showToastMsg);
        if (ok) {
            if (input) input.value = checkoutState.appliedVoucher.code;
            sessionStorage.setItem('reve_applied_voucher', JSON.stringify(checkoutState.appliedVoucher));
            renderVoucherBadge(checkoutState.appliedVoucher);
            if (showToastMsg) showToast(`Đã áp dụng mã "${checkoutState.appliedVoucher.code}"!`, 'success');
        } else {
            checkoutState.appliedVoucher = prevVoucher;
            if (!prevVoucher) {
                sessionStorage.removeItem('reve_applied_voucher');
                renderVoucherBadge(null);
            }
            await refreshIntegratedCheckoutQuote(false);
        }
        return;
    }

    const cartTotal = getCartTotal();

    // 1. Kiểm tra tồn tại mã trong PROMO_VOUCHERS (chỉ có REVE30 và REVE50K)
    const voucher = PROMO_VOUCHERS.find(v => v.code === code);
    if (!voucher) {
        if (showToastMsg) showToast(`Mã "${code}" không hợp lệ hoặc đã hết hạn.`, 'error');
        return;
    }

    // 2. Kiểm tra điều kiện đơn hàng tối thiểu
    if (voucher.minOrder && cartTotal < voucher.minOrder) {
        if (showToastMsg) showToast(`Mã "${code}" yêu cầu đơn hàng tối thiểu ${formatCurrency(voucher.minOrder)}.`, 'error');
        return;
    }

    // 3. Tính toán số tiền giảm
    let discount = 0;
    if (voucher.type === 'percent' || voucher.type === 'percentage') {
        const percent = voucher.value || voucher.discountPercent || 0;
        discount = Math.round(cartTotal * (percent / 100));
        if (voucher.maxDiscount && discount > voucher.maxDiscount) {
            discount = voucher.maxDiscount;
        }
    } else if (voucher.type === 'shipping') {
        discount = Math.min(checkoutState.shippingFee || 15000, voucher.discountAmount || 15000);
    } else if (voucher.type === 'fixed') {
        discount = voucher.discountAmount || voucher.value || 0;
    }

    // Không giảm vượt quá giá trị đơn hàng
    discount = Math.min(discount, cartTotal);

    checkoutState.appliedVoucher = voucher;
    checkoutState.discountAmount = discount;

    if (input) input.value = voucher.code;

    // Lưu vào session để đồng bộ
    sessionStorage.setItem('reve_applied_voucher', JSON.stringify(voucher));

    renderVoucherBadge(voucher);
    recalculateCheckoutSummary();
    if (showToastMsg) showToast(`Đã áp dụng mã "${voucher.code}"!`, 'success');
}

/**
 * Hiển thị huy hiệu voucher đã áp dụng
 */
function renderVoucherBadge(voucher) {
    const wrap = document.getElementById('appliedVoucherContainer');
    if (!wrap) return;

    wrap.innerHTML = `
        <div class="applied-voucher-badge">
            <div>
                <i class="fa-solid fa-tag"></i> Đã áp dụng: <strong>${voucher.code}</strong> (${voucher.name || voucher.desc})
            </div>
            <button type="button" class="btn-remove-voucher" onclick="removeVoucher()" title="Bỏ mã giảm giá" aria-label="Bỏ mã giảm giá">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `;
    wrap.style.display = 'block';
}

/**
 * Hủy bỏ voucher đang áp dụng
 */
function removeVoucher() {
    checkoutState.appliedVoucher = null;
    checkoutState.discountAmount = 0;
    sessionStorage.removeItem('reve_applied_voucher');

    const wrap = document.getElementById('appliedVoucherContainer');
    if (wrap) {
        wrap.innerHTML = '';
        wrap.style.display = 'none';
    }

    const input = document.getElementById('voucherInput');
    if (input) input.value = '';

    recalculateCheckoutSummary();
}

/**
 * Tính toán lại tổng tiền thanh toán (Tạm tính + Phí giao hàng cố định 15.000đ - Giảm giá)
 */
function recalculateCheckoutSummary() {
    const subtotal = getCartTotal();
    const shippingFee = checkoutState.shippingFee; // 15.000đ cố định
    const discount = checkoutState.discountAmount || 0;

    const subtotalEl = document.getElementById('checkoutSubtotal');
    const shippingEl = document.getElementById('checkoutShippingFee');
    const discountRow = document.getElementById('checkoutDiscountRow');
    const discountValEl = document.getElementById('checkoutDiscountVal');
    const totalEl = document.getElementById('checkoutTotalPayment');

    if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
    if (shippingEl) shippingEl.textContent = formatCurrency(shippingFee);

    if (discountRow && discountValEl) {
        if (discount > 0 && checkoutState.appliedVoucher) {
            discountRow.style.display = 'flex';
            discountValEl.textContent = `-${formatCurrency(discount)}`;
        } else {
            discountRow.style.display = 'none';
        }
    }

    const totalPayment = Math.max(0, subtotal + shippingFee - discount);
    if (totalEl) totalEl.textContent = formatCurrency(totalPayment);
}

/**
 * Xử lý hoàn tất đặt hàng
 */
async function resolveIntegratedBranchId() {
    if (checkoutState.branchId) return checkoutState.branchId;
    const saved = typeof window.getSelectedBranch === 'function' ? window.getSelectedBranch() : null;
    if (saved && saved.id) {
        checkoutState.branchId = Number(saved.id);
        return checkoutState.branchId;
    }
    if (typeof window.apiGetBranches === 'function') {
        const branches = await window.apiGetBranches();
        const first = Array.isArray(branches) ? branches[0] : null;
        if (first && first.id) {
            if (typeof window.setSelectedBranch === 'function') window.setSelectedBranch(first);
            checkoutState.branchId = Number(first.id);
            return checkoutState.branchId;
        }
    }
    throw new Error('Không tìm thấy chi nhánh hợp lệ.');
}

async function buildIntegratedOrderItems(cart, branchId) {
    const resolved = [];
    for (const item of (cart || [])) {
        let skuId = item.productSkuId ? Number(item.productSkuId) : null;
        if (!skuId && item.productId && typeof window.apiGetProductDetail === 'function') {
            try {
                const detail = await window.apiGetProductDetail(item.productId, branchId);
                if (detail && Array.isArray(detail.skus) && detail.skus.length) {
                    const match = detail.skus.find(s => String(s.size_code || s.variant_label || s.id) === String(item.size)) || detail.skus[0];
                    skuId = match ? Number(match.id) : null;
                }
            } catch (_) {}
        }
        resolved.push({
            productId: item.productId ? Number(item.productId) : undefined,
            productSkuId: skuId || undefined,
            quantity: Number(item.quantity) || 1,
            sugar: item.sugar || undefined,
            ice: item.ice || undefined,
            temp: item.temp || undefined,
            note: item.note || undefined,
            toppingIds: Array.isArray(item.toppings) ? item.toppings.map(t => t.id || t).filter(Boolean) : []
        });
    }
    return resolved;
}

async function refreshIntegratedCheckoutQuote(showToastOnError = false) {
    try {
        const branchId = await resolveIntegratedBranchId();
        const cart = getCart();
        const items = await buildIntegratedOrderItems(cart, branchId);
        const quote = await window.apiQuoteOrder({
            branchId,
            channelCode: 'ONLINE_WEB',
            fulfillmentType: 'DELIVERY',
            voucherCode: checkoutState.appliedVoucher ? checkoutState.appliedVoucher.code : undefined,
            items
        });
        checkoutState.quoteData = quote;
        checkoutState.shippingFee = Number(quote.shippingFee || 0);
        checkoutState.discountAmount = Number(quote.voucherDiscount || 0);
        if (checkoutState.appliedVoucher && quote.appliedVoucherCode) {
            checkoutState.appliedVoucher = {
                code: quote.appliedVoucherCode,
                type: 'fixed',
                discountAmount: Number(quote.voucherDiscount || 0),
                desc: 'Đã xác nhận từ máy chủ'
            };
        }
        const subEl = document.getElementById('checkoutSubtotal');
        const shipEl = document.getElementById('checkoutShippingFee') || document.getElementById('checkoutShipping');
        const discEl = document.getElementById('checkoutDiscountVal') || document.getElementById('checkoutDiscount');
        const discRow = document.getElementById('checkoutDiscountRow');
        const totalEl = document.getElementById('checkoutTotalPayment') || document.getElementById('checkoutTotal');
        if (subEl) subEl.textContent = formatCurrency(Number(quote.subtotal || 0));
        if (shipEl) shipEl.textContent = formatCurrency(Number(quote.shippingFee || 0));
        if (discEl && discRow) {
            const disc = Number(quote.voucherDiscount || 0);
            discRow.style.display = disc > 0 ? 'flex' : 'none';
            discEl.textContent = `-${formatCurrency(disc)}`;
        }
        if (totalEl) totalEl.textContent = formatCurrency(Number(quote.totalAmount || 0));
        return true;
    } catch (err) {
        if (showToastOnError && typeof showToast === 'function') {
            showToast(err?.message || 'Không thể xác nhận báo giá từ máy chủ.', 'error');
        }
        return false;
    }
}

async function handlePlaceOrder(e) {
    e.preventDefault();
    if (checkoutState.isSubmitting) return;

    const nameInput = document.getElementById('checkoutName');
    const phoneInput = document.getElementById('checkoutPhone');
    const addressInput = document.getElementById('checkoutAddress');
    const noteInput = document.getElementById('checkoutNote');

    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const address = addressInput ? addressInput.value.trim() : '';
    const note = noteInput ? noteInput.value.trim() : '';
    const currentUser = getLoggedInUser();
    const email = currentUser && currentUser.email ? currentUser.email : null;

    // Kiểm tra thông tin người nhận
    let isValid = true;

    if (!name) {
        setFieldError('checkoutName', 'Vui lòng nhập họ tên người nhận');
        isValid = false;
    } else {
        clearFieldError('checkoutName');
    }

    if (!phone || !isValidPhone(phone)) {
        setFieldError('checkoutPhone', 'Vui lòng nhập số điện thoại hợp lệ (10 số)');
        isValid = false;
    } else {
        clearFieldError('checkoutPhone');
    }

    if (!address || address.length < 5) {
        setFieldError('checkoutAddress', 'Vui lòng nhập địa chỉ giao nhận chi tiết');
        showToast('Vui lòng nhập địa chỉ giao hàng trước khi đặt hàng.', 'error');
        if (addressInput) addressInput.focus();
        isValid = false;
    } else {
        clearFieldError('checkoutAddress');
    }

    if (!isValid) return;

    const cart = getCart();

    if (window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiCreateOrder === 'function') {
        if (checkoutState.isSubmitting) return;
        checkoutState.isSubmitting = true;
        const submitBtn = document.getElementById('btnPlaceOrder') || document.querySelector('#checkoutForm button[type="submit"], #placeOrderBtn');
        if (submitBtn) submitBtn.disabled = true;

        try {
            const branchId = await resolveIntegratedBranchId();
            const items = await buildIntegratedOrderItems(cart, branchId);
            if (!checkoutState.idempotencyKey) {
                checkoutState.idempotencyKey = `WEB-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
            }
            const payMethod = String(checkoutState.paymentMethod || 'COD').toUpperCase().includes('QR') ? 'VIETQR' : 'COD';
            const res = await window.apiCreateOrder({
                branchId,
                channelCode: 'ONLINE_WEB',
                fulfillmentType: 'DELIVERY',
                customerName: name,
                customerPhone: phone,
                customerEmail: email || undefined,
                shippingAddress: address,
                voucherCode: checkoutState.appliedVoucher ? checkoutState.appliedVoucher.code : undefined,
                paymentMethod: payMethod,
                orderNote: note || undefined,
                items
            }, checkoutState.idempotencyKey);

            checkoutState.idempotencyKey = null;
            showOrderSuccessModal({
                orderCode: res.orderCode,
                customerName: name,
                customerPhone: phone,
                shippingAddress: address,
                totalPayment: Number(res.totalAmount || 0),
                paymentMethod: res.paymentMethod || payMethod,
                accountSetupRequired: Boolean(res.accountSetupRequired)
            }, currentUser);
            clearCart();
        } catch (err) {
            if (typeof showToast === 'function') {
                showToast(err?.message || 'Đặt hàng thất bại. Giỏ hàng của bạn vẫn được giữ nguyên.', 'error');
            }
        } finally {
            checkoutState.isSubmitting = false;
            if (submitBtn) submitBtn.disabled = false;
        }
        return;
    }

    const subtotal = getCartTotal();
    const finalShippingFee = checkoutState.shippingFee; // 15.000đ

    // Phân biệt giảm giá tiền hàng và giảm phí vận chuyển (FE-05A)
    let voucherDiscount = 0;
    let shippingDiscount = 0;
    if (checkoutState.appliedVoucher) {
        const v = checkoutState.appliedVoucher;
        if (v.type === 'shipping') {
            // Voucher vận chuyển không được giảm vượt quá phí giao hàng thực tế
            shippingDiscount = Math.min(finalShippingFee, v.discountAmount || 15000);
        } else if (v.type === 'percent' || v.type === 'percentage') {
            const pct = v.discountPercent || v.value || 0;
            voucherDiscount = Math.round(subtotal * (pct / 100));
            if (v.maxDiscount && voucherDiscount > v.maxDiscount) {
                voucherDiscount = v.maxDiscount;
            }
        } else if (v.type === 'fixed') {
            voucherDiscount = v.discountAmount || v.value || 0;
        }
    }
    voucherDiscount = Math.min(subtotal, voucherDiscount);
    const totalDiscount = voucherDiscount + shippingDiscount;
    const finalTotal = Math.max(0, (subtotal - voucherDiscount) + Math.max(0, finalShippingFee - shippingDiscount));

    // Chuẩn hóa phương thức thanh toán & trạng thái thanh toán (FE-05A)
    const isCOD = checkoutState.paymentMethod === 'COD' || String(checkoutState.paymentMethod).toUpperCase().includes('COD');
    const normalizedPaymentMethod = isCOD ? 'Thanh toán khi nhận hàng (COD)' : 'Chuyển khoản VietQR';
    const initialPaymentStatus = isCOD ? 'Chưa thanh toán' : 'Chờ xác nhận thanh toán';

    // Tài khoản chỉ được tự động cấp sau khi đơn hàng được xác nhận đã thanh toán (VietQR / hoàn tất COD)
    const customerId = currentUser ? (currentUser.id || currentUser.userId || (currentUser.email ? 'USR-' + currentUser.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : null)) : null;

    // Snapshot chi tiết sản phẩm tại thời điểm đặt hàng (FE-05A)
    const snapshotItems = (cart || []).map(item => {
        const qty = item.quantity || 1;
        const uPrice = Number(item.unitPrice || item.price || 0);
        return {
            id: item.id || `item-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            productId: item.productId,
            name: item.name,
            image: item.image,
            category: item.category,
            isDrink: item.isDrink !== false && item.category !== 'banh-ngot' && item.category !== 'phu-kien-reve' && item.category !== 'ca-phe-dong-goi' && item.category !== 'bot-matcha',
            isCombo: Boolean(item.isCombo),
            comboDesc: item.comboDesc || null,
            size: item.size || null,
            sizeName: item.sizeName || null,
            sugar: item.sugar || null,
            ice: item.ice || null,
            temp: item.temp || null,
            capacity: item.capacity || null,
            color: item.color || null,
            toppings: Array.isArray(item.toppings) ? item.toppings.map(t => ({
                id: t.id || null,
                name: t.name || t.id,
                price: Number(t.price || 0),
                portions: t.portions || 1
            })) : [],
            note: item.note || item.customerNote || null,
            quantity: qty,
            unitPrice: uPrice,
            totalPrice: uPrice * qty
        };
    });

    // Tạo mã đơn hàng
    const orderCode = 'REV-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

    // Dữ liệu đơn hàng hoàn chỉnh (FE-05A)
    const orderPayload = {
        orderCode: orderCode,
        customerId: customerId,
        customerName: name,
        customerPhone: phone,
        customerEmail: email || (currentUser ? currentUser.email : null),
        shippingAddress: address,
        orderNote: note,
        paymentMethod: normalizedPaymentMethod,
        paymentStatus: initialPaymentStatus,
        voucherCode: checkoutState.appliedVoucher ? checkoutState.appliedVoucher.code : null,
        items: snapshotItems,
        subtotal: subtotal,
        discountAmount: totalDiscount,
        voucherDiscount: voucherDiscount,
        shippingDiscount: shippingDiscount,
        shippingFee: finalShippingFee,
        totalPayment: finalTotal,
        status: 'Chờ xác nhận',
        statusClass: 'badge-pending',
        pointsAwarded: false,
        createdAt: new Date().toISOString(),
        timeline: [
            {
                time: new Date().toISOString(),
                action: 'Khách hàng đặt hàng thành công trên website',
                user: name,
                role: 'Khách hàng',
                note: 'Khởi tạo đơn hàng mới'
            }
        ],
        auditLogs: [
            {
                orderCode: orderCode,
                fromStatus: null,
                toStatus: 'Chờ xác nhận',
                performedBy: name,
                role: 'Khách hàng',
                timestamp: new Date().toISOString(),
                note: 'Khởi tạo đơn hàng'
            }
        ]
    };

    // Lưu đơn hàng vào localStorage
    try {
        const existingOrders = JSON.parse(localStorage.getItem('reve_orders') || '[]');
        existingOrders.unshift(orderPayload);
        localStorage.setItem('reve_orders', JSON.stringify(existingOrders));
    } catch (e) {
        console.error('Lỗi lưu đơn hàng vào localStorage:', e);
    }

    // Mở modal đặt hàng thành công
    showOrderSuccessModal(orderPayload, currentUser);

    // Đặt hàng xong thì dọn sạch giỏ hàng
    clearCart();
}

/**
 * Hiển thị Modal Đặt hàng thành công
 */
function showOrderSuccessModal(order, currentUser = null) {
    const modal = document.getElementById('orderSuccessModal');
    const overlay = document.getElementById('orderSuccessOverlay');
    if (!modal || !overlay) return;

    const codeEl = document.getElementById('successOrderCode');
    const nameEl = document.getElementById('successCustomerName');
    const phoneEl = document.getElementById('successPhone');
    const addressEl = document.getElementById('successAddress');
    const totalEl = document.getElementById('successTotal');
    const paymentEl = document.getElementById('successPayment');
    const autoBox = document.getElementById('successAutoAccountBox');
    const autoUserEl = document.getElementById('successAutoUsername');

    if (codeEl) codeEl.textContent = order.orderCode;
    if (nameEl) nameEl.textContent = order.customerName;
    if (phoneEl) phoneEl.textContent = order.customerPhone;
    if (addressEl) addressEl.textContent = order.shippingAddress;
    if (totalEl) totalEl.textContent = formatCurrency(order.totalPayment);
    if (paymentEl) paymentEl.textContent = order.paymentMethod;

    if (autoBox) {
        const alreadyRegistered = window.ReveCustomerAuth && typeof window.ReveCustomerAuth.findExistingCustomerAccount === 'function'
            ? Boolean(window.ReveCustomerAuth.findExistingCustomerAccount(order.customerPhone, order.customerEmail))
            : false;
        if (!currentUser && !alreadyRegistered) {
            if (autoUserEl) autoUserEl.textContent = order.customerPhone || order.customerEmail || '';
            autoBox.style.display = 'block';
        } else {
            autoBox.style.display = 'none';
        }
    }

    modal.classList.add('active');
    overlay.classList.add('active');
    document.body.classList.add('overflow-hidden');
}

/**
 * Xóa sạch giỏ hàng
 */
function clearCart() {
    localStorage.removeItem('reve_cart_items');
    sessionStorage.removeItem('reve_applied_voucher');
    updateCartBadge();
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[m];
    });
}
