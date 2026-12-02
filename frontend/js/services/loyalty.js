/**
 * Service Quản Lý Tích Điểm & Đổi Quà Thành Viên (Rêve Loyalty Program)
 * Kiến trúc độc lập - Sẵn sàng chuyển giao REST API với Spring Boot + MySQL sau này
 */

var DEFAULT_LOYALTY_CONFIG = {
    vndPerPoint: 10000, // 10.000đ giá trị thanh toán = 1 điểm (làm tròn xuống, trừ ship)
    enabled: true,
    programName: "Rêve Rewards - Điểm Giấc Mơ"
};

var DEFAULT_REDEEM_GIFTS = [
    {
        id: "gift-su-kem",
        productId: 27,
        name: "Bánh Su Kem Vani",
        category: "banh-ngot",
        pointsRequired: 60, // 29.000đ -> 60 điểm (theo yêu cầu)
        image: "/assets/images/products/banh-ngot/su-kem-vani.png",
        originalPrice: 29000,
        available: true,
        desc: "Bánh su kem thơm lừng béo ngậy vị vani tự nhiên."
    },
    {
        id: "gift-voucher-30k",
        productId: null,
        name: "Voucher Giảm 30.000đ",
        category: "voucher",
        pointsRequired: 60, // 30.000đ -> 60 điểm (theo yêu cầu)
        image: "/assets/Reve_logo.png",
        originalPrice: 30000,
        available: true,
        desc: "Mã giảm giá trực tiếp 30.000đ cho đơn hàng tiếp theo."
    },
    {
        id: "gift-culi",
        productId: 42,
        name: "Cà Phê Rang Xay Rêve Culi (250g)",
        category: "ca-phe-dong-goi",
        pointsRequired: 230, // 115.000đ -> 230 điểm (theo yêu cầu)
        image: "/assets/images/products/ca-phe-dong-goi/ca-phe-rang-xay-reve-culi.png",
        originalPrice: 115000,
        available: true,
        desc: "Hạt cà phê Culi Cầu Đất tròn đậm, thơm nồng chuẩn gu mộc."
    },
    {
        id: "gift-tote",
        productId: 40,
        name: "Túi Tote Rêve Winter 2026",
        category: "phu-kien-reve",
        pointsRequired: 278, // 139.000đ / 500 = 278 điểm (làm tròn lên không vượt 5%)
        image: "/assets/images/products/phu-kien-reve/tui-tote-reve-winter-2026.png",
        originalPrice: 139000,
        available: true,
        desc: "Túi vải Canvas cao cấp thiết kế phiên bản mùa đông Parisian."
    },
    {
        id: "gift-ly-cafe",
        productId: 38,
        name: "Ly Sứ Rêve Café Cao Cấp",
        category: "phu-kien-reve",
        pointsRequired: 338, // 169.000đ / 500 = 338 điểm (làm tròn lên không vượt 5%)
        image: "/assets/images/products/phu-kien-reve/ly-reve-cafe.png",
        originalPrice: 169000,
        available: true,
        desc: "Ly gốm sứ tráng men phong cách Pháp, giữ nhiệt đồ uống lâu hơn."
    },
    {
        id: "gift-binh-original",
        productId: 34,
        name: "Bình Giữ Nhiệt Rêve Original (500ml)",
        category: "phu-kien-reve",
        pointsRequired: 378, // 189.000đ / 500 = 378 điểm (làm tròn lên không vượt 5%)
        image: "/assets/images/products/phu-kien-reve/binh-reve-original.png",
        originalPrice: 189000,
        available: true,
        desc: "Bình inox 304 hai lớp giữ nóng 8h và giữ lạnh đến 12h."
    }
];

var LOYALTY_STORAGE_KEYS = {
    CONFIG: "reve_loyalty_config",
    USERS_DATA: "reve_loyalty_users",
    GIFTS: "reve_loyalty_gifts",
    REDEMPTIONS: "reve_loyalty_redemptions"
};

// 1. Khởi tạo cấu hình và danh mục quà tặng
function getLoyaltyConfig() {
    try {
        const stored = localStorage.getItem(LOYALTY_STORAGE_KEYS.CONFIG);
        if (stored) return JSON.parse(stored);
    } catch(e) {}
    return { ...DEFAULT_LOYALTY_CONFIG };
}

function saveLoyaltyConfig(newConfig) {
    localStorage.setItem(LOYALTY_STORAGE_KEYS.CONFIG, JSON.stringify(newConfig));
}

