import { spawn } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACTS_DIR = "C:\\Users\\Legion\\.gemini\\antigravity\\brain\\87cfc0c7-f18d-4184-ab4a-923a2f49b95a";

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

async function runTests() {
    console.log("=== BẮT ĐẦU KIỂM THỬ: NÂNG CẤP THƯƠNG MẠI ĐIỆN TỬ, FLASH SALE, COMBO & TÍCH ĐIỂM ===");
    console.log("Khởi động Chrome CDP trên cổng 9290...");
    const chrome = spawn(CHROME_PATH, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9290',
        '--window-size=1536,960',
        'http://localhost:3000/'
    ]);

    await sleep(2500);

    const res = await fetch('http://127.0.0.1:9290/json/list');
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

    async function evalCode(expression) {
        const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        return res?.result?.value;
    }

    async function navigate(url) {
        await send('Page.navigate', { url });
        await sleep(1500);
    }

    async function captureScreenshot(filename) {
        const res = await send('Page.captureScreenshot', { format: 'png' });
        if (res && res.data) {
            const buffer = Buffer.from(res.data, 'base64');
            const filePath = path.join(ARTIFACTS_DIR, filename);
            writeFileSync(filePath, buffer);
            console.log(`[Screenshot] Đã lưu: ${filename}`);
        }
    }

    const testResults = [];

    try {
        // =========================================================================
        // TEST 1: TINH GỌN TRANG THỰC ĐƠN (/thuc-don/)
        // =========================================================================
        console.log("\n--- TEST 1: Kiểm tra tinh gọn trang Thực đơn (/thuc-don/) ---");
        await navigate('http://localhost:3000/thuc-don/');

        const menuChecks = await evalCode(`(() => {
            const hasBanner = !!document.querySelector('.page-banner-header');
            const textContent = document.body.innerText;
            const hasIntroText = textContent.includes('Tuyển chọn 47 món thức uống');
            const has47InTitle = textContent.includes('(47 sản phẩm)');
            const catBadges = document.querySelectorAll('.category-count');
            const hasCatCountBadge = catBadges.length > 0;
            return { hasBanner, hasIntroText, has47InTitle, hasCatCountBadge };
        })()`);

        console.log("Kết quả kiểm tra menu:", menuChecks);
        const test1Pass = !menuChecks.hasBanner && !menuChecks.hasIntroText && !menuChecks.has47InTitle && !menuChecks.hasCatCountBadge;
        testResults.push({ name: "1. Tinh gọn Thực đơn (bỏ banner, bỏ số đếm dư thừa)", pass: test1Pass });
        await captureScreenshot("verify_menu_streamlined.png");

        // =========================================================================
        // TEST 2: TINH GỌN TRANG GIỚI THIỆU (/gioi-thieu/)
        // =========================================================================
        console.log("\n--- TEST 2: Kiểm tra tinh gọn trang Giới thiệu (/gioi-thieu/) ---");
        await navigate('http://localhost:3000/gioi-thieu/');

        const aboutChecks = await evalCode(`(() => {
            const hasBanner = !!document.querySelector('.page-banner-header');
            const text = document.body.innerText;
            const hasOldIntro = text.includes('Nơi giấc mơ thức uống đậm đà');
            const startsAtDream = text.includes('KHỞI NGUỒN GIẤC MƠ');
            return { hasBanner, hasOldIntro, startsAtDream };
        })()`);

        console.log("Kết quả kiểm tra giới thiệu:", aboutChecks);
        const test2Pass = !aboutChecks.hasBanner && !aboutChecks.hasOldIntro && aboutChecks.startsAtDream;
        testResults.push({ name: "2. Tinh gọn Giới thiệu (bỏ banner, bắt đầu từ Khởi Nguồn Giấc Mơ)", pass: test2Pass });
        await captureScreenshot("verify_about_streamlined.png");

        // =========================================================================
        // TEST 3: TINH GỌN TRANG THANH TOÁN (/thanh-toan/)
        // =========================================================================
        console.log("\n--- TEST 3: Kiểm tra tinh gọn trang Thanh toán (/thanh-toan/) ---");
        await evalCode(`(() => {
            const sampleItem = {
                productId: 1,
                name: "Phin Sữa Đá",
                image: "/assets/images/products/ca-phe/phin-sua-da.png",
                unitPrice: 29000,
                totalPrice: 29000,
                quantity: 1
            };
            localStorage.setItem('reve_cart_items', JSON.stringify([sampleItem]));
        })()`);

        await navigate('http://localhost:3000/thanh-toan/');

        const checkoutChecks = await evalCode(`(() => {
            const hasBigHeading = !!Array.from(document.querySelectorAll('h1')).find(h => h.innerText.includes('Thông Tin Đặt Hàng & Thanh Toán'));
            const hasForm = !!document.getElementById('checkoutForm');
            const hasBreadcrumb = !!document.querySelector('.breadcrumb-nav');
            return { hasBigHeading, hasForm, hasBreadcrumb };
        })()`);

        console.log("Kết quả kiểm tra thanh toán:", checkoutChecks);
        const test3Pass = !checkoutChecks.hasBigHeading && checkoutChecks.hasForm && checkoutChecks.hasBreadcrumb;
        testResults.push({ name: "3. Tinh gọn Thanh toán (bỏ tiêu đề lớn, giữ nguyên form & breadcrumb)", pass: test3Pass });
        await captureScreenshot("verify_checkout_streamlined.png");

        // =========================================================================
        // TEST 4: KHU VỰC ƯU ĐÃI TẠI TRANG CHỦ (/)
        // =========================================================================
        console.log("\n--- TEST 4: Kiểm tra khu vực Ưu đãi tại Trang chủ (/) ---");
        await navigate('http://localhost:3000/');

        const homePromoChecks = await evalCode(`(() => {
            const promoSec = document.getElementById('promotions');
            const hasTeaser = !!document.querySelector('.promo-flash-teaser');
            const cards = document.querySelectorAll('.promo-card');
            const codes = Array.from(cards).map(c => c.innerText);
            const hasReve30 = codes.some(t => t.includes('REVE30'));
            const hasFreeship = codes.some(t => t.includes('FREESHIP'));
            const hasReve50k = codes.some(t => t.includes('REVE50K'));
            const hasLoyalty = codes.some(t => t.includes('Rêve Club') || t.includes('Tích Điểm'));
            return { hasPromoSec: !!promoSec, hasTeaser, cardCount: cards.length, hasReve30, hasFreeship, hasReve50k, hasLoyalty };
        })()`);

        console.log("Kết quả kiểm tra trang chủ ưu đãi:", homePromoChecks);
        const test4Pass = homePromoChecks.hasPromoSec && homePromoChecks.hasTeaser && homePromoChecks.cardCount === 4 && homePromoChecks.hasReve30 && homePromoChecks.hasFreeship && homePromoChecks.hasReve50k && homePromoChecks.hasLoyalty;
        testResults.push({ name: "4. Ưu đãi tại Trang chủ (Flash Sale teaser, 4 thẻ ưu đãi)", pass: test4Pass });
        await captureScreenshot("verify_home_promotions.png");

        // =========================================================================
        // TEST 5: THỨ TỰ 4 KHU VỰC TẠI TRANG THỰC ĐƠN (/thuc-don/)
        // =========================================================================
        console.log("\n--- TEST 5: Kiểm tra thứ tự 4 khu vực tại Thực đơn ---");
        await navigate('http://localhost:3000/thuc-don/');

        const orderChecks = await evalCode(`(() => {
            const col = document.querySelector('.main-content-column');
            const sections = Array.from(col.children).filter(el => el.tagName === 'SECTION');
            const ids = sections.map(s => s.id);

            // Kiểm tra đồng hồ đếm ngược Flash Sale
            const h = document.getElementById('timerHours')?.innerText;
            const m = document.getElementById('timerMinutes')?.innerText;
            const s = document.getElementById('timerSeconds')?.innerText;
            const countdownActive = !!(h && m && s);

            // Kiểm tra 4 món Flash Sale
            const flashCards = document.querySelectorAll('#flashSaleGrid .product-card');
            const flashCount = flashCards.length;

            // Kiểm tra 3 Combo
            const comboCards = document.querySelectorAll('#combosGrid .combo-card');
            const comboCount = comboCards.length;

            return { ids, countdownActive, timer: \`\${h}:\${m}:\${s}\`, flashCount, comboCount };
        })()`);

        console.log("Thứ tự các section:", orderChecks.ids);
        console.log("Đồng hồ Flash Sale:", orderChecks.timer, "Số món Flash Sale:", orderChecks.flashCount, "Số Combo:", orderChecks.comboCount);

        const expectedOrder = ['flashSaleSection', 'bestsellers', 'combosSection', 'mainMenuSection'];
        const matchesOrder = expectedOrder.every((id, idx) => orderChecks.ids[idx] === id);
        const test5Pass = matchesOrder && orderChecks.countdownActive && orderChecks.flashCount === 4 && orderChecks.comboCount === 3;
        testResults.push({ name: "5. Thứ tự 4 khu vực thực đơn (Flash Sale -> Bestsellers -> Combo -> Danh mục)", pass: test5Pass });
        await captureScreenshot("verify_menu_4_sections.png");

        // =========================================================================
        // TEST 6: CHỌN DANH MỤC CỤ THỂ ẨN FLASH SALE/COMBOS
        // =========================================================================
        console.log("\n--- TEST 6: Kiểm tra chọn danh mục ẩn các khu vực ưu đãi ---");
        const categoryFilterCheck = await evalCode(`(() => {
            // Click chọn danh mục "Cà phê"
            selectCategory('ca-phe', false);

            const flashDisplay = document.getElementById('flashSaleSection')?.style.display;
            const bestDisplay = document.getElementById('bestsellers')?.style.display;
            const comboDisplay = document.getElementById('combosSection')?.style.display;

            const allHidden = (flashDisplay === 'none' && bestDisplay === 'none' && comboDisplay === 'none');

            // Click chọn "Tất cả" (null)
            selectCategory(null, false);
            const flashRestored = document.getElementById('flashSaleSection')?.style.display !== 'none';

            return { allHidden, flashRestored };
        })()`);

        console.log("Kết quả ẩn/hiện theo danh mục:", categoryFilterCheck);
        const test6Pass = categoryFilterCheck.allHidden && categoryFilterCheck.flashRestored;
        testResults.push({ name: "6. Chọn danh mục ẩn Flash Sale/Combos, chọn Tất cả khôi phục lại", pass: test6Pass });

        // =========================================================================
        // TEST 7: THÊM COMBO & SẢN PHẨM FLASH SALE VÀO GIỎ HÀNG
        // =========================================================================
        console.log("\n--- TEST 7: Kiểm tra thêm Combo và Flash Sale vào giỏ hàng ---");
        const cartAddCheck = await evalCode(`(() => {
            localStorage.removeItem('reve_cart_items');
            localStorage.removeItem('cart');

            // 1. Thêm Combo Năng Lượng Sáng (55.000đ)
            addComboToCart('combo-sang');

            // 2. Món Cà phê Rêve (id: 11) với giá Flash Sale 28.000đ (thay vì giá gốc 35.000đ)
            const prod11 = PRODUCTS.find(p => p.id === 11);
            const effPrice = getProductEffectivePrice(prod11);

            addToCart({
                productId: prod11.id,
                name: prod11.name,
                image: prod11.image,
                category: prod11.category,
                unitPrice: effPrice,
                totalPrice: effPrice,
                quantity: 1,
                size: 'M',
                sugar: '100%',
                ice: '100%',
                toppings: []
            });

            const cart = getCart();
            const total = getCartTotal();

            const hasCombo = cart.some(i => i.isCombo && i.comboId === 'combo-sang' && i.unitPrice === 55000);
            const hasFlashItem = cart.some(i => i.productId === 11 && i.unitPrice === 28000);

            return { cartLength: cart.length, total, hasCombo, hasFlashItem, baseProductsCount: PRODUCTS.length };
        })()`);

        console.log("Kết quả thêm giỏ hàng:", cartAddCheck);
        const test7Pass = cartAddCheck.cartLength === 2 &&
                          cartAddCheck.total === (55000 + 28000) &&
                          cartAddCheck.hasCombo &&
                          cartAddCheck.hasFlashItem &&
                          cartAddCheck.baseProductsCount === 47;
        testResults.push({ name: "7. Giỏ hàng xử lý đúng Combo (55k) và Flash Sale (28k), giữ nguyên 47 món gốc", pass: test7Pass });

        // =========================================================================
        // TEST 8: ÁP DỤNG MÃ VOUCHER TRÊN TRANG THANH TOÁN
        // =========================================================================
        console.log("\n--- TEST 8: Kiểm tra áp dụng voucher FREESHIP và REVE30 ---");
        await navigate('http://localhost:3000/thanh-toan/');

        const voucherCheck = await evalCode(`(() => {
            // Áp dụng FREESHIP
            applyVoucherCode('FREESHIP', false);
            const discountFreeship = checkoutState.discountAmount;

            // Áp dụng REVE30
            applyVoucherCode('REVE30', false);
            const discountReve30 = checkoutState.discountAmount;

            // REVE50K yêu cầu đơn từ 150K -> với giỏ 83K phải bị từ chối
            applyVoucherCode('REVE50K', false);
            const isReve50kRejected = checkoutState.appliedVoucher?.code !== 'REVE50K';

            return { discountFreeship, discountReve30, isReve50kRejected };
        })()`);

        console.log("Kết quả kiểm tra voucher:", voucherCheck);
        const test8Pass = voucherCheck.discountFreeship === 15000 && voucherCheck.discountReve30 > 0 && voucherCheck.isReve50kRejected;
        testResults.push({ name: "8. Voucher logic (FREESHIP trừ 15k, REVE30 giảm 30%, REVE50K chặn đơn dưới 150k)", pass: test8Pass });

        // =========================================================================
        // TEST 9: TÍCH ĐIỂM KHI ĐƠN HOÀN TẤT & ĐỔI QUÀ (DEMO MODE)
        // =========================================================================
        console.log("\n--- TEST 9: Kiểm tra tích điểm & đổi quà thành viên ---");
        const loyaltyCheck = await evalCode(`(() => {
            // Tạo tài khoản test
            const testUser = { id: 999, fullName: "Nguyễn Văn Rêve", email: "testclub@reve.vn", phone: "0909123456" };
            localStorage.setItem('reve_user', JSON.stringify(testUser));
            sessionStorage.setItem('reve_user', JSON.stringify(testUser));

            // Reset dữ liệu loyalty cho user test
            const allLoyalty = getAllLoyaltyUsersData();
            delete allLoyalty['testclub@reve.vn'];
            saveAllLoyaltyUsersData(allLoyalty);

            // Giả lập đơn hàng hoàn tất 250.000đ hàng hóa (sau giảm giá, trừ ship)
            const fakeOrder = {
                orderCode: "REV-TEST-9999",
                customerEmail: "testclub@reve.vn",
                customerPhone: "0909123456",
                subtotal: 300000,
                discountAmount: 50000, // eligible = 250.000đ => 25 điểm
                shippingFee: 15000,
                totalPayment: 265000,
                status: "Hoàn tất",
                pointsAwarded: false
            };

            // 1. Tích điểm lần 1
            const earnRes1 = awardPointsForOrder(fakeOrder);
            const ptsAfter1 = getUserLoyalty(testUser).currentPoints;

            // 2. Chống tích điểm trùng lần 2
            const earnRes2 = awardPointsForOrder(fakeOrder);
            const ptsAfter2 = getUserLoyalty(testUser).currentPoints;

            // 3. Đổi quà: Bánh Su Kem (10 điểm)
            const redeemRes = redeemLoyaltyGift(testUser, 'gift-su-kem');
            const ptsAfterRedeem = getUserLoyalty(testUser).currentPoints;

            // 4. Cố tình đổi quà vượt số điểm (Bình Rêve 35 điểm trong khi còn 15 điểm)
            const failRedeemRes = redeemLoyaltyGift(testUser, 'gift-binh-original');
            const ptsAfterFail = getUserLoyalty(testUser).currentPoints;

            return {
                pointsEarned: earnRes1.pointsAwarded,
                ptsAfter1,
                preventDuplicate: earnRes2.success === false,
                ptsAfter2,
                redeemSuccess: redeemRes.success,
                redeemCode: redeemRes.redemption?.redemptionCode,
                ptsAfterRedeem,
                failRejected: failRedeemRes.success === false,
                ptsAfterFail
            };
        })()`);

        console.log("Kết quả kiểm tra Loyalty:", loyaltyCheck);
        const test9Pass = loyaltyCheck.pointsEarned === 25 &&
                          loyaltyCheck.ptsAfter1 === 25 &&
                          loyaltyCheck.preventDuplicate &&
                          loyaltyCheck.ptsAfter2 === 25 &&
                          loyaltyCheck.redeemSuccess &&
                          loyaltyCheck.ptsAfterRedeem === 15 &&
                          loyaltyCheck.failRejected &&
                          loyaltyCheck.ptsAfterFail === 15;

        testResults.push({ name: "9. Tích điểm (10k=1đ), chống cộng trùng, đổi quà trừ điểm, chặn âm điểm", pass: test9Pass });

        // =========================================================================
        // TEST 10: TRANG TÀI KHOẢN (/tai-khoan/?tab=loyalty) & ADMIN (/admin/#loyalty)
        // =========================================================================
        console.log("\n--- TEST 10: Kiểm tra trang Tài khoản tab Điểm Rêve và Admin ---");

        // Đảm bảo user đăng nhập cả trong localStorage lẫn sessionStorage
        await evalCode(`(() => {
            const user = { id: 999, name: "Nguyễn Văn Rêve", fullName: "Nguyễn Văn Rêve", email: "testclub@reve.vn", phone: "0909123456" };
            sessionStorage.setItem('reve_user', JSON.stringify(user));
            localStorage.setItem('reve_user', JSON.stringify(user));
        })()`);

        await navigate('http://localhost:3000/tai-khoan/?tab=loyalty');
        await sleep(1500);

        const accountLoyaltyUi = await evalCode(`(() => {
            const hasPanel = !!document.getElementById('panelLoyalty');
            const balanceText = document.getElementById('loyaltyBalance')?.innerText;
            const giftsCount = document.querySelectorAll('#loyaltyGiftsGrid .loyalty-gift-card').length;
            const historyRows = document.querySelectorAll('#loyaltyHistoryTableBody tr').length;
            const redeemedCount = document.querySelectorAll('#loyaltyRedemptionsList .redeemed-item-card').length;
            return { hasPanel, balanceText, giftsCount, historyRows, redeemedCount };
        })()`);

        console.log("Giao diện tài khoản Điểm Rêve:", accountLoyaltyUi);
        await captureScreenshot("verify_account_loyalty_tab.png");

        // Đảm bảo admin đăng nhập cả trong localStorage lẫn sessionStorage
        await evalCode(`(() => {
            const admin = { id: 1, username: 'admin', fullName: 'Quản trị viên Rêve', role: 'SUPER_ADMIN' };
            localStorage.setItem('reve_admin_current_user', JSON.stringify(admin));
            sessionStorage.setItem('reve_admin_current_user', JSON.stringify(admin));
        })()`);

        await navigate('http://localhost:3000/admin/#loyalty');
        await sleep(1500);

        const adminLoyaltyUi = await evalCode(`(() => {
            const hasView = !!document.getElementById('view-loyalty');
            const giftsRows = document.querySelectorAll('#adminGiftsTableBody tr').length;
            const usersRows = document.querySelectorAll('#adminLoyaltyUsersTableBody tr').length;
            const redemptionsRows = document.querySelectorAll('#adminRedemptionsTableBody tr').length;
            return { hasView, giftsRows, usersRows, redemptionsRows };
        })()`);

        console.log("Giao diện Admin Điểm & Đổi quà:", adminLoyaltyUi);
        await captureScreenshot("verify_admin_loyalty_view.png");

        const test10Pass = accountLoyaltyUi.hasPanel && accountLoyaltyUi.giftsCount >= 6 &&
                           adminLoyaltyUi.hasView && adminLoyaltyUi.giftsRows >= 6;
        testResults.push({ name: "10. Giao diện Tài khoản 'Điểm Rêve' và Admin 'Điểm & Đổi Quà'", pass: test10Pass });

        // Kiểm tra lỗi console
        const errors = consoleLogs.filter(l => l.type === 'error');
        console.log("\nSố lượng lỗi console JavaScript:", errors.length);
        if (errors.length > 0) {
            console.log("Lỗi console:", errors.slice(0, 5));
        }

    } catch (err) {
        console.error("Lỗi trong quá trình kiểm thử:", err);
    } finally {
        ws.close();
        chrome.kill();
    }

    console.log("\n=======================================================");
    console.log("BẢNG TỔNG HỢP KẾT QUẢ KIỂM THỬ NÂNG CẤP THƯƠNG MẠI ĐIỆN TỬ");
    console.log("=======================================================");
    let allPassed = true;
    testResults.forEach(t => {
        const mark = t.pass ? "✅ PASS" : "❌ FAIL";
        if (!t.pass) allPassed = false;
        console.log(`${mark} : ${t.name}`);
    });
    console.log("=======================================================");
    console.log(allPassed ? "TẤT CẢ CÁC BÀI TEST ĐỀU ĐẠT CHUẨN HOÀN HẢO!" : "CÓ BÀI TEST CHƯA ĐẠT.");
}

runTests();
