# -*- coding: utf-8 -*-
"""
update_html_costs.py
Upgrades #view-costs in frontend/admin/index.html to implement 4 tabs:
1. Tổng quan tài chính (Overview & P&L Statement & Trends & Break-even)
2. Chi phí vận hành (OPEX Ledger & Categories & KPIs)
3. Giá vốn & Biên lợi nhuận (COGS & Product Margins Analysis)
4. Hiệu quả chi nhánh (Branch Benchmark & Space/Labor Productivity)
"""

import sys

with open('frontend/admin/index.html', 'r', encoding='utf-8') as f:
    content = f.read()

start_marker = '<!-- 5. VIEW: CHI PHÍ & LỢI NHUẬN (COSTS - FE-05N) -->'
end_marker = '<!-- 6. VIEW: TÀI KHOẢN & PHÂN QUYỀN (ACCOUNTS) -->'

start_pos = content.find(start_marker)
end_pos = content.find(end_marker)

if start_pos == -1 or end_pos == -1:
    print(f"Error finding bounds: start={start_pos}, end={end_pos}")
    sys.exit(1)

new_costs_html = """<!-- 5. VIEW: CHI PHÍ & LỢI NHUẬN (COSTS - FE-05N) -->
                <section class="admin-view" id="view-costs">
                    <!-- HEADER BAR -->
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Quản Lý Chi Phí &amp; Lợi Nhuận (FE-05N)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>Đối Soát DB V2
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Báo cáo tài chính quản trị nội bộ chuỗi Rêve Café &amp; Tea: Doanh thu thuần, Giá vốn (COGS), Chi phí vận hành (OPEX) và Hiệu quả 6 chi nhánh.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <!-- Bộ lọc Chi Nhánh -->
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label for="costsBranchFilter" style="font-size: 12px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Phạm vi:</label>
                                <select id="costsBranchFilter" class="form-input form-select" style="min-width: 190px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.changeCostsFilters()">
                                    <option value="ALL">Toàn Chuỗi (Hợp nhất)</option>
                                    <option value="HCM-01">HCM-01 - Võ Văn Ngân (Thủ Đức)</option>
                                    <option value="HCM-02">HCM-02 - Lê Thánh Tôn (Quận 1)</option>
                                    <option value="HCM-03">HCM-03 - Phan Văn Trị (Gò Vấp)</option>
                                    <option value="HN-01">HN-01 - Xuân Thủy (Cầu Giấy)</option>
                                    <option value="HN-02">HN-02 - Tràng Tiền (Hoàn Kiếm)</option>
                                    <option value="DN-01">DN-01 - Bạch Đằng (Hải Châu)</option>
                                    <option value="HQ">Văn Phòng Hội Sở (Chi phí chung)</option>
                                </select>
                            </div>
                            <!-- Bộ lọc Kỳ Báo Cáo -->
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label for="costsPeriodFilter" style="font-size: 12px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Kỳ báo cáo:</label>
                                <select id="costsPeriodFilter" class="form-input form-select" style="min-width: 160px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.changeCostsFilters()">
                                    <option value="this_month">Tháng 11/2026</option>
                                    <option value="last_month">Tháng 10/2026</option>
                                    <option value="this_quarter">Quý 4/2026</option>
                                    <option value="this_year">Năm 2026</option>
                                    <option value="all_time">Toàn Thời Gian</option>
                                </select>
                            </div>
                            <!-- Nút Ghi Nhận Chi Phí -->
                            <button type="button" class="btn-primary" style="height: 36px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);" onclick="ReveAdminApp.openAddExpenseModal()">
                                <i class="fa-solid fa-plus"></i>
                                <span>Ghi Nhận Chi Phí</span>
                            </button>
                            <!-- Nút Xuất Excel -->
                            <button type="button" class="btn-secondary" style="height: 36px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;" onclick="ReveAdminApp.exportCostsExcel()">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Excel Tài Chính</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 THẺ KPI ĐỘNG CHÍNH (Section V.1 Prompt Requirements) -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <!-- KPI 1: Doanh Thu Thuần -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Doanh Thu Thuần</span>
                                <span class="promo-stat-val" id="costsKpiNetRevenue" style="color: #1565C0;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubRevenue">Đang tải dữ liệu...</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                <i class="fa-solid fa-coins"></i>
                            </div>
                        </div>

                        <!-- KPI 2: Lợi Nhuận Gộp -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Lợi Nhuận Gộp</span>
                                <span class="promo-stat-val" id="costsKpiGrossProfit" style="color: #00897B;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubGrossMargin">Biên LN gộp: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E0F2F1; color: #00897B;">
                                <i class="fa-solid fa-chart-line"></i>
                            </div>
                        </div>

                        <!-- KPI 3: Chi Phí Vận Hành (OPEX) -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Chi Phí Vận Hành (OPEX)</span>
                                <span class="promo-stat-val" id="costsKpiOpex" style="color: #C2410C;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubOpex">Tỷ lệ OPEX: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFF7ED; color: #C2410C;">
                                <i class="fa-solid fa-file-invoice-dollar"></i>
                            </div>
                        </div>

                        <!-- KPI 4: Lợi Nhuận Sau Chi Phí Vận Hành -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Lợi Nhuận Sau Chi Phí Vận Hành</span>
                                <span class="promo-stat-val" id="costsKpiOperatingProfit" style="color: #2E7D32;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubProfit">Biên LN sau CPVH: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-scale-balanced"></i>
                            </div>
                        </div>
                    </div>

                    <!-- 4 TABS NAVIGATION (Section IV Prompt Requirements) -->
                    <div class="tab-nav-bar" style="display: flex; gap: 8px; border-bottom: 2px solid var(--color-border, #E6E1DA); margin-bottom: 18px; overflow-x: auto;">
                        <button type="button" class="tab-nav-btn active" id="costsTabBtn-overview" onclick="ReveAdminApp.switchCostsTab('overview')">
                            <i class="fa-solid fa-chart-pie" style="margin-right: 6px;"></i>1. Tổng Quan Tài Chính
                        </button>
                        <button type="button" class="tab-nav-btn" id="costsTabBtn-expenses" onclick="ReveAdminApp.switchCostsTab('expenses')">
                            <i class="fa-solid fa-receipt" style="margin-right: 6px;"></i>2. Chi Phí Vận Hành
                        </button>
                        <button type="button" class="tab-nav-btn" id="costsTabBtn-cogs" onclick="ReveAdminApp.switchCostsTab('cogs')">
                            <i class="fa-solid fa-calculator" style="margin-right: 6px;"></i>3. Giá Vốn &amp; Biên Lợi Nhuận
                        </button>
                        <button type="button" class="tab-nav-btn" id="costsTabBtn-benchmark" onclick="ReveAdminApp.switchCostsTab('benchmark')">
                            <i class="fa-solid fa-store" style="margin-right: 6px;"></i>4. Hiệu Quả Chi Nhánh
                        </button>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 1: TỔNG QUAN TÀI CHÍNH & P&L (OVERVIEW)     -->
                    <!-- ============================================== -->
                    <div class="costs-tab-content active" id="costsTabContent-overview">
                        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; align-items: start; margin-bottom: 20px;">
                            <!-- CỘT TRÁI: BẢNG KẾT QUẢ KINH DOANH P&L -->
                            <div class="admin-card table-card">
                                <div style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center;">
                                    <div>
                                        <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--color-text, #2C1810);">Báo Cáo Kết Quả Hoạt Động Kinh Doanh</h4>
                                        <p style="margin: 2px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="costsPnlReportScope">Đơn vị: Toàn Chuỗi Rêve Café &amp; Tea | Kỳ: Tháng 11/2026</p>
                                    </div>
                                    <span class="badge" id="costsPnlStatusBadge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 10px; border-radius: 4px; font-size: 12px;">ĐẠT ĐỊNH BIÊN</span>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table" id="costsPnlTable" style="font-size: 13px;">
                                        <thead>
                                            <tr style="background-color: #F8F6F4;">
                                                <th style="width: 48%;">Khoản Mục Tài Chính</th>
                                                <th style="width: 26%; text-align: right;">Giá Trị (VNĐ)</th>
                                                <th style="width: 14%; text-align: right;">Tỷ Trọng (%)</th>
                                                <th style="width: 12%; text-align: center;">Định Mức</th>
                                            </tr>
                                        </thead>
                                        <tbody id="costsPnlTableBody">
                                            <!-- Render tự động -->
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <!-- CỘT PHẢI: CƠ CẤU CHI PHÍ & ĐIỂM HÒA VỐN & BIẾN ĐỘNG -->
                            <div style="display: flex; flex-direction: column; gap: 16px;">
                                <!-- Card 1: Cơ Cấu Chi Phí Hoạt Động -->
                                <div class="admin-card" style="padding: 16px 18px;">
                                    <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-chart-pie" style="color: var(--color-primary, #8C292E);"></i>
                                        <span>Cơ Cấu Chi Phí / Doanh Thu</span>
                                    </h4>
                                    <div id="costsStructureBars" style="display: flex; flex-direction: column; gap: 12px;">
                                        <!-- Render động -->
                                    </div>
                                </div>

                                <!-- Card 2: Phân Tích Biến Động MoM (Section IX) -->
                                <div class="admin-card" style="padding: 16px 18px;">
                                    <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-arrow-trend-up" style="color: #2E7D32;"></i>
                                        <span>Biến Động Kỳ Này So Với Kỳ Trước</span>
                                    </h4>
                                    <div id="costsVarianceBox" style="font-size: 12.5px; display: flex; flex-direction: column; gap: 8px;">
                                        <!-- Render động -->
                                    </div>
                                </div>

                                <!-- Card 3: Phân Tích Điểm Hòa Vốn (Break-even Analysis) -->
                                <div class="admin-card" style="padding: 16px 18px;">
                                    <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-bullseye" style="color: #1565C0;"></i>
                                        <span>Phân Tích Điểm Hòa Vốn</span>
                                    </h4>
                                    <div style="display: flex; flex-direction: column; gap: 10px; font-size: 13px;">
                                        <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 6px;">
                                            <span style="color: #616161;">Doanh thu hòa vốn:</span>
                                            <strong id="costsBreakEvenRevenue" style="color: var(--color-text, #2C1810);">—</strong>
                                        </div>
                                        <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 6px;">
                                            <span style="color: #616161;">Sản lượng hòa vốn:</span>
                                            <strong id="costsBreakEvenCups" style="color: var(--color-text, #2C1810);">—</strong>
                                        </div>
                                        <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 6px;">
                                            <span style="color: #616161;">Giá trị đơn trung bình (AOV):</span>
                                            <strong id="costsBreakEvenAov" style="color: #1565C0;">—</strong>
                                        </div>
                                        <div style="display: flex; justify-content: space-between; padding-bottom: 2px;">
                                            <span style="color: #616161;">Biên độ an toàn hoạt động:</span>
                                            <strong id="costsSafetyMargin" style="color: #2E7D32;">—</strong>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- KHUNG BIỂU ĐỒ XU HƯỚNG TÀI CHÍNH 6 THÁNG GẦN NHẤT (Section V.3) -->
                        <div class="admin-card" style="padding: 16px 20px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 1px solid #E6E1DA; padding-bottom: 10px;">
                                <div>
                                    <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-chart-column" style="color: var(--color-primary, #8C292E);"></i>
                                        <span>Xu Hướng Doanh Thu, Chi Phí &amp; Lợi Nhuận 6 Tháng Gần Nhất (T06 - T11/2026)</span>
                                    </h4>
                                    <p style="margin: 2px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">Tăng trưởng doanh thu và duy trì ổn định biên lợi nhuận sau chi phí vận hành (~12.2%).</p>
                                </div>
                                <span class="badge" style="background-color: #EDE7F6; color: #512DA8; font-weight: 600; padding: 4px 8px; font-size: 11.5px;">6 Tháng Hoạt Động</span>
                            </div>
                            <div id="costsHistoricalTrendBars" style="display: flex; flex-direction: column; gap: 10px;">
                                <!-- Render tự động biểu đồ xu hướng -->
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 2: CHI PHÍ VẬN HÀNH (OPEX LEDGER)           -->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-expenses" style="display: none;">
                        <!-- 4 THẺ KPI CHI PHÍ VẬN HÀNH (Section VI.2) -->
                        <div class="promo-stat-grid" style="margin-bottom: 18px;">
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Chi Phí Vận Hành</span>
                                    <span class="promo-stat-val" id="opexKpiTotal" style="color: var(--color-primary, #8C292E);">1.927.904.732 đ</span>
                                    <span class="promo-stat-sub">Bao gồm 6 Cửa hàng &amp; Hội sở</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #FBE9E7; color: var(--color-primary, #8C292E);">
                                    <i class="fa-solid fa-file-invoice-dollar"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Chi Phí Mặt Bằng</span>
                                    <span class="promo-stat-val" id="opexKpiRent" style="color: #1565C0;">740.000.000 đ</span>
                                    <span class="promo-stat-sub">38.4% tổng OPEX toàn hệ thống</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                    <i class="fa-solid fa-building"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Chi Phí Quỹ Lương Nhân Sự</span>
                                    <span class="promo-stat-val" id="opexKpiLabor" style="color: #512DA8;">631.804.730 đ</span>
                                    <span class="promo-stat-sub">32.8% tổng OPEX chuỗi</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                    <i class="fa-solid fa-users"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Chi Phí Vận Hành Khác</span>
                                    <span class="promo-stat-val" id="opexKpiOther" style="color: #2E7D32;">556.100.002 đ</span>
                                    <span class="promo-stat-sub">Điện nước, bảo trì, tiếp thị, ERP</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                    <i class="fa-solid fa-bolt"></i>
                                </div>
                            </div>
                        </div>

                        <div class="admin-card table-card">
                            <!-- THANH CÔNG CỤ TÌM KIẾM & LỌC PHIẾU CHI -->
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; flex: 1;">
                                    <!-- Tìm kiếm -->
                                    <div class="search-box" style="position: relative; min-width: 240px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle, #7A6E65); font-size: 12px;"></i>
                                        <input type="text" id="costsExpenseSearch" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px;" placeholder="Tìm theo mã phiếu, nội dung chi..." oninput="ReveAdminApp.filterCostsExpenses()">
                                    </div>
                                    <!-- Lọc Danh Mục -->
                                    <select id="costsExpenseCategoryFilter" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.filterCostsExpenses()">
                                        <option value="ALL">Tất cả khoản mục OPEX</option>
                                        <option value="RENT">Mặt bằng cửa hàng</option>
                                        <option value="LABOR">Nhân sự &amp; Lương thưởng</option>
                                        <option value="UTILITIES">Điện nước viễn thông</option>
                                        <option value="DEPRECIATION">Khấu hao máy &amp; Fitout</option>
                                        <option value="MAINTENANCE">Bảo trì cơ sở vật chất</option>
                                        <option value="MARKETING">Tiếp thị &amp; Quảng cáo</option>
                                        <option value="ADMIN">Quản lý &amp; Phần mềm ERP</option>
                                    </select>
                                    <!-- Lọc Tính Chất -->
                                    <select id="costsExpenseNatureFilter" class="form-input form-select" style="min-width: 160px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.filterCostsExpenses()">
                                        <option value="ALL">Tất cả tính chất</option>
                                        <option value="DIRECT_STORE">Chi phí trực tiếp cửa hàng</option>
                                        <option value="OPERATING_OVERHEAD">Chi phí chung Hội sở HQ</option>
                                    </select>
                                </div>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="costsExpenseCountLabel">Hiển thị: 0 phiếu</span>
                                    <button type="button" class="btn-secondary" style="height: 36px; font-size: 12.5px; display: inline-flex; align-items: center; gap: 6px;" onclick="ReveAdminApp.exportExpensesOnlyExcel()">
                                        <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                        <span>Xuất Sổ Chi Phí</span>
                                    </button>
                                </div>
                            </div>

                            <!-- BẢNG DANH SÁCH CHI PHÍ -->
                            <div class="table-responsive">
                                <table class="admin-table" id="costsExpensesTable" style="font-size: 13px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 150px;">Mã Phiếu Chi</th>
                                            <th style="width: 105px;">Ngày Ghi Nhận</th>
                                            <th style="width: 140px;">Đơn Vị Chi</th>
                                            <th>Khoản Mục Chi Phí</th>
                                            <th style="width: 130px; text-align: center;">Tính Chất</th>
                                            <th style="width: 140px; text-align: right;">Số Tiền (VNĐ)</th>
                                            <th style="width: 110px; text-align: center;">Trạng Thái</th>
                                            <th>Nội Dung / Diễn Giải</th>
                                            <th style="width: 70px; text-align: center;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="costsExpensesTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>

                            <!-- PHÂN TRANG -->
                            <div class="table-pagination" style="padding: 12px 18px; border-top: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center;">
                                <div style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="costsExpensePaginationInfo">Trang 1 / 1</div>
                                <div style="display: flex; gap: 6px;" id="costsExpensePaginationControls">
                                    <!-- Render động -->
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 3: GIÁ VỐN & BIÊN LỢI NHUẬN (COGS & MARGINS)-->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-cogs" style="display: none;">
                        <!-- 4 THẺ KPI GIÁ VỐN (Section VII.1) -->
                        <div class="promo-stat-grid" style="margin-bottom: 18px;">
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tổng Giá Vốn Hàng Bán (COGS)</span>
                                    <span class="promo-stat-val" id="cogsKpiTotal" style="color: #C2410C;">1.065.732.703 đ</span>
                                    <span class="promo-stat-sub">Tiêu hao nguyên vật liệu toàn chuỗi</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #FFF7ED; color: #C2410C;">
                                    <i class="fa-solid fa-calculator"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Tỷ Lệ Giá Vốn / Doanh Thu Thuần</span>
                                    <span class="promo-stat-val" id="cogsKpiRatio" style="color: #1565C0;">31.25%</span>
                                    <span class="promo-stat-sub">Đạt định mức chuẩn F&amp;B ($\le 32\%$)</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                    <i class="fa-solid fa-percent"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Lợi Nhuận Gộp (Gross Profit)</span>
                                    <span class="promo-stat-val" id="cogsKpiGrossProfit" style="color: #2E7D32;">2.344.537.151 đ</span>
                                    <span class="promo-stat-sub">Doanh thu thuần trừ giá vốn</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                    <i class="fa-solid fa-coins"></i>
                                </div>
                            </div>
                            <div class="promo-stat-card">
                                <div class="promo-stat-info">
                                    <span class="promo-stat-label">Biên Lợi Nhuận Gộp Chuỗi</span>
                                    <span class="promo-stat-val" id="cogsKpiGrossMargin" style="color: #512DA8;">68.75%</span>
                                    <span class="promo-stat-sub">Sức mạnh định giá &amp; tối ưu BOM</span>
                                </div>
                                <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                    <i class="fa-solid fa-chart-pie"></i>
                                </div>
                            </div>
                        </div>

                        <!-- BẢNG PHÂN TÍCH GIÁ VỐN THEO SẢN PHẨM / SKU (Section VII.2) -->
                        <div class="admin-card table-card">
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; flex: 1;">
                                    <!-- Tìm kiếm món -->
                                    <div class="search-box" style="position: relative; min-width: 220px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle, #7A6E65); font-size: 12px;"></i>
                                        <input type="text" id="cogsProductSearch" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px;" placeholder="Tìm theo tên món, mã SKU..." oninput="ReveAdminApp.filterProductMargins()">
                                    </div>
                                    <!-- Lọc Danh Mục -->
                                    <select id="cogsProductCategoryFilter" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.filterProductMargins()">
                                        <option value="ALL">Tất cả danh mục món</option>
                                        <option value="Cà phê">Cà phê</option>
                                        <option value="Trà &amp; Trà Sữa">Trà &amp; Trà Sữa</option>
                                        <option value="Bánh ngọt">Bánh ngọt</option>
                                        <option value="Đóng gói">Sản phẩm đóng gói</option>
                                    </select>
                                    <!-- Lọc Đánh Giá Biên LN -->
                                    <select id="cogsProductMarginGradeFilter" class="form-input form-select" style="min-width: 160px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.filterProductMargins()">
                                        <option value="ALL">Tất cả mức biên lợi nhuận</option>
                                        <option value="HIGH">Biên LN Rất Cao (&gt; 70%)</option>
                                        <option value="STANDARD">Đạt Định Biên (62% - 70%)</option>
                                        <option value="CONTROL">Cần Kiểm Soát (&lt; 62%)</option>
                                    </select>
                                </div>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="cogsProductCountLabel">Hiển thị: 24 món</span>
                                    <button type="button" class="btn-secondary" style="height: 36px; font-size: 12.5px; display: inline-flex; align-items: center; gap: 6px;" onclick="ReveAdminApp.exportCogsExcel()">
                                        <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                        <span>Xuất Excel Giá Vốn</span>
                                    </button>
                                </div>
                            </div>

                            <div class="table-responsive">
                                <table class="admin-table" id="cogsProductTable" style="font-size: 13px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 110px;">Mã SKU</th>
                                            <th style="min-width: 200px;">Tên Sản Phẩm / Món</th>
                                            <th style="width: 130px;">Danh Mục</th>
                                            <th style="width: 110px; text-align: right;">Sản Lượng Bán</th>
                                            <th style="width: 110px; text-align: right;">Giá Bán</th>
                                            <th style="width: 130px; text-align: right;">Doanh Thu Thuần</th>
                                            <th style="width: 120px; text-align: right;">Giá Vốn (COGS)</th>
                                            <th style="width: 130px; text-align: right;">Lợi Nhuận Gộp</th>
                                            <th style="width: 110px; text-align: center;">Biên LN (%)</th>
                                            <th style="width: 130px; text-align: center;">Đánh Giá</th>
                                        </tr>
                                    </thead>
                                    <tbody id="cogsProductTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 4: HIỆU QUẢ CHI NHÁNH & NĂNG SUẤT (BENCHMARK)-->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-benchmark" style="display: none;">
                        <!-- MA TRẬN ĐỐI SOÁT TÀI CHÍNH 6 CHI NHÁNH -->
                        <div class="admin-card table-card" style="margin-bottom: 20px;">
                            <div style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--color-text, #2C1810);">Ma Trận Đối Soát Tài Chính 6 Chi Nhánh</h4>
                                    <p style="margin: 2px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">So sánh Doanh thu thuần, Giá vốn COGS, Mặt bằng, Quỹ lương và Lợi nhuận sau chi phí vận hành.</p>
                                </div>
                                <span class="badge" style="background-color: #E3F2FD; color: #1565C0; font-weight: 600; padding: 4px 10px; border-radius: 4px; font-size: 12px;">3 Thị Trường Trọng Điểm</span>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" id="costsBenchmarkTable" style="font-size: 13px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th>Mã CN</th>
                                            <th>Chi Nhánh</th>
                                            <th style="text-align: right;">Doanh Thu Thuần</th>
                                            <th style="text-align: right;">Giá Vốn (COGS)</th>
                                            <th style="text-align: center;">% COGS</th>
                                            <th style="text-align: right;">Mặt Bằng</th>
                                            <th style="text-align: right;">Nhân Sự</th>
                                            <th style="text-align: right;">Tổng OPEX</th>
                                            <th style="text-align: right;">Lợi Nhuận Sau CPVH</th>
                                            <th style="text-align: center;">Biên LN (%)</th>
                                            <th style="text-align: center;">Đánh Giá</th>
                                            <th style="text-align: center; width: 80px;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="costsBenchmarkTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- BẢNG PHÂN TÍCH NĂNG SUẤT MẶT BẰNG & NHÂN SỰ 6 CHI NHÁNH (Section VIII.3 & VIII.4) -->
                        <div class="admin-card table-card" style="margin-bottom: 20px;">
                            <div style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--color-text, #2C1810);">Chỉ Số Năng Suất Mặt Bằng &amp; Nhân Sự (Productivity Benchmark)</h4>
                                    <p style="margin: 2px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">Đánh giá hiệu quả sử dụng diện tích sàn kinh doanh, sức chứa chỗ ngồi và năng suất lao động theo giờ công.</p>
                                </div>
                                <span class="badge" style="background-color: #EDE7F6; color: #512DA8; font-weight: 600; padding: 4px 10px; border-radius: 4px; font-size: 12px;">Định Mức Vận Hành F&amp;B</span>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" id="costsProductivityTable" style="font-size: 12.5px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th>Chi Nhánh</th>
                                            <th style="text-align: center;">Quy Mô (m² / Ghế)</th>
                                            <th style="text-align: right;">Thuê / DTT (%)</th>
                                            <th style="text-align: right;">Doanh Thu / m²</th>
                                            <th style="text-align: right;">Doanh Thu / Chỗ Ngồi</th>
                                            <th style="text-align: center;">Định Biên (NV / Giờ)</th>
                                            <th style="text-align: right;">Lương / DTT (%)</th>
                                            <th style="text-align: right;">Doanh Thu / Nhân Viên</th>
                                            <th style="text-align: right;">Doanh Thu / Giờ Công</th>
                                            <th style="text-align: center;">Đơn / Giờ Công</th>
                                        </tr>
                                    </thead>
                                    <tbody id="costsProductivityTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- THỐNG KÊ PHÂN BỔ LỢI NHUẬN THỊ TRƯỜNG -->
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px;">
                            <div class="admin-card" style="padding: 16px 18px;">
                                <h4 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                    <i class="fa-solid fa-city" style="color: var(--color-primary, #8C292E);"></i>
                                    <span>Thị Trường TP. Hồ Chí Minh (3 Cửa Hàng)</span>
                                </h4>
                                <div id="costsMarketSummaryHcm" style="font-size: 13px; display: flex; flex-direction: column; gap: 8px;">
                                    <!-- Render động -->
                                </div>
                            </div>

                            <div class="admin-card" style="padding: 16px 18px;">
                                <h4 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                    <i class="fa-solid fa-monument" style="color: #1565C0;"></i>
                                    <span>Thị Trường Hà Nội (2 Cửa Hàng)</span>
                                </h4>
                                <div id="costsMarketSummaryHn" style="font-size: 13px; display: flex; flex-direction: column; gap: 8px;">
                                    <!-- Render động -->
                                </div>
                            </div>

                            <div class="admin-card" style="padding: 16px 18px;">
                                <h4 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                    <i class="fa-solid fa-water" style="color: #00897B;"></i>
                                    <span>Thị Trường Đà Nẵng (1 Cửa Hàng)</span>
                                </h4>
                                <div id="costsMarketSummaryDn" style="font-size: 13px; display: flex; flex-direction: column; gap: 8px;">
                                    <!-- Render động -->
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
"""

content = content[:start_pos] + new_costs_html + "\n\n                " + content[end_pos:]

with open('frontend/admin/index.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated #view-costs in frontend/admin/index.html to 4 tabs successfully!")
