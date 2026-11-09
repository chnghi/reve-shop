/**
 * Lớp API & dịch vụ dữ liệu cho trang Admin Rêve Café & Tea
 * Cấu trúc tương thích REST API Spring Boot 3 & MySQL
 */

(function () {
    'use strict';

    // Khóa lưu trữ trong localStorage
    const STORAGE_KEYS = {
        ORDERS: 'reve_orders',
        PRODUCTS: 'reve_admin_products',
        CUSTOMERS: 'reve_customers',
        VOUCHERS: 'reve_vouchers',
        INVENTORY: 'reve_inventory',
        MOVEMENTS: 'reve_stock_movements',
        SETTINGS: 'reve_settings',
        ADMIN_USERS: 'reve_admin_users',
        CURRENT_ADMIN: 'reve_admin_current_user'
    };

    // Quy trình trạng thái đơn hàng chuẩn
    const ORDER_STATUSES = [
        'Chờ xác nhận',
        'Đã xác nhận',
        'Đang chuẩn bị',
        'Đang giao',
        'Hoàn tất',
        'Đã hủy'
    ];

    // Định dạng màu sắc và nhãn theo trạng thái
    const STATUS_MAP = {
        'Chờ xác nhận': { label: 'Chờ xác nhận', badgeClass: 'badge-pending', color: '#B26A00', bg: '#FFF8E1' },
        'Đang xử lý': { label: 'Đang xử lý', badgeClass: 'badge-pending', color: '#B26A00', bg: '#FFF8E1' },
        'Đã xác nhận': { label: 'Đã xác nhận', badgeClass: 'badge-confirmed', color: '#0277BD', bg: '#E1F5FE' },
        'Đang chuẩn bị': { label: 'Đang chuẩn bị', badgeClass: 'badge-preparing', color: '#7B1FA2', bg: '#F3E5F5' },
        'Đang giao': { label: 'Đang giao', badgeClass: 'badge-shipping', color: '#E65100', bg: '#FFE0B2' },
        'Hoàn tất': { label: 'Hoàn tất', badgeClass: 'badge-completed', color: '#2E7D32', bg: '#E8F5E9' },
        'Đã hủy': { label: 'Đã hủy', badgeClass: 'badge-cancelled', color: '#C62828', bg: '#FFEBEE' }
    };

    // Tạo dữ liệu mẫu ban đầu
    function seedInitialData() {
        // 1. Tài khoản nhân viên / quản trị viên
        if (!localStorage.getItem(STORAGE_KEYS.ADMIN_USERS)) {
            const adminUsers = [
                {
                    id: 1,
                    username: 'admin',
                    password: 'reve123456', // Mock plain auth for demo (will be hashed in Spring Boot)
                    fullName: 'Quản Trị Viên (Super Admin)',
                    email: 'admin@reve.vn',
                    role: 'SUPER_ADMIN',
                    roleName: 'Quản trị viên cấp cao',
                    status: 'ACTIVE',
                    createdAt: '2026-01-01T08:00:00Z'
                },
                {
                    id: 2,
                    username: 'donhang',
                    password: 'reve123456',
                    fullName: 'Lê Thu Hà (Order Staff)',
                    email: 'ha.le@reve.vn',
                    role: 'ORDER_MANAGER',
                    roleName: 'Quản lý đơn hàng',
                    status: 'ACTIVE',
                    createdAt: '2026-02-15T09:30:00Z'
                },
                {
                    id: 3,
                    username: 'kho',
                    password: 'reve123456',
                    fullName: 'Trần Minh Quân (Warehouse Staff)',
                    email: 'quan.tran@reve.vn',
                    role: 'WAREHOUSE_MANAGER',
                    roleName: 'Quản lý kho hàng',
                    status: 'ACTIVE',
                    createdAt: '2026-03-01T10:00:00Z'
                }
            ];
            localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(adminUsers));
        }

        // 2. Cấu hình cửa hàng
        if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
            const defaultSettings = {
                storeName: 'Rêve Café & Tea',
                brandSlogan: 'Hương vị trà và cà phê phong cách Pháp thanh lịch',
                hotline: '1900 8866',
                contactEmail: 'contact@reve.vn',
                address: '128 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh',
                openingHours: '07:00 - 22:30',
                shippingFee: 15000,
                freeShippingMinOrder: 200000,
                currency: 'VND',
                lowStockThreshold: 15,
                taxRate: 8 // VAT 8%
            };
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(defaultSettings));
        }

        // 3. Dữ liệu sản phẩm mẫu (đồng bộ từ PRODUCTS)
        const ADMIN_CATALOG_VERSION_KEY = 'reve_admin_catalog_v2';
        const storedAdminProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
        if (!storedAdminProducts || localStorage.getItem(ADMIN_CATALOG_VERSION_KEY) !== 'v2_47_products') {
            localStorage.setItem(ADMIN_CATALOG_VERSION_KEY, 'v2_47_products');
            const rawProducts = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length > 0) ? PRODUCTS : [
                { id: 1, slug: 'ca-phe-reve-chu-ky', name: 'Cà Phê Rêve Chữ Ký', category: 'ca-phe', categoryName: 'Cà phê', price: 39000, isDrink: true, image: 'assets/images/products/ca-phe/caphe-reve.png' },
                { id: 2, slug: 'bac-xiu-sua-dua-reve', name: 'Bạc Xỉu Sữa Dừa Rêve', category: 'ca-phe', categoryName: 'Cà phê', price: 42000, isDrink: true, image: 'assets/images/products/ca-phe/bacxiu-da.png' },
                { id: 3, slug: 'ca-phe-muoi-bien-caramel', name: 'Cà Phê Muối Biển Caramel', category: 'ca-phe', categoryName: 'Cà phê', price: 45000, isDrink: true, image: 'assets/images/products/ca-phe/phin-sua-da.png' },
                { id: 4, slug: 'americano-cam-vang-reve', name: 'Americano Cam Vàng Rêve', category: 'ca-phe', categoryName: 'Cà phê', price: 42000, isDrink: true, image: 'assets/images/products/ca-phe/americano-da.png' },
                { id: 5, slug: 'latte-hanh-nhan-phap', name: 'Latte Hạnh Nhân Pháp', category: 'ca-phe', categoryName: 'Cà phê', price: 48000, isDrink: true, image: 'assets/images/products/ca-phe/cappuccino-da.png' },
                { id: 6, slug: 'tra-sua-reve-truyen-thong', name: 'Trà Sữa Rêve Truyền Thống', category: 'tra', categoryName: 'Trà', price: 38000, isDrink: true, image: 'assets/images/products/tra/trasua-reve.png' },
                { id: 7, slug: 'tra-dao-cam-sa-hoang-gia', name: 'Trà Đào Cam Sả Hoàng Gia', category: 'tra', categoryName: 'Trà', price: 45000, isDrink: true, image: 'assets/images/products/tra/tra-thach-dao.png' },
                { id: 8, slug: 'tra-o-long-sen-vang', name: 'Trà Ô Long Sen Vàng', category: 'tra', categoryName: 'Trà', price: 49000, isDrink: true, image: 'assets/images/products/tra/tra-sen-vang.png' },
                { id: 9, slug: 'matcha-latte-nhat-ban', name: 'Matcha Latte Nhật Bản', category: 'tra', categoryName: 'Trà', price: 49000, isDrink: true, image: 'assets/images/products/tra/matcha-reve.png' },
                { id: 10, slug: 'croissant-bo-phap', name: 'Bánh Croissant Bơ Pháp', category: 'banh-ngot', categoryName: 'Bánh ngọt', price: 32000, isDrink: false, image: 'assets/images/products/banh-ngot/croissant-bo.png' },
                { id: 11, slug: 'tiramisu-ca-phe-reve', name: 'Bánh Tiramisu Cà Phê Rêve', category: 'banh-ngot', categoryName: 'Bánh ngọt', price: 45000, isDrink: false, image: 'assets/images/products/banh-ngot/tiramisu.png' },
                { id: 12, slug: 'binh-reve-original', name: 'Bình Rêve Original', category: 'phu-kien-reve', categoryName: 'Phụ kiện Rêve', price: 189000, isDrink: false, image: 'assets/images/products/phu-kien-reve/binh-reve-original.png' },
                { id: 13, slug: 'ca-phe-rang-xay-reve-original', name: 'Cà phê Rang Xay Rêve Original', category: 'ca-phe-dong-goi', categoryName: 'Cà phê đóng gói', price: 89000, isDrink: false, image: 'assets/images/products/ca-phe-dong-goi/ca-phe-rang-xay-reve-original.png' },
                { id: 14, slug: 'bot-matcha-uji-kyoto-reve-100g', name: 'Bột Matcha Uji Kyoto Rêve 100g', category: 'bot-matcha', categoryName: 'Bột Matcha', price: 215000, isDrink: false, image: 'assets/images/products/bot-matcha/bot-matcha-reve-uji.png' }
            ];

            const adminProducts = rawProducts.map((p, idx) => {
                const sku = `REV-PRD-${String(p.id || (idx + 1)).padStart(3, '0')}`;
                const isDrink = p.isDrink !== false && p.category !== 'phu-kien-reve' && p.category !== 'binh-giu-nhiet' && p.category !== 'ca-phe-dong-goi' && p.category !== 'bot-matcha' && p.category !== 'banh-ngot';
                return {
                    id: p.id || (idx + 1),
                    sku: sku,
                    name: p.name,
                    slug: p.slug || p.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                    category: p.category || 'ca-phe',
                    categoryName: p.categoryName || 'Cà phê',
                    description: p.description || `${p.name} chuẩn vị thơm ngon thượng hạng mang phong cách Rêve.`,
                    basePrice: p.price || 40000,
                    costPrice: Math.round((p.price || 40000) * 0.42), // Estimated 42% COGS
                    isDrink: isDrink,
                    sizes: (p.sizes && p.sizes.length > 0) ? p.sizes.map(s => ({
                        id: s.id,
                        name: `Size ${s.name || s.id}`,
                        price: s.price,
                        priceAdj: s.price - (p.price || 0)
                    })) : (isDrink ? [
                        { id: 'M', name: 'Size Vừa (M - Chuẩn)', priceAdj: 0, price: (p.price || 40000) },
                        { id: 'L', name: 'Size Lớn (L)', priceAdj: 10000, price: (p.price || 40000) + 10000 }
                    ] : []),
                    allowedToppings: p.allowedToppings || [],
                    images: [p.image || 'assets/images/product_milk_tea.jpg'],
                    status: (idx % 11 === 0) ? 'OUT_OF_STOCK' : 'ACTIVE', // ACTIVE, OUT_OF_STOCK, INACTIVE
                    statusName: (idx % 11 === 0) ? 'Tạm hết' : 'Đang bán',
                    stockQuantity: (idx % 11 === 0) ? 0 : (20 + (idx * 7) % 60),
                    soldCount: 45 + (idx * 23) % 180,
                    createdAt: p.createdAt || '2026-01-10T08:00:00Z',
                    updatedAt: '2026-11-08T10:00:00Z'
                };
            });
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(adminProducts));
        }

        // 4. Danh sách mã giảm giá mẫu
        if (!localStorage.getItem(STORAGE_KEYS.VOUCHERS)) {
            const initialVouchers = [
                {
                    id: 1,
                    code: 'REVE30',
                    name: 'Giảm 30% cho đơn hàng đầu tiên',
                    description: 'Giảm 30% tối đa 30.000đ cho đơn hàng từ 80.000đ dành cho khách hàng mới',
                    discountType: 'PERCENT', // PERCENT | FIXED
                    discountValue: 30,
                    maxDiscount: 30000,
                    minOrderValue: 80000,
                    usageLimit: 500,
                    usedCount: 142,
                    perCustomerLimit: 1,
                    isNewCustomerOnly: true,
                    applicableCategories: ['all'],
                    startDate: '2026-01-01',
                    endDate: '2026-12-31',
                    status: 'ACTIVE'
                },
                {
                    id: 2,
                    code: 'FREESHIP',
                    name: 'Miễn phí giao hàng toàn quốc',
                    description: 'Miễn phí 100% phí giao hàng 15.000đ cho đơn hàng Rêve',
                    discountType: 'FIXED',
                    discountValue: 15000,
                    maxDiscount: 15000,
                    minOrderValue: 0,
                    usageLimit: 1000,
                    usedCount: 386,
                    perCustomerLimit: 5,
                    isNewCustomerOnly: false,
                    applicableCategories: ['all'],
                    startDate: '2026-01-01',
                    endDate: '2026-12-31',
                    status: 'ACTIVE'
                },
                {
                    id: 3,
                    code: 'REVE50K',
                    name: 'Giảm 50.000đ cho đơn từ 150.000đ',
                    description: 'Giảm ngay 50.000đ tiền mặt khi thanh toán đơn từ 150.000đ trở lên',
                    discountType: 'FIXED',
                    discountValue: 50000,
                    maxDiscount: 50000,
                    minOrderValue: 150000,
                    usageLimit: 300,
                    usedCount: 89,
                    perCustomerLimit: 2,
                    isNewCustomerOnly: false,
                    applicableCategories: ['all'],
                    startDate: '2026-02-01',
                    endDate: '2026-12-31',
                    status: 'ACTIVE'
                },
                {
                    id: 4,
                    code: 'MATCHA15',
                    name: 'Ưu đãi Lễ hội Matcha 15%',
                    description: 'Giảm 15% tối đa 25.000đ cho tất cả món trà và matcha',
                    discountType: 'PERCENT',
                    discountValue: 15,
                    maxDiscount: 25000,
                    minOrderValue: 90000,
                    usageLimit: 200,
                    usedCount: 74,
                    perCustomerLimit: 2,
                    isNewCustomerOnly: false,
                    applicableCategories: ['tra', 'bot-matcha'],
                    startDate: '2026-10-01',
                    endDate: '2026-11-30',
                    status: 'ACTIVE'
                },
                {
                    id: 5,
                    code: 'VIPREVE',
                    name: 'Đặc quyền Khách hàng VIP',
                    description: 'Giảm 20% cho thành viên kim cương của Rêve Café',
                    discountType: 'PERCENT',
                    discountValue: 20,
                    maxDiscount: 60000,
                    minOrderValue: 120000,
                    usageLimit: 100,
                    usedCount: 22,
                    perCustomerLimit: 4,
                    isNewCustomerOnly: false,
                    applicableCategories: ['all'],
                    startDate: '2026-01-01',
                    endDate: '2026-12-31',
                    status: 'ACTIVE'
                }
            ];
            localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(initialVouchers));
        }

        // 5. Quản lý kho & nguyên vật liệu
        if (!localStorage.getItem(STORAGE_KEYS.INVENTORY)) {
            const initialInventory = [
                {
                    sku: 'MAT-CF-01',
                    name: 'Hạt Cà Phê Robusta Buôn Ma Thuột (Hạng 1)',
                    type: 'MATERIAL', // MATERIAL | RETAIL_PRODUCT | PACKAGING
                    typeName: 'Nguyên vật liệu',
                    unit: 'kg',
                    stockQuantity: 48.5,
                    minThreshold: 20.0,
                    costPrice: 145000,
                    supplier: 'Nông Trường Cà Phê Đắk Lắk',
                    expiryDate: '2027-04-15',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'MAT-CF-02',
                    name: 'Hạt Cà Phê Arabica Cầu Đất (Specialty)',
                    type: 'MATERIAL',
                    typeName: 'Nguyên vật liệu',
                    unit: 'kg',
                    stockQuantity: 28.0,
                    minThreshold: 15.0,
                    costPrice: 280000,
                    supplier: 'Hợp Tác Xã Cà Phê Cầu Đất Đà Lạt',
                    expiryDate: '2027-05-20',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'MAT-TEA-01',
                    name: 'Trà Ô Long Thuần Hương Cao Sơn',
                    type: 'MATERIAL',
                    typeName: 'Nguyên vật liệu',
                    unit: 'kg',
                    stockQuantity: 12.0, // Low stock alert!
                    minThreshold: 15.0,
                    costPrice: 320000,
                    supplier: 'Trà Việt Thiên Long Lâm Đồng',
                    expiryDate: '2027-08-10',
                    status: 'LOW_STOCK'
                },
                {
                    sku: 'MAT-MAT-01',
                    name: 'Bột Matcha Uji Ceremonial Grade',
                    type: 'MATERIAL',
                    typeName: 'Nguyên vật liệu',
                    unit: 'kg',
                    stockQuantity: 8.5, // Low stock alert!
                    minThreshold: 10.0,
                    costPrice: 850000,
                    supplier: 'Kyoto Tea Export Inc.',
                    expiryDate: '2027-02-28',
                    status: 'LOW_STOCK'
                },
                {
                    sku: 'MAT-MILK-01',
                    name: 'Sữa Tươi Thanh Trùng Dalat Milk Không Đường',
                    type: 'MATERIAL',
                    typeName: 'Nguyên vật liệu',
                    unit: 'lít',
                    stockQuantity: 85.0,
                    minThreshold: 30.0,
                    costPrice: 38000,
                    supplier: 'Dalatmilk CN TP.HCM',
                    expiryDate: '2026-11-20',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'MAT-TOP-01',
                    name: 'Trân Châu Đen Hoàng Gia Cao Cấp',
                    type: 'MATERIAL',
                    typeName: 'Topping',
                    unit: 'kg',
                    stockQuantity: 34.0,
                    minThreshold: 15.0,
                    costPrice: 42000,
                    supplier: 'Công ty Thực phẩm Gia Thịnh Phát',
                    expiryDate: '2027-03-15',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'MAT-TOP-02',
                    name: 'Bột Kem Cheese Phô Mai Anchor New Zealand',
                    type: 'MATERIAL',
                    typeName: 'Topping',
                    unit: 'kg',
                    stockQuantity: 19.0,
                    minThreshold: 10.0,
                    costPrice: 195000,
                    supplier: 'Fonterra Brands Vietnam',
                    expiryDate: '2027-06-30',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'PKG-CUP-500',
                    name: 'Ly Giấy Rêve Biodegradable 500ml (Size M)',
                    type: 'PACKAGING',
                    typeName: 'Bao bì & Ly nắp',
                    unit: 'cái',
                    stockQuantity: 1850,
                    minThreshold: 500,
                    costPrice: 1200,
                    supplier: 'Công ty Bao Bì Xanh Việt Nam',
                    expiryDate: '2028-12-31',
                    status: 'IN_STOCK'
                },
                {
                    sku: 'PKG-CUP-700',
                    name: 'Ly Giấy Rêve Biodegradable 700ml (Size L)',
                    type: 'PACKAGING',
                    typeName: 'Bao bì & Ly nắp',
                    unit: 'cái',
                    stockQuantity: 320, // Low stock alert!
                    minThreshold: 500,
                    costPrice: 1450,
                    supplier: 'Công ty Bao Bì Xanh Việt Nam',
                    expiryDate: '2028-12-31',
                    status: 'LOW_STOCK'
                },
                {
                    sku: 'REV-PRD-012',
                    name: 'Bình Giữ Nhiệt Rêve Signature 500ml',
                    type: 'RETAIL_PRODUCT',
                    typeName: 'Sản phẩm bán lẻ',
                    unit: 'cái',
                    stockQuantity: 14, // Low stock alert!
                    minThreshold: 15,
                    costPrice: 135000,
                    supplier: 'Nhà Máy Inox Tân Á Hưng Yên',
                    expiryDate: '2030-12-31',
                    status: 'LOW_STOCK'
                },
                {
                    sku: 'REV-PRD-013',
                    name: 'Hộp Cà Phê Phin Giấy Rêve Blend (10 gói)',
                    type: 'RETAIL_PRODUCT',
                    typeName: 'Sản phẩm bán lẻ',
                    unit: 'hộp',
                    stockQuantity: 62,
                    minThreshold: 20,
                    costPrice: 58000,
                    supplier: 'Xưởng Rang Xay Rêve Roastery',
                    expiryDate: '2027-10-15',
                    status: 'IN_STOCK'
                }
            ];
            localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(initialInventory));
        }

        // 6. Lịch sử nhập / xuất kho
        if (!localStorage.getItem(STORAGE_KEYS.MOVEMENTS)) {
            const initialMovements = [
                {
                    id: 'MOV-1001',
                    sku: 'MAT-CF-01',
                    name: 'Hạt Cà Phê Robusta Buôn Ma Thuột',
                    type: 'STOCK_IN',
                    typeName: 'Nhập kho',
                    delta: 50.0,
                    unit: 'kg',
                    balanceAfter: 68.5,
                    costPrice: 145000,
                    reason: 'Nhập lô hàng định kỳ từ Nông Trường Đắk Lắk',
                    performedBy: 'Trần Minh Quân (kho)',
                    createdAt: '2026-11-01T09:15:00Z'
                },
                {
                    id: 'MOV-1002',
                    sku: 'MAT-TEA-01',
                    name: 'Trà Ô Long Thuần Hương Cao Sơn',
                    type: 'STOCK_OUT',
                    typeName: 'Xuất kho pha chế',
                    delta: -15.0,
                    unit: 'kg',
                    balanceAfter: 12.0,
                    costPrice: 320000,
                    reason: 'Xuất cho quầy bar pha chế tuần 1 tháng 11',
                    performedBy: 'Trần Minh Quân (kho)',
                    createdAt: '2026-11-04T14:20:00Z'
                },
                {
                    id: 'MOV-1003',
                    sku: 'PKG-CUP-700',
                    name: 'Ly Giấy Rêve Biodegradable 700ml',
                    type: 'STOCK_OUT',
                    typeName: 'Xuất quầy',
                    delta: -500,
                    unit: 'cái',
                    balanceAfter: 320,
                    costPrice: 1450,
                    reason: 'Cung cấp ly size L cho quầy phục vụ',
                    performedBy: 'Trần Minh Quân (kho)',
                    createdAt: '2026-11-06T10:00:00Z'
                }
            ];
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(initialMovements));
        }

        // 7. Dữ liệu khách hàng mẫu
        if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
            const initialCustomers = [
                {
                    id: 1,
                    customerCode: 'CUS-001',
                    name: 'Nguyễn Văn Nam',
                    phone: '0901234567',
                    email: 'nam.nguyen@gmail.com',
                    address: 'Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
                    totalOrders: 6,
                    totalSpend: 462000,
                    status: 'ACTIVE',
                    membershipTier: 'GOLD',
                    createdAt: '2026-02-14T10:30:00Z'
                },
                {
                    id: 2,
                    customerCode: 'CUS-002',
                    name: 'Trần Thị Mai',
                    phone: '0912345678',
                    email: 'mai.tran@gmail.com',
                    address: 'Số 45 Lê Duẩn, Bến Nghé, Quận 1, TP.HCM',
                    totalOrders: 4,
                    totalSpend: 312000,
                    status: 'ACTIVE',
                    membershipTier: 'SILVER',
                    createdAt: '2026-03-20T14:15:00Z'
                },
                {
                    id: 3,
                    customerCode: 'CUS-003',
                    name: 'Lê Hoàng Long',
                    phone: '0987654321',
                    email: 'long.le@gmail.com',
                    address: '15 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP.HCM',
                    totalOrders: 9,
                    totalSpend: 845000,
                    status: 'ACTIVE',
                    membershipTier: 'DIAMOND',
                    createdAt: '2026-01-08T09:00:00Z'
                },
                {
                    id: 4,
                    customerCode: 'CUS-004',
                    name: 'Phạm Minh Trang',
                    phone: '0933456789',
                    email: 'trang.pham@yahoo.com',
                    address: '88 Nguyễn Đình Chiểu, Đa Kao, Quận 1, TP.HCM',
                    totalOrders: 2,
                    totalSpend: 158000,
                    status: 'ACTIVE',
                    membershipTier: 'BRONZE',
                    createdAt: '2026-07-12T16:45:00Z'
                },
                {
                    id: 5,
                    customerCode: 'CUS-005',
                    name: 'Đặng Tuấn Kiệt',
                    phone: '0977112233',
                    email: 'kiet.dang@outlook.com',
                    address: '224 Pasteur, Phường 6, Quận 3, TP.HCM',
                    totalOrders: 1,
                    totalSpend: 0,
                    status: 'LOCKED',
                    membershipTier: 'STANDARD',
                    createdAt: '2026-08-01T11:20:00Z'
                }
            ];
            localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(initialCustomers));
        }

        // 8. Dữ liệu đơn hàng mẫu (kết hợp với reve_orders của khách)
        let existingOrders = [];
        try {
            existingOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
        } catch (e) {
            existingOrders = [];
        }

        if (existingOrders.length < 5) {
            const sampleOrders = [
                {
                    orderCode: 'REV-20261109-1082',
                    customerName: 'Nguyễn Văn Nam',
                    customerPhone: '0901234567',
                    customerEmail: 'nam.nguyen@gmail.com',
                    shippingAddress: 'Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
                    orderNote: 'Giao giờ trưa, gọi trước khi lên thang máy',
                    paymentMethod: 'VietQR',
                    voucherCode: 'REVE30',
                    items: [
                        {
                            product: { id: 1, name: 'Cà Phê Rêve Chữ Ký', price: 39000, isDrink: true },
                            size: 'L',
                            sweetness: '50%',
                            ice: '70%',
                            toppings: [{ id: 't1', name: 'Trân châu đường đen hoàng gia', price: 8000, qty: 1 }],
                            quantity: 2,
                            itemTotal: 114000
                        },
                        {
                            product: { id: 10, name: 'Bánh Croissant Bơ Pháp', price: 32000, isDrink: false },
                            size: null,
                            toppings: [],
                            quantity: 1,
                            itemTotal: 32000
                        }
                    ],
                    subtotal: 146000,
                    discountAmount: 30000,
                    shippingFee: 15000,
                    totalPayment: 131000,
                    status: 'Chờ xác nhận',
                    createdAt: new Date().toISOString()
                },
                {
                    orderCode: 'REV-20261109-0941',
                    customerName: 'Trần Thị Mai',
                    customerPhone: '0912345678',
                    customerEmail: 'mai.tran@gmail.com',
                    shippingAddress: 'Số 45 Lê Duẩn, Bến Nghé, Quận 1, TP.HCM',
                    orderNote: 'Đóng gói cẩn thận giúp mình nhé',
                    paymentMethod: 'COD',
                    voucherCode: 'FREESHIP',
                    items: [
                        {
                            product: { id: 6, name: 'Trà Sữa Rêve Truyền Thống', price: 38000, isDrink: true },
                            size: 'M',
                            sweetness: '70%',
                            ice: '50%',
                            toppings: [
                                { id: 't1', name: 'Trân châu đường đen hoàng gia', price: 8000, qty: 1 },
                                { id: 't3', name: 'Kem Cheese phô mai béo ngậy', price: 12000, qty: 1 }
                            ],
                            quantity: 2,
                            itemTotal: 116000
                        }
                    ],
                    subtotal: 116000,
                    discountAmount: 15000,
                    shippingFee: 15000,
                    totalPayment: 116000,
                    status: 'Đã xác nhận',
                    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
                },
                {
                    orderCode: 'REV-20261108-6824',
                    customerName: 'Lê Hoàng Long',
                    customerPhone: '0987654321',
                    customerEmail: 'long.le@gmail.com',
                    shippingAddress: '15 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP.HCM',
                    orderNote: 'Giao lễ tân tòa nhà',
                    paymentMethod: 'VietQR',
                    voucherCode: null,
                    items: [
                        {
                            product: { id: 8, name: 'Trà Ô Long Sen Vàng', price: 49000, isDrink: true },
                            size: 'L',
                            sweetness: '50%',
                            ice: '50%',
                            toppings: [{ id: 't5', name: 'Thạch củ năng tươi cắn giòn', price: 9000, qty: 1 }],
                            quantity: 3,
                            itemTotal: 204000
                        }
                    ],
                    subtotal: 204000,
                    discountAmount: 0,
                    shippingFee: 15000,
                    totalPayment: 219000,
                    status: 'Đang chuẩn bị',
                    createdAt: new Date(Date.now() - 3600000 * 18).toISOString()
                },
                {
                    orderCode: 'REV-20261107-5519',
                    customerName: 'Phạm Minh Trang',
                    customerPhone: '0933456789',
                    customerEmail: 'trang.pham@yahoo.com',
                    shippingAddress: '88 Nguyễn Đình Chiểu, Đa Kao, Quận 1, TP.HCM',
                    orderNote: '',
                    paymentMethod: 'COD',
                    voucherCode: 'FREESHIP',
                    items: [
                        {
                            product: { id: 9, name: 'Matcha Latte Nhật Bản', price: 49000, isDrink: true },
                            size: 'M',
                            sweetness: '70%',
                            ice: '70%',
                            toppings: [{ id: 't4', name: 'Pudding trứng nướng mềm mịn', price: 9000, qty: 1 }],
                            quantity: 2,
                            itemTotal: 116000
                        }
                    ],
                    subtotal: 116000,
                    discountAmount: 15000,
                    shippingFee: 15000,
                    totalPayment: 116000,
                    status: 'Đang giao',
                    createdAt: new Date(Date.now() - 3600000 * 36).toISOString()
                },
                {
                    orderCode: 'REV-20261106-4190',
                    customerName: 'Nguyễn Văn Nam',
                    customerPhone: '0901234567',
                    customerEmail: 'nam.nguyen@gmail.com',
                    shippingAddress: 'Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
                    orderNote: 'Uống rất ngon, lần sau tiếp tục ủng hộ',
                    paymentMethod: 'VietQR',
                    voucherCode: 'REVE50K',
                    items: [
                        {
                            product: { id: 3, name: 'Cà Phê Muối Biển Caramel', price: 45000, isDrink: true },
                            size: 'L',
                            sweetness: '100%',
                            ice: '70%',
                            toppings: [{ id: 't3', name: 'Kem Cheese phô mai béo ngậy', price: 12000, qty: 1 }],
                            quantity: 2,
                            itemTotal: 134000
                        },
                        {
                            product: { id: 11, name: 'Bánh Tiramisu Cà Phê Rêve', price: 45000, isDrink: false },
                            size: null,
                            toppings: [],
                            quantity: 1,
                            itemTotal: 45000
                        }
                    ],
                    subtotal: 179000,
                    discountAmount: 50000,
                    shippingFee: 15000,
                    totalPayment: 144000,
                    status: 'Hoàn tất',
                    createdAt: new Date(Date.now() - 3600000 * 68).toISOString()
                },
                {
                    orderCode: 'REV-20261105-3302',
                    customerName: 'Đặng Tuấn Kiệt',
                    customerPhone: '0977112233',
                    customerEmail: 'kiet.dang@outlook.com',
                    shippingAddress: '224 Pasteur, Phường 6, Quận 3, TP.HCM',
                    orderNote: 'Khách đổi ý đi công tác đột xuất',
                    paymentMethod: 'COD',
                    voucherCode: null,
                    items: [
                        {
                            product: { id: 12, name: 'Bình Giữ Nhiệt Rêve Signature 500ml', price: 289000, isDrink: false },
                            size: null,
                            toppings: [],
                            quantity: 1,
                            itemTotal: 289000
                        }
                    ],
                    subtotal: 289000,
                    discountAmount: 0,
                    shippingFee: 15000,
                    totalPayment: 304000,
                    status: 'Đã hủy',
                    cancelReason: 'Khách hàng yêu cầu hủy vì bận đột xuất',
                    createdAt: new Date(Date.now() - 3600000 * 92).toISOString()
                }
            ];

            // Đưa đơn mới lên đầu danh sách
            const merged = [...existingOrders];
            sampleOrders.forEach(so => {
                if (!merged.some(o => o.orderCode === so.orderCode)) {
                    merged.push(so);
                }
            });
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(merged));
        }
    }

    // Nạp dữ liệu vào localStorage ngay khi chạy
    seedInitialData();

    // Định nghĩa service ReveAdminAPI
    const ReveAdminAPI = {
        // 1. DỊCH VỤ XÁC THỰC & ĐĂNG NHẬP
        login: async function (username, password) {
            await simulateNetworkDelay(250);
            const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
            const user = users.find(u => u.username === username.trim() && u.password === password);

            if (!user) {
                throw new Error('Tài khoản hoặc mật khẩu quản trị không chính xác.');
            }
            if (user.status !== 'ACTIVE') {
                throw new Error('Tài khoản này đang bị khóa. Vui lòng liên hệ Super Admin.');
            }

            const sessionUser = {
                id: user.id,
                username: user.username,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                roleName: user.roleName,
                token: 'mock-jwt-token-' + btoa(user.username + ':' + Date.now()),
                loginAt: new Date().toISOString()
            };

            localStorage.setItem(STORAGE_KEYS.CURRENT_ADMIN, JSON.stringify(sessionUser));
            return sessionUser;
        },

        logout: function () {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_ADMIN);
            window.location.href = '/admin/login.html';
        },

        getCurrentAdmin: function () {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_ADMIN) || 'null');
            } catch (e) {
                return null;
            }
        },

        requireAuth: function (allowedRoles = []) {
            const current = this.getCurrentAdmin();
            if (!current) {
                window.location.href = '/admin/login.html';
                return null;
            }
            if (allowedRoles.length > 0 && !allowedRoles.includes(current.role) && current.role !== 'SUPER_ADMIN') {
                alert('Bạn không có quyền truy cập vào chức năng này!');
                return null;
            }
            return current;
        },

        // 2. DỊCH VỤ DASHBOARD & CHỈ SỐ KPI
        getDashboardStats: async function (dateRange = 'month') {
            await simulateNetworkDelay(200);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            const customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');

            // Lọc đơn theo khoảng thời gian
            const filteredOrders = filterOrdersByRange(orders, dateRange);

            // Lọc đơn hợp lệ (bỏ qua đơn đã hủy) để tính doanh thu
            const nonCancelled = filteredOrders.filter(o => o.status !== 'Đã hủy');
            const cancelledOrders = filteredOrders.filter(o => o.status === 'Đã hủy');

            // Tổng doanh thu = tổng số tiền thanh toán của các đơn hợp lệ
            const totalRevenue = nonCancelled.reduce((acc, o) => acc + (Number(o.totalPayment) || 0), 0);
            const totalSubtotal = nonCancelled.reduce((acc, o) => acc + (Number(o.subtotal) || 0), 0);
            const totalDiscount = nonCancelled.reduce((acc, o) => acc + (Number(o.discountAmount) || 0), 0);
            const totalShipping = nonCancelled.reduce((acc, o) => acc + (Number(o.shippingFee) || 0), 0);

            // Ước tính giá vốn hàng bán (COGS ~ 42% tiền hàng)
            const estimatedCOGS = Math.round(totalSubtotal * 0.42);
            const grossProfit = Math.max(0, totalRevenue - estimatedCOGS);
            const profitMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : 0;

            // Doanh thu trong ngày hôm nay
            const todayStr = new Date().toISOString().slice(0, 10);
            const todayOrders = orders.filter(o => o.status !== 'Đã hủy' && (o.createdAt || '').slice(0, 10) === todayStr);
            const todayRevenue = todayOrders.reduce((acc, o) => acc + (Number(o.totalPayment) || 0), 0);

            // Doanh thu trong tháng này
            const thisMonthStr = new Date().toISOString().slice(0, 7);
            const monthOrders = orders.filter(o => o.status !== 'Đã hủy' && (o.createdAt || '').slice(0, 7) === thisMonthStr);
            const monthRevenue = monthOrders.reduce((acc, o) => acc + (Number(o.totalPayment) || 0), 0);

            // Đếm số lượng đơn theo từng trạng thái
            const statusCounts = {
                pending: filteredOrders.filter(o => o.status === 'Chờ xác nhận' || o.status === 'Đang xử lý').length,
                confirmed: filteredOrders.filter(o => o.status === 'Đã xác nhận').length,
                preparing: filteredOrders.filter(o => o.status === 'Đang chuẩn bị').length,
                shipping: filteredOrders.filter(o => o.status === 'Đang giao').length,
                completed: filteredOrders.filter(o => o.status === 'Hoàn tất').length,
                cancelled: cancelledOrders.length
            };

            // Giá trị trung bình mỗi đơn (AOV)
            const aov = nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;

            // Dữ liệu biểu đồ doanh thu & đơn hàng theo thời gian
            const timeSeries = generateTimeSeriesData(nonCancelled, dateRange);

            // Dữ liệu biểu đồ Top 10 món bán chạy
            const topProducts = calculateTopSellingProducts(nonCancelled, products);

            // Dữ liệu biểu đồ doanh thu theo danh mục
            const categoryRevenue = calculateCategoryRevenue(nonCancelled, products);

            return {
                summary: {
                    totalRevenue,
                    todayRevenue,
                    monthRevenue,
                    totalSubtotal,
                    totalDiscount,
                    totalShipping,
                    estimatedCOGS,
                    grossProfit,
                    profitMargin,
                    totalOrders: filteredOrders.length,
                    activeOrders: nonCancelled.length,
                    cancelledOrdersCount: cancelledOrders.length,
                    totalCustomers: customers.length,
                    aov,
                    statusCounts
                },
                charts: {
                    timeSeries,
                    topProducts,
                    categoryRevenue,
                    statusDistribution: {
                        labels: ['Chờ xác nhận', 'Đã xác nhận', 'Đang chuẩn bị', 'Đang giao', 'Hoàn tất', 'Đã hủy'],
                        counts: [
                            statusCounts.pending,
                            statusCounts.confirmed,
                            statusCounts.preparing,
                            statusCounts.shipping,
                            statusCounts.completed,
                            statusCounts.cancelled
                        ],
                        colors: ['#B26A00', '#0277BD', '#7B1FA2', '#E65100', '#2E7D32', '#C62828']
                    }
                }
            };
        },

        // 3. DỊCH VỤ QUẢN LÝ ĐƠN HÀNG
        getOrders: async function (filters = {}) {
            await simulateNetworkDelay(150);
            let orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');

            // Tìm kiếm theo mã đơn, tên khách hoặc số điện thoại
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                orders = orders.filter(o =>
                    (o.orderCode || '').toLowerCase().includes(s) ||
                    (o.customerName || '').toLowerCase().includes(s) ||
                    (o.customerPhone || '').includes(s)
                );
            }

            // Lọc theo tab trạng thái
            if (filters.status && filters.status !== 'all') {
                if (filters.status === 'Chờ xác nhận') {
                    orders = orders.filter(o => o.status === 'Chờ xác nhận' || o.status === 'Đang xử lý');
                } else {
                    orders = orders.filter(o => o.status === filters.status);
                }
            }

            // Lọc theo phương thức thanh toán
            if (filters.paymentMethod && filters.paymentMethod !== 'all') {
                orders = orders.filter(o => o.paymentMethod === filters.paymentMethod);
            }

            // Sắp xếp: đơn mới nhất lên đầu
            orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            return orders;
        },

        getOrderById: async function (orderCode) {
            await simulateNetworkDelay(100);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const order = orders.find(o => o.orderCode === orderCode);
            if (!order) throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);
            return order;
        },

        updateOrderStatus: async function (orderCode, newStatus, adminNote = '') {
            await simulateNetworkDelay(200);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const index = orders.findIndex(o => o.orderCode === orderCode);

            if (index === -1) {
                throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);
            }

            const current = ReveAdminAPI.getCurrentAdmin() || { fullName: 'Admin' };
            const oldStatus = orders[index].status;
            orders[index].status = newStatus;
            orders[index].updatedAt = new Date().toISOString();

            // Ghi log lịch sử thay đổi trạng thái đơn
            if (!orders[index].timeline) {
                orders[index].timeline = [
                    { time: orders[index].createdAt, action: 'Đặt hàng thành công', note: 'Đơn hàng được khởi tạo trên website' }
                ];
            }
            orders[index].timeline.push({
                time: new Date().toISOString(),
                action: `Chuyển trạng thái: ${oldStatus} ➔ ${newStatus}`,
                user: current.fullName,
                note: adminNote || 'Cập nhật từ Admin Dashboard'
            });

            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
            return orders[index];
        },

        cancelOrder: async function (orderCode, cancelReason) {
            await simulateNetworkDelay(200);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const index = orders.findIndex(o => o.orderCode === orderCode);

            if (index === -1) {
                throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);
            }

            const current = ReveAdminAPI.getCurrentAdmin() || { fullName: 'Admin' };
            orders[index].status = 'Đã hủy';
            orders[index].cancelReason = cancelReason || 'Hủy từ hệ thống quản trị';
            orders[index].cancelledAt = new Date().toISOString();

            if (!orders[index].timeline) {
                orders[index].timeline = [];
            }
            orders[index].timeline.push({
                time: new Date().toISOString(),
                action: 'Hủy đơn hàng',
                user: current.fullName,
                note: cancelReason
            });

            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
            return orders[index];
        },

        // 4. DỊCH VỤ QUẢN LÝ SẢN PHẨM
        getProducts: async function (filters = {}) {
            await simulateNetworkDelay(150);
            let products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');

            // Tìm theo tên món hoặc mã SKU
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                products = products.filter(p =>
                    (p.name || '').toLowerCase().includes(s) ||
                    (p.sku || '').toLowerCase().includes(s)
                );
            }

            // Lọc theo danh mục
            if (filters.category && filters.category !== 'all') {
                products = products.filter(p => p.category === filters.category);
            }

            // Lọc theo trạng thái kinh doanh
            if (filters.status && filters.status !== 'all') {
                products = products.filter(p => p.status === filters.status);
            }

            // Sắp xếp sản phẩm
            if (filters.sort) {
                switch (filters.sort) {
                    case 'price_asc':
                        products.sort((a, b) => a.basePrice - b.basePrice);
                        break;
                    case 'price_desc':
                        products.sort((a, b) => b.basePrice - a.basePrice);
                        break;
                    case 'name_asc':
                        products.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
                        break;
                    case 'stock_asc':
                        products.sort((a, b) => a.stockQuantity - b.stockQuantity);
                        break;
                    case 'newest':
                    default:
                        products.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
                        break;
                }
            }

            return products;
        },

        saveProduct: async function (productData) {
            await simulateNetworkDelay(250);
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');

            // Kiểm tra dữ liệu hợp lệ
            if (!productData.name || !productData.name.trim()) {
                throw new Error('Tên sản phẩm không được để trống.');
            }
            if (!productData.basePrice || Number(productData.basePrice) <= 0) {
                throw new Error('Giá bán gốc sản phẩm phải lớn hơn 0đ.');
            }
            if (!productData.category) {
                throw new Error('Vui lòng chọn danh mục cho sản phẩm.');
            }

            // Nhận diện nếu là nhóm đồ uống
            const isDrink = productData.category === 'ca-phe' || productData.category === 'tra';

            if (productData.id) {
                // Cập nhật món đã có
                const index = products.findIndex(p => p.id === Number(productData.id));
                if (index === -1) throw new Error('Không tìm thấy sản phẩm để cập nhật.');

                products[index] = {
                    ...products[index],
                    ...productData,
                    id: Number(productData.id),
                    basePrice: Number(productData.basePrice),
                    costPrice: Number(productData.costPrice || Math.round(productData.basePrice * 0.4)),
                    stockQuantity: Number(productData.stockQuantity || 0),
                    isDrink: isDrink,
                    updatedAt: new Date().toISOString()
                };
                localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
                return products[index];
            } else {
                // Tạo món mới
                const newId = products.length > 0 ? Math.max(...products.map(p => p.id || 0)) + 1 : 1;
                const newSku = productData.sku ? productData.sku.trim().toUpperCase() : `REV-PRD-${String(newId).padStart(3, '0')}`;

                // Kiểm tra mã SKU không được trùng
                if (products.some(p => p.sku === newSku)) {
                    throw new Error(`Mã SKU "${newSku}" đã tồn tại trên hệ thống.`);
                }

                const newProduct = {
                    id: newId,
                    sku: newSku,
                    name: productData.name.trim(),
                    slug: productData.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
                    category: productData.category,
                    categoryName: getCategoryName(productData.category),
                    description: productData.description || '',
                    basePrice: Number(productData.basePrice),
                    costPrice: Number(productData.costPrice || Math.round(productData.basePrice * 0.4)),
                    isDrink: isDrink,
                    sizes: isDrink ? (productData.sizes || [
                        { id: 'S', name: 'Size Nhỏ (S)', priceAdj: -5000, price: productData.basePrice - 5000 },
                        { id: 'M', name: 'Size Vừa (M - Chuẩn)', priceAdj: 0, price: productData.basePrice },
                        { id: 'L', name: 'Size Lớn (L)', priceAdj: 10000, price: productData.basePrice + 10000 }
                    ]) : [],
                    allowedToppings: isDrink ? (productData.allowedToppings || ['t1', 't2', 't3', 't4', 't5']) : [],
                    images: productData.images && productData.images.length > 0 ? productData.images : ['assets/images/product_milk_tea.jpg'],
                    status: productData.status || 'ACTIVE',
                    stockQuantity: Number(productData.stockQuantity || 50),
                    soldCount: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                products.unshift(newProduct);
                localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
                return newProduct;
            }
        },

        deleteProduct: async function (id) {
            await simulateNetworkDelay(200);
            let products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            const index = products.findIndex(p => p.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy sản phẩm cần xóa.');

            const deleted = products.splice(index, 1)[0];
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
            return deleted;
        },

        // 5. DỊCH VỤ QUẢN LÝ KHÁCH HÀNG
        getCustomers: async function (filters = {}) {
            await simulateNetworkDelay(150);
            let customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                customers = customers.filter(c =>
                    (c.name || '').toLowerCase().includes(s) ||
                    (c.phone || '').includes(s) ||
                    (c.email || '').toLowerCase().includes(s)
                );
            }

            if (filters.status && filters.status !== 'all') {
                customers = customers.filter(c => c.status === filters.status);
            }

            return customers;
        },

        getCustomerById: async function (id) {
            await simulateNetworkDelay(100);
            const customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
            const customer = customers.find(c => c.id === Number(id));
            if (!customer) throw new Error('Không tìm thấy khách hàng.');

            // Lấy lịch sử đơn hàng của khách theo số điện thoại hoặc email
            const allOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const customerOrders = allOrders.filter(o =>
                (customer.phone && o.customerPhone === customer.phone) ||
                (customer.email && o.customerEmail === customer.email)
            );

            return {
                ...customer,
                orders: customerOrders
            };
        },

        toggleCustomerStatus: async function (id) {
            await simulateNetworkDelay(200);
            const customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
            const index = customers.findIndex(c => c.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy khách hàng.');

            const currentStatus = customers[index].status;
            customers[index].status = currentStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
            localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
            return customers[index];
        },

        // 6. DỊCH VỤ MÃ GIẢM GIÁ & VOUCHER
        getPromotions: async function (filters = {}) {
            await simulateNetworkDelay(150);
            let vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                vouchers = vouchers.filter(v =>
                    (v.code || '').toLowerCase().includes(s) ||
                    (v.name || '').toLowerCase().includes(s)
                );
            }

            if (filters.status && filters.status !== 'all') {
                vouchers = vouchers.filter(v => v.status === filters.status);
            }

            return vouchers;
        },

        savePromotion: async function (promoData) {
            await simulateNetworkDelay(200);
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');

            if (!promoData.code || !promoData.code.trim()) {
                throw new Error('Mã khuyến mãi không được để trống.');
            }
            if (!promoData.name || !promoData.name.trim()) {
                throw new Error('Tên chương trình khuyến mãi không được để trống.');
            }

            const cleanCode = promoData.code.trim().toUpperCase();

            if (promoData.id) {
                // Cập nhật món đã có
                const index = vouchers.findIndex(v => v.id === Number(promoData.id));
                if (index === -1) throw new Error('Không tìm thấy khuyến mãi để cập nhật.');

                vouchers[index] = {
                    ...vouchers[index],
                    ...promoData,
                    code: cleanCode,
                    discountValue: Number(promoData.discountValue),
                    maxDiscount: Number(promoData.maxDiscount || 0),
                    minOrderValue: Number(promoData.minOrderValue || 0),
                    usageLimit: Number(promoData.usageLimit || 100),
                    updatedAt: new Date().toISOString()
                };
                localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                return vouchers[index];
            } else {
                // Kiểm tra mã voucher không được trùng
                if (vouchers.some(v => v.code === cleanCode)) {
                    throw new Error(`Mã khuyến mãi "${cleanCode}" đã tồn tại.`);
                }

                const newId = vouchers.length > 0 ? Math.max(...vouchers.map(v => v.id || 0)) + 1 : 1;
                const newPromo = {
                    id: newId,
                    code: cleanCode,
                    name: promoData.name.trim(),
                    description: promoData.description || '',
                    discountType: promoData.discountType || 'PERCENT',
                    discountValue: Number(promoData.discountValue),
                    maxDiscount: Number(promoData.maxDiscount || 0),
                    minOrderValue: Number(promoData.minOrderValue || 0),
                    usageLimit: Number(promoData.usageLimit || 100),
                    usedCount: 0,
                    perCustomerLimit: Number(promoData.perCustomerLimit || 1),
                    isNewCustomerOnly: Boolean(promoData.isNewCustomerOnly),
                    applicableCategories: promoData.applicableCategories || ['all'],
                    startDate: promoData.startDate || new Date().toISOString().slice(0, 10),
                    endDate: promoData.endDate || '2026-12-31',
                    status: promoData.status || 'ACTIVE',
                    createdAt: new Date().toISOString()
                };

                vouchers.unshift(newPromo);
                localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                return newPromo;
            }
        },

        deletePromotion: async function (id) {
            await simulateNetworkDelay(150);
            let vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const index = vouchers.findIndex(v => v.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy mã khuyến mãi để xóa.');

            const deleted = vouchers.splice(index, 1)[0];
            localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
            return deleted;
        },

        togglePromotionStatus: async function (id) {
            await simulateNetworkDelay(150);
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const index = vouchers.findIndex(v => v.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy mã khuyến mãi.');

            vouchers[index].status = vouchers[index].status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
            localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
            return vouchers[index];
        },

        // 7. DỊCH VỤ KHO HÀNG & NGUYÊN LIỆU
        getInventory: async function (filters = {}) {
            await simulateNetworkDelay(150);
            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                items = items.filter(i =>
                    (i.name || '').toLowerCase().includes(s) ||
                    (i.sku || '').toLowerCase().includes(s) ||
                    (i.supplier || '').toLowerCase().includes(s)
                );
            }

            if (filters.type && filters.type !== 'all') {
                items = items.filter(i => i.type === filters.type);
            }

            if (filters.status && filters.status !== 'all') {
                if (filters.status === 'LOW_STOCK') {
                    items = items.filter(i => i.stockQuantity <= i.minThreshold);
                } else {
                    items = items.filter(i => i.status === filters.status);
                }
            }

            return items;
        },

        adjustStock: async function (movementPayload) {
            await simulateNetworkDelay(250);
            const inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');
            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');

            const { sku, delta, type, reason } = movementPayload;
            const index = inventory.findIndex(i => i.sku === sku);

            if (index === -1) {
                throw new Error(`Không tìm thấy nguyên vật liệu SKU "${sku}"`);
            }

            const currentItem = inventory[index];
            const changeAmount = Number(delta);
            const newBalance = type === 'STOCK_IN'
                ? currentItem.stockQuantity + changeAmount
                : currentItem.stockQuantity - changeAmount;

            if (newBalance < 0) {
                throw new Error(`Số lượng tồn kho không đủ để xuất kho (Hiện có: ${currentItem.stockQuantity} ${currentItem.unit}).`);
            }

            currentItem.stockQuantity = Math.round(newBalance * 100) / 100;
            currentItem.status = currentItem.stockQuantity <= currentItem.minThreshold ? 'LOW_STOCK' : 'IN_STOCK';
            if (currentItem.stockQuantity === 0) currentItem.status = 'OUT_OF_STOCK';

            // Ghi nhận biến động tồn kho
            const current = ReveAdminAPI.getCurrentAdmin() || { fullName: 'Admin' };
            const movementRecord = {
                id: 'MOV-' + Math.floor(1000 + Math.random() * 9000),
                sku: currentItem.sku,
                name: currentItem.name,
                type: type,
                typeName: type === 'STOCK_IN' ? 'Nhập kho' : 'Xuất kho',
                delta: type === 'STOCK_IN' ? changeAmount : -changeAmount,
                unit: currentItem.unit,
                balanceAfter: currentItem.stockQuantity,
                costPrice: currentItem.costPrice,
                reason: reason || (type === 'STOCK_IN' ? 'Nhập bổ sung kho hàng' : 'Xuất phục vụ quầy pha chế'),
                performedBy: current.fullName,
                createdAt: new Date().toISOString()
            };

            movements.unshift(movementRecord);
            localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return {
                updatedItem: currentItem,
                movementRecord
            };
        },

        getStockMovements: async function (limit = 20) {
            await simulateNetworkDelay(100);
            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');
            return movements.slice(0, limit);
        },

        getLowStockAlerts: async function () {
            const inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');
            return inventory.filter(i => i.stockQuantity <= i.minThreshold);
        },

        // 8. BÁO CÁO & XUẤT FILE CSV
        getReportsData: async function (dateRange = 'month') {
            await simulateNetworkDelay(200);
            const stats = await this.getDashboardStats(dateRange);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');

            return {
                stats,
                orders: filterOrdersByRange(orders, dateRange),
                inventory
            };
        },

        exportReportToCSV: function (reportType = 'sales', dateRange = 'month') {
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const filteredOrders = filterOrdersByRange(orders, dateRange);

            let csvContent = '\uFEFF'; // UTF-8 BOM for Excel Vietnamese display

            if (reportType === 'orders' || reportType === 'sales') {
                csvContent += 'Mã đơn hàng,Thời gian đặt,Khách hàng,Số điện thoại,Địa chỉ,Phương thức TT,Mã Voucher,Tiền hàng (đ),Giảm giá (đ),Phí ship (đ),Tổng thanh toán (đ),Trạng thái\n';
                filteredOrders.forEach(o => {
                    const line = [
                        `"${o.orderCode}"`,
                        `"${new Date(o.createdAt).toLocaleString('vi-VN')}"`,
                        `"${(o.customerName || '').replace(/"/g, '""')}"`,
                        `"${o.customerPhone || ''}"`,
                        `"${(o.shippingAddress || '').replace(/"/g, '""')}"`,
                        `"${o.paymentMethod || 'COD'}"`,
                        `"${o.voucherCode || 'Không'}"`,
                        o.subtotal || 0,
                        o.discountAmount || 0,
                        o.shippingFee || 0,
                        o.totalPayment || 0,
                        `"${o.status || 'Chờ xác nhận'}"`
                    ].join(',');
                    csvContent += line + '\n';
                });
            } else if (reportType === 'inventory') {
                const inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');
                csvContent += 'Mã SKU,Tên nguyên vật liệu / Hàng hóa,Loại danh mục,Đơn vị tính,Tồn kho hiện tại,Định mức tối thiểu,Giá vốn nhập (đ),Nhà cung cấp,Hạn sử dụng,Tình trạng\n';
                inventory.forEach(i => {
                    const line = [
                        `"${i.sku}"`,
                        `"${(i.name || '').replace(/"/g, '""')}"`,
                        `"${i.typeName}"`,
                        `"${i.unit}"`,
                        i.stockQuantity,
                        i.minThreshold,
                        i.costPrice,
                        `"${(i.supplier || '').replace(/"/g, '""')}"`,
                        `"${i.expiryDate || ''}"`,
                        `"${i.stockQuantity <= i.minThreshold ? 'Cảnh báo sắp hết' : 'An toàn'}"`
                    ].join(',');
                    csvContent += line + '\n';
                });
            }

            // Kích hoạt tải file CSV về máy
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', `reve_report_${reportType}_${dateRange}_${new Date().toISOString().slice(0, 10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        },

        // 9. CÀI ĐẶT CỬA HÀNG & NHÂN VIÊN
        getSettings: async function () {
            await simulateNetworkDelay(100);
            return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
        },

        saveSettings: async function (newSettings) {
            await simulateNetworkDelay(200);
            const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
            const merged = { ...current, ...newSettings, updatedAt: new Date().toISOString() };
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
            return merged;
        },

        getAdminUsers: async function () {
            await simulateNetworkDelay(100);
            return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
        },

        saveAdminUser: async function (userData) {
            await simulateNetworkDelay(200);
            const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');

            if (!userData.username || !userData.username.trim()) {
                throw new Error('Tên đăng nhập không được để trống.');
            }
            if (!userData.fullName || !userData.fullName.trim()) {
                throw new Error('Họ tên nhân viên không được để trống.');
            }

            if (userData.id) {
                // Cập nhật món đã có
                const index = users.findIndex(u => u.id === Number(userData.id));
                if (index === -1) throw new Error('Không tìm thấy tài khoản nhân viên.');
                users[index] = {
                    ...users[index],
                    ...userData,
                    id: Number(userData.id),
                    roleName: getRoleName(userData.role)
                };
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                return users[index];
            } else {
                // Tạo món mới
                if (users.some(u => u.username === userData.username.trim())) {
                    throw new Error(`Tên đăng nhập "${userData.username}" đã tồn tại.`);
                }
                const newId = users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1;
                const newUser = {
                    id: newId,
                    username: userData.username.trim(),
                    password: userData.password || 'reve123456',
                    fullName: userData.fullName.trim(),
                    email: userData.email || `${userData.username}@reve.vn`,
                    role: userData.role || 'ORDER_MANAGER',
                    roleName: getRoleName(userData.role || 'ORDER_MANAGER'),
                    status: 'ACTIVE',
                    createdAt: new Date().toISOString()
                };
                users.push(newUser);
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                return newUser;
            }
        },

        // Xuất các hằng số phụ trợ
        STATUS_MAP,
        ORDER_STATUSES
    };

    // Các hàm phụ trợ nội bộ
    function simulateNetworkDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function getCategoryName(categoryKey) {
        const map = {
            'ca-phe': 'Cà phê',
            'tra': 'Trà',
            'banh-ngot': 'Bánh ngọt',
            'phu-kien-reve': 'Phụ kiện Rêve',
            'binh-giu-nhiet': 'Phụ kiện Rêve',
            'ca-phe-dong-goi': 'Cà phê đóng gói',
            'bot-matcha': 'Bột Matcha'
        };
        return map[categoryKey] || categoryKey;
    }

    function getRoleName(roleCode) {
        const map = {
            'SUPER_ADMIN': 'Quản trị viên cấp cao',
            'ORDER_MANAGER': 'Quản lý đơn hàng',
            'WAREHOUSE_MANAGER': 'Quản lý kho hàng'
        };
        return map[roleCode] || roleCode;
    }

    function filterOrdersByRange(orders, dateRange) {
        if (!dateRange || dateRange === 'all') return orders;

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        return orders.filter(o => {
            const orderTime = new Date(o.createdAt || 0).getTime();

            switch (dateRange) {
                case 'today':
                    return orderTime >= startOfToday;
                case '7days':
                    return orderTime >= (now.getTime() - 7 * 24 * 3600 * 1000);
                case '30days':
                    return orderTime >= (now.getTime() - 30 * 24 * 3600 * 1000);
                case 'month': {
                    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
                    return orderTime >= startOfMonth;
                }
                case 'year': {
                    const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();
                    return orderTime >= startOfYear;
                }
                default:
                    // Xử lý khoảng ngày tùy chọn dạng from_YYYY-MM-DD_to_YYYY-MM-DD
                    if (dateRange.includes('_to_')) {
                        const parts = dateRange.split('_to_');
                        const fromTime = new Date(parts[0].replace('from_', '')).getTime();
                        const toTime = new Date(parts[1]).getTime() + 24 * 3600 * 1000;
                        return orderTime >= fromTime && orderTime <= toTime;
                    }
                    return true;
            }
        });
    }

    function generateTimeSeriesData(nonCancelledOrders, dateRange) {
        // Gom nhóm theo ngày cho khoảng thời gian 7 - 30 ngày
        const daysMap = {};
        const countMap = {};

        // Mặc định chuẩn bị 7 khoảng mốc thời gian gần nhất
        const count = dateRange === '30days' || dateRange === 'month' ? 14 : 7;
        const now = new Date();

        for (let i = count - 1; i >= 0; i--) {
            const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
            const key = `${d.getDate()}/${d.getMonth() + 1}`;
            daysMap[key] = 0;
            countMap[key] = 0;
        }

        nonCancelledOrders.forEach(o => {
            const d = new Date(o.createdAt || Date.now());
            const key = `${d.getDate()}/${d.getMonth() + 1}`;
            if (daysMap[key] !== undefined) {
                daysMap[key] += Number(o.totalPayment) || 0;
                countMap[key] += 1;
            }
        });

        const labels = Object.keys(daysMap);
        const revenues = labels.map(k => daysMap[k]);
        const ordersCount = labels.map(k => countMap[k]);

        return { labels, revenues, ordersCount };
    }

    function calculateTopSellingProducts(nonCancelledOrders, products) {
        const map = {};

        nonCancelledOrders.forEach(o => {
            (o.items || []).forEach(item => {
                const name = (item.product && item.product.name) || item.name || 'Món Rêve';
                const qty = item.quantity || 1;
                const total = item.itemTotal || (qty * (item.price || 40000));

                if (!map[name]) {
                    map[name] = { name, quantity: 0, revenue: 0 };
                }
                map[name].quantity += qty;
                map[name].revenue += total;
            });
        });

        // Top 10 món sắp xếp theo số lượng đã bán
        const list = Object.values(map);
        list.sort((a, b) => b.quantity - a.quantity);
        const top10 = list.slice(0, 10);

        return {
            labels: top10.map(i => i.name),
            quantities: top10.map(i => i.quantity),
            revenues: top10.map(i => i.revenue)
        };
    }

    function calculateCategoryRevenue(nonCancelledOrders, products) {
        const catMap = {
            'Cà phê': 0,
            'Trà': 0,
            'Bánh ngọt': 0,
            'Bình giữ nhiệt': 0,
            'Cà phê đóng gói': 0,
            'Bột Matcha': 0
        };

        nonCancelledOrders.forEach(o => {
            (o.items || []).forEach(item => {
                const pId = item.product ? item.product.id : item.id;
                const prd = products.find(p => p.id === pId);
                const catName = prd ? prd.categoryName : 'Trà';
                const total = item.itemTotal || ((item.quantity || 1) * (item.price || 40000));

                if (catMap[catName] !== undefined) {
                    catMap[catName] += total;
                } else {
                    catMap['Cà phê'] += total;
                }
            });
        });

        const labels = Object.keys(catMap);
        const values = labels.map(k => catMap[k]);

        return { labels, values };
    }

    // Gắn ReveAdminAPI vào global window
    window.ReveAdminAPI = ReveAdminAPI;

})();
