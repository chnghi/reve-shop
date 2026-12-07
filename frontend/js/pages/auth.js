/**
 * Xử lý xác thực người dùng: đăng nhập, đăng ký, đăng xuất
 * Sẵn sàng kết nối REST API Spring Boot:
 *   - POST /api/v1/auth/login
 *   - POST /api/v1/auth/register
 */

// Key lưu phiên đăng nhập trong sessionStorage
const AUTH_STORAGE_KEY = 'reve_user';
const REGISTERED_USERS_KEY = 'reve_registered_customers';

// Tài khoản mẫu phục vụ test frontend độc lập
const MOCK_REGISTERED_USERS = [
    {
        id: 'USR-khachhang',
        name: 'Nguyễn Minh Quân',
        phone: '0901234567',
        email: 'khachhang@reve.vn',
        password: 'password123'
    },
    {
        id: 'USR-maitran',
        name: 'Trần Thị Mai',
        phone: '0987654321',
        email: 'mai.tran@gmail.com',
        password: 'password123'
    }
];

function getRegisteredCustomerAccounts() {
    let saved = [];
    try {
        const raw = localStorage.getItem(REGISTERED_USERS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) saved = parsed;
    } catch (_) {}
    return [...MOCK_REGISTERED_USERS, ...saved];
}

function saveRegisteredCustomerAccount() {
    // New customer accounts and passwords are never persisted in browser storage.
    throw new Error('LOCAL_REGISTRATION_DISABLED');
}

function findExistingCustomerAccount(phone, email) {
    const cleanPhone = String(phone || '').replace(/\s+/g, '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const accounts = getRegisteredCustomerAccounts();
    const matched = accounts.find(u =>
        (cleanPhone && String(u.phone || '').replace(/\s+/g, '').trim() === cleanPhone) ||
        (cleanEmail && String(u.email || '').trim().toLowerCase() === cleanEmail)
    );
    if (matched) return matched;

    try {
        const adminCustomers = JSON.parse(localStorage.getItem('reve_customers') || '[]');
        if (Array.isArray(adminCustomers)) {
            return adminCustomers.find(c =>
                (cleanPhone && String(c.phone || '').replace(/\s+/g, '').trim() === cleanPhone) ||
                (cleanEmail && String(c.email || '').trim().toLowerCase() === cleanEmail)
            ) || null;
        }
    } catch (_) {}
    return null;
}

function autoRegisterCustomerFromOrder() {
    // Checkout integration is blocked; never provision an account/session locally.
    return {created: false, user: getLoggedInUser(), pending: true};
}

window.ReveCustomerAuth = {
    getLoggedInUser,
    findExistingCustomerAccount,
    autoRegisterCustomerFromOrder
};

// Kiểm tra trạng thái đăng nhập khi vào trang
document.addEventListener('DOMContentLoaded', () => {
    initAuthForms();
    updateGlobalAuthUI();
    initCustomerIdleAutoLogout();
    if (new URLSearchParams(window.location.search).get('reason') === 'idle' && typeof showToast === 'function') {
        showToast('Phiên đăng nhập đã tự động đăng xuất do không có thao tác trong 5 phút.', 'warning');
    }
});

function initCustomerIdleAutoLogout() {
    if (window.__reveCustomerIdleStarted) return;
    window.__reveCustomerIdleStarted = true;
    const service = window.ReveSession;
    let lastTouch = 0;
    ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'].forEach(type => {
        document.addEventListener(type, () => {
            if (Date.now() - lastTouch >= 1000) {service.touch('CUSTOMER'); lastTouch = Date.now();}
        }, {passive:true});
    });
    service.subscribe(context => {
        if (context !== 'CUSTOMER') return;
        updateGlobalAuthUI();
        if (window.location.pathname === '/tai-khoan/' || window.location.pathname === '/pages/account.html') {
            document.querySelectorAll('.account-panel-card').forEach(el => {el.hidden = true;});
            window.location.replace('/dang-nhap/?reason=session_expired');
        }
    });
    setInterval(() => { service.getSession('CUSTOMER'); }, 5000);
}

/**
 * Lấy thông tin người dùng đang đăng nhập
 * @returns {Object|null}
 */
function getLoggedInUser() {
    return window.ReveSession.getSession('CUSTOMER');
}

/**
 * Cập nhật trạng thái hiển thị người dùng trên Header
 */
