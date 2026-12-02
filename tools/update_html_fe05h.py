path = 'frontend/admin/index.html'
html = open(path, encoding='utf-8').read()

# 1. Replace #view-accounts
acc_start = html.find('                <!-- 6. VIEW: TÀI KHOẢN & PHÂN QUYỀN (ACCOUNTS) -->')
acc_end = html.find('                <!-- 7. VIEW: NHẬT KÝ HOẠT ĐỘNG (ACTIVITY-LOGS) -->', acc_start)
if acc_start == -1 or acc_end == -1:
    raise RuntimeError('Could not find #view-accounts')

new_accounts_html = '''                <!-- 6. VIEW: TÀI KHOẢN & PHÂN QUYỀN (FE-05H) -->
                <section class="admin-view" id="view-accounts">
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Tài Khoản &amp; Phân Quyền Quản Trị (FE-05H)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>7 Vai Trò DB V2
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Quản lý tài khoản nhân sự quản trị (Hội sở &amp; 6 Chi nhánh), phân phạm vi dữ liệu và ma trận phân quyền RBAC trên 12 phân hệ.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <button type="button" class="btn-secondary" id="btnExportRbacExcel" onclick="ReveAdminApp.exportRbacExcel()" style="height: 36px; font-size: 13px;">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Excel Phân Quyền</span>
                            </button>
                            <button type="button" class="btn-primary" id="btnOpenCreateAccountModal" onclick="ReveAdminApp.openAdminAccountModal()" style="height: 36px; font-size: 13px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                                <i class="fa-solid fa-user-plus"></i>
                                <span>Tạo Tài Khoản Mới</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 KPI TÀI KHOẢN & RBAC -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Tài Khoản Quản Trị</span>
                                <span class="promo-stat-val" id="kpiAccountsTotal" style="color: #1565C0;">0</span>
                                <span class="promo-stat-sub">Liên kết Hội sở &amp; 6 Cửa hàng trưởng</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;"><i class="fa-solid fa-users"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Đang Hoạt Động</span>
                                <span class="promo-stat-val" id="kpiAccountsActive" style="color: #2E7D32;">0</span>
                                <span class="promo-stat-sub">Đủ quyền truy cập theo vai trò</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;"><i class="fa-solid fa-user-check"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Vai Trò RBAC (DB V2)</span>
                                <span class="promo-stat-val" id="kpiAccountsRoles" style="color: #8C292E;">7</span>
                                <span class="promo-stat-sub">Super Admin &rarr; Kho vận / Thu ngân</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FBEBEB; color: #8C292E;"><i class="fa-solid fa-shield-halved"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tài Khoản Bị Khóa</span>
                                <span class="promo-stat-val" id="kpiAccountsLocked" style="color: #C62828;">0</span>
                                <span class="promo-stat-sub">Tạm ngưng truy cập hệ thống</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFEBEE; color: #C62828;"><i class="fa-solid fa-user-lock"></i></div>
                        </div>
                    </div>

                    <!-- TAB NAVIGATION -->
                    <div class="tab-nav-bar">
                        <button type="button" class="tab-nav-btn active" id="accountsTabBtn-users" onclick="ReveAdminApp.switchAccountsTab('users')">
                            <i class="fa-solid fa-users-gear"></i> 1. Danh Sách Tài Khoản &amp; Phạm Vi
                        </button>
                        <button type="button" class="tab-nav-btn" id="accountsTabBtn-rbac" onclick="ReveAdminApp.switchAccountsTab('rbac')">
                            <i class="fa-solid fa-table-cells"></i> 2. Ma Trận Phân Quyền RBAC (7 Vai Trò)
                        </button>
                    </div>

                    <!-- TAB 1: DANH SÁCH TÀI KHOẢN -->
                    <div class="accounts-tab-content active" id="accountsTabContent-users">
                        <div class="admin-card table-card">
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                                    <div class="search-box" style="position: relative; width: 230px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle); font-size: 12px;"></i>
                                        <input type="text" id="accSearchInput" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px; width: 100%;" placeholder="Tìm tên, username, mã NV..." oninput="ReveAdminApp.filterAccountsTable()">
                                    </div>
                                    <select id="accRoleFilter" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.filterAccountsTable()">
                                        <option value="ALL">Tất cả vai trò</option>
                                        <option value="SUPER_ADMIN">Quản trị viên toàn hệ thống</option>
                                        <option value="OPS_MANAGER">Giám đốc vận hành chuỗi</option>
                                        <option value="STORE_MANAGER">Cửa hàng trưởng</option>
                                        <option value="SHIFT_LEADER">Trưởng ca</option>
                                        <option value="INVENTORY_STAFF">Nhân viên kho vận</option>
                                        <option value="ORDER_MANAGER">Quản lý đơn hàng</option>
                                    </select>
                                    <select id="accBranchFilter" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.filterAccountsTable()">
                                        <option value="ALL">Tất cả phạm vi</option>
                                        <option value="HCM-01">HCM-01 (Võ Văn Ngân)</option>
                                        <option value="HCM-02">HCM-02 (Lê Thánh Tôn)</option>
                                        <option value="HCM-03">HCM-03 (Phan Văn Trị)</option>
                                        <option value="HN-01">HN-01 (Xuân Thủy)</option>
                                        <option value="HN-02">HN-02 (Tràng Tiền)</option>
                                        <option value="DN-01">DN-01 (Bạch Đằng)</option>
                                    </select>
                                    <select id="accStatusFilter" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.filterAccountsTable()">
                                        <option value="ALL">Tất cả trạng thái</option>
                                        <option value="ACTIVE">Đang hoạt động</option>
                                        <option value="LOCKED">Đang khóa</option>
                                    </select>
                                </div>
                                <span id="accCountLabel" style="font-size: 12.5px; color: var(--color-text-subtle);">11 tài khoản</span>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" style="font-size: 13px;">
                                    <thead>
                                        <tr>
                                            <th>Tài Khoản</th>
                                            <th>Họ Tên &amp; Mã NV</th>
                                            <th>Email Công Vụ</th>
                                            <th>Vai Trò (DB V2)</th>
                                            <th>Phạm Vi Dữ Liệu</th>
                                            <th>Đăng Nhập Cuối</th>
                                            <th style="text-align: center;">Trạng Thái</th>
                                            <th style="text-align: right;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="accountsUsersTbody"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- TAB 2: MA TRẬN PHÂN QUYỀN RBAC -->
                    <div class="accounts-tab-content" id="accountsTabContent-rbac" style="display: none;">
                        <div class="admin-card table-card">
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                                    <label for="rbacRoleSelect" style="font-size: 13px; font-weight: 600;">Chọn vai trò cấu hình:</label>
                                    <select id="rbacRoleSelect" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.renderRbacMatrix()">
                                        <option value="SUPER_ADMIN">SUPER_ADMIN — Quản trị viên toàn hệ thống</option>
                                        <option value="OPS_MANAGER" selected>OPS_MANAGER — Giám đốc vận hành chuỗi</option>
                                        <option value="STORE_MANAGER">STORE_MANAGER — Cửa hàng trưởng</option>
                                        <option value="SHIFT_LEADER">SHIFT_LEADER — Trưởng ca</option>
                                        <option value="BARISTA">BARISTA — Nhân viên pha chế</option>
                                        <option value="CASHIER">CASHIER — Nhân viên thu ngân</option>
                                        <option value="INVENTORY_STAFF">INVENTORY_STAFF — Nhân viên kho vận</option>
                                    </select>
                                </div>
                                <span id="rbacRoleDesc" style="font-size: 12.5px; color: var(--color-text-subtle);">—</span>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" style="font-size: 13px;">
                                    <thead>
                                        <tr>
                                            <th>Phân Hệ Nghiệp Vụ (12 Modules)</th>
                                            <th style="text-align: center; width: 100px;">Xem</th>
                                            <th style="text-align: center; width: 100px;">Tạo Mới</th>
                                            <th style="text-align: center; width: 100px;">Chỉnh Sửa</th>
                                            <th style="text-align: center; width: 110px;">Xóa Vĩnh Viễn</th>
                                            <th style="text-align: center; width: 130px;">Xuất Excel / Duyệt</th>
                                        </tr>
                                    </thead>
                                    <tbody id="accountsRbacTbody"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>

'''

