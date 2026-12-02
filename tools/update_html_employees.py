# -*- coding: utf-8 -*-
"""
update_html_employees.py
Updates frontend/admin/index.html to implement FE-05J requirements:
1. 3 Main Tabs: Danh sách nhân viên, Phân ca làm việc, Chấm công.
2. Tab 1: 4 KPIs (Tổng NV, Đang làm việc, Full-Time, Part-Time), Toolbar, Default table without sensitive info.
3. Tab 2: Phân ca làm việc (Lịch tuần, prev/current/next week, filters by branch/shift/staff, shift conflict checking).
4. Tab 3: Chấm công (4 KPIs: Tổng ca, Ca hoàn thành, Giờ thực tế, Ca bất thường; table with clock-in/out, status badges, adjust button).
5. Modal Employee Detail: 4 distinct tabs (1. Hồ sơ, 2. Phân công, 3. Ca & Chấm công, 4. Hiệu quả).
6. Modal Employee Form: Unified form with validation, no auto admin rights.
7. Modal Assign Shift: Add/Edit shift with conflict checks.
8. Modal Adjust Attendance: Clock-in/out correction with mandatory reason and audit log.
"""

import sys

with open('frontend/admin/index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# ==============================================================================
# SECTION 1: Upgraded #view-employees markup
# ==============================================================================
view_employees_new = """                <!-- 4. VIEW: NHÂN VIÊN & PHÂN CA (FE-05J) -->
                <section class="admin-view" id="view-employees">
                    <!-- Header Bar -->
                    <div class="inv-header-sticky-bar" style="margin-bottom: 16px;">
                        <div class="inv-header-title-wrap">
                            <h2 class="inv-header-title" style="display: flex; align-items: center; gap: 8px;">
                                <i class="fa-solid fa-users-gear" style="color: var(--color-primary, #8C292E);"></i>
                                <span>Quản Lý Nhân Viên &amp; Phân Ca</span>
                            </h2>
                            <p class="inv-header-subtitle">Đội ngũ 60 nhân sự chuỗi Rêve (56 nhân viên 6 cửa hàng &amp; 4 nhân viên hội sở), lịch phân ca và chấm công</p>
                        </div>
                        <div class="inv-header-actions-wrap" style="display: flex; gap: 8px;">
                            <div class="dropdown" style="position: relative; display: inline-block;">
                                <button type="button" class="btn-secondary" id="btnExportEmployeesExcel" onclick="ReveAdminApp.exportEmployeesExcel()" style="height: 38px; padding: 0 14px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                                    <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                    <span>Xuất Excel</span>
                                </button>
                            </div>
                            <button type="button" class="btn-primary" onclick="ReveAdminApp.openEmployeeModal()" style="height: 38px; padding: 0 16px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-user-plus"></i>
                                <span>Thêm Nhân Viên</span>
                            </button>
                        </div>
                    </div>

                    <!-- 3 Tabs Navigation (Section I & III Prompt Requirements) -->
                    <div class="inv-module-tabs-nav" style="display: flex; gap: 6px; border-bottom: 2px solid var(--color-border, #E6E1DA); margin-bottom: 20px; overflow-x: auto;">
                        <button type="button" class="inv-nav-tab active" id="empTabBtn-staff" data-emp-tab="staff" onclick="ReveAdminApp.switchEmployeeTab('staff')">
                            <i class="fa-solid fa-id-card"></i>
                            <span>1. Danh Sách Nhân Viên</span>
                            <span class="tab-badge-pill" id="badgeTotalStaff">60</span>
                        </button>
                        <button type="button" class="inv-nav-tab" id="empTabBtn-shifts" data-emp-tab="shifts" onclick="ReveAdminApp.switchEmployeeTab('shifts')">
                            <i class="fa-solid fa-calendar-days"></i>
                            <span>2. Phân Ca Làm Việc</span>
                            <span class="tab-badge-pill" id="badgeTotalShifts">126 ca/tuần</span>
                        </button>
                        <button type="button" class="inv-nav-tab" id="empTabBtn-attendance" data-emp-tab="attendance" onclick="ReveAdminApp.switchEmployeeTab('attendance')">
                            <i class="fa-solid fa-user-check"></i>
                            <span>3. Chấm Công</span>
                            <span class="tab-badge-pill" id="badgeTotalAtt" style="background-color: #E8F5E9; color: #2E7D32;">112 ca</span>
                        </button>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 1: DANH SÁCH NHÂN VIÊN -->
                    <!-- ============================================== -->
                    <div class="emp-tab-content active" id="empTabContent-staff">
                        <!-- 4 Thẻ KPI Nhân Sự (Section IV Prompt Requirements) -->
                        <div class="promo-stat-grid" style="margin-bottom: 20px;">
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Nhân Viên</span>
                                    <span class="promo-stat-val" id="kpiEmpTotal">60</span>
                                    <span class="promo-stat-sub" id="kpiEmpTotalSub">56 Cửa hàng + 4 Hội sở</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                    <i class="fa-solid fa-users"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Nhân Viên Đang Làm Việc</span>
                                    <span class="promo-stat-val" id="kpiEmpActive" style="color: #2E7D32;">60</span>
                                    <span class="promo-stat-sub">100% nhân sự đang công tác</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                    <i class="fa-solid fa-user-check"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Nhân Viên Toàn Thời Gian</span>
                                    <span class="promo-stat-val" id="kpiEmpFullTime" style="color: #512DA8;">46</span>
                                    <span class="promo-stat-sub">76.7% nhân sự nòng cốt</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                    <i class="fa-solid fa-briefcase"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Nhân Viên Bán Thời Gian</span>
                                    <span class="promo-stat-val" id="kpiEmpPartTime" style="color: #F57C00;">14</span>
                                    <span class="promo-stat-sub">Linh hoạt theo giờ cao điểm</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #FFF3E0; color: #F57C00;">
                                    <i class="fa-solid fa-clock"></i>
                                </div>
                            </div>
                        </div>

                        <!-- Toolbar Lọc & Tìm Kiếm Nhân Sự -->
                        <div class="promo-sticky-controls" style="margin-bottom: 20px;">
                            <div class="promo-toolbar">
                                <div class="promo-toolbar-header-row">
                                    <div style="font-size: 13.5px; font-weight: 600; color: var(--color-text, #2C1810);">
                                        <i class="fa-solid fa-filter" style="color: var(--color-primary, #8C292E); margin-right: 6px;"></i>
                                        <span id="empFilterCountLabel">Hiển thị 60 / 60 nhân sự</span>
                                    </div>
                                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.resetEmployeeFilters()" style="padding: 4px 10px; font-size: 12px; height: 30px;">
                                        <i class="fa-solid fa-rotate-left" style="margin-right: 4px;"></i>
                                        <span>Đặt lại bộ lọc</span>
                                    </button>
                                </div>

                                <div class="filter-inputs-row" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%;">
                                    <div class="search-input-wrap" style="flex: 1 1 240px; min-width: 180px; position: relative;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--color-text-subtle, #A39690); font-size: 13px; pointer-events: none;"></i>
                                        <input type="text" class="form-control" id="searchEmployeeInput" placeholder="Tìm theo mã NV, họ tên, SĐT, email..." style="padding-left: 32px; height: 36px; font-size: 12.5px;" oninput="ReveAdminApp.onEmployeeSearchInput(this.value)">
                                    </div>

                                    <select class="form-control form-select" id="filterEmployeeBranch" style="flex: 0 0 220px; min-width: 170px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.onEmployeeFilterChange()">
                                        <option value="all">Tất cả chi nhánh &amp; Hội sở</option>
                                        <option value="1">HCM-01: Võ Văn Ngân (Thủ Đức)</option>
                                        <option value="2">HCM-02: Lê Thánh Tôn (Quận 1)</option>
                                        <option value="3">HCM-03: Phan Văn Trị (Gò Vấp)</option>
                                        <option value="4">HN-01: Xuân Thủy (Cầu Giấy)</option>
                                        <option value="5">DN-01: Bạch Đằng (Hải Châu)</option>
                                        <option value="6">HN-02: Tràng Tiền (Hoàn Kiếm)</option>
                                        <option value="hq">Hội Sở Chính (Headquarters)</option>
                                    </select>

                                    <select class="form-control form-select" id="filterEmployeeRole" style="flex: 0 0 170px; min-width: 140px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.onEmployeeFilterChange()">
                                        <option value="all">Tất cả chức vụ</option>
                                        <option value="STORE_MANAGER">Cửa Hàng Trưởng</option>
                                        <option value="SHIFT_LEADER">Trưởng Ca</option>
                                        <option value="BARISTA">Barista Pha Chế</option>
                                        <option value="CASHIER">Thu Ngân &amp; Phục Vụ</option>
                                        <option value="WAREHOUSE_STAFF">Quản Lý Kho</option>
                                        <option value="HQ_ADMIN">Quản Trị Hội Sở</option>
                                    </select>

                                    <select class="form-control form-select" id="filterEmployeeType" style="flex: 0 0 150px; min-width: 130px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.onEmployeeFilterChange()">
                                        <option value="all">Tất cả hình thức</option>
                                        <option value="FULL_TIME">Toàn thời gian</option>
                                        <option value="PART_TIME">Bán thời gian</option>
                                    </select>

                                    <select class="form-control form-select" id="filterEmployeeStatus" style="flex: 0 0 150px; min-width: 130px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.onEmployeeFilterChange()">
                                        <option value="all">Tất cả trạng thái</option>
                                        <option value="ACTIVE">Đang làm việc</option>
                                        <option value="ON_LEAVE">Nghỉ phép</option>
                                        <option value="TERMINATED">Ngừng làm việc</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <!-- Bảng Danh Sách Nhân Viên (Section IV: Không hiển thị số giấy tờ cá nhân, địa chỉ đầy đủ hoặc mức lương trong bảng mặc định) -->
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div class="table-responsive">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th style="width: 100px;">Mã NV</th>
                                            <th style="min-width: 220px;">Họ Và Tên</th>
                                            <th style="min-width: 180px;">Chức Danh &amp; Vị Trí</th>
                                            <th style="min-width: 200px;">Chi Nhánh Làm Việc</th>
                                            <th style="width: 130px; text-align: center;">Hình Thức</th>
                                            <th style="width: 120px; text-align: center;">Ngày Bắt Đầu</th>
                                            <th style="width: 130px; text-align: center;">Trạng Thái</th>
                                            <th style="width: 120px; text-align: right;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="employeesTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>

                            <div class="pagination-footer" id="employeesPaginationFooter" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-top: 1px solid var(--color-border, #E6E1DA);">
                                <span class="pagination-info" id="employeesPaginationInfo" style="font-size: 12.5px; color: var(--color-text-subtle, #7A6E65);">Hiển thị 60 nhân sự</span>
                                <div class="pagination-buttons" id="employeesPaginationButtons" style="display: flex; gap: 6px;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 2: PHÂN CA LÀM VIỆC (LỊCH TUẦN) -->
                    <!-- ============================================== -->
                    <div class="emp-tab-content" id="empTabContent-shifts" style="display: none;">
                        <!-- 4 Thẻ KPI Phân Ca -->
                        <div class="promo-stat-grid" style="margin-bottom: 20px;">
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Ca Phân Bổ</span>
                                    <span class="promo-stat-val" id="kpiShiftTotalRuns">126 ca</span>
                                    <span class="promo-stat-sub">18 ca / ngày toàn hệ thống 6 CN</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                    <i class="fa-solid fa-calendar-check"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Ca Sáng (06:30 - 15:00)</span>
                                    <span class="promo-stat-val" id="kpiShiftMorning" style="color: #2E7D32;">42 ca</span>
                                    <span class="promo-stat-sub">Mở cửa &amp; cao điểm sáng</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                    <i class="fa-solid fa-mug-hot"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Ca Chiều (11:30 - 18:30)</span>
                                    <span class="promo-stat-val" id="kpiShiftAfternoon" style="color: #F57C00;">42 ca</span>
                                    <span class="promo-stat-sub">Tăng cường giờ nghỉ trưa</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #FFF3E0; color: #F57C00;">
                                    <i class="fa-solid fa-sun"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Ca Tối (14:30 - 23:00)</span>
                                    <span class="promo-stat-val" id="kpiShiftEvening" style="color: #512DA8;">42 ca</span>
                                    <span class="promo-stat-sub">Phục vụ tối &amp; kiểm kê cuối ngày</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                    <i class="fa-solid fa-moon"></i>
                                </div>
                            </div>
                        </div>

                        <!-- Toolbar Lọc & Điều Hướng Lịch Tuần (Section VII Prompt Requirements) -->
                        <div class="promo-sticky-controls" style="margin-bottom: 20px;">
                            <div class="promo-toolbar">
                                <div class="promo-toolbar-header-row" style="margin-bottom: 10px;">
                                    <!-- Nút Điều hướng tuần -->
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <button type="button" class="btn-secondary" id="btnShiftPrevWeek" onclick="ReveAdminApp.changeShiftWeek(-1)" style="height: 32px; padding: 0 10px; font-size: 12px;">
                                            <i class="fa-solid fa-chevron-left" style="margin-right: 4px;"></i>Tuần trước
                                        </button>
                                        <button type="button" class="btn-primary" id="btnShiftCurrentWeek" onclick="ReveAdminApp.changeShiftWeek(0)" style="height: 32px; padding: 0 12px; font-size: 12px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                                            Tuần hiện tại
                                        </button>
                                        <button type="button" class="btn-secondary" id="btnShiftNextWeek" onclick="ReveAdminApp.changeShiftWeek(1)" style="height: 32px; padding: 0 10px; font-size: 12px;">
                                            Tuần sau<i class="fa-solid fa-chevron-right" style="margin-left: 4px;"></i>
                                        </button>
                                        <span id="shiftWeekDisplayLabel" style="font-weight: 700; font-size: 13.5px; color: var(--color-text, #2C1810); margin-left: 8px;">
                                            Tuần 48 (24/11/2026 - 30/11/2026)
                                        </span>
                                    </div>

                                    <div style="display: flex; gap: 8px;">
                                        <button type="button" class="btn-secondary" onclick="ReveAdminApp.exportEmployeesExcel('shifts')" style="height: 32px; padding: 0 10px; font-size: 12px;">
                                            <i class="fa-solid fa-file-excel" style="color: #2E7D32; margin-right: 4px;"></i>Xuất Lịch Ca
                                        </button>
                                        <button type="button" class="btn-primary" onclick="ReveAdminApp.openAssignShiftModal()" style="height: 32px; padding: 0 12px; font-size: 12px;">
                                            <i class="fa-solid fa-plus" style="margin-right: 4px;"></i>Phân Ca Mới
                                        </button>
                                    </div>
                                </div>

                                <div class="filter-inputs-row" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; width: 100%;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <label style="font-size: 12.5px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Chi nhánh:</label>
                                        <select class="form-control form-select" id="filterShiftBranch" style="width: 220px; height: 34px; font-size: 12px;" onchange="ReveAdminApp.loadShiftsTable()">
                                            <option value="all">Tất cả chi nhánh</option>
                                            <option value="1">HCM-01: Võ Văn Ngân (Thủ Đức)</option>
                                            <option value="2">HCM-02: Lê Thánh Tôn (Quận 1)</option>
                                            <option value="3">HCM-03: Phan Văn Trị (Gò Vấp)</option>
                                            <option value="4">HN-01: Xuân Thủy (Cầu Giấy)</option>
                                            <option value="5">DN-01: Bạch Đằng (Hải Châu)</option>
                                            <option value="6">HN-02: Tràng Tiền (Hoàn Kiếm)</option>
                                        </select>
                                    </div>

                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <label style="font-size: 12.5px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Ca làm việc:</label>
                                        <select class="form-control form-select" id="filterShiftCode" style="width: 170px; height: 34px; font-size: 12px;" onchange="ReveAdminApp.loadShiftsTable()">
                                            <option value="all">Tất cả ca làm việc</option>
                                            <option value="MORNING">Ca Sáng (06:30 - 15:00)</option>
                                            <option value="AFTERNOON">Ca Chiều (11:30 - 18:30)</option>
                                            <option value="EVENING">Ca Tối (14:30 - 23:00)</option>
                                        </select>
                                    </div>

                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <label style="font-size: 12.5px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Nhân sự:</label>
                                        <input type="text" class="form-control" id="filterShiftStaff" placeholder="Tìm theo tên nhân sự..." style="width: 180px; height: 34px; font-size: 12px;" oninput="ReveAdminApp.loadShiftsTable()">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Bảng Lịch Phân Ca Làm Việc -->
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div class="table-responsive">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th style="width: 110px;">Ngày Làm Việc</th>
                                            <th style="min-width: 180px;">Chi Nhánh</th>
                                            <th style="width: 160px;">Ca Làm Việc</th>
                                            <th style="width: 140px;">Khung Giờ</th>
                                            <th style="width: 110px; text-align: center;">Định Biên</th>
                                            <th style="min-width: 250px;">Nhân Sự Phân Công</th>
                                            <th style="width: 120px; text-align: center;">Trạng Thái</th>
                                            <th style="width: 100px; text-align: right;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="shiftsTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 3: CHẤM CÔNG (Section VIII Prompt Requirements) -->
                    <!-- ============================================== -->
                    <div class="emp-tab-content" id="empTabContent-attendance" style="display: none;">
                        <!-- 4 Thẻ KPI Chấm Công -->
                        <div class="promo-stat-grid" style="margin-bottom: 20px;">
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Ca Phân Công</span>
                                    <span class="promo-stat-val" id="kpiAttTotalShifts" style="color: #1565C0;">112 ca</span>
                                    <span class="promo-stat-sub">Đợt ghi nhận 29 - 30/11</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                    <i class="fa-solid fa-clipboard-list"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Ca Đã Hoàn Thành</span>
                                    <span class="promo-stat-val" id="kpiAttCompletedShifts" style="color: #2E7D32;">107 ca</span>
                                    <span class="promo-stat-sub">95.5% đúng quy chuẩn giờ vào/ra</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                    <i class="fa-solid fa-circle-check"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Giờ Làm Thực Tế</span>
                                    <span class="promo-stat-val" id="kpiAttTotalHours" style="color: #512DA8;">914.5 giờ</span>
                                    <span class="promo-stat-sub">Ghi nhận từ máy chấm công</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                    <i class="fa-solid fa-business-time"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Ca Có Bất Thường</span>
                                    <span class="promo-stat-val" id="kpiAttAnomalies" style="color: #C2410C;">5 ca</span>
                                    <span class="promo-stat-sub">Đi muộn, về sớm, thiếu giờ ra</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #FFF7ED; color: #C2410C;">
                                    <i class="fa-solid fa-triangle-exclamation"></i>
                                </div>
                            </div>
                        </div>

                        <!-- Toolbar Lọc Chấm Công -->
                        <div class="promo-sticky-controls" style="margin-bottom: 20px;">
                            <div class="promo-toolbar">
                                <div class="promo-toolbar-header-row" style="margin-bottom: 8px;">
                                    <div style="font-size: 13.5px; font-weight: 600; color: var(--color-text, #2C1810);">
                                        <i class="fa-solid fa-fingerprint" style="color: var(--color-primary, #8C292E); margin-right: 6px;"></i>
                                        <span id="attFilterCountLabel">Hiển thị 112 / 112 bản ghi chấm công</span>
                                    </div>
                                    <div style="display: flex; gap: 8px;">
                                        <button type="button" class="btn-secondary" onclick="ReveAdminApp.resetAttFilters()" style="padding: 4px 10px; font-size: 12px; height: 30px;">
                                            <i class="fa-solid fa-rotate-left" style="margin-right: 4px;"></i>Đặt lại
                                        </button>
                                        <button type="button" class="btn-secondary" onclick="ReveAdminApp.exportEmployeesExcel('attendance')" style="padding: 4px 10px; font-size: 12px; height: 30px;">
                                            <i class="fa-solid fa-file-excel" style="color: #2E7D32; margin-right: 4px;"></i>Xuất Excel Chấm Công
                                        </button>
                                    </div>
                                </div>

                                <div class="filter-inputs-row" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%;">
                                    <div class="search-input-wrap" style="flex: 1 1 200px; min-width: 160px; position: relative;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--color-text-subtle, #A39690); font-size: 13px; pointer-events: none;"></i>
                                        <input type="text" class="form-control" id="searchAttInput" placeholder="Tìm theo mã NV, tên..." style="padding-left: 32px; height: 36px; font-size: 12.5px;" oninput="ReveAdminApp.loadAttendanceTable()">
                                    </div>

                                    <select class="form-control form-select" id="filterAttBranch" style="flex: 0 0 210px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.loadAttendanceTable()">
                                        <option value="all">Tất cả chi nhánh</option>
                                        <option value="1">HCM-01: Võ Văn Ngân (Thủ Đức)</option>
                                        <option value="2">HCM-02: Lê Thánh Tôn (Quận 1)</option>
                                        <option value="3">HCM-03: Phan Văn Trị (Gò Vấp)</option>
                                        <option value="4">HN-01: Xuân Thủy (Cầu Giấy)</option>
                                        <option value="5">DN-01: Bạch Đằng (Hải Châu)</option>
                                        <option value="6">HN-02: Tràng Tiền (Hoàn Kiếm)</option>
                                    </select>

                                    <select class="form-control form-select" id="filterAttStatus" style="flex: 0 0 180px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.loadAttendanceTable()">
                                        <option value="all">Tất cả trạng thái chấm công</option>
                                        <option value="COMPLETED">Đã hoàn thành</option>
                                        <option value="LATE">Đi muộn</option>
                                        <option value="EARLY_LEAVE">Về sớm</option>
                                        <option value="MISSING_CLOCK_OUT">Thiếu giờ ra</option>
                                        <option value="ABSENT">Vắng mặt</option>
                                    </select>

                                    <select class="form-control form-select" id="filterAttDate" style="flex: 0 0 160px; height: 36px; font-size: 12.5px;" onchange="ReveAdminApp.loadAttendanceTable()">
                                        <option value="all">Tất cả ngày chấm công</option>
                                        <option value="2026-11-30">Hôm nay (30/11/2026)</option>
                                        <option value="2026-11-29">Hôm qua (29/11/2026)</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <!-- Bảng Danh Sách Chấm Công -->
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div class="table-responsive">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th style="min-width: 180px;">Nhân Viên</th>
                                            <th style="min-width: 170px;">Chi Nhánh</th>
                                            <th style="width: 110px;">Ngày</th>
                                            <th style="min-width: 160px;">Ca Làm Việc</th>
                                            <th style="width: 90px; text-align: center;">Giờ Vào</th>
                                            <th style="width: 90px; text-align: center;">Giờ Ra</th>
                                            <th style="width: 100px; text-align: right;">Giờ Làm</th>
                                            <th style="width: 140px; text-align: center;">Trạng Thái</th>
                                            <th style="min-width: 180px;">Ghi Chú / Bất Thường</th>
                                            <th style="width: 100px; text-align: right;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="attendanceTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>
"""

# Find bounds of existing #view-employees in content
target_start = content.find('<!-- 4. VIEW: NHÂN VIÊN (EMPLOYEES) -->')
if target_start == -1:
    target_start = content.find('<section class="admin-view" id="view-employees">')
target_end = content.find('<!-- 5. VIEW: CHI PHÍ & LỢI NHUẬN (COSTS - FE-05N) -->')

if target_start == -1 or target_end == -1:
    print(f"Error finding bounds: start={target_start}, end={target_end}")
    sys.exit(1)

content = content[:target_start] + view_employees_new + "\n                " + content[target_end:]
print("Replaced #view-employees successfully.")

# ==============================================================================
# SECTION 2: Upgraded Modals Markup
# ==============================================================================
# Modals to replace: from <!-- Modal Xem Chi Tiết Nhân Sự (FE-05J) --> to end of form modal
modal_start = content.find('<!-- Modal Xem Chi Tiết Nhân Sự (FE-05J) -->')
if modal_start == -1:
    modal_start = content.find('<div class="modal-backdrop" id="modalEmployeeDetail">')

modal_end = content.find('<!-- Modal Thêm Khoản Chi Phí (FE-05N) -->')
if modal_end == -1:
    modal_end = content.find('<div class="modal-backdrop" id="modalAddExpenseForm">')

if modal_start == -1 or modal_end == -1:
    print(f"Error finding modal bounds: start={modal_start}, end={modal_end}")
    sys.exit(1)

modals_new = """    <!-- ======================================================== -->
    <!-- MODAL XEM CHI TIẾT NHÂN VIÊN (4 TABS) - FE-05J -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" id="modalEmployeeDetail">
        <div class="admin-modal modal-lg" role="dialog" aria-modal="true" style="max-width: 820px;">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-user" style="color: var(--color-primary, #8C292E);"></i>
                        <span id="empDetailName">Hồ Sơ Nhân Sự</span>
                        <span class="badge-status badge-completed" id="empDetailStatusBadge">Đang làm việc</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;" id="empDetailCode">Mã NV: -</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalEmployeeDetail')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <!-- 4 Tab Nav inside Detail Modal -->
            <div class="inv-module-tabs-nav" style="display: flex; gap: 6px; padding: 0 20px; border-bottom: 2px solid var(--color-border, #E6E1DA); margin-top: 6px;">
                <button type="button" class="inv-nav-tab active" id="empDetailTabBtn-profile" onclick="ReveAdminApp.switchEmployeeDetailTab('profile')">
                    <i class="fa-solid fa-address-card"></i>
                    <span>1. Hồ Sơ</span>
                </button>
                <button type="button" class="inv-nav-tab" id="empDetailTabBtn-assignment" onclick="ReveAdminApp.switchEmployeeDetailTab('assignment')">
                    <i class="fa-solid fa-route"></i>
                    <span>2. Phân Công</span>
                </button>
                <button type="button" class="inv-nav-tab" id="empDetailTabBtn-attendance" onclick="ReveAdminApp.switchEmployeeDetailTab('attendance')">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                    <span>3. Ca &amp; Chấm Công</span>
                </button>
                <button type="button" class="inv-nav-tab" id="empDetailTabBtn-performance" onclick="ReveAdminApp.switchEmployeeDetailTab('performance')">
                    <i class="fa-solid fa-chart-line"></i>
                    <span>4. Hiệu Quả</span>
                </button>
            </div>

            <div class="modal-body" style="padding: 16px 20px;">
                <!-- TAB 1: HỒ SƠ CÁ NHÂN -->
                <div class="emp-detail-subtab active" id="empDetailSubtab-profile">
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; background-color: #F8F6F4; padding: 12px 14px; border-radius: 6px; margin-bottom: 16px;">
                        <div>
                            <span style="font-size: 11px; color: var(--color-text-subtle, #7A6E65); display: block;">Hình Thức Hợp Đồng</span>
                            <strong style="font-size: 13px;" id="empDetailType">-</strong>
                        </div>
                        <div>
                            <span style="font-size: 11px; color: var(--color-text-subtle, #7A6E65); display: block;">Mức Lương Giờ</span>
                            <strong style="font-size: 13.5px; color: var(--color-primary, #8C292E);" id="empDetailWage">-</strong>
                        </div>
                        <div>
                            <span style="font-size: 11px; color: var(--color-text-subtle, #7A6E65); display: block;">Tỷ Lệ Đúng Giờ</span>
                            <strong style="font-size: 13.5px; color: #2E7D32;" id="empDetailOntime">-</strong>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; font-size: 12.5px; line-height: 1.8;">
                        <div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Họ và tên:</span> <strong id="empDetailFullName">-</strong></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Giới tính:</span> <strong id="empDetailGender">-</strong></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Ngày sinh:</span> <span id="empDetailDob">-</span></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Số điện thoại:</span> <strong id="empDetailPhone" style="color: #1565C0;">-</strong></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Email liên hệ:</span> <span id="empDetailEmail">-</span></div>
                        </div>
                        <div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Chức danh:</span> <strong id="empDetailTitle">-</strong></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Bộ phận:</span> <span id="empDetailDept">-</span></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Chi nhánh hiện tại:</span> <strong id="empDetailBranch" style="color: #2E7D32;">-</strong></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Ngày vào làm:</span> <span id="empDetailHireDate">-</span></div>
                            <div><span style="color: var(--color-text-subtle, #7A6E65);">Đánh giá chuyên môn:</span> <span id="empDetailRating" style="color: #F57C00;">-</span></div>
                        </div>
                    </div>
                </div>

                <!-- TAB 2: PHÂN CÔNG & ĐIỀU CHUYỂN -->
                <div class="emp-detail-subtab" id="empDetailSubtab-assignment" style="display: none;">
                    <div style="background-color: #FAF9F8; padding: 12px 14px; border-radius: 6px; border: 1px solid #E6E1DA; margin-bottom: 14px; font-size: 12.5px; line-height: 1.8;">
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Chi nhánh đang làm việc:</span> <strong id="empAssignCurrentBranch" style="color: #1565C0;">-</strong></div>
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Chức danh hiện tại:</span> <strong id="empAssignCurrentRole">-</strong></div>
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Quản lý trực tiếp:</span> <strong id="empAssignDirectManager" style="color: var(--color-primary, #8C292E);">-</strong></div>
                    </div>

                    <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 8px 0; color: var(--color-text, #2C1810);">
                        <i class="fa-solid fa-timeline" style="color: var(--color-primary, #8C292E); margin-right: 6px;"></i>Lịch Sử Phân Công &amp; Điều Chuyển
                    </h4>
                    <div class="table-responsive">
                        <table class="admin-table" style="font-size: 12px;">
                            <thead>
                                <tr>
                                    <th style="width: 110px;">Ngày Hiệu Lực</th>
                                    <th>Chi Nhánh / Đơn Vị</th>
                                    <th>Chức Danh Phân Công</th>
                                    <th>Ghi Chú Điều Chuyển</th>
                                </tr>
                            </thead>
                            <tbody id="empAssignHistoryBody">
                                <!-- Render tự động -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- TAB 3: CA LÀM VIỆC & CHẤM CÔNG -->
                <div class="emp-detail-subtab" id="empDetailSubtab-attendance" style="display: none;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <label style="font-size: 12px; font-weight: 600;">Kỳ chấm công:</label>
                            <select class="form-control form-select" id="empDetailMonthFilter" style="height: 32px; font-size: 12px; width: 160px;" onchange="ReveAdminApp.changeEmployeeDetailMonth(this.value)">
                                <option value="2026-11">Tháng 11/2026</option>
                                <option value="2026-10">Tháng 10/2026</option>
                            </select>
                        </div>
                        <div style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="empDetailAttStats">
                            Ca được phân công: <strong>24</strong> · Đã làm: <strong>24</strong> · Tổng giờ: <strong>176 h</strong>
                        </div>
                    </div>

                    <div class="table-responsive" style="max-height: 260px; overflow-y: auto;">
                        <table class="admin-table" style="font-size: 12px;">
                            <thead>
                                <tr>
                                    <th style="width: 95px;">Ngày</th>
                                    <th>Ca Làm Việc</th>
                                    <th style="width: 80px; text-align: center;">Giờ Vào</th>
                                    <th style="width: 80px; text-align: center;">Giờ Ra</th>
                                    <th style="width: 85px; text-align: right;">Giờ Làm</th>
                                    <th style="width: 120px; text-align: center;">Trạng Thái</th>
                                    <th>Ghi Chú</th>
                                </tr>
                            </thead>
                            <tbody id="empDetailAttendanceLogsBody">
                                <!-- Render tự động -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- TAB 4: HIỆU QUẢ LÀM VIỆC -->
                <div class="emp-detail-subtab" id="empDetailSubtab-performance" style="display: none;">
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
                        <div style="background-color: #E3F2FD; padding: 10px; border-radius: 6px; text-align: center;">
                            <span style="font-size: 11px; color: #1565C0; display: block;">Ca Hoàn Thành</span>
                            <strong style="font-size: 16px; color: #1565C0;" id="empPerfCompletedShifts">24</strong>
                        </div>
                        <div style="background-color: #E8F5E9; padding: 10px; border-radius: 6px; text-align: center;">
                            <span style="font-size: 11px; color: #2E7D32; display: block;">Tổng Giờ Công</span>
                            <strong style="font-size: 16px; color: #2E7D32;" id="empPerfHoursWorked">176 h</strong>
                        </div>
                        <div style="background-color: #EDE7F6; padding: 10px; border-radius: 6px; text-align: center;">
                            <span style="font-size: 11px; color: #512DA8; display: block;">Độ Tin Cậy Lịch Ca</span>
                            <strong style="font-size: 16px; color: #512DA8;" id="empPerfReliability">98.5%</strong>
                        </div>
                        <div style="background-color: #FFF3E0; padding: 10px; border-radius: 6px; text-align: center;">
                            <span style="font-size: 11px; color: #F57C00; display: block;">Đánh Giá Tay Nghề</span>
                            <strong style="font-size: 16px; color: #F57C00;" id="empPerfRating">4.8★</strong>
                        </div>
                    </div>

                    <!-- Khu vực chỉ số POS nếu là Cashier hoặc Store Manager -->
                    <div id="empPerfPosSection" style="background-color: #FAF9F8; padding: 14px; border-radius: 6px; border: 1px solid #E6E1DA; margin-bottom: 12px;">
                        <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 10px 0; color: #1565C0; display: flex; align-items: center; gap: 6px;">
                            <i class="fa-solid fa-cash-register"></i>Hiệu Quả Xử Lý Giao Dịch POS Được Gắn ID
                        </h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div>
                                <span style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Số Đơn Hàng POS Đã Xử Lý:</span>
                                <strong style="font-size: 15px; color: var(--color-text, #2C1810);" id="empPerfPosOrders">3.120 đơn</strong>
                            </div>
                            <div>
                                <span style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Tổng Giá Trị Giao Dịch Xử Lý:</span>
                                <strong style="font-size: 15px; color: var(--color-primary, #8C292E);" id="empPerfPosRevenue">276.800.000 đ</strong>
                            </div>
                        </div>
                    </div>

                    <!-- Ghi chú cho Barista & Nhân viên kho -->
                    <div id="empPerfNonPosNotice" style="background-color: #F8F6F4; padding: 12px 14px; border-radius: 6px; border-left: 3px solid #512DA8; font-size: 12px; color: var(--color-text, #2C1810); line-height: 1.6;">
                        <i class="fa-solid fa-circle-info" style="color: #512DA8; margin-right: 6px;"></i>
                        <strong>Quy chuẩn đánh giá nghiệp vụ:</strong> Đối với Barista, nhân viên phục vụ và quản lý kho, hiệu quả làm việc được đánh giá dựa trên tiêu chuẩn pha chế, độ chính xác xuất nhập tồn và tỷ lệ chấp hành lịch ca đúng giờ, không áp dụng chỉ tiêu doanh số cá nhân.
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalEmployeeDetail')">Đóng</button>
            </div>
        </div>
    </div>

    <!-- ======================================================== -->
    <!-- MODAL THÊM / CHỈNH SỬA NHÂN VIÊN - FE-05J -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" id="modalEmployeeForm">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-user-pen" style="color: var(--color-primary, #8C292E);"></i>
                        <span id="empFormModalTitle">Thêm Mới Nhân Viên</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Cập nhật hồ sơ nhân sự chuỗi Rêve Café &amp; Tea</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalEmployeeForm')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="formEmployee" onsubmit="event.preventDefault(); ReveAdminApp.saveEmployee();">
                <input type="hidden" id="empFormId">
                <div class="modal-body">
                    <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Mã NV (*):</label>
                            <input type="text" class="form-input" id="empFormCode" placeholder="vd: NV-061" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Họ và tên nhân viên (*):</label>
                            <input type="text" class="form-input" id="empFormName" placeholder="Họ và tên" required>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Giới tính:</label>
                            <select class="form-select" id="empFormGender">
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Số điện thoại (*):</label>
                            <input type="tel" class="form-input" id="empFormPhone" placeholder="090..." required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Email (*):</label>
                            <input type="email" class="form-input" id="empFormEmail" placeholder="user@reve.vn" required>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Chi nhánh làm việc (*):</label>
                            <select class="form-select" id="empFormBranch" required>
                                <option value="1">HCM-01: Võ Văn Ngân (Thủ Đức)</option>
                                <option value="2">HCM-02: Lê Thánh Tôn (Quận 1)</option>
                                <option value="3">HCM-03: Phan Văn Trị (Gò Vấp)</option>
                                <option value="4">HN-01: Xuân Thủy (Cầu Giấy)</option>
                                <option value="5">DN-01: Bạch Đằng (Hải Châu)</option>
                                <option value="6">HN-02: Tràng Tiền (Hoàn Kiếm)</option>
                                <option value="hq">Hội Sở Chính (Headquarters)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Chức danh / Vị trí (*):</label>
                            <select class="form-select" id="empFormRole" required>
                                <option value="STORE_MANAGER">Cửa Hàng Trưởng</option>
                                <option value="SHIFT_LEADER">Trưởng Ca Vận Hành</option>
                                <option value="BARISTA">Barista Chuyên Nghiệp</option>
                                <option value="CASHIER">Thu Ngân &amp; Phục Vụ</option>
                                <option value="WAREHOUSE_STAFF">Quản Lý Kho Hàng</option>
                                <option value="HQ_ADMIN">Quản Trị Hội Sở</option>
                            </select>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Hình thức hợp đồng:</label>
                            <select class="form-select" id="empFormType">
                                <option value="FULL_TIME">Toàn thời gian (Full-time)</option>
                                <option value="PART_TIME">Bán thời gian (Part-time)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Mức lương giờ (VNĐ/giờ) (*):</label>
                            <input type="number" class="form-input" id="empFormWage" step="1000" min="20000" placeholder="vd: 40000" required>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Ngày vào làm:</label>
                            <input type="date" class="form-input" id="empFormHireDate">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Trạng thái làm việc:</label>
                            <select class="form-select" id="empFormStatus">
                                <option value="ACTIVE">Đang làm việc</option>
                                <option value="ON_LEAVE">Nghỉ phép</option>
                                <option value="TERMINATED">Ngừng làm việc</option>
                            </select>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Ghi chú nhân sự:</label>
                        <textarea class="form-input" id="empFormNote" rows="2" placeholder="Ghi chú điều chuyển, chứng chỉ, kỹ năng..."></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalEmployeeForm')">Hủy</button>
                    <button type="submit" class="btn-primary" style="background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-floppy-disk" style="margin-right: 4px;"></i>
                        <span>Lưu Hồ Sơ Nhân Viên</span>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ======================================================== -->
    <!-- MODAL PHÂN CA MỚI / CHỈNH SỬA CA - FE-05J -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" id="modalAssignShift">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-calendar-plus" style="color: var(--color-primary, #8C292E);"></i>
                        <span id="assignShiftModalTitle">Phân Ca Làm Việc Mới</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Sắp xếp nhân sự phục vụ theo ca và kiểm tra trùng lặp</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalAssignShift')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="formAssignShift" onsubmit="event.preventDefault(); ReveAdminApp.saveShiftAssignment();">
                <input type="hidden" id="assignShiftId">
                <div class="modal-body">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Chi nhánh làm việc (*):</label>
                            <select class="form-select" id="assignShiftBranch" required onchange="ReveAdminApp.onShiftBranchChanged()">
                                <option value="1">HCM-01: Võ Văn Ngân (Thủ Đức)</option>
                                <option value="2">HCM-02: Lê Thánh Tôn (Quận 1)</option>
                                <option value="3">HCM-03: Phan Văn Trị (Gò Vấp)</option>
                                <option value="4">HN-01: Xuân Thủy (Cầu Giấy)</option>
                                <option value="5">DN-01: Bạch Đằng (Hải Châu)</option>
                                <option value="6">HN-02: Tràng Tiền (Hoàn Kiếm)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Ngày làm việc (*):</label>
                            <input type="date" class="form-input" id="assignShiftDate" required>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Ca làm việc (*):</label>
                            <select class="form-select" id="assignShiftCode" required>
                                <option value="MORNING">Ca Sáng (06:30 - 15:00)</option>
                                <option value="AFTERNOON">Ca Chiều (11:30 - 18:30)</option>
                                <option value="EVENING">Ca Tối (14:30 - 23:00)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Định biên số lượng NV:</label>
                            <input type="number" class="form-input" id="assignShiftHeadcount" min="1" max="10" value="3" required>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Chọn nhân sự phân công vào ca (*):</label>
                        <div id="assignShiftStaffList" style="max-height: 180px; overflow-y: auto; border: 1px solid #E6E1DA; border-radius: 6px; padding: 8px 10px; background-color: #FAF9F8;">
                            <!-- Checkboxes rendered dynamically -->
                        </div>
                        <small style="font-size: 11px; color: var(--color-text-subtle, #7A6E65); display: block; margin-top: 4px;">
                            <i class="fa-solid fa-shield-halved" style="color: #1565C0; margin-right: 4px;"></i>Hệ thống tự động kiểm tra trùng ca và chặn phân ca đồng thời tại 2 chi nhánh.
                        </small>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalAssignShift')">Hủy</button>
                    <button type="submit" class="btn-primary" style="background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-calendar-check" style="margin-right: 4px;"></i>
                        <span>Lưu Phân Ca</span>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- ======================================================== -->
    <!-- MODAL ĐIỀU CHỈNH CHẤM CÔNG - FE-05J -->
    <!-- ======================================================== -->
    <div class="modal-backdrop" id="modalAdjustAttendance">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-clock" style="color: var(--color-primary, #8C292E);"></i>
                        <span>Điều Chỉnh Giờ Chấm Công</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Yêu cầu ghi nhận lý do điều chỉnh và lưu vết lịch sử kiểm toán</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalAdjustAttendance')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="formAdjustAttendance" onsubmit="event.preventDefault(); ReveAdminApp.saveAttendanceAdjustment();">
                <input type="hidden" id="adjustAttId">
                <div class="modal-body">
                    <div style="background-color: #FAF9F8; padding: 10px 14px; border-radius: 6px; border: 1px solid #E6E1DA; margin-bottom: 14px; font-size: 12.5px; line-height: 1.7;">
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Nhân sự:</span> <strong id="adjustAttStaffName" style="color: #1565C0;">-</strong></div>
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Chi nhánh &amp; Ngày:</span> <span id="adjustAttBranchAndDate">-</span></div>
                        <div><span style="color: var(--color-text-subtle, #7A6E65);">Ca làm việc:</span> <strong id="adjustAttShift">-</strong></div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Giờ vào mới (*):</label>
                            <input type="time" class="form-input" id="adjustAttClockIn" required>
                            <small style="font-size: 11px; color: var(--color-text-subtle, #7A6E65);" id="adjustAttBeforeIn">Giá trị trước: -</small>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Giờ ra mới (*):</label>
                            <input type="time" class="form-input" id="adjustAttClockOut" required>
                            <small style="font-size: 11px; color: var(--color-text-subtle, #7A6E65);" id="adjustAttBeforeOut">Giá trị trước: -</small>
                        </div>
                    </div>

                    <div class="form-group" style="margin-bottom: 12px;">
                        <label class="form-label">Trạng thái sau điều chỉnh (*):</label>
                        <select class="form-select" id="adjustAttStatus" required>
                            <option value="COMPLETED">Đã hoàn thành (Hợp lệ)</option>
                            <option value="LATE">Đi muộn</option>
                            <option value="EARLY_LEAVE">Về sớm</option>
                            <option value="ABSENT">Vắng mặt có phép</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Lý do điều chỉnh (*) (Bắt buộc theo Section VIII):</label>
                        <textarea class="form-input" id="adjustAttReason" rows="2" placeholder="vd: Máy chấm công vân tay mất kết nối, nhân viên quên quẹt thẻ ra..." required></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalAdjustAttendance')">Hủy</button>
                    <button type="submit" class="btn-primary" style="background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-check" style="margin-right: 4px;"></i>
                        <span>Xác Nhận Điều Chỉnh</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
"""

content = content[:modal_start] + modals_new + "\n\n    " + content[modal_end:]
print("Replaced modals successfully.")

with open('frontend/admin/index.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated frontend/admin/index.html successfully!")
