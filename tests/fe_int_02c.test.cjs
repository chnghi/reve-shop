const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ReveApiClient = require('../frontend/js/services/api-client.js');
const ReveSession = require('../frontend/js/services/session.js');
const ReveAuth = require('../frontend/js/services/auth-service.js');

function makeStorage() {
    const map = new Map();
    return {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: k => map.delete(k)
    };
}

function jwtWithExp(expSec) {
    const b64 = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
    return `${b64({ alg: 'HS512', typ: 'JWT' })}.${b64({ sub: 'u', exp: expSec })}.sig`;
}

function jsonResponse(code, data, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        redirected: false,
        url: 'http://127.0.0.1:8081/test',
        headers: new Map([['content-type', 'application/json']]),
        text: async () => JSON.stringify({ code, message: 'OK', data })
    };
}

test('FE-INT-02C: ReveAuth.switchAdminRole switches roleScopeId and refreshes /me', async () => {
    const local = makeStorage();
    const sessionStore = makeStorage();
    const calls = [];
    const token1 = jwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    const token2 = jwtWithExp(Math.floor(Date.now() / 1000) + 3600);

    const session = ReveSession.createSessionService({ localStorage: local, sessionStorage: sessionStore });
    const adminClient = ReveApiClient.createClient({
        baseUrl: 'http://127.0.0.1:8081',
        tokenProvider: () => session.getToken('ADMIN'),
        fetch: async (url, init) => {
            calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
            if (url.endsWith('/api/admin/auth/login')) {
                return jsonResponse(200, {
                    id: 56, username: 'test.ops', fullName: 'Ops', status: 'ACTIVE',
                    roleScopeId: 10, role: 'OPS_MANAGER', scopeType: 'MARKET', marketCode: 'HCM',
                    permissions: ['ORDERS.VIEW'], token: token1
                });
            }
            if (url.endsWith('/api/admin/auth/switch-role')) {
                return jsonResponse(200, {
                    id: 56, username: 'test.ops', fullName: 'Ops', status: 'ACTIVE',
                    roleScopeId: 11, role: 'STORE_MANAGER', scopeType: 'BRANCH', marketCode: 'HCM', branchCode: 'HCM-01',
                    permissions: ['ORDERS.VIEW', 'ORDERS.EDIT'], token: token2
                });
            }
            if (url.endsWith('/api/admin/auth/me')) {
                const isSwitched = calls.some(c => c.url.endsWith('/switch-role'));
                return jsonResponse(200, isSwitched ? {
                    id: 56, username: 'test.ops', fullName: 'Ops', status: 'ACTIVE',
                    roleScopeId: 11, role: 'STORE_MANAGER', scopeType: 'BRANCH', marketCode: 'HCM', branchCode: 'HCM-01',
                    permissions: ['ORDERS.VIEW', 'ORDERS.EDIT']
                } : {
                    id: 56, username: 'test.ops', fullName: 'Ops', status: 'ACTIVE',
                    roleScopeId: 10, role: 'OPS_MANAGER', scopeType: 'MARKET', marketCode: 'HCM',
                    permissions: ['ORDERS.VIEW']
                });
            }
            throw new Error('Unexpected URL ' + url);
        }
    });

    const auth = ReveAuth.createAuthService({ session, customerClient: adminClient, adminClient });
    const ctx1 = await auth.loginAdmin('test.ops', 'pass');
    assert.equal(ctx1.role, 'OPS_MANAGER');
    assert.equal(ctx1.scopeType, 'MARKET');

    const ctx2 = await auth.switchAdminRole(11);
    assert.equal(ctx2.role, 'STORE_MANAGER');
    assert.equal(ctx2.scopeType, 'BRANCH');
    assert.equal(ctx2.branchCode, 'HCM-01');
    assert.equal(session.getToken('ADMIN'), token2);
    const swCall = calls.find(c => c.url.endsWith('/api/admin/auth/switch-role'));
    assert.deepEqual(swCall.body, { roleScopeId: 11 });
});

test('FE-INT-02C: storage.js quote and order creation send Idempotency-Key and exact contracts', async () => {
    const calls = [];
    const local = makeStorage();
    const sessionStore = makeStorage();
    const session = ReveSession.createSessionService({ localStorage: local, sessionStorage: sessionStore });
    const ctx = vm.createContext({
        window: null,
        localStorage: local,
        sessionStorage: sessionStore,
        document: { readyState: 'complete', querySelectorAll: () => [], addEventListener: () => {} },
        addEventListener: () => {},
        ReveSession: { mode: 'INTEGRATED', getToken: () => '' },
        ReveAuth: {
            request: async (_ctx, reqPath, opts = {}) => {
                calls.push({ reqPath, opts });
                if (reqPath === '/api/v1/orders/quote') {
                    return { subtotal: 45000, shippingFee: 15000, voucherDiscount: 10000, totalAmount: 50000, appliedVoucherCode: 'TEST10K' };
                }
                if (reqPath === '/api/v1/orders') {
                    return { id: 101, orderCode: 'ORD-101', totalAmount: 50000, paymentMethod: 'COD', paymentStatus: 'UNPAID' };
                }
                return [];
            }
        }
    });
    ctx.window = ctx;
    const code = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'services', 'storage.js'), 'utf8');
    vm.runInContext(code, ctx);

    const q = await ctx.apiQuoteOrder({ branchId: 29, voucherCode: 'TEST10K', items: [{ productSkuId: 11, quantity: 1 }] });
    assert.equal(q.voucherDiscount, 10000);
    const ord = await ctx.apiCreateOrder({ branchId: 29, items: [{ productSkuId: 11, quantity: 1 }] }, 'IDEM-KEY-1');
    assert.equal(ord.orderCode, 'ORD-101');
    const ordCall = calls.find(c => c.reqPath === '/api/v1/orders');
    assert.equal(ordCall.opts.headers['Idempotency-Key'], 'IDEM-KEY-1');
});

test('FE-INT-02C: admin-api.js confirmOrderPayment uses POST /payment instead of PATCH /status', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'admin', 'admin-api.js'), 'utf8');
    const idx = src.lastIndexOf('ReveAdminAPI.confirmOrderPayment =');
    assert.ok(idx > 0);
    const block = src.slice(idx, idx + 1200);
    assert.ok(block.includes('/payment'), 'Must call /payment endpoint');
    assert.ok(!block.includes("paymentStatus: 'PAID'"), 'Must not send paymentStatus via /status');
});
