const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('====================================================');
console.log('🧪 TEST SUITE: CHI PHÍ & LỢI NHUẬN (P&L)');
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

if (failCount) process.exitCode = 1;
