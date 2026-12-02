import re

with open("frontend/admin/admin-api.js", "r", encoding="utf-8") as f:
    code = f.read()

# Replace getSuppliers, getSupplierDetail, saveSupplier, exportSuppliersExcel
suppliers_api_pattern = re.compile(
    r'ensureSuppliersLoaded: async function \(\) \{.*?return \{ success: true, fileName, rowCount: data\.length \};\s*\},',
    re.DOTALL
)

suppliers_api_replacement = """ensureSuppliersLoaded: async function () {
            const existing = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
            if (!existing || existing === '[]') {
                try {
                    const res = await fetch('/admin/data/suppliers_master.json?v=' + Date.now());
                    if (res.ok) {
                        const data = await res.json();
                        localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(data));
                        return data;
                    }
                } catch (e) {
                    console.warn('[FE-05M] Could not fetch /admin/data/suppliers_master.json:', e);
                }
            }
            return JSON.parse(existing || '[]');
        },

        getSuppliers: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            let suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            // Tính toán số đơn PO, tổng chi tiêu và lần nhập gần nhất
            suppliers.forEach(s => {
                const sOrders = orders.filter(o => Number(o.supplier_id) === Number(s.id) || (o.supplier_name && o.supplier_name.includes(s.short_name || s.name)));
                s.total_pos = sOrders.length;
                s.total_spend = sOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
                if (sOrders.length > 0) {
                    const sorted = [...sOrders].sort((a, b) => new Date(b.received_at || b.ordered_at) - new Date(a.received_at || a.ordered_at));
                    s.last_po_date = (sorted[0].received_at || sorted[0].ordered_at).split(' ')[0];
                    s.last_po_code = sorted[0].po_code;
                } else {
                    s.last_po_date = null;
                    s.last_po_code = null;
                }
            });

            // KPIs (Chuẩn FE-05M)
            const totalSuppliers = suppliers.length;
            const activeSuppliers = suppliers.filter(s => s.is_active !== false).length;
            const activePeriodSuppliers = suppliers.filter(s => s.total_pos > 0).length;
            const totalSpend = suppliers.reduce((sum, s) => sum + Number(s.total_spend || 0), 0);
            const avgOtif = suppliers.length > 0 ? (suppliers.reduce((sum, s) => sum + Number(s.otif_rate || 98), 0) / suppliers.length).toFixed(1) : 98.2;

            // 1. Lọc theo danh mục vật tư
            if (filters.category && filters.category !== 'all') {
                suppliers = suppliers.filter(s => (s.category || '').toLowerCase().includes(filters.category.toLowerCase()));
            }

            // 2. Lọc theo trạng thái
            if (filters.status && filters.status !== 'all') {
                const isActive = filters.status === 'active';
                suppliers = suppliers.filter(s => Boolean(s.is_active) === isActive);
            }

            // 3. Tìm kiếm theo từ khóa (Tên, Mã, MST, SĐT)
            if (filters.search) {
                const q = filters.search.toLowerCase().trim();
                suppliers = suppliers.filter(s =>
                    (s.code || '').toLowerCase().includes(q) ||
                    (s.name || '').toLowerCase().includes(q) ||
                    (s.short_name || '').toLowerCase().includes(q) ||
                    (s.tax_id || '').toLowerCase().includes(q) ||
                    (s.contact_name || '').toLowerCase().includes(q) ||
                    (s.phone || '').includes(q) ||
                    (s.email || '').toLowerCase().includes(q)
                );
            }

            const total = suppliers.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = suppliers.slice(start, start + pageSize);

            return {
                data: paginated,
                total,
                page,
                pageSize,
                totalPages,
                totalSuppliers,
                activeSuppliers,
                activePeriodSuppliers,
                totalSpend,
                avgOtif
            };
        },

        getSupplierDetail: async function (id, poFilterPeriod = 'ALL') {
            await simulateNetworkDelay(80);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            const supplier = suppliers.find(s => Number(s.id) === Number(id) || s.code === String(id));
            if (!supplier) throw new Error('Không tìm thấy nhà cung cấp.');

            let pos = orders.filter(o => Number(o.supplier_id) === Number(supplier.id) || (o.supplier_name && o.supplier_name.includes(supplier.short_name || supplier.name)));

            // Lọc PO theo kỳ nếu có
            if (poFilterPeriod === '30d') {
                pos = pos.filter(o => {
                    const d = new Date(o.received_at || o.ordered_at);
                    return d >= new Date('2026-11-01');
                });
            } else if (poFilterPeriod === 'quarter') {
                pos = pos.filter(o => {
                    const d = new Date(o.received_at || o.ordered_at);
                    return d >= new Date('2026-10-01');
                });
            } else if (poFilterPeriod === 'year') {
                pos = pos.filter(o => {
                    const d = new Date(o.received_at || o.ordered_at);
                    return d >= new Date('2026-01-01');
                });
            }

            const totalSpend = pos.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
            const items = supplier.items_supplied || [];

            // Xác định mặt hàng cung ứng chủ lực
            const topItem = items.length > 0 ? items[0].material_name : 'Nguyên vật liệu chính';

            return {
                supplier,
                items,
                pos,
                performance: {
                    totalPos: pos.length,
                    totalSpend,
                    topItem,
                    otifRate: supplier.otif_rate || 98.5,
                    defectRate: supplier.defect_rate || 0.0,
                    priceStability: 'Ổn định theo hợp đồng niên vụ',
                    rating: supplier.rating || 5.0
                }
            };
        },

        toggleSupplierStatus: async function (id) {
            await simulateNetworkDelay(100);
            await this.ensureSuppliersLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const idx = suppliers.findIndex(s => Number(s.id) === Number(id) || s.code === String(id));
            if (idx === -1) throw new Error('Không tìm thấy nhà cung cấp.');

            suppliers[idx].is_active = !suppliers[idx].is_active;
            suppliers[idx].updated_at = new Date().toISOString();

            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
            return suppliers[idx];
        },

        deleteSupplier: async function (id) {
            await simulateNetworkDelay(120);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            const supplier = suppliers.find(s => Number(s.id) === Number(id) || s.code === String(id));
            if (!supplier) throw new Error('Không tìm thấy nhà cung cấp.');

            // Chặn xóa an toàn nếu đã có dữ liệu PO nhập kho
            const hasOrders = orders.some(o => Number(o.supplier_id) === Number(supplier.id) || (o.supplier_name && o.supplier_name.includes(supplier.short_name || supplier.name)));
            if (hasOrders) {
                throw new Error(`Chặn xóa an toàn: Nhà cung cấp "${supplier.name}" đã phát sinh phiếu nhập kho và lịch sử giao dịch. Vui lòng sử dụng tính năng Ngừng hợp tác thay thế.`);
            }

            const filtered = suppliers.filter(s => Number(s.id) !== Number(supplier.id));
            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(filtered));
            return { success: true, deletedCode: supplier.code };
        },

        saveSupplier: async function (payload) {
            await simulateNetworkDelay(120);
            await this.ensureSuppliersLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            let savedSupplier = null;

            if (payload.id) {
                // Cập nhật nhà cung cấp hiện có
                const idx = suppliers.findIndex(s => Number(s.id) === Number(payload.id));
                if (idx === -1) throw new Error('Không tìm thấy nhà cung cấp để cập nhật.');

                suppliers[idx] = {
                    ...suppliers[idx],
                    code: payload.code || suppliers[idx].code,
                    name: payload.name || suppliers[idx].name,
                    tax_id: payload.taxId || suppliers[idx].tax_id,
                    category: payload.category || suppliers[idx].category,
                    contact_name: payload.contactName || suppliers[idx].contact_name,
                    phone: payload.phone || suppliers[idx].phone,
                    email: payload.email || suppliers[idx].email,
                    address: payload.address || suppliers[idx].address,
                    payment_terms: payload.paymentTerms || suppliers[idx].payment_terms,
                    credit_limit: Number(payload.creditLimit || suppliers[idx].credit_limit || 300000000),
                    certs: payload.certs || suppliers[idx].certs,
                    is_active: payload.isActive !== undefined ? Boolean(payload.isActive) : suppliers[idx].is_active,
                    note: payload.note || suppliers[idx].note,
                    updated_at: new Date().toISOString()
                };
                savedSupplier = suppliers[idx];
            } else {
                // Kiểm tra trùng mã
                if (payload.code && suppliers.some(s => s.code.toLowerCase() === payload.code.toLowerCase().trim())) {
                    throw new Error(`Mã nhà cung cấp "${payload.code}" đã tồn tại trên hệ thống.`);
                }

                // Thêm mới nhà cung cấp
                const newId = suppliers.length > 0 ? (Math.max(...suppliers.map(s => Number(s.id) || 0)) + 1) : 1;
                savedSupplier = {
                    id: newId,
                    code: payload.code || ('SUP-' + String(newId).padStart(2, '0')),
                    name: payload.name,
                    short_name: payload.name.split(' ').slice(-2).join(' '),
                    tax_id: payload.taxId || '',
                    category: payload.category || 'Nguyên vật liệu pha chế',
                    contact_name: payload.contactName,
                    phone: payload.phone,
                    email: payload.email,
                    address: payload.address,
                    payment_terms: payload.paymentTerms || 'Công nợ 30 ngày',
                    credit_limit: Number(payload.creditLimit || 300000000),
                    rating: 5.0,
                    otif_rate: 99.0,
                    defect_rate: 0.0,
                    certs: payload.certs || 'VSATTP',
                    contract_date: new Date().toISOString().split('T')[0],
                    is_active: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
                    items_supplied: [],
                    note: payload.note || '',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                suppliers.push(savedSupplier);
            }

            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
            return savedSupplier;
        },

        exportSuppliersExcel: async function () {
            await simulateNetworkDelay(150);
            const { data: suppliers } = await this.getSuppliers({ page: 1, pageSize: 200 });
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            // SHEET 1: DANH SÁCH NHÀ CUNG CẤP
            const sheet1 = workbook.addWorksheet('Danh Sách Nhà Cung Cấp');
            sheet1.mergeCells('A1:H1');
            const t1 = sheet1.getRow(1);
            t1.getCell(1).value = 'DANH SÁCH NHÀ CUNG CẤP ĐỐI TÁC — RÊVE CAFÉ & TEA';
            t1.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t1.height = 28;

            sheet1.addRow([]);

            const h1 = sheet1.addRow([
                'STT',
                'Mã NCC',
                'Tên Nhà Cung Cấp',
                'Nhóm Hàng Cung Ứng',
                'Người Liên Hệ',
                'Số Điện Thoại',
                'Điều Khoản Thanh Toán',
                'Trạng Thái'
            ]);
            h1.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            h1.alignment = { horizontal: 'center', vertical: 'middle' };
            h1.height = 24;

            suppliers.forEach((s, idx) => {
                const r = sheet1.addRow([
                    idx + 1,
                    s.code,
                    s.name,
                    s.category,
                    s.contact_name,
                    s.phone,
                    s.payment_terms || 'Công nợ 30 ngày',
                    s.is_active !== false ? 'Đang hợp tác' : 'Tạm ngưng'
                ]);
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(2).alignment = { horizontal: 'center' };
                r.getCell(6).alignment = { horizontal: 'center' };
                r.getCell(8).alignment = { horizontal: 'center' };
                if (idx % 2 === 1) {
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFBF7' } };
                }
            });

            sheet1.columns = [
                { width: 6 },
                { width: 16 },
                { width: 36 },
                { width: 22 },
                { width: 20 },
                { width: 16 },
                { width: 22 },
                { width: 16 }
            ];

            // SHEET 2: BẢNG GIÁ NHẬP NGUYÊN VẬT LIỆU
            const sheet2 = workbook.addWorksheet('Bảng Giá Nhập Hàng');
            const h2 = sheet2.addRow([
                'STT',
                'Mã NCC',
                'Nhà Cung Cấp',
                'Mã NVL (FE-05F)',
                'Tên Nguyên Vật Liệu',
                'Quy Cách Cung Ứng',
                'ĐVT Nhập',
                'Hệ Số Quy Đổi',
                'Đơn Giá Hiện Hành (VNĐ)',
                'Ngày Hiệu Lực'
            ]);
            h2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };

            let rowCount2 = 0;
            suppliers.forEach(s => {
                (s.items_supplied || []).forEach(item => {
                    rowCount2++;
                    const r = sheet2.addRow([
                        rowCount2,
                        s.code,
                        s.short_name || s.name,
                        item.material_code,
                        item.material_name,
                        item.packaging_spec,
                        item.purchase_unit,
                        item.conversion_factor,
                        Number(item.current_price || 0),
                        item.effective_date
                    ]);
                    r.getCell(1).alignment = { horizontal: 'center' };
                    r.getCell(2).alignment = { horizontal: 'center' };
                    r.getCell(4).alignment = { horizontal: 'center' };
                    r.getCell(7).alignment = { horizontal: 'center' };
                    r.getCell(8).alignment = { horizontal: 'center' };
                    r.getCell(9).numFmt = '#,##0 "đ"';
                    r.getCell(10).alignment = { horizontal: 'center' };
                });
            });

            sheet2.columns = [
                { width: 6 },
                { width: 16 },
                { width: 28 },
                { width: 16 },
                { width: 32 },
                { width: 28 },
                { width: 12 },
                { width: 14 },
                { width: 22 },
                { width: 14 }
            ];

            // SHEET 3: LỊCH SỬ PHIẾU NHẬP KHO (PO)
            const sheet3 = workbook.addWorksheet('Lịch Sử Phiếu Nhập PO');
            const h3 = sheet3.addRow([
                'STT',
                'Mã Phiếu PO',
                'Ngày Nhập Kho',
                'Mã NCC',
                'Tên Nhà Cung Cấp',
                'Chi Nhánh Nhận',
                'Số Mặt Hàng',
                'Tổng Giá Trị (VNĐ)',
                'Trạng Thái'
            ]);
            h3.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };

            orders.forEach((o, idx) => {
                const r = sheet3.addRow([
                    idx + 1,
                    o.po_code,
                    (o.received_at || o.ordered_at || '').split(' ')[0],
                    o.supplier_id ? `SUP-0${o.supplier_id}` : 'SUP-01',
                    o.supplier_name,
                    o.branch_name,
                    o.total_items || 23,
                    Number(o.total_amount || 0),
                    o.status === 'RECEIVED' ? 'ĐÃ NHẬP KHO' : o.status
                ]);
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(2).alignment = { horizontal: 'center' };
                r.getCell(3).alignment = { horizontal: 'center' };
                r.getCell(4).alignment = { horizontal: 'center' };
                r.getCell(7).alignment = { horizontal: 'center' };
                r.getCell(8).numFmt = '#,##0 "đ"';
                r.getCell(9).alignment = { horizontal: 'center' };
            });

            sheet3.columns = [
                { width: 6 },
                { width: 22 },
                { width: 14 },
                { width: 12 },
                { width: 36 },
                { width: 22 },
                { width: 14 },
                { width: 20 },
                { width: 16 }
            ];

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const todayStr = new Date().toISOString().split('T')[0];
            const fileName = `reve_nha_cung_cap_va_bang_gia_nhap_${todayStr}.xlsx`;

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            return { success: true, fileName, sheetCount: 3 };
        },"""

if suppliers_api_pattern.search(code):
    code = suppliers_api_pattern.sub(suppliers_api_replacement, code)
    print("Replaced suppliers API methods in admin-api.js successfully!")
else:
    print("WARNING: suppliers_api_pattern not matched!")

with open("frontend/admin/admin-api.js", "w", encoding="utf-8") as f:
    f.write(code)

print("Saved frontend/admin/admin-api.js successfully!")
