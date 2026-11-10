import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("Launching Chrome CDP on port 9297...");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9297',
        '--window-size=1536,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    const res = await fetch('http://127.0.0.1:9297/json/list');
    const list = await res.json();
    const page = list.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);

    let idCounter = 1;
    const callbacks = new Map();
    const consoleLogs = [];

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.method === 'Runtime.consoleAPICalled') {
            consoleLogs.push(data.params);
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
    await send('DOM.enable');

    async function evalCode(expression) {
        let code = expression.trim();
        let inner = code.replace(/^\s*\{/, '').replace(/\}\s*$/, '');
        let wrapped = `(() => { try { ${inner} } catch(e) { return { error: e.message, stack: e.stack }; } })()`;
        const r = await send('Runtime.evaluate', {
            expression: wrapped,
            returnByValue: true
        });
        return r?.result?.value;
    }

    async function takeScreenshot(filename) {
        const snap = await send('Page.captureScreenshot', { format: 'png' });
        if (snap && snap.data) {
            const filepath = path.join(ARTIFACTS_DIR, filename);
            writeFileSync(filepath, Buffer.from(snap.data, 'base64'));
            console.log(`Saved screenshot: ${filename}`);
        }
    }

    // Clear cart before testing
    await evalCode(`{
        localStorage.clear();
        if (typeof updateCartBadges === 'function') updateCartBadges();
    }`);
    await sleep(400);

    console.log("\n========================================================");
    console.log("  TRƯỜNG HỢP 1: PHIN SỮA ĐÁ - KHÔNG ĐƯỜNG & TOAST CHUẨN");
    console.log("========================================================");

    // 1. Mở Quick View Phin Sữa Đá
    const openCase1 = await evalCode(`{
        openQuickView('phin-sua-da', false);
        return { opened: true };
    }`);
    await sleep(500);

    // Kiểm tra các nhãn lựa chọn đường trong Quick View
    const sugarLabelsInfo = await evalCode(`{
        const sugarInputs = Array.from(document.querySelectorAll('input[name="modal_sugar"]'));
        return sugarInputs.map(input => {
            const labelSpan = input.parentElement ? input.parentElement.querySelector('span') : null;
            return {
                value: input.value,
                labelText: labelSpan ? labelSpan.textContent.trim() : '',
                checked: input.checked
            };
        });
    }`);
    console.log("Nhãn mức đường trong Quick View:", sugarLabelsInfo);

    // Chọn mức "Không đường" (value="0%")
    const selectZeroSugar = await evalCode(`{
        const radioZero = document.querySelector('input[name="modal_sugar"][value="0%"]');
        if (radioZero) {
            radioZero.checked = true;
            radioZero.dispatchEvent(new Event('change', { bubbles: true }));
            return { selected: true, value: radioZero.value };
        }
        return { selected: false };
    }`);
    console.log("Chọn mức 0%:", selectZeroSugar);
    await sleep(300);

    // Bấm Thêm vào giỏ hàng
    const addBtnResult = await evalCode(`{
        const btn = document.getElementById('modalAddToCartBtn');
        if (btn) {
            btn.click();
            return { clicked: true };
        }
        return { clicked: false };
    }`);
    await sleep(400);

    // Kiểm tra thông báo Toast hiển thị
    const toastCase1 = await evalCode(`{
        const container = document.getElementById('toastContainer');
        const toasts = container ? Array.from(container.querySelectorAll('.custom-toast, .toast-item')) : [];
        const cRect = container ? container.getBoundingClientRect() : null;
        return {
            toastsCount: toasts.length,
            toastText: toasts.length > 0 ? toasts[0].querySelector('.toast-msg').textContent.trim() : '',
            toastType: toasts.length > 0 ? toasts[0].className : '',
            containerTop: cRect ? Math.round(cRect.top) : null,
            containerRight: cRect ? Math.round(window.innerWidth - cRect.right) : null,
            containerBottom: cRect ? Math.round(cRect.bottom) : null
        };
    }`);
    console.log("Thông báo Toast Trường Hợp 1:", toastCase1);

    // Kiểm tra Mini Cart hiển thị lựa chọn đường
    const cartCase1 = await evalCode(`{
        const drawer = document.getElementById('miniCartDrawer');
        const cartStr = localStorage.getItem('reve_cart_items') || '[]';
        const items = JSON.parse(cartStr);
        const optionsEl = document.querySelector('.mini-cart-options');
        return {
            drawerActive: drawer ? drawer.classList.contains('active') : false,
            itemsCount: items.length,
            firstItemSugar: items.length > 0 ? items[0].sugar : null,
            renderedOptions: optionsEl ? optionsEl.textContent.trim() : ''
        };
    }`);
    console.log("Mini Cart hiển thị Trường Hợp 1:", cartCase1);

    await takeScreenshot('verify_case1_phin_sua_da_khong_duong.png');

    console.log("\n========================================================");
    console.log("  TRƯỜNG HỢP 2: MOUSSE SOCOLA - GIỚI HẠN SỐ LƯỢNG 20 & CẢNH BÁO");
    console.log("========================================================");

    // Đóng drawer và mở Quick View Mousse Socola
    await evalCode(`{
        closeMiniCart();
        openQuickView('mousse-socola', false);
    }`);
    await sleep(500);

    // Tăng số lượng lên 20 (bằng cách nhập trực tiếp hoặc click)
    const setQty20 = await evalCode(`{
        const input = document.getElementById('modalQtyInput');
        if (input) {
            input.value = 20;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            handleModalQtyBlur(input);
            return { value: input.value, max: getModalMaxQty() };
        }
        return { error: 'input not found' };
    }`);
    console.log("Đặt số lượng Mousse Socola lên 20:", setQty20);
    await sleep(300);

    // Thử click nút Tăng lần nữa khi đã ở 20
    const clickIncAgain = await evalCode(`{
        const incBtn = document.getElementById('modalQtyIncrease');
        const prevVal = document.getElementById('modalQtyInput').value;
        changeModalProductQty(1);
        const afterVal = document.getElementById('modalQtyInput').value;
        return { prevVal, afterVal };
    }`);
    console.log("Thử tăng khi đã đạt 20:", clickIncAgain);
    await sleep(300);

    // Kiểm tra toast cảnh báo
    const toastLimitQuickView = await evalCode(`{
        const toastEl = document.querySelector('.toast-item, .custom-toast');
        return {
            visible: toastEl ? toastEl.classList.contains('show') : false,
            text: toastEl ? toastEl.querySelector('.toast-msg').textContent.trim() : '',
            type: toastEl ? toastEl.className : ''
        };
    }`);
    console.log("Toast cảnh báo tại Quick View:", toastLimitQuickView);

    // Thêm món 20 phần này vào giỏ hàng
    await evalCode(`{
        document.getElementById('modalAddToCartBtn').click();
    }`);
    await sleep(600);

    // Mở Mini Cart và thử nhấn tăng số lượng món Mousse Socola trong giỏ hàng
    const miniCartLimitTest = await evalCode(`{
        const cartStr = localStorage.getItem('reve_cart_items') || '[]';
        const items = JSON.parse(cartStr);
        const mousse = items.find(i => i.name.includes('Mousse Socola'));
        if (!mousse) return { error: 'mousse not in cart' };

        const prevQty = mousse.quantity;
        const prevTotal = mousse.totalPrice;

        // Thử click nút tăng trong giỏ hàng
        handleCartItemQtyChange(mousse.id, 1);

        const updatedCart = JSON.parse(localStorage.getItem('reve_cart_items') || '[]');
        const updatedMousse = updatedCart.find(i => i.id === mousse.id);

        const toast = document.querySelector('.toast-item, .custom-toast');
        const tRect = toast ? toast.getBoundingClientRect() : null;
        const checkoutBtn = document.getElementById('miniCartCheckoutBtn');
        const cRect = checkoutBtn ? checkoutBtn.getBoundingClientRect() : null;

        // Kiểm tra toast có đè lên nút checkout ở chân giỏ hàng không
        const isOverlapping = tRect && cRect ? !(tRect.bottom < cRect.top || tRect.top > cRect.bottom || tRect.right < cRect.left || tRect.left > cRect.right) : false;

        return {
            prevQty,
            afterQty: updatedMousse ? updatedMousse.quantity : null,
            prevTotal,
            afterTotal: updatedMousse ? updatedMousse.totalPrice : null,
            warningToast: toast ? toast.querySelector('.toast-msg').textContent.trim() : '',
            toastTop: tRect ? Math.round(tRect.top) : null,
            checkoutBtnTop: cRect ? Math.round(cRect.top) : null,
            isOverlapping
        };
    }`);
    console.log("Kiểm tra giới hạn số lượng trong Mini Cart:", miniCartLimitTest);

    await takeScreenshot('verify_case2_mousse_socola_limit.png');

    console.log("\n========================================================");
    console.log("  TRƯỜNG HỢP 3: TRÀ SEN VÀNG - BỐ CỤC NÚT & TÍNH TIỀN");
    console.log("========================================================");

    await evalCode(`{
        closeMiniCart();
        openQuickView('tra-sen-vang', false);
    }`);
    await sleep(500);

    const qvLayoutCase3 = await evalCode(`{
        const modal = document.getElementById('quickViewModal');
        const footer = document.querySelector('.modal-footer-actions');
        const addBtn = document.getElementById('modalAddToCartBtn');
        const qtyCtrl = document.querySelector('.modal-qty-control');
        const scrollBody = document.querySelector('.modal-scroll-body');

        const mRect = modal.getBoundingClientRect();
        const fRect = footer.getBoundingClientRect();
        const bRect = addBtn.getBoundingClientRect();
        const qRect = qtyCtrl.getBoundingClientRect();

        return {
            modalWidth: Math.round(mRect.width),
            modalHeight: Math.round(mRect.height),
            footerInside: (fRect.bottom <= mRect.bottom + 2) && (fRect.top >= mRect.top),
            addBtnWidth: Math.round(bRect.width),
            addBtnHeight: Math.round(bRect.height),
            qtyCtrlWidth: Math.round(qRect.width),
            canScrollBody: scrollBody.scrollHeight > scrollBody.clientHeight,
            initialPrice: document.getElementById('modalTotalPrice').textContent.trim()
        };
    }`);
    console.log("Bố cục Quick View Trà Sen Vàng:", qvLayoutCase3);

    // Đổi sang size L, thêm 1 topping và tăng số lượng lên 2
    const recalculateTest = await evalCode(`{
        // Chọn size L
        const sizeL = document.querySelector('input[name="modal_size"][value="L"]');
        if (sizeL) {
            sizeL.checked = true;
            sizeL.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // Tăng 1 phần topping đầu tiên
        const firstToppingCard = document.querySelector('.topping-portion-card');
        if (firstToppingCard) {
            const inc = firstToppingCard.querySelector('.btn-topping-step:last-child');
            if (inc) inc.click();
        }

        // Tăng số lượng lên 2
        changeModalProductQty(1);

        return {
            updatedPrice: document.getElementById('modalTotalPrice').textContent.trim(),
            currentQty: document.getElementById('modalQtyInput').value
        };
    }`);
    console.log("Tính lại giá Trà Sen Vàng sau khi tùy biến:", recalculateTest);

    await takeScreenshot('verify_case3_tra_sen_vang_quickview.png');

    console.log("\n========================================================");
    console.log("  TRƯỜNG HỢP 4: RESPONSIVE TABLET & MOBILE");
    console.log("========================================================");

    // Chuyển sang viewport Mobile (390 x 844)
    await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(500);

    const mobileCheck = await evalCode(`{
        const modal = document.getElementById('quickViewModal');
        const footer = document.querySelector('.modal-footer-actions');
        const addBtn = document.getElementById('modalAddToCartBtn');
        const grid = document.querySelector('.modal-grid');

        const mRect = modal.getBoundingClientRect();
        const fRect = footer.getBoundingClientRect();
        const bRect = addBtn.getBoundingClientRect();

        return {
            modalWidth: Math.round(mRect.width),
            modalHeight: Math.round(mRect.height),
            footerBottom: Math.round(fRect.bottom),
            modalBottom: Math.round(mRect.bottom),
            footerInside: (fRect.bottom <= mRect.bottom + 2) && (fRect.top >= mRect.top),
            addBtnWidth: Math.round(bRect.width),
            gridScrollable: grid.scrollHeight > grid.clientHeight
        };
    }`);
    console.log("Kiểm tra giao diện Mobile:", mobileCheck);
    await takeScreenshot('verify_case4_mobile_quickview.png');

    // Thêm món trên mobile để kiểm tra vị trí Toast
    await evalCode(`{
        document.getElementById('modalAddToCartBtn').click();
    }`);
    await sleep(400);

    const mobileToastCheck = await evalCode(`{
        const toast = document.querySelector('.toast-item, .custom-toast');
        const tRect = toast ? toast.getBoundingClientRect() : null;
        return {
            toastVisible: toast ? toast.classList.contains('show') : false,
            toastText: toast ? toast.querySelector('.toast-msg').textContent.trim() : '',
            toastTop: tRect ? Math.round(tRect.top) : null,
            toastLeft: tRect ? Math.round(tRect.left) : null,
            toastWidth: tRect ? Math.round(tRect.width) : null
        };
    }`);
    console.log("Vị trí Toast trên Mobile:", mobileToastCheck);
    await takeScreenshot('verify_case4_mobile_toast.png');

    console.log("\n========================================================");
    console.log("  KIỂM TRA LỖI CONSOLE");
    console.log("========================================================");
    const severeLogs = consoleLogs.filter(l => l.type === 'error');
    console.log(`Số lỗi console ghi nhận: ${severeLogs.length}`);
    if (severeLogs.length > 0) {
        console.log("Chi tiết lỗi console:", severeLogs);
    }

    console.log("\n========================================================");
    console.log("  TOÀN BỘ 4 TRƯỜNG HỢP KIỂM THỬ ĐÃ HOÀN TẤT!");
    console.log("========================================================");

    ws.close();
    chrome.kill();
}

runTests().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
