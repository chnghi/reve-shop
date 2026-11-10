/**
 * Controller bảng quản trị Rêve Café & Tea
 * Xử lý chuyển tab, biểu đồ Chart.js, các thao tác CRUD và xuất báo cáo CSV
 */

(function () {
    'use strict';

    // State ứng dụng
    const state = {
        currentView: 'dashboard',
        adminUser: null,
        dashboardCharts: {},
        currentEditingOrderId: null,
        pendingDeleteAction: null
    };

    // Khởi tạo giao diện khi trang tải xong
    document.addEventListener('DOMContentLoaded', async function () {
        // 1. Kiểm tra quyền truy cập (Auth Guard)
        state.adminUser = ReveAdminAPI.requireAuth();
        if (!state.adminUser) return;

        // 2. Thiết lập giao diện người dùng
        initSidebarUserInfo();
        initLiveClock();
        initNavigation();
        initGlobalEventHandlers();

        // 3. Mở tab theo hash URL hoặc mặc định là dashboard
        const initialHash = window.location.hash.replace('#', '') || 'dashboard';
        switchTab(initialHash);
    });

    // Thông tin tài khoản đăng nhập trên sidebar
    function initSidebarUserInfo() {
        if (!state.adminUser) return;
        const nameEl = document.getElementById('sidebarUserName');
        const roleEl = document.getElementById('sidebarUserRole');
        const avatarEl = document.getElementById('sidebarAvatar');

        if (nameEl) nameEl.textContent = state.adminUser.fullName || state.adminUser.username;
        if (roleEl) roleEl.textContent = state.adminUser.roleName || state.adminUser.role;
        if (avatarEl && state.adminUser.fullName) {
            avatarEl.textContent = state.adminUser.fullName.trim().charAt(0).toUpperCase();
        }

        // Nút đăng xuất
        document.getElementById('btnAdminLogout')?.addEventListener('click', () => {
            if (confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống quản trị Rêve?')) {
                ReveAdminAPI.logout();
            }
        });
    }

    // Đồng hồ thời gian thực trên header
    function initLiveClock() {
        const clockEl = document.getElementById('headerLiveClock');
        if (!clockEl) return;

        function updateClock() {
            const now = new Date();
            clockEl.textContent = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' - ' + now.toLocaleDateString('vi-VN');
        }
        updateClock();
        setInterval(updateClock, 1000);
    }

    // Điều hướng tab và router
    function initNavigation() {
        // Sự kiện click chuyển tab trên sidebar
        const navButtons = document.querySelectorAll('.sidebar-nav .nav-item');
        navButtons.forEach(btn => {
            btn.addEventListener('click', function () {
                const targetView = this.getAttribute('data-view');
                if (targetView) {
                    window.location.hash = targetView;
                }
            });
        });

        // Lắng nghe sự kiện hashchange trên URL
        window.addEventListener('hashchange', function () {
            const newView = window.location.hash.replace('#', '') || 'dashboard';
            switchTab(newView);
        });

        // Nút bật/tắt sidebar trên mobile
        const toggleBtn = document.getElementById('btnToggleMobileSidebar');
        const sidebar = document.getElementById('adminSidebar');
        if (toggleBtn && sidebar) {
            toggleBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                sidebar.classList.toggle('mobile-open');
            });

            document.addEventListener('click', function (e) {
                if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
                    sidebar.classList.remove('mobile-open');
                }
            });
        }
    }

    // Chuyển view hiển thị trong trang quản trị
    function switchTab(viewId) {
        const viewEl = document.getElementById(`view-${viewId}`);
        if (!viewEl) viewId = 'dashboard';

        state.currentView = viewId;

        // Cập nhật trạng thái active của menu
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
        });

        // Ẩn/hiện các khung view tương ứng
        document.querySelectorAll('.admin-view').forEach(v => {
            v.classList.remove('active');
        });
        const activeView = document.getElementById(`view-${viewId}`);
        if (activeView) activeView.classList.add('active');

        // Cập nhật thanh Breadcrumb
        const breadcrumbEl = document.getElementById('headerBreadcrumbCurrent');
        const titleMap = {
            'dashboard': 'Tổng quan',
            'orders': 'Quản lý đơn hàng',
            'products': 'Quản lý sản phẩm',
            'combos': 'Quản lý Combo Rêve',
            'customers': 'Quản lý khách hàng',
            'promotions': 'Quản lý khuyến mãi',
            'loyalty': 'Điểm & Đổi quà',
            'inventory': 'Quản lý kho hàng',
            'reports': 'Báo cáo & Thống kê',
            'settings': 'Cài đặt hệ thống'
        };
        if (breadcrumbEl) breadcrumbEl.textContent = titleMap[viewId] || 'Tổng quan';

        // Nạp dữ liệu cho view đang chọn
        switch (viewId) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'orders':
                loadOrders();
                break;
            case 'products':
                loadProducts();
                break;
            case 'combos':
                loadCombosView();
                break;
            case 'customers':
                loadCustomers();
                break;
            case 'promotions':
                loadPromotions();
                break;
            case 'loyalty':
                loadLoyaltyView();
                break;
            case 'inventory':
                loadInventory();
                break;
            case 'reports':
                loadReports();
                break;
            case 'settings':
                loadSettings();
                break;
        }

        // Đóng sidebar trên mobile nếu đang mở
        document.getElementById('adminSidebar')?.classList.remove('mobile-open');
    }

    // Lắng nghe các sự kiện chung
    function initGlobalEventHandlers() {
        // Sự kiện trên Dashboard
        document.getElementById('dashboardDateFilter')?.addEventListener('change', loadDashboard);
        document.getElementById('btnRefreshDashboard')?.addEventListener('click', () => {
            loadDashboard();
            showToast('Đã làm mới dữ liệu tổng quan.', 'info');
        });

        // Sự kiện quản lý đơn hàng
        document.getElementById('searchOrdersInput')?.addEventListener('input', debounce(loadOrders, 300));
        document.getElementById('filterOrdersPayment')?.addEventListener('change', loadOrders);
        document.getElementById('orderStatusTabsNav')?.addEventListener('click', function (e) {
            if (e.target.classList.contains('status-tab-btn')) {
                document.querySelectorAll('#orderStatusTabsNav .status-tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                loadOrders();
            }
        });
        document.getElementById('btnExportOrdersCSV')?.addEventListener('click', () => {
            ReveAdminAPI.exportReportToCSV('orders', 'all');
            showToast('Đã xuất danh sách đơn hàng sang file CSV thành công!', 'success');
        });

        // Sự kiện quản lý món
        document.getElementById('searchProductsInput')?.addEventListener('input', debounce(loadProducts, 300));
        document.getElementById('filterProductCategory')?.addEventListener('change', loadProducts);
        document.getElementById('filterProductStatus')?.addEventListener('change', loadProducts);
        document.getElementById('sortProductsSelect')?.addEventListener('change', loadProducts);
        document.getElementById('btnOpenAddProductModal')?.addEventListener('click', openAddProductModal);
        document.getElementById('formProduct')?.addEventListener('submit', handleSaveProduct);
        document.getElementById('prodFormPrice')?.addEventListener('input', updateSizePricesPreview);
        document.getElementById('prodFormCategory')?.addEventListener('change', function () {
            const isDrink = this.value === 'ca-phe' || this.value === 'tra';
            const container = document.getElementById('prodDrinkOptionsContainer');
            if (container) container.style.display = isDrink ? 'block' : 'none';
        });

        // Sự kiện quản lý khách hàng
        document.getElementById('searchCustomersInput')?.addEventListener('input', debounce(loadCustomers, 300));
        document.getElementById('filterCustomerStatus')?.addEventListener('change', loadCustomers);
        document.getElementById('btnToggleCustLock')?.addEventListener('click', handleToggleCustomerLock);

        // Sự kiện khuyến mãi
        document.getElementById('searchPromoInput')?.addEventListener('input', debounce(loadPromotions, 300));
        document.getElementById('filterPromoStatus')?.addEventListener('change', loadPromotions);
        document.getElementById('btnOpenAddPromoModal')?.addEventListener('click', openAddPromoModal);
        document.getElementById('formPromotion')?.addEventListener('submit', handleSavePromotion);

        // Sự kiện kho hàng
        document.getElementById('searchInventoryInput')?.addEventListener('input', debounce(loadInventory, 300));
        document.getElementById('filterInventoryType')?.addEventListener('change', loadInventory);
        document.getElementById('filterInventoryStatus')?.addEventListener('change', loadInventory);
        document.getElementById('btnOpenStockAdjustModal')?.addEventListener('click', openStockAdjustModal);
        document.getElementById('btnOpenRecipeModal')?.addEventListener('click', () => openModal('modalRecipeViewer'));
        document.getElementById('formStockAdjust')?.addEventListener('submit', handleStockAdjustment);
        document.getElementById('btnExportInventoryCSV')?.addEventListener('click', () => {
            ReveAdminAPI.exportReportToCSV('inventory', 'all');
            showToast('Đã xuất báo cáo tồn kho sang file CSV thành công!', 'success');
        });

        // Sự kiện báo cáo
        document.getElementById('reportsPeriodSelect')?.addEventListener('change', loadReports);
        document.getElementById('btnExportFullSalesCSV')?.addEventListener('click', () => {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            ReveAdminAPI.exportReportToCSV('sales', period);
            showToast('Đã tải xuống file báo cáo doanh thu CSV!', 'success');
        });

        // Sự kiện cài đặt
        document.getElementById('formStoreSettings')?.addEventListener('submit', handleSaveStoreSettings);
        document.getElementById('btnOpenAddAdminModal')?.addEventListener('click', () => openModal('modalAdminUserForm'));
        document.getElementById('formAdminUser')?.addEventListener('submit', handleSaveAdminUser);

        // Nút xử lý đơn trong modal chi tiết
        document.getElementById('btnOrderNextStatusAction')?.addEventListener('click', handleOrderNextStatus);
        document.getElementById('btnOrderCancelAction')?.addEventListener('click', handleOrderCancel);
        document.getElementById('btnOrderPrintInvoice')?.addEventListener('click', handleOrderPrintInvoice);

        // Nút xác nhận xóa chung
        document.getElementById('btnExecuteDeleteConfirm')?.addEventListener('click', () => {
            if (typeof state.pendingDeleteAction === 'function') {
                state.pendingDeleteAction();
                closeModal('modalConfirmDelete');
                state.pendingDeleteAction = null;
            }
        });
    }

    // ========================================================
    // 1. QUẢN LÝ DASHBOARD (TỔNG QUAN)
    // ========================================================
    async function loadDashboard() {
        try {
            const dateRange = document.getElementById('dashboardDateFilter')?.value || 'month';
            const statsData = await ReveAdminAPI.getDashboardStats(dateRange);

            const { summary, charts } = statsData;

            // Cập nhật KPI chính
            setElText('kpiTotalRevenue', formatCurrency(summary.totalRevenue));
            setElText('kpiGrossProfit', formatCurrency(summary.grossProfit));
            setElText('kpiProfitMargin', `Tỷ suất ${summary.profitMargin}%`);
            setElText('kpiTotalOrders', summary.totalOrders);
            setElText('kpiCancelledInfo', `${summary.cancelledOrdersCount} đơn đã hủy`);
            setElText('kpiTotalCustomers', summary.totalCustomers);

            // Cập nhật KPI phụ
            setElText('kpiTodayRevenue', formatCurrency(summary.todayRevenue));
            setElText('kpiMonthRevenue', formatCurrency(summary.monthRevenue));
            setElText('kpiPendingCount', `${summary.statusCounts.pending} đơn`);
            setElText('kpiAOV', formatCurrency(summary.aov));

            // Cập nhật số lượng thông báo trên sidebar
            const badgeOrders = document.getElementById('badgePendingOrders');
            if (badgeOrders) {
                badgeOrders.textContent = summary.statusCounts.pending;
                badgeOrders.style.display = summary.statusCounts.pending > 0 ? 'inline-block' : 'none';
            }

            // Kiểm tra cảnh báo nguyên liệu sắp hết
            const lowStockItems = await ReveAdminAPI.getLowStockAlerts();
            const badgeStock = document.getElementById('badgeLowStock');
            if (badgeStock) {
                badgeStock.style.display = lowStockItems.length > 0 ? 'inline-block' : 'none';
            }

            // Vẽ các biểu đồ Chart.js
            renderDashboardCharts(charts);

            // Danh sách đơn hàng gần đây
            const recentOrders = await ReveAdminAPI.getOrders({ status: 'all' });
            renderRecentOrdersTable(recentOrders.slice(0, 5));

        } catch (e) {
            console.error('Lỗi tải dữ liệu dashboard:', e);
            showToast('Không thể tải số liệu thống kê: ' + e.message, 'error');
        }
    }

    function renderDashboardCharts(charts) {
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js chưa được tải');
            return;
        }

        // 1. Biểu đồ doanh thu theo thời gian
        const ctxRev = document.getElementById('chartRevenueTimeline')?.getContext('2d');
        if (ctxRev) {
            if (state.dashboardCharts.revenue) state.dashboardCharts.revenue.destroy();
            state.dashboardCharts.revenue = new Chart(ctxRev, {
                type: 'line',
                data: {
                    labels: charts.timeSeries.labels,
                    datasets: [
                        {
                            label: 'Doanh thu (VNĐ)',
                            data: charts.timeSeries.revenues,
                            borderColor: '#8C292E',
                            backgroundColor: 'rgba(140, 41, 46, 0.08)',
                            borderWidth: 2.5,
                            tension: 0.3,
                            fill: true,
                            pointBackgroundColor: '#8C292E',
                            pointRadius: 4,
                            yAxisID: 'y'
                        },
                        {
                            label: 'Số lượng đơn',
                            data: charts.timeSeries.ordersCount,
                            borderColor: '#8A7D77',
                            backgroundColor: 'transparent',
                            borderWidth: 2,
                            borderDash: [4, 4],
                            tension: 0.2,
                            pointRadius: 3,
                            yAxisID: 'y1'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'top', labels: { boxWidth: 14, font: { family: 'Be Vietnam Pro', size: 12 } } },
                        tooltip: {
                            callbacks: {
                                label: function (ctx) {
                                    if (ctx.datasetIndex === 0) {
                                        return `Doanh thu: ${formatCurrency(ctx.raw)}`;
                                    }
                                    return `Số đơn: ${ctx.raw} đơn`;
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            type: 'linear',
                            position: 'left',
                            ticks: {
                                callback: val => val >= 1000000 ? (val / 1000000) + 'tr' : (val / 1000) + 'k'
                            },
                            grid: { color: '#F0E8DF' }
                        },
                        y1: {
                            type: 'linear',
                            position: 'right',
                            grid: { drawOnChartArea: false },
                            ticks: { stepSize: 1 }
                        },
                        x: { grid: { display: false } }
                    }
                }
            });
        }

        // 2. Biểu đồ tỷ lệ trạng thái đơn hàng
        const ctxStatus = document.getElementById('chartOrderStatus')?.getContext('2d');
        if (ctxStatus) {
            if (state.dashboardCharts.status) state.dashboardCharts.status.destroy();
            state.dashboardCharts.status = new Chart(ctxStatus, {
                type: 'doughnut',
                data: {
                    labels: charts.statusDistribution.labels,
                    datasets: [{
                        data: charts.statusDistribution.counts,
                        backgroundColor: charts.statusDistribution.colors,
                        borderWidth: 2,
                        borderColor: '#FFFFFF'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: 'Be Vietnam Pro', size: 11 } } }
                    },
                    cutout: '65%'
                }
            });
        }

        // 3. Biểu đồ Top món bán chạy
        const ctxTop = document.getElementById('chartTopProducts')?.getContext('2d');
        if (ctxTop) {
            if (state.dashboardCharts.topProducts) state.dashboardCharts.topProducts.destroy();
            state.dashboardCharts.topProducts = new Chart(ctxTop, {
                type: 'bar',
                data: {
                    labels: charts.topProducts.labels,
                    datasets: [{
                        label: 'Số ly / món đã bán',
                        data: charts.topProducts.quantities,
                        backgroundColor: '#8C292E',
                        borderRadius: 4
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        x: { grid: { color: '#F0E8DF' }, ticks: { stepSize: 1 } },
                        y: { grid: { display: false } }
                    }
                }
            });
        }

        // 4. Biểu đồ doanh thu theo danh mục
        const ctxCat = document.getElementById('chartCategoryRevenue')?.getContext('2d');
        if (ctxCat) {
            if (state.dashboardCharts.category) state.dashboardCharts.category.destroy();
            state.dashboardCharts.category = new Chart(ctxCat, {
                type: 'doughnut',
                data: {
                    labels: charts.categoryRevenue.labels,
                    datasets: [{
                        data: charts.categoryRevenue.values,
                        backgroundColor: ['#8C292E', '#2E7D32', '#C27D00', '#0288D1', '#6A1B9A', '#00796B'],
                        borderWidth: 2,
                        borderColor: '#FFFFFF'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: 'Be Vietnam Pro', size: 11 } } },
                        tooltip: {
                            callbacks: {
                                label: ctx => `${ctx.label}: ${formatCurrency(ctx.raw)}`
                            }
                        }
                    },
                    cutout: '60%'
                }
            });
        }
    }

    function renderRecentOrdersTable(orders) {
        const tbody = document.getElementById('dashboardRecentOrdersTbody');
        if (!tbody) return;

        if (orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><i class="fa-solid fa-inbox empty-icon"></i><p>Chưa có đơn hàng nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = orders.map(o => {
            const statusConfig = ReveAdminAPI.STATUS_MAP[o.status] || { label: o.status, badgeClass: 'badge-pending' };
            const timeStr = new Date(o.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date(o.createdAt).toLocaleDateString('vi-VN');
            return `
                <tr>
                    <td><strong>${escapeHtml(o.orderCode)}</strong></td>
                    <td>${escapeHtml(o.customerName || 'Khách vãng lai')}</td>
                    <td style="color: var(--color-text-muted); font-size: 12px;">${timeStr}</td>
                    <td><span style="font-size: 11px; padding: 2px 6px; background: var(--color-surface-subtle); border-radius: 3px;">${o.paymentMethod || 'COD'}</span></td>
                    <td><strong>${formatCurrency(o.totalPayment)}</strong></td>
                    <td><span class="badge-status ${statusConfig.badgeClass}">${statusConfig.label}</span></td>
                    <td style="text-align: right;">
                        <button type="button" class="btn-icon" title="Xem chi tiết" onclick="ReveAdminApp.viewOrderDetail('${o.orderCode}')">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // ========================================================
    // 2. QUẢN LÝ ĐƠN HÀNG
    // ========================================================
    async function loadOrders() {
        try {
            const search = document.getElementById('searchOrdersInput')?.value || '';
            const paymentMethod = document.getElementById('filterOrdersPayment')?.value || 'all';
            const activeTabBtn = document.querySelector('#orderStatusTabsNav .status-tab-btn.active');
            const status = activeTabBtn ? activeTabBtn.getAttribute('data-status') : 'all';

            const orders = await ReveAdminAPI.getOrders({ search, paymentMethod, status });
            renderOrdersTable(orders);

            const countEl = document.getElementById('ordersCountSummary');
            if (countEl) countEl.textContent = `Hiển thị ${orders.length} đơn hàng`;

        } catch (e) {
            console.error('Lỗi tải danh sách đơn hàng:', e);
            showToast('Không thể tải đơn hàng: ' + e.message, 'error');
        }
    }

    function renderOrdersTable(orders) {
        const tbody = document.getElementById('ordersTableBody');
        if (!tbody) return;

        if (orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="table-empty-state"><i class="fa-solid fa-receipt empty-icon"></i><p>Không tìm thấy đơn hàng nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = orders.map(o => {
            const statusConfig = ReveAdminAPI.STATUS_MAP[o.status] || { label: o.status, badgeClass: 'badge-pending' };
            const dateStr = new Date(o.createdAt).toLocaleString('vi-VN');
            const voucherText = o.voucherCode ? `<span style="font-size: 11px; font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); padding: 1px 6px; border-radius: 3px;">${escapeHtml(o.voucherCode)} (-${formatCurrency(o.discountAmount || 0)})</span>` : '<span style="color: var(--color-text-subtle);">-</span>';

            return `
                <tr>
                    <td><strong>${escapeHtml(o.orderCode)}</strong></td>
                    <td>
                        <div style="font-weight: 600;">${escapeHtml(o.customerName || 'Khách vãng lai')}</div>
                        <div style="font-size: 11.5px; color: var(--color-text-muted);">${escapeHtml(o.customerPhone || '')}</div>
                    </td>
                    <td style="font-size: 12px; color: var(--color-text-muted);">${dateStr}</td>
                    <td><span style="font-size: 11px; padding: 3px 8px; background: var(--color-surface-subtle); border-radius: 4px; font-weight: 500;">${o.paymentMethod || 'COD'}</span></td>
                    <td>${formatCurrency(o.subtotal || 0)}</td>
                    <td>${voucherText}</td>
                    <td><strong style="color: var(--color-primary);">${formatCurrency(o.totalPayment)}</strong></td>
                    <td><span class="badge-status ${statusConfig.badgeClass}">${statusConfig.label}</span></td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết" onclick="ReveAdminApp.viewOrderDetail('${o.orderCode}')">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="In phiếu giao hàng" onclick="ReveAdminApp.printOrderDirect('${o.orderCode}')">
                            <i class="fa-solid fa-print"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function viewOrderDetail(orderCode) {
        try {
            const order = await ReveAdminAPI.getOrderById(orderCode);
            state.currentEditingOrderId = orderCode;

            const modalTitle = document.getElementById('orderModalTitle');
            const modalCreated = document.getElementById('orderModalCreatedAt');
            const modalBody = document.getElementById('orderModalBody');

            if (modalTitle) modalTitle.textContent = `Chi Tiết Đơn Hàng: ${order.orderCode}`;
            if (modalCreated) modalCreated.textContent = `Đặt lúc: ${new Date(order.createdAt).toLocaleString('vi-VN')}`;

            const statusConfig = ReveAdminAPI.STATUS_MAP[order.status] || { label: order.status, badgeClass: 'badge-pending' };

            // Nội dung modal chi tiết đơn hàng
            modalBody.innerHTML = `
                <!-- Order Status Banner -->
                <div class="order-sheet-header">
                    <div>
                        <span style="font-size: 12.5px; color: var(--color-text-muted);">Trạng thái hiện tại:</span>
                        <span class="badge-status ${statusConfig.badgeClass}" style="margin-left: 8px;">${statusConfig.label}</span>
                    </div>
                    <div style="font-size: 13px;">
                        <span>Phương thức thanh toán:</span>
                        <strong>${order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : 'Quét mã QR Ngân Hàng (VietQR)'}</strong>
                    </div>
                </div>

                <!-- Customer Details -->
                <div class="order-customer-box">
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Người nhận hàng:</span>
                        <strong>${escapeHtml(order.customerName || '')}</strong>
                        <span style="color: var(--color-text-muted);">(${escapeHtml(order.customerPhone || '')})</span>
                    </div>
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Địa chỉ giao:</span>
                        <span>${escapeHtml(order.shippingAddress || '')}</span>
                    </div>
                    ${order.customerEmail ? `
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Email:</span>
                        <span>${escapeHtml(order.customerEmail)}</span>
                    </div>` : ''}
                    ${order.orderNote ? `
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Ghi chú từ khách:</span>
                        <em style="color: var(--color-primary);">${escapeHtml(order.orderNote)}</em>
                    </div>` : ''}
                    ${order.cancelReason ? `
                    <div class="customer-detail-line" style="color: #C62828;">
                        <span class="customer-detail-label">Lý do hủy đơn:</span>
                        <strong>${escapeHtml(order.cancelReason)}</strong>
                    </div>` : ''}
                </div>

                <!-- Product Items -->
                <h4 style="font-size: 13.5px; font-weight: 700; margin-bottom: 8px;">Danh Sách Món Trong Đơn (${(order.items || []).reduce((s, i) => s + (i.quantity || 1), 0)} món)</h4>
                <table class="order-items-table">
                    <thead>
                        <tr>
                            <th>Tên món & Tùy chọn</th>
                            <th style="text-align: center;">Size</th>
                            <th style="text-align: center;">SL</th>
                            <th style="text-align: right;">Đơn giá</th>
                            <th style="text-align: right;">Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${(order.items || []).map(item => {
                            const pName = (item.product && item.product.name) || item.name || 'Món Rêve';
                            const sizeText = item.size ? item.size : '-';
                            const qty = item.quantity || 1;
                            const unitPrice = item.price || (item.itemTotal ? Math.round(item.itemTotal / qty) : 40000);
                            const lineTotal = item.itemTotal || (qty * unitPrice);

                            let toppingsStr = '';
                            if (item.toppings && item.toppings.length > 0) {
                                toppingsStr = item.toppings.map(t => `<span class="item-topping-tag">+ ${escapeHtml(t.name)} (${formatCurrency(t.price || 0)})</span>`).join(' ');
                            }

                            return `
                                <tr>
                                    <td>
                                        <div style="font-weight: 600;">${escapeHtml(pName)}</div>
                                        ${(item.sweetness || item.ice) ? `
                                            <div class="item-options-line">
                                                ${item.sweetness ? `Đường: ${escapeHtml(item.sweetness)}` : ''}
                                                ${item.ice ? ` | Đá: ${escapeHtml(item.ice)}` : ''}
                                            </div>
                                        ` : ''}
                                        ${toppingsStr ? `<div style="margin-top: 4px;">${toppingsStr}</div>` : ''}
                                    </td>
                                    <td style="text-align: center; font-weight: 600;">${sizeText}</td>
                                    <td style="text-align: center; font-weight: 700;">${qty}</td>
                                    <td style="text-align: right;">${formatCurrency(unitPrice)}</td>
                                    <td style="text-align: right; font-weight: 600;">${formatCurrency(lineTotal)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>

                <!-- Financial Summary -->
                <div class="financial-summary-card">
                    <div class="fin-row">
                        <span>Tạm tính tiền món:</span>
                        <strong>${formatCurrency(order.subtotal || 0)}</strong>
                    </div>
                    <div class="fin-row">
                        <span>Phí giao hàng:</span>
                        <strong>${order.shippingFee === 0 ? 'Miễn phí' : formatCurrency(order.shippingFee || 15000)}</strong>
                    </div>
                    ${order.discountAmount > 0 ? `
                        <div class="fin-row" style="color: var(--color-primary);">
                            <span>Voucher giảm giá (${order.voucherCode || 'Ưu đãi'}):</span>
                            <strong>-${formatCurrency(order.discountAmount)}</strong>
                        </div>
                    ` : ''}
                    <div class="fin-row total-row">
                        <span>Tổng thanh toán:</span>
                        <span>${formatCurrency(order.totalPayment)}</span>
                    </div>
                </div>

                <!-- Order Audit Timeline -->
                <div style="margin-top: 20px;">
                    <h4 style="font-size: 13px; font-weight: 700; color: var(--color-text-muted);">Nhật Ký Xử Lý Đơn Hàng (Audit Trail)</h4>
                    <div class="timeline-list">
                        ${(order.timeline || [
                            { time: order.createdAt, action: 'Khách hàng hoàn tất đặt hàng trên website', user: 'Khách hàng', note: '' }
                        ]).map(tl => `
                            <div class="timeline-item">
                                <div class="timeline-header">
                                    <span>${escapeHtml(tl.action)}</span>
                                    <span class="timeline-time">${new Date(tl.time).toLocaleString('vi-VN')}</span>
                                </div>
                                ${tl.user ? `<div style="font-size: 11px; color: var(--color-primary);">Bởi: ${escapeHtml(tl.user)}</div>` : ''}
                                ${tl.note ? `<div class="timeline-note">${escapeHtml(tl.note)}</div>` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            // Nút chuyển trạng thái đơn hàng theo workflow
            setupOrderModalActionButtons(order);

            openModal('modalOrderDetail');
        } catch (e) {
            console.error('Lỗi xem đơn hàng:', e);
            showToast('Không thể xem chi tiết đơn: ' + e.message, 'error');
        }
    }

    function setupOrderModalActionButtons(order) {
        const nextBtn = document.getElementById('btnOrderNextStatusAction');
        const cancelBtn = document.getElementById('btnOrderCancelAction');

        if (!nextBtn || !cancelBtn) return;

        // Reset hiển thị
        nextBtn.style.display = 'inline-flex';
        cancelBtn.style.display = 'inline-flex';

        switch (order.status) {
            case 'Chờ xác nhận':
            case 'Đang xử lý':
                nextBtn.innerHTML = `<span>Xác Nhận Đơn Hàng</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đã xác nhận');
                break;
            case 'Đã xác nhận':
                nextBtn.innerHTML = `<span>Bắt Đầu Chuẩn Bị / Pha Chế</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đang chuẩn bị');
                break;
            case 'Đang chuẩn bị':
                nextBtn.innerHTML = `<span>Bàn Giao Shipper Đi Giao</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đang giao');
                break;
            case 'Đang giao':
                nextBtn.innerHTML = `<span>Hoàn Tất Đơn Hàng</span> <i class="fa-solid fa-check"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Hoàn tất');
                break;
            case 'Hoàn tất':
                nextBtn.style.display = 'none';
                cancelBtn.style.display = 'none';
                break;
            case 'Đã hủy':
                nextBtn.style.display = 'none';
                cancelBtn.style.display = 'none';
                break;
        }
    }

    async function updateOrderStatus(orderCode, newStatus) {
        try {
            await ReveAdminAPI.updateOrderStatus(orderCode, newStatus, `Chuyển sang ${newStatus}`);
            showToast(`Đã cập nhật trạng thái đơn ${orderCode} thành "${newStatus}".`, 'success');

            // Tự động tích lũy điểm thưởng thành viên khi đơn đạt trạng thái "Hoàn tất"
            if (newStatus === 'Hoàn tất' && typeof awardPointsForOrder === 'function') {
                const orders = typeof ReveAdminAPI !== 'undefined' ? await ReveAdminAPI.getOrders() : [];
                const ord = orders.find(o => o.orderCode === orderCode || o.id === orderCode);
                if (ord) {
                    const res = awardPointsForOrder(ord);
                    if (res && res.success && res.pointsAwarded > 0) {
                        showToast(`Đã tích lũy +${res.pointsAwarded} điểm thành viên cho đơn ${orderCode}!`, 'info');
                    }
                }
            }

            closeModal('modalOrderDetail');
            loadOrders();
            loadDashboard();
        } catch (e) {
            showToast('Lỗi cập nhật đơn hàng: ' + e.message, 'error');
        }
    }

    async function handleOrderNextStatus() {
        // Triggered by button click set dynamically in setupOrderModalActionButtons
    }

    async function handleOrderCancel() {
        if (!state.currentEditingOrderId) return;
        const reason = prompt('Nhập lý do hủy đơn hàng này:');
        if (reason === null) return;
        if (!reason.trim()) {
            alert('Vui lòng nhập lý do hủy đơn hàng.');
            return;
        }

        try {
            await ReveAdminAPI.cancelOrder(state.currentEditingOrderId, reason.trim());
            showToast(`Đã hủy đơn hàng ${state.currentEditingOrderId}.`, 'info');
            closeModal('modalOrderDetail');
            loadOrders();
            loadDashboard();
        } catch (e) {
            showToast('Lỗi hủy đơn hàng: ' + e.message, 'error');
        }
    }

    async function handleOrderPrintInvoice() {
        if (!state.currentEditingOrderId) return;
        printOrderDirect(state.currentEditingOrderId);
    }

    async function printOrderDirect(orderCode) {
        try {
            const order = await ReveAdminAPI.getOrderById(orderCode);
            const printSec = document.getElementById('invoicePrintSection');
            if (!printSec) return;

            const dateStr = new Date(order.createdAt).toLocaleString('vi-VN');

            printSec.innerHTML = `
                <div style="max-width: 650px; margin: 0 auto; font-family: 'Be Vietnam Pro', sans-serif; font-size: 13px; color: #000;">
                    <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 14px;">
                        <h2 style="margin: 0; font-size: 20px; font-weight: 700; text-transform: uppercase;">RÊVE CAFÉ & TEA</h2>
                        <p style="margin: 3px 0; font-size: 12px;">128 Điện Biên Phủ, P. Võ Thị Sáu, Quận 3, TP.HCM</p>
                        <p style="margin: 0; font-size: 12px;">Hotline: 1900 8866 - Website: reve.vn</p>
                        <h3 style="margin: 10px 0 0; font-size: 16px;">PHIẾU GIAO HÀNG & HÓA ĐƠN BÁN LẺ</h3>
                    </div>

                    <div style="margin-bottom: 14px; font-size: 12.5px;">
                        <div><strong>Mã đơn hàng:</strong> ${escapeHtml(order.orderCode)}</div>
                        <div><strong>Thời gian đặt:</strong> ${dateStr}</div>
                        <div><strong>Khách hàng:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.customerPhone)})</div>
                        <div><strong>Địa chỉ giao:</strong> ${escapeHtml(order.shippingAddress)}</div>
                        <div><strong>Thanh toán:</strong> ${order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng (COD)' : 'Đã thanh toán qua VietQR'}</div>
                        ${order.orderNote ? `<div><strong>Ghi chú:</strong> ${escapeHtml(order.orderNote)}</div>` : ''}
                    </div>

                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px;">
                        <thead>
                            <tr style="border-top: 1px solid #000; border-bottom: 1px solid #000;">
                                <th style="text-align: left; padding: 6px 4px;">Món</th>
                                <th style="text-align: center; padding: 6px 4px;">Size</th>
                                <th style="text-align: center; padding: 6px 4px;">SL</th>
                                <th style="text-align: right; padding: 6px 4px;">Đơn giá</th>
                                <th style="text-align: right; padding: 6px 4px;">Thành tiền</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(order.items || []).map(item => {
                                const pName = (item.product && item.product.name) || item.name || 'Món Rêve';
                                const qty = item.quantity || 1;
                                const unitPrice = item.price || (item.itemTotal ? Math.round(item.itemTotal / qty) : 40000);
                                const total = item.itemTotal || (qty * unitPrice);
                                const toppings = (item.toppings || []).map(t => t.name).join(', ');

                                return `
                                    <tr style="border-bottom: 1px dashed #ccc;">
                                        <td style="padding: 6px 4px;">
                                            <div><strong>${escapeHtml(pName)}</strong></div>
                                            ${(item.sweetness || item.ice) ? `<div style="font-size: 11px;">Đường ${item.sweetness || '100%'} / Đá ${item.ice || '100%'}</div>` : ''}
                                            ${toppings ? `<div style="font-size: 11px;">Topping: ${toppings}</div>` : ''}
                                        </td>
                                        <td style="text-align: center; padding: 6px 4px;">${item.size || '-'}</td>
                                        <td style="text-align: center; padding: 6px 4px;">${qty}</td>
                                        <td style="text-align: right; padding: 6px 4px;">${formatCurrency(unitPrice)}</td>
                                        <td style="text-align: right; padding: 6px 4px;">${formatCurrency(total)}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>

                    <div style="border-top: 1px solid #000; padding-top: 8px; font-size: 12.5px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                            <span>Tạm tính tiền món:</span>
                            <span>${formatCurrency(order.subtotal || 0)}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                            <span>Phí vận chuyển:</span>
                            <span>${order.shippingFee === 0 ? 'Miễn phí' : formatCurrency(order.shippingFee || 15000)}</span>
                        </div>
                        ${order.discountAmount > 0 ? `
                            <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                                <span>Giảm giá (${order.voucherCode || 'Voucher'}):</span>
                                <span>-${formatCurrency(order.discountAmount)}</span>
                            </div>
                        ` : ''}
                        <div style="display: flex; justify-content: space-between; margin-top: 6px; padding-top: 6px; border-top: 1px solid #000; font-size: 15px; font-weight: 700;">
                            <span>TỔNG CỘNG THANH TOÁN:</span>
                            <span>${formatCurrency(order.totalPayment)}</span>
                        </div>
                    </div>

                    <div style="margin-top: 24px; text-align: center; font-size: 12px; font-style: italic;">
                        <p>Cảm ơn Quý khách đã lựa chọn Rêve Café & Tea!</p>
                        <p>Chúc Quý khách một ngày làm việc tràn đầy năng lượng!</p>
                    </div>
                </div>
            `;

            printSec.style.display = 'block';
            window.print();
            printSec.style.display = 'none';
        } catch (e) {
            showToast('Lỗi in hóa đơn: ' + e.message, 'error');
        }
    }

    // ========================================================
    // 3. QUẢN LÝ SẢN PHẨM
    // ========================================================
    async function loadProducts() {
        try {
            const search = document.getElementById('searchProductsInput')?.value || '';
            const category = document.getElementById('filterProductCategory')?.value || 'all';
            const status = document.getElementById('filterProductStatus')?.value || 'all';
            const sort = document.getElementById('sortProductsSelect')?.value || 'newest';

            const products = await ReveAdminAPI.getProducts({ search, category, status, sort });
            renderProductsTable(products);

            const countEl = document.getElementById('productsCountSummary');
            if (countEl) countEl.textContent = `Hiển thị ${products.length} sản phẩm`;
        } catch (e) {
            console.error('Lỗi tải sản phẩm:', e);
            showToast('Không thể tải sản phẩm: ' + e.message, 'error');
        }
    }

    function renderProductsTable(products) {
        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        if (products.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="table-empty-state"><i class="fa-solid fa-mug-saucer empty-icon"></i><p>Không có sản phẩm nào phù hợp.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = products.map(p => {
            const statusBadge = p.status === 'ACTIVE'
                ? '<span class="badge-status badge-completed">Đang bán</span>'
                : (p.status === 'OUT_OF_STOCK' ? '<span class="badge-status badge-pending">Tạm hết</span>' : '<span class="badge-status badge-cancelled">Ngừng bán</span>');

            const sizeText = p.isDrink
                ? `<span style="font-size: 11.5px; color: var(--color-text-muted);">S (${formatCurrency(p.basePrice - 5000)}) | M (${formatCurrency(p.basePrice)}) | L (${formatCurrency(p.basePrice + 10000)})</span>`
                : '<span style="color: var(--color-text-subtle); font-size: 12px;">Không có size</span>';

            const imgSrc = p.image || (p.images && p.images[0]) || '/assets/Reve_logo.png';

            return `
                <tr>
                    <td>
                        <div class="product-cell">
                            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" class="product-thumb" onerror="this.src='/assets/Reve_logo.png'">
                            <div>
                                <div class="product-meta-title">${escapeHtml(p.name)}</div>
                                <div class="product-meta-sku">${escapeHtml(p.sku)}</div>
                            </div>
                        </div>
                    </td>
                    <td><span style="font-size: 12px; font-weight: 500;">${escapeHtml(p.categoryName || p.category)}</span></td>
                    <td><strong>${formatCurrency(p.basePrice)}</strong></td>
                    <td style="color: var(--color-text-muted);">${formatCurrency(p.costPrice || Math.round(p.basePrice * 0.42))}</td>
                    <td>${sizeText}</td>
                    <td><span style="font-weight: 600; ${p.stockQuantity <= 10 ? 'color: #C62828;' : ''}">${p.stockQuantity}</span></td>
                    <td>${p.soldCount || 0}</td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa sản phẩm" onclick="ReveAdminApp.editProduct(${p.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa sản phẩm" onclick="ReveAdminApp.promptDeleteProduct(${p.id}, '${escapeHtml(p.name)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function openAddProductModal() {
        document.getElementById('productModalTitle').textContent = 'Thêm Mới Sản Phẩm Rêve';
        document.getElementById('formProduct').reset();
        document.getElementById('prodFormId').value = '';
        document.getElementById('prodFormStock').value = 50;

        const isDrink = true; // default ca-phe
        document.getElementById('prodDrinkOptionsContainer').style.display = 'block';
        updateSizePricesPreview();
        openModal('modalProductForm');
    }

    async function editProduct(id) {
        try {
            const products = await ReveAdminAPI.getProducts();
            const product = products.find(p => p.id === Number(id));
            if (!product) throw new Error('Không tìm thấy sản phẩm.');

            document.getElementById('productModalTitle').textContent = `Chỉnh Sửa: ${product.name}`;
            document.getElementById('prodFormId').value = product.id;
            document.getElementById('prodFormName').value = product.name;
            document.getElementById('prodFormSku').value = product.sku;
            document.getElementById('prodFormCategory').value = product.category;
            document.getElementById('prodFormStatus').value = product.status;
            document.getElementById('prodFormPrice').value = product.basePrice;
            document.getElementById('prodFormCostPrice').value = product.costPrice || Math.round(product.basePrice * 0.42);
            document.getElementById('prodFormStock').value = product.stockQuantity;
            document.getElementById('prodFormImage').value = product.images && product.images[0] ? product.images[0] : '';
            document.getElementById('prodFormDesc').value = product.description || '';

            const isDrink = product.category === 'ca-phe' || product.category === 'tra';
            document.getElementById('prodDrinkOptionsContainer').style.display = isDrink ? 'block' : 'none';

            updateSizePricesPreview();
            openModal('modalProductForm');
        } catch (e) {
            showToast('Lỗi xem sản phẩm: ' + e.message, 'error');
        }
    }

    function updateSizePricesPreview() {
        const basePrice = Number(document.getElementById('prodFormPrice')?.value) || 0;
        setElText('sizePriceS', formatCurrency(Math.max(0, basePrice - 5000)));
        setElText('sizePriceM', formatCurrency(basePrice));
        setElText('sizePriceL', formatCurrency(basePrice + 10000));
    }

    async function handleSaveProduct(e) {
        e.preventDefault();
        try {
            const id = document.getElementById('prodFormId')?.value;
            const name = document.getElementById('prodFormName')?.value;
            const sku = document.getElementById('prodFormSku')?.value;
            const category = document.getElementById('prodFormCategory')?.value;
            const status = document.getElementById('prodFormStatus')?.value;
            const basePrice = Number(document.getElementById('prodFormPrice')?.value);
            const costPrice = Number(document.getElementById('prodFormCostPrice')?.value) || Math.round(basePrice * 0.42);
            const stockQuantity = Number(document.getElementById('prodFormStock')?.value) || 0;
            const image = document.getElementById('prodFormImage')?.value;
            const description = document.getElementById('prodFormDesc')?.value;

            await ReveAdminAPI.saveProduct({
                id: id ? Number(id) : null,
                name,
                sku,
                category,
                status,
                basePrice,
                costPrice,
                stockQuantity,
                images: image ? [image] : ['/assets/Reve_logo.png'],
                description
            });

            showToast(id ? 'Đã cập nhật thông tin sản phẩm thành công!' : 'Đã thêm sản phẩm mới vào danh mục!', 'success');
            closeModal('modalProductForm');
            loadProducts();
            loadDashboard();
        } catch (err) {
            showToast('Lỗi lưu sản phẩm: ' + err.message, 'error');
        }
    }

    function promptDeleteProduct(id, name) {
        document.getElementById('deleteConfirmMessage').textContent = `Bạn có chắc chắn muốn xóa sản phẩm "${name}"? Sản phẩm sẽ bị gỡ khỏi thực đơn hiển thị.`;
        state.pendingDeleteAction = async () => {
            try {
                await ReveAdminAPI.deleteProduct(id);
                showToast(`Đã xóa sản phẩm "${name}" thành công!`, 'info');
                loadProducts();
                loadDashboard();
            } catch (e) {
                showToast('Lỗi xóa sản phẩm: ' + e.message, 'error');
            }
        };
        openModal('modalConfirmDelete');
    }

    // ========================================================
    // 4. QUẢN LÝ KHÁCH HÀNG
    // ========================================================
    async function loadCustomers() {
        try {
            const search = document.getElementById('searchCustomersInput')?.value || '';
            const status = document.getElementById('filterCustomerStatus')?.value || 'all';

            const customers = await ReveAdminAPI.getCustomers({ search, status });
            renderCustomersTable(customers);

            const countEl = document.getElementById('customersCountSummary');
            if (countEl) countEl.textContent = `Hiển thị ${customers.length} khách hàng`;
        } catch (e) {
            console.error('Lỗi tải khách hàng:', e);
            showToast('Không thể tải khách hàng: ' + e.message, 'error');
        }
    }

    function renderCustomersTable(customers) {
        const tbody = document.getElementById('customersTableBody');
        if (!tbody) return;

        if (customers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state"><i class="fa-solid fa-users-slash empty-icon"></i><p>Không tìm thấy khách hàng nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = customers.map(c => {
            const statusBadge = c.status === 'ACTIVE'
                ? '<span class="badge-status badge-completed">Hoạt động</span>'
                : '<span class="badge-status badge-cancelled">Tạm khóa</span>';

            const tierBadge = `<span style="font-size: 11px; font-weight: 700; color: #8C292E; background: var(--color-primary-light); padding: 2px 7px; border-radius: 4px;">${c.membershipTier || 'STANDARD'}</span>`;

            return `
                <tr>
                    <td>
                        <div style="font-weight: 600;">${escapeHtml(c.name)}</div>
                        <div style="font-size: 11.5px; color: var(--color-text-subtle);">${escapeHtml(c.customerCode || 'CUS-xxx')}</div>
                    </td>
                    <td>${escapeHtml(c.phone || '')}</td>
                    <td>${escapeHtml(c.email || '-')}</td>
                    <td>${tierBadge}</td>
                    <td style="font-weight: 600;">${c.totalOrders || 0} đơn</td>
                    <td><strong style="color: var(--color-primary);">${formatCurrency(c.totalSpend || 0)}</strong></td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem hồ sơ & Lịch sử" onclick="ReveAdminApp.viewCustomerDetail(${c.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function viewCustomerDetail(id) {
        try {
            const customer = await ReveAdminAPI.getCustomerById(id);
            state.currentEditingCustomerId = id;

            setElText('custModalName', customer.name);
            setElText('custModalCode', `Mã KH: ${customer.customerCode || 'CUS-' + customer.id}`);

            const lockBtn = document.getElementById('custLockBtnText');
            if (lockBtn) lockBtn.textContent = customer.status === 'ACTIVE' ? 'Tạm khóa tài khoản' : 'Mở khóa tài khoản';

            const body = document.getElementById('custModalBody');
            body.innerHTML = `
                <div class="order-customer-box">
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Số điện thoại:</span>
                        <strong>${escapeHtml(customer.phone)}</strong>
                    </div>
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Email:</span>
                        <span>${escapeHtml(customer.email || 'Chưa cập nhật')}</span>
                    </div>
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Địa chỉ giao:</span>
                        <span>${escapeHtml(customer.address || 'Chưa lưu địa chỉ')}</span>
                    </div>
                    <div class="customer-detail-line">
                        <span class="customer-detail-label">Tổng chi tiêu:</span>
                        <strong style="color: var(--color-primary);">${formatCurrency(customer.totalSpend || 0)}</strong>
                        <span style="margin-left: 10px;">(${customer.totalOrders || 0} đơn đặt thành công)</span>
                    </div>
                </div>

                <h4 style="font-size: 13.5px; font-weight: 700; margin-bottom: 8px;">Lịch Sử Đặt Hàng Gần Đây</h4>
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Mã đơn</th>
                                <th>Thời gian</th>
                                <th>Tổng tiền</th>
                                <th>Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(customer.orders && customer.orders.length > 0) ? customer.orders.map(o => `
                                <tr>
                                    <td><strong>${escapeHtml(o.orderCode)}</strong></td>
                                    <td>${new Date(o.createdAt).toLocaleString('vi-VN')}</td>
                                    <td><strong>${formatCurrency(o.totalPayment)}</strong></td>
                                    <td><span class="badge-status ${ReveAdminAPI.STATUS_MAP[o.status]?.badgeClass || 'badge-pending'}">${o.status}</span></td>
                                </tr>
                            `).join('') : '<tr><td colspan="4" class="table-empty-state">Chưa có lịch sử đơn hàng nào.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            `;

            openModal('modalCustomerDetail');
        } catch (e) {
            showToast('Lỗi xem khách hàng: ' + e.message, 'error');
        }
    }

    async function handleToggleCustomerLock() {
        if (!state.currentEditingCustomerId) return;
        try {
            const updated = await ReveAdminAPI.toggleCustomerStatus(state.currentEditingCustomerId);
            showToast(`Đã ${updated.status === 'ACTIVE' ? 'mở khóa' : 'tạm khóa'} tài khoản khách hàng thành công!`, 'info');
            closeModal('modalCustomerDetail');
            loadCustomers();
        } catch (e) {
            showToast('Lỗi cập nhật trạng thái khách hàng: ' + e.message, 'error');
        }
    }

    // ========================================================
    // 5. QUẢN LÝ MÃ GIẢM GIÁ & VOUCHER
    // ========================================================
    async function loadPromotions() {
        try {
            const search = document.getElementById('searchPromoInput')?.value || '';
            const status = document.getElementById('filterPromoStatus')?.value || 'all';

            const vouchers = await ReveAdminAPI.getPromotions({ search, status });
            renderPromotionsTable(vouchers);
        } catch (e) {
            console.error('Lỗi tải mã khuyến mãi:', e);
            showToast('Không thể tải voucher: ' + e.message, 'error');
        }
    }

    function renderPromotionsTable(vouchers) {
        const tbody = document.getElementById('promotionsTableBody');
        if (!tbody) return;

        if (vouchers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" class="table-empty-state"><i class="fa-solid fa-tag empty-icon"></i><p>Không có mã khuyến mãi nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = vouchers.map(v => {
            const statusBadge = v.status === 'ACTIVE'
                ? '<span class="badge-status badge-completed">Đang áp dụng</span>'
                : '<span class="badge-status badge-cancelled">Tạm dừng</span>';

            const discountDisplay = v.discountType === 'PERCENT'
                ? `<strong style="color: var(--color-primary);">${v.discountValue}%</strong>`
                : `<strong style="color: var(--color-primary);">${formatCurrency(v.discountValue)}</strong>`;

            const maxDiscountDisplay = v.maxDiscount > 0 ? formatCurrency(v.maxDiscount) : 'Không giới hạn';
            const dateRangeStr = `${v.startDate || '2026-01-01'} ➔ ${v.endDate || '2026-12-31'}`;

            return `
                <tr>
                    <td>
                        <span style="font-weight: 700; letter-spacing: 0.5px; font-size: 13px; color: var(--color-primary); background: var(--color-primary-light); padding: 3px 8px; border-radius: 4px; border: 1px dashed var(--color-primary);">
                            ${escapeHtml(v.code)}
                        </span>
                    </td>
                    <td>
                        <div style="font-weight: 600;">${escapeHtml(v.name)}</div>
                        <div style="font-size: 11.5px; color: var(--color-text-muted);">${escapeHtml(v.description || '')}</div>
                    </td>
                    <td>${v.discountType === 'PERCENT' ? 'Giảm %' : 'Số tiền cố định'}</td>
                    <td>${discountDisplay}</td>
                    <td>${formatCurrency(v.minOrderValue || 0)}</td>
                    <td>${maxDiscountDisplay}</td>
                    <td><strong>${v.usedCount || 0}</strong> / ${v.usageLimit || 100}</td>
                    <td style="font-size: 11.5px; color: var(--color-text-muted);">${dateRangeStr}</td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="${v.status === 'ACTIVE' ? 'Tạm dừng' : 'Kích hoạt'}" onclick="ReveAdminApp.togglePromotionStatus(${v.id})">
                            <i class="fa-solid ${v.status === 'ACTIVE' ? 'fa-pause' : 'fa-play'}"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa voucher" onclick="ReveAdminApp.promptDeletePromotion(${v.id}, '${escapeHtml(v.code)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function openAddPromoModal() {
        document.getElementById('promoModalTitle').textContent = 'Tạo Mã Khuyến Mãi Mới';
        document.getElementById('formPromotion').reset();
        document.getElementById('promoFormId').value = '';
        document.getElementById('promoFormStartDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('promoFormEndDate').value = '2026-12-31';
        openModal('modalPromoForm');
    }

    async function handleSavePromotion(e) {
        e.preventDefault();
        try {
            const id = document.getElementById('promoFormId')?.value;
            const code = document.getElementById('promoFormCode')?.value;
            const name = document.getElementById('promoFormName')?.value;
            const discountType = document.getElementById('promoFormType')?.value;
            const discountValue = Number(document.getElementById('promoFormValue')?.value);
            const maxDiscount = Number(document.getElementById('promoFormMaxDiscount')?.value) || 0;
            const minOrderValue = Number(document.getElementById('promoFormMinOrder')?.value) || 0;
            const usageLimit = Number(document.getElementById('promoFormUsageLimit')?.value) || 100;
            const startDate = document.getElementById('promoFormStartDate')?.value;
            const endDate = document.getElementById('promoFormEndDate')?.value;
            const isNewCustomerOnly = document.getElementById('promoFormNewCustOnly')?.checked;

            await ReveAdminAPI.savePromotion({
                id: id ? Number(id) : null,
                code,
                name,
                discountType,
                discountValue,
                maxDiscount,
                minOrderValue,
                usageLimit,
                startDate,
                endDate,
                isNewCustomerOnly
            });

            showToast(`Đã lưu mã voucher "${code.toUpperCase()}" thành công!`, 'success');
            closeModal('modalPromoForm');
            loadPromotions();
        } catch (err) {
            showToast('Lỗi lưu mã khuyến mãi: ' + err.message, 'error');
        }
    }

    async function togglePromotionStatus(id) {
        try {
            const updated = await ReveAdminAPI.togglePromotionStatus(id);
            showToast(`Mã "${updated.code}" hiện đang ${updated.status === 'ACTIVE' ? 'hoạt động' : 'tạm dừng'}.`, 'info');
            loadPromotions();
        } catch (e) {
            showToast('Lỗi cập nhật voucher: ' + e.message, 'error');
        }
    }

    function promptDeletePromotion(id, code) {
        document.getElementById('deleteConfirmMessage').textContent = `Bạn có chắc chắn muốn xóa mã voucher "${code}"? Khách hàng sẽ không thể nhập mã này khi thanh toán.`;
        state.pendingDeleteAction = async () => {
            try {
                await ReveAdminAPI.deletePromotion(id);
                showToast(`Đã xóa mã voucher "${code}" thành công!`, 'info');
                loadPromotions();
            } catch (e) {
                showToast('Lỗi xóa voucher: ' + e.message, 'error');
            }
        };
        openModal('modalConfirmDelete');
    }

    // ========================================================
    // 6. QUẢN LÝ KHO HÀNG & NGUYÊN LIỆU
    // ========================================================
    async function loadInventory() {
        try {
            const search = document.getElementById('searchInventoryInput')?.value || '';
            const type = document.getElementById('filterInventoryType')?.value || 'all';
            const status = document.getElementById('filterInventoryStatus')?.value || 'all';

            const items = await ReveAdminAPI.getInventory({ search, type, status });
            renderInventoryTable(items);

            // Banner cảnh báo nguyên liệu sắp hết
            const lowStockItems = items.filter(i => i.stockQuantity <= i.minThreshold);
            const banner = document.getElementById('lowStockAlertBanner');
            const alertText = document.getElementById('lowStockAlertText');

            if (banner && alertText) {
                if (lowStockItems.length > 0) {
                    banner.style.display = 'flex';
                    alertText.textContent = `CẢNH BÁO: Có ${lowStockItems.length} mặt hàng sắp hết hoặc dưới định mức an toàn (${lowStockItems.map(i => i.name).slice(0, 3).join(', ')}${lowStockItems.length > 3 ? '...' : ''})!`;
                } else {
                    banner.style.display = 'none';
                }
            }

            // Lịch sử biến động kho
            const movements = await ReveAdminAPI.getStockMovements(10);
            renderMovementsTable(movements);

        } catch (e) {
            console.error('Lỗi tải dữ liệu kho:', e);
            showToast('Không thể tải kho hàng: ' + e.message, 'error');
        }
    }

    function renderInventoryTable(items) {
        const tbody = document.getElementById('inventoryTableBody');
        if (!tbody) return;

        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="11" class="table-empty-state"><i class="fa-solid fa-boxes-stacked empty-icon"></i><p>Không tìm thấy vật tư nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = items.map(item => {
            const isLowStock = item.stockQuantity <= item.minThreshold;
            const statusBadge = isLowStock
                ? '<span class="badge-status badge-lowstock"><i class="fa-solid fa-triangle-exclamation"></i> Sắp hết</span>'
                : '<span class="badge-status badge-completed">An toàn</span>';

            return `
                <tr>
                    <td><strong>${escapeHtml(item.sku)}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(item.name)}</div></td>
                    <td><span style="font-size: 11.5px; color: var(--color-text-muted);">${escapeHtml(item.typeName)}</span></td>
                    <td><strong>${escapeHtml(item.unit)}</strong></td>
                    <td>
                        <strong style="font-size: 14px; ${isLowStock ? 'color: #C62828;' : ''}">${item.stockQuantity}</strong>
                    </td>
                    <td style="color: var(--color-text-muted);">${item.minThreshold}</td>
                    <td>${formatCurrency(item.costPrice)}</td>
                    <td><span style="font-size: 12px;">${escapeHtml(item.supplier || '-')}</span></td>
                    <td style="font-size: 11.5px; color: var(--color-text-muted);">${item.expiryDate || '-'}</td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Nhập / Xuất kho nhanh" onclick="ReveAdminApp.quickAdjustStock('${item.sku}')">
                            <i class="fa-solid fa-right-left"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderMovementsTable(movements) {
        const tbody = document.getElementById('movementsTableBody');
        if (!tbody) return;

        if (movements.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state">Chưa có giao dịch kho nào.</td></tr>`;
            return;
        }

        tbody.innerHTML = movements.map(m => {
            const isStockIn = m.type === 'STOCK_IN';
            const deltaDisplay = isStockIn
                ? `<strong style="color: #2E7D32;">+${m.delta} ${m.unit}</strong>`
                : `<strong style="color: #C62828;">${m.delta} ${m.unit}</strong>`;

            return `
                <tr>
                    <td><strong>${escapeHtml(m.id)}</strong></td>
                    <td>${escapeHtml(m.name)}</td>
                    <td><span style="font-size: 11.5px; font-weight: 600; color: ${isStockIn ? '#2E7D32' : '#C62828'};">${m.typeName}</span></td>
                    <td>${deltaDisplay}</td>
                    <td>${m.balanceAfter} ${m.unit}</td>
                    <td style="font-size: 12px; color: var(--color-text-muted);">${escapeHtml(m.reason || '-')}</td>
                    <td style="font-size: 12px;">${escapeHtml(m.performedBy || 'Admin')}</td>
                    <td style="font-size: 11.5px; color: var(--color-text-muted);">${new Date(m.createdAt).toLocaleString('vi-VN')}</td>
                </tr>
            `;
        }).join('');
    }

    async function openStockAdjustModal(presetSku = null) {
        try {
            const items = await ReveAdminAPI.getInventory();
            const selectEl = document.getElementById('stockAdjustSku');
            if (selectEl) {
                selectEl.innerHTML = items.map(i => `<option value="${i.sku}" ${presetSku === i.sku ? 'selected' : ''}>${i.sku} - ${i.name} (Hiện có: ${i.stockQuantity} ${i.unit})</option>`).join('');
            }
            document.getElementById('formStockAdjust')?.reset();
            if (presetSku && selectEl) selectEl.value = presetSku;
            openModal('modalStockAdjust');
        } catch (e) {
            showToast('Lỗi mở phiếu kho: ' + e.message, 'error');
        }
    }

    function quickAdjustStock(sku) {
        openStockAdjustModal(sku);
    }

    async function handleStockAdjustment(e) {
        e.preventDefault();
        try {
            const sku = document.getElementById('stockAdjustSku')?.value;
            const type = document.getElementById('stockAdjustType')?.value;
            const delta = Number(document.getElementById('stockAdjustDelta')?.value);
            const reason = document.getElementById('stockAdjustReason')?.value;

            const res = await ReveAdminAPI.adjustStock({ sku, delta, type, reason });
            showToast(`Giao dịch thành công! Tồn kho mới của ${res.updatedItem.name}: ${res.updatedItem.stockQuantity} ${res.updatedItem.unit}`, 'success');
            closeModal('modalStockAdjust');
            loadInventory();
        } catch (err) {
            showToast('Lỗi lưu giao dịch kho: ' + err.message, 'error');
        }
    }

    // ========================================================
    // 7. BÁO CÁO DOANH THU & XUẤT CSV
    // ========================================================
    async function loadReports() {
        try {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            const { stats, orders } = await ReveAdminAPI.getReportsData(period);

            setElText('repGrossSales', formatCurrency(stats.summary.totalSubtotal));
            setElText('repDiscounts', `-${formatCurrency(stats.summary.totalDiscount)}`);
            setElText('repNetRevenue', formatCurrency(stats.summary.totalRevenue));
            setElText('repGrossProfit', formatCurrency(stats.summary.grossProfit));
            setElText('repProfitMargin', `Biên LN gộp: ${stats.summary.profitMargin}%`);

            // Cơ cấu doanh thu
            setElText('repStructNet', formatCurrency(stats.summary.totalRevenue));
            setElText('repStructCOGS', formatCurrency(stats.summary.estimatedCOGS));
            setElText('repStructShipping', formatCurrency(stats.summary.totalShipping));
            setElText('repStructProfit', formatCurrency(stats.summary.grossProfit));

            // Bảng doanh thu theo danh mục
            const tbody = document.getElementById('reportsCategoryTbody');
            if (tbody) {
                const totalCatRev = stats.charts.categoryRevenue.values.reduce((a, b) => a + b, 0) || 1;
                tbody.innerHTML = stats.charts.categoryRevenue.labels.map((lbl, idx) => {
                    const val = stats.charts.categoryRevenue.values[idx] || 0;
                    const pct = ((val / totalCatRev) * 100).toFixed(1);
                    return `
                        <tr>
                            <td><strong>${escapeHtml(lbl)}</strong></td>
                            <td>${formatCurrency(val)}</td>
                            <td><span style="font-weight: 600; color: var(--color-primary);">${pct}%</span></td>
                        </tr>
                    `;
                }).join('');
            }
        } catch (e) {
            console.error('Lỗi tải báo cáo:', e);
            showToast('Không thể tải báo cáo: ' + e.message, 'error');
        }
    }

    // ========================================================
    // 8. CÀI ĐẶT CỬA HÀNG & NHÂN VIÊN
    // ========================================================
    async function loadSettings() {
        try {
            const settings = await ReveAdminAPI.getSettings();
            if (settings) {
                setInputValue('settingStoreName', settings.storeName || 'Rêve Café & Tea');
                setInputValue('settingSlogan', settings.brandSlogan || '');
                setInputValue('settingHotline', settings.hotline || '1900 8866');
                setInputValue('settingEmail', settings.contactEmail || 'contact@reve.vn');
                setInputValue('settingAddress', settings.address || '');
                setInputValue('settingHours', settings.openingHours || '07:00 - 22:30');
                setInputValue('settingShippingFee', settings.shippingFee || 15000);
            }

            // Danh sách nhân viên quản trị
            const users = await ReveAdminAPI.getAdminUsers();
            renderAdminUsersTable(users);
        } catch (e) {
            console.error('Lỗi tải cài đặt:', e);
            showToast('Không thể tải cài đặt: ' + e.message, 'error');
        }
    }

    function renderAdminUsersTable(users) {
        const tbody = document.getElementById('adminUsersTbody');
        if (!tbody) return;

        tbody.innerHTML = users.map(u => `
            <tr>
                <td><strong>${escapeHtml(u.username)}</strong></td>
                <td>${escapeHtml(u.fullName)}</td>
                <td><span style="font-size: 11.5px; font-weight: 600; color: var(--color-primary);">${escapeHtml(u.roleName || u.role)}</span></td>
                <td><span class="badge-status badge-completed">Hoạt động</span></td>
            </tr>
        `).join('');
    }

    async function handleSaveStoreSettings(e) {
        e.preventDefault();
        try {
            await ReveAdminAPI.saveSettings({
                storeName: document.getElementById('settingStoreName')?.value,
                brandSlogan: document.getElementById('settingSlogan')?.value,
                hotline: document.getElementById('settingHotline')?.value,
                contactEmail: document.getElementById('settingEmail')?.value,
                address: document.getElementById('settingAddress')?.value,
                openingHours: document.getElementById('settingHours')?.value,
                shippingFee: Number(document.getElementById('settingShippingFee')?.value) || 15000
            });
            showToast('Đã lưu cấu hình thông tin cửa hàng thành công!', 'success');
        } catch (err) {
            showToast('Lỗi lưu cài đặt: ' + err.message, 'error');
        }
    }

    async function handleSaveAdminUser(e) {
        e.preventDefault();
        try {
            const username = document.getElementById('adminFormUsername')?.value;
            const fullName = document.getElementById('adminFormFullName')?.value;
            const email = document.getElementById('adminFormEmail')?.value;
            const password = document.getElementById('adminFormPassword')?.value;
            const role = document.getElementById('adminFormRole')?.value;

            await ReveAdminAPI.saveAdminUser({ username, fullName, email, password, role });
            showToast(`Đã thêm nhân sự quản trị "${fullName}" thành công!`, 'success');
            closeModal('modalAdminUserForm');
            loadSettings();
        } catch (err) {
            showToast('Lỗi thêm nhân viên: ' + err.message, 'error');
        }
    }

    // ========================================================
    // HÀM PHỤ TRỢ GIAO DIỆN & MODAL
    // ========================================================
    function openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    // Đóng modal khi click ra ngoài vùng nền
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', function (e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    });

    function showToast(message, type = 'info') {
        const container = document.getElementById('adminToastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `admin-toast ${type}`;

        const iconClass = type === 'success'
            ? 'fa-solid fa-circle-check'
            : (type === 'error' ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-circle-info');

        toast.innerHTML = `
            <i class="${iconClass}" style="font-size: 16px;"></i>
            <span>${escapeHtml(message)}</span>
        `;

        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(40px)';
            toast.style.transition = 'all 0.25s ease';
            setTimeout(() => toast.remove(), 250);
        }, 3500);
    }

    function formatCurrency(amount) {
        const num = Number(amount) || 0;
        return num.toLocaleString('vi-VN') + ' đ';
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function setElText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    function setInputValue(id, val) {
        const el = document.getElementById(id);
        if (el) el.value = val;
    }

    function debounce(func, wait) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    // Xuất ReveAdminApp ra global window

    /* ==========================================================================
       MODULE: QUẢN LÝ COMBO RÊVE (COMBOS MANAGEMENT)
       Phân loại theo nhu cầu (Không thêm đường, Năng động, Eat Clean...)
       ========================================================================== */

    let currentComboItems = [];

    function loadCombosView() {
        const searchInput = document.getElementById('comboSearchInput');
        const groupFilter = document.getElementById('comboGroupFilter');
        const statusFilter = document.getElementById('comboStatusFilter');

        const search = searchInput ? searchInput.value.trim().toLowerCase() : '';
        const group = groupFilter ? groupFilter.value : 'all';
        const status = statusFilter ? statusFilter.value : 'all';

        const allCombos = typeof getStoredCombos === 'function' ? getStoredCombos() : (window.DEFAULT_COMBOS || []);

        const filtered = allCombos.filter(combo => {
            if (search) {
                const matchName = combo.name.toLowerCase().includes(search) || (combo.nameEn && combo.nameEn.toLowerCase().includes(search));
                const matchCode = combo.code.toLowerCase().includes(search) || combo.id.toLowerCase().includes(search);
                if (!matchName && !matchCode) return false;
            }
            if (group !== 'all') {
                if (!Array.isArray(combo.groups) || !combo.groups.includes(group)) return false;
            }
            if (status === 'active' && combo.isActive === false) return false;
            if (status === 'inactive' && combo.isActive !== false) return false;
            return true;
        });

        renderCombosTable(filtered);

        const summaryEl = document.getElementById('combosCountSummary');
        if (summaryEl) summaryEl.textContent = filtered.length;
    }

    function renderCombosTable(combos) {
        const tbody = document.getElementById('combosTableBody');
        if (!tbody) return;

        if (!combos || combos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center" style="padding: 32px; color: var(--color-text-muted);">
                        <i class="fa-solid fa-layer-group" style="font-size: 32px; margin-bottom: 12px; display: block; opacity: 0.4;"></i>
                        Chưa có gói Combo nào phù hợp với bộ lọc hiện tại.
                    </td>
                </tr>
            `;
            return;
        }

        const groupNames = {
            'khong-them-duong': 'Không thêm đường',
            'nang-dong': 'Năng động',
            'eat-clean': 'Eat Clean',
            'tiet-kiem': 'Tiết kiệm',
            'bua-sang': 'Bữa sáng',
            'tra-chieu': 'Trà chiều',
            'matcha-lovers': 'Matcha Lovers',
            'doi-ban': 'Đôi bạn',
            'gia-dinh': 'Gia đình'
        };

        tbody.innerHTML = combos.map(combo => {
            const groupsHtml = (combo.groups || []).map(g => {
                const name = groupNames[g] || g;
                return `<span class="badge" style="background: #FAF0E6; color: #73171D; font-size: 11px; margin: 2px; padding: 2px 6px; border-radius: 4px;">${name}</span>`;
            }).join(' ');

            const itemsHtml = (combo.items || []).map(item => {
                const sizeStr = item.size && item.size !== 'standard' ? `(${item.size})` : '';
                return `<div style="font-size: 12px; margin-bottom: 2px;">• <strong>${item.name}</strong> ${sizeStr} - ${formatCurrency(item.regularPrice)}</div>`;
            }).join('');

            const statusChecked = combo.isActive !== false ? 'checked' : '';
            const featuredHtml = combo.isFeatured ? `<span style="color: #E65100; font-weight: 700;"><i class="fa-solid fa-star"></i> Nổi bật</span>` : '<span style="color: #999;">--</span>';

            return `
                <tr>
                    <td style="width: 56px;">
                        <img src="${combo.image}" alt="${combo.name}" style="width: 44px; height: 44px; object-fit: cover; border-radius: 6px; border: 1px solid var(--color-border);">
                    </td>
                    <td><code>${combo.code || combo.id}</code></td>
                    <td>
                        <strong style="color: var(--color-text);">${combo.name}</strong>
                        ${combo.badge ? `<span style="display: inline-block; font-size: 11px; background: #EEE; padding: 1px 6px; border-radius: 3px; margin-left: 6px;">${combo.badge}</span>` : ''}
                        <div style="font-size: 11px; color: var(--color-text-muted); max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${combo.desc || ''}</div>
                    </td>
                    <td style="max-width: 180px;">${groupsHtml || '--'}</td>
                    <td>${itemsHtml}</td>
                    <td>
                        <div style="font-weight: 700; color: #8C292E;">${formatCurrency(combo.comboPrice)}</div>
                        <div style="font-size: 12px; color: #888; text-decoration: line-through;">${formatCurrency(combo.regularTotal)}</div>
                        <div style="font-size: 11px; color: #2E7D32; font-weight: 600;">Tiết kiệm ${formatCurrency(combo.savedAmount)}</div>
                    </td>
                    <td>${featuredHtml}</td>
                    <td>
                        <label class="switch-toggle" style="position: relative; display: inline-block; width: 36px; height: 20px;">
                            <input type="checkbox" ${statusChecked} onchange="ReveAdminApp.toggleComboStatus('${combo.id}')" style="opacity: 0; width: 0; height: 0;">
                            <span class="slider round" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: ${combo.isActive !== false ? '#2E7D32' : '#ccc'}; border-radius: 20px; transition: .3s;"></span>
                        </label>
                    </td>
                    <td class="text-right">
                        <button type="button" class="btn-icon" title="Chỉnh sửa combo" onclick="ReveAdminApp.openEditComboModal('${combo.id}')" style="margin-right: 6px;">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon text-danger" title="Xóa combo" onclick="ReveAdminApp.deleteCombo('${combo.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function openAddComboModal() {
        document.getElementById('comboModalFormTitle').textContent = 'Tạo Combo Rêve Mới';
        document.getElementById('comboFormId').value = '';
        document.getElementById('comboFormCode').value = 'combo-' + Date.now();
        document.getElementById('comboFormNameVi').value = '';
        document.getElementById('comboFormNameEn').value = '';
        document.getElementById('comboFormBadge').value = '';
        document.getElementById('comboFormDescVi').value = '';
        document.getElementById('comboFormImage').value = '/assets/images/products/ca-phe/caphe-reve.png';
        document.getElementById('comboFormSubImage').value = '';
        document.getElementById('comboFormSalePrice').value = '';
        document.getElementById('comboFormIsFeatured').checked = false;
        document.getElementById('comboFormIsActive').checked = true;

        // Uncheck all groups
        document.querySelectorAll('input[name="comboGroupCheck"]').forEach(cb => cb.checked = false);

        // Reset items builder: start with 2 default rows
        currentComboItems = [
            { productId: 3, size: 'M', quantity: 1 },
            { productId: 7, size: 'S', quantity: 1 }
        ];
        renderComboItemsBuilder();
        calcComboSavings();

        openModal('modalComboForm');
    }

    function openEditComboModal(comboId) {
        const all = typeof getStoredCombos === 'function' ? getStoredCombos() : [];
        const combo = all.find(c => c.id === comboId);
        if (!combo) return;

        document.getElementById('comboModalFormTitle').textContent = 'Chỉnh Sửa Combo: ' + combo.name;
        document.getElementById('comboFormId').value = combo.id;
        document.getElementById('comboFormCode').value = combo.code || combo.id;
        document.getElementById('comboFormNameVi').value = combo.name;
        document.getElementById('comboFormNameEn').value = combo.nameEn || '';
        document.getElementById('comboFormBadge').value = combo.badge || '';
        document.getElementById('comboFormDescVi').value = combo.desc || '';
        document.getElementById('comboFormImage').value = combo.image || '';
        document.getElementById('comboFormSubImage').value = combo.subImage || '';
        document.getElementById('comboFormSalePrice').value = combo.comboPrice;
        document.getElementById('comboFormIsFeatured').checked = Boolean(combo.isFeatured);
        document.getElementById('comboFormIsActive').checked = combo.isActive !== false;

        // Check group checkboxes
        const groups = combo.groups || [];
        document.querySelectorAll('input[name="comboGroupCheck"]').forEach(cb => {
            cb.checked = groups.includes(cb.value);
        });

        // Populate items builder
        currentComboItems = (combo.items || []).map(i => ({
            productId: i.productId,
            size: i.size || 'M',
            quantity: i.quantity || 1
        }));
        renderComboItemsBuilder();
        calcComboSavings();

        openModal('modalComboForm');
    }

    function renderComboItemsBuilder() {
        const container = document.getElementById('comboItemsBuilderContainer');
        if (!container) return;

        const prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];

        container.innerHTML = currentComboItems.map((item, idx) => {
            const productOptions = prods.map(p => {
                const selected = p.id === item.productId ? 'selected' : '';
                return `<option value="${p.id}" ${selected}>${p.name} (Gốc: ${formatCurrency(p.price)})</option>`;
            }).join('');

            return `
                <div class="combo-builder-row" style="display: flex; gap: 8px; align-items: center; background: #fff; padding: 8px; border: 1px solid #E0D2C2; border-radius: 6px;">
                    <span style="font-weight: 700; width: 24px; color: #8C292E;">#${idx + 1}</span>
                    <select class="form-control" style="flex: 2;" onchange="ReveAdminApp.updateComboItemProduct(${idx}, this.value)">
                        ${productOptions}
                    </select>
                    <select class="form-control" style="width: 100px;" onchange="ReveAdminApp.updateComboItemSize(${idx}, this.value)">
                        <option value="standard" ${item.size === 'standard' ? 'selected' : ''}>Standard</option>
                        <option value="S" ${item.size === 'S' ? 'selected' : ''}>Size S</option>
                        <option value="M" ${item.size === 'M' || !item.size ? 'selected' : ''}>Size M</option>
                        <option value="L" ${item.size === 'L' ? 'selected' : ''}>Size L</option>
                    </select>
                    <input type="number" class="form-control" style="width: 70px;" min="1" max="10" value="${item.quantity || 1}" onchange="ReveAdminApp.updateComboItemQty(${idx}, this.value)">
                    <button type="button" class="btn-icon text-danger" onclick="ReveAdminApp.removeComboItemBuilderRow(${idx})" title="Xóa món này" ${currentComboItems.length <= 2 ? 'disabled style="opacity: 0.4;"' : ''}>
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    function addComboItemBuilderRow() {
        currentComboItems.push({ productId: 26, size: 'standard', quantity: 1 });
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function removeComboItemBuilderRow(idx) {
        if (currentComboItems.length <= 2) {
            showToast('Một combo phải có ít nhất 2 món thành phần.', 'error');
            return;
        }
        currentComboItems.splice(idx, 1);
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function updateComboItemProduct(idx, prodId) {
        currentComboItems[idx].productId = parseInt(prodId);
        calcComboSavings();
    }

    function updateComboItemSize(idx, size) {
        currentComboItems[idx].size = size;
        calcComboSavings();
    }

    function updateComboItemQty(idx, qty) {
        currentComboItems[idx].quantity = Math.max(1, parseInt(qty) || 1);
        calcComboSavings();
    }

    function calcComboSavings() {
        const prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        let retailTotal = 0;

        currentComboItems.forEach(item => {
            const p = prods.find(x => x.id === item.productId);
            if (p) {
                let price = p.price;
                if (p.sizes && Array.isArray(p.sizes) && item.size) {
                    const sObj = p.sizes.find(s => s.id === item.size || s.name === item.size);
                    if (sObj) price = sObj.price;
                }
                retailTotal += price * (item.quantity || 1);
            }
        });

        const retailEl = document.getElementById('comboAutoRetailTotal');
        if (retailEl) retailEl.textContent = formatCurrency(retailTotal);

        const saleInput = document.getElementById('comboFormSalePrice');
        const salePrice = parseInt(saleInput?.value) || 0;
        const saved = Math.max(0, retailTotal - salePrice);

        const savedEl = document.getElementById('comboAutoSavedAmount');
        if (savedEl) savedEl.textContent = formatCurrency(saved);

        return { retailTotal, salePrice, saved };
    }

    function saveComboForm(e) {
        e.preventDefault();

        const id = document.getElementById('comboFormId').value.trim() || ('combo-' + Date.now());
        const code = document.getElementById('comboFormCode').value.trim();
        const nameVi = document.getElementById('comboFormNameVi').value.trim();
        const nameEn = document.getElementById('comboFormNameEn').value.trim();
        const badge = document.getElementById('comboFormBadge').value.trim();
        const descVi = document.getElementById('comboFormDescVi').value.trim();
        const image = document.getElementById('comboFormImage').value.trim();
        const subImage = document.getElementById('comboFormSubImage').value.trim();
        const salePrice = parseInt(document.getElementById('comboFormSalePrice').value) || 0;
        const isFeatured = document.getElementById('comboFormIsFeatured').checked;
        const isActive = document.getElementById('comboFormIsActive').checked;

        const selectedGroups = Array.from(document.querySelectorAll('input[name="comboGroupCheck"]:checked')).map(cb => cb.value);
        if (selectedGroups.length === 0) {
            showToast('Vui lòng chọn ít nhất 1 nhóm nhu cầu cho combo.', 'error');
            return;
        }

        if (currentComboItems.length < 2) {
            showToast('Combo phải có tối thiểu 2 món thành phần.', 'error');
            return;
        }

        const prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        let retailTotal = 0;
        const resolvedItems = [];

        for (const item of currentComboItems) {
            const p = prods.find(x => x.id === item.productId);
            if (!p) {
                showToast(`Sản phẩm ID ${item.productId} không tồn tại.`, 'error');
                return;
            }
            let itemPrice = p.price;
            if (p.sizes && Array.isArray(p.sizes) && item.size) {
                const sObj = p.sizes.find(s => s.id === item.size || s.name === item.size);
                if (sObj) itemPrice = sObj.price;
            }
            retailTotal += itemPrice * (item.quantity || 1);

            resolvedItems.push({
                productId: p.id,
                name: p.name,
                nameEn: p.slug,
                size: item.size || 'M',
                quantity: item.quantity || 1,
                regularPrice: itemPrice,
                defaultSugar: selectedGroups.includes('khong-them-duong') ? '0%' : '100%',
                defaultIce: '100%',
                image: p.image
            });
        }

        if (salePrice <= 0) {
            showToast('Giá bán combo phải lớn hơn 0.', 'error');
            return;
        }

        if (salePrice >= retailTotal) {
            showToast(`Giá bán combo (${formatCurrency(salePrice)}) phải nhỏ hơn tổng giá bán lẻ (${formatCurrency(retailTotal)}) để có mức tiết kiệm hợp lệ.`, 'error');
            return;
        }

        const all = typeof getStoredCombos === 'function' ? getStoredCombos() : [];
        const existingIdx = all.findIndex(c => c.id === id || c.code === code);

        const newCombo = {
            id: id,
            code: code,
            name: nameVi,
            nameEn: nameEn || nameVi,
            badge: badge || (selectedGroups.includes('khong-them-duong') ? 'Không thêm đường' : 'Combo Rêve'),
            desc: descVi,
            image: image,
            subImage: subImage || (resolvedItems[1]?.image || ''),
            groups: selectedGroups,
            isFeatured: isFeatured,
            isActive: isActive,
            items: resolvedItems,
            regularTotal: retailTotal,
            comboPrice: salePrice,
            savedAmount: retailTotal - salePrice
        };

        if (existingIdx > -1) {
            all[existingIdx] = newCombo;
            showToast(`Đã cập nhật combo "${nameVi}" thành công!`, 'success');
        } else {
            all.unshift(newCombo);
            showToast(`Đã tạo combo mới "${nameVi}" thành công!`, 'success');
        }

        if (typeof saveStoredCombos === 'function') {
            saveStoredCombos(all);
        }

        closeModal('modalComboForm');
        loadCombosView();
    }

    function toggleComboStatus(comboId) {
        const all = typeof getStoredCombos === 'function' ? getStoredCombos() : [];
        const combo = all.find(c => c.id === comboId);
        if (!combo) return;

        combo.isActive = combo.isActive === false ? true : false;
        if (typeof saveStoredCombos === 'function') {
            saveStoredCombos(all);
        }
        showToast(`Đã ${combo.isActive ? 'kích hoạt' : 'tạm ẩn'} combo "${combo.name}".`, 'info');
        loadCombosView();
    }

    function deleteCombo(comboId) {
        const all = typeof getStoredCombos === 'function' ? getStoredCombos() : [];
        const combo = all.find(c => c.id === comboId);
        if (!combo) return;

        if (confirm(`Bạn có chắc chắn muốn xóa combo "${combo.name}" khỏi hệ thống?`)) {
            const filtered = all.filter(c => c.id !== comboId);
            if (typeof saveStoredCombos === 'function') {
                saveStoredCombos(filtered);
            }
            showToast(`Đã xóa combo "${combo.name}".`, 'success');
            loadCombosView();
        }
    }

    window.ReveAdminApp = {
        loadCombosView,
        openAddComboModal,
        openEditComboModal,
        addComboItemBuilderRow,
        removeComboItemBuilderRow,
        updateComboItemProduct,
        updateComboItemSize,
        updateComboItemQty,
        calcComboSavings,
        saveComboForm,
        toggleComboStatus,
        deleteCombo,
        switchTab,
        viewOrderDetail,
        printOrderDirect,
        editProduct,
        promptDeleteProduct,
        viewCustomerDetail,
        togglePromotionStatus,
        promptDeletePromotion,
        quickAdjustStock,
        openModal,
        closeModal,
        loadOrders,
        loadInventory
    };

})();


    /* ==========================================================================
       VIEW: QUẢN LÝ ĐIỂM THƯỞNG & ĐỔI QUÀ (LOYALTY & REWARDS)
       ========================================================================== */
    function loadLoyaltyView() {
        if (typeof getLoyaltyConfig !== 'function') return;

        // 1. Cấu hình
        const cfg = getLoyaltyConfig();
        const vndInput = document.getElementById('cfgVndPerPoint');
        const enableChk = document.getElementById('cfgLoyaltyEnabled');
        if (vndInput) vndInput.value = cfg.vndPerPoint || 10000;
        if (enableChk) enableChk.checked = Boolean(cfg.enabled);

        // 2. Danh mục quà
        renderAdminGifts();

        // 3. Khách hàng
        renderAdminLoyaltyUsers();

        // 4. Lịch sử đổi quà
        renderAdminRedemptions();
    }

    function renderAdminGifts() {
        const tbody = document.getElementById('adminGiftsTableBody');
        if (!tbody || typeof getRedeemGifts !== 'function') return;

        const gifts = getRedeemGifts();
        tbody.innerHTML = gifts.map(g => {
            return `
                <tr>
                    <td><img src="${g.image}" alt="${g.name}" style="width:40px; height:40px; object-fit:cover; border-radius:6px;" onerror="this.src='/assets/Reve_logo.png'"></td>
                    <td><strong>${g.name}</strong><br><small style="color:#666;">${g.desc || ''}</small></td>
                    <td><code>${g.id}</code></td>
                    <td>${formatCurrency(g.originalPrice || 0)}</td>
                    <td><strong style="color:var(--color-primary); font-size:14px;">${g.pointsRequired} điểm</strong></td>
                    <td><span class="badge ${g.available ? 'badge-completed' : 'badge-danger'}">${g.available ? 'Đang mở đổi' : 'Hết hàng'}</span></td>
                    <td style="text-align: right;">
                        <button type="button" class="btn-action" onclick="handleEditGiftPoints('${g.id}', ${g.pointsRequired})" title="Sửa điểm đổi quà" style="padding:4px 8px; font-size:12px;">
                            <i class="fa-solid fa-pen-to-square"></i> Sửa Điểm
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderAdminLoyaltyUsers() {
        const tbody = document.getElementById('adminLoyaltyUsersTableBody');
        if (!tbody || typeof getAllLoyaltyUsersData !== 'function') return;

        const allUsers = getAllLoyaltyUsersData();
        const keys = Object.keys(allUsers);

        if (keys.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px; color:#888;">Chưa có dữ liệu điểm của khách hàng. Khách hàng hoàn tất đơn sẽ được hiển thị tại đây.</td></tr>';
            return;
        }

        tbody.innerHTML = keys.map(k => {
            const u = allUsers[k];
            const history = u.history || [];
            const lastTx = history[0];
            const lastTxStr = lastTx ? (lastTx.description + ' (' + new Date(lastTx.createdAt).toLocaleDateString('vi-VN') + ')') : '--';

            return `
                <tr>
                    <td><strong>${k}</strong></td>
                    <td><strong style="color:#2E7D32; font-size:14px;">${u.currentPoints || 0} điểm</strong></td>
                    <td>${u.lifetimePoints || 0} điểm</td>
                    <td>${history.length} lượt</td>
                    <td style="font-size:12px; color:#555;">${lastTxStr}</td>
                </tr>
            `;
        }).join('');
    }

    function renderAdminRedemptions() {
        const tbody = document.getElementById('adminRedemptionsTableBody');
        if (!tbody || typeof getAllRedemptions !== 'function') return;

        const redemptions = getAllRedemptions();
        if (redemptions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px; color:#888;">Chưa có giao dịch đổi quà nào.</td></tr>';
            return;
        }

        tbody.innerHTML = redemptions.map(r => {
            const timeStr = r.redeemedAt ? new Date(r.redeemedAt).toLocaleString('vi-VN') : '--';
            return `
                <tr>
                    <td><code>${r.redemptionCode}</code></td>
                    <td><strong>${r.userKey}</strong></td>
                    <td>${r.giftName}</td>
                    <td><strong style="color:#C62828;">-${r.pointsUsed} điểm</strong></td>
                    <td>${timeStr}</td>
                    <td><span class="badge badge-completed">${r.status || 'Sẵn sàng nhận'}</span></td>
                </tr>
            `;
        }).join('');
    }

    window.saveAdminLoyaltyConfig = function() {
        const vnd = parseInt(document.getElementById('cfgVndPerPoint')?.value || 10000);
        const enabled = Boolean(document.getElementById('cfgLoyaltyEnabled')?.checked);

        if (typeof saveLoyaltyConfig === 'function') {
            saveLoyaltyConfig({ vndPerPoint: vnd, enabled: enabled });
            showToast('Đã lưu cấu hình tích điểm thành công!', 'success');
        }
    };

    window.handleEditGiftPoints = function(giftId, currentPoints) {
        const input = prompt(`Nhập số điểm mới cần để đổi quà "${giftId}":`, currentPoints);
        if (input === null) return;
        const newPoints = parseInt(input);
        if (isNaN(newPoints) || newPoints < 1) {
            alert('Số điểm phải là số nguyên dương lớn hơn 0.');
            return;
        }

        if (typeof updateGiftSetting === 'function') {
            const res = updateGiftSetting(giftId, { pointsRequired: newPoints });
            if (res.success) {
                showToast(`Đã cập nhật điểm đổi của "${giftId}" thành ${newPoints} điểm.`, 'success');
                renderAdminGifts();
            } else {
                showToast(res.reason || 'Lỗi cập nhật', 'error');
            }
        }
    };
