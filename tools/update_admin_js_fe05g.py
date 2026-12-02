path = 'frontend/admin/admin.js'
text = open(path, encoding='utf-8').read()

# 1. Add reportsActiveTab to state
if 'reportsActiveTab' not in text:
    text = text.replace(
        "currentView: 'dashboard',",
        "currentView: 'dashboard',\n        reportsActiveTab: 'sales',"
    )

# 2. Update onScopeUpdated to also reload reports
if "else if (state.currentView === 'reports')" not in text:
    text = text.replace(
        "        if (state.currentView === 'dashboard') {\n            loadDashboard();",
        "        if (state.currentView === 'dashboard') {\n            loadDashboard();\n        } else if (state.currentView === 'reports') {\n            loadReports();"
    )

# 3. Update reportsPeriodSelect / export button handler
old_rep_listener = '''        // Sự kiện báo cáo
        document.getElementById('reportsPeriodSelect')?.addEventListener('change', loadReports);
        document.getElementById('btnExportFullSalesCSV')?.addEventListener('click', () => {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            ReveAdminAPI.exportReportToCSV('sales', period);
            showToast('Đã tải xuống file báo cáo doanh thu CSV!', 'success');
        });'''
new_rep_listener = '''        // Sự kiện báo cáo (FE-05G)
        document.getElementById('reportsPeriodSelect')?.addEventListener('change', loadReports);'''
if old_rep_listener in text:
    text = text.replace(old_rep_listener, new_rep_listener)

# 4. Update loadDashboard()
old_load_dash_start = text.find('    async function loadDashboard() {')
old_load_dash_end = text.find('    function renderDashboardCharts(charts) {', old_load_dash_start)
if old_load_dash_start == -1 or old_load_dash_end == -1:
    raise RuntimeError('Could not locate loadDashboard')

new_load_dash = '''    function getCurrentScopeLabel() {
        if (state.currentBranch && state.currentBranch !== 'all') {
            const b = getGlobalBranchesList().find(x => x.code === state.currentBranch);
            return b ? `${b.code} — ${b.name}` : state.currentBranch;
        }
        if (state.currentMarket && state.currentMarket !== 'all') {
            const m = MARKETS_DATA.find(x => x.id === state.currentMarket);
            return m ? `Thị trường ${m.name}` : state.currentMarket;
        }
        return 'Toàn chuỗi (6 chi nhánh)';
    }

    async function loadDashboard() {
        try {
            const dateRange = document.getElementById('dashboardDateFilter')?.value || 'month';
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const statsData = await ReveAdminAPI.getDashboardStats(dateRange, scope);

            const { summary, charts, branchSummary } = statsData;
            const scopeLabel = getCurrentScopeLabel();
            setElText('dashboardScopeBadge', scopeLabel);

            // Cập nhật KPI chính
            setElText('kpiTotalRevenue', formatCurrency(summary.totalRevenue));
            const trendEl = document.getElementById('kpiRevenueTrend');
            if (trendEl) {
                if (summary.momGrowthPct !== null && summary.momGrowthPct !== undefined) {
                    const sign = summary.momGrowthPct >= 0 ? '+' : '';
                    trendEl.innerHTML = `<i class="fa-solid fa-arrow-trend-${summary.momGrowthPct >= 0 ? 'up' : 'down'}"></i> ${sign}${summary.momGrowthPct}% MoM`;
                    trendEl.className = `stat-badge-trend ${summary.momGrowthPct >= 0 ? 'trend-up' : 'trend-down'}`;
                } else {
                    trendEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${escapeHtml(statsData.periodLabel || 'Thực nhận')}`;
                    trendEl.className = 'stat-badge-trend trend-up';
                }
            }
            setElText('kpiRevenueSubNote', `Từ ${formatNumberVi(summary.activeOrders)} đơn hoàn tất`);

            setElText('kpiGrossProfit', formatCurrency(summary.grossProfit));
            setElText('kpiProfitMargin', `Biên LN ${summary.profitMargin}%`);
            if (summary.totalOpex > 0) {
                setElText('kpiOpexSubNote', `Sau OPEX: ${formatCurrency(summary.profitAfterOpex)}`);
            } else {
                setElText('kpiOpexSubNote', `COGS: ${formatCurrency(summary.estimatedCOGS)}`);
            }

            setElText('kpiTotalOrders', formatNumberVi(summary.activeOrders));
            setElText('kpiCancelledInfo', `${formatNumberVi(summary.cancelledOrdersCount)} đơn hủy (${summary.cancelRatePct}%)`);
            setElText('kpiTotalCustomers', formatNumberVi(summary.totalCustomers));
            setElText('kpiActiveCustomersSub', `${formatNumberVi(summary.activeCustomers)} khách giao dịch kỳ này`);

            // Kiểm tra cảnh báo nguyên liệu sắp hết
            const lowStockItems = await ReveAdminAPI.getLowStockAlerts();
            const badgeStock = document.getElementById('badgeLowStock');
            if (badgeStock) {
                badgeStock.style.display = lowStockItems.length > 0 ? 'inline-block' : 'none';
            }

            // Cập nhật KPI phụ
            setElText('kpiTodayRevenue', formatCurrency(summary.todayRevenue));
            setElText('kpiMonthRevenue', formatCurrency(summary.monthRevenue));
            setElText('kpiPendingCount', `${summary.statusCounts.pending} đơn mới | ${lowStockItems.length} cảnh báo kho`);
            setElText('kpiAOV', formatCurrency(summary.aov));

            const badgeOrders = document.getElementById('badgePendingOrders');
            if (badgeOrders) {
                badgeOrders.textContent = summary.statusCounts.pending;
                badgeOrders.style.display = summary.statusCounts.pending > 0 ? 'inline-block' : 'none';
            }

            // Vẽ các biểu đồ Chart.js
            renderDashboardCharts(charts);

            // Render bảng tóm tắt hiệu suất chi nhánh
            renderDashboardBranchesTable(branchSummary || []);

            // Danh sách đơn hàng gần đây
            const recentOrders = await ReveAdminAPI.getOrders({ status: 'all' });
            renderRecentOrdersTable(recentOrders.slice(0, 5));

        } catch (e) {
            console.error('Lỗi tải dữ liệu dashboard:', e);
            showToast('Không thể tải số liệu thống kê: ' + e.message, 'error');
        }
    }

    function renderDashboardBranchesTable(branches) {
        const tbody = document.getElementById('dashboardBranchesTbody');
        if (!tbody) return;
        if (!branches || branches.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:16px; color:var(--color-text-muted);">Không có dữ liệu chi nhánh.</td></tr>';
            return;
        }
        tbody.innerHTML = branches.map(b => `
            <tr>
                <td><strong>${escapeHtml(b.branch_code)}</strong> — ${escapeHtml(b.branch_name)}</td>
                <td>${escapeHtml(b.market_name)}</td>
                <td style="text-align: right;">${formatNumberVi(b.completed_orders)}</td>
                <td style="text-align: right; color: ${b.cancel_rate_pct > 3.5 ? '#C62828' : '#666'};">${formatPercentageVi(b.cancel_rate_pct)}</td>
                <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${formatCurrency(b.net_revenue)}</td>
                <td style="text-align: right; font-weight: 600; color: #2E7D32;">${formatCurrency(b.gross_profit)}</td>
                <td style="text-align: center;"><span class="badge-status badge-completed">${formatPercentageVi(b.gross_margin_pct)}</span></td>
                <td style="text-align: right;">${formatCurrency(b.aov)}</td>
            </tr>
        `).join('');
    }

'''

