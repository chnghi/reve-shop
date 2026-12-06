/* Shared Admin sign-in; customer authentication remains separate. */
document.addEventListener('DOMContentLoaded', () => {
    'use strict';
    const api = window.ReveAdminAPI;
    const access = window.ReveAdminAccess;
    const form = document.getElementById('adminLoginForm');
    const username = document.getElementById('adminUsername');
    const password = document.getElementById('adminPassword');
    const toggle = document.getElementById('toggleAdminPassword');
    const submit = document.getElementById('btnLoginSubmit');
    const banner = document.getElementById('loginErrorBanner');
    const message = document.getElementById('loginErrorText');
    let busy = false;
    const showError = text => {
        message.textContent = text;
        banner.style.display = 'flex';
    };
    if (!api || !access) {
        submit.disabled = true;
        showError('Không thể tải cổng đăng nhập. Vui lòng tải lại trang.');
        return;
    }
    // Returning from the existing logout must also clear stale active role and filters.
    if (!api.getCurrentAdmin()) access.clearSession(localStorage,sessionStorage);
    const reason = new URLSearchParams(window.location.search).get('reason');
    if (reason === 'idle') {
        showError('Phiên đăng nhập đã tự động đăng xuất do không có thao tác trong 5 phút.');
    } else if (reason === 'session_expired') {
        showError('Phiên đăng nhập đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại.');
    }
    toggle.addEventListener('click', () => {
        const reveal = password.type === 'password';
        password.type = reveal ? 'text' : 'password';
        toggle.setAttribute('aria-pressed',String(reveal));
        toggle.setAttribute('aria-label',reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        toggle.querySelector('span').textContent = reveal ? 'Ẩn' : 'Hiện';
    });
    // A real form submit supports both Enter and the button, without duplicate handlers.
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy || !form.reportValidity()) return;
        busy = true;
        submit.disabled = true;
        submit.setAttribute('aria-busy','true');
        submit.querySelector('span').textContent = 'Đang đăng nhập…';
        banner.style.display = 'none';
        try {
            const ctx = await access.signIn(api,username.value,password.value,localStorage,sessionStorage);
            password.value = '';
            if (ctx.grants && ctx.grants.length > 1) {
                window.location.replace('/admin/role-select.html');
            } else {
                window.location.replace('/admin/' + access.defaultRoute(ctx));
            }
        } catch (error) {
            const text = String(error?.message || '');
            showError(error?.name === 'ApiError' ? error.message : text === 'ACCESS_NOT_CONFIGURED'
                ? 'Tài khoản chưa được cấu hình vai trò hoặc phạm vi quản trị phù hợp.'
                : text === 'ACCOUNT_UNAVAILABLE' || text.includes('bị khóa')
                    ? 'Tài khoản không khả dụng. Vui lòng liên hệ quản trị viên cấp cao.'
                    : 'Tên đăng nhập hoặc mật khẩu không chính xác.');
            password.type = 'password';
            toggle.setAttribute('aria-pressed','false');
            toggle.setAttribute('aria-label','Hiện mật khẩu');
            toggle.querySelector('span').textContent = 'Hiện';
            password.focus();
        } finally {
            busy = false;
            submit.disabled = false;
            submit.removeAttribute('aria-busy');
            submit.querySelector('span').textContent = 'Đăng nhập';
        }
    });
});
