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

test('FE-INT-03A.2B: SKU list, empty state, create, update, and getProductById use real APIs without mock fallback', async () => {
    const { api, calls } = loadAdminApi(async (reqPath, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        if (reqPath.startsWith('/api/admin/products?')) {
            return { items: [{ id: 20, product_code: 'PRD-20', name: 'Trà Test', slug: 'tra-test', category_id: 'tra', is_active: true }], total: 1 };
        }
        if (reqPath === '/api/admin/products/20/skus' && method === 'GET') {
            return [];
        }
        if (reqPath === '/api/admin/products/20/skus' && method === 'POST') {
            return { id: 101, product_id: 20, sku_code: 'SKU-20-M', sku_type: 'DRINK_SIZE', display_label: 'Size M', size_code: 'M', is_active: true };
        }
        if (reqPath === '/api/admin/skus/101' && method === 'PUT') {
            return { id: 101, product_id: 20, sku_code: 'SKU-20-M', sku_type: 'DRINK_SIZE', display_label: 'Size M (Updated)', size_code: 'M', is_active: false };
        }
        return {};
    });

    const prod = await api.getProductById(20);
    assert.equal(prod.id, 20);
    assert.equal(prod.name, 'Trà Test');

    const emptySkus = await api.getProductSkus(20);
    assert.deepEqual(emptySkus, []);

    const created = await api.createProductSku(20, { skuCode: 'SKU-20-M', skuType: 'DRINK_SIZE', displayLabel: 'Size M', sizeCode: 'M' });
    assert.equal(created.id, 101);
    assert.equal(created.product_id, 20);

    const updated = await api.updateProductSku(101, { productId: 20, displayLabel: 'Size M (Updated)', isActive: false });
    assert.equal(updated.is_active, false);

    assert.ok(calls.some(c => c.method === 'POST' && c.reqPath === '/api/admin/products/20/skus'));
    assert.ok(calls.some(c => c.method === 'PUT' && c.reqPath === '/api/admin/skus/101' && c.body.productId === 20));
});

test('FE-INT-03A.2B: SKU API errors (400 validation, 403 RBAC, 409 conflict) propagate without mock fallback', async () => {
    for (const status of [400, 403, 409]) {
        const { api } = loadAdminApi(async () => {
            const err = new Error('HTTP ' + status);
            err.status = status;
            throw err;
        });
        await assert.rejects(() => api.createProductSku(20, { skuCode: 'BAD' }), (e) => e && e.status === status);
        await assert.rejects(() => api.updateProductSku(101, { productId: 20 }), (e) => e && e.status === status);
    }
});
