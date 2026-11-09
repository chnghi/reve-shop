import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const ARTIFACTS_DIR = 'C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    console.log("=== Báº®T Äáº¦U KIá»‚M THá»¬ HERO CAROUSEL & CÃ‚U CHUYá»†N THÆ¯Æ NG HIá»†U ===");

    // 1. Khá»Ÿi Ä‘á»™ng headless Chrome trÃªn cá»•ng 9255
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9255',
        '--window-size=1440,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    let res = await fetch('http://127.0.0.1:9255/json/list');
    let list = await res.json();
    let page = list.find(t => t.type === 'page');
    if (!page) {
        chrome.kill();
        throw new Error("KhÃ´ng káº¿t ná»‘i Ä‘Æ°á»£c trang Chrome trÃªn cá»•ng 9255");
    }

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let idCounter = 1;
    const callbacks = new Map();
    const consoleErrors = [];

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
            consoleErrors.push(data.params.args.map(a => a.value || a.description).join(' '));
        }
        if (data.method === 'Runtime.exceptionThrown') {
            const desc = data.params?.exceptionDetails?.exception?.description || data.params?.exceptionDetails?.text;
            consoleErrors.push(`[EXCEPTION] ${desc}`);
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
        let code = expression.trim();
        let wrapped;
        if (/^\s*\{\s*(const|let|var|if|for|while|switch|try|openQuickView|closeQuickView|document|window)/.test(code)) {
            const inner = code.replace(/^\s*\{/, '').replace(/\}\s*$/, '');
            wrapped = `(() => { try { ${inner} } catch (e) { return { error: e.message, stack: e.stack }; } })()`;
        } else {
            const cleanExpr = code.replace(/;+$/, '');
            wrapped = `(() => { try { return (${cleanExpr}); } catch (e) { return { error: e.message, stack: e.stack }; } })()`;
        }
        const res = await send('Runtime.evaluate', {
            expression: wrapped,
            returnByValue: true
        });
        if (res?.exceptionDetails) {
            console.error('  [Lá»–I EVAL EXCEPTION]:', res.exceptionDetails.text, res.exceptionDetails.exception?.description);
        }
        if (res?.result?.value && res.result.value.error) {
            console.error('  [Lá»–I EVAL]:', res.result.value.error, res.result.value.stack);
        }
        return res?.result?.value;
    }

    async function takeScreenshot(fileName) {
        const res = await send('Page.captureScreenshot', { format: 'png' });
        if (res && res.data) {
            const buffer = Buffer.from(res.data, 'base64');
            writeFileSync(`${ARTIFACTS_DIR}\\${fileName}`, buffer);
            console.log(`  [áº¢NH CHá»¤P] ÄÃ£ lÆ°u: ${fileName}`);
        }
    }

    // Äá»£i DOM sáºµn sÃ ng
    for (let i = 0; i < 20; i++) {
        const check = await evalCode(`document.querySelectorAll('.hero-slide').length`);
        if (check === 3) break;
        await sleep(300);
    }

    // ==========================================
    // PHáº¦N 1: KIá»‚M TRA 3 SLIDE VÃ€ Bá» Cá»¤C AN TOÃ€N
    // ==========================================
    console.log("\n--- KIá»‚M TRA SLIDE 1: CÃ  phÃª RÃªve ---");
    const slide1Info = await evalCode(`{
        const s1 = document.querySelector('.hero-slide.slide-1');
        const title = s1.querySelector('.slide-title')?.textContent.trim();
        const tag = s1.querySelector('.slide-tag')?.textContent.trim();
        const desc = s1.querySelector('.slide-desc')?.textContent.trim();
        const img = s1.querySelector('.slide-product-img');
        const cta = s1.querySelector('.btn-primary-slide');
        const prevBtn = document.querySelector('.slider-btn-prev');
        const nextBtn = document.querySelector('.slider-btn-next');

        const prevRect = prevBtn.getBoundingClientRect();
        const contentRect = s1.querySelector('.slide-content').getBoundingClientRect();
        const mediaRect = s1.querySelector('.slide-media').getBoundingClientRect();
        const nextRect = nextBtn.getBoundingClientRect();

        const safeMarginLeft = contentRect.left - prevRect.right;
        const safeMarginRight = nextRect.left - mediaRect.right;

        return {
            isActive: s1.classList.contains('active'),
            title,
            tag,
            desc,
            imgSrc: img?.getAttribute('src'),
            imgLoaded: img?.complete && img?.naturalWidth > 0,
            imgNaturalWidth: img?.naturalWidth,
            ctaText: cta?.textContent.trim(),
            safeMarginLeft,
            safeMarginRight
        };
    }`);
    console.log("  ThÃ´ng tin Slide 1:", JSON.stringify(slide1Info, null, 2));

    if (!slide1Info.isActive) throw new Error("Slide 1 pháº£i lÃ  slide active máº·c Ä‘á»‹nh");
    if (!slide1Info.title.includes("CÃ  phÃª RÃªve")) throw new Error("TiÃªu Ä‘á» Slide 1 pháº£i lÃ  CÃ  phÃª RÃªve");
    if (!slide1Info.imgLoaded) throw new Error("áº¢nh CÃ  phÃª RÃªve chÆ°a táº£i Ä‘Æ°á»£c hoáº·c bá»‹ lá»—i");
    if (slide1Info.safeMarginLeft < 5) throw new Error("NÃºt prev Ä‘ang Ä‘Ã¨ hoáº·c quÃ¡ sÃ¡t ná»™i dung chá»¯");
    await takeScreenshot("verify_hero_slide1_caphe_reve.png");

    // Test báº¥m CTA Slide 1
    console.log("  Kiá»ƒm tra CTA Slide 1 -> Má»Ÿ Quick View CÃ  phÃª RÃªve");
    await evalCode(`document.querySelector('.hero-slide.slide-1 .btn-primary-slide')?.click();`);
    await sleep(400);
    const qv1Check = await evalCode(`{
        const modal = document.getElementById('quickViewModal');
        const title = document.getElementById('modalProductName')?.textContent.trim();
        const isOpen = modal && modal.classList.contains('active');
        return { isOpen, title };
    }`);
    console.log("  Káº¿t quáº£ má»Ÿ Quick View:", JSON.stringify(qv1Check));
    if (!qv1Check.isOpen || !qv1Check.title.includes("CÃ  phÃª RÃªve")) {
        throw new Error("CTA Slide 1 khÃ´ng má»Ÿ Ä‘Ãºng Quick View cho CÃ  phÃª RÃªve");
    }
    await evalCode(`closeQuickView();`);
    await sleep(300);

    // Chuyá»ƒn sang Slide 2 báº±ng nÃºt Next
    console.log("\n--- KIá»‚M TRA SLIDE 2: Matcha DÃ¢u ---");
    await evalCode(`document.querySelector('.slider-btn-next')?.click();`);
    await sleep(600);

    const slide2Info = await evalCode(`{
        const s2 = document.querySelector('.hero-slide.slide-2');
        const title = s2.querySelector('.slide-title')?.textContent.trim();
        const tag = s2.querySelector('.slide-tag')?.textContent.trim();
        const desc = s2.querySelector('.slide-desc')?.textContent.trim();
        const img = s2.querySelector('.slide-product-img');
        const cta = s2.querySelector('.btn-primary-slide');
        const dots = Array.from(document.querySelectorAll('.slider-dot')).map(d => d.classList.contains('active'));

        return {
            isActive: s2.classList.contains('active'),
            title,
            tag,
            desc,
            imgSrc: img?.getAttribute('src'),
            imgLoaded: img?.complete && img?.naturalWidth > 0,
            ctaText: cta?.textContent.trim(),
            activeDotIndex: dots.indexOf(true)
        };
    }`);
    console.log("  ThÃ´ng tin Slide 2:", JSON.stringify(slide2Info, null, 2));

    if (!slide2Info.isActive) throw new Error("Slide 2 pháº£i active sau khi báº¥m nÃºt Next");
    if (!slide2Info.title.includes("Matcha DÃ¢u")) throw new Error("TiÃªu Ä‘á» Slide 2 pháº£i lÃ  Matcha DÃ¢u");
    if (!slide2Info.imgLoaded) throw new Error("áº¢nh Matcha DÃ¢u chÆ°a táº£i Ä‘Æ°á»£c hoáº·c bá»‹ lá»—i");
    if (slide2Info.activeDotIndex !== 1) throw new Error("Dot thá»© 2 pháº£i active trÃªn Slide 2");
    await takeScreenshot("verify_hero_slide2_matcha_dau.png");

    // Test báº¥m CTA Slide 2
    console.log("  Kiá»ƒm tra CTA Slide 2 -> Má»Ÿ Quick View Matcha DÃ¢u");
    await evalCode(`document.querySelector('.hero-slide.slide-2 .btn-primary-slide')?.click();`);
    await sleep(400);
    const qv2Check = await evalCode(`{
        const modal = document.getElementById('quickViewModal');
        const title = document.getElementById('modalProductName')?.textContent.trim();
        const isOpen = modal && modal.classList.contains('active');
        return { isOpen, title };
    }`);
    console.log("  Káº¿t quáº£ má»Ÿ Quick View:", JSON.stringify(qv2Check));
    if (!qv2Check.isOpen || !qv2Check.title.includes("Matcha DÃ¢u")) {
        throw new Error("CTA Slide 2 khÃ´ng má»Ÿ Ä‘Ãºng Quick View cho Matcha DÃ¢u");
    }
    await evalCode(`closeQuickView();`);
    await sleep(300);

    // Chuyá»ƒn sang Slide 3 báº±ng báº¥m vÃ o dot 3
    console.log("\n--- KIá»‚M TRA SLIDE 3: Uji Matcha Latte ---");
    await evalCode(`document.querySelectorAll('.slider-dot')[2]?.click();`);
    await sleep(600);

    const slide3Info = await evalCode(`{
        const s3 = document.querySelector('.hero-slide.slide-3');
        const title = s3.querySelector('.slide-title')?.textContent.trim();
        const tag = s3.querySelector('.slide-tag')?.textContent.trim();
        const desc = s3.querySelector('.slide-desc')?.textContent.trim();
        const img = s3.querySelector('.slide-product-img');
        const cta = s3.querySelector('.btn-primary-slide');
        const dots = Array.from(document.querySelectorAll('.slider-dot')).map(d => d.classList.contains('active'));

        return {
            isActive: s3.classList.contains('active'),
            title,
            tag,
            desc,
            imgSrc: img?.getAttribute('src'),
            imgLoaded: img?.complete && img?.naturalWidth > 0,
            ctaText: cta?.textContent.trim(),
            activeDotIndex: dots.indexOf(true)
        };
    }`);
    console.log("  ThÃ´ng tin Slide 3:", JSON.stringify(slide3Info, null, 2));

    if (!slide3Info.isActive) throw new Error("Slide 3 pháº£i active sau khi báº¥m dot 3");
    if (!slide3Info.title.includes("Uji Matcha Latte")) throw new Error("TiÃªu Ä‘á» Slide 3 pháº£i lÃ  Uji Matcha Latte");
    if (!slide3Info.imgLoaded) throw new Error("áº¢nh Uji Matcha Latte chÆ°a táº£i Ä‘Æ°á»£c hoáº·c bá»‹ lá»—i");
    if (slide3Info.activeDotIndex !== 2) throw new Error("Dot thá»© 3 pháº£i active trÃªn Slide 3");
    await takeScreenshot("verify_hero_slide3_uji_matcha.png");

    // Test báº¥m CTA Slide 3
    console.log("  Kiá»ƒm tra CTA Slide 3 -> Má»Ÿ Quick View Uji Matcha Latte");
    await evalCode(`document.querySelector('.hero-slide.slide-3 .btn-primary-slide')?.click();`);
    await sleep(400);
    const qv3Check = await evalCode(`{
        const modal = document.getElementById('quickViewModal');
        const title = document.getElementById('modalProductName')?.textContent.trim();
        const isOpen = modal && modal.classList.contains('active');
        return { isOpen, title };
    }`);
    console.log("  Káº¿t quáº£ má»Ÿ Quick View:", JSON.stringify(qv3Check));
    if (!qv3Check.isOpen || !qv3Check.title.includes("Uji Matcha Latte")) {
        throw new Error("CTA Slide 3 khÃ´ng má»Ÿ Ä‘Ãºng Quick View cho Uji Matcha Latte");
    }
    await evalCode(`closeQuickView();`);
    await sleep(300);

    // ==========================================
    // PHáº¦N 2: KIá»‚M TRA CÃ‚U CHUYá»†N THÆ¯Æ NG HIá»†U
    // ==========================================
    console.log("\n--- KIá»‚M TRA PHáº¦N CÃ‚U CHUYá»†N THÆ¯Æ NG HIá»†U ---");
    await evalCode(`document.getElementById('brandStory')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(500);

    const brandStoryCheck = await evalCode(`{
        const section = document.getElementById('brandStory');
        const thumbs = Array.from(section.querySelectorAll('.showcase-thumb')).map(img => ({
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt'),
            loaded: img.complete && img.naturalWidth > 0,
            width: img.naturalWidth,
            height: img.naturalHeight
        }));
        const badgeTitle = section.querySelector('.badge-text-title')?.textContent.trim();
        const heading = section.querySelector('.story-heading')?.textContent.trim();
        const features = Array.from(section.querySelectorAll('.feature-item h4')).map(h => h.textContent.trim());

        return {
            thumbsCount: thumbs.length,
            allThumbsLoaded: thumbs.every(t => t.loaded),
            thumbs,
            badgeTitle,
            headingSnippet: heading?.slice(0, 40),
            features
        };
    }`);
    console.log("  ThÃ´ng tin Brand Story:", JSON.stringify(brandStoryCheck, null, 2));

    if (brandStoryCheck.thumbsCount !== 4 || !brandStoryCheck.allThumbsLoaded) {
        throw new Error("4 áº£nh showcase sáº£n pháº©m trong CÃ¢u chuyá»‡n thÆ°Æ¡ng hiá»‡u pháº£i táº£i thÃ nh cÃ´ng");
    }
    await takeScreenshot("verify_brand_story_showcase.png");

    // ==========================================
    // PHáº¦N 3: KIá»‚M TRA HTTP Má»ŒI áº¢NH TRÃŠN TRANG CHá»¦
    // ==========================================
    console.log("\n--- KIá»‚M TRA MÃƒ HTTP Cá»¦A Táº¤T Cáº¢ áº¢NH TRÃŠN TRANG CHá»¦ ---");
    const imageHttpCheck = await evalCode(`(async () => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const results = await Promise.all(imgs.map(async img => {
            const src = img.currentSrc || img.src || img.getAttribute('src');
            try {
                const res = await fetch(src, { method: 'HEAD' });
                return { src, ok: res.ok, status: res.status };
            } catch (e) {
                return { src, ok: false, error: e.message };
            }
        }));
        const failed = results.filter(r => !r.ok);
        return {
            totalChecked: results.length,
            failedCount: failed.length,
            failed
        };
    })()`);

    console.log(`  Tá»•ng sá»‘ tháº» img kiá»ƒm tra: ${imageHttpCheck.totalChecked}`);
    console.log(`  Sá»‘ áº£nh khÃ´ng tráº£ vá» HTTP 200: ${imageHttpCheck.failedCount}`);
    if (imageHttpCheck.failedCount > 0) {
        console.error("  Danh sÃ¡ch áº£nh lá»—i HTTP:", imageHttpCheck.failed);
        throw new Error(`CÃ³ ${imageHttpCheck.failedCount} áº£nh lá»—i HTTP trÃªn trang chá»§`);
    }

    // ==========================================
    // PHáº¦N 4: KIá»‚M TRA RESPONSIVE MOBILE (390 x 844)
    // ==========================================
    console.log("\n--- KIá»‚M TRA RESPONSIVE MOBILE (390 x 844) ---");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 2,
        mobile: true
    });
    await evalCode(`window.scrollTo(0, 0);`);
    await sleep(1000);

    const mobileHeroCheck = await evalCode(`{
        const prev = document.querySelector('.slider-btn-prev');
        const next = document.querySelector('.slider-btn-next');
        const prevDisplay = window.getComputedStyle(prev).display;
        const nextDisplay = window.getComputedStyle(next).display;
        const dots = document.querySelector('.slider-dots');
        const dotsDisplay = window.getComputedStyle(dots).display;
        const sliderH = document.querySelector('.hero-slider').offsetHeight;

        return {
            arrowsHidden: prevDisplay === 'none' && nextDisplay === 'none',
            dotsVisible: dotsDisplay !== 'none',
            sliderHeight: sliderH
        };
    }`);
    console.log("  Kiá»ƒm tra Banner trÃªn mobile:", JSON.stringify(mobileHeroCheck));
    if (!mobileHeroCheck.arrowsHidden || !mobileHeroCheck.dotsVisible) {
        throw new Error("MÅ©i tÃªn pháº£i áº©n vÃ  dots pháº£i hiá»ƒn thá»‹ trÃªn mobile");
    }
    await takeScreenshot("verify_hero_mobile_slide1.png");

    await evalCode(`document.getElementById('brandStory')?.scrollIntoView({ behavior: 'instant' });`);
    await sleep(500);
    await takeScreenshot("verify_brand_story_mobile.png");

    console.log("\n  Lá»—i console:", consoleErrors);
    if (consoleErrors.length > 0) {
        throw new Error(`CÃ³ ${consoleErrors.length} lá»—i console phÃ¡t sinh`);
    }

    console.log("\n========================================================");
    console.log("  KIá»‚M THá»¬ HERO CAROUSEL & THÆ¯Æ NG HIá»†U ÄÃƒ VÆ¯á»¢T QUA 100%!");
    console.log("========================================================");

    chrome.kill();
}

main().catch(err => {
    console.error("\nLá»–I KIá»‚M THá»¬:", err.message);
    process.exit(1);
});
