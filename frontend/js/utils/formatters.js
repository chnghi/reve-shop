// Hàm tiện ích định dạng tiền tệ và xử lý chuỗi

// Định dạng số thành tiền VND
function formatCurrency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount));
}

// Tránh lỗi XSS khi chèn text vào HTML
function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Giảm tần suất gọi hàm (dùng cho ô tìm kiếm)
function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// Export dùng cho trình duyệt và Node.js
if (typeof window !== 'undefined') {
    window.formatCurrency = formatCurrency;
    window.escapeHTML = escapeHTML;
    window.debounce = debounce;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { formatCurrency, escapeHTML, debounce };
}
