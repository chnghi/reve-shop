import re

with open("frontend/admin/index.html", "r", encoding="utf-8") as f:
    html = f.read()

# Target view-costs
target_section = """                <!-- 5. VIEW: CHI PHÍ & LỢI NHUẬN (COSTS) -->
                <section class="admin-view" id="view-costs">
                    <div class="under-construction-card">
                        <div class="uc-header">
                            <div class="uc-icon-wrap">
                                <i class="fa-solid fa-scale-balanced"></i>
                            </div>
                            <div class="uc-title-wrap">
                                <div class="uc-title-row">
                                    <h2 class="uc-title">Chi Phí Vận Hành & Lợi Nhuận</h2>
                                    <span class="badge-uc-status">
                                        <i class="fa-solid fa-code"></i> Đang phát triển (Theo lộ trình)
                                    </span>
                                </div>
                                <p class="uc-desc">Kiểm soát chi phí hoạt động OPEX, giá vốn hàng bán COGS, chi phí mặt bằng, nhân công, tiện ích và phân tích P&L đa chiều.</p>
                            </div>
                        </div>

                        <div class="uc-features-grid">
                            <div class="uc-feature-item">
                                <div class="uc-feature-head">
                                    <i class="fa-solid fa-calculator"></i>
                                    <span>Giá vốn hàng bán (COGS)</span>
                                </div>
                                <p class="uc-desc">Chi phí nguyên vật liệu pha chế tiêu hao thực tế theo công thức định lượng chuẩn BOM.</p>
                            </div>
                            <div class="uc-feature-item">
                                <div class="uc-feature-head">
                                    <i class="fa-solid fa-file-invoice"></i>
                                    <span>Mặt bằng & Tiện ích</span>
                                </div>
                                <p class="uc-desc">Khoản mục chi phí thuê điểm bán, tiền điện, nước, internet và bảo trì máy móc từng chi nhánh.</p>
                            </div>
                            <div class="uc-feature-item">
                                <div class="uc-feature-head">
                                    <i class="fa-solid fa-money-bill-wave"></i>
                                    <span>Chi phí nhân sự</span>
                                </div>
                                <p class="uc-desc">Quỹ lương theo giờ công thực tế, phụ cấp ca, bảo hiểm và thưởng doanh số theo tháng.</p>
                            </div>
                            <div class="uc-feature-item">
                                <div class="uc-feature-head">
                                    <i class="fa-solid fa-chart-pie"></i>
                                    <span>Báo cáo P&L đa chiều</span>
                                </div>
                                <p class="uc-desc">Báo cáo lãi gộp, EBITDA, lợi nhuận ròng toàn chuỗi và phân rã chi tiết theo từng điểm bán.</p>
                            </div>
                        </div>

                        <div class="uc-footer-note">
                            <i class="fa-solid fa-circle-info"></i>
                            <span>Phân hệ đang được hoàn thiện dữ liệu và nghiệp vụ hệ thống. Vui lòng quay lại sau.</span>
                        </div>
                    </div>
                </section>"""

