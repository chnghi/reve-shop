path = 'frontend/admin/admin-api.js'
text = open(path, encoding='utf-8').read()

# 1. Add ROLE_PERMISSIONS to STORAGE_KEYS
if 'ROLE_PERMISSIONS' not in text:
    text = text.replace(
        "DSS_ACTIONS: 'reve_dss_actions'",
        "DSS_ACTIONS: 'reve_dss_actions',\n        ROLE_PERMISSIONS: 'reve_role_permissions_v2'"
    )

# 2. Upgrade formatRoleName & getRoleName to support all 7 DB V2 roles + aliases
old_format_role = '''    function formatRoleName(role) {
        if (!role) return 'Quản trị viên cấp cao';
        const r = String(role).toUpperCase();
        if (r.includes('SUPER_ADMIN') || r.includes('SUPER ADMIN') || r === 'ADMIN' || r === 'ADMINISTRATOR') return 'Quản trị viên cấp cao';
        if (r.includes('ORDER')) return 'Quản lý đơn hàng';
        if (r.includes('WAREHOUSE')) return 'Quản lý kho';
        if (r.includes('CUSTOMER') || r.includes('KHÁCH')) return 'Khách hàng';
        if (r.includes('STAFF') || r.includes('NHÂN VIÊN')) return 'Nhân viên';
        return 'Quản trị viên cấp cao';
    }'''

