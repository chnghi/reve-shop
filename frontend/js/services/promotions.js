/**
 * Service quản lý chương trình ưu đãi, mã giảm giá, Flash Sale và Combo Rêve
 * Đồng bộ logic giữa Trang chủ, Thực đơn, Quick View, Giỏ hàng và Thanh toán
 */

// 1. Danh sách Voucher khuyến mãi chính thức
var PROMO_VOUCHERS = [
    {
        code: "REVE30",
        name: "Giảm 30% Đơn Hàng Đầu Tiên",
        type: "percent",
        discountPercent: 30,
        maxDiscount: 50000,
        minOrder: 0,
        desc: "Giảm 30% tối đa 50.000đ cho khách hàng mới",
        conditions: "Áp dụng cho mọi đơn hàng (giảm tối đa 50K)",
        validUntil: "31/12/2026",
        badge: "Khách mới",
        icon: "badge-percent"
    },
    {
        code: "FREESHIP",
        name: "Miễn Phí Giao Hàng",
        type: "shipping",
        discountAmount: 15000,
        minOrder: 0,
        desc: "Miễn phí 100% phí giao hàng 15.000đ tận nơi",
        conditions: "Áp dụng cho mọi đơn hàng giao trong nội thành",
        validUntil: "31/12/2026",
        badge: "Freeship",
        icon: "truck"
    },
    {
        code: "REVE50K",
        name: "Giảm Ngay 50.000đ",
        type: "fixed",
        discountAmount: 50000,
        minOrder: 150000,
        desc: "Giảm 50.000đ tiền mặt khi thanh toán từ 150.000đ",
        conditions: "Áp dụng cho đơn hàng từ 150.000đ trở lên",
        validUntil: "31/12/2026",
        badge: "Ưu đãi lớn",
        icon: "tag"
    }
];

// 2. Cấu hình chương trình Flash Sale thực tế trong ngày
var nowTime = new Date();
var startOfToday = new Date(nowTime.getFullYear(), nowTime.getMonth(), nowTime.getDate(), 0, 0, 0).getTime();
var endOfToday = new Date(nowTime.getFullYear(), nowTime.getMonth(), nowTime.getDate(), 23, 59, 59, 999).getTime();

var FLASH_SALE_CONFIG = {
    enabled: true,
    title: "Flash Sale Giờ Vàng",
    startTime: startOfToday,
    endTime: endOfToday,
    items: [
        {
            productId: 11, // Cà phê Rêve
            salePrice: 28000, // Giá gốc 35000đ (-20%)
            discountPercent: 20
        },
        {
            productId: 20, // Matcha Dâu
            salePrice: 44000, // Giá gốc 55000đ (-20%)
            discountPercent: 20
        },
        {
            productId: 26, // Croissant Bơ
            salePrice: 22000, // Giá gốc 29000đ (-24%)
            discountPercent: 24
        },
        {
            productId: 34, // Bình Rêve Original
            salePrice: 159000, // Giá gốc 189000đ (-16%)
            discountPercent: 16
        }
    ]
};


// ============================================================================
// 3. HỆ THỐNG NHÓM & GÓI COMBO RÊVE MỞ RỘNG (DB & LocalStorage Ready)
// Phân loại theo nhu cầu và đối tượng khách hàng (Spring Boot 3 + MySQL 8 Ready)
// ============================================================================

const COMBO_GROUPS = [
    { id: "all", code: "all", name: "Tất cả", nameEn: "All", icon: "th-large" },
    { id: "featured", code: "featured", name: "Nổi bật", nameEn: "Featured", icon: "star" },
    { id: "khong-them-duong", code: "khong-them-duong", name: "Không thêm đường", nameEn: "No Added Sugar", icon: "heart" },
    { id: "nang-dong", code: "nang-dong", name: "Năng động / Tập luyện", nameEn: "Active & Workout", icon: "bolt" },
    { id: "eat-clean", code: "eat-clean", name: "Eat Clean", nameEn: "Eat Clean", icon: "leaf" },
    { id: "tiet-kiem", code: "tiet-kiem", name: "Tiết kiệm", nameEn: "Value Deals", icon: "tag" },
    { id: "bua-sang", code: "bua-sang", name: "Bữa sáng", nameEn: "Breakfast", icon: "sun" },
    { id: "tra-chieu", code: "tra-chieu", name: "Trà chiều", nameEn: "Afternoon Tea", icon: "coffee" },
    { id: "matcha-lovers", code: "matcha-lovers", name: "Matcha Lovers", nameEn: "Matcha Lovers", icon: "sparkles" },
    { id: "doi-ban", code: "doi-ban", name: "Đôi bạn", nameEn: "Duo Combos", icon: "users" },
    { id: "gia-dinh", code: "gia-dinh", name: "Gia đình / Nhóm", nameEn: "Family & Friends", icon: "user-group" }
];

