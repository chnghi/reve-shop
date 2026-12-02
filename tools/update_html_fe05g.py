path = 'frontend/admin/index.html'
html = open(path, encoding='utf-8').read()

# 1. Replace #view-dashboard
dash_start = html.find('                <section class="admin-view active" id="view-dashboard">')
dash_end = html.find('                </section>', dash_start) + len('                </section>')
if dash_start == -1 or dash_end == -1:
    raise RuntimeError('Could not find #view-dashboard')

new_dash_html = '''                <section class="admin-view active" id="view-dashboard">
                    <div class="view-header-bar" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                                <h2 style="font-size: 20px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Tổng Quan Điều Hành (FE-05G)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>Đối Soát DB V2
                                </span>
                                <span class="badge" id="dashboardScopeBadge" style="background-color: #F4EFE8; color: #5C4B45; font-weight: 600; padding: 4px 10px; border-radius: 4px; font-size: 11.5px;">
                                    <i class="fa-solid fa-store" style="margin-right: 4px;"></i>Toàn chuỗi (6 chi nhánh)
                                </span>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                            <select class="filter-select" id="dashboardDateFilter">
                                <option value="today">Ngày gần nhất (30/11/2026)</option>
                                <option value="7days">7 ngày qua (24–30/11)</option>
                                <option value="month" selected>Tháng 11/2026</option>
                                <option value="last_month">Tháng 10/2026</option>
                                <option value="quarter">Quý 4/2026</option>
                                <option value="year">Năm 2026 (T01–T11)</option>
                                <option value="all">Toàn thời gian (24 tháng)</option>
                            </select>
                            <button type="button" class="btn-secondary" id="btnRefreshDashboard">
                                <i class="fa-solid fa-rotate"></i>
                                <span>Làm mới</span>
                            </button>
                            <button type="button" class="btn-secondary" id="btnExportDashboardExcel" onclick="ReveAdminApp.exportReportsExcel('dashboard')">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Excel</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 thẻ chỉ số KPI chính -->
                    <div class="stats-grid-primary">
                        <div class="stat-card">
                            <div class="stat-card-header">
                                <span class="stat-label">Doanh Thu Thuần (Chưa VAT)</span>
                                <div class="stat-icon-box"><i class="fa-solid fa-coins"></i></div>
                            </div>
                            <div class="stat-value" id="kpiTotalRevenue">0 đ</div>
                            <div class="stat-footer">
                                <span class="stat-badge-trend trend-up" id="kpiRevenueTrend"><i class="fa-solid fa-arrow-trend-up"></i> Thực nhận</span>
                                <span id="kpiRevenueSubNote">(Không tính đơn hủy)</span>
                            </div>
                        </div>

                        <div class="stat-card">
                            <div class="stat-card-header">
                                <span class="stat-label">Lợi Nhuận Gộp Thực Tế</span>
                                <div class="stat-icon-box"><i class="fa-solid fa-chart-line"></i></div>
                            </div>
                            <div class="stat-value" id="kpiGrossProfit">0 đ</div>
                            <div class="stat-footer">
                                <span class="stat-badge-trend trend-up" id="kpiProfitMargin">Biên LN 0%</span>
                                <span id="kpiOpexSubNote">sau trừ COGS &amp; hao hụt</span>
                            </div>
                        </div>

                        <div class="stat-card">
                            <div class="stat-card-header">
                                <span class="stat-label">Đơn Hàng Hoàn Tất</span>
                                <div class="stat-icon-box"><i class="fa-solid fa-cart-shopping"></i></div>
                            </div>
                            <div class="stat-value" id="kpiTotalOrders">0</div>
                            <div class="stat-footer">
                                <span id="kpiCancelledInfo" style="color: #C62828;">0 đơn đã hủy</span>
                            </div>
                        </div>

                        <div class="stat-card">
                            <div class="stat-card-header">
                                <span class="stat-label">Khách Hàng Thành Viên</span>
                                <div class="stat-icon-box"><i class="fa-solid fa-users"></i></div>
                            </div>
                            <div class="stat-value" id="kpiTotalCustomers">0</div>
                            <div class="stat-footer">
                                <span class="stat-badge-trend trend-neutral" id="kpiActiveCustomersSub">Thành viên Rêve</span>
                            </div>
                        </div>
                    </div>

                    <!-- 4 thẻ chỉ số KPI phụ -->
                    <div class="stats-grid-secondary">
                        <div class="stat-card" style="padding: 14px 18px;">
                            <div class="stat-label" style="font-size: 12px;">Doanh thu ngày 30/11/2026</div>
                            <div class="stat-value" id="kpiTodayRevenue" style="font-size: 18px; margin-top: 4px;">0 đ</div>
                        </div>
                        <div class="stat-card" style="padding: 14px 18px;">
                            <div class="stat-label" style="font-size: 12px;">Doanh thu Tháng 11/2026</div>
                            <div class="stat-value" id="kpiMonthRevenue" style="font-size: 18px; margin-top: 4px;">0 đ</div>
                        </div>
                        <div class="stat-card" style="padding: 14px 18px;">
                            <div class="stat-label" style="font-size: 12px;">Đơn mới &amp; Cảnh báo vận hành</div>
                            <div class="stat-value" id="kpiPendingCount" style="font-size: 18px; margin-top: 4px; color: #8A4E00;">0 đơn</div>
                        </div>
                        <div class="stat-card" style="padding: 14px 18px;">
                            <div class="stat-label" style="font-size: 12px;">Giá trị đơn TB (AOV)</div>
                            <div class="stat-value" id="kpiAOV" style="font-size: 18px; margin-top: 4px;">0 đ</div>
                        </div>
                    </div>

                    <!-- Lưới biểu đồ hàng 1 -->
                    <div class="charts-grid-two-col">
                        <div class="dashboard-card">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Doanh Thu Thuần &amp; Lượng Đơn Theo Thời Gian</h3>
                                    <p class="card-subtitle" id="chartRevSubtitle">Xu hướng doanh thu &amp; đơn hoàn tất trong kỳ</p>
                                </div>
                            </div>
                            <div class="chart-wrapper">
                                <canvas id="chartRevenueTimeline"></canvas>
                            </div>
                        </div>

                        <div class="dashboard-card">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Cơ Cấu Kênh Bán &amp; Phương Thức Nhận</h3>
                                    <p class="card-subtitle">POS (Tại quán / Mang đi) &amp; Website (Giao hàng / Lấy tại quán)</p>
                                </div>
                            </div>
                            <div class="chart-wrapper">
                                <canvas id="chartOrderStatus"></canvas>
                            </div>
                        </div>
                    </div>

                    <!-- Lưới biểu đồ hàng 2 -->
                    <div class="charts-grid-equal-col">
                        <div class="dashboard-card">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Top 10 Món Đồ Uống Bán Chạy (T11/2026)</h3>
                                    <p class="card-subtitle">Xếp hạng theo số lượng ly/món bán ra</p>
                                </div>
                            </div>
                            <div class="chart-wrapper">
                                <canvas id="chartTopProducts"></canvas>
                            </div>
                        </div>

                        <div class="dashboard-card">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Doanh Thu Theo Danh Mục Sản Phẩm</h3>
                                    <p class="card-subtitle">Tỷ trọng doanh số từng dòng sản phẩm &amp; Combo Rêve</p>
                                </div>
                            </div>
                            <div class="chart-wrapper">
                                <canvas id="chartCategoryRevenue"></canvas>
                            </div>
                        </div>
                    </div>

                    <!-- Bảng tóm tắt hiệu suất chi nhánh -->
                    <div class="dashboard-card" style="margin-bottom: 20px;">
                        <div class="dashboard-card-header">
                            <div>
                                <h3 class="card-title">Hiệu Suất Kinh Doanh Theo Chi Nhánh</h3>
                                <p class="card-subtitle">Tổng hợp doanh thu thuần, số đơn, AOV và biên lợi nhuận gộp trong kỳ</p>
                            </div>
                            <button type="button" class="btn-secondary" onclick="ReveAdminApp.switchTab('reports')">
                                <span>Xem báo cáo chi tiết</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                        <div class="table-responsive">
                            <table class="admin-table">
                                <thead>
                                    <tr>
                                        <th>Chi Nhánh</th>
                                        <th>Thị Trường</th>
                                        <th style="text-align: right;">Đơn Hoàn Tất</th>
                                        <th style="text-align: right;">Tỷ Lệ Hủy</th>
                                        <th style="text-align: right;">Doanh Thu Thuần</th>
                                        <th style="text-align: right;">Lợi Nhuận Gộp</th>
                                        <th style="text-align: center;">Biên LN Gộp</th>
                                        <th style="text-align: right;">AOV</th>
                                    </tr>
                                </thead>
                                <tbody id="dashboardBranchesTbody">
                                    <!-- Render tự động -->
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Thẻ danh sách đơn hàng gần đây -->
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <div>
                                <h3 class="card-title">Đơn Hàng Mới Nhất Cần Xử Lý</h3>
                                <p class="card-subtitle">Các đơn phát sinh trực tiếp trên cổng bán hàng hiện tại</p>
                            </div>
                            <button type="button" class="btn-secondary" onclick="ReveAdminApp.switchTab('orders')">
                                <span>Xem tất cả đơn</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                        <div class="table-responsive">
                            <table class="admin-table">
                                <thead>
                                    <tr>
                                        <th>Mã đơn</th>
                                        <th>Khách hàng</th>
                                        <th>Thời gian</th>
                                        <th>Phương thức</th>
                                        <th>Tổng tiền</th>
                                        <th>Trạng thái</th>
                                        <th style="text-align: right;">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody id="dashboardRecentOrdersTbody">
                                    <!-- Render tự động bằng JavaScript -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>'''

