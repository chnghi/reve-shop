path = 'frontend/admin/admin-api.js'
text = open(path, encoding='utf-8').read()

# 1. Add BI_REPORTS_MASTER to STORAGE_KEYS if not present & add memory cache var
if 'BI_REPORTS_MASTER' not in text:
    text = text.replace(
        "OPERATING_EXPENSES: 'reve_operating_expenses'\n    };",
        "OPERATING_EXPENSES: 'reve_operating_expenses',\n        BI_REPORTS_MASTER: 'reve_bi_reports_master',\n        DSS_ACTIONS: 'reve_dss_actions'\n    };\n\n    let _biMasterMemoryCache = null;"
    )

# 2. Replace getDashboardStats
old_dash_start = text.find('        // 2. DỊCH VỤ DASHBOARD & CHỈ SỐ KPI')
old_dash_end = text.find('        // 3. DỊCH VỤ QUẢN LÝ ĐƠN HÀNG', old_dash_start)
if old_dash_start == -1 or old_dash_end == -1:
    raise RuntimeError('Could not find getDashboardStats block')

new_dash_block = '''        // 2. DỊCH VỤ DASHBOARD & CHỈ SỐ KPI (FE-05G — ĐỐI SOÁT DB V2)
        ensureBiReportsLoaded: async function () {
            if (_biMasterMemoryCache && _biMasterMemoryCache.period_branch_stats) {
                return _biMasterMemoryCache;
            }
            try {
                const res = await fetch('/admin/data/bi_reports_master.json?v=' + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.period_branch_stats) {
                        _biMasterMemoryCache = data;
                        return data;
                    }
                }
            } catch (e) {
                console.warn('[FE-05G] Không thể fetch bi_reports_master.json:', e);
            }
            return {
                anchor_date: '2026-11-30',
                markets: [],
                branches: [],
                customers_summary: { total_customers: 600, active_loyalty_members: 600 },
                period_branch_stats: {},
                channel_breakdown: {},
                monthly_series: [],
                daily_nov_series: [],
                category_stats: {},
                top_products_nov: [],
                top_combos_nov: [],
                hourly_workload_nov: [],
                weather_impact: [],
                calendar_events: [],
                voucher_performance: []
            };
        },

        _filterRowsByScope: function (rows, scope = {}) {
            if (!Array.isArray(rows)) return [];
            const branchCode = scope.branchCode || scope.branch || 'all';
            const marketId = scope.marketId || scope.market || 'all';
            if (branchCode && branchCode !== 'all' && branchCode !== 'ALL') {
                return rows.filter(r => r.branch_code === branchCode);
            }
            if (marketId && marketId !== 'all' && marketId !== 'ALL') {
                return rows.filter(r => r.market_code === marketId);
            }
            return rows;
        },

        getDashboardStats: async function (dateRange = 'month', scope = {}) {
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');

            const periodKey = bi.period_branch_stats[dateRange] ? dateRange : 'month';
            const pObj = bi.period_branch_stats[periodKey] || { label: 'Tháng 11/2026', hq_opex: 0, by_branch: [] };
            const scopedBranches = this._filterRowsByScope(pObj.by_branch || [], scope);

            const isAllScope = (!scope.branchCode || scope.branchCode === 'all' || scope.branchCode === 'ALL')
                && (!scope.marketId || scope.marketId === 'all' || scope.marketId === 'ALL');

            const totalOrders = scopedBranches.reduce((s, r) => s + (r.total_orders || 0), 0);
            const completedOrders = scopedBranches.reduce((s, r) => s + (r.completed_orders || 0), 0);
            const cancelledOrdersCount = scopedBranches.reduce((s, r) => s + (r.cancelled_orders || 0), 0);
            const totalSubtotal = scopedBranches.reduce((s, r) => s + (r.gross_sales || 0), 0);
            const totalDiscount = scopedBranches.reduce((s, r) => s + (r.discount_amount || 0), 0);
            const totalShipping = scopedBranches.reduce((s, r) => s + (r.shipping_fee || 0), 0);
            const totalRevenue = scopedBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
            const estimatedCOGS = scopedBranches.reduce((s, r) => s + (r.cogs || 0), 0);
            const grossProfit = totalRevenue - estimatedCOGS;
            const profitMargin = totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0;
            const branchOpexSum = scopedBranches.reduce((s, r) => s + (r.opex || 0), 0);
            const hqOpex = isAllScope ? (pObj.hq_opex || 0) : 0;
            const totalOpex = branchOpexSum + hqOpex;
            const profitAfterOpex = grossProfit - totalOpex;
            const operatingMargin = totalRevenue > 0 ? Number(((profitAfterOpex / totalRevenue) * 100).toFixed(1)) : 0;
            const aov = completedOrders > 0 ? Math.round(totalRevenue / completedOrders) : 0;
            const cancelRatePct = totalOrders > 0 ? Number(((cancelledOrdersCount / totalOrders) * 100).toFixed(1)) : 0;

            // So sánh MoM (nếu là tháng 11/2026 so với tháng 10/2026)
            const lastMonthBranches = this._filterRowsByScope((bi.period_branch_stats.last_month || {}).by_branch || [], scope);
            const lastMonthRev = lastMonthBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
            const momGrowthPct = (periodKey === 'month' && lastMonthRev > 0)
                ? Number((((totalRevenue - lastMonthRev) / lastMonthRev) * 100).toFixed(2))
                : null;

            // Doanh thu ngày gần nhất (30/11/2026) & tháng 11/2026 theo phạm vi
            const todayBranches = this._filterRowsByScope((bi.period_branch_stats.today || {}).by_branch || [], scope);
            const todayRevenue = todayBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
            const novBranches = this._filterRowsByScope((bi.period_branch_stats.month || {}).by_branch || [], scope);
            const monthRevenue = novBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);

            // Tổng khách hàng V2 & hoạt động trong kỳ
            const totalCustomers = Math.max(bi.customers_summary?.total_customers || 600, customers.length);
            const activeCustomers = scopedBranches.reduce((s, r) => s + (r.active_customers || 0), 0);

            // Đơn hàng live trong localStorage cần xử lý ngay
            const livePendingCount = orders.filter(o => {
                const st = normalizeOrderStatus(o.status);
                return st === 'Chờ xác nhận' || st === 'Đã xác nhận' || st === 'Đang chuẩn bị';
            }).length;

            const statusCounts = {
                pending: livePendingCount,
                completed: completedOrders,
                cancelled: cancelledOrdersCount
            };

            // Biểu đồ chuỗi thời gian thích ứng theo dateRange
            let tsLabels = [];
            let tsRevenues = [];
            let tsOrders = [];
            if (periodKey === 'today') {
                const hourlyScoped = this._filterRowsByScope(bi.hourly_workload_nov || [], scope);
                const byHour = {};
                hourlyScoped.forEach(h => {
                    if (!byHour[h.hour]) byHour[h.hour] = { rev: 0, ord: 0 };
                    byHour[h.hour].rev += Number(h.avg_revenue || 0);
                    byHour[h.hour].ord += Number(h.avg_orders || 0);
                });
                Object.keys(byHour).map(Number).sort((a, b) => a - b).forEach(hr => {
                    tsLabels.push(`${String(hr).padStart(2, '0')}:00`);
                    tsRevenues.push(Math.round(byHour[hr].rev));
                    tsOrders.push(Math.round(byHour[hr].ord));
                });
            } else if (periodKey === '7days' || periodKey === 'month' || periodKey === 'last_month') {
                const dailyScoped = this._filterRowsByScope(bi.daily_nov_series || [], scope);
                const byDay = {};
                dailyScoped.forEach(d => {
                    if (!byDay[d.date]) byDay[d.date] = { rev: 0, ord: 0 };
                    byDay[d.date].rev += (d.net_revenue || 0);
                    byDay[d.date].ord += (d.orders || 0);
                });
                let dayKeys = Object.keys(byDay).sort();
                if (periodKey === '7days') dayKeys = dayKeys.slice(-7);
                dayKeys.forEach(dk => {
                    const parts = dk.split('-');
                    tsLabels.push(`${parts[2]}/${parts[1]}`);
                    tsRevenues.push(byDay[dk].rev);
                    tsOrders.push(byDay[dk].ord);
                });
            } else {
                const monthlyScoped = this._filterRowsByScope(bi.monthly_series || [], scope);
                const byMonth = {};
                monthlyScoped.forEach(m => {
                    if (periodKey === 'year' && !m.month.startsWith('2026-')) return;
                    if (periodKey === 'quarter' && m.month !== '2026-10' && m.month !== '2026-11') return;
                    if (!byMonth[m.month]) byMonth[m.month] = { rev: 0, ord: 0 };
                    byMonth[m.month].rev += (m.net_revenue || 0);
                    byMonth[m.month].ord += (m.orders || 0);
                });
                Object.keys(byMonth).sort().forEach(mk => {
                    const [yr, mo] = mk.split('-');
                    tsLabels.push(`T${mo}/${yr.slice(2)}`);
                    tsRevenues.push(byMonth[mk].rev);
                    tsOrders.push(byMonth[mk].ord);
                });
            }

            // Phân bổ Kênh bán & Phương thức nhận hàng
            const chScoped = this._filterRowsByScope(bi.channel_breakdown[periodKey] || [], scope);
            const ffMap = {
                DINE_IN: { label: 'POS — Dùng tại quán', rev: 0, orders: 0, color: '#8C292E' },
                TAKEAWAY: { label: 'POS — Mang đi', rev: 0, orders: 0, color: '#C27D00' },
                DELIVERY: { label: 'Website — Giao hàng', rev: 0, orders: 0, color: '#0288D1' },
                STORE_PICKUP: { label: 'Website — Nhận tại quán', rev: 0, orders: 0, color: '#2E7D32' }
            };
            chScoped.forEach(c => {
                const slot = ffMap[c.fulfillment_type];
                if (slot) {
                    slot.rev += (c.net_revenue || 0);
                    slot.orders += (c.orders || 0);
                }
            });
            const ffItems = Object.values(ffMap);

            // Top 10 sản phẩm bán chạy (từ V2 T11/2026)
            const top10 = (bi.top_products_nov || []).slice(0, 10);
            const catList = bi.category_stats[periodKey] || bi.category_stats.month || [];

            // Ma trận tóm tắt 6 chi nhánh (hoặc chi nhánh thuộc phạm vi)
            const branchMetaMap = {};
            (bi.branches || []).forEach(b => { branchMetaMap[b.code] = b; });
            const branchSummary = scopedBranches.map(b => {
                const meta = branchMetaMap[b.branch_code] || {};
                const gm = b.net_revenue > 0 ? Number(((b.gross_profit / b.net_revenue) * 100).toFixed(1)) : 0;
                const bAov = b.completed_orders > 0 ? Math.round(b.net_revenue / b.completed_orders) : 0;
                const bTot = (b.total_orders || 0);
                const bCancel = bTot > 0 ? Number(((b.cancelled_orders / bTot) * 100).toFixed(1)) : 0;
                return {
                    ...b,
                    branch_name: meta.name || b.branch_code,
                    market_name: meta.market_name || b.market_code,
                    gross_margin_pct: gm,
                    aov: bAov,
                    cancel_rate_pct: bCancel
                };
            }).sort((a, b) => b.net_revenue - a.net_revenue);

            return {
                periodKey,
                periodLabel: pObj.label,
                summary: {
                    totalRevenue,
                    todayRevenue,
                    monthRevenue,
                    totalSubtotal,
                    totalDiscount,
                    totalShipping,
                    estimatedCOGS,
                    grossProfit,
                    profitMargin,
                    totalOpex,
                    hqOpex,
                    profitAfterOpex,
                    operatingMargin,
                    totalOrders,
                    activeOrders: completedOrders,
                    cancelledOrdersCount,
                    cancelRatePct,
                    totalCustomers,
                    activeCustomers,
                    aov,
                    momGrowthPct,
                    statusCounts
                },
                charts: {
                    timeSeries: {
                        labels: tsLabels,
                        revenues: tsRevenues,
                        ordersCount: tsOrders
                    },
                    topProducts: {
                        labels: top10.map(p => p.name),
                        quantities: top10.map(p => p.qty),
                        revenues: top10.map(p => p.revenue)
                    },
                    categoryRevenue: {
                        labels: catList.map(c => c.category),
                        values: catList.map(c => c.revenue),
                        quantities: catList.map(c => c.qty),
                        cogs: catList.map(c => c.cogs)
                    },
                    statusDistribution: {
                        labels: ffItems.map(f => f.label),
                        counts: ffItems.map(f => f.orders),
                        revenues: ffItems.map(f => f.rev),
                        colors: ffItems.map(f => f.color)
                    }
                },
                branchSummary
            };
        },

'''