replacement_section = """                <!-- 5. VIEW: CHI PHÍ & LỢI NHUẬN (COSTS - FE-05N) -->
                <section class="admin-view" id="view-costs">
                    <!-- HEADER BAR -->
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Báo Cáo Chi Phí &amp; Lợi Nhuận (P&amp;L)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>Đối Soát DB V2
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Quản trị giá vốn (COGS), chi phí hoạt động (OPEX) và báo cáo kết quả kinh doanh đa chi nhánh.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <!-- Bộ lọc Chi Nhánh -->
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label for="costsBranchFilter" style="font-size: 12px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Chi Nhánh:</label>
                                <select id="costsBranchFilter" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.changeCostsFilters()">
                                    <option value="ALL">Toàn Chuỗi (Hợp nhất)</option>
                                    <option value="HCM-01">HCM-01 - Võ Văn Ngân</option>
                                    <option value="HCM-02">HCM-02 - Lê Thánh Tôn</option>
                                    <option value="HCM-03">HCM-03 - Phan Văn Trị</option>
                                    <option value="HN-01">HN-01 - Xuân Thủy</option>
                                    <option value="HN-02">HN-02 - Tràng Tiền</option>
                                    <option value="DN-01">DN-01 - Bạch Đằng</option>
                                    <option value="HQ">Hội Sở (Chi phí chung)</option>
                                </select>
                            </div>
                            <!-- Bộ lọc Kỳ Báo Cáo -->
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label for="costsPeriodFilter" style="font-size: 12px; font-weight: 600; color: var(--color-text, #2C1810); white-space: nowrap;">Kỳ Báo Cáo:</label>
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
                                <span>Xuất Excel P&amp;L</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 THẺ KPI ĐỘNG -->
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

                        <!-- KPI 2: Giá Vốn Hàng Bán (COGS) -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Giá Vốn Hàng Bán (COGS)</span>
                                <span class="promo-stat-val" id="costsKpiCogs" style="color: #C2410C;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubCogs">Tỷ lệ: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFF7ED; color: #C2410C;">
                                <i class="fa-solid fa-calculator"></i>
                            </div>
                        </div>

                        <!-- KPI 3: Chi Phí Vận Hành (OPEX) -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Chi Phí Vận Hành (OPEX)</span>
                                <span class="promo-stat-val" id="costsKpiOpex" style="color: #B91C1C;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubOpex">Tỷ lệ: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FEF2F2; color: #B91C1C;">
                                <i class="fa-solid fa-file-invoice-dollar"></i>
                            </div>
                        </div>

                        <!-- KPI 4: Lợi Nhuận Sau Chi Phí Vận Hành -->
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Lợi Nhuận Sau Chi Phí Vận Hành</span>
                                <span class="promo-stat-val" id="costsKpiOperatingProfit" style="color: #2E7D32;">—</span>
                                <span class="promo-stat-sub" id="costsKpiSubProfit">Biên LN: — %</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-scale-balanced"></i>
                            </div>
                        </div>
                    </div>

                    <!-- TAB NAVIGATION -->
                    <div class="tab-nav-bar" style="display: flex; gap: 8px; border-bottom: 2px solid var(--color-border, #E6E1DA); margin-bottom: 18px;">
                        <button type="button" class="tab-nav-btn active" id="costsTabBtn-pnl" onclick="ReveAdminApp.switchCostsTab('pnl')">
                            <i class="fa-solid fa-table-list" style="margin-right: 6px;"></i>Báo Cáo Lãi Lỗ (P&amp;L)
                        </button>
                        <button type="button" class="tab-nav-btn" id="costsTabBtn-benchmark" onclick="ReveAdminApp.switchCostsTab('benchmark')">
                            <i class="fa-solid fa-store" style="margin-right: 6px;"></i>Hiệu Quả 6 Chi Nhánh
                        </button>
                        <button type="button" class="tab-nav-btn" id="costsTabBtn-expenses" onclick="ReveAdminApp.switchCostsTab('expenses')">
                            <i class="fa-solid fa-receipt" style="margin-right: 6px;"></i>Sổ Chi Phí Vận Hành (OPEX)
                        </button>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 1: BÁO CÁO LÃI LỖ CHI TIẾT (P&L STATEMENT) -->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-pnl">
                        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; align-items: start;">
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
                                            <!-- Render tự động qua ReveAdminApp.renderCostsPnl() -->
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <!-- CỘT PHẢI: CƠ CẤU CHI PHÍ & ĐIỂM HÒA VỐN -->
                            <div style="display: flex; flex-direction: column; gap: 18px;">
                                <!-- Card 1: Cơ Cấu Chi Phí Hoạt Động -->
                                <div class="admin-card" style="padding: 16px 18px;">
                                    <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 8px;">
                                        <i class="fa-solid fa-chart-pie" style="color: var(--color-primary, #8C292E);"></i>
                                        <span>Cơ Cấu Chi Phí / Doanh Thu</span>
                                    </h4>
                                    <div id="costsStructureBars" style="display: flex; flex-direction: column; gap: 12px;">
                                        <!-- Render động qua renderCostsStructure() -->
                                    </div>
                                </div>

                                <!-- Card 2: Phân Tích Điểm Hòa Vốn (Break-even Analysis) -->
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
                                    <div style="margin-top: 12px; font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); background-color: #F8F9FA; padding: 8px 10px; border-radius: 4px; border-left: 3px solid #1565C0;">
                                        <i class="fa-solid fa-circle-info" style="margin-right: 4px;"></i>
                                        Điểm hòa vốn tính dựa trên tỷ lệ định phí cố định (Mặt bằng + Khấu hao + Nhân sự định biên) và tỷ suất lãi gộp thực tế.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 2: SO SÁNH HIỆU QUẢ 6 CHI NHÁNH (BENCHMARK)-->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-benchmark" style="display: none;">
                        <div class="admin-card table-card" style="margin-bottom: 20px;">
                            <div style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <h4 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--color-text, #2C1810);">Ma Trận Đối Soát Tài Chính 6 Chi Nhánh</h4>
                                    <p style="margin: 2px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">So sánh Doanh thu thuần, Giá vốn COGS, Mặt bằng, Nhân sự và Lợi nhuận sau chi phí vận hành.</p>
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
                                        <!-- Render tự động qua ReveAdminApp.renderCostsBenchmark() -->
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Thống Kê Phân Bổ Lợi Nhuận Thị Trường -->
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

                    <!-- ============================================== -->
                    <!-- TAB 3: BẢNG KÊ CHI PHÍ VẬN HÀNH (OPEX LEDGER)  -->
                    <!-- ============================================== -->
                    <div class="costs-tab-content" id="costsTabContent-expenses" style="display: none;">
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
                                        <!-- Render tự động qua ReveAdminApp.renderCostsExpenses() -->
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
                </section>"""

