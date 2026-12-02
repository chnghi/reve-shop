const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('====================================================');
console.log('🧪 TEST SUITE: FE-05M — QUẢN LÝ NHÀ CUNG CẤP');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;

function it(desc, fn) {
    try {
        fn();
        console.log(`  ✅ PASS: ${desc}`);
        passCount++;
    } catch (err) {
        console.error(`  ❌ FAIL: ${desc}`);
        console.error(`     Error: ${err.message}`);
        failCount++;
    }
}

// 1. Master Data
it('1. suppliers_master.json is enriched with BOM materials & price history', () => {
    const p = path.join(__dirname, '../frontend/admin/data/suppliers_master.json');
    assert.ok(fs.existsSync(p), 'suppliers_master.json must exist');
    const suppliers = JSON.parse(fs.readFileSync(p, 'utf-8'));
    assert.strictEqual(suppliers.length, 6, 'Must have exactly 6 suppliers');

    suppliers.forEach(s => {
        assert.ok(s.code, 'Supplier must have code');
        assert.ok(s.name, 'Supplier must have name');
        assert.ok(s.contact_name, 'Supplier must have contact_name');
        assert.ok(s.phone, 'Supplier must have phone');
        assert.ok(s.email, 'Supplier must have email');
        assert.ok(s.address, 'Supplier must have address');
        assert.ok(s.category, 'Supplier must have category');
        assert.ok(Array.isArray(s.items_supplied), 'items_supplied must be an array');
        assert.ok(s.items_supplied.length > 0, `${s.name} must supply at least 1 item`);

        s.items_supplied.forEach(item => {
            assert.ok(item.material_code, 'Item must have material_code');
            assert.ok(item.packaging_spec, 'Item must have packaging_spec');
            assert.ok(item.purchase_unit, 'Item must have purchase_unit');
            assert.ok(item.conversion_factor >= 1, 'Item conversion_factor >= 1');
            assert.ok(item.current_price > 0, 'Item current_price > 0');
            assert.ok(item.effective_date, 'Item must have effective_date');
            assert.ok(Array.isArray(item.price_history), 'price_history must be an array');
        });
    });
});

// 2. HTML Markup
it('2. index.html contains updated KPIs, 7-column table and 4-tab detail modal', () => {
    const p = path.join(__dirname, '../frontend/admin/index.html');
    const html = fs.readFileSync(p, 'utf-8');

    assert.ok(html.includes('id="view-suppliers"'), '#view-suppliers exists');
    assert.ok(html.includes('id="kpiSupTotalCount"'), '#kpiSupTotalCount exists');
    assert.ok(html.includes('id="kpiSupActiveCount"'), '#kpiSupActiveCount exists');
    assert.ok(html.includes('id="kpiSupActivePeriodCount"'), '#kpiSupActivePeriodCount exists');
    assert.ok(html.includes('id="kpiSupTotalSpend"'), '#kpiSupTotalSpend exists');

    // 4 Tabs in Modal
    assert.ok(html.includes('id="modalSupplierDetail"'), '#modalSupplierDetail exists');
    assert.ok(html.includes('id="supTabBtn-profile"'), '#supTabBtn-profile exists');
    assert.ok(html.includes('id="supTabBtn-items"'), '#supTabBtn-items exists');
    assert.ok(html.includes('id="supTabBtn-orders"'), '#supTabBtn-orders exists');
    assert.ok(html.includes('id="supTabBtn-performance"'), '#supTabBtn-performance exists');
    assert.ok(html.includes('id="supDetailPane-profile"'), '#supDetailPane-profile exists');
    assert.ok(html.includes('id="supDetailPane-items"'), '#supDetailPane-items exists');
    assert.ok(html.includes('id="supDetailPane-orders"'), '#supDetailPane-orders exists');
    assert.ok(html.includes('id="supDetailPane-performance"'), '#supDetailPane-performance exists');

    // Form Modal
    assert.ok(html.includes('id="modalSupplierForm"'), '#modalSupplierForm exists');
});