const DEFAULT_COMBOS = [
    {
        id: "combo-nguyen-vi",
        code: "combo-nguyen-vi",
        name: "Cà Phê Nguyên Vị",
        nameEn: "Pure Origin Coffee Combo",
        desc: "Sự kết hợp giữa Phin Đen Đá đậm vị Cầu Đất và Americano Đá thanh khiết, 100% cà phê mộc không thêm đường.",
        descEn: "Vietnamese Phin Black and crisp Iced Americano, 100% pure coffee beans with zero added sugar.",
        badge: "Không thêm đường",
        badgeEn: "No Added Sugar",
        image: "/assets/images/products/ca-phe/phin-den-da.png",
        subImage: "/assets/images/products/ca-phe/americano-da.png",
        groups: ["khong-them-duong", "tiet-kiem", "bua-sang", "featured"],
        isFeatured: true,
        isActive: true,
        displayOrder: 1,
        items: [
            {
                productId: 3,
                name: "Phin Đen Đá",
                nameEn: "Phin Black Iced Coffee",
                size: "M",
                quantity: 1,
                regularPrice: 29000,
                defaultSugar: "0%",
                defaultIce: "100%",
                image: "/assets/images/products/ca-phe/phin-den-da.png"
            },
            {
                productId: 7,
                name: "Americano Đá",
                nameEn: "Iced Americano",
                size: "S",
                quantity: 1,
                regularPrice: 37000,
                defaultSugar: "0%",
                defaultIce: "100%",
                image: "/assets/images/products/ca-phe/americano-da.png"
            }
        ],
        regularTotal: 66000,
        comboPrice: 59000,
        savedAmount: 7000
    },
    {
        id: "combo-nang-dong",
        code: "combo-nang-dong",
        name: "Combo Năng Động",
        nameEn: "Active Fuel Combo",
        desc: "Americano Đá nguyên chất tiếp thêm tỉnh táo, song hành cùng Bánh Chuối Nướng mềm thơm cung cấp năng lượng ngày bận rộn.",
        descEn: "Pure Iced Americano paired with moist baked banana cake for an active on-the-go lifestyle.",
        badge: "Năng Động",
        badgeEn: "Active / Workout",
        image: "/assets/images/products/ca-phe/americano-da.png",
        subImage: "/assets/images/products/banh-ngot/banh-chuoi.png",
        groups: ["nang-dong", "eat-clean", "bua-sang", "tiet-kiem", "featured"],
        isFeatured: true,
        isActive: true,
        displayOrder: 2,
        items: [
            {
                productId: 7,
                name: "Americano Đá",
                nameEn: "Iced Americano",
                size: "S",
                quantity: 1,
                regularPrice: 37000,
                defaultSugar: "0%",
                defaultIce: "100%",
                image: "/assets/images/products/ca-phe/americano-da.png"
            },
            {
                productId: 33,
                name: "Bánh Chuối",
                nameEn: "Baked Banana Cake",
                size: "standard",
                quantity: 1,
                regularPrice: 29000,
                image: "/assets/images/products/banh-ngot/banh-chuoi.png"
            }
        ],
        regularTotal: 66000,
        comboPrice: 59000,
        savedAmount: 7000
    },
    {
        id: "combo-matcha-nang-luong",
        code: "combo-matcha-nang-luong",
        name: "Combo Matcha Năng Lượng",
        nameEn: "Matcha Energy Combo",
        desc: "Matcha Nishio Nhật Bản thanh tao giàu chất chống oxy hóa kết hợp cùng Bánh Chuối ngọt bùi tự nhiên.",
        descEn: "Authentic Nishio matcha latte alongside fresh baked banana cake.",
        badge: "Matcha Lovers",
        badgeEn: "Matcha Lovers",
        image: "/assets/images/products/tra/nishio-matcha-latte.png",
        subImage: "/assets/images/products/banh-ngot/banh-chuoi.png",
        groups: ["matcha-lovers", "nang-dong", "tiet-kiem", "featured"],
        isFeatured: true,
        isActive: true,
        displayOrder: 3,
        items: [
            {
                productId: 23,
                name: "Nishio Matcha Latte",
                nameEn: "Nishio Matcha Latte",
                size: "M",
                quantity: 1,
                regularPrice: 59000,
                defaultSugar: "50%",
                defaultIce: "100%",
                image: "/assets/images/products/tra/nishio-matcha-latte.png"
            },
            {
                productId: 33,
                name: "Bánh Chuối",
                nameEn: "Baked Banana Cake",
                size: "standard",
                quantity: 1,
                regularPrice: 29000,
                image: "/assets/images/products/banh-ngot/banh-chuoi.png"
            }
        ],
        regularTotal: 88000,
        comboPrice: 79000,
        savedAmount: 9000
    },
    {
        id: "combo-sang-nhe",
        code: "combo-sang-nhe",
        name: "Combo Sáng Nhẹ",
        nameEn: "Light Morning Combo",
        desc: "Khởi đầu thanh thoát với Phin Đen Đá chuẩn gu cùng bánh Croissant bơ Pháp ngàn lớp thơm lừng giòn rụm.",
        descEn: "Traditional Vietnamese Phin Black paired with a warm, flaky French butter croissant.",
        badge: "Bữa Sáng",
        badgeEn: "Breakfast",
        image: "/assets/images/products/ca-phe/phin-den-da.png",
        subImage: "/assets/images/products/banh-ngot/croissant-bo.png",
        groups: ["bua-sang", "tiet-kiem", "featured"],
        isFeatured: true,
        isActive: true,
        displayOrder: 4,
        items: [
            {
                productId: 3,
                name: "Phin Đen Đá",
                nameEn: "Phin Black Iced Coffee",
                size: "M",
                quantity: 1,
                regularPrice: 29000,
                defaultSugar: "0%",
                defaultIce: "100%",
                image: "/assets/images/products/ca-phe/phin-den-da.png"
            },
            {
                productId: 26,
                name: "Croissant Bơ",
                nameEn: "French Butter Croissant",
                size: "standard",
                quantity: 1,
                regularPrice: 29000,
                image: "/assets/images/products/banh-ngot/croissant-bo.png"
            }
        ],
        regularTotal: 58000,
        comboPrice: 52000,
        savedAmount: 6000
    },
    {
        id: "combo-sang",
        code: "combo-sang",
        name: "Combo Sáng Năng Lượng",
        nameEn: "Energizing Morning Combo",
        desc: "Cà phê Rêve béo bùi kem muối sánh đôi cùng bánh Croissant bơ Pháp ngàn lớp giòn tan.",
        descEn: "Signature Rêve salted cream coffee alongside crispy multi-layered French butter croissant.",
        badge: "Bữa Sáng Nhanh",
        badgeEn: "Breakfast",
        image: "/assets/images/products/ca-phe/caphe-reve.png",
        subImage: "/assets/images/products/banh-ngot/croissant-bo.png",
        groups: ["bua-sang", "tiet-kiem"],
        isFeatured: false,
        isActive: true,
        displayOrder: 5,
        items: [
            {
                productId: 11,
                name: "Cà phê Rêve",
                nameEn: "Rêve Signature Coffee",
                size: "M",
                quantity: 1,
                regularPrice: 35000,
                image: "/assets/images/products/ca-phe/caphe-reve.png"
            },
            {
                productId: 26,
                name: "Croissant Bơ",
                nameEn: "French Butter Croissant",
                size: "standard",
                quantity: 1,
                regularPrice: 29000,
                image: "/assets/images/products/banh-ngot/croissant-bo.png"
            }
        ],
        regularTotal: 64000,
        comboPrice: 55000,
        savedAmount: 9000
    },
    {
        id: "combo-tra-chieu",
        code: "combo-tra-chieu",
        name: "Combo Trà Chiều Thư Thái",
        nameEn: "Relaxing Afternoon Tea Combo",
        desc: "Trà Sen Vàng thơm dịu hạt sen bùi ngậy kết hợp hoàn hảo cùng Bánh Tiramisu Ý mềm mượt.",
        descEn: "Golden Lotus Seed Tea paired with Italian coffee tiramisu for a peaceful afternoon.",
        badge: "Trà Chiều",
        badgeEn: "Afternoon Tea",
        image: "/assets/images/products/tra/tra-sen-vang.png",
        subImage: "/assets/images/products/banh-ngot/tiramisu.png",
        groups: ["tra-chieu", "tiet-kiem"],
        isFeatured: false,
        isActive: true,
        displayOrder: 6,
        items: [
            {
                productId: 12,
                name: "Trà Sen Vàng",
                nameEn: "Golden Lotus Seed Tea",
                size: "M",
                quantity: 1,
                regularPrice: 43000,
                image: "/assets/images/products/tra/tra-sen-vang.png"
            },
            {
                productId: 28,
                name: "Bánh Tiramisu",
                nameEn: "Classic Tiramisu",
                size: "standard",
                quantity: 1,
                regularPrice: 39000,
                image: "/assets/images/products/banh-ngot/tiramisu.png"
            }
        ],
        regularTotal: 82000,
        comboPrice: 72000,
        savedAmount: 10000
    },
    {
        id: "combo-doi-ban",
        code: "combo-doi-ban",
        name: "Combo Đôi Bạn Rêve",
        nameEn: "Rêve Duo Sweet Combo",
        desc: "Matcha Dâu Uji thanh tao kết hợp cùng Bánh Rêve Dâu Kem Sữa ngọt lành sảng khoái.",
        descEn: "Fresh strawberry matcha paired with signature Rêve strawberry cream milk cake.",
        badge: "Đôi Bạn",
        badgeEn: "Duo Combos",
        image: "/assets/images/products/tra/matcha-dau.png",
        subImage: "/assets/images/products/banh-ngot/reve-dau-kem-sua.png",
        groups: ["doi-ban", "gia-dinh", "tiet-kiem"],
        isFeatured: false,
        isActive: true,
        displayOrder: 7,
        items: [
            {
                productId: 20,
                name: "Matcha Dâu",
                nameEn: "Strawberry Matcha",
                size: "M",
                quantity: 1,
                regularPrice: 55000,
                image: "/assets/images/products/tra/matcha-dau.png"
            },
            {
                productId: 32,
                name: "Bánh Rêve Dâu Kem Sữa",
                nameEn: "Rêve Strawberry Milk Cake",
                size: "standard",
                quantity: 1,
                regularPrice: 39000,
                image: "/assets/images/products/banh-ngot/reve-dau-kem-sua.png"
            }
        ],
        regularTotal: 94000,
        comboPrice: 80000,
        savedAmount: 14000
    }
];

