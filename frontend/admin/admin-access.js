/* FE-RBAC-01.1: shared frontend policy adapter; not a server security boundary. */
(function (root, factory) {
    const policy = factory();
    if (typeof module === 'object' && module.exports) module.exports = policy;
    if (root) root.ReveAdminAccess = policy;
})(typeof window === 'undefined' ? null : window, function () {
    'use strict';
    const ROLES = Object.freeze([
        { code: 'SUPER_ADMIN', name: 'Quản trị viên cấp cao', icon: 'shield-halved' },
        { code: 'OPS_MANAGER', name: 'Quản lý vận hành', icon: 'earth-asia' },
        { code: 'STORE_MANAGER', name: 'Quản lý chi nhánh', icon: 'store' },
        { code: 'SHIFT_LEADER', name: 'Trưởng ca', icon: 'user-clock' },
        { code: 'BARISTA', name: 'Nhân viên pha chế', icon: 'mug-hot' },
        { code: 'CASHIER', name: 'Thu ngân', icon: 'receipt' },
        { code: 'INVENTORY_STAFF', name: 'Quản lý kho', icon: 'boxes-stacked' },
        { code: 'ACCOUNTANT', name: 'Kế toán', icon: 'calculator' }
    ]);
    const PROTECTED_NO_DELETE_MODULES = Object.freeze(['ORDERS', 'FINANCE_BI', 'SYSTEM', 'CUSTOMERS', 'INVENTORY']);
    const ROUTES = Object.freeze({
        dashboard: 'DASHBOARD', orders: 'ORDERS', products: 'CATALOG', combos: 'CATALOG',
        pricing: 'PRICING', customers: 'CUSTOMERS', promotions: 'PROMOTIONS',
        inventory: 'INVENTORY', suppliers: 'SUPPLIERS', branches: 'BRANCHES',
        employees: 'EMPLOYEES', reports: 'FINANCE_BI', costs: 'FINANCE_BI',
        accounts: 'SYSTEM', 'activity-logs': 'SYSTEM', settings: 'SYSTEM'
    });
    const KEYS = Object.freeze({
        identity: 'reve_admin_current_user', grant: 'reve_admin_active_grant_v1',
        market: 'reve_admin_scope_market', branch: 'reve_admin_scope_branch'
    });
    const OPERATIONS = Object.freeze({
        'orders.confirm': ['ORDERS', 'edit'],
        'orders.status': ['ORDERS', 'edit'],
        'orders.print': ['ORDERS', 'view'],
        'orders.cancel': ['ORDERS', 'edit', 'ORDER_CANCEL'],
        'orders.payment.confirm': ['ORDERS', 'edit', 'PAYMENT_CONFIRM'],
        'orders.refund': ['ORDERS', 'edit', 'REFUND_APPROVE'],
        'inventory.receive': ['INVENTORY', 'create'],
        'inventory.issue': ['INVENTORY', 'edit'],
        'inventory.transfer': ['INVENTORY', 'edit', 'INVENTORY_TRANSFER'],
        'inventory.audit': ['INVENTORY', 'edit', 'INVENTORY_AUDIT'],
        'inventory.batches': ['INVENTORY', 'view'],
        'inventory.recipe': ['INVENTORY', 'view'],
        'customers.view': ['CUSTOMERS', 'view'],
        'customers.export': ['CUSTOMERS', 'export'],
        'customers.lock': ['CUSTOMERS', 'edit']
    });
    const canonicalRole = value => String(value || '').toUpperCase().replace(/^ROLE_/, '');
    const id = value => value === null || value === undefined ? '' : String(value);
    const isAll = value => /^(ALL|GLOBAL)$/i.test(id(value));
    function grantsFor(account) {
        if (!account || account.status !== 'ACTIVE') return [];
        const explicit = account.roleScopes || account.user_role_scopes;
        // An explicit empty assignment list must not fall back to a broader legacy role.
        const roleCode = account.role || account.roleCode || account.role_code;
        const scopeType = account.scopeType || account.scope_type;
        const marketId = account.scopeMarket ?? account.marketCode ?? account.market_code ?? account.marketId ?? account.market_id;
        const branchId = account.scopeBranch ?? account.branchCode ?? account.branch_code ?? account.branchId ?? account.branch_id;
        const entries = Array.isArray(explicit) ? explicit : [{
            roleCode,
            scopeType: scopeType || (account.scopeMarket ? 'MARKET' :
                account.scopeBranch && !isAll(account.scopeBranch) ? 'BRANCH' :
                    isAll(account.scopeBranch) || canonicalRole(roleCode) === 'SUPER_ADMIN' ? 'GLOBAL' : ''),
            marketId, branchId
        }];
        return entries.flatMap(entry => {
            if (entry.isActive === false || entry.is_active === false) return [];
            const role = canonicalRole(entry.roleCode || entry.role_code || entry.role);
            if (!ROLES.some(r => r.code === role)) return [];
            const type = String(entry.scopeType || entry.scope_type || '').toUpperCase();
            const market = id(entry.marketId ?? entry.market_id);
            const branch = id(entry.branchId ?? entry.branch_id);
            if (!['GLOBAL', 'MARKET', 'BRANCH'].includes(type)) return [];
            if (type === 'MARKET' && (!market || isAll(market))) return [];
            if (type === 'BRANCH' && (!branch || isAll(branch))) return [];
            return [{ id: role + ':' + type + ':' + market + ':' + branch,
                roleScopeId: entry.id ?? entry.roleScopeId ?? null,
                role, type,
                market: type === 'GLOBAL' ? '' : market, branch: type === 'BRANCH' ? branch : '',
                permissions: Array.isArray(entry.permissions) ? entry.permissions.map(p => typeof p === 'string' ? p : p.code) : [] }];
        });
    }
    function contextFor(account, matrix, selectedId) {
        const grants = grantsFor(account);
        const active = grants.find(g => g.id === selectedId || (account?.roleScopeId && g.roleScopeId === account.roleScopeId)) || grants[0] || null;
        const explicitPerms = Array.isArray(account?.roleScopes || account?.user_role_scopes)
            ? (account?.serverVerified === true && Array.isArray(account?.permissions) && account.permissions.length > 0
                ? account.permissions.map(p => typeof p === 'string' ? p : p.code)
                : (active?.permissions || []))
            : (Array.isArray(account?.permissions) ? account.permissions.map(p => typeof p === 'string' ? p : p.code) : []);
        return { accountId: id(account?.id), username: account?.username || '', grants, active,
            serverVerified: account?.serverVerified === true,
            matrix: matrix && typeof matrix === 'object' ? matrix : {},
            permissions: explicitPerms,
            valid: !!active };
    }
    function can(ctx, moduleKey, action = 'view') {
        if (!ctx?.valid || !ctx.active || !['view', 'create', 'edit', 'delete', 'export'].includes(action)) return false;
        if (action === 'delete' && PROTECTED_NO_DELETE_MODULES.includes(moduleKey)) return false;
        if (ctx.serverVerified) return Object.values(ROUTES).includes(moduleKey) && ctx.permissions.includes(moduleKey + '.' + action.toUpperCase());
        if (ctx.active.role === 'SUPER_ADMIN') return Object.values(ROUTES).includes(moduleKey);
        return ctx.matrix[ctx.active.role]?.[moduleKey]?.view === true &&
            ctx.matrix[ctx.active.role]?.[moduleKey]?.[action] === true;
    }
    function canRoute(ctx, route) {
        return Object.hasOwn(ROUTES, route) && can(ctx, ROUTES[route], 'view');
    }
    function defaultRoute(ctx) {
        if (!ctx?.active) return null;
        const preferred = {
            SUPER_ADMIN: 'dashboard', OPS_MANAGER: 'dashboard', STORE_MANAGER: 'dashboard',
            INVENTORY_STAFF: 'inventory', ACCOUNTANT: 'costs', CASHIER: 'orders',
            SHIFT_LEADER: 'orders', BARISTA: 'orders'
        }[ctx.active.role];
        return canRoute(ctx, preferred) ? preferred : Object.keys(ROUTES).find(r => canRoute(ctx, r)) || null;
    }
    function canOperation(ctx, operation) {
        // FE-05D.2: Không cho phép bất kỳ vai trò quản trị nào (kể cả SUPER_ADMIN) chỉnh sửa thông tin cá nhân khách hàng.
        if (operation === 'customers.profile.edit') return false;
        const rule = OPERATIONS[operation];
        return !!rule && can(ctx, rule[0], rule[1]) &&
            (!rule[2] || (!ctx.serverVerified && ctx.active.role === 'SUPER_ADMIN') || ctx.permissions.includes(rule[2]));
    }
    function inScope(ctx, record, resolveRecordScope) {
        if (!ctx?.valid || !record) return false;
        const grant = ctx.active;
        if (grant.type === 'GLOBAL') return true;
        // Adapters must normalize numeric DB IDs and FE branch codes before this check.
        const scope = resolveRecordScope ? resolveRecordScope(record) : {
            market: record.marketId ?? record.market_id ?? record.marketCode,
            branch: record.branchId ?? record.branch_id ?? record.branchCode
        };
        if (!scope) return false;
        if (grant.type === 'MARKET') return id(scope.market) !== '' && id(scope.market) === grant.market;
        return id(scope.branch) !== '' && id(scope.branch) === grant.branch &&
            (!grant.market || id(scope.market) === grant.market);
    }
    function assertOperation(ctx, operation, record, resolveRecordScope) {
        if (!canOperation(ctx, operation) || record && !inScope(ctx, record, resolveRecordScope)) {
            throw new Error('Bạn không có quyền thực hiện thao tác trong phạm vi này.');
        }
        return true;
    }
    function projectFields(ctx, record) {
        if (!record || typeof record !== 'object') return record;
        if (Array.isArray(record)) return record.map(r => projectFields(ctx, r));
        const output = {};
        for (const [key, value] of Object.entries(record)) {
            if (/password|token|secret|credential/i.test(key) || ['__proto__','constructor','prototype'].includes(key)) continue;
            if (ctx?.active?.role !== 'SUPER_ADMIN' && ctx?.active?.role !== 'ACCOUNTANT' && !ctx?.permissions?.includes('FINANCE_SENSITIVE_READ') &&
                /^(costPrice|cost_price|unit_cost|cogs|grossProfit|gross_profit|profit|margin|salary|standard_hourly_cost|bankAccount|bank_account)$/i.test(key)) continue;
            if (ctx?.active?.role !== 'SUPER_ADMIN' && !ctx?.permissions?.includes('CUSTOMER_CONTACT_READ') &&
                /^(customerPhone|customer_phone|customerEmail|customer_email|shippingAddress|shipping_address|phone|email|address)$/i.test(key)) continue;
            output[key] = value && typeof value === 'object' ? projectFields(ctx, value) : value;
        }
        return output;
    }
    function rowsFor(ctx, moduleKey, rows, resolveRecordScope, action = 'view') {
        if (!can(ctx, moduleKey, action)) return [];
        return (Array.isArray(rows) ? rows : []).filter(r => inScope(ctx, r, resolveRecordScope))
            .map(r => projectFields(ctx, r));
    }
    function exportRows(ctx, moduleKey, rows, resolveRecordScope) {
        if (!can(ctx, moduleKey, 'export')) throw new Error('Bạn không có quyền xuất báo cáo.');
        return rowsFor(ctx, moduleKey, rows, resolveRecordScope, 'export');
    }
    function clearSession(local, session) {
        for (const storage of [local, session]) {
            if (!storage) continue;
            for (const key of Object.values(KEYS)) {
                try { storage.removeItem(key); } catch (_) { /* Storage may be unavailable. */ }
            }
        }
    }
    async function loadContext(api, sessionStore) {
        if (typeof window !== 'undefined' && window.ReveSession?.mode === 'INTEGRATED') {
            const account = await api.getVerifiedAuthContext();
            const ctx = contextFor(account, {});
            ctx.serverVerified = true;
            if (!ctx.valid || !defaultRoute(ctx)) throw new Error('ACCESS_NOT_CONFIGURED');
            return ctx;
        }
        const identity = api.getCurrentAdmin();
        if (!identity) throw new Error('AUTH_REQUIRED');
        const [users, permissions] = await Promise.all([
            typeof api.getCurrentAdminProfile === 'function'
                ? api.getCurrentAdminProfile().then(profile => [profile])
                : api.getAdminUsers(),
            api.getAdminRolesAndMatrix()
        ]);
        const account = users.find(u => id(u.id) === id(identity.id) && u.username === identity.username);
        // Derive claims from the account, never from the selected button or the saved session role.
        if (!account || account.status !== 'ACTIVE') throw new Error('ACCOUNT_UNAVAILABLE');
        let saved = null;
        try { saved = JSON.parse(sessionStore?.getItem(KEYS.grant) || 'null'); } catch (_) {}
        const ctx = contextFor(account, permissions.matrix, saved?.accountId === id(account.id) ? saved.grantId : null);
        if (!ctx.valid || !defaultRoute(ctx)) throw new Error('ACCESS_NOT_CONFIGURED');
        try { sessionStore?.setItem(KEYS.grant, JSON.stringify({accountId:ctx.accountId,grantId:ctx.active.id})); } catch (_) {}
        return ctx;
    }
    async function signIn(api, username, password, local, session) {
        clearSession(local, session);
        try {
            await api.login(username.trim(), password); // Only the existing authentication service.
            return await loadContext(api, session);
        } catch (error) {
            clearSession(local, session);
            throw error;
        }
    }
    function roleLabel(grant) {
        if (!grant) return '';
        if (grant.role === 'OPS_MANAGER' && grant.type === 'MARKET') return 'Quản lý thị trường';
        return ROLES.find(r => r.code === grant.role)?.name || grant.role;
    }
    function scopeLabel(grant) {
        if (!grant) return '';
        return grant.type === 'GLOBAL' ? 'Toàn hệ thống (Mock)' :
            grant.type === 'MARKET' ? 'Thị trường ' + grant.market : 'Chi nhánh ' + grant.branch;
    }
    function mountRoleBar(host, ctx, onSelect) {
        if (!host) throw new Error('ROLE_BAR_HOST_REQUIRED');
        const doc = host.ownerDocument;
        const section = doc.createElement('section');
        section.className = 'reve-role-identity';
        section.setAttribute('aria-label', 'Vai trò và phạm vi quản trị');
        const title = doc.createElement('span');
        title.className = 'reve-role-identity__label';
        title.textContent = 'Vai trò';
        section.append(title);
        const items = [...ROLES];
        for (const role of items) {
            const granted = ctx.grants.filter(g => g.role === role.code);
            for (const grant of granted.length ? granted : [null]) {
                const button = doc.createElement('button');
                button.type = 'button';
                button.className = 'reve-role-chip';
                button.disabled = !grant;
                button.setAttribute('aria-pressed', String(!!grant && grant.id === ctx.active?.id));
                const icon = doc.createElement('i');
                icon.className = 'fa-solid fa-' + role.icon;
                icon.setAttribute('aria-hidden', 'true');
                const text = doc.createElement('span');
                text.textContent = grant ? roleLabel(grant) : role.name;
                button.append(icon,text);
                if (grant?.id === ctx.active?.id) {
                    const status = doc.createElement('span');
                    status.className = 'reve-role-chip__status';
                    status.textContent = '✓ Đang dùng';
                    button.append(status);
                }
                button.title = grant ? scopeLabel(grant) : 'Tài khoản chưa được cấp vai trò này';
                if (grant) button.addEventListener('click', () => {
                    if (grant.id !== ctx.active?.id && ctx.grants.some(g => g.id === grant.id)) onSelect(grant.id);
                });
                section.append(button);
            }
        }
        const scope = doc.createElement('span');
        scope.className = 'reve-role-identity__scope';
        scope.textContent = scopeLabel(ctx.active);
        section.append(scope);
        host.replaceChildren(section);
        return section;
    }
    // Explicit integration API for Antigravity. No automatic patching of shared Admin files.
    function selectGrant(ctx, grantId, sessionStore, localStore) {
        if (ctx.serverVerified) throw new Error('ACTIVE_GRANT_API_UNAVAILABLE');
        if (!ctx.grants.some(g => g.id === grantId)) throw new Error('ROLE_NOT_GRANTED');
        sessionStore.setItem(KEYS.grant,JSON.stringify({accountId:ctx.accountId,grantId}));
        localStore.removeItem(KEYS.market);
        localStore.removeItem(KEYS.branch);
    }
    function applyNavigation(doc, ctx) {
        for (const node of doc.querySelectorAll('.sidebar-nav [data-view]')) {
            const allowed = canRoute(ctx,node.getAttribute('data-view'));
            node.hidden = !allowed;
            node.setAttribute('aria-disabled',String(!allowed));
        }
        for (const group of doc.querySelectorAll('.nav-group')) {
            if (group.querySelector('[data-view]')) group.hidden = ![...group.querySelectorAll('[data-view]')].some(n => !n.hidden);
        }
    }
    function applyActionElements(doc, ctx) {
        for (const node of doc.querySelectorAll('[data-admin-operation]')) {
            const allowed = canOperation(ctx,node.dataset.adminOperation);
            node.hidden = !allowed;
            if ('disabled' in node) node.disabled = !allowed;
            node.setAttribute('aria-disabled',String(!allowed));
        }
    }
    return Object.freeze({ROLES, ROUTES, KEYS, PROTECTED_NO_DELETE_MODULES, canonicalRole, grantsFor, contextFor, can,
        canRoute, defaultRoute, canOperation, inScope, assertOperation, projectFields,
        rowsFor, exportRows, clearSession, loadContext, signIn, roleLabel, scopeLabel,
        mountRoleBar, selectGrant, applyNavigation, applyActionElements});
});