// 3. API Runtime
it('3. admin-api.js provides complete supplier management & safety logic', async () => {
    // Setup Mock Environment
    const localStorageStore = {};
    global.localStorage = {
        getItem: (k) => localStorageStore[k] || null,
        setItem: (k, v) => { localStorageStore[k] = String(v); },
        removeItem: (k) => { delete localStorageStore[k]; },
        clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); }
    };

    const suppliersMaster = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/suppliers_master.json'), 'utf-8'));
    const inventoryMaster = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/inventory_master.json'), 'utf-8'));

    localStorage.setItem('reve_suppliers', JSON.stringify(suppliersMaster));
    localStorage.setItem('reve_purchase_orders', JSON.stringify(inventoryMaster.purchase_orders || []));
    localStorage.setItem('reve_inventory', JSON.stringify(inventoryMaster.inventory_items || []));

    global.window = global;
    global.fetch = async () => ({ ok: true, json: async () => suppliersMaster });

    // Mock ExcelJS
    global.ExcelJS = {
        Workbook: class {
            constructor() { this.sheets = []; }
            addWorksheet(name) {
                const sheet = {
                    name,
                    rows: [],
                    mergeCells: () => {},
                    getRow: () => ({ getCell: () => ({ value: '', font: {}, alignment: {} }) }),
                    addRow: (cells) => {
                        const row = {
                            cells,
                            alignment: {},
                            fill: {},
                            font: {},
                            getCell: (idx) => ({ value: cells[idx - 1], alignment: {}, font: {} })
                        };
                        sheet.rows.push(row);
                        return row;
                    }
                };
                this.sheets.push(sheet);
                return sheet;
            }
            get xlsx() {
                return { writeBuffer: async () => Buffer.from('mock') };
            }
        }
    };
    global.Blob = class { constructor(d) { this.d = d; } };
    global.URL = { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} };
    global.document = {
        createElement: () => ({ style: {}, appendChild: () => {}, removeChild: () => {}, click: () => {} }),
        body: { appendChild: () => {}, removeChild: () => {} }
    };

    const apiCode = fs.readFileSync(path.join(__dirname, '../frontend/admin/admin-api.js'), 'utf-8');
    eval(apiCode);

    // Test getSuppliers
    const listRes = await window.ReveAdminAPI.getSuppliers();
    assert.strictEqual(listRes.totalSuppliers, 6);
    assert.strictEqual(listRes.activeSuppliers, 6);
    assert.strictEqual(listRes.activePeriodSuppliers, 6);
    assert.ok(listRes.totalSpend > 1000000000);
    assert.ok(listRes.data[0].last_po_date, 'last_po_date must be calculated');

    // Test getSupplierDetail
    const detail = await window.ReveAdminAPI.getSupplierDetail(1);
    assert.strictEqual(detail.supplier.id, 1);
    assert.ok(detail.items.length >= 3, 'Must have items');
    assert.ok(detail.pos.length > 0, 'Must have linked POs');
    assert.strictEqual(detail.performance.defectRate, 0.0);
    assert.ok(detail.performance.otifRate >= 95.0);

    // Test toggleSupplierStatus
    const toggled = await window.ReveAdminAPI.toggleSupplierStatus(1);
    assert.strictEqual(toggled.is_active, false);
    const toggledBack = await window.ReveAdminAPI.toggleSupplierStatus(1);
    assert.strictEqual(toggledBack.is_active, true);

    // Test deleteSupplier safety check
    let caughtError = false;
    try {
        await window.ReveAdminAPI.deleteSupplier(1);
    } catch (e) {
        caughtError = true;
        assert.ok(e.message.includes('Chặn xóa an toàn'), 'Must throw safety check error');
    }
    assert.ok(caughtError, 'Must not allow deleting supplier with POs');

    // Test exportSuppliersExcel
    const expRes = await window.ReveAdminAPI.exportSuppliersExcel();
    assert.ok(expRes.success);
    assert.strictEqual(expRes.sheetCount, 3);
});

// 4. Controller Routing & Exports
it('4. admin.js exports all FE-05M controller functions', () => {
    const p = path.join(__dirname, '../frontend/admin/admin.js');
    const code = fs.readFileSync(p, 'utf-8');

    assert.ok(code.includes('loadSuppliersView,'), 'loadSuppliersView exported');
    assert.ok(code.includes('switchSupplierDetailTab,'), 'switchSupplierDetailTab exported');
    assert.ok(code.includes('toggleSupplierStatus,'), 'toggleSupplierStatus exported');
    assert.ok(code.includes('deleteSupplier,'), 'deleteSupplier exported');
    assert.ok(code.includes('filterSupplierPoHistory,'), 'filterSupplierPoHistory exported');
    assert.ok(code.includes('editSupplierFromDetail,'), 'editSupplierFromDetail exported');
    assert.ok(code.includes('exportSuppliersExcel,'), 'exportSuppliersExcel exported');
});

console.log(`\n====================================================`);
console.log(`📊 TEST SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log('====================================================');

if (failCount > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