// Quản lý lưu trữ localStorage đồng bộ giữa Storefront và Admin
const COMBO_STORAGE_KEY = 'reve_combos';

function getStoredCombos() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(COMBO_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            }
        }
    } catch (e) {
        console.warn('Lỗi đọc localStorage reve_combos:', e);
    }
    return DEFAULT_COMBOS;
}

function saveStoredCombos(combosList) {
    if (!Array.isArray(combosList)) return false;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(COMBO_STORAGE_KEY, JSON.stringify(combosList));
        }
        COMBOS_CONFIG = combosList;
        return true;
    } catch (e) {
        console.error('Lỗi lưu localStorage reve_combos:', e);
        return false;
    }
}

function getComboGroups() {
    return COMBO_GROUPS;
}

function getCombosByGroup(groupCode = 'featured', onlyActive = true) {
    const list = getStoredCombos();
    return list.filter(combo => {
        if (onlyActive && combo.isActive === false) return false;
        if (!groupCode || groupCode === 'all') return true;
        if (groupCode === 'featured') {
            return combo.isFeatured || (Array.isArray(combo.groups) && combo.groups.includes('featured'));
        }
        return Array.isArray(combo.groups) && combo.groups.includes(groupCode);
    });
}

var COMBOS_CONFIG = getStoredCombos();

