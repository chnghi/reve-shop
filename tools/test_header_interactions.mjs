import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function run() {
    console.log("Starting Chrome...");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9299',
        '--window-size=1440,900',
        'http://localhost:3000/'
    ]);

    await sleep(2000);

    const res = await fetch('http://127.0.0.1:9299/json/list');
    const list = await res.json();
    const page = list.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);

    let id = 1;
    function send(method, params = {}) {
        return new Promise((resolve) => {
            const curId = id++;
            const handler = (event) => {
                const data = JSON.parse(event.data);
                if (data.id === curId) {
                    ws.removeEventListener('message', handler);
                    resolve(data.result);
                }
            };
            ws.addEventListener('message', handler);
            ws.send(JSON.stringify({ id: curId, method, params }));
        });
    }

    await new Promise(r => ws.onopen = r);
    await send('Page.enable');
    await send('DOM.enable');
    await send('Runtime.enable');

    await sleep(1000);

    // 1. Add 1 item to cart via JS and close drawer to see the button badge
    await send('Runtime.evaluate', {
        expression: `
            localStorage.setItem('reve_cart_items', JSON.stringify([{ productId: 2, name: 'Phin Đen Đá', size: 'M', quantity: 1, unitPrice: 29000 }]));
            if (typeof updateCartBadge === 'function') updateCartBadge();
            const drawer = document.getElementById('miniCartDrawer');
            if (drawer) drawer.classList.remove('open');
            const overlay = document.getElementById('cartOverlay');
            if (overlay) overlay.classList.remove('active');
        `
    });

    await sleep(500);

    // Screenshot with Cart = 1 in Vietnamese
    let snap = await send('Page.captureScreenshot', {
        clip: { x: 0, y: 0, width: 1440, height: 160, scale: 1 }
    });
    writeFileSync(`${ARTIFACTS_DIR}/verify_header_cart_1_vi.png`, Buffer.from(snap.data, 'base64'));
    console.log("Saved verify_header_cart_1_vi.png");

    // 2. Click flag to toggle to English
    await send('Runtime.evaluate', {
        expression: `
            document.getElementById('langSwitcherBtn').click();
        `
    });

    await sleep(500);

    // Screenshot in English (shows VN flag)
    snap = await send('Page.captureScreenshot', {
        clip: { x: 0, y: 0, width: 1440, height: 160, scale: 1 }
    });
    writeFileSync(`${ARTIFACTS_DIR}/verify_header_en.png`, Buffer.from(snap.data, 'base64'));
    console.log("Saved verify_header_en.png");

    // 3. Click flag to toggle back to Vietnamese
    await send('Runtime.evaluate', {
        expression: `
            document.getElementById('langSwitcherBtn').click();
        `
    });

    await sleep(500);

    // Screenshot back in Vietnamese
    snap = await send('Page.captureScreenshot', {
        clip: { x: 0, y: 0, width: 1440, height: 160, scale: 1 }
    });
    writeFileSync(`${ARTIFACTS_DIR}/verify_header_vi_restored.png`, Buffer.from(snap.data, 'base64'));
    console.log("Saved verify_header_vi_restored.png");

    chrome.kill();
    process.exit(0);
}

run().catch(console.error);
