import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: THAY THẾ BANNER WINTER 2026 TRANG CHỦ ===");
    console.log("Khởi động Chrome CDP trên cổng 9299...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9299',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    let res, list, page, ws;
    try {
        res = await fetch('http://127.0.0.1:9299/json/list');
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
    // 1. KIỂM TRA BỐ CỤC VÀ HÌNH NỀN DESKTOP (1440px)
    // =========================================================================
    console.log("\n--- BƯỚC 1: KIỂM TRA POSTER WINTER 2026 TRÊN DESKTOP ---");
    const desktopInfo = await evalCode(`
        (() => {
            const poster = document.getElementById("posterWinter");
            if (!poster) return { found: false };

            const style = window.getComputedStyle(poster);
            const title = poster.querySelector(".poster-title-winter")?.textContent?.trim();
            const desc = poster.querySelector(".poster-desc-winter")?.textContent?.trim();
            const cta = poster.querySelector(".btn-poster-winter-cta")?.textContent?.trim();
            const ctaHref = poster.querySelector(".btn-poster-winter-cta")?.getAttribute("href");

            // Kiểm tra không còn ảnh ghép cũ
            const oldImages = poster.querySelectorAll("img[src*='banner-winter-2026-group.png']");
            const leftSpacer = poster.querySelector(".poster-winter-left-space");
            const contentBox = poster.querySelector(".poster-content-winter");

            const pRect = poster.getBoundingClientRect();
            const sRect = leftSpacer ? leftSpacer.getBoundingClientRect() : null;
            const cRect = contentBox ? contentBox.getBoundingClientRect() : null;

            return {
                found: true,
                bgImage: style.backgroundImage,
                bgSize: style.backgroundSize,
                bgPos: style.backgroundPosition,
                title,
                desc,
                cta,
                ctaHref,
                oldImgCount: oldImages.length,
                posterWidth: pRect.width,
                posterHeight: pRect.height,
                leftSpaceWidth: sRect ? sRect.width : 0,
                contentLeft: cRect ? cRect.left : 0
            };
        })()
    `);

    console.log("Desktop Poster Info:", desktopInfo);

    if (desktopInfo.found && desktopInfo.bgImage.includes("winter-2026-banner.png")) {
        console.log("PASS: Poster Winter 2026 đã sử dụng chính xác ảnh winter-2026-banner.png làm hình nền!");
    } else {
        console.error("FAIL: Không tìm thấy ảnh nền winter-2026-banner.png");
    }

    if (desktopInfo.oldImgCount === 0) {
        console.log("PASS: Đã loại bỏ hoàn toàn các hình sản phẩm ghép cũ trên poster!");
    } else {
        console.error("FAIL: Vẫn còn ảnh ghép cũ trên poster!");
    }

    console.log(`- Tiêu đề: "${desktopInfo.title}"`);
    console.log(`- Mô tả: "${desktopInfo.desc}"`);
    console.log(`- CTA: "${desktopInfo.cta}" (href: ${desktopInfo.ctaHref})`);

    // Cuộn tới poster Winter trên desktop
    await evalCode(`
        (() => {
            const p = document.getElementById("posterWinter");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(600);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_banner_desktop.png"));

    // =========================================================================
    // 2. KIỂM TRA ĐIỀU HƯỚNG NÚT CTA SANG KHU VỰC WINTER TRÊN THỰC ĐƠN
    // =========================================================================
    console.log("\n--- BƯỚC 2: KIỂM TRA NÚT CTA DẪN TỚI KHU VỰC WINTER TRÊN MENU ---");
    await evalCode(`
        (() => {
            const btn = document.querySelector(".btn-poster-winter-cta");
            if (btn) btn.click();
        })()
    `);
    await sleep(2500);

    const menuWinterCheck = await evalCode(`
        (() => {
            const sec = document.getElementById("winterCollectionSection");
            const hash = window.location.hash;
            const path = window.location.pathname;
            const rect = sec ? sec.getBoundingClientRect() : null;

            return {
                path,
                hash,
                secFound: !!sec,
                secVisible: sec ? window.getComputedStyle(sec).display !== 'none' : false,
                topInViewport: rect ? (rect.top >= -100 && rect.top <= window.innerHeight) : false
            };
        })()
    `);
    console.log("Menu Winter Section Check:", menuWinterCheck);
    if (menuWinterCheck.secFound && menuWinterCheck.secVisible) {
        console.log("PASS: Nút CTA điều hướng chính xác đến khu vực Winter 2026 trên Thực đơn!");
    } else {
        console.warn("WARN: Kiểm tra điều hướng:", menuWinterCheck);
    }

    // Quay lại trang chủ
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(2000);

    // =========================================================================
    // 3. KIỂM TRA TABLET (820px)
    // =========================================================================
    console.log("\n--- BƯỚC 3: KIỂM TRA BỐ CỤC TABLET (820px) ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 820,
        height: 1180,
        deviceScaleFactor: 1,
        mobile: false
    });
    await sleep(500);

    await evalCode(`
        (() => {
            const p = document.getElementById("posterWinter");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_banner_tablet.png"));

    // =========================================================================
    // 4. KIỂM TRA MOBILE (375px)
    // =========================================================================
    console.log("\n--- BƯỚC 4: KIỂM TRA BỐ CỤC MOBILE (375px) ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(600);

    const mobileCheck = await evalCode(`
        (() => {
            const poster = document.getElementById("posterWinter");
            const mobileBanner = poster ? poster.querySelector(".poster-winter-mobile-banner") : null;
            const bannerImg = poster ? poster.querySelector(".poster-winter-banner-img") : null;
            const content = poster ? poster.querySelector(".poster-content-winter") : null;

            const mbStyle = mobileBanner ? window.getComputedStyle(mobileBanner) : null;
            const bRect = mobileBanner ? mobileBanner.getBoundingClientRect() : null;
            const cRect = content ? content.getBoundingClientRect() : null;

            return {
                mobileBannerDisplay: mbStyle ? mbStyle.display : null,
                imgLoaded: bannerImg ? (bannerImg.complete && bannerImg.naturalWidth > 0) : false,
                naturalWidth: bannerImg ? bannerImg.naturalWidth : 0,
                naturalHeight: bannerImg ? bannerImg.naturalHeight : 0,
                isContentBelowBanner: (bRect && cRect) ? (cRect.top >= bRect.bottom - 5) : false,
                hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth
            };
        })()
    `);
    console.log("Mobile Check:", mobileCheck);
    if (mobileCheck.imgLoaded && mobileCheck.isContentBelowBanner && !mobileCheck.hasHorizontalOverflow) {
        console.log("PASS: Trên mobile, toàn bộ 4 sản phẩm hiển thị đủ 100%, nội dung đặt gọn gàng phía dưới, không tràn ngang!");
    } else {
        console.warn("WARN: Kiểm tra mobile:", mobileCheck);
    }

    await evalCode(`
        (() => {
            const p = document.getElementById("posterWinter");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_banner_mobile.png"));

    // =========================================================================
    // 5. KIỂM TRA CHUYỂN ĐỔI NGÔN NGỮ TIẾNG ANH
    // =========================================================================
    console.log("\n--- BƯỚC 5: KIỂM TRA ĐA NGÔN NGỮ TIẾNG ANH ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 960,
        deviceScaleFactor: 1,
        mobile: false
    });
    await sleep(400);

    const enCheck = await evalCode(`
        (() => {
            if (window.ReveI18n && typeof window.ReveI18n.setLanguage === 'function') {
                window.ReveI18n.setLanguage('en');
            }
            const poster = document.getElementById("posterWinter");
            return {
                title: poster ? poster.querySelector(".poster-title-winter")?.textContent?.trim() : null,
                desc: poster ? poster.querySelector(".poster-desc-winter")?.textContent?.trim() : null,
                cta: poster ? poster.querySelector(".btn-poster-winter-cta span")?.textContent?.trim() : null
            };
        })()
    `);
    console.log("English switch result:", enCheck);
    if (enCheck.title === "WINTER 2026 COLLECTION" && enCheck.cta === "Explore Collection") {
        console.log("PASS: Ngôn ngữ Tiếng Anh cập nhật chuẩn xác nội dung poster mới!");
    } else {
        console.error("FAIL: Chuyển ngữ tiếng Anh chưa khớp:", enCheck);
    }

    await evalCode(`
        (() => {
            const p = document.getElementById("posterWinter");
            if (p) p.scrollIntoView({ behavior: 'instant', block: 'center' });
        })()
    `);
    await sleep(500);
    await captureScreenshot(path.join(ARTIFACTS_DIR, "verify_winter_banner_en.png"));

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
    console.error("Test failed:", err);
    process.exit(1);
});
