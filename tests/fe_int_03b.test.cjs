'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k)
    };
}

function loadAdminApi(handler) {
    const calls = [];
    const ctx = vm.createContext({
        window: null,
        URLSearchParams,
        localStorage: makeStorage(),
        sessionStorage: makeStorage(),
        fetch: async (url) => { throw new Error('Unexpected raw fetch: ' + url); },
        ReveSession: {
            mode: 'INTEGRATED',
            getToken: () => 'tok-test',
            getSession: () => ({ id: 55, username: 'test.superadmin', role: 'SUPER_ADMIN', scopeType: 'GLOBAL', permissions: [] }),
            capture: () => ({ revision: 'r1', token: 'tok-test' }),
            isCurrent: () => true,
            clearSession: () => {}
        },
        ReveAuth: {
            request: async (_ctx, reqPath, opts = {}) => {
                calls.push({ reqPath, method: (opts.method || 'GET').toUpperCase(), body: opts.body ? JSON.parse(opts.body) : null });
                return handler(reqPath, opts);
            }
        },
        console: { log: () => {}, warn: () => {}, error: () => {} }
    });
    ctx.window = ctx;
    const code = fs.readFileSync(path.join(__dirname, '..', 'frontend/admin/admin-api.js'), 'utf8');
    vm.runInContext(code, ctx, { filename: 'frontend/admin/admin-api.js' });
    return { api: ctx.ReveAdminAPI, calls };
}

test('FE-INT-03B: Finance PnL, Benchmark, OPEX, BI Dashboard and DSS use real backend APIs', async () => {
    const { api, calls } = loadAdminApi(async (reqPath, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        if (reqPath.startsWith('/api/admin/finance/pnl')) {
            return {
                gross_revenue: 486000, gross_order_value: 540000, net_revenue: 162000,
                pre_tax_revenue: 150000, vat_collected: 12000, refunds_and_returns: 270000,
                cogs: 140000, opex: 10000, grossProfit: 10000, operatingProfit: 0, netProfit: 0
            };
        }
        if (reqPath.startsWith('/api/admin/finance/benchmark')) {
            return {
                branches: [{ branch_id: 29, branch_code: 'HCM-01', branch_name: 'Rêve Quận 1', market_code: 'HCM', completed_orders: 3, net_revenue: 162000, pre_tax_revenue: 150000, cogs: 105000, total_opex: 10000 }]
            };
        }
        if (reqPath.startsWith('/api/admin/finance/expense-categories')) {
            return [{ id: 1, code: 'UTILITIES', name: 'Điện nước' }];
        }
        if (reqPath.startsWith('/api/admin/finance/expenses') && method === 'GET') {
            return { items: [{ id: 5, expense_code: 'EXP-1', branch_code: 'HCM-01', category_id: 1, category_name: 'Điện nước', cost_nature: 'DIRECT_STORE', incurred_date: '2026-12-01', amount: 10000, approval_status: 'APPROVED' }], total: 1 };
        }
        if (reqPath === '/api/admin/finance/expenses' && method === 'POST') {
            return { id: 6, expenseCode: 'EXP-2', approvalStatus: 'DRAFT' };
        }
        if (reqPath.startsWith('/api/admin/finance/product-margins')) {
            return [{ product_id: 1, sku_code: 'SKU-1', product_name: 'Matcha Latte', category_name: 'Trà', size_code: 'M', selling_price: 55000, unit_cogs: 15000, gross_margin_pct: 72.7 }];
        }
        if (reqPath.startsWith('/api/admin/bi/dashboard')) {
            return {
                kpi: { total_orders: 7, completed_orders: 4, cancelled_orders: 1, gross_revenue: 486000, net_revenue: 162000, pre_tax_revenue: 150000, vat_amount: 12000, total_cogs: 140000, total_refunded: 162000, total_returned: 108000, refunds_and_returns: 270000 },
                byBranch: [{ branch_code: 'HCM-01', branch_name: 'Rêve Quận 1', market_code: 'HCM', order_count: 3, net_revenue: 162000 }],
                byChannel: [{ channel_code: 'ONLINE_WEB', channel_name: 'Website', order_count: 4, net_revenue: 162000 }]
            };
        }
        if (reqPath.startsWith('/api/admin/dss/actions')) {
            return {
                lowStockAlerts: [{ branch_code: 'HCM-01', item_code: 'NL-01', item_name: 'Sữa tươi', available_qty: 2, min_stock_threshold: 10 }],
                expiredAlerts: [{ branch_code: 'HCM-01', item_code: 'NL-02', item_name: 'Trân châu', expired_batches: 1, expired_value: 30000 }]
            };
        }
        if (reqPath === '/api/admin/dss/simulate' && method === 'POST') {
            const b = JSON.parse(opts.body);
            if (b.avgPrice <= b.avgVarCost) {
                return { feasible: false, reason: 'NO_BREAK_EVEN_NON_POSITIVE_MARGIN', breakEvenUnits: null, breakEvenRevenue: null, unitContributionMargin: b.avgPrice - b.avgVarCost };
            }
            return { feasible: true, reason: 'OK', breakEvenUnits: 100, breakEvenRevenue: 5000000, unitContributionMargin: 10000 };
        }
        return {};
    });

    const pnl = await api.getPnlReport('ALL', 'this_month');
    assert.equal(pnl.net_revenue, 150000);
    assert.equal(pnl.cogs, 140000);
    assert.equal(pnl.total_opex, 10000);
    assert.equal(pnl.operating_profit, 0);

    const bench = await api.getBranchBenchmark('this_month');
    assert.equal(bench.branches.length, 1);
    assert.equal(bench.branches[0].profit_after_opex, 35000);

    const exp = await api.getOperatingExpenses({});
    assert.equal(exp.total, 1);
    assert.equal(exp.totalAmount, 10000);

    const dash = await api.getDashboardStats('month', {});
    assert.equal(dash.summary.totalRevenue, 150000);
    assert.equal(dash.summary.estimatedCOGS, 140000);
    assert.equal(dash.alerts.lowStockCount, 1);

    const dss = await api.getDssRecommendations({});
    assert.equal(dss.findings.length, 2);

    const badBe = await api.simulateBreakEven({ fixedCost: 1000000, avgPrice: 20000, avgVarCost: 25000 });
    assert.equal(badBe.valid, false);
    assert.equal(badBe.breakEvenUnits, null);

    const okBe = await api.simulateBreakEven({ fixedCost: 1000000, avgPrice: 50000, avgVarCost: 40000 });
    assert.equal(okBe.valid, true);
    assert.equal(okBe.breakEvenUnits, 100);

    assert.ok(calls.some(c => c.reqPath.startsWith('/api/admin/finance/pnl')));
    assert.ok(calls.some(c => c.reqPath.startsWith('/api/admin/bi/dashboard')));
    assert.ok(calls.some(c => c.reqPath.startsWith('/api/admin/dss/simulate')));
});