function updateGlobalAuthUI() {
    const user = getLoggedInUser();
    const accountWraps = document.querySelectorAll('#accountHeaderLink, #headerUserAccount, .account-action');
    if (!accountWraps.length) return;

    accountWraps.forEach(accountWrap => {
        if (user && user.name) {
            // Đã đăng nhập: bấm vào chuyển trực tiếp đến trang /tai-khoan/
            accountWrap.href = '/tai-khoan/';
            accountWrap.onclick = null;
            accountWrap.title = `Tài khoản: ${user.name} - Quản lý tài khoản của tôi`;
            accountWrap.innerHTML = `
                <div class="action-icon-circle" style="background-color: var(--color-primary-light);">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--color-primary);"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div class="account-text-wrap">
                    <span class="account-label" data-i18n="header_account">Tài khoản</span>
                    <span class="account-val" style="color: var(--color-primary); font-weight: 700; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        Tài khoản của tôi
                    </span>
                </div>
            `;
            // Không gán confirm đăng xuất tại header; đăng xuất chỉ thực hiện qua modal trong /tai-khoan/
            accountWrap.onclick = null;
        } else {
            // Chưa đăng nhập: bấm vào chuyển sang trang đăng nhập
            accountWrap.href = '/dang-nhap/';
            accountWrap.onclick = null;
            accountWrap.title = 'Tài khoản khách hàng';
            accountWrap.innerHTML = `
                <div class="action-icon-circle">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div class="account-text-wrap">
                    <span class="account-label" data-i18n="header_account">Tài khoản</span>
                    <span class="account-val" data-i18n="header_login">Đăng nhập</span>
                </div>
            `;
        }
    });
}

/**
 * Đăng xuất người dùng
 */
function logoutUser() {
    window.ReveAuth.logout('CUSTOMER');
    window.location.href = '/';
}

/**
 * Khởi tạo sự kiện cho các form đăng nhập và đăng ký
 */
function initAuthForms() {
    // Form đăng nhập
    const loginForm = document.getElementById('reveLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }

    // Form đăng ký
    const registerForm = document.getElementById('reveRegisterForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegisterSubmit);
    }
}

/**
 * Xử lý sự kiện gửi form Đăng nhập
 */
let customerLoginBusy = false;
let customerRegisterBusy = false;

async function handleLoginSubmit(e) {
    if (customerLoginBusy) { e.preventDefault(); return; }
    e.preventDefault();
    clearAlertMessage('loginAlert');

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');

    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    let isValid = true;

    // Kiểm tra email hoặc số điện thoại
    if (!email) {
        setFieldError('loginEmail', 'Vui lòng nhập email hoặc số điện thoại');
        isValid = false;
    } else if (email.includes('@') && !isValidEmail(email)) {
        setFieldError('loginEmail', 'Định dạng email không hợp lệ');
        isValid = false;
    } else if (!email.includes('@') && !isValidPhone(email)) {
        setFieldError('loginEmail', 'Số điện thoại không hợp lệ (10 số)');
        isValid = false;
    } else {
        clearFieldError('loginEmail');
    }

    // Kiểm tra mật khẩu
    if (!password) {
        setFieldError('loginPassword', 'Vui lòng nhập mật khẩu');
        isValid = false;
    } else if (password.length < 6) {
        setFieldError('loginPassword', 'Mật khẩu phải chứa ít nhất 6 ký tự');
        isValid = false;
    } else {
        clearFieldError('loginPassword');
    }

    if (!isValid) return;

    // Đổi nút sang trạng thái đang xử lý
    const submitBtn = document.getElementById('btnLoginSubmit');
    const originalText = submitBtn ? submitBtn.innerHTML : 'Đăng nhập';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...';
    }

    customerLoginBusy = true;
    try {
        if (window.ReveSession.mode === 'DEMO') {
            // GIẢ LẬP ĐĂNG NHẬP: explicit development/demo configuration only.
            const fixture = MOCK_REGISTERED_USERS.find(u => (u.email === email || u.phone === email) && u.password === password);
            if (!fixture) throw new Error('DEMO_LOGIN_FAILED');
            window.ReveAuth.demoSession('CUSTOMER', fixture);
        } else {
            await reveApiFetch('/api/v1/auth/login', {method:'POST', json:{identifier:email.trim(), password}});
        }
        showAlertMessage('loginAlert', 'Đăng nhập thành công. Đang chuyển trang...', 'success');
        updateGlobalAuthUI();
        window.location.href = window.ReveAuth.safeRedirect(new URLSearchParams(window.location.search).get('redirect'));
    } catch (error) {
        showAlertMessage('loginAlert', authErrorMessage(error));
    } finally {
        customerLoginBusy = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = originalText; }
    }
}

/**
 * Xử lý sự kiện gửi form Đăng ký
 */
