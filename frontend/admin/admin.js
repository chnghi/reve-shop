/**
 * Controller bảng quản trị Rêve Café & Tea
 * Xử lý chuyển tab, biểu đồ Chart.js, các thao tác CRUD và xuất báo cáo CSV
 */

(function () {
    'use strict';

    // State ứng dụng
    const state = {
        currentView: 'dashboard',
        reportsActiveTab: 'sales',
        adminUser: null,
        dashboardCharts: {},
        currentEditingOrderId: null,
        pendingDeleteAction: null,
        lastFilteredOrders: [],
        ordersCurrentPage: 1,
        ordersPageSize: 20,
        flatpickrFrom: null,
        flatpickrTo: null,
        pendingDeleteContext: null,
        // FE-05B: Quản lý sản phẩm, danh mục & topping
        productActiveTab: 'products',
        productsCurrentPage: 1,
        productsPageSize: 20,
        lastFilteredProducts: [],
        categoriesList: [],
        toppingsList: [],
        // FE-05C: Quản lý combo
        combosCurrentPage: 1,
        combosPageSize: 10,
        lastFilteredCombos: [],
        // FE-05I: Quản lý chi nhánh
        branchesCurrentPage: 1,
        branchesPageSize: 10,
        branchesFilterSearch: '',
        branchesFilterMarket: 'all',
        branchesFilterStatus: 'all',
        currentEditingBranchId: null,
        isBranchFormDirty: false,
        currentDetailBranchId: null,
        currentDetailBranchTab: 'general',
        currentDetailBranchPeriod: 'month',
        // FE-05D: Quản lý khách hàng
        customersCurrentPage: 1,
        customersPageSize: 10,
        customersFilterSearch: '',
        customersFilterStatus: 'all',
        customersFilterBehavior: 'all',
        customersFilterSort: 'spend_desc',
        customersKpiPeriod: 'all_time',
        currentDetailCustomerId: null,
        currentDetailCustomerTab: 'general',
        isCustomerEditDirty: false,
        lastCustomersResult: null,
        // FE-05S: Phạm vi quản lý thị trường & chi nhánh, nhóm menu sidebar
        // FE-05E: Khuyến mãi, Flash Sale & Điểm thưởng
        promotionsActiveTab: 'vouchers',
        promoFilterSearch: '',
        promoFilterType: 'all',
        promoFilterStatus: 'all',
        promoFilterScope: 'all',
        promoFilterSort: 'default',
        promoCurrentPage: 1,
        promoPageSize: 10,
        flashSaleFilterSearch: '',
        flashSaleFilterStatus: 'all',
        loyaltyTxnFilterSearch: '',
        loyaltyTxnFilterType: 'all',
        loyaltyTxnCurrentPage: 1,
        loyaltyTxnPageSize: 10,
        currentFlashSaleCountdownTimer: null,
        currentDetailPromoId: null,
        currentEditFlashSaleId: null,
        currentEditGiftId: null,
        currentEditingPromoId: null,
        currentMarket: 'all',
        currentBranch: 'all',
        collapsedNavGroups: []
    };

    // ========================================================
    // FE-05S: DỮ LIỆU THỊ TRƯỜNG & CHI NHÁNH CHUỖI RÊVE
    // ========================================================
    const MARKETS_DATA = [
        { id: 'all', name: 'Tất cả thị trường' },
        { id: 'HCM', name: 'TP. Hồ Chí Minh' },
        { id: 'HN', name: 'Hà Nội' },
        { id: 'DN', name: 'Đà Nẵng' }
    ];

    // FE-05I: Nguồn dữ liệu chi nhánh đồng bộ từ ReveAdminAPI (Single Source of Truth)
    function getGlobalBranchesList() {
        if (typeof ReveAdminAPI !== 'undefined' && typeof ReveAdminAPI.getBranchesSync === 'function') {
            return ReveAdminAPI.getBranchesSync();
        }
        return [
            { id: 1, code: 'HCM-01', name: 'Rêve Võ Văn Ngân', marketId: 'HCM', zone: 'Thủ Đức' },
            { id: 2, code: 'HCM-02', name: 'Rêve Lê Thánh Tôn', marketId: 'HCM', zone: 'Trung tâm TP.HCM' },
            { id: 3, code: 'HCM-03', name: 'Rêve Phan Văn Trị', marketId: 'HCM', zone: 'Khu dân cư TP.HCM' },
            { id: 4, code: 'HN-01', name: 'Rêve Xuân Thủy', marketId: 'HN', zone: 'Cầu Giấy' },
            { id: 5, code: 'DN-01', name: 'Rêve Bạch Đằng', marketId: 'DN', zone: 'Hải Châu' },
            { id: 6, code: 'HN-02', name: 'Rêve Tràng Tiền', marketId: 'HN', zone: 'Trung tâm Hà Nội' }
        ];
    }

    // Khởi tạo giao diện khi trang tải xong
    document.addEventListener('DOMContentLoaded', async function () {
        // 1. Kiểm tra quyền truy cập (Auth Guard)
        state.adminUser = await ReveAdminAPI.requireAuth();
        if (!state.adminUser) return;

        // 1b. Nạp ngữ cảnh phân quyền tập trung ReveAdminAccess (FE-RBAC-01 / FE-RBAC-03)
        const access = window.ReveAdminAccess;
        if (access) {
            try {
                const ctx = await access.loadContext(ReveAdminAPI, sessionStorage);
                state.accessCtx = ctx;
                const switchBtn = document.getElementById('btnSwitchRolePage');
                if (switchBtn && ctx.grants && ctx.grants.length > 1) {
                    switchBtn.style.display = 'inline-flex';
                }
            } catch (err) {
                console.warn('[FE-RBAC] Context invalid:', err?.message);
                access.clearSession(localStorage, sessionStorage);
                window.location.replace('/admin/login.html');
                return;
            }
        }

        // 2. Thiết lập giao diện người dùng
        initSidebarUserInfo();
        initLiveClock();
        initGlobalScopeSelector();
        initNavGroups();
        applySidebarAndScopeRbac();
        initNavigation();
        initGlobalEventHandlers();
        updateSidebarPendingOrdersBadge();
        updateProductModuleBadges();

        // 3. Mở tab theo URL (/admin/<route>) hoặc trang mặc định hợp lệ của vai trò
        const rawRoute = getAdminViewFromLocation();
        const initialHash = (access && state.accessCtx)
            ? (rawRoute && access.canRoute(state.accessCtx, rawRoute) ? rawRoute : (rawRoute || access.defaultRoute(state.accessCtx) || 'dashboard'))
            : (rawRoute || 'dashboard');
        if (window.location.pathname !== '/admin/' + initialHash || window.location.hash) {
            try { window.history.replaceState({ view: initialHash }, '', '/admin/' + initialHash); } catch (_) {}
        }
        switchTab(initialHash);
        initAdminIdleAutoLogout();
    });

    function initAdminIdleAutoLogout() {
        const session = window.ReveSession;
        let lastTouch = 0;
        ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'].forEach(type => {
            document.addEventListener(type, () => {
                if (Date.now() - lastTouch >= 1000) {session.touch('ADMIN');lastTouch = Date.now();}
            }, {passive:true});
        });
        session.subscribe(context => {
            if (context !== 'ADMIN') return;
            state.adminUser = null; state.accessCtx = null;
            document.querySelectorAll('.admin-content, main').forEach(el => {el.hidden = true;});
            window.location.replace('/admin/login.html?reason=session_expired');
        });
        setInterval(() => {session.getSession('ADMIN');}, 5000);
    }

    // Thông tin tài khoản đăng nhập trên sidebar (Đồng bộ tiếng Việt - FE-05A.2)
    function initSidebarUserInfo() {
        if (!state.adminUser) return;
        const nameEl = document.getElementById('sidebarUserName');
        const roleEl = document.getElementById('sidebarUserRole');
        const avatarEl = document.getElementById('sidebarAvatar');

        if (nameEl) {
            let displayName = state.adminUser.fullName || state.adminUser.username || 'Quản Trị Viên';
            displayName = displayName.replace(/\s*\([^)]*Admin[^)]*\)/gi, '').trim();
            nameEl.textContent = displayName;
        }
        if (roleEl) {
            roleEl.textContent = ReveAdminAPI.formatRoleName(state.adminUser.role || state.adminUser.roleName);
        }
        if (avatarEl && state.adminUser.fullName) {
            avatarEl.textContent = state.adminUser.fullName.trim().charAt(0).toUpperCase();
        }

        // Nút đăng xuất
        document.getElementById('btnAdminLogout')?.addEventListener('click', async () => {
            if (await uiConfirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống quản trị Rêve?', { title: 'Xác nhận đăng xuất', confirmText: 'Đăng xuất', cancelText: 'Ở lại' })) {
                ReveAdminAPI.logout();
            }
        });
    }

    // Cập nhật badge số lượng đơn chờ xác nhận trên toàn hệ thống (FE-05A.2)
    function updateSidebarPendingOrdersBadge() {
        const badgeOrders = document.getElementById('badgePendingOrders');
        if (!badgeOrders || typeof ReveAdminAPI.getPendingOrdersCount !== 'function') return;
        const access = window.ReveAdminAccess;
        if (access && state.accessCtx && !access.can(state.accessCtx, 'ORDERS', 'view')) return;
        const pendingCount = ReveAdminAPI.getPendingOrdersCount();
        badgeOrders.textContent = pendingCount;
        badgeOrders.style.display = pendingCount > 0 ? 'inline-block' : 'none';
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

    function getAdminViewFromLocation() {
        const match = window.location.pathname.match(/^\/admin\/([a-z0-9-]+)\/?$/i);
        if (match && match[1] && match[1] !== 'login' && match[1] !== 'index') {
            return match[1];
        }
        return window.location.hash.replace('#', '');
    }

    // Điều hướng tab và router
    function initNavigation() {
        // Sự kiện click chuyển tab trên sidebar
        const navButtons = document.querySelectorAll('.sidebar-nav .nav-item');
        navButtons.forEach(btn => {
            btn.addEventListener('click', function () {
                const targetView = this.getAttribute('data-view');
                if (targetView) {
                    if (window.location.pathname !== '/admin/' + targetView || window.location.hash) {
                        try { window.history.pushState({ view: targetView }, '', '/admin/' + targetView); } catch (_) {}
                    }
                    switchTab(targetView);
                }
            });
        });

        // Lắng nghe nút Back/Forward của trình duyệt
        window.addEventListener('popstate', function () {
            const newView = getAdminViewFromLocation() || 'dashboard';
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

    // ========================================================
    // FE-05S.1: CẤU HÌNH HIỂN THỊ BỘ LỌC PHẠM VI TRÊN HEADER
    // ========================================================
    const SCOPE_FILTER_ENABLED_VIEWS = new Set([
        'dashboard',    // Tổng quan
        'orders',       // Đơn hàng
        'pricing',      // Bảng giá
        'inventory',    // Quản lý kho
        'employees',    // Nhân viên
        'reports',      // Báo cáo kinh doanh
        'costs'         // Chi phí & Lợi nhuận
    ]);

    function updateHeaderScopeVisibility(viewId) {
        const headerCenter = document.getElementById('headerScopeCenter');
        const isEnabled = SCOPE_FILTER_ENABLED_VIEWS.has(viewId);
        if (headerCenter) {
            headerCenter.style.display = isEnabled ? 'flex' : 'none';
        }
    }

    // ========================================================
    // FE-05S & FE-05S.1: BỘ CHỌN THỊ TRƯỜNG & CHI NHÁNH DÙNG CHUNG
    // ========================================================
    function initGlobalScopeSelector() {
        const savedMarket = localStorage.getItem('reve_admin_scope_market') || 'all';
        const savedBranch = localStorage.getItem('reve_admin_scope_branch') || 'all';

        state.currentMarket = savedMarket;
        state.currentBranch = savedBranch;

        const marketSelect = document.getElementById('globalMarketSelect');
        if (marketSelect) {
            marketSelect.value = state.currentMarket;
        }

        renderBranchOptions(state.currentMarket, state.currentBranch);
        updateHeaderScopeVisibility(state.currentView || 'dashboard');
    }

    function renderBranchOptions(marketId, selectedBranchId = 'all') {
        const branchSelect = document.getElementById('globalBranchSelect');
        if (!branchSelect) return;

        const allBranches = getGlobalBranchesList();
        let html = '';

        if (marketId === 'all') {
            html += '<option value="all">Tất cả chi nhánh</option>';

            const hcmBranches = allBranches.filter(b => b.marketId === 'HCM');
            const hnBranches = allBranches.filter(b => b.marketId === 'HN');
            const dnBranches = allBranches.filter(b => b.marketId === 'DN');

            if (hcmBranches.length > 0) {
                html += '<optgroup label="TP. Hồ Chí Minh">';
                hcmBranches.forEach(b => {
                    html += `<option value="${b.code}">${b.code}: ${b.name} (${b.zone})</option>`;
                });
                html += '</optgroup>';
            }

            if (hnBranches.length > 0) {
                html += '<optgroup label="Hà Nội">';
                hnBranches.forEach(b => {
                    html += `<option value="${b.code}">${b.code}: ${b.name} (${b.zone})</option>`;
                });
                html += '</optgroup>';
            }

            if (dnBranches.length > 0) {
                html += '<optgroup label="Đà Nẵng">';
                dnBranches.forEach(b => {
                    html += `<option value="${b.code}">${b.code}: ${b.name} (${b.zone})</option>`;
                });
                html += '</optgroup>';
            }
        } else {
            const marketObj = MARKETS_DATA.find(m => m.id === marketId);
            const marketName = marketObj ? marketObj.name : marketId;
            const filteredBranches = allBranches.filter(b => b.marketId === marketId);

            html += `<option value="all">Tất cả chi nhánh ${marketName}</option>`;
            filteredBranches.forEach(b => {
                html += `<option value="${b.code}">${b.code}: ${b.name} (${b.zone})</option>`;
            });
        }

        branchSelect.innerHTML = html;

        const exists = Array.from(branchSelect.options).some(opt => opt.value === selectedBranchId);
        if (exists) {
            branchSelect.value = selectedBranchId;
        } else {
            branchSelect.value = 'all';
            state.currentBranch = 'all';
            localStorage.setItem('reve_admin_scope_branch', 'all');
        }

        updateBranchSelectTooltip();
    }

    function onMarketChange(marketId) {
        state.currentMarket = marketId;
        localStorage.setItem('reve_admin_scope_market', marketId);

        const allBranches = getGlobalBranchesList();
        // Kiểm tra xem chi nhánh hiện tại có thuộc thị trường mới không
        let keepBranch = 'all';
        if (state.currentBranch !== 'all') {
            const currentB = allBranches.find(b => b.code === state.currentBranch || String(b.id) === String(state.currentBranch));
            if (currentB && (marketId === 'all' || currentB.marketId === marketId)) {
                keepBranch = currentB.code;
            } else {
                keepBranch = 'all';
                state.currentBranch = 'all';
                localStorage.setItem('reve_admin_scope_branch', 'all');
            }
        }

        renderBranchOptions(marketId, keepBranch);

        const marketObj = MARKETS_DATA.find(m => m.id === marketId);
        const name = marketObj ? marketObj.name : marketId;
        showToast(`Phạm vi: ${name}`, 'info');

        onScopeUpdated();
    }

    function onBranchChange(branchId) {
        state.currentBranch = branchId;
        localStorage.setItem('reve_admin_scope_branch', branchId);

        const allBranches = getGlobalBranchesList();

        if (branchId !== 'all') {
            const branchObj = allBranches.find(b => b.code === branchId || String(b.id) === String(branchId));
            if (branchObj) {
                // FE-05I Section VIII: Tự động xác định thị trường tương ứng khi chọn chi nhánh
                if (state.currentMarket !== branchObj.marketId) {
                    state.currentMarket = branchObj.marketId;
                    localStorage.setItem('reve_admin_scope_market', branchObj.marketId);
                    const marketSelect = document.getElementById('globalMarketSelect');
                    if (marketSelect) marketSelect.value = branchObj.marketId;
                    renderBranchOptions(branchObj.marketId, branchId);
                }
                // Hiển thị tên chi nhánh đang chọn gọn gàng, không lặp mã và tên thị trường
                showToast(`Phạm vi: ${branchObj.name}`, 'info');
            } else {
                showToast(`Phạm vi: Chi nhánh ${branchId}`, 'info');
            }
        } else {
            const marketObj = MARKETS_DATA.find(m => m.id === state.currentMarket);
            const mName = marketObj ? marketObj.name : 'Tất cả thị trường';
            showToast(`Phạm vi: ${mName} (Tất cả chi nhánh)`, 'info');
        }

        updateBranchSelectTooltip();
        onScopeUpdated();
    }

    function updateBranchSelectTooltip() {
        const branchSelect = document.getElementById('globalBranchSelect');
        if (!branchSelect) return;
        const selectedOpt = branchSelect.options[branchSelect.selectedIndex];
        if (selectedOpt) {
            branchSelect.title = selectedOpt.textContent;
        }
    }

    function onScopeUpdated() {
        if (state.currentView === 'dashboard') {
            loadDashboard();
        } else if (state.currentView === 'reports') {
            loadReports();
        } else if (state.currentView === 'orders') {
            loadOrders();
        } else if (state.currentView === 'customers') {
            state.customersCurrentPage = 1;
            loadCustomersView();
        } else if (state.currentView === 'pricing') {
            const headerScope = (state.currentBranch && state.currentBranch !== 'all')
                ? state.currentBranch
                : ((state.currentMarket && state.currentMarket !== 'all') ? state.currentMarket : 'ALL');
            pricingState.scope = headerScope;
            const sSelect = document.getElementById('filterPricingScope');
            if (sSelect) {
                const matchOpt = Array.from(sSelect.options).some(o => o.value === headerScope);
                if (matchOpt) sSelect.value = headerScope;
                else if (headerScope.includes('-')) sSelect.value = headerScope.split('-')[0];
                else sSelect.value = 'ALL';
            }
            pricingState.page = 1;
            loadPricingView();
        } else if (state.currentView === 'inventory') {
            if (typeof syncInventoryBranchFiltersToScope === 'function') {
                syncInventoryBranchFiltersToScope();
            }
            state.stockPage = 1;
            state.poPage = 1;
            state.issuesPage = 1;
            state.transferPage = 1;
            state.batchPage = 1;
            loadInventoryModule();
        }
    }

    // ========================================================
    // FE-05S: 5 NHÓM SIDEBAR THU GỌN / MỞ RỘNG (COLLAPSIBLE)
    // ========================================================
    function initNavGroups() {
        try {
            const saved = JSON.parse(localStorage.getItem('reve_admin_collapsed_groups') || '[]');
            state.collapsedNavGroups = Array.isArray(saved) ? saved : [];
        } catch (e) {
            state.collapsedNavGroups = [];
        }

        document.querySelectorAll('.nav-group').forEach(group => {
            const groupId = group.getAttribute('data-nav-group');
            if (state.collapsedNavGroups.includes(groupId)) {
                group.classList.add('collapsed');
            } else {
                group.classList.remove('collapsed');
            }
        });
    }

    function toggleNavGroup(groupId) {
        const groupEl = document.querySelector(`.nav-group[data-nav-group="${groupId}"]`);
        if (!groupEl) return;

        groupEl.classList.toggle('collapsed');
        const isCollapsed = groupEl.classList.contains('collapsed');

        if (isCollapsed) {
            if (!state.collapsedNavGroups.includes(groupId)) {
                state.collapsedNavGroups.push(groupId);
            }
        } else {
            state.collapsedNavGroups = state.collapsedNavGroups.filter(id => id !== groupId);
        }

        localStorage.setItem('reve_admin_collapsed_groups', JSON.stringify(state.collapsedNavGroups));
    }

    function ensureNavGroupExpandedForView(viewId) {
        const activeNavBtn = document.querySelector(`.sidebar-nav .nav-item[data-view="${viewId}"]`);
        if (!activeNavBtn) return;

        const parentGroup = activeNavBtn.closest('.nav-group');
        if (parentGroup) {
            parentGroup.classList.remove('collapsed');
            const groupId = parentGroup.getAttribute('data-nav-group');
            if (groupId && state.collapsedNavGroups.includes(groupId)) {
                state.collapsedNavGroups = state.collapsedNavGroups.filter(id => id !== groupId);
                localStorage.setItem('reve_admin_collapsed_groups', JSON.stringify(state.collapsedNavGroups));
            }
        }
    }

    function applySidebarAndScopeRbac() {
        const current = ReveAdminAPI.getCurrentAdmin();
        if (!current) return;
        const access = window.ReveAdminAccess;
        const ctx = state.accessCtx;
        if (access && ctx) {
            access.applyNavigation(document, ctx);
        }
        document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach(btn => {
            const vId = btn.getAttribute('data-view');
            const allowed = (access && ctx) ? access.canRoute(ctx, vId) : ReveAdminAPI.canAccessRoute(vId);
            btn.style.display = allowed ? '' : 'none';
            btn.hidden = !allowed;
        });
        document.querySelectorAll('.sidebar-nav .nav-group').forEach(grp => {
            const visibleItems = grp.querySelectorAll('.nav-item[data-view]:not([style*="display: none"])');
            grp.style.display = visibleItems.length > 0 ? '' : 'none';
            grp.hidden = visibleItems.length === 0;
        });
        const scope = ReveAdminAPI.getUserScopeConstraint();
        const mSel = document.getElementById('globalMarketSelect');
        const bSel = document.getElementById('globalBranchSelect');
        if (scope.scopeType === 'BRANCH' && scope.branchCode) {
            state.currentMarket = scope.marketCode;
            state.currentBranch = scope.branchCode;
            if (mSel) { mSel.value = scope.marketCode; mSel.disabled = true; }
            if (bSel) {
                if (!Array.from(bSel.options).some(o => o.value === scope.branchCode)) {
                    const opt = document.createElement('option');
                    opt.value = scope.branchCode;
                    opt.textContent = scope.branchCode;
                    bSel.appendChild(opt);
                }
                bSel.value = scope.branchCode;
                bSel.disabled = true;
            }
        } else if (scope.scopeType === 'MARKET' && scope.marketCode) {
            state.currentMarket = scope.marketCode;
            if (mSel) { mSel.value = scope.marketCode; mSel.disabled = true; }
            if (bSel) bSel.disabled = false;
        } else {
            if (mSel) mSel.disabled = false;
            if (bSel) bSel.disabled = false;
        }
    }

    // Chuyển view hiển thị trong trang quản trị
    function switchTab(viewId) {
        const viewEl = document.getElementById(`view-${viewId}`);
        if (!viewEl) viewId = 'dashboard';

        // Kiểm tra quyền truy cập route tập trung (FE-05H)
        const currentAdmin = ReveAdminAPI.getCurrentAdmin();
        if (currentAdmin && !ReveAdminAPI.canAccessRoute(viewId)) {
            document.querySelectorAll('.admin-view').forEach(v => v.classList.remove('active'));
            let forb = document.getElementById('view-forbidden');
            if (!forb) {
                forb = document.createElement('section');
                forb.id = 'view-forbidden';
                forb.className = 'admin-view';
                forb.innerHTML = `
                    <div class="dashboard-card" style="max-width: 560px; margin: 60px auto; text-align: center; padding: 36px 28px;">
                        <i class="fa-solid fa-shield-halved" style="font-size: 42px; color: #C62828; margin-bottom: 14px;"></i>
                        <h2 style="margin: 0 0 8px; color: #2C1810;">Bạn không có quyền truy cập chức năng này.</h2>
                        <p style="font-size: 13.5px; color: #666; margin-bottom: 20px;">Tài khoản hiện tại không được cấp quyền xem phân hệ này theo ma trận RBAC.</p>
                        <button type="button" class="btn-primary" onclick="ReveAdminApp.switchTab((window.ReveAdminAccess && ReveAdminApp._getDefaultRoute) ? ReveAdminApp._getDefaultRoute() : 'dashboard')">Quay lại trang được phép</button>
                    </div>
                `;
                (viewEl?.parentElement || document.body).appendChild(forb);
            }
            forb.classList.add('active');
            return;
        }
        document.getElementById('view-forbidden')?.classList.remove('active');

        state.currentView = viewId;

        // Cập nhật trạng thái active của menu
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
        });

        // Đảm bảo nhóm chứa trang đang truy cập luôn ở trạng thái mở
        ensureNavGroupExpandedForView(viewId);

        // Cập nhật hiển thị bộ lọc phạm vi trên Header theo cấu hình dùng chung (FE-05S.1)
        updateHeaderScopeVisibility(viewId);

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
            'orders': 'Đơn hàng',
            'products': 'Sản phẩm',
            'combos': 'Combo',
            'pricing': 'Bảng giá',
            'customers': 'Khách hàng',
            'promotions': 'Khuyến mãi',
            'loyalty': 'Điểm & Đổi quà',
            'inventory': 'Quản lý kho',
            'suppliers': 'Nhà cung cấp',
            'branches': 'Chi nhánh',
            'employees': 'Nhân viên',
            'reports': 'Báo cáo kinh doanh',
            'costs': 'Chi phí & Lợi nhuận',
            'accounts': 'Tài khoản & Phân quyền',
            'activity-logs': 'Nhật ký hoạt động',
            'settings': 'Cài đặt hệ thống'
        };
        if (breadcrumbEl) breadcrumbEl.textContent = titleMap[viewId] || 'Tổng quan';

        // Nạp dữ liệu cho view đang chọn (các phân hệ chưa triển khai chỉ hiển thị view Đang phát triển)
        switch (viewId) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'orders':
                loadOrders();
                break;
            case 'products':
                updateProductModuleBadges();
                updateProductsStickyOffsets();
                if (state.productActiveTab === 'categories') {
                    loadCategories();
                } else if (state.productActiveTab === 'toppings') {
                    loadToppings();
                } else {
                    loadProducts();
                }
                break;
            case 'combos':
                loadCombosView();
                break;
            case 'customers':
                loadCustomers();
                break;
            case 'promotions':
                loadPromotionsModule();
                break;
            case 'loyalty':
                switchPromotionTab('loyalty');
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
            // Các phân hệ mới trong FE-05S (Đang phát triển theo lộ trình)
            case 'branches':
                loadBranchesView();
                break;
            case 'suppliers':
                loadSuppliersView();
                break;
            case 'employees':
                loadEmployeesView();
                break;
            case 'pricing':
                loadPricingView();
                break;
            case 'costs':
                loadCostsView();
                break;
            case 'accounts':
                loadAccountsView();
                break;
            case 'activity-logs':
                loadActivityLogsView();
                break;
        }

        // Đóng sidebar trên mobile nếu đang mở
        document.getElementById('adminSidebar')?.classList.remove('mobile-open');
    }

    // ========================================================
    // BỘ LỌC NGÀY & CỐ ĐỊNH GIAO DIỆN ĐƠN HÀNG (FE-05A.3)
    // ========================================================

    // Kiểm tra tính hợp lệ của ngày dạng dd/mm/yyyy bao gồm cả năm nhuận và số ngày chuẩn trong tháng
    function parseAndValidateDateVN(str) {
        if (!str || typeof str !== 'string') return null;
        const s = str.trim();
        if (!s) return null;

        const match = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (!match) return null;

        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        const year = parseInt(match[3], 10);

        if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
        if (year < 1900 || year > 2100) return null;
        if (month < 1 || month > 12) return null;

        const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        const daysInMonth = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

        if (day < 1 || day > daysInMonth[month]) return null;

        const pad = n => String(n).padStart(2, '0');
        const formatted = `${pad(day)}/${pad(month)}/${year}`;
        const timestamp = new Date(`${year}-${pad(month)}-${pad(day)}T00:00:00+07:00`).getTime();

        return { day, month, year, formatted, timestamp };
    }

    // Validate và đồng bộ bộ lọc khoảng ngày (FE-05A.3)
    function validateDateRange() {
        const fromEl = document.getElementById('filterOrdersFromDate');
        const toEl = document.getElementById('filterOrdersToDate');
        if (!fromEl || !toEl) return true;

        const fromVal = fromEl.value.trim();
        const toVal = toEl.value.trim();

        let parsedFrom = null;
        let parsedTo = null;

        if (fromVal) {
            parsedFrom = parseAndValidateDateVN(fromVal);
            if (!parsedFrom) {
                showToast(`Ngày bắt đầu không hợp lệ ("${fromVal}"). Vui lòng nhập định dạng dd/mm/yyyy.`, 'warning');
                if (state.flatpickrFrom) state.flatpickrFrom.clear();
                else fromEl.value = '';
                return false;
            }
            if (fromEl.value !== parsedFrom.formatted) {
                fromEl.value = parsedFrom.formatted;
            }
        }

        if (toVal) {
            parsedTo = parseAndValidateDateVN(toVal);
            if (!parsedTo) {
                showToast(`Ngày kết thúc không hợp lệ ("${toVal}"). Vui lòng nhập định dạng dd/mm/yyyy.`, 'warning');
                if (state.flatpickrTo) state.flatpickrTo.clear();
                else toEl.value = '';
                return false;
            }
            if (toEl.value !== parsedTo.formatted) {
                toEl.value = parsedTo.formatted;
            }
        }

        if (parsedFrom && parsedTo) {
            if (parsedFrom.timestamp > parsedTo.timestamp) {
                showToast('Khoảng ngày không hợp lệ: Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'warning');
                if (state.flatpickrTo) state.flatpickrTo.clear();
                else toEl.value = '';
                return false;
            }
        }

        return true;
    }

    // ========================================================
    // REUSABLE DATE PICKER COMPONENT (FE-05A.4 - SECTION 7)
    // ========================================================
    const ReveAdminDatePicker = {
        create: function (inputEl, options = {}) {
            if (!inputEl) return null;
            const flatpickrLib = window.flatpickr;
            if (typeof flatpickrLib !== 'function') return null;

            const defaultLocale = {
                firstDayOfWeek: 1,
                weekdays: {
                    shorthand: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
                    longhand: ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"]
                },
                months: {
                    shorthand: ["Th1", "Th2", "Th3", "Th4", "Th5", "Th6", "Th7", "Th8", "Th9", "Th10", "Th11", "Th12"],
                    longhand: ["Tháng 01", "Tháng 02", "Tháng 03", "Tháng 04", "Tháng 05", "Tháng 06", "Tháng 07", "Tháng 08", "Tháng 09", "Tháng 10", "Tháng 11", "Tháng 12"]
                },
                rangeSeparator: " đến "
            };

            const defaultOptions = {
                dateFormat: 'd/m/Y',
                allowInput: true,
                disableMobile: true,
                locale: defaultLocale,
                parseDate: function (datestr) {
                    const parsed = parseAndValidateDateVN(datestr);
                    if (!parsed) return undefined;
                    return new Date(parsed.year, parsed.month - 1, parsed.day);
                },
                onReady: function (selectedDates, dateStr, instance) {
                    // 1. Tùy biến Header: Tháng & Năm riêng biệt
                    const curMonthContainer = instance.calendarContainer.querySelector('.flatpickr-current-month');
                    if (curMonthContainer) {
                        curMonthContainer.innerHTML = '';

                        const headerWrap = document.createElement('div');
                        headerWrap.className = 'reve-fp-header-wrap';

                        // Dropdown Tháng (Tháng 01 -> Tháng 12)
                        const monthSelect = document.createElement('select');
                        monthSelect.className = 'reve-fp-select reve-fp-month-select';
                        monthSelect.setAttribute('aria-label', 'Chọn tháng');
                        for (let m = 0; m < 12; m++) {
                            const opt = document.createElement('option');
                            opt.value = m;
                            opt.textContent = 'Tháng ' + String(m + 1).padStart(2, '0');
                            if (m === instance.currentMonth) opt.selected = true;
                            monthSelect.appendChild(opt);
                        }
                        monthSelect.addEventListener('change', function (e) {
                            e.stopPropagation();
                            instance.changeMonth(parseInt(this.value, 10), false);
                        });

                        // Dấu phân cách "–"
                        const sep = document.createElement('span');
                        sep.className = 'reve-fp-separator';
                        sep.textContent = '–';

                        // Dropdown Năm (2020 -> 2035)
                        const yearSelect = document.createElement('select');
                        yearSelect.className = 'reve-fp-select reve-fp-year-select';
                        yearSelect.setAttribute('aria-label', 'Chọn năm');
                        const baseYear = instance.currentYear || new Date().getFullYear();
                        const startYear = Math.min(2020, baseYear - 6);
                        const endYear = Math.max(2035, baseYear + 6);
                        for (let y = startYear; y <= endYear; y++) {
                            const opt = document.createElement('option');
                            opt.value = y;
                            opt.textContent = y;
                            if (y === instance.currentYear) opt.selected = true;
                            yearSelect.appendChild(opt);
                        }
                        yearSelect.addEventListener('change', function (e) {
                            e.stopPropagation();
                            instance.changeYear(parseInt(this.value, 10));
                        });

                        headerWrap.appendChild(monthSelect);
                        headerWrap.appendChild(sep);
                        headerWrap.appendChild(yearSelect);
                        curMonthContainer.appendChild(headerWrap);

                        instance._reveMonthSelect = monthSelect;
                        instance._reveYearSelect = yearSelect;
                    }

                    // 2. Tùy biến Footer: Hôm nay & Xóa ngày
                    let footer = instance.calendarContainer.querySelector('.reve-fp-footer');
                    if (!footer) {
                        footer = document.createElement('div');
                        footer.className = 'reve-fp-footer';

                        const todayBtn = document.createElement('button');
                        todayBtn.type = 'button';
                        todayBtn.className = 'reve-fp-btn reve-fp-btn-today';
                        todayBtn.textContent = 'Hôm nay';
                        todayBtn.addEventListener('click', function (e) {
                            e.preventDefault();
                            e.stopPropagation();
                            const now = new Date();
                            const vnFormatter = new Intl.DateTimeFormat('en-US', {
                                timeZone: 'Asia/Ho_Chi_Minh',
                                year: 'numeric',
                                month: 'numeric',
                                day: 'numeric'
                            });
                            const parts = vnFormatter.formatToParts(now);
                            const pMap = {};
                            parts.forEach(p => pMap[p.type] = p.value);
                            const todayVN = new Date(parseInt(pMap.year, 10), parseInt(pMap.month, 10) - 1, parseInt(pMap.day, 10));
                            instance.setDate(todayVN, true);
                            instance.close();
                        });

                        const clearBtn = document.createElement('button');
                        clearBtn.type = 'button';
                        clearBtn.className = 'reve-fp-btn reve-fp-btn-clear';
                        clearBtn.textContent = 'Xóa ngày';
                        clearBtn.addEventListener('click', function (e) {
                            e.preventDefault();
                            e.stopPropagation();
                            instance.clear();
                            instance.close();
                        });

                        footer.appendChild(todayBtn);
                        footer.appendChild(clearBtn);
                        instance.calendarContainer.appendChild(footer);
                    }

                    if (typeof options.onReady === 'function') {
                        options.onReady(selectedDates, dateStr, instance);
                    }
                },
                onMonthChange: function (selectedDates, dateStr, instance) {
                    if (instance._reveMonthSelect) {
                        instance._reveMonthSelect.value = instance.currentMonth;
                    }
                    if (typeof options.onMonthChange === 'function') {
                        options.onMonthChange(selectedDates, dateStr, instance);
                    }
                },
                onYearChange: function (selectedDates, dateStr, instance) {
                    if (instance._reveYearSelect) {
                        instance._reveYearSelect.value = instance.currentYear;
                    }
                    if (typeof options.onYearChange === 'function') {
                        options.onYearChange(selectedDates, dateStr, instance);
                    }
                },
                onChange: function (selectedDates, dateStr, instance) {
                    if (typeof options.onChange === 'function') {
                        options.onChange(selectedDates, dateStr, instance);
                    }
                }
            };

            const mergedConfig = Object.assign({}, defaultOptions, options);
            return flatpickrLib(inputEl, mergedConfig);
        }
    };

    // Khởi tạo Flatpickr tiếng Việt và các sự kiện nhập ngày
    function initOrderDatePickers() {
        const fromEl = document.getElementById('filterOrdersFromDate');
        const toEl = document.getElementById('filterOrdersToDate');
        if (!fromEl || !toEl) return;

        const onPickerChange = () => {
            if (validateDateRange()) {
                state.ordersCurrentPage = 1;
                loadOrders();
            }
        };

        state.flatpickrFrom = ReveAdminDatePicker.create(fromEl, { onChange: onPickerChange });
        state.flatpickrTo = ReveAdminDatePicker.create(toEl, { onChange: onPickerChange });

        const handleManualDateBlur = (e) => {
            const input = e.target;
            const val = input.value.trim();
            if (val) {
                const parsed = parseAndValidateDateVN(val);
                if (!parsed) {
                    showToast(`Ngày nhập không hợp lệ ("${val}"). Vui lòng nhập đúng định dạng dd/mm/yyyy.`, 'warning');
                    if (input === fromEl && state.flatpickrFrom) state.flatpickrFrom.clear();
                    else if (input === toEl && state.flatpickrTo) state.flatpickrTo.clear();
                    else input.value = '';
                    state.ordersCurrentPage = 1;
                    loadOrders();
                    return;
                }
                input.value = parsed.formatted;
                const inst = input === fromEl ? state.flatpickrFrom : state.flatpickrTo;
                if (inst) {
                    const d = new Date(parsed.year, parsed.month - 1, parsed.day);
                    inst.setDate(d, false);
                }
            }
            if (validateDateRange()) {
                state.ordersCurrentPage = 1;
                loadOrders();
            }
        };

        fromEl.addEventListener('blur', handleManualDateBlur);
        toEl.addEventListener('blur', handleManualDateBlur);
        fromEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                fromEl.blur();
            }
        });
        toEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                toEl.blur();
            }
        });
    }

    // Cập nhật vị trí sticky tiêu đề bảng động theo chiều cao thanh lọc
    function updateOrdersStickyOffsets() {
        const header = document.querySelector('.admin-header');
        const controls = document.querySelector('.orders-sticky-controls');
        if (header && controls) {
            const headerHeight = header.offsetHeight || 54;
            const controlsHeight = controls.offsetHeight || 88;
            const totalTop = headerHeight + controlsHeight;
            document.documentElement.style.setProperty('--orders-table-head-top', totalTop + 'px');
        }
    }

    // Lắng nghe các sự kiện chung
    function initGlobalEventHandlers() {
        // Sự kiện trên Dashboard
        document.getElementById('dashboardDateFilter')?.addEventListener('change', (e) => {
            const customBox = document.getElementById('dashboardCustomDates');
            if (customBox) customBox.style.display = e.target.value === 'custom' ? 'flex' : 'none';
            if (e.target.value !== 'custom') loadDashboard();
        });
        document.getElementById('dashboardChannelFilter')?.addEventListener('change', loadDashboard);
        document.getElementById('btnApplyDashboardCustomDate')?.addEventListener('click', loadDashboard);
        document.getElementById('btnRefreshDashboard')?.addEventListener('click', () => {
            loadDashboard();
            showToast('Đã làm mới dữ liệu tổng quan.', 'info');
        });

        // Sự kiện quản lý đơn hàng (FE-05A & FE-05A.3)
        initOrderDatePickers();

        document.getElementById('searchOrdersInput')?.addEventListener('input', debounce(() => {
            state.ordersCurrentPage = 1;
            loadOrders();
        }, 300));

        document.getElementById('filterOrdersPayment')?.addEventListener('change', () => {
            state.ordersCurrentPage = 1;
            loadOrders();
        });

        document.getElementById('filterOrdersPaymentStatus')?.addEventListener('change', () => {
            state.ordersCurrentPage = 1;
            loadOrders();
        });

        document.getElementById('ordersPageSizeSelect')?.addEventListener('change', function () {
            state.ordersPageSize = parseInt(this.value, 10) || 20;
            state.ordersCurrentPage = 1;
            loadOrders();
        });

        document.getElementById('btnResetOrderFilters')?.addEventListener('click', () => {
            const search = document.getElementById('searchOrdersInput');
            const fromDate = document.getElementById('filterOrdersFromDate');
            const toDate = document.getElementById('filterOrdersToDate');
            const payment = document.getElementById('filterOrdersPayment');
            const payStatus = document.getElementById('filterOrdersPaymentStatus');

            if (search) search.value = '';
            if (state.flatpickrFrom) state.flatpickrFrom.clear();
            else if (fromDate) fromDate.value = '';
            if (state.flatpickrTo) state.flatpickrTo.clear();
            else if (toDate) toDate.value = '';
            if (payment) payment.value = 'all';
            if (payStatus) payStatus.value = 'all';

            document.querySelectorAll('#orderStatusTabsNav .status-tab-btn').forEach(b => {
                if (b.getAttribute('data-status') === 'all') b.classList.add('active');
                else b.classList.remove('active');
            });

            state.ordersCurrentPage = 1;
            loadOrders();
            showToast('Đã đặt lại tất cả bộ lọc đơn hàng.', 'info');
        });

        document.getElementById('orderStatusTabsNav')?.addEventListener('click', function (e) {
            if (e.target.classList.contains('status-tab-btn')) {
                document.querySelectorAll('#orderStatusTabsNav .status-tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                state.ordersCurrentPage = 1;
                loadOrders();
            }
        });

        // Xuất Excel .xlsx thực thụ bằng ExcelJS (FE-05A.3 & FE-05A.4)
        document.getElementById('btnExportOrdersExcel')?.addEventListener('click', async () => {
            const orders = state.lastFilteredOrders || [];
            if (!orders || orders.length === 0) {
                showToast('Không có đơn hàng nào phù hợp với bộ lọc hiện tại để xuất Excel.', 'warning');
                return;
            }

            const search = document.getElementById('searchOrdersInput')?.value || '';
            const fromDate = document.getElementById('filterOrdersFromDate')?.value || '';
            const toDate = document.getElementById('filterOrdersToDate')?.value || '';
            const paymentMethod = document.getElementById('filterOrdersPayment')?.value || 'all';
            const paymentStatus = document.getElementById('filterOrdersPaymentStatus')?.value || 'all';
            const activeTabBtn = document.querySelector('#orderStatusTabsNav .status-tab-btn.active');
            const status = activeTabBtn ? activeTabBtn.getAttribute('data-status') : 'all';

            let dateRangeStr = 'Toàn thời gian';
            if (fromDate && toDate) dateRangeStr = `Từ ${fromDate} đến ${toDate}`;
            else if (fromDate) dateRangeStr = `Từ ngày ${fromDate}`;
            else if (toDate) dateRangeStr = `Đến ngày ${toDate}`;

            const filterInfo = {
                search: search.trim(),
                fromDate,
                toDate,
                dateRange: dateRangeStr,
                marketId: state.currentMarket || 'all',
                branchCode: state.currentBranch || 'all',
                paymentMethod: paymentMethod === 'all' ? 'Tất cả phương thức' : paymentMethod,
                paymentStatus: paymentStatus === 'all' ? 'Tất cả trạng thái thanh toán' : paymentStatus,
                status: status === 'all' ? 'Tất cả trạng thái' : status
            };

            try {
                showToast('Đang khởi tạo và xuất file Excel...', 'info');
                const result = await ReveAdminAPI.exportOrdersToExcel(orders, filterInfo);
                showToast(`Đã xuất ${orders.length} đơn hàng sang file ${result.fileName} thành công!`, 'success');
            } catch (err) {
                console.error('Lỗi xuất Excel:', err);
                showToast('Lỗi xuất Excel: ' + err.message, 'error');
            }
        });

        // Giữ nút CSV nếu có
        document.getElementById('btnExportOrdersCSV')?.addEventListener('click', () => {
            ReveAdminAPI.exportReportToCSV('orders', state.lastFilteredOrders || null);
            showToast('Đã xuất danh sách đơn hàng sang file CSV thành công!', 'success');
        });

        // Cập nhật sticky offset khi thay đổi kích thước cửa sổ
        window.addEventListener('resize', debounce(updateOrdersStickyOffsets, 100));
        window.addEventListener('resize', debounce(updateProductsStickyOffsets, 100));

        // Sự kiện quản lý module sản phẩm (FE-05B & FE-05B.1: 3 Tab Ngang, Lọc, Xuất Excel & Live Margin)
        document.querySelectorAll('.prod-nav-tab').forEach(tabBtn => {
            tabBtn.addEventListener('click', function () {
                const tab = this.getAttribute('data-product-tab');
                switchProductTab(tab);
            });
        });

        // Nút hành động chính trên thanh Sticky Header (Thêm Món / Thêm Danh Mục / Thêm Topping)
        document.getElementById('btnPrimaryProductAction')?.addEventListener('click', () => {
            if (state.productActiveTab === 'categories') {
                openAddCategoryModal();
            } else if (state.productActiveTab === 'toppings') {
                openAddToppingModal();
            } else {
                openAddProductModal();
            }
        });

        document.getElementById('searchProductsInput')?.addEventListener('input', debounce(() => {
            state.productsCurrentPage = 1;
            loadProducts();
        }, 300));
        document.getElementById('filterProductCategory')?.addEventListener('change', () => {
            state.productsCurrentPage = 1;
            loadProducts();
        });
        document.getElementById('filterProductStatus')?.addEventListener('change', () => {
            state.productsCurrentPage = 1;
            loadProducts();
        });
        document.getElementById('sortProductsSelect')?.addEventListener('change', () => {
            state.productsCurrentPage = 1;
            loadProducts();
        });
        document.getElementById('productsPageSizeSelect')?.addEventListener('change', function () {
            state.productsPageSize = Number(this.value) || 20;
            state.productsCurrentPage = 1;
            renderProductsTable(state.lastFilteredProducts);
        });
        document.getElementById('btnResetProductFilters')?.addEventListener('click', resetProductFilters);
        document.getElementById('btnExportProductsExcel')?.addEventListener('click', exportProductsExcel);
        document.getElementById('btnOpenAddProductModal')?.addEventListener('click', openAddProductModal);
        document.getElementById('formProduct')?.addEventListener('submit', handleSaveProduct);
        // Hàm lấy size mặc định hiện đang được chọn
        function getDefaultSelectedSize() {
            const checkedRadio = document.querySelector('input[name="defaultProductSize"]:checked');
            return checkedRadio ? checkedRadio.value : 'M';
        }

        // Khi thay đổi giá bán hoặc giá vốn gốc -> đồng bộ với size mặc định
        document.getElementById('prodFormPrice')?.addEventListener('input', function () {
            const defSz = getDefaultSelectedSize();
            const szInput = document.getElementById(`sizePrice_${defSz}`);
            if (szInput) szInput.value = this.value;
            calculateProductFormMargins();
        });
        document.getElementById('prodFormCostPrice')?.addEventListener('input', function () {
            const defSz = getDefaultSelectedSize();
            const szCostInput = document.getElementById(`sizeCost_${defSz}`);
            if (szCostInput) szCostInput.value = this.value;
            calculateProductFormMargins();
        });

        // Khi người dùng sửa trực tiếp ô giá của từng size
        ['S', 'M', 'L'].forEach(sz => {
            document.getElementById(`sizePrice_${sz}`)?.addEventListener('input', function () {
                if (getDefaultSelectedSize() === sz) {
                    const prodPrice = document.getElementById('prodFormPrice');
                    if (prodPrice) prodPrice.value = this.value;
                }
                calculateProductFormMargins();
            });
            document.getElementById(`sizeCost_${sz}`)?.addEventListener('input', function () {
                if (getDefaultSelectedSize() === sz) {
                    const prodCost = document.getElementById('prodFormCostPrice');
                    if (prodCost) prodCost.value = this.value;
                }
                calculateProductFormMargins();
            });
        });

        // Bắt sự kiện chọn Radio Size mặc định (FE-05B.2: Không bắt buộc size M)
        document.querySelectorAll('input[name="defaultProductSize"]').forEach(radio => {
            radio.addEventListener('change', function () {
                if (this.checked) {
                    const chosenSz = this.value;
                    const activeCb = document.getElementById(`sizeActive_${chosenSz}`);
                    if (activeCb) activeCb.checked = true;

                    const szPrice = document.getElementById(`sizePrice_${chosenSz}`)?.value;
                    const szCost = document.getElementById(`sizeCost_${chosenSz}`)?.value;
                    if (szPrice) {
                        const prodPrice = document.getElementById('prodFormPrice');
                        if (prodPrice) prodPrice.value = szPrice;
                    }
                    if (szCost) {
                        const prodCost = document.getElementById('prodFormCostPrice');
                        if (prodCost) prodCost.value = szCost;
                    }
                    calculateProductFormMargins();
                }
            });
        });

        // Bắt sự kiện checkbox kích hoạt size: Ngăn chặn bỏ kích hoạt size đang làm mặc định
        document.querySelectorAll('.size-active-toggle').forEach(cb => {
            cb.addEventListener('change', function () {
                const sz = this.getAttribute('data-size');
                if (!this.checked && getDefaultSelectedSize() === sz) {
                    showToast(`Size ${sz} đang được chọn làm size mặc định. Vui lòng chọn size khác làm mặc định trước khi bỏ kích hoạt.`, 'warning');
                    this.checked = true;
                    return;
                }
                calculateProductFormMargins();
            });
        });
        document.getElementById('prodFormHasSugar')?.addEventListener('change', function () {
            document.querySelectorAll('.sugar-opt-cb').forEach(cb => {
                cb.disabled = !this.checked;
                if (!this.checked) cb.checked = false;
                else cb.checked = true;
            });
        });
        document.getElementById('prodFormHasIce')?.addEventListener('change', function () {
            document.querySelectorAll('.ice-opt-cb').forEach(cb => {
                cb.disabled = !this.checked;
                if (!this.checked) cb.checked = false;
                else cb.checked = true;
            });
        });
        // Khởi tạo bộ quản lý hình ảnh dùng chung cho Sản phẩm & Topping (FE-05B.5)
        initSharedImagePickers();
        document.getElementById('prodFormCategory')?.addEventListener('change', function () {
            const isDrink = this.value === 'ca-phe' || this.value === 'tra';
            const drinkContainer = document.getElementById('prodDrinkOptionsContainer');
            const nonDrinkNotice = document.getElementById('prodNonDrinkNotice');
            if (drinkContainer) drinkContainer.style.display = isDrink ? 'block' : 'none';
            if (nonDrinkNotice) nonDrinkNotice.style.display = isDrink ? 'none' : 'flex';

            // Cập nhật quy cách đóng gói và đơn vị hàng hóa
            const unit = getProductUnit(this.value);
            const specInput = document.getElementById('prodFormSpecification');
            const unitInput = document.getElementById('prodFormUnit');
            if (unitInput && !unitInput.value) unitInput.value = unit;
            if (specInput && !specInput.value) {
                specInput.value = (this.value === 'bot-matcha' ? '100g' : (this.value === 'ca-phe-dong-goi' ? '250g' : (this.value === 'phu-kien-reve' ? '500ml' : '1 cái')));
            }

            // Cập nhật trường tồn kho chỉ đọc với đơn vị phù hợp
            const isEditMode = Boolean(document.getElementById('prodFormId')?.value);
            const stockQty = Number(document.getElementById('prodFormStock')?.value) || 0;
            const customUnit = unitInput?.value?.trim() || unit;
            updateProductStockReadonlyDisplay(stockQty, this.value, customUnit, !isEditMode);
        });
        ['S', 'M', 'L'].forEach(sz => {
            document.getElementById(`sizePrice_${sz}`)?.addEventListener('input', calculateProductFormMargins);
            document.getElementById(`sizeCost_${sz}`)?.addEventListener('input', calculateProductFormMargins);
            document.getElementById(`sizeActive_${sz}`)?.addEventListener('change', calculateProductFormMargins);
        });
        document.getElementById('btnSelectAllToppings')?.addEventListener('click', () => {
            document.querySelectorAll('input[name="prodToppingItem"]').forEach(cb => cb.checked = true);
        });
        document.getElementById('btnDeselectAllToppings')?.addEventListener('click', () => {
            document.querySelectorAll('input[name="prodToppingItem"]').forEach(cb => cb.checked = false);
        });

        // Sự kiện quản lý Danh mục (Tab 2)
        document.getElementById('searchCategoryInput')?.addEventListener('input', debounce(loadCategories, 300));
        document.getElementById('filterCategoryStatus')?.addEventListener('change', loadCategories);
        document.getElementById('btnResetCategoryFilters')?.addEventListener('click', resetCategoryFilters);
        document.getElementById('btnOpenAddCategoryModal')?.addEventListener('click', openAddCategoryModal);
        document.getElementById('formCategory')?.addEventListener('submit', handleSaveCategory);

        // Sự kiện quản lý Topping (Tab 3)
        document.getElementById('searchToppingInput')?.addEventListener('input', debounce(loadToppings, 300));
        document.getElementById('filterToppingStatus')?.addEventListener('change', loadToppings);
        document.getElementById('btnResetToppingFilters')?.addEventListener('click', resetToppingFilters);
        document.getElementById('btnOpenAddToppingModal')?.addEventListener('click', openAddToppingModal);
        document.getElementById('formTopping')?.addEventListener('submit', handleSaveTopping);
        document.getElementById('toppingFormPrice')?.addEventListener('input', calculateToppingFormMargins);
        document.getElementById('toppingFormCost')?.addEventListener('input', calculateToppingFormMargins);

        // Sự kiện quản lý khách hàng (FE-05D)
        document.getElementById('custSearchInput')?.addEventListener('input', debounce((e) => {
            ReveAdminApp.onCustomerSearchInput(e.target.value);
        }, 300));
        document.getElementById('custStatusFilter')?.addEventListener('change', () => {
            ReveAdminApp.onCustomerFilterChange();
        });
        document.getElementById('custBehaviorFilter')?.addEventListener('change', () => {
            ReveAdminApp.onCustomerFilterChange();
        });
        document.getElementById('custSortFilter')?.addEventListener('change', () => {
            ReveAdminApp.onCustomerFilterChange();
        });
        document.getElementById('custKpiPeriodSelect')?.addEventListener('change', (e) => {
            ReveAdminApp.onCustomerPeriodChange(e.target.value);
        });

        // Sự kiện Khuyến mãi, Flash Sale & Điểm thưởng (FE-05E)
        document.getElementById('btnPrimaryPromoAction')?.addEventListener('click', onPrimaryPromoActionClick);
        document.querySelectorAll('.promo-nav-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget.getAttribute('data-promo-tab');
                if (target) switchPromotionTab(target);
            });
        });

        // Tab 1: Vouchers
        document.getElementById('promoSearchInput')?.addEventListener('input', debounce((e) => {
            onPromoSearchInput(e.target.value);
        }, 300));
        document.getElementById('promoTypeFilter')?.addEventListener('change', onPromoFilterChange);
        document.getElementById('promoStatusFilter')?.addEventListener('change', onPromoFilterChange);
        document.getElementById('promoScopeFilter')?.addEventListener('change', onPromoFilterChange);
        document.getElementById('promoSortFilter')?.addEventListener('change', onPromoFilterChange);
        document.getElementById('btnResetPromoFilters')?.addEventListener('click', resetPromoFilters);
        document.getElementById('promoPageSizeSelect')?.addEventListener('change', (e) => {
            changePromoPageSize(e.target.value);
        });
        document.getElementById('formPromotion')?.addEventListener('submit', handleSavePromotion);
        document.getElementById('promoType')?.addEventListener('change', onPromoTypeChange);

        // Tab 2: Flash Sales
        document.getElementById('fsSearchInput')?.addEventListener('input', debounce((e) => {
            onFlashSaleSearchInput(e.target.value);
        }, 300));
        document.getElementById('fsStatusFilter')?.addEventListener('change', onFlashSaleFilterChange);
        document.getElementById('btnResetFsFilters')?.addEventListener('click', resetFlashSaleFilters);
        document.getElementById('fsProductSelect')?.addEventListener('change', (e) => {
            onFlashSaleProductChange(e.target.value);
        });
        document.getElementById('fsSalePrice')?.addEventListener('input', debounce(calcFlashSaleFromPrice, 150));
        document.getElementById('fsDiscountPercent')?.addEventListener('input', debounce(calcFlashSaleFromPercent, 150));
        document.getElementById('fsStartTime')?.addEventListener('change', checkConflictWarning);
        document.getElementById('fsEndTime')?.addEventListener('change', checkConflictWarning);
        document.getElementById('formFlashSale')?.addEventListener('submit', handleSaveFlashSale);

        // Tab 3: Loyalty & Rewards
        document.getElementById('btnSaveLoyaltyConfig')?.addEventListener('click', saveAdminLoyaltyConfig);
        document.getElementById('btnOpenAddGiftModal')?.addEventListener('click', openAddGiftModal);
        document.getElementById('giftProductLinkSelect')?.addEventListener('change', (e) => {
            onGiftProductLinkChange(e.target.value);
        });
        document.getElementById('formLoyaltyGift')?.addEventListener('submit', handleSaveLoyaltyGift);
        document.getElementById('loyaltyTxnSearchInput')?.addEventListener('input', debounce((e) => {
            onLoyaltyTxnSearchInput(e.target.value);
        }, 300));
        document.getElementById('loyaltyTxnTypeFilter')?.addEventListener('change', onLoyaltyTxnFilterChange);
        document.getElementById('loyaltyTxnPageSizeSelect')?.addEventListener('change', (e) => {
            changeLoyaltyTxnPageSize(e.target.value);
        });

        // Nút xuất Excel hợp nhất
        document.getElementById('btnExportPromotionsExcel')?.addEventListener('click', exportPromotionsExcel);

        // Sự kiện kho hàng 7 tabs (FE-05F)
        document.getElementById('btnPrimaryInvAction')?.addEventListener('click', onPrimaryInvActionClick);
        document.getElementById('btnExportInventoryExcel')?.addEventListener('click', exportInventoryExcel);
        document.querySelectorAll('.inv-nav-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget.getAttribute('data-inv-tab');
                if (target) switchInventoryTab(target);
            });
        });
        document.getElementById('formStockAdjust')?.addEventListener('submit', handleStockAdjustment);
        document.getElementById('formTransfer')?.addEventListener('submit', submitStockTransfer);

        // Sự kiện báo cáo (FE-05G)
        document.getElementById('reportsPeriodSelect')?.addEventListener('change', (e) => {
            const customBox = document.getElementById('reportsCustomDates');
            if (customBox) customBox.style.display = e.target.value === 'custom' ? 'flex' : 'none';
            if (e.target.value !== 'custom') loadReports();
        });
        document.getElementById('reportsChannelSelect')?.addEventListener('change', loadReports);
        document.getElementById('reportsFulfillmentSelect')?.addEventListener('change', loadReports);
        document.getElementById('reportsCategorySelect')?.addEventListener('change', loadReports);

        // Sự kiện quản lý Combo (FE-05C)
        document.getElementById('comboSearchInput')?.addEventListener('input', debounce(() => {
            state.combosCurrentPage = 1;
            loadCombosView();
        }, 300));
        document.getElementById('comboGroupFilter')?.addEventListener('change', () => {
            state.combosCurrentPage = 1;
            loadCombosView();
        });
        document.getElementById('comboStatusFilter')?.addEventListener('change', () => {
            state.combosCurrentPage = 1;
            loadCombosView();
        });
        document.getElementById('comboSortFilter')?.addEventListener('change', () => {
            state.combosCurrentPage = 1;
            loadCombosView();
        });

        // Sự kiện cài đặt
        document.getElementById('formStoreSettings')?.addEventListener('submit', handleSaveStoreSettings);
        document.getElementById('formAdminUser')?.addEventListener('submit', handleSaveAdminUser);

        // Nút xử lý đơn trong modal chi tiết
        document.getElementById('btnOrderNextStatusAction')?.addEventListener('click', handleOrderNextStatus);
        document.getElementById('btnOrderCancelAction')?.addEventListener('click', handleOrderCancel);
        document.getElementById('btnOrderPrintInvoice')?.addEventListener('click', handleOrderPrintInvoice);

        // Nút xác nhận xóa chung (chờ xử lý bất đồng bộ hoàn tất trước khi đóng modal)
        document.getElementById('btnExecuteDeleteConfirm')?.addEventListener('click', async () => {
            if (typeof state.pendingDeleteAction === 'function') {
                const btn = document.getElementById('btnExecuteDeleteConfirm');
                if (btn) btn.disabled = true;
                try {
                    const action = state.pendingDeleteAction;
                    state.pendingDeleteAction = null;
                    state.pendingDeleteContext = null;
                    await action();
                } finally {
                    if (btn) btn.disabled = false;
                    closeModal('modalConfirmDelete');
                }
            }
        });
    }

    // ========================================================
    // 1. QUẢN LÝ DASHBOARD (TỔNG QUAN)
    // ========================================================
    function getCurrentScopeLabel() {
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

    let _dashGranularity = null;
    let _dashProdTab = 'best';
    let _lastDashboardData = null;

    function setDashboardGranularity(gran) {
        _dashGranularity = gran;
        ['day', 'week', 'month'].forEach(g => {
            const btn = document.getElementById(`dashGranBtn-${g}`);
            if (btn) {
                btn.style.backgroundColor = (g === gran) ? '#8C292E' : '';
                btn.style.color = (g === gran) ? '#FFFFFF' : '';
            }
        });
        loadDashboard();
    }

    function switchDashProdTab(tabKey) {
        _dashProdTab = tabKey || 'best';
        ['best', 'profit', 'low'].forEach(k => {
            const btn = document.getElementById(`dashProdTab-${k}`);
            if (btn) {
                btn.classList.toggle('active', k === _dashProdTab);
                btn.style.backgroundColor = (k === _dashProdTab) ? '#8C292E' : '';
                btn.style.color = (k === _dashProdTab) ? '#FFFFFF' : '';
            }
        });
        renderDashboardFeaturedProducts();
    }

    function renderDashboardFeaturedProducts() {
        const container = document.getElementById('dashFeaturedProductsList');
        if (!container || !_lastDashboardData) return;
        const fp = _lastDashboardData.featuredProducts || {};
        let list = fp.bestSellers || [];
        let emptyMsg = 'Không có dữ liệu sản phẩm.';
        if (_dashProdTab === 'profit') list = fp.topProfit || [];
        if (_dashProdTab === 'low') list = fp.lowMargin || [];

        if (!list.length) {
            container.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--color-text-muted);">${emptyMsg}</div>`;
            return;
        }
        container.innerHTML = `
            <table class="admin-table" style="font-size: 12.5px;">
                <thead>
                    <tr>
                        <th>Sản Phẩm</th>
                        <th style="text-align: right;">SL Bán</th>
                        <th style="text-align: right;">Doanh Thu</th>
                        <th style="text-align: right;">LN Gộp</th>
                        <th style="text-align: center;">Biên LN</th>
                    </tr>
                </thead>
                <tbody>
                    ${list.map(p => {
                        const badgeCls = p.margin_pct >= 72 ? 'badge-completed' : (p.margin_pct >= 60 ? 'badge-confirmed' : 'badge-pending');
                        return `
                            <tr>
                                <td><strong>${escapeHtml(p.name)}</strong><div style="font-size: 11px; color: var(--color-text-muted);">${escapeHtml(p.category)}</div></td>
                                <td style="text-align: right; font-weight: 600;">${formatNumberVi(p.qty)}</td>
                                <td style="text-align: right;">${formatCurrency(p.revenue)}</td>
                                <td style="text-align: right; color: #2E7D32; font-weight: 600;">${formatCurrency(p.gross_profit || 0)}</td>
                                <td style="text-align: center;"><span class="badge-status ${badgeCls}">${formatPercentageVi(p.margin_pct)}</span></td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    }

    async function loadDashboard() {
        try {
            const dateRange = document.getElementById('dashboardDateFilter')?.value || 'month';
            const channel = document.getElementById('dashboardChannelFilter')?.value || 'ALL';
            const fromDate = document.getElementById('dashboardFromDate')?.value || '2026-11-01';
            const toDate = document.getElementById('dashboardToDate')?.value || '2026-11-30';
            const scope = {
                marketId: state.currentMarket || 'all',
                branchCode: state.currentBranch || 'all',
                channel,
                fromDate,
                toDate,
                granularity: _dashGranularity || undefined
            };
            const statsData = await ReveAdminAPI.getDashboardStats(dateRange, scope);
            _lastDashboardData = statsData;

            const { summary, charts, branchSummary, channelSummary, alerts } = statsData;
            const scopeLabel = getCurrentScopeLabel();
            setElText('dashboardScopeBadge', scopeLabel);

            // Không gian làm việc thích ứng theo vai trò (FE-ROLE-01)
            const roleStrip = document.getElementById('dashboardRoleQuickStrip');
            const activeGrant = state.accessCtx?.active;
            if (roleStrip) {
                if (activeGrant && (activeGrant.type === 'BRANCH' || activeGrant.type === 'MARKET')) {
                    const isBr = activeGrant.type === 'BRANCH';
                    const titleText = isBr
                        ? `Không Gian Quản Lý Chi Nhánh: ${scopeLabel}`
                        : `Không Gian Quản Lý Thị Trường: ${activeGrant.market}`;
                    const links = [
                        { label: 'Đơn hàng', icon: 'fa-receipt', view: 'orders' },
                        { label: 'Quản lý kho', icon: 'fa-boxes-stacked', view: 'inventory' },
                        { label: 'Nhân sự & Ca', icon: 'fa-users', view: 'employees' },
                        { label: 'Chi phí vận hành', icon: 'fa-scale-balanced', view: 'costs' },
                        { label: 'Báo cáo chi tiết', icon: 'fa-chart-bar', view: 'reports' }
                    ].filter(l => !window.ReveAdminAccess || window.ReveAdminAccess.canRoute(state.accessCtx, l.view));
                    roleStrip.style.display = 'block';
                    roleStrip.innerHTML = `
                        <div class="dashboard-card" style="padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; border-left: 4px solid #8C292E;">
                            <div>
                                <div style="font-size: 14px; font-weight: 700; color: #8C292E;">${escapeHtml(titleText)}</div>
                                <div style="font-size: 12px; color: #5C4B45;">Dữ liệu tự động giới hạn theo phạm vi phân quyền của vai trò đang dùng.</div>
                            </div>
                            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                                ${links.map(l => `<button type="button" class="btn-secondary" onclick="ReveAdminApp.switchTab('${l.view}')" style="padding: 5px 10px; font-size: 12px;"><i class="fa-solid ${l.icon}" style="margin-right: 4px;"></i>${l.label}</button>`).join('')}
                            </div>
                        </div>
                    `;
                } else {
                    roleStrip.style.display = 'none';
                }
            }

            const customNoteEl = document.getElementById('dashboardCustomNote');
            if (customNoteEl) {
                if (statsData.customNote) {
                    customNoteEl.textContent = statsData.customNote;
                    customNoteEl.style.display = 'block';
                } else {
                    customNoteEl.style.display = 'none';
                }
            }

            // Highlight granularity button
            ['day', 'week', 'month'].forEach(g => {
                const btn = document.getElementById(`dashGranBtn-${g}`);
                if (btn) {
                    const isAct = (statsData.granularity === g);
                    btn.style.backgroundColor = isAct ? '#8C292E' : '';
                    btn.style.color = isAct ? '#FFFFFF' : '';
                }
            });

            // 4 KPI chính
            setElText('kpiTotalRevenue', formatCurrency(summary.totalRevenue));
            const trendEl = document.getElementById('kpiRevenueTrend');
            if (trendEl) {
                if (summary.momGrowthPct !== null && summary.momGrowthPct !== undefined) {
                    const sign = summary.momGrowthPct >= 0 ? '+' : '';
                    trendEl.innerHTML = `<i class="fa-solid fa-arrow-trend-${summary.momGrowthPct >= 0 ? 'up' : 'down'}"></i> ${sign}${formatPercentageVi(summary.momGrowthPct)} so với tháng trước`;
                    trendEl.className = `stat-badge-trend ${summary.momGrowthPct >= 0 ? 'trend-up' : 'trend-down'}`;
                } else {
                    trendEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${escapeHtml(statsData.periodLabel || 'Thực nhận')}`;
                    trendEl.className = 'stat-badge-trend trend-up';
                }
            }
            setElText('kpiRevenueSubNote', 'Chưa gồm thuế giá trị gia tăng');

            setElText('kpiTotalOrders', formatNumberVi(summary.activeOrders));
            setElText('kpiCancelledInfo', `${formatNumberVi(summary.cancelledOrdersCount)} đơn hủy (${formatPercentageVi(summary.cancelRatePct)})`);

            setElText('kpiGrossProfit', formatCurrency(summary.grossProfit));
            setElText('kpiProfitMargin', `Biên lợi nhuận ${formatPercentageVi(summary.profitMargin)}`);
            setElText('kpiOpexSubNote', `Giá vốn: ${formatCurrency(summary.estimatedCOGS)}`);

            if (summary.profitAfterOpex !== null && summary.profitAfterOpex !== undefined) {
                setElText('kpiOperatingProfit', formatCurrency(summary.profitAfterOpex));
                setElText('kpiOperatingMargin', `Biên lợi nhuận ${formatPercentageVi(summary.operatingMargin)}`);
                setElText('kpiOperatingSubNote', `Sau chi phí: ${formatCurrency(summary.totalOpex)}`);
            } else {
                setElText('kpiOperatingProfit', 'Không phân bổ');
                setElText('kpiOperatingMargin', 'Theo kỳ tháng');
                setElText('kpiOperatingSubNote', channel !== 'ALL' ? 'Không tách theo kênh' : 'Kỳ ngắn không tính chi phí');
            }

            // 4 KPI phụ (không trùng Doanh thu tháng)
            setElText('kpiTodayRevenue', formatCurrency(summary.todayRevenue));
            setElText('kpiDiscountRefund', formatCurrency((summary.totalDiscount || 0) + (summary.refundedAmount || 0)));
            setElText('kpiAOV', formatCurrency(summary.aov));
            setElText('kpiTotalCustomers', formatNumberVi(summary.totalCustomers));

            // Đồng bộ danh sách đơn cần xử lý (chỉ đơn chưa hoàn tất và chưa hủy)
            const allRecentOrders = await ReveAdminAPI.getOrders({ status: 'all' });
            const activeOrdersToProcess = allRecentOrders.filter(o => {
                const st = String(o.status || '');
                return st !== 'Hoàn tất' && st !== 'COMPLETED' && st !== 'Đã hủy' && st !== 'CANCELLED';
            }).sort((a, b) => {
                const pa = (a.status === 'Chờ xác nhận' || a.status === 'PENDING') ? 0 : 1;
                const pb = (b.status === 'Chờ xác nhận' || b.status === 'PENDING') ? 0 : 1;
                if (pa !== pb) return pa - pb;
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });
            const livePendingOnly = activeOrdersToProcess.filter(o => o.status === 'Chờ xác nhận' || o.status === 'PENDING').length;

            // Badges sidebar
            const badgeStock = document.getElementById('badgeLowStock');
            if (badgeStock) badgeStock.style.display = (alerts?.lowStockCount || 0) > 0 ? 'inline-block' : 'none';
            const badgeOrders = document.getElementById('badgePendingOrders');
            if (badgeOrders) {
                badgeOrders.textContent = livePendingOnly;
                badgeOrders.style.display = livePendingOnly > 0 ? 'inline-block' : 'none';
            }

            // Cơ cấu kênh bán
            const chWrap = document.getElementById('dashboardChannelCards');
            if (chWrap && Array.isArray(channelSummary)) {
                chWrap.innerHTML = channelSummary.map(c => `
                    <div style="background: #FAF8F5; border: 1px solid var(--color-border); border-radius: 8px; padding: 10px 12px; min-width: 0;">
                        <div style="font-size: 12px; color: var(--color-text-subtle); font-weight: 600;">${escapeHtml(c.channel_name)}</div>
                        <div style="font-size: 15.5px; font-weight: 700; color: var(--color-primary); margin: 3px 0; white-space: nowrap;">${formatCurrency(c.net_revenue)}</div>
                        <div style="font-size: 11.5px; color: var(--color-text);">${formatNumberVi(c.orders)} đơn (${formatPercentageVi(c.share_pct)}) · TB ${formatCurrency(c.aov)}</div>
                    </div>
                `).join('');
            }

            // Sản phẩm nổi bật (3 danh sách tách riêng)
            switchDashProdTab(_dashProdTab);

            // Cảnh báo vận hành hiện tại (0 -> màu trung tính; giữ mũi tên cùng dòng)
            const alertsPanel = document.getElementById('dashboardAlertsPanel');
            if (alertsPanel && alerts) {
                const alertCards = [
                    { label: 'Đơn chờ xác nhận', count: livePendingOnly, val: `${formatNumberVi(livePendingOnly)} đơn`, sub: `${formatNumberVi(activeOrdersToProcess.length)} đơn cần xử lý`, icon: 'fa-receipt', activeColor: '#B45309', activeBg: '#FFF8E1', action: 'ReveAdminApp.goToPendingOrders()' },
                    { label: 'Nguyên liệu sắp hết', count: alerts.lowStockCount || 0, val: `${formatNumberVi(alerts.lowStockCount)} mặt hàng`, sub: 'Kiểm tra kho', icon: 'fa-boxes-stacked', activeColor: '#C62828', activeBg: '#FFEBEE', action: "ReveAdminApp.switchTab('inventory'); ReveAdminApp.switchInventoryTab('stock')" },
                    { label: 'Lô hàng sắp hết hạn', count: alerts.expiringBatchesCount || 0, val: `${formatNumberVi(alerts.expiringBatchesCount)} lô`, sub: 'Ưu tiên xuất', icon: 'fa-hourglass-half', activeColor: '#C2410C', activeBg: '#FFF3E0', action: "ReveAdminApp.switchTab('inventory'); ReveAdminApp.switchInventoryTab('batches')" },
                    { label: 'Khuyến mãi sắp kết thúc', count: alerts.endingPromosCount || 0, val: `${formatNumberVi(alerts.endingPromosCount)} chương trình`, sub: 'Xem khuyến mãi', icon: 'fa-tags', activeColor: '#1565C0', activeBg: '#E3F2FD', action: "ReveAdminApp.switchTab('promotions')" }
                ];
                alertsPanel.innerHTML = alertCards.map(a => {
                    const isZero = a.count === 0;
                    const bg = isZero ? '#F5F5F4' : a.activeBg;
                    const color = isZero ? '#57534E' : a.activeColor;
                    return `
                        <div onclick="${a.action}" style="cursor: pointer; background: ${bg}; border-radius: 8px; padding: 12px 14px; display: flex; flex-direction: column; justify-content: space-between; border: 1px solid rgba(0,0,0,0.06);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; gap: 6px;">
                                <span style="font-size: 12px; font-weight: 600; color: #3E2723;">${escapeHtml(a.label)}</span>
                                <i class="fa-solid ${a.icon}" style="color: ${color}; font-size: 14px;"></i>
                            </div>
                            <div style="font-size: 18px; font-weight: 700; color: ${color}; white-space: nowrap;">${escapeHtml(a.val)}</div>
                            <div style="font-size: 11.5px; color: #5C4B45; margin-top: 6px; white-space: nowrap;"><span style="text-decoration: underline;">${escapeHtml(a.sub)}</span> &rarr;</div>
                        </div>
                    `;
                }).join('');
            }

            // Đồng bộ mô tả biểu đồ xu hướng theo dữ liệu thực vẽ
            const subEl = document.getElementById('chartRevSubtitle');
            if (subEl) {
                const hasOp = (charts.timeSeries.operatingProfits || []).some(v => v !== null && v !== undefined);
                const granText = statsData.granularity === 'month' ? 'theo tháng' : (statsData.granularity === 'week' ? 'theo tuần' : 'theo ngày');
                subEl.textContent = hasOp
                    ? `Doanh thu thuần, lợi nhuận gộp và lợi nhuận sau chi phí vận hành ${granText}`
                    : `Doanh thu thuần và lợi nhuận gộp ${granText}`;
            }

            // Vẽ các biểu đồ Chart.js
            renderDashboardCharts(charts);

            // Render bảng tóm tắt hiệu suất chi nhánh + phần tổng hợp OPEX trụ sở chính
            renderDashboardBranchesTable(branchSummary || [], summary);

            // Danh sách đơn hàng cần xử lý (loại hoàn tất và đã hủy)
            renderRecentOrdersTable(activeOrdersToProcess.slice(0, 5));

        } catch (e) {
            console.error('Lỗi tải dữ liệu dashboard:', e);
            showToast('Không thể tải số liệu thống kê: ' + e.message, 'error');
        }
    }

    function renderDashboardBranchesTable(branches, summary) {
        const tbody = document.getElementById('dashboardBranchesTbody');
        const footer = document.getElementById('dashboardBranchesSummaryFooter');
        if (!tbody) return;
        if (!branches || branches.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--color-text-muted);">Không có dữ liệu chi nhánh.</td></tr>';
            if (footer) footer.style.display = 'none';
            return;
        }
        const shortMkt = (m) => {
            if (!m) return '';
            if (m.includes('Hồ Chí Minh')) return 'TP.HCM';
            return m.replace(/^Thị trường\s+/i, '');
        };
        tbody.innerHTML = branches.map(b => {
            const opVal = (b.opex > 0) ? formatCurrency(b.profit_after_opex) : '<span style="color:#888;">—</span>';
            const marginPct = (b.operating_margin_pct !== null && b.operating_margin_pct !== undefined)
                ? b.operating_margin_pct
                : b.gross_margin_pct;
            const badgeCls = marginPct >= 15 ? 'badge-completed' : (marginPct >= 5 ? 'badge-confirmed' : 'badge-pending');
            return `
                <tr>
                    <td style="white-space: nowrap;"><strong>${escapeHtml(b.branch_code)}</strong> — ${escapeHtml(b.branch_name)}</td>
                    <td style="white-space: nowrap;">${escapeHtml(shortMkt(b.market_name))}</td>
                    <td style="text-align: right;">${formatNumberVi(b.completed_orders)}</td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); white-space: nowrap;">${formatCurrency(b.net_revenue)}</td>
                    <td style="text-align: right; font-weight: 600; color: #1565C0; white-space: nowrap;">${opVal}</td>
                    <td style="text-align: center;"><span class="badge-status ${badgeCls}">${formatPercentageVi(marginPct)}</span></td>
                    <td style="text-align: right; white-space: nowrap;">${formatCurrency(b.aov)}</td>
                </tr>
            `;
        }).join('');

        if (footer && summary && summary.hqOpex > 0 && summary.profitAfterOpex !== null) {
            const branchSumOp = branches.reduce((s, b) => s + (b.profit_after_opex || 0), 0);
            footer.style.display = 'flex';
            footer.style.justifyContent = 'space-between';
            footer.style.flexWrap = 'wrap';
            footer.style.gap = '12px';
            footer.innerHTML = `
                <span>Tổng lợi nhuận sau CPVH các chi nhánh (${branches.length} CN): <strong style="color:#1565C0;">${formatCurrency(branchSumOp)}</strong></span>
                <span>Chi phí vận hành trụ sở chính: <strong style="color:#C62828;">-${formatCurrency(summary.hqOpex)}</strong></span>
                <span>Lợi nhuận sau CPVH toàn chuỗi: <strong style="color:#2E7D32;">${formatCurrency(summary.profitAfterOpex)}</strong></span>
            `;
        } else if (footer) {
            footer.style.display = 'none';
        }
    }

    function goToPendingOrders() {
        switchTab('orders');
        setTimeout(() => {
            const btn = document.querySelector('#orderStatusTabsNav .status-tab-btn[data-status="Chờ xác nhận"]');
            if (btn) btn.click();
        }, 100);
    }

    function renderDashboardCharts(charts) {
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js chưa được tải');
            return;
        }

        // 1. Biểu đồ xu hướng 3 chỉ số: Doanh thu thuần, Lợi nhuận gộp, Lợi nhuận sau CPVH
        const ctxRev = document.getElementById('chartRevenueTimeline')?.getContext('2d');
        if (ctxRev) {
            if (state.dashboardCharts.revenue) state.dashboardCharts.revenue.destroy();
            const datasets = [
                {
                    label: 'Doanh thu thuần (VNĐ)',
                    data: charts.timeSeries.revenues,
                    borderColor: '#8C292E',
                    backgroundColor: 'rgba(140, 41, 46, 0.08)',
                    borderWidth: 2.5,
                    tension: 0.3,
                    fill: true,
                    pointRadius: 3
                },
                {
                    label: 'Lợi nhuận gộp (VNĐ)',
                    data: charts.timeSeries.grossProfits || [],
                    borderColor: '#2E7D32',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.3,
                    pointRadius: 3
                }
            ];
            if ((charts.timeSeries.operatingProfits || []).some(v => v !== null && v !== undefined)) {
                datasets.push({
                    label: 'Lợi nhuận sau CPVH (VNĐ)',
                    data: charts.timeSeries.operatingProfits,
                    borderColor: '#1565C0',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [5, 3],
                    tension: 0.3,
                    pointRadius: 3
                });
            }
            state.dashboardCharts.revenue = new Chart(ctxRev, {
                type: 'line',
                data: { labels: charts.timeSeries.labels, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'top', labels: { boxWidth: 14, font: { family: 'Be Vietnam Pro', size: 11.5 } } },
                        tooltip: {
                            callbacks: {
                                label: ctx => `${ctx.dataset.label}: ${formatCurrency(ctx.raw || 0)}`
                            }
                        }
                    },
                    scales: {
                        y: {
                            type: 'linear',
                            position: 'left',
                            ticks: {
                                callback: val => val >= 1000000 ? (val / 1000000).toFixed(0) + 'tr' : (val / 1000) + 'k'
                            },
                            grid: { color: '#F0E8DF' }
                        },
                        x: { grid: { display: false } }
                    }
                }
            });
        }

        // 2. Biểu đồ tỷ trọng doanh thu theo hình thức nhận hàng
        const ctxStatus = document.getElementById('chartOrderStatus')?.getContext('2d');
        if (ctxStatus) {
            if (state.dashboardCharts.status) state.dashboardCharts.status.destroy();
            const revArr = charts.statusDistribution.revenues || charts.statusDistribution.counts || [];
            const totalRev = revArr.reduce((a, b) => a + (b || 0), 0) || 1;
            state.dashboardCharts.status = new Chart(ctxStatus, {
                type: 'doughnut',
                data: {
                    labels: charts.statusDistribution.labels,
                    datasets: [{
                        data: revArr,
                        backgroundColor: charts.statusDistribution.colors,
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
                                label: ctx => {
                                    const val = ctx.raw || 0;
                                    const pct = ((val / totalRev) * 100).toFixed(1);
                                    return `${ctx.label}: ${formatCurrency(val)} (${pct}%)`;
                                }
                            }
                        }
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
            const normStatus = ReveAdminAPI.normalizeOrderStatus(o.status);
            const statusConfig = ReveAdminAPI.STATUS_MAP[normStatus] || { label: normStatus, badgeClass: 'badge-pending' };
            const payMethod = ReveAdminAPI.normalizePaymentMethod(o.paymentMethod);
            const dObj = new Date(o.createdAt);
            const pad2 = n => String(n).padStart(2, '0');
            const timeStr = Number.isNaN(dObj.getTime()) ? '-' : `${pad2(dObj.getHours())}:${pad2(dObj.getMinutes())} ${pad2(dObj.getDate())}/${pad2(dObj.getMonth() + 1)}/${dObj.getFullYear()}`;
            return `
                <tr>
                    <td><strong>${escapeHtml(o.orderCode)}</strong></td>
                    <td>${escapeHtml(o.customerName || 'Khách vãng lai')}</td>
                    <td style="color: var(--color-text-muted); font-size: 12px;">${timeStr}</td>
                    <td><span style="font-size: 11px; padding: 2px 6px; background: var(--color-surface-subtle); border-radius: 3px;">${payMethod}</span></td>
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
    // 2. QUẢN LÝ ĐƠN HÀNG (FE-05A & FE-05A.3)
    // ========================================================
    function formatOrderDateTimeVN(value) {
        if (!value) return '-';
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return '-';
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Ho_Chi_Minh',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        }).formatToParts(d);
        const get = (t) => (parts.find(p => p.type === t) || {}).value || '00';
        return `${get('hour')}:${get('minute')} ${get('day')}/${get('month')}/${get('year')}`;
    }

    function formatOrderItemSize(item) {
        const raw = item && (item.sizeName || item.size || '');
        if (!raw) return '-';
        const cleaned = String(raw).replace(/^(?:Size|Kích\s*cỡ)\s+/i, '').trim();
        return cleaned || '-';
    }

    function cleanPerformerDisplay(name) {
        if (!name) return 'Nhân viên';
        return String(name)
            .replace(/Quản\s*Trị\s*Viên\s*\(Super\s*Admin\)/gi, 'Quản trị viên cấp cao')
            .replace(/Super\s*Admin/gi, 'Quản trị viên cấp cao')
            .trim();
    }

    function filterOrdersByHeaderScope(ordersList) {
        if (!Array.isArray(ordersList)) return [];
        const hasBranchData = ordersList.some(o => o && (o.branchCode || o.branch_code || o.branchId || o.marketId || o.marketCode || o.market_code));
        if (!hasBranchData) return ordersList;
        let scoped = ordersList;
        if (state.currentMarket && state.currentMarket !== 'all') {
            scoped = scoped.filter(o => {
                const m = o.marketId || o.marketCode || o.market_code;
                if (m) return m === state.currentMarket;
                const b = o.branchCode || o.branch_code;
                if (b) return String(b).startsWith(state.currentMarket + '-');
                return true;
            });
        }
        if (state.currentBranch && state.currentBranch !== 'all') {
            scoped = scoped.filter(o => {
                const b = o.branchCode || o.branch_code;
                if (b) return b === state.currentBranch;
                if (o.branchId) return String(o.branchId) === String(state.currentBranch);
                return true;
            });
        }
        return scoped;
    }

    async function loadOrders() {
        try {
            if (!validateDateRange()) return;
            const search = document.getElementById('searchOrdersInput')?.value || '';
            const fromDate = document.getElementById('filterOrdersFromDate')?.value || '';
            const toDate = document.getElementById('filterOrdersToDate')?.value || '';
            const paymentMethod = document.getElementById('filterOrdersPayment')?.value || 'all';
            const paymentStatus = document.getElementById('filterOrdersPaymentStatus')?.value || 'all';
            const activeTabBtn = document.querySelector('#orderStatusTabsNav .status-tab-btn.active');
            const status = activeTabBtn ? activeTabBtn.getAttribute('data-status') : 'all';

            const marketCode = (state.currentMarket && state.currentMarket !== 'all') ? state.currentMarket : undefined;
            const branchCode = (state.currentBranch && state.currentBranch !== 'all') ? state.currentBranch : undefined;
            const rawOrders = await ReveAdminAPI.getOrders({ search, fromDate, toDate, paymentMethod, paymentStatus, status, marketCode, branchCode });
            const orders = filterOrdersByHeaderScope(rawOrders);
            state.lastFilteredOrders = orders;

            // Thanh thống kê nhanh đơn hàng gọn nhẹ một hàng
            const ordStrip = document.getElementById('ordersRoleWorkspaceStrip');
            if (ordStrip) {
                const allOrd = filterOrdersByHeaderScope(await ReveAdminAPI.getOrders({ status: 'all', marketCode, branchCode }));
                const normOf = (o) => ReveAdminAPI.normalizeOrderStatus(o.status);
                const pendingN = allOrd.filter(o => normOf(o) === 'Chờ xác nhận').length;
                const processingN = allOrd.filter(o => ['Đã xác nhận', 'Đang chuẩn bị'].includes(normOf(o))).length;
                const shippingN = allOrd.filter(o => normOf(o) === 'Đang giao hàng').length;
                const doneN = allOrd.filter(o => normOf(o) === 'Hoàn tất').length;
                const awaitingPayN = allOrd.filter(o => ReveAdminAPI.normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status) === 'Chờ xác nhận thanh toán').length;
                ordStrip.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 4px 2px; font-size: 12.5px; color: var(--color-text-muted);">
                        <span>Chờ xác nhận: <strong style="color:#C2410C;">${pendingN}</strong></span>
                        <span style="color: var(--color-border);">|</span>
                        <span>Đang xử lý: <strong style="color:#1565C0;">${processingN}</strong></span>
                        <span style="color: var(--color-border);">|</span>
                        <span>Đang giao hàng: <strong style="color:#0277BD;">${shippingN}</strong></span>
                        <span style="color: var(--color-border);">|</span>
                        <span>Hoàn tất: <strong style="color:#2E7D32;">${doneN}</strong></span>
                        <span style="color: var(--color-border);">|</span>
                        <span>Chờ xác nhận thanh toán: <strong style="color:#8C292E;">${awaitingPayN}</strong></span>
                    </div>
                `;
            }

            const totalOrders = orders.length;
            const pageSize = state.ordersPageSize || 20;
            const totalPages = Math.max(1, Math.ceil(totalOrders / pageSize));

            if (state.ordersCurrentPage > totalPages) {
                state.ordersCurrentPage = totalPages;
            }
            if (state.ordersCurrentPage < 1) {
                state.ordersCurrentPage = 1;
            }

            const startIndex = (state.ordersCurrentPage - 1) * pageSize;
            const endIndex = Math.min(startIndex + pageSize, totalOrders);
            const pagedOrders = totalOrders > 0 ? orders.slice(startIndex, endIndex) : [];

            renderOrdersTable(pagedOrders);
            renderOrdersPagination(totalOrders, state.ordersCurrentPage, pageSize, totalPages, startIndex, endIndex);
            updateOrdersStickyOffsets();

            updateSidebarPendingOrdersBadge();
        updateProductModuleBadges();

        } catch (e) {
            console.error('Lỗi tải danh sách đơn hàng:', e);
            showToast('Không thể tải đơn hàng: ' + e.message, 'error');
        }
    }

    function renderOrdersPagination(totalOrders, currentPage, pageSize, totalPages, startIndex, endIndex) {
        const infoEl = document.getElementById('ordersPaginationInfo');
        const btnsEl = document.getElementById('ordersPaginationButtons');

        if (infoEl) {
            if (totalOrders === 0) {
                infoEl.textContent = 'Hiển thị 0 đơn hàng';
            } else {
                infoEl.textContent = `Hiển thị ${startIndex + 1}–${endIndex} / ${totalOrders} đơn hàng`;
            }
        }

        if (!btnsEl) return;

        if (totalOrders === 0 || totalPages <= 1) {
            btnsEl.innerHTML = '';
            return;
        }

        const isFirstDisabled = currentPage <= 1 ? 'disabled' : '';
        const isLastDisabled = currentPage >= totalPages ? 'disabled' : '';

        let html = '';
        html += `<button type="button" class="pagination-btn" title="Trang đầu" data-page="1" ${isFirstDisabled}>«</button>`;
        html += `<button type="button" class="pagination-btn" title="Trang trước" data-page="${currentPage - 1}" ${isFirstDisabled}>‹</button>`;

        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, currentPage + 2);
        if (currentPage <= 3) endPage = Math.min(5, totalPages);
        if (currentPage >= totalPages - 2) startPage = Math.max(1, totalPages - 4);

        if (startPage > 1) {
            html += `<button type="button" class="pagination-btn" data-page="1">1</button>`;
            if (startPage > 2) {
                html += `<span style="padding: 0 4px; color: var(--color-text-subtle); user-select: none;">…</span>`;
            }
        }

        for (let p = startPage; p <= endPage; p++) {
            const activeClass = p === currentPage ? 'active' : '';
            html += `<button type="button" class="pagination-btn ${activeClass}" data-page="${p}">${p}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                html += `<span style="padding: 0 4px; color: var(--color-text-subtle); user-select: none;">…</span>`;
            }
            html += `<button type="button" class="pagination-btn" data-page="${totalPages}">${totalPages}</button>`;
        }

        html += `<button type="button" class="pagination-btn" title="Trang tiếp" data-page="${currentPage + 1}" ${isLastDisabled}>›</button>`;
        html += `<button type="button" class="pagination-btn" title="Trang cuối" data-page="${totalPages}" ${isLastDisabled}>»</button>`;

        btnsEl.innerHTML = html;

        btnsEl.querySelectorAll('.pagination-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                if (this.disabled || this.classList.contains('active')) return;
                const page = parseInt(this.getAttribute('data-page'), 10);
                if (page && page >= 1 && page <= totalPages && page !== state.ordersCurrentPage) {
                    state.ordersCurrentPage = page;
                    loadOrders();
                    const tableCard = document.querySelector('#view-orders .table-card');
                    if (tableCard) {
                        const rect = tableCard.getBoundingClientRect();
                        if (rect.top < 0) {
                            window.scrollTo({ top: window.scrollY + rect.top - 120, behavior: 'smooth' });
                        }
                    }
                }
            });
        });
    }

    function renderOrdersTable(orders) {
        const tbody = document.getElementById('ordersTableBody');
        if (!tbody) return;

        if (orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><i class="fa-solid fa-receipt empty-icon"></i><p>Không tìm thấy đơn hàng nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = orders.map(o => {
            const normStatus = ReveAdminAPI.normalizeOrderStatus(o.status);
            const statusConfig = ReveAdminAPI.STATUS_MAP[normStatus] || { label: normStatus, badgeClass: 'badge-pending' };
            const payMethod = ReveAdminAPI.normalizePaymentMethod(o.paymentMethod);
            const shortMethod = (payMethod.includes('VietQR') || payMethod.includes('QR')) ? 'VietQR' : 'COD';
            const payStatus = ReveAdminAPI.normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status);
            const payStatusConfig = ReveAdminAPI.PAYMENT_STATUS_MAP[payStatus] || { label: payStatus, badgeClass: 'badge-pay-unknown' };
            const dateStr = formatOrderDateTimeVN(o.createdAt);
            const branchLabel = o.branchName || o.branchCode || '';

            return `
                <tr>
                    <td style="white-space: nowrap;">
                        <strong style="font-family: monospace; font-size: 13px;" title="${escapeHtml(o.orderCode)}">${escapeHtml(o.orderCode)}</strong>
                        ${branchLabel ? `<div style="font-size: 11px; color: var(--color-text-subtle); margin-top: 2px;">${escapeHtml(branchLabel)}</div>` : ''}
                    </td>
                    <td>
                        <div style="font-weight: 600; line-height: 1.3;">${escapeHtml(o.customerName || 'Khách vãng lai')}</div>
                        <div style="font-size: 11.5px; color: var(--color-text-muted);">${escapeHtml(o.customerPhone || '')}</div>
                    </td>
                    <td style="font-size: 12px; color: var(--color-text-muted); white-space: nowrap;">${dateStr}</td>
                    <td>
                        <div style="font-size: 12px; font-weight: 600; color: var(--color-text); margin-bottom: 3px;">${shortMethod}</div>
                        <div><span class="badge-status ${payStatusConfig.badgeClass}" style="font-size: 10.5px; padding: 2px 7px;">${payStatus}</span></div>
                    </td>
                    <td style="text-align: right; white-space: nowrap;"><strong style="color: var(--color-primary); font-size: 13.5px;">${formatCurrency(o.totalPayment)}</strong></td>
                    <td style="text-align: center; white-space: nowrap;"><span class="badge-status ${statusConfig.badgeClass}">${statusConfig.label}</span></td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết" onclick="ReveAdminApp.viewOrderDetail('${o.orderCode}')">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="In phiếu đơn hàng" onclick="ReveAdminApp.printOrderDirect('${o.orderCode}')">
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

            if (modalTitle) modalTitle.textContent = `Chi tiết đơn hàng: ${order.orderCode}`;
            if (modalCreated) modalCreated.textContent = `Đặt lúc: ${formatOrderDateTimeVN(order.createdAt)}`;

            const normStatus = ReveAdminAPI.normalizeOrderStatus(order.status);
            const statusConfig = ReveAdminAPI.STATUS_MAP[normStatus] || { label: normStatus, badgeClass: 'badge-pending' };
            const payMethod = ReveAdminAPI.normalizePaymentMethod(order.paymentMethod);
            const payStatus = ReveAdminAPI.normalizePaymentStatus(order.paymentStatus, order.paymentMethod, order.status);
            const payStatusConfig = ReveAdminAPI.PAYMENT_STATUS_MAP[payStatus] || { label: payStatus, badgeClass: 'badge-pay-unknown' };

            // Nội dung modal chi tiết đơn hàng (FE-05A)
            modalBody.innerHTML = `
                <!-- Order Status Banner -->
                <div class="order-sheet-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                    <div>
                        <span style="font-size: 12.5px; color: var(--color-text-muted);">Trạng thái đơn:</span>
                        <span class="badge-status ${statusConfig.badgeClass}" style="margin-left: 6px;">${statusConfig.label}</span>
                    </div>
                    <div>
                        <span style="font-size: 12.5px; color: var(--color-text-muted);">Trạng thái thanh toán:</span>
                        <span class="badge-status ${payStatusConfig.badgeClass}" style="margin-left: 6px;">${payStatus}</span>
                    </div>
                    <div style="font-size: 13px;">
                        <span style="color: var(--color-text-muted);">Phương thức thanh toán:</span>
                        <strong>${escapeHtml(payMethod)}</strong>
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
                        <span class="customer-detail-label">Ghi chú cho cửa hàng:</span>
                        <em style="color: var(--color-primary);">${escapeHtml(order.orderNote)}</em>
                    </div>` : ''}
                    ${order.cancelReason ? `
                    <div class="customer-detail-line" style="color: #C62828;">
                        <span class="customer-detail-label">Lý do hủy đơn:</span>
                        <strong>${escapeHtml(order.cancelReason)}</strong>
                    </div>` : ''}
                </div>

                <!-- Product Items -->
                <h4 style="font-size: 13.5px; font-weight: 700; margin-bottom: 8px;">Danh sách món trong đơn (${(order.items || []).reduce((s, i) => s + (i.quantity || 1), 0)} món)</h4>
                <table class="order-items-table">
                    <thead>
                        <tr>
                            <th>Tên món & Tùy chọn</th>
                            <th style="text-align: center;">Kích cỡ</th>
                            <th style="text-align: center;">SL</th>
                            <th style="text-align: right;">Đơn giá</th>
                            <th style="text-align: right;">Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${(order.items || []).map(item => {
                            const pName = (item.product && item.product.name) || item.name || 'Món Rêve';
                            const sizeText = escapeHtml(formatOrderItemSize(item));
                            const qty = item.quantity || 1;
                            const unitPrice = item.unitPrice !== undefined ? item.unitPrice : (item.price || (item.product && item.product.price) || 0);
                            const lineTotal = item.totalPrice !== undefined ? item.totalPrice : (item.itemTotal !== undefined ? item.itemTotal : (qty * unitPrice));

                            const optParts = [];
                            if (item.isCombo) {
                                optParts.push(`<span style="color: var(--color-primary); font-weight: 600;">[Combo] ${escapeHtml(item.comboDesc || item.note || 'Combo tiết kiệm')}</span>`);
                            }
                            if (item.temp) optParts.push(escapeHtml(item.temp));
                            if (item.capacity) {
                                optParts.push(`Quy cách: ${escapeHtml(item.capacity)}`);
                            }
                            if (item.color) optParts.push(`Màu: ${escapeHtml(item.color)}`);

                            const isDrink = item.isDrink !== false && item.category !== 'banh-ngot' && item.category !== 'phu-kien-reve' && item.category !== 'ca-phe-dong-goi' && item.category !== 'bot-matcha';
                            if (isDrink) {
                                if (item.sweetness || item.sugar) optParts.push(`Đường: ${escapeHtml(item.sweetness || item.sugar)}`);
                                if (item.ice && item.temp !== 'Nóng') optParts.push(`Đá: ${escapeHtml(item.ice)}`);
                            }

                            let toppingsStr = '';
                            if (item.toppings && item.toppings.length > 0) {
                                toppingsStr = item.toppings.map(t => {
                                    if (typeof t === 'string') return `<span class="item-topping-tag">+ ${escapeHtml(t)}</span>`;
                                    return `<span class="item-topping-tag">+ ${escapeHtml(t.name || t.id)}${t.price ? ` (${formatCurrency(t.price)})` : ''}</span>`;
                                }).join(' ');
                            }

                            const itemNote = (item.isCombo && item.note && item.note.startsWith('Gồm:')) ? '' : (item.note || item.customerNote || '');

                            return `
                                <tr>
                                    <td>
                                        <div style="font-weight: 600;">${escapeHtml(pName)}</div>
                                        ${optParts.length > 0 ? `<div class="item-options-line" style="margin-top: 3px;">${optParts.join(' • ')}</div>` : ''}
                                        ${toppingsStr ? `<div style="margin-top: 4px;">${toppingsStr}</div>` : ''}
                                        ${itemNote && itemNote.trim() ? `<div style="font-size: 11.5px; color: var(--color-text-muted); font-style: italic; margin-top: 2px;">"Ghi chú: ${escapeHtml(itemNote.trim())}"</div>` : ''}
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
                    ${order.shippingDiscount > 0 ? `
                        <div class="fin-row" style="color: var(--color-primary);">
                            <span>Giảm phí vận chuyển (${order.voucherCode || 'FREESHIP'}):</span>
                            <strong>-${formatCurrency(order.shippingDiscount)}</strong>
                        </div>
                    ` : ''}
                    ${(order.voucherDiscount > 0 || (order.discountAmount > 0 && !order.shippingDiscount)) ? `
                        <div class="fin-row" style="color: var(--color-primary);">
                            <span>Giảm giá tiền hàng (${order.voucherCode || 'Ưu đãi'}):</span>
                            <strong>-${formatCurrency(order.voucherDiscount || order.discountAmount)}</strong>
                        </div>
                    ` : ''}
                    <div class="fin-row total-row">
                        <span>Tổng thanh toán:</span>
                        <span>${formatCurrency(order.totalPayment)}</span>
                    </div>
                </div>

                <!-- Order Audit Timeline -->
                <div style="margin-top: 20px;">
                    <h4 style="font-size: 13px; font-weight: 700; color: var(--color-text-muted); margin-bottom: 8px;">Nhật ký xử lý đơn hàng</h4>
                    <div class="timeline-list">
                        ${((order.auditLogs && order.auditLogs.length > 0) ? order.auditLogs : (order.timeline || [
                            { time: order.createdAt, action: 'Khách hàng hoàn tất đặt hàng trên website', performedBy: order.customerName || 'Khách hàng', role: 'Khách hàng', note: '' }
                        ])).map(tl => {
                            const performed = cleanPerformerDisplay(tl.performedBy || tl.user || 'Nhân viên');
                            const roleDisplay = cleanPerformerDisplay(ReveAdminAPI.formatRoleName(tl.role));
                            const actionText = tl.toStatus ? `Chuyển trạng thái: ${tl.fromStatus || 'Khởi tạo'} ➔ ${tl.toStatus}` : (tl.action || 'Thao tác đơn hàng');
                            return `
                                <div class="timeline-item">
                                    <div class="timeline-header">
                                        <span>${escapeHtml(actionText)}</span>
                                        <span class="timeline-time">${formatOrderDateTimeVN(tl.timestamp || tl.time)}</span>
                                    </div>
                                    <div style="font-size: 11px; color: var(--color-primary);">Bởi: ${escapeHtml(performed)} <span style="color: var(--color-text-muted);">(${escapeHtml(roleDisplay)})</span></div>
                                    ${tl.note ? `<div class="timeline-note">${escapeHtml(tl.note)}</div>` : ''}
                                </div>
                            `;
                        }).join('')}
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
        const confirmPayBtn = document.getElementById('btnOrderConfirmPaymentAction');

        if (!nextBtn || !cancelBtn) return;

        // Reset hiển thị
        nextBtn.style.display = 'inline-flex';
        cancelBtn.style.display = 'inline-flex';

        const normStatus = ReveAdminAPI.normalizeOrderStatus(order.status);
        const payStatus = ReveAdminAPI.normalizePaymentStatus(order.paymentStatus, order.paymentMethod, order.status);
        const isVietQR = ReveAdminAPI.normalizePaymentMethod(order.paymentMethod).includes('VietQR') || String(order.paymentMethod).toUpperCase().includes('QR');

        // Nút xác nhận thanh toán VietQR (FE-05A.4)
        if (confirmPayBtn) {
            confirmPayBtn.disabled = false;
            if (isVietQR && payStatus !== 'Đã thanh toán' && normStatus !== 'Đã hủy') {
                confirmPayBtn.style.display = 'inline-flex';
                confirmPayBtn.onclick = async () => {
                    if (state.isProcessingOrderAction) return;
                    if (await uiConfirm(`Xác nhận đã nhận đủ ${formatCurrency(order.totalPayment)} chuyển khoản VietQR cho đơn ${order.orderCode}?`, { title: 'Xác nhận thanh toán VietQR' })) {
                        state.isProcessingOrderAction = true;
                        confirmPayBtn.disabled = true;
                        try {
                            const payRes = await ReveAdminAPI.confirmOrderPayment(order.orderCode);
                            showToast(`Đã xác nhận thanh toán VietQR cho đơn ${order.orderCode}.`, 'success');
                            if (payRes && payRes.autoCreatedAccount && payRes.autoCreatedAccount.created) {
                                const acc = payRes.autoCreatedAccount;
                                showToast(`Đã tự động cấp tài khoản thành viên cho ${acc.fullName} (TK: ${acc.username}).`, 'info');
                            }
                            viewOrderDetail(order.orderCode);
                            loadOrders();
                        } catch (err) {
                            showToast('Lỗi xác nhận thanh toán: ' + err.message, 'error');
                        } finally {
                            state.isProcessingOrderAction = false;
                            confirmPayBtn.disabled = false;
                        }
                    }
                };
            } else {
                confirmPayBtn.style.display = 'none';
            }
        }

        switch (normStatus) {
            case 'Chờ xác nhận':
                nextBtn.innerHTML = `<span>Xác Nhận Đơn Hàng</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đã xác nhận');
                cancelBtn.style.display = 'inline-flex';
                break;
            case 'Đã xác nhận':
                nextBtn.innerHTML = `<span>Bắt Đầu Chuẩn Bị / Pha Chế</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đang chuẩn bị');
                cancelBtn.style.display = 'inline-flex';
                break;
            case 'Đang chuẩn bị':
                nextBtn.innerHTML = `<span>Bàn Giao Shipper Đi Giao</span> <i class="fa-solid fa-arrow-right"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Đang giao hàng');
                cancelBtn.style.display = 'none'; // Không hủy bằng nút thông thường
                break;
            case 'Đang giao hàng':
                nextBtn.innerHTML = `<span>Hoàn Tất Đơn Hàng</span> <i class="fa-solid fa-check"></i>`;
                nextBtn.onclick = () => updateOrderStatus(order.orderCode, 'Hoàn tất');
                cancelBtn.style.display = 'none';
                break;
            case 'Hoàn tất':
                nextBtn.style.display = 'none';
                cancelBtn.style.display = 'none';
                break;
            case 'Đã hủy':
                nextBtn.style.display = 'none';
                cancelBtn.style.display = 'none';
                break;
            default:
                nextBtn.style.display = 'none';
                cancelBtn.style.display = 'none';
                break;
        }
    }

    async function updateOrderStatus(orderCode, newStatus) {
        if (state.isProcessingOrderAction) return;
        const nextBtn = document.getElementById('btnOrderNextStatusAction');
        state.isProcessingOrderAction = true;
        if (nextBtn) nextBtn.disabled = true;
        try {
            // Đối với đơn COD chuyển sang Hoàn tất: hỏi xác nhận thu tiền theo quy trình (FE-05A.4)
            const ordersList = await ReveAdminAPI.getOrders();
            const targetOrder = ordersList.find(o => o.orderCode === orderCode);
            if (targetOrder && ReveAdminAPI.normalizeOrderStatus(targetOrder.status) === newStatus) {
                showToast(`Đơn ${orderCode} đã ở trạng thái "${newStatus}".`, 'info');
                return;
            }
            if (targetOrder && newStatus === 'Hoàn tất') {
                const isVietQR = ReveAdminAPI.normalizePaymentMethod(targetOrder.paymentMethod).includes('VietQR');
                if (!isVietQR) {
                    if (!(await uiConfirm(`Xác nhận đã giao hàng thành công và thu đủ ${formatCurrency(targetOrder.totalPayment)} tiền mặt COD từ khách hàng?`, { title: 'Xác nhận thu tiền COD' }))) {
                        return;
                    }
                    const paySt = String(targetOrder.paymentStatus || '').toUpperCase();
                    if (paySt !== 'PAID' && targetOrder.paymentStatus !== 'Đã thanh toán' && typeof ReveAdminAPI.confirmOrderPayment === 'function') {
                        await ReveAdminAPI.confirmOrderPayment(orderCode, 'Thu tiền mặt COD khi hoàn tất đơn');
                    }
                }
            }

            const updRes = await ReveAdminAPI.updateOrderStatus(orderCode, newStatus, `Chuyển sang ${newStatus}`);
            showToast(`Đã cập nhật trạng thái đơn ${orderCode} thành "${newStatus}".`, 'success');
            if (updRes && updRes.autoCreatedAccount && updRes.autoCreatedAccount.created) {
                const acc = updRes.autoCreatedAccount;
                showToast(`Đã tự động cấp tài khoản thành viên cho ${acc.fullName} (TK: ${acc.username}).`, 'info');
            }

            // Tự động tích lũy điểm thưởng thành viên khi đơn đạt trạng thái "Hoàn tất"
            if (newStatus === 'Hoàn tất' && typeof awardPointsForOrder === 'function') {
                const ord = (await ReveAdminAPI.getOrders()).find(o => o.orderCode === orderCode || o.id === orderCode);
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
        } finally {
            state.isProcessingOrderAction = false;
            if (nextBtn) nextBtn.disabled = false;
        }
    }

    async function handleOrderNextStatus() {
        // Triggered by button click set dynamically in setupOrderModalActionButtons
    }

    async function handleOrderCancel() {
        if (!state.currentEditingOrderId || state.isProcessingOrderAction) return;
        const reason = await uiPrompt('Nhập lý do hủy đơn hàng này:', {
            title: 'Hủy đơn hàng',
            placeholder: 'Nhập lý do hủy đơn hàng (tối thiểu 5 ký tự)...',
            minLength: 5,
            minLengthMessage: 'Vui lòng nhập lý do hủy đơn hàng rõ ràng (tối thiểu 5 ký tự).',
            confirmText: 'Xác nhận hủy'
        });
        if (reason === null) return;
        const trimmed = reason.trim();

        const cancelBtn = document.getElementById('btnOrderCancelAction');
        state.isProcessingOrderAction = true;
        if (cancelBtn) cancelBtn.disabled = true;
        try {
            await ReveAdminAPI.cancelOrder(state.currentEditingOrderId, trimmed);
            showToast(`Đã hủy đơn hàng ${state.currentEditingOrderId}.`, 'info');
            closeModal('modalOrderDetail');
            loadOrders();
            loadDashboard();
        } catch (e) {
            showToast('Lỗi hủy đơn hàng: ' + e.message, 'error');
        } finally {
            state.isProcessingOrderAction = false;
            if (cancelBtn) cancelBtn.disabled = false;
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

            const dateStr = formatOrderDateTimeVN(order.createdAt);
            const payMethod = ReveAdminAPI.normalizePaymentMethod(order.paymentMethod);
            const payStatus = ReveAdminAPI.normalizePaymentStatus(order.paymentStatus, order.paymentMethod, order.status);
            const normStatus = ReveAdminAPI.normalizeOrderStatus(order.status);

            const currentAdmin = ReveAdminAPI.getCurrentAdmin() || {};
            const adminFullName = cleanPerformerDisplay(currentAdmin.fullName || currentAdmin.username || 'Quản trị viên');
            const adminUsername = currentAdmin.username || 'admin';
            const adminRoleVN = cleanPerformerDisplay(ReveAdminAPI.formatRoleName(currentAdmin.role || currentAdmin.roleName));

            const printTimeVN = new Intl.DateTimeFormat('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit',
                hour12: false
            }).format(new Date()).replace(',', '');

            // Ghi nhật ký truy vết: Lập/mở phiếu in đơn hàng (FE-05A.4)
            ReveAdminAPI.logActivity({
                actionType: 'OPEN_PRINT_ORDER_RECEIPT',
                actionDesc: `Lập/mở phiếu in đơn hàng ${order.orderCode}`,
                targetType: 'ORDER',
                targetId: order.orderCode,
                result: 'OPENED_PRINT_VIEW',
                metadata: {
                    orderCode: order.orderCode,
                    customerName: order.customerName,
                    totalPayment: order.totalPayment,
                    printedAt: printTimeVN
                }
            });

            printSec.innerHTML = `
                <div style="max-width: 650px; margin: 0 auto; font-family: 'Be Vietnam Pro', sans-serif; font-size: 13px; color: #000;">
                    <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 14px;">
                        <h2 style="margin: 0; font-size: 20px; font-weight: 700; text-transform: uppercase;">RÊVE CAFÉ & TEA</h2>
                        <p style="margin: 3px 0; font-size: 12px;">128 Điện Biên Phủ, P. Võ Thị Sáu, Quận 3, TP.HCM</p>
                        <p style="margin: 0; font-size: 12px;">Hotline: 1900 8866 - Website: reve.vn</p>
                        <h3 style="margin: 10px 0 2px; font-size: 16px; font-weight: 700;">PHIẾU ĐƠN HÀNG</h3>
                        <div style="font-size: 11px; font-style: italic; color: #555;">(Phiếu đơn hàng không thay thế hóa đơn điện tử)</div>
                        ${normStatus === 'Đã hủy' ? `<div style="margin-top: 8px; padding: 6px 10px; border: 2px solid #B71C1C; color: #B71C1C; font-size: 12px; font-weight: 700; text-transform: uppercase;">ĐƠN HÀNG ĐÃ HỦY${order.cancelReason ? ` — Lý do: ${escapeHtml(order.cancelReason)}` : ''}</div>` : ''}
                    </div>

                    <div style="margin-bottom: 14px; font-size: 12.5px;">
                        <div><strong>Mã đơn hàng:</strong> ${escapeHtml(order.orderCode)}</div>
                        <div><strong>Thời gian đặt:</strong> ${dateStr}</div>
                        <div><strong>Trạng thái đơn:</strong> ${normStatus}</div>
                        <div><strong>Khách hàng:</strong> ${escapeHtml(order.customerName || 'Khách vãng lai')} (${escapeHtml(order.customerPhone || '')})</div>
                        <div><strong>Địa chỉ giao:</strong> ${escapeHtml(order.shippingAddress || '')}</div>
                        <div><strong>Phương thức thanh toán:</strong> ${escapeHtml(payMethod)}</div>
                        <div><strong>Trạng thái thanh toán:</strong> ${escapeHtml(payStatus)}</div>
                        ${order.orderNote ? `<div><strong>Ghi chú cho cửa hàng:</strong> ${escapeHtml(order.orderNote)}</div>` : ''}
                    </div>

                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px;">
                        <thead>
                            <tr style="border-top: 1px solid #000; border-bottom: 1px solid #000;">
                                <th style="text-align: left; padding: 6px 4px;">Món</th>
                                <th style="text-align: center; padding: 6px 4px;">Kích cỡ</th>
                                <th style="text-align: center; padding: 6px 4px;">SL</th>
                                <th style="text-align: right; padding: 6px 4px;">Đơn giá</th>
                                <th style="text-align: right; padding: 6px 4px;">Thành tiền</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(order.items || []).map(item => {
                                const pName = (item.product && item.product.name) || item.name || 'Món Rêve';
                                const qty = item.quantity || 1;
                                const unitPrice = item.unitPrice !== undefined ? item.unitPrice : (item.price || (item.product && item.product.price) || 0);
                                const total = item.totalPrice !== undefined ? item.totalPrice : (item.itemTotal !== undefined ? item.itemTotal : (qty * unitPrice));

                                const optParts = [];
                                if (item.isCombo) {
                                    optParts.push(`[Combo] ${item.comboDesc || item.note || 'Combo tiết kiệm'}`);
                                }
                                if (item.temp) optParts.push(item.temp);
                                if (item.capacity) optParts.push(`Quy cách: ${item.capacity}`);
                                if (item.color) optParts.push(`Màu: ${item.color}`);

                                const isDrink = item.isDrink !== false && item.category !== 'banh-ngot' && item.category !== 'phu-kien-reve' && item.category !== 'ca-phe-dong-goi' && item.category !== 'bot-matcha';
                                if (isDrink) {
                                    if (item.sweetness || item.sugar) optParts.push(`Đường ${item.sweetness || item.sugar}`);
                                    if (item.ice && item.temp !== 'Nóng') optParts.push(`Đá ${item.ice}`);
                                }

                                const toppings = (item.toppings || []).map(t => typeof t === 'string' ? t : (t.name || t.id)).join(', ');

                                return `
                                    <tr style="border-bottom: 1px dashed #ccc;">
                                         <td style="padding: 6px 4px;">
                                            <div><strong>${escapeHtml(pName)}</strong></div>
                                            ${optParts.length > 0 ? `<div style="font-size: 11px; color: #555;">${escapeHtml(optParts.join(' • '))}</div>` : ''}
                                            ${toppings ? `<div style="font-size: 11px; color: #555;">Topping: ${escapeHtml(toppings)}</div>` : ''}
                                            ${(item.note && !item.isCombo) ? `<div style="font-size: 10.5px; font-style: italic; color: #666;">"${escapeHtml(item.note)}"</div>` : ''}
                                        </td>
                                        <td style="text-align: center; padding: 6px 4px;">${escapeHtml(formatOrderItemSize(item))}</td>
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
                        ${order.shippingDiscount > 0 ? `
                            <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                                <span>Giảm phí vận chuyển (${order.voucherCode || 'FREESHIP'}):</span>
                                <span>-${formatCurrency(order.shippingDiscount)}</span>
                            </div>
                        ` : ''}
                        ${(order.voucherDiscount > 0 || (order.discountAmount > 0 && !order.shippingDiscount)) ? `
                            <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
                                <span>Giảm giá tiền hàng (${order.voucherCode || 'Voucher'}):</span>
                                <span>-${formatCurrency(order.voucherDiscount || order.discountAmount)}</span>
                            </div>
                        ` : ''}
                        <div style="display: flex; justify-content: space-between; margin-top: 6px; padding-top: 6px; border-top: 1px solid #000; font-size: 15px; font-weight: 700;">
                            <span>TỔNG CỘNG THANH TOÁN:</span>
                            <span>${formatCurrency(order.totalPayment)}</span>
                        </div>
                    </div>

                    <!-- Thông tin truy vết người lập phiếu (FE-05A.4) -->
                    <div style="margin-top: 18px; padding-top: 10px; border-top: 1px dashed #000; font-size: 11.5px; line-height: 1.45;">
                        <div style="display: flex; justify-content: space-between;">
                            <span><strong>Người lập phiếu:</strong> ${escapeHtml(adminFullName)} (${escapeHtml(adminUsername)})</span>
                            <span><strong>Vai trò:</strong> ${escapeHtml(adminRoleVN)}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-top: 3px;">
                            <span><strong>Thời điểm lập phiếu:</strong> ${printTimeVN} (Giờ VN)</span>
                            <span style="font-size: 11px; color: #444;">Thời gian đặt đơn: ${dateStr}</span>
                        </div>
                    </div>

                    <div style="margin-top: 16px; text-align: center; font-size: 11.5px; font-style: italic;">
                        <p style="margin: 2px 0;">Cảm ơn Quý khách đã lựa chọn Rêve Café & Tea!</p>
                        <p style="margin: 2px 0;">Chúc Quý khách một ngày làm việc tràn đầy năng lượng!</p>
                    </div>
                </div>
            `;

            printSec.style.display = 'block';
            window.print();
            printSec.style.display = 'none';
        } catch (e) {
            showToast('Lỗi in phiếu đơn hàng: ' + e.message, 'error');
        }
    }

    // ========================================================
    // 3. QUẢN LÝ SẢN PHẨM, DANH MỤC & TOPPING (FE-05B)
    // ========================================================

    // Đơn vị hàng hóa phù hợp theo từng nhóm danh mục (FE-05B.1)
    function getProductUnit(category) {
        if (!category) return 'phần';
        const c = String(category).toLowerCase();
        if (c === 'ca-phe' || c === 'tra') return 'ly';
        if (c === 'banh-ngot') return 'cái';
        if (c === 'ca-phe-dong-goi') return 'gói';
        if (c === 'bot-matcha') return 'hộp';
        if (c === 'phu-kien-reve') return 'chiếc';
        return 'phần';
    }

    // Cập nhật khoảng offset dính (Sticky Layout) cho Sản phẩm, Danh mục & Topping (FE-05B.2)
    function updateProductsStickyOffsets() {
        const header = document.querySelector('.admin-header');
        const headerBar = document.querySelector('.product-header-sticky-bar');
        if (!header || !headerBar) return;

        const headerHeight = header.offsetHeight || 54;
        const barHeight = headerBar.offsetHeight || 46;
        const toolbarTop = headerHeight + barHeight;
        document.documentElement.style.setProperty('--products-toolbar-top', toolbarTop + 'px');

        // Tìm toolbar của tab hiện đang kích hoạt
        const activeTabContent = document.querySelector('.product-tab-content.active') ||
            Array.from(document.querySelectorAll('.product-tab-content')).find(el => el.style.display !== 'none');
        const activeToolbar = activeTabContent ? activeTabContent.querySelector('.admin-toolbar') : null;
        const toolbarHeight = (activeToolbar && activeToolbar.offsetHeight > 0) ? activeToolbar.offsetHeight : 44;
        const totalHeadTop = toolbarTop + toolbarHeight;
        document.documentElement.style.setProperty('--products-table-head-top', totalHeadTop + 'px');
    }

    // Cập nhật số lượng hiển thị trên badge tab: Sản phẩm, Danh mục, Topping (FE-05B.4)
    async function updateProductModuleBadges() {
        const access = window.ReveAdminAccess;
        if (access && state.accessCtx && !access.can(state.accessCtx, 'CATALOG', 'view')) return;
        if (typeof ReveAdminAPI.canAccessRoute === 'function' && !ReveAdminAPI.canAccessRoute('products')) return;
        if (window.ReveSession && typeof window.ReveSession.getSession === 'function' && !window.ReveSession.getSession('ADMIN')) return;
        try {
            const [allProducts, allCategories, allToppings] = await Promise.all([
                ReveAdminAPI.getProducts({}),
                ReveAdminAPI.getCategories({}),
                ReveAdminAPI.getToppings({})
            ]);

            const badgeProd = document.getElementById('badgeTotalProducts');
            if (badgeProd) badgeProd.textContent = allProducts.length;

            const badgeCat = document.getElementById('badgeTotalCategories');
            if (badgeCat) badgeCat.textContent = allCategories.length;

            const badgeTop = document.getElementById('badgeTotalToppings');
            if (badgeTop) badgeTop.textContent = allToppings.length;
        } catch (err) {
            console.error('Lỗi cập nhật badge module sản phẩm:', err);
        }
    }

    // Chuyển đổi giữa 3 Tab ngang: Sản phẩm | Danh mục | Topping
    function switchProductTab(tabName) {
        state.productActiveTab = tabName || 'products';
        updateProductModuleBadges();

        // Cập nhật giao diện tab navigation
        document.querySelectorAll('.prod-nav-tab').forEach(btn => {
            const t = btn.getAttribute('data-product-tab');
            if (t === state.productActiveTab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Ẩn / hiện các khối nội dung tab
        const tabMap = {
            'products': 'productTabContent-products',
            'categories': 'productTabContent-categories',
            'toppings': 'productTabContent-toppings'
        };

        Object.keys(tabMap).forEach(key => {
            const el = document.getElementById(tabMap[key]);
            if (el) {
                if (key === state.productActiveTab) {
                    el.style.display = 'block';
                    el.classList.add('active');
                } else {
                    el.style.display = 'none';
                    el.classList.remove('active');
                }
            }
        });

        // Cập nhật nút thao tác chính và nút Xuất Excel trên thanh Sticky Header (FE-05B.1)
        const primaryText = document.getElementById('btnPrimaryProductActionText');
        const btnExport = document.getElementById('btnExportProductsExcel');
        if (state.productActiveTab === 'categories') {
            if (primaryText) primaryText.textContent = 'Thêm Danh Mục Mới';
            if (btnExport) btnExport.style.display = 'none';
        } else if (state.productActiveTab === 'toppings') {
            if (primaryText) primaryText.textContent = 'Thêm Topping Mới';
            if (btnExport) btnExport.style.display = 'none';
        } else {
            if (primaryText) primaryText.textContent = 'Thêm Sản Phẩm Mới';
            if (btnExport) btnExport.style.display = 'inline-flex';
        }

        // Tải dữ liệu tương ứng theo tab
        if (state.productActiveTab === 'products') {
            loadProducts();
        } else if (state.productActiveTab === 'categories') {
            loadCategories();
        } else if (state.productActiveTab === 'toppings') {
            loadToppings();
        }

        updateProductsStickyOffsets();
        setTimeout(updateProductsStickyOffsets, 50);
    }

    // ========================================================
    // THÀNH PHẦN QUẢN LÝ HÌNH ẢNH DÙNG CHUNG & TỒN KHO CHỈ ĐỌC (FE-05B.5)
    // ========================================================
    const IMAGE_UPLOAD_MAX_BYTES = 2 * 1024 * 1024; // 2MB
    const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;

    function resolveAdminImageUrl(url) {
        const clean = (url || '').trim();
        if (!clean) return '/assets/Reve_logo.png';
        if (clean.startsWith('data:image/') || clean.startsWith('blob:') || clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('/')) {
            return clean;
        }
        return '/' + clean.replace(/^\.\//, '');
    }

    function isUnsafeImageUrl(url) {
        const clean = (url || '').trim().toLowerCase();
        if (!clean) return false;
        if (clean.startsWith('javascript:') || clean.startsWith('vbscript:') || clean.startsWith('data:text/') || clean.startsWith('data:image/svg')) {
            return true;
        }
        return false;
    }

    function createImageFieldController(cfg) {
        const ctrlState = {
            originalImage: '',
            lastValidImage: '',
            hasError: false,
            isInvalidUrl: false
        };

        const getEls = () => ({
            preview: document.getElementById(cfg.previewId),
            input: document.getElementById(cfg.inputId),
            fileInput: document.getElementById(cfg.fileInputId),
            uploadLabel: document.getElementById(cfg.uploadLabelId),
            restoreBtn: document.getElementById(cfg.restoreBtnId),
            statusEl: document.getElementById(cfg.statusId)
        });

        function showStatus(msg, level = 'error') {
            const { statusEl } = getEls();
            if (!statusEl) return;
            if (!msg) {
                statusEl.textContent = '';
                statusEl.style.display = 'none';
                statusEl.className = 'reve-image-status';
                return;
            }
            statusEl.textContent = msg;
            statusEl.className = `reve-image-status ${level}`;
            statusEl.style.display = 'block';
        }

        function syncActionButtons(currentVal) {
            const { uploadLabel, restoreBtn } = getEls();
            const hasVal = Boolean((currentVal || '').trim());
            if (uploadLabel) {
                uploadLabel.textContent = hasVal ? (cfg.labelReplace || 'Thay ảnh') : (cfg.labelEmpty || 'Tải ảnh từ máy');
            }
            if (restoreBtn) {
                const canRestore = Boolean(ctrlState.originalImage && currentVal.trim() !== ctrlState.originalImage);
                restoreBtn.style.display = canRestore ? 'inline-flex' : 'none';
            }
        }

        function applyPreview(url, updateLastValid = false) {
            const { preview } = getEls();
            if (!preview) return;
            const clean = (url || '').trim();
            if (!clean) {
                ctrlState.hasError = false;
                ctrlState.isInvalidUrl = false;
                preview.src = '/assets/Reve_logo.png';
                showStatus('');
                return;
            }
            if (isUnsafeImageUrl(clean)) {
                ctrlState.hasError = true;
                ctrlState.isInvalidUrl = true;
                preview.src = resolveAdminImageUrl(ctrlState.lastValidImage);
                showStatus('Đường dẫn hình ảnh không hợp lệ hoặc không an toàn. Đã giữ nguyên ảnh hợp lệ trước đó.', 'error');
                return;
            }

            ctrlState.isInvalidUrl = false;
            const resolved = resolveAdminImageUrl(clean);
            const token = Date.now() + '_' + Math.random();
            preview.dataset.loadToken = token;

            const probe = new Image();
            probe.onload = function () {
                if (preview.dataset.loadToken !== token) return;
                preview.src = resolved;
                ctrlState.hasError = false;
                if (updateLastValid) ctrlState.lastValidImage = clean;
                showStatus('');
            };
            probe.onerror = function () {
                if (preview.dataset.loadToken !== token) return;
                ctrlState.hasError = true;
                preview.src = resolveAdminImageUrl(ctrlState.lastValidImage);
                showStatus('Không tải được ảnh xem trước từ đường dẫn này. Ảnh hợp lệ trước đó vẫn được bảo toàn.', 'warning');
            };
            probe.src = resolved;
        }

        function handleFileChange(fileInputEl) {
            const file = fileInputEl.files && fileInputEl.files[0];
            if (!file) return;

            const extValid = ALLOWED_IMAGE_EXTENSIONS.test(file.name || '');
            const mimeValid = file.type ? ALLOWED_IMAGE_MIME_TYPES.includes(file.type.toLowerCase()) : extValid;

            if (!mimeValid && !extValid) {
                showToast('Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG, WebP hoặc GIF.', 'error');
                showStatus('Tải ảnh thất bại: Chỉ chấp nhận định dạng JPG, PNG, WebP hoặc GIF. Ảnh hiện tại được giữ nguyên.', 'error');
                fileInputEl.value = '';
                return;
            }
            if (file.size <= 0) {
                showToast('Tệp hình ảnh rỗng hoặc bị hỏng.', 'error');
                showStatus('Tải ảnh thất bại: Tệp ảnh không có dữ liệu. Ảnh hiện tại được giữ nguyên.', 'error');
                fileInputEl.value = '';
                return;
            }
            if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
                showToast('Dung lượng hình ảnh vượt quá 2MB. Vui lòng chọn ảnh nhẹ hơn.', 'warning');
                showStatus('Tải ảnh thất bại: Dung lượng vượt quá giới hạn 2MB. Ảnh hiện tại được giữ nguyên.', 'error');
                fileInputEl.value = '';
                return;
            }

            const reader = new FileReader();
            reader.onerror = function () {
                showToast('Không thể đọc tệp hình ảnh từ thiết bị.', 'error');
                showStatus('Tải ảnh thất bại khi đọc tệp. Ảnh hiện tại được giữ nguyên.', 'error');
                fileInputEl.value = '';
            };
            reader.onload = function (e) {
                const base64 = e?.target?.result;
                if (!base64 || typeof base64 !== 'string' || !base64.startsWith('data:image/')) {
                    showToast('Dữ liệu hình ảnh không hợp lệ.', 'error');
                    showStatus('Tải ảnh thất bại: Dữ liệu ảnh bị hỏng. Ảnh hiện tại được giữ nguyên.', 'error');
                    fileInputEl.value = '';
                    return;
                }
                const verifyImg = new Image();
                verifyImg.onload = function () {
                    const { input, preview } = getEls();
                    if (input) input.value = base64;
                    if (preview) preview.src = base64;
                    ctrlState.lastValidImage = base64;
                    ctrlState.hasError = false;
                    ctrlState.isInvalidUrl = false;
                    showStatus('');
                    syncActionButtons(base64);
                    fileInputEl.value = '';
                };
                verifyImg.onerror = function () {
                    showToast('Tệp hình ảnh bị hỏng hoặc không hiển thị được.', 'error');
                    showStatus('Tải ảnh thất bại: Không thể giải mã ảnh. Ảnh hiện tại được giữ nguyên.', 'error');
                    fileInputEl.value = '';
                };
                verifyImg.src = base64;
            };
            reader.readAsDataURL(file);
        }

        function bindEvents() {
            const { input, fileInput, restoreBtn } = getEls();
            if (fileInput && !fileInput.dataset.bound) {
                fileInput.dataset.bound = 'true';
                fileInput.addEventListener('change', function () {
                    handleFileChange(this);
                });
            }
            if (input && !input.dataset.bound) {
                input.dataset.bound = 'true';
                input.addEventListener('input', function () {
                    const val = this.value;
                    syncActionButtons(val);
                    applyPreview(val, true);
                });
            }
            if (restoreBtn && !restoreBtn.dataset.bound) {
                restoreBtn.dataset.bound = 'true';
                restoreBtn.addEventListener('click', function () {
                    const { input, fileInput: fi } = getEls();
                    if (fi) fi.value = '';
                    if (input) input.value = ctrlState.originalImage;
                    ctrlState.lastValidImage = ctrlState.originalImage;
                    ctrlState.hasError = false;
                    ctrlState.isInvalidUrl = false;
                    applyPreview(ctrlState.originalImage, true);
                    syncActionButtons(ctrlState.originalImage);
                    showStatus('');
                });
            }
        }

        return {
            bindEvents,
            setInitial(url) {
                const clean = (url || '').trim();
                ctrlState.originalImage = clean;
                ctrlState.lastValidImage = clean;
                ctrlState.hasError = false;
                ctrlState.isInvalidUrl = false;
                const { input, fileInput, preview } = getEls();
                if (fileInput) fileInput.value = '';
                if (input) input.value = clean;
                if (preview) preview.src = resolveAdminImageUrl(clean);
                showStatus('');
                syncActionButtons(clean);
            },
            getSubmissionState() {
                const { input } = getEls();
                const currentVal = (input?.value || '').trim();
                const unsafe = isUnsafeImageUrl(currentVal);
                return {
                    value: currentVal,
                    changed: currentVal !== ctrlState.originalImage,
                    original: ctrlState.originalImage,
                    isUnsafeUrl: unsafe,
                    hasLoadError: ctrlState.hasError
                };
            }
        };
    }

    let productImageController = null;
    let toppingImageController = null;
    let comboImageController = null;
    let comboSubImageController = null;
    let comboDescriptionEditor = null;

    function initSharedImagePickers() {
        if (!productImageController) {
            productImageController = createImageFieldController({
                previewId: 'prodFormImgPreview',
                inputId: 'prodFormImage',
                fileInputId: 'prodFormImageFileInput',
                uploadLabelId: 'prodFormImageUploadLabel',
                restoreBtnId: 'prodFormImageRestoreBtn',
                statusId: 'prodFormImageStatus',
                labelEmpty: 'Tải ảnh từ máy',
                labelReplace: 'Thay ảnh'
            });
        }
        productImageController.bindEvents();

        if (!toppingImageController) {
            toppingImageController = createImageFieldController({
                previewId: 'toppingFormImgPreview',
                inputId: 'toppingFormImage',
                fileInputId: 'toppingFormImageFileInput',
                uploadLabelId: 'toppingFormImageUploadLabel',
                restoreBtnId: 'toppingFormImageRestoreBtn',
                statusId: 'toppingFormImageStatus',
                labelEmpty: 'Tải ảnh từ máy',
                labelReplace: 'Thay ảnh'
            });
        }
        toppingImageController.bindEvents();

        if (!comboImageController) {
            comboImageController = createImageFieldController({
                previewId: 'comboFormImgPreview',
                inputId: 'comboFormImage',
                fileInputId: 'comboFormImageFileInput',
                uploadLabelId: 'comboFormImageUploadLabel',
                restoreBtnId: 'comboFormImageRestoreBtn',
                statusId: 'comboFormImageStatus',
                labelEmpty: 'Tải ảnh từ máy (<2MB)',
                labelReplace: 'Thay ảnh'
            });
        }
        comboImageController.bindEvents();

        if (!comboSubImageController) {
            comboSubImageController = createImageFieldController({
                previewId: 'comboFormSubImgPreview',
                inputId: 'comboFormSubImage',
                fileInputId: 'comboFormSubImageFileInput',
                uploadLabelId: 'comboFormSubImageUploadLabel',
                restoreBtnId: 'comboFormSubImageRestoreBtn',
                statusId: 'comboFormSubImageStatus',
                labelEmpty: 'Tải ảnh từ máy (<2MB)',
                labelReplace: 'Thay ảnh'
            });
        }
        comboSubImageController.bindEvents();
    }

    function initComboDescriptionEditor() {
        const container = document.getElementById('comboEditorContainer');
        if (!container) return;
        if (comboDescriptionEditor) return comboDescriptionEditor;

        if (typeof window.ReveRichEditor === 'function') {
            comboDescriptionEditor = new window.ReveRichEditor({
                container: '#comboEditorContainer',
                placeholder: 'Mô tả chi tiết sự kết hợp món ăn và thức uống, lý do nên chọn combo...',
                minHeight: '140px',
                maxHeight: '220px',
                syncTextareaId: 'comboFormDescVi',
                onChange: (html) => {
                    const descEl = document.getElementById('comboFormDescVi');
                    if (descEl) descEl.value = html;
                }
            });
        }
        return comboDescriptionEditor;
    }

    function updateProductStockReadonlyDisplay(stockQty, category, customUnit = '', isNewMode = false) {
        const hiddenInput = document.getElementById('prodFormStock');
        const displayInput = document.getElementById('prodFormStockDisplay');
        const qtyNum = Number(stockQty) || 0;
        const unit = (customUnit && customUnit.trim()) ? customUnit.trim() : getProductUnit(category);
        if (hiddenInput) hiddenInput.value = qtyNum;
        if (displayInput) {
            displayInput.value = (isNewMode && qtyNum === 0) ? '0 (Chưa nhập kho)' : `${qtyNum} ${unit}`;
        }
    }

    async function populateCategoryDropdowns() {
        try {
            const categories = await ReveAdminAPI.getCategories({});
            if (!Array.isArray(categories) || categories.length === 0) return;

            const filterSel = document.getElementById('filterProductCategory');
            if (filterSel) {
                const prevFilter = filterSel.value || 'all';
                filterSel.innerHTML = `<option value="all">Tất cả danh mục</option>` + categories.map(c =>
                    `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`
                ).join('');
                filterSel.value = categories.some(c => c.slug === prevFilter) ? prevFilter : 'all';
            }

            const formSel = document.getElementById('prodFormCategory');
            if (formSel) {
                const prevForm = formSel.value;
                formSel.innerHTML = categories.map(c =>
                    `<option value="${escapeHtml(c.slug)}">${escapeHtml(c.name)}</option>`
                ).join('');
                if (prevForm && categories.some(c => c.slug === prevForm)) {
                    formSel.value = prevForm;
                }
            }
        } catch (err) {
            console.warn('Không thể đồng bộ dropdown danh mục:', err);
        }
    }

    // --- TAB 1: QUẢN LÝ SẢN PHẨM ---
    async function loadProducts() {
        try {
            await populateCategoryDropdowns();
            const search = document.getElementById('searchProductsInput')?.value || '';
            const category = document.getElementById('filterProductCategory')?.value || 'all';
            const status = document.getElementById('filterProductStatus')?.value || 'all';
            const sort = document.getElementById('sortProductsSelect')?.value || 'newest';

            const products = await ReveAdminAPI.getProducts({ search, category, status, sort });
            state.lastFilteredProducts = products;

            // Cập nhật số lượng trên badge tab bằng tổng thực tế (FE-05B.4: Không phụ thuộc bộ lọc)
            renderProductsTable(products);
            await updateProductModuleBadges();
            updateProductsStickyOffsets();
        } catch (e) {
            console.error('Lỗi tải sản phẩm:', e);
            showToast('Không thể tải sản phẩm: ' + e.message, 'error');
        }
    }

    function renderProductsTable(products) {
        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        if (!products || products.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state"><i class="fa-solid fa-mug-saucer empty-icon"></i><p>Không có sản phẩm nào phù hợp với bộ lọc hiện tại.</p></td></tr>`;
            const countEl = document.getElementById('productsCountSummary');
            if (countEl) countEl.textContent = 'Hiển thị 0 trên tổng 0 sản phẩm';
            renderProductsPagination(0);
            return;
        }

        // Xử lý phân trang
        const totalItems = products.length;
        const pageSize = state.productsPageSize || 20;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        if (state.productsCurrentPage > totalPages) state.productsCurrentPage = totalPages;
        if (state.productsCurrentPage < 1) state.productsCurrentPage = 1;

        const startIndex = (state.productsCurrentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, totalItems);
        const pagedProducts = products.slice(startIndex, endIndex);

        const countEl = document.getElementById('productsCountSummary');
        if (countEl) {
            countEl.textContent = `Hiển thị ${startIndex + 1} - ${endIndex} trên tổng ${totalItems} sản phẩm`;
        }

        renderProductsPagination(totalPages);

        tbody.innerHTML = pagedProducts.map(p => {
            // Định dạng trạng thái chuẩn 4 trạng thái
            let statusBadge = '<span class="badge-status-active">Đang bán</span>';
            if (p.status === 'OUT_OF_STOCK') {
                statusBadge = '<span class="badge-status-out-of-stock">Tạm hết hàng</span>';
            } else if (p.status === 'INACTIVE') {
                statusBadge = '<span class="badge-status-inactive">Ngừng bán</span>';
            } else if (p.status === 'DRAFT') {
                statusBadge = '<span class="badge-status-draft">Bản nháp</span>';
            }

            // Định dạng giá bán (khoảng giá nếu có size)
            let priceDisplay = formatCurrency(p.basePrice);
            if (p.isDrink && p.sizes && p.sizes.length > 1) {
                const prices = p.sizes.map(s => Number(s.price) || p.basePrice);
                const minPrice = Math.min(...prices);
                const maxPrice = Math.max(...prices);
                if (minPrice !== maxPrice) {
                    priceDisplay = `${formatCurrency(minPrice)} - ${formatCurrency(maxPrice)}`;
                }
            }

            // Giá vốn COGS (FE-05B.2: Ghi rõ ước tính nếu là định mức)
            const costPriceVal = Number(p.costPrice) || Math.round(p.basePrice * 0.42);
            const costDisplay = `${formatCurrency(costPriceVal)} ${p.costEstimated ? '<span class="est-tag" title="Giá vốn định mức ước tính">(Ước tính)</span>' : ''}`;

            // Biên lợi nhuận gộp (%) theo vi-VN
            const margin = Number(p.grossMargin !== undefined ? p.grossMargin : Math.round((((p.basePrice - costPriceVal) / p.basePrice) * 100) * 10) / 10);
            let marginBadgeClass = 'margin-badge good';
            if (margin < 30) {
                marginBadgeClass = 'margin-badge low';
            } else if (margin < 40) {
                marginBadgeClass = 'margin-badge warning';
            }

            // Tồn kho hiển thị theo đơn vị hàng hóa phù hợp (FE-05B.1)
            const stockQty = Number(p.stockQuantity) || 0;
            const unit = p.unit || getProductUnit(p.category);
            const stockDisplay = stockQty === 0
                ? '<span style="color:#C62828; font-weight:700;">Hết hàng</span>'
                : `<span style="font-weight:600; ${stockQty <= 10 ? 'color:#E65100;' : ''}">${stockQty} ${escapeHtml(unit)}</span>`;

            const imgSrc = resolveAdminImageUrl((p.images && p.images[0]) || p.image || '');

            return `
                <tr>
                    <td>
                        <div class="product-item-cell">
                            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" class="product-thumb-img" onerror="this.src='/assets/Reve_logo.png'">
                            <div class="product-info-wrap">
                                <div class="product-item-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
                                <div class="product-item-sku">${escapeHtml(p.sku || `REV-PRD-${String(p.id).padStart(3, '0')}`)}</div>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span style="font-size: 12.5px; font-weight: 500; color: #4E342E;">
                            ${escapeHtml(p.categoryName || getCategoryName(p.category) || p.category)}
                        </span>
                    </td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-text);">
                        ${priceDisplay}
                    </td>
                    <td style="text-align: right;">
                        ${costDisplay}
                    </td>
                    <td style="text-align: center;">
                        <span class="${marginBadgeClass}" title="Biên lợi nhuận gộp: ${formatPercentageVi(margin)}${p.costEstimated ? ' (Ước tính)' : ''}">${formatPercentageVi(margin)}</span>
                    </td>
                    <td style="text-align: center;">
                        ${stockDisplay}
                    </td>
                    <td style="text-align: center;">
                        ${statusBadge}
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa sản phẩm" onclick="ReveAdminApp.editProduct(${p.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="${p.status === 'ACTIVE' ? 'Chuyển sang Tạm hết hàng' : 'Bật lại Đang bán'}" onclick="ReveAdminApp.toggleProductStatus(${p.id})" style="color: ${p.status === 'ACTIVE' ? '#2E7D32' : '#C62828'};">
                            <i class="fa-solid ${p.status === 'ACTIVE' ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa sản phẩm" onclick="ReveAdminApp.promptDeleteProduct(${p.id}, '${escapeHtml(p.name)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderProductsPagination(totalPages) {
        const container = document.getElementById('productsPaginationButtons');
        if (!container) return;
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = '';
        html += `<button type="button" class="btn-page ${state.productsCurrentPage === 1 ? 'disabled' : ''}" onclick="ReveAdminApp.goToProductsPage(${state.productsCurrentPage - 1})" ${state.productsCurrentPage === 1 ? 'disabled' : ''}><i class="fa-solid fa-angle-left"></i></button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= state.productsCurrentPage - 1 && i <= state.productsCurrentPage + 1)) {
                html += `<button type="button" class="btn-page ${i === state.productsCurrentPage ? 'active' : ''}" onclick="ReveAdminApp.goToProductsPage(${i})">${i}</button>`;
            } else if (i === state.productsCurrentPage - 2 || i === state.productsCurrentPage + 2) {
                html += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        html += `<button type="button" class="btn-page ${state.productsCurrentPage === totalPages ? 'disabled' : ''}" onclick="ReveAdminApp.goToProductsPage(${state.productsCurrentPage + 1})" ${state.productsCurrentPage === totalPages ? 'disabled' : ''}><i class="fa-solid fa-angle-right"></i></button>`;
        container.innerHTML = html;
    }

    function goToProductsPage(page) {
        state.productsCurrentPage = page;
        renderProductsTable(state.lastFilteredProducts);
    }

    function resetProductFilters() {
        const sIn = document.getElementById('searchProductsInput');
        const cSel = document.getElementById('filterProductCategory');
        const stSel = document.getElementById('filterProductStatus');
        const sortSel = document.getElementById('sortProductsSelect');
        if (sIn) sIn.value = '';
        if (cSel) cSel.value = 'all';
        if (stSel) stSel.value = 'all';
        if (sortSel) sortSel.value = 'newest';
        state.productsCurrentPage = 1;
        loadProducts();
    }

    function resetCategoryFilters() {
        const s = document.getElementById('searchCategoryInput');
        const st = document.getElementById('filterCategoryStatus');
        if (s) s.value = '';
        if (st) st.value = 'all';
        loadCategories();
    }

    function resetToppingFilters() {
        const s = document.getElementById('searchToppingInput');
        const st = document.getElementById('filterToppingStatus');
        if (s) s.value = '';
        if (st) st.value = 'all';
        loadToppings();
    }

    async function exportProductsExcel() {
        try {
            const categorySelect = document.getElementById('filterProductCategory');
            const statusSelect = document.getElementById('filterProductStatus');
            const searchInput = document.getElementById('searchProductsInput');

            const filterInfo = {
                category: categorySelect?.value || 'all',
                categoryName: categorySelect?.options[categorySelect.selectedIndex]?.text || 'Tất cả danh mục',
                status: statusSelect?.value || 'all',
                statusName: statusSelect?.options[statusSelect.selectedIndex]?.text || 'Tất cả trạng thái',
                search: searchInput?.value || ''
            };

            await ReveAdminAPI.exportProductsToExcel(state.lastFilteredProducts || [], filterInfo);
            showToast('Đã xuất file Excel danh sách sản phẩm thành công!', 'success');
        } catch (e) {
            console.error('Lỗi xuất Excel sản phẩm:', e);
            showToast('Lỗi xuất Excel: ' + e.message, 'error');
        }
    }

    // ========================================================
    // BỘ SOẠN THẢO MÔ TẢ SẢN PHẨM (FE-05B.5 - REVE RICH TEXT)
    // ========================================================
    let productDescriptionEditor = null;
    function initProductDescriptionEditor() {
        const container = document.getElementById('prodEditorContainer');
        if (!container) return;
        if (productDescriptionEditor) return productDescriptionEditor;

        if (typeof window.ReveRichEditor === 'function') {
            productDescriptionEditor = new window.ReveRichEditor({
                container: '#prodEditorContainer',
                placeholder: 'Nhập mô tả chi tiết hương vị, thành phần nguyên liệu, câu chuyện món...',
                minHeight: '200px',
                maxHeight: '250px',
                syncTextareaId: 'prodFormDesc',
                onChange: (html) => {
                    const descEl = document.getElementById('prodFormDesc');
                    if (descEl) descEl.value = html;
                }
            });
        }
        return productDescriptionEditor;
    }

    // Modal Thêm Sản Phẩm Mới (FE-05B.2, FE-05B.5 & FE-05B.6)
    async function openAddProductModal() {
        await populateCategoryDropdowns();
        initSharedImagePickers();

        document.getElementById('productModalTitle').textContent = 'Thêm sản phẩm';
        const sub = document.getElementById('productModalSubtitle');
        if (sub) { sub.textContent = ''; sub.style.display = 'none'; }
        document.getElementById('formProduct').reset();
        document.getElementById('prodFormId').value = '';
        document.getElementById('prodFormName').value = '';
        document.getElementById('prodFormSku').value = '';
        document.getElementById('prodFormCostEstimated').checked = true;

        // Reset bộ soạn thảo mô tả phong cách Zalo
        if (!productDescriptionEditor) {
            initProductDescriptionEditor();
        }
        if (productDescriptionEditor) {
            productDescriptionEditor.clear();
        }
        const descTextarea = document.getElementById('prodFormDesc');
        if (descTextarea) descTextarea.value = '';

        // Giá bán & Giá vốn để trống theo yêu cầu FE-05B.2 & FE-05B.6
        document.getElementById('prodFormPrice').value = '';
        document.getElementById('prodFormCostPrice').value = '';
        // Mặc định trạng thái Bản nháp (DRAFT) cho món mới
        document.getElementById('prodFormStatus').value = 'DRAFT';
        const catSel = document.getElementById('prodFormCategory');
        if (catSel) {
            const hasCaphe = Array.from(catSel.options).some(o => o.value === 'ca-phe');
            catSel.value = hasCaphe ? 'ca-phe' : (catSel.options[0]?.value || 'ca-phe');
        }
        updateProductStockReadonlyDisplay(0, catSel?.value || 'ca-phe', '', true);
        productImageController?.setInitial('');

        // Reset radio size mặc định về Size M
        const radM = document.getElementById('sizeDefault_M');
        if (radM) radM.checked = true;

        // Size S, M, L để trống giá bán và giá vốn
        const cbS = document.getElementById('sizeActive_S'); if (cbS) cbS.checked = true;
        const pS = document.getElementById('sizePrice_S'); if (pS) pS.value = '';
        const cS = document.getElementById('sizeCost_S'); if (cS) cS.value = '';

        const cbM = document.getElementById('sizeActive_M'); if (cbM) cbM.checked = true;
        const pM = document.getElementById('sizePrice_M'); if (pM) pM.value = '';
        const cM = document.getElementById('sizeCost_M'); if (cM) cM.value = '';

        const cbL = document.getElementById('sizeActive_L'); if (cbL) cbL.checked = true;
        const pL = document.getElementById('sizePrice_L'); if (pL) pL.value = '';
        const cL = document.getElementById('sizeCost_L'); if (cL) cL.value = '';

        document.getElementById('prodDrinkOptionsContainer').style.display = 'block';
        document.getElementById('prodNonDrinkNotice').style.display = 'none';

        const specInput = document.getElementById('prodFormSpecification');
        if (specInput) specInput.value = '';
        const unitInput = document.getElementById('prodFormUnit');
        if (unitInput) unitInput.value = '';

        // Tùy chọn đường đá
        const sugarMaster = document.getElementById('prodFormHasSugar');
        if (sugarMaster) sugarMaster.checked = true;
        document.querySelectorAll('.sugar-opt-cb').forEach(cb => { cb.checked = true; cb.disabled = false; });

        const iceMaster = document.getElementById('prodFormHasIce');
        if (iceMaster) iceMaster.checked = true;
        document.querySelectorAll('.ice-opt-cb').forEach(cb => { cb.checked = true; cb.disabled = false; });

        // Nạp danh sách topping (mặc định để trống)
        await renderProductToppingsChecklist([]);

        // Nút submit chuẩn hóa
        const submitBtn = document.getElementById('btnSubmitProductForm');
        if (submitBtn) {
            const span = submitBtn.querySelector('span');
            if (span) span.textContent = 'Lưu sản phẩm';
        }

        calculateProductFormMargins();
        const skuSec = document.getElementById('prodSkuSection');
        if (skuSec) skuSec.style.display = 'none';
        openModal('modalProductForm');
    }

    // Modal Chỉnh Sửa Sản Phẩm (FE-05B.2, FE-05B.5 & FE-05B.6: Dùng chung form, bảo toàn dữ liệu & tồn kho)
    async function editProduct(id) {
        try {
            await populateCategoryDropdowns();
            initSharedImagePickers();
            const product = await ReveAdminAPI.getProductById(id);
            if (!product) throw new Error('Không tìm thấy sản phẩm.');

            document.getElementById('productModalTitle').textContent = `Chỉnh sửa: ${product.name}`;
            const sub = document.getElementById('productModalSubtitle');
            if (sub) { sub.textContent = ''; sub.style.display = 'none'; }
            document.getElementById('formProduct').reset();
            document.getElementById('prodFormId').value = product.id;
            document.getElementById('prodFormName').value = product.name;
            document.getElementById('prodFormSku').value = product.sku || '';
            document.getElementById('prodFormCategory').value = product.category || 'ca-phe';
            document.getElementById('prodFormStatus').value = product.status || 'ACTIVE';
            document.getElementById('prodFormPrice').value = product.basePrice !== undefined ? product.basePrice : '';
            document.getElementById('prodFormCostPrice').value = product.costPrice !== undefined ? product.costPrice : '';
            document.getElementById('prodFormCostEstimated').checked = Boolean(product.costEstimated);
            
            // Đồng bộ số lượng tồn kho và đơn vị tính dạng trường chỉ đọc tinh gọn (FE-05B.5)
            const unit = product.unit || getProductUnit(product.category);
            const stockQty = Number(product.stockQuantity) || 0;
            updateProductStockReadonlyDisplay(stockQty, product.category, unit, false);
            
            const prodDesc = product.description || '';
            document.getElementById('prodFormDesc').value = prodDesc;
            if (!productDescriptionEditor) {
                initProductDescriptionEditor();
            }
            if (productDescriptionEditor) {
                productDescriptionEditor.setHtml(prodDesc);
            }

            const imgUrl = (product.images && product.images[0]) || product.image || '';
            productImageController?.setInitial(imgUrl);

            const isDrink = product.category === 'ca-phe' || product.category === 'tra';
            document.getElementById('prodDrinkOptionsContainer').style.display = isDrink ? 'block' : 'none';
            document.getElementById('prodNonDrinkNotice').style.display = isDrink ? 'none' : 'flex';

            if (isDrink) {
                const sizes = product.sizes || [];
                const sizeS = sizes.find(s => s.id === 'S');
                const sizeM = sizes.find(s => s.id === 'M');
                const sizeL = sizes.find(s => s.id === 'L');

                // Chọn size mặc định linh hoạt (FE-05B.2: Không bắt buộc size M)
                let defaultSize = product.defaultSize || 'M';
                if (!sizes.some(s => s.id === defaultSize)) {
                    defaultSize = sizes.length > 0 ? sizes[0].id : 'M';
                }
                const radDef = document.getElementById(`sizeDefault_${defaultSize}`);
                if (radDef) radDef.checked = true;

                // Size S
                const cbS = document.getElementById('sizeActive_S');
                if (cbS) cbS.checked = Boolean(sizeS);
                const pS = document.getElementById('sizePrice_S');
                if (pS) pS.value = (sizeS && sizeS.price !== undefined) ? sizeS.price : '';
                const cS = document.getElementById('sizeCost_S');
                if (cS) cS.value = (sizeS && sizeS.costPrice !== undefined) ? sizeS.costPrice : '';

                // Size M
                const cbM = document.getElementById('sizeActive_M');
                if (cbM) cbM.checked = Boolean(sizeM || sizes.length === 0);
                const pM = document.getElementById('sizePrice_M');
                if (pM) pM.value = sizeM ? sizeM.price : (defaultSize === 'M' ? (product.basePrice || '') : '');
                const cM = document.getElementById('sizeCost_M');
                if (cM) cM.value = sizeM ? sizeM.costPrice : (defaultSize === 'M' ? (product.costPrice || '') : '');

                // Size L
                const cbL = document.getElementById('sizeActive_L');
                if (cbL) cbL.checked = Boolean(sizeL);
                const pL = document.getElementById('sizePrice_L');
                if (pL) pL.value = (sizeL && sizeL.price !== undefined) ? sizeL.price : '';
                const cL = document.getElementById('sizeCost_L');
                if (cL) cL.value = (sizeL && sizeL.costPrice !== undefined) ? sizeL.costPrice : '';

                // Đường & Đá
                const hasSugar = product.allowedSugar === undefined || (Array.isArray(product.allowedSugar) && product.allowedSugar.length > 0);
                const sugarMaster = document.getElementById('prodFormHasSugar');
                if (sugarMaster) sugarMaster.checked = hasSugar;
                document.querySelectorAll('.sugar-opt-cb').forEach(cb => {
                    cb.disabled = !hasSugar;
                    cb.checked = hasSugar && (!product.allowedSugar || product.allowedSugar.includes(cb.value));
                });

                const hasIce = product.allowedIce === undefined || (Array.isArray(product.allowedIce) && product.allowedIce.length > 0);
                const iceMaster = document.getElementById('prodFormHasIce');
                if (iceMaster) iceMaster.checked = hasIce;
                document.querySelectorAll('.ice-opt-cb').forEach(cb => {
                    cb.disabled = !hasIce;
                    cb.checked = hasIce && (!product.allowedIce || product.allowedIce.includes(cb.value));
                });
            } else {
                // Hiển thị và cho phép chỉnh sửa biến thể / quy cách sản phẩm đóng gói (FE-05B.2)
                const specVal = product.specification || (product.category === 'bot-matcha' ? '100g' : (product.category === 'ca-phe-dong-goi' ? '250g' : (product.category === 'phu-kien-reve' ? '500ml' : '1 cái')));
                const unitVal = product.unit || unit;
                const specEl = document.getElementById('prodPackagedSpecText');
                const unitEl = document.getElementById('prodPackagedUnitText');
                if (specEl) specEl.textContent = specVal;
                if (unitEl) unitEl.textContent = unitVal;
                const specInput = document.getElementById('prodFormSpecification');
                if (specInput) specInput.value = product.specification || specVal;
                const unitInput = document.getElementById('prodFormUnit');
                if (unitInput) unitInput.value = product.unit || unitVal;
            }

            await renderProductToppingsChecklist(product.allowedToppings || []);

            calculateProductFormMargins();
            await loadProductSkusSection(product.id);
            openModal('modalProductForm');
        } catch (e) {
            showToast('Lỗi xem sản phẩm: ' + e.message, 'error');
        }
    }

    // FE-INT-03A.2B: Quản lý biến thể SKU sản phẩm trong Modal Chi tiết / Chỉnh sửa
    let _currentProductSkus = [];
    let _skuMutationInFlight = false;

    function _canEditCatalogSku() {
        return typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'CATALOG', 'edit');
    }

    async function loadProductSkusSection(productId) {
        const sec = document.getElementById('prodSkuSection');
        const tbody = document.getElementById('prodSkuTableBody');
        const editorForm = document.getElementById('prodSkuEditorForm');
        if (!sec || !tbody) return;
        if (!productId || typeof ReveAdminAPI.getProductSkus !== 'function') {
            sec.style.display = 'none';
            return;
        }
        sec.style.display = 'block';
        if (editorForm) editorForm.style.display = _canEditCatalogSku() ? 'grid' : 'none';
        resetProductSkuForm();
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #888;">Đang tải biến thể SKU...</td></tr>';
        try {
            const rows = await ReveAdminAPI.getProductSkus(productId);
            _currentProductSkus = Array.isArray(rows) ? rows : [];
            renderProductSkusTable(_currentProductSkus);
        } catch (err) {
            _currentProductSkus = [];
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #C62828;">Không thể tải danh sách SKU: ${escapeHtml(err.message || 'Lỗi API')}</td></tr>`;
        }
    }

    function renderProductSkusTable(skus) {
        const tbody = document.getElementById('prodSkuTableBody');
        const badge = document.getElementById('prodSkuCountBadge');
        if (badge) badge.textContent = `${(skus || []).length} SKU`;
        if (!tbody) return;
        if (!skus || skus.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #888;">Chưa có biến thể SKU nào cho sản phẩm này.</td></tr>';
            return;
        }
        const canEdit = _canEditCatalogSku();
        tbody.innerHTML = skus.map(s => {
            const active = s.is_active !== false;
            const statusHtml = active
                ? '<span class="badge-status badge-completed">Đang bán</span>'
                : '<span class="badge-status badge-cancelled">Tạm ngưng</span>';
            const actionsHtml = canEdit
                ? `<button type="button" class="btn-icon" title="Chỉnh sửa SKU" onclick="ReveAdminApp.editProductSkuRow(${s.id})"><i class="fa-solid fa-pen"></i></button>
                   <button type="button" class="btn-icon" title="${active ? 'Ngưng bán SKU' : 'Kích hoạt SKU'}" onclick="ReveAdminApp.toggleProductSkuActive(${s.id}, ${!active})"><i class="fa-solid fa-power-off"></i></button>`
                : '<span style="color:#999;">Chỉ xem</span>';
            return `<tr>
                <td><strong style="font-family: monospace; color: var(--color-primary, #8C292E);">${escapeHtml(s.sku_code)}</strong></td>
                <td>${escapeHtml(s.sku_type || 'STANDARD')}</td>
                <td>${escapeHtml(s.display_label || '')}</td>
                <td>${escapeHtml(s.size_code || '—')}</td>
                <td>${statusHtml}</td>
                <td style="text-align: right; white-space: nowrap;">${actionsHtml}</td>
            </tr>`;
        }).join('');
    }

    function resetProductSkuForm() {
        const editId = document.getElementById('prodSkuEditId');
        const codeIn = document.getElementById('prodSkuCodeInput');
        const typeSel = document.getElementById('prodSkuTypeSelect');
        const lblIn = document.getElementById('prodSkuLabelInput');
        const sizeIn = document.getElementById('prodSkuSizeInput');
        const saveBtn = document.getElementById('btnSaveProductSku');
        const resetBtn = document.getElementById('btnResetProductSku');
        if (editId) editId.value = '';
        if (codeIn) { codeIn.value = ''; codeIn.disabled = false; }
        if (typeSel) typeSel.value = 'DRINK_SIZE';
        if (lblIn) lblIn.value = '';
        if (sizeIn) sizeIn.value = '';
        if (saveBtn) saveBtn.textContent = 'Thêm SKU';
        if (resetBtn) resetBtn.style.display = 'none';
    }

    function editProductSkuRow(skuId) {
        const sku = _currentProductSkus.find(s => Number(s.id) === Number(skuId));
        if (!sku) return;
        const editId = document.getElementById('prodSkuEditId');
        const codeIn = document.getElementById('prodSkuCodeInput');
        const typeSel = document.getElementById('prodSkuTypeSelect');
        const lblIn = document.getElementById('prodSkuLabelInput');
        const sizeIn = document.getElementById('prodSkuSizeInput');
        const saveBtn = document.getElementById('btnSaveProductSku');
        const resetBtn = document.getElementById('btnResetProductSku');
        if (editId) editId.value = String(sku.id);
        if (codeIn) { codeIn.value = sku.sku_code || ''; codeIn.disabled = true; }
        if (typeSel) typeSel.value = sku.sku_type || 'STANDARD';
        if (lblIn) lblIn.value = sku.display_label || '';
        if (sizeIn) sizeIn.value = sku.size_code || '';
        if (saveBtn) saveBtn.textContent = 'Cập nhật SKU';
        if (resetBtn) resetBtn.style.display = 'inline-block';
    }

    async function saveProductSku() {
        if (_skuMutationInFlight) return;
        if (!_canEditCatalogSku()) {
            showToast('Bạn không có quyền chỉnh sửa biến thể SKU (CATALOG.EDIT).', 'error');
            return;
        }
        const productId = document.getElementById('prodFormId')?.value;
        if (!productId) {
            showToast('Vui lòng lưu sản phẩm trước khi thêm biến thể SKU.', 'warning');
            return;
        }
        const editSkuId = document.getElementById('prodSkuEditId')?.value;
        const skuCode = (document.getElementById('prodSkuCodeInput')?.value || '').trim().toUpperCase();
        const skuType = (document.getElementById('prodSkuTypeSelect')?.value || 'STANDARD').trim().toUpperCase();
        const displayLabel = (document.getElementById('prodSkuLabelInput')?.value || '').trim();
        const sizeCode = (document.getElementById('prodSkuSizeInput')?.value || '').trim();

        if (!editSkuId && !skuCode) {
            showToast('Vui lòng nhập Mã SKU.', 'warning');
            return;
        }
        if (!displayLabel) {
            showToast('Vui lòng nhập Nhãn hiển thị SKU.', 'warning');
            return;
        }

        const saveBtn = document.getElementById('btnSaveProductSku');
        _skuMutationInFlight = true;
        if (saveBtn) saveBtn.disabled = true;
        try {
            if (editSkuId) {
                await ReveAdminAPI.updateProductSku(Number(editSkuId), {
                    productId: Number(productId),
                    skuType,
                    displayLabel,
                    sizeCode: sizeCode || null
                });
                showToast('Đã cập nhật biến thể SKU thành công!', 'success');
            } else {
                await ReveAdminAPI.createProductSku(Number(productId), {
                    skuCode,
                    skuType,
                    displayLabel,
                    sizeCode: sizeCode || null
                });
                showToast(`Đã tạo SKU ${skuCode} thành công!`, 'success');
            }
            await loadProductSkusSection(productId);
        } catch (err) {
            showToast('Lỗi lưu SKU: ' + (err.message || 'Không thể lưu biến thể SKU.'), 'error');
        } finally {
            _skuMutationInFlight = false;
            if (saveBtn) saveBtn.disabled = false;
        }
    }

    async function toggleProductSkuActive(skuId, nextActive) {
        if (_skuMutationInFlight || !_canEditCatalogSku()) return;
        const productId = document.getElementById('prodFormId')?.value;
        _skuMutationInFlight = true;
        try {
            await ReveAdminAPI.updateProductSku(Number(skuId), {
                productId: productId ? Number(productId) : undefined,
                isActive: Boolean(nextActive)
            });
            showToast('Đã cập nhật trạng thái SKU.', 'success');
            if (productId) await loadProductSkusSection(productId);
        } catch (err) {
            showToast('Lỗi cập nhật SKU: ' + err.message, 'error');
        } finally {
            _skuMutationInFlight = false;
        }
    }

    // Tính toán biên lợi nhuận thời gian thực trong Modal (FE-05B.2: Phân biệt rõ dữ liệu rỗng, 0, âm & vi-VN)
    function calculateProductFormMargins() {
        const priceInput = document.getElementById('prodFormPrice');
        const costInput = document.getElementById('prodFormCostPrice');
        const priceRaw = priceInput ? priceInput.value.trim() : '';
        const costRaw = costInput ? costInput.value.trim() : '';

        const profitEl = document.getElementById('prodCalcGrossProfit');
        const marginEl = document.getElementById('prodCalcGrossMargin');
        const badgeEl = document.getElementById('prodCalcMarginBadge');
        const warningBanner = document.getElementById('prodMarginWarningBanner');
        const errorBanner = document.getElementById('prodPriceErrorBanner');
        const submitBtn = document.getElementById('btnSubmitProductForm');
        const isEstimated = Boolean(document.getElementById('prodFormCostEstimated')?.checked);

        // Trường hợp 1: Form chưa nhập đủ dữ liệu (rỗng) -> Trạng thái "Chờ nhập thông tin"
        if (priceRaw === '' || costRaw === '') {
            if (profitEl) profitEl.textContent = '--';
            if (marginEl) marginEl.textContent = '--';
            if (badgeEl) {
                badgeEl.textContent = 'Chờ nhập thông tin';
                badgeEl.className = 'margin-status-badge neutral';
            }
            if (errorBanner) errorBanner.style.display = 'none';
            if (warningBanner) warningBanner.style.display = 'none';
            if (submitBtn) submitBtn.disabled = true;
        } else {
            const price = Number(priceRaw);
            const cost = Number(costRaw);

            // Trường hợp 2: Số không hợp lệ hoặc <= 0
            if (isNaN(price) || isNaN(cost) || price <= 0 || cost <= 0) {
                if (profitEl) profitEl.textContent = '--';
                if (marginEl) marginEl.textContent = '--';
                if (badgeEl) {
                    badgeEl.textContent = 'Không hợp lệ';
                    badgeEl.className = 'margin-status-badge low';
                }
                if (errorBanner) {
                    errorBanner.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i><span>Giá bán và giá vốn phải là số dương hợp lệ lớn hơn 0đ.</span>';
                    errorBanner.style.display = 'flex';
                }
                if (warningBanner) warningBanner.style.display = 'none';
                if (submitBtn) submitBtn.disabled = true;
            }
            // Trường hợp 3: Giá bán <= Giá vốn (Lỗ vốn)
            else if (price <= cost) {
                const profit = price - cost;
                const margin = Math.round(((profit / price) * 100) * 10) / 10;
                if (profitEl) profitEl.textContent = formatCurrency(profit);
                if (marginEl) marginEl.textContent = formatPercentageVi(margin);
                if (badgeEl) {
                    badgeEl.textContent = 'Lỗ vốn / Không hợp lệ';
                    badgeEl.className = 'margin-status-badge low';
                }
                if (errorBanner) {
                    errorBanner.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i><span>Lỗi định giá không hợp lệ: Giá bán phải lớn hơn giá vốn.</span>';
                    errorBanner.style.display = 'flex';
                }
                if (warningBanner) warningBanner.style.display = 'none';
                if (submitBtn) submitBtn.disabled = true;
            }
            // Trường hợp 4: Giá bán > Giá vốn (Hợp lệ)
            else {
                const profit = price - cost;
                const margin = Math.round(((profit / price) * 100) * 10) / 10;
                if (profitEl) profitEl.textContent = formatCurrency(profit);
                if (marginEl) marginEl.textContent = formatPercentageVi(margin);
                if (errorBanner) errorBanner.style.display = 'none';
                if (submitBtn) submitBtn.disabled = false;

                const estBadge = isEstimated ? ' (Ước tính)' : '';
                if (margin < 30) {
                    if (warningBanner) warningBanner.style.display = 'flex';
                    if (badgeEl) {
                        badgeEl.textContent = `Thấp${estBadge}`;
                        badgeEl.className = 'margin-status-badge low';
                    }
                } else {
                    if (warningBanner) warningBanner.style.display = 'none';
                    if (badgeEl) {
                        badgeEl.textContent = `Tốt${estBadge}`;
                        badgeEl.className = 'margin-status-badge good';
                    }
                }
            }
        }

        // Cập nhật ma trận Size độc lập (S, M, L) - tự tính biên LN khi nhập đủ giá hợp lệ
        ['S', 'M', 'L'].forEach(sz => {
            const pInput = document.getElementById(`sizePrice_${sz}`);
            const cInput = document.getElementById(`sizeCost_${sz}`);
            const mBadge = document.getElementById(`sizeMargin_${sz}`);
            const activeCb = document.getElementById(`sizeActive_${sz}`);

            if (pInput && cInput && mBadge) {
                const sPriceRaw = pInput.value ? pInput.value.trim() : '';
                const sCostRaw = cInput.value ? cInput.value.trim() : '';
                const isActive = activeCb ? activeCb.checked : true;

                if (!isActive) {
                    mBadge.textContent = 'Không dùng';
                    mBadge.className = 'size-margin-badge';
                    mBadge.style.opacity = '0.5';
                    pInput.disabled = true;
                    cInput.disabled = true;
                } else {
                    pInput.disabled = false;
                    cInput.disabled = false;
                    mBadge.style.opacity = '1';

                    if (sPriceRaw !== '' && sCostRaw !== '') {
                        const sPrice = Number(sPriceRaw);
                        const sCost = Number(sCostRaw);
                        if (!isNaN(sPrice) && !isNaN(sCost) && sPrice > 0 && sCost > 0) {
                            const sMargin = Math.round((((sPrice - sCost) / sPrice) * 100) * 10) / 10;
                            mBadge.textContent = formatPercentageVi(sMargin);
                            if (sPrice <= sCost) {
                                mBadge.className = 'size-margin-badge low';
                                mBadge.textContent = 'Lỗ vốn';
                            } else if (sMargin < 30) {
                                mBadge.className = 'size-margin-badge warning';
                            } else {
                                mBadge.className = 'size-margin-badge good';
                            }
                        } else {
                            mBadge.textContent = '--';
                            mBadge.className = 'size-margin-badge';
                        }
                    } else {
                        mBadge.textContent = '--';
                        mBadge.className = 'size-margin-badge';
                    }
                }
            }
        });
    }

    // Nạp checklist Topping được phép chọn cho món đồ uống
    async function renderProductToppingsChecklist(allowedToppings = []) {
        const container = document.getElementById('prodToppingsChecklist');
        if (!container) return;

        try {
            const toppings = await ReveAdminAPI.getToppings();
            if (!toppings || toppings.length === 0) {
                container.innerHTML = '<span style="font-size:12px; color:var(--color-text-muted);">Chưa có dữ liệu topping.</span>';
                return;
            }

            container.innerHTML = toppings.map(t => {
                const isChecked = Array.isArray(allowedToppings) && allowedToppings.includes(t.id);
                return `
                    <label class="checkbox-item" style="font-size:12.5px; display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                        <input type="checkbox" name="prodToppingItem" value="${t.id}" ${isChecked ? 'checked' : ''}>
                        <span>${escapeHtml(t.name)} (+${formatCurrency(t.price)})</span>
                    </label>
                `;
            }).join('');
        } catch (e) {
            container.innerHTML = '<span style="color:#C62828;">Lỗi tải danh sách topping.</span>';
        }
    }

    // Xử lý lưu sản phẩm (FE-05B.2: Không lưu giá giả định, kiểm soát giá bán > giá vốn, giữ nguyên tồn kho)
    async function handleSaveProduct(e) {
        e.preventDefault();
        try {
            const id = document.getElementById('prodFormId')?.value;
            const name = document.getElementById('prodFormName')?.value?.trim();
            const sku = document.getElementById('prodFormSku')?.value?.trim();
            const category = document.getElementById('prodFormCategory')?.value;
            const status = document.getElementById('prodFormStatus')?.value;
            const basePrice = Number(document.getElementById('prodFormPrice')?.value);
            const costPrice = Number(document.getElementById('prodFormCostPrice')?.value);
            const costEstimated = Boolean(document.getElementById('prodFormCostEstimated')?.checked);
            const stockQuantity = Number(document.getElementById('prodFormStock')?.value) || 0;
            const image = document.getElementById('prodFormImage')?.value?.trim();
            const description = productDescriptionEditor
                ? productDescriptionEditor.getHtml()
                : (document.getElementById('prodFormDesc')?.value?.trim() || '');

            if (!name) throw new Error('Vui lòng nhập tên sản phẩm.');
            if (basePrice <= 0) throw new Error('Giá bán phải lớn hơn 0đ.');
            if (costPrice <= 0) throw new Error('Giá vốn phải lớn hơn 0đ.');
            if (basePrice <= costPrice) throw new Error('Giá bán phải lớn hơn giá vốn.');

            const isDrink = category === 'ca-phe' || category === 'tra';
            let sizes = [];
            let allowedToppings = [];
            let allowedSugar = [];
            let allowedIce = [];
            let defaultSize = 'M';

            if (isDrink) {
                // Lấy default size được chọn (FE-05B.2: linh hoạt S, M, L)
                const checkedRadio = document.querySelector('input[name="defaultProductSize"]:checked');
                defaultSize = checkedRadio ? checkedRadio.value : 'M';

                // Lấy danh sách topping được chọn
                const toppingCheckboxes = document.querySelectorAll('input[name="prodToppingItem"]:checked');
                allowedToppings = Array.from(toppingCheckboxes).map(cb => cb.value);

                // Lấy tùy chọn mức đường & mức đá
                const hasSugar = document.getElementById('prodFormHasSugar')?.checked;
                allowedSugar = hasSugar ? Array.from(document.querySelectorAll('.sugar-opt-cb:checked')).map(cb => cb.value) : [];

                const hasIce = document.getElementById('prodFormHasIce')?.checked;
                allowedIce = hasIce ? Array.from(document.querySelectorAll('.ice-opt-cb:checked')).map(cb => cb.value) : [];

                const sizeDefinitions = [
                    { id: 'S', name: 'S – Nhỏ' },
                    { id: 'M', name: 'M – Vừa' },
                    { id: 'L', name: 'L – Lớn' }
                ];

                for (const def of sizeDefinitions) {
                    const isActive = document.getElementById(`sizeActive_${def.id}`)?.checked;
                    if (isActive || def.id === defaultSize) {
                        const isThisDefault = (def.id === defaultSize);
                        let sPrice = isThisDefault ? basePrice : Number(document.getElementById(`sizePrice_${def.id}`)?.value);
                        let sCost = isThisDefault ? costPrice : Number(document.getElementById(`sizeCost_${def.id}`)?.value);

                        if (!isThisDefault) {
                            if (!sPrice || sPrice <= 0) {
                                throw new Error(`Vui lòng nhập giá bán cho Size ${def.id} hoặc bỏ chọn nếu không áp dụng.`);
                            }
                            if (!sCost || sCost <= 0) {
                                throw new Error(`Vui lòng nhập giá vốn cho Size ${def.id} hoặc bỏ chọn nếu không áp dụng.`);
                            }
                            if (sPrice <= sCost) {
                                throw new Error(`Giá bán của Size ${def.id} phải lớn hơn giá vốn.`);
                            }
                        }

                        const sProfit = sPrice - sCost;
                        const sMargin = Math.round(((sProfit / sPrice) * 100) * 10) / 10;
                        sizes.push({
                            id: def.id,
                            name: def.name,
                            price: sPrice,
                            costPrice: sCost,
                            grossProfit: sProfit,
                            grossMargin: sMargin,
                            isDefault: isThisDefault
                        });
                    }
                }
            }

            const specification = document.getElementById('prodFormSpecification')?.value?.trim();
            const customUnit = document.getElementById('prodFormUnit')?.value?.trim();
            const generatedSku = sku || `REV-PRD-${id ? String(id).padStart(3, '0') : String(Date.now()).slice(-4)}`;

            const imgSub = productImageController
                ? productImageController.getSubmissionState()
                : { value: image || '', changed: true, isUnsafeUrl: false };

            if (imgSub.isUnsafeUrl) {
                throw new Error('Đường dẫn hình ảnh sản phẩm không hợp lệ hoặc không an toàn.');
            }

            await ReveAdminAPI.saveProduct({
                id: id ? Number(id) : null,
                name,
                sku: generatedSku,
                category,
                status,
                basePrice,
                costPrice,
                costEstimated,
                stockQuantity,
                images: imgSub.value ? [imgSub.value] : (id ? [] : ['/assets/Reve_logo.png']),
                imageChanged: imgSub.changed,
                description,
                isDrink,
                defaultSize,
                sizes,
                allowedToppings,
                allowedSugar,
                allowedIce,
                specification: specification || undefined,
                unit: customUnit || undefined
            });

            showToast(id ? 'Đã cập nhật thông tin sản phẩm thành công!' : 'Đã thêm sản phẩm mới vào danh mục!', 'success');
            closeModal('modalProductForm');
            loadProducts();
            loadDashboard();
        } catch (err) {
            showToast('Lỗi lưu sản phẩm: ' + err.message, 'error');
        }
    }

    // Đổi trạng thái sản phẩm
    async function toggleProductStatus(id) {
        try {
            const updated = await ReveAdminAPI.toggleProductStatus(id);
            const statusLabel = updated.status === 'ACTIVE' ? 'Đang bán' : (updated.status === 'OUT_OF_STOCK' ? 'Tạm hết hàng' : 'Ngừng bán');
            showToast(`Đã chuyển trạng thái món "${updated.name}" sang "${statusLabel}".`, 'info');
            loadProducts();
        } catch (e) {
            showToast('Lỗi cập nhật trạng thái: ' + e.message, 'error');
        }
    }

    // ========================================================
    // QUY TRÌNH KIỂM TRA & XÁC NHẬN XÓA AN TOÀN (FE-05B.5)
    // ========================================================
    function resetDeleteConfirmModalUI() {
        const titleEl = document.getElementById('deleteConfirmTitle');
        const iconWrap = document.getElementById('deleteConfirmIconWrap');
        const iconEl = document.getElementById('deleteConfirmIcon');
        const targetBox = document.getElementById('deleteConfirmTargetBox');
        const msgEl = document.getElementById('deleteConfirmMessage');
        const reasonsBox = document.getElementById('deleteBlockedReasonsBox');
        const suggestBox = document.getElementById('deleteBlockedSuggestionBox');
        const irrevWarn = document.getElementById('deleteIrreversibleWarning');
        const cancelBtn = document.getElementById('btnCancelDeleteModal');
        const altBtn = document.getElementById('btnAlternativeDeactivateAction');
        const confirmBtn = document.getElementById('btnExecuteDeleteConfirm');

        if (titleEl) {
            titleEl.textContent = 'Xác nhận xóa dữ liệu';
            titleEl.style.color = '#C62828';
        }
        if (iconWrap) {
            iconWrap.style.backgroundColor = '#FFEBEE';
            iconWrap.style.color = '#C62828';
        }
        if (iconEl) iconEl.className = 'fa-solid fa-triangle-exclamation';
        if (targetBox) { targetBox.style.display = 'none'; targetBox.innerHTML = ''; }
        if (msgEl) { msgEl.style.display = 'block'; msgEl.textContent = ''; }
        if (reasonsBox) { reasonsBox.style.display = 'none'; reasonsBox.innerHTML = ''; }
        if (suggestBox) { suggestBox.style.display = 'none'; suggestBox.innerHTML = ''; }
        if (irrevWarn) irrevWarn.style.display = 'none';
        if (cancelBtn) cancelBtn.textContent = 'Hủy bỏ';
        if (altBtn) {
            altBtn.style.display = 'none';
            altBtn.onclick = null;
        }
        if (confirmBtn) {
            confirmBtn.style.display = 'inline-flex';
            confirmBtn.disabled = false;
        }
    }

    function cancelDeleteModal() {
        const ctx = state.pendingDeleteContext;
        if (ctx && !ctx.isBlocked && ctx.entityType) {
            ReveAdminAPI.recordDeleteAudit({
                entityType: ctx.entityType,
                target: ctx.target,
                result: 'CANCELLED'
            });
            showToast(`Đã hủy thao tác xóa ${ctx.typeLabel || 'đối tượng'} "${ctx.target?.name || ''}".`, 'info');
        }
        state.pendingDeleteAction = null;
        state.pendingDeleteContext = null;
        closeModal('modalConfirmDelete');
    }

    async function openSafeDeleteFlow({ entityType, id, name, onDeleteExecute, onDeactivateExecute }) {
        try {
            const typeLabel = entityType === 'CATEGORY' ? 'danh mục' : (entityType === 'TOPPING' ? 'topping' : (entityType === 'COMBO' ? 'gói combo' : (entityType === 'BRANCH' ? 'chi nhánh' : 'sản phẩm')));
            const check = await ReveAdminAPI.checkDeleteEligibility(entityType, id);
            resetDeleteConfirmModalUI();

            const targetObj = check.target || { id, name };
            const targetBox = document.getElementById('deleteConfirmTargetBox');
            const metaId = targetObj.sku
                ? `SKU: <code>${escapeHtml(targetObj.sku)}</code>`
                : (targetObj.code ? `Mã: <code>${escapeHtml(targetObj.code)}</code>` : (targetObj.slug ? `Slug: <code>${escapeHtml(targetObj.slug)}</code>` : `Mã: <code>${escapeHtml(String(targetObj.id || id))}</code>`));
            if (targetBox) {
                targetBox.innerHTML = `<strong>Đối tượng:</strong> ${escapeHtml(targetObj.name || name)} <span style="margin-left: 8px; color: var(--color-text-muted); font-size: 12px;">(${metaId})</span>`;
                targetBox.style.display = 'block';
            }

            if (!check.canDelete) {
                // Ghi nhật ký khi bị chặn do không đủ quyền hoặc có dữ liệu phụ thuộc
                const auditResult = check.deniedReasonCode === 'PERMISSION_DENIED' ? 'DENIED_PERMISSION' : 'BLOCKED';
                ReveAdminAPI.recordDeleteAudit({
                    entityType,
                    target: targetObj,
                    result: auditResult,
                    reasons: check.reasons
                });

                const titleEl = document.getElementById('deleteConfirmTitle');
                const iconWrap = document.getElementById('deleteConfirmIconWrap');
                const iconEl = document.getElementById('deleteConfirmIcon');
                const msgEl = document.getElementById('deleteConfirmMessage');
                const reasonsBox = document.getElementById('deleteBlockedReasonsBox');
                const suggestBox = document.getElementById('deleteBlockedSuggestionBox');
                const cancelBtn = document.getElementById('btnCancelDeleteModal');
                const altBtn = document.getElementById('btnAlternativeDeactivateAction');
                const altLabel = document.getElementById('btnAlternativeDeactivateLabel');
                const confirmBtn = document.getElementById('btnExecuteDeleteConfirm');

                if (titleEl) {
                    titleEl.textContent = check.deniedReasonCode === 'PERMISSION_DENIED'
                        ? `Không đủ quyền xóa ${typeLabel}`
                        : `Không thể xóa ${typeLabel}`;
                    titleEl.style.color = '#E65100';
                }
                if (iconWrap) {
                    iconWrap.style.backgroundColor = '#FFF3E0';
                    iconWrap.style.color = '#E65100';
                }
                if (iconEl) iconEl.className = 'fa-solid fa-shield-halved';
                if (msgEl) {
                    msgEl.style.textAlign = 'left';
                    msgEl.textContent = `Không thể xóa vĩnh viễn ${typeLabel} này vì các nguyên nhân sau:`;
                }
                if (reasonsBox) {
                    reasonsBox.innerHTML = `
                        <strong><i class="fa-solid fa-circle-info"></i> Nguyên nhân chặn xóa:</strong>
                        <ul class="delete-reasons-list">
                            ${check.reasons.map(r => `<li><strong>${escapeHtml(r.title)}:</strong> ${escapeHtml(r.detail)}</li>`).join('')}
                        </ul>
                    `;
                    reasonsBox.style.display = 'block';
                }
                if (suggestBox && check.recommendations && check.recommendations.length > 0) {
                    suggestBox.innerHTML = `
                        <strong><i class="fa-solid fa-lightbulb" style="color: #E65100;"></i> Đề xuất xử lý an toàn:</strong>
                        <ul class="delete-reasons-list">
                            ${check.recommendations.map(rec => `<li>${escapeHtml(rec)}</li>`).join('')}
                        </ul>
                    `;
                    suggestBox.style.display = 'block';
                }
                if (cancelBtn) cancelBtn.textContent = 'Đóng';
                if (confirmBtn) confirmBtn.style.display = 'none';

                if (altBtn && check.suggestedStatusAction && typeof onDeactivateExecute === 'function') {
                    if (altLabel) altLabel.textContent = check.suggestedStatusAction.label;
                    altBtn.style.display = 'inline-flex';
                    altBtn.onclick = async () => {
                        altBtn.disabled = true;
                        try {
                            await onDeactivateExecute(targetObj);
                            state.pendingDeleteAction = null;
                            state.pendingDeleteContext = null;
                            closeModal('modalConfirmDelete');
                        } catch (err) {
                            showToast('Không thể cập nhật trạng thái: ' + err.message, 'error');
                        } finally {
                            altBtn.disabled = false;
                        }
                    };
                }

                state.pendingDeleteAction = null;
                state.pendingDeleteContext = { entityType, typeLabel, target: targetObj, isBlocked: true };
                openModal('modalConfirmDelete');
                return;
            }

            // Đủ điều kiện xóa -> yêu cầu người dùng xác nhận rõ ràng
            const titleEl = document.getElementById('deleteConfirmTitle');
            const msgEl = document.getElementById('deleteConfirmMessage');
            const irrevWarn = document.getElementById('deleteIrreversibleWarning');
            if (titleEl) {
                titleEl.textContent = `Xác nhận xóa ${typeLabel}`;
                titleEl.style.color = '#C62828';
            }
            if (msgEl) {
                msgEl.style.textAlign = 'left';
                msgEl.textContent = `Đã kiểm tra toàn bộ dữ liệu liên quan: ${typeLabel} "${targetObj.name}" chưa phát sinh giao dịch, không còn tồn kho và không có liên kết phụ thuộc.`;
            }
            if (irrevWarn) irrevWarn.style.display = 'block';

            state.pendingDeleteContext = { entityType, typeLabel, target: targetObj, isBlocked: false };
            state.pendingDeleteAction = async () => {
                try {
                    await onDeleteExecute(targetObj);
                } catch (e) {
                    showToast(e.message, 'error');
                }
            };
            openModal('modalConfirmDelete');
        } catch (err) {
            showToast('Không thể kiểm tra điều kiện xóa: ' + err.message, 'error');
        }
    }

    // Xóa sản phẩm (kiểm tra trước khi xác nhận xóa - FE-05B.5)
    function promptDeleteProduct(id, name) {
        return openSafeDeleteFlow({
            entityType: 'PRODUCT',
            id,
            name,
            onDeleteExecute: async () => {
                await ReveAdminAPI.deleteProduct(id);
                showToast(`Đã xóa sản phẩm "${name}" thành công!`, 'info');
                await loadProducts();
                await updateProductModuleBadges();
                loadDashboard();
            },
            onDeactivateExecute: async () => {
                await ReveAdminAPI.toggleProductStatus(id, 'INACTIVE');
                showToast(`Đã chuyển sản phẩm "${name}" sang trạng thái "Ngừng bán".`, 'info');
                await loadProducts();
            }
        });
    }

    // --- TAB 2: QUẢN LÝ DANH MỤC (FE-05B) ---
    async function loadCategories() {
        try {
            const search = document.getElementById('searchCategoryInput')?.value || '';
            const status = document.getElementById('filterCategoryStatus')?.value || 'all';

            const categories = await ReveAdminAPI.getCategories({ search, status });
            state.categoriesList = categories;

            // Cập nhật số lượng trên badge tab bằng tổng thực tế (FE-05B.4) & đồng bộ filter
            renderCategoriesTable(categories);
            await populateCategoryDropdowns();
            await updateProductModuleBadges();
            updateProductsStickyOffsets();
        } catch (e) {
            console.error('Lỗi tải danh mục:', e);
            showToast('Không thể tải danh mục: ' + e.message, 'error');
        }
    }

    function renderCategoriesTable(categories) {
        const tbody = document.getElementById('categoriesTableBody');
        if (!tbody) return;

        if (!categories || categories.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="table-empty-state"><p>Không có danh mục nào phù hợp.</p></td></tr>`;
            return;
        }

        const countSummary = document.getElementById('categoriesCountSummary');
        if (countSummary) countSummary.textContent = `Hiển thị ${categories.length} danh mục thực đơn`;

        tbody.innerHTML = categories.map((cat, idx) => {
            const statusBadge = cat.status === 'ACTIVE'
                ? '<span class="badge-status-active">Đang hiển thị</span>'
                : '<span class="badge-status-inactive">Tạm ẩn</span>';

            const iconClass = cat.icon || 'fa-tag';

            return `
                <tr>
                    <td style="text-align: center; font-weight: 700; color: #8D6E63;">${cat.displayOrder || idx + 1}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 32px; height: 32px; border-radius: 6px; background-color: var(--color-primary-light); color: var(--color-primary); display: flex; align-items: center; justify-content: center; font-size: 14px;">
                                <i class="fa-solid ${escapeHtml(iconClass)}"></i>
                            </div>
                            <div>
                                <strong style="font-size: 13.5px; color: var(--color-text);">${escapeHtml(cat.name)}</strong>
                                ${cat.description ? `<div style="font-size: 11px; color: var(--color-text-muted); max-width: 340px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(window.ReveRichEditor ? window.ReveRichEditor.toPlainText(cat.description) : cat.description)}</div>` : ''}
                            </div>
                        </div>
                    </td>
                    <td><code style="font-size: 12px; background-color: #F5F5F5; padding: 2px 6px; border-radius: 4px; color: #5D4037;">${escapeHtml(cat.slug)}</code></td>
                    <td style="text-align: center;">
                        <span style="font-weight: 700; background-color: #EFEBE9; padding: 2px 8px; border-radius: 10px; font-size: 12px; color: #4E342E;">
                            ${cat.productCount || 0} món
                        </span>
                    </td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa danh mục" onclick="ReveAdminApp.openEditCategoryModal(${cat.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa danh mục" onclick="ReveAdminApp.promptDeleteCategory(${cat.id}, '${escapeHtml(cat.name)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    let categoryDescriptionEditor = null;
    function initCategoryDescriptionEditor() {
        const container = document.getElementById('catEditorContainer');
        if (!container) return null;
        if (categoryDescriptionEditor) return categoryDescriptionEditor;
        if (typeof window.ReveRichEditor === 'function') {
            categoryDescriptionEditor = new window.ReveRichEditor({
                container: '#catEditorContainer',
                placeholder: 'Nhập mô tả chi tiết cho danh mục món...',
                minHeight: '140px',
                maxHeight: '200px',
                syncTextareaId: 'catFormDesc'
            });
        }
        return categoryDescriptionEditor;
    }

    function openAddCategoryModal() {
        document.getElementById('categoryModalTitle').textContent = 'Thêm danh mục';
        document.getElementById('formCategory').reset();
        document.getElementById('catFormId').value = '';
        document.getElementById('catFormOrder').value = (state.categoriesList?.length || 0) + 1;
        document.getElementById('catFormStatus').value = 'ACTIVE';
        try {
            const ed = initCategoryDescriptionEditor();
            if (ed) {
                ed.setReadOnly(Boolean(window.ReveAdminAccess && state.accessCtx && !ReveAdminAccess.can(state.accessCtx, 'CATALOG', 'create')));
                ed.clear();
            }
        } catch (_) {}
        openModal('modalCategoryForm');
    }

    async function openEditCategoryModal(id) {
        try {
            const cat = await ReveAdminAPI.getCategoryById(id);
            if (!cat) throw new Error('Không tìm thấy danh mục.');

            document.getElementById('categoryModalTitle').textContent = `Chỉnh sửa: ${cat.name}`;
            document.getElementById('catFormId').value = cat.id;
            document.getElementById('catFormName').value = cat.name;
            document.getElementById('catFormSlug').value = cat.slug;
            document.getElementById('catFormOrder').value = cat.displayOrder || 1;
            document.getElementById('catFormStatus').value = cat.status || 'ACTIVE';
            document.getElementById('catFormDesc').value = cat.description || '';
            const ed = initCategoryDescriptionEditor();
            if (ed) {
                ed.setReadOnly(Boolean(window.ReveAdminAccess && state.accessCtx && !ReveAdminAccess.can(state.accessCtx, 'CATALOG', 'edit')));
                ed.setHtml(cat.description || '');
            }
            openModal('modalCategoryForm');
        } catch (e) {
            showToast('Lỗi xem danh mục: ' + e.message, 'error');
        }
    }

    async function handleSaveCategory(e) {
        e.preventDefault();
        try {
            const id = document.getElementById('catFormId')?.value;
            const name = document.getElementById('catFormName')?.value?.trim();
            const slug = document.getElementById('catFormSlug')?.value?.trim();
            const displayOrder = Number(document.getElementById('catFormOrder')?.value) || 1;
            const status = document.getElementById('catFormStatus')?.value || 'ACTIVE';
            const description = categoryDescriptionEditor
                ? categoryDescriptionEditor.getHtml()
                : (document.getElementById('catFormDesc')?.value?.trim() || '');

            if (!name) throw new Error('Vui lòng nhập tên danh mục.');

            await ReveAdminAPI.saveCategory({
                id: id ? Number(id) : null,
                name,
                slug,
                displayOrder,
                status,
                description
            });

            showToast(id ? 'Cập nhật danh mục thành công!' : 'Thêm danh mục mới thành công!', 'success');
            closeModal('modalCategoryForm');
            loadCategories();
        } catch (err) {
            showToast('Lỗi lưu danh mục: ' + err.message, 'error');
        }
    }

    function promptDeleteCategory(id, name) {
        return openSafeDeleteFlow({
            entityType: 'CATEGORY',
            id,
            name,
            onDeleteExecute: async () => {
                await ReveAdminAPI.deleteCategory(id);
                showToast(`Đã xóa danh mục "${name}" thành công!`, 'info');
                await loadCategories();
                await populateCategoryDropdowns();
                await updateProductModuleBadges();
            },
            onDeactivateExecute: async () => {
                await ReveAdminAPI.toggleCategoryStatus(id, 'INACTIVE');
                showToast(`Đã chuyển danh mục "${name}" sang trạng thái "Tạm ẩn".`, 'info');
                await loadCategories();
            }
        });
    }

    // --- TAB 3: QUẢN LÝ TOPPING (FE-05B) ---
    async function loadToppings() {
        try {
            const search = document.getElementById('searchToppingInput')?.value || '';
            const status = document.getElementById('filterToppingStatus')?.value || 'all';

            const toppings = await ReveAdminAPI.getToppings({ search, status });
            state.toppingsList = toppings;

            // Cập nhật số lượng trên badge tab bằng tổng thực tế (FE-05B.4)
            renderToppingsTable(toppings);
            await updateProductModuleBadges();
            updateProductsStickyOffsets();
        } catch (e) {
            console.error('Lỗi tải topping:', e);
            showToast('Không thể tải topping: ' + e.message, 'error');
        }
    }

    function renderToppingsTable(toppings) {
        const tbody = document.getElementById('toppingsTableBody');
        if (!tbody) return;

        if (!toppings || toppings.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><p>Không có topping nào phù hợp.</p></td></tr>`;
            return;
        }

        const countSummary = document.getElementById('toppingsCountSummary');
        if (countSummary) countSummary.textContent = `Hiển thị ${toppings.length} loại topping`;

        tbody.innerHTML = toppings.map(t => {
            const price = Number(t.price) || 0;
            const cost = Number(t.costPrice) || Math.round(price * 0.38);
            const margin = Number(t.grossMargin !== undefined ? t.grossMargin : Math.round((((price - cost) / price) * 100) * 10) / 10);

            const statusBadge = t.status === 'ACTIVE'
                ? '<span class="badge-status-active">Đang phục vụ</span>'
                : '<span class="badge-status-inactive">Tạm ngưng</span>';

            const imgSrc = resolveAdminImageUrl(t.image || 'assets/images/products/topping/tran-chau-den.png');

            return `
                <tr>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(t.name)}" style="width: 36px; height: 36px; border-radius: 4px; object-fit: cover; border: 1px solid var(--color-border);" onerror="this.src='/assets/Reve_logo.png'">
                            <strong style="font-size: 13.5px; color: var(--color-text);">${escapeHtml(t.name)}</strong>
                        </div>
                    </td>
                    <td><code style="font-size: 12px; color: #5D4037;">${escapeHtml(t.id)}</code></td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-text);">${formatCurrency(price)}</td>
                    <td style="text-align: right; color: var(--color-text-muted);">${formatCurrency(cost)} <span class="est-tag">(Ước tính)</span></td>
                    <td style="text-align: center;">
                        <span class="margin-badge good">${formatPercentageVi(margin)}</span>
                    </td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa topping" onclick="ReveAdminApp.openEditToppingModal('${escapeHtml(t.id)}')">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="${t.status === 'ACTIVE' ? 'Tạm ngưng phục vụ' : 'Kích hoạt phục vụ'}" onclick="ReveAdminApp.toggleToppingStatus('${escapeHtml(t.id)}')" style="color: ${t.status === 'ACTIVE' ? '#2E7D32' : '#C62828'};">
                            <i class="fa-solid ${t.status === 'ACTIVE' ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa topping" onclick="ReveAdminApp.promptDeleteTopping('${escapeHtml(t.id)}', '${escapeHtml(t.name)}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function openAddToppingModal() {
        initSharedImagePickers();
        document.getElementById('toppingModalTitle').textContent = 'Thêm topping';
        document.getElementById('formTopping').reset();
        document.getElementById('toppingFormId').value = '';
        document.getElementById('toppingFormIsEdit').value = 'false';
        document.getElementById('toppingFormCode').disabled = false;
        document.getElementById('toppingFormStatus').value = 'ACTIVE';
        document.getElementById('toppingFormPrice').value = '';
        document.getElementById('toppingFormCost').value = '';
        toppingImageController?.setInitial('');
        document.getElementById('toppingAppliesCoffee').checked = true;
        document.getElementById('toppingAppliesTea').checked = true;

        calculateToppingFormMargins();
        openModal('modalToppingForm');
    }

    async function openEditToppingModal(id) {
        try {
            initSharedImagePickers();
            const topping = await ReveAdminAPI.getToppingById(id);
            if (!topping) throw new Error('Không tìm thấy topping.');

            document.getElementById('toppingModalTitle').textContent = `Chỉnh sửa: ${topping.name}`;
            document.getElementById('toppingFormId').value = topping.id;
            document.getElementById('toppingFormIsEdit').value = 'true';
            document.getElementById('toppingFormName').value = topping.name;
            document.getElementById('toppingFormCode').value = topping.id;
            document.getElementById('toppingFormCode').disabled = true; // Không sửa ID khi edit
            document.getElementById('toppingFormPrice').value = topping.price || '';
            document.getElementById('toppingFormCost').value = topping.costPrice || '';
            toppingImageController?.setInitial(topping.image || '');
            document.getElementById('toppingFormStatus').value = topping.status || 'ACTIVE';

            const appCats = topping.applicableCategories || ['ca-phe', 'tra'];
            document.getElementById('toppingAppliesCoffee').checked = appCats.includes('ca-phe');
            document.getElementById('toppingAppliesTea').checked = appCats.includes('tra');

            calculateToppingFormMargins();
            openModal('modalToppingForm');
        } catch (e) {
            showToast('Lỗi xem topping: ' + e.message, 'error');
        }
    }

    function calculateToppingFormMargins() {
        const pInput = document.getElementById('toppingFormPrice');
        const cInput = document.getElementById('toppingFormCost');
        const pRaw = pInput ? pInput.value.trim() : '';
        const cRaw = cInput ? cInput.value.trim() : '';

        const profitEl = document.getElementById('toppingCalcProfit');
        const marginEl = document.getElementById('toppingCalcMargin');
        const badgeEl = document.getElementById('toppingCalcMarginBadge');
        const errorBanner = document.getElementById('toppingPriceErrorBanner');
        const submitBtn = document.getElementById('btnSubmitToppingForm');

        if (pRaw === '' || cRaw === '') {
            if (profitEl) profitEl.textContent = '--';
            if (marginEl) marginEl.textContent = '--';
            if (badgeEl) {
                badgeEl.textContent = 'Chờ nhập thông tin';
                badgeEl.className = 'margin-status-badge neutral';
            }
            if (errorBanner) errorBanner.style.display = 'none';
            if (submitBtn) submitBtn.disabled = true;
            return;
        }

        const price = Number(pRaw);
        const cost = Number(cRaw);

        if (isNaN(price) || isNaN(cost) || price <= 0 || cost <= 0) {
            if (profitEl) profitEl.textContent = '--';
            if (marginEl) marginEl.textContent = '--';
            if (badgeEl) {
                badgeEl.textContent = 'Không hợp lệ';
                badgeEl.className = 'margin-status-badge low';
            }
            if (errorBanner) {
                errorBanner.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i><span>Giá bán và giá vốn topping phải lớn hơn 0đ.</span>';
                errorBanner.style.display = 'flex';
            }
            if (submitBtn) submitBtn.disabled = true;
            return;
        }

        if (price <= cost) {
            const profit = price - cost;
            const margin = Math.round(((profit / price) * 100) * 10) / 10;
            if (profitEl) profitEl.textContent = formatCurrency(profit);
            if (marginEl) marginEl.textContent = formatPercentageVi(margin);
            if (badgeEl) {
                badgeEl.textContent = 'Lỗ vốn / Không hợp lệ';
                badgeEl.className = 'margin-status-badge low';
            }
            if (errorBanner) {
                errorBanner.innerHTML = '<i class="fa-solid fa-circle-xmark"></i><span>Giá bán topping phải lớn hơn giá vốn.</span>';
                errorBanner.style.display = 'flex';
            }
            if (submitBtn) submitBtn.disabled = true;
        } else {
            const profit = price - cost;
            const margin = Math.round(((profit / price) * 100) * 10) / 10;
            if (profitEl) profitEl.textContent = formatCurrency(profit);
            if (marginEl) marginEl.textContent = formatPercentageVi(margin);
            if (badgeEl) {
                badgeEl.textContent = 'Tốt (Ước tính)';
                badgeEl.className = 'margin-status-badge good';
            }
            if (errorBanner) errorBanner.style.display = 'none';
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    async function handleSaveTopping(e) {
        e.preventDefault();
        try {
            const isEdit = document.getElementById('toppingFormIsEdit')?.value === 'true';
            const id = document.getElementById('toppingFormId')?.value || document.getElementById('toppingFormCode')?.value?.trim();
            const name = document.getElementById('toppingFormName')?.value?.trim();
            const price = Number(document.getElementById('toppingFormPrice')?.value);
            const costPrice = Number(document.getElementById('toppingFormCost')?.value);
            const image = document.getElementById('toppingFormImage')?.value?.trim();
            const status = document.getElementById('toppingFormStatus')?.value || 'ACTIVE';

            if (!name) throw new Error('Vui lòng nhập tên topping.');
            if (price <= 0) throw new Error('Giá bán topping phải lớn hơn 0đ.');
            if (costPrice <= 0) throw new Error('Giá vốn topping phải lớn hơn 0đ.');
            if (price <= costPrice) throw new Error('Giá bán topping phải lớn hơn giá vốn.');

            const imgSub = toppingImageController
                ? toppingImageController.getSubmissionState()
                : { value: image || '', changed: true, isUnsafeUrl: false };

            if (imgSub.isUnsafeUrl) {
                throw new Error('Đường dẫn hình ảnh topping không hợp lệ hoặc không an toàn.');
            }

            const appCats = [];
            if (document.getElementById('toppingAppliesCoffee')?.checked) appCats.push('ca-phe');
            if (document.getElementById('toppingAppliesTea')?.checked) appCats.push('tra');

            await ReveAdminAPI.saveTopping({
                id,
                name,
                price,
                costPrice,
                image: imgSub.value,
                imageChanged: imgSub.changed,
                status,
                applicableCategories: appCats,
                isEdit
            });

            showToast(isEdit ? 'Cập nhật topping thành công!' : 'Thêm topping mới thành công!', 'success');
            closeModal('modalToppingForm');
            loadToppings();
        } catch (err) {
            showToast('Lỗi lưu topping: ' + err.message, 'error');
        }
    }

    async function toggleToppingStatus(id) {
        try {
            const updated = await ReveAdminAPI.toggleToppingStatus(id);
            const label = updated.status === 'ACTIVE' ? 'Đang phục vụ' : 'Tạm ngưng';
            showToast(`Đã chuyển topping "${updated.name}" sang "${label}".`, 'info');
            loadToppings();
        } catch (e) {
            showToast('Lỗi đổi trạng thái: ' + e.message, 'error');
        }
    }

    function promptDeleteTopping(id, name) {
        return openSafeDeleteFlow({
            entityType: 'TOPPING',
            id,
            name,
            onDeleteExecute: async () => {
                await ReveAdminAPI.deleteTopping(id);
                showToast(`Đã xóa topping "${name}" thành công!`, 'info');
                await loadToppings();
                await updateProductModuleBadges();
            },
            onDeactivateExecute: async () => {
                await ReveAdminAPI.toggleToppingStatus(id, 'INACTIVE');
                showToast(`Đã chuyển topping "${name}" sang trạng thái "Tạm ngưng".`, 'info');
                await loadToppings();
            }
        });
    }

    // ========================================================
    // 4. FE-05D: QUẢN LÝ KHÁCH HÀNG (CUSTOMERS CONTROLLER)
    // ========================================================
    let customerSearchDebounceTimer = null;

    async function loadCustomersView() {
        try {
            const canExportCust = !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'CUSTOMERS', 'export');
            const btnExport = document.getElementById('btnExportCustomersExcel');
            if (btnExport) btnExport.style.display = canExportCust ? 'inline-flex' : 'none';

            const filterParams = {
                search: state.customersFilterSearch,
                status: state.customersFilterStatus,
                behaviorGroup: state.customersFilterBehavior,
                sort: state.customersFilterSort,
                page: state.customersCurrentPage,
                pageSize: state.customersPageSize
            };

            const result = await ReveAdminAPI.getCustomers(filterParams);
            state.lastCustomersResult = result;

            renderCustomersKPI(state.customersKpiPeriod);
            renderCustomersTable(result);
            renderCustomersPagination(result);

            const summaryEl = document.getElementById('custCountSummary');
            if (summaryEl) {
                if (result.totalCount === 0) {
                    summaryEl.textContent = 'Không có khách hàng nào phù hợp với điều kiện lọc.';
                } else {
                    const startIdx = (result.page - 1) * result.pageSize + 1;
                    const endIdx = Math.min(result.page * result.pageSize, result.totalCount);
                    summaryEl.textContent = `Hiển thị ${startIdx}–${endIdx} / ${result.totalCount} khách hàng`;
                }
            }
        } catch (err) {
            console.error('[loadCustomersView] Lỗi tải dữ liệu khách hàng:', err);
            showToast('Không thể tải danh sách khách hàng: ' + (err.message || 'Lỗi không xác định'), 'error');
        }
    }

    const loadCustomers = loadCustomersView; // Alias for routing

    function getCustomerCustomRange() {
        return {
            month: document.getElementById('custPeriodMonthSelect')?.value || '',
            quarter: document.getElementById('custPeriodQuarterSelect')?.value || '',
            year: document.getElementById('custPeriodYearSelect')?.value || '',
            fromDate: document.getElementById('custPeriodFromDate')?.value || '',
            toDate: document.getElementById('custPeriodToDate')?.value || ''
        };
    }

    function renderCustomersKPI(period) {
        if (!ReveAdminAPI.getCustomerKpiMetrics) return;
        const customRange = getCustomerCustomRange();
        const kpi = ReveAdminAPI.getCustomerKpiMetrics(period, customRange);
        setElText('custStatTotalReg', (kpi.totalRegistered || 0).toLocaleString('vi-VN'));
        setElText('custStatNew', (kpi.newCustomers || 0).toLocaleString('vi-VN'));
        setElText('custStatRepeat', (kpi.repeatCustomers || 0).toLocaleString('vi-VN'));
        setElText('custStatRepeatRate', `${String(kpi.repeatRate ?? 0).replace('.', ',')}%`);

        const cutoffEl = document.getElementById('custDataCutoffLabel');
        if (cutoffEl && kpi.dataCutoffDate) cutoffEl.textContent = kpi.dataCutoffDate;

        const subRate = document.getElementById('custStatRepeatRateSub');
        if (subRate) {
            subRate.textContent = `${(kpi.repeatCustomers || 0).toLocaleString('vi-VN')}/${(kpi.buyingCustomers || 0).toLocaleString('vi-VN')} khách mua trong kỳ`;
        }
    }

    function onCustomerPeriodChange(val) {
        state.customersKpiPeriod = val;
        const mSel = document.getElementById('custPeriodMonthSelect');
        const qSel = document.getElementById('custPeriodQuarterSelect');
        const ySel = document.getElementById('custPeriodYearSelect');
        const cWrap = document.getElementById('custPeriodCustomRange');
        if (mSel) mSel.style.display = val === 'month' ? 'inline-block' : 'none';
        if (qSel) qSel.style.display = val === 'quarter' ? 'inline-block' : 'none';
        if (ySel) ySel.style.display = val === 'year' ? 'inline-block' : 'none';
        if (cWrap) cWrap.style.display = val === 'custom' ? 'inline-flex' : 'none';
        renderCustomersKPI(val);
    }

    function onCustomerSubPeriodChange() {
        renderCustomersKPI(state.customersKpiPeriod);
    }

    function onCustomerSearchInput(val) {
        clearTimeout(customerSearchDebounceTimer);
        customerSearchDebounceTimer = setTimeout(() => {
            state.customersFilterSearch = (val || '').trim();
            state.customersCurrentPage = 1;
            loadCustomersView();
        }, 250);
    }

    function onCustomerFilterChange() {
        const statusEl = document.getElementById('custStatusFilter');
        const behaviorEl = document.getElementById('custBehaviorFilter');
        const sortEl = document.getElementById('custSortFilter');

        if (statusEl) state.customersFilterStatus = statusEl.value;
        if (behaviorEl) state.customersFilterBehavior = behaviorEl.value;
        if (sortEl) state.customersFilterSort = sortEl.value;

        state.customersCurrentPage = 1;
        loadCustomersView();
    }

    function resetCustomerFilters() {
        state.customersFilterSearch = '';
        state.customersFilterStatus = 'all';
        state.customersFilterBehavior = 'all';
        state.customersFilterSort = 'spend_desc';
        state.customersCurrentPage = 1;

        const sInput = document.getElementById('custSearchInput');
        if (sInput) sInput.value = '';
        const stSelect = document.getElementById('custStatusFilter');
        if (stSelect) stSelect.value = 'all';
        const bSelect = document.getElementById('custBehaviorFilter');
        if (bSelect) bSelect.value = 'all';
        const sortSelect = document.getElementById('custSortFilter');
        if (sortSelect) sortSelect.value = 'spend_desc';

        loadCustomersView();
        showToast('Đã đặt lại bộ lọc khách hàng về mặc định.', 'info');
    }

    function changeCustomersPage(page) {
        if (page < 1) return;
        state.customersCurrentPage = page;
        loadCustomersView();
    }

    function changeCustomersPageSize(size) {
        state.customersPageSize = parseInt(size, 10) || 10;
        state.customersCurrentPage = 1;
        loadCustomersView();
    }

    function renderCustomersTable(result) {
        const tbody = document.getElementById('customersTableBody');
        if (!tbody) return;

        const items = result.data || [];
        if (items.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="table-empty-state" style="text-align: center; padding: 40px 20px;">
                        <i class="fa-solid fa-users-slash" style="font-size: 32px; color: #BCAAA4; margin-bottom: 10px; display: block;"></i>
                        <p style="font-size: 14px; font-weight: 600; color: #5D4037; margin: 0 0 6px 0;">Không tìm thấy khách hàng nào</p>
                        <p style="font-size: 12px; color: #8D6E63; margin: 0;">Vui lòng thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh các tiêu chí bộ lọc.</p>
                    </td>
                </tr>
            `;
            return;
        }

        const behaviorMap = {
            'regular': { label: 'Khách thường xuyên', class: 'regular', icon: 'fa-star' },
            'repeat': { label: 'Khách mua lại', class: 'repeat', icon: 'fa-arrows-rotate' },
            'new': { label: 'Khách hàng mới', class: 'new', icon: 'fa-user-plus' },
            'inactive': { label: 'Lâu chưa quay lại', class: 'inactive', icon: 'fa-stopwatch' },
            'no_orders': { label: 'Chưa mua hàng', class: 'no_orders', icon: 'fa-circle-minus' }
        };

        const canEditCust = !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'CUSTOMERS', 'edit');

        tbody.innerHTML = items.map(c => {
            const bInfo = behaviorMap[c.behaviorGroup] || { label: c.behaviorGroupLabel || 'Khách hàng', class: 'regular', icon: 'fa-user' };
            const statusBadge = c.status === 'ACTIVE'
                ? '<span class="badge-status badge-completed" style="white-space: nowrap;">Hoạt động</span>'
                : '<span class="badge-status badge-cancelled" style="white-space: nowrap;" title="' + escapeHtml(c.lockReason || 'Tạm khóa') + '">Tạm khóa</span>';

            let formattedDate = '—';
            if (c.lastOrderAt) {
                const dt = new Date(String(c.lastOrderAt).replace(' ', 'T'));
                if (!isNaN(dt.getTime())) {
                    const dd = String(dt.getDate()).padStart(2, '0');
                    const mm = String(dt.getMonth() + 1).padStart(2, '0');
                    const yyyy = dt.getFullYear();
                    const hh = String(dt.getHours()).padStart(2, '0');
                    const min = String(dt.getMinutes()).padStart(2, '0');
                    formattedDate = `${hh}:${min} ${dd}/${mm}/${yyyy}`;
                } else {
                    formattedDate = escapeHtml(c.lastOrderAt);
                }
            }

            return `
                <tr>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 32px; height: 32px; border-radius: 50%; background: #FBE9E7; color: var(--color-primary, #8C292E); display: flex; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 700; flex-shrink: 0;">
                                ${escapeHtml((c.name || 'K').charAt(0))}
                            </div>
                            <div style="min-width: 0;">
                                <a href="javascript:void(0)" onclick="ReveAdminApp.openCustomerDetailModal(${c.id})" style="font-weight: 600; color: var(--color-primary, #8C292E); text-decoration: none; font-size: 13px; white-space: nowrap;" title="Xem chi tiết hồ sơ">
                                    ${escapeHtml(c.name)}
                                </a>
                                <div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); margin-top: 1px; white-space: nowrap;">
                                    <span style="font-family: monospace; font-weight: 600; color: #5D4037;">${escapeHtml(c.customerCode)}</span>
                                    <span style="margin: 0 4px;">·</span>
                                    <span>${escapeHtml(c.phone || '—')}</span>
                                </div>
                            </div>
                        </div>
                    </td>
                    <td style="white-space: nowrap;">
                        <span class="cust-behavior-badge ${bInfo.class}">
                            <i class="fa-solid ${bInfo.icon}"></i>
                            ${bInfo.label}
                        </span>
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                        <span style="font-weight: 700; color: #2C1810; font-size: 13px;">${(c.completedOrders || 0).toLocaleString('vi-VN')}</span>
                        ${c.cancelledOrders > 0 ? `<span style="font-size: 10.5px; color: #C62828; margin-left: 2px; cursor: help;" title="${c.cancelledOrders} đơn đã hủy">(${c.cancelledOrders} hủy)</span>` : ''}
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                        <strong style="color: var(--color-primary, #8C292E); font-size: 13px;">${formatCurrency(Math.round(c.totalSpend || 0))}</strong>
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                        <span style="font-weight: 700; color: #2E7D32; font-size: 12.5px;">
                            ${(c.currentPoints || 0).toLocaleString('vi-VN')} <span style="font-weight: 500; font-size: 11px;">điểm</span>
                        </span>
                    </td>
                    <td style="white-space: nowrap;">
                        <div style="font-size: 12px; color: #2C1810;">${formattedDate}</div>
                    </td>
                    <td style="text-align: center; white-space: nowrap;">
                        ${statusBadge}
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem hồ sơ chi tiết" onclick="ReveAdminApp.openCustomerDetailModal(${c.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        ${canEditCust ? `
                        <button type="button" class="btn-icon" title="${c.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}" onclick="ReveAdminApp.openCustomerLockModal(${c.id})" style="color: ${c.status === 'ACTIVE' ? '#C62828' : '#2E7D32'};">
                            <i class="fa-solid ${c.status === 'ACTIVE' ? 'fa-lock' : 'fa-lock-open'}"></i>
                        </button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderCustomersPagination(result) {
        const footer = document.getElementById('custPaginationFooter');
        if (!footer) return;

        const { page, totalPages, totalCount, pageSize } = result;
        if (totalCount === 0) {
            footer.innerHTML = '';
            return;
        }

        let paginationButtons = '';
        const maxVisibleButtons = 5;
        let startPage = Math.max(1, page - Math.floor(maxVisibleButtons / 2));
        let endPage = Math.min(totalPages, startPage + maxVisibleButtons - 1);
        if (endPage - startPage + 1 < maxVisibleButtons) {
            startPage = Math.max(1, endPage - maxVisibleButtons + 1);
        }

        if (startPage > 1) {
            paginationButtons += `<button type="button" class="btn-pagination" onclick="ReveAdminApp.changeCustomersPage(1)">1</button>`;
            if (startPage > 2) paginationButtons += `<span style="padding: 0 4px; color: #7A6E65;">...</span>`;
        }

        for (let p = startPage; p <= endPage; p++) {
            const isActive = p === page ? 'active' : '';
            paginationButtons += `<button type="button" class="btn-pagination ${isActive}" onclick="ReveAdminApp.changeCustomersPage(${p})">${p}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) paginationButtons += `<span style="padding: 0 4px; color: #7A6E65;">...</span>`;
            paginationButtons += `<button type="button" class="btn-pagination" onclick="ReveAdminApp.changeCustomersPage(${totalPages})">${totalPages}</button>`;
        }

        footer.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <span>Hiển thị</span>
                <select class="form-control" style="width: 80px; padding: 4px 8px; font-size: 12px; height: 30px;" onchange="ReveAdminApp.changeCustomersPageSize(this.value)">
                    <option value="10" ${pageSize === 10 ? 'selected' : ''}>10</option>
                    <option value="20" ${pageSize === 20 ? 'selected' : ''}>20</option>
                    <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
                </select>
                <span style="color: #7A6E65; font-size: 12px;">dòng / trang</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
                <button type="button" class="btn-pagination" ${page <= 1 ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''} onclick="ReveAdminApp.changeCustomersPage(${page - 1})">
                    <i class="fa-solid fa-chevron-left" style="font-size: 10px;"></i> Trang trước
                </button>
                ${paginationButtons}
                <button type="button" class="btn-pagination" ${page >= totalPages ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''} onclick="ReveAdminApp.changeCustomersPage(${page + 1})">
                    Trang kế <i class="fa-solid fa-chevron-right" style="font-size: 10px;"></i>
                </button>
            </div>
        `;
    }

    // Modal Xem chi tiết khách hàng
    function getCurrentDetailCustomerId() {
        return state.currentDetailCustomerId;
    }

    async function openCustomerDetailModal(id) {
        try {
            const customer = await ReveAdminAPI.getCustomerById(id);
            state.currentDetailCustomerId = customer.id;

            // 1. Header modal
            setElText('custModalName', customer.name);
            setElText('custModalCode', customer.customerCode);
            setElText('custModalPhone', customer.phone || 'Chưa có SĐT');
            setElText('custModalEmail', customer.email || 'Chưa có email');

            const avatarEl = document.getElementById('custModalAvatar');
            if (avatarEl) {
                avatarEl.textContent = (customer.name || 'K').charAt(0).toUpperCase();
            }

            const behaviorMap = {
                'regular': { label: 'Khách thường xuyên', class: 'regular', icon: 'fa-star' },
                'repeat': { label: 'Khách mua lại', class: 'repeat', icon: 'fa-arrows-rotate' },
                'new': { label: 'Khách hàng mới', class: 'new', icon: 'fa-user-plus' },
                'inactive': { label: 'Lâu chưa quay lại', class: 'inactive', icon: 'fa-stopwatch' },
                'no_orders': { label: 'Chưa mua hàng', class: 'no_orders', icon: 'fa-circle-minus' }
            };
            const bInfo = behaviorMap[customer.behaviorGroup] || { label: customer.behaviorGroupLabel || 'Khách hàng', class: 'regular', icon: 'fa-user' };
            const bBadgeEl = document.getElementById('custModalBehaviorBadge');
            if (bBadgeEl) {
                bBadgeEl.className = `cust-behavior-badge ${bInfo.class}`;
                bBadgeEl.innerHTML = `<i class="fa-solid ${bInfo.icon}"></i> ${bInfo.label}`;
            }

            const sBadgeEl = document.getElementById('custModalStatusBadge');
            if (sBadgeEl) {
                sBadgeEl.className = customer.status === 'ACTIVE' ? 'badge-status badge-completed' : 'badge-status badge-cancelled';
                sBadgeEl.textContent = customer.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa';
            }

            // Nút khóa ở footer modal
            const lockBtnText = document.getElementById('custLockBtnText');
            const lockIcon = document.getElementById('custLockIcon');
            const lockBtn = document.getElementById('btnToggleCustLock');
            if (lockBtnText && lockIcon && lockBtn) {
                if (customer.status === 'ACTIVE') {
                    lockBtnText.textContent = 'Khóa tài khoản';
                    lockIcon.className = 'fa-solid fa-lock';
                    lockBtn.className = 'btn-outline-danger';
                } else {
                    lockBtnText.textContent = 'Mở khóa tài khoản';
                    lockIcon.className = 'fa-solid fa-lock-open';
                    lockBtn.className = 'btn-secondary';
                }
            }

            const formatCustDate = (v, withTime = false) => {
                if (!v) return '—';
                const d = new Date(String(v).replace(' ', 'T'));
                if (Number.isNaN(d.getTime())) return String(v);
                const pad2 = n => String(n).padStart(2, '0');
                const ds = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
                return withTime ? `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${ds}` : ds;
            };

            const canEditCust = !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'CUSTOMERS', 'edit');
            if (lockBtn) lockBtn.style.display = canEditCust ? 'inline-flex' : 'none';

            // 2. Tab 1: Thông tin chung
            setElText('custDetailCode', customer.customerCode);
            setElText('custDetailFullName', customer.name);
            setElText('custDetailPhone', customer.phone || '—');
            setElText('custDetailEmail', customer.email || '—');
            setElText('custDetailRegisteredAt', formatCustDate(customer.registeredAt, false));
            setElText('custDetailStatus', customer.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đang tạm khóa');
            setElText('custDetailAddress', customer.address || 'Chưa cập nhật địa chỉ giao hàng');
            setElText('custDetailBehaviorGroup', bInfo.label);
            setElText('custDetailLastOrder', customer.lastOrderAt ? formatCustDate(customer.lastOrderAt, true) : 'Chưa có giao dịch');

            const noteWrap = document.getElementById('custDetailAdminNoteWrap');
            const noteVal = document.getElementById('custDetailAdminNote');
            if (noteWrap && noteVal) {
                const noteText = customer.adminNote || customer.adminNotes || '';
                if (noteText) {
                    noteWrap.style.display = 'flex';
                    noteVal.textContent = noteText;
                } else {
                    noteWrap.style.display = 'none';
                }
            }

            const lockAlertEl = document.getElementById('custDetailLockAlert');
            const lockReasonText = document.getElementById('custDetailLockReasonText');
            if (lockAlertEl && lockReasonText) {
                if (customer.status === 'LOCKED') {
                    lockAlertEl.style.display = 'block';
                    lockReasonText.textContent = customer.lockReason || 'Khóa theo quy trình bảo mật hệ thống.';
                } else {
                    lockAlertEl.style.display = 'none';
                }
            }

            // 3. Tab 2: Lịch sử mua hàng (phân trang 5 đơn/trang)
            setElText('custOrdersStatCompleted', (customer.completedOrders || 0).toLocaleString('vi-VN'));
            setElText('custOrdersStatCancelled', (customer.cancelledOrders || 0).toLocaleString('vi-VN'));
            setElText('custOrdersStatSpend', formatCurrency(Math.round(customer.totalSpend || 0)));
            setElText('custOrdersStatAOV', formatCurrency(Math.round(customer.aov || (customer.completedOrders > 0 ? customer.totalSpend / customer.completedOrders : 0))));

            state.custModalRecentOrders = customer.recentOrders || [];
            setCustomerModalOrdersPage(1);

            // 4. Tab 3: Điểm thưởng & Đổi quà
            setElText('custLoyaltyCurrentPoints', (customer.currentPoints || 0).toLocaleString('vi-VN'));
            const vndPerPt = (typeof ReveAdminAPI.getLoyaltyConfig === 'function' ? (ReveAdminAPI.getLoyaltyConfig()?.vndPerPoint || 10000) : 10000);
            setElText('custLoyaltyTotalEarned', (customer.totalPointsEarned || (customer.totalSpend ? Math.floor(customer.totalSpend / vndPerPt) : 0)).toLocaleString('vi-VN'));
            setElText('custLoyaltyTotalUsed', (customer.totalPointsUsed || 0).toLocaleString('vi-VN'));

            const pointLogsTbody = document.getElementById('custPointLogsTableBody');
            if (pointLogsTbody) {
                const logs = (customer.pointLogs || []).slice(0, 20);
                if (logs.length === 0) {
                    pointLogsTbody.innerHTML = '<tr><td colspan="4" class="table-empty-state" style="text-align: center; padding: 20px; color: #7A6E65;">Chưa có lịch sử tích lũy hoặc sử dụng điểm.</td></tr>';
                } else {
                    pointLogsTbody.innerHTML = logs.map(l => `
                        <tr>
                            <td style="font-size: 11.5px; color: #7A6E65; white-space: nowrap;">${formatCustDate(l.createdAt, true)}</td>
                            <td style="white-space: nowrap;"><span class="badge" style="font-size: 11px; padding: 2px 7px; white-space: nowrap; background: ${l.type === 'EARN' ? '#E8F5E9' : '#FFF3E0'}; color: ${l.type === 'EARN' ? '#2E7D32' : '#E65100'}; border-radius: 4px; font-weight: 600;">${escapeHtml(l.typeLabel || l.type)}</span></td>
                            <td style="text-align: right; font-weight: 700; white-space: nowrap; color: ${l.delta > 0 ? '#2E7D32' : '#C62828'};">${l.delta > 0 ? '+' + l.delta : l.delta} điểm</td>
                            <td style="font-size: 12px;">${escapeHtml(l.note || '—')}</td>
                        </tr>
                    `).join('');
                }
            }

            const redeemTbody = document.getElementById('custRedeemLogsTableBody');
            if (redeemTbody) {
                const rLogs = (customer.redeemLogs || []).slice(0, 20);
                if (rLogs.length === 0) {
                    redeemTbody.innerHTML = '<tr><td colspan="5" class="table-empty-state" style="text-align: center; padding: 20px; color: #7A6E65;">Khách hàng chưa đổi quà thưởng nào.</td></tr>';
                } else {
                    redeemTbody.innerHTML = rLogs.map(r => `
                        <tr>
                            <td style="white-space: nowrap;"><strong style="font-family: monospace; font-size: 11.5px; color: #5D4037;">${escapeHtml(r.code)}</strong></td>
                            <td><strong>${escapeHtml(r.giftName)}</strong> <span style="font-size: 11px; color: #7A6E65;">(${formatCurrency(Math.round(r.refPrice || 0))})</span></td>
                            <td style="text-align: right; font-weight: 700; color: #E65100; white-space: nowrap;">${(r.points || 0).toLocaleString('vi-VN')} điểm</td>
                            <td style="font-size: 11.5px; color: #7A6E65; white-space: nowrap;">${formatCustDate(r.redeemedAt, true)}</td>
                            <td style="text-align: center; white-space: nowrap;"><span class="badge-status badge-completed">${escapeHtml(r.status || 'Đã nhận')}</span></td>
                        </tr>
                    `).join('');
                }
            }

            // 5. Tab 4: Hành vi mua hàng (chỉ dùng dữ liệu thực, không suy diễn)
            const lastOrderText = customer.lastOrderAt
                ? `${formatCustDate(customer.lastOrderAt, true)}${customer.daysSinceLastOrder != null ? ` (${customer.daysSinceLastOrder} ngày từ mốc chốt)` : ''}`
                : 'Chưa có giao dịch';
            setElText('custBehaviorDaysSince', lastOrderText);
            setElText('custBehaviorFavBranch', customer.primaryBranchName || 'Chưa xác định');
            const rawCh = String(customer.primaryChannel || '');
            const favChLabel = rawCh.includes('POS') ? 'Tại cửa hàng' : (rawCh.includes('Web') ? 'Trực tuyến' : (rawCh || 'Chưa xác định'));
            setElText('custBehaviorFavChannel', favChLabel);
            setElText('custBehaviorFavProduct', customer.favoriteProduct || 'Chưa có dữ liệu');
            setElText('custBehaviorFavCategory', customer.favoriteCategory || 'Chưa có dữ liệu');

            // Mặc định mở Tab 1
            switchCustomerDetailTab('general');
            openModal('modalCustomerDetail');
        } catch (err) {
            console.error('Lỗi mở modal chi tiết khách hàng:', err);
            showToast('Không thể mở thông tin khách hàng: ' + err.message, 'error');
        }
    }

    function setCustomerModalOrdersPage(page) {
        const list = state.custModalRecentOrders || [];
        const pageSize = 5;
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const p = Math.min(Math.max(1, page), totalPages);
        const paged = list.slice((p - 1) * pageSize, p * pageSize);

        const countLbl = document.getElementById('custOrdersModalCountLabel');
        if (countLbl) {
            countLbl.textContent = total > 0 ? `Hiển thị ${(p - 1) * pageSize + 1}–${Math.min(p * pageSize, total)} / ${total} đơn gần nhất` : '';
        }

        const ordersTbody = document.getElementById('custOrdersTableBody');
        if (ordersTbody) {
            if (paged.length === 0) {
                ordersTbody.innerHTML = '<tr><td colspan="6" class="table-empty-state" style="text-align: center; padding: 24px; color: #7A6E65;">Chưa có lịch sử giao dịch đơn hàng nào.</td></tr>';
            } else {
                const fmtOrdDt = (v) => {
                    if (!v) return '—';
                    const d = new Date(String(v).replace(' ', 'T'));
                    if (Number.isNaN(d.getTime())) return escapeHtml(v);
                    const pad2 = n => String(n).padStart(2, '0');
                    return `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
                };
                ordersTbody.innerHTML = paged.map(o => {
                    const chStr = String(o.channelCode || o.channelName || '').toUpperCase().includes('POS') ? 'Tại cửa hàng' : 'Trực tuyến';
                    return `
                        <tr>
                            <td style="white-space: nowrap;"><strong style="font-family: monospace; color: var(--color-primary, #8C292E);">${escapeHtml(o.orderCode)}</strong></td>
                            <td style="font-size: 11.5px; white-space: nowrap;">${fmtOrdDt(o.createdAt)}</td>
                            <td>${escapeHtml(o.branchName || '—')}</td>
                            <td style="white-space: nowrap;"><span style="font-size: 11px; background: #FAF7F2; padding: 2px 6px; border-radius: 4px; border: 1px solid #E8DDCF;">${chStr}</span></td>
                            <td style="text-align: right; font-weight: 600; white-space: nowrap;">${formatCurrency(Math.round(o.totalPayment || 0))}</td>
                            <td style="text-align: center; white-space: nowrap;"><span class="badge-status ${o.orderStatus === 'COMPLETED' ? 'badge-completed' : 'badge-cancelled'}">${o.orderStatus === 'COMPLETED' ? 'Hoàn tất' : 'Đã hủy'}</span></td>
                        </tr>
                    `;
                }).join('');
            }
        }

        const pagWrap = document.getElementById('custOrdersModalPagination');
        if (pagWrap) {
            if (totalPages <= 1) {
                pagWrap.innerHTML = '';
            } else {
                let h = `<button type="button" class="btn-pagination" ${p <= 1 ? 'disabled' : ''} onclick="ReveAdminApp.setCustomerModalOrdersPage(${p - 1})">‹</button>`;
                for (let i = 1; i <= totalPages; i++) {
                    h += `<button type="button" class="btn-pagination ${i === p ? 'active' : ''}" onclick="ReveAdminApp.setCustomerModalOrdersPage(${i})">${i}</button>`;
                }
                h += `<button type="button" class="btn-pagination" ${p >= totalPages ? 'disabled' : ''} onclick="ReveAdminApp.setCustomerModalOrdersPage(${p + 1})">›</button>`;
                pagWrap.innerHTML = h;
            }
        }
    }

    const viewCustomerDetail = openCustomerDetailModal; // Alias backward-compatibility

    function switchCustomerDetailTab(tabKey) {
        state.currentDetailCustomerTab = tabKey;
        const tabs = ['general', 'orders', 'loyalty', 'behavior'];
        tabs.forEach(t => {
            const btn = document.getElementById('tabBtnCust' + t.charAt(0).toUpperCase() + t.slice(1));
            const pane = document.getElementById('paneCustDetail' + t.charAt(0).toUpperCase() + t.slice(1));
            if (btn) btn.classList.toggle('active', t === tabKey);
            if (pane) pane.style.display = t === tabKey ? 'block' : 'none';
        });
    }

    // Modal Khóa / Mở khóa tài khoản khách hàng
    function onCustomerLockReasonInput(val) {
        const actionType = document.getElementById('custLockActionType')?.value;
        const confirmBtn = document.getElementById('btnConfirmCustLockAction');
        if (confirmBtn && actionType === 'LOCK') {
            confirmBtn.disabled = String(val || '').trim().length < 5;
        }
    }

    async function openCustomerLockModal(id) {
        if (window.ReveAdminAccess && state.accessCtx && !ReveAdminAccess.can(state.accessCtx, 'CUSTOMERS', 'edit')) {
            showToast('Bạn không có quyền khóa/mở khóa tài khoản khách hàng.', 'error');
            return;
        }
        const targetId = id || state.currentDetailCustomerId;
        if (!targetId) return;

        try {
            const customer = await ReveAdminAPI.getCustomerById(targetId);
            document.getElementById('custLockTargetId').value = customer.id;
            setElText('custLockTargetName', customer.name);
            setElText('custLockTargetCode', customer.customerCode);
            setElText('custLockTargetPhone', customer.phone || 'Chưa cập nhật');

            const isLocking = customer.status === 'ACTIVE';
            document.getElementById('custLockActionType').value = isLocking ? 'LOCK' : 'UNLOCK';

            const titleEl = document.getElementById('custLockModalTitle');
            const reasonBox = document.getElementById('custLockReasonBox');
            const reasonInput = document.getElementById('custLockReasonInput');
            const unlockBox = document.getElementById('custUnlockConfirmBox');
            const confirmBtnText = document.getElementById('custConfirmLockBtnText');
            const confirmIcon = document.getElementById('custConfirmLockIcon');
            const confirmBtn = document.getElementById('btnConfirmCustLockAction');

            if (isLocking) {
                if (titleEl) titleEl.textContent = 'Khóa tài khoản khách hàng';
                if (reasonBox) reasonBox.style.display = 'block';
                if (unlockBox) unlockBox.style.display = 'none';
                if (reasonInput) {
                    reasonInput.value = '';
                    reasonInput.required = true;
                }
                if (confirmBtnText) confirmBtnText.textContent = 'Xác nhận khóa';
                if (confirmIcon) confirmIcon.className = 'fa-solid fa-lock';
                if (confirmBtn) {
                    confirmBtn.className = 'btn-danger';
                    confirmBtn.disabled = true;
                }
            } else {
                if (titleEl) titleEl.textContent = 'Mở khóa tài khoản khách hàng';
                if (reasonBox) reasonBox.style.display = 'none';
                if (unlockBox) unlockBox.style.display = 'block';
                if (reasonInput) {
                    reasonInput.value = '';
                    reasonInput.required = false;
                }
                if (confirmBtnText) confirmBtnText.textContent = 'Xác nhận mở khóa';
                if (confirmIcon) confirmIcon.className = 'fa-solid fa-lock-open';
                if (confirmBtn) {
                    confirmBtn.className = 'btn-primary';
                    confirmBtn.disabled = false;
                }
            }

            openModal('modalCustomerLock');
        } catch (err) {
            console.error('Lỗi mở modal khóa khách hàng:', err);
            showToast('Không thể mở xác nhận: ' + err.message, 'error');
        }
    }

    async function confirmCustomerLockAction() {
        const id = document.getElementById('custLockTargetId').value;
        const actionType = document.getElementById('custLockActionType').value;
        const reasonInput = document.getElementById('custLockReasonInput');
        const reason = reasonInput ? reasonInput.value.trim() : '';

        if (actionType === 'LOCK' && !reason) {
            showToast('Vui lòng nhập lý do khóa tài khoản khách hàng.', 'error');
            if (reasonInput) reasonInput.focus();
            return;
        }

        const confirmBtn = document.getElementById('btnConfirmCustLockAction');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...';
        }

        try {
            const updated = await ReveAdminAPI.toggleCustomerLock(id, reason);
            const isNowLocked = updated.status === 'LOCKED';
            showToast(`Đã ${isNowLocked ? 'khóa' : 'mở khóa'} tài khoản khách hàng "${updated.name}" thành công!`, 'info');
            closeModal('modalCustomerLock');

            loadCustomersView();
            if (state.currentDetailCustomerId === updated.id) {
                openCustomerDetailModal(updated.id);
            }
        } catch (err) {
            console.error('Lỗi khóa/mở khóa khách hàng:', err);
            showToast(err.message || 'Lỗi xử lý trạng thái tài khoản.', 'error');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = '<i class="fa-solid fa-check" style="margin-right: 4px;"></i><span>Hoàn tất</span>';
            }
        }
    }

    async function exportCustomersExcel() {
        const btn = document.getElementById('btnExportCustomersExcel');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xuất...';
        }

        try {
            const kpi = ReveAdminAPI.getCustomerKpiMetrics(state.customersKpiPeriod, getCustomerCustomRange());
            const filterInfo = {
                search: state.customersFilterSearch,
                status: state.customersFilterStatus,
                behavior: state.customersFilterBehavior,
                sort: state.customersFilterSort,
                periodLabel: kpi.periodLabel
            };

            const list = state.lastCustomersResult?.allFiltered || null;
            const res = await ReveAdminAPI.exportCustomersExcel(list, filterInfo);
            showToast(`Đã xuất file Excel "${res.fileName}" thành công!`, 'success');
        } catch (err) {
            console.error('Lỗi xuất Excel khách hàng:', err);
            showToast('Lỗi khi xuất file Excel: ' + (err.message || 'Lỗi không xác định'), 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-file-excel" style="color: #1D6F42; margin-right: 4px;"></i><span>Xuất Excel</span>';
            }
        }
    }

    // ========================================================
    // 5. QUẢN LÝ KHUYẾN MÃI, FLASH SALE & ĐIỂM THƯỞNG (FE-05E)
    // ========================================================

    // --------------------------------------------------------
    // HÀM TIỆN ÍCH ĐỊNH DẠNG SỐ & NGÀY THÁNG VIỆT NAM
    // --------------------------------------------------------
    function formatNumberVi(val) {
        if (val === null || val === undefined || isNaN(val)) return '0';
        return Number(val).toLocaleString('vi-VN');
    }

    function formatDate(d) {
        if (!d) return '--';
        try {
            const dt = new Date(d);
            if (isNaN(dt.getTime())) return String(d);
            return dt.toLocaleDateString('vi-VN');
        } catch (e) {
            return String(d);
        }
    }

    // --------------------------------------------------------
    // 5.0 ĐIỀU PHỐI TAB & TIÊU ĐỀ
    // --------------------------------------------------------
    async function loadPromotionsModule() {
        const activeTab = state.promotionsActiveTab || 'vouchers';

        // Đảm bảo reset thanh cuộn ngang tuyệt đối, tránh hiện tượng nội dung trượt sau sidebar
        try {
            window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
            if (document.documentElement) document.documentElement.scrollLeft = 0;
            if (document.body) document.body.scrollLeft = 0;
            const mainEl = document.querySelector('.admin-main');
            if (mainEl) mainEl.scrollLeft = 0;
        } catch (e) {}

        // 1. Cập nhật trạng thái các nút tab
        document.querySelectorAll('.promo-nav-tab').forEach(btn => {
            if (btn.getAttribute('data-promo-tab') === activeTab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 2. Chuyển đổi hiển thị các khối nội dung Tab
        const tabContents = {
            vouchers: document.getElementById('promoTabContent-vouchers'),
            flashsales: document.getElementById('promoTabContent-flashsales'),
            loyalty: document.getElementById('promoTabContent-loyalty')
        };

        Object.keys(tabContents).forEach(key => {
            const el = tabContents[key];
            if (el) {
                if (key === activeTab) {
                    el.style.display = 'block';
                    el.classList.add('active');
                } else {
                    el.style.display = 'none';
                    el.classList.remove('active');
                }
            }
        });

        // 3. Cập nhật Nút tác vụ chính trên Header bar + RBAC + Sticky offsets
        const actionText = document.getElementById('btnPrimaryPromoActionText');
        const actionBtn = document.getElementById('btnPrimaryPromoAction');
        const exportBtn = document.getElementById('btnExportPromotionsExcel');
        const canCreatePromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'create') || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit');
        const canExportPromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'export') || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'view');

        if (actionBtn) actionBtn.style.display = canCreatePromo ? '' : 'none';
        if (exportBtn) exportBtn.style.display = canExportPromo ? '' : 'none';

        if (activeTab === 'vouchers') {
            if (actionText) actionText.textContent = 'Tạo Mã Voucher';
            if (actionBtn) actionBtn.title = 'Tạo mã voucher / giảm giá mới';
            await loadVouchersTab();
        } else if (activeTab === 'flashsales') {
            if (actionText) actionText.textContent = 'Thiết Lập Flash Sale';
            if (actionBtn) actionBtn.title = 'Thiết lập khung giờ vàng Flash Sale';
            await loadFlashSalesTab();
        } else if (activeTab === 'loyalty') {
            if (actionText) actionText.textContent = 'Thêm Quà Tặng';
            if (actionBtn) actionBtn.title = 'Thêm món quà mới vào danh mục đổi điểm';
            await loadLoyaltyTab();
        }

        // Cập nhật sticky offsets & kiểm tra cuộn ngang dựa trên chiều rộng vùng nội dung thực tế
        const syncPromoStickyOffsets = () => {
            const viewEl = document.getElementById('view-promotions');
            if (!viewEl) return;
            const tabsBar = viewEl.querySelector('.promo-header-sticky-bar');
            const activeContent = viewEl.querySelector('.promo-tab-content.active');
            const toolbarEl = activeContent?.querySelector('.promo-sticky-controls');
            if (tabsBar) {
                viewEl.style.setProperty('--promo-tabs-height', `${Math.ceil(tabsBar.getBoundingClientRect().height)}px`);
            }
            if (toolbarEl) {
                viewEl.style.setProperty('--promo-toolbar-height', `${Math.ceil(toolbarEl.getBoundingClientRect().height)}px`);
            }
            viewEl.querySelectorAll('.table-responsive').forEach(wrapper => {
                const tbl = wrapper.querySelector('table');
                if (!tbl) return;
                wrapper.classList.remove('promo-table-overflowing');
                const needsHScroll = tbl.scrollWidth > wrapper.clientWidth + 2;
                wrapper.classList.toggle('promo-table-overflowing', needsHScroll);
            });
        };
        window._syncPromoStickyOffsets = syncPromoStickyOffsets;
        requestAnimationFrame(syncPromoStickyOffsets);
        if (!window._revePromoStickyResizeBound) {
            window._revePromoStickyResizeBound = true;
            window.addEventListener('resize', () => {
                if (document.getElementById('view-promotions')?.classList.contains('active')) {
                    syncPromoStickyOffsets();
                }
            });
        }

        // Cập nhật các badge số lượng trên tabs
        await updatePromoModuleBadges();
    }

    async function switchPromotionTab(tabKey) {
        state.promotionsActiveTab = tabKey;
        try {
            window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
            if (document.documentElement) document.documentElement.scrollLeft = 0;
            if (document.body) document.body.scrollLeft = 0;
            const mainEl = document.querySelector('.admin-main');
            if (mainEl) mainEl.scrollLeft = 0;
        } catch (e) {}
        if (getAdminViewFromLocation() !== 'promotions') {
            try { window.history.pushState({ view: 'promotions' }, '', '/admin/promotions'); } catch (_) {}
            switchTab('promotions');
        } else {
            await loadPromotionsModule();
        }
    }

    function onPrimaryPromoActionClick() {
        const activeTab = state.promotionsActiveTab || 'vouchers';
        if (activeTab === 'vouchers') {
            openAddPromoModal();
        } else if (activeTab === 'flashsales') {
            openAddFlashSaleModal();
        } else if (activeTab === 'loyalty') {
            openAddGiftModal();
        }
    }

    async function updatePromoModuleBadges() {
        try {
            const kpisVouchers = ReveAdminAPI.getPromotionKpiMetrics();
            const kpisFlash = ReveAdminAPI.getFlashSaleKpiMetrics();
            const gifts = await ReveAdminAPI.getLoyaltyGifts();

            const badgeV = document.getElementById('badgeTotalVouchers');
            const badgeF = document.getElementById('badgeTotalFlashSales');
            const badgeL = document.getElementById('badgeTotalLoyaltyGifts');

            if (badgeV) badgeV.textContent = kpisVouchers.totalVouchers || 8;
            if (badgeF) badgeF.textContent = kpisFlash.totalProducts || 4;
            if (badgeL && Array.isArray(gifts)) badgeL.textContent = gifts.length || 6;
        } catch (e) {
            console.warn('[updatePromoModuleBadges] error:', e);
        }
    }

    // --------------------------------------------------------
    // 5.1 TAB 1: MÃ GIẢM GIÁ / VOUCHERS
    // --------------------------------------------------------
    async function loadVouchersTab(resetPage = false) {
        if (resetPage) {
            state.promoCurrentPage = 1;
        }

        // Cập nhật 4 thẻ KPI Vouchers
        try {
            const kpis = ReveAdminAPI.getPromotionKpiMetrics();
            const elTotal = document.getElementById('promoStatTotalVouchers');
            const elActive = document.getElementById('promoStatActiveVouchers');
            const elUsage = document.getElementById('promoStatUsages');
            const elDiscount = document.getElementById('promoStatTotalDiscount');

            if (elTotal) elTotal.textContent = formatNumberVi(kpis.totalVouchers || 0);
            if (elActive) elActive.textContent = formatNumberVi(kpis.activeVouchers || 0);
            if (elUsage) elUsage.textContent = formatNumberVi(kpis.totalUsages || kpis.usageCount || 0);
            if (elDiscount) elDiscount.textContent = formatCurrency(kpis.totalDiscount || kpis.totalDiscountSpent || 0);
        } catch (e) {
            console.error('Lỗi tính KPI voucher:', e);
        }

        // Lấy danh sách phân trang và lọc từ API (bất đồng bộ)
        try {
            const result = await ReveAdminAPI.getPromotions({
                search: state.promoFilterSearch || '',
                type: state.promoFilterType || 'all',
                status: state.promoFilterStatus || 'all',
                scope: state.promoFilterScope || 'all',
                sort: state.promoFilterSort || 'default',
                page: state.promoCurrentPage || 1,
                pageSize: state.promoPageSize || 10
            });

            const summaryEl = document.getElementById('promoVoucherCountSummary');
            const items = (result && Array.isArray(result.data)) ? result.data : [];
            const total = (result && (result.totalCount || result.total)) || items.length;

            if (summaryEl) {
                summaryEl.textContent = `Hiển thị ${items.length} / ${total} chương trình voucher khuyến mãi`;
            }

            renderPromotionsTable(items);
            renderPromoPagination(total, (result && result.page) || 1, (result && result.pageSize) || 10);
        } catch (err) {
            console.error('Lỗi tải danh sách voucher:', err);
            const tbody = document.getElementById('promotionsTableBody');
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:#c62828;">Lỗi khi tải voucher: ${err.message}</td></tr>`;
            }
        }
    }

    function renderPromotionsTable(vouchers) {
        const tbody = document.getElementById('promotionsTableBody');
        if (!tbody) return;

        if (!vouchers || vouchers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding: 40px 20px; color: #888;">
                        <i class="fa-solid fa-ticket-simple" style="font-size: 32px; margin-bottom: 12px; color: #ccc; display: block;"></i>
                        Không tìm thấy mã giảm giá nào phù hợp với bộ lọc hiện tại.
                    </td>
                </tr>
            `;
            return;
        }

        const canEditPromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit');
        const canDeletePromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'delete');
        const fmtPromoDate = (val) => {
            if (!val) return '--';
            const dt = new Date(val);
            if (Number.isNaN(dt.getTime())) return '--';
            const dd = String(dt.getDate()).padStart(2, '0');
            const mm = String(dt.getMonth() + 1).padStart(2, '0');
            const yyyy = dt.getFullYear();
            return `${dd}/${mm}/${yyyy}`;
        };
        const fmtPct = (val) => String(val).replace('.', ',');

        tbody.innerHTML = vouchers.map(v => {
            // Giá trị ưu đãi
            let discountDisplay = '';
            const dVal = v.discountValue || 0;
            const maxVal = v.maxDiscount || v.maxDiscountAmount || 0;
            const dType = v.discountType || 'PERCENT';

            if (dType === 'PERCENTAGE' || dType === 'PERCENT') {
                discountDisplay = `<strong style="color:var(--color-primary); font-size:14px;">Giảm ${fmtPct(dVal)}%</strong>`;
                if (maxVal) {
                    discountDisplay += `<br><small style="color:#666;">Tối đa: ${formatCurrency(maxVal)}</small>`;
                }
            } else if (dType === 'FIXED_AMOUNT' || dType === 'FIXED') {
                discountDisplay = `<strong style="color:var(--color-primary); font-size:14px;">Giảm ${formatCurrency(dVal)}</strong>`;
            } else if (dType === 'FREE_SHIPPING' || dType === 'FREESHIP') {
                discountDisplay = `<strong style="color:#2E7D32; font-size:14px;">Miễn phí giao hàng</strong>`;
                if (maxVal) {
                    discountDisplay += `<br><small style="color:#666;">Tối đa: ${formatCurrency(maxVal)}</small>`;
                }
            }

            // Điều kiện & Phạm vi
            const minSpend = v.minOrderValue ? `Đơn từ ${formatCurrency(v.minOrderValue)}` : 'Đơn từ 0 đ';
            let scopeBadge = '<span class="badge" style="background:#EFEBE9; color:#4E342E; font-size:11px;">Toàn hệ thống</span>';
            const channel = v.scopeChannel || (Array.isArray(v.applicableChannels) ? v.applicableChannels[0] : 'all');
            if (channel === 'WEB') scopeBadge = '<span class="badge" style="background:#E3F2FD; color:#1565C0; font-size:11px;">Chỉ Website</span>';
            if (channel === 'POS') scopeBadge = '<span class="badge" style="background:#E8F5E9; color:#2E7D32; font-size:11px;">Chỉ Tại quầy</span>';
            const newCustTag = v.isNewCustomerOnly ? ' <span class="badge" style="background:#F3E5F5; color:#6A1B9A; font-size:10.5px;">Khách mới</span>' : '';

            // Tiến độ sử dụng ngân sách
            const usedCount = v.usedCount || v.usageCount || 0;
            const usageLimit = v.usageLimit ? `${formatNumberVi(v.usageLimit)}` : '∞';
            const spentAmt = (v.stats && v.stats.totalDiscount) ? formatCurrency(v.stats.totalDiscount) : (v.totalDiscountSpent ? formatCurrency(v.totalDiscountSpent) : '0 đ');

            // Thời hạn dd/mm/yyyy
            const startStr = fmtPromoDate(v.startDate);
            const endStr = fmtPromoDate(v.endDate);

            // Trạng thái hiển thị (tự động chuyển Hết lượt nếu đã đạt/vượt usageLimit)
            let statusBadge = '';
            const rawStatusKey = v.status || 'ACTIVE';
            const isOverLimit = Boolean(v.usageLimit && usedCount >= v.usageLimit);
            const statusKey = (isOverLimit && rawStatusKey === 'ACTIVE') ? 'DEPLETED' : rawStatusKey;
            const isNeedsUpdate = statusKey === 'NEEDS_UPDATE' || Boolean(v.requiresUpdate);

            if (isNeedsUpdate) {
                statusBadge = '<span class="badge" style="background:#FFF3E0; color:#E65100; border:1px solid #FFE0B2;"><i class="fa-solid fa-triangle-exclamation"></i> Cần cập nhật</span>';
            } else if (statusKey === 'ACTIVE') {
                statusBadge = '<span class="badge badge-completed"><i class="fa-solid fa-circle-check"></i> Đang áp dụng</span>';
            } else if (statusKey === 'UPCOMING') {
                statusBadge = '<span class="badge badge-warning"><i class="fa-solid fa-clock"></i> Sắp áp dụng</span>';
            } else if (statusKey === 'PAUSED') {
                statusBadge = '<span class="badge badge-secondary"><i class="fa-solid fa-pause"></i> Tạm dừng</span>';
            } else if (statusKey === 'DISCONTINUED') {
                statusBadge = '<span class="badge badge-secondary"><i class="fa-solid fa-ban"></i> Ngừng áp dụng</span>';
            } else if (statusKey === 'EXPIRED') {
                statusBadge = '<span class="badge badge-danger"><i class="fa-solid fa-calendar-xmark"></i> Hết hạn</span>';
            } else if (statusKey === 'DEPLETED') {
                statusBadge = '<span class="badge badge-danger"><i class="fa-solid fa-box-archive"></i> Hết lượt</span>';
            }

            // Ghi chú nếu là voucher di sản VIPREVE
            const codeWarningHtml = isNeedsUpdate ? `
                <div class="voucher-needs-update-badge" title="Chính sách hạng thành viên cũ đã bãi bỏ. Cần cập nhật tiêu chí trước khi mở lại.">
                    <i class="fa-solid fa-triangle-exclamation"></i> Hạng VIP bãi bỏ - Cần cập nhật
                </div>
            ` : '';

            const isChecked = statusKey === 'ACTIVE' && !isNeedsUpdate;
            const isToggleDisabled = !canEditPromo || statusKey === 'EXPIRED' || statusKey === 'DEPLETED' || statusKey === 'DISCONTINUED' || isNeedsUpdate;

            return `
                <tr>
                    <td>
                        <span class="voucher-code-badge" onclick="ReveAdminApp.openPromoDetailModal('${v.id}')" title="Xem chi tiết hiệu quả">${v.code}</span>
                        ${codeWarningHtml}
                    </td>
                    <td>
                        <div style="font-weight:600; color:var(--color-text-dark);">${escapeHtml(v.name || '')}</div>
                        <div>${discountDisplay}</div>
                    </td>
                    <td>
                        <div style="font-size:12.5px; font-weight:500;">${minSpend}</div>
                        <div style="margin-top:4px;">${scopeBadge}${newCustTag}</div>
                    </td>
                    <td>
                        <div style="font-size:12px; color:#555;">Từ: <strong>${startStr}</strong></div>
                        <div style="font-size:12px; color:#555;">Đến: <strong>${endStr}</strong></div>
                    </td>
                    <td style="text-align: center;">
                        <div><strong>${formatNumberVi(usedCount)}</strong> / ${usageLimit}</div>
                        <div style="font-size:11px; color:#C62828; margin-top:2px;" title="Tổng ngân sách ưu đãi đã sử dụng">
                            ${spentAmt}
                        </div>
                    </td>
                    <td style="text-align: center;">
                        <div style="margin-bottom:4px;">${statusBadge}</div>
                        <label class="switch" style="transform: scale(0.85); transform-origin: center center;" title="${isToggleDisabled ? 'Không thể bật/tắt voucher ở trạng thái này' : 'Bật / Tắt trạng thái'}">
                            <input type="checkbox" ${isChecked ? 'checked' : ''} ${isToggleDisabled ? 'disabled' : ''} onchange="ReveAdminApp.togglePromotionStatus('${v.id}')">
                            <span class="slider round"></span>
                        </label>
                    </td>
                    <td style="text-align: right;">
                        <button type="button" class="btn-action" onclick="ReveAdminApp.openPromoDetailModal('${v.id}')" title="Xem chi tiết hiệu quả" style="padding:4px 7px; font-size:12px; color:#1976D2;">
                            <i class="fa-solid fa-chart-line"></i>
                        </button>
                        ${canEditPromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.openEditPromoModal('${v.id}')" title="Chỉnh sửa Voucher" style="padding:4px 7px; font-size:12px; color:#666;">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>` : ''}
                        ${canDeletePromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.promptDeletePromotion('${v.id}')" title="${usedCount > 0 ? 'Ngừng áp dụng Voucher' : 'Xóa Voucher'}" style="padding:4px 7px; font-size:12px; color:#D32F2F;">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderPromoPagination(total, page, pageSize) {
        const container = document.getElementById('promoVouchersPagination');
        if (!container) return;

        const totalPages = Math.ceil(total / pageSize) || 1;
        const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
        const toItem = Math.min(page * pageSize, total);

        let html = `<div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span>Hiển thị <strong>${fromItem} - ${toItem}</strong> trong tổng số <strong>${formatNumberVi(total)}</strong> mã giảm giá</span>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:#666;">
                Hiển thị:
                <select class="form-control form-select" style="height:28px; padding:0 22px 0 8px; font-size:12px; width:auto;" onchange="ReveAdminApp.changePromoPageSize(this.value)">
                    <option value="10" ${Number(pageSize) === 10 ? 'selected' : ''}>10 / trang</option>
                    <option value="20" ${Number(pageSize) === 20 ? 'selected' : ''}>20 / trang</option>
                    <option value="50" ${Number(pageSize) === 50 ? 'selected' : ''}>50 / trang</option>
                </select>
            </label>
        </div>`;
        html += `<div style="display: flex; gap: 4px; align-items: center;">`;
        html += `<button type="button" class="btn-page-nav" ${page <= 1 ? 'disabled' : ''} onclick="ReveAdminApp.changePromoPage(${page - 1})"><i class="fa-solid fa-chevron-left"></i></button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
                html += `<button type="button" class="btn-page-num ${i === page ? 'active' : ''}" onclick="ReveAdminApp.changePromoPage(${i})">${i}</button>`;
            } else if (i === page - 2 || i === page + 2) {
                html += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        html += `<button type="button" class="btn-page-nav" ${page >= totalPages ? 'disabled' : ''} onclick="ReveAdminApp.changePromoPage(${page + 1})"><i class="fa-solid fa-chevron-right"></i></button>`;
        html += `</div>`;
        container.innerHTML = html;
    }

    async function onPromoSearchInput(val) {
        state.promoFilterSearch = (val || '').trim();
        await loadVouchersTab(true);
    }

    async function onPromoFilterChange() {
        const typeEl = document.getElementById('filterPromoType');
        const statusEl = document.getElementById('filterPromoStatus');
        const scopeEl = document.getElementById('filterPromoScope');
        const sortEl = document.getElementById('filterPromoSort');

        state.promoFilterType = typeEl ? typeEl.value : 'all';
        state.promoFilterStatus = statusEl ? statusEl.value : 'all';
        state.promoFilterScope = scopeEl ? scopeEl.value : 'all';
        state.promoFilterSort = sortEl ? sortEl.value : 'default';

        await loadVouchersTab(true);
    }

    async function resetPromoFilters() {
        state.promoFilterSearch = '';
        state.promoFilterType = 'all';
        state.promoFilterStatus = 'all';
        state.promoFilterScope = 'all';
        state.promoFilterSort = 'default';
        state.promoCurrentPage = 1;

        const searchEl = document.getElementById('searchPromoInput');
        const typeEl = document.getElementById('filterPromoType');
        const statusEl = document.getElementById('filterPromoStatus');
        const scopeEl = document.getElementById('filterPromoScope');
        const sortEl = document.getElementById('filterPromoSort');

        if (searchEl) searchEl.value = '';
        if (typeEl) typeEl.value = 'all';
        if (statusEl) statusEl.value = 'all';
        if (scopeEl) scopeEl.value = 'all';
        if (sortEl) sortEl.value = 'default';

        await loadVouchersTab(true);
    }

    async function changePromoPage(page) {
        state.promoCurrentPage = page;
        await loadVouchersTab(false);
    }

    async function changePromoPageSize(size) {
        state.promoPageSize = parseInt(size, 10) || 10;
        await loadVouchersTab(true);
    }

    function openAddPromoModal() {
        state.currentEditingPromoId = null;
        const form = document.getElementById('formPromotion');
        if (form) form.reset();

        const titleEl = document.getElementById('promoModalTitle');
        if (titleEl) titleEl.textContent = 'Tạo Mã Voucher Khuyến Mãi Mới';

        const idInput = document.getElementById('promoFormId');
        if (idInput) idInput.value = '';

        const codeInput = document.getElementById('promoFormCode');
        if (codeInput) {
            codeInput.readOnly = false;
            codeInput.value = '';
        }

        const today = new Date().toISOString().split('T')[0];
        const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const startEl = document.getElementById('promoFormStartDate');
        const endEl = document.getElementById('promoFormEndDate');
        if (startEl) startEl.value = today;
        if (endEl) endEl.value = nextMonth;

        function initPromoDescriptionEditor() {
            const container = document.getElementById('promoEditorContainer');
            if (!container) return null;
            if (window._revePromoDescEditor) return window._revePromoDescEditor;
            if (typeof window.ReveRichEditor === 'function') {
                window._revePromoDescEditor = new window.ReveRichEditor({
                    container: '#promoEditorContainer',
                    placeholder: 'Nội dung chương trình và thể lệ áp dụng hiển thị cho khách hàng...',
                    minHeight: '150px',
                    maxHeight: '220px',
                    syncTextareaId: 'promoFormDesc'
                });
            }
            return window._revePromoDescEditor;
        }

        try {
            const ed = initPromoDescriptionEditor();
            if (ed) {
                ed.setReadOnly(Boolean(window.ReveAdminAccess && state.accessCtx && !ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'create') && !ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit')));
                ed.clear();
            }
        } catch (_) {}

        onPromoTypeChange('PERCENT');
        openModal('modalPromoForm');
    }

    async function openEditPromoModal(id) {
        try {
            const promo = await ReveAdminAPI.getPromotionById(id);
            if (!promo) {
                showToast('Không tìm thấy thông tin mã giảm giá!', 'error');
                return;
            }

            state.currentEditingPromoId = promo.id;
            const titleEl = document.getElementById('promoModalTitle');
            if (titleEl) titleEl.textContent = `Chỉnh Sửa Voucher: ${promo.code}`;

            const idInput = document.getElementById('promoFormId');
            const codeInput = document.getElementById('promoFormCode');
            const typeSelect = document.getElementById('promoFormType');
            const nameInput = document.getElementById('promoFormName');
            const valueInput = document.getElementById('promoFormValue');
            const maxInput = document.getElementById('promoFormMaxDiscount');
            const minOrderInput = document.getElementById('promoFormMinOrder');
            const usageLimitInput = document.getElementById('promoFormUsageLimit');
            const perCustInput = document.getElementById('promoFormPerCustomerLimit');
            const scopeSelect = document.getElementById('promoFormScopeChannel');
            const startInput = document.getElementById('promoFormStartDate');
            const endInput = document.getElementById('promoFormEndDate');
            const descInput = document.getElementById('promoFormDesc');
            const newCustCheck = document.getElementById('promoFormNewCustOnly');

            if (idInput) idInput.value = promo.id || '';
            if (codeInput) {
                codeInput.value = promo.code || '';
                const uCount = promo.usedCount || promo.usageCount || 0;
                codeInput.readOnly = Boolean(uCount > 0);
            }

            let pType = 'PERCENT';
            if (promo.discountType === 'FIXED_AMOUNT' || promo.discountType === 'FIXED') pType = 'FIXED';
            if (promo.discountType === 'FREE_SHIPPING' || promo.discountType === 'FREESHIP') pType = 'FREESHIP';
            if (typeSelect) typeSelect.value = pType;

            if (nameInput) nameInput.value = promo.name || '';
            if (valueInput) valueInput.value = promo.discountValue || '';
            if (maxInput) maxInput.value = promo.maxDiscount || promo.maxDiscountAmount || '';
            if (minOrderInput) minOrderInput.value = promo.minOrderValue || 0;
            if (usageLimitInput) usageLimitInput.value = promo.usageLimit || '';
            if (perCustInput) perCustInput.value = promo.perCustomerLimit || promo.usageLimitPerUser || 1;
            if (scopeSelect) {
                const ch = promo.scopeChannel || (Array.isArray(promo.applicableChannels) ? promo.applicableChannels[0] : 'all');
                scopeSelect.value = ch || 'all';
            }
            if (startInput) startInput.value = promo.startDate ? promo.startDate.split('T')[0] : '';
            if (endInput) endInput.value = promo.endDate ? promo.endDate.split('T')[0] : '';
            if (descInput) descInput.value = promo.description || '';
            const promoEd = (() => {
                const container = document.getElementById('promoEditorContainer');
                if (!container) return null;
                if (window._revePromoDescEditor) return window._revePromoDescEditor;
                if (typeof window.ReveRichEditor === 'function') {
                    window._revePromoDescEditor = new window.ReveRichEditor({
                        container: '#promoEditorContainer',
                        placeholder: 'Nội dung chương trình và thể lệ áp dụng hiển thị cho khách hàng...',
                        minHeight: '150px',
                        maxHeight: '220px',
                        syncTextareaId: 'promoFormDesc'
                    });
                }
                return window._revePromoDescEditor;
            })();
            if (promoEd) {
                promoEd.setReadOnly(Boolean(window.ReveAdminAccess && state.accessCtx && !ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit')));
                promoEd.setHtml(promo.description || '');
            }
            if (newCustCheck) newCustCheck.checked = Boolean(promo.isNewCustomerOnly || promo.newCustomerOnly);

            onPromoTypeChange(pType);
            openModal('modalPromoForm');
        } catch (err) {
            showToast('Lỗi khi mở thông tin voucher: ' + err.message, 'error');
        }
    }

    function onPromoTypeChange(typeVal) {
        const val = typeVal || document.getElementById('promoFormType')?.value || 'PERCENT';
        const lblVal = document.getElementById('lblPromoFormValue');
        const wrapMax = document.getElementById('wrapPromoMaxDiscount');

        if (val === 'PERCENT') {
            if (lblVal) lblVal.textContent = 'Mức giảm (%):';
            if (wrapMax) wrapMax.style.display = 'block';
        } else if (val === 'FIXED') {
            if (lblVal) lblVal.textContent = 'Mức giảm (VNĐ):';
            if (wrapMax) wrapMax.style.display = 'none';
        } else if (val === 'FREESHIP') {
            if (lblVal) lblVal.textContent = 'Hỗ trợ tối đa phí ship (VNĐ):';
            if (wrapMax) wrapMax.style.display = 'none';
        }
    }

    async function handleSavePromotion(e) {
        if (e && e.preventDefault) e.preventDefault();

        const id = document.getElementById('promoFormId')?.value;
        const code = (document.getElementById('promoFormCode')?.value || '').trim().toUpperCase();
        const typeVal = document.getElementById('promoFormType')?.value || 'PERCENT';
        const name = (document.getElementById('promoFormName')?.value || '').trim();
        const discountValue = parseFloat(document.getElementById('promoFormValue')?.value || '0');
        const maxDiscount = parseFloat(document.getElementById('promoFormMaxDiscount')?.value || '0') || null;
        const minOrderValue = parseFloat(document.getElementById('promoFormMinOrder')?.value || '0') || 0;
        const usageLimit = parseInt(document.getElementById('promoFormUsageLimit')?.value || '0', 10) || null;
        const perCustomerLimit = parseInt(document.getElementById('promoFormPerCustomerLimit')?.value || '1', 10) || 1;
        const scopeChannel = document.getElementById('promoFormScopeChannel')?.value || 'all';
        const startDate = document.getElementById('promoFormStartDate')?.value;
        const endDate = document.getElementById('promoFormEndDate')?.value;
        const desc = window._revePromoDescEditor
            ? window._revePromoDescEditor.getHtml()
            : (document.getElementById('promoFormDesc')?.value || '').trim();
        const isNewCustomerOnly = Boolean(document.getElementById('promoFormNewCustOnly')?.checked);

        // Validation
        if (!code) {
            showToast('Vui lòng nhập mã Voucher (viết hoa liền không dấu)!', 'warning');
            return;
        }
        if (!name) {
            showToast('Vui lòng nhập tên chương trình Voucher!', 'warning');
            return;
        }
        if (discountValue <= 0) {
            showToast('Giá trị ưu đãi phải lớn hơn 0!', 'warning');
            return;
        }
        if (typeVal === 'PERCENT' && discountValue > 100) {
            showToast('Phần trăm giảm giá không được vượt quá 100%!', 'warning');
            return;
        }
        if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
            showToast('Ngày bắt đầu không được sau ngày kết thúc!', 'warning');
            return;
        }

        const promoData = {
            id: id ? Number(id) : undefined,
            code,
            name,
            description: desc,
            discountType: typeVal,
            discountValue,
            maxDiscount,
            minOrderValue,
            usageLimit,
            perCustomerLimit,
            applicableChannels: scopeChannel === 'all' ? ['all'] : [scopeChannel],
            isNewCustomerOnly,
            startDate: startDate || new Date().toISOString().slice(0, 10),
            endDate: endDate || '2026-12-31',
            status: 'ACTIVE'
        };

        try {
            await ReveAdminAPI.savePromotion(promoData);
            showToast(id ? 'Đã cập nhật mã giảm giá thành công!' : 'Đã tạo mã giảm giá mới thành công!', 'success');
            closeModal('modalPromoForm');
            await loadVouchersTab();
            await updatePromoModuleBadges();
        } catch (err) {
            showToast(err.message || 'Lỗi khi lưu mã giảm giá', 'error');
        }
    }

    function openPromoConfirmModal({ title, messageHtml, confirmText, cancelText = 'Đóng', onConfirm = null }) {
        const titleEl = document.getElementById('promoConfirmTitle');
        const msgEl = document.getElementById('promoConfirmMessage');
        const btnOk = document.getElementById('btnPromoConfirmOk');
        const btnCancel = document.getElementById('btnPromoConfirmCancel');

        if (titleEl) titleEl.textContent = title || 'Thông báo';
        if (msgEl) msgEl.innerHTML = messageHtml || '';
        if (btnCancel) btnCancel.textContent = cancelText;

        if (btnOk) {
            if (typeof onConfirm === 'function' && confirmText) {
                btnOk.textContent = confirmText;
                btnOk.style.display = 'inline-flex';
                btnOk.onclick = async () => {
                    closeModal('modalPromoConfirm');
                    await onConfirm();
                };
            } else {
                btnOk.style.display = 'none';
                btnOk.onclick = null;
            }
        }
        openModal('modalPromoConfirm');
    }

    async function togglePromotionStatus(id) {
        try {
            const promo = await ReveAdminAPI.getPromotionById(id);
            if (!promo) return;

            if (promo.status === 'NEEDS_UPDATE' || promo.requiresUpdate) {
                openPromoConfirmModal({
                    title: 'Không thể kích hoạt mã giảm giá',
                    messageHtml: `<p style="margin:0;">Mã giảm giá <strong>${escapeHtml(promo.code)}</strong> thuộc chính sách hạng thành viên cũ đã bãi bỏ. Vui lòng bấm <strong>Sửa</strong> để cập nhật điều kiện áp dụng mới trước khi kích hoạt lại.</p>`,
                    confirmText: 'Mở cập nhật',
                    onConfirm: async () => openEditPromoModal(promo.id)
                });
                await loadVouchersTab();
                return;
            }

            const res = await ReveAdminAPI.togglePromotionStatus(id);
            if (res) {
                const statusLabel = res.status === 'ACTIVE' ? 'Đang áp dụng' : (res.status === 'UPCOMING' ? 'Sắp áp dụng' : 'Tạm dừng');
                showToast(`Đã chuyển trạng thái Voucher sang "${statusLabel}"`, 'info');
                await loadVouchersTab();
            }
        } catch (err) {
            showToast(err.message || 'Không thể đổi trạng thái', 'error');
            await loadVouchersTab();
        }
    }

    async function promptDeletePromotion(id) {
        try {
            const promo = await ReveAdminAPI.getPromotionById(id);
            if (!promo) return;

            const uCount = promo.usedCount || promo.usageCount || 0;
            const spent = (promo.stats && promo.stats.totalDiscount) || promo.totalDiscountSpent || 0;

            if (uCount > 0) {
                openPromoConfirmModal({
                    title: 'Không thể xóa mã giảm giá',
                    messageHtml: `<p style="margin:0 0 8px 0;">Mã giảm giá <strong>${escapeHtml(promo.code)}</strong> đã phát sinh <strong>${formatNumberVi(uCount)} lượt sử dụng</strong> với tổng ưu đãi <strong>${formatCurrency(spent)}</strong>.</p><p style="margin:0; color:#5D4037;">Theo quy chuẩn kiểm toán kế toán, bạn không thể xóa vật lý mã đã có giao dịch. Bạn có muốn chuyển mã sang trạng thái <strong>Ngừng áp dụng</strong>?</p>`,
                    confirmText: 'Ngừng áp dụng',
                    cancelText: 'Đóng',
                    onConfirm: async () => {
                        const res = await ReveAdminAPI.deletePromotion(id);
                        showToast(res?.message || `Đã chuyển mã "${promo.code}" sang Ngừng áp dụng.`, 'success');
                        await loadVouchersTab();
                        await updatePromoModuleBadges();
                    }
                });
                return;
            }

            openPromoConfirmModal({
                title: 'Xác nhận xóa mã giảm giá',
                messageHtml: `<p style="margin:0;">Bạn có chắc chắn muốn xóa mã giảm giá <strong>${escapeHtml(promo.code)}</strong>? Thao tác này không thể hoàn tác.</p>`,
                confirmText: 'Xóa mã',
                cancelText: 'Hủy',
                onConfirm: async () => {
                    await ReveAdminAPI.deletePromotion(id);
                    showToast(`Đã xóa mã giảm giá "${promo.code}"!`, 'success');
                    await loadVouchersTab();
                    await updatePromoModuleBadges();
                }
            });
        } catch (err) {
            showToast(err.message || 'Lỗi xóa voucher', 'error');
        }
    }

    async function openPromoDetailModal(id) {
        try {
            const promo = await ReveAdminAPI.getPromotionById(id);
            if (!promo) {
                showToast('Không tìm thấy thông tin chi tiết mã giảm giá!', 'error');
                return;
            }

            state.currentDetailPromoId = promo.id;

            // Tiêu đề & Badge
            const codeBadge = document.getElementById('promoDetailCodeBadge');
            const titleEl = document.getElementById('promoDetailTitle');
            if (codeBadge) codeBadge.textContent = promo.code;
            if (titleEl) titleEl.textContent = `Chi Tiết Voucher: ${promo.name}`;

            // 4 KPI Mini Cards
            const usageEl = document.getElementById('promoDetailStatUsages');
            const custEl = document.getElementById('promoDetailStatCustomers');
            const revEl = document.getElementById('promoDetailStatRevenue');
            const discEl = document.getElementById('promoDetailStatDiscount');

            const usageCount = promo.usedCount || promo.usageCount || 0;
            const discountSpent = (promo.stats && promo.stats.totalDiscount) || promo.totalDiscountSpent || 0;
            const appliedOrderRev = (promo.stats && promo.stats.totalRevenue) || 0;
            const uniqueCustomers = (promo.stats && promo.stats.customerCount) || 0;

            if (usageEl) usageEl.textContent = `${formatNumberVi(usageCount)} lượt`;
            if (custEl) custEl.textContent = uniqueCustomers ? `${formatNumberVi(uniqueCustomers)} khách` : 'Chưa thống kê';
            if (revEl) revEl.textContent = formatCurrency(appliedOrderRev);
            if (discEl) discEl.textContent = formatCurrency(discountSpent);

            // Cảnh báo nếu là voucher di sản VIPREVE
            const alertBox = document.getElementById('promoDetailNeedsUpdateAlert');
            const reasonText = document.getElementById('promoDetailNeedsUpdateReason');
            const isNeedsUpdate = promo.status === 'NEEDS_UPDATE' || Boolean(promo.requiresUpdate);

            if (isNeedsUpdate) {
                if (reasonText) reasonText.textContent = promo.updateReason || 'Chính sách hạng thành viên cũ đã bãi bỏ. Cần cập nhật tiêu chí trước khi mở lại.';
                if (alertBox) alertBox.style.display = 'block';
            } else {
                if (alertBox) alertBox.style.display = 'none';
            }

            // Quy tắc & Thể lệ
            let discountText = '';
            const dType = promo.discountType || 'PERCENT';
            const dVal = promo.discountValue || 0;
            if (dType === 'PERCENTAGE' || dType === 'PERCENT') {
                discountText = `Giảm ${dVal}%`;
            } else if (dType === 'FIXED_AMOUNT' || dType === 'FIXED') {
                discountText = `Giảm ${formatCurrency(dVal)}`;
            } else {
                discountText = 'Miễn phí giao hàng toàn quốc';
            }

            const discValEl = document.getElementById('promoDetailDiscountVal');
            const maxDiscEl = document.getElementById('promoDetailMaxDiscount');
            const minOrderEl = document.getElementById('promoDetailMinOrder');
            const dateRangeEl = document.getElementById('promoDetailDateRange');
            const channelsEl = document.getElementById('promoDetailChannels');
            const custLimitEl = document.getElementById('promoDetailCustomerLimit');
            const descTextEl = document.getElementById('promoDetailDescText');

            const maxVal = promo.maxDiscount || promo.maxDiscountAmount;
            if (discValEl) discValEl.textContent = discountText;
            if (maxDiscEl) maxDiscEl.textContent = maxVal ? formatCurrency(maxVal) : 'Không giới hạn';
            if (minOrderEl) minOrderEl.textContent = promo.minOrderValue ? formatCurrency(promo.minOrderValue) : '0 đ (Không yêu cầu)';
            if (dateRangeEl) dateRangeEl.textContent = `${formatDate(promo.startDate)} - ${formatDate(promo.endDate)}`;
            if (channelsEl) {
                const ch = promo.scopeChannel || (Array.isArray(promo.applicableChannels) ? promo.applicableChannels[0] : 'all');
                channelsEl.textContent = ch === 'WEB' ? 'Chỉ Website' : (ch === 'POS' ? 'Chỉ Tại quầy' : 'Tất cả kênh bán');
            }
            if (custLimitEl) custLimitEl.textContent = `${promo.perCustomerLimit || promo.usageLimitPerUser || 1} lượt / khách hàng`;
            if (descTextEl) {
                if (!promo.description) {
                    descTextEl.textContent = 'Chưa có mô tả chi tiết.';
                } else if (typeof window.sanitizeProductHtml === 'function') {
                    descTextEl.innerHTML = window.sanitizeProductHtml(promo.description);
                } else {
                    descTextEl.textContent = promo.description;
                }
            }

            // Bảng đơn hàng gần nhất sử dụng voucher (từ dữ liệu đơn hàng thực tế)
            const ordersTbody = document.getElementById('promoDetailOrdersBody');
            if (ordersTbody) {
                const recentOrders = Array.isArray(promo.recentOrders) ? promo.recentOrders : [];
                if (recentOrders.length === 0) {
                    ordersTbody.innerHTML = `
                        <tr>
                            <td colspan="5" style="text-align:center; padding:18px 12px; color:#7A6E65; font-size:12px;">
                                Chưa có đơn hàng khớp mã <strong>${escapeHtml(promo.code)}</strong> trong tập đơn hàng hiện tại trên trình duyệt (chỉ số tích lũy phía trên bao gồm toàn bộ lịch sử kỳ báo cáo).
                            </td>
                        </tr>
                    `;
                } else {
                    ordersTbody.innerHTML = recentOrders.map(o => `
                        <tr>
                            <td><code>${escapeHtml(o.orderCode || '')}</code></td>
                            <td><strong>${escapeHtml(o.customerName || 'Khách lẻ')}</strong></td>
                            <td style="font-size:12px; color:#666;">${o.createdAt ? formatDate(o.createdAt, true) : '--'}</td>
                            <td style="text-align:right; color:#E65100; font-weight:600;">-${formatCurrency(o.discountAmount || 0)}</td>
                            <td style="text-align:right; font-weight:600;">${formatCurrency(o.totalAmount || 0)}</td>
                        </tr>
                    `).join('');
                }
            }

            openModal('modalPromoDetail');
        } catch (err) {
            showToast('Lỗi khi mở chi tiết voucher: ' + err.message, 'error');
        }
    }

    // --------------------------------------------------------
    // 5.2 TAB 2: FLASH SALE (GIỜ VÀNG GIÁ SỐC)
    // --------------------------------------------------------
    async function loadFlashSalesTab(resetPage = false) {
        // Cập nhật 4 KPI Flash Sale
        try {
            const kpis = ReveAdminAPI.getFlashSaleKpiMetrics();
            const elHappening = document.getElementById('flashStatHappening');
            const elUpcoming = document.getElementById('flashStatUpcoming');
            const elSold = document.getElementById('flashStatSold');
            const elDiscount = document.getElementById('flashStatDiscount');

            if (elHappening) elHappening.textContent = formatNumberVi(kpis.happeningCount || kpis.runningSales || 0);
            if (elUpcoming) elUpcoming.textContent = formatNumberVi(kpis.upcomingCount || kpis.upcomingSales || 0);
            if (elSold) elSold.textContent = `${formatNumberVi(kpis.totalSold || kpis.totalSoldUnits || 0)} suất`;
            if (elDiscount) elDiscount.textContent = formatCurrency(kpis.totalDiscountValue || kpis.totalSubsidy || 0);
        } catch (e) {
            console.error('Lỗi tính KPI flash sale:', e);
        }

        // Lấy danh sách Flash Sales bất đồng bộ
        try {
            const result = await ReveAdminAPI.getFlashSales({
                search: state.flashSaleFilterSearch || '',
                status: state.flashSaleFilterStatus || 'all'
            });

            const items = Array.isArray(result) ? result : ((result && Array.isArray(result.data)) ? result.data : []);
            const total = Array.isArray(result) ? result.length : ((result && (result.totalCount || result.total)) || items.length);

            const summaryEl = document.getElementById('flashSaleCountSummary');
            if (summaryEl) {
                summaryEl.textContent = `Hiển thị ${items.length} / ${total} chương trình Flash Sale`;
            }

            if (typeof ReveAdminAPI.getProducts === 'function') {
                try {
                    const prodRes = await ReveAdminAPI.getProducts({ page: 1, pageSize: 200 });
                    const prodList = Array.isArray(prodRes) ? prodRes : (Array.isArray(prodRes?.data) ? prodRes.data : []);
                    const prodById = new Map();
                    const prodByName = new Map();
                    prodList.forEach(p => {
                        if (p && p.id != null) prodById.set(String(p.id), p);
                        if (p && p.name) prodByName.set(String(p.name).trim().toLowerCase(), p);
                    });
                    items.forEach(fs => {
                        if (fs.image === '/assets/images/products/ca-phe/ca-phe-reve.png') {
                            fs.image = '/assets/images/products/ca-phe/caphe-reve.png';
                        } else if (fs.image === '/assets/images/products/tra-matcha/matcha-dau.png') {
                            fs.image = '/assets/images/products/tra/matcha-dau.png';
                        }
                        const matched = (fs.productId != null && prodById.get(String(fs.productId)))
                            || (fs.productName && prodByName.get(String(fs.productName).trim().toLowerCase()));
                        if (matched) {
                            if (matched.image) {
                                fs.productImage = matched.image;
                                fs.image = matched.image;
                            }
                            if (!fs.productSku && matched.sku) {
                                fs.productSku = matched.sku;
                            }
                        }
                    });
                } catch {}
            }

            renderFlashSalesTable(items);
            startFlashSaleCountdown();
        } catch (err) {
            console.error('Lỗi tải flash sales:', err);
            const tbody = document.getElementById('flashSalesTableBody');
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:#c62828;">Lỗi khi tải Flash Sale: ${err.message}</td></tr>`;
            }
        }
    }

    function renderFlashSalesTable(flashSales) {
        const tbody = document.getElementById('flashSalesTableBody');
        if (!tbody) return;

        if (!flashSales || flashSales.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding: 40px 20px; color: #888;">
                        <i class="fa-solid fa-bolt" style="font-size: 32px; margin-bottom: 12px; color: #ccc; display: block;"></i>
                        Không có chương trình Flash Sale nào phù hợp với bộ lọc hiện tại.
                    </td>
                </tr>
            `;
            return;
        }

        const canEditPromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit');
        const canDeletePromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'delete');
        const fmtFsDateTime = (val) => {
            if (!val) return '--';
            const dt = new Date(val);
            if (Number.isNaN(dt.getTime())) return '--';
            const dd = String(dt.getDate()).padStart(2, '0');
            const mm = String(dt.getMonth() + 1).padStart(2, '0');
            const yyyy = dt.getFullYear();
            const hh = String(dt.getHours()).padStart(2, '0');
            const min = String(dt.getMinutes()).padStart(2, '0');
            return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
        };

        tbody.innerHTML = flashSales.map(fs => {
            const startStr = fmtFsDateTime(fs.startTime);
            const endStr = fmtFsDateTime(fs.endTime);

            // Tiến độ bán (luôn chặn thanh tiến độ tối đa 100%, hiển thị cảnh báo nếu vượt hạn mức)
            const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
            const max = Number(fs.stockQuota || fs.maxQty || 100);
            const pct = max > 0 ? Math.min(100, Math.round((sold / max) * 100)) : 0;
            const overLimitHtml = (max > 0 && sold > max)
                ? `<div style="font-size:11px; color:#C62828; font-weight:600; margin-top:2px;"><i class="fa-solid fa-triangle-exclamation"></i> Vượt hạn mức +${formatNumberVi(sold - max)}</div>`
                : '';

            // Trạng thái & Countdown
            let statusBadge = '';
            let countdownHtml = '';
            const statusKey = fs.status || 'HAPPENING';

            if (statusKey === 'HAPPENING') {
                statusBadge = '<span class="badge badge-warning" style="background:#FFF3E0; color:#E65100; border:1px solid #FFE0B2;"><i class="fa-solid fa-bolt"></i> Đang diễn ra</span>';
                countdownHtml = `<span class="flash-countdown-badge fs-timer-tag" data-target="${fs.endTime}" data-type="end">Kết thúc sau: --:--:--</span>`;
            } else if (statusKey === 'UPCOMING') {
                statusBadge = '<span class="badge badge-secondary"><i class="fa-solid fa-clock"></i> Sắp diễn ra</span>';
                countdownHtml = `<span class="flash-countdown-badge fs-timer-tag" data-target="${fs.startTime}" data-type="start" style="background:#E3F2FD; color:#1565C0;">Bắt đầu sau: --:--:--</span>`;
            } else if (statusKey === 'OUT_OF_STOCK') {
                statusBadge = '<span class="badge badge-danger"><i class="fa-solid fa-box-archive"></i> Hết suất</span>';
                countdownHtml = `<span style="font-size:12px; color:#C62828;">Đã bán hết suất</span>`;
            } else if (statusKey === 'ENDED') {
                statusBadge = '<span class="badge badge-danger"><i class="fa-solid fa-circle-xmark"></i> Đã kết thúc</span>';
                countdownHtml = `<span style="font-size:12px; color:#888;">Đã kết thúc</span>`;
            } else if (statusKey === 'PAUSED') {
                statusBadge = '<span class="badge badge-secondary"><i class="fa-solid fa-pause"></i> Tạm dừng</span>';
                countdownHtml = `<span style="font-size:12px; color:#888;">Tạm ngừng bán</span>`;
            }

            const isChecked = statusKey === 'HAPPENING';
            const isToggleDisabled = !canEditPromo || statusKey === 'ENDED' || statusKey === 'OUT_OF_STOCK';
            const skuText = fs.productSku ? escapeHtml(fs.productSku) : `SP-${fs.productId || '--'}`;
            const pctText = String(fs.discountPercent || 0).replace('.', ',');

            return `
                <tr>
                    <td>
                        <strong style="color:var(--color-primary); cursor:pointer;" onclick="ReveAdminApp.openFlashSaleDetailModal('${fs.id}')">${escapeHtml(fs.title || fs.name || 'Flash Sale')}</strong>
                        <div style="font-size:12px; color:#666;">Mã: <code>${escapeHtml(fs.code || fs.id)}</code></div>
                    </td>
                    <td>
                        <div style="display:flex; align-items:center; gap:10px;">
                            <img src="${fs.image || fs.productImage || '/assets/Reve_logo.png'}" alt="${escapeHtml(fs.productName)}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid #eee;" onerror="this.src='/assets/Reve_logo.png'">
                            <div>
                                <strong style="color:var(--color-text-dark);">${escapeHtml(fs.productName)}</strong>
                                <div style="font-size:11px; color:#666;">SKU: <code>${skuText}</code></div>
                                <div style="font-size:11.5px; color:#888;">Giá niêm yết: ${formatCurrency(fs.originalPrice || 0)}</div>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-weight:700; color:#C62828; font-size:15px;">${formatCurrency(fs.salePrice || 0)}</div>
                        <small style="color:#2E7D32; font-weight:600;">Giảm ${pctText}%</small>
                        <div style="font-size:11px; color:#777; margin-top:2px;">COGS: ${formatCurrency(fs.costPrice || 0)}</div>
                    </td>
                    <td style="text-align: center;">
                        <div><strong>${formatNumberVi(sold)}</strong> / ${formatNumberVi(max)} suất</div>
                        <div style="width:100%; height:6px; background:#e0e0e0; border-radius:3px; margin-top:4px; overflow:hidden;">
                            <div style="width:${pct}%; height:100%; background:${sold > max ? '#C62828' : 'var(--color-primary)'};"></div>
                        </div>
                        ${overLimitHtml}
                    </td>
                    <td>
                        <div style="font-size:11.5px; color:#555;">Từ: ${startStr}</div>
                        <div style="font-size:11.5px; color:#555;">Đến: ${endStr}</div>
                        <div style="margin-top:4px;">${countdownHtml}</div>
                    </td>
                    <td style="text-align: center;">
                        <div style="margin-bottom:4px;">${statusBadge}</div>
                        <label class="switch" style="transform: scale(0.85); transform-origin: center center;" title="${isToggleDisabled ? 'Không thể bật/tắt ở trạng thái này' : 'Bật / Tắt trạng thái'}">
                            <input type="checkbox" ${isChecked ? 'checked' : ''} ${isToggleDisabled ? 'disabled' : ''} onchange="ReveAdminApp.toggleFlashSaleStatus('${fs.id}')">
                            <span class="slider round"></span>
                        </label>
                    </td>
                    <td style="text-align: right;">
                        <button type="button" class="btn-action" onclick="ReveAdminApp.openFlashSaleDetailModal('${fs.id}')" title="Xem chi tiết Flash Sale" style="padding:4px 7px; font-size:12px; color:#1976D2;">
                            <i class="fa-solid fa-chart-line"></i>
                        </button>
                        ${canEditPromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.openEditFlashSaleModal('${fs.id}')" title="Chỉnh sửa Flash Sale" style="padding:4px 7px; font-size:12px; color:#666;">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>` : ''}
                        ${canDeletePromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.promptDeleteFlashSale('${fs.id}')" title="${sold > 0 ? 'Ngừng kích hoạt Flash Sale' : 'Xóa đợt Flash Sale'}" style="padding:4px 7px; font-size:12px; color:#D32F2F;">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function startFlashSaleCountdown() {
        if (state.currentFlashSaleCountdownTimer) {
            clearInterval(state.currentFlashSaleCountdownTimer);
            state.currentFlashSaleCountdownTimer = null;
        }

        const updateTimers = () => {
            const timerElements = document.querySelectorAll('.fs-timer-tag');
            if (!timerElements || timerElements.length === 0) {
                if (state.currentFlashSaleCountdownTimer) {
                    clearInterval(state.currentFlashSaleCountdownTimer);
                    state.currentFlashSaleCountdownTimer = null;
                }
                return;
            }

            const now = new Date().getTime();
            let hasActiveTimer = false;
            timerElements.forEach(el => {
                const targetStr = el.getAttribute('data-target');
                const type = el.getAttribute('data-type') || 'end';
                if (!targetStr) return;

                const targetTime = new Date(targetStr).getTime();
                const diff = targetTime - now;

                if (diff <= 0) {
                    el.textContent = type === 'end' ? 'Đã kết thúc' : 'Đang diễn ra';
                    el.style.background = '#EEEEEE';
                    el.style.color = '#777777';
                } else {
                    hasActiveTimer = true;
                    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                    const hStr = String(hours).padStart(2, '0');
                    const mStr = String(minutes).padStart(2, '0');
                    const sStr = String(seconds).padStart(2, '0');
                    const timePart = days > 0 ? `${days} ngày ${hStr}:${mStr}:${sStr}` : `${hStr}:${mStr}:${sStr}`;

                    if (type === 'end') {
                        el.textContent = `Kết thúc sau: ${timePart}`;
                    } else {
                        el.textContent = `Bắt đầu sau: ${timePart}`;
                    }
                }
            });

            if (!hasActiveTimer && state.currentFlashSaleCountdownTimer) {
                clearInterval(state.currentFlashSaleCountdownTimer);
                state.currentFlashSaleCountdownTimer = null;
            }
        };

        updateTimers();
        state.currentFlashSaleCountdownTimer = setInterval(updateTimers, 1000);
    }

    async function onFlashSaleSearchInput(val) {
        state.flashSaleFilterSearch = (val || '').trim();
        await loadFlashSalesTab(true);
    }

    async function onFlashSaleFilterChange() {
        const statusEl = document.getElementById('filterFlashSaleStatus');
        state.flashSaleFilterStatus = statusEl ? statusEl.value : 'all';
        await loadFlashSalesTab(true);
    }

    async function resetFlashSaleFilters() {
        state.flashSaleFilterSearch = '';
        state.flashSaleFilterStatus = 'all';

        const searchEl = document.getElementById('searchFlashSaleInput');
        const statusEl = document.getElementById('filterFlashSaleStatus');
        if (searchEl) searchEl.value = '';
        if (statusEl) statusEl.value = 'all';

        await loadFlashSalesTab(true);
    }

    async function populateFlashSaleProductSelect(selectedId = null) {
        const select = document.getElementById('flashSaleFormProduct');
        if (!select) return;

        let products = [];
        try {
            products = await ReveAdminAPI.getProducts();
        } catch (e) {
            console.warn('[populateFlashSaleProductSelect] error getProducts:', e);
        }

        if (!Array.isArray(products) || products.length === 0) {
            try {
                products = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
            } catch (e) {
                products = [];
            }
        }

        select.innerHTML = '<option value="">-- Chọn món từ thực đơn Rêve --</option>' +
            products.map(p => `
                <option value="${p.id}" ${Number(p.id) === Number(selectedId) ? 'selected' : ''} data-price="${p.price || p.basePrice || 0}" data-cost="${p.costPrice || ((p.price || p.basePrice || 35000) * 0.4)}" data-name="${escapeHtml(p.name)}" data-img="${p.image || ''}">
                    ${escapeHtml(p.name)} (${formatCurrency(p.price || p.basePrice || 0)})
                </option>
            `).join('');
    }

    async function openAddFlashSaleModal() {
        state.currentEditFlashSaleId = null;
        const form = document.getElementById('formFlashSale');
        if (form) form.reset();

        const titleEl = document.getElementById('flashSaleModalTitle');
        if (titleEl) titleEl.textContent = 'Tạo Chương Trình Flash Sale Mới';

        const idInput = document.getElementById('flashSaleFormId');
        if (idInput) idInput.value = '';

        const codeInput = document.getElementById('flashSaleFormCode');
        if (codeInput) {
            codeInput.value = `FS-${Date.now().toString().slice(-6)}`;
        }

        const now = new Date();
        const startStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        const endStr = new Date(now.getTime() + 3 * 3600000 - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

        const startEl = document.getElementById('flashSaleFormStartTime');
        const endEl = document.getElementById('flashSaleFormEndTime');
        if (startEl) startEl.value = startStr;
        if (endEl) endEl.value = endStr;

        await populateFlashSaleProductSelect();
        hideCogsWarning();
        hideConflictWarning();

        const origDisp = document.getElementById('fsOriginalPriceDisplay');
        const costDisp = document.getElementById('fsCostPriceDisplay');
        const profDisp = document.getElementById('fsProfitMarginDisplay');
        if (origDisp) origDisp.textContent = '0 đ';
        if (costDisp) costDisp.textContent = '0 đ';
        if (profDisp) profDisp.textContent = '0 đ (0%)';

        openModal('modalFlashSaleForm');
    }

    async function openEditFlashSaleModal(id) {
        try {
            const fs = await ReveAdminAPI.getFlashSaleById(id);
            if (!fs) {
                showToast('Không tìm thấy thông tin Flash Sale!', 'error');
                return;
            }

            state.currentEditFlashSaleId = fs.id;
            const titleEl = document.getElementById('flashSaleModalTitle');
            if (titleEl) titleEl.textContent = `Chỉnh Sửa Flash Sale: ${fs.productName}`;

            await populateFlashSaleProductSelect(fs.productId);

            const idInput = document.getElementById('flashSaleFormId');
            const codeInput = document.getElementById('flashSaleFormCode');
            const titleInput = document.getElementById('flashSaleFormTitle');
            const priceInput = document.getElementById('flashSaleFormPrice');
            const pctInput = document.getElementById('flashSaleFormDiscountPercent');
            const quotaInput = document.getElementById('flashSaleFormQuota');
            const channelsSelect = document.getElementById('flashSaleFormChannels');
            const startInput = document.getElementById('flashSaleFormStartTime');
            const endInput = document.getElementById('flashSaleFormEndTime');

            if (idInput) idInput.value = fs.id || '';
            if (codeInput) codeInput.value = fs.code || '';
            if (titleInput) titleInput.value = fs.title || fs.name || '';
            if (priceInput) priceInput.value = fs.salePrice || '';
            if (pctInput) pctInput.value = fs.discountPercent || '';
            if (quotaInput) quotaInput.value = fs.stockQuota || fs.maxQty || 100;
            if (channelsSelect) {
                const ch = Array.isArray(fs.channels) ? fs.channels[0] : (fs.channels || 'all');
                channelsSelect.value = ch;
            }
            if (startInput) startInput.value = fs.startTime ? fs.startTime.slice(0, 16) : '';
            if (endInput) endInput.value = fs.endTime ? fs.endTime.slice(0, 16) : '';

            updateFlashSalePriceDisplays(fs.originalPrice || 0, fs.costPrice || 0, fs.salePrice || 0);
            checkCogsWarning();
            checkConflictWarning();

            openModal('modalFlashSaleForm');
        } catch (err) {
            showToast('Lỗi khi mở Flash Sale: ' + err.message, 'error');
        }
    }

    function onFlashSaleProductChange(productId) {
        const select = document.getElementById('flashSaleFormProduct');
        const opt = select ? select.selectedOptions[0] : null;
        if (!opt || !opt.value) return;

        const price = parseFloat(opt.getAttribute('data-price') || '0');
        const cost = parseFloat(opt.getAttribute('data-cost') || '0');

        const priceInput = document.getElementById('flashSaleFormPrice');
        const pctInput = document.getElementById('flashSaleFormDiscountPercent');

        const suggestedSalePrice = Math.round((price * 0.75) / 1000) * 1000;
        if (priceInput) priceInput.value = suggestedSalePrice;
        if (pctInput) pctInput.value = 25;

        updateFlashSalePriceDisplays(price, cost, suggestedSalePrice);
        checkCogsWarning();
        checkConflictWarning();
    }

    function updateFlashSalePriceDisplays(origPrice, costPrice, salePrice) {
        const origDisp = document.getElementById('fsOriginalPriceDisplay');
        const costDisp = document.getElementById('fsCostPriceDisplay');
        const profDisp = document.getElementById('fsProfitMarginDisplay');

        if (origDisp) origDisp.textContent = formatCurrency(origPrice);
        if (costDisp) costDisp.textContent = formatCurrency(costPrice);

        const profit = salePrice - costPrice;
        const profitMargin = salePrice > 0 ? ((profit / salePrice) * 100).toFixed(1) : 0;

        if (profDisp) {
            profDisp.textContent = `${formatCurrency(profit)} (${profitMargin}%)`;
            profDisp.style.color = profit >= 0 ? '#2E7D32' : '#C62828';
        }
    }

    function calcFlashSaleFromPrice() {
        const select = document.getElementById('flashSaleFormProduct');
        const opt = select ? select.selectedOptions[0] : null;
        const origPrice = opt ? parseFloat(opt.getAttribute('data-price') || '0') : 0;
        const costPrice = opt ? parseFloat(opt.getAttribute('data-cost') || '0') : 0;
        const salePrice = parseFloat(document.getElementById('flashSaleFormPrice')?.value || '0');
        const pctEl = document.getElementById('flashSaleFormDiscountPercent');

        if (origPrice > 0 && salePrice >= 0) {
            const pct = Math.max(0, Math.min(100, Math.round(((origPrice - salePrice) / origPrice) * 100)));
            if (pctEl) pctEl.value = pct;
        }

        updateFlashSalePriceDisplays(origPrice, costPrice, salePrice);
        checkCogsWarning();
    }

    function calcFlashSaleFromPercent() {
        const select = document.getElementById('flashSaleFormProduct');
        const opt = select ? select.selectedOptions[0] : null;
        const origPrice = opt ? parseFloat(opt.getAttribute('data-price') || '0') : 0;
        const costPrice = opt ? parseFloat(opt.getAttribute('data-cost') || '0') : 0;
        const pct = parseFloat(document.getElementById('flashSaleFormDiscountPercent')?.value || '0');
        const priceInput = document.getElementById('flashSaleFormPrice');

        let salePrice = 0;
        if (origPrice > 0 && pct >= 0) {
            salePrice = Math.round((origPrice * (100 - pct) / 100) / 1000) * 1000;
            if (priceInput) priceInput.value = Math.max(0, salePrice);
        }

        updateFlashSalePriceDisplays(origPrice, costPrice, salePrice);
        checkCogsWarning();
    }

    function checkCogsWarning() {
        const select = document.getElementById('flashSaleFormProduct');
        const opt = select ? select.selectedOptions[0] : null;
        const costPrice = opt ? parseFloat(opt.getAttribute('data-cost') || '0') : 0;
        const salePrice = parseFloat(document.getElementById('flashSaleFormPrice')?.value || '0');
        const box = document.getElementById('fsCogsWarningBox');

        if (costPrice > 0 && salePrice > 0 && salePrice < costPrice) {
            if (box) box.style.display = 'flex';
        } else {
            hideCogsWarning();
        }
    }

    function hideCogsWarning() {
        const box = document.getElementById('fsCogsWarningBox');
        if (box) box.style.display = 'none';
    }

    async function checkConflictWarning() {
        const productId = document.getElementById('flashSaleFormProduct')?.value;
        const startTime = document.getElementById('flashSaleFormStartTime')?.value;
        const endTime = document.getElementById('flashSaleFormEndTime')?.value;
        const excludeId = document.getElementById('flashSaleFormId')?.value;

        if (!productId || !startTime || !endTime) {
            hideConflictWarning();
            return;
        }

        try {
            const conflict = await ReveAdminAPI.checkFlashSaleConflict(productId, startTime, endTime, excludeId);
            const box = document.getElementById('fsConflictWarningBox');

            if (conflict) {
                if (box) box.style.display = 'flex';
            } else {
                hideConflictWarning();
            }
        } catch (e) {
            hideConflictWarning();
        }
    }

    function hideConflictWarning() {
        const box = document.getElementById('fsConflictWarningBox');
        if (box) box.style.display = 'none';
    }

    async function handleSaveFlashSale(e) {
        if (e && e.preventDefault) e.preventDefault();

        const id = document.getElementById('flashSaleFormId')?.value;
        const code = (document.getElementById('flashSaleFormCode')?.value || '').trim().toUpperCase();
        const title = (document.getElementById('flashSaleFormTitle')?.value || '').trim();
        const productSelect = document.getElementById('flashSaleFormProduct');
        const productId = productSelect?.value;
        const opt = productSelect?.selectedOptions[0];
        const productName = opt ? opt.getAttribute('data-name') : '';
        const productImage = opt ? opt.getAttribute('data-img') : '';
        const originalPrice = opt ? parseFloat(opt.getAttribute('data-price') || '0') : 0;
        const costPrice = opt ? parseFloat(opt.getAttribute('data-cost') || '0') : 0;

        const salePrice = parseFloat(document.getElementById('flashSaleFormPrice')?.value || '0');
        const discountPercent = parseFloat(document.getElementById('flashSaleFormDiscountPercent')?.value || '0');
        const stockQuota = parseInt(document.getElementById('flashSaleFormQuota')?.value || '100', 10);
        const channels = document.getElementById('flashSaleFormChannels')?.value || 'all';
        const startTime = document.getElementById('flashSaleFormStartTime')?.value;
        const endTime = document.getElementById('flashSaleFormEndTime')?.value;

        if (!code) {
            showToast('Vui lòng nhập mã Flash Sale!', 'warning');
            return;
        }
        if (!title) {
            showToast('Vui lòng nhập tên chương trình Flash Sale!', 'warning');
            return;
        }
        if (!productId) {
            showToast('Vui lòng chọn sản phẩm tham gia Flash Sale!', 'warning');
            return;
        }
        if (salePrice <= 0) {
            showToast('Giá Flash Sale phải lớn hơn 0!', 'warning');
            return;
        }
        if (!startTime || !endTime || new Date(startTime) >= new Date(endTime)) {
            showToast('Khung giờ bắt đầu phải trước giờ kết thúc!', 'warning');
            return;
        }

        const fsData = {
            id: id ? Number(id) : undefined,
            code,
            title,
            productId: Number(productId),
            productName,
            image: productImage,
            originalPrice,
            costPrice,
            salePrice,
            discountPercent,
            stockQuota,
            channels: channels === 'all' ? ['all'] : [channels],
            startTime: new Date(startTime).toISOString(),
            endTime: new Date(endTime).toISOString()
        };

        try {
            await ReveAdminAPI.saveFlashSale(fsData);
            showToast(id ? 'Đã cập nhật Flash Sale thành công!' : 'Đã tạo đợt Flash Sale thành công!', 'success');
            closeModal('modalFlashSaleForm');
            await loadFlashSalesTab();
            await updatePromoModuleBadges();
        } catch (err) {
            showToast(err.message || 'Lỗi lưu Flash Sale', 'error');
        }
    }

    async function toggleFlashSaleStatus(id) {
        try {
            const res = await ReveAdminAPI.toggleFlashSaleStatus(id);
            if (res) {
                showToast(`Đã chuyển trạng thái Flash Sale sang "${res.isActive ? 'Đang kích hoạt' : 'Tạm dừng'}"`, 'info');
                await loadFlashSalesTab();
            }
        } catch (err) {
            showToast(err.message || 'Không thể đổi trạng thái', 'error');
            await loadFlashSalesTab();
        }
    }

    async function openFlashSaleDetailModal(id) {
        try {
            const fs = await ReveAdminAPI.getFlashSaleById(id);
            if (!fs) return;
            const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
            const max = Number(fs.stockQuota || fs.maxQty || 0);
            const rev = Number((fs.stats && fs.stats.totalRevenue) || (sold * (fs.salePrice || 0)));
            const disc = Number((fs.stats && fs.stats.totalDiscount) || (sold * Math.max(0, (fs.originalPrice || 0) - (fs.salePrice || 0))));
            const fmtDt = (val) => {
                if (!val) return '--';
                const d = new Date(val);
                if (Number.isNaN(d.getTime())) return '--';
                return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            };

            const setText = (elId, txt) => {
                const el = document.getElementById(elId);
                if (el) el.textContent = txt;
            };
            setText('fsDetailCodeBadge', fs.code || `FS-${fs.id}`);
            setText('fsDetailTitle', `Chi Tiết Flash Sale: ${fs.title || fs.productName}`);
            setText('fsDetailStatSold', `${formatNumberVi(sold)} / ${formatNumberVi(max)} suất`);
            setText('fsDetailStatSalePrice', formatCurrency(fs.salePrice || 0));
            setText('fsDetailStatRevenue', formatCurrency(rev));
            setText('fsDetailStatDiscount', formatCurrency(disc));
            setText('fsDetailProduct', fs.productName || '--');
            setText('fsDetailSku', fs.productSku || `SP-${fs.productId || '--'}`);
            setText('fsDetailPriceCogs', `${formatCurrency(fs.originalPrice || 0)} / COGS ${formatCurrency(fs.costPrice || 0)}`);
            setText('fsDetailDiscountPct', `${String(fs.discountPercent || 0).replace('.', ',')}%`);
            setText('fsDetailSchedule', `${fmtDt(fs.startTime)} — ${fmtDt(fs.endTime)}`);
            const chArr = Array.isArray(fs.channels) ? fs.channels : ['all'];
            const chLabel = chArr.includes('all') ? 'Tất cả kênh' : chArr.join(', ');
            const stMap = { HAPPENING: 'Đang diễn ra', UPCOMING: 'Sắp diễn ra', OUT_OF_STOCK: 'Hết suất', ENDED: 'Đã kết thúc', PAUSED: 'Tạm dừng' };
            setText('fsDetailChannelStatus', `${chLabel} · ${stMap[fs.status] || fs.status || 'Đang áp dụng'}`);

            openModal('modalFlashSaleDetail');
        } catch (err) {
            showToast(err.message || 'Không thể mở chi tiết Flash Sale', 'error');
        }
    }

    async function promptDeleteFlashSale(id) {
        try {
            const fs = await ReveAdminAPI.getFlashSaleById(id);
            if (!fs) return;

            const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
            if (sold > 0) {
                openPromoConfirmModal({
                    title: 'Không thể xóa Flash Sale đã có lượt bán',
                    messageHtml: `<p style="margin:0 0 8px 0;">Chương trình <strong>${escapeHtml(fs.code || fs.productName)}</strong> đã phát sinh <strong>${formatNumberVi(sold)} suất bán</strong>.</p><p style="margin:0; color:#5D4037;">Để bảo toàn dữ liệu lịch sử đơn hàng và đối soát trợ giá, hệ thống không xóa vật lý chương trình này.${fs.isActive ? ' Bạn có muốn ngừng kích hoạt chương trình?' : ''}</p>`,
                    confirmText: fs.isActive ? 'Ngừng kích hoạt' : '',
                    cancelText: 'Đóng',
                    onConfirm: fs.isActive ? async () => {
                        const res = await ReveAdminAPI.deleteFlashSale(id);
                        showToast(res?.message || `Đã ngừng kích hoạt "${fs.productName}"!`, 'info');
                        await loadFlashSalesTab();
                        await updatePromoModuleBadges();
                    } : null
                });
                return;
            }

            openPromoConfirmModal({
                title: 'Xác nhận xóa Flash Sale',
                messageHtml: `<p style="margin:0;">Bạn có chắc chắn muốn xóa đợt Flash Sale cho món <strong>${escapeHtml(fs.productName)}</strong>? Thao tác này không thể hoàn tác.</p>`,
                confirmText: 'Xóa đợt Flash Sale',
                cancelText: 'Hủy',
                onConfirm: async () => {
                    await ReveAdminAPI.deleteFlashSale(id);
                    showToast(`Đã xóa đợt Flash Sale "${fs.productName}"!`, 'success');
                    await loadFlashSalesTab();
                    await updatePromoModuleBadges();
                }
            });
        } catch (err) {
            showToast(err.message || 'Lỗi xóa Flash Sale', 'error');
        }
    }

    // --------------------------------------------------------
    // 5.3 TAB 3: ĐIỂM THƯỞNG & ĐỔI QUÀ (LOYALTY & REWARDS)
    // --------------------------------------------------------
    function updateLoyaltyHelperText(vndValue) {
        const helper = document.getElementById('cfgVndPerPointHelper');
        if (!helper) return;
        const num = parseInt(vndValue || '10000', 10);
        const safeVnd = (!Number.isNaN(num) && num >= 1000) ? num : 10000;
        helper.textContent = `* Đang áp dụng: ${formatCurrency(safeVnd)} = 1 điểm Rêve (tính trên giá trị hàng sau giảm giá, trừ phí giao hàng).`;
    }

    async function loadLoyaltyTab() {
        // 1. Cấu hình quy đổi điểm (Nhóm A)
        try {
            const cfg = ReveAdminAPI.getLoyaltyConfig();
            const vndInput = document.getElementById('cfgVndPerPoint');
            const enabledCheck = document.getElementById('cfgLoyaltyEnabled');
            const val = cfg.vndPerPoint || 10000;
            if (vndInput) vndInput.value = val;
            if (enabledCheck) enabledCheck.checked = Boolean(cfg.enabled);
            updateLoyaltyHelperText(val);

            const canEditPromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit');
            const saveCfgBtn = document.querySelector('#formLoyaltyConfig button[type="submit"]');
            if (saveCfgBtn) {
                saveCfgBtn.disabled = !canEditPromo;
                saveCfgBtn.style.display = canEditPromo ? '' : 'none';
            }
            if (vndInput) vndInput.disabled = !canEditPromo;
            if (enabledCheck) enabledCheck.disabled = !canEditPromo;
        } catch (e) {
            console.error('Lỗi tải cấu hình loyalty:', e);
        }

        // 2. Danh mục quà đổi điểm (Nhóm B)
        await loadAdminGifts();

        // 3. Nhật ký biến động điểm (Nhóm C)
        await loadLoyaltyTransactions();
    }

    async function saveAdminLoyaltyConfig() {
        const vnd = parseInt(document.getElementById('cfgVndPerPoint')?.value || '10000', 10);
        const enabled = Boolean(document.getElementById('cfgLoyaltyEnabled')?.checked);

        if (vnd < 1000) {
            showToast('Tỷ lệ quy đổi tối thiểu phải từ 1.000 đ = 1 điểm Rêve!', 'warning');
            return;
        }

        try {
            await ReveAdminAPI.saveLoyaltyConfig({ vndPerPoint: vnd, enabled });
            updateLoyaltyHelperText(vnd);
            showToast('Đã lưu cấu hình tỷ lệ tích điểm Rêve thành công!', 'success');
        } catch (err) {
            showToast(err.message || 'Lỗi khi lưu cấu hình', 'error');
        }
    }

    async function loadAdminGifts() {
        const tbody = document.getElementById('adminGiftsTableBody');
        if (!tbody) return;

        try {
            const [gifts, prodRes] = await Promise.all([
                ReveAdminAPI.getLoyaltyGifts(),
                typeof ReveAdminAPI.getProducts === 'function'
                    ? ReveAdminAPI.getProducts({ page: 1, pageSize: 200 }).catch(() => ({ data: [] }))
                    : Promise.resolve({ data: [] })
            ]);
            const prodList = Array.isArray(prodRes) ? prodRes : (Array.isArray(prodRes?.data) ? prodRes.data : []);
            const productById = new Map();
            prodList.forEach(p => {
                if (p && p.id != null) productById.set(String(p.id), p);
            });

            if (!gifts || !Array.isArray(gifts) || gifts.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 25px; color:#888;">Chưa có quà tặng nào trong danh mục đổi điểm.</td></tr>';
                return;
            }

            const canEditPromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'edit');
            const canDeletePromo = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'PROMOTIONS', 'delete');

            tbody.innerHTML = gifts.map(g => {
                const isAvail = Boolean(g.available !== false);
                const stock = g.stockQuota != null ? Number(g.stockQuota) : (g.stock != null ? Number(g.stock) : null);
                const redeemed = Number(g.redeemedCount || 0);
                const isOutOfStock = stock !== null && stock > 0 && redeemed >= stock;
                const matchedProd = g.productId != null ? productById.get(String(g.productId)) : null;
                const resolvedProductName = g.linkedProductName || (matchedProd ? matchedProd.name : '') || (g.productId ? ('Sản phẩm liên kết #' + g.productId) : '');
                const giftImg = g.image || (matchedProd && matchedProd.image) || '/assets/Reve_logo.png';
                const plainDesc = (typeof window.ReveRichEditor !== 'undefined' && typeof window.ReveRichEditor.toPlainText === 'function')
                    ? window.ReveRichEditor.toPlainText(g.description || '')
                    : String(g.description || '').replace(/<[^>]+>/g, '');

                let giftStatusBadge = '';
                if (isOutOfStock) {
                    giftStatusBadge = '<span class="badge badge-danger">Hết quà</span>';
                } else if (isAvail) {
                    giftStatusBadge = '<span class="badge badge-completed">Mở đổi</span>';
                } else {
                    giftStatusBadge = '<span class="badge badge-secondary">Tạm dừng</span>';
                }

                return `
                    <tr>
                        <td style="text-align: center;">
                            <img src="${giftImg}" alt="${escapeHtml(g.name)}" class="gift-img-thumb" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid #eee;" onerror="this.src='/assets/Reve_logo.png'">
                        </td>
                        <td>
                            <strong style="cursor:pointer; color:var(--color-text-dark);" onclick="ReveAdminApp.openGiftDetailModal('${g.id}')">${escapeHtml(g.name)}</strong>
                            ${g.sku ? `<div style="font-size:11px; color:#7A6E65;">SKU: <code>${escapeHtml(g.sku)}</code></div>` : ''}
                            <div style="font-size:12px; color:#666; max-width:260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(plainDesc)}</div>
                        </td>
                        <td>
                            ${resolvedProductName ? `<span style="color:var(--color-primary); font-weight:500;"><i class="fa-solid fa-link"></i> ${escapeHtml(resolvedProductName)}</span>` : '<span style="color:#888;">Quà độc quyền Rêve</span>'}
                        </td>
                        <td style="text-align: center;">
                            <strong style="color:var(--color-primary); font-size:15px;">${formatNumberVi(g.pointsRequired)} điểm</strong>
                        </td>
                        <td style="text-align: right; font-weight:600;">
                            ${formatCurrency(g.originalPrice || 0)}
                        </td>
                        <td style="text-align: center;">
                            <strong>${formatNumberVi(redeemed)}</strong> / ${stock !== null ? formatNumberVi(stock) : '∞'}
                        </td>
                        <td style="text-align: center;">
                            ${giftStatusBadge}
                        </td>
                        <td style="text-align: right;">
                            <button type="button" class="btn-action" onclick="ReveAdminApp.openGiftDetailModal('${g.id}')" title="Xem chi tiết quà tặng" style="padding:4px 7px; font-size:12px; color:#1976D2;">
                                <i class="fa-solid fa-eye"></i>
                            </button>
                            ${canEditPromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.openEditGiftModal('${g.id}')" title="Chỉnh sửa quà tặng" style="padding:4px 7px; font-size:12px; color:#666;">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button type="button" class="btn-action" onclick="ReveAdminApp.toggleLoyaltyGiftStatus('${g.id}')" title="${isAvail ? 'Tạm dừng đổi' : 'Mở lại'}" style="padding:4px 7px; font-size:12px; color:#E65100;">
                                <i class="fa-solid fa-power-off"></i>
                            </button>` : ''}
                            ${canDeletePromo ? `<button type="button" class="btn-action" onclick="ReveAdminApp.promptDeleteLoyaltyGift('${g.id}')" title="${redeemed > 0 ? 'Tạm dừng quà tặng' : 'Xóa quà tặng'}" style="padding:4px 7px; font-size:12px; color:#D32F2F;">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>` : ''}
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (err) {
            console.error('Lỗi tải danh mục quà:', err);
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:#c62828;">Lỗi tải quà tặng: ${err.message}</td></tr>`;
        }
    }

    async function populateGiftProductLinkSelect(selectedId = null) {
        const select = document.getElementById('giftFormProductLink');
        if (!select) return;

        let products = [];
        try {
            products = await ReveAdminAPI.getProducts();
        } catch (e) {
            console.warn('[populateGiftProductLinkSelect] error getProducts:', e);
        }

        if (!Array.isArray(products) || products.length === 0) {
            try {
                products = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
            } catch (e) {
                products = [];
            }
        }

        select.innerHTML = '<option value="">-- Quà tặng độc lập / Voucher / Không liên kết --</option>' +
            products.map(p => `
                <option value="${p.id}" ${Number(p.id) === Number(selectedId) ? 'selected' : ''} data-name="${escapeHtml(p.name || '')}" data-price="${p.price || p.basePrice || 0}" data-img="${p.image || ''}" data-sku="${escapeHtml(p.sku || '')}" data-category="${escapeHtml(p.category || '')}">
                    ${escapeHtml(p.name)}${p.sku ? ` [${escapeHtml(p.sku)}]` : ''} (${formatCurrency(p.price || p.basePrice || 0)})
                </option>
            `).join('');
    }

    function initGiftDescriptionEditor() {
        const container = document.getElementById('giftEditorContainer');
        if (!container) return null;
        if (window._reveGiftDescEditor) return window._reveGiftDescEditor;
        if (typeof window.ReveRichEditor === 'function') {
            window._reveGiftDescEditor = new window.ReveRichEditor({
                container: '#giftEditorContainer',
                placeholder: 'Mô tả chi tiết quà tặng, điều kiện quy đổi và lưu ý sử dụng...',
                minHeight: '110px',
                maxHeight: '180px',
                syncTextareaId: 'giftFormDesc'
            });
        }
        return window._reveGiftDescEditor;
    }

    function bindGiftImagePickerEvents() {
        const fileInput = document.getElementById('giftFormImageFileInput');
        const urlInput = document.getElementById('giftFormImage');
        const preview = document.getElementById('giftFormImgPreview');
        const statusEl = document.getElementById('giftFormImageStatus');

        if (urlInput && !urlInput.dataset.boundGiftImg) {
            urlInput.dataset.boundGiftImg = '1';
            urlInput.addEventListener('input', () => {
                if (preview) preview.src = urlInput.value.trim() || '/assets/Reve_logo.png';
            });
        }
        if (fileInput && !fileInput.dataset.boundGiftFile) {
            fileInput.dataset.boundGiftFile = '1';
            fileInput.addEventListener('change', () => {
                const file = fileInput.files && fileInput.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const dataUrl = ev.target?.result || '';
                    if (urlInput) urlInput.value = dataUrl;
                    if (preview) preview.src = dataUrl || '/assets/Reve_logo.png';
                    if (statusEl) statusEl.textContent = `Đã chọn: ${file.name}`;
                };
                reader.readAsDataURL(file);
            });
        }
    }

    async function openAddGiftModal() {
        state.currentEditGiftId = null;
        const form = document.getElementById('formLoyaltyGift');
        if (form) form.reset();

        const titleEl = document.getElementById('giftModalTitle');
        if (titleEl) titleEl.textContent = 'Thêm Quà Tặng Đổi Điểm Mới';

        const idInput = document.getElementById('giftFormId');
        const imgPreview = document.getElementById('giftFormImgPreview');
        const statusEl = document.getElementById('giftFormImageStatus');
        if (idInput) idInput.value = '';
        if (imgPreview) imgPreview.src = '/assets/Reve_logo.png';
        if (statusEl) statusEl.textContent = '';

        bindGiftImagePickerEvents();
        const ed = initGiftDescriptionEditor();
        if (ed) ed.clear();

        await populateGiftProductLinkSelect();
        openModal('modalLoyaltyGiftForm');
    }

    async function openEditGiftModal(id) {
        try {
            const gifts = await ReveAdminAPI.getLoyaltyGifts();
            const gift = Array.isArray(gifts) ? gifts.find(g => String(g.id) === String(id)) : null;
            if (!gift) {
                showToast('Không tìm thấy thông tin quà tặng!', 'error');
                return;
            }

            state.currentEditGiftId = gift.id;
            const titleEl = document.getElementById('giftModalTitle');
            if (titleEl) titleEl.textContent = `Chỉnh Sửa Quà Tặng: ${gift.name}`;

            await populateGiftProductLinkSelect(gift.productId);
            bindGiftImagePickerEvents();

            const idInput = document.getElementById('giftFormId');
            const nameInput = document.getElementById('giftFormName');
            const skuInput = document.getElementById('giftFormSku');
            const pointsInput = document.getElementById('giftFormPoints');
            const priceInput = document.getElementById('giftFormOriginalPrice');
            const catSelect = document.getElementById('giftFormCategory');
            const stockInput = document.getElementById('giftFormStockQuota');
            const imgInput = document.getElementById('giftFormImage');
            const imgPreview = document.getElementById('giftFormImgPreview');
            const availCheck = document.getElementById('giftFormAvailable');
            const statusEl = document.getElementById('giftFormImageStatus');

            if (idInput) idInput.value = gift.id || '';
            if (nameInput) nameInput.value = gift.name || '';
            if (skuInput) skuInput.value = gift.sku || '';
            if (pointsInput) pointsInput.value = gift.pointsRequired || '';
            if (priceInput) priceInput.value = gift.originalPrice || '';
            if (catSelect) catSelect.value = gift.category || '';
            if (stockInput) stockInput.value = gift.stockQuota != null ? gift.stockQuota : (gift.stock != null ? gift.stock : '');
            if (imgInput) imgInput.value = gift.image || '';
            if (imgPreview) imgPreview.src = gift.image || '/assets/Reve_logo.png';
            if (availCheck) availCheck.checked = Boolean(gift.available !== false);
            if (statusEl) statusEl.textContent = '';

            const ed = initGiftDescriptionEditor();
            if (ed) ed.setHTML(gift.description || '');

            openModal('modalLoyaltyGiftForm');
        } catch (err) {
            showToast('Lỗi khi mở quà tặng: ' + err.message, 'error');
        }
    }

    function onGiftProductLinkChange(productId) {
        const select = document.getElementById('giftFormProductLink');
        const opt = select ? select.selectedOptions[0] : null;
        if (!opt || !opt.value) return;

        const price = parseFloat(opt.getAttribute('data-price') || '0');
        const img = opt.getAttribute('data-img') || '';
        const name = opt.getAttribute('data-name') || opt.textContent.split('(')[0].trim();
        const sku = opt.getAttribute('data-sku') || '';
        const cat = opt.getAttribute('data-category') || '';

        const priceInput = document.getElementById('giftFormOriginalPrice');
        const nameInput = document.getElementById('giftFormName');
        const skuInput = document.getElementById('giftFormSku');
        const catSelect = document.getElementById('giftFormCategory');
        const imgInput = document.getElementById('giftFormImage');
        const imgPreview = document.getElementById('giftFormImgPreview');

        if (priceInput && (!priceInput.value || Number(priceInput.value) === 0)) priceInput.value = price;
        if (nameInput && !nameInput.value.trim()) nameInput.value = name;
        if (skuInput && sku && !skuInput.value.trim()) skuInput.value = sku;
        if (catSelect && cat && !catSelect.value) {
            const hasOption = Array.from(catSelect.options).some(o => o.value === cat);
            if (hasOption) catSelect.value = cat;
        }
        if (imgInput && img && !imgInput.value.trim()) imgInput.value = img;
        if (imgPreview && img) imgPreview.src = img;
    }

    async function handleSaveLoyaltyGift(e) {
        if (e && e.preventDefault) e.preventDefault();

        const id = document.getElementById('giftFormId')?.value;
        const name = (document.getElementById('giftFormName')?.value || '').trim();
        const sku = (document.getElementById('giftFormSku')?.value || '').trim();
        const linkedSelect = document.getElementById('giftFormProductLink');
        const linkedProductId = linkedSelect?.value ? Number(linkedSelect.value) : null;
        const pointsRequired = parseInt(document.getElementById('giftFormPoints')?.value || '0', 10);
        const originalPrice = parseFloat(document.getElementById('giftFormOriginalPrice')?.value || '0');
        const category = document.getElementById('giftFormCategory')?.value || '';
        const stockQuotaRaw = (document.getElementById('giftFormStockQuota')?.value || '').trim();
        const stockQuota = stockQuotaRaw !== '' ? parseInt(stockQuotaRaw, 10) : null;
        const image = (document.getElementById('giftFormImage')?.value || '').trim() || '/assets/Reve_logo.png';
        const available = Boolean(document.getElementById('giftFormAvailable')?.checked);
        const description = window._reveGiftDescEditor
            ? window._reveGiftDescEditor.getHTML()
            : (document.getElementById('giftFormDesc')?.value || '');

        if (!name) {
            showToast('Vui lòng nhập tên món quà tặng!', 'warning');
            return;
        }
        if (!pointsRequired || pointsRequired <= 0) {
            showToast('Số điểm quy đổi phải lớn hơn 0!', 'warning');
            return;
        }

        const giftData = {
            id: id || undefined,
            name,
            sku,
            productId: linkedProductId,
            pointsRequired,
            originalPrice,
            category,
            stockQuota,
            image,
            available,
            description
        };

        try {
            await ReveAdminAPI.saveLoyaltyGift(giftData);
            showToast(id ? 'Đã cập nhật quà tặng thành công!' : 'Đã thêm quà tặng mới thành công!', 'success');
            closeModal('modalLoyaltyGiftForm');
            await loadAdminGifts();
            await updatePromoModuleBadges();
        } catch (err) {
            showToast(err.message || 'Lỗi lưu quà tặng', 'error');
        }
    }

    async function toggleLoyaltyGiftStatus(id) {
        try {
            const res = await ReveAdminAPI.toggleLoyaltyGiftStatus(id);
            if (res) {
                showToast(`Đã ${res.available ? 'mở lại' : 'tạm khóa'} quà tặng!`, 'info');
                await loadAdminGifts();
            }
        } catch (err) {
            showToast(err.message || 'Lỗi cập nhật', 'error');
        }
    }

    async function openGiftDetailModal(id) {
        try {
            const gifts = await ReveAdminAPI.getLoyaltyGifts();
            const g = Array.isArray(gifts) ? gifts.find(item => String(item.id) === String(id)) : null;
            if (!g) return;

            const stock = g.stockQuota != null ? Number(g.stockQuota) : (g.stock != null ? Number(g.stock) : null);
            const redeemed = Number(g.redeemedCount || 0);
            const isOutOfStock = stock !== null && stock > 0 && redeemed >= stock;
            const isAvail = Boolean(g.available !== false);

            const imgEl = document.getElementById('giftDetailImg');
            if (imgEl) imgEl.src = g.image || '/assets/Reve_logo.png';
            const setText = (elId, txt) => {
                const el = document.getElementById(elId);
                if (el) el.textContent = txt;
            };
            setText('giftDetailTitle', `Chi Tiết Quà Tặng: ${g.name}`);
            setText('giftDetailName', g.name || '--');
            setText('giftDetailCategorySku', `${g.category || 'Chưa phân loại'}${g.sku ? ` · SKU: ${g.sku}` : ''}`);
            setText('giftDetailPoints', `${formatNumberVi(g.pointsRequired || 0)} điểm`);
            setText('giftDetailPrice', formatCurrency(g.originalPrice || 0));
            setText('giftDetailQuota', `${formatNumberVi(redeemed)} / ${stock !== null ? formatNumberVi(stock) : '∞'}`);
            setText('giftDetailLinkedProd', g.productId ? `Sản phẩm #${g.productId}` : 'Quà độc quyền Rêve');

            const badgeEl = document.getElementById('giftDetailStatusBadge');
            if (badgeEl) {
                badgeEl.innerHTML = isOutOfStock
                    ? '<span class="badge badge-danger">Hết quà</span>'
                    : (isAvail ? '<span class="badge badge-completed">Mở đổi</span>' : '<span class="badge badge-secondary">Tạm dừng</span>');
            }
            const descEl = document.getElementById('giftDetailDesc');
            if (descEl) {
                if (!g.description) descEl.textContent = 'Chưa có mô tả.';
                else if (typeof window.sanitizeProductHtml === 'function') descEl.innerHTML = window.sanitizeProductHtml(g.description);
                else descEl.textContent = g.description;
            }
            openModal('modalLoyaltyGiftDetail');
        } catch (err) {
            showToast(err.message || 'Lỗi mở chi tiết quà tặng', 'error');
        }
    }

    async function promptDeleteLoyaltyGift(id) {
        try {
            const gifts = await ReveAdminAPI.getLoyaltyGifts();
            const g = Array.isArray(gifts) ? gifts.find(item => String(item.id) === String(id)) : null;
            if (!g) return;

            const redeemed = Number(g.redeemedCount || 0);
            if (redeemed > 0) {
                openPromoConfirmModal({
                    title: 'Không thể xóa quà tặng đã phát sinh đổi quà',
                    messageHtml: `<p style="margin:0 0 8px 0;">Quà tặng <strong>${escapeHtml(g.name)}</strong> đã có <strong>${formatNumberVi(redeemed)} lượt đổi</strong>.</p><p style="margin:0; color:#5D4037;">Hệ thống giữ lại dữ liệu quà tặng để phục vụ đối soát lịch sử điểm thưởng.${g.available !== false ? ' Bạn có muốn chuyển sang Tạm dừng?' : ''}</p>`,
                    confirmText: g.available !== false ? 'Tạm dừng' : '',
                    cancelText: 'Đóng',
                    onConfirm: g.available !== false ? async () => {
                        const res = await ReveAdminAPI.deleteLoyaltyGift(id);
                        showToast(res?.message || `Đã tạm dừng quà tặng "${g.name}"!`, 'info');
                        await loadAdminGifts();
                        await updatePromoModuleBadges();
                    } : null
                });
                return;
            }

            openPromoConfirmModal({
                title: 'Xác nhận xóa quà tặng',
                messageHtml: `<p style="margin:0;">Bạn có chắc chắn muốn xóa món quà <strong>${escapeHtml(g.name)}</strong> khỏi danh mục đổi điểm?</p>`,
                confirmText: 'Xóa quà tặng',
                cancelText: 'Hủy',
                onConfirm: async () => {
                    await ReveAdminAPI.deleteLoyaltyGift(id);
                    showToast(`Đã xóa quà tặng "${g.name}"!`, 'success');
                    await loadAdminGifts();
                    await updatePromoModuleBadges();
                }
            });
        } catch (err) {
            showToast(err.message || 'Lỗi xóa quà tặng', 'error');
        }
    }

    async function loadLoyaltyTransactions() {
        try {
            const result = await ReveAdminAPI.getLoyaltyTransactions({
                search: state.loyaltyTxnFilterSearch || '',
                txnType: state.loyaltyTxnFilterType || 'all',
                fromDate: state.loyaltyTxnFromDate || '',
                toDate: state.loyaltyTxnToDate || '',
                page: state.loyaltyTxnCurrentPage || 1,
                pageSize: state.loyaltyTxnPageSize || 10
            });

            const items = (result && Array.isArray(result.data)) ? result.data : [];
            const total = (result && (result.totalCount || result.total)) || items.length;

            renderLoyaltyTransactionsTable(items);
            renderLoyaltyTxnPagination(total, (result && result.page) || 1, (result && result.pageSize) || 10);
        } catch (err) {
            console.error('Lỗi tải lịch sử giao dịch điểm:', err);
            const tbody = document.getElementById('loyaltyTransactionsTableBody');
            if (tbody) {
                tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:#c62828;">Lỗi tải giao dịch điểm: ${err.message}</td></tr>`;
            }
        }
    }

    function renderLoyaltyTransactionsTable(txns) {
        const tbody = document.getElementById('loyaltyTransactionsTableBody');
        if (!tbody) return;

        if (!txns || txns.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 30px; color:#888;">Không tìm thấy giao dịch điểm nào phù hợp với bộ lọc.</td></tr>';
            return;
        }

        tbody.innerHTML = txns.map(t => {
            let typeBadge = '';
            let pointDelta = '';
            const pts = t.pointsDelta || t.points || 0;

            if (t.txnType === 'EARN' || t.type === 'EARN') {
                typeBadge = '<span class="badge badge-completed"><i class="fa-solid fa-arrow-trend-up"></i> Tích điểm đơn hàng</span>';
                pointDelta = `<strong style="color:#2E7D32; font-size:14px;">+${formatNumberVi(pts)} điểm</strong>`;
            } else if (t.txnType === 'REDEEM' || t.type === 'REDEEM') {
                typeBadge = '<span class="badge badge-danger"><i class="fa-solid fa-gift"></i> Đổi quà tặng</span>';
                pointDelta = `<strong style="color:#C62828; font-size:14px;">-${formatNumberVi(Math.abs(pts))} điểm</strong>`;
            } else if (t.txnType === 'REFUND' || t.type === 'REFUND') {
                typeBadge = '<span class="badge badge-warning"><i class="fa-solid fa-rotate-left"></i> Hoàn điểm</span>';
                pointDelta = `<strong style="color:#E65100; font-size:14px;">+${formatNumberVi(Math.abs(pts))} điểm</strong>`;
            } else if (t.txnType === 'ADJUST' || t.type === 'ADJUST') {
                typeBadge = '<span class="badge badge-secondary"><i class="fa-solid fa-sliders"></i> Điều chỉnh quản trị</span>';
                pointDelta = `<strong style="color:#1565C0; font-size:14px;">${pts >= 0 ? '+' : ''}${formatNumberVi(pts)} điểm</strong>`;
            }

            let timeStr = '--';
            if (t.createdAt) {
                const dt = new Date(t.createdAt);
                if (!Number.isNaN(dt.getTime())) {
                    timeStr = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
                }
            }
            const orderRef = t.orderCode ? `<code>${t.orderCode}</code>` : (t.giftName ? `<span style="color:#8C292E; font-weight:500;">${escapeHtml(t.giftName)}</span>` : '--');

            return `
                <tr>
                    <td><code>${t.id || t.transactionCode}</code></td>
                    <td>
                        <strong>${escapeHtml(t.customerName || 'Khách hàng')}</strong>
                        <div style="font-size:12px; color:#666;">${t.customerPhone || t.customerCode || ''}</div>
                    </td>
                    <td style="font-size:12px; color:#555;">${timeStr}</td>
                    <td style="text-align: center;">${typeBadge}</td>
                    <td style="text-align: center;">${pointDelta}</td>
                    <td>${orderRef}</td>
                    <td style="font-size:12px; color:#555;">${escapeHtml(t.note || t.description || '')}</td>
                    <td style="font-size:12px; color:#666;">${escapeHtml(t.performedBy || t.actor || 'Hệ thống tự động')}</td>
                </tr>
            `;
        }).join('');
    }

    function renderLoyaltyTxnPagination(total, page, pageSize) {
        const container = document.getElementById('loyaltyTxnPaginationFooter');
        if (!container) return;

        const totalPages = Math.ceil(total / pageSize) || 1;
        const fromItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
        const toItem = Math.min(page * pageSize, total);

        let html = `<div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span>Hiển thị <strong>${fromItem} - ${toItem}</strong> trong tổng số <strong>${formatNumberVi(total)}</strong> giao dịch</span>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:#666;">
                Hiển thị:
                <select class="form-control form-select" style="height:28px; padding:0 22px 0 8px; font-size:12px; width:auto;" onchange="ReveAdminApp.changeLoyaltyTxnPageSize(this.value)">
                    <option value="10" ${Number(pageSize) === 10 ? 'selected' : ''}>10 / trang</option>
                    <option value="20" ${Number(pageSize) === 20 ? 'selected' : ''}>20 / trang</option>
                    <option value="50" ${Number(pageSize) === 50 ? 'selected' : ''}>50 / trang</option>
                </select>
            </label>
        </div>`;
        html += `<div style="display: flex; gap: 4px; align-items: center;">`;
        html += `<button type="button" class="btn-page-nav" ${page <= 1 ? 'disabled' : ''} onclick="ReveAdminApp.changeLoyaltyTxnPage(${page - 1})"><i class="fa-solid fa-chevron-left"></i></button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
                html += `<button type="button" class="btn-page-num ${i === page ? 'active' : ''}" onclick="ReveAdminApp.changeLoyaltyTxnPage(${i})">${i}</button>`;
            } else if (i === page - 2 || i === page + 2) {
                html += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        html += `<button type="button" class="btn-page-nav" ${page >= totalPages ? 'disabled' : ''} onclick="ReveAdminApp.changeLoyaltyTxnPage(${page + 1})"><i class="fa-solid fa-chevron-right"></i></button>`;
        html += `</div>`;
        container.innerHTML = html;
    }

    async function onLoyaltyTxnSearchInput(val) {
        state.loyaltyTxnFilterSearch = (val || '').trim();
        state.loyaltyTxnCurrentPage = 1;
        await loadLoyaltyTransactions();
    }

    async function onLoyaltyTxnFilterChange() {
        const typeEl = document.getElementById('filterLoyaltyTxnType');
        const fromEl = document.getElementById('filterLoyaltyTxnFromDate');
        const toEl = document.getElementById('filterLoyaltyTxnToDate');
        state.loyaltyTxnFilterType = typeEl ? typeEl.value : 'all';
        state.loyaltyTxnFromDate = fromEl ? fromEl.value : '';
        state.loyaltyTxnToDate = toEl ? toEl.value : '';
        state.loyaltyTxnCurrentPage = 1;
        await loadLoyaltyTransactions();
    }

    async function resetLoyaltyTxnFilters() {
        state.loyaltyTxnFilterSearch = '';
        state.loyaltyTxnFilterType = 'all';
        state.loyaltyTxnFromDate = '';
        state.loyaltyTxnToDate = '';
        state.loyaltyTxnCurrentPage = 1;

        const searchEl = document.getElementById('searchLoyaltyTxnInput');
        const typeEl = document.getElementById('filterLoyaltyTxnType');
        const fromEl = document.getElementById('filterLoyaltyTxnFromDate');
        const toEl = document.getElementById('filterLoyaltyTxnToDate');
        if (searchEl) searchEl.value = '';
        if (typeEl) typeEl.value = 'all';
        if (fromEl) fromEl.value = '';
        if (toEl) toEl.value = '';
        await loadLoyaltyTransactions();
    }

    async function changeLoyaltyTxnPage(page) {
        state.loyaltyTxnCurrentPage = page;
        await loadLoyaltyTransactions();
    }

    async function changeLoyaltyTxnPageSize(size) {
        state.loyaltyTxnPageSize = parseInt(size, 10) || 10;
        state.loyaltyTxnCurrentPage = 1;
        await loadLoyaltyTransactions();
    }

    // --------------------------------------------------------
    // 5.4 XUẤT BÁO CÁO EXCEL CHUYÊN DÙNG (EXCELJS)
    // --------------------------------------------------------
    async function exportPromotionsExcel() {
        try {
            const activeTab = state.promotionsActiveTab || 'vouchers';
            const res = await ReveAdminAPI.exportPromotionsExcel(activeTab);
            if (res && res.fileName) {
                showToast(`Đã xuất file Excel: ${res.fileName}`, 'success');
            }
        } catch (err) {
            showToast(err.message || 'Không thể xuất file Excel khuyến mãi', 'error');
        }
    }


    // ========================================================
    // 6. QUẢN LÝ KHO HÀNG 7 TABS (FE-05F)
    // ========================================================

    function getInventoryHeaderScope() {
        return {
            marketId: state.currentMarket || 'all',
            branchCode: state.currentBranch || 'all'
        };
    }

    function syncInventoryBranchFiltersToScope() {
        if (typeof ReveAdminAPI.getOfficialInventoryBranches !== 'function') return;
        const scope = getInventoryHeaderScope();
        const allowed = ReveAdminAPI.getOfficialInventoryBranches(scope);
        const filterIds = ['filterStockBranch', 'filterPoBranch', 'filterIssuesBranch', 'filterBatchBranch'];
        filterIds.forEach(elId => {
            const sel = document.getElementById(elId);
            if (!sel) return;
            const prev = sel.value;
            const optsHtml = (allowed.length > 1 ? '<option value="all">Tất cả chi nhánh</option>' : '') +
                allowed.map(b => `<option value="${b.id}">${escapeHtml(b.fullName)}</option>`).join('');
            sel.innerHTML = optsHtml;
            if (allowed.length === 1) {
                sel.value = String(allowed[0].id);
            } else if (prev && allowed.some(b => String(b.id) === String(prev))) {
                sel.value = prev;
            } else {
                sel.value = 'all';
            }
        });
    }

    function syncInventoryStickyOffsets() {
        const viewEl = document.getElementById('view-inventory');
        if (!viewEl) return;
        const tabsBar = viewEl.querySelector('.inv-header-sticky-bar');
        const activeContent = viewEl.querySelector('.inv-tab-content.active');
        const toolbarEl = activeContent?.querySelector('.promo-sticky-controls');
        if (tabsBar) {
            viewEl.style.setProperty('--inv-tabs-height', `${Math.ceil(tabsBar.getBoundingClientRect().height)}px`);
        }
        if (toolbarEl) {
            viewEl.style.setProperty('--inv-toolbar-height', `${Math.ceil(toolbarEl.getBoundingClientRect().height)}px`);
        }
        viewEl.querySelectorAll('.table-responsive').forEach(wrapper => {
            const tbl = wrapper.querySelector('table');
            if (!tbl) return;
            wrapper.classList.remove('inv-table-overflowing');
            const needsHScroll = tbl.scrollWidth > wrapper.clientWidth + 2;
            wrapper.classList.toggle('inv-table-overflowing', needsHScroll);
        });
    }

    async function loadInventory() {
        const invStrip = document.getElementById('inventoryRoleWorkspaceStrip');
        if (invStrip) {
            invStrip.innerHTML = '';
        }
        syncInventoryBranchFiltersToScope();
        await loadInventoryModule();
    }

    async function loadInventoryModule() {
        const activeTab = state.inventoryActiveTab || 'stock';
        try { await ReveAdminAPI.ensureInventoryLoaded(); } catch (_) {}
        syncInventoryBranchFiltersToScope();

        // Đảm bảo reset thanh cuộn ngang
        try {
            window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
            if (document.documentElement) document.documentElement.scrollLeft = 0;
            if (document.body) document.body.scrollLeft = 0;
            const mainEl = document.querySelector('.admin-main');
            if (mainEl) mainEl.scrollLeft = 0;
        } catch (e) {}

        // 1. Cập nhật nút tab
        document.querySelectorAll('.inv-nav-tab').forEach(btn => {
            if (btn.getAttribute('data-inv-tab') === activeTab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 2. Chuyển đổi khối nội dung
        const tabContents = {
            stock: document.getElementById('invTabContent-stock'),
            receipts: document.getElementById('invTabContent-receipts'),
            issues: document.getElementById('invTabContent-issues'),
            transfers: document.getElementById('invTabContent-transfers'),
            audits: document.getElementById('invTabContent-audits'),
            batches: document.getElementById('invTabContent-batches'),
            bom: document.getElementById('invTabContent-bom')
        };

        Object.keys(tabContents).forEach(key => {
            const el = tabContents[key];
            if (el) {
                if (key === activeTab) {
                    el.style.display = 'block';
                    el.classList.add('active');
                } else {
                    el.style.display = 'none';
                    el.classList.remove('active');
                }
            }
        });

        // 3. Cập nhật nút tác vụ chính + RBAC
        const actionText = document.getElementById('btnPrimaryInvActionText');
        const actionBtn = document.getElementById('btnPrimaryInvAction');
        const exportBtn = document.getElementById('btnExportInventoryExcel');
        const canCreateInv = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'INVENTORY', 'create');
        const canEditInv = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'INVENTORY', 'edit');
        const canExportInv = typeof ReveAdminAccess === 'undefined' || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'INVENTORY', 'export') || ReveAdminAccess.can(state.accessCtx, 'INVENTORY', 'view');

        if (exportBtn) exportBtn.style.display = canExportInv ? '' : 'none';
        if (actionBtn) actionBtn.style.display = '';

        if (activeTab === 'stock') {
            if (actionBtn) actionBtn.style.display = (canCreateInv || canEditInv) ? '' : 'none';
            if (actionText) actionText.textContent = 'Nhập / Xuất Kho';
            if (actionBtn) actionBtn.title = 'Điều chỉnh nhập/xuất kho nhanh';
            await loadInventoryStockTab();
        } else if (activeTab === 'receipts') {
            if (actionBtn) actionBtn.style.display = canCreateInv ? '' : 'none';
            if (actionText) actionText.textContent = 'Tạo Phiếu Nhập';
            if (actionBtn) actionBtn.title = 'Tạo phiếu nhập kho nhà cung cấp mới';
            await loadInventoryReceiptsTab();
        } else if (activeTab === 'issues') {
            if (actionBtn) actionBtn.style.display = canEditInv ? '' : 'none';
            if (actionText) actionText.textContent = 'Tạo Phiếu Xuất';
            if (actionBtn) actionBtn.title = 'Tạo phiếu xuất tiêu hao / hủy';
            await loadInventoryIssuesTab();
        } else if (activeTab === 'transfers') {
            if (actionBtn) actionBtn.style.display = canCreateInv ? '' : 'none';
            if (actionText) actionText.textContent = 'Tạo Lệnh Chuyển';
            if (actionBtn) actionBtn.title = 'Tạo lệnh điều chuyển liên chi nhánh';
            await loadInventoryTransfersTab();
        } else if (activeTab === 'audits') {
            if (actionBtn) actionBtn.style.display = 'none';
            await loadInventoryAuditsTab();
        } else if (activeTab === 'batches') {
            if (actionBtn) actionBtn.style.display = canCreateInv ? '' : 'none';
            if (actionText) actionText.textContent = 'Nhập Lô Hàng Mới';
            if (actionBtn) actionBtn.title = 'Lập phiếu nhập kho nhà cung cấp kèm mã lô & HSD';
            await loadInventoryBatchesTab();
        } else if (activeTab === 'bom') {
            // FE-05F.2: Bỏ nút + Xem Công Thức thừa vì từng dòng đã có nút xem chi tiết
            if (actionBtn) actionBtn.style.display = 'none';
            await loadInventoryBomTab();
        }

        requestAnimationFrame(syncInventoryStickyOffsets);
        if (!window._reveInvStickyResizeBound) {
            window._reveInvStickyResizeBound = true;
            window.addEventListener('resize', () => {
                if (document.getElementById('view-inventory')?.classList.contains('active')) {
                    syncInventoryStickyOffsets();
                }
            });
        }
    }

    async function switchInventoryTab(tabKey) {
        state.inventoryActiveTab = tabKey;
        try {
            window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
            if (document.documentElement) document.documentElement.scrollLeft = 0;
            if (document.body) document.body.scrollLeft = 0;
            const mainEl = document.querySelector('.admin-main');
            if (mainEl) mainEl.scrollLeft = 0;
        } catch (e) {}

        await loadInventoryModule();
    }

    async function onPrimaryInvActionClick() {
        const activeTab = state.inventoryActiveTab || 'stock';
        if (activeTab === 'stock') {
            openStockAdjustModal(null, null, 'STOCK_IN');
        } else if (activeTab === 'issues') {
            openStockAdjustModal(null, null, 'STOCK_OUT');
        } else if (activeTab === 'receipts' || activeTab === 'batches') {
            openPurchaseOrderModal();
        } else if (activeTab === 'transfers') {
            openTransferModal();
        }
    }

    async function updateInventoryBadges() {
        // Đã bỏ số đếm trên 7 tab theo chuẩn FE-05F.2
    }

    // ========================================================
    // TAB 1: TỒN KHO & ĐỊNH MỨC VẬT TƯ (FE-05F)
    // ========================================================
    async function loadInventoryStockTab() {
        try {
            const scope = getInventoryHeaderScope();
            const search = document.getElementById('searchInventoryInput')?.value || '';
            const branchId = document.getElementById('filterStockBranch')?.value || 'all';
            const type = document.getElementById('filterInventoryType')?.value || 'all';
            const status = document.getElementById('filterInventoryStatus')?.value || 'all';
            const page = state.stockPage || 1;
            const pageSize = state.stockPageSize || 10;

            const res = await ReveAdminAPI.getInventory({ ...scope, search, branchId, type, status, page, pageSize });

            setElText('kpiStockTotalItems', String(res.totalItems ?? 0));
            setElText('kpiStockSafeItems', String(res.safeCount ?? 0));
            setElText('kpiStockTotalValue', formatCurrency(res.totalValue ?? 0));
            setElText('kpiStockLowItems', String(res.lowStockCount ?? 0));
            setElText('kpiStockExpiringBatches', String(res.expiringCount ?? 0));

            setElText('stockFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} dòng tồn kho chi nhánh (${res.totalItems ?? 0} vật tư)`);

            renderStockTable(res.data);
            renderStockPagination(res);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (err) {
            console.error('Lỗi tải tồn kho:', err);
            showToast('Không thể tải dữ liệu tồn kho: ' + err.message, 'error');
        }
    }

    function renderStockTable(items) {
        const tbody = document.getElementById('inventoryTableBody');
        if (!tbody) return;

        if (!items || items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="12" class="table-empty-state"><i class="fa-solid fa-boxes-stacked empty-icon"></i><p>Không tìm thấy mặt hàng vật tư nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = items.map(item => {
            const onHand = Number(item.on_hand_qty !== undefined ? item.on_hand_qty : item.stockQuantity || 0);
            const available = Number(item.available_qty !== undefined ? item.available_qty : onHand);
            const min = Number(item.min_stock_threshold !== undefined ? item.min_stock_threshold : item.minThreshold || 10);
            const isOut = available <= 0;
            const isLow = !isOut && available <= min;

            let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> An toàn</span>';
            if (isOut) {
                statusBadge = '<span class="badge-status badge-outofstock"><i class="fa-solid fa-ban"></i> Hết hàng</span>';
            } else if (isLow) {
                statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-triangle-exclamation"></i> Sắp hết</span>';
            }

            const branchLabel = item.branch_name || (item.branch_id ? `Chi nhánh ${item.branch_id}` : 'Toàn hệ thống');
            const typeLabel = item.item_type === 'RAW_MATERIAL' ? 'Nguyên vật liệu' : (item.item_type === 'PACKAGING' ? 'Bao bì & Ly nắp' : 'Bán lẻ / Khác');
            const cost = Number(item.moving_avg_cost || item.costPrice || 0);
            const totalStockValue = Math.round(onHand * cost);
            const sku = item.item_code || item.sku || '-';
            const name = item.item_name || item.name || '-';
            const unit = item.base_unit || item.unit || 'đơn vị';

            return `
                <tr>
                    <td><strong style="font-family: var(--font-mono, monospace); color: var(--color-primary, #8C292E);">${escapeHtml(sku)}</strong></td>
                    <td><div style="font-weight: 600; color: var(--color-text, #2C1810);">${escapeHtml(name)}</div></td>
                    <td><span style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(typeLabel)}</span></td>
                    <td style="text-align: center;"><strong>${escapeHtml(unit)}</strong></td>
                    <td><span style="font-size: 12px; color: var(--color-text, #2C1810);">${escapeHtml(branchLabel)}</span></td>
                    <td style="text-align: right;"><strong style="font-size: 13px;">${onHand.toLocaleString('vi-VN')}</strong></td>
                    <td style="text-align: right;">
                        <strong style="font-size: 13.5px; ${isOut ? 'color: #C62828;' : (isLow ? 'color: #E65100;' : 'color: #2E7D32;')}">${available.toLocaleString('vi-VN')}</strong>
                    </td>
                    <td style="text-align: right; color: var(--color-text-subtle, #7A6E65);">${min.toLocaleString('vi-VN')}</td>
                    <td style="text-align: right; font-weight: 500;">${formatCurrency(cost)}</td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${formatCurrency(totalStockValue)}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết hồ sơ vật tư đa chi nhánh & BOM" onclick="ReveAdminApp.openItemDetailModal('${escapeHtml(sku)}')">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Nhập / Xuất kho nhanh" onclick="ReveAdminApp.quickAdjustStock('${escapeHtml(sku)}', ${item.branch_id || 1})">
                            <i class="fa-solid fa-right-left"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderCompactPaginationHtml(page, totalPages, fnName) {
        if (totalPages <= 1) return '';
        const items = [];
        const addBtn = (p, label, disabled = false, active = false) => {
            const cls = active ? 'btn-primary' : 'btn-secondary';
            const disAttr = disabled ? 'disabled style="padding: 4px 10px; font-size: 12px; opacity: 0.5; cursor: not-allowed;"' : 'style="padding: 4px 10px; font-size: 12px;"';
            const clickAttr = disabled ? '' : `onclick="ReveAdminApp.${fnName}(${p})"`;
            return `<button type="button" class="${cls}" ${disAttr} ${clickAttr}>${label}</button>`;
        };
        items.push(addBtn(Math.max(1, page - 1), '&laquo;', page <= 1));
        const pages = [];
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
                pages.push(i);
            } else if (pages[pages.length - 1] !== '...') {
                pages.push('...');
            }
        }
        pages.forEach(p => {
            if (p === '...') {
                items.push('<span style="padding: 4px 6px; font-size: 12px; color: #7A6E65;">...</span>');
            } else {
                items.push(addBtn(p, String(p), false, p === page));
            }
        });
        items.push(addBtn(Math.min(totalPages, page + 1), '&raquo;', page >= totalPages));
        return items.join('');
    }

    function renderStockPagination(res) {
        const info = document.getElementById('stockPaginationInfo');
        const buttons = document.getElementById('stockPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} dòng tồn kho` : 'Hiển thị 0 dòng tồn kho';
        buttons.innerHTML = renderCompactPaginationHtml(res.page, res.totalPages, 'setStockPage');
    }

    function setStockPage(p) {
        state.stockPage = p;
        loadInventoryStockTab();
    }

    function onStockSearchInput(val) {
        state.stockPage = 1;
        loadInventoryStockTab();
    }

    function onStockFilterChange() {
        state.stockPage = 1;
        loadInventoryStockTab();
    }

    function resetStockFilters() {
        const s = document.getElementById('searchInventoryInput');
        const t = document.getElementById('filterInventoryType');
        const st = document.getElementById('filterInventoryStatus');
        if (s) s.value = '';
        if (t) t.value = 'all';
        if (st) st.value = 'all';
        syncInventoryBranchFiltersToScope();
        state.stockPage = 1;
        loadInventoryStockTab();
    }

    // ========================================================
    // TAB 2: NHẬP KHO (PURCHASE ORDERS)
    // ========================================================
    async function loadInventoryReceiptsTab() {
        try {
            const scope = getInventoryHeaderScope();
            const search = document.getElementById('searchPoInput')?.value || '';
            const branchId = document.getElementById('filterPoBranch')?.value || 'all';
            const supplierId = document.getElementById('filterPoSupplier')?.value || 'all';
            const status = document.getElementById('filterPoStatus')?.value || 'all';
            const page = state.poPage || 1;

            // Đồng bộ dropdown lọc NCC từ danh mục chính thức
            const supFilter = document.getElementById('filterPoSupplier');
            if (supFilter && supFilter.options.length <= 5 && typeof ReveAdminAPI.getSuppliers === 'function') {
                try {
                    const supRes = await ReveAdminAPI.getSuppliers({ page: 1, pageSize: 100 });
                    const supList = Array.isArray(supRes) ? supRes : (supRes?.data || []);
                    if (supList.length > 0) {
                        const prevSup = supFilter.value;
                        supFilter.innerHTML = '<option value="all">Tất cả nhà cung cấp</option>' +
                            supList.map(sp => `<option value="${sp.id}">${escapeHtml(sp.name)}</option>`).join('');
                        if (prevSup && Array.from(supFilter.options).some(o => o.value === prevSup)) supFilter.value = prevSup;
                    }
                } catch {}
            }

            const res = await ReveAdminAPI.getPurchaseOrders({ ...scope, search, branchId, supplierId, status, page, pageSize: 10 });

            setElText('kpiPoTotalOrders', String(res.totalOrders ?? 0));
            setElText('kpiPoCompletedOrders', String(res.completedOrders ?? 0));
            setElText('kpiPoTotalAmount', formatCurrency(res.totalAmount ?? 0));
            setElText('kpiPoTotalSuppliers', String(res.totalSuppliers ?? 0));

            setElText('poFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} phiếu nhập kho`);

            renderPoTable(res.data);
            renderPoPagination(res);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (e) {
            console.error('Lỗi tải phiếu nhập kho:', e);
            showToast('Lỗi tải phiếu nhập kho: ' + e.message, 'error');
        }
    }

    function renderPoTable(orders) {
        const tbody = document.getElementById('poTableBody');
        if (!tbody) return;

        if (!orders || orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="table-empty-state"><p>Không tìm thấy phiếu nhập kho nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = orders.map(po => {
            const isReceived = po.status === 'RECEIVED' || po.status === 'COMPLETED';
            const statusBadge = isReceived
                ? '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã nhập kho</span>'
                : '<span class="badge-status badge-lowstock"><i class="fa-solid fa-clock"></i> Chờ giao</span>';

            const orderDateStr = po.ordered_at ? new Date(po.ordered_at).toLocaleDateString('vi-VN') : '-';
            const receiveDateStr = po.received_at ? new Date(po.received_at).toLocaleDateString('vi-VN') : 'Chưa nhập thực tế';

            return `
                <tr>
                    <td style="white-space: nowrap;"><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">${escapeHtml(po.po_code)}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(po.branch_name)}</div></td>
                    <td><span style="font-weight: 500;">${escapeHtml(po.supplier_name)}</span></td>
                    <td style="text-align: center;"><span class="tab-badge-pill">${po.total_items || 1} mặt hàng</span></td>
                    <td style="text-align: right; font-weight: 700; white-space: nowrap; color: var(--color-primary, #8C292E);">${formatCurrency(po.total_amount)}</td>
                    <td style="font-size: 12px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${orderDateStr}</td>
                    <td style="font-size: 12px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${receiveDateStr}</td>
                    <td style="text-align: center; white-space: nowrap;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết phiếu nhập" onclick="ReveAdminApp.openPoDetailModal(${po.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderPoPagination(res) {
        const info = document.getElementById('poPaginationInfo');
        const buttons = document.getElementById('poPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} phiếu nhập` : 'Hiển thị 0 phiếu';
        buttons.innerHTML = renderCompactPaginationHtml(res.page, res.totalPages, 'setPoPage');
    }

    function setPoPage(p) {
        state.poPage = p;
        loadInventoryReceiptsTab();
    }

    function onPoSearchInput(val) {
        state.poPage = 1;
        loadInventoryReceiptsTab();
    }

    function onPoFilterChange() {
        state.poPage = 1;
        loadInventoryReceiptsTab();
    }

    function resetPoFilters() {
        const s = document.getElementById('searchPoInput');
        const sup = document.getElementById('filterPoSupplier');
        const st = document.getElementById('filterPoStatus');
        if (s) s.value = '';
        if (sup) sup.value = 'all';
        if (st) st.value = 'all';
        syncInventoryBranchFiltersToScope();
        state.poPage = 1;
        loadInventoryReceiptsTab();
    }

    async function openPoDetailModal(poId) {
        try {
            const data = await ReveAdminAPI.getPurchaseOrderDetail(poId, getInventoryHeaderScope());
            const po = data.po;
            const isReceived = po.status === 'RECEIVED' || po.status === 'COMPLETED';

            setElText('poDetailSubTitle', `Mã phiếu: ${po.po_code} · ${po.note || 'Nhập hàng định kỳ'}`);
            setElText('poDetailBranch', po.branch_name);
            setElText('poDetailSupplier', po.supplier_name);
            setElText('poDetailDate', po.received_at ? new Date(po.received_at).toLocaleDateString('vi-VN') : 'Chưa nhập thực tế');
            setElText('poDetailTotal', formatCurrency(po.total_amount));

            const badge = document.getElementById('poDetailStatusBadge');
            if (badge) {
                badge.className = isReceived ? 'badge-status badge-completed' : 'badge-status badge-lowstock';
                badge.textContent = isReceived ? 'Đã nhập kho' : 'Chờ giao hàng';
            }

            const tbody = document.getElementById('poDetailItemsTableBody');
            if (tbody) {
                if (!data.items || data.items.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:18px; color:#7A6E65; font-size:12.5px;">Phiếu <strong>${escapeHtml(po.po_code)}</strong> ghi nhận tổng cộng ${po.total_items || 0} mặt hàng với tổng giá trị ${formatCurrency(po.total_amount)} (dữ liệu tổng hợp kỳ báo cáo; chi tiết từng dòng hàng do Backend cung cấp).</td></tr>`;
                } else {
                    tbody.innerHTML = data.items.map(item => `
                        <tr>
                            <td><strong>${escapeHtml(item.sku)}</strong></td>
                            <td>${escapeHtml(item.name)}</td>
                            <td style="text-align: center;">${escapeHtml(item.unit)}</td>
                            <td style="text-align: right; font-weight: 600;">${Number(item.qty || 0).toLocaleString('vi-VN')}</td>
                            <td style="text-align: right;">${formatCurrency(item.price)}</td>
                            <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${formatCurrency(item.total)}</td>
                            <td><span class="tab-badge-pill" style="font-family: var(--font-mono, monospace);">${escapeHtml(item.batchCode)}</span></td>
                        </tr>
                    `).join('');
                }
            }

            openModal('modalPoDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết phiếu nhập: ' + e.message, 'error');
        }
    }

    // Modal tạo phiếu nhập mới
    async function openPurchaseOrderModal() {
        try {
            const invLoaded = await ReveAdminAPI.ensureInventoryLoaded();
            const scope = getInventoryHeaderScope();
            const bInv = Array.isArray(invLoaded?.branchInventory) && invLoaded.branchInventory.length > 0
                ? invLoaded.branchInventory
                : JSON.parse(localStorage.getItem('reve_branch_inventory') || '[]');
            const selectEl = document.getElementById('poFormItem');
            const branchSel = document.getElementById('poFormBranch');
            const supSel = document.getElementById('poFormSupplier');

            if (branchSel && typeof ReveAdminAPI.getOfficialInventoryBranches === 'function') {
                const allowed = ReveAdminAPI.getOfficialInventoryBranches(scope);
                branchSel.innerHTML = allowed.map(b => `<option value="${b.id}">${escapeHtml(b.fullName)}</option>`).join('');
            }
            if (supSel && typeof ReveAdminAPI.getSuppliers === 'function') {
                try {
                    const supRes = await ReveAdminAPI.getSuppliers({ page: 1, pageSize: 100, status: 'active' });
                    const supList = (Array.isArray(supRes) ? supRes : (supRes?.data || [])).filter(sp => sp.is_active !== false);
                    if (supList.length > 0) {
                        supSel.innerHTML = supList.map(sp => `<option value="${sp.id}" data-name="${escapeHtml(sp.name)}">${escapeHtml(sp.name)}</option>`).join('');
                    } else {
                        supSel.innerHTML = '<option value="">— Không có nhà cung cấp đang hợp tác —</option>';
                    }
                } catch {}
            }

            if (selectEl) {
                const seen = new Set();
                const uniqueItems = [];
                bInv.forEach(i => {
                    const sku = i.item_code || i.sku;
                    if (sku && !seen.has(sku)) {
                        seen.add(sku);
                        uniqueItems.push(i);
                    }
                });

                selectEl.innerHTML = uniqueItems.map(i => {
                    const sku = i.item_code || i.sku;
                    const name = i.item_name || i.name;
                    const unit = i.base_unit || i.unit || 'đơn vị';
                    const cost = Number(i.moving_avg_cost || 0);
                    return `<option value="${sku}" data-name="${escapeHtml(name)}" data-unit="${escapeHtml(unit)}" data-cost="${cost}">${sku} - ${name} (${unit})</option>`;
                }).join('');
            }

            document.getElementById('formPurchaseOrder')?.reset();
            if (branchSel && branchSel.options.length > 0) branchSel.selectedIndex = 0;

            onPoFormItemChange();
            openModal('modalPurchaseOrderForm');
        } catch (e) {
            showToast('Lỗi mở form nhập kho: ' + e.message, 'error');
        }
    }

    function onPoFormItemChange() {
        const select = document.getElementById('poFormItem');
        const selectedOpt = select?.options[select.selectedIndex];
        const cost = selectedOpt ? Number(selectedOpt.getAttribute('data-cost') || 10000) : 10000;
        setInputValue('poFormPrice', cost);
        calcPoFormTotal();
    }

    function calcPoFormTotal() {
        const qty = Number(document.getElementById('poFormQty')?.value || 0);
        const price = Number(document.getElementById('poFormPrice')?.value || 0);
        const total = qty * price;
        setInputValue('poFormTotalDisplay', formatCurrency(total));
    }

    async function submitPurchaseOrder() {
        try {
            const branchId = document.getElementById('poFormBranch')?.value;
            const supSelect = document.getElementById('poFormSupplier');
            const supplierId = supSelect?.value;
            const supplierName = supSelect?.options[supSelect.selectedIndex]?.getAttribute('data-name') || supSelect?.options[supSelect.selectedIndex]?.textContent || '';
            const itemSelect = document.getElementById('poFormItem');
            const selectedOpt = itemSelect?.options[itemSelect.selectedIndex];

            const itemCode = itemSelect?.value;
            const itemName = selectedOpt?.getAttribute('data-name') || itemCode;
            const unit = selectedOpt?.getAttribute('data-unit') || 'đơn vị';
            const qty = Number(document.getElementById('poFormQty')?.value || 0);
            const unitPrice = Number(document.getElementById('poFormPrice')?.value || 0);
            const batchCode = document.getElementById('poFormBatchCode')?.value;
            const expiryDate = document.getElementById('poFormExpiryDate')?.value;
            const note = document.getElementById('poFormNote')?.value;

            if (!qty || qty <= 0) {
                showToast('Vui lòng nhập số lượng hợp lệ lớn hơn 0', 'error');
                return;
            }

            const res = await ReveAdminAPI.createPurchaseOrder({
                ...getInventoryHeaderScope(),
                branchId,
                supplierId,
                supplierName,
                itemCode,
                itemName,
                unit,
                qty,
                unitPrice,
                batchCode,
                expiryDate,
                note
            });

            showToast(`Lập phiếu nhập ${res.newPo.po_code} thành công! Đã tăng tồn kho chi nhánh và ghi nhận lô hàng ${res.newBatch.batch_code}.`, 'success');
            closeModal('modalPurchaseOrderForm');
            await loadInventoryReceiptsTab();
            await updateInventoryBadges();
        } catch (e) {
            showToast('Lỗi lập phiếu nhập kho: ' + e.message, 'error');
        }
    }

    // ========================================================
    // TAB 3: XUẤT KHO & HAO HỤT (MOVEMENTS)
    // ========================================================
    async function loadInventoryIssuesTab() {
        try {
            const scope = getInventoryHeaderScope();
            const search = document.getElementById('searchIssuesInput')?.value || '';
            const branchId = document.getElementById('filterIssuesBranch')?.value || 'all';
            const reason = document.getElementById('filterIssuesReason')?.value || 'all';
            const page = state.issuesPage || 1;

            const res = await ReveAdminAPI.getStockMovements({ ...scope, search, branchId, reason, page, pageSize: 10 });

            setElText('kpiIssuesTotalCount', String(res.totalCount ?? 0));
            setElText('kpiIssuesBarUsage', String(res.barCount ?? 0));
            setElText('kpiIssuesWaste', String(res.wasteCount ?? 0));
            setElText('kpiIssuesTotalCost', formatCurrency(res.totalCost ?? 0));

            setElText('issuesFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} lượt xuất kho`);

            renderMovementsTable(res.data);
            renderMovementsPagination(res);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (e) {
            console.error('Lỗi tải xuất kho:', e);
            showToast('Lỗi tải xuất kho: ' + e.message, 'error');
        }
    }

    function renderMovementsTable(movements) {
        const tbody = document.getElementById('movementsTableBody') || document.getElementById('issuesTableBody');
        if (!tbody) return;

        if (!movements || movements.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state"><p>Không tìm thấy lượt xuất kho nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = movements.map(m => {
            const rLower = (m.reason || '').toLowerCase();
            const isWaste = m.type === 'WASTE' || rLower.includes('hủy') || rLower.includes('rơi vỡ') || rLower.includes('hỏng') || rLower.includes('hao hụt');
            let typeBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-mug-hot"></i> Xuất pha chế</span>';
            if (isWaste) {
                typeBadge = '<span class="badge-status badge-outofstock"><i class="fa-solid fa-dumpster"></i> Xuất hủy / Hao hụt</span>';
            } else if (m.type === 'SALE_EXPORT') {
                typeBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-receipt"></i> Xuất bán hàng</span>';
            } else if (m.type === 'TRANSFER_OUT') {
                typeBadge = '<span class="badge-status badge-intransit"><i class="fa-solid fa-right-left"></i> Xuất điều chuyển</span>';
            }

            const dateStr = m.createdAt ? formatDate(m.createdAt, true) : '-';
            const uc = m.unitCost ?? m.costPrice;
            const costText = (uc !== undefined && uc !== null && Number(uc) > 0)
                ? formatCurrency(Math.round(Math.abs(Number(m.delta || 0)) * Number(uc)))
                : 'Chưa có dữ liệu';

            return `
                <tr>
                    <td style="white-space: nowrap;"><strong style="font-family: var(--font-mono, monospace); color: #C62828;">${escapeHtml(m.id)}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(m.name)}</div><small style="color: var(--color-text-subtle, #7A6E65); font-family: var(--font-mono, monospace);">${escapeHtml(m.sku)}</small></td>
                    <td><span style="font-size: 12px; color: var(--color-text, #2C1810);">${escapeHtml(m.branchName || '-')}</span></td>
                    <td style="text-align: right; font-weight: 700; white-space: nowrap; color: #C62828;">${m.delta > 0 ? '+' : ''}${Number(m.delta).toLocaleString('vi-VN')} ${escapeHtml(m.unit || '')}</td>
                    <td style="text-align: right; font-weight: 600; white-space: nowrap;">${m.balanceAfter !== undefined ? Number(m.balanceAfter).toLocaleString('vi-VN') : '-'} ${escapeHtml(m.unit || '')}<div style="font-size:11px; color:#7A6E65;">Giá trị: ${costText}</div></td>
                    <td><div style="margin-bottom: 3px;">${typeBadge}</div><span style="font-size: 12px;">${escapeHtml(m.reason || 'Xuất quầy')}</span></td>
                    <td><span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(m.performedBy || 'Nhân viên')}</span></td>
                    <td style="font-size: 11.5px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${dateStr}</td>
                </tr>
            `;
        }).join('');
    }

    function renderMovementsPagination(res) {
        const info = document.getElementById('issuesPaginationInfo');
        const buttons = document.getElementById('issuesPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} lượt` : 'Hiển thị 0 lượt';
        buttons.innerHTML = renderCompactPaginationHtml(res.page, res.totalPages, 'setIssuesPage');
    }

    function setIssuesPage(p) {
        state.issuesPage = p;
        loadInventoryIssuesTab();
    }

    function onIssuesSearchInput(val) {
        state.issuesPage = 1;
        loadInventoryIssuesTab();
    }

    function onIssuesFilterChange() {
        state.issuesPage = 1;
        loadInventoryIssuesTab();
    }

    function resetIssuesFilters() {
        const s = document.getElementById('searchIssuesInput');
        const r = document.getElementById('filterIssuesReason');
        if (s) s.value = '';
        if (r) r.value = 'all';
        syncInventoryBranchFiltersToScope();
        state.issuesPage = 1;
        loadInventoryIssuesTab();
    }

    // ========================================================
    // TAB 4: ĐIỀU CHUYỂN KHO LIÊN CHI NHÁNH
    // ========================================================
    async function loadInventoryTransfersTab() {
        try {
            const scope = getInventoryHeaderScope();
            const search = document.getElementById('searchTransferInput')?.value || '';
            const status = document.getElementById('filterTransferStatus')?.value || 'all';
            const page = state.transferPage || 1;

            const res = await ReveAdminAPI.getStockTransfers({ ...scope, search, status, page, pageSize: 10 });

            setElText('kpiTrfTotal', String(res.totalTransfers ?? 0));
            setElText('kpiTrfInTransit', String(res.inTransitCount ?? 0));
            setElText('kpiTrfCompleted', String(res.completedCount ?? 0));
            setElText('kpiTrfPending', String(res.pendingCount ?? 0));

            setElText('transferFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} lệnh điều chuyển`);

            renderTransfersTable(res.data);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (e) {
            console.error('Lỗi tải điều chuyển kho:', e);
            showToast('Lỗi tải điều chuyển kho: ' + e.message, 'error');
        }
    }

    function renderTransfersTable(transfers) {
        const tbody = document.getElementById('transfersTableBody');
        if (!tbody) return;

        if (!transfers || transfers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="table-empty-state"><p>Không tìm thấy lệnh điều chuyển nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = transfers.map(t => {
            const needsRecon = Boolean(t.needs_reconciliation) || ((t.to_branch_name || '').includes('DN-02') && !t.to_branch_id);
            let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã nhận hàng</span>';
            if (needsRecon) {
                statusBadge = '<span class="badge-status badge-outofstock" title="Kho đích DN-02 không nằm trong 6 chi nhánh chuẩn"><i class="fa-solid fa-triangle-exclamation"></i> Cần đối soát kho đích</span>';
            } else if (t.status === 'IN_TRANSIT') {
                statusBadge = '<span class="badge-status badge-intransit"><i class="fa-solid fa-truck-fast"></i> Đang vận chuyển</span>';
            } else if (t.status === 'PENDING') {
                statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-hourglass-half"></i> Chờ duyệt</span>';
            }

            const shipDate = t.shipped_at ? new Date(t.shipped_at).toLocaleString('vi-VN') : 'Chưa xuất kho';
            const recDate = t.received_at
                ? new Date(t.received_at).toLocaleString('vi-VN')
                : (t.status === 'IN_TRANSIT' ? 'Đang vận chuyển' : 'Chưa tiếp nhận');

            const receiptBtn = (t.status === 'IN_TRANSIT' && !needsRecon)
                ? `<button type="button" class="btn-icon" title="Xác nhận nhận hàng tại chi nhánh đích" style="color: #2E7D32;" onclick="ReveAdminApp.confirmTransferReceipt(${t.id})">
                        <i class="fa-solid fa-box-open"></i>
                   </button>`
                : '';

            return `
                <tr>
                    <td style="white-space: nowrap;"><strong style="font-family: var(--font-mono, monospace); color: #512DA8;">${escapeHtml(t.transfer_code)}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(t.from_branch_name)}</div></td>
                    <td>
                        <div style="font-weight: 600;">${escapeHtml(t.to_branch_name)}</div>
                        ${needsRecon ? '<small style="color:#C62828;">Không thuộc 6 chi nhánh chuẩn — chặn xác nhận</small>' : ''}
                    </td>
                    <td><span style="font-weight: 500;">${escapeHtml(t.item_name)}</span></td>
                    <td style="text-align: right; font-weight: 700; white-space: nowrap; color: #512DA8;">${t.qty} ${escapeHtml(t.unit || '')}</td>
                    <td style="text-align: center; white-space: nowrap;">${statusBadge}</td>
                    <td style="font-size: 11.5px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${shipDate}</td>
                    <td style="font-size: 11.5px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${recDate}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        ${receiptBtn}
                        <button type="button" class="btn-icon" title="Xem chi tiết" onclick="ReveAdminApp.showToast('Ghi chú: ${escapeHtml(t.reconciliation_note || t.note || '')}', 'info')">
                            <i class="fa-solid fa-circle-info"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function onTransferSearchInput(val) {
        state.transferPage = 1;
        loadInventoryTransfersTab();
    }

    function onTransferFilterChange() {
        state.transferPage = 1;
        loadInventoryTransfersTab();
    }

    function resetTransferFilters() {
        const s = document.getElementById('searchTransferInput');
        const st = document.getElementById('filterTransferStatus');
        if (s) s.value = '';
        if (st) st.value = 'all';
        state.transferPage = 1;
        loadInventoryTransfersTab();
    }

    async function openTransferModal() {
        try {
            const invLoaded = await ReveAdminAPI.ensureInventoryLoaded();
            const scope = getInventoryHeaderScope();
            const bInv = Array.isArray(invLoaded?.branchInventory) && invLoaded.branchInventory.length > 0
                ? invLoaded.branchInventory
                : JSON.parse(localStorage.getItem('reve_branch_inventory') || '[]');
            const selectEl = document.getElementById('trfItemSelect');
            const fromSel = document.getElementById('trfFromBranch');
            const toSel = document.getElementById('trfToBranch');

            if (fromSel && typeof ReveAdminAPI.getOfficialInventoryBranches === 'function') {
                const allowedFrom = ReveAdminAPI.getOfficialInventoryBranches(scope);
                fromSel.innerHTML = allowedFrom.map(b => `<option value="${b.id}">${escapeHtml(b.fullName)}</option>`).join('');
            }
            if (toSel && typeof ReveAdminAPI.getOfficialInventoryBranches === 'function') {
                const allBr = ReveAdminAPI.getOfficialInventoryBranches({});
                toSel.innerHTML = allBr.map(b => `<option value="${b.id}">${escapeHtml(b.fullName)}</option>`).join('');
            }

            if (selectEl) {
                const seen = new Set();
                const uniqueItems = [];
                bInv.forEach(i => {
                    const sku = i.item_code || i.sku;
                    if (sku && !seen.has(sku)) {
                        seen.add(sku);
                        uniqueItems.push(i);
                    }
                });

                selectEl.innerHTML = uniqueItems.map(i => {
                    const sku = i.item_code || i.sku;
                    const name = i.item_name || i.name;
                    const unit = i.base_unit || i.unit || 'đơn vị';
                    return `<option value="${sku}" data-name="${escapeHtml(name)}" data-unit="${escapeHtml(unit)}">${sku} - ${name} (${unit})</option>`;
                }).join('');
            }

            document.getElementById('formTransfer')?.reset();
            if (fromSel && fromSel.options.length > 0) fromSel.selectedIndex = 0;
            onTransferFromBranchChange();
            openModal('modalTransferForm');
        } catch (e) {
            showToast('Lỗi mở form điều chuyển: ' + e.message, 'error');
        }
    }

    function onTransferFromBranchChange() {
        const fromBranch = document.getElementById('trfFromBranch')?.value;
        const toBranchSelect = document.getElementById('trfToBranch');
        if (toBranchSelect && fromBranch) {
            Array.from(toBranchSelect.options).forEach(opt => {
                opt.disabled = opt.value === fromBranch;
            });
            if (toBranchSelect.value === fromBranch) {
                const firstValid = Array.from(toBranchSelect.options).find(o => !o.disabled);
                if (firstValid) toBranchSelect.value = firstValid.value;
            }
        }
        updateTransferStockHint();
    }

    function onTransferItemChange() {
        updateTransferStockHint();
    }

    function updateTransferStockHint() {
        const fromBranch = Number(document.getElementById('trfFromBranch')?.value || 1);
        const itemSelect = document.getElementById('trfItemSelect');
        const sku = itemSelect?.value;
        const bInv = JSON.parse(localStorage.getItem('reve_branch_inventory') || '[]');
        const found = bInv.find(i => Number(i.branch_id) === fromBranch && (i.item_code === sku || i.sku === sku));
        const hintEl = document.getElementById('trfStockHint');
        if (hintEl) {
            if (found) {
                const avail = found.available_qty !== undefined ? found.available_qty : (found.stockQuantity || 0);
                hintEl.textContent = `Khả dụng tại chi nhánh xuất: ${avail} ${found.base_unit || 'đơn vị'}`;
                hintEl.style.color = avail > 0 ? '#2E7D32' : '#C62828';
            } else {
                hintEl.textContent = 'Mặt hàng này hiện không có tồn tại kho xuất.';
                hintEl.style.color = '#C62828';
            }
        }
    }

    async function submitStockTransfer() {
        try {
            const fromBranchId = document.getElementById('trfFromBranch')?.value;
            const toBranchId = document.getElementById('trfToBranch')?.value;
            const itemSelect = document.getElementById('trfItemSelect');
            const selectedOpt = itemSelect?.options[itemSelect.selectedIndex];

            const itemCode = itemSelect?.value;
            const itemName = selectedOpt?.getAttribute('data-name') || itemCode;
            const unit = selectedOpt?.getAttribute('data-unit') || 'đơn vị';
            const qty = Number(document.getElementById('trfQty')?.value || 0);
            const reason = document.getElementById('trfReason')?.value || 'Điều chuyển hàng giữa chi nhánh';

            if (fromBranchId === toBranchId) {
                showToast('Chi nhánh xuất và chi nhánh nhận không được trùng nhau.', 'error');
                return;
            }

            if (!qty || qty <= 0) {
                showToast('Vui lòng nhập số lượng hợp lệ lớn hơn 0.', 'error');
                return;
            }

            const trf = await ReveAdminAPI.createStockTransfer({
                ...getInventoryHeaderScope(),
                fromBranchId,
                toBranchId,
                itemCode,
                itemName,
                unit,
                qty,
                reason
            });

            showToast(`Tạo lệnh điều chuyển ${trf.transfer_code} thành công! Đang vận chuyển sang chi nhánh đích.`, 'success');
            closeModal('modalTransferForm');
            await loadInventoryTransfersTab();
            await loadInventoryStockTab();
            await updateInventoryBadges();
        } catch (e) {
            showToast('Lỗi tạo lệnh điều chuyển: ' + e.message, 'error');
        }
    }

    async function confirmTransferReceipt(transferId) {
        try {
            const trf = await ReveAdminAPI.confirmTransferReceipt(transferId);
            showToast(`Xác nhận nhận hàng ${trf.transfer_code} thành công! Tồn kho chi nhánh ${trf.to_branch_name} đã được cập nhật.`, 'success');
            await loadInventoryTransfersTab();
            await loadInventoryStockTab();
            await updateInventoryBadges();
        } catch (e) {
            showToast('Lỗi xác nhận nhận hàng: ' + e.message, 'error');
        }
    }

    // ========================================================
    // TAB 5: KIỂM KÊ KHO ĐỊNH KỲ
    // ========================================================
    async function loadInventoryAuditsTab() {
        try {
            const res = await ReveAdminAPI.getStockAudits(getInventoryHeaderScope());

            setElText('kpiAuditTotalRuns', String(res.totalAudits ?? 0));
            setElText('kpiAuditPerfectRuns', String(res.perfectCount ?? 0));
            setElText('kpiAuditDiffRuns', String(res.diffCount ?? 0));
            setElText('kpiAuditNetDiffAmount', formatCurrency(res.netDiffAmount ?? 0));

            renderAuditsTable(res.data);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (e) {
            console.error('Lỗi tải kiểm kê kho:', e);
            showToast('Lỗi tải kiểm kê kho: ' + e.message, 'error');
        }
    }

    function renderAuditsTable(audits) {
        const tbody = document.getElementById('auditsTableBody');
        if (!tbody) return;

        if (!audits || audits.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" class="table-empty-state"><p>Chưa có đợt kiểm kê nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = audits.map(a => {
            const diffAmountStr = a.net_diff_amount < 0
                ? `<span style="color: #C62828; font-weight: 700;">${formatCurrency(a.net_diff_amount)}</span>`
                : (a.net_diff_amount === 0 ? '<span style="color: #2E7D32;">0 đ (Khớp 100%)</span>' : `<span style="color: #2E7D32;">+${formatCurrency(a.net_diff_amount)}</span>`);

            const dateStr = a.audit_date ? new Date(a.audit_date).toLocaleDateString('vi-VN') : '-';

            return `
                <tr>
                    <td><strong style="font-family: var(--font-mono, monospace); color: #2E7D32;">${escapeHtml(a.audit_code)}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(a.branch_name)}</div></td>
                    <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${dateStr}</td>
                    <td><span style="font-size: 12.5px;">${escapeHtml(a.auditor_name)}</span></td>
                    <td style="text-align: center;"><strong>${a.total_items}</strong></td>
                    <td style="text-align: center; color: #2E7D32;"><strong>${a.matched_items}</strong></td>
                    <td style="text-align: center; ${a.diff_items > 0 ? 'color: #C62828; font-weight: 700;' : ''}">${a.diff_items}</td>
                    <td style="text-align: right;">${diffAmountStr}</td>
                    <td><span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(a.note || '-')}</span></td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết đối soát thực tế" onclick="ReveAdminApp.openAuditDetailModal(${a.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function openAuditDetailModal(auditId) {
        try {
            const res = await ReveAdminAPI.getStockAudits(getInventoryHeaderScope());
            const audit = (res.data || []).find(a => Number(a.id) === Number(auditId));
            if (!audit) throw new Error('Không tìm thấy đợt kiểm kê trong phạm vi hiện tại.');

            setElText('auditDetailSubtitle', `Mã đợt kiểm kê: ${audit.audit_code} · ${audit.note || 'Kiểm kê định kỳ cuối tháng'}`);
            setElText('auditDetailBranch', audit.branch_name);
            setElText('auditDetailAuditor', audit.auditor_name);
            setElText('auditDetailDate', audit.audit_date ? new Date(audit.audit_date).toLocaleDateString('vi-VN') : '-');

            const diffAmountStr = audit.net_diff_amount < 0
                ? formatCurrency(audit.net_diff_amount)
                : (audit.net_diff_amount === 0 ? '0 đ (Khớp 100%)' : '+' + formatCurrency(audit.net_diff_amount));
            setElText('auditDetailNetDiff', diffAmountStr);

            const tbody = document.getElementById('auditDetailItemsTableBody');
            if (tbody) {
                const items = Array.isArray(audit.items) ? audit.items : [];
                if (items.length === 0) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="7" style="text-align:center; padding:18px; color:#5D4037; font-size:12.5px;">
                                Đợt kiểm kê <strong>${escapeHtml(audit.audit_code)}</strong> kiểm tra <strong>${audit.total_items}</strong> vật tư
                                (khớp ${audit.matched_items}, chênh lệch ${audit.diff_items}, tổng giá trị chênh lệch: <strong>${diffAmountStr}</strong>).<br>
                                <span style="color:#7A6E65;">Ghi chú: ${escapeHtml(audit.note || '-')} (Chi tiết từng dòng kiểm đếm do Backend lưu trữ).</span>
                            </td>
                        </tr>
                    `;
                } else {
                    tbody.innerHTML = items.map(item => `
                        <tr>
                            <td><strong style="font-family: var(--font-mono, monospace);">${escapeHtml(item.sku)}</strong></td>
                            <td><div style="font-weight: 600;">${escapeHtml(item.name)}</div></td>
                            <td style="text-align: right;">${Number(item.bookQty || 0).toLocaleString('vi-VN')}</td>
                            <td style="text-align: right; font-weight: 700;">${Number(item.actualQty || 0).toLocaleString('vi-VN')}</td>
                            <td style="text-align: right; font-weight: 700; ${item.diffQty < 0 ? 'color: #C62828;' : (item.diffQty > 0 ? 'color: #2E7D32;' : '')}">
                                ${item.diffQty > 0 ? '+' : ''}${Number(item.diffQty || 0).toLocaleString('vi-VN')}
                            </td>
                            <td style="text-align: right; font-weight: 700; ${item.diffAmount < 0 ? 'color: #C62828;' : ''}">
                                ${formatCurrency(item.diffAmount || 0)}
                            </td>
                            <td><span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(item.note || '-')}</span></td>
                        </tr>
                    `).join('');
                }
            }

            openModal('modalAuditDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết kiểm kê: ' + e.message, 'error');
        }
    }

    // ========================================================
    // TAB 6: LÔ HÀNG & HẠN SỬ DỤNG (FEFO)
    // ========================================================
    async function loadInventoryBatchesTab() {
        try {
            const scope = getInventoryHeaderScope();
            const search = document.getElementById('searchBatchInput')?.value || '';
            const branchId = document.getElementById('filterBatchBranch')?.value || 'all';
            const expiryStatus = document.getElementById('filterBatchExpiryStatus')?.value || 'all';
            const page = state.batchPage || 1;

            const res = await ReveAdminAPI.getInventoryBatches({ ...scope, search, branchId, expiryStatus, page, pageSize: 10 });

            setElText('kpiBatchTotal', String(res.totalBatches ?? 0));
            setElText('kpiBatchGood', String(res.goodCount ?? 0));
            setElText('kpiBatchNearExpiry', String(res.nearExpiryCount ?? 0));
            setElText('kpiBatchExpired', String(res.expiredCount ?? 0));

            setElText('batchFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} lô hàng theo dõi`);

            renderBatchesTable(res.data);
            renderBatchPagination(res);
            requestAnimationFrame(syncInventoryStickyOffsets);
        } catch (e) {
            console.error('Lỗi tải lô hàng FEFO:', e);
            showToast('Lỗi tải lô hàng FEFO: ' + e.message, 'error');
        }
    }

    function renderBatchesTable(batches) {
        const tbody = document.getElementById('batchesTableBody');
        if (!tbody) return;

        if (!batches || batches.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" class="table-empty-state"><p>Không tìm thấy lô hàng nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = batches.map(b => {
            const rawMfg = b.manufactured_at || b.mfg_date || b.received_at || null;
            const rawExp = b.expired_at || b.expiry_date || null;
            const mfg = rawMfg ? new Date(rawMfg).toLocaleDateString('vi-VN') : 'Chưa có';
            const exp = rawExp ? new Date(rawExp).toLocaleDateString('vi-VN') : 'Chưa có HSD';

            const daysLeft = b.days_to_expiry !== undefined && b.days_to_expiry !== null
                ? Number(b.days_to_expiry)
                : (b.days_until_expiry !== undefined && b.days_until_expiry !== null ? Number(b.days_until_expiry) : null);

            let daysText = 'Chưa có HSD';
            let daysColor = 'color: #7A6E65;';
            if (daysLeft !== null && !Number.isNaN(daysLeft)) {
                if (daysLeft <= 0) {
                    daysText = `Quá hạn ${Math.abs(daysLeft)} ngày`;
                    daysColor = 'color: #C62828;';
                } else if (daysLeft <= 7) {
                    daysText = `${daysLeft} ngày`;
                    daysColor = 'color: #E65100;';
                } else {
                    daysText = `${daysLeft} ngày`;
                    daysColor = 'color: #2E7D32;';
                }
            }

            let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-circle-check"></i> Còn hạn</span>';
            if (!rawExp) {
                statusBadge = '<span class="badge-status badge-secondary">Chưa có HSD</span>';
            } else if (b.expiry_status === 'EXPIRED') {
                statusBadge = '<span class="badge-status badge-expired"><i class="fa-solid fa-triangle-exclamation"></i> Đã hết hạn</span>';
            } else if (b.expiry_status === 'NEAR_EXPIRY') {
                statusBadge = '<span class="badge-status badge-nearexpiry"><i class="fa-solid fa-clock"></i> Cận hạn (&le; 7 ngày)</span>';
            }

            const qtyVal = Number(b.remaining_qty ?? b.quantity ?? b.qty_remaining ?? 0);
            const importCost = Number(b.import_unit_cost ?? b.unit_cost ?? 0);

            const actionBtn = b.expiry_status === 'EXPIRED' && qtyVal > 0 && b.status !== 'DISPOSED'
                ? `<button type="button" class="btn-icon" title="Xử lý / xuất hủy lô hết hạn" style="color: #C62828;" onclick="ReveAdminApp.openDisposeBatchModal(${b.id}, '${escapeHtml(b.batch_code)}', ${qtyVal}, '${escapeHtml(b.base_unit || '')}')">
                        <i class="fa-solid fa-box-archive"></i>
                   </button>`
                : `<button type="button" class="btn-icon" title="Xem thông tin chi tiết lô hàng" onclick="ReveAdminApp.showToast('Lô hàng: ${escapeHtml(b.batch_code)} — ${escapeHtml(b.item_name || '')} (${b.status === 'DISPOSED' ? 'Đã xuất hủy' : 'Đang theo dõi'})', 'info')">
                        <i class="fa-solid fa-circle-info"></i>
                   </button>`;

            return `
                <tr>
                    <td style="white-space: nowrap;"><strong style="font-family: var(--font-mono, monospace); color: #C62828;">${escapeHtml(b.batch_code || '-')}</strong></td>
                    <td><div style="font-weight: 600;">${escapeHtml(b.item_name || '-')}</div><small style="color: var(--color-text-subtle, #7A6E65); font-family: var(--font-mono, monospace);">${escapeHtml(b.item_code || '')}</small></td>
                    <td><span style="font-size: 12px; color: var(--color-text, #2C1810);">${escapeHtml(b.branch_name || '-')}</span></td>
                    <td style="font-size: 12px; white-space: nowrap; color: var(--color-text-subtle, #7A6E65);">${mfg}</td>
                    <td style="font-size: 12px; white-space: nowrap; font-weight: 600;">${exp}</td>
                    <td style="text-align: center; white-space: nowrap;"><span style="font-size: 12px; font-weight: 700; ${daysColor}">${daysText}</span></td>
                    <td style="text-align: right; white-space: nowrap; font-weight: 700; color: #1565C0;">${qtyVal.toLocaleString('vi-VN')} ${escapeHtml(b.base_unit || '')}</td>
                    <td style="text-align: right; white-space: nowrap; font-weight: 600;">${formatCurrency(importCost)}</td>
                    <td style="text-align: center; white-space: nowrap;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        ${actionBtn}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderBatchPagination(res) {
        const info = document.getElementById('batchPaginationInfo');
        const buttons = document.getElementById('batchPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} lô hàng` : 'Hiển thị 0 lô';
        buttons.innerHTML = renderCompactPaginationHtml(res.page, res.totalPages, 'setBatchPage');
    }

    function setBatchPage(p) {
        state.batchPage = p;
        loadInventoryBatchesTab();
    }

    function onBatchSearchInput(val) {
        state.batchPage = 1;
        loadInventoryBatchesTab();
    }

    function onBatchFilterChange() {
        state.batchPage = 1;
        loadInventoryBatchesTab();
    }

    function openDisposeBatchModal(batchId, batchCode, remainingQty, unit) {
        openPromoConfirmModal({
            title: `Xử lý / Xuất hủy lô hết hạn: ${batchCode}`,
            messageHtml: `
                <p style="margin:0 0 10px 0;">Lô <strong>${escapeHtml(batchCode)}</strong> đã hết hạn sử dụng và bị chặn xuất pha chế. Tồn thực tế hiện tại: <strong>${Number(remainingQty).toLocaleString('vi-VN')} ${escapeHtml(unit || '')}</strong>.</p>
                <div class="form-group" style="margin-bottom:8px;">
                    <label class="form-label" style="font-size:12.5px; font-weight:600;">Số lượng xuất hủy:</label>
                    <input type="number" class="form-control" id="disposeBatchQtyInput" min="0.01" max="${remainingQty}" step="any" value="${remainingQty}">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" style="font-size:12.5px; font-weight:600;">Lý do xử lý (*):</label>
                    <textarea class="form-control" id="disposeBatchReasonInput" rows="2" placeholder="VD: Hủy lô hết hạn sử dụng theo biên bản kiểm tra chất lượng..."></textarea>
                </div>
            `,
            confirmText: 'Xác nhận xuất hủy',
            cancelText: 'Hủy bỏ',
            onConfirm: async () => {
                const qty = Number(document.getElementById('disposeBatchQtyInput')?.value || 0);
                const reason = (document.getElementById('disposeBatchReasonInput')?.value || '').trim();
                try {
                    await ReveAdminAPI.disposeExpiredBatch({ batchId, qty, reason, ...getInventoryHeaderScope() });
                    showToast(`Đã xuất hủy ${qty} ${unit || ''} của lô ${batchCode} và ghi nhận giao dịch hao hụt.`, 'success');
                    await loadInventoryBatchesTab();
                } catch (err) {
                    showToast(err.message || 'Lỗi xử lý lô hết hạn', 'error');
                }
            }
        });
    }

    function resetBatchFilters() {
        const s = document.getElementById('searchBatchInput');
        const st = document.getElementById('filterBatchExpiryStatus');
        if (s) s.value = '';
        if (st) st.value = 'all';
        syncInventoryBranchFiltersToScope();
        state.batchPage = 1;
        loadInventoryBatchesTab();
    }

    // ========================================================
    // TAB 7: ĐỊNH LƯỢNG & CÔNG THỨC PHA CHẾ (BOM)
    // ========================================================
    async function loadInventoryBomTab() {
        try {
            const search = document.getElementById('searchBomInput')?.value || '';
            const targetType = document.getElementById('filterBomTargetType')?.value || 'all';
            const page = state.bomPage || 1;

            const res = await ReveAdminAPI.getRecipes({ search, targetType, page, pageSize: 10 });

            setElText('kpiBomTotalRecipes', String(res.totalBom ?? 0));
            setElText('kpiBomBeverages', String(res.drinkCount ?? 0));
            setElText('kpiBomToppings', String(res.toppingCount ?? 0));
            setElText('kpiBomAvgIngredients', String(res.avgIngredients ?? 0));

            setElText('bomFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} công thức định lượng`);

            renderBomTable(res.data);
            renderBomPagination(res);
        } catch (e) {
            console.error('Lỗi tải BOM:', e);
            showToast('Lỗi tải BOM định lượng: ' + e.message, 'error');
        }
    }

    function renderBomTable(recipes) {
        const tbody = document.getElementById('bomTableBody');
        if (!tbody) return;

        if (!recipes || recipes.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><p>Không tìm thấy công thức định lượng nào.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = recipes.map(r => {
            const isTopping = r.target_type === 'TOPPING';
            const slug = (r.category_slug || '').toLowerCase();
            const cname = (r.category_name || '').toLowerCase();
            const isBakery = !isTopping && (slug.includes('banh') || cname.includes('bánh'));

            let typeBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-mug-hot"></i> Đồ uống</span>';
            if (isTopping) {
                typeBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-cookie-bite"></i> Topping</span>';
            } else if (isBakery) {
                typeBadge = '<span class="badge-status badge-intransit"><i class="fa-solid fa-bread-slice"></i> Bánh &amp; Đóng gói</span>';
            }

            const sizeDisplay = r.size_label || (r.portion_note && r.portion_note !== 'Standard portion recipe' ? r.portion_note : 'Tiêu chuẩn');
            const firstIng = Array.isArray(r.ingredients) && r.ingredients.length > 0 ? r.ingredients[0] : null;
            const ingCount = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
            const ingHint = firstIng
                ? `${escapeHtml(firstIng.item_name)} (${firstIng.qty_per_portion} ${escapeHtml(firstIng.base_unit || '')})${ingCount > 1 ? ` +${ingCount - 1} vật tư khác` : ''}`
                : 'Chưa có thành phần';

            return `
                <tr>
                    <td>
                        <div style="font-weight: 700; color: var(--color-text, #2C1810);">${escapeHtml(r.target_name || 'Món thực đơn')}</div>
                        <small style="color: var(--color-text-subtle, #7A6E65);">${r.sku_code ? `<span style="font-family: var(--font-mono, monospace);">${escapeHtml(r.sku_code)}</span> · ` : ''}${ingHint}</small>
                    </td>
                    <td style="white-space: nowrap;"><span style="font-size: 12.5px; font-weight: 600;">${escapeHtml(sizeDisplay)}</span></td>
                    <td style="white-space: nowrap;">${typeBadge}</td>
                    <td style="text-align: center; white-space: nowrap;"><span class="tab-badge-pill">${ingCount} vật tư</span></td>
                    <td style="text-align: center; white-space: nowrap;"><span style="font-size: 12px; font-weight: 600; color: #512DA8;">v${r.version || 1}</span></td>
                    <td style="text-align: center; white-space: nowrap;"><span class="badge-status ${r.is_active === false ? 'badge-outofstock' : 'badge-completed'}">${r.is_active === false ? 'Ngừng áp dụng' : 'Đang áp dụng'}</span></td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết công thức định lượng" onclick="ReveAdminApp.openBomDetailModal(${r.recipe_id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderBomPagination(res) {
        const info = document.getElementById('bomPaginationInfo');
        const buttons = document.getElementById('bomPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} công thức` : 'Hiển thị 0 công thức';
        buttons.innerHTML = renderCompactPaginationHtml(res.page, res.totalPages, 'setBomPage');
    }

    function setBomPage(p) {
        state.bomPage = p;
        loadInventoryBomTab();
    }

    function onBomSearchInput(val) {
        state.bomPage = 1;
        loadInventoryBomTab();
    }

    function onBomFilterChange() {
        state.bomPage = 1;
        loadInventoryBomTab();
    }

    function resetBomFilters() {
        const s = document.getElementById('searchBomInput');
        const t = document.getElementById('filterBomTargetType');
        if (s) s.value = '';
        if (t) t.value = 'all';
        state.bomPage = 1;
        loadInventoryBomTab();
    }

    async function openBomDetailModal(recipeId) {
        try {
            const recipe = await ReveAdminAPI.getRecipeDetail(recipeId);
            setElText('bomDetailTargetName', `${recipe.target_name} (v${recipe.version || 1})`);
            setElText('bomDetailPortion', recipe.size_label || recipe.portion_note || 'Tiêu chuẩn');

            const tbody = document.getElementById('bomDetailItemsTableBody');
            if (tbody && Array.isArray(recipe.ingredients)) {
                tbody.innerHTML = recipe.ingredients.map(ing => {
                    const wf = Number(ing.waste_factor ?? 1);
                    const lossPct = wf >= 1 ? (wf - 1) * 100 : wf * 100;
                    const lossStr = lossPct.toFixed(1).replace('.', ',') + '%';
                    return `
                        <tr>
                            <td><strong style="font-family: var(--font-mono, monospace);">${escapeHtml(ing.item_code)}</strong></td>
                            <td><div style="font-weight: 600;">${escapeHtml(ing.item_name)}</div></td>
                            <td style="text-align: right; font-weight: 700; color: #512DA8;">${ing.qty_per_portion} ${escapeHtml(ing.base_unit)}</td>
                            <td style="text-align: center;">${lossStr}</td>
                            <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(ing.option_condition || 'Tiêu chuẩn')}</td>
                        </tr>
                    `;
                }).join('');
            }

            openModal('modalBomDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết định lượng: ' + e.message, 'error');
        }
    }

    // ========================================================
    // MODAL XEM CHI TIẾT HỒ SƠ NGUYÊN VẬT LIỆU (FE-05F)
    // ========================================================
    async function openItemDetailModal(sku) {
        try {
            const data = await ReveAdminAPI.getItemDetail(sku, getInventoryHeaderScope());
            const item = data.item;

            setElText('itemDetailName', item.item_name || sku);
            setElText('itemDetailCode', `Mã SKU: ${item.item_code || sku} · Phân loại: ${item.item_type === 'RAW_MATERIAL' ? 'Nguyên vật liệu' : 'Bao bì & Ly nắp'}`);
            setElText('itemDetailTotalChainStock', `${data.totalChainStock.toLocaleString('vi-VN')} ${item.base_unit || 'đơn vị'}`);
            setElText('itemDetailAvgCost', formatCurrency(data.avgCost));
            setElText('itemDetailSupplier', item.supplier_name || 'Nhà cung cấp đối tác');
            setElText('itemDetailUnits', item.base_unit || 'đơn vị');

            // Render bảng 1: Tồn kho các chi nhánh thuộc phạm vi (sửa lỗi HCM-03 bị gán Hà Nội)
            const branchTbody = document.getElementById('itemDetailBranchTableBody');
            if (branchTbody) {
                const marketMap = {
                    1: 'TP. Hồ Chí Minh',
                    2: 'TP. Hồ Chí Minh',
                    3: 'TP. Hồ Chí Minh',
                    4: 'Hà Nội',
                    5: 'Đà Nẵng',
                    6: 'Hà Nội'
                };

                branchTbody.innerHTML = (data.branches || []).map(b => {
                    const onHand = Number(b.on_hand_qty !== undefined ? b.on_hand_qty : b.stockQuantity || 0);
                    const reserved = Number(b.reserved_qty || 0);
                    const avail = Number(b.available_qty !== undefined ? b.available_qty : onHand);
                    const min = b.min_stock_threshold !== undefined && b.min_stock_threshold !== null ? Number(b.min_stock_threshold) : null;
                    const isOut = avail <= 0;
                    const isLow = !isOut && min !== null && avail <= min;

                    let statusBadge = '<span class="badge-status badge-completed">An toàn</span>';
                    if (min === null && !isOut) statusBadge = '<span class="badge-status badge-secondary">Chưa thiết lập</span>';
                    else if (isOut) statusBadge = '<span class="badge-status badge-outofstock">Hết hàng</span>';
                    else if (isLow) statusBadge = '<span class="badge-status badge-lowstock">Sắp hết</span>';

                    return `
                        <tr>
                            <td><strong>${escapeHtml(b.branch_name)}</strong></td>
                            <td><span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(b.market_name || marketMap[b.branch_id] || 'Thị trường')}</span></td>
                            <td style="text-align: right; font-weight: 600;">${onHand.toLocaleString('vi-VN')} ${escapeHtml(item.base_unit || '')}</td>
                            <td style="text-align: right; color: var(--color-text-subtle, #7A6E65);">${reserved.toLocaleString('vi-VN')}</td>
                            <td style="text-align: right; font-weight: 700; ${isOut ? 'color: #C62828;' : (isLow ? 'color: #E65100;' : 'color: #2E7D32;')}">${avail.toLocaleString('vi-VN')} ${escapeHtml(item.base_unit || '')}</td>
                            <td style="text-align: right; color: var(--color-text-subtle, #7A6E65);">${min !== null ? min.toLocaleString('vi-VN') : 'Chưa thiết lập'}</td>
                            <td style="text-align: center;">${statusBadge}</td>
                        </tr>
                    `;
                }).join('');
            }

            // Render bảng 2: Các công thức BOM sử dụng nguyên liệu này (phân loại đúng SKU/Topping, hiện mã SKU + quy cách)
            const bomTbody = document.getElementById('itemDetailBomTableBody');
            if (bomTbody) {
                if (data.recipes && data.recipes.length > 0) {
                    bomTbody.innerHTML = data.recipes.map(r => {
                        const isTop = r.target_type === 'TOPPING';
                        const isBak = !isTop && ((r.category_slug || '').includes('banh') || (r.category_name || '').toLowerCase().includes('bánh'));
                        const catLabel = isTop ? 'Topping' : (isBak ? 'Bánh & Đóng gói' : 'Đồ uống');
                        const variantLabel = [r.sku_code, r.size_label].filter(Boolean).join(' · ');
                        const lossStr = Number(r.loss_percent ?? 0).toFixed(1).replace('.', ',') + '%';
                        return `
                            <tr>
                                <td>
                                    <strong>${escapeHtml(r.target_name)}</strong>
                                    ${variantLabel ? `<div style="font-size:11px; color:#7A6E65; font-family:var(--font-mono, monospace);">${escapeHtml(variantLabel)}</div>` : ''}
                                </td>
                                <td><span class="tab-badge-pill">${catLabel}</span></td>
                                <td style="text-align: right; font-weight: 700; color: #512DA8;">${r.qty_per_portion} ${escapeHtml(r.base_unit || '')}</td>
                                <td style="text-align: center;">${lossStr}</td>
                                <td style="text-align: right; font-weight: 600; color: var(--color-primary, #8C292E);">${formatCurrency(r.cost_share)}</td>
                            </tr>
                        `;
                    }).join('');
                } else {
                    bomTbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--color-text-subtle, #7A6E65); padding: 12px;">Chưa có món nào đăng ký định lượng từ nguyên liệu này.</td></tr>';
                }
            }

            openModal('modalItemDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết nguyên vật liệu: ' + e.message, 'error');
        }
    }

    // ========================================================
    // MODAL ĐIỀU CHỈNH NHẬP / XUẤT KHO NHANH
    // ========================================================
    async function openStockAdjustModal(presetSku = null, presetBranchId = null, presetType = 'STOCK_IN') {
        try {
            const invLoaded = await ReveAdminAPI.ensureInventoryLoaded();
            const scope = getInventoryHeaderScope();
            const bInv = Array.isArray(invLoaded?.branchInventory) && invLoaded.branchInventory.length > 0
                ? invLoaded.branchInventory
                : JSON.parse(localStorage.getItem('reve_branch_inventory') || '[]');
            const branchSelect = document.getElementById('stockAdjustBranch');
            const selectEl = document.getElementById('stockAdjustSku');
            const typeSelect = document.getElementById('stockAdjustType');

            if (branchSelect && typeof ReveAdminAPI.getOfficialInventoryBranches === 'function') {
                const allowed = ReveAdminAPI.getOfficialInventoryBranches(scope);
                branchSelect.innerHTML = allowed.map(b => `<option value="${b.id}">${escapeHtml(b.fullName)}</option>`).join('');
                if (presetBranchId && allowed.some(b => Number(b.id) === Number(presetBranchId))) {
                    branchSelect.value = String(presetBranchId);
                } else if (allowed.length > 0) {
                    branchSelect.value = String(allowed[0].id);
                }
            }

            if (selectEl) {
                const targetBranchId = Number(branchSelect?.value || presetBranchId || 1);
                const itemsForBranch = bInv.filter(i => Number(i.branch_id) === targetBranchId);
                const items = itemsForBranch.length > 0 ? itemsForBranch : bInv.slice(0, 23);

                selectEl.innerHTML = items.map(i => {
                    const sku = i.item_code || i.sku;
                    const name = i.item_name || i.name;
                    const qty = i.available_qty !== undefined ? i.available_qty : i.stockQuantity || 0;
                    const unit = i.base_unit || i.unit || 'đơn vị';
                    return `<option value="${sku}" ${presetSku === sku ? 'selected' : ''}>${sku} - ${name} (Hiện có: ${qty} ${unit})</option>`;
                }).join('');
            }

            const savedBranchVal = branchSelect?.value;
            document.getElementById('formStockAdjust')?.reset();
            if (branchSelect && savedBranchVal) branchSelect.value = savedBranchVal;
            if (presetSku && selectEl) selectEl.value = presetSku;
            if (typeSelect) typeSelect.value = presetType || 'STOCK_IN';
            openModal('modalStockAdjust');
        } catch (e) {
            showToast('Lỗi mở phiếu kho: ' + e.message, 'error');
        }
    }

    function quickAdjustStock(sku, branchId) {
        openStockAdjustModal(sku, branchId);
    }

    async function handleStockAdjustment(e) {
        e.preventDefault();
        try {
            const branchId = document.getElementById('stockAdjustBranch')?.value || 1;
            const sku = document.getElementById('stockAdjustSku')?.value;
            const type = document.getElementById('stockAdjustType')?.value;
            const delta = Number(document.getElementById('stockAdjustDelta')?.value);
            const reason = document.getElementById('stockAdjustReason')?.value;

            const res = await ReveAdminAPI.adjustStock({ sku, delta, type, reason, branchId });
            showToast(`Giao dịch thành công! Tồn kho mới của ${res.updatedItem.name}: ${res.updatedItem.stockQuantity} ${res.updatedItem.unit}`, 'success');
            closeModal('modalStockAdjust');
            await loadInventoryStockTab();
            await updateInventoryBadges();
        } catch (err) {
            showToast('Lỗi lưu giao dịch kho: ' + err.message, 'error');
        }
    }

    // Xuất Excel Kho Hàng
    async function exportInventoryExcel() {
        try {
            const activeTab = state.inventoryActiveTab || 'stock';
            const scope = getInventoryHeaderScope();
            const filterInfo = { ...scope };
            if (activeTab === 'stock') {
                filterInfo.branchId = document.getElementById('filterStockBranch')?.value || 'all';
                filterInfo.type = document.getElementById('filterInventoryType')?.value || 'all';
                filterInfo.status = document.getElementById('filterInventoryStatus')?.value || 'all';
                filterInfo.search = document.getElementById('searchInventoryInput')?.value || '';
            } else if (activeTab === 'receipts') {
                filterInfo.branchId = document.getElementById('filterPoBranch')?.value || 'all';
                filterInfo.supplierId = document.getElementById('filterPoSupplier')?.value || 'all';
                filterInfo.status = document.getElementById('filterPoStatus')?.value || 'all';
                filterInfo.search = document.getElementById('searchPoInput')?.value || '';
            } else if (activeTab === 'issues') {
                filterInfo.branchId = document.getElementById('filterIssuesBranch')?.value || 'all';
                filterInfo.reason = document.getElementById('filterIssuesReason')?.value || 'all';
                filterInfo.search = document.getElementById('searchIssuesInput')?.value || '';
            } else if (activeTab === 'transfers') {
                filterInfo.status = document.getElementById('filterTransferStatus')?.value || 'all';
                filterInfo.search = document.getElementById('searchTransferInput')?.value || '';
            } else if (activeTab === 'batches') {
                filterInfo.branchId = document.getElementById('filterBatchBranch')?.value || 'all';
                filterInfo.expiryStatus = document.getElementById('filterBatchExpiryStatus')?.value || 'all';
                filterInfo.search = document.getElementById('searchBatchInput')?.value || '';
            } else if (activeTab === 'bom') {
                filterInfo.targetType = document.getElementById('filterBomTargetType')?.value || 'all';
                filterInfo.search = document.getElementById('searchBomInput')?.value || '';
            }
            showToast('Đang khởi tạo file Excel dữ liệu kho...', 'info');
            const res = await ReveAdminAPI.exportInventoryExcel(activeTab, filterInfo);
            showToast(`Xuất file Excel kho thành công: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('Lỗi xuất Excel kho:', err);
            showToast('Lỗi xuất Excel: ' + err.message, 'error');
        }
    }

    
    // ========================================================
    // 6M. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC (FE-05M)
    // ========================================================
    function _canSupAccess(action) {
        if (!window.ReveAdminAccess || !state.accessCtx) return true;
        if (action === 'create') return ReveAdminAccess.can(state.accessCtx, 'SUPPLIERS', 'create') || ReveAdminAccess.can(state.accessCtx, 'SUPPLIERS', 'edit');
        if (action === 'export') return ReveAdminAccess.can(state.accessCtx, 'SUPPLIERS', 'export') || ReveAdminAccess.can(state.accessCtx, 'SUPPLIERS', 'view');
        return ReveAdminAccess.can(state.accessCtx, 'SUPPLIERS', action);
    }

    function _formatSupDateVi(raw) {
        if (!raw) return '';
        const d = new Date(String(raw).includes('T') ? raw : String(raw).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(raw);
        const pad2 = n => String(n).padStart(2, '0');
        return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
    }

    function getSupplierPeriodFilters() {
        const periodMode = document.getElementById('supKpiPeriodSelect')?.value || state.supplierPeriodMode || 'month';
        return {
            periodMode,
            month: document.getElementById('supPeriodMonthSelect')?.value || state.supplierPeriodMonth || '',
            quarter: document.getElementById('supPeriodQuarterSelect')?.value || '',
            year: document.getElementById('supPeriodYearSelect')?.value || '',
            fromDate: document.getElementById('supPeriodFromDate')?.value || '',
            toDate: document.getElementById('supPeriodToDate')?.value || ''
        };
    }

    function onSupplierPeriodChange(val) {
        state.supplierPeriodMode = val;
        const mSel = document.getElementById('supPeriodMonthSelect');
        const qSel = document.getElementById('supPeriodQuarterSelect');
        const ySel = document.getElementById('supPeriodYearSelect');
        const cWrap = document.getElementById('supPeriodCustomRange');
        if (mSel) mSel.style.display = val === 'month' ? 'inline-block' : 'none';
        if (qSel) qSel.style.display = val === 'quarter' ? 'inline-block' : 'none';
        if (ySel) ySel.style.display = val === 'year' ? 'inline-block' : 'none';
        if (cWrap) cWrap.style.display = val === 'custom' ? 'inline-flex' : 'none';
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function onSupplierSubPeriodChange() {
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function syncSuppliersStickyLayout() {
        const view = document.getElementById('view-suppliers');
        const toolbar = document.getElementById('suppliersStickyToolbar');
        const wrapper = document.getElementById('suppliersTableWrapper');
        const tbl = document.getElementById('suppliersTable');
        if (view && toolbar) {
            const h = toolbar.getBoundingClientRect().height;
            if (h > 0) view.style.setProperty('--sup-toolbar-height', `${Math.ceil(h)}px`);
        }
        if (wrapper && tbl) {
            const overflowing = tbl.scrollWidth > (wrapper.clientWidth + 2);
            wrapper.classList.toggle('sup-table-overflowing', overflowing);
        }
    }

    if (typeof window !== 'undefined' && !window._supResizeListenerBound) {
        window._supResizeListenerBound = true;
        window.addEventListener('resize', () => {
            if (document.getElementById('view-suppliers')?.classList.contains('active')) {
                syncSuppliersStickyLayout();
            }
        });
    }

    async function loadSuppliersView() {
        try {
            const search = document.getElementById('searchSupplierInput')?.value || '';
            const category = document.getElementById('filterSupplierCategory')?.value || 'all';
            const status = document.getElementById('filterSupplierStatus')?.value || 'all';
            const page = state.supplierPage || 1;
            const pageSize = state.supplierPageSize || 10;
            const periodFilters = getSupplierPeriodFilters();

            const btnAdd = document.getElementById('btnAddSupplier');
            const btnExport = document.getElementById('btnExportSuppliersExcel');
            if (btnAdd) btnAdd.style.display = _canSupAccess('create') ? 'inline-flex' : 'none';
            if (btnExport) btnExport.style.display = _canSupAccess('export') ? 'inline-flex' : 'none';

            const res = await ReveAdminAPI.getSuppliers({
                search,
                category,
                status,
                page,
                pageSize,
                ...periodFilters
            });

            if (!state._supPeriodInitialized && res.latestDataMonth) {
                state._supPeriodInitialized = true;
                const mSel = document.getElementById('supPeriodMonthSelect');
                if (mSel && Array.from(mSel.options).some(o => o.value === res.latestDataMonth)) {
                    mSel.value = res.latestDataMonth;
                }
            }

            setElText('supDataCutoffLabel', res.dataCutoffDate || 'Chưa có dữ liệu');
            setElText('kpiSupTotalCount', String(res.totalSuppliers ?? 0));
            setElText('kpiSupActiveCount', String(res.activeSuppliers ?? 0));
            setElText('kpiSupActivePeriodCount', String(res.activePeriodSuppliers ?? 0));
            setElText('kpiSupTotalSpend', res.canReadFinance === false ? 'Ẩn theo quyền' : formatCurrency(res.totalSpend ?? 0));
            setElText('kpiSupSpendSub', res.receivedPoCount > 0 ? `${res.receivedPoCount} phiếu nhập đã nhận` : 'Chưa phát sinh giao dịch trong kỳ');

            setElText('supFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} nhà cung cấp`);

            renderSuppliersTable(res.data);
            renderSuppliersPagination(res);
            requestAnimationFrame(syncSuppliersStickyLayout);
        } catch (e) {
            console.error('Lỗi tải danh sách nhà cung cấp:', e);
            showToast('Lỗi tải danh sách nhà cung cấp: ' + e.message, 'error');
        }
    }

    function renderSuppliersTable(suppliers) {
        const tbody = document.getElementById('suppliersTableBody');
        if (!tbody) return;

        if (!suppliers || suppliers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><i class="fa-solid fa-truck-field empty-icon"></i><p>Không tìm thấy nhà cung cấp nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        const canEdit = _canSupAccess('edit');
        const canDelete = _canSupAccess('delete');

        tbody.innerHTML = suppliers.map(s => {
            const isActive = s.is_active !== false;
            const statusBadge = isActive
                ? '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đang hợp tác</span>'
                : '<span class="badge-status badge-lowstock"><i class="fa-solid fa-pause"></i> Ngừng hợp tác</span>';

            const lastPoHtml = s.last_po_date
                ? `<div>
                        <strong style="font-size: 12.5px; color: var(--color-text, #2C1810);">${escapeHtml(s.last_po_date)}</strong>
                        <div style="font-size: 11px; color: #1565C0; font-family: monospace;">${escapeHtml(s.last_po_code || '')}</div>
                   </div>`
                : '<span style="color: #9E9E9E; font-size: 12px; font-style: italic;">Chưa phát sinh</span>';

            const toggleTitle = isActive ? 'Ngừng hợp tác' : 'Khôi phục hợp tác';
            const toggleIcon = isActive ? 'fa-pause' : 'fa-play';
            const toggleColor = isActive ? '#F57C00' : '#2E7D32';

            return `
                <tr>
                    <td>
                        <div style="font-weight: 700; color: var(--color-text, #2C1810); font-size: 13.5px;">${escapeHtml(s.name)}</div>
                        <small style="color: #1565C0; font-family: monospace; font-weight: 600; display: block; margin-top: 1px;">
                            ${escapeHtml(s.code)}
                        </small>
                    </td>
                    <td><span class="tab-badge-pill" style="font-size: 11.5px;">${escapeHtml(s.category)}</span></td>
                    <td>
                        <div style="font-weight: 600; color: var(--color-text, #2C1810);">${escapeHtml(s.contact_name || '-')}</div>
                    </td>
                    <td style="white-space: nowrap;">
                        <strong style="color: #1565C0; font-size: 12.5px; font-family: var(--font-mono, monospace);">${escapeHtml(s.phone || '-')}</strong>
                    </td>
                    <td>${lastPoHtml}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: center; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem chi tiết" onclick="ReveAdminApp.openSupplierDetailModal(${s.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        ${canEdit ? `<button type="button" class="btn-icon" title="Chỉnh sửa hồ sơ" onclick="ReveAdminApp.openSupplierModal(${s.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="${toggleTitle}" style="color: ${toggleColor};" onclick="ReveAdminApp.toggleSupplierStatus(${s.id})">
                            <i class="fa-solid ${toggleIcon}"></i>
                        </button>` : ''}
                        ${canDelete ? `<button type="button" class="btn-icon" title="Xóa nhà cung cấp" style="color: #C62828;" onclick="ReveAdminApp.deleteSupplier(${s.id})">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderSuppliersPagination(res) {
        const info = document.getElementById('suppliersPaginationInfo');
        const buttons = document.getElementById('suppliersPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} đối tác` : 'Hiển thị 0 đối tác';

        if (res.totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }

        let html = '';
        for (let i = 1; i <= res.totalPages; i++) {
            const active = i === res.page ? 'btn-primary' : 'btn-secondary';
            html += `<button type="button" class="${active}" style="padding: 4px 10px; font-size: 12px;" onclick="ReveAdminApp.setSuppliersPage(${i})">${i}</button>`;
        }
        buttons.innerHTML = html;
    }

    function setSuppliersPage(p) {
        state.supplierPage = p;
        loadSuppliersView();
    }

    function onSupplierPageSizeChange(val) {
        state.supplierPageSize = Number(val) || 10;
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function onSupplierSearchInput(val) {
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function onSupplierFilterChange() {
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function resetSupplierFilters() {
        const s = document.getElementById('searchSupplierInput');
        const c = document.getElementById('filterSupplierCategory');
        const st = document.getElementById('filterSupplierStatus');
        if (s) s.value = '';
        if (c) c.value = 'all';
        if (st) st.value = 'all';
        state.supplierPage = 1;
        loadSuppliersView();
    }

    async function toggleSupplierStatus(supplierId) {
        try {
            if (!_canSupAccess('edit')) {
                showToast('Tài khoản không có quyền cập nhật trạng thái nhà cung cấp.', 'error');
                return;
            }
            const suppliers = await ReveAdminAPI.ensureSuppliersLoaded();
            const target = suppliers.find(s => Number(s.id) === Number(supplierId));
            if (!target) return;

            const isAct = target.is_active !== false;
            const title = isAct ? 'Ngừng hợp tác với nhà cung cấp' : 'Khôi phục hợp tác với nhà cung cấp';
            const confirmText = isAct ? 'Tạm ngừng hợp tác' : 'Khôi phục hợp tác';
            const msgHtml = isAct
                ? `<p style="margin: 0 0 10px 0;">Bạn có chắc chắn muốn ngừng hợp tác với <strong>${escapeHtml(target.name)}</strong>?</p>
                   <p style="margin: 0 0 10px 0; font-size: 12px; color: #7A6E65;">Nhà cung cấp sẽ không thể chọn khi lập phiếu nhập hàng mới. Toàn bộ lịch sử phiếu nhập cũ vẫn được bảo toàn.</p>
                   <label class="form-label" for="supToggleReasonInput" style="font-size: 12px;">Lý do ngừng hợp tác (*):</label>
                   <textarea id="supToggleReasonInput" class="form-textarea" rows="2" placeholder="Nhập lý do (vd: Hết hạn hợp đồng, thay đổi nguồn cung...)"></textarea>`
                : `<p style="margin: 0 0 10px 0;">Xác nhận khôi phục trạng thái hợp tác bình thường cho <strong>${escapeHtml(target.name)}</strong>?</p>
                   <label class="form-label" for="supToggleReasonInput" style="font-size: 12px;">Ghi chú khôi phục (tùy chọn):</label>
                   <textarea id="supToggleReasonInput" class="form-textarea" rows="2" placeholder="Ghi chú lý do khôi phục..."></textarea>`;

            openPromoConfirmModal({
                title,
                messageHtml: msgHtml,
                confirmText,
                cancelText: 'Hủy',
                onConfirm: async () => {
                    const reason = document.getElementById('supToggleReasonInput')?.value?.trim() || '';
                    if (isAct && !reason) {
                        showToast('Vui lòng nhập lý do khi ngừng hợp tác với nhà cung cấp.', 'error');
                        return;
                    }
                    const updated = await ReveAdminAPI.toggleSupplierStatus(supplierId, { reason });
                    showToast(`Đã ${isAct ? 'ngừng hợp tác' : 'khôi phục hợp tác'} với "${updated.name}" thành công.`, 'success');
                    await loadSuppliersView();
                }
            });
        } catch (e) {
            showToast('Lỗi cập nhật trạng thái: ' + e.message, 'error');
        }
    }

    async function deleteSupplier(supplierId) {
        try {
            if (!_canSupAccess('delete')) {
                showToast('Tài khoản không có quyền xóa nhà cung cấp.', 'error');
                return;
            }
            const detail = await ReveAdminAPI.getSupplierDetail(supplierId);
            const target = detail.supplier;

            if (detail.hasTransactions) {
                openPromoConfirmModal({
                    title: 'Không thể xóa nhà cung cấp',
                    messageHtml: '<p style="margin: 0;">Nhà cung cấp này đã phát sinh giao dịch nhập hàng. Để bảo toàn lịch sử giao dịch, hệ thống không cho phép xóa hồ sơ. Bạn có thể chuyển sang trạng thái <strong>Ngừng hợp tác</strong>.</p>',
                    confirmText: '',
                    cancelText: 'Đã hiểu',
                    onConfirm: null
                });
                return;
            }

            openPromoConfirmModal({
                title: 'Xác nhận xóa nhà cung cấp',
                messageHtml: `<p style="margin: 0;">Bạn có chắc chắn muốn xóa hồ sơ nhà cung cấp <strong>${escapeHtml(target.name)}</strong> (${escapeHtml(target.code)})? Thao tác này không thể hoàn tác.</p>`,
                confirmText: 'Xác nhận xóa',
                cancelText: 'Hủy',
                onConfirm: async () => {
                    await ReveAdminAPI.deleteSupplier(supplierId);
                    showToast(`Đã xóa nhà cung cấp "${target.name}" thành công.`, 'success');
                    await loadSuppliersView();
                }
            });
        } catch (e) {
            openPromoConfirmModal({
                title: 'Không thể xóa nhà cung cấp',
                messageHtml: `<p style="margin: 0;">${escapeHtml(e.message)}</p>`,
                confirmText: '',
                cancelText: 'Đóng',
                onConfirm: null
            });
        }
    }

    function onSupplierProvinceChange(marketVal) {
        const wardSel = document.getElementById('supFormWard');
        if (!wardSel) return;
        if (!marketVal || marketVal === 'OTHER') {
            wardSel.innerHTML = marketVal === 'OTHER'
                ? '<option value="">— Nhập địa chỉ đầy đủ ở ô bên dưới —</option>'
                : '<option value="">— Chọn Tỉnh / Thành phố trước —</option>';
            wardSel.disabled = true;
            return;
        }
        wardSel.disabled = false;
        const adminData = ReveAdminAPI.getAdministrativeData ? ReveAdminAPI.getAdministrativeData() : null;
        const mData = adminData ? adminData[marketVal] : null;
        const wards = mData ? mData.wards : [];
        let html = '<option value="">— Chọn Phường / Xã —</option>';
        wards.forEach(w => {
            html += `<option value="${escapeHtml(w.name)}">${escapeHtml(w.name)}</option>`;
        });
        wardSel.innerHTML = html;
    }

    async function openSupplierModal(supplierId = null) {
        try {
            const action = supplierId ? 'edit' : 'create';
            if (!_canSupAccess(action)) {
                showToast('Tài khoản không có quyền thực hiện thao tác này.', 'error');
                return;
            }

            document.getElementById('formSupplier')?.reset();
            const modalTitle = document.getElementById('supFormModalTitle');
            const codeInput = document.getElementById('supFormCode');
            const codeHint = document.getElementById('supFormCodeHint');
            const addrPicker = document.getElementById('supFormAddressPickerWrap');
            const creditGroup = document.getElementById('supFormCreditLimitGroup');

            if (supplierId) {
                if (modalTitle) modalTitle.textContent = 'Chỉnh sửa hồ sơ nhà cung cấp';
                const detail = await ReveAdminAPI.getSupplierDetail(supplierId);
                const supplier = detail.supplier;

                setInputValue('supFormId', supplier.id);
                setInputValue('supFormCode', supplier.code);
                if (codeInput) codeInput.readOnly = Boolean(detail.hasTransactions);
                if (codeHint) codeHint.style.display = detail.hasTransactions ? 'block' : 'none';

                setInputValue('supFormName', supplier.name);
                setInputValue('supFormTaxId', supplier.tax_id || '');
                setInputValue('supFormCategory', supplier.category || '');
                setInputValue('supFormContactName', supplier.contact_name || '');
                setInputValue('supFormPhone', supplier.phone || '');
                setInputValue('supFormEmail', supplier.email || '');
                setInputValue('supFormAddress', supplier.address || '');
                setInputValue('supFormPaymentTerms', supplier.payment_terms || '');
                setInputValue('supFormCreditLimit', supplier.credit_limit != null ? String(supplier.credit_limit) : '');
                setInputValue('supFormCerts', supplier.certs || '');
                setInputValue('supFormActive', String(supplier.is_active !== false));
                setInputValue('supFormNote', supplier.note || '');

                if (addrPicker) addrPicker.style.display = 'none';
                if (creditGroup) creditGroup.style.display = detail.canReadFinance === false ? 'none' : 'block';
            } else {
                if (modalTitle) modalTitle.textContent = 'Thêm nhà cung cấp';
                setInputValue('supFormId', '');
                setInputValue('supFormCode', '');
                if (codeInput) codeInput.readOnly = false;
                if (codeHint) codeHint.style.display = 'none';
                setInputValue('supFormCategory', '');
                setInputValue('supFormPaymentTerms', '');
                setInputValue('supFormCreditLimit', '');
                setInputValue('supFormActive', 'true');
                if (addrPicker) {
                    addrPicker.style.display = 'grid';
                    const provSel = document.getElementById('supFormProvince');
                    if (provSel) provSel.value = '';
                    onSupplierProvinceChange('');
                }
                if (creditGroup) creditGroup.style.display = 'block';
            }

            openModal('modalSupplierForm');
        } catch (e) {
            showToast('Lỗi mở form nhà cung cấp: ' + e.message, 'error');
        }
    }

    let isSavingSupplier = false;
    async function saveSupplier() {
        if (isSavingSupplier) return;
        const btnSave = document.getElementById('btnSaveSupplier');
        try {
            const id = document.getElementById('supFormId')?.value;
            const code = document.getElementById('supFormCode')?.value?.trim();
            const name = document.getElementById('supFormName')?.value?.trim();
            const taxId = document.getElementById('supFormTaxId')?.value?.trim();
            const category = document.getElementById('supFormCategory')?.value;
            const contactName = document.getElementById('supFormContactName')?.value?.trim();
            const phone = document.getElementById('supFormPhone')?.value?.trim();
            const email = document.getElementById('supFormEmail')?.value?.trim();
            const rawAddress = document.getElementById('supFormAddress')?.value?.trim();
            const paymentTerms = document.getElementById('supFormPaymentTerms')?.value || '';
            const rawCredit = document.getElementById('supFormCreditLimit')?.value;
            const creditLimit = (rawCredit !== undefined && String(rawCredit).trim() !== '') ? Number(rawCredit) : null;
            const certs = document.getElementById('supFormCerts')?.value?.trim();
            const isActive = document.getElementById('supFormActive')?.value === 'true';
            const note = document.getElementById('supFormNote')?.value?.trim();

            // Ghép địa chỉ chuẩn nếu đang thêm mới với bộ chọn Tỉnh/Phường
            let address = rawAddress;
            if (!id) {
                const provSel = document.getElementById('supFormProvince');
                const wardSel = document.getElementById('supFormWard');
                const provVal = provSel?.value || '';
                const wardVal = wardSel?.value || '';
                if (provVal && provVal !== 'OTHER' && rawAddress) {
                    const provLabel = provSel.selectedOptions[0]?.textContent?.trim() || '';
                    const parts = [rawAddress];
                    if (wardVal && !rawAddress.toLowerCase().includes(wardVal.toLowerCase())) parts.push(wardVal);
                    if (provLabel && !rawAddress.toLowerCase().includes(provLabel.toLowerCase())) parts.push(provLabel);
                    address = parts.join(', ');
                }
            }

            if (!code || !name || !category || !contactName || !phone || !email || !address) {
                showToast('Vui lòng điền đầy đủ các thông tin bắt buộc (*)', 'error');
                return;
            }
            if (creditLimit !== null && (!Number.isFinite(creditLimit) || creditLimit < 0)) {
                showToast('Hạn mức công nợ không được âm.', 'error');
                return;
            }

            isSavingSupplier = true;
            if (btnSave) btnSave.disabled = true;

            const saved = await ReveAdminAPI.saveSupplier({
                id: id ? Number(id) : null,
                code,
                name,
                taxId,
                category,
                contactName,
                phone,
                email,
                address,
                paymentTerms,
                creditLimit,
                certs,
                isActive,
                note
            });

            showToast(`Lưu hồ sơ đối tác "${saved.name}" thành công!`, 'success');
            closeModal('modalSupplierForm');
            await loadSuppliersView();
        } catch (e) {
            showToast('Lỗi lưu nhà cung cấp: ' + e.message, 'error');
        } finally {
            isSavingSupplier = false;
            if (btnSave) btnSave.disabled = false;
        }
    }

    // ========================================================
    // 4-TAB DETAIL MODAL CHO NHÀ CUNG CẤP (FE-05M.1)
    // ========================================================
    let currentDetailSupplierId = null;
    let currentDetailPosAll = [];

    function switchSupplierDetailTab(tabKey) {
        ['profile', 'items', 'orders', 'performance'].forEach(k => {
            const btn = document.getElementById(`supTabBtn-${k}`);
            const pane = document.getElementById(`supDetailPane-${k}`);
            if (btn) btn.classList.toggle('active', k === tabKey);
            if (pane) pane.style.display = k === tabKey ? 'block' : 'none';
        });
    }

    async function openSupplierDetailModal(supplierId) {
        try {
            currentDetailSupplierId = supplierId;
            state.supDetailPoPage = 1;
            const poPeriodEl = document.getElementById('supDetailPoPeriodFilter');
            if (poPeriodEl) poPeriodEl.value = 'ALL';

            const data = await ReveAdminAPI.getSupplierDetail(supplierId, 'ALL');
            const s = data.supplier;
            const canFinance = data.canReadFinance !== false;
            const isActive = s.is_active !== false;

            setElText('supDetailName', s.name);
            setElText('supDetailSubTitle', `Mã NCC: ${s.code} · ${s.category}`);

            const badge = document.getElementById('supDetailStatusBadge');
            if (badge) {
                badge.className = isActive ? 'badge-status badge-completed' : 'badge-status badge-lowstock';
                badge.textContent = isActive ? 'Đang hợp tác' : 'Ngừng hợp tác';
            }

            // TAB 1: HỒ SƠ
            setElText('supDetailCode', s.code);
            setElText('supDetailFullName', s.name);
            setElText('supDetailTaxId', s.tax_id || 'Chưa cập nhật');
            setElText('supDetailAddress', s.address || 'Chưa cập nhật');
            setElText('supDetailCerts', s.certs || 'Chưa khai báo');

            const contractRow = document.getElementById('supDetailContractDateRow');
            if (s.contract_date) {
                if (contractRow) contractRow.style.display = 'block';
                setElText('supDetailContractDate', _formatSupDateVi(s.contract_date));
            } else {
                if (contractRow) contractRow.style.display = 'none';
            }

            setElText('supDetailContactName', s.contact_name || '-');
            setElText('supDetailPhone', s.phone || '-');
            setElText('supDetailEmail', s.email || '-');
            setElText('supDetailCategoryBadge', s.category || '-');
            setElText('supDetailPaymentTerms', s.payment_terms || 'Chưa thiết lập');

            const creditRow = document.getElementById('supDetailCreditLimitRow');
            if (creditRow) {
                creditRow.style.display = 'block';
                const limitText = !canFinance
                    ? 'Ẩn theo quyền'
                    : (s.credit_limit != null ? formatCurrency(Number(s.credit_limit)) : 'Chưa thiết lập');
                setElText('supDetailCreditLimit', limitText);
            }

            setElText('supDetailActiveStatus', isActive ? 'Đang hợp tác' : 'Ngừng hợp tác');
            setElText('supDetailNote', s.note || 'Chưa có ghi chú đối tác.');

            // TAB 2: HÀNG HÓA & GIÁ NHẬP
            const items = data.items || [];
            setElText('supDetailItemCountBadge', `${items.length} mặt hàng`);

            const itemsTbody = document.getElementById('supDetailItemsTableBody');
            if (itemsTbody) {
                if (items.length > 0) {
                    itemsTbody.innerHTML = items.map(item => {
                        const conv = Number(item.conversion_factor) || 1;
                        const priceHistoryStr = (canFinance && item.price_history && item.price_history.length > 0)
                            ? item.price_history.map(ph => `${_formatSupDateVi(ph.effective_date)}: ${formatCurrency(ph.unit_price)} (${ph.note})`).join(' | ')
                            : 'Chưa có điều chỉnh giá';

                        const listPriceCell = canFinance
                            ? `${formatCurrency(item.current_price || item.contract_price)}<div style="font-size: 11px; color: #7A6E65;">~${formatCurrency(Math.round(item.equivalent_price_per_base || 0))}/${escapeHtml(item.base_unit || '')}</div>`
                            : '<span style="color:#7A6E65;font-size:11.5px;">Ẩn theo quyền</span>';

                        const lastPriceCell = canFinance
                            ? `${formatCurrency(item.last_purchase_price || 0)}/${escapeHtml(item.base_unit || '')}`
                            : '<span style="color:#7A6E65;font-size:11.5px;">Ẩn theo quyền</span>';

                        const avgPriceCell = canFinance
                            ? `${formatCurrency(item.weighted_avg_price || 0)}/${escapeHtml(item.base_unit || '')}`
                            : '<span style="color:#7A6E65;font-size:11.5px;">Ẩn theo quyền</span>';

                        return `
                            <tr>
                                <td><strong style="font-family: monospace; color: #1565C0;">${escapeHtml(item.material_code || item.sku || '-')}</strong></td>
                                <td><strong style="color: #2C1810;">${escapeHtml(item.material_name || item.name)}</strong></td>
                                <td style="font-size: 12px; color: #616161;">${escapeHtml(item.packaging_spec || '-')}</td>
                                <td style="text-align: center; font-weight: 600;">${escapeHtml(item.purchase_unit || item.unit || '-')}</td>
                                <td style="text-align: center; color: #512DA8; font-weight: 600;">1 = ${conv} ${escapeHtml(item.base_unit || '')}</td>
                                <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); font-size: 12.5px;">${listPriceCell}</td>
                                <td style="text-align: center; font-size: 12px; color: #616161;">${_formatSupDateVi(item.effective_date) || '-'}</td>
                                <td style="text-align: right; font-weight: 600; color: #2E7D32;">${lastPriceCell}</td>
                                <td style="text-align: right; font-weight: 600; color: #1565C0;">${avgPriceCell}</td>
                                <td style="text-align: center;"><span class="badge-status badge-completed" style="font-size: 11px;">${escapeHtml(item.supply_status || 'Đang cung ứng')}</span></td>
                                <td style="text-align: center;">
                                    <button type="button" class="btn-icon" title="${escapeHtml(priceHistoryStr)}" onclick="showToast(${JSON.stringify('Lịch sử giá: ' + priceHistoryStr)}, 'info')">
                                        <i class="fa-solid fa-clock-rotate-left"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('');
                } else {
                    itemsTbody.innerHTML = '<tr><td colspan="11" style="text-align: center; color: var(--color-text-subtle, #7A6E65); padding: 14px;">Chưa có mặt hàng liên kết với nhà cung cấp này.</td></tr>';
                }
            }

            // TAB 3: LỊCH SỬ NHẬP HÀNG (PO)
            currentDetailPosAll = data.pos || [];
            renderSupplierPoTable(currentDetailPosAll);

            // TAB 4: HIỆU QUẢ CUNG ỨNG (chỉ hiển thị số liệu thực tế)
            const perf = data.performance || {};
            setElText('supPerfTotalPo', `${perf.totalOrders ?? 0} phiếu`);
            setElText('supPerfReceivedSub', `${perf.receivedOrders ?? 0} phiếu đã nhập kho`);

            setElText('supPerfTotalAmount', canFinance ? formatCurrency(perf.totalSpend ?? 0) : 'Ẩn theo quyền');
            setElText('supPerfAvgOrderSub', canFinance ? `BQ/phiếu: ${formatCurrency(perf.avgOrderValue ?? 0)}` : 'Ẩn theo quyền');

            const otifEl = document.getElementById('supPerfOtif');
            const otifSubEl = document.getElementById('supPerfOtifSub');
            if (perf.otifRate != null) {
                if (otifEl) { otifEl.textContent = `${perf.otifRate}%`; otifEl.style.color = '#2E7D32'; otifEl.style.fontSize = '20px'; }
                if (otifSubEl) otifSubEl.textContent = 'Tính trên phiếu có ngày hẹn giao';
            } else {
                if (otifEl) { otifEl.textContent = 'Chưa đủ dữ liệu đánh giá'; otifEl.style.color = '#7A6E65'; otifEl.style.fontSize = '14px'; }
                if (otifSubEl) otifSubEl.textContent = 'Phiếu nhập chưa ghi nhận ngày hẹn giao';
            }

            const defectEl = document.getElementById('supPerfDefectRate');
            const defectSubEl = document.getElementById('supPerfDefectSub');
            if (perf.defectRate != null) {
                if (defectEl) { defectEl.textContent = `${Number(perf.defectRate).toFixed(1)}%`; defectEl.style.color = '#00897B'; defectEl.style.fontSize = '20px'; }
                if (defectSubEl) defectSubEl.textContent = 'Tính trên phiếu có biên bản QC';
            } else {
                if (defectEl) { defectEl.textContent = 'Chưa đủ dữ liệu đánh giá'; defectEl.style.color = '#7A6E65'; defectEl.style.fontSize = '14px'; }
                if (defectSubEl) defectSubEl.textContent = 'Chưa có dữ liệu hoàn trả / QC';
            }

            const topItemsContainer = document.getElementById('supPerfTopItems');
            if (topItemsContainer) {
                if (items.length > 0) {
                    topItemsContainer.innerHTML = items.map((it, idx) => `
                        <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding: 3px 0; gap: 8px;">
                            <span>${idx + 1}. <strong>${escapeHtml(it.material_name || it.name)}</strong></span>
                            <span style="color: var(--color-primary, #8C292E); font-weight: 600; white-space: nowrap;">${canFinance ? `${formatCurrency(it.current_price || it.contract_price)} / ${escapeHtml(it.purchase_unit || it.unit || '')}` : 'Ẩn theo quyền'}</span>
                        </div>
                    `).join('');
                } else {
                    topItemsContainer.innerHTML = '<div style="color: #7A6E65;">Chưa có dữ liệu mặt hàng chủ lực.</div>';
                }
            }

            const varianceContainer = document.getElementById('supPerfPriceVariance');
            if (varianceContainer) {
                const changes = perf.priceChanges || [];
                if (!canFinance) {
                    varianceContainer.innerHTML = '<div style="color: #7A6E65;">Thông tin biến động đơn giá được ẩn theo phân quyền.</div>';
                } else if (changes.length > 0) {
                    varianceContainer.innerHTML = changes.map(ch => {
                        const sign = ch.pctChange > 0 ? '+' : '';
                        const color = ch.pctChange > 0 ? '#C62828' : (ch.pctChange < 0 ? '#2E7D32' : '#616161');
                        return `
                            <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding: 3px 0; gap: 8px;">
                                <span>${escapeHtml(ch.name)}</span>
                                <strong style="color: ${color}; white-space: nowrap;">${sign}${ch.pctChange}% (${_formatSupDateVi(ch.effectiveDate)})</strong>
                            </div>
                        `;
                    }).join('');
                } else {
                    varianceContainer.innerHTML = '<div style="color: #7A6E65;">Chưa ghi nhận biến động giá trong lịch sử cung ứng.</div>';
                }
            }

            // Phân quyền nút footer
            const editBtn = document.getElementById('btnSupDetailEdit');
            if (editBtn) {
                editBtn.style.display = _canSupAccess('edit') ? 'inline-flex' : 'none';
                editBtn.onclick = () => {
                    closeModal('modalSupplierDetail');
                    openSupplierModal(supplierId);
                };
            }

            const createPoBtn = document.getElementById('btnSupDetailCreatePo');
            if (createPoBtn) {
                const canCreatePo = !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, 'INVENTORY', 'create');
                createPoBtn.style.display = canCreatePo ? 'inline-flex' : 'none';
                createPoBtn.disabled = !isActive;
                createPoBtn.title = isActive ? 'Lập phiếu nhập hàng từ nhà cung cấp này' : 'Nhà cung cấp đã ngừng hợp tác';
                createPoBtn.onclick = () => {
                    if (!isActive) {
                        showToast('Nhà cung cấp đã ngừng hợp tác, không thể lập phiếu nhập hàng mới.', 'warning');
                        return;
                    }
                    closeModal('modalSupplierDetail');
                    createPoForSupplier(supplierId);
                };
            }

            switchSupplierDetailTab('profile');
            openModal('modalSupplierDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết nhà cung cấp: ' + e.message, 'error');
        }
    }

    function renderSupplierPoTable(pos) {
        const poTbody = document.getElementById('supDetailPoTableBody');
        const poPag = document.getElementById('supDetailPoPagination');
        if (!poTbody) return;

        const list = Array.isArray(pos) ? pos : [];
        const pageSize = 8;
        const total = list.length;
        const totalPages = Math.ceil(total / pageSize) || 1;
        const page = Math.min(Math.max(1, state.supDetailPoPage || 1), totalPages);
        const start = (page - 1) * pageSize;
        const slice = list.slice(start, start + pageSize);

        if (slice.length > 0) {
            poTbody.innerHTML = slice.map(po => {
                const isRec = String(po.status || '').toUpperCase() === 'RECEIVED' || String(po.status || '').toUpperCase() === 'COMPLETED';
                const statusHtml = isRec
                    ? '<span class="badge-status badge-completed">Đã nhập kho</span>'
                    : `<span class="badge-status badge-lowstock">${escapeHtml(po.status || 'Chờ xử lý')}</span>`;
                const amountHtml = po.finance_redacted ? 'Ẩn theo quyền' : formatCurrency(po.total_amount);

                return `
                    <tr>
                        <td><strong style="font-family: monospace; color: #1565C0;">${escapeHtml(po.po_code)}</strong></td>
                        <td style="font-size: 12px; color: #616161;">${_formatSupDateVi(po.received_at || po.ordered_at) || '-'}</td>
                        <td><div style="font-weight: 600; color: #2C1810;">${escapeHtml(po.branch_name)}</div></td>
                        <td style="text-align: center;"><span class="tab-badge-pill">${po.total_items || 1} mặt hàng</span></td>
                        <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${amountHtml}</td>
                        <td style="text-align: center;">${statusHtml}</td>
                        <td style="text-align: center;">
                            <button type="button" class="btn-icon" title="Xem chi tiết phiếu nhập" onclick="ReveAdminApp.openPoDetailModal(${po.id})">
                                <i class="fa-solid fa-receipt"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            poTbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--color-text-subtle, #7A6E65); padding: 16px;">Chưa phát sinh giao dịch nhập hàng.</td></tr>';
        }

        if (poPag) {
            if (total === 0) {
                poPag.innerHTML = '';
            } else {
                let btns = '';
                if (totalPages > 1) {
                    for (let i = 1; i <= totalPages; i++) {
                        btns += `<button type="button" class="${i === page ? 'btn-primary' : 'btn-secondary'}" style="padding: 2px 8px; font-size: 11.5px;" onclick="ReveAdminApp.setSupplierDetailPoPage(${i})">${i}</button>`;
                    }
                }
                poPag.innerHTML = `<span>Hiển thị ${start + 1} - ${Math.min(start + pageSize, total)} / ${total} phiếu nhập</span><div style="display: flex; gap: 4px;">${btns}</div>`;
            }
        }
    }

    function setSupplierDetailPoPage(p) {
        state.supDetailPoPage = p;
        renderSupplierPoTable(currentDetailPosAll);
    }

    async function filterSupplierPoHistory() {
        if (!currentDetailSupplierId) return;
        state.supDetailPoPage = 1;
        const period = document.getElementById('supDetailPoPeriodFilter')?.value || 'ALL';
        const data = await ReveAdminAPI.getSupplierDetail(currentDetailSupplierId, period);
        currentDetailPosAll = data.pos || [];
        renderSupplierPoTable(currentDetailPosAll);
    }

    function editSupplierFromDetail() {
        if (currentDetailSupplierId) {
            closeModal('modalSupplierDetail');
            openSupplierModal(currentDetailSupplierId);
        }
    }

    async function createPoForSupplier(supplierId) {
        try {
            const detail = await ReveAdminAPI.getSupplierDetail(supplierId);
            if (detail?.supplier?.is_active === false) {
                showToast('Nhà cung cấp đã ngừng hợp tác, không thể lập phiếu nhập hàng mới.', 'warning');
                return;
            }
            await openPurchaseOrderModal();
            const supSelect = document.getElementById('poFormSupplier');
            if (supSelect && supplierId) {
                supSelect.value = String(supplierId);
            }
            showToast('Đã chọn nhà cung cấp cho phiếu nhập hàng mới.', 'info');
        } catch (e) {
            showToast('Lỗi mở phiếu nhập: ' + e.message, 'error');
        }
    }

    async function exportSuppliersExcel() {
        try {
            if (!_canSupAccess('export')) {
                showToast('Tài khoản không có quyền xuất báo cáo nhà cung cấp.', 'error');
                return;
            }
            showToast('Đang khởi tạo file Excel nhà cung cấp...', 'info');
            const filters = {
                search: document.getElementById('searchSupplierInput')?.value || '',
                category: document.getElementById('filterSupplierCategory')?.value || 'all',
                status: document.getElementById('filterSupplierStatus')?.value || 'all',
                ...getSupplierPeriodFilters()
            };
            const res = await ReveAdminAPI.exportSuppliersExcel(filters);
            showToast(`Xuất file Excel thành công (${res.sheetCount} Sheet): ${res.fileName}`, 'success');
        } catch (e) {
            showToast('Lỗi xuất file Excel: ' + e.message, 'error');
        }
    }

    
    // ========================================================
        // 6J. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)
    // ========================================================
    async function loadEmployeesView() {
        try {
            const activeTab = state.employeeActiveTab || 'staff';
            switchEmployeeTab(activeTab);

            if (activeTab === 'staff') {
                await loadStaffTable();
            } else if (activeTab === 'shifts') {
                await loadShiftsTable();
            } else if (activeTab === 'attendance') {
                await loadAttendanceTable();
            }
        } catch (e) {
            console.error('Lỗi tải nhân sự:', e);
            showToast('Lỗi tải nhân sự: ' + e.message, 'error');
        }
    }

    function switchEmployeeTab(tabKey) {
        state.employeeActiveTab = tabKey;

        document.querySelectorAll('[data-emp-tab]').forEach(btn => {
            if (btn.getAttribute('data-emp-tab') === tabKey) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        const contents = {
            staff: document.getElementById('empTabContent-staff'),
            shifts: document.getElementById('empTabContent-shifts'),
            attendance: document.getElementById('empTabContent-attendance')
        };

        Object.keys(contents).forEach(k => {
            if (contents[k]) {
                if (k === tabKey) {
                    contents[k].style.display = 'block';
                    contents[k].classList.add('active');
                } else {
                    contents[k].style.display = 'none';
                    contents[k].classList.remove('active');
                }
            }
        });

        if (tabKey === 'staff') {
            loadStaffTable();
        } else if (tabKey === 'shifts') {
            loadShiftsTable();
        } else if (tabKey === 'attendance') {
            loadAttendanceTable();
        }
    }

    // TAB 1: DANH SÁCH NHÂN VIÊN
    async function loadStaffTable() {
        try {
            const search = document.getElementById('searchEmployeeInput')?.value || '';
            const branchId = document.getElementById('filterEmployeeBranch')?.value || 'all';
            const roleCode = document.getElementById('filterEmployeeRole')?.value || 'all';
            const empType = document.getElementById('filterEmployeeType')?.value || 'all';
            const status = document.getElementById('filterEmployeeStatus')?.value || 'all';
            const page = state.employeePage || 1;

            const res = await ReveAdminAPI.getEmployees({ search, branchId, roleCode, empType, status, page, pageSize: 10 });

            // 4 KPI Cards (Scope-aware according to Section IV)
            setElText('kpiEmpTotal', String(res.totalEmployees || 60));
            setElText('kpiEmpActive', String(res.activeEmployees || 60));
            setElText('kpiEmpFullTime', String(res.fullTimeCount || 46));
            setElText('kpiEmpPartTime', String(res.partTimeCount || 14));

            const subText = branchId === 'all'
                ? '56 Cửa hàng + 4 Hội sở'
                : (branchId === 'hq' ? 'Trụ sở điều hành Rêve' : `Nhân sự cơ sở ${res.data[0]?.branch_name?.split(':')[0] || ''}`);
            setElText('kpiEmpTotalSub', subText);

            setElText('empFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} nhân sự`);
            setElText('badgeTotalStaff', String(res.chainTotal || 60));

            renderEmployeesTable(res.data);
            renderEmployeesPagination(res);
        } catch (e) {
            console.error('Lỗi tải danh sách nhân viên:', e);
        }
    }

    function renderEmployeesTable(employees) {
        const tbody = document.getElementById('employeesTableBody');
        if (!tbody) return;

        if (!employees || employees.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state"><i class="fa-solid fa-users empty-icon"></i><p>Không tìm thấy nhân viên nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = employees.map(e => {
            let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đang làm việc</span>';
            if (e.status === 'Nghỉ phép') {
                statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-pause"></i> Nghỉ phép</span>';
            } else if (e.status === 'Ngừng làm việc' || e.is_active === false) {
                statusBadge = '<span class="badge-status badge-danger" style="background-color: #FFEBEE; color: #C62828;"><i class="fa-solid fa-user-xmark"></i> Ngừng việc</span>';
            }

            const hireDateFormatted = e.hire_date ? new Date(e.hire_date).toLocaleDateString('vi-VN') : '—';
            const genderBadge = e.gender === 'Nữ'
                ? '<span style="font-size: 11px; color: #E91E63; background-color: #FCE4EC; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Nữ</span>'
                : '<span style="font-size: 11px; color: #1976D2; background-color: #E3F2FD; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Nam</span>';

            return `
                <tr>
                    <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">${escapeHtml(e.code)}</strong></td>
                    <td>
                        <div style="font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center;">
                            <span>${escapeHtml(e.name)}</span>
                            ${genderBadge}
                        </div>
                        <small style="color: var(--color-text-subtle, #7A6E65); display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                            <span><i class="fa-solid fa-phone" style="font-size: 10px; color: #1565C0;"></i> ${escapeHtml(e.phone)}</span>
                            <span><i class="fa-solid fa-envelope" style="font-size: 10px; color: #7A6E65;"></i> ${escapeHtml(e.email)}</span>
                        </small>
                    </td>
                    <td>
                        <div style="font-weight: 600; color: var(--color-text, #2C1810);">${escapeHtml(e.job_title)}</div>
                        <small style="color: var(--color-text-subtle, #7A6E65); font-size: 11px;">${escapeHtml(e.department || 'Vận Hành Cửa Hàng')}</small>
                    </td>
                    <td>
                        <span style="font-size: 12.5px; font-weight: 500; color: var(--color-text, #2C1810);">${escapeHtml(e.branch_name)}</span>
                    </td>
                    <td style="text-align: center;">
                        <span class="tab-badge-pill" style="font-size: 11px; ${e.emp_type_code === 'FULL_TIME' ? 'background-color: #EDE7F6; color: #512DA8;' : 'background-color: #FFF3E0; color: #F57C00;'}">
                            ${e.emp_type_code === 'FULL_TIME' ? 'Full-Time' : 'Part-Time'}
                        </span>
                    </td>
                    <td style="text-align: center; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${hireDateFormatted}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem hồ sơ chi tiết (4 tab)" onclick="ReveAdminApp.openEmployeeDetailModal(${e.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Chỉnh sửa thông tin nhân viên" onclick="ReveAdminApp.openEmployeeModal(${e.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Ngừng làm việc / Thôi việc" onclick="ReveAdminApp.terminateEmployee(${e.id})" style="color: ${e.status === 'Ngừng làm việc' ? '#B0BEC5' : '#C62828'};">
                            <i class="fa-solid fa-user-slash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderEmployeesPagination(res) {
        const info = document.getElementById('employeesPaginationInfo');
        const buttons = document.getElementById('employeesPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} nhân sự` : 'Hiển thị 0 nhân sự';

        if (res.totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }

        let html = '';
        for (let i = 1; i <= res.totalPages; i++) {
            const active = i === res.page ? 'btn-primary' : 'btn-secondary';
            html += `<button type="button" class="${active}" style="padding: 4px 10px; font-size: 12px;" onclick="ReveAdminApp.setEmployeePage(${i})">${i}</button>`;
        }
        buttons.innerHTML = html;
    }

    function setEmployeePage(p) {
        state.employeePage = p;
        loadStaffTable();
    }

    function onEmployeeSearchInput(val) {
        state.employeePage = 1;
        loadStaffTable();
    }

    function onEmployeeFilterChange() {
        state.employeePage = 1;
        loadStaffTable();
    }

    function resetEmployeeFilters() {
        const s = document.getElementById('searchEmployeeInput');
        const b = document.getElementById('filterEmployeeBranch');
        const r = document.getElementById('filterEmployeeRole');
        const t = document.getElementById('filterEmployeeType');
        const st = document.getElementById('filterEmployeeStatus');
        if (s) s.value = '';
        if (b) b.value = 'all';
        if (r) r.value = 'all';
        if (t) t.value = 'all';
        if (st) st.value = 'all';
        state.employeePage = 1;
        loadStaffTable();
    }

    // MODAL XEM CHI TIẾT (4 TABS)
    async function openEmployeeDetailModal(empId) {
        try {
            state.currentDetailEmployeeId = empId;
            const month = document.getElementById('empDetailMonthFilter')?.value || '2026-11';
            const { employee: e, attendanceLogs, shiftStats } = await ReveAdminAPI.getEmployeeDetail(empId, month);

            setElText('empDetailName', e.name);
            setElText('empDetailCode', `Mã NV: ${e.code} · ${e.department || 'Vận Hành Cửa Hàng'}`);

            const badge = document.getElementById('empDetailStatusBadge');
            if (badge) {
                if (e.status === 'Ngừng làm việc' || e.is_active === false) {
                    badge.className = 'badge-status badge-danger';
                    badge.style.backgroundColor = '#FFEBEE';
                    badge.style.color = '#C62828';
                    badge.textContent = 'Ngừng làm việc';
                } else if (e.status === 'Nghỉ phép') {
                    badge.className = 'badge-status badge-lowstock';
                    badge.textContent = 'Nghỉ phép';
                } else {
                    badge.className = 'badge-status badge-completed';
                    badge.textContent = 'Đang làm việc';
                }
            }

            // Tab 1: Profile
            setElText('empDetailType', e.employment_type);
            setElText('empDetailWage', `${formatCurrency(e.hourly_wage || 38000)}/giờ`);
            setElText('empDetailOntime', `${e.ontime_rate || 98.5}%`);
            setElText('empDetailFullName', e.name);
            setElText('empDetailGender', e.gender || 'Nam');
            setElText('empDetailDob', e.dob ? new Date(e.dob).toLocaleDateString('vi-VN') : '—');
            setElText('empDetailPhone', e.phone || '—');
            setElText('empDetailEmail', e.email || '—');
            setElText('empDetailTitle', e.job_title || '—');
            setElText('empDetailDept', e.department || '—');
            setElText('empDetailBranch', e.branch_name || '—');
            setElText('empDetailHireDate', e.hire_date ? new Date(e.hire_date).toLocaleDateString('vi-VN') : '—');
            setElText('empDetailRating', `${e.rating || 4.8}★ (${e.emp_type_code === 'FULL_TIME' ? 'Đã qua sát hạch nghiệp vụ' : 'Đạt chuẩn vận hành'})`);

            // Tab 2: Assignment
            setElText('empAssignCurrentBranch', e.branch_name || '—');
            setElText('empAssignCurrentRole', e.job_title || '—');
            setElText('empAssignDirectManager', e.direct_manager || 'Quản Lý Cửa Hàng Chi Nhánh');

            const historyBody = document.getElementById('empAssignHistoryBody');
            if (historyBody) {
                const historyList = e.assignment_history && e.assignment_history.length > 0
                    ? e.assignment_history
                    : [{ effective_date: e.hire_date, branch_name: e.branch_name, role_title: e.job_title, note: 'Gia nhập chuỗi Rêve' }];

                historyBody.innerHTML = historyList.map(h => `
                    <tr>
                        <td><strong>${h.effective_date ? new Date(h.effective_date).toLocaleDateString('vi-VN') : '—'}</strong></td>
                        <td>${escapeHtml(h.branch_name || '')}</td>
                        <td><strong>${escapeHtml(h.role_title || '')}</strong></td>
                        <td style="color: var(--color-text-subtle, #7A6E65);">${escapeHtml(h.note || '—')}</td>
                    </tr>
                `).join('');
            }

            // Tab 3: Attendance Logs
            renderEmployeeDetailAttendanceLogs(attendanceLogs, shiftStats);

            // Tab 4: Performance
            const perf = e.performance || {};
            setElText('empPerfCompletedShifts', String(shiftStats.completed || perf.completed_shifts || 24));
            setElText('empPerfHoursWorked', `${shiftStats.hoursActual || perf.hours_worked || 176} h`);
            setElText('empPerfReliability', perf.shift_reliability || `${e.ontime_rate || 98.5}%`);
            setElText('empPerfRating', `${e.rating || 4.8}★`);

            const posSection = document.getElementById('empPerfPosSection');
            const nonPosNotice = document.getElementById('empPerfNonPosNotice');

            if (posSection && nonPosNotice) {
                if (e.role_code === 'CASHIER' || e.role_code === 'STORE_MANAGER') {
                    posSection.style.display = 'block';
                    nonPosNotice.style.display = 'none';
                    setElText('empPerfPosOrders', `${(perf.pos_orders_handled || 2850).toLocaleString('vi-VN')} đơn hàng`);
                    setElText('empPerfPosRevenue', formatCurrency(perf.pos_revenue_handled || 245000000));
                } else {
                    posSection.style.display = 'none';
                    nonPosNotice.style.display = 'block';
                }
            }

            switchEmployeeDetailTab('profile');
            openModal('modalEmployeeDetail');
        } catch (err) {
            showToast('Lỗi mở chi tiết nhân viên: ' + err.message, 'error');
        }
    }

    function switchEmployeeDetailTab(subtabKey) {
        document.querySelectorAll('#modalEmployeeDetail .inv-nav-tab').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.getElementById(`empDetailTabBtn-${subtabKey}`);
        if (activeBtn) activeBtn.classList.add('active');

        document.querySelectorAll('#modalEmployeeDetail .emp-detail-subtab').forEach(tab => {
            tab.style.display = 'none';
            tab.classList.remove('active');
        });

        const activeSubtab = document.getElementById(`empDetailSubtab-${subtabKey}`);
        if (activeSubtab) {
            activeSubtab.style.display = 'block';
            activeSubtab.classList.add('active');
        }
    }

    async function changeEmployeeDetailMonth(month) {
        if (!state.currentDetailEmployeeId) return;
        try {
            const { attendanceLogs, shiftStats } = await ReveAdminAPI.getEmployeeDetail(state.currentDetailEmployeeId, month);
            renderEmployeeDetailAttendanceLogs(attendanceLogs, shiftStats);
        } catch (e) {
            console.error('Lỗi lọc chấm công tháng:', e);
        }
    }

    function renderEmployeeDetailAttendanceLogs(logs, stats) {
        const statsEl = document.getElementById('empDetailAttStats');
        if (statsEl && stats) {
            statsEl.innerHTML = `Ca được phân công: <strong>${stats.assigned}</strong> · Đã hoàn thành: <strong style="color: #2E7D32;">${stats.completed}</strong> · Giờ làm thực tế: <strong style="color: #1565C0;">${stats.hoursActual} h</strong>`;
        }

        const tbody = document.getElementById('empDetailAttendanceLogsBody');
        if (!tbody) return;

        if (!logs || logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="table-empty-state"><p>Không có dữ liệu chấm công cho kỳ đã chọn.</p></td></tr>';
            return;
        }

        tbody.innerHTML = logs.map(l => {
            let statusBadge = '<span class="badge-status badge-completed">Đã hoàn thành</span>';
            if (l.status === 'LATE') {
                statusBadge = '<span class="badge-status badge-lowstock">Đi muộn</span>';
            } else if (l.status === 'EARLY_LEAVE') {
                statusBadge = '<span class="badge-status" style="background-color: #FFF3E0; color: #E65100;">Về sớm</span>';
            } else if (l.status === 'MISSING_CLOCK_OUT') {
                statusBadge = '<span class="badge-status badge-danger">Thiếu giờ ra</span>';
            } else if (l.status === 'ABSENT') {
                statusBadge = '<span class="badge-status badge-danger">Vắng mặt</span>';
            }

            return `
                <tr>
                    <td><strong>${l.date ? new Date(l.date).toLocaleDateString('vi-VN') : '—'}</strong></td>
                    <td>${escapeHtml(l.shift_name || '')}</td>
                    <td style="text-align: center; font-family: var(--font-mono, monospace);">${l.clock_in || '—'}</td>
                    <td style="text-align: center; font-family: var(--font-mono, monospace);">${l.clock_out || '—'}</td>
                    <td style="text-align: right; font-weight: 600;">${Number(l.actual_hours || 0).toFixed(1)} h</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(l.note || '')}</td>
                </tr>
            `;
        }).join('');
    }

    // THÊM / SỬA HỒ SƠ NHÂN VIÊN
    async function openEmployeeModal(empId = null) {
        try {
            document.getElementById('formEmployee')?.reset();
            const modalTitle = document.getElementById('empFormModalTitle');

            if (empId) {
                if (modalTitle) modalTitle.textContent = 'Chỉnh Sửa Hồ Sơ Nhân Viên';
                const { employee } = await ReveAdminAPI.getEmployeeDetail(empId);

                setInputValue('empFormId', employee.id);
                setInputValue('empFormCode', employee.code);
                setInputValue('empFormName', employee.name);
                setInputValue('empFormGender', employee.gender || 'Nam');
                setInputValue('empFormPhone', employee.phone);
                setInputValue('empFormEmail', employee.email);
                setInputValue('empFormBranch', String(employee.branch_code && employee.branch_code !== 'HQ' ? employee.branch_code : 'hq'));
                setInputValue('empFormRole', employee.role_code || 'BARISTA');
                setInputValue('empFormType', employee.emp_type_code || 'FULL_TIME');
                setInputValue('empFormWage', employee.hourly_wage || 38000);
                setInputValue('empFormHireDate', employee.hire_date || '');
                setInputValue('empFormStatus', employee.status === 'Ngừng làm việc' ? 'TERMINATED' : (employee.status === 'Nghỉ phép' ? 'ON_LEAVE' : 'ACTIVE'));
                setInputValue('empFormNote', employee.note || '');
            } else {
                if (modalTitle) modalTitle.textContent = 'Thêm Mới Nhân Viên Chuỗi Rêve';
                setInputValue('empFormId', '');
                const randSuffix = Math.floor(Math.random() * 900 + 100);
                setInputValue('empFormCode', `NV-0${randSuffix}`);
                setInputValue('empFormGender', 'Nam');
                setInputValue('empFormWage', 38000);
                setInputValue('empFormStatus', 'ACTIVE');
                setInputValue('empFormHireDate', new Date().toISOString().split('T')[0]);
                setInputValue('empFormNote', '');
            }

            openModal('modalEmployeeForm');
        } catch (e) {
            showToast('Lỗi mở form nhân sự: ' + e.message, 'error');
        }
    }

    async function saveEmployee() {
        try {
            const id = document.getElementById('empFormId')?.value;
            const code = document.getElementById('empFormCode')?.value?.trim();
            const name = document.getElementById('empFormName')?.value?.trim();
            const gender = document.getElementById('empFormGender')?.value;
            const phone = document.getElementById('empFormPhone')?.value?.trim();
            const email = document.getElementById('empFormEmail')?.value?.trim();
            const branchId = document.getElementById('empFormBranch')?.value;
            const roleCode = document.getElementById('empFormRole')?.value;
            const empTypeCode = document.getElementById('empFormType')?.value;
            const hourlyWage = Number(document.getElementById('empFormWage')?.value || 38000);
            const hireDate = document.getElementById('empFormHireDate')?.value;
            const status = document.getElementById('empFormStatus')?.value;
            const note = document.getElementById('empFormNote')?.value?.trim();

            if (!name || !phone || !email || !code) {
                showToast('Vui lòng điền đầy đủ các thông tin bắt buộc (*)', 'error');
                return;
            }

            const saved = await ReveAdminAPI.saveEmployee({
                id: id ? Number(id) : null,
                code,
                name,
                gender,
                phone,
                email,
                branchId,
                roleCode,
                empTypeCode,
                hourlyWage,
                hireDate,
                status,
                note
            });

            const displayName = saved?.name || saved?.full_name || name || 'nhân viên';
            const displayCode = saved?.code || saved?.employee_code || code || '';
            showToast(`Lưu hồ sơ nhân viên "${displayName}"${displayCode ? ` (${displayCode})` : ''} thành công!`, 'success');
            closeModal('modalEmployeeForm');
            await loadStaffTable();
        } catch (e) {
            showToast('Lỗi lưu nhân sự: ' + e.message, 'error');
        }
    }

    async function terminateEmployee(empId) {
        try {
            const { employee } = await ReveAdminAPI.getEmployeeDetail(empId);
            if (!employee) return;

            if (employee.status === 'Ngừng làm việc') {
                showToast(`Nhân viên "${employee.name}" (${employee.code}) đã ở trạng thái Ngừng làm việc.`, 'info');
                return;
            }

            let confirmMsg = `Bạn có chắc chắn muốn chuyển trạng thái nhân viên "${employee.name}" (${employee.code}) sang "Ngừng làm việc"?
(Lưu ý: Lịch sử phân ca và chấm công trước đây được bảo toàn nguyên vẹn).`;
            if (employee.role_code === 'STORE_MANAGER') {
                confirmMsg += `

CẢNH BÁO: Nhân sự này đang là Cửa Hàng Trưởng của ${employee.branch_name}. Cần bổ nhiệm người thay thế theo quy định.`;
            }

            if (!(await uiConfirm(confirmMsg, { title: 'Xác nhận ngừng làm việc' }))) return;

            const res = await ReveAdminAPI.terminateEmployee(empId, 'Ngừng làm việc theo quyết định nhân sự');
            showToast(`Đã chuyển trạng thái nhân sự "${res.employee.name}" sang "Ngừng làm việc".`, 'success');
            await loadStaffTable();
        } catch (e) {
            showToast('Lỗi ngừng làm việc: ' + e.message, 'error');
        }
    }

    // TAB 2: PHÂN CA LÀM VIỆC (LỊCH TUẦN)
    async function loadShiftsTable() {
        try {
            const weekOffset = state.shiftWeekOffset || 0;
            const branchId = document.getElementById('filterShiftBranch')?.value || 'all';
            const shiftCode = document.getElementById('filterShiftCode')?.value || 'all';
            const staffSearch = document.getElementById('filterShiftStaff')?.value || '';

            const res = await ReveAdminAPI.getWorkShifts({ weekOffset, branchId, shiftCode, staffSearch });

            // 4 KPI Cards
            setElText('kpiShiftTotalRuns', `${res.totalShifts} ca`);
            setElText('kpiShiftMorning', `${res.morningShifts} ca`);
            setElText('kpiShiftAfternoon', `${res.afternoonShifts} ca`);
            setElText('kpiShiftEvening', `${res.eveningShifts} ca`);

            setElText('shiftWeekDisplayLabel', res.weekLabel || 'Tuần vận hành');

            const tbody = document.getElementById('shiftsTableBody');
            if (!tbody) return;

            if (!res.shifts || res.shifts.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" class="table-empty-state"><p>Không có lịch phân ca nào phù hợp với bộ lọc.</p></td></tr>';
                return;
            }

            tbody.innerHTML = res.shifts.map(s => {
                const staffPills = (s.assigned_staff || []).map(st => `
                    <span class="tab-badge-pill" style="font-size: 11px; margin: 2px; background-color: #F8F6F4; color: var(--color-text, #2C1810); border: 1px solid #E6E1DA;">
                        <strong>${escapeHtml(st.name)}</strong> (${escapeHtml(st.role || '')})
                    </span>
                `).join(' ');

                const dateFormatted = s.date ? new Date(s.date).toLocaleDateString('vi-VN') : '—';
                const statusBadge = s.status === 'COMPLETED'
                    ? '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã hoàn thành</span>'
                    : '<span class="badge-status" style="background-color: #E3F2FD; color: #1565C0;"><i class="fa-solid fa-clock"></i> Sắp diễn ra</span>';

                return `
                    <tr>
                        <td><strong>${dateFormatted}</strong></td>
                        <td><span style="font-size: 12.5px; font-weight: 600; color: #1565C0;">${escapeHtml(s.branch_name)}</span></td>
                        <td><strong style="color: var(--color-text, #2C1810);">${escapeHtml(s.shift_name)}</strong></td>
                        <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); font-family: var(--font-mono, monospace);">${s.start_time} - ${s.end_time}</td>
                        <td style="text-align: center;">
                            <span class="tab-badge-pill" style="background-color: #E8F5E9; color: #2E7D32;">
                                ${s.headcount_actual || (s.assigned_staff?.length || 0)} / ${s.headcount_target || 3} NV
                            </span>
                        </td>
                        <td>
                            <div style="display: flex; flex-wrap: wrap; gap: 4px;">${staffPills || '<span style="color: #C62828;">Chưa có nhân sự</span>'}</div>
                        </td>
                        <td style="text-align: center;">${statusBadge}</td>
                        <td style="text-align: right; white-space: nowrap;">
                            <button type="button" class="btn-icon" title="Chỉnh sửa ca" onclick="ReveAdminApp.openAssignShiftModal(${s.id})">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.error('Lỗi tải lịch ca:', e);
        }
    }

    function changeShiftWeek(delta) {
        if (delta === 0) {
            state.shiftWeekOffset = 0;
        } else {
            state.shiftWeekOffset = Math.max(-1, Math.min(1, (state.shiftWeekOffset || 0) + delta));
        }

        const prevBtn = document.getElementById('btnShiftPrevWeek');
        const currBtn = document.getElementById('btnShiftCurrentWeek');
        const nextBtn = document.getElementById('btnShiftNextWeek');

        if (prevBtn && currBtn && nextBtn) {
            prevBtn.className = state.shiftWeekOffset === -1 ? 'btn-primary' : 'btn-secondary';
            currBtn.className = state.shiftWeekOffset === 0 ? 'btn-primary' : 'btn-secondary';
            nextBtn.className = state.shiftWeekOffset === 1 ? 'btn-primary' : 'btn-secondary';
        }

        loadShiftsTable();
    }

    async function openAssignShiftModal(shiftId = null) {
        try {
            document.getElementById('formAssignShift')?.reset();
            const modalTitle = document.getElementById('assignShiftModalTitle');

            await ReveAdminAPI.ensureEmployeesLoaded();
            const { shifts } = await ReveAdminAPI.getWorkShifts();

            let targetShift = null;
            if (shiftId) {
                targetShift = shifts.find(s => Number(s.id) === Number(shiftId));
            }

            if (targetShift) {
                if (modalTitle) modalTitle.textContent = `Chỉnh Sửa Phân Ca - ${targetShift.shift_name}`;
                setInputValue('assignShiftId', targetShift.id);
                setInputValue('assignShiftBranch', String(targetShift.branch_id || 1));
                setInputValue('assignShiftDate', targetShift.date);
                setInputValue('assignShiftCode', targetShift.shift_code);
                setInputValue('assignShiftHeadcount', targetShift.headcount_target || 3);
            } else {
                if (modalTitle) modalTitle.textContent = 'Phân Ca Làm Việc Mới';
                setInputValue('assignShiftId', '');
                setInputValue('assignShiftBranch', '1');
                setInputValue('assignShiftDate', new Date().toISOString().split('T')[0]);
                setInputValue('assignShiftCode', 'MORNING');
                setInputValue('assignShiftHeadcount', 3);
            }

            await renderAssignShiftStaffCheckboxes(targetShift);
            openModal('modalAssignShift');
        } catch (e) {
            showToast('Lỗi mở form phân ca: ' + e.message, 'error');
        }
    }

    async function onShiftBranchChanged() {
        await renderAssignShiftStaffCheckboxes(null);
    }

    async function renderAssignShiftStaffCheckboxes(targetShift = null) {
        const container = document.getElementById('assignShiftStaffList');
        if (!container) return;

        const branchId = document.getElementById('assignShiftBranch')?.value || 1;
        const res = await ReveAdminAPI.getEmployees({ branchId: branchId, pageSize: 50 });
        const branchStaff = res.data.filter(e => e.status !== 'Ngừng làm việc' && e.is_active !== false);

        if (branchStaff.length === 0) {
            container.innerHTML = '<p style="color: #7A6E65; font-size: 12px; margin: 4px 0;">Không có nhân viên hoạt động tại chi nhánh này.</p>';
            return;
        }

        const selectedIds = targetShift && targetShift.assigned_staff
            ? targetShift.assigned_staff.map(s => Number(s.id))
            : [];

        container.innerHTML = branchStaff.map(emp => {
            const isChecked = selectedIds.includes(Number(emp.id)) ? 'checked' : '';
            return `
                <label style="display: flex; align-items: center; gap: 8px; padding: 4px 0; font-size: 12.5px; cursor: pointer;">
                    <input type="checkbox" name="assignShiftStaffCheck" value="${emp.id}" ${isChecked}>
                    <strong>${escapeHtml(emp.name)}</strong>
                    <span style="color: #1565C0; font-size: 11.5px;">(${emp.code})</span>
                    <span style="color: var(--color-text-subtle, #7A6E65); font-size: 11px;">- ${escapeHtml(emp.job_title)}</span>
                </label>
            `;
        }).join('');
    }

    async function saveShiftAssignment() {
        try {
            const id = document.getElementById('assignShiftId')?.value;
            const branchId = document.getElementById('assignShiftBranch')?.value;
            const date = document.getElementById('assignShiftDate')?.value;
            const shiftCode = document.getElementById('assignShiftCode')?.value;
            const headcount = document.getElementById('assignShiftHeadcount')?.value;

            const checkboxes = document.querySelectorAll('input[name="assignShiftStaffCheck"]:checked');
            const staffIds = Array.from(checkboxes).map(cb => Number(cb.value));

            if (staffIds.length === 0) {
                showToast('Vui lòng chọn ít nhất 1 nhân viên phụ trách ca.', 'error');
                return;
            }

            const saved = await ReveAdminAPI.saveShiftAssignment({
                id: id ? Number(id) : null,
                branchId,
                date,
                shiftCode,
                headcount,
                staffIds
            });

            showToast(`Lưu phân ca ${saved.shift_name} ngày ${saved.date} thành công!`, 'success');
            closeModal('modalAssignShift');
            await loadShiftsTable();
        } catch (e) {
            showToast('Lỗi phân ca: ' + e.message, 'error');
        }
    }

    // TAB 3: CHẤM CÔNG (ATTENDANCE) & ĐIỀU CHỈNH
    async function loadAttendanceTable() {
        try {
            const branchId = document.getElementById('filterAttBranch')?.value || 'all';
            const status = document.getElementById('filterAttStatus')?.value || 'all';
            const date = document.getElementById('filterAttDate')?.value || 'all';
            const search = document.getElementById('searchAttInput')?.value || '';

            const res = await ReveAdminAPI.getAttendanceLogs({ branchId, status, date, search });

            // 4 KPI Cards
            setElText('kpiAttTotalShifts', `${res.totalAssigned} ca`);
            setElText('kpiAttCompletedShifts', `${res.completed} ca`);
            setElText('kpiAttTotalHours', `${res.totalActualHours} giờ`);
            setElText('kpiAttAnomalies', `${res.anomalies} ca`);

            setElText('attFilterCountLabel', `Hiển thị ${res.records.length} / ${res.totalAssigned} bản ghi chấm công`);
            setElText('badgeTotalAtt', `${res.totalAssigned} ca`);

            const tbody = document.getElementById('attendanceTableBody');
            if (!tbody) return;

            if (!res.records || res.records.length === 0) {
                tbody.innerHTML = '<tr><td colspan="10" class="table-empty-state"><p>Không có bản ghi chấm công nào phù hợp.</p></td></tr>';
                return;
            }

            tbody.innerHTML = res.records.map(r => {
                let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-circle-check"></i> Đã hoàn thành</span>';
                if (r.status === 'LATE') {
                    statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-clock"></i> Đi muộn</span>';
                } else if (r.status === 'EARLY_LEAVE') {
                    statusBadge = '<span class="badge-status" style="background-color: #FFF3E0; color: #E65100;"><i class="fa-solid fa-person-walking-arrow-right"></i> Về sớm</span>';
                } else if (r.status === 'MISSING_CLOCK_OUT') {
                    statusBadge = '<span class="badge-status badge-danger"><i class="fa-solid fa-triangle-exclamation"></i> Thiếu giờ ra</span>';
                } else if (r.status === 'ABSENT') {
                    statusBadge = '<span class="badge-status badge-danger"><i class="fa-solid fa-xmark"></i> Vắng mặt</span>';
                }

                const dateFormatted = r.date ? new Date(r.date).toLocaleDateString('vi-VN') : '—';
                const hasAudit = r.audit_logs && r.audit_logs.length > 0;
                const auditIcon = hasAudit
                    ? `<span title="Đã có ${r.audit_logs.length} lần điều chỉnh kiểm toán" style="color: #512DA8; margin-left: 4px;"><i class="fa-solid fa-clock-rotate-left"></i></span>`
                    : '';

                return `
                    <tr>
                        <td>
                            <strong style="color: var(--color-text, #2C1810);">${escapeHtml(r.employee_name)}</strong>
                            <small style="display: block; color: #1565C0; font-family: var(--font-mono, monospace);">${escapeHtml(r.employee_code)} · ${escapeHtml(r.job_title || '')}</small>
                        </td>
                        <td><span style="font-size: 12.5px;">${escapeHtml(r.branch_name)}</span></td>
                        <td><strong>${dateFormatted}</strong></td>
                        <td>${escapeHtml(r.shift_name)}</td>
                        <td style="text-align: center; font-family: var(--font-mono, monospace); font-weight: 600;">${r.clock_in}</td>
                        <td style="text-align: center; font-family: var(--font-mono, monospace); font-weight: 600; color: ${r.clock_out === '—' ? '#C62828' : 'inherit'};">${r.clock_out}</td>
                        <td style="text-align: right; font-weight: 700; color: #1565C0;">${Number(r.actual_hours || 0).toFixed(1)} h</td>
                        <td style="text-align: center;">${statusBadge}</td>
                        <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">
                            ${escapeHtml(r.note || '—')}${auditIcon}
                        </td>
                        <td style="text-align: right; white-space: nowrap;">
                            <button type="button" class="btn-icon" title="Điều chỉnh giờ chấm công" onclick="ReveAdminApp.openAdjustAttendanceModal(${r.id})">
                                <i class="fa-solid fa-pen-clip" style="color: var(--color-primary, #8C292E);"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.error('Lỗi tải bảng chấm công:', e);
        }
    }

    function resetAttFilters() {
        const b = document.getElementById('filterAttBranch');
        const s = document.getElementById('filterAttStatus');
        const d = document.getElementById('filterAttDate');
        const q = document.getElementById('searchAttInput');
        if (b) b.value = 'all';
        if (s) s.value = 'all';
        if (d) d.value = 'all';
        if (q) q.value = '';
        loadAttendanceTable();
    }

    async function openAdjustAttendanceModal(attId) {
        try {
            document.getElementById('formAdjustAttendance')?.reset();
            const { records } = await ReveAdminAPI.getAttendanceLogs();
            const rec = records.find(r => Number(r.id) === Number(attId));
            if (!rec) throw new Error('Không tìm thấy bản ghi chấm công.');

            setInputValue('adjustAttId', rec.id);
            setElText('adjustAttStaffName', `${rec.employee_name} (${rec.employee_code} - ${rec.job_title})`);
            setElText('adjustAttBranchAndDate', `${rec.branch_name} · Ngày ${rec.date}`);
            setElText('adjustAttShift', `${rec.shift_name} (${rec.scheduled_start} - ${rec.scheduled_end})`);

            setInputValue('adjustAttClockIn', rec.clock_in !== '—' ? rec.clock_in : rec.scheduled_start);
            setInputValue('adjustAttClockOut', rec.clock_out !== '—' ? rec.clock_out : rec.scheduled_end);
            setInputValue('adjustAttStatus', rec.status === 'MISSING_CLOCK_OUT' ? 'COMPLETED' : rec.status);
            setInputValue('adjustAttReason', '');

            setElText('adjustAttBeforeIn', `Giá trị trước: ${rec.clock_in}`);
            setElText('adjustAttBeforeOut', `Giá trị trước: ${rec.clock_out}`);

            openModal('modalAdjustAttendance');
        } catch (e) {
            showToast('Lỗi mở form điều chỉnh chấm công: ' + e.message, 'error');
        }
    }

    async function saveAttendanceAdjustment() {
        try {
            const id = document.getElementById('adjustAttId')?.value;
            const clockIn = document.getElementById('adjustAttClockIn')?.value;
            const clockOut = document.getElementById('adjustAttClockOut')?.value;
            const status = document.getElementById('adjustAttStatus')?.value;
            const reason = document.getElementById('adjustAttReason')?.value?.trim();

            if (!reason) {
                showToast('Lý do điều chỉnh chấm công là bắt buộc theo quy định kiểm toán.', 'error');
                return;
            }

            const adjusted = await ReveAdminAPI.adjustAttendance({
                id: Number(id),
                clockIn,
                clockOut,
                status,
                reason,
                performer: 'Quản Trị Viên (Super Admin)'
            });

            showToast(`Điều chỉnh chấm công nhân sự "${adjusted.employee_name}" thành công!`, 'success');
            closeModal('modalAdjustAttendance');
            await loadAttendanceTable();
        } catch (e) {
            showToast('Lỗi điều chỉnh chấm công: ' + e.message, 'error');
        }
    }

    // EXCEL EXPORTS
    async function exportEmployeesExcel(type = null) {
        try {
            const activeType = type || (state.employeeActiveTab === 'shifts' ? 'shifts' : (state.employeeActiveTab === 'attendance' ? 'attendance' : 'staff'));
            const typeLabel = activeType === 'shifts' ? 'lịch phân ca' : (activeType === 'attendance' ? 'bảng chấm công' : 'danh sách nhân sự');
            showToast(`Đang khởi tạo file Excel ${typeLabel}...`, 'info');

            const res = await ReveAdminAPI.exportEmployeesExcel(activeType);
            showToast(`Xuất file Excel thành công: ${res.fileName}`, 'success');
        } catch (e) {
            showToast('Lỗi xuất Excel: ' + e.message, 'error');
        }
    }

// 6L. BẢNG GIÁ ĐA THỊ TRƯỜNG & ĐA KÊNH (FE-05L)
    // ========================================================
    // ========================================================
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
        historyFromDate: '',
        historyToDate: '',
        historyPage: 1,
        historyPageSize: 15,
        cachedItems: [],
        cachedBooks: []
    };

    function updatePricingStickyOffsets() {
        const header = document.querySelector('.admin-header');
        const tabBar = document.querySelector('#view-pricing .pricing-header-sticky-bar');
        const activeToolbar = document.querySelector('#view-pricing .pricing-tab-content.active .pricing-sticky-toolbar');
        const hH = header ? (header.offsetHeight || 54) : 54;
        const tH = tabBar ? (tabBar.offsetHeight || 48) : 48;
        const tbH = activeToolbar ? (activeToolbar.offsetHeight || 56) : 56;
        document.documentElement.style.setProperty('--pricing-toolbar-top', `${hH + tH}px`);
        document.documentElement.style.setProperty('--pricing-table-head-top', `${hH + tH + tbH}px`);
    }

    function formatPricingDateTime(val, includeTime = true) {
        if (!val) return '-';
        const d = new Date(String(val).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return String(val);
        const pad2 = n => String(n).padStart(2, '0');
        const dateStr = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
        if (!includeTime) return dateStr;
        return `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${dateStr}`;
    }

    function formatPricingPct(val) {
        if (val == null || Number.isNaN(Number(val))) return '—';
        return `${Number(val).toFixed(1).replace('.', ',')}%`;
    }

    function formatHistoryScopeLabel(marketCode, channelCode) {
        const mMap = { ALL: 'Toàn hệ thống', HCM: 'TP.HCM', HN: 'Hà Nội', DN: 'Đà Nẵng' };
        const cMap = { ALL: 'Tất cả kênh', POS: 'Tại cửa hàng', WEB: 'Trực tuyến' };
        const mLabel = mMap[marketCode] || marketCode || 'Toàn hệ thống';
        const cLabel = cMap[channelCode] || channelCode || 'Tất cả kênh';
        return `${mLabel} — ${cLabel}`;
    }

    function updatePricingKpiCards(kpis) {
        if (!kpis) return;
        const kpiActive = document.getElementById('kpiPricingActiveSkus');
        const kpiActiveSub = document.getElementById('kpiPricingActiveSub');
        const kpiUpcoming = document.getElementById('kpiPricingUpcoming');
        const kpiUpcomingSub = document.getElementById('kpiPricingUpcomingSub');
        const kpiMissing = document.getElementById('kpiPricingMissing');
        const kpiMissingSub = document.getElementById('kpiPricingMissingSub');
        const kpiBelowCost = document.getElementById('kpiPricingBelowCost');
        const kpiBelowCostSub = document.getElementById('kpiPricingBelowCostSub');

        if (kpiActive) kpiActive.textContent = kpis.activeSkus ?? 0;
        if (kpiActiveSub) {
            kpiActiveSub.textContent = `${kpis.skuCount ?? 0} sản phẩm, ${kpis.toppingCount ?? 0} topping, ${kpis.comboCount ?? 0} combo`;
        }
        if (kpiUpcoming) kpiUpcoming.textContent = kpis.upcomingCount ?? 0;
        if (kpiUpcomingSub) {
            kpiUpcomingSub.textContent = (kpis.upcomingCount || 0) > 0
                ? `${kpis.upcomingCount} mức giá đã lên lịch`
                : 'Chưa có giá lên lịch';
        }
        if (kpiMissing) kpiMissing.textContent = kpis.missingCount ?? 0;
        if (kpiMissingSub) {
            kpiMissingSub.textContent = (kpis.missingCount || 0) > 0
                ? `${kpis.missingCount} mặt hàng chưa có giá bán`
                : 'Đủ giá bán theo phạm vi';
        }
        if (kpiBelowCost) kpiBelowCost.textContent = kpis.belowCostCount ?? 0;
        if (kpiBelowCostSub) {
            if ((kpis.belowCostCount || 0) > 0) {
                kpiBelowCostSub.textContent = `${kpis.belowCostCount} mặt hàng bán dưới giá vốn`;
            } else if ((kpis.missingCogsCount || 0) > 0) {
                kpiBelowCostSub.textContent = `Chưa ghi nhận giá dưới vốn (${kpis.missingCogsCount} món thiếu giá vốn)`;
            } else {
                kpiBelowCostSub.textContent = 'Chưa ghi nhận giá dưới giá vốn';
            }
        }
    }

    async function loadPricingView() {
        try {
            const data = await ReveAdminAPI.ensurePricingLoaded();
            pricingState.cachedItems = data.items || [];
            pricingState.cachedBooks = data.price_books || [];

            // Đồng bộ phạm vi với Header nếu có
            const headerScope = (state.currentBranch && state.currentBranch !== 'all')
                ? state.currentBranch
                : ((state.currentMarket && state.currentMarket !== 'all') ? state.currentMarket : null);
            if (headerScope) {
                pricingState.scope = headerScope;
            }

            const sSelect = document.getElementById('filterPricingScope');
            const chSelect = document.getElementById('filterPricingChannel');
            const catSelect = document.getElementById('filterPricingCategory');
            const tSelect = document.getElementById('filterPricingItemType');

            if (sSelect) {
                const normalizedScopeVal = pricingState.scope.includes('-') ? pricingState.scope.split('-')[0] : pricingState.scope;
                sSelect.value = Array.from(sSelect.options).some(o => o.value === normalizedScopeVal) ? normalizedScopeVal : 'ALL';
            }
            if (chSelect) chSelect.value = pricingState.channel;
            if (catSelect) catSelect.value = pricingState.category;
            if (tSelect) tSelect.value = pricingState.itemType;

            // RBAC buttons
            const canPricingAction = (mod, act) => !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, mod, act);
            const canEditPricing = canPricingAction('PRICING', 'edit');
            const canExportPricing = canPricingAction('PRICING', 'export');
            const btnAdjust = document.getElementById('btnOpenAdjustPrice');
            const btnExport = document.getElementById('btnExportActivePricingExcel');
            if (btnAdjust) btnAdjust.style.display = canEditPricing ? 'inline-flex' : 'none';
            if (btnExport) btnExport.style.display = canExportPricing ? 'inline-flex' : 'none';

            switchPricingTab(pricingState.activeTab);
        } catch (err) {
            console.error('[FE-05L] Lỗi khi tải bảng giá:', err);
            showToast('Không thể tải dữ liệu bảng giá: ' + err.message, 'error');
        }
    }

    function switchPricingTab(tabKey) {
        if (tabKey === 'rules') tabKey = 'books';
        pricingState.activeTab = tabKey;

        const tabs = ['current', 'comparison', 'history', 'books'];
        tabs.forEach(k => {
            const btn = document.getElementById(`pricingTabBtn-${k}`) || (k === 'books' ? document.getElementById('pricingTabBtn-rules') : null);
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

        // Reset scroll ngang khi chuyển tab để không bị lệch cột đầu
        document.querySelectorAll('#view-pricing .table-responsive').forEach(el => {
            el.scrollLeft = 0;
        });

        if (tabKey === 'current') {
            renderPricingCurrentTab();
        } else if (tabKey === 'comparison') {
            renderPricingComparisonTab();
        } else if (tabKey === 'history') {
            renderPricingHistoryTab();
        } else if (tabKey === 'books') {
            renderPriceBooksTab();
        }
        requestAnimationFrame(updatePricingStickyOffsets);
    }

    // ========================================================
    // TAB 1: GIÁ HIỆN HÀNH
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

        // Cập nhật 4 KPI theo phạm vi (không bị thay đổi bởi bộ lọc cục bộ)
        updatePricingKpiCards(res.scopeKpis || res.kpis);

        const countLbl = document.getElementById('pricingFilterCountLabel');
        if (countLbl) countLbl.textContent = `Hiển thị ${res.total} món phù hợp`;

        const canPricingAction = (mod, act) => !window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.can(state.accessCtx, mod, act);
        const canEditPricing = canPricingAction('PRICING', 'edit');
        const canViewCost = canPricingAction('COSTS_PROFIT', 'view') || canEditPricing;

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
                    if (m.item_type === 'SKU') typeBadge = '<span class="badge" style="background-color: #E3F2FD; color: #1565C0; font-size: 11px;">Sản phẩm</span>';
                    else if (m.item_type === 'TOPPING') typeBadge = '<span class="badge" style="background-color: #EDE7F6; color: #512DA8; font-size: 11px;">Topping</span>';
                    else typeBadge = '<span class="badge" style="background-color: #FFF3E0; color: #E65100; font-size: 11px;">Combo</span>';

                    let marginBadge = '—';
                    if (canViewCost && m.margin_pct != null) {
                        const pctText = formatPricingPct(m.margin_pct);
                        if (m.margin_pct >= 70) {
                            marginBadge = `<span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 700; font-size: 11.5px; white-space: nowrap;">${pctText}</span>`;
                        } else if (m.margin_pct >= 62) {
                            marginBadge = `<span class="badge" style="background-color: #E0F2F1; color: #00796B; font-weight: 600; font-size: 11.5px; white-space: nowrap;">${pctText}</span>`;
                        } else {
                            marginBadge = `<span class="badge" style="background-color: #FFF3E0; color: #C2410C; font-weight: 600; font-size: 11.5px; white-space: nowrap;">${pctText}</span>`;
                        }
                    }

                    const cogsFormatted = !canViewCost ? '—' : (m.display_cogs > 0 ? formatCurrency(m.display_cogs) : '—');
                    const warningStyle = m.is_below_cost ? 'background-color: #FFEBEE; color: #C62828;' : '';
                    const sizeVal = m.size || '-';
                    const statusBadge = m.status === 'UPCOMING'
                        ? '<span class="badge-status badge-pending" style="font-size: 11px; padding: 2px 7px; white-space: nowrap;">Sắp áp dụng</span>'
                        : '<span class="badge-status badge-completed" style="font-size: 11px; padding: 2px 7px; white-space: nowrap;">Đang áp dụng</span>';

                    html += `
                        <tr style="${warningStyle}">
                            <td class="col-pricing-sku-sticky" style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E); white-space: nowrap;">${escapeHtml(m.sku_code)}</td>
                            <td>
                                <strong style="font-size: 13.5px; display: block;">${escapeHtml(m.item_name)}</strong>
                            </td>
                            <td style="text-align: center; white-space: nowrap;"><span class="tab-badge-pill" style="font-size: 11px; padding: 2px 7px;">${escapeHtml(sizeVal)}</span></td>
                            <td>${typeBadge} <span style="font-size: 12px; color: #616161; margin-left: 4px;">${escapeHtml(m.category)}</span></td>
                            <td><span style="font-size: 12px; color: #1565C0; font-weight: 500;">${escapeHtml(m.display_scope)}</span></td>
                            <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); font-size: 13.5px; white-space: nowrap;">${m.display_price > 0 ? formatCurrency(m.display_price) : 'Chưa có giá'}</td>
                            <td style="text-align: right; color: #616161; white-space: nowrap;">${cogsFormatted}</td>
                            <td style="text-align: right; white-space: nowrap;">${marginBadge}</td>
                            <td style="text-align: center; white-space: nowrap;">${statusBadge}</td>
                            <td class="col-pricing-right-sticky" style="text-align: center; white-space: nowrap;">
                                ${canEditPricing ? `<button type="button" class="btn-table-action" title="Điều chỉnh giá" onclick="ReveAdminApp.openAdjustPriceModal('${m.sku_code}')"><i class="fa-solid fa-pen-to-square"></i></button>` : '<span style="color:#999;">—</span>'}
                            </td>
                        </tr>
                    `;
                });
                tbody.innerHTML = html;
            }
        }

        renderPricingPagination(res);
    }

    function renderPricingPagination(res) {
        const info = document.getElementById('pricingPaginationInfo');
        const buttons = document.getElementById('pricingPaginationButtons');

        if (info) {
            if (res.total === 0) {
                info.textContent = 'Hiển thị 0 món';
            } else {
                const startIdx = (res.page - 1) * res.pageSize + 1;
                const endIdx = Math.min(res.page * res.pageSize, res.total);
                info.textContent = `Hiển thị ${startIdx}–${endIdx} / ${res.total} món`;
            }
        }

        if (!buttons) return;
        if (res.total === 0 || res.totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }

        let html = '';
        const prevDis = res.page <= 1 ? 'disabled' : '';
        const nextDis = res.page >= res.totalPages ? 'disabled' : '';
        html += `<button type="button" class="pagination-btn" title="Trang trước" onclick="ReveAdminApp.setPricingPage(${res.page - 1})" ${prevDis}>‹</button>`;
        let startP = Math.max(1, res.page - 2);
        let endP = Math.min(res.totalPages, res.page + 2);
        if (res.page <= 3) endP = Math.min(5, res.totalPages);
        if (res.page >= res.totalPages - 2) startP = Math.max(1, res.totalPages - 4);
        for (let p = startP; p <= endP; p++) {
            html += `<button type="button" class="pagination-btn ${p === res.page ? 'active' : ''}" onclick="ReveAdminApp.setPricingPage(${p})">${p}</button>`;
        }
        html += `<button type="button" class="pagination-btn" title="Trang tiếp" onclick="ReveAdminApp.setPricingPage(${res.page + 1})" ${nextDis}>›</button>`;
        buttons.innerHTML = html;
    }

    function onPricingPageSizeChange(val) {
        pricingState.pageSize = parseInt(val, 10) || 15;
        pricingState.page = 1;
        renderPricingCurrentTab();
    }

    function setPricingPage(p) {
        if (p < 1) return;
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

        // Đồng bộ ngược lại Header Market nếu không khóa scope
        const mSel = document.getElementById('globalMarketSelect');
        if (mSel && !mSel.disabled && ['ALL', 'HCM', 'HN', 'DN'].includes(pricingState.scope)) {
            const targetMkt = pricingState.scope === 'ALL' ? 'all' : pricingState.scope;
            if (mSel.value !== targetMkt) {
                state.currentMarket = targetMkt;
                state.currentBranch = 'all';
                mSel.value = targetMkt;
                renderBranchOptions(targetMkt, 'all');
            }
        }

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
        if (countLbl) countLbl.textContent = `Hiển thị ${res.data.length} món`;

        const fmtCellPrice = (val) => (val != null && Number(val) > 0) ? formatCurrency(val) : '<span style="color:#999;">—</span>';

        const tbody = document.getElementById('pricingCompareTableBody');
        if (tbody) {
            if (res.data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; padding: 30px;">Không có dữ liệu so sánh phù hợp.</td></tr>`;
                return;
            }

            let html = '';
            res.data.forEach(m => {
                let diffBadge = '<span style="color:#999;">—</span>';
                if (m.diff === 0) {
                    diffBadge = '<span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-size: 11px; white-space: nowrap;">Đồng giá</span>';
                } else if (m.diff != null && m.diff_pct != null) {
                    diffBadge = `<span class="badge" style="background-color: #FFF3E0; color: #C2410C; font-size: 11px; font-weight: 600; white-space: nowrap;">+${formatCurrency(m.diff)} (${formatPricingPct(m.diff_pct)})</span>`;
                }

                html += `
                    <tr>
                        <td class="col-pricing-sku-sticky" style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E); white-space: nowrap;">${escapeHtml(m.sku_code)}</td>
                        <td class="col-pricing-name-sticky"><strong>${escapeHtml(m.item_name)}</strong></td>
                        <td style="text-align: center; white-space: nowrap;"><span class="tab-badge-pill" style="font-size: 11px;">${escapeHtml(m.size || '-')}</span></td>
                        <td style="text-align: right; background-color: #FAF9F8; font-weight: 600; white-space: nowrap;">${fmtCellPrice(m.hcm_pos)}</td>
                        <td style="text-align: right; background-color: #FAF9F8; white-space: nowrap;">${fmtCellPrice(m.hcm_web)}</td>
                        <td style="text-align: right; background-color: #FFF9F5; font-weight: 600; color: #C2410C; white-space: nowrap;">${fmtCellPrice(m.hn_pos)}</td>
                        <td style="text-align: right; background-color: #FFF9F5; white-space: nowrap;">${fmtCellPrice(m.hn_web)}</td>
                        <td style="text-align: right; background-color: #F4FAF7; font-weight: 600; color: #2E7D32; white-space: nowrap;">${fmtCellPrice(m.dn_pos)}</td>
                        <td style="text-align: right; background-color: #F4FAF7; white-space: nowrap;">${fmtCellPrice(m.dn_web)}</td>
                        <td style="text-align: right; color: #2E7D32; font-weight: 600; white-space: nowrap;">${fmtCellPrice(m.min_price)}</td>
                        <td style="text-align: right; color: #C2410C; font-weight: 600; white-space: nowrap;">${fmtCellPrice(m.max_price)}</td>
                        <td class="col-pricing-right-sticky" style="text-align: center; white-space: nowrap;">${diffBadge}</td>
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
        const fromInput = document.getElementById('filterHistoryFromDate');
        const toInput = document.getElementById('filterHistoryToDate');

        const filters = {
            search: sInput ? sInput.value : pricingState.historySearch,
            market: mSelect ? mSelect.value : pricingState.historyMarket,
            fromDate: fromInput ? fromInput.value : pricingState.historyFromDate,
            toDate: toInput ? toInput.value : pricingState.historyToDate,
            page: pricingState.historyPage,
            pageSize: pricingState.historyPageSize
        };

        const res = await ReveAdminAPI.getPricingHistory(filters);

        const countLbl = document.getElementById('historyFilterCountLabel');
        if (countLbl) countLbl.textContent = `${res.total} bản ghi lịch sử`;

        const tbody = document.getElementById('pricingHistoryTableBody');
        if (tbody) {
            if (res.data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="11" style="text-align: center; padding: 30px;">Chưa có bản ghi lịch sử điều chỉnh nào phù hợp.</td></tr>`;
            } else {
                let html = '';
                res.data.forEach(h => {
                    const diffVal = Number(h.price_diff) || 0;
                    const diffSign = diffVal > 0 ? `+${formatCurrency(diffVal)}` : (diffVal < 0 ? `−${formatCurrency(Math.abs(diffVal))}` : '0 đ');
                    const diffColor = diffVal > 0 ? '#C2410C' : (diffVal < 0 ? '#2E7D32' : '#7A6E65');
                    const cleanItemName = String(h.item_name || '').replace(/\s*Size\s+/gi, ' ').trim();
                    const scopeLabel = formatHistoryScopeLabel(h.market_code, h.channel_code);
                    const effFormatted = formatPricingDateTime(h.effective_from, true);
                    const statusBadge = h.status === 'UPCOMING'
                        ? '<span class="badge-status badge-pending" style="font-size: 11px; padding: 2px 7px; white-space: nowrap;">Sắp áp dụng</span>'
                        : '<span class="badge-status badge-completed" style="font-size: 11px; padding: 2px 7px; white-space: nowrap;">Đã áp dụng</span>';

                    html += `
                        <tr>
                            <td style="font-family: monospace; font-size: 11.5px; color: #1565C0; white-space: nowrap;">${escapeHtml(h.id)}</td>
                            <td class="col-pricing-sku-sticky" style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E); white-space: nowrap;">${escapeHtml(h.sku_code)}</td>
                            <td class="col-pricing-name-sticky"><strong>${escapeHtml(cleanItemName)}</strong> <span style="font-size: 11px; color: #7A6E65;">(${escapeHtml(h.size || '-')})</span></td>
                            <td style="white-space: nowrap;"><span class="tab-badge-pill" style="font-size: 11px;">${escapeHtml(scopeLabel)}</span></td>
                            <td style="text-align: right; color: #616161; white-space: nowrap;">${formatCurrency(h.old_price)}</td>
                            <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); white-space: nowrap;">${formatCurrency(h.new_price)}</td>
                            <td style="text-align: right; font-weight: 600; color: ${diffColor}; white-space: nowrap;">${diffSign}</td>
                            <td style="font-size: 12px; text-align: center; white-space: nowrap;">${effFormatted}</td>
                            <td style="font-size: 12px;">${escapeHtml(cleanPerformerDisplay(h.created_by))}</td>
                            <td style="font-size: 12px; max-width: 260px;">
                                <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: help;" title="${escapeHtml(h.reason)}" onclick="ReveAdminApp.showToast(${JSON.stringify(String(h.reason || ''))}, 'info')">${escapeHtml(h.reason)}</div>
                            </td>
                            <td style="text-align: center; white-space: nowrap;">${statusBadge}</td>
                        </tr>
                    `;
                });
                tbody.innerHTML = html;
            }
        }

        renderHistoryPagination(res);
    }

    function renderHistoryPagination(res) {
        const info = document.getElementById('historyPaginationInfo');
        const buttons = document.getElementById('historyPaginationButtons');
        if (info) {
            if (res.total === 0) info.textContent = 'Hiển thị 0 bản ghi';
            else {
                const startIdx = ((res.page || 1) - 1) * (res.pageSize || 15) + 1;
                const endIdx = Math.min((res.page || 1) * (res.pageSize || 15), res.total);
                info.textContent = `Hiển thị ${startIdx}–${endIdx} / ${res.total} bản ghi`;
            }
        }
        if (!buttons) return;
        const totalPages = res.totalPages || 1;
        const page = res.page || 1;
        if (res.total === 0 || totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }
        let html = `<button type="button" class="pagination-btn" onclick="ReveAdminApp.setHistoryPage(${page - 1})" ${page <= 1 ? 'disabled' : ''}>‹</button>`;
        for (let p = 1; p <= totalPages; p++) {
            html += `<button type="button" class="pagination-btn ${p === page ? 'active' : ''}" onclick="ReveAdminApp.setHistoryPage(${p})">${p}</button>`;
        }
        html += `<button type="button" class="pagination-btn" onclick="ReveAdminApp.setHistoryPage(${page + 1})" ${page >= totalPages ? 'disabled' : ''}>›</button>`;
        buttons.innerHTML = html;
    }

    function setHistoryPage(p) {
        if (p < 1) return;
        pricingState.historyPage = p;
        renderPricingHistoryTab();
    }

    function onHistorySearchInput(val) {
        pricingState.historySearch = val;
        pricingState.historyPage = 1;
        renderPricingHistoryTab();
    }

    function onHistoryFilterChange() {
        const mSelect = document.getElementById('filterHistoryMarket');
        const fromInput = document.getElementById('filterHistoryFromDate');
        const toInput = document.getElementById('filterHistoryToDate');
        if (mSelect) pricingState.historyMarket = mSelect.value;
        if (fromInput) pricingState.historyFromDate = fromInput.value;
        if (toInput) pricingState.historyToDate = toInput.value;
        pricingState.historyPage = 1;
        renderPricingHistoryTab();
    }

    function resetHistoryFilters() {
        pricingState.historyMarket = 'ALL';
        pricingState.historySearch = '';
        pricingState.historyFromDate = '';
        pricingState.historyToDate = '';
        pricingState.historyPage = 1;
        if (document.getElementById('searchHistoryInput')) document.getElementById('searchHistoryInput').value = '';
        if (document.getElementById('filterHistoryMarket')) document.getElementById('filterHistoryMarket').value = 'ALL';
        if (document.getElementById('filterHistoryFromDate')) document.getElementById('filterHistoryFromDate').value = '';
        if (document.getElementById('filterHistoryToDate')) document.getElementById('filterHistoryToDate').value = '';
        renderPricingHistoryTab();
    }

    // ========================================================
    // TAB 4: DANH MỤC BẢNG GIÁ
    // ========================================================
    function renderPriceBooksTab() {
        const tbody = document.getElementById('priceBooksTableBody');
        const countLbl = document.getElementById('booksCountLabel');
        const books = Array.isArray(pricingState.cachedBooks) ? pricingState.cachedBooks : [];
        if (countLbl) countLbl.textContent = `${books.length} bảng giá đang quản lý`;
        if (!tbody) return;

        const branchDescMap = {
            'PB-BASE-2024': 'Áp dụng mặc định cho TP.HCM (HCM-01 — Rêve Võ Văn Ngân, HCM-02 — Rêve Lê Thánh Tôn, HCM-03 — Rêve Phan Văn Trị) và các phạm vi chưa có bảng giá riêng',
            'PB-MKT-HN': 'HN-01 — Rêve Xuân Thủy, HN-02 — Rêve Tràng Tiền',
            'PB-MKT-DN': 'DN-01 — Rêve Bạch Đằng'
        };
        const targetMap = {
            'PB-BASE-2024': 'Toàn hệ thống (Giá mặc định)',
            'PB-MKT-HN': 'Thị trường Hà Nội',
            'PB-MKT-DN': 'Thị trường Đà Nẵng'
        };

        const sorted = books.slice().sort((a, b) => (Number(b.priority) || 0) - (Number(a.priority) || 0));
        tbody.innerHTML = sorted.map(b => {
            const isBase = b.scope_type === 'GLOBAL_BASE';
            const scopeLabel = isBase ? 'Toàn hệ thống' : 'Thị trường';
            const scopeBg = isBase ? '#FFF3E0' : (b.market_code === 'DN' ? '#E8F5E9' : '#E3F2FD');
            const scopeColor = isBase ? '#F57C00' : (b.market_code === 'DN' ? '#2E7D32' : '#1565C0');
            const taxPct = b.default_tax_rate != null ? `${Math.round(Number(b.default_tax_rate) * 100)}% (${b.is_tax_inclusive !== false ? 'Đã gồm' : 'Chưa gồm'})` : 'Chưa khai báo';
            const effText = b.effective_from ? `Từ ${formatPricingDateTime(b.effective_from, false)}` : '-';
            const priorityText = isBase ? `${b.priority || 100} (Giá cơ sở)` : `${b.priority || 200} (Theo thị trường)`;

            return `
                <tr>
                    <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0; white-space: nowrap;">${escapeHtml(b.code)}</strong></td>
                    <td>
                        <strong>${escapeHtml(b.name)}</strong>
                        <div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); margin-top: 2px;">${escapeHtml(branchDescMap[b.code] || '')}</div>
                    </td>
                    <td style="white-space: nowrap;"><span class="tab-badge-pill" style="background-color: ${scopeBg}; color: ${scopeColor};">${scopeLabel}</span></td>
                    <td>${escapeHtml(targetMap[b.code] || b.market_code || 'Toàn hệ thống')}</td>
                    <td style="text-align: center; white-space: nowrap;"><strong style="color: ${isBase ? '#2C1810' : '#E65100'};">${priorityText}</strong></td>
                    <td style="text-align: center; white-space: nowrap;">${taxPct}</td>
                    <td style="font-size: 12px; text-align: center; white-space: nowrap;">${effText}</td>
                    <td style="text-align: center; white-space: nowrap;"><span class="badge-status ${b.is_active !== false ? 'badge-completed' : 'badge-cancelled'}">${b.is_active !== false ? 'Đang áp dụng' : 'Ngừng áp dụng'}</span></td>
                </tr>
            `;
        }).join('');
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
            if (cogsDisplay) cogsDisplay.textContent = Number(item.cogs || 0) > 0 ? formatCurrency(item.cogs) : 'Chưa có giá vốn';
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
        const cogs = Number(item.cogs || 0);
        const taxRate = item.tax_rate != null ? Number(item.tax_rate) : 0.08;

        const diffDisplay = document.getElementById('adjustPriceDiffDisplay');
        const netRevDisplay = document.getElementById('adjustPriceNetRevDisplay');
        const gpDisplay = document.getElementById('adjustPriceGrossProfitDisplay');
        const marginDisplay = document.getElementById('adjustPriceMarginDisplay');
        const warningAlert = document.getElementById('adjustPriceWarningAlert');

        const priceDiff = newPrice - oldPrice;
        const diffPct = oldPrice > 0 ? Number(((priceDiff / oldPrice) * 100).toFixed(1)) : 0;
        const sign = priceDiff >= 0 ? '+' : '';

        if (diffDisplay) diffDisplay.textContent = `${sign}${formatCurrency(priceDiff)} (${sign}${formatPricingPct(diffPct)})`;

        const netRev = newPrice / (1 + taxRate);
        const grossProfit = cogs > 0 ? (netRev - cogs) : null;
        const marginPct = (netRev > 0 && cogs > 0) ? Number(((grossProfit / netRev) * 100).toFixed(1)) : null;

        if (netRevDisplay) netRevDisplay.textContent = formatCurrency(Math.round(netRev));
        if (gpDisplay) {
            gpDisplay.textContent = grossProfit != null ? formatCurrency(Math.round(grossProfit)) : 'Chưa có giá vốn';
            if (grossProfit != null && grossProfit < 0) gpDisplay.style.color = '#C62828';
            else gpDisplay.style.color = '#2E7D32';
        }
        if (marginDisplay) {
            marginDisplay.textContent = marginPct != null ? formatPricingPct(marginPct) : '—';
            if (marginPct != null && marginPct < 62) marginDisplay.style.color = '#C62828';
            else marginDisplay.style.color = '#00796B';
        }

        if (warningAlert) {
            if (newPrice > 0 && cogs > 0 && newPrice < cogs) {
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
        const effectiveToInput = document.getElementById('adjustPriceEffectiveTo');
        const reasonArea = document.getElementById('adjustPriceReason');
        const checkEl = document.getElementById('adjustPriceConfirmCheck');

        if (!itemSelect || !newPriceInput || !reasonArea) return;

        const skuCode = itemSelect.value;
        const market = mSelect ? mSelect.value : 'ALL';
        const channel = chSelect ? chSelect.value : 'ALL';
        const newPrice = Number(newPriceInput.value) || 0;
        const effectiveFrom = effectiveFromInput ? effectiveFromInput.value : '';
        const effectiveTo = effectiveToInput ? effectiveToInput.value : '';
        const reason = reasonArea.value ? reasonArea.value.trim() : '';

        if (newPrice <= 0) {
            showToast('Vui lòng nhập mức giá bán hợp lệ lớn hơn 0 VNĐ.', 'warning');
            return;
        }

        if (effectiveFrom && effectiveTo && new Date(effectiveTo) <= new Date(effectiveFrom)) {
            showToast('Thời gian kết thúc hiệu lực phải sau thời gian bắt đầu.', 'warning');
            return;
        }

        if (reason.length < 3) {
            showToast('Vui lòng nhập lý do điều chỉnh giá để lưu vào lịch sử.', 'warning');
            return;
        }

        if (checkEl && !checkEl.checked) {
            showToast('Vui lòng tích chọn xác nhận áp dụng mức giá.', 'warning');
            return;
        }

        try {
            const currentAdmin = ReveAdminAPI.getCurrentAdmin();
            const actorLabel = currentAdmin ? `${cleanPerformerDisplay(currentAdmin.fullName)} (${ReveAdminAPI.formatRoleName(currentAdmin.role)})` : 'Quản trị viên';
            const res = await ReveAdminAPI.savePriceAdjustment({
                skuCode,
                market,
                channel,
                newPrice,
                effectiveFrom,
                effectiveTo,
                reason,
                createdBy: actorLabel
            });

            closeModal('modalAdjustPrice');
            showToast(res.scheduled
                ? `Đã lên lịch áp dụng giá mới cho ${res.item.item_name}: ${formatCurrency(newPrice)}`
                : `Đã cập nhật mức giá mới cho ${res.item.item_name}: ${formatCurrency(newPrice)}`, 'success');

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
            showToast('Đang xuất file Excel bảng giá...', 'info');
            const res = await ReveAdminAPI.exportPricingExcel({
                includeBooks: pricingState.activeTab === 'books',
                filters: {
                    scope: pricingState.scope,
                    channel: pricingState.channel,
                    category: pricingState.category,
                    itemType: pricingState.itemType,
                    search: pricingState.search,
                    compareCategory: pricingState.compareCategory,
                    compareSearch: pricingState.compareSearch,
                    historyMarket: pricingState.historyMarket,
                    historySearch: pricingState.historySearch,
                    historyFromDate: pricingState.historyFromDate,
                    historyToDate: pricingState.historyToDate
                }
            });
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
    // ========================================================
    let _lastReportsData = null;
    let _repSalesChart = null;
    let _repYoyChart = null;
    let _repDowChart = null;

    let _repCatMixChart = null;
    let _repTopProdChart = null;
    let _repBranchesChart = null;
    let _repChannelsChart = null;
    let _repCustSegChart = null;
    let _repPromoChart = null;
    let _dssMatrixChart = null;

    function toggleReportsExportMenu(forceState) {
        const menu = document.getElementById('repExportDropdownMenu');
        if (!menu) return;
        const show = forceState !== undefined ? Boolean(forceState) : (menu.style.display === 'none' || !menu.style.display);
        menu.style.display = show ? 'block' : 'none';
    }

    if (typeof document !== 'undefined' && !window._repExportOutsideBound) {
        window._repExportOutsideBound = true;
        document.addEventListener('click', (ev) => {
            const wrap = ev.target?.closest?.('.rep-export-dropdown');
            if (!wrap) toggleReportsExportMenu(false);
        });
    }

    function switchReportsTab(tabKey) {
        state.reportsActiveTab = tabKey || 'sales';
        const tabs = ['sales', 'catalog', 'markets', 'channels', 'promos', 'trends', 'dss'];
        tabs.forEach(k => {
            const btn = document.getElementById(`reportsTabBtn-${k}`);
            const pane = document.getElementById(`reportsTabContent-${k}`);
            if (btn) btn.classList.toggle('active', k === state.reportsActiveTab);
            if (pane) {
                pane.classList.toggle('active', k === state.reportsActiveTab);
                pane.style.display = (k === state.reportsActiveTab) ? 'block' : 'none';
            }
        });
        if (state.reportsActiveTab === 'dss') {
            renderDssTab();
        }
        // Đảm bảo Chart.js resize đúng kích thước khi chuyển tab
        requestAnimationFrame(() => {
            [_repSalesChart, _repCatMixChart, _repTopProdChart, _repBranchesChart, _repChannelsChart, _repCustSegChart, _repPromoChart, _repYoyChart, _repDowChart, _dssMatrixChart]
                .forEach(ch => { if (ch && typeof ch.resize === 'function') try { ch.resize(); } catch {} });
        });
    }

    let _lastDssData = null;
    let _lastScenarioData = null;

    function renderDssProductMatrix() {
        const matTbody = document.getElementById('dssProductMatrixTbody');
        const catSel = document.getElementById('dssMatrixCategorySelect');
        if (!matTbody || !_lastDssData) return;

        const allMatrix = _lastDssData.productMatrix || [];
        if (catSel && catSel.options.length <= 1 && allMatrix.length > 0) {
            const cats = [...new Set(allMatrix.map(p => p.category).filter(Boolean))];
            cats.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c;
                opt.textContent = c;
                catSel.appendChild(opt);
            });
            if (cats.includes('Trà')) catSel.value = 'Trà';
        }

        const selectedCat = catSel?.value || 'ALL';
        const filtered = selectedCat === 'ALL' ? allMatrix : allMatrix.filter(p => p.category === selectedCat);

        matTbody.innerHTML = filtered.slice(0, 30).map(p => {
            const qColor = p.quadrant === 'Bán nhiều, LN đơn vị cao' ? '#2E7D32' : (p.quadrant === 'Bán nhiều, LN đơn vị thấp' ? '#C2410C' : (p.quadrant === 'Bán ít, LN đơn vị cao' ? '#1565C0' : '#777'));
            return `
                <tr>
                    <td><strong>${escapeHtml(p.name)}</strong></td>
                    <td>${escapeHtml(p.category)}</td>
                    <td style="text-align:right;">${formatNumberVi(p.qty)}</td>
                    <td style="text-align:right;">${formatCurrency(p.unit_gp)}</td>
                    <td style="text-align:center;">${formatPercentageVi(p.margin_pct)}</td>
                    <td><strong style="color:${qColor}; font-size:12px;">${escapeHtml(p.quadrant)}</strong></td>
                </tr>
            `;
        }).join('');

        // Biểu đồ phân tán 2 chiều
        const ctxMat = document.getElementById('chartDssProductMatrix')?.getContext('2d');
        if (ctxMat && typeof Chart !== 'undefined') {
            if (_dssMatrixChart) _dssMatrixChart.destroy();
            const qColors = {
                'Bán nhiều, LN đơn vị cao': '#2E7D32',
                'Bán nhiều, LN đơn vị thấp': '#E65100',
                'Bán ít, LN đơn vị cao': '#1565C0',
                'Bán ít, LN đơn vị thấp': '#8A7D77'
            };
            const groups = {};
            filtered.forEach(p => {
                const q = p.quadrant || 'Khác';
                if (!groups[q]) groups[q] = [];
                groups[q].push({ x: p.qty, y: p.unit_gp, name: p.name, category: p.category, margin_pct: p.margin_pct, quadrant: q });
            });
            const datasets = Object.keys(groups).map(q => ({
                label: q,
                data: groups[q],
                backgroundColor: qColors[q] || '#8C292E',
                pointRadius: 6,
                pointHoverRadius: 8
            }));
            _dssMatrixChart = new Chart(ctxMat, {
                type: 'scatter',
                data: { datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    const raw = ctx.raw;
                                    return `${raw.name} (${raw.category}): ${formatNumberVi(raw.x)} món | LN/đv ${formatCurrency(raw.y)} (${formatPercentageVi(raw.margin_pct)}) — ${raw.quadrant}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: { title: { display: true, text: 'Số lượng bán' }, grid: { color: '#F0E8DF' } },
                        y: { title: { display: true, text: 'Lợi nhuận gộp / đơn vị (đ)' }, ticks: { callback: v => formatNumberVi(v) + ' đ' }, grid: { color: '#F0E8DF' } }
                    }
                }
            });
        }
    }

    async function renderDssTab() {
        try {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            const group = document.getElementById('dssGroupFilter')?.value || 'ALL';
            const priority = document.getElementById('dssPriorityFilter')?.value || 'ALL';
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const dss = await ReveAdminAPI.getDecisionSupportData(scope, { period, group, priority });
            _lastDssData = dss;

            const allF = dss.findings || [];
            setElText('dssKpiTotal', formatNumberVi(allF.length));
            setElText('dssKpiHigh', formatNumberVi(allF.filter(f => f.priority === 'HIGH').length));
            setElText('dssKpiMedium', formatNumberVi(allF.filter(f => f.priority === 'MEDIUM').length));
            setElText('dssKpiLow', formatNumberVi(allF.filter(f => f.priority === 'LOW').length));

            const covStrip = document.getElementById('dssGroupCoverageStrip');
            if (covStrip && Array.isArray(dss.groupCoverage)) {
                const partials = dss.groupCoverage.filter(g => g.status !== 'FULL');
                if (partials.length > 0) {
                    covStrip.innerHTML = partials.map(g =>
                        `<span title="${escapeHtml(g.note)}" style="background:#FFF8E1; color:#C2410C; font-size:11.5px; font-weight:600; padding:4px 10px; border-radius:4px; border:1px solid rgba(194,65,12,0.18);"><i class="fa-solid fa-triangle-exclamation" style="margin-right:4px;"></i>${escapeHtml(g.label)}: ${escapeHtml(g.note)}</span>`
                    ).join('');
                } else {
                    covStrip.innerHTML = '';
                }
            }

            const tbody = document.getElementById('dssFindingsTbody');
            if (tbody) {
                const priMap = { HIGH: { label: 'Cao', cls: 'badge-cancelled' }, MEDIUM: { label: 'Trung bình', cls: 'badge-pending' }, LOW: { label: 'Thấp', cls: 'badge-confirmed' } };
                if (allF.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:18px; color:var(--color-text-muted);">Không có nhận định hay đề xuất nào khớp bộ lọc hiện tại.</td></tr>';
                } else {
                    tbody.innerHTML = allF.map(f => {
                        const p = priMap[f.priority] || priMap.MEDIUM;
                        const shortRec = f.recommendation && f.recommendation.length > 90 ? f.recommendation.slice(0, 88) + '…' : (f.recommendation || '');
                        return `
                            <tr>
                                <td><strong>${escapeHtml(f.groupLabel)}</strong></td>
                                <td><strong>${escapeHtml(f.title)}</strong></td>
                                <td>${escapeHtml(f.targetObject)}</td>
                                <td style="font-size:12px;">${escapeHtml(f.evidenceValue)}</td>
                                <td style="text-align:center;"><span class="badge-status ${p.cls}">${p.label}</span></td>
                                <td style="font-size:12px;">${escapeHtml(shortRec)}</td>
                                <td style="text-align:center;">
                                    <button type="button" class="btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="ReveAdminApp.openDssDetailModal('${escapeHtml(f.id)}')">Xem chi tiết</button>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            }

            renderDssProductMatrix();
        } catch (err) {
            console.error('[FE-05G.3] renderDssTab error:', err);
        }
    }

    function openDssDetailModal(findingId) {
        if (!_lastDssData) return;
        const f = (_lastDssData.findings || []).find(x => x.id === findingId);
        if (!f) return;
        const modal = document.getElementById('modalDssDetail');
        if (!modal) return;
        const natureLabels = {
            CALCULATED_FROM_DATA: 'Tính trực tiếp từ dữ liệu đối soát',
            RULE_BASED_FINDING: 'Nhận định theo quy tắc nghiệp vụ',
            ASSUMPTION_TO_VERIFY: 'Giả định tham chiếu cần kiểm chứng'
        };
        const priLabels = { HIGH: 'Ưu tiên cao', MEDIUM: 'Ưu tiên trung bình', LOW: 'Ưu tiên thấp' };
        setElText('dssModalRuleBadge', `${f.groupLabel} · ${priLabels[f.priority] || ''} · ${natureLabels[f.nature] || ''}`);
        setElText('dssModalTitle', f.title);
        const body = document.getElementById('dssModalBody');
        if (body) {
            body.innerHTML = `
                <div style="display:grid; gap:10px;">
                    <div><strong>Đối tượng &amp; phạm vi:</strong> ${escapeHtml(f.targetObject)}</div>
                    <div><strong>Kỳ phân tích:</strong> ${escapeHtml(f.periodLabel)}</div>
                    <div><strong>Số liệu minh chứng (${escapeHtml(f.evidenceMetric)}):</strong><br/><span style="color:#8C292E; font-weight:600;">${escapeHtml(f.evidenceValue)}</span></div>
                    <div><strong>Tiêu chí đánh giá:</strong> ${escapeHtml(f.criteria)}</div>
                    <div><strong>Các yếu tố cần kiểm tra thêm:</strong> ${escapeHtml(f.factorsToVerify)}</div>
                    <div style="background:#FAF8F5; padding:10px 12px; border-radius:6px; border-left:3px solid #2E7D32;">
                        <strong>Đề xuất xử lý:</strong> ${escapeHtml(f.recommendation)}
                    </div>
                </div>
            `;
        }
        const goBtn = document.getElementById('dssModalGoLinkBtn');
        if (goBtn) {
            const targetLabels = {
                branches: 'Xem chi nhánh',
                costs: 'Xem chi phí & lợi nhuận',
                pricing: 'Xem bảng giá',
                products: 'Xem sản phẩm',
                combos: 'Xem combo',
                promotions: 'Xem khuyến mãi',
                customers: 'Xem khách hàng',
                inventory: 'Xem tồn kho',
                suppliers: 'Xem nhà cung cấp',
                employees: 'Xem lịch làm việc',
                reports: 'Xem báo cáo'
            };
            const canNav = f.targetView && f.targetView !== 'reports' && (!window.ReveAdminAccess || !state.accessCtx || ReveAdminAccess.canRoute(state.accessCtx, f.targetView));
            goBtn.style.display = canNav ? 'inline-flex' : 'none';
            goBtn.textContent = (targetLabels[f.targetView] || 'Đi tới phân hệ xử lý') + ' →';
            goBtn.onclick = () => {
                modal.style.display = 'none';
                if (canNav && f.targetView) switchTab(f.targetView);
            };
        }
        modal.style.display = 'flex';
    }

    async function exportDssExcel() {
        try {
            if (!_lastDssData) await renderDssTab();
            const filters = {
                period: document.getElementById('reportsPeriodSelect')?.value || 'month',
                group: document.getElementById('dssGroupFilter')?.value || 'ALL',
                priority: document.getElementById('dssPriorityFilter')?.value || 'ALL'
            };
            const res = await ReveAdminAPI.exportDssExcel(_lastDssData, filters);
            showToast(`Đã xuất file phân tích (${res.rows} dòng): ${res.fileName}`, 'success');
        } catch (err) {
            showToast('Lỗi xuất Excel DSS: ' + err.message, 'error');
        }
    }

    const _simCharts = { comparison: null, breakEven: null };

    function _destroySimChart(key, canvasEl) {
        if (_simCharts[key]) {
            try { _simCharts[key].destroy(); } catch (_) { }
            _simCharts[key] = null;
        }
        if (typeof Chart !== 'undefined' && typeof Chart.getChart === 'function' && canvasEl) {
            const existing = Chart.getChart(canvasEl);
            if (existing) {
                try { existing.destroy(); } catch (_) { }
            }
        }
    }

    function onSimScopeOrModeChange() {
        const mode = document.getElementById('simModeSelect')?.value || 'financial';
        const revWrap = document.getElementById('simRevDeltaWrap');
        const priceWrap = document.getElementById('simPriceDeltaWrap');
        const qtyWrap = document.getElementById('simQtyDeltaWrap');
        const revEl = document.getElementById('simRevDelta');
        const priceEl = document.getElementById('simPriceDelta');
        const qtyEl = document.getElementById('simQtyDelta');

        if (mode === 'price_qty') {
            if (revWrap) revWrap.style.display = 'none';
            if (revEl) revEl.value = '0';
            if (priceWrap) priceWrap.style.display = '';
            if (qtyWrap) qtyWrap.style.display = '';
        } else {
            if (revWrap) revWrap.style.display = '';
            if (priceWrap) priceWrap.style.display = 'none';
            if (qtyWrap) qtyWrap.style.display = 'none';
            if (priceEl) priceEl.value = '0';
            if (qtyEl) qtyEl.value = '0';
        }
        runScenarioSimulation();
    }

    async function syncBreakEvenFromBase(onlyIfEmpty = false) {
        try {
            const branchCode = document.getElementById('simBranchSelect')?.value || 'all';
            const period = document.getElementById('simPeriodSelect')?.value || 'month';
            const revEl = document.getElementById('beRevenue');
            const varEl = document.getElementById('beVariableCosts');
            const fixEl = document.getElementById('beFixedCosts');
            if (!revEl || !varEl || !fixEl) return;
            if (onlyIfEmpty && Number(revEl.value || 0) > 0 && revEl.dataset.syncedOnce === '1') return;

            let sim = _lastScenarioData;
            if (!sim || sim.inputs?.branchCode !== branchCode || sim.inputs?.period !== period) {
                sim = await ReveAdminAPI.simulateBusinessScenario({ branchCode, period });
            }
            if (sim && sim.base) {
                revEl.value = Math.round(sim.base.revenue || 0);
                varEl.value = Math.round(sim.base.cogs || 0);
                // Đồng bộ theo giả định 85% chi phí vận hành là định phí giống Tab Tổng quan
                fixEl.value = Math.round((sim.base.opex || 0) * 0.85);
                revEl.dataset.syncedOnce = '1';
                runBreakEvenCalc();
            }
        } catch (err) {
            console.warn('[FE-05N.1] syncBreakEvenFromBase:', err);
        }
    }

    function renderSimComparisonChart(sim) {
        const canvas = document.getElementById('chartSimComparison');
        if (!canvas || typeof Chart === 'undefined' || !sim) return;
        _destroySimChart('comparison', canvas);
        const labels = ['Doanh thu thuần', 'Giá vốn', 'Lợi nhuận gộp', 'Chi phí vận hành', 'Lợi nhuận sau CPVH'];
        const baseVals = [
            sim.base.revenue,
            sim.base.cogs,
            sim.base.grossProfit,
            sim.base.opex,
            sim.base.operatingProfit
        ];
        const simVals = [
            sim.simulated.revenue,
            sim.simulated.cogs,
            sim.simulated.grossProfit,
            sim.simulated.opex,
            sim.simulated.operatingProfit
        ];
        _simCharts.comparison = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Kỳ cơ sở (Thực tế)',
                        data: baseVals,
                        backgroundColor: 'rgba(148, 163, 184, 0.78)',
                        borderColor: '#64748B',
                        borderWidth: 1,
                        borderRadius: 4
                    },
                    {
                        label: 'Kịch bản giả định',
                        data: simVals,
                        backgroundColor: 'rgba(21, 101, 192, 0.82)',
                        borderColor: '#1565C0',
                        borderWidth: 1,
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y || 0)}`
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            font: { size: 10 },
                            callback: (v) => `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                        }
                    },
                    x: { ticks: { font: { size: 10.5 } } }
                }
            }
        });
    }

    function renderBreakEvenChart(res) {
        const canvas = document.getElementById('chartBreakEven');
        if (!canvas || typeof Chart === 'undefined') return;
        _destroySimChart('breakEven', canvas);
        if (!res || !res.valid) return;

        const maxRev = Math.max(res.revenue || 0, res.breakEvenRevenue || 0, 1000000) * 1.35;
        const varRatio = res.revenue > 0 ? (res.variableCosts / res.revenue) : 0;
        const steps = 6;
        const xPoints = [];
        const revLine = [];
        const costLine = [];
        for (let i = 0; i <= steps; i++) {
            const x = Math.round((maxRev / steps) * i);
            xPoints.push(`${Math.round(x / 1000000).toLocaleString('vi-VN')} tr`);
            revLine.push(x);
            costLine.push(Math.round(res.fixedCosts + x * varRatio));
        }

        _simCharts.breakEven = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: xPoints,
                datasets: [
                    {
                        label: 'Đường Doanh thu',
                        data: revLine,
                        borderColor: '#1565C0',
                        backgroundColor: 'rgba(21, 101, 192, 0.1)',
                        borderWidth: 2.5,
                        tension: 0,
                        pointRadius: 3
                    },
                    {
                        label: 'Tổng chi phí (Định phí + Biến phí)',
                        data: costLine,
                        borderColor: '#C62828',
                        backgroundColor: 'rgba(198, 40, 40, 0.08)',
                        borderWidth: 2.5,
                        borderDash: [5, 4],
                        tension: 0,
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y || 0)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            font: { size: 10 },
                            callback: (v) => `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                        }
                    },
                    x: { ticks: { font: { size: 10 } } }
                }
            }
        });
    }

    async function runScenarioSimulation() {
        try {
            const mode = document.getElementById('simModeSelect')?.value || 'financial';
            const branchCode = document.getElementById('simBranchSelect')?.value || 'all';
            const period = document.getElementById('simPeriodSelect')?.value || 'month';
            const params = {
                branchCode,
                period,
                revDeltaPct: mode === 'financial' ? Number(document.getElementById('simRevDelta')?.value || 0) : 0,
                cogsDeltaPct: Number(document.getElementById('simCogsDelta')?.value || 0),
                opexDeltaPct: Number(document.getElementById('simOpexDelta')?.value || 0),
                priceDeltaPct: mode === 'price_qty' ? Number(document.getElementById('simPriceDelta')?.value || 0) : 0,
                qtyDeltaPct: mode === 'price_qty' ? Number(document.getElementById('simQtyDelta')?.value || 0) : 0
            };
            const sim = await ReveAdminAPI.simulateBusinessScenario(params);
            sim.inputs = Object.assign({}, sim.inputs, { branchCode, period, mode });
            _lastScenarioData = sim;
            setElText('simResultDisclaimer', `${sim.disclaimer} (${sim.scopeLabel} · ${sim.periodLabel})`);
            const tbody = document.getElementById('simComparisonTbody');
            if (tbody) {
                const rows = [
                    ['Doanh thu thuần', sim.base.revenue, sim.simulated.revenue, sim.delta.revenue],
                    ['Giá vốn hàng bán', sim.base.cogs, sim.simulated.cogs, sim.delta.cogs],
                    ['Lợi nhuận gộp', sim.base.grossProfit, sim.simulated.grossProfit, sim.delta.grossProfit],
                    ['Chi phí vận hành', sim.base.opex, sim.simulated.opex, sim.delta.opex],
                    ['Lợi nhuận sau CPVH (Giả định)', sim.base.operatingProfit, sim.simulated.operatingProfit, sim.delta.operatingProfit]
                ];
                tbody.innerHTML = rows.map(r => {
                    const sign = r[3] > 0 ? '+' : '';
                    const col = r[3] > 0 ? '#2E7D32' : (r[3] < 0 ? '#C62828' : '#555');
                    return `
                        <tr>
                            <td><strong>${r[0]}</strong></td>
                            <td style="text-align:right;">${formatCurrency(r[1])}</td>
                            <td style="text-align:right; font-weight:700; color:#1565C0;">${formatCurrency(r[2])}</td>
                            <td style="text-align:right; font-weight:700; color:${col};">${sign}${formatCurrency(r[3])}</td>
                        </tr>
                    `;
                }).join('');
            }
            renderSimComparisonChart(sim);
        } catch (err) {
            showToast('Lỗi chạy mô phỏng: ' + err.message, 'error');
        }
    }

    function resetScenarioSimulation() {
        ['simRevDelta', 'simCogsDelta', 'simOpexDelta', 'simPriceDelta', 'simQtyDelta'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '0';
        });
        onSimScopeOrModeChange();
    }

    async function runBreakEvenCalc() {
        const params = {
            revenue: Number(document.getElementById('beRevenue')?.value || 0),
            variableCosts: Number(document.getElementById('beVariableCosts')?.value || 0),
            fixedCosts: Number(document.getElementById('beFixedCosts')?.value || 0)
        };
        const box = document.getElementById('beResultBox');
        if (params.revenue <= 0) {
            if (box) box.innerHTML = '<span style="color:#666;">Nhập giá bán / doanh thu đơn vị &gt; 0 để tính điểm hòa vốn.</span>';
            renderBreakEvenChart(null);
            return;
        }
        let res;
        try {
            res = typeof ReveAdminAPI.simulateBreakEven === 'function'
                ? await ReveAdminAPI.simulateBreakEven(params)
                : ReveAdminAPI.calculateBreakEven(params);
        } catch (err) {
            if (box) box.innerHTML = `<span style="color:#C62828; font-weight:600;">${escapeHtml(err.message || 'Lỗi tính hòa vốn')}</span>`;
            renderBreakEvenChart(null);
            return;
        }
        if (!box) return;
        if (!res.valid) {
            box.innerHTML = `<span style="color:#C62828; font-weight:600;">Không tồn tại điểm hòa vốn (${escapeHtml(res.reason || 'Biên đóng góp <= 0')})</span>`;
            renderBreakEvenChart(null);
            return;
        }
        box.innerHTML = `
            <div><strong>Tỷ lệ lãi trên biến phí:</strong> ${formatPercentageVi(res.contributionMarginRatioPct)}</div>
            <div style="margin-top:4px;"><strong>Doanh thu hòa vốn:</strong> <span style="color:#8C292E; font-size:15px; font-weight:700;">${formatCurrency(res.breakEvenRevenue)}</span></div>
            <div style="margin-top:4px;"><strong>Biên an toàn so với doanh thu hiện tại:</strong> <span style="color:${res.safetyMarginPct >= 0 ? '#2E7D32' : '#C62828'}; font-weight:600;">${formatPercentageVi(res.safetyMarginPct)}</span></div>
            <div style="margin-top:6px; font-size:11.5px; color:#666;">${escapeHtml(res.note)}</div>
        `;
        renderBreakEvenChart(res);
    }

    async function exportScenarioExcel() {
        try {
            if (!_lastScenarioData) await runScenarioSimulation();
            const res = await ReveAdminAPI.exportScenarioExcel(_lastScenarioData);
            showToast(`Đã xuất file kịch bản giả định: ${res.fileName}`, 'success');
        } catch (err) {
            showToast('Lỗi xuất Excel kịch bản: ' + err.message, 'error');
        }
    }

    function onReportsSkuSearchInput() {
        state.repSkuPage = 1;
        renderReportsCatalogTab();
    }

    function onReportsSkuSortChange() {
        state.repSkuPage = 1;
        renderReportsCatalogTab();
    }

    function setReportsSkuPage(p) {
        state.repSkuPage = p;
        renderReportsCatalogTab();
    }

    function renderReportsCatalogTab() {
        const rep = _lastReportsData;
        if (!rep) return;

        const scopeBanner = document.getElementById('repCatalogScopeBanner');
        if (scopeBanner) {
            scopeBanner.style.display = rep.dataScopeNotes?.catalogIsChainNovOnly ? 'block' : 'none';
        }

        // Biểu đồ Cơ cấu doanh số theo danh mục
        const ctxCat = document.getElementById('chartRepCategoryMix')?.getContext('2d');
        if (ctxCat && typeof Chart !== 'undefined' && Array.isArray(rep.categories)) {
            if (_repCatMixChart) _repCatMixChart.destroy();
            const catColors = ['#8C292E', '#C27D00', '#2E7D32', '#1565C0', '#6D4C41', '#512DA8'];
            _repCatMixChart = new Chart(ctxCat, {
                type: 'doughnut',
                data: {
                    labels: rep.categories.map(c => c.category),
                    datasets: [{ data: rep.categories.map(c => c.revenue), backgroundColor: catColors.slice(0, rep.categories.length), borderWidth: 1 }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11.5 } } },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.raw)}`
                            }
                        }
                    }
                }
            });
        }

        // Biểu đồ Top 10 sản phẩm (theo tiêu chí chọn)
        const ctxTopP = document.getElementById('chartRepTopProducts')?.getContext('2d');
        if (ctxTopP && typeof Chart !== 'undefined' && Array.isArray(rep.topProducts)) {
            if (_repTopProdChart) _repTopProdChart.destroy();
            const metric = document.getElementById('repTopProdMetricSelect')?.value || 'revenue';
            const top10 = [...rep.topProducts]
                .sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0))
                .slice(0, 10);
            const metricLabels = { revenue: 'Doanh thu (đ)', qty: 'Số lượng bán', gross_profit: 'Lợi nhuận gộp (đ)' };
            _repTopProdChart = new Chart(ctxTopP, {
                type: 'bar',
                data: {
                    labels: top10.map(p => p.name.length > 26 ? p.name.slice(0, 24) + '…' : p.name),
                    datasets: [{
                        label: metricLabels[metric] || 'Giá trị',
                        data: top10.map(p => Number(p[metric] || 0)),
                        backgroundColor: 'rgba(140, 41, 46, 0.82)',
                        borderRadius: 4
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: {
                            ticks: {
                                callback: v => metric === 'qty' ? formatNumberVi(v) : (v >= 1000000 ? (v / 1000000).toFixed(0) + 'tr' : formatNumberVi(v))
                            },
                            grid: { color: '#F0E8DF' }
                        },
                        y: { ticks: { font: { size: 11 } }, grid: { display: false } }
                    }
                }
            });
        }

        // Danh mục
        const tbody = document.getElementById('reportsCategoryTbody');
        if (tbody) {
            const totalCatRev = rep.categories.reduce((a, c) => a + c.revenue, 0) || 1;
            tbody.innerHTML = rep.categories.map(c => {
                const gp = (c.revenue || 0) - (c.cogs || 0);
                const margin = c.revenue > 0 ? (gp / c.revenue) * 100 : 0;
                const pct = formatPercentageVi((c.revenue / totalCatRev) * 100);
                return `
                    <tr>
                        <td><strong>${escapeHtml(c.category)}</strong></td>
                        <td style="text-align:right;">${formatNumberVi(c.qty)}</td>
                        <td style="text-align:right; font-weight:600;">${formatCurrency(c.revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(c.cogs)}</td>
                        <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(gp)}</td>
                        <td style="text-align:center;"><span class="badge-status badge-completed">${formatPercentageVi(margin)}</span></td>
                        <td style="text-align:right;"><span style="font-weight: 600; color: var(--color-primary);">${pct}</span></td>
                    </tr>
                `;
            }).join('');
        }

        // Combo
        const cbTbody = document.getElementById('reportsTopCombosTbody');
        if (cbTbody) {
            cbTbody.innerHTML = (rep.topCombos || []).map(c => {
                const mCls = c.margin_pct >= 65 ? 'badge-completed' : 'badge-confirmed';
                return `
                    <tr>
                        <td style="white-space:nowrap;"><code>${escapeHtml(c.code)}</code></td>
                        <td><strong>${escapeHtml(c.name)}</strong></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(c.qty)}</td>
                        <td style="text-align:right;">${formatCurrency(c.revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(c.cogs || 0)}</td>
                        <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(c.gross_profit || 0)}</td>
                        <td style="text-align:center;"><span class="badge-status ${mCls}">${formatPercentageVi(c.margin_pct)}</span></td>
                    </tr>
                `;
            }).join('');
        }

        // Bảng SKU (tìm kiếm + sắp xếp + phân trang)
        const skuTbody = document.getElementById('reportsSkuTbody');
        const skuPag = document.getElementById('reportsSkuPagination');
        if (skuTbody) {
            const sortBy = document.getElementById('reportsSkuSortSelect')?.value || 'revenue_desc';
            const q = (document.getElementById('reportsSkuSearchInput')?.value || '').trim().toLowerCase();
            let skus = [...(rep.skuPerformance || [])];
            const totalSkuSales = skus.reduce((s, x) => s + (x.gross_sales || 0), 0) || 1;
            if (q) {
                skus = skus.filter(s =>
                    String(s.sku_code || '').toLowerCase().includes(q) ||
                    String(s.product_name || '').toLowerCase().includes(q) ||
                    String(s.category || '').toLowerCase().includes(q)
                );
            }
            if (sortBy === 'qty_desc') skus.sort((a, b) => b.qty - a.qty);
            else if (sortBy === 'profit_desc') skus.sort((a, b) => b.gross_profit - a.gross_profit);
            else if (sortBy === 'margin_asc') skus.sort((a, b) => a.margin_pct - b.margin_pct);
            else skus.sort((a, b) => b.gross_sales - a.gross_sales);

            const pageSize = 15;
            const total = skus.length;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const page = Math.min(Math.max(1, state.repSkuPage || 1), totalPages);
            const start = (page - 1) * pageSize;
            const slice = skus.slice(start, start + pageSize);

            if (slice.length === 0) {
                skuTbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:16px; color:#7A6E65;">Không tìm thấy quy cách sản phẩm phù hợp.</td></tr>';
            } else {
                skuTbody.innerHTML = slice.map(sku => {
                    const mCls = sku.margin_pct >= 72 ? 'badge-completed' : (sku.margin_pct >= 60 ? 'badge-confirmed' : 'badge-pending');
                    const share = formatPercentageVi((sku.gross_sales / totalSkuSales) * 100);
                    const sizeBadge = sku.size_code ? `<span class="badge" style="background:#F4EFE8; padding:2px 6px; border-radius:4px;">${escapeHtml(sku.size_code)}</span>` : '—';
                    return `
                        <tr>
                            <td style="white-space:nowrap;"><code>${escapeHtml(sku.sku_code)}</code></td>
                            <td><strong>${escapeHtml(sku.product_name)}</strong></td>
                            <td style="text-align:center;">${sizeBadge}</td>
                            <td>${escapeHtml(sku.category)}</td>
                            <td style="text-align:right; font-weight:600;">${formatNumberVi(sku.qty)}</td>
                            <td style="text-align:right;">${formatCurrency(sku.gross_sales)}</td>
                            <td style="text-align:right;">${formatCurrency(sku.cogs)}</td>
                            <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(sku.gross_profit)}</td>
                            <td style="text-align:center;"><span class="badge-status ${mCls}">${formatPercentageVi(sku.margin_pct)}</span></td>
                            <td style="text-align:right;">${share}</td>
                        </tr>
                    `;
                }).join('');
            }

            if (skuPag) {
                let btns = '';
                if (totalPages > 1) {
                    for (let i = 1; i <= totalPages; i++) {
                        btns += `<button type="button" class="${i === page ? 'btn-primary' : 'btn-secondary'}" style="padding: 2px 8px; font-size: 11.5px;" onclick="ReveAdminApp.setReportsSkuPage(${i})">${i}</button>`;
                    }
                }
                skuPag.innerHTML = total > 0
                    ? `<span>Hiển thị ${start + 1} - ${Math.min(start + pageSize, total)} / ${total} quy cách sản phẩm</span><div style="display:flex; gap:4px; flex-wrap:wrap;">${btns}</div>`
                    : '<span>Hiển thị 0 quy cách</span>';
            }
        }

        // Topping
        const topTbody = document.getElementById('reportsToppingsTbody');
        if (topTbody) {
            topTbody.innerHTML = (rep.topToppings || []).map(t => {
                const mCls = t.margin_pct >= 70 ? 'badge-completed' : 'badge-confirmed';
                return `
                    <tr>
                        <td><strong>${escapeHtml(t.name)}</strong></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(t.qty)}</td>
                        <td style="text-align:right;">${formatCurrency(t.revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(t.cogs)}</td>
                        <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(t.gross_profit)}</td>
                        <td style="text-align:center;"><span class="badge-status ${mCls}">${formatPercentageVi(t.margin_pct)}</span></td>
                    </tr>
                `;
            }).join('');
        }
    }

    function renderReportsDowChart() {
        const rep = _lastReportsData;
        if (!rep) return;
        const ctxDow = document.getElementById('chartRepDow')?.getContext('2d');
        if (ctxDow && typeof Chart !== 'undefined' && Array.isArray(rep.dowDemand)) {
            if (_repDowChart) _repDowChart.destroy();
            const mode = document.getElementById('repDowMetricSelect')?.value || 'avg_day';
            const isAvg = mode === 'avg_day';
            _repDowChart = new Chart(ctxDow, {
                type: 'bar',
                data: {
                    labels: rep.dowDemand.map(d => d.label),
                    datasets: [{
                        label: isAvg ? 'Đơn bình quân/ngày' : 'Tổng số đơn',
                        data: rep.dowDemand.map(d => isAvg ? d.avg_orders_per_day : d.orders),
                        backgroundColor: '#2E7D32',
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    const d = rep.dowDemand[ctx.dataIndex];
                                    return isAvg
                                        ? `${ctx.raw} đơn/ngày (${d.days_in_month} ngày ${d.label} trong tháng)`
                                        : `Tổng: ${formatNumberVi(ctx.raw)} đơn`;
                                }
                            }
                        }
                    }
                }
            });
        }
    }

    async function loadReports() {
        try {
            const period = document.getElementById('reportsPeriodSelect')?.value || 'month';
            const channel = document.getElementById('reportsChannelSelect')?.value || 'ALL';
            const fulfillment = document.getElementById('reportsFulfillmentSelect')?.value || 'ALL';
            const category = document.getElementById('reportsCategorySelect')?.value || 'ALL';
            const fromDate = document.getElementById('reportsFromDate')?.value || '2026-11-01';
            const toDate = document.getElementById('reportsToDate')?.value || '2026-11-30';

            const scope = {
                marketId: state.currentMarket || 'all',
                branchCode: state.currentBranch || 'all',
                channel,
                fulfillment,
                category,
                fromDate,
                toDate
            };
            const rep = await ReveAdminAPI.getReportsData(period, scope);
            _lastReportsData = rep;
            const s = rep.stats.summary;

            // Populate Category filter once if empty
            const catSel = document.getElementById('reportsCategorySelect');
            if (catSel && catSel.options.length <= 1 && Array.isArray(rep.categories)) {
                rep.categories.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.category;
                    opt.textContent = c.category;
                    catSel.appendChild(opt);
                });
                catSel.value = category;
            }

            const anchorParts = String(rep.anchorDate || '2026-11-30').split('-');
            const anchorVi = anchorParts.length === 3 ? `${anchorParts[2]}/${anchorParts[1]}/${anchorParts[0]}` : rep.anchorDate;
            setElText('repAnchorDateLabel', `Dữ liệu đến ${anchorVi}`);

            setElText('repGrossSales', formatCurrency(s.totalSubtotal));
            setElText('repItemsSoldSub', `${formatNumberVi(s.itemsSold || s.activeOrders)} sản phẩm đã bán`);
            const totalDiscRefund = Number(s.totalDiscount || 0) + Number(s.refundedAmount || 0);
            setElText('repDiscounts', totalDiscRefund > 0 ? `-${formatCurrency(totalDiscRefund)}` : '0 đ');
            const discRate = s.totalSubtotal > 0 ? formatPercentageVi((s.totalDiscount / s.totalSubtotal) * 100) : '0,0%';
            setElText('repDiscountRateSub', `Chiết khấu ${discRate} | Hoàn tiền: ${formatCurrency(s.refundedAmount || 0)}`);
            setElText('repNetRevenue', formatCurrency(s.totalRevenue));
            setElText('repOrdersAovSub', `${formatNumberVi(s.activeOrders)} đơn hoàn tất (${formatNumberVi(s.cancelledOrdersCount)} hủy) | Giá trị đơn TB: ${formatCurrency(s.aov)}`);
            setElText('repGrossProfit', formatCurrency(s.grossProfit));
            setElText('repProfitMargin', s.profitAfterOpex !== null
                ? `Biên lợi nhuận gộp: ${formatPercentageVi(s.profitMargin)} | Sau chi phí vận hành: ${formatCurrency(s.profitAfterOpex)}`
                : `Biên lợi nhuận gộp: ${formatPercentageVi(s.profitMargin)}`);

            // TAB 1: Doanh thu & Đơn hàng
            setElText('repStructGross', formatCurrency(s.totalSubtotal));
            setElText('repStructDiscount', s.totalDiscount > 0 ? `-${formatCurrency(s.totalDiscount)}` : '0 đ');
            setElText('repStructRefund', formatCurrency(s.refundedAmount || 0));
            setElText('repStructShipping', formatCurrency(s.totalShipping));
            setElText('repStructNet', formatCurrency(s.totalRevenue));
            setElText('repStructCOGS', formatCurrency(s.estimatedCOGS));
            setElText('repStructProfit', formatCurrency(s.grossProfit));
            setElText('repStructOpex', s.totalOpex > 0 ? formatCurrency(s.totalOpex) : 'Không phân bổ (kỳ ngắn/kênh)');
            setElText('repStructOperatingProfit', (s.profitAfterOpex !== null && s.profitAfterOpex !== undefined) ? formatCurrency(s.profitAfterOpex) : '—');

            // Biểu đồ Tab 1
            const ts = rep.stats.charts.timeSeries;
            const ctxRepSales = document.getElementById('chartRepSalesTimeline')?.getContext('2d');
            if (ctxRepSales && typeof Chart !== 'undefined') {
                if (_repSalesChart) _repSalesChart.destroy();
                _repSalesChart = new Chart(ctxRepSales, {
                    type: 'bar',
                    data: {
                        labels: ts.labels,
                        datasets: [
                            { label: 'Doanh thu thuần (đ)', data: ts.revenues, backgroundColor: 'rgba(140, 41, 46, 0.8)', borderRadius: 4, yAxisID: 'y' },
                            { type: 'line', label: 'Đơn hoàn tất', data: ts.ordersCount, borderColor: '#1565C0', borderWidth: 2, tension: 0.25, yAxisID: 'y1' }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: { position: 'left', ticks: { callback: v => v >= 1000000 ? (v / 1000000).toFixed(0) + 'tr' : (v / 1000) + 'k' }, grid: { color: '#F0E8DF' } },
                            y1: { position: 'right', grid: { drawOnChartArea: false } }
                        }
                    }
                });
            }

            // Bảng Tab 1 theo thời gian (kèm dòng Tổng cộng)
            const salesTbody = document.getElementById('repSalesPeriodTbody');
            if (salesTbody) {
                let sumOrd = 0, sumRev = 0, sumGp = 0;
                const rowsHtml = ts.labels.map((lbl, idx) => {
                    const rev = ts.revenues[idx] || 0;
                    const ord = ts.ordersCount[idx] || 0;
                    const gp = (ts.grossProfits && ts.grossProfits[idx] !== undefined) ? ts.grossProfits[idx] : Math.round(rev * (s.profitMargin / 100));
                    const pAov = ord > 0 ? Math.round(rev / ord) : 0;
                    sumOrd += ord;
                    sumRev += rev;
                    sumGp += gp;
                    return `
                        <tr>
                            <td><strong>${escapeHtml(lbl)}</strong></td>
                            <td style="text-align:right;">${formatNumberVi(ord)}</td>
                            <td style="text-align:right; font-weight:700; color:var(--color-primary);">${formatCurrency(rev)}</td>
                            <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(gp)}</td>
                            <td style="text-align:right;">${formatCurrency(pAov)}</td>
                        </tr>
                    `;
                }).join('');
                const totAov = sumOrd > 0 ? Math.round(sumRev / sumOrd) : 0;
                const totalRowHtml = ts.labels.length > 0 ? `
                    <tr style="background:#FAF5EE; font-weight:700; border-top:2px solid #8C292E;">
                        <td>Tổng cộng</td>
                        <td style="text-align:right;">${formatNumberVi(sumOrd)}</td>
                        <td style="text-align:right; color:var(--color-primary);">${formatCurrency(sumRev)}</td>
                        <td style="text-align:right; color:#2E7D32;">${formatCurrency(sumGp)}</td>
                        <td style="text-align:right;">${formatCurrency(totAov)}</td>
                    </tr>
                ` : '<tr><td colspan="5" style="text-align:center; padding:16px; color:#7A6E65;">Chưa có dữ liệu trong kỳ đã chọn.</td></tr>';
                salesTbody.innerHTML = rowsHtml + totalRowHtml;
            }

            // TAB 2: Sản phẩm & Danh mục
            renderReportsCatalogTab();

            // TAB 3: Thị trường & Chi nhánh
            const mGrid = document.getElementById('reportsMarketsGrid');
            if (mGrid) {
                mGrid.innerHTML = rep.markets.map(m => `
                    <div class="dashboard-card" style="padding: 16px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="font-size:14.5px; color:var(--color-text);">${escapeHtml(m.market_name)}</strong>
                            <span class="badge" style="background:#FBEBEB; color:#8C292E; padding:3px 8px; border-radius:4px; font-size:11px; font-weight:700;">${formatPercentageVi(m.share_pct)} doanh thu thuần</span>
                        </div>
                        <div style="font-size:19px; font-weight:700; color:var(--color-primary); margin-bottom:6px;">${formatCurrency(m.net_revenue)}</div>
                        <div style="font-size:12px; color:var(--color-text-subtle); line-height: 1.5;">
                            <div>${m.branch_count} chi nhánh | ${formatNumberVi(m.completed_orders)} đơn | Biên lợi nhuận gộp: <strong>${formatPercentageVi(m.gross_margin_pct)}</strong></div>
                            <div>Bình quân/chi nhánh: <strong style="color:#1565C0;">${formatCurrency(m.avg_rev_per_branch)}</strong> (${formatNumberVi(m.avg_orders_per_branch)} đơn/CN)</div>
                        </div>
                    </div>
                `).join('');
            }

            setElText('repBranchesTableTitle', `So sánh hiệu suất ${rep.branches.length} chi nhánh`);
            const ctxBr = document.getElementById('chartRepBranches')?.getContext('2d');
            if (ctxBr && typeof Chart !== 'undefined' && Array.isArray(rep.branches)) {
                if (_repBranchesChart) _repBranchesChart.destroy();
                _repBranchesChart = new Chart(ctxBr, {
                    type: 'bar',
                    data: {
                        labels: rep.branches.map(b => `${b.branch_code} — ${b.branch_name}`),
                        datasets: [
                            { label: 'Doanh thu thuần (đ)', data: rep.branches.map(b => b.net_revenue || 0), backgroundColor: 'rgba(140, 41, 46, 0.85)', borderRadius: 4 },
                            { label: 'Lợi nhuận sau chi phí vận hành (đ)', data: rep.branches.map(b => b.profit_after_opex || 0), backgroundColor: '#2E7D32', borderRadius: 4 }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { y: { ticks: { callback: v => (v / 1000000).toFixed(0) + 'tr' }, grid: { color: '#F0E8DF' } } }
                    }
                });
            }

            const bTbody = document.getElementById('reportsBranchesTbody');
            if (bTbody) {
                bTbody.innerHTML = rep.branches.map(b => {
                    const opCell = b.opex > 0 ? formatCurrency(b.profit_after_opex) : '<span style="color:#888;">—</span>';
                    const opexCell = b.opex > 0 ? formatCurrency(b.opex) : '<span style="color:#888;">—</span>';
                    const momCell = (b.mom_growth_pct !== null && b.mom_growth_pct !== undefined)
                        ? `<span style="color:${b.mom_growth_pct >= 0 ? '#2E7D32' : '#C62828'}; font-weight:600;">${b.mom_growth_pct >= 0 ? '+' : ''}${String(b.mom_growth_pct).replace('.', ',')}%</span>`
                        : '—';
                    const grossMargin = b.gross_margin_pct != null ? formatPercentageVi(b.gross_margin_pct) : '—';
                    const opMargin = (b.operating_margin_pct !== null && b.operating_margin_pct !== undefined) ? formatPercentageVi(b.operating_margin_pct) : '—';
                    const activeMonths = Number(b.active_months || 1);
                    const avgRevPerMonth = activeMonths > 0 ? Math.round((b.net_revenue || 0) / activeMonths) : 0;
                    const openedParts = String(b.opened_at || '').split('-');
                    const openedVi = openedParts.length === 3 ? `${openedParts[2]}/${openedParts[1]}/${openedParts[0]}` : (b.opened_at || '—');
                    return `
                        <tr>
                            <td style="white-space:nowrap;"><strong>${escapeHtml(b.branch_code)}</strong></td>
                            <td>${escapeHtml(b.branch_name)}</td>
                            <td>${escapeHtml(b.market_name)}</td>
                            <td style="white-space:nowrap;">${escapeHtml(openedVi)} <span style="font-size:11px; color:#777;">(${activeMonths} tháng)</span></td>
                            <td style="text-align:right;">${formatNumberVi(b.completed_orders)}</td>
                            <td style="text-align:right;">${formatCurrency(b.aov)}</td>
                            <td style="text-align:right; font-weight:700; color:var(--color-primary);">${formatCurrency(b.net_revenue)}</td>
                            <td style="text-align:right;">${formatCurrency(avgRevPerMonth)}</td>
                            <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(b.gross_profit)}</td>
                            <td style="text-align:right; color:#C2410C;">${opexCell}</td>
                            <td style="text-align:right; color:#1565C0; font-weight:600;">${opCell}</td>
                            <td style="text-align:center;"><span class="badge-status badge-confirmed">${grossMargin}</span></td>
                            <td style="text-align:center;"><span class="badge-status badge-completed">${opMargin}</span></td>
                            <td style="text-align:right;">${momCell}</td>
                        </tr>
                    `;
                }).join('');
            }

            // TAB 4: Kênh bán & Khách hàng
            const ctxCh = document.getElementById('chartRepChannels')?.getContext('2d');
            if (ctxCh && typeof Chart !== 'undefined' && Array.isArray(rep.channels)) {
                if (_repChannelsChart) _repChannelsChart.destroy();
                _repChannelsChart = new Chart(ctxCh, {
                    type: 'doughnut',
                    data: {
                        labels: rep.channels.map(c => c.channel_name),
                        datasets: [{ data: rep.channels.map(c => c.net_revenue || 0), backgroundColor: ['#8C292E', '#1565C0'], borderWidth: 1 }]
                    },
                    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
                });
            }

            const ctxSeg = document.getElementById('chartRepCustomerSegs')?.getContext('2d');
            if (ctxSeg && typeof Chart !== 'undefined' && rep.customersSummary) {
                if (_repCustSegChart) _repCustSegChart.destroy();
                const segs = rep.customersSummary.segments || [];
                _repCustSegChart = new Chart(ctxSeg, {
                    type: 'doughnut',
                    data: {
                        labels: segs.map(s => s.segment),
                        datasets: [{ data: segs.map(s => s.count || 0), backgroundColor: ['#2E7D32', '#1565C0', '#C27D00', '#C62828', '#8A7D77'], borderWidth: 1 }]
                    },
                    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } } } }
                });
            }

            const chTbody = document.getElementById('reportsChannelsTbody');
            if (chTbody) {
                let rowsHtml = rep.channels.map(c => `
                    <tr style="background-color:#FAF9F8;">
                        <td><strong>${escapeHtml(c.channel_name)}</strong></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(c.orders)}</td>
                        <td style="text-align:right; font-weight:700; color:var(--color-primary);">${formatCurrency(c.net_revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(c.aov)}</td>
                        <td style="text-align:right; font-weight:700;">${formatPercentageVi(c.share_pct)}</td>
                    </tr>
                `).join('');
                rowsHtml += rep.fulfillments.map(f => `
                    <tr>
                        <td style="padding-left:22px; color:var(--color-text-subtle);">↳ ${escapeHtml(f.label)} <span style="font-size:11px;">(${escapeHtml(f.channel.split(' — ')[0])})</span></td>
                        <td style="text-align:right;">${formatNumberVi(f.orders)}</td>
                        <td style="text-align:right;">${formatCurrency(f.net_revenue)}</td>
                        <td style="text-align:right;">${formatCurrency(f.aov)}</td>
                        <td style="text-align:right; color:var(--color-text-subtle);">${formatPercentageVi(f.share_pct)}</td>
                    </tr>
                `).join('');
                chTbody.innerHTML = rowsHtml;
            }

            const cs = rep.customersSummary;
            if (cs) {
                setElText('repCustomerSummarySub',
                    `Tổng đăng ký: ${formatNumberVi(cs.totalCustomers)} · Đã giao dịch: ${formatNumberVi(cs.activeInScopeCount)} · Mua lại: ${formatNumberVi(cs.repeatCount)} (${formatPercentageVi(cs.repeatRate)}) · Đơn định danh: ${formatNumberVi(cs.identifiedOrdersCount)}`
                );
            }
            const segTbody = document.getElementById('reportsCustomerSegmentsTbody');
            if (segTbody && cs) {
                segTbody.innerHTML = (cs.segments || []).map(seg => `
                    <tr>
                        <td><strong>${escapeHtml(seg.segment)}</strong></td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(seg.count)}</td>
                        <td style="text-align:right;">${formatPercentageVi(seg.share_pct)}</td>
                        <td style="text-align:right;">${formatNumberVi(seg.total_orders || 0)}</td>
                        <td style="text-align:right; font-weight:600; color:var(--color-primary);">${formatCurrency(seg.total_spent)}</td>
                        <td style="text-align:right;">${formatCurrency(seg.avg_spent)}</td>
                    </tr>
                `).join('');
            }

            // TAB 5: Khuyến mãi
            const pcGrid = document.getElementById('reportsPromoCompareGrid');
            if (pcGrid && rep.promoComparison) {
                const pc = rep.promoComparison;
                pcGrid.innerHTML = `
                    <div class="dashboard-card" style="padding: 16px;">
                        <div style="font-size:12px; color:var(--color-text-subtle); margin-bottom:4px;">Đơn có áp dụng ưu đãi</div>
                        <div style="font-size:19px; font-weight:700; color:#8C292E;">${formatNumberVi(pc.promo_orders)} đơn</div>
                        <div style="font-size:12px; margin-top:6px;">Doanh thu thuần: <strong>${formatCurrency(pc.promo_net_rev)}</strong> · Giá trị đơn TB: <strong>${formatCurrency(pc.promo_aov)}</strong></div>
                        <div style="font-size:12px; color:#2E7D32;">LN gộp trước hao hụt: ${formatCurrency(pc.promo_gross_profit)} (${formatPercentageVi(pc.promo_margin_pct)})</div>
                    </div>
                    <div class="dashboard-card" style="padding: 16px;">
                        <div style="font-size:12px; color:var(--color-text-subtle); margin-bottom:4px;">Đơn nguyên giá (không ưu đãi)</div>
                        <div style="font-size:19px; font-weight:700; color:#1565C0;">${formatNumberVi(pc.non_promo_orders)} đơn</div>
                        <div style="font-size:12px; margin-top:6px;">Doanh thu thuần: <strong>${formatCurrency(pc.non_promo_net_rev)}</strong> · Giá trị đơn TB: <strong>${formatCurrency(pc.non_promo_aov)}</strong></div>
                        <div style="font-size:12px; color:#2E7D32;">LN gộp trước hao hụt: ${formatCurrency(pc.non_promo_gross_profit)} (${formatPercentageVi(pc.non_promo_margin_pct)})</div>
                    </div>
                    <div class="dashboard-card" style="padding: 16px;">
                        <div style="font-size:12px; color:var(--color-text-subtle); margin-bottom:4px;">Tổng giá trị ưu đãi đã giảm</div>
                        <div style="font-size:19px; font-weight:700; color:#C62828;">${pc.promo_discount > 0 ? '-' + formatCurrency(pc.promo_discount) : '0 đ'}</div>
                        <div style="font-size:12px; margin-top:6px;">Flash Sale: <strong>${rep.flashSalesConfiguredCount || 0} chiến dịch cấu hình</strong> (${rep.flashSalesCount || 0} giao dịch tách riêng)</div>
                    </div>
                `;

                const recEl = document.getElementById('repPromoReconciliationNote');
                if (recEl) {
                    recEl.innerHTML = `<strong>Đối soát lợi nhuận gộp trong kỳ:</strong> Tổng LN gộp trước hao hụt kho (2 nhóm đơn) = <strong>${formatCurrency(pc.total_gp_before_waste)}</strong> · Hao hụt kho &amp; chốt sổ = <strong>${formatCurrency(pc.waste_reconciliation_diff)}</strong> &rarr; Lợi nhuận gộp sau hao hụt (khớp KPI) = <strong style="color:#2E7D32;">${formatCurrency(pc.kpi_gross_profit)}</strong>.`;
                }

                const ctxPromo = document.getElementById('chartRepPromoCompare')?.getContext('2d');
                if (ctxPromo && typeof Chart !== 'undefined') {
                    if (_repPromoChart) _repPromoChart.destroy();
                    _repPromoChart = new Chart(ctxPromo, {
                        type: 'bar',
                        data: {
                            labels: ['Đơn có ưu đãi', 'Đơn nguyên giá'],
                            datasets: [
                                { label: 'Giá trị đơn TB (đ)', data: [pc.promo_aov, pc.non_promo_aov], backgroundColor: 'rgba(140, 41, 46, 0.82)', borderRadius: 4, yAxisID: 'y' },
                                { label: 'Biên lợi nhuận gộp (%)', data: [pc.promo_margin_pct, pc.non_promo_margin_pct], backgroundColor: '#2E7D32', borderRadius: 4, yAxisID: 'y1' }
                            ]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            scales: {
                                y: { position: 'left', ticks: { callback: v => formatNumberVi(v) + ' đ' }, grid: { color: '#F0E8DF' } },
                                y1: { position: 'right', min: 0, max: 100, ticks: { callback: v => v + '%' }, grid: { drawOnChartArea: false } }
                            }
                        }
                    });
                }
            }

            const lfEl = document.getElementById('repLoyaltyFlashSummary');
            if (lfEl && cs) {
                lfEl.innerHTML = `
                    <div>• Điểm đã tích lũy (trong phạm vi): <strong>${formatNumberVi(cs.loyaltyPointsEarned || 0)} điểm</strong></div>
                    <div>• Điểm đã sử dụng: <strong>${formatNumberVi(cs.loyaltyPointsUsed || 0)} điểm</strong></div>
                    <div>• Số dư điểm hiện tại: <strong>${formatNumberVi(cs.loyaltyCurrentPoints || 0)} điểm</strong></div>
                    <div>• Lượt đổi quà ghi nhận: <strong>${formatNumberVi(cs.loyaltyRedeemCount || 0)} lượt</strong></div>
                    <div style="margin-top:6px; font-size:12px; color:#7A6E65;">Flash Sale có ${rep.flashSalesConfiguredCount || 0} chiến dịch cấu hình tại phân hệ Khuyến mãi; hiện chưa có dữ liệu bán hàng tách riêng theo chiến dịch Flash Sale.</div>
                `;
            }

            const vTbody = document.getElementById('reportsVouchersTbody');
            if (vTbody) {
                const discTypeLabels = { PERCENT: 'Giảm theo phần trăm', FIXED: 'Giảm tiền mặt', FREE_SHIPPING: 'Miễn phí vận chuyển' };
                vTbody.innerHTML = rep.vouchers.map(v => `
                    <tr>
                        <td><strong>${escapeHtml(v.code)}</strong></td>
                        <td>${escapeHtml(v.name)}</td>
                        <td>${escapeHtml(discTypeLabels[v.discount_type] || v.discount_type)}</td>
                        <td style="text-align:right;">${v.discount_type === 'PERCENT' ? formatPercentageVi(v.discount_value, 0) : formatCurrency(v.discount_value)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(v.usage_count)}</td>
                        <td style="text-align:right; color:#C62828; font-weight:600;">${v.total_discount_given > 0 ? '-' + formatCurrency(v.total_discount_given) : '0 đ'}</td>
                    </tr>
                `).join('');
            }

            // TAB 6: Thời gian & Xu hướng
            const ctxYoy = document.getElementById('chartRepYoY')?.getContext('2d');
            if (ctxYoy && typeof Chart !== 'undefined' && Array.isArray(rep.yoyComparison)) {
                if (_repYoyChart) _repYoyChart.destroy();
                _repYoyChart = new Chart(ctxYoy, {
                    type: 'bar',
                    data: {
                        labels: rep.yoyComparison.map(y => y.label),
                        datasets: [
                            { label: '2025 (Doanh thu thuần)', data: rep.yoyComparison.map(y => y.rev_2025), backgroundColor: 'rgba(138, 125, 119, 0.55)', borderRadius: 3 },
                            { label: '2026 (Doanh thu thuần)', data: rep.yoyComparison.map(y => y.rev_2026), backgroundColor: 'rgba(140, 41, 46, 0.85)', borderRadius: 3 }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { y: { ticks: { callback: v => (v / 1000000).toFixed(0) + 'tr' }, grid: { color: '#F0E8DF' } } }
                    }
                });
            }

            renderReportsDowChart();

            // Heatmap 7 x 17
            const hmWrap = document.getElementById('reportsHeatmapContainer');
            if (hmWrap && Array.isArray(rep.heatmapDowHour)) {
                const DOW_NAMES = { 1: 'Thứ 2', 2: 'Thứ 3', 3: 'Thứ 4', 4: 'Thứ 5', 5: 'Thứ 6', 6: 'Thứ 7', 7: 'Chủ nhật' };
                const cellMap = {};
                let maxOrd = 1;
                rep.heatmapDowHour.forEach(c => {
                    cellMap[`${c.dow}_${c.hour}`] = c.orders;
                    if (c.orders > maxOrd) maxOrd = c.orders;
                });
                const hours = [];
                for (let h = 6; h <= 22; h++) hours.push(h);
                let html = '<table class="admin-table" style="font-size: 11px; text-align: center;"><thead><tr><th style="text-align:left;">Thứ / Giờ</th>';
                hours.forEach(h => { html += `<th>${String(h).padStart(2, '0')}h</th>`; });
                html += '</tr></thead><tbody>';
                for (let d = 1; d <= 7; d++) {
                    html += `<tr><td style="text-align:left; font-weight:600; white-space:nowrap;">${DOW_NAMES[d]}</td>`;
                    hours.forEach(h => {
                        const val = cellMap[`${d}_${h}`] || 0;
                        const alpha = Math.max(0.06, Math.min(0.88, val / maxOrd));
                        const textCol = alpha > 0.5 ? '#FFFFFF' : '#2C1810';
                        html += `<td title="${DOW_NAMES[d]} · ${String(h).padStart(2, '0')}:00: ${formatNumberVi(val)} đơn" style="background: rgba(140, 41, 46, ${alpha.toFixed(2)}); color: ${textCol}; padding: 5px 4px; font-weight: 600;">${formatNumberVi(val)}</td>`;
                    });
                    html += '</tr>';
                }
                html += '</tbody></table>';
                hmWrap.innerHTML = html;
            }

            // Năng suất nhân sự & khung giờ (không chia cho 0, không hiển thị 0 giả khi thiếu dữ liệu)
            const hsTbody = document.getElementById('reportsHourlyStaffTbody');
            if (hsTbody && Array.isArray(rep.hourlyWorkload)) {
                const srcLabel = { REPORTED: 'Báo cáo ca', SCHEDULED: 'Lịch phân ca', NONE: 'Chưa đủ dữ liệu' };
                hsTbody.innerHTML = rep.hourlyWorkload.map(h => {
                    const hasStaff = h.avg_staff > 0 && h.orders_per_staff_hour !== null;
                    const staffCell = h.avg_staff > 0 ? String(h.avg_staff).replace('.', ',') : '<span title="Chưa ghi nhận giờ công ở khung giờ này">—</span>';
                    const ordPerHrCell = hasStaff ? String(h.orders_per_staff_hour).replace('.', ',') : '<span title="Chưa đủ dữ liệu giờ công" style="color:#7A6E65;">Chưa đủ dữ liệu</span>';
                    const revPerHrCell = hasStaff ? formatCurrency(h.rev_per_staff_hour) : '<span title="Chưa đủ dữ liệu giờ công" style="color:#7A6E65;">—</span>';
                    return `
                        <tr>
                            <td><strong>${String(h.hour).padStart(2, '0')}:00</strong></td>
                            <td style="text-align:right;">${String(h.avg_orders).replace('.', ',')}</td>
                            <td style="text-align:right;">${staffCell}</td>
                            <td style="text-align:center; font-size:11.5px; color:#5C4B45;">${srcLabel[h.staff_source] || '—'}</td>
                            <td style="text-align:right; font-weight:600; color:#1565C0;">${ordPerHrCell}</td>
                            <td style="text-align:right; font-weight:600; color:#2E7D32;">${revPerHrCell}</td>
                        </tr>
                    `;
                }).join('');
            }

            // Sự kiện mùa vụ
            const evTbody = document.getElementById('reportsEventsTbody');
            if (evTbody && Array.isArray(rep.calendarEvents)) {
                const mMap = { HCM: 'TP.HCM', HN: 'Hà Nội', DN: 'Đà Nẵng' };
                const fmtD = (s) => {
                    const p = String(s || '').split('-');
                    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : (s || '—');
                };
                evTbody.innerHTML = rep.calendarEvents.map(e => `
                    <tr>
                        <td><strong>${escapeHtml(e.event_name)}</strong></td>
                        <td style="white-space:nowrap; font-size:11.5px;">${fmtD(e.start_date)} &rarr; ${fmtD(e.end_date)}</td>
                        <td>${e.market_code === 'ALL' ? 'Toàn chuỗi (tham chiếu)' : (mMap[e.market_code] || e.market_code)}</td>
                        <td style="text-align:right;">${formatNumberVi(e.active_days || 0)}</td>
                        <td style="text-align:right; font-weight:600;">${String(e.avg_orders_day ?? 0).replace('.', ',')}</td>
                        <td style="text-align:right; color:#2E7D32; font-weight:600;">${formatCurrency(e.total_net_sales)}</td>
                    </tr>
                `).join('');
            }

            switchReportsTab(state.reportsActiveTab || 'sales');
        } catch (e) {
            console.error('Lỗi tải báo cáo:', e);
            showToast('Không thể tải báo cáo: ' + e.message, 'error');
        }
    }

    let _dssPeakChartInstance = null;

    async function renderDssPeakTab() {
        try {
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const dss = await ReveAdminAPI.getDecisionSupportData(scope);

            setElText('dssPeakHourLabel', `${dss.peakHour.label} (${dss.peakHour.avg_orders} đơn/ngày)`);
            setElText('dssPeakHourSub', `Doanh thu TB giờ đỉnh: ${formatCurrency(dss.peakHour.avg_revenue)}`);
            setElText('dssOffPeakHourLabel', `${dss.offPeakHour.label} (${dss.offPeakHour.avg_orders} đơn/ngày)`);
            setElText('dssOffPeakHourSub', `Gợi ý Flash Sale / Voucher kích cầu khung ${dss.offPeakHour.label}`);

            // Chart.js Mật độ giờ
            const ctx = document.getElementById('chartDssHourlyPeak')?.getContext('2d');
            if (ctx && typeof Chart !== 'undefined') {
                if (_dssPeakChartInstance) _dssPeakChartInstance.destroy();
                _dssPeakChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: dss.hourlySeries.map(h => h.label),
                        datasets: [
                            {
                                label: 'Đơn hàng TB/ngày',
                                data: dss.hourlySeries.map(h => h.avg_orders),
                                backgroundColor: 'rgba(140, 41, 46, 0.78)',
                                borderRadius: 4,
                                yAxisID: 'y'
                            },
                            {
                                type: 'line',
                                label: 'Doanh thu TB/giờ (VNĐ)',
                                data: dss.hourlySeries.map(h => h.avg_revenue),
                                borderColor: '#1565C0',
                                backgroundColor: 'transparent',
                                borderWidth: 2,
                                tension: 0.25,
                                yAxisID: 'y1'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: { position: 'left', title: { display: true, text: 'Đơn / ngày' }, grid: { color: '#F0E8DF' } },
                            y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: v => (v / 1000000).toFixed(1) + 'tr' } }
                        }
                    }
                });
            }

            // Bảng phân tích từng chi nhánh
            const tbody = document.getElementById('dssBranchPeakTbody');
            if (tbody) {
                tbody.innerHTML = dss.branchPeaks.map(b => `
                    <tr>
                        <td><strong>${escapeHtml(b.branch_code)}</strong> — ${escapeHtml(b.branch_name)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(b.avg_daily_orders)}</td>
                        <td><span style="color:#8C292E; font-weight:600;">${escapeHtml(b.top_peak_hours)}</span></td>
                        <td style="text-align:right;">${formatCurrency(b.peak_hour_revenue)}</td>
                        <td>${escapeHtml(b.offpeak_hour)}</td>
                        <td style="font-size:12px;">${escapeHtml(b.staffing_suggestion)}</td>
                    </tr>
                `).join('');
            }
        } catch (err) {
            console.error('[FE-05K] renderDssPeakTab error:', err);
        }
    }

    async function renderDssSeasonalityTab() {
        try {
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const dss = await ReveAdminAPI.getDecisionSupportData(scope);

            const recTbody = document.getElementById('dssRecommendationsTbody');
            if (recTbody) {
                const priMap = { HIGH: { label: 'Cao', cls: 'badge-cancelled' }, MEDIUM: { label: 'Trung bình', cls: 'badge-pending' }, LOW: { label: 'Thấp', cls: 'badge-confirmed' } };
                const stMap = {
                    PENDING: { label: 'Chờ duyệt', cls: 'badge-pending', btnText: 'Đánh dấu Áp dụng', next: 'APPLIED' },
                    APPLIED: { label: 'Đã áp dụng', cls: 'badge-completed', btnText: 'Hoàn tác', next: 'PENDING' }
                };
                recTbody.innerHTML = dss.recommendations.map(rec => {
                    const p = priMap[rec.priority] || priMap.MEDIUM;
                    const s = stMap[rec.status] || stMap.PENDING;
                    return `
                        <tr>
                            <td><strong>${escapeHtml(rec.id)}</strong></td>
                            <td>${escapeHtml(rec.domain)}</td>
                            <td style="text-align:center;"><span class="badge-status ${p.cls}">${p.label}</span></td>
                            <td>
                                <div style="font-weight:700; color:var(--color-text); margin-bottom:3px;">${escapeHtml(rec.title)}</div>
                                <div style="font-size:11.5px; color:var(--color-text-subtle);">${escapeHtml(rec.evidence)}</div>
                            </td>
                            <td>
                                <div style="font-size:12px; margin-bottom:4px;">${escapeHtml(rec.action)}</div>
                                <button type="button" class="btn-link" style="font-size:11.5px; color:var(--color-primary); padding:0; background:none; border:none; cursor:pointer; text-decoration:underline;" onclick="ReveAdminApp.switchTab('${rec.targetView}')">Đi tới phân hệ xử lý &rarr;</button>
                            </td>
                            <td style="text-align:center;">
                                <div style="margin-bottom:4px;"><span class="badge-status ${s.cls}">${s.label}</span></div>
                                <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="ReveAdminApp.toggleDssRecommendation('${rec.id}', '${s.next}')">${s.btnText}</button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            const wMap = { HOT: 'Nắng nóng', SUNNY: 'Nắng ráo', CLOUDY: 'Nhiều mây', COOL: 'Se lạnh', RAINY: 'Mưa vừa', HEAVY_RAIN: 'Mưa lớn' };
            const mMap = { HCM: 'TP.HCM', HN: 'Hà Nội', DN: 'Đà Nẵng' };
            const wTbody = document.getElementById('dssWeatherTbody');
            if (wTbody) {
                wTbody.innerHTML = dss.weatherList.map(w => `
                    <tr>
                        <td><strong>${mMap[w.market_code] || w.market_code}</strong></td>
                        <td>${wMap[w.condition] || w.condition} <span style="font-size:11px; color:var(--color-text-muted);">(${w.avg_temp_max}°C)</span></td>
                        <td style="text-align:right;">${formatNumberVi(w.days)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(w.avg_daily_orders)}</td>
                        <td style="text-align:right; font-weight:600; color:var(--color-primary);">${formatCurrency(w.avg_daily_net_sales)}</td>
                    </tr>
                `).join('');
            }

            const eTbody = document.getElementById('dssEventsTbody');
            if (eTbody) {
                eTbody.innerHTML = dss.eventsList.map(e => `
                    <tr>
                        <td><strong>${escapeHtml(e.event_name)}</strong><div style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(e.notes || '')}</div></td>
                        <td style="white-space:nowrap; font-size:11.5px;">${escapeHtml(e.start_date)}<br/>&rarr; ${escapeHtml(e.end_date)}</td>
                        <td>${e.market_code === 'ALL' ? 'Toàn chuỗi' : (mMap[e.market_code] || e.market_code)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(e.avg_orders_day)}</td>
                        <td style="text-align:right; font-weight:600; color:#2E7D32;">${formatCurrency(e.total_net_sales)}</td>
                    </tr>
                `).join('');
            }
        } catch (err) {
            console.error('[FE-05K] renderDssSeasonalityTab error:', err);
        }
    }

    async function toggleDssRecommendation(recId, nextStatus) {
        try {
            await ReveAdminAPI.updateDssRecommendationStatus(recId, nextStatus);
            showToast(`Đã cập nhật trạng thái khuyến nghị ${recId}!`, 'success');
            await renderDssSeasonalityTab();
        } catch (err) {
            showToast('Lỗi cập nhật đề xuất: ' + err.message, 'error');
        }
    }

    async function exportReportsExcel(source = 'reports') {
        try {
            const selId = source === 'dashboard' ? 'dashboardDateFilter' : 'reportsPeriodSelect';
            const period = document.getElementById(selId)?.value || 'month';
            const scope = {
                marketId: state.currentMarket || 'all',
                branchCode: state.currentBranch || 'all',
                channel: document.getElementById(source === 'dashboard' ? 'dashboardChannelFilter' : 'reportsChannelSelect')?.value || 'ALL',
                fulfillment: document.getElementById('reportsFulfillmentSelect')?.value || 'ALL',
                category: document.getElementById('reportsCategorySelect')?.value || 'ALL'
            };
            const tabArg = (source === 'reports_tab') ? (state.reportsActiveTab || 'sales') : 'all';
            if (tabArg === 'dss') {
                await exportDssExcel();
                return;
            }
            showToast('Đang kết xuất báo cáo Excel...', 'info');
            const res = await ReveAdminAPI.exportReportsExcel(period, scope, tabArg);
            showToast(`Đã xuất file báo cáo (${res.workbookSheets} sheet): ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05G] exportReportsExcel error:', err);
            showToast('Lỗi xuất Excel: ' + err.message, 'error');
        }
    }

    // ========================================================
    // 8. CÀI ĐẶT CỬA HÀNG, TÀI KHOẢN, PHÂN QUYỀN & NHẬT KÝ (FE-05H)
    // ========================================================
    const fe05hState = {
        accountsTab: 'users',
        accPage: 1,
        accPageSize: 10,
        auditPage: 1,
        auditPageSize: 10,
        auditCachedRows: [],
        rbacPendingChanges: {},
        rbacLoadedRole: 'OPS_MANAGER',
        settingsSavedSnapshot: null,
        employeesCache: null
    };

    const SYSTEM_ROUTES_16 = [
        { route: 'dashboard', label: 'Tổng quan', moduleKey: 'DASHBOARD', moduleLabel: 'Tổng quan điều hành' },
        { route: 'orders', label: 'Đơn hàng', moduleKey: 'ORDERS', moduleLabel: 'Quản lý đơn hàng' },
        { route: 'products', label: 'Sản phẩm', moduleKey: 'CATALOG', moduleLabel: 'Sản phẩm & Danh mục (dùng chung)' },
        { route: 'combos', label: 'Combo', moduleKey: 'CATALOG', moduleLabel: 'Sản phẩm & Danh mục (dùng chung)' },
        { route: 'pricing', label: 'Bảng giá', moduleKey: 'PRICING', moduleLabel: 'Bảng giá & Chính sách giá' },
        { route: 'customers', label: 'Khách hàng', moduleKey: 'CUSTOMERS', moduleLabel: 'Khách hàng' },
        { route: 'promotions', label: 'Khuyến mãi', moduleKey: 'PROMOTIONS', moduleLabel: 'Khuyến mãi & Điểm thưởng' },
        { route: 'inventory', label: 'Quản lý kho', moduleKey: 'INVENTORY', moduleLabel: 'Quản lý kho' },
        { route: 'suppliers', label: 'Nhà cung cấp', moduleKey: 'SUPPLIERS', moduleLabel: 'Nhà cung cấp' },
        { route: 'branches', label: 'Chi nhánh', moduleKey: 'BRANCHES', moduleLabel: 'Chi nhánh' },
        { route: 'employees', label: 'Nhân viên', moduleKey: 'EMPLOYEES', moduleLabel: 'Nhân viên & Ca làm việc' },
        { route: 'reports', label: 'Báo cáo kinh doanh', moduleKey: 'FINANCE_BI', moduleLabel: 'Báo cáo & Tài chính (dùng chung)' },
        { route: 'costs', label: 'Chi phí & Lợi nhuận', moduleKey: 'FINANCE_BI', moduleLabel: 'Báo cáo & Tài chính (dùng chung)' },
        { route: 'accounts', label: 'Tài khoản & Phân quyền', moduleKey: 'SYSTEM', moduleLabel: 'Quản trị hệ thống (dùng chung)' },
        { route: 'activity-logs', label: 'Nhật ký hoạt động', moduleKey: 'SYSTEM', moduleLabel: 'Quản trị hệ thống (dùng chung)' },
        { route: 'settings', label: 'Cài đặt', moduleKey: 'SYSTEM', moduleLabel: 'Quản trị hệ thống (dùng chung)' }
    ];

    const OFFICIAL_BRANCH_OPTIONS = [
        { code: 'HCM-01', label: 'HCM-01 — Rêve Võ Văn Ngân' },
        { code: 'HCM-02', label: 'HCM-02 — Rêve Lê Thánh Tôn' },
        { code: 'HCM-03', label: 'HCM-03 — Rêve Phan Văn Trị' },
        { code: 'HN-01', label: 'HN-01 — Rêve Xuân Thủy' },
        { code: 'HN-02', label: 'HN-02 — Rêve Tràng Tiền' },
        { code: 'DN-01', label: 'DN-01 — Rêve Bạch Đằng' }
    ];

    const OFFICIAL_MARKET_OPTIONS = [
        { code: 'MARKET:HCM', label: 'Thị trường TP. Hồ Chí Minh' },
        { code: 'MARKET:HN', label: 'Thị trường Hà Nội' },
        { code: 'MARKET:DN', label: 'Thị trường Đà Nẵng' }
    ];

    function _formatDateTimeVi(isoOrStr) {
        if (!isoOrStr) return null;
        const d = new Date(isoOrStr);
        if (Number.isNaN(d.getTime())) return String(isoOrStr);
        const pad2 = n => String(n).padStart(2, '0');
        const vn = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
        return `${pad2(vn.getHours())}:${pad2(vn.getMinutes())} ${pad2(vn.getDate())}/${pad2(vn.getMonth() + 1)}/${vn.getFullYear()}`;
    }

    function _formatScopeBadgeText(scopeBranch) {
        if (!scopeBranch || scopeBranch === 'ALL' || scopeBranch === 'GLOBAL') return 'Toàn chuỗi';
        if (scopeBranch === 'MARKET:HCM') return 'Thị trường TP. HCM';
        if (scopeBranch === 'MARKET:HN') return 'Thị trường Hà Nội';
        if (scopeBranch === 'MARKET:DN') return 'Thị trường Đà Nẵng';
        return scopeBranch;
    }

    function _getAllowedScopesForRole(roleCode) {
        const r = String(roleCode || '').toUpperCase();
        if (r === 'SUPER_ADMIN') {
            return [{ code: 'ALL', label: 'Toàn chuỗi' }];
        }
        if (r === 'OPS_MANAGER' || r === 'ACCOUNTANT') {
            return [{ code: 'ALL', label: 'Toàn chuỗi' }, ...OFFICIAL_MARKET_OPTIONS];
        }
        if (r === 'INVENTORY_STAFF') {
            return [{ code: 'ALL', label: 'Toàn chuỗi' }, ...OFFICIAL_BRANCH_OPTIONS];
        }
        return [...OFFICIAL_BRANCH_OPTIONS];
    }

    function _collectCurrentSettingsForm() {
        return {
            storeName: document.getElementById('settingStoreName')?.value?.trim() || '',
            brandSlogan: document.getElementById('settingSlogan')?.value?.trim() || '',
            hotline: document.getElementById('settingHotline')?.value?.trim() || '',
            contactEmail: document.getElementById('settingEmail')?.value?.trim() || '',
            address: document.getElementById('settingAddress')?.value?.trim() || '',
            openingHours: document.getElementById('settingHours')?.value?.trim() || '',
            shippingFee: Number(document.getElementById('settingShippingFee')?.value ?? 15000),
            freeShippingMinOrder: Number(document.getElementById('settingFreeShippingMin')?.value ?? 200000),
            taxRate: Number(document.getElementById('settingTaxRate')?.value ?? 8),
            lowStockThreshold: Number(document.getElementById('settingLowStockThreshold')?.value ?? 15),
            paymentBank: document.getElementById('settingPaymentBank')?.value || 'MBBANK'
        };
    }

    function _applySettingsToForm(settings) {
        if (!settings) return;
        setInputValue('settingStoreName', settings.storeName || settings.brandName || 'Rêve Café & Tea');
        setInputValue('settingSlogan', settings.brandSlogan || '');
        setInputValue('settingHotline', settings.hotline || '1900 8866');
        setInputValue('settingEmail', settings.contactEmail || 'contact@reve.vn');
        setInputValue('settingAddress', settings.address || '');
        setInputValue('settingHours', settings.openingHours || '07:00 - 22:30');
        setInputValue('settingShippingFee', settings.shippingFee !== undefined ? settings.shippingFee : 15000);
        setInputValue('settingFreeShippingMin', settings.freeShippingMinOrder !== undefined ? settings.freeShippingMinOrder : 200000);
        const resolvedTax = settings.taxRate !== undefined
            ? settings.taxRate
            : (settings.defaultTaxRate !== undefined ? Math.round(Number(settings.defaultTaxRate) * 10000) / 100 : 8);
        setInputValue('settingTaxRate', resolvedTax);
        setInputValue('settingLowStockThreshold', settings.lowStockThreshold !== undefined ? settings.lowStockThreshold : 15);
        const bankEl = document.getElementById('settingPaymentBank');
        if (bankEl && settings.paymentBank) bankEl.value = settings.paymentBank;
    }

    function _refreshSettingsDirtyState() {
        const badge = document.getElementById('settingsDirtyBadge');
        const snap = fe05hState.settingsSavedSnapshot;
        if (!badge || !snap) return;
        const curr = _collectCurrentSettingsForm();
        const isDirty = Object.keys(curr).some(k => String(curr[k]) !== String(snap[k] ?? ''));
        badge.style.display = isDirty ? 'inline-flex' : 'none';
    }

    async function loadSettings() {
        try {
            const settings = await ReveAdminAPI.getSettings();
            if (settings) {
                _applySettingsToForm(settings);
                fe05hState.settingsSavedSnapshot = _collectCurrentSettingsForm();
                _refreshSettingsDirtyState();
            }

            const form = document.getElementById('formStoreSettings');
            if (form && !form.dataset.dirtyBound) {
                form.dataset.dirtyBound = '1';
                form.addEventListener('input', _refreshSettingsDirtyState);
                form.addEventListener('change', _refreshSettingsDirtyState);
            }

            const canEdit = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'edit');
            const saveBtn = document.getElementById('btnSaveSettingsSubmit');
            const resetBtn = document.getElementById('btnResetSettingsChanges');
            if (saveBtn) saveBtn.style.display = canEdit ? '' : 'none';
            if (resetBtn) resetBtn.style.display = canEdit ? '' : 'none';
            if (form) {
                form.querySelectorAll('input, select').forEach(el => { el.disabled = !canEdit; });
            }
        } catch (e) {
            console.error('Lỗi tải cài đặt:', e);
            showToast('Không thể tải cài đặt: ' + e.message, 'error');
        }
    }

    function resetUnsavedSettings() {
        if (!fe05hState.settingsSavedSnapshot) return;
        _applySettingsToForm(fe05hState.settingsSavedSnapshot);
        _refreshSettingsDirtyState();
        showToast('Đã khôi phục giá trị cài đặt đã lưu gần nhất.', 'info');
    }

    function _translateAuditDescription(log) {
        const raw = String(log.actionDesc || log.detail || '').trim();
        if (!raw) return null;

        // Chuẩn hóa thông điệp phân quyền sang tiếng Việt tự nhiên
        const rbacMatch = raw.match(/Cập nhật quyền \[([^\]]+)\] phân hệ ([A-Z_]+) cho vai trò ([A-Z_]+)\s*->\s*(CHO PHÉP|THU HỒI)/i);
        if (rbacMatch) {
            const actMap = { view: 'xem', create: 'thêm mới', edit: 'chỉnh sửa', delete: 'xóa', export: 'xuất dữ liệu' };
            const modMap = {
                DASHBOARD: 'Tổng quan', ORDERS: 'Đơn hàng', CATALOG: 'Sản phẩm & Danh mục',
                PRICING: 'Bảng giá', CUSTOMERS: 'Khách hàng', PROMOTIONS: 'Khuyến mãi',
                INVENTORY: 'Quản lý kho', SUPPLIERS: 'Nhà cung cấp', BRANCHES: 'Chi nhánh',
                EMPLOYEES: 'Nhân viên', FINANCE_BI: 'Báo cáo & Tài chính', SYSTEM: 'Hệ thống'
            };
            const actVi = actMap[rbacMatch[1].toLowerCase()] || rbacMatch[1];
            const modVi = modMap[rbacMatch[2].toUpperCase()] || rbacMatch[2];
            const roleVi = ReveAdminAPI.formatRoleName(rbacMatch[3]);
            const verb = rbacMatch[4].toUpperCase() === 'THU HỒI' ? 'Thu hồi' : 'Cấp';
            return `${verb} quyền ${actVi} phân hệ ${modVi} của ${roleVi}`;
        }
        return raw;
    }

    function renderAuditLogRowHtml(log) {
        const resultMap = {
            SUCCESS: { label: 'Thành công', cls: 'success' },
            PAYMENT_CONFIRMED: { label: 'Thành công', cls: 'success' },
            TRIGGERED_DOWNLOAD: { label: 'Xuất file', cls: 'success' },
            INITIATED: { label: 'Đã ghi nhận', cls: 'success' },
            OPENED_PRINT_VIEW: { label: 'Mở phiếu in', cls: 'success' },
            BLOCKED: { label: 'Bị chặn', cls: 'blocked' },
            DENIED_PERMISSION: { label: 'Từ chối quyền', cls: 'denied' },
            CANCELLED: { label: 'Đã hủy', cls: 'cancelled' },
            FAILED: { label: 'Thất bại', cls: 'denied' }
        };
        const typeMap = {
            PRODUCT: 'Sản phẩm',
            CATEGORY: 'Danh mục',
            TOPPING: 'Topping',
            COMBO: 'Combo',
            ORDER: 'Đơn hàng',
            PROMOTION: 'Khuyến mãi',
            FLASH_SALE: 'Flash Sale',
            LOYALTY: 'Điểm thưởng',
            LOYALTY_GIFT: 'Quà đổi điểm',
            CUSTOMER: 'Khách hàng',
            REPORT: 'Báo cáo & Phân tích',
            PRICING: 'Bảng giá',
            INVENTORY: 'Quản lý kho',
            SUPPLIER: 'Nhà cung cấp',
            BRANCH: 'Chi nhánh',
            EMPLOYEE: 'Nhân viên',
            ACCOUNT: 'Tài khoản & Phân quyền',
            SETTINGS: 'Cài đặt',
            SYSTEM: 'Hệ thống'
        };
        const timeText = _formatDateTimeVi(log.timestamp) || log.timestampVN || '--';
        const actorName = log.fullName || log.username || 'Hệ thống';
        const actorRole = ReveAdminAPI.formatRoleName(log.role || log.roleName);
        const objType = typeMap[log.targetType] || log.targetType || 'Hệ thống';
        const objName = log.targetName || (log.targetId ? `#${log.targetId}` : 'Chưa xác định');
        const translatedDesc = _translateAuditDescription(log);
        const descHtml = translatedDesc
            ? escapeHtml(translatedDesc)
            : '<span style="color: var(--color-text-muted); font-style: italic;">Chưa có thông tin</span>';
        const resInfo = resultMap[log.result] || { label: log.result || 'Đã ghi nhận', cls: 'success' };

        return `
            <tr>
                <td style="font-size: 12px; white-space: nowrap;">${escapeHtml(timeText)}</td>
                <td>
                    <div style="font-weight: 600; font-size: 12.5px;">${escapeHtml(actorName)}</div>
                    <div style="font-size: 11px; color: var(--color-text-muted);">${escapeHtml(actorRole)}</div>
                </td>
                <td>
                    <div style="font-size: 11px; color: var(--color-text-muted);">${escapeHtml(objType)}</div>
                    <div style="font-weight: 600; font-size: 12.5px;">${escapeHtml(String(objName))}</div>
                </td>
                <td style="font-size: 12.5px;">${descHtml}</td>
                <td style="text-align: center;">
                    <span class="audit-result-badge ${resInfo.cls}">${escapeHtml(resInfo.label)}</span>
                </td>
                <td style="text-align: right; white-space: nowrap;">
                    <button type="button" class="btn-table-action" title="Xem chi tiết sự kiện" onclick="ReveAdminApp.openAuditDetailModal('${escapeHtml(String(log.id || ''))}')">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }

    async function handleSaveStoreSettings(e) {
        e.preventDefault();
        try {
            const payload = _collectCurrentSettingsForm();
            const prev = fe05hState.settingsSavedSnapshot || {};
            const sensitiveChanged =
                String(payload.shippingFee) !== String(prev.shippingFee) ||
                String(payload.freeShippingMinOrder) !== String(prev.freeShippingMinOrder) ||
                String(payload.taxRate) !== String(prev.taxRate) ||
                String(payload.paymentBank) !== String(prev.paymentBank);

            if (sensitiveChanged) {
                const ok = await uiConfirm('Bạn đang thay đổi cấu hình giao hàng, thuế VAT hoặc tài khoản nhận chuyển khoản. Thay đổi chỉ áp dụng cho giao dịch mới, không tính lại đơn hàng lịch sử. Xác nhận lưu?', { title: 'Xác nhận lưu cấu hình' });
                if (!ok) return;
            }

            const saved = await ReveAdminAPI.saveSettings(payload);
            _applySettingsToForm(saved);
            fe05hState.settingsSavedSnapshot = _collectCurrentSettingsForm();
            _refreshSettingsDirtyState();
            showToast('Đã lưu cấu hình thông tin và vận hành hệ thống!', 'success');
        } catch (err) {
            showToast('Lỗi lưu cài đặt: ' + err.message, 'error');
        }
    }

    async function _ensureEmployeesForAccountModal() {
        if (fe05hState.employeesCache) return fe05hState.employeesCache;
        try {
            const res = await ReveAdminAPI.getEmployees({ pageSize: 500 });
            const list = Array.isArray(res) ? res : (res?.data || res?.employees || []);
            fe05hState.employeesCache = list;
            return list;
        } catch (_) {
            return [];
        }
    }

    function _populateScopeOptions(selectEl, roleCode, currentVal) {
        if (!selectEl) return;
        const allowed = _getAllowedScopesForRole(roleCode);
        selectEl.innerHTML = allowed.map(opt => `<option value="${opt.code}">${escapeHtml(opt.label)}</option>`).join('');
        const matched = allowed.some(opt => opt.code === currentVal);
        selectEl.value = matched ? currentVal : allowed[0].code;
    }

    function onAdminFormRoleChange() {
        const roleEl = document.getElementById('adminFormRole');
        const scopeEl = document.getElementById('adminFormScopeBranch');
        if (!roleEl || !scopeEl) return;
        const prevScope = scopeEl.value;
        const allowed = _getAllowedScopesForRole(roleEl.value);
        const stillValid = allowed.some(opt => opt.code === prevScope);
        _populateScopeOptions(scopeEl, roleEl.value, stillValid ? prevScope : allowed[0].code);
        if (prevScope && !stillValid) {
            showToast(`Phạm vi cũ không phù hợp với vai trò mới; đã chuyển sang ${allowed[0].label}.`, 'info');
        }
    }

    function onAdminAccountKindChange() {
        const kind = document.getElementById('adminFormAccountKind')?.value || 'STAFF';
        const empWrap = document.getElementById('adminFormEmpSelectWrap');
        const fullNameEl = document.getElementById('adminFormFullName');
        const empCodeEl = document.getElementById('adminFormEmpCode');
        const empSelect = document.getElementById('adminFormEmployeeSelect');
        if (kind === 'SPECIAL') {
            if (empWrap) empWrap.style.display = 'none';
            if (empSelect) empSelect.value = '';
            if (empCodeEl) empCodeEl.value = '';
            if (fullNameEl) fullNameEl.readOnly = false;
        } else {
            if (empWrap) empWrap.style.display = '';
        }
    }

    async function onAdminEmployeeSelectChange() {
        const code = document.getElementById('adminFormEmployeeSelect')?.value || '';
        const list = await _ensureEmployeesForAccountModal();
        const emp = list.find(x => (x.code || x.employee_code) === code);
        if (!emp) {
            setInputValue('adminFormEmpCode', '');
            return;
        }
        setInputValue('adminFormEmpCode', emp.code || emp.employee_code || '');
        setInputValue('adminFormFullName', emp.name || emp.full_name || '');
        if (emp.email) setInputValue('adminFormEmail', emp.email);
        const branchCode = emp.branch_code || emp.branchCode;
        const roleEl = document.getElementById('adminFormRole');
        const scopeEl = document.getElementById('adminFormScopeBranch');
        if (branchCode && scopeEl && roleEl) {
            const allowed = _getAllowedScopesForRole(roleEl.value);
            if (allowed.some(o => o.code === branchCode)) {
                scopeEl.value = branchCode;
            }
        }
    }

    function _renderExtraRoleScopeRows(extraScopes = []) {
        const listEl = document.getElementById('adminFormExtraScopesList');
        if (!listEl) return;
        if (!extraScopes || extraScopes.length === 0) {
            listEl.innerHTML = '<div style="font-size: 12px; color: var(--color-text-muted);">Chưa có quyền kiêm nhiệm bổ sung.</div>';
            return;
        }
        listEl.innerHTML = extraScopes.map((rs, idx) => {
            const scopeVal = rs.scopeType === 'GLOBAL' ? 'ALL' : (rs.scopeType === 'MARKET' ? `MARKET:${rs.marketId}` : (rs.branchId || 'HCM-01'));
            const allowedScopes = _getAllowedScopesForRole(rs.roleCode || 'STORE_MANAGER');
            const roleOpts = [
                ['OPS_MANAGER', 'Giám đốc vận hành chuỗi'],
                ['STORE_MANAGER', 'Cửa hàng trưởng'],
                ['SHIFT_LEADER', 'Trưởng ca'],
                ['BARISTA', 'Nhân viên pha chế'],
                ['CASHIER', 'Nhân viên thu ngân'],
                ['INVENTORY_STAFF', 'Nhân viên kho vận'],
                ['ACCOUNTANT', 'Kế toán']
            ].map(([c, l]) => `<option value="${c}" ${rs.roleCode === c ? 'selected' : ''}>${l}</option>`).join('');
            const scopeOpts = allowedScopes.map(o => `<option value="${o.code}" ${scopeVal === o.code ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('');
            return `
                <div class="extra-role-scope-row" data-idx="${idx}" style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: center;">
                    <select class="form-select extra-rs-role" onchange="ReveAdminApp.onAdminFormRoleChange()">${roleOpts}</select>
                    <select class="form-select extra-rs-scope">${scopeOpts}</select>
                    <button type="button" class="btn-table-action" title="Thu hồi quyền bổ sung" onclick="ReveAdminApp.removeExtraRoleScopeRow(${idx})" style="color: #C62828;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    function _readExtraRoleScopeRows() {
        const rows = document.querySelectorAll('#adminFormExtraScopesList .extra-role-scope-row');
        return Array.from(rows).map(row => {
            const rc = row.querySelector('.extra-rs-role')?.value || 'STORE_MANAGER';
            const sc = row.querySelector('.extra-rs-scope')?.value || 'HCM-01';
            const scopeType = sc === 'ALL' ? 'GLOBAL' : (sc.startsWith('MARKET:') ? 'MARKET' : 'BRANCH');
            return {
                roleCode: rc,
                scopeType,
                marketId: scopeType === 'MARKET' ? sc.replace('MARKET:', '') : (scopeType === 'BRANCH' ? sc.split('-')[0] : ''),
                branchId: scopeType === 'BRANCH' ? sc : '',
                isActive: true
            };
        });
    }

    function addExtraRoleScopeRow() {
        const currentRows = _readExtraRoleScopeRows();
        currentRows.push({ roleCode: 'STORE_MANAGER', scopeType: 'BRANCH', marketId: 'HCM', branchId: 'HCM-01', isActive: true });
        _renderExtraRoleScopeRows(currentRows);
    }

    function removeExtraRoleScopeRow(idx) {
        const currentRows = _readExtraRoleScopeRows();
        currentRows.splice(idx, 1);
        _renderExtraRoleScopeRows(currentRows);
    }

    async function openAdminAccountModal(userId = null) {
        const form = document.getElementById('formAdminUser');
        if (form) form.reset();
        const idEl = document.getElementById('adminFormUserId');
        const userEl = document.getElementById('adminFormUsername');
        const titleEl = document.getElementById('modalAdminUserTitle');
        const passEl = document.getElementById('adminFormPassword');
        const passLabel = document.getElementById('adminFormPasswordLabel');
        const kindEl = document.getElementById('adminFormAccountKind');
        const empSelect = document.getElementById('adminFormEmployeeSelect');
        const roleEl = document.getElementById('adminFormRole');
        const scopeEl = document.getElementById('adminFormScopeBranch');

        const employees = await _ensureEmployeesForAccountModal();
        if (empSelect) {
            empSelect.innerHTML = '<option value="">-- Chọn nhân viên chính thức --</option>' + employees.map(emp => {
                const code = emp.code || emp.employee_code;
                const name = emp.name || emp.full_name;
                const br = emp.branch_code || emp.branchCode || '';
                return `<option value="${escapeHtml(code)}">${escapeHtml(code)} — ${escapeHtml(name)} (${escapeHtml(br)})</option>`;
            }).join('');
        }

        if (userId) {
            const users = await ReveAdminAPI.getAdminUsers();
            const u = users.find(x => x.id === Number(userId));
            if (u) {
                if (idEl) idEl.value = u.id;
                if (titleEl) titleEl.textContent = `Chỉnh sửa tài khoản: ${u.username}`;
                if (userEl) { userEl.value = u.username; userEl.readOnly = (u.username === 'admin'); }
                if (kindEl) kindEl.value = u.employeeCode ? 'STAFF' : 'SPECIAL';
                onAdminAccountKindChange();
                if (empSelect && u.employeeCode) empSelect.value = u.employeeCode;
                setInputValue('adminFormEmpCode', u.employeeCode || '');
                setInputValue('adminFormFullName', u.fullName || '');
                setInputValue('adminFormEmail', u.email || '');
                if (passEl) {
                    passEl.value = '';
                    passEl.required = false;
                    passEl.placeholder = 'Để trống nếu giữ nguyên mật khẩu hiện tại';
                }
                if (passLabel) passLabel.textContent = 'Mật khẩu mới (tùy chọn):';
                if (roleEl) roleEl.value = u.role || 'STORE_MANAGER';
                _populateScopeOptions(scopeEl, roleEl ? roleEl.value : 'STORE_MANAGER', u.scopeBranch || 'HCM-01');
                const extra = Array.isArray(u.roleScopes) && u.roleScopes.length > 1 ? u.roleScopes.slice(1) : [];
                _renderExtraRoleScopeRows(extra);
            }
        } else {
            if (idEl) idEl.value = '';
            if (titleEl) titleEl.textContent = 'Tạo tài khoản quản trị mới';
            if (userEl) { userEl.value = ''; userEl.readOnly = false; }
            if (kindEl) kindEl.value = 'STAFF';
            onAdminAccountKindChange();
            if (empSelect) empSelect.value = '';
            setInputValue('adminFormEmpCode', '');
            if (passEl) {
                passEl.value = '';
                passEl.required = true;
                passEl.placeholder = 'Nhập mật khẩu thiết lập (tối thiểu 6 ký tự)';
            }
            if (passLabel) passLabel.textContent = 'Mật khẩu (*):';
            if (roleEl) roleEl.value = 'STORE_MANAGER';
            _populateScopeOptions(scopeEl, 'STORE_MANAGER', 'HCM-01');
            _renderExtraRoleScopeRows([]);
        }
        openModal('modalAdminUserForm');
    }

    async function handleSaveAdminUser(e) {
        e.preventDefault();
        const saveBtn = document.getElementById('btnSaveAdminUserSubmit');
        if (saveBtn) saveBtn.disabled = true;
        try {
            const id = document.getElementById('adminFormUserId')?.value || null;
            const kind = document.getElementById('adminFormAccountKind')?.value || 'STAFF';
            const username = document.getElementById('adminFormUsername')?.value;
            const employeeCode = kind === 'STAFF' ? (document.getElementById('adminFormEmpCode')?.value?.trim() || null) : null;
            if (kind === 'STAFF' && !employeeCode) {
                throw new Error('Vui lòng chọn một nhân viên từ danh sách chính thức.');
            }
            const fullName = document.getElementById('adminFormFullName')?.value;
            const email = document.getElementById('adminFormEmail')?.value;
            const password = document.getElementById('adminFormPassword')?.value;
            const role = document.getElementById('adminFormRole')?.value;
            const scopeBranch = document.getElementById('adminFormScopeBranch')?.value;

            const primaryType = scopeBranch === 'ALL' ? 'GLOBAL' : (scopeBranch && scopeBranch.startsWith('MARKET:') ? 'MARKET' : 'BRANCH');
            const primaryScope = {
                roleCode: role,
                scopeType: primaryType,
                marketId: primaryType === 'MARKET' ? scopeBranch.replace('MARKET:', '') : (primaryType === 'BRANCH' ? scopeBranch.split('-')[0] : ''),
                branchId: primaryType === 'BRANCH' ? scopeBranch : '',
                isActive: true
            };
            const extraScopes = _readExtraRoleScopeRows();
            const roleScopes = extraScopes.length > 0 ? [primaryScope, ...extraScopes] : undefined;

            await ReveAdminAPI.saveAdminUser({
                id: id ? Number(id) : null,
                username,
                employeeCode,
                fullName,
                email,
                password,
                role,
                scopeBranch,
                roleScopes
            });
            showToast(id ? `Đã cập nhật tài khoản "${fullName}"!` : `Đã tạo tài khoản "${fullName}" thành công!`, 'success');
            closeModal('modalAdminUserForm');
            if (state.currentView === 'accounts') await loadAccountsView();
        } catch (err) {
            showToast('Lỗi lưu tài khoản: ' + err.message, 'error');
        } finally {
            if (saveBtn) saveBtn.disabled = false;
        }
    }

    // ---- VIEW: TÀI KHOẢN & PHÂN QUYỀN (FE-05H.1) ----
    async function loadAccountsView() {
        try {
            const [allUsers, rbacData] = await Promise.all([
                ReveAdminAPI.getAdminUsers(),
                ReveAdminAPI.getAdminRolesAndMatrix()
            ]);
            const activeCount = allUsers.filter(u => u.status === 'ACTIVE').length;
            const lockedCount = allUsers.filter(u => u.status !== 'ACTIVE').length;
            const roleCount = Array.isArray(rbacData?.roles) ? rbacData.roles.length : 0;

            setElText('kpiAccountsTotal', formatNumberVi(allUsers.length));
            setElText('kpiAccountsTotalSub', `Gồm ${activeCount} hoạt động, ${lockedCount} bị khóa`);
            setElText('kpiAccountsActive', formatNumberVi(activeCount));
            setElText('kpiAccountsRoles', formatNumberVi(roleCount));
            setElText('kpiAccountsLocked', formatNumberVi(lockedCount));

            // Hiển thị cảnh báo xung đột dữ liệu (trùng mã NV / email)
            const conflicts = ReveAdminAPI.detectAccountConflicts ? ReveAdminAPI.detectAccountConflicts(allUsers) : [];
            const conflictBanner = document.getElementById('accountsConflictBanner');
            if (conflictBanner) {
                if (conflicts.length > 0) {
                    conflictBanner.style.display = 'block';
                    conflictBanner.innerHTML = `<strong><i class="fa-solid fa-triangle-exclamation"></i> Phát hiện dữ liệu cần đối soát:</strong> ${conflicts.map(c => escapeHtml(c.message)).join(' · ')}`;
                } else {
                    conflictBanner.style.display = 'none';
                }
            }

            // Phân quyền nút thao tác
            const canCreate = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'create') || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'edit');
            const canExport = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'export') || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'view');
            const createBtn = document.getElementById('btnOpenCreateAccountModal');
            const expBtn = document.getElementById('btnExportRbacExcel');
            if (createBtn) createBtn.style.display = canCreate ? '' : 'none';
            if (expBtn) expBtn.style.display = canExport ? '' : 'none';

            await filterAccountsTable();
            await renderRbacMatrix();
            switchAccountsTab(fe05hState.accountsTab || 'users');
        } catch (err) {
            console.error('[FE-05H.1] loadAccountsView error:', err);
            showToast('Lỗi tải dữ liệu tài khoản: ' + err.message, 'error');
        }
    }

    function switchAccountsTab(tabKey) {
        fe05hState.accountsTab = tabKey || 'users';
        ['users', 'rbac'].forEach(k => {
            const btn = document.getElementById(`accountsTabBtn-${k}`);
            const pane = document.getElementById(`accountsTabContent-${k}`);
            if (btn) btn.classList.toggle('active', k === fe05hState.accountsTab);
            if (pane) {
                pane.classList.toggle('active', k === fe05hState.accountsTab);
                pane.style.display = (k === fe05hState.accountsTab) ? 'block' : 'none';
            }
        });
    }

    function onAccountsFilterChange() {
        fe05hState.accPage = 1;
        filterAccountsTable();
    }

    function onAccountsPageSizeChange(val) {
        fe05hState.accPageSize = Number(val) === 20 ? 20 : 10;
        fe05hState.accPage = 1;
        filterAccountsTable();
    }

    function resetAccountsFilters() {
        setInputValue('accSearchInput', '');
        const rEl = document.getElementById('accRoleFilter');
        const bEl = document.getElementById('accBranchFilter');
        const sEl = document.getElementById('accStatusFilter');
        if (rEl) rEl.value = 'ALL';
        if (bEl) bEl.value = 'ALL';
        if (sEl) sEl.value = 'ALL';
        onAccountsFilterChange();
    }

    function setAccountsPage(p) {
        fe05hState.accPage = Math.max(1, Number(p) || 1);
        filterAccountsTable();
    }

    async function filterAccountsTable() {
        const search = document.getElementById('accSearchInput')?.value || '';
        const role = document.getElementById('accRoleFilter')?.value || 'ALL';
        const scopeBranch = document.getElementById('accBranchFilter')?.value || 'ALL';
        const status = document.getElementById('accStatusFilter')?.value || 'ALL';

        const users = await ReveAdminAPI.getAdminUsers({ search, role, scopeBranch, status });
        setElText('accCountLabel', `${formatNumberVi(users.length)} tài khoản`);

        const total = users.length;
        const pageSize = fe05hState.accPageSize || 10;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (fe05hState.accPage > totalPages) fe05hState.accPage = totalPages;
        const startIdx = (fe05hState.accPage - 1) * pageSize;
        const pageRows = users.slice(startIdx, startIdx + pageSize);

        const pagInfo = document.getElementById('accPaginationInfo');
        const pagBtns = document.getElementById('accPaginationButtons');
        if (pagInfo) {
            if (total === 0) pagInfo.textContent = 'Hiển thị 0 / 0 tài khoản';
            else pagInfo.textContent = `Hiển thị ${startIdx + 1}–${startIdx + pageRows.length} trên tổng ${formatNumberVi(total)} tài khoản (Trang ${fe05hState.accPage}/${totalPages})`;
        }
        if (pagBtns) {
            let bHtml = '';
            if (fe05hState.accPage > 1) {
                bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAccountsPage(${fe05hState.accPage - 1})">&laquo; Trước</button>`;
            }
            if (fe05hState.accPage < totalPages) {
                bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAccountsPage(${fe05hState.accPage + 1})">Sau &raquo;</button>`;
            }
            pagBtns.innerHTML = bHtml;
        }

        const tbody = document.getElementById('accountsUsersTbody');
        if (!tbody) return;
        if (pageRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--color-text-muted);">Không tìm thấy tài khoản phù hợp bộ lọc.</td></tr>';
            return;
        }

        const canEdit = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'edit');

        tbody.innerHTML = pageRows.map(u => {
            const stCls = u.status === 'ACTIVE' ? 'badge-completed' : 'badge-cancelled';
            const stLabel = u.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khóa';
            const scopeLabel = _formatScopeBadgeText(u.scopeBranch);
            const lastLogin = u.lastLoginAt ? _formatDateTimeVi(u.lastLoginAt) : 'Chưa đăng nhập';
            const lockIcon = u.status === 'ACTIVE' ? 'fa-lock' : 'fa-lock-open';
            const lockTitle = u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản';
            const extraRoles = Array.isArray(u.roleScopes) ? u.roleScopes.filter(rs => rs.isActive !== false) : [];
            const multiRoleNote = extraRoles.length > 1
                ? `<span style="display:inline-block; margin-left:6px; font-size:11px; background:#E3F2FD; color:#1565C0; padding:1px 6px; border-radius:4px; font-weight:600;">+${extraRoles.length - 1} vai trò</span>`
                : '';

            return `
                <tr>
                    <td><strong>${escapeHtml(u.username)}</strong></td>
                    <td>
                        <div style="font-weight:600;">${escapeHtml(u.fullName)}</div>
                        ${u.employeeCode ? `<div style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(u.employeeCode)}</div>` : '<div style="font-size:11px; color:var(--color-text-muted);">Tài khoản hệ thống</div>'}
                    </td>
                    <td style="font-size:12px;">${escapeHtml(u.email || '—')}</td>
                    <td>
                        <span style="font-size:12px; font-weight:600; color:var(--color-primary);">${escapeHtml(ReveAdminAPI.formatRoleName(u.role))}</span>${multiRoleNote}
                    </td>
                    <td><span class="badge" style="background:#F4EFE8; color:#5C4B45; padding:3px 8px; border-radius:4px; font-size:11.5px;">${escapeHtml(scopeLabel)}</span></td>
                    <td style="font-size:12px; color:var(--color-text-muted); white-space:nowrap;">${escapeHtml(lastLogin)}</td>
                    <td style="text-align:center;"><span class="badge-status ${stCls}">${stLabel}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                        <button type="button" class="btn-table-action" title="Xem chi tiết tài khoản" onclick="ReveAdminApp.openAccountDetailModal(${u.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        ${canEdit ? `
                            <button type="button" class="btn-table-action" title="Chỉnh sửa tài khoản" onclick="ReveAdminApp.openAdminAccountModal(${u.id})">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button type="button" class="btn-table-action" title="${lockTitle}" onclick="ReveAdminApp.toggleAdminAccountLock(${u.id})">
                                <i class="fa-solid ${lockIcon}"></i>
                            </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function openAccountDetailModal(userId) {
        const users = await ReveAdminAPI.getAdminUsers();
        const u = users.find(x => x.id === Number(userId));
        if (!u) return showToast('Không tìm thấy thông tin tài khoản.', 'error');
        setElText('accDetailTitle', `Tài khoản: ${u.username}`);
        setElText('accDetailSub', `${u.fullName}${u.employeeCode ? ' (' + u.employeeCode + ')' : ''}`);
        const body = document.getElementById('accDetailBody');
        if (body) {
            const scopes = Array.isArray(u.roleScopes) && u.roleScopes.length > 0
                ? u.roleScopes
                : [{ roleCode: u.role, scopeType: (!u.scopeBranch || u.scopeBranch === 'ALL') ? 'GLOBAL' : (u.scopeBranch.startsWith('MARKET:') ? 'MARKET' : 'BRANCH'), marketId: '', branchId: u.scopeBranch || '', isActive: true }];
            const rowsHtml = scopes.map((rs, idx) => {
                const scText = rs.scopeType === 'GLOBAL' ? 'Toàn chuỗi' : (rs.scopeType === 'MARKET' ? `Thị trường ${rs.marketId}` : (rs.branchId || '--'));
                const st = rs.isActive !== false ? '<span class="badge-status badge-completed">Hiệu lực</span>' : '<span class="badge-status badge-cancelled">Tạm ngưng</span>';
                return `<tr><td>${idx + 1}</td><td>${escapeHtml(ReveAdminAPI.formatRoleName(rs.roleCode))}</td><td>${escapeHtml(scText)}</td><td style="text-align:center;">${st}</td></tr>`;
            }).join('');
            body.innerHTML = `
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:13px; margin-bottom:14px;">
                    <div><strong>Email công vụ:</strong> ${escapeHtml(u.email || '—')}</div>
                    <div><strong>Trạng thái:</strong> ${u.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khóa'}</div>
                    <div><strong>Đăng nhập cuối:</strong> ${escapeHtml(u.lastLoginAt ? _formatDateTimeVi(u.lastLoginAt) : 'Chưa đăng nhập')}</div>
                    <div><strong>Ngày tạo:</strong> ${escapeHtml(u.createdAt ? _formatDateTimeVi(u.createdAt) : '--')}</div>
                </div>
                <div style="font-weight:700; font-size:13px; margin-bottom:6px;">Danh sách vai trò và phạm vi được cấp</div>
                <table class="admin-table" style="font-size:12.5px;">
                    <thead><tr><th style="width:45px;">STT</th><th>Vai trò</th><th>Phạm vi dữ liệu</th><th style="text-align:center;">Trạng thái</th></tr></thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            `;
        }
        openModal('modalAdminAccountDetail');
    }

    async function toggleAdminAccountLock(userId) {
        try {
            const users = await ReveAdminAPI.getAdminUsers();
            const target = users.find(u => u.id === Number(userId));
            const actionLabel = target && target.status === 'ACTIVE' ? 'khóa' : 'mở khóa';
            if (target && target.username !== 'admin') {
                const ok = await uiConfirm(`Xác nhận ${actionLabel} tài khoản "${target.username}" (${target.fullName})?`, { title: 'Xác nhận thay đổi trạng thái' });
                if (!ok) return;
            }
            const res = await ReveAdminAPI.toggleAdminUserStatus(userId);
            const resolvedStatus = res?.status || (target && target.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE');
            const resolvedUsername = res?.username || target?.username || `#${userId}`;
            showToast(`Đã ${resolvedStatus === 'LOCKED' || resolvedStatus === 'DISABLED' ? 'khóa' : 'mở khóa'} tài khoản ${resolvedUsername}!`, 'success');
            await loadAccountsView();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    function _updateRbacPendingUi() {
        const count = Object.keys(fe05hState.rbacPendingChanges).length;
        const badge = document.getElementById('rbacPendingBadge');
        const saveBtn = document.getElementById('btnSaveRbacMatrix');
        const cancelBtn = document.getElementById('btnCancelRbacMatrix');
        if (badge) {
            badge.style.display = count > 0 ? 'inline-flex' : 'none';
            badge.textContent = `${count} quyền chờ lưu`;
        }
        if (saveBtn) saveBtn.disabled = count === 0;
        if (cancelBtn) cancelBtn.disabled = count === 0;
    }

    async function renderRbacMatrix() {
        const roleCode = document.getElementById('rbacRoleSelect')?.value || 'OPS_MANAGER';
        if (fe05hState.rbacLoadedRole !== roleCode) {
            fe05hState.rbacPendingChanges = {};
            fe05hState.rbacLoadedRole = roleCode;
        }
        const { roles, modules, matrix } = await ReveAdminAPI.getAdminRolesAndMatrix();
        const roleInfo = roles.find(r => r.code === roleCode);
        setElText('rbacRoleDesc', roleInfo ? `${roleInfo.description} (Phạm vi: ${roleInfo.scope === 'ALL' ? 'Toàn chuỗi' : 'Chi nhánh'})` : '');

        const rolePerms = matrix[roleCode] || {};
        const isSuper = roleCode === 'SUPER_ADMIN';
        const canEditSystem = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'edit');
        const protectedDeleteMods = ReveAdminAPI.PROTECTED_NO_DELETE_MODULES || ['ORDERS', 'FINANCE_BI', 'SYSTEM', 'CUSTOMERS', 'INVENTORY'];

        const tbody = document.getElementById('accountsRbacTbody');
        if (!tbody) return;
        tbody.innerHTML = SYSTEM_ROUTES_16.map(item => {
            const mKey = item.moduleKey;
            const savedP = rolePerms[mKey] || {};
            const mkBox = (act) => {
                const pendingKey = `${mKey}.${act}`;
                const hasPending = Object.prototype.hasOwnProperty.call(fe05hState.rbacPendingChanges, pendingKey);
                const checked = hasPending ? fe05hState.rbacPendingChanges[pendingKey] : Boolean(savedP[act]);
                const isProtectedDelete = (act === 'delete' && protectedDeleteMods.includes(mKey));
                const disabled = isSuper || !canEditSystem || isProtectedDelete;
                const title = isSuper
                    ? 'Quyền Quản trị viên toàn hệ thống được bảo vệ'
                    : (isProtectedDelete ? 'Dữ liệu lịch sử/hệ thống được bảo vệ, không cấp quyền xóa' : `${item.label} — ${act}`);
                return `<input type="checkbox" data-rbac-mod="${mKey}" data-rbac-act="${act}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} title="${escapeHtml(title)}" onchange="ReveAdminApp.onRbacPermToggle('${roleCode}','${mKey}','${act}',this.checked)" aria-label="${escapeHtml(item.label)} - ${act}">`;
            };
            return `
                <tr>
                    <td><strong>${escapeHtml(item.label)}</strong></td>
                    <td style="font-size: 12px; color: var(--color-text-muted);">${escapeHtml(item.moduleLabel)}</td>
                    <td style="text-align:center;">${mkBox('view')}</td>
                    <td style="text-align:center;">${mkBox('create')}</td>
                    <td style="text-align:center;">${mkBox('edit')}</td>
                    <td style="text-align:center;">${mkBox('delete')}</td>
                    <td style="text-align:center;">${mkBox('export')}</td>
                </tr>
            `;
        }).join('');
        _updateRbacPendingUi();
    }

    async function onRbacPermToggle(roleCode, moduleKey, actionKey, checked) {
        if (roleCode === 'SUPER_ADMIN') return;
        const pendingKey = `${moduleKey}.${actionKey}`;
        fe05hState.rbacPendingChanges[pendingKey] = Boolean(checked);
        // Đồng bộ checkbox ở các trang dùng chung cùng nhóm quyền hệ thống
        document.querySelectorAll(`#accountsRbacTbody input[data-rbac-mod="${moduleKey}"][data-rbac-act="${actionKey}"]`).forEach(cb => {
            cb.checked = Boolean(checked);
        });
        _updateRbacPendingUi();
    }

    async function saveRbacChanges() {
        const entries = Object.entries(fe05hState.rbacPendingChanges);
        if (entries.length === 0) return;
        const roleCode = document.getElementById('rbacRoleSelect')?.value || 'OPS_MANAGER';
        const ok = await uiConfirm(`Xác nhận lưu ${entries.length} thay đổi phân quyền cho vai trò ${ReveAdminAPI.formatRoleName(roleCode)}?`, { title: 'Xác nhận lưu phân quyền' });
        if (!ok) return;
        try {
            const changes = entries.map(([k, allowed]) => {
                const [moduleKey, actionKey] = k.split('.');
                return { moduleKey, actionKey, allowed };
            });
            await ReveAdminAPI.updateRolePermissionsBatch(roleCode, changes);
            fe05hState.rbacPendingChanges = {};
            showToast(`Đã lưu ${changes.length} thay đổi phân quyền cho ${ReveAdminAPI.formatRoleName(roleCode)}.`, 'success');
            await renderRbacMatrix();
        } catch (err) {
            showToast('Lỗi lưu phân quyền: ' + err.message, 'error');
        }
    }

    async function cancelRbacChanges() {
        fe05hState.rbacPendingChanges = {};
        await renderRbacMatrix();
        showToast('Đã hủy các thay đổi phân quyền chưa lưu.', 'info');
    }

    async function exportRbacExcel() {
        try {
            showToast('Đang xuất danh sách tài khoản và ma trận phân quyền...', 'info');
            const filters = {
                search: document.getElementById('accSearchInput')?.value || '',
                role: document.getElementById('accRoleFilter')?.value || 'ALL',
                scopeBranch: document.getElementById('accBranchFilter')?.value || 'ALL',
                status: document.getElementById('accStatusFilter')?.value || 'ALL'
            };
            const res = await ReveAdminAPI.exportRbacExcel(filters);
            showToast(`Đã xuất file ${res.fileName}`, 'success');
        } catch (err) {
            showToast('Lỗi xuất Excel: ' + err.message, 'error');
        }
    }

    // ---- VIEW: NHẬT KÝ HOẠT ĐỘNG TẬP TRUNG (FE-05H.1) ----
    function _getAuditFiltersFromDom() {
        return {
            search: document.getElementById('auditSearchInput')?.value || '',
            targetType: document.getElementById('auditTypeFilter')?.value || 'ALL',
            result: document.getElementById('auditResultFilter')?.value || 'ALL',
            actor: document.getElementById('auditActorFilter')?.value || 'ALL',
            dateFrom: document.getElementById('auditDateFrom')?.value || '',
            dateTo: document.getElementById('auditDateTo')?.value || ''
        };
    }

    async function loadActivityLogsView() {
        try {
            const filters = _getAuditFiltersFromDom();
            const res = await ReveAdminAPI.getAuditLogsFiltered({
                ...filters,
                page: fe05hState.auditPage,
                pageSize: fe05hState.auditPageSize
            });
            fe05hState.auditCachedRows = res.data || [];

            // Đổ danh sách người thực hiện vào bộ lọc
            const actorEl = document.getElementById('auditActorFilter');
            if (actorEl && Array.isArray(res.actors)) {
                const prevVal = actorEl.value || 'ALL';
                actorEl.innerHTML = '<option value="ALL">Tất cả người thực hiện</option>' +
                    res.actors.map(a => `<option value="${escapeHtml(a.username)}">${escapeHtml(a.fullName)} (${escapeHtml(a.username)})</option>`).join('');
                actorEl.value = res.actors.some(a => a.username === prevVal) ? prevVal : 'ALL';
            }

            setElText('kpiAuditTotal', formatNumberVi(res.kpis.totalAll));
            setElText('kpiAuditSuccess', formatNumberVi(res.kpis.successCount));
            setElText('kpiAuditBlocked', formatNumberVi(res.kpis.blockedCount));
            setElText('kpiAuditSecurity', formatNumberVi(res.kpis.securityFinanceCount));
            if (res.kpis.otherCount > 0) {
                setElText('kpiAuditTotalSub', `Gồm ${res.kpis.successCount} thành công, ${res.kpis.blockedCount} bị chặn/lỗi, ${res.kpis.otherCount} mở phiếu in/khác`);
            } else {
                setElText('kpiAuditTotalSub', 'Bao gồm mọi trạng thái kết quả');
            }

            const canExport = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'export') || ReveAdminAccess.can(state.accessCtx, 'SYSTEM', 'view');
            const expBtn = document.getElementById('btnExportAuditExcel');
            if (expBtn) expBtn.style.display = canExport ? '' : 'none';

            const tbody = document.getElementById('centralAuditLogsTbody');
            if (tbody) {
                if (res.data.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--color-text-muted);">Không có bản ghi nhật ký phù hợp bộ lọc.</td></tr>';
                } else {
                    tbody.innerHTML = res.data.map(renderAuditLogRowHtml).join('');
                }
            }

            const startIdx = (res.page - 1) * res.pageSize;
            const infoText = res.total === 0
                ? 'Hiển thị 0 / 0 sự kiện'
                : `Hiển thị ${startIdx + 1}–${startIdx + res.data.length} trên tổng ${formatNumberVi(res.total)} sự kiện (Trang ${res.page}/${res.totalPages})`;
            setElText('auditPaginationInfo', infoText);

            const btns = document.getElementById('auditPaginationButtons');
            if (btns) {
                let bHtml = '';
                if (res.page > 1) bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAuditPage(${res.page - 1})">&laquo; Trước</button>`;
                if (res.page < res.totalPages) bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAuditPage(${res.page + 1})">Sau &raquo;</button>`;
                btns.innerHTML = bHtml;
            }
        } catch (err) {
            console.error('[FE-05H.1] loadActivityLogsView error:', err);
        }
    }

    function openAuditDetailModal(logId) {
        const log = (fe05hState.auditCachedRows || []).find(l => String(l.id) === String(logId));
        if (!log) return showToast('Không tìm thấy chi tiết bản ghi nhật ký.', 'error');
        setElText('auditDetailTitle', `Sự kiện: ${log.id || '--'}`);
        setElText('auditDetailTime', _formatDateTimeVi(log.timestamp) || log.timestampVN || '--');
        const body = document.getElementById('auditDetailBody');
        if (body) {
            const scopeSnap = log.scopeSnapshot
                ? (log.scopeSnapshot.scopeType === 'BRANCH' ? log.scopeSnapshot.branchCode : (log.scopeSnapshot.scopeType === 'MARKET' ? `Thị trường ${log.scopeSnapshot.marketCode}` : 'Toàn chuỗi'))
                : 'Không ghi nhận';
            const beforeStr = log.beforeValue ? JSON.stringify(log.beforeValue, null, 2) : null;
            const afterStr = log.afterValue ? JSON.stringify(log.afterValue, null, 2) : null;
            body.innerHTML = `
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:13px; margin-bottom:12px;">
                    <div><strong>Người thực hiện:</strong> ${escapeHtml(log.fullName || log.username || 'Hệ thống')}</div>
                    <div><strong>Vai trò tại thời điểm thao tác:</strong> ${escapeHtml(ReveAdminAPI.formatRoleName(log.role || log.roleName))}</div>
                    <div><strong>Phạm vi tại thời điểm thao tác:</strong> ${escapeHtml(scopeSnap)}</div>
                    <div><strong>Phân hệ:</strong> ${escapeHtml(log.targetType || 'SYSTEM')}</div>
                    <div><strong>Đối tượng:</strong> ${escapeHtml(log.targetName || (log.targetId ? '#' + log.targetId : 'Chưa xác định'))}</div>
                    <div><strong>Kết quả:</strong> ${escapeHtml(log.result || '--')}</div>
                </div>
                <div style="margin-bottom:10px; font-size:13px;">
                    <strong>Hành động:</strong> ${escapeHtml(_translateAuditDescription(log) || 'Chưa có thông tin')}
                </div>
                ${log.reason ? `<div style="margin-bottom:10px; padding:8px 10px; background:#FFEBEE; border-radius:6px; font-size:12.5px; color:#B71C1C;"><strong>Lý do chặn / lỗi:</strong> ${escapeHtml(log.reason)}</div>` : ''}
                ${beforeStr ? `<div style="margin-bottom:8px;"><strong style="font-size:12.5px;">Giá trị trước thay đổi:</strong><pre style="margin:4px 0 0; padding:8px; background:#F8F9FA; border-radius:6px; font-size:11.5px; overflow-x:auto;">${escapeHtml(beforeStr)}</pre></div>` : ''}
                ${afterStr ? `<div><strong style="font-size:12.5px;">Giá trị sau thay đổi:</strong><pre style="margin:4px 0 0; padding:8px; background:#F1F8E9; border-radius:6px; font-size:11.5px; overflow-x:auto;">${escapeHtml(afterStr)}</pre></div>` : ''}
            `;
        }
        openModal('modalActivityLogDetail');
    }

    function onAuditFilterChange() {
        fe05hState.auditPage = 1;
        loadActivityLogsView();
    }

    function onAuditPageSizeChange(val) {
        fe05hState.auditPageSize = Number(val) === 20 ? 20 : 10;
        fe05hState.auditPage = 1;
        loadActivityLogsView();
    }

    function resetAuditFilters() {
        setInputValue('auditSearchInput', '');
        if (document.getElementById('auditTypeFilter')) document.getElementById('auditTypeFilter').value = 'ALL';
        if (document.getElementById('auditResultFilter')) document.getElementById('auditResultFilter').value = 'ALL';
        if (document.getElementById('auditActorFilter')) document.getElementById('auditActorFilter').value = 'ALL';
        setInputValue('auditDateFrom', '');
        setInputValue('auditDateTo', '');
        onAuditFilterChange();
    }

    function setAuditPage(p) {
        fe05hState.auditPage = Math.max(1, Number(p) || 1);
        loadActivityLogsView();
    }

    async function exportAuditLogsExcel() {
        try {
            const filters = _getAuditFiltersFromDom();
            const res = await ReveAdminAPI.exportAuditLogsExcel(filters);
            showToast(`Đã xuất nhật ký ${res.fileName} (${formatNumberVi(res.rowCount)} dòng)`, 'success');
        } catch (err) {
            showToast('Lỗi xuất nhật ký: ' + err.message, 'error');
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
            // Đặt vị trí cuộn về đầu form khi mở modal (FE-05B.1)
            const body = modal.querySelector('.modal-body');
            if (body) body.scrollTop = 0;
        }
    }

    function closeModal(modalId) {
        if (modalId === 'modalProductForm' && productDescriptionEditor && productDescriptionEditor.isFullscreen) {
            productDescriptionEditor.toggleFullscreen(false);
        }
        if (modalId === 'modalComboForm' && comboDescriptionEditor && comboDescriptionEditor.isFullscreen) {
            comboDescriptionEditor.toggleFullscreen(false);
        }
        if (modalId === 'modalCategoryForm' && categoryDescriptionEditor && categoryDescriptionEditor.isFullscreen) {
            categoryDescriptionEditor.toggleFullscreen(false);
        }
        if (modalId === 'modalPromoForm' && window._revePromoDescEditor && window._revePromoDescEditor.isFullscreen) {
            window._revePromoDescEditor.toggleFullscreen(false);
        }
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            if (!document.querySelector('.modal-backdrop.active')) {
                document.body.style.overflow = '';
            }
        }
    }

    let _adminDialogCancelHandler = null;

    function openAdminDialog({
        mode = 'confirm',
        title = 'Xác nhận thao tác',
        message = '',
        confirmText = 'Xác nhận',
        cancelText = 'Hủy',
        placeholder = '',
        defaultValue = '',
        minLength = 0,
        minLengthMessage = ''
    }) {
        const modal = document.getElementById('modalAdminDialog');
        const titleEl = document.getElementById('adminDialogTitle');
        const msgEl = document.getElementById('adminDialogMessage');
        const inputWrap = document.getElementById('adminDialogInputWrap');
        const inputEl = document.getElementById('adminDialogInput');
        const errorEl = document.getElementById('adminDialogInputError');
        const btnOk = document.getElementById('btnAdminDialogOk');
        const btnCancel = document.getElementById('btnAdminDialogCancel');
        const btnClose = document.getElementById('btnAdminDialogClose');

        if (!modal || !btnOk || !btnCancel) {
            return Promise.resolve(mode === 'prompt' ? null : mode === 'alert' ? undefined : false);
        }

        if (typeof _adminDialogCancelHandler === 'function') {
            _adminDialogCancelHandler();
        }

        return new Promise(resolve => {
            let settled = false;
            const cleanup = () => {
                document.removeEventListener('keydown', onKeyDown, true);
                _adminDialogCancelHandler = null;
                closeModal('modalAdminDialog');
            };
            const finish = value => {
                if (settled) return;
                settled = true;
                cleanup();
                resolve(value);
            };
            const onCancel = () => {
                finish(mode === 'prompt' ? null : mode === 'alert' ? undefined : false);
            };
            const onConfirm = () => {
                if (mode === 'prompt' && inputEl) {
                    const val = inputEl.value;
                    if (minLength > 0 && val.trim().length < minLength) {
                        if (errorEl) {
                            errorEl.textContent = minLengthMessage || `Vui lòng nhập tối thiểu ${minLength} ký tự.`;
                            errorEl.style.display = 'block';
                        }
                        inputEl.focus();
                        return;
                    }
                    finish(val);
                    return;
                }
                finish(mode === 'alert' ? undefined : true);
            };
            const onKeyDown = e => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    onCancel();
                } else if (e.key === 'Enter' && mode !== 'prompt') {
                    e.preventDefault();
                    e.stopPropagation();
                    onConfirm();
                }
            };

            _adminDialogCancelHandler = onCancel;
            if (titleEl) titleEl.textContent = title;
            if (msgEl) msgEl.textContent = message || '';

            if (inputWrap && inputEl) {
                if (mode === 'prompt') {
                    inputWrap.style.display = 'block';
                    inputEl.placeholder = placeholder || '';
                    inputEl.value = defaultValue || '';
                    if (errorEl) {
                        errorEl.textContent = '';
                        errorEl.style.display = 'none';
                    }
                    inputEl.oninput = () => {
                        if (errorEl) errorEl.style.display = 'none';
                    };
                } else {
                    inputWrap.style.display = 'none';
                }
            }

            if (mode === 'alert') {
                btnCancel.style.display = 'none';
                btnOk.textContent = confirmText || 'Đóng';
            } else {
                btnCancel.style.display = 'inline-flex';
                btnCancel.textContent = cancelText || 'Hủy';
                btnOk.textContent = confirmText || 'Xác nhận';
            }

            btnOk.onclick = onConfirm;
            btnCancel.onclick = onCancel;
            if (btnClose) btnClose.onclick = onCancel;

            document.addEventListener('keydown', onKeyDown, true);
            openModal('modalAdminDialog');
            setTimeout(() => {
                if (mode === 'prompt' && inputEl) {
                    inputEl.focus();
                } else {
                    btnOk.focus();
                }
            }, 30);
        });
    }

    function uiConfirm(message, options = {}) {
        return openAdminDialog(Object.assign({ mode: 'confirm', message }, options));
    }

    function uiAlert(message, options = {}) {
        return openAdminDialog(Object.assign({ mode: 'alert', title: 'Thông báo', confirmText: 'Đóng', message }, options));
    }

    function uiPrompt(message, options = {}) {
        return openAdminDialog(Object.assign({ mode: 'prompt', title: 'Nhập thông tin', message }, options));
    }

    window.ReveAdminDialog = {
        confirm: uiConfirm,
        alert: uiAlert,
        prompt: uiPrompt
    };

    // Đóng modal khi click ra ngoài vùng nền
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', function (e) {
            if (e.target === this) {
                if (this.id === 'modalConfirmDelete') {
                    cancelDeleteModal();
                    return;
                }
                if (this.id === 'modalAdminDialog') {
                    if (typeof _adminDialogCancelHandler === 'function') _adminDialogCancelHandler();
                    return;
                }
                this.classList.remove('active');
                if (!document.querySelector('.modal-backdrop.active')) {
                    document.body.style.overflow = '';
                }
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

    // Định dạng phần trăm theo chuẩn vi-VN (dấu phẩy thập phân, vd: 58,0%) (FE-05B.2)
    function formatPercentageVi(val) {
        if (val === null || val === undefined || val === '' || isNaN(val)) return '--';
        const num = Number(val);
        return num.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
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
    const setElVal = setInputValue;

    function debounce(func, wait) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }

    // Xuất ReveAdminApp ra global window

    /* ==========================================================================
       MODULE: QUẢN LÝ COMBO RÊVE (COMBOS MANAGEMENT - FE-05C)
       Phân loại theo 9 nhóm nhu cầu thực tế, định giá thương mại & biên LN gộp
       ========================================================================== */

    let currentComboItems = [];

    function switchComboModalTab(tabId) {
        const tabMap = {
            'info': { btn: 'tabBtnComboInfo', pane: 'comboTabPaneInfo' },
            'items': { btn: 'tabBtnComboItems', pane: 'comboTabPaneItems' },
            'pricing': { btn: 'tabBtnComboPricing', pane: 'comboTabPanePricing' }
        };
        Object.keys(tabMap).forEach(key => {
            const btnEl = document.getElementById(tabMap[key].btn);
            const paneEl = document.getElementById(tabMap[key].pane);
            const isTarget = (key === tabId);
            if (btnEl) btnEl.classList.toggle('active', isTarget);
            if (paneEl) {
                paneEl.classList.toggle('active', isTarget);
                paneEl.style.display = isTarget ? 'block' : 'none';
            }
        });
    }

    function toggleRegionalPreview() {
        const container = document.getElementById('comboRegionalPreviewContainer');
        const icon = document.getElementById('iconRegionalPreviewChevron');
        const textEl = document.getElementById('btnToggleRegionalText');
        if (!container) return;
        const isHidden = (container.style.display === 'none' || !container.style.display);
        container.style.display = isHidden ? 'block' : 'none';
        if (icon) {
            icon.classList.toggle('fa-chevron-down', !isHidden);
            icon.classList.toggle('fa-chevron-up', isHidden);
        }
        if (textEl) {
            textEl.textContent = isHidden ? 'Thu gọn xem trước 3 thị trường' : 'Mở rộng xem trước 3 thị trường';
        }
    }

    async function loadCombosView() {
        const searchInput = document.getElementById('comboSearchInput');
        const groupFilter = document.getElementById('comboGroupFilter');
        const statusFilter = document.getElementById('comboStatusFilter');
        const sortFilter = document.getElementById('comboSortFilter');

        const search = searchInput ? searchInput.value.trim() : '';
        const group = groupFilter ? groupFilter.value : 'all';
        const status = statusFilter ? statusFilter.value : 'all';
        const sort = sortFilter ? sortFilter.value : 'default';

        try {
            const res = await ReveAdminAPI.getCombos({
                search,
                group,
                status,
                sort,
                page: state.combosCurrentPage || 1,
                limit: state.combosPageSize || 10
            });

            state.lastFilteredCombos = res.allFiltered || [];

            // Cập nhật 4 thẻ KPI chỉ số tổng quan
            setElText('combosStatTotal', res.stats?.totalCount || 0);
            setElText('combosStatActive', res.stats?.activeCount || 0);
            setElText('combosStatInactive', res.stats?.inactiveCount || 0);
            setElText('combosStatFeatured', res.stats?.featuredCount || 0);
            setElText('combosCountSummary', res.total || 0);

            renderCombosTable(res.combos || []);
            renderCombosPagination(res);
        } catch (e) {
            console.error('[loadCombosView] Lỗi tải danh sách combo:', e);
            showToast('Lỗi tải danh mục combo: ' + e.message, 'error');
        }
    }

    function renderCombosPagination(res) {
        const infoEl = document.getElementById('combosPaginationInfo');
        const controlsEl = document.getElementById('combosPaginationControls');
        const topInfoEl = document.getElementById('combosTableTopPagination');

        const total = res.total || 0;
        const page = res.page || 1;
        const limit = res.limit || 10;
        const totalPages = res.totalPages || 1;

        const start = total === 0 ? 0 : (page - 1) * limit + 1;
        const end = Math.min(page * limit, total);
        const infoText = `Hiển thị ${start} - ${end} trên tổng ${total} combo`;

        if (infoEl) infoEl.textContent = infoText;
        if (topInfoEl) topInfoEl.textContent = infoText;

        if (!controlsEl) return;
        if (totalPages <= 1) {
            controlsEl.innerHTML = '';
            return;
        }

        let html = '';
        html += `<button type="button" class="btn-sm btn-secondary ${page <= 1 ? 'disabled' : ''}" onclick="ReveAdminApp.changeCombosPage(${page - 1})" ${page <= 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>`;

        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || (p >= page - 1 && p <= page + 1)) {
                html += `<button type="button" class="btn-sm ${p === page ? 'btn-primary' : 'btn-secondary'}" onclick="ReveAdminApp.changeCombosPage(${p})">${p}</button>`;
            } else if (p === page - 2 || p === page + 2) {
                html += `<span style="padding: 4px 6px; color: var(--color-text-muted);">...</span>`;
            }
        }

        html += `<button type="button" class="btn-sm btn-secondary ${page >= totalPages ? 'disabled' : ''}" onclick="ReveAdminApp.changeCombosPage(${page + 1})" ${page >= totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;
        controlsEl.innerHTML = html;
    }

    function changeCombosPage(page) {
        state.combosCurrentPage = Math.max(1, page);
        loadCombosView();
    }

    function changeCombosPageSize(size) {
        state.combosPageSize = Number(size) || 10;
        state.combosCurrentPage = 1;
        loadCombosView();
    }

    function resetComboFilters() {
        const searchInput = document.getElementById('comboSearchInput');
        const groupFilter = document.getElementById('comboGroupFilter');
        const statusFilter = document.getElementById('comboStatusFilter');
        const sortFilter = document.getElementById('comboSortFilter');

        if (searchInput) searchInput.value = '';
        if (groupFilter) groupFilter.value = 'all';
        if (statusFilter) statusFilter.value = 'all';
        if (sortFilter) sortFilter.value = 'default';

        state.combosCurrentPage = 1;
        loadCombosView();
        showToast('Đã đặt lại bộ lọc combo.', 'info');
    }

    function renderCombosTable(combos) {
        const tbody = document.getElementById('combosTableBody');
        if (!tbody) return;

        if (!combos || combos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center" style="padding: 36px 20px; color: var(--color-text-muted);">
                        <i class="fa-solid fa-layer-group" style="font-size: 36px; margin-bottom: 12px; display: block; opacity: 0.35;"></i>
                        <p style="margin: 0; font-size: 14px;">Không tìm thấy gói Combo nào phù hợp với bộ lọc hiện tại.</p>
                    </td>
                </tr>
            `;
            return;
        }

        const groupNames = {
            'bua-sang': 'Bữa sáng',
            'tra-chieu': 'Trà chiều',
            'doi-ban': 'Đôi bạn',
            'gia-dinh': 'Gia đình',
            'nang-dong': 'Năng động',
            'tiet-kiem': 'Tiết kiệm',
            'khong-them-duong': 'Không thêm đường',
            'eat-clean': 'Eat Clean',
            'matcha-lovers': 'Matcha Lovers'
        };

        tbody.innerHTML = combos.map(combo => {
            // FE-05C.2: Filter out featured and all from need groups
            const allGroups = (combo.groups || []).filter(g => g !== 'featured' && g !== 'all');
            let groupsHtml = '';
            if (allGroups.length === 0) {
                groupsHtml = '<span style="color: var(--color-text-muted); font-size: 11.5px;">—</span>';
            } else {
                const visible = allGroups.slice(0, 2);
                const remaining = allGroups.slice(2);
                groupsHtml = visible.map(g => {
                    const name = groupNames[g] || g;
                    return `<span class="badge" style="background: #FAF0E6; color: #701C20; font-size: 10.5px; margin: 1px 2px; padding: 2px 5px; border-radius: 3px; display: inline-block; white-space: nowrap;">${escapeHtml(name)}</span>`;
                }).join('');
                if (remaining.length > 0) {
                    const allNamesStr = allGroups.map(g => groupNames[g] || g).join(', ');
                    groupsHtml += ` <span class="badge" style="background: #EAE6E1; color: #555; font-size: 10px; padding: 2px 5px; border-radius: 3px; cursor: pointer; font-weight: 600; white-space: nowrap;" title="Tất cả nhóm: ${escapeHtml(allNamesStr)}" onclick="window.ReveAdminDialog && window.ReveAdminDialog.alert('Nhóm nhu cầu của ${escapeHtml(combo.name)}:\\n• ${escapeHtml(allNamesStr).replace(/'/g, "\\'")}', { title: 'Nhóm nhu cầu' })">+${remaining.length}</span>`;
                }
            }

            // FE-05C.2: Món thành phần gọn gàng, bỏ giá lẻ từng món
            const itemsHtml = (combo.items || []).map(item => {
                const isCustomSize = item.size && item.size.toLowerCase() !== 'standard' && item.size.toLowerCase() !== 'mặc định';
                const sizeStr = isCustomSize ? `<span style="color: #666; font-size: 10.5px;">(${item.size})</span>` : '';
                const qtyStr = item.quantity > 1 ? `<span style="font-weight: 700; color: #701C20; font-size: 11px;">x${item.quantity}</span>` : '';
                return `<div style="font-size: 11.5px; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px;" title="${escapeHtml(item.productName || item.name)}">• ${escapeHtml(item.productName || item.name)} ${sizeStr} ${qtyStr}</div>`;
            }).join('');

            // FE-05C.2: Hiệu quả kinh doanh rút gọn nhãn (Vốn, Lãi, Biên LN)
            let businessHtml = '';
            if (combo.hasCogsData && combo.costTotal) {
                const marginVal = combo.grossMarginPct !== null ? formatPercentageVi(combo.grossMarginPct) : 'N/A';
                const marginStyle = (combo.grossMarginPct !== null && combo.grossMarginPct < 35) ? 'background:#FFF8E1; color:#B76E00;' : 'background:#E8F5E9; color:#2E7D32;';
                businessHtml = `
                    <div style="font-size: 11px; line-height: 1.35;">
                        <div style="white-space: nowrap;">Vốn: <strong style="color: #444;">${formatCurrency(combo.costTotal)}</strong></div>
                        <div style="white-space: nowrap;">Lãi: <strong style="color: #701C20;">${formatCurrency(combo.grossProfit || 0)}</strong></div>
                        <div style="margin-top: 2px;"><span class="badge" style="${marginStyle} font-size: 10px; padding: 1px 5px; border-radius: 3px; display: inline-block; white-space: nowrap;">Biên LN: ${marginVal}</span></div>
                    </div>
                `;
            } else {
                businessHtml = `
                    <div style="font-size: 11px; color: #D97706; line-height: 1.35; white-space: nowrap;"><i class="fa-solid fa-circle-info"></i> Thiếu giá vốn</div>
                    <div style="font-size: 10.5px; color: var(--color-text-muted); line-height: 1.35; white-space: nowrap;">DTTT: ${formatCurrency(combo.preTaxRevenue || 0)}</div>
                `;
            }

            const statusChecked = combo.isActive !== false ? 'checked' : '';
            const statusLabel = combo.isActive !== false
                ? '<span class="badge" style="background:#E8F5E9; color:#2E7D32; font-size:10.5px; padding:2px 6px; border-radius:3px; display:inline-block; white-space: nowrap; font-weight: 600;">Đang bán</span>'
                : '<span class="badge" style="background:#FFEBEE; color:#C62828; font-size:10.5px; padding:2px 6px; border-radius:3px; display:inline-block; white-space: nowrap; font-weight: 600;">Ngừng bán</span>';

            const featuredHtml = combo.isFeatured
                ? `<span style="color: #D97706; font-size: 11px; margin-left: 4px;" title="Combo nổi bật"><i class="fa-solid fa-star"></i></span>`
                : '';

            const safeComboName = (combo.name || '').replace(/'/g, "\\'");

            // FE-05C.2: Cột Combo tinh gọn: chỉ giữ ảnh, tên Combo, mã Combo và icon sao nếu nổi bật
            return `
                <tr>
                    <td class="col-combo-sticky">
                        <div style="display: flex; gap: 10px; align-items: center;">
                            <img src="${combo.image || '/assets/images/products/ca-phe/caphe-reve.png'}" alt="${escapeHtml(combo.name)}" style="width: 44px; height: 44px; object-fit: cover; border-radius: 6px; border: 1px solid var(--color-border); flex-shrink: 0;" onerror="this.src='/assets/images/products/ca-phe/caphe-reve.png'">
                            <div style="min-width: 0;">
                                <div style="display: flex; align-items: center; gap: 4px;">
                                    <strong style="font-size: 13px; color: var(--color-text); line-height: 1.3;">${escapeHtml(combo.name)}</strong>
                                    ${featuredHtml}
                                </div>
                                <div style="font-size: 11px; color: var(--color-text-muted); font-family: monospace; margin-top: 2px;">${escapeHtml(combo.code || combo.id)}</div>
                            </div>
                        </div>
                    </td>
                    <td style="max-width: 140px;">${groupsHtml}</td>
                    <td style="min-width: 180px;">${itemsHtml}</td>
                    <td>
                        <div style="font-weight: 700; font-size: 13.5px; color: #701C20; line-height: 1.25;">${formatCurrency(combo.comboPrice)}</div>
                        <div style="font-size: 11px; color: #888; text-decoration: line-through; line-height: 1.25;">Lẻ: ${formatCurrency(combo.regularTotal)}</div>
                        <div style="font-size: 10.5px; color: #2E7D32; font-weight: 600; line-height: 1.25; white-space: nowrap;">Tiết kiệm ${formatCurrency(combo.savedAmount)} (${combo.savedPercent}%)</div>
                    </td>
                    <td>${businessHtml}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <label class="switch-toggle" style="position: relative; display: inline-block; width: 32px; height: 18px; margin: 0; vertical-align: middle;">
                                <input type="checkbox" ${statusChecked} onchange="ReveAdminApp.toggleComboStatus('${combo.id}')" style="opacity: 0; width: 0; height: 0;">
                                <span class="slider round" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: ${combo.isActive !== false ? '#2E7D32' : '#ccc'}; border-radius: 18px; transition: .3s;"></span>
                            </label>
                            ${statusLabel}
                        </div>
                    </td>
                    <td class="col-actions-sticky text-right" style="white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa combo" onclick="ReveAdminApp.openEditComboModal('${combo.id}')" style="margin-right: 2px;">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon text-danger" title="Xóa combo" onclick="ReveAdminApp.promptDeleteCombo('${combo.id}', '${safeComboName}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function openAddComboModal() {
        initSharedImagePickers();
        initComboDescriptionEditor();

        switchComboModalTab('info');
        setElText('comboModalFormTitle', 'Thêm Combo Mới');
        const sub = document.getElementById('comboModalSubtitle');
        if (sub) {
            sub.textContent = 'Thiết lập gói combo thương mại kết hợp món ăn và thức uống';
            sub.style.display = 'block';
        }

        // Collapse regional pricing preview
        const regContainer = document.getElementById('comboRegionalPreviewContainer');
        if (regContainer) regContainer.style.display = 'none';
        const regIcon = document.getElementById('iconRegionalPreviewChevron');
        if (regIcon) regIcon.className = 'fa-solid fa-chevron-down';
        const regText = document.getElementById('btnToggleRegionalText');
        if (regText) regText.textContent = 'Mở rộng xem trước 3 thị trường';

        setInputValue('comboFormId', '');
        setInputValue('comboFormCode', 'combo-' + Date.now().toString().slice(-6));
        setInputValue('comboFormNameVi', '');
        setInputValue('comboFormNameEn', '');
        setInputValue('comboFormBadge', '');
        setInputValue('comboFormDescVi', '');
        setInputValue('comboFormSubImage', '');
        setInputValue('comboFormSalePrice', '');

        document.getElementById('comboFormIsFeatured').checked = false;
        document.getElementById('comboFormIsActive').checked = false; // Default inactive as requested

        // Reset image controllers cleanly (no default coffee image)
        comboImageController?.setInitial('');
        comboSubImageController?.setInitial('');

        // Reset rich text editor
        if (comboDescriptionEditor) {
            if (typeof comboDescriptionEditor.setHtml === 'function') comboDescriptionEditor.setHtml('');
            else if (typeof comboDescriptionEditor.setHTML === 'function') comboDescriptionEditor.setHTML('');
        }

        // Uncheck all 9 group checkboxes
        document.querySelectorAll('input[name="comboGroupCheck"]').forEach(cb => cb.checked = false);

        // Reset items builder: 2 clean unselected rows
        currentComboItems = [
            { productId: null, size: '', quantity: 1 },
            { productId: null, size: '', quantity: 1 }
        ];

        renderComboItemsBuilder();
        calcComboSavings();
        openModal('modalComboForm');
    }

    async function openEditComboModal(comboId) {
        initSharedImagePickers();
        initComboDescriptionEditor();

        try {
            const combo = await ReveAdminAPI.getComboById(comboId);
            if (!combo) throw new Error('Không tìm thấy thông tin gói combo.');

            switchComboModalTab('info');
            setElText('comboModalFormTitle', 'Chỉnh sửa Combo');
            const sub = document.getElementById('comboModalSubtitle');
            if (sub) {
                sub.textContent = combo.name || '';
                sub.style.display = 'block';
            }

            // Collapse regional pricing preview
            const regContainer = document.getElementById('comboRegionalPreviewContainer');
            if (regContainer) regContainer.style.display = 'none';
            const regIcon = document.getElementById('iconRegionalPreviewChevron');
            if (regIcon) regIcon.className = 'fa-solid fa-chevron-down';
            const regText = document.getElementById('btnToggleRegionalText');
            if (regText) regText.textContent = 'Mở rộng xem trước 3 thị trường';

            setInputValue('comboFormId', combo.id);
            setInputValue('comboFormCode', combo.code || combo.id);
            setInputValue('comboFormNameVi', combo.name || '');
            setInputValue('comboFormNameEn', combo.nameEn || '');
            setInputValue('comboFormBadge', combo.badge || '');
            setInputValue('comboFormDescVi', combo.desc || '');
            setInputValue('comboFormSubImage', combo.subImage || '');
            setInputValue('comboFormSalePrice', combo.comboPrice || '');

            document.getElementById('comboFormIsFeatured').checked = Boolean(combo.isFeatured);
            document.getElementById('comboFormIsActive').checked = combo.isActive !== false;

            comboImageController?.setInitial(combo.image || '');
            comboSubImageController?.setInitial(combo.subImage || '');

            if (comboDescriptionEditor) {
                if (typeof comboDescriptionEditor.setHtml === 'function') comboDescriptionEditor.setHtml(combo.desc || '');
                else if (typeof comboDescriptionEditor.setHTML === 'function') comboDescriptionEditor.setHTML(combo.desc || '');
            }

            // Check group checkboxes
            const groups = combo.groups || [];
            document.querySelectorAll('input[name="comboGroupCheck"]').forEach(cb => {
                cb.checked = groups.includes(cb.value);
            });

            // Populate items builder
            currentComboItems = (combo.items || []).map(i => ({
                productId: i.productId ? Number(i.productId) : (i.id ? Number(i.id) : null),
                size: i.size || 'M',
                quantity: Number(i.quantity) || 1
            }));

            if (currentComboItems.length === 0) {
                currentComboItems = [
                    { productId: null, size: '', quantity: 1 },
                    { productId: null, size: '', quantity: 1 }
                ];
            }

            renderComboItemsBuilder();
            calcComboSavings();
            openModal('modalComboForm');
        } catch (e) {
            showToast('Lỗi xem combo: ' + e.message, 'error');
        }
    }

    function renderComboItemsBuilder() {
        const container = document.getElementById('comboItemsBuilderContainer');
        if (!container) return;

        let prods = [];
        try {
            prods = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
        } catch (e) { prods = []; }
        if (!Array.isArray(prods) || prods.length === 0) {
            prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        }

        // Update badge count of selected items
        const badgeEl = document.getElementById('badgeComboItemsCount');
        const selectedCount = currentComboItems.filter(it => it.productId).length;
        if (badgeEl) badgeEl.textContent = `${selectedCount}/${currentComboItems.length}`;

        // Kiểm tra duplicate (chỉ với các món đã chọn)
        const seen = new Set();
        let hasDuplicate = false;
        currentComboItems.forEach(it => {
            if (it.productId) {
                const key = `${it.productId}_${it.size}`;
                if (seen.has(key)) hasDuplicate = true;
                seen.add(key);
            }
        });

        const dupNotice = document.getElementById('comboBuilderDuplicateNotice');
        if (dupNotice) dupNotice.style.display = hasDuplicate ? 'block' : 'none';

        container.innerHTML = currentComboItems.map((item, idx) => {
            const selectedProd = item.productId ? prods.find(p => Number(p.id) === Number(item.productId)) : null;
            const isDrink = selectedProd ? (selectedProd.isDrink !== false && selectedProd.category !== 'banh-ngot' && selectedProd.category !== 'phu-kien-reve' && selectedProd.category !== 'ca-phe-dong-goi' && selectedProd.category !== 'bot-matcha') : false;

            const productOptions = [
                `<option value="" ${!item.productId ? 'selected' : ''} disabled>-- Chọn món từ danh mục --</option>`,
                ...prods.map(p => {
                    const selected = (item.productId && Number(p.id) === Number(item.productId)) ? 'selected' : '';
                    return `<option value="${p.id}" ${selected}>${escapeHtml(p.name)} (${formatCurrency(p.basePrice || p.price || 0)})</option>`;
                })
            ].join('');

            // Tùy chọn size / quy cách
            let sizeOptions = '';
            let sizeDisabled = '';
            if (!selectedProd) {
                sizeOptions = `<option value="" selected disabled>-- Quy cách --</option>`;
                sizeDisabled = 'disabled';
            } else if (isDrink) {
                const szList = (selectedProd.sizes && selectedProd.sizes.length > 0)
                    ? selectedProd.sizes.map(s => s.id)
                    : ['S', 'M', 'L'];
                sizeOptions = szList.map(sz => {
                    const sel = item.size === sz ? 'selected' : '';
                    return `<option value="${sz}" ${sel}>Size ${sz}</option>`;
                }).join('');
            } else {
                sizeOptions = `<option value="standard" selected>Mặc định</option>`;
            }

            // Giá lẻ & Giá vốn ước tính của dòng này
            let lineTotalStr = '—';
            let lineCostStr = '—';
            if (selectedProd) {
                let itemPrice = Number(selectedProd.basePrice || selectedProd.price || 0);
                let itemCost = (selectedProd.costPrice !== undefined && selectedProd.costPrice !== null)
                    ? Number(selectedProd.costPrice)
                    : Math.round(itemPrice * 0.42);

                if (selectedProd.sizes && selectedProd.sizes.length > 0 && item.size) {
                    const sObj = selectedProd.sizes.find(s => s.id === item.size || s.name === item.size);
                    if (sObj) {
                        itemPrice = Number(sObj.price) || itemPrice;
                        if (sObj.costPrice !== undefined && sObj.costPrice !== null) {
                            itemCost = Number(sObj.costPrice);
                        }
                    }
                }
                const lineTotal = itemPrice * (item.quantity || 1);
                const lineCost = itemCost * (item.quantity || 1);
                lineTotalStr = formatCurrency(lineTotal);
                lineCostStr = formatCurrency(lineCost);
            }

            return `
                <div class="combo-builder-row" style="display: flex; gap: 8px; align-items: center; background: #fff; padding: 10px; border: 1px solid #E0D2C2; border-radius: 6px; flex-wrap: wrap;">
                    <span style="font-weight: 700; width: 24px; color: #701C20;">#${idx + 1}</span>
                    <select class="form-control" style="flex: 3; min-width: 180px;" onchange="ReveAdminApp.updateComboItemProduct(${idx}, this.value)">
                        ${productOptions}
                    </select>
                    <select class="form-control" style="width: 110px;" onchange="ReveAdminApp.updateComboItemSize(${idx}, this.value)" ${sizeDisabled}>
                        ${sizeOptions}
                    </select>
                    <div style="display: flex; align-items: center; gap: 4px;">
                        <span style="font-size: 11px; color: var(--color-text-muted);">SL:</span>
                        <input type="number" class="form-control" style="width: 60px; text-align: center;" min="1" max="10" value="${item.quantity || 1}" onchange="ReveAdminApp.updateComboItemQty(${idx}, this.value)">
                    </div>
                    <div style="font-size: 11.5px; text-align: right; min-width: 120px;">
                        <div>Giá lẻ: <strong style="color: #444;">${lineTotalStr}</strong></div>
                        <div style="color: #8A4E00; font-size: 10.5px;">Vốn dự kiến: ${lineCostStr}</div>
                    </div>
                    <button type="button" class="btn-icon text-danger" onclick="ReveAdminApp.removeComboItemBuilderRow(${idx})" title="Xóa món này" ${currentComboItems.length <= 2 ? 'disabled style="opacity: 0.35; cursor: not-allowed;"' : ''}>
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    function addComboItemBuilderRow() {
        currentComboItems.push({ productId: null, size: '', quantity: 1 });
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function removeComboItemBuilderRow(idx) {
        if (currentComboItems.length <= 2) {
            showToast('Một combo phải có tối thiểu 2 món thành phần.', 'warning');
            return;
        }
        currentComboItems.splice(idx, 1);
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function updateComboItemProduct(idx, prodId) {
        if (!prodId) {
            currentComboItems[idx].productId = null;
            currentComboItems[idx].size = '';
            renderComboItemsBuilder();
            calcComboSavings();
            return;
        }
        currentComboItems[idx].productId = Number(prodId);
        let prods = [];
        try {
            prods = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
        } catch (e) { prods = []; }
        if (!Array.isArray(prods) || prods.length === 0) {
            prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        }
        const p = prods.find(x => Number(x.id) === Number(prodId));
        if (p) {
            const isDrink = p.isDrink !== false && p.category !== 'banh-ngot' && p.category !== 'phu-kien-reve' && p.category !== 'ca-phe-dong-goi' && p.category !== 'bot-matcha';
            currentComboItems[idx].size = isDrink ? ((p.sizes && p.sizes[0]?.id) || 'M') : 'standard';
        }
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function updateComboItemSize(idx, size) {
        currentComboItems[idx].size = size;
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function updateComboItemQty(idx, qty) {
        currentComboItems[idx].quantity = Math.max(1, Math.min(10, parseInt(qty, 10) || 1));
        renderComboItemsBuilder();
        calcComboSavings();
    }

    function calcComboSavings() {
        let prods = [];
        try {
            prods = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
        } catch (e) { prods = []; }
        if (!Array.isArray(prods) || prods.length === 0) {
            prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        }

        let retailTotal = 0;
        let costTotal = 0;
        let hasCogsData = true;
        let validItemCount = 0;

        currentComboItems.forEach(item => {
            if (!item.productId) return;
            validItemCount++;
            const p = prods.find(x => Number(x.id) === Number(item.productId));
            let price = 0;
            let cost = null;
            if (p) {
                price = Number(p.basePrice || p.price || 0);
                if (p.costPrice !== undefined && p.costPrice !== null) {
                    cost = Number(p.costPrice);
                }
                if (p.sizes && Array.isArray(p.sizes) && item.size) {
                    const sObj = p.sizes.find(s => s.id === item.size || s.name === item.size);
                    if (sObj) {
                        price = Number(sObj.price) || price;
                        if (sObj.costPrice !== undefined && sObj.costPrice !== null) {
                            cost = Number(sObj.costPrice);
                        }
                    }
                }
            }
            const qty = item.quantity || 1;
            retailTotal += price * qty;
            if (cost !== null && !isNaN(cost)) {
                costTotal += cost * qty;
            } else {
                hasCogsData = false;
            }
        });

        if (validItemCount === 0) {
            hasCogsData = false;
        }

        const retailEl = document.getElementById('comboAutoRetailTotal');
        if (retailEl) {
            retailEl.textContent = validItemCount > 0 ? formatCurrency(retailTotal) : '—';
        }

        const costEl = document.getElementById('comboAutoCostTotal');
        if (costEl) {
            if (validItemCount === 0) {
                costEl.textContent = '—';
            } else if (hasCogsData) {
                costEl.textContent = formatCurrency(costTotal);
            } else {
                costEl.textContent = 'Chưa đủ dữ liệu giá vốn';
            }
        }

        const saleInput = document.getElementById('comboFormSalePrice');
        const salePriceRaw = saleInput ? saleInput.value.trim() : '';
        const hasSalePrice = salePriceRaw !== '' && !isNaN(Number(salePriceRaw)) && Number(salePriceRaw) > 0;
        const salePrice = hasSalePrice ? Number(salePriceRaw) : null;

        const savedEl = document.getElementById('comboAutoSavedAmount');
        const savedPctEl = document.getElementById('comboAutoSavedPercent');
        const preTaxEl = document.getElementById('comboAutoPreTaxRevenue');
        const profitEl = document.getElementById('comboAutoGrossProfit');
        const marginEl = document.getElementById('comboAutoGrossMargin');
        const alertBox = document.getElementById('comboCommercialAlerts');

        if (salePrice === null) {
            // Giá bán chưa nhập -> hiển thị '—'
            if (savedEl) savedEl.textContent = '—';
            if (savedPctEl) savedPctEl.textContent = '';
            if (preTaxEl) preTaxEl.textContent = '—';
            if (profitEl) {
                profitEl.textContent = '—';
                profitEl.style.color = '#701C20';
            }
            if (marginEl) {
                marginEl.textContent = '—';
                marginEl.style.color = '#2E7D32';
            }

            if (alertBox) {
                if (validItemCount > 0 && !hasCogsData) {
                    alertBox.innerHTML = `<div style="background:#E1F5FE; color:#0277BD; padding:6px 10px; border-radius:4px; font-size:12px; border:1px solid #B3E5FC;"><i class="fa-solid fa-circle-info"></i> <strong>Thông tin giá vốn:</strong> Chưa đủ dữ liệu giá vốn cho một số sản phẩm trong combo.</div>`;
                    alertBox.style.display = 'flex';
                } else {
                    alertBox.innerHTML = '';
                    alertBox.style.display = 'none';
                }
            }

            renderRegionalPricingPreview(validItemCount > 0 ? retailTotal : null, null, null);
            return { retailTotal, costTotal, salePrice: null, saved: null, savedPct: null, preTaxRevenue: null, grossProfit: null, grossMarginPct: null, hasCogsData };
        }

        // Đã nhập giá bán
        const saved = Math.max(0, retailTotal - salePrice);
        const savedPct = retailTotal > 0 ? Math.round((saved / retailTotal) * 100) : 0;

        if (savedEl) savedEl.textContent = formatCurrency(saved);
        if (savedPctEl) savedPctEl.textContent = `(${savedPct}%)`;

        // Doanh thu trước thuế (VAT 8%)
        const preTaxRevenue = Math.round(salePrice / 1.08);
        if (preTaxEl) preTaxEl.textContent = formatCurrency(preTaxRevenue);

        // Lợi nhuận gộp & biên lợi nhuận gộp
        const grossProfit = hasCogsData ? (preTaxRevenue - costTotal) : null;
        const grossMarginPct = (hasCogsData && preTaxRevenue > 0)
            ? Math.round(((grossProfit / preTaxRevenue) * 100) * 10) / 10
            : null;

        if (profitEl) {
            profitEl.textContent = hasCogsData ? formatCurrency(grossProfit) : 'N/A';
            profitEl.style.color = (grossProfit !== null && grossProfit < 0) ? '#C62828' : '#701C20';
        }

        if (marginEl) {
            marginEl.textContent = (hasCogsData && grossMarginPct !== null) ? formatPercentageVi(grossMarginPct) : 'N/A';
            marginEl.style.color = (grossMarginPct !== null && grossMarginPct < 35) ? '#B76E00' : '#2E7D32';
        }

        // Cảnh báo thương mại
        if (alertBox) {
            const alerts = [];
            if (salePrice >= retailTotal && retailTotal > 0) {
                alerts.push(`<div style="background:#FFF3E0; color:#E65100; padding:6px 10px; border-radius:4px; font-size:12px; border:1px solid #FFE0B2;"><i class="fa-solid fa-triangle-exclamation"></i> <strong>Cảnh báo tiết kiệm:</strong> Giá bán combo (${formatCurrency(salePrice)}) lớn hơn hoặc bằng tổng giá bán lẻ (${formatCurrency(retailTotal)})! Khách hàng sẽ không thấy lợi ích khi mua combo.</div>`);
            }
            if (hasCogsData && salePrice < costTotal) {
                alerts.push(`<div style="background:#FFEBEE; color:#C62828; padding:6px 10px; border-radius:4px; font-size:12px; border:1px solid #FFCDD2;"><i class="fa-solid fa-circle-exclamation"></i> <strong>CẢNH BÁO LỖ VỐN:</strong> Giá bán combo (${formatCurrency(salePrice)}) thấp hơn tổng giá vốn dự kiến (${formatCurrency(costTotal)})! Doanh nghiệp bị lỗ trực tiếp.</div>`);
            }
            if (hasCogsData && grossMarginPct !== null && grossMarginPct < 35 && salePrice >= costTotal) {
                alerts.push(`<div style="background:#FFF8E1; color:#B76E00; padding:6px 10px; border-radius:4px; font-size:12px; border:1px solid #FFE082;"><i class="fa-solid fa-chart-line"></i> <strong>Cảnh báo biên LN:</strong> Biên lợi nhuận gộp (${formatPercentageVi(grossMarginPct)}) hiện đang ở mức thấp so với kỳ vọng.</div>`);
            }
            if (!hasCogsData && validItemCount > 0) {
                alerts.push(`<div style="background:#E1F5FE; color:#0277BD; padding:6px 10px; border-radius:4px; font-size:12px; border:1px solid #B3E5FC;"><i class="fa-solid fa-circle-info"></i> <strong>Thông tin giá vốn:</strong> Chưa đủ dữ liệu giá vốn cho một số sản phẩm trong combo. Chỉ số lợi nhuận tạm tính theo doanh thu.</div>`);
            }

            if (alerts.length > 0) {
                alertBox.innerHTML = alerts.join('');
                alertBox.style.display = 'flex';
            } else {
                alertBox.innerHTML = '';
                alertBox.style.display = 'none';
            }
        }

        renderRegionalPricingPreview(retailTotal, salePrice, saved);
        return { retailTotal, costTotal, salePrice, saved, savedPct, preTaxRevenue, grossProfit, grossMarginPct, hasCogsData };
    }

    function renderRegionalPricingPreview(retailTotal, salePrice, saved) {
        const tbody = document.getElementById('comboRegionalPreviewTbody');
        if (!tbody) return;

        const branches = [
            { market: 'TP.HCM', branch: 'HCM-01: Rêve Võ Văn Ngân', channel: 'POS & Web' },
            { market: 'TP.HCM', branch: 'HCM-02: Rêve Lê Thánh Tôn', channel: 'POS & Web' },
            { market: 'TP.HCM', branch: 'HCM-03: Rêve Phan Văn Trị', channel: 'POS & Web' },
            { market: 'Hà Nội', branch: 'HN-01: Rêve Xuân Thủy', channel: 'POS & Web' },
            { market: 'Hà Nội', branch: 'HN-02: Rêve Tràng Tiền', channel: 'POS & Web' },
            { market: 'Đà Nẵng', branch: 'DN-01: Rêve Bạch Đằng', channel: 'POS & Web' }
        ];

        const retailStr = (retailTotal !== null && retailTotal !== undefined) ? formatCurrency(retailTotal) : '—';
        const saleStr = (salePrice !== null && salePrice !== undefined) ? formatCurrency(salePrice) : '—';
        const savedStr = (saved !== null && saved !== undefined) ? formatCurrency(saved) : '—';

        tbody.innerHTML = branches.map(b => {
            return `
                <tr style="border-bottom: 1px solid #F0E6DC;">
                    <td style="padding: 5px 8px; font-weight: 600;">${b.market}</td>
                    <td style="padding: 5px 8px;">${b.branch}</td>
                    <td style="padding: 5px 8px; text-align: right; color: #777;">${retailStr}</td>
                    <td style="padding: 5px 8px; text-align: right; font-weight: 700; color: #701C20;">${saleStr}</td>
                    <td style="padding: 5px 8px; text-align: right; color: #2E7D32; font-weight: 600;">${savedStr}</td>
                    <td style="padding: 5px 8px; text-align: center;"><span class="badge" style="background:#FAF0E6; color:#701C20; font-size:10px;">${b.channel}</span></td>
                </tr>
            `;
        }).join('');
    }

    async function saveComboForm(e) {
        e.preventDefault();

        const id = document.getElementById('comboFormId')?.value.trim() || '';
        const code = document.getElementById('comboFormCode')?.value.trim() || '';
        const nameVi = document.getElementById('comboFormNameVi')?.value.trim() || '';
        const nameEn = document.getElementById('comboFormNameEn')?.value.trim() || '';
        const badge = document.getElementById('comboFormBadge')?.value.trim() || '';
        const isFeatured = Boolean(document.getElementById('comboFormIsFeatured')?.checked);
        const isActive = Boolean(document.getElementById('comboFormIsActive')?.checked);

        // Validation Tab 1: Thông tin chung
        if (!nameVi) {
            switchComboModalTab('info');
            document.getElementById('comboFormNameVi')?.focus();
            showToast('Vui lòng nhập tên gói combo.', 'warning');
            return;
        }

        if (!code) {
            switchComboModalTab('info');
            document.getElementById('comboFormCode')?.focus();
            showToast('Vui lòng nhập mã định danh combo.', 'warning');
            return;
        }

        const selectedGroups = Array.from(document.querySelectorAll('input[name="comboGroupCheck"]:checked')).map(cb => cb.value);
        if (selectedGroups.length === 0) {
            switchComboModalTab('info');
            showToast('Vui lòng chọn ít nhất 1 nhóm nhu cầu cho combo.', 'warning');
            return;
        }

        let image = '';
        if (comboImageController && typeof comboImageController.getSubmissionState === 'function') {
            image = comboImageController.getSubmissionState().value;
        } else {
            image = document.getElementById('comboFormImage')?.value || '';
        }

        if (!image) {
            switchComboModalTab('info');
            showToast('Vui lòng tải lên hoặc cung cấp URL hình ảnh chính cho combo.', 'warning');
            return;
        }

        let subImage = '';
        if (comboSubImageController && typeof comboSubImageController.getSubmissionState === 'function') {
            subImage = comboSubImageController.getSubmissionState().value;
        } else {
            subImage = document.getElementById('comboFormSubImage')?.value || '';
        }

        let descVi = '';
        if (comboDescriptionEditor) {
            if (typeof comboDescriptionEditor.getHtml === 'function') descVi = comboDescriptionEditor.getHtml();
            else if (typeof comboDescriptionEditor.getHTML === 'function') descVi = comboDescriptionEditor.getHTML();
            else descVi = document.getElementById('comboFormDescVi')?.value || '';
        } else {
            descVi = document.getElementById('comboFormDescVi')?.value || '';
        }

        // Validation Tab 2: Món thành phần
        const hasUnselectedItem = currentComboItems.some(i => !i.productId);
        if (hasUnselectedItem) {
            switchComboModalTab('items');
            showToast('Vui lòng chọn món từ danh mục cho tất cả các dòng thành phần.', 'warning');
            return;
        }

        const validItems = currentComboItems.filter(i => i.productId);
        if (validItems.length < 2) {
            switchComboModalTab('items');
            showToast('Combo phải có tối thiểu 2 món thành phần.', 'warning');
            return;
        }

        // Check duplicate items
        const itemKeys = new Set();
        let hasDuplicateItem = false;
        validItems.forEach(i => {
            const key = `${i.productId}_${i.size}`;
            if (itemKeys.has(key)) hasDuplicateItem = true;
            itemKeys.add(key);
        });
        if (hasDuplicateItem) {
            switchComboModalTab('items');
            showToast('Phát hiện món thành phần bị trùng lặp quy cách trong combo.', 'warning');
            return;
        }

        // Validation Tab 3: Giá & Kinh doanh
        const salePriceRaw = document.getElementById('comboFormSalePrice')?.value.trim() || '';
        const salePrice = parseInt(salePriceRaw, 10) || 0;

        if (salePrice <= 0) {
            switchComboModalTab('pricing');
            document.getElementById('comboFormSalePrice')?.focus();
            showToast('Vui lòng nhập giá bán combo lớn hơn 0.', 'warning');
            return;
        }

        let prods = [];
        try {
            prods = JSON.parse(localStorage.getItem('reve_admin_products') || '[]');
        } catch (err) { prods = []; }
        if (!Array.isArray(prods) || prods.length === 0) {
            prods = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
        }

        let retailTotal = 0;
        const resolvedItems = [];

        for (const item of validItems) {
            const p = prods.find(x => Number(x.id) === Number(item.productId));
            if (!p) {
                switchComboModalTab('items');
                showToast(`Sản phẩm ID ${item.productId} không tồn tại trong danh mục.`, 'error');
                return;
            }
            let itemPrice = Number(p.basePrice || p.price || 0);
            if (p.sizes && Array.isArray(p.sizes) && item.size) {
                const sObj = p.sizes.find(s => s.id === item.size || s.name === item.size);
                if (sObj) itemPrice = Number(sObj.price) || itemPrice;
            }
            const qty = item.quantity || 1;
            retailTotal += itemPrice * qty;

            resolvedItems.push({
                productId: p.id,
                name: p.name,
                nameEn: p.slug || p.name,
                size: item.size || 'M',
                quantity: qty,
                regularPrice: itemPrice,
                defaultSugar: selectedGroups.includes('khong-them-duong') ? '0%' : '100%',
                defaultIce: '100%',
                image: (p.images && p.images[0]) || p.image || ''
            });
        }

        if (salePrice >= retailTotal && retailTotal > 0) {
            switchComboModalTab('pricing');
            document.getElementById('comboFormSalePrice')?.focus();
            showToast(`Giá bán combo (${formatCurrency(salePrice)}) phải nhỏ hơn tổng giá bán lẻ (${formatCurrency(retailTotal)}) để khách hàng nhận được ưu đãi.`, 'warning');
            return;
        }

        const newCombo = {
            id: id || ('combo-' + Date.now()),
            code: code,
            name: nameVi,
            nameEn: nameEn || nameVi,
            badge: badge || (selectedGroups.includes('khong-them-duong') ? 'Không thêm đường' : 'Combo Rêve'),
            desc: descVi,
            descEn: nameEn || descVi,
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

        try {
            await ReveAdminAPI.saveCombo(newCombo);
            showToast(`Đã lưu combo "${nameVi}" thành công!`, 'success');
            closeModal('modalComboForm');
            await loadCombosView();
        } catch (err) {
            showToast('Lỗi lưu combo: ' + err.message, 'error');
        }
    }

    async function toggleComboStatus(comboId) {
        try {
            const updated = await ReveAdminAPI.toggleComboStatus(comboId);
            const statusStr = updated.isActive !== false ? 'kích hoạt' : 'tạm ẩn';
            showToast(`Đã ${statusStr} combo "${updated.name}".`, 'info');
            await loadCombosView();
        } catch (e) {
            showToast('Lỗi đổi trạng thái combo: ' + e.message, 'error');
        }
    }

    function promptDeleteCombo(id, name) {
        return openSafeDeleteFlow({
            entityType: 'COMBO',
            id,
            name,
            onDeleteExecute: async () => {
                await ReveAdminAPI.deleteCombo(id);
                showToast(`Đã xóa combo "${name}" thành công!`, 'info');
                await loadCombosView();
            },
            onDeactivateExecute: async () => {
                await ReveAdminAPI.toggleComboStatus(id, 'INACTIVE');
                showToast(`Đã chuyển combo "${name}" sang trạng thái "Ngừng kinh doanh".`, 'info');
                await loadCombosView();
            }
        });
    }

    function deleteCombo(comboId) {
        const combos = state.lastFilteredCombos || [];
        const c = combos.find(x => x.id === comboId || x.code === comboId);
        const name = c ? c.name : comboId;
        promptDeleteCombo(comboId, name);
    }

    async function exportCombosExcel() {
        try {
            const searchInput = document.getElementById('comboSearchInput');
            const groupFilter = document.getElementById('comboGroupFilter');
            const statusFilter = document.getElementById('comboStatusFilter');
            const filterInfo = {
                search: searchInput ? searchInput.value.trim() : '',
                group: groupFilter ? groupFilter.value : 'all',
                status: statusFilter ? statusFilter.value : 'all'
            };
            await ReveAdminAPI.exportCombosExcel(state.lastFilteredCombos, filterInfo);
            showToast('Đã xuất danh sách combo sang file Excel (.xlsx) thành công!', 'success');
        } catch (e) {
            showToast('Lỗi xuất file Excel combo: ' + e.message, 'error');
        }
    }

    
    // ========================================================
    // FE-05I: PHÂN HỆ QUẢN LÝ CHI NHÁNH & ĐIỂM BÁN
    // ========================================================

    let branchSearchTimer = null;

    async function loadBranchesView(resetPage = false) {
        if (resetPage) {
            state.branchesCurrentPage = 1;
        }

        const searchInput = document.getElementById('branchSearchInput');
        const marketSelect = document.getElementById('branchFilterMarket');
        const statusSelect = document.getElementById('branchFilterStatus');

        state.branchesFilterSearch = searchInput ? searchInput.value.trim() : '';
        state.branchesFilterMarket = marketSelect ? marketSelect.value : 'all';
        state.branchesFilterStatus = statusSelect ? statusSelect.value : 'all';

        try {
            const res = await ReveAdminAPI.getBranches({
                search: state.branchesFilterSearch,
                market: state.branchesFilterMarket,
                status: state.branchesFilterStatus,
                page: state.branchesCurrentPage,
                limit: state.branchesPageSize
            });

            state.lastBranchesResult = res;

            renderBranchesKPIs(res.kpis);
            renderBranchesTable(res.branches);
            renderBranchesPagination(res);
        } catch (err) {
            console.error('Lỗi nạp danh sách chi nhánh:', err);
            showToast('Không thể tải danh sách chi nhánh: ' + (err.message || 'Lỗi không xác định'), 'error');
        }
    }

    function renderBranchesKPIs(kpis) {
        if (!kpis) return;
        const totalEl = document.getElementById('branchesStatTotal');
        const activeEl = document.getElementById('branchesStatActive');
        const marketsEl = document.getElementById('branchesStatMarkets');
        const staffEl = document.getElementById('branchesStatStaff');

        if (totalEl) totalEl.textContent = kpis.totalBranches ?? 0;
        if (activeEl) activeEl.textContent = kpis.activeBranches ?? 0;
        if (marketsEl) marketsEl.textContent = kpis.totalMarkets ?? 0;
        if (staffEl) staffEl.textContent = (kpis.totalStoreStaff ?? 0).toLocaleString('vi-VN');
    }

    function renderBranchesTable(branches) {
        const tbody = document.getElementById('branchesTableBody');
        if (!tbody) return;

        if (!branches || branches.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 48px 16px; color: var(--color-text-muted);">
                        <div style="font-size: 32px; margin-bottom: 8px; color: #D3C3B1;"><i class="fa-solid fa-store-slash"></i></div>
                        <div style="font-size: 14px; font-weight: 600; color: #2C1810; margin-bottom: 4px;">Không tìm thấy chi nhánh phù hợp</div>
                        <div style="font-size: 12px; color: #7A6E65;">Vui lòng kiểm tra lại từ khóa tìm kiếm hoặc điều chỉnh bộ lọc thị trường / trạng thái.</div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = branches.map(b => {
            let formattedDate = '—';
            if (b.openedAt) {
                const parts = b.openedAt.split('-');
                if (parts.length === 3) {
                    formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                } else {
                    formattedDate = b.openedAt;
                }
            }

            const isActive = b.status === 'ACTIVE';
            const statusBadge = isActive
                ? '<span class="badge-branch badge-branch-active">Đang hoạt động</span>'
                : '<span class="badge-branch badge-branch-inactive">Ngừng hoạt động</span>';

            const toggleStatusTitle = isActive ? 'Tạm ngừng hoạt động chi nhánh' : 'Kích hoạt lại chi nhánh';
            const toggleIcon = isActive ? 'fa-solid fa-toggle-on' : 'fa-solid fa-toggle-off';
            const toggleColor = isActive ? 'color: #2E7D32;' : 'color: #C62828;';

            return `
                <tr data-branch-id="${b.id}" data-branch-code="${b.code}">
                    <!-- Cột 1: Chi nhánh (22%) - Chỉ hiển thị 1 mã chi nhánh dưới tên -->
                    <td style="width: 22%;">
                        <div class="branch-cell-name">
                            <span class="branch-cell-title">${escapeHtml(b.name)}</span>
                            <div class="branch-cell-codes">
                                <span class="badge-branch-code">${escapeHtml(b.code)}</span>
                            </div>
                        </div>
                    </td>

                    <!-- Cột 2: Khu vực & Địa chỉ (34%) - Giữ khu vực & địa chỉ hiện hành, không lặp lại tên thị trường, không đưa địa chỉ lịch sử vào bảng -->
                    <td style="width: 34%;">
                        <div class="branch-cell-address">
                            <div class="branch-cell-zone">
                                <i class="fa-solid fa-location-dot"></i>
                                <span>${escapeHtml(b.zone || '')}</span>
                            </div>
                            <span class="branch-cell-addr-text">${escapeHtml(b.address || '—')}</span>
                        </div>
                    </td>

                    <!-- Cột 3: Ngày khai trương (14%) -->
                    <td style="width: 14%; text-align: center;">
                        <span style="font-weight: 500; font-size: 12.5px;">${formattedDate}</span>
                    </td>

                    <!-- Cột 4: Nhân sự (12%) -->
                    <td style="width: 12%; text-align: left;">
                        <div class="branch-cell-staff">
                            <span class="branch-staff-num">${Number(b.staffCount) || 0} nhân viên</span>
                            <span class="branch-staff-mgr">QL: ${escapeHtml(b.managerName || 'Chưa phân công')}</span>
                        </div>
                    </td>

                    <!-- Cột 5: Trạng thái (10%) -->
                    <td style="width: 10%; text-align: center;">
                        ${statusBadge}
                    </td>

                    <!-- Cột 6: Thao tác (8%) -->
                    <td style="width: 8%; text-align: center;">
                        <div class="branch-actions-wrap">
                            <button type="button" class="btn-table-action" onclick="ReveAdminApp.openBranchDetailModal(${b.id})" title="Xem hồ sơ chi tiết">
                                <i class="fa-regular fa-eye"></i>
                            </button>
                            <button type="button" class="btn-table-action" onclick="ReveAdminApp.openEditBranchModal(${b.id})" title="Chỉnh sửa thông tin">
                                <i class="fa-regular fa-pen-to-square"></i>
                            </button>
                            <button type="button" class="btn-table-action btn-action-status" onclick="ReveAdminApp.toggleBranchStatus(${b.id})" title="${toggleStatusTitle}" style="${toggleColor}">
                                <i class="${toggleIcon}"></i>
                            </button>
                            <button type="button" class="btn-table-action btn-action-delete" onclick="ReveAdminApp.promptDeleteBranch(${b.id})" title="Xóa chi nhánh">
                                <i class="fa-regular fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderBranchesPagination(res) {
        const infoEl = document.getElementById('branchesPaginationInfo');
        const controlsEl = document.getElementById('branchesPaginationControls');
        if (!infoEl || !controlsEl) return;

        const { page = 1, totalPages = 1, total = 0, limit = 10 } = res;
        const from = total === 0 ? 0 : (page - 1) * limit + 1;
        const to = Math.min(page * limit, total);

        infoEl.textContent = `Hiển thị ${from} - ${to} trên tổng ${total} chi nhánh`;

        let html = '';
        html += `
            <button type="button" class="btn-page" ${page <= 1 ? 'disabled' : ''} onclick="ReveAdminApp.onBranchPageChange(${page - 1})" title="Trang trước">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
        `;

        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || (p >= page - 1 && p <= page + 1)) {
                html += `
                    <button type="button" class="btn-page ${p === page ? 'active' : ''}" onclick="ReveAdminApp.onBranchPageChange(${p})">
                        ${p}
                    </button>
                `;
            } else if (p === page - 2 || p === page + 2) {
                html += '<span class="page-ellipsis">...</span>';
            }
        }

        html += `
            <button type="button" class="btn-page" ${page >= totalPages ? 'disabled' : ''} onclick="ReveAdminApp.onBranchPageChange(${page + 1})" title="Trang kế">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
        `;

        controlsEl.innerHTML = html;
    }

    function onBranchSearchChange() {
        const input = document.getElementById('searchBranchInput');
        state.branchesFilterSearch = input ? input.value : '';
        state.branchesCurrentPage = 1;
        loadBranchesView(false);
    }

    function onBranchFilterChange() {
        const marketSelect = document.getElementById('filterBranchMarket');
        const statusSelect = document.getElementById('filterBranchStatus');
        state.branchesFilterMarket = marketSelect ? marketSelect.value : 'all';
        state.branchesFilterStatus = statusSelect ? statusSelect.value : 'all';
        state.branchesCurrentPage = 1;
        loadBranchesView(false);
    }

    function resetBranchFilters() {
        state.branchesFilterSearch = '';
        state.branchesFilterMarket = 'all';
        state.branchesFilterStatus = 'all';
        state.branchesCurrentPage = 1;

        const searchInput = document.getElementById('searchBranchInput');
        const marketSelect = document.getElementById('filterBranchMarket');
        const statusSelect = document.getElementById('filterBranchStatus');

        if (searchInput) searchInput.value = '';
        if (marketSelect) marketSelect.value = 'all';
        if (statusSelect) statusSelect.value = 'all';

        loadBranchesView(true);
    }

    function onBranchPageChange(page) {
        state.branchesCurrentPage = page;
        loadBranchesView(false);
    }

    function onBranchPageSizeChange(size) {
        state.branchesPageSize = parseInt(size, 10) || 10;
        state.branchesCurrentPage = 1;
        loadBranchesView(true);
    }

    // ========================================================
    // MODAL XEM CHI TIẾT CHI NHÁNH (4 TAB) (FE-05I.1)
    // ========================================================

    async function openBranchDetailModal(branchId) {
        try {
            const branch = await ReveAdminAPI.getBranchById(branchId);
            if (!branch) {
                showToast(`Không tìm thấy chi nhánh ID "${branchId}".`, 'error');
                return;
            }

            state.currentDetailBranchId = branch.id;
            state.currentDetailBranchTab = 'general';
            state.currentDetailBranchPeriod = 'this_month';

            // Title & Status
            const titleEl = document.getElementById('branchDetailModalTitle');
            const badgeEl = document.getElementById('branchDetailStatusBadge');
            if (titleEl) titleEl.textContent = `Chi Tiết: ${branch.name}`;
            if (badgeEl) {
                const isActive = branch.status === 'ACTIVE';
                badgeEl.textContent = isActive ? 'Đang hoạt động' : 'Ngừng hoạt động';
                badgeEl.className = isActive ? 'badge-branch badge-branch-active' : 'badge-branch badge-branch-inactive';
            }

            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.textContent = (val !== null && val !== undefined && val !== '') ? val : '—';
            };

            // TAB 1: THÔNG TIN CHUNG
            setVal('detailBranchCode', branch.code);
            setVal('detailBranchName', branch.name);
            setVal('detailBranchMarket', branch.marketName || branch.marketId);
            setVal('detailBranchZone', branch.zone);

            let formattedDate = '—';
            if (branch.openedAt) {
                const parts = branch.openedAt.split('-');
                if (parts.length === 3) formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                else formattedDate = branch.openedAt;
            }
            setVal('detailBranchOpenedAt', formattedDate);
            setVal('detailBranchHours', `${branch.openTime || '07:00'} – ${branch.closeTime || '22:30'}`);
            setVal('detailBranchPhone', branch.phone);
            setVal('detailBranchEmail', branch.email);
            setVal('detailBranchAddress', branch.address);

            // Thông tin bổ sung
            setVal('detailBranchHistoricalAddress', branch.historicalAddress || 'Chưa cập nhật');
            if (branch.coordinates) {
                setVal('detailBranchCoordinates', `${branch.coordinates.lat}, ${branch.coordinates.lng}`);
            } else {
                setVal('detailBranchCoordinates', '—');
            }
            setVal('detailBranchRefCode', branch.refCode || '—');
            setVal('detailBranchNote', branch.note || '—');

            // TAB 2: VẬN HÀNH & GIAO HÀNG
            setVal('detailBranchArea', branch.area ? `${branch.area} m²` : '—');
            setVal('detailBranchCapacity', branch.capacity ? `${branch.capacity} chỗ ngồi` : '—');
            setVal('detailBranchRent', branch.monthlyRent ? `${Number(branch.monthlyRent).toLocaleString('vi-VN')} đ / tháng` : '—');

            // TAB 3: NHÂN SỰ
            setVal('detailBranchManager', branch.managerName ? `${branch.managerName} (${branch.managerId || 'NV'})` : 'Chưa phân công');
            setVal('detailBranchStaffHeadcount', `${branch.staffCount || 0} nhân viên`);
            const badgeStaff = document.getElementById('badgeBranchStaffCount');
            if (badgeStaff) badgeStaff.textContent = String(branch.staffCount || 0);

            const rosterBody = document.getElementById('detailBranchStaffRosterBody');
            if (rosterBody) {
                if (branch.staffRoster && Array.isArray(branch.staffRoster) && branch.staffRoster.length > 0) {
                    rosterBody.innerHTML = branch.staffRoster.map(s => `
                        <tr>
                            <td><code style="font-weight: 700; color: #8C292E;">${escapeHtml(s.code)}</code></td>
                            <td><strong>${escapeHtml(s.name)}</strong></td>
                            <td>${escapeHtml(s.role)}</td>
                            <td><span style="font-size: 11px; padding: 2px 6px; border-radius: 4px; background: ${s.type === 'FULL_TIME' ? '#E8F5E9; color: #2E7D32;' : '#FFF3E0; color: #E65100;'} font-weight: 600;">${s.type === 'FULL_TIME' ? 'Toàn thời gian' : 'Bán thời gian'}</span></td>
                        </tr>
                    `).join('');
                } else {
                    rosterBody.innerHTML = `
                        <tr>
                            <td colspan="4" style="text-align: center; padding: 18px; color: #7A6E65;">
                                Chưa có phân bổ nhân sự chi tiết cho chi nhánh này.
                            </td>
                        </tr>
                    `;
                }
            }

            // TAB 4: KINH DOANH
            const selectPeriod = document.getElementById('selectBranchBizPeriod');
            if (selectPeriod) selectPeriod.value = 'this_month';
            updateBranchBusinessMetrics(branch, 'this_month');

            // Hiển thị Tab 1
            switchBranchDetailTab('general');

            openModal('modalBranchDetail');
        } catch (err) {
            console.error('Lỗi xem chi tiết chi nhánh:', err);
            showToast('Không thể mở thông tin chi nhánh: ' + err.message, 'error');
        }
    }

    function switchBranchDetailTab(tabId) {
        state.currentDetailBranchTab = tabId;

        const tabs = ['general', 'operations', 'staff', 'business'];
        const paneMap = {
            'general': 'paneBranchDetailGeneral',
            'operations': 'paneBranchDetailOperations',
            'staff': 'paneBranchDetailStaff',
            'business': 'paneBranchDetailBusiness'
        };

        const buttons = document.querySelectorAll('#modalBranchDetail .branch-modal-tab-btn');
        buttons.forEach(btn => {
            if (btn.getAttribute('data-tab') === tabId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        tabs.forEach(t => {
            const pane = document.getElementById(paneMap[t]);
            if (pane) {
                pane.style.display = (t === tabId) ? 'block' : 'none';
            }
        });
    }

    function onBranchBizPeriodChange(period) {
        state.currentDetailBranchPeriod = period;
        if (!state.currentDetailBranchId) return;
        const branch = ReveAdminAPI.getBranchById ? ReveAdminAPI.getBranchesSync().find(b => b.id === state.currentDetailBranchId) : null;
        if (branch) {
            updateBranchBusinessMetrics(branch, period);
        }
    }

    function updateBranchBusinessMetrics(branch, period) {
        const periodKey = period || 'this_month';
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        if (branch.businessSim && branch.businessSim[periodKey]) {
            const m = branch.businessSim[periodKey];
            setVal('detailBizNetRev', `${Number(m.net_revenue).toLocaleString('vi-VN')} đ`);
            setVal('detailBizOrders', `${Number(m.completed_orders).toLocaleString('vi-VN')} đơn`);
            setVal('detailBizAOV', `${Number(m.aov).toLocaleString('vi-VN')} đ`);
            setVal('detailBizCogs', `${Number(m.cogs || 0).toLocaleString('vi-VN')} đ`);
            setVal('detailBizGrossProfit', `${Number(m.gross_profit).toLocaleString('vi-VN')} đ`);
            setVal('detailBizOpex', `${Number(m.opex).toLocaleString('vi-VN')} đ`);
            setVal('detailBizNetProfit', `${Number(m.profit_after_opex).toLocaleString('vi-VN')} đ`);
        } else {
            setVal('detailBizNetRev', 'Chưa có dữ liệu');
            setVal('detailBizOrders', '0 đơn');
            setVal('detailBizAOV', '—');
            setVal('detailBizCogs', '—');
            setVal('detailBizGrossProfit', '—');
            setVal('detailBizOpex', '—');
            setVal('detailBizNetProfit', '—');
        }
    }

    // ========================================================
    // MODAL THÊM / CHỈNH SỬA CHI NHÁNH (FE-05I.1)
    // ========================================================

    let branchDatePickerInstance = null;
    function initBranchDatePicker() {
        const input = document.getElementById('branchFormOpenedAt');
        if (!input) return;
        if (!branchDatePickerInstance && typeof ReveAdminDatePicker !== 'undefined' && ReveAdminDatePicker.create) {
            branchDatePickerInstance = ReveAdminDatePicker.create(input, {
                onChange: () => { state.isBranchFormDirty = true; }
            });
        }
    }

    function initBranchRentFormatting() {
        const rentInput = document.getElementById('branchFormMonthlyRent');
        if (!rentInput || rentInput.hasAttribute('data-formatted')) return;
        rentInput.setAttribute('data-formatted', 'true');
        rentInput.addEventListener('input', function () {
            const raw = this.value.replace(/\D/g, '');
            if (!raw) {
                this.value = '';
            } else {
                this.value = parseInt(raw, 10).toLocaleString('vi-VN');
            }
            state.isBranchFormDirty = true;
        });
    }

    // FE-05I.2: Tự ghép địa chỉ hoàn chỉnh từ số nhà/tên đường, phường/xã và tỉnh/thành phố, chống trùng lặp
    function buildFullBranchAddress(streetInput, wardName, marketName, marketId) {
        let street = (streetInput || '').trim();
        if (!street) return '';
        street = street.replace(/[,\s.]+$/, '').trim();
        let parts = [street];

        const norm = (str) => (str || '').toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]/g, ' ');

        const streetNorm = norm(street);

        if (wardName) {
            const coreWard = wardName.replace(/^(phường|xã|thị trấn)\s+/i, '').trim();
            const coreWardNorm = norm(coreWard);
            if (!streetNorm.includes(coreWardNorm)) {
                parts.push(wardName.trim());
            }
        }

        let provKey = (marketId || '').toLowerCase();
        let hasProv = false;
        if (provKey === 'hcm' || (marketName && marketName.includes('Hồ Chí Minh'))) {
            hasProv = streetNorm.includes('ho chi minh') || streetNorm.includes('hcm') || streetNorm.includes('sai gon');
        } else if (provKey === 'hn' || (marketName && marketName.includes('Hà Nội'))) {
            hasProv = streetNorm.includes('ha noi');
        } else if (provKey === 'dn' || (marketName && marketName.includes('Đà Nẵng'))) {
            hasProv = streetNorm.includes('da nang');
        }

        if (!hasProv && marketName) {
            let cleanMarket = marketName.trim();
            if (cleanMarket === 'Thành phố Hà Nội') cleanMarket = 'Hà Nội';
            if (cleanMarket === 'Thành phố Đà Nẵng') cleanMarket = 'Đà Nẵng';
            parts.push(cleanMarket);
        }

        return parts.join(', ');
    }

    function renderBranchFormWards(marketId, selectedWardCode) {
        const wardSelect = document.getElementById('branchFormWard');
        if (!wardSelect) return;
        if (!marketId) {
            wardSelect.innerHTML = '<option value="">— Vui lòng chọn Tỉnh / Thành phố trước —</option>';
            wardSelect.disabled = true;
            return;
        }
        wardSelect.disabled = false;
        const adminData = ReveAdminAPI.getAdministrativeData ? ReveAdminAPI.getAdministrativeData() : null;
        const mData = adminData ? adminData[marketId] : null;
        const wards = mData ? mData.wards : [];

        let html = '<option value="">— Chọn Phường / Xã —</option>';
        wards.forEach(w => {
            html += `<option value="${w.code}" ${w.code === selectedWardCode ? 'selected' : ''}>${escapeHtml(w.name)}</option>`;
        });
        wardSelect.innerHTML = html;
    }

    function onBranchFormMarketChange(marketVal) {
        renderBranchFormWards(marketVal, '');
        const zoneInput = document.getElementById('branchFormZone');
        if (!state.currentEditingBranchId && zoneInput) {
            zoneInput.value = '';
        }
        state.isBranchFormDirty = true;
    }

    function onBranchFormWardChange(wardVal) {
        const zoneInput = document.getElementById('branchFormZone');
        const wardSelect = document.getElementById('branchFormWard');
        if (zoneInput && wardSelect && wardSelect.selectedOptions[0] && wardVal) {
            // Tự động gợi ý khu vực nếu thêm mới hoặc trường zone đang trống
            if (!state.currentEditingBranchId || !zoneInput.value) {
                const text = wardSelect.selectedOptions[0].textContent.replace(/^(phường|xã)\s+/i, '').trim();
                zoneInput.value = text;
            }
        }
        state.isBranchFormDirty = true;
    }

    function renderBranchFormManagers(selectedManagerId) {
        const select = document.getElementById('branchFormManagerId');
        if (!select) return;
        const managers = ReveAdminAPI.getEligibleManagers ? ReveAdminAPI.getEligibleManagers() : [];
        let html = '<option value="">— Chưa phân công —</option>';
        managers.forEach(m => {
            const isSel = (String(m.code) === String(selectedManagerId) || String(m.id) === String(selectedManagerId));
            html += `<option value="${m.code}" data-name="${escapeHtml(m.name)}" ${isSel ? 'selected' : ''}>${escapeHtml(m.name)} (${m.code}) – ${escapeHtml(m.title)}</option>`;
        });
        select.innerHTML = html;
    }

    function onBranchManagerChange(val) {
        state.isBranchFormDirty = true;
    }

    function openAddBranchModal() {
        state.currentEditingBranchId = null;
        state.isBranchFormDirty = false;

        const form = document.getElementById('branchAdminForm');
        if (form) form.reset();

        document.getElementById('branchFormId').value = '';
        const codeInput = document.getElementById('branchFormCode');
        codeInput.value = '';
        codeInput.readOnly = false;
        codeInput.style.backgroundColor = '#FFFFFF';
        document.getElementById('branchFormCodeHelp').textContent = 'Mã hiển thị duy nhất (VD: HCM-04).';

        document.getElementById('branchFormName').value = '';
        
        // FE-05I.2: Khởi tạo Tỉnh/Thành phố & Phường/Xã ở trạng thái yêu cầu lựa chọn
        document.getElementById('branchFormMarket').value = '';
        renderBranchFormWards('');
        
        // Không tự điền khu vực hiển thị Thủ Đức
        document.getElementById('branchFormZone').value = '';
        document.getElementById('branchFormAddress').value = '';
        
        // Ẩn trường địa chỉ lịch sử trong form thêm mới
        const histGroup = document.getElementById('formGroupHistoricalAddress');
        if (histGroup) histGroup.style.display = 'none';
        document.getElementById('branchFormHistoricalAddress').value = '';

        // Pristine form: hoàn toàn trống, không tự điền 180 m² hay 80 chỗ
        document.getElementById('branchFormPhone').value = '';
        document.getElementById('branchFormEmail').value = '';
        document.getElementById('branchFormOpenTime').value = '07:00';
        document.getElementById('branchFormCloseTime').value = '22:30';
        document.getElementById('branchFormMonthlyRent').value = '';
        document.getElementById('branchFormArea').value = '';
        document.getElementById('branchFormCapacity').value = '';
        document.getElementById('branchFormStaffCount').value = '0';
        document.getElementById('branchFormNote').value = '';
        document.getElementById('branchFormStatus').value = 'ACTIVE';

        renderBranchFormManagers('');

        initBranchDatePicker();
        initBranchRentFormatting();

        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        const dateStr = `${dd}/${mm}/${yyyy}`;
        if (branchDatePickerInstance) {
            branchDatePickerInstance.setDate(today, true);
        } else {
            document.getElementById('branchFormOpenedAt').value = dateStr;
        }

        document.getElementById('branchFormModalTitle').textContent = 'Thêm Chi Nhánh Mới';
        document.getElementById('branchFormModalSubtitle').textContent = 'Điền đầy đủ thông tin điểm bán theo cấu trúc quy chuẩn hệ thống';

        const alertEl = document.getElementById('branchFormAlert');
        if (alertEl) alertEl.style.display = 'none';

        openModal('modalBranchForm');
    }

    async function openEditBranchModal(branchId) {
        try {
            const branch = await ReveAdminAPI.getBranchById(branchId);
            if (!branch) {
                showToast(`Không tìm thấy chi nhánh ID "${branchId}".`, 'error');
                return;
            }

            state.currentEditingBranchId = branch.id;
            state.isBranchFormDirty = false;

            document.getElementById('branchFormId').value = branch.id;

            const codeInput = document.getElementById('branchFormCode');
            codeInput.value = branch.code || '';

            // Nếu là 6 chi nhánh cốt lõi thì khóa không cho sửa mã chi nhánh
            const isCoreBranch = branch.isProtected || (branch.id >= 1 && branch.id <= 6);
            if (isCoreBranch) {
                codeInput.readOnly = true;
                codeInput.style.backgroundColor = '#F5EFE6';
                document.getElementById('branchFormCodeHelp').textContent = 'Mã chi nhánh gốc trong hệ thống cố định (Không thể sửa).';
            } else {
                codeInput.readOnly = false;
                codeInput.style.backgroundColor = '#FFFFFF';
                document.getElementById('branchFormCodeHelp').textContent = 'Mã hiển thị duy nhất (VD: HCM-04).';
            }

            document.getElementById('branchFormName').value = branch.name || '';
            document.getElementById('branchFormMarket').value = branch.marketId || 'HCM';

            renderBranchFormWards(branch.marketId || 'HCM', branch.wardCode);

            document.getElementById('branchFormZone').value = branch.zone || '';
            document.getElementById('branchFormAddress').value = branch.address || '';
            
            // Hiển thị trường địa chỉ lịch sử khi chỉnh sửa chi nhánh đã có (FE-05I.2)
            const histGroup = document.getElementById('formGroupHistoricalAddress');
            if (histGroup) histGroup.style.display = 'block';
            document.getElementById('branchFormHistoricalAddress').value = branch.historicalAddress || '';

            initBranchDatePicker();
            initBranchRentFormatting();

            if (branch.openedAt) {
                const parts = branch.openedAt.split('-');
                if (parts.length === 3) {
                    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                    if (branchDatePickerInstance) {
                        branchDatePickerInstance.setDate(d, true);
                    } else {
                        document.getElementById('branchFormOpenedAt').value = `${parts[2]}/${parts[1]}/${parts[0]}`;
                    }
                } else {
                    document.getElementById('branchFormOpenedAt').value = branch.openedAt;
                }
            } else {
                document.getElementById('branchFormOpenedAt').value = '';
            }

            document.getElementById('branchFormStatus').value = branch.status || 'ACTIVE';

            renderBranchFormManagers(branch.managerId || '');

            document.getElementById('branchFormStaffCount').value = String(branch.staffCount || 0);
            document.getElementById('branchFormPhone').value = branch.phone || '';
            document.getElementById('branchFormEmail').value = branch.email || '';
            document.getElementById('branchFormOpenTime').value = branch.openTime || '07:00';
            document.getElementById('branchFormCloseTime').value = branch.closeTime || '22:30';

            const rentInput = document.getElementById('branchFormMonthlyRent');
            if (rentInput) {
                rentInput.value = branch.monthlyRent ? Number(branch.monthlyRent).toLocaleString('vi-VN') : '';
            }

            document.getElementById('branchFormArea').value = branch.area ? String(branch.area) : '';
            document.getElementById('branchFormCapacity').value = branch.capacity ? String(branch.capacity) : '';
            document.getElementById('branchFormNote').value = branch.note || '';

            document.getElementById('branchFormModalTitle').textContent = `Chỉnh Sửa: ${branch.name}`;
            document.getElementById('branchFormModalSubtitle').textContent = `Cập nhật hồ sơ chi nhánh mã ${branch.code}`;

            const alertEl = document.getElementById('branchFormAlert');
            if (alertEl) alertEl.style.display = 'none';

            state.isBranchFormDirty = false;
            openModal('modalBranchForm');
        } catch (err) {
            console.error('Lỗi mở form chi nhánh:', err);
            showToast('Không thể mở thông tin chi nhánh: ' + err.message, 'error');
        }
    }

    function switchBranchFormTab() {}

    function onBranchFormDirty() {
        state.isBranchFormDirty = true;
    }

    async function closeBranchFormModal() {
        if (state.isBranchFormDirty) {
            const confirmed = await uiConfirm('Bạn có những thay đổi chưa lưu trên form chi nhánh. Bạn có chắc muốn đóng và hủy bỏ các thay đổi này?', { title: 'Xác nhận đóng form', confirmText: 'Đóng và hủy thay đổi' });
            if (!confirmed) return;
        }
        closeModal('modalBranchForm');
    }

    async function saveBranchForm(event) {
        if (event) event.preventDefault();

        const id = document.getElementById('branchFormId').value;
        const code = document.getElementById('branchFormCode').value.trim().toUpperCase();
        const name = document.getElementById('branchFormName').value.trim();
        const marketId = document.getElementById('branchFormMarket').value;
        const wardCode = document.getElementById('branchFormWard') ? document.getElementById('branchFormWard').value : '';
        const zone = document.getElementById('branchFormZone').value.trim();

        // Xử lý ngày khai trương: đọc định dạng dd/mm/yyyy và chuyển sang ISO yyyy-mm-dd
        const openedAtRaw = document.getElementById('branchFormOpenedAt').value.trim();
        let openedAt = '';
        if (openedAtRaw) {
            if (openedAtRaw.includes('/')) {
                const parts = openedAtRaw.split('/');
                if (parts.length === 3) {
                    openedAt = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                } else {
                    openedAt = openedAtRaw;
                }
            } else {
                openedAt = openedAtRaw;
            }
        }

        const status = document.getElementById('branchFormStatus').value;

        // Quản lý chi nhánh
        const managerSelect = document.getElementById('branchFormManagerId');
        let managerId = '';
        let managerName = 'Chưa phân công';
        if (managerSelect && managerSelect.value) {
            managerId = managerSelect.value;
            const opt = managerSelect.selectedOptions[0];
            managerName = opt ? (opt.getAttribute('data-name') || opt.textContent.split('(')[0].trim()) : 'Chưa phân công';
        }

        const staffCount = parseInt(document.getElementById('branchFormStaffCount').value, 10) || 0;
        const phone = document.getElementById('branchFormPhone').value.trim();
        const email = document.getElementById('branchFormEmail').value.trim();
        const openTime = document.getElementById('branchFormOpenTime').value.trim() || '07:00';
        const closeTime = document.getElementById('branchFormCloseTime').value.trim() || '22:30';
        const area = parseInt(document.getElementById('branchFormArea').value, 10) || 0;
        const capacity = parseInt(document.getElementById('branchFormCapacity').value, 10) || 0;
        const monthlyRent = parseInt(document.getElementById('branchFormMonthlyRent').value.replace(/\D/g, ''), 10) || 0;
        const note = document.getElementById('branchFormNote').value.trim();

        if (!code) {
            showToast('Vui lòng nhập mã chi nhánh.', 'error');
            document.getElementById('branchFormCode').focus();
            return;
        }

        if (!name) {
            showToast('Vui lòng nhập tên chi nhánh.', 'error');
            document.getElementById('branchFormName').focus();
            return;
        }

        if (!marketId) {
            showToast('Vui lòng chọn Tỉnh / Thành phố.', 'error');
            document.getElementById('branchFormMarket').focus();
            return;
        }

        if (!wardCode) {
            showToast('Vui lòng chọn Phường / Xã.', 'error');
            document.getElementById('branchFormWard').focus();
            return;
        }

        if (!zone) {
            showToast('Vui lòng nhập khu vực hiển thị (VD: Thủ Đức, Cầu Giấy...).', 'error');
            document.getElementById('branchFormZone').focus();
            return;
        }

        const rawAddress = document.getElementById('branchFormAddress').value.trim();
        if (!rawAddress) {
            showToast('Vui lòng nhập số nhà, tên đường.', 'error');
            document.getElementById('branchFormAddress').focus();
            return;
        }

        // Tự ghép địa chỉ hoàn chỉnh từ số nhà, tên đường, phường/xã và tỉnh/thành phố (FE-05I.2)
        const wardSelect = document.getElementById('branchFormWard');
        const wardName = wardSelect && wardSelect.selectedOptions[0] ? wardSelect.selectedOptions[0].textContent.trim() : '';
        const marketSelect = document.getElementById('branchFormMarket');
        const marketName = marketSelect && marketSelect.selectedOptions[0] ? marketSelect.selectedOptions[0].textContent.trim() : '';
        const address = buildFullBranchAddress(rawAddress, wardName, marketName, marketId);

        // Bảo toàn địa chỉ lịch sử của các chi nhánh hiện có, không ghi đè khi thêm mới (FE-05I.2)
        let historicalAddress = '';
        if (state.currentEditingBranchId) {
            const histInput = document.getElementById('branchFormHistoricalAddress');
            historicalAddress = histInput ? histInput.value.trim() : '';
        }

        if (!openedAt) {
            showToast('Vui lòng chọn ngày khai trương hợp lệ (dd/mm/yyyy).', 'error');
            document.getElementById('branchFormOpenedAt').focus();
            return;
        }

        const saveBtn = document.getElementById('btnSaveBranchForm');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
        }

        try {
            const payload = {
                id: id ? parseInt(id, 10) : undefined,
                code,
                name,
                marketId,
                wardCode,
                zone,
                address,
                historicalAddress,
                openedAt,
                status,
                phone,
                email,
                openTime,
                closeTime,
                managerId,
                managerName,
                staffCount,
                area,
                capacity,
                monthlyRent,
                note
            };

            const result = await ReveAdminAPI.saveBranch(payload);

            state.isBranchFormDirty = false;
            closeModal('modalBranchForm');

            showToast(`Đã lưu chi nhánh "${result.branch.name}" (${result.branch.code}) thành công!`, 'success');

            // Nạp lại danh sách chi nhánh và đồng bộ bộ lọc Header
            await loadBranchesView(false);
            renderBranchOptions(state.currentMarket, state.currentBranch);
        } catch (err) {
            console.error('Lỗi lưu chi nhánh:', err);
            const alertEl = document.getElementById('branchFormAlert');
            if (alertEl) {
                alertEl.style.display = 'block';
                alertEl.style.backgroundColor = '#FFEBEE';
                alertEl.style.border = '1px solid #FFCDD2';
                alertEl.style.color = '#C62828';
                alertEl.innerHTML = `<i class="fa-solid fa-circle-exclamation" style="margin-right: 6px;"></i> ${escapeHtml(err.message || 'Không thể lưu chi nhánh.')}`;
                alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            showToast(err.message || 'Không thể lưu chi nhánh.', 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk" style="margin-right: 4px;"></i><span>Lưu thông tin</span>';
            }
        }
    }

    async function toggleBranchStatus(branchId) {
        try {
            const branch = await ReveAdminAPI.getBranchById(branchId);
            if (!branch) {
                showToast(`Không tìm thấy chi nhánh ID "${branchId}".`, 'error');
                return;
            }

            const isCurrentlyActive = branch.status === 'ACTIVE';
            if (isCurrentlyActive) {
                const confirmed = await uiConfirm(
                    `Chi nhánh: ${branch.name} (${branch.code})\n\n` +
                    `LƯU Ý NGHIỆP VỤ:\n` +
                    `Khi chuyển sang trạng thái "Ngừng hoạt động", chi nhánh này sẽ KHÔNG THỂ tiếp nhận bất kỳ đơn hàng mới nào trên toàn hệ thống và tạm dừng phục vụ khách hàng.\n\n` +
                    `Bạn có chắc chắn muốn ngừng hoạt động chi nhánh này không?`,
                    { title: 'Xác nhận tạm ngừng hoạt động chi nhánh', confirmText: 'Ngừng hoạt động' }
                );
                if (!confirmed) return;
            }

            const result = await ReveAdminAPI.toggleBranchStatus(branchId);
            const b = result.branch;
            const statusText = b.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động';
            showToast(`Chi nhánh "${b.name}" đã chuyển sang trạng thái: ${statusText}.`, 'success');
            await loadBranchesView(false);
        } catch (err) {
            console.error('Lỗi đổi trạng thái chi nhánh:', err);
            showToast(err.message || 'Không thể thay đổi trạng thái chi nhánh.', 'error');
        }
    }

    async function promptDeleteBranch(branchId) {
        try {
            const branch = await ReveAdminAPI.getBranchById(branchId);
            if (!branch) {
                showToast(`Không tìm thấy chi nhánh ID "${branchId}".`, 'error');
                return;
            }

            openSafeDeleteFlow({
                entityType: 'BRANCH',
                id: branch.id,
                name: branch.name,
                onDeleteExecute: async () => {
                    await ReveAdminAPI.deleteBranch(branch.id);
                    showToast(`Đã xóa vĩnh viễn chi nhánh thử nghiệm "${branch.name}".`, 'success');
                    await loadBranchesView(false);
                    renderBranchOptions(state.currentMarket, state.currentBranch);
                },
                onDeactivateExecute: async () => {
                    await ReveAdminAPI.toggleBranchStatus(branch.id, 'INACTIVE');
                    showToast(`Đã chuyển chi nhánh "${branch.name}" sang "Ngừng hoạt động".`, 'success');
                    await loadBranchesView(false);
                }
            });
        } catch (err) {
            console.error('Lỗi kiểm tra xóa chi nhánh:', err);
            showToast(err.message || 'Lỗi khi kiểm tra điều kiện xóa chi nhánh.', 'error');
        }
    }

    async function exportBranchesExcel() {
        const btn = document.getElementById('btnExportBranchesExcel');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xuất...';
        }

        try {
            const filterInfo = {
                search: state.branchesFilterSearch,
                market: state.branchesFilterMarket,
                status: state.branchesFilterStatus
            };

            const list = state.lastBranchesResult?.allFiltered || null;
            const res = await ReveAdminAPI.exportBranchesExcel(list, filterInfo);
            showToast(`Đã xuất file Excel "${res.fileName}" thành công!`, 'success');
        } catch (err) {
            console.error('Lỗi xuất Excel chi nhánh:', err);
            showToast('Lỗi khi xuất file Excel: ' + (err.message || 'Lỗi không xác định'), 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-file-excel" style="color: #1D6F42; margin-right: 4px;"></i><span>Xuất Excel</span>';
            }
        }
    }

    window.ReveAdminApp = {
        loadEmployeesView,
        switchEmployeeTab,
        loadStaffTable,
        renderEmployeesTable,
        setEmployeePage,
        onEmployeeSearchInput,
        onEmployeeFilterChange,
        resetEmployeeFilters,
        openEmployeeModal,
        saveEmployee,
        openEmployeeDetailModal,
        switchEmployeeDetailTab,
        changeEmployeeDetailMonth,
        terminateEmployee,
        loadShiftsTable,
        changeShiftWeek,
        openAssignShiftModal,
        onShiftBranchChanged,
        saveShiftAssignment,
        loadAttendanceTable,
        resetAttFilters,
        openAdjustAttendanceModal,
        saveAttendanceAdjustment,
        exportEmployeesExcel,
        // FE-05S & FE-05S.1: Điều hướng 5 nhóm & phạm vi thị trường/chi nhánh
        toggleNavGroup,
        onMarketChange,
        onBranchChange,
        initGlobalScopeSelector,
        initNavGroups,
        updateHeaderScopeVisibility,
        SCOPE_FILTER_ENABLED_VIEWS,
        // FE-05I: Quản lý chi nhánh & điểm bán
        loadBranchesView,
        saveProductSku,
        editProductSkuRow,
        toggleProductSkuActive,
        resetProductSkuForm,
        onBranchSearchChange,
        onBranchFilterChange,
        resetBranchFilters,
        onBranchPageChange,
        onBranchPageSizeChange,
        openBranchDetailModal,
        switchBranchDetailTab,
        onBranchBizPeriodChange,
        openAddBranchModal,
        openEditBranchModal,
        onBranchFormDirty,
        closeBranchFormModal,
        switchBranchFormTab,
        onBranchFormMarketChange,
        onBranchFormWardChange,
        onBranchManagerChange,
        saveBranchForm,
        toggleBranchStatus,
        promptDeleteBranch,
        exportBranchesExcel,
        loadCombosView,
        openAddComboModal,
        switchComboModalTab,
        toggleRegionalPreview,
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
        toggleProductStatus,
        openAddProductModal,
        switchProductTab,
        goToProductsPage,
        openEditCategoryModal,
        promptDeleteCategory,
        openAddCategoryModal,
        openEditToppingModal,
        toggleToppingStatus,
        promptDeleteTopping,
        openAddToppingModal,
        exportProductsExcel,
        resetProductFilters,
        resetCategoryFilters,
        resetToppingFilters,
        calculateProductFormMargins,
        calculateToppingFormMargins,
        viewCustomerDetail,
        // FE-05D: Quản lý khách hàng
        loadCustomersView,
        loadCustomers,
        onCustomerPeriodChange,
        onCustomerSubPeriodChange,
        setCustomerModalOrdersPage,
        onCustomerLockReasonInput,
        onCustomerSearchInput,
        onCustomerFilterChange,
        resetCustomerFilters,
        changeCustomersPage,
        changeCustomersPageSize,
        openCustomerDetailModal,
        getCurrentDetailCustomerId: () => state.currentDetailCustomerId,
        switchCustomerDetailTab,
        openCustomerLockModal,
        confirmCustomerLockAction,
        exportCustomersExcel,
        // FE-05E: Quản lý Khuyến mãi, Flash Sale & Điểm thưởng
        loadPromotionsModule,
        switchPromotionTab,
        onPrimaryPromoActionClick,
        loadVouchersTab,
        renderPromotionsTable,
        renderPromoPagination,
        onPromoSearchInput,
        onPromoFilterChange,
        resetPromoFilters,
        changePromoPage,
        changePromoPageSize,
        openAddPromoModal,
        openEditPromoModal,
        onPromoTypeChange,
        handleSavePromotion,
        togglePromotionStatus,
        promptDeletePromotion,
        openPromoDetailModal,
        loadFlashSalesTab,
        renderFlashSalesTable,
        onFlashSaleSearchInput,
        onFlashSaleFilterChange,
        resetFlashSaleFilters,
        openAddFlashSaleModal,
        openEditFlashSaleModal,
        onFlashSaleProductChange,
        calcFlashSaleFromPrice,
        calcFlashSaleFromPercent,
        checkConflictWarning,
        openFlashSaleDetailModal,
        handleSaveFlashSale,
        toggleFlashSaleStatus,
        promptDeleteFlashSale,
        loadLoyaltyTab,
        updateLoyaltyHelperText,
        saveAdminLoyaltyConfig,
        openAddGiftModal,
        openEditGiftModal,
        openGiftDetailModal,
        handleSaveLoyaltyGift,
        toggleLoyaltyGiftStatus,
        promptDeleteLoyaltyGift,
        loadLoyaltyTransactions,
        onLoyaltyTxnSearchInput,
        onLoyaltyTxnFilterChange,
        resetLoyaltyTxnFilters,
        changeLoyaltyTxnPage,
        changeLoyaltyTxnPageSize,
        exportPromotionsExcel,
        quickAdjustStock,
        openModal,
        closeModal,
        cancelDeleteModal,
        loadOrders,
        loadProducts,
        loadCategories,
        loadToppings,
        loadInventory,
        loadInventoryModule,
        switchInventoryTab,
        onPrimaryInvActionClick,
        loadInventoryStockTab,
        setStockPage,
        onStockSearchInput,
        onStockFilterChange,
        resetStockFilters,
        loadInventoryReceiptsTab,
        setPoPage,
        onPoSearchInput,
        onPoFilterChange,
        resetPoFilters,
        openPoDetailModal,
        loadInventoryIssuesTab,
        setIssuesPage,
        onIssuesSearchInput,
        onIssuesFilterChange,
        resetIssuesFilters,
        loadInventoryTransfersTab,
        onTransferSearchInput,
        onTransferFilterChange,
        resetTransferFilters,
        openTransferModal,
        onTransferFromBranchChange,
        onTransferItemChange,
        submitStockTransfer,
        loadInventoryAuditsTab,
        loadInventoryBatchesTab,
        setBatchPage,
        onBatchSearchInput,
        onBatchFilterChange,
        resetBatchFilters,
        loadInventoryBomTab,
        setBomPage,
        onBomSearchInput,
        onBomFilterChange,
        resetBomFilters,
        openBomDetailModal,
        openItemDetailModal,
        openStockAdjustModal,
        openDisposeBatchModal,
        quickAdjustStock,
        handleStockAdjustment,
        exportInventoryExcel,
        exportSuppliersExcel,
        exportEmployeesExcel,
        exportPricingExcel,
        exportComparisonPricingExcel,
        exportHistoryPricingExcel,
        syncPricingToPos,
        resetPricingFilters,
        onPricingFilterChange,
        onPricingSearchInput,
        onPricingPageSizeChange,
        setPricingPage,
        switchPricingTab,
        loadPricingView,
        onCompareSearchInput,
        onCompareFilterChange,
        onHistorySearchInput,
        onHistoryFilterChange,
        resetHistoryFilters,
        setHistoryPage,
        openAdjustPriceModal,
        onAdjustItemSelectChange,
        calculatePriceMarginPreview,
        savePriceAdjustment,
        openEmployeeDetailModal,
        saveEmployee,
        openEmployeeModal,
        resetEmployeeFilters,
        onEmployeeFilterChange,
        onEmployeeSearchInput,
        setEmployeePage,
        loadShiftsTable,
        switchEmployeeTab,
        loadEmployeesView,
        loadCostsView,
        changeCostsFilters,
        switchCostsTab,
        toggleCostsExportMenu,
        drillDownBranchPnl,
        filterCostsExpenses,
        resetCostsExpenseFilters,
        onCostsExpensePageSizeChange,
        setCostsExpensePage,
        viewCostDetail,
        openAddExpenseModal,
        updateExpenseCostNature,
        saveNewExpense,
        exportCostsExcel,
        exportExpensesOnlyExcel,
        exportCogsExcel,
        filterProductMargins,
        onCogsFilterChange,
        setCogsPage,
        renderCostsBenchmark,
        createPoForSupplier,
        openSupplierDetailModal,
        saveSupplier,
        openSupplierModal,
        resetSupplierFilters,
        onSupplierFilterChange,
        onSupplierSearchInput,
        onSupplierPeriodChange,
        onSupplierSubPeriodChange,
        onSupplierPageSizeChange,
        onSupplierProvinceChange,
        setSupplierDetailPoPage,
        setSuppliersPage,
        loadSuppliersView,
        switchSupplierDetailTab,
        toggleSupplierStatus,
        deleteSupplier,
        filterSupplierPoHistory,
        editSupplierFromDetail,
        openPoDetailModal,
        openAuditDetailModal,
        confirmTransferReceipt,
        submitPurchaseOrder,
        calcPoFormTotal,
        onPoFormItemChange,
        openPurchaseOrderModal,
        openItemDetailModal,
        loadDashboard,
        goToPendingOrders,
        _getDefaultRoute: () => (window.ReveAdminAccess && state.accessCtx) ? (window.ReveAdminAccess.defaultRoute(state.accessCtx) || 'orders') : 'dashboard',
        setDashboardGranularity,
        switchDashProdTab,
        loadReports,
        switchReportsTab,
        toggleReportsExportMenu,
        renderReportsCatalogTab,
        onReportsSkuSearchInput,
        onReportsSkuSortChange,
        setReportsSkuPage,
        renderReportsDowChart,
        renderDssProductMatrix,
        renderDssTab,
        openDssDetailModal,
        exportDssExcel,
        runScenarioSimulation,
        resetScenarioSimulation,
        onSimScopeOrModeChange,
        syncBreakEvenFromBase,
        runBreakEvenCalc,
        exportScenarioExcel,
        exportReportsExcel,
        toggleDssRecommendation,
        loadSettings,
        resetUnsavedSettings,
        loadAccountsView,
        switchAccountsTab,
        filterAccountsTable,
        onAccountsFilterChange,
        onAccountsPageSizeChange,
        resetAccountsFilters,
        setAccountsPage,
        openAdminAccountModal,
        onAdminAccountKindChange,
        onAdminEmployeeSelectChange,
        onAdminFormRoleChange,
        addExtraRoleScopeRow,
        removeExtraRoleScopeRow,
        openAccountDetailModal,
        toggleAdminAccountLock,
        renderRbacMatrix,
        onRbacPermToggle,
        saveRbacChanges,
        cancelRbacChanges,
        exportRbacExcel,
        loadActivityLogsView,
        onAuditFilterChange,
        onAuditPageSizeChange,
        resetAuditFilters,
        setAuditPage,
        openAuditDetailModal,
        exportAuditLogsExcel,
        updateProductsStickyOffsets,
        updateProductModuleBadges,
formatNumberVi,
                formatPercentageVi,
        promptDeleteCombo,
        exportCombosExcel,
        resetComboFilters,
        changeCombosPage,
        changeCombosPageSize,
        createDatePicker: ReveAdminDatePicker.create,
        getProductEditor: () => productDescriptionEditor,
        getComboEditor: () => comboDescriptionEditor,
        getImageControllers: () => ({ product: productImageController, topping: toppingImageController, combo: comboImageController, comboSub: comboSubImageController })
    };

    
    // ========================================================
    // PHÂN HỆ CHI PHÍ & LỢI NHUẬN (P&L) (FE-05N)
    // ========================================================

    const costsState = {
        activeTab: 'overview',
        branchCode: 'ALL',
        periodKey: 'this_month',
        expensePage: 1,
        expensePageSize: 15,
        cogsPage: 1,
        cogsPageSize: 15,
        productCategory: 'ALL',
        productMarginGrade: 'ALL',
        productSearch: '',
        cachedPnlReport: null,
        cachedBenchmark: null
    };

    const _costsCharts = {
        overviewMix: null,
        trends: null,
        opexCat: null,
        cogsTop: null,
        benchmark: null
    };

    function _destroyCostsChart(key, canvasEl) {
        if (_costsCharts[key]) {
            try { _costsCharts[key].destroy(); } catch (_) { }
            _costsCharts[key] = null;
        }
        if (typeof Chart !== 'undefined' && typeof Chart.getChart === 'function' && canvasEl) {
            const existing = Chart.getChart(canvasEl);
            if (existing) {
                try { existing.destroy(); } catch (_) { }
            }
        }
    }

    function _formatDateVi(val) {
        if (!val) return '--';
        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
            const parts = val.slice(0, 10).split('-');
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return typeof formatDate === 'function' ? formatDate(val) : String(val);
    }

    function _formatMonthVi(val) {
        if (!val) return '--';
        if (typeof val === 'string' && /^\d{4}-\d{2}/.test(val)) {
            const parts = val.slice(0, 7).split('-');
            return `Tháng ${Number(parts[1])}/${parts[0]}`;
        }
        return String(val);
    }

    function toggleCostsExportMenu(forceState) {
        const menu = document.getElementById('costsExportDropdownMenu');
        if (!menu) return;
        const show = forceState !== undefined ? Boolean(forceState) : (menu.style.display === 'none' || !menu.style.display);
        menu.style.display = show ? 'block' : 'none';
    }

    if (typeof document !== 'undefined' && !window._costsExportOutsideBound) {
        window._costsExportOutsideBound = true;
        document.addEventListener('click', (ev) => {
            const wrap = ev.target?.closest?.('.costs-export-dropdown');
            if (!wrap) toggleCostsExportMenu(false);
        });
    }

    async function loadCostsView() {
        try {
            await ReveAdminAPI.ensureCostsLoaded();

            const bSelect = document.getElementById('costsBranchFilter');
            const pSelect = document.getElementById('costsPeriodFilter');
            const scopeHint = document.getElementById('costsScopeSyncHint');
            const scopeConstraint = ReveAdminAPI.getUserScopeConstraint();

            if (scopeConstraint.scopeType === 'BRANCH' && scopeConstraint.branchCode) {
                costsState.branchCode = scopeConstraint.branchCode;
                if (bSelect) { bSelect.value = scopeConstraint.branchCode; bSelect.disabled = true; }
                if (scopeHint) scopeHint.textContent = `Đang khóa phạm vi chi nhánh ${scopeConstraint.branchCode}`;
            } else if (scopeConstraint.scopeType === 'MARKET' && scopeConstraint.marketId) {
                const mVal = `MARKET:${scopeConstraint.marketId}`;
                const allowedPrefix = `${scopeConstraint.marketId}-`;
                if (costsState.branchCode === 'ALL' || (!costsState.branchCode.startsWith(allowedPrefix) && costsState.branchCode !== mVal)) {
                    costsState.branchCode = mVal;
                }
                if (bSelect) {
                    Array.from(bSelect.options).forEach(opt => {
                        const ok = opt.value === mVal || opt.value.startsWith(allowedPrefix);
                        opt.disabled = !ok;
                        opt.hidden = !ok;
                    });
                    bSelect.value = costsState.branchCode;
                    bSelect.disabled = false;
                }
                if (scopeHint) scopeHint.textContent = `Đang lọc theo thị trường được phân quyền (${scopeConstraint.marketId})`;
            } else {
                // Đồng bộ từ bộ lọc Header nếu đang chọn cụ thể
                if (state.currentBranch && state.currentBranch !== 'all') {
                    costsState.branchCode = state.currentBranch;
                } else if (state.currentMarket && state.currentMarket !== 'all') {
                    costsState.branchCode = `MARKET:${state.currentMarket}`;
                }
                if (bSelect) {
                    Array.from(bSelect.options).forEach(opt => {
                        opt.disabled = false;
                        opt.hidden = false;
                    });
                    bSelect.value = costsState.branchCode;
                    bSelect.disabled = false;
                }
                if (scopeHint) scopeHint.textContent = '';
            }
            if (pSelect) pSelect.value = costsState.periodKey;

            // Phân quyền nút thao tác (FE-ROLE-02 / FE-05N.1)
            const canCreate = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'COSTS', 'create');
            const canExport = !window.ReveAdminAccess || ReveAdminAccess.can(state.accessCtx, 'COSTS', 'export');
            const addBtn = document.getElementById('btnCostsAddExpense');
            const expBtn = document.getElementById('btnCostsExportMenu');
            const expExpensesBtn = document.getElementById('btnCostsExportExpenses');
            const expCogsBtn = document.getElementById('btnCostsExportCogs');
            const expSimBtn = document.getElementById('btnExportScenarioExcel');
            if (addBtn) addBtn.style.display = canCreate ? '' : 'none';
            if (expBtn) expBtn.style.display = canExport ? '' : 'none';
            if (expExpensesBtn) expExpensesBtn.style.display = canExport ? '' : 'none';
            if (expCogsBtn) expCogsBtn.style.display = canExport ? '' : 'none';
            if (expSimBtn) expSimBtn.style.display = canExport ? '' : 'none';

            await updateCostsKpisAndReport();
        } catch (err) {
            console.error('[FE-05N.1] Lỗi khi tải phân hệ Chi phí & Lợi nhuận:', err);
            showToast('Không thể tải dữ liệu chi phí: ' + err.message, 'error');
        }
    }

    async function changeCostsFilters() {
        const bSelect = document.getElementById('costsBranchFilter');
        const pSelect = document.getElementById('costsPeriodFilter');
        if (bSelect) costsState.branchCode = bSelect.value;
        if (pSelect) costsState.periodKey = pSelect.value;
        costsState.expensePage = 1;

        await updateCostsKpisAndReport();
    }

    async function updateCostsKpisAndReport() {
        try {
            const report = await ReveAdminAPI.getPnlReport(costsState.branchCode, costsState.periodKey);
            costsState.cachedPnlReport = report;

            const anchorEl = document.getElementById('costsAnchorDateLabel');
            if (anchorEl) {
                const anchorStr = report.anchor_date ? _formatDateVi(report.anchor_date) : '30/11/2026';
                anchorEl.textContent = `Ngày chốt số liệu: ${anchorStr} · ${report.scope_name || 'Toàn chuỗi'}`;
            }

            // 1. Cập nhật 4 thẻ KPI đầu trang
            const kpiNetRev = document.getElementById('costsKpiNetRevenue');
            const kpiSubRev = document.getElementById('costsKpiSubRevenue');
            const kpiGrossProfit = document.getElementById('costsKpiGrossProfit');
            const kpiSubGrossMargin = document.getElementById('costsKpiSubGrossMargin');
            const kpiCogsEl = document.getElementById('costsKpiCogs');
            const kpiOpex = document.getElementById('costsKpiOpex');
            const kpiSubOpex = document.getElementById('costsKpiSubOpex');
            const kpiProfit = document.getElementById('costsKpiOperatingProfit');
            const kpiSubProfit = document.getElementById('costsKpiSubProfit');

            if (kpiNetRev) kpiNetRev.textContent = formatCurrency(report.net_revenue || 0);
            if (kpiSubRev) {
                if (report.completed_orders > 0) {
                    kpiSubRev.textContent = `${Number(report.completed_orders).toLocaleString('vi-VN')} đơn | TB/đơn: ${formatCurrency(report.aov || 0)}`;
                } else {
                    kpiSubRev.textContent = costsState.branchCode === 'HQ'
                        ? 'Đơn vị Hội sở không phát sinh doanh thu bán lẻ'
                        : '0 đơn hàng hoàn thành trong kỳ';
                }
            }

            const cogsPctVal = report.net_revenue > 0 ? ((report.cogs / report.net_revenue) * 100) : 0;
            if (kpiGrossProfit) kpiGrossProfit.textContent = formatCurrency(report.gross_profit || 0);
            if (kpiSubGrossMargin) {
                kpiSubGrossMargin.textContent = `Biên gộp: ${formatPercentageVi(report.gross_margin_pct || 0)} (Mục tiêu >= 65%)`;
            }
            if (kpiCogsEl) {
                kpiCogsEl.textContent = `Giá vốn: ${formatCurrency(report.cogs || 0)} (${formatPercentageVi(cogsPctVal)})`;
            }

            if (kpiOpex) kpiOpex.textContent = formatCurrency(report.total_opex || 0);
            if (kpiSubOpex) {
                kpiSubOpex.textContent = report.net_revenue > 0
                    ? `Tỷ lệ chi phí: ${formatPercentageVi(report.opex_ratio_pct || 0)} doanh thu thuần`
                    : 'Chi phí vận hành phát sinh trong kỳ';
            }

            if (kpiProfit) {
                kpiProfit.textContent = formatCurrency(report.profit_after_opex || 0);
                kpiProfit.style.color = (report.profit_after_opex || 0) < 0 ? '#C62828' : '#2E7D32';
            }
            if (kpiSubProfit) {
                kpiSubProfit.textContent = report.net_revenue > 0
                    ? `Biên LN sau CPVH: ${formatPercentageVi(report.operating_margin_pct || 0)} · ${report.health_status || 'Ổn định'}`
                    : (report.health_status || 'Chi phí khối quản trị');
            }

            // Cập nhật 4 KPI ở Tab 2 (Chi phí vận hành)
            const oCat = report.opex_by_category || {};
            const rentVal = oCat['RENT'] || 0;
            const laborVal = oCat['LABOR'] || 0;
            const otherOpexVal = (report.total_opex || 0) - (rentVal + laborVal);

            setElText('opexKpiTotal', formatCurrency(report.total_opex || 0));
            setElText('opexKpiRent', formatCurrency(rentVal));
            setElText('opexKpiLabor', formatCurrency(laborVal));
            setElText('opexKpiOther', formatCurrency(otherOpexVal));
            if (report.net_revenue > 0) {
                setElText('opexKpiTotalSub', `${formatPercentageVi(report.opex_ratio_pct || 0)} doanh thu thuần`);
                setElText('opexKpiRentSub', `${formatPercentageVi((rentVal / report.net_revenue) * 100)} doanh thu (Định mức <= 15%)`);
                setElText('opexKpiLaborSub', `${formatPercentageVi((laborVal / report.net_revenue) * 100)} doanh thu (Định mức <= 16%)`);
            } else {
                setElText('opexKpiTotalSub', 'Chi phí phát sinh tại đơn vị');
                setElText('opexKpiRentSub', 'Không phát sinh thuê mặt bằng bán lẻ');
                setElText('opexKpiLaborSub', 'Quỹ lương khối văn phòng');
            }

            // Cập nhật 4 KPI ở Tab 3 (Giá vốn)
            setElText('cogsKpiTotal', formatCurrency(report.cogs || 0));
            const cogsRatioNum = report.net_revenue > 0 ? ((report.cogs / report.net_revenue) * 100) : 0;
            setElText('cogsKpiRatio', report.net_revenue > 0 ? formatPercentageVi(cogsRatioNum) : '—');
            setElText('cogsKpiRatioSub', 'Định mức F&B <= 32,0%');
            setElText('cogsKpiGrossProfit', formatCurrency(report.gross_profit || 0));
            const gmRatioNum = report.net_revenue > 0 ? ((report.gross_profit / report.net_revenue) * 100) : 0;
            setElText('cogsKpiGrossMargin', report.net_revenue > 0 ? formatPercentageVi(gmRatioNum) : '—');

            // 2. Render nội dung theo Tab đang chọn
            if (costsState.activeTab === 'overview') {
                await renderCostsOverview(report);
            } else if (costsState.activeTab === 'expenses') {
                await renderCostsExpenses();
            } else if (costsState.activeTab === 'cogs') {
                await renderProductMargins();
            } else if (costsState.activeTab === 'benchmark') {
                await renderCostsBenchmark();
            }
        } catch (err) {
            console.error('[FE-05N.1] updateCostsKpisAndReport error:', err);
        }
    }

    function switchCostsTab(tabKey) {
        costsState.activeTab = tabKey;

        const allTabs = ['overview', 'expenses', 'cogs', 'benchmark', 'simulator'];
        allTabs.forEach(k => {
            const btn = document.getElementById(`costsTabBtn-${k}`);
            const pane = document.getElementById(`costsTabContent-${k}`);
            if (btn) btn.classList.toggle('active', k === tabKey);
            if (pane) {
                pane.classList.toggle('active', k === tabKey);
                pane.style.display = k === tabKey ? 'block' : 'none';
            }
        });

        if (tabKey === 'overview') {
            if (costsState.cachedPnlReport) renderCostsOverview(costsState.cachedPnlReport);
            else updateCostsKpisAndReport();
        } else if (tabKey === 'expenses') {
            renderCostsExpenses();
        } else if (tabKey === 'cogs') {
            renderProductMargins();
        } else if (tabKey === 'benchmark') {
            renderCostsBenchmark();
        } else if (tabKey === 'simulator') {
            onSimScopeOrModeChange();
            syncBreakEvenFromBase(true).then(() => runBreakEvenCalc());
        }
    }

    async function renderCostsOverview(report) {
        if (!report) return;
        renderCostsPnl(report);
        renderCostsOverviewMixChart(report);
        await renderCostsVariance();
        await renderCostsTrends();
    }

    function renderCostsOverviewMixChart(report) {
        const canvas = document.getElementById('chartCostsOverviewMix');
        if (!canvas || typeof Chart === 'undefined' || !report) return;
        _destroyCostsChart('overviewMix', canvas);

        const oCat = report.opex_by_category || {};
        const cogs = Math.max(0, report.cogs || 0);
        const rent = Math.max(0, oCat['RENT'] || 0);
        const labor = Math.max(0, oCat['LABOR'] || 0);
        const otherOpex = Math.max(0, (report.total_opex || 0) - rent - labor);
        const profit = Math.max(0, report.profit_after_opex || 0);
        const total = cogs + rent + labor + otherOpex + profit;
        if (total <= 0) return;

        _costsCharts.overviewMix = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Giá vốn hàng bán', 'Thuê mặt bằng', 'Nhân sự cửa hàng', 'Vận hành khác', 'Lợi nhuận sau CPVH'],
                datasets: [{
                    data: [cogs, rent, labor, otherOpex, profit],
                    backgroundColor: ['#C2410C', '#D97706', '#2563EB', '#7C3AED', '#2E7D32'],
                    borderWidth: 2,
                    borderColor: '#FFFFFF'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '58%',
                plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed || 0;
                                const pct = ((val / total) * 100);
                                return `${ctx.label}: ${formatCurrency(val)} (${formatPercentageVi(pct)})`;
                            }
                        }
                    }
                }
            }
        });
    }

    function renderCostsPnl(report) {
        const scopeEl = document.getElementById('costsPnlReportScope');
        const badgeEl = document.getElementById('costsPnlStatusBadge');
        if (scopeEl) {
            scopeEl.textContent = `Đơn vị: ${report.scope_name || 'Toàn chuỗi'} | Kỳ hạch toán: ${report.period_label || 'Tháng 11/2026'}`;
        }
        if (badgeEl) {
            badgeEl.textContent = report.health_status || 'Ổn định';
            if (report.health_badge === 'danger' || (report.profit_after_opex || 0) < 0) {
                badgeEl.style.backgroundColor = '#FFEBEE';
                badgeEl.style.color = '#C62828';
            } else if (report.health_badge === 'warning') {
                badgeEl.style.backgroundColor = '#FFF8E1';
                badgeEl.style.color = '#F57C00';
            } else {
                badgeEl.style.backgroundColor = '#E8F5E9';
                badgeEl.style.color = '#2E7D32';
            }
        }

        const hasRev = (report.net_revenue || 0) > 0;
        const netRev = hasRev ? report.net_revenue : 1;
        const pctOfRev = (v) => hasRev ? formatPercentageVi((v / netRev) * 100) : '—';

        const cBreak = report.cogs_breakdown || {
            tea_coffee: Math.round((report.cogs || 0) * 0.42),
            milk_dairy: Math.round((report.cogs || 0) * 0.26),
            syrup_flavor: Math.round((report.cogs || 0) * 0.14),
            toppings: Math.round((report.cogs || 0) * 0.10),
            packaging: Math.round((report.cogs || 0) * 0.08)
        };
        const oCat = report.opex_by_category || {};
        const refunded = Number(report.refunded_amount || 0);
        const vatTax = Number(report.vat_and_tax_adj || 0);

        const tableBody = document.getElementById('costsPnlTableBody');
        if (!tableBody) return;

        const rows = [
            { label: 'I. DOANH THU & GIẢM TRỪ BÁN HÀNG', isHeader: true },
            { label: '1. Doanh thu bán hàng gộp (giá niêm yết)', val: report.gross_sales || 0, pct: pctOfRev(report.gross_sales || 0), note: 'Tổng giá trị đơn hàng trước giảm trừ' },
            { label: '2. Giảm giá, Voucher & Khuyến mãi', val: -(report.discount_amount || 0), pct: pctOfRev(report.discount_amount || 0), note: 'Chiết khấu chương trình bán lẻ' },
            { label: '3. Hoàn tiền & đơn hủy sau thanh toán', val: -refunded, pct: pctOfRev(refunded), note: 'Đối soát giao dịch hoàn trả' },
            { label: '4. Thuế GTGT tách khỏi giá niêm yết', val: -vatTax, pct: pctOfRev(vatTax), note: 'Quy đổi từ giá gồm thuế sang doanh thu thuần' },
            { label: '5. DOANH THU THUẦN (1 - 2 - 3 - 4)', val: report.net_revenue || 0, pct: hasRev ? formatPercentageVi(100) : '—', note: 'Doanh thu thực nhận tính biên lợi nhuận', isHighlight: true, color: '#1565C0', bg: '#F0F7FF' },
            { label: 'II. GIÁ VỐN HÀNG BÁN', isHeader: true },
            { label: '6. Nguyên liệu Cà phê & Trà (ước tính 42%)', val: cBreak.tea_coffee, pct: pctOfRev(cBreak.tea_coffee), note: 'Phân bổ ước tính theo cơ cấu F&B' },
            { label: '7. Sữa tươi, sữa đặc & kem béo (ước tính 26%)', val: cBreak.milk_dairy, pct: pctOfRev(cBreak.milk_dairy), note: 'Phân bổ ước tính theo cơ cấu F&B' },
            { label: '8. Siro, puree hoa quả & sốt (ước tính 14%)', val: cBreak.syrup_flavor, pct: pctOfRev(cBreak.syrup_flavor), note: 'Phân bổ ước tính theo cơ cấu F&B' },
            { label: '9. Topping trân châu, thạch & hạt (ước tính 10%)', val: cBreak.toppings, pct: pctOfRev(cBreak.toppings), note: 'Phân bổ ước tính theo cơ cấu F&B' },
            { label: '10. Bao bì, ly giấy/nhựa & túi mang đi (ước tính 8%)', val: cBreak.packaging, pct: pctOfRev(cBreak.packaging), note: 'Phân bổ ước tính theo cơ cấu F&B' },
            { label: 'TỔNG GIÁ VỐN HÀNG BÁN', val: report.cogs || 0, pct: pctOfRev(report.cogs || 0), note: 'Định mức F&B <= 32,0%', isHighlight: true, color: '#C2410C', bg: '#FFF9F5' },
            { label: 'III. LỢI NHUẬN GỘP (DOANH THU THUẦN - GIÁ VỐN)', val: report.gross_profit || 0, pct: hasRev ? formatPercentageVi(report.gross_margin_pct || 0) : '—', note: 'Biên lợi nhuận gộp mục tiêu >= 65,0%', isHighlight: true, color: '#00796B', bg: '#F2FAF8' },
            { label: 'IV. CHI PHÍ HOẠT ĐỘNG VẬN HÀNH', isHeader: true },
            { label: '11. Thuê mặt bằng điểm bán', val: oCat['RENT'] || 0, pct: pctOfRev(oCat['RENT'] || 0), note: 'Định mức <= 15,0%' },
            { label: '12. Nhân sự & quỹ lương cửa hàng', val: oCat['LABOR'] || 0, pct: pctOfRev(oCat['LABOR'] || 0), note: 'Định mức <= 16,0%' },
            { label: '13. Điện sinh hoạt, nước & internet', val: oCat['UTILITIES'] || 0, pct: pctOfRev(oCat['UTILITIES'] || 0), note: 'Định mức <= 4,0%' },
            { label: '14. Khấu hao máy móc thiết bị & nội thất', val: oCat['DEPRECIATION'] || 0, pct: pctOfRev(oCat['DEPRECIATION'] || 0), note: 'Khấu hao định kỳ theo tháng' },
            { label: '15. Bảo trì máy pha & cơ sở vật chất', val: oCat['MAINTENANCE'] || 0, pct: pctOfRev(oCat['MAINTENANCE'] || 0), note: 'Bảo dưỡng thiết bị định kỳ' },
            { label: '16. Tiếp thị & quảng cáo chiến dịch', val: oCat['MARKETING'] || 0, pct: pctOfRev(oCat['MARKETING'] || 0), note: 'Truyền thông & quảng bá' },
            { label: '17. Quản lý chung & hạ tầng phần mềm', val: oCat['ADMIN'] || 0, pct: pctOfRev(oCat['ADMIN'] || 0), note: 'Phần mềm bán hàng & quản trị Hội sở' },
            { label: 'TỔNG CHI PHÍ VẬN HÀNH', val: report.total_opex || 0, pct: hasRev ? formatPercentageVi(report.opex_ratio_pct || 0) : '—', note: 'Tỷ lệ chi phí vận hành / doanh thu', isHighlight: true, color: '#B91C1C', bg: '#FFF5F5' },
            { label: 'V. LỢI NHUẬN SAU CHI PHÍ VẬN HÀNH', val: report.profit_after_opex || 0, pct: hasRev ? formatPercentageVi(report.operating_margin_pct || 0) : '—', note: report.health_status || 'Hiệu quả', isHighlight: true, color: (report.profit_after_opex || 0) < 0 ? '#C62828' : '#2E7D32', bg: '#F1F9F4' }
        ];

        tableBody.innerHTML = rows.map(r => {
            if (r.isHeader) {
                return `
                    <tr style="background-color: #F4EFEB; font-weight: 700; color: #2C1810;">
                        <td colspan="4" style="padding: 9px 14px; font-size: 12.5px;">${r.label}</td>
                    </tr>
                `;
            }
            const styleBg = r.bg ? `background-color: ${r.bg};` : '';
            const styleColor = r.color ? `color: ${r.color};` : 'color: #2C1810;';
            const styleBold = r.isHighlight ? 'font-weight: 700;' : 'font-weight: 500;';
            return `
                <tr style="${styleBg}">
                    <td style="padding: 8px 14px; ${styleBold} ${styleColor}">
                        ${r.isHighlight ? '<i class="fa-solid fa-caret-right" style="margin-right: 6px; font-size: 11px;"></i>' : ''}
                        ${r.label}
                    </td>
                    <td style="padding: 8px 14px; text-align: right; ${styleBold} ${styleColor}">${formatCurrency(r.val || 0)}</td>
                    <td style="padding: 8px 14px; text-align: right; ${styleBold}">${r.pct}</td>
                    <td style="padding: 8px 14px; text-align: center; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${r.note}</td>
                </tr>
            `;
        }).join('');

        // Cơ cấu chi phí tách bạch (không gộp Bảo trì/Tiếp thị/Quản lý vào Điện nước & Khấu hao)
        const barsContainer = document.getElementById('costsStructureBars');
        if (barsContainer) {
            const cogsPct = hasRev ? (report.cogs / netRev) * 100 : 0;
            const rentPct = hasRev ? ((oCat['RENT'] || 0) / netRev) * 100 : 0;
            const laborPct = hasRev ? ((oCat['LABOR'] || 0) / netRev) * 100 : 0;
            const utilDeprPct = hasRev ? (((oCat['UTILITIES'] || 0) + (oCat['DEPRECIATION'] || 0)) / netRev) * 100 : 0;
            const mgmtMktPct = hasRev ? (((oCat['MAINTENANCE'] || 0) + (oCat['MARKETING'] || 0) + (oCat['ADMIN'] || 0)) / netRev) * 100 : 0;
            const profitPct = hasRev ? (report.operating_margin_pct || 0) : 0;

            const makeBar = (label, pct, color) => `
                <div>
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                        <span>${label}:</span>
                        <strong>${hasRev ? formatPercentageVi(pct) : '—'}</strong>
                    </div>
                    <div style="height: 8px; background: #E0E0E0; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${Math.max(0, Math.min(pct, 100))}%; height: 100%; background: ${color};"></div>
                    </div>
                </div>
            `;

            barsContainer.innerHTML = [
                makeBar('Giá vốn hàng bán (Định mức <= 32%)', cogsPct, '#C2410C'),
                makeBar('Thuê mặt bằng (Định mức <= 15%)', rentPct, '#D97706'),
                makeBar('Nhân sự cửa hàng (Định mức <= 16%)', laborPct, '#2563EB'),
                makeBar('Điện nước & Khấu hao thiết bị (Định mức <= 8%)', utilDeprPct, '#7C3AED'),
                makeBar('Bảo trì, Tiếp thị & Quản lý chung', mgmtMktPct, '#64748B'),
                `<div style="padding-top: 4px; border-top: 1px dashed #E0E0E0;">
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                        <span style="font-weight: 700; color: ${profitPct < 0 ? '#C62828' : '#2E7D32'};">Tỷ suất lợi nhuận sau CPVH:</span>
                        <strong style="color: ${profitPct < 0 ? '#C62828' : '#2E7D32'};">${hasRev ? formatPercentageVi(profitPct) : '—'}</strong>
                    </div>
                    <div style="height: 10px; background: #E0E0E0; border-radius: 5px; overflow: hidden;">
                        <div style="width: ${Math.max(0, Math.min(profitPct * 4, 100))}%; height: 100%; background: ${profitPct < 0 ? '#C62828' : '#2E7D32'};"></div>
                    </div>
                </div>`
            ].join('');
        }

        const bEven = report.break_even || {};
        setElText('costsBreakEvenAssumptionNote', bEven.assumption || 'Giả định 85% chi phí vận hành là định phí trong ngắn hạn.');
        setElText('costsBreakEvenRevenue', bEven.break_even_revenue != null ? formatCurrency(bEven.break_even_revenue) : '—');
        setElText('costsBreakEvenCups', bEven.break_even_cups != null ? `${Number(bEven.break_even_cups).toLocaleString('vi-VN')} ly / tháng` : '—');
        setElText('costsBreakEvenAov', report.aov ? formatCurrency(report.aov) : '—');
        const safeEl = document.getElementById('costsSafetyMargin');
        if (safeEl) {
            if (bEven.safety_margin_pct != null && hasRev) {
                const sign = bEven.safety_margin_pct >= 0 ? '+' : '';
                safeEl.textContent = `${sign}${formatPercentageVi(bEven.safety_margin_pct)}`;
                safeEl.style.color = bEven.safety_margin_pct < 0 ? '#C62828' : '#2E7D32';
            } else {
                safeEl.textContent = '—';
                safeEl.style.color = '#7A6E65';
            }
        }
    }

    async function renderCostsVariance() {
        const box = document.getElementById('costsVarianceBox');
        if (!box) return;

        try {
            const variations = await ReveAdminAPI.getPeriodVariations();
            if (!variations || !variations.net_revenue) {
                box.innerHTML = '<span style="color: #7A6E65;">Chưa có dữ liệu biến động kỳ trước.</span>';
                return;
            }

            const formatDelta = (v, isGoodWhenPositive = true) => {
                if (!v) return '—';
                const delta = v.diff != null ? v.diff : (v.delta != null ? v.delta : 0);
                const pct = v.diff_pct != null ? v.diff_pct : (v.pct != null ? v.pct : 0);
                const isPos = delta >= 0;
                const isGood = isGoodWhenPositive ? isPos : !isPos;
                const icon = isPos ? 'fa-arrow-up' : 'fa-arrow-down';
                const color = isGood ? '#2E7D32' : '#C62828';
                const sign = isPos ? '+' : '';
                return `<span style="color: ${color}; font-weight: 600;"><i class="fa-solid ${icon}" style="font-size: 10px; margin-right: 3px;"></i>${sign}${formatPercentageVi(pct)} (${formatCurrency(delta)})</span>`;
            };

            box.innerHTML = `
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Doanh thu thuần:</span>
                    ${formatDelta(variations.net_revenue, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Giá vốn hàng bán:</span>
                    ${formatDelta(variations.cogs, false)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Lợi nhuận gộp:</span>
                    ${formatDelta(variations.gross_profit, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Chi phí vận hành:</span>
                    ${formatDelta(variations.opex, false)}
                </div>
                <div style="display: flex; justify-content: space-between; padding-top: 2px;">
                    <span style="color: #2E7D32; font-weight: 700;">Lợi nhuận sau CPVH:</span>
                    ${formatDelta(variations.profit_after_opex, true)}
                </div>
            `;
        } catch (e) {
            console.warn('[FE-05N.1] Could not render variance box:', e);
        }
    }

    async function renderCostsTrends() {
        const canvas = document.getElementById('chartCostsTrends');
        const trendEl = document.getElementById('costsHistoricalTrendBars');
        try {
            const allTrends = await ReveAdminAPI.getFinancialTrends();
            if (!allTrends || allTrends.length === 0) {
                if (trendEl) trendEl.innerHTML = '<span style="color: #7A6E65;">Chưa có dữ liệu xu hướng.</span>';
                return;
            }
            const limitMonths = Number(document.getElementById('costsTrendMonthsSelect')?.value || 6);
            const trends = allTrends.slice(-limitMonths);

            if (canvas && typeof Chart !== 'undefined') {
                _destroyCostsChart('trends', canvas);
                const labels = trends.map(t => t.month || t.label || 'Tháng');
                const revs = trends.map(t => t.net_revenue || 0);
                const profits = trends.map(t => t.profit != null ? t.profit : (t.profit_after_opex || 0));
                const margins = trends.map(t => Number(t.margin_pct || 0));

                _costsCharts.trends = new Chart(canvas.getContext('2d'), {
                    type: 'bar',
                    data: {
                        labels,
                        datasets: [
                            {
                                label: 'Doanh thu thuần',
                                data: revs,
                                backgroundColor: 'rgba(21, 101, 192, 0.78)',
                                borderRadius: 4,
                                yAxisID: 'y'
                            },
                            {
                                label: 'Lợi nhuận sau CPVH',
                                data: profits,
                                backgroundColor: 'rgba(46, 125, 50, 0.85)',
                                borderRadius: 4,
                                yAxisID: 'y'
                            },
                            {
                                label: 'Biên lợi nhuận (%)',
                                data: margins,
                                type: 'line',
                                borderColor: '#B45309',
                                backgroundColor: '#B45309',
                                borderWidth: 2,
                                tension: 0.25,
                                pointRadius: 4,
                                yAxisID: 'y1'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: 'top', labels: { boxWidth: 11, font: { size: 11 } } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => ctx.dataset.yAxisID === 'y1'
                                        ? `${ctx.dataset.label}: ${formatPercentageVi(ctx.parsed.y || 0)}`
                                        : `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y || 0)}`
                                }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                position: 'left',
                                ticks: {
                                    font: { size: 10 },
                                    callback: (v) => `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                                }
                            },
                            y1: {
                                beginAtZero: true,
                                position: 'right',
                                grid: { drawOnChartArea: false },
                                ticks: {
                                    font: { size: 10 },
                                    callback: (v) => `${v}%`
                                }
                            }
                        }
                    }
                });
                if (trendEl) trendEl.innerHTML = '';
            }
        } catch (e) {
            console.warn('[FE-05N.1] Could not render trends:', e);
        }
    }

    // ========================================================
    // TAB 2: CHI PHÍ VẬN HÀNH
    // ========================================================
    async function filterCostsExpenses() {
        costsState.expensePage = 1;
        await renderCostsExpenses();
    }

    async function resetCostsExpenseFilters() {
        const qInput = document.getElementById('costsExpenseSearch');
        const cSelect = document.getElementById('costsExpenseCategoryFilter');
        const nSelect = document.getElementById('costsExpenseNatureFilter');
        if (qInput) qInput.value = '';
        if (cSelect) cSelect.value = 'ALL';
        if (nSelect) nSelect.value = 'ALL';
        costsState.expensePage = 1;
        await renderCostsExpenses();
    }

    async function onCostsExpensePageSizeChange(val) {
        costsState.expensePageSize = Math.max(5, Number(val) || 15);
        costsState.expensePage = 1;
        await renderCostsExpenses();
    }

    async function setCostsExpensePage(p) {
        costsState.expensePage = p;
        await renderCostsExpenses();
    }

    function renderCostsOpexCategoriesChart(report) {
        const canvas = document.getElementById('chartCostsOpexCategories');
        if (!canvas || typeof Chart === 'undefined' || !report) return;
        _destroyCostsChart('opexCat', canvas);

        const oCat = report.opex_by_category || {};
        const items = [
            { label: 'Nhân sự cửa hàng', val: oCat['LABOR'] || 0, color: '#2563EB' },
            { label: 'Thuê mặt bằng', val: oCat['RENT'] || 0, color: '#D97706' },
            { label: 'Quản lý chung', val: oCat['ADMIN'] || 0, color: '#64748B' },
            { label: 'Tiếp thị & Quảng cáo', val: oCat['MARKETING'] || 0, color: '#DB2777' },
            { label: 'Điện nước & Internet', val: oCat['UTILITIES'] || 0, color: '#7C3AED' },
            { label: 'Khấu hao thiết bị', val: oCat['DEPRECIATION'] || 0, color: '#0891B2' },
            { label: 'Bảo trì cơ sở vật chất', val: oCat['MAINTENANCE'] || 0, color: '#059669' }
        ].filter(i => i.val > 0).sort((a, b) => b.val - a.val);

        if (items.length === 0) return;

        _costsCharts.opexCat = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: items.map(i => i.label),
                datasets: [{
                    label: 'Chi phí vận hành',
                    data: items.map(i => i.val),
                    backgroundColor: items.map(i => i.color),
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${formatCurrency(ctx.parsed.x || 0)}`
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            font: { size: 10 },
                            callback: (v) => `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                        }
                    },
                    y: { ticks: { font: { size: 11 } } }
                }
            }
        });
    }

    async function renderCostsExpenses() {
        const qInput = document.getElementById('costsExpenseSearch');
        const cSelect = document.getElementById('costsExpenseCategoryFilter');
        const nSelect = document.getElementById('costsExpenseNatureFilter');
        const sizeSelect = document.getElementById('costsExpensePageSize');
        if (sizeSelect && Number(sizeSelect.value) !== costsState.expensePageSize) {
            sizeSelect.value = String(costsState.expensePageSize);
        }

        if (costsState.cachedPnlReport) {
            renderCostsOpexCategoriesChart(costsState.cachedPnlReport);
        }

        const filters = {
            branchCode: costsState.branchCode,
            periodKey: costsState.periodKey,
            categoryCode: cSelect ? cSelect.value : 'ALL',
            costNature: nSelect ? nSelect.value : 'ALL',
            search: qInput ? qInput.value : '',
            page: costsState.expensePage,
            pageSize: costsState.expensePageSize
        };

        const result = await ReveAdminAPI.getOperatingExpenses(filters);
        const tbody = document.getElementById('costsExpensesTableBody');
        const countLbl = document.getElementById('costsExpenseCountLabel');
        const pagInfo = document.getElementById('costsExpensePaginationInfo');
        const pagCtrl = document.getElementById('costsExpensePaginationControls');

        if (countLbl) countLbl.textContent = `Hiển thị: ${result.total.toLocaleString('vi-VN')} phiếu | Tổng chi: ${formatCurrency(result.totalAmount)}`;

        if (pagInfo) {
            pagInfo.textContent = `Trang ${result.page} / ${result.totalPages} (Tổng số ${result.total} phiếu chi)`;
        }

        if (pagCtrl) {
            let ctrlHtml = '';
            if (result.page > 1) {
                ctrlHtml += `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setCostsExpensePage(${result.page - 1})"><i class="fa-solid fa-chevron-left"></i></button>`;
            }
            ctrlHtml += `<span style="padding: 4px 8px; font-size: 12px; font-weight: 600;">Trang ${result.page}</span>`;
            if (result.page < result.totalPages) {
                ctrlHtml += `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setCostsExpensePage(${result.page + 1})"><i class="fa-solid fa-chevron-right"></i></button>`;
            }
            pagCtrl.innerHTML = ctrlHtml;
        }

        if (!tbody) return;

        if (result.data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align: center; padding: 32px 14px; color: var(--color-text-subtle, #7A6E65);">
                        <i class="fa-solid fa-receipt" style="font-size: 28px; margin-bottom: 8px; display: block; opacity: 0.5;"></i>
                        Không tìm thấy phiếu chi phí nào phù hợp với bộ lọc hiện tại.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = result.data.map(e => {
            const isHQ = e.cost_nature === 'OPERATING_OVERHEAD' || !e.branch_id;
            const natureBadge = isHQ
                ? '<span class="badge-status" style="background-color: #EDE7F6; color: #512DA8; font-size: 11px; white-space: nowrap;">Chung Hội sở</span>'
                : '<span class="badge-status" style="background-color: #E3F2FD; color: #1565C0; font-size: 11px; white-space: nowrap;">Trực tiếp cửa hàng</span>';

            return `
                <tr>
                    <td style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E); white-space: nowrap;">
                        ${escapeHtml(e.expense_code || '')}
                    </td>
                    <td style="font-size: 12px; color: #616161; white-space: nowrap;">${_formatDateVi(e.incurred_date)}</td>
                    <td>
                        <strong style="font-size: 12.5px; color: #2C1810;">${escapeHtml(e.branch_name || 'Hội sở')}</strong>
                    </td>
                    <td>
                        <span style="font-weight: 600; color: #2C1810;">${escapeHtml(e.category_name || '')}</span>
                    </td>
                    <td style="text-align: center;">${natureBadge}</td>
                    <td style="text-align: right; font-weight: 700; color: #B91C1C; font-size: 13px; white-space: nowrap;">${formatCurrency(e.amount)}</td>
                    <td style="text-align: center;">
                        <span class="badge-status badge-completed" style="font-size: 11px; padding: 3px 8px; white-space: nowrap;">Đã duyệt</span>
                    </td>
                    <td style="font-size: 12px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(e.description || '')}">
                        ${escapeHtml(e.description || '')}
                    </td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-table-action" title="Xem chi tiết phiếu chi" onclick="ReveAdminApp.viewCostDetail('${e.id}')">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // ========================================================
    // TAB 3: GIÁ VỐN & BIÊN LỢI NHUẬN SẢN PHẨM
    // ========================================================
    async function filterProductMargins() {
        costsState.cogsPage = 1;
        await renderProductMargins();
    }

    async function onCogsFilterChange() {
        costsState.cogsPage = 1;
        await renderProductMargins();
    }

    async function setCogsPage(p) {
        costsState.cogsPage = p;
        await renderProductMargins();
    }

    function renderCogsTopProductsChart(items) {
        const canvas = document.getElementById('chartCogsTopProducts');
        if (!canvas || typeof Chart === 'undefined') return;
        _destroyCostsChart('cogsTop', canvas);

        const mode = document.getElementById('cogsChartMetricSelect')?.value || 'cogs_ratio_desc';
        const modeConfigs = {
            cogs_ratio_desc: { field: 'cogs_ratio_pct', label: 'Tỷ lệ giá vốn (%)', isPct: true, asc: false, color: 'rgba(194, 65, 12, 0.82)' },
            profit_desc: { field: 'gross_profit', label: 'Lợi nhuận gộp (đ)', isPct: false, asc: false, color: 'rgba(46, 125, 50, 0.82)' },
            margin_asc: { field: 'gross_margin_pct', label: 'Biên lợi nhuận gộp (%)', isPct: true, asc: true, color: 'rgba(0, 121, 107, 0.82)' }
        };
        const cfg = modeConfigs[mode] || modeConfigs.cogs_ratio_desc;
        const valOf = p => {
            if (p[cfg.field] !== undefined && p[cfg.field] !== null) return Number(p[cfg.field]);
            if (cfg.field === 'cogs_ratio_pct' && p.net_revenue > 0) return Number(((p.total_cogs || 0) / p.net_revenue) * 100);
            return 0;
        };
        const sorted = [...(items || [])]
            .sort((a, b) => cfg.asc ? valOf(a) - valOf(b) : valOf(b) - valOf(a))
            .slice(0, 10);
        if (sorted.length === 0) return;

        _costsCharts.cogsTop = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: sorted.map(p => `${p.product_name}${p.size && p.size !== '—' ? ' (' + p.size + ')' : ''}`),
                datasets: [{
                    label: cfg.label,
                    data: sorted.map(valOf),
                    backgroundColor: cfg.color,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => cfg.isPct
                                ? `${formatPercentageVi(ctx.parsed.x || 0)}`
                                : `${formatCurrency(ctx.parsed.x || 0)}`
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            font: { size: 10 },
                            callback: (v) => cfg.isPct ? `${v}%` : `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                        }
                    },
                    y: { ticks: { font: { size: 11 } } }
                }
            }
        });
    }

    async function renderProductMargins() {
        const qInput = document.getElementById('cogsProductSearch');
        const cSelect = document.getElementById('cogsProductCategoryFilter');
        const gSelect = document.getElementById('cogsProductMarginGradeFilter');

        const filters = {
            search: qInput ? qInput.value : '',
            category: cSelect ? cSelect.value : 'ALL',
            marginGrade: gSelect ? gSelect.value : 'ALL',
            useOfficialCatalog: true
        };

        const result = await ReveAdminAPI.getProductMargins(filters);
        const tbody = document.getElementById('cogsProductTableBody');
        const countLbl = document.getElementById('cogsProductCountLabel');
        const banner = document.getElementById('cogsCatalogScopeBanner');
        const pagEl = document.getElementById('cogsProductPagination');

        if (banner) {
            banner.innerHTML = `<i class="fa-solid fa-circle-info"></i> Dữ liệu danh mục chính thức toàn chuỗi (${result.total} sản phẩm khớp bộ lọc · kỳ đối soát Tháng 11/2026). Các bộ lọc chi nhánh ở thanh trên áp dụng cho Báo cáo lãi/lỗ &amp; Sổ chi phí.`;
        }
        if (countLbl) {
            countLbl.textContent = `Hiển thị: ${result.total} sản phẩm | Doanh thu: ${formatCurrency(result.totalRevenue)} | Biên gộp TB: ${formatPercentageVi(result.overallGrossMargin)}`;
        }

        renderCogsTopProductsChart(result.data);

        if (!tbody) return;

        if (result.data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="12" style="text-align: center; padding: 32px 14px; color: var(--color-text-subtle, #7A6E65);">
                        <i class="fa-solid fa-mug-saucer" style="font-size: 28px; margin-bottom: 8px; display: block; opacity: 0.5;"></i>
                        Không tìm thấy sản phẩm nào phù hợp với bộ lọc giá vốn.
                    </td>
                </tr>
            `;
            if (pagEl) pagEl.innerHTML = '';
            return;
        }

        const totalItems = result.data.length;
        const pageSize = costsState.cogsPageSize || 15;
        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        if (costsState.cogsPage > totalPages) costsState.cogsPage = totalPages;
        const start = (costsState.cogsPage - 1) * pageSize;
        const pageRows = result.data.slice(start, start + pageSize);

        tbody.innerHTML = pageRows.map(p => {
            let gradeBadge = '';
            if (p.margin_grade === 'HIGH') {
                gradeBadge = '<span class="badge-status badge-completed" style="font-size: 11px; white-space: nowrap;">Rất cao (&gt; 70%)</span>';
            } else if (p.margin_grade === 'STANDARD') {
                gradeBadge = '<span class="badge-status" style="background-color: #E3F2FD; color: #1565C0; font-size: 11px; white-space: nowrap;">Đạt chuẩn (62–70%)</span>';
            } else {
                gradeBadge = '<span class="badge-status badge-pending" style="font-size: 11px; white-space: nowrap;">Cần kiểm soát (&lt; 62%)</span>';
            }

            const hasRev = p.net_revenue > 0;
            const cogsRatio = hasRev ? ((p.total_cogs / p.net_revenue) * 100) : 0;
            const marginDisplay = hasRev ? formatPercentageVi(p.gross_margin_pct) : '—';
            const cogsRatioDisplay = hasRev ? formatPercentageVi(cogsRatio) : '—';

            return `
                <tr>
                    <td style="font-weight: 600; font-family: monospace; font-size: 12px; color: var(--color-primary, #8C292E); white-space: nowrap;">
                        ${escapeHtml(p.sku || '')}
                    </td>
                    <td>
                        <strong style="font-size: 13px; color: #2C1810;">${escapeHtml(p.product_name || '')}</strong>
                    </td>
                    <td style="text-align: center; font-size: 12px; font-weight: 600;">${escapeHtml(p.size || 'M')}</td>
                    <td style="font-size: 12.5px;">${escapeHtml(p.category || '')}</td>
                    <td style="text-align: right; font-weight: 600;">${Number(p.units_sold || 0).toLocaleString('vi-VN')}</td>
                    <td style="text-align: right; color: #616161;">${formatCurrency(p.unit_price || 0)}</td>
                    <td style="text-align: right; font-weight: 600; color: #1565C0;">${formatCurrency(p.net_revenue || 0)}</td>
                    <td style="text-align: right; color: #C2410C;">${formatCurrency(p.total_cogs || 0)}</td>
                    <td style="text-align: center; color: #C2410C; font-weight: 600;">${cogsRatioDisplay}</td>
                    <td style="text-align: right; font-weight: 700; color: #2E7D32;">${formatCurrency(p.gross_profit || 0)}</td>
                    <td style="text-align: center; font-weight: 700; color: #00796B;">${marginDisplay}</td>
                    <td style="text-align: center;">${gradeBadge}</td>
                </tr>
            `;
        }).join('');

        if (pagEl) {
            const prevBtn = costsState.cogsPage > 1
                ? `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setCogsPage(${costsState.cogsPage - 1})"><i class="fa-solid fa-chevron-left"></i></button>`
                : '';
            const nextBtn = costsState.cogsPage < totalPages
                ? `<button type="button" class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="ReveAdminApp.setCogsPage(${costsState.cogsPage + 1})"><i class="fa-solid fa-chevron-right"></i></button>`
                : '';
            pagEl.innerHTML = `
                <span style="font-size: 12px; color: #616161;">Trang ${costsState.cogsPage} / ${totalPages} (${totalItems} sản phẩm)</span>
                <div style="display: flex; gap: 6px; align-items: center;">${prevBtn}${nextBtn}</div>
            `;
        }
    }

    // ========================================================
    // TAB 4: HIỆU QUẢ CHI NHÁNH & NĂNG SUẤT
    // ========================================================
    function renderCostsBenchmarkChart(benchmark) {
        const canvas = document.getElementById('chartCostsBenchmark');
        if (!canvas || typeof Chart === 'undefined' || !benchmark) return;
        _destroyCostsChart('benchmark', canvas);

        const metric = document.getElementById('benchmarkChartMetric')?.value || 'profit';
        const branches = benchmark.branches || [];
        if (branches.length === 0) return;

        const labels = branches.map(b => b.branch_name || b.branch_code);
        const isCostStructure = metric === 'cost_structure';

        const datasets = isCostStructure
            ? [
                {
                    label: 'Mặt bằng (RENT)',
                    data: branches.map(b => Number(b.opex_by_category?.RENT || 0)),
                    backgroundColor: 'rgba(194, 65, 12, 0.82)',
                    borderRadius: 4
                },
                {
                    label: 'Nhân sự (LABOR)',
                    data: branches.map(b => Number(b.opex_by_category?.LABOR || 0)),
                    backgroundColor: 'rgba(21, 101, 192, 0.82)',
                    borderRadius: 4
                },
                {
                    label: 'Chi phí khác',
                    data: branches.map(b => {
                        const rent = Number(b.opex_by_category?.RENT || 0);
                        const labor = Number(b.opex_by_category?.LABOR || 0);
                        return Math.max(0, Number(b.total_opex || 0) - rent - labor);
                    }),
                    backgroundColor: 'rgba(123, 31, 162, 0.78)',
                    borderRadius: 4
                }
            ]
            : [
                {
                    label: 'Doanh thu thuần',
                    data: branches.map(b => Number(b.net_revenue || 0)),
                    backgroundColor: 'rgba(21, 101, 192, 0.82)',
                    borderRadius: 4
                },
                {
                    label: 'Lợi nhuận sau chi phí',
                    data: branches.map(b => Number(b.profit_after_opex || 0)),
                    backgroundColor: branches.map(b => Number(b.profit_after_opex || 0) >= 0 ? 'rgba(46, 125, 50, 0.82)' : 'rgba(198, 40, 40, 0.82)'),
                    borderRadius: 4
                }
            ];

        _costsCharts.benchmark = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true, position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y || 0)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        stacked: isCostStructure,
                        ticks: {
                            font: { size: 10 },
                            callback: (v) => `${Math.round(v / 1000000).toLocaleString('vi-VN')} tr`
                        }
                    },
                    x: {
                        stacked: isCostStructure,
                        ticks: { font: { size: 10.5 } }
                    }
                }
            }
        });
    }

    async function renderCostsBenchmark() {
        const benchmark = await ReveAdminAPI.getBranchBenchmark(costsState.periodKey);
        costsState.cachedBenchmark = benchmark;
        renderCostsBenchmarkChart(benchmark);

        const titleEl = document.getElementById('costsBenchmarkTableTitle');
        const hqNoteEl = document.getElementById('costsBenchmarkHqNote');
        const storeTotalProfit = (benchmark.branches || []).reduce((acc, b) => acc + (b.profit_after_opex || 0), 0);
        const hqOpex = benchmark.hq_opex || 0;
        const consProfit = benchmark.consolidated ? (benchmark.consolidated.profit_after_opex || 0) : (storeTotalProfit - hqOpex);

        if (titleEl) {
            titleEl.textContent = `Bảng so sánh hiệu quả tài chính theo chi nhánh (${benchmark.period_label || 'Tháng 11/2026'})`;
        }
        if (hqNoteEl) {
            hqNoteEl.innerHTML = `<i class="fa-solid fa-building-shield"></i> Tổng lợi nhuận 6 cửa hàng: <strong>${formatCurrency(storeTotalProfit)}</strong> · Trừ chi phí quản lý Hội sở: <strong style="color:#B91C1C;">${formatCurrency(hqOpex)}</strong> · Lợi nhuận hợp nhất toàn chuỗi: <strong style="color:#2E7D32;">${formatCurrency(consProfit)}</strong>`;
        }

        const tbody = document.getElementById('costsBenchmarkTableBody');
        if (tbody) {
            let html = '';
            (benchmark.branches || []).forEach(b => {
                const rent = b.opex_by_category ? (b.opex_by_category['RENT'] || 0) : 0;
                const labor = b.opex_by_category ? (b.opex_by_category['LABOR'] || 0) : 0;
                const cogsPct = b.net_revenue > 0 ? ((b.cogs / b.net_revenue) * 100) : 0;
                const badgeClass = b.health_badge === 'success' ? 'badge-completed' : (b.health_badge === 'warning' ? 'badge-pending' : 'badge-cancelled');

                html += `
                    <tr>
                        <td style="font-weight: 700; color: #1565C0; white-space: nowrap;">${escapeHtml(b.branch_code)}</td>
                        <td>
                            <strong style="display: block; font-size: 13.5px;">${escapeHtml(b.branch_name)}</strong>
                            <span style="font-size: 11px; color: var(--color-text-subtle, #7A6E65);">${Number(b.completed_orders || 0).toLocaleString('vi-VN')} đơn hoàn thành</span>
                        </td>
                        <td style="text-align: right; font-weight: 600;">${formatCurrency(b.net_revenue)}</td>
                        <td style="text-align: right; color: #C2410C;">${formatCurrency(b.cogs)}</td>
                        <td style="text-align: center;">${formatPercentageVi(cogsPct)}</td>
                        <td style="text-align: right; color: #D97706;">${formatCurrency(rent)}</td>
                        <td style="text-align: right; color: #2563EB;">${formatCurrency(labor)}</td>
                        <td style="text-align: right; color: #B91C1C; font-weight: 600;">${formatCurrency(b.total_opex)}</td>
                        <td style="text-align: right; color: #2E7D32; font-weight: 700;">${formatCurrency(b.profit_after_opex)}</td>
                        <td style="text-align: center; font-weight: 700; color: #2E7D32;">${formatPercentageVi(b.operating_margin_pct)}</td>
                        <td style="text-align: center;">
                            <span class="badge-status ${badgeClass}" style="font-size: 11px; padding: 3px 8px; white-space: nowrap;">${escapeHtml(b.health_status || 'Ổn định')}</span>
                        </td>
                        <td style="text-align: center;">
                            <button type="button" class="btn-table-action" title="Xem Báo cáo Lãi/Lỗ Chi nhánh" onclick="ReveAdminApp.drillDownBranchPnl('${b.branch_code}')">
                                <i class="fa-solid fa-chart-column"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });

            // Hàng tổng hợp nhất chuỗi (bao gồm chi phí Hội sở)
            const cons = benchmark.consolidated || {};
            const consRent = cons.opex_by_category ? (cons.opex_by_category['RENT'] || 0) : 0;
            const consLabor = cons.opex_by_category ? (cons.opex_by_category['LABOR'] || 0) : 0;
            const consCogsPct = cons.net_revenue > 0 ? ((cons.cogs / cons.net_revenue) * 100) : 0;

            html += `
                <tr style="background-color: #E8F5E9; font-weight: 700;">
                    <td style="color: #2E7D32; white-space: nowrap;">HỢP NHẤT</td>
                    <td>
                        <strong>Toàn chuỗi (6 cửa hàng + Hội sở)</strong>
                        <div style="font-size: 11px; color: #2E7D32;">Bao gồm chi phí Hội sở: ${formatCurrency(hqOpex)}</div>
                    </td>
                    <td style="text-align: right; font-weight: 700; color: #1565C0;">${formatCurrency(cons.net_revenue || 0)}</td>
                    <td style="text-align: right; color: #C2410C;">${formatCurrency(cons.cogs || 0)}</td>
                    <td style="text-align: center;">${formatPercentageVi(consCogsPct)}</td>
                    <td style="text-align: right; color: #D97706;">${formatCurrency(consRent)}</td>
                    <td style="text-align: right; color: #2563EB;">${formatCurrency(consLabor)}</td>
                    <td style="text-align: right; color: #B91C1C; font-weight: 700;">${formatCurrency(cons.total_opex || 0)}</td>
                    <td style="text-align: right; color: #2E7D32; font-weight: 700;">${formatCurrency(cons.profit_after_opex || 0)}</td>
                    <td style="text-align: center; color: #2E7D32;">${formatPercentageVi(cons.operating_margin_pct || 0)}</td>
                    <td style="text-align: center;"><span class="badge-status badge-completed" style="font-size: 11px; white-space: nowrap;">Đạt định mức</span></td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-table-action" title="Xem Báo cáo Lãi/Lỗ Hợp nhất" onclick="ReveAdminApp.drillDownBranchPnl('ALL')">
                            <i class="fa-solid fa-chart-pie"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.innerHTML = html;
        }

        await renderCostsProductivity();

        const m = benchmark.market_summaries || {};
        const renderMarketBox = (el, data) => {
            if (!el || !data) return;
            const margin = data.net_rev > 0 ? ((data.profit / data.net_rev) * 100) : 0;
            el.innerHTML = `
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 4px;">
                    <span style="color: #616161;">Doanh thu thuần:</span>
                    <strong>${formatCurrency(data.net_rev)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 4px;">
                    <span style="color: #616161;">Chi phí vận hành:</span>
                    <strong style="color: #B91C1C;">${formatCurrency(data.opex)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 4px;">
                    <span style="color: #616161;">Lợi nhuận sau CPVH:</span>
                    <strong style="color: #2E7D32;">${formatCurrency(data.profit)}</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                    <span style="color: #616161;">Biên lợi nhuận thị trường:</span>
                    <strong style="color: #2E7D32;">${formatPercentageVi(margin)}</strong>
                </div>
            `;
        };

        renderMarketBox(document.getElementById('costsMarketSummaryHcm'), m.HCM);
        renderMarketBox(document.getElementById('costsMarketSummaryHn'), m.HN);
        renderMarketBox(document.getElementById('costsMarketSummaryDn'), m.DN);
    }

    async function renderCostsProductivity() {
        const tbody = document.getElementById('costsProductivityTableBody');
        if (!tbody) return;

        try {
            const list = await ReveAdminAPI.getBranchProductivity();
            if (!list || list.length === 0) {
                tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 20px;">Chưa có dữ liệu năng suất.</td></tr>';
                return;
            }

            tbody.innerHTML = list.map(b => {
                const seats = b.seat_capacity != null ? b.seat_capacity : (b.seating_capacity != null ? b.seating_capacity : 0);
                const hours = b.monthly_hours != null ? b.monthly_hours : (b.total_hours_worked != null ? b.total_hours_worked : 0);
                const rentRatio = b.rent_to_rev_pct != null ? b.rent_to_rev_pct : (b.rent_ratio_pct != null ? b.rent_ratio_pct : 0);
                const laborRatio = b.labor_to_rev_pct != null ? b.labor_to_rev_pct : (b.labor_ratio_pct != null ? b.labor_ratio_pct : 0);

                return `
                    <tr>
                        <td>
                            <strong style="font-size: 13px; color: #1565C0;">${escapeHtml(b.branch_code)}</strong> — ${escapeHtml(b.branch_name)}
                        </td>
                        <td style="text-align: center;">${b.area_sqm} m² / ${seats} ghế</td>
                        <td style="text-align: right; color: #D97706; font-weight: 600;">${formatPercentageVi(rentRatio)}</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_sqm)}</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_seat)}</td>
                        <td style="text-align: center;">${b.staff_headcount} NV / ${Number(hours).toLocaleString('vi-VN')}h</td>
                        <td style="text-align: right; color: #2563EB; font-weight: 600;">${formatPercentageVi(laborRatio)}</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_staff)}</td>
                        <td style="text-align: right; font-weight: 600;">${formatCurrency(b.rev_per_hour)}</td>
                        <td style="text-align: center; font-weight: 700; color: #2E7D32;">${Number(b.orders_per_hour || 0).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} đơn/h</td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.warn('[FE-05N.1] Could not render productivity table:', e);
        }
    }

    function drillDownBranchPnl(branchCode) {
        costsState.branchCode = branchCode;
        const bSelect = document.getElementById('costsBranchFilter');
        if (bSelect) bSelect.value = branchCode;
        switchCostsTab('overview');
        updateCostsKpisAndReport();
    }

    async function viewCostDetail(id) {
        try {
            const e = await ReveAdminAPI.getExpenseById(id);
            if (!e) {
                showToast('Không tìm thấy thông tin phiếu chi phí.', 'error');
                return;
            }

            const marketMap = { HCM: 'TP. Hồ Chí Minh', HN: 'Hà Nội', DN: 'Đà Nẵng' };
            const inferredMarket = e.market_id
                ? (marketMap[e.market_id] || e.market_id)
                : (e.branch_code && e.branch_code.includes('-') ? (marketMap[e.branch_code.split('-')[0]] || 'Toàn chuỗi') : 'Hội sở');

            setElText('costDetailExpenseCode', `Phiếu chi: ${e.expense_code || '--'}`);
            setElText('costDetailCategoryTitle', `Khoản mục: ${e.category_name || 'Chưa phân loại'}`);
            setElText('costDetailAmount', formatCurrency(e.amount || 0));
            setElText('costDetailStatus', 'Đã duyệt');
            setElText('costDetailBranch', e.branch_name ? `${e.branch_name} (${e.branch_code})` : 'Hội sở Rêve');
            setElText('costDetailMarket', e.market_name || inferredMarket);
            setElText('costDetailNature', e.cost_nature === 'DIRECT_STORE' ? 'Chi phí trực tiếp cửa hàng' : 'Chi phí chung Hội sở');
            setElText('costDetailMonth', _formatMonthVi(e.expense_month || e.incurred_date));
            setElText('costDetailIncurredDate', _formatDateVi(e.incurred_date));
            setElText('costDetailInvoiceNumber', e.invoice_number ? e.invoice_number : 'Chưa đính kèm số hóa đơn / chứng từ');
            setElText('costDetailCreatedBy', e.created_by || 'Hệ thống kế toán');
            setElText('costDetailApprovedBy', e.approved_by || 'Kế toán trưởng');
            setElText('costDetailDescription', e.description || 'Không có ghi chú');

            openModal('modalCostDetail');
        } catch (err) {
            showToast('Không thể xem chi tiết phiếu chi: ' + err.message, 'error');
        }
    }

    function openAddExpenseModal() {
        const form = document.getElementById('formAddExpense');
        if (form) form.reset();

        const bSelect = document.getElementById('expenseFormBranch');
        const scopeConstraint = ReveAdminAPI.getUserScopeConstraint();
        if (bSelect) {
            Array.from(bSelect.options).forEach(opt => {
                opt.disabled = false;
                opt.hidden = false;
            });
            if (scopeConstraint.scopeType === 'BRANCH' && scopeConstraint.branchCode) {
                bSelect.value = scopeConstraint.branchCode;
                bSelect.disabled = true;
            } else if (scopeConstraint.scopeType === 'MARKET' && scopeConstraint.marketId) {
                const prefix = `${scopeConstraint.marketId}-`;
                Array.from(bSelect.options).forEach(opt => {
                    const ok = opt.value.startsWith(prefix);
                    opt.disabled = !ok;
                    opt.hidden = !ok;
                });
                const firstOk = Array.from(bSelect.options).find(opt => !opt.disabled);
                if (firstOk) bSelect.value = firstOk.value;
                bSelect.disabled = false;
            } else {
                bSelect.disabled = false;
                if (costsState.branchCode && costsState.branchCode !== 'ALL' && !costsState.branchCode.startsWith('MARKET:')) {
                    bSelect.value = costsState.branchCode;
                } else if (costsState.branchCode && costsState.branchCode.startsWith('MARKET:')) {
                    const mId = costsState.branchCode.replace('MARKET:', '');
                    const matchOpt = Array.from(bSelect.options).find(opt => opt.value.startsWith(`${mId}-`));
                    if (matchOpt) bSelect.value = matchOpt.value;
                }
            }
        }

        const dateInput = document.getElementById('expenseFormDate');
        if (dateInput) {
            dateInput.value = new Date().toISOString().split('T')[0];
        }

        updateExpenseCostNature();
        openModal('modalAddExpenseForm');
    }

    function updateExpenseCostNature() {
        const bSelect = document.getElementById('expenseFormBranch');
        const natureInput = document.getElementById('expenseFormNature');
        if (bSelect && natureInput) {
            if (bSelect.value === 'HQ') {
                natureInput.value = 'Chi phí chung Hội sở';
            } else {
                natureInput.value = 'Trực tiếp cửa hàng';
            }
        }
    }

    async function saveNewExpense() {
        const branchCode = document.getElementById('expenseFormBranch')?.value;
        const categoryCode = document.getElementById('expenseFormCategory')?.value || 'UTILITIES';
        const amount = Number(document.getElementById('expenseFormAmount')?.value) || 0;
        const incurredDate = document.getElementById('expenseFormDate')?.value;
        const invoiceNumber = document.getElementById('expenseFormInvoice')?.value;
        const description = document.getElementById('expenseFormDescription')?.value;

        if (!branchCode) {
            showToast('Vui lòng chọn đơn vị / chi nhánh phát sinh chi phí.', 'warning');
            return;
        }
        if (amount <= 0) {
            showToast('Vui lòng nhập số tiền chi phí hợp lệ lớn hơn 0.', 'warning');
            return;
        }
        if (!incurredDate) {
            showToast('Vui lòng chọn ngày phát sinh chi phí.', 'warning');
            return;
        }
        if (!description || !description.trim()) {
            showToast('Vui lòng nhập diễn giải nội dung chi.', 'warning');
            return;
        }

        const saveBtn = document.getElementById('btnSaveNewExpense');
        if (saveBtn) saveBtn.disabled = true;

        try {
            const res = await ReveAdminAPI.addOperatingExpense({
                branchCode,
                categoryCode,
                amount,
                incurredDate,
                invoiceNumber,
                description
            });

            closeModal('modalAddExpenseForm');
            showToast(`Đã ghi nhận phiếu chi ${res.expense.expense_code} thành công!`, 'success');
            await updateCostsKpisAndReport();
        } catch (err) {
            console.error('[FE-05N.1] saveNewExpense error:', err);
            showToast('Lỗi khi lưu phiếu chi phí: ' + err.message, 'error');
        } finally {
            if (saveBtn) saveBtn.disabled = false;
        }
    }

    async function exportCostsExcel() {
        toggleCostsExportMenu(false);
        try {
            showToast('Đang tạo file Excel Báo cáo Chi phí & Lợi nhuận...', 'info');
            const res = await ReveAdminAPI.exportCostsExcel(costsState.branchCode, costsState.periodKey);
            showToast(`Đã xuất báo cáo thành công: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05N.1] exportCostsExcel error:', err);
            showToast('Lỗi khi xuất file Excel: ' + err.message, 'error');
        }
    }

    async function exportCogsExcel() {
        toggleCostsExportMenu(false);
        try {
            showToast('Đang tạo file Excel Báo cáo Giá vốn Sản phẩm...', 'info');
            const res = await ReveAdminAPI.exportCogsExcel();
            showToast(`Đã xuất báo cáo giá vốn thành công: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05N.1] exportCogsExcel error:', err);
            showToast('Lỗi khi xuất file Excel: ' + err.message, 'error');
        }
    }

    async function exportExpensesOnlyExcel() {
        toggleCostsExportMenu(false);
        try {
            showToast('Đang tạo file Excel Sổ Chi phí Vận hành...', 'info');
            const cSelect = document.getElementById('costsExpenseCategoryFilter');
            const nSelect = document.getElementById('costsExpenseNatureFilter');
            const qInput = document.getElementById('costsExpenseSearch');

            const res = await ReveAdminAPI.exportExpensesOnlyExcel({
                branchCode: costsState.branchCode,
                periodKey: costsState.periodKey,
                categoryCode: cSelect ? cSelect.value : 'ALL',
                costNature: nSelect ? nSelect.value : 'ALL',
                search: qInput ? qInput.value : ''
            });
            showToast(`Đã xuất sổ chi phí thành công: ${res.fileName}`, 'success');
        } catch (err) {
            console.error('[FE-05N.1] exportExpensesOnlyExcel error:', err);
            showToast('Lỗi khi xuất sổ chi phí: ' + err.message, 'error');
        }
    }
    window.ReveAdminDatePicker = ReveAdminDatePicker;

})();
