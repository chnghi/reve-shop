const fs = require('fs');
const path = require('path');
const vm = require('vm');

let storage = {};
const localStorageMock = {
    getItem: k => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: k => { delete storage[k]; }
};

let lastWorkbookSheets = [];
class MockExcelSheet {
    constructor(name) { this.name = name; this.rows = []; this.columns = []; }
    addRow(r) { this.rows.push(r); return { font: {}, fill: {}, getCell: () => ({ numFmt: '' }) }; }
}
class MockWorkbook {
    constructor() { this.sheets = []; }
    addWorksheet(name) { const s = new MockExcelSheet(name); this.sheets.push(s); lastWorkbookSheets = this.sheets; return s; }
    get xlsx() { return { writeBuffer: async () => Buffer.from('mock') }; }
}

const windowMock = {
    localStorage: localStorageMock,
    location: { href: 'http://localhost:3000/admin/#accounts' },
    fetch: async () => ({ ok: false, status: 404 }),
    ExcelJS: { Workbook: MockWorkbook },
    Blob: class {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    document: { createElement: () => ({ click: () => {} }), body: { appendChild: () => {}, removeChild: () => {} } },
    console, Date, Math, Number, String, JSON, setTimeout: fn => fn(), clearTimeout: () => {}
};
windowMock.window = windowMock;
windowMock.global = windowMock;

const sandbox = vm.createContext(windowMock);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../frontend/admin/admin-api.js'), 'utf8'), sandbox);
const ReveAdminAPI = sandbox.ReveAdminAPI || sandbox.window.ReveAdminAPI;

(async () => {
    let pass = 0, fail = 0;
    const assert = (cond, msg) => {
        if (cond) { console.log(`[PASS] ${msg}`); pass++; }
        else { console.error(`[FAIL] ${msg}`); fail++; }
    };

    const users = await ReveAdminAPI.getAdminUsers();
    assert(users.length === 11, `1. Seeded 11 V2 accounts (got ${users.length})`);
    assert(users.every(u => u.password === undefined), '2. Passwords stripped from getAdminUsers() output');
    assert(users.some(u => u.employeeCode === 'NV-005' && u.fullName === 'Vũ Minh Khôi'), '3. NV-005 Vũ Minh Khôi linked');
    assert(users.some(u => u.employeeCode === 'NV-053' && u.fullName === 'Dương Ngọc Linh'), '4. NV-053 Dương Ngọc Linh linked');

    const created = await ReveAdminAPI.saveAdminUser({ username: 'barista.hcm01', fullName: 'Nguyễn Văn Hùng', employeeCode: 'NV-008', role: 'BARISTA', scopeBranch: 'HCM-01' });
    assert(created.username === 'barista.hcm01' && created.scopeBranch === 'HCM-01', '5. Created new BARISTA account');

    const locked = await ReveAdminAPI.toggleAdminUserStatus(created.id);
    assert(locked.status === 'LOCKED', '6. Toggled account status to LOCKED');

    let blockedAdminLock = false;
    try { await ReveAdminAPI.toggleAdminUserStatus(1); } catch (e) { blockedAdminLock = true; }
    assert(blockedAdminLock, '7. Blocked locking primary SUPER_ADMIN account');

    const rbac = await ReveAdminAPI.getAdminRolesAndMatrix();
    assert(rbac.roles.length === 7 && rbac.modules.length === 12, '8. 7 V2 Roles and 12 RBAC modules returned');

    await ReveAdminAPI.updateRolePermission('STORE_MANAGER', 'PRICING', 'view', false);
    const rbacAfter = await ReveAdminAPI.getAdminRolesAndMatrix();
    assert(rbacAfter.matrix.STORE_MANAGER.PRICING.view === false, '9. Updated STORE_MANAGER RBAC permission');

    let blockedSuperRevoke = false;
    try { await ReveAdminAPI.updateRolePermission('SUPER_ADMIN', 'SYSTEM', 'delete', false); } catch (e) { blockedSuperRevoke = true; }
    assert(blockedSuperRevoke, '10. Blocked revoking SUPER_ADMIN permissions');

    const savedSet = await ReveAdminAPI.saveSettings({ taxRate: 8, shippingFee: 15000, freeShippingMinOrder: 200000, paymentBank: 'MBBANK' });
    assert(savedSet.taxRate === 8 && savedSet.paymentBank === 'MBBANK', '11. Settings saved cleanly');

    const logsRes = await ReveAdminAPI.getAuditLogsFiltered({ targetType: 'ACCOUNT', page: 1, pageSize: 15 });
    assert(logsRes.data.length >= 2 && logsRes.kpis.totalAll >= 3, '12. Audit logs recorded & filtered cleanly');

    const xlRbac = await ReveAdminAPI.exportRbacExcel();
    const xlAudit = await ReveAdminAPI.exportAuditLogsExcel();
    assert(xlRbac.success && xlRbac.workbookSheets === 2 && xlAudit.success, '13. RBAC (2 sheets) & Audit Excel exports succeeded');

    console.log(`\nFE-05H TESTS: ${pass} PASSED, ${fail} FAILED`);
    if (fail > 0) process.exit(1);
})();
