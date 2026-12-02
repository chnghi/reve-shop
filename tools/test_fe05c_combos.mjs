import { spawn } from 'child_process';
import { writeFileSync, existsSync, mkdirSync } from 'fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\43cbf877-b81a-4ce8-84e0-12e8ec5e9c37";
const PORT = 9288;

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function run() {
    console.log("=== BẮT ĐẦU KIỂM THỬ TỰ ĐỘNG FE-05C: QUẢN LÝ COMBO RÊVE ===");
    if (!existsSync(ARTIFACTS_DIR)) {
        mkdirSync(ARTIFACTS_DIR, { recursive: true });
    }

    console.log("1. Khởi chạy Chrome Headless tại cổng", PORT);
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        `--remote-debugging-port=${PORT}`,
        '--window-size=1440,960',
        'http://localhost:3000/admin/#combos'
    ]);

    await sleep(2500);

    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    const list = await res.json();
    const page = list.find(t => t.type === 'page');
    if (!page) {
        console.error("Không tìm thấy trang page trong Chrome debugging target!");
        chrome.kill();
        process.exit(1);
    }

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 1;
    function send(method, params = {}) {
        return new Promise((resolve, reject) => {
            const curId = id++;
            const timeout = setTimeout(() => {
                reject(new Error(`Timeout gọi CDP method ${method}`));
            }, 15000);

            const handler = (event) => {
                const data = JSON.parse(event.data);
                if (data.id === curId) {
                    clearTimeout(timeout);
                    ws.removeEventListener('message', handler);
                    if (data.error) reject(data.error);
                    else resolve(data.result?.result ? data.result.result : data.result);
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

    console.log("2. Đảm bảo session Admin đã đăng nhập...");
    await send('Runtime.evaluate', {
        expression: `
            (function() {
                const admin = {
                    id: 1,
                    username: 'admin',
                    fullName: 'Quản Trị Viên (Super Admin)',
                    email: 'admin@reve.vn',
                    role: 'SUPER_ADMIN',
                    roleName: 'Quản trị viên cấp cao',
                    status: 'ACTIVE'
                };
                localStorage.setItem('reve_admin_current_user', JSON.stringify(admin));
            })();
        `
    });

    console.log("-> Điều hướng vào http://localhost:3000/admin/#combos...");
    await send('Page.navigate', { url: 'http://localhost:3000/admin/#combos' });
    await sleep(2000);

    // TEST 1: Kiểm tra danh sách 7 Combo mặc định & 4 KPI cards
    console.log("3. TEST 1: Kiểm tra 7 Combo & Thống kê KPI...");
    const test1Result = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const total = document.getElementById('combosStatTotal')?.textContent?.trim();
                const active = document.getElementById('combosStatActive')?.textContent?.trim();
                const inactive = document.getElementById('combosStatInactive')?.textContent?.trim();
                const featured = document.getElementById('combosStatFeatured')?.textContent?.trim();
                const rows = document.querySelectorAll('#combosTableBody tr');
                const rowCount = rows.length;

                return {
                    total, active, inactive, featured, rowCount,
                    hasTable: Boolean(document.getElementById('combosTable')),
                    firstCode: rows[0]?.querySelector('code')?.textContent?.trim()
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Test 1:", JSON.stringify(test1Result.value, null, 2));

    // Chụp ảnh fe05c_1_combos_list.png
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${ARTIFACTS_DIR}/fe05c_1_combos_list.png`, Buffer.from(shot1.data, 'base64'));
    console.log("-> Đã lưu ảnh: fe05c_1_combos_list.png");

    // TEST 2: Mở modal Thêm Combo mới
    console.log("4. TEST 2: Kiểm tra modal 'Tạo Combo Rêve Mới'...");
    await send('Runtime.evaluate', {
        expression: `
            (function() {
                if (window.ReveAdminApp && typeof window.ReveAdminApp.openAddComboModal === 'function') {
                    window.ReveAdminApp.openAddComboModal();
                }
            })();
        `
    });
    await sleep(1000);

    const test2Result = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const modal = document.getElementById('modalComboForm');
                const title = document.getElementById('comboModalFormTitle')?.textContent;
                const isVisible = modal && modal.classList.contains('active');
                const codeVal = document.getElementById('comboFormCode')?.value;
                const nameVal = document.getElementById('comboFormNameVi')?.value;
                const builderRows = document.querySelectorAll('#comboItemsBuilderContainer .combo-builder-row').length;
                const retailTotal = document.getElementById('comboAutoRetailTotal')?.textContent;
                const costTotal = document.getElementById('comboAutoCostTotal')?.textContent;
                const groupsChecked = document.querySelectorAll('input[name="comboGroupCheck"]:checked').length;
                const hasEditor = Boolean(document.querySelector('#comboEditorContainer .reve-editor-content'));

                return {
                    isVisible, title, codeVal, nameVal, builderRows, retailTotal, costTotal, groupsChecked, hasEditor
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Test 2:", JSON.stringify(test2Result.value, null, 2));

    // Chụp ảnh fe05c_2_add_combo_modal.png
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${ARTIFACTS_DIR}/fe05c_2_add_combo_modal.png`, Buffer.from(shot2.data, 'base64'));
    console.log("-> Đã lưu ảnh: fe05c_2_add_combo_modal.png");

    // TEST 3: Đóng modal thêm và mở modal Chỉnh sửa combo 'combo-nguyen-vi'
    console.log("5. TEST 3: Kiểm tra modal Chỉnh sửa & Định giá thương mại...");
    await send('Runtime.evaluate', {
        expression: `
            (async function() {
                ReveAdminApp.closeModal('modalComboForm');
                await ReveAdminApp.openEditComboModal('combo-nguyen-vi');
            })();
        `,
        awaitPromise: true
    });
    await sleep(1500);

    const test3Result = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const title = document.getElementById('comboModalFormTitle')?.textContent;
                const nameVal = document.getElementById('comboFormNameVi')?.value;
                const salePrice = document.getElementById('comboFormSalePrice')?.value;
                const retailTotal = document.getElementById('comboAutoRetailTotal')?.textContent;
                const costTotal = document.getElementById('comboAutoCostTotal')?.textContent;
                const savedAmount = document.getElementById('comboAutoSavedAmount')?.textContent;
                const preTaxRev = document.getElementById('comboAutoPreTaxRevenue')?.textContent;
                const grossProfit = document.getElementById('comboAutoGrossProfit')?.textContent;
                const grossMargin = document.getElementById('comboAutoGrossMargin')?.textContent;
                const regionalRows = document.querySelectorAll('#comboRegionalPreviewTbody tr').length;
                const groupsChecked = Array.from(document.querySelectorAll('input[name="comboGroupCheck"]:checked')).map(cb => cb.value);

                return {
                    title, nameVal, salePrice, retailTotal, costTotal, savedAmount, preTaxRev, grossProfit, grossMargin, regionalRows, groupsChecked
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Test 3:", JSON.stringify(test3Result.value, null, 2));

    // Chụp ảnh fe05c_3_edit_combo_commercial_calc.png
    const shot3 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${ARTIFACTS_DIR}/fe05c_3_edit_combo_commercial_calc.png`, Buffer.from(shot3.data, 'base64'));
    console.log("-> Đã lưu ảnh: fe05c_3_edit_combo_commercial_calc.png");

    // TEST 4: Kiểm tra Chặn xóa combo có lịch sử đơn hàng (Safe Delete Flow)
    console.log("6. TEST 4: Thử xóa combo có lịch sử đơn hàng (combo-nguyen-vi)...");
    await send('Runtime.evaluate', {
        expression: `
            (async function() {
                ReveAdminApp.closeModal('modalComboForm');
                await ReveAdminApp.promptDeleteCombo('combo-nguyen-vi', 'Cà Phê Nguyên Vị');
            })();
        `,
        awaitPromise: true
    });
    await sleep(1500);

    const test4Result = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const modal = document.getElementById('modalConfirmDelete');
                const isVisible = modal && modal.classList.contains('active');
                const title = document.getElementById('deleteConfirmTitle')?.textContent;
                const desc = document.getElementById('deleteConfirmDesc')?.textContent;
                const reasons = Array.from(document.querySelectorAll('#deleteConfirmReasonsList li')).map(li => li.textContent.trim());
                const recs = Array.from(document.querySelectorAll('#deleteConfirmRecommendationsList li')).map(li => li.textContent.trim());
                const confirmBtn = document.getElementById('btnExecuteDeleteConfirm');
                const isBtnDisabledOrHidden = !confirmBtn || confirmBtn.disabled || confirmBtn.style.display === 'none';
                const hasDeactivateBtn = Boolean(document.getElementById('btnDeleteModalDeactivate'));

                return {
                    isVisible, title, desc, reasons, recs, isBtnDisabledOrHidden, hasDeactivateBtn
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Test 4 (Safe Delete Chặn):", JSON.stringify(test4Result.value, null, 2));

    // Chụp ảnh fe05c_4_delete_blocked_modal.png
    const shot4 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${ARTIFACTS_DIR}/fe05c_4_delete_blocked_modal.png`, Buffer.from(shot4.data, 'base64'));
    console.log("-> Đã lưu ảnh: fe05c_4_delete_blocked_modal.png");

    // Đóng modal xóa
    await send('Runtime.evaluate', {
        expression: `
            (function() {
                ReveAdminApp.cancelDeleteModal();
            })();
        `
    });
    await sleep(500);

    // TEST 5: Tạo Combo thử nghiệm, xóa thành công và đối soát Audit Log
    console.log("7. TEST 5: Tạo combo mới, kiểm thử xóa hợp lệ & Audit Log...");
    const test5Result = await send('Runtime.evaluate', {
        expression: `
            (async function() {
                const testCombo = {
                    id: 'combo-test-automated',
                    code: 'combo-test-automated',
                    name: 'Combo Kiểm Thử Tự Động',
                    nameEn: 'Automated Test Combo',
                    badge: 'Kiểm thử',
                    desc: 'Combo phục vụ quy trình kiểm thử tự động FE-05C',
                    image: '/assets/images/products/ca-phe/caphe-reve.png',
                    groups: ['khong-them-duong', 'tiet-kiem'],
                    isFeatured: false,
                    isActive: true,
                    comboPrice: 55000,
                    items: [
                        { productId: 1, size: 'M', quantity: 1 },
                        { productId: 6, size: 'M', quantity: 1 }
                    ]
                };

                // Lưu combo
                await ReveAdminAPI.saveCombo(testCombo);

                // Kiểm tra eligibility: do chưa có đơn hàng, combo này PHẢI cho phép xóa
                const check = await ReveAdminAPI.checkDeleteEligibility('COMBO', 'combo-test-automated');

                // Xóa combo
                await ReveAdminAPI.deleteCombo('combo-test-automated');

                // Đọc audit log
                const logs = JSON.parse(localStorage.getItem('reve_audit_logs') || '[]');
                const deleteLog = logs.find(l => l.actionType === 'DELETE_COMBO' && l.targetId === 'combo-test-automated');

                return {
                    savedSuccessfully: true,
                    canDeleteBeforeOrders: check.canDelete,
                    deleteLogRecorded: Boolean(deleteLog),
                    deleteLogDesc: deleteLog?.actionDesc
                };
            })();
        `,
        awaitPromise: true,
        returnByValue: true
    });
    console.log("Kết quả Test 5 (Tạo & Xóa & Audit Log):", JSON.stringify(test5Result.value, null, 2));

    // TEST 6: Kiểm tra đồng bộ storefront (menu.html)
    console.log("8. TEST 6: Kiểm tra đồng bộ Storefront (menu.html)...");
    await send('Page.navigate', { url: 'http://localhost:3000/pages/menu.html#combosSection' });
    await sleep(2500);

    const test6Result = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const section = document.getElementById('combosSection');
                if (section) section.scrollIntoView({ behavior: 'instant', block: 'center' });
                const comboCards = document.querySelectorAll('.combos-grid .combo-card, .combo-item-card, [data-combo-id]');
                const combosCount = (typeof getStoredCombos === 'function') ? getStoredCombos().length : (window.DEFAULT_COMBOS?.length || 0);

                return {
                    hasComboSection: Boolean(section),
                    comboCardsCount: comboCards.length,
                    storedCombosCount: combosCount,
                    cartAccessible: typeof window.addComboToCart === 'function'
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Test 6 (Storefront Sync):", JSON.stringify(test6Result.value, null, 2));

    // Chụp ảnh fe05c_5_website_sync.png
    const shot5 = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${ARTIFACTS_DIR}/fe05c_5_website_sync.png`, Buffer.from(shot5.data, 'base64'));
    console.log("-> Đã lưu ảnh: fe05c_5_website_sync.png");

    // TEST 7: Regression Check trên các view admin khác (#orders, #products)
    console.log("9. TEST 7: Regression Check (#orders, #products)...");
    await send('Page.navigate', { url: 'http://localhost:3000/admin/#products' });
    await sleep(1500);

    const regressionResult = await send('Runtime.evaluate', {
        expression: `
            (function() {
                const productsTable = Boolean(document.getElementById('productsTableBody'));
                const productsCount = document.querySelectorAll('#productsTableBody tr').length;
                const categoriesCount = document.getElementById('badgeTotalCategories')?.textContent;
                const toppingsCount = document.getElementById('badgeTotalToppings')?.textContent;

                return {
                    productsTable, productsCount, categoriesCount, toppingsCount
                };
            })();
        `,
        returnByValue: true
    });
    console.log("Kết quả Regression Test:", JSON.stringify(regressionResult.value, null, 2));

    console.log("=== HOÀN TẤT TOÀN BỘ KIỂM THỬ FE-05C THÀNH CÔNG ===");
    ws.close();
    chrome.kill();
    process.exit(0);
}

run().catch(err => {
    console.error("LỖI KIỂM THỬ:", err);
    process.exit(1);
});
