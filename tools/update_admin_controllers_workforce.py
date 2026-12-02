# -*- coding: utf-8 -*-
"""
update_admin_controllers_workforce.py
Replaces the employee controllers in frontend/admin/admin.js with complete FE-05J implementations.
"""

import sys

with open('frontend/admin/admin.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Find the bounds of Section 6J in admin.js
section_start = content.find('// 6J. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)')
if section_start == -1:
    section_start = content.find('async function loadEmployeesView()')

section_end = content.find('// 6L. BẢNG GIÁ ĐA THỊ TRƯỜNG & ĐA KÊNH (FE-05L)', section_start)
if section_end == -1:
    section_end = content.find('async function loadPricingView()', section_start)

if section_start == -1 or section_end == -1:
    print(f"Error finding workforce section bounds: start={section_start}, end={section_end}")
    sys.exit(1)

new_controllers = """    // 6J. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)
    // ========================================================
    async function loadEmployeesView() {
        try {
            const activeTab = state.employeeActiveTab || 'staff';
            switchEmployeeTab(activeTab);

            if (activeTab === 'staff') {
                await loadStaffTable();
            } else if (activeTab === 'shifts') {
                await loadShiftsTable();
            } else if (activeTab === 'attendance') {
                await loadAttendanceTable();
            }
        } catch (e) {
            console.error('Lỗi tải nhân sự:', e);
            showToast('Lỗi tải nhân sự: ' + e.message, 'error');
        }
    }

    function switchEmployeeTab(tabKey) {
        state.employeeActiveTab = tabKey;

        document.querySelectorAll('[data-emp-tab]').forEach(btn => {
            if (btn.getAttribute('data-emp-tab') === tabKey) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        const contents = {
            staff: document.getElementById('empTabContent-staff'),
            shifts: document.getElementById('empTabContent-shifts'),
            attendance: document.getElementById('empTabContent-attendance')
        };

        Object.keys(contents).forEach(k => {
            if (contents[k]) {
                if (k === tabKey) {
                    contents[k].style.display = 'block';
                    contents[k].classList.add('active');
                } else {
                    contents[k].style.display = 'none';
                    contents[k].classList.remove('active');
                }
            }
        });

        if (tabKey === 'staff') {
            loadStaffTable();
        } else if (tabKey === 'shifts') {
            loadShiftsTable();
        } else if (tabKey === 'attendance') {
            loadAttendanceTable();
        }
    }

    // TAB 1: DANH SÁCH NHÂN VIÊN
    async function loadStaffTable() {
        try {
            const search = document.getElementById('searchEmployeeInput')?.value || '';
            const branchId = document.getElementById('filterEmployeeBranch')?.value || 'all';
            const roleCode = document.getElementById('filterEmployeeRole')?.value || 'all';
            const empType = document.getElementById('filterEmployeeType')?.value || 'all';
            const status = document.getElementById('filterEmployeeStatus')?.value || 'all';
            const page = state.employeePage || 1;

            const res = await ReveAdminAPI.getEmployees({ search, branchId, roleCode, empType, status, page, pageSize: 10 });

            // 4 KPI Cards (Scope-aware according to Section IV)
            setElText('kpiEmpTotal', String(res.totalEmployees || 60));
            setElText('kpiEmpActive', String(res.activeEmployees || 60));
            setElText('kpiEmpFullTime', String(res.fullTimeCount || 46));
            setElText('kpiEmpPartTime', String(res.partTimeCount || 14));

            const subText = branchId === 'all'
                ? '56 Cửa hàng + 4 Hội sở'
                : (branchId === 'hq' ? 'Trụ sở điều hành Rêve' : `Nhân sự cơ sở ${res.data[0]?.branch_name?.split(':')[0] || ''}`);
            setElText('kpiEmpTotalSub', subText);

            setElText('empFilterCountLabel', `Hiển thị ${res.data.length} / ${res.total} nhân sự`);
            setElText('badgeTotalStaff', String(res.chainTotal || 60));

            renderEmployeesTable(res.data);
            renderEmployeesPagination(res);
        } catch (e) {
            console.error('Lỗi tải danh sách nhân viên:', e);
        }
    }

    function renderEmployeesTable(employees) {
        const tbody = document.getElementById('employeesTableBody');
        if (!tbody) return;

        if (!employees || employees.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="table-empty-state"><i class="fa-solid fa-users empty-icon"></i><p>Không tìm thấy nhân viên nào phù hợp với bộ lọc.</p></td></tr>`;
            return;
        }

        tbody.innerHTML = employees.map(e => {
            let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đang làm việc</span>';
            if (e.status === 'Nghỉ phép') {
                statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-pause"></i> Nghỉ phép</span>';
            } else if (e.status === 'Ngừng làm việc' || e.is_active === false) {
                statusBadge = '<span class="badge-status badge-danger" style="background-color: #FFEBEE; color: #C62828;"><i class="fa-solid fa-user-xmark"></i> Ngừng việc</span>';
            }

            const hireDateFormatted = e.hire_date ? new Date(e.hire_date).toLocaleDateString('vi-VN') : '—';
            const genderBadge = e.gender === 'Nữ'
                ? '<span style="font-size: 11px; color: #E91E63; background-color: #FCE4EC; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Nữ</span>'
                : '<span style="font-size: 11px; color: #1976D2; background-color: #E3F2FD; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Nam</span>';

            return `
                <tr>
                    <td><strong style="font-family: var(--font-mono, monospace); color: #1565C0;">${escapeHtml(e.code)}</strong></td>
                    <td>
                        <div style="font-weight: 700; color: var(--color-text, #2C1810); display: flex; align-items: center;">
                            <span>${escapeHtml(e.name)}</span>
                            ${genderBadge}
                        </div>
                        <small style="color: var(--color-text-subtle, #7A6E65); display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                            <span><i class="fa-solid fa-phone" style="font-size: 10px; color: #1565C0;"></i> ${escapeHtml(e.phone)}</span>
                            <span><i class="fa-solid fa-envelope" style="font-size: 10px; color: #7A6E65;"></i> ${escapeHtml(e.email)}</span>
                        </small>
                    </td>
                    <td>
                        <div style="font-weight: 600; color: var(--color-text, #2C1810);">${escapeHtml(e.job_title)}</div>
                        <small style="color: var(--color-text-subtle, #7A6E65); font-size: 11px;">${escapeHtml(e.department || 'Vận Hành Cửa Hàng')}</small>
                    </td>
                    <td>
                        <span style="font-size: 12.5px; font-weight: 500; color: var(--color-text, #2C1810);">${escapeHtml(e.branch_name)}</span>
                    </td>
                    <td style="text-align: center;">
                        <span class="tab-badge-pill" style="font-size: 11px; ${e.emp_type_code === 'FULL_TIME' ? 'background-color: #EDE7F6; color: #512DA8;' : 'background-color: #FFF3E0; color: #F57C00;'}">
                            ${e.emp_type_code === 'FULL_TIME' ? 'Full-Time' : 'Part-Time'}
                        </span>
                    </td>
                    <td style="text-align: center; font-size: 12px; color: var(--color-text-subtle, #7A6E65);">${hireDateFormatted}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="text-align: right; white-space: nowrap;">
                        <button type="button" class="btn-icon" title="Xem hồ sơ chi tiết (4 tab)" onclick="ReveAdminApp.openEmployeeDetailModal(${e.id})">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Chỉnh sửa thông tin nhân viên" onclick="ReveAdminApp.openEmployeeModal(${e.id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Ngừng làm việc / Thôi việc" onclick="ReveAdminApp.terminateEmployee(${e.id})" style="color: ${e.status === 'Ngừng làm việc' ? '#B0BEC5' : '#C62828'};">
                            <i class="fa-solid fa-user-slash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderEmployeesPagination(res) {
        const info = document.getElementById('employeesPaginationInfo');
        const buttons = document.getElementById('employeesPaginationButtons');
        if (!info || !buttons) return;

        const start = (res.page - 1) * res.pageSize + 1;
        const end = Math.min(res.page * res.pageSize, res.total);
        info.textContent = res.total > 0 ? `Hiển thị ${start} - ${end} trong tổng số ${res.total} nhân sự` : 'Hiển thị 0 nhân sự';

        if (res.totalPages <= 1) {
            buttons.innerHTML = '';
            return;
        }

        let html = '';
        for (let i = 1; i <= res.totalPages; i++) {
            const active = i === res.page ? 'btn-primary' : 'btn-secondary';
            html += `<button type="button" class="${active}" style="padding: 4px 10px; font-size: 12px;" onclick="ReveAdminApp.setEmployeePage(${i})">${i}</button>`;
        }
        buttons.innerHTML = html;
    }

    function setEmployeePage(p) {
        state.employeePage = p;
        loadStaffTable();
    }

    function onEmployeeSearchInput(val) {
        state.employeePage = 1;
        loadStaffTable();
    }

    function onEmployeeFilterChange() {
        state.employeePage = 1;
        loadStaffTable();
    }

    function resetEmployeeFilters() {
        const s = document.getElementById('searchEmployeeInput');
        const b = document.getElementById('filterEmployeeBranch');
        const r = document.getElementById('filterEmployeeRole');
        const t = document.getElementById('filterEmployeeType');
        const st = document.getElementById('filterEmployeeStatus');
        if (s) s.value = '';
        if (b) b.value = 'all';
        if (r) r.value = 'all';
        if (t) t.value = 'all';
        if (st) st.value = 'all';
        state.employeePage = 1;
        loadStaffTable();
    }

    // MODAL XEM CHI TIẾT (4 TABS)
    async function openEmployeeDetailModal(empId) {
        try {
            state.currentDetailEmployeeId = empId;
            const month = document.getElementById('empDetailMonthFilter')?.value || '2026-11';
            const { employee: e, attendanceLogs, shiftStats } = await ReveAdminAPI.getEmployeeDetail(empId, month);

            setElText('empDetailName', e.name);
            setElText('empDetailCode', `Mã NV: ${e.code} · ${e.department || 'Vận Hành Cửa Hàng'}`);

            const badge = document.getElementById('empDetailStatusBadge');
            if (badge) {
                if (e.status === 'Ngừng làm việc' || e.is_active === false) {
                    badge.className = 'badge-status badge-danger';
                    badge.style.backgroundColor = '#FFEBEE';
                    badge.style.color = '#C62828';
                    badge.textContent = 'Ngừng làm việc';
                } else if (e.status === 'Nghỉ phép') {
                    badge.className = 'badge-status badge-lowstock';
                    badge.textContent = 'Nghỉ phép';
                } else {
                    badge.className = 'badge-status badge-completed';
                    badge.textContent = 'Đang làm việc';
                }
            }

            // Tab 1: Profile
            setElText('empDetailType', e.employment_type);
            setElText('empDetailWage', `${formatCurrency(e.hourly_wage || 38000)}/giờ`);
            setElText('empDetailOntime', `${e.ontime_rate || 98.5}%`);
            setElText('empDetailFullName', e.name);
            setElText('empDetailGender', e.gender || 'Nam');
            setElText('empDetailDob', e.dob ? new Date(e.dob).toLocaleDateString('vi-VN') : '—');
            setElText('empDetailPhone', e.phone || '—');
            setElText('empDetailEmail', e.email || '—');
            setElText('empDetailTitle', e.job_title || '—');
            setElText('empDetailDept', e.department || '—');
            setElText('empDetailBranch', e.branch_name || '—');
            setElText('empDetailHireDate', e.hire_date ? new Date(e.hire_date).toLocaleDateString('vi-VN') : '—');
            setElText('empDetailRating', `${e.rating || 4.8}★ (${e.emp_type_code === 'FULL_TIME' ? 'Đã qua sát hạch nghiệp vụ' : 'Đạt chuẩn vận hành'})`);

            // Tab 2: Assignment
            setElText('empAssignCurrentBranch', e.branch_name || '—');
            setElText('empAssignCurrentRole', e.job_title || '—');
            setElText('empAssignDirectManager', e.direct_manager || 'Quản Lý Cửa Hàng Chi Nhánh');

            const historyBody = document.getElementById('empAssignHistoryBody');
            if (historyBody) {
                const historyList = e.assignment_history && e.assignment_history.length > 0
                    ? e.assignment_history
                    : [{ effective_date: e.hire_date, branch_name: e.branch_name, role_title: e.job_title, note: 'Gia nhập chuỗi Rêve' }];

                historyBody.innerHTML = historyList.map(h => `
                    <tr>
                        <td><strong>${h.effective_date ? new Date(h.effective_date).toLocaleDateString('vi-VN') : '—'}</strong></td>
                        <td>${escapeHtml(h.branch_name || '')}</td>
                        <td><strong>${escapeHtml(h.role_title || '')}</strong></td>
                        <td style="color: var(--color-text-subtle, #7A6E65);">${escapeHtml(h.note || '—')}</td>
                    </tr>
                `).join('');
            }

            // Tab 3: Attendance Logs
            renderEmployeeDetailAttendanceLogs(attendanceLogs, shiftStats);

            // Tab 4: Performance
            const perf = e.performance || {};
            setElText('empPerfCompletedShifts', String(shiftStats.completed || perf.completed_shifts || 24));
            setElText('empPerfHoursWorked', `${shiftStats.hoursActual || perf.hours_worked || 176} h`);
            setElText('empPerfReliability', perf.shift_reliability || `${e.ontime_rate || 98.5}%`);
            setElText('empPerfRating', `${e.rating || 4.8}★`);

            const posSection = document.getElementById('empPerfPosSection');
            const nonPosNotice = document.getElementById('empPerfNonPosNotice');

            if (posSection && nonPosNotice) {
                if (e.role_code === 'CASHIER' || e.role_code === 'STORE_MANAGER') {
                    posSection.style.display = 'block';
                    nonPosNotice.style.display = 'none';
                    setElText('empPerfPosOrders', `${(perf.pos_orders_handled || 2850).toLocaleString('vi-VN')} đơn hàng`);
                    setElText('empPerfPosRevenue', formatCurrency(perf.pos_revenue_handled || 245000000));
                } else {
                    posSection.style.display = 'none';
                    nonPosNotice.style.display = 'block';
                }
            }

            switchEmployeeDetailTab('profile');
            openModal('modalEmployeeDetail');
        } catch (err) {
            showToast('Lỗi mở chi tiết nhân viên: ' + err.message, 'error');
        }
    }

    function switchEmployeeDetailTab(subtabKey) {
        document.querySelectorAll('#modalEmployeeDetail .inv-nav-tab').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.getElementById(`empDetailTabBtn-${subtabKey}`);
        if (activeBtn) activeBtn.classList.add('active');

        document.querySelectorAll('#modalEmployeeDetail .emp-detail-subtab').forEach(tab => {
            tab.style.display = 'none';
            tab.classList.remove('active');
        });

        const activeSubtab = document.getElementById(`empDetailSubtab-${subtabKey}`);
        if (activeSubtab) {
            activeSubtab.style.display = 'block';
            activeSubtab.classList.add('active');
        }
    }

    async function changeEmployeeDetailMonth(month) {
        if (!state.currentDetailEmployeeId) return;
        try {
            const { attendanceLogs, shiftStats } = await ReveAdminAPI.getEmployeeDetail(state.currentDetailEmployeeId, month);
            renderEmployeeDetailAttendanceLogs(attendanceLogs, shiftStats);
        } catch (e) {
            console.error('Lỗi lọc chấm công tháng:', e);
        }
    }

    function renderEmployeeDetailAttendanceLogs(logs, stats) {
        const statsEl = document.getElementById('empDetailAttStats');
        if (statsEl && stats) {
            statsEl.innerHTML = `Ca được phân công: <strong>${stats.assigned}</strong> · Đã hoàn thành: <strong style="color: #2E7D32;">${stats.completed}</strong> · Giờ làm thực tế: <strong style="color: #1565C0;">${stats.hoursActual} h</strong>`;
        }

        const tbody = document.getElementById('empDetailAttendanceLogsBody');
        if (!tbody) return;

        if (!logs || logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="table-empty-state"><p>Không có dữ liệu chấm công cho kỳ đã chọn.</p></td></tr>';
            return;
        }

        tbody.innerHTML = logs.map(l => {
            let statusBadge = '<span class="badge-status badge-completed">Đã hoàn thành</span>';
            if (l.status === 'LATE') {
                statusBadge = '<span class="badge-status badge-lowstock">Đi muộn</span>';
            } else if (l.status === 'EARLY_LEAVE') {
                statusBadge = '<span class="badge-status" style="background-color: #FFF3E0; color: #E65100;">Về sớm</span>';
            } else if (l.status === 'MISSING_CLOCK_OUT') {
                statusBadge = '<span class="badge-status badge-danger">Thiếu giờ ra</span>';
            } else if (l.status === 'ABSENT') {
                statusBadge = '<span class="badge-status badge-danger">Vắng mặt</span>';
            }

            return `
                <tr>
                    <td><strong>${l.date ? new Date(l.date).toLocaleDateString('vi-VN') : '—'}</strong></td>
                    <td>${escapeHtml(l.shift_name || '')}</td>
                    <td style="text-align: center; font-family: var(--font-mono, monospace);">${l.clock_in || '—'}</td>
                    <td style="text-align: center; font-family: var(--font-mono, monospace);">${l.clock_out || '—'}</td>
                    <td style="text-align: right; font-weight: 600;">${Number(l.actual_hours || 0).toFixed(1)} h</td>
                    <td style="text-align: center;">${statusBadge}</td>
                    <td style="font-size: 11.5px; color: var(--color-text-subtle, #7A6E65);">${escapeHtml(l.note || '')}</td>
                </tr>
            `;
        }).join('');
    }

    // THÊM / SỬA HỒ SƠ NHÂN VIÊN
    async function openEmployeeModal(empId = null) {
        try {
            document.getElementById('formEmployee')?.reset();
            const modalTitle = document.getElementById('empFormModalTitle');

            if (empId) {
                if (modalTitle) modalTitle.textContent = 'Chỉnh Sửa Hồ Sơ Nhân Viên';
                const { employee } = await ReveAdminAPI.getEmployeeDetail(empId);

                setInputValue('empFormId', employee.id);
                setInputValue('empFormCode', employee.code);
                setInputValue('empFormName', employee.name);
                setInputValue('empFormGender', employee.gender || 'Nam');
                setInputValue('empFormPhone', employee.phone);
                setInputValue('empFormEmail', employee.email);
                setInputValue('empFormBranch', String(employee.branch_id || '1'));
                setInputValue('empFormRole', employee.role_code || 'BARISTA');
                setInputValue('empFormType', employee.emp_type_code || 'FULL_TIME');
                setInputValue('empFormWage', employee.hourly_wage || 38000);
                setInputValue('empFormHireDate', employee.hire_date || '');
                setInputValue('empFormStatus', employee.status === 'Ngừng làm việc' ? 'TERMINATED' : (employee.status === 'Nghỉ phép' ? 'ON_LEAVE' : 'ACTIVE'));
                setInputValue('empFormNote', employee.note || '');
            } else {
                if (modalTitle) modalTitle.textContent = 'Thêm Mới Nhân Viên Chuỗi Rêve';
                setInputValue('empFormId', '');
                const randSuffix = Math.floor(Math.random() * 900 + 100);
                setInputValue('empFormCode', `NV-0${randSuffix}`);
                setInputValue('empFormGender', 'Nam');
                setInputValue('empFormWage', 38000);
                setInputValue('empFormStatus', 'ACTIVE');
                setInputValue('empFormHireDate', new Date().toISOString().split('T')[0]);
                setInputValue('empFormNote', '');
            }

            openModal('modalEmployeeForm');
        } catch (e) {
            showToast('Lỗi mở form nhân sự: ' + e.message, 'error');
        }
    }

    async function saveEmployee() {
        try {
            const id = document.getElementById('empFormId')?.value;
            const code = document.getElementById('empFormCode')?.value?.trim();
            const name = document.getElementById('empFormName')?.value?.trim();
            const gender = document.getElementById('empFormGender')?.value;
            const phone = document.getElementById('empFormPhone')?.value?.trim();
            const email = document.getElementById('empFormEmail')?.value?.trim();
            const branchId = document.getElementById('empFormBranch')?.value;
            const roleCode = document.getElementById('empFormRole')?.value;
            const empTypeCode = document.getElementById('empFormType')?.value;
            const hourlyWage = Number(document.getElementById('empFormWage')?.value || 38000);
            const hireDate = document.getElementById('empFormHireDate')?.value;
            const status = document.getElementById('empFormStatus')?.value;
            const note = document.getElementById('empFormNote')?.value?.trim();

            if (!name || !phone || !email || !code) {
                showToast('Vui lòng điền đầy đủ các thông tin bắt buộc (*)', 'error');
                return;
            }

            const saved = await ReveAdminAPI.saveEmployee({
                id: id ? Number(id) : null,
                code,
                name,
                gender,
                phone,
                email,
                branchId,
                roleCode,
                empTypeCode,
                hourlyWage,
                hireDate,
                status,
                note
            });

            showToast(`Lưu hồ sơ nhân viên "${saved.name}" (${saved.code}) thành công!`, 'success');
            closeModal('modalEmployeeForm');
            await loadStaffTable();
        } catch (e) {
            showToast('Lỗi lưu nhân sự: ' + e.message, 'error');
        }
    }

    async function terminateEmployee(empId) {
        try {
            const { employee } = await ReveAdminAPI.getEmployeeDetail(empId);
            if (!employee) return;

            if (employee.status === 'Ngừng làm việc') {
                showToast(`Nhân viên "${employee.name}" (${employee.code}) đã ở trạng thái Ngừng làm việc.`, 'info');
                return;
            }

            let confirmMsg = `Bạn có chắc chắn muốn chuyển trạng thái nhân viên "${employee.name}" (${employee.code}) sang "Ngừng làm việc"?\n(Lưu ý: Lịch sử phân ca và chấm công trước đây được bảo toàn nguyên vẹn).`;
            if (employee.role_code === 'STORE_MANAGER') {
                confirmMsg += `\n\nCẢNH BÁO: Nhân sự này đang là Cửa Hàng Trưởng của ${employee.branch_name}. Cần bổ nhiệm người thay thế theo quy định.`;
            }

            if (!confirm(confirmMsg)) return;

            const res = await ReveAdminAPI.terminateEmployee(empId, 'Ngừng làm việc theo quyết định nhân sự');
            showToast(`Đã chuyển trạng thái nhân sự "${res.employee.name}" sang "Ngừng làm việc".`, 'success');
            await loadStaffTable();
        } catch (e) {
            showToast('Lỗi ngừng làm việc: ' + e.message, 'error');
        }
    }

    // TAB 2: PHÂN CA LÀM VIỆC (LỊCH TUẦN)
    async function loadShiftsTable() {
        try {
            const weekOffset = state.shiftWeekOffset || 0;
            const branchId = document.getElementById('filterShiftBranch')?.value || 'all';
            const shiftCode = document.getElementById('filterShiftCode')?.value || 'all';
            const staffSearch = document.getElementById('filterShiftStaff')?.value || '';

            const res = await ReveAdminAPI.getWorkShifts({ weekOffset, branchId, shiftCode, staffSearch });

            // 4 KPI Cards
            setElText('kpiShiftTotalRuns', `${res.totalShifts} ca`);
            setElText('kpiShiftMorning', `${res.morningShifts} ca`);
            setElText('kpiShiftAfternoon', `${res.afternoonShifts} ca`);
            setElText('kpiShiftEvening', `${res.eveningShifts} ca`);

            setElText('shiftWeekDisplayLabel', res.weekLabel || 'Tuần vận hành');

            const tbody = document.getElementById('shiftsTableBody');
            if (!tbody) return;

            if (!res.shifts || res.shifts.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" class="table-empty-state"><p>Không có lịch phân ca nào phù hợp với bộ lọc.</p></td></tr>';
                return;
            }

            tbody.innerHTML = res.shifts.map(s => {
                const staffPills = (s.assigned_staff || []).map(st => `
                    <span class="tab-badge-pill" style="font-size: 11px; margin: 2px; background-color: #F8F6F4; color: var(--color-text, #2C1810); border: 1px solid #E6E1DA;">
                        <strong>${escapeHtml(st.name)}</strong> (${escapeHtml(st.role || '')})
                    </span>
                `).join(' ');

                const dateFormatted = s.date ? new Date(s.date).toLocaleDateString('vi-VN') : '—';
                const statusBadge = s.status === 'COMPLETED'
                    ? '<span class="badge-status badge-completed"><i class="fa-solid fa-check"></i> Đã hoàn thành</span>'
                    : '<span class="badge-status" style="background-color: #E3F2FD; color: #1565C0;"><i class="fa-solid fa-clock"></i> Sắp diễn ra</span>';

                return `
                    <tr>
                        <td><strong>${dateFormatted}</strong></td>
                        <td><span style="font-size: 12.5px; font-weight: 600; color: #1565C0;">${escapeHtml(s.branch_name)}</span></td>
                        <td><strong style="color: var(--color-text, #2C1810);">${escapeHtml(s.shift_name)}</strong></td>
                        <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65); font-family: var(--font-mono, monospace);">${s.start_time} - ${s.end_time}</td>
                        <td style="text-align: center;">
                            <span class="tab-badge-pill" style="background-color: #E8F5E9; color: #2E7D32;">
                                ${s.headcount_actual || (s.assigned_staff?.length || 0)} / ${s.headcount_target || 3} NV
                            </span>
                        </td>
                        <td>
                            <div style="display: flex; flex-wrap: wrap; gap: 4px;">${staffPills || '<span style="color: #C62828;">Chưa có nhân sự</span>'}</div>
                        </td>
                        <td style="text-align: center;">${statusBadge}</td>
                        <td style="text-align: right; white-space: nowrap;">
                            <button type="button" class="btn-icon" title="Chỉnh sửa ca" onclick="ReveAdminApp.openAssignShiftModal(${s.id})">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.error('Lỗi tải lịch ca:', e);
        }
    }

    function changeShiftWeek(delta) {
        if (delta === 0) {
            state.shiftWeekOffset = 0;
        } else {
            state.shiftWeekOffset = Math.max(-1, Math.min(1, (state.shiftWeekOffset || 0) + delta));
        }

        const prevBtn = document.getElementById('btnShiftPrevWeek');
        const currBtn = document.getElementById('btnShiftCurrentWeek');
        const nextBtn = document.getElementById('btnShiftNextWeek');

        if (prevBtn && currBtn && nextBtn) {
            prevBtn.className = state.shiftWeekOffset === -1 ? 'btn-primary' : 'btn-secondary';
            currBtn.className = state.shiftWeekOffset === 0 ? 'btn-primary' : 'btn-secondary';
            nextBtn.className = state.shiftWeekOffset === 1 ? 'btn-primary' : 'btn-secondary';
        }

        loadShiftsTable();
    }

    async function openAssignShiftModal(shiftId = null) {
        try {
            document.getElementById('formAssignShift')?.reset();
            const modalTitle = document.getElementById('assignShiftModalTitle');

            await ReveAdminAPI.ensureEmployeesLoaded();
            const { shifts } = await ReveAdminAPI.getWorkShifts();

            let targetShift = null;
            if (shiftId) {
                targetShift = shifts.find(s => Number(s.id) === Number(shiftId));
            }

            if (targetShift) {
                if (modalTitle) modalTitle.textContent = `Chỉnh Sửa Phân Ca - ${targetShift.shift_name}`;
                setInputValue('assignShiftId', targetShift.id);
                setInputValue('assignShiftBranch', String(targetShift.branch_id || 1));
                setInputValue('assignShiftDate', targetShift.date);
                setInputValue('assignShiftCode', targetShift.shift_code);
                setInputValue('assignShiftHeadcount', targetShift.headcount_target || 3);
            } else {
                if (modalTitle) modalTitle.textContent = 'Phân Ca Làm Việc Mới';
                setInputValue('assignShiftId', '');
                setInputValue('assignShiftBranch', '1');
                setInputValue('assignShiftDate', new Date().toISOString().split('T')[0]);
                setInputValue('assignShiftCode', 'MORNING');
                setInputValue('assignShiftHeadcount', 3);
            }

            await renderAssignShiftStaffCheckboxes(targetShift);
            openModal('modalAssignShift');
        } catch (e) {
            showToast('Lỗi mở form phân ca: ' + e.message, 'error');
        }
    }

    async function onShiftBranchChanged() {
        await renderAssignShiftStaffCheckboxes(null);
    }

    async function renderAssignShiftStaffCheckboxes(targetShift = null) {
        const container = document.getElementById('assignShiftStaffList');
        if (!container) return;

        const branchId = document.getElementById('assignShiftBranch')?.value || 1;
        const res = await ReveAdminAPI.getEmployees({ branchId: branchId, pageSize: 50 });
        const branchStaff = res.data.filter(e => e.status !== 'Ngừng làm việc' && e.is_active !== false);

        if (branchStaff.length === 0) {
            container.innerHTML = '<p style="color: #7A6E65; font-size: 12px; margin: 4px 0;">Không có nhân viên hoạt động tại chi nhánh này.</p>';
            return;
        }

        const selectedIds = targetShift && targetShift.assigned_staff
            ? targetShift.assigned_staff.map(s => Number(s.id))
            : [];

        container.innerHTML = branchStaff.map(emp => {
            const isChecked = selectedIds.includes(Number(emp.id)) ? 'checked' : '';
            return `
                <label style="display: flex; align-items: center; gap: 8px; padding: 4px 0; font-size: 12.5px; cursor: pointer;">
                    <input type="checkbox" name="assignShiftStaffCheck" value="${emp.id}" ${isChecked}>
                    <strong>${escapeHtml(emp.name)}</strong>
                    <span style="color: #1565C0; font-size: 11.5px;">(${emp.code})</span>
                    <span style="color: var(--color-text-subtle, #7A6E65); font-size: 11px;">- ${escapeHtml(emp.job_title)}</span>
                </label>
            `;
        }).join('');
    }

    async function saveShiftAssignment() {
        try {
            const id = document.getElementById('assignShiftId')?.value;
            const branchId = document.getElementById('assignShiftBranch')?.value;
            const date = document.getElementById('assignShiftDate')?.value;
            const shiftCode = document.getElementById('assignShiftCode')?.value;
            const headcount = document.getElementById('assignShiftHeadcount')?.value;

            const checkboxes = document.querySelectorAll('input[name="assignShiftStaffCheck"]:checked');
            const staffIds = Array.from(checkboxes).map(cb => Number(cb.value));

            if (staffIds.length === 0) {
                showToast('Vui lòng chọn ít nhất 1 nhân viên phụ trách ca.', 'error');
                return;
            }

            const saved = await ReveAdminAPI.saveShiftAssignment({
                id: id ? Number(id) : null,
                branchId,
                date,
                shiftCode,
                headcount,
                staffIds
            });

            showToast(`Lưu phân ca ${saved.shift_name} ngày ${saved.date} thành công!`, 'success');
            closeModal('modalAssignShift');
            await loadShiftsTable();
        } catch (e) {
            showToast('Lỗi phân ca: ' + e.message, 'error');
        }
    }

    // TAB 3: CHẤM CÔNG (ATTENDANCE) & ĐIỀU CHỈNH
    async function loadAttendanceTable() {
        try {
            const branchId = document.getElementById('filterAttBranch')?.value || 'all';
            const status = document.getElementById('filterAttStatus')?.value || 'all';
            const date = document.getElementById('filterAttDate')?.value || 'all';
            const search = document.getElementById('searchAttInput')?.value || '';

            const res = await ReveAdminAPI.getAttendanceLogs({ branchId, status, date, search });

            // 4 KPI Cards
            setElText('kpiAttTotalShifts', `${res.totalAssigned} ca`);
            setElText('kpiAttCompletedShifts', `${res.completed} ca`);
            setElText('kpiAttTotalHours', `${res.totalActualHours} giờ`);
            setElText('kpiAttAnomalies', `${res.anomalies} ca`);

            setElText('attFilterCountLabel', `Hiển thị ${res.records.length} / ${res.totalAssigned} bản ghi chấm công`);
            setElText('badgeTotalAtt', `${res.totalAssigned} ca`);

            const tbody = document.getElementById('attendanceTableBody');
            if (!tbody) return;

            if (!res.records || res.records.length === 0) {
                tbody.innerHTML = '<tr><td colspan="10" class="table-empty-state"><p>Không có bản ghi chấm công nào phù hợp.</p></td></tr>';
                return;
            }

            tbody.innerHTML = res.records.map(r => {
                let statusBadge = '<span class="badge-status badge-completed"><i class="fa-solid fa-circle-check"></i> Đã hoàn thành</span>';
                if (r.status === 'LATE') {
                    statusBadge = '<span class="badge-status badge-lowstock"><i class="fa-solid fa-clock"></i> Đi muộn</span>';
                } else if (r.status === 'EARLY_LEAVE') {
                    statusBadge = '<span class="badge-status" style="background-color: #FFF3E0; color: #E65100;"><i class="fa-solid fa-person-walking-arrow-right"></i> Về sớm</span>';
                } else if (r.status === 'MISSING_CLOCK_OUT') {
                    statusBadge = '<span class="badge-status badge-danger"><i class="fa-solid fa-triangle-exclamation"></i> Thiếu giờ ra</span>';
                } else if (r.status === 'ABSENT') {
                    statusBadge = '<span class="badge-status badge-danger"><i class="fa-solid fa-xmark"></i> Vắng mặt</span>';
                }

                const dateFormatted = r.date ? new Date(r.date).toLocaleDateString('vi-VN') : '—';
                const hasAudit = r.audit_logs && r.audit_logs.length > 0;
                const auditIcon = hasAudit
                    ? `<span title="Đã có ${r.audit_logs.length} lần điều chỉnh kiểm toán" style="color: #512DA8; margin-left: 4px;"><i class="fa-solid fa-clock-rotate-left"></i></span>`
                    : '';

                return `
                    <tr>
                        <td>
                            <strong style="color: var(--color-text, #2C1810);">${escapeHtml(r.employee_name)}</strong>
                            <small style="display: block; color: #1565C0; font-family: var(--font-mono, monospace);">${escapeHtml(r.employee_code)} · ${escapeHtml(r.job_title || '')}</small>
                        </td>
                        <td><span style="font-size: 12.5px;">${escapeHtml(r.branch_name)}</span></td>
                        <td><strong>${dateFormatted}</strong></td>
                        <td>${escapeHtml(r.shift_name)}</td>
                        <td style="text-align: center; font-family: var(--font-mono, monospace); font-weight: 600;">${r.clock_in}</td>
                        <td style="text-align: center; font-family: var(--font-mono, monospace); font-weight: 600; color: ${r.clock_out === '—' ? '#C62828' : 'inherit'};">${r.clock_out}</td>
                        <td style="text-align: right; font-weight: 700; color: #1565C0;">${Number(r.actual_hours || 0).toFixed(1)} h</td>
                        <td style="text-align: center;">${statusBadge}</td>
                        <td style="font-size: 12px; color: var(--color-text-subtle, #7A6E65);">
                            ${escapeHtml(r.note || '—')}${auditIcon}
                        </td>
                        <td style="text-align: right; white-space: nowrap;">
                            <button type="button" class="btn-icon" title="Điều chỉnh giờ chấm công" onclick="ReveAdminApp.openAdjustAttendanceModal(${r.id})">
                                <i class="fa-solid fa-pen-clip" style="color: var(--color-primary, #8C292E);"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.error('Lỗi tải bảng chấm công:', e);
        }
    }

    function resetAttFilters() {
        const b = document.getElementById('filterAttBranch');
        const s = document.getElementById('filterAttStatus');
        const d = document.getElementById('filterAttDate');
        const q = document.getElementById('searchAttInput');
        if (b) b.value = 'all';
        if (s) s.value = 'all';
        if (d) d.value = 'all';
        if (q) q.value = '';
        loadAttendanceTable();
    }

    async function openAdjustAttendanceModal(attId) {
        try {
            document.getElementById('formAdjustAttendance')?.reset();
            const { records } = await ReveAdminAPI.getAttendanceLogs();
            const rec = records.find(r => Number(r.id) === Number(attId));
            if (!rec) throw new Error('Không tìm thấy bản ghi chấm công.');

            setInputValue('adjustAttId', rec.id);
            setElText('adjustAttStaffName', `${rec.employee_name} (${rec.employee_code} - ${rec.job_title})`);
            setElText('adjustAttBranchAndDate', `${rec.branch_name} · Ngày ${rec.date}`);
            setElText('adjustAttShift', `${rec.shift_name} (${rec.scheduled_start} - ${rec.scheduled_end})`);

            setInputValue('adjustAttClockIn', rec.clock_in !== '—' ? rec.clock_in : rec.scheduled_start);
            setInputValue('adjustAttClockOut', rec.clock_out !== '—' ? rec.clock_out : rec.scheduled_end);
            setInputValue('adjustAttStatus', rec.status === 'MISSING_CLOCK_OUT' ? 'COMPLETED' : rec.status);
            setInputValue('adjustAttReason', '');

            setElText('adjustAttBeforeIn', `Giá trị trước: ${rec.clock_in}`);
            setElText('adjustAttBeforeOut', `Giá trị trước: ${rec.clock_out}`);

            openModal('modalAdjustAttendance');
        } catch (e) {
            showToast('Lỗi mở form điều chỉnh chấm công: ' + e.message, 'error');
        }
    }

    async function saveAttendanceAdjustment() {
        try {
            const id = document.getElementById('adjustAttId')?.value;
            const clockIn = document.getElementById('adjustAttClockIn')?.value;
            const clockOut = document.getElementById('adjustAttClockOut')?.value;
            const status = document.getElementById('adjustAttStatus')?.value;
            const reason = document.getElementById('adjustAttReason')?.value?.trim();

            if (!reason) {
                showToast('Lý do điều chỉnh chấm công là bắt buộc theo quy định kiểm toán.', 'error');
                return;
            }

            const adjusted = await ReveAdminAPI.adjustAttendance({
                id: Number(id),
                clockIn,
                clockOut,
                status,
                reason,
                performer: 'Quản Trị Viên (Super Admin)'
            });

            showToast(`Điều chỉnh chấm công nhân sự "${adjusted.employee_name}" thành công!`, 'success');
            closeModal('modalAdjustAttendance');
            await loadAttendanceTable();
        } catch (e) {
            showToast('Lỗi điều chỉnh chấm công: ' + e.message, 'error');
        }
    }

    // EXCEL EXPORTS
    async function exportEmployeesExcel(type = null) {
        try {
            const activeType = type || (state.employeeActiveTab === 'shifts' ? 'shifts' : (state.employeeActiveTab === 'attendance' ? 'attendance' : 'staff'));
            const typeLabel = activeType === 'shifts' ? 'lịch phân ca' : (activeType === 'attendance' ? 'bảng chấm công' : 'danh sách nhân sự');
            showToast(`Đang khởi tạo file Excel ${typeLabel}...`, 'info');

            const res = await ReveAdminAPI.exportEmployeesExcel(activeType);
            showToast(`Xuất file Excel thành công: ${res.fileName}`, 'success');
        } catch (e) {
            showToast('Lỗi xuất Excel: ' + e.message, 'error');
        }
    }

"""

content = content[:section_start] + new_controllers + content[section_end:]
print("Replaced workforce controllers successfully.")

# Also ensure window.ReveAdminApp exports all needed methods
export_marker = "window.ReveAdminApp = {"
exp_pos = content.find(export_marker)
if exp_pos != -1:
    needed_exports = [
        "loadEmployeesView", "switchEmployeeTab", "loadStaffTable", "renderEmployeesTable",
        "setEmployeePage", "onEmployeeSearchInput", "onEmployeeFilterChange", "resetEmployeeFilters",
        "openEmployeeModal", "saveEmployee", "openEmployeeDetailModal", "switchEmployeeDetailTab",
        "changeEmployeeDetailMonth", "terminateEmployee", "loadShiftsTable", "changeShiftWeek",
        "openAssignShiftModal", "onShiftBranchChanged", "saveShiftAssignment", "loadAttendanceTable",
        "resetAttFilters", "openAdjustAttendanceModal", "saveAttendanceAdjustment", "exportEmployeesExcel"
    ]
    
    # Check which are missing from window.ReveAdminApp
    exports_str = content[exp_pos:exp_pos+4000]
    missing = [m for m in needed_exports if m not in exports_str]
    if missing:
        lines_to_add = "        " + ",\n        ".join(missing) + ",\n"
        insert_at = exp_pos + len(export_marker) + 1
        content = content[:insert_at] + lines_to_add + content[insert_at:]
        print(f"Added {len(missing)} missing methods to window.ReveAdminApp: {missing}")

with open('frontend/admin/admin.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated frontend/admin/admin.js successfully!")
