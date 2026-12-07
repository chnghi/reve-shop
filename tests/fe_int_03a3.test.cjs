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

test('FE-INT-03A.3: Employees, Accounts, RBAC, Audit Logs and Settings use real APIs without mock fallback', async () => {
    const { api, calls } = loadAdminApi(async (reqPath, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        if (reqPath.startsWith('/api/admin/employees/10') && method === 'GET') {
            return { id: 10, employee_code: 'EMP-10', full_name: 'Nguyễn Test', job_title: 'BARISTA', employment_type: 'FULL_TIME', status: 'ACTIVE', branch_code: 'HCM-01', attendanceLogs: [] };
        }
        if (reqPath.startsWith('/api/admin/employees') && method === 'GET') {
            return { items: [{ id: 10, employee_code: 'EMP-10', full_name: 'Nguyễn Test', job_title: 'BARISTA', employment_type: 'FULL_TIME', status: 'ACTIVE', branch_code: 'HCM-01' }], total: 1 };
        }
        if (reqPath === '/api/admin/employees' && method === 'POST') {
            return { id: 11, employee_code: 'EMP-11', full_name: 'New Emp', status: 'ACTIVE' };
        }
        if (reqPath === '/api/admin/users' && method === 'GET') {
            return [{ id: 1, username: 'test.superadmin', email: 'sa@example.invalid', status: 'ACTIVE', role_code: 'SUPER_ADMIN', role_name: 'Super Admin', scope_type: 'GLOBAL', roleScopes: [{ id: 1, role_code: 'SUPER_ADMIN', scope_type: 'GLOBAL', is_active: true }] }];
        }
        if (reqPath === '/api/admin/users' && method === 'POST') {
            return { id: 2, username: 'staff.new', email: 'new@example.invalid', status: 'ACTIVE' };
        }
        if (reqPath === '/api/admin/users/1' && method === 'PATCH') {
            return { id: 1, updated: true };
        }
        if (reqPath === '/api/admin/roles' && method === 'GET') {
            return {
                roles: [{ id: 58, code: 'OPS_MANAGER', name: 'Ops Manager', description: 'Ops', is_system: true }],
                permissions: [{ id: 1, code: 'CATALOG.VIEW', module: 'CATALOG' }],
                rolePermissions: [{ role_code: 'OPS_MANAGER', permission_code: 'CATALOG.VIEW', module: 'CATALOG' }]
            };
        }
        if (reqPath === '/api/admin/roles/OPS_MANAGER/permissions' && method === 'PUT') {
            return { roleCode: 'OPS_MANAGER', updatedPermissions: 2 };
        }
        if (reqPath.startsWith('/api/admin/audit-logs')) {
            return { items: [{ id: 99, actor_username: 'test.superadmin', actor_role_snapshot: 'SUPER_ADMIN', action: 'SETTINGS_UPDATE', entity_type: 'SYSTEM', entity_id: 'SYSTEM_SETTINGS', result_status: 'SUCCESS', reason: 'Updated', created_at: '2026-12-06T22:00:00Z' }], total: 1 };
        }
        if (reqPath === '/api/admin/settings') {
            return { brandName: 'Rêve Café & Tea', defaultTaxRate: 0.08, shippingFee: 15000 };
        }
        return {};
    });

    const emps = await api.getEmployees({});
    assert.equal(emps.data.length, 1);
    assert.equal(emps.data[0].code, 'EMP-10');

    const empDetail = await api.getEmployeeDetail(10);
    assert.equal(empDetail.employee.code, 'EMP-10');

    const savedEmp = await api.saveEmployee({ code: 'EMP-11', name: 'New Emp', branchId: 29 });
    assert.equal(savedEmp.id, 11);

    const users = await api.getAdminUsers({});
    assert.equal(users.length, 1);
    assert.equal(users[0].password_hash, undefined);

    const createdUser = await api.saveAdminUser({ username: 'staff.new', email: 'new@example.invalid', password: 'SyntheticPass#123', role: 'BARISTA', scopeBranch: 'HCM-01' });
    assert.equal(createdUser.id, 2);

    const rbac = await api.getAdminRolesAndMatrix();
    assert.equal(rbac.matrix.OPS_MANAGER.CATALOG.view, true);
    await api.updateRolePermissionsBatch('OPS_MANAGER', [{ moduleKey: 'CATALOG', actionKey: 'edit', allowed: true }]);

    const logs = await api.getAuditLogsFiltered({ module: 'SYSTEM' });
    assert.equal(logs.data.length, 1);
    assert.equal(logs.data[0].action, 'SETTINGS_UPDATE');

    const settings = await api.getSettings();
    assert.equal(settings.brandName, 'Rêve Café & Tea');
    await api.saveSettings({ shippingFee: 16000 });

    assert.ok(calls.some(c => c.reqPath === '/api/admin/roles/OPS_MANAGER/permissions' && c.method === 'PUT'));
    assert.ok(calls.some(c => c.reqPath === '/api/admin/settings' && c.method === 'PUT'));
});

