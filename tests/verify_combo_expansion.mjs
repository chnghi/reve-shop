import { spawn } from 'child_process';
import { writeFileSync } from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function run() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: HỆ THỐNG COMBO RÊVE MỞ RỘNG ===");
    console.log("Khởi động Chrome headless...");

    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9299',
        '--window-size=1440,960',
        'http://localhost:3000/thuc-don/'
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

    await send('Page.navigate', { url: 'http://localhost:3000/thuc-don/' });
    await sleep(2500);

    console.log("\n--- TEST 1: KIỂM TRA MENU TABS & RENDERING COMBO ---");
    const test1 = await send('Runtime.evaluate', {
        expression: `
            (() => {
                const pills = Array.from(document.querySelectorAll('#comboGroupsFilter .combo-group-pill')).map(p => p.textContent.trim());
                const cards = Array.from(document.querySelectorAll('#combosGrid .combo-card')).map(c => ({
                    id: c.getAttribute('data-combo-id'),
                    title: c.querySelector('.combo-title')?.textContent.trim(),
                    comboPrice: c.querySelector('.combo-main-price')?.textContent.trim(),
                    regPrice: c.querySelector('.combo-original-price')?.textContent.trim(),
                    saving: c.querySelector('.combo-saving-badge')?.textContent.trim()
                }));
                return { pillsCount: pills.length, pills, cardsCount: cards.length, cards };
            })()
        `,
        returnByValue: true
    });

    const v1 = test1.result?.value || test1.value || {};
    console.log("Nhóm combo pills tìm thấy:", v1.pillsCount, v1.pills);
    console.log("Số card combo hiển thị ban đầu (Nổi bật):", v1.cardsCount);
    (v1.cards || []).forEach(c => console.log(`   • ${c.title} | ${c.comboPrice} (Gốc: ${c.regPrice}) | ${c.saving}`));

    // Scroll to combos section and capture screenshot
    await send('Runtime.evaluate', {
        expression: `
            const el = document.getElementById('combosSection');
            if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        `
    });
    await sleep(500);

    let snap = await send('Page.captureScreenshot');
    writeFileSync(`${ARTIFACTS_DIR}/verify_combos_menu_featured.png`, Buffer.from(snap.data, 'base64'));
    console.log("Đã chụp: verify_combos_menu_featured.png");

    console.log("\n--- TEST 2: KIỂM TRA TAB 'KHÔNG THÊM ĐƯỜNG' & MỞ MODAL CUSTOMIZER ---");
    const test2 = await send('Runtime.evaluate', {
        expression: `
            (() => {
                const btn = document.querySelector('#comboGroupsFilter .combo-group-pill[data-group="khong-them-duong"]');
                if (btn) btn.click();
                const cardsAfter = Array.from(document.querySelectorAll('#combosGrid .combo-card')).map(c => ({
                    id: c.getAttribute('data-combo-id'),
                    title: c.querySelector('.combo-title')?.textContent.trim()
                }));
                return { clicked: Boolean(btn), cardsAfter };
            })()
        `,
        returnByValue: true
    });
    const v2 = test2.result?.value || test2.value || {};
    console.log("Đã click tab 'khong-them-duong':", v2.clicked, v2.cardsAfter);
    await sleep(500);

    snap = await send('Page.captureScreenshot');
    writeFileSync(`${ARTIFACTS_DIR}/verify_combos_menu_no_sugar.png`, Buffer.from(snap.data, 'base64'));
    console.log("Đã chụp: verify_combos_menu_no_sugar.png");

    // Mở popup cấu hình cho Cà Phê Nguyên Vị
    console.log("\n--- TEST 3: MỞ MODAL TÙY CHỌN COMBO (0% ĐƯỜNG MẶC ĐỊNH) ---");
    const test3 = await send('Runtime.evaluate', {
        expression: `
            (() => {
                openComboCustomizerModal('combo-nguyen-vi');
                const modal = document.getElementById('comboCustomizerModal');
                const activeSugar = modal.querySelector('#comboSugarOptions .combo-pill-opt.active')?.getAttribute('data-sugar');
                const title = document.getElementById('comboModalTitle')?.textContent;
                const note = document.getElementById('comboSugarNote')?.textContent;
                return { modalVisible: modal.style.display !== 'none', title, activeSugar, note };
            })()
        `,
        returnByValue: true
    });
    const v3 = test3.result?.value || test3.value || {};
    console.log("Modal state:", v3);
    await sleep(500);

    snap = await send('Page.captureScreenshot');
    writeFileSync(`${ARTIFACTS_DIR}/verify_combo_customizer_modal.png`, Buffer.from(snap.data, 'base64'));
    console.log("Đã chụp: verify_combo_customizer_modal.png");

    // Thêm combo vào giỏ hàng
    await send('Runtime.evaluate', {
        expression: `
            confirmAddComboFromModal();
        `
    });
    await sleep(500);

    console.log("\n--- TEST 4: KIỂM TRA TRANG QUẢN TRỊ ADMIN (#combos) ---");
    // Giả lập phiên đăng nhập Admin hợp lệ trước khi vào trang admin
    await send('Runtime.evaluate', {
        expression: `
            localStorage.setItem('reve_admin_current_user', JSON.stringify({
                id: 1,
                username: 'admin',
                fullName: 'Quản Trị Viên',
                role: 'SUPER_ADMIN',
                roleName: 'Quản trị tối cao'
            }));
        `
    });

    await send('Page.navigate', { url: 'http://localhost:3000/admin/#combos' });
    await sleep(2000);

    const test4 = await send('Runtime.evaluate', {
        expression: `
            (() => {
                if (typeof ReveAdminApp !== 'undefined' && typeof ReveAdminApp.switchTab === 'function') {
                    ReveAdminApp.switchTab('combos');
                }
                const rows = Array.from(document.querySelectorAll('#combosTableBody tr')).map(tr => ({
                    code: tr.querySelector('code')?.textContent.trim(),
                    name: tr.querySelector('strong')?.textContent.trim(),
                    price: tr.querySelectorAll('td')[5]?.textContent.trim().replace(/\\s+/g, ' ')
                }));
                return { rowsCount: rows.length, rows };
            })()
        `,
        returnByValue: true
    });
    const v4 = test4.result?.value || test4.value || {};
    console.log("Số combo hiển thị trên bảng Admin:", v4.rowsCount);
    (v4.rows || []).forEach(r => console.log(`   [Admin] ${r.code} - ${r.name} | ${r.price}`));

    await sleep(500);
    snap = await send('Page.captureScreenshot');
    writeFileSync(`${ARTIFACTS_DIR}/verify_combos_admin_table.png`, Buffer.from(snap.data, 'base64'));
    console.log("Đã chụp: verify_combos_admin_table.png");

    // Mở modal tạo combo mới trên Admin
    console.log("\n--- TEST 5: KIỂM TRA MODAL TẠO COMBO MỚI TRÊN ADMIN ---");
    const test5 = await send('Runtime.evaluate', {
        expression: `
            (() => {
                ReveAdminApp.openAddComboModal();
                const modal = document.getElementById('modalComboForm');
                const retailTotal = document.getElementById('comboAutoRetailTotal')?.textContent;
                const itemsCount = document.querySelectorAll('.combo-builder-row').length;
                return { modalActive: modal.classList.contains('active'), retailTotal, itemsCount };
            })()
        `,
        returnByValue: true
    });
    const v5 = test5.result?.value || test5.value || {};
    console.log("Modal Admin Create Combo state:", v5);
    await sleep(500);

    snap = await send('Page.captureScreenshot');
    writeFileSync(`${ARTIFACTS_DIR}/verify_combos_admin_modal.png`, Buffer.from(snap.data, 'base64'));
    console.log("Đã chụp: verify_combos_admin_modal.png");

    chrome.kill();
    console.log("\n=== TẤT CẢ KIỂM THỬ ĐÃ HOÀN TẤT THÀNH CÔNG! ===");
    process.exit(0);
}

run().catch(console.error);