function getRedeemGifts() {
    try {
        const stored = localStorage.getItem(LOYALTY_STORAGE_KEYS.GIFTS);
        if (stored) {
            const parsed = JSON.parse(stored);
            let updated = false;
            parsed.forEach(g => {
                const def = DEFAULT_REDEEM_GIFTS.find(d => d.id === g.id);
                if (def && g.pointsRequired !== def.pointsRequired) {
                    g.pointsRequired = def.pointsRequired;
                    g.originalPrice = def.originalPrice;
                    updated = true;
                }
            });
            if (updated) {
                localStorage.setItem(LOYALTY_STORAGE_KEYS.GIFTS, JSON.stringify(parsed));
            }
            return parsed;
        }
    } catch(e) {}
    localStorage.setItem(LOYALTY_STORAGE_KEYS.GIFTS, JSON.stringify(DEFAULT_REDEEM_GIFTS));
    return [...DEFAULT_REDEEM_GIFTS];
}

function saveRedeemGifts(gifts) {
    localStorage.setItem(LOYALTY_STORAGE_KEYS.GIFTS, JSON.stringify(gifts));
}

// 2. Quản lý dữ liệu tích điểm của khách hàng
function getAllLoyaltyUsersData() {
    try {
        return JSON.parse(localStorage.getItem(LOYALTY_STORAGE_KEYS.USERS_DATA) || "{}");
    } catch(e) {
        return {};
    }
}

function saveAllLoyaltyUsersData(data) {
    localStorage.setItem(LOYALTY_STORAGE_KEYS.USERS_DATA, JSON.stringify(data));
}

function getUserLoyaltyKey(userOrIdentifier) {
    if (!userOrIdentifier) return null;
    if (typeof userOrIdentifier === "object") {
        return (userOrIdentifier.email || userOrIdentifier.phone || userOrIdentifier.id || "").toLowerCase().trim();
    }
    return String(userOrIdentifier).toLowerCase().trim();
}

function getUserLoyalty(userOrIdentifier) {
    const key = getUserLoyaltyKey(userOrIdentifier);
    if (!key) {
        return { currentPoints: 0, lifetimePoints: 0, history: [] };
    }
    const allData = getAllLoyaltyUsersData();
    if (!allData[key]) {
        // Khởi tạo tài khoản điểm mới với lịch sử rỗng
        allData[key] = {
            currentPoints: 0,
            lifetimePoints: 0,
            history: []
        };
        saveAllLoyaltyUsersData(allData);
    }
    return allData[key];
}

function saveUserLoyalty(userOrIdentifier, loyaltyRecord) {
    const key = getUserLoyaltyKey(userOrIdentifier);
    if (!key) return;
    const allData = getAllLoyaltyUsersData();
    allData[key] = loyaltyRecord;
    saveAllLoyaltyUsersData(allData);
}

// 3. Tích điểm tự động khi đơn hàng HOÀN TẤT
function awardPointsForOrder(order) {
    if (!order) return { success: false, reason: "Đơn hàng không tồn tại" };

    const config = getLoyaltyConfig();
    if (!config.enabled) return { success: false, reason: "Hệ thống tích điểm đang tạm dừng" };

    // Chống cộng điểm trùng: nếu đơn hàng đã được cộng điểm thì bỏ qua
    if (order.pointsAwarded) {
        return { success: false, reason: "Đơn hàng này đã được tích điểm trước đó" };
    }

    // Đơn hàng hủy không được cộng điểm
    if (order.status === "Đã hủy" || order.status === "Hủy" || order.status === "cancelled") {
        return { success: false, reason: "Đơn hàng đã bị hủy, không đủ điều kiện tích điểm" };
    }

    // Đơn phải ở trạng thái "Hoàn tất" / "Hoàn thành" hoặc "Đã giao" và đã thanh toán
    const validStatuses = ["Hoàn tất", "Đã hoàn thành", "Đã giao", "Đã giao hàng", "Hoàn thành"];
    if (!validStatuses.includes(order.status)) {
        return { success: false, reason: "Đơn hàng chưa hoàn tất nên chưa đủ điều kiện tích điểm" };
    }

    // Xác định khách hàng: qua email, phone hoặc tên người dùng
    const customerKey = getUserLoyaltyKey(order.customerEmail || order.customerPhone || order.customerName);
    if (!customerKey) {
        return { success: false, reason: "Không xác định được tài khoản khách hàng để tích điểm" };
    }

    // Tính điểm: Tiền hàng thực trả sau giảm giá, không bao gồm phí vận chuyển và phần thanh toán bằng điểm/quà tặng
    const subtotal = Number(order.subtotal) || 0;
    const discount = Number(order.discountAmount) || 0;
    const pointsPaidAmount = Number(order.pointsPaidAmount || order.loyaltyDiscountAmount || 0);
    const eligibleAmount = Math.max(0, subtotal - discount - pointsPaidAmount);

    const pointsEarned = Math.floor(eligibleAmount / (config.vndPerPoint || 10000));
    if (pointsEarned <= 0) {
        order.pointsAwarded = true;
        order.pointsCount = 0;
        updateOrderInStorage(order);
        return { success: true, pointsAwarded: 0, reason: "Giá trị hàng chưa đạt ngưỡng tích điểm (dưới 10.000đ)" };
    }

    // Cộng điểm vào tài khoản
    const userLoyalty = getUserLoyalty(customerKey);
    userLoyalty.currentPoints = (userLoyalty.currentPoints || 0) + pointsEarned;
    userLoyalty.lifetimePoints = (userLoyalty.lifetimePoints || 0) + pointsEarned;

    const historyItem = {
        id: "pts_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
        type: "EARN",
        points: pointsEarned,
        orderCode: order.orderCode,
        amount: eligibleAmount,
        description: `Tích điểm từ đơn hàng ${order.orderCode}`,
        createdAt: new Date().toISOString()
    };

    userLoyalty.history.unshift(historyItem);
    saveUserLoyalty(customerKey, userLoyalty);

    // Đánh dấu đơn hàng đã được tích điểm
    order.pointsAwarded = true;
    order.pointsCount = pointsEarned;
    updateOrderInStorage(order);

    return {
        success: true,
        pointsAwarded: pointsEarned,
        newBalance: userLoyalty.currentPoints
    };
}

