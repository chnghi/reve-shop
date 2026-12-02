// test_fe05l_pricing.js
// Automated verification for FE-05L (Pricing Management)

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log('--- STARTING FE-05L PRICING COMPREHENSIVE TEST SUITE ---');

const localStorageData = {};
const mockLocalStorage = {
    getItem: (key) => localStorageData[key] || null,
    setItem: (key, val) => { localStorageData[key] = String(val); },
    removeItem: (key) => { delete localStorageData[key]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

const pricingMasterJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/pricing_master.json'), 'utf8'));

const mockFetch = async (url) => {
    if (url.includes('pricing_master.json')) {
        return {
            ok: true,
            status: 200,
            json: async () => JSON.parse(JSON.stringify(pricingMasterJson))
        };
    }
    throw new Error('404 Not Found: ' + url);
};

// Mock ExcelJS
class MockCell {
    constructor() {
        this.value = null;
        this.font = {};
        this.alignment = {};
        this.fill = {};
        this.numFmt = '';
    }
}
class MockRow {
    constructor(values = []) {
        this.cells = values.map(v => {
            const c = new MockCell();
            c.value = v;
            return c;
        });
        this.font = {};
        this.fill = {};
        this.alignment = {};
        this.height = 20;
    }
    getCell(idx) {
        while (this.cells.length < idx) {
            this.cells.push(new MockCell());
        }
        return this.cells[idx - 1];
    }
}
class MockWorksheet {
    constructor(name) {
        this.name = name;
        this.rows = [];
        this.columns = [];
    }
    mergeCells() {}
    getRow(idx) {
        while (this.rows.length < idx) {
            this.rows.push(new MockRow());
        }
        return this.rows[idx - 1];
    }
    addRow(values = []) {
        const row = new MockRow(values);
        this.rows.push(row);
        return row;
    }
}
class MockWorkbook {
    constructor() {
        this.worksheets = [];
    }
    addWorksheet(name) {
        const ws = new MockWorksheet(name);
        this.worksheets.push(ws);
        return ws;
    }
    get xlsx() {
        return {
            writeBuffer: async () => Buffer.from('mock excel binary')
        };
    }
}

const windowMock = {
    localStorage: mockLocalStorage,
    fetch: mockFetch,
    ExcelJS: { Workbook: MockWorkbook },
    Blob: class { constructor(parts, opts) { this.parts = parts; this.opts = opts; } },
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    document: {
        createElement: () => ({ href: '', download: '', click: () => {} }),
        body: { appendChild: () => {}, removeChild: () => {} }
    },
    console: console,
    Date: Date,
    Math: Math,
    parseInt: parseInt,
    Number: Number,
    String: String,
    JSON: JSON,
    setTimeout: (fn, ms) => fn(),
    clearTimeout: () => {}
};
windowMock.window = windowMock;
windowMock.global = windowMock;

const sandbox = vm.createContext(windowMock);
const apiCode = fs.readFileSync(path.join(__dirname, '../frontend/admin/admin-api.js'), 'utf8');
vm.runInContext(apiCode, sandbox);

const ReveAdminAPI = sandbox.ReveAdminAPI || sandbox.window.ReveAdminAPI;

async function runTests() {
    let passed = 0;
    let failed = 0;

    function assert(condition, name) {
        if (condition) {
            console.log(`[PASS] ${name}`);
            passed++;
        } else {
            console.error(`[FAIL] ${name}`);
            failed++;
        }
    }

    try {
        // Test 1: ensurePricingLoaded
        const loaded = await ReveAdminAPI.ensurePricingLoaded();
        assert(loaded && Array.isArray(loaded.items), 'Test 1: ensurePricingLoaded returns items array');
        assert(loaded.items.length === 107, 'Test 2: Exactly 107 items in pricing master (84 SKUs, 16 Toppings, 7 Combos)');
        assert(loaded.price_books.length === 3, 'Test 3: Exactly 3 price books from Database V2 (PB-BASE-2024, PB-MKT-HN, PB-MKT-DN)');
        assert(loaded.price_history.length >= 12, 'Test 4: At least 12 realistic history records loaded');

        // Test 5: getPricingItems default (ALL)
        const allItems = await ReveAdminAPI.getPricingItems({ page: 1, pageSize: 15 });
        assert(allItems.total === 107, 'Test 5: Total items is 107');
        assert(allItems.data.length === 15, 'Test 6: Page size 15 pagination works');
        assert(allItems.kpis.activeSkus === 107, 'Test 7: KPI Active SKUs is 107');
        assert(allItems.kpis.missingCount === 0, 'Test 8: KPI Missing Price is 0');
        assert(allItems.kpis.belowCostCount === 0, 'Test 9: KPI Below Cost is 0 (all prices > COGS)');

        // Test 10: Scope filtering - Hanoi Market (HN)
        const hnItems = await ReveAdminAPI.getPricingItems({ scope: 'HN', page: 1, pageSize: 100 });
        const phinSuaHn = hnItems.data.find(m => m.sku_code === 'REV-PRD-001-M');
        assert(phinSuaHn && phinSuaHn.display_price === 34000, 'Test 10: Hanoi Phin Sữa Đá Size M price is 34,000 đ');
        assert(phinSuaHn.display_scope.includes('Hà Nội'), 'Test 11: Scope label displays Hà Nội');

        // Test 12: Scope filtering - Da Nang Market (DN)
        const dnItems = await ReveAdminAPI.getPricingItems({ scope: 'DN', page: 1, pageSize: 100 });
        const phinSuaDn = dnItems.data.find(m => m.sku_code === 'REV-PRD-001-M');
        assert(phinSuaDn && phinSuaDn.display_price === 29000, 'Test 12: Da Nang Phin Sữa Đá Size M price is 29,000 đ');

        // Test 13: Scope filtering - TP.HCM Base
        const hcmItems = await ReveAdminAPI.getPricingItems({ scope: 'HCM', page: 1, pageSize: 100 });
        const phinSuaHcm = hcmItems.data.find(m => m.sku_code === 'REV-PRD-001-M');
        assert(phinSuaHcm && phinSuaHcm.display_price === 32000, 'Test 13: HCM Phin Sữa Đá Size M price is 32,000 đ');

        // Test 14: Category filter
        const coffeeItems = await ReveAdminAPI.getPricingItems({ category: 'Cà phê', page: 1, pageSize: 100 });
        assert(coffeeItems.data.every(m => m.category.includes('Cà phê')), 'Test 14: Category filter works for Cà phê');

        // Test 15: Item Type filter (TOPPING)
        const toppingItems = await ReveAdminAPI.getPricingItems({ itemType: 'TOPPING', page: 1, pageSize: 100 });
        assert(toppingItems.total === 16, 'Test 15: Exactly 16 Toppings in TOPPING item type');

        // Test 16: Item Type filter (COMBO)
        const comboItems = await ReveAdminAPI.getPricingItems({ itemType: 'COMBO', page: 1, pageSize: 100 });
        assert(comboItems.total === 7, 'Test 16: Exactly 7 Combos in COMBO item type');

        // Test 17: Search by keyword
        const searchRes = await ReveAdminAPI.getPricingItems({ search: 'Phin Sữa' });
        assert(searchRes.data.length > 0 && searchRes.data.some(m => m.item_name.includes('Phin Sữa')), 'Test 17: Search by name works');

        // Test 18: Gross Margin Calculation
        // Net revenue = Price / 1.08; Margin = (Net - COGS) / Net * 100
        const itemTest = phinSuaHcm;
        const netRevExpected = 32000 / 1.08;
        const marginExpected = Number((((netRevExpected - itemTest.cogs) / netRevExpected) * 100).toFixed(1));
        assert(itemTest.margin_pct === marginExpected, `Test 18: Margin % calculation matches KaTeX formula (${itemTest.margin_pct}% vs ${marginExpected}%)`);

        // Test 19: Price Comparison Matrix (Tab 2)
        const comparison = await ReveAdminAPI.getPricingComparison();
        assert(comparison.total === 107, 'Test 19: Comparison matrix contains 107 items');
        const comparePhinSua = comparison.data.find(m => m.sku_code === 'REV-PRD-001-M');
        assert(comparePhinSua && comparePhinSua.hcm_pos === 32000 && comparePhinSua.hn_pos === 34000 && comparePhinSua.dn_pos === 29000, 'Test 20: Comparison matrix has HCM 32k, HN 34k, DN 29k');
        assert(comparePhinSua.min_price === 29000 && comparePhinSua.max_price === 34000 && comparePhinSua.diff === 5000, 'Test 21: Min 29k, Max 34k, Diff 5k');

        // Test 22: Price Adjustment History (Tab 3)
        const history = await ReveAdminAPI.getPricingHistory();
        assert(history.total >= 12, 'Test 22: Price history has at least 12 records');
        assert(history.data[0].id && history.data[0].reason, 'Test 23: History records have id and reason');

        // Test 24: Save Price Adjustment (Modal logic)
        const adjustRes = await ReveAdminAPI.savePriceAdjustment({
            skuCode: 'REV-PRD-001-M',
            market: 'HCM',
            channel: 'POS',
            newPrice: 33000,
            effectiveFrom: '2026-12-01 00:00:00',
            reason: 'Kiểm thử điều chỉnh giá bán Size M',
            createdBy: 'Vũ Minh Khôi (Quản trị viên)'
        });
        assert(adjustRes.success && adjustRes.item.hcm_pos === 33000, 'Test 24: savePriceAdjustment updated HCM POS price to 33,000 đ');
        assert(adjustRes.history.old_price === 32000 && adjustRes.history.new_price === 33000 && adjustRes.history.price_diff === 1000, 'Test 25: History record logged diff of +1,000 đ');

        // Verify history grew by 1
        const updatedHistory = await ReveAdminAPI.getPricingHistory();
        assert(updatedHistory.total === history.total + 1, 'Test 26: History count incremented by 1');

        // Test 27: Save Price Adjustment validation (Zero or negative price)
        let errorCaught = false;
        try {
            await ReveAdminAPI.savePriceAdjustment({
                skuCode: 'REV-PRD-001-M',
                newPrice: -5000,
                reason: 'Giá âm lỗi'
            });
        } catch (e) {
            errorCaught = true;
        }
        assert(errorCaught, 'Test 27: Negative price is blocked with validation error');

        // Test 28: syncPricingToPos
        const syncRes = await ReveAdminAPI.syncPricingToPos();
        assert(syncRes.success && syncRes.branches_count === 6 && syncRes.pos_terminals_count === 14, 'Test 28: syncPricingToPos syncs to 6 branches and 14 terminals');

        // Test 29: Excel Export (3 Worksheets)
        const excelRes = await ReveAdminAPI.exportPricingExcel();
        assert(excelRes.success && excelRes.sheetCount === 3, 'Test 29: exportPricingExcel creates 3 worksheets (Current, Comparison, History)');

    } catch (err) {
        console.error('Test execution exception:', err);
        failed++;
    }

    console.log(`\n========================================`);
    console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
    console.log(`========================================`);

    if (failed > 0) {
        process.exit(1);
    }
}

runTests();
