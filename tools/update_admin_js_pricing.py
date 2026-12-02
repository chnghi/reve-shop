# -*- coding: utf-8 -*-
"""
Script to update frontend/admin/admin.js for FE-05L (Pricing Management)
Replaces old pricing controller with complete 3-tab (+1 supplemental tab) architecture:
- Tab 1: Giá bán hiện hành
- Tab 2: So sánh giá đa thị trường & kênh bán
- Tab 3: Lịch sử điều chỉnh giá
- Tab 4: Danh mục bảng giá & quy tắc ưu tiên
- Add/Adjust Price modal with real-time margin preview and below-cost warning
"""

import os

ADMIN_JS_PATH = os.path.join('frontend', 'admin', 'admin.js')

with open(ADMIN_JS_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# Locate old loadPricingView and pricing controllers
start_idx = content.find("    async function loadPricingView() {")
if start_idx == -1:
    print("Error: Could not find loadPricingView in admin.js")
    exit(1)

# Find the end of old pricing section right before combos or next section
end_idx = content.find("    // ========================================================", start_idx)
if end_idx == -1:
    print("Error: Could not find end boundary of pricing section in admin.js")
    exit(1)

new_pricing_controller = """    // ========================================================
    // PHÂN HỆ QUẢN LÝ BẢNG GIÁ ĐA THỊ TRƯỜNG & KÊNH BÁN (FE-05L)
    // ========================================================
    const pricingState = {
        activeTab: 'current',
        scope: 'ALL',
        channel: 'ALL',
        category: 'ALL',
        itemType: 'ALL',
        status: 'ALL',
        search: '',
        page: 1,
        pageSize: 15,
        compareCategory: 'ALL',
        compareSearch: '',
        historyMarket: 'ALL',
        historySearch: '',
        cachedItems: []
    };

    async function loadPricingView() {
        try {
            const data = await ReveAdminAPI.ensurePricingLoaded();
            pricingState.cachedItems = data.items || [];

            // Đồng bộ bộ lọc với UI
            const sSelect = document.getElementById('filterPricingScope');
            const chSelect = document.getElementById('filterPricingChannel');
            const catSelect = document.getElementById('filterPricingCategory');
            const tSelect = document.getElementById('filterPricingItemType');

            if (sSelect) sSelect.value = pricingState.scope;
            if (chSelect) chSelect.value = pricingState.channel;
            if (catSelect) catSelect.value = pricingState.category;
            if (tSelect) tSelect.value = pricingState.itemType;

            switchPricingTab(pricingState.activeTab);
        } catch (err) {
            console.error('[FE-05L] Lỗi khi tải bảng giá:', err);
            showToast('Không thể tải dữ liệu bảng giá: ' + err.message, 'error');
        }
    }

    function switchPricingTab(tabKey) {
        pricingState.activeTab = tabKey;

        // Cập nhật tab buttons
        const tabs = ['current', 'comparison', 'history', 'books'];
        tabs.forEach(k => {
            const btn = document.getElementById(`pricingTabBtn-${k}`);
            const pane = document.getElementById(`pricingTabContent-${k}`);
            if (btn) {
                if (k === tabKey) btn.classList.add('active');
                else btn.classList.remove('active');
            }
            if (pane) {
                if (k === tabKey) {
                    pane.classList.add('active');
                    pane.style.display = 'block';
                } else {
                    pane.classList.remove('active');
                    pane.style.display = 'none';
                }
            }
        });

        // Render tab content
        if (tabKey === 'current') {
            renderPricingCurrentTab();
        } else if (tabKey === 'comparison') {
            renderPricingComparisonTab();
        } else if (tabKey === 'history') {
            renderPricingHistoryTab();
        }
    }

    // ========================================================
    // TAB 1: GIÁ BÁN HIỆN HÀNH
    // ========================================================
    async function renderPricingCurrentTab() {
        const sInput = document.getElementById('searchPricingInput');
        const sSelect = document.getElementById('filterPricingScope');
        const chSelect = document.getElementById('filterPricingChannel');
        const catSelect = document.getElementById('filterPricingCategory');
        const tSelect = document.getElementById('filterPricingItemType');

        const filters = {
            search: sInput ? sInput.value : pricingState.search,
            scope: sSelect ? sSelect.value : pricingState.scope,
            channel: chSelect ? chSelect.value : pricingState.channel,
            category: catSelect ? catSelect.value : pricingState.category,
            itemType: tSelect ? tSelect.value : pricingState.itemType,
            page: pricingState.page,
            pageSize: pricingState.pageSize
        };

        const res = await ReveAdminAPI.getPricingItems(filters);

        // Cập nhật 4 KPIs
        const kpiActive = document.getElementById('kpiPricingActiveSkus');
        const kpiUpcoming = document.getElementById('kpiPricingUpcoming');
        const kpiMissing = document.getElementById('kpiPricingMissing');
        const kpiBelowCost = document.getElementById('kpiPricingBelowCost');

        if (kpiActive) kpiActive.textContent = res.kpis.activeSkus;
        if (kpiUpcoming) kpiUpcoming.textContent = res.kpis.upcomingCount;
        if (kpiMissing) kpiMissing.textContent = res.kpis.missingCount;
        if (kpiBelowCost) kpiBelowCost.textContent = res.kpis.belowCostCount;

        // Cập nhật Label đếm
        const countLbl = document.getElementById('pricingFilterCountLabel');
        if (countLbl) countLbl.textContent = `Hiển thị ${res.data.length} / ${res.total} món niêm yết`;

        // Render bảng giá
        const tbody = document.getElementById('pricingCurrentTableBody');
        if (tbody) {
            if (res.data.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="10" style="text-align: center; padding: 36px 14px; color: var(--color-text-subtle, #7A6E65);">
                            <i class="fa-solid fa-tags" style="font-size: 28px; opacity: 0.4; margin-bottom: 8px; display: block;"></i>
                            Không tìm thấy món nào phù hợp với bộ lọc hiện tại.
                        </td>
                    </tr>
                `;
            } else {
                let html = '';
                res.data.forEach(m => {
                    let typeBadge = '';
                    if (m.item_type === 'SKU') typeBadge = '<span class="badge" style="background-color: #E3F2FD; color: #1565C0; font-size: 11px;">SKU</span>';
                    else if (m.item_type === 'TOPPING') typeBadge = '<span class="badge" style="background-color: #EDE7F6; color: #512DA8; font-size: 11px;">Topping</span>';
                    else typeBadge = '<span class="badge" style="background-color: #FFF3E0; color: #E65100; font-size: 11px;">Combo</span>';

                    let marginBadge = '—';
                    if (m.margin_pct != null) {
                        if (m.margin_pct >= 70) {
                            marginBadge = `<span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 700; font-size: 11.5px;">${m.margin_pct}%</span>`;
                        } else if (m.margin_pct >= 62) {
                            marginBadge = `<span class="badge" style="background-color: #E0F2F1; color: #00796B; font-weight: 600; font-size: 11.5px;">${m.margin_pct}%</span>`;
                        } else {
                            marginBadge = `<span class="badge" style="background-color: #FFF3E0; color: #C2410C; font-weight: 600; font-size: 11.5px;">${m.margin_pct}%</span>`;
                        }
                    }

                    const cogsFormatted = m.display_cogs > 0 ? formatCurrency(m.display_cogs) : '—';
                    const warningStyle = m.is_below_cost ? 'background-color: #FFEBEE; color: #C62828;' : '';

                    html += `
                        <tr style="${warningStyle}">
                            <td style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E);">${m.sku_code}</td>
                            <td>
                                <strong style="font-size: 13.5px; display: block;">${m.item_name}</strong>
                            </td>
                            <td style="text-align: center;"><span class="tab-badge-pill" style="font-size: 11px; padding: 2px 6px;">${m.size || 'M'}</span></td>
                            <td>${typeBadge} <span style="font-size: 12px; color: #616161; margin-left: 4px;">${m.category}</span></td>
                            <td><span style="font-size: 12px; color: #1565C0; font-weight: 500;">${m.display_scope}</span></td>
                            <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); font-size: 13.5px;">${formatCurrency(m.display_price)}</td>
                            <td style="text-align: right; color: #616161;">${cogsFormatted}</td>
                            <td style="text-align: center;">${marginBadge}</td>
                            <td style="text-align: center;"><span class="badge-status badge-completed" style="font-size: 11px; padding: 2px 6px;">Đang áp dụng</span></td>
                            <td style="text-align: center;">
                                <button type="button" class="btn-table-action" title="Chỉnh sửa giá" onclick="ReveAdminApp.openAdjustPriceModal('${m.sku_code}')">
                                    <i class="fa-solid fa-pen-to-square"></i>
                                </button>
                            </td>
                        </tr>
                    `;
                });
                tbody.innerHTML = html;
            }
        }

        // Render phân trang
        renderPricingPagination(res);
    }

    function renderPricingPagination(res) {
        const info = document.getElementById('pricingPaginationInfo');
        const buttons = document.getElementById('pricingPaginationButtons');

        if (info) info.textContent = `Trang ${res.page} / ${res.totalPages} (Tổng ${res.total} món)`;

        if (buttons) {
            let html = '';
            if (res.page > 1) {
                html += `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setPricingPage(${res.page - 1})"><i class="fa-solid fa-chevron-left"></i></button>`;
            }
            html += `<span style="padding: 4px 10px; font-size: 12px; font-weight: 600;">Trang ${res.page}</span>`;
            if (res.page < res.totalPages) {
                html += `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setPricingPage(${res.page + 1})"><i class="fa-solid fa-chevron-right"></i></button>`;
            }
            buttons.innerHTML = html;
        }
    }

    function setPricingPage(p) {
        pricingState.page = p;
        renderPricingCurrentTab();
    }

    function onPricingSearchInput(val) {
        pricingState.search = val;
        pricingState.page = 1;
        renderPricingCurrentTab();
    }

    function onPricingFilterChange() {
        const sSelect = document.getElementById('filterPricingScope');
        const chSelect = document.getElementById('filterPricingChannel');
        const catSelect = document.getElementById('filterPricingCategory');
        const tSelect = document.getElementById('filterPricingItemType');

        if (sSelect) pricingState.scope = sSelect.value;
        if (chSelect) pricingState.channel = chSelect.value;
        if (catSelect) pricingState.category = catSelect.value;
        if (tSelect) pricingState.itemType = tSelect.value;

        pricingState.page = 1;
        renderPricingCurrentTab();
    }

    function resetPricingFilters() {
        pricingState.scope = 'ALL';
        pricingState.channel = 'ALL';
        pricingState.category = 'ALL';
        pricingState.itemType = 'ALL';
        pricingState.search = '';
        pricingState.page = 1;

        const sInput = document.getElementById('searchPricingInput');
        const sSelect = document.getElementById('filterPricingScope');
        const chSelect = document.getElementById('filterPricingChannel');
        const catSelect = document.getElementById('filterPricingCategory');
        const tSelect = document.getElementById('filterPricingItemType');

        if (sInput) sInput.value = '';
        if (sSelect) sSelect.value = 'ALL';
        if (chSelect) chSelect.value = 'ALL';
        if (catSelect) catSelect.value = 'ALL';
        if (tSelect) tSelect.value = 'ALL';

        renderPricingCurrentTab();
    }

    // ========================================================
    // TAB 2: SO SÁNH GIÁ ĐA THỊ TRƯỜNG & KÊNH BÁN
    // ========================================================
    async function renderPricingComparisonTab() {
        const sInput = document.getElementById('searchCompareInput');
        const catSelect = document.getElementById('filterCompareCategory');

        const filters = {
            search: sInput ? sInput.value : pricingState.compareSearch,
            category: catSelect ? catSelect.value : pricingState.compareCategory
        };

        const res = await ReveAdminAPI.getPricingComparison(filters);

        const countLbl = document.getElementById('compareFilterCountLabel');
        if (countLbl) countLbl.textContent = `Hiển thị ${res.data.length} món so sánh`;

        const tbody = document.getElementById('pricingCompareTableBody');
        if (tbody) {
            if (res.data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; padding: 30px;">Không có dữ liệu so sánh phù hợp.</td></tr>`;
                return;
            }

            let html = '';
            res.data.forEach(m => {
                let diffBadge = '';
                if (m.diff === 0) {
                    diffBadge = '<span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-size: 11px;">Đồng giá</span>';
                } else {
                    diffBadge = `<span class="badge" style="background-color: #FFF3E0; color: #C2410C; font-size: 11px; font-weight: 600;">+${m.diff.toLocaleString()} đ (${m.diff_pct}%)</span>`;
                }

                html += `
                    <tr>
                        <td style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E);">${m.sku_code}</td>
                        <td><strong>${m.item_name}</strong></td>
                        <td style="text-align: center;"><span class="tab-badge-pill" style="font-size: 11px;">${m.size}</span></td>
                        <td style="text-align: right; background-color: #FAF9F8; font-weight: 600;">${formatCurrency(m.hcm_pos)}</td>
                        <td style="text-align: right; background-color: #FAF9F8;">${formatCurrency(m.hcm_web)}</td>
                        <td style="text-align: right; background-color: #FFF9F5; font-weight: 600; color: #C2410C;">${formatCurrency(m.hn_pos)}</td>
                        <td style="text-align: right; background-color: #FFF9F5;">${formatCurrency(m.hn_web)}</td>
                        <td style="text-align: right; background-color: #F4FAF7; font-weight: 600; color: #2E7D32;">${formatCurrency(m.dn_pos)}</td>
                        <td style="text-align: right; background-color: #F4FAF7;">${formatCurrency(m.dn_web)}</td>
                        <td style="text-align: right; color: #2E7D32; font-weight: 600;">${formatCurrency(m.min_price)}</td>
                        <td style="text-align: right; color: #C2410C; font-weight: 600;">${formatCurrency(m.max_price)}</td>
                        <td style="text-align: center;">${diffBadge}</td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
        }
    }

    function onCompareSearchInput(val) {
        pricingState.compareSearch = val;
        renderPricingComparisonTab();
    }

    function onCompareFilterChange() {
        const catSelect = document.getElementById('filterCompareCategory');
        if (catSelect) pricingState.compareCategory = catSelect.value;
        renderPricingComparisonTab();
    }

    // ========================================================
    // TAB 3: LỊCH SỬ ĐIỀU CHỈNH GIÁ (AUDIT LOG)
    // ========================================================
    async function renderPricingHistoryTab() {
        const sInput = document.getElementById('searchHistoryInput');
        const mSelect = document.getElementById('filterHistoryMarket');

        const filters = {
            search: sInput ? sInput.value : pricingState.historySearch,
            market: mSelect ? mSelect.value : pricingState.historyMarket
        };

        const res = await ReveAdminAPI.getPricingHistory(filters);

        const countLbl = document.getElementById('historyFilterCountLabel');
        if (countLbl) countLbl.textContent = `${res.data.length} bản ghi lịch sử`;

        const tbody = document.getElementById('pricingHistoryTableBody');
        if (tbody) {
            if (res.data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 30px;">Chưa có bản ghi lịch sử điều chỉnh nào.</td></tr>`;
                return;
            }

            let html = '';
            res.data.forEach(h => {
                const diffSign = h.price_diff > 0 ? `+${h.price_diff.toLocaleString()} đ` : (h.price_diff < 0 ? `${h.price_diff.toLocaleString()} đ` : '0 đ');
                const diffColor = h.price_diff > 0 ? '#C2410C' : (h.price_diff < 0 ? '#2E7D32' : '#7A6E65');

                html += `
                    <tr>
                        <td style="font-family: monospace; font-size: 11.5px; color: #1565C0;">${h.id}</td>
                        <td style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E);">${h.sku_code}</td>
                        <td><strong>${h.item_name}</strong> <span style="font-size: 11px; color: #7A6E65;">(${h.size})</span></td>
                        <td><span class="tab-badge-pill" style="font-size: 11px;">${h.market_code} / ${h.channel_code}</span></td>
                        <td style="text-align: right; color: #616161;">${formatCurrency(h.old_price)}</td>
                        <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${formatCurrency(h.new_price)}</td>
                        <td style="text-align: center; font-weight: 600; color: ${diffColor};">${diffSign}</td>
                        <td style="font-size: 12px; text-align: center;">${h.effective_from}</td>
                        <td style="font-size: 12px;">${h.created_by}</td>
                        <td style="font-size: 12px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${h.reason}">${h.reason}</td>
                        <td style="text-align: center;"><span class="badge-status badge-completed" style="font-size: 11px; padding: 2px 6px;">ĐÃ ÁP DỤNG</span></td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
        }
    }

    function onHistorySearchInput(val) {
        pricingState.historySearch = val;
        renderPricingHistoryTab();
    }

    function onHistoryFilterChange() {
        const mSelect = document.getElementById('filterHistoryMarket');
        if (mSelect) pricingState.historyMarket = mSelect.value;
        renderPricingHistoryTab();
    }

    // ========================================================
    // MODAL ĐIỀU CHỈNH / TẠO GIÁ MỚI
    // ========================================================
    function openAdjustPriceModal(skuCode = null) {
        const itemSelect = document.getElementById('adjustPriceItemSelect');
        if (itemSelect && pricingState.cachedItems.length > 0) {
            let optHtml = '';
            pricingState.cachedItems.forEach(item => {
                const isSel = (skuCode && item.sku_code === skuCode) ? 'selected' : '';
                optHtml += `<option value="${item.sku_code}" ${isSel}>${item.sku_code} — ${item.item_name} (${item.size || 'M'}) [${item.category}]</option>`;
            });
            itemSelect.innerHTML = optHtml;
        }

        const dateInput = document.getElementById('adjustPriceEffectiveFrom');
        if (dateInput) {
            const now = new Date();
            const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            dateInput.value = localIso;
        }

        const reasonArea = document.getElementById('adjustPriceReason');
        if (reasonArea) reasonArea.value = '';

        const checkEl = document.getElementById('adjustPriceConfirmCheck');
        if (checkEl) checkEl.checked = false;

        onAdjustItemSelectChange();
        openModal('modalAdjustPrice');
    }

    function onAdjustItemSelectChange() {
        const itemSelect = document.getElementById('adjustPriceItemSelect');
        const mSelect = document.getElementById('adjustPriceMarketSelect');
        const currentDisplay = document.getElementById('adjustPriceCurrentDisplay');
        const cogsDisplay = document.getElementById('adjustPriceCogsDisplay');
        const newPriceInput = document.getElementById('adjustPriceNewInput');

        if (!itemSelect) return;
        const sku = itemSelect.value;
        const item = pricingState.cachedItems.find(m => m.sku_code === sku);

        if (item) {
            const market = mSelect ? mSelect.value : 'HCM';
            let currP = item.hcm_pos;
            if (market === 'HN') currP = item.hn_pos;
            else if (market === 'DN') currP = item.dn_pos;

            if (currentDisplay) currentDisplay.textContent = formatCurrency(currP);
            if (cogsDisplay) cogsDisplay.textContent = formatCurrency(item.cogs || 12000);
            if (newPriceInput && (!newPriceInput.value || Number(newPriceInput.value) <= 0)) {
                newPriceInput.value = currP;
            }
        }

        calculatePriceMarginPreview();
    }

    function calculatePriceMarginPreview() {
        const itemSelect = document.getElementById('adjustPriceItemSelect');
        const mSelect = document.getElementById('adjustPriceMarketSelect');
        const newPriceInput = document.getElementById('adjustPriceNewInput');

        if (!itemSelect || !newPriceInput) return;

        const sku = itemSelect.value;
        const item = pricingState.cachedItems.find(m => m.sku_code === sku);
        if (!item) return;

        const market = mSelect ? mSelect.value : 'HCM';
        let oldPrice = item.hcm_pos;
        if (market === 'HN') oldPrice = item.hn_pos;
        else if (market === 'DN') oldPrice = item.dn_pos;

        const newPrice = Number(newPriceInput.value) || 0;
        const cogs = Number(item.cogs || 12000);

        const diffDisplay = document.getElementById('adjustPriceDiffDisplay');
        const netRevDisplay = document.getElementById('adjustPriceNetRevDisplay');
        const gpDisplay = document.getElementById('adjustPriceGrossProfitDisplay');
        const marginDisplay = document.getElementById('adjustPriceMarginDisplay');
        const warningAlert = document.getElementById('adjustPriceWarningAlert');

        const priceDiff = newPrice - oldPrice;
        const diffPct = oldPrice > 0 ? Number(((priceDiff / oldPrice) * 100).toFixed(1)) : 0;
        const sign = priceDiff >= 0 ? '+' : '';

        if (diffDisplay) diffDisplay.textContent = `${sign}${formatCurrency(priceDiff)} (${sign}${diffPct}%)`;

        const netRev = newPrice / 1.08;
        const grossProfit = netRev - cogs;
        const marginPct = netRev > 0 ? Number(((grossProfit / netRev) * 100).toFixed(1)) : 0;

        if (netRevDisplay) netRevDisplay.textContent = formatCurrency(Math.round(netRev));
        if (gpDisplay) {
            gpDisplay.textContent = formatCurrency(Math.round(grossProfit));
            if (grossProfit < 0) gpDisplay.style.color = '#C62828';
            else gpDisplay.style.color = '#2E7D32';
        }
        if (marginDisplay) {
            marginDisplay.textContent = `${marginPct}%`;
            if (marginPct < 62) marginDisplay.style.color = '#C62828';
            else marginDisplay.style.color = '#00796B';
        }

        if (warningAlert) {
            if (newPrice > 0 && newPrice < cogs) {
                warningAlert.style.display = 'block';
            } else {
                warningAlert.style.display = 'none';
            }
        }
    }

    async function savePriceAdjustment() {
        const itemSelect = document.getElementById('adjustPriceItemSelect');
        const mSelect = document.getElementById('adjustPriceMarketSelect');
        const chSelect = document.getElementById('adjustPriceChannelSelect');
        const newPriceInput = document.getElementById('adjustPriceNewInput');
        const effectiveFromInput = document.getElementById('adjustPriceEffectiveFrom');
        const reasonArea = document.getElementById('adjustPriceReason');
        const checkEl = document.getElementById('adjustPriceConfirmCheck');

        if (!itemSelect || !newPriceInput || !reasonArea) return;

        const skuCode = itemSelect.value;
        const market = mSelect ? mSelect.value : 'ALL';
        const channel = chSelect ? chSelect.value : 'ALL';
        const newPrice = Number(newPriceInput.value) || 0;
        const effectiveFrom = effectiveFromInput ? effectiveFromInput.value : '';
        const reason = reasonArea.value ? reasonArea.value.trim() : '';

        if (newPrice <= 0) {
            showToast('Vui lòng nhập mức giá bán hợp lệ lớn hơn 0 VNĐ.', 'warning');
            return;
        }

        if (!reason) {
            showToast('Vui lòng nhập lý do điều chỉnh giá để lưu vào lịch sử.', 'warning');
            return;
        }

        if (checkEl && !checkEl.checked) {
            showToast('Vui lòng tích chọn xác nhận áp dụng mức giá.', 'warning');
            return;
        }

        try {
            const res = await ReveAdminAPI.savePriceAdjustment({
                skuCode,
                market,
                channel,
                newPrice,
                effectiveFrom,
                reason,
                createdBy: 'Vũ Minh Khôi (Quản trị viên)'
            });

            closeModal('modalAdjustPrice');
            showToast(`Đã cập nhật mức giá mới cho ${res.item.item_name}: ${formatCurrency(newPrice)}`, 'success');

            // Cập nhật lại view
            await loadPricingView();
        } catch (err) {
            console.error('[FE-05L] savePriceAdjustment error:', err);
            showToast('Lỗi khi lưu bảng giá: ' + err.message, 'error');
        }
    }

    async function syncPricingToPos() {
        try {
            showToast('Đang đồng bộ bảng giá sang máy POS 6 chi nhánh...', 'info');
            const res = await ReveAdminAPI.syncPricingToPos();
            showToast(res.message, 'success');
        } catch (err) {
            console.error('[FE-05L] syncPricingToPos error:', err);
            showToast('Lỗi đồng bộ máy POS: ' + err.message, 'error');
        }
    }

    async function exportPricingExcel() {
        try {
            showToast('Đang xuất file Excel Bảng Giá Đa Thị Trường (3 Sheet)...', 'info');
            const res = await ReveAdminAPI.exportPricingExcel();
            showToast(`Đã xuất file Excel thành công: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05L] exportPricingExcel error:', err);
            showToast('Lỗi xuất file Excel: ' + err.message, 'error');
        }
    }

    async function exportComparisonPricingExcel() {
        return exportPricingExcel();
    }

    async function exportHistoryPricingExcel() {
        return exportPricingExcel();
    }
"""

content = content[:start_idx] + new_pricing_controller + content[end_idx:]

# Also check exposed methods in window.ReveAdminApp
expose_pos = content.find("        exportPricingExcel,")
if expose_pos != -1:
    old_exp = """        exportPricingExcel,
        syncPricingToPos,
        resetPricingFilters,
        onPricingFilterChange,
        onPricingSearchInput,
        setPricingPage,
        switchPricingTab,
        loadPricingView,"""

    new_exp = """        exportPricingExcel,
        exportComparisonPricingExcel,
        exportHistoryPricingExcel,
        syncPricingToPos,
        resetPricingFilters,
        onPricingFilterChange,
        onPricingSearchInput,
        setPricingPage,
        switchPricingTab,
        loadPricingView,
        onCompareSearchInput,
        onCompareFilterChange,
        onHistorySearchInput,
        onHistoryFilterChange,
        openAdjustPriceModal,
        onAdjustItemSelectChange,
        calculatePriceMarginPreview,
        savePriceAdjustment,"""

    if old_exp in content:
        content = content.replace(old_exp, new_exp)
        print("Updated window.ReveAdminApp exposed methods for FE-05L!")

with open(ADMIN_JS_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated frontend/admin/admin.js with FE-05L pricing controller successfully!")
