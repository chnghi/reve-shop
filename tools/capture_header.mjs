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

    // Wait 1s for render
    await sleep(1000);

    // Get screenshot of header
    const { data } = await send('Page.captureScreenshot', {
        clip: { x: 0, y: 0, width: 1440, height: 160, scale: 1 }
    });

    writeFileSync(`${ARTIFACTS_DIR}/inspect_current_header.png`, Buffer.from(data, 'base64'));
    console.log("Screenshot saved to inspect_current_header.png");

    chrome.kill();
    process.exit(0);
}

run().catch(console.error);
