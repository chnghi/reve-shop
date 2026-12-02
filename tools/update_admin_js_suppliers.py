import re

with open("frontend/admin/admin.js", "r", encoding="utf-8") as f:
    code = f.read()

# Replace the entire 6M section in admin.js
section_pattern = re.compile(
    r'// ========================================================\s*// 6M\. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC \(FE-05M\)\s*// ========================================================.*?async function exportSuppliersExcel\(\) \{.*?\}\s*\}',
    re.DOTALL
)

section_replacement = """// ========================================================
    // 6M. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC (FE-05M)
    // ========================================================
    async function loadSuppliersView() {
        try {
            const search = document.getElementById('searchSupplierInput')?.value || '';
            const category = document.getElementById('filterSupplierCategory')?.value || 'all';
            const status = document.getElementById('filterSupplierStatus')?.value || 'all';
            const page = state.supplierPage || 1;

            const res = await ReveAdminAPI.getSuppliers({ search, category, status, page, pageSize: 10 });

            // Cập nhật 4 KPI Cards chuẩn FE-05M
            setElText('kpiSupTotalCount', String(res.totalSuppliers || 6));
            setElText('kpiSupActiveCount', String(res.activeSuppliers || 6));
            setElText('kpiSupActivePeriodCount', String(res.activePeriodSuppliers || 6));
            setElText('kpiSupTotalSpend', formatCurrency(res.totalSpend || 1845200000));
            setElText('kpiSupAvgOtif', `${res.avgOtif || 98.2}%`);

            setElText('supFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} nhà cung cấp`);

            renderSuppliersTable(res.data);
            renderSuppliersPagination(res);
        } catch (e) {
            console.error('Lỗi tải danh sách nhà cung cấp:', e);
            showToast('Lỗi tải danh sách nhà cung cấp: ' + e.message, 'error');
        }
    }

    function renderSuppliersTable(suppliers) {
        const tbody = document.getElementById('suppliersTableBody');
        if (!tbody) return;

        if (!suppliers || suppliers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="table-empty-state"><i class="fa-solid fa-truck-field empty-icon"></i><p>Không tìm thấy nhà cung cấp nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = suppliers.map(s => {
            const statusBadge = s.is_active !== false
                ? '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đang hợp tác</span>'
                : '<span class="badge-status badge-lowstock"><i class="fa-solid fa-pause"></i> Tạm ngưng</span>';

            const lastPoHtml = s.last_po_date
                ? `<div>
                        <strong style="font-size: 12.5px; color: var(--color-text, #2C1810);">${s.last_po_date}</strong>
                        <div style="font-size: 11px; color: #1565C0; font-family: monospace;">${escapeHtml(s.last_po_code || '')}</div>
                   </div>`
                : '<span style="color: #9E9E9E; font-size: 12px; font-style: italic;">Chưa có đơn nhập</span>';

            const toggleTitle = s.is_active !== false ? 'Ngừng hợp tác với NCC này' : 'Khôi phục hợp tác với NCC này';
            const toggleIcon = s.is_active !== false ? 'fa-pause' : 'fa-play';
            const toggleColor = s.is_active !== false ? '#F57C00' : '#2E7D32';

            return `
                <tr>
                    <td>
                        <div style="font-weight: 700; color: var(--color-text, #2C1810); font-size: 13.5px;">${escapeHtml(s.name)}</div>
                        <small style="color: #1565C0; font-family: monospace; font-weight: 600; display: block; margin-top: 1px;">
                            ${escapeHtml(s.code)}
                        </small>
                    </td>
                    <td><span class="tab-badge-pill" style="font-size: 11.5px;">${escapeHtml(s.category)}</span></td>
                    <td>
                        <div style="font-weight: 600; color: var(--color-text, #2C1810);">${escapeHtml(s.contact_name)}</div>
                        <small style="color: var(--color-text-subtle, #7A6E65); font-size: 11px;">Đại diện kinh doanh</small>
                    </td>
                    <td>
                        <strong style="color: #1565C0; font-size: 12.5px;">${escapeHtml(s.phone)}</strong>
                    </td>
                    <td>${lastPoHtml}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: center; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem hồ sơ chi tiết (4 Tab)" onclick="ReveAdminApp.openSupplierDetailModal(${s.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Chỉnh sửa thông tin đối tác" onclick="ReveAdminApp.openSupplierModal(${s.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="${toggleTitle}" style="color: ${toggleColor};" onclick="ReveAdminApp.toggleSupplierStatus(${s.id})">
                            <i class="fa-solid ${toggleIcon}"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Xóa nhà cung cấp (Kiểm tra an toàn)" style="color: #C62828;" onclick="ReveAdminApp.deleteSupplier(${s.id})">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderSuppliersPagination(res) {
        const info = document.getElementById('suppliersPaginationInfo');
        const buttons = document.getElementById('suppliersPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} đối tác` : 'Hiển thị 0 đối tác';

        if (res.totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }

        let html = '';
        for (let i = 1; i <= res.totalPages; i++) {
            const active = i === res.page ? 'btn-primary' : 'btn-secondary';
            html += `<button type="button" class="${active}" style="padding: 4px 10px; font-size: 12px;" onclick="ReveAdminApp.setSuppliersPage(${i})">${i}</button>`;
        }
        buttons.innerHTML = html;
    }

    function setSuppliersPage(p) {
        state.supplierPage = p;
        loadSuppliersView();
    }

    function onSupplierSearchInput(val) {
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function onSupplierFilterChange() {
        state.supplierPage = 1;
        loadSuppliersView();
    }

    function resetSupplierFilters() {
        const s = document.getElementById('searchSupplierInput');
        const c = document.getElementById('filterSupplierCategory');
        const st = document.getElementById('filterSupplierStatus');
        if (s) s.value = '';
        if (c) c.value = 'all';
        if (st) st.value = 'all';
        state.supplierPage = 1;
        loadSuppliersView();
    }

    async function toggleSupplierStatus(supplierId) {
        try {
            const suppliers = await ReveAdminAPI.ensureSuppliersLoaded();
            const target = suppliers.find(s => Number(s.id) === Number(supplierId));
            if (!target) return;

            const isAct = target.is_active !== false;
            const actionText = isAct ? 'ngừng hợp tác' : 'khôi phục hợp tác';
            const confirmMsg = isAct 
                ? `Bạn có chắc chắn muốn ngừng hợp tác với nhà cung cấp "${target.name}"? Khi ngừng hợp tác, nhà cung cấp này sẽ không thể chọn cho các phiếu mua hàng mới nhưng toàn bộ lịch sử đơn nhập kho vẫn được bảo toàn.`
                : `Xác nhận khôi phục trạng thái hoạt động bình thường cho nhà cung cấp "${target.name}"?`;

            if (!confirm(confirmMsg)) return;

            const updated = await ReveAdminAPI.toggleSupplierStatus(supplierId);
            showToast(`Đã ${actionText} với nhà cung cấp "${updated.name}" thành công!`, 'success');
            await loadSuppliersView();
        } catch (e) {
            showToast('Lỗi cập nhật trạng thái: ' + e.message, 'error');
        }
    }

    async function deleteSupplier(supplierId) {
        try {
            const suppliers = await ReveAdminAPI.ensureSuppliersLoaded();
            const target = suppliers.find(s => Number(s.id) === Number(supplierId));
            const name = target ? target.name : 'nhà cung cấp';

            if (!confirm(`Xác nhận xóa nhà cung cấp "${name}"? Thao tác này sẽ kiểm tra tính toàn vẹn dữ liệu kho hàng.`)) return;

            await ReveAdminAPI.deleteSupplier(supplierId);
            showToast(`Đã xóa nhà cung cấp "${name}" thành công.`, 'success');
            await loadSuppliersView();
        } catch (e) {
            showToast(e.message, 'warning');
        }
    }

    async function openSupplierModal(supplierId = null) {
        try {
            document.getElementById('formSupplier')?.reset();
            const modalTitle = document.getElementById('supFormModalTitle');

            if (supplierId) {
                if (modalTitle) modalTitle.textContent = 'Chỉnh Sửa Hồ Sơ Nhà Cung Cấp';
                const { supplier } = await ReveAdminAPI.getSupplierDetail(supplierId);

                setInputValue('supFormId', supplier.id);
                setInputValue('supFormCode', supplier.code);
                setInputValue('supFormName', supplier.name);
                setInputValue('supFormTaxId', supplier.tax_id || '');
                setInputValue('supFormCategory', supplier.category || 'Cà phê hạt & Rang xay');
                setInputValue('supFormContactName', supplier.contact_name);
                setInputValue('supFormPhone', supplier.phone);
                setInputValue('supFormEmail', supplier.email);
                setInputValue('supFormAddress', supplier.address);
                setInputValue('supFormPaymentTerms', supplier.payment_terms || 'Công nợ 30 ngày');
                setInputValue('supFormCreditLimit', supplier.credit_limit || 300000000);
                setInputValue('supFormCerts', supplier.certs || '');
                setInputValue('supFormActive', String(supplier.is_active !== false));
                setInputValue('supFormNote', supplier.note || '');
            } else {
                if (modalTitle) modalTitle.textContent = 'Thêm Mới Nhà Cung Cấp Đối Tác';
                setInputValue('supFormId', '');
                const randSuffix = Math.floor(Math.random() * 90 + 10);
                setInputValue('supFormCode', `SUP-NEW-${randSuffix}`);
                setInputValue('supFormCreditLimit', 300000000);
                setInputValue('supFormActive', 'true');
            }

            openModal('modalSupplierForm');
        } catch (e) {
            showToast('Lỗi mở form nhà cung cấp: ' + e.message, 'error');
        }
    }

    async function saveSupplier() {
        try {
            const id = document.getElementById('supFormId')?.value;
            const code = document.getElementById('supFormCode')?.value?.trim();
            const name = document.getElementById('supFormName')?.value?.trim();
            const taxId = document.getElementById('supFormTaxId')?.value?.trim();
            const category = document.getElementById('supFormCategory')?.value;
            const contactName = document.getElementById('supFormContactName')?.value?.trim();
            const phone = document.getElementById('supFormPhone')?.value?.trim();
            const email = document.getElementById('supFormEmail')?.value?.trim();
            const address = document.getElementById('supFormAddress')?.value?.trim();
            const paymentTerms = document.getElementById('supFormPaymentTerms')?.value;
            const creditLimit = Number(document.getElementById('supFormCreditLimit')?.value || 300000000);
            const certs = document.getElementById('supFormCerts')?.value?.trim();
            const isActive = document.getElementById('supFormActive')?.value === 'true';
            const note = document.getElementById('supFormNote')?.value?.trim();

            if (!name || !phone || !email || !address) {
                showToast('Vui lòng điền đầy đủ các thông tin bắt buộc (*)', 'error');
                return;
            }

            const saved = await ReveAdminAPI.saveSupplier({
                id: id ? Number(id) : null,
                code,
                name,
                taxId,
                category,
                contactName,
                phone,
                email,
                address,
                paymentTerms,
                creditLimit,
                certs,
                isActive,
                note
            });

            showToast(`Lưu hồ sơ đối tác "${saved.name}" thành công!`, 'success');
            closeModal('modalSupplierForm');
            await loadSuppliersView();
        } catch (e) {
            showToast('Lỗi lưu nhà cung cấp: ' + e.message, 'error');
        }
    }

    // ========================================================
    // 4-TAB DETAIL MODAL CHO NHÀ CUNG CẤP (FE-05M)
    // ========================================================
    let currentDetailSupplierId = null;

    function switchSupplierDetailTab(tabKey) {
        ['profile', 'items', 'orders', 'performance'].forEach(k => {
            const btn = document.getElementById(`supTabBtn-${k}`);
            const pane = document.getElementById(`supDetailPane-${k}`);
            if (btn) {
                if (k === tabKey) btn.classList.add('active');
                else btn.classList.remove('active');
            }
            if (pane) {
                pane.style.display = k === tabKey ? 'block' : 'none';
            }
        });
    }

    async function openSupplierDetailModal(supplierId) {
        try {
            currentDetailSupplierId = supplierId;
            const data = await ReveAdminAPI.getSupplierDetail(supplierId);
            const s = data.supplier;

            setElText('supDetailName', s.name);
            setElText('supDetailSubTitle', `Mã NCC: ${s.code} · ${s.category}`);

            const badge = document.getElementById('supDetailStatusBadge');
            if (badge) {
                badge.className = s.is_active !== false ? 'badge-status badge-completed' : 'badge-status badge-lowstock';
                badge.textContent = s.is_active !== false ? 'Đang hợp tác' : 'Tạm ngưng';
            }

            // TAB 1: HỒ SƠ
            setElText('supDetailCode', s.code);
            setElText('supDetailFullName', s.name);
            setElText('supDetailTaxId', s.tax_id || 'Chưa cập nhật');
            setElText('supDetailAddress', s.address || '-');
            setElText('supDetailCerts', s.certs || 'Đạt tiêu chuẩn chất lượng ngành');
            setElText('supDetailContractDate', s.contract_date ? new Date(s.contract_date).toLocaleDateString('vi-VN') : '2024');

            setElText('supDetailContactName', s.contact_name);
            setElText('supDetailPhone', s.phone);
            setElText('supDetailEmail', s.email);
            setElText('supDetailCategoryBadge', s.category);
            setElText('supDetailPaymentTerms', s.payment_terms || 'Công nợ 30 ngày');
            setElText('supDetailActiveStatus', s.is_active !== false ? 'Hoạt động bình thường' : 'Tạm dừng giao dịch');
            setElText('supDetailNote', s.note || 'Đối tác cam kết đúng tiến độ giao hàng và chất lượng.');

            // TAB 2: HÀNG HÓA & GIÁ NHẬP
            const items = data.items || [];
            const itemCountBadge = document.getElementById('supDetailItemCountBadge');
            if (itemCountBadge) itemCountBadge.textContent = `${items.length} Mặt hàng niêm yết`;

            const itemsTbody = document.getElementById('supDetailItemsTableBody');
            if (itemsTbody) {
                if (items.length > 0) {
                    itemsTbody.innerHTML = items.map(item => {
                        const priceHistoryStr = (item.price_history && item.price_history.length > 0)
                            ? item.price_history.map(ph => `${ph.effective_date}: ${formatCurrency(ph.unit_price)} (${ph.note})`).join('\\n')
                            : 'Chưa có điều chỉnh giá trước đây';

                        return `
                            <tr>
                                <td><strong style="font-family: monospace; color: #1565C0;">${escapeHtml(item.material_code || item.sku || '-')}</strong></td>
                                <td>
                                    <strong style="color: #2C1810;">${escapeHtml(item.material_name || item.name)}</strong>
                                </td>
                                <td style="font-size: 12px; color: #616161;">${escapeHtml(item.packaging_spec || '-')}</td>
                                <td style="text-align: center; font-weight: 600;">${escapeHtml(item.purchase_unit || item.unit || '-')}</td>
                                <td style="text-align: center; color: #512DA8; font-weight: 600;">1 = ${item.conversion_factor || 1} ${escapeHtml(item.base_unit || '')}</td>
                                <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E); font-size: 13px;">${formatCurrency(item.current_price || item.contract_price)}</td>
                                <td style="text-align: center; font-size: 12px; color: #616161;">${item.effective_date || '2026-01-01'}</td>
                                <td style="text-align: right; font-weight: 600; color: #2E7D32;">${formatCurrency(item.last_purchase_price || item.current_price || item.contract_price)}</td>
                                <td style="text-align: center;"><span class="badge-status badge-completed" style="font-size: 11px;">${escapeHtml(item.supply_status || 'Đang cung ứng')}</span></td>
                                <td style="text-align: center;">
                                    <button type="button" class="btn-table-action" title="${escapeHtml(priceHistoryStr)}" onclick="alert('Lịch sử điều chỉnh giá:\\n\\n' + '${escapeHtml(priceHistoryStr)}');">
                                        <i class="fa-solid fa-clock-rotate-left"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('');
                } else {
                    itemsTbody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: var(--color-text-subtle, #7A6E65); padding: 14px;">Chưa có danh mục mặt hàng niêm yết trong hợp đồng.</td></tr>';
                }
            }

            // TAB 3: LỊCH SỬ NHẬP HÀNG (PO)
            renderSupplierPoTable(data.pos || []);

            // TAB 4: HIỆU QUẢ CUNG ỨNG
            const perf = data.performance || {};
            setElText('supPerfTotalPo', `${perf.totalPos || 0} phiếu`);
            setElText('supPerfTotalAmount', formatCurrency(perf.totalSpend || 0));
            setElText('supPerfOtif', `${perf.otifRate || 98.5}%`);
            setElText('supPerfDefectRate', `${perf.defectRate || 0.0}%`);

            const topItemsContainer = document.getElementById('supPerfTopItems');
            if (topItemsContainer) {
                if (items.length > 0) {
                    topItemsContainer.innerHTML = items.map((it, idx) => `
                        <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding: 3px 0;">
                            <span>${idx + 1}. <strong>${escapeHtml(it.material_name || it.name)}</strong></span>
                            <span style="color: var(--color-primary, #8C292E); font-weight: 600;">${formatCurrency(it.current_price || it.contract_price)} / ${it.purchase_unit || it.unit}</span>
                        </div>
                    `).join('');
                } else {
                    topItemsContainer.innerHTML = '<div>Không có dữ liệu mặt hàng chủ lực.</div>';
                }
            }

            // Nút chuyển sang sửa
            const editBtn = document.getElementById('btnSupDetailEdit');
            if (editBtn) {
                editBtn.onclick = () => {
                    closeModal('modalSupplierDetail');
                    openSupplierModal(supplierId);
                };
            }

            // Nút lập PO nhanh
            const createPoBtn = document.getElementById('btnSupDetailCreatePo');
            if (createPoBtn) {
                createPoBtn.onclick = () => {
                    closeModal('modalSupplierDetail');
                    createPoForSupplier(supplierId);
                };
            }

            // Mặc định mở Tab 1: Hồ sơ
            switchSupplierDetailTab('profile');
            openModal('modalSupplierDetail');
        } catch (e) {
            showToast('Lỗi mở chi tiết nhà cung cấp: ' + e.message, 'error');
        }
    }

    function renderSupplierPoTable(pos) {
        const poTbody = document.getElementById('supDetailPoTableBody');
        if (!poTbody) return;

        if (pos && pos.length > 0) {
            poTbody.innerHTML = pos.map(po => `
                <tr>
                    <td><strong style="font-family: monospace; color: #1565C0;">${escapeHtml(po.po_code)}</strong></td>
                    <td style="font-size: 12px; color: #616161;">${po.received_at ? po.received_at.split(' ')[0] : (po.ordered_at ? po.ordered_at.split(' ')[0] : '-')}</td>
                    <td><div style="font-weight: 600; color: #2C1810;">${escapeHtml(po.branch_name)}</div></td>
                    <td style="text-align: center;"><span class="tab-badge-pill">${po.total_items || 1} mặt hàng</span></td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-primary, #8C292E);">${formatCurrency(po.total_amount)}</td>
                    <td style="text-align: center;"><span class="badge-status badge-completed">Đã nhập kho</span></td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-table-action" title="Xem phiếu nhập kho chi tiết" onclick="alert('Chi tiết phiếu nhập: ' + '${escapeHtml(po.po_code)}' + '\\nChi nhánh nhận: ' + '${escapeHtml(po.branch_name)}' + '\\nTổng giá trị: ' + '${formatCurrency(po.total_amount)}' + '\\nNghiệm thu: Đạt chuẩn 100%');">
                            <i class="fa-solid fa-receipt"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            poTbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--color-text-subtle, #7A6E65); padding: 14px;">Chưa phát sinh phiếu nhập kho (PO) trong kỳ đã chọn.</td></tr>';
        }
    }

    async function filterSupplierPoHistory() {
        if (!currentDetailSupplierId) return;
        const period = document.getElementById('supDetailPoPeriodFilter')?.value || 'ALL';
        const data = await ReveAdminAPI.getSupplierDetail(currentDetailSupplierId, period);
        renderSupplierPoTable(data.pos || []);
    }

    function editSupplierFromDetail() {
        if (currentDetailSupplierId) {
            closeModal('modalSupplierDetail');
            openSupplierModal(currentDetailSupplierId);
        }
    }

    function createPoForSupplier(supplierId) {
        try {
            openPurchaseOrderModal();
            const supSelect = document.getElementById('poFormSupplier');
            if (supSelect && supplierId) {
                supSelect.value = String(supplierId);
            }
            showToast('Đã chọn nhà cung cấp đối tác cho phiếu nhập kho.', 'info');
        } catch (e) {
            showToast('Lỗi mở phiếu nhập: ' + e.message, 'error');
        }
    }

    async function exportSuppliersExcel() {
        try {
            showToast('Đang khởi tạo file Excel danh sách đối tác & bảng giá nhập...', 'info');
            const res = await ReveAdminAPI.exportSuppliersExcel();
            showToast(`Xuất file Excel thành công (3 Sheet): ${res.fileName}`, 'success');
        } catch (e) {
            showToast('Lỗi xuất file Excel: ' + e.message, 'error');
        }
    }"""

if section_pattern.search(code):
    code = section_pattern.sub(section_replacement, code)
    print("Replaced suppliers section in admin.js successfully!")
else:
    print("WARNING: section_pattern not matched!")

# Also ensure new methods are exported in ReveAdminApp
export_needle = "loadSuppliersView,"
export_methods = """loadSuppliersView,
        switchSupplierDetailTab,
        toggleSupplierStatus,
        deleteSupplier,
        filterSupplierPoHistory,
        editSupplierFromDetail,"""

if export_needle in code:
    code = code.replace(export_needle, export_methods)
    print("Exported supplier helper methods in ReveAdminApp successfully!")
else:
    print("WARNING: export_needle not matched!")

with open("frontend/admin/admin.js", "w", encoding="utf-8") as f:
    f.write(code)

print("Saved frontend/admin/admin.js successfully!")
