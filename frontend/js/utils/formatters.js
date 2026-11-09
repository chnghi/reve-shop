/**
 * Rêve Café & Tea - Formatter Utilities
 */

function formatCurrency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount));
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

if (typeof window !== 'undefined') {
    window.formatCurrency = formatCurrency;
    window.escapeHTML = escapeHTML;
    window.debounce = debounce;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { formatCurrency, escapeHTML, debounce };
}
