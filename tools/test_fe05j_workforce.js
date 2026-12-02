/**
 * test_fe05j_workforce.js
 * Automated Verification Suite for FE-05J — Quản lý nhân viên và phân ca.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('================================================================');
console.log('TEST SUITE: FE-05J — QUẢN LÝ NHÂN VIÊN VÀ PHÂN CA');
console.log('================================================================\n');

let passCount = 0;
let totalTests = 0;

function it(name, fn) {
    totalTests++;
    try {
        fn();
        console.log(`[PASS] ${name}`);
        passCount++;
    } catch (err) {
        console.error(`[FAIL] ${name}`);
        console.error(`       Error: ${err.message}`);
    }
}

// -------------------------------------------------------------
// 1. DATA AUDIT: employees_master.json
// -------------------------------------------------------------
const masterPath = path.join(__dirname, '../frontend/admin/data/employees_master.json');
assert(fs.existsSync(masterPath), 'File employees_master.json must exist');
const masterData = JSON.parse(fs.readFileSync(masterPath, 'utf8'));

it('1.1. Đúng chính xác 60 nhân sự gốc (56 nhân viên 6 cửa hàng & 4 nhân viên hội sở)', () => {
    assert.strictEqual(masterData.employees.length, 60, `Phải có đúng 60 nhân sự, thực tế: ${masterData.employees.length}`);
    const hqCount = masterData.employees.filter(e => e.role_code === 'HQ_ADMIN').length;
    const branchCount = masterData.employees.filter(e => e.role_code !== 'HQ_ADMIN').length;
    assert.strictEqual(hqCount, 4, `Hội sở phải có đúng 4 nhân sự, thực tế: ${hqCount}`);
    assert.strictEqual(branchCount, 56, `Cửa hàng phải có đúng 56 nhân sự, thực tế: ${branchCount}`);
});

it('1.2. Xác minh NV-005 là Vũ Minh Khôi (Cửa Hàng Trưởng HCM-01)', () => {
    const nv5 = masterData.employees.find(e => e.code === 'NV-005');
    assert(nv5, 'Phải có NV-005');
    assert.strictEqual(nv5.name, 'Vũ Minh Khôi', `NV-005 phải có tên là Vũ Minh Khôi, thực tế: ${nv5.name}`);
    assert.strictEqual(nv5.role_code, 'STORE_MANAGER', 'NV-005 phải là STORE_MANAGER');
    assert.strictEqual(nv5.branch_id, 1, 'NV-005 phải thuộc chi nhánh 1');
});

it('1.3. Xác minh NV-053 là Dương Ngọc Linh, giới tính Nữ (Cửa Hàng Trưởng HN-02)', () => {
    const nv53 = masterData.employees.find(e => e.code === 'NV-053');
    assert(nv53, 'Phải có NV-053');
    assert.strictEqual(nv53.name, 'Dương Ngọc Linh', `NV-053 phải có tên là Dương Ngọc Linh, thực tế: ${nv53.name}`);
    assert.strictEqual(nv53.gender, 'Nữ', `NV-053 phải có giới tính Nữ, thực tế: ${nv53.gender}`);
    assert.strictEqual(nv53.role_code, 'STORE_MANAGER', 'NV-053 phải là STORE_MANAGER');
    assert.strictEqual(nv53.branch_id, 6, 'NV-053 phải thuộc chi nhánh 6 (HN-02: Tràng Tiền)');
});

it('1.4. Lịch sử phân công (assignment_history) và hiệu quả (performance) đầy đủ cho tất cả nhân sự', () => {
    masterData.employees.forEach(e => {
        assert(Array.isArray(e.assignment_history) && e.assignment_history.length > 0, `Nhân viên ${e.code} phải có assignment_history`);
        assert(e.performance && typeof e.performance === 'object', `Nhân viên ${e.code} phải có performance`);
        assert(e.direct_manager, `Nhân viên ${e.code} phải có direct_manager`);
    });
});

it('1.5. Dữ liệu phân ca tuần và chấm công đầy đủ', () => {
    assert(Array.isArray(masterData.shifts) && masterData.shifts.length >= 100, `Phải có ít nhất 100 ca phân công, thực tế: ${masterData.shifts?.length}`);
    assert(Array.isArray(masterData.attendance) && masterData.attendance.length >= 100, `Phải có ít nhất 100 bản ghi chấm công, thực tế: ${masterData.attendance?.length}`);
});

// -------------------------------------------------------------
// 2. MARKUP AUDIT: frontend/admin/index.html
// -------------------------------------------------------------
const htmlPath = path.join(__dirname, '../frontend/admin/index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

it('2.1. Cấu trúc 3 tab chính tại #view-employees: Danh sách nhân viên, Phân ca làm việc, Chấm công', () => {
    assert(html.includes('id="empTabBtn-staff"'), 'Phải có tab Danh sách nhân viên');
    assert(html.includes('id="empTabBtn-shifts"'), 'Phải có tab Phân ca làm việc');
    assert(html.includes('id="empTabBtn-attendance"'), 'Phải có tab Chấm công');
    assert(html.includes('id="empTabContent-staff"'), 'Phải có content tab Danh sách');
    assert(html.includes('id="empTabContent-shifts"'), 'Phải có content tab Phân ca');
    assert(html.includes('id="empTabContent-attendance"'), 'Phải có content tab Chấm công');
});

it('2.2. Tab 1 có đủ 4 KPI động và bộ lọc chuẩn hóa', () => {
    assert(html.includes('id="kpiEmpTotal"'), 'Phải có KPI Tổng nhân viên');
    assert(html.includes('id="kpiEmpActive"'), 'Phải có KPI Đang làm việc');
    assert(html.includes('id="kpiEmpFullTime"'), 'Phải có KPI Toàn thời gian');
    assert(html.includes('id="kpiEmpPartTime"'), 'Phải có KPI Bán thời gian');
    assert(html.includes('id="searchEmployeeInput"'), 'Phải có ô tìm kiếm nhân viên');
    assert(html.includes('id="filterEmployeeBranch"'), 'Phải có lọc chi nhánh');
    assert(html.includes('id="filterEmployeeRole"'), 'Phải có lọc chức vụ');
    assert(html.includes('id="filterEmployeeType"'), 'Phải có lọc hình thức làm việc');
    assert(html.includes('id="filterEmployeeStatus"'), 'Phải có lọc trạng thái');
});

it('2.3. Tuân thủ quy chuẩn không hiển thị số giấy tờ hoặc mức lương trong bảng mặc định Tab 1', () => {
    // Check table headers in Tab 1
    const staffTableSection = html.slice(html.indexOf('id="empTabContent-staff"'), html.indexOf('id="empTabContent-shifts"'));
    assert(!staffTableSection.includes('<th>Lương Giờ</th>'), 'Không được để cột Lương Giờ trong bảng mặc định');
    assert(!staffTableSection.includes('<th>CCCD</th>') && !staffTableSection.includes('<th>Số Giấy Tờ</th>'), 'Không được để CCCD trong bảng mặc định');
});

it('2.4. Tab 2 Phân ca có điều hướng tuần và 4 KPI phân ca', () => {
    assert(html.includes('id="btnShiftPrevWeek"'), 'Phải có nút Tuần trước');
    assert(html.includes('id="btnShiftCurrentWeek"'), 'Phải có nút Tuần hiện tại');
    assert(html.includes('id="btnShiftNextWeek"'), 'Phải có nút Tuần sau');
    assert(html.includes('id="shiftWeekDisplayLabel"'), 'Phải có nhãn hiển thị tuần');
    assert(html.includes('id="kpiShiftTotalRuns"'), 'Phải có KPI Tổng ca');
    assert(html.includes('id="kpiShiftMorning"'), 'Phải có KPI Ca sáng');
    assert(html.includes('id="kpiShiftAfternoon"'), 'Phải có KPI Ca chiều');
    assert(html.includes('id="kpiShiftEvening"'), 'Phải có KPI Ca tối');
    assert(html.includes('id="shiftsTableBody"'), 'Phải có tbody shifts');
});

it('2.5. Tab 3 Chấm công có đủ 4 KPI và bảng chấm công', () => {
    assert(html.includes('id="kpiAttTotalShifts"'), 'Phải có KPI Tổng ca chấm công');
    assert(html.includes('id="kpiAttCompletedShifts"'), 'Phải có KPI Ca hoàn thành');
    assert(html.includes('id="kpiAttTotalHours"'), 'Phải có KPI Tổng giờ thực tế');
    assert(html.includes('id="kpiAttAnomalies"'), 'Phải có KPI Ca có bất thường');
    assert(html.includes('id="attendanceTableBody"'), 'Phải có tbody attendance');
});

it('2.6. Modal xem chi tiết nhân viên (#modalEmployeeDetail) chia thành đúng 4 tab', () => {
    assert(html.includes('id="empDetailTabBtn-profile"'), 'Phải có tab 1 Hồ sơ');
    assert(html.includes('id="empDetailTabBtn-assignment"'), 'Phải có tab 2 Phân công');
    assert(html.includes('id="empDetailTabBtn-attendance"'), 'Phải có tab 3 Ca & Chấm công');
    assert(html.includes('id="empDetailTabBtn-performance"'), 'Phải có tab 4 Hiệu quả');
    assert(html.includes('id="empDetailSubtab-profile"'), 'Phải có subtab profile');
    assert(html.includes('id="empDetailSubtab-assignment"'), 'Phải có subtab assignment');
    assert(html.includes('id="empDetailSubtab-attendance"'), 'Phải có subtab attendance');
    assert(html.includes('id="empDetailSubtab-performance"'), 'Phải có subtab performance');
});

it('2.7. Modal điều chỉnh chấm công (#modalAdjustAttendance) có đủ trường bắt buộc và lý do', () => {
    assert(html.includes('id="modalAdjustAttendance"'), 'Phải có modal điều chỉnh chấm công');
    assert(html.includes('id="adjustAttReason"'), 'Phải có textarea lý do điều chỉnh');
    assert(html.includes('id="adjustAttClockIn"'), 'Phải có giờ vào mới');
    assert(html.includes('id="adjustAttClockOut"'), 'Phải có giờ ra mới');
});

// -------------------------------------------------------------
// 3. RUNTIME & API SIMULATION
// -------------------------------------------------------------
// Setup minimal browser simulation environment
const storageMock = {};
global.localStorage = {
    getItem: (k) => storageMock[k] || null,
    setItem: (k, v) => { storageMock[k] = String(v); },
    removeItem: (k) => { delete storageMock[k]; },
    clear: () => { Object.keys(storageMock).forEach(k => delete storageMock[k]); }
};
global.window = {
    location: { hash: '#employees' },
    localStorage: global.localStorage
};
global.fetch = async (url) => {
    if (url.includes('employees_master.json')) {
        return {
            ok: true,
            json: async () => masterData
        };
    }
    return { ok: false };
};
global.document = {
    getElementById: (id) => ({
        value: '',
        textContent: '',
        innerHTML: '',
        style: {},
        classList: { add: () => {}, remove: () => {} }
    }),
    querySelectorAll: () => [],
    createElement: () => ({ href: '', download: '', click: () => {} }),
    body: { appendChild: () => {}, removeChild: () => {} }
};

// Seed storage directly with master data
global.localStorage.setItem('reve_employees', JSON.stringify(masterData.employees));
global.localStorage.setItem('reve_work_shifts', JSON.stringify(masterData.shifts));
global.localStorage.setItem('reve_attendance', JSON.stringify(masterData.attendance));

// Read admin-api.js to test in sandbox
const apiCode = fs.readFileSync(path.join(__dirname, '../frontend/admin/admin-api.js'), 'utf8');

// Evaluate the ReveAdminAPI
let ReveAdminAPI;
try {
    const sandbox = {
        console,
        window: global.window,
        localStorage: global.localStorage,
        fetch: global.fetch,
        document: global.document,
        setTimeout: (fn) => fn(),
        ExcelJS: {
            Workbook: function () {
                return {
                    creator: '',
                    addWorksheet: () => ({
                        mergeCells: () => {},
                        getRow: () => ({ getCell: () => ({ value: '', font: {}, alignment: {} }) }),
                        addRow: () => ({ alignment: {}, getCell: () => ({ alignment: {} }), fill: {} }),
                        columns: []
                    }),
                    xlsx: { writeBuffer: async () => Buffer.from([]) }
                };
            }
        },
        Blob: function () {},
        URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} }
    };
    const vm = require('vm');
    vm.createContext(sandbox);
    vm.runInContext(apiCode + '; ReveAdminAPI = window.ReveAdminAPI;', sandbox);
    ReveAdminAPI = sandbox.ReveAdminAPI;
} catch (e) {
    console.error('Failed to load admin-api in VM sandbox:', e);
}

it('3.1. API getEmployees trả về danh sách 60 nhân viên và KPIs chính xác', async () => {
    assert(ReveAdminAPI, 'ReveAdminAPI phải được load');
    const res = await ReveAdminAPI.getEmployees({ page: 1, pageSize: 10 });
    assert.strictEqual(res.totalEmployees, 60, `Tổng nhân viên phải là 60, thực tế: ${res.totalEmployees}`);
    assert.strictEqual(res.activeEmployees, 60, `Nhân viên đang làm việc phải là 60`);
    assert.strictEqual(res.fullTimeCount, 46, `Full-time phải là 46`);
    assert.strictEqual(res.partTimeCount, 14, `Part-time phải là 14`);
    assert.strictEqual(res.data.length, 10, 'Trang 1 với pageSize 10 phải trả về 10 bản ghi');
});

it('3.2. API getEmployees lọc theo chi nhánh 1 (HCM-01)', async () => {
    const res = await ReveAdminAPI.getEmployees({ branchId: 1, pageSize: 50 });
    assert.strictEqual(res.totalEmployees, 12, `HCM-01 phải có đúng 12 nhân viên, thực tế: ${res.totalEmployees}`);
    res.data.forEach(e => {
        assert.strictEqual(e.branch_id, 1, 'Mọi nhân viên trong kết quả phải thuộc branch_id 1');
    });
});

it('3.3. API getEmployees lọc theo Hội sở chính (hq)', async () => {
    const res = await ReveAdminAPI.getEmployees({ branchId: 'hq', pageSize: 50 });
    assert.strictEqual(res.totalEmployees, 4, `Hội sở phải có đúng 4 nhân sự, thực tế: ${res.totalEmployees}`);
    res.data.forEach(e => {
        assert.strictEqual(e.role_code, 'HQ_ADMIN', 'Mọi nhân sự trong kết quả phải là HQ_ADMIN');
    });
});

it('3.4. API getEmployeeDetail trả về đầy đủ hồ sơ, lịch sử phân công và chấm công', async () => {
    const res = await ReveAdminAPI.getEmployeeDetail('NV-005', '2026-11');
    assert(res.employee, 'Phải có object employee');
    assert.strictEqual(res.employee.name, 'Vũ Minh Khôi');
    assert.strictEqual(res.employee.job_title, 'Cửa Hàng Trưởng');
    assert(Array.isArray(res.employee.assignment_history), 'Phải có mảng assignment_history');
    assert(Array.isArray(res.attendanceLogs), 'Phải có attendanceLogs');
    assert(res.shiftStats && res.shiftStats.assigned > 0, 'Phải có shiftStats');
});

it('3.5. API saveEmployee chặn trùng mã nhân viên', async () => {
    let errorThrown = false;
    try {
        await ReveAdminAPI.saveEmployee({
            code: 'NV-005', // Trùng mã NV-005
            name: 'Nguyễn Văn Test',
            phone: '0901234567',
            email: 'test@reve.vn',
            branchId: 1,
            roleCode: 'BARISTA'
        });
    } catch (e) {
        errorThrown = true;
        assert(e.message.includes('đã tồn tại'), `Thông báo lỗi phải chứa "đã tồn tại", thực tế: ${e.message}`);
    }
    assert(errorThrown, 'Phải ném lỗi khi trùng mã nhân viên');
});

it('3.6. API terminateEmployee an toàn dữ liệu: không xóa bản ghi, chỉ đổi trạng thái', async () => {
    const res = await ReveAdminAPI.terminateEmployee('NV-010', 'Xin nghỉ theo nguyện vọng cá nhân');
    assert.strictEqual(res.employee.status, 'Ngừng làm việc', 'Trạng thái phải là Ngừng làm việc');
    assert.strictEqual(res.employee.is_active, false, 'is_active phải là false');
    
    // Check that total list still has 60 employees
    const all = await ReveAdminAPI.getEmployees({ pageSize: 100 });
    assert.strictEqual(all.total, 60, 'Tổng danh sách nhân sự vẫn phải bảo toàn đủ 60');
});

it('3.7. API getWorkShifts hỗ trợ điều hướng tuần và lọc ca', async () => {
    const res = await ReveAdminAPI.getWorkShifts({ weekOffset: 0, branchId: 1 });
    assert(Array.isArray(res.shifts), 'Phải trả về mảng shifts');
    assert(res.totalShifts > 0, 'Phải có ca');
    assert(res.weekLabel.includes('Tuần 48'), 'Tuần hiện tại phải là Tuần 48');
});

it('3.8. API saveShiftAssignment chặn trùng ca hoặc phân ca 2 chi nhánh cùng ngày', async () => {
    // NV-005 is already in HCM-01 on 2026-11-30 MORNING
    let conflictCaught = false;
    try {
        // Attempt to assign NV-005 to branch 2 (HCM-02) on same date 2026-11-30
        await ReveAdminAPI.saveShiftAssignment({
            branchId: 2,
            date: '2026-11-30',
            shiftCode: 'AFTERNOON',
            headcount: 2,
            staffIds: [5] // NV-005 id = 5
        });
    } catch (e) {
        conflictCaught = true;
        assert(e.message.includes('chi nhánh khác') || e.message.includes('Xung đột'), `Thông báo lỗi phải rõ xung đột, thực tế: ${e.message}`);
    }
    assert(conflictCaught, 'Phải phát hiện xung đột phân ca tại 2 chi nhánh khác nhau cùng ngày');
});

it('3.9. API adjustAttendance có audit log và cập nhật số giờ thực tế', async () => {
    const attList = await ReveAdminAPI.getAttendanceLogs();
    assert(attList.records.length > 0, 'Phải có bản ghi chấm công');
    const target = attList.records[0];

    const adjusted = await ReveAdminAPI.adjustAttendance({
        id: target.id,
        clockIn: '06:30',
        clockOut: '15:00',
        status: 'COMPLETED',
        reason: 'Quản lý xác nhận nhân viên có mặt đúng giờ, máy vân tay mất kết nối',
        performer: 'Quản Trị Viên (Super Admin)'
    });

    assert.strictEqual(adjusted.status, 'COMPLETED', 'Trạng thái sau điều chỉnh phải là COMPLETED');
    assert.strictEqual(adjusted.actual_hours, 8.5, 'Số giờ làm thực tế phải được tính lại là 8.5h');
    assert(adjusted.audit_logs && adjusted.audit_logs.length > 0, 'Phải có lịch sử kiểm toán audit_logs');
    assert.strictEqual(adjusted.audit_logs[0].performer, 'Quản Trị Viên (Super Admin)');
});

it('3.10. API exportEmployeesExcel hỗ trợ cả 3 bảng: staff, shifts, attendance', async () => {
    const resStaff = await ReveAdminAPI.exportEmployeesExcel('staff');
    assert(resStaff.fileName.includes('danh_sach_nhan_su'), 'Tên file staff phải chuẩn');

    const resShifts = await ReveAdminAPI.exportEmployeesExcel('shifts');
    assert(resShifts.fileName.includes('lich_phan_ca'), 'Tên file shifts phải chuẩn');

    const resAtt = await ReveAdminAPI.exportEmployeesExcel('attendance');
    assert(resAtt.fileName.includes('bang_cham_cong'), 'Tên file attendance phải chuẩn');
});

console.log('\n================================================================');
console.log(`TEST SUMMARY: ${passCount} / ${totalTests} PASSED (${Math.round((passCount / totalTests) * 100)}%)`);
console.log('================================================================\n');

if (passCount !== totalTests) {
    process.exit(1);
}
