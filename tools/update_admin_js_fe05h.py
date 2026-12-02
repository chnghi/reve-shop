path = 'frontend/admin/admin.js'
text = open(path, encoding='utf-8').read()

# 1. Wire switchTab for accounts and activity-logs
old_switch = '''            case 'accounts':
            case 'activity-logs':
                // Đã hiển thị thẻ view placeholder đồng bộ phong cách Admin REVE
                break;'''
new_switch = '''            case 'accounts':
                loadAccountsView();
                break;
            case 'activity-logs':
                loadActivityLogsView();
                break;'''
if old_switch not in text:
    raise RuntimeError('Could not locate switchTab accounts/activity-logs case')
text = text.replace(old_switch, new_switch)

# 2. Update btnOpenAddAdminModal listener to call openAdminAccountModal() cleanly
text = text.replace(
    "document.getElementById('btnOpenAddAdminModal')?.addEventListener('click', () => openModal('modalAdminUserForm'));",
    "document.getElementById('btnOpenAddAdminModal')?.addEventListener('click', () => openAdminAccountModal());"
)

# 3. Update loadSettings, handleSaveStoreSettings, handleSaveAdminUser, and append Accounts + RBAC + Central Audit Logs controllers
old_settings_block_start = text.find('    // ========================================================\n    // 8. CÀI ĐẶT CỬA HÀNG & NHÂN VIÊN')
old_settings_block_end = text.find('    // ========================================================\n    // HÀM PHỤ TRỢ GIAO DIỆN & MODAL', old_settings_block_start)
if old_settings_block_start == -1 or old_settings_block_end == -1:
    raise RuntimeError('Could not locate loadSettings block')

