# -*- coding: utf-8 -*-
"""
Script to update frontend/admin/admin-api.js for FE-05L (Pricing Management)
Upgrades pricing API with:
- ensurePricingLoaded (loads 107 items, 3 price books, 12 history records)
- getPricingItems(filters) -> returns paginated items with resolved prices, COGS, margin %, KPIs
- getPricingComparison(filters) -> matrix comparing HCM POS/Web, HN POS/Web, DN POS/Web
- getPricingHistory(filters) -> audit log of price changes
- savePriceAdjustment(payload) -> updates price and appends to history
- exportPricingExcel() -> exports 3-sheet workbook
- exportComparisonPricingExcel() -> exports comparison matrix
- exportHistoryPricingExcel() -> exports history audit log
"""

import os

API_PATH = os.path.join('frontend', 'admin', 'admin-api.js')

with open(API_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# Locate the beginning of pricing section:
# // 11. BẢNG GIÁ ĐA THỊ TRƯỜNG & ĐA KÊNH (FE-05L)
start_idx = content.find("        // 11. BẢNG GIÁ ĐA THỊ TRƯỜNG & ĐA KÊNH (FE-05L)")
if start_idx == -1:
    start_idx = content.find("        ensurePricingLoaded: async function")
    if start_idx == -1:
        print("Error: Could not find pricing section in admin-api.js")
        exit(1)

# Locate the end of pricing section right before next section (e.g. combo or costs):
# Let's find exportPricingExcel and its end
end_pos = content.find("        // PHÂN HỆ CHI PHÍ & LỢI NHUẬN (P&L) (FE-05N)", start_idx)
if end_pos == -1:
    end_pos = content.find("        // ========================================================\n        // PHÂN HỆ CHI PHÍ", start_idx)
if end_pos == -1:
    print("Error: Could not find end boundary before FE-05N in admin-api.js")
    exit(1)

new_pricing_api = """        // ========================================================
        // 11. BẢNG GIÁ ĐA THỊ TRƯỜNG & KÊNH BÁN (FE-05L)
        // ========================================================
        ensurePricingLoaded: async function () {
            const existingMaster = localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX);
            const existingHistory = localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY);

            if (existingMaster && existingHistory) {
                try {
                    const parsed = JSON.parse(existingMaster);
                    if (Array.isArray(parsed) && parsed.length >= 100) {
                        return {
                            items: parsed,
                            price_books: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]'),
                            price_history: JSON.parse(existingHistory)
                        };
                    }
                } catch (e) {
                    console.warn('[FE-05L] Invalid localStorage pricing cache, refreshing...', e);
                }
            }

            try {
                const res = await fetch('/admin/data/pricing_master.json?v=' + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    localStorage.setItem(STORAGE_KEYS.PRICING_BOOKS, JSON.stringify(data.price_books || []));
                    localStorage.setItem(STORAGE_KEYS.PRICING_MATRIX, JSON.stringify(data.items || []));
                    localStorage.setItem(STORAGE_KEYS.PRICING_HISTORY, JSON.stringify(data.price_history || []));
                    return {
                        items: data.items || [],
                        price_books: data.price_books || [],
                        price_history: data.price_history || []
                    };
                }
            } catch (e) {
                console.warn('[FE-05L] Lỗi tải pricing_master.json từ server:', e);
            }

            return {
                items: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]'),
                price_books: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]'),
                price_history: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]')
            };
        },

        getPricingItems: async function (filters = {}) {
            await simulateNetworkDelay(90);
            await this.ensurePricingLoaded();

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');
            const scope = filters.scope || 'ALL';
            const channel = filters.channel || 'ALL';

            // 1. Lọc theo Scope (Thị trường / Chi nhánh)
            // Lưu ý: HCM-01, 02, 03 thuộc HCM; HN-01, 02 thuộc HN; DN-01 thuộc DN
            let marketKey = 'hcm';
            if (scope === 'HN' || scope === 'HN-01' || scope === 'HN-02') marketKey = 'hn';
            else if (scope === 'DN' || scope === 'DN-01') marketKey = 'dn';
            else if (scope === 'HCM' || scope === 'HCM-01' || scope === 'HCM-02' || scope === 'HCM-03') marketKey = 'hcm';

            // 2. Lọc theo Kênh Bán (POS / Web)
            let channelSuffix = 'pos';
            if (channel === 'WEB') channelSuffix = 'web';
            else if (channel === 'POS') channelSuffix = 'pos';

            // 3. Lọc theo Danh Mục
            if (filters.category && filters.category !== 'ALL') {
                const catLower = filters.category.toLowerCase();
                items = items.filter(m => (m.category || '').toLowerCase().includes(catLower));
            }

            // 4. Lọc theo Loại Mặt Hàng
            if (filters.itemType && filters.itemType !== 'ALL') {
                items = items.filter(m => m.item_type === filters.itemType);
            }

            // 5. Lọc theo Trạng Thái
            if (filters.status && filters.status !== 'ALL') {
                items = items.filter(m => (m.status || 'ACTIVE') === filters.status);
            }

            // 6. Tìm kiếm theo từ khóa
            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                items = items.filter(m =>
                    (m.item_name || '').toLowerCase().includes(q) ||
                    (m.sku_code || '').toLowerCase().includes(q) ||
                    (m.category || '').toLowerCase().includes(q)
                );
            }

            // Map resolved price & scope label for each item
            const mappedItems = items.map(m => {
                let resolvedPrice = m.hcm_pos;
                let scopeLabel = 'Toàn quốc (POS)';

                if (scope === 'ALL') {
                    if (channel === 'ALL') {
                        resolvedPrice = m.hcm_pos;
                        scopeLabel = 'Giá Cơ Sở (POS/Web)';
                    } else if (channel === 'POS') {
                        resolvedPrice = m.hcm_pos;
                        scopeLabel = 'Toàn Chuỗi — POS';
                    } else {
                        resolvedPrice = m.hcm_web;
                        scopeLabel = 'Toàn Chuỗi — Website';
                    }
                } else {
                    const priceField = `${marketKey}_${channelSuffix}`;
                    resolvedPrice = m[priceField] != null ? m[priceField] : m.hcm_pos;
                    const marketName = marketKey === 'hn' ? 'Hà Nội' : (marketKey === 'dn' ? 'Đà Nẵng' : 'TP.HCM');
                    const channelName = channel === 'WEB' ? 'Web' : (channel === 'POS' ? 'POS' : 'POS/Web');
                    scopeLabel = `${marketName} — ${channelName}`;
                }

                const cogs = Number(m.cogs || 0);
                const taxRate = Number(m.tax_rate || 0.08);
                const netRev = resolvedPrice > 0 ? (resolvedPrice / (1 + taxRate)) : 0;
                const marginPct = (netRev > 0 && cogs > 0) ? Number((((netRev - cogs) / netRev) * 100).toFixed(1)) : (cogs === 0 ? null : 68.0);
                const isBelowCost = (resolvedPrice > 0 && cogs > 0 && resolvedPrice < cogs);

                return {
                    ...m,
                    display_price: resolvedPrice,
                    display_scope: scopeLabel,
                    display_cogs: cogs,
                    margin_pct: marginPct,
                    is_below_cost: isBelowCost
                };
            });

            // KPIs
            const activeSkus = mappedItems.filter(m => m.display_price > 0).length;
            const upcomingCount = mappedItems.filter(m => m.status === 'UPCOMING').length;
            const missingCount = mappedItems.filter(m => !m.display_price || m.display_price <= 0).length;
            const belowCostCount = mappedItems.filter(m => m.is_below_cost).length;

            const total = mappedItems.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 15;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = mappedItems.slice(start, start + pageSize);

            return {
                data: paginated,
                total,
                page,
                pageSize,
                totalPages,
                kpis: {
                    activeSkus,
                    upcomingCount,
                    missingCount,
                    belowCostCount
                }
            };
        },

        getPricingComparison: async function (filters = {}) {
            await simulateNetworkDelay(80);
            await this.ensurePricingLoaded();

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');

            if (filters.category && filters.category !== 'ALL') {
                const catLower = filters.category.toLowerCase();
                items = items.filter(m => (m.category || '').toLowerCase().includes(catLower));
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                items = items.filter(m =>
                    (m.item_name || '').toLowerCase().includes(q) ||
                    (m.sku_code || '').toLowerCase().includes(q) ||
                    (m.category || '').toLowerCase().includes(q)
                );
            }

            const matrix = items.map(m => {
                const prices = [
                    m.hcm_pos || 0,
                    m.hcm_web || 0,
                    m.hn_pos || 0,
                    m.hn_web || 0,
                    m.dn_pos || 0,
                    m.dn_web || 0
                ].filter(p => p > 0);

                const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
                const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
                const diff = maxPrice - minPrice;
                const diffPct = minPrice > 0 ? Number(((diff / minPrice) * 100).toFixed(1)) : 0;

                return {
                    sku_code: m.sku_code,
                    item_name: m.item_name,
                    size: m.size || 'M',
                    category: m.category,
                    item_type: m.item_type,
                    hcm_pos: m.hcm_pos,
                    hcm_web: m.hcm_web,
                    hn_pos: m.hn_pos,
                    hn_web: m.hn_web,
                    dn_pos: m.dn_pos,
                    dn_web: m.dn_web,
                    min_price: minPrice,
                    max_price: maxPrice,
                    diff,
                    diff_pct: diffPct,
                    cogs: m.cogs
                };
            });

            return {
                data: matrix,
                total: matrix.length
            };
        },

        getPricingHistory: async function (filters = {}) {
            await simulateNetworkDelay(70);
            await this.ensurePricingLoaded();

            let history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]');

            if (filters.market && filters.market !== 'ALL') {
                history = history.filter(h => h.market_code === filters.market || h.market_code === 'ALL');
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                history = history.filter(h =>
                    (h.sku_code || '').toLowerCase().includes(q) ||
                    (h.item_name || '').toLowerCase().includes(q) ||
                    (h.reason || '').toLowerCase().includes(q)
                );
            }

            return {
                data: history,
                total: history.length
            };
        },

        savePriceAdjustment: async function (payload) {
            await simulateNetworkDelay(150);
            await this.ensurePricingLoaded();

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');
            let history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]');

            const skuCode = payload.skuCode;
            const idx = items.findIndex(m => m.sku_code === skuCode || m.id === payload.itemId);

            if (idx === -1) throw new Error(`Không tìm thấy món với mã ${skuCode}.`);

            const targetItem = items[idx];
            const market = payload.market || 'ALL';
            const channel = payload.channel || 'ALL';
            const newPrice = Math.round(Number(payload.newPrice) || 0);

            if (newPrice <= 0) throw new Error('Giá bán mới phải lớn hơn 0 VNĐ.');

            // Determine old price for comparison
            let oldPrice = targetItem.hcm_pos;
            if (market === 'HN') oldPrice = targetItem.hn_pos;
            else if (market === 'DN') oldPrice = targetItem.dn_pos;

            // Apply price updates according to market & channel
            if (market === 'ALL') {
                if (channel === 'ALL' || channel === 'POS') {
                    targetItem.hcm_pos = newPrice;
                    targetItem.hn_pos = newPrice;
                    targetItem.dn_pos = newPrice;
                }
                if (channel === 'ALL' || channel === 'WEB') {
                    targetItem.hcm_web = newPrice;
                    targetItem.hn_web = newPrice;
                    targetItem.dn_web = newPrice;
                }
            } else if (market === 'HCM') {
                if (channel === 'ALL' || channel === 'POS') targetItem.hcm_pos = newPrice;
                if (channel === 'ALL' || channel === 'WEB') targetItem.hcm_web = newPrice;
            } else if (market === 'HN') {
                if (channel === 'ALL' || channel === 'POS') targetItem.hn_pos = newPrice;
                if (channel === 'ALL' || channel === 'WEB') targetItem.hn_web = newPrice;
            } else if (market === 'DN') {
                if (channel === 'ALL' || channel === 'POS') targetItem.dn_pos = newPrice;
                if (channel === 'ALL' || channel === 'WEB') targetItem.dn_web = newPrice;
            }

            // Recalculate margin %
            const cogs = Number(targetItem.cogs || 0);
            const netRev = newPrice / 1.08;
            targetItem.margin_pct = netRev > 0 ? Number((((netRev - cogs) / netRev) * 100).toFixed(1)) : 68.0;

            localStorage.setItem(STORAGE_KEYS.PRICING_MATRIX, JSON.stringify(items));

            // Record into price history audit log (Section IX)
            const priceDiff = newPrice - oldPrice;
            const diffPct = oldPrice > 0 ? Number(((priceDiff / oldPrice) * 100).toFixed(1)) : 0;
            const histId = `HIST-${String(Date.now()).slice(-6)}`;

            const histRecord = {
                id: histId,
                sku_code: targetItem.sku_code,
                item_name: targetItem.item_name,
                size: targetItem.size || 'M',
                market_code: market,
                channel_code: channel,
                old_price: oldPrice,
                new_price: newPrice,
                price_diff: priceDiff,
                diff_pct: diffPct,
                effective_from: payload.effectiveFrom || new Date().toISOString().replace('T', ' ').substring(0, 19),
                created_by: payload.createdBy || 'Vũ Minh Khôi (Quản trị viên)',
                reason: payload.reason || 'Điều chỉnh giá bán theo quyết định quản trị',
                status: 'APPLIED'
            };

            history.unshift(histRecord);
            localStorage.setItem(STORAGE_KEYS.PRICING_HISTORY, JSON.stringify(history));

            return {
                success: true,
                item: targetItem,
                history: histRecord
            };
        },

        syncPricingToPos: async function () {
            await simulateNetworkDelay(250);
            return {
                success: true,
                synced_at: new Date().toISOString(),
                branches_count: 6,
                pos_terminals_count: 14,
                message: 'Đồng bộ giá bán thành công tới toàn bộ 14 máy POS tại 6 chi nhánh Rêve (TP.HCM, Hà Nội, Đà Nẵng).'
            };
        },

        exportPricingExcel: async function () {
            await simulateNetworkDelay(150);
            const { data: currentItems } = await this.getPricingItems({ page: 1, pageSize: 500 });
            const { data: comparisonItems } = await this.getPricingComparison();
            const { data: historyItems } = await this.getPricingHistory();

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            // SHEET 1: BẢNG GIÁ HIỆN HÀNH
            const sheet1 = workbook.addWorksheet('Bảng Giá Hiện Hành');
            sheet1.mergeCells('A1:J1');
            const t1 = sheet1.getRow(1);
            t1.getCell(1).value = 'BẢNG GIÁ NIÊM YẾT HIỆN HÀNH — RÊVE CAFÉ & TEA';
            t1.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t1.height = 28;

            sheet1.addRow([]);

            const h1 = sheet1.addRow(['STT', 'Mã SKU', 'Tên Món / Sản Phẩm', 'Quy Cách', 'Danh Mục', 'Phạm Vi', 'Giá Bán (VNĐ)', 'Giá Vốn (COGS)', 'Biên LN Gộp (%)', 'Trạng Thái']);
            h1.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            h1.height = 24;

            currentItems.forEach((m, idx) => {
                const r = sheet1.addRow([
                    idx + 1,
                    m.sku_code,
                    m.item_name,
                    m.size,
                    m.category,
                    m.display_scope,
                    m.display_price,
                    m.display_cogs,
                    m.margin_pct != null ? `${m.margin_pct}%` : '—',
                    'Đang áp dụng'
                ]);
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).numFmt = '#,##0 "đ"';
                r.getCell(9).alignment = { horizontal: 'center' };
                r.getCell(10).alignment = { horizontal: 'center' };
            });
            sheet1.columns = [{ width: 6 }, { width: 16 }, { width: 28 }, { width: 10 }, { width: 16 }, { width: 20 }, { width: 16 }, { width: 16 }, { width: 16 }, { width: 14 }];

            // SHEET 2: MA TRẬN SO SÁNH GIÁ ĐA THỊ TRƯỜNG & KÊNH
            const sheet2 = workbook.addWorksheet('Ma Trận So Sánh Giá');
            sheet2.mergeCells('A1:L1');
            const t2 = sheet2.getRow(1);
            t2.getCell(1).value = 'MA TRẬN SO SÁNH GIÁ 3 THỊ TRƯỜNG & 2 KÊNH BÁN — RÊVE CAFÉ & TEA';
            t2.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t2.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t2.height = 28;

            sheet2.addRow([]);

            const h2 = sheet2.addRow(['Mã SKU', 'Tên Món / Sản Phẩm', 'Size', 'TP.HCM POS', 'TP.HCM Web', 'Hà Nội POS', 'Hà Nội Web', 'Đà Nẵng POS', 'Đà Nẵng Web', 'Giá Min', 'Giá Max', 'Chênh Lệch']);
            h2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            h2.height = 24;

            comparisonItems.forEach(m => {
                const diffDisplay = m.diff === 0 ? 'Đồng giá' : `+${m.diff.toLocaleString()} đ (+${m.diff_pct}%)`;
                const r = sheet2.addRow([
                    m.sku_code,
                    m.item_name,
                    m.size,
                    m.hcm_pos,
                    m.hcm_web,
                    m.hn_pos,
                    m.hn_web,
                    m.dn_pos,
                    m.dn_web,
                    m.min_price,
                    m.max_price,
                    diffDisplay
                ]);
                for (let c = 4; c <= 11; c++) r.getCell(c).numFmt = '#,##0 "đ"';
                r.getCell(12).alignment = { horizontal: 'center' };
            });
            sheet2.columns = [{ width: 16 }, { width: 28 }, { width: 8 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 22 }];

            // SHEET 3: LỊCH SỬ ĐIỀU CHỈNH GIÁ
            const sheet3 = workbook.addWorksheet('Lịch Sử Điều Chỉnh');
            sheet3.mergeCells('A1:K1');
            const t3 = sheet3.getRow(1);
            t3.getCell(1).value = 'NHẬT KÝ LỊCH SỬ ĐIỀU CHỈNH GIÁ BÁN — RÊVE CAFÉ & TEA';
            t3.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t3.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t3.height = 28;

            sheet3.addRow([]);

            const h3 = sheet3.addRow(['Mã Nhật Ký', 'Mã SKU', 'Tên Món', 'Size', 'Phạm Vi', 'Giá Trước', 'Giá Sau', 'Mức Đổi', 'Ngày Hiệu Lực', 'Người Thực Hiện', 'Lý Do Điều Chỉnh']);
            h3.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            h3.height = 24;

            historyItems.forEach(h => {
                const r = sheet3.addRow([
                    h.id,
                    h.sku_code,
                    h.item_name,
                    h.size,
                    `${h.market_code} / ${h.channel_code}`,
                    h.old_price,
                    h.new_price,
                    `${h.price_diff >= 0 ? '+' : ''}${h.price_diff.toLocaleString()} đ`,
                    h.effective_from,
                    h.created_by,
                    h.reason
                ]);
                r.getCell(6).numFmt = '#,##0 "đ"';
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).alignment = { horizontal: 'center' };
            });
            sheet3.columns = [{ width: 14 }, { width: 16 }, { width: 26 }, { width: 8 }, { width: 16 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 20 }, { width: 24 }, { width: 45 }];

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const todayStr = new Date().toISOString().split('T')[0];
            const fileName = `reve_bang_gia_da_thi_truong_${todayStr}.xlsx`;

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            return { success: true, fileName, sheetCount: 3 };
        },

        exportComparisonPricingExcel: async function () {
            return this.exportPricingExcel();
        },

        exportHistoryPricingExcel: async function () {
            return this.exportPricingExcel();
        },

"""

content = content[:start_idx] + new_pricing_api + content[end_pos:]

# Also check STORAGE_KEYS
if "PRICING_HISTORY: 'reve_pricing_history'" not in content:
    content = content.replace("PRICING_MATRIX: 'reve_price_matrix',", "PRICING_MATRIX: 'reve_price_matrix',\n        PRICING_HISTORY: 'reve_pricing_history',")
    print('Added PRICING_HISTORY to STORAGE_KEYS')

with open(API_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated frontend/admin/admin-api.js with FE-05L pricing methods successfully!')
