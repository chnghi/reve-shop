path = 'frontend/admin/index.html'
html = open(path, encoding='utf-8').read()

# 1. Add Tab 3 & Tab 4 buttons to #view-reports
old_tabs = '''                        <button type="button" class="tab-nav-btn" id="reportsTabBtn-catalog" onclick="ReveAdminApp.switchReportsTab('catalog')">
                            <i class="fa-solid fa-mug-hot"></i> 2. Sản Phẩm, Danh Mục &amp; Khuyến Mãi
                        </button>
                    </div>'''
new_tabs = '''                        <button type="button" class="tab-nav-btn" id="reportsTabBtn-catalog" onclick="ReveAdminApp.switchReportsTab('catalog')">
                            <i class="fa-solid fa-mug-hot"></i> 2. Sản Phẩm, Danh Mục &amp; Khuyến Mãi
                        </button>
                        <button type="button" class="tab-nav-btn" id="reportsTabBtn-peak" onclick="ReveAdminApp.switchReportsTab('peak')">
                            <i class="fa-solid fa-clock"></i> 3. Khung Giờ Vàng &amp; Năng Suất Ca (FE-05K)
                        </button>
                        <button type="button" class="tab-nav-btn" id="reportsTabBtn-dss" onclick="ReveAdminApp.switchReportsTab('dss')">
                            <i class="fa-solid fa-compass"></i> 4. Thời Tiết, Mùa Vụ &amp; Đề Xuất (FE-05K)
                        </button>
                    </div>'''
if old_tabs not in html:
    raise RuntimeError('Could not find #view-reports tabs')
html = html.replace(old_tabs, new_tabs)

# 2. Add Tab 3 & Tab 4 content panes right before closing </section> of #view-reports
rep_start = html.find('id="view-reports"')
rep_end = html.find('                </section>', rep_start)
if rep_start == -1 or rep_end == -1:
    raise RuntimeError('Could not find end of #view-reports')

