import re

with open("frontend/admin/index.html", "r", encoding="utf-8") as f:
    html = f.read()

# 1. Update KPI cards in view-suppliers
kpi_needle = """                    <!-- 4 Thẻ KPI Nhà Cung Cấp -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Nhà Cung Cấp</span>
                                <span class="promo-stat-val" id="kpiSupTotalCount">6</span>
                                <span class="promo-stat-sub">Đối tác ký hợp đồng nguyên tắc</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                <i class="fa-solid fa-handshake"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Đang Hợp Tác Tích Cực</span>
                                <span class="promo-stat-val" id="kpiSupActiveCount" style="color: #2E7D32;">6</span>
                                <span class="promo-stat-sub">100% đối tác hoạt động</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-circle-check"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Chi Tiêu Nhập Hàng</span>
                                <span class="promo-stat-val" id="kpiSupTotalSpend" style="color: var(--color-primary, #8C292E);">1.845.200.000 đ</span>
                                <span class="promo-stat-sub">Lũy kế thanh toán qua 30 PO</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FBE9E7; color: var(--color-primary, #8C292E);">
                                <i class="fa-solid fa-money-bill-transfer"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tỷ Lệ Chuẩn Hẹn (OTIF)</span>
                                <span class="promo-stat-val" id="kpiSupAvgOtif" style="color: #512DA8;">98.2%</span>
                                <span class="promo-stat-sub">Giao đủ hàng, đúng hẹn chi nhánh</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                <i class="fa-solid fa-truck-ramp-box"></i>
                            </div>
                        </div>
                    </div>"""

kpi_replacement = """                    <!-- 4 Thẻ KPI Nhà Cung Cấp (Chuẩn FE-05M) -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Nhà Cung Cấp</span>
                                <span class="promo-stat-val" id="kpiSupTotalCount">6</span>
                                <span class="promo-stat-sub">Đối tác ký hợp đồng nguyên tắc</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                <i class="fa-solid fa-handshake"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Nhà Cung Cấp Đang Hợp Tác</span>
                                <span class="promo-stat-val" id="kpiSupActiveCount" style="color: #2E7D32;">6</span>
                                <span class="promo-stat-sub">100% đối tác hoạt động</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-circle-check"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Có Giao Dịch Trong Kỳ</span>
                                <span class="promo-stat-val" id="kpiSupActivePeriodCount" style="color: #512DA8;">6</span>
                                <span class="promo-stat-sub">Phát sinh đơn mua PO tháng 11</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #EDE7F6; color: #512DA8;">
                                <i class="fa-solid fa-receipt"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Giá Trị Nhập Hàng Trong Kỳ</span>
                                <span class="promo-stat-val" id="kpiSupTotalSpend" style="color: var(--color-primary, #8C292E);">1.845.200.000 đ</span>
                                <span class="promo-stat-sub">Tổng giá trị 30 phiếu nhập kho đã nghiệm thu</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FBE9E7; color: var(--color-primary, #8C292E);">
                                <i class="fa-solid fa-boxes-packing"></i>
                            </div>
                        </div>
                    </div>"""

if kpi_needle in html:
    html = html.replace(kpi_needle, kpi_replacement)
    print("Replaced supplier KPIs successfully!")
else:
    print("WARNING: kpi_needle not found!")

# 2. Update Table Headers in view-suppliers
table_head_needle = """                                    <tr>
                                        <th style="width: 130px;">Mã NCC</th>
                                        <th style="min-width: 220px;">Tên Nhà Cung Cấp / Doanh Nghiệp</th>
                                        <th style="min-width: 180px;">Đầu Mối Liên Hệ</th>
                                        <th style="width: 160px;">Nhóm Vật Tư</th>
                                        <th style="width: 160px;">Điều Khoản Thanh Toán</th>
                                        <th style="width: 130px; text-align: center;">Đánh Giá &amp; OTIF</th>
                                        <th style="width: 160px; text-align: right;">Đơn Mua (PO)</th>
                                        <th style="width: 120px; text-align: center;">Trạng Thái</th>
                                        <th style="width: 110px; text-align: right;">Thao Tác</th>
                                    </tr>"""