test('FE-INT-03A.3: Permission and conflict errors propagate without mock fallback', async () => {
    const { api } = loadAdminApi(async () => {
        const err = new Error('Forbidden');
        err.status = 403;
        throw err;
    });
    await assert.rejects(() => api.getAdminUsers({}), (e) => e && e.status === 403);
    await assert.rejects(() => api.getAuditLogsFiltered({}), (e) => e && e.status === 403);
    await assert.rejects(() => api.saveSettings({}), (e) => e && e.status === 403);
});

test('FE-INT-03A.4: saveEmployee branchCode mapping, normalized fields and audit log detail mapping', async () => {
    const { api, calls } = loadAdminApi(async (reqPath, opts = {}) => {
        const method = (opts.method || 'GET').toUpperCase();
        if (reqPath === '/api/admin/employees' && method === 'POST') {
            return { id: 77, employee_code: 'EMP-03A4', full_name: 'Emp 03A4', branch_code: 'HCM-01', status: 'ACTIVE' };
        }
        if (reqPath.startsWith('/api/admin/audit-logs')) {
            return {
                items: [{
                    id: 100,
                    actor_username: 'test.superadmin',
                    actor_role_snapshot: 'SUPER_ADMIN',
                    action: 'SETTINGS_UPDATE',
                    entity_type: 'SYSTEM',
                    entity_id: 'SYSTEM_SETTINGS',
                    entity_name_snapshot: 'Cấu hình hệ thống',
                    result_status: 'SUCCESS',
                    reason: 'Cập nhật cấu hình vận hành & thanh toán',
                    before_data: { storeName: 'Rêve Café & Tea' },
                    after_data: { storeName: 'Rêve Café & Tea Test' },
                    created_at: '2026-12-07T07:00:00Z'
                }],
                total: 1
            };
        }
        return {};
    });

    const savedEmp = await api.saveEmployee({ code: 'EMP-03A4', name: 'Emp 03A4', branchId: 'HCM-01' });
    assert.equal(savedEmp.name, 'Emp 03A4');
    assert.equal(savedEmp.code, 'EMP-03A4');
    const postCall = calls.find(c => c.reqPath === '/api/admin/employees' && c.method === 'POST');
    assert.equal(postCall.body.branchCode, 'HCM-01');
    assert.equal(postCall.body.branchId, undefined);

    const logs = await api.getAuditLogsFiltered({ module: 'SYSTEM' });
    assert.equal(logs.data[0].actionDesc, 'Cập nhật cấu hình vận hành & thanh toán');
    assert.equal(logs.data[0].targetType, 'SYSTEM');
    assert.equal(logs.data[0].result, 'SUCCESS');
    assert.equal(logs.data[0].reason, '');
    assert.deepEqual(logs.data[0].afterValue, { storeName: 'Rêve Café & Tea Test' });
});
