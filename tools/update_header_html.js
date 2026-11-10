import fs from 'fs';
import path from 'path';

const pagesDir = 'frontend/pages';
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.html'));

const YELLOW_CART_SVG = `<svg class="cart-svg-icon" width="22" height="20" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5.5 5.2H22.2L19.8 14H7.2L5.5 5.2Z" fill="#F5A623"/>
                        <line x1="9.8" y1="7" x2="9.8" y2="12.2" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
                        <line x1="13.7" y1="7" x2="13.7" y2="12.2" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
                        <line x1="17.6" y1="7" x2="17.6" y2="12.2" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
                        <path d="M1.5 2H4.2L6.8 14H20" stroke="#3D4A52" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <circle cx="8.2" cy="18.5" r="2" fill="#3D4A52"/>
                        <circle cx="18.5" cy="18.5" r="2" fill="#3D4A52"/>
                    </svg>`;

for (const f of files) {
    const filePath = path.join(pagesDir, f);
    let html = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // 1. Hotline 19001755
    if (html.includes('1900 6868') || html.includes('19006868')) {
        html = html.replace(/1900\s*6868/g, '19001755');
        html = html.replace(/tel:19006868/g, 'tel:19001755');
        changed = true;
    }

    // 2. Cart button: replace SVG inside .cart-icon-wrap
    const cartIconRegex = /<div class="cart-icon-wrap">\s*<svg[\s\S]*?<\/svg>\s*<\/div>/;
    if (cartIconRegex.test(html)) {
        html = html.replace(cartIconRegex, `<div class="cart-icon-wrap">\n                    ${YELLOW_CART_SVG}\n                </div>`);
        changed = true;
    }

    // 3. Ensure headerCartCount does not have display: none
    html = html.replace(/<span class="cart-count-badge" id="headerCartCount"[^>]*>0<\/span>/, '<span class="cart-count-badge" id="headerCartCount">0</span>');

    // 4. Ensure account-label is Tài khoản and account-val is Đăng nhập
    html = html.replace(/<span class="account-label">Xin chào,<\/span>\s*<span class="account-val">Đăng nhập<\/span>/,
        '<span class="account-label" data-i18n="header_account">Tài khoản</span>\n                        <span class="account-val" data-i18n="header_login">Đăng nhập</span>');

    if (changed) {
        fs.writeFileSync(filePath, html, 'utf8');
        console.log(`Updated header elements in ${f}`);
    } else {
        console.log(`No changes needed in ${f}`);
    }
}