html = html[:acc_start] + new_accounts_html + html[acc_end:]

# 2. Replace #view-activity-logs
act_start = html.find('                <!-- 7. VIEW: NHẬT KÝ HOẠT ĐỘNG (ACTIVITY-LOGS) -->')
act_end = html.find('                </section>', act_start) + len('                </section>')
if act_start == -1 or act_end == -1:
    raise RuntimeError('Could not find #view-activity-logs')

new_activity_html = '''                <!-- 7. VIEW: NHẬT KÝ HOẠT ĐỘNG & KIỂM TOÁN (FE-05H) -->
                <section class="admin-view" id="view-activity-logs">
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Nhật Ký Hoạt Động &amp; Kiểm Toán Hệ Thống (FE-05H)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-shield-check" style="margin-right: 4px;"></i>Audit Trail
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Tra cứu tập trung toàn bộ thao tác nhạy cảm: phân quyền, cài đặt hệ thống, điều chỉnh giá, xóa dữ liệu, xuất báo cáo.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center;">
                            <button type="button" class="btn-secondary" id="btnRefreshCentralAudit" onclick="ReveAdminApp.loadActivityLogsView()" style="height: 36px; font-size: 13px;">
                                <i class="fa-solid fa-rotate"></i>
                                <span>Làm mới</span>
                            </button>
                            <button type="button" class="btn-secondary" id="btnExportAuditExcel" onclick="ReveAdminApp.exportAuditLogsExcel()" style="height: 36px; font-size: 13px;">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Nhật Ký Excel</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 KPI KIỂM TOÁN -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Sự Kiện Ghi Nhận</span>
                                <span class="promo-stat-val" id="kpiAuditTotal" style="color: #1565C0;">0</span>
                                <span class="promo-stat-sub">Toàn bộ nhật ký lưu vết</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;"><i class="fa-solid fa-list-check"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Thao Tác Thành Công</span>
                                <span class="promo-stat-val" id="kpiAuditSuccess" style="color: #2E7D32;">0</span>
                                <span class="promo-stat-sub">Đã thực thi hợp lệ</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;"><i class="fa-solid fa-circle-check"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Bị Chặn / Từ Chối Quyền</span>
                                <span class="promo-stat-val" id="kpiAuditBlocked" style="color: #C62828;">0</span>
                                <span class="promo-stat-sub">Vi phạm ràng buộc hoặc RBAC</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFEBEE; color: #C62828;"><i class="fa-solid fa-ban"></i></div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Bảo Mật, Giá &amp; Tài Chính</span>
                                <span class="promo-stat-val" id="kpiAuditSecurity" style="color: #8C292E;">0</span>
                                <span class="promo-stat-sub">Phân quyền, cài đặt, bảng giá</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FBEBEB; color: #8C292E;"><i class="fa-solid fa-lock"></i></div>
                        </div>
                    </div>

                    <div class="admin-card table-card">
                        <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                                <div class="search-box" style="position: relative; width: 240px;">
                                    <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle); font-size: 12px;"></i>
                                    <input type="text" id="auditSearchInput" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px; width: 100%;" placeholder="Tìm người dùng, đối tượng, hành động..." oninput="ReveAdminApp.onAuditFilterChange()">
                                </div>
                                <select id="auditTypeFilter" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.onAuditFilterChange()">
                                    <option value="ALL">Tất cả phân hệ</option>
                                    <option value="ACCOUNT">Tài khoản &amp; Phân quyền</option>
                                    <option value="SETTINGS">Cài đặt hệ thống</option>
                                    <option value="PRICING">Bảng giá</option>
                                    <option value="ORDER">Đơn hàng</option>
                                    <option value="PRODUCT">Sản phẩm</option>
                                    <option value="INVENTORY">Kho hàng</option>
                                    <option value="REPORT">Báo cáo &amp; DSS</option>
                                </select>
                                <select id="auditResultFilter" class="filter-select" style="height: 36px; font-size: 13px;" onchange="ReveAdminApp.onAuditFilterChange()">
                                    <option value="ALL">Tất cả kết quả</option>
                                    <option value="SUCCESS">Thành công</option>
                                    <option value="BLOCKED_GROUP">Bị chặn / Từ chối quyền</option>
                                    <option value="TRIGGERED_DOWNLOAD">Xuất file tải xuống</option>
                                </select>
                                <button type="button" class="btn-secondary" onclick="ReveAdminApp.resetAuditFilters()" style="height: 36px; font-size: 12px;">
                                    <i class="fa-solid fa-rotate-left"></i> Đặt lại
                                </button>
                            </div>
                            <span id="auditCountLabel" style="font-size: 12.5px; color: var(--color-text-subtle);">0 bản ghi</span>
                        </div>
                        <div class="table-responsive">
                            <table class="admin-table" style="font-size: 12.5px;">
                                <thead>
                                    <tr>
                                        <th style="width: 155px;">Thời Điểm</th>
                                        <th style="width: 200px;">Người Thực Hiện</th>
                                        <th style="width: 170px;">Phân Hệ / Đối Tượng</th>
                                        <th>Chi Tiết Hành Động</th>
                                        <th style="width: 135px; text-align: center;">Kết Quả</th>
                                    </tr>
                                </thead>
                                <tbody id="centralAuditLogsTbody"></tbody>
                            </table>
                        </div>
                        <div class="pagination-footer" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; border-top: 1px solid var(--color-border);">
                            <span id="auditPaginationInfo" style="font-size: 12.5px; color: var(--color-text-subtle);">Trang 1 / 1</span>
                            <div id="auditPaginationButtons" style="display: flex; gap: 6px;"></div>
                        </div>
                    </div>
                </section>'''