new_format_role = '''    const V2_ROLES_CATALOG = [
        { code: 'SUPER_ADMIN', name: 'Quản trị viên toàn hệ thống', scope: 'ALL', description: 'Toàn quyền cấu hình hệ thống, chi nhánh, giá bán và bảo mật' },
        { code: 'OPS_MANAGER', name: 'Giám đốc vận hành chuỗi', scope: 'ALL', description: 'Quản lý hoạt động kinh doanh, kho vận, P&L đa chi nhánh' },
        { code: 'STORE_MANAGER', name: 'Cửa hàng trưởng', scope: 'BRANCH', description: 'Quản lý ca làm việc, nhân viên, tồn kho và thu chi tại chi nhánh' },
        { code: 'SHIFT_LEADER', name: 'Trưởng ca', scope: 'BRANCH', description: 'Điều hành ca bán hàng, kiểm soát pha chế và bàn giao tiền mặt' },
        { code: 'BARISTA', name: 'Nhân viên pha chế', scope: 'BRANCH', description: 'Thực hiện định lượng công thức, pha chế đồ uống theo đơn' },
        { code: 'CASHIER', name: 'Nhân viên thu ngân', scope: 'BRANCH', description: 'Tiếp nhận đơn hàng POS, thanh toán và in hóa đơn cho khách' },
        { code: 'INVENTORY_STAFF', name: 'Nhân viên kho vận', scope: 'BRANCH', description: 'Nhập hàng, kiểm đếm tồn kho, xuất hủy nguyên vật liệu' }
    ];

    const RBAC_MODULES = [
        { key: 'DASHBOARD', label: 'Tổng quan & Điều hành (FE-05G)' },
        { key: 'ORDERS', label: 'Đơn hàng & POS (FE-05A)' },
        { key: 'CATALOG', label: 'Sản phẩm, Danh mục, Topping & Combo (FE-05B/C)' },
        { key: 'PRICING', label: 'Bảng giá đa thị trường (FE-05L)' },
        { key: 'CUSTOMERS', label: 'Khách hàng & Điểm thưởng (FE-05D)' },
        { key: 'PROMOTIONS', label: 'Khuyến mãi & Flash Sale (FE-05E)' },
        { key: 'INVENTORY', label: 'Quản lý kho & BOM (FE-05F)' },
        { key: 'SUPPLIERS', label: 'Nhà cung cấp & PO (FE-05M)' },
        { key: 'BRANCHES', label: 'Chi nhánh & Thị trường (FE-05I)' },
        { key: 'EMPLOYEES', label: 'Nhân viên & Phân ca (FE-05J)' },
        { key: 'FINANCE_BI', label: 'Báo cáo, DSS & Chi phí OPEX (FE-05G/K/N)' },
        { key: 'SYSTEM', label: 'Tài khoản, RBAC, Audit & Cài đặt (FE-05H)' }
    ];

    const DEFAULT_ROLE_PERMISSIONS = {
        SUPER_ADMIN: Object.fromEntries(RBAC_MODULES.map(m => [m.key, { view: true, create: true, edit: true, delete: true, export: true }])),
        OPS_MANAGER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: true },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: true },
            CATALOG: { view: true, create: true, edit: true, delete: false, export: true },
            PRICING: { view: true, create: true, edit: true, delete: false, export: true },
            CUSTOMERS: { view: true, create: false, edit: true, delete: false, export: true },
            PROMOTIONS: { view: true, create: true, edit: true, delete: false, export: true },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: true, delete: false, export: true },
            BRANCHES: { view: true, create: false, edit: true, delete: false, export: true },
            EMPLOYEES: { view: true, create: true, edit: true, delete: false, export: true },
            FINANCE_BI: { view: true, create: true, edit: true, delete: false, export: true },
            SYSTEM: { view: true, create: false, edit: false, delete: false, export: true }
        },
        STORE_MANAGER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: true },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: true },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: false, delete: false, export: false },
            BRANCHES: { view: true, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: true, create: false, edit: true, delete: false, export: true },
            FINANCE_BI: { view: true, create: true, edit: false, delete: false, export: true },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        SHIFT_LEADER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: true, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: true, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        BARISTA: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: false, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: false, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: false, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: false, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: false, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        CASHIER: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: true, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: false, create: false, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        INVENTORY_STAFF: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: false, create: false, edit: false, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: false, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: false, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: false, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        }
    };

    function formatRoleName(role) {
        if (!role) return 'Quản trị viên toàn hệ thống';
        const r = String(role).toUpperCase();
        const found = V2_ROLES_CATALOG.find(x => x.code === r);
        if (found) return found.name;
        if (r.includes('SUPER_ADMIN') || r.includes('SUPER ADMIN') || r === 'ADMIN' || r === 'ADMINISTRATOR') return 'Quản trị viên toàn hệ thống';
        if (r.includes('OPS')) return 'Giám đốc vận hành chuỗi';
        if (r.includes('STORE')) return 'Cửa hàng trưởng';
        if (r.includes('SHIFT')) return 'Trưởng ca';
        if (r.includes('BARISTA')) return 'Nhân viên pha chế';
        if (r.includes('CASHIER')) return 'Nhân viên thu ngân';
        if (r.includes('ORDER')) return 'Quản lý đơn hàng';
        if (r.includes('WAREHOUSE') || r.includes('INVENTORY')) return 'Nhân viên kho vận';
        if (r.includes('CUSTOMER') || r.includes('KHÁCH')) return 'Khách hàng';
        if (r.includes('STAFF') || r.includes('NHÂN VIÊN')) return 'Nhân viên';
        return role;
    }'''

if old_format_role not in text:
    raise RuntimeError('Could not locate formatRoleName block')
text = text.replace(old_format_role, new_format_role)

# 3. Update getRoleName near end of file
old_get_role = '''    function getRoleName(roleCode) {
        const map = {
            'SUPER_ADMIN': 'Quản trị viên cấp cao',
            'ORDER_MANAGER': 'Quản lý đơn hàng',
            'WAREHOUSE_MANAGER': 'Quản lý kho hàng'
        };
        return map[roleCode] || roleCode;
    }'''
new_get_role = '''    function getRoleName(roleCode) {
        return formatRoleName(roleCode);
    }'''
if old_get_role not in text:
    raise RuntimeError('Could not locate getRoleName')
text = text.replace(old_get_role, new_get_role)

