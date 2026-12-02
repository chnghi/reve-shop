const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('====================================================');
console.log('🧪 TEST SUITE: FE-05N — CHI PHÍ & LỢI NHUẬN (P&L)');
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

// 1. Test master data
it('1. costs_master.json exists and is valid', () => {
    const p = path.join(__dirname, '../frontend/admin/data/costs_master.json');
    assert.ok(fs.existsSync(p), 'File costs_master.json must exist in frontend/admin/data/');
    const raw = fs.readFileSync(p, 'utf-8');
    const data = JSON.parse(raw);

    assert.ok(Array.isArray(data.categories), 'categories must be an array');
    assert.strictEqual(data.categories.length, 8, 'must have 8 expense categories');

    assert.ok(Array.isArray(data.branches), 'branches must be an array');
    assert.strictEqual(data.branches.length, 6, 'must have 6 branches');

    assert.ok(Array.isArray(data.operating_expenses), 'operating_expenses must be an array');
    assert.ok(data.operating_expenses.length >= 600, `must have at least 600 expenses, found ${data.operating_expenses.length}`);

    assert.ok(data.pnl_reports, 'pnl_reports must exist');
    const periods = Object.keys(data.pnl_reports);
    ['this_month', 'last_month', 'this_quarter', 'this_year', 'all_time'].forEach(k => {
        assert.ok(periods.includes(k), `Period ${k} must exist in pnl_reports`);
    });

    // Check financial reconciliation for HCM-01 this_month
    const hcm01Nov = data.pnl_reports['this_month'].branches['HCM-01'];
    assert.ok(hcm01Nov, 'HCM-01 must exist in this_month');
    assert.strictEqual(hcm01Nov.net_revenue, 570519337, 'HCM-01 net revenue must be 570,519,337 VND');
    assert.strictEqual(hcm01Nov.opex_by_category['RENT'], 180000000, 'HCM-01 rent must be 180M VND');
    assert.strictEqual(hcm01Nov.total_opex, 369352577, 'HCM-01 total opex must be 369,352,577 VND');
    assert.strictEqual(hcm01Nov.cogs, 178288517, 'HCM-01 COGS must be 178,288,517 VND');
});

// 2. Test HTML UI Structure
it('2. index.html contains #view-costs and all required elements', () => {
    const p = path.join(__dirname, '../frontend/admin/index.html');
    const html = fs.readFileSync(p, 'utf-8');

    assert.ok(html.includes('id="view-costs"'), '#view-costs section must exist');
    assert.ok(!html.includes('id="view-costs">\n                    <div class="under-construction-card">'), 'Under construction card must be replaced');
    assert.ok(html.includes('id="costsBranchFilter"'), '#costsBranchFilter must exist');
    assert.ok(html.includes('id="costsPeriodFilter"'), '#costsPeriodFilter must exist');

    // KPIs
    assert.ok(html.includes('id="costsKpiNetRevenue"'), '#costsKpiNetRevenue must exist');
    assert.ok(html.includes('id="costsKpiCogs"'), '#costsKpiCogs must exist');
    assert.ok(html.includes('id="costsKpiOpex"'), '#costsKpiOpex must exist');
    assert.ok(html.includes('id="costsKpiOperatingProfit"'), '#costsKpiOperatingProfit must exist');

    // Tabs
    assert.ok(html.includes('id="costsTabBtn-pnl"'), '#costsTabBtn-pnl must exist');
    assert.ok(html.includes('id="costsTabBtn-benchmark"'), '#costsTabBtn-benchmark must exist');
    assert.ok(html.includes('id="costsTabBtn-expenses"'), '#costsTabBtn-expenses must exist');
    assert.ok(html.includes('id="costsTabContent-pnl"'), '#costsTabContent-pnl must exist');
    assert.ok(html.includes('id="costsTabContent-benchmark"'), '#costsTabContent-benchmark must exist');
    assert.ok(html.includes('id="costsTabContent-expenses"'), '#costsTabContent-expenses must exist');

    // Tables
    assert.ok(html.includes('id="costsPnlTable"'), '#costsPnlTable must exist');
    assert.ok(html.includes('id="costsBenchmarkTable"'), '#costsBenchmarkTable must exist');
    assert.ok(html.includes('id="costsExpensesTable"'), '#costsExpensesTable must exist');

    // Modals
    assert.ok(html.includes('id="modalCostDetail"'), '#modalCostDetail must exist');
    assert.ok(html.includes('id="modalAddExpenseForm"'), '#modalAddExpenseForm must exist');
});

// 3. Test admin-api.js implementation
it('3. admin-api.js contains all FE-05N API methods', () => {
    const p = path.join(__dirname, '../frontend/admin/admin-api.js');
    const code = fs.readFileSync(p, 'utf-8');

    assert.ok(code.includes('COSTS_MASTER: \'reve_costs_master\''), 'STORAGE_KEYS.COSTS_MASTER must exist');
    assert.ok(code.includes('OPERATING_EXPENSES: \'reve_operating_expenses\''), 'STORAGE_KEYS.OPERATING_EXPENSES must exist');
    assert.ok(code.includes('ensureCostsLoaded:'), 'ensureCostsLoaded must exist');
    assert.ok(code.includes('getPnlReport:'), 'getPnlReport must exist');
    assert.ok(code.includes('getBranchBenchmark:'), 'getBranchBenchmark must exist');
    assert.ok(code.includes('getOperatingExpenses:'), 'getOperatingExpenses must exist');
    assert.ok(code.includes('getExpenseById:'), 'getExpenseById must exist');
    assert.ok(code.includes('addOperatingExpense:'), 'addOperatingExpense must exist');
    assert.ok(code.includes('exportCostsExcel:'), 'exportCostsExcel must exist');
    assert.ok(code.includes('exportExpensesOnlyExcel:'), 'exportExpensesOnlyExcel must exist');
});

// 4. Test admin.js controller implementation
it('4. admin.js contains all FE-05N controller methods and routing', () => {
    const p = path.join(__dirname, '../frontend/admin/admin.js');
    const code = fs.readFileSync(p, 'utf-8');

    assert.ok(/case\s+'costs':\s+loadCostsView\(\);\s+break;/.test(code), "switchView routing for 'costs' must call loadCostsView()");
    assert.ok(code.includes('async function loadCostsView()'), 'loadCostsView function must exist');
    assert.ok(code.includes('async function changeCostsFilters()'), 'changeCostsFilters function must exist');
    assert.ok(code.includes('function switchCostsTab(tabKey)'), 'switchCostsTab function must exist');
    assert.ok(code.includes('function renderCostsPnl(report)'), 'renderCostsPnl function must exist');
    assert.ok(code.includes('async function renderCostsBenchmark()'), 'renderCostsBenchmark function must exist');
    assert.ok(code.includes('async function renderCostsExpenses()'), 'renderCostsExpenses function must exist');
    assert.ok(code.includes('async function viewCostDetail(id)'), 'viewCostDetail function must exist');
    assert.ok(code.includes('function openAddExpenseModal()'), 'openAddExpenseModal function must exist');
    assert.ok(code.includes('async function saveNewExpense()'), 'saveNewExpense function must exist');
    assert.ok(code.includes('async function exportCostsExcel()'), 'exportCostsExcel function must exist');
    assert.ok(code.includes('async function exportExpensesOnlyExcel()'), 'exportExpensesOnlyExcel function must exist');
});

console.log(`\n====================================================`);
console.log(`📊 TEST SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log('====================================================');

if (failCount > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
