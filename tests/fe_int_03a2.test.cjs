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
        fetch: async (url) => {
            throw new Error('Unexpected raw fetch: ' + url);
        },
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

test('FE-INT-03A.2: Inventory, PO, Transfers, Batches, Recipes and Suppliers use real APIs without mock fallback', async () => {
    const { api, calls } = loadAdminApi(async (reqPath, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        assert.ok(!reqPath.includes('inventory_master.json'), 'Must not request inventory_master.json');
        assert.ok(!reqPath.includes('suppliers_master.json'), 'Must not request suppliers_master.json');

        if (reqPath.startsWith('/api/admin/inventory/items')) {
            return [{ id: 3, item_code: 'ITEM-CF', name: 'Hạt Cà Phê Test', item_type: 'RAW_MATERIAL', base_unit: 'g', purchase_unit: 'kg' }];
        }
        if (reqPath.startsWith('/api/admin/inventory/stock')) {
            return {
                items: [{
                    branch_id: 29, branch_code: 'HCM-01', branch_name: 'HCM 01',
                    inventory_item_id: 3, item_code: 'ITEM-CF', item_name: 'Hạt Cà Phê Test',
                    base_unit: 'g', physical_qty: 980, reserved_qty: 0, usable_qty: 880,
                    expired_qty: 100, available_qty: 880, moving_avg_cost: 300, min_stock_threshold: 100
                }],
                total: 1
            };
        }
        if (reqPath.startsWith('/api/admin/inventory/receive')) {
            return { branchId: 29, inventoryItemId: 3, afterOnHand: 1080 };
        }
        if (reqPath === '/api/admin/purchase-orders/10/receive') {
            return { id: 10, po_code: 'PO-10', status: 'RECEIVED' };
        }
        if (reqPath.startsWith('/api/admin/purchase-orders')) {
            return method === 'POST'
                ? { id: 10, po_code: 'PO-10', status: 'ORDERED' }
                : [{ id: 10, po_code: 'PO-10', branch_id: 29, supplier_id: 3, supplier_name: 'NCC Test', status: 'ORDERED', total_amount: 300000 }];
        }
        if (reqPath === '/api/admin/inventory/transfers/5/complete') {
            return { id: 5, transferCode: 'TRF-5', status: 'COMPLETED' };
        }
        if (reqPath.startsWith('/api/admin/inventory/transfers')) {
            return method === 'POST'
                ? { id: 5, transferCode: 'TRF-5', status: 'IN_TRANSIT' }
                : [{ id: 5, transfer_code: 'TRF-5', from_branch_id: 29, to_branch_id: 30, status: 'IN_TRANSIT' }];
        }
        if (reqPath === '/api/admin/inventory/batches/9/dispose') {
            return { batchId: 9, status: 'DISPOSED', disposedQty: 100 };
        }
        if (reqPath.startsWith('/api/admin/inventory/batches')) {
            return { items: [{ id: 9, batch_code: 'BATCH-EXP-1', expired_at: '2026-12-01', remaining_qty: 100, is_expired: true }], total: 1 };
        }
        if (reqPath.startsWith('/api/admin/inventory/recipes')) {
            return [{ recipe_id: 4, target_type: 'SKU', sku_code: 'SKU-CF-M', product_name: 'Cà Phê Sữa', inventory_item_id: 3, item_code: 'ITEM-CF', ingredient_name: 'Hạt Cà Phê Test', base_unit: 'g', qty_per_portion: 20, waste_factor: 1 }];
        }
        if (reqPath.startsWith('/api/admin/suppliers')) {
            return method === 'POST'
                ? { id: 4, code: 'SUP-NEW', name: 'NCC Mới', is_active: true }
                : [{ id: 3, code: 'SUP-T01', name: 'Nhà cung cấp Test', is_active: true }];
        }
        return {};
    });

    const inv = await api.getInventory({ branchCode: 'HCM-01' });
    assert.equal(inv.data.length, 1);
    assert.equal(inv.data[0].available_qty, 880);

    const adj = await api.adjustStock({ sku: 'ITEM-CF', delta: 100, type: 'STOCK_IN', branchId: 29, unitCost: 300 });
    assert.equal(adj.updatedItem.stockQuantity, 1080);

    const po = await api.createPurchaseOrder({ branchId: 29, supplierId: 3, items: [{ inventoryItemId: 3, qtyOrdered: 1, unitPricePurchase: 300000, conversionFactor: 1000 }] });
    assert.equal(po.po_code, 'PO-10');
    const recPo = await api.receivePurchaseOrder(10, {});
    assert.equal(recPo.status, 'RECEIVED');

    const trf = await api.createStockTransfer({ fromBranchId: 29, toBranchId: 30, items: [{ inventoryItemId: 3, quantity: 10 }] });
    assert.equal(trf.status, 'IN_TRANSIT');
    const compTrf = await api.confirmTransferReceipt(5);
    assert.equal(compTrf.status, 'COMPLETED');

    const batches = await api.getInventoryBatches({ expiryStatus: 'EXPIRED' });
    assert.equal(batches.expiredCount, 1);
    const disp = await api.disposeExpiredBatch({ batchId: 9, qty: 100, reason: 'Hết hạn' });
    assert.equal(disp.status, 'DISPOSED');

    const recipes = await api.getRecipes({});
    assert.equal(recipes.data.length, 1);
    assert.equal(recipes.data[0].ingredients[0].qty_per_portion, 20);

    const sups = await api.getSuppliers({});
    assert.equal(sups.data.length, 1);
    assert.equal(sups.data[0].code, 'SUP-T01');

    assert.ok(calls.some(c => c.reqPath.includes('/api/admin/inventory/stock')));
    assert.ok(calls.some(c => c.method === 'POST' && c.reqPath === '/api/admin/inventory/receive'));
    assert.ok(calls.some(c => c.method === 'POST' && c.reqPath === '/api/admin/purchase-orders/10/receive'));
    assert.ok(calls.some(c => c.method === 'PATCH' && c.reqPath === '/api/admin/inventory/transfers/5/complete'));
    assert.ok(calls.some(c => c.method === 'POST' && c.reqPath === '/api/admin/inventory/batches/9/dispose'));
});

test('FE-INT-03A.2: API errors propagate cleanly without silent mock fallback', async () => {
    const { api } = loadAdminApi(async () => {
        const err = new Error('Conflict');
        err.status = 409;
        throw err;
    });
    await assert.rejects(() => api.getInventory({}), (err) => err && err.status === 409);
    await assert.rejects(() => api.getSuppliers({}), (err) => err && err.status === 409);
});
