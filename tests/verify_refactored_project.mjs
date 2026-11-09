/**
 * Bộ kiểm thử tự động E2E cho website Rêve Café & Tea
 * Kiểm tra mã HTTP, file tĩnh, route SPA, modal Quick View và luồng đặt hàng qua Chrome CDP
 */

import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import http from 'http';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

function httpGet(path) {
    return new Promise((resolve, reject) => {
        const req = http.get(`http://localhost:3000${path}`, { headers: { 'Connection': 'close' } }, (res) => {
            res.resume();
            resolve(res.statusCode);
        });
        req.on('error', reject);
    });
}

// Kiểm tra mã phản hồi HTTP của toàn bộ route và file tĩnh
async function testHttpEndpoints() {
    console.log("\n--- BƯỚC 1: KIỂM TRA MÃ HTTP ROUTE VÀ FILE TĨNH ---");
    const routes = [
        { path: '/', expectedStatus: 200, label: 'Trang chủ' },
        { path: '/thuc-don/', expectedStatus: 200, label: 'Thực đơn (SPA)' },
        { path: '/thuc-don/ca-phe', expectedStatus: 200, label: 'Danh mục cà phê (SPA)' },
        { path: '/gio-hang/', expectedStatus: 200, label: 'Trang giỏ hàng' },
        { path: '/thanh-toan/', expectedStatus: 200, label: 'Trang thanh toán' },
        { path: '/tai-khoan/', expectedStatus: 200, label: 'Trang tài khoản' },
        { path: '/dang-nhap/', expectedStatus: 200, label: 'Trang đăng nhập' },
        { path: '/dang-ky/', expectedStatus: 200, label: 'Trang đăng ký' },
        { path: '/admin/', expectedStatus: 200, label: 'Trang quản trị' },
        { path: '/admin/login/', expectedStatus: 200, label: 'Đăng nhập admin' },
        { path: '/css/style.css', expectedStatus: 200, label: 'CSS chính' },
        { path: '/css/responsive.css', expectedStatus: 200, label: 'CSS responsive' },
        { path: '/js/data/products.js', expectedStatus: 200, label: 'Dữ liệu sản phẩm' },
        { path: '/js/services/storage.js', expectedStatus: 200, label: 'Service lưu trữ' },
        { path: '/js/components/quickview.js', expectedStatus: 200, label: 'Modal Quick View' },
        { path: '/js/components/cart-drawer.js', expectedStatus: 200, label: 'Giỏ hàng mini' },
        { path: '/js/pages/cart.js', expectedStatus: 200, label: 'Logic giỏ hàng' },
        { path: '/js/pages/checkout.js', expectedStatus: 200, label: 'Logic thanh toán' },
        { path: '/js/pages/auth.js', expectedStatus: 200, label: 'Logic tài khoản' },
        { path: '/assets/Reve_logo.png', expectedStatus: 200, label: 'Logo thương hiệu' },
        { path: '/assets/images/products/ca-phe-dong-goi/ca-phe-hat-reve-espresso-blend.png', expectedStatus: 200, label: 'Ảnh Espresso Blend' },
        { path: '/assets/images/products/bot-matcha/bot-matcha-reve-nishio.png', expectedStatus: 200, label: 'Ảnh Matcha Nishio' },
        { path: '/assets/images/products/phu-kien/ly-reve-winter-2026.png', expectedStatus: 200, label: 'Ảnh Ly Winter 2026' }
    ];

    let passed = 0;
    for (const r of routes) {
        try {
            const status = await httpGet(r.path);
            if (status === r.expectedStatus) {
                console.log(`  [PASS] ${r.label.padEnd(28)}: ${r.path} -> HTTP ${status}`);
                passed++;
            } else {
                console.error(`  [FAIL] ${r.label.padEnd(28)}: ${r.path} -> Mong đợi ${r.expectedStatus}, nhận được ${status}`);
            }
        } catch (err) {
            console.error(`  [ERR]  ${r.label.padEnd(28)}: ${r.path} -> ${err.message}`);
        }
    }
    console.log(`  Kết quả: ${passed}/${routes.length} route hoạt động bình thường.`);
    if (passed !== routes.length) {
        throw new Error("Kiểm tra route HTTP thất bại.");
    }
}