# 4. Upgrade getAdminUsers, saveAdminUser, plus add RBAC + Account Lock + Filtered Audit Logs + Excel exports
old_settings_users = '''        getAdminUsers: async function () {
            await simulateNetworkDelay(100);
            return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
        },

        saveAdminUser: async function (userData) {
            await simulateNetworkDelay(200);
            const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');

            if (!userData.username || !userData.username.trim()) {
                throw new Error('Tên đăng nhập không được để trống.');
            }
            if (!userData.fullName || !userData.fullName.trim()) {
                throw new Error('Họ tên nhân viên không được để trống.');
            }

            if (userData.id) {
                // Cập nhật món đã có
                const index = users.findIndex(u => u.id === Number(userData.id));
                if (index === -1) throw new Error('Không tìm thấy tài khoản nhân viên.');
                users[index] = {
                    ...users[index],
                    ...userData,
                    id: Number(userData.id),
                    roleName: getRoleName(userData.role)
                };
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                return users[index];
            } else {
                // Tạo món mới
                if (users.some(u => u.username === userData.username.trim())) {
                    throw new Error(`Tên đăng nhập "${userData.username}" đã tồn tại.`);
                }
                const newId = users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1;
                const newUser = {
                    id: newId,
                    username: userData.username.trim(),
                    password: userData.password || 'reve123456',
                    fullName: userData.fullName.trim(),
                    email: userData.email || `${userData.username}@reve.vn`,
                    role: userData.role || 'ORDER_MANAGER',
                    roleName: getRoleName(userData.role || 'ORDER_MANAGER'),
                    status: 'ACTIVE',
                    createdAt: new Date().toISOString()
                };
                users.push(newUser);
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                return newUser;
            }
        },'''

