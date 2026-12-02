// Hàm tiện ích định dạng tiền tệ và xử lý chuỗi

// Định dạng số thành tiền VND
function formatCurrency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount));
}

// Định dạng mức đường hiển thị ("0%" -> "Không đường")
function formatSugar(sugar) {
    if (!sugar) return '';
    const clean = String(sugar).trim();
    if (clean === '0%' || clean === '0' || clean.toLowerCase() === 'không đường') {
        return 'Không đường';
    }
    return clean;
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

// Loại bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
function removeVietnameseTones(str) {
    if (!str) return '';
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
}

// Kiểm tra xem chuỗi có chứa cấu trúc thẻ HTML hay không (tuyến tính, tránh ReDoS)
function isHtmlString(str) {
    if (!str || typeof str !== 'string') return false;
    return /<\/?(p|br|div|h[1-6]|ul|ol|li|blockquote|strong|em|b|i|u|s|strike|hr|span|a)\b[^>]*>/i.test(str);
}

// Loại bỏ toàn bộ thẻ HTML để lấy văn bản thuần (dùng cho tìm kiếm, tóm tắt, đếm từ)
function stripHtml(input) {
    if (!input) return '';
    if (typeof input !== 'string') return String(input);
    if (typeof DOMParser !== 'undefined') {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(input, 'text/html');
            return (doc.body.textContent || doc.body.innerText || '').trim();
        } catch (e) {
            // fallback
        }
    }
    return input.replace(/<[^>]*>/g, '').trim();
}

