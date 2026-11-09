/**
 * RÊVE FRENCH CAFÉ & TEA - AUTHENTICATION SCRIPT (auth.js)
 * Quản lý xác thực người dùng, kiểm tra biểu mẫu (Validation)
 * Sẵn sàng kết nối Spring Boot REST API:
 *   - POST /api/v1/auth/login
 *   - POST /api/v1/auth/register
 */

// Key lưu trữ thông tin phiên người dùng trong sessionStorage
const AUTH_STORAGE_KEY = 'reve_user';

// Mock users phục vụ demo chạy độc lập frontend
const MOCK_REGISTERED_USERS = [
    {
        name: 'Nguyễn Minh Quân',
        phone: '0901234567',
        email: 'khachhang@reve.vn',
        password: 'password123'
    },
    {
        name: 'Trần Thị Mai',
        phone: '0987654321',
        email: 'mai.tran@gmail.com',
        password: 'password123'
    }
];

// Khởi tạo kiểm tra xác thực khi tải trang
document.addEventListener('DOMContentLoaded', () => {
    initAuthForms();
    updateGlobalAuthUI();
});

/**
 * Lấy thông tin người dùng đang đăng nhập
 * @returns {Object|null}
 */
function getLoggedInUser() {
    try {
        const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        console.error('Lỗi đọc session user:', e);
        return null;
    }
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
            // Người dùng đã đăng nhập: bấm vào mở trang /tai-khoan/
            accountWrap.href = '/tai-khoan/';
            accountWrap.onclick = null;
            accountWrap.title = `Tài khoản: ${user.name}`;
            accountWrap.innerHTML = `
                <div class="action-icon-circle" style="background-color: var(--color-primary-light);">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--color-primary);"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div class="account-text-wrap">
                    <span class="account-label">Xin chào,</span>
                    <span class="account-val" style="color: var(--color-primary); font-weight: 700; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${escapeHtml(user.name.split(' ').slice(-1)[0])}
                    </span>
                </div>
            `;
        } else {
            // Chưa đăng nhập: bấm vào chuyển đến trang /dang-nhap/
            accountWrap.href = '/dang-nhap/';
            accountWrap.onclick = null;
            accountWrap.title = 'Tài khoản khách hàng';
            accountWrap.innerHTML = `
                <div class="action-icon-circle">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div class="account-text-wrap">
                    <span class="account-label">Xin chào,</span>
                    <span class="account-val">Đăng nhập</span>
                </div>
            `;
        }
    });
}

/**
 * Đăng xuất người dùng
 */
function logoutUser() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    window.location.reload();
}

/**
 * Khởi tạo sự kiện cho các form đăng nhập và đăng ký
 */
function initAuthForms() {
    // 1. Form Đăng nhập
    const loginForm = document.getElementById('reveLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }

    // 2. Form Đăng ký
    const registerForm = document.getElementById('reveRegisterForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegisterSubmit);
    }
}

/**
 * Xử lý sự kiện gửi form Đăng nhập
 */
async function handleLoginSubmit(e) {
    e.preventDefault();
    clearAlertMessage('loginAlert');

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');

    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    let isValid = true;

    // Validate email/phone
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

    // Validate password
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

    // Hiển thị trạng thái đang xử lý
    const submitBtn = document.getElementById('btnLoginSubmit');
    const originalText = submitBtn ? submitBtn.innerHTML : 'Đăng nhập';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...';
    }

    /*
     * KHI TÍCH HỢP SPRING BOOT BACKEND:
     * Thay khối mô phỏng dưới đây bằng:
     * 
     * try {
     *     const res = await fetch('http://localhost:8080/api/v1/auth/login', {
     *         method: 'POST',
     *         headers: { 'Content-Type': 'application/json' },
     *         body: JSON.stringify({ identifier: email, password: password })
     *     });
     *     const json = await res.json();
     *     if (json.success) {
     *         sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(json.data.user));
     *         sessionStorage.setItem('token', json.data.token);
     *         window.location.href = 'index.html';
     *     } else {
     *         showAlertMessage('loginAlert', json.message, 'error');
     *     }
     * } catch (err) {
     *     showAlertMessage('loginAlert', 'Không thể kết nối máy chủ.', 'error');
     * }
     */

    // GIẢ LẬP ĐĂNG NHẬP CHO FRONTEND ĐỘC LẬP:
    setTimeout(() => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }

        // Tự động nhận diện hoặc tạo session user
        let userName = 'Khách Hàng Rêve';
        if (email.includes('@')) {
            const prefix = email.split('@')[0];
            userName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
        } else {
            userName = 'Khách ' + email.slice(-4);
        }

        const userSession = {
            name: userName,
            email: email.includes('@') ? email : `${email}@reve.vn`,
            phone: !email.includes('@') ? email : '0901234567',
            loggedInAt: new Date().toISOString()
        };

        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userSession));
        showAlertMessage('loginAlert', `Đăng nhập thành công! Chào mừng ${userName}. Đang chuyển trang...`, 'success');

        setTimeout(() => {
            // Kiểm tra xem có url chuyển hướng trước đó không
            const urlParams = new URLSearchParams(window.location.search);
            const redirectUrl = urlParams.get('redirect') || '/';
            window.location.href = redirectUrl;
        }, 1000);
    }, 600);
}

/**
 * Xử lý sự kiện gửi form Đăng ký
 */
async function handleRegisterSubmit(e) {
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

    // GIẢ LẬP ĐĂNG KÝ CHO FRONTEND ĐỘC LẬP:
    setTimeout(() => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }

        const newUserSession = {
            name: name,
            email: email,
            phone: phone,
            loggedInAt: new Date().toISOString()
        };

        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUserSession));
        showAlertMessage('registerAlert', 'Đăng ký tài khoản Rêve thành công! Đang chuyển hướng...', 'success');

        setTimeout(() => {
            window.location.href = '/';
        }, 1200);
    }, 700);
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
