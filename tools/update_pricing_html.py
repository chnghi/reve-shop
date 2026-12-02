# -*- coding: utf-8 -*-
"""
Script to update frontend/admin/index.html for FE-05L (Price Management)
Replaces #view-pricing with the complete 3-tab (+1 supplemental tab) architecture:
- Tab 1: Giá bán hiện hành (Active Prices & 4 KPIs)
- Tab 2: So sánh giá đa thị trường & kênh bán (Comparison Matrix)
- Tab 3: Lịch sử điều chỉnh giá (Audit Log)
- Tab 4: Danh mục bảng giá & Quy tắc ưu tiên (Price Books)
Adds #modalAdjustPrice (Add / Adjust Price Modal)
"""

import os
import re

INDEX_PATH = os.path.join('frontend', 'admin', 'index.html')

with open(INDEX_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# Locate #view-pricing
start_view = content.find('<section class="admin-view" id="view-pricing">')
if start_view == -1:
    print('Error: Could not find start of #view-pricing in index.html')
    exit(1)

# Find the end of #view-pricing: </section> right before <!-- 2. VIEW: NHÀ CUNG CẤP (SUPPLIERS) -->
end_view = content.find('<!-- 2. VIEW: NHÀ CUNG CẤP (SUPPLIERS) -->', start_view)
if end_view == -1:
    print('Error: Could not find end boundary before VIEW: NHÀ CUNG CẤP')
    exit(1)

# Backtrack to the </section> right before end_view
section_end = content.rfind('</section>', start_view, end_view)
if section_end == -1:
    print('Error: Could not find </section> before end_view')
    exit(1)

end_pos = section_end + len('</section>')

new_pricing_section = """<section class="admin-view" id="view-pricing">
                    <!-- HEADER BAR (FE-05L) -->
                    <div class="view-header-bar" style="margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 4px;">
                                <h2 style="font-size: 22px; font-weight: 700; color: var(--color-text, #2C1810); margin: 0;">Quản Lý Bảng Giá Đa Thị Trường (FE-05L)</h2>
                                <span class="badge" style="background-color: #E8F5E9; color: #2E7D32; font-weight: 600; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
                                    <i class="fa-solid fa-circle-check" style="margin-right: 4px;"></i>Đối Soát DB V2
                                </span>
                            </div>
                            <p style="font-size: 13px; color: var(--color-text-subtle, #7A6E65); margin: 0;">Quản lý giá bán niêm yết theo 3 thị trường (TP.HCM, Hà Nội, Đà Nẵng) và 2 kênh bán hàng (POS tại quầy, Website trực tuyến). Bảo toàn giá lịch sử của đơn hàng.</p>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <button type="button" class="btn-secondary" id="btnExportActivePricingExcel" onclick="ReveAdminApp.exportPricingExcel()" style="height: 36px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                <span>Xuất Excel Bảng Giá</span>
                            </button>
                            <button type="button" class="btn-secondary" onclick="ReveAdminApp.syncPricingToPos()" style="height: 36px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-cash-register" style="color: #512DA8;"></i>
                                <span>Đồng Bộ Máy POS</span>
                            </button>
                            <button type="button" class="btn-primary" onclick="ReveAdminApp.openAdjustPriceModal()" style="height: 36px; font-size: 13px; display: inline-flex; align-items: center; gap: 6px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                                <i class="fa-solid fa-plus"></i>
                                <span>Điều Chỉnh / Thêm Giá</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4 THẺ KPI BẢNG GIÁ (Section V Prompt Requirements) -->
                    <div class="promo-stat-grid" style="margin-bottom: 20px;">
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Số SKU / Món Có Giá Hiệu Lực</span>
                                <span class="promo-stat-val" id="kpiPricingActiveSkus" style="color: #1565C0;">107</span>
                                <span class="promo-stat-sub">84 SKU, 16 Topping, 7 Combo</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E3F2FD; color: #1565C0;">
                                <i class="fa-solid fa-tags"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Giá Lên Lịch Sắp Áp Dụng</span>
                                <span class="promo-stat-val" id="kpiPricingUpcoming" style="color: #F57C00;">0</span>
                                <span class="promo-stat-sub">Chưa có giá lên lịch tương lai</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #FFF3E0; color: #F57C00;">
                                <i class="fa-solid fa-calendar-clock"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">Số SKU Thiếu Giá Bán</span>
                                <span class="promo-stat-val" id="kpiPricingMissing" style="color: #2E7D32;">0</span>
                                <span class="promo-stat-sub">100% món có giá niêm yết chuẩn</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-circle-check"></i>
                            </div>
                        </div>
                        <div class="promo-stat-card">
                            <div class="promo-stat-info">
                                <span class="promo-stat-label">SKU Bán Dưới Giá Vốn (COGS)</span>
                                <span class="promo-stat-val" id="kpiPricingBelowCost" style="color: #2E7D32;">0</span>
                                <span class="promo-stat-sub">100% sản phẩm đạt định biên an toàn</span>
                            </div>
                            <div class="promo-stat-icon-wrap" style="background-color: #E8F5E9; color: #2E7D32;">
                                <i class="fa-solid fa-shield-halved"></i>
                            </div>
                        </div>
                    </div>

                    <!-- 3 TABS NAVIGATION CHÍNH (Section IV Prompt Requirements) -->
                    <div class="tab-nav-bar" style="display: flex; gap: 8px; border-bottom: 2px solid var(--color-border, #E6E1DA); margin-bottom: 18px; overflow-x: auto;">
                        <button type="button" class="tab-nav-btn active" id="pricingTabBtn-current" onclick="ReveAdminApp.switchPricingTab('current')">
                            <i class="fa-solid fa-tag" style="margin-right: 6px;"></i>1. Giá Bán Hiện Hành
                        </button>
                        <button type="button" class="tab-nav-btn" id="pricingTabBtn-comparison" onclick="ReveAdminApp.switchPricingTab('comparison')">
                            <i class="fa-solid fa-table-columns" style="margin-right: 6px;"></i>2. So Sánh Giá Đa Thị Trường &amp; Kênh
                        </button>
                        <button type="button" class="tab-nav-btn" id="pricingTabBtn-history" onclick="ReveAdminApp.switchPricingTab('history')">
                            <i class="fa-solid fa-clock-rotate-left" style="margin-right: 6px;"></i>3. Lịch Sử Điều Chỉnh Giá
                        </button>
                        <button type="button" class="tab-nav-btn" id="pricingTabBtn-books" onclick="ReveAdminApp.switchPricingTab('books')">
                            <i class="fa-solid fa-book-bookmark" style="margin-right: 6px;"></i>4. Danh Mục Bảng Giá (Price Books)
                        </button>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 1: GIÁ BÁN HIỆN HÀNH (CURRENT PRICES)       -->
                    <!-- ============================================== -->
                    <div class="pricing-tab-content active" id="pricingTabContent-current">
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <!-- TOOLBAR BỘ LỌC ĐA CHIỀU (Section V.2) -->
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; flex: 1;">
                                    <!-- Tìm kiếm -->
                                    <div class="search-box" style="position: relative; min-width: 220px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle, #7A6E65); font-size: 12px;"></i>
                                        <input type="text" id="searchPricingInput" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px;" placeholder="Tìm theo SKU, tên món..." oninput="ReveAdminApp.onPricingSearchInput(this.value)">
                                    </div>
                                    <!-- Lọc Phạm vi Thị trường / Chi nhánh -->
                                    <select id="filterPricingScope" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onPricingFilterChange()">
                                        <option value="ALL">Toàn Hệ Thống</option>
                                        <option value="HCM">Thị trường TP.HCM (HCM-01, 02, 03)</option>
                                        <option value="HN">Thị trường Hà Nội (HN-01, 02)</option>
                                        <option value="DN">Thị trường Đà Nẵng (DN-01)</option>
                                    </select>
                                    <!-- Lọc Kênh Bán (POS / Web) -->
                                    <select id="filterPricingChannel" class="form-input form-select" style="min-width: 160px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onPricingFilterChange()">
                                        <option value="ALL">Tất cả kênh bán</option>
                                        <option value="POS">POS — Bán tại cửa hàng</option>
                                        <option value="WEB">Website — Bán trực tuyến</option>
                                    </select>
                                    <!-- Lọc Danh Mục -->
                                    <select id="filterPricingCategory" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onPricingFilterChange()">
                                        <option value="ALL">Tất cả danh mục món</option>
                                        <option value="Cà phê">Cà phê truyền thống &amp; Ý</option>
                                        <option value="Trà">Trà trái cây &amp; Trà sữa</option>
                                        <option value="Bánh">Bánh ngọt &amp; Tráng miệng</option>
                                        <option value="Topping">Topping pha chế</option>
                                        <option value="Combo">Combo ưu đãi</option>
                                        <option value="Phụ kiện">Phụ kiện &amp; Đóng gói</option>
                                    </select>
                                    <!-- Lọc Loại Mặt Hàng -->
                                    <select id="filterPricingItemType" class="form-input form-select" style="min-width: 140px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onPricingFilterChange()">
                                        <option value="ALL">Tất cả loại món</option>
                                        <option value="SKU">Sản phẩm SKU</option>
                                        <option value="TOPPING">Topping</option>
                                        <option value="COMBO">Combo</option>
                                    </select>
                                </div>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="pricingFilterCountLabel">Hiển thị 107 món</span>
                                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.resetPricingFilters()" style="padding: 0 10px; font-size: 12px; height: 36px;" title="Khôi phục bộ lọc">
                                        <i class="fa-solid fa-rotate-left" style="margin-right: 4px;"></i>
                                        <span>Đặt lại</span>
                                    </button>
                                </div>
                            </div>

                            <!-- BẢNG DANH SÁCH GIÁ BÁN HIỆN HÀNH -->
                            <div class="table-responsive">
                                <table class="admin-table" id="pricingCurrentTable" style="font-size: 13px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 120px;">Mã SKU</th>
                                            <th style="min-width: 200px;">Tên Sản Phẩm / Món</th>
                                            <th style="width: 80px; text-align: center;">Quy Cách</th>
                                            <th style="width: 130px;">Phân Loại</th>
                                            <th style="width: 140px;">Phạm Vi Áp Dụng</th>
                                            <th style="width: 130px; text-align: right; color: var(--color-primary, #8C292E);">Giá Bán (VNĐ)</th>
                                            <th style="width: 120px; text-align: right;">Giá Vốn (COGS)</th>
                                            <th style="width: 110px; text-align: center;">Biên LN Gộp</th>
                                            <th style="width: 120px; text-align: center;">Hiệu Lực</th>
                                            <th style="width: 80px; text-align: center;">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="pricingCurrentTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>

                            <!-- PHÂN TRANG -->
                            <div class="pagination-footer" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; border-top: 1px solid var(--color-border, #E6E1DA);">
                                <span class="pagination-info" id="pricingPaginationInfo" style="font-size: 12.5px; color: var(--color-text-subtle, #7A6E65);">Trang 1 / 1</span>
                                <div class="pagination-buttons" id="pricingPaginationButtons" style="display: flex; gap: 6px;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 2: SO SÁNH GIÁ (PRICE COMPARISON MATRIX)   -->
                    <!-- ============================================== -->
                    <div class="pricing-tab-content" id="pricingTabContent-comparison" style="display: none;">
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; flex: 1;">
                                    <div class="search-box" style="position: relative; min-width: 240px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle, #7A6E65); font-size: 12px;"></i>
                                        <input type="text" id="searchCompareInput" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px;" placeholder="Tìm món so sánh giá..." oninput="ReveAdminApp.onCompareSearchInput(this.value)">
                                    </div>
                                    <select id="filterCompareCategory" class="form-input form-select" style="min-width: 170px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onCompareFilterChange()">
                                        <option value="ALL">Tất cả nhóm món</option>
                                        <option value="Cà phê">Cà phê</option>
                                        <option value="Trà">Trà &amp; Trà Sữa</option>
                                        <option value="Bánh">Bánh ngọt</option>
                                        <option value="Topping">Topping</option>
                                        <option value="Combo">Combo</option>
                                    </select>
                                    <span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="compareFilterCountLabel">Hiển thị 107 món</span>
                                </div>
                                <div>
                                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.exportComparisonPricingExcel()" style="height: 36px; font-size: 12.5px; display: inline-flex; align-items: center; gap: 6px;">
                                        <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                        <span>Xuất Ma Trận So Sánh</span>
                                    </button>
                                </div>
                            </div>

                            <!-- BẢNG MA TRẬN 6 CỘT CHUẨN ĐỀ BÀI (Section VIII) -->
                            <div class="table-responsive">
                                <table class="admin-table" id="pricingCompareTable" style="font-size: 12.5px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 110px;">Mã SKU</th>
                                            <th style="min-width: 170px;">Sản Phẩm / Món</th>
                                            <th style="width: 70px; text-align: center;">Size</th>
                                            <th style="width: 115px; text-align: right; background-color: #F0F7FF;">TP.HCM POS</th>
                                            <th style="width: 115px; text-align: right; background-color: #F0F7FF;">TP.HCM Web</th>
                                            <th style="width: 115px; text-align: right; background-color: #FFF7ED;">Hà Nội POS</th>
                                            <th style="width: 115px; text-align: right; background-color: #FFF7ED;">Hà Nội Web</th>
                                            <th style="width: 115px; text-align: right; background-color: #F2FAF8;">Đà Nẵng POS</th>
                                            <th style="width: 115px; text-align: right; background-color: #F2FAF8;">Đà Nẵng Web</th>
                                            <th style="width: 110px; text-align: right;">Giá Min</th>
                                            <th style="width: 110px; text-align: right;">Giá Max</th>
                                            <th style="width: 120px; text-align: center;">Chênh Lệch</th>
                                        </tr>
                                    </thead>
                                    <tbody id="pricingCompareTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 3: LỊCH SỬ ĐIỀU CHỈNH GIÁ (AUDIT LOG)       -->
                    <!-- ============================================== -->
                    <div class="pricing-tab-content" id="pricingTabContent-history" style="display: none;">
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div class="table-toolbar" style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap; flex: 1;">
                                    <div class="search-box" style="position: relative; min-width: 220px;">
                                        <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 10px; top: 11px; color: var(--color-text-subtle, #7A6E65); font-size: 12px;"></i>
                                        <input type="text" id="searchHistoryInput" class="form-input" style="padding-left: 30px; height: 36px; font-size: 13px;" placeholder="Tìm theo mã SKU, tên món..." oninput="ReveAdminApp.onHistorySearchInput(this.value)">
                                    </div>
                                    <select id="filterHistoryMarket" class="form-input form-select" style="min-width: 160px; height: 36px; padding: 4px 8px; font-size: 13px;" onchange="ReveAdminApp.onHistoryFilterChange()">
                                        <option value="ALL">Tất cả thị trường</option>
                                        <option value="HN">Thị trường Hà Nội</option>
                                        <option value="DN">Thị trường Đà Nẵng</option>
                                        <option value="HCM">Thị trường TP.HCM</option>
                                    </select>
                                    <span style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);" id="historyFilterCountLabel">12 bản ghi lịch sử</span>
                                </div>
                                <div>
                                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.exportHistoryPricingExcel()" style="height: 36px; font-size: 12.5px; display: inline-flex; align-items: center; gap: 6px;">
                                        <i class="fa-solid fa-file-excel" style="color: #2E7D32;"></i>
                                        <span>Xuất Lịch Sử Điều Chỉnh</span>
                                    </button>
                                </div>
                            </div>

                            <!-- BẢNG LỊCH SỬ ĐIỀU CHỈNH GIÁ (Section IX) -->
                            <div class="table-responsive">
                                <table class="admin-table" id="pricingHistoryTable" style="font-size: 12.5px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 100px;">Mã Nhật Ký</th>
                                            <th style="width: 120px;">Mã SKU</th>
                                            <th style="min-width: 160px;">Tên Sản Phẩm &amp; Size</th>
                                            <th style="width: 140px;">Phạm Vi Áp Dụng</th>
                                            <th style="width: 110px; text-align: right;">Giá Trước</th>
                                            <th style="width: 110px; text-align: right; color: var(--color-primary, #8C292E);">Giá Sau</th>
                                            <th style="width: 110px; text-align: center;">Mức Đổi</th>
                                            <th style="width: 130px; text-align: center;">Thời Gian Hiệu Lực</th>
                                            <th style="width: 140px;">Người Thực Hiện</th>
                                            <th style="min-width: 220px;">Lý Do Điều Chỉnh</th>
                                            <th style="width: 100px; text-align: center;">Trạng Thái</th>
                                        </tr>
                                    </thead>
                                    <tbody id="pricingHistoryTableBody">
                                        <!-- Render tự động -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- ============================================== -->
                    <!-- TAB 4: DANH MỤC BẢNG GIÁ & ĐỘ ƯU TIÊN          -->
                    <!-- ============================================== -->
                    <div class="pricing-tab-content" id="pricingTabContent-books" style="display: none;">
                        <div class="admin-card table-card" style="margin-bottom: 24px;">
                            <div style="padding: 14px 18px; border-bottom: 1px solid var(--color-border, #E6E1DA);">
                                <h4 style="margin: 0; font-size: 14.5px; font-weight: 700; color: var(--color-text, #2C1810);">Danh Sách Bảng Giá Định Danh &amp; Quy Tắc Phân Tầng Ưu Tiên (Price Resolution Logic)</h4>
                                <p style="margin: 3px 0 0 0; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">Thứ tự giải quyết giá: Giá Chi Nhánh (Priority 400) &gt; Giá Kênh Bán (300) &gt; Giá Thị Trường (200) &gt; Bảng Giá Cơ Sở (100 Fallback).</p>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" style="font-size: 13px;">
                                    <thead>
                                        <tr style="background-color: #F8F6F4;">
                                            <th style="width: 140px;">Mã Bảng Giá</th>
                                            <th style="min-width: 240px;">Tên Bảng Giá</th>
                                            <th style="width: 130px;">Phạm Vi (Scope)</th>
                                            <th style="width: 160px;">Áp Dụng Cho</th>
                                            <th style="width: 110px; text-align: center;">Độ Ưu Tiên</th>
                                            <th style="width: 100px; text-align: center;">Thuế VAT</th>
                                            <th style="width: 140px;">Thời Gian Hiệu Lực</th>
                                            <th style="width: 120px; text-align: center;">Trạng Thái</th>
                                        </tr>
                                    </thead>
                                    <tbody id="priceBooksTableBody">
                                        <tr>
                                            <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">PB-MKT-HN</strong></td>
                                            <td><strong>Bảng giá thị trường Hà Nội</strong><div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">HN-01 Cầu Giấy &amp; HN-02 Hoàn Kiếm / Tràng Tiền</div></td>
                                            <td><span class="tab-badge-pill" style="background-color: #E3F2FD; color: #1565C0;">MARKET</span></td>
                                            <td>Thị trường Hà Nội</td>
                                            <td style="text-align: center;"><strong style="color: #E65100;">200 (Ưu tiên 2)</strong></td>
                                            <td style="text-align: center;">8% (Đã gồm)</td>
                                            <td style="font-size: 12px;">Từ 01/07/2025</td>
                                            <td style="text-align: center;"><span class="badge-status badge-completed">Đang áp dụng</span></td>
                                        </tr>
                                        <tr>
                                            <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">PB-MKT-DN</strong></td>
                                            <td><strong>Bảng giá thị trường Đà Nẵng</strong><div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">DN-01 Bạch Đằng (Hải Châu)</div></td>
                                            <td><span class="tab-badge-pill" style="background-color: #E8F5E9; color: #2E7D32;">MARKET</span></td>
                                            <td>Thị trường Đà Nẵng</td>
                                            <td style="text-align: center;"><strong style="color: #E65100;">200 (Ưu tiên 2)</strong></td>
                                            <td style="text-align: center;">8% (Đã gồm)</td>
                                            <td style="font-size: 12px;">Từ 01/09/2025</td>
                                            <td style="text-align: center;"><span class="badge-status badge-completed">Đang áp dụng</span></td>
                                        </tr>
                                        <tr>
                                            <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">PB-BASE-2024</strong></td>
                                            <td><strong>Bảng giá cơ sở toàn hệ thống 2024</strong><div style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">Mức giá chuẩn TP.HCM (HCM-01, 02, 03) &amp; Toàn quốc</div></td>
                                            <td><span class="tab-badge-pill" style="background-color: #FFF3E0; color: #F57C00;">GLOBAL_BASE</span></td>
                                            <td>Toàn bộ chi nhánh (Fallback)</td>
                                            <td style="text-align: center;"><strong>100 (Cơ sở)</strong></td>
                                            <td style="text-align: center;">8% (Đã gồm)</td>
                                            <td style="font-size: 12px;">Từ 01/12/2024</td>
                                            <td style="text-align: center;"><span class="badge-status badge-completed">Đang áp dụng</span></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>"""

content = content[:start_view] + new_pricing_section + content[end_pos:]

# Now check if #modalAdjustPrice is already present, if not add it right before </body> or inside modals area
if 'id="modalAdjustPrice"' not in content:
    modal_code = """
    <!-- MODAL THÊM / ĐIỀU CHỈNH GIÁ BÁN (FE-05L) -->
    <div class="admin-modal" id="modalAdjustPrice" style="display: none;">
        <div class="modal-backdrop" onclick="ReveAdminApp.closeModal('modalAdjustPrice')"></div>
        <div class="modal-dialog" style="max-width: 600px; margin: 40px auto; background: #fff; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); overflow: hidden; position: relative; z-index: 1050;">
            <div class="modal-header" style="padding: 16px 20px; border-bottom: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: space-between; align-items: center; background-color: #FAF9F8;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-tags" style="color: var(--color-primary, #8C292E); font-size: 16px;"></i>
                    <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: var(--color-text, #2C1810);">Điều Chỉnh / Thiết Lập Mức Giá Mới</h3>
                </div>
                <button type="button" class="btn-close" onclick="ReveAdminApp.closeModal('modalAdjustPrice')" style="background: none; border: none; font-size: 18px; cursor: pointer; color: #7A6E65;">&times;</button>
            </div>
            <form id="formAdjustPrice" onsubmit="event.preventDefault(); ReveAdminApp.savePriceAdjustment();">
                <div class="modal-body" style="padding: 20px; max-height: calc(85vh - 120px); overflow-y: auto;">
                    <!-- Chọn Món / SKU -->
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label for="adjustPriceItemSelect" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Sản phẩm / SKU cần điều chỉnh: <span style="color: #C62828;">*</span></label>
                        <select id="adjustPriceItemSelect" class="form-input form-select" style="width: 100%; height: 38px; font-size: 13px;" onchange="ReveAdminApp.onAdjustItemSelectChange()" required>
                            <!-- Render tự động -->
                        </select>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <!-- Thị Trường -->
                        <div class="form-group">
                            <label for="adjustPriceMarketSelect" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Thị trường áp dụng: <span style="color: #C62828;">*</span></label>
                            <select id="adjustPriceMarketSelect" class="form-input form-select" style="width: 100%; height: 38px; font-size: 13px;" onchange="ReveAdminApp.calculatePriceMarginPreview()" required>
                                <option value="HCM">TP. Hồ Chí Minh (PB-BASE-2024)</option>
                                <option value="HN">Hà Nội (PB-MKT-HN)</option>
                                <option value="DN">Đà Nẵng (PB-MKT-DN)</option>
                                <option value="ALL">Đồng bộ cả 3 thị trường</option>
                            </select>
                        </div>
                        <!-- Kênh Bán -->
                        <div class="form-group">
                            <label for="adjustPriceChannelSelect" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Kênh bán hàng: <span style="color: #C62828;">*</span></label>
                            <select id="adjustPriceChannelSelect" class="form-input form-select" style="width: 100%; height: 38px; font-size: 13px;" onchange="ReveAdminApp.calculatePriceMarginPreview()" required>
                                <option value="ALL">Tất cả kênh (POS &amp; Website)</option>
                                <option value="POS">POS — Bán tại quầy cửa hàng</option>
                                <option value="WEB">Website — Đặt trước / Giao hàng trực tuyến</option>
                            </select>
                        </div>
                    </div>

                    <!-- Khung Đối Chiếu Giá Hiện Tại & Giá Vốn -->
                    <div style="background-color: #F8F6F4; border: 1px solid #E6E1DA; border-radius: 6px; padding: 12px 14px; margin-bottom: 14px; font-size: 12.5px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <div>
                            <span style="color: #7A6E65;">Giá bán hiện tại:</span>
                            <strong id="adjustPriceCurrentDisplay" style="display: block; font-size: 14px; color: #2C1810;">35.000 đ</strong>
                        </div>
                        <div>
                            <span style="color: #7A6E65;">Giá vốn tham chiếu (COGS):</span>
                            <strong id="adjustPriceCogsDisplay" style="display: block; font-size: 14px; color: #C2410C;">11.500 đ</strong>
                        </div>
                    </div>

                    <!-- Nhập Giá Bán Mới -->
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label for="adjustPriceNewInput" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Giá bán mới (Đã gồm 8% VAT) (VNĐ): <span style="color: #C62828;">*</span></label>
                        <input type="number" id="adjustPriceNewInput" class="form-input" style="width: 100%; height: 38px; font-size: 14px; font-weight: 700; color: var(--color-primary, #8C292E);" min="1000" step="500" placeholder="VD: 39000" oninput="ReveAdminApp.calculatePriceMarginPreview()" required>
                    </div>

                    <!-- Khung Tính Toán Biên Lợi Nhuận Dự Kiến Real-time -->
                    <div id="adjustPricePreviewCard" style="background-color: #F0F7FF; border: 1px solid #BBDEFB; border-radius: 6px; padding: 12px 14px; margin-bottom: 14px; font-size: 12.5px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <span style="color: #555;">Chênh lệch giá:</span>
                            <strong id="adjustPriceDiffDisplay" style="color: #1565C0;">+0 đ (+0.0%)</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <span style="color: #555;">Doanh thu chưa thuế (VAT 8%):</span>
                            <span id="adjustPriceNetRevDisplay" style="font-weight: 600;">—</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <span style="color: #555;">Lợi nhuận gộp đơn vị:</span>
                            <strong id="adjustPriceGrossProfitDisplay" style="color: #2E7D32;">—</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between;">
                            <span style="color: #555; font-weight: 600;">Biên lợi nhuận gộp dự kiến:</span>
                            <strong id="adjustPriceMarginDisplay" style="color: #00796B; font-size: 13.5px;">— %</strong>
                        </div>
                    </div>

                    <!-- Cảnh báo nếu giá bán < giá vốn -->
                    <div id="adjustPriceWarningAlert" style="display: none; background-color: #FFEBEE; border: 1px solid #FFCDD2; color: #C62828; padding: 10px 14px; border-radius: 6px; font-size: 12px; margin-bottom: 14px;">
                        <i class="fa-solid fa-triangle-exclamation" style="margin-right: 6px;"></i>
                        <strong>CẢNH BÁO:</strong> Mức giá bán mới thấp hơn giá vốn tham chiếu (COGS). Điều này sẽ gây thua lỗ gộp trên từng sản phẩm bán ra!
                    </div>

                    <!-- Thời Gian Hiệu Lực -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
                        <div class="form-group">
                            <label for="adjustPriceEffectiveFrom" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Bắt đầu hiệu lực: <span style="color: #C62828;">*</span></label>
                            <input type="datetime-local" id="adjustPriceEffectiveFrom" class="form-input" style="width: 100%; height: 38px; font-size: 13px;" required>
                        </div>
                        <div class="form-group">
                            <label for="adjustPriceEffectiveTo" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Kết thúc hiệu lực (Tùy chọn):</label>
                            <input type="datetime-local" id="adjustPriceEffectiveTo" class="form-input" style="width: 100%; height: 38px; font-size: 13px;">
                        </div>
                    </div>

                    <!-- Lý Do Điều Chỉnh -->
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label for="adjustPriceReason" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Lý do điều chỉnh giá: <span style="color: #C62828;">*</span></label>
                        <textarea id="adjustPriceReason" class="form-input" rows="2" style="width: 100%; font-size: 13px; padding: 8px 10px;" placeholder="Ghi chú nguyên nhân điều chỉnh (VD: Chiến dịch mùa vụ, cân đối giá nguyên liệu...)" required></textarea>
                    </div>

                    <!-- Hộp Kiểm Xác Nhận Nghiệp Vụ (Section VI) -->
                    <div style="background-color: #FFF9F5; border: 1px solid #FFE0B2; padding: 10px 14px; border-radius: 6px; margin-bottom: 10px;">
                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: #2C1810; cursor: pointer; margin: 0;">
                            <input type="checkbox" id="adjustPriceConfirmCheck" style="margin-top: 2px;" required>
                            <span>Tôi xác nhận áp dụng mức giá này. Mức giá mới sẽ không ảnh hưởng hoặc tính lại giá của các đơn hàng trong quá khứ.</span>
                        </label>
                    </div>
                </div>
                <div class="modal-footer" style="padding: 14px 20px; border-top: 1px solid var(--color-border, #E6E1DA); display: flex; justify-content: flex-end; gap: 10px; background-color: #FAF9F8;">
                    <button type="button" class="btn-secondary" onclick="ReveAdminApp.closeModal('modalAdjustPrice')" style="height: 38px; padding: 0 16px; font-size: 13px;">Hủy Bỏ</button>
                    <button type="submit" class="btn-primary" style="height: 38px; padding: 0 20px; font-size: 13px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-check" style="margin-right: 6px;"></i>
                        <span>Lưu &amp; Áp Dụng Mức Giá</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
"""
    # Insert before </body>
    body_end = content.rfind('</body>')
    if body_end != -1:
        content = content[:body_end] + modal_code + '\n' + content[body_end:]

with open(INDEX_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated frontend/admin/index.html with FE-05L 3-tab layout and #modalAdjustPrice successfully!')