// Làm sạch mã HTML theo danh sách thẻ và thuộc tính an toàn, triệt tiêu XSS (FE-05B.5)
function sanitizeProductHtml(inputHtml) {
    if (!inputHtml) return '';
    if (typeof inputHtml !== 'string') return String(inputHtml);
    if (!/<[a-z]/i.test(inputHtml)) {
        return inputHtml;
    }

    if (typeof DOMParser !== 'undefined') {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(`<div>${inputHtml}</div>`, 'text/html');
            const root = doc.body.firstElementChild || doc.body;

            const ALLOWED_TAGS = new Set([
                'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE',
                'H2', 'H3', 'H4', 'BLOCKQUOTE', 'HR', 'UL', 'OL', 'LI', 'A', 'SPAN', 'DIV'
            ]);

            const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'];

            const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE']);

            function cleanNode(node) {
                const children = Array.from(node.childNodes);
                for (const child of children) {
                    if (child.nodeType === 3) {
                        // Text node - an toàn
                        continue;
                    }
                    if (child.nodeType === 1) {
                        const tag = child.tagName.toUpperCase();
                        if (DROP_TAGS.has(tag)) {
                            node.removeChild(child);
                            continue;
                        }
                        if (!ALLOWED_TAGS.has(tag)) {
                            // Thẻ không nằm trong whitelist -> giữ lại text con bên trong và xóa thẻ cha
                            const fragment = doc.createDocumentFragment();
                            while (child.firstChild) {
                                fragment.appendChild(child.firstChild);
                            }
                            node.replaceChild(fragment, child);
                            continue;
                        }

                        // Lọc các thuộc tính
                        const attrs = Array.from(child.attributes);
                        for (const attr of attrs) {
                            const name = attr.name.toLowerCase();
                            // Chặn mọi event handler onclick, onerror, onload,...
                            if (name.startsWith('on')) {
                                child.removeAttribute(attr.name);
                                continue;
                            }

                            if (tag === 'A') {
                                if (name === 'href') {
                                    const val = attr.value.trim();
                                    let isSafe = false;
                                    if (val.startsWith('/') || val.startsWith('#')) {
                                        isSafe = true;
                                    } else {
                                        try {
                                            const url = new URL(val, 'http://dummy.com');
                                            if (SAFE_PROTOCOLS.includes(url.protocol)) {
                                                isSafe = true;
                                            }
                                        } catch (e) {
                                            isSafe = false;
                                        }
                                    }
                                    if (!isSafe) {
                                        child.removeAttribute(attr.name);
                                        continue;
                                    }
                                } else if (!['target', 'rel', 'title', 'class'].includes(name)) {
                                    child.removeAttribute(attr.name);
                                }
                            } else if (name === 'style') {
                                // Lọc chỉ cho phép các thuộc tính style an toàn
                                const safeStyles = [];
                                const styleDeclarations = (child.getAttribute('style') || '').split(';');
                                for (const decl of styleDeclarations) {
                                    const parts = decl.split(':');
                                    if (parts.length < 2) continue;
                                    const prop = parts[0].trim().toLowerCase();
                                    const val = parts.slice(1).join(':').trim().toLowerCase();
                                    if (!prop || !val) continue;

                                    // Chặn url(), expression, javascript
                                    if (val.includes('url') || val.includes('expression') || val.includes('javascript')) continue;

                                    if (['color', 'background-color'].includes(prop)) {
                                        safeStyles.push(`${prop}: ${val}`);
                                    } else if (prop === 'text-align' && ['left', 'center', 'right', 'justify'].includes(val)) {
                                        safeStyles.push(`${prop}: ${val}`);
                                    } else if (prop === 'text-decoration' && ['underline', 'line-through', 'none'].includes(val)) {
                                        safeStyles.push(`${prop}: ${val}`);
                                    } else if (prop === 'font-weight' && ['bold', 'normal', '600', '700'].includes(val)) {
                                        safeStyles.push(`${prop}: ${val}`);
                                    } else if (prop === 'font-style' && ['italic', 'normal'].includes(val)) {
                                        safeStyles.push(`${prop}: ${val}`);
                                    }
                                }
                                if (safeStyles.length > 0) {
                                    child.setAttribute('style', safeStyles.join('; '));
                                } else {
                                    child.removeAttribute('style');
                                }
                            } else if (name === 'class') {
                                if (!/^[a-zA-Z0-9_\-\s]+$/.test(attr.value)) {
                                    child.removeAttribute(attr.name);
                                }
                            } else if (!['title'].includes(name)) {
                                child.removeAttribute(attr.name);
                            }
                        }

                        // Buộc thêm noopener noreferrer nếu mở tab mới
                        if (tag === 'A' && child.getAttribute('target') === '_blank') {
                            child.setAttribute('rel', 'noopener noreferrer');
                        }

                        // Đệ quy làm sạch các phần tử con
                        cleanNode(child);
                    } else {
                        // Comment node hoặc các node lạ khác -> loại bỏ
                        node.removeChild(child);
                    }
                }
            }

            cleanNode(root);
            return root.innerHTML.trim();
        } catch (e) {
            console.error('Lỗi sanitize HTML:', e);
        }
    }

    // Fallback nếu không có DOMParser
    let clean = inputHtml
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/javascript:/gi, '');
    return clean;
}

// Chuyển đổi văn bản thuần (plain text) có xuống dòng thành định dạng HTML tương thích
function convertPlainTextToHtml(str) {
    if (!str) return '';
    if (isHtmlString(str)) return sanitizeProductHtml(str);
    const paragraphs = String(str).split(/\n\s*\n/);
    return paragraphs.map(p => {
        const lines = p.split('\n').map(l => escapeHTML(l.trim())).filter(Boolean);
        return lines.length > 0 ? `<p>${lines.join('<br>')}</p>` : '';
    }).filter(Boolean).join('');
}

// Export dùng cho trình duyệt và Node.js
if (typeof window !== 'undefined') {
    window.formatCurrency = formatCurrency;
    window.formatSugar = formatSugar;
    window.escapeHTML = escapeHTML;
    window.debounce = debounce;
    window.removeVietnameseTones = removeVietnameseTones;
    window.isHtmlString = isHtmlString;
    window.stripHtml = stripHtml;
    window.sanitizeProductHtml = sanitizeProductHtml;
    window.convertPlainTextToHtml = convertPlainTextToHtml;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatCurrency,
        formatSugar,
        escapeHTML,
        debounce,
        removeVietnameseTones,
        isHtmlString,
        stripHtml,
        sanitizeProductHtml,
        convertPlainTextToHtml
    };
}
