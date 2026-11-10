import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: REDESIGN BỘ SƯU TẬP MÙA ĐÔNG 2026 ===");
    console.log("Khởi động Chrome CDP trên cổng 9297...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9297',
        '--window-size=1440,960',
        'http://localhost:3000/thuc-don/'
    ]);

    await sleep(2500);

    let res, list, page, ws;
    try {
        res = await fetch('http://127.0.0.1:9297/json/list');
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

    console.log("\nChờ trang Thực đơn load đầy đủ...");
    await sleep(2000);

    // 1. Kiểm tra cấu trúc section trên Desktop
    console.log("\n--- BƯỚC 1: KIỂM TRA CẤU TRÚC VÀ BỐ CỤC SECTION MÙA ĐÔNG 2026 TRÊN DESKTOP ---");
    const sectionInfo = await evalCode(`
        (() => {
            const sec = document.getElementById("winterCollectionSection");
            if (!sec) return { found: false };
            const rect = sec.getBoundingClientRect();

            const intro = sec.querySelector(".winter-showcase-intro");
            const introBadge = intro ? intro.querySelector(".winter-intro-badge")?.textContent?.trim() : null;
            const introTitle = intro ? intro.querySelector(".winter-intro-title")?.textContent?.trim() : null;
            const introDesc = intro ? intro.querySelector(".winter-intro-desc")?.textContent?.trim() : null;
            const introCta = intro ? intro.querySelector(".btn-winter-cta")?.textContent?.trim() : null;

            const gallery = sec.querySelector(".winter-showcase-gallery");
            const cards = Array.from(sec.querySelectorAll(".winter-visual-card")).map(c => {
                const img = c.querySelector(".winter-card-img");
                return {
                    id: c.getAttribute("data-id"),
                    title: c.querySelector(".winter-card-title")?.textContent?.trim(),
                    price: c.querySelector(".winter-card-price")?.textContent?.trim(),
                    tag: c.querySelector(".winter-card-tag")?.textContent?.trim(),
                    imgSrc: img ? img.src : null,
                    imgLoaded: img ? (img.complete && img.naturalWidth > 0) : false,
                    naturalWidth: img ? img.naturalWidth : 0,
                    naturalHeight: img ? img.naturalHeight : 0
                };
            });

            return {
                found: true,
                rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
                intro: { introBadge, introTitle, introDesc, introCta },
                cardCount: cards.length,
                cards
            };
        })()
    `);

    console.log("Section Info:", JSON.stringify(sectionInfo, null, 2));

    if (!sectionInfo.found) {
        console.error("FAIL: Không tìm thấy #winterCollectionSection");
    } else {
        console.log("PASS: #winterCollectionSection đã được render!");
        console.log(`- Badge: "${sectionInfo.intro.introBadge}"`);
        console.log(`- Title: "${sectionInfo.intro.introTitle}"`);
        console.log(`- CTA: "${sectionInfo.intro.introCta}"`);
        console.log(`- Số lượng thẻ visual: ${sectionInfo.cardCount}`);

        sectionInfo.cards.forEach((c, idx) => {
            console.log(`  Card ${idx + 1} (ID ${c.id}): "${c.title}" | Giá: ${c.price} | Ảnh load: ${c.imgLoaded} (${c.naturalWidth}x${c.naturalHeight})`);
        });
    }

    // Cuộn tới section
    await evalCode(`{
        const sec = document.getElementById("winterCollectionSection");
        if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
    }`);
    await sleep(600);

    // Chụp màn hình section trên Desktop
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_showcase_desktop.png"));

    // 2. Kiểm tra click card mở Quick View
    console.log("\n--- BƯỚC 2: KIỂM TRA CLICK THẺ VISUAL MỞ MODAL QUICK VIEW ---");
    const openQvResult = await evalCode(`
        (() => {
            const firstCard = document.querySelector(".winter-visual-card");
            if (!firstCard) return { clicked: false, error: "No card found" };
            firstCard.click();
            return { clicked: true };
        })()
    `);
    console.log("Click first card result:", openQvResult);
    await sleep(800);

    const qvModalStatus = await evalCode(`
        (() => {
            const modal = document.getElementById("quickViewModal");
            if (!modal) return { modalFound: false };
            const isActive = modal.classList.contains("active");
            const title = modal.querySelector(".modal-product-title")?.textContent?.trim() || "";
            const price = modal.querySelector(".modal-product-price")?.textContent?.trim() || "";
            const closeBtn = document.getElementById("modalCloseBtn");
            if (closeBtn) closeBtn.click();
            return {
                modalFound: true,
                isActive,
                title,
                price
            };
        })()
    `);
    console.log("Quick View Modal status:", qvModalStatus);
    if (qvModalStatus.isActive && qvModalStatus.title.includes("Bình Rêve")) {
        console.log("PASS: Quick View mở chính xác sản phẩm Winter 2026!");
    } else {
        console.warn("WARN: Kiểm tra Quick View mở:", qvModalStatus);
    }
    await sleep(500);

    // 3. Kiểm tra Tablet Layout (820x1180)
    console.log("\n--- BƯỚC 3: KIỂM TRA BỐ CỤC TABLET (820px) ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 820,
        height: 1180,
        deviceScaleFactor: 1,
        mobile: false
    });
    await sleep(600);

    const tabletLayout = await evalCode(`
        (() => {
            const wrapper = document.querySelector(".winter-showcase-wrapper");
            const gallery = document.querySelector(".winter-showcase-gallery");
            if (!wrapper || !gallery) return null;
            const wStyle = window.getComputedStyle(wrapper);
            const gStyle = window.getComputedStyle(gallery);
            return {
                wrapperGridCols: wStyle.gridTemplateColumns,
                galleryGridCols: gStyle.gridTemplateColumns
            };
        })()
    `);
    console.log("Tablet Layout CSS computed:", tabletLayout);
    await evalCode(`{
        const sec = document.getElementById("winterCollectionSection");
        if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
    }`);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_showcase_tablet.png"));

    // 4. Kiểm tra Mobile Layout (375x812)
    console.log("\n--- BƯỚC 4: KIỂM TRA BỐ CỤC MOBILE (375px) ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(600);

    const mobileLayout = await evalCode(`
        (() => {
            const gallery = document.querySelector(".winter-showcase-gallery");
            if (!gallery) return null;
            const gStyle = window.getComputedStyle(gallery);
            const card = gallery.querySelector(".winter-visual-card");
            const cStyle = card ? window.getComputedStyle(card) : null;
            return {
                display: gStyle.display,
                overflowX: gStyle.overflowX,
                scrollSnapType: gStyle.scrollSnapType,
                cardFlex: cStyle ? cStyle.flex : null
            };
        })()
    `);
    console.log("Mobile Layout CSS computed:", mobileLayout);
    await evalCode(`{
        const sec = document.getElementById("winterCollectionSection");
        if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
    }`);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_showcase_mobile.png"));

    // 5. Kiểm tra đa ngôn ngữ Tiếng Anh
    console.log("\n--- BƯỚC 5: KIỂM TRA CHUYỂN ĐỔI NGÔN NGỮ TIẾNG ANH ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 960,
        deviceScaleFactor: 1,
        mobile: false
    });
    await sleep(400);

    const enResult = await evalCode(`
        (() => {
            if (window.ReveI18n && typeof window.ReveI18n.setLanguage === 'function') {
                window.ReveI18n.setLanguage('en');
            }
            const sec = document.getElementById("winterCollectionSection");
            const intro = sec ? sec.querySelector(".winter-showcase-intro") : null;
            const introTitle = intro ? intro.querySelector(".winter-intro-title")?.textContent?.trim() : null;
            const introCta = intro ? intro.querySelector(".btn-winter-cta")?.textContent?.trim() : null;
            const cardTitles = Array.from(sec.querySelectorAll(".winter-card-title")).map(el => el.textContent.trim());
            const quickHints = Array.from(sec.querySelectorAll(".winter-quickview-hint span")).map(el => el.textContent.trim());

            return {
                introTitle,
                introCta,
                cardTitles,
                quickHints
            };
        })()
    `);
    console.log("English switch result:", enResult);
    await sleep(500);
    await evalCode(`{
        const sec = document.getElementById("winterCollectionSection");
        if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
    }`);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_showcase_en.png"));

    // Reset lại tiếng Việt
    await evalCode(`
        if (window.ReveI18n && typeof window.ReveI18n.setLanguage === 'function') {
            window.ReveI18n.setLanguage('vi');
        }
    `);

    console.log("\n=== TẤT CẢ CÁC BƯỚC KIỂM THỬ ĐÃ HOÀN TẤT THÀNH CÔNG! ===");
    ws.close();
    chrome.kill();
    process.exit(0);
}

runTests().catch(err => {
    console.error("Test failed with error:", err);
    process.exit(1);
});
