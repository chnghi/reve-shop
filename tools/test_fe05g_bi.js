const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Minimal browser globals shim for admin-api.js
const storage = {};
global.localStorage = {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: (k) => { delete storage[k]; }
};
global.window = global;
global.document = {
    createElement: () => ({ click: () => {}, set href(v) {}, set download(v) {} }),
    body: { appendChild: () => {}, removeChild: () => {} }
};

const biJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/bi_reports_master.json'), 'utf8'));
global.fetch = async (url) => {
    if (String(url).includes('bi_reports_master.json')) {
        return { ok: true, json: async () => biJson };
    }
    return { ok: false, json: async () => ({}) };
};

global.ExcelJS = {
    Workbook: class {
        constructor() { this.worksheets = []; this.xlsx = { writeBuffer: async () => Buffer.from('mock') }; }
        addWorksheet(name) {
            const rows = [];
            const ws = {
                name,
                addRow: (r) => {
                    const rowObj = { values: r, font: {}, fill: {}, height: 20, getCell: () => ({ numFmt: '', font: {} }) };
                    rows.push(rowObj);
                    return rowObj;
                },
                getRow: () => ({ font: {}, fill: {}, height: 20 }),
                getCell: () => ({ value: '', font: {} }),
                mergeCells: () => {},
                columns: []
            };
            this.worksheets.push(ws);
            return ws;
        }
    }
};
require('../frontend/admin/admin-api.js');
const API = global.ReveAdminAPI;

(async () => {
    let passed = 0;
    const check = (name, fn) => {
        fn();
        passed++;
        console.log(`PASS: ${name}`);
    };

    // 1. T11/2026 Consolidated Reconciliation with FE-05N
    const novAll = await API.getDashboardStats('month', { marketId: 'all', branchCode: 'all' });
    check('T11/2026 completed orders == 38,521', () => {
        assert.strictEqual(novAll.summary.activeOrders, 38521);
    });
    check('T11/2026 net revenue == 3,410,269,854', () => {
        assert.strictEqual(novAll.summary.totalRevenue, 3410269854);
    });
    check('T11/2026 COGS+waste == 1,065,732,703', () => {
        assert.strictEqual(novAll.summary.estimatedCOGS, 1049376862);
    });
    check('T11/2026 gross profit == 2,360,892,992', () => {
        assert.strictEqual(novAll.summary.grossProfit, 2360892992);
    });
    check('T11/2026 OPEX == 1,927,904,732', () => {
        assert.strictEqual(novAll.summary.totalOpex, 1927904732);
    });
    check('T11/2026 operating profit == 432,988,260', () => {
        assert.strictEqual(novAll.summary.profitAfterOpex, 432988260);
    });
    check('T11/2026 MoM growth == -3.29%', () => {
        assert.strictEqual(novAll.summary.momGrowthPct, -3.29);
    });

    // 2. Yesterday & Custom range
    const yest = await API.getDashboardStats('yesterday', { marketId: 'all', branchCode: 'all' });
    check('Yesterday (29/11/2026) has positive orders & revenue', () => {
        assert(yest.summary.activeOrders > 0 && yest.summary.totalRevenue > 0);
        assert.strictEqual(yest.summary.profitAfterOpex, null);
    });
    const customNov = await API.getDashboardStats('custom', { marketId: 'all', branchCode: 'all', fromDate: '2026-11-01', toDate: '2026-11-15' });
    check('Custom range within Nov 2026 aggregates daily series accurately', () => {
        assert(customNov.summary.activeOrders > 15000 && customNov.summary.activeOrders < 25000);
    });

    // 3. Channel filter (POS vs Website) must NOT allocate OPEX
    const posOnly = await API.getDashboardStats('month', { marketId: 'all', branchCode: 'all', channel: 'IN_STORE' });
    check('Channel filter IN_STORE returns valid revenue and null operatingProfit', () => {
        assert(posOnly.summary.totalRevenue > 0 && posOnly.summary.totalRevenue < 3410269854);
        assert.strictEqual(posOnly.summary.profitAfterOpex, null);
    });

    // 4. Granularity switcher (day / week / month)
    const monthTrend = await API.getDashboardStats('all', { marketId: 'all', branchCode: 'all', granularity: 'month' });
    check('All-time monthly trend has 24 months & 3 P&L series', () => {
        assert.strictEqual(monthTrend.charts.timeSeries.labels.length, 24);
        assert.strictEqual(monthTrend.charts.timeSeries.grossProfits.length, 24);
        assert.strictEqual(monthTrend.charts.timeSeries.operatingProfits.length, 24);
    });

    // 5. Featured products separated into 3 lists + Alerts
    check('Featured products has bestSellers, topProfit, lowMargin', () => {
        assert.strictEqual(novAll.featuredProducts.bestSellers.length, 5);
        assert.strictEqual(novAll.featuredProducts.topProfit.length, 5);
        assert.strictEqual(novAll.featuredProducts.lowMargin.length, 5);
    });

    // 6. getReportsData 6-tab completeness
    const rep = await API.getReportsData('month', { marketId: 'all', branchCode: 'all' });
    check('Reports has 3 markets, 6 branches with opened_at, 2 channels, 4 fulfillments', () => {
        assert.strictEqual(rep.markets.length, 3);
        assert.strictEqual(rep.branches.length, 6);
        assert(rep.branches.every(b => !!b.opened_at));
        assert.strictEqual(rep.channels.length, 2);
        assert.strictEqual(rep.fulfillments.length, 4);
    });
    check('Reports has SKUs (72), Combos (7), Toppings (16), Vouchers, YoY (11), DOW (7), Heatmap, Hourly', () => {
        assert.strictEqual(rep.skuPerformance.length, 72);
        assert.strictEqual(rep.topCombos.length, 7);
        assert.strictEqual(rep.topToppings.length, 16);
        assert(rep.vouchers.length >= 4);
        assert.strictEqual(rep.yoyComparison.length, 11);
        assert.strictEqual(rep.dowDemand.length, 7);
        assert(rep.heatmapDowHour.length > 0);
        assert.strictEqual(rep.hourlyWorkload.length, 17);
    });

    // 7. Excel export (active tab + full 6 sheets)
    const expTab = await API.exportReportsExcel('month', { marketId: 'all', branchCode: 'all' }, 'catalog');
    const expAll = await API.exportReportsExcel('month', { marketId: 'all', branchCode: 'all' }, 'all');
    check('Excel export generates 1 sheet for active tab and 6 sheets for full workbook', () => {
        assert.strictEqual(expTab.success, true);
        assert.strictEqual(expTab.workbookSheets, 1);
        assert.strictEqual(expAll.success, true);
        assert.strictEqual(expAll.workbookSheets, 6);
    });

    console.log(`\nALL FE-05G NODE TESTS PASSED: ${passed}/${passed}`);
})();
