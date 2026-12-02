import re

html_path = 'frontend/admin/index.html'
html = open(html_path, encoding='utf-8').read()

# 1. Update Header Buttons
# Add id="btnSyncPosPricing"
html = re.sub(
    r'<button type="button" class="btn-secondary" onclick="ReveAdminApp\.syncPricingToPos\(\)" style="([^"]*)">\s*<i class="fa-solid fa-cash-register"',
    r'<button type="button" class="btn-secondary" id="btnSyncPosPricing" onclick="ReveAdminApp.syncPricingToPos()" style="\1">\n                                <i class="fa-solid fa-cash-register"',
    html
)

# Add id="btnOpenAdjustPrice"
html = re.sub(
    r'<button type="button" class="btn-primary" onclick="ReveAdminApp\.openAdjustPriceModal\(\)" style="([^"]*)">\s*<i class="fa-solid fa-plus"></i>\s*<span>Điều Chỉnh / Thêm Giá</span>',
    r'<button type="button" class="btn-primary" id="btnOpenAdjustPrice" onclick="ReveAdminApp.openAdjustPriceModal()" style="\1">\n                                <i class="fa-solid fa-plus"></i>\n                                <span>Điều Chỉnh / Thêm Giá</span>',
    html
)

# Add id="pricingTabBtn-rules" as an alias or dual id
html = html.replace(
    'id="pricingTabBtn-books" onclick="ReveAdminApp.switchPricingTab(\'books\')"',
    'id="pricingTabBtn-books" data-tab="rules" onclick="ReveAdminApp.switchPricingTab(\'books\')"'
)

# 2. Replace the modalAdjustPrice block with standard modal-backdrop pattern
old_modal_start = html.find('<!-- MODAL THÊM / ĐIỀU CHỈNH GIÁ BÁN (FE-05L) -->')
old_modal_end = html.find('</body>', old_modal_start)

if old_modal_start != -1 and old_modal_end != -1:
    modal_replacement = '''<!-- MODAL THÊM / ĐIỀU CHỈNH GIÁ BÁN (FE-05L) -->
    <div class="modal-backdrop" id="modalAdjustPrice">
        <div class="admin-modal modal-md" role="dialog" aria-modal="true" style="max-width: 620px;">
            <div class="modal-header">
                <div>
                    <h3 class="modal-title" style="display: flex; align-items: center; gap: 8px;">
                        <i class="fa-solid fa-tags" style="color: var(--color-primary, #8C292E);"></i>
                        <span>Điều Chỉnh / Thiết Lập Mức Giá Mới</span>
                    </h3>
                    <p style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); margin: 2px 0 0 0;">Cập nhật giá bán theo thị trường và kênh bán niêm yết (FE-05L).</p>
                </div>
                <button type="button" class="btn-modal-close" onclick="ReveAdminApp.closeModal('modalAdjustPrice')" aria-label="Đóng" title="Đóng"><i class="fa-solid fa-xmark"></i></button>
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
                                <option value="POS">Tại quầy / POS (In-store)</option>
                                <option value="WEB">Trực tuyến / Website (Online)</option>
                            </select>
                        </div>
                    </div>

                    <!-- Thông Tin Giá Hiện Tại & Giá Vốn -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; background-color: #F7F5F2; padding: 12px; border-radius: 6px;">
                        <div>
                            <span style="display: block; font-size: 11px; color: #7A6E65; text-transform: uppercase;">Giá hiện tại:</span>
                            <strong id="adjustPriceCurrentPriceDisplay" style="font-size: 15px; color: #2C1810;">32.000 đ</strong>
                        </div>
                        <div>
                            <span style="display: block; font-size: 11px; color: #7A6E65; text-transform: uppercase;">Giá vốn tham chiếu (COGS):</span>
                            <strong id="adjustPriceCogsDisplay" style="font-size: 15px; color: #C62828;">10.200 đ</strong>
                        </div>
                    </div>

                    <!-- Mức Giá Mới & Biên Lợi Nhuận Dự Kiến -->
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label for="adjustPriceNewPriceInput" style="display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Giá bán mới (VNĐ, đã gồm VAT 8%): <span style="color: #C62828;">*</span></label>
                        <input type="number" id="adjustPriceNewPriceInput" class="form-input" style="width: 100%; height: 38px; font-size: 14px; font-weight: 600;" placeholder="Nhập mức giá mới..." min="1000" step="500" oninput="ReveAdminApp.calculatePriceMarginPreview()" required>
                    </div>

                    <!-- Box Tính Toán Biên Lợi Nhuận Tự Động (Section VII) -->
                    <div style="background-color: #E8F5E9; border: 1px solid #C8E6C9; padding: 12px; border-radius: 6px; margin-bottom: 14px; font-size: 12.5px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <span style="color: #555;">Doanh thu thuần (chưa VAT 8%):</span>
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
                    <button type="submit" id="btnSubmitAdjustPrice" class="btn-primary" style="height: 38px; padding: 0 20px; font-size: 13px; background-color: var(--color-primary, #8C292E); border-color: var(--color-primary, #8C292E);">
                        <i class="fa-solid fa-check" style="margin-right: 6px;"></i>
                        <span>Lưu &amp; Áp Dụng Mức Giá</span>
                    </button>
                </div>
            </form>
        </div>
    </div>\n\n'''
    html = html[:old_modal_start] + modal_replacement + html[old_modal_end:]
    open(html_path, 'w', encoding='utf-8').write(html)
    print("Successfully updated index.html with standard modal-backdrop wrapper and button IDs.")
else:
    print("Could not locate modal comment in index.html.")
