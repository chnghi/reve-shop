// test_fe05n_runtime.js
// Automated verification for FE-05N (Costs & Profit Management)

const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log('--- STARTING FE-05N COMPREHENSIVE TEST SUITE ---');

// Mock browser environment
const localStorageData = {};
const mockLocalStorage = {
    getItem: (key) => localStorageData[key] || null,
    setItem: (key, val) => { localStorageData[key] = String(val); },
    removeItem: (key) => { delete localStorageData[key]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

const costsMasterJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/costs_master.json'), 'utf8'));

const mockFetch = async (url) => {
    if (url.includes('costs_master.json')) {
        return {
            ok: true,
            status: 200,
            json: async () => JSON.parse(JSON.stringify(costsMasterJson))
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
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id)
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
        // Test 1: ensureCostsLoaded
        const loaded = await ReveAdminAPI.ensureCostsLoaded();
        assert(loaded && loaded.pnl_reports, 'Test 1: ensureCostsLoaded returns valid pnl_reports');
        assert(Array.isArray(loaded.product_margins) && loaded.product_margins.length === 24, 'Test 2: ensureCostsLoaded has 24 product margins');
        assert(Array.isArray(loaded.branch_productivity) && loaded.branch_productivity.length === 6, 'Test 3: ensureCostsLoaded has 6 branch productivity items');
        assert(Array.isArray(loaded.operating_expenses) && loaded.operating_expenses.length === 622, 'Test 4: ensureCostsLoaded has 622 operating expenses');

        // Test 5: PnL Consolidated Report (ALL)
        const pnlAll = await ReveAdminAPI.getPnlReport('ALL', 'this_month');
        assert(pnlAll.branch_code === 'ALL', 'Test 5: PnL Consolidated scope is ALL');
        assert(pnlAll.net_revenue === 3410269854, 'Test 6: Consolidated Net Revenue matches V2 (3,410,269,854 đ)');
        assert(pnlAll.gross_profit === 2360892992, 'Test 7: Consolidated Gross Profit is 2,360,892,992 đ');
        assert(pnlAll.total_opex === 1927904732, 'Test 8: Consolidated OPEX is 1,927,904,732 đ');
        assert(pnlAll.profit_after_opex === 432988260, 'Test 9: Consolidated Profit after OPEX is 432,988,260 đ (~12.2%)');
        assert(pnlAll.break_even && pnlAll.break_even.break_even_revenue > 0, 'Test 10: Break-even analysis calculated');

        // Test 11: Branch PnL (HCM-01)
        const pnlHcm1 = await ReveAdminAPI.getPnlReport('HCM-01', 'this_month');
        assert(pnlHcm1.branch_code === 'HCM-01', 'Test 11: HCM-01 branch scope');
        assert(pnlHcm1.net_revenue === 570519337, 'Test 12: HCM-01 Net Revenue is 570,519,337 đ');
        assert(pnlHcm1.opex_by_category && pnlHcm1.opex_by_category['RENT'] === 180000000, 'Test 13: HCM-01 Rent is 180,000,000 đ');

        // Test 14: HQ PnL
        const pnlHq = await ReveAdminAPI.getPnlReport('HQ', 'this_month');
        assert(pnlHq.branch_code === 'HQ', 'Test 14: HQ scope');
        assert(pnlHq.total_opex === 228000000, 'Test 15: HQ OPEX is 228,000,000 đ');

        // Test 16: Branch Benchmark
        const benchmark = await ReveAdminAPI.getBranchBenchmark('this_month');
        assert(benchmark.branches && benchmark.branches.length === 6, 'Test 16: Benchmark contains 6 branches');
        assert(benchmark.market_summaries && benchmark.market_summaries.HCM.stores.length === 3, 'Test 17: HCM Market has 3 stores');
        assert(benchmark.market_summaries.HN.stores.length === 2, 'Test 18: HN Market has 2 stores');
        assert(benchmark.market_summaries.DN.stores.length === 1, 'Test 19: DN Market has 1 store');

        // Test 20: Product Margins & Filters
        const allMargins = await ReveAdminAPI.getProductMargins();
        assert(allMargins.total === 24, 'Test 20: Total 24 product margins');
        assert(allMargins.overallGrossMargin > 65, 'Test 21: Overall gross margin > 65%');

        const coffeeMargins = await ReveAdminAPI.getProductMargins({ category: 'Cà phê' });
        assert(coffeeMargins.data.every(p => p.category === 'Cà phê'), 'Test 22: Category filter works for Cà phê');

        const highGrade = await ReveAdminAPI.getProductMargins({ marginGrade: 'HIGH' });
        assert(highGrade.data.every(p => p.margin_grade === 'HIGH'), 'Test 23: Margin grade filter works for HIGH (> 70%)');

        const searchRes = await ReveAdminAPI.getProductMargins({ search: 'Chữ Ký' });
        assert(searchRes.data.length > 0 && searchRes.data[0].name.includes('Chữ Ký'), 'Test 24: Search by name works');

        // Test 25: Branch Productivity
        const prod = await ReveAdminAPI.getBranchProductivity();
        assert(prod.length === 6, 'Test 25: 6 branches productivity');
        const hcm1Prod = prod.find(p => p.branch_code === 'HCM-01');
        assert(hcm1Prod && hcm1Prod.area_sqm === 280 && (hcm1Prod.seat_capacity === 120 || hcm1Prod.seating_capacity === 120), 'Test 26: HCM-01 Area 280m2, Seats 120');

        // Test 27: Financial Trends
        const trends = await ReveAdminAPI.getFinancialTrends();
        assert(trends.length === 6, 'Test 27: 6 months financial trends');

        // Test 28: Period Variations (MoM)
        const variations = await ReveAdminAPI.getPeriodVariations();
        assert(variations.net_revenue && (variations.net_revenue.diff > 0 || variations.net_revenue.delta > 0), 'Test 28: MoM Net Revenue delta is positive');

        // Test 29: Excel Export (4 Worksheets)
        const exportRes = await ReveAdminAPI.exportCostsExcel('ALL', 'this_month');
        assert(exportRes.success && exportRes.sheetCount === 4, 'Test 29: exportCostsExcel generated 4 worksheets successfully');

        // Test 30: Excel COGS Export
        const exportCogsRes = await ReveAdminAPI.exportCogsExcel();
        assert(exportCogsRes.success && exportCogsRes.rowCount === 24, 'Test 30: exportCogsExcel exported 24 rows');

        // Test 31: Add New Expense
        const addExpRes = await ReveAdminAPI.addOperatingExpense({
            branchCode: 'HCM-01',
            categoryCode: 'UTILITIES',
            amount: 5000000,
            incurredDate: '2026-11-28',
            invoiceNumber: 'HĐ-TEST-001',
            description: 'Chi tiền điện đột xuất kiểm thử'
        });
        assert(addExpRes.success && addExpRes.expense.amount === 5000000, 'Test 31: addOperatingExpense succeeded');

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