// 4. Các tiện ích kiểm tra & truy xuất ưu đãi

function isFlashSaleActive() {
    const now = Date.now();
    return Boolean(
        FLASH_SALE_CONFIG.enabled &&
        now >= FLASH_SALE_CONFIG.startTime &&
        now <= FLASH_SALE_CONFIG.endTime
    );
}

function getFlashSaleRemainingSeconds() {
    if (!isFlashSaleActive()) return 0;
    return Math.max(0, Math.floor((FLASH_SALE_CONFIG.endTime - Date.now()) / 1000));
}

function getFlashSaleItem(productId) {
    if (!isFlashSaleActive()) return null;
    return FLASH_SALE_CONFIG.items.find(item => item.productId === productId || String(item.productId) === String(productId)) || null;
}

function getProductEffectivePrice(product) {
    if (!product) return 0;
    const fsItem = getFlashSaleItem(product.id);
    if (fsItem) {
        return fsItem.salePrice;
    }
    return product.price || 0;
}

function getVoucherByCode(code) {
    if (!code) return null;
    const clean = code.trim().toUpperCase();
    return PROMO_VOUCHERS.find(v => v.code === clean) || null;
}

function calculateVoucherDiscount(voucher, cartTotal, shippingFee = 15000) {
    if (!voucher) return 0;
    if (voucher.minOrder && cartTotal < voucher.minOrder) return 0;

    let discount = 0;
    if (voucher.type === 'percent' || voucher.type === 'percentage') {
        const percent = voucher.discountPercent || voucher.value || 0;
        discount = Math.round(cartTotal * (percent / 100));
        if (voucher.maxDiscount && discount > voucher.maxDiscount) {
            discount = voucher.maxDiscount;
        }
    } else if (voucher.type === 'shipping') {
        discount = Math.min(shippingFee, voucher.discountAmount || 15000);
    } else if (voucher.type === 'fixed') {
        discount = voucher.discountAmount || voucher.value || 0;
    }

    return Math.min(discount, cartTotal + shippingFee);
}

