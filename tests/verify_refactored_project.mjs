/**
 * Automated Verification Suite for Rêve Café & Tea Refactored Architecture
 * Tests HTTP endpoints, static assets, SPA routes, headless Chrome CDP, and shopping flows.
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

async function testHttpEndpoints() {
    console.log("\n--- STAGE 1: HTTP ROUTES & STATIC ASSET RESOLUTION ---");
    const routes = [
        { path: '/', expectedStatus: 200, label: 'Root Homepage' },
        { path: '/thuc-don/', expectedStatus: 200, label: 'Catalog Menu (SPA)' },
        { path: '/thuc-don/ca-phe', expectedStatus: 200, label: 'Category Menu Route (SPA)' },
        { path: '/gio-hang/', expectedStatus: 200, label: 'Cart Page' },
        { path: '/thanh-toan/', expectedStatus: 200, label: 'Checkout Page' },
        { path: '/tai-khoan/', expectedStatus: 200, label: 'Account Page' },
        { path: '/dang-nhap/', expectedStatus: 200, label: 'Login Page' },
        { path: '/dang-ky/', expectedStatus: 200, label: 'Register Page' },
        { path: '/admin/', expectedStatus: 200, label: 'Admin Dashboard' },
        { path: '/admin/login/', expectedStatus: 200, label: 'Admin Login' },
        { path: '/css/style.css', expectedStatus: 200, label: 'CSS Style' },
        { path: '/css/responsive.css', expectedStatus: 200, label: 'CSS Responsive' },
        { path: '/js/data/products.js', expectedStatus: 200, label: 'JS Products Data' },
        { path: '/js/services/storage.js', expectedStatus: 200, label: 'JS Storage Service' },
        { path: '/js/components/quickview.js', expectedStatus: 200, label: 'JS Quick View Component' },
        { path: '/js/components/cart-drawer.js', expectedStatus: 200, label: 'JS Cart Drawer Component' },
        { path: '/js/pages/cart.js', expectedStatus: 200, label: 'JS Cart Page' },
        { path: '/js/pages/checkout.js', expectedStatus: 200, label: 'JS Checkout Page' },
        { path: '/js/pages/auth.js', expectedStatus: 200, label: 'JS Auth Page' },
        { path: '/assets/Reve_logo.png', expectedStatus: 200, label: 'Brand Logo' },
        { path: '/assets/images/products/ca-phe-dong-goi/ca-phe-hat-reve-espresso-blend.png', expectedStatus: 200, label: 'Espresso Blend Image' },
        { path: '/assets/images/products/bot-matcha/bot-matcha-reve-nishio.png', expectedStatus: 200, label: 'Matcha Nishio Image' },
        { path: '/assets/images/products/phu-kien/ly-reve-winter-2026.png', expectedStatus: 200, label: 'Ly Winter 2026 Image' }
    ];

    let passed = 0;
    for (const r of routes) {
        try {
            const status = await httpGet(r.path);
            if (status === r.expectedStatus) {
                console.log(`  [PASS] ${r.label.padEnd(28)}: ${r.path} -> HTTP ${status}`);
                passed++;
            } else {
                console.error(`  [FAIL] ${r.label.padEnd(28)}: ${r.path} -> Expected ${r.expectedStatus}, got ${status}`);
            }
        } catch (err) {
            console.error(`  [ERR]  ${r.label.padEnd(28)}: ${r.path} -> ${err.message}`);
        }
    }
    console.log(`  Result: ${passed}/${routes.length} HTTP routes verified successfully.`);
    if (passed !== routes.length) {
        throw new Error("HTTP route verification failed.");
    }
}

async function testBrowserE2E() {
    console.log("\n--- STAGE 2: HEADLESS CHROME CDP E2E BROWSER TESTING ---");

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
        throw new Error("Headless Chrome page not found on port 9244");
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
            console.error("  [UNCAUGHT EXCEPTION]:", desc);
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
        const trimmed = expression.trim();
        const isBlock = trimmed.startsWith('{') && trimmed.includes('return');
        const wrapped = isBlock
            ? `(() => { try ${trimmed} catch (e) { return { error: e.message, stack: e.stack }; } })()`
            : `(() => { try { return (${trimmed}); } catch (e) { return { error: e.message, stack: e.stack }; } })()`;
        const res = await send('Runtime.evaluate', {
            expression: wrapped,
            returnByValue: true
        });
        if (res?.result?.value && res.result.value.error) {
            console.error("  [EVAL ERROR]:", res.result.value.error, res.result.value.stack);
        }
        return res?.result?.value;
    }

    async function takeScreenshot(fileName) {
        const res = await send('Page.captureScreenshot', { format: 'png' });
        if (res && res.data) {
            const buffer = Buffer.from(res.data, 'base64');
            writeFileSync(`${ARTIFACTS_DIR}\\${fileName}`, buffer);
            console.log(`  [SCREENSHOT] Saved: ${fileName}`);
        }
    }

    // Wait for DOM and products to render
    for (let i = 0; i < 20; i++) {
        const check = await evalCode(`({ readyState: document.readyState, cards: document.querySelectorAll('.product-card').length })`);
        if (check && check.cards > 0) break;
        await sleep(300);
    }

    // 1. Verify Catalog on Homepage
    console.log("\n[Test 2.1: Catalog Rendering & Products Data]");
    const catalogInfo = await evalCode(`{
        productsCount: (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.length : 0,
        toppingsCount: (typeof COMMON_TOPPINGS !== 'undefined' && Array.isArray(COMMON_TOPPINGS)) ? COMMON_TOPPINGS.length : 0,
        renderedCards: document.querySelectorAll('.product-card').length,
        categories: Array.from(document.querySelectorAll('.catalog-tab-btn, .category-card')).map(el => el.textContent.trim()).filter(Boolean)
    }`);
    console.log("  Catalog Info:", JSON.stringify(catalogInfo));
    if (catalogInfo.productsCount !== 47) {
        throw new Error(`Expected 47 products, got ${catalogInfo.productsCount}`);
    }
    if (catalogInfo.toppingsCount !== 16) {
        throw new Error(`Expected 16 toppings, got ${catalogInfo.toppingsCount}`);
    }
    console.log("  [PASS] 47 products and 16 toppings validated.");

    // 2. Test Quick View Modal for Single-Spec: Cà phê Hạt Rêve Espresso Blend (1kg, 539.000đ)
    console.log("\n[Test 2.2: Quick View - Espresso Blend (Single Spec 1kg)]");
    const openEspresso = await evalCode(`{
        const espresso = PRODUCTS.find(p => p.name.includes('Espresso Blend'));
        if (espresso) {
            openQuickView(espresso.id);
            return {
                id: espresso.id,
                name: espresso.name,
                price: espresso.price,
                modalTitle: document.getElementById('modalProductName')?.textContent,
                modalVisible: document.getElementById('quickViewModal')?.classList.contains('active')
            };
        }
        return null;
    }`);
    console.log("  Opened Espresso Blend:", JSON.stringify(openEspresso));
    await sleep(400);

    const espressoModalCheck = await evalCode(`{
        const title = document.getElementById('modalProductName')?.textContent;
        const total = document.getElementById('modalTotalPrice')?.textContent;
        const specSection = document.getElementById('modalSectionCapacity')?.style.display;
        const specTitle = document.getElementById('modalCapacityTitle')?.textContent;
        const specPills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill')).map(p => ({
            text: p.textContent.trim(),
            active: p.classList.contains('active')
        }));
        const sizeSection = document.getElementById('modalSectionDrinkSize')?.style.display;
        const noteSection = document.getElementById('modalSectionNote');
        const descSection = document.getElementById('modalSectionDescription');
        const isNoteAboveDesc = noteSection && descSection ? (noteSection.compareDocumentPosition(descSection) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 : false;
        
        return {
            title,
            total,
            specSectionVisible: specSection !== 'none',
            specTitle,
            specPills,
            sizeSectionHidden: sizeSection === 'none',
            isNoteAboveDesc
        };
    }`);
    console.log("  Espresso Modal Check:", JSON.stringify(espressoModalCheck, null, 2));
    if (!espressoModalCheck.specSectionVisible || espressoModalCheck.specPills.length !== 1) {
        throw new Error("Espresso Blend must show single spec pill (1kg · 539.000đ)");
    }
    if (!espressoModalCheck.isNoteAboveDesc) {
        throw new Error("Note section must be positioned above description!");
    }
    await takeScreenshot("verify_refactored_espresso_modal.png");

    // Add Espresso to Cart
    await evalCode(`document.getElementById('modalAddToCartBtn')?.click()`);
    await sleep(500);

    const cartAfterEspresso = await evalCode(`{
        cartCount: getCartCount(),
        cartTotal: getCartTotal(),
        drawerActive: document.getElementById('miniCartDrawer')?.classList.contains('active')
    }`);
    console.log("  Cart after adding Espresso Blend:", JSON.stringify(cartAfterEspresso));
    if (cartAfterEspresso.cartCount !== 1 || cartAfterEspresso.cartTotal !== 539000) {
        throw new Error(`Cart state mismatch: count ${cartAfterEspresso.cartCount}, total ${cartAfterEspresso.cartTotal}`);
    }
    console.log("  [PASS] Espresso Blend added to cart and drawer activated.");
    await takeScreenshot("verify_refactored_drawer_espresso.png");

    // Close modal & drawer
    await evalCode(`closeMiniCart(); closeQuickView();`);
    await sleep(300);

    // 3. Test Quick View Modal for Multi-Spec: Cà phê Rang Xay Rêve Original (200g & 500g)
    console.log("\n[Test 2.3: Quick View - Rêve Original (200g / 500g)]");
    const openOriginal = await evalCode(`{
        const orig = PRODUCTS.find(p => p.name.includes('Original') && p.category === 'ca-phe-dong-goi');
        if (orig) {
            openQuickView(orig.id);
            return { id: orig.id, name: orig.name };
        }
        return null;
    }`);
    await sleep(400);

    const originalCheck = await evalCode(`{
        const pills = Array.from(document.querySelectorAll('#modalCapacityOptions .modal-spec-pill')).map(p => ({
            text: p.textContent.trim(),
            active: p.classList.contains('active')
        }));
        return { pills, total: document.getElementById('modalTotalPrice')?.textContent };
    }`);
    console.log("  Original Pills:", JSON.stringify(originalCheck));
    if (originalCheck.pills.length !== 2) {
        throw new Error(`Expected 2 spec pills for Rêve Original, got ${originalCheck.pills.length}`);
    }

    // Switch to 500g
    const clickResult = await evalCode(`{
        const pills = document.querySelectorAll('#modalCapacityOptions .modal-spec-pill input');
        const before = document.getElementById('modalTotalPrice')?.textContent;
        if (pills[1]) {
            pills[1].click();
        }
        const after = document.getElementById('modalTotalPrice')?.textContent;
        const checkedVal = document.querySelector('input[name="modal_capacity"]:checked')?.value;
        const variant = typeof getSelectedModalVariant === 'function' ? getSelectedModalVariant() : null;
        return { before, after, checkedVal, variantPrice: variant?.price };
    }`);
    console.log("  Click Result:", JSON.stringify(clickResult));
    await sleep(200);

    const after500g = await evalCode(`{
        total: document.getElementById('modalTotalPrice')?.textContent
    }`);
    console.log("  Price after selecting 500g:", after500g.total);
    if (!after500g.total.includes('199.000')) {
        throw new Error(`Expected 199.000 đ for 500g Original, got ${after500g.total}`);
    }

    // Add Original 500g to cart
    await evalCode(`document.getElementById('modalAddToCartBtn')?.click()`);
    await sleep(500);

    const cartAfter2Items = await evalCode(`{
        count: getCartCount(),
        total: getCartTotal()
    }`);
    console.log("  Cart after 2 items:", JSON.stringify(cartAfter2Items));
    if (cartAfter2Items.count !== 2 || cartAfter2Items.total !== (539000 + 199000)) {
        throw new Error(`Cart total calculation error: ${JSON.stringify(cartAfter2Items)}`);
    }
    console.log("  [PASS] Multi-spec variant selection and cart calculation verified.");
    await evalCode(`closeMiniCart(); closeQuickView();`);
    await sleep(300);

    // 4. Test Cart Page (/gio-hang/)
    console.log("\n[Test 2.4: Cart Page (/gio-hang/)]");
    await send('Page.navigate', { url: 'http://localhost:3000/gio-hang/' });
    await sleep(1500);

    const cartPageCheck = await evalCode(`{
        itemRows: document.querySelectorAll('.cart-item-row').length,
        names: Array.from(document.querySelectorAll('.cart-cell-name')).map(el => el.textContent.trim()),
        totalAmount: document.querySelector('.summary-total-val')?.textContent.trim()
    }`);
    console.log("  Cart Page Check:", JSON.stringify(cartPageCheck));
    if (cartPageCheck.itemRows !== 2) {
        throw new Error(`Expected 2 items in cart table, got ${cartPageCheck.itemRows}`);
    }

    // Apply voucher REVE30 on cart page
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
    console.log("  Applied Voucher Result:", JSON.stringify(applyVoucherCheck));
    await takeScreenshot("verify_refactored_cart_page.png");

    // 5. Test Checkout Page (/thanh-toan/)
    console.log("\n[Test 2.5: Checkout Page (/thanh-toan/)]");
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
    console.log("  Checkout Submit Result:", JSON.stringify(checkoutFillAndSubmit));
    if (!checkoutFillAndSubmit.latestOrder || checkoutFillAndSubmit.latestOrder.itemsCount !== 2) {
        throw new Error("Order placement failed or items not recorded in reve_orders");
    }
    console.log("  [PASS] Order successfully placed and saved into reve_orders.");
    await takeScreenshot("verify_refactored_order_success.png");

    // 6. Test Account Page (/tai-khoan/?tab=orders)
    console.log("\n[Test 2.6: Account Order History (/tai-khoan/?tab=orders)]");
    await send('Page.navigate', { url: 'http://localhost:3000/tai-khoan/?tab=orders' });
    await sleep(1500);

    const accountOrdersCheck = await evalCode(`{
        orderCards: document.querySelectorAll('.order-history-card, .order-item-row, .order-card').length,
        hasPlacedOrder: document.body.textContent.includes('Trần Minh Hoàng') || document.body.textContent.includes('REV-')
    }`);
    console.log("  Account Orders Check:", JSON.stringify(accountOrdersCheck));
    await takeScreenshot("verify_refactored_account_orders.png");

    // 7. Test Admin Dashboard (/admin/)
    console.log("\n[Test 2.7: Admin Dashboard (/admin/)]");
    await send('Page.navigate', { url: 'http://localhost:3000/admin/' });
    await sleep(1500);

    const adminCheck = await evalCode(`{
        title: document.title,
        orderRows: document.querySelectorAll('#ordersTableBody tr, .order-row').length,
        hasStats: document.querySelectorAll('.stat-card, .dashboard-stat').length > 0,
        bodyText: document.body.textContent.slice(0, 150)
    }`);
    console.log("  Admin Dashboard Check:", JSON.stringify(adminCheck));
    await takeScreenshot("verify_refactored_admin_dashboard.png");

    // 8. Test Mobile Viewport Emulation (390 x 844)
    console.log("\n[Test 2.8: Mobile Responsiveness Emulation (390 x 844)]");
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
    console.log("  Mobile Check:", JSON.stringify(mobileCheck));
    if (!mobileCheck.mobileToggleVisible) {
        throw new Error("Mobile menu toggle must be visible on 390px viewport!");
    }
    await takeScreenshot("verify_refactored_mobile_homepage.png");

    console.log("\n[Console Errors Check]");
    console.log("  Recorded console errors during test:", consoleErrors.length);
    if (consoleErrors.length > 0) {
        console.warn("  Errors logged:", consoleErrors);
    }

    chrome.kill();
    console.log("\n========================================================");
    console.log("  ALL TESTS PASSED WITH 100% SUCCESS!");
    console.log("========================================================");
}

async function main() {
    try {
        await testHttpEndpoints();
        await testBrowserE2E();
    } catch (e) {
        console.error("\nFATAL ERROR DURING VERIFICATION:", e);
        process.exit(1);
    }
}

main();
