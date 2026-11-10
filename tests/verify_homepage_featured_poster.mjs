import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function run() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: POSTER MỚI VÀ TINH GỌN TRANG CHỦ ===");

    // 1. Kiểm thử trên Desktop (1440x960)
    console.log("1. Khởi động Chrome Desktop (1440x960)...");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9401',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9401/json/list');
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

        // Lắng nghe console errors
        ws.addEventListener('message', (evt) => {
            const data = JSON.parse(evt.data);
            if (data.method === 'Runtime.consoleAPICalled') {
                if (data.params.type === 'error') {
                    console.error('BROWSER ERROR:', data.params.args.map(a => a.value || a.description));
                }
            }
        });

        // 1. Kiểm tra 4 khu vực cũ đã bị loại bỏ hoàn toàn
        const checkOldSections = await send('Runtime.evaluate', {
            expression: `
            (() => {
                return {
                    signatureSection: !!document.querySelector('.home-signature-section'),
                    signatureGrid: !!document.getElementById('homepageSignatureGrid'),
                    fullMenuBtn: !!document.querySelector('.btn-browse-full-menu'),
                    brandStorySection: !!document.querySelector('.brand-story-section'),
                    bottomCta: !!document.querySelector('.home-bottom-cta')
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kiểm tra 4 khu vực cũ (phải đều false):', checkOldSections.result.value);

        // 2. Kiểm tra poster mới tồn tại và link hợp lệ
        const checkNewPoster = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const section = document.getElementById('homeFeaturedPosterSection');
                const link = document.getElementById('featuredPosterLink');
                const img = document.getElementById('featuredPosterImg');
                const scrollWidth = document.documentElement.scrollWidth;
                const clientWidth = document.documentElement.clientWidth;
                return {
                    sectionExists: !!section,
                    linkHref: link ? link.getAttribute('href') : null,
                    linkAria: link ? link.getAttribute('aria-label') : null,
                    linkTitle: link ? link.getAttribute('title') : null,
                    imgSrc: img ? img.getAttribute('src') : null,
                    imgAlt: img ? img.getAttribute('alt') : null,
                    imgComplete: img ? img.complete : false,
                    imgNaturalWidth: img ? img.naturalWidth : 0,
                    imgNaturalHeight: img ? img.naturalHeight : 0,
                    hasHorizontalScrollbar: scrollWidth > clientWidth,
                    scrollWidth,
                    clientWidth
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kiểm tra Poster mới trên Desktop:', checkNewPoster.result.value);

        // 3. Cuộn tới poster mới và chụp ảnh desktop
        await send('Runtime.evaluate', {
            expression: `document.getElementById('homeFeaturedPosterSection')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(800);

        let ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_featured_poster_desktop.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Desktop -> verify_homepage_featured_poster_desktop.png');

        // 4. Chụp toàn cảnh từ section Ưu đãi tới Footer
        await send('Runtime.evaluate', {
            expression: `document.getElementById('promotions')?.scrollIntoView({ behavior: 'instant', block: 'start' });`
        });
        await sleep(600);
        ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_flow_to_footer.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Flow to Footer -> verify_homepage_flow_to_footer.png');

        // 5. Kiểm tra chuyển đổi ngôn ngữ sang Tiếng Anh
        console.log('Chuyển sang Tiếng Anh...');
        await send('Runtime.evaluate', {
            expression: `
            (() => {
                if (window.ReveI18n) {
                    window.ReveI18n.setLanguage('en');
                }
            })()
            `
        });
        await sleep(600);

        const checkEn = await send('Runtime.evaluate', {
            expression: `
            (() => {
                const link = document.getElementById('featuredPosterLink');
                const img = document.getElementById('featuredPosterImg');
                const caption = document.getElementById('featuredPosterEnCaption');
                return {
                    lang: window.ReveI18n ? window.ReveI18n.getLanguage() : null,
                    linkAria: link ? link.getAttribute('aria-label') : null,
                    linkTitle: link ? link.getAttribute('title') : null,
                    imgAlt: img ? img.getAttribute('alt') : null,
                    captionDisplay: caption ? caption.style.display : null,
                    captionText: caption ? caption.innerText : null
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kiểm tra chế độ Tiếng Anh:', checkEn.result.value);

        // Chụp ảnh poster ở chế độ tiếng Anh
        await send('Runtime.evaluate', {
            expression: `document.getElementById('homeFeaturedPosterSection')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(600);
        ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_featured_poster_en.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh EN Mode -> verify_homepage_featured_poster_en.png');

        // Khôi phục lại Tiếng Việt
        await send('Runtime.evaluate', {
            expression: `if (window.ReveI18n) window.ReveI18n.setLanguage('vi');`
        });
        await sleep(500);

        // 6. Test click vào poster điều hướng sang Thực đơn
        console.log('Test click vào poster...');
        await send('Runtime.evaluate', {
            expression: `document.getElementById('featuredPosterLink').click();`
        });
        await sleep(1500);

        const currentUrl = await send('Runtime.evaluate', {
            expression: `window.location.href`
        });
        console.log('URL sau khi click poster:', currentUrl.result.value);

        ws.close();
    } catch (e) {
        console.error('Lỗi kiểm thử Desktop:', e);
    } finally {
        chrome.kill();
    }

    // 2. Kiểm thử trên Mobile (390x844 - iPhone 12/13/14)
    console.log("2. Khởi động Chrome Mobile (390x844)...");
    const chromeMobile = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9402',
        '--window-size=390,844',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    try {
        const res = await fetch('http://127.0.0.1:9402/json/list');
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
                const img = document.getElementById('featuredPosterImg');
                const scrollWidth = document.documentElement.scrollWidth;
                const clientWidth = document.documentElement.clientWidth;
                return {
                    imgRenderedWidth: img ? img.clientWidth : 0,
                    imgRenderedHeight: img ? img.clientHeight : 0,
                    hasHorizontalScrollbar: scrollWidth > clientWidth,
                    scrollWidth,
                    clientWidth
                };
            })()
            `,
            returnByValue: true
        });
        console.log('Kiểm tra Mobile Responsive:', mobileCheck.result.value);

        // Cuộn tới poster và chụp ảnh mobile
        await send('Runtime.evaluate', {
            expression: `document.getElementById('homeFeaturedPosterSection')?.scrollIntoView({ behavior: 'instant', block: 'center' });`
        });
        await sleep(800);

        const ss = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${ARTIFACTS_DIR}/verify_homepage_featured_poster_mobile.png`, Buffer.from(ss.data, 'base64'));
        console.log('Đã chụp ảnh Mobile -> verify_homepage_featured_poster_mobile.png');

        ws.close();
    } catch (e) {
        console.error('Lỗi kiểm thử Mobile:', e);
    } finally {
        chromeMobile.kill();
    }

    console.log("=== HOÀN TẤT TẤT CẢ CÁC BƯỚC KIỂM THỬ ===");
}

run();