new_settings_users = '''        ensureV2AccountsSeeded: function () {
            let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
            const v2Profiles = [
                { id: 1, username: 'admin', password: 'reve123456', fullName: 'Nguyễn Hoàng Long', employeeCode: 'NV-001', email: 'admin@reve.vn', role: 'SUPER_ADMIN', scopeBranch: 'ALL', lastLoginAt: '2026-11-30T08:15:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 2, username: 'donhang', password: 'reve123456', fullName: 'Lê Thu Hà', employeeCode: null, email: 'ha.le@reve.vn', role: 'ORDER_MANAGER', scopeBranch: 'ALL', lastLoginAt: '2026-11-30T09:10:00+07:00', status: 'ACTIVE', createdAt: '2025-02-15T09:30:00Z' },
                { id: 3, username: 'kho', password: 'reve123456', fullName: 'Trần Minh Quân', employeeCode: null, email: 'quan.tran@reve.vn', role: 'INVENTORY_STAFF', scopeBranch: 'ALL', lastLoginAt: '2026-11-29T17:45:00+07:00', status: 'ACTIVE', createdAt: '2025-03-01T10:00:00Z' },
                { id: 4, username: 'lan.tran', password: 'reve123456', fullName: 'Trần Thị Mai Lan', employeeCode: 'NV-002', email: 'nv-002@reve.vn', role: 'OPS_MANAGER', scopeBranch: 'ALL', lastLoginAt: '2026-11-30T08:40:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 5, username: 'my.pham', password: 'reve123456', fullName: 'Phạm Thị Thảo My', employeeCode: 'NV-004', email: 'nv-004@reve.vn', role: 'OPS_MANAGER', scopeBranch: 'ALL', lastLoginAt: '2026-11-29T16:20:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 6, username: 'khoi.vu', password: 'reve123456', fullName: 'Vũ Minh Khôi', employeeCode: 'NV-005', email: 'nv-005@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-01', lastLoginAt: '2026-11-30T07:05:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 7, username: 'quang.trinh', password: 'reve123456', fullName: 'Trịnh Đình Quang', employeeCode: 'NV-017', email: 'nv-017@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-02', lastLoginAt: '2026-11-30T07:12:00+07:00', status: 'ACTIVE', createdAt: '2025-02-01T08:00:00Z' },
                { id: 8, username: 'thanh.dinh', password: 'reve123456', fullName: 'Đinh Công Thành', employeeCode: 'NV-027', email: 'nv-027@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-03', lastLoginAt: '2026-11-30T07:18:00+07:00', status: 'ACTIVE', createdAt: '2025-05-01T08:00:00Z' },
                { id: 9, username: 'vinh.pham', password: 'reve123456', fullName: 'Phạm Quang Vinh', employeeCode: 'NV-035', email: 'nv-035@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HN-01', lastLoginAt: '2026-11-30T07:02:00+07:00', status: 'ACTIVE', createdAt: '2025-06-01T08:00:00Z' },
                { id: 10, username: 'phuoc.nguyen', password: 'reve123456', fullName: 'Nguyễn Hữu Phước', employeeCode: 'NV-045', email: 'nv-045@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'DN-01', lastLoginAt: '2026-11-30T07:09:00+07:00', status: 'ACTIVE', createdAt: '2025-07-01T08:00:00Z' },
                { id: 11, username: 'linh.duong', password: 'reve123456', fullName: 'Dương Ngọc Linh', employeeCode: 'NV-053', email: 'nv-053@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HN-02', lastLoginAt: '2026-11-30T07:00:00+07:00', status: 'ACTIVE', createdAt: '2025-09-01T08:00:00Z' }
            ];
            let changed = false;
            v2Profiles.forEach(p => {
                const existing = users.find(u => u.username === p.username);
                if (!existing) {
                    users.push({ ...p, roleName: getRoleName(p.role) });
                    changed = true;
                } else if (!existing.scopeBranch || (p.employeeCode && !existing.employeeCode)) {
                    existing.scopeBranch = existing.scopeBranch || p.scopeBranch;
                    existing.employeeCode = existing.employeeCode || p.employeeCode;
                    existing.lastLoginAt = existing.lastLoginAt || p.lastLoginAt;
                    if (p.username === 'admin' && existing.fullName.includes('Super Admin')) {
                        existing.fullName = p.fullName;
                    }
                    existing.roleName = getRoleName(existing.role);
                    changed = true;
                }
            });
            if (changed) {
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
            }
            return users;
        },

        getAdminUsers: async function (filters = {}) {
            await simulateNetworkDelay(90);
            let users = this.ensureV2AccountsSeeded();
            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                users = users.filter(u =>
                    (u.username || '').toLowerCase().includes(q) ||
                    (u.fullName || '').toLowerCase().includes(q) ||
                    (u.email || '').toLowerCase().includes(q) ||
                    (u.employeeCode || '').toLowerCase().includes(q)
                );
            }
            if (filters.role && filters.role !== 'ALL') {
                users = users.filter(u => u.role === filters.role);
            }
            if (filters.scopeBranch && filters.scopeBranch !== 'ALL') {
                users = users.filter(u => (u.scopeBranch || 'ALL') === filters.scopeBranch);
            }
            if (filters.status && filters.status !== 'ALL') {
                users = users.filter(u => (u.status || 'ACTIVE') === filters.status);
            }
            return users.map(u => {
                const { password, ...safeUser } = u;
                return safeUser;
            });
        },

        saveAdminUser: async function (userData) {
            await simulateNetworkDelay(150);
            const users = this.ensureV2AccountsSeeded();

            if (!userData.username || !userData.username.trim()) {
                throw new Error('Tên đăng nhập không được để trống.');
            }
            if (!userData.fullName || !userData.fullName.trim()) {
                throw new Error('Họ tên nhân viên không được để trống.');
            }

            if (userData.id) {
                const index = users.findIndex(u => u.id === Number(userData.id));
                if (index === -1) throw new Error('Không tìm thấy tài khoản nhân viên.');
                const updated = {
                    ...users[index],
                    fullName: userData.fullName.trim(),
                    email: (userData.email || users[index].email || '').trim(),
                    role: userData.role || users[index].role,
                    roleName: getRoleName(userData.role || users[index].role),
                    scopeBranch: userData.scopeBranch || users[index].scopeBranch || 'ALL',
                    employeeCode: userData.employeeCode !== undefined ? userData.employeeCode : users[index].employeeCode
                };
                if (userData.password && userData.password.trim()) {
                    updated.password = userData.password.trim();
                }
                users[index] = updated;
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                this.logActivity({
                    actionType: 'ACCOUNT_UPDATE',
                    actionDesc: `Cập nhật phân quyền tài khoản "${updated.username}" (${updated.roleName}, phạm vi ${updated.scopeBranch})`,
                    targetType: 'ACCOUNT',
                    targetId: updated.id,
                    targetName: updated.username,
                    result: 'SUCCESS'
                });
                const { password, ...safe } = updated;
                return safe;
            } else {
                if (users.some(u => u.username === userData.username.trim())) {
                    throw new Error(`Tên đăng nhập "${userData.username}" đã tồn tại.`);
                }
                const newId = users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1;
                const roleCode = userData.role || 'STORE_MANAGER';
                const newUser = {
                    id: newId,
                    username: userData.username.trim(),
                    password: (userData.password && userData.password.trim()) || 'reve123456',
                    fullName: userData.fullName.trim(),
                    employeeCode: userData.employeeCode || null,
                    email: userData.email || `${userData.username.trim()}@reve.vn`,
                    role: roleCode,
                    roleName: getRoleName(roleCode),
                    scopeBranch: userData.scopeBranch || 'ALL',
                    status: 'ACTIVE',
                    lastLoginAt: null,
                    createdAt: new Date().toISOString()
                };
                users.push(newUser);
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                this.logActivity({
                    actionType: 'ACCOUNT_CREATE',
                    actionDesc: `Tạo tài khoản quản trị mới "${newUser.username}" — ${newUser.roleName} (${newUser.scopeBranch})`,
                    targetType: 'ACCOUNT',
                    targetId: newUser.id,
                    targetName: newUser.username,
                    result: 'SUCCESS'
                });
                const { password, ...safe } = newUser;
                return safe;
            }
        },

        toggleAdminUserStatus: async function (userId) {
            await simulateNetworkDelay(100);
            const users = this.ensureV2AccountsSeeded();
            const idx = users.findIndex(u => u.id === Number(userId));
            if (idx === -1) throw new Error('Không tìm thấy tài khoản.');
            if (users[idx].username === 'admin') {
                this.logActivity({
                    actionType: 'ACCOUNT_LOCK_BLOCKED',
                    actionDesc: 'Chặn khóa tài khoản Super Admin gốc (admin)',
                    targetType: 'ACCOUNT',
                    targetId: userId,
                    targetName: 'admin',
                    result: 'BLOCKED'
                });
                throw new Error('Không thể khóa tài khoản Super Admin gốc của hệ thống.');
            }
            const nextStatus = users[idx].status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
            users[idx].status = nextStatus;
            localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
            this.logActivity({
                actionType: 'ACCOUNT_STATUS_CHANGE',
                actionDesc: `${nextStatus === 'LOCKED' ? 'Khóa' : 'Mở khóa'} tài khoản "${users[idx].username}"`,
                targetType: 'ACCOUNT',
                targetId: userId,
                targetName: users[idx].username,
                result: 'SUCCESS'
            });
            const { password, ...safe } = users[idx];
            return safe;
        },

        getAdminRolesAndMatrix: async function () {
            await simulateNetworkDelay(60);
            let matrix = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLE_PERMISSIONS) || 'null');
            if (!matrix || !matrix.SUPER_ADMIN) {
                matrix = JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS));
                localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(matrix));
            }
            return {
                roles: V2_ROLES_CATALOG,
                modules: RBAC_MODULES,
                matrix
            };
        },

        updateRolePermission: async function (roleCode, moduleKey, actionKey, allowed) {
            await simulateNetworkDelay(60);
            if (roleCode === 'SUPER_ADMIN') {
                throw new Error('Không thể thu hồi quyền của Quản trị viên toàn hệ thống (SUPER_ADMIN).');
            }
            const { matrix } = await this.getAdminRolesAndMatrix();
            if (!matrix[roleCode]) matrix[roleCode] = {};
            if (!matrix[roleCode][moduleKey]) matrix[roleCode][moduleKey] = { view: false, create: false, edit: false, delete: false, export: false };
            matrix[roleCode][moduleKey][actionKey] = Boolean(allowed);
            localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(matrix));
            this.logActivity({
                actionType: 'RBAC_PERMISSION_UPDATE',
                actionDesc: `Cập nhật quyền [${actionKey}] phân hệ ${moduleKey} cho vai trò ${roleCode} -> ${allowed ? 'CHO PHÉP' : 'THU HỒI'}`,
                targetType: 'ACCOUNT',
                targetId: roleCode,
                targetName: `${roleCode}.${moduleKey}.${actionKey}`,
                result: 'SUCCESS'
            });
            return matrix[roleCode];
        },

        exportRbacExcel: async function () {
            await simulateNetworkDelay(120);
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const { roles, modules, matrix } = await this.getAdminRolesAndMatrix();
            const users = await this.getAdminUsers();

            const wb = new ExcelJS.Workbook();
            wb.creator = 'Rêve Café & Tea Admin';
            const sh1 = wb.addWorksheet('Tài Khoản Quản Trị');
            const h1 = sh1.addRow(['ID', 'Tên Đăng Nhập', 'Mã NV', 'Họ Tên', 'Email', 'Vai Trò', 'Phạm Vi CN', 'Trạng Thái']);
            h1.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            users.forEach(u => sh1.addRow([u.id, u.username, u.employeeCode || '—', u.fullName, u.email, u.roleName, u.scopeBranch || 'ALL', u.status]));
            sh1.columns = [{ width: 8 }, { width: 18 }, { width: 10 }, { width: 24 }, { width: 24 }, { width: 28 }, { width: 14 }, { width: 12 }];

            const sh2 = wb.addWorksheet('Ma Trận Phân Quyền RBAC');
            const h2 = sh2.addRow(['Vai Trò', 'Phân Hệ Nghiệp Vụ', 'Xem', 'Tạo Mới', 'Chỉnh Sửa', 'Xóa', 'Xuất / Duyệt']);
            h2.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            roles.forEach(r => {
                modules.forEach(m => {
                    const p = (matrix[r.code] && matrix[r.code][m.key]) || {};
                    sh2.addRow([r.code, m.label, p.view ? 'Có' : 'Không', p.create ? 'Có' : 'Không', p.edit ? 'Có' : 'Không', p.delete ? 'Có' : 'Không', p.export ? 'Có' : 'Không']);
                });
            });
            sh2.columns = [{ width: 18 }, { width: 42 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 10 }, { width: 14 }];

            const fileName = `reve_tai_khoan_rbac_${new Date().toISOString().slice(0, 10)}.xlsx`;
            const buf = await wb.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            return { success: true, fileName, workbookSheets: 2 };
        },

        getAuditLogsFiltered: async function (filters = {}) {
            await simulateNetworkDelay(80);
            let logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
            if (logs.length === 0) {
                logs = [
                    { id: 'AUD-001', timestamp: '2026-11-30T08:15:12+07:00', username: 'admin', fullName: 'Nguyễn Hoàng Long', role: 'SUPER_ADMIN', targetType: 'SYSTEM', targetName: 'Cấu hình VAT 8%', actionDesc: 'Khởi tạo thông số hệ thống DB V2', result: 'SUCCESS' },
                    { id: 'AUD-002', timestamp: '2026-11-30T08:42:05+07:00', username: 'lan.tran', fullName: 'Trần Thị Mai Lan', role: 'OPS_MANAGER', targetType: 'PRICING', targetName: 'PB-MKT-HN', actionDesc: 'Đối soát bảng giá thị trường Hà Nội', result: 'SUCCESS' },
                    { id: 'AUD-003', timestamp: '2026-11-30T09:05:30+07:00', username: 'khoi.vu', fullName: 'Vũ Minh Khôi', role: 'STORE_MANAGER', targetType: 'INVENTORY', targetName: 'HCM-01', actionDesc: 'Xác nhận nhập lô nguyên liệu cà phê Arabica', result: 'SUCCESS' },
                    { id: 'AUD-004', timestamp: '2026-11-30T09:22:18+07:00', username: 'donhang', fullName: 'Lê Thu Hà', role: 'ORDER_MANAGER', targetType: 'PRODUCT', targetName: 'Phin Sữa Đá', actionDesc: 'Từ chối xóa sản phẩm đã phát sinh đơn hàng', result: 'DENIED_PERMISSION' },
                    { id: 'AUD-005', timestamp: '2026-11-30T09:40:00+07:00', username: 'linh.duong', fullName: 'Dương Ngọc Linh', role: 'STORE_MANAGER', targetType: 'REPORT', targetName: 'HN-02', actionDesc: 'Xuất báo cáo doanh thu chi nhánh Tràng Tiền', result: 'TRIGGERED_DOWNLOAD' }
                ];
                localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
            }
            const totalAll = logs.length;
            const successCount = logs.filter(l => ['SUCCESS', 'PAYMENT_CONFIRMED', 'TRIGGERED_DOWNLOAD', 'INITIATED'].includes(l.result)).length;
            const blockedCount = logs.filter(l => ['BLOCKED', 'DENIED_PERMISSION', 'FAILED'].includes(l.result)).length;
            const securityFinanceCount = logs.filter(l => ['ACCOUNT', 'SETTINGS', 'FINANCE', 'PRICING', 'SYSTEM'].includes(l.targetType)).length;

            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                logs = logs.filter(l =>
                    (l.username || '').toLowerCase().includes(q) ||
                    (l.fullName || '').toLowerCase().includes(q) ||
                    (l.targetName || '').toLowerCase().includes(q) ||
                    (l.actionDesc || '').toLowerCase().includes(q)
                );
            }
            if (filters.targetType && filters.targetType !== 'ALL') {
                logs = logs.filter(l => l.targetType === filters.targetType);
            }
            if (filters.result && filters.result !== 'ALL') {
                if (filters.result === 'BLOCKED_GROUP') {
                    logs = logs.filter(l => ['BLOCKED', 'DENIED_PERMISSION', 'FAILED'].includes(l.result));
                } else {
                    logs = logs.filter(l => l.result === filters.result);
                }
            }
            const page = Math.max(1, Number(filters.page) || 1);
            const pageSize = Math.max(1, Number(filters.pageSize) || 15);
            const total = logs.length;
            const totalPages = Math.max(1, Math.ceil(total / pageSize));
            const sliced = logs.slice((page - 1) * pageSize, page * pageSize);
            return {
                data: sliced,
                total,
                page,
                pageSize,
                totalPages,
                kpis: { totalAll, successCount, blockedCount, securityFinanceCount }
            };
        },

        exportAuditLogsExcel: async function () {
            await simulateNetworkDelay(100);
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
            const wb = new ExcelJS.Workbook();
            const sh = wb.addWorksheet('Nhật Ký Kiểm Toán');
            const hdr = sh.addRow(['Thời Điểm', 'Tài Khoản', 'Họ Tên', 'Vai Trò', 'Phân Hệ', 'Đối Tượng', 'Hành Động', 'Kết Quả']);
            hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            logs.forEach(l => sh.addRow([l.timestampVN || l.timestamp, l.username, l.fullName, formatRoleName(l.role), l.targetType, l.targetName || '--', l.actionDesc, l.result]));
            sh.columns = [{ width: 22 }, { width: 16 }, { width: 22 }, { width: 24 }, { width: 14 }, { width: 22 }, { width: 42 }, { width: 18 }];
            const fileName = `reve_nhat_ky_kiem_toan_${new Date().toISOString().slice(0, 10)}.xlsx`;
            const buf = await wb.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            return { success: true, fileName, rowCount: logs.length };
        },'''

if old_settings_users not in text:
    raise RuntimeError('Could not locate old getAdminUsers / saveAdminUser block')
text = text.replace(old_settings_users, new_settings_users)

# Also record audit log inside saveSettings
old_save_settings = '''        saveSettings: async function (newSettings) {
            await simulateNetworkDelay(200);
            const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
            const merged = { ...current, ...newSettings, updatedAt: new Date().toISOString() };
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
            return merged;
        },'''
new_save_settings = '''        saveSettings: async function (newSettings) {
            await simulateNetworkDelay(150);
            const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
            const merged = { ...current, ...newSettings, updatedAt: new Date().toISOString() };
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
            this.logActivity({
                actionType: 'SETTINGS_UPDATE',
                actionDesc: `Cập nhật cấu hình hệ thống (VAT ${merged.taxRate || 8}%, Ship ${merged.shippingFee || 15000} đ)`,
                targetType: 'SETTINGS',
                targetName: merged.storeName || 'Rêve Café & Tea',
                result: 'SUCCESS'
            });
            return merged;
        },'''
if old_save_settings in text:
    text = text.replace(old_save_settings, new_save_settings)

open(path, 'w', encoding='utf-8').write(text)
print('Updated admin-api.js successfully for FE-05H!')