dss_panes = '''
                    <!-- TAB 3: KHUNG GIỜ VÀNG & NĂNG SUẤT CA (FE-05K) -->
                    <div class="reports-tab-content" id="reportsTabContent-peak" style="display: none;">
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
                            <div class="dashboard-card" style="padding: 16px;">
                                <div style="font-size: 12px; color: var(--color-text-subtle); margin-bottom: 4px;">Khung Giờ Cao Điểm Nhất</div>
                                <div id="dssPeakHourLabel" style="font-size: 20px; font-weight: 700; color: #8C292E;">—</div>
                                <div id="dssPeakHourSub" style="font-size: 12px; color: #2E7D32; margin-top: 4px;">—</div>
                            </div>
                            <div class="dashboard-card" style="padding: 16px;">
                                <div style="font-size: 12px; color: var(--color-text-subtle); margin-bottom: 4px;">Khung Giờ Thấp Điểm (Gợi ý Happy Hour)</div>
                                <div id="dssOffPeakHourLabel" style="font-size: 20px; font-weight: 700; color: #C2410C;">—</div>
                                <div id="dssOffPeakHourSub" style="font-size: 12px; color: var(--color-text-subtle); margin-top: 4px;">—</div>
                            </div>
                            <div class="dashboard-card" style="padding: 16px;">
                                <div style="font-size: 12px; color: var(--color-text-subtle); margin-bottom: 4px;">Nguồn Dữ Liệu Xếp Ca</div>
                                <div style="font-size: 16px; font-weight: 700; color: #1565C0;">v_hourly_branch_workload</div>
                                <div style="font-size: 12px; color: var(--color-text-subtle); margin-top: 4px;">Trung bình thực tế T11/2026 (06:00–22:00)</div>
                            </div>
                        </div>

                        <div class="dashboard-card" style="margin-bottom: 20px;">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Biểu Đồ Mật Độ Đơn Hàng &amp; Doanh Thu Theo Giờ Mở Cửa</h3>
                                    <p class="card-subtitle">Xác định khung giờ cao điểm phục vụ điều phối Barista &amp; Thu ngân</p>
                                </div>
                            </div>
                            <div class="chart-wrapper" style="height: 290px;">
                                <canvas id="chartDssHourlyPeak"></canvas>
                            </div>
                        </div>

                        <div class="dashboard-card">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Ma Trận Khung Giờ Vàng &amp; Đề Xuất Điều Phối Ca Theo Chi Nhánh</h3>
                                    <p class="card-subtitle">Tổng hợp Top 3 giờ cao điểm, giờ thấp điểm và hành động xếp ca cho từng cửa hàng</p>
                                </div>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" style="font-size: 12.5px;">
                                    <thead>
                                        <tr>
                                            <th>Chi Nhánh</th>
                                            <th style="text-align: right;">Đơn TB/Ngày</th>
                                            <th>Top 3 Khung Giờ Vàng</th>
                                            <th style="text-align: right;">Doanh Thu Giờ Đỉnh</th>
                                            <th>Giờ Thấp Điểm</th>
                                            <th>Gợi Ý Điều Phối Ca &amp; KM</th>
                                        </tr>
                                    </thead>
                                    <tbody id="dssBranchPeakTbody"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- TAB 4: THỜI TIẾT, MÙA VỤ & ĐỀ XUẤT QUYẾT ĐỊNH (FE-05K) -->
                    <div class="reports-tab-content" id="reportsTabContent-dss" style="display: none;">
                        <!-- Bảng Đề xuất hành động kinh doanh -->
                        <div class="dashboard-card" style="margin-bottom: 20px;">
                            <div class="dashboard-card-header">
                                <div>
                                    <h3 class="card-title">Đề Xuất Quyết Định Kinh Doanh Có Căn Cứ Định Lượng</h3>
                                    <p class="card-subtitle">Tự động đối chiếu từ dữ liệu đơn hàng, tồn kho, ca làm việc, voucher và thời tiết trên DB V2</p>
                                </div>
                            </div>
                            <div class="table-responsive">
                                <table class="admin-table" style="font-size: 12.5px;">
                                    <thead>
                                        <tr>
                                            <th style="width: 85px;">Mã</th>
                                            <th style="width: 150px;">Lĩnh Vực</th>
                                            <th style="width: 85px; text-align: center;">Ưu Tiên</th>
                                            <th>Khuyến Nghị &amp; Căn Cứ Số Liệu V2</th>
                                            <th>Hành Động Đề Xuất</th>
                                            <th style="width: 170px; text-align: center;">Trạng Thái / Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="dssRecommendationsTbody"></tbody>
                                </table>
                            </div>
                        </div>

                        <div class="charts-grid-two-col">
                            <!-- Tác động thời tiết 3 thị trường -->
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Tác Động Thời Tiết Tới Sức Mua (24 Tháng)</h3>
                                        <p class="card-subtitle">Số liệu từ bảng daily_market_weather (2.190 ngày quan trắc)</p>
                                    </div>
                                </div>
                                <div class="table-responsive" style="max-height: 360px; overflow-y: auto;">
                                    <table class="admin-table" style="font-size: 12.5px;">
                                        <thead>
                                            <tr>
                                                <th>Thị Trường</th>
                                                <th>Thời Tiết</th>
                                                <th style="text-align: right;">Số Ngày</th>
                                                <th style="text-align: right;">Đơn TB/Ngày</th>
                                                <th style="text-align: right;">DTT TB/Ngày</th>
                                            </tr>
                                        </thead>
                                        <tbody id="dssWeatherTbody"></tbody>
                                    </table>
                                </div>
                            </div>

                            <!-- 13 Sự kiện mùa vụ -->
                            <div class="dashboard-card">
                                <div class="dashboard-card-header">
                                    <div>
                                        <h3 class="card-title">Hiệu Ứng 13 Sự Kiện &amp; Mùa Vụ (2024–2026)</h3>
                                        <p class="card-subtitle">Đối soát từ bảng business_calendar_events</p>
                                    </div>
                                </div>
                                <div class="table-responsive" style="max-height: 360px; overflow-y: auto;">
                                    <table class="admin-table" style="font-size: 12.5px;">
                                        <thead>
                                            <tr>
                                                <th>Sự Kiện</th>
                                                <th>Thời Gian</th>
                                                <th>Thị Trường</th>
                                                <th style="text-align: right;">Đơn TB/Ngày</th>
                                                <th style="text-align: right;">Doanh Thu Thuần</th>
                                            </tr>
                                        </thead>
                                        <tbody id="dssEventsTbody"></tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
'''

html = html[:rep_end] + dss_panes + html[rep_end:]
open(path, 'w', encoding='utf-8').write(html)
print('Updated index.html successfully for FE-05K!')
