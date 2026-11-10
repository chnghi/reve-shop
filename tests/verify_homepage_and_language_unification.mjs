import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function run() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: THỐNG NHẤT TIẾNG VIỆT & POSTER TRÀN NGANG ===");

    // 1. Kiểm thử trên Desktop (1440x960)
    console.log("\n--- BƯỚC 1: KIỂM THỬ TRANG CHỦ DESKTOP (1440x960) ---");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9411',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9411/json/list');
        const list = await res.json();
        const page = list.find(t => t.type === 'page');
        const ws = new WebSocket(page.webSocketDebuggerUrl);

        let id = 1;
        const send = (method, params = {}) => new Promise((resolve) => {
            const reqId = id++;
            const handler = (evt) => {
                const data = JSON.parse(evt.data);
                if (data.id === reqId) {
                    ws.removeEventListener('message', handler);
                    resolve(data.result);
                }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id: reqId, method, params }));
        });

        await new Promise(r => ws.onopen = r);
        await send('Page.enable');

        // Bẫy lỗi console browser
        ws.addEventListener('message', (evt) => {
            const data = JSON.parse(evt.data);
            if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
                console.error('LỖI CONSOLE BROWSER:', data.params.args.map(a => a.value || a.description));
            }
        });

        // 1.1 Kiểm tra các section cũ đã bị xóa hoàn toàn
        const checkRemoval = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const bodyText = document.body.innerText;
                return {
                    promotionsSection: !!document.getElementById('promotions'),
                    promoTeaser: !!document.querySelector('.promo-flash-teaser'),
                    promoCards: document.querySelectorAll('.promo-card').length,
                    hasTextDacQuyen: bodyText.includes('ĐẶC QUYỀN & KHUYẾN MÃI') || bodyText.includes('Đặc Quyền & Khuyến Mãi'),
                    hasTextUuDaiTaiReve: bodyText.includes('Ưu Đãi Tại Rêve'),
                    hasTextFlashSaleTeaser: bodyText.includes('Ưu đãi đến 24% cho 4 món tuyển chọn tại Thực Đơn'),
                    hasTextReve30: bodyText.includes('Mã: REVE30'),
                    signatureSection: !!document.querySelector('.home-signature-section'),
                    brandStorySection: !!document.querySelector('.brand-story-section'),
                    homeBottomCta: !!document.querySelector('.home-bottom-cta'),
                    homeFeaturedPosterSection: !!document.getElementById('homeFeaturedPosterSection')
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra loại bỏ các khu vực cũ:', checkRemoval.result.value);

        // 1.2 Kiểm tra Header và Lá cờ Việt Nam
        const checkHeader = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const flagContainer = document.querySelector('.header-flag-vn');
                const flagWrap = document.querySelector('.flag-vn-wrap');
                const flagSvg = document.querySelector('.flag-vn-svg');
                const dropdown = document.querySelector('.lang-dropdown');
                const ukFlag = document.querySelector('.flag-icon-uk') || document.getElementById('optFlagEn');
                const deliveryLabel = document.querySelector('.header-hotline-action .account-label')?.textContent.trim();
                const hotlineVal = document.querySelector('.header-hotline-action .account-val')?.textContent.trim();
                const accountLabel = document.querySelector('.account-action .account-label')?.textContent.trim();
                const accountVal = document.querySelector('.account-action .account-val')?.textContent.trim();
                const cartLabel = document.querySelector('.cart-btn-label')?.textContent.trim();
                const cartBadge = document.querySelector('.cart-count-badge')?.textContent.trim();
                const searchPlaceholder = document.querySelector('.placeholder-text-item')?.textContent.trim();

                const flagRect = flagWrap ? flagWrap.getBoundingClientRect() : null;
                const hotlineRect = document.querySelector('.header-hotline-action')?.getBoundingClientRect();

                return {
                    hasFlagContainer: !!flagContainer,
                    hasFlagSvg: !!flagSvg,
                    hasDropdown: !!dropdown,
                    hasUkFlag: !!ukFlag,
                    flagWidth: flagRect ? Math.round(flagRect.width) : 0,
                    flagHeight: flagRect ? Math.round(flagRect.height) : 0,
                    deliveryLabel,
                    hotlineVal,
                    accountLabel,
                    accountVal,
                    cartLabel,
                    cartBadge,
                    searchPlaceholder,
                    htmlLang: document.documentElement.lang,
                    docTitle: document.title,
                    flagTop: flagRect ? Math.round(flagRect.top) : 0,
                    hotlineTop: hotlineRect ? Math.round(hotlineRect.top) : 0
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra Header & Cờ Việt Nam:', checkHeader.result.value);

        // Chụp ảnh chi tiết Header
        let ss = await send('Page.captureScreenshot', {
            format: 'png',
            clip: { x: 0, y: 0, width: 1440, height: 160, scale: 1 }
        });
        writeFileSync(`${ARTIFACTS_DIR}/verify_header_vietnam_flag_desktop.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Header -> verify_header_vietnam_flag_desktop.png');

        // 1.3 Kiểm tra Poster 5 mới tràn ngang
        const checkPoster5 = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const article = document.getElementById('posterSignature');
                const link = article?.querySelector('.poster-fullwidth-link');
                const img = article?.querySelector('.poster-fullwidth-img');
                const showcase = document.getElementById('brandPostersShowcase');

                const articleRect = article?.getBoundingClientRect();
                const imgRect = img?.getBoundingClientRect();
                const showcaseRect = showcase?.getBoundingClientRect();

                const scrollWidth = document.documentElement.scrollWidth;
                const clientWidth = document.documentElement.clientWidth;

                return {
                    posterExists: !!article,
                    isInsideShowcase: showcase?.contains(article),
                    linkHref: link?.getAttribute('href'),
                    linkAria: link?.getAttribute('aria-label'),
                    imgSrc: img?.getAttribute('src'),
                    imgNaturalWidth: img?.naturalWidth,
                    imgNaturalHeight: img?.naturalHeight,
                    imgRenderedWidth: imgRect ? Math.round(imgRect.width) : 0,
                    imgRenderedHeight: imgRect ? Math.round(imgRect.height) : 0,
                    showcaseWidth: showcaseRect ? Math.round(showcaseRect.width) : 0,
                    clientWidth,
                    scrollWidth,
                    hasHorizontalScrollbar: scrollWidth > clientWidth
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra Poster 5 mới:', checkPoster5.result.value);

        // Cuộn tới poster 5 và chụp ảnh desktop
        await send('Runtime.evaluate', {
            expression: `document.getElementById('posterSignature')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(800);

        ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_fullwidth_poster_desktop.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Poster 5 Desktop -> verify_homepage_fullwidth_poster_desktop.png');

        // Chụp toàn cảnh chuyển tiếp từ Poster 4 sang Poster 5 sang Footer
        await send('Runtime.evaluate', {
            expression: `document.getElementById('posterWinter')?.scrollIntoView({ behavior: 'instant', block: 'start' });`
        });
        await sleep(600);
        ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_flow_posters_to_footer.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Flow Posters to Footer -> verify_homepage_flow_posters_to_footer.png');

        // 1.4 Test click vào poster 5 điều hướng sang Thực đơn
        console.log('Test click vào Poster 5...');
        await send('Runtime.evaluate', {
            expression: `document.querySelector('#posterSignature .poster-fullwidth-link').click();`
        });
        await sleep(1500);

        const currentUrl = await send('Runtime.evaluate', {
            expression: `window.location.href`
        });
        console.log('URL sau khi click Poster 5:', currentUrl.result.value);

        ws.close();
    } catch (e) {
        console.error('Lỗi Desktop:', e);
    } finally {
        chrome.kill();
    }

    // 2. Kiểm thử trên Tablet (768x1024)
    console.log("\n--- BƯỚC 2: KIỂM THỬ TRÊN TABLET (768x1024) ---");
    const chromeTablet = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9412',
        '--window-size=768,1024',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9412/json/list');
        const list = await res.json();
        const page = list.find(t => t.type === 'page');
        const ws = new WebSocket(page.webSocketDebuggerUrl);

        let id = 1;
        const send = (method, params = {}) => new Promise((resolve) => {
            const reqId = id++;
            const handler = (evt) => {
                const data = JSON.parse(evt.data);
                if (data.id === reqId) {
                    ws.removeEventListener('message', handler);
                    resolve(data.result);
                }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id: reqId, method, params }));
        });

        await new Promise(r => ws.onopen = r);
        await send('Page.enable');

        const tabletCheck = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const img = document.querySelector('#posterSignature .poster-fullwidth-img');
                const scrollWidth = document.documentElement.scrollWidth;
                const clientWidth = document.documentElement.clientWidth;
                return {
                    imgWidth: img ? img.clientWidth : 0,
                    imgHeight: img ? img.clientHeight : 0,
                    clientWidth,
                    scrollWidth,
                    hasHorizontalScrollbar: scrollWidth > clientWidth
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra Tablet:', tabletCheck.result.value);

        await send('Runtime.evaluate', {
            expression: `document.getElementById('posterSignature')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(600);
        let ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_poster_tablet.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Tablet -> verify_homepage_poster_tablet.png');

        ws.close();
    } catch (e) {
        console.error('Lỗi Tablet:', e);
    } finally {
        chromeTablet.kill();
    }

    // 3. Kiểm thử trên Mobile (390x844)
    console.log("\n--- BƯỚC 3: KIỂM THỬ TRÊN MOBILE (390x844) ---");
    const chromeMobile = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9413',
        '--window-size=390,844',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9413/json/list');
        const list = await res.json();
        const page = list.find(t => t.type === 'page');
        const ws = new WebSocket(page.webSocketDebuggerUrl);

        let id = 1;
        const send = (method, params = {}) => new Promise((resolve) => {
            const reqId = id++;
            const handler = (evt) => {
                const data = JSON.parse(evt.data);
                if (data.id === reqId) {
                    ws.removeEventListener('message', handler);
                    resolve(data.result);
                }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id: reqId, method, params }));
        });

        await new Promise(r => ws.onopen = r);
        await send('Page.enable');

        const mobileCheck = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const img = document.querySelector('#posterSignature .poster-fullwidth-img');
                const scrollWidth = document.documentElement.scrollWidth;
                const clientWidth = document.documentElement.clientWidth;
                return {
                    imgWidth: img ? img.clientWidth : 0,
                    imgHeight: img ? img.clientHeight : 0,
                    clientWidth,
                    scrollWidth,
                    hasHorizontalScrollbar: scrollWidth > clientWidth
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra Mobile:', mobileCheck.result.value);

        // Chụp ảnh Mobile Header
        let ss = await send('Page.captureScreenshot', {
            format: 'png',
            clip: { x: 0, y: 0, width: 390, height: 120, scale: 1 }
        });
        writeFileSync(`${ARTIFACTS_DIR}/verify_header_vietnam_flag_mobile.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Mobile Header -> verify_header_vietnam_flag_mobile.png');

        // Chụp ảnh Mobile Poster 5
        await send('Runtime.evaluate', {
            expression: `document.getElementById('posterSignature')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(600);
        ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_poster_mobile.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Mobile Poster -> verify_homepage_poster_mobile.png');

        ws.close();
    } catch (e) {
        console.error('Lỗi Mobile:', e);
    } finally {
        chromeMobile.kill();
    }

    // 4. Kiểm thử Trang Thực đơn, Quick View, và cố định Tiếng Việt
    console.log("\n--- BƯỚC 4: KIỂM THỬ THỰC ĐƠN & QUICK VIEW BẰNG TIẾNG VIỆT ---");
    const chromeMenu = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9414',
        '--window-size=1440,960',
        'http://localhost:3000/thuc-don/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9414/json/list');
        const list = await res.json();
        const page = list.find(t => t.type === 'page');
        const ws = new WebSocket(page.webSocketDebuggerUrl);

        let id = 1;
        const send = (method, params = {}) => new Promise((resolve) => {
            const reqId = id++;
            const handler = (evt) => {
                const data = JSON.parse(evt.data);
                if (data.id === reqId) {
                    ws.removeEventListener('message', handler);
                    resolve(data.result);
                }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id: reqId, method, params }));
        });

        await new Promise(r => ws.onopen = r);
        await send('Page.enable');

        // Mở Quick View của sản phẩm trà (ví dụ: Trà Sen Vàng - ID: 12)
        await send('Runtime.evaluate', {
            expression: `openQuickView(12);`
        });
        await sleep(800);

        const checkQuickView = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const modal = document.getElementById('quickViewModal');
                const title = document.getElementById('modalProductName')?.textContent.trim();
                const addBtnText = document.getElementById('modalAddBtnText')?.textContent.trim();
                const descTitle = document.querySelector('#modalSectionDescription .modal-section-title span')?.textContent.trim();
                const sugarSectionTitle = document.querySelector('#modalSectionSugar .option-group-title span')?.textContent.trim();
                const iceSectionTitle = document.querySelector('#modalSectionIce .option-group-title span')?.textContent.trim();
                const toppingSectionTitle = document.querySelector('#modalSectionTopping .option-group-title span')?.textContent.trim();
                const noteTitle = document.getElementById('modalNoteTitle')?.textContent.trim();

                // Lấy các nhãn mức đường
                const sugarLabels = Array.from(document.querySelectorAll('#modalSugarOptions label span')).map(s => s.textContent.trim());
                // Lấy các nhãn mức đá
                const iceLabels = Array.from(document.querySelectorAll('#modalIceOptions label span')).map(s => s.textContent.trim());

                return {
                    isOpen: modal?.classList.contains('active'),
                    productName: title,
                    addBtnText,
                    descTitle,
                    sugarSectionTitle,
                    iceSectionTitle,
                    toppingSectionTitle,
                    noteTitle,
                    sugarLabels,
                    iceLabels
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kết quả kiểm tra Quick View Tiếng Việt:', checkQuickView.result.value);

        let ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_quickview_vietnamese.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Quick View Tiếng Việt -> verify_quickview_vietnamese.png');

        ws.close();
    } catch (e) {
        console.error('Lỗi Menu:', e);
    } finally {
        chromeMenu.kill();
    }

    console.log("\n=== HOÀN TẤT TOÀN BỘ CÁC BƯỚC KIỂM THỬ ===");
}

run();
