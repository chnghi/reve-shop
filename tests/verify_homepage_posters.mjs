import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runVerification() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: 4 POSTER TRANG CHỦ & ĐA NGÔN NGỮ ===");
    console.log("Khởi động Chrome CDP trên cổng 9297...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9297',
        '--window-size=1440,900',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    const res = await fetch('http://127.0.0.1:9297/json/list');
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

    // 1. Kiểm tra không còn slider cũ
    const sliderCheck = await evalCode(`({
        hasHeroSlider: !!document.querySelector('.hero-slider'),
        hasSliderDots: document.querySelectorAll('.slider-dot').length,
        hasSliderArrows: document.querySelectorAll('.slider-arrow').length,
        hasBrandPostersShowcase: !!document.querySelector('.brand-posters-showcase')
    })`);
    console.log("1. Kiểm tra loại bỏ slider cũ:", sliderCheck);

    // 2. Kiểm tra 4 poster
    const postersInfo = await evalCode(`(() => {
        const posters = document.querySelectorAll('.brand-poster-item');
        return Array.from(posters).map(p => {
            const cs = window.getComputedStyle(p);
            const content = p.querySelector('.poster-content');
            const media = p.querySelector('.poster-media');
            const img = p.querySelector('.poster-product-img');
            const cta = p.querySelector('.btn-poster-cta');
            const cRect = content ? content.getBoundingClientRect() : null;
            const mRect = media ? media.getBoundingClientRect() : null;
            return {
                id: p.id,
                classes: p.className,
                bgColor: cs.backgroundColor,
                title: p.querySelector('.poster-title')?.textContent.trim(),
                tag: p.querySelector('.poster-tag')?.textContent.trim(),
                desc: p.querySelector('.poster-desc')?.textContent.trim(),
                ctaText: cta?.textContent.trim(),
                ctaHref: cta?.getAttribute('href'),
                imgSrc: img?.getAttribute('src'),
                imgLoaded: img?.complete && img?.naturalWidth > 0,
                imgNaturalSize: img ? [img.naturalWidth, img.naturalHeight] : null,
                layout: cRect && mRect ? (cRect.left < mRect.left ? 'content-left' : 'media-left') : 'unknown'
            };
        });
    })()`);
    console.log("2. Chi tiết 4 Posters:", JSON.stringify(postersInfo, null, 2));

    // Chụp ảnh từng poster trên desktop
    for (const p of postersInfo) {
        const clip = await evalCode(`(() => {
            const el = document.getElementById('${p.id}');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.left, y: r.top + window.scrollY, width: r.width, height: r.height, scale: 1 };
        })()`);
        if (clip) {
            await captureScreenshot(`verify_homepage_${p.id}.png`, clip);
        }
    }

    // Chụp toàn cảnh cụm 4 poster trên desktop
    const showcaseClip = await evalCode(`(() => {
        const el = document.querySelector('.brand-posters-showcase');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top + window.scrollY, width: r.width, height: r.height, scale: 1 };
    })()`);
    if (showcaseClip) {
        await captureScreenshot(`verify_homepage_posters_desktop.png`, showcaseClip);
    }

    // 3. Kiểm tra chuyển đổi ngôn ngữ tiếng Anh
    console.log("3. Kiểm tra chuyển đổi sang Tiếng Anh...");
    await evalCode(`ReveI18n.setLanguage('en');`);
    await sleep(600);

    const enPosters = await evalCode(`(() => {
        return Array.from(document.querySelectorAll('.brand-poster-item')).map(p => ({
            id: p.id,
            title: p.querySelector('.poster-title')?.textContent.trim(),
            tag: p.querySelector('.poster-tag')?.textContent.trim(),
            ctaText: p.querySelector('.btn-poster-cta')?.textContent.trim()
        }));
    })()`);
    console.log("Posters bản Tiếng Anh:", JSON.stringify(enPosters, null, 2));

    if (showcaseClip) {
        await captureScreenshot(`verify_homepage_posters_english.png`, showcaseClip);
    }

    // Chuyển lại về tiếng Việt
    await evalCode(`ReveI18n.setLanguage('vi');`);
    await sleep(400);

    // 4. Kiểm tra trên Mobile (375x812)
    console.log("4. Kiểm tra Responsive Mobile (375x812)...");
    await send('Emulation.setDeviceMetricsOverride', {
        width: 375,
        height: 812,
        deviceScaleFactor: 2,
        mobile: true
    });
    await sleep(600);

    const mobileCheck = await evalCode(`(() => {
        const showcase = document.querySelector('.brand-posters-showcase');
        const posters = Array.from(document.querySelectorAll('.brand-poster-item')).map(p => {
            const img = p.querySelector('.poster-product-img');
            const cta = p.querySelector('.btn-poster-cta');
            return {
                id: p.id,
                height: p.offsetHeight,
                imgHeight: img ? img.offsetHeight : 0,
                ctaVisible: !!cta && cta.offsetHeight > 0
            };
        });
        return {
            docScrollWidth: document.documentElement.scrollWidth,
            docClientWidth: document.documentElement.clientWidth,
            hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            posters
        };
    })()`);
    console.log("Kiểm tra Mobile:", mobileCheck);

    const mobileClip = await evalCode(`(() => {
        const el = document.querySelector('.brand-posters-showcase');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top + window.scrollY, width: r.width, height: r.height, scale: 1 };
    })()`);
    if (mobileClip) {
        await captureScreenshot(`verify_homepage_posters_mobile.png`, mobileClip);
    }

    console.log("=== KIỂM THỬ HOÀN TẤT ===");
    ws.close();
    chrome.kill();
    process.exit(0);
}

runVerification().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