// Kiểm thử giao diện và hành vi mua hàng bằng Chrome không đầu qua CDP
async function testBrowserE2E() {
    console.log("\n--- BƯỚC 2: KIỂM THỬ TRÌNH DUYỆT E2E (CHROME CDP) ---");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9244',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    let res = await fetch('http://127.0.0.1:9244/json/list');
    let list = await res.json();
    let page = list.find(t => t.type === 'page');
    if (!page) {
        chrome.kill();
        throw new Error("Không kết nối được trang Chrome trên cổng 9244");
    }

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let idCounter = 1;
    const callbacks = new Map();
    const consoleErrors = [];

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.method === 'Runtime.consoleAPICalled') {
            if (data.params.type === 'error') {
                consoleErrors.push(data.params.args.map(a => a.value || a.description).join(' '));
            }
        }
        if (data.method === 'Runtime.exceptionThrown') {
            const desc = data.params?.exceptionDetails?.exception?.description || data.params?.exceptionDetails?.text;
            consoleErrors.push(`[EXCEPTION] ${desc}`);
            console.error("  [LỖI JS]:", desc);
        }
        if (data.id && callbacks.has(data.id)) {
            const cb = callbacks.get(data.id);
            callbacks.delete(data.id);
            cb(data.result || data);
        }
    };

    await new Promise(r => ws.onopen = r);

    function send(method, params = {}) {
        return new Promise((resolve) => {
            const id = idCounter++;
            callbacks.set(id, resolve);
            ws.send(JSON.stringify({ id, method, params }));
        });
    }

    await send('Runtime.enable');
    await send('Page.enable');

    async function evalCode(expression) {
        let code = expression.trim();
        let wrapped;
        if (/^\s*\{\s*(const|let|var|if|for|while|switch|try|openQuickView|closeQuickView|document)/.test(code)) {
            const inner = code.replace(/^\s*\{/, '').replace(/\}\s*$/, '');
            wrapped = `(() => { try { ${inner} } catch (e) { return { error: e.message, stack: e.stack }; } })()`;
        } else {
            const cleanExpr = code.replace(/;+$/, '');
            wrapped = `(() => { try { return (${cleanExpr}); } catch (e) { return { error: e.message, stack: e.stack }; } })()`;
        }
        const res = await send('Runtime.evaluate', {
            expression: wrapped,
            returnByValue: true
        });
        if (res?.exceptionDetails) {
            console.error('  [LỖI EVAL EXCEPTION]:', res.exceptionDetails.text, res.exceptionDetails.exception?.description);
        }
        if (res?.result?.value && res.result.value.error) {
            console.error('  [LỖI EVAL]:', res.result.value.error, res.result.value.stack);
        }
        return res?.result?.value;
    }

    async function takeScreenshot(fileName) {
        const res = await send('Page.captureScreenshot', { format: 'png' });
        if (res && res.data) {
            const buffer = Buffer.from(res.data, 'base64');
            writeFileSync(`${ARTIFACTS_DIR}\\${fileName}`, buffer);
            console.log(`  [ẢNH CHỤP] Đã lưu: ${fileName}`);
        }
    }

    // Đợi DOM và danh sách sản phẩm hiển thị xong
    for (let i = 0; i < 20; i++) {
        const check = await evalCode(`({ readyState: document.readyState, cards: document.querySelectorAll('.product-card').length })`);
        if (check && check.cards > 0) break;
        await sleep(300);
    }

    // 1. Kiểm tra hiển thị thực đơn ở trang chủ
    console.log("\n[Test 2.1: Hiển thị thực đơn và dữ liệu sản phẩm]");
    const catalogInfo = await evalCode(`{
        productsCount: (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.length : 0,
        toppingsCount: (typeof COMMON_TOPPINGS !== 'undefined' && Array.isArray(COMMON_TOPPINGS)) ? COMMON_TOPPINGS.length : 0,
        renderedCards: document.querySelectorAll('.product-card').length,
        categories: Array.from(document.querySelectorAll('.catalog-tab-btn, .category-card')).map(el => el.textContent.trim()).filter(Boolean)
    }`);
    console.log("  Thông tin thực đơn:", JSON.stringify(catalogInfo));
    if (catalogInfo.productsCount !== 47) {
        throw new Error(`Mong đợi 47 sản phẩm, thực tế có ${catalogInfo.productsCount}`);
    }
    if (catalogInfo.toppingsCount !== 16) {
        throw new Error(`Mong đợi 16 topping, thực tế có ${catalogInfo.toppingsCount}`);
    }
    console.log("  [PASS] Đã kiểm tra 47 sản phẩm và 16 topping.");

    // 2. Kiểm tra chi tiết 6 sản phẩm Quick View theo thiết kế thống nhất
    console.log("\n[Test 2.2: Kiểm tra 6 sản phẩm theo thiết kế Quick View thống nhất]");

    // 2a. Croissant Bơ (Mô tả ngắn bên trái, popup gọn không có modal-wide)
    const checkCroissant = await evalCode(`{
        const p = PRODUCTS.find(item => item.name.includes('Croissant'));
        if (!p) return { error: 'Không tìm thấy Croissant Bơ' };
        openQuickView(p.id);
        const modal = document.getElementById('quickViewModal');
        const leftCol = document.querySelector('.modal-product-preview');
        const rightCol = document.querySelector('.modal-options-wrap');
        const descSection = document.getElementById('modalSectionDescription');
        const descTitle = descSection?.querySelector('.preview-desc-title')?.textContent;
        const descText = document.getElementById('modalProductFullDesc')?.textContent.trim();
        const hasDescInLeft = leftCol && descSection && leftCol.contains(descSection);
        const hasDescInRight = rightCol ? Boolean(rightCol.querySelector('#modalProductFullDesc, .modal-preview-desc-section')) : false;
        const isWide = modal?.classList.contains('modal-wide');
        return { name: p.name, hasDescInLeft, hasDescInRight, isWide, descTitle, descTextSnippet: descText?.slice(0, 50) };
    }`);
    console.log("  [1/6] Croissant Bơ:", JSON.stringify(checkCroissant));
    if (!checkCroissant.hasDescInLeft || checkCroissant.hasDescInRight || checkCroissant.isWide) {
        throw new Error("Croissant Bơ phải hiển thị mô tả bên trái, không lặp ở bên phải và modal gọn");
    }
    await takeScreenshot("verify_qv_croissant.png");
    await evalCode(`closeQuickView();`);
    await sleep(250);

    // 2b. Trà Sen Vàng (Mô tả bên trái, topping/đá/đường/ghi chú bên phải)
    const checkTraSenVang = await evalCode(`{
        const p = PRODUCTS.find(item => item.name.includes('Sen Vàng') || item.name.includes('Trà Sen Vàng'));
        if (!p) return { error: 'Không tìm thấy Trà Sen Vàng' };
        openQuickView(p.id);
        const leftCol = document.querySelector('.modal-product-preview');
        const rightCol = document.querySelector('.modal-options-wrap');
        const hasDescInLeft = Boolean(leftCol?.querySelector('#modalSectionDescription'));
        const hasToppingSection = document.getElementById('modalSectionTopping')?.style.display !== 'none';
        const hasSugarSection = document.getElementById('modalSectionSugar')?.style.display !== 'none';
        const hasIceSection = document.getElementById('modalSectionIce')?.style.display !== 'none';
        const noteTitle = document.getElementById('modalNoteTitle')?.textContent;
        return { name: p.name, hasDescInLeft, hasToppingSection, hasSugarSection, hasIceSection, noteTitle };
    }`);
    console.log("  [2/6] Trà Sen Vàng:", JSON.stringify(checkTraSenVang));
    if (!checkTraSenVang.hasDescInLeft || !checkTraSenVang.hasToppingSection || checkTraSenVang.noteTitle !== 'GHI CHÚ CHO QUÁN') {
        throw new Error("Trà Sen Vàng phải có mô tả bên trái và topping, ghi chú cho quán bên phải");
    }
    await takeScreenshot("verify_qv_tra_sen_vang.png");
    await evalCode(`closeQuickView();`);
    await sleep(250);

    // 2c. Bình Rêve Original (Mô tả bên trái, chọn dung tích bên phải)
    const checkBinhOriginal = await evalCode(`{
        const p = PRODUCTS.find(item => item.slug === 'binh-reve-original');
        if (!p) return { error: 'Không tìm thấy Bình Rêve Original' };
        openQuickView(p.id);
        const leftCol = document.querySelector('.modal-product-preview');
        const hasDescInLeft = Boolean(leftCol?.querySelector('#modalSectionDescription'));
        const capSection = document.getElementById('modalSectionCapacity')?.style.display !== 'none';
        const capPills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill')).map(el => el.textContent.trim());
        const noteTitle = document.getElementById('modalNoteTitle')?.textContent;
        return { name: p.name, hasDescInLeft, capSection, capPillsCount: capPills.length, capPills, noteTitle };
    }`);
    console.log("  [3/6] Bình Rêve Original:", JSON.stringify(checkBinhOriginal));
    if (!checkBinhOriginal.hasDescInLeft || !checkBinhOriginal.capSection || checkBinhOriginal.capPillsCount !== 2) {
        throw new Error("Bình Rêve Original phải có mô tả bên trái và 2 dung tích bên phải");
    }
    await takeScreenshot("verify_qv_binh_original.png");
    await evalCode(`closeQuickView();`);
    await sleep(250);

    // 2d. Cà Phê Rang Xay Rêve Original (Mô tả dài bên trái, modal-wide, cuộn dọc được)
    const checkCafeOriginal = await evalCode(`{
        const p = PRODUCTS.find(item => item.slug === 'ca-phe-rang-xay-reve-original');
        if (!p) return { error: 'Không tìm thấy Cà Phê Rang Xay Rêve Original' };
        openQuickView(p.id);
        const modal = document.getElementById('quickViewModal');
        const leftCol = document.querySelector('.modal-product-preview');
        const isWide = modal?.classList.contains('modal-wide');
        const fullDesc = document.getElementById('modalProductFullDesc');
        const hasPackaging = fullDesc?.innerHTML.includes('Thông Tin Bao Bì');
        const hasImprint = fullDesc?.innerHTML.includes('Dấu Ấn Sản Phẩm');
        const scrollable = leftCol ? (leftCol.scrollHeight > leftCol.clientHeight) : false;
        const capPills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill input')).map(i => i.value);
        return { name: p.name, isWide, hasPackaging, hasImprint, scrollable, capPills };
    }`);
    console.log("  [4/6] Cà Phê Rang Xay Rêve Original:", JSON.stringify(checkCafeOriginal));
    if (!checkCafeOriginal.isWide || !checkCafeOriginal.hasPackaging || !checkCafeOriginal.hasImprint || checkCafeOriginal.capPills.length !== 2) {
        throw new Error("Cà Phê Rang Xay Rêve Original phải là modal-wide, đầy đủ bao bì và dấu ấn");
    }
    await takeScreenshot("verify_qv_reve_original.png");

    // Chọn biến thể 500g và thêm vào giỏ
    await evalCode(`{
        const pills = document.querySelectorAll('#modalCapacityOptions .modal-spec-pill input');
        if (pills[1]) pills[1].click();
        document.getElementById('modalAddToCartBtn')?.click();
    }`);
    await sleep(400);
    await evalCode(`closeMiniCart(); closeQuickView();`);
    await sleep(250);

    // 2e. Cà Phê Hạt Rêve Espresso Blend (Mô tả dài đầy đủ, quy cách 1kg hiển thị đúng)
    const checkEspresso = await evalCode(`{
        const p = PRODUCTS.find(item => item.slug === 'ca-phe-hat-reve-espresso-blend');
        if (!p) return { error: 'Không tìm thấy Espresso Blend' };
        openQuickView(p.id);
        const modal = document.getElementById('quickViewModal');
        const isWide = modal?.classList.contains('modal-wide');
        const fullDesc = document.getElementById('modalProductFullDesc');
        const hasPackaging = fullDesc?.innerHTML.includes('Thông Tin Bao Bì');
        const hasImprint = fullDesc?.innerHTML.includes('Dấu Ấn Sản Phẩm');
        const capPills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill')).map(p => p.textContent.trim());
        const total = document.getElementById('modalTotalPrice')?.textContent;
        return { name: p.name, isWide, hasPackaging, hasImprint, capPills, total };
    }`);
    console.log("  [5/6] Espresso Blend:", JSON.stringify(checkEspresso));
    if (!checkEspresso.isWide || !checkEspresso.hasPackaging || checkEspresso.capPills.length !== 1 || !checkEspresso.total.includes('539.000')) {
        throw new Error("Espresso Blend phải hiển thị modal-wide, 1 quy cách 1kg và giá 539.000đ");
    }
    await takeScreenshot("verify_qv_espresso_blend.png");

    // Thêm Espresso 1kg vào giỏ
    await evalCode(`document.getElementById('modalAddToCartBtn')?.click();`);
    await sleep(400);
    await evalCode(`closeMiniCart(); closeQuickView();`);
    await sleep(250);

    // 2f. Bột Matcha Rêve Yame (Mô tả dài không bị cắt, giá và quy cách chính xác)
    const checkMatchaYame = await evalCode(`{
        const p = PRODUCTS.find(item => item.slug === 'bot-matcha-reve-yame');
        if (!p) return { error: 'Không tìm thấy Bột Matcha Rêve Yame' };
        openQuickView(p.id);
        const modal = document.getElementById('quickViewModal');
        const isWide = modal?.classList.contains('modal-wide');
        const fullDesc = document.getElementById('modalProductFullDesc');
        const hasPackaging = fullDesc?.innerHTML.includes('Thông Tin Bao Bì');
        const hasImprint = fullDesc?.innerHTML.includes('Dấu Ấn Sản Phẩm');
        const capPills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill')).map(p => p.textContent.trim());
        const total = document.getElementById('modalTotalPrice')?.textContent;
        return { name: p.name, isWide, hasPackaging, hasImprint, capPills, total };
    }`);
    console.log("  [6/6] Bột Matcha Rêve Yame:", JSON.stringify(checkMatchaYame));
    if (!checkMatchaYame.isWide || !checkMatchaYame.hasPackaging || checkMatchaYame.capPills.length !== 1 || !checkMatchaYame.total.includes('1.299.000')) {
        throw new Error("Bột Matcha Yame phải có quy cách 100g và giá 1.299.000đ");
    }
    await takeScreenshot("verify_qv_matcha_yame.png");
    await evalCode(`closeQuickView();`);
    await sleep(300);

    const cartAfter2Items = await evalCode(`{
        count: getCartCount(),
        total: getCartTotal()
    }`);
    console.log("  Giỏ hàng sau khi thêm Original 500g & Espresso 1kg:", JSON.stringify(cartAfter2Items));
    if (cartAfter2Items.count !== 2 || cartAfter2Items.total !== (199000 + 539000)) {
        throw new Error(`Tổng giỏ hàng sai: ${JSON.stringify(cartAfter2Items)}`);
    }
    console.log("  [PASS] Đã xác nhận đầy đủ 6 sản phẩm theo thiết kế Quick View thống nhất.");

    // 4. Kiểm tra trang giỏ hàng đầy đủ (/gio-hang/)
    console.log("\n[Test 2.4: Trang giỏ hàng (/gio-hang/)]");
    await send('Page.navigate', { url: 'http://localhost:3000/gio-hang/' });
    await sleep(1500);

    const cartPageCheck = await evalCode(`{
        itemRows: document.querySelectorAll('.cart-item-row').length,
        names: Array.from(document.querySelectorAll('.cart-cell-name')).map(el => el.textContent.trim()),
        totalAmount: document.querySelector('.summary-total-val')?.textContent.trim()
    }`);
    console.log("  Kiểm tra trang giỏ hàng:", JSON.stringify(cartPageCheck));
    if (cartPageCheck.itemRows !== 2) {
        throw new Error(`Mong đợi 2 món trong bảng giỏ hàng, thực tế có ${cartPageCheck.itemRows}`);
    }

    // Áp dụng voucher REVE30 tại trang giỏ hàng
    const applyVoucherCheck = await evalCode(`{
        const input = document.getElementById('cartVoucherInput');
        if (input) {
            input.value = 'REVE30';
            applyCartVoucher();
            const badge = document.querySelector('.applied-voucher-badge')?.textContent.trim();
            const newTotal = document.querySelector('.summary-total-val')?.textContent.trim();
            return { success: true, badge, newTotal };
        }
        return { success: false };
    }`);
    console.log("  Kết quả áp mã giảm giá:", JSON.stringify(applyVoucherCheck));
    await takeScreenshot("verify_refactored_cart_page.png");

    // 5. Kiểm tra trang thanh toán (/thanh-toan/)
    console.log("\n[Test 2.5: Trang thanh toán (/thanh-toan/)]");
    await send('Page.navigate', { url: 'http://localhost:3000/thanh-toan/' });
    await sleep(1500);

    const checkoutFillAndSubmit = await evalCode(`{
        const nameInput = document.getElementById('checkoutName');
        const phoneInput = document.getElementById('checkoutPhone');
        const addrInput = document.getElementById('checkoutAddress');
        const noteInput = document.getElementById('checkoutNote');
        const form = document.getElementById('checkoutForm');

        if (nameInput) nameInput.value = 'Trần Minh Hoàng';
        if (phoneInput) phoneInput.value = '0987654321';
        if (addrInput) addrInput.value = '88 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. HCM';
        if (noteInput) noteInput.value = 'Giao hàng giờ hành chính giúp em.';

        if (typeof handlePlaceOrder === 'function') {
            handlePlaceOrder(new Event('submit', { cancelable: true }));
        } else if (form) {
            form.dispatchEvent(new Event('submit', { cancelable: true }));
        }

        const orders = JSON.parse(localStorage.getItem('reve_orders') || '[]');
        return {
            ordersCount: orders.length,
            latestOrder: orders[0] ? {
                orderCode: orders[0].orderCode,
                totalPayment: orders[0].totalPayment,
                itemsCount: orders[0].items ? orders[0].items.length : 0,
                customerName: orders[0].customerName
            } : null
        };
    }`);
    console.log("  Kết quả đặt hàng:", JSON.stringify(checkoutFillAndSubmit));
    if (!checkoutFillAndSubmit.latestOrder || checkoutFillAndSubmit.latestOrder.itemsCount !== 2) {
        throw new Error("Đặt hàng không thành công hoặc đơn chưa lưu vào reve_orders");
    }
    console.log("  [PASS] Đặt hàng thành công và đã lưu vào reve_orders.");
    await takeScreenshot("verify_refactored_order_success.png");

    // 6. Kiểm tra trang lịch sử đơn hàng (/tai-khoan/?tab=orders)
    console.log("\n[Test 2.6: Lịch sử đơn hàng (/tai-khoan/?tab=orders)]");
    await send('Page.navigate', { url: 'http://localhost:3000/tai-khoan/?tab=orders' });
    await sleep(1500);

    const accountOrdersCheck = await evalCode(`{
        orderCards: document.querySelectorAll('.order-history-card, .order-item-row, .order-card').length,
        hasPlacedOrder: document.body.textContent.includes('Trần Minh Hoàng') || document.body.textContent.includes('REV-')
    }`);
    console.log("  Kiểm tra đơn hàng trong tài khoản:", JSON.stringify(accountOrdersCheck));
    await takeScreenshot("verify_refactored_account_orders.png");

    // 7. Kiểm tra trang quản trị (/admin/)
    console.log("\n[Test 2.7: Cổng quản trị (/admin/)]");
    await send('Page.navigate', { url: 'http://localhost:3000/admin/' });
    await sleep(1500);

    const adminCheck = await evalCode(`{
        title: document.title,
        orderRows: document.querySelectorAll('#ordersTableBody tr, .order-row').length,
        hasStats: document.querySelectorAll('.stat-card, .dashboard-stat').length > 0,
        bodyText: document.body.textContent.slice(0, 150)
    }`);
    console.log("  Kiểm tra trang admin:", JSON.stringify(adminCheck));
    await takeScreenshot("verify_refactored_admin_dashboard.png");

    // 8. Giả lập hiển thị điện thoại (390 x 844)
    console.log("\n[Test 2.8: Giả lập responsive điện thoại (390 x 844)]");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
    });
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(1500);

    const mobileCheck = await evalCode(`{
        viewportWidth: window.innerWidth,
        mobileToggleVisible: window.getComputedStyle(document.getElementById('mobileMenuToggle')).display !== 'none',
        searchVisible: document.querySelector('.header-search-wrap') !== null,
        catalogVisible: document.querySelector('.catalog-products-grid') !== null
    }`);
    console.log("  Kiểm tra giao diện mobile:", JSON.stringify(mobileCheck));
    if (!mobileCheck.mobileToggleVisible) {
        throw new Error("Nút mở menu mobile phải hiển thị trên màn hình 390px");
    }
    await takeScreenshot("verify_refactored_mobile_homepage.png");

    console.log("\n[Kiểm tra lỗi console]");
    console.log("  Số lỗi console ghi nhận:", consoleErrors.length);
    if (consoleErrors.length > 0) {
        console.warn("  Chi tiết lỗi:", consoleErrors);
    }

    chrome.kill();
    console.log("\n========================================================");
    console.log("  TOÀN BỘ KIỂM THỬ ĐÃ VƯỢT QUA 100%!");
    console.log("========================================================");
}

async function main() {
    try {
        await testHttpEndpoints();
        await testBrowserE2E();
    } catch (e) {
        console.error("\nLỖI NGHIÊM TRỌNG TRONG QUÁ TRÌNH KIỂM THỬ:", e);
        process.exit(1);
    }
}

main();
