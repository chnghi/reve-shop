/**
 * Trang giỏ hàng đầy đủ (/gio-hang/)
 * Render bảng sản phẩm, điều chỉnh số lượng và áp dụng voucher
 */

document.addEventListener('DOMContentLoaded', () => {
    // Chỉ chạy nếu đang ở trang giỏ hàng
    if (document.getElementById('cartPageContent')) {
        renderCartPage();
        updateCartBadge();
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }
});

// Render bảng giỏ hàng đầy đủ
function renderCartPage() {
    const container = document.getElementById('cartPageContent');
    if (!container) return;

    const cart = typeof getCart === 'function' ? getCart() : [];

    if (!cart || cart.length === 0) {
        container.innerHTML = `
            <div class="cart-empty-panel">
                <div class="cart-empty-icon">☕</div>
                <h2 class="cart-empty-title">Giỏ hàng của bạn đang trống</h2>
                <p class="cart-empty-desc">Hãy khám phá thực đơn đồ uống và bánh ngọt thơm ngon từ Rêve nhé!</p>
                <a href="/thuc-don/" class="btn-proceed-checkout" style="display: inline-block; width: auto; padding: 12px 32px;">
                    Khám phá thực đơn ngay
                </a>
            </div>
        `;
        return;
    }

    const totalAmount = typeof getCartTotal === 'function' ? getCartTotal() : 0;
    const totalCount = typeof getCartCount === 'function' ? getCartCount() : 0;

    const rowsHtml = cart.map(item => {
        const maxQty = typeof getItemMaxQuantity === 'function' ? getItemMaxQuantity(item.productId, item.variantId) : 20;
        const optionsList = [];
        if (item.isCombo) {
            const cDesc = item.comboDesc || (item.note && item.note.startsWith('Gồm:') ? item.note : 'Combo 2 món tiết kiệm');
            optionsList.push(cDesc);
        }
        if (item.temp) optionsList.push(item.temp);
        if (item.capacity) {
            const isPkg = item.isPackaged || item.category === 'ca-phe-dong-goi' || item.category === 'bot-matcha';
            if (isPkg) {
                const isBoxOrUnits = item.capacity.toLowerCase().includes('hộp') || item.capacity.toLowerCase().includes('gói');
                optionsList.push(isBoxOrUnits ? `Quy cách: ${item.capacity}` : `Khối lượng: ${item.capacity}`);
            } else if (item.category === 'phu-kien-reve' && item.capacity.toLowerCase().includes('freesize')) {
                optionsList.push(`Kích thước: ${item.capacity}`);
            } else {
                optionsList.push(`Dung tích: ${item.capacity}`);
            }
        }
        if (item.color) optionsList.push(`Màu: ${item.color}`);
        if (item.sizeName) optionsList.push(item.sizeName);
        if (item.sugar) {
            const sugarText = typeof formatSugar === 'function' ? formatSugar(item.sugar) : (item.sugar === '0%' ? 'Không đường' : item.sugar);
            optionsList.push(`Đường: ${sugarText}`);
        }
        if (item.ice && item.temp !== 'Nóng') optionsList.push(`Đá: ${item.ice}`);
        const optionsStr = optionsList.join(' • ');

        let toppingsHtml = '';
        if (item.toppings && item.toppings.length > 0) {
            const toppingStrs = item.toppings.map(t => {
                const countStr = t.portions > 1 ? ` × ${t.portions}` : '';
                return `+ ${escapeHtml(t.name)}${countStr}`;
            });
            toppingsHtml = `<div class="cart-cell-toppings">Topping: ${toppingStrs.join(', ')}</div>`;
        }

        const displayNote = (item.isCombo && item.note && item.note.startsWith('Gồm:')) ? '' : (item.note || item.customerNote || '');
        let noteHtml = '';
        if (displayNote && displayNote.trim()) {
            noteHtml = `<div class="cart-cell-note">"${escapeHtml(displayNote.trim())}"</div>`;
        }

        const escName = escapeHtml(item.name);

        return `
            <div class="cart-item-row" id="cartRow_${item.id}">
                <div class="cart-product-cell">
                    <img src="${item.image}" alt="${escName}" class="cart-thumb-img" onerror="this.src='/assets/Reve_logo.png'">
                    <div class="cart-cell-details">
                        <span class="cart-cell-name">${escName}</span>
                        ${optionsStr ? `<div class="cart-cell-options">${optionsStr}</div>` : ''}
                        ${toppingsHtml}
                        ${noteHtml}
                    </div>
                </div>

                <div class="cart-unit-price">${typeof formatCurrency === 'function' ? formatCurrency(item.unitPrice) : item.unitPrice + ' đ'}</div>

                <div class="cart-qty-stepper qty-stepper-compact">
                    <button type="button" class="btn-step btn-decrease ${item.quantity <= 1 ? 'disabled' : ''}" onclick="handleCartItemQtyChange('${item.id}', -1)" aria-label="Giảm số lượng">−</button>
                    <input type="text" inputmode="numeric" class="qty-input cart-qty-input" value="${item.quantity}" data-item-id="${item.id}" onfocus="this.select()" oninput="handleCartQtyInput(this, '${item.id}')" onblur="handleCartQtyBlur(this, '${item.id}')" onkeydown="if(event.key==='Enter')this.blur()" aria-label="Số lượng sản phẩm">
                    <button type="button" class="btn-step btn-increase ${item.quantity >= maxQty ? 'disabled' : ''}" onclick="handleCartItemQtyChange('${item.id}', 1)" aria-label="Tăng số lượng">+</button>
                </div>

                <div class="cart-line-total">${typeof formatCurrency === 'function' ? formatCurrency(item.unitPrice * item.quantity) : (item.unitPrice * item.quantity) + ' đ'}</div>

                <div class="cart-cell-actions">
                    <button type="button" class="cart-action-icon-btn btn-edit-item" onclick="openEditCartItem('${item.id}')" title="Chỉnh sửa" aria-label="Chỉnh sửa"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg></button>
                    <button type="button" class="cart-action-icon-btn btn-delete-item" onclick="removeItemFromCart('${item.id}')" title="Xóa" aria-label="Xóa">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    const shippingFee = totalAmount > 0 ? 15000 : 0;
    let appliedVoucher = null;
    try {
        appliedVoucher = JSON.parse(sessionStorage.getItem('reve_applied_voucher') || 'null');
    } catch(e) {}

    let discount = 0;
    if (appliedVoucher) {
        // Kiểm tra lại điều kiện minOrder
        if (appliedVoucher.minOrder && totalAmount < appliedVoucher.minOrder) {
            sessionStorage.removeItem('reve_applied_voucher');
            appliedVoucher = null;
        } else if (appliedVoucher.type === 'percent' || appliedVoucher.type === 'percentage') {
            const percent = appliedVoucher.value || appliedVoucher.discountPercent || 0;
            discount = Math.round(totalAmount * (percent / 100));
            if (appliedVoucher.maxDiscount && discount > appliedVoucher.maxDiscount) {
                discount = appliedVoucher.maxDiscount;
            }
        } else if (appliedVoucher.type === 'shipping') {
            discount = Math.min(shippingFee, appliedVoucher.discountAmount || 15000);
        } else if (appliedVoucher.type === 'fixed') {
            discount = appliedVoucher.discountAmount || appliedVoucher.value || 0;
        }
        discount = Math.min(discount, totalAmount);
    }

    const finalCartTotal = Math.max(0, totalAmount + shippingFee - discount);

    container.innerHTML = `
        <div class="cart-layout-grid">
            <!-- Left: Items Table Card -->
            <div class="cart-table-card">
                <div class="cart-table-head">
                    <span>Sản phẩm</span>
                    <span>Đơn giá</span>
                    <span style="text-align:center;">Số lượng</span>
                    <span>Tạm tính</span>
                    <span style="text-align:center;">Thao tác</span>
                </div>
                <div class="cart-items-body">
                    ${rowsHtml}
                </div>
            </div>

            <!-- Right: Order Summary Card -->
            <aside class="order-summary-box">
                <h2 class="summary-title">Tóm Tắt Đơn Hàng</h2>

                <!-- Promo Voucher in Cart -->
                <div style="margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--color-border);">
                    <label for="cartVoucherInput" class="form-field-label" style="display: block; margin-bottom: 8px;">
                        <i class="fa-solid fa-ticket" style="color: var(--color-primary); margin-right: 4px;"></i> Mã Giảm Giá Rêve
                    </label>
                    <div class="voucher-form-wrap">
                        <input type="text" id="cartVoucherInput" class="voucher-input-field" placeholder="REVE30, REVE50K..." value="${appliedVoucher ? escapeHtml(appliedVoucher.code) : ''}">
                        <button type="button" class="btn-voucher-apply" onclick="applyCartVoucher()">Áp Dụng</button>
                    </div>
                    ${appliedVoucher ? `
                        <div class="applied-voucher-badge" style="margin-top: 10px;">
                            <div>
                                <i class="fa-solid fa-tag"></i> Đã áp dụng: <strong>${escapeHtml(appliedVoucher.code)}</strong>
                            </div>
                            <button type="button" class="btn-remove-voucher" onclick="removeCartVoucher()" title="Bỏ mã giảm giá">✕</button>
                        </div>
                    ` : ''}
                </div>

                <div class="summary-rows-wrap">
                    <div class="summary-row">
                        <span>Tổng số lượng:</span>
                        <strong>${totalCount} món</strong>
                    </div>
                    <div class="summary-row">
                        <span>Tạm tính tiền món:</span>
                        <strong>${typeof formatCurrency === 'function' ? formatCurrency(totalAmount) : totalAmount + ' đ'}</strong>
                    </div>
                    <div class="summary-row">
                        <span>Phí giao hàng:</span>
                        <strong>${typeof formatCurrency === 'function' ? formatCurrency(shippingFee) : shippingFee + ' đ'}</strong>
                    </div>
                    ${discount > 0 ? `
                        <div class="summary-row discount-row">
                            <span>Ưu đãi voucher:</span>
                            <strong style="color: var(--color-primary);">- ${typeof formatCurrency === 'function' ? formatCurrency(discount) : discount + ' đ'}</strong>
                        </div>
                    ` : ''}
                    <div class="summary-divider"></div>
                    <div class="summary-row total-row">
                        <span>Tổng thanh toán:</span>
                        <span class="summary-total-val">${typeof formatCurrency === 'function' ? formatCurrency(finalCartTotal) : finalCartTotal + ' đ'}</span>
                    </div>
                </div>

                <div class="summary-actions-wrap">
                    <a href="/thanh-toan/" class="btn-proceed-checkout">
                        Tiến hành thanh toán
                    </a>
                    <a href="/thuc-don/" class="btn-continue-shop">
                        Tiếp tục chọn món
                    </a>
                </div>
            </aside>
        </div>
    `;
}

async function applyCartVoucher() {
    const input = document.getElementById('cartVoucherInput');
    const code = (input ? input.value : '').trim().toUpperCase();
    if (!code) {
        if (typeof showToast === 'function') showToast('Vui lòng nhập mã giảm giá.', 'info');
        return;
    }

    if (window.ReveSession?.mode === 'INTEGRATED' && typeof window.apiQuoteOrder === 'function') {
        const cart = typeof getCart === 'function' ? getCart() : [];
        if (!cart.length) {
            if (typeof showToast === 'function') showToast('Giỏ hàng đang trống.', 'info');
            return;
        }
        try {
            let branch = typeof window.getSelectedBranch === 'function' ? window.getSelectedBranch() : null;
            if (!branch && typeof window.apiGetBranches === 'function') {
                const branches = await window.apiGetBranches();
                branch = Array.isArray(branches) ? branches[0] : null;
                if (branch && typeof window.setSelectedBranch === 'function') window.setSelectedBranch(branch);
            }
            const items = cart.map(it => ({
                productId: it.productId ? Number(it.productId) : undefined,
                productSkuId: it.productSkuId ? Number(it.productSkuId) : undefined,
                quantity: Number(it.quantity) || 1,
                sugar: it.sugar || undefined,
                ice: it.ice || undefined,
                temp: it.temp || undefined,
                note: it.note || undefined,
                toppingIds: Array.isArray(it.toppings) ? it.toppings.map(t => t.id || t).filter(Boolean) : []
            }));
            const quote = await window.apiQuoteOrder({
                branchId: branch ? Number(branch.id) : undefined,
                channelCode: 'ONLINE_WEB',
                fulfillmentType: 'DELIVERY',
                voucherCode: code,
                items
            });
            const voucherObj = {
                code: quote.appliedVoucherCode || code,
                type: 'fixed',
                discountAmount: Number(quote.voucherDiscount || 0),
                desc: 'Đã xác nhận từ máy chủ'
            };
            sessionStorage.setItem('reve_applied_voucher', JSON.stringify(voucherObj));
            if (typeof showToast === 'function') showToast(`Đã áp dụng mã "${voucherObj.code}"!`, 'success');
            renderCartPage();
        } catch (err) {
            sessionStorage.removeItem('reve_applied_voucher');
            if (typeof showToast === 'function') showToast(err?.message || `Mã "${code}" không hợp lệ hoặc không đủ điều kiện.`, 'error');
            renderCartPage();
        }
        return;
    }

    const totalAmount = typeof getCartTotal === 'function' ? getCartTotal() : 0;
    const vouchers = typeof PROMO_VOUCHERS !== 'undefined' ? PROMO_VOUCHERS : [
        { code: "REVE30", type: "percent", discountPercent: 30, maxDiscount: 50000, minOrder: 0, desc: "Giảm 30% tối đa 50K" },
        { code: "FREESHIP", type: "shipping", discountAmount: 15000, minOrder: 0, desc: "Miễn phí giao hàng 15.000đ" },
        { code: "REVE50K", type: "fixed", discountAmount: 50000, minOrder: 150000, desc: "Giảm 50.000đ cho đơn từ 150.000đ" }
    ];
    const voucher = vouchers.find(v => v.code === code);
    if (!voucher) {
        if (typeof showToast === 'function') showToast(`Mã "${code}" không hợp lệ hoặc đã hết hạn.`, 'error');
        return;
    }

    if (voucher.minOrder && totalAmount < voucher.minOrder) {
        if (typeof showToast === 'function') showToast(`Mã "${code}" yêu cầu đơn hàng tối thiểu ${typeof formatCurrency === 'function' ? formatCurrency(voucher.minOrder) : voucher.minOrder + ' đ'}.`, 'error');
        return;
    }

    sessionStorage.setItem('reve_applied_voucher', JSON.stringify(voucher));
    if (typeof showToast === 'function') showToast(`Đã áp dụng mã "${voucher.code}"!`, 'success');
    renderCartPage();
}

function removeCartVoucher() {
    sessionStorage.removeItem('reve_applied_voucher');
    if (typeof showToast === 'function') showToast('Đã bỏ mã giảm giá.', 'info');
    renderCartPage();
}

function escapeHtml(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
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

// Xuất hàm ra global window
if (typeof window !== 'undefined') {
    window.renderCartPage = renderCartPage;
    window.applyCartVoucher = applyCartVoucher;
    window.removeCartVoucher = removeCartVoucher;
    window.escapeHtml = escapeHtml;
}