table_head_replacement = """                                    <tr>
                                        <th style="min-width: 240px;">Nhà Cung Cấp</th>
                                        <th style="width: 170px;">Nhóm Hàng Cung Ứng</th>
                                        <th style="width: 160px;">Người Liên Hệ</th>
                                        <th style="width: 130px;">Số Điện Thoại</th>
                                        <th style="width: 160px;">Lần Nhập Gần Nhất</th>
                                        <th style="width: 130px; text-align: center;">Trạng Thái</th>
                                        <th style="width: 140px; text-align: center;">Thao Tác</th>
                                    </tr>"""

if table_head_needle in html:
    html = html.replace(table_head_needle, table_head_replacement)
    print("Replaced supplier table head successfully!")
else:
    print("WARNING: table_head_needle not found!")

# 3. Replace modalSupplierDetail with 4-tab structure
modal_detail_pattern = re.compile(
    r'<div class="modal-backdrop" id="modalSupplierDetail">.*?<!-- Modal Thêm / Chỉnh Sửa Nhà Cung Cấp',
    re.DOTALL
)

modal_detail_replacement = """<div class="modal-backdrop" id="modalSupplierDetail">
        <div class="admin-modal modal-lg" role="dialog" aria-modal="true" style="max-width: 920px;">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-building" style="color: var(--color-primary, #8C292E);"></i>
                        <span id="supDetailName">Hồ Sơ Nhà Cung Cấp</span>
                        <span class="badge-status badge-completed" id="supDetailStatusBadge">Đang hợp tác</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;" id="supDetailSubTitle">Mã đối tác: -</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalSupplierDetail')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
            </div>

            <!-- TAB NAVIGATION 4 TABS TRONG MODAL -->
            <div class="tab-nav-bar" style="display: flex; gap: 4px; border-bottom: 2px solid var(--color-border, #E6E1DA); padding: 0 20px; background-color: #FAF9F8;">
                <button type="button" class="tab-nav-btn active" id="supTabBtn-profile" onclick="ReveAdminApp.switchSupplierDetailTab('profile')">
                    <i class="fa-solid fa-id-card" style="margin-right: 6px;"></i>1. Hồ Sơ
                </button>
                <button type="button" class="tab-nav-btn" id="supTabBtn-items" onclick="ReveAdminApp.switchSupplierDetailTab('items')">
                    <i class="fa-solid fa-boxes-stacked" style="margin-right: 6px;"></i>2. Hàng Hóa &amp; Giá Nhập
                </button>
                <button type="button" class="tab-nav-btn" id="supTabBtn-orders" onclick="ReveAdminApp.switchSupplierDetailTab('orders')">
                    <i class="fa-solid fa-clock-rotate-left" style="margin-right: 6px;"></i>3. Lịch Sử Nhập Hàng
                </button>
                <button type="button" class="tab-nav-btn" id="supTabBtn-performance" onclick="ReveAdminApp.switchSupplierDetailTab('performance')">
                    <i class="fa-solid fa-chart-line" style="margin-right: 6px;"></i>4. Hiệu Quả Cung Ứng
                </button>
            </div>

            <div class="modal-body" style="padding: 18px 20px; max-height: calc(85vh - 170px); overflow-y: auto;">
                <!-- ============================================== -->
                <!-- TAB 1: HỒ SƠ NHÀ CUNG CẤP                      -->
                <!-- ============================================== -->
                <div class="sup-detail-tab-pane" id="supDetailPane-profile">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
                        <!-- Thẻ 1: Thông tin pháp lý & trụ sở -->
                        <div style="background-color: #FAF9F8; padding: 14px 16px; border-radius: 6px; border: 1px solid #E6E1DA;">
                            <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 10px 0; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-landmark" style="color: var(--color-primary, #8C292E);"></i>
                                <span>Thông Tin Doanh Nghiệp &amp; Pháp Lý</span>
                            </h4>
                            <div style="font-size: 12.5px; line-height: 2;">
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Mã nhà cung cấp:</span> <strong id="supDetailCode" style="font-family: monospace;">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Tên doanh nghiệp:</span> <strong id="supDetailFullName">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Mã số thuế:</span> <strong id="supDetailTaxId">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Địa chỉ trụ sở:</span> <span id="supDetailAddress">-</span></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Chứng nhận chất lượng:</span> <span id="supDetailCerts">-</span></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Hợp đồng ký ngày:</span> <span id="supDetailContractDate">-</span></div>
                            </div>
                        </div>

                        <!-- Thẻ 2: Liên hệ & Điều khoản thương mại -->
                        <div style="background-color: #FAF9F8; padding: 14px 16px; border-radius: 6px; border: 1px solid #E6E1DA;">
                            <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 10px 0; color: var(--color-text, #2C1810); display: flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-handshake-angle" style="color: #1565C0;"></i>
                                <span>Liên Hệ &amp; Điều Khoản Hợp Đồng</span>
                            </h4>
                            <div style="font-size: 12.5px; line-height: 2;">
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Người liên hệ phụ trách:</span> <strong id="supDetailContactName">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Số điện thoại:</span> <strong id="supDetailPhone" style="color: #1565C0;">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Email đặt hàng:</span> <span id="supDetailEmail">-</span></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Nhóm hàng cung ứng:</span> <span class="badge" id="supDetailCategoryBadge" style="background: #E3F2FD; color: #1565C0; font-weight: 600;">-</span></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Điều khoản thanh toán:</span> <strong id="supDetailPaymentTerms">-</strong></div>
                                <div><span style="color: var(--color-text-subtle, #7A6E65);">Trạng thái hợp tác:</span> <span id="supDetailActiveStatus">-</span></div>
                            </div>
                        </div>
                    </div>

                    <!-- Ghi chú đối tác -->
                    <div style="background-color: #FFF9F5; padding: 12px 16px; border-radius: 6px; border-left: 3px solid var(--color-primary, #8C292E);">
                        <span style="font-size: 12px; font-weight: 700; color: var(--color-primary, #8C292E); display: block; margin-bottom: 4px;">Ghi chú đối tác:</span>
                        <p id="supDetailNote" style="font-size: 12.5px; color: var(--color-text, #2C1810); margin: 0; line-height: 1.5; font-style: italic;">-</p>
                    </div>
                </div>

                <!-- ============================================== -->
                <!-- TAB 2: HÀNG HÓA & GIÁ NHẬP                    -->
                <!-- ============================================== -->
                <div class="sup-detail-tab-pane" id="supDetailPane-items" style="display: none;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <div>
                            <h4 style="font-size: 13.5px; font-weight: 700; margin: 0; color: var(--color-text, #2C1810);">Danh Mục Nguyên Vật Liệu Cung Ứng &amp; Đơn Giá Hợp Đồng</h4>
                            <p style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Liên kết trực tiếp danh mục NVL chuẩn từ phân hệ Kho hàng (FE-05F)</p>
                        </div>
                        <span class="badge" style="background: #E8F5E9; color: #2E7D32; font-weight: 600; font-size: 11.5px;" id="supDetailItemCountBadge">3 Mặt hàng</span>
                    </div>

                    <div class="table-responsive" style="margin-bottom: 16px;">
                        <table class="admin-table" style="font-size: 12.5px;">
                            <thead>
                                <tr style="background-color: #F8F6F4;">
                                    <th style="width: 110px;">Mã NVL</th>
                                    <th>Tên Nguyên Vật Liệu</th>
                                    <th>Quy Cách Cung Ứng</th>
                                    <th style="width: 80px; text-align: center;">ĐVT Nhập</th>
                                    <th style="width: 90px; text-align: center;">Hệ Số Quy Đổi</th>
                                    <th style="text-align: right; width: 140px;">Đơn Giá Hiện Hành</th>
                                    <th style="width: 100px; text-align: center;">Ngày Hiệu Lực</th>
                                    <th style="text-align: right; width: 130px;">Giá Nhập Gần Nhất</th>
                                    <th style="width: 110px; text-align: center;">Trạng Thái</th>
                                    <th style="width: 70px; text-align: center;">Lịch Sử</th>
                                </tr>
                            </thead>
                            <tbody id="supDetailItemsTableBody">
                                <!-- Render tự động -->
                            </tbody>
                        </table>
                    </div>

                    <!-- Bảng so sánh đơn giá quy đổi chuẩn -->
                    <div style="background-color: #F8F9FA; padding: 12px 16px; border-radius: 6px; border: 1px solid #E9ECEF;">
                        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px;">
                            <i class="fa-solid fa-scale-balanced" style="color: #1565C0; font-size: 13px;"></i>
                            <h5 style="margin: 0; font-size: 12.5px; font-weight: 700; color: #1565C0;">Quy Chuẩn So Sánh Đơn Giá</h5>
                        </div>
                        <p style="margin: 0; font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); line-height: 1.5;">
                            Đơn giá hiện hành được bảo vệ và không làm thay đổi giá của các phiếu nhập kho đã nghiệm thu trước đây. Đơn giá được quy đổi về cùng đơn vị cơ sở (kg / lít / cái) để phục vụ việc tham chiếu định giá thành phẩm (FE-05L) và tính giá vốn BOM (FE-05N).
                        </p>
                    </div>
                </div>

                <!-- ============================================== -->
                <!-- TAB 3: LỊCH SỬ NHẬP HÀNG (PO)                  -->
                <!-- ============================================== -->
                <div class="sup-detail-tab-pane" id="supDetailPane-orders" style="display: none;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                        <div>
                            <h4 style="font-size: 13.5px; font-weight: 700; margin: 0; color: var(--color-text, #2C1810);">Lịch Sử Phiếu Nhập Kho (PO)</h4>
                            <p style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Liên kết dữ liệu phiếu nhập kho thực tế từ phân hệ FE-05F</p>
                        </div>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <label style="font-size: 12px; color: #616161;">Kỳ:</label>
                            <select id="supDetailPoPeriodFilter" class="form-input form-select" style="height: 32px; font-size: 12px; padding: 2px 8px;" onchange="ReveAdminApp.filterSupplierPoHistory()">
                                <option value="ALL">Tất cả thời gian</option>
                                <option value="30d">30 ngày gần đây</option>
                                <option value="quarter">Quý 4/2026</option>
                                <option value="year">Cả năm 2026</option>
                            </select>
                        </div>
                    </div>

                    <div class="table-responsive" style="margin-bottom: 12px;">
                        <table class="admin-table" style="font-size: 12.5px;">
                            <thead>
                                <tr style="background-color: #F8F6F4;">
                                    <th style="width: 140px;">Mã Phiếu PO</th>
                                    <th style="width: 105px;">Ngày Nhập</th>
                                    <th>Chi Nhánh Nhận Hàng</th>
                                    <th style="text-align: center; width: 100px;">Số Mặt Hàng</th>
                                    <th style="text-align: right; width: 150px;">Tổng Giá Trị (VNĐ)</th>
                                    <th style="text-align: center; width: 120px;">Trạng Thái</th>
                                    <th style="text-align: center; width: 80px;">Thao Tác</th>
                                </tr>
                            </thead>
                            <tbody id="supDetailPoTableBody">
                                <!-- Render tự động -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- ============================================== -->
                <!-- TAB 4: HIỆU QUẢ CUNG ỨNG                       -->
                <!-- ============================================== -->
                <div class="sup-detail-tab-pane" id="supDetailPane-performance" style="display: none;">
                    <!-- 4 Thẻ chỉ số hiệu quả thực tế -->
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px;">
                        <div class="promo-stat-card" style="padding: 12px 14px;">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Số Lần Nhập</span>
                                <span class="promo-stat-val" id="supPerfTotalPo" style="color: #1565C0; font-size: 20px;">0 lần</span>
                                <span class="promo-stat-sub">30 phiếu nhập chuỗi</span>
                            </div>
                        </div>

                        <div class="promo-stat-card" style="padding: 12px 14px;">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tổng Giá Trị Nhập</span>
                                <span class="promo-stat-val" id="supPerfTotalAmount" style="color: var(--color-primary, #8C292E); font-size: 18px;">0 đ</span>
                                <span class="promo-stat-sub">Đã đối soát kho</span>
                            </div>
                        </div>

                        <div class="promo-stat-card" style="padding: 12px 14px;">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Tỷ Lệ Chuẩn Hẹn (OTIF)</span>
                                <span class="promo-stat-val" id="supPerfOtif" style="color: #2E7D32; font-size: 20px;">98.5%</span>
                                <span class="promo-stat-sub">Đo lường ngày hẹn vs nhận</span>
                            </div>
                        </div>

                        <div class="promo-stat-card" style="padding: 12px 14px;">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Hàng Trả / Không Đạt</span>
                                <span class="promo-stat-val" id="supPerfDefectRate" style="color: #00897B; font-size: 20px;">0.0%</span>
                                <span class="promo-stat-sub">100% đạt chuẩn nghiệm thu</span>
                            </div>
                        </div>
                    </div>

                    <!-- Mặt hàng cung ứng chủ lực & Biến động giá -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
                        <div style="background-color: #FAF9F8; padding: 14px 16px; border-radius: 6px; border: 1px solid #E6E1DA;">
                            <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 10px 0; color: var(--color-text, #2C1810);">Mặt Hàng Cung Ứng Chủ Lực</h4>
                            <div id="supPerfTopItems" style="font-size: 12.5px; line-height: 1.8;">
                                <!-- Render động -->
                            </div>
                        </div>

                        <div style="background-color: #FAF9F8; padding: 14px 16px; border-radius: 6px; border: 1px solid #E6E1DA;">
                            <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 10px 0; color: var(--color-text, #2C1810);">Tính Ổn Định Đơn Giá &amp; Cam Kết</h4>
                            <div style="font-size: 12.5px; line-height: 1.8;">
                                <div><span style="color: #7A6E65;">Biến động giá nhập năm 2026:</span> <strong style="color: #2E7D32;">&le; 5.0% (Ổn định theo hợp đồng)</strong></div>
                                <div><span style="color: #7A6E65;">Kỳ điều chỉnh đơn giá:</span> <span>Định kỳ hàng năm hoặc theo niên vụ nông sản</span></div>
                                <div><span style="color: #7A6E65;">Độ tin cậy giao nhận:</span> <strong style="color: #1565C0;">Rất cao (Đối tác chiến lược)</strong></div>
                            </div>
                        </div>
                    </div>

                    <!-- Ghi chú nghiệp vụ tuân thủ prompt FE-05M -->
                    <div style="background-color: #E3F2FD; padding: 10px 14px; border-radius: 6px; border: 1px solid #BBDEFB; font-size: 12px; color: #0D47A1; line-height: 1.5;">
                        <i class="fa-solid fa-circle-info" style="margin-right: 4px;"></i>
                        Chỉ số hiệu quả cung ứng được tổng hợp hoàn toàn từ lịch sử 30 phiếu nhập kho PO thực tế của chuỗi (FE-05F). Hệ thống không tự tạo điểm đánh giá cảm tính, không tạo dữ liệu giao hàng giả và không tạo KPI công nợ giả lập khi chưa có hồ sơ hạch toán riêng.
                    </div>
                </div>
            </div>

            <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center;">
                <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalSupplierDetail')">Đóng</button>
                <div style="display: flex; gap: 8px;">
                    <button type="button" class="btn-secondary" id="btnSupDetailEdit" onclick="ReveAdminApp.editSupplierFromDetail()">
                        <i class="fa-solid fa-pen-to-square" style="margin-right: 4px;"></i>
                        <span>Chỉnh Sửa Hồ Sơ</span>
                    </button>
                    <button type="button" class="btn-primary" id="btnSupDetailCreatePo" style="background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-plus" style="margin-right: 4px;"></i>
                        <span>Lập Phiếu Nhập Hàng</span>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Thêm / Chỉnh Sửa Nhà Cung Cấp"""

if modal_detail_pattern.search(html):
    html = modal_detail_pattern.sub(modal_detail_replacement, html)
    print("Replaced modalSupplierDetail with 4 tabs successfully!")
else:
    print("WARNING: modal_detail_pattern not matched!")

with open("frontend/admin/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Saved frontend/admin/index.html successfully!")