new_settings_block = '''    // ========================================================
    // 8. CÀI ĐẶT CỬA HÀNG, TÀI KHOẢN, PHÂN QUYỀN & NHẬT KÝ (FE-05H)
    // ========================================================
    const fe05hState = {
        accountsTab: 'users',
        auditPage: 1,
        auditPageSize: 15
    };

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
                setInputValue('settingFreeShippingMin', settings.freeShippingMinOrder || 200000);
                setInputValue('settingTaxRate', settings.taxRate !== undefined ? settings.taxRate : 8);
                setInputValue('settingLowStockThreshold', settings.lowStockThreshold || 15);
                if (document.getElementById('settingPaymentBank') && settings.paymentBank) {
                    document.getElementById('settingPaymentBank').value = settings.paymentBank;
                }
            }

            const users = await ReveAdminAPI.getAdminUsers();
            renderAdminUsersTable(users);

            const logs = await ReveAdminAPI.getAuditLogs(50);
            renderAdminAuditLogs(logs);
        } catch (e) {
            console.error('Lỗi tải cài đặt:', e);
            showToast('Không thể tải cài đặt: ' + e.message, 'error');
        }
    }

    function renderAdminAuditLogs(logs) {
        const tbody = document.getElementById('adminAuditLogsTbody');
        if (!tbody) return;
        if (!logs || logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--color-text-muted); padding: 16px;">Chưa có nhật ký thao tác nào.</td></tr>';
            return;
        }
        tbody.innerHTML = logs.map(renderAuditLogRowHtml).join('');
    }

    function renderAuditLogRowHtml(log) {
        const resultMap = {
            SUCCESS: { label: 'Thành công', cls: 'success' },
            PAYMENT_CONFIRMED: { label: 'Thành công', cls: 'success' },
            TRIGGERED_DOWNLOAD: { label: 'Xuất file', cls: 'success' },
            INITIATED: { label: 'Đã ghi nhận', cls: 'success' },
            BLOCKED: { label: 'Bị chặn', cls: 'blocked' },
            DENIED_PERMISSION: { label: 'Từ chối quyền', cls: 'denied' },
            CANCELLED: { label: 'Đã hủy', cls: 'cancelled' },
            FAILED: { label: 'Thất bại', cls: 'denied' }
        };
        const typeMap = {
            PRODUCT: 'Sản phẩm',
            CATEGORY: 'Danh mục',
            TOPPING: 'Topping',
            ORDER: 'Đơn hàng',
            REPORT: 'Báo cáo / DSS',
            PRICING: 'Bảng giá',
            INVENTORY: 'Kho hàng',
            ACCOUNT: 'Tài khoản & RBAC',
            SETTINGS: 'Cài đặt',
            SYSTEM: 'Hệ thống'
        };
        const timeText = log.timestampVN || (log.timestamp ? new Date(log.timestamp).toLocaleString('vi-VN') : '--');
        const actorName = log.fullName || log.username || 'Hệ thống';
        const actorRole = ReveAdminAPI.formatRoleName(log.role || log.roleName);
        const objType = typeMap[log.targetType] || log.targetType || 'Hệ thống';
        const objName = log.targetName || (log.targetId ? `#${log.targetId}` : '--');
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
                <td style="font-size: 12.5px;">${escapeHtml(log.actionDesc || log.actionType || '')}</td>
                <td style="text-align: center;">
                    <span class="audit-result-badge ${resInfo.cls}">${escapeHtml(resInfo.label)}</span>
                </td>
            </tr>
        `;
    }

    function renderAdminUsersTable(users) {
        const tbody = document.getElementById('adminUsersTbody');
        if (!tbody) return;
        tbody.innerHTML = users.map(u => {
            const stCls = u.status === 'ACTIVE' ? 'badge-completed' : 'badge-cancelled';
            const stLabel = u.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa';
            return `
                <tr>
                    <td><strong>${escapeHtml(u.username)}</strong></td>
                    <td>${escapeHtml(u.fullName)}</td>
                    <td><span style="font-size: 11.5px; font-weight: 600; color: var(--color-primary);">${escapeHtml(ReveAdminAPI.formatRoleName(u.role))}</span></td>
                    <td><span class="badge-status ${stCls}">${stLabel}</span></td>
                </tr>
            `;
        }).join('');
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
                shippingFee: Number(document.getElementById('settingShippingFee')?.value) || 15000,
                freeShippingMinOrder: Number(document.getElementById('settingFreeShippingMin')?.value) || 200000,
                taxRate: Number(document.getElementById('settingTaxRate')?.value) || 8,
                lowStockThreshold: Number(document.getElementById('settingLowStockThreshold')?.value) || 15,
                paymentBank: document.getElementById('settingPaymentBank')?.value || 'MBBANK'
            });
            showToast('Đã lưu cấu hình thông tin & vận hành hệ thống!', 'success');
            if (state.currentView === 'settings') loadSettings();
        } catch (err) {
            showToast('Lỗi lưu cài đặt: ' + err.message, 'error');
        }
    }

    async function openAdminAccountModal(userId = null) {
        const form = document.getElementById('formAdminUser');
        if (form) form.reset();
        const idEl = document.getElementById('adminFormUserId');
        const userEl = document.getElementById('adminFormUsername');
        const titleEl = document.getElementById('modalAdminUserTitle');
        const passEl = document.getElementById('adminFormPassword');

        if (userId) {
            const users = await ReveAdminAPI.getAdminUsers();
            const u = users.find(x => x.id === Number(userId));
            if (u) {
                if (idEl) idEl.value = u.id;
                if (titleEl) titleEl.textContent = `Cập Nhật Tài Khoản: ${u.username}`;
                if (userEl) { userEl.value = u.username; userEl.readOnly = true; }
                setInputValue('adminFormEmpCode', u.employeeCode || '');
                setInputValue('adminFormFullName', u.fullName || '');
                setInputValue('adminFormEmail', u.email || '');
                if (passEl) { passEl.value = ''; passEl.required = false; passEl.placeholder = 'Để trống nếu giữ nguyên mật khẩu'; }
                if (document.getElementById('adminFormRole')) document.getElementById('adminFormRole').value = u.role || 'STORE_MANAGER';
                if (document.getElementById('adminFormScopeBranch')) document.getElementById('adminFormScopeBranch').value = u.scopeBranch || 'ALL';
            }
        } else {
            if (idEl) idEl.value = '';
            if (titleEl) titleEl.textContent = 'Tạo Tài Khoản Quản Trị Mới';
            if (userEl) { userEl.value = ''; userEl.readOnly = false; }
            if (passEl) { passEl.value = 'reve123456'; passEl.required = true; passEl.placeholder = ''; }
        }
        openModal('modalAdminUserForm');
    }

    async function handleSaveAdminUser(e) {
        e.preventDefault();
        try {
            const id = document.getElementById('adminFormUserId')?.value || null;
            const username = document.getElementById('adminFormUsername')?.value;
            const employeeCode = document.getElementById('adminFormEmpCode')?.value?.trim() || null;
            const fullName = document.getElementById('adminFormFullName')?.value;
            const email = document.getElementById('adminFormEmail')?.value;
            const password = document.getElementById('adminFormPassword')?.value;
            const role = document.getElementById('adminFormRole')?.value;
            const scopeBranch = document.getElementById('adminFormScopeBranch')?.value || 'ALL';

            await ReveAdminAPI.saveAdminUser({ id: id ? Number(id) : null, username, employeeCode, fullName, email, password, role, scopeBranch });
            showToast(id ? `Đã cập nhật tài khoản "${fullName}"!` : `Đã tạo tài khoản "${fullName}" thành công!`, 'success');
            closeModal('modalAdminUserForm');
            if (state.currentView === 'accounts') await loadAccountsView();
            else if (state.currentView === 'settings') await loadSettings();
        } catch (err) {
            showToast('Lỗi lưu tài khoản: ' + err.message, 'error');
        }
    }

    // ---- VIEW: TÀI KHOẢN & PHÂN QUYỀN (FE-05H) ----
    async function loadAccountsView() {
        try {
            const allUsers = await ReveAdminAPI.getAdminUsers();
            const activeCount = allUsers.filter(u => u.status === 'ACTIVE').length;
            const lockedCount = allUsers.filter(u => u.status !== 'ACTIVE').length;
            setElText('kpiAccountsTotal', allUsers.length);
            setElText('kpiAccountsActive', activeCount);
            setElText('kpiAccountsRoles', '7');
            setElText('kpiAccountsLocked', lockedCount);

            await filterAccountsTable();
            await renderRbacMatrix();
            switchAccountsTab(fe05hState.accountsTab || 'users');
        } catch (err) {
            console.error('[FE-05H] loadAccountsView error:', err);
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

    async function filterAccountsTable() {
        const search = document.getElementById('accSearchInput')?.value || '';
        const role = document.getElementById('accRoleFilter')?.value || 'ALL';
        const scopeBranch = document.getElementById('accBranchFilter')?.value || 'ALL';
        const status = document.getElementById('accStatusFilter')?.value || 'ALL';

        const users = await ReveAdminAPI.getAdminUsers({ search, role, scopeBranch, status });
        setElText('accCountLabel', `${users.length} tài khoản`);

        const tbody = document.getElementById('accountsUsersTbody');
        if (!tbody) return;
        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--color-text-muted);">Không tìm thấy tài khoản phù hợp.</td></tr>';
            return;
        }
        tbody.innerHTML = users.map(u => {
            const stCls = u.status === 'ACTIVE' ? 'badge-completed' : 'badge-cancelled';
            const stLabel = u.status === 'ACTIVE' ? 'Hoạt động' : 'Đang khóa';
            const scopeLabel = (!u.scopeBranch || u.scopeBranch === 'ALL') ? 'Toàn chuỗi (HQ)' : u.scopeBranch;
            const lastLogin = u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('vi-VN') : 'Chưa đăng nhập';
            const lockIcon = u.status === 'ACTIVE' ? 'fa-lock' : 'fa-lock-open';
            const lockTitle = u.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản';
            return `
                <tr>
                    <td><strong>${escapeHtml(u.username)}</strong></td>
                    <td>
                        <div style="font-weight:600;">${escapeHtml(u.fullName)}</div>
                        ${u.employeeCode ? `<div style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(u.employeeCode)}</div>` : ''}
                    </td>
                    <td style="font-size:12px;">${escapeHtml(u.email || '—')}</td>
                    <td><span style="font-size:12px; font-weight:600; color:var(--color-primary);">${escapeHtml(ReveAdminAPI.formatRoleName(u.role))}</span></td>
                    <td><span class="badge" style="background:#F4EFE8; color:#5C4B45; padding:3px 8px; border-radius:4px; font-size:11.5px;">${escapeHtml(scopeLabel)}</span></td>
                    <td style="font-size:12px; color:var(--color-text-muted);">${escapeHtml(lastLogin)}</td>
                    <td style="text-align:center;"><span class="badge-status ${stCls}">${stLabel}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                        <button type="button" class="btn-icon" title="Chỉnh sửa phân quyền" onclick="ReveAdminApp.openAdminAccountModal(${u.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="${lockTitle}" onclick="ReveAdminApp.toggleAdminAccountLock(${u.id})">
                            <i class="fa-solid ${lockIcon}"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function toggleAdminAccountLock(userId) {
        try {
            const res = await ReveAdminAPI.toggleAdminUserStatus(userId);
            showToast(`Đã ${res.status === 'LOCKED' ? 'khóa' : 'mở khóa'} tài khoản ${res.username}!`, 'success');
            await loadAccountsView();
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function renderRbacMatrix() {
        const roleCode = document.getElementById('rbacRoleSelect')?.value || 'OPS_MANAGER';
        const { roles, modules, matrix } = await ReveAdminAPI.getAdminRolesAndMatrix();
        const roleInfo = roles.find(r => r.code === roleCode);
        setElText('rbacRoleDesc', roleInfo ? `${roleInfo.description} (Phạm vi: ${roleInfo.scope === 'ALL' ? 'Toàn chuỗi' : 'Chi nhánh'})` : '');

        const rolePerms = matrix[roleCode] || {};
        const isSuper = roleCode === 'SUPER_ADMIN';
        const tbody = document.getElementById('accountsRbacTbody');
        if (!tbody) return;
        tbody.innerHTML = modules.map(m => {
            const p = rolePerms[m.key] || {};
            const mkBox = (act) => `<input type="checkbox" ${p[act] ? 'checked' : ''} ${isSuper ? 'disabled' : ''} onchange="ReveAdminApp.onRbacPermToggle('${roleCode}','${m.key}','${act}',this.checked)" aria-label="${m.label} - ${act}">`;
            return `
                <tr>
                    <td><strong>${escapeHtml(m.label)}</strong></td>
                    <td style="text-align:center;">${mkBox('view')}</td>
                    <td style="text-align:center;">${mkBox('create')}</td>
                    <td style="text-align:center;">${mkBox('edit')}</td>
                    <td style="text-align:center;">${mkBox('delete')}</td>
                    <td style="text-align:center;">${mkBox('export')}</td>
                </tr>
            `;
        }).join('');
    }

    async function onRbacPermToggle(roleCode, moduleKey, actionKey, checked) {
        try {
            await ReveAdminAPI.updateRolePermission(roleCode, moduleKey, actionKey, checked);
            showToast(`Đã cập nhật quyền [${actionKey}] phân hệ ${moduleKey} cho ${roleCode}`, 'success');
        } catch (err) {
            showToast(err.message, 'error');
            await renderRbacMatrix();
        }
    }

    async function exportRbacExcel() {
        try {
            showToast('Đang xuất danh sách tài khoản & ma trận RBAC...', 'info');
            const res = await ReveAdminAPI.exportRbacExcel();
            showToast(`Đã xuất file ${res.fileName}`, 'success');
        } catch (err) {
            showToast('Lỗi xuất Excel: ' + err.message, 'error');
        }
    }

    // ---- VIEW: NHẬT KÝ HOẠT ĐỘNG TẬP TRUNG (FE-05H) ----
    async function loadActivityLogsView() {
        try {
            const search = document.getElementById('auditSearchInput')?.value || '';
            const targetType = document.getElementById('auditTypeFilter')?.value || 'ALL';
            const result = document.getElementById('auditResultFilter')?.value || 'ALL';

            const res = await ReveAdminAPI.getAuditLogsFiltered({
                search, targetType, result,
                page: fe05hState.auditPage,
                pageSize: fe05hState.auditPageSize
            });

            setElText('kpiAuditTotal', formatNumberVi(res.kpis.totalAll));
            setElText('kpiAuditSuccess', formatNumberVi(res.kpis.successCount));
            setElText('kpiAuditBlocked', formatNumberVi(res.kpis.blockedCount));
            setElText('kpiAuditSecurity', formatNumberVi(res.kpis.securityFinanceCount));
            setElText('auditCountLabel', `${res.total} bản ghi`);

            const tbody = document.getElementById('centralAuditLogsTbody');
            if (tbody) {
                if (res.data.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--color-text-muted);">Không có bản ghi kiểm toán phù hợp bộ lọc.</td></tr>';
                } else {
                    tbody.innerHTML = res.data.map(renderAuditLogRowHtml).join('');
                }
            }

            setElText('auditPaginationInfo', `Trang ${res.page} / ${res.totalPages} (Tổng ${res.total} bản ghi)`);
            const btns = document.getElementById('auditPaginationButtons');
            if (btns) {
                let bHtml = '';
                if (res.page > 1) bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAuditPage(${res.page - 1})">&laquo; Trước</button>`;
                if (res.page < res.totalPages) bHtml += `<button type="button" class="btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="ReveAdminApp.setAuditPage(${res.page + 1})">Sau &raquo;</button>`;
                btns.innerHTML = bHtml;
            }
        } catch (err) {
            console.error('[FE-05H] loadActivityLogsView error:', err);
        }
    }

    function onAuditFilterChange() {
        fe05hState.auditPage = 1;
        loadActivityLogsView();
    }

    function resetAuditFilters() {
        if (document.getElementById('auditSearchInput')) document.getElementById('auditSearchInput').value = '';
        if (document.getElementById('auditTypeFilter')) document.getElementById('auditTypeFilter').value = 'ALL';
        if (document.getElementById('auditResultFilter')) document.getElementById('auditResultFilter').value = 'ALL';
        onAuditFilterChange();
    }

    function setAuditPage(p) {
        fe05hState.auditPage = p;
        loadActivityLogsView();
    }

    async function exportAuditLogsExcel() {
        try {
            const res = await ReveAdminAPI.exportAuditLogsExcel();
            showToast(`Đã xuất file kiểm toán ${res.fileName} (${res.rowCount} dòng)`, 'success');
        } catch (err) {
            showToast('Lỗi xuất nhật ký: ' + err.message, 'error');
        }
    }

'''

text = text[:old_settings_block_start] + new_settings_block + text[old_settings_block_end:]

# 4. Export FE-05H methods on window.ReveAdminApp
if 'loadAccountsView,' not in text:
    text = text.replace(
        '        loadSettings,',
        '''        loadSettings,
        loadAccountsView,
        switchAccountsTab,
        filterAccountsTable,
        openAdminAccountModal,
        toggleAdminAccountLock,
        renderRbacMatrix,
        onRbacPermToggle,
        exportRbacExcel,
        loadActivityLogsView,
        onAuditFilterChange,
        resetAuditFilters,
        setAuditPage,
        exportAuditLogsExcel,'''
    )

open(path, 'w', encoding='utf-8').write(text)
print('Updated admin.js successfully for FE-05H!')
