# -*- coding: utf-8 -*-
"""
update_admin_api_workforce.py
Updates frontend/admin/admin-api.js with complete FE-05J APIs.
"""

import sys

with open('frontend/admin/admin-api.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add ATTENDANCE to STORAGE_KEYS if not present
if "ATTENDANCE: 'reve_attendance'" not in content:
    target_sk = "WORK_SHIFTS: 'reve_work_shifts',"
    replacement_sk = "WORK_SHIFTS: 'reve_work_shifts',\n        ATTENDANCE: 'reve_attendance',"
    content = content.replace(target_sk, replacement_sk, 1)
    print("Added ATTENDANCE to STORAGE_KEYS.")

# 2. Find bounds of workforce methods in admin-api.js
section_start = content.find('// 10. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)')
if section_start == -1:
    section_start = content.find('ensureEmployeesLoaded: async function')

section_end = content.find('// ========================================================')
# Find the next section header after section_start
section_end = content.find('// 9. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC (FE-05M)', section_start)
if section_end == -1:
    section_end = content.find('getSuppliers:', section_start)

if section_start == -1 or section_end == -1:
    print(f"Error finding workforce section bounds: start={section_start}, end={section_end}")
    sys.exit(1)

# Check the closing of the previous section or spacing
new_workforce_api = """        // 10. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)
        // ========================================================
        ensureEmployeesLoaded: async function (forceReload = false) {
            const empStored = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
            const shiftsStored = localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS);
            const attStored = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);

            // Reload if empty, less than 60 employees, or forced
            const needsReload = forceReload || !empStored || !shiftsStored || !attStored ||
                (() => {
                    try {
                        const parsed = JSON.parse(empStored);
                        return !Array.isArray(parsed) || parsed.length < 60;
                    } catch (e) { return true; }
                })();

            if (needsReload) {
                try {
                    const res = await fetch('/admin/data/employees_master.json?v=' + Date.now());
                    if (res.ok) {
                        const data = await res.json();
                        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(data.employees || []));
                        localStorage.setItem(STORAGE_KEYS.WORK_SHIFTS, JSON.stringify(data.shifts || []));
                        localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(data.attendance || []));
                        return data;
                    }
                } catch (e) {
                    console.warn('Lỗi tải employees_master.json từ server:', e);
                }
            }

            return {
                employees: JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]'),
                shifts: JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]'),
                attendance: JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]')
            };
        },

        getEmployees: async function (filters = {}) {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            let employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');

            // Overall KPIs for the entire chain
            const totalChainEmployees = employees.length;
            const totalChainBranchStaff = employees.filter(e => e.role_code !== 'HQ_ADMIN').length;
            const totalChainFullTime = employees.filter(e => e.emp_type_code === 'FULL_TIME').length;
            const totalChainPartTime = employees.filter(e => e.emp_type_code === 'PART_TIME').length;

            // 1. Lọc theo chi nhánh hoặc hội sở
            let branchFiltered = employees;
            if (filters.branchId && filters.branchId !== 'all') {
                if (filters.branchId === 'hq') {
                    branchFiltered = employees.filter(e => e.role_code === 'HQ_ADMIN' || e.branch_id === 'hq' || !e.branch_id);
                } else {
                    const bId = Number(filters.branchId);
                    branchFiltered = employees.filter(e => Number(e.branch_id) === bId);
                }
            }

            // Scope-aware KPIs (Section IV Prompt Requirement)
            const scopeTotal = branchFiltered.length;
            const scopeActive = branchFiltered.filter(e => e.status !== 'Ngừng làm việc' && e.is_active !== false).length;
            const scopeFullTime = branchFiltered.filter(e => e.emp_type_code === 'FULL_TIME').length;
            const scopePartTime = branchFiltered.filter(e => e.emp_type_code === 'PART_TIME').length;

            let resultList = branchFiltered;

            // 2. Lọc theo chức vụ
            if (filters.roleCode && filters.roleCode !== 'all') {
                resultList = resultList.filter(e => e.role_code === filters.roleCode);
            }

            // 3. Lọc theo hình thức làm việc
            if (filters.empType && filters.empType !== 'all') {
                resultList = resultList.filter(e => e.emp_type_code === filters.empType);
            }

            // 4. Lọc theo trạng thái
            if (filters.status && filters.status !== 'all') {
                if (filters.status === 'ACTIVE') {
                    resultList = resultList.filter(e => e.status === 'Đang làm việc' || e.is_active === true);
                } else if (filters.status === 'ON_LEAVE') {
                    resultList = resultList.filter(e => e.status === 'Nghỉ phép');
                } else if (filters.status === 'TERMINATED') {
                    resultList = resultList.filter(e => e.status === 'Ngừng làm việc' || e.is_active === false);
                }
            }

            // 5. Tìm kiếm (Mã NV, Họ tên, SĐT, Email, Chức danh)
            if (filters.search) {
                const q = filters.search.toLowerCase().trim();
                resultList = resultList.filter(e =>
                    (e.code || '').toLowerCase().includes(q) ||
                    (e.name || '').toLowerCase().includes(q) ||
                    (e.phone || '').includes(q) ||
                    (e.email || '').toLowerCase().includes(q) ||
                    (e.job_title || '').toLowerCase().includes(q) ||
                    (e.branch_name || '').toLowerCase().includes(q)
                );
            }

            const total = resultList.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = resultList.slice(start, start + pageSize);

            return {
                data: paginated,
                total,
                page,
                pageSize,
                totalPages,
                totalEmployees: scopeTotal,
                activeEmployees: scopeActive,
                fullTimeCount: scopeFullTime,
                partTimeCount: scopePartTime,
                branchStaff: totalChainBranchStaff,
                chainTotal: totalChainEmployees
            };
        },

        getEmployeeDetail: async function (id, monthFilter = '2026-11') {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            const emp = employees.find(e => Number(e.id) === Number(id) || e.code === String(id));
            if (!emp) throw new Error(`Không tìm thấy nhân viên với mã hoặc ID "${id}".`);

            const attendance = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');
            const shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');

            // Filter attendance logs for this employee
            let empAttLogs = attendance.filter(a =>
                Number(a.employee_id) === Number(emp.id) || a.employee_code === emp.code
            );

            if (monthFilter) {
                empAttLogs = empAttLogs.filter(a => (a.date || '').startsWith(monthFilter));
            }

            // Summary stats for Tab 3 in detail modal
            const totalShiftsAssigned = empAttLogs.length > 0 ? empAttLogs.length : (emp.emp_type_code === 'FULL_TIME' ? 24 : 12);
            const totalShiftsCompleted = empAttLogs.filter(a => a.status === 'COMPLETED').length;
            const totalHoursActual = empAttLogs.reduce((sum, a) => sum + (Number(a.actual_hours) || 0), 0);

            return {
                employee: emp,
                attendanceLogs: empAttLogs,
                shiftStats: {
                    assigned: totalShiftsAssigned,
                    completed: totalShiftsCompleted,
                    hoursActual: totalHoursActual.toFixed(1),
                    scheduledHours: emp.emp_type_code === 'FULL_TIME' ? 176 : 96
                }
            };
        },

        saveEmployee: async function (payload) {
            await simulateNetworkDelay(100);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            let savedEmp = null;

            const roleMap = {
                'HQ_ADMIN': 'Ban Quản Trị Hội Sở',
                'STORE_MANAGER': 'Cửa Hàng Trưởng',
                'SHIFT_LEADER': 'Trưởng Ca Vận Hành',
                'BARISTA': 'Barista Chuyên Nghiệp',
                'CASHIER': 'Thu Ngân & Phục Vụ',
                'WAREHOUSE_STAFF': 'Quản Lý Kho Hàng'
            };

            const branchDisplayMap = {
                1: 'HCM-01: Võ Văn Ngân (Thủ Đức)',
                2: 'HCM-02: Lê Thánh Tôn (Quận 1)',
                3: 'HCM-03: Phan Văn Trị (Gò Vấp)',
                4: 'HN-01: Xuân Thủy (Cầu Giấy)',
                5: 'DN-01: Bạch Đằng (Hải Châu)',
                6: 'HN-02: Tràng Tiền (Hoàn Kiếm)',
                'hq': 'Văn Phòng Hội Sở (Headquarters)'
            };

            const branchCodeMap = {
                1: 'HCM-01', 2: 'HCM-02', 3: 'HCM-03', 4: 'HN-01', 5: 'DN-01', 6: 'HN-02', 'hq': 'HQ'
            };

            // Check duplicate code if adding new or changing code
            const codeToSave = (payload.code || '').trim().toUpperCase();
            if (!codeToSave) throw new Error('Mã nhân viên là bắt buộc.');
            const dupCode = employees.find(e => e.code === codeToSave && Number(e.id) !== Number(payload.id));
            if (dupCode) throw new Error(`Mã nhân viên "${codeToSave}" đã tồn tại trên hệ thống.`);

            if (payload.id) {
                // Cập nhật nhân viên hiện có
                const idx = employees.findIndex(e => Number(e.id) === Number(payload.id));
                if (idx === -1) throw new Error('Không tìm thấy nhân viên để cập nhật.');

                const old = employees[idx];
                const bId = payload.branchId === 'hq' ? 'hq' : Number(payload.branchId);
                const roleCode = payload.roleCode || old.role_code;
                const jobTitle = roleMap[roleCode] || old.job_title;

                // Check if branch or role changed to record assignment history
                let newHistory = old.assignment_history ? [...old.assignment_history] : [];
                if (old.branch_id !== bId || old.role_code !== roleCode) {
                    newHistory.unshift({
                        effective_date: new Date().toISOString().split('T')[0],
                        branch_code: branchCodeMap[bId] || 'CN',
                        branch_name: branchDisplayMap[bId] || 'Chi nhánh',
                        role_title: jobTitle,
                        note: payload.note || 'Điều chuyển nhân sự nội bộ hệ thống'
                    });
                }

                employees[idx] = {
                    ...old,
                    code: codeToSave,
                    name: payload.name || old.name,
                    gender: payload.gender || old.gender || 'Nam',
                    dob: payload.dob || old.dob || '1998-01-01',
                    phone: payload.phone || old.phone,
                    email: payload.email || old.email,
                    role_code: roleCode,
                    job_title: jobTitle,
                    department: bId === 'hq' ? 'Văn Phòng Hội Sở' : 'Vận Hành Cửa Hàng',
                    branch_id: bId,
                    branch_code: branchCodeMap[bId] || 'HQ',
                    branch_name: branchDisplayMap[bId] || old.branch_name,
                    emp_type_code: payload.empTypeCode || old.emp_type_code,
                    employment_type: payload.empTypeCode === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)',
                    hourly_wage: Number(payload.hourlyWage || old.hourly_wage || 38000),
                    hire_date: payload.hireDate || old.hire_date,
                    status: payload.status === 'ACTIVE' ? 'Đang làm việc' : (payload.status === 'ON_LEAVE' ? 'Nghỉ phép' : 'Ngừng làm việc'),
                    is_active: payload.status === 'ACTIVE',
                    assignment_history: newHistory,
                    note: payload.note || old.note,
                    updated_at: new Date().toISOString()
                };
                savedEmp = employees[idx];
            } else {
                // Thêm mới nhân viên
                const newId = employees.length > 0 ? (Math.max(...employees.map(e => Number(e.id) || 0)) + 1) : 1;
                const bId = payload.branchId === 'hq' ? 'hq' : Number(payload.branchId || 1);
                const roleCode = payload.roleCode || 'BARISTA';
                const jobTitle = roleMap[roleCode] || 'Barista Chuyên Nghiệp';
                const hireDate = payload.hireDate || new Date().toISOString().split('T')[0];

                savedEmp = {
                    id: newId,
                    code: codeToSave,
                    name: payload.name,
                    gender: payload.gender || 'Nam',
                    dob: payload.dob || '1999-01-01',
                    phone: payload.phone,
                    email: payload.email,
                    role_code: roleCode,
                    job_title: jobTitle,
                    department: bId === 'hq' ? 'Văn Phòng Hội Sở' : 'Vận Hành Cửa Hàng',
                    branch_id: bId,
                    branch_code: branchCodeMap[bId] || 'HQ',
                    branch_name: branchDisplayMap[bId] || 'Chi nhánh ' + bId,
                    emp_type_code: payload.empTypeCode || 'FULL_TIME',
                    employment_type: payload.empTypeCode === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)',
                    hourly_wage: Number(payload.hourlyWage || 38000),
                    monthly_hours_est: payload.empTypeCode === 'FULL_TIME' ? 176 : 96,
                    hire_date: hireDate,
                    status: payload.status === 'ACTIVE' ? 'Đang làm việc' : (payload.status === 'ON_LEAVE' ? 'Nghỉ phép' : 'Ngừng làm việc'),
                    is_active: payload.status === 'ACTIVE',
                    rating: 4.8,
                    ontime_rate: 98.5,
                    direct_manager: bId === 'hq' ? 'NV-001: Nguyễn Hoàng Long (CEO)' : 'Quản Lý Cửa Hàng Chi Nhánh',
                    assignment_history: [
                        {
                            effective_date: hireDate,
                            branch_code: branchCodeMap[bId] || 'CN',
                            branch_name: branchDisplayMap[bId] || 'Chi nhánh',
                            role_title: jobTitle,
                            note: payload.note || 'Tuyển dụng mới gia nhập chuỗi Rêve'
                        }
                    ],
                    performance: {
                        completed_shifts: 0,
                        hours_worked: 0,
                        pos_orders_handled: null,
                        pos_revenue_handled: null,
                        shift_reliability: '100%'
                    },
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                employees.push(savedEmp);
            }

            localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));

            this.logActivity({
                actionType: payload.id ? 'UPDATE_EMPLOYEE' : 'CREATE_EMPLOYEE',
                actionDesc: `${payload.id ? 'Cập nhật' : 'Thêm mới'} nhân sự "${savedEmp.name}" (${savedEmp.code})`,
                targetType: 'EMPLOYEE',
                targetId: savedEmp.code,
                result: 'SUCCESS'
            });

            return savedEmp;
        },

        terminateEmployee: async function (id, reason = 'Thôi việc theo nguyện vọng cá nhân') {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            const idx = employees.findIndex(e => Number(e.id) === Number(id) || e.code === String(id));
            if (idx === -1) throw new Error('Không tìm thấy nhân viên.');

            const emp = employees[idx];

            // Safety checks (Section XI Prompt Requirements)
            const shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');
            const futureShifts = shifts.filter(s =>
                s.date >= new Date().toISOString().split('T')[0] &&
                s.assigned_staff && s.assigned_staff.some(st => Number(st.id) === Number(emp.id) || st.code === emp.code)
            );

            const isStoreManager = emp.role_code === 'STORE_MANAGER';

            // Mark status as 'Ngừng làm việc' without deleting historical records
            emp.status = 'Ngừng làm việc';
            emp.is_active = false;
            emp.termination_date = new Date().toISOString().split('T')[0];
            emp.termination_reason = reason;

            if (emp.assignment_history) {
                emp.assignment_history.unshift({
                    effective_date: emp.termination_date,
                    branch_code: emp.branch_code || 'CN',
                    branch_name: emp.branch_name || 'Chi nhánh',
                    role_title: emp.job_title,
                    note: `Ngừng làm việc: ${reason}`
                });
            }

            employees[idx] = emp;
            localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));

            this.logActivity({
                actionType: 'TERMINATE_EMPLOYEE',
                actionDesc: `Chuyển trạng thái nhân sự "${emp.name}" (${emp.code}) sang "Ngừng làm việc"`,
                targetType: 'EMPLOYEE',
                targetId: emp.code,
                result: 'SUCCESS',
                metadata: { reason, futureShiftsCount: futureShifts.length, isStoreManager }
            });

            return {
                success: true,
                employee: emp,
                futureShiftsCount: futureShifts.length,
                isStoreManager
            };
        },

        // ========================================================
        // TAB 2: PHÂN CA LÀM VIỆC (LỊCH TUẦN)
        // ========================================================
        getWorkShifts: async function (filters = {}) {
            await simulateNetworkDelay(50);
            await this.ensureEmployeesLoaded();

            let shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');

            // 1. Lọc theo chi nhánh
            if (filters.branchId && filters.branchId !== 'all') {
                const bId = Number(filters.branchId);
                shifts = shifts.filter(s => Number(s.branch_id) === bId);
            }

            // 2. Lọc theo ca làm việc (MORNING, AFTERNOON, EVENING)
            if (filters.shiftCode && filters.shiftCode !== 'all') {
                shifts = shifts.filter(s => s.shift_code === filters.shiftCode);
            }

            // 3. Lọc theo nhân viên
            if (filters.staffSearch) {
                const q = filters.staffSearch.toLowerCase().trim();
                shifts = shifts.filter(s =>
                    s.assigned_staff && s.assigned_staff.some(st =>
                        (st.name || '').toLowerCase().includes(q) ||
                        (st.code || '').toLowerCase().includes(q)
                    )
                );
            }

            // Shift KPIs
            const totalShifts = shifts.length;
            const morningShifts = shifts.filter(s => s.shift_code === 'MORNING').length;
            const afternoonShifts = shifts.filter(s => s.shift_code === 'AFTERNOON').length;
            const eveningShifts = shifts.filter(s => s.shift_code === 'EVENING').length;

            return {
                shifts,
                totalShifts,
                morningShifts,
                afternoonShifts,
                eveningShifts,
                weekLabel: filters.weekOffset === -1
                    ? 'Tuần 47 (17/11/2026 - 23/11/2026)'
                    : (filters.weekOffset === 1
                        ? 'Tuần 49 (01/12/2026 - 07/12/2026)'
                        : 'Tuần 48 (24/11/2026 - 30/11/2026)')
            };
        },

        saveShiftAssignment: async function (payload) {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            let shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');
            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');

            const bId = Number(payload.branchId);
            const dateStr = payload.date;
            const shiftCode = payload.shiftCode;
            const staffIds = payload.staffIds || [];

            if (staffIds.length === 0) {
                throw new Error('Vui lòng chọn ít nhất một nhân sự phân công vào ca.');
            }

            // Conflict Validation (Section VII Prompt Requirements):
            // 1. Staff is inactive ("Ngừng làm việc")
            // 2. Staff is already assigned to an overlapping shift on same date
            // 3. Staff is assigned simultaneously to another branch on same date
            for (const sId of staffIds) {
                const emp = employees.find(e => Number(e.id) === Number(sId));
                if (!emp) continue;

                if (emp.status === 'Ngừng làm việc' || emp.is_active === false) {
                    throw new Error(`Nhân viên "${emp.name}" (${emp.code}) đã ngừng làm việc, không thể phân ca.`);
                }

                // Check other shifts on same date for this employee
                const conflictingShifts = shifts.filter(s =>
                    s.date === dateStr &&
                    Number(s.id) !== Number(payload.id) &&
                    s.assigned_staff && s.assigned_staff.some(st => Number(st.id) === Number(sId))
                );

                for (const cs of conflictingShifts) {
                    if (Number(cs.branch_id) !== bId) {
                        throw new Error(`Xung đột ca: Nhân viên "${emp.name}" (${emp.code}) đã được phân ca tại chi nhánh khác (${cs.branch_name}) vào ngày ${dateStr}.`);
                    }
                    if (cs.shift_code === shiftCode) {
                        throw new Error(`Trùng ca: Nhân viên "${emp.name}" (${emp.code}) đã có lịch trong cùng ca ${cs.shift_name} ngày ${dateStr}.`);
                    }
                }
            }

            const shiftNameMap = {
                'MORNING': { name: 'Ca Sáng (06:30 - 15:00)', start: '06:30', end: '15:00' },
                'AFTERNOON': { name: 'Ca Chiều (11:30 - 18:30)', start: '11:30', end: '18:30' },
                'EVENING': { name: 'Ca Tối (14:30 - 23:00)', start: '14:30', end: '23:00' }
            };

            const branchDisplayMap = {
                1: 'HCM-01: Võ Văn Ngân (Thủ Đức)',
                2: 'HCM-02: Lê Thánh Tôn (Quận 1)',
                3: 'HCM-03: Phan Văn Trị (Gò Vấp)',
                4: 'HN-01: Xuân Thủy (Cầu Giấy)',
                5: 'DN-01: Bạch Đằng (Hải Châu)',
                6: 'HN-02: Tràng Tiền (Hoàn Kiếm)'
            };

            const assignedStaffObjs = staffIds.map(sId => {
                const emp = employees.find(e => Number(e.id) === Number(sId));
                return {
                    id: emp.id,
                    code: emp.code,
                    name: emp.name,
                    role: emp.job_title
                };
            });

            const shiftMeta = shiftNameMap[shiftCode] || { name: 'Ca làm việc', start: '07:00', end: '15:00' };

            let savedShift = null;
            if (payload.id) {
                const idx = shifts.findIndex(s => Number(s.id) === Number(payload.id));
                if (idx !== -1) {
                    shifts[idx] = {
                        ...shifts[idx],
                        branch_id: bId,
                        branch_name: branchDisplayMap[bId] || shifts[idx].branch_name,
                        date: dateStr,
                        shift_code: shiftCode,
                        shift_name: shiftMeta.name,
                        start_time: shiftMeta.start,
                        end_time: shiftMeta.end,
                        headcount_target: Number(payload.headcount || staffIds.length),
                        headcount_actual: staffIds.length,
                        assigned_staff: assignedStaffObjs
                    };
                    savedShift = shifts[idx];
                }
            } else {
                const newId = shifts.length > 0 ? (Math.max(...shifts.map(s => Number(s.id) || 0)) + 1) : 20001;
                savedShift = {
                    id: newId,
                    branch_id: bId,
                    branch_code: `REV-CN${bId}`,
                    branch_name: branchDisplayMap[bId] || 'Chi nhánh ' + bId,
                    date: dateStr,
                    shift_code: shiftCode,
                    shift_name: shiftMeta.name,
                    start_time: shiftMeta.start,
                    end_time: shiftMeta.end,
                    status: 'ACTIVE',
                    headcount_target: Number(payload.headcount || staffIds.length),
                    headcount_actual: staffIds.length,
                    assigned_staff: assignedStaffObjs
                };
                shifts.push(savedShift);
            }

            localStorage.setItem(STORAGE_KEYS.WORK_SHIFTS, JSON.stringify(shifts));

            this.logActivity({
                actionType: payload.id ? 'UPDATE_SHIFT' : 'ASSIGN_SHIFT',
                actionDesc: `Phân công ca ${savedShift.shift_name} ngày ${savedShift.date} tại ${savedShift.branch_name} (${savedShift.assigned_staff.length} nhân sự)`,
                targetType: 'WORK_SHIFT',
                targetId: String(savedShift.id),
                result: 'SUCCESS'
            });

            return savedShift;
        },

        // ========================================================
        // TAB 3: CHẤM CÔNG (ATTENDANCE) & ĐIỀU CHỈNH
        // ========================================================
        getAttendanceLogs: async function (filters = {}) {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            let records = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');

            // 1. Lọc theo chi nhánh
            if (filters.branchId && filters.branchId !== 'all') {
                const bId = Number(filters.branchId);
                records = records.filter(r => Number(r.branch_id) === bId);
            }

            // 2. Lọc theo trạng thái chấm công
            if (filters.status && filters.status !== 'all') {
                records = records.filter(r => r.status === filters.status);
            }

            // 3. Lọc theo ngày
            if (filters.date && filters.date !== 'all') {
                records = records.filter(r => r.date === filters.date);
            }

            // 4. Tìm kiếm (Mã, Tên)
            if (filters.search) {
                const q = filters.search.toLowerCase().trim();
                records = records.filter(r =>
                    (r.employee_name || '').toLowerCase().includes(q) ||
                    (r.employee_code || '').toLowerCase().includes(q)
                );
            }

            // 4 KPIs (Section VIII Prompt Requirements)
            const totalAssigned = records.length;
            const completed = records.filter(r => r.status === 'COMPLETED').length;
            const totalActualHours = records.reduce((sum, r) => sum + (Number(r.actual_hours) || 0), 0);
            const anomalies = records.filter(r => ['LATE', 'EARLY_LEAVE', 'MISSING_CLOCK_OUT', 'ABSENT'].includes(r.status)).length;

            return {
                records,
                totalAssigned,
                completed,
                totalActualHours: totalActualHours.toFixed(1),
                anomalies
            };
        },

        adjustAttendance: async function (payload) {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            let records = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');
            const idx = records.findIndex(r => Number(r.id) === Number(payload.id));
            if (idx === -1) throw new Error('Không tìm thấy bản ghi chấm công để điều chỉnh.');

            const reason = (payload.reason || '').trim();
            if (!reason) {
                throw new Error('Lý do điều chỉnh chấm công là bắt buộc (theo quy chuẩn kiểm toán nhân sự).');
            }

            const rec = records[idx];
            const beforeVal = {
                clock_in: rec.clock_in,
                clock_out: rec.clock_out,
                status: rec.status,
                actual_hours: rec.actual_hours
            };

            const newIn = payload.clockIn || rec.clock_in;
            const newOut = payload.clockOut || rec.clock_out;
            const newStatus = payload.status || 'COMPLETED';

            // Calculate actual hours
            let calculatedHours = rec.scheduled_hours || 8.0;
            if (newIn && newOut && newIn !== '—' && newOut !== '—') {
                try {
                    const [inH, inM] = newIn.split(':').map(Number);
                    const [outH, outM] = newOut.split(':').map(Number);
                    let diffMinutes = (outH * 60 + outM) - (inH * 60 + inM);
                    if (diffMinutes < 0) diffMinutes += 24 * 60; // Ca qua ngày
                    calculatedHours = Number((diffMinutes / 60).toFixed(2));
                } catch (e) { }
            }

            const statusLabelMap = {
                'COMPLETED': 'Đã hoàn thành',
                'LATE': 'Đi muộn',
                'EARLY_LEAVE': 'Về sớm',
                'MISSING_CLOCK_OUT': 'Thiếu giờ ra',
                'ABSENT': 'Vắng mặt có phép'
            };

            // Audit log entry (Section VIII Prompt Requirements: có lý do, giá trị trước/sau, người thực hiện, thời gian)
            const auditEntry = {
                timestamp: new Date().toISOString(),
                performer: payload.performer || 'Quản Trị Viên (Super Admin)',
                reason: reason,
                before: beforeVal,
                after: {
                    clock_in: newIn,
                    clock_out: newOut,
                    status: newStatus,
                    actual_hours: calculatedHours
                }
            };

            rec.clock_in = newIn;
            rec.clock_out = newOut;
            rec.status = newStatus;
            rec.status_label = statusLabelMap[newStatus] || newStatus;
            rec.actual_hours = calculatedHours;
            rec.note = `Điều chỉnh bởi ${auditEntry.performer}: ${reason}`;

            if (!rec.audit_logs) rec.audit_logs = [];
            rec.audit_logs.unshift(auditEntry);

            records[idx] = rec;
            localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));

            this.logActivity({
                actionType: 'ADJUST_ATTENDANCE',
                actionDesc: `Điều chỉnh chấm công nhân sự "${rec.employee_name}" (${rec.employee_code}) ngày ${rec.date}: ${reason}`,
                targetType: 'ATTENDANCE_LOG',
                targetId: String(rec.id),
                result: 'SUCCESS',
                metadata: { before: beforeVal, after: auditEntry.after, reason }
            });

            return rec;
        },

        // ========================================================
        // EXCEL EXPORTS (DANH SÁCH NHÂN SỰ, LỊCH CA, BẢNG CHẤM CÔNG)
        // ========================================================
        exportEmployeesExcel: async function (activeTab = 'staff') {
            await simulateNetworkDelay(120);

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            const todayStr = new Date().toISOString().split('T')[0];
            let fileName = '';

            if (activeTab === 'shifts') {
                // Xuất Lịch Phân Ca
                const { shifts, weekLabel } = await this.getWorkShifts();
                const sheet = workbook.addWorksheet('Lịch Phân Ca');

                sheet.mergeCells('A1:G1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = `LỊCH PHÂN CA LÀM VIỆC CHUỖI RÊVE CAFÉ & TEA - ${weekLabel.toUpperCase()}`;
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Ngày Làm Việc', 'Chi Nhánh', 'Ca Làm Việc', 'Khung Giờ', 'Nhân Sự Phân Công', 'Trạng Thái'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                shifts.forEach((s, idx) => {
                    const staffNames = (s.assigned_staff || []).map(st => `${st.name} (${st.role})`).join('; ');
                    const r = sheet.addRow([
                        idx + 1,
                        s.date,
                        s.branch_name,
                        s.shift_name,
                        `${s.start_time} - ${s.end_time}`,
                        staffNames,
                        s.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Đang áp dụng'
                    ]);
                    r.alignment = { vertical: 'middle' };
                    r.getCell(1).alignment = { horizontal: 'center' };
                    r.getCell(2).alignment = { horizontal: 'center' };
                    r.getCell(5).alignment = { horizontal: 'center' };
                    r.getCell(7).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 14 }, { width: 28 }, { width: 24 }, { width: 18 }, { width: 45 }, { width: 16 }
                ];

                fileName = `reve_lich_phan_ca_${todayStr}.xlsx`;

            } else if (activeTab === 'attendance') {
                // Xuất Bảng Chấm Công
                const { records } = await this.getAttendanceLogs();
                const sheet = workbook.addWorksheet('Bảng Chấm Công');

                sheet.mergeCells('A1:I1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = `BẢNG CHẤM CÔNG NHÂN SỰ CHUỖI RÊVE CAFÉ & TEA (THÁNG 11/2026)`;
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Mã NV', 'Họ Và Tên', 'Chi Nhánh', 'Ngày', 'Ca Làm Việc', 'Giờ Vào', 'Giờ Ra', 'Giờ Thực Tế', 'Trạng Thái', 'Ghi Chú'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                records.forEach((r, idx) => {
                    const row = sheet.addRow([
                        idx + 1,
                        r.employee_code,
                        r.employee_name,
                        r.branch_name,
                        r.date,
                        r.shift_name,
                        r.clock_in,
                        r.clock_out,
                        Number(r.actual_hours || 0),
                        r.status_label || r.status,
                        r.note || ''
                    ]);
                    row.alignment = { vertical: 'middle' };
                    row.getCell(1).alignment = { horizontal: 'center' };
                    row.getCell(2).alignment = { horizontal: 'center' };
                    row.getCell(5).alignment = { horizontal: 'center' };
                    row.getCell(7).alignment = { horizontal: 'center' };
                    row.getCell(8).alignment = { horizontal: 'center' };
                    row.getCell(9).alignment = { horizontal: 'right' };
                    row.getCell(10).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 12 }, { width: 22 }, { width: 26 }, { width: 14 }, { width: 22 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 18 }, { width: 35 }
                ];

                fileName = `reve_bang_cham_cong_${todayStr}.xlsx`;

            } else {
                // Xuất Danh Sách Nhân Sự
                const { data } = await this.getEmployees({ page: 1, pageSize: 200 });
                const sheet = workbook.addWorksheet('Danh Sách Nhân Sự');

                sheet.mergeCells('A1:J1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = 'DANH SÁCH NHÂN SỰ CHUỖI RÊVE CAFÉ & TEA (60 NHÂN SỰ GỐC)';
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Mã NV', 'Họ Và Tên', 'Giới Tính', 'Chức Danh & Vị Trí', 'Chi Nhánh Làm Việc', 'Hình Thức', 'Ngày Vào Làm', 'Đánh Giá', 'Trạng Thái'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                data.forEach((e, idx) => {
                    const row = sheet.addRow([
                        idx + 1,
                        e.code,
                        e.name,
                        e.gender || 'Nam',
                        e.job_title,
                        e.branch_name,
                        e.emp_type_code === 'FULL_TIME' ? 'Full-Time' : 'Part-Time',
                        e.hire_date || '',
                        `${e.rating || 4.8}★`,
                        e.status
                    ]);
                    row.alignment = { vertical: 'middle' };
                    row.getCell(1).alignment = { horizontal: 'center' };
                    row.getCell(2).alignment = { horizontal: 'center' };
                    row.getCell(4).alignment = { horizontal: 'center' };
                    row.getCell(7).alignment = { horizontal: 'center' };
                    row.getCell(8).alignment = { horizontal: 'center' };
                    row.getCell(9).alignment = { horizontal: 'center' };
                    row.getCell(10).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 12 }, { width: 22 }, { width: 12 }, { width: 26 }, { width: 28 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 16 }
                ];

                fileName = `reve_danh_sach_nhan_su_${todayStr}.xlsx`;
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            this.logActivity({
                actionType: 'EXPORT_EXCEL_EMPLOYEES',
                actionDesc: `Xuất file Excel "${fileName}" loại "${activeTab}"`,
                targetType: 'REPORT',
                result: 'SUCCESS',
                metadata: { fileName, activeTab }
            });

            return { fileName };
        },

"""

content = content[:section_start] + new_workforce_api + content[section_end:]

with open('frontend/admin/admin-api.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated frontend/admin/admin-api.js successfully!")
