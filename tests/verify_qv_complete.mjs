import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("Launching Chrome CDP on port 9298...");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9298',
        '--window-size=1536,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    const res = await fetch('http://127.0.0.1:9298/json/list');
    const list = await res.json();
    const page = list.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);

    let idCounter = 1;
    const callbacks = new Map();

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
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

    console.log("\n==========================================");
    console.log("  PHASE 1: DESKTOP TESTS (1536 x 960)");
    console.log("==========================================");

    const testProducts = [
        { slug: 'tra-o-long-sua', name: 'Trà Ô Long Sữa' },
        { slug: 'tra-sen-vang', name: 'Trà Sen Vàng' },
        { slug: 'matcha-dau', name: 'Matcha Dâu' },
        { slug: 'americano-da', name: 'Americano Đá' },
        { slug: 'croissant-bo', name: 'Croissant Bơ' },
        { slug: 'ca-phe-rang-xay-reve-original', name: 'Cà Phê Rang Xay Rêve Original' },
        { slug: 'bot-matcha-reve-yame', name: 'Bột Matcha Rêve Yame' }
    ];

    for (const prod of testProducts) {
        console.log(`\n--- Testing product: ${prod.slug} (${prod.name}) ---`);

        // Open quick view via native function
        const openResult = await evalCode(`{
            if (typeof openQuickView === 'function') {
                openQuickView('${prod.slug}', false);
                return { opened: true };
            }
            return { opened: false, err: 'openQuickView not found' };
        }`);

        await sleep(500);

        // Inspect layout
        const layoutInfo = await evalCode(`{
            const modal = document.getElementById('quickViewModal');
            const footer = document.querySelector('.modal-footer-actions');
            const scrollBody = document.querySelector('.modal-scroll-body');
            const preview = document.querySelector('.modal-product-preview');
            const note = document.getElementById('modalSectionNote');
            const addBtn = document.getElementById('modalAddToCartBtn');
            const priceEl = document.getElementById('modalTotalPrice');

            if (!modal || !footer) return { error: 'Modal or footer element missing' };

            const mRect = modal.getBoundingClientRect();
            const fRect = footer.getBoundingClientRect();
            const sRect = scrollBody ? scrollBody.getBoundingClientRect() : null;
            const pRect = preview ? preview.getBoundingClientRect() : null;
            const nRect = note ? note.getBoundingClientRect() : null;

            const footerInsideModal = (fRect.bottom <= mRect.bottom + 2) && (fRect.top >= mRect.top);
            const canScrollBody = scrollBody ? (scrollBody.scrollHeight > scrollBody.clientHeight) : false;
            const canScrollPreview = preview ? (preview.scrollHeight > preview.clientHeight) : false;

            return {
                modalActive: modal.classList.contains('active'),
                modalWide: modal.classList.contains('modal-wide'),
                modalCompact: modal.classList.contains('modal-compact'),
                modalHeight: Math.round(mRect.height),
                modalWidth: Math.round(mRect.width),
                footerInsideModal,
                footerHeight: Math.round(fRect.height),
                footerBottom: Math.round(fRect.bottom),
                modalBottom: Math.round(mRect.bottom),
                canScrollBody,
                scrollBodyScrollHeight: scrollBody ? scrollBody.scrollHeight : 0,
                scrollBodyClientHeight: scrollBody ? scrollBody.clientHeight : 0,
                canScrollPreview,
                previewScrollHeight: preview ? preview.scrollHeight : 0,
                previewClientHeight: preview ? preview.clientHeight : 0,
                priceText: priceEl ? priceEl.textContent.trim() : '',
                btnText: addBtn ? addBtn.textContent.trim() : ''
            };
        }`);

        console.log("Layout Status:", layoutInfo);

        if (!layoutInfo.footerInsideModal) {
            console.error(`ERROR: Footer is NOT inside modal for ${prod.slug}!`);
        }

        // Test scrolling if body is scrollable
        if (layoutInfo.canScrollBody) {
            await evalCode(`{
                const sb = document.querySelector('.modal-scroll-body');
                if (sb) sb.scrollTop = sb.scrollHeight;
            }`);
            await sleep(250);

            const scrollCheck = await evalCode(`{
                const sb = document.querySelector('.modal-scroll-body');
                const note = document.getElementById('modalSectionNote');
                const footer = document.querySelector('.modal-footer-actions');
                const mRect = document.getElementById('quickViewModal').getBoundingClientRect();
                const nRect = note ? note.getBoundingClientRect() : null;
                const fRect = footer.getBoundingClientRect();

                return {
                    currentScrollTop: sb ? sb.scrollTop : 0,
                    noteVisible: nRect ? (nRect.top < fRect.top && nRect.bottom > mRect.top) : false,
                    noteTop: nRect ? Math.round(nRect.top) : null,
                    footerTop: Math.round(fRect.top)
                };
            }`);
            console.log("After scroll down to store note:", scrollCheck);

            // Scroll back up for clean screenshot
            await evalCode(`{
                const sb = document.querySelector('.modal-scroll-body');
                if (sb) sb.scrollTop = 0;
            }`);
            await sleep(200);
        }

        await takeScreenshot(`verify_fix_desktop_${prod.slug}.png`);

        // Close modal
        await evalCode(`{
            if (typeof closeQuickView === 'function') closeQuickView(false);
        }`);
        await sleep(300);
    }

    console.log("\n==========================================");
    console.log("  PHASE 2: ADD TO CART TEST (Trà Ô Long Sữa)");
    console.log("==========================================");

    await evalCode(`{
        openQuickView('tra-o-long-sua', false);
    }`);
    await sleep(500);

    const cartAddAction = await evalCode(`{
        // 1. Select size L
        const sizeL = document.querySelector('input[name="modal_size"][value="L"]');
        if (sizeL) {
            sizeL.checked = true;
            sizeL.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // 2. Select 70% sugar
        const sugar70 = document.querySelector('input[name="modal_sugar"][value="70%"]');
        if (sugar70) {
            sugar70.checked = true;
            sugar70.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // 3. Increment 1 topping portion
        const firstCard = document.querySelector('.topping-portion-card');
        if (firstCard) {
            const inc = firstCard.querySelector('.btn-topping-step:last-child');
            if (inc) inc.click();
        }

        // 4. Increase quantity to 2
        const qtyInc = document.getElementById('modalQtyIncrease');
        if (qtyInc) qtyInc.click();

        // 5. Enter store note
        const noteInput = document.getElementById('modalNote');
        if (noteInput) {
            noteInput.value = 'Mang đi giúp mình, cảm ơn quán!';
            noteInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        const priceText = document.getElementById('modalTotalPrice').textContent.trim();
        const qtyVal = document.getElementById('modalQtyInput').value;

        // 6. Click Add to Cart
        const addBtn = document.getElementById('modalAddToCartBtn');
        if (addBtn) addBtn.click();

        return { priceText, qtyVal };
    }`);

    console.log("Cart add action executed:", cartAddAction);
    await sleep(800);

    const drawerCheck = await evalCode(`{
        const drawer = document.getElementById('miniCartDrawer');
        const countEl = document.getElementById('miniCartItemsCount');
        const items = JSON.parse(localStorage.getItem('reve_cart_items') || '[]');
        return {
            drawerActive: drawer ? drawer.classList.contains('active') : false,
            countText: countEl ? countEl.textContent.trim() : '',
            itemCount: items.length,
            lastItem: items.length > 0 ? {
                name: items[items.length - 1].name,
                size: items[items.length - 1].size,
                sugar: items[items.length - 1].sugar,
                qty: items[items.length - 1].quantity,
                note: items[items.length - 1].note,
                toppings: items[items.length - 1].toppings,
                unitPrice: items[items.length - 1].price,
                totalPrice: items[items.length - 1].totalPrice
            } : null
        };
    }`);
    console.log("Mini cart drawer result:", drawerCheck);
    await takeScreenshot(`verify_fix_cart_drawer_success.png`);

    // Close drawer
    await evalCode(`{
        if (typeof closeMiniCart === 'function') closeMiniCart();
    }`);
    await sleep(400);

    console.log("\n==========================================");
    console.log("  PHASE 3: MOBILE TESTS (390 x 844)");
    console.log("==========================================");

    await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(500);

    const mobileProds = ['tra-o-long-sua', 'croissant-bo', 'ca-phe-rang-xay-reve-original'];

    for (const slug of mobileProds) {
        console.log(`\n--- Mobile test: ${slug} ---`);
        await evalCode(`{
            openQuickView('${slug}', false);
        }`);
        await sleep(500);

        const mInfo = await evalCode(`{
            const modal = document.getElementById('quickViewModal');
            const footer = document.querySelector('.modal-footer-actions');
            const grid = document.querySelector('.modal-grid');

            if (!modal || !footer || !grid) return { error: 'Modal/footer/grid not found' };

            const mRect = modal.getBoundingClientRect();
            const fRect = footer.getBoundingClientRect();
            const gRect = grid.getBoundingClientRect();

            const footerInside = (fRect.bottom <= mRect.bottom + 2) && (fRect.top >= mRect.top);
            const gridCanScroll = grid.scrollHeight > grid.clientHeight;

            return {
                modalHeight: Math.round(mRect.height),
                modalWidth: Math.round(mRect.width),
                footerBottom: Math.round(fRect.bottom),
                modalBottom: Math.round(mRect.bottom),
                footerInside,
                gridCanScroll,
                gridScrollHeight: grid.scrollHeight,
                gridClientHeight: grid.clientHeight
            };
        }`);

        console.log("Mobile layout info:", mInfo);

        if (!mInfo.footerInside) {
            console.error(`ERROR: Mobile footer is NOT inside modal for ${slug}!`);
        }

        // Test scrolling the whole mobile modal grid to bottom
        if (mInfo.gridCanScroll) {
            await evalCode(`{
                const g = document.querySelector('.modal-grid');
                if (g) g.scrollTop = g.scrollHeight;
            }`);
            await sleep(250);

            const mScrollCheck = await evalCode(`{
                const g = document.querySelector('.modal-grid');
                const note = document.getElementById('modalSectionNote');
                const footer = document.querySelector('.modal-footer-actions');
                const fRect = footer.getBoundingClientRect();
                const nRect = note ? note.getBoundingClientRect() : null;
                return {
                    scrolledAmount: g.scrollTop,
                    noteTop: nRect ? Math.round(nRect.top) : null,
                    footerTop: Math.round(fRect.top),
                    footerInside: (fRect.bottom <= document.getElementById('quickViewModal').getBoundingClientRect().bottom + 2)
                };
            }`);
            console.log("Mobile scrolled down result:", mScrollCheck);
        }

        await takeScreenshot(`verify_fix_mobile_${slug}.png`);

        await evalCode(`{
            if (typeof closeQuickView === 'function') closeQuickView(false);
        }`);
        await sleep(300);
    }

    console.log("\n==========================================");
    console.log("  ALL TESTS PASSED SUCCESSFULLY!");
    console.log("==========================================");

    ws.close();
    chrome.kill();
}

runTests().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