test('FE-INT-03B: Unauthorized Finance/BI/DSS calls fail without mock fallback', async () => {
    const { api } = loadAdminApi(async () => {
        const err = new Error('Forbidden');
        err.status = 403;
        throw err;
    });
    await assert.rejects(() => api.getPnlReport('ALL', 'this_month'), (e) => e && e.status === 403);
    await assert.rejects(() => api.getBranchBenchmark('this_month'), (e) => e && e.status === 403);
    await assert.rejects(() => api.getDssRecommendations({}), (e) => e && e.status === 403);
    await assert.rejects(() => api.simulateBreakEven({ fixedCost: 1000, avgPrice: 500, avgVarCost: 200 }), (e) => e && e.status === 403);
});

test('REVE-UI-QA: Live product cache & QuickView options config infer SKU sizes and toppings from backend DTO', () => {
    const ctx = vm.createContext({
        window: null,
        localStorage: makeStorage(),
        PRODUCTS: [{ id: 10, name: 'Static Cappuccino', slug: 'cappuccino', category: 'ca-phe', isDrink: true, price: 43000 }],
        CATEGORIES: []
    });
    ctx.window = ctx;
    const productsCode = fs.readFileSync(path.join(__dirname, '..', 'frontend/js/data/products.js'), 'utf8');
    vm.runInContext(productsCode, ctx, { filename: 'frontend/js/data/products.js' });

    const liveProd = {
        id: 10,
        name: 'Cà Phê Sữa Test',
        slug: 'ca-phe-sua-test',
        category: 'ca-phe',
        has_topping: true,
        skus: [{ id: 101, sku_code: 'SKU-M', size_code: 'M', display_label: 'Size M', price: 49000 }],
        allowedToppings: [{ id: '1', name: 'Trân châu test', price: 10000, is_active: true }]
    };
    ctx.window.__REVE_LIVE_PRODUCTS_MAP = new Map([['10', liveProd]]);

    const resolved = ctx.getProductById(10);
    assert.equal(resolved.name, 'Cà Phê Sữa Test');
    const cfg = ctx.getProductOptionsConfig(resolved);
    assert.equal(cfg.isDrink, true);
    assert.equal(cfg.hasSize, true);
    assert.equal(cfg.hasTopping, true);
});