# Replace in html
if target_section in html:
    html = html.replace(target_section, replacement_section)
    print("Replaced target section successfully!")
else:
    # Try normalizing CRLF
    normalized_target = target_section.replace("\r\n", "\n")
    normalized_html = html.replace("\r\n", "\n")
    if normalized_target in normalized_html:
        normalized_html = normalized_html.replace(normalized_target, replacement_section.replace("\r\n", "\n"))
        html = normalized_html
        print("Replaced normalized section successfully!")
    else:
        print("ERROR: Target section not found!")

# Modals for costs: modalCostDetail and modalAddExpenseForm
modals_html = """
    <!-- Modal Chi Tiết Khoản Mục Chi Phí OPEX (FE-05N) -->
    <div class="modal-backdrop" id="modalCostDetail">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-receipt" style="color: var(--color-primary, #8C292E);"></i>
                        <span id="costDetailExpenseCode">Chi Tiết Phiếu Chi Phí</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;" id="costDetailCategoryTitle">Khoản mục: —</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalCostDetail')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="modal-body" style="font-size: 13px;">
                <div style="background-color: #F8F6F4; padding: 12px 16px; border-radius: 6px; margin-bottom: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div>
                        <span style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Số tiền ghi nhận:</span>
                        <strong style="font-size: 16px; color: #B91C1C;" id="costDetailAmount">0 đ</strong>
                    </div>
                    <div style="text-align: right;">
                        <span style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Trạng thái phê duyệt:</span>
                        <span class="badge" id="costDetailStatusBadge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">ĐÃ DUYỆT</span>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                    <div>
                        <label style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Đơn vị / Chi nhánh:</label>
                        <strong id="costDetailBranch">—</strong>
                    </div>
                    <div>
                        <label style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Tính chất chi phí:</label>
                        <span id="costDetailNature">—</span>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                    <div>
                        <label style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Kỳ hạch toán / Tháng:</label>
                        <span id="costDetailMonth">—</span>
                    </div>
                    <div>
                        <label style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Ngày phát sinh thực tế:</label>
                        <span id="costDetailIncurredDate">—</span>
                    </div>
                </div>

                <div style="margin-bottom: 14px;">
                    <label style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); display: block;">Nội dung &amp; Diễn giải chi tiết:</label>
                    <p id="costDetailDescription" style="margin: 4px 0 0 0; background: #FFF; padding: 8px 12px; border-radius: 4px; border: 1px solid #E0E0E0; font-size: 13px; line-height: 1.5;">—</p>
                </div>

                <div style="background-color: #FFF8E1; padding: 10px 14px; border-radius: 6px; border: 1px solid #FFE082; display: flex; align-items: center; gap: 10px;">
                    <i class="fa-solid fa-file-invoice" style="font-size: 20px; color: #F57C00;"></i>
                    <div style="flex: 1;">
                        <span style="font-size: 12px; font-weight: 600; color: #E65100; display: block;" id="costDetailInvoiceNumber">Chứng từ kế toán đính kèm: HĐGTGT-REVE-2026</span>
                        <span style="font-size: 11px; color: #7A6E65;">Đã được đối soát kế toán và hạch toán vào báo cáo tài chính P&amp;L kỳ.</span>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalCostDetail')">Đóng</button>
            </div>
        </div>
    </div>

    <!-- Modal Ghi Nhận Chi Phí Phát Sinh Mới (FE-05N) -->
    <div class="modal-backdrop" id="modalAddExpenseForm">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-circle-plus" style="color: var(--color-primary, #8C292E);"></i>
                        <span>Ghi Nhận Chi Phí Hoạt Động (OPEX)</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Lập phiếu chi phí vận hành cửa hàng hoặc chi phí quản lý chung.</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalAddExpenseForm')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="formAddExpense" onsubmit="event.preventDefault(); ReveAdminApp.saveNewExpense();">
                <div class="modal-body">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Chi Nhánh / Đơn Vị (*):</label>
                            <select id="expenseFormBranch" class="form-input form-select" required onchange="ReveAdminApp.updateExpenseCostNature()">
                                <option value="HCM-01">HCM-01 - Võ Văn Ngân (Thủ Đức)</option>
                                <option value="HCM-02">HCM-02 - Lê Thánh Tôn (Quận 1)</option>
                                <option value="HCM-03">HCM-03 - Phan Văn Trị (Gò Vấp)</option>
                                <option value="HN-01">HN-01 - Xuân Thủy (Cầu Giấy)</option>
                                <option value="HN-02">HN-02 - Tràng Tiền (Hoàn Kiếm)</option>
                                <option value="DN-01">DN-01 - Bạch Đằng (Hải Châu)</option>
                                <option value="HQ">Hội Sở Rêve HQ (Quản lý chung)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Khoản Mục Chi Phí (*):</label>
                            <select id="expenseFormCategory" class="form-input form-select" required>
                                <option value="RENT">Chi phí thuê mặt bằng</option>
                                <option value="LABOR">Chi phí nhân sự &amp; lương thưởng</option>
                                <option value="UTILITIES">Điện, nước, viễn thông</option>
                                <option value="MAINTENANCE">Bảo trì máy móc &amp; cơ sở vật chất</option>
                                <option value="DEPRECIATION">Chi phí khấu hao TSCĐ &amp; Fitout</option>
                                <option value="MARKETING">Chi phí tiếp thị &amp; quảng cáo</option>
                                <option value="ADMIN">Chi phí quản lý &amp; phần mềm ERP</option>
                            </select>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Số Tiền (VNĐ) (*):</label>
                            <input type="number" id="expenseFormAmount" class="form-input" placeholder="Ví dụ: 25000000" min="1000" step="1000" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Ngày Phát Sinh (*):</label>
                            <input type="date" id="expenseFormDate" class="form-input" required>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                        <div class="form-group">
                            <label class="form-label">Số Hóa Đơn / Chứng Từ Kèm Theo:</label>
                            <input type="text" id="expenseFormInvoice" class="form-input" placeholder="Ví dụ: HĐ-2026-11/0458">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Tính Chất Chi Phí:</label>
                            <input type="text" id="expenseFormNature" class="form-input" readonly value="Trực tiếp cửa hàng (DIRECT_STORE)" style="background-color: #F8F6F4;">
                        </div>
                    </div>

                    <div class="form-group" style="margin-bottom: 12px;">
                        <label class="form-label">Diễn Giải Nội Dung Chi (*):</label>
                        <textarea id="expenseFormDescription" class="form-input" rows="2" placeholder="Ví dụ: Thanh toán tiền điện sinh hoạt tháng 11 theo hóa đơn EVN..." required></textarea>
                    </div>

                    <div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); line-height: 1.5; background-color: #E8F5E9; padding: 8px 12px; border-radius: 6px; border: 1px solid #C8E6C9;">
                        <i class="fa-solid fa-circle-check" style="color: #2E7D32; margin-right: 4px;"></i>
                        Phiếu chi sau khi ghi nhận sẽ tự động cập nhật vào Báo cáo Lãi Lỗ (P&amp;L) và phân rã cơ cấu chi phí của chi nhánh tương ứng.
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalAddExpenseForm')">Hủy</button>
                    <button type="submit" class="btn-primary" style="background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-floppy-disk" style="margin-right: 4px;"></i>
                        <span>Lưu Phiếu Chi Phí</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
"""

# Place modals right before </body>
if "<!-- Modal Chỉnh Sửa Giá Đa Kênh & Thị Trường (FE-05L) -->" in html:
    idx = html.find("<!-- Modal Chỉnh Sửa Giá Đa Kênh & Thị Trường (FE-05L) -->")
    # find closing div of price edit modal
    end_idx = html.find("</div>\n\n</body>", idx)
    if end_idx != -1:
        html = html[:end_idx+6] + "\n" + modals_html + html[end_idx+6:]
        print("Appended costs modals after price edit modal!")
    else:
        # try find </body>
        b_idx = html.find("</body>")
        html = html[:b_idx] + modals_html + "\n" + html[b_idx:]
        print("Appended costs modals before </body>!")
else:
    b_idx = html.find("</body>")
    html = html[:b_idx] + modals_html + "\n" + html[b_idx:]
    print("Appended costs modals before </body>!")

with open("frontend/admin/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Updated frontend/admin/index.html successfully!")