// Kiểm tra một món trong combo có phải đồ uống không (để áp dụng đường/đá)
function isComboItemDrink(item) {
    if (!item) return false;
    if (typeof item.isDrink === 'boolean') return item.isDrink;
    if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
        const prod = PRODUCTS.find(p => p.id === item.productId || String(p.id) === String(item.productId));
        if (prod) {
            if (prod.category === 'banh-ngot' || prod.category === 'phu-kien-reve' || prod.category === 'ca-phe-dong-goi' || prod.category === 'bot-matcha') {
                return false;
            }
            return prod.isDrink !== false;
        }
    }
    const nameLower = (item.name || '').toLowerCase();
    if (nameLower.includes('bánh') || nameLower.includes('cake') || nameLower.includes('croissant') || nameLower.includes('tiramisu')) {
        return false;
    }
    return true;
}

/**
 * Thêm combo vào giỏ hàng
 */
function addComboToCart(comboId, customOptions = null) {
    const list = typeof getStoredCombos === 'function' ? getStoredCombos() : (typeof COMBOS_CONFIG !== 'undefined' ? COMBOS_CONFIG : []);
    const combo = list.find(c => c.id === comboId || c.code === comboId);
    if (!combo) {
        if (typeof showToast === 'function') showToast("Không tìm thấy combo đã chọn.", "error");
        return;
    }

    // Kiểm tra trạng thái kinh doanh của combo (FE-05C)
    if (combo.isActive === false) {
        if (typeof showToast === 'function') {
            showToast(`Combo "${combo.name}" hiện đang tạm ngừng kinh doanh.`, "error");
        }
        return;
    }

    // Kiểm tra tồn kho của tất cả thành phần trong combo
    if (typeof getProductStockInfo === 'function') {
        for (const it of combo.items) {
            const stockInfo = getProductStockInfo(it.productId);
            if (!stockInfo.isAvailable || stockInfo.stock <= 0) {
                if (typeof showToast === 'function') {
                    showToast(`Không thể chọn combo vì món "${it.name}" tạm hết hàng.`, "error");
                }
                return;
            }
        }
    }

    const sugarVal = customOptions?.sugar ?? "100%";
    const iceVal = customOptions?.ice ?? "100%";
    const noteVal = (customOptions?.note ?? customOptions?.customerNote ?? "").trim().slice(0, 200);

    // Xây dựng mô tả các món và mức đường/đá (chỉ áp dụng đường/đá cho đồ uống)
    const itemsDesc = combo.items.map(i => {
        let optStr = [];
        if (i.size && i.size !== 'standard') optStr.push(`Size ${i.size}`);
        if (isComboItemDrink(i)) {
            if (sugarVal) optStr.push(`${sugarVal} đường`);
            if (iceVal) optStr.push(`${iceVal} đá`);
        }
        return optStr.length ? `${i.name} (${optStr.join(', ')})` : i.name;
    }).join(" + ");

    const cart = typeof getCart === 'function' ? getCart() : [];
    const maxQty = 10;

    // So khớp combo cùng loại VÀ cùng tùy chọn đường/đá VÀ cùng ghi chú
    const existingIndex = cart.findIndex(i => {
        if (!i.isCombo || (i.comboId !== combo.id && i.productId !== combo.id)) return false;
        const iSugar = i.customOptions?.sugar ?? "100%";
        const iIce = i.customOptions?.ice ?? "100%";
        const iNote = (i.customerNote !== undefined ? i.customerNote : (i.note && !i.note.startsWith("Gồm:") ? i.note : (i.customOptions?.note || ""))).trim();
        return iSugar === sugarVal && iIce === iceVal && iNote === noteVal;
    });

    if (existingIndex > -1) {
        const currentQty = cart[existingIndex].quantity || 1;
        if (currentQty >= maxQty) {
            if (typeof showToast === 'function') showToast(`Mỗi combo được chọn tối đa ${maxQty} phần.`, "info");
            if (typeof openMiniCart === 'function') openMiniCart();
            return;
        }
        cart[existingIndex].quantity = currentQty + 1;
        cart[existingIndex].totalPrice = cart[existingIndex].unitPrice * cart[existingIndex].quantity;
        if (typeof saveCart === 'function') saveCart(cart);
        if (typeof showToast === 'function') showToast(`Đã thêm ${combo.name} vào giỏ hàng.`, "success");
        if (typeof openMiniCart === 'function') openMiniCart();
        return;
    }

    const comboCartItem = {
        id: "combo_" + combo.id + "_" + Date.now(),
        isCombo: true,
        comboId: combo.id,
        productId: combo.items[0]?.productId || 999, // fallback
        name: combo.name,
        image: combo.image,
        comboDesc: `Gồm: ${itemsDesc}`,
        note: noteVal,
        customerNote: noteVal,
        unitPrice: combo.comboPrice,
        regularPrice: combo.regularTotal,
        quantity: 1,
        totalPrice: combo.comboPrice,
        comboItems: combo.items,
        customOptions: {
            sugar: sugarVal,
            ice: iceVal,
            note: noteVal
        }
    };

    cart.push(comboCartItem);
    if (typeof saveCart === 'function') saveCart(cart);
    if (typeof showToast === 'function') showToast(`Đã thêm ${combo.name} vào giỏ hàng!`, "success");
    if (typeof openMiniCart === 'function') openMiniCart();
}