html = html[:dash_start] + new_dash_html + html[dash_end:]

# 2. Replace #view-reports
rep_start = html.find('                <section class="admin-view" id="view-reports">')
rep_end = html.find('                </section>', rep_start) + len('                </section>')
if rep_start == -1 or rep_end == -1:
    raise RuntimeError('Could not find #view-reports')

new_rep_html = '''                <section class="admin-view" id="view-reports">
                    <!-- HEADER BAR -->
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px; flex-wrap: wrap;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Báo Cáo Kinh Doanh &amp; Hỗ Trợ Quyết Định (FE-05G / FE-05K)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>Đối Soát DB V2
                                </span>
                                <span class="badge" id="reportsScopeBadge" style="background-color: #F4EFE8; color: #5C4B45; font-weight: 600; padding: 4px 10px; border-radius: 4px; font-size: 11.5px;">
                                    Toàn chuỗi (6 chi nhánh)
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Phân tích đa chiều theo thời gian, thị trường, chi nhánh, kênh bán, danh mục, khung giờ vàng và tác động thời tiết — mùa vụ.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label for="reportsPeriodSelect" style="font-size: 12.5px; font-weight: 600; white-space: nowrap;">Kỳ báo cáo:</label>
                                <select class="filter-select" id="reportsPeriodSelect" style="height: 36px; font-size: 13px;">
                                    <option value="today">Ngày gần nhất (30/11/2026)</option>
                                    <option value="7days">7 ngày qua (24–30/11)</option>
                                    <option value="month" selected>Tháng 11/2026</option>
                                    <option value="last_month">Tháng 10/2026</option>
                                    <option value="quarter">Quý 4/2026</option>
                                    <option value="year">Năm 2026 (T01–T11)</option>
                                    <option value="all">Toàn thời gian (24 tháng)</option>
                                </select>
                            </div>
                            <button type="button" class="btn-secondary" id="btnRefreshReports" onclick="ReveAdminApp.loadReports()" style="height: 36px; font-size: 13px;">
                                <i class="fa-solid fa-rotate"></i>
                                <span>Làm mới</span>
                            </button>
                            <button type="button" class="btn-secondary" id="btnExportReportsExcel" onclick="ReveAdminApp.exportReportsExcel('reports')" style="height: 36px; font-size: 13px;">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Báo Cáo Excel (.xlsx)</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 THẺ KPI BÁO CÁO TỔNG HỢP -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Doanh Thu Gộp (Tiền Hàng)</span>
                                <span class="promo-stat-val" id="repGrossSales" style="color: #2C1810;">0 đ</span>
                                <span class="promo-stat-sub">Tổng tiền món theo giá niêm yết</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #F4EFE8; color: #5C4B45;">
                                <i class="fa-solid fa-receipt"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Chiết Khấu Voucher &amp; KM</span>
                                <span class="promo-stat-val" id="repDiscounts" style="color: #C62828;">-0 đ</span>
                                <span class="promo-stat-sub" id="repDiscountRateSub">Ưu đãi thương mại đã áp dụng</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFEBEE; color: #C62828;">
                                <i class="fa-solid fa-ticket"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Doanh Thu Thuần (Chưa VAT)</span>
                                <span class="promo-stat-val" id="repNetRevenue" style="color: var(--color-primary, #8C292E);">0 đ</span>
                                <span class="promo-stat-sub" id="repOrdersAovSub">0 đơn | AOV: 0 đ</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FBEBEB; color: #8C292E;">
                                <i class="fa-solid fa-coins"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Lợi Nhuận Gộp Thực Tế</span>
                                <span class="promo-stat-val" id="repGrossProfit" style="color: #2E7D32;">0 đ</span>
                                <span class="promo-stat-sub" id="repProfitMargin">Biên LN gộp: 0%</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-chart-line"></i>
                            </div>
                        </div>
                    </div>

                    <!-- TAB NAVIGATION BAR -->
                    <div class="tab-nav-bar">
                        <button type="button" class="tab-nav-btn active" id="reportsTabBtn-sales" onclick="ReveAdminApp.switchReportsTab('sales')">
                            <i class="fa-solid fa-chart-bar"></i> 1. Doanh Thu, Chi Nhánh &amp; Kênh Bán
                        </button>
                        <button type="button" class="tab-nav-btn" id="reportsTabBtn-catalog" onclick="ReveAdminApp.switchReportsTab('catalog')">
                            <i class="fa-solid fa-mug-hot"></i> 2. Sản Phẩm, Danh Mục &amp; Khuyến Mãi
                        </button>
                    </div>

                    <!-- TAB 1: DOANH THU, CHI NHÁNH & KÊNH BÁN (FE-05G) -->
                    <div class="reports-tab-content active" id="reportsTabContent-sales">
                        <!-- 3 Thẻ Thị trường -->
                        <div id="reportsMarketsGrid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 20px;"></div>

                        <!-- Bảng So Sánh 6 Chi Nhánh -->
                        <div class="dashboard-card" style="margin-bottom: 20px;">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">So Sánh Hiệu Suất 6 Chi Nhánh</h3>
                                    <p class="card-subtitle">Số liệu đối soát từ PostgreSQL reve_shop_v2 &amp; P&amp;L FE-05N</p>
                                </div>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Mã CN</th>
                                            <th>Tên Chi Nhánh</th>
                                            <th>Thị Trường</th>
                                            <th style="text-align: right;">Đơn Hoàn Tất</th>
                                            <th style="text-align: right;">Tỷ Lệ Hủy</th>
                                            <th style="text-align: right;">Doanh Thu Thuần</th>
                                            <th style="text-align: right;">COGS (+Hao hụt)</th>
                                            <th style="text-align: right;">Lợi Nhuận Gộp</th>
                                            <th style="text-align: center;">Biên LN Gộp</th>
                                            <th style="text-align: right;">AOV</th>
                                        </tr>
                                    </thead>
                                    <tbody id="reportsBranchesTbody"></tbody>
                                </table>
                            </div>
                        </div>

                        <div class="charts-grid-two-col">
                            <!-- Phân tách Kênh bán & Phương thức nhận hàng -->
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Kênh Bán Hàng &amp; Phương Thức Nhận Hàng</h3>
                                        <p class="card-subtitle">Phân tách rõ 2 kênh bán (POS / Website) và 4 phương thức nhận</p>
                                    </div>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Kênh Bán / Phương Thức</th>
                                                <th style="text-align: right;">Số Đơn</th>
                                                <th style="text-align: right;">Doanh Thu Thuần</th>
                                                <th style="text-align: right;">Tỷ Trọng</th>
                                            </tr>
                                        </thead>
                                        <tbody id="reportsChannelsTbody"></tbody>
                                    </table>
                                </div>
                            </div>

                            <!-- Cấu trúc tài chính đầy đủ -->
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Cấu Trúc Doanh Thu &amp; Lợi Nhuận (Đối Soát FE-05N)</h3>
                                        <p class="card-subtitle">Phân rã từ Tiền hàng niêm yết đến Lợi nhuận sau chi phí vận hành</p>
                                    </div>
                                </div>
                                <div style="padding: 6px 0; font-size: 13px;">
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Doanh thu gộp (Tiền hàng):</span>
                                        <strong id="repStructGross">0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Giảm giá Voucher &amp; KM:</span>
                                        <strong id="repStructDiscount" style="color: #C62828;">-0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Thu phí vận chuyển (Shipping Fee):</span>
                                        <strong id="repStructShipping">0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Doanh thu thuần (Chưa VAT 8%):</span>
                                        <strong id="repStructNet" style="color: var(--color-primary);">0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Giá vốn hàng bán &amp; hao hụt (COGS):</span>
                                        <strong id="repStructCOGS">0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Lợi nhuận gộp (Gross Profit):</span>
                                        <strong id="repStructProfit" style="color: #2E7D32;">0 đ</strong>
                                    </div>
                                    <div class="fin-row" style="padding: 9px 0; border-bottom: 1px dashed var(--color-border);">
                                        <span>Chi phí vận hành (OPEX):</span>
                                        <strong id="repStructOpex" style="color: #C2410C;">0 đ</strong>
                                    </div>
                                    <div class="fin-row total-row" style="padding: 12px 0 0;">
                                        <span>Lợi nhuận sau chi phí vận hành:</span>
                                        <strong id="repStructOperatingProfit" style="color: #1565C0;">0 đ</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- TAB 2: SẢN PHẨM, DANH MỤC & KHUYẾN MÃI (FE-05G) -->
                    <div class="reports-tab-content" id="reportsTabContent-catalog" style="display: none;">
                        <div class="charts-grid-two-col" style="margin-bottom: 20px;">
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <h3 class="card-title">Hiệu Suất Doanh Thu Theo Danh Mục</h3>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Danh mục</th>
                                                <th style="text-align: right;">Sản lượng</th>
                                                <th style="text-align: right;">Doanh số đóng góp</th>
                                                <th style="text-align: right;">Tỷ lệ đóng góp</th>
                                            </tr>
                                        </thead>
                                        <tbody id="reportsCategoryTbody"></tbody>
                                    </table>
                                </div>
                            </div>

                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <h3 class="card-title">Hiệu Quả 4 Mã Voucher (Lũy Kế DB V2)</h3>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Mã Voucher</th>
                                                <th>Tên Chương Trình</th>
                                                <th style="text-align: right;">Lượt Dùng</th>
                                                <th style="text-align: right;">Tổng Chiết Khấu</th>
                                            </tr>
                                        </thead>
                                        <tbody id="reportsVouchersTbody"></tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        <div class="charts-grid-two-col">
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Top 15 Sản Phẩm Bán Chạy &amp; Biên Lợi Nhuận (T11/2026)</h3>
                                        <p class="card-subtitle">Phân nhóm hiệu quả kinh doanh theo sản lượng &amp; biên lợi nhuận gộp</p>
                                    </div>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Mã SP</th>
                                                <th>Tên Sản Phẩm</th>
                                                <th>Danh Mục</th>
                                                <th style="text-align: right;">Số Ly/Món</th>
                                                <th style="text-align: right;">Doanh Số</th>
                                                <th style="text-align: center;">Biên LN Gộp</th>
                                            </tr>
                                        </thead>
                                        <tbody id="reportsTopProductsTbody"></tbody>
                                    </table>
                                </div>
                            </div>

                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Hiệu Quả 7 Combo Thương Mại (T11/2026)</h3>
                                        <p class="card-subtitle">Đo lường sản lượng bán và đóng góp biên lợi nhuận của gói Combo</p>
                                    </div>
                                </div>
                                <div class="table-responsive">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Mã Combo</th>
                                                <th>Tên Combo</th>
                                                <th style="text-align: right;">Số Gói Bán</th>
                                                <th style="text-align: right;">Doanh Thu</th>
                                                <th style="text-align: center;">Biên LN Gộp</th>
                                            </tr>
                                        </thead>
                                        <tbody id="reportsTopCombosTbody"></tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>'''

html = html[:rep_start] + new_rep_html + html[rep_end:]
open(path, 'w', encoding='utf-8').write(html)
print('Updated #view-dashboard and #view-reports for FE-05G!')