html = html[:act_start] + new_activity_html + html[act_end:]

# 3. Enhance #view-settings right card & form with VAT/Freeship/Threshold + quick links to #accounts & #activity-logs
old_form_btn = '''                                <button type="submit" class="btn-primary" style="margin-top: 8px;">
                                    <i class="fa-solid fa-floppy-disk"></i>
                                    <span>Lưu Cài Đặt Cửa Hàng</span>
                                </button>'''
new_form_fields = '''                                <div class="form-row">
                                    <div class="form-group">
                                        <label class="form-label">Đơn tối thiểu Freeship (VNĐ):</label>
                                        <input type="number" class="form-input" id="settingFreeShippingMin" value="200000">
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Thuế VAT niêm yết (%):</label>
                                        <input type="number" class="form-input" id="settingTaxRate" value="8" min="0" max="20">
                                    </div>
                                </div>
                                <div class="form-row">
                                    <div class="form-group">
                                        <label class="form-label">Ngưỡng cảnh báo tồn kho (%):</label>
                                        <input type="number" class="form-input" id="settingLowStockThreshold" value="15">
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Cổng thanh toán VietQR:</label>
                                        <select class="form-select" id="settingPaymentBank">
                                            <option value="MBBANK">MB Bank — Rêve Official (Đang bật)</option>
                                            <option value="VIETCOMBANK">Vietcombank — Rêve Treasury</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" class="btn-primary" style="margin-top: 8px;">
                                    <i class="fa-solid fa-floppy-disk"></i>
                                    <span>Lưu Cài Đặt Hệ Thống</span>
                                </button>'''
