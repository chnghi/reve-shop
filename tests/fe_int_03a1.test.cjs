const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeStorage() {
    const map = new Map();
    return {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: k => map.delete(k)
    };
}

function loadAdminApi({ mode = 'INTEGRATED', handler }) {
    const local = makeStorage();
    const sessionStore = makeStorage();
    const calls = [];
    const ctx = vm.createContext({
        window: null,
        URLSearchParams,
        localStorage: local,
        sessionStorage: sessionStore,
        fetch: async () => { throw new Error('fetch disabled'); },
        ReveSession: {
            mode,
            getToken: () => 'tok-test',
            getSession: () => (mode === 'INTEGRATED' ? { id: 55, username: 'test.superadmin', role: 'SUPER_ADMIN', scopeType: 'GLOBAL', permissions: [] } : null),
            capture: () => ({ revision: 'r1', token: 'tok-test' }),
            isCurrent: () => true,
            clearSession: () => {}
        },
        ReveAuth: {
            request: async (_ctx, reqPath, opts = {}) => {
                calls.push({ reqPath, method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null });
                return handler(reqPath, opts);
            },
            switchAdminRole: async (id) => {
                calls.push({ reqPath: '/api/admin/auth/switch-role', method: 'POST', body: { roleScopeId: id } });
                return { role: 'STORE_MANAGER', roleScopeId: id };
            }
        }
    });
    ctx.window = ctx;
    const src = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'admin', 'admin-api.js'), 'utf8');
    vm.runInContext(src, ctx);
    return { api: ctx.ReveAdminAPI, calls };
}

test('FE-INT-03A.1: getBranches, getCategories, getProducts, getCustomers, getPromotions call real APIs in INTEGRATED mode', async () => {
    const { api, calls } = loadAdminApi({
        handler: (reqPath) => {
            if (reqPath.startsWith('/api/admin/branches')) return [{ id: 29, code: 'HCM-01', name: 'Võ Văn Ngân', market_id: 25, market_code: 'HCM', market_name: 'TP.HCM', status: 'ACTIVE' }];
            if (reqPath === '/api/admin/categories') return [{ id: 'ca-phe', slug: 'ca-phe', name: 'Cà phê', default_unit: 'Ly', display_order: 1, is_active: true }];
            if (reqPath.startsWith('/api/admin/products')) return { items: [{ id: 1, product_code: 'CF-01', name: 'Cà Phê Sữa', slug: 'ca-phe-sua', category_id: 'ca-phe', status: 'ACTIVE', sku_count: 2 }], total: 1 };
            if (reqPath.startsWith('/api/admin/customers?')) return { items: [{ id: 10, customer_code: 'C-10', full_name: 'Masked', phone: '097****504', email: '***', current_points: 6, status: 'ACTIVE' }], total: 1 };
            if (reqPath === '/api/admin/vouchers') return [{ code: 'TEST10K', name: 'Test 10k', discount_type: 'FIXED', discount_value: 10000, min_order_value: 30000, usage_limit: 100, used_count: 2, is_active: true }];
            if (reqPath.startsWith('/api/admin/pricing/books')) return [{ id: 1, code: 'PB-HCM', market_code: 'HCM', item_count: 5 }];
            throw new Error('Unexpected ' + reqPath);
        }
    });

    const br = await api.getBranches({});
    assert.equal(br.total, 1);
    assert.equal(br.branches[0].code, 'HCM-01');
    assert.equal(api.getBranchesSync().length, 1);

    const cats = await api.getCategories({});
    assert.equal(cats[0].slug, 'ca-phe');

    const prods = await api.getProducts({});
    assert.equal(prods[0].skuCount, 2);

    const custs = await api.getCustomers({ page: 1, pageSize: 10 });
    assert.equal(custs.totalCount, 1);
    assert.equal(custs.data[0].phone, '097****504');

    const promos = await api.getPromotions({});
    assert.equal(promos.data[0].code, 'TEST10K');

    const books = await api.getPriceBooks({ market: 'HCM' });
    assert.equal(books[0].code, 'PB-HCM');

    await api.switchRole(63);
    assert.equal(api.getBranchesSync().length, 0);
    assert.ok(calls.some(c => c.reqPath === '/api/admin/auth/switch-role'));
});

test('FE-INT-03A.1: savePromotion normalizes discountType to V2 constraint (FIXED/PERCENT/FREESHIP) and rejects silent fallback on error', async () => {
    const { api, calls } = loadAdminApi({
        handler: (reqPath) => {
            if (reqPath === '/api/admin/vouchers') return { code: 'V_NEW' };
            throw Object.assign(new Error('Dịch vụ tạm thời không khả dụng.'), { status: 500 });
        }
    });

    await api.savePromotion({ code: 'V_NEW', name: 'New', discountType: 'FIXED_AMOUNT', discountValue: 15000 });
    const postCall = calls.find(c => c.reqPath === '/api/admin/vouchers' && c.method === 'POST');
    assert.equal(postCall.body.discountType, 'FIXED');

    await assert.rejects(() => api.getProducts({}), /Dịch vụ tạm thời không khả dụng/);
});

test('FE-INT-03A.1B: getPricingItems, savePriceAdjustment, getProductSkus and getCategoryById use real APIs without mock fallback', async () => {
    const { api, calls } = loadAdminApi({
        handler: (reqPath) => {
            if (reqPath.startsWith('/api/admin/pricing/items')) {
                return {
                    items: [{ id: 88, price_book_item_id: 88, price_book_id: 1, price_book_code: 'PB-BASE', item_type: 'SKU', product_sku_id: 11, sku_code: 'SKU-CF-M', item_name: 'Cà Phê Sữa Test', selling_price: 45000, default_tax_rate: 0.08 }],
                    total: 1
                };
            }
            if (reqPath === '/api/admin/pricing/adjust') return { priceBookItemId: 88, sellingPrice: 49000 };
            if (reqPath === '/api/admin/products/1/skus') return [{ id: 11, sku_code: 'SKU-CF-M', display_label: 'Size M' }];
            if (reqPath === '/api/admin/categories') return [{ id: 'ca-phe', slug: 'ca-phe', name: 'Cà phê', is_active: true }];
            throw new Error('Unexpected ' + reqPath);
        }
    });

    const p = await api.getPricingItems({ market: 'HCM', search: 'SKU-CF-M' });
    assert.equal(p.total, 1);
    assert.equal(p.data[0].priceBookItemId, 88);
    assert.equal(p.data[0].display_price, 45000);

    const adj = await api.savePriceAdjustment({ skuCode: 'SKU-CF-M', newPrice: 49000 });
    assert.equal(adj.sellingPrice, 49000);
    const adjCall = calls.find(c => c.reqPath === '/api/admin/pricing/adjust');
    assert.equal(adjCall.body.priceBookItemId, 88);

    const skus = await api.getProductSkus(1);
    assert.equal(skus[0].sku_code, 'SKU-CF-M');

    const cat = await api.getCategoryById('ca-phe');
    assert.equal(cat.name, 'Cà phê');
});