// Export cho môi trường Browser và Node.js
if (typeof window !== 'undefined') {
    window.PROMO_VOUCHERS = PROMO_VOUCHERS;
    window.FLASH_SALE_CONFIG = FLASH_SALE_CONFIG;
    window.COMBO_GROUPS = COMBO_GROUPS;
    window.DEFAULT_COMBOS = DEFAULT_COMBOS;
    window.COMBOS_CONFIG = COMBOS_CONFIG;
    window.getComboGroups = getComboGroups;
    window.getCombosByGroup = getCombosByGroup;
    window.getStoredCombos = getStoredCombos;
    window.saveStoredCombos = saveStoredCombos;
    window.isFlashSaleActive = isFlashSaleActive;
    window.getFlashSaleRemainingSeconds = getFlashSaleRemainingSeconds;
    window.getFlashSaleItem = getFlashSaleItem;
    window.getProductEffectivePrice = getProductEffectivePrice;
    window.getVoucherByCode = getVoucherByCode;
    window.calculateVoucherDiscount = calculateVoucherDiscount;
    window.isComboItemDrink = isComboItemDrink;
    window.addComboToCart = addComboToCart;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PROMO_VOUCHERS,
        FLASH_SALE_CONFIG,
        COMBO_GROUPS,
        DEFAULT_COMBOS,
        COMBOS_CONFIG,
        getComboGroups,
        getCombosByGroup,
        getStoredCombos,
        saveStoredCombos,
        isFlashSaleActive,
        getFlashSaleRemainingSeconds,
        getFlashSaleItem,
        getProductEffectivePrice,
        getVoucherByCode,
        calculateVoucherDiscount,
        isComboItemDrink,
        addComboToCart
    };
}