async function handleRegisterSubmit(e) {
    if (customerRegisterBusy) { e.preventDefault(); return; }
    e.preventDefault();
    clearAlertMessage('registerAlert');

    const nameInput = document.getElementById('regName');
    const phoneInput = document.getElementById('regPhone');
    const emailInput = document.getElementById('regEmail');
    const pwInput = document.getElementById('regPassword');
    const confirmPwInput = document.getElementById('regConfirmPassword');

    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const password = pwInput ? pwInput.value : '';
    const confirmPassword = confirmPwInput ? confirmPwInput.value : '';

    let isValid = true;

    // Validate Họ tên
    if (!name) {
        setFieldError('regName', 'Vui lòng nhập họ và tên của bạn');
        isValid = false;
    } else if (name.length < 3) {
        setFieldError('regName', 'Họ và tên quá ngắn');
        isValid = false;
    } else {
        clearFieldError('regName');
    }

    // Validate Số điện thoại
    if (!phone) {
        setFieldError('regPhone', 'Vui lòng nhập số điện thoại');
        isValid = false;
    } else if (!isValidPhone(phone)) {
        setFieldError('regPhone', 'Số điện thoại không hợp lệ (Ví dụ: 0901234567)');
        isValid = false;
    } else {
        clearFieldError('regPhone');
    }

    // Validate Email
    if (!email) {
        setFieldError('regEmail', 'Vui lòng nhập địa chỉ email');
        isValid = false;
    } else if (!isValidEmail(email)) {
        setFieldError('regEmail', 'Định dạng email không hợp lệ');
        isValid = false;
    } else {
        clearFieldError('regEmail');
    }

    // Validate Password
    if (!password) {
        setFieldError('regPassword', 'Vui lòng tạo mật khẩu');
        isValid = false;
    } else if (password.length < 6) {
        setFieldError('regPassword', 'Mật khẩu phải có ít nhất 6 ký tự');
        isValid = false;
    } else {
        clearFieldError('regPassword');
    }

    // Validate Password Confirm
    if (!confirmPassword) {
        setFieldError('regConfirmPassword', 'Vui lòng xác nhận lại mật khẩu');
        isValid = false;
    } else if (password !== confirmPassword) {
        setFieldError('regConfirmPassword', 'Mật khẩu xác nhận không khớp');
        isValid = false;
    } else {
        clearFieldError('regConfirmPassword');
    }

    if (!isValid) return;

    const submitBtn = document.getElementById('btnRegisterSubmit');
    const originalText = submitBtn ? submitBtn.innerHTML : 'Đăng ký tài khoản';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo tài khoản...';
    }

    customerRegisterBusy = true;
    try {
        if (window.ReveSession.mode === 'DEMO') throw new Error('DEMO_REGISTRATION_DISABLED');
        await apiRegisterCustomer({fullName:name, phone, email, password});
        if (pwInput) pwInput.value = '';
        if (confirmPwInput) confirmPwInput.value = '';
        showAlertMessage('registerAlert', 'Đăng ký thành công. Đang chuyển trang...', 'success');
        window.location.href = '/';
    } catch (error) {
        showAlertMessage('registerAlert', authErrorMessage(error));
    } finally {
        customerRegisterBusy = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = originalText; }
    }
}

/**
 * Ẩn/hiển thị mật khẩu
 */
function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
        btn.setAttribute('aria-label', 'Ẩn mật khẩu');
    } else {
        input.type = 'password';
        btn.innerHTML = '<i class="fa-regular fa-eye"></i>';
        btn.setAttribute('aria-label', 'Hiện mật khẩu');
    }
}

/**
 * Regex kiểm tra Email
 */
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Regex kiểm tra Số điện thoại Việt Nam
 */
function isValidPhone(phone) {
    const re = /^(0|84)(3|5|7|8|9)[0-9]{8}$/;
    return re.test(phone.replace(/\s+/g, ''));
}

/**
 * Gán thông báo lỗi cho từng field
 */
function setFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (input) input.classList.add('is-invalid');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('show');
    }
}

/**
 * Xóa thông báo lỗi cho field
 */
function clearFieldError(fieldId) {
    const input = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (input) input.classList.remove('is-invalid');
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('show');
    }
}

/**
 * Hiển thị alert chung cho toàn form
 */
function showAlertMessage(containerId, message, type = 'error') {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.textContent = message;
    container.className = `auth-alert-box show alert-${type}`;
}

/**
 * Xóa alert
 */
function clearAlertMessage(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.textContent = '';
    container.className = 'auth-alert-box';
}

/**
 * Escape HTML
 */
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[m];
    });
}

function authErrorMessage(error) {
    if (error?.name === 'ApiError') return error.message;
    if (error?.message === 'AUTH_BUSY') return 'Yêu cầu đang được xử lý.';
    if (error?.message === 'STALE_AUTH_REQUEST') return 'Phiên đã thay đổi. Vui lòng đăng nhập lại.';
    if (error?.message === 'DEMO_REGISTRATION_DISABLED') return 'Chế độ demo không tạo tài khoản. Vui lòng dùng tài khoản mẫu.';
    if (error?.message === 'DEMO_LOGIN_FAILED') return 'Tài khoản demo hoặc mật khẩu không chính xác.';
    return 'Không thể xác nhận phiên đăng nhập. Vui lòng thử lại.';
}