if old_form_btn not in html:
    raise RuntimeError('Could not find formStoreSettings submit button')
html = html.replace(old_form_btn, new_form_fields)

# 4. Upgrade #modalAdminUserForm with edit ID, employeeCode, scopeBranch, and all 7 V2 roles
old_modal_start = html.find('    <!-- 7. Modal thêm nhân viên quản trị -->')
old_modal_end = html.find('    <!-- 8. Modal xác nhận / chặn xóa an toàn (FE-05B.5) -->', old_modal_start)
if old_modal_start == -1 or old_modal_end == -1:
    raise RuntimeError('Could not find modalAdminUserForm')

new_modal_html = '''    <!-- 7. Modal thêm / cập nhật tài khoản quản trị (FE-05H) -->
    <div class="modal-backdrop" id="modalAdminUserForm">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true" style="max-width: 520px;">
            <div class="modal-header">
                <h3 class="modal-title" id="modalAdminUserTitle">Thêm Tài Khoản Quản Trị</h3>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalAdminUserForm')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="formAdminUser">
                <input type="hidden" id="adminFormUserId" value="">
                <div class="modal-body">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Tên đăng nhập (*):</label>
                            <input type="text" class="form-input" id="adminFormUsername" placeholder="vd: khoi.vu" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Mã nhân viên (tùy chọn):</label>
                            <input type="text" class="form-input" id="adminFormEmpCode" placeholder="vd: NV-005">
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Họ và tên (*):</label>
                        <input type="text" class="form-input" id="adminFormFullName" placeholder="vd: Vũ Minh Khôi" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Email công vụ:</label>
                            <input type="email" class="form-input" id="adminFormEmail" placeholder="nv@reve.vn">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Mật khẩu (*):</label>
                            <input type="password" class="form-input" id="adminFormPassword" value="reve123456">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Vai trò phân quyền (DB V2) (*):</label>
                            <select class="form-select" id="adminFormRole">
                                <option value="SUPER_ADMIN">Quản trị viên toàn hệ thống (SUPER_ADMIN)</option>
                                <option value="OPS_MANAGER">Giám đốc vận hành chuỗi (OPS_MANAGER)</option>
                                <option value="STORE_MANAGER" selected>Cửa hàng trưởng (STORE_MANAGER)</option>
                                <option value="SHIFT_LEADER">Trưởng ca (SHIFT_LEADER)</option>
                                <option value="BARISTA">Nhân viên pha chế (BARISTA)</option>
                                <option value="CASHIER">Nhân viên thu ngân (CASHIER)</option>
                                <option value="INVENTORY_STAFF">Nhân viên kho vận (INVENTORY_STAFF)</option>
                                <option value="ORDER_MANAGER">Quản lý đơn hàng (ORDER_MANAGER)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Phạm vi chi nhánh:</label>
                            <select class="form-select" id="adminFormScopeBranch">
                                <option value="ALL">Toàn chuỗi (Hội sở HQ)</option>
                                <option value="HCM-01">HCM-01 — Rêve Võ Văn Ngân</option>
                                <option value="HCM-02">HCM-02 — Rêve Lê Thánh Tôn</option>
                                <option value="HCM-03">HCM-03 — Rêve Phan Văn Trị</option>
                                <option value="HN-01">HN-01 — Rêve Xuân Thủy</option>
                                <option value="HN-02">HN-02 — Rêve Tràng Tiền</option>
                                <option value="DN-01">DN-01 — Rêve Bạch Đằng</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalAdminUserForm')">Hủy</button>
                    <button type="submit" id="btnSaveAdminUserSubmit" class="btn-primary">
                        <i class="fa-solid fa-user-check"></i>
                        <span>Lưu Tài Khoản</span>
                    </button>
                </div>
            </form>
        </div>
    </div>

'''

html = html[:old_modal_start] + new_modal_html + html[old_modal_end:]
open(path, 'w', encoding='utf-8').write(html)
print('Updated index.html successfully for FE-05H!')
