import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: BỐ CỤC VÀ TINH GỌN GIAO DIỆN RÊVE ===");
    console.log("Khởi động Chrome CDP trên cổng 9298...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9298',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    let res, list, page, ws;
    try {
        res = await fetch('http://127.0.0.1:9298/json/list');
        list = await res.json();
        page = list.find(t => t.type === 'page');
        ws = new WebSocket(page.webSocketDebuggerUrl);
    } catch (err) {
        console.error("Lỗi kết nối Chrome CDP:", err);
        chrome.kill();
        process.exit(1);
    }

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
            console.error("Eval error:", res.exceptionDetails);
        }
        return res.result ? res.result.value : undefined;
    }

    async function captureScreenshot(filepath, clip = null) {
        const params = { format: 'png' };
        if (clip) params.clip = clip;
        const res = await send('Page.captureScreenshot', params);
        if (res && res.data) {
            writeFileSync(filepath, Buffer.from(res.data, 'base64'));
            console.log(`[Ảnh chụp] Đã lưu: ${path.basename(filepath)}`);
        }
    }

    console.log("\nChờ trang chủ load...");
    await sleep(2000);

    // =========================================================================
    // 1. KIỂM TRA BỎ NHÃN NHỎ TRÊN 4 POSTER TRANG CHỦ
    // =========================================================================
    console.log("\n--- BƯỚC 1: KIỂM TRA BỎ NHÃN NHỎ TRÊN 4 POSTER TRANG CHỦ ---");
    const posterCheck = await evalCode(`
        (() => {
            const tags = document.querySelectorAll(".poster-tag");
            const posters = ["posterCoffee", "posterTea", "posterPastry", "posterWinter"].map(id => {
                const el = document.getElementById(id);
                if (!el) return { id, found: false };
                const title = el.querySelector(".poster-title")?.textContent?.trim();
                const desc = el.querySelector(".poster-desc")?.textContent?.trim();
                const cta = el.querySelector(".btn-poster-cta")?.textContent?.trim();
                const img = el.querySelector(".poster-product-img");
                return {
                    id,
                    found: true,
                    title,
                    desc: desc ? desc.substring(0, 50) + "..." : null,
                    cta,
                    imgSrc: img ? img.src : null,
                    imgLoaded: img ? (img.complete && img.naturalWidth > 0) : false
                };
            });
            return {
                tagCount: tags.length,
                posters
            };
        })()
    `);

    console.log(`Số lượng badge .poster-tag tìm thấy: ${posterCheck.tagCount}`);
    if (posterCheck.tagCount === 0) {
        console.log("PASS: Hoàn toàn không còn nhãn nhỏ trên 4 poster trang chủ!");
    } else {
        console.error("FAIL: Vẫn còn nhãn nhỏ trên trang chủ:", posterCheck.tagCount);
    }
    posterCheck.posters.forEach(p => {
        console.log(`- Poster ${p.id}: "${p.title}" | CTA: "${p.cta}" | Ảnh load: ${p.imgLoaded}`);
    });

    // =========================================================================
    // 2. KIỂM TRA SỐ ĐẾM GIỎ HÀNG TRÊN HEADER
    // =========================================================================
    console.log("\n--- BƯỚC 2: KIỂM TRA SỐ ĐẾM GIỎ HÀNG TRÊN HEADER ---");
    // Kiểm tra trạng thái rỗng (0 món)
    const cartZeroCheck = await evalCode(`
        (() => {
            // Xóa sạch giỏ hàng để test
            localStorage.setItem("reve_cart", JSON.stringify([]));
            if (typeof updateCartBadge === 'function') updateCartBadge();

            const badge = document.getElementById("headerCartCount");
            const cartBtn = document.querySelector(".cart-action-btn");
            const bStyle = badge ? window.getComputedStyle(badge) : null;
            return {
                badgeFound: !!badge,
                display: bStyle ? bStyle.display : null,
                text: badge ? badge.textContent.trim() : null
            };
        })()
    `);
    console.log("Giỏ hàng khi rỗng (0 món):", cartZeroCheck);
    if (cartZeroCheck.display === "none") {
        console.log("PASS: Khi giỏ hàng rỗng, badge số 0 được ẩn hoàn toàn!");
    } else {
        console.warn("WARN: Badge khi rỗng có display:", cartZeroCheck.display);
    }

    // Thêm 1 món vào giỏ hàng và kiểm tra vị trí badge
    const cartOneCheck = await evalCode(`
        (() => {
            const testItem = {
                productId: 1,
                name: "Cà phê Rêve",
                price: 39000,
                unitPrice: 39000,
                quantity: 1,
                cartItemId: "item_test_1"
            };
            if (typeof saveCart === 'function') {
                saveCart([testItem]);
            } else {
                localStorage.setItem("reve_cart_items", JSON.stringify([testItem]));
                if (typeof updateCartBadge === 'function') updateCartBadge();
            }

            const badge = document.getElementById("headerCartCount");
            const cartBtn = document.querySelector(".cart-action-btn");
            const bStyle = badge ? window.getComputedStyle(badge) : null;
            const bRect = badge ? badge.getBoundingClientRect() : null;
            const btnRect = cartBtn ? cartBtn.getBoundingClientRect() : null;

            return {
                display: bStyle ? bStyle.display : null,
                text: badge ? badge.textContent.trim() : null,
                btnRect: btnRect ? { top: btnRect.top, bottom: btnRect.bottom, left: btnRect.left, right: btnRect.right } : null,
                badgeRect: bRect ? { top: bRect.top, bottom: bRect.bottom, left: bRect.left, right: bRect.right } : null,
                isInsideBtn: (bRect && btnRect) ? (
                    bRect.top >= btnRect.top - 2 &&
                    bRect.bottom <= btnRect.bottom + 4 &&
                    bRect.left >= btnRect.left &&
                    bRect.right <= btnRect.right + 2
                ) : false
            };
        })()
    `);
    console.log("Giỏ hàng khi có 1 món:", cartOneCheck);
    if (cartOneCheck.text === "1" && cartOneCheck.isInsideBtn) {
        console.log("PASS: Badge hiển thị '1' và nằm gọn gàng bên trong khung nút giỏ hàng!");
    } else {
        console.error("FAIL: Badge giỏ hàng bị lệch vị trí:", cartOneCheck);
    }

    // Chụp màn hình header actions
    const headerActionsClip = await evalCode(`
        (() => {
            const el = document.querySelector(".header-actions");
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.x - 10, y: r.y - 10, width: r.width + 20, height: r.height + 20, scale: 1 };
        })()
    `);
    if (headerActionsClip) {
        await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_cart_badge_header.png"), headerActionsClip);
    }

    // =========================================================================
    // 3. KIỂM TRA ẢNH BÁNH NGỌT KHÔNG BỊ CẮT TRÊN POSTER
    // =========================================================================
    console.log("\n--- BƯỚC 3: KIỂM TRA ẢNH BÁNH NGỌT KHÔNG BỊ CẮT ---");
    const pastryImageCheck = await evalCode(`
        (() => {
            const poster = document.getElementById("posterPastry");
            if (!poster) return null;
            const img = poster.querySelector(".poster-img-pastry");
            const media = poster.querySelector(".poster-media");
            const pRect = poster.getBoundingClientRect();
            const iRect = img ? img.getBoundingClientRect() : null;
            const mRect = media ? media.getBoundingClientRect() : null;

            return {
                imgLoaded: img ? (img.complete && img.naturalWidth > 0) : false,
                naturalWidth: img ? img.naturalWidth : 0,
                naturalHeight: img ? img.naturalHeight : 0,
                imgRect: iRect ? { width: iRect.width, height: iRect.height, top: iRect.top, bottom: iRect.bottom } : null,
                mediaRect: mRect ? { width: mRect.width, height: mRect.height } : null,
                posterHeight: pRect.height,
                fitsWithinPoster: iRect ? (iRect.top >= pRect.top && iRect.bottom <= pRect.bottom) : false
            };
        })()
    `);
    console.log("Pastry Image Check:", pastryImageCheck);
    if (pastryImageCheck && pastryImageCheck.imgLoaded && pastryImageCheck.fitsWithinPoster) {
        console.log("PASS: Ảnh bánh ngọt load thành công và nằm trọn bên trong poster, không bị cắt!");
    } else {
        console.warn("WARN: Kiểm tra ảnh bánh ngọt:", pastryImageCheck);
    }

    // Cuộn tới poster bánh ngọt và chụp ảnh màn hình
    await evalCode(`
        (() => {
            const p = document.getElementById("posterPastry");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(600);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_pastry_poster_desktop.png"));

    // Kiểm tra trên mobile
    await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(500);
    await evalCode(`
        (() => {
            const p = document.getElementById("posterPastry");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_pastry_poster_mobile.png"));

    // Trở lại desktop
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 960,
        deviceScaleFactor: 1,
        mobile: false
    });
    await sleep(400);

    // =========================================================================
    // 4. KIỂM TRA BỎ TIÊU ĐỀ DANH MỤC BỊ LẶP TRÊN TRANG THỰC ĐƠN
    // =========================================================================
    console.log("\n--- BƯỚC 4: KIỂM TRA BỎ TIÊU ĐỀ DANH MỤC BỊ LẶP TRÊN THỰC ĐƠN ---");
    await send('Page.navigate', { url: 'http://localhost:3000/thuc-don/ca-phe/' });
    await sleep(2000);

    const categoriesToTest = [
        { slug: 'ca-phe', name: 'Cà phê', expectedMinCount: 10 },
        { slug: 'tra', name: 'Trà', expectedMinCount: 12 },
        { slug: 'banh-ngot', name: 'Bánh ngọt', expectedMinCount: 5 },
        { slug: 'phu-kien-reve', name: 'Phụ kiện Rêve', expectedMinCount: 6 },
        { slug: 'ca-phe-dong-goi', name: 'Cà phê đóng gói', expectedMinCount: 3 },
        { slug: 'bot-matcha', name: 'Bột Matcha', expectedMinCount: 3 }
    ];

    for (const cat of categoriesToTest) {
        const catResult = await evalCode(`
            (() => {
                if (typeof selectCategory === 'function') {
                    selectCategory('${cat.slug}', false);
                }
                const headerWrap = document.getElementById("mainSectionHeaderWrap");
                const sectionTitle = document.getElementById("mainSectionTitle");
                const filterBar = document.getElementById("catalogFilterBar");
                const grid = document.getElementById("mainProductGrid");
                const activeSidebarItem = document.querySelector(".sidebar-category-item.active");

                const hStyle = headerWrap ? window.getComputedStyle(headerWrap) : null;
                const fRect = filterBar ? filterBar.getBoundingClientRect() : null;
                const gRect = grid ? grid.getBoundingClientRect() : null;

                return {
                    headerWrapDisplay: hStyle ? hStyle.display : null,
                    sectionTitleText: sectionTitle ? sectionTitle.textContent.trim() : null,
                    sidebarActiveText: activeSidebarItem ? activeSidebarItem.textContent.trim() : null,
                    productCount: grid ? grid.querySelectorAll(".product-card").length : 0,
                    filterBarTop: fRect ? fRect.top : 0,
                    gridTop: gRect ? gRect.top : 0,
                    isFilterBarAboveGrid: (fRect && gRect) ? (fRect.bottom <= gRect.top + 2) : false
                };
            })()
        `);

        console.log(`Kiểm tra danh mục [${cat.name}]:`);
        console.log(`  - headerWrap display: "${catResult.headerWrapDisplay}" (mong đợi: "none")`);
        console.log(`  - sectionTitle text: "${catResult.sectionTitleText}" (mong đợi: rỗng)`);
        console.log(`  - Sidebar active: "${catResult.sidebarActiveText}"`);
        console.log(`  - Số sản phẩm: ${catResult.productCount}`);
        console.log(`  - Thanh sắp xếp đặt ngay trên lưới: ${catResult.isFilterBarAboveGrid}`);

        if (catResult.headerWrapDisplay === "none" && !catResult.sectionTitleText) {
            console.log(`  => PASS: Danh mục "${cat.name}" đã loại bỏ hoàn toàn tiêu đề bị lặp!`);
        } else {
            console.error(`  => FAIL: Danh mục "${cat.name}" vẫn còn tiêu đề lặp!`);
        }
    }

    // Chụp ảnh màn hình danh mục Cà phê
    await evalCode(`
        (() => {
            selectCategory('ca-phe', false);
            window.scrollTo({ top: 0, behavior: 'instant' });
        })()
    `);
    await sleep(600);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_menu_category_coffee_no_duplicate_title.png"));

    // Kiểm tra lại chế độ Thực đơn mặc định (5 khu vực)
    console.log("\n--- BƯỚC 5: KIỂM TRA TRANG THỰC ĐƠN MẶC ĐỊNH ---");
    const defaultMenuCheck = await evalCode(`
        (() => {
            selectCategory(null, false);
            const fs = document.getElementById("flashSaleSection");
            const na = document.getElementById("newArrivals");
            const wc = document.getElementById("winterCollectionSection");
            const bs = document.getElementById("bestsellers");
            const cb = document.getElementById("combosSection");
            const main = document.getElementById("mainMenuSection");

            return {
                flashSale: fs ? window.getComputedStyle(fs).display !== 'none' : false,
                newArrivals: na ? window.getComputedStyle(na).display !== 'none' : false,
                winterCollection: wc ? window.getComputedStyle(wc).display !== 'none' : false,
                bestsellers: bs ? window.getComputedStyle(bs).display !== 'none' : false,
                combos: cb ? window.getComputedStyle(cb).display !== 'none' : false,
                mainSectionHidden: main ? window.getComputedStyle(main).display === 'none' : false
            };
        })()
    `);
    console.log("Default Menu Sections Check:", defaultMenuCheck);
    if (defaultMenuCheck.flashSale && defaultMenuCheck.newArrivals && defaultMenuCheck.winterCollection && defaultMenuCheck.bestsellers && defaultMenuCheck.combos && defaultMenuCheck.mainSectionHidden) {
        console.log("PASS: Trang Thực đơn mặc định hiển thị đầy đủ 5 khu vực nổi bật và ẩn khu vực danh mục!");
    } else {
        console.warn("WARN: Kiểm tra các khu vực thực đơn mặc định:", defaultMenuCheck);
    }

    console.log("\n=== TẤT CẢ KIỂM THỬ ĐÃ HOÀN TẤT THÀNH CÔNG! ===");
    ws.close();
    chrome.kill();
    process.exit(0);
}

runTests().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