/**
 * Thu hồi điểm đã tích của đơn hàng (dùng khi đơn hàng hoàn tiền hoặc bị hủy sau khi đã hoàn tất)
 */
function revokePointsForOrder(order, reason = "Đơn hàng hoàn tiền / hủy") {
    if (!order || !order.pointsAwarded || !order.pointsCount || order.pointsCount <= 0) {
        return { success: false, reason: "Đơn hàng chưa được tích điểm hoặc không có điểm để thu hồi" };
    }
    const customerKey = getUserLoyaltyKey(order.customerEmail || order.customerPhone || order.customerName);
    if (!customerKey) return { success: false, reason: "Không tìm thấy thông tin khách hàng" };

    const userLoyalty = getUserLoyalty(customerKey);
    const pointsToRevoke = order.pointsCount;
    userLoyalty.currentPoints = Math.max(0, (userLoyalty.currentPoints || 0) - pointsToRevoke);
    userLoyalty.lifetimePoints = Math.max(0, (userLoyalty.lifetimePoints || 0) - pointsToRevoke);

    const historyItem = {
        id: "pts_revoke_" + Date.now(),
        type: "REVOKE",
        points: -pointsToRevoke,
        orderCode: order.orderCode,
        description: `Thu hồi điểm do hoàn tiền / hủy đơn ${order.orderCode} (${reason})`,
        createdAt: new Date().toISOString()
    };
    userLoyalty.history.unshift(historyItem);
    saveUserLoyalty(customerKey, userLoyalty);

    order.pointsAwarded = false;
    order.pointsRevoked = true;
    order.pointsCount = 0;
    updateOrderInStorage(order);

    return {
        success: true,
        pointsRevoked: pointsToRevoke,
        newBalance: userLoyalty.currentPoints
    };
}

function updateOrderInStorage(updatedOrder) {
    try {
        const orders = JSON.parse(localStorage.getItem("reve_orders") || "[]");
        const idx = orders.findIndex(o => o.orderCode === updatedOrder.orderCode);
        if (idx > -1) {
            orders[idx] = { ...orders[idx], ...updatedOrder };
            localStorage.setItem("reve_orders", JSON.stringify(orders));
        }
    } catch(e) {
        console.error("Lỗi cập nhật order trong storage:", e);
    }
}

// 4. Đổi quà bằng điểm tích lũy
let isRedeemingLock = false; // Chống click đúp