text = text[:old_dash_start] + new_dash_block + text[old_dash_end:]

# 3. Replace getReportsData & add exportReportsExcel
old_rep_start = text.find('        // 8. BÁO CÁO & XUẤT FILE CSV')
old_rep_end = text.find('        exportReportToCSV:', old_rep_start)
if old_rep_start == -1 or old_rep_end == -1:
    raise RuntimeError('Could not find getReportsData block')

new_rep_block = '''        // 8. BÁO CÁO KINH DOANH ĐA CHIỀU & XUẤT EXCEL (FE-05G)
        getReportsData: async function (dateRange = 'month', scope = {}) {
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const stats = await this.getDashboardStats(dateRange, scope);
            const periodKey = stats.periodKey || 'month';
            const chScoped = this._filterRowsByScope(bi.channel_breakdown[periodKey] || [], scope);

            // Gộp theo 2 Kênh bán hàng (POS & Website) & 4 Phương thức nhận hàng
            const channelTotals = {
                IN_STORE: { channel_code: 'IN_STORE', channel_name: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0 },
                ONLINE_WEB: { channel_code: 'ONLINE_WEB', channel_name: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0 }
            };
            const fulfillmentTotals = {
                DINE_IN: { code: 'DINE_IN', label: 'Dùng tại quán', channel: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0 },
                TAKEAWAY: { code: 'TAKEAWAY', label: 'Mang đi', channel: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0 },
                DELIVERY: { code: 'DELIVERY', label: 'Giao hàng tận nơi', channel: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0 },
                STORE_PICKUP: { code: 'STORE_PICKUP', label: 'Đặt trước lấy tại quán', channel: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0 }
            };
            chScoped.forEach(r => {
                if (channelTotals[r.channel_code]) {
                    channelTotals[r.channel_code].orders += (r.orders || 0);
                    channelTotals[r.channel_code].net_revenue += (r.net_revenue || 0);
                }
                if (fulfillmentTotals[r.fulfillment_type]) {
                    fulfillmentTotals[r.fulfillment_type].orders += (r.orders || 0);
                    fulfillmentTotals[r.fulfillment_type].net_revenue += (r.net_revenue || 0);
                }
            });

            // Nhóm theo 3 Thị trường
            const marketNames = { HCM: 'TP. Hồ Chí Minh', HN: 'Hà Nội', DN: 'Đà Nẵng' };
            const marketMap = {};
            stats.branchSummary.forEach(b => {
                if (!marketMap[b.market_code]) {
                    marketMap[b.market_code] = { market_code: b.market_code, market_name: marketNames[b.market_code] || b.market_code, branch_count: 0, completed_orders: 0, net_revenue: 0, gross_profit: 0 };
                }
                marketMap[b.market_code].branch_count += 1;
                marketMap[b.market_code].completed_orders += b.completed_orders;
                marketMap[b.market_code].net_revenue += b.net_revenue;
                marketMap[b.market_code].gross_profit += b.gross_profit;
            });

            return {
                stats,
                periodLabel: stats.periodLabel,
                channels: Object.values(channelTotals),
                fulfillments: Object.values(fulfillmentTotals),
                markets: Object.values(marketMap).sort((a, b) => b.net_revenue - a.net_revenue),
                categories: bi.category_stats[periodKey] || bi.category_stats.month || [],
                topProducts: bi.top_products_nov || [],
                topCombos: bi.top_combos_nov || [],
                vouchers: bi.voucher_performance || []
            };
        },

        exportReportsExcel: async function (dateRange = 'month', scope = {}) {
            await simulateNetworkDelay(120);
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }
            const rep = await this.getReportsData(dateRange, scope);
            const s = rep.stats.summary;

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            // SHEET 1: TỔNG QUAN TÀI CHÍNH
            const sh1 = workbook.addWorksheet('Tổng Quan Doanh Thu');
            sh1.mergeCells('A1:D1');
            sh1.getCell('A1').value = `BÁO CÁO KINH DOANH TỔNG HỢP — ${rep.periodLabel.toUpperCase()}`;
            sh1.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            sh1.getRow(1).height = 28;
            sh1.addRow([]);
            const h1 = sh1.addRow(['Chỉ Tiêu Kinh Doanh', 'Giá Trị', 'Tỷ Trọng / Ghi Chú', 'Nguồn Đối Soát']);
            h1.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            [
                ['Doanh thu gộp (Tiền hàng)', s.totalSubtotal, 'Giá niêm yết trước giảm giá', 'reve_shop_v2'],
                ['Giảm giá Voucher & KM', -s.totalDiscount, 'Khuyến mãi khách hàng', 'voucher_usages'],
                ['Doanh thu thuần (Chưa VAT)', s.totalRevenue, '100% DTT', 'pre_tax_amount'],
                ['Giá vốn hàng bán (COGS + Hao hụt)', s.estimatedCOGS, `${s.totalRevenue > 0 ? ((s.estimatedCOGS / s.totalRevenue) * 100).toFixed(1) : 0}% DTT`, 'mv_monthly_branch_pnl'],
                ['Lợi nhuận gộp', s.grossProfit, `Biên LN gộp ${s.profitMargin}%`, 'FE-05N Reconciled'],
                ['Chi phí vận hành (OPEX)', s.totalOpex, s.hqOpex > 0 ? 'Bao gồm OPEX cửa hàng & HQ' : 'OPEX cửa hàng', 'operating_expenses'],
                ['Lợi nhuận sau chi phí vận hành', s.profitAfterOpex, `Biên LN sau CPVH ${s.operatingMargin}%`, 'FE-05N Reconciled'],
                ['Tổng đơn hoàn tất', s.activeOrders, `Hủy ${s.cancelledOrdersCount} (${s.cancelRatePct}%)`, 'orders'],
                ['Giá trị đơn trung bình (AOV)', s.aov, 'VNĐ / đơn hoàn tất', 'orders']
            ].forEach(row => {
                const r = sh1.addRow(row);
                if (typeof row[1] === 'number') r.getCell(2).numFmt = '#,##0';
            });
            sh1.columns = [{ width: 34 }, { width: 22 }, { width: 28 }, { width: 24 }];

            // SHEET 2: HIỆU SUẤT 6 CHI NHÁNH
            const sh2 = workbook.addWorksheet('Hiệu Suất Chi Nhánh');
            const h2 = sh2.addRow(['Mã CN', 'Tên Chi Nhánh', 'Thị Trường', 'Đơn Hoàn Tất', 'Tỷ Lệ Hủy (%)', 'Doanh Thu Thuần', 'Giá Vốn (COGS)', 'Lợi Nhuận Gộp', 'Biên LN Gộp (%)', 'AOV (VNĐ)']);
            h2.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            rep.stats.branchSummary.forEach(b => {
                const r = sh2.addRow([b.branch_code, b.branch_name, b.market_name, b.completed_orders, b.cancel_rate_pct, b.net_revenue, b.cogs, b.gross_profit, b.gross_margin_pct, b.aov]);
                [4, 6, 7, 8, 10].forEach(idx => { r.getCell(idx).numFmt = '#,##0'; });
            });
            sh2.columns = [{ width: 10 }, { width: 24 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 16 }, { width: 14 }];

            // SHEET 3: KÊNH BÁN & DANH MỤC
            const sh3 = workbook.addWorksheet('Kênh Bán & Danh Mục');
            const h3 = sh3.addRow(['Nhóm Phân Tích', 'Tên Kênh / Danh Mục', 'Sản Lượng / Số Đơn', 'Doanh Thu (VNĐ)', 'Ghi Chú']);
            h3.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            rep.channels.forEach(c => {
                const r = sh3.addRow(['Kênh bán', c.channel_name, c.orders, c.net_revenue, 'Kênh chính thức V2']);
                r.getCell(3).numFmt = '#,##0'; r.getCell(4).numFmt = '#,##0';
            });
            rep.fulfillments.forEach(f => {
                const r = sh3.addRow(['Phương thức nhận hàng', f.label, f.orders, f.net_revenue, f.channel]);
                r.getCell(3).numFmt = '#,##0'; r.getCell(4).numFmt = '#,##0';
            });
            rep.categories.forEach(cat => {
                const r = sh3.addRow(['Danh mục', cat.category, cat.qty, cat.revenue, `COGS: ${cat.cogs.toLocaleString('vi-VN')} đ`]);
                r.getCell(3).numFmt = '#,##0'; r.getCell(4).numFmt = '#,##0';
            });
            sh3.columns = [{ width: 24 }, { width: 28 }, { width: 18 }, { width: 20 }, { width: 28 }];

            const fileName = `reve_bao_cao_kinh_doanh_${periodKey}_${new Date().toISOString().slice(0, 10)}.xlsx`;
            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            this.logActivity({
                actionType: 'EXPORT_REPORTS_EXCEL',
                actionDesc: `Xuất báo cáo kinh doanh Excel (${rep.periodLabel})`,
                targetType: 'REPORT',
                targetName: fileName,
                result: 'TRIGGERED_DOWNLOAD'
            });
            return { success: true, fileName, workbookSheets: 3 };
        },

'''

text = text[:old_rep_start] + new_rep_block + text[old_rep_end:]
open(path, 'w', encoding='utf-8').write(text)
print('Updated admin-api.js successfully for FE-05G!')
