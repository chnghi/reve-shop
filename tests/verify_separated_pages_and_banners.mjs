import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: TÁCH TRANG & THIẾT KẾ POSTER TRANG CHỦ ===");
    console.log("Khởi động Chrome CDP trên cổng 9298...");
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
        if (code.includes('\n') || code.includes(';') || code.includes('const ') || code.includes('let ') || code.includes('return ')) {
            code = `(() => { ${code} })()`;
        }
        const res = await send('Runtime.evaluate', {
            expression: code,
            returnByValue: true,
            awaitPromise: true
        });
        if (res.exceptionDetails) {
            console.error('Eval error:', JSON.stringify(res.exceptionDetails));
            throw new Error(res.exceptionDetails.exception?.description || 'Eval failed');
        }
        return res.result?.value;
    }

    async function captureScreenshot(filename) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        const buf = Buffer.from(shot.data, 'base64');
        const fullPath = path.join(ARTIFACTS_DIR, filename);
        writeFileSync(fullPath, buf);
        console.log(`[Ảnh minh chứng đã lưu] -> ${filename}`);
    }

    try {
        // =========================================================================
        // 1. KIỂM THỬ TRANG CHỦ (HOMEPAGE: /)
        // =========================================================================
        console.log("\n--- TEST 1: KIỂM TRA TRANG CHỦ (/) ---");
        await send('Page.navigate', { url: 'http://localhost:3000/' });
        await sleep(1500);

        const homeData = await evalCode(`
            const navLinks = Array.from(document.querySelectorAll('#mainNavList .nav-link')).map(a => ({
                text: a.querySelector('span')?.textContent.trim(),
                href: a.getAttribute('href'),
                active: a.classList.contains('active')
            }));

            const slides = Array.from(document.querySelectorAll('.hero-slide')).map((s, idx) => ({
                index: idx + 1,
                classes: s.className,
                tag: s.querySelector('.slide-tag')?.textContent.trim(),
                title: s.querySelector('.slide-title')?.textContent.trim(),
                imgSrc: s.querySelector('.slide-product-img')?.getAttribute('src'),
                hasGlow: !!s.querySelector('.slide-glow-circle')
            }));

            const hasSlider = !!document.querySelector('.hero-slider');
            const hasCategorySidebar = !!document.querySelector('.category-sidebar');
            const hasMainProductGrid = !!document.querySelector('#mainProductGrid');
            const hasSignatureGrid = !!document.querySelector('#homepageSignatureGrid');
            const signatureCount = document.querySelectorAll('#homepageSignatureGrid .product-card').length;
            const hasPromotions = !!document.querySelector('#promotions');
            const voucherCount = document.querySelectorAll('.voucher-ticket').length;

            return {
                navLinks,
                hasSlider,
                slides,
                hasCategorySidebar,
                hasMainProductGrid,
                hasSignatureGrid,
                signatureCount,
                hasPromotions,
                voucherCount
            };
        `);

        console.log("Nav links trang chủ:", JSON.stringify(homeData.navLinks));
        console.log("Có Slider Hero:", homeData.hasSlider, "| Số slide:", homeData.slides.length);
        console.log("Slide chi tiết:", JSON.stringify(homeData.slides, null, 2));
        console.log("Không có category sidebar:", !homeData.hasCategorySidebar);
        console.log("Không có catalog 47 món:", !homeData.hasMainProductGrid);
        console.log("Có signature showcase:", homeData.hasSignatureGrid, "| Số món signature:", homeData.signatureCount);
        console.log("Có voucher khuyến mãi:", homeData.hasPromotions, "| Số voucher:", homeData.voucherCount);

        if (!homeData.hasSlider || homeData.slides.length !== 3) {
            throw new Error("Trang chủ phải có hero slider với đúng 3 slide chiến dịch!");
        }
        if (homeData.hasCategorySidebar || homeData.hasMainProductGrid) {
            throw new Error("Trang chủ KHÔNG ĐƯỢC chứa category sidebar hoặc 47 món catalog!");
        }
        if (homeData.signatureCount < 6) {
            throw new Error("Trang chủ phải hiển thị bộ sưu tập signature đặc trưng (ít nhất 6 món)!");
        }

        // Test tương tác slider: bấm dot 2 chuyển sang slide 2
        console.log("Kiểm tra chuyển slide bằng dot 2...");
        await evalCode(`
            const dots = document.querySelectorAll('.slider-dot');
            if (dots[1]) dots[1].click();
        `);
        await sleep(600);

        const isSlide2Active = await evalCode(`
            const s2 = document.querySelector('.hero-slide:nth-child(2)');
            return s2 ? s2.classList.contains('active') : false;
        `);
        console.log("Slide 2 kích hoạt sau khi bấm dot 2:", isSlide2Active);

        // Bấm lại dot 1 để chụp hình đẹp
        await evalCode(`document.querySelectorAll('.slider-dot')[0]?.click();`);
        await sleep(600);

        await captureScreenshot('verify_homepage_redesign.png');

        // =========================================================================
        // 2. KIỂM THỬ TRANG THỰC ĐƠN (/thuc-don/)
        // =========================================================================
        console.log("\n--- TEST 2: KIỂM TRA TRANG THỰC ĐƠN (/thuc-don/) ---");
        await send('Page.navigate', { url: 'http://localhost:3000/thuc-don/' });
        await sleep(1500);

        const menuData = await evalCode(`
            const navActive = document.querySelector('#mainNavList a.active')?.getAttribute('href');
            const hasSlider = !!document.querySelector('.hero-slider');
            const hasPageBanner = !!document.querySelector('.page-banner-header');
            const bannerTitle = document.querySelector('.page-banner-title')?.textContent.trim();
            const hasCategorySidebar = !!document.querySelector('.category-sidebar');
            const categoryCount = document.querySelectorAll('#categoryList .category-item').length;
            const hasMainGrid = !!document.querySelector('#mainProductGrid');
            const mainGridProductCount = document.querySelectorAll('#mainProductGrid .product-card').length;
            const hasBestsellers = !!document.querySelector('#bestsellerGrid');
            const hasNewArrivals = !!document.querySelector('#newArrivalsGrid');

            return {
                navActive,
                hasSlider,
                hasPageBanner,
                bannerTitle,
                hasCategorySidebar,
                categoryCount,
                hasMainGrid,
                mainGridProductCount,
                hasBestsellers,
                hasNewArrivals
            };
        `);

        console.log("Active Nav Thực đơn:", menuData.navActive);
        console.log("KHÔNG có hero slider trên trang thực đơn:", !menuData.hasSlider);
        console.log("Tiêu đề banner thực đơn:", menuData.bannerTitle);
        console.log("Có Category sidebar:", menuData.hasCategorySidebar, "| Số danh mục:", menuData.categoryCount);
        console.log("Có Main Product Grid:", menuData.hasMainGrid, "| Số món hiển thị:", menuData.mainGridProductCount);

        if (menuData.hasSlider) {
            throw new Error("Trang thực đơn KHÔNG ĐƯỢC chứa hero carousel slider lớn!");
        }
        if (!menuData.hasCategorySidebar || menuData.categoryCount !== 6) {
            throw new Error("Trang thực đơn phải có đủ 6 danh mục sidebar!");
        }
        if (menuData.mainGridProductCount !== 47) {
            throw new Error(`Trang thực đơn phải có đầy đủ 47 món sản phẩm (hiện tại: ${menuData.mainGridProductCount})!`);
        }

        // Test mở Quick View trên trang thực đơn
        console.log("Kiểm tra mở Quick View sản phẩm 'Cà phê Rêve' trên trang thực đơn...");
        await evalCode(`
            const card = document.querySelector('.product-card[data-category="ca-phe"]');
            if (card) {
                card.querySelector('.card-add-circle-btn')?.click();
            }
        `);
        await sleep(600);

        const isQuickViewOpen = await evalCode(`
            const modal = document.getElementById('quickViewModal');
            return modal ? modal.classList.contains('active') : false;
        `);
        console.log("Quick View mở thành công:", isQuickViewOpen);

        // Đóng Quick View
        await evalCode(`closeQuickView();`);
        await sleep(400);

        await captureScreenshot('verify_menu_page.png');

        // =========================================================================
        // 3. KIỂM THỬ TRANG GIỚI THIỆU (/gioi-thieu/)
        // =========================================================================
        console.log("\n--- TEST 3: KIỂM TRA TRANG GIỚI THIỆU (/gioi-thieu/) ---");
        await send('Page.navigate', { url: 'http://localhost:3000/gioi-thieu/' });
        await sleep(1500);

        const aboutData = await evalCode(`
            const navActive = document.querySelector('#mainNavList a.active')?.getAttribute('href');
            const pageTitle = document.querySelector('.page-banner-title')?.textContent.trim();
            const commitments = Array.from(document.querySelectorAll('.commitment-card')).map(c => c.querySelector('.commitment-title')?.textContent.trim());
            const galleryCount = document.querySelectorAll('.gallery-card').length;
            const hasCta = !!document.querySelector('.about-cta-section');

            return {
                navActive,
                pageTitle,
                commitments,
                galleryCount,
                hasCta
            };
        `);

        console.log("Active Nav Giới thiệu:", aboutData.navActive);
        console.log("Tiêu đề trang Giới thiệu:", aboutData.pageTitle);
        console.log("4 Cam kết cốt lõi:", JSON.stringify(aboutData.commitments, null, 2));
        console.log("Số ảnh gallery:", aboutData.galleryCount);
        console.log("Có Big CTA sang thực đơn:", aboutData.hasCta);

        if (aboutData.navActive !== '/gioi-thieu/') {
            throw new Error("Thanh nav phải highlight mục /gioi-thieu/!");
        }
        if (aboutData.commitments.length !== 4) {
            throw new Error("Trang Giới thiệu phải có đủ 4 cam kết chất lượng cốt lõi!");
        }

        await captureScreenshot('verify_about_page.png');

        // =========================================================================
        // 4. KIỂM THỬ TRANG LIÊN HỆ (/lien-he/)
        // =========================================================================
        console.log("\n--- TEST 4: KIỂM TRA TRANG LIÊN HỆ (/lien-he/) ---");
        await send('Page.navigate', { url: 'http://localhost:3000/lien-he/' });
        await sleep(1500);

        const contactData = await evalCode(`
            const navActive = document.querySelector('#mainNavList a.active')?.getAttribute('href');
            const pageTitle = document.querySelector('.page-banner-title')?.textContent.trim();
            const cardTitles = Array.from(document.querySelectorAll('.contact-card-title')).map(t => t.textContent.trim());
            const hasForm = !!document.getElementById('contactUsForm');
            const hasMap = !!document.querySelector('.map-visual-box');

            return {
                navActive,
                pageTitle,
                cardTitles,
                hasForm,
                hasMap
            };
        `);

        console.log("Active Nav Liên hệ:", contactData.navActive);
        console.log("Tiêu đề trang Liên hệ:", contactData.pageTitle);
        console.log("4 Thẻ thông tin liên hệ:", JSON.stringify(contactData.cardTitles));
        console.log("Có Form liên hệ:", contactData.hasForm);
        console.log("Có Bản đồ chỉ đường:", contactData.hasMap);

        if (contactData.navActive !== '/lien-he/') {
            throw new Error("Thanh nav phải highlight mục /lien-he/!");
        }
        if (contactData.cardTitles.length !== 4) {
            throw new Error("Trang Liên hệ phải có đủ 4 khối thông tin!");
        }

        // Test gửi form liên hệ và kiểm tra Toast
        console.log("Kiểm tra gửi form liên hệ...");
        await evalCode(`
            document.getElementById('contactFullName').value = 'Trần Minh Quân';
            document.getElementById('contactPhone').value = '0909123456';
            document.getElementById('contactEmail').value = 'quan.tran@example.com';
            document.getElementById('contactMessage').value = 'Quán có không gian rất đẹp, đồ uống rất ngon!';
            document.getElementById('contactUsForm').dispatchEvent(new Event('submit', { cancelable: true }));
        `);
        await sleep(500);

        const toastText = await evalCode(`
            const toast = document.querySelector('.toast-item');
            return toast ? toast.textContent.trim() : null;
        `);
        console.log("Toast hiển thị sau khi gửi form:", toastText);

        if (!toastText || !toastText.includes('Trần Minh Quân')) {
            throw new Error("Form liên hệ phải hiển thị toast xác nhận!");
        }

        await captureScreenshot('verify_contact_page.png');

        // =========================================================================
        // 5. KIỂM THỬ GIAO DIỆN MOBILE (390 x 844)
        // =========================================================================
        console.log("\n--- TEST 5: KIỂM TRA MOBILE RESPONSIVE (390x844) TRANG CHỦ ---");
        await send('Emulation.setDeviceMetricsOverride', {
            width: 390,
            height: 844,
            deviceScaleFactor: 2,
            mobile: true
        });

        await send('Page.navigate', { url: 'http://localhost:3000/' });
        await sleep(1500);

        const mobileCheck = await evalCode(`
            const slider = document.querySelector('.hero-slider');
            const rect = slider ? slider.getBoundingClientRect() : null;
            return {
                hasSlider: !!slider,
                sliderWidth: rect ? rect.width : 0,
                sliderHeight: rect ? rect.height : 0
            };
        `);
        console.log("Mobile Hero Slider metrics:", JSON.stringify(mobileCheck));

        await captureScreenshot('verify_mobile_homepage.png');

        console.log("\n>>> TẤT CẢ 5 BƯỚC KIỂM THỬ ĐÃ THÀNH CÔNG RỰC RỠ (100% PASS)! <<<");

    } finally {
        ws.close();
        chrome.kill();
        console.log("Chrome đóng thành công.");
    }
}

runTests().catch(err => {
    console.error("LỖI KIỂM THỬ:", err);
    process.exit(1);
});