function redeemLoyaltyGift(userOrIdentifier, giftId) {
    if (isRedeemingLock) {
        return { success: false, reason: "Yêu cầu đổi quà đang được xử lý, vui lòng chờ trong giây lát." };
    }

    isRedeemingLock = true;
    try {
        const customerKey = getUserLoyaltyKey(userOrIdentifier);
        if (!customerKey) {
            return { success: false, reason: "Vui lòng đăng nhập để thực hiện đổi quà bằng điểm Rêve." };
        }

        const gifts = getRedeemGifts();
        const gift = gifts.find(g => g.id === giftId);
        if (!gift) {
            return { success: false, reason: "Không tìm thấy quà tặng đã chọn trong danh mục." };
        }

        if (!gift.available) {
            return { success: false, reason: "Quà tặng này tạm thời hết hàng, vui lòng chọn quà khác." };
        }

        const userLoyalty = getUserLoyalty(customerKey);
        const currentPoints = userLoyalty.currentPoints || 0;

        if (currentPoints < gift.pointsRequired) {
            return {
                success: false,
                reason: `Bạn đang có ${currentPoints} điểm, còn thiếu ${gift.pointsRequired - currentPoints} điểm để đổi quà này.`
            };
        }

        // Thực hiện giao dịch đổi quà an toàn
        userLoyalty.currentPoints = Math.max(0, currentPoints - gift.pointsRequired);

        const redeemCode = "REV-REDEEM-" + new Date().toISOString().slice(0, 10).replace(/-/g, '') + "-" + Math.floor(1000 + Math.random() * 9000);

        const historyItem = {
            id: "pts_redeem_" + Date.now(),
            type: "REDEEM",
            points: -gift.pointsRequired,
            redeemCode: redeemCode,
            giftId: gift.id,
            giftName: gift.name,
            description: `Đổi quà: ${gift.name}`,
            createdAt: new Date().toISOString()
        };

        userLoyalty.history.unshift(historyItem);
        saveUserLoyalty(customerKey, userLoyalty);

        // Lưu vào sổ nhật ký đổi quà toàn hệ thống
        const allRedemptions = JSON.parse(localStorage.getItem(LOYALTY_STORAGE_KEYS.REDEMPTIONS) || "[]");
        const redemptionRecord = {
            redeemCode: redeemCode,
            customerIdentifier: customerKey,
            giftId: gift.id,
            giftName: gift.name,
            giftCategory: gift.category,
            pointsSpent: gift.pointsRequired,
            status: "Hoàn tất",
            createdAt: new Date().toISOString()
        };
        allRedemptions.unshift(redemptionRecord);
        localStorage.setItem(LOYALTY_STORAGE_KEYS.REDEMPTIONS, JSON.stringify(allRedemptions));

        return {
            success: true,
            redeemCode: redeemCode,
            giftName: gift.name,
            pointsSpent: gift.pointsRequired,
            newBalance: userLoyalty.currentPoints
        };
    } finally {
        isRedeemingLock = false;
    }
}

// 5. Quản lý danh mục quà tặng (dành cho Admin)
function updateGiftSetting(giftId, newPoints, isAvailable) {
    const gifts = getRedeemGifts();
    const gift = gifts.find(g => g.id === giftId);
    if (!gift) return false;

    if (typeof newPoints === "number" && newPoints > 0) {
        gift.pointsRequired = newPoints;
    }
    if (typeof isAvailable === "boolean") {
        gift.available = isAvailable;
    }

    saveRedeemGifts(gifts);
    return true;
}

function getAllRedemptions() {
    try {
        return JSON.parse(localStorage.getItem(LOYALTY_STORAGE_KEYS.REDEMPTIONS) || "[]");
    } catch(e) {
        return [];
    }
}

function getUserRedemptions(userOrIdentifier) {
    const key = getUserLoyaltyKey(userOrIdentifier);
    if (!key) return [];
    const all = getAllRedemptions();
    return all.filter(r => r.customerIdentifier === key).map(r => ({
        ...r,
        redemptionCode: r.redeemCode || r.redemptionCode,
        pointsUsed: r.pointsSpent || r.pointsUsed,
        redeemedAt: r.createdAt || r.redeemedAt
    }));
}

// Export cho môi trường Browser và Node.js
if (typeof window !== 'undefined') {
    window.DEFAULT_LOYALTY_CONFIG = DEFAULT_LOYALTY_CONFIG;
    window.getLoyaltyConfig = getLoyaltyConfig;
    window.saveLoyaltyConfig = saveLoyaltyConfig;
    window.getRedeemGifts = getRedeemGifts;
    window.saveRedeemGifts = saveRedeemGifts;
    window.getUserLoyalty = getUserLoyalty;
    window.getUserLoyaltyKey = getUserLoyaltyKey;
    window.awardPointsForOrder = awardPointsForOrder;
    window.revokePointsForOrder = revokePointsForOrder;
    window.redeemLoyaltyGift = redeemLoyaltyGift;
    window.updateGiftSetting = updateGiftSetting;
    window.getAllLoyaltyUsersData = getAllLoyaltyUsersData;
    window.getAllRedemptions = getAllRedemptions;
    window.getUserRedemptions = getUserRedemptions;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        DEFAULT_LOYALTY_CONFIG,
        getLoyaltyConfig,
        saveLoyaltyConfig,
        getRedeemGifts,
        saveRedeemGifts,
        getUserLoyalty,
        getUserLoyaltyKey,
        awardPointsForOrder,
        revokePointsForOrder,
        redeemLoyaltyGift,
        updateGiftSetting,
        getAllLoyaltyUsersData,
        getAllRedemptions,
        getUserRedemptions
    };
}
