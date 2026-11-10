import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: ĐIỀU CHỈNH TRANG THỰC ĐƠN RÊVE ===");
    console.log("Khởi động Chrome CDP trên cổng 9296...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9296',
        '--window-size=1440,960',
        'http://localhost:3000/thuc-don/'
    ]);

    await sleep(2500);

    const res = await fetch('http://127.0.0.1:9296/json/list');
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
        const res = await send('Runtime.evaluate', {
            expression,
            returnByValue: true,
            awaitPromise: true
        });
        if (res.exceptionDetails) {
            console.error("Eval Error:", res.exceptionDetails);
        }
        return res.result?.value;
    }

    async function captureScreenshot(filename, clip = null) {
        const params = { format: 'png' };
        if (clip) params.clip = clip;
        const result = await send('Page.captureScreenshot', params);
        if (result && result.data) {
            const buf = Buffer.from(result.data, 'base64');
            const fullPath = path.join(ARTIFACTS_DIR, filename);
            writeFileSync(fullPath, buf);
            console.log(`[Ảnh chụp] Đã lưu: ${filename}`);
        }
    }

    // --------------------------------------------------------------------------
    // Test 1: Kiểm tra trang Thực đơn mặc định (/thuc-don/)
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 1: Kiểm tra trang Thực đơn mặc định (/thuc-don/) ---");
    await sleep(1000);

    const defaultState = await evalCode(`(() => {
        const sec1 = document.getElementById("flashSaleSection");
        const sec2 = document.getElementById("newArrivals");
        const sec3 = document.getElementById("winterCollectionSection");
        const sec4 = document.getElementById("bestsellers");
        const sec5 = document.getElementById("combosSection");
        const mainMenu = document.getElementById("mainMenuSection");
        const mainGrid = document.getElementById("mainProductGrid");
        const activeItems = document.querySelectorAll(".category-item.active");

        return {
            sec1_flashSale_visible: sec1 ? sec1.style.display !== 'none' && sec1.offsetHeight > 0 : false,
            sec2_newArrivals_visible: sec2 ? sec2.style.display !== 'none' && sec2.offsetHeight > 0 : false,
            sec3_winter_visible: sec3 ? sec3.style.display !== 'none' && sec3.offsetHeight > 0 : false,
            sec4_bestsellers_visible: sec4 ? sec4.style.display !== 'none' && sec4.offsetHeight > 0 : false,
            sec5_combos_visible: sec5 ? sec5.style.display !== 'none' && sec5.offsetHeight > 0 : false,
            mainMenuSection_hidden: mainMenu ? mainMenu.style.display === 'none' : true,
            mainProductGrid_cardCount: mainGrid ? mainGrid.querySelectorAll('.product-card').length : 0,
            activeCategoryItemCount: activeItems.length,
            sidebarCategoriesCount: document.querySelectorAll('.category-item').length
        };
    })()`);
    console.log("Trạng thái mặc định:", defaultState);

    if (!defaultState.sec1_flashSale_visible || !defaultState.sec2_newArrivals_visible ||
        !defaultState.sec3_winter_visible || !defaultState.sec4_bestsellers_visible ||
        !defaultState.sec5_combos_visible || !defaultState.mainMenuSection_hidden ||
        defaultState.mainProductGrid_cardCount !== 0 || defaultState.activeCategoryItemCount !== 0) {
        throw new Error("LỖI TEST 1: Trang thực đơn mặc định không hiển thị đúng 5 khu vực nổi bật hoặc vẫn hiện lưới sản phẩm phía dưới!");
    }
    console.log("=> PASS TEST 1: Đúng 5 khu vực nổi bật, không hiển thị lưới 47 món phía dưới!");

    await captureScreenshot("verify_menu_default_5_sections.png");

    // --------------------------------------------------------------------------
    // Test 2: Chọn danh mục "Cà phê" (11 món)
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 2: Chọn danh mục Cà phê ---");
    await evalCode(`navigateToCategory('ca-phe');`);
    await sleep(800);

    const coffeeState = await evalCode(`(() => {
        const sec1 = document.getElementById("flashSaleSection");
        const sec2 = document.getElementById("newArrivals");
        const sec3 = document.getElementById("winterCollectionSection");
        const sec4 = document.getElementById("bestsellers");
        const sec5 = document.getElementById("combosSection");
        const mainMenu = document.getElementById("mainMenuSection");
        const mainGrid = document.getElementById("mainProductGrid");
        const activeItem = document.querySelector(".category-item.active");
        const titleEl = document.getElementById("mainSectionTitle");

        return {
            sec1_flashSale_hidden: sec1 ? sec1.style.display === 'none' : true,
            sec2_newArrivals_hidden: sec2 ? sec2.style.display === 'none' : true,
            sec3_winter_hidden: sec3 ? sec3.style.display === 'none' : true,
            sec4_bestsellers_hidden: sec4 ? sec4.style.display === 'none' : true,
            sec5_combos_hidden: sec5 ? sec5.style.display === 'none' : true,
            mainMenu_visible: mainMenu ? mainMenu.style.display !== 'none' && mainMenu.offsetHeight > 0 : false,
            title: titleEl ? titleEl.textContent.trim() : "",
            cardCount: mainGrid ? mainGrid.querySelectorAll('.product-card').length : 0,
            activeCatId: activeItem ? activeItem.getAttribute('data-category') : "",
            currentPath: window.location.pathname
        };
    })()`);
    console.log("Trạng thái danh mục Cà phê:", coffeeState);

    if (!coffeeState.sec1_flashSale_hidden || !coffeeState.sec5_combos_hidden ||
        !coffeeState.mainMenu_visible || coffeeState.cardCount !== 11 ||
        coffeeState.activeCatId !== 'ca-phe') {
        throw new Error(`LỖI TEST 2: Danh mục Cà phê hiển thị sai: cardCount=${coffeeState.cardCount} (cần 11)`);
    }
    console.log("=> PASS TEST 2: Cà phê hiển thị đúng 11 sản phẩm, ẩn 5 khu vực nổi bật, active Cà phê trên sidebar!");

    await captureScreenshot("verify_menu_category_coffee_11.png");

    // --------------------------------------------------------------------------
    // Test 3: Chọn danh mục "Trà" (14 món)
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 3: Chọn danh mục Trà ---");
    await evalCode(`navigateToCategory('tra');`);
    await sleep(800);

    const teaState = await evalCode(`(() => {
        const mainMenu = document.getElementById("mainMenuSection");
        const mainGrid = document.getElementById("mainProductGrid");
        const activeItem = document.querySelector(".category-item.active");
        const titleEl = document.getElementById("mainSectionTitle");

        return {
            mainMenu_visible: mainMenu ? mainMenu.style.display !== 'none' : false,
            title: titleEl ? titleEl.textContent.trim() : "",
            cardCount: mainGrid ? mainGrid.querySelectorAll('.product-card').length : 0,
            activeCatId: activeItem ? activeItem.getAttribute('data-category') : "",
            currentPath: window.location.pathname
        };
    })()`);
    console.log("Trạng thái danh mục Trà:", teaState);

    if (!teaState.mainMenu_visible || teaState.cardCount !== 14 || teaState.activeCatId !== 'tra') {
        throw new Error(`LỖI TEST 3: Danh mục Trà hiển thị sai: cardCount=${teaState.cardCount} (cần 14)`);
    }
    console.log("=> PASS TEST 3: Trà hiển thị đúng 14 sản phẩm, active Trà trên sidebar!");

    await captureScreenshot("verify_menu_category_tea_14.png");

    // --------------------------------------------------------------------------
    // Test 4: Kiểm tra 4 danh mục còn lại
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 4: Kiểm tra các danh mục còn lại ---");
    const otherCats = [
        { id: "banh-ngot", expected: 8, name: "Bánh ngọt" },
        { id: "phu-kien-reve", expected: 7, name: "Phụ kiện Rêve" },
        { id: "ca-phe-dong-goi", expected: 4, name: "Cà phê đóng gói" },
        { id: "bot-matcha", expected: 3, name: "Bột Matcha" }
    ];

    for (const cat of otherCats) {
        await evalCode(`navigateToCategory('${cat.id}');`);
        await sleep(500);
        const count = await evalCode(`document.querySelectorAll('#mainProductGrid .product-card').length`);
        const active = await evalCode(`document.querySelector('.category-item.active')?.getAttribute('data-category')`);
        console.log(`- Danh mục ${cat.name} (${cat.id}): count=${count}/${cat.expected}, active=${active}`);
        if (count !== cat.expected || active !== cat.id) {
            throw new Error(`LỖI TEST 4: Danh mục ${cat.name} không khớp số lượng: count=${count}, expected=${cat.expected}`);
        }
    }
    console.log("=> PASS TEST 4: Toàn bộ 4 danh mục còn lại hiển thị đúng số lượng!");

    // --------------------------------------------------------------------------
    // Test 5: Nhấn lại "THỰC ĐƠN" trên thanh điều hướng
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 5: Nhấn lại THỰC ĐƠN trên thanh điều hướng ---");
    await evalCode(`(() => {
        const menuLink = document.querySelector('#mainNavList a[href="/thuc-don/"]');
        if (menuLink) menuLink.click();
    })()`);
    await sleep(800);

    const backToDefaultState = await evalCode(`(() => {
        const sec1 = document.getElementById("flashSaleSection");
        const sec5 = document.getElementById("combosSection");
        const mainMenu = document.getElementById("mainMenuSection");
        const activeItems = document.querySelectorAll(".category-item.active");
        return {
            sec1_visible: sec1 ? sec1.style.display !== 'none' : false,
            sec5_visible: sec5 ? sec5.style.display !== 'none' : false,
            mainMenu_hidden: mainMenu ? mainMenu.style.display === 'none' : true,
            activeCount: activeItems.length,
            path: window.location.pathname
        };
    })()`);
    console.log("Trạng thái sau khi bấm THỰC ĐƠN:", backToDefaultState);

    if (!backToDefaultState.sec1_visible || !backToDefaultState.sec5_visible ||
        !backToDefaultState.mainMenu_hidden || backToDefaultState.activeCount !== 0) {
        throw new Error("LỖI TEST 5: Bấm lại THỰC ĐƠN không trở về chế độ 5 khu vực nổi bật!");
    }
    console.log("=> PASS TEST 5: Bấm THỰC ĐƠN trở về đúng 5 khu vực nổi bật, uncheck sidebar!");

    // --------------------------------------------------------------------------
    // Test 6: Tìm kiếm sản phẩm
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 6: Tìm kiếm sản phẩm ---");
    await evalCode(`(() => {
        const input = document.getElementById("headerSearchInput");
        const btn = document.getElementById("headerSearchBtn");
        input.value = "croissant";
        btn.click();
    })()`);
    await sleep(800);

    const searchState = await evalCode(`(() => {
        const mainMenu = document.getElementById("mainMenuSection");
        const titleEl = document.getElementById("mainSectionTitle");
        const cards = Array.from(document.querySelectorAll('#mainProductGrid .product-card'));
        const sec1 = document.getElementById("flashSaleSection");
        return {
            sec1_hidden: sec1 ? sec1.style.display === 'none' : true,
            mainMenu_visible: mainMenu ? mainMenu.style.display !== 'none' : false,
            title: titleEl ? titleEl.textContent.trim() : "",
            count: cards.length,
            firstCardTitle: cards[0]?.querySelector('.product-name')?.textContent.trim()
        };
    })()`);
    console.log("Trạng thái tìm kiếm 'croissant':", searchState);

    if (!searchState.mainMenu_visible || searchState.count === 0 || !searchState.sec1_hidden) {
        throw new Error("LỖI TEST 6: Tìm kiếm không hiển thị kết quả trong mainMenuSection hoặc không ẩn 5 section!");
    }
    console.log("=> PASS TEST 6: Tìm kiếm sản phẩm hoạt động chuẩn xác!");

    // Xóa tìm kiếm quay về mặc định
    await evalCode(`resetCatalogFilters();`);
    await sleep(600);

    // --------------------------------------------------------------------------
    // Test 7: Mở trực tiếp URL danh mục (/thuc-don/ca-phe/) bằng Page.navigate
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 7: Mở trực tiếp URL /thuc-don/ca-phe/ (Reload) ---");
    await send('Page.navigate', { url: 'http://localhost:3000/thuc-don/ca-phe/' });
    await sleep(1500);

    const directUrlState = await evalCode(`(() => {
        const sec1 = document.getElementById("flashSaleSection");
        const mainMenu = document.getElementById("mainMenuSection");
        const cardCount = document.querySelectorAll('#mainProductGrid .product-card').length;
        const activeCat = document.querySelector('.category-item.active')?.getAttribute('data-category');
        return {
            sec1_hidden: sec1 ? sec1.style.display === 'none' : true,
            mainMenu_visible: mainMenu ? mainMenu.style.display !== 'none' : false,
            cardCount,
            activeCat
        };
    })()`);
    console.log("Trạng thái mở trực tiếp /thuc-don/ca-phe/:", directUrlState);

    if (!directUrlState.mainMenu_visible || directUrlState.cardCount !== 11 || directUrlState.activeCat !== 'ca-phe') {
        throw new Error("LỖI TEST 7: Mở trực tiếp URL /thuc-don/ca-phe/ không hiển thị danh mục!");
    }
    console.log("=> PASS TEST 7: Mở trực tiếp hoặc tải lại trang danh mục hoạt động hoàn hảo!");

    // --------------------------------------------------------------------------
    // Test 8: Responsive Mobile (375x812)
    // --------------------------------------------------------------------------
    console.log("\n--- TEST 8: Kiểm tra Mobile Responsive (375x812) ---");
    await send('Page.navigate', { url: 'http://localhost:3000/thuc-don/' });
    await sleep(1200);

    await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(600);

    const mobileState = await evalCode(`(() => {
        return {
            docScrollWidth: document.documentElement.scrollWidth,
            docClientWidth: document.documentElement.clientWidth,
            hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            sec1_visible: document.getElementById("flashSaleSection")?.offsetHeight > 0,
            sec5_visible: document.getElementById("combosSection")?.offsetHeight > 0,
            mainMenu_hidden: document.getElementById("mainMenuSection")?.style.display === 'none'
        };
    })()`);
    console.log("Trạng thái mobile:", mobileState);

    if (mobileState.hasHorizontalScroll || !mobileState.sec1_visible || !mobileState.mainMenu_hidden) {
        throw new Error("LỖI TEST 8: Giao diện mobile bị lỗi cuộn ngang hoặc hiển thị sai section!");
    }
    console.log("=> PASS TEST 8: Mobile hoạt động mượt mà, không cuộn ngang!");

    await captureScreenshot("verify_menu_mobile_view.png");

    console.log("\n=== TẤT CẢ 8 TEST CASES ĐÃ ĐẠT 100% ===");
    ws.close();
    chrome.kill();
    process.exit(0);
}

runTests().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