text = text[:old_load_dash_start] + new_load_dash + text[old_load_dash_end:]

# 5. Update loadReports() & add switchReportsTab / exportReportsExcel
old_load_rep_start = text.find('    async function loadReports() {')
old_load_rep_end = text.find('    // ========================================================\n    // 8. CÀI ĐẶT CỬA HÀNG & NHÂN VIÊN', old_load_rep_start)
if old_load_rep_start == -1 or old_load_rep_end == -1:
    raise RuntimeError('Could not locate loadReports block')

new_load_rep = '''    function switchReportsTab(tabKey) {
        state.reportsActiveTab = tabKey || 'sales';
        const tabs = ['sales', 'catalog', 'peak', 'dss'];
        tabs.forEach(k => {
            const btn = document.getElementById(`reportsTabBtn-${k}`);
            const pane = document.getElementById(`reportsTabContent-${k}`);
            if (btn) btn.classList.toggle('active', k === state.reportsActiveTab);
            if (pane) {
                pane.classList.toggle('active', k === state.reportsActiveTab);
                pane.style.display = (k === state.reportsActiveTab) ? 'block' : 'none';
            }
        });
        if (state.reportsActiveTab === 'peak' && typeof renderDssPeakTab === 'function') {
            renderDssPeakTab();
        } else if (state.reportsActiveTab === 'dss' && typeof renderDssSeasonalityTab === 'function') {
            renderDssSeasonalityTab();
        }
    }

    async function loadReports() {
        try {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const rep = await ReveAdminAPI.getReportsData(period, scope);
            const s = rep.stats.summary;

            setElText('reportsScopeBadge', getCurrentScopeLabel());
            setElText('repGrossSales', formatCurrency(s.totalSubtotal));
            setElText('repDiscounts', `-${formatCurrency(s.totalDiscount)}`);
            const discRate = s.totalSubtotal > 0 ? formatPercentageVi((s.totalDiscount / s.totalSubtotal) * 100) : '0%';
            setElText('repDiscountRateSub', `Chiếm ${discRate} doanh thu gộp`);
            setElText('repNetRevenue', formatCurrency(s.totalRevenue));
            setElText('repOrdersAovSub', `${formatNumberVi(s.activeOrders)} đơn hoàn tất | AOV: ${formatCurrency(s.aov)}`);
            setElText('repGrossProfit', formatCurrency(s.grossProfit));
            setElText('repProfitMargin', `Biên LN gộp: ${s.profitMargin}%`);

            // Cơ cấu tài chính đầy đủ
            setElText('repStructGross', formatCurrency(s.totalSubtotal));
            setElText('repStructDiscount', `-${formatCurrency(s.totalDiscount)}`);
            setElText('repStructShipping', formatCurrency(s.totalShipping));
            setElText('repStructNet', formatCurrency(s.totalRevenue));
            setElText('repStructCOGS', formatCurrency(s.estimatedCOGS));
            setElText('repStructProfit', formatCurrency(s.grossProfit));
            setElText('repStructOpex', s.totalOpex > 0 ? formatCurrency(s.totalOpex) : 'Chưa phát sinh (theo ngày)');
            setElText('repStructOperatingProfit', s.totalOpex > 0 ? formatCurrency(s.profitAfterOpex) : '—');

            // 3 Thẻ Thị trường
            const mGrid = document.getElementById('reportsMarketsGrid');
            if (mGrid) {
                const totalNetAll = rep.markets.reduce((a, m) => a + m.net_revenue, 0) || 1;
                mGrid.innerHTML = rep.markets.map(m => {
                    const share = formatPercentageVi((m.net_revenue / totalNetAll) * 100);
                    return `
                        <div class="dashboard-card" style="padding: 16px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <strong style="font-size:14px; color:var(--color-text);">${escapeHtml(m.market_name)}</strong>
                                <span class="badge" style="background:#FBEBEB; color:#8C292E; padding:3px 8px; border-radius:4px; font-size:11px; font-weight:700;">${share} DTT</span>
                            </div>
                            <div style="font-size:19px; font-weight:700; color:var(--color-primary); margin-bottom:6px;">${formatCurrency(m.net_revenue)}</div>
                            <div style="font-size:12px; color:var(--color-text-subtle); display:flex; justify-content:space-between;">
                                <span>${m.branch_count} chi nhánh | ${formatNumberVi(m.completed_orders)} đơn</span>
                                <span style="color:#2E7D32; font-weight:600;">LN gộp: ${formatCurrency(m.gross_profit)}</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            // Bảng So sánh 6 Chi nhánh
            const bTbody = document.getElementById('reportsBranchesTbody');
            if (bTbody) {
                bTbody.innerHTML = rep.stats.branchSummary.map(b => `
                    <tr>
                        <td><strong>${escapeHtml(b.branch_code)}</strong></td>
                        <td>${escapeHtml(b.branch_name)}</td>
                        <td>${escapeHtml(b.market_name)}</td>
                        <td style="text-align:right;">${formatNumberVi(b.completed_orders)}</td>
                        <td style="text-align:right;">${formatPercentageVi(b.cancel_rate_pct)}</td>
                        <td style="text-align:right; font-weight:700; color:var(--color-primary);">${formatCurrency(b.net_revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(b.cogs)}</td>
                        <td style="text-align:right; font-weight:600; color:#2E7D32;">${formatCurrency(b.gross_profit)}</td>
                        <td style="text-align:center;"><span class="badge-status badge-completed">${formatPercentageVi(b.gross_margin_pct)}</span></td>
                        <td style="text-align:right;">${formatCurrency(b.aov)}</td>
                    </tr>
                `).join('');
            }

            // Bảng Kênh bán & Phương thức nhận hàng
            const chTbody = document.getElementById('reportsChannelsTbody');
            if (chTbody) {
                const totalChRev = rep.channels.reduce((a, c) => a + c.net_revenue, 0) || 1;
                let rowsHtml = rep.channels.map(c => `
                    <tr style="background-color:#FAF9F8;">
                        <td><strong>${escapeHtml(c.channel_name)}</strong></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(c.orders)}</td>
                        <td style="text-align:right; font-weight:700; color:var(--color-primary);">${formatCurrency(c.net_revenue)}</td>
                        <td style="text-align:right; font-weight:700;">${formatPercentageVi((c.net_revenue / totalChRev) * 100)}</td>
                    </tr>
                `).join('');
                rowsHtml += rep.fulfillments.map(f => `
                    <tr>
                        <td style="padding-left:24px; color:var(--color-text-subtle);">↳ ${escapeHtml(f.label)} <span style="font-size:11px;">(${escapeHtml(f.channel.split(' — ')[0])})</span></td>
                        <td style="text-align:right;">${formatNumberVi(f.orders)}</td>
                        <td style="text-align:right;">${formatCurrency(f.net_revenue)}</td>
                        <td style="text-align:right; color:var(--color-text-subtle);">${formatPercentageVi((f.net_revenue / totalChRev) * 100)}</td>
                    </tr>
                `).join('');
                chTbody.innerHTML = rowsHtml;
            }

            // Tab 2: Danh mục
            const tbody = document.getElementById('reportsCategoryTbody');
            if (tbody) {
                const totalCatRev = rep.categories.reduce((a, c) => a + c.revenue, 0) || 1;
                tbody.innerHTML = rep.categories.map(c => {
                    const pct = formatPercentageVi((c.revenue / totalCatRev) * 100);
                    return `
                        <tr>
                            <td><strong>${escapeHtml(c.category)}</strong></td>
                            <td style="text-align:right;">${formatNumberVi(c.qty)}</td>
                            <td style="text-align:right; font-weight:600;">${formatCurrency(c.revenue)}</td>
                            <td style="text-align:right;"><span style="font-weight: 600; color: var(--color-primary);">${pct}</span></td>
                        </tr>
                    `;
                }).join('');
            }

            // Tab 2: Vouchers
            const vTbody = document.getElementById('reportsVouchersTbody');
            if (vTbody) {
                vTbody.innerHTML = rep.vouchers.map(v => `
                    <tr>
                        <td><strong>${escapeHtml(v.code)}</strong></td>
                        <td>${escapeHtml(v.name)} <span style="font-size:11px; color:var(--color-text-muted);">(${v.discount_value}%)</span></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(v.usage_count)}</td>
                        <td style="text-align:right; color:#C62828; font-weight:600;">-${formatCurrency(v.total_discount_given)}</td>
                    </tr>
                `).join('');
            }

            // Tab 2: Top 15 Sản phẩm
            const pTbody = document.getElementById('reportsTopProductsTbody');
            if (pTbody) {
                pTbody.innerHTML = rep.topProducts.map(p => {
                    const mCls = p.margin_pct >= 72 ? 'badge-completed' : (p.margin_pct >= 62 ? 'badge-confirmed' : 'badge-pending');
                    return `
                        <tr>
                            <td><code>${escapeHtml(p.code)}</code></td>
                            <td><strong>${escapeHtml(p.name)}</strong></td>
                            <td>${escapeHtml(p.category)}</td>
                            <td style="text-align:right; font-weight:600;">${formatNumberVi(p.qty)}</td>
                            <td style="text-align:right;">${formatCurrency(p.revenue)}</td>
                            <td style="text-align:center;"><span class="badge-status ${mCls}">${formatPercentageVi(p.margin_pct)}</span></td>
                        </tr>
                    `;
                }).join('');
            }

            // Tab 2: 7 Combo
            const cbTbody = document.getElementById('reportsTopCombosTbody');
            if (cbTbody) {
                cbTbody.innerHTML = rep.topCombos.map(c => {
                    const mCls = c.margin_pct >= 65 ? 'badge-completed' : 'badge-confirmed';
                    return `
                        <tr>
                            <td><code>${escapeHtml(c.code)}</code></td>
                            <td><strong>${escapeHtml(c.name)}</strong></td>
                            <td style="text-align:right; font-weight:600;">${formatNumberVi(c.qty)}</td>
                            <td style="text-align:right;">${formatCurrency(c.revenue)}</td>
                            <td style="text-align:center;"><span class="badge-status ${mCls}">${formatPercentageVi(c.margin_pct)}</span></td>
                        </tr>
                    `;
                }).join('');
            }

            switchReportsTab(state.reportsActiveTab || 'sales');
        } catch (e) {
            console.error('Lỗi tải báo cáo:', e);
            showToast('Không thể tải báo cáo: ' + e.message, 'error');
        }
    }

    async function exportReportsExcel(source = 'reports') {
        try {
            const selId = source === 'dashboard' ? 'dashboardDateFilter' : 'reportsPeriodSelect';
            const period = document.getElementById(selId)?.value || 'month';
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            showToast('Đang kết xuất báo cáo Excel đa sheet...', 'info');
            const res = await ReveAdminAPI.exportReportsExcel(period, scope);
            showToast(`Đã xuất file báo cáo: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05G] exportReportsExcel error:', err);
            showToast('Lỗi xuất Excel: ' + err.message, 'error');
        }
    }

'''

text = text[:old_load_rep_start] + new_load_rep + text[old_load_rep_end:]

# 6. Export methods in window.ReveAdminApp
if 'exportReportsExcel,' not in text:
    text = text.replace(
        '        loadSettings,',
        '        loadReports,\n        switchReportsTab,\n        exportReportsExcel,\n        loadSettings,'
    )

open(path, 'w', encoding='utf-8').write(text)
print('Updated admin.js successfully for FE-05G!')
